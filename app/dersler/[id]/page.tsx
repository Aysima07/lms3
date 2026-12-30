import Link from "next/link";
import { notFound } from "next/navigation";
import {
  derseKaydol,
  dersGuncelle,
  kayitSil,
  materyalSil,
  odevEkle,
  ogrenciKaydet,
  ogretmenAta,
} from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { MateryalFormu } from "@/components/materyal-formu";
import { Bolum, Bos, dersRengi, Panel, Sayfa, Tablo } from "@/components/sayfa";
import { adSoyad, kalanSure, tarih } from "@/lib/bicim";
import { dosyaTuru } from "@/lib/dosya-adi";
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
type Odev = { id: number; baslik: string; son_teslim: string };
type Materyal = {
  id: number;
  hafta: number;
  baslik: string;
  dosya_yolu: string;
};

async function DersDetayi({ params }: { params: Promise<{ id: string }> }) {
  const kullanici = await kullaniciGerekli();
  const id = kimlik((await params).id);
  if (!id) notFound();

  const supabase = await createClient();
  const yonetici = kullanici.rol === "yonetici";
  // RLS, her rolün yalnızca görebileceği satırları döndürür.
  const [
    dersSonucu,
    kayitSonucu,
    odevSonucu,
    teslimSonucu,
    materyalSonucu,
    kisiSonucu,
  ] = await Promise.all([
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
      .select("id, baslik, son_teslim")
      .eq("ders_id", id)
      .order("son_teslim"),
    kullanici.rol === "ogrenci"
      ? supabase
          .from("teslimler")
          .select("odev_id")
          .eq("ogrenci_id", kullanici.id)
      : null,
    supabase
      .from("ders_materyalleri")
      .select("id, hafta, baslik, dosya_yolu")
      .eq("ders_id", id)
      .order("hafta")
      .order("id"),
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
  const teslimEdilen = new Set(
    teslimSonucu
      ? satirlar<{ odev_id: number }>(teslimSonucu).map((t) => t.odev_id)
      : [],
  );

  // materyaller.sql henüz çalıştırılmadıysa dersin geri kalanı yine açılır.
  const materyalKurulu = materyalSonucu.error?.code !== "PGRST205";
  const materyaller = materyalKurulu ? satirlar<Materyal>(materyalSonucu) : [];
  const haftalar = new Map<number, Materyal[]>();
  for (const m of materyaller)
    haftalar.set(m.hafta, [...(haftalar.get(m.hafta) ?? []), m]);

  const dersinOgretmeni = ders.ogretmen_id === kullanici.id;
  const kayitli =
    kullanici.rol === "ogrenci" &&
    kayitlar.some((k) => k.ogrenci_id === kullanici.id);
  const icerigiGorur = dersinOgretmeni || yonetici || kayitli;
  const kayitliIdler = new Set(kayitlar.map((k) => k.ogrenci_id));
  const eklenebilir = kisiler.filter(
    (k) => k.rol === "ogrenci" && !kayitliIdler.has(k.id),
  );

  return (
    <>
      <header
        style={dersRengi(ders.id)}
        className="rounded-xl px-6 py-8 text-white sm:px-8 sm:py-10"
      >
        <h1 className="break-words">{ders.ad}</h1>
        <p className="mt-2">Öğretmen: {adSoyad(ders.ogretmen)}</p>
        {ders.aciklama && (
          <p className="mt-4 max-w-prose whitespace-pre-wrap">
            {ders.aciklama}
          </p>
        )}
      </header>

      {!icerigiGorur && (
        <div className="kart mt-6 p-6">
          <p className="mb-4">
            {kullanici.rol === "ogrenci"
              ? "Haftalık içeriği ve ödevleri görmek için bu derse kaydolun."
              : "Bu dersin içeriğini yalnızca dersin öğretmeni ve kayıtlı öğrenciler görebilir."}
          </p>
          {kullanici.rol === "ogrenci" && (
            <EylemFormu eylem={derseKaydol} dugme="Derse kaydol">
              <input type="hidden" name="ders_id" value={ders.id} />
            </EylemFormu>
          )}
        </div>
      )}

      <div
        className={`mt-6 grid items-start gap-6 ${dersinOgretmeni || yonetici ? "lg:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}
      >
        <div className="min-w-0 space-y-6">
          {icerigiGorur && (
            <Bolum baslik="Haftalık içerik" dolu>
              {!materyalKurulu ? (
                <Bos>
                  Haftalık içerik için veritabanında supabase/materyaller.sql
                  dosyası çalıştırılmalı.
                </Bos>
              ) : haftalar.size === 0 ? (
                <Bos>
                  {dersinOgretmeni
                    ? "Henüz materyal yok. “Materyal ekle” panelinden ilk slaydı yükleyin."
                    : "Henüz materyal eklenmedi."}
                </Bos>
              ) : (
                <ol className="divide-y divide-cizgi">
                  {[...haftalar].map(([hafta, liste]) => (
                    <li key={hafta} className="gap-6 px-5 py-4 sm:flex">
                      <h3 className="w-20 shrink-0 py-2 font-semibold">
                        {hafta}. hafta
                      </h3>
                      <ul className="min-w-0 flex-1">
                        {liste.map((m) => (
                          <li
                            key={m.id}
                            className="flex flex-wrap items-center gap-3 py-1.5"
                          >
                            <span className="etiket etiket-vurgu w-16 justify-center">
                              {dosyaTuru(m.dosya_yolu)}
                            </span>
                            <a
                              href={`/materyaller/${m.id}/dosya`}
                              target="_blank"
                              rel="noopener"
                              className="baglanti min-w-0 flex-1 break-words"
                            >
                              {m.baslik}
                            </a>
                            {dersinOgretmeni && (
                              <EylemFormu
                                eylem={materyalSil}
                                dugme="Sil"
                                tur="tehlikeli"
                                className="form-satir"
                                onay={`“${m.baslik}” silinsin mi?`}
                              >
                                <input type="hidden" name="id" value={m.id} />
                              </EylemFormu>
                            )}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              )}
            </Bolum>
          )}

          {(icerigiGorur || odevler.length > 0) && (
            <Bolum baslik="Ödevler" dolu>
              {odevler.length === 0 ? (
                <Bos>Henüz ödev yok.</Bos>
              ) : (
                <ul className="divide-y divide-cizgi">
                  {odevler.map((o) => (
                    <li
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4"
                    >
                      <div>
                        <Link href={`/odevler/${o.id}`} className="baglanti">
                          {o.baslik}
                        </Link>
                        <p className="soluk text-sm">
                          Son teslim: {tarih(o.son_teslim)}
                        </p>
                      </div>
                      <OdevDurumu
                        sonTeslim={o.son_teslim}
                        teslimEdildi={teslimEdilen.has(o.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Bolum>
          )}

          {(dersinOgretmeni || yonetici) && (
            <Bolum
              baslik="Kayıtlı öğrenciler"
              ek={<span className="etiket etiket-notr">{kayitlar.length}</span>}
              dolu
            >
              <Tablo
                sutunlar={[
                  "Öğrenci",
                  "Kayıt tarihi",
                  ...(yonetici ? ["İşlem"] : []),
                ]}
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
                          tur="tehlikeli"
                          className="form-satir -ml-3"
                          onay={`${adSoyad(k.ogrenci)} adlı öğrencinin ders kaydı silinsin mi?`}
                        >
                          <input type="hidden" name="ders_id" value={ders.id} />
                          <input
                            type="hidden"
                            name="ogrenci_id"
                            value={k.ogrenci_id}
                          />
                        </EylemFormu>
                      </td>
                    )}
                  </tr>
                ))}
              </Tablo>
            </Bolum>
          )}
        </div>

        {dersinOgretmeni && (
          <aside className="space-y-4">
            {materyalKurulu && (
              <Panel baslik="Materyal ekle" acik>
                <MateryalFormu dersId={ders.id} />
              </Panel>
            )}
            <Panel baslik="Ödev ekle">
              <EylemFormu eylem={odevEkle} dugme="Ödevi kaydet" temizle>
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
            </Panel>
            <Panel baslik="Ders bilgilerini düzenle">
              <EylemFormu eylem={dersGuncelle} dugme="Güncelle">
                <input type="hidden" name="ders_id" value={ders.id} />
                <label>
                  Ders adı
                  <input name="ad" defaultValue={ders.ad} required />
                </label>
                <label>
                  Açıklama
                  <textarea
                    name="aciklama"
                    rows={3}
                    defaultValue={ders.aciklama}
                  />
                </label>
              </EylemFormu>
            </Panel>
          </aside>
        )}

        {yonetici && (
          <aside className="space-y-4">
            <Panel baslik="Öğrenci kaydet" acik>
              <EylemFormu eylem={ogrenciKaydet} dugme="Derse kaydet">
                <input type="hidden" name="ders_id" value={ders.id} />
                <label>
                  Öğrenci
                  <select name="ogrenci_id" required defaultValue="">
                    <option value="" disabled>
                      Seçin
                    </option>
                    {eklenebilir.map((k) => (
                      <option key={k.id} value={k.id}>
                        {adSoyad(k)}
                      </option>
                    ))}
                  </select>
                </label>
              </EylemFormu>
            </Panel>
            <Panel baslik="Öğretmeni değiştir" acik>
              <EylemFormu eylem={ogretmenAta} dugme="Öğretmeni ata">
                <input type="hidden" name="ders_id" value={ders.id} />
                <label>
                  Öğretmen
                  <select
                    key={ders.ogretmen_id}
                    name="ogretmen_id"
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
                </label>
              </EylemFormu>
            </Panel>
          </aside>
        )}
      </div>
    </>
  );
}

function OdevDurumu({
  sonTeslim,
  teslimEdildi,
}: {
  sonTeslim: string;
  teslimEdildi: boolean;
}) {
  if (teslimEdildi)
    return <span className="etiket etiket-basari">Teslim edildi</span>;
  const kalan = kalanSure(sonTeslim);
  return (
    <span className={`etiket ${kalan.gecti ? "etiket-notr" : "etiket-uyari"}`}>
      {kalan.metin}
    </span>
  );
}

export default function Ders({ params }: PageProps<"/dersler/[id]">) {
  return (
    <Sayfa>
      <DersDetayi params={params} />
    </Sayfa>
  );
}
