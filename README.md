# Ders Yönetim Sistemi

WEB 203 Veritabanı Yönetim Sistemleri final projesi. Öğrenci, öğretmen ve
yönetici rollerini içeren ders yönetim sistemi: Next.js arayüzü, Supabase
(PostgreSQL, Auth, Storage, RLS) veritabanı.

## Kurulum

1. **Veritabanı:** Supabase > SQL Editor'da `supabase/kurulum.sql` dosyasının
   tamamını çalıştırın. Beş uygulama tablosunu **içindeki verilerle birlikte
   silip** yeniden oluşturur. Önceden kalan nesneleri görmek için önce salt
   okunur `supabase/kontrol.sql` çalıştırılabilir.
   Ardından `supabase/materyaller.sql` dosyasını çalıştırın (haftalık ders
   materyalleri; veri silmez). İsteğe bağlı `supabase/ornek-veri.sql` örnek
   dersleri ekler ve yeni öğrencileri iki örnek derse kendiliğinden kaydeder.
2. **E-posta doğrulama:** Authentication > Sign In / Providers > Email altında
   "Confirm email" kapatılırsa hesap açan kişi hemen giriş yapar. Açık kalırsa
   önce e-postadaki bağlantıya tıklanmalıdır.
3. **Ortam değişkenleri:** Proje adresi ve yayımlanabilir anahtar `.env`
   dosyasından okunur; ek ayar gerekmez. Başka bir Supabase projesi için
   değerleri `.env.local` dosyasında veya Vercel'de tanımlayın.
4. **Çalıştırma:** `npm install`, ardından `npm run dev`.
5. **İlk yönetici:** Uygulamadan hesap açın, `supabase/ilk-yonetici.sql`
   içindeki e-postayı değiştirip SQL Editor'da çalıştırın.

## Veri modeli

| Tablo | Anahtarlar | Öne çıkan kısıtlar |
| --- | --- | --- |
| `kullanicilar` | PK `id` → `auth.users` | Rol üç değerden biri; varsayılan `ogrenci` |
| `dersler` | PK `id`, FK `(ogretmen_id, ogretmen_rol)` → `kullanicilar (id, rol)` | Öğretmen zorunlu ve gerçekten öğretmen rolünde |
| `kayitlar` | PK `(ogrenci_id, ders_id)` | Aynı derse tek kayıt |
| `odevler` | PK `id`, FK `ders_id` | Başlık ve son teslim boş olamaz |
| `ders_materyalleri` | PK `id`, FK `ders_id` | Hafta 1–16; dosya yolu zorunlu ve dersin klasöründe |
| `teslimler` | PK `id`, UNIQUE `(odev_id, ogrenci_id)` | Tek teslim; puan boş başlar, 0–100 arası |

Tasarım kararları:

- **Öğretmen rolü yabancı anahtarla korunur.** `ogretmen_rol` her zaman
  `'ogretmen'` olan üretilmiş bir sütundur. Dersi olan bir öğretmenin rolü,
  dersleri başkasına atanmadan değiştirilemez.
- **Silme davranışı:** Ödevi olan ders ve teslimi olan ödev silinemez
  (`restrict`); puanlar korunur. Hesap silinince profil, kayıt ve teslimler de
  silinir (`cascade`); dersi olan öğretmenin hesabı silinemez.
- **Kayıt silinince teslim silinmez;** öğrenci teslimini ve puanını görmeye
  devam eder.

## Erişim kuralları

Yetkiler arayüzde değil veritabanında denetlenir:

- `GRANT`: `anon` hiçbir tabloya erişemez. `authenticated` yalnızca gereken
  sütunları yazabilir (ör. `teslimler` üzerinde yalnızca `puan` güncellenir).
- RLS politikaları hangi satırların görülüp yazılacağını belirler.
- Dosyalar `teslimler` adlı private bucket'ta `<öğrenci>/<ödev>/<dosya>`
  yolunda durur; `storage.objects` politikalarıyla korunur ve kısa süreli
  imzalı adresle açılır.
- Haftalık slaytlar `materyaller` adlı ayrı bir private bucket'ta
  `<ders>/<dosya>` yolundadır. Dersin öğretmeni yükler ve siler; kayıtlı
  öğrenciler ve yönetici görür.
- `odev_teslim_ogrencileri` fonksiyonu, kaydı silinmiş öğrencinin adını
  yalnızca teslimin ait olduğu dersin öğretmenine ve yöneticiye verir.
