import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "S.U.B.T.E.X.T. | What did she actually mean?",
  description:
    "A Bayesian pragmatics engine that reads the subtext in what she said, backed by linguistics research and a few honest questions."
};

export const viewport: Viewport = {
  themeColor: "#0B0C0E",
  colorScheme: "dark"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-[100dvh] bg-lab font-sans text-fg antialiased">
        {children}
      </body>
    </html>
  );
}
