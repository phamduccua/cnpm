import pandas as pd
from langchain_text_splitters import RecursiveCharacterTextSplitter
from config import CHUNK_SIZE, CHUNK_OVERLAP

def load_and_split_csv(
    csv_path: str,
    num_rows: int = None,
    start_row: int = None,
    end_row: int = None,
):
    """
    Đọc file CSV, tách nội dung thành các chunk.
    Trả về list các dict: {'text': str, 'metadata': dict}

    Quy tắc:
    - Nếu có start_row/end_row thì ưu tiên cắt theo khoảng [start_row:end_row]
    - Nếu không có start_row/end_row thì dùng num_rows để lấy N dòng đầu
    """
    df = pd.read_csv(csv_path)

    # Ưu tiên slice theo start_row/end_row nếu có
    if start_row is not None or end_row is not None:
        df = df.iloc[start_row:end_row]
    elif num_rows is not None:
        df = df.head(num_rows)

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\nĐiều", "\nKhoản", "\nMục", "\n\n", "\n", ". ", " "],
        keep_separator=True
    )

    chunks = []
    for idx, row in df.iterrows():
        title = str(row.get("title", "")).strip()
        link = str(row.get("link", "")).strip()
        content = str(row.get("content", "")).strip()

        if not title or not content:
            continue

        full_text = f"{title}\n\n{content}"
        splitted = text_splitter.split_text(full_text)

        for i, chunk in enumerate(splitted):
            chunks.append({
                "text": chunk,
                "metadata": {
                    "title": title,
                    "link": link,
                    "row_index": idx,
                    "chunk_index": i,
                    "total_chunks": len(splitted),
                }
            })

    return chunks