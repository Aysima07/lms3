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
