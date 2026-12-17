# TransactionRow

Satu baris riwayat: ikon arah (latar `primary-subtle` atau `expense-subtle`), judul, meta (kategori · rekening · tanggal), dan nominal bertanda. Transfer memakai ikon netral dan nominal `ink`. Baris yang di-void dicoret dan diberi badge "Dibatalkan". Seluruh baris bisa ditekan untuk membuka detail.
Props: `{ title, meta, amount, direction: 'in'|'out'|'neutral', status? }`. Komponen ini tidak menerima baris tabel database secara langsung.
