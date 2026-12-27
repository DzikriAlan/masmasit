# Blueprint: Sprint 1 (28 Des 2026 sampai 01 Jan 2027)

Status: **disetujui** Dzik (27 Des 2026). Persetujuan Dzik berlaku juga untuk Mas Tri, termasuk bagian uang dan hak akses.
Dasar: planning prompt Sprint 1, jawaban interview 25 sampai 26 Des 2026, pembacaan kode serta migration, dan standar peran di `agency-things` (`roles/`, `users/`, `templates/blueprint.md`).
Temuan belum diuji di database produksi.

## Fitur dalam sprint

1. Pembayaran QRIS di semua layanan
2. Onboarding dan panduan fitur
3. Pilot PIC regional dan meetup (2 sampai 3 daerah)
4. Optimalisasi course, mentoring, spotlight, dan proyek bareng
5. Template import/export loker
6. Redesign section Ekosistem di landing page masmasit.online
7. Redesign section Aktivitas terkini di landing page masmasit.online
8. Kecepatan scroll cerita "Loved by the community"
9. Beranda hanya untuk postingan, header diganti pembuat postingan
10. Postingan panjang: read more dan see less, penyaring label, dan tampilan gambar
11. Data lewat penyaring postingan, dengan tampilan baru ala LinkedIn
12. Hapus fitur Pesan
13. Responsif mobile yang rapi
14. Pengaturan seperti Instagram
15. Sudut tajam tetapi tidak terlalu tajam
16. Profil seperti LinkedIn dan pembuatan postingan semua jenis
17. Hapus fitur Diskusi beserta database-nya
18. Layout beranda rapi seperti LinkedIn
19. Beranda di HP hanya postingan
20. Pembuat postingan: pilihan jenis hanya di dalam form
21. Layout Pengaturan mengikuti Instagram
22. Gaya UI seperti sosmed pekerjaan

## Keputusan

| Kode | Keputusan |
|---|---|
| K1 | Fee: kursus 20%, mentoring 15%, gathering 15%, event 10%, agency 10%. Tetap bisa diubah super admin. |
| K2 | Prspectiv di-hold, tidak disambungkan ke pembayaran. |
| K3 | Hanya super admin (Mas Tri dan Dzik) yang menandai lunas, di web maupun Telegram. |
| K4 | RC9 sampai RC16 masuk scope. RC9 sampai RC11 dikerjakan paling dulu. |
| K5 | Batal setelah dibayar: refund manual oleh super admin, dicatat di sistem. |
| K6 | Nominal kurang atau lebih, bayar dobel, atau bayar setelah QR kedaluwarsa: dicatat di admin, lalu dilunaskan atau direfund. |
| K7 | Fitur 3: PIC memakai role `regional_admin` yang sudah ada, bukan role atau tier baru. Akun regional admin untuk PIC dibuatkan nanti, tidak lewat edit user. |
| K8 | Fitur 3, hak PIC: boleh mengelola event dan meetup di daerahnya, melihat member daerahnya, menerima keluhan, dan melaporkan hasil meetup. Tidak boleh menerima uang, menandai lunas, membaca checkout, atau mengubah role orang lain. Cakupan satu daerah. |
| K9 | Fitur 4, beranda: redesign semi-LinkedIn, tidak sama persis dengan LinkedIn. |
| K10 | Fitur 4, spotlight: live ranking saja. |
| K11 | Fitur 5, format file: CSV dan Excel. |
| K12 | Fitur 6: Ekosistem dikelompokkan menurut tujuan pengunjung, bukan daftar rata. Peluang (Lowongan, Proyek, Talent, Layanan), Belajar (Kursus, Event, Artikel dan case study), Komunitas (Spotlight, Diskusi, Team Builder, Direktori). |
| K13 | Fitur 6: tiap area menampilkan jumlah data dan 2 sampai 3 baris terbaru yang nyata. Marquee di tiap kartu dihapus. |
| K14 | Fitur 6: data tiruan tidak dipakai di kartu. Area yang kosong menampilkan kalimat kosong sendiri. |
| K15 | Fitur 7: Aktivitas terkini memakai pengelompokan dan warna area yang sama dengan Ekosistem, sumbernya ditambah kursus dan diskusi, dan tampil sebagai daftar terbaru yang statis, bukan marquee vertikal. |
| K16 | Fitur 7: tulisan "Diperbarui real time" diganti sesuai kenyataan. Data feed sekarang hanya diambil saat halaman dimuat. |
| K17 | Fitur 8: kecepatan scroll Stories sedikit lebih lambat dari awal (8 detik per kartu, awalnya 7,5) dan tetap sama berapa pun jumlah kartunya. |
| K18 | Fitur 6 (revisi setelah ditinjau Dzik): Ekosistem berupa bento bergaya blayer.id. Kartu bergaris tipis, kanvas titik dengan cahaya lembut, gambar mini-UI pucat yang bergerak pelan, lalu ikon, judul, dan satu kalimat. Satu warna aksen (primary MasmasIT). Jumlah muncul hanya bila di atas nol. Isi gambar bukan data. Ada kilatan lembut yang menyapu dan bintang kecil yang berkedip. Kartu Diskusi & member satu kolom di tengah. Foto di gambar adalah foto member asli. |
| K19 | Fitur 4 (beranda, direvisi): Beranda member untuk jaringan kerja, dengan susunan sendiri, bukan salinan situs lain. Bilah kartu member di atas, kolom kiri untuk memilih jenis postingan (jumlah hanya bila di atas nol), umpan di tengah (penulis, ringkasan, Suka berbentuk love, Bagikan), dan papan "Terbuka untuk diikuti" serta talent baru di kanan. Tanpa Stories atau avatar besar. Sidebar aplikasi dihapus dan tidak ada bilah atas. Isi sidebar lama dibagi ke kolom kiri dan kanan beranda: kiri berisi pencarian, lonceng, penyaring postingan, Utama, dan Produk; kanan berisi papan "Terbuka untuk diikuti", talent baru, Ekosistem, Komunitas, Kelola (sesuai peran), serta Pengaturan, bahasa, dan Keluar. Di HP kolom itu terlipat, jenis postingan jadi chip, dan semua tautan ada di tab Menu pada bar bawah. Halaman lain hanya punya tombol kembali ke Beranda. Isi hanya dari data nyata, blok kosong disembunyikan. |
| K20 | Fitur 9: header di atas beranda (kartu member) dihapus dan diganti pembuat postingan. Di bawah umpan tidak ada section lain. Kolom kiri dan kanan beranda tetap ada. |
| K21 | Fitur 10: postingan pendek tidak bereaksi saat diklik. Postingan panjang punya "read more" bertahap dan "see less". Judul bukan tautan. Label penyaring bergulir horizontal di atas umpan. Tombol buka tautan di pojok kanan bawah tiap postingan. Gambar hanya pada Spotlight, tata letaknya mengikuti LinkedIn. |
| K22 | Fitur 11: data dibuka lewat penyaring postingan. Halaman pengelola data tetap ada dengan desain baru ala LinkedIn. Data tanpa jenis postingan tampil di kolom kiri beranda. Daftar orang dan profil dikecualikan. |
| K23 | Fitur 12: fitur Pesan dihapus beserta tabelnya di database. |
| K24 | Fitur 13: semua halaman rapi dan ramah mobile pada lebar 390 px. |
| K25 | Fitur 14: Pengaturan mengikuti Instagram, dengan nama grup yang jelas dan sesuai isinya. |
| K26 | Fitur 15: radius 6 px untuk kartu, tombol, kolom isian, dan chip, 4 px untuk elemen kecil, di seluruh aplikasi. Avatar tetap bulat. |
| K27 | Fitur 16: daftar orang, profil, dan detail profil sama 100% dengan LinkedIn tanpa fitur koneksi. Pembuatan postingan punya lima jenis: Spotlight, Proyek, Lowongan, Event, Kursus. |
| K28 | Fitur 17: fitur Diskusi dihapus beserta tabel `discussions` dan `discussion_comments`, karena datanya 0. |
| K34 | Fitur 3: sprint ini hanya sampai beri hak akses daerah. Gelar meetup dan laporkan hasil tidak dikerjakan dulu. |
| K29 | Fitur 18: layout beranda dirapikan mengikuti LinkedIn. Tiga kolom berlebar tetap di tengah layar (kiri sempit, umpan paling lebar, kanan sedang), latar abu-abu muda, kartu putih bergaris tipis, dan jarak antar kartu sama di semua kolom. Tampilan yang ada tetap dipakai, yang dirapikan layoutnya. |
| K30 | Fitur 19: di HP beranda hanya berisi postingan. "Terbuka untuk diikuti", talent baru, dan section lain di beranda tidak ditampilkan. |
| K31 | Fitur 20: heading pembuat postingan seperti LinkedIn, tanpa baris jenis postingan. Pilihan jenis (Spotlight, Proyek, Lowongan, Event, Kursus) muncul di dalam form saat membuat postingan, bersama kolom isiannya. Ini menggantikan pilihan jenis di heading pada U15. |
| K32 | Fitur 21: layout Pengaturan kurang lebih seperti Instagram. Desktop: panel menu di kiri yang bergulir sendiri, berisi grup dengan judul kecil, menu berikon garis, dan menu aktif berlatar; isi di kanan dalam kolom sempit berupa kartu. HP: daftar menu bergrup satu kolom penuh, ketuk menu membuka halaman rincian dengan tombol kembali. |
| K33 | Fitur 22: ukuran huruf, jenis huruf, ikon, dan avatar mengikuti gaya sosmed pekerjaan, berkesan korporat dan tidak terlihat buatan AI. Mengikuti ukuran LinkedIn: huruf sistem, ukuran 12, 14, dan 20 px dengan tebal 400 dan 600, avatar bulat 48 px di postingan dan 24 px untuk avatar kecil, ikon garis 24 px dan 16 px. Berlaku di seluruh aplikasi. |

