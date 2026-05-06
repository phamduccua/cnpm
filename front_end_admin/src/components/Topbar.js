"use client";

import { useState, useRef, useEffect } from "react";
import { Bell, User, LogOut, Settings, Key, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Topbar({ profile }) {
  const [showProfile, setShowProfile] = useState(false);
  const router = useRouter();
  
  const displayName = profile?.fullname || profile?.username || "Admin User";
  const displayEmail = profile?.email || "admin@example.com";
  const displayRole = profile?.rolename === "ADMIN" ? "Quản trị viên" : (profile?.rolename || "Admin");

  const profileRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  const handleLogout = () => {
    if (confirm("Bạn có chắc chắn muốn đăng xuất?")) {
      router.push("/login"); // Mock logout navigation
    }
  };

  return (
    <header className="topbar" style={{ justifyContent: "flex-end" }}>
      {/* Search has been removed */}
      
      <div className="flex items-center gap-4">

        
        {/* User Profile Dropdown */}
        <div style={{ position: "relative" }} ref={profileRef}>
          <div 
            className="flex items-center gap-3" 
            style={{ cursor: "pointer", padding: "0.25rem", borderRadius: "var(--radius-md)", backgroundColor: showProfile ? "#F1F5F9" : "transparent" }}
            onClick={() => {
              setShowProfile(!showProfile);
            }}
          >
            <div className="flex flex-col" style={{ alignItems: "flex-end" }}>
              <span className="text-sm font-semibold">{displayName}</span>
              <span className="text-xs text-muted">{displayRole}</span>
            </div>
            <div className="flex items-center justify-center" style={{ width: 36, height: 36, backgroundColor: "#DBEAFE", color: "var(--primary)", borderRadius: "var(--radius-full)" }}>
              <User size={18} />
            </div>
          </div>

          {showProfile && (
            <div className="card" style={{ position: "absolute", top: "110%", right: 0, width: "220px", padding: "0.5rem 0", zIndex: 50 }}>
              <div style={{ padding: "0.5rem 1rem", borderBottom: "1px solid var(--border-light)", marginBottom: "0.5rem" }}>
                <p className="text-sm font-semibold">{displayName}</p>
                <p className="text-xs text-muted">{displayEmail}</p>
              </div>
              
              <div className="flex-col">
                <Link 
                  href="/profile" 
                  className="flex items-center gap-2 w-full text-sm" 
                  style={{ padding: "0.5rem 1rem", textAlign: "left", color: "var(--text-body)" }} 
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#F1F5F9'} 
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                  onClick={() => setShowProfile(false)}
                >
                  <User size={16} /> Hồ sơ cá nhân
                </Link>
                <Link 
                  href="/profile" 
                  className="flex items-center gap-2 w-full text-sm" 
                  style={{ padding: "0.5rem 1rem", textAlign: "left", color: "var(--text-body)" }} 
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#F1F5F9'} 
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                  onClick={() => setShowProfile(false)}
                >
                  <Settings size={16} /> Cài đặt hệ thống
                </Link>
                <Link 
                  href="/profile" 
                  className="flex items-center gap-2 w-full text-sm" 
                  style={{ padding: "0.5rem 1rem", textAlign: "left", color: "var(--text-body)" }} 
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#F1F5F9'} 
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                  onClick={() => setShowProfile(false)}
                >
                  <Key size={16} /> Đổi mật khẩu
                </Link>
              </div>
              
              <div style={{ borderTop: "1px solid var(--border-light)", marginTop: "0.5rem", paddingTop: "0.5rem" }}>
                <button 
                  className="flex items-center gap-2 w-full text-sm" 
                  style={{ padding: "0.5rem 1rem", textAlign: "left", color: "#EF4444" }} 
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#FEF2F2'} 
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                  onClick={handleLogout}
                >
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
