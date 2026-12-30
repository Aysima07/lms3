import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist } from "next/font/google";
import Link from "next/link";
import { UstMenu } from "@/components/ust-menu";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Ders Yönetim Sistemi",
  description: "Öğrenci, öğretmen ve yöneticiler için ders yönetim sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="bg-ust text-white">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm sm:px-6">
            <Link href="/" className="text-base font-bold tracking-tight">
              Ders Yönetim Sistemi
            </Link>
            <Suspense>
              <UstMenu />
            </Suspense>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
