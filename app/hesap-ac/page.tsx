import Link from "next/link";
import { hesapAc } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Sayfa } from "@/components/sayfa";

export default function HesapAc() {
  return (
    <Sayfa>
      <div className="kart mx-auto mt-4 max-w-md p-6 sm:mt-10 sm:p-8">
        <h1>Hesap aç</h1>
        <p className="soluk mt-2 mb-6 text-sm">
          Yeni hesaplar öğrenci rolüyle açılır.
        </p>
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
      </div>
    </Sayfa>
  );
}
