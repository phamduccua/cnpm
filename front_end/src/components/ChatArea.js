"use client";

import { useState, useRef, useEffect } from 'react';
import { SendHorizontal, Sparkles, User, LogOut, Settings, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './ChatArea.module.css';
import AiGavelIcon from './AiGavelIcon';
import MarkdownRenderer from './MarkdownRenderer';
import { storage } from '../utils/storage';

export default function ChatArea({ messages, setMessages, currentSessionId, setCurrentSessionId }) {
  const router = useRouter();
  const [inputVal, setInputVal] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Dùng ref để tránh stale closure trong sendMsg
  // currentSessionId là prop từ page.js — ref luôn giữ giá trị mới nhất
  const sessionIdRef = useRef(currentSessionId);
  useEffect(() => {
    sessionIdRef.current = currentSessionId;
  }, [currentSessionId]);

  // Auto-resize textarea khi nội dung thay đổi
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  }, [inputVal]);

  useEffect(() => {
    async function loadProfile() {
      try {
        const { apiFetch } = await import('../utils/api');
        const data = await apiFetch('/api/auth/profile', { method: 'GET' });
        setProfile(data);
      } catch (err) {
        console.error("Failed to load profile", err);
      }
    }
    loadProfile();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const sendMsg = async (e) => {
    e.preventDefault();
    if (!inputVal.trim() || isLoading) return;

    const userText = inputVal;
    // Đọc sessionId từ ref — luôn là giá trị mới nhất, không bị stale closure
    const activeSessionId = sessionIdRef.current;

    setInputVal('');
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsLoading(true);

    try {
      const { apiFetch } = await import('../utils/api');
      const payload = {
        conversationId: activeSessionId ? Number(activeSessionId) : null,
        message: userText,
      };

      // POST /chat → trả về ChatMessageResponse
      const data = await apiFetch('/chat', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      // Lấy nội dung AI reply
      const aiText = typeof data === 'string'
        ? data
        : (data.content || data.answer || JSON.stringify(data));

      setMessages(prev => [...prev, { role: 'ai', text: aiText }]);

      // Nếu đây là tin nhắn ĐẦU TIÊN của conversation (chưa có activeSessionId),
      // cần lấy sessionId để các tin nhắn tiếp theo nối đúng vào session này.
      // Thử từ response trước, fallback bằng cách gọi GET /chat/history
      if (!activeSessionId) {
        let newSessionId = null;

        // Cách 1: lấy từ response (nếu BE mới trả về sessionId)
        if (data && data.sessionId) {
          newSessionId = data.sessionId;
        }

        // Cách 2 (fallback): gọi GET /chat/history, session mới nhất = item đầu tiên
        if (!newSessionId) {
          try {
            const history = await apiFetch('/chat/history', { method: 'GET' });
            if (history && history.length > 0) {
              newSessionId = history[0].id;
            }
          } catch (histErr) {
            console.error('Failed to fetch session from history', histErr);
          }
        }

        if (newSessionId) {
          sessionIdRef.current = newSessionId;   // cập nhật ref ngay lập tức
          setCurrentSessionId(newSessionId);      // cập nhật state để re-render
        }
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'ai',
        text: 'Xin lỗi, đã xảy ra lỗi khi kết nối với AI. Vui lòng thử lại.'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className={styles.mainChat}>
      <header className={styles.header}>
        <div className={styles.headerTab}>Chat với AI</div>
        <div className={styles.headerRight} ref={dropdownRef}>
          <div 
            className={styles.userProfile} 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <div className={styles.avatar}><User size={20} /></div>
          </div>
          
          {isDropdownOpen && (
            <div className={styles.dropdownMenu}>
              <div className={styles.dropdownHeader}>
                <p className={styles.dropdownName}>{profile ? profile.username : 'Đang tải...'}</p>
                <p className={styles.dropdownEmail}>{profile ? profile.email : '...'}</p>
              </div>
              <div className={styles.dropdownDivider}></div>
              <Link href="/profile" className={styles.dropdownItem}>
                <Settings size={16} /> Cài đặt &amp; Hồ sơ
              </Link>
              <div className={styles.dropdownDivider}></div>
              <button 
                className={`${styles.dropdownItem} ${styles.dropdownLogout}`}
                onClick={() => {
                  storage.logout();
                  router.push('/login');
                }}
              >
                <LogOut size={16} /> Đăng xuất
              </button>
            </div>
          )}
        </div>
      </header>
      
      <div className={styles.chatContainer}>
        {messages.length === 0 ? (
          <div className={styles.welcomeScreen}>
            <div className={styles.brandIcon}><AiGavelIcon size={48} /></div>
            <h2 className={styles.welcomeTitle}>
              Trợ lý pháp lý AI <Sparkles size={24} className={styles.sparkleTitle} />
            </h2>
            <p className={styles.welcomeSubtitle}>Hỏi tôi bất cứ vấn đề pháp lý nào bạn đang quan tâm.</p>
            
            <div className={styles.suggestionGrid}>
              <button onClick={() => setInputVal('Thủ tục thành lập công ty TNHH 1 thành viên')} className={styles.suggestionChip}>
                Thủ tục thành lập công ty TNHH 1 thành viên
              </button>
              <button onClick={() => setInputVal('Mức phạt vi phạm nồng độ cồn mới nhất')} className={styles.suggestionChip}>
                Mức phạt vi phạm nồng độ cồn mới nhất
              </button>
              <button onClick={() => setInputVal('Điều kiện hưởng lương hưu năm 2024')} className={styles.suggestionChip}>
                Điều kiện hưởng lương hưu năm 2024
              </button>
              <button onClick={() => setInputVal('Quy định về nghỉ thai sản đối với nam')} className={styles.suggestionChip}>
                Quy định về nghỉ thai sản đối với nam
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.messagesList}>
            {messages.map((m, idx) => (
              <div key={idx} className={`${styles.messageWrapper} ${m.role === 'user' ? styles.msgUser : styles.msgAi}`}>
                {m.role === 'ai' && (
                  <div className={styles.msgAvatarWrapper}>
                    <div className={styles.msgAvatarAi}><AiGavelIcon size={20} color="white" /></div>
                  </div>
                )}
                <div className={styles.messageBubble}>
                  {m.role === 'ai'
                    ? <MarkdownRenderer content={m.text} />
                    : <p style={{ whiteSpace: 'pre-wrap' }}>{m.text}</p>
                  }
                </div>
                {m.role === 'user' && (
                   <div className={styles.msgAvatarWrapper}>
                     <div className={styles.msgAvatarUser}><User size={16} /></div>
                   </div>
                )}
              </div>
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className={`${styles.messageWrapper} ${styles.msgAi}`}>
                <div className={styles.msgAvatarWrapper}>
                  <div className={styles.msgAvatarAi}><AiGavelIcon size={20} color="white" /></div>
                </div>
                <div className={styles.messageBubble}>
                  <div className={styles.typingIndicator}>
                    <span></span><span></span><span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className={styles.inputArea}>
        <div className={styles.inputContainer}>
          <form onSubmit={sendMsg} className={styles.inputForm}>
            <textarea 
              ref={textareaRef}
              className={styles.textarea}
              placeholder="Nhập câu hỏi pháp lý của bạn..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if(e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMsg(e);
                }
              }}
              disabled={isLoading}
            />
            <div className={styles.inputActions}>
              <button 
                type="submit" 
                className={`${styles.sendBtn} ${inputVal.trim() && !isLoading ? styles.sendActive : ''}`} 
                disabled={!inputVal.trim() || isLoading}
              >
                {isLoading ? <Loader2 size={18} className={styles.spinIcon} /> : <SendHorizontal size={18} />}
              </button>
            </div>
          </form>
          <div className={styles.inputDisclaimer}>
            AI chỉ mang tính chất tham khảo. Không phải tư vấn pháp lý chính thức.
          </div>
        </div>
      </div>
    </main>
  );
}
