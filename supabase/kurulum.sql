-- ============================================================================
-- WEB 203 Ders Yönetim Sistemi: veritabanı kurulumu
-- Supabase > SQL Editor'da tamamını tek seferde çalıştırın.
--
-- DİKKAT: Aşağıdaki beş uygulama tablosunu İÇİNDEKİ VERİLERLE BİRLİKTE siler
-- ve yeniden oluşturur. Auth hesapları ve Storage dosyaları silinmez; mevcut
-- hesaplara öğrenci rolüyle yeni profil açılır. Haftalık materyal tablosu da
-- silinir; ardından materyaller.sql (ve istenirse ornek-veri.sql) çalıştırılmalı.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0) Eski nesneleri temizle
-- ---------------------------------------------------------------------------
drop trigger if exists yeni_hesap_profili on auth.users;

drop policy if exists "teslim dosyasi: ogrenci yukler" on storage.objects;
drop policy if exists "teslim dosyasi: ogrenci gorur"  on storage.objects;
drop policy if exists "teslim dosyasi: ogretmen gorur" on storage.objects;
drop policy if exists "teslim dosyasi: yonetici gorur" on storage.objects;
drop policy if exists "materyal dosyasi: ogretmen yukler" on storage.objects;
drop policy if exists "materyal dosyasi: ogretmen gorur" on storage.objects;
drop policy if exists "materyal dosyasi: ogretmen siler" on storage.objects;
drop policy if exists "materyal dosyasi: ogrenci gorur" on storage.objects;
drop policy if exists "materyal dosyasi: yonetici gorur" on storage.objects;

-- cascade: tablolara bağlı politika, tetikleyici ve yabancı anahtarlar da silinir
drop table if exists private.baslangic_dersleri;
drop table if exists public.ders_materyalleri cascade;
drop table if exists public.teslimler    cascade;
drop table if exists public.odevler      cascade;
drop table if exists public.kayitlar     cascade;
drop table if exists public.dersler      cascade;
drop table if exists public.kullanicilar cascade;

drop function if exists public.odev_teslim_ogrencileri(bigint);
drop function if exists private.yeni_hesap_profili();
drop function if exists private.ornek_derslere_kaydet();
drop function if exists private.ders_guncelleme_denetimi();
drop function if exists private.teslim_puani_bos_baslar();
drop function if exists private.rolum();
drop function if exists private.ogrenci_mi(uuid);
drop function if exists private.dersin_ogretmeniyim(bigint);
drop function if exists private.derse_kayitliyim(bigint);
drop function if exists private.odevin_ogretmeniyim(bigint);
drop function if exists private.odeve_teslim_yaptim(bigint);
drop function if exists private.odeve_teslim_yapabilirim(bigint);
drop function if exists private.ogrencim(uuid);
drop function if exists private.dosya_yuklenmis(text);
drop function if exists private.dosyayi_yukleyebilirim(text);
drop function if exists private.dosyanin_ogretmeniyim(text);

-- ---------------------------------------------------------------------------
-- 1) Tablolar ve kısıtlar
-- ---------------------------------------------------------------------------
create table public.kullanicilar (
  id    uuid primary key references auth.users (id) on delete cascade,
  ad    text not null check (btrim(ad) <> ''),
  soyad text not null,
  rol   text not null default 'ogrenci'
        check (rol in ('ogrenci', 'ogretmen', 'yonetici')),
  -- dersler tablosundaki bileşik yabancı anahtarın hedefi
  unique (id, rol)
);

create table public.dersler (
  id          bigint generated always as identity primary key,
  ad          text not null check (btrim(ad) <> ''),
  aciklama    text not null default '',
  ogretmen_id uuid not null,                       -- her dersin bir öğretmeni var
  -- Sabit 'ogretmen' değeri sayesinde bileşik yabancı anahtar, atanan kişinin
  -- gerçekten öğretmen rolünde olmasını ve dersi varken bu rolü
  -- kaybetmemesini garanti eder.
  ogretmen_rol text not null generated always as ('ogretmen') stored,
  constraint dersler_ogretmen_fk
    foreign key (ogretmen_id, ogretmen_rol)
    references public.kullanicilar (id, rol)
);

create table public.kayitlar (
  ogrenci_id    uuid   not null,
  ders_id       bigint not null,
  kayit_zamani  timestamptz not null default now(),
  primary key (ogrenci_id, ders_id),               -- aynı derse en fazla bir kayıt
  constraint kayitlar_ogrenci_fk foreign key (ogrenci_id)
    references public.kullanicilar (id) on delete cascade,
  constraint kayitlar_ders_fk foreign key (ders_id)
    references public.dersler (id) on delete cascade
);

