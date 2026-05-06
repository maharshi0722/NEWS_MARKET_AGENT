import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "News Markets Agent",
  description: "Autonomous Ritual agent for news-driven prediction market discovery"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-gray-300 font-body">
        <a className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4" href="#main">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
