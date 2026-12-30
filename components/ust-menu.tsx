import { cikisYap } from "@/app/eylemler";
import { adSoyad } from "@/lib/bicim";
import { kullaniciGetir } from "@/lib/oturum";
import { ROL_ADLARI } from "@/lib/tipler";
import { MenuBaglantisi } from "./menu-baglantisi";

export async function UstMenu() {
  const kullanici = await kullaniciGetir();
  if (!kullanici)
    return (
      <div className="ml-auto flex gap-1">
        <MenuBaglantisi href="/giris">Giriş yap</MenuBaglantisi>
        <MenuBaglantisi href="/hesap-ac">Hesap aç</MenuBaglantisi>
      </div>
    );

  return (
    <>
      <div className="flex flex-wrap gap-1">
        <MenuBaglantisi href="/dersler">Dersler</MenuBaglantisi>
        {kullanici.rol !== "yonetici" && (
          <MenuBaglantisi href="/derslerim">Derslerim</MenuBaglantisi>
        )}
        {kullanici.rol === "ogrenci" && (
          <MenuBaglantisi href="/teslimlerim">Teslimlerim</MenuBaglantisi>
        )}
        {kullanici.rol === "yonetici" && (
          <MenuBaglantisi href="/yonetim">Yönetim</MenuBaglantisi>
        )}
      </div>
      <div className="flex items-center gap-3 sm:ml-auto">
        <span>{adSoyad(kullanici)}</span>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs">
          {ROL_ADLARI[kullanici.rol]}
        </span>
        <form action={cikisYap}>
          <button className="cursor-pointer text-white/75 hover:text-white">
            Çıkış yap
          </button>
        </form>
      </div>
    </>
  );
}
