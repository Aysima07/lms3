"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { Sonuc } from "@/lib/tipler";

const DUGMELER = {
  ana: "dugme",
  ikincil: "dugme-ikincil",
  tehlikeli: "dugme-tehlikeli",
};

export function SonucMesaji({ sonuc }: { sonuc: Sonuc }) {
  if (!sonuc) return null;
  return (
    <p
      role={sonuc.tur === "hata" ? "alert" : "status"}
      className={sonuc.tur === "hata" ? "mesaj-hata" : "mesaj-basari"}
    >
      {sonuc.mesaj}
    </p>
  );
}

export function EylemFormu({
  eylem,
  dugme,
  children,
  className = "form",
  temizle = false,
  onay,
  tur = "ana",
}: {
  eylem: (onceki: Sonuc, form: FormData) => Promise<Sonuc>;
  dugme: string;
  children?: React.ReactNode;
  className?: string;
  /** Başarılı olunca alanları boşalt */
  temizle?: boolean;
  /** Göndermeden önce sorulacak soru */
  onay?: string;
  tur?: keyof typeof DUGMELER;
}) {
  const [sonuc, gonder, bekliyor] = useActionState(eylem, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (temizle && sonuc?.tur === "basari") form.current?.reset();
  }, [sonuc, temizle]);

  return (
    <form
      ref={form}
      action={gonder}
      onSubmit={(e) => {
        // React, action sonrası formu sıfırlar; hata olunca yazılanlar
        // kaybolmasın diye gönderimi kendimiz başlatıyoruz.
        e.preventDefault();
        if (onay && !window.confirm(onay)) return;
        const veri = new FormData(e.currentTarget);
        startTransition(() => gonder(veri));
      }}
      className={className}
    >
      {children}
      <button type="submit" disabled={bekliyor} className={DUGMELER[tur]}>
        {bekliyor ? "Bekleyin…" : dugme}
      </button>
      <SonucMesaji sonuc={sonuc} />
    </form>
  );
}