Keputusan K12 sampai K19 adalah hasil eksplorasi tim dari tiga sumber (community platform, data MasmasIT, tipe user) dan menunggu persetujuan Dzik.

## Real case tambahan

| Kode | Isi |
|---|---|
| RC4 | PIC regional bisa mengakses data atau uang di luar wewenangnya. |
| RC7 | Komunitas sepi karena tidak ada event, peluang, atau manfaat. |
| RC9 | Enrollment atau RSVP yang sudah lunas bisa dipindah ke kursus atau event lain lewat API. |
| RC10 | Materi dan kuis kursus berbayar terbaca tanpa bayar. |
| RC11 | Regional admin bisa melunaskan pembayaran, termasuk miliknya, dan membaca semua checkout. |
| RC12 | Checkout tercatat lunas, tetapi akses gagal terbuka. |
| RC13 | Uang masuk setelah QR kedaluwarsa atau setelah ditolak. |
| RC14 | Nominal unik terpakai ulang sehingga mutasi ambigu. |
| RC15 | Item batal masih bisa dibayar, dan belum ada refund. |
| RC16 | Pelunasan manual tidak tercatat di fee dan payout. |

## Konflik dengan "Tidak berubah"

- **K3 mengubah alur lama.** Regional admin tidak lagi bisa menandai lunas, termasuk untuk konfirmasi manual GoAkal. Menyetujui blueprint ini berarti menyetujui perubahan itu.
- **Perbaikan RC9 sampai RC11 tidak mengikuti switch QRIS.** Ketiganya berlaku walau QRIS kosong.
- Selain dua hal itu, saat QRIS kosong tampilan lama tetap sama.

## Temuan Inspect (kode saat ini)

- **Fitur 2:** `OnboardingPopup` dan halaman `/app/onboarding` sudah ada, menanyakan bidang, level, lokasi, dan tujuan. Popup bisa ditunda 3 hari dan tidak muncul untuk admin. Panduan fungsi spotlight, proyek, dan team builder belum ditemukan di luar halaman About.
- **Fitur 3:** role `regional_admin` sudah ada dan dibatasi satu daerah lewat `getRegionScope`. Tanpa daerah, hasil query kosong, bukan semua data. Event punya daerah, dan hanya regional admin pemilik daerah atau super admin yang bisa membuat dan mengubahnya. Halaman `AdminRoles` sudah bisa memberi role dan memilih daerah. Fitur lapor hasil meetup belum ditemukan.
- **Fitur 4:** Spotlight sudah diurutkan dengan Hot Rank (jumlah like), tetapi dihitung saat data dimuat, belum langsung berubah. Pola data langsung sudah dipakai di notifikasi dan pesan (`postgres_changes`), dan polling tiap 10 detik di halaman pembayaran. Beranda memakai komponen feed dan dashboard yang ada.
- **Fitur 5:** impor dan ekspor loker lewat CSV dan Excel (.xlsx) sudah ada (`JobsCsvTools`, `jobsCsv`, `jobsXlsx`) lengkap dengan test. Hasil impor masuk sebagai draft. Fitur ini sudah dipakai perusahaan untuk lokernya sendiri; cakupan untuk admin belum diperiksa.

- **Fitur 6 dan 7 (landing page):** section Ekosistem berisi 7 kartu (Lowongan, Proyek, Talent, Belajar, Event, Layanan, Komunitas) dan tiap kartu punya marquee sendiri, jadi ada sekitar 6 sampai 7 marquee berjalan sekaligus. Komentar di `globals.css` menyebut marquee membebani browser dalam aplikasi iOS (WhatsApp, Instagram) sampai halaman tampil setengah kosong. Beberapa area platform tidak muncul di Ekosistem: Spotlight, Diskusi, Team Builder, Artikel, dan case study. Isi kartu Lowongan dan Talent masih berupa data contoh di kode (`opportunities`, `demoTalents`), sedangkan kursus dan event sudah dari database. Feed Aktivitas terkini berasal dari 4 sumber (lowongan, proyek, build, event), dibaca sekali saat halaman dimuat tanpa polling atau langganan data langsung, sehingga tulisan "Diperbarui real time" tidak sesuai kenyataan.
- **Fitur 8:** marquee Stories memakai kelas `animate-marquee` yang berdurasi tetap 45 detik untuk separuh lebar baris. Kelas yang sama dipakai marquee lain di halaman. Akibatnya makin banyak kartu talent, makin cepat geraknya, karena durasi tetap sedangkan jaraknya bertambah.
- **Data yang belum bisa saya periksa:** jumlah isi nyata di database produksi (lowongan, kursus, event, member). Tidak ada akses ke database itu dari sini.

