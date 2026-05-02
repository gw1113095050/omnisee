import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "天眼通 — AI 品牌战略体检",
  description: "扫码就能做战略体检，10分钟看清品牌问题",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-white text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
