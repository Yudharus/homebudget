\set ON_ERROR_STOP 1
\pset footer off
-- ---------- helper assert ----------
create schema if not exists t;
create or replace function t.eq(label text, actual anyelement, expected anyelement) returns text
language plpgsql as $$ begin
  if actual is distinct from expected then raise exception 'FAIL %: got %, expected %', label, actual, expected; end if;
  return 'ok  ' || label;
end $$;
create or replace function t.expect_error(label text, sql text, pattern text) returns text
language plpgsql as $$ begin
  begin execute sql; exception when others then
    if sqlerrm ilike '%' || pattern || '%' then return 'ok  ' || label || ' -> ' || sqlerrm; end if;
    raise exception 'FAIL % : wrong error: %', label, sqlerrm;
  end;
  raise exception 'FAIL %: expected error containing "%"', label, pattern;
end $$;
grant usage on schema t to authenticated;
grant execute on all functions in schema t to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'budi@example.com', '{"full_name":"Budi"}'),
 ('22222222-2222-2222-2222-222222222222', 'sari@example.com', '{"full_name":"Sari"}'),
 ('33333333-3333-3333-3333-333333333333', 'luar@example.com', '{"full_name":"Orang Luar"}');
select t.eq('profiles auto-created', (select count(*) from public.profiles), 3::bigint);

-- ================= U1: household (tanpa undangan) =================
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","email":"budi@example.com","aal":"aal1"}', false) \g /dev/null
select public.create_household('Keluarga Budi & Sari', 'Budi') as hid \gset
select t.eq('seeded categories', (select count(*) from public.categories where household_id = :'hid'), 42::bigint);
select t.eq('creator is the only member', (select count(*) from public.household_members where household_id = :'hid'), 1::bigint);
select t.eq('invitation feature removed', (select count(*) from pg_proc where proname in ('invite_member', 'accept_invitation')), 0::bigint);
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","email":"sari@example.com","aal":"aal1"}', false) \g /dev/null
select t.eq('other user cannot see household', (select count(*) from public.households), 0::bigint);

-- ================= accounts & period =================
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","email":"budi@example.com","aal":"aal1"}', false) \g /dev/null
insert into public.accounts (household_id, name, account_type, institution, opening_balance, opening_balance_date, owner_user_id) values
 (:'hid', 'BCA Suami', 'bank', 'BCA', 5000000, '2026-11-01', '11111111-1111-1111-1111-111111111111'),
 (:'hid', 'BCA Istri', 'bank', 'BCA', 4000000, '2026-11-01', null),
 (:'hid', 'Mandiri',   'bank', 'Mandiri', 2500000, '2026-11-01', null),
 (:'hid', 'Cash',      'cash', null, 1000000, '2026-11-01', null);
select id as bca_suami from public.accounts where name = 'BCA Suami' \gset
select id as bca_istri from public.accounts where name = 'BCA Istri' \gset
select id as mandiri  from public.accounts where name = 'Mandiri' \gset
select id as cash     from public.accounts where name = 'Cash' \gset

insert into public.budget_periods (household_id, name, start_date, end_date, status)
values (:'hid', '2026-11', '2026-11-01', '2026-11-30', 'active') returning id as p_nov \gset
reset role;
select t.eq('ensure_budget_periods creates Dec period', public.ensure_budget_periods(), 1);
select t.eq('ensure is idempotent', public.ensure_budget_periods(), 0);
set role authenticated;
select id as p_dec from public.budget_periods where household_id = :'hid' and name = '2026-12' \gset
select t.expect_error('overlapping periods rejected',
  format($q$insert into public.budget_periods (household_id, name, start_date, end_date) values (%L, 'x', '2026-12-10', '2027-01-09')$q$, :'hid'), 'conflicting key');

