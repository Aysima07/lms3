import Link from "next/link";
import { notFound } from "next/navigation";
import { puanVer } from "@/app/eylemler";
import { EylemFormu } from "@/components/eylem-formu";
import { Bolum, Sayfa, Tablo } from "@/components/sayfa";
import { TeslimFormu } from "@/components/teslim-formu";
import { TeslimIcerigi } from "@/components/teslim-icerigi";
import { adSoyad, gecMi, tarih } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { kimlik, satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";
import type { Kisi } from "@/lib/tipler";

type Odev = {
  id: number;
  baslik: string;
  aciklama: string;
  son_teslim: string;
  ders: { id: number; ad: string; ogretmen_id: string };
};
type Teslim = {
  id: number;
  ogrenci_id: string;
  icerik: string;
  dosya_yolu: string | null;
  puan: number | null;
  teslim_zamani: string;
};

async function OdevDetayi({ params }: { params: Promise<{ id: string }> }) {
  const kullanici = await kullaniciGerekli();
  const id = kimlik((await params).id);
  if (!id) notFound();

  const supabase = await createClient();
  const [odevSonucu, teslimSonucu] = await Promise.all([
    supabase
      .from("odevler")
      .select(
        "id, baslik, aciklama, son_teslim, ders:dersler!odevler_ders_fk(id, ad, ogretmen_id)",
      )
      .eq("id", id),
    supabase
      .from("teslimler")
      .select("id, ogrenci_id, icerik, dosya_yolu, puan, teslim_zamani")
      .eq("odev_id", id)
      .order("teslim_zamani"),
  ]);
  const odev = satirlar<Odev>(odevSonucu)[0];
  if (!odev) notFound();
  const teslimler = satirlar<Teslim>(teslimSonucu);

  return (
    <>
      <p className="text-sm">
        <Link href={`/dersler/${odev.ders.id}`} className="baglanti">
          {odev.ders.ad}
        </Link>
      </p>
      <h1 className="mt-1">{odev.baslik}</h1>
      <p className="soluk mt-1">Son teslim: {tarih(odev.son_teslim)}</p>
      {odev.aciklama && (
        <p className="mt-4 max-w-prose whitespace-pre-wrap">{odev.aciklama}</p>
      )}
      <div className="mt-8">
        {kullanici.rol === "ogrenci" ? (
          <Bolum baslik="Teslimim">
            {teslimler[0] ? (
              <>
                <TeslimIcerigi
                  id={teslimler[0].id}
                  icerik={teslimler[0].icerik}
                  dosyaYolu={teslimler[0].dosya_yolu}
                />
                <p className="soluk mt-3">
                  <TeslimZamani
                    teslim={teslimler[0]}
                    sonTeslim={odev.son_teslim}
                  />
                </p>
                <p className="mt-3 text-lg font-semibold">
                  Puan: {teslimler[0].puan ?? "henüz verilmedi"}
                </p>
              </>
            ) : (
              <>
                <p className="soluk mb-3 text-sm">
                  Her ödeve bir kez teslim yapılır. Son tarihten sonra yapılan
                  teslim kabul edilir ve &quot;Geç&quot; olarak işaretlenir.
                </p>
                <TeslimFormu odevId={odev.id} ogrenciId={kullanici.id} />
              </>
            )}
          </Bolum>
        ) : (
          <Teslimler
            odev={odev}
            teslimler={teslimler}
            puanlayabilir={odev.ders.ogretmen_id === kullanici.id}
          />
        )}
      </div>
    </>
  );
}

function TeslimZamani({
  teslim,
  sonTeslim,
}: {
  teslim: Teslim;
  sonTeslim: string;
}) {
  return (
    <>
      {tarih(teslim.teslim_zamani)}{" "}
      {gecMi(teslim.teslim_zamani, sonTeslim) && (
        <span className="etiket etiket-uyari">Geç</span>
      )}
    </>
  );
}

async function Teslimler({
  odev,
  teslimler,
  puanlayabilir,
}: {
  odev: Odev;
  teslimler: Teslim[];
  puanlayabilir: boolean;
}) {
  // Ders kaydı silinmiş öğrencinin adı da gelsin diye fonksiyondan okunur.
  const supabase = await createClient();
  const ogrenciler = new Map(
    satirlar<Kisi & { ogrenci_id: string }>(
      await supabase.rpc("odev_teslim_ogrencileri", { p_odev_id: odev.id }),
    ).map((o) => [o.ogrenci_id, o]),
  );

  return (
    <Bolum
      baslik="Teslimler"
      ek={<span className="etiket etiket-notr">{teslimler.length}</span>}
      dolu
    >
      <Tablo
        sutunlar={["Öğrenci", "Teslim", "Zaman", "Puan"]}
        bos="Henüz teslim yok."
      >
        {teslimler.map((t) => (
          <tr key={t.id}>
            <td>{adSoyad(ogrenciler.get(t.ogrenci_id))}</td>
            <td>
              <TeslimIcerigi
                id={t.id}
                icerik={t.icerik}
                dosyaYolu={t.dosya_yolu}
              />
            </td>
            <td>
              <TeslimZamani teslim={t} sonTeslim={odev.son_teslim} />
            </td>
            <td>
              {puanlayabilir ? (
                <EylemFormu
                  eylem={puanVer}
                  dugme="Kaydet"
                  className="form-satir"
                >
                  <input type="hidden" name="teslim_id" value={t.id} />
                  <input
                    name="puan"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    required
                    defaultValue={t.puan ?? ""}
                    aria-label={`${adSoyad(ogrenciler.get(t.ogrenci_id))} puanı`}
                    className="w-20"
                  />
                </EylemFormu>
              ) : (
                (t.puan ?? "—")
              )}
            </td>
          </tr>
        ))}
      </Tablo>
    </Bolum>
  );
}

export default function OdevSayfasi({ params }: PageProps<"/odevler/[id]">) {
  return (
    <Sayfa>
      <OdevDetayi params={params} />
    </Sayfa>
  );
}
