-- =====================================================================
-- Kas Serumah — akun demo "admin" + data contoh untuk semua fitur MVP.
-- Jangan dijalankan langsung: pakai `node supabase/seed/run-demo-admin.mjs`
-- (password diambil dari env HB_ADMIN_PASSWORD, tidak pernah disimpan di repo).
--
-- Isi: 1 household, 9 rekening (1 nonaktif), kategori bawaan + kategori kustom
-- (warna & ikon, 1 diarsipkan), 4 periode anggaran (2 ditutup), aturan alokasi,
-- ±180 transaksi (pemasukan, pengeluaran, transfer, refund, penyesuaian, void).
-- Semua transaksi lewat RPC asli (post_transaction, void_transaction, dst.),
-- sehingga ledger, audit log, dan aturan periode tertutup tetap berlaku.
-- Aman dijalankan ulang: data household admin dihapus lalu dibuat ulang.
-- =====================================================================

create or replace function pg_temp.acc(p_hid uuid, p_name text) returns uuid language sql as $$
  select id from public.accounts where household_id = p_hid and name = p_name $$;

create or replace function pg_temp.cat(p_hid uuid, p_name text) returns uuid language plpgsql as $$
declare v uuid;
begin
  select id into v from public.categories where household_id = p_hid and name = p_name;
  if v is null then raise exception 'Kategori % tidak ada', p_name; end if;
  return v;
end $$;

-- Variasi nominal yang stabil (tanpa random): ±10% dibulatkan ke ribuan.
create or replace function pg_temp.vary(p_amount numeric, p_seed int) returns numeric language sql as $$
  select greatest(1000, round(p_amount * (1 + ((p_seed * 37 % 11) - 5) * 0.02) / 1000) * 1000) $$;

create or replace function pg_temp.tx(p_hid uuid, p_type text, p_amount numeric, p_date date,
  p_account text, p_category text, p_desc text, p_to text default null) returns uuid language plpgsql as $$
begin
  if p_date > public.household_today(p_hid) then return null; end if;   -- tidak mencatat masa depan
  return public.post_transaction(
    p_hid, p_type::public.txn_type, p_amount, p_date, pg_temp.acc(p_hid, p_account),
    case when p_category is null then null else pg_temp.cat(p_hid, p_category) end,
    case when p_to is null then null else pg_temp.acc(p_hid, p_to) end,
    p_desc);
end $$;

do $seed$
declare
  v_email text := 'admin@homebudget.local';
  v_pw    text := '__ADMIN_PASSWORD__';
  v_uid   uuid;
  v_hid   uuid;
  v_today date;
  v_cur   date;          -- awal periode berjalan
  v_first date;          -- awal periode paling lama (3 bulan lalu)
  v_ps    date;
  v_m     int;
  v_seed  int;
  v_id    uuid;
  v_pid   uuid;
  v_par   uuid;
  r       record;
