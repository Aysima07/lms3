import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Kullanici, Rol } from "./tipler";

/** Oturumdaki kullanıcının profili; oturum yoksa null. */
export const kullaniciGetir = cache(async (): Promise<Kullanici | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;

  const { data: profil, error } = await supabase
    .from("kullanicilar")
    .select("id, ad, soyad, rol")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Profil okunamadı: ${error.message}`);
  return profil;
});

/** Sayfa koruması. Asıl yetki denetimi veritabanındaki RLS kurallarındadır. */
export async function kullaniciGerekli(...roller: Rol[]): Promise<Kullanici> {
  const kullanici = await kullaniciGetir();
  if (!kullanici) redirect("/giris");
  if (roller.length > 0 && !roller.includes(kullanici.rol)) redirect("/");
  return kullanici;
}
