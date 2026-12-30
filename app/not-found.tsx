import Link from "next/link";

export default function Bulunamadi() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">Sayfa bulunamadı</h1>
      <p className="mt-2">
        Kayıt yok veya görme yetkiniz bulunmuyor.{" "}
        <Link href="/" className="baglanti">
          Ana sayfaya dön
        </Link>
      </p>
    </main>
  );
}