begin
  if v_pw = '__ADMIN' || 'PASSWORD__' or length(v_pw) < 8 then
    raise exception 'Password admin belum diisi (jalankan lewat run-demo-admin.mjs)';
  end if;

  -- ---------- 1. Akun login ----------
  select id into v_uid from auth.users where email = v_email;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
      extensions.crypt(v_pw, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{"full_name":"Admin"}', now(), now(), '', '', '', '');
    insert into auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (v_uid, v_uid::text, 'email',
      jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true), now(), now(), now());
  else
    update auth.users set encrypted_password = extensions.crypt(v_pw, extensions.gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now()
    where id = v_uid;
    delete from public.households where id in (select household_id from public.household_members where user_id = v_uid);
  end if;
  update public.profiles set full_name = 'Admin' where id = v_uid;

  -- Bertindak sebagai admin agar RPC (cek keanggotaan via auth.uid()) berjalan seperti dari aplikasi.
  perform set_config('request.jwt.claims', json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);

  -- ---------- 2. Household & periode ----------
  v_hid := public.create_household('Keluarga Admin', 'Admin');
  v_today := public.household_today(v_hid);
  v_cur := (select period_start from public.period_bounds(1::smallint, v_today));
  v_first := (v_cur - interval '3 months')::date;

  for v_m in reverse 3..1 loop
    v_ps := (v_cur - make_interval(months => v_m))::date;
    insert into public.budget_periods (household_id, name, start_date, end_date, status)
    values (v_hid, to_char(v_ps, 'YYYY-MM'), v_ps, (v_ps + interval '1 month')::date - 1, 'active');
  end loop;
  perform public.ensure_current_period(v_hid);

  -- ---------- 3. Rekening ----------
  insert into public.accounts (household_id, owner_user_id, name, account_type, institution, opening_balance, opening_balance_date, include_in_net_worth, color, sort_order, is_active) values
    (v_hid, v_uid, 'BCA Suami',    'bank',        'BCA',       6000000,  v_first, true,  null,     1, true),
    (v_hid, null,  'BCA Istri',    'bank',        'BCA',       3500000,  v_first, true,  'rose',   2, true),
    (v_hid, null,  'Mandiri',      'bank',        'Mandiri',   2000000,  v_first, true,  'sky',    3, true),
    (v_hid, null,  'Jago',         'bank',        'Bank Jago', 1500000,  v_first, true,  'amber',  4, true),
    (v_hid, null,  'GoPay',        'e_wallet',    'GoPay',     300000,   v_first, true,  'teal',   5, true),
    (v_hid, null,  'Cash',         'cash',        null,        750000,   v_first, true,  'lime',   6, true),
    (v_hid, null,  'Kartu Kredit', 'credit_card', 'BNI',       0,        v_first, true,  'peach',  7, true),
    (v_hid, null,  'Bibit',        'investment',  'Bibit',     10000000, v_first, true,  'lavender', 8, true),
    (v_hid, null,  'BRI Lama',     'bank',        'BRI',       0,        v_first, false, null,     9, false);

  -- ---------- 4. Kategori kustom (warna & ikon), satu diarsipkan ----------
  update public.categories set color = 'periwinkle', icon = 'landmark' where household_id = v_hid and name = 'Cicilan';
  update public.categories set icon = 'shield' where household_id = v_hid and name = 'Dana Darurat';
  insert into public.categories (household_id, kind, name, is_essential, color, icon)
  values (v_hid, 'expense', 'Pendidikan', true, 'lime', 'education') returning id into v_par;
  insert into public.categories (household_id, kind, name, parent_id, icon) values
    (v_hid, 'expense', 'SPP Anak', v_par, 'education'), (v_hid, 'expense', 'Buku & alat tulis', v_par, 'book');
  insert into public.categories (household_id, kind, name, color, icon, is_archived)
  values (v_hid, 'expense', 'Hewan Peliharaan', 'amber', 'paw', true);

  -- ---------- 5. Aturan alokasi ----------
  insert into public.allocation_rules (household_id, category_id, method, value, priority, effective_from)
  select v_hid, pg_temp.cat(v_hid, x.name), x.method::public.allocation_method, x.value, x.prio, v_first
  from (values
    ('Kontrakan / Cicilan Rumah', 'fixed', 3150000, 10), ('Cicilan', 'fixed', 1500000, 20),
    ('Orang Tua', 'fixed', 1000000, 30), ('Pendidikan', 'fixed', 900000, 40),
    ('Makanan', 'percentage', 18, 50), ('Kebutuhan Rumah', 'percentage', 6, 60),
    ('Transportasi', 'percentage', 5, 60), ('Kebutuhan WC', 'percentage', 2, 70),
    ('Kesehatan', 'percentage', 4, 70), ('Hiburan & Lifestyle', 'percentage', 4, 80),
    ('Tabungan', 'remainder', 2, 90), ('Dana Darurat', 'remainder', 1, 90), ('Dana Fleksibel', 'remainder', 1, 95)
  ) as x(name, method, value, prio);

  -- ---------- 6. Transaksi per bulan (3 bulan lalu → bulan ini) ----------
  for v_m in reverse 3..0 loop
    v_ps := (v_cur - make_interval(months => v_m))::date;
    v_seed := v_m * 13 + 3;

    -- Pemasukan
    perform pg_temp.tx(v_hid, 'income', 12500000, v_ps, 'BCA Suami', 'Gaji', 'Gaji suami');
    perform pg_temp.tx(v_hid, 'income', 8000000, v_ps, 'BCA Istri', 'Gaji', 'Gaji istri');
    if v_m in (3, 1, 0) then
      perform pg_temp.tx(v_hid, 'income', pg_temp.vary(2250000, v_seed), v_ps + 14, 'Jago', 'Freelance', 'Proyek desain freelance');
    end if;
    if v_m = 1 then
      perform pg_temp.tx(v_hid, 'income', 5000000, v_ps + 19, 'BCA Suami', 'Bonus', 'Bonus akhir tahun');
      perform pg_temp.tx(v_hid, 'income', 1200000, v_ps + 22, 'GoPay', 'Pemasukan Lain', 'Jual barang bekas');
    end if;

    -- Transfer antar rekening
    perform pg_temp.tx(v_hid, 'transfer', 1000000, v_ps + 2, 'BCA Suami', null, 'Tarik tunai', 'Cash');
    perform pg_temp.tx(v_hid, 'transfer', 800000, v_ps + 2, 'BCA Istri', null, 'Top up GoPay', 'GoPay');
    perform pg_temp.tx(v_hid, 'transfer', 1500000, v_ps + 1, 'BCA Suami', null, 'Isi saldo Mandiri untuk tagihan', 'Mandiri');
    perform pg_temp.tx(v_hid, 'transfer', 1000000, v_ps + 27, 'BCA Suami', null, 'Investasi reksa dana', 'Bibit');

    -- Tempat tinggal & tagihan rumah
    perform pg_temp.tx(v_hid, 'expense', 3000000, v_ps + 1, 'BCA Suami', 'Sewa', 'Bayar kontrakan');
    perform pg_temp.tx(v_hid, 'expense', 150000, v_ps + 1, 'Cash', 'Iuran lingkungan', 'Iuran RT & keamanan');
    perform pg_temp.tx(v_hid, 'expense', 350000, v_ps + 2, 'Mandiri', 'Wi-Fi', 'Bayar IndiHome');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(450000, v_seed + 1), v_ps + 4, 'Mandiri', 'Listrik', 'Token listrik');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(120000, v_seed + 2), v_ps + 5, 'Mandiri', 'Air', 'Tagihan PDAM');
    perform pg_temp.tx(v_hid, 'expense', 230000, v_ps + 7, 'Cash', 'Gas', 'Isi ulang gas 12 kg');

    -- Makanan
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(1450000, v_seed + 3), v_ps + 3, 'BCA Istri', 'Belanja bulanan', 'Belanja bulanan supermarket');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(210000, v_seed + 4), v_ps + 9, 'Cash', 'Sayur dan bahan makanan', 'Pasar pagi');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(240000, v_seed + 5), v_ps + 16, 'GoPay', 'Sayur dan bahan makanan', 'Belanja sayur online');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(190000, v_seed + 6), v_ps + 23, 'Cash', 'Sayur dan bahan makanan', 'Pasar pagi');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(95000, v_seed + 7), v_ps + 6, 'GoPay', 'Makan di luar', 'Makan siang kantor');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(235000, v_seed + 8), v_ps + 12, 'Kartu Kredit', 'Makan di luar', 'Makan malam keluarga');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(68000, v_seed + 9), v_ps + 20, 'GoPay', 'Makan di luar', 'Kopi & roti');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(310000, v_seed + 10), v_ps + 26, 'Kartu Kredit', 'Makan di luar', 'Traktir ulang tahun');

    -- Kebutuhan WC
    perform pg_temp.tx(v_hid, 'expense', 62000, v_ps + 3, 'BCA Istri', 'Sabun mandi', 'Sabun mandi isi ulang');
    perform pg_temp.tx(v_hid, 'expense', 78000, v_ps + 3, 'BCA Istri', 'Sampo', 'Sampo keluarga');
    perform pg_temp.tx(v_hid, 'expense', 36000, v_ps + 3, 'BCA Istri', 'Pasta gigi', 'Pasta gigi 2 pcs');
    perform pg_temp.tx(v_hid, 'expense', 48000, v_ps + 3, 'BCA Istri', 'Tisu', 'Tisu gulung');

    -- Transportasi
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(150000, v_seed + 11), v_ps + 2, 'GoPay', 'BBM', 'Isi Pertalite');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(150000, v_seed + 12), v_ps + 9, 'Cash', 'BBM', 'Isi Pertalite');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(150000, v_seed + 13), v_ps + 16, 'GoPay', 'BBM', 'Isi Pertalite');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(150000, v_seed + 14), v_ps + 23, 'Cash', 'BBM', 'Isi Pertalite');
    perform pg_temp.tx(v_hid, 'expense', 50000, v_ps + 8, 'Cash', 'Parkir', 'Parkir bulanan kantor');
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(120000, v_seed + 15), v_ps + 11, 'Kartu Kredit', 'Tol', 'E-toll mudik akhir pekan');
    perform pg_temp.tx(v_hid, 'expense', 84000, v_ps + 18, 'GoPay', 'Transportasi umum', 'KRL & ojek online');

    -- Keluarga, cicilan, pendidikan
    perform pg_temp.tx(v_hid, 'expense', 500000, v_ps + 4, 'BCA Suami', 'Orang tua pihak suami', 'Kiriman untuk Bapak & Ibu');
    perform pg_temp.tx(v_hid, 'expense', 500000, v_ps + 4, 'BCA Istri', 'Orang tua pihak istri', 'Kiriman untuk Mama & Papa');
    perform pg_temp.tx(v_hid, 'expense', 1500000, v_ps + 19, 'BCA Suami', 'Cicilan', 'Cicilan motor');
    perform pg_temp.tx(v_hid, 'expense', 120000, v_ps + 19, 'BCA Suami', 'Bunga Pinjaman', 'Bunga kartu kredit');
    perform pg_temp.tx(v_hid, 'expense', 750000, v_ps + 5, 'BCA Istri', 'SPP Anak', 'SPP sekolah');
    if v_m in (3, 1) then
      perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(185000, v_seed + 16), v_ps + 13, 'Kartu Kredit', 'Buku & alat tulis', 'Buku pelajaran');
    end if;

    -- Kesehatan & gaya hidup
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(95000, v_seed + 17), v_ps + 13, 'Cash', 'Obat', 'Apotek: vitamin & obat flu');
    perform pg_temp.tx(v_hid, 'expense', 400000, v_ps + 24, 'BCA Suami', 'Asuransi', 'Premi asuransi kesehatan');
    if v_m = 2 then
      perform pg_temp.tx(v_hid, 'expense', 350000, v_ps + 15, 'BCA Istri', 'Dokter', 'Konsultasi dokter anak');
    end if;
    perform pg_temp.tx(v_hid, 'expense', 186000, v_ps + 10, 'Kartu Kredit', 'Langganan', 'Netflix + Spotify');
    if v_m in (2, 0) then
      perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(450000, v_seed + 18), v_ps + 21, 'Kartu Kredit', 'Rekreasi', 'Jalan-jalan akhir pekan');
    end if;
    perform pg_temp.tx(v_hid, 'expense', pg_temp.vary(175000, v_seed + 19), v_ps + 17, 'GoPay', 'Dana Fleksibel', 'Kebutuhan tak terduga');

    -- Bayar tagihan kartu kredit (transfer, bukan pengeluaran)
    perform pg_temp.tx(v_hid, 'transfer', 900000, v_ps + 25, 'Mandiri', null, 'Bayar tagihan kartu kredit', 'Kartu Kredit');
  end loop;

  -- Refund (bulan lalu) dan pembatalan (void) dengan alasan
  v_ps := (v_cur - interval '1 month')::date;
  perform pg_temp.tx(v_hid, 'refund', 85000, v_ps + 8, 'BCA Istri', 'Belanja bulanan', 'Refund barang rusak');
  v_id := pg_temp.tx(v_hid, 'expense', 350000, v_ps + 3, 'Mandiri', 'Wi-Fi', 'Bayar IndiHome (dobel)');
  perform public.void_transaction(v_id, 'Tercatat dua kali');
  v_id := pg_temp.tx(v_hid, 'expense', 1250000, least(v_cur + 1, v_today), 'BCA Suami', 'Belanja bulanan', 'Belanja (salah nominal)');
  if v_id is not null then perform public.void_transaction(v_id, 'Salah input nominal, dicatat ulang'); end if;

  -- Rekonsiliasi kas: saldo fisik lebih kecil 23.500 dari catatan
  perform public.post_balance_adjustment(pg_temp.acc(v_hid, 'Cash'),
    public._account_balance(pg_temp.acc(v_hid, 'Cash'), v_today) - 23500, v_today, 'Selisih uang kembalian');

  -- ---------- 7. Alokasi semua periode, lalu tutup dua periode tertua ----------
  for r in select id, start_date from public.budget_periods where household_id = v_hid order by start_date loop
    perform public.allocate_budget_period(r.id, 'recalculate');
  end loop;
  for r in select id from public.budget_periods where household_id = v_hid order by start_date limit 2 loop
    perform public.close_budget_period(r.id);
  end loop;

  raise notice 'Akun demo siap: % (household %)', v_email, v_hid;
end $seed$;
