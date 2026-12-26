# Blueprint: Sprint 1 (28 Des 2026 sampai 01 Jan 2027)

Status: **menunggu persetujuan** Dzik. Persetujuan Dzik berlaku juga untuk Mas Tri, termasuk bagian uang dan hak akses.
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
| K19 | Fitur 4 (beranda, direvisi): Beranda member untuk jaringan kerja, dengan susunan sendiri, bukan salinan situs lain. Bilah kartu member di atas, kolom kiri untuk memilih jenis postingan (jumlah hanya bila di atas nol), umpan di tengah (penulis, ringkasan, Suka berbentuk love, Bagikan), dan papan "Terbuka untuk diikuti" serta talent baru di kanan. Tanpa Stories atau avatar besar. Sidebar kiri aplikasi dihapus. Isinya pindah ke bilah atas khusus member (`MemberShell`): kotak cari, tab Beranda, Member, Lowongan, Pesan, lonceng, menu Saya (profil, pengaturan, bahasa, keluar), dan menu Jelajahi yang memuat semua tautan sidebar lama (Utama, Produk, Ekosistem, Komunitas, Kelola sesuai peran). Di HP tab yang sama ada di bar bawah dan menu Jelajahi jadi panel geser. Di HP kolom kiri jadi baris chip dan papan pindah ke bawah. Alat admin dan peran, serta ringkasan angka dan grafik, pindah ke halaman Pengaturan (`/app/settings`). Isi hanya dari data nyata, blok kosong disembunyikan. |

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

Dasar: `agency-things/users/platforms/community-platform.md` dan `marketplace.md`, serta `industries/finance-and-fintech.md`. Isi tabel adalah asumsi awal yang disetujui Dzik; validasi lewat riset pengguna. Frekuensi dan perangkat mengikuti tipe user yang ada di platform MasmasIT (member, coach, talent, host, super admin, PIC).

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

Aturan project melarang memakai referensi dari repositori Aixel (kode, komponen, library), jadi `aixel-things/docs/tampilan` dan Aixel UI tidak dipakai. Semua tampilan baru memakai komponen di `src/components/ui`. Tampilan berstatus **usulan** sampai ada pola dari aplikasi serupa yang disebut sumbernya. Sumber yang sudah ketemu:

| Untuk | Pola dari aplikasi serupa | Sumber |
|---|---|---|
| U1 | Modul terkunci tetap tampil judulnya, klik membuka ajakan beli akses (Kajabi, Thrive Apprentice). Kunci harus menjelaskan apa yang membukanya, bukan gembok polos. | [Kajabi](https://help.kajabi.com/articles/products/courses/create-a-course-paywall), [Thrive](https://thrivethemes.com/docs/hiding-locked-lessons-from-lesson-list), [GoHighLevel](https://ideas.gohighlevel.com/memberships/p/auto-advance-on-lesson-completion-and-tell-members-what-unlocks-a-locked-lesson) |
| U7 | Status payout berurutan `pending`, `in_transit`, `paid`, dan `failed` sebagai keadaan gagal. | [Stripe Connect](https://docs.stripe.com/connect/payouts-connected-accounts) |
| U8 | Halaman bayar QRIS menampilkan hitung mundur (EBANX memberi 10 menit), karena QR tidak menampilkan masa berlakunya. Status diperiksa berkala dan diganti pesan sukses setelah lunas. | [EBANX](https://docs.ebanx.com/docs/pay-in/processing/payment-methods/country-specific/indonesia/qris), [Omise](https://docs.omise.co/what-is-the-best-practice-for-integrating-paynow), [Antom](https://global.alipay.com/docs/ac/cashierpay/custom_checkout) |

U2 sampai U6 dan U9 sampai U14 belum punya sumber dari aplikasi serupa, jadi tetap **usulan**.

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
- **E13** (K7, K8, S12): tidak ada kode baru untuk akses. Akun regional admin dibuat lewat jalur role yang sudah ada, satu akun per daerah pilot. Hak PIC sudah dibatasi `getRegionScope`. Lapor hasil meetup belum ada dan butuh keputusan bentuknya sebelum dibangun.
- **E14** (K10, U10): Spotlight memakai pola langganan data langsung yang sama dengan notifikasi dan pesan, dengan tabel `build_likes` atau `builds`. Bila tidak memungkinkan, polling seperti di halaman pembayaran.
- **E15** (K9, U11): susunan ulang komponen feed dan dashboard yang ada, memakai komponen di `src/components/ui`.
- **E16** (K11): impor dan ekspor CSV dan Excel sudah ada. Pekerjaan yang tersisa hanya memeriksa cakupan admin.
- **E17** (U12, K12 sampai K14): ubah susunan `ecosystem` dan `EcosystemPreview` di `src/app/page.tsx`. Pakai komponen dan token warna yang sudah ada (`wash-neutral`, `tones`). Jumlah dan baris terbaru diambil lewat pola `useFeedHomeControllers` dan layanan yang sudah ada. Data contoh (`opportunities`, `demoTalents`) tidak lagi dipakai di kartu. Tanpa dependency baru.
- **E18** (U13, K15, K16): ubah section Aktivitas terkini di `src/app/page.tsx` menjadi daftar statis. Tambah sumber kursus dan diskusi di `feedServices`. Ganti tulisan "Diperbarui real time" sesuai kenyataan.
- **E19** (U14, K17): tambah kelas `animate-marquee-slow` di `globals.css` dan pakai hanya di `TestimonialMarquee`, dengan durasi 8 detik per kartu (`style={{ animationDuration }}` dari jumlah kartu). Dengan 6 kartu hasilnya 48 detik, awalnya 45. Marquee lain tidak berubah.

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

Contoh perilaku Q1 sampai Q22 disepakati sebelum E dikerjakan. Pekerjaan selesai bila semua E jadi, semua Q hijau dengan output asli, dan Dzik menyetujui rilis.

Test integration butuh **database uji terpisah**, bukan produksi. Ini belum tersedia atau belum saya periksa.

## Status Execute (27 Des 2026)

Semua E1 sampai E19 sudah dikerjakan di kode dan lolos `tsc`, `next build`, dan 74 unit test. Yang belum bisa dibuktikan:

- Migration 045 dan 046 belum dijalankan ke database mana pun. Test integration Q1 sampai Q16 butuh database uji terpisah.
- Test agent-browser (Q10, Q12, Q14, Q15, Q17, Q19 sampai Q22) belum dijalankan.
- E8: "Kasus uang" dibuat lewat form super admin. Kasus "batal" dibuat otomatis oleh trigger saat booking, RSVP, atau event yang sudah dibayar dibatalkan.
- E9: pelunasan manual tercatat sebagai baris `payment_checkouts` berstatus lunas dengan `unique_code` 0.
- E12: panduan fitur berupa kartu di Dasbor member (bukan popup), bisa ditutup, tersimpan per perangkat.
- E13: akun regional admin untuk PIC dibuat nanti. Fitur "lapor hasil meetup" belum dibangun karena bentuknya belum ditentukan.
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

## Menunggu

- Tidak ada. QR GoPay Merchant dan akun Telegram dari Mas Tri di-skip dulu.

## Catatan di luar scope (tidak dikerjakan)

- File materi di storage mungkin bisa diakses lewat URL langsung. Belum saya periksa; S2 hanya menutup pembacaan lewat database.
- Prspectiv (K2).
- Payout otomatis, saldo member, dan payment gateway.
- Stories bergerak otomatis tanpa tombol jeda. WCAG 2.2.2 meminta gerakan lebih dari 5 detik bisa dijeda. Tidak dikerjakan di sprint ini.
