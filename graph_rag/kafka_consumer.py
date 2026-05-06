import logging
import signal

from kafka import KafkaConsumer
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from config import (
    CHUNK_OVERLAP, CHUNK_SIZE,
    EMBEDDING_MODEL, OPENAI_API_KEY,
    KAFKA_BOOTSTRAP_SERVERS, KAFKA_TOPIC_PDF, KAFKA_GROUP_ID,
    NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD,
)
from ingestion.pipeline import run_ingestion_from_chunks
from llm_client import make_llm

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("kafka_consumer")

_running = True

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=CHUNK_SIZE,
    chunk_overlap=CHUNK_OVERLAP,
    separators=["\nĐiều", "\nKhoản", "\nMục", "\n\n", "\n", ". ", " "],
    keep_separator=True,
)


def _handle_signal(sig, frame):
    global _running
    logger.info("Nhận tín hiệu dừng...")
    _running = False


def _process_message(content: str, extractor_llm, embeddings_model, neo4j_config: dict) -> None:
    content = content.strip()
    if not content:
        logger.warning("Message rỗng, bỏ qua.")
        return

    splits = text_splitter.split_text(content)
    if not splits:
        logger.warning("Không tách được chunk.")
        return

    chunks = [
        {"text": chunk, "metadata": {"title": "kafka_doc", "chunk_index": i, "total_chunks": len(splits)}}
        for i, chunk in enumerate(splits)
    ]

    result = run_ingestion_from_chunks(
        chunks=chunks,
        extractor_llm=extractor_llm,
        neo4j_config=neo4j_config,
        embeddings_model=embeddings_model,
    )
    logger.info("Ingest xong: %s/%s chunks thanh cong.", result["success"], result["total"])


def run_consumer() -> None:
    signal.signal(signal.SIGINT, _handle_signal)
    signal.signal(signal.SIGTERM, _handle_signal)

    extractor_llm = make_llm()
    embeddings_model = OpenAIEmbeddings(api_key=OPENAI_API_KEY, model=EMBEDDING_MODEL)
    neo4j_config = {"uri": NEO4J_URI, "user": NEO4J_USER, "password": NEO4J_PASSWORD}

    logger.info(
        "Kafka consumer | servers=%s | topic=%s | group=%s",
        KAFKA_BOOTSTRAP_SERVERS, KAFKA_TOPIC_PDF, KAFKA_GROUP_ID,
    )

    consumer = KafkaConsumer(
        KAFKA_TOPIC_PDF,
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS.split(","),
        group_id=KAFKA_GROUP_ID,
        auto_offset_reset="earliest",
        enable_auto_commit=False,          # ← Tắt auto commit
        value_deserializer=lambda b: b.decode("utf-8"),
        consumer_timeout_ms=1000,
    )

    try:
        while _running:
            # poll() thay vì dùng for-loop trực tiếp trên consumer
            records = consumer.poll(timeout_ms=1000, max_records=10)
            if not records:
                continue

            for tp, messages in records.items():
                for message in messages:
                    if not _running:
                        break
                    logger.info(
                        "Nhận message: partition=%s offset=%s",
                        message.partition, message.offset,
                    )
                    try:
                        _process_message(
                            message.value, extractor_llm, embeddings_model, neo4j_config
                        )
                        # Commit thủ công sau mỗi message xử lý thành công
                        consumer.commit()
                    except Exception:
                        logger.exception("Lỗi xử lý message offset=%s", message.offset)
                        # Không commit → message sẽ được retry lần sau
    finally:
        consumer.close()
        logger.info("Kafka consumer đã dừng.")


if __name__ == "__main__":
    run_consumer()
