-- Salt okunur: hiçbir şeyi değiştirmez. kurulum.sql'den ÖNCE çalıştırıp
-- projede daha önceden kalmış nesneleri görebilirsiniz.
select 'tablo' as tur, table_name::text as ad, '' as ayrinti
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
union all
select 'auth.users tetikleyicisi', tgname::text, tgfoid::regprocedure::text
from pg_trigger
where tgrelid = 'auth.users'::regclass and not tgisinternal
union all
select 'storage politikası', policyname::text,
       cmd || ' ' || coalesce(qual, with_check, '')
from pg_policies
where schemaname = 'storage'
order by 1, 2;
