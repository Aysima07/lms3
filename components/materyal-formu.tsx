"use client";

import { materyalEkle } from "@/app/eylemler";
import { dosyaYukle } from "@/lib/dosya";
import { HAFTALAR, type Sonuc } from "@/lib/tipler";
import { GonderimFormu } from "./gonderim-formu";

export function MateryalFormu({ dersId }: { dersId: number }) {
  async function gonder(form: FormData): Promise<Sonuc> {
    const baslik = String(form.get("baslik") ?? "").trim();
    const dosya = form.get("dosya");
    if (!baslik) return { tur: "hata", mesaj: "Materyalin başlığını yazın." };
    if (!(dosya instanceof File) || dosya.name === "")
      return { tur: "hata", mesaj: "Bir dosya seçin." };

    const yukleme = await dosyaYukle("materyaller", String(dersId), dosya, 50);
    if ("hata" in yukleme) return { tur: "hata", mesaj: yukleme.hata };
    return materyalEkle(dersId, Number(form.get("hafta")), baslik, yukleme.yol);
  }

  return (
    <GonderimFormu gonder={gonder} dugme="Materyali yükle">
      <label>
        Hafta
        <select name="hafta">
          {HAFTALAR.map((h) => (
            <option key={h} value={h}>
              {h}. hafta
            </option>
          ))}
        </select>
      </label>
      <label>
        Başlık
        <input
          name="baslik"
          placeholder="Örn. Normalizasyon slaytları"
          required
        />
      </label>
      <label>
        Dosya (PDF, PowerPoint vb., en çok 50 MB)
        <input type="file" name="dosya" required />
      </label>
    </GonderimFormu>
  );
}
