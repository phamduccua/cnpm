"use client";

import { useEffect, useState } from "react";
import { Users, FileText, MessageCircleQuestion, Ticket, ArrowUpRight, User } from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/utils/api";

export default function Dashboard() {
  const [statsData, setStatsData] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, requestsRes] = await Promise.all([
        apiFetch("/api/admin/dashboard/stats"),
        apiFetch("/api/auth/stats/recent-users").catch(() => []),
        apiFetch("/api/support-request").catch(() => [])
      ]);

      if (statsRes) setStatsData(statsRes);
      if (usersRes) setRecentUsers(usersRes.slice(0, 4)); // Get top 4 recent users
      
      if (requestsRes) {
        // Filter pending requests and take top 3
        const pending = requestsRes.filter(r => r.status === 0 || r.status === null || r.status === undefined).slice(0, 3);
        setRecentRequests(pending);
      }
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatsConfig = () => {
    if (!statsData) return [
      { title: "Tổng Người Dùng", value: "-", change: "", icon: Users, color: "#3B82F6", href: "/users", detail: "Đang tải dữ liệu..." },
      { title: "Văn Bản Pháp Luật", value: "-", change: "", icon: FileText, color: "#10B981", href: "/documents", detail: "Đang tải dữ liệu..." },
      { title: "Câu Hỏi (FAQ)", value: "-", change: "", icon: MessageCircleQuestion, color: "#F59E0B", href: "/faqs", detail: "Đang tải dữ liệu..." },
      { title: "Yêu Cầu Hỗ Trợ", value: "-", change: "", icon: Ticket, color: "#EF4444", href: "/support-requests", detail: "Đang tải dữ liệu..." },
    ];

    return [
      { 
        title: "Tổng Người Dùng", 
        value: statsData.totalUsers?.toString() || "0", 
        change: `+${statsData.newUsersThisMonth || 0} tháng này`, 
        icon: Users, color: "#3B82F6", href: "/users", 
        detail: `+${statsData.newUsersThisWeek || 0} người mới tuần này` 
      },
      { 
        title: "Văn Bản Pháp Luật", 
        value: statsData.totalDocuments?.toString() || "0", 
        change: `${statsData.activeDocuments || 0} đang có hiệu lực`, 
        icon: FileText, color: "#10B981", href: "/documents", 
        detail: "Quản lý dữ liệu tra cứu" 
      },
      { 
        title: "Câu Hỏi (FAQ)", 
        value: statsData.totalFaqs?.toString() || "0", 
        change: "Kiến thức", 
        icon: MessageCircleQuestion, color: "#F59E0B", href: "/faqs", 
        detail: "Kho hỏi đáp pháp lý AI" 
      },
      { 
        title: "Yêu Cầu Hỗ Trợ", 
        value: statsData.totalSupportRequests?.toString() || "0", 
        change: `${statsData.pendingSupportRequests || 0} cần xử lý`, 
        icon: Ticket, color: "#EF4444", href: "/support-requests", 
        detail: `${statsData.resolvedSupportRequests || 0} đã giải quyết xong` 
      },
    ];
  };

  const stats = getStatsConfig();

  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tổng quan Hệ thống</h1>
          <p className="text-muted text-sm" style={{ marginTop: "0.25rem" }}>Theo dõi các chỉ số và hoạt động mới nhất</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-6" style={{ marginBottom: "2rem" }}>
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Link href={stat.href} key={idx} className="card hover:-translate-y-1 hover:shadow-lg transition-all duration-200" style={{ 
              padding: "1.5rem", 
              textDecoration: 'none', 
              display: 'block',
              cursor: 'pointer'
            }}>
              <div className="flex justify-between items-center" style={{ marginBottom: "1rem" }}>
                <span className="text-muted font-medium text-sm">{stat.title}</span>
                <div style={{ backgroundColor: `${stat.color}15`, color: stat.color, padding: "0.5rem", borderRadius: "var(--radius-md)" }}>
                  <Icon size={20} />
                </div>
              </div>
              <div className="flex items-center gap-2" style={{ marginBottom: "0.5rem" }}>
                <span className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>{stat.value}</span>
                {stat.change && (
                  <span className="text-xs font-medium" style={{ color: stat.change.startsWith("+") ? "#10B981" : "var(--text-muted)", display: "flex", alignItems: "center" }}>
                    {stat.change} {stat.change.startsWith("+") && <ArrowUpRight size={14} />}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted truncate" style={{ paddingTop: "0.75rem", borderTop: "1px dashed var(--border-light)" }}>
                {stat.detail}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Recent users section */}
        <div className="card">
          <div className="flex justify-between items-center" style={{ marginBottom: "1rem" }}>
            <h2 className="text-lg font-semibold">Người dùng mới gia nhập</h2>
            <Link href="/users" style={{ fontSize: "0.875rem", color: "var(--primary-color)", textDecoration: "none", fontWeight: "500" }}>Xem tất cả</Link>
          </div>
          <div className="flex-col gap-4">
            {loading ? (
               <p className="text-sm text-muted">Đang tải xuống dữ liệu...</p>
            ) : recentUsers.length === 0 ? (
               <p className="text-sm text-muted">Gần đây chưa có thành viên mới.</p>
            ) : (
              recentUsers.map((user, idx) => (
                <div key={user.userId || idx} className="flex items-center gap-4" style={{ paddingBottom: "1rem", borderBottom: idx !== recentUsers.length - 1 ? "1px solid var(--border-light)" : "none", marginBottom: idx !== recentUsers.length - 1 ? "1rem" : 0 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", backgroundColor: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <User size={20} color="var(--text-muted)" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{user.username || "Unknown"}</p>
                    <p className="text-xs text-muted">{user.email || "No email provided"}</p>
                  </div>
                  <span className="text-xs font-medium" style={{ color: user.rolename === 'ADMIN' ? '#EF4444' : '#10B981' }}>
                    {user.rolename || "CUSTOMER"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending support requests section */}
        <div className="card">
          <div className="flex justify-between items-center" style={{ marginBottom: "1rem" }}>
            <h2 className="text-lg font-semibold">Yêu cầu hỗ trợ (Cần xử lý)</h2>
            <Link href="/support-requests" style={{ fontSize: "0.875rem", color: "var(--primary-color)", textDecoration: "none", fontWeight: "500" }}>Xem tất cả</Link>
          </div>
          <div className="flex-col gap-4">
            {loading ? (
               <p className="text-sm text-muted">Đang tải xuống dữ liệu...</p>
            ) : recentRequests.length === 0 ? (
               <p className="text-sm text-muted text-center" style={{ padding: "2rem 0" }}>Tuyệt vời! Không có yêu cầu nào đang chờ tồn đọng.</p>
            ) : (
              recentRequests.map((req, idx) => (
                <div key={req.id || idx} className="flex items-center justify-between" style={{ padding: "1rem", backgroundColor: "#F8FAFC", borderRadius: "var(--radius-md)" }}>
                  <div style={{ maxWidth: "70%" }}>
                    <p className="text-sm font-medium truncate" style={{ marginBottom: "0.25rem" }}>{req.subject || "No subject"}</p>
                    <p className="text-xs text-muted truncate">User ID: #{req.userId || "?"}</p>
                  </div>
                  <Link href="/support-requests" className="btn-primary" style={{ padding: "0.25rem 0.75rem", height: "auto", fontSize: "0.75rem", textDecoration: 'none', display: 'inline-block', whiteSpace: 'nowrap' }}>Xử lý</Link>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
