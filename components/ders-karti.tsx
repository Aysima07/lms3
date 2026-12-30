import Link from "next/link";
import { adSoyad } from "@/lib/bicim";
import type { Kisi } from "@/lib/tipler";
import { dersRengi } from "./sayfa";

export type DersOzeti = {
  id: number;
  ad: string;
  aciklama: string;
  ogretmen: Kisi | null;
};

export function DersKarti({
  ders,
  children,
}: {
  ders: DersOzeti;
  children?: React.ReactNode;
}) {
  return (
    <li className="kart flex flex-col overflow-hidden">
      <Link
        href={`/dersler/${ders.id}`}
        style={dersRengi(ders.id)}
        className="flex min-h-28 items-end p-5 text-lg leading-snug font-semibold text-balance break-words text-white hover:underline"
      >
        {ders.ad}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5 text-sm">
        <p className="font-medium">{adSoyad(ders.ogretmen)}</p>
        {ders.aciklama && <p className="soluk line-clamp-2">{ders.aciklama}</p>}
        {children && <div className="mt-auto pt-3">{children}</div>}
      </div>
    </li>
  );
}

export function DersIzgarasi({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
  );
}
