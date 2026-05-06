import logging

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_openai import OpenAIEmbeddings
from neo4j import GraphDatabase

from chatbot.prompts import SYSTEM_PROMPT_TEMPLATE
from config import (
    EMBEDDING_MODEL, OPENAI_API_KEY,
    NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD,
    VECTOR_INDEX_NAME, VECTOR_TOP_K,
)

logger = logging.getLogger(__name__)

# 1. Vector search tìm top-K nodes gần nhất
# 2. Với mỗi node tìm được, traverse 1 hop lấy nodes liên quan
_GRAPH_RAG_QUERY = f"""
CALL db.index.vector.queryNodes($index_name, $k, $embedding)
YIELD node AS n, score
OPTIONAL MATCH (n)-[r]-(neighbor:LegalNode)
RETURN
    n.id        AS node_id,
    n.noidung   AS node_content,
    labels(n)   AS node_labels,
    score,
    collect(DISTINCT {{
        id:      neighbor.id,
        noidung: neighbor.noidung,
        rel:     type(r)
    }}) AS neighbors
ORDER BY score DESC
"""


def _format_context(records: list) -> str:
    if not records:
        return ""

    parts = []
    for row in records:
        node_id = row.get("node_id", "")
        content = (row.get("node_content") or "").strip()
        labels = [l for l in (row.get("node_labels") or []) if l != "LegalNode"]
        label_str = labels[0] if labels else "Node"
        score = round(row.get("score", 0), 3)

        block = f"### [{label_str}] {node_id} (score={score})\n{content}"

        neighbors = [n for n in (row.get("neighbors") or []) if n.get("noidung")]
        if neighbors:
            related_lines = []
            for nb in neighbors:
                rel = nb.get("rel", "")
                nb_id = nb.get("id", "")
                nb_content = (nb.get("noidung") or "").strip()[:300]
                related_lines.append(f"  - **[{rel}] {nb_id}**: {nb_content}")
            block += "\n\n**Liên quan:**\n" + "\n".join(related_lines)

        parts.append(block)

    return "\n\n---\n\n".join(parts)


class GraphChatChain:
    def __init__(self, llm, embeddings: OpenAIEmbeddings, driver):
        self.llm = llm
        self.embeddings = embeddings
        self.driver = driver

    def _search(self, question: str) -> tuple[str, int]:
        """Vector search + graph traversal. Trả về (context_text, record_count)."""
        try:
            q_embedding = self.embeddings.embed_query(question)
            with self.driver.session() as session:
                result = session.run(
                    _GRAPH_RAG_QUERY,
                    index_name=VECTOR_INDEX_NAME,
                    k=VECTOR_TOP_K,
                    embedding=q_embedding,
                )
                records = result.data()

            logger.info("[GRAPH RAG] Vector search: %s nodes, có graph traversal.", len(records))
            return _format_context(records), len(records)

        except Exception as e:
            logger.error("[GRAPH RAG] Lỗi search: %s", e)
            return "", 0

    def invoke(self, inputs: dict) -> dict:
        question = inputs.get("question") or inputs.get("query", "")
        history: list = inputs.get("history", [])

        if not question:
            raise ValueError("Thiếu câu hỏi")

        # 1. Vector search + graph traversal
        context_text, record_count = self._search(question)

        # 2. Build messages
        system_content = SYSTEM_PROMPT_TEMPLATE.format(
            context=context_text if context_text else "Chưa có dữ liệu pháp luật liên quan trong hệ thống."
        )
        messages = [SystemMessage(content=system_content)]

        for msg in history:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            messages.append(
                AIMessage(content=content) if role == "assistant" else HumanMessage(content=content)
            )
        messages.append(HumanMessage(content=question))

        # 3. Gọi GPT
        response = self.llm.invoke(messages)
        answer = response.content if hasattr(response, "content") else str(response)

        return {"result": answer, "records": record_count}


def build_chatbot_chain(llm, neo4j_config: dict):
    embeddings = OpenAIEmbeddings(api_key=OPENAI_API_KEY, model=EMBEDDING_MODEL)
    driver = GraphDatabase.driver(
        neo4j_config["uri"],
        auth=(neo4j_config["user"], neo4j_config["password"])
    )
    return GraphChatChain(llm, embeddings, driver)
