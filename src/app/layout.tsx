import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Live Company Scraper",
  description: "Frontend-only live scraper for public company intelligence exports."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
