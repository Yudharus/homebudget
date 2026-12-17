// Skema Zod yang sama dipakai di client dan Server Action.
import { z } from 'zod'
import { parseRupiah } from './rupiah'

const uuid = z.uuid({ message: 'ID tidak valid' })
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid')
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(max).optional())

/** Menerima number atau teks berformat Rupiah ("1.250.000"). */
export const amount = z.preprocess(
  (v) => (typeof v === 'string' ? parseRupiah(v) : v),
  z.number({ message: 'Nominal wajib diisi' }).positive('Nominal harus lebih dari 0').max(9_999_999_999_999, 'Nominal terlalu besar'),
)
const signedAmount = z.preprocess(
  (v) => (typeof v === 'string' ? parseRupiah(v) : v),
  z.number({ message: 'Nominal wajib diisi' }).min(-9_999_999_999_999).max(9_999_999_999_999),
)

const base = {
  householdId: uuid,
  amount,
  date: isoDate,
  accountId: uuid,
  description: optionalText(140),
  note: optionalText(500),
}

export const expenseInput = z.object({ ...base, kind: z.literal('expense'), categoryId: uuid })
export const incomeInput = z.object({ ...base, kind: z.literal('income'), categoryId: uuid })
export const transferInput = z
  .object({ ...base, kind: z.literal('transfer'), toAccountId: uuid })
  .refine((v) => v.toAccountId !== v.accountId, { message: 'Rekening tujuan harus berbeda', path: ['toAccountId'] })

export const transactionInput = z.discriminatedUnion('kind', [expenseInput, incomeInput, transferInput])
export type TransactionInput = z.infer<typeof transactionInput>

export const voidInput = z.object({
  householdId: uuid,
  transactionId: uuid,
  reason: z.string().trim().min(3, 'Alasan pembatalan wajib diisi (min. 3 karakter)').max(200),
})

export const accountInput = z.object({
  householdId: uuid,
  name: z.string().trim().min(1, 'Nama rekening wajib diisi').max(60),
  accountType: z.enum(['bank', 'e_wallet', 'cash', 'credit_card', 'investment', 'other']),
  institution: optionalText(60),
  openingBalance: z.preprocess((v) => (v === '' || v == null ? 0 : v), signedAmount),
  openingBalanceDate: isoDate,
  includeInNetWorth: z.boolean().default(true),
  /** Warna kartu untuk institusi yang tidak dikenali (palet Sage spectrum). */
  color: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.enum(['lavender', 'sky', 'amber', 'teal', 'rose', 'peach', 'lime', 'periwinkle']).optional()),
})

export const adjustBalanceInput = z.object({
  householdId: uuid,
  accountId: uuid,
  actualBalance: signedAmount,
  asOf: isoDate,
  note: optionalText(200),
})

export const categoryInput = z.object({
  householdId: uuid,
  name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(60),
  kind: z.enum(['income', 'expense', 'savings']),
  parentId: z.preprocess((v) => (v === '' ? undefined : v), uuid.optional()),
  isEssential: z.boolean().default(false),
  icon: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.string().regex(/^[a-z0-9]{1,30}$/).optional()),
  color: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.enum(['lavender', 'sky', 'amber', 'teal', 'rose', 'peach', 'lime', 'periwinkle']).optional()),
})

export const allocationRuleInput = z
  .object({
    householdId: uuid,
    categoryId: uuid,
    method: z.enum(['percentage', 'fixed', 'remainder']),
    value: z.preprocess((v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : parseRupiah(v)) : v), z.number().optional()),
    priority: z.coerce.number().int().min(1).max(999).default(100),
    effectiveFrom: isoDate,
  })
  .superRefine((v, ctx) => {
    if (v.method === 'percentage' && !(v.value !== undefined && v.value > 0 && v.value <= 100))
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'Persentase harus di antara 0 dan 100' })
    if (v.method === 'fixed' && !(v.value !== undefined && v.value >= 0))
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'Nominal tetap wajib diisi' })
    if (v.method === 'remainder' && v.value !== undefined && v.value <= 0)
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'Bobot harus lebih dari 0' })
  })

export const householdInput = z.object({
  name: z.string().trim().min(1, 'Nama household wajib diisi').max(80),
  displayName: optionalText(60),
})

export const householdSettingsInput = z.object({
  householdId: uuid,
  name: z.string().trim().min(1, 'Nama household wajib diisi').max(80),
  periodStartDay: z.coerce.number().int().min(1, 'Antara 1–28').max(28, 'Antara 1–28'),
  timezone: z.enum(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura']),
})

/** Domain untuk login dengan username: "admin" → admin@homebudget.local. */
export const USERNAME_EMAIL_DOMAIN = 'homebudget.local'
export const identifierToEmail = (id: string) => {
  const v = id.trim().toLowerCase()
  return v.includes('@') ? v : `${v}@${USERNAME_EMAIL_DOMAIN}`
}

export const signInInput = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email atau username wajib diisi')
    .refine((v) => v.includes('@') || /^[a-z0-9._-]{3,32}$/i.test(v), 'Username 3–32 karakter: huruf, angka, titik, - atau _')
    .transform(identifierToEmail)
    .pipe(z.email('Email tidak valid')),
  password: z.string().min(1, 'Password wajib diisi'),
})
export const signUpInput = z.object({
  fullName: z.string().trim().min(1, 'Nama wajib diisi').max(80),
  email: z.email('Email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
})
export const resetInput = z.object({ email: z.email('Email tidak valid') })
export const newPasswordInput = z
  .object({ password: z.string().min(8, 'Password minimal 8 karakter'), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Konfirmasi password tidak sama', path: ['confirm'] })

/** Pesan error pertama per field, untuk ditampilkan di Field. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_form'
    if (!out[key]) out[key] = issue.message
  }
  return out
}
