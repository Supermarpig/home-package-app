import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toast } from "@/components/ui/toast";
import { Navigation } from "@/components/navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "包裹收發系統",
  description: "智慧包裹管理系統 - 快速登錄、即時通知、便捷簽收",
  keywords: ["包裹管理", "收發系統", "智慧管理", "通知系統", "包裹追蹤"],
  authors: [{ name: "包裹收發系統" }],
  creator: "包裹收發系統",
  publisher: "包裹收發系統",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://your-domain.com'), // TODO:請替換為你的實際網域
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "包裹收發系統",
    description: "智慧包裹管理系統 - 快速登錄、即時通知、便捷簽收",
    url: 'https://your-domain.com', // TODO:請替換為你的實際網域
    siteName: '包裹收發系統',
    images: [
      {
        url: '/og-image.png', // 我們需要創建這個圖片
        width: 1200,
        height: 630,
        alt: '包裹收發系統',
      },
    ],
    locale: 'zh_TW',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "包裹收發系統",
    description: "智慧包裹管理系統 - 快速登錄、即時通知、便捷簽收",
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Navigation />
        {children}
        <Toast />
      </body>
    </html>
  );
}
