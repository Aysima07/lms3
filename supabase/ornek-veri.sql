-- ============================================================================
-- Örnek veri: 2 öğretmen, 3 öğrenci, 4 ders, ödevler, teslimler ve puanlar.
-- kurulum.sql ve materyaller.sql'den SONRA çalıştırın.
-- Mevcut verileri SİLMEZ; tekrar çalıştırılırsa aynı kayıtları çoğaltmaz.
--
-- Ayrıca yeni açılan her öğrenci hesabını iki örnek derse kaydeder; böylece
-- ilk girişte boş ekran görünmez. Bunu kapatmak için:
--   drop trigger ornek_derslere_kaydet on public.kullanicilar;
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1) Örnek hesaplar. Şifreleri rastgeledir ve hiçbir yere yazılmaz; ".invalid"
--    adresleri gerçek olamayacağı için bu hesaplarla giriş yapılamaz.
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated',
       eposta,
       extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')),
       now(), '{"provider":"email","providers":["email"]}',
       jsonb_build_object('ad', ad, 'soyad', soyad), now(), now(), '', '', '', ''
from (values
    ('0a000000-0000-4000-8000-000000000001', 'elif.demir@ornek.invalid',    'Elif',   'Demir',  'ogretmen'),
    ('0a000000-0000-4000-8000-000000000002', 'murat.kaya@ornek.invalid',    'Murat',  'Kaya',   'ogretmen'),
    ('0a000000-0000-4000-8000-000000000011', 'zeynep.arslan@ornek.invalid', 'Zeynep', 'Arslan', 'ogrenci'),
    ('0a000000-0000-4000-8000-000000000012', 'can.yildiz@ornek.invalid',    'Can',    'Yıldız', 'ogrenci'),
    ('0a000000-0000-4000-8000-000000000013', 'deniz.koc@ornek.invalid',     'Deniz',  'Koç',    'ogrenci')
  ) as o (id, eposta, ad, soyad, rol)
on conflict (id) do nothing;

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select id::text, id,
       jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users
where email like '%@ornek.invalid'
on conflict (provider_id, provider) do nothing;

-- Profilleri hesap tetikleyicisi öğrenci olarak açtı; ikisi öğretmen yapılır.
update public.kullanicilar set rol = 'ogretmen'
where id in ('0a000000-0000-4000-8000-000000000001',
             '0a000000-0000-4000-8000-000000000002')
  and rol <> 'ogretmen';

-- ---------------------------------------------------------------------------
-- 2) Dersler
-- ---------------------------------------------------------------------------
insert into public.dersler (ad, aciklama, ogretmen_id)
select o.ad, o.aciklama, o.ogretmen_id
from (values
    ('Veritabanı Yönetim Sistemleri',
     'İlişkisel model, SQL, normalizasyon ve erişim denetimi. Dönem sonunda küçük bir veritabanı projesi yapılır.',
     '0a000000-0000-4000-8000-000000000001'::uuid),
    ('Web Programlama',
     'HTML, CSS ve JavaScript ile başlayıp sunucu tarafı uygulamalara uzanan uygulamalı ders.',
     '0a000000-0000-4000-8000-000000000002'::uuid),
    ('Algoritmalar ve Veri Yapıları',
     'Karmaşıklık analizi, listeler, ağaçlar, sıralama ve arama algoritmaları.',
     '0a000000-0000-4000-8000-000000000001'::uuid),
    ('Bilgisayar Ağları',
     'Katmanlı mimari, IP adresleme, TCP/UDP ve temel ağ güvenliği.',
     '0a000000-0000-4000-8000-000000000002'::uuid)
  ) as o (ad, aciklama, ogretmen_id)
where not exists (
  select 1 from public.dersler d where d.ad = o.ad and d.ogretmen_id = o.ogretmen_id);

-- ---------------------------------------------------------------------------
-- 3) Ödevler (tarihler, dosyanın çalıştırıldığı güne göre; saat 23.59)
-- ---------------------------------------------------------------------------
insert into public.odevler (ders_id, baslik, aciklama, son_teslim)
select d.id, o.baslik, o.aciklama,
       ((((now() at time zone 'Europe/Istanbul')::date + o.gun) + time '23:59')
         at time zone 'Europe/Istanbul')
from (values
    ('Veritabanı Yönetim Sistemleri', 'Kütüphane için ER diyagramı',
     'Üye, kitap ve ödünç alma varlıklarını içeren bir ER diyagramı çizin. Anahtarları ve ilişkilerin türünü belirtin.', -5),
    ('Veritabanı Yönetim Sistemleri', 'SQL sorguları: JOIN ve GROUP BY',
     'Derste kullanılan örnek tablolar üzerinde verilen on soruyu tek bir SQL dosyasında yanıtlayın.', 6),
    ('Veritabanı Yönetim Sistemleri', 'Üçüncü normal forma dönüştürme',
     'Verilen sipariş tablosunu adım adım 3NF''ye dönüştürün ve her adımda giderilen bağımlılığı açıklayın.', 20),
    ('Web Programlama', 'Kişisel tanıtım sayfası',
     'Yalnızca HTML ve CSS kullanarak telefonda da düzgün görünen tek sayfalık bir site hazırlayın.', 3),
    ('Web Programlama', 'Yapılacaklar listesi',
     'JavaScript ile görev ekleme, tamamlama ve silme işlevleri olan bir liste geliştirin. GitHub bağlantısını gönderin.', 15),
    ('Algoritmalar ve Veri Yapıları', 'Sıralama algoritmalarının karşılaştırılması',
     'Üç sıralama algoritmasını farklı boyutlarda verilerle çalıştırıp sürelerini grafikle karşılaştırın.', 10),
    ('Bilgisayar Ağları', 'Alt ağ hesaplama',
     '192.168.10.0/24 ağını dört eşit alt ağa bölün; ağ, yayın ve kullanılabilir adresleri yazın.', 8)
  ) as o (ders, baslik, aciklama, gun)
