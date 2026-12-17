// Tipe baris yang dipakai aplikasi web. Setelah project Supabase tertaut, jalankan
// `pnpm db:types` untuk membuat database.types.ts lengkap dari skema.
export type AccountType = 'bank' | 'e_wallet' | 'cash' | 'credit_card' | 'investment' | 'other'
export type CategoryKind = 'income' | 'expense' | 'savings'
export type PeriodStatus = 'draft' | 'active' | 'closed'
export type AllocationMethod = 'percentage' | 'fixed' | 'remainder'
export type TxnType =
  | 'income' | 'expense' | 'transfer' | 'refund'
  | 'savings_contribution' | 'savings_withdrawal'
  | 'loan_received' | 'loan_given' | 'loan_repayment' | 'loan_collection'
  | 'adjustment'

export interface Household {
  id: string
  name: string
  base_currency: string
  timezone: string
  period_start_day: number
  emergency_target_months: number
}

export interface Account {
  id: string
  household_id: string
  name: string
  account_type: AccountType
  institution: string | null
  opening_balance: number
  opening_balance_date: string
  include_in_net_worth: boolean
  is_active: boolean
  sort_order: number
}

export interface AccountBalance {
  account_id: string
  household_id: string
  name: string
  account_type: AccountType
  institution: string | null
  is_active: boolean
  include_in_net_worth: boolean
  opening_balance: number
  current_balance: number
  /** Dari tabel accounts (bukan view). */
  color?: string | null
  sort_order?: number
}

export interface Category {
  id: string
  household_id: string
  parent_id: string | null
  kind: CategoryKind
  name: string
  is_essential: boolean
  icon: string | null
  color: string | null
  sort_order: number
  is_archived: boolean
}

export interface BudgetPeriod {
  id: string
  household_id: string
  name: string
  start_date: string
  end_date: string
  status: PeriodStatus
  allocated_income: number
}

export interface PeriodSummary {
  budget_period_id: string
  household_id: string
  name: string
  start_date: string
  end_date: string
  status: PeriodStatus
  total_income: number
  total_planned: number
  unallocated: number
  total_spent: number
  total_saved: number
}

export interface BudgetVsActual {
  allocation_id: string
  household_id: string
  budget_period_id: string
  category_id: string
  category_name: string
  parent_id: string | null
  kind: CategoryKind
  planned_amount: number
  is_funded: boolean
  actual_amount: number
  remaining_amount: number
  pct_used: number | null
  status: 'ok' | 'warning' | 'over'
}

export interface AllocationRule {
  id: string
  household_id: string
  category_id: string
  method: AllocationMethod
  value: number | null
  priority: number
  effective_from: string
  effective_to: string | null
  is_active: boolean
}

export interface LedgerLeg {
  account_id: string
  amount: number
  accounts: { name: string } | null
}

export interface TransactionWithLegs {
  id: string
  type: TxnType
  amount: number
  transaction_date: string
  description: string | null
  note: string | null
  is_void: boolean
  void_reason: string | null
  category_id: string | null
  categories: { name: string; icon: string | null; kind: CategoryKind } | null
  ledger_entries: LedgerLeg[]
}