-- category ids
select id as c_gaji   from public.categories where household_id = :'hid' and name = 'Gaji' \gset
select id as c_bonus  from public.categories where household_id = :'hid' and name = 'Bonus' \gset
select id as c_kontr  from public.categories where household_id = :'hid' and name = 'Kontrakan / Cicilan Rumah' \gset
select id as c_makan  from public.categories where household_id = :'hid' and name = 'Makanan' \gset
select id as c_wc     from public.categories where household_id = :'hid' and name = 'Kebutuhan WC' \gset
select id as c_sabun  from public.categories where household_id = :'hid' and name = 'Sabun mandi' \gset
select id as c_rumah  from public.categories where household_id = :'hid' and name = 'Kebutuhan Rumah' \gset
select id as c_wifi   from public.categories where household_id = :'hid' and name = 'Wi-Fi' \gset
select id as c_listrik from public.categories where household_id = :'hid' and name = 'Listrik' \gset
select id as c_trans  from public.categories where household_id = :'hid' and name = 'Transportasi' \gset
select id as c_ortu   from public.categories where household_id = :'hid' and name = 'Orang Tua' \gset
select id as c_cicil  from public.categories where household_id = :'hid' and name = 'Cicilan' \gset
select id as c_flex   from public.categories where household_id = :'hid' and name = 'Dana Fleksibel' \gset
select id as c_tab    from public.categories where household_id = :'hid' and name = 'Tabungan' \gset
select id as c_dd     from public.categories where household_id = :'hid' and name = 'Dana Darurat' \gset
select id as c_hibur  from public.categories where household_id = :'hid' and name = 'Hiburan & Lifestyle' \gset

select t.expect_error('3-level category rejected',
  format($q$insert into public.categories (household_id, kind, name, parent_id) values (%L, 'expense', 'Sabun cair', %L)$q$, :'hid', :'c_sabun'), 'satu tingkat');

-- ================= allocation rules (contoh dari chat) =================
insert into public.allocation_rules (household_id, category_id, method, value, priority, effective_from) values
 (:'hid', :'c_kontr', 'fixed',      2000000, 1, '2026-01-01'),
 (:'hid', :'c_rumah', 'fixed',      1000000, 1, '2026-01-01'),
 (:'hid', :'c_makan', 'percentage', 20,      2, '2026-01-01'),
 (:'hid', :'c_wc',    'fixed',      300000,  2, '2026-01-01'),
 (:'hid', :'c_trans', 'fixed',      700000,  2, '2026-01-01'),
 (:'hid', :'c_ortu',  'fixed',      1000000, 3, '2026-01-01'),
 (:'hid', :'c_tab',   'percentage', 24,      4, '2026-01-01'),
 (:'hid', :'c_flex',  'remainder',  1,       5, '2026-01-01');
select t.expect_error('percentage cap 100', format($q$insert into public.allocation_rules (household_id, category_id, method, value, effective_from) values (%L, %L, 'percentage', 60, '2026-01-01')$q$, :'hid', :'c_hibur'), 'maksimal 100');
select t.expect_error('rule on subcategory rejected', format($q$insert into public.allocation_rules (household_id, category_id, method, value, effective_from) values (%L, %L, 'fixed', 1, '2026-01-01')$q$, :'hid', :'c_wifi'), 'kategori induk');

-- ================= transactions =================
select public.post_transaction(:'hid', 'income', 12500000, '2026-12-01', :'bca_suami', :'c_gaji', null, 'Gaji Desember') as tx_gaji \gset
select t.expect_error('income with expense category rejected', format($q$select public.post_transaction(%L, 'income', 1, '2026-12-01', %L, %L)$q$, :'hid', :'bca_suami', :'c_makan'), 'tidak cocok');
select t.expect_error('txn before opening balance date rejected', format($q$select public.post_transaction(%L, 'expense', 1, '2026-10-01', %L, %L)$q$, :'hid', :'bca_suami', :'c_makan'), 'saldo awal');

