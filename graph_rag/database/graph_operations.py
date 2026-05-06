import logging
from config import ALLOWED_NODE_LABELS, ALLOWED_EDGE_TYPES, VECTOR_INDEX_NAME

logger = logging.getLogger(__name__)


def ensure_vector_index(session, dimensions: int = 1536):
    """Tạo vector index trên LegalNode nếu chưa có (Neo4j 5.11+)."""
    session.run(f"""
        CREATE VECTOR INDEX {VECTOR_INDEX_NAME} IF NOT EXISTS
        FOR (n:LegalNode) ON (n.embedding)
        OPTIONS {{indexConfig: {{
            `vector.dimensions`: $dims,
            `vector.similarity_function`: 'cosine'
        }}}}
    """, dims=dimensions)
    logger.info("Vector index '%s' da san sang.", VECTOR_INDEX_NAME)


def create_or_merge_node(session, label: str, node_id: str, noidung: str):
    if label not in ALLOWED_NODE_LABELS:
        logger.warning(f'Label khong hop le: {label}')
        return {'ok': False, 'created': False}

    # Thêm LegalNode label để dùng chung 1 vector index cho tất cả labels
    query = (
        f'OPTIONAL MATCH (existing:{label} {{id: $id}})\n'
        'WITH existing\n'
        f'MERGE (n:{label}:LegalNode {{id: $id}})\n'
        'ON CREATE SET n.noidung = $noidung\n'
        'ON MATCH SET n.noidung = CASE\n'
        '    WHEN n.noidung CONTAINS $noidung THEN n.noidung\n'
        '    ELSE n.noidung + \'\\n\\n---\\n\\n\' + $noidung\n'
        'END\n'
        'RETURN existing IS NULL AS created'
    )
    record = session.run(query, id=node_id, noidung=noidung).single()
    created = bool(record and record['created'])
    if created:
        logger.info(f'Da tao node moi: [{label}] {node_id}')
    return {'ok': record is not None, 'created': created}


def set_node_embedding(session, node_id: str, embedding: list):
    """Lưu embedding vector vào node."""
    session.run(
        "MATCH (n:LegalNode {id: $id}) SET n.embedding = $embedding",
        id=node_id, embedding=embedding
    )


def create_or_merge_edge(session, source_id: str, target_id: str, rel_type: str, description: str = ''):
    if rel_type not in ALLOWED_EDGE_TYPES:
        logger.warning(f'Loai quan he khong hop le: {rel_type}')
        return {'ok': False, 'created': False}

    query = (
        'MATCH (a {id: $source})\n'
        'MATCH (b {id: $target})\n'
        f'OPTIONAL MATCH (a)-[existing:{rel_type}]->(b)\n'
        'WITH a, b, existing\n'
        f'MERGE (a)-[r:{rel_type}]->(b)\n'
        'ON CREATE SET r.description = $description\n'
        'ON MATCH SET r.description = $description\n'
        'RETURN existing IS NULL AS created'
    )
    record = session.run(query, source=source_id, target=target_id, description=description).single()
    created = bool(record and record['created'])
    if created:
        logger.info(f'Da tao edge moi: ({source_id})-[:{rel_type}]->({target_id})')
    return {'ok': record is not None, 'created': created}
