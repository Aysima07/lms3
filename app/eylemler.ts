"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { kullaniciGetir } from "@/lib/oturum";
import type { Sonuc } from "@/lib/tipler";

// Yetkiler burada değil, veritabanında (RLS, GRANT ve kısıtlar) denetlenir.
// Bu dosya yalnızca isteği iletir ve hatayı kullanıcıya açıklar.

type VeritabaniHatasi = { code?: string; message: string };

const hata = (mesaj: string): Sonuc => ({ tur: "hata", mesaj });

function basari(mesaj: string): Sonuc {
  revalidatePath("/", "layout");
  return { tur: "basari", mesaj };
}

function acikla(e: VeritabaniHatasi, ozel: Record<string, string> = {}): Sonuc {
  if (e.code && ozel[e.code]) return hata(ozel[e.code]);
  if (e.code === "42501") return hata("Bu işlem için yetkiniz yok.");
  if (e.code === "23514") return hata("Girilen değer geçerli değil.");
  return hata(`İşlem tamamlanamadı: ${e.message}`);
}

const metin = (form: FormData, ad: string) => String(form.get(ad) ?? "").trim();

// --- Hesap ve oturum -------------------------------------------------------

export async function hesapAc(_: Sonuc, form: FormData): Promise<Sonuc> {
  const ad = metin(form, "ad");
  const soyad = metin(form, "soyad");
  const email = metin(form, "email");
  const password = String(form.get("sifre") ?? "");
  if (!ad || !soyad || !email || !password)
    return hata("Bütün alanları doldurun.");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { ad, soyad } },
  });
  if (error) {
    if (error.code === "user_already_exists")
      return hata("Bu e-posta adresiyle açılmış bir hesap var.");
    if (error.code === "weak_password")
      return hata("Şifre yeterince güçlü değil; en az 6 karakter kullanın.");
    if (error.code === "email_address_invalid")
      return hata("E-posta adresi geçerli değil.");
    if (error.code === "over_email_send_rate_limit")
      return hata(
        "Çok fazla doğrulama e-postası istendi; sonra tekrar deneyin.",
      );
    return hata(`Hesap açılamadı: ${error.message}`);
  }
  if (!data.session)
    return {
      tur: "basari",
      mesaj:
        "E-postanıza doğrulama bağlantısı gönderildi. Doğruladıktan sonra giriş yapabilirsiniz.",
    };

  revalidatePath("/", "layout");
  redirect("/");
}

export async function girisYap(_: Sonuc, form: FormData): Promise<Sonuc> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: metin(form, "email"),
    password: String(form.get("sifre") ?? ""),
  });
  if (error) {
    if (error.code === "invalid_credentials")
      return hata("E-posta adresi veya şifre hatalı.");
    if (error.code === "email_not_confirmed")
      return hata("Önce e-posta adresinizi doğrulayın.");
    return hata(`Giriş yapılamadı: ${error.message}`);
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/giris");
}

// --- Yönetim ---------------------------------------------------------------

export async function rolDegistir(_: Sonuc, form: FormData): Promise<Sonuc> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("kullanicilar")
    .update({ rol: metin(form, "rol") })
    .eq("id", metin(form, "id"))
    .select("id");
  if (error)
    return acikla(error, {
      "23503":
        "Bu öğretmene atanmış dersler var. Önce dersleri başka bir öğretmene atayın.",
    });
  if (data.length === 0) return hata("Bu işlem için yetkiniz yok.");
  return basari("Rol güncellendi.");
}

// --- Dersler ---------------------------------------------------------------

export async function dersAc(_: Sonuc, form: FormData): Promise<Sonuc> {
  const kullanici = await kullaniciGetir();
  if (!kullanici) return hata("Oturumunuz kapanmış. Yeniden giriş yapın.");
  const ad = metin(form, "ad");
  if (!ad) return hata("Ders adını yazın.");
  const ogretmen_id =
    kullanici.rol === "yonetici" ? metin(form, "ogretmen_id") : kullanici.id;
  if (!ogretmen_id) return hata("Bir öğretmen seçin.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("dersler")
    .insert({ ad, aciklama: metin(form, "aciklama"), ogretmen_id });
  if (error)
    return acikla(error, {
      "23503": "Seçilen kullanıcı öğretmen rolünde değil.",
    });
  return basari("Ders açıldı.");
}

export async function dersGuncelle(_: Sonuc, form: FormData): Promise<Sonuc> {
  const ad = metin(form, "ad");
  if (!ad) return hata("Ders adını yazın.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dersler")
    .update({ ad, aciklama: metin(form, "aciklama") })
    .eq("id", metin(form, "ders_id"))
    .select("id");
  if (error) return acikla(error);
  if (data.length === 0) return hata("Bu dersi güncelleme yetkiniz yok.");
  return basari("Ders bilgileri güncellendi.");
}

export async function ogretmenAta(_: Sonuc, form: FormData): Promise<Sonuc> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dersler")
    .update({ ogretmen_id: metin(form, "ogretmen_id") })
    .eq("id", metin(form, "ders_id"))
    .select("id");
  if (error)
    return acikla(error, {
      "23503": "Seçilen kullanıcı öğretmen rolünde değil.",
    });
  if (data.length === 0)
    return hata("Öğretmeni yalnızca yönetici değiştirebilir.");
  return basari("Dersin öğretmeni değiştirildi.");
}

