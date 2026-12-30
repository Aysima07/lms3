import Link from "next/link";
import { girisYap } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Sayfa } from "@/components/sayfa";

export default function Giris() {
  return (
    <Sayfa>
      <div className="kart mx-auto mt-4 max-w-md p-6 sm:mt-10 sm:p-8">
        <h1>Giriş yap</h1>
        <p className="soluk mt-2 mb-6 text-sm">
          Derslerinize, ödevlerinize ve puanlarınıza ulaşın.
        </p>
        <EylemFormu eylem={girisYap} dugme="Giriş yap">
          <label>
            E-posta
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Şifre
            <input
              name="sifre"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
        </EylemFormu>
        <p className="mt-6 text-sm">
          Hesabınız yok mu?{" "}
          <Link href="/hesap-ac" className="baglanti">
            Hesap açın
          </Link>
        </p>
      </div>
    </Sayfa>
  );
}
