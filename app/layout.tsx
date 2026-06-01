import type { Metadata } from "next";
import "./globals.css";
import { Backdrop } from "@/components/Backdrop";

export const metadata: Metadata = {
  title: "夢知 · AI 解夢",
  description:
    "把昨晚的夢說給夢知聽。它先問你最近的狀況,再用榮格象徵、傳統解夢、睡眠情緒科學三套框架交叉解讀,只把三邊都同意的地方標成高信賴。免費、不用註冊。夢境僅供自我覺察參考。",
  applicationName: "夢知",
  authors: [{ name: "Sean Weng" }],
  openGraph: {
    title: "夢知 · AI 解夢",
    description: "三套框架交叉解夢,先問近況再解,只挑三邊都同意的。免費、不用註冊。",
    locale: "zh_TW",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant-TW" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Backdrop />
        {children}
        <footer className="relative z-10 mt-auto border-t border-line/50 px-6 py-5 text-center">
          <p className="text-xs leading-5 tracking-wide text-muted/85">
            網站作者：<span className="text-aurora-soft">路澄 LUCE</span>
            <span className="mx-1.5 text-line">｜</span>
            Sean Weng
          </p>
          <p className="mx-auto mt-1 max-w-md text-[10px] leading-4 text-muted/45">
            個人非商業研究專案 · 解讀由 AI 詮釋,夢境僅供自我覺察參考,非醫療或心理診斷 ·
            AI 模型由 NVIDIA NIM 提供(感謝黃仁勳爸爸的免費開源模型)
          </p>
        </footer>
      </body>
    </html>
  );
}
