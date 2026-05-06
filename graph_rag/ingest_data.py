import argparse 
import logging 
 
from config import DEFAULT_CSV_PATH, NEO4J_PASSWORD, NEO4J_URI, NEO4J_USER
from ingestion.pipeline import run_ingestion
from llm_client import make_llm 
 
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s') 
logger = logging.getLogger(__name__) 
 
 
def build_parser(): 
    parser = argparse.ArgumentParser(description='Nap du lieu CSV vao Neo4j.') 
    parser.add_argument('--csv-path', default=DEFAULT_CSV_PATH, help='Duong dan file CSV nguon.') 
    parser.add_argument('--start-row', type=int, default=0, help='Dong bat dau (0-based).') 
    parser.add_argument('--end-row', type=int, default=10000, help='Dong ket thuc (khong bao gom).') 
    parser.add_argument('--num-rows', type=int, default=None, help='Chi nap N dong dau tien.') 
    return parser 
 
 
def main(): 
    args = build_parser().parse_args() 
 
    extractor_llm = make_llm() 
    neo4j_config = { 
        'uri': NEO4J_URI, 
        'user': NEO4J_USER, 
        'password': NEO4J_PASSWORD, 
    } 
 
    logger.info('Bat dau ingestion tu file: %s', args.csv_path) 
    run_ingestion( 
        csv_path=args.csv_path, 
        extractor_llm=extractor_llm, 
        neo4j_config=neo4j_config, 
        start_row=args.start_row, 
        end_row=args.end_row, 
        num_rows=args.num_rows, 
    ) 
 
 
if __name__ == '__main__': 
    main()