### Temuan Inspect fitur 9 sampai 17

- **Pesan (fitur 12):** halaman `/app/pesan`, folder `src/features/messages` (kotak masuk, lampiran, lencana belum dibaca, controller, service), migration 007, 016, dan 029b (tabel pesan, trigger notifikasi pesan, lampiran), dan tab Pesan di navigasi.
- **Diskusi (fitur 17):** halaman `/app/discussions`, folder `src/features/discussions`, tabel `discussions` dan `discussion_comments` (migration 015), dan sebutan di pencarian, moderasi admin, aktivitas pengguna di admin, sitemap, footer, halaman About, penyaring beranda, dan kartu Ekosistem. Jumlah diskusi di production 0.
- **Radius (fitur 15):** token `--radius` 0,5 rem dan `--radius-xl` 0,75 rem di `globals.css`. Kelas `rounded-lg` memakai `--radius`, `rounded-md` dikurangi 2 px, `rounded-sm` dikurangi 4 px.
- **Halaman daftar (fitur 11):** ada halaman daftar atau kartu untuk lowongan, proyek, kursus, event, talent, agency, layanan, Spotlight, Builds, direktori member, Discover, Team Builder, Team Collabs, dan studi kasus.
- **Profil dan orang (fitur 16):** `DirectoryList`, `DirectoryDetail`, `ProfileForm`, dan `TalentsList`. Data profil yang ada: bio, lokasi, skill (`user_skills`), dan pengalaman (tabel `experiences`). Data pendidikan dan lisensi tidak ada.
- **Form pembuatan (fitur 16):** `ProjectsPostForm` (proyek), `PostJob` dan `JobsPostingFields` (lowongan), `EventsCreateForm` (event), pembuat Spotlight di `SpotlightList`, dan pengeditan kursus di `features/coach`.
- **Pengaturan (fitur 14):** `/app/settings` sekarang memakai `DashboardOverview view="settings"`, dan profil serta kata sandi ada di `ProfileForm` dan `ChangePasswordCard`.
- **Gambar (fitur 10):** hanya `builds` yang punya kolom gambar (`image_urls`, maksimal 4).
- **Teks panjang (fitur 10):** sudah ada komponen `src/components/expandable-text.tsx`.

### Temuan Inspect fitur 18 sampai 22

- **Beranda (fitur 18 dan 19):** `HomeFeed` memakai grid `lg:grid-cols-[230px_minmax(0,1fr)_300px]`. Kolom kiri disembunyikan di HP (`hidden lg:block`), tetapi kolom kanan (`RightColumn`) tidak. Di HP papan "Terbuka untuk diikuti", talent baru, dan tautan footer tetap tampil di bawah umpan; hanya grup navigasi dan tautan akun yang disembunyikan.
- **Pembuat postingan (fitur 20):** `Composer` di `HomeFeed` menampilkan baris lima jenis (`POST_KINDS`) di heading. `CreatePostDialog` sudah punya pemilih jenis sendiri di dalam dialog (`POST_KINDS` di dalam dialog, jenis awal dari tombol yang diklik).
- **Pengaturan (fitur 21):** `/app/settings` memakai `DashboardOverview`.
- **Gaya UI (fitur 22):** `--font-sans` memakai 'Golos Text Variable' dan `--font-display` memakai 'Familjen Grotesk Variable' di `src/shared/styles/globals.css` (ada tema lain dengan 'Inter Variable'). `src/app/layout.tsx` mengimpor `@fontsource-variable/familjen-grotesk`. Ikon dari `lucide-react` (ikon garis).

### Sumber eksplorasi untuk fitur 18 sampai 22

