"use client";

import { teslimEt } from "@/app/eylemler";
import { dosyaYukle } from "@/lib/dosya";
import type { Sonuc } from "@/lib/tipler";
import { GonderimFormu } from "./gonderim-formu";

export function TeslimFormu({
  odevId,
  ogrenciId,
}: {
  odevId: number;
  ogrenciId: string;
}) {
  async function gonder(form: FormData): Promise<Sonuc> {
    const icerik = String(form.get("icerik") ?? "").trim();
    if (!icerik) return { tur: "hata", mesaj: "Metin veya bağlantı yazın." };

    const dosya = form.get("dosya");
    let yol: string | null = null;
    // Dosya seçilmediğinde tarayıcı adı boş bir File gönderir.
    if (dosya instanceof File && dosya.name !== "") {
      const yukleme = await dosyaYukle(
        "teslimler",
        `${ogrenciId}/${odevId}`,
        dosya,
        10,
      );
      if ("hata" in yukleme)
        return { tur: "hata", mesaj: `${yukleme.hata} Teslim yapılmadı.` };
      yol = yukleme.yol;
    }
    return teslimEt(odevId, icerik, yol);
  }

  return (
    <GonderimFormu gonder={gonder} dugme="Teslim et">
      <label>
        Metin veya bağlantı
        <textarea name="icerik" rows={5} required />
      </label>
      <label>
        Dosya (isteğe bağlı, en çok 10 MB)
        <input type="file" name="dosya" />
      </label>
    </GonderimFormu>
  );
}
