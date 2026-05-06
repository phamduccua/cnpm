"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Edit, Trash2, X, CheckCircle, MessageCircleQuestion } from "lucide-react";
import { apiFetch } from "@/utils/api";

export default function FAQPage() {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState("");
  
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFaqs();
  }, []);

  const fetchFaqs = async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/api/faq", { method: "GET" });
      setFaqs(data || []);
    } catch (err) {
      showToast(err.message || "Lỗi tải FAQ");
    } finally {
      setLoading(false);
    }
  };

  const [formData, setFormData] = useState({ question: "", answer: "" });

  const handleOpenModal = (faq = null) => {
    if (faq) {
      setFormData({ question: faq.question, answer: faq.answer });
      setEditingId(faq.id);
    } else {
      setFormData({ question: "", answer: "" });
      setEditingId(null);
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.question || !formData.answer) {
      alert("Vui lòng điền đủ thông tin!");
      return;
    }
    
    try {
      if (editingId) {
        await apiFetch(`/api/faq/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(formData),
        });
        showToast("Đã cập nhật FAQ thành công!");
      } else {
        await apiFetch("/api/faq", {
          method: "POST",
          body: JSON.stringify(formData),
        });
        showToast("Đã lưu FAQ thành công!");
      }
      setShowModal(false);
      fetchFaqs(); // Tải lại danh sách
    } catch (err) {
      showToast(err.message || "Lỗi khi lưu FAQ.");
    }
  };

  const handleDelete = async (id) => {
    if (confirm("Bạn có chắc muốn xóa câu hỏi này?")) {
      try {
        await apiFetch(`/api/faq/${id}`, { method: "DELETE" });
        showToast("Đã xóa FAQ!");
        fetchFaqs();
      } catch (err) {
        showToast(err.message || "Lỗi khi xoá FAQ.");
      }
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
          <h1 className="page-title">Quản lý Hỏi Đáp (FAQ)</h1>
          <p className="text-muted text-sm" style={{ marginTop: "0.25rem" }}>Quản lý bộ thư viện câu hỏi mẫu cho hệ thống</p>
        </div>
        <button className="btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={18} /> Thêm FAQ mới
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6" style={{ marginBottom: "2rem" }}>
        {[
          { title: "Tổng Câu Hỏi", value: faqs.length.toString(), color: "#F59E0B", icon: MessageCircleQuestion }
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

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom: "1.5rem" }}>
          <div className="flex items-center gap-2" style={{ width: "300px", position: "relative" }}>
            <Search size={18} color="var(--text-muted)" style={{ position: "absolute", left: "12px" }} />
            <input type="text" placeholder="Tìm câu hỏi..." style={{ width: "100%", paddingLeft: "36px" }} />
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: "60px" }}>ID</th>
                <th style={{ width: "30%" }}>Câu Hỏi</th>
                <th>Câu Trả Lời</th>
                <th style={{ width: "100px" }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="text-center py-4">Đang tải dữ liệu...</td></tr>
              ) : faqs.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-4">Không có dữ liệu FAQ</td></tr>
              ) : faqs.map((item) => (
                <tr key={item.id}>
                  <td>#{item.id}</td>
                  <td className="font-medium">{item.question}</td>
                  <td className="text-muted" style={{ maxWidth: "400px", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                    {item.answer}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-icon" onClick={() => handleOpenModal(item)}><Edit size={16} /></button>
                      <button className="btn-icon danger" onClick={() => handleDelete(item.id)}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(15, 23, 42, 0.5)", zIndex: 50, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div className="card" style={{ width: "550px", position: "relative" }}>
            <button className="btn-icon" style={{ position: "absolute", top: "1rem", right: "1rem" }} onClick={() => setShowModal(false)}>
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold" style={{ marginBottom: "1.5rem" }}>
              {editingId ? "Sửa Câu hỏi thường gặp" : "Cập nhật Câu hỏi thường gặp"}
            </h2>
            
            <form className="flex-col gap-4">
              <div>
                <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Câu hỏi (Question)</label>
                <input 
                  type="text" 
                  className="w-full" 
                  placeholder="Ví dụ: Làm thế nào để mở thẻ?" 
                  value={formData.question}
                  onChange={(e) => setFormData({...formData, question: e.target.value})}
                />
              </div>

              <div>
                <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Nội dung trả lời (Answer)</label>
                <textarea 
                  className="w-full" 
                  rows="5" 
                  placeholder="Câu trả lời tóm tắt cho khách hàng..."
                  value={formData.answer}
                  onChange={(e) => setFormData({...formData, answer: e.target.value})}
                ></textarea>
              </div>

              <div className="flex justify-end gap-3" style={{ marginTop: "1rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="button" className="btn-primary" onClick={handleSave}>
                  {editingId ? "Cập nhật FAQ" : "Lưu FAQ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div style={{ position: "fixed", bottom: "2rem", right: "2rem", backgroundColor: "#10B981", color: "white", padding: "1rem 1.5rem", borderRadius: "8px", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)", display: "flex", alignItems: "center", gap: "0.5rem", zIndex: 100, animation: "fadeIn 0.3s" }}>
          <CheckCircle size={20} /> <span className="font-medium text-sm">{toast}</span>
        </div>
      )}
    </div>
  );
}
