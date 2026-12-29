
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google";
import "./globals.css";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { LanguageProvider } from "@/context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext";

const englishFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-english",
  weight: ["400", "500", "600", "700", "800"],
});

const banglaFont = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  variable: "--font-bangla",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "BUS JATRA | Smart Bus Transportation Bangladesh",
  description: "A smarter way to travel across Bangladesh.",
};

const themeInitScript = `(() => { try { const s = localStorage.getItem('bus-jatra-theme'); const t = s === 'light' || s === 'dark' ? s : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); document.documentElement.dataset.theme = t; } catch {} })();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body
        className={`${englishFont.variable} ${banglaFont.variable} m-0 min-h-screen flex flex-col app-surface`}
      >
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>
          <LanguageProvider>
            <Navbar />
            <main className="flex-1 app-surface">{children}</main>
            <Footer />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
