"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { apiFetch } from "@/utils/api";

export default function LayoutWrapper({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = pathname === "/login";
  
  const [profile, setProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (isAuthPage) {
      setAuthChecked(true);
      return;
    }
    
    apiFetch("/api/auth/profile", { method: "GET" })
      .then((data) => {
        if (data && data.rolename === "ADMIN") {
          setProfile(data);
          setAuthChecked(true);
        } else {
          alert("Lỗi: Tài khoản của bạn không có quyền truy cập trang Quản trị!");
          apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
          router.push("/login");
        }
      })
      .catch((err) => {
        console.warn("Chưa đăng nhập hoặc phiên hết hạn:", err.message);
        router.push("/login");
      });
  }, [pathname, isAuthPage, router]);

  if (!authChecked) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
        <p className="text-muted font-medium">Đang kiểm tra đăng nhập...</p>
      </div>
    );
  }

  if (isAuthPage) {
    return (
      <div className="app-container" style={{ justifyContent: "center", alignItems: "center", backgroundColor: "#F8FAFC" }}>
        {children}
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Topbar profile={profile} />
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}
