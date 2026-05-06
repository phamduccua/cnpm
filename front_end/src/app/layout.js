import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({
  weight: ["300", "400", "500", "700"],
  variable: "--font-roboto",
  subsets: ["latin", "vietnamese"],
});

export const metadata = {
  title: "AI Tra Cứu Luật - Trợ lý AI Pháp luật đầu tiên",
  description: "AI Tra Cứu Luật là 1 sản phẩm công nghệ đột phá trong việc hỗ trợ và tư vấn pháp lý.",
};

import Providers from "../components/Providers";
import AuthGuard from "../components/AuthGuard";

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <head>
      </head>
      <body className={roboto.className}>
        <Providers>
          <AuthGuard>
            {children}
          </AuthGuard>
        </Providers>
      </body>
    </html>
  );
}
