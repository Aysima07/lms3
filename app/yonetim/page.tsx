import Link from "next/link";
import { rolDegistir } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Bolum, Sayfa, Tablo } from "@/components/sayfa";
import { TeslimIcerigi } from "@/components/teslim-icerigi";
import { adSoyad, tarih } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";
import { ROL_ADLARI, type Kisi, type Kullanici } from "@/lib/tipler";

type Ders = { id: number; ad: string; ogretmen: Kisi | null };
type Kayit = {
  ogrenci_id: string;
  ders_id: number;
  kayit_zamani: string;
  ogrenci: Kisi;
  ders: { ad: string };
};
type Odev = {
  id: number;
  baslik: string;
  son_teslim: string;
  ders: { ad: string };
};
type Teslim = {
  id: number;
  icerik: string;
  dosya_yolu: string | null;
  puan: number | null;
  teslim_zamani: string;
  ogrenci: Kisi;
  odev: { id: number; baslik: string };
};

async function Yonetim() {
  const yonetici = await kullaniciGerekli("yonetici");
  const supabase = await createClient();
  const [k, d, ky, o, t] = await Promise.all([
    supabase.from("kullanicilar").select("id, ad, soyad, rol").order("ad"),
    supabase
      .from("dersler")
      .select("id, ad, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)")
      .order("ad"),
    supabase
      .from("kayitlar")
      .select(
        "ogrenci_id, ders_id, kayit_zamani, ogrenci:kullanicilar!kayitlar_ogrenci_fk(ad, soyad), ders:dersler!kayitlar_ders_fk(ad)",
      )
      .order("kayit_zamani", { ascending: false }),
    supabase
      .from("odevler")
      .select("id, baslik, son_teslim, ders:dersler!odevler_ders_fk(ad)")
      .order("son_teslim"),
    supabase
      .from("teslimler")
      .select(
        "id, icerik, dosya_yolu, puan, teslim_zamani, ogrenci:kullanicilar!teslimler_ogrenci_fk(ad, soyad), odev:odevler!teslimler_odev_fk(id, baslik)",
      )
      .order("teslim_zamani", { ascending: false }),
  ]);

  return (
    <>
      <h1 className="mb-6">Yönetim</h1>
      <div className="space-y-6">
        <Bolum baslik="Kullanıcılar" dolu>
          <Tablo
            sutunlar={["Ad soyad", "Rol", "Rolü değiştir"]}
            bos="Kullanıcı yok."
          >
            {satirlar<Kullanici>(k).map((kisi) => (
              <tr key={kisi.id}>
                <td>{adSoyad(kisi)}</td>
                <td>
                  <span className="etiket etiket-vurgu">
                    {ROL_ADLARI[kisi.rol]}
                  </span>
                </td>
                <td>
                  {kisi.id === yonetici.id ? (
                    <span className="soluk">Kendi hesabınız</span>
                  ) : (
                    <EylemFormu
                      eylem={rolDegistir}
                      dugme="Kaydet"
                      tur="ikincil"
                      className="form-satir"
                    >
                      <input type="hidden" name="id" value={kisi.id} />
                      <select
                        key={kisi.rol}
                        name="rol"
                        defaultValue={kisi.rol}
                        aria-label={`${adSoyad(kisi)} rolü`}
                      >
                        {Object.entries(ROL_ADLARI).map(([rol, ad]) => (
                          <option key={rol} value={rol}>
                            {ad}
                          </option>
                        ))}
                      </select>
                    </EylemFormu>
                  )}
                </td>
              </tr>
            ))}
          </Tablo>
        </Bolum>

        <Bolum baslik="Dersler" dolu>
          <Tablo sutunlar={["Ders", "Öğretmen"]} bos="Ders yok.">
            {satirlar<Ders>(d).map((ders) => (
              <tr key={ders.id}>
                <td>
                  <Link href={`/dersler/${ders.id}`} className="baglanti">
                    {ders.ad}
                  </Link>
                </td>
                <td>{adSoyad(ders.ogretmen)}</td>
              </tr>
            ))}
          </Tablo>
        </Bolum>

        <Bolum baslik="Ders kayıtları" dolu>
          <Tablo
            sutunlar={["Öğrenci", "Ders", "Kayıt tarihi"]}
            bos="Kayıt yok."
          >
            {satirlar<Kayit>(ky).map((kayit) => (
              <tr key={`${kayit.ogrenci_id}-${kayit.ders_id}`}>
                <td>{adSoyad(kayit.ogrenci)}</td>
                <td>
                  <Link href={`/dersler/${kayit.ders_id}`} className="baglanti">
                    {kayit.ders.ad}
                  </Link>
                </td>
                <td>{tarih(kayit.kayit_zamani)}</td>
              </tr>
            ))}
          </Tablo>
        </Bolum>

        <Bolum baslik="Ödevler" dolu>
          <Tablo sutunlar={["Ödev", "Ders", "Son teslim"]} bos="Ödev yok.">
            {satirlar<Odev>(o).map((odev) => (
              <tr key={odev.id}>
                <td>
                  <Link href={`/odevler/${odev.id}`} className="baglanti">
                    {odev.baslik}
                  </Link>
                </td>
                <td>{odev.ders.ad}</td>
                <td>{tarih(odev.son_teslim)}</td>
              </tr>
            ))}
          </Tablo>
        </Bolum>

        <Bolum baslik="Teslimler" dolu>
          <Tablo
            sutunlar={["Öğrenci", "Ödev", "Teslim", "Zaman", "Puan"]}
            bos="Teslim yok."
          >
            {satirlar<Teslim>(t).map((teslim) => (
              <tr key={teslim.id}>
                <td>{adSoyad(teslim.ogrenci)}</td>
                <td>
                  <Link
                    href={`/odevler/${teslim.odev.id}`}
                    className="baglanti"
                  >
                    {teslim.odev.baslik}
                  </Link>
                </td>
                <td>
                  <TeslimIcerigi
                    id={teslim.id}
                    icerik={teslim.icerik}
                    dosyaYolu={teslim.dosya_yolu}
                  />
                </td>
                <td>{tarih(teslim.teslim_zamani)}</td>
                <td>{teslim.puan ?? "—"}</td>
              </tr>
            ))}
          </Tablo>
        </Bolum>
      </div>
    </>
  );
}

export default function YonetimSayfasi() {
  return (
    <Sayfa>
      <Yonetim />
    </Sayfa>
  );
}
