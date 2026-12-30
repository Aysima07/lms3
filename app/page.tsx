import Link from "next/link";
import { Sayfa } from "@/components/sayfa";
import { adSoyad } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { ROL_ADLARI, type Rol } from "@/lib/tipler";

const BAGLANTILAR: Record<Rol, { href: string; ad: string; aciklama: string }[]> = {
  ogrenci: [
    { href: "/dersler", ad: "Dersler", aciklama: "Bütün dersleri gör ve kaydol" },
    { href: "/derslerim", ad: "Derslerim", aciklama: "Kayıtlı dersler ve ödevleri" },
    { href: "/teslimlerim", ad: "Teslimlerim", aciklama: "Teslimler ve puanlar" },
  ],
  ogretmen: [
    { href: "/dersler", ad: "Dersler", aciklama: "Bütün dersleri gör, ders aç" },
    {
      href: "/derslerim",
      ad: "Derslerim",
      aciklama: "Öğrenciler, ödevler, teslimler ve puanlar",
    },
  ],
  yonetici: [
    { href: "/yonetim", ad: "Yönetim", aciklama: "Kullanıcılar ve bütün kayıtlar" },
    { href: "/dersler", ad: "Dersler", aciklama: "Ders aç, öğretmen ve öğrenci ata" },
  ],
};

async function Panel() {
  const kullanici = await kullaniciGerekli();
  return (
    <>
      <h1 className="text-2xl font-bold">Merhaba, {adSoyad(kullanici)}</h1>
      <p className="soluk mt-1">Rolünüz: {ROL_ADLARI[kullanici.rol]}</p>
      <ul className="mt-6 space-y-3">
        {BAGLANTILAR[kullanici.rol].map((b) => (
          <li key={b.href}>
            <Link href={b.href} className="baglanti font-medium">
              {b.ad}
            </Link>
            <span className="soluk"> · {b.aciklama}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function AnaSayfa() {
  return (
    <Sayfa>
      <Panel />
    </Sayfa>
  );
}
