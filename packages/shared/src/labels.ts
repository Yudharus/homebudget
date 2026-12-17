import type { AccountType, CategoryKind, TxnType, AllocationMethod } from './types'

export const accountTypeLabel: Record<AccountType, string> = {
  bank: 'Bank',
  e_wallet: 'Dompet digital',
  cash: 'Tunai',
  credit_card: 'Kartu kredit',
  investment: 'Investasi',
  other: 'Lainnya',
}

export const categoryKindLabel: Record<CategoryKind, string> = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  savings: 'Tabungan',
}

export const txnTypeLabel: Record<TxnType, string> = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  transfer: 'Transfer',
  refund: 'Refund',
  savings_contribution: 'Setoran tabungan',
  savings_withdrawal: 'Penarikan tabungan',
  loan_received: 'Pinjaman diterima',
  loan_given: 'Pinjaman diberikan',
  loan_repayment: 'Bayar cicilan',
  loan_collection: 'Terima pelunasan',
  adjustment: 'Penyesuaian saldo',
}

export const allocationMethodLabel: Record<AllocationMethod, string> = {
  percentage: 'Persentase',
  fixed: 'Nominal tetap',
  remainder: 'Sisa dana',
}