join public.dersler d on d.ad = o.ders
join auth.users u on u.id = d.ogretmen_id and u.email like '%@ornek.invalid'
where not exists (
  select 1 from public.odevler x where x.ders_id = d.id and x.baslik = o.baslik);

-- ---------------------------------------------------------------------------
-- 4) Örnek öğrencilerin kayıtları, teslimleri ve puanları
-- ---------------------------------------------------------------------------
-- Deniz iki derse kayıtlı, diğerleri hepsine
insert into public.kayitlar (ogrenci_id, ders_id)
select k.id, d.id
from public.kullanicilar k
join auth.users ku on ku.id = k.id and ku.email like '%@ornek.invalid'
cross join public.dersler d
join auth.users du on du.id = d.ogretmen_id and du.email like '%@ornek.invalid'
where k.rol = 'ogrenci'
  and (k.ad <> 'Deniz' or d.ad in ('Veritabanı Yönetim Sistemleri', 'Web Programlama'))
on conflict do nothing;

-- Deniz'in ilk teslimi son tarihten sonradır: "Geç" görünür.
insert into public.teslimler (odev_id, ogrenci_id, icerik, teslim_zamani)
select x.id, u.id, t.icerik, now() - make_interval(hours => t.saat)
from (values
    ('Zeynep', 'Kütüphane için ER diyagramı', 'Üye ile kitap arasındaki çoka çok ilişkiyi ödünç tablosuyla çözdüm.', 150),
    ('Can',    'Kütüphane için ER diyagramı', 'https://example.com/can-er-diyagrami', 130),
    ('Deniz',  'Kütüphane için ER diyagramı', 'Geciktiğim için özür dilerim. Diyagramda varlıkları ve anahtarları açıkladım.', 70),
    ('Zeynep', 'Kişisel tanıtım sayfası', 'https://example.com/zeynep-tanitim', 20),
    ('Can',    'Alt ağ hesaplama', '/26 maskesiyle dört alt ağ: .0, .64, .128 ve .192. Her birinde 62 kullanılabilir adres var.', 30)
  ) as t (ad, baslik, icerik, saat)
join auth.users u on u.email like '%@ornek.invalid' and u.raw_user_meta_data ->> 'ad' = t.ad
join public.odevler x on x.baslik = t.baslik
join public.dersler d on d.id = x.ders_id
join auth.users du on du.id = d.ogretmen_id and du.email like '%@ornek.invalid'
on conflict (odev_id, ogrenci_id) do nothing;

-- Teslim puansız başlar (tetikleyici); puan ayrıca verilir.
update public.teslimler s set puan = t.puan
from (values
    ('Zeynep', 'Kütüphane için ER diyagramı', 92),
    ('Can',    'Kütüphane için ER diyagramı', 78),
    ('Can',    'Alt ağ hesaplama', 100)
  ) as t (ad, baslik, puan),
  auth.users u, public.odevler x
where u.email like '%@ornek.invalid' and u.raw_user_meta_data ->> 'ad' = t.ad
  and x.baslik = t.baslik and s.odev_id = x.id and s.ogrenci_id = u.id
  and s.puan is null;

-- ---------------------------------------------------------------------------
-- 5) Yeni öğrenci hesapları iki örnek derse kendiliğinden kaydolur
-- ---------------------------------------------------------------------------
create table if not exists private.baslangic_dersleri (
  ders_id bigint primary key references public.dersler (id) on delete cascade
);
insert into private.baslangic_dersleri
select id from public.dersler
where (ad, ogretmen_id) in (
  ('Veritabanı Yönetim Sistemleri', '0a000000-0000-4000-8000-000000000001'::uuid),
  ('Web Programlama',               '0a000000-0000-4000-8000-000000000002'::uuid))
on conflict do nothing;

create or replace function private.ornek_derslere_kaydet() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.kayitlar (ogrenci_id, ders_id)
  select new.id, ders_id from private.baslangic_dersleri
  on conflict do nothing;
  return new;
end;
$$;
revoke all on function private.ornek_derslere_kaydet() from public, anon, authenticated;

drop trigger if exists ornek_derslere_kaydet on public.kullanicilar;
create trigger ornek_derslere_kaydet
  after insert on public.kullanicilar
  for each row when (new.rol = 'ogrenci')
  execute function private.ornek_derslere_kaydet();

-- Daha önce açılmış ve hiçbir derse kayıtlı olmayan öğrenciler
insert into public.kayitlar (ogrenci_id, ders_id)
select k.id, b.ders_id
from public.kullanicilar k cross join private.baslangic_dersleri b
where k.rol = 'ogrenci'
  and not exists (select 1 from public.kayitlar x where x.ogrenci_id = k.id)
on conflict do nothing;

commit;

-- Başarılıysa: ornek_ders = 4, ornek_odev = 7, ornek_teslim = 5
select 'ÖRNEK VERİ EKLENDİ' as sonuc,
       (select count(*) from public.dersler d join auth.users u on u.id = d.ogretmen_id
         where u.email like '%@ornek.invalid') as ornek_ders,
       (select count(*) from public.odevler o join public.dersler d on d.id = o.ders_id
         join auth.users u on u.id = d.ogretmen_id
         where u.email like '%@ornek.invalid') as ornek_odev,
       (select count(*) from public.teslimler t join auth.users u on u.id = t.ogrenci_id
         where u.email like '%@ornek.invalid') as ornek_teslim;
