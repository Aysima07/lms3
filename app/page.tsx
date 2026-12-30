import Link from "next/link";
import {
  DersIzgarasi,
  DersKarti,
  type DersOzeti,
} from "@/components/ders-karti";
import { Bolum, Bos, Sayfa, Sayi } from "@/components/sayfa";
import { adSoyad, kalanSure, tarih } from "@/lib/bicim";
import { kullaniciGerekli } from "@/lib/oturum";
import { satirlar } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";
import { ROL_ADLARI, type Kullanici } from "@/lib/tipler";

const DERS =
  "id, ad, aciklama, ogretmen:kullanicilar!dersler_ogretmen_fk(ad, soyad)";

type Odev = {
  id: number;
  baslik: string;
  son_teslim: string;
  ders: { ad: string };
};

async function AnaPanel() {
  const kullanici = await kullaniciGerekli();
  return (
    <>
      <h1>Merhaba, {adSoyad(kullanici)}</h1>
      <p className="soluk mt-1">Rolünüz: {ROL_ADLARI[kullanici.rol]}</p>
      <div className="mt-8 space-y-8">
        {kullanici.rol === "ogrenci" && <OgrenciOzeti kullanici={kullanici} />}
        {kullanici.rol === "ogretmen" && (
          <OgretmenOzeti kullanici={kullanici} />
        )}
        {kullanici.rol === "yonetici" && <YoneticiOzeti />}
      </div>
    </>
  );
}

