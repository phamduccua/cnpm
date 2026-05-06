"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { apiFetch } from "@/utils/api";
import Link from "next/link";

function AcceptAccountContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const [status, setStatus] = useState("loading"); // loading, success, error
  const [message, setMessage] = useState("Đang xử lý kích hoạt tài khoản Admin...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Không tìm thấy mã xác thực (Token) trong đường dẫn.");
      return;
    }

    const verifyToken = async () => {
      try {
        const res = await apiFetch(`/api/auth/accept_account?token=${token}`, {
          method: "GET",
        });
        setStatus("success");
        setMessage(res?.message || "Tài khoản của bạn đã được kích hoạt thành công!");
      } catch (err) {
        setStatus("error");
        setMessage(err.message || "Mã kích hoạt không hợp lệ, hoặc đã hết hạn.");
      }
    };

    verifyToken();
  }, [token]);

  return (
    <div className="flex justify-center items-center h-screen bg-slate-50 relative overflow-hidden text-slate-800 p-4">
      <div className="card w-full max-w-md relative z-10 shadow-lg text-center" style={{ padding: '3rem 2rem' }}>
        
        {status === "loading" && (
          <>
            <Loader2 size={56} className="animate-spin" color="var(--primary)" style={{ margin: "0 auto 1.5rem" }} />
            <h2 className="text-xl font-bold mb-2">Đang kích hoạt...</h2>
            <p className="text-muted">{message}</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle size={56} color="#16a34a" style={{ margin: "0 auto 1.5rem" }} />
            <h2 className="text-xl font-bold mb-2" style={{ color: "#16a34a" }}>Kích hoạt thành công!</h2>
            <p className="text-muted" style={{ marginBottom: "2rem" }}>
              {message} <br /> Bây giờ bạn đã có thể đăng nhập vào bảng điều khiển Admin.
            </p>
            <button className="btn-primary w-full" onClick={() => router.push("/login")}>
              Đến trang Đăng nhập
            </button>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle size={56} color="#dc2626" style={{ margin: "0 auto 1.5rem" }} />
            <h2 className="text-xl font-bold mb-2" style={{ color: "#dc2626" }}>Kích hoạt thất bại</h2>
            <p className="text-muted" style={{ marginBottom: "2rem" }}>
              {message}
            </p>
            <button className="btn-primary w-full" onClick={() => router.push("/login")}>
              Quay lại trang Đăng nhập
            </button>
          </>
        )}

      </div>
    </div>
  );
}

export default function AcceptAccountPage() {
  return (
    <Suspense fallback={<div>Đang tải giao diện...</div>}>
      <AcceptAccountContent />
    </Suspense>
  );
}