create table public.odevler (
  id         bigint generated always as identity primary key,
  ders_id    bigint not null,                      -- her ödev bir derse ait
  baslik     text not null check (btrim(baslik) <> ''),
  aciklama   text not null default '',
  son_teslim timestamptz not null,
  -- Ödevi olan ders silinemez; böylece teslim ve puanlar kaybolmaz.
  constraint odevler_ders_fk foreign key (ders_id)
    references public.dersler (id) on delete restrict
);

create table public.teslimler (
  id            bigint generated always as identity primary key,
  odev_id       bigint not null,
  ogrenci_id    uuid   not null,
  icerik        text   not null check (btrim(icerik) <> ''), -- metin veya bağlantı
  dosya_yolu    text,                              -- yalnızca Storage yolu
  puan          smallint check (puan between 0 and 100),
  teslim_zamani timestamptz not null default now(),
  constraint teslimler_tek_teslim unique (odev_id, ogrenci_id),
  constraint teslimler_odev_fk foreign key (odev_id)
    references public.odevler (id) on delete restrict,
  constraint teslimler_ogrenci_fk foreign key (ogrenci_id)
    references public.kullanicilar (id) on delete cascade,
  -- Yol "<ogrenci_id>/<odev_id>/<dosya>" biçiminde olmalı; başka bir
  -- öğrencinin dosyası teslime eklenemez.
  constraint teslimler_dosya_yolu_sahibi check (
    dosya_yolu is null
    or starts_with(dosya_yolu, ogrenci_id::text || '/' || odev_id::text || '/')
  )
);

create index dersler_ogretmen_idx  on public.dersler (ogretmen_id);
create index kayitlar_ders_idx     on public.kayitlar (ders_id);
create index odevler_ders_idx      on public.odevler (ders_id);
create index teslimler_ogrenci_idx on public.teslimler (ogrenci_id);
create index teslimler_dosya_idx   on public.teslimler (dosya_yolu);

-- ---------------------------------------------------------------------------
-- 2) Politikaların kullandığı yardımcı fonksiyonlar
--    "private" şeması API'ye açık değildir. security definer, politikaların
--    birbirini sonsuz döngüyle çağırmasını önler. Hepsi yalnızca oturumdaki
--    kullanıcı (auth.uid()) hakkında bilgi verir.
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.rolum() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.kullanicilar where id = (select auth.uid());
$$;

create function private.ogrenci_mi(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.kullanicilar where id = p_id and rol = 'ogrenci');
$$;

create function private.dersin_ogretmeniyim(p_ders_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.dersler
    where id = p_ders_id and ogretmen_id = (select auth.uid()));
$$;

create function private.derse_kayitliyim(p_ders_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.kayitlar
    where ders_id = p_ders_id and ogrenci_id = (select auth.uid()));
$$;

create function private.odevin_ogretmeniyim(p_odev_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.odevler o join public.dersler d on d.id = o.ders_id
    where o.id = p_odev_id and d.ogretmen_id = (select auth.uid()));
$$;

create function private.odeve_teslim_yaptim(p_odev_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teslimler
    where odev_id = p_odev_id and ogrenci_id = (select auth.uid()));
$$;

-- Öğrenci rolündeyim ve ödevin dersine kayıtlıyım
create function private.odeve_teslim_yapabilirim(p_odev_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.rolum() = 'ogrenci' and exists (
    select 1 from public.odevler o join public.kayitlar k on k.ders_id = o.ders_id
    where o.id = p_odev_id and k.ogrenci_id = (select auth.uid()));
$$;

-- p_id, benim derslerimden birine kayıtlı bir öğrenci mi?
create function private.ogrencim(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.kayitlar k join public.dersler d on d.id = k.ders_id
    where k.ogrenci_id = p_id and d.ogretmen_id = (select auth.uid()));
$$;

create function private.dosya_yuklenmis(p_yol text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from storage.objects where bucket_id = 'teslimler' and name = p_yol);
$$;

-- Yol "<benim id>/<odev_id>/<dosya>" ve bu ödeve henüz teslim yapmadım
create function private.dosyayi_yukleyebilirim(p_yol text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(p_yol, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.odevler o
      where o.id::text = split_part(p_yol, '/', 2)
        and private.odeve_teslim_yapabilirim(o.id)
        and not private.odeve_teslim_yaptim(o.id));
$$;

create function private.dosyanin_ogretmeniyim(p_yol text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teslimler t
    where t.dosya_yolu = p_yol and private.odevin_ogretmeniyim(t.odev_id));
$$;

-- Öğretmen, kaydı sonradan silinmiş öğrencinin teslimini de adıyla görebilsin.
-- kullanicilar politikasını genişletmek yerine yalnızca kendi ödevine teslim
-- yapanların adını döndürür.
create function public.odev_teslim_ogrencileri(p_odev_id bigint)
returns table (ogrenci_id uuid, ad text, soyad text)
language sql stable security definer set search_path = '' as $$
  select k.id, k.ad, k.soyad
  from public.teslimler t join public.kullanicilar k on k.id = t.ogrenci_id
  where t.odev_id = p_odev_id
    and (private.odevin_ogretmeniyim(p_odev_id) or private.rolum() = 'yonetici');
$$;

-- ---------------------------------------------------------------------------
-- 3) Tetikleyiciler
-- ---------------------------------------------------------------------------
-- Yeni hesaba profil açar. Rol, kullanıcının gönderdiği veriden ASLA okunmaz.
create function private.yeni_hesap_profili() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.kullanicilar (id, ad, soyad, rol)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'ad'), ''), 'İsimsiz'),
    coalesce(btrim(new.raw_user_meta_data ->> 'soyad'), ''),
    'ogrenci'
  );
  return new;
