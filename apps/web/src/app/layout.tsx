import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap"
});

export const metadata: Metadata = {
  title: "S.U.B.T.E.X.T. | The Emotional Weather Service",
  description:
    "Is it fine, or is it fine? A Bayesian pragmatics engine that forecasts what she meant."
};

export const viewport: Viewport = {
  themeColor: "#0A0E17",
  colorScheme: "dark"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable}`}
    >
      <body className="min-h-[100dvh] bg-lab font-sans text-fg antialiased">
        {children}
      </body>
    </html>
  );
}
