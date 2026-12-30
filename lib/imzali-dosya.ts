import { dosyaAdi, dosyaTuru } from "./dosya-adi";
import { kimlik } from "./sorgu";
import { createClient } from "./supabase/server";

// Depolar herkese açık olmadığı için kısa süreli imzalı adres üretilir.
// Satırı ve dosyayı görme yetkisini RLS politikaları denetler.
export async function dosyayaYonlendir(
  tablo: "teslimler" | "ders_materyalleri",
  depo: "teslimler" | "materyaller",
  hamId: string,
) {
  const bulunamadi = () =>
    new Response("Dosya bulunamadı veya görme yetkiniz yok.", { status: 404 });
  const id = kimlik(hamId);
  if (!id) return bulunamadi();

  const supabase = await createClient();
  const { data: satir } = await supabase
    .from(tablo)
    .select("dosya_yolu")
    .eq("id", id)
    .maybeSingle();
  if (!satir?.dosya_yolu) return bulunamadi();

  // PDF tarayıcıda açılır, diğer türler özgün adıyla indirilir.
  const pdf = dosyaTuru(satir.dosya_yolu) === "PDF";
  const { data } = await supabase.storage
    .from(depo)
    .createSignedUrl(satir.dosya_yolu, 60, {
      download: pdf ? false : dosyaAdi(satir.dosya_yolu),
    });
  if (!data) return bulunamadi();

  return new Response(null, {
    status: 302,
    headers: { Location: data.signedUrl, "Cache-Control": "no-store" },
  });
}
