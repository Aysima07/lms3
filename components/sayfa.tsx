import { Suspense } from "react";

/** Oturuma bağlı içerik, sayfa iskeletinden sonra akışla gelir. */
export function Sayfa({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <Suspense
        fallback={
          <div role="status" aria-label="Yükleniyor">
            <div className="h-9 w-56 animate-pulse rounded-lg bg-cizgi" />
            <div className="kart mt-6 h-48 animate-pulse" />
          </div>
        }
      >
        {children}
      </Suspense>
    </main>
  );
}

/** Başlıklı kart. "dolu" içeriği kenar boşluğu olmadan yerleştirir (tablo). */
export function Bolum({
  baslik,
  ek,
  dolu = false,
  children,
}: {
  baslik: string;
  ek?: React.ReactNode;
  dolu?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="kart overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-cizgi px-5 py-4">
        <h2 className="font-semibold">{baslik}</h2>
        {ek}
      </div>
      <div className={dolu ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function Panel({
  baslik,
  acik = false,
  children,
}: {
  baslik: string;
  acik?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="panel kart" open={acik}>
      <summary>{baslik}</summary>
      <div className="border-t border-cizgi p-5">{children}</div>
    </details>
  );
}

export function Bos({ children }: { children: React.ReactNode }) {
  return <p className="soluk px-5 py-8 text-center text-sm">{children}</p>;
}

export function Tablo({
  sutunlar,
  bos,
  children,
}: {
  sutunlar: string[];
  bos: string;
  children: React.ReactNode[];
}) {
  if (children.length === 0) return <Bos>{bos}</Bos>;
  return (
    <div className="overflow-x-auto">
      <table className="tablo">
        <thead>
          <tr>
            {sutunlar.map((s) => (
              <th key={s}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Sayi({ deger, ad }: { deger: number; ad: string }) {
  return (
    <div className="kart px-5 py-4">
      <p className="text-3xl font-bold tabular-nums">{deger}</p>
      <p className="soluk mt-1 text-sm">{ad}</p>
    </div>
  );
}

// Her ders, listede ve kendi sayfasında aynı renkle tanınır.
const DERS_RENKLERI = [
  "#2446b8",
  "#0f6b62",
  "#8a3a6b",
  "#9a4a12",
  "#5a3fa6",
  "#1d6388",
];

export function dersRengi(id: number) {
  return { backgroundColor: DERS_RENKLERI[id % DERS_RENKLERI.length] };
}
