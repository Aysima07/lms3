import Link from "next/link";
import { cikisYap } from "@/app/eylemler";
import { adSoyad } from "@/lib/bicim";
import { kullaniciGetir } from "@/lib/oturum";
import { ROL_ADLARI } from "@/lib/tipler";

export async function UstMenu() {
  const kullanici = await kullaniciGetir();
  if (!kullanici)
    return (
      <>
        <Link href="/giris">Giriş yap</Link>
        <Link href="/hesap-ac">Hesap aç</Link>
      </>
    );

  return (
    <>
      <Link href="/dersler">Dersler</Link>
      {kullanici.rol !== "yonetici" && <Link href="/derslerim">Derslerim</Link>}
      {kullanici.rol === "ogrenci" && (
        <Link href="/teslimlerim">Teslimlerim</Link>
      )}
      {kullanici.rol === "yonetici" && <Link href="/yonetim">Yönetim</Link>}
      <span className="ml-auto">
        {adSoyad(kullanici)}{" "}
        <span className="rozet">{ROL_ADLARI[kullanici.rol]}</span>
      </span>
      <form action={cikisYap}>
        <button className="underline">Çıkış yap</button>
      </form>
    </>
  );
}
