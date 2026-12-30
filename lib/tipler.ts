export type Rol = "ogrenci" | "ogretmen" | "yonetici";

export const ROL_ADLARI: Record<Rol, string> = {
  ogrenci: "Öğrenci",
  ogretmen: "Öğretmen",
  yonetici: "Yönetici",
};

export type Kisi = { ad: string; soyad: string };
export type Kullanici = Kisi & { id: string; rol: Rol };

export type Sonuc = { tur: "basari" | "hata"; mesaj: string } | null;

export const HAFTALAR = Array.from({ length: 16 }, (_, i) => i + 1);
