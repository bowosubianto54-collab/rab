# RAB Harga Satuan

Web statis untuk menyusun RAB. Tanpa proses build.

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `css/style.css` | Tampilan |
| `js/app.js` | Logika RAB, ekspor Excel, sinkron Supabase |
| `js/musik.js`, `js/efek.js`, `js/dropdown.js` | Pemutar musik, animasi, dropdown |
| `js/vendor/exceljs.min.js` | Pustaka Excel (jangan diedit) |
| `data/harga.json` | `[kode, uraian, satuan, Surabaya, Kab. Kediri, Kota Kediri, Kab. Malang, Kota Malang, Kab. Tuban]` |
| `data/ahsp.json` | Analisa (`b`) dan upah/bahan (`u`) |
| `data/sumber.json` | Sheet sumber untuk ekspor |

Jalankan di komputer: `python3 -m http.server`, lalu buka http://localhost:8000.
Klik dua kali pada `index.html` tidak bisa memuat data.

Catatan data: proyek tersimpan merujuk item berdasarkan urutan di `harga.json`.
Tambahkan item baru di akhir; jangan menyisipkan, menghapus, atau mengurutkan ulang.
Harga juga ada di `ahsp.json`, jadi keduanya harus diperbarui bersama.

## Kategori dan database

Kategori paten: `str`, `ars`, `mep`. Kategori tambahan (`k_...`) disimpan di `projects.info._kat`.
Perubahan database ada di folder `supabase/`. Jalankan sebelum memasang versi yang membutuhkannya.
