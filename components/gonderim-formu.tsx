"use client";

import { useRef, useState, useTransition } from "react";
import type { Sonuc } from "@/lib/tipler";
import { SonucMesaji } from "./eylem-formu";

/** Tarayıcıda çalışan (dosya yükleyen) formların ortak iskeleti. */
export function GonderimFormu({
  gonder,
  dugme,
  children,
}: {
  gonder: (form: FormData) => Promise<Sonuc>;
  dugme: string;
  children: React.ReactNode;
}) {
  const [sonuc, setSonuc] = useState<Sonuc>(null);
  const [bekliyor, basla] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={form}
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const veri = new FormData(e.currentTarget);
        basla(async () => {
          try {
            const yeni = await gonder(veri);
            setSonuc(yeni);
            if (yeni?.tur === "basari") form.current?.reset();
          } catch {
            setSonuc({
              tur: "hata",
              mesaj: "Bağlantı kurulamadı. Sayfayı yenileyip tekrar deneyin.",
            });
          }
        });
      }}
    >
      {children}
      <button type="submit" disabled={bekliyor} className="dugme">
        {bekliyor ? "Yükleniyor…" : dugme}
      </button>
      <SonucMesaji sonuc={sonuc} />
    </form>
  );
}
