import Link from "next/link";
import { hesapAc } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Sayfa } from "@/components/sayfa";

export default function HesapAc() {
  return (
    <Sayfa>
      <h1 className="mb-6 text-2xl font-bold">Hesap aç</h1>
      <EylemFormu eylem={hesapAc} dugme="Hesap aç">
        <label>
          Ad
          <input name="ad" autoComplete="given-name" required />
        </label>
        <label>
          Soyad
          <input name="soyad" autoComplete="family-name" required />
        </label>
        <label>
          E-posta
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Şifre (en az 6 karakter)
          <input
            name="sifre"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>
      </EylemFormu>
      <p className="mt-6 text-sm">
        Hesabınız var mı?{" "}
        <Link href="/giris" className="baglanti">
          Giriş yapın
        </Link>
      </p>
    </Sayfa>
  );
}
