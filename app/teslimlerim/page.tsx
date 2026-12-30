import Link from "next/link";
import { Sayfa, Tablo } from "@/components/sayfa";
import { TeslimIcerigi } from "@/components/teslim-icerigi";
import { gecMi, tarih } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";

type Teslim = {
  id: number;
  icerik: string;
  dosya_yolu: string | null;
  puan: number | null;
  teslim_zamani: string;
  odev: { id: number; baslik: string; son_teslim: string; ders: { ad: string } };
};

async function Teslimlerim() {
  const kullanici = await kullaniciGerekli("ogrenci");
  const supabase = await createClient();
  const teslimler = satirlar<Teslim>(
    await supabase
      .from("teslimler")
      .select(
        "id, icerik, dosya_yolu, puan, teslim_zamani, odev:odevler!teslimler_odev_fk(id, baslik, son_teslim, ders:dersler!odevler_ders_fk(ad))",
      )
      .eq("ogrenci_id", kullanici.id)
      .order("teslim_zamani", { ascending: false }),
  );

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Teslimlerim</h1>
      <Tablo
        sutunlar={["Ödev", "Ders", "Teslim", "Zaman", "Puan"]}
        bos="Henüz teslim yapmadınız."
      >
        {teslimler.map((t) => (
          <tr key={t.id}>
            <td>
              <Link href={`/odevler/${t.odev.id}`} className="baglanti">
                {t.odev.baslik}
              </Link>
            </td>
            <td>{t.odev.ders.ad}</td>
            <td>
              <TeslimIcerigi id={t.id} icerik={t.icerik} dosyaYolu={t.dosya_yolu} />
            </td>
            <td>
              {tarih(t.teslim_zamani)}{" "}
              {gecMi(t.teslim_zamani, t.odev.son_teslim) && (
                <span className="rozet">Geç</span>
              )}
            </td>
            <td>{t.puan ?? "—"}</td>
          </tr>
        ))}
      </Tablo>
    </>
  );
}

export default function TeslimlerimSayfasi() {
  return (
    <Sayfa>
      <Teslimlerim />
    </Sayfa>
  );
}
