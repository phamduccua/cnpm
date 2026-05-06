import json 
import logging 
import re 
import unicodedata 
from tenacity import retry, wait_exponential, stop_after_attempt, before_sleep_log 
from langchain_core.prompts import PromptTemplate 
from config import ALLOWED_NODE_LABELS, ALLOWED_EDGE_TYPES 
 
logger = logging.getLogger(__name__) 
 
 
def _normalize_key(value): 
    value = unicodedata.normalize('NFKD', value or '') 
    value = ''.join(ch for ch in value if not unicodedata.combining(ch)) 
    value = value.upper().replace(' ', '_').replace('-', '_') 
    return value 
 
 
def _slugify(value): 
    value = unicodedata.normalize('NFKD', value or '') 
    value = ''.join(ch for ch in value if not unicodedata.combining(ch)) 
    value = value.lower() 
    value = re.sub(r'[a-z0-9]+', '_', value) 
    value = re.sub(r'_+', '_', value).strip('_') 
    return value 
 
 
def _looks_generic_node_id(value): 
    if not value: 
        return True 
    return re.fullmatch(r'node_?\d*', value.lower()) is not None 
 
 
def _canonical_node_id(label, raw_id, noidung): 
    raw_slug = _slugify(raw_id) 
    content_slug = _slugify(noidung) 
    base_slug = content_slug or raw_slug or 'unknown' 
 
    if label == 'ChuThe': 
        return base_slug 
    if label == 'KhaiNiem': 
        return f'KhaiNiem_{base_slug}' 
    if label == 'VanBan': 
        return f'VanBan_{base_slug}' 
    if label == 'DieuKhoan': 
        return f'DieuKhoan_{base_slug}' 
    return raw_slug or base_slug
 
 
