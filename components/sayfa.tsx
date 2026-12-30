import { Suspense } from "react";

/** Oturuma bağlı içerik, sayfa iskeletinden sonra akışla gelir. */
export function Sayfa({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <Suspense fallback={<p className="soluk">Yükleniyor…</p>}>{children}</Suspense>
    </main>
  );
}

export function Bolum({
  baslik,
  children,
}: {
  baslik: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">{baslik}</h2>
      {children}
    </section>
  );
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
  if (children.length === 0) return <p className="soluk">{bos}</p>;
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
