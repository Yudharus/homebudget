-- =====================================================================
-- Kas Serumah — skema database awal
-- Target  : Supabase (PostgreSQL 15+)
-- Lokasi  : supabase/migrations/<timestamp>_init.sql
-- Catatan : semua uang memakai numeric(18,2); tanggal transaksi memakai
--           tipe date sesuai zona waktu household (default Asia/Jakarta).
-- =====================================================================

-- @section extensions
create extension if not exists btree_gist;  -- exclusion constraint periode anggaran
-- pg_cron dan pg_net diaktifkan lewat Dashboard Supabase (Database > Extensions)

-- @section enums
create type public.account_type      as enum ('bank', 'e_wallet', 'cash', 'credit_card', 'investment', 'other');
create type public.category_kind     as enum ('income', 'expense', 'savings');
create type public.period_status     as enum ('draft', 'active', 'closed');
create type public.allocation_method as enum ('percentage', 'fixed', 'remainder');
create type public.txn_type          as enum (
  'income', 'expense', 'transfer', 'refund',
  'savings_contribution', 'savings_withdrawal',
  'loan_received', 'loan_given', 'loan_repayment', 'loan_collection',
  'adjustment'
);
create type public.txn_source        as enum ('manual', 'import', 'bill', 'loan', 'goal', 'system');
create type public.goal_type         as enum ('emergency_fund', 'wedding', 'house_down_payment', 'vehicle', 'education', 'vacation', 'other');
create type public.loan_direction    as enum ('borrowed', 'lent');
create type public.loan_kind         as enum ('mortgage', 'vehicle', 'personal', 'credit_card', 'family', 'other');
create type public.interest_method   as enum ('none', 'flat', 'annuity', 'custom');
create type public.loan_status       as enum ('active', 'paid_off', 'archived');
create type public.bill_kind         as enum ('bill', 'subscription');
create type public.recurrence        as enum ('weekly', 'monthly', 'quarterly', 'yearly');
create type public.document_type     as enum ('ktp', 'kk', 'akta_kelahiran', 'sertifikat_rumah', 'ajb', 'stnk', 'bpkb', 'buku_nikah', 'polis_asuransi', 'pajak', 'lainnya');
create type public.asset_type        as enum ('vehicle', 'property', 'land', 'electronics', 'household_equipment', 'valuables', 'investment', 'other');

-- @section tenancy
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  locale      text not null default 'id',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.households (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null check (char_length(name) between 1 and 80),
  base_currency           char(3) not null default 'IDR',
  timezone                text not null default 'Asia/Jakarta',
  period_start_day        smallint not null default 1 check (period_start_day between 1 and 28),
  emergency_target_months smallint not null default 6 check (emergency_target_months in (6, 9, 12)),
  created_by              uuid not null references auth.users (id),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  display_name text,
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

-- @section helpers
-- Dipakai di semua RLS policy. SECURITY DEFINER agar tidak rekursif terhadap RLS household_members.
-- Tidak ada peran dan tidak ada undangan: satu household = satu akun login (pembuatnya).
-- household_members tetap dipakai sebagai penghubung user → household (dasar semua RLS).
create or replace function public.is_household_member(p_household_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = p_household_id
      and m.user_id = (select auth.uid())
  );
$$;

-- "Hari ini" menurut zona waktu household, bukan UTC server.
create or replace function public.household_today(p_household_id uuid)
returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce(h.timezone, 'Asia/Jakarta'))::date
  from public.households h where h.id = p_household_id;
$$;

-- Batas periode anggaran berdasarkan tanggal mulai (mis. tanggal gajian 25).
create or replace function public.period_bounds(p_start_day smallint, p_ref date,
  out period_start date, out period_end date)
language plpgsql immutable set search_path = '' as $$
declare
  v_month_start date := date_trunc('month', p_ref)::date;
begin
  period_start := v_month_start + (p_start_day - 1);
  if p_ref < period_start then
    period_start := (v_month_start - interval '1 month')::date + (p_start_day - 1);
  end if;
  period_end := (period_start + interval '1 month')::date - 1;
end $$;

create or replace function public.format_idr(p_amount numeric)
returns text language sql immutable set search_path = '' as $$
  select case when p_amount < 0 then '-' else '' end || 'Rp'
      || replace(to_char(abs(round(p_amount)), 'FM999,999,999,999,990'), ',', '.');
$$;

create or replace function public.tg_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- @section accounts
create table public.accounts (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  owner_user_id        uuid references auth.users (id) on delete set null,
  name                 text not null check (char_length(name) between 1 and 60),
  account_type         public.account_type not null,
  institution          text,                         -- BCA, Mandiri, BRI, Jago, Wise, GoPay, ...
  currency             char(3) not null default 'IDR',
  opening_balance      numeric(18,2) not null default 0,
  opening_balance_date date not null default current_date,
  include_in_net_worth boolean not null default true,
  color                text,
  icon                 text,
  sort_order           integer not null default 0,
  is_active            boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (household_id, id),
  unique (household_id, name)
);

-- @section categories
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  parent_id    uuid,
  kind         public.category_kind not null,
  name         text not null check (char_length(name) between 1 and 60),
  is_essential boolean not null default false,  -- kebutuhan wajib (Emergency Fund Planner); dibaca dari kategori induk
  icon         text,
  color        text,
  sort_order   integer not null default 0,
  is_archived  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, parent_id) references public.categories (household_id, id),
  check (parent_id is null or parent_id <> id)
);
create unique index categories_unique_name on public.categories
  (household_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create index categories_parent_idx on public.categories (household_id, parent_id);

-- @section budget
create table public.budget_periods (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references public.households (id) on delete cascade,
  name             text not null,
  start_date       date not null,
  end_date         date not null,
  status           public.period_status not null default 'draft',
  allocated_income numeric(18,2) not null default 0,  -- basis pemasukan saat alokasi terakhir dijalankan
  closed_at        timestamptz,
  closed_by        uuid references auth.users (id),
  created_at       timestamptz not null default now(),
  unique (household_id, id),
  check (end_date >= start_date),
  exclude using gist (household_id with =, daterange(start_date, end_date, '[]') with &&)
);

create table public.allocation_rules (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  category_id    uuid not null,
  method         public.allocation_method not null,
  value          numeric(18,4),           -- persen (0–100], nominal Rupiah, atau bobot sisa dana
  priority       smallint not null default 100,  -- angka kecil = didanai lebih dulu
  effective_from date not null,
  effective_to   date,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete cascade,
  check (   (method = 'percentage' and value > 0 and value <= 100)
         or (method = 'fixed'      and value >= 0)
         or (method = 'remainder'  and coalesce(value, 1) > 0)),
  check (effective_to is null or effective_to >= effective_from)
);
create unique index allocation_rules_one_open_rule on public.allocation_rules (category_id)
  where is_active and effective_to is null;

create table public.budget_allocations (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references public.households (id) on delete cascade,
  budget_period_id uuid not null,
  category_id      uuid not null,
  planned_amount   numeric(18,2) not null check (planned_amount >= 0),
  source           text not null default 'rule' check (source in ('rule', 'manual', 'carry_over')),
  rule_snapshot    jsonb,                    -- salinan aturan + basis pemasukan saat dihitung
  is_funded        boolean not null default true,  -- false = tidak tertutup pemasukan (over budget)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (budget_period_id, category_id),
  foreign key (household_id, budget_period_id) references public.budget_periods (household_id, id) on delete cascade,
  foreign key (household_id, category_id) references public.categories (household_id, id)
);

-- @section transactions
create table public.transactions (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  budget_period_id   uuid,
  type               public.txn_type not null,
  amount             numeric(18,2) not null check (amount > 0),  -- selalu positif; arah ada di ledger_entries
  transaction_date   date not null,
  category_id        uuid,
  description        text,
  note               text,
  paid_by            uuid references auth.users (id) on delete set null,
  source             public.txn_source not null default 'manual',
  refund_of_id       uuid,
  import_fingerprint text,
  is_void            boolean not null default false,
  void_reason        text,
  voided_at          timestamptz,
  voided_by          uuid references auth.users (id),
  created_by         uuid not null references auth.users (id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, budget_period_id) references public.budget_periods (household_id, id) on delete set null (budget_period_id),
  foreign key (household_id, category_id) references public.categories (household_id, id),
  foreign key (household_id, refund_of_id) references public.transactions (household_id, id)
);
create index transactions_household_date_idx on public.transactions (household_id, transaction_date desc);
create index transactions_period_category_idx on public.transactions (budget_period_id, category_id) where not is_void;
create unique index transactions_import_fingerprint_uq on public.transactions (household_id, import_fingerprint)
  where import_fingerprint is not null and not is_void;

-- Mutasi per rekening. Saldo = opening_balance + SUM(amount) dari transaksi yang tidak di-void.
create table public.ledger_entries (
  id             bigint generated always as identity primary key,
  household_id   uuid not null references public.households (id) on delete cascade,
  transaction_id uuid not null,
  account_id     uuid not null,
  amount         numeric(18,2) not null check (amount <> 0),  -- + uang masuk rekening, − uang keluar
  created_at     timestamptz not null default now(),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete cascade,
  foreign key (household_id, account_id) references public.accounts (household_id, id)
);
create index ledger_entries_account_idx on public.ledger_entries (account_id);
create index ledger_entries_transaction_idx on public.ledger_entries (transaction_id);

-- @section goals
create table public.savings_goals (
  id                        uuid primary key default gen_random_uuid(),
  household_id              uuid not null references public.households (id) on delete cascade,
  name                      text not null,
  goal_type                 public.goal_type not null default 'other',
  target_amount             numeric(18,2) not null check (target_amount > 0),
  target_date               date,
  monthly_contribution_plan numeric(18,2) check (monthly_contribution_plan >= 0),
  linked_account_id         uuid,   -- rekening tempat dana disimpan (opsional)
  category_id               uuid,   -- kategori 'savings' untuk realisasi anggaran
  status                    text not null default 'active' check (status in ('active', 'achieved', 'paused', 'archived')),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, linked_account_id) references public.accounts (household_id, id) on delete set null (linked_account_id),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete set null (category_id)
);
create unique index savings_goals_one_emergency_fund on public.savings_goals (household_id)
  where goal_type = 'emergency_fund' and status <> 'archived';

create table public.goal_contributions (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  goal_id           uuid not null,
  transaction_id    uuid,             -- null = penyisihan virtual tanpa perpindahan rekening
  amount            numeric(18,2) not null check (amount <> 0),  -- negatif = penarikan
  contribution_date date not null,
  note              text,
  created_by        uuid not null references auth.users (id),
  created_at        timestamptz not null default now(),
  foreign key (household_id, goal_id) references public.savings_goals (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);
create index goal_contributions_goal_idx on public.goal_contributions (goal_id, contribution_date);

-- @section loans
create table public.loans (
  id                      uuid primary key default gen_random_uuid(),
  household_id            uuid not null references public.households (id) on delete cascade,
  name                    text not null,
  direction               public.loan_direction not null,   -- borrowed = utang, lent = piutang
  kind                    public.loan_kind not null default 'other',
  counterparty            text,
  principal_amount        numeric(18,2) not null check (principal_amount > 0),  -- pokok saat mulai dilacak
  interest_method         public.interest_method not null default 'none',
  annual_interest_rate    numeric(7,4) check (annual_interest_rate >= 0),
  tenor_months            smallint check (tenor_months between 1 and 600),
  start_date              date not null,
  first_due_date          date,
  default_account_id      uuid,
  installment_category_id uuid,   -- kategori anggaran cicilan (pengeluaran rutin)
  interest_category_id    uuid,   -- kategori beban bunga untuk laporan
  status                  public.loan_status not null default 'active',
  notes                   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, default_account_id) references public.accounts (household_id, id) on delete set null (default_account_id),
  foreign key (household_id, installment_category_id) references public.categories (household_id, id) on delete set null (installment_category_id),
  foreign key (household_id, interest_category_id) references public.categories (household_id, id) on delete set null (interest_category_id),
  check (interest_method in ('none', 'custom') or annual_interest_rate is not null),
  check (interest_method = 'custom' or tenor_months is not null)
);

-- Jadwal cicilan (rencana). Status lunas/terlambat dihitung di view dari loan_payments.
create table public.loan_installments (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  loan_id        uuid not null,
  installment_no smallint not null check (installment_no > 0),
  due_date       date not null,
  principal_due  numeric(18,2) not null check (principal_due >= 0),
  interest_due   numeric(18,2) not null default 0 check (interest_due >= 0),
  unique (household_id, id),
  unique (loan_id, installment_no),
  foreign key (household_id, loan_id) references public.loans (household_id, id) on delete cascade
);

alter table public.transactions add column loan_id uuid;
alter table public.transactions add foreign key (household_id, loan_id)
  references public.loans (household_id, id) on delete set null (loan_id);

create table public.loan_payments (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references public.households (id) on delete cascade,
  loan_id          uuid not null,
  installment_id   uuid,
  transaction_id   uuid not null unique,
  payment_date     date not null,
  principal_amount numeric(18,2) not null default 0 check (principal_amount >= 0),
  interest_amount  numeric(18,2) not null default 0 check (interest_amount >= 0),
  note             text,
  created_by       uuid not null references auth.users (id),
  created_at       timestamptz not null default now(),
  check (principal_amount + interest_amount > 0),
  foreign key (household_id, loan_id) references public.loans (household_id, id) on delete cascade,
  foreign key (household_id, installment_id) references public.loan_installments (household_id, id) on delete set null (installment_id),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete cascade
);
create index loan_payments_loan_idx on public.loan_payments (loan_id);

