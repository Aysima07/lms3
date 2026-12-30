import Link from "next/link";
import { notFound } from "next/navigation";
import {
  derseKaydol,
  dersGuncelle,
  kayitSil,
  odevEkle,
  ogrenciKaydet,
  ogretmenAta,
} from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Bolum, Sayfa, Tablo } from "@/components/sayfa";
import { adSoyad, tarih } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { kimlik, satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";
import type { Kisi, Kullanici } from "@/lib/tipler";

type Ders = {
  id: number;
  ad: string;
  aciklama: string;
  ogretmen_id: string;
  ogretmen: Kisi | null;
};
type Kayit = { ogrenci_id: string; kayit_zamani: string; ogrenci: Kisi | null };
type Odev = { id: number; baslik: string; aciklama: string; son_teslim: string };

async function DersDetayi({ params }: { params: Promise<{ id: string }> }) {
  const kullanici = await kullaniciGerekli();
  const id = kimlik((await params).id);
  if (!id) notFound();

  const supabase = await createClient();
  const yonetici = kullanici.rol === "yonetici";
  // RLS, her rolün yalnızca görebileceği kayıt ve ödevleri döndürür.
  const [dersSonucu, kayitSonucu, odevSonucu, kisiSonucu] = await Promise.all([
    supabase
      .from("dersler")
      .select(
        "id, ad, aciklama, ogretmen_id, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)",
      )
      .eq("id", id),
    supabase
      .from("kayitlar")
      .select(
        "ogrenci_id, kayit_zamani, ogrenci:kullanicilar!kayitlar_ogrenci_fk(ad, soyad)",
      )
      .eq("ders_id", id)
      .order("kayit_zamani"),
    supabase
      .from("odevler")
      .select("id, baslik, aciklama, son_teslim")
      .eq("ders_id", id)
      .order("son_teslim"),
    yonetici
      ? supabase
          .from("kullanicilar")
          .select("id, ad, soyad, rol")
          .in("rol", ["ogrenci", "ogretmen"])
          .order("ad")
      : null,
  ]);
  const ders = satirlar<Ders>(dersSonucu)[0];
  if (!ders) notFound();
  const kayitlar = satirlar<Kayit>(kayitSonucu);
  const odevler = satirlar<Odev>(odevSonucu);
  const kisiler = kisiSonucu ? satirlar<Kullanici>(kisiSonucu) : [];

  const dersinOgretmeni = ders.ogretmen_id === kullanici.id;
  const kayitli =
    kullanici.rol === "ogrenci" &&
    kayitlar.some((k) => k.ogrenci_id === kullanici.id);
  const kayitliIdler = new Set(kayitlar.map((k) => k.ogrenci_id));
  const eklenebilir = kisiler.filter(
    (k) => k.rol === "ogrenci" && !kayitliIdler.has(k.id),
  );

  return (
    <>
      <h1 className="text-2xl font-bold">{ders.ad}</h1>
      <p className="soluk mt-1">Öğretmen: {adSoyad(ders.ogretmen)}</p>
      {ders.aciklama && (
        <p className="mt-3 whitespace-pre-wrap">{ders.aciklama}</p>
      )}

      {kullanici.rol === "ogrenci" && !kayitli && (
        <div className="mt-4">
          <EylemFormu eylem={derseKaydol} dugme="Derse kaydol">
            <input type="hidden" name="ders_id" value={ders.id} />
          </EylemFormu>
        </div>
      )}

      {(dersinOgretmeni || yonetici || kayitli || odevler.length > 0) && (
        <Bolum baslik="Ödevler">
          <Tablo sutunlar={["Ödev", "Son teslim"]} bos="Henüz ödev yok.">
            {odevler.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/odevler/${o.id}`} className="baglanti">
                    {o.baslik}
                  </Link>
                </td>
                <td>{tarih(o.son_teslim)}</td>
              </tr>
            ))}
          </Tablo>
        </Bolum>
      )}

      {dersinOgretmeni && (
        <Bolum baslik="Ödev ekle">
          <EylemFormu eylem={odevEkle} dugme="Ödev ekle" temizle>
            <input type="hidden" name="ders_id" value={ders.id} />
            <label>
              Başlık
              <input name="baslik" required />
            </label>
            <label>
              Açıklama
              <textarea name="aciklama" rows={3} />
            </label>
            <label>
              Son teslim (Türkiye saati)
              <input name="son_teslim" type="datetime-local" required />
            </label>
          </EylemFormu>
        </Bolum>
      )}

      {(dersinOgretmeni || yonetici) && (
        <Bolum baslik="Kayıtlı öğrenciler">
          <Tablo
            sutunlar={["Öğrenci", "Kayıt tarihi", ...(yonetici ? ["İşlem"] : [])]}
            bos="Bu derse kayıtlı öğrenci yok."
          >
            {kayitlar.map((k) => (
              <tr key={k.ogrenci_id}>
                <td>{adSoyad(k.ogrenci)}</td>
                <td>{tarih(k.kayit_zamani)}</td>
                {yonetici && (
                  <td>
                    <EylemFormu
                      eylem={kayitSil}
                      dugme="Kaydı sil"
                      className="form-satir"
                      onay={`${adSoyad(k.ogrenci)} adlı öğrencinin ders kaydı silinsin mi?`}
                      tehlikeli
                    >
                      <input type="hidden" name="ders_id" value={ders.id} />
                      <input type="hidden" name="ogrenci_id" value={k.ogrenci_id} />
                    </EylemFormu>
                  </td>
                )}
              </tr>
            ))}
          </Tablo>
        </Bolum>
      )}

      {yonetici && (
        <>
          <Bolum baslik="Öğrenci kaydet">
            <EylemFormu eylem={ogrenciKaydet} dugme="Kaydet" className="form-satir">
              <input type="hidden" name="ders_id" value={ders.id} />
              <select name="ogrenci_id" aria-label="Öğrenci" required defaultValue="">
                <option value="" disabled>
                  Öğrenci seçin
                </option>
                {eklenebilir.map((k) => (
                  <option key={k.id} value={k.id}>
                    {adSoyad(k)}
                  </option>
                ))}
              </select>
            </EylemFormu>
          </Bolum>
          <Bolum baslik="Öğretmeni değiştir">
            <EylemFormu eylem={ogretmenAta} dugme="Ata" className="form-satir">
              <input type="hidden" name="ders_id" value={ders.id} />
              <select
                key={ders.ogretmen_id}
                name="ogretmen_id"
                aria-label="Öğretmen"
                defaultValue={ders.ogretmen_id}
              >
                {kisiler
                  .filter((k) => k.rol === "ogretmen")
                  .map((k) => (
                    <option key={k.id} value={k.id}>
                      {adSoyad(k)}
                    </option>
                  ))}
              </select>
            </EylemFormu>
          </Bolum>
        </>
      )}

      {dersinOgretmeni && (
        <Bolum baslik="Ders bilgilerini güncelle">
          <EylemFormu eylem={dersGuncelle} dugme="Güncelle">
            <input type="hidden" name="ders_id" value={ders.id} />
            <label>
              Ders adı
              <input name="ad" defaultValue={ders.ad} required />
            </label>
            <label>
              Açıklama
              <textarea name="aciklama" rows={3} defaultValue={ders.aciklama} />
            </label>
          </EylemFormu>
        </Bolum>
      )}
    </>
  );
}

export default function Ders({ params }: PageProps<"/dersler/[id]">) {
  return (
    <Sayfa>
      <DersDetayi params={params} />
    </Sayfa>
  );
}
