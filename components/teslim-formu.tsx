"use client";

import { useState, useTransition } from "react";
import { teslimEt } from "@/app/eylemler";
import { createClient } from "@/lib/supabase/client";
import type { Sonuc } from "@/lib/tipler";
import { SonucMesaji } from "./eylem-formu";

const EN_BUYUK_DOSYA = 10 * 1024 * 1024;

function guvenliAd(ad: string) {
  return ad
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-80);
}

export function TeslimFormu({
  odevId,
  ogrenciId,
}: {
  odevId: number;
  ogrenciId: string;
}) {
  const [sonuc, setSonuc] = useState<Sonuc>(null);
  const [bekliyor, basla] = useTransition();

  async function gonder(form: FormData): Promise<Sonuc> {
    const icerik = String(form.get("icerik") ?? "").trim();
    if (!icerik) return { tur: "hata", mesaj: "Metin veya bağlantı yazın." };

    const dosya = form.get("dosya");
    let yol: string | null = null;
    // Dosya seçilmediğinde tarayıcı adı boş bir File gönderir.
    if (dosya instanceof File && dosya.name !== "") {
      if (dosya.size === 0)
        return { tur: "hata", mesaj: "Seçilen dosya boş veya okunamıyor." };
      if (dosya.size > EN_BUYUK_DOSYA)
        return { tur: "hata", mesaj: "Dosya 10 MB'tan büyük olamaz." };
      // Dosya doğrudan Storage'a gider; Vercel'in istek boyutu sınırına takılmaz.
      yol = `${ogrenciId}/${odevId}/${crypto.randomUUID()}-${guvenliAd(dosya.name)}`;
      const { error } = await createClient()
        .storage.from("teslimler")
        .upload(yol, dosya);
      if (error)
        return {
          tur: "hata",
          mesaj: `Dosya yüklenemedi, teslim yapılmadı: ${error.message}`,
        };
    }
    return teslimEt(odevId, icerik, yol);
  }

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const veri = new FormData(e.currentTarget);
        basla(async () => {
          try {
            setSonuc(await gonder(veri));
          } catch {
            setSonuc({
              tur: "hata",
              mesaj: "Bağlantı kurulamadı. Sayfayı yenileyip tekrar deneyin.",
            });
          }
        });
      }}
    >
      <label>
        Metin veya bağlantı
        <textarea name="icerik" rows={5} required />
      </label>
      <label>
        Dosya (isteğe bağlı, en çok 10 MB)
        <input type="file" name="dosya" />
      </label>
      <button type="submit" disabled={bekliyor} className="dugme">
        {bekliyor ? "Gönderiliyor…" : "Teslim et"}
      </button>
      <SonucMesaji sonuc={sonuc} />
    </form>
  );
}
