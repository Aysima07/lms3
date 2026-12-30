import type { Kisi } from "./tipler";

const tarihBicimi = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export function tarih(iso: string) {
  return tarihBicimi.format(new Date(iso));
}

export function adSoyad(kisi: Kisi | null | undefined) {
  return kisi ? `${kisi.ad} ${kisi.soyad}`.trim() : "—";
}

export function gecMi(teslimZamani: string, sonTeslim: string) {
  return new Date(teslimZamani) > new Date(sonTeslim);
}

/** Teslim edilmemiş bir ödev için kalan süre. */
export function kalanSure(sonTeslim: string): {
  metin: string;
  gecti: boolean;
} {
  const fark = new Date(sonTeslim).getTime() - Date.now();
  if (fark < 0) return { metin: "Süresi geçti", gecti: true };
  const saat = Math.floor(fark / 3_600_000);
  if (saat < 1) return { metin: "Son 1 saat", gecti: false };
  if (saat < 24) return { metin: `${saat} saat kaldı`, gecti: false };
  return { metin: `${Math.floor(saat / 24)} gün kaldı`, gecti: false };
}
