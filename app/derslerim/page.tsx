import Link from "next/link";
import {
  DersIzgarasi,
  DersKarti,
  type DersOzeti,
} from "@/components/ders-karti";
import { Bolum, Bos, Sayfa, Tablo } from "@/components/sayfa";
import { tarih } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";

type Odev = {
  id: number;
  baslik: string;
  son_teslim: string;
  ders_id: number;
  ders: { ad: string };
};

const DERS_SUTUNLARI =
  "id, ad, aciklama, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)";

async function Derslerim() {
  const kullanici = await kullaniciGerekli("ogrenci", "ogretmen");
  const supabase = await createClient();

  let dersler: DersOzeti[];
  if (kullanici.rol === "ogretmen") {
    dersler = satirlar<DersOzeti>(
      await supabase
        .from("dersler")
        .select(DERS_SUTUNLARI)
        .eq("ogretmen_id", kullanici.id)
        .order("ad"),
    );
  } else {
    dersler = satirlar<{ ders: DersOzeti }>(
      await supabase
        .from("kayitlar")
        .select(`ders:dersler!kayitlar_ders_fk(${DERS_SUTUNLARI})`)
        .eq("ogrenci_id", kullanici.id)
        .order("kayit_zamani"),
    ).map((k) => k.ders);
  }

  const odevler = satirlar<Odev>(
    await supabase
      .from("odevler")
      .select(
        "id, baslik, son_teslim, ders_id, ders:dersler!odevler_ders_fk(ad)",
      )
      .in(
        "ders_id",
        dersler.map((d) => d.id),
      )
      .order("son_teslim"),
  );

  return (
    <>
      <h1 className="mb-6">Derslerim</h1>
      {dersler.length === 0 ? (
        <div className="kart">
          <Bos>
            {kullanici.rol === "ogretmen"
              ? "Size atanmış ders yok. Dersler sayfasından ders açabilirsiniz."
              : "Kayıtlı olduğunuz ders yok. Dersler sayfasından kaydolabilirsiniz."}
          </Bos>
        </div>
      ) : (
        <DersIzgarasi>
          {dersler.map((d) => (
            <DersKarti key={d.id} ders={d} />
          ))}
        </DersIzgarasi>
      )}
      <div className="mt-8">
        <Bolum baslik="Bu derslerin ödevleri" dolu>
          <Tablo sutunlar={["Ödev", "Ders", "Son teslim"]} bos="Ödev yok.">
            {odevler.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/odevler/${o.id}`} className="baglanti">
                    {o.baslik}
                  </Link>
                </td>
                <td>{o.ders.ad}</td>
                <td>{tarih(o.son_teslim)}</td>
              </tr>
            ))}
          </Tablo>
        </Bolum>
      </div>
    </>
  );
}

export default function DerslerimSayfasi() {
  return (
    <Sayfa>
      <Derslerim />
    </Sayfa>
  );
}