-- @section bills
create table public.recurring_bills (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  name               text not null,
  kind               public.bill_kind not null default 'bill',   -- subscription = Subscription Tracker
  provider           text,                                         -- PLN, Netflix, BPJS, ...
  category_id        uuid,
  default_account_id uuid,
  amount             numeric(18,2) not null check (amount >= 0),
  amount_is_estimate boolean not null default false,               -- listrik/air yang nominalnya berubah
  frequency          public.recurrence not null default 'monthly',
  interval_count     smallint not null default 1 check (interval_count between 1 and 12),
  anchor_date        date not null,                                -- jatuh tempo pertama
  ends_on            date,
  remind_days_before smallint[] not null default '{3,1,0}',
  is_active          boolean not null default true,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete set null (category_id),
  foreign key (household_id, default_account_id) references public.accounts (household_id, id) on delete set null (default_account_id)
);

create table public.bill_occurrences (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  bill_id        uuid not null,
  due_date       date not null,
  amount_due     numeric(18,2) not null check (amount_due >= 0),
  status         text not null default 'unpaid' check (status in ('unpaid', 'paid', 'skipped')),
  paid_on        date,
  transaction_id uuid,
  created_at     timestamptz not null default now(),
  unique (bill_id, due_date),
  foreign key (household_id, bill_id) references public.recurring_bills (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);
create index bill_occurrences_due_idx on public.bill_occurrences (household_id, due_date) where status = 'unpaid';

create table public.recurring_incomes (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  name               text not null,                      -- Gaji Suami, Gaji Istri, ...
  account_id         uuid,
  amount             numeric(18,2) not null check (amount >= 0),
  amount_is_estimate boolean not null default true,
  frequency          public.recurrence not null default 'monthly',
  interval_count     smallint not null default 1 check (interval_count between 1 and 12),
  anchor_date        date not null,                      -- tanggal gajian pertama
  ends_on            date,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  foreign key (household_id, account_id) references public.accounts (household_id, id) on delete set null (account_id)
);

create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  kind         text not null,           -- bill_due, loan_due, document_expiry, budget_threshold
  title        text not null,
  body         text,
  ref_table    text,
  ref_id       uuid,
  dedupe_key   text not null,
  channel      text not null default 'in_app' check (channel in ('in_app', 'email')),
  send_after   timestamptz not null default now(),
  sent_at      timestamptz,
  read_at      timestamptz,
  created_at   timestamptz not null default now(),
  unique (user_id, dedupe_key, channel)
);
create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

-- @section import
create table public.statement_imports (
  id                        uuid primary key default gen_random_uuid(),
  household_id              uuid not null references public.households (id) on delete cascade,
  account_id                uuid not null,
  original_filename         text not null,
  file_type                 text not null check (file_type in ('csv', 'xlsx', 'pdf')),
  file_sha256               text not null,          -- file mentah tidak disimpan, hanya hash-nya
  column_mapping            jsonb not null,
  statement_start           date,
  statement_end             date,
  statement_closing_balance numeric(18,2),
  status                    text not null default 'draft' check (status in ('draft', 'ready', 'committed', 'cancelled')),
  total_rows                integer not null default 0,
  imported_rows             integer not null default 0,
  skipped_rows              integer not null default 0,
  failed_rows               integer not null default 0,
  created_by                uuid not null references auth.users (id),
  created_at                timestamptz not null default now(),
  committed_at              timestamptz,
  unique (household_id, id),
  foreign key (household_id, account_id) references public.accounts (household_id, id) on delete cascade
);

create table public.statement_import_rows (
  id                     uuid primary key default gen_random_uuid(),
  household_id           uuid not null references public.households (id) on delete cascade,
  statement_import_id    uuid not null,
  row_number             integer not null,
  transaction_date       date not null,
  description            text not null,
  debit_amount           numeric(18,2) not null default 0 check (debit_amount >= 0),
  credit_amount          numeric(18,2) not null default 0 check (credit_amount >= 0),
  running_balance        numeric(18,2),
  reference_number       text,
  fingerprint            text,
  duplicate_status       text not null default 'new' check (duplicate_status in ('new', 'possible_duplicate', 'already_imported')),
  matched_transaction_id uuid,
  suggested_category_id  uuid,
  selected_category_id   uuid,
  row_kind               text not null default 'auto' check (row_kind in ('auto', 'expense', 'income', 'transfer', 'ignore')),
  transfer_account_id    uuid,
  selected               boolean not null default true,
  import_status          text not null default 'pending' check (import_status in ('pending', 'imported', 'skipped', 'failed')),
  error                  text,
  transaction_id         uuid,
  unique (statement_import_id, row_number),
  check ((debit_amount > 0) <> (credit_amount > 0)),   -- tepat satu sisi terisi
  foreign key (household_id, statement_import_id) references public.statement_imports (household_id, id) on delete cascade,
  foreign key (household_id, matched_transaction_id) references public.transactions (household_id, id) on delete set null (matched_transaction_id),
  foreign key (household_id, suggested_category_id) references public.categories (household_id, id) on delete set null (suggested_category_id),
  foreign key (household_id, selected_category_id) references public.categories (household_id, id) on delete set null (selected_category_id),
  foreign key (household_id, transfer_account_id) references public.accounts (household_id, id) on delete set null (transfer_account_id),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);

create table public.categorization_rules (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  match_type   text not null default 'contains' check (match_type in ('contains', 'starts_with', 'equals')),
  pattern      text not null check (char_length(pattern) between 2 and 100),
  category_id  uuid not null,
  applies_to   text not null default 'debit' check (applies_to in ('debit', 'credit', 'both')),
  priority     smallint not null default 100,
  is_active    boolean not null default true,
  hit_count    integer not null default 0,
  created_at   timestamptz not null default now(),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete cascade
);

-- @section vault
create table public.document_folders (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  parent_id    uuid,
  name         text not null check (char_length(name) between 1 and 60),
  created_at   timestamptz not null default now(),
  unique (household_id, id),
  unique nulls not distinct (household_id, parent_id, name),
  foreign key (household_id, parent_id) references public.document_folders (household_id, id)
);

create table public.documents (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  folder_id          uuid,
  title              text not null check (char_length(title) between 1 and 120),
  doc_type           public.document_type not null default 'lainnya',
  subject_name       text,                     -- nama pemilik dokumen (bisa anak/orang tua)
  issued_on          date,
  expires_on         date,
  remind_days_before smallint[] not null default '{60,30,7}',
  tags               text[] not null default '{}',
  current_version_id uuid,
  created_by         uuid not null references auth.users (id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz,              -- soft delete; objek R2 dihapus oleh job setelah masa retensi
  unique (household_id, id),
  foreign key (household_id, folder_id) references public.document_folders (household_id, id) on delete set null (folder_id)
);

create table public.document_versions (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  document_id       uuid not null,
  version_no        integer not null,
  object_key        text not null unique,   -- kunci objek R2, tidak memuat PII
  status            text not null default 'pending' check (status in ('pending', 'ready', 'rejected')),
  mime_type         text,
  size_bytes        bigint,
  sha256_hex        text,                   -- hash plaintext untuk verifikasi integritas
  enc_alg           text not null default 'AES-256-GCM',
  enc_iv            text,                   -- base64, 12 byte
  enc_wrapped_dek   text,                   -- DEK per versi, dibungkus KEK (AES-KW)
  kek_id            text,                   -- versi KEK untuk rotasi
  original_filename text,
  uploaded_by       uuid not null references auth.users (id),
  created_at        timestamptz not null default now(),
  completed_at      timestamptz,
  purged_at         timestamptz,
  unique (household_id, id),
  unique (document_id, version_no),
  foreign key (household_id, document_id) references public.documents (household_id, id) on delete cascade
);
alter table public.documents add foreign key (current_version_id)
  references public.document_versions (id) on delete set null;

-- Foto struk transaksi (V2) memakai pipeline enkripsi yang sama dengan vault.
create table public.transaction_attachments (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  transaction_id  uuid not null,
  object_key      text not null unique,
  mime_type       text not null,
  size_bytes      bigint not null,
  enc_iv          text not null,
  enc_wrapped_dek text not null,
  kek_id          text not null,
  created_by      uuid not null references auth.users (id),
  created_at      timestamptz not null default now(),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete cascade
);

-- @section assets
create table public.assets (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  name                 text not null,
  asset_type           public.asset_type not null,
  purchase_price       numeric(18,2) check (purchase_price >= 0),
  purchase_date        date,
  warranty_until       date,
  linked_loan_id       uuid,      -- mis. mobil dengan kredit kendaraan
  linked_document_id   uuid,      -- mis. BPKB / sertifikat di vault
  include_in_net_worth boolean not null default true,
  notes                text,
  is_archived          boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, linked_loan_id) references public.loans (household_id, id) on delete set null (linked_loan_id),
  foreign key (household_id, linked_document_id) references public.documents (household_id, id) on delete set null (linked_document_id)
);

create table public.asset_valuations (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  asset_id     uuid not null,
  valued_on    date not null,
  value        numeric(18,2) not null check (value >= 0),
  source       text not null default 'manual' check (source in ('purchase', 'manual', 'appraisal')),
  note         text,
  created_by   uuid references auth.users (id),
  created_at   timestamptz not null default now(),
  unique (asset_id, valued_on),
  foreign key (household_id, asset_id) references public.assets (household_id, id) on delete cascade
);

