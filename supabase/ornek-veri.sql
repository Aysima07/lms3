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
create temp table ornek_kisi (id uuid, eposta text, ad text, soyad text, rol text)
  on commit drop;
insert into ornek_kisi values
  ('0a000000-0000-4000-8000-000000000001', 'elif.demir@ornek.invalid',    'Elif',   'Demir',  'ogretmen'),
  ('0a000000-0000-4000-8000-000000000002', 'murat.kaya@ornek.invalid',    'Murat',  'Kaya',   'ogretmen'),
  ('0a000000-0000-4000-8000-000000000011', 'zeynep.arslan@ornek.invalid', 'Zeynep', 'Arslan', 'ogrenci'),
  ('0a000000-0000-4000-8000-000000000012', 'can.yildiz@ornek.invalid',    'Can',    'Yıldız', 'ogrenci'),
  ('0a000000-0000-4000-8000-000000000013', 'deniz.koc@ornek.invalid',     'Deniz',  'Koç',    'ogrenci');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated',
       eposta,
       extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')),
       now(), '{"provider":"email","providers":["email"]}',
       jsonb_build_object('ad', ad, 'soyad', soyad), now(), now(), '', '', '', ''
from ornek_kisi
on conflict (id) do nothing;

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select id::text, id,
       jsonb_build_object('sub', id::text, 'email', eposta, 'email_verified', true),
       'email', now(), now(), now()
from ornek_kisi
on conflict (provider_id, provider) do nothing;

-- Profilleri hesap tetikleyicisi açtı; burada yalnızca rolleri verilir.
update public.kullanicilar k set rol = o.rol
from ornek_kisi o
where k.id = o.id and k.rol <> o.rol;

-- ---------------------------------------------------------------------------
-- 2) Dersler
-- ---------------------------------------------------------------------------
create temp table ornek_ders (kod text, ad text, aciklama text, ogretmen_id uuid, varsayilan boolean)
  on commit drop;
insert into ornek_ders values
  ('vt',  'Veritabanı Yönetim Sistemleri',
   'İlişkisel model, SQL, normalizasyon ve erişim denetimi. Dönem sonunda küçük bir veritabanı projesi yapılır.',
   '0a000000-0000-4000-8000-000000000001', true),
  ('web', 'Web Programlama',
   'HTML, CSS ve JavaScript ile başlayıp sunucu tarafı uygulamalara uzanan uygulamalı ders.',
   '0a000000-0000-4000-8000-000000000002', true),
  ('alg', 'Algoritmalar ve Veri Yapıları',
   'Karmaşıklık analizi, listeler, ağaçlar, sıralama ve arama algoritmaları.',
   '0a000000-0000-4000-8000-000000000001', false),
  ('ag',  'Bilgisayar Ağları',
   'Katmanlı mimari, IP adresleme, TCP/UDP ve temel ağ güvenliği.',
   '0a000000-0000-4000-8000-000000000002', false);

insert into public.dersler (ad, aciklama, ogretmen_id)
select o.ad, o.aciklama, o.ogretmen_id from ornek_ders o
where not exists (
  select 1 from public.dersler d where d.ad = o.ad and d.ogretmen_id = o.ogretmen_id);

create temp table ders_no on commit drop as
select o.kod, o.varsayilan, min(d.id) as id
from ornek_ders o
join public.dersler d on d.ad = o.ad and d.ogretmen_id = o.ogretmen_id
group by o.kod, o.varsayilan;

-- ---------------------------------------------------------------------------
-- 3) Ödevler (tarihler, dosyanın çalıştırıldığı güne göre)
-- ---------------------------------------------------------------------------
create temp table ornek_odev (kod text, baslik text, aciklama text, gun int) on commit drop;
insert into ornek_odev values
  ('vt',  'Kütüphane için ER diyagramı',
   'Üye, kitap ve ödünç alma varlıklarını içeren bir ER diyagramı çizin. Anahtarları ve ilişkilerin türünü belirtin.', -5),
  ('vt',  'SQL sorguları: JOIN ve GROUP BY',
   'Derste kullanılan örnek tablolar üzerinde verilen on soruyu tek bir SQL dosyasında yanıtlayın.', 6),
  ('vt',  'Üçüncü normal forma dönüştürme',
   'Verilen sipariş tablosunu adım adım 3NF''ye dönüştürün ve her adımda giderilen bağımlılığı açıklayın.', 20),
  ('web', 'Kişisel tanıtım sayfası',
   'Yalnızca HTML ve CSS kullanarak telefonda da düzgün görünen tek sayfalık bir site hazırlayın.', 3),
  ('web', 'Yapılacaklar listesi',
   'JavaScript ile görev ekleme, tamamlama ve silme işlevleri olan bir liste geliştirin. GitHub bağlantısını gönderin.', 15),
  ('alg', 'Sıralama algoritmalarının karşılaştırılması',
   'Üç sıralama algoritmasını farklı boyutlarda verilerle çalıştırıp sürelerini grafikle karşılaştırın.', 10),
  ('ag',  'Alt ağ hesaplama',
   '192.168.10.0/24 ağını dört eşit alt ağa bölün; ağ, yayın ve kullanılabilir adresleri yazın.', 8);

