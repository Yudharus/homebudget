/** Template dirender ulang di setiap navigasi: konten halaman masuk dengan fade + geser halus. */
export default function HouseholdTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>
}
