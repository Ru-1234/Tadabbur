import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Amiri_Quran, Nunito } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const amiriQuran = Amiri_Quran({ weight: "400", subsets: ["arabic"], variable: "--font-amiri-quran" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });

export const metadata: Metadata = {
  title: { default: "Tadabbur", template: "%s · Tadabbur" },
  description: "Learn Quranic Arabic in context: word study, root families, sources and private reflection.",
};

export const viewport: Viewport = { themeColor: "#3c5bb8" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // translate="no": browser auto-translation can distort vetted translations.
    <html lang="en" translate="no" className={`${amiriQuran.variable} ${nunito.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
