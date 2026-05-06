"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { storage } from "../utils/storage";
import { apiFetch } from "../utils/api";

export default function AuthGuard({ children }) {
  const [authorized, setAuthorized] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/accept_account");

  useEffect(() => {
    if (isAuthPage) {
      setAuthorized(true);
      return;
    }

    const checkAuth = async () => {
      const isLoggedIn = storage.isLoggedIn();
      if (!isLoggedIn) {
        setAuthorized(false);
        router.push("/login");
        return;
      }
      setAuthorized(true);
    };

    checkAuth();
  }, [pathname, isAuthPage, router]);

  // Nếu là trang auth hoặc đã xác thực xong, cho hiện nội dung luôn
  if (isAuthPage || authorized) {
    return <>{children}</>;
  }

  // Chỉ hiện màn hình chờ khi thực sự cần chuyển hướng hoặc đang kiểm tra
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        background: "var(--bg-app)",
      }}
    >
      <p style={{ color: "var(--text-muted)" }}>
        Đang chuyển hướng...
      </p>
    </div>
  );
}
