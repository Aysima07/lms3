/** Yoldaki "<klasör>/<uuid>-" önekini atıp özgün dosya adını döndürür. */
export function dosyaAdi(yol: string) {
  return yol.slice(yol.lastIndexOf("/") + 1).replace(/^[0-9a-f-]{36}-/, "");
}

export function dosyaTuru(yol: string) {
  const ad = dosyaAdi(yol);
  const nokta = ad.lastIndexOf(".");
  return nokta > 0
    ? ad
        .slice(nokta + 1)
        .toUpperCase()
        .slice(0, 5)
    : "DOSYA";
}
