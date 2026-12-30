"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function MenuBaglantisi({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const yol = usePathname();
  const secili = yol === href || yol.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={secili ? "page" : undefined}
      className={`rounded-lg px-3 py-1.5 ${secili ? "bg-white/15 text-white" : "text-white/75 hover:text-white"}`}
    >
      {children}
    </Link>
  );
}