\echo '--- alokasi Rp12.500.000 (harus sama dengan tabel di chat) ---'
select category_name, planned_amount, is_funded from public.allocate_budget_period(:'p_dec');
select t.eq('allocation total = income', (select total_planned from public.v_period_summary where budget_period_id = :'p_dec'), 12500000::numeric);
select t.eq('flex remainder', (select planned_amount from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_flex'), 2000000.00::numeric);
select t.eq('makan 20%', (select planned_amount from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_makan'), 2500000.00::numeric);

select public.post_transaction(:'hid', 'expense', 350000, '2026-12-03', :'mandiri', :'c_wifi', null, 'Bayar Wi-Fi') as tx_wifi \gset
select public.post_transaction(:'hid', 'expense', 50000, '2026-12-04', :'bca_suami', :'c_sabun', null, 'Belanja sabun') as tx_sabun \gset
select public.post_transaction(:'hid', 'expense', 250000, '2026-12-05', :'mandiri', :'c_listrik', null, 'Token PLN') as tx_pln \gset
select public.post_transaction(:'hid', 'transfer', 1000000, '2026-12-05', :'bca_suami', null, :'cash', 'Tarik tunai') as tx_tf \gset
select public.post_transaction(:'hid', 'refund', 20000, '2026-12-06', :'bca_suami', :'c_sabun', null, 'Refund sabun', null, null, :'tx_sabun') as tx_refund \gset

\echo '--- saldo rekening ---'
select name, current_balance from public.v_account_balances where household_id = :'hid' order by name;
select t.eq('BCA Suami balance', (select current_balance from public.v_account_balances where account_id = :'bca_suami'), 16470000.00::numeric);
select t.eq('Mandiri balance', (select current_balance from public.v_account_balances where account_id = :'mandiri'), 1900000.00::numeric);
select t.eq('transfer keeps total (12.5M opening + 12.5M income - 630k net spend)',
  (select sum(current_balance) from public.v_account_balances where household_id = :'hid'), 24370000.00::numeric);

\echo '--- anggaran vs realisasi ---'
select category_name, planned_amount, actual_amount, remaining_amount, status from public.v_budget_vs_actual where budget_period_id = :'p_dec' order by category_name;
select t.eq('Kebutuhan Rumah rolls up Wi-Fi + Listrik', (select actual_amount from public.v_budget_vs_actual where budget_period_id = :'p_dec' and category_id = :'c_rumah'), 600000.00::numeric);
select t.eq('WC net of refund', (select actual_amount from public.v_budget_vs_actual where budget_period_id = :'p_dec' and category_id = :'c_wc'), 30000.00::numeric);

-- incremental allocation for a bonus
select public.post_transaction(:'hid', 'income', 1000000, '2026-12-10', :'bca_istri', :'c_bonus') as tx_bonus \gset
select count(*) from public.allocate_budget_period(:'p_dec', 'incremental') \g /dev/null
select t.eq('incremental makan +20%', (select planned_amount from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_makan'), 2700000.00::numeric);
select t.eq('incremental flex gets rest of bonus', (select planned_amount from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_flex'), 2560000.00::numeric);
select t.eq('fixed untouched', (select planned_amount from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_kontr'), 2000000.00::numeric);
select t.eq('still balanced', (select unallocated from public.v_period_summary where budget_period_id = :'p_dec'), 0::numeric);

-- over-budget visibility: manual allocation that exceeds income
insert into public.budget_allocations (household_id, budget_period_id, category_id, planned_amount, source)
values (:'hid', :'p_dec', :'c_hibur', 3000000, 'manual');
select count(*) from public.allocate_budget_period(:'p_dec', 'recalculate') \g /dev/null
select t.eq('shortfall shown, not silently reduced', (select unallocated from public.v_period_summary where budget_period_id = :'p_dec'), -440000::numeric);
select t.eq('lowest-priority category flagged unfunded', (select is_funded from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_tab'), false);
delete from public.budget_allocations where budget_period_id = :'p_dec' and category_id = :'c_hibur';
select count(*) from public.allocate_budget_period(:'p_dec') \g /dev/null

-- void
select public.void_transaction(:'tx_pln', 'Salah input nominal');
select t.eq('void removes from balance', (select current_balance from public.v_account_balances where account_id = :'mandiri'), 2150000.00::numeric);
select public.post_transaction(:'hid', 'expense', 275000, '2026-12-05', :'mandiri', :'c_listrik', null, 'Token PLN (koreksi)') as tx_pln2 \gset
select t.expect_error('no direct insert into transactions', format($q$insert into public.transactions (household_id, type, amount, transaction_date, created_by) values (%L, 'income', 1, '2026-12-01', '11111111-1111-1111-1111-111111111111')$q$, :'hid'), 'row-level security');

-- ================= goals =================
insert into public.savings_goals (household_id, name, goal_type, target_amount, linked_account_id, category_id, monthly_contribution_plan)
values (:'hid', 'Dana Darurat', 'emergency_fund', 41700000, :'bca_istri', :'c_tab', 3000000) returning id as g_dd \gset
select public.contribute_to_goal(:'g_dd', 3000000, '2026-12-11', :'bca_suami', 'Setoran Desember') is not null as contributed;
select public.contribute_to_goal(:'g_dd', 17000000, '2026-11-15', null, 'Saldo awal dana darurat (virtual)') is not null as contributed;
select t.eq('goal progress', (select collected_amount from public.v_goal_progress where goal_id = :'g_dd'), 20000000.00::numeric);
select t.eq('savings counted once in budget', (select actual_amount from public.v_budget_vs_actual where budget_period_id = :'p_dec' and category_id = :'c_tab'), 3000000.00::numeric);
select t.eq('savings not counted as spending', (select total_spent from public.v_period_summary where budget_period_id = :'p_dec'), 655000.00::numeric);
select t.eq('contribution moved money between own accounts', (select current_balance from public.v_account_balances where account_id = :'bca_istri'), 8000000.00::numeric);

-- ================= loans =================
insert into public.loans (household_id, name, direction, kind, counterparty, principal_amount, interest_method, annual_interest_rate, tenor_months, start_date, first_due_date, default_account_id, installment_category_id)
values (:'hid', 'Kredit kendaraan', 'borrowed', 'vehicle', 'Leasing ABC', 45000000, 'annuity', 8, 24, '2026-11-25', '2026-12-25', :'bca_suami', :'c_cicil') returning id as l_car \gset
select t.eq('annuity schedule rows', public.generate_loan_schedule(:'l_car'), 24);
select t.eq('principal sums to loan', (select sum(principal_due) from public.loan_installments where loan_id = :'l_car'), 45000000.00::numeric);
select installment_no, due_date, principal_due, interest_due, principal_due + interest_due as total from public.loan_installments where loan_id = :'l_car' and installment_no in (1, 2, 24) order by 1;
select principal_due as p1, interest_due as i1 from public.loan_installments where loan_id = :'l_car' and installment_no = 1 \gset
select public.record_loan_payment(:'l_car', :'bca_suami', '2026-12-12', :p1, :i1) is not null as paid;
select t.eq('outstanding after 1st payment', (select outstanding_principal from public.v_loan_summary where loan_id = :'l_car'), 45000000 - :p1::numeric);
select t.eq('installment 1 paid', (select status from public.v_loan_installment_status where loan_id = :'l_car' and installment_no = 1), 'paid');
select t.eq('installment counted in Cicilan budget', (select coalesce(sum(spent),0) from public.v_category_spend where budget_period_id = :'p_dec' and category_id = :'c_cicil'), (:p1 + :i1)::numeric);
select t.expect_error('overpay principal rejected', format('select public.record_loan_payment(%L, %L, %L, 99999999, 0)', :'l_car', :'bca_suami', '2026-12-12'), 'melebihi sisa pokok');

insert into public.loans (household_id, name, direction, kind, counterparty, principal_amount, interest_method, tenor_months, start_date, first_due_date)
values (:'hid', 'Pinjaman ke adik', 'lent', 'family', 'Adik', 2000000, 'none', 2, '2026-12-01', '2027-01-01') returning id as l_lent \gset
select public.generate_loan_schedule(:'l_lent') \g /dev/null
select public.record_loan_disbursement(:'l_lent', :'bca_suami', '2026-12-01') is not null as disbursed;
select t.expect_error('double disbursement rejected', format('select public.record_loan_disbursement(%L, %L, %L)', :'l_lent', :'bca_suami', '2026-12-01'), 'sudah tercatat');
select public.record_loan_payment(:'l_lent', :'cash', '2026-12-13', 1000000) as tx_lent1 \gset
select public.record_loan_payment(:'l_lent', :'cash', '2026-12-14', 1000000) as tx_lent2 \gset
select t.eq('lent loan paid off', (select status::text from public.loans where id = :'l_lent'), 'paid_off');
select public.void_transaction(:'tx_lent2', 'Uang belum diterima');
select t.eq('void reopens loan', (select status::text from public.loans where id = :'l_lent'), 'active');
select t.eq('loan flows are not income/expense', (select total_income from public.v_period_summary where budget_period_id = :'p_dec'), 13500000::numeric);

-- ================= bills & subscriptions =================
insert into public.recurring_bills (household_id, name, kind, provider, category_id, default_account_id, amount, anchor_date) values
 (:'hid', 'Wi-Fi IndiHome', 'bill', 'IndiHome', :'c_wifi', :'mandiri', 350000, '2026-12-20'),
 (:'hid', 'Netflix', 'subscription', 'Netflix', :'c_hibur', :'bca_istri', 65000, '2026-12-16'),
 (:'hid', 'iCloud 200GB', 'subscription', 'Apple', :'c_hibur', :'bca_istri', 450000, '2026-12-28');
update public.recurring_bills set frequency = 'yearly' where name = 'iCloud 200GB';
reset role;
select public.generate_bill_occurrences(60) as occurrences_created;
select t.eq('generation idempotent', public.generate_bill_occurrences(60), 0);
select t.eq('Netflix H-1 reminder for the account', public.queue_due_reminders(), 1);
set role authenticated;
select title, body from public.notifications order by title limit 3;
select id as occ_netflix from public.bill_occurrences where due_date = '2026-12-16' \gset
select public.mark_bill_paid(:'occ_netflix', null, null, '2026-12-15') is not null as bill_paid;
select t.expect_error('cannot pay twice', format('select public.mark_bill_paid(%L)', :'occ_netflix'), 'sudah berstatus');
select name, monthly_equivalent, yearly_equivalent, next_renewal from public.v_subscription_costs order by name;
select t.eq('iCloud yearly → monthly', (select monthly_equivalent from public.v_subscription_costs where name = 'iCloud 200GB'), 37500::numeric);
select source, name, due_date, amount, is_overdue from public.v_upcoming_obligations order by due_date limit 5;

-- ================= import mutasi =================
insert into public.categorization_rules (household_id, pattern, category_id) values (:'hid', 'pln', :'c_listrik');
insert into public.statement_imports (household_id, account_id, original_filename, file_type, file_sha256, column_mapping, statement_start, statement_end, statement_closing_balance, created_by)
values (:'hid', :'bca_suami', 'mutasi-bca-des.csv', 'csv', repeat('a', 64), '{"date":"Tanggal","description":"Keterangan","debit":"Debet","credit":"Kredit"}', '2026-12-01', '2026-12-16', 0, '11111111-1111-1111-1111-111111111111')
returning id as imp1 \gset
insert into public.statement_import_rows (household_id, statement_import_id, row_number, transaction_date, description, debit_amount, credit_amount) values
 (:'hid', :'imp1', 1, '2026-12-02', 'PEMBAYARAN PLN  PRABAYAR', 100000, 0),
 (:'hid', :'imp1', 2, '2026-12-05', 'BELANJA SABUN', 50000, 0),
 (:'hid', :'imp1', 3, '2026-12-08', 'KOPI KENANGAN', 25000, 0),
 (:'hid', :'imp1', 4, '2026-12-08', 'KOPI KENANGAN', 25000, 0),
 (:'hid', :'imp1', 5, '2026-12-09', 'TRSF DARI MANDIRI', 0, 500000);
update public.statement_import_rows set row_kind = 'transfer', transfer_account_id = :'mandiri' where statement_import_id = :'imp1' and row_number = 5;
\echo '--- prepare import #1 ---'
select public.prepare_statement_import(:'imp1');
select row_number, duplicate_status, selected, (select name from public.categories where id = selected_category_id) as kategori from public.statement_import_rows where statement_import_id = :'imp1' order by 1;
select t.eq('PLN auto-categorized', (select selected_category_id from public.statement_import_rows where statement_import_id = :'imp1' and row_number = 1), :'c_listrik'::uuid);
select t.eq('similar to existing → possible duplicate', (select duplicate_status from public.statement_import_rows where statement_import_id = :'imp1' and row_number = 2), 'possible_duplicate');
select t.eq('identical rows in one file both new', (select count(*) from public.statement_import_rows where statement_import_id = :'imp1' and row_number in (3,4) and duplicate_status = 'new'), 2::bigint);
update public.statement_import_rows set selected_category_id = :'c_makan' where statement_import_id = :'imp1' and row_number in (3, 4);
select public.commit_statement_import(:'imp1');
select t.eq('import counts', (select imported_rows || '/' || skipped_rows || '/' || failed_rows from public.statement_imports where id = :'imp1'), '4/1/0');
select t.eq('import transfer moved Mandiri→BCA', (select current_balance from public.v_account_balances where account_id = :'mandiri'), 1375000.00::numeric);

insert into public.statement_imports (household_id, account_id, original_filename, file_type, file_sha256, column_mapping, created_by)
values (:'hid', :'bca_suami', 'mutasi-bca-des-ulang.csv', 'csv', repeat('b', 64), '{}', '11111111-1111-1111-1111-111111111111') returning id as imp2 \gset
insert into public.statement_import_rows (household_id, statement_import_id, row_number, transaction_date, description, debit_amount, credit_amount) values
 (:'hid', :'imp2', 1, '2026-12-08', 'KOPI  KENANGAN', 25000, 0),
 (:'hid', :'imp2', 2, '2026-12-08', 'kopi kenangan', 25000, 0),
 (:'hid', :'imp2', 3, '2026-12-08', 'KOPI KENANGAN', 25000, 0),
 (:'hid', :'imp2', 4, '2026-12-16', 'GRAB FOOD', 80000, 0);
select public.prepare_statement_import(:'imp2');
select t.eq('overlapping file detected', (select count(*) from public.statement_import_rows where statement_import_id = :'imp2' and duplicate_status = 'already_imported'), 2::bigint);
update public.statement_import_rows set selected = true where statement_import_id = :'imp2';   -- paksa pilih semua
select public.commit_statement_import(:'imp2');
select t.eq('forced re-import blocked per row', (select failed_rows from public.statement_imports where id = :'imp2'), 2);
select t.eq('third identical row imported', (select imported_rows from public.statement_imports where id = :'imp2'), 2);

-- ================= document vault =================
select document_id as doc1, version_id as ver1, object_key from public.vault_begin_upload(:'hid', null, 'KTP Budi', 'ktp', null, 'ktp_budi.jpg') \gset
select public.vault_complete_upload(:'ver1', 'image/jpeg', 812345, repeat('c', 64), 'aXYxMjM=', 'd3JhcHBlZA==', 'kek-2026-01');
select t.expect_error('version cannot be completed twice', format($q$select public.vault_complete_upload(%L, 'image/png', 10, '', '', '', '')$q$, :'ver1'), 'sudah diproses');
select version_id as ver2 from public.vault_begin_upload(:'hid', :'doc1') \gset
select t.expect_error('mime allowlist', format($q$select public.vault_complete_upload(%L, 'text/html', 10, '', '', '', '')$q$, :'ver2'), 'tidak didukung');
select object_key from public.vault_authorize_download(:'ver1');
select t.eq('download is audited', (select count(*) from public.audit_logs where action = 'document.download'), 1::bigint);
update public.documents set expires_on = '2027-01-14' where id = :'doc1';
select t.eq('vault open without MFA', (select count(*) from public.documents), 1::bigint);
select t.eq('audit hides wrapped key', (select count(*) from public.audit_logs where new_data ? 'enc_wrapped_dek'), 0::bigint);

-- ================= assets / net worth / emergency / forecast =================
insert into public.assets (household_id, name, asset_type, purchase_price, purchase_date, linked_loan_id)
values (:'hid', 'Mobil', 'vehicle', 220000000, '2026-11-25', :'l_car') returning id as a_car \gset
insert into public.asset_valuations (household_id, asset_id, valued_on, value, source) values
 (:'hid', :'a_car', '2026-11-25', 220000000, 'purchase'),
 (:'hid', :'a_car', '2026-12-01', 200000000, 'manual');
\echo '--- net worth ---'
select jsonb_pretty(public.net_worth(:'hid') - 'breakdown') as net_worth;
select (public.net_worth(:'hid') -> 'breakdown') -> 'accounts_and_cash' as cash, (public.net_worth(:'hid') -> 'breakdown') -> 'receivables' as piutang;
select t.eq('net worth identity', (select (v->>'net_worth')::numeric = (v->>'total_assets')::numeric - (v->>'total_liabilities')::numeric from public.net_worth(:'hid') v), true);
select t.eq('vehicle at market estimate, not purchase price', (select ((public.net_worth(:'hid') -> 'breakdown' -> 'physical_assets' ->> 'vehicle'))::numeric), 200000000::numeric);

\echo '--- emergency fund (fallback: rencana periode aktif) ---'
select jsonb_pretty(public.emergency_fund_status(:'hid'));
\echo '--- cash flow forecast ---'
select jsonb_pretty(public.forecast_cash_flow(:'hid') - 'assumptions');

-- ================= tenant isolation =================
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","email":"luar@example.com","aal":"aal1"}', false) \g /dev/null
select public.create_household('Rumah Orang Luar') as hid3 \gset
select t.eq('outsider sees no foreign accounts', (select count(*) from public.accounts where household_id = :'hid'), 0::bigint);
select t.eq('outsider sees no foreign transactions', (select count(*) from public.transactions where household_id = :'hid'), 0::bigint);
select t.eq('outsider balance view empty', (select count(*) from public.v_account_balances where household_id = :'hid'), 0::bigint);
select t.expect_error('outsider cannot post', format($q$select public.post_transaction(%L, 'expense', 1, '2026-12-10', %L, %L)$q$, :'hid', :'bca_suami', :'c_makan'), 'Akses ditolak');
select t.expect_error('outsider cannot write rows in foreign household', format($q$insert into public.accounts (household_id, name, account_type) values (%L, 'x', 'cash')$q$, :'hid'), 'row-level security');
select t.expect_error('cross-household reference blocked by composite FK', format($q$insert into public.allocation_rules (household_id, category_id, method, value, effective_from) values (%L, %L, 'fixed', 1, '2026-01-01')$q$, :'hid3', :'c_hibur'), 'foreign key');
select t.expect_error('outsider cannot read vault', format('select * from public.vault_authorize_download(%L)', :'ver1'), 'Akses ditolak');
select t.expect_error('job functions not callable by users', 'select public.ensure_budget_periods()', 'permission denied');

-- ================= close period & health =================
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","email":"budi@example.com","aal":"aal1"}', false) \g /dev/null
\echo '--- financial health (close November) ---'
select jsonb_pretty(public.close_budget_period(:'p_nov'));
select t.expect_error('no posting into closed period', format($q$select public.post_transaction(%L, 'expense', 1000, '2026-11-20', %L, %L)$q$, :'hid', :'bca_suami', :'c_makan'), 'sudah ditutup');
select t.expect_error('closed period cannot reopen', format($q$update public.budget_periods set status = 'active' where id = %L$q$, :'p_nov'), 'tidak dapat dibuka');
select t.expect_error('goal contribution dated in closed period with transfer blocked', format($q$select public.contribute_to_goal(%L, 1000, '2026-11-20', %L)$q$, :'g_dd', :'bca_suami'), 'sudah ditutup');
\echo '--- financial health (Desember, berjalan) ---'
select jsonb_pretty(public.financial_health(:'p_dec'));

-- reconciliation
select public.post_balance_adjustment(:'cash', 1980000, '2026-12-15', 'Hitung uang fisik') is not null as adjusted;
select t.eq('cash reconciled', (select current_balance from public.v_account_balances where account_id = :'cash'), 1980000.00::numeric);

-- household delete cascades (any member)
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","email":"luar@example.com","aal":"aal1"}', false) \g /dev/null
insert into public.accounts (household_id, name, account_type, opening_balance_date) values (:'hid3', 'Dompet', 'cash', '2026-12-01') returning id as acc3 \gset
select public.post_transaction(:'hid3', 'income', 100, '2026-12-02', :'acc3') \g /dev/null
delete from public.households where id = :'hid3';
select t.eq('household deleted with data', (select count(*) from public.households where id = :'hid3'), 0::bigint);
reset role;
select t.eq('cascade removed ledger rows', (select count(*) from public.ledger_entries where household_id = :'hid3'), 0::bigint);
select t.eq('document expiry reminder (H-30) without leaking title', public.queue_due_reminders(), 1);
select t.eq('no role column left', (select count(*) from information_schema.columns where table_name = 'household_members' and column_name = 'role'), 0::bigint);
select title from public.notifications where kind = 'document_expiry' limit 1;
select public.snapshot_net_worth_all('2026-12-15') as snapshots;
select count(*) as audit_rows from public.audit_logs;
\echo 'ALL TESTS PASSED'
