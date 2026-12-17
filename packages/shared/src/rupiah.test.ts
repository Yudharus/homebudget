import { describe, expect, it } from 'vitest'
import { formatRupiah, formatSigned, parseRupiah, groupDigits } from './rupiah'
import { todayIn } from './dates'
import { transactionInput, allocationRuleInput, signInInput } from './schemas'

describe('rupiah', () => {
  it('memformat tanpa desimal', () => {
    expect(formatRupiah(16470000)).toBe('Rp16.470.000')
    expect(formatRupiah('12500000.00')).toBe('Rp12.500.000')
    expect(formatRupiah(-5000)).toBe('−Rp5.000')
    expect(formatRupiah(null)).toBe('—')
  })
  it('selalu memberi tanda pada nominal berarah', () => {
    expect(formatSigned(350000, 'expense')).toBe('−Rp350.000')
    expect(formatSigned(-350000, 'income')).toBe('+Rp350.000')
  })
  it('mem-parse input pengguna', () => {
    expect(parseRupiah('1.250.000')).toBe(1250000)
    expect(parseRupiah('Rp 50.000')).toBe(50000)
    expect(parseRupiah('12,5')).toBe(12.5)
    expect(parseRupiah('abc')).toBeNull()
  })
  it('mengelompokkan digit saat mengetik', () => {
    expect(groupDigits('0012500')).toBe('12.500')
    expect(groupDigits('')).toBe('')
  })
})

describe('dates', () => {
  it('memakai zona waktu household', () => {
    // 17:30 UTC = 00:30 WIB hari berikutnya
    expect(todayIn('Asia/Jakarta', new Date('2026-12-16T17:30:00Z'))).toBe('2026-12-17')
    expect(todayIn('UTC', new Date('2026-12-16T17:30:00Z'))).toBe('2026-12-16')
  })
})

describe('login', () => {
  it('menerima username atau email', () => {
    expect(signInInput.parse({ email: 'Admin', password: 'x' }).email).toBe('admin@homebudget.local')
    expect(signInInput.parse({ email: 'budi@example.com', password: 'x' }).email).toBe('budi@example.com')
    expect(signInInput.safeParse({ email: 'a b', password: 'x' }).success).toBe(false)
  })
})

describe('schemas', () => {
  const ids = {
    householdId: '7b2c0f5e-1d7a-4c39-9a3b-0c2f1d4e5a6b',
    accountId: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
    categoryId: '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f',
  }
  it('menerima pengeluaran dengan nominal berformat', () => {
    const r = transactionInput.parse({ ...ids, kind: 'expense', amount: '50.000', date: '2026-12-03', description: ' ' })
    expect(r.amount).toBe(50000)
    expect(r.description).toBeUndefined()
  })
  it('menolak transfer ke rekening yang sama', () => {
    const r = transactionInput.safeParse({ ...ids, kind: 'transfer', amount: 1000, date: '2026-12-03', toAccountId: ids.accountId })
    expect(r.success).toBe(false)
  })
  it('menolak nominal nol', () => {
    expect(transactionInput.safeParse({ ...ids, kind: 'income', amount: '0', date: '2026-12-03' }).success).toBe(false)
  })
  it('memvalidasi aturan persentase', () => {
    const base = { householdId: ids.householdId, categoryId: ids.categoryId, effectiveFrom: '2026-12-01' }
    expect(allocationRuleInput.safeParse({ ...base, method: 'percentage', value: '120' }).success).toBe(false)
    expect(allocationRuleInput.safeParse({ ...base, method: 'percentage', value: '30' }).success).toBe(true)
    expect(allocationRuleInput.safeParse({ ...base, method: 'remainder' }).success).toBe(true)
  })
})
