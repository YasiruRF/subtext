import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "S.U.B.T.E.X.T. — Forensic Pragmatics & Subtext Translation Engine",
  description:
    "Clinical Bayesian pragmatics decoder translating interpersonal subtext using linguistics research, GitHub NLP corpora, articles, and calibrated internet folklore."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-sky-500/30 selection:text-sky-200">
        <div className="fixed inset-0 scanline-overlay z-0" />
        <main className="relative z-10">{children}</main>
      </body>
    </html>
  );
}