// --- Kayıtlar --------------------------------------------------------------

export async function derseKaydol(_: Sonuc, form: FormData): Promise<Sonuc> {
  const kullanici = await kullaniciGetir();
  if (!kullanici) return hata("Oturumunuz kapanmış. Yeniden giriş yapın.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("kayitlar")
    .insert({ ogrenci_id: kullanici.id, ders_id: metin(form, "ders_id") });
  if (error)
    return acikla(error, {
      "23505": "Kayıt reddedildi: bu derse zaten kayıtlısınız.",
    });
  return basari("Derse kaydoldunuz.");
}

export async function ogrenciKaydet(_: Sonuc, form: FormData): Promise<Sonuc> {
  const ogrenci_id = metin(form, "ogrenci_id");
  if (!ogrenci_id) return hata("Bir öğrenci seçin.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("kayitlar")
    .insert({ ogrenci_id, ders_id: metin(form, "ders_id") });
  if (error)
    return acikla(error, { "23505": "Bu öğrenci derse zaten kayıtlı." });
  return basari("Öğrenci derse kaydedildi.");
}

export async function kayitSil(_: Sonuc, form: FormData): Promise<Sonuc> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("kayitlar")
    .delete()
    .eq("ogrenci_id", metin(form, "ogrenci_id"))
    .eq("ders_id", metin(form, "ders_id"))
    .select("ders_id");
  if (error) return acikla(error);
  if (data.length === 0)
    return hata("Kayıt bulunamadı veya silme yetkiniz yok.");
  return basari("Ders kaydı silindi.");
}

// --- Ödev, teslim ve puan --------------------------------------------------

export async function odevEkle(_: Sonuc, form: FormData): Promise<Sonuc> {
  const baslik = metin(form, "baslik");
  // datetime-local saat dilimi içermez; Türkiye saati (UTC+3) kabul edilir.
  const yerel = metin(form, "son_teslim");
  const sonTeslim = new Date(`${yerel}+03:00`);
  if (!baslik || !yerel || Number.isNaN(sonTeslim.getTime()))
    return hata("Ödevin başlığını ve son teslim tarihini girin.");

  const supabase = await createClient();
  const { error } = await supabase.from("odevler").insert({
    ders_id: metin(form, "ders_id"),
    baslik,
    aciklama: metin(form, "aciklama"),
    son_teslim: sonTeslim.toISOString(),
  });
  if (error) return acikla(error);
  return basari("Ödev eklendi.");
}

/** Dosya, tarayıcıdan doğrudan Storage'a yüklendikten sonra çağrılır. */
export async function teslimEt(
  odevId: number,
  icerik: string,
  dosyaYolu: string | null,
): Promise<Sonuc> {
  const kullanici = await kullaniciGetir();
  if (!kullanici) return hata("Oturumunuz kapanmış. Yeniden giriş yapın.");
  const supabase = await createClient();
  const { error } = await supabase.from("teslimler").insert({
    odev_id: odevId,
    ogrenci_id: kullanici.id,
    icerik,
    dosya_yolu: dosyaYolu,
  });
  if (error)
    return acikla(error, {
      "23505": "Teslim reddedildi: bu ödevi zaten teslim ettiniz.",
      "42501":
        "Yalnızca kayıtlı olduğunuz derslerin ödevlerine teslim yapabilirsiniz.",
    });
  return basari("Ödev teslim edildi.");
}

export async function puanVer(_: Sonuc, form: FormData): Promise<Sonuc> {
  const yazilan = metin(form, "puan");
  const puan = Number(yazilan);
  if (!yazilan || !Number.isInteger(puan) || puan < 0 || puan > 100)
    return hata("Puan 0 ile 100 arasında bir tam sayı olmalıdır.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teslimler")
    .update({ puan })
    .eq("id", metin(form, "teslim_id"))
    .select("id");
  if (error) return acikla(error);
  if (data.length === 0) return hata("Bu teslimi puanlama yetkiniz yok.");
  return basari("Puan kaydedildi.");
}

// --- Haftalık materyaller --------------------------------------------------

/** Dosya, tarayıcıdan doğrudan Storage'a yüklendikten sonra çağrılır. */
export async function materyalEkle(
  dersId: number,
  hafta: number,
  baslik: string,
  dosyaYolu: string,
): Promise<Sonuc> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("ders_materyalleri")
    .insert({ ders_id: dersId, hafta, baslik, dosya_yolu: dosyaYolu });
  if (error)
    return acikla(error, {
      "42501": "Yalnızca kendi derslerinize materyal ekleyebilirsiniz.",
    });
  return basari(`${hafta}. haftaya eklendi.`);
}

export async function materyalSil(_: Sonuc, form: FormData): Promise<Sonuc> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ders_materyalleri")
    .delete()
    .eq("id", metin(form, "id"))
    .select("dosya_yolu");
  if (error) return acikla(error);
  if (data.length === 0) return hata("Bu materyali silme yetkiniz yok.");

  const { error: dosyaHatasi } = await supabase.storage
    .from("materyaller")
    .remove([data[0].dosya_yolu]);
  // Satır silindiği için dosyaya artık öğrenci erişemez; yalnızca kaydı tut.
  if (dosyaHatasi)
    console.error("Materyal dosyası silinemedi:", dosyaHatasi.message);
  return basari("Materyal silindi.");
}
