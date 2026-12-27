import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CIN & LLPIN Checker — Decode Indian Company & LLP Identifiers",
  description:
    "Validate and decode Indian 21-character Corporate Identity Numbers (CIN) and LLPINs in bulk. Instant local decoding for CAs, lawyers, and business owners.",
  openGraph: {
    title: "CIN & LLPIN Checker",
    description:
      "Validate and decode Indian Corporate Identity Numbers (CIN) and LLPINs in bulk — locally in your browser.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "CIN & LLPIN Checker",
    description:
      "Validate and decode Indian Corporate Identity Numbers (CIN) and LLPINs in bulk.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-white text-[#181C2E] antialiased selection:bg-[#8B54A4]/15 selection:text-[#181C2E]">
        {children}
      </body>
    </html>
  );
}
