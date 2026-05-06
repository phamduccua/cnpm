export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/**
 * Hàm gọi API chung cho toàn dự án
 * @param {string} endpoint - VD: "/api/auth/login"
 * @param {RequestInit} options - Tùy chọn Fetch (method, body, headers...)
 * @returns {Promise<any>}
 */
export async function apiFetch(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  // Tự động thêm credentials: "include" để gửi/nhận cookie (chứa token đăng nhập)
  const defaultOptions = {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, defaultOptions);

    // Parse JSON
    let data;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      let errorMessage = "Có lỗi xảy ra khi kết nối máy chủ.";
      if (typeof data === "object") {
        if (data.message) errorMessage = data.message;
        else errorMessage = JSON.stringify(data);
      } else if (typeof data === "string" && data.trim() !== "") {
        errorMessage = data;
      } else if (response.statusText) {
        errorMessage = response.statusText;
      }
      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    console.error(`API Fetch Error (${endpoint}):`, error);
    throw error;
  }
}
