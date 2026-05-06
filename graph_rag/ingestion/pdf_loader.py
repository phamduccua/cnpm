import logging
from pathlib import Path

import pdfplumber
from langchain_text_splitters import RecursiveCharacterTextSplitter

from config import CHUNK_SIZE, CHUNK_OVERLAP

logger = logging.getLogger(__name__)


def load_and_split_pdf(pdf_path: str, title: str = None) -> list:
    """
    Đọc PDF và chia thành các chunks, trả về cùng định dạng với load_and_split_csv().

    Returns:
        list of {"text": str, "metadata": {"title", "source", "page", "chunk_index", "total_chunks"}}
    """
    path = Path(pdf_path)
    doc_title = title or path.stem

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\nĐiều", "\nKhoản", "\nMục", "\n\n", "\n", ". ", " "],
        keep_separator=True,
    )

    chunks = []
    with pdfplumber.open(pdf_path) as pdf:
        for page_num, page in enumerate(pdf.pages, start=1):
            page_text = (page.extract_text() or "").strip()
            if not page_text:
                logger.debug("Trang %s trong '%s' không có text, bỏ qua.", page_num, doc_title)
                continue

            splits = text_splitter.split_text(page_text)
            for i, chunk_text in enumerate(splits):
                chunks.append({
                    "text": chunk_text,
                    "metadata": {
                        "title": doc_title,
                        "source": str(path),
                        "page": page_num,
                        "chunk_index": i,
                        "total_chunks": len(splits),
                    },
                })

    logger.info("Da tao %s chunks tu PDF '%s'.", len(chunks), doc_title)
    return chunks