insert into public.odevler (ders_id, baslik, aciklama, son_teslim)
select n.id, o.baslik, o.aciklama,
       -- Türkiye saatiyle 23.59
       ((((now() at time zone 'Europe/Istanbul')::date + o.gun) + time '23:59')
         at time zone 'Europe/Istanbul')
from ornek_odev o join ders_no n using (kod)
where not exists (
  select 1 from public.odevler x where x.ders_id = n.id and x.baslik = o.baslik);

-- ---------------------------------------------------------------------------
-- 4) Örnek öğrencilerin kayıtları, teslimleri ve puanları
-- ---------------------------------------------------------------------------
insert into public.kayitlar (ogrenci_id, ders_id)
select k.id, n.id from ornek_kisi k cross join ders_no n
where k.rol = 'ogrenci'
  -- Deniz iki derse kayıtlı, diğerleri hepsine
  and (k.ad <> 'Deniz' or n.varsayilan)
on conflict do nothing;

create temp table ornek_teslim (ad text, baslik text, icerik text, puan smallint, saat int)
  on commit drop;
insert into ornek_teslim values
  ('Zeynep', 'Kütüphane için ER diyagramı', 'Üye ile kitap arasındaki çoka çok ilişkiyi ödünç tablosuyla çözdüm.', 92, 150),
  ('Can',    'Kütüphane için ER diyagramı', 'https://example.com/can-er-diyagrami', 78, 130),
  -- Son tarihten sonra: "Geç" olarak görünür, henüz puanlanmadı
  ('Deniz',  'Kütüphane için ER diyagramı', 'Geciktiğim için özür dilerim. Diyagramda varlıkları ve anahtarları açıkladım.', null, 70),
  ('Zeynep', 'Kişisel tanıtım sayfası', 'https://example.com/zeynep-tanitim', null, 20),
  ('Can',    'Alt ağ hesaplama', '/26 maskesiyle dört alt ağ: .0, .64, .128 ve .192. Her birinde 62 kullanılabilir adres var.', 100, 30);

insert into public.teslimler (odev_id, ogrenci_id, icerik, teslim_zamani)
select x.id, k.id, t.icerik, now() - make_interval(hours => t.saat)
from ornek_teslim t
join ornek_kisi k on k.ad = t.ad
join public.odevler x on x.baslik = t.baslik and x.ders_id in (select id from ders_no)
on conflict (odev_id, ogrenci_id) do nothing;

-- Teslim puansız başlar (tetikleyici); puan ayrıca verilir.
update public.teslimler s set puan = t.puan
from ornek_teslim t
join ornek_kisi k on k.ad = t.ad
join public.odevler x on x.baslik = t.baslik and x.ders_id in (select id from ders_no)
where s.odev_id = x.id and s.ogrenci_id = k.id
  and s.puan is null and t.puan is not null;

-- ---------------------------------------------------------------------------
-- 5) Yeni öğrenci hesapları iki örnek derse kendiliğinden kaydolur
-- ---------------------------------------------------------------------------
create table if not exists private.baslangic_dersleri (
  ders_id bigint primary key references public.dersler (id) on delete cascade
);
insert into private.baslangic_dersleri
select id from ders_no where varsayilan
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

select (select count(*) from public.kullanicilar) as kullanici,
       (select count(*) from public.dersler)      as ders,
       (select count(*) from public.kayitlar)     as kayit,
       (select count(*) from public.odevler)      as odev,
       (select count(*) from public.teslimler)    as teslim;
