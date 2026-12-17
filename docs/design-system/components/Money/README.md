# Money

Nominal Rupiah. Formatnya `Intl.NumberFormat('id-ID', { style:'currency', currency:'IDR', maximumFractionDigits:0 })` dengan `tabular-nums` agar kolom angka sejajar.
- Arah transaksi **selalu** ditunjukkan dengan tanda dan warna: `+Rp…` dengan `income` (sage terang), `−Rp…` dengan `expense` (coral). Warna tidak pernah menjadi satu-satunya penanda.
- Saldo dan anggaran memakai `ink`. Saldo negatif memakai `expense` dengan tanda −.
- Ukuran: inline (body-strong), stat (20px), hero (`display-xl`).