class Extractor: 
    def __init__(self, llm): 
        self.llm = llm 
        self.allowed_node_map = {_normalize_key(label): label for label in ALLOWED_NODE_LABELS} 
        self.allowed_edge_map = {_normalize_key(edge_type): edge_type for edge_type in ALLOWED_EDGE_TYPES} 
        self.prompt = PromptTemplate( 
            template=( 
                'Ban la chuyen gia trich xuat thong tin phap luat Viet Nam.\n' 
                'Chi tra ve duy nhat 1 JSON object hop le. Khong markdown. Khong giai thich.\n' 
                'Neu khong co du lieu phu hop, tra ve {{\"nodes\": [], \"edges\": []}}.\n' 
                'Chi dung node label trong: {allowed_nodes}.\n' 
                'Chi dung edge type trong: {allowed_edges}.\n' 
                'Moi node phai co id, label, noidung.\n' 
                'Moi edge phai co source, target, type, description.\n' 
                'ID node phai o dang canonical, khong duoc dung node1, node2.\n' 
                'Quy uoc id: ChuThe dung snake_case nhu nguoi_sd_lao_dong; KhaiNiem dung prefix KhaiNiem_; VanBan dung prefix VanBan_; DieuKhoan dung prefix DieuKhoan_.\n' 
                'source va target cua edge phai la id cua cac node co trong cung ket qua.\n\n' 
                'Metadata: {metadata}\n' 
                'Noi dung:\n{content}' 
            ), 
            input_variables=['metadata', 'content'], 
            partial_variables={ 
                'allowed_nodes': ', '.join(sorted(ALLOWED_NODE_LABELS)), 
                'allowed_edges': ', '.join(sorted(ALLOWED_EDGE_TYPES)), 
            }, 
        ) 
 
    def _extract_json_text(self, raw_text):
        text = (raw_text or '').strip()
        fenced_match = re.search(r'```(?:json)?\s*(\{.*\})\s*```', text, flags=re.DOTALL)
        if fenced_match:
            logger.debug('Found fenced JSON block')
            return fenced_match.group(1).strip()

        # Attempt to locate a balanced JSON object using a stack approach
        start = text.find('{')
        if start == -1:
            raise ValueError(f'LLM khong tra ve JSON hop le: {text[:300]}')
        depth = 0
        end = -1
        for i in range(start, len(text)):
            if text[i] == '{':
                depth += 1
            elif text[i] == '}':
                depth -= 1
                if depth == 0:
                    end = i
                    break
        if end != -1:
            json_str = text[start:end+1]
            logger.debug('Extracted balanced JSON from positions %d-%d', start, end)
            return json_str.strip()
        # Fallback to last closing brace if balanced not found
        end = text.rfind('}')
        if end != -1 and end > start:
            logger.warning('Fallback to last closing brace for JSON extraction')
            return text[start:end+1].strip()
        raise ValueError(f'LLM khong tra ve JSON hop le: {text[:300]}')
 
    def _normalize_node_label(self, label): 
        return self.allowed_node_map.get(_normalize_key(label)) 
 
    def _normalize_edge_type(self, edge_type): 
        return self.allowed_edge_map.get(_normalize_key(edge_type))
 
    def _sanitize_graph_data(self, graph_data): 
        raw_nodes = graph_data.get('nodes', []) if isinstance(graph_data, dict) else [] 
        raw_edges = graph_data.get('edges', []) if isinstance(graph_data, dict) else [] 
 
        nodes = [] 
        seen_node_ids = set() 
        id_map = {} 
        for node in raw_nodes: 
            if not isinstance(node, dict): 
                continue 
            original_id = str(node.get('id', '')).strip() 
            label = self._normalize_node_label(str(node.get('label', '')).strip()) 
            noidung = str(node.get('noidung', '')).strip() 
            if not label or not noidung: 
                continue 
            if _looks_generic_node_id(original_id): 
                node_id = _canonical_node_id(label, original_id, noidung) 
            else: 
                node_id = _canonical_node_id(label, original_id, noidung) 
            if not node_id or node_id in seen_node_ids: 
                continue 
            if original_id: 
                id_map[original_id] = node_id 
            nodes.append({'id': node_id, 'label': label, 'noidung': noidung}) 
            seen_node_ids.add(node_id) 
 
        edges = [] 
        seen_edges = set() 
        for edge in raw_edges: 
            if not isinstance(edge, dict): 
                continue 
            source = str(edge.get('source', '')).strip() 
            target = str(edge.get('target', '')).strip() 
            source = id_map.get(source, source) 
            target = id_map.get(target, target) 
            edge_type = self._normalize_edge_type(str(edge.get('type', '')).strip()) 
            description = str(edge.get('description', '')).strip() 
            if not source or not target or not edge_type: 
                continue 
            if source not in seen_node_ids or target not in seen_node_ids: 
                continue 
            edge_key = (source, target, edge_type) 
            if edge_key in seen_edges: 
                continue 
            edges.append({'source': source, 'target': target, 'type': edge_type, 'description': description}) 
            seen_edges.add(edge_key) 
 
        dropped_nodes = len(raw_nodes) - len(nodes) if isinstance(raw_nodes, list) else 0 
        dropped_edges = len(raw_edges) - len(edges) if isinstance(raw_edges, list) else 0 
        if dropped_nodes or dropped_edges: 
            logger.warning('Da loai %s node va %s edge khong hop le tu output cua LLM.', dropped_nodes, dropped_edges) 
 
        return {'nodes': nodes, 'edges': edges}
 
    @retry(wait=wait_exponential(multiplier=2, min=4, max=60), stop=stop_after_attempt(5), before_sleep=before_sleep_log(logger, logging.WARNING)) 
    def extract(self, content, metadata): 
        logger.info(f'Dang trich xuat chunk (len={len(content)})...') 
        prompt_value = self.prompt.invoke({'metadata': json.dumps(metadata, ensure_ascii=False), 'content': content}) 
        response = self.llm.invoke(prompt_value) 
        raw_text = response.content if hasattr(response, 'content') else str(response) 
        logger.info('LLM raw response length=%s', len(raw_text)) 
        try: 
            json_text = self._extract_json_text(raw_text) 
            graph_data = json.loads(json_text) 
        except Exception as exc: 
            preview = raw_text[:500].replace('\n', '\\n') 
            logger.warning('LLM tra ve du lieu khong hop le, bo qua. preview=%s', preview) 
            return {'nodes': [], 'edges': []}
        return self._sanitize_graph_data(graph_data)
