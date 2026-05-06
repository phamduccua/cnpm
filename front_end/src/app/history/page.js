"use client";

import { useState, useEffect } from 'react';
import styles from './history.module.css';
import Sidebar from '../../components/Sidebar';
import { Search, MessageSquare, Trash2, History } from 'lucide-react';
import Link from 'next/link';
import { storage } from '../../utils/storage';
import { useRouter } from 'next/navigation';

export default function HistoryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadHistory();
  }, []);

  /**
   * GET /chat/history → trả về List<ChatSessionSummaryResponse>
   * Mỗi item: { id, title, createdAt, updatedAt }  (không có messages)
   */
  const loadHistory = async () => {
    setLoading(true);
    try {
      const { apiFetch } = await import('../../utils/api');
      const data = await apiFetch('/chat/history', { method: 'GET' });
      // data: [{ id, title, createdAt, updatedAt }]
      const items = data.map(session => ({
        id: session.id,
        title: session.title || 'Cuộc trò chuyện không có tiêu đề',
        time: session.updatedAt
          ? new Date(session.updatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : '',
        fullDate: session.updatedAt || session.createdAt,
      }));
      setHistoryItems(items);
    } catch (err) {
      console.error('Failed to load history', err);
      setHistoryItems([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Khi user click vào 1 session → lưu sessionId vào storage rồi
   * chuyển về trang chủ. page.js sẽ đọc và gọi /chat/history/{sessionId}.
   */
  const handleViewSession = (id) => {
    storage.setActiveSession(id);
    router.push('/');
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Bạn có chắc chắn muốn xóa cuộc trò chuyện này?')) return;
    try {
      const { apiFetch } = await import('../../utils/api');
      await apiFetch(`/chat/session/${id}`, { method: 'DELETE' });
      setHistoryItems(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      alert('Không thể xóa cuộc trò chuyện. Vui lòng thử lại.');
    }
  };

  // Grouping logic theo ngày
  const groupHistory = (items) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const groups = {
      'Hôm nay': [],
      'Hôm qua': [],
      'Cũ hơn': []
    };

    items.forEach(item => {
      const itemDate = new Date(item.fullDate);
      itemDate.setHours(0, 0, 0, 0);

      if (itemDate.getTime() === today.getTime()) {
        groups['Hôm nay'].push(item);
      } else if (itemDate.getTime() === yesterday.getTime()) {
        groups['Hôm qua'].push(item);
      } else {
        groups['Cũ hơn'].push(item);
      }
    });

    return Object.entries(groups).filter(([_, sessions]) => sessions.length > 0);
  };

  const filteredItems = historyItems.filter(s =>
    s.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedHistory = groupHistory(filteredItems);

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className={styles.historyContent}>
          <div className={styles.historyBox}>

            <header className={styles.header}>
              <div className={styles.titleSection}>
                <h1 className={styles.title}>Lịch sử Tư vấn</h1>
              </div>

              <div className={styles.searchWrapper}>
                <Search size={18} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Tìm kiếm trong lịch sử cuộc trò chuyện..."
                  className={styles.searchInput}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </header>

            <div className={styles.historyList}>
              {loading ? (
                <div className={styles.emptyState}>
                  <div style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>Đang tải lịch sử...</div>
                </div>
              ) : groupedHistory.length > 0 ? (
                groupedHistory.map(([period, sessions], idx) => (
                  <div key={idx} className={styles.section}>
                    <h3 className={styles.sectionHeader}>{period}</h3>
                    <div className={styles.cardsGrid}>
                      {sessions.map((session) => (
                        <div
                          key={session.id}
                          className={styles.historyCard}
                          onClick={() => handleViewSession(session.id)}
                        >
                          <div className={styles.cardLeft}>
                            <div className={styles.iconWrapper}>
                              <MessageSquare size={20} />
                            </div>
                            <div className={styles.sessionInfo}>
                              <h4 className={styles.sessionTitle}>{session.title}</h4>
                            </div>
                          </div>

                          <div className={styles.cardRight}>
                            <span className={styles.timestamp}>{session.time}</span>
                            <button
                              className={styles.deleteBtn}
                              onClick={(e) => handleDelete(session.id, e)}
                              title="Xóa cuộc trò chuyện"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className={styles.emptyState}>
                  <History size={48} className={styles.emptyIcon} />
                  <p>{searchTerm ? `Không tìm thấy kết quả phù hợp với "${searchTerm}"` : 'Bạn chưa có lịch sử tư vấn nào.'}</p>
                  {!searchTerm && (
                    <Link href="/" className={styles.startBtn} style={{ textDecoration: 'none', marginTop: '1rem', color: 'var(--primary)', fontWeight: 'bold' }}>
                      Bắt đầu chat ngay
                    </Link>
                  )}
                </div>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
