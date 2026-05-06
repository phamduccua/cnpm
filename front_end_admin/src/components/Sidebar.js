"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Users, 
  MessageCircleQuestion, 
  Ticket, 
  FolderTree, 
  FileText 
} from "lucide-react";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Người Dùng", href: "/users", icon: Users },
  { name: "Hỏi Đáp (FAQ)", href: "/faqs", icon: MessageCircleQuestion },
  { name: "Yêu Cầu Hỗ Trợ", href: "/support-requests", icon: Ticket },
  { name: "Danh Mục", href: "/categories", icon: FolderTree },
  { name: "Văn Bản Pháp Luật", href: "/documents", icon: FileText },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center bg-blue-600 rounded-md" style={{ width: 32, height: 32, backgroundColor: "var(--primary)"}}>
            <span style={{ fontSize: 18, color: "white" }}>⚖️</span>
          </div>
          <span>Admin Portal</span>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`sidebar-item ${isActive ? "active" : ""}`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
      
      <div style={{ padding: "1.5rem", borderTop: "1px solid var(--border-sidebar)", fontSize: "0.75rem", color: "var(--text-muted)", textAlign: "center" }}>
        © 2026 Legal AI Admin
      </div>
    </aside>
  );
}
