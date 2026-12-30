import Link from "next/link";
import { girisYap } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Sayfa } from "@/components/sayfa";

export default function Giris() {
  return (
    <Sayfa>
      <h1 className="mb-6 text-2xl font-bold">Giriş yap</h1>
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
    </Sayfa>
  );
}
