# Button

Tombol aksi. **Primary** (sage, teks `on-primary`) maksimal satu per layar untuk aksi utama halaman ("Simpan transaksi", "Alokasikan"). **Secondary** untuk aksi pendamping, **Ghost** untuk aksi ringan di dalam kartu, **Danger** untuk tindakan yang tidak bisa diulang (void, hapus dokumen) dan selalu diikuti konfirmasi.

- Teks berupa kata kerja dalam bahasa Indonesia, kapital di awal saja: "Tandai sudah dibayar".
- Ukuran: `sm` 32px (toolbar desktop), `md` 44px (default), `lg` 52px lebar penuh di bottom sheet.
- State: default, hover (`primary-hover`), pressed (`primary-pressed`), focus (`focus-ring`), loading (spinner, label disembunyikan, lebar tetap), disabled (`bg-200` + `ink-subtle`).
- Konsumen menyediakan: label, `onClick`/`type="submit"`, ikon opsional (lucide 20px) di kiri.
- Kategori CollectiveKit: Navigation › Button.
