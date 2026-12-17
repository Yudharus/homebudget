# TransactionForm

Bottom sheet "Tambah transaksi". Isinya grip, SegmentedTabs (Spent/Income/Transfer), AmountField, picker rekening (AccountChip), picker kategori (Tag), field tanggal dan catatan, lalu tombol primary `lg` lebar penuh. Picker kategori dan rekening membuka sheet bertingkat. Saat submit, organism ini memanggil Server Action `addExpense`/`addIncome`/`addTransfer` yang diterima lewat props, menampilkan error RPC di Field, lalu menutup sheet dan menampilkan Toast setelah berhasil. Di desktop, form ini menjadi dialog 480px.
