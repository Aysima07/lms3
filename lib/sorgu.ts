/** Sorgu hatasını error.tsx'e iletir, başarılıysa satırları döndürür. */
export function satirlar<T>(sonuc: {
  data: unknown;
  error: { message: string } | null;
}): T[] {
  if (sonuc.error) throw new Error(sonuc.error.message);
  return (sonuc.data ?? []) as T[];
}

/** URL'deki kimlik; geçerli bir pozitif tam sayı değilse null. */
export function kimlik(deger: string): number | null {
  return /^[1-9]\d{0,14}$/.test(deger) ? Number(deger) : null;
}
