"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Scale } from 'lucide-react';
import { apiFetch } from '../../../utils/api';
import styles from './docDetail.module.css';

export default function DocumentDetail() {
  const router = useRouter();
  const params = useParams();

  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      fetchDocDetail();
    }
  }, [params.id]);

  const fetchDocDetail = async () => {
    try {
      const data = await apiFetch(`/api/legal-documents/${params.id}`, { method: "GET" });
      setDocument(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Top Header */}
      <header className={styles.header}>
        <button onClick={() => router.back()} className={styles.backBtn}>
          <ArrowLeft size={20} /> Quay lại
        </button>
      </header>

      <div className={styles.readingOnly}>
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center" }}>Đang tải văn bản...</div>
        ) : !document ? (
          <div style={{ padding: "2rem", textAlign: "center" }}>Không tìm thấy văn bản!</div>
        ) : (
          <div className={styles.docPaper}>
            <div className={styles.docMeta}>
              <div className={styles.statusBadge}>{document.status ? 'Còn hiệu lực' : 'Hết hiệu lực'}</div>
              <p className={styles.docNumber}>Số: {document.title.split(' ')[0]}</p>
              <h1 className={styles.docTitle}>{document.title.toUpperCase()}</h1>
              <p className={styles.docSubMeta}>Ban hành: {document.issueDate ? document.issueDate.split('T')[0] : ''} • Cơ quan ban hành: {document.issuingAgency}</p>
              {document.link && (
                <a href={document.link} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", color: "var(--primary)", fontSize: "0.875rem", fontWeight: 500, marginTop: "0.5rem", textDecoration: "none" }}>
                  <Scale size={16} /> Xem văn bản gốc (Nguồn)
                </a>
              )}
            </div>

            <div className={styles.docBody}>
              {document.content ? (
                <div style={{ whiteSpace: "pre-wrap" }}>{document.content}</div>
              ) : (
                <div>Nội dung văn bản đang được cập nhật...</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