end;
$$;

create trigger yeni_hesap_profili
  after insert on auth.users
  for each row execute function private.yeni_hesap_profili();

-- Yönetici yalnızca öğretmeni değiştirir; ders bilgileri öğretmene aittir.
-- (Öğretmenin öğretmeni değiştirmesini RLS politikası engeller.)
create function private.ders_guncelleme_denetimi() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and new.ogretmen_id <> (select auth.uid())
     and (new.ad, new.aciklama) is distinct from (old.ad, old.aciklama) then
    raise exception 'Ders bilgilerini yalnızca dersin öğretmeni güncelleyebilir.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger ders_guncelleme_denetimi
  before update on public.dersler
  for each row execute function private.ders_guncelleme_denetimi();

-- Teslim, kim eklerse eklesin puansız başlar.
create function private.teslim_puani_bos_baslar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.puan is not null then
    raise exception 'Teslim oluşturulurken puan boş olmalıdır.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger teslim_puani_bos_baslar
  before insert on public.teslimler
  for each row execute function private.teslim_puani_bos_baslar();

-- ---------------------------------------------------------------------------
-- 4) Yetkiler (GRANT): anon hiçbir şeye erişemez, authenticated yalnızca
--    gereken işlem ve sütunlara erişir. Satırları RLS süzer.
-- ---------------------------------------------------------------------------
revoke all on public.kullanicilar, public.dersler, public.kayitlar,
              public.odevler, public.teslimler
  from public, anon, authenticated;

grant select on public.kullanicilar, public.dersler, public.kayitlar,
                public.odevler, public.teslimler
  to authenticated;

grant update (rol)                              on public.kullanicilar to authenticated;
grant insert (ad, aciklama, ogretmen_id),
      update (ad, aciklama, ogretmen_id)        on public.dersler      to authenticated;
grant insert (ogrenci_id, ders_id), delete      on public.kayitlar     to authenticated;
grant insert (ders_id, baslik, aciklama, son_teslim)
                                                on public.odevler      to authenticated;
grant insert (odev_id, ogrenci_id, icerik, dosya_yolu, puan),
      update (puan)                             on public.teslimler    to authenticated;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
revoke all on function public.odev_teslim_ogrencileri(bigint) from public, anon;
grant execute on function public.odev_teslim_ogrencileri(bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- 5) Satır düzeyinde güvenlik (RLS)
-- ---------------------------------------------------------------------------
alter table public.kullanicilar enable row level security;
alter table public.dersler      enable row level security;
alter table public.kayitlar     enable row level security;
alter table public.odevler      enable row level security;
alter table public.teslimler    enable row level security;

-- kullanicilar
create policy "kendi profilini gorur" on public.kullanicilar
  for select to authenticated using (id = (select auth.uid()));
create policy "herkes ogretmenleri gorur" on public.kullanicilar
  for select to authenticated using (rol = 'ogretmen');
create policy "ogretmen kendi ogrencilerini gorur" on public.kullanicilar
  for select to authenticated using (private.ogrencim(id));
create policy "yonetici butun profilleri gorur" on public.kullanicilar
  for select to authenticated using ((select private.rolum()) = 'yonetici');
create policy "yonetici rol degistirir" on public.kullanicilar
  for update to authenticated
  using ((select private.rolum()) = 'yonetici')
  with check (true);

-- dersler
create policy "herkes dersleri gorur" on public.dersler
  for select to authenticated using (true);
create policy "ogretmen kendi adina ders acar" on public.dersler
  for insert to authenticated
  with check ((select private.rolum()) = 'ogretmen'
              and ogretmen_id = (select auth.uid()));
