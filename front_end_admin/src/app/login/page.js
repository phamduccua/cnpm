"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User } from "lucide-react";
import { apiFetch } from "@/utils/api";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      // Chuyển hướng về trang chủ
      router.push("/");
    } catch (err) {
      setError(err.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ width: "400px", padding: "2.5rem 2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div style={{ textAlign: "center", marginBottom: "0.5rem" }}>
        <div className="flex items-center justify-center bg-blue-600 rounded-md" style={{ width: 48, height: 48, backgroundColor: "var(--primary)", margin: "0 auto 1rem" }}>
          <span style={{ fontSize: 24, color: "white" }}>⚖️</span>
        </div>
        <h1 className="text-2xl font-bold">Admin Đăng Nhập</h1>
        <p className="text-muted text-sm" style={{ marginTop: "0.5rem" }}>Đăng nhập để vào hệ thống quản trị</p>
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleLogin}>
        {error && (
          <div style={{ backgroundColor: "#FEE2E2", color: "#DC2626", padding: "0.75rem", borderRadius: "8px", fontSize: "0.875rem", textAlign: "center" }}>
            {error}
          </div>
        )}

        <div>
          <label className="text-sm font-medium" style={{ display: "block", marginBottom: "0.5rem" }}>Tên đăng nhập</label>
          <div style={{ position: "relative" }}>
            <User size={18} color="var(--text-muted)" style={{ position: "absolute", left: "12px", top: "10px" }} />
            <input 
              type="text" 
              placeholder="Nhập username" 
              className="w-full" 
              style={{ paddingLeft: "36px" }}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
        </div>

        <div>
           <div className="flex justify-between items-center" style={{ marginBottom: "0.5rem" }}>
            <label className="text-sm font-medium">Mật khẩu</label>
            <a href="#" className="text-xs text-primary">Quên mật khẩu?</a>
          </div>
          <div style={{ position: "relative" }}>
            <Lock size={18} color="var(--text-muted)" style={{ position: "absolute", left: "12px", top: "10px" }} />
            <input 
              type="password" 
              placeholder="••••••••" 
              className="w-full" 
              style={{ paddingLeft: "36px" }}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary w-full" style={{ marginTop: "0.5rem", height: "44px" }} disabled={loading}>
          {loading ? "Đang xử lý..." : "Đăng nhập hệ thống"}
        </button>
      </form>


    </div>
  );
}
