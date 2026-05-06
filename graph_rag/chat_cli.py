import logging
import traceback

from chatbot.chain_builder import build_chatbot_chain
from config import NEO4J_PASSWORD, NEO4J_URI, NEO4J_USER
from llm_client import make_llm


# ===== LOGGING =====
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def main():
    try:
        # ===== INIT LLM =====
        chat_llm = make_llm()

        # ===== INIT NEO4J =====
        neo4j_config = {
            "uri": NEO4J_URI,
            "user": NEO4J_USER,
            "password": NEO4J_PASSWORD,
        }

        logger.info("Khoi dong chatbot voi GPT model")

        # ===== BUILD CHAIN =====
        chain = build_chatbot_chain(chat_llm, neo4j_config)

    except Exception as e:
        logger.error("Loi khi khoi tao he thong:\n%s", traceback.format_exc())
        return

    print("\n" + "=" * 60)
    print("CHATBOT TU VAN PHAP LUAT (Knowledge Graph + Custom LLM)")
    print("Nhap cau hoi cua ban. Go exit de thoat.")
    print("=" * 60 + "\n")

    while True:
        try:
            user_input = input("Ban: ").strip()

            if user_input.lower() in ["exit", "quit", "thoat"]:
                print("Tam biet!")
                break

            if not user_input:
                continue

            # ===== CALL CHAIN =====
            response = chain.invoke({"query": user_input})

            if not response:
                raise ValueError("Chain tra ve None")

            # linh hoạt key
            answer = (
                response.get("result")
                or response.get("answer")
                or response.get("output")
                or "Xin loi, toi chua xu ly duoc cau hoi nay."
            )

            print(f"AI: {answer}\n")

        except KeyboardInterrupt:
            print("\nTam biet!")
            break

        except Exception:
            logger.error(
                "Loi khi xu ly cau hoi:\n%s",
                traceback.format_exc()
            )
            print("Da xay ra loi, vui long thu lai.\n")


if __name__ == "__main__":
    main()