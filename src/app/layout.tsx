import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Data-Analytics Hackathon Platform | Exclusive Problem Lock & AI Senior Engineer Judging",
  description: "A single platform for 70 data-analytics teams with team-leader-only login, 1-team-per-problem exclusivity, and multi-agent AI judging featuring senior engineer personas and Playwright live demo testing.",
  keywords: "data analytics, hackathon platform, AI judging, Gemini API, Playwright testing, exclusive problem statements, team leader login",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-slate-100 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
