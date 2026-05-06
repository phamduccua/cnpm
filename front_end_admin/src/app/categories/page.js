"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, CheckCircle } from "lucide-react";
import { apiFetch } from "@/utils/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/api/legal-categories", { method: "GET" });
      setCategories(data || []);
    } catch (err) {
      showToast(err.message || "Lỗi tải Danh mục");
    } finally {
      setLoading(false);
    }
  };

  const [formName, setFormName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState("");

  const handleEdit = (cat) => {
    setFormName(cat.name);
    setEditingId(cat.id);
  };

  const handleSave = async () => {
    if (!formName) {
      alert("Vui lòng nhập tên danh mục!");
      return;
    }
    
    try {
      if (editingId) {
        await apiFetch(`/api/legal-categories/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({ name: formName }),
        });
        showToast("Đã cập nhật Danh mục!");
      } else {
        await apiFetch("/api/legal-categories", {
          method: "POST",
          body: JSON.stringify({ name: formName }),
        });
        showToast("Đã lưu Danh mục thành công!");
      }
      setFormName("");
      setEditingId(null);
      fetchCategories();
    } catch (err) {
      showToast(err.message || "Có lỗi xảy ra khi lưu.");
    }
  };

  const handleClear = () => {
    setFormName("");
    setEditingId(null);
  };

  const handleDelete = async (id) => {
    if (confirm("Xóa danh mục pháp lý này?")) {
      try {
        await apiFetch(`/api/legal-categories/${id}`, { method: "DELETE" });
        if (editingId === id) handleClear();
        showToast("Đã xóa danh mục!");
        fetchCategories();
      } catch (err) {
        showToast(err.message || "Có lỗi khi xóa.");
      }
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="flex-col w-full h-full">
      <div className="page-header">
        <div>
          <h1 className="page-title">Danh Mục Pháp Lý</h1>
          <p className="text-muted text-sm" style={{ marginTop: "0.25rem" }}>Phân loại các văn bản luật theo từng lĩnh vực</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="card" style={{ gridColumn: 'span 1' }}>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: "80px" }}>ID</th>
                  <th>Tên Danh Mục</th>
                  <th style={{ width: "100px", textAlign: "right" }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="3" className="text-center py-4">Đang tải dữ liệu...</td></tr>
                ) : categories.length === 0 ? (
                  <tr><td colSpan="3" className="text-center py-4">Chưa có danh mục nào.</td></tr>
                ) : categories.map((item) => (
                  <tr key={item.id} style={{ backgroundColor: editingId === item.id ? '#DBEAFE' : 'transparent' }}>
                    <td>#{item.id}</td>
                    <td className="font-medium">{item.name}</td>
                    <td>
                      <div className="flex gap-2 justify-end">
                        <button className="btn-icon" onClick={() => handleEdit(item)}><Edit size={16} /></button>
                        <button className="btn-icon danger" onClick={() => handleDelete(item.id)}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        <div className="card h-full" style={{ alignSelf: "start", padding: "2rem" }}>
          <h2 className="text-lg font-semibold" style={{ marginBottom: "1.5rem" }}>
            {editingId ? "Sửa Danh mục" : "Thêm Danh mục mới"}
          </h2>
          <div className="flex-col gap-4">
             <div>
                <label className="text-sm font-medium text-heading" style={{ display: "block", marginBottom: "0.5rem" }}>Tên danh mục</label>
                <input 
                  type="text" 
                  className="w-full" 
                  placeholder="Ví dụ: Luật Đất đai..." 
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                />
             </div>
             <div className="flex justify-end gap-2" style={{ marginTop: "1rem" }}>
                <button className="btn-secondary" onClick={handleClear}>Xoá trắng</button>
                <button className="btn-primary" onClick={handleSave}>
                  {editingId ? "Cập nhật" : "Lưu Danh mục"}
                </button>
             </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div style={{ position: "fixed", bottom: "2rem", right: "2rem", backgroundColor: "#10B981", color: "white", padding: "1rem 1.5rem", borderRadius: "8px", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)", display: "flex", alignItems: "center", gap: "0.5rem", zIndex: 100, animation: "fadeIn 0.3s" }}>
          <CheckCircle size={20} /> <span className="font-medium text-sm">{toast}</span>
        </div>
      )}
    </div>
  );
}
