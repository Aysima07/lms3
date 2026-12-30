-- Önce uygulamadan hesap açın, sonra e-postayı yazıp çalıştırın.
update public.kullanicilar
set rol = 'yonetici'
where id = (select id from auth.users where email = lower('ornek@universite.edu.tr'))
returning ad, soyad, rol;
