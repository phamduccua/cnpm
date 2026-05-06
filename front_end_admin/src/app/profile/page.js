"use client";

import { useState, useEffect } from "react";
import { User, Mail, Shield, Key, ChevronRight, Save, X } from "lucide-react";
import { apiFetch } from "@/utils/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isChangingPwd, setIsChangingPwd] = useState(false);
  const [passwords, setPasswords] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/api/auth/profile", { method: "GET" });
      setProfile(data);
    } catch (err) {
      console.error("Lỗi khi tải thông tin cá nhân:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("Mật khẩu mới không khớp!");
      return;
    }

    if (passwords.newPassword.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự!");
      return;
    }

    try {
      await apiFetch("/api/auth/update-password", {
        method: "PUT",
        body: JSON.stringify({
          username: profile.username,
          password: passwords.oldPassword,
          newPassword: passwords.newPassword,
        }),
      });
      setSuccess("Cập nhật mật khẩu thành công!");
      setIsChangingPwd(false);
      setPasswords({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setError(err.message || "Lỗi khi cập nhật mật khẩu.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-muted">Đang tải thông tin...</div>
      </div>
    );
  }

  if (!profile) {
    return <div className="text-danger">Không thể tải thông tin cá nhân.</div>;
  }

  const roleLabel = profile.rolename === "ADMIN" ? "Quản trị viên" : profile.rolename;

  return (
    <div className="profile-container">
      <div className="page-header">
        <h1 className="page-title">Hồ sơ cá nhân</h1>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="col-span-1">
          <div className="card text-center" style={{ padding: "2.5rem 1.5rem" }}>
            <div className="flex justify-center mb-4">
              <div 
                className="flex items-center justify-center" 
                style={{ 
                  width: 100, 
                  height: 100, 
                  backgroundColor: "#DBEAFE", 
                  color: "var(--primary)", 
                  borderRadius: "var(--radius-full)",
                  fontSize: "2.5rem",
                  fontWeight: 600
                }}
              >
                {profile.fullname ? profile.fullname.charAt(0).toUpperCase() : profile.username.charAt(0).toUpperCase()}
              </div>
            </div>
            <h2 className="text-xl font-semibold mb-1">{profile.fullname || profile.username}</h2>
            <p className="text-muted text-sm mb-4">{roleLabel}</p>
            <div className="badge badge-blue">Sẵn sàng</div>
          </div>

          <div className="card mt-6">
            <h3 className="font-semibold text-sm mb-4">Hoạt động</h3>
            <div className="flex-col gap-3">
              <div className="flex justify-between text-sm py-2" style={{ borderBottom: "1px solid var(--border-light)" }}>
                <span className="text-muted">Trạng thái</span>
                <span className="text-success font-medium">Hoạt động</span>
              </div>
              <div className="flex justify-between text-sm py-2">
                <span className="text-muted">Lần đăng nhập cuối</span>
                <span>Hôm nay</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Info & Settings */}
        <div className="col-span-2">
          <div className="card">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <User size={20} className="text-primary" /> Thông tin chi tiết
            </h3>
            
            <div className="grid grid-cols-2 gap-6 mb-8">
              <div className="form-group">
                <label className="text-xs font-semibold uppercase text-muted mb-2 block">Tên người dùng</label>
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border border-gray-100">
                  <User size={16} className="text-muted" />
                  <span className="text-sm">{profile.username}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="text-xs font-semibold uppercase text-muted mb-2 block">Địa chỉ Email</label>
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border border-gray-100">
                  <Mail size={16} className="text-muted" />
                  <span className="text-sm">{profile.email || "Chưa cập nhật"}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="text-xs font-semibold uppercase text-muted mb-2 block">Họ và tên</label>
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border border-gray-100">
                  <User size={16} className="text-muted" />
                  <span className="text-sm">{profile.fullname}</span>
                </div>
              </div>
              <div className="form-group">
                <label className="text-xs font-semibold uppercase text-muted mb-2 block">Quyền hạn</label>
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border border-gray-100">
                  <Shield size={16} className="text-muted" />
                  <span className="text-sm">{roleLabel}</span>
                </div>
              </div>
            </div>

            <div style={{ borderTop: "1px solid var(--border-light)", paddingTop: "2rem" }}>
              {!isChangingPwd ? (
                <div>
                  <h4 className="font-semibold mb-2">Bảo mật tài khoản</h4>
                  <p className="text-sm text-muted mb-4">Thay đổi mật khẩu thường xuyên để tăng cường bảo mật cho tài khoản quản trị.</p>
                  <button className="btn-secondary" onClick={() => setIsChangingPwd(true)}>
                    <Key size={16} /> Đổi mật khẩu
                  </button>
                  {success && <p className="text-success text-sm mt-2">{success}</p>}
                </div>
              ) : (
                <form onSubmit={handleUpdatePassword}>
                  <h4 className="font-semibold mb-4">Đổi mật khẩu</h4>
                  {error && <div className="text-danger text-sm mb-4 p-2 bg-red-50 rounded">{error}</div>}
                  
                  <div className="flex-col gap-4 max-w-md">
                    <div className="form-group">
                      <label className="text-sm mb-1 block">Mật khẩu hiện tại</label>
                      <input 
                        type="password" 
                        className="w-full"
                        value={passwords.oldPassword}
                        onChange={(e) => setPasswords({...passwords, oldPassword: e.target.value})}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="text-sm mb-1 block">Mật khẩu mới</label>
                      <input 
                        type="password" 
                        className="w-full"
                        value={passwords.newPassword}
                        onChange={(e) => setPasswords({...passwords, newPassword: e.target.value})}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="text-sm mb-1 block">Xác nhận mật khẩu mới</label>
                      <input 
                        type="password" 
                        className="w-full"
                        value={passwords.confirmPassword}
                        onChange={(e) => setPasswords({...passwords, confirmPassword: e.target.value})}
                        required
                      />
                    </div>
                    
                    <div className="flex gap-2 mt-2">
                      <button type="submit" className="btn-primary">
                        <Save size={16} /> Lưu thay đổi
                      </button>
                      <button type="button" className="btn-secondary" onClick={() => {setIsChangingPwd(false); setError("");}}>
                        <X size={16} /> Hủy
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
