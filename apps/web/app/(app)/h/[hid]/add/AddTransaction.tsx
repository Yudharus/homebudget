import { todayIn } from '@homebudget/shared/dates'
import { TransactionForm } from '@/components/organisms/transactions/TransactionForm'
import { addTransaction } from '@/lib/actions/transactions'
import { categoryOptions, getAccounts, getCategories, getHousehold } from '@/lib/data'

/** Data untuk form tambah transaksi, dipakai halaman penuh dan sheet (intercepting route). */
export async function AddTransaction({ hid, afterSave }: { hid: string; afterSave: 'back' | 'reset' }) {
  const [household, accounts, categories] = await Promise.all([getHousehold(hid), getAccounts(hid), getCategories(hid)])
  return (
    <TransactionForm
      householdId={hid}
      accounts={accounts.filter((a) => a.is_active).map((a) => ({ id: a.account_id, name: a.name, type: a.account_type, balance: Number(a.current_balance) }))}
      expenseCategories={categoryOptions(categories, 'expense')}
      incomeCategories={categoryOptions(categories, 'income')}
      today={todayIn(household.timezone)}
      action={addTransaction}
      afterSave={afterSave}
    />
  )
}
