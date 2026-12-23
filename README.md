# Kidung Tamaskara

Website novel interaktif karya Vaneshia. HTML, CSS, dan JavaScript murni, tanpa proses build.

## Menjalankan

Buka `index.html` di browser. Tidak ada yang perlu dipasang.

## Mengunggah ke GitHub Pages

1. Buat repository baru di GitHub.
2. Unggah seluruh isi folder ini, sehingga `index.html` berada di folder paling atas repository.
3. Buka **Settings → Pages**.
4. Di **Build and deployment**, pilih **Deploy from a branch**, lalu branch `main` dan folder `/ (root)`. Klik **Save**.
5. Tunggu beberapa menit. Alamatnya `https://namapengguna.github.io/nama-repository/`.

Semua alamat berkas bersifat relatif, jadi website tetap jalan di dalam subfolder.

## Susunan berkas

| Berkas | Isi |
| --- | --- |
| `config.js` | Judul, penulis, kutipan, musik, setelan awal, dan semua tulisan tombol |
| `data/chapters.js` | Daftar bab: judul, lama baca, gambar, tempat kejadian |
| `data/naskah/` | Teks novel, satu berkas untuk satu bab |
| `data/evidence.js` | Barang bukti dan teka-teki Sinengker |
| `data/locations.js` | Tempat dan titik di peta |
| `data/wayang.js` | Tokoh di halaman Wayang: nama, sebutan, gambar, ringkasan. `muncul` dan `terungkap` berisi bab dan nomor paragraf (mulai dari 0) yang membuka tokoh dan jati dirinya |
| `assets/images/` | `lokasi/`, `bukti/`, `peta/`, `lontar/` untuk lontar di sampul dan bingkai bacaan |
| `assets/audio/` | Musik |
| `assets/fonts/` | Huruf beserta lisensinya |

## Mengubah teks bab

Buka `data/naskah/bab-01.js`. Setiap baris adalah satu paragraf di dalam tanda kutip, dipisah koma.

```js
NASKAH("bab-01", [
  "Paragraf pertama.",
  "Paragraf kedua dengan <em>huruf miring</em>."
]);
```

Gunakan tanda kutip lengkung “ ” di dalam paragraf. Tanda kutip lurus harus ditulis `\"`.

Kalau jumlah paragraf berubah, sesuaikan angka `paragraf` di `data/chapters.js`. Nomor paragraf dihitung dari 0.

## Menambah bab

1. Buat berkas baru, misalnya `data/naskah/bab-46.js`, dengan `NASKAH("bab-46", [ ... ]);`.
2. Tambahkan di `data/chapters.js` pada urutan yang diinginkan:

```js
{
  slug: "bab-46",
  label: "BAB 46",
  judul: "Judul Bab",
  menit: 10,
  paragraf: 80,
  gambar: "sendang",
  pembuka: "Kalimat yang tampil di daftar bab.",
  adegan: [[0, "keputren"], [25, "sendang"]]
}
```

`adegan` menentukan tempat kejadian: `[nomor paragraf, kode tempat]`. Latar, ilustrasi, suara, dan titik peta mengikuti daftar ini. Kode tempat ada di `data/locations.js`.

`kertas` berisi nomor paragraf yang tampil sebagai kertas tempel, misalnya `kertas: [33]`.

## Mengganti gambar

Timpa berkas di `assets/images/` dengan nama yang sama, atau ubah alamat `gambar` di berkas data. Ukuran gambar tempat 1280×720, bukti 800×800, dan peta 1600×900.

## Barang bukti

Di `data/evidence.js`, `bab` dan `paragraf` menentukan kapan barang masuk peti. `isi` tampil di balik gambar. `serat` bersifat opsional, isinya lembar surat yang bisa dibuka.

## Peta

Di `data/locations.js`, setiap `titik` memakai `x` dan `y` dalam persen dari kiri atas gambar peta. Tempat terbuka ketika pembaca sampai di paragraf `adegan` yang memakai tempat itu.

## Teka-teki

`SINENGKER` di `data/evidence.js` memiliki tiga jenis: `angka`, `pelita`, dan `puter`. Untuk `angka`, kuncinya ada di `jawaban`.

## Musik dan suara

Ganti `assets/audio/tamaskara.mp3`, atau ubah alamat `musik` di `config.js`. Bagian `swara` mengatur campuran musik, angin, jangkrik, api, air, dan dengung untuk tiap suasana. Suara baru menyala setelah pembaca menyentuh layar.

## Progres pembaca

Tersimpan di browser pembaca dengan nama yang tertulis di `simpanan` pada `config.js`. Menghapusnya bisa lewat **Setelan → Hapus progres**.
