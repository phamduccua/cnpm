"use client";

import { useState, useEffect } from "react";
import { Search, Mail, Trash2, X, CheckCircle, Ticket } from "lucide-react";
import { apiFetch } from "@/utils/api";

export default function SupportRequestsPage() {
  const [replyModal, setReplyModal] = useState({ open: false, ticketId: null });
  const [toast, setToast] = useState("");
  const [replyMsg, setReplyMsg] = useState("");

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/api/support-request", { method: "GET" });
      setTickets(data || []);
    } catch (err) {
      showToast(err.message || "Lỗi tải Yêu cầu hỗ trợ");
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyMsg) {
      alert("Vui lòng nhập nội dung trả lời!");
      return;
    }

    try {
      await apiFetch(`/api/support-request/${replyModal.ticketId}/reply`, {
        method: "POST",
        body: JSON.stringify({ replyMessage: replyMsg }),
      });
      // Optionally update status to 1 if we update it manually or just re-fetch
      setReplyModal({ open: false, ticketId: null });
      setReplyMsg("");
      showToast("Đã gửi email phản hồi tới Người dùng!");
      fetchTickets();
    } catch (err) {
      showToast(err.message || "Lỗi khi gửi phản hồi.");
    }
  };

  const handleDelete = async (id) => {
    if (confirm("Chắc chắn xóa ticket này?")) {
      try {
        await apiFetch(`/api/support-request/${id}`, { method: "DELETE" });
        showToast("Đã xóa ticket.");
        fetchTickets();
      } catch (err) {
        showToast(err.message || "Lỗi khi xóa ticket.");
      }
    }
  };

  const handleUpdateStatus = async (ticket, newStatus) => {
    try {
      await apiFetch(`/api/support-request/${ticket.id}`, {
        method: "PUT",
        body: JSON.stringify({
          ...ticket,
          status: newStatus,
        }),
      });
      showToast("Đã cập nhật trạng thái!");
      fetchTickets();
    } catch (err) {
      showToast(err.message || "Lỗi cập nhật trạng thái.");
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="flex-col w-full h-full position-relative">
      <div className="page-header">
        <div>
          <h1 className="page-title">Yêu Cầu Hỗ Trợ</h1>
          <p className="text-muted text-sm" style={{ marginTop: "0.25rem" }}>
            Xử lý các tickets phản ánh và thắc mắc từ người dùng
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6" style={{ marginBottom: "2rem" }}>
        {[
          { title: "Tổng Yêu Cầu", value: tickets.length.toString(), color: "#3B82F6", icon: Ticket },
          { title: "Chưa Xử Lý", value: tickets.filter(t => t.status === 0 || !t.status).length.toString(), color: "#EF4444", icon: Ticket },
          { title: "Đã Giải Quyết", value: tickets.filter(t => t.status === 2).length.toString(), color: "#10B981", icon: CheckCircle }
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="card" style={{ padding: "1.5rem" }}>
              <div className="flex justify-between items-center" style={{ marginBottom: "1rem" }}>
                <span className="text-muted font-medium text-sm">{stat.title}</span>
                <div style={{ backgroundColor: `${stat.color}15`, color: stat.color, padding: "0.5rem", borderRadius: "var(--radius-md)" }}>
                  <Icon size={20} />
                </div>
              </div>
              <div className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>{stat.value}</div>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ zIndex: 1 }}>
        <div
          className="flex justify-between items-center"
          style={{ marginBottom: "1.5rem" }}
        >
          <div
            className="flex items-center gap-2"
            style={{ width: "300px", position: "relative" }}
          >
            <Search
              size={18}
              color="var(--text-muted)"
              style={{ position: "absolute", left: "12px" }}
            />
            <input
              type="text"
              placeholder="Tìm ID hoặc Tiêu đề..."
              style={{ width: "100%", paddingLeft: "36px" }}
            />
          </div>
          <div className="flex gap-2">
            <select style={{ width: 150 }}>
              <option value="">Tất cả trạng thái</option>
              <option value="0">Chưa xử lý</option>
              <option value="1">Đã trả lời</option>
            </select>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: "80px" }}>Ticket ID</th>
                <th>Tiêu Đề</th>
                <th>Người Gửi (User ID)</th>
                <th>Trạng Thái</th>
                <th style={{ width: "120px" }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center py-4">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-4">
                    Không có ticket nào.
                  </td>
                </tr>
              ) : (
                tickets.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td className="font-medium">{item.subject}</td>
                    <td>User #{item.userId}</td>
                    <td style={{ width: "160px" }}>
                      <select
                        className={`badge ${item.status === 0 ? "badge-warning" : item.status === 1 ? "badge-blue" : "badge-success"}`}
                        value={item.status || 0}
                        onChange={(e) =>
                          handleUpdateStatus(item, parseInt(e.target.value))
                        }
                        style={{
                          border: "none",
                          outline: "none",
                          cursor: "pointer",
                          appearance: "none",
                          padding: "0.25rem 0.75rem",
                          width: "100%",
                          textAlign: "center",
                        }}
                      >
                        <option value={0} style={{ color: "black" }}>
                          Chưa xử lý
                        </option>
                        <option value={1} style={{ color: "black" }}>
                          Đang xử lý
                        </option>
                        <option value={2} style={{ color: "black" }}>
                          Đã giải quyết
                        </option>
                      </select>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="btn-icon"
                          title="Xem & Phản hồi"
                          onClick={() =>
                            setReplyModal({ open: true, ticketId: item.id })
                          }
                        >
                          <Mail size={16} />
                        </button>
                        <button
                          className="btn-icon danger"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {replyModal.open && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.5)",
            zIndex: 50,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            className="card"
            style={{ width: "500px", position: "relative" }}
          >
            <button
              className="btn-icon"
              style={{ position: "absolute", top: "1rem", right: "1rem" }}
              onClick={() => setReplyModal({ open: false, ticketId: null })}
            >
              <X size={20} />
            </button>
            <h2
              className="text-xl font-bold"
              style={{ marginBottom: "0.25rem" }}
            >
              Phản hồi Ticket #{replyModal.ticketId}
            </h2>
            <p
              className="text-sm text-muted"
              style={{ marginBottom: "1.5rem" }}
            >
              Nội dung sẽ được gửi thẳng vào email của người dùng.
            </p>

            <form className="flex-col gap-4">
              <div>
                <label
                  className="text-sm font-medium"
                  style={{ display: "block", marginBottom: "0.5rem" }}
                >
                  Nội dung trả lời (Reply Message)
                </label>
                <textarea
                  className="w-full"
                  rows="5"
                  placeholder="Chào bạn, hệ thống đã ghi nhận lỗi..."
                  value={replyMsg}
                  onChange={(e) => setReplyMsg(e.target.value)}
                ></textarea>
              </div>

              <div
                className="flex justify-end gap-3"
                style={{ marginTop: "1rem" }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setReplyModal({ open: false, ticketId: null })}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ backgroundColor: "#10B981" }}
                  onClick={handleSendReply}
                >
                  Gửi Phản Hồi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "2rem",
            right: "2rem",
            backgroundColor: "#10B981",
            color: "white",
            padding: "1rem 1.5rem",
            borderRadius: "8px",
            boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            zIndex: 100,
            animation: "fadeIn 0.3s",
          }}
        >
          <CheckCircle size={20} />{" "}
          <span className="font-medium text-sm">{toast}</span>
        </div>
      )}
    </div>
  );
}
