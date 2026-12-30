import { createClient } from "./supabase/client";

type Yukleme = { yol: string } | { hata: string };

function guvenliAd(ad: string) {
  return ad
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-80);
}

/**
 * Dosyayı tarayıcıdan doğrudan Storage'a yükler; böylece Vercel'in istek
 * boyutu sınırına takılmaz. Yükleme yetkisini storage.objects RLS'i denetler.
 */
export async function dosyaYukle(
  depo: "teslimler" | "materyaller",
  klasor: string,
  dosya: File,
  enFazlaMb: number,
): Promise<Yukleme> {
  if (dosya.size === 0) return { hata: "Seçilen dosya boş veya okunamıyor." };
  if (dosya.size > enFazlaMb * 1024 * 1024)
    return { hata: `Dosya ${enFazlaMb} MB'tan büyük olamaz.` };

  const yol = `${klasor}/${crypto.randomUUID()}-${guvenliAd(dosya.name)}`;
  const { error } = await createClient().storage.from(depo).upload(yol, dosya);
  return error ? { hata: `Dosya yüklenemedi: ${error.message}` } : { yol };
}