async function OgrenciOzeti({ kullanici }: { kullanici: Kullanici }) {
  const supabase = await createClient();
  const [k, o, t] = await Promise.all([
    supabase
      .from("kayitlar")
      .select(`ders:dersler!kayitlar_ders_fk(${DERS})`)
      .eq("ogrenci_id", kullanici.id)
      .order("kayit_zamani"),
    supabase
      .from("odevler")
      .select("id, baslik, son_teslim, ders:dersler!odevler_ders_fk(ad)")
      .order("son_teslim"),
    supabase
      .from("teslimler")
      .select("odev_id, puan")
      .eq("ogrenci_id", kullanici.id),
  ]);
  const dersler = satirlar<{ ders: DersOzeti }>(k).map((x) => x.ders);
  const teslimler = satirlar<{ odev_id: number; puan: number | null }>(t);
  const yapilan = new Set(teslimler.map((x) => x.odev_id));
  const bekleyen = satirlar<Odev>(o).filter((x) => !yapilan.has(x.id));

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Sayi deger={dersler.length} ad="Kayıtlı ders" />
        <Sayi deger={bekleyen.length} ad="Teslim bekleyen ödev" />
        <Sayi
          deger={teslimler.filter((x) => x.puan !== null).length}
          ad="Puanlanan teslim"
        />
      </div>
      <Bolum baslik="Teslim bekleyen ödevler" dolu>
        {bekleyen.length === 0 ? (
          <Bos>Teslim bekleyen ödeviniz yok.</Bos>
        ) : (
          <ul className="divide-y divide-cizgi">
            {bekleyen.map((x) => {
              const kalan = kalanSure(x.son_teslim);
              return (
                <li
                  key={x.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4"
                >
                  <div>
                    <Link href={`/odevler/${x.id}`} className="baglanti">
                      {x.baslik}
                    </Link>
                    <p className="soluk text-sm">
                      {x.ders.ad}, {tarih(x.son_teslim)}
                    </p>
                  </div>
                  <span
                    className={`etiket ${kalan.gecti ? "etiket-hata" : "etiket-uyari"}`}
                  >
                    {kalan.metin}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Bolum>
      <Derslerim
        dersler={dersler}
        bos="Henüz bir derse kayıtlı değilsiniz."
        dugme="Derslere göz at"
      />
    </>
  );
}

async function OgretmenOzeti({ kullanici }: { kullanici: Kullanici }) {
  const supabase = await createClient();
  // RLS yalnızca bu öğretmenin derslerindeki kayıt ve teslimleri döndürür.
  const [d, k, t] = await Promise.all([
    supabase
      .from("dersler")
      .select(DERS)
      .eq("ogretmen_id", kullanici.id)
      .order("ad"),
    supabase.from("kayitlar").select("ogrenci_id"),
    supabase
      .from("teslimler")
      .select(
        "odev:odevler!teslimler_odev_fk(id, baslik, ders:dersler!odevler_ders_fk(ad))",
      )
      .is("puan", null)
      .order("teslim_zamani"),
  ]);
  const dersler = satirlar<DersOzeti>(d);
  const ogrenciler = new Set(
    satirlar<{ ogrenci_id: string }>(k).map((x) => x.ogrenci_id),
  );
  const puansiz = satirlar<{ odev: Omit<Odev, "son_teslim"> }>(t).map(
    (x) => x.odev,
  );
  const odevler = new Map<
    number,
    { odev: Omit<Odev, "son_teslim">; adet: number }
  >();
  for (const odev of puansiz) {
    const onceki = odevler.get(odev.id);
    odevler.set(odev.id, { odev, adet: (onceki?.adet ?? 0) + 1 });
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Sayi deger={dersler.length} ad="Verdiğiniz ders" />
        <Sayi deger={ogrenciler.size} ad="Öğrenci" />
        <Sayi deger={puansiz.length} ad="Puan bekleyen teslim" />
      </div>
      <Bolum baslik="Puan bekleyen teslimler" dolu>
        {odevler.size === 0 ? (
          <Bos>Puan bekleyen teslim yok.</Bos>
        ) : (
          <ul className="divide-y divide-cizgi">
            {[...odevler.values()].map(({ odev, adet }) => (
              <li
                key={odev.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <Link href={`/odevler/${odev.id}`} className="baglanti">
                    {odev.baslik}
                  </Link>
                  <p className="soluk text-sm">{odev.ders.ad}</p>
                </div>
                <span className="etiket etiket-uyari">{adet} teslim</span>
              </li>
            ))}
          </ul>
        )}
      </Bolum>
      <Derslerim
        dersler={dersler}
        bos="Size atanmış ders yok."
        dugme="Yeni ders aç"
      />
    </>
  );
}

function Derslerim({
  dersler,
  bos,
  dugme,
}: {
  dersler: DersOzeti[];
  bos: string;
  dugme: string;
}) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Derslerim</h2>
        <Link href="/dersler" className="dugme-ikincil">
          {dugme}
        </Link>
      </div>
      {dersler.length === 0 ? (
        <div className="kart">
          <Bos>{bos}</Bos>
        </div>
      ) : (
        <DersIzgarasi>
          {dersler.map((d) => (
            <DersKarti key={d.id} ders={d} />
          ))}
        </DersIzgarasi>
      )}
    </section>
  );
}

async function YoneticiOzeti() {
  const supabase = await createClient();
  const tablolar = [
    ["kullanicilar", "Kullanıcı"],
    ["dersler", "Ders"],
    ["kayitlar", "Ders kaydı"],
    ["odevler", "Ödev"],
    ["teslimler", "Teslim"],
  ] as const;
  const sayilar = await Promise.all(
    tablolar.map(([tablo]) =>
      supabase.from(tablo).select("*", { count: "exact", head: true }),
    ),
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {tablolar.map(([tablo, ad], i) => (
          <Sayi key={tablo} deger={sayilar[i].count ?? 0} ad={ad} />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/yonetim" className="dugme">
          Kullanıcıları ve kayıtları yönet
        </Link>
        <Link href="/dersler" className="dugme-ikincil">
          Dersleri aç
        </Link>
      </div>
    </>
  );
}

export default function AnaSayfa() {
  return (
    <Sayfa>
      <AnaPanel />
    </Sayfa>
  );
}
