/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bắt buộc để Docker image dùng `node server.js` hoạt động
  output: 'standalone',
};

export default nextConfig;