create policy "yonetici ders acar" on public.dersler
  for insert to authenticated
  with check ((select private.rolum()) = 'yonetici');
create policy "ogretmen kendi dersini gunceller" on public.dersler
  for update to authenticated
  using (ogretmen_id = (select auth.uid()))
  with check (ogretmen_id = (select auth.uid()));
create policy "yonetici ogretmen atar" on public.dersler
  for update to authenticated
  using ((select private.rolum()) = 'yonetici')
  with check ((select private.rolum()) = 'yonetici');

-- kayitlar
create policy "ogrenci kendi kayitlarini gorur" on public.kayitlar
  for select to authenticated
  using (ogrenci_id = (select auth.uid())
         and (select private.rolum()) = 'ogrenci');
create policy "ogretmen kendi derslerinin kayitlarini gorur" on public.kayitlar
  for select to authenticated using (private.dersin_ogretmeniyim(ders_id));
create policy "yonetici butun kayitlari gorur" on public.kayitlar
  for select to authenticated using ((select private.rolum()) = 'yonetici');
create policy "ogrenci kendisini kaydeder" on public.kayitlar
  for insert to authenticated
  with check (ogrenci_id = (select auth.uid())
              and (select private.rolum()) = 'ogrenci');
create policy "yonetici ogrenci kaydeder" on public.kayitlar
  for insert to authenticated
  with check ((select private.rolum()) = 'yonetici'
              and private.ogrenci_mi(ogrenci_id));
create policy "yonetici kayit siler" on public.kayitlar
  for delete to authenticated using ((select private.rolum()) = 'yonetici');

-- odevler
create policy "ogrenci kayitli veya teslim yaptigi odevleri gorur" on public.odevler
  for select to authenticated
  using ((select private.rolum()) = 'ogrenci'
         and (private.derse_kayitliyim(ders_id) or private.odeve_teslim_yaptim(id)));
create policy "ogretmen kendi derslerinin odevlerini gorur" on public.odevler
  for select to authenticated using (private.dersin_ogretmeniyim(ders_id));
create policy "yonetici butun odevleri gorur" on public.odevler
  for select to authenticated using ((select private.rolum()) = 'yonetici');
create policy "ogretmen kendi dersine odev ekler" on public.odevler
  for insert to authenticated with check (private.dersin_ogretmeniyim(ders_id));

-- teslimler
create policy "ogrenci kendi teslimlerini gorur" on public.teslimler
  for select to authenticated
  using (ogrenci_id = (select auth.uid())
         and (select private.rolum()) = 'ogrenci');
create policy "ogretmen kendi derslerindeki teslimleri gorur" on public.teslimler
  for select to authenticated using (private.odevin_ogretmeniyim(odev_id));
create policy "yonetici butun teslimleri gorur" on public.teslimler
  for select to authenticated using ((select private.rolum()) = 'yonetici');
create policy "ogrenci kendi adina teslim ekler" on public.teslimler
  for insert to authenticated
  with check (ogrenci_id = (select auth.uid())
              and puan is null
              and private.odeve_teslim_yapabilirim(odev_id)
              and (dosya_yolu is null or private.dosya_yuklenmis(dosya_yolu)));
create policy "ogretmen kendi derslerindeki teslimleri puanlar" on public.teslimler
  for update to authenticated
  using (private.odevin_ogretmeniyim(odev_id))
  with check (private.odevin_ogretmeniyim(odev_id));

-- ---------------------------------------------------------------------------
-- 6) Storage: herkese açık olmayan bucket (dosya başına en çok 10 MB)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('teslimler', 'teslimler', false, 10485760)
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit;

create policy "teslim dosyasi: ogrenci yukler" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'teslimler' and private.dosyayi_yukleyebilirim(name));
create policy "teslim dosyasi: ogrenci gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'teslimler'
         and split_part(name, '/', 1) = (select auth.uid())::text
         and (select private.rolum()) = 'ogrenci');
create policy "teslim dosyasi: ogretmen gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'teslimler' and private.dosyanin_ogretmeniyim(name));
create policy "teslim dosyasi: yonetici gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'teslimler' and (select private.rolum()) = 'yonetici');

-- ---------------------------------------------------------------------------
-- 7) Önceden açılmış hesaplara profil oluştur
-- ---------------------------------------------------------------------------
insert into public.kullanicilar (id, ad, soyad)
select id,
       coalesce(nullif(btrim(raw_user_meta_data ->> 'ad'), ''), 'İsimsiz'),
       coalesce(btrim(raw_user_meta_data ->> 'soyad'), '')
from auth.users;

commit;

-- API şemasını hemen yenile
notify pgrst, 'reload schema';
