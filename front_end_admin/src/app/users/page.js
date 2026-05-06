"use client";

import { useState, useEffect } from "react";
import { Search, Edit, Trash2, X, CheckCircle, Users } from "lucide-react";
import { apiFetch } from "@/utils/api";

export default function UsersPage() {
  const [toast, setToast] = useState("");
  const [editModal, setEditModal] = useState({ open: false, user: null });

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newUsersThisMonth, setNewUsersThisMonth] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  useEffect(() => {
    fetchUsers();
    fetchMonthlyStats();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/api/auth/users", { method: "GET" });
      setUsers(data || []);
    } catch (err) {
      showToast(err.message || "Không thể tải danh sách người dùng.");
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyStats = async () => {
    try {
      const now = new Date();
      const data = await apiFetch(
        `/api/auth/stats/monthly-users?month=${now.getMonth() + 1}&year=${now.getFullYear()}`,
        { method: "GET" }
      );
      setNewUsersThisMonth(data?.count || 0);
    } catch (err) {
      console.warn("Không lấy được thống kê tháng:", err);
    }
  };

  const [formRole, setFormRole] = useState("CUSTOMER");

  const handleEdit = (u) => {
    setEditModal({ open: true, user: u });
    setFormRole(u.rolename || "CUSTOMER");
  };

  const handleUpdateRole = async () => {
    try {
      await apiFetch(`/api/auth/users/${editModal.user.userId}/role`, {
        method: "PUT",
        body: JSON.stringify({ role: formRole }),
      });
      showToast("Đã cập nhật quyền thành công!");
      setEditModal({ open: false, user: null });
      fetchUsers();
    } catch (err) {
      showToast(err.message || "Lỗi khi cập nhật quyền.");
    }
  };

  const handleDelete = async (id) => {
    if (confirm("Xóa vĩnh viễn người dùng này khỏi hệ thống?")) {
      try {
        await apiFetch(`/api/auth/users/${id}`, { method: "DELETE" });
        showToast("Đã xóa người dùng thành công!");
        fetchUsers();
      } catch (err) {
        showToast(err.message || "Lỗi khi xóa người dùng.");
      }
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  // Lọc theo search + role
  const filteredUsers = users.filter((u) => {
    const matchSearch =
      !searchTerm ||
      u.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.fullname?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = !roleFilter || u.rolename === roleFilter;
    return matchSearch && matchRole;
  });

  return (
    <div className="flex-col w-full h-full">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Người Dùng</h1>
          <p className="text-muted text-sm" style={{ marginTop: "0.25rem" }}>Xem danh sách hồ sơ người dùng và phân quyền</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6" style={{ marginBottom: "2rem" }}>
        {[
          { title: "Tổng Người Dùng", value: users.length.toString(), color: "#3B82F6", icon: Users },
          { title: "Người dùng mới (Tháng này)", value: `+${newUsersThisMonth}`, color: "#10B981", icon: Users },
          { title: "Tài khoản Admin", value: users.filter(u => u.rolename === 'ADMIN').length.toString(), color: "#F59E0B", icon: CheckCircle }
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
            <input
              type="text"
              placeholder="Tìm kiếm người dùng..."
              style={{ width: "100%", paddingLeft: "36px" }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select style={{ width: 150 }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">Mọi quyền</option>
            <option value="ADMIN">Admin</option>
            <option value="CUSTOMER">User</option>
          </select>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Quyền (Role)</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="text-center py-4">Đang tải dữ liệu...</td></tr>
              ) : filteredUsers.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-4">Chưa có người dùng nào.</td></tr>
              ) : filteredUsers.map((item) => (
                <tr key={item.userId}>
                  <td>#{item.userId}</td>
                  <td className="font-medium">{item.username}</td>
                  <td className="text-muted">{item.fullname || '---'}</td>
                  <td className="text-muted">{item.email}</td>
                  <td>
                    <span className={`badge ${item.rolename === 'ADMIN' ? 'badge-blue' : 'badge-success'}`}>
                      {item.rolename || 'CUSTOMER'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-icon" onClick={() => handleEdit(item)} title="Sửa quyền"><Edit size={16} /></button>
                      <button className="btn-icon danger" onClick={() => handleDelete(item.userId)} title="Xóa"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editModal.open && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(15, 23, 42, 0.5)", zIndex: 50, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div className="card" style={{ width: "450px", position: "relative" }}>
            <button className="btn-icon" style={{ position: "absolute", top: "1rem", right: "1rem" }} onClick={() => setEditModal({ open: false, user: null })}>
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold" style={{ marginBottom: "1.5rem" }}>Chỉnh sửa hồ sơ User #{editModal.user.userId}</h2>
            
            <form className="flex-col gap-4">
              <div>
                <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Username</label>
                <input type="text" className="w-full text-muted" value={editModal.user.username} disabled style={{ backgroundColor: "#F1F5F9" }} />
              </div>
              
              <div>
                <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Họ và tên</label>
                <input type="text" className="w-full text-muted" value={editModal.user.fullname || '---'} disabled style={{ backgroundColor: "#F1F5F9" }} />
              </div>
              
              <div>
                <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Email</label>
                <input type="text" className="w-full text-muted" value={editModal.user.email} disabled style={{ backgroundColor: "#F1F5F9" }} />
              </div>

              <div>
                <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Cấp quyền hệ thống (Role)</label>
                <select className="w-full" value={formRole} onChange={(e) => setFormRole(e.target.value)}>
                  <option value="ADMIN">Quản trị viên (Admin)</option>
                  <option value="CUSTOMER">Khách hàng (User)</option>
                </select>
                <p className="text-xs text-muted" style={{ marginTop: "0.5rem" }}>Chỉ Admin mới có thể truy cập trang quản trị này.</p>
              </div>

              <div className="flex justify-end gap-3" style={{ marginTop: "1rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setEditModal({ open: false, user: null })}>Hủy bỏ</button>
                <button type="button" className="btn-primary" onClick={handleUpdateRole}>Lưu cấp quyền</button>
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
