import sys 
 
 
def main(): 
    if len(sys.argv) < 2: 
        command = 'chat' 
    elif sys.argv[1] in ['-h', '--help']: 
        print('Cach dung:') 
        print('  python main.py') 
        print('  python main.py chat') 
        print('  python main.py ingest [--csv-path PATH] [--start-row N] [--end-row N] [--num-rows N]') 
        print() 
        print('Mac dinh khong truyen tham so se chay chat.') 
        raise SystemExit(0) 
    else: 
        command = sys.argv[1] 
 
    if command not in ['ingest', 'chat']: 
        print(f'Lenh khong hop le: {command}') 
        raise SystemExit(1) 
 
    sys.argv = [sys.argv[0], *sys.argv[2:]] if len(sys.argv) > 1 else [sys.argv[0]] 
 
    if command == 'ingest': 
        from ingest_data import main as target_main 
    else: 
        from chat_cli import main as target_main 
 
    target_main() 
 
 
if __name__ == '__main__': 
    main()


# python -u "d:\graph-rag\crawl-data\graph_rag\main.py" ingest --start-row 0 --end-row 2000