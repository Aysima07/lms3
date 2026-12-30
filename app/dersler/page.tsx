import Link from "next/link";
import { dersAc, derseKaydol } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Bolum, Sayfa, Tablo } from "@/components/sayfa";
import { adSoyad } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";
import type { Kisi, Kullanici } from "@/lib/tipler";

type Ders = { id: number; ad: string; aciklama: string; ogretmen: Kisi | null };

async function DersListesi() {
  const kullanici = await kullaniciGerekli();
  const supabase = await createClient();
  const ogrenci = kullanici.rol === "ogrenci";

  const [derslerSonucu, kayitlarSonucu, ogretmenlerSonucu] = await Promise.all([
    supabase
      .from("dersler")
      .select(
        "id, ad, aciklama, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)",
      )
      .order("ad"),
    ogrenci
      ? supabase.from("kayitlar").select("ders_id").eq("ogrenci_id", kullanici.id)
      : null,
    kullanici.rol === "yonetici"
      ? supabase
          .from("kullanicilar")
          .select("id, ad, soyad")
          .eq("rol", "ogretmen")
          .order("ad")
      : null,
  ]);
  const dersler = satirlar<Ders>(derslerSonucu);
  const kayitli = new Set(
    kayitlarSonucu
      ? satirlar<{ ders_id: number }>(kayitlarSonucu).map((k) => k.ders_id)
      : [],
  );
  const ogretmenler = ogretmenlerSonucu
    ? satirlar<Kullanici>(ogretmenlerSonucu)
    : [];

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Dersler</h1>
      <Tablo
        sutunlar={["Ders", "Öğretmen", ...(ogrenci ? ["Kayıt"] : [])]}
        bos="Henüz ders açılmadı."
      >
        {dersler.map((d) => (
          <tr key={d.id}>
            <td>
              <Link href={`/dersler/${d.id}`} className="baglanti">
                {d.ad}
              </Link>
              {d.aciklama && <p className="soluk">{d.aciklama}</p>}
            </td>
            <td>{adSoyad(d.ogretmen)}</td>
            {ogrenci && (
              <td>
                {kayitli.has(d.id) && <span className="rozet">Kayıtlı</span>}
                {/* Düğme kayıtlı derste de durur: ikinci istek veritabanında
                    reddedilir ve nedeni öğrenciye gösterilir. */}
                <EylemFormu eylem={derseKaydol} dugme="Kaydol" className="form-satir mt-1">
                  <input type="hidden" name="ders_id" value={d.id} />
                </EylemFormu>
              </td>
            )}
          </tr>
        ))}
      </Tablo>

      {!ogrenci && (
        <Bolum baslik="Yeni ders aç">
          {kullanici.rol === "yonetici" && ogretmenler.length === 0 ? (
            <p className="soluk">
              Ders açmak için önce{" "}
              <Link href="/yonetim" className="baglanti">
                Yönetim
              </Link>{" "}
              sayfasından bir kullanıcıya öğretmen rolü verin.
            </p>
          ) : (
            <EylemFormu eylem={dersAc} dugme="Ders aç" temizle>
              <label>
                Ders adı
                <input name="ad" required />
              </label>
              <label>
                Açıklama
                <textarea name="aciklama" rows={3} />
              </label>
              {kullanici.rol === "yonetici" && (
                <label>
                  Öğretmen
                  <select name="ogretmen_id" required defaultValue="">
                    <option value="" disabled>
                      Seçin
                    </option>
                    {ogretmenler.map((o) => (
                      <option key={o.id} value={o.id}>
                        {adSoyad(o)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </EylemFormu>
          )}
        </Bolum>
      )}
    </>
  );
}

export default function Dersler() {
  return (
    <Sayfa>
      <DersListesi />
    </Sayfa>
  );
}
