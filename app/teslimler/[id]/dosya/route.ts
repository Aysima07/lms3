import { kimlik } from "@/lib/sorgu";
import { createClient } from "@/lib/supabase/server";

// Bucket herkese açık olmadığı için kısa süreli imzalı adres üretilir.
// Teslimi ve dosyayı görme yetkisini RLS politikaları denetler.
export async function GET(
  _: Request,
  { params }: RouteContext<"/teslimler/[id]/dosya">,
) {
  const id = kimlik((await params).id);
  const bulunamadi = () =>
    new Response("Dosya bulunamadı veya görme yetkiniz yok.", { status: 404 });
  if (!id) return bulunamadi();

  const supabase = await createClient();
  const { data: teslim } = await supabase
    .from("teslimler")
    .select("dosya_yolu")
    .eq("id", id)
    .maybeSingle();
  if (!teslim?.dosya_yolu) return bulunamadi();

  const { data } = await supabase.storage
    .from("teslimler")
    .createSignedUrl(teslim.dosya_yolu, 60);
  if (!data) return bulunamadi();

  return new Response(null, {
    status: 302,
    headers: { Location: data.signedUrl, "Cache-Control": "no-store" },
  });
}