create table public.asset_maintenance_logs (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  asset_id       uuid not null,
  performed_on   date not null,
  description    text not null,
  cost           numeric(18,2) check (cost >= 0),
  transaction_id uuid,
  created_at     timestamptz not null default now(),
  foreign key (household_id, asset_id) references public.assets (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);

create table public.net_worth_snapshots (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  snapshot_date     date not null,
  total_assets      numeric(18,2) not null,
  total_liabilities numeric(18,2) not null,
  net_worth         numeric(18,2) not null,
  breakdown         jsonb not null,
  created_at        timestamptz not null default now(),
  unique (household_id, snapshot_date)
);

create table public.financial_health_snapshots (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  budget_period_id     uuid not null,
  score                numeric(5,2),        -- null = data belum cukup
  label                text,
  indicators           jsonb not null,
  indicators_available smallint not null,
  formula_version      text not null,
  computed_at          timestamptz not null default now(),
  unique (budget_period_id, formula_version),
  foreign key (household_id, budget_period_id) references public.budget_periods (household_id, id) on delete cascade
);

-- @section audit
create table public.audit_logs (
  id            bigint generated always as identity primary key,
  household_id  uuid,
  actor_user_id uuid,
  action        text not null,     -- INSERT / UPDATE / DELETE / document.download / ...
  table_name    text,
  record_id     text,
  old_data      jsonb,
  new_data      jsonb,
  created_at    timestamptz not null default now()
);
create index audit_logs_household_idx on public.audit_logs (household_id, created_at desc);

create or replace function public.tg_audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_hidden text[] := array['enc_wrapped_dek', 'enc_iv', 'token_hash'];
begin
  if tg_op in ('UPDATE', 'DELETE') then v_old := to_jsonb(old) - v_hidden; end if;
  if tg_op in ('INSERT', 'UPDATE') then v_new := to_jsonb(new) - v_hidden; end if;
  insert into public.audit_logs (household_id, actor_user_id, action, table_name, record_id, old_data, new_data)
  values ((coalesce(v_new, v_old) ->> 'household_id')::uuid, (select auth.uid()), tg_op,
          tg_table_name, coalesce(v_new, v_old) ->> 'id', v_old, v_new);
  return coalesce(new, old);
end $$;

-- @section views
create view public.v_account_balances with (security_invoker = true) as
select a.id as account_id, a.household_id, a.name, a.account_type, a.institution,
       a.owner_user_id, a.is_active, a.include_in_net_worth, a.opening_balance,
       a.opening_balance + coalesce(sum(le.amount) filter (where not t.is_void), 0) as current_balance
from public.accounts a
left join public.ledger_entries le on le.account_id = a.id
left join public.transactions t on t.id = le.transaction_id
group by a.id;

-- Realisasi anggaran (basis kas): expense + cicilan − refund, per kategori daun.
create view public.v_category_spend with (security_invoker = true) as
select t.household_id, t.budget_period_id, t.category_id,
       sum(case t.type when 'refund' then -t.amount else t.amount end) as spent
from public.transactions t
where not t.is_void
  and t.category_id is not null
  and t.budget_period_id is not null
  and t.type in ('expense', 'loan_repayment', 'refund')
group by t.household_id, t.budget_period_id, t.category_id;

create view public.v_budget_vs_actual with (security_invoker = true) as
with spend as (
  select s.household_id, s.budget_period_id, s.category_id, s.spent
  from public.v_category_spend s
  union all
  -- tabungan: realisasi dari kontribusi tujuan (tidak dihitung ganda sebagai pengeluaran)
  select gc.household_id, p.id, g.category_id, gc.amount
  from public.goal_contributions gc
  join public.savings_goals g on g.id = gc.goal_id
  join public.budget_periods p on p.household_id = gc.household_id
       and gc.contribution_date between p.start_date and p.end_date
  left join public.transactions t on t.id = gc.transaction_id
  where g.category_id is not null and (t.id is null or not t.is_void)
),
rolled as (
  select s.budget_period_id, s.category_id, s.spent from spend s
  union all
  select s.budget_period_id, c.parent_id, s.spent
  from spend s join public.categories c on c.id = s.category_id
  where c.parent_id is not null
)
select a.id as allocation_id, a.household_id, a.budget_period_id, a.category_id,
       c.name as category_name, c.parent_id, c.kind, a.planned_amount, a.is_funded,
       coalesce(sum(r.spent), 0) as actual_amount,
       a.planned_amount - coalesce(sum(r.spent), 0) as remaining_amount,
       case when a.planned_amount > 0
            then round(100 * coalesce(sum(r.spent), 0) / a.planned_amount, 1) end as pct_used,
       case when coalesce(sum(r.spent), 0) > a.planned_amount then 'over'
            when a.planned_amount > 0 and coalesce(sum(r.spent), 0) >= 0.8 * a.planned_amount then 'warning'
            else 'ok' end as status
from public.budget_allocations a
join public.categories c on c.id = a.category_id
left join rolled r on r.budget_period_id = a.budget_period_id and r.category_id = a.category_id
group by a.id, c.id;

create view public.v_period_summary with (security_invoker = true) as
select p.id as budget_period_id, p.household_id, p.name, p.start_date, p.end_date, p.status,
       coalesce(inc.total, 0)                         as total_income,
       coalesce(al.total, 0)                          as total_planned,
       coalesce(inc.total, 0) - coalesce(al.total, 0) as unallocated,  -- negatif = kekurangan dana
       coalesce(sp.total, 0)                          as total_spent,
       coalesce(sv.total, 0)                          as total_saved
from public.budget_periods p
left join lateral (
  select sum(t.amount) as total from public.transactions t
  where t.household_id = p.household_id and t.type = 'income' and not t.is_void
    and t.transaction_date between p.start_date and p.end_date) inc on true
left join lateral (
  select sum(a.planned_amount) as total from public.budget_allocations a
  join public.categories c on c.id = a.category_id
  where a.budget_period_id = p.id and c.parent_id is null) al on true
left join lateral (
  select sum(s.spent) as total from public.v_category_spend s
  where s.budget_period_id = p.id) sp on true
left join lateral (
  select sum(gc.amount) as total from public.goal_contributions gc
  left join public.transactions t on t.id = gc.transaction_id
  where gc.household_id = p.household_id and (t.id is null or not t.is_void)
    and gc.contribution_date between p.start_date and p.end_date) sv on true;

create view public.v_goal_progress with (security_invoker = true) as
select g.id as goal_id, g.household_id, g.name, g.goal_type, g.status, g.target_amount, g.target_date,
       g.monthly_contribution_plan, g.linked_account_id,
       coalesce(c.collected, 0) as collected_amount,
       greatest(g.target_amount - coalesce(c.collected, 0), 0) as remaining_amount,
       round(100 * coalesce(c.collected, 0) / g.target_amount, 1) as progress_pct,
       case when g.monthly_contribution_plan > 0
            then ceil(greatest(g.target_amount - coalesce(c.collected, 0), 0) / g.monthly_contribution_plan)::int
       end as months_to_target
from public.savings_goals g
left join lateral (
  select sum(gc.amount) as collected
  from public.goal_contributions gc
  left join public.transactions t on t.id = gc.transaction_id
  where gc.goal_id = g.id and (t.id is null or not t.is_void)) c on true;

create view public.v_loan_installment_status with (security_invoker = true) as
select i.id as installment_id, i.household_id, i.loan_id, i.installment_no, i.due_date,
       i.principal_due, i.interest_due, i.principal_due + i.interest_due as total_due,
       coalesce(p.paid, 0) as total_paid,
       case when coalesce(p.paid, 0) >= i.principal_due + i.interest_due then 'paid'
            when i.due_date < public.household_today(i.household_id) then 'overdue'
            when coalesce(p.paid, 0) > 0 then 'partial'
            else 'scheduled' end as status
from public.loan_installments i
left join lateral (
  select sum(lp.principal_amount + lp.interest_amount) as paid
  from public.loan_payments lp join public.transactions t on t.id = lp.transaction_id
  where lp.installment_id = i.id and not t.is_void) p on true;

create view public.v_loan_summary with (security_invoker = true) as
select l.id as loan_id, l.household_id, l.name, l.direction, l.kind, l.status, l.counterparty,
       l.principal_amount,
       coalesce(pp.principal_paid, 0) as principal_paid,
       coalesce(pp.interest_paid, 0)  as interest_paid,
       l.principal_amount - coalesce(pp.principal_paid, 0) as outstanding_principal,
       round(100 * coalesce(pp.principal_paid, 0) / l.principal_amount, 1) as progress_pct,
       nx.due_date as next_due_date,
       nx.total_due - nx.total_paid as next_due_amount,
       coalesce(nx.status = 'overdue', false) as is_overdue
from public.loans l
left join lateral (
  select sum(lp.principal_amount) as principal_paid, sum(lp.interest_amount) as interest_paid
  from public.loan_payments lp join public.transactions t on t.id = lp.transaction_id
  where lp.loan_id = l.id and not t.is_void) pp on true
left join lateral (
  select s.due_date, s.total_due, s.total_paid, s.status
  from public.v_loan_installment_status s
  where s.loan_id = l.id and s.status <> 'paid'
  order by s.installment_no limit 1) nx on true;

create view public.v_upcoming_obligations with (security_invoker = true) as
select 'bill'::text as source, o.id as ref_id, o.household_id, b.name, b.kind::text as subtype,
       o.due_date, o.amount_due as amount, o.due_date < public.household_today(o.household_id) as is_overdue
from public.bill_occurrences o
join public.recurring_bills b on b.id = o.bill_id
where o.status = 'unpaid'
union all
select 'loan', s.installment_id, s.household_id, l.name, l.kind::text,
       s.due_date, s.total_due - s.total_paid, s.status = 'overdue'
from public.v_loan_installment_status s
join public.loans l on l.id = s.loan_id
where s.status <> 'paid' and l.status = 'active' and l.direction = 'borrowed';

create view public.v_subscription_costs with (security_invoker = true) as
select b.id as bill_id, b.household_id, b.name, b.provider, b.amount, b.frequency, b.interval_count,
       b.default_account_id,
       round(b.amount * case b.frequency when 'weekly' then 52.0 / 12 when 'monthly' then 1
                                         when 'quarterly' then 1.0 / 3 else 1.0 / 12 end
             / b.interval_count, 0) as monthly_equivalent,
       round(b.amount * case b.frequency when 'weekly' then 52.0 when 'monthly' then 12
                                         when 'quarterly' then 4 else 1 end
             / b.interval_count, 0) as yearly_equivalent,
       (select min(o.due_date) from public.bill_occurrences o
         where o.bill_id = b.id and o.status = 'unpaid') as next_renewal
from public.recurring_bills b
where b.kind = 'subscription' and b.is_active;

-- @section posting-internals
-- Fungsi berawalan "_" adalah internal: tidak diberi EXECUTE untuk role authenticated.
create or replace function public._assert_member(p_household_id uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not public.is_household_member(p_household_id) then
    raise exception 'Akses ditolak untuk household %', p_household_id using errcode = '42501';
  end if;
end $$;

create or replace function public._assert_period_open(p_household_id uuid, p_date date)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.budget_periods p
             where p.household_id = p_household_id and p.status = 'closed'
               and p_date between p.start_date and p.end_date) then
    raise exception 'Periode untuk tanggal % sudah ditutup; catat penyesuaian di periode berjalan', p_date
      using errcode = 'P0001';
  end if;
end $$;

create or replace function public._create_txn(
  p_household_id uuid, p_type public.txn_type, p_amount numeric, p_date date,
  p_category_id uuid, p_description text, p_note text, p_paid_by uuid,
  p_source public.txn_source, p_expected_kind public.category_kind default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_period uuid;
  v_kind public.category_kind;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;
  if p_date is null then
    raise exception 'Tanggal transaksi wajib diisi';
  end if;
  perform public._assert_period_open(p_household_id, p_date);

  if p_category_id is not null then
    select c.kind into v_kind from public.categories c
    where c.id = p_category_id and c.household_id = p_household_id and not c.is_archived;
    if not found then
      raise exception 'Kategori tidak valid atau sudah diarsipkan';
    end if;
    if p_expected_kind is not null and v_kind <> p_expected_kind then
      raise exception 'Kategori bertipe % tidak cocok untuk transaksi %', v_kind, p_type;
    end if;
  end if;

  if p_paid_by is not null and not exists (
      select 1 from public.household_members m
      where m.household_id = p_household_id and m.user_id = p_paid_by) then
    raise exception 'Pembayar harus anggota household';
  end if;

  select p.id into v_period from public.budget_periods p
  where p.household_id = p_household_id and p_date between p.start_date and p.end_date;

  insert into public.transactions (household_id, budget_period_id, type, amount, transaction_date,
    category_id, description, note, paid_by, source, created_by)
  values (p_household_id, v_period, p_type, round(p_amount, 2), p_date, p_category_id,
    p_description, p_note, coalesce(p_paid_by, (select auth.uid())), p_source, (select auth.uid()))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public._add_leg(p_transaction_id uuid, p_household_id uuid,
  p_account_id uuid, p_amount numeric, p_date date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_acc public.accounts;
  v_base char(3);
begin
  select a.* into v_acc from public.accounts a
  where a.id = p_account_id and a.household_id = p_household_id;
  if not found then
    raise exception 'Rekening tidak ditemukan di household ini';
  end if;
  if not v_acc.is_active then
    raise exception 'Rekening % tidak aktif', v_acc.name;
  end if;
  if p_date < v_acc.opening_balance_date then
    raise exception 'Tanggal % sebelum tanggal saldo awal rekening % (%)', p_date, v_acc.name, v_acc.opening_balance_date;
  end if;
  select h.base_currency into v_base from public.households h where h.id = p_household_id;
  if v_acc.currency <> v_base then
    raise exception 'Fase 1 hanya mendukung mata uang %', v_base;
  end if;
  insert into public.ledger_entries (transaction_id, household_id, account_id, amount)
  values (p_transaction_id, p_household_id, p_account_id, round(p_amount, 2));
end $$;

create or replace function public._account_balance(p_account_id uuid, p_as_of date)
returns numeric language sql stable security definer set search_path = '' as $$
  select a.opening_balance + coalesce((
    select sum(le.amount) from public.ledger_entries le
    join public.transactions t on t.id = le.transaction_id
    where le.account_id = a.id and not t.is_void and t.transaction_date <= p_as_of), 0)
  from public.accounts a where a.id = p_account_id;
$$;

-- @section rpc-households
create or replace function public._seed_default_categories(p_household_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_parent uuid;
  r record;
begin
  for r in select * from (values
      ('Kontrakan / Cicilan Rumah', true,  array['Sewa', 'Iuran lingkungan']),
      ('Makanan',                  true,  array['Belanja bulanan', 'Sayur dan bahan makanan', 'Makan di luar']),
      ('Kebutuhan WC',             true,  array['Sabun mandi', 'Sampo', 'Pasta gigi', 'Tisu']),
      ('Kebutuhan Rumah',          true,  array['Wi-Fi', 'Listrik', 'Air', 'Gas']),
      ('Transportasi',             true,  array['BBM', 'Parkir', 'Tol', 'Transportasi umum']),
      ('Orang Tua',                true,  array['Orang tua pihak suami', 'Orang tua pihak istri']),
      ('Cicilan',                  true,  array[]::text[]),
      ('Kesehatan',                false, array['Obat', 'Dokter', 'Asuransi']),
      ('Hiburan & Lifestyle',      false, array['Langganan', 'Rekreasi']),
      ('Bunga Pinjaman',           false, array[]::text[]),
      ('Dana Fleksibel',           false, array[]::text[])
    ) as t(name, essential, subs)
  loop
    insert into public.categories (household_id, kind, name, is_essential)
    values (p_household_id, 'expense', r.name, r.essential) returning id into v_parent;
    insert into public.categories (household_id, kind, name, parent_id)
    select p_household_id, 'expense', s, v_parent from unnest(r.subs) as s;
  end loop;

  insert into public.categories (household_id, kind, name)
  select p_household_id, 'income', n from unnest(array['Gaji', 'Bonus', 'Freelance', 'Bisnis', 'Pemasukan Lain']) n;
  insert into public.categories (household_id, kind, name)
  select p_household_id, 'savings', n from unnest(array['Tabungan', 'Dana Darurat']) n;
end $$;

create or replace function public.create_household(p_name text, p_display_name text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Harus login' using errcode = '42501';
  end if;
  insert into public.households (name, created_by) values (p_name, v_uid) returning id into v_id;
  insert into public.household_members (household_id, user_id, display_name)
  values (v_id, v_uid, p_display_name);
  perform public._seed_default_categories(v_id);
  return v_id;
end $$;

-- @section rpc-transactions
create or replace function public.post_transaction(
  p_household_id     uuid,
  p_type             public.txn_type,
  p_amount           numeric,
  p_transaction_date date,
  p_account_id       uuid,
  p_category_id      uuid default null,
  p_to_account_id    uuid default null,
  p_description      text default null,
  p_note             text default null,
  p_paid_by          uuid default null,
  p_refund_of_id     uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform public._assert_member(p_household_id);

  if p_type = 'income' then
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, p_category_id,
              p_description, p_note, p_paid_by, 'manual', 'income');
    perform public._add_leg(v_id, p_household_id, p_account_id, p_amount, p_transaction_date);

  elsif p_type = 'expense' then
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, p_category_id,
              p_description, p_note, p_paid_by, 'manual', 'expense');
    perform public._add_leg(v_id, p_household_id, p_account_id, -p_amount, p_transaction_date);

  elsif p_type = 'refund' then
    if p_refund_of_id is not null and not exists (
        select 1 from public.transactions t
        where t.id = p_refund_of_id and t.household_id = p_household_id
          and t.type = 'expense' and not t.is_void) then
      raise exception 'Transaksi asal refund tidak valid';
    end if;
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, p_category_id,
              p_description, p_note, p_paid_by, 'manual', 'expense');
    update public.transactions set refund_of_id = p_refund_of_id where id = v_id;
    perform public._add_leg(v_id, p_household_id, p_account_id, p_amount, p_transaction_date);

  elsif p_type = 'transfer' then
    if p_to_account_id is null or p_to_account_id = p_account_id then
      raise exception 'Rekening tujuan transfer wajib diisi dan berbeda dari rekening asal';
    end if;
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, null,
              p_description, p_note, p_paid_by, 'manual');
    perform public._add_leg(v_id, p_household_id, p_account_id, -p_amount, p_transaction_date);
    perform public._add_leg(v_id, p_household_id, p_to_account_id, p_amount, p_transaction_date);

  else
    raise exception 'Tipe % dicatat lewat fitur khususnya (tabungan, pinjaman, atau penyesuaian saldo)', p_type;
  end if;

  return v_id;
end $$;

-- Rekonsiliasi: catat selisih antara saldo aplikasi dan saldo sebenarnya sebagai transaksi penyesuaian.
create or replace function public.post_balance_adjustment(p_account_id uuid, p_actual_balance numeric,
  p_as_of date, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_hid uuid;
  v_diff numeric;
  v_id uuid;
begin
  select household_id into v_hid from public.accounts where id = p_account_id;
  perform public._assert_member(v_hid);
  v_diff := round(p_actual_balance - public._account_balance(p_account_id, p_as_of), 2);
  if v_diff = 0 then
    return null;
  end if;
  v_id := public._create_txn(v_hid, 'adjustment', abs(v_diff), p_as_of, null,
            'Penyesuaian saldo', p_note, null, 'manual');
  perform public._add_leg(v_id, v_hid, p_account_id, v_diff, p_as_of);
  return v_id;
end $$;

-- Transaksi tidak pernah dihapus. Edit di UI = void + buat transaksi baru.
create or replace function public.void_transaction(p_transaction_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_t public.transactions;
begin
  select * into v_t from public.transactions where id = p_transaction_id for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan';
  end if;
  perform public._assert_member(v_t.household_id);
  if v_t.is_void then
    return;
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Alasan pembatalan wajib diisi';
  end if;
  perform public._assert_period_open(v_t.household_id, v_t.transaction_date);

  update public.transactions
     set is_void = true, void_reason = p_reason, voided_at = now(), voided_by = (select auth.uid())
   where id = p_transaction_id;

  -- kembalikan status tagihan yang dibayar oleh transaksi ini
  update public.bill_occurrences set status = 'unpaid', paid_on = null, transaction_id = null
   where transaction_id = p_transaction_id;

  -- pinjaman yang sudah lunas kembali aktif bila pembayarannya dibatalkan
  update public.loans l set status = 'active'
   where l.id = v_t.loan_id and l.status = 'paid_off'
     and exists (select 1 from public.v_loan_summary s where s.loan_id = l.id and s.outstanding_principal > 0);
end $$;

-- @section rpc-budget
create or replace function public.allocate_budget_period(p_period_id uuid, p_mode text default 'recalculate')
returns table (category_id uuid, category_name text, planned_amount numeric, is_funded boolean, source text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_p public.budget_periods;
  v_income numeric;
  v_base numeric;        -- pemasukan yang dialokasikan pada pemanggilan ini
  v_committed numeric;
  v_pool numeric;
  v_weights numeric;
  v_given numeric := 0;
  v_amount numeric;
  v_n int;
  v_i int := 0;
  r record;
begin
  select * into v_p from public.budget_periods where id = p_period_id for update;
  if not found then
    raise exception 'Periode tidak ditemukan';
  end if;
  perform public._assert_member(v_p.household_id);
  if v_p.status = 'closed' then
    raise exception 'Periode sudah ditutup';
  end if;
  if p_mode not in ('recalculate', 'incremental') then
    raise exception 'Mode alokasi tidak dikenal: %', p_mode;
  end if;

  select coalesce(sum(t.amount), 0) into v_income
  from public.transactions t
  where t.household_id = v_p.household_id and t.type = 'income' and not t.is_void
    and t.transaction_date between v_p.start_date and v_p.end_date;

  if p_mode = 'recalculate' then
    v_base := v_income;
    delete from public.budget_allocations a where a.budget_period_id = p_period_id and a.source = 'rule';
  else
    v_base := v_income - v_p.allocated_income;
  end if;

  if v_base > 0 then
    -- 1) nominal tetap (hanya saat recalculate) dan persentase, urut prioritas
    for r in
      select ar.*, c.name as cat_name
      from public.allocation_rules ar
      join public.categories c on c.id = ar.category_id and not c.is_archived
      where ar.household_id = v_p.household_id and ar.is_active
        and ar.effective_from <= v_p.start_date
        and (ar.effective_to is null or ar.effective_to >= v_p.start_date)
        and ar.method in ('fixed', 'percentage')
        and (p_mode = 'recalculate' or ar.method = 'percentage')
        and not exists (select 1 from public.budget_allocations m
                        where m.budget_period_id = p_period_id and m.category_id = ar.category_id
                          and m.source in ('manual', 'carry_over'))
      order by ar.priority, ar.method, ar.created_at
    loop
      v_amount := case r.method when 'fixed' then r.value else round(v_base * r.value / 100, 0) end;
      insert into public.budget_allocations as a (household_id, budget_period_id, category_id, planned_amount, source, rule_snapshot)
      values (v_p.household_id, p_period_id, r.category_id, v_amount, 'rule',
              jsonb_build_object('rule_id', r.id, 'method', r.method, 'value', r.value,
                                 'priority', r.priority, 'income_basis', v_income))
      on conflict (budget_period_id, category_id) do update
        set planned_amount = a.planned_amount + excluded.planned_amount,
            rule_snapshot = excluded.rule_snapshot, updated_at = now();
    end loop;

    -- 2) sisa dana dibagi ke aturan "remainder" berdasarkan bobot
    if p_mode = 'recalculate' then
      select coalesce(sum(a.planned_amount), 0) into v_committed
      from public.budget_allocations a join public.categories c on c.id = a.category_id
      where a.budget_period_id = p_period_id and c.parent_id is null;
      v_pool := greatest(v_income - v_committed, 0);
    else
      select coalesce(sum(round(v_base * ar.value / 100, 0)), 0) into v_committed
      from public.allocation_rules ar
      where ar.household_id = v_p.household_id and ar.is_active and ar.method = 'percentage'
        and ar.effective_from <= v_p.start_date
        and (ar.effective_to is null or ar.effective_to >= v_p.start_date);
      v_pool := greatest(v_base - v_committed, 0);
    end if;

    select count(*), coalesce(sum(coalesce(ar.value, 1)), 0) into v_n, v_weights
    from public.allocation_rules ar
    where ar.household_id = v_p.household_id and ar.is_active and ar.method = 'remainder'
      and ar.effective_from <= v_p.start_date
      and (ar.effective_to is null or ar.effective_to >= v_p.start_date);

    if v_n > 0 and v_pool > 0 then
      for r in
        select ar.* from public.allocation_rules ar
        where ar.household_id = v_p.household_id and ar.is_active and ar.method = 'remainder'
          and ar.effective_from <= v_p.start_date
          and (ar.effective_to is null or ar.effective_to >= v_p.start_date)
        order by ar.priority, ar.created_at
      loop
        v_i := v_i + 1;
        v_amount := case when v_i = v_n then v_pool - v_given   -- sisa pembulatan ke aturan terakhir
                         else round(v_pool * coalesce(r.value, 1) / v_weights, 0) end;
        v_given := v_given + v_amount;
        insert into public.budget_allocations as a (household_id, budget_period_id, category_id, planned_amount, source, rule_snapshot)
        values (v_p.household_id, p_period_id, r.category_id, v_amount, 'rule',
                jsonb_build_object('rule_id', r.id, 'method', r.method, 'value', r.value,
                                   'priority', r.priority, 'income_basis', v_income))
        on conflict (budget_period_id, category_id) do update
          set planned_amount = a.planned_amount + excluded.planned_amount,
              rule_snapshot = excluded.rule_snapshot, updated_at = now();
      end loop;
    end if;
  end if;

  -- 3) tandai kategori yang tidak tertutup pemasukan, mengikuti urutan prioritas
  update public.budget_allocations a set is_funded = x.funded
  from (
    select a2.id,
           sum(a2.planned_amount) over (order by coalesce((a2.rule_snapshot ->> 'priority')::int, 0),
                                                 a2.created_at, a2.id) <= v_income as funded
    from public.budget_allocations a2 join public.categories c on c.id = a2.category_id
    where a2.budget_period_id = p_period_id and c.parent_id is null
  ) x
  where a.id = x.id;

  update public.budget_periods set allocated_income = v_income where id = p_period_id;

  return query
    select a.category_id, c.name, a.planned_amount, a.is_funded, a.source
    from public.budget_allocations a join public.categories c on c.id = a.category_id
    where a.budget_period_id = p_period_id
    order by coalesce((a.rule_snapshot ->> 'priority')::int, 0), c.sort_order, c.name;
end $$;

create or replace function public.close_budget_period(p_period_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_p public.budget_periods;
begin
  select * into v_p from public.budget_periods where id = p_period_id for update;
  perform public._assert_member(v_p.household_id);
  if v_p.status = 'closed' then
    raise exception 'Periode sudah ditutup';
  end if;
  update public.budget_periods set status = 'closed' where id = p_period_id;
  -- snapshot skor kesehatan finansial periode ini
  return public._compute_financial_health(p_period_id, true);
end $$;

-- @section rpc-goals
create or replace function public.contribute_to_goal(p_goal_id uuid, p_amount numeric, p_date date,
  p_from_account_id uuid default null, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_g public.savings_goals;
  v_txn uuid;
  v_id uuid;
begin
  select * into v_g from public.savings_goals where id = p_goal_id;
  if not found then
    raise exception 'Tujuan tabungan tidak ditemukan';
  end if;
  perform public._assert_member(v_g.household_id);
  if p_amount is null or p_amount = 0 then
    raise exception 'Nominal kontribusi tidak boleh 0';
  end if;
  perform public._assert_period_open(v_g.household_id, p_date);

  -- dana benar-benar dipindah ke rekening tujuan → transaksi transfer bertipe tabungan
  if v_g.linked_account_id is not null and p_from_account_id is not null
     and p_from_account_id <> v_g.linked_account_id then
    v_txn := public._create_txn(v_g.household_id,
               case when p_amount > 0 then 'savings_contribution' else 'savings_withdrawal' end::public.txn_type,
               abs(p_amount), p_date, v_g.category_id, 'Tabungan: ' || v_g.name, p_note, null, 'goal', 'savings');
    perform public._add_leg(v_txn, v_g.household_id, p_from_account_id, -p_amount, p_date);
    perform public._add_leg(v_txn, v_g.household_id, v_g.linked_account_id, p_amount, p_date);
  end if;

  insert into public.goal_contributions (household_id, goal_id, transaction_id, amount, contribution_date, note, created_by)
  values (v_g.household_id, p_goal_id, v_txn, round(p_amount, 2), p_date, p_note, (select auth.uid()))
  returning id into v_id;

  update public.savings_goals g set status = 'achieved'
  where g.id = p_goal_id and g.status = 'active'
    and (select p.collected_amount from public.v_goal_progress p where p.goal_id = g.id) >= g.target_amount;
  return v_id;
end $$;

-- @section rpc-loans
create or replace function public.generate_loan_schedule(p_loan_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_l public.loans;
  v_r numeric;
  v_inst numeric;
  v_out numeric;
  v_int numeric;
  v_pri numeric;
  v_first date;
  k int;
begin
  select * into v_l from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Pinjaman tidak ditemukan';
  end if;
  perform public._assert_member(v_l.household_id);
  if v_l.interest_method = 'custom' then
    raise exception 'Jadwal custom diisi manual oleh pengguna';
  end if;
  if exists (select 1 from public.loan_payments where loan_id = p_loan_id) then
    raise exception 'Jadwal tidak dapat dibuat ulang setelah ada pembayaran';
  end if;

  delete from public.loan_installments where loan_id = p_loan_id;
  v_first := coalesce(v_l.first_due_date, (v_l.start_date + interval '1 month')::date);
  v_r := coalesce(v_l.annual_interest_rate, 0) / 100 / 12;
  v_out := v_l.principal_amount;

  if v_l.interest_method = 'annuity' and v_r > 0 then
    v_inst := round(v_l.principal_amount * v_r / (1 - power(1 + v_r, -v_l.tenor_months)), 0);
  end if;

  for k in 1..v_l.tenor_months loop
    if v_l.interest_method = 'annuity' and v_r > 0 then
      v_int := round(v_out * v_r, 0);
      v_pri := case when k = v_l.tenor_months then v_out else least(v_inst - v_int, v_out) end;
    elsif v_l.interest_method = 'flat' then
      v_int := round(v_l.principal_amount * v_r, 0);
      v_pri := case when k = v_l.tenor_months then v_out else round(v_l.principal_amount / v_l.tenor_months, 0) end;
    else
      v_int := 0;
      v_pri := case when k = v_l.tenor_months then v_out else round(v_l.principal_amount / v_l.tenor_months, 0) end;
    end if;
    insert into public.loan_installments (household_id, loan_id, installment_no, due_date, principal_due, interest_due)
    values (v_l.household_id, p_loan_id, k, (v_first + make_interval(months => k - 1))::date, v_pri, v_int);
    v_out := v_out - v_pri;
  end loop;
  return v_l.tenor_months;
end $$;

-- Pencairan: borrowed menambah saldo rekening (bukan income), lent mengurangi saldo (bukan expense).
create or replace function public.record_loan_disbursement(p_loan_id uuid, p_account_id uuid, p_date date,
  p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_l public.loans;
  v_id uuid;
begin
  select * into v_l from public.loans where id = p_loan_id;
  if not found then
    raise exception 'Pinjaman tidak ditemukan';
  end if;
  perform public._assert_member(v_l.household_id);
  if exists (select 1 from public.transactions t where t.loan_id = p_loan_id and not t.is_void
             and t.type in ('loan_received', 'loan_given')) then
    raise exception 'Pencairan pinjaman ini sudah tercatat';
  end if;
  v_id := public._create_txn(v_l.household_id,
            case v_l.direction when 'borrowed' then 'loan_received' else 'loan_given' end::public.txn_type,
            v_l.principal_amount, p_date, null, 'Pencairan: ' || v_l.name, p_note, null, 'loan');
  update public.transactions set loan_id = p_loan_id where id = v_id;
  perform public._add_leg(v_id, v_l.household_id, p_account_id,
            case v_l.direction when 'borrowed' then v_l.principal_amount else -v_l.principal_amount end, p_date);
  return v_id;
end $$;

create or replace function public.record_loan_payment(
  p_loan_id uuid, p_account_id uuid, p_payment_date date,
  p_principal numeric, p_interest numeric default 0,
  p_installment_id uuid default null, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_l public.loans;
  v_outstanding numeric;
  v_inst uuid := p_installment_id;
  v_total numeric := coalesce(p_principal, 0) + coalesce(p_interest, 0);
  v_txn uuid;
begin
  select * into v_l from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Pinjaman tidak ditemukan';
  end if;
  perform public._assert_member(v_l.household_id);
  if v_l.status <> 'active' then
    raise exception 'Pinjaman tidak aktif';
  end if;
  if coalesce(p_principal, 0) < 0 or coalesce(p_interest, 0) < 0 or v_total <= 0 then
    raise exception 'Nominal pokok/bunga tidak valid';
  end if;

  select s.outstanding_principal into v_outstanding from public.v_loan_summary s where s.loan_id = p_loan_id;
  if p_principal > v_outstanding then
    raise exception 'Pembayaran pokok (%) melebihi sisa pokok (%)', p_principal, v_outstanding;
  end if;

  if v_inst is null then
    select s.installment_id into v_inst from public.v_loan_installment_status s
    where s.loan_id = p_loan_id and s.status <> 'paid' order by s.installment_no limit 1;
  elsif not exists (select 1 from public.loan_installments i where i.id = v_inst and i.loan_id = p_loan_id) then
    raise exception 'Cicilan tidak cocok dengan pinjaman';
  end if;

  -- satu transaksi kas + satu catatan pembayaran (pokok dan bunga dipisah)
  v_txn := public._create_txn(v_l.household_id,
             case v_l.direction when 'borrowed' then 'loan_repayment' else 'loan_collection' end::public.txn_type,
             v_total, p_payment_date,
             case v_l.direction when 'borrowed' then v_l.installment_category_id end,
             'Cicilan: ' || v_l.name, p_note, null, 'loan',
             case v_l.direction when 'borrowed' then 'expense'::public.category_kind end);
  update public.transactions set loan_id = p_loan_id where id = v_txn;
  perform public._add_leg(v_txn, v_l.household_id, p_account_id,
            case v_l.direction when 'borrowed' then -v_total else v_total end, p_payment_date);

  insert into public.loan_payments (household_id, loan_id, installment_id, transaction_id, payment_date,
    principal_amount, interest_amount, note, created_by)
  values (v_l.household_id, p_loan_id, v_inst, v_txn, p_payment_date,
    coalesce(p_principal, 0), coalesce(p_interest, 0), p_note, (select auth.uid()));

  if v_outstanding - coalesce(p_principal, 0) = 0 then
    update public.loans set status = 'paid_off' where id = p_loan_id;
  end if;
  return v_txn;
end $$;

-- @section rpc-bills
create or replace function public.mark_bill_paid(p_occurrence_id uuid, p_account_id uuid default null,
  p_paid_amount numeric default null, p_paid_on date default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_o public.bill_occurrences;
  v_b public.recurring_bills;
  v_acc uuid;
  v_amt numeric;
  v_date date;
  v_txn uuid;
begin
  select * into v_o from public.bill_occurrences where id = p_occurrence_id for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan';
  end if;
  perform public._assert_member(v_o.household_id);
  if v_o.status <> 'unpaid' then
    raise exception 'Tagihan ini sudah berstatus %', v_o.status;
  end if;
  select * into v_b from public.recurring_bills where id = v_o.bill_id;
  v_acc  := coalesce(p_account_id, v_b.default_account_id);
  v_amt  := coalesce(p_paid_amount, v_o.amount_due);
  v_date := coalesce(p_paid_on, public.household_today(v_o.household_id));
  if v_acc is null then
    raise exception 'Pilih rekening pembayaran';
  end if;

  v_txn := public._create_txn(v_o.household_id, 'expense', v_amt, v_date, v_b.category_id,
             v_b.name, null, null, 'bill', 'expense');
  perform public._add_leg(v_txn, v_o.household_id, v_acc, -v_amt, v_date);
  update public.bill_occurrences set status = 'paid', paid_on = v_date, transaction_id = v_txn
  where id = p_occurrence_id;
  return v_txn;
end $$;

create or replace function public.skip_bill_occurrence(p_occurrence_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_hid uuid;
begin
  select household_id into v_hid from public.bill_occurrences where id = p_occurrence_id;
  perform public._assert_member(v_hid);
  update public.bill_occurrences set status = 'skipped' where id = p_occurrence_id and status = 'unpaid';
end $$;

-- @section rpc-import
create or replace function public._normalize_desc(p text)
returns text language sql immutable set search_path = '' as $$
  select upper(regexp_replace(trim(coalesce(p, '')), '\s+', ' ', 'g'));
$$;

-- Dipanggil setelah baris hasil parsing (CSV/XLSX) disimpan ke statement_import_rows.
create or replace function public.prepare_statement_import(p_import_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_imp public.statement_imports;
begin
  select * into v_imp from public.statement_imports where id = p_import_id for update;
  if not found then
    raise exception 'Import tidak ditemukan';
  end if;
  perform public._assert_member(v_imp.household_id);
  if v_imp.status not in ('draft', 'ready') then
    raise exception 'Import berstatus % tidak dapat disiapkan ulang', v_imp.status;
  end if;

  -- fingerprint = hash(rekening|tanggal|debit|kredit|deskripsi|ref) + urutan kemunculan identik di file
  with base as (
    select r.id,
           encode(sha256(convert_to(concat_ws('|', v_imp.account_id, r.transaction_date, r.debit_amount,
                   r.credit_amount, public._normalize_desc(r.description), coalesce(r.reference_number, '')), 'UTF8')), 'hex') as fp
    from public.statement_import_rows r where r.statement_import_id = p_import_id
  ), numbered as (
    select b.id, b.fp || '#' || row_number() over (partition by b.fp order by r.row_number) as fp
    from base b join public.statement_import_rows r on r.id = b.id
  )
  update public.statement_import_rows r set fingerprint = n.fp from numbered n where r.id = n.id;

  -- status duplikat
  update public.statement_import_rows r
     set duplicate_status = 'already_imported', matched_transaction_id = t.id
    from public.transactions t
   where r.statement_import_id = p_import_id and t.household_id = v_imp.household_id
     and not t.is_void and t.import_fingerprint = r.fingerprint;

  update public.statement_import_rows r
     set duplicate_status = 'possible_duplicate',
         matched_transaction_id = (
           select t.id from public.transactions t
           join public.ledger_entries le on le.transaction_id = t.id
           where le.account_id = v_imp.account_id and not t.is_void
             and abs(le.amount) = greatest(r.debit_amount, r.credit_amount)
             and sign(le.amount) = case when r.debit_amount > 0 then -1 else 1 end
             and t.transaction_date between r.transaction_date - 2 and r.transaction_date + 2
           order by abs(t.transaction_date - r.transaction_date) limit 1)
   where r.statement_import_id = p_import_id and r.duplicate_status <> 'already_imported'
     and exists (
           select 1 from public.transactions t
           join public.ledger_entries le on le.transaction_id = t.id
           where le.account_id = v_imp.account_id and not t.is_void
             and abs(le.amount) = greatest(r.debit_amount, r.credit_amount)
             and sign(le.amount) = case when r.debit_amount > 0 then -1 else 1 end
             and t.transaction_date between r.transaction_date - 2 and r.transaction_date + 2);

  -- saran kategori dari aturan kata kunci
  update public.statement_import_rows r
     set suggested_category_id = (
       select cr.category_id from public.categorization_rules cr
       where cr.household_id = v_imp.household_id and cr.is_active
         and (cr.applies_to = 'both'
              or (cr.applies_to = 'debit' and r.debit_amount > 0)
              or (cr.applies_to = 'credit' and r.credit_amount > 0))
         and case cr.match_type
               when 'equals'      then public._normalize_desc(r.description) = public._normalize_desc(cr.pattern)
               when 'starts_with' then public._normalize_desc(r.description) like public._normalize_desc(cr.pattern) || '%'
               else position(public._normalize_desc(cr.pattern) in public._normalize_desc(r.description)) > 0
             end
       order by cr.priority, length(cr.pattern) desc limit 1)
   where r.statement_import_id = p_import_id;
  update public.statement_import_rows r
     set selected_category_id = coalesce(r.selected_category_id, r.suggested_category_id)
   where r.statement_import_id = p_import_id;

  -- baris "baru" terpilih secara default; dugaan duplikat harus dipilih manual
  update public.statement_import_rows r set selected = (r.duplicate_status = 'new')
   where r.statement_import_id = p_import_id;

  update public.statement_imports set status = 'ready',
         total_rows = (select count(*) from public.statement_import_rows where statement_import_id = p_import_id)
   where id = p_import_id;

  return (select jsonb_build_object(
            'total', count(*),
            'new', count(*) filter (where duplicate_status = 'new'),
            'possible_duplicate', count(*) filter (where duplicate_status = 'possible_duplicate'),
            'already_imported', count(*) filter (where duplicate_status = 'already_imported'),
            'uncategorized', count(*) filter (where selected_category_id is null and row_kind <> 'transfer'))
          from public.statement_import_rows where statement_import_id = p_import_id);
end $$;

-- Setiap baris diproses atomik (subtransaksi). Baris gagal dicatat, baris lain tetap masuk.
create or replace function public.commit_statement_import(p_import_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_imp public.statement_imports;
  r public.statement_import_rows;
  v_kind text;
  v_amt numeric;
  v_txn uuid;
  v_ok int := 0;
  v_skip int := 0;
  v_fail int := 0;
  v_computed numeric;
begin
  select * into v_imp from public.statement_imports where id = p_import_id for update;
  if not found then
    raise exception 'Import tidak ditemukan';
  end if;
  perform public._assert_member(v_imp.household_id);
  if v_imp.status <> 'ready' then
    raise exception 'Import harus berstatus ready (sekarang %)', v_imp.status;
  end if;

  for r in select * from public.statement_import_rows
           where statement_import_id = p_import_id order by row_number
  loop
    v_kind := case when r.row_kind <> 'auto' then r.row_kind
                   when r.debit_amount > 0 then 'expense' else 'income' end;
    v_amt := greatest(r.debit_amount, r.credit_amount);

    if not r.selected or v_kind = 'ignore' then
      update public.statement_import_rows set import_status = 'skipped' where id = r.id;
      v_skip := v_skip + 1;
      continue;
    end if;

    begin
      if v_kind = 'transfer' then
        if r.transfer_account_id is null then
          raise exception 'Pilih rekening pasangan untuk transfer';
        end if;
        v_txn := public._create_txn(v_imp.household_id, 'transfer', v_amt, r.transaction_date, null,
                   r.description, null, null, 'import');
        perform public._add_leg(v_txn, v_imp.household_id, v_imp.account_id,
                  case when r.debit_amount > 0 then -v_amt else v_amt end, r.transaction_date);
        perform public._add_leg(v_txn, v_imp.household_id, r.transfer_account_id,
                  case when r.debit_amount > 0 then v_amt else -v_amt end, r.transaction_date);
      elsif v_kind = 'expense' then
        v_txn := public._create_txn(v_imp.household_id, 'expense', v_amt, r.transaction_date,
                   r.selected_category_id, r.description, null, null, 'import', 'expense');
        perform public._add_leg(v_txn, v_imp.household_id, v_imp.account_id, -v_amt, r.transaction_date);
      else
        v_txn := public._create_txn(v_imp.household_id, 'income', v_amt, r.transaction_date,
                   r.selected_category_id, r.description, null, null, 'import', 'income');
        perform public._add_leg(v_txn, v_imp.household_id, v_imp.account_id, v_amt, r.transaction_date);
      end if;
      update public.transactions set import_fingerprint = r.fingerprint where id = v_txn;
      update public.statement_import_rows set import_status = 'imported', transaction_id = v_txn, error = null
       where id = r.id;
      v_ok := v_ok + 1;
    exception
      when unique_violation then
        update public.statement_import_rows set import_status = 'failed', error = 'Transaksi ini sudah pernah diimpor'
         where id = r.id;
        v_fail := v_fail + 1;
      when others then
        update public.statement_import_rows set import_status = 'failed', error = sqlerrm where id = r.id;
        v_fail := v_fail + 1;
    end;
  end loop;

  update public.categorization_rules cr set hit_count = cr.hit_count + x.n
  from (select selected_category_id as cid, count(*) as n from public.statement_import_rows
        where statement_import_id = p_import_id and import_status = 'imported'
          and selected_category_id = suggested_category_id group by 1) x
  where cr.household_id = v_imp.household_id and cr.category_id = x.cid;

  update public.statement_imports
     set status = 'committed', committed_at = now(),
         imported_rows = v_ok, skipped_rows = v_skip, failed_rows = v_fail
   where id = p_import_id;

  if v_imp.statement_end is not null then
    v_computed := public._account_balance(v_imp.account_id, v_imp.statement_end);
  end if;

  return jsonb_build_object(
    'imported', v_ok, 'skipped', v_skip, 'failed', v_fail,
    'statement_closing_balance', v_imp.statement_closing_balance,
    'computed_balance', v_computed,
    'difference', case when v_imp.statement_closing_balance is not null
                       then v_imp.statement_closing_balance - v_computed end);
end $$;

-- @section rpc-vault
-- Dipanggil Cloudflare Worker dengan JWT pengguna (bukan service role) sehingga RLS tetap berlaku.
-- Akses vault = anggota household yang sedang login (tanpa MFA, tanpa peran).
create or replace function public._assert_vault_access(p_household_id uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._assert_member(p_household_id);
end $$;

create or replace function public.vault_begin_upload(
  p_household_id uuid, p_document_id uuid default null, p_title text default null,
  p_doc_type public.document_type default 'lainnya', p_folder_id uuid default null,
  p_original_filename text default null)
returns table (document_id uuid, version_id uuid, version_no integer, object_key text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_doc uuid := p_document_id;
  v_ver uuid := gen_random_uuid();
  v_no int;
  v_key text;
begin
  perform public._assert_vault_access(p_household_id);
  if v_doc is null then
    insert into public.documents (household_id, folder_id, title, doc_type, created_by)
    values (p_household_id, p_folder_id, p_title, p_doc_type, (select auth.uid()))
    returning id into v_doc;
  elsif not exists (select 1 from public.documents d
                    where d.id = v_doc and d.household_id = p_household_id and d.deleted_at is null) then
    raise exception 'Dokumen tidak ditemukan';
  end if;

  select coalesce(max(v.version_no), 0) + 1 into v_no from public.document_versions v where v.document_id = v_doc;
  v_key := 'hh/' || p_household_id || '/doc/' || v_doc || '/' || v_ver;
  insert into public.document_versions (id, household_id, document_id, version_no, object_key,
    original_filename, uploaded_by)
  values (v_ver, p_household_id, v_doc, v_no, v_key, p_original_filename, (select auth.uid()));
  return query select v_doc, v_ver, v_no, v_key;
end $$;

create or replace function public.vault_complete_upload(p_version_id uuid, p_mime_type text,
  p_size_bytes bigint, p_sha256_hex text, p_enc_iv text, p_enc_wrapped_dek text, p_kek_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_v public.document_versions;
begin
  select * into v_v from public.document_versions where id = p_version_id for update;
  if not found then
    raise exception 'Versi dokumen tidak ditemukan';
  end if;
  perform public._assert_vault_access(v_v.household_id);
  if v_v.status <> 'pending' then
    raise exception 'Versi ini sudah diproses';
  end if;
  if p_mime_type not in ('application/pdf', 'image/jpeg', 'image/png') then
    raise exception 'Tipe file tidak didukung';
  end if;
  if p_size_bytes <= 0 or p_size_bytes > 20 * 1024 * 1024 then
    raise exception 'Ukuran file maksimal 20 MB';
  end if;
  update public.document_versions
     set status = 'ready', mime_type = p_mime_type, size_bytes = p_size_bytes, sha256_hex = p_sha256_hex,
         enc_iv = p_enc_iv, enc_wrapped_dek = p_enc_wrapped_dek, kek_id = p_kek_id, completed_at = now()
   where id = p_version_id;
  update public.documents set current_version_id = p_version_id where id = v_v.document_id;
end $$;

create or replace function public.vault_authorize_download(p_version_id uuid)
returns table (object_key text, mime_type text, original_filename text,
               enc_iv text, enc_wrapped_dek text, kek_id text, sha256_hex text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_v public.document_versions;
begin
  select * into v_v from public.document_versions where id = p_version_id;
  if not found or v_v.status <> 'ready' then
    raise exception 'Dokumen tidak tersedia';
  end if;
  perform public._assert_vault_access(v_v.household_id);
  insert into public.audit_logs (household_id, actor_user_id, action, table_name, record_id)
  values (v_v.household_id, (select auth.uid()), 'document.download', 'document_versions', v_v.id::text);
  return query select v_v.object_key, v_v.mime_type, v_v.original_filename,
                      v_v.enc_iv, v_v.enc_wrapped_dek, v_v.kek_id, v_v.sha256_hex;
end $$;

-- @section analytics
-- Pengeluaran wajib bulanan: rata-rata realisasi 3 periode tertutup terakhir; fallback ke rencana periode aktif.
create or replace function public._monthly_essential(p_household_id uuid,
  out amount numeric, out basis text, out periods_used int)
language plpgsql stable security definer set search_path = '' as $$
begin
  with closed as (
    select p.id from public.budget_periods p
    where p.household_id = p_household_id and p.status = 'closed'
      and exists (select 1 from public.transactions t where t.budget_period_id = p.id and not t.is_void)
    order by p.end_date desc limit 3
  ), spend as (
    select cp.id,
           coalesce(sum(s.spent) filter (where coalesce(pc.is_essential, c.is_essential)), 0) as total
    from closed cp
    left join public.v_category_spend s on s.budget_period_id = cp.id
    left join public.categories c on c.id = s.category_id
    left join public.categories pc on pc.id = c.parent_id
    group by cp.id
  )
  select round(avg(total), 0), count(*) into amount, periods_used from spend;

  if periods_used > 0 then
    basis := 'actual_closed_periods';
    return;
  end if;

  select sum(a.planned_amount) into amount
  from public.budget_allocations a
  join public.budget_periods p on p.id = a.budget_period_id
  join public.categories c on c.id = a.category_id
  where p.household_id = p_household_id and p.status <> 'closed'
    and public.household_today(p_household_id) between p.start_date and p.end_date
    and c.parent_id is null and c.is_essential;
  basis := case when amount is null then 'insufficient_data' else 'planned_current_period' end;
  periods_used := 0;
end $$;

create or replace function public._emergency_fund_status(p_household_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_me record;
  v_target_months int;
  v_fund numeric;
  v_goal uuid;
  v_avg_contrib numeric;
  v_gap numeric;
begin
  select * into v_me from public._monthly_essential(p_household_id);
  select emergency_target_months into v_target_months from public.households where id = p_household_id;
  select gp.goal_id, gp.collected_amount into v_goal, v_fund
  from public.v_goal_progress gp
  where gp.household_id = p_household_id and gp.goal_type = 'emergency_fund' and gp.status <> 'archived';

  select coalesce(sum(gc.amount), 0) / 3 into v_avg_contrib
  from public.goal_contributions gc left join public.transactions t on t.id = gc.transaction_id
  where gc.goal_id = v_goal and (t.id is null or not t.is_void)
    and gc.contribution_date > public.household_today(p_household_id) - 90;

  v_gap := case when v_me.amount is not null then greatest(v_me.amount * v_target_months - coalesce(v_fund, 0), 0) end;

  return jsonb_build_object(
    'monthly_essential', v_me.amount,
    'basis', v_me.basis,
    'periods_used', v_me.periods_used,
    'target_months', v_target_months,
    'targets', case when v_me.amount is not null then jsonb_build_object(
                 '6', v_me.amount * 6, '9', v_me.amount * 9, '12', v_me.amount * 12) end,
    'emergency_goal_id', v_goal,
    'current_fund', v_fund,
    'coverage_months', case when v_me.amount > 0 and v_goal is not null then round(coalesce(v_fund, 0) / v_me.amount, 2) end,
    'progress_pct', case when v_me.amount > 0 and v_goal is not null
                         then round(100 * coalesce(v_fund, 0) / (v_me.amount * v_target_months), 1) end,
    'gap', v_gap,
    'avg_monthly_contribution_90d', round(v_avg_contrib, 0),
    'months_to_target', case when v_gap = 0 then 0
                             when v_avg_contrib > 0 then ceil(v_gap / v_avg_contrib)::int end);
end $$;

create or replace function public.emergency_fund_status(p_household_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._assert_member(p_household_id);
  return public._emergency_fund_status(p_household_id);
end $$;

create or replace function public._net_worth(p_household_id uuid, p_as_of date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_acc jsonb;
  v_phys jsonb;
  v_loans jsonb;
  v_acc_assets numeric;
  v_acc_liab numeric;
  v_phys_total numeric;
  v_recv numeric;
  v_pay numeric;
begin
  with bal as (
    select a.id, a.name, a.account_type, public._account_balance(a.id, p_as_of) as balance
    from public.accounts a
    where a.household_id = p_household_id and a.include_in_net_worth and a.opening_balance_date <= p_as_of
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'type', account_type, 'balance', balance)), '[]'),
         coalesce(sum(balance) filter (where balance > 0), 0),
         coalesce(sum(-balance) filter (where balance < 0), 0)    -- kartu kredit / overdraft = kewajiban
    into v_acc, v_acc_assets, v_acc_liab
  from bal;

  with val as (
    select a.asset_type, (select v.value from public.asset_valuations v
                          where v.asset_id = a.id and v.valued_on <= p_as_of
                          order by v.valued_on desc limit 1) as value
    from public.assets a
    where a.household_id = p_household_id and a.include_in_net_worth and not a.is_archived
  )
  select coalesce(jsonb_object_agg(asset_type, total), '{}'), coalesce(sum(total), 0) into v_phys, v_phys_total
  from (select asset_type, sum(value) as total from val where value is not null group by asset_type) x;

  with o as (
    select l.id, l.name, l.direction,
           l.principal_amount - coalesce((
             select sum(lp.principal_amount) from public.loan_payments lp
             join public.transactions t on t.id = lp.transaction_id
             where lp.loan_id = l.id and not t.is_void and lp.payment_date <= p_as_of), 0) as outstanding
    from public.loans l
    where l.household_id = p_household_id and l.status <> 'archived' and l.start_date <= p_as_of
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'direction', direction, 'outstanding', outstanding))
                  filter (where outstanding > 0), '[]'),
         coalesce(sum(outstanding) filter (where direction = 'lent'), 0),
         coalesce(sum(outstanding) filter (where direction = 'borrowed'), 0)
    into v_loans, v_recv, v_pay
  from o;

  return jsonb_build_object(
    'as_of', p_as_of,
    'total_assets', v_acc_assets + v_phys_total + v_recv,
    'total_liabilities', v_acc_liab + v_pay,
    'net_worth', (v_acc_assets + v_phys_total + v_recv) - (v_acc_liab + v_pay),
    'breakdown', jsonb_build_object(
      'accounts_and_cash', v_acc_assets,
      'physical_assets', v_phys,
      'receivables', v_recv,
      'loans_payable', v_pay,
      'credit_and_overdraft', v_acc_liab,
      'accounts', v_acc,
      'loans', v_loans));
end $$;

create or replace function public.net_worth(p_household_id uuid, p_as_of date default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._assert_member(p_household_id);
  return public._net_worth(p_household_id, coalesce(p_as_of, public.household_today(p_household_id)));
end $$;

-- Financial Health Score v1. Indikator tanpa data → null (tidak dihitung nol).
create or replace function public._compute_financial_health(p_period_id uuid, p_persist boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_p public.budget_periods;
  v_income numeric;
  v_saved numeric;
  v_essential numeric;
  v_debt_due numeric;
  v_bills_total int;
  v_bills_ontime int;
  v_ef jsonb;
  s_save numeric; s_exp numeric; s_ef numeric; s_debt numeric; s_bill numeric;
  v_wsum numeric := 0;
  v_score numeric := 0;
  v_avail int := 0;
  v_label text;
  v_ind jsonb;
begin
  select * into v_p from public.budget_periods where id = p_period_id;
  select total_income, total_saved into v_income, v_saved from public.v_period_summary where budget_period_id = p_period_id;

  select coalesce(sum(s.spent), 0) into v_essential
  from public.v_category_spend s
  join public.categories c on c.id = s.category_id
  left join public.categories pc on pc.id = c.parent_id
  where s.budget_period_id = p_period_id and coalesce(pc.is_essential, c.is_essential);

  select coalesce(sum(i.principal_due + i.interest_due), 0) into v_debt_due
  from public.loan_installments i join public.loans l on l.id = i.loan_id
  where i.household_id = v_p.household_id and l.direction = 'borrowed' and l.status <> 'archived'
    and i.due_date between v_p.start_date and v_p.end_date;

  select count(*), count(*) filter (where o.status = 'paid' and o.paid_on <= o.due_date)
    into v_bills_total, v_bills_ontime
  from public.bill_occurrences o
  where o.household_id = v_p.household_id and o.status <> 'skipped'
    and o.due_date between v_p.start_date and least(v_p.end_date, public.household_today(v_p.household_id));

  v_ef := public._emergency_fund_status(v_p.household_id);

  if v_income > 0 then
    s_save := least(100, greatest(0, (v_saved / v_income) / 0.20 * 100));                 -- 20% = skor penuh
    s_exp  := least(100, greatest(0, (0.90 - v_essential / v_income) / (0.90 - 0.50) * 100));  -- ≤50% penuh, ≥90% nol
    s_debt := least(100, greatest(0, (0.40 - v_debt_due / v_income) / (0.40 - 0.10) * 100));    -- ≤10% penuh, ≥40% nol
  end if;
  if (v_ef ->> 'coverage_months') is not null then
    s_ef := least(100, (v_ef ->> 'coverage_months')::numeric / 6 * 100);                  -- 6 bulan = skor penuh
  end if;
  if v_bills_total > 0 then
    s_bill := 100.0 * v_bills_ontime / v_bills_total;
  end if;

  if s_save is not null then v_score := v_score + 0.20 * s_save; v_wsum := v_wsum + 0.20; v_avail := v_avail + 1; end if;
  if s_exp  is not null then v_score := v_score + 0.20 * s_exp;  v_wsum := v_wsum + 0.20; v_avail := v_avail + 1; end if;
  if s_ef   is not null then v_score := v_score + 0.25 * s_ef;   v_wsum := v_wsum + 0.25; v_avail := v_avail + 1; end if;
  if s_debt is not null then v_score := v_score + 0.20 * s_debt; v_wsum := v_wsum + 0.20; v_avail := v_avail + 1; end if;
  if s_bill is not null then v_score := v_score + 0.15 * s_bill; v_wsum := v_wsum + 0.15; v_avail := v_avail + 1; end if;

  -- skor total hanya ditampilkan bila indikator yang tersedia mewakili ≥ 60% bobot
  if v_wsum >= 0.60 then
    v_score := round(v_score / v_wsum, 0);
    v_label := case when v_score >= 80 then 'Sehat' when v_score >= 60 then 'Cukup'
                    when v_score >= 40 then 'Perlu perhatian' else 'Rentan' end;
  else
    v_score := null;
    v_label := 'Data belum cukup';
  end if;

  v_ind := jsonb_build_object(
    'saving_ratio',      jsonb_build_object('weight', 0.20, 'score', round(s_save, 0), 'value', case when v_income > 0 then round(v_saved / v_income, 4) end),
    'expense_ratio',     jsonb_build_object('weight', 0.20, 'score', round(s_exp, 0),  'value', case when v_income > 0 then round(v_essential / v_income, 4) end),
    'emergency_fund',    jsonb_build_object('weight', 0.25, 'score', round(s_ef, 0),   'value', v_ef -> 'coverage_months'),
    'debt_burden',       jsonb_build_object('weight', 0.20, 'score', round(s_debt, 0), 'value', case when v_income > 0 then round(v_debt_due / v_income, 4) end),
    'bill_consistency',  jsonb_build_object('weight', 0.15, 'score', round(s_bill, 0), 'value', case when v_bills_total > 0 then round(v_bills_ontime::numeric / v_bills_total, 4) end));

  if p_persist then
    insert into public.financial_health_snapshots (household_id, budget_period_id, score, label, indicators,
      indicators_available, formula_version)
    values (v_p.household_id, p_period_id, v_score, v_label, v_ind, v_avail, 'v1')
    on conflict (budget_period_id, formula_version) do update
      set score = excluded.score, label = excluded.label, indicators = excluded.indicators,
          indicators_available = excluded.indicators_available, computed_at = now();
  end if;

  return jsonb_build_object('score', v_score, 'label', v_label, 'indicators_available', v_avail,
                            'formula_version', 'v1', 'indicators', v_ind);
end $$;

create or replace function public.financial_health(p_period_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_hid uuid;
begin
  select household_id into v_hid from public.budget_periods where id = p_period_id;
  perform public._assert_member(v_hid);
  return public._compute_financial_health(p_period_id, false);
end $$;

-- Cash Flow Forecast: perkiraan saldo likuid sampai p_until (default akhir periode berjalan).
create or replace function public.forecast_cash_flow(p_household_id uuid, p_until date default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date;
  v_until date;
  v_days int;
  v_start numeric;
  v_income numeric;
  v_bills numeric;
  v_loans numeric;
  v_var_avg numeric;
  v_var_min numeric;
  v_var_max numeric;
  v_first date;
  v_conf text;
begin
  perform public._assert_member(p_household_id);
  v_today := public.household_today(p_household_id);
  v_until := coalesce(p_until, (select p.end_date from public.budget_periods p
                                where p.household_id = p_household_id and v_today between p.start_date and p.end_date),
                      (date_trunc('month', v_today) + interval '1 month - 1 day')::date);
  v_days := greatest(v_until - v_today, 0);

  select coalesce(sum(b.current_balance), 0) into v_start
  from public.v_account_balances b
  where b.household_id = p_household_id and b.is_active and b.account_type in ('bank', 'e_wallet', 'cash', 'other');

  -- pemasukan rutin yang dijadwalkan setelah hari ini
  select coalesce(sum(ri.amount), 0) into v_income
  from public.recurring_incomes ri
  cross join lateral generate_series(0, 400) k
  where ri.household_id = p_household_id and ri.is_active
    and (ri.anchor_date + case ri.frequency when 'weekly' then make_interval(days => 7 * ri.interval_count * k)
                                            when 'monthly' then make_interval(months => ri.interval_count * k)
                                            when 'quarterly' then make_interval(months => 3 * ri.interval_count * k)
                                            else make_interval(years => ri.interval_count * k) end)::date
        between v_today + 1 and least(v_until, coalesce(ri.ends_on, v_until));

  select coalesce(sum(o.amount_due), 0) into v_bills
  from public.bill_occurrences o
  where o.household_id = p_household_id and o.status = 'unpaid' and o.due_date <= v_until;

  select coalesce(sum(s.total_due - s.total_paid), 0) into v_loans
  from public.v_loan_installment_status s join public.loans l on l.id = s.loan_id
  where s.household_id = p_household_id and l.direction = 'borrowed' and l.status = 'active'
    and s.status <> 'paid' and s.due_date <= v_until;

  -- pengeluaran variabel (bukan tagihan/cicilan): 3 jendela 30 hari terakhir
  with w as (
    select k, coalesce(sum(t.amount), 0) as total
    from generate_series(0, 2) k
    left join public.transactions t
      on t.household_id = p_household_id and not t.is_void and t.type = 'expense' and t.source <> 'bill'
     and t.transaction_date > v_today - 30 * (k + 1) and t.transaction_date <= v_today - 30 * k
    group by k
  )
  select avg(total), min(total), max(total) into v_var_avg, v_var_min, v_var_max from w;

  select min(t.transaction_date) into v_first from public.transactions t
  where t.household_id = p_household_id and not t.is_void;
  v_conf := case when v_first is null or v_first > v_today - 60 then 'low'
                 when v_first > v_today - 90 then 'medium' else 'high' end;

  return jsonb_build_object(
    'as_of', v_today, 'until', v_until, 'days', v_days,
    'starting_liquid_balance', v_start,
    'expected_income', v_income,
    'upcoming_bills', v_bills,
    'loan_installments', v_loans,
    'variable_spending_estimate', round(v_var_avg * v_days / 30, 0),
    'estimated_end_balance', round(v_start + v_income - v_bills - v_loans - v_var_avg * v_days / 30, 0),
    'range', jsonb_build_object(
      'low',  round(v_start + v_income - v_bills - v_loans - v_var_max * v_days / 30, 0),
      'high', round(v_start + v_income - v_bills - v_loans - v_var_min * v_days / 30, 0)),
    'confidence', v_conf,
    'assumptions', jsonb_build_array(
      'Saldo awal = rekening bank, e-wallet, dan tunai yang aktif',
      'Pemasukan rutin yang dijadwalkan setelah hari ini dianggap belum diterima',
      'Tagihan dan cicilan yang belum dibayar sampai tanggal akhir dibayar penuh',
      'Pengeluaran variabel mengikuti rata-rata 3 x 30 hari terakhir; rentang memakai bulan termurah dan termahal'));
end $$;

-- @section jobs
-- Dijalankan pg_cron sebagai postgres. Tidak diberi EXECUTE untuk role authenticated.
create or replace function public.ensure_budget_periods()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  h record;
  b record;
  n int := 0;
begin
  for h in select id, period_start_day, timezone from public.households loop
    select * into b from public.period_bounds(h.period_start_day, (now() at time zone h.timezone)::date);
    if not exists (select 1 from public.budget_periods p
                   where p.household_id = h.id
                     and daterange(p.start_date, p.end_date, '[]') && daterange(b.period_start, b.period_end, '[]')) then
      insert into public.budget_periods (household_id, name, start_date, end_date, status)
      values (h.id, to_char(b.period_start, 'YYYY-MM'), b.period_start, b.period_end, 'active');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

create or replace function public.generate_bill_occurrences(p_horizon_days int default 60)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  b record;
  v_today date;
  v_step interval;
  v_date date;
  k int;
  n int := 0;
  v_rows int;
begin
  for b in select rb.*, h.timezone from public.recurring_bills rb
           join public.households h on h.id = rb.household_id where rb.is_active loop
    v_today := (now() at time zone b.timezone)::date;
    v_step := case b.frequency when 'weekly' then make_interval(days => 7 * b.interval_count)
                               when 'monthly' then make_interval(months => b.interval_count)
                               when 'quarterly' then make_interval(months => 3 * b.interval_count)
                               else make_interval(years => b.interval_count) end;
    k := 0;
    loop
      v_date := (b.anchor_date + v_step * k)::date;   -- dihitung dari anchor agar tanggal 31 tidak bergeser
      exit when v_date > v_today + p_horizon_days or (b.ends_on is not null and v_date > b.ends_on) or k > 2000;
      if v_date >= v_today - 31 then
        insert into public.bill_occurrences (household_id, bill_id, due_date, amount_due)
        values (b.household_id, b.id, v_date, b.amount)
        on conflict (bill_id, due_date) do nothing;
        get diagnostics v_rows = row_count;
        n := n + v_rows;
      end if;
      k := k + 1;
    end loop;
  end loop;
  return n;
end $$;

create or replace function public.queue_due_reminders()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  n int := 0;
  v_rows int;
begin
  -- tagihan & langganan
  insert into public.notifications (household_id, user_id, kind, title, body, ref_table, ref_id, dedupe_key)
  select o.household_id, m.user_id, 'bill_due',
         case when d.days_left = 0 then 'Jatuh tempo hari ini: ' || b.name
              else b.name || ' jatuh tempo ' || d.days_left || ' hari lagi' end,
         public.format_idr(o.amount_due) || ' · ' || to_char(o.due_date, 'DD-MM-YYYY'),
         'bill_occurrences', o.id, 'bill:' || o.id || ':' || d.days_left
  from public.bill_occurrences o
  join public.recurring_bills b on b.id = o.bill_id
  join public.household_members m on m.household_id = o.household_id
  cross join lateral (select o.due_date - public.household_today(o.household_id) as days_left) d
  where o.status = 'unpaid' and d.days_left = any (b.remind_days_before)
  on conflict (user_id, dedupe_key, channel) do nothing;
  get diagnostics v_rows = row_count; n := n + v_rows;

  -- cicilan pinjaman (H-3, H-1, hari H)
  insert into public.notifications (household_id, user_id, kind, title, body, ref_table, ref_id, dedupe_key)
  select s.household_id, m.user_id, 'loan_due',
         'Cicilan ' || l.name || case when d.days_left = 0 then ' jatuh tempo hari ini'
                                      else ' jatuh tempo ' || d.days_left || ' hari lagi' end,
         public.format_idr(s.total_due - s.total_paid),
         'loan_installments', s.installment_id, 'loan:' || s.installment_id || ':' || d.days_left
  from public.v_loan_installment_status s
  join public.loans l on l.id = s.loan_id
  join public.household_members m on m.household_id = s.household_id
  cross join lateral (select s.due_date - public.household_today(s.household_id) as days_left) d
  where l.status = 'active' and l.direction = 'borrowed' and s.status <> 'paid' and d.days_left in (3, 1, 0)
  on conflict (user_id, dedupe_key, channel) do nothing;
  get diagnostics v_rows = row_count; n := n + v_rows;

  -- masa berlaku dokumen (STNK, polis, paspor, ...)
  insert into public.notifications (household_id, user_id, kind, title, body, ref_table, ref_id, dedupe_key)
  select doc.household_id, m.user_id, 'document_expiry',
         'Dokumen di Vault berakhir dalam ' || d.days_left || ' hari',   -- judul dokumen tidak ditampilkan
         'Buka Document Vault untuk melihat detailnya',
         'documents', doc.id, 'doc:' || doc.id || ':' || d.days_left
  from public.documents doc
  join public.household_members m on m.household_id = doc.household_id
  cross join lateral (select doc.expires_on - public.household_today(doc.household_id) as days_left) d
  where doc.deleted_at is null and doc.expires_on is not null and d.days_left = any (doc.remind_days_before)
  on conflict (user_id, dedupe_key, channel) do nothing;
  get diagnostics v_rows = row_count; n := n + v_rows;

  return n;
end $$;

-- Default: posisi akhir hari kemarin (dijalankan tanggal 1 → posisi akhir bulan sebelumnya).
create or replace function public.snapshot_net_worth_all(p_as_of date default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  h record;
  v jsonb;
  n int := 0;
begin
  for h in select id from public.households loop
    v := public._net_worth(h.id, coalesce(p_as_of, public.household_today(h.id) - 1));
    insert into public.net_worth_snapshots (household_id, snapshot_date, total_assets, total_liabilities, net_worth, breakdown)
    values (h.id, (v ->> 'as_of')::date, (v ->> 'total_assets')::numeric, (v ->> 'total_liabilities')::numeric,
            (v ->> 'net_worth')::numeric, v -> 'breakdown')
    on conflict (household_id, snapshot_date) do update
      set total_assets = excluded.total_assets, total_liabilities = excluded.total_liabilities,
          net_worth = excluded.net_worth, breakdown = excluded.breakdown;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Upload yang tidak selesai dalam 1 jam ditandai rejected; Worker cron menghapus objek R2-nya.
create or replace function public.expire_pending_uploads()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  update public.document_versions set status = 'rejected'
  where status = 'pending' and created_at < now() - interval '1 hour';
  get diagnostics n = row_count;
  return n;
end $$;

-- @section triggers
create or replace function public.tg_categories_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_parent public.categories;
begin
  if new.parent_id is not null then
    select * into v_parent from public.categories where id = new.parent_id;
    if v_parent.parent_id is not null then
      raise exception 'Subkategori hanya boleh satu tingkat di bawah kategori induk';
    end if;
    if v_parent.kind <> new.kind then
      raise exception 'Subkategori harus sejenis dengan kategori induknya';
    end if;
    if tg_op = 'UPDATE' and exists (select 1 from public.categories c where c.parent_id = new.id) then
      raise exception 'Kategori yang memiliki subkategori tidak dapat dijadikan subkategori';
    end if;
  end if;
  return new;
end $$;

create or replace function public.tg_allocation_rules_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_total numeric;
begin
  if exists (select 1 from public.categories c
             where c.id = new.category_id and (c.parent_id is not null or c.kind = 'income')) then
    raise exception 'Aturan alokasi hanya untuk kategori induk bertipe pengeluaran atau tabungan';
  end if;
  if new.is_active and new.method = 'percentage' then
    select coalesce(sum(r.value), 0) into v_total
    from public.allocation_rules r
    where r.household_id = new.household_id and r.is_active and r.method = 'percentage' and r.id <> new.id
      and daterange(r.effective_from, r.effective_to, '[]') && daterange(new.effective_from, new.effective_to, '[]');
    if v_total + new.value > 100 then
      raise exception 'Total persentase alokasi menjadi % persen (maksimal 100 persen)', v_total + new.value;
    end if;
  end if;
  return new;
end $$;

create or replace function public.tg_guard_closed_period()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;   -- penghapusan berantai (mis. household dihapus) tidak diblokir
  end if;
  if tg_table_name = 'transactions' then
    if tg_op = 'UPDATE' then
      perform public._assert_period_open(old.household_id, old.transaction_date);
    end if;
    perform public._assert_period_open(new.household_id, new.transaction_date);
  elsif exists (select 1 from public.budget_periods p
                where p.id = coalesce(new.budget_period_id, old.budget_period_id) and p.status = 'closed') then
    raise exception 'Alokasi pada periode yang sudah ditutup tidak dapat diubah';
  end if;
  return coalesce(new, old);
end $$;

create or replace function public.tg_budget_periods_status()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'closed' and new.status <> 'closed' then
    raise exception 'Periode yang sudah ditutup tidak dapat dibuka kembali; gunakan transaksi penyesuaian';
  end if;
  if old.status <> 'closed' and new.status = 'closed' then
    new.closed_at := now();
    new.closed_by := (select auth.uid());
  end if;
  return new;
end $$;

-- Transaksi yang dibuat sebelum periodenya ada akan ditautkan saat periode dibuat.
create or replace function public.tg_budget_periods_backfill()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.transactions t set budget_period_id = new.id
  where t.household_id = new.household_id and t.budget_period_id is null
    and t.transaction_date between new.start_date and new.end_date;
  return new;
end $$;

create or replace function public.tg_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.tg_handle_new_user();
create trigger categories_guard before insert or update on public.categories
  for each row execute function public.tg_categories_guard();
create trigger allocation_rules_guard before insert or update on public.allocation_rules
  for each row execute function public.tg_allocation_rules_guard();
create trigger transactions_closed_guard before insert or update on public.transactions
  for each row execute function public.tg_guard_closed_period();
create trigger budget_allocations_closed_guard before insert or update or delete on public.budget_allocations
  for each row execute function public.tg_guard_closed_period();
create trigger budget_periods_status before update of status on public.budget_periods
  for each row execute function public.tg_budget_periods_status();
create trigger budget_periods_backfill after insert on public.budget_periods
  for each row execute function public.tg_budget_periods_backfill();

do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'households', 'accounts', 'categories', 'allocation_rules',
      'budget_allocations', 'transactions', 'savings_goals', 'loans', 'recurring_bills',
      'recurring_incomes', 'documents', 'assets'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.tg_set_updated_at()',
                   t || '_updated_at', t);
  end loop;
  foreach t in array array['household_members', 'accounts', 'categories', 'allocation_rules', 'budget_periods',
      'budget_allocations', 'transactions', 'savings_goals', 'loans', 'loan_payments', 'recurring_bills',
      'documents', 'document_versions', 'assets', 'asset_valuations'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.tg_audit_row()',
                   t || '_audit', t);
  end loop;
end $$;

-- @section rls
-- Pola 1: anggota household boleh membaca & menulis langsung (data perencanaan, bukan mutasi uang).
do $$
declare
  t text;
begin
  foreach t in array array['accounts', 'categories', 'allocation_rules', 'budget_periods', 'budget_allocations',
      'savings_goals', 'loans', 'loan_installments', 'recurring_bills', 'recurring_incomes',
      'statement_imports', 'statement_import_rows', 'categorization_rules', 'assets', 'asset_valuations',
      'asset_maintenance_logs', 'document_folders', 'transaction_attachments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated
                      using (public.is_household_member(household_id))
                      with check (public.is_household_member(household_id))', t || '_member_rw', t);
  end loop;

  -- Pola 2: hanya baca; penulisan wajib lewat fungsi RPC agar ledger konsisten.
  foreach t in array array['transactions', 'ledger_entries', 'goal_contributions', 'loan_payments',
      'bill_occurrences', 'net_worth_snapshots', 'financial_health_snapshots', 'audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated
                      using (public.is_household_member(household_id))', t || '_member_read', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or exists (
    select 1 from public.household_members a
    join public.household_members b on b.household_id = a.household_id
    where a.user_id = (select auth.uid()) and b.user_id = profiles.id));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table public.households enable row level security;
create policy households_read on public.households for select to authenticated
  using (public.is_household_member(id));
create policy households_update_member on public.households for update to authenticated
  using (public.is_household_member(id)) with check (public.is_household_member(id));
create policy households_delete_member on public.households for delete to authenticated
  using (public.is_household_member(id));

alter table public.household_members enable row level security;
create policy members_read on public.household_members for select to authenticated
  using (public.is_household_member(household_id));


-- Document Vault: cukup anggota household. Tidak ada MFA dan tidak ada hak akses per dokumen.
alter table public.documents enable row level security;
create policy documents_member_rw on public.documents for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

alter table public.document_versions enable row level security;
create policy document_versions_member_read on public.document_versions for select to authenticated
  using (public.is_household_member(household_id));

alter table public.notifications enable row level security;
create policy notifications_own_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_own_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- @section grants
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

grant execute on function
  public.is_household_member(uuid),
  public.household_today(uuid), public.period_bounds(smallint, date), public.format_idr(numeric),
  public.create_household(text, text),
  public.post_transaction(uuid, public.txn_type, numeric, date, uuid, uuid, uuid, text, text, uuid, uuid),
  public.post_balance_adjustment(uuid, numeric, date, text), public.void_transaction(uuid, text),
  public.allocate_budget_period(uuid, text), public.close_budget_period(uuid),
  public.contribute_to_goal(uuid, numeric, date, uuid, text),
  public.generate_loan_schedule(uuid), public.record_loan_disbursement(uuid, uuid, date, text),
  public.record_loan_payment(uuid, uuid, date, numeric, numeric, uuid, text),
  public.mark_bill_paid(uuid, uuid, numeric, date), public.skip_bill_occurrence(uuid),
  public.prepare_statement_import(uuid), public.commit_statement_import(uuid),
  public.vault_begin_upload(uuid, uuid, text, public.document_type, uuid, text),
  public.vault_complete_upload(uuid, text, bigint, text, text, text, text),
  public.vault_authorize_download(uuid),
  public.emergency_fund_status(uuid), public.net_worth(uuid, date), public.financial_health(uuid),
  public.forecast_cash_flow(uuid, date)
to authenticated;

-- @section cron
-- Jadwal dalam UTC (WIB = UTC+7). Dilewati otomatis bila pg_cron belum aktif.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('ensure-budget-periods',    '5 17 * * *',  'select public.ensure_budget_periods()');
    perform cron.schedule('generate-bill-occurrences', '10 17 * * *', 'select public.generate_bill_occurrences(60)');
    perform cron.schedule('queue-due-reminders',      '0 0 * * *',   'select public.queue_due_reminders()');
    perform cron.schedule('snapshot-net-worth',       '30 17 * * *',
      $c$select public.snapshot_net_worth_all()
         where extract(day from now() at time zone 'Asia/Jakarta') = 1$c$);
    perform cron.schedule('expire-pending-uploads',   '15 * * * *',  'select public.expire_pending_uploads()');
    -- Pengiriman email notifikasi: pg_net memanggil Edge Function setiap 15 menit.
    -- URL & service key disimpan di Supabase Vault, bukan di kode.
    perform cron.schedule('dispatch-notifications', '*/15 * * * *', $c$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-notifications',
        headers := jsonb_build_object('Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'notifications_cron_secret')),
        body := '{}'::jsonb)$c$);
  end if;
end $$;


-- =====================================================================
-- PERUBAHAN SETELAH IMPLEMENTASI (Desember 2026)
-- Sumber kebenaran: supabase/migrations/. Bagian di bawah adalah salinan
-- migrasi tambahan agar dokumen skema ini tetap lengkap. Ringkasan: docs/IMPLEMENTATION.md
-- =====================================================================

-- @section mvp-support  (supabase/migrations/20261217000100_mvp_support.sql)

create or replace function public.ensure_current_period(p_household_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_h public.households;
  v_today date;
  b record;
  v_id uuid;
begin
  perform public._assert_member(p_household_id);
  select * into v_h from public.households where id = p_household_id;
  v_today := (now() at time zone v_h.timezone)::date;

  select p.id into v_id from public.budget_periods p
  where p.household_id = p_household_id and v_today between p.start_date and p.end_date;
  if found then
    return v_id;
  end if;

  select * into b from public.period_bounds(v_h.period_start_day, v_today);
  -- Jika tanggal mulai periode diubah, periode baru dipotong agar tidak tumpang tindih dengan periode lama.
  select greatest(b.period_start, coalesce(max(p.end_date) + 1, b.period_start)) into b.period_start
  from public.budget_periods p
  where p.household_id = p_household_id and p.end_date >= b.period_start and p.start_date <= v_today;

  insert into public.budget_periods (household_id, name, start_date, end_date, status)
  values (p_household_id, to_char(b.period_start, 'YYYY-MM'), b.period_start, b.period_end, 'active')
  returning id into v_id;
  return v_id;
end $$;

create view public.v_household_totals with (security_invoker = true) as
select h.id as household_id,
       coalesce(sum(b.current_balance) filter (where b.is_active), 0) as total_balance,
       count(b.account_id) filter (where b.is_active)                 as active_accounts
from public.households h
left join public.v_account_balances b on b.household_id = h.id
group by h.id;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke all on all tables in schema public from anon;

grant execute on function public.ensure_current_period(uuid) to authenticated;

-- @section security-hardening  (supabase/migrations/20261218000000_security_hardening.sql)
revoke execute on function public.ensure_current_period(uuid) from public, anon;
grant execute on function public.ensure_current_period(uuid) to authenticated;

-- Pastikan fungsi yang dibuat setelah migrasi ini juga tidak otomatis bisa dipanggil anon.
alter default privileges in schema public revoke execute on functions from public, anon;

-- Kolom yang sudah ada dan kini dipakai UI: categories.icon (kunci ikon), categories.color (cat-*),
-- accounts.color (warna kartu institusi buatan pengguna), accounts.sort_order.
