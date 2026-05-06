import time
import logging
from database.neo4j_connection import Neo4jConnection
from database.graph_operations import (
    create_or_merge_node, create_or_merge_edge,
    ensure_vector_index, set_node_embedding,
)
from ingestion.csv_loader import load_and_split_csv
from ingestion.extractor import Extractor

logger = logging.getLogger(__name__)


def run_ingestion(
    csv_path: str,
    extractor_llm,
    neo4j_config: dict,
    start_row: int = None,
    end_row: int = None,
    num_rows: int = None
):
    conn = Neo4jConnection(**neo4j_config)
    chunks = load_and_split_csv(csv_path=csv_path, num_rows=num_rows, start_row=start_row, end_row=end_row)
    logger.info(f'Da tao {len(chunks)} chunks tu CSV.')
    extractor = Extractor(extractor_llm)

    success_count = 0
    for i, chunk in enumerate(chunks):
        try:
            graph_data = extractor.extract(chunk['text'], chunk['metadata'])
            with conn.get_session() as session:
                for node in graph_data.get('nodes', []):
                    create_or_merge_node(session, node['label'], node['id'], node.get('noidung', ''))
                for edge in graph_data.get('edges', []):
                    create_or_merge_edge(session, edge['source'], edge['target'], edge['type'], edge.get('description', ''))
            success_count += 1
            time.sleep(2)
        except Exception as e:
            logger.error(f'Loi xu ly chunk {i+1}: {e}')

    conn.close()
    logger.info(f'Hoan tat ingestion. Thanh cong: {success_count}/{len(chunks)} chunks.')


def run_ingestion_from_chunks(
    chunks: list,
    extractor_llm,
    neo4j_config: dict,
    embeddings_model=None,
) -> dict:
    """
    Extract graph từ chunks, tạo nodes/edges trong Neo4j.
    Nếu có embeddings_model: sinh embedding cho từng node và lưu vào vector index.

    Returns: {"success": int, "total": int}
    """
    conn = Neo4jConnection(**neo4j_config)
    extractor = Extractor(extractor_llm)

    # Tạo vector index nếu có embeddings
    if embeddings_model:
        with conn.get_session() as session:
            ensure_vector_index(session)

    success_count = 0
    for i, chunk in enumerate(chunks):
        try:
            graph_data = extractor.extract(chunk['text'], chunk['metadata'])
            created_node_count = 0
            created_edge_count = 0

            with conn.get_session() as session:
                for node in graph_data.get('nodes', []):
                    result = create_or_merge_node(
                        session, node['label'], node['id'], node.get('noidung', '')
                    )
                    if result.get('created'):
                        created_node_count += 1

                    # Embed noidung và lưu vào node
                    if embeddings_model and node.get('noidung'):
                        try:
                            embedding = embeddings_model.embed_query(node['noidung'])
                            set_node_embedding(session, node['id'], embedding)
                        except Exception as e:
                            logger.warning("Loi embed node '%s': %s", node['id'], e)

                for edge in graph_data.get('edges', []):
                    result = create_or_merge_edge(
                        session, edge['source'], edge['target'],
                        edge['type'], edge.get('description', '')
                    )
                    if result.get('created'):
                        created_edge_count += 1

            logger.info(
                'Chunk %s/%s: %s | new_nodes=%s, new_edges=%s',
                i + 1, len(chunks),
                chunk['metadata'].get('title', '?'),
                created_node_count, created_edge_count,
            )
            success_count += 1
            time.sleep(2)

        except Exception as e:
            logger.error(f'Loi xu ly chunk {i + 1}: {e}')

    conn.close()
    logger.info(f'Hoan tat ingestion. Thanh cong: {success_count}/{len(chunks)} chunks.')
    return {"success": success_count, "total": len(chunks)}
