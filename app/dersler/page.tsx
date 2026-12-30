import Link from "next/link";
import { dersAc, derseKaydol } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import {
  DersIzgarasi,
  DersKarti,
  type DersOzeti,
} from "@/components/ders-karti";
import { Bos, Panel, Sayfa } from "@/components/sayfa";
import { adSoyad } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";
import type { Kullanici } from "@/lib/tipler";

async function DersListesi() {
  const kullanici = await kullaniciGerekli();
  const supabase = await createClient();
  const ogrenci = kullanici.rol === "ogrenci";

  const [derslerSonucu, kayitlarSonucu, ogretmenlerSonucu] = await Promise.all([
    supabase
      .from("dersler")
      .select(
        "id, ad, aciklama, ogretmen_id, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)",
      )
      .order("ad"),
    ogrenci
      ? supabase
          .from("kayitlar")
          .select("ders_id")
          .eq("ogrenci_id", kullanici.id)
      : null,
    kullanici.rol === "yonetici"
      ? supabase
          .from("kullanicilar")
          .select("id, ad, soyad")
          .eq("rol", "ogretmen")
          .order("ad")
      : null,
  ]);
  const dersler = satirlar<DersOzeti & { ogretmen_id: string }>(derslerSonucu);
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
      <h1 className="mb-6">Dersler</h1>
      {!ogrenci && (
        <div className="mb-6 max-w-xl">
          <Panel baslik="Yeni ders aç" acik={dersler.length === 0}>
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
          </Panel>
        </div>
      )}
      {dersler.length === 0 ? (
        <div className="kart">
          <Bos>Henüz ders açılmadı.</Bos>
        </div>
      ) : (
        <DersIzgarasi>
          {dersler.map((d) => (
            <DersKarti key={d.id} ders={d}>
              {ogrenci && (
                <div className="flex flex-wrap items-center gap-2">
                  {kayitli.has(d.id) && (
                    <span className="etiket etiket-basari">Kayıtlı</span>
                  )}
                  {/* Düğme kayıtlı derste de durur: ikinci istek veritabanında
                      reddedilir ve nedeni öğrenciye gösterilir. */}
                  <EylemFormu
                    eylem={derseKaydol}
                    dugme="Kaydol"
                    tur={kayitli.has(d.id) ? "ikincil" : "ana"}
                    className="form-satir"
                  >
                    <input type="hidden" name="ders_id" value={d.id} />
                  </EylemFormu>
                </div>
              )}
              {d.ogretmen_id === kullanici.id && (
                <span className="etiket etiket-vurgu">Sizin dersiniz</span>
              )}
            </DersKarti>
          ))}
        </DersIzgarasi>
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