| Untuk | Temuan | Rujukan |
|---|---|---|
| Fitur 18 | Tiga kolom berlebar tetap di tengah. Latar abu-abu muda (`rgb(244,242,238)`), kartu putih, jarak antar kartu sama. Di atas umpan: tab, kartu pembuat postingan, pilihan urutan. | linkedin.com/feed, dilihat langsung 27 Des 2026 |
| Fitur 20 | Heading: avatar dan kotak "Mulai buat posting". Klik membuka dialog: penulis dan chip pilihan di atas, area teks di tengah, baris ikon di bawah teks, tombol kirim di kanan bawah. | linkedin.com/feed, dilihat langsung 27 Des 2026 |
| Fitur 21 (desktop) | Panel kiri bergulir sendiri: judul "Settings", pencarian, menu bergrup dengan judul grup kecil abu-abu, ikon garis, menu aktif berlatar. Panel kanan: judul halaman, isi berupa kartu di kolom sempit. | instagram.com/accounts/edit, akun Dzik, 27 Des 2026 |
| Fitur 21 (HP) | Dibuka dari profil lewat ikon tiga garis. Satu daftar memanjang dengan grup yang sama. Menu membuka halaman rinciannya sendiri. | [Alphr](https://www.alphr.com/gear-icon-instagram/), [Kaspersky](https://privacy.kaspersky.com/articles/instagram-android-medium/), [Gadget Hacks](https://smartphones.gadgethacks.com/how-to/16-ways-improve-your-privacy-security-instagram-0182862) |
| Fitur 22 | Huruf sistem (`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, …, Arial, sans-serif`). Teks dasar 14 px/400, judul kartu 20 px/600, tab 14 px/600, keterangan 12 px/400. Teks `rgba(0,0,0,0.9)`. Avatar bulat 48 px (postingan), 77 px (kartu profil), 24 px (kecil). Ikon garis 24 px dan 16 px. | linkedin.com/feed, diukur langsung 27 Des 2026 |

### Sumber eksplorasi untuk fitur 6 dan 7

| Sumber | Temuan | Rujukan |
|---|---|---|
| Community platform | Pencarian tidak menemukan riset desain yang khusus untuk bagian ekosistem platform komunitas. Yang ada hanya panduan umum bento grid: kartu berukuran berbeda, satu pilar diberi prioritas visual, dan grid yang semua kartunya sama keras terbaca sebagai tembok. | [Lapa Ninja](https://www.lapa.ninja/category/bento-grid/page/2), [Tailgrids](https://tailgrids.com/blocks/bento-grids) |
| Community platform (aktivitas) | Feed aktivitas langsung hanya berhasil bila lalu lintas stabil. Bila aktivitas jarang, halaman terasa sepi. Alternatifnya ringkasan angka yang menunjukkan skala tanpa perlu kejadian baru terus-menerus. Semua yang tampil harus nyata. Sumbernya blog vendor, bukan riset independen. | [Fomo](https://fomo.com/blog/social-proof-landing-page), [WiserNotify](https://wisernotify.com/blog/landing-page-social-proof/) |
| Data MasmasIT | Tabel yang ada: jobs, projects, profiles dan user_roles, courses, events, agencies dan agency_services, builds dan build_likes, discussions, articles, case_studies, team_collabs, regions. | `supabase/migrations` |
| Tipe user | Pengunjung (penasaran tapi ragu), member (mencari manfaat, pasif bila sepi), sponsor atau mitra (mencari dampak dan citra baik). | `agency-things/users/platforms/community-platform.md` |
| Fitur 8 | Gerakan otomatis yang berlangsung lebih dari 5 detik dan berjalan bersama konten lain wajib bisa dijeda (WCAG 2.2.2). Alasannya kecepatan mungkin terlalu cepat untuk dibaca. Tidak ada angka kecepatan baku. | [W3C WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [W3C carousel](https://www.w3.org/WAI/EO/Drafts/tutorials/carousels) |

## CM (Community manager)

- Kalender komunitas: tidak dibuat di fitur ini.

## RL (Regional lead)

- **RL1** (K3, RC11): PIC daerah tidak menerima uang dan tidak menandai lunas. Keluhan pembayaran diteruskan ke super admin.
- **RL2** (K7, K8, RC4): PIC bekerja hanya di daerahnya. Pilot berjalan di 2 sampai 3 daerah, tiap daerah punya satu akun regional admin.

## CG (Content & growth)

- **CG1**: satu post "Cara bayar dengan QRIS" (3 langkah, apa yang terjadi setelahnya, kapan diverifikasi). Terbit setelah uji produksi lolos.
- **CG2** (K5): aturan refund ditulis di halaman bayar dan Terms of Service sebelum QRIS diumumkan.

## BP (Business & partnership)

- **BP1** (K1): tabel fee terbuka untuk coach, talent, dan host, lengkap dengan contoh hitungan bersih, dan jelas mana yang gratis dan mana yang berbayar. Contoh: kursus Rp 100.000, fee Rp 20.000, diterima Rp 80.000.
- **BP2** (RC5): uang masuk dulu ke admin, lalu admin mentransfer bagian coach, talent, atau host (payout) paling lambat 3 hari kerja setelah lunas. Disetujui Dzik.
- **BP3** (K5): jika refund, fee tidak diambil dan item tidak masuk payout. Disetujui Dzik.

## S (System architect)

| Kode | Yang harus dijamin | Kenapa |
|---|---|---|
| S1 (RC9) | Pemilik enrollment atau RSVP tidak bisa mengganti item atau pemiliknya setelah dibuat. | Lunas hanya berlaku untuk item yang dibayar. |
| S2 (RC10) | Materi dan kuis hanya terbaca kalau modulnya gratis, kursusnya gratis, fee kursus dimatikan, enrollment lunas, atau pembaca adalah coach atau admin. | Akses harus dijaga di data, bukan hanya di tampilan. |
| S3 (RC11, K3) | Hanya super admin yang bisa mengubah status bayar, lewat jalur apa pun. Checkout hanya terbaca oleh pembayar, penerima, dan super admin. | Uang ada di Mas Tri dan Dzik. |
| S4 (RC12) | Keputusan lunas dan terbukanya akses berhasil bersama atau gagal bersama. | Kegagalan sebagian tidak boleh mengunci member. |
| S5 (RC14) | Nominal transfer tidak dipakai ulang selama 7 hari, apa pun status checkout lamanya. | Satu baris mutasi harus menunjuk satu transaksi. |
| S6 (RC15) | Item batal tidak bisa dibuatkan atau dilaporkan pembayarannya. | Tidak ada uang untuk layanan yang tidak ada. |
| S7 (RC2, RC13, RC15) | Setiap uang yang masuk tanpa pasangan yang sah tercatat sebagai kasus sampai diselesaikan, beserta siapa dan kapan. | Uang tidak boleh hilang jejak. |
| S8 (RC16) | Setiap pelunasan, termasuk manual, menghasilkan catatan nominal, fee, dan hak penerima. | Payout dan rekap fee harus lengkap. |
| S9 (RC5) | Super admin bisa melihat payout yang lewat batas, dan penerima tahu saat dananya sudah ditransfer. | Coach dan talent peduli dibayar dengan jelas. |
| S10 (RC6) | Antrean verifikasi tetap terbaca saat ramai, yang paling lama menunggu di atas. | Verifikasi manual tidak boleh ada yang terlewat. |
| S11 (RC1, RC3) | "Saya sudah bayar" tidak membuka akses. ACC Telegram hanya dari ID terdaftar. | Sudah terpenuhi di kode, harus tetap begitu. |
| S12 (RC4, K8) | PIC hanya melihat dan mengubah baris milik daerahnya. PIC tanpa daerah tidak melihat apa pun. | Sudah terpenuhi di kode (`getRegionScope`), harus tetap begitu. |

RC8 bukan bagian sistem: ganti password akun yang pernah dikirim lewat chat dan aktifkan 2FA.

## U (UI/UX engineer)

**Tipe user**

Dasar: `agency-things/users/platforms/community-platform.md` dan `marketplace.md`, serta `industries/finance-and-fintech.md`. Isi tabel disetujui Dzik; validasi lewat riset pengguna. Frekuensi dan perangkat mengikuti tipe user yang ada di platform MasmasIT (member, coach, talent, host, super admin, PIC).

| Tipe | Siapa | Sifat (dari repo) | Perilaku di sini |
|---|---|---|---|
| Utama | Member pembayar (pembeli) | Mencari manfaat; waspada, takut uang hilang, ingin transparan | Jarang, saat membeli. HP. Belum tentu paham "nominal unik" atau "mutasi". |
| Utama | Coach, talent, host (penyedia) | Menjaga reputasi, peduli pembayaran; peduli arus kas, tidak sabar soal pencairan | Mingguan. HP. Ingin tahu nominal bersih dan status transfer. |
| Pendukung | Super admin (finance operations) | Sangat teliti, sistematis | Harian. HP (Telegram) dan desktop. Paham istilah. |
| Pendukung | PIC regional (moderator) | Sukarela, peduli, rawan lelah | Menerima keluhan, tanpa akses uang. |
| Tidak langsung | Penyedia pembayaran (GoPay Merchant) | Ketat, mementingkan akurasi | Mutasi harus menunjuk satu transaksi. |
| Utama | Pengunjung landing page (fitur 6 sampai 8) | Penasaran tapi ragu | Sekali lihat, lewat HP atau desktop. Ingin tahu isi dan apakah ramai sebelum mendaftar. |
| Tidak langsung | Sponsor atau mitra (fitur 6 dan 7) | Mencari dampak dan citra baik | Melihat skala dan keaktifan komunitas dari angka dan aktivitas nyata. |

**Hierarki informasi**

- Halaman bayar: nominal, status, QR, batas waktu, langkah, tombol "Saya sudah bayar", aturan refund.
- Admin: menunggu verifikasi, kasus uang, payout terlambat, payout lain, rekap fee.
- Penerima: belum ditransfer, sudah ditransfer, rincian fee.
- Onboarding: panduan singkat di awal, lalu satu fitur untuk dicoba.
- Spotlight: urutan teratas dan jumlah like, berubah tanpa memuat ulang.
- Beranda: yang relevan untuk member dulu, lalu aktivitas komunitas.
- Ekosistem: tiga kelompok, tiap kelompok berisi area, tiap area berisi jumlah dan 2 sampai 3 baris terbaru.
- Aktivitas terkini: angka ringkasan dulu, lalu daftar terbaru dengan penanda area.

**Tampilan**

Aturan project melarang memakai referensi dari repositori Aixel (kode, komponen, library), jadi `aixel-things/docs/tampilan` dan Aixel UI tidak dipakai. Semua tampilan baru memakai komponen di `src/components/ui`. Semua tampilan disetujui Dzik. Sumber dari aplikasi serupa yang sudah ketemu:

| Untuk | Pola dari aplikasi serupa | Sumber |
|---|---|---|
| U1 | Modul terkunci tetap tampil judulnya, klik membuka ajakan beli akses (Kajabi, Thrive Apprentice). Kunci harus menjelaskan apa yang membukanya, bukan gembok polos. | [Kajabi](https://help.kajabi.com/articles/products/courses/create-a-course-paywall), [Thrive](https://thrivethemes.com/docs/hiding-locked-lessons-from-lesson-list), [GoHighLevel](https://ideas.gohighlevel.com/memberships/p/auto-advance-on-lesson-completion-and-tell-members-what-unlocks-a-locked-lesson) |
| U7 | Status payout berurutan `pending`, `in_transit`, `paid`, dan `failed` sebagai keadaan gagal. | [Stripe Connect](https://docs.stripe.com/connect/payouts-connected-accounts) |
| U8 | Halaman bayar QRIS menampilkan hitung mundur (EBANX memberi 10 menit), karena QR tidak menampilkan masa berlakunya. Status diperiksa berkala dan diganti pesan sukses setelah lunas. | [EBANX](https://docs.ebanx.com/docs/pay-in/processing/payment-methods/country-specific/indonesia/qris), [Omise](https://docs.omise.co/what-is-the-best-practice-for-integrating-paynow), [Antom](https://global.alipay.com/docs/ac/cashierpay/custom_checkout) |

U2 sampai U6 dan U9 sampai U14 belum punya sumber dari aplikasi serupa dan disetujui Dzik.

| Kode | Turunan | Tampilan |
|---|---|---|
| U1 | RC10, S2 | Modul terkunci: judul tetap terlihat, ada kalimat "Bayar untuk membuka materi" dan tombol ke pembayaran. |
| U2 | RC11, S3 | Regional admin tidak melihat tombol lunas atau reset, diganti "Menunggu verifikasi super admin". |
| U3 | RC6, S10 | Antrean menampilkan lama menunggu, urut dari terlama. |
| U4 | RC2, RC13, S7 | Kartu "Kasus uang" di admin: catat jenis, nominal, dan catatan, lalu pilih "Lunaskan" atau "Sudah direfund". Ada dialog konfirmasi. |
| U5 | RC15, S6 | Item batal: tanpa tombol bayar. Jika sudah lunas: "Dibatalkan, refund diproses admin", lalu "Sudah direfund". |
| U6 | RC16, S8 | Sebelum pelunasan manual, dialog menampilkan nominal, fee, dan penerima. |
| U7 | RC5, S9 | Penanda "Terlambat" pada payout. Penerima dapat notifikasi saat ditandai ditransfer. |
| U8 | Selesai kalau | Halaman bayar punya kalimat sendiri untuk memuat, gagal (dengan "Coba lagi"), dan tidak ditemukan. Sekarang semua gagal tampil "Pembayaran tidak ditemukan". Daftar admin juga punya kalimat kosong dan gagal. |
| U9 | RC7 | Fitur 2: setelah daftar atau login, panduan singkat menjelaskan spotlight, proyek, dan team builder, lalu mengajak mencoba satu fitur. Bisa ditutup dan tidak muncul lagi untuk yang sudah selesai. |
| U10 | K10 | Fitur 4: urutan Spotlight bergerak saat ada like baru, tanpa muat ulang halaman. |
| U11 | K9 | Fitur 4: beranda bersusunan semi-LinkedIn (profil ringkas, aktivitas, peluang), dengan susunan dan gaya sendiri, tidak meniru LinkedIn persis. |
| U12 | K12, K13, K14 | Fitur 6: section Ekosistem bergaya bento, tiga kelompok (Peluang, Belajar, Komunitas). Satu area per kelompok berukuran lebih besar. Tiap kartu menampilkan nama area, jumlah data, 2 sampai 3 baris terbaru, dan tautan ke area itu. Area kosong menampilkan kalimat sendiri, bukan kartu kosong. |
| U13 | K15, K16 | Fitur 7: kartu "Aktivitas terkini" berisi baris angka ringkasan (hanya bila ada angka bernilai), lalu daftar terbaru dengan penanda warna area yang sama dengan Ekosistem. Diam, tanpa marquee vertikal. Tulisan status sesuai kenyataan, misalnya "Diperbarui berkala". |
| U14 | K17 | Fitur 8: Stories tetap berupa baris kartu potret, hanya geraknya yang lebih lambat dan sama kecepatannya berapa pun jumlah kartu. |
| U15 | K20 | Fitur 9: bagian atas beranda berupa kotak "Mulai postingan" dengan avatar kecil, kolom tulis, dan pilihan jenis (Spotlight, Proyek, Lowongan, Event, Kursus). Tidak ada kartu member dan tidak ada section di bawah umpan. Kolom kiri dan kanan tetap. |
| U16 | K21 | Fitur 10: deretan label bergulir horizontal di atas umpan (Semua, Lowongan, Proyek, Kursus, Event, Karya). Postingan: penulis, waktu, judul bukan tautan, isi terpotong 3 baris dengan "read more" bertahap (sekitar 10 baris per tahap) dan "see less", gambar sesuai aturan LinkedIn, love dan bagikan, serta tombol buka tautan di pojok kanan bawah. |
| U17 | K22 | Fitur 11: halaman pengelola data (pelamar, kelola agency, dashboard coach) didesain ulang ala media sosial LinkedIn. Data tanpa jenis postingan (agency, layanan, Team Builder, Team Collabs, studi kasus, artikel) tampil di kolom kiri beranda. |
| U18 | K23 | Fitur 12: menu, tab, dan lencana Pesan tidak ada lagi di mana pun. |
| U19 | K24 | Fitur 13: tiap halaman pada 390 px tanpa scroll ke samping, teks terbaca, tombol mudah ditekan. |
| U20 | K25 | Fitur 14: Pengaturan berupa daftar bergrup. Desktop: menu di kiri, isi di kanan. HP: daftar dulu, lalu halaman rincian dengan tombol kembali. Isi: Ubah profil, Notifikasi, Akun dan keamanan, Bahasa, Panel peran, Ringkasan aktivitas, Keluar. Nama grup dibuat jelas dan sesuai isi menunya. |
| U21 | K26 | Fitur 15: semua kartu, tombol, kolom isian, dan chip 6 px, elemen kecil 4 px, avatar bulat. |
| U22 | K27 | Fitur 16: daftar orang dan detail profil ala LinkedIn: foto latar, foto profil, nama, headline, ringkasan, pengalaman, skill, dan aktivitas di dekat bagian atas. Bagian yang datanya belum ada tidak tampil. Tanpa tombol koneksi. |
| U23 | K27 | Fitur 16: pembuatan postingan berupa jendela dialog. Pemilih jenis di atas (Spotlight, Proyek, Lowongan, Event, Kursus), kolom isian mengikuti form masing-masing, tampilan ala media sosial LinkedIn. |
| U24 | K29 | Fitur 18: desktop tiga kolom berlebar tetap di tengah (kiri sempit, umpan paling lebar, kanan sedang), latar abu-abu muda, kartu putih bergaris tipis, jarak antar kartu sama di semua kolom. |
| U25 | K30 | Fitur 19: HP hanya menampilkan pembuat postingan, label penyaring, dan umpan. Kolom kanan dan section lain tidak tampil. Tautan tetap lewat tab Menu di bar bawah (K19). |
| U26 | K31 | Fitur 20: heading berisi avatar dan kotak "Mulai buat postingan", tanpa baris jenis. Klik membuka dialog: pemilih jenis di atas, kolom isian sesuai jenis, tombol kirim di kanan bawah. Menggantikan baris jenis di heading pada U15. |
| U27 | K32 | Fitur 21: desktop panel menu kiri yang bergulir sendiri (grup berjudul kecil, ikon garis, menu aktif berlatar) dan isi kanan berupa kartu di kolom sempit. HP: daftar bergrup satu kolom penuh, lalu halaman rincian dengan tombol kembali. |
| U28 | K33 | Fitur 22: huruf sistem, ukuran 12, 14, dan 20 px dengan tebal 400 dan 600, avatar bulat 48 px di postingan dan 24 px untuk avatar kecil, ikon garis 24 px dan 16 px. |

## E (Software engineer)

Semua memakai kode project. Tidak ada dependency baru. `aixel-things/standar.md` tidak dipakai karena aturan project melarang referensi dari repositori Aixel, jadi kepatuhan terhadapnya tidak diperiksa.

Urutan 1 (celah, bisa rilis sendiri):

- **E1** (S1): migration baru. Trigger mengunci `course_id`, `event_id`, dan `user_id` pada UPDATE, kecuali service role dan super admin.
- **E2** (S2, U1): migration baru. Fungsi akses materi dipakai policy `course_materials`, `quizzes`, dan `quiz_questions`. `course_modules` tetap terbaca untuk daftar isi.
- **E3** (S3): migration baru. Trigger pembayaran pada `bookings`, `enrollments`, `event_rsvps`, dan `agency_projects` hanya mengizinkan super admin atau service role. Policy baca `payment_checkouts` memakai `is_super_admin()`.
- **E4** (S3, U2): route `admin/payments/[table]/[id]` dan `admin/payments/checkout/[id]/telegram` memakai `withSuperAdmin`. `TELEGRAM_ADMIN_IDS` di Vercel hanya berisi Mas Tri dan Dzik.

Urutan 2 (uang tercatat):

- **E5** (S4): keputusan checkout dan update baris sumber pindah ke satu fungsi database, dipanggil `updateCheckoutDecision`. Update baris sumber saat lapor juga dicek errornya.
- **E6** (S5): pemilihan `unique_code` di `postCheckout` menolak nominal yang dipakai 7 hari terakhir.
- **E7** (S6): `getPayable` membaca status booking dan event, lalu menolak yang batal di buat dan lapor checkout.
- **E8** (S7, U4, U5): satu tabel `payment_cases` (jenis: kurang, lebih, dobel, terlambat, batal), hanya service role yang menulis, plus route super admin. Kasus "batal" dibuat otomatis saat item lunas dibatalkan, dan item itu keluar dari daftar payout.
- **E9** (S8, U6): pelunasan manual membuat baris `payment_checkouts` berstatus lunas. Constraint `unique_code` dilonggarkan agar boleh 0.
- **E10** (S9, S10, U3, U7): urutan antrean, penanda terlambat, dan notifikasi payout lewat `notify_user_i18n`.
- **E11** (U8, CG2): kalimat keadaan dan aturan refund.

Urutan 3 (fitur 2 sampai 5, kode project dipakai dulu):

- **E12** (U9): panduan fitur memakai pola `OnboardingPopup` yang sudah ada (dialog, tunda, penanda selesai per perangkat dan per akun). Tanpa dependency baru.
- **E13** (K7, K8, S12): tidak ada kode baru untuk akses. Akun regional admin dibuat lewat jalur role yang sudah ada, satu akun per daerah pilot. Hak PIC sudah dibatasi `getRegionScope`. Gelar meetup dan lapor hasil meetup tidak dikerjakan dulu (K34).
- **E14** (K10, U10): Spotlight memakai pola langganan data langsung yang sama dengan notifikasi dan pesan, dengan tabel `build_likes` atau `builds`. Bila tidak memungkinkan, polling seperti di halaman pembayaran.
- **E15** (K9, U11): susunan ulang komponen feed dan dashboard yang ada, memakai komponen di `src/components/ui`.
- **E16** (K11): impor dan ekspor CSV dan Excel sudah ada. Pekerjaan yang tersisa hanya memeriksa cakupan admin.
- **E17** (U12, K12 sampai K14): ubah susunan `ecosystem` dan `EcosystemPreview` di `src/app/page.tsx`. Pakai komponen dan token warna yang sudah ada (`wash-neutral`, `tones`). Jumlah dan baris terbaru diambil lewat pola `useFeedHomeControllers` dan layanan yang sudah ada. Data contoh (`opportunities`, `demoTalents`) tidak lagi dipakai di kartu. Tanpa dependency baru.
- **E18** (U13, K15, K16): ubah section Aktivitas terkini di `src/app/page.tsx` menjadi daftar statis. Tambah sumber kursus dan diskusi di `feedServices`. Ganti tulisan "Diperbarui real time" sesuai kenyataan.
- **E19** (U14, K17): tambah kelas `animate-marquee-slow` di `globals.css` dan pakai hanya di `TestimonialMarquee`, dengan durasi 8 detik per kartu (`style={{ animationDuration }}` dari jumlah kartu). Dengan 6 kartu hasilnya 48 detik, awalnya 45. Marquee lain tidak berubah.
- **E20** (U15, K20): di `HomeFeed`, ganti `MemberCard` dengan pembuat postingan, dan hilangkan kartu panduan fitur dan semua blok di bawah umpan. Kolom kiri dan kanan tetap.
- **E21** (U16, K21): tahap-tahap "read more" dan "see less" memakai atau memperluas `expandable-text.tsx`. Gambar Spotlight ditambah ke data aktivitas (`image_urls`, maksimal 4) lalu dirender dengan aturan satu, dua, tiga, dan empat atau lebih gambar. Judul menjadi teks biasa dan tombol buka tautan ditambah di pojok kanan bawah.
- **E22** (U17, K22): alamat halaman daftar lama dialihkan ke beranda dengan penyaring yang sesuai (parameter di alamat). Halaman pengelola didesain ulang. Data tanpa jenis postingan ditambah ke kolom kiri beranda.
- **E23** (U18, K23): hapus `src/features/messages`, `/app/pesan`, tab dan menunya, lencana, API pesan, serta notifikasi pesan. Migration baru menghapus tabel pesan, lampiran, dan trigger terkait.
- **E24** (U19, K24): periksa tiap halaman pada 390 px dan perbaiki yang melebar atau berantakan.
- **E25** (U20, K25): pecah `/app/settings` menjadi daftar grup dengan halaman rincian, dengan menu kiri di desktop.
- **E26** (U21, K26): ubah token `--radius`, `--radius-xl`, dan `--radius-2xl` di `globals.css` supaya `rounded-lg` jadi 6 px dan `rounded-md` 4 px, lalu rapikan kelas `rounded-xl`, `rounded-2xl`, dan `rounded-full` yang masih dipakai untuk kartu, tombol, dan chip.
- **E27** (U22, K27): tulis ulang `DirectoryList`, `DirectoryDetail`, dan tampilan profil dengan susunan LinkedIn, dari `profiles`, `experiences`, dan `user_skills`.
- **E28** (U23, K27): dialog pembuatan postingan memakai form yang sudah ada (`ProjectsPostForm`, `PostJob`, `EventsCreateForm`, pembuat Spotlight, dan form kursus di fitur coach).
- **E29** (K28): hapus `src/features/discussions`, `/app/discussions`, penyaring dan kartu Diskusi, serta sebutan di pencarian, moderasi admin, aktivitas pengguna, sitemap, footer, dan About. Migration baru menghapus `discussions`, `discussion_comments`, beserta policy dan trigger-nya.
- **E30** (U24, K29): ubah grid dan jarak di `HomeFeed` supaya tiga kolom berlebar tetap di tengah dengan jarak antar kartu sama. Pakai token warna latar dan kartu yang sudah ada.
- **E31** (U25, K30): kolom kanan `HomeFeed` disembunyikan di HP (`hidden lg:block`), sama seperti kolom kiri.
- **E32** (U26, K31): hapus baris `POST_KINDS` dari `Composer`. Kotak heading membuka `CreatePostDialog`, yang sudah punya pemilih jenis di dalamnya.
- **E33** (U27, K32): susun ulang `/app/settings` menjadi panel menu kiri dan isi kanan di desktop, serta daftar lalu halaman rincian dengan tombol kembali di HP, memakai komponen yang ada.
- **E34** (U28, K33): ganti `--font-sans` dan `--font-display` di `src/shared/styles/globals.css` ke huruf sistem, lalu lepas impor font yang tidak dipakai lagi di `src/app/layout.tsx`. Samakan ukuran huruf, avatar, dan ikon `lucide-react` dengan K33. Tanpa dependency baru.

Rollback: setiap migration disertai SQL pembalik. E9 tidak bisa dibalik setelah ada baris dengan kode 0.

## Q (QA engineer)

| Kode | Untuk | Jenis | Hasil yang diharapkan |
|---|---|---|---|
| Q1 | RC9, S1 | integration | Member mengganti `course_id` atau `event_id` miliknya: nilai tidak berubah. |
| Q2 | RC10, S2 | integration | Belum bayar: materi dan kuis berbayar kosong. Lunas, gratis, dan coach: terbaca. |
| Q3 | RC11, S3 | integration | Regional admin lewat API dan database: tidak bisa melunaskan, tidak melihat checkout orang lain. |
| Q4 | RC12, S4 | integration | Update sumber dipaksa gagal: checkout tetap `reported` dan bisa di-ACC ulang. |
| Q5 | RC14, S5 | unit | Nominal yang dipakai kemarin tidak terpilih lagi. |
| Q6 | RC15, S6 | integration | Bayar item batal: ditolak. |
| Q7 | RC2, RC13, S7 | integration | Kasus tercatat dengan pelaku dan waktu, dan bisa diselesaikan sekali saja. |
| Q8 | RC16, S8 | integration | Pelunasan manual muncul di payout dan rekap fee dengan nominal benar. |
| Q9 | RC5, S9 | unit dan agent-browser | Lewat batas diberi penanda. Penerima mendapat notifikasi. |
| Q10 | RC6, S10 | agent-browser | 100 antrean: terlama di atas, tidak ada yang terpotong. |
| Q11 | RC1, RC3, S11 | integration | Lapor tidak membuka akses. ID Telegram tidak terdaftar ditolak. |
| Q12 | U1 sampai U14 | agent-browser | 1440 px, 390 px, zoom 400%, keyboard penuh, axe lolos, akun kosong rapi. |
| Q13 | Tidak berubah | agent-browser | QRIS kosong: alur GoAkal tetap jalan untuk member. |
| Q14 | Semua U | agent-browser | Perangkat terlemah yang dipakai member (HP Android entry-level, jaringan lambat): halaman bayar tetap terbaca dan QR tampil. |
| Q15 | U9 | agent-browser | Panduan tampil sekali, bisa ditutup, dan tidak muncul lagi setelah selesai. Admin tidak melihatnya. |
| Q16 | RC4, S12 | integration | Regional admin hanya melihat dan mengubah baris di daerahnya. Tanpa daerah: tidak melihat apa pun. |
| Q17 | U10 | agent-browser | Like baru mengubah urutan Spotlight tanpa muat ulang. |
| Q18 | K11 | unit | Template, impor, dan ekspor CSV dan Excel berjalan (test yang ada tetap hijau). |
| Q19 | U12, RC7 | agent-browser | Ekosistem tampil rapi di 1440 px dan 390 px, area kosong punya kalimat sendiri, dan tidak ada data contoh yang tampil sebagai data nyata. |
| Q20 | K13 | agent-browser | Di HP terlemah dan aplikasi iOS (WhatsApp atau Instagram), halaman tidak setengah kosong dan tidak patah-patah. |
| Q21 | U13, K16 | agent-browser | Aktivitas terkini menampilkan 5 jenis sumber bila ada, kosong menampilkan kalimat sendiri, dan tidak ada tulisan "real time" yang tidak benar. |
| Q22 | U14, K17 | agent-browser | Kecepatan Stories sedikit lebih lambat dari awal dan tetap sama dengan 6 maupun 20 kartu. Dengan reduced motion tetap terbaca. |
| Q23 | U15 | agent-browser | Beranda tanpa kartu member dan tanpa section di bawah umpan. Kolom kiri dan kanan masih ada. |
| Q24 | U16 | agent-browser | Postingan pendek: klik tidak terjadi apa-apa. Postingan panjang: "read more" bertahap lalu "see less" kembali ke awal. Label menyaring umpan. Tombol buka tautan membuka tujuan yang benar. Gambar 1, 2, 3, dan 4 atau lebih tampil sesuai aturan. |
| Q25 | U17 | agent-browser | Alamat daftar lama mengarah ke beranda dengan penyaring yang sesuai. Halaman pengelola tampil dengan desain baru. |
| Q26 | U18 | integration | Tabel pesan tidak ada. Tidak ada tautan atau lencana Pesan. Tidak ada galat saat membuka halaman lain. |
| Q27 | U19 | agent-browser | 390 px di semua halaman: tanpa scroll ke samping. |
| Q28 | U20 | agent-browser | Pengaturan di desktop dan HP sesuai susunan, tombol kembali bekerja. |
| Q29 | U21 | agent-browser | Sudut kartu, tombol, dan chip 6 px. Avatar bulat. |
| Q30 | U22, U23 | agent-browser | Profil dan daftar orang tampil tanpa bagian kosong. Dialog membuat tiap dari lima jenis postingan dengan kolom isian yang benar. |
| Q31 | K28 | integration | Tabel diskusi tidak ada dan tidak ada tautan Diskusi yang rusak. |
| Q32 | U24 | agent-browser | 1440 px: tiga kolom sejajar di tengah dan jarak antar kartu sama. |
| Q33 | U25 | agent-browser | 390 px: beranda hanya pembuat postingan, label, dan umpan. Tidak ada "Terbuka untuk diikuti" atau talent baru. |
| Q34 | U26 | agent-browser | Heading tanpa baris jenis. Dialog bisa memilih kelima jenis dan kolom isian ikut berganti. |
| Q35 | U27 | agent-browser | Desktop: menu kiri dan isi kanan. 390 px: daftar lalu rincian, tombol kembali kembali ke daftar. |
| Q36 | U28 | agent-browser | Huruf terhitung huruf sistem, ukuran teks hanya 12, 14, dan 20 px, avatar postingan 48 px bulat. |

Contoh perilaku Q1 sampai Q22 disepakati sebelum E dikerjakan. Pekerjaan selesai bila semua E jadi, semua Q hijau dengan output asli, dan Dzik menyetujui rilis.

Test integration butuh **database uji terpisah**, bukan produksi. Ini belum tersedia atau belum saya periksa.

## Status Execute (27 Des 2026)

Semua E1 sampai E19 sudah dikerjakan di kode dan lolos `tsc`, `next build`, dan 74 unit test. Yang belum bisa dibuktikan:

- Migration 045 dan 046 belum dijalankan ke database mana pun. Test integration Q1 sampai Q16 butuh database uji terpisah.
- Test agent-browser (Q10, Q12, Q14, Q15, Q17, Q19 sampai Q22) belum dijalankan.
- E8: "Kasus uang" dibuat lewat form super admin. Kasus "batal" dibuat otomatis oleh trigger saat booking, RSVP, atau event yang sudah dibayar dibatalkan.
- E9: pelunasan manual tercatat sebagai baris `payment_checkouts` berstatus lunas dengan `unique_code` 0.
- E12: panduan fitur berupa kartu di Dasbor member (bukan popup), bisa ditutup, tersimpan per perangkat.
- E13: akun regional admin untuk PIC dibuat nanti. Gelar meetup dan "lapor hasil meetup" tidak dikerjakan dulu (K34).
- E14: Spotlight memuat ulang urutannya tiap 15 detik selama halaman terbuka (polling, bukan langganan data langsung).
- E15 (direvisi): Beranda member (`HomeFeed`) berisi bilah kartu member, kolom kiri penyaring, umpan, dan papan kanan. Halaman Pengaturan baru (`/app/settings`, menu pengguna) menampung panel peran dan ringkasan aktivitas.
- E16: impor dan ekspor CSV dan Excel loker sudah ada. Cakupan untuk admin belum diperiksa.
- E17 dan E18 (direvisi): Ekosistem jadi bento bergaya blayer.id dengan satu warna aksen primary. Halaman utama memakai endpoint publik `/api/v1/public/ecosystem` (jumlah dan beberapa judul terbaru, di-cache 60 detik). Data contoh dan marquee per kartu dihapus.
- E19: durasi marquee Stories 8 detik per kartu.
- Env Vercel `TELEGRAM_ADMIN_IDS` (E4) tidak bisa diubah dari kode. Hanya Mas Tri dan Dzik yang boleh ada di sana.
- Syarat baca materi (S2) juga memakai saklar `app_settings.lms_fee_active`: bila mati, semua modul terbaca.

## Penanggung jawab dan metrik

- Penanggung jawab: Dzikri.
- Metrik per fitur:
  - Fitur 1: persentase pembayaran dilaporkan yang diputuskan dalam 24 jam.
  - Fitur 2: ada member aktif tiap bulannya.
  - Fitur 3: tiap daerah pilot punya member (minimal).
  - Fitur 4: ada interaksi.
  - Fitur 5: banyak loker masuk dari satu file tanpa isian yang salah.
  - Fitur 6 dan 7: tampilan disetujui Dzik.
  - Fitur 8: kecepatan nyaman dibaca, disetujui Dzik.
  - Fitur 9 sampai 22: tampilan dan hasilnya disetujui Dzik.

## Status fitur 9 sampai 17

Kode fitur 9 sampai 17 sudah dikerjakan di branch `stg` (type check, 74 tes, dan build lolos).

- Selesai: beranda hanya postingan dengan kotak buat postingan, filter label, teks bertahap, gambar Spotlight, tombol buka tautan (9, 10); data lewat filter dan kolom kiri (11); Messages dan Discussions dihapus dari kode (12, 17); Pengaturan gaya Instagram (14); radius 6 px satu token (15); daftar orang dan detail profil gaya LinkedIn, dialog buat postingan 5 jenis (16).
- Belum: migrasi 045, 046, 047 belum dijalankan di database mana pun (047 menghapus tabel pesan dan diskusi, tidak bisa dibalik). Halaman pengelola (pelamar, kelola agency, dashboard coach) belum didesain ulang dan audit 390 px untuk semua halaman belum dilakukan (11, 13). Tampilan setelah login belum saya lihat langsung.

## Status fitur 18 sampai 22 (27 Des 2026)

Kode E30 sampai E34 sudah dikerjakan di branch `stg`. `tsc` dan 74 unit test lolos.

- E30: beranda tiga kolom 225, lebar sisa, dan 300 px, dibatasi 1128 px di tengah. Jarak antar kartu 8 px di semua kolom, jarak antar kolom 24 px. Latar beranda abu-abu (`bg-muted`), halaman lain tetap putih.
- E31: kolom kanan beranda tidak tampil di HP. Baris logo, pencarian, dan lonceng di atas beranda HP tetap ada, karena bar bawah tidak punya lonceng.
- E32: baris jenis postingan dihapus dari heading. Kotak "Mulai buat postingan" membuka dialog dengan pemilih jenis di dalamnya.
- E33: Pengaturan punya panel kiri yang bergulir sendiri (judul, grup, ikon 24 px, menu aktif berlatar). Isi ada di kanan, di kolom 600 px berupa kartu. Di desktop langsung terbuka di "Ubah profil". Di HP tampil daftar dulu, lalu rincian dengan tombol kembali.
- E34: halaman setelah login memakai huruf sistem, impor Inter dilepas. Avatar postingan 48 px, avatar kecil 24 px, ikon aksi 24 px, ikon kecil 16 px, judul postingan 14 px tebal 600. Landing page tetap memakai Golos Text dan Familjen Grotesk.
- Belum: `next build` tidak dijalankan karena dev server sedang memakai folder `.next`. Q32 sampai Q36 (agent-browser) belum dijalankan karena Supabase lokal gagal start (port 54322 terpakai), jadi halaman setelah login belum bisa dilihat. Paket `@fontsource-variable/inter` masih ada di `package.json`, tetapi tidak dipakai lagi.

## Menunggu

- Tidak ada. QR GoPay Merchant dan akun Telegram dari Mas Tri di-skip dulu.

## Catatan di luar scope (tidak dikerjakan)

- File materi di storage mungkin bisa diakses lewat URL langsung. Belum saya periksa; S2 hanya menutup pembacaan lewat database.
- Prspectiv (K2).
- Payout otomatis, saldo member, dan payment gateway.
- Stories bergerak otomatis tanpa tombol jeda. WCAG 2.2.2 meminta gerakan lebih dari 5 detik bisa dijeda. Tidak dikerjakan di sprint ini.
