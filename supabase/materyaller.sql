-- ============================================================================
-- Haftalık ders materyalleri (slayt, PDF vb.)
-- kurulum.sql'den SONRA, SQL Editor'da tamamını çalıştırın.
-- Mevcut verileri SİLMEZ; tekrar çalıştırılabilir.
-- ============================================================================

begin;

create table if not exists public.ders_materyalleri (
  id            bigint generated always as identity primary key,
  ders_id       bigint   not null,
  hafta         smallint not null check (hafta between 1 and 16),
  baslik        text     not null check (btrim(baslik) <> ''),
  dosya_yolu    text     not null unique,          -- yalnızca Storage yolu
  eklenme       timestamptz not null default now(),
  constraint ders_materyalleri_ders_fk foreign key (ders_id)
    references public.dersler (id) on delete cascade,
  -- Yol "<ders_id>/<dosya>" biçiminde olmalı; başka dersin dosyası eklenemez.
  constraint ders_materyalleri_yol_dersi check (
    starts_with(dosya_yolu, ders_id::text || '/')
  )
);

create index if not exists ders_materyalleri_ders_idx
  on public.ders_materyalleri (ders_id, hafta);

-- Yardımcı fonksiyonlar (private şeması API'ye açık değildir)
create or replace function private.materyal_yuklenmis(p_yol text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from storage.objects where bucket_id = 'materyaller' and name = p_yol);
$$;

-- Yolun ilk parçasındaki dersin öğretmeni miyim?
create or replace function private.materyal_yolunun_ogretmeniyim(p_yol text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.dersler
    where id::text = split_part(p_yol, '/', 1)
      and ogretmen_id = (select auth.uid()));
$$;

-- Öğrenci rolündeyim ve materyalin dersine kayıtlıyım
create or replace function private.materyali_gorebilen_ogrenciyim(p_yol text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.rolum() = 'ogrenci' and exists (
    select 1 from public.ders_materyalleri m
    where m.dosya_yolu = p_yol and private.derse_kayitliyim(m.ders_id));
$$;

revoke all on function private.materyal_yuklenmis(text),
                       private.materyal_yolunun_ogretmeniyim(text),
                       private.materyali_gorebilen_ogrenciyim(text) from public, anon;
grant execute on function private.materyal_yuklenmis(text),
                          private.materyal_yolunun_ogretmeniyim(text),
                          private.materyali_gorebilen_ogrenciyim(text) to authenticated;

-- Yetkiler
revoke all on public.ders_materyalleri from public, anon, authenticated;
grant select, delete on public.ders_materyalleri to authenticated;
grant insert (ders_id, hafta, baslik, dosya_yolu)
  on public.ders_materyalleri to authenticated;

-- RLS
alter table public.ders_materyalleri enable row level security;

drop policy if exists "ogrenci kayitli dersin materyallerini gorur" on public.ders_materyalleri;
create policy "ogrenci kayitli dersin materyallerini gorur" on public.ders_materyalleri
  for select to authenticated
  using ((select private.rolum()) = 'ogrenci' and private.derse_kayitliyim(ders_id));

drop policy if exists "ogretmen kendi dersinin materyallerini gorur" on public.ders_materyalleri;
create policy "ogretmen kendi dersinin materyallerini gorur" on public.ders_materyalleri
  for select to authenticated using (private.dersin_ogretmeniyim(ders_id));

drop policy if exists "yonetici butun materyalleri gorur" on public.ders_materyalleri;
create policy "yonetici butun materyalleri gorur" on public.ders_materyalleri
  for select to authenticated using ((select private.rolum()) = 'yonetici');

drop policy if exists "ogretmen kendi dersine materyal ekler" on public.ders_materyalleri;
create policy "ogretmen kendi dersine materyal ekler" on public.ders_materyalleri
  for insert to authenticated
  with check (private.dersin_ogretmeniyim(ders_id)
              and private.materyal_yuklenmis(dosya_yolu));

drop policy if exists "ogretmen kendi dersinin materyalini siler" on public.ders_materyalleri;
create policy "ogretmen kendi dersinin materyalini siler" on public.ders_materyalleri
  for delete to authenticated using (private.dersin_ogretmeniyim(ders_id));

-- Storage: herkese açık olmayan bucket (dosya başına en çok 50 MB)
insert into storage.buckets (id, name, public, file_size_limit)
values ('materyaller', 'materyaller', false, 52428800)
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "materyal dosyasi: ogretmen yukler" on storage.objects;
create policy "materyal dosyasi: ogretmen yukler" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'materyaller' and private.materyal_yolunun_ogretmeniyim(name));

drop policy if exists "materyal dosyasi: ogretmen gorur" on storage.objects;
create policy "materyal dosyasi: ogretmen gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'materyaller' and private.materyal_yolunun_ogretmeniyim(name));

drop policy if exists "materyal dosyasi: ogretmen siler" on storage.objects;
create policy "materyal dosyasi: ogretmen siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'materyaller' and private.materyal_yolunun_ogretmeniyim(name));

drop policy if exists "materyal dosyasi: ogrenci gorur" on storage.objects;
create policy "materyal dosyasi: ogrenci gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'materyaller' and private.materyali_gorebilen_ogrenciyim(name));

drop policy if exists "materyal dosyasi: yonetici gorur" on storage.objects;
create policy "materyal dosyasi: yonetici gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'materyaller' and (select private.rolum()) = 'yonetici');

commit;

notify pgrst, 'reload schema';

-- Sonuç: iki depo da listelenmeli ve "public" sütunu false olmalı.
select id as depo, public, file_size_limit / 1048576 as en_fazla_mb
from storage.buckets
where id in ('teslimler', 'materyaller')
order by id;
