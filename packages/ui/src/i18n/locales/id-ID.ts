/** id-ID translations（上游共享键 + Quin 自研键全量译文；待译基线已清空，缺键仍按 en-US 回落） */
const idID: Record<string, string> = {
  // 设置页：启动器 / 截图 / OCR / 录屏。
  "settings.launcher.title": "Peluncur",
  "settings.launcher.enabled": "Aktifkan hotkey global peluncur",
  "settings.launcher.enabledHint": "Saat dimatikan, pintasan pemanggil tidak akan merespons; dikte dan tangkapan layar di dalam kapsul tetap tersedia.",
  "settings.launcher.hotkeyUnavailable.accessibility": "Pintasan tidak aktif: aktifkan izin Aksesibilitas untuk Quin Work",
  "settings.launcher.hotkeyUnavailable.other": "Gagal mendaftarkan pintasan; mungkin sedang dipakai aplikasi lain",
  "settings.launcher.hotkeyUnavailable.openSettings": "Buka Pengaturan Sistem",
  "settings.launcher.hotkeyUnavailable.retry": "Periksa lagi",
  "settings.launcher.hotkeyUnavailable.tapOnly": "Tahan untuk mendikte tidak tersedia di sini; pintasan ini hanya mendukung ketuk untuk memanggil",
  "settings.launcher.shortcut": "Pintasan pemanggil",
  "settings.launcher.shortcutHint": "Biarkan kosong untuk tidak mendaftarkan hotkey global. Bawaan: {default}.",
  "settings.launcher.sound": "Suara pemberitahuan",
  "settings.launcher.soundHint": "Putar suara orisinal saat tugas selesai, salin berhasil, rana tangkapan layar, dikte, serta awal/akhir perekaman.",
  "settings.launcher.captureNote": "Tangkap dengan seret",
  "settings.launcher.captureNoteHint": "Klik tombol kamera atau seret di dalam peluncur untuk menangkap dan melampirkan.",
  "settings.launcher.captureNoteValue": "Bawaan",
  "settings.screenshot.title": "Tangkapan layar",
  "settings.screenshot.enabled": "Aktifkan alat tangkapan layar mandiri",
  "settings.screenshot.enabledHint": "Saat dimatikan, pintasan tangkapan layar mandiri dilepas; tangkapan dengan seret di peluncur tidak terpengaruh.",
  "settings.screenshot.shortcut": "Pintasan tangkapan layar",
  "settings.screenshot.shortcutHint": "Biarkan kosong untuk tidak mendaftarkan hotkey tangkapan layar mandiri; bawaan F1.",
  "settings.screenshot.delay": "Jeda tangkapan layar (detik)",
  "settings.screenshot.delayHint": "Hitung mundur sebelum membekukan layar untuk tangkapan mandiri; 0 langsung menangkap.",
  "settings.screenshot.saveDir": "Folder simpan",
  "settings.screenshot.saveDirHint": "Biarkan kosong untuk menyimpan ke folder Gambar sistem.",
  "settings.screenshot.saveDirPlaceholder": "Folder Gambar sistem",
  "settings.screenshot.template": "Templat nama berkas",
  "settings.screenshot.templateHint": "Mendukung placeholder YYYY, MM, DD, HH, mm, ss.",
  "settings.screenshot.format": "Format gambar",
  "settings.screenshot.formatHint": "Encoder WebP belum tersedia; saat ini hanya PNG dan JPEG yang dapat disimpan.",
  "settings.screenshot.formatWebpUnavailable": "WebP (encoder belum tersedia)",
  "settings.screenshot.format.png": "PNG",
  "settings.screenshot.format.jpeg": "JPEG",
  "settings.screenshot.quality": "Kualitas gambar",
  "settings.screenshot.qualityValue": "Kualitas {value}",
  "settings.screenshot.afterCopy": "Aksi setelah menyalin",
  "settings.screenshot.afterCopyHint": "Perilaku bawaan setelah tangkapan layar mandiri berhasil disalin.",
  "settings.screenshot.afterCopy.exit": "Salin lalu keluar",
  "settings.screenshot.afterCopy.pin": "Salin lalu sematkan",
  "settings.screenshot.afterCopy.save": "Salin lalu simpan",
  "settings.screenshot.afterCopy.silent": "Salin lalu keluar tanpa pemberitahuan",
  "settings.screenshot.afterCopy.launcher": "Salin lalu buka peluncur",
  "settings.screenshot.scrollInterval": "Interval tangkapan gulir (ms)",
  "settings.screenshot.scrollIntervalHint": "Interval antara pengguliran dan penangkapan, 20–2000 ms.",
  "settings.screenshot.scrollIncludeToolbar": "Sertakan bilah alat dalam tangkapan gulir",
  "settings.screenshot.scrollIncludeToolbarHint": "Secara bawaan bilah alat tangkapan layar tidak ikut ke gambar panjang.",
  "settings.screenshot.historyMaxItems": "Maksimum item riwayat",
  "settings.screenshot.historyMaxDays": "Maksimum hari riwayat",
  "settings.screenshot.scrollNote": "Tangkapan gulir",
  "settings.screenshot.scrollNoteHint": "Tangkapan gulir memerlukan injeksi roda gulir platform; versi saat ini akan memberi tahu jelas bahwa fitur ini belum didukung.",
  "settings.screenshot.scrollNoteValue": "Belum tersedia",
  "settings.ocr.title": "OCR",
  "settings.ocr.mode": "Mode pengenalan",
  "settings.ocr.modeHint": "Bawaan pengenalan luring lokal; jika beralih ke jarak jauh, hanya PNG area pilihan yang dikirim ke model visi yang Anda konfigurasikan sendiri.",
  "settings.ocr.mode.local": "Luring lokal",
  "settings.ocr.mode.remote": "Model jarak jauh",
  "settings.ocr.localNote": "Mode luring lokal",
  "settings.ocr.localNoteHint": "Windows memakai OCR sistem, macOS memakai Vision; bila kemampuan tidak tersedia akan muncul pesan yang jelas.",
  "settings.ocr.localNoteValue": "Tanpa jaringan",
  "settings.ocr.remoteBaseUrl": "Alamat antarmuka jarak jauh",
  "settings.ocr.remoteBaseUrlHint": "Isi alamat root antarmuka model visi yang kompatibel dengan OpenAI (misalnya /api/v3 atau /v1 milik Doubao / DeepSeek).",
  "settings.ocr.remoteModel": "Nama model jarak jauh",
  "settings.ocr.remoteModelHint": "Pilih model multimodal yang mendukung input gambar; rujuk dokumentasi resmi penyedia.",
  "settings.ocr.remoteModelPlaceholder": "misalnya doubao-1-5-vision-pro atau deepseek-vl",
  "settings.ocr.apiKey": "Kunci API",
  "settings.ocr.apiKeyHint": "Kunci disimpan di layanan kredensial terenkripsi sistem, tidak ditulis ke setting.json.",
  "settings.ocr.apiKeySavedHint": "Kunci tersimpan; ketik ulang untuk menimpanya.",
  "settings.ocr.apiKeyPlaceholder": "Masukkan kunci baru",
  "settings.ocr.saveApiKey": "Simpan kunci",
  "settings.ocr.apiKeySaved": "Kunci OCR jarak jauh tersimpan",
  "settings.ocr.language": "Petunjuk bahasa pengenalan",
  "settings.ocr.languageHint": "Opsional, misalnya zh-Hans / en-US; biarkan kosong untuk deteksi otomatis.",
  "settings.ocr.copyResult": "Salin teks setelah OCR",
  "settings.ocr.copyResultHint": "Salin hasil pengenalan ke papan klip secara otomatis.",
  "settings.recording.title": "Perekaman layar",
  "settings.recording.enabled": "Aktifkan perekaman layar",
  "settings.recording.enabledHint": "Saat dimatikan, hotkey dan entri perekaman layar dilepas.",
  "settings.recording.shortcut": "Pintasan perekaman layar",
  "settings.recording.shortcutHint": "Biarkan kosong untuk tidak mendaftarkan hotkey perekaman layar global.",
  "settings.recording.regionMode": "Area perekaman bawaan",
  "settings.recording.regionMode.region": "Area",
  "settings.recording.regionMode.display": "Layar saat ini",
  "settings.recording.regionMode.window": "Jendela",
  "settings.recording.systemAudio": "Audio sistem",
  "settings.recording.systemAudioHint": "Rekam suara yang diputar sistem (loopback bawaan Windows; di macOS 14.2+ perlu izin perekaman layar).",
  "settings.recording.microphone": "Mikrofon",
  "settings.recording.microphoneHint": "Rekam mikrofon juga dan campurkan dengan audio sistem.",
  "settings.recording.frameRate": "Tingkat bingkai",
  "settings.recording.resolution": "Resolusi",
  "settings.recording.resolution.720p": "720p",
  "settings.recording.resolution.1080p": "1080p",
  "settings.recording.resolution.native": "Resolusi asli",
  "settings.recording.format": "Format ekspor",
  "settings.recording.formatHint": "WebM dan MP4 direkam langsung; GIF/APNG/WebP ditranskode per frame setelah perekaman (maks. 300 frame, 12 fps).",
  "settings.recording.format.webm": "WebM (VP9/VP8 + Opus)",
  "settings.recording.formatUnavailable": "{format} (encoder belum tersedia)",
  "settings.recording.quality": "Kualitas",
  "settings.recording.qualityValue": "Kualitas {value}",
  "settings.recording.countdown": "Hitung mundur perekaman (detik)",
  "settings.recording.countdownHint": "Rentang 0–60; 0 langsung mulai merekam.",
  "settings.recording.saveDir": "Folder simpan",
  "settings.recording.saveDirPlaceholder": "Folder Video sistem",
  "settings.recording.template": "Templat nama berkas",
  "settings.recording.showCursor": "Rekam kursor mouse",
  "settings.recording.formatNote": "Encoder ekspor",
  "settings.recording.formatNoteHint": "Semua format tersedia; MP4 bergantung pada dukungan H.264 Chromium dan menampilkan galat yang jelas bila tidak tersedia.",
  "settings.recording.formatNoteValue": "WebM / MP4 / GIF / APNG / WebP",
  // 桌面启动器 / 截图 / 录屏（独立窗口）。
  "launcher.placeholder": "Beri tahu Quin Work apa yang ingin Anda lakukan…",
  "launcher.dictating": "Mendengarkan…",
  "launcher.send": "Kirim",
  "launcher.attach": "Tambah lampiran",
  "launcher.screenshot": "Tangkapan layar",
  "launcher.dictationStart": "Mulai dikte",
  "launcher.dictationStop": "Hentikan dikte",
  "launcher.selectProject": "Pilih proyek",
  "launcher.projectPickerTitle": "Pilih proyek",
  "launcher.noProject": "Tidak ada proyek tersedia",
  "launcher.noProjectHint": "Buka proyek di jendela utama terlebih dahulu, lalu kembali ke peluncur untuk mengirim tugas.",
  "launcher.removeAttachment": "Hapus lampiran",
  "launcher.needContent": "Masukkan konten atau tambahkan lampiran",
  "launcher.needPromptText": "Tambahkan deskripsi tugas",
  "launcher.needProject": "Pilih proyek terlebih dahulu",
  "launcher.pickFileFailed": "Gagal memilih berkas",
  "launcher.toast.submitFailed": "Gagal mengirim, silakan coba lagi",
  "launcher.dictation.failed": "Dikte gagal, silakan coba lagi",
  "launcher.dictation.micError": "Tidak dapat mengakses mikrofon, periksa izin sistem",
  "launcher.mini.title": "Quin mulai bekerja",
  "launcher.mini.viewTask": "Lihat tugas →",
  "launcher.onboarding.badge": "Penggunaan pertama",
  "launcher.onboarding.title": "Selamat datang di peluncur Quin Work",
  "launcher.onboarding.body": "Pilih proyek dan ketik tugas; tahan hotkey untuk berbicara, seret untuk mengambil tangkapan layar.",
  "launcher.onboarding.tipSubmit": "Setelah mengetik tugas, tekan Enter untuk menambahkannya ke daftar tugas",
  "launcher.onboarding.tipDictation": "Tahan hotkey lebih dari 0,4 detik untuk memulai dikte suara",
  "launcher.onboarding.tipCapture": "Klik tombol tangkapan layar atau seret di jendela ini untuk memilih area",
  "launcher.onboarding.shortcutHint": "Tekan {shortcut} kapan saja untuk memanggil",
  "launcher.onboarding.start": "Mulai",
  "launcher.capture.freezeFailed": "Tidak dapat menangkap layar",
  "launcher.capture.countdownHint": "Tangkapan layar akan segera dimulai",
  "launcher.capture.dragHint": "Seret untuk memilih area tangkapan layar · Esc untuk keluar",
  "launcher.capture.magnifierHint": "Shift beralih RGB/HEX · Ctrl+C menyalin nilai warna",
  "launcher.capture.colorCopied": "Nilai warna disalin {color}",
  "launcher.capture.tool.select": "Pilih / pindah",
  "launcher.capture.tool.rect": "Persegi panjang",
  "launcher.capture.tool.ellipse": "Elips",
  "launcher.capture.tool.arrow": "Panah",
  "launcher.capture.tool.line": "Garis",
  "launcher.capture.tool.pen": "Pena",
  "launcher.capture.tool.highlight": "Sorotan",
  "launcher.capture.tool.mosaic": "Mosaik",
  "launcher.capture.tool.text": "Teks",
  "launcher.capture.tool.number": "Nomor",
  "launcher.capture.tool.eraser": "Penghapus",
  "launcher.capture.strokeWidth": "Lebar garis {width}",
  "launcher.capture.undo": "Urungkan",
  "launcher.capture.redo": "Ulangi",
  "launcher.capture.copy": "Salin",
  "launcher.capture.saveAs": "Simpan sebagai",
  "launcher.capture.download": "Unduh",
  "launcher.capture.pin": "Sematkan",
  "launcher.capture.ocr": "Ekstrak teks",
  "launcher.capture.scroll": "Tangkapan gulir",
  "launcher.capture.scrollUnsupported": "Tangkapan gulir belum didukung di platform ini",
  "launcher.capture.textPlaceholder": "Ketik teks, Enter untuk konfirmasi",
  "launcher.capture.ocrResult": "Hasil pengenalan",
  "launcher.capture.ocrLoading": "Mengenali teks…",
  "launcher.capture.ocrRetry": "Coba lagi",
  "launcher.capture.ocrEmpty": "(Tidak ada teks yang dikenali)",
  "launcher.capture.ocrFailed": "Pengenalan teks gagal",
  "launcher.capture.ocrCopied": "Teks hasil pengenalan disalin",
  "launcher.capture.copyFailed": "Gagal menyalin",
  "launcher.capture.copiedToLauncher": "Disalin dan ditambahkan sebagai lampiran",
  "launcher.capture.copied": "Disalin ke papan klip",
  "launcher.capture.pinFailed": "Gagal menyematkan",
  "launcher.capture.saved": "Tersimpan",
  "launcher.capture.saveFailed": "Gagal menyimpan",
  "launcher.capture.pinned": "Disematkan ke layar",
  "launcher.ocr.modeLocal": "Lokal",
  "launcher.ocr.modeRemote": "Jarak jauh",
  "recording.countdown": "Hitung mundur",
  "recording.pause": "Jeda",
  "recording.resume": "Lanjutkan",
  "recording.stop": "Berhenti",
  "recording.cancel": "Batal",
  "recording.exporting": "Mengekspor video…",
  "recording.saved": "Rekaman disimpan",
  "recording.savedTo": "Disimpan ke {path}",
  "recording.idle": "Siap merekam",
  "recording.startFailed": "Tidak dapat memulai perekaman: {error}",
  "recording.micError": "Tidak dapat mengakses mikrofon",
  "recording.emptyRecording": "Tidak ada bingkai yang terekam",
  "recording.saveFailed": "Gagal menyimpan rekaman",
  "app.currentTheme": "Saat ini: {theme}",
  "app.login": "Hubungkan",
  "app.logout": "Putuskan koneksi",
  "app.selectFile": "Pilih file untuk memulai",
  "app.workspace": "Workspace",
  "appError.description":
    "Kesalahan pada halaman sudah ditangani sehingga aplikasi tidak menampilkan layar kosong. Coba lagi terlebih dahulu. Jika masalah berulang, segarkan aplikasi.",
  "appError.details": "Lihat tumpukan komponen",
  "appError.hint":
    "Detail diagnostik telah dicatat untuk membantu menyelidiki masalah.",
  "appError.reload": "Muat ulang aplikasi",
  "appError.restart": "Mulai ulang aplikasi",
  "appError.restartHint":
    "Memulai ulang akan menutup semua jendela aplikasi. Perubahan yang belum disimpan mungkin hilang.",
  "appError.retry": "Coba lagi",
  "appError.sectionDescription":
    "Kesalahan hanya terjadi di bagian ini sehingga bagian lain aplikasi tetap dapat berjalan. Coba lagi bagian ini terlebih dahulu. Jika masalah berulang, segarkan aplikasi.",
  "appError.sectionHint":
    "Detail diagnostik telah dicatat untuk membantu menyelidiki masalah.",
  "appError.sectionRetry": "Coba lagi bagian ini",
  "appError.sectionTitle": "Bagian ini mengalami masalah",
  "appError.title": "Aplikasi mengalami masalah",
  "appError.unknown": "Kesalahan tidak diketahui",
  "appHeader.copyClaudeJsonlPath": "Salin jalur JSONL",
  "appHeader.copyLogPath": "Salin jalur log",
  "appHeader.copyPath": "Salin jalur",
  "appHeader.copySessionId": "Salin ID sesi",
  "appHeader.copyTaskPath": "Salin jalur tugas",
  "appHeader.editorName.explorer": "File Explorer",
  "appHeader.goToProviderConfig": "Buka konfigurasi",
  "appHeader.goToProviderConfigPrefix": "Buka konfigurasi",
  "appHeader.goToProviderConfigSuffix": "",
  "appHeader.openInEditor": "Buka di {editor}",
  "appHeader.openInFileExplorer": "Buka di File Explorer",
  "appHeader.openInFileManager": "Buka di pengelola file",
  "appHeader.openInFileManagerFailed":
    "Tidak dapat membuka di pengelola file sistem",
  "appHeader.openInFinder": "Buka di Finder",
  "appHeader.openProviderConfigInEditorFailed":
    "Gagal membuka konfigurasi penyedia di {editor}",
  "appHeader.openProviderConfigWithEditorMiddle":
    "untuk membuka file konfigurasi",
  "appHeader.openProviderConfigWithEditorPrefix": "Gunakan",
  "appHeader.openProviderConfigWithEditorSuffix": "",
  "appHeader.reloadSession": "Muat ulang sesi",
  "appHeader.reloadSessionFailed": "Gagal memuat ulang sesi",
  "appHeader.reloadSessionSuccess": "Sesi berhasil dimuat ulang",
  "appHeader.selectOpenApp": "Pilih aplikasi",
  "appHeader.workspaceSessionActionLoading": "Menerapkan perubahan sesi...",
  "archives.allProjects": "Semua proyek",
  "archives.cannotDelete": "Tidak dapat dihapus sekarang",
  "archives.checking": "Memeriksa…",
  "archives.checkingDescription":
    "Tidak ada yang dihapus selama pemeriksaan ini. Batalkan kapan saja untuk menghentikan pemeriksaan selanjutnya.",
  "archives.checkingProgress": "Memeriksa sesi: {completed}/{total}…",
  "archives.clearSearch": "Hapus pencarian",
  "archives.count": "{count} sesi",
  "archives.delete": "Hapus permanen",
  "archives.deleteAll": "Hapus permanen semua",
  "archives.deleteCount": "Hapus permanen {count} sesi",
  "archives.deleteDescription":
    "Catatan sesi akan dihapus permanen dari perangkat ini atau host jarak jauhnya. Anda tidak dapat memulihkannya di aplikasi. Tinjau cakupan di bawah ini.",
  "archives.deleteFiltered": "Hapus permanen hasil filter",
  "archives.deleteItem":
    "“{title}”: percakapan, {children} sub-sesi miliknya, riwayat input dan indeks, {files} file lampiran pribadi atau catatan eksekusi",
  "archives.deleteTask": "Hapus permanen “{title}”",
  "archives.deleteTitle": "Hapus permanen {count} sesi yang diarsipkan?",
  "archives.deletedResult":
    "“{title}” telah dihapus permanen; {count} lampiran yang masih dirujuk dipertahankan.",
  "archives.empty": "Tidak ada sesi yang diarsipkan",
  "archives.groupActions": "Tindakan arsip untuk {name}",
  "archives.incomplete":
    "Penghapusan belum dikonfirmasi selesai. Coba lagi; konten yang sudah dihapus tidak dapat dipulihkan.",
  "archives.keepAttachment":
    "Lampiran {name}: dirujuk oleh {referrers}; file akan disimpan",
  "archives.keepExternal":
    "File workspace, Git/worktree, memori dan checkpoint tingkat direktori, ekspor, cadangan, dan log aplikasi berada di luar cakupan penghapusan ini.",
  "archives.keepShares":
    "Tautan berbagi yang dipublikasikan dan salinan yang dibagikan tetap tidak berubah dan dapat diakses.",
  "archives.loadFailed": "Tidak dapat memuat sesi yang diarsipkan",
  "archives.loading": "Memuat sesi yang diarsipkan…",
  "archives.localDevice": "Perangkat ini",
  "archives.nav": "Manajemen arsip",
  "archives.noResults": "Tidak ada sesi arsip yang cocok",
  "archives.none": "Tidak ada",
  "archives.previousReference": "percakapan yang dikonfirmasi sebelumnya",
  "archives.projectLabel": "Proyek",
  "archives.reason.changed":
    "Cakupan penghapusan berubah. Tinjau dan konfirmasi lagi.",
  "archives.reason.in-use":
    "Proses lain sedang menggunakan sesi ini. Tutup sesi di sana, lalu coba lagi.",
  "archives.reason.not-archived":
    "Sesi tidak lagi diarsipkan. Tidak ada yang dihapus.",
  "archives.reason.not-found":
    "Data sesi asli tidak ditemukan. Tidak ada yang dihapus.",
  "archives.reason.running":
    "Ada tugas atau input dalam antrean yang tertunda. Hentikan tugas dan selesaikan antreannya terlebih dahulu.",
  "archives.reason.unavailable":
    "Tidak dapat memeriksa atau menghapus dengan aman: host tidak tersedia, versinya tidak didukung, atau pembacaan gagal. Atasi masalahnya, lalu coba lagi.",
  "archives.removed": "Dikeluarkan",
  "archives.removedProject": "Proyek yang dikeluarkan",
  "archives.result":
    "Berhasil: {succeeded}; gagal: {failed}; dilewati: {skipped}",
  "archives.retry": "Coba lagi",
  "archives.search": "Cari sesi yang diarsipkan",
  "archives.showMore": "Tampilkan lebih banyak",
  "archives.sort.created": "Waktu dibuat",
  "archives.sort.updated": "Waktu diperbarui",
  "archives.sortLabel": "Urutkan berdasarkan",
  "archives.title": "Sesi yang diarsipkan",
  "archives.unarchive": "Batalkan arsip",
  "archives.unarchiveAll": "Batalkan arsip semuanya",
  "archives.unclassified": "Tidak terkategori",
  "archives.willDelete": "Akan dihapus",
  "archives.willKeep": "Akan disimpan",
  "archives.working": "Memproses…",
  "artifact.html.frameTitle": "Pratinjau artefak HTML (sandbox)",
  "artifact.html.showPreview": "Pratinjau",
  "artifact.html.showSource": "Sumber",
  "audit.class.bot_approval": "Persetujuan bot",
  "audit.class.bot_turn": "Putaran bot",
  "audit.class.credential": "Kredensial",
  "audit.class.destructive_tool": "Alat destruktif",
  "audit.class.login": "Masuk",
  "audit.class.member_change": "Perubahan keanggotaan",
  "audit.class.permission_grant": "Pemberian izin",
  "audit.class.sandbox_denial": "Penolakan sandbox",
  "audit.class.share": "Berbagi",
  "audit.empty":
    "Belum ada peristiwa audit. Masuk, pemberian izin, eksekusi alat destruktif, berbagi, dan perubahan keanggotaan akan muncul di sini.",
  "audit.emptyForFilter": "Belum ada peristiwa kelas ini.",
  "audit.filter.all": "Semua kelas",
  "audit.filter.class": "Kelas peristiwa",
  "audit.outcome.allowed": "Diizinkan",
  "audit.outcome.cancelled": "Dibatalkan",
  "audit.outcome.denied": "Ditolak",
  "audit.outcome.failed": "Gagal",
  "audit.outcome.succeeded": "Berhasil",
  "audit.readFailed":
    "Log audit tidak dapat dibaca. Berkas mungkin terkunci atau rusak — celah dalam jejak audit tidak pernah dilewati diam-diam, jadi periksa berkas audit.",
  "audit.refresh": "Segarkan",
  "audit.title": "Audit",
  "audit.unsupported":
    "Catatan audit tidak tersedia pada koneksi ini. Log audit hanya disimpan di mesin ini atau instans mandiri.",
  "automations.breadcrumbLabel": "Jalur otomatisasi",
  "automations.chatCreated.defaultTitle": "Tugas terjadwal",
  "automations.chatCreated.open": "Buka tugas terjadwal",
  "automations.chatCreated.scheduleFallback": "Dibuat",
  "automations.create": "Buat",
  "automations.createManually": "Buat tugas terjadwal",
  "automations.createViaChat": "Buat di chat",
  "automations.createViaChat.prompt":
    "Setiap hari kerja pukul 09.00, rangkum perubahan kode dan hal yang perlu ditindaklanjuti untuk proyek ini.",
  "automations.createdLabel": "Tugas dibuat",
  "automations.customRepeat.byDate": "Berdasarkan tanggal",
  "automations.customRepeat.byWeekday": "Berdasarkan hari dalam seminggu",
  "automations.customRepeat.compactFrequency": "Setiap {interval} {unit}",
  "automations.customRepeat.days": "hari",
  "automations.customRepeat.ends": "Berakhir",
  "automations.customRepeat.endsOption": "Pada tanggal",
  "automations.customRepeat.every": "Setiap {interval}",
  "automations.customRepeat.frequency": "Frekuensi pengulangan",
  "automations.customRepeat.hours": "jam",
  "automations.customRepeat.minutes": "mnt",
  "automations.customRepeat.monthLabel": "{month}/{year}",
  "automations.customRepeat.neverEnds": "Tidak pernah berakhir",
  "automations.customRepeat.nextMonth": "Bulan berikutnya",
  "automations.customRepeat.previousMonth": "Bulan sebelumnya",
  "automations.customRepeat.rule": "Aturan pengulangan",
  "automations.customRepeat.title": "Pengulangan khusus",
  "automations.customRepeat.unit.day": "hari",
  "automations.customRepeat.unit.hour": "jam",
  "automations.customRepeat.unit.minute": "menit",
  "automations.customRepeat.unit.month": "bulan",
  "automations.customRepeat.unit.week": "minggu",
  "automations.customRepeat.unit.year": "tahun",
  "automations.delete": "Hapus",
  "automations.delete.description":
    "Hapus “{title}”? Tindakan ini tidak dapat diurungkan.",
  "automations.delete.title": "Hapus tugas terjadwal",
  "automations.description":
    "Jadwalkan tugas berulang atau masukkan pekerjaan latar belakang ke antrean untuk dijalankan saat sistem menganggur.",
  "automations.description.populated":
    "Jalankan tugas sesuai jadwal atau kapan pun Anda membutuhkannya.",
  "automations.edit": "Edit",
  "automations.edit.createButton": "Buat tugas terjadwal",
  "automations.edit.createSubtitle":
    "Atur kapan tugas ini berjalan, apa yang dikerjakan, dan bagaimana cara menjalankannya.",
  "automations.edit.editSubtitle":
    "Sesuaikan kapan tugas ini berjalan, apa yang dikerjakan, dan bagaimana cara menjalankannya.",
  "automations.edit.newTask": "Tugas baru",
  "automations.edit.promptPlaceholder":
    "Mis. tinjau commit dari 24 jam terakhir dan rangkum kemungkinan bug serta perbaikannya",
  "automations.edit.tab.history": "Riwayat",
  "automations.edit.tab.settings": "Pengaturan",
  "automations.edit.titlePlaceholder": "Otomatisasi tanpa judul",
  "automations.empty.createManually": "Buat secara manual",
  "automations.empty.description":
    "Buat tugas untuk menjalankan instruksi secara berkala.",
  "automations.empty.title": "Belum ada tugas terjadwal.",
  "automations.error.create": "Gagal membuat tugas. Coba lagi.",
  "automations.error.createLimit":
    "Anda dapat menyimpan hingga {limit} tugas terjadwal, termasuk tugas yang dijeda, selesai, atau gagal. Hapus satu tugas sebelum membuat tugas lain.",
  "automations.error.delete": "Gagal menghapus tugas. Coba lagi.",
  "automations.error.restart": "Gagal memulai ulang tugas. Coba lagi.",
  "automations.error.targetNotFound":
    "Tugas terjadwal ini tidak ditemukan. Tugas mungkin sudah dihapus.",
  "automations.error.toggle": "Gagal memperbarui status tugas. Coba lagi.",
  "automations.error.update": "Gagal menyimpan perubahan. Coba lagi.",
  "automations.form.cancel": "Batal",
  "automations.form.createTitle": "Tugas terjadwal baru",
  "automations.form.dayOfMonth": "Tanggal {day}",
  "automations.form.editTitle": "Edit tugas terjadwal",
  "automations.form.maxRuns.label": "Jumlah eksekusi maksimum",
  "automations.form.maxRuns.placeholder": "Misalnya, 5",
  "automations.form.model.label": "Model",
  "automations.form.model.previewRetry":
    "Gagal memuat informasi model. Coba lagi",
  "automations.form.project.localRequired": "Buka proyek lokal terlebih dahulu",
  "automations.form.prompt.label": "Instruksi",
  "automations.form.prompt.placeholder":
    "Apa yang harus dilakukan tugas ini setiap kali dijalankan?",
  "automations.form.recurring.hint":
    "Nonaktifkan agar tugas berhenti setelah dijalankan sebanyak jumlah yang ditentukan.",
  "automations.form.recurring.label": "Ulangi tanpa batas",
  "automations.form.save": "Simpan",
  "automations.form.saving": "Menyimpan…",
  "automations.form.schedule.at": "pukul",
  "automations.form.schedule.label": "Jadwal",
  "automations.form.schedule.minutePrefix": "pada menit ke-",
  "automations.form.schedule.minuteSuffix": "",
  "automations.form.schedule.monthDayValue": "{day}/{month}",
  "automations.form.schedule.preview": "Jadwal pelaksanaan: {summary}",
  "automations.form.schedule.weekdaysLabel": "Pilih hari dalam seminggu",
  "automations.form.schedule.yearDateLabel": "Pilih bulan dan tanggal",
  "automations.form.status.label": "Status",
  "automations.form.title.label": "Judul tugas",
  "automations.form.title.placeholder":
    "Misalnya, ringkasan rapat standup harian",
  "automations.form.workspaceUnavailable":
    "Buka proyek yang tersedia sebelum membuat tugas terjadwal.",
  "automations.form.workspaceUnavailableLabel":
    "Tidak ada proyek yang tersedia",
  "automations.frequency.custom": "Kustom",
  "automations.frequency.daily": "Setiap hari",
  "automations.frequency.hourly": "Setiap jam",
  "automations.frequency.monthly": "Setiap bulan",
  "automations.frequency.weekdays": "Setiap hari kerja",
  "automations.frequency.weekly": "Setiap minggu",
  "automations.lifecycle.active": "Aktif",
  "automations.lifecycle.completed": "Selesai",
  "automations.lifecycle.failed": "Gagal",
  "automations.lifecycle.paused": "Dijeda",
  "automations.list.title": "Tugas terjadwal",
  "automations.moreActions": "Tindakan lainnya",
  "automations.moreIdeas": "Templat tugas terjadwal",
  "automations.nextRun": "Jadwal berikutnya: {when}",
  "automations.noWorkspace":
    "Buka workspace untuk mengelola tugas terjadwalnya.",
  "automations.pageTab.ariaLabel": "Halaman otomatisasi",
  "automations.pageTab.automation": "Otomatisasi",
  "automations.pageTab.workflow": "Alur kerja",
  "automations.pause": "Jeda",
  "automations.refresh": "Segarkan",
  "automations.refreshing": "Sedang menyegarkan…",
  "automations.restart": "Mulai ulang",
  "automations.resume": "Lanjutkan",
  "automations.retryQueued": "Percobaan ulang ke-{attempt} dalam antrean",
  "automations.runCount": "Dijalankan {count} kali",
  "automations.runCountLimited": "Dijalankan {count}/{max} kali",
  "automations.runNow": "Jalankan sekarang",
  "automations.runNowAlreadyRunning": "Tugas ini sedang berjalan",
  "automations.runNowFailed": "Gagal memicu pelaksanaan tugas",
  "automations.runNowHostMismatch":
    "Tugas ini milik perangkat lain dan tidak dapat dijalankan di sini",
  "automations.runNowQueued": "Tugas dipicu dan akan segera berjalan",
  "automations.runs.awakeHint":
    "Tugas terjadwal hanya berjalan saat komputer Anda aktif.",
  "automations.runs.col.duration": "Durasi",
  "automations.runs.col.status": "Status",
  "automations.runs.col.trigger": "Sumber",
  "automations.runs.col.triggered": "Waktu pemicu",
  "automations.runs.delete": "Hapus catatan eksekusi",
  "automations.runs.empty": "Belum ada riwayat eksekusi.",
  "automations.runs.errorUnavailable": "Rincian kesalahan tidak tersedia",
  "automations.runs.nextPage": "Berikutnya",
  "automations.runs.openSession": "Buka sesi",
  "automations.runs.openSessionFailed":
    "Proyek tujuan belum terhubung, sehingga sesi ini tidak dapat dibuka.",
  "automations.runs.prevPage": "Sebelumnya",
  "automations.runs.status.failed": "Gagal",
  "automations.runs.status.running": "Sedang berjalan",
  "automations.runs.status.skipped": "Dilewati",
  "automations.runs.status.stopped": "Dihentikan",
  "automations.runs.status.succeeded": "Berhasil",
  "automations.runs.title": "Riwayat eksekusi",
  "automations.schedule.custom": "Setiap {interval} {unit} pukul {time}",
  "automations.schedule.customDaily": "Setiap {interval} hari pukul {time}",
  "automations.schedule.customHourly":
    "Setiap {interval} jam pada menit ke-{time}",
  "automations.schedule.customMinutes": "Setiap {interval} menit",
  "automations.schedule.customMonthlyDates":
    "Setiap {interval} bulan pada tanggal {days} pukul {time}",
  "automations.schedule.customMonthlyWeekday":
    "Setiap {interval} bulan pada hari {day} pertama pukul {time}",
  "automations.schedule.customWeekly":
    "Setiap {interval} minggu pada hari {days} pukul {time}",
  "automations.schedule.customYearly":
    "Setiap {interval} tahun pada tanggal {day}/{month} pukul {time}",
  "automations.schedule.daily": "Setiap hari pukul {time}",
  "automations.schedule.hourly": "Setiap jam pada menit ke-{minute}",
  "automations.schedule.monthly":
    "Setiap bulan pada tanggal {day} pukul {time}",
  "automations.schedule.once": "Sekali saja",
  "automations.schedule.weekdays": "Setiap hari kerja pukul {time}",
  "automations.schedule.weekly": "Setiap minggu pada hari {days} pukul {time}",
  "automations.statusFilter.all": "Semua",
  "automations.statusFilter.completed": "Selesai",
  "automations.statusFilter.empty":
    "Tidak ada tugas yang cocok dengan filter ini",
  "automations.statusFilter.failed": "Gagal",
  "automations.statusFilter.inProgress": "Sedang berjalan",
  "automations.templates.unavailable": "Tidak ada templat yang tersedia",
  "automations.time.ago": "{amount} yang lalu",
  "automations.time.days": "{value} hari",
  "automations.time.hours": "{value} jam",
  "automations.time.in": "{amount} lagi",
  "automations.time.justNow": "baru saja",
  "automations.time.minutes": "{value} mnt",
  "automations.time.soon": "sebentar lagi",
  "automations.trigger.manual": "Manual",
  "automations.trigger.schedule": "Terjadwal",
  "automations.unsaved.description":
    "Perubahan Anda pada tugas terjadwal ini akan hilang",
  "automations.unsaved.discard": "Buang",
  "automations.unsaved.save": "Simpan",
  "automations.unsaved.title": "Buang draf tugas terjadwal?",
  "automations.viewHistory": "Lihat riwayat",
  "automations.weekday.0": "Min",
  "automations.weekday.1": "Sen",
  "automations.weekday.2": "Sel",
  "automations.weekday.3": "Rab",
  "automations.weekday.4": "Kam",
  "automations.weekday.5": "Jum",
  "automations.weekday.6": "Sab",
  "automations.weekday.separator": ", ",
  "automations.workspace.label": "Proyek",
  "bashOutput.empty": "Belum ada output",
  "bashOutput.error.query_failed": "Tidak dapat terhubung ke runtime tugas",
  "bashOutput.error.read_failed": "Tidak dapat membaca file output",
  "bashOutput.error.unavailable": "Tugas atau sesi tidak tersedia",
  "bashOutput.error.unsupported":
    "Runtime ini tidak mendukung output latar belakang",
  "bashOutput.fullFile": "File output lengkap",
  "bashOutput.open": "Lihat output untuk {title}",
  "bashOutput.retry": "Coba lagi",
  "bashOutput.status.running": "Berjalan",
  "bots.add": "Tambah",
  "bots.addBinding": "Tambah penautan",
  "bots.addBot": "Bot baru",
  "bots.allowedCommands": "Perintah yang diizinkan",
  "bots.allowedWorkspaces": "Akses proyek",
  "bots.allowedWorkspaces.all": "Semua",
  "bots.allowedWorkspaces.allDescription":
    "Bot ini dapat menggunakan semua proyek yang telah dikonfigurasi.",
  "bots.allowedWorkspaces.mode.all": "Semua proyek",
  "bots.allowedWorkspaces.mode.selected": "Proyek yang dipilih",
  "bots.allowedWorkspaces.selectedDescription":
    "Bot ini dapat menggunakan {count} proyek yang dipilih.",
  "bots.authorizationQr": "Kode QR otorisasi",
  "bots.bind": "Tautkan",
  "bots.bindCode": "Kode penautan",
  "bots.bindCodeCreated": "Kode penautan dibuat",
  "bots.bindCodeExpired": "Kode penautan sudah kedaluwarsa. Buat kode baru.",
  "bots.bindCodeExpires": "Kode penautan kedaluwarsa dalam {time}",
  "bots.bindCodeFailed": "Gagal membuat kode penautan: {error}",
  "bots.bindCommand": "Perintah penautan",
  "bots.bindCommandCopied":
    "Perintah penautan sudah disalin. Buka chat pribadi dengan bot, lalu tempel dan kirim perintah tersebut.",
  "bots.bindCommandCopyFailed": "Gagal menyalin perintah penautan: {error}",
  "bots.bindCommandGuide":
    "Salin perintah penautan di bawah ini, lalu kirim ke bot melalui chat pribadi.",
  "bots.bindCommandStep.copy": "Salin perintah penautan",
  "bots.bindCommandStep.openChat": "Buka chat pribadi dengan bot",
  "bots.bindCommandStep.send":
    "Tempel dan kirim perintah untuk menautkan workspace saat ini",
  "bots.bindHint": "Kirim {command} dalam chat pribadi dengan bot.",
  "bots.bindSuccess": "Berhasil ditautkan",
  "bots.binding": "Penautan",
  "bots.botMeta": "{users} pengguna tertaut · workspace {workspace}",
  "bots.botSummary": "{users} pengguna · {workspaces} workspace · {workspace}",
  "bots.botToken": "Tautkan bot",
  "bots.botTokenDescription.feishu":
    "Pindai untuk mendapatkan kredensial aplikasi.",
  "bots.botTokenDescription.lark":
    "Pindai untuk mendapatkan kredensial aplikasi.",
  "bots.botTokenDescription.telegram": "Simpan token BotFather.",
  "bots.botTokenDescription.webhook":
    "Digunakan untuk menghubungkan bot webhook ini.",
  "bots.botTokenDescription.weixin": "Kredensial disimpan setelah pemindaian.",
  "bots.boundGroups.botOff":
    "Bot nonaktif. Aktifkan bot untuk mengubah sakelar grup.",
  "bots.boundGroups.count": "{count} topik",
  "bots.boundGroups.countOne": "{count} topik",
  "bots.boundGroups.empty":
    "Belum ada grup tertaut. Mention bot dengan /enable di grup untuk menambahkannya di sini.",
  "bots.boundGroups.loadFailed":
    "Tidak dapat memuat grup. Segarkan untuk mencoba lagi.",
  "bots.boundGroups.loading": "Memuat grup…",
  "bots.boundGroups.refresh": "Segarkan",
  "bots.boundGroups.saveFailed":
    "Perubahan grup tidak dapat dikonfirmasi. Segarkan dan coba lagi.",
  "bots.boundGroups.title": "Grup tertaut",
  "bots.boundGroups.toggle": "Aktifkan grup: {name}",
  "bots.callbackSecret": "Secret callback",
  "bots.callbackSecretPlaceholder": "Secret callback",
  "bots.channel.dingding": "DingTalk",
  "bots.channel.discord": "Discord",
  "bots.channel.feishu": "Feishu",
  "bots.channel.lark": "Lark",
  "bots.channel.telegram": "Telegram",
  "bots.channel.webhook": "Webhook",
  "bots.channel.wecom": "WeCom",
  "bots.channel.weixin": "Weixin",
  "bots.connected": "Terhubung",
  "bots.copyBindCommand": "Salin perintah penautan",
  "bots.credential": "Kredensial",
  "bots.credentialPlaceholder": "Tautkan bot",
  "bots.delete": "Hapus bot",
  "bots.delete.description": "Hapus bot ini.",
  "bots.deleteConfirmDescription":
    "Konfigurasi, kredensial, dan status penautan bot akan dihapus. Tindakan ini tidak dapat dibatalkan.",
  "bots.deleteConfirmTitle": 'Hapus bot "{name}"?',
  "bots.deleteFailed": "Gagal menghapus bot: {error}",
  "bots.description": "Hubungkan chat eksternal dan webhook ke bot Quin.",
  "bots.edit.basicSettings": "Pengaturan dasar",
  "bots.edit.binding": "Pengguna tertaut",
  "bots.edit.emptyUsers":
    "Belum ada pengguna tertaut. Buat kode penautan, lalu kirim perintah penautan dalam chat pribadi dengan bot.",
  "bots.edit.userWorkspaces": "{count} workspace diizinkan",
  "bots.editDescription":
    "Tinjau status runtime, konteks default, tingkat detail balasan, dan pengguna tertaut.",
  "bots.empty": "Belum ada bot yang dikonfigurasi.",
  "bots.enabled": "Aktif",
  "bots.enabled.description":
    "Aktifkan atau nonaktifkan bot ini dan hapus status runtime-nya.",
  "bots.enabledToggle": "Aktifkan {name}",
  "bots.feishuAppId": "App ID Feishu",
  "bots.feishuAppIdPlaceholder": "Feishu App ID",
  "bots.feishuAppSecret": "App Secret Feishu",
  "bots.feishuAppSecretPlaceholder": "Feishu App Secret",
  "bots.feishuRegistration.access_denied": "Pendaftaran ditolak.",
  "bots.feishuRegistration.error": "Pendaftaran gagal.",
  "bots.feishuRegistration.expired": "Kode QR kedaluwarsa. Mulai lagi.",
  "bots.feishuRegistrationButton": "Pindai",
  "bots.feishuRegistrationDescription":
    "Pindai untuk membuat aplikasi dan menyimpan kredensial.",
  "bots.feishuRegistrationExpired": "Kode QR kedaluwarsa. Mulai lagi.",
  "bots.feishuRegistrationFailed": "Gagal memulai pendaftaran Feishu: {error}",
  "bots.feishuRegistrationQrAlt": "Kode QR pendaftaran aplikasi Feishu",
  "bots.feishuRegistrationScanHint":
    "Pindai dengan Feishu/Lark dan konfirmasi pembuatan aplikasi.",
  "bots.feishuRegistrationScanHint.feishu":
    "Pindai dengan Feishu dan konfirmasi pembuatan aplikasi.",
  "bots.feishuRegistrationScanHint.lark":
    "Pindai dengan Lark dan konfirmasi pembuatan aplikasi.",
  "bots.feishuRegistrationStarted": "Pendaftaran Feishu dimulai",
  "bots.feishuRegistrationSuccess": "Kredensial aplikasi Feishu telah diisi",
  "bots.feishuRegistrationTitle": "Pindai untuk membuat aplikasi",
  "bots.generateBindCode": "Buat kode penautan",
  "bots.group.confirmNotReceived": "Diperiksa: tidak diterima",
  "bots.group.confirmReceived": "Diperiksa: diterima",
  "bots.group.deliveryFailed": "Pengiriman Feishu gagal",
  "bots.group.deliveryUnknown": "Pengiriman Feishu belum dikonfirmasi",
  "bots.group.paused": "Sinkronisasi grup dijeda",
  "bots.group.provider.feishu": "Feishu",
  "bots.group.resend": "Kirim ulang hasil",
  "bots.group.sharedWorkspace": "Anggota berbagi file workspace.",
  "bots.group.syncing": "Balasan disinkronkan ke grup Feishu/Lark",
  "bots.listTitle": "Bot",
  "bots.loadFailed": "Gagal memuat bot: {error}",
  "bots.name": "Nama bot",
  "bots.namePlaceholder": "Nama bot",
  "bots.newBot.chooseChannel": "Pilih kanal",
  "bots.newBot.comingSoon": "Segera hadir",
  "bots.newBot.description":
    "Pilih tempat bot ini menerima pesan. Setelah memilih kanal, konfigurasikan kredensial, penautan, workspace yang diizinkan, dan default.",
  "bots.newBot.fallbackName": "Bot baru",
  "bots.newBot.providerDescription.dingding":
    "Integrasi bot DingTalk sedang direncanakan.",
  "bots.newBot.providerDescription.discord":
    "Integrasi bot Discord sedang direncanakan.",
  "bots.newBot.providerDescription.feishu":
    "Pindai untuk membuat aplikasi, lalu tautkan melalui pesan.",
  "bots.newBot.providerDescription.lark":
    "Pindai untuk membuat aplikasi, lalu tautkan melalui pesan.",
  "bots.newBot.providerDescription.telegram":
    "Buat bot, lalu tautkan melalui pesan.",
  "bots.newBot.providerDescription.webhook":
    "Terima callback dari sistem Anda sendiri dan secara opsional kirim balasan kembali.",
  "bots.newBot.providerDescription.wecom":
    "Integrasi bot WeCom sedang direncanakan.",
  "bots.newBot.providerDescription.weixin":
    "Pindai untuk login; pesan pertama akan mengaktifkannya.",
  "bots.newBot.selectProviderHint":
    "Pilih kanal di sebelah kanan untuk membuat bot.",
  "bots.newBot.title": "Bot baru",
  "bots.notConnected": "Tidak terhubung",
  "bots.openBotFather": "Buka BotFather",
  "bots.privateDelivery.retry": "Kirim ulang balasan",
  "bots.privateDelivery.retryFailed":
    "Pengiriman gagal. Periksa detail kesalahan sebelum mencoba lagi.",
  "bots.privateDelivery.retryHint":
    "Mengirim ulang balasan lengkap sebagai teks. Konten yang sudah diterima mungkin terduplikasi.",
  "bots.provider": "Kanal",
  "bots.providerSettings": "Pengaturan kanal",
  "bots.providerSettings.discord": "Dukungan Discord belum tersedia.",
  "bots.providerSettings.feishu":
    "Pindai untuk mendapatkan kredensial aplikasi.",
  "bots.providerSettings.lark": "Pindai untuk mendapatkan kredensial aplikasi.",
  "bots.providerSettings.telegram": "Simpan token BotFather.",
  "bots.providerSettings.webhook":
    "Webhook menggunakan secret callback untuk permintaan masuk dan URL keluar opsional untuk balasan.",
  "bots.providerSettings.wecom": "Dukungan WeCom belum tersedia.",
  "bots.providerSettings.weixin":
    "Kredensial disimpan setelah pemindaian; pesan Weixin pertama mengaktifkan chat.",
  "bots.refresh": "Segarkan bot",
  "bots.removeSecret": "Hapus secret",
  "bots.removeSecretFailed": "Gagal menghapus secret: {error}",
  "bots.replyGranularity": "Tingkat detail balasan bot",
  "bots.replyGranularity.assistantChanges": "Balasan standar",
  "bots.replyGranularity.assistantChanges.description":
    "Kirim teks asisten dan perubahan file, tanpa progres panggilan alat.",
  "bots.replyGranularity.assistantToolcallsChanges": "Balasan lengkap",
  "bots.replyGranularity.assistantToolcallsChanges.description":
    "Kirim teks asisten, progres panggilan alat, dan perubahan file.",
  "bots.replyGranularity.description": "Tingkat detail pesan.",
  "bots.replyGranularity.streamingCard": "Kartu streaming",
  "bots.replyGranularity.streamingCard.description":
    "Hanya Feishu/Lark yang mendukung kartu streaming Card JSON 2.0, dengan panggilan alat hanya ditampilkan sebagai ringkasan yang diciutkan.",
  "bots.replyGranularity.summaryChanges": "Balasan ringkasan",
  "bots.replyGranularity.summaryChanges.description":
    "Kirim hanya hasil akhir dan ringkasan perubahan untuk notifikasi yang lebih tenang.",
  "bots.resetState": "Atur ulang status",
  "bots.runtime.botDisabled": "Bot dinonaktifkan.",
  "bots.runtime.boundConnectionInterrupted": "Terputus",
  "bots.runtime.boundConnectionInterruptedDescription":
    "Bot sudah ditautkan, tetapi koneksi persistennya terputus.",
  "bots.runtime.cannotConnectFeishu": "Tidak dapat terhubung ke Feishu",
  "bots.runtime.cannotConnectLark": "Tidak dapat terhubung ke Lark",
  "bots.runtime.connectionBlocksBinding":
    "Bot tidak dapat menerima pesan, sehingga penautan untuk sementara tidak tersedia.",
  "bots.runtime.connectionFailed": "Koneksi bot gagal",
  "bots.runtime.credentialsSavedConnectionFailedDescription":
    "Kredensial aplikasi sudah disimpan, tetapi koneksi persisten gagal.",
  "bots.runtime.deliveryFailed": "Pengiriman balasan bot gagal",
  "bots.runtime.deliveryFailedDescription":
    "Pesan tidak dapat dikirim. Bagikan detail di bawah untuk pemecahan masalah. Pemberitahuan ini akan hilang setelah pengiriman berikutnya berhasil.",
  "bots.runtime.errorCode": "Kode kesalahan",
  "bots.runtime.errorDetail": "Detail",
  "bots.runtime.feishuConnectionFailed": "Koneksi ke Feishu gagal",
  "bots.runtime.feishuConnectionInterrupted": "Koneksi ke Feishu terputus",
  "bots.runtime.feishuConnectionRecoverySuggestion":
    "Jumlah koneksi persisten mungkin sudah mencapai batas, atau Feishu sedang sibuk. Coba lagi nanti. Jika masalah berlanjut, tautkan bot baru.",
  "bots.runtime.feishuWebSocketConnecting":
    "WebSocket Feishu sedang menghubungkan.",
  "bots.runtime.feishuWebSocketRunning": "WebSocket Feishu sedang berjalan.",
  "bots.runtime.feishuWebSocketStarting": "WebSocket Feishu sedang dimulai.",
  "bots.runtime.feishuWebSocketStopped": "WebSocket Feishu telah berhenti.",
  "bots.runtime.larkConnectionFailed": "Koneksi ke Lark gagal",
  "bots.runtime.larkConnectionInterrupted": "Koneksi ke Lark terputus",
  "bots.runtime.larkConnectionRecoverySuggestion":
    "Jumlah koneksi persisten mungkin sudah mencapai batas, atau Lark sedang sibuk. Coba lagi nanti. Jika masalah berlanjut, tautkan bot baru.",
  "bots.runtime.telegramLongPollingHandledElsewhere":
    "Jendela Quin lain menangani long polling Telegram.",
  "bots.runtime.telegramLongPollingRunning":
    "Long polling Telegram sedang berjalan.",
  "bots.runtime.telegramLongPollingStarting":
    "Long polling Telegram sedang dimulai.",
  "bots.runtime.telegramLongPollingStopped":
    "Long polling Telegram telah berhenti.",
  "bots.runtime.telegramPollingFailedRetrying":
    "Polling Telegram gagal; mencoba lagi.",
  "bots.runtime.telegramTokenMissing":
    "Kredensial bot Telegram tidak tersedia.",
  "bots.runtime.unknownError": "Kesalahan koneksi tidak diketahui",
  "bots.runtime.weixinLongPollingRunning":
    "Long polling Weixin sedang berjalan.",
  "bots.runtime.weixinLongPollingStarting":
    "Long polling Weixin sedang dimulai.",
  "bots.runtime.weixinLongPollingStopped":
    "Long polling Weixin telah berhenti.",
  "bots.saveFailed": "Gagal menyimpan bot: {error}",
  "bots.saveSecret": "Simpan",
  "bots.saveSecrets": "Simpan secret",
  "bots.saveSuccess": "Bot disimpan",
  "bots.scanQrCode": "Pindai kode QR",
  "bots.setup.allowedAll": "Izinkan semua workspace (*)",
  "bots.setup.allowedAllDescription":
    "Bot ini dapat menggunakan semua workspace yang dikonfigurasi.",
  "bots.setup.allowedAllShort": "Semua",
  "bots.setup.allowedSelected": "Izinkan hanya workspace terpilih",
  "bots.setup.allowedSelectedShort": "Terpilih",
  "bots.setup.allowedWorkspaces": "Workspace yang diizinkan",
  "bots.setup.bindAdvanceIn": "Melanjutkan dalam {seconds} dtk.",
  "bots.setup.bindBot": "Tautkan bot",
  "bots.setup.bindCodeCreating": "Membuat kode penautan...",
  "bots.setup.bindDescription":
    "Buat kode penautan, lalu kirim perintah penautan di chat pribadi bot.",
  "bots.setup.bindExpiresIn": "Kode penautan kedaluwarsa dalam {time}",
  "bots.setup.bindRegenerating":
    "Kode penautan kedaluwarsa. Membuat kode baru...",
  "bots.setup.bound":
    "{count} pengguna tertaut. Lanjutkan untuk mengonfigurasi bot ini.",
  "bots.setup.callbackUrlDescription.webhook":
    "Sistem eksternal Anda harus mengirim callback pesan masuk ke alamat ini. Balasan keluar asinkron tetap menggunakan URL Webhook yang dimasukkan di sebelah kiri.",
  "bots.setup.callbackUrlDescription.webhookBind":
    "Pengikatan webhook menggunakan endpoint yang sama: kirim permintaan callback pribadi ke sini dengan text = /bind <code>.",
  "bots.setup.callbackUrlTitle": "URL Callback",
  "bots.setup.chooseBot": "Pilih bot",
  "bots.setup.createAndTest": "Uji dan lanjutkan",
  "bots.setup.createBot": "Buat bot",
  "bots.setup.discardConfirm": "Buang penyiapan",
  "bots.setup.discardDescription":
    "Alur penyiapan ini belum selesai. Bot sementara akan dihapus.",
  "bots.setup.discardTitle": "Buang bot ini?",
  "bots.setup.finish": "Selesai",
  "bots.setup.footer.bind":
    "Kode penautan awalnya mengizinkan semua workspace; cakupan akhir disimpan di langkah berikutnya.",
  "bots.setup.footer.choose": "Pilih bot yang didukung untuk melanjutkan.",
  "bots.setup.footer.create":
    "Uji konektivitas harus berhasil sebelum penautan.",
  "bots.setup.footer.set":
    "Setelah selesai, bot akan diaktifkan dan muncul di daftar bot yang ditambahkan.",
  "bots.setup.guide.bindTitle": "Panduan penautan",
  "bots.setup.guide.createNote":
    "Siapkan sisi pihak ketiga terlebih dahulu, lalu kembali dan klik Uji dan lanjutkan.",
  "bots.setup.guide.createTitle": "Panduan persiapan",
  "bots.setup.guide.feishu.bind.1":
    "Instal aplikasi ke tenant Anda dan buka chat langsung dengan bot.",
  "bots.setup.guide.feishu.bind.2":
    "Kirim {command} di chat langsung tersebut.",
  "bots.setup.guide.feishu.bind.3":
    "Kembali ke sini setelah penautan berhasil untuk menyelesaikan pengaturan default workspace dan CLI.",
  "bots.setup.guide.feishu.create.1":
    "Buat aplikasi mandiri di konsol pengembang Feishu/Lark dan aktifkan kemampuan bot.",
  "bots.setup.guide.feishu.create.2":
    "Salin App ID dan App Secret, lalu aktifkan event koneksi persisten untuk `im.message.receive_v1` dan aksi kartu.",
  "bots.setup.guide.feishu.create.3":
    "Pilih domain Feishu atau Lark yang sesuai di sini, lalu tempelkan kredensial ke formulir.",
  "bots.setup.guide.telegram.bind.1":
    "Kembali ke Telegram dan buka chat pribadi dengan bot yang Anda buat.",
  "bots.setup.guide.telegram.bind.2":
    "Jika chat belum pernah dimulai, tekan Start atau kirim pesan apa pun terlebih dahulu, lalu kirim {command}.",
  "bots.setup.guide.telegram.bind.3":
    "Kembali ke sini setelah Telegram mengonfirmasi penautan berhasil.",
  "bots.setup.guide.telegram.create.1":
    "Buka @BotFather di Telegram dan buat bot baru.",
  "bots.setup.guide.telegram.create.2":
    "Salin token HTTP API yang diberikan BotFather dan tempelkan ke formulir ini.",
  "bots.setup.guide.telegram.create.3":
    "Sebaiknya buka chat pribadi bot sekarang karena perintah penautan harus dikirim di sana.",
  "bots.setup.guide.webhook.bind.1":
    "Kirim callback pesan pribadi dengan POST ke endpoint `/api/bots/webhook` milik Quin.",
  "bots.setup.guide.webhook.bind.2":
    'Payload setidaknya harus menyertakan botId ini, userId yang tetap, `chatType: "private"`, dan text diatur ke {command}.',
  "bots.setup.guide.webhook.bind.3":
    "Jika bot menggunakan secret, kirim juga `x-quin-bot-secret`; lalu kembali ke sini setelah penautan berhasil.",
  "bots.setup.guide.webhook.create.1":
    "Mode webhook tidak memerlukan bot bawaan di produk pihak ketiga; integrasi Anda hanya perlu mengirim pesan dengan POST ke Quin.",
  "bots.setup.guide.webhook.create.2":
    "Tetapkan secret bersama terlebih dahulu; tambahkan juga URL webhook keluar jika Anda ingin balasan asinkron dikirim kembali.",
  "bots.setup.guide.webhook.create.3":
    "Gunakan satu userId tetap untuk setiap pengguna eksternal agar penautan dan konteks selanjutnya merujuk ke orang yang sama.",
  "bots.setup.guide.weixin.bind.1":
    "Buka chat langsung Weixin yang ingin Anda tautkan.",
  "bots.setup.guide.weixin.bind.2": "Kirim {command}.",
  "bots.setup.guide.weixin.bind.3":
    "Kembali ke sini setelah penautan berhasil untuk menyelesaikan pengaturan default workspace dan CLI.",
  "bots.setup.guide.weixin.create.1":
    "Mulai login QR Weixin, pindai kode QR dengan Weixin, lalu konfirmasi di ponsel Anda.",
  "bots.setup.guide.weixin.create.2":
    "Quin menyimpan bot_token dari iLink secara otomatis; setelah memindai, kirim pesan apa pun ke bot di Weixin untuk mengaktifkan chat.",
  "bots.setup.guide.weixin.create.3":
    "Quin menggunakan klien iLink bawaan: `/ilink/bot/getupdates` untuk long polling dan `/ilink/bot/sendmessage` untuk balasan.",
  "bots.setup.next": "Berikutnya",
  "bots.setup.refreshBindCode": "Segarkan kode",
  "bots.setup.setBot": "Atur bot",
  "bots.setup.testFailed": "Uji konektivitas gagal",
  "bots.setup.testSuccess": "Uji konektivitas berhasil",
  "bots.setupDescription.bindBot":
    "Buat kode penautan dan tautkan akun di chat pribadi bot.",
  "bots.setupDescription.chooseBot":
    "Pilih bot chat pihak ketiga yang akan dihubungkan.",
  "bots.setupDescription.createBot":
    "Masukkan kredensial bot atau webhook. Langkah berikutnya akan menguji konektivitas terlebih dahulu.",
  "bots.setupDescription.setBot":
    "Atur konteks default, workspace yang diizinkan, dan tingkat detail balasan pihak ketiga.",
  "bots.storageRecovery.action": "Cadangkan dan pulihkan",
  "bots.storageRecovery.backupDescription":
    "Berkas yang rusak dicadangkan dulu di direktori aslinya. Jika pencadangan gagal, pemulihan berhenti. Kredensial dan riwayat tugas dipertahankan.",
  "bots.storageRecovery.configImpact":
    "Berkas konfigurasi rusak. Bot yang ada harus ditambahkan lagi setelah pemulihan.",
  "bots.storageRecovery.confirm": "Konfirmasi pemulihan",
  "bots.storageRecovery.confirmTitle": "Cadangkan dan pulihkan data Bot?",
  "bots.storageRecovery.description":
    "{files} rusak. Cadangkan dan bangun ulang untuk melanjutkan menambah bot.",
  "bots.storageRecovery.failed":
    "Pemulihan tidak selesai. Periksa izin direktori dan ruang disk kosong, lalu coba lagi. Jika data berubah, tinjau pemulihan lagi.",
  "bots.storageRecovery.stateImpact":
    "Berkas status rusak. Konfigurasi bot dipertahankan, tetapi asosiasi tugas saat ini, otorisasi grup, dan kursor pesan diatur ulang. Mulai sesi baru atau otorisasi grup lagi.",
  "bots.storageRecovery.success":
    "Cadangan dan pemulihan selesai. Anda bisa menambah bot lagi. Cadangan ada di direktori asli berkas.",
  "bots.storageRecovery.title": "Data bot perlu dipulihkan",
  "bots.telegramBotFatherQrAlt": "Kode QR BotFather di Telegram",
  "bots.telegramBotFatherScanHint":
    "Pindai untuk membuka BotFather, lalu buat bot dan tempelkan tokennya.",
  "bots.telegramBotToken": "Tautkan bot",
  "bots.test": "Uji",
  "bots.testFailed": "Pengujian bot gagal: {error}",
  "bots.title": "Bot",
  "bots.topic.context": "Latar belakang dan ringkasan giliran",
  "bots.topic.correction":
    "Kirim koreksi sebagai permintaan baru. Catatan asli tetap disimpan.",
  "bots.topic.coverage":
    "{count} pesan diskusi diarsipkan; hanya rentang yang telah dibaca yang tercakup.",
  "bots.topic.details": "Detail topik",
  "bots.topic.gap":
    "{count} pesan diskusi diarsipkan; sebagian riwayat tidak tercakup.",
  "bots.topic.historyOff":
    "Riwayat topik nonaktif; hanya permintaan saat ini dan referensi eksplisit yang dikirim.",
  "bots.topic.historyOn":
    "Mention berikutnya akan membaca diskusi topik yang baru.",
  "bots.topic.loading": "Memuat konteks…",
  "bots.topic.open": "Buka topik di Feishu / Lark",
  "bots.topic.unavailable": "Konteks tidak tersedia. Coba lagi nanti.",
  "bots.unbind": "Lepas tautan",
  "bots.unbindFailed": "Gagal melepas tautan bot: {error}",
  "bots.unbindSuccess": "Tautan bot dilepas",
  "bots.unbound": "Belum ditautkan",
  "bots.userCount": "{count} pengguna",
  "bots.webhookAuthHeaderName": "Nama header autentikasi",
  "bots.webhookOutboundUrl": "URL webhook keluar",
  "bots.webhookSecret": "Secret webhook",
  "bots.webhookSecretPlaceholder": "Secret webhook",
  "bots.webhookUrl": "URL Webhook",
  "bots.webhookUrlPlaceholder": "URL webhook keluar",
  "bots.weixinActivationHint":
    "Kirim pesan apa pun ke bot di Weixin; pesan pertama akan menerima sambutan dan panduan perintah.",
  "bots.weixinBotToken": "bot_token Weixin",
  "bots.weixinBotTokenPlaceholder":
    "Disimpan setelah login QR; Anda juga dapat menempelkan bot_token secara manual",
  "bots.weixinRegistration.error": "Gagal masuk.",
  "bots.weixinRegistration.expired": "Kode QR sudah kedaluwarsa. Mulai lagi.",
  "bots.weixinRegistration.pending": "Menunggu pemindaian",
  "bots.weixinRegistration.scanned": "Sudah dipindai, menunggu konfirmasi",
  "bots.weixinRegistration.success": "Berhasil masuk",
  "bots.weixinRegistrationButton": "Pindai",
  "bots.weixinRegistrationDescription":
    "Pindai untuk login, lalu kirim pesan apa pun di Weixin untuk mengaktifkan chat.",
  "bots.weixinRegistrationFailed": "Gagal memulai login QR Weixin: {error}",
  "bots.weixinRegistrationQrAlt": "Kode QR login Weixin",
  "bots.weixinRegistrationScanHint":
    "Pindai dengan Weixin dan konfirmasi login.",
  "bots.weixinRegistrationStarted": "Login QR Weixin dimulai",
  "bots.weixinRegistrationSuccess":
    "Bot Weixin tertaut. Kirim pesan apa pun di Weixin untuk mengaktifkannya.",
  "bots.weixinRegistrationTitle": "Login QR Weixin",
  "browser.addressPlaceholder": "Masukkan URL dan tekan Enter",
  "browser.back": "Kembali",
  "browser.close": "Tutup panel browser",
  "browser.design.contextUnavailable":
    "Tidak ada kolom pesan yang dapat menerima pilihan ini. Buka dulu percakapan yang dapat diedit.",
  "browser.design.panel": "Panel penyesuaian",
  "browser.design.pluginCheckFailed":
    "Gagal memuat status plugin Design. Coba lagi.",
  "browser.design.pluginRequired.action": "Buka halaman plugin",
  "browser.design.pluginRequired.description":
    "Untuk memilih elemen, instal dan aktifkan plugin Design. Buka halaman plugin untuk menyiapkannya.",
  "browser.design.pluginRequired.title": "Plugin Design diperlukan",
  "browser.design.slideNext": "Slide berikutnya",
  "browser.design.slidePrev": "Slide sebelumnya",
  "browser.design.toolbar": "Alat desain",
  "browser.design.variant": "Versi",
  "browser.design.variant.all": "Semua versi",
  "browser.desktopOnly": "Panel browser hanya tersedia di desktop",
  "browser.devtools": "Buka DevTools",
  "browser.elementPicker.cancel": "Batalkan pemilihan elemen",
  "browser.elementPicker.popover.background": "Latar belakang",
  "browser.elementPicker.popover.color": "Warna",
  "browser.elementPicker.popover.font": "Font",
  "browser.elementPicker.start": "Pilih elemen halaman untuk chat",
  "browser.elementPickerFailed": "Gagal memilih elemen halaman: {message}",
  "browser.empty": "Tempel atau ketik URL untuk membuka halaman.",
  "browser.export.failed": "Ekspor gagal. Coba lagi.",
  "browser.export.pdf": "Ekspor sebagai PDF",
  "browser.export.png": "Ekspor sebagai PNG",
  "browser.export.success": "Diekspor ke {path}",
  "browser.forward": "Maju",
  "browser.guestFailed.description":
    "Proses browser berhenti sebelum sempat menampilkan halaman. Anda dapat mencoba lagi setelah memeriksa lingkungan sistem.",
  "browser.guestFailed.detail":
    "Proses perenderan: {reason} (kode keluar {exitCode})",
  "browser.guestFailed.retry": "Coba jalankan browser lagi",
  "browser.guestFailed.title": "Browser bawaan gagal dimulai",
  "browser.hide": "Sembunyikan browser",
  "browser.invalidUrl":
    "Hanya URL dengan skema http, https, file, about, dan data yang didukung",
  "browser.loadError.certHint":
    'Jika Anda memercayai alamat ini, aktifkan "Abaikan kesalahan sertifikat" di Pengaturan → Browser → Keamanan, lalu mulai ulang aplikasi untuk mengaksesnya.',
  "browser.loadError.certTitle": "Sertifikat HTTPS situs ini tidak dipercaya",
  "browser.loadError.retry": "Muat ulang",
  "browser.loadError.title": "Halaman ini tidak dapat dibuka",
  "browser.loadFailed": "Gagal memuat halaman: {message}",
  "browser.more": "Tindakan browser lainnya",
  "browser.openExternal": "Buka di browser default",
  "browser.permission.allowAlways": "Izinkan di situs ini",
  "browser.permission.allowOnce": "Izinkan sekali",
  "browser.permission.blockAlways": "Blokir",
  "browser.permission.cancel": "Batal",
  "browser.permission.clipboardRead": "membaca clipboard",
  "browser.permission.close": "Tutup",
  "browser.permission.connect": "Hubungkan",
  "browser.permission.denyThisTime": "Jangan izinkan",
  "browser.permission.deviceBluetooth": "perangkat Bluetooth",
  "browser.permission.deviceHid": "perangkat HID",
  "browser.permission.deviceSerial": "perangkat serial",
  "browser.permission.deviceTitle": "{origin} ingin menghubungkan perangkat",
  "browser.permission.deviceUsb": "perangkat USB",
  "browser.permission.fileSystem": "akses file",
  "browser.permission.geolocation": "lokasi",
  "browser.permission.idleDetection": "deteksi ketidakaktifan",
  "browser.permission.keyboardLock": "penguncian keyboard",
  "browser.permission.media": "kamera dan mikrofon",
  "browser.permission.mediaAudio": "mikrofon",
  "browser.permission.mediaBoth": "kamera dan mikrofon",
  "browser.permission.mediaVideo": "kamera",
  "browser.permission.midi": "perangkat MIDI",
  "browser.permission.notifications": "notifikasi",
  "browser.permission.promptAriaLabel": "Permintaan izin situs",
  "browser.permission.readError": "Gagal memuat izin.",
  "browser.permission.reset": "Atur ulang izin situs",
  "browser.permission.resetDone":
    "Izin telah diatur ulang. Muat ulang halaman untuk meminta akses kembali.",
  "browser.permission.resetError": "Gagal menyelesaikan pengaturan ulang izin.",
  "browser.permission.retry": "Coba lagi",
  "browser.permission.saveError": "Gagal menyimpan perubahan izin.",
  "browser.permission.saved":
    "Izin diperbarui. Muat ulang halaman untuk menerapkan perubahan pada sumber daya yang sedang digunakan.",
  "browser.permission.screenGroup.screen": "Seluruh layar",
  "browser.permission.screenGroup.window": "Jendela",
  "browser.permission.screenShareDescription":
    "Pilih layar atau jendela yang ingin dibagikan. Pilihan ini hanya berlaku untuk sesi ini.",
  "browser.permission.screenShareTitle": "{origin} ingin membagikan layar Anda",
  "browser.permission.settings": "Izin situs",
  "browser.permission.share": "Bagikan",
  "browser.permission.siteInfo": "Lihat informasi situs",
  "browser.permission.speakerSelection": "pemilihan keluaran audio",
  "browser.permission.stateAllow": "Izinkan",
  "browser.permission.stateAsk": "Tanyakan",
  "browser.permission.stateDeny": "Blokir",
  "browser.permission.storageAccess": "akses penyimpanan",
  "browser.permission.unknownCapability": "fitur yang tidak dikenal",
  "browser.permission.unsupported": "Izin situs tersedia di browser desktop.",
  "browser.permission.wantsToUse": "ingin menggunakan",
  "browser.permission.windowManagement": "pengelolaan jendela",
  "browser.recentVisits.remove": "Hapus dari daftar kunjungan terbaru",
  "browser.recentVisits.title": "Baru dikunjungi",
  "browser.reload": "Segarkan",
  "browser.resizeDuringOperationWarning":
    "Ukuran browser berubah dan dapat memengaruhi tindakan otomatis yang sedang berlangsung",
  "browser.responsive.dimensionRangeError":
    "Masukkan bilangan bulat antara {min} dan {max}",
  "browser.responsive.enter": "Viewport berukuran bebas",
  "browser.responsive.exit": "Keluar dari mode viewport berukuran bebas",
  "browser.responsive.fitToWindow": "Sesuaikan dengan jendela",
  "browser.responsive.height": "Tinggi viewport browser",
  "browser.responsive.preset": "Preset perangkat",
  "browser.responsive.preset.custom": "Kustom",
  "browser.responsive.preset.desktop": "Desktop",
  "browser.responsive.preset.phone": "Ponsel",
  "browser.responsive.preset.slide": "Slide",
  "browser.responsive.preset.tablet": "Tablet",
  "browser.responsive.resizeHeight": "Ubah tinggi viewport browser",
  "browser.responsive.resizeWidth": "Ubah lebar viewport browser",
  "browser.responsive.viewport": "Viewport browser berukuran bebas",
  "browser.responsive.width": "Lebar viewport browser",
  "browser.responsive.zoom": "Zoom pratinjau browser",
  "browser.show": "Tampilkan browser",
  "browser.title": "Browser",
  "browser.toggle": "Tampilkan/sembunyikan browser",
  "canvas.addToContext": "Tambahkan ke chat",
  "canvas.alignBottom": "Rata bawah",
  "canvas.alignCenterX": "Tengah horizontal",
  "canvas.alignCenterY": "Tengah vertikal",
  "canvas.alignLeft": "Rata kiri",
  "canvas.alignMenu": "Ratakan dan distribusikan",
  "canvas.alignRight": "Rata kanan",
  "canvas.alignTop": "Rata atas",
  "canvas.batch.hint":
    "Tindakan di sini berlaku untuk semua item terpilih; ganti nama atau beri catatan satu per satu.",
  "canvas.batch.title": "{count} dipilih",
  "canvas.board.action.clear": "Kosongkan kanvas",
  "canvas.board.action.copyFailed":
    "Gagal menyalin: browser memblokir akses papan klip",
  "canvas.board.action.copyImage": "Salin sebagai gambar",
  "canvas.board.action.deleteSelection": "Hapus pilihan",
  "canvas.board.action.duplicate": "Duplikat",
  "canvas.board.action.filter": "Pilih menurut jenis",
  "canvas.board.action.search": "Cari di kanvas",
  "canvas.board.action.transparent": "Ekspor PNG berlatar transparan",
  "canvas.board.background.crosses": "Silang",
  "canvas.board.background.dots": "Titik",
  "canvas.board.background.iso": "Isometrik",
  "canvas.board.background.label": "Latar",
  "canvas.board.background.lines": "Garis",
  "canvas.board.background.none": "Polos",
  "canvas.board.background.ruled": "Bergaris",
  "canvas.board.geo.cloud": "Awan",
  "canvas.board.geo.diamond": "Wajik",
  "canvas.board.geo.ellipse": "Elips",
  "canvas.board.geo.hexagon": "Heksagon",
  "canvas.board.geo.rectangle": "Persegi panjang",
  "canvas.board.geo.star": "Bintang",
  "canvas.board.geo.triangle": "Segitiga",
  "canvas.board.menu": "Menu kanvas",
  "canvas.board.more": "Alat lain",
  "canvas.board.record.other": "Lainnya",
  "canvas.board.style.color": "Warna",
  "canvas.board.style.dash": "Gaya pena",
  "canvas.board.style.dash.dashed": "Putus-putus",
  "canvas.board.style.dash.dotted": "Titik-titik",
  "canvas.board.style.dash.draw": "Sketsa",
  "canvas.board.style.dash.solid": "Garis penuh",
  "canvas.board.style.fill": "Isi",
  "canvas.board.style.fill.none": "Tidak ada",
  "canvas.board.style.fill.pattern": "Pola",
  "canvas.board.style.fill.semi": "Semi",
  "canvas.board.style.fill.solid": "Padat",
  "canvas.board.style.font": "Font",
  "canvas.board.style.font.draw": "Tulisan tangan",
  "canvas.board.style.font.mono": "Mono",
  "canvas.board.style.font.sans": "Sans",
  "canvas.board.style.font.serif": "Serif",
  "canvas.board.style.open": "Gaya",
  "canvas.board.style.size": "Ketebalan",
  "canvas.board.style.size.l": "Tebal",
  "canvas.board.style.size.m": "Sedang",
  "canvas.board.style.size.s": "Tipis",
  "canvas.board.style.size.xl": "Sangat tebal",
  "canvas.board.theme.dark": "Gelap",
  "canvas.board.theme.follow": "Ikuti aplikasi",
  "canvas.board.theme.label": "Tema",
  "canvas.board.theme.light": "Terang",
  "canvas.board.tool.arrow": "Panah",
  "canvas.board.tool.draw": "Gambar",
  "canvas.board.tool.eraser": "Penghapus",
  "canvas.board.tool.geo": "Bentuk",
  "canvas.board.tool.hand": "Tangan",
  "canvas.board.tool.highlight": "Stabilo",
  "canvas.board.tool.image": "Gambar",
  "canvas.board.tool.laser": "Pointer laser",
  "canvas.board.tool.line": "Garis",
  "canvas.board.tool.note": "Catatan",
  "canvas.board.tool.select": "Pilih",
  "canvas.board.tool.text": "Teks",
  "canvas.bringToFront": "Bawa ke depan",
  "canvas.compare": "Bandingkan berdampingan",
  "canvas.compareCount": "{count} dipilih",
  "canvas.compareDiff": "Sorot perbedaan",
  "canvas.compareDiffExit": "Keluar dari sorotan",
  "canvas.compareDiffFailed":
    "Piksel gambar tidak dapat dibaca, jadi tidak ada perbedaan yang dihitung.",
  "canvas.compareDiffSummary":
    "{ratio} piksel berbeda (toleransi {tolerance}/255)",
  "canvas.compareDiffUnavailable":
    "Keduanya tidak bisa dibandingkan per piksel — perlu dua gambar berukuran sama.",
  "canvas.compareModeSide": "Berdampingan",
  "canvas.compareModeSlider": "Penggeser",
  "canvas.compareSliderHint": "Geser pembagi untuk membandingkan",
  "canvas.compareView": "Tampilan perbandingan",
  "canvas.distributeX": "Distribusikan horizontal",
  "canvas.distributeY": "Distribusikan vertikal",
  "canvas.documents.cancel": "Batal",
  "canvas.documents.create": "Kanvas baru",
  "canvas.documents.current": "Kanvas saat ini",
  "canvas.documents.delete": "Hapus",
  "canvas.documents.deleteConfirm": "Konfirmasi hapus",
  "canvas.documents.pick": "Ganti kanvas",
  "canvas.documents.rename": "Ganti nama",
  "canvas.duplicate": "Duplikat",
  "canvas.emptyHint":
    "Artefak akan muncul di sini setelah terhubung; zoom, seret, pilih banyak, dan rata sudah berfungsi.",
  "canvas.emptyTitle": "Kanvas masih kosong",
  "canvas.export": "Ekspor daftar",
  "canvas.export.failed": "Ekspor gagal: {message}",
  "canvas.export.saved": "{count} entri diekspor ke {name}",
  "canvas.export.unsupported":
    "Host ini tidak dapat menyimpan berkas, jadi tidak ada yang diekspor",
  "canvas.exportImage.empty": "Tidak ada apa pun di kanvas untuk diekspor",
  "canvas.exportImage.saved": "Gambar diekspor ke {name} ({width}×{height})",
  "canvas.exportPng": "Ekspor gambar (PNG)",
  "canvas.exportSvg": "Ekspor gambar (SVG)",
  "canvas.fileCard.open": "Buka di penampil",
  "canvas.fileCard.openPdf": "Buka pratinjau PDF",
  "canvas.filter.allKinds": "Semua jenis",
  "canvas.filter.allSessions": "Semua sumber",
  "canvas.filter.selectAll": "Pilih {count} hasil filter",
  "canvas.fit": "Sesuaikan konten",
  "canvas.grid": "Kisi",
  "canvas.group.collapse": "Ciutkan grup",
  "canvas.group.collapsed": "{count} item diciutkan",
  "canvas.group.create": "Grup",
  "canvas.group.expand": "Bentangkan",
  "canvas.group.expandAll": "Bentangkan semua grup",
  "canvas.group.ungroup": "Bubarkan grup",
  "canvas.hide": "Hapus dari kanvas",
  "canvas.inspector.addTag": "Ketik lalu tekan Enter untuk menambah",
  "canvas.inspector.close": "Ciutkan",
  "canvas.inspector.name": "Nama",
  "canvas.inspector.note": "Catatan",
  "canvas.inspector.notePlaceholder":
    "Catatan untuk diri sendiri (misalnya mengapa ini disimpan)",
  "canvas.inspector.tags": "Tag",
  "canvas.inspector.title": "Item ini",
  "canvas.inspector.useDerivedName": "Pakai nama asli",
  "canvas.lock": "Kunci posisi",
  "canvas.mode.pan": "Mode geser",
  "canvas.mode.select": "Mode pilih",
  "canvas.more": "Tindakan lain",
  "canvas.pinToCanvas": "Sematkan ke kanvas",
  "canvas.restoreHidden": "Pulihkan {count} yang dihapus",
  "canvas.scale.reduced":
    "Kanvas ini punya {count} simpul, jadi kisi dan panduan dimatikan agar menyeret tetap mulus.",
  "canvas.search.count": "{count} cocok",
  "canvas.search.empty": "Tidak ada yang cocok",
  "canvas.search.idle": "Ketik untuk mencari judul, tag, atau catatan",
  "canvas.search.next": "Berikutnya",
  "canvas.search.placeholder": "Cari di kanvas…",
  "canvas.selectionCount": "{count} dari {total} dipilih",
  "canvas.sendToBack": "Kirim ke belakang",
  "canvas.snap": "Rekatkan",
  "canvas.tidy": "Rapikan",
  "canvas.title": "Kanvas",
  "canvas.toolArtifact.file": "Berkas",
  "canvas.toolArtifact.image": "Gambar",
  "canvas.toolArtifact.loading": "Memuat artefak…",
  "canvas.toolArtifact.unreadable":
    "Tidak dapat dibaca (atau berkas terlalu besar)",
  "canvas.toolArtifact.video": "Video",
  "canvas.unlock": "Buka kunci",
  "canvas.unpinFromCanvas": "Lepas sematan",
  "canvas.video.loading": "Menyiapkan pemutaran…",
  "canvas.video.play": "Putar",
  "canvas.video.unavailable.inline":
    "Video datang sebagai data inline, dan kanvas tidak memutarnya begitu",
  "canvas.video.unavailable.prepare":
    "Video tidak dapat disiapkan: berkasnya mungkin sudah hilang atau tidak terbaca",
  "canvas.video.unavailable.remote":
    "Video dari sesi jarak jauh tidak dialirkan di sini (tanpa unduhan penuh)",
  "canvas.video.unavailable.service":
    "Host ini tidak dapat mempratinjau video (misalnya versi web)",
  "canvas.zoomIn": "Perbesar",
  "canvas.zoomOut": "Perkecil",
  "canvas.zoomReset": "100%",
  "carousel.nextSlide": "Slide berikutnya",
  "carousel.previousSlide": "Slide sebelumnya",
  "chat.capsule.activity.cancelled": "Dibatalkan",
  "chat.capsule.activity.completed": "Selesai",
  "chat.capsule.activity.failed": "Gagal",
  "chat.capsule.activity.finished": "Selesai",
  "chat.capsule.activity.history": "Riwayat aktivitas",
  "chat.capsule.activity.running": "Aktif",
  "chat.capsule.activity.stopped": "Dihentikan",
  "chat.capsule.activityLabel": "Aktivitas",
  "chat.capsule.branch": "Cabang",
  "chat.capsule.fileChanged": "Diubah",
  "chat.capsule.files": "{count} file diubah",
  "chat.capsule.files.one": "{count} file diubah",
  "chat.capsule.goal.failed": "Gagal",
  "chat.capsule.goal.notSatisfied": "Tidak tercapai",
  "chat.capsule.goal.paused": "Dijeda",
  "chat.capsule.goal.verified": "Selesai",
  "chat.capsule.goal.verifying": "Memverifikasi",
  "chat.capsule.last-turn": "Giliran sebelumnya",
  "chat.capsule.staged": "Ter-stage",
  "chat.capsule.todo.completed": "Selesai",
  "chat.capsule.todo.pending": "Tertunda",
  "chat.capsule.todo.running": "Sedang berjalan",
  "chat.capsule.unstaged": "Belum di-stage",
  "chat.agentSwitch.failed": "Gagal mengganti agen",
  "chat.agentSwitch.success": "Beralih ke {provider}",
  "chat.agentSwitch.switchTo": "{provider}",
  "chat.annotation.action": "Beri anotasi",
  "chat.annotation.assignNone": "Belum ditugaskan",
  "chat.annotation.assignTo": "Tugaskan ke",
  "chat.annotation.assigned": "Ditugaskan",
  "chat.annotation.assignedToYou": "Ditugaskan ke saya",
  "chat.annotation.empty": "Belum ada anotasi.",
  "chat.annotation.mark": "Tandai",
  "chat.annotation.markLabel": "Ditandai",
  "chat.annotation.overview.kind.assign": "Penugasan",
  "chat.annotation.overview.kind.mark": "Tanda",
  "chat.annotation.overview.remove": "Hapus catatan",
  "chat.annotation.overview.resolve": "Tandai selesai",
  "chat.annotation.overview.resolved": "Selesai",
  "chat.annotation.overview.self": "Saya",
  "chat.annotation.overview.summary": "{open} terbuka / {total} total",
  "chat.annotation.overview.title": "Catatan kolaborasi",
  "chat.annotation.overview.unresolve": "Buka lagi",
  "chat.annotation.placeholder": "Tulis anotasi…",
  "chat.annotation.resolve": "Tandai selesai",
  "chat.annotation.submit": "Tambah anotasi",
  "chat.annotation.title": "Anotasi pada pesan ini",
  "chat.annotation.unmark": "Hapus tanda",
  "chat.annotation.unresolve": "Batalkan selesai",
  "chat.apiRetryStatus": "Menghubungkan ulang... {attempt}/{maxRetries}",
  "chat.askQuestion.asked": "Sudah ditanyakan",
  "chat.askQuestion.asking": "Sedang mengajukan pertanyaan",
  "chat.askQuestion.autoContinued": "Tidak ada jawaban. Dilanjutkan otomatis",
  "chat.askQuestion.noAnswerProvided": "Belum ada jawaban",
  "chat.askQuestion.questionsCount": "{count} pertanyaan",
  "chat.attachments.add": "Tambahkan lampiran",
  "chat.attachments.add.description":
    "Lampirkan file ke pesan ini. Anda juga bisa langsung menempelkan gambar.",
  "chat.attachments.clipboardText": "Teks yang ditempel",
  "chat.attachments.clipboardText.description": "{lineCount} baris",
  "chat.attachments.dragHint": "Lepaskan untuk menambahkan lampiran",
  "chat.attachments.maxFileSize": "Ukuran tiap lampiran maksimal {sizeMb} MB",
  "chat.attachments.maxFiles": "Anda dapat menambahkan hingga {count} lampiran",
  "chat.attachments.missingInlineImageContent":
    "Isi file lampiran gambar {filename} tidak tersedia. Tambahkan kembali lampiran tersebut.",
  "chat.attachments.missingInlinePdfContent":
    "Isi file lampiran PDF {filename} tidak tersedia. Tambahkan kembali lampiran tersebut.",
  "chat.attachments.oversizedInlineImage":
    "Lampiran gambar {filename} terlalu besar ({size}). Kompres hingga ukurannya maksimal {maxSize}, lalu coba lagi.",
  "chat.attachments.oversizedInlinePdf":
    "Lampiran PDF {filename} terlalu besar ({size}). Kompres hingga ukurannya maksimal {maxSize}, lalu coba lagi.",
  "chat.attachments.oversizedInlineVideo":
    "Lampiran video {filename} terlalu besar ({size}). Kompres hingga ukurannya maksimal {maxSize}, lalu coba lagi.",
  "chat.attachments.preview.attachmentUnavailable":
    "Pratinjau lampiran ini tidak lagi tersedia.",
  "chat.attachments.preview.loading": "Memuat pratinjau gambar…",
  "chat.attachments.preview.open": "Buka pratinjau gambar",
  "chat.attachments.preview.openFile": "Buka pratinjau file",
  "chat.attachments.preview.openPdf": "Buka pratinjau PDF",
  "chat.attachments.preview.openText": "Buka lampiran teks",
  "chat.attachments.preview.openVideo": "Buka pratinjau video",
  "chat.attachments.preview.pdfLoading": "Memuat pratinjau PDF…",
  "chat.attachments.preview.pdfUnavailable":
    "Pratinjau PDF ini tidak lagi tersedia.",
  "chat.attachments.preview.title": "Pratinjau gambar",
  "chat.attachments.preview.unavailable":
    "Pratinjau gambar ini tidak lagi tersedia.",
  "chat.attachments.preview.videoLoading": "Memuat pratinjau video…",
  "chat.attachments.preview.videoUnavailable":
    "Pratinjau video ini tidak lagi tersedia.",
  "chat.attachments.preview.videoUnsupported":
    "Video ini tetap bisa dikirim, tetapi perangkat ini tidak mendukung pratinjau untuk format atau kodek video ini.",
  "chat.attachments.readFailed": "Gagal membaca lampiran: {message}",
  "chat.attachments.remove": "Hapus lampiran",
  "chat.attachments.restoreDropped":
    "Beberapa lampiran draf gagal dipulihkan setelah aplikasi dimulai ulang. Tambahkan kembali lampiran berikut: {filenames}",
  "chat.attachments.topicHistory": "Riwayat topik · {count} pesan",
  "chat.attachments.unreadable.malformedData":
    "Lampiran {filename} berisi data yang tidak valid. Tambahkan kembali lampiran tersebut.",
  "chat.attachments.unreadable.missingContent":
    "Lampiran {filename} tidak memiliki konten yang dapat dibaca. Tambahkan kembali lampiran tersebut.",
  "chat.attachments.unreadable.readFailed":
    "Gagal membaca lampiran {filename}. Tambahkan kembali lampiran tersebut.",
  "chat.attachments.upload.committing": "Menyelesaikan unggahan",
  "chat.attachments.upload.failed": "Unggahan gagal: {message}",
  "chat.attachments.upload.queued": "Menunggu giliran unggah",
  "chat.attachments.upload.ready": "Unggahan selesai",
  "chat.attachments.upload.remoteMaterializationRequired":
    "Lampiran jarak jauh ini gagal disiapkan, sehingga jalur file lokalnya tidak dikirim.",
  "chat.attachments.upload.retry": "Coba unggah lagi",
  "chat.attachments.upload.runtimeRestarted":
    "Lampiran ini tidak lagi valid karena runtime dimulai ulang",
  "chat.attachments.upload.uploading": "Mengunggah {progress}%",
  "chat.attachments.upload.waitingSession": "Menunggu sesi",
  "chat.backgroundResult.workflow.answered": "Pertanyaan subagen telah dijawab",
  "chat.backgroundResult.workflow.artifacts.more": "+{count}",
  "chat.backgroundResult.workflow.asked": "Subagen mengajukan pertanyaan",
  "chat.backgroundResult.workflow.completed": "Alur kerja selesai",
  "chat.backgroundResult.workflow.errored": "Terjadi kesalahan pada alur kerja",
  "chat.backgroundResult.workflow.hole.filled": "Bagian kosong telah diisi",
  "chat.backgroundResult.workflow.hole.left":
    "Alur kerja menyisakan bagian kosong",
  "chat.backgroundResult.workflow.hole.waiting": "Alur kerja menunggu kode",
  "chat.backgroundResult.workflow.stall": "Alur kerja menunggu model",
  "chat.backgroundResult.workflow.stall.body":
    "Tidak ada permintaan ke model yang berhasil dalam eksekusi ini selama {minutes} menit terakhir. Eksekusi masih berjalan dan terus mencoba lagi dengan jeda yang makin lama. Anda dapat menghentikannya dari kartu eksekusi jika sudah tidak diperlukan.",
  "chat.backgroundResult.workflow.stall.cap": "Konkurensi maksimum",
  "chat.backgroundResult.workflow.stall.reason": "Alasan percobaan ulang",
  "chat.backgroundResult.workflow.stopped": "Alur kerja dihentikan",
  "chat.backgroundResult.workflow.waiting": "Subagen sedang menunggu jawaban",
  "chat.changeSummary.collapse": "Ciutkan daftar file yang diubah",
  "chat.changeSummary.diffUnavailable":
    "Pratinjau perbedaan ini sedang tidak tersedia.",
  "chat.changeSummary.expand": "Perluas daftar file yang diubah",
  "chat.changeSummary.filesChanged.one": "{count} file diubah",
  "chat.changeSummary.filesChanged.other": "{count} file diubah",
  "chat.changeSummary.openInEditor": "Buka di editor",
  "chat.changeSummary.reapply": "Terapkan kembali",
  "chat.changeSummary.reverted": "Diurungkan",
  "chat.changeSummary.review": "Tinjau",
  "chat.changeSummary.rewind": "Urungkan",
  "chat.changeSummary.rewindDialog.cannotApply":
    "Perubahan pada setidaknya satu file tidak aman untuk diurungkan, sehingga tidak ada file yang ditulis.",
  "chat.changeSummary.rewindDialog.confirm": "Urungkan perubahan file",
  "chat.changeSummary.rewindDialog.description":
    "Quin memeriksa kembali isi file saat ini sebelum menulis. Jika proses lain telah mengubah salah satu file, Quin tidak akan menulis file apa pun.",
  "chat.changeSummary.rewindDialog.error":
    "Permintaan untuk mengurungkan perubahan file gagal. Coba lagi.",
  "chat.changeSummary.rewindDialog.ignoredTitle": "Diabaikan ({count})",
  "chat.changeSummary.rewindDialog.loading":
    "Memeriksa file yang perubahannya dapat diurungkan…",
  "chat.changeSummary.rewindDialog.noPreview": "Pratinjau belum tersedia.",
  "chat.changeSummary.rewindDialog.noSafeFiles":
    "Tidak ada file yang perubahannya dapat diurungkan dengan aman.",
  "chat.changeSummary.rewindDialog.noUnsafeFiles":
    "Tidak ditemukan file yang tidak aman untuk diurungkan.",
  "chat.changeSummary.rewindDialog.operationCount": "{count} perubahan",
  "chat.changeSummary.rewindDialog.reason.bashIgnored":
    "perubahan bash/shell diabaikan",
  "chat.changeSummary.rewindDialog.reason.checkpointMissing":
    "checkpoint tidak ditemukan",
  "chat.changeSummary.rewindDialog.reason.checkpointUnreadable":
    "checkpoint tidak dapat dibaca",
  "chat.changeSummary.rewindDialog.reason.externalModified":
    "file diubah dari luar",
  "chat.changeSummary.rewindDialog.reason.fileReadFailed":
    "file saat ini tidak dapat dibaca",
  "chat.changeSummary.rewindDialog.reason.unsupportedCheckpoint":
    "checkpoint lama tidak dapat dipulihkan dengan aman",
  "chat.changeSummary.rewindDialog.safeTitle":
    "Aman untuk diurungkan ({count})",
  "chat.changeSummary.rewindDialog.title": "Urungkan perubahan file",
  "chat.changeSummary.rewindDialog.unsafeTitle":
    "Tidak aman untuk diurungkan ({count})",
  "chat.codeCommentCards.collapseAll": "Ciutkan komentar",
  "chat.codeCommentCards.expandAll": "Tampilkan {count} komentar",
  "chat.codeCommentCards.openReview": "Buka tinjauan kode untuk {title}",
  "chat.codeComments.many": "{count} komentar",
  "chat.codeComments.one": "1 komentar",
  "chat.codeComments.remove": "Hapus komentar kode",
  "chat.compact.duplicateBlocked":
    "Kompresi sudah berjalan atau ada dalam antrean.",
  "chat.compact.queued":
    "Kompresi telah masuk antrean dan akan dijalankan sesuai urutan.",
  "chat.compact.runningBlocked":
    "Konteks dapat dikompresi setelah tugas saat ini selesai.",
  "chat.composer.actionMenu": "Tambahkan konteks",
  "chat.composer.addSection": "Tambah",
  "chat.composer.addWorkflow": "Alur kerja",
  "chat.composer.attachment": "Lampiran",
  "chat.composer.backgroundWorks.ariaLabel":
    "Buka tugas latar yang berjalan: {bashCount} Bash, {workflowCount} alur kerja, {subagentCount} subagen, {count} total",
  "chat.composer.backgroundWorks.tooltipAgent": "Buka agen yang berjalan",
  "chat.composer.backgroundWorks.tooltipMixed":
    "Buka terminal dan agen yang berjalan",
  "chat.composer.backgroundWorks.tooltipTerminal":
    "Buka terminal yang berjalan",
  "chat.composer.backgroundWorks.tooltipWorkflow":
    "Buka alur kerja yang berjalan",
  "chat.composer.backgroundWorks.tooltipWorkflowDetails":
    "Buka detail alur kerja",
  "chat.composer.capabilityShortcut": "Pilih kemampuan",
  "chat.composer.contextSearchHint":
    "Ketik untuk mencari plugin, file, dan percakapan",
  "chat.composer.contextShortcut": "Tambahkan konteks",
  "chat.composer.draftRuntimeRebuilding":
    "Sesi sedang dibangun ulang, mohon tunggu",
  "chat.composer.inputPrediction.acceptHint": "Terima prediksi input",
  "chat.composer.insertMentionShortcut": "Gunakan @ untuk menambahkan konteks",
  "chat.composer.insertSessionShortcut": "Sisipkan sesi dengan #",
  "chat.composer.insertSkillShortcut": "Gunakan $ untuk memilih skill",
  "chat.composer.insertSlashShortcut": "Gunakan / untuk memilih kemampuan",
  "chat.composer.skillShortcut": "Pilih skill",
  "chat.composer.voice.autoSend.countdown": "Mengirim dalam {seconds} dtk",
  "chat.composer.voice.autoSend.undo": "Urungkan",
  "chat.composer.voice.autoSend.undoLabel":
    "Batalkan kirim otomatis (sisa {seconds} dtk)",
  "chat.composer.voice.autoSend.undoWindow":
    "Sudah ditranskripsi: terkirim otomatis dalam {seconds} dtk. Anda bisa mengurungkan.",
  "chat.composer.voice.autoSendHeld":
    "Tidak bisa mengirim otomatis — transkrip menunggu di kotak input.",
  "chat.composer.voice.error.invalidAudio":
    "Data rekaman tidak lengkap. Rekam ulang.",
  "chat.composer.voice.error.noAudio":
    "Tidak ada audio yang terekam. Periksa mikrofon lalu coba lagi.",
  "chat.composer.voice.error.noDevice":
    "Mikrofon tidak ditemukan. Sambungkan perangkat lalu coba lagi.",
  "chat.composer.voice.error.permissionDenied":
    "Akses mikrofon ditolak. Izinkan Quin Work memakai mikrofon di pengaturan sistem, lalu coba lagi.",
  "chat.composer.voice.error.tooLarge":
    "Rekaman terlalu besar (maksimal {limit} KB per rekaman). Rekam dalam bagian lebih pendek.",
  "chat.composer.voice.error.transcribeFailed":
    "Transkripsi gagal. Pastikan ada penyedia model yang mengaktifkan kemampuan “ucapan ke teks” di pengaturan.",
  "chat.composer.voice.error.unsupported":
    "Input suara tidak tersedia: lingkungan ini tidak dapat merekam audio.",
  "chat.composer.voice.error.writeFailed":
    "Rekaman tidak dapat ditulis ke ruang kerja (izin atau disk).",
  "chat.composer.voice.hotkeyHint": "(atau tekan {hotkey})",

  "chat.composer.voice.holdHint": "Input suara — tahan Alt kanan",

  "launcher.shortcutAltLeft": "Alt kiri",

  "launcher.shortcutAltRight": "Alt kanan",

  "chat.composer.voice.notConfigured": "Pengenalan suara belum dikonfigurasi. Aktifkan transkripsi lokal di Pengaturan › Suara atau centang “Pengenalan suara (ASR)” pada kemampuan model di Pengaturan › Model sebelum merekam.",

  "chat.composer.voice.goSettings": "Buka pengaturan",
  "chat.composer.voice.privacy.lan":
    "Rekaman Anda hanya dikirim ke endpoint jaringan privat {host} — tidak pernah keluar dari jaringan Anda",
  "chat.composer.voice.privacy.machine":
    "Rekaman Anda hanya dikirim ke endpoint lokal {host} — tidak pernah keluar dari perangkat ini",
  "chat.composer.voice.privacy.providers":
    "Rekaman Anda akan diunggah ke salah satu penyedia transkripsi yang Anda atur: {labels}",
  "chat.composer.voice.privacy.public": "Rekaman Anda akan diunggah ke {host}",
  "chat.composer.voice.recording":
    "Merekam {elapsed} — klik untuk berhenti dan mentranskripsi; Alt+klik untuk batal",
  "chat.composer.voice.start": "Input suara (pintasan)",
  "chat.composer.voice.transcribing": "Mentranskripsi…",
  "chat.composer.workspaceFileDragHint":
    "Lepaskan untuk merujuk ke file atau folder ini",
  "chat.composerEdit.applyQueue.cancel": "Hanya pesan ini",
  "chat.composerEdit.applyQueue.confirm": "Terapkan ke antrean",
  "chat.composerEdit.applyQueue.failed":
    "Gagal menerapkan perubahan ke pesan dalam antrean",
  "chat.composerEdit.applyQueue.mode":
    "Anda mengubah izin menjadi {mode}. Terapkan juga ke semua pesan dalam antrean?",
  "chat.composerEdit.applyQueue.model":
    "Anda mengubah model menjadi {model}. Terapkan juga ke semua pesan dalam antrean?",
  "chat.composerEdit.applyQueue.modelAndMode":
    "Anda mengubah izin menjadi {mode} dan model menjadi {model}. Terapkan juga ke semua pesan dalam antrean?",
  "chat.composerEdit.applyQueue.title": "Terapkan ke pesan dalam antrean?",
  "chat.composerEdit.busy":
    "Tunggu hingga pengiriman atau pengunggahan selesai sebelum mengedit.",
  "chat.composerEdit.editingQueueItem": "Sedang mengedit pesan dalam antrean",
  "chat.composerEdit.editingUserQuery": "Sedang mengedit pesan terakhir Anda",
  "chat.composerEdit.inComposerHint": "Sedang diedit di bawah",
  "chat.composerEdit.invalid.editLockLost":
    "Kunci pengeditan dilepas dari perangkat lain. Jika dikirim, pesan ini akan menjadi pesan baru.",
  "chat.composerEdit.invalid.notLatest":
    "Pesan ini bukan lagi pesan terakhir. Jika dikirim, pesan ini akan menjadi pesan baru.",
  "chat.composerEdit.invalid.queueItemRemoved":
    "Pesan ini sudah tidak ada dalam antrean. Jika dikirim, pesan ini akan menjadi pesan baru.",
  "chat.composerEdit.kindMismatch.goal":
    "Pesan tujuan harus tetap diawali dengan /goal.",
  "chat.composerEdit.kindMismatch.text":
    "Pesan biasa tidak dapat diubah menjadi perintah /goal.",
  "chat.composerEdit.lockFailed.generic":
    "Gagal mengedit pesan ini. Coba lagi.",
  "chat.composerEdit.lockFailed.locked":
    "Pesan ini sedang diedit di jendela atau perangkat lain.",
  "chat.composerEdit.lockFailed.reserved":
    "Pesan ini sedang dikirim dan tidak dapat diedit.",
  "chat.composerEdit.saveFailed": "Gagal menyimpan perubahan. Coba lagi.",
  "chat.composerEdit.switchConfirm": "Buang dan beralih",
  "chat.composerEdit.switchDescription":
    "Jika Anda beralih ke pesan lain, perubahan saat ini akan dibuang.",
  "chat.composerEdit.switchTitle": "Buang perubahan saat ini?",
  "chat.contextCompaction.completed": "Konteks telah dikompresi",
  "chat.contextCompaction.completedAuto":
    "Konteks telah dikompresi secara otomatis",
  "chat.contextCompaction.failed": "Kompresi konteks gagal",
  "chat.contextCompaction.interrupted": "Kompresi konteks terputus",
  "chat.contextCompaction.retry": "Coba lagi",
  "chat.contextCompaction.retrying":
    "Mencoba lagi mengompresi konteks ({attempt}/{maxAttempts})",
  "chat.contextCompaction.skipped":
    "Konteks sudah mutakhir dan tidak perlu dikompresi",
  "chat.contextCompaction.started": "Sedang mengompresi konteks",
  "chat.contextOptimization.completed": "Percakapan telah dioptimalkan",
  "chat.contextOptimization.failed": "Gagal mengoptimalkan percakapan",
  "chat.contextOptimization.interrupted": "Pengoptimalan percakapan dihentikan",
  "chat.contextOptimization.skipped": "Percakapan tidak perlu dioptimalkan",
  "chat.contextOptimization.started": "Sedang mengoptimalkan percakapan",
  "chat.contextUsage": "Penggunaan konteks: {used} dari {total}",
  "chat.contextUsage.breakdown": "Sumber konteks",
  "chat.contextUsage.breakdown.mcpTools": "Alat MCP",
  "chat.contextUsage.breakdown.messages": "Pesan",
  "chat.contextUsage.breakdown.metaUserContext": "Konteks meta",
  "chat.contextUsage.breakdown.skills": "Skill",
  "chat.contextUsage.breakdown.systemPrompt": "Prompt sistem",
  "chat.contextUsage.breakdown.systemTools": "Alat sistem",
  "chat.contextUsage.breakdown.toolPrompt": "Prompt alat",
  "chat.contextUsage.cacheHitRate": "Rata-rata rasio hit cache",
  "chat.contextUsage.compress": "Kompresi",
  "chat.contextUsage.compressDescription":
    "Kirim {command} untuk mengompresi konteks saat ini",
  "chat.contextUsage.title": "Jendela konteks",
  "chat.contextUsageDescription":
    "Teks prompt, panggilan alat, dan respons menggunakan jendela konteks yang sama.",
  "chat.cuaPermission.openAccessibility": "Buka Pengaturan Aksesibilitas",
  "chat.cuaPermission.openFailed": "Gagal membuka pengaturan izin CUA: {error}",
  "chat.cuaPermission.openScreenRecording": "Buka Pengaturan Perekaman Layar",
  "chat.cuaPermission.opening": "Sedang membuka...",
  "chat.cuaReadiness.toolsNotLoaded":
    "Quin Computer Use masih dalam tahap persiapan. Alatnya belum selesai dimuat ({count} alat sudah dimuat). Berikan izin di bawah ini. Alat akan muncul setelah komponen pendukung siap.",
  "chat.cuaReadiness.toolsPreparing":
    "Quin Computer Use masih dalam tahap persiapan. Alatnya belum dimuat. Berikan izin di bawah ini. Alat akan muncul setelah komponen pendukung siap.",
  "chat.draft.suggestedPrompt.createPdf": "Buat PDF",
  "chat.draft.suggestedPrompt.createPdf.prompt":
    "Buat dokumen PDF berdasarkan isi workspace saat ini.",
  "chat.draft.suggestedPrompt.plugin.documentSkills": "Skill dokumen",
  "chat.draft.suggestedPrompt.plugin.github": "GitHub",
  "chat.draft.suggestedPrompt.pluginFlow.checking": "Memeriksa status plugin…",
  "chat.draft.suggestedPrompt.pluginFlow.confirm": "Konfirmasi",
  "chat.draft.suggestedPrompt.pluginFlow.enableConfirmation":
    "Aktifkan plugin {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.enableFailed":
    "Gagal mengaktifkan plugin",
  "chat.draft.suggestedPrompt.pluginFlow.enableSucceeded":
    "Plugin berhasil diaktifkan",
  "chat.draft.suggestedPrompt.pluginFlow.enabling": "Mengaktifkan plugin…",
  "chat.draft.suggestedPrompt.pluginFlow.installConfirmation":
    "Pasang plugin {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.installFailed":
    "Pemasangan plugin gagal",
  "chat.draft.suggestedPrompt.pluginFlow.installFailureToast":
    "Gagal memasang {pluginLabel}: {error}",
  "chat.draft.suggestedPrompt.pluginFlow.installReturnedEmpty":
    "Tidak ada plugin terpasang yang dikembalikan",
  "chat.draft.suggestedPrompt.pluginFlow.installSucceeded":
    "Pemasangan berhasil",
  "chat.draft.suggestedPrompt.pluginFlow.installTimedOut":
    "Batas waktu pemasangan terlampaui",
  "chat.draft.suggestedPrompt.pluginFlow.installing": "Memasang plugin…",
  "chat.draft.suggestedPrompt.pluginUnavailable":
    "Plugin {pluginLabel} belum diaktifkan atau belum terpasang",
  "chat.draft.suggestedPrompt.recentCommits":
    "Tinjau commit dari 7 hari terakhir",
  "chat.draft.suggestedPrompt.recentCommits.prompt":
    "Tinjau commit Git dari 7 hari terakhir di workspace ini, rangkum perubahan utama, dan identifikasi potensi risiko.",
  "chat.edit.resetConversationAndFiles": "Reset file juga",
  "chat.edit.resetConversationAndFiles.available":
    "Pulihkan file pada giliran ini, reset percakapan, lalu kirim pesan",
  "chat.edit.resetConversationAndFiles.noFiles":
    "Tidak ada perubahan file yang dapat diurungkan pada giliran ini",
  "chat.edit.resetConversationAndFiles.reverted":
    "Perubahan file pada giliran ini sudah diurungkan",
  "chat.edit.resetConversationAndFiles.running":
    "Tunggu hingga pekerjaan saat ini berhenti",
  "chat.edit.resetConversationAndFiles.tooltip":
    "Urungkan perubahan file pada giliran ini saat mengirim pesan",
  "chat.edit.resetConversationAndFiles.unavailable":
    "Sesi sedang berjalan atau memiliki permintaan tertunda. Anda dapat mengurungkan perubahan setelah proses selesai.",
  "chat.edit.workspaceConflict.conversationOnly":
    "Reset percakapan saja dan kirim",
  "chat.edit.workspaceConflict.description":
    "Riwayat percakapan belum berubah. Tinjau file yang mengalami konflik atau diabaikan, lalu reset percakapan saja atau batalkan.",
  "chat.edit.workspaceConflict.title": "File tidak dapat direset dengan aman",
  "chat.elicitation.collapseDialog": "Ciutkan dialog pertanyaan",
  "chat.elicitation.collapseQuestion": "Ciutkan pertanyaan",
  "chat.elicitation.continue": "Lanjutkan",
  "chat.elicitation.countdownSeconds": "{seconds} dtk",
  "chat.elicitation.customAnswer": "Jawaban kustom",
  "chat.elicitation.customAnswer.placeholder": "Masukkan jawaban Anda...",
  "chat.elicitation.dismiss": "Abaikan",
  "chat.elicitation.expandDialog": "Perluas dialog pertanyaan",
  "chat.elicitation.expandQuestion": "Perluas pertanyaan",
  "chat.elicitation.keyboardHint":
    "Gunakan Tab atau tombol panah untuk berpindah, lalu tekan Enter atau Space untuk memilih",
  "chat.elicitation.nextQuestion": "Pertanyaan berikutnya",
  "chat.elicitation.noAnswerProvided": "Belum ada jawaban",
  "chat.elicitation.noQuestions": "Tidak ada pertanyaan yang tersedia.",
  "chat.elicitation.planApproval.approve": "Setujui",
  "chat.elicitation.planApproval.approveDescription":
    "Keluar dari mode perencanaan dan mulai implementasi.",
  "chat.elicitation.previousQuestion": "Pertanyaan sebelumnya",
  "chat.elicitation.review": "Tinjau",
  "chat.elicitation.submit": "Kirim",
  "chat.elicitation.title": "Masukan diperlukan",
  "chat.empty.cliMenu": "Pilih CLI",
  "chat.empty.createWorkspace.error.createFailed": "Gagal membuat workspace.",
  "chat.empty.createWorkspace.error.required": "Nama workspace wajib diisi.",
  "chat.empty.createWorkspace.error.separator":
    "Nama workspace tidak boleh mengandung / atau \\.",
  "chat.empty.createWorkspace.locationHint": "Lokasi: {path}",
  "chat.empty.createWorkspace.placeholder": "Nama workspace",
  "chat.empty.createWorkspace.title": "Buat workspace",
  "chat.empty.description": "Mulai tugas baru di {workspace}",
  "chat.empty.description.afterWorkspace": "",
  "chat.empty.description.beforeWorkspace": "Mulai tugas baru di",
  "chat.empty.detachProject": "Batalkan pilihan proyek saat ini",
  "chat.empty.greeting.afternoon":
    "Selamat sore! Serahkan sisanya kepada saya.",
  "chat.empty.greeting.evening": "Selamat malam! Kerja bagus hari ini.",
  "chat.empty.greeting.lateNight": "Sudah larut. Jangan lupa jaga diri, ya.",
  "chat.empty.greeting.morning": "Selamat pagi! Ada yang bisa saya bantu?",
  "chat.empty.greeting.morningEarly":
    "Selamat pagi! Saya siap kapan pun Anda siap.",
  "chat.empty.greeting.noon": "Mau istirahat siang?",
  "chat.empty.greeting.office":
    "Ada pekerjaan apa hari ini? Serahkan saja kepada saya.",
  "chat.empty.home": "Folder pengguna",
  "chat.empty.selectProject": "Pilih proyek",
  "chat.empty.title": "Mulai percakapan",
  "chat.empty.workOutsideProject": "Bekerja di luar proyek",
  "chat.empty.workspaceMenu": "Pilih workspace",
  "chat.empty.workspaceSearchEmpty": "Tidak ada proyek yang cocok",
  "chat.empty.workspaceSearchPlaceholder": "Cari proyek atau perangkat",
  "chat.emptyResult.description":
    "Tugas ini selesai tanpa menghasilkan isi percakapan. Tugas mungkin dihentikan sebelum model memberikan respons.",
  "chat.emptyResult.title": "Tidak ada keluaran yang terlihat",
  "chat.error.action.refreshQuota": "Segarkan kuota",
  "chat.error.action.relogin": "Masuk lagi",
  "chat.error.action.retryLater": "Coba lagi nanti",
  "chat.error.action.switchModel": "Ganti model",
  "chat.error.collapseDetails": "Sembunyikan rincian",
  "chat.error.connectionLost": "Koneksi ke agen terputus",
  "chat.error.copyFailed": "Gagal menyalin rincian kesalahan: {error}",
  "chat.error.copyFull": "Salin",
  "chat.error.copyFull.copied": "Rincian lengkap kesalahan telah disalin",
  "chat.error.copyTraceId": "Salin TraceID",
  "chat.error.dismiss": "Tutup pesan kesalahan",
  "chat.error.expandDetails": "Tampilkan rincian",
  "chat.error.feedback": "Laporkan masalah",
  "chat.error.feedbackOpened":
    "Formulir umpan balik telah dibuka dengan konteks kesalahan terlampir",
  "chat.error.modelSettings": "Pengaturan model",
  "chat.error.noAvailableModel":
    "Tidak ada model yang tersedia. Tingkatkan paket atau atur model kustom.",
  "chat.error.processExited": "Proses agen berhenti secara tak terduga",
  "chat.error.reloginProvider": "Masuk ke {provider}",
  "chat.error.retry": "Coba lagi",
  "chat.error.sendFailed": "Gagal mengirim. Coba lagi nanti.",
  "chat.error.setModels": "Atur",
  "chat.followup.addToQueue": "Tambahkan ke antrean",
  "chat.followup.guideCurrent": "Arahkan proses yang sedang berjalan",
  "chat.followup.sendNow": "Kirim sekarang",
  "chat.generateImage.action": "Buat gambar",
  "chat.generateImage.cost": "Biaya {amount}",
  "chat.generateImage.costUnknown":
    "Biaya tidak diketahui (penyedia ini belum punya harga)",
  "chat.generateImage.count": "Gambar",
  "chat.generateImage.downgraded":
    'Beralih ke penyedia cadangan "{provider}" (penyedia sebelumnya gagal; {tried} dicoba total).',
  "chat.generateImage.failed":
    "Pembuatan gambar gagal. Periksa log, atau aktifkan kemampuan pembuatan gambar untuk penyedia Anda.",
  "chat.generateImage.imageReadFailed": "Gambar tidak dapat dibaca",
  "chat.generateImage.promptLabel": "Prompt",
  "chat.generateImage.promptPlaceholder":
    "Jelaskan gambar yang Anda inginkan. Mis. kucing tidur di atas kanvas, cat air",
  "chat.generateImage.resultLabel": "Hasil",
  "chat.generateImage.submit": "Buat",
  "chat.generateImage.success": "{count} gambar dibuat. {cost}",
  "chat.goal.planModeBlocked":
    "Tujuan tidak tersedia dalam mode perencanaan. Ganti mode untuk melanjutkan.",
  "chat.goal.runningBlocked": "Tetapkan tujuan setelah tugas saat ini selesai.",
  "chat.goalBanner.label": "Tujuan",
  "chat.goalVerification.cancelled": "Verifikasi tujuan terputus",
  "chat.goalVerification.checking": "Sedang memverifikasi tujuan",
  "chat.goalVerification.complete": "Tujuan tercapai, mengakhiri tugas",
  "chat.goalVerification.incomplete":
    "Tujuan belum tercapai, tugas dilanjutkan",
  "chat.goalVerification.openSummary": "Perluas ringkasan",
  "chat.highspeed.cardExpiredFallback":
    "Kartu Highspeed telah kedaluwarsa. Sisa giliran ini akan dilanjutkan dengan model semula.",
  "chat.highspeed.expiresAt": "Kartu Highspeed kedaluwarsa pada {time}",
  "chat.highspeed.generatedBy": "Dihasilkan oleh Highspeed",
  "chat.highspeed.label": "Highspeed",
  "chat.highspeed.modelLocked": "Model terkunci selama Highspeed aktif",
  "chat.highspeed.originalModel": "Model semula: {model}",
  "chat.highspeed.remainingTime": "Sisa waktu: {time}",
  "chat.highspeed.requestFailedFallback":
    "Highspeed untuk sementara tidak tersedia. Sisa giliran ini akan dilanjutkan dengan model semula.",
  "chat.highspeed.savedDuration": "Hemat sekitar {duration}",
  "chat.highspeed.share": "Bagikan hasil proses yang dipercepat ini",
  "chat.highspeed.shareAction": "Bagikan",
  "chat.highspeed.shareFailed": "Gagal membagikan. Coba lagi nanti.",
  "chat.highspeed.statusTag": "HighSpeed",
  "chat.highspeed.viewAction": "Lihat",
  "chat.history.duration.day": "hr",
  "chat.history.duration.hour": "jam",
  "chat.history.duration.minute": "mnt",
  "chat.history.duration.second": "dtk",
  "chat.history.loadOlderMessages": "Muat pesan sebelumnya",
  "chat.history.loadingOlderMessages": "Memuat pesan sebelumnya...",
  "chat.history.stopped": "Dihentikan",
  "chat.history.topicInterrupted": "Terinterupsi oleh pesan baru",
  "chat.history.worked": "Telah bekerja",
  "chat.history.workedFor": "Telah bekerja selama {duration}",
  "chat.history.workingFor": "Sedang bekerja selama {duration}",
  "chat.hooks.label": "Hook",
  "chat.hooks.source.plugin": "Plugin",
  "chat.hooks.source.project": "Workspace",
  "chat.hooks.source.user": "Pengguna",
  "chat.hooks.state.blocked": "Diblokir",
  "chat.hooks.state.cancelled": "Dibatalkan",
  "chat.hooks.state.completed": "Selesai",
  "chat.hooks.state.failed": "Gagal",
  "chat.hooks.state.running": "Sedang berjalan",
  "chat.hooks.state.timedOut": "Waktu habis",
  "chat.interactionOrigin.subagent": "Subagen",
  "chat.interactionOrigin.subagent.named": "Subagen · {description}",
  "chat.interactionOrigin.subagent.title":
    "Permintaan dari subagen: {agentType}",
  "chat.interactionOrigin.subagent.titleNamed":
    "Permintaan dari subagen: {agentType} · {description}",
  "chat.loading.working": "Sedang bekerja",
  "chat.longRunning.collapse": "Ciutkan panel tugas berdurasi panjang",
  "chat.longRunning.elapsedMinutesSeconds":
    "Berjalan selama {minutes} menit {seconds} detik",
  "chat.longRunning.elapsedSeconds": "Berjalan selama {seconds} detik",
  "chat.longRunning.expand": "Perluas panel tugas berdurasi panjang",
  "chat.mention.back": "Kembali ke kategori",
  "chat.mention.category.empty": "Tidak ada kategori sebutan yang tersedia",
  "chat.mention.category.files": "File",
  "chat.mention.category.files.description":
    "Cari file di workspace dan sisipkan referensinya",
  "chat.mention.category.files.searching": "Cari “{query}” di file workspace",
  "chat.mention.category.loading": "Mencari...",
  "chat.mention.category.results": "{count} hasil yang cocok",
  "chat.mention.emptyResults": "Tidak ada sebutan yang cocok",
  "chat.mention.files.empty": "Tidak ada file yang cocok",
  "chat.mention.files.title": "File",
  "chat.mention.plugins.conflict":
    "Nama ini sama dengan nama plugin aktif lainnya",
  "chat.mention.plugins.empty": "Tidak ada plugin yang dapat dirujuk",
  "chat.mention.plugins.title": "Plugin",
  "chat.mention.searchHint":
    "Ketik untuk mencari plugin, file, atau percakapan",
  "chat.mention.searching": "Memfilter: {query}",
  "chat.mention.selectItem": "Pilih item untuk disisipkan ke editor",
  "chat.mention.sessions.empty": "Tidak ada sesi terbaru yang cocok",
  "chat.mention.sessions.searchHint": "Ketik untuk mencari sesi terbaru",
  "chat.mention.sessions.title": "Sesi",
  "chat.mention.skills.empty": "Tidak ada skill yang cocok",
  "chat.mention.skills.searchHint": "Ketik untuk mencari skill",
  "chat.mention.skills.title": "Skill",
  "chat.mention.subagents.empty": "Tidak ada agen yang cocok",
  "chat.mention.subagents.title": "Agen",
  "chat.mention.title": "Sebutan",
  "chat.mention.whiteboards.empty": "Tidak ada papan tulis yang cocok",
  "chat.mention.whiteboards.strokeCount": "{count} goresan",
  "chat.mention.whiteboards.title": "Papan tulis",
  "chat.message.bodyPreview.loadFull": "Lihat pesan lengkap",
  "chat.message.bodyPreview.loading": "Memuat...",
  "chat.message.bodyPreview.notice":
    "Balasan ini berukuran besar. Hanya pratinjau yang ditampilkan ({previewBytes} / {fullBytes}).",
  "chat.message.bodyPreview.retry": "Gagal memuat, coba lagi",
  "chat.message.collapse": "Ciutkan",
  "chat.message.copy": "Salin",
  "chat.message.copy.copied": "Disalin",
  "chat.message.copy.requiresFull": "Muat pesan lengkap sebelum menyalinnya",
  "chat.message.dislike": "Tidak suka",
  "chat.message.disliked": "Tidak disukai",
  "chat.message.edit": "Edit",
  "chat.message.expand": "Perluas",
  "chat.message.fork": "Buat cabang",
  "chat.message.fork.derivedFrom": "Cabang dari percakapan",
  "chat.message.fork.derivedFromMissing":
    "Cabang dari percakapan lama (informasi pelacakan hilang)",
  "chat.message.fork.failed": "Tidak dapat mencabangkan sesi: {error}",
  "chat.message.fork.here": "Buat cabang di folder saat ini",
  "chat.message.fork.hereWorktree": "Buat cabang di worktree saat ini",
  "chat.message.fork.noCheckpoint": "Checkpoint cabang tidak ditemukan",
  "chat.message.fork.parentMissing": "Percakapan asal sudah tidak ada",
  "chat.message.fork.targetMessageMissing":
    "Pesan asal sudah tidak ada dalam percakapan",
  "chat.message.fork.toWorktree": "Buat cabang di worktree baru",
  "chat.message.fork.toWorktreeHint": "Termasuk perubahan yang belum di-commit",
  "chat.message.fork.unavailable": "Buat cabang setelah tugas selesai",
  "chat.message.fork.unsupported":
    "Agen saat ini belum mendukung pembuatan cabang",
  "chat.message.fork.worktreeUnsupported":
    "Tidak didukung oleh versi Agent ini",
  "chat.message.forking": "Membuat cabang...",
  "chat.message.like": "Suka",
  "chat.message.liked": "Disukai",
  "chat.message.link.openInQuin": "Buka di Quin Work",
  "chat.message.mailbox.from": "Pesan baru dari {sessionId}",
  "chat.message.restore": "Pulihkan",
  "chat.message.retry": "Coba lagi",
  "chat.message.sentByScheduledTask": "Dikirim oleh tugas terjadwal",
  "chat.message.time.yesterday": "Kemarin {time}",
  "chat.message.toolSlice.loadMore": "Muat lebih banyak panggilan alat",
  "chat.message.toolSlice.loading": "Memuat...",
  "chat.message.toolSlice.notice":
    "Menampilkan {shown} / {total} panggilan alat.",
  "chat.message.toolSlice.retry": "Gagal memuat, coba lagi",
  "chat.message.toolSnapshot.loadAll": "Muat semua data alat",
  "chat.message.toolSnapshot.loading": "Memuat...",
  "chat.message.toolSnapshot.notice":
    "Total {toolCount} panggilan alat ({fullBytes}). Pratinjau menampilkan {previewBytes}.",
  "chat.message.toolSnapshot.retry": "Gagal memuat, coba lagi",
  "chat.message.turnSteer.guided": "Percakapan telah diarahkan",
  "chat.message.turnSteer.pending":
    "Menunggu untuk mengarahkan proses yang sedang berjalan…",
  "chat.modelChange.switched": "Model berganti: {from} → {to}",
  "chat.modelChange.using": "Menggunakan {model}",
  "chat.modelChangeNotice.changed": "Beralih dari {fromModel} ke {toModel}",
  "chat.modelSwitch.contextWindowGuard.compress": "Kompresi",
  "chat.modelSwitch.contextWindowGuard.description":
    "Percakapan ini telah menggunakan {used} token. Jumlah ini melebihi kapasitas konteks model {modelName}, yaitu {target} token setelah ruang untuk keluaran maksimum dicadangkan.\nKompresikan percakapan ini terlebih dahulu dengan model saat ini. Jika hasilnya muat dalam jendela konteks model tujuan, Quin akan melanjutkan pergantian model.",
  "chat.modelSwitch.contextWindowGuard.runningBlocked":
    "Konteks yang digunakan percakapan ini melebihi kapasitas konteks model tujuan setelah ruang untuk keluaran maksimum dicadangkan. Percakapan harus dikompresi sebelum model diganti. Kompresi belum dapat dijalankan karena tugas saat ini masih berjalan. Tunggu hingga tugas selesai, lalu coba ganti model lagi.",
  "chat.modelSwitch.contextWindowGuard.stillTooLarge":
    "Setelah dikompresi, konteks percakapan ini masih melebihi kapasitas konteks model tujuan setelah ruang untuk keluaran maksimum dicadangkan. Pergantian model dibatalkan.",
  "chat.modelSwitch.contextWindowGuard.title":
    "Kompresikan konteks sebelum mengganti model",
  "chat.officeSuggestions.closeDescription":
    "Anda dapat mengaktifkannya kembali di Pengaturan.",
  "chat.officeSuggestions.closeError":
    "Tidak dapat menonaktifkan saran. Silakan coba lagi.",
  "chat.officeSuggestions.closeTitle": "Nonaktifkan saran tugas?",
  "chat.officeSuggestions.refresh": "Tampilkan lainnya",
  "chat.officeSuggestions.saveError":
    "Tidak dapat menyimpan pengaturan saran. Silakan coba lagi.",
  "chat.officeSuggestions.setting": "Saran tugas proaktif",
  "chat.officeSuggestions.settingDescription":
    "Hanya tersedia dalam mode Office.",
  "chat.pendingCommand.discarded":
    "Masukan yang dikirim sebelum CLI dimulai ulang tidak masuk ke percakapan. Kirim ulang?",
  "chat.pendingCommand.dismiss": "Nanti",
  "chat.pendingCommand.resend": "Kirim ulang",
  "chat.permission.allowAlways.description.command":
    "Jangan tanya lagi untuk perintah yang sama",
  "chat.permission.allowAlways.description.file":
    "Jangan tanya lagi untuk operasi file yang sama",
  "chat.permission.allowAlways.description.generic":
    "Jangan tanya lagi untuk permintaan izin yang sama",
  "chat.permission.allowAndSwitch": "Izinkan dan beralih ke {mode}",
  "chat.permission.allowCommand": "Selalu izinkan perintah ini",
  "chat.permission.allowCommand.description":
    "Jangan minta izin lagi untuk perintah yang cocok dalam proyek ini",
  "chat.permission.allowForProject": "Selalu izinkan dalam proyek ini",
  "chat.permission.allowForSession": "Izinkan selama sesi ini",
  "chat.permission.allowOnce.description": "Izinkan hanya kali ini",
  "chat.permission.approve": "Izinkan",
  "chat.permission.approveAlways": "Selalu izinkan",
  "chat.permission.awaitingApproval": "Menunggu persetujuan",
  "chat.permission.cua.allowForProject":
    "Selalu izinkan Computer Use dalam proyek ini",
  "chat.permission.cua.allowForProject.description":
    "Jangan minta izin lagi untuk tindakan resmi Computer Use dalam proyek ini",
  "chat.permission.deny": "Tolak",
  "chat.permission.denyAlways": "Selalu tolak",
  "chat.permission.denyAlways.description.command":
    "Selalu tolak perintah yang sama ke depannya",
  "chat.permission.denyAlways.description.file":
    "Selalu tolak operasi file yang sama ke depannya",
  "chat.permission.denyAlways.description.generic":
    "Selalu tolak permintaan izin yang sama ke depannya",
  "chat.permission.denyOnce.description": "Tolak untuk saat ini",
  "chat.permission.feedback.ariaLabel":
    "Masukan opsional untuk model saat menolak",
  "chat.permission.feedback.placeholder":
    "Beri tahu model apa yang harus dilakukan sebagai gantinya...",
  "chat.permission.fileChange.add": "Buat",
  "chat.permission.fileChange.addMany": "Membuat {count} file",
  "chat.permission.fileChange.mixedMany": "Memperbarui {count} file",
  "chat.permission.fileChange.update": "Edit",
  "chat.permission.fileChange.updateMany": "Memperbarui {count} file",
  "chat.permission.files": "File",
  "chat.permission.fullAccess": "Akses penuh",
  "chat.permission.fullAccess.description":
    "Berikan akses penuh kepada agen tanpa konfirmasi lebih lanjut.",
  "chat.permission.keyboardHint":
    "Gunakan Tab atau tombol panah untuk memilih, lalu tekan Enter untuk mengonfirmasi",
  "chat.permission.responseFailed": "Persetujuan belum selesai. Coba lagi.",
  "chat.permission.scope.commandPrefix": "Awalan perintah",
  "chat.permission.scope.exactCommand": "Hanya perintah yang sama persis",
  "chat.permission.switchAction": "Izinkan dan beralih ke",
  "chat.permission.switchMode.placeholder": "Rencana implementasi",
  "chat.permission.switchProjectHint":
    "Sesi baru dalam proyek ini juga akan menggunakan mode ini.",
  "chat.permission.title": "Izin diperlukan",
  "chat.permission.workflow.allowForSession": "Selalu izinkan dalam sesi ini",
  "chat.permission.workflow.allowForSession.adjusted":
    "Gunakan pengaturan yang disesuaikan untuk eksekusi ini. Eksekusi berikutnya menggunakan pengaturannya masing-masing tanpa meminta izin lagi.",
  "chat.permission.workflow.allowForSession.description":
    "Jangan minta izin lagi untuk alur kerja dalam sesi ini",
  "chat.permission.workflow.allowOnce.adjusted":
    "Jalankan sekali dengan pengaturan yang disesuaikan",
  "chat.permission.workflow.amend.title": "Ubah alur kerja ini?",
  "chat.permission.workflow.amends": "Mengubah eksekusi",
  "chat.permission.workflow.amends.running": "masih berjalan, akan dihentikan",
  "chat.permission.workflow.amends.scriptUnchanged": "skrip tidak berubah",
  "chat.permission.workflow.hideScript": "Sembunyikan skrip lengkap",
  "chat.permission.workflow.hole.title": "Isi bagian kosong ini?",
  "chat.permission.workflow.holes.label": "Bagian kosong",
  "chat.permission.workflow.holes.note":
    "Eksekusi dijeda saat mencapai bagian kosong hingga agen mengisinya.",
  "chat.permission.workflow.maxConcurrency":
    "Maksimal {count} subagen sekaligus",
  "chat.permission.workflow.refine": "Usulkan perubahan",
  "chat.permission.workflow.refine.placeholder":
    "Jelaskan perubahan yang diinginkan pada alur kerja ini…",
  "chat.permission.workflow.save.args": "Argumen",
  "chat.permission.workflow.save.args.default": "Nilai default",
  "chat.permission.workflow.save.args.name": "Nama",
  "chat.permission.workflow.save.args.required": "Wajib",
  "chat.permission.workflow.save.args.requiredNo": "Opsional",
  "chat.permission.workflow.save.args.requiredYes": "Wajib",
  "chat.permission.workflow.save.args.type": "Tipe",
  "chat.permission.workflow.save.description": "Deskripsi",
  "chat.permission.workflow.save.overwriteHint":
    "Alur kerja dengan nama ini sudah ada di lokasi ini. Menyimpannya akan mengganti seluruh file.",
  "chat.permission.workflow.save.overwriteTitle":
    "Timpa alur kerja yang sudah tersimpan?",
  "chat.permission.workflow.save.path": "Lokasi file",
  "chat.permission.workflow.save.title": "Simpan alur kerja ini ke proyek?",
  "chat.permission.workflow.save.whenToUse": "Kapan digunakan",
  "chat.permission.workflow.saved.args": "Argumen",
  "chat.permission.workflow.saved.badge": "Alur kerja tersimpan",
  "chat.permission.workflow.saved.scope.project": "proyek",
  "chat.permission.workflow.settings.limit.lead": "Maksimal",
  "chat.permission.workflow.settings.limit.none": "tanpa batas tersendiri",
  "chat.permission.workflow.settings.limit.trail": "subagen sekaligus",
  "chat.permission.workflow.settings.model.lead": "Subagen menggunakan",
  "chat.permission.workflow.settings.model.leadDefault":
    "Secara default, subagen menggunakan",
  "chat.permission.workflow.settings.model.noCatalog":
    "Subagen tetap menggunakan model sesi",
  "chat.permission.workflow.settings.model.noCatalogDefault":
    "Secara default, subagen tetap menggunakan model sesi",
  "chat.permission.workflow.settings.model.noCatalogReason":
    "agen ini tidak memiliki katalog model",
  "chat.permission.workflow.settings.reset":
    "Kembalikan ke nilai yang diusulkan",
  "chat.permission.workflow.settings.was": "sebelumnya {value}",
  "chat.permission.workflow.showScript": "Tampilkan skrip lengkap",
  "chat.permission.workflow.subagentModel": "Subagen menggunakan {model}",
  "chat.permission.workflow.subagentModelDefault":
    "Secara default, subagen menggunakan {model}",
  "chat.permission.workflow.title": "Jalankan alur kerja ini?",
  "chat.placeholder.followUpAsk": "Minta perubahan lanjutan",
  "chat.placeholder.followUpQueue":
    "Lanjutkan mengetik untuk mengantrekan perubahan lanjutan",
  "chat.placeholder.loading": "Menginisialisasi tugas...",
  "chat.placeholder.newTask":
    "Tanyakan apa saja kepada Quin, gunakan @ untuk menambahkan konteks atau / untuk memilih perintah atau kemampuan",
  "chat.placeholder.newTaskMobile": "Tanyakan apa saja kepada Quin…",
  "chat.plan.attachmentsBlocked":
    "Pintasan /plan hanya mendukung teks untuk sekarang. Hapus lampiran atau konteks lalu coba lagi.",
  "chat.plan.removeMarker": "Hapus mode perencanaan dari pengiriman berikutnya",
  "chat.planUsage.contextDetail": "{used} / {total}",
  "chat.planUsage.contextWindow": "Jendela konteks saat ini",
  "chat.planUsage.noPlan":
    "Tidak ditemukan Coding Plan aktif untuk akun ini. Pastikan akun yang terhubung memiliki langganan aktif.",
  "chat.planUsage.noQuotaLimits":
    "Kuota Coding Plan tidak ditemukan. Pastikan akun yang terhubung memiliki Coding Plan aktif.",
  "chat.planUsage.open": "Rincian",
  "chat.planUsage.promptPool": "Kuota prompt 5 jam",
  "chat.planUsage.promptReset": "Direset {time}",
  "chat.planUsage.providerFallback": "Penyedia saat ini",
  "chat.planUsage.title": "Penggunaan paket",
  "chat.planUsage.titleWithPlan": "Penggunaan paket {plan}",
  "chat.planUsage.toolQuota": "Penggunaan bulanan MCP / alat",
  "chat.planUsage.toolRemaining":
    "Tersisa {remaining} / {total} · direset {time}",
  "chat.planUsage.toolUsed": "Terpakai {used} / {total} · direset {time}",
  "chat.planUsage.weeklyQuota": "Kuota mingguan",
  "chat.planUsage.weeklyReset": "Direset {time}",
  "chat.plugins.browseMarketplace": "Jelajahi marketplace plugin",
  "chat.plugins.loadError":
    "Tidak dapat memuat plugin. Buka kembali menu untuk mencoba lagi.",
  "chat.pptxElements.many": "{count} elemen slide",
  "chat.pptxElements.one": "1 elemen slide",
  "chat.pptxElements.previewFileMissing":
    "Presentasi yang dirujuk sudah tidak ada.",
  "chat.pptxElements.previewPageMissing":
    "Slide {pageNumber} sudah tidak ada. Presentasi dibuka sebagai gantinya.",
  "chat.pptxElements.previewScopeUnavailable":
    "Referensi presentasi ini tidak tersedia di workspace saat ini.",
  "chat.pptxElements.previewSourceChanged":
    "Presentasi telah berubah. Slide {pageNumber} dibuka, tetapi isinya mungkin berbeda.",
  "chat.pptxElements.remove": "Hapus elemen slide",
  "chat.preparing": "Bersiap...",
  "chat.previewCards.audio": "Audio",
  "chat.previewCards.docx": "Dokumen · DOCX",
  "chat.previewCards.htmlWebsite": "Situs web · HTML",
  "chat.previewCards.markdown": "Dokumen · MD",
  "chat.previewCards.noOpenApps": "Tidak ada aplikasi yang ditemukan",
  "chat.previewCards.openCard": "Buka {title}",
  "chat.previewCards.openDefaultApp": "Buka dengan aplikasi default",
  "chat.previewCards.openExternal": "Buka di browser",
  "chat.previewCards.openExternalFailed":
    "Tidak dapat membuka file ini di browser",
  "chat.previewCards.pdf": "Dokumen · PDF",
  "chat.previewCards.pptx": "Presentasi · PPTX",
  "chat.previewCards.text": "Teks · TXT",
  "chat.previewCards.video": "Video",
  "chat.previewCards.website": "Situs web",
  "chat.previewCards.xlsx": "Lembar kerja · XLSX",
  "chat.promptEnhance.cancel": "Batalkan penyempurnaan",
  "chat.promptEnhance.cancelDescription":
    "Klik lagi untuk membatalkan penyempurnaan prompt yang sedang berlangsung.",
  "chat.promptEnhance.cancelled": "Penyempurnaan prompt dibatalkan",
  "chat.promptEnhance.description":
    "Sempurnakan draf saat ini menggunakan konfigurasi model yang dipilih.",
  "chat.promptEnhance.empty": "Ketik prompt sebelum menyempurnakannya",
  "chat.promptEnhance.error": "Gagal menyempurnakan prompt. Coba lagi.",
  "chat.promptEnhance.errorWithDetail": "Gagal menyempurnakan prompt: {error}",
  "chat.promptEnhance.title": "Sempurnakan prompt",
  "chat.promptEnhance.unsupported":
    "Model yang dipilih belum menyediakan konfigurasi untuk penyempurnaan langsung.",
  "chat.promptPolish.cancel": "Batal",
  "chat.promptPolish.disabled.empty":
    "Masukkan instruksi sebelum mengoptimalkan prompt",
  "chat.promptPolish.disabled.structured":
    "Konten memuat elemen terstruktur yang belum didukung",
  "chat.promptPolish.disabled.template":
    "Input templat tidak mendukung optimalisasi prompt",
  "chat.promptPolish.failed.detail": "Optimalisasi prompt gagal: {detail}",
  "chat.promptPolish.failed.generic":
    "Optimalisasi prompt gagal. Teks asli dipulihkan. Anda bisa mengirimnya langsung",
  "chat.promptPolish.loading": "Mengoptimalkan...",
  "chat.promptPolish.title": "Optimalkan prompt",
  "chat.promptPolish.undo": "Urungkan pembuatan",
  "chat.queue.drag": "Seret untuk mengubah urutan",
  "chat.queue.edit": "Edit",
  "chat.queue.editDraftConflict":
    "Kirim atau bersihkan draf saat ini sebelum menyunting pesan dalam antrean.",
  "chat.queue.editLockedByOther":
    "Sedang diedit di jendela atau perangkat lain",
  "chat.queue.editRestoreFailed":
    "Tidak dapat mengembalikan pesan antrean ke kotak input. Coba lagi.",
  "chat.queue.enqueue": "Antrekan pesan",
  "chat.queue.enqueue.description":
    "Masukkan draf ini ke antrean agar otomatis dikirim setelah respons saat ini selesai.",
  "chat.queue.paused.error": "Antrean dijeda karena respons gagal",
  "chat.queue.paused.generic": "Antrean dijeda",
  "chat.queue.paused.stopped":
    "Antrean dijeda karena Anda menghentikan respons saat ini",
  "chat.queue.releaseEdit": "Lepas kunci",
  "chat.queue.remove": "Hapus pesan dari antrean",
  "chat.queue.resume": "Lanjutkan",
  "chat.queue.resume.description":
    "Lanjutkan pengiriman pesan dalam antrean sesuai urutan",
  "chat.queue.runNow": "Jalankan sekarang",
  "chat.queue.sendConfirm.clear": "Kosongkan antrean",
  "chat.queue.sendConfirm.description":
    "Anda akan mengirim pesan. Hapus {count} pesan yang sebelumnya masuk antrean?",
  "chat.queue.sendConfirm.keep": "Kirim pesan",
  "chat.queue.sendConfirm.title": "Kirim pesan?",
  "chat.queue.sendNow": "Arahkan",
  "chat.queue.title": "Pesan dalam antrean ({count})",
  "chat.queue.turnSteer.steering": "Sedang mengarahkan percakapan",
  "chat.quickTask.bugfix": "Perbaiki galat",
  "chat.quickTask.bugfix.prompt":
    "Selidiki galat yang ada di proyek saat ini lalu perbaiki.",
  "chat.quickTask.ppt": "Presentasi PPT",
  "chat.quickTask.ppt.prompt": "Bantu saya membuat presentasi PPT.",
  "chat.quickTask.scheduled": "Tugas terjadwal",
  "chat.quickTask.scheduled.prompt":
    "Buat tugas terjadwal yang berjalan otomatis pada waktu yang saya tentukan.",
  "chat.quickTask.weeklyReport": "Laporan mingguan",
  "chat.quickTask.weeklyReport.prompt":
    "Rangkum kemajuan minggu ini menjadi laporan mingguan.",
  "chat.quota.action.refresh": "Segarkan kuota",
  "chat.quota.action.renew": "Perpanjang",
  "chat.quota.action.switchModel": "Ganti model",
  "chat.quota.action.switchProvider": "Ganti penyedia",
  "chat.quota.action.upgrade": "Tingkatkan paket",
  "chat.quota.mcp.codingPlanRequired":
    'Tidak ada kuota untuk Quin MCP "{server}". Masuk atau berlangganan Coding Plan untuk menggunakannya.',
  "chat.quota.mcp.quotaExhausted":
    'Kuota Quin MCP "{server}" untuk hari ini telah habis. Kuota akan direset besok.',
  "chat.quota.providerLimited":
    "Kuota akun ini telah habis atau batas paket telah tercapai. Tingkatkan atau sesuaikan paket untuk melanjutkan.",
  "chat.quota.startPlan.bucketActivityLow":
    "Sisa kuota promosi {model} adalah {percent} ({remaining} token).",
  "chat.quota.startPlan.bucketDailyLow":
    "Sisa kuota harian {model} adalah {percent} ({remaining} token).",
  "chat.quota.startPlan.concurrentLimit":
    "Sistem sedang sibuk. Ganti model, beralih ke langganan Coding Plan, atau coba lagi nanti.",
  "chat.quota.startPlan.concurrentLimit.retryExhausted":
    "Sistem sedang sibuk dan jumlah percobaan ulang otomatis telah mencapai batas. Coba lagi nanti atau beralihlah ke langganan Coding Plan.",
  "chat.quota.startPlan.concurrentLimit.switchModel":
    "Jumlah permintaan bersamaan untuk model ini telah mencapai batas. Ganti model untuk melanjutkan tugas ini.",
  "chat.quota.startPlan.dailyExhausted":
    "Kuota Start Plan Anda telah habis. Beralihlah ke langganan Coding Plan atau tunggu hingga kuota direset.",
  "chat.quota.startPlan.modelExhausted":
    "Seluruh kuota yang tersedia untuk {model} telah habis. Beralihlah ke model lain atau ke langganan Coding Plan.",
  "chat.quota.startPlan.modelVeryLow":
    "Sisa kuota paket untuk {model} adalah {percent} ({remaining} token).",
  "chat.readAloud.error.failed":
    "Baca nyaring gagal. Pastikan ada penyedia model yang mengaktifkan kemampuan “sintesis suara” di pengaturan.",
  "chat.readAloud.error.playback":
    "Pemutaran gagal — mungkin tidak ada perangkat keluaran audio.",
  "chat.readAloud.error.tooLarge":
    "Audio hasil sintesis terlalu besar; bacakan dalam bagian lebih pendek.",
  "chat.readAloud.error.tooLong":
    "Bagian ini terlalu panjang untuk dibaca sekaligus; bacakan dalam bagian lebih pendek.",
  "chat.readAloud.progress": "Bagian {index}/{count}",
  "chat.readAloud.start": "Baca nyaring",
  "chat.readAloud.stop": "Hentikan bacaan",
  "chat.reasoning.durationFewSeconds": "beberapa detik",
  "chat.reasoning.durationSeconds": "{seconds} detik",
  "chat.reasoning.thinking": "Sedang berpikir",
  "chat.reasoning.thought": "Pemikiran",
  "chat.remoteGenerating": "Perangkat lain sedang mengirim pesan...",
  "chat.rewind.conflictConfirm":
    "File berikut berubah di luar giliran ini. Memaksa pemulihan ke versi sebelumnya dapat menimbulkan konflik:\n\n{paths}",
  "chat.row.unreadable":
    "Pesan ini berasal dari versi Quin Work yang lebih baru dan tidak dapat ditampilkan di sini.",
  "chat.runtimeExit.dismiss": "Tutup",
  "chat.runtimeExit.generic":
    "Runtime latar belakang berhenti tiba-tiba. Tugas dan subagen yang sedang berjalan terhenti.",
  "chat.runtimeExit.outOfMemory":
    "Runtime latar belakang berhenti tiba-tiba karena sistem kehabisan memori. Program lain mungkin menggunakan banyak memori. Tugas dan subagen yang sedang berjalan terhenti.",
  "chat.scrollToBottom": "Gulir ke paling bawah",
  "chat.selections.addToTask": "Tambahkan ke percakapan",
  "chat.selections.askInSideChat": "Tambahkan ke percakapan sampingan",
  "chat.selections.comment": "Beri anotasi",
  "chat.selections.count": "{count} anotasi",
  "chat.selections.file": "{name} · Pilihan",
  "chat.selections.limit.single":
    "Satu anotasi dapat mengutip maksimal 8.000 karakter.",
  "chat.selections.limit.total":
    "Total kutipan dalam semua anotasi maksimal 16.000 karakter.",
  "chat.selections.mixedCount": "{count} pilihan",
  "chat.selections.previewSideBlocked":
    "Selesaikan dulu permintaan yang tertunda di tugas utama atau percakapan sampingan.",
  "chat.selections.previewSideUnavailable":
    "Gunakan tugas utama yang dapat diedit dan mendukung percakapan sampingan.",
  "chat.selections.remove": "Hapus anotasi",
  "chat.selections.sideBlocked":
    "Selesaikan permintaan di percakapan sampingan sebelum menambahkan pilihan lain.",
  "chat.selections.type.assistant": "Pesan asisten",
  "chat.selections.type.reasoning": "Penalaran",
  "chat.selections.type.tool": "Hasil alat",
  "chat.selections.type.user": "Pesan pengguna",
  "chat.send": "Kirim",
  "chat.send.description": "Kirim teks dan lampiran pada pesan ini.",
  "chat.slash.app.side.description": "Buka percakapan sampingan baru",
  "chat.slash.builtin.compact.description": "Ringkas percakapan saat ini dengan instruksi opsional.",
  "chat.slash.builtin.dwf.description": "Daftar, batalkan, atau lanjutkan eksekusi alur kerja dinamis.",
  "chat.slash.builtin.effort.description": "Tampilkan atau ganti tingkat penalaran sesi saat ini.",
  "chat.slash.builtin.expert.description": "Jalankan atau kelola alur kerja pakar.",
  "chat.slash.builtin.fork.description": "Cabangkan sesi baru dari titik pemeriksaan ruang kerja.",
  "chat.slash.builtin.goal.description": "Tampilkan atau atur tujuan sesi saat ini.",
  "chat.slash.builtin.help.description": "Tampilkan bantuan perintah garis miring ini.",
  "chat.slash.builtin.init.description": "Buat atau perbarui instruksi AGENTS.md di ruang kerja.",
  "chat.slash.builtin.locale.description": "Tampilkan atau ganti bahasa antarmuka.",
  "chat.slash.builtin.login.description": "Siapkan penyedia Coding Plan.",
  "chat.slash.builtin.logout.description": "Hapus kredensial login Z.ai bersama.",
  "chat.slash.builtin.mcp.description": "Tampilkan atau kelola server MCP yang dikonfigurasi.",
  "chat.slash.builtin.mode.description": "Tampilkan atau ganti mode izin saat ini.",
  "chat.slash.builtin.model.description": "Tampilkan atau ganti model sesi saat ini.",
  "chat.slash.builtin.new.description": "Mulai sesi baru di TUI.",
  "chat.slash.builtin.plan.description": "Beralih ke mode Plan dan opsional mengirim tugas.",
  "chat.slash.builtin.plugins.description": "Buka pengelola plugin.",
  "chat.slash.builtin.resume.description": "Lanjutkan sesi yang tersimpan.",
  "chat.slash.builtin.rewind.description": "Periksa atau pulihkan titik pemeriksaan ruang kerja.",
  "chat.slash.builtin.skill.description": "Daftar keterampilan, atau paksa perintah berikutnya memuat salah satunya.",
  "chat.slash.builtin.workflow.description": "Rancang dan jalankan alur kerja dinamis untuk sebuah tugas.",
  "chat.slash.commands.title": "Perintah",
  "chat.slash.emptyResults": "Tidak ada perintah garis miring yang cocok",
  "chat.slash.emptyUnavailable":
    "Belum ada perintah garis miring yang tersedia untuk sesi Quin Agent ini",
  "chat.slash.searchHint": "Ketik untuk mencari perintah, skill, atau agen",
  "chat.slash.skills.empty": "Tidak ada skill yang cocok",
  "chat.slash.skills.title": "Skill",
  "chat.slash.subagents.empty": "Tidak ada agen yang cocok",
  "chat.slash.subagents.title": "Agen",
  "chat.slash.title": "Perintah dan kemampuan",
  "chat.statusPanel.agents": "Agen",
  "chat.statusPanel.branch": "Cabang",
  "chat.statusPanel.changes": "Perubahan",
  "chat.statusPanel.clean": "Bersih",
  "chat.statusPanel.commitPush": "Commit / Push",
  "chat.statusPanel.endedAgents": "Berakhir",
  "chat.statusPanel.endedWorkflows": "Alur kerja berakhir",
  "chat.statusPanel.environment": "Alat Git",
  "chat.statusPanel.goal": "Tujuan",
  "chat.statusPanel.openPlan": "Buka rencana: {title}",
  "chat.statusPanel.planFallback": "Rencana",
  "chat.statusPanel.runningAgentsValue": "{count} berjalan",
  "chat.statusPanel.runningAgentsValuePlural": "{count} berjalan",
  "chat.statusPanel.runningStatusValue": "{count} di latar belakang",
  "chat.statusPanel.runningStatusValuePlural": "{count} di latar belakang",
  "chat.statusPanel.runningStop": "Hentikan",
  "chat.statusPanel.sessionPlans": "Rencana",
  "chat.statusPanel.terminals": "Terminal",
  "chat.statusPanel.todo": "Kemajuan",
  "chat.statusPanel.todoCompletedExpanded": "Sembunyikan {count} selesai",
  "chat.statusPanel.todoCompletedFold": "{count} selesai",
  "chat.statusPanel.todoEarlierFold": "{count} sebelumnya",
  "chat.statusPanel.todoLaterFold": "{count} berikutnya",
  "chat.statusPanel.todoWaitingExpanded": "Sembunyikan {count} menunggu",
  "chat.statusPanel.todoWaitingFold": "{count} menunggu",
  "chat.statusPanel.workflows": "Alur kerja",
  "chat.statusPanel.workflowsLive": "{count} berjalan",
  "chat.stop": "Hentikan",
  "chat.stop.description":
    "Hentikan hanya respons saat ini. Pesan dalam antrean tetap ditahan hingga Anda melanjutkan pengirimannya.",
  "chat.stop.short": "Hentikan",
  "chat.summaryGroup.change.completed.label": "Diubah",
  "chat.summaryGroup.change.completed.one": "{count} file diubah",
  "chat.summaryGroup.change.completed.other": "{count} file diubah",
  "chat.summaryGroup.change.label": "Ubah",
  "chat.summaryGroup.change.one": "Ubah {count} file",
  "chat.summaryGroup.change.other": "Ubah {count} file",
  "chat.summaryGroup.explore.completed.one": "Telah menjelajahi {count} item",
  "chat.summaryGroup.explore.completed.other": "Telah menjelajahi {count} item",
  "chat.summaryGroup.explore.one": "Jelajahi {count} item",
  "chat.summaryGroup.explore.other": "Jelajahi {count} item",
  "chat.summaryGroup.reasoning": "Penalaran",
  "chat.summaryGroup.run.completed.one": "Telah menjalankan {count} perintah",
  "chat.summaryGroup.run.completed.other": "Telah menjalankan {count} perintah",
  "chat.summaryGroup.run.one": "Jalankan {count} perintah",
  "chat.summaryGroup.run.other": "Jalankan {count} perintah",
  "chat.summaryGroup.separator": ", ",
  "chat.summaryGroup.unresolved.completed.one":
    "Diubah {count} kali (lokasi file tidak diketahui)",
  "chat.summaryGroup.unresolved.completed.other":
    "Diubah {count} kali (lokasi file tidak diketahui)",
  "chat.summaryGroup.unresolved.one":
    "Ubah {count} kali (lokasi file tidak diketahui)",
  "chat.summaryGroup.unresolved.other":
    "Ubah {count} kali (lokasi file tidak diketahui)",
  "chat.summaryPanel.displayMode": "Mode tampilan panel status",
  "chat.summaryPanel.displayModeAuto": "Bentangkan otomatis",
  "chat.summaryPanel.displayModeCollapsed": "Selalu diciutkan",
  "chat.summaryPanel.displayModeExpanded": "Selalu dibentangkan",
  "chat.summaryPanel.duration.hours": "jam",
  "chat.summaryPanel.duration.minutes": "mnt",
  "chat.summaryPanel.duration.seconds": "dtk",
  "chat.summaryPanel.goalIterationValue": "Iterasi {count}",
  "chat.summaryPanel.openRunningSubagentSession": "Buka sesi subagen",
  "chat.summaryPanel.runningBackgroundTasks": "Tugas latar yang berjalan",
  "chat.summaryPanel.runningBackgroundTasksMiniValue": "{count} latar",
  "chat.summaryPanel.runningBackgroundTasksMiniValuePlural": "{count} latar",
  "chat.summaryPanel.showMini": "Ciutkan jadi kapsul",
  "chat.summaryPanel.showPanel": "Bentangkan status",
  "chat.summaryPanel.stopRunningBackgroundTask":
    "Hentikan tugas yang berjalan di latar belakang",
  "chat.summaryPanel.title": "Status",
  "chat.summaryPanel.todoGoalIterationGroup": "Iterasi {count}",
  "chat.summaryPanel.todoSessionGroup": "Sesi",
  "chat.target.clear": "Hapus tujuan",
  "chat.target.pause": "Jeda",
  "chat.target.resume": "Lanjutkan",
  "chat.target.status.active": "Aktif",
  "chat.target.status.budget_limited": "Anggaran terbatas",
  "chat.target.status.complete": "Selesai",
  "chat.target.status.paused": "Dijeda",
  "chat.target.title": "Tujuan",
  "chat.toolCall.agent.backgroundActivity": "Aktivitas",
  "chat.toolCall.agent.backgroundActivityReceived": "Keluaran subagen diterima",
  "chat.toolCall.agent.backgroundActivityRunningWaiting":
    "Berjalan di latar belakang, menunggu keluaran",
  "chat.toolCall.agent.backgroundActivityStreaming":
    "Berjalan di latar belakang, sedang menyinkronkan keluaran",
  "chat.toolCall.agent.backgroundActivityWaiting": "Menunggu keluaran subagen",
  "chat.toolCall.agent.backgroundLaunch": "Jalankan",
  "chat.toolCall.agent.backgroundLaunchFailed": "Gagal dijalankan",
  "chat.toolCall.agent.backgroundLaunched": "Sudah dimulai",
  "chat.toolCall.agent.backgroundLaunching": "Sedang memulai",
  "chat.toolCall.agent.backgroundProcess": "Proses agen di latar belakang",
  "chat.toolCall.agent.fallback": "Subagen",
  "chat.toolCall.agent.label": "Subagen",
  "chat.toolCall.agent.openInSidePane": "Buka di panel samping",
  "chat.toolCall.agent.output": "Keluaran subagen",
  "chat.toolCall.agent.output.empty": "Belum ada keluaran",
  "chat.toolCall.agent.output.error": "Sinkronisasi gagal: {error}",
  "chat.toolCall.agent.output.hiddenRows":
    "{count} baris sebelumnya disembunyikan. Buka tampilan terbagi untuk melihat keluaran lengkap",
  "chat.toolCall.agent.output.recentRows":
    "{visible} baris terbaru dari total {total} baris",
  "chat.toolCall.agent.output.syncing": "Sedang menyinkronkan",
  "chat.toolCall.agent.outputFile": "File keluaran",
  "chat.toolCall.agent.prompt": "Prompt",
  "chat.toolCall.agent.thought": "Pemikiran subagen",
  "chat.toolCall.changesGroup.file.one": "{count} berkas",
  "chat.toolCall.changesGroup.file.other": "{count} berkas",
  "chat.toolCall.changesGroup.label": "Perubahan",
  "chat.toolCall.changesGroup.tool.one": "{count} alat",
  "chat.toolCall.changesGroup.tool.other": "{count} alat",
  "chat.toolCall.childCount": "{count} subalat",
  "chat.toolCall.collapseDetails": "Ciutkan detail alat",
  "chat.toolCall.copyError": "Salin",
  "chat.toolCall.copyError.copied": "Disalin",
  "chat.toolCall.cua.appName": "Computer Use",
  "chat.toolCall.cua.clickElement": "Klik elemen #{index}",
  "chat.toolCall.cua.clickElementFailed": "Gagal mengeklik elemen #{index}",
  "chat.toolCall.cua.clickTarget": "Klik {target}",
  "chat.toolCall.cua.clickTargetFailed": "Gagal mengeklik {target}",
  "chat.toolCall.cua.default": "Gunakan Computer Use",
  "chat.toolCall.cua.details.accessIncomplete":
    "Izin Computer Use belum lengkap",
  "chat.toolCall.cua.details.accessReady": "Computer Use siap digunakan",
  "chat.toolCall.cua.details.accessibility": "Aksesibilitas",
  "chat.toolCall.cua.details.action": "Tindakan",
  "chat.toolCall.cua.details.active": "Aktif",
  "chat.toolCall.cua.details.app": "Aplikasi",
  "chat.toolCall.cua.details.appList": "Daftar aplikasi",
  "chat.toolCall.cua.details.appsFound":
    "Ditemukan {count} aplikasi yang sedang berjalan",
  "chat.toolCall.cua.details.automation": "Otomatisasi",
  "chat.toolCall.cua.details.backend": "Koneksi",
  "chat.toolCall.cua.details.bounds": "Penanganan batas",
  "chat.toolCall.cua.details.changeCounts":
    "{added} ditambahkan, {removed} dihapus",
  "chat.toolCall.cua.details.changes": "Perubahan antarmuka",
  "chat.toolCall.cua.details.clamped": "Dibatasi hingga tepi layar",
  "chat.toolCall.cua.details.completed": "Tindakan selesai",
  "chat.toolCall.cua.details.coordinateTarget": "Koordinat {x}, {y}",
  "chat.toolCall.cua.details.denied": "Belum diberikan",
  "chat.toolCall.cua.details.dimensions": "Dimensi",
  "chat.toolCall.cua.details.duration": "Durasi tunggu",
  "chat.toolCall.cua.details.elementStale": "Elemen sudah tidak valid",
  "chat.toolCall.cua.details.elementStaleAction":
    "Baca ulang antarmuka aplikasi, lalu pilih elemen target dari tampilan terbaru.",
  "chat.toolCall.cua.details.elementStaleReason":
    "Antarmuka berubah dan elemen semula tidak lagi tersedia.",
  "chat.toolCall.cua.details.elementTarget": "Elemen antarmuka #{index}",
  "chat.toolCall.cua.details.environment": "Lingkungan",
  "chat.toolCall.cua.details.failed": "Tindakan gagal",
  "chat.toolCall.cua.details.failureReason": "Penyebab kegagalan",
  "chat.toolCall.cua.details.focus": "Fokus",
  "chat.toolCall.cua.details.focused": "Dalam fokus",
  "chat.toolCall.cua.details.format": "Format",
  "chat.toolCall.cua.details.fullScreen": "Layar penuh",
  "chat.toolCall.cua.details.granted": "Diberikan",
  "chat.toolCall.cua.details.inputPermission": "Kontrol input",
  "chat.toolCall.cua.details.keyPressed": "Pintasan keyboard dikirim",
  "chat.toolCall.cua.details.mainWindow": "Jendela utama",
  "chat.toolCall.cua.details.noApps":
    "Tidak ditemukan aplikasi yang sedang berjalan",
  "chat.toolCall.cua.details.noWindows": "Tidak ada jendela yang ditemukan",
  "chat.toolCall.cua.details.observed": "Antarmuka aplikasi telah dibaca",
  "chat.toolCall.cua.details.openScreenshot": "Buka pratinjau tangkapan layar",
  "chat.toolCall.cua.details.opened": "Target dibuka",
  "chat.toolCall.cua.details.operation": "Operasi",
  "chat.toolCall.cua.details.permissionOwner": "Pemegang izin",
  "chat.toolCall.cua.details.permissions": "Status izin",
  "chat.toolCall.cua.details.platform": "Platform",
  "chat.toolCall.cua.details.raw": "Lihat data mentah",
  "chat.toolCall.cua.details.rawInput": "Masukan mentah",
  "chat.toolCall.cua.details.rawOutput": "Keluaran mentah",
  "chat.toolCall.cua.details.region": "Area sumber",
  "chat.toolCall.cua.details.result": "Hasil",
  "chat.toolCall.cua.details.scope": "Cakupan",
  "chat.toolCall.cua.details.screenRecording": "Perekaman layar",
  "chat.toolCall.cua.details.screenshot": "Tangkapan layar",
  "chat.toolCall.cua.details.screenshotCaptured":
    "Tangkapan layar telah diambil",
  "chat.toolCall.cua.details.screenshotUnavailable":
    "Data tangkapan layar tidak tersedia",
  "chat.toolCall.cua.details.state": "Keadaan antarmuka yang dikembalikan",
  "chat.toolCall.cua.details.stateId": "ID keadaan",
  "chat.toolCall.cua.details.suggestedAction": "Tindakan yang disarankan",
  "chat.toolCall.cua.details.target": "Target",
  "chat.toolCall.cua.details.typed": "{count} karakter diketik",
  "chat.toolCall.cua.details.unknown": "Tidak diketahui",
  "chat.toolCall.cua.details.untitledWindow": "Jendela tanpa judul",
  "chat.toolCall.cua.details.value": "Nilai",
  "chat.toolCall.cua.details.waited": "Telah menunggu {duration} detik",
  "chat.toolCall.cua.details.window": "Jendela",
  "chat.toolCall.cua.details.windowList": "Daftar jendela",
  "chat.toolCall.cua.details.windowsFound": "Ditemukan {count} jendela",
  "chat.toolCall.cua.details.zoomPreview": "Pratinjau perbesaran",
  "chat.toolCall.cua.details.zoomUnavailable":
    "Data gambar yang diperbesar tidak tersedia",
  "chat.toolCall.cua.details.zoomed": "Area layar telah diperbesar",
  "chat.toolCall.cua.doubleClick": "Klik dua kali",
  "chat.toolCall.cua.drag": "Seret",
  "chat.toolCall.cua.elementTarget": "Elemen #{index}",
  "chat.toolCall.cua.getAppState": "Baca antarmuka aplikasi",
  "chat.toolCall.cua.group.completedLabel": "Kendali komputer",
  "chat.toolCall.cua.group.event.one": "{count} peristiwa",
  "chat.toolCall.cua.group.event.other": "{count} peristiwa",
  "chat.toolCall.cua.group.message.one": "{count} pesan",
  "chat.toolCall.cua.group.message.other": "{count} pesan",
  "chat.toolCall.cua.holdKey": "Tahan tombol",
  "chat.toolCall.cua.key": "Tekan tombol",
  "chat.toolCall.cua.leftClick": "Klik",
  "chat.toolCall.cua.listApps": "Tampilkan daftar aplikasi yang berjalan",
  "chat.toolCall.cua.listNamedWindows": "Tampilkan daftar jendela {app}",
  "chat.toolCall.cua.listWindows": "Tampilkan daftar jendela aplikasi",
  "chat.toolCall.cua.listWindowsCount": "{count} jendela",
  "chat.toolCall.cua.middleClick": "Klik tengah",
  "chat.toolCall.cua.mouseMove": "Gerakkan penunjuk",
  "chat.toolCall.cua.openApplication": "Buka aplikasi",
  "chat.toolCall.cua.openNamedApplication": "Buka {app}",
  "chat.toolCall.cua.openTarget": "Buka folder “{target}”",
  "chat.toolCall.cua.performAction": "Jalankan tindakan pada antarmuka",
  "chat.toolCall.cua.pressKey": "Tekan {key}",
  "chat.toolCall.cua.pressKeyAction": "Tekan",
  "chat.toolCall.cua.readClipboard": "Baca papan klip",
  "chat.toolCall.cua.readNamedApp": "Baca antarmuka {app}",
  "chat.toolCall.cua.requestAccess": "Periksa izin akses Computer Use",
  "chat.toolCall.cua.rightClick": "Klik kanan",
  "chat.toolCall.cua.screenshot": "Ambil tangkapan seluruh layar",
  "chat.toolCall.cua.scroll": "Gulir",
  "chat.toolCall.cua.seconds": "{duration} detik",
  "chat.toolCall.cua.selectText": "Pilih teks",
  "chat.toolCall.cua.setValue": "Isi nilai",
  "chat.toolCall.cua.stop": "Hentikan kontrol komputer",
  "chat.toolCall.cua.tripleClick": "Klik tiga kali",
  "chat.toolCall.cua.type": "Ketik teks",
  "chat.toolCall.cua.typeText": "Ketik “{text}”",
  "chat.toolCall.cua.wait": "Tunggu respons antarmuka",
  "chat.toolCall.cua.waitDuration": "Tunggu {duration} detik",
  "chat.toolCall.cua.writeClipboard": "Tulis ke papan klip",
  "chat.toolCall.cua.zoom": "Perbesar area layar",
  "chat.toolCall.edit.deleted": "Telah dihapus",
  "chat.toolCall.edit.deleting": "Menghapus",
  "chat.toolCall.edit.edited": "Telah diedit",
  "chat.toolCall.edit.editing": "Mengedit",
  "chat.toolCall.edit.multipleFiles": "{count} file",
  "chat.toolCall.edit.updated": "Telah diperbarui",
  "chat.toolCall.edit.updating": "Memperbarui",
  "chat.toolCall.edit.writing": "Menulis",
  "chat.toolCall.edit.wrote": "Telah ditulis",
  "chat.toolCall.execute.collapseCommand": "Ciutkan",
  "chat.toolCall.execute.conciseCompleted": "Perintah telah dijalankan",
  "chat.toolCall.execute.execute": "Jalankan",
  "chat.toolCall.execute.expandCommand": "Tampilkan perintah lengkap",
  "chat.toolCall.execute.noOutput": "Tidak ada keluaran.",
  "chat.toolCall.execute.ran": "Telah dijalankan",
  "chat.toolCall.execute.running": "Sedang berjalan",
  "chat.toolCall.execute.terminal": "Terminal",
  "chat.toolCall.executeGroup.command.one": "{count} perintah",
  "chat.toolCall.executeGroup.command.other": "{count} perintah",
  "chat.toolCall.executeGroup.failed": "{count} gagal",
  "chat.toolCall.executeGroup.label": "Terminal",
  "chat.toolCall.executeGroup.stopped": "{count} dihentikan",
  "chat.toolCall.expandDetails": "Perluas detail alat",
  "chat.toolCall.explore.bucket.file.one": "berkas",
  "chat.toolCall.explore.bucket.file.other": "berkas",
  "chat.toolCall.explore.bucket.items": "item",
  "chat.toolCall.explore.bucket.list.one": "daftar",
  "chat.toolCall.explore.bucket.list.other": "daftar",
  "chat.toolCall.explore.bucket.search.one": "pencarian",
  "chat.toolCall.explore.bucket.search.other": "pencarian",
  "chat.toolCall.explore.emptySummary": "0 file",
  "chat.toolCall.explore.label": "Jelajahi",
  "chat.toolCall.fallback.copyFailed": "Gagal menyalin. Silakan coba lagi.",
  "chat.toolCall.fallback.noParameters": "Tidak ada parameter",
  "chat.toolCall.goal.label": "Tujuan",
  "chat.toolCall.kind.delete": "Hapus",
  "chat.toolCall.kind.edit": "Edit",
  "chat.toolCall.kind.message": "Pesan",
  "chat.toolCall.kind.nodeRepl": "Node.js",
  "chat.toolCall.kind.read": "Baca",
  "chat.toolCall.kind.response": "Respons",
  "chat.toolCall.kind.search": "Cari",
  "chat.toolCall.kind.sessionContext": "Konteks sesi",
  "chat.toolCall.kind.skill": "Skill",
  "chat.toolCall.kind.taskOutput": "Keluaran tugas",
  "chat.toolCall.kind.taskStop": "Hentikan tugas",
  "chat.toolCall.kind.terminal": "Terminal",
  "chat.toolCall.kind.todo": "Daftar tugas",
  "chat.toolCall.kind.write": "Tulis",
  "chat.toolCall.loading": "Memuat...",
  "chat.toolCall.mcp.callDetails": "Lihat detail panggilan",
  "chat.toolCall.mcp.copyResult": "Salin hasil",
  "chat.toolCall.mcp.description": "Deskripsi",
  "chat.toolCall.mcp.parameters": "Parameter",
  "chat.toolCall.mcp.result": "Hasil",
  "chat.toolCall.mcp.wrapLines":
    "Aktifkan atau nonaktifkan pindah baris otomatis",
  "chat.toolCall.nodeRepl.completed": "Selesai",
  "chat.toolCall.nodeRepl.configureFailed":
    "Gagal mengonfigurasi direktori kerja",
  "chat.toolCall.nodeRepl.configured": "Direktori kerja telah dikonfigurasi",
  "chat.toolCall.nodeRepl.configuring": "Mengonfigurasi direktori kerja",
  "chat.toolCall.nodeRepl.copyDetails": "Salin detail eksekusi",
  "chat.toolCall.nodeRepl.copyResult": "Salin hasil",
  "chat.toolCall.nodeRepl.denied": "Operasi tidak dijalankan",
  "chat.toolCall.nodeRepl.detailContent": "Detail eksekusi",
  "chat.toolCall.nodeRepl.details": "Lihat detail eksekusi",
  "chat.toolCall.nodeRepl.failed": "Operasi gagal",
  "chat.toolCall.nodeRepl.finished": "Operasi selesai",
  "chat.toolCall.nodeRepl.fullResult": "Hasil lengkap telah disimpan ({size})",
  "chat.toolCall.nodeRepl.noResult": "Tidak ada hasil untuk ditampilkan.",
  "chat.toolCall.nodeRepl.openFullResult": "Lihat hasil lengkap",
  "chat.toolCall.nodeRepl.processing": "Sedang memproses",
  "chat.toolCall.nodeRepl.reset": "Lingkungan eksekusi telah disetel ulang",
  "chat.toolCall.nodeRepl.resetFailed":
    "Gagal menyetel ulang lingkungan eksekusi",
  "chat.toolCall.nodeRepl.resetting": "Menyetel ulang lingkungan eksekusi",
  "chat.toolCall.nodeRepl.result": "Hasil",
  "chat.toolCall.nodeRepl.resultImage": "Gambar hasil",
  "chat.toolCall.nodeRepl.stopped": "Operasi dihentikan",
  "chat.toolCall.nodeRepl.technicalDetails": "Detail teknis",
  "chat.toolCall.nodeRepl.wrapLines":
    "Aktifkan atau nonaktifkan pindah baris otomatis",
  "chat.toolCall.planFile": "File rencana",
  "chat.toolCall.read.read": "Sudah dibaca",
  "chat.toolCall.read.reading": "Sedang membaca",
  "chat.toolCall.respondToCoordinator.completed": "Selesai",
  "chat.toolCall.respondToCoordinator.denied": "Balasan ditolak",
  "chat.toolCall.respondToCoordinator.failed": "Balasan gagal dikirim",
  "chat.toolCall.respondToCoordinator.queued": "Balasan dalam antrean",
  "chat.toolCall.respondToCoordinator.replying": "Membalas",
  "chat.toolCall.respondToCoordinator.stopped": "Balasan dihentikan",
  "chat.toolCall.result": "Hasil",
  "chat.toolCall.search.find": "Cari",
  "chat.toolCall.search.findWithQuery": "Cari {query}",
  "chat.toolCall.search.list": "Tampilkan daftar",
  "chat.toolCall.search.listIn": "Tampilkan daftar di {cwd}",
  "chat.toolCall.search.searched": "Pencarian selesai",
  "chat.toolCall.search.searching": "Sedang mencari",
  "chat.toolCall.sendMessage.denied": "Pengiriman ditolak",
  "chat.toolCall.sendMessage.failed": "Pesan gagal dikirim",
  "chat.toolCall.sendMessage.message": "Pesan",
  "chat.toolCall.sendMessage.sending": "Mengirim",
  "chat.toolCall.sendMessage.sent": "Terkirim",
  "chat.toolCall.sendMessage.stopped": "Pengiriman dihentikan",
  "chat.toolCall.sendMessage.summary": "Ringkasan",
  "chat.toolCall.sendMessage.target": "Subagen tujuan",
  "chat.toolCall.sendMessage.to": "kepada",
  "chat.toolCall.sessionContext.noResult":
    "Tidak ada konteks yang dikembalikan.",
  "chat.toolCall.sessionContext.query": "Kueri",
  "chat.toolCall.sessionContext.read": "Konteks sudah dibaca",
  "chat.toolCall.sessionContext.reading": "Sedang membaca konteks",
  "chat.toolCall.sessionContext.result": "Hasil",
  "chat.toolCall.sessionContext.title": "Baca konteks sesi",
  "chat.toolCall.skill.args": "Argumen",
  "chat.toolCall.skill.label": "Skill",
  "chat.toolCall.skill.noOutput": "Tidak ada keluaran.",
  "chat.toolCall.skill.ran": "Skill telah dijalankan",
  "chat.toolCall.skill.running": "Sedang menjalankan skill",
  "chat.toolCall.skill.unknown": "Skill tidak dikenal",
  "chat.toolCall.snapshot.loadFull": "Muat data alat lengkap",
  "chat.toolCall.snapshot.loading": "Memuat...",
  "chat.toolCall.snapshot.notice":
    "{fields} kolom data alat dipotong. Menampilkan pratinjau {previewBytes} / {fullBytes}.",
  "chat.toolCall.snapshot.retry": "Gagal memuat. Coba lagi",
  "chat.toolCall.source.subAgent": "Subagen",
  "chat.toolCall.status.completed": "Selesai",
  "chat.toolCall.status.denied": "Ditolak",
  "chat.toolCall.status.failed": "Gagal",
  "chat.toolCall.status.pending": "Menunggu",
  "chat.toolCall.status.running": "Sedang berjalan",
  "chat.toolCall.status.stopped": "Dihentikan",
  "chat.toolCall.submitResult.rejected": "Pengiriman ditolak",
  "chat.toolCall.submitResult.resultHeading": "Hasil yang dikirim",
  "chat.toolCall.submitResult.stopped": "Pengiriman dihentikan",
  "chat.toolCall.submitResult.submitted": "Hasil terkirim",
  "chat.toolCall.submitResult.submitting": "Sedang mengirim hasil",
  "chat.toolCall.taskOutput.completed": "Selesai",
  "chat.toolCall.taskOutput.denied": "Pengambilan keluaran ditolak",
  "chat.toolCall.taskOutput.failed": "Gagal mengambil keluaran",
  "chat.toolCall.taskOutput.fetching": "Sedang mengambil keluaran",
  "chat.toolCall.taskOutput.retrieved": "Keluaran berhasil diambil",
  "chat.toolCall.taskOutput.running": "Tugas sedang berjalan",
  "chat.toolCall.taskOutput.stopped": "Pengambilan keluaran dihentikan",
  "chat.toolCall.taskOutput.taskFailed": "Tugas gagal",
  "chat.toolCall.taskOutput.taskStopped": "Tugas dihentikan",
  "chat.toolCall.taskOutput.timeout": "Batas waktu tunggu terlampaui",
  "chat.toolCall.taskOutput.truncated": "Sisa keluaran tidak ditampilkan.",
  "chat.toolCall.taskStop.cancelled": "Penghentian dibatalkan",
  "chat.toolCall.taskStop.command": "Perintah",
  "chat.toolCall.taskStop.denied": "Permintaan penghentian ditolak",
  "chat.toolCall.taskStop.description": "Deskripsi tugas",
  "chat.toolCall.taskStop.failed": "Gagal menghentikan tugas",
  "chat.toolCall.taskStop.result": "Hasil",
  "chat.toolCall.taskStop.stopped": "Dihentikan",
  "chat.toolCall.taskStop.stopping": "Sedang menghentikan tugas",
  "chat.toolCall.taskStop.taskType": "Jenis tugas",
  "chat.toolCall.taskStop.truncated": "Sebagian detail tugas terpotong.",
  "chat.toolCall.todo.updated": "Daftar tugas diperbarui",
  "chat.toolCall.todo.updating": "Memperbarui daftar tugas",
  "chat.toolCall.toolCall": "Panggilan alat",
  "chat.toolCall.webFetch.fetching": "Mengambil",
  "chat.toolCall.workflow.amend.amended": "Alur kerja telah diubah",
  "chat.toolCall.workflow.amend.amends": "Mengubah eksekusi",
  "chat.toolCall.workflow.amend.awaitingConfirmation":
    "Menunggu konfirmasi perubahan",
  "chat.toolCall.workflow.amend.draft": "Draf perubahan",
  "chat.toolCall.workflow.amend.ran": "Perubahan alur kerja",
  "chat.toolCall.workflow.amend.revising": "Sedang merevisi perubahan",
  "chat.toolCall.workflow.amend.scriptUnchanged": "skrip tidak berubah",
  "chat.toolCall.workflow.amend.writing": "Sedang mengubah alur kerja",
  "chat.toolCall.workflow.awaitingConfirmation":
    "Menunggu konfirmasi alur kerja",
  "chat.toolCall.workflow.card.agent": "{count} subagen",
  "chat.toolCall.workflow.card.agentWorking": "{count} subagen sedang bekerja",
  "chat.toolCall.workflow.card.agents": "{count} subagen",
  "chat.toolCall.workflow.card.agentsWorking": "{count} subagen sedang bekerja",
  "chat.toolCall.workflow.card.artifact": "{count} artefak",
  "chat.toolCall.workflow.card.artifacts": "{count} artefak",
  "chat.toolCall.workflow.card.completed": "Alur kerja selesai",
  "chat.toolCall.workflow.card.ended": "Alur kerja berakhir",
  "chat.toolCall.workflow.card.errored": "Terjadi kesalahan pada alur kerja",
  "chat.toolCall.workflow.card.hole": "{count} bagian kosong",
  "chat.toolCall.workflow.card.holes": "{count} bagian kosong",
  "chat.toolCall.workflow.card.phase": "{count} tahap",
  "chat.toolCall.workflow.card.phases": "{count} tahap",
  "chat.toolCall.workflow.card.round": "putaran {count}",
  "chat.toolCall.workflow.card.rounds": "{count} putaran",
  "chat.toolCall.workflow.card.running": "Alur kerja sedang berjalan",
  "chat.toolCall.workflow.card.started": "Alur kerja dimulai",
  "chat.toolCall.workflow.card.steps": "{done}/{total} langkah",
  "chat.toolCall.workflow.card.stopped": "Alur kerja dihentikan",
  "chat.toolCall.workflow.card.superseded": "Alur kerja telah digantikan",
  "chat.toolCall.workflow.card.tokens": "{count} token",
  "chat.toolCall.workflow.compiled": "berhasil dikompilasi",
  "chat.toolCall.workflow.completion.moreArtifacts": "{count} lainnya",
  "chat.toolCall.workflow.completion.phases": "tahap",
  "chat.toolCall.workflow.completion.subagents": "subagen",
  "chat.toolCall.workflow.completion.time": "waktu",
  "chat.toolCall.workflow.completion.tokens": "token",
  "chat.toolCall.workflow.completion.unavailable": "Tidak tersedia",
  "chat.toolCall.workflow.digest.hideAgents": "Sembunyikan subagen",
  "chat.toolCall.workflow.digest.hole": "{count} bagian kosong perlu diisi",
  "chat.toolCall.workflow.digest.holes": "{count} bagian kosong perlu diisi",
  "chat.toolCall.workflow.digest.question": "{count} pertanyaan",
  "chat.toolCall.workflow.digest.questions": "{count} pertanyaan",
  "chat.toolCall.workflow.digest.showAgents": "Tampilkan subagen",
  "chat.toolCall.workflow.draft": "Draf alur kerja",
  "chat.toolCall.workflow.draftOrdinal": "draf {ordinal}",
  "chat.toolCall.workflow.escalate.answer": "Jawaban",
  "chat.toolCall.workflow.escalate.asked": "Sudah bertanya kepada agen utama",
  "chat.toolCall.workflow.escalate.asking": "Sedang bertanya kepada agen utama",
  "chat.toolCall.workflow.escalate.context": "Konteks",
  "chat.toolCall.workflow.escalate.fallbackName": "Pertanyaan",
  "chat.toolCall.workflow.escalate.question": "Pertanyaan",
  "chat.toolCall.workflow.fallbackName": "Skrip alur kerja",
  "chat.toolCall.workflow.feedback": "Umpan balik kompilator",
  "chat.toolCall.workflow.feedback.count": "{count} catatan",
  "chat.toolCall.workflow.feedback.countOne": "{count} catatan",
  "chat.toolCall.workflow.feedback.lede":
    "Skrip tidak lolos pemeriksaan tipe, sehingga tidak ada yang dijalankan. Umpan balik dikirim kembali ke model agar model merevisi dan mengirim ulang skrip.",
  "chat.toolCall.workflow.feedback.lede.saved":
    "File alur kerja yang disimpan tidak lolos pemeriksaan tipe, sehingga tidak ada yang dijalankan. Umpan balik dikirim kembali ke model agar model memperbaiki file tersebut atau menyimpan versi yang sudah diperbaiki.",
  "chat.toolCall.workflow.feedback.rule": "aturan {code}",
  "chat.toolCall.workflow.getRun.age": "{age} yang lalu",
  "chat.toolCall.workflow.getRun.fetched": "Status alur kerja",
  "chat.toolCall.workflow.getRun.fetching":
    "Sedang memeriksa status alur kerja",
  "chat.toolCall.workflow.getRun.health.cachedSteps":
    "{count} langkah dari cache",
  "chat.toolCall.workflow.getRun.health.cachedStepsOne":
    "{count} langkah dari cache",
  "chat.toolCall.workflow.getRun.health.concurrency":
    "konkurensi {effective}/{cap}",
  "chat.toolCall.workflow.getRun.health.concurrencySince":
    "sejak {age} yang lalu",
  "chat.toolCall.workflow.getRun.health.failures":
    "{count} kegagalan berturut-turut",
  "chat.toolCall.workflow.getRun.health.failuresOne":
    "{count} kegagalan berturut-turut",
  "chat.toolCall.workflow.getRun.health.lastProgress":
    "kemajuan terakhir {age} yang lalu",
  "chat.toolCall.workflow.getRun.health.leftover":
    "{count} langkah di bawah ini masih ditandai sedang berjalan, tetapi prosesnya telah berakhir. Langkah-langkah tersebut sudah tidak berjalan.",
  "chat.toolCall.workflow.getRun.health.leftoverOne":
    "Langkah di bawah ini masih ditandai sedang berjalan, tetapi prosesnya telah berakhir. Langkah tersebut sudah tidak berjalan.",
  "chat.toolCall.workflow.getRun.health.notStalled": "tidak macet",
  "chat.toolCall.workflow.getRun.health.stalled": "macet sejak {age} yang lalu",
  "chat.toolCall.workflow.getRun.health.stalledNoClock": "macet",
  "chat.toolCall.workflow.getRun.interruptedHint":
    "Sesi ini tidak dapat memastikan apakah eksekusi ini masih berlangsung. Eksekusi mungkin terputus.",
  "chat.toolCall.workflow.getRun.logEmpty": "Belum ada log",
  "chat.toolCall.workflow.getRun.nodesLine":
    "{observed} simpul · {done} selesai · {running} sedang berjalan · {failed} gagal",
  "chat.toolCall.workflow.getRun.phase.rounds": "{count} putaran",
  "chat.toolCall.workflow.getRun.phase.roundsOne": "{count} putaran",
  "chat.toolCall.workflow.getRun.phase.running":
    "{count} langkah sedang berjalan",
  "chat.toolCall.workflow.getRun.phase.settled":
    "{count} langkah telah berakhir",
  "chat.toolCall.workflow.getRun.phase.soFar": "{duration} sejauh ini",
  "chat.toolCall.workflow.getRun.phase.state.ahead": "belum dimulai",
  "chat.toolCall.workflow.getRun.phase.state.current": "sedang berlangsung",
  "chat.toolCall.workflow.getRun.phase.state.done": "selesai",
  "chat.toolCall.workflow.getRun.phase.state.unfinished": "belum selesai",
  "chat.toolCall.workflow.getRun.phase.unfinished":
    "{count} langkah belum selesai",
  "chat.toolCall.workflow.getRun.questionsUnknown":
    "Sesi ini tidak dapat melihat pertanyaan yang belum terjawab dalam eksekusi ini. Jika eksekusi dilanjutkan, subagen akan mengajukan kembali pertanyaan yang masih perlu dijawab.",
  "chat.toolCall.workflow.getRun.runningNodes":
    "{count} simpul sedang berjalan",
  "chat.toolCall.workflow.getRun.section.actors": "Subagen",
  "chat.toolCall.workflow.getRun.section.error": "Kesalahan",
  "chat.toolCall.workflow.getRun.section.logTail": "Log",
  "chat.toolCall.workflow.getRun.section.result": "Hasil",
  "chat.toolCall.workflow.getRun.subagent.inFlightAtStop":
    "masih berjalan saat eksekusi dihentikan",
  "chat.toolCall.workflow.getRun.subagent.lastTool": "alat terakhir: {name}",
  "chat.toolCall.workflow.getRun.subagent.onStep": "{age} pada langkah ini",
  "chat.toolCall.workflow.getRun.subagent.parkedOn":
    "menunggu jawaban untuk pertanyaan {qid}",
  "chat.toolCall.workflow.getRun.subagent.phase": "tahap {name}",
  "chat.toolCall.workflow.getRun.subagent.retryIn":
    "mencoba lagi dalam {duration}",
  "chat.toolCall.workflow.getRun.subagent.state.done": "selesai",
  "chat.toolCall.workflow.getRun.subagent.state.executing":
    "sedang menjalankan tugas",
  "chat.toolCall.workflow.getRun.subagent.state.failed": "gagal",
  "chat.toolCall.workflow.getRun.subagent.state.idle": "siaga",
  "chat.toolCall.workflow.getRun.subagent.state.parked": "dijeda",
  "chat.toolCall.workflow.getRun.subagent.state.unfinished": "belum selesai",
  "chat.toolCall.workflow.getRun.subagent.state.waiting": "menunggu",
  "chat.toolCall.workflow.getRun.subagent.steps": "{count} langkah",
  "chat.toolCall.workflow.getRun.subagent.stepsFailed": "{count} langkah gagal",
  "chat.toolCall.workflow.getRun.subagent.stepsOne": "{count} langkah",
  "chat.toolCall.workflow.getRun.subagent.task": "tugas: {task}",
  "chat.toolCall.workflow.getRun.subagent.toolCalls": "{count} panggilan alat",
  "chat.toolCall.workflow.getRun.subagent.toolCallsOne":
    "{count} panggilan alat",
  "chat.toolCall.workflow.getRun.subagent.turn": "giliran ke-{count}",
  "chat.toolCall.workflow.getRun.subagent.waitedFor": "selama {age}",
  "chat.toolCall.workflow.getRun.subagent.waitingBackoff":
    "dalam jeda sebelum mencoba lagi",
  "chat.toolCall.workflow.getRun.subagent.waitingSlot":
    "menunggu slot tersedia",
  "chat.toolCall.workflow.getRun.truncated":
    "Beberapa baris tidak ditampilkan pada kartu ini.",
  "chat.toolCall.workflow.graph.card.reads": "{count} kali baca",
  "chat.toolCall.workflow.graph.card.tasks": "{count} tugas",
  "chat.toolCall.workflow.graph.lane.anonymous": "Subagen anonim",
  "chat.toolCall.workflow.graph.lane.anonymousIndexed":
    "Subagen anonim {index}",
  "chat.toolCall.workflow.graph.lane.script": "Skrip",
  "chat.toolCall.workflow.graph.lane.unresolved": "Belum teridentifikasi",
  "chat.toolCall.workflow.graph.phase.unphased": "Belum dikelompokkan",
  "chat.toolCall.workflow.graph.phase.workflow": "Alur kerja",
  "chat.toolCall.workflow.graph.status.done": "selesai",
  "chat.toolCall.workflow.graph.status.failed": "gagal",
  "chat.toolCall.workflow.graph.status.pending": "menunggu",
  "chat.toolCall.workflow.graph.status.running": "sedang berjalan",
  "chat.toolCall.workflow.graph.truncated":
    "Graf terlalu besar — sebagian peserta tidak ditampilkan.",
  "chat.toolCall.workflow.hole.awaitingConfirmation":
    "Isian menunggu konfirmasi",
  "chat.toolCall.workflow.hole.draft": "Draf isian",
  "chat.toolCall.workflow.hole.draftPath": "Draf",
  "chat.toolCall.workflow.hole.filled": "Bagian kosong telah diisi",
  "chat.toolCall.workflow.hole.head.title":
    "Bagian kosong “{name}” · diisi oleh agen · {time}",
  "chat.toolCall.workflow.hole.head.title.untimed":
    "Bagian kosong “{name}” · diisi oleh agen",
  "chat.toolCall.workflow.hole.open": "Buka isian “{name}”",
  "chat.toolCall.workflow.hole.phasesAdded": "{count} tahap",
  "chat.toolCall.workflow.hole.ran": "Isian bagian kosong",
  "chat.toolCall.workflow.hole.revising": "Sedang merevisi isian",
  "chat.toolCall.workflow.hole.stands.after":
    "Bagian kosong berada setelah “{before}”;",
  "chat.toolCall.workflow.hole.stands.before":
    "Bagian kosong berada sebelum “{after}”;",
  "chat.toolCall.workflow.hole.stands.between":
    "Bagian kosong berada setelah “{before}” dan sebelum “{after}”;",
  "chat.toolCall.workflow.hole.waited": "Menunggu · {time}",
  "chat.toolCall.workflow.hole.waiting": "menunggu",
  "chat.toolCall.workflow.hole.writing": "Sedang mengisi bagian kosong",
  "chat.toolCall.workflow.list.count": "{count} alur kerja",
  "chat.toolCall.workflow.list.countOne": "{count} alur kerja",
  "chat.toolCall.workflow.list.empty":
    "Tidak ada alur kerja tersimpan di proyek ini",
  "chat.toolCall.workflow.list.invalid": "{count} file tidak dapat dibaca",
  "chat.toolCall.workflow.list.invalidOne": "{count} file tidak dapat dibaca",
  "chat.toolCall.workflow.list.listed": "Alur kerja tersimpan",
  "chat.toolCall.workflow.list.listing":
    "Sedang menampilkan daftar alur kerja tersimpan",
  "chat.toolCall.workflow.listRuns.count": "{count} eksekusi",
  "chat.toolCall.workflow.listRuns.countOne": "{count} eksekusi",
  "chat.toolCall.workflow.listRuns.empty": "Belum ada eksekusi alur kerja",
  "chat.toolCall.workflow.listRuns.interrupted": "mungkin terputus",
  "chat.toolCall.workflow.listRuns.listed": "Eksekusi alur kerja",
  "chat.toolCall.workflow.listRuns.listing":
    "Sedang menampilkan daftar eksekusi alur kerja",
  "chat.toolCall.workflow.listRuns.ownSession": "sesi ini",
  "chat.toolCall.workflow.listRuns.truncated":
    "Hanya eksekusi terbaru yang ditampilkan",
  "chat.toolCall.workflow.models.count": "{count} model",
  "chat.toolCall.workflow.models.countOne": "{count} model",
  "chat.toolCall.workflow.models.current": "saat ini",
  "chat.toolCall.workflow.models.empty":
    "Belum ada model yang dikonfigurasi di host ini",
  "chat.toolCall.workflow.models.levels":
    "Tingkat penalaran: {levels} (default {default})",
  "chat.toolCall.workflow.models.levelsNoDefault":
    "Tingkat penalaran: {levels}",
  "chat.toolCall.workflow.models.listed": "Model yang tersedia",
  "chat.toolCall.workflow.models.listing": "Sedang menampilkan daftar model",
  "chat.toolCall.workflow.models.noLevels": "Tidak ada tingkat penalaran",
  "chat.toolCall.workflow.models.provider": "Penyedia",
  "chat.toolCall.workflow.models.truncated": "Tidak semua model ditampilkan",
  "chat.toolCall.workflow.noScript": "Skrip alur kerja tidak disertakan.",
  "chat.toolCall.workflow.notRun": "tidak dijalankan",
  "chat.toolCall.workflow.openRunDetails": "Buka detail eksekusi",
  "chat.toolCall.workflow.ran": "Alur kerja",
  "chat.toolCall.workflow.resolveQuestion.answer": "Jawaban",
  "chat.toolCall.workflow.resolveQuestion.answered": "Pertanyaan telah dijawab",
  "chat.toolCall.workflow.resolveQuestion.answering":
    "Sedang menjawab pertanyaan",
  "chat.toolCall.workflow.resolveQuestion.fallbackName": "Jawaban",
  "chat.toolCall.workflow.resolveQuestion.outcome": "Hasil",
  "chat.toolCall.workflow.resolveQuestion.questionId": "ID pertanyaan",
  "chat.toolCall.workflow.resumeRun.hint":
    "Eksekusi berlanjut dengan ID yang sama. Langkah yang sudah selesai diputar ulang dari jurnal, dan langkah yang belum selesai ditugaskan kembali. Anda akan menerima notifikasi berisi keluaran akhir saat eksekusi selesai.",
  "chat.toolCall.workflow.resumeRun.inBackground": "Berjalan di latar belakang",
  "chat.toolCall.workflow.resumeRun.label": "Eksekusi alur kerja dilanjutkan",
  "chat.toolCall.workflow.resumeRun.resuming":
    "Sedang melanjutkan eksekusi alur kerja",
  "chat.toolCall.workflow.revising": "Sedang merevisi alur kerja",
  "chat.toolCall.workflow.run.actor.notStarted.body":
    "Subagen ini belum menerima pertanyaan apa pun. Transkrip akan muncul di sini begitu langkah pertama ditugaskan kepadanya.",
  "chat.toolCall.workflow.run.actor.notStarted.title": "Belum dimulai",
  "chat.toolCall.workflow.run.amends": "Merevisi eksekusi",
  "chat.toolCall.workflow.run.artifacts.addToCanvas": "Tambahkan ke kanvas",
  "chat.toolCall.workflow.run.artifacts.canvasPinEvicted":
    'Kanvas mencapai batas artefak tersemat; "{title}" yang disematkan paling awal telah dihapus.',
  "chat.toolCall.workflow.run.artifacts.collapse": "Sembunyikan artefak",
  "chat.toolCall.workflow.run.artifacts.copied": "Disalin",
  "chat.toolCall.workflow.run.artifacts.copy": "Salin",
  "chat.toolCall.workflow.run.artifacts.expand": "Tampilkan artefak",
  "chat.toolCall.workflow.run.artifacts.kind.board": "Papan",
  "chat.toolCall.workflow.run.artifacts.kind.chart": "Grafik",
  "chat.toolCall.workflow.run.artifacts.kind.file": "File",
  "chat.toolCall.workflow.run.artifacts.kind.markdown": "Dokumen",
  "chat.toolCall.workflow.run.artifacts.kind.metrics": "Metrik",
  "chat.toolCall.workflow.run.artifacts.kind.table": "Tabel",
  "chat.toolCall.workflow.run.artifacts.loadError": "Gagal memuat artefak ini.",
  "chat.toolCall.workflow.run.artifacts.loading": "Memuat artefak…",
  "chat.toolCall.workflow.run.artifacts.localOnly":
    "Pratinjau hanya tersedia di workspace lokal.",
  "chat.toolCall.workflow.run.artifacts.missing":
    "Artefak ini tidak lagi tersedia.",
  "chat.toolCall.workflow.run.artifacts.nextVersion": "Versi berikutnya",
  "chat.toolCall.workflow.run.artifacts.open": "Buka artefak",
  "chat.toolCall.workflow.run.artifacts.openAsFile": "Buka sebagai file",
  "chat.toolCall.workflow.run.artifacts.openAsFileFailed":
    "Gagal membuka artefak ini sebagai file",
  "chat.toolCall.workflow.run.artifacts.openInBrowser": "Buka di browser",
  "chat.toolCall.workflow.run.artifacts.openInBrowserNote":
    "Yang dibuka adalah salinan di workspace Anda, bukan data yang tersimpan khusus untuk versi ini.",
  "chat.toolCall.workflow.run.artifacts.preset.empty": "Belum ada data",
  "chat.toolCall.workflow.run.artifacts.preset.items": "{count} item",
  "chat.toolCall.workflow.run.artifacts.preset.otherColumn": "Lainnya",
  "chat.toolCall.workflow.run.artifacts.presetInvalid":
    "Dasbor tidak bisa ditampilkan dengan definisi ini.",
  "chat.toolCall.workflow.run.artifacts.previousVersion": "Versi sebelumnya",
  "chat.toolCall.workflow.run.artifacts.removeFromCanvas": "Hapus dari kanvas",
  "chat.toolCall.workflow.run.artifacts.reveal": "Tampilkan di workspace",
  "chat.toolCall.workflow.run.artifacts.title": "Artefak",
  "chat.toolCall.workflow.run.artifacts.unavailable":
    "Detail artefak tidak tersedia untuk percakapan ini.",
  "chat.toolCall.workflow.run.artifacts.unsupported":
    "Pratinjau tidak tersedia untuk jenis file ini. File tetap tersedia di workspace.",
  "chat.toolCall.workflow.run.artifacts.version": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionOf": "v{version} dari {total}",
  "chat.toolCall.workflow.run.artifacts.versionTail": "v{version}",
  "chat.toolCall.workflow.run.cancel": "Hentikan eksekusi",
  "chat.toolCall.workflow.run.cancelDisabled":
    "Hanya alur kerja yang sedang berjalan yang dapat dihentikan.",
  "chat.toolCall.workflow.run.cancelling": "Sedang menghentikan…",
  "chat.toolCall.workflow.run.concurrency.cooldown": "masa jeda hingga {time}",
  "chat.toolCall.workflow.run.concurrency.label": "Konkurensi maksimum {cap}",
  "chat.toolCall.workflow.run.configure": "Atur",
  "chat.toolCall.workflow.run.event.actorCreated": "Subagen dibuat",
  "chat.toolCall.workflow.run.event.concurrencyChanged":
    "Konkurensi {previous} → {next}",
  "chat.toolCall.workflow.run.event.escalationRaised":
    "Pertanyaan dikirim ke agen utama",
  "chat.toolCall.workflow.run.event.escalationResolved": "Dijawab",
  "chat.toolCall.workflow.run.event.importCacheClosed":
    "Cache ditutup karena ada penulisan ke workspace",
  "chat.toolCall.workflow.run.event.log": "Log",
  "chat.toolCall.workflow.run.event.nodeDispatched": "Ditugaskan",
  "chat.toolCall.workflow.run.event.nodeExecuting": "Permintaan dikirim",
  "chat.toolCall.workflow.run.event.nodeNudged": "Pengingat dikirim",
  "chat.toolCall.workflow.run.event.nodeQueued": "Masuk antrean",
  "chat.toolCall.workflow.run.event.nodeRepairing":
    "Memperbaiki (percobaan ke-{attempt})",
  "chat.toolCall.workflow.run.event.nodeSettled": "Berakhir · {outcome}",
  "chat.toolCall.workflow.run.event.nodeSettledCached":
    "Berakhir · {outcome} (dari cache)",
  "chat.toolCall.workflow.run.event.nodeWaitingBackoff":
    "Menunggu penyedia ({reason}) · coba lagi dalam {seconds} detik",
  "chat.toolCall.workflow.run.event.nodeWaitingSlot": "Menunggu slot",
  "chat.toolCall.workflow.run.event.phaseEntered": "Memasuki tahap",
  "chat.toolCall.workflow.run.event.report": "Dilaporkan",
  "chat.toolCall.workflow.run.event.runCapsChanged":
    "Batas konkurensi {previous} → {next}",
  "chat.toolCall.workflow.run.event.runSettled": "Eksekusi berakhir · {status}",
  "chat.toolCall.workflow.run.event.runStarted": "Eksekusi dimulai",
  "chat.toolCall.workflow.run.event.unknown": "{type}",
  "chat.toolCall.workflow.run.event.usageUpdated": "Penggunaan diperbarui",
  "chat.toolCall.workflow.run.graph.unavailable":
    "Graf alur kerja tidak ditemukan dalam riwayat percakapan yang terlihat di sini.",
  "chat.toolCall.workflow.run.hole.filledAt": "Telah diisi · {time}",
  "chat.toolCall.workflow.run.hole.waitingFor": "Menunggu agen mengisinya",
  "chat.toolCall.workflow.run.outcome.cancelled": "dibatalkan",
  "chat.toolCall.workflow.run.outcome.failed": "gagal",
  "chat.toolCall.workflow.run.outcome.ok": "berhasil",
  "chat.toolCall.workflow.run.phase.collapse": "Sembunyikan tahap {name}",
  "chat.toolCall.workflow.run.phase.expand": "Tampilkan tahap {name}",
  "chat.toolCall.workflow.run.questions.title": "Menunggu jawaban",
  "chat.toolCall.workflow.run.rejection.cancel.cancel_not_supported":
    "Eksekusi ini tidak dapat dihentikan dari sini.",
  "chat.toolCall.workflow.run.rejection.cancel.generic":
    "Eksekusi tidak dapat dihentikan ({code}).",
  "chat.toolCall.workflow.run.rejection.cancel.not_found":
    "Eksekusi ini tidak sedang berjalan pada agen ini, jadi tidak ada yang dihentikan.",
  "chat.toolCall.workflow.run.rejection.cancel.not_running":
    "Eksekusi ini sudah berakhir, jadi tidak ada yang dihentikan.",
  "chat.toolCall.workflow.run.rejection.cancel.unsupported":
    "Agen ini tidak dapat menghentikan eksekusi alur kerja.",
  "chat.toolCall.workflow.run.rejection.resume.already_running":
    "Eksekusi ini sudah berjalan.",
  "chat.toolCall.workflow.run.rejection.resume.compile_failed":
    "Skrip yang tersimpan tidak lagi dapat dikompilasi dengan versi fasad alur kerja ini. Minta agen merevisi alur kerja alih-alih melanjutkan eksekusinya.",
  "chat.toolCall.workflow.run.rejection.resume.generic":
    "Eksekusi tidak dapat dilanjutkan ({code}).",
  "chat.toolCall.workflow.run.rejection.resume.not_found":
    "Eksekusi ini tidak tercatat dalam jurnal sesi ini.",
  "chat.toolCall.workflow.run.rejection.resume.not_resumable":
    "Hanya eksekusi yang telah dihentikan yang dapat dilanjutkan.",
  "chat.toolCall.workflow.run.rejection.resume.script_mismatch":
    "Skrip yang tersimpan tidak lagi cocok dengan hash yang tercatat.",
  "chat.toolCall.workflow.run.rejection.resume.script_missing":
    "Eksekusi ini tidak memiliki skrip tersimpan untuk dijalankan ulang.",
  "chat.toolCall.workflow.run.rejection.resume.superseded":
    "Eksekusi yang telah direvisi menggantikan eksekusi ini. Buka eksekusi penggantinya.",
  "chat.toolCall.workflow.run.rejection.resume.unsupported":
    "Agen ini tidak dapat melanjutkan eksekusi alur kerja.",
  "chat.toolCall.workflow.run.result.completedHint":
    "Eksekusi ini selesai. Hasilnya sudah dikirim ke percakapan sebagai pesan hasil dari proses latar belakang.",
  "chat.toolCall.workflow.run.result.erroredTitle":
    "Eksekusi mengalami kesalahan",
  "chat.toolCall.workflow.run.result.noError":
    "Tidak ada detail kesalahan yang tercatat.",
  "chat.toolCall.workflow.run.result.stoppedTitle": "Eksekusi dihentikan",
  "chat.toolCall.workflow.run.result.title": "Hasil",
  "chat.toolCall.workflow.run.resumable": "dapat dilanjutkan",
  "chat.toolCall.workflow.run.resume": "Lanjutkan eksekusi",
  "chat.toolCall.workflow.run.resumeHint":
    "Lanjutkan dari titik berhenti. Langkah yang sudah selesai digunakan kembali, dan langkah yang terputus dijalankan ulang.",
  "chat.toolCall.workflow.run.settings.apply": "Terapkan",
  "chat.toolCall.workflow.run.settings.applying": "Menerapkan…",
  "chat.toolCall.workflow.run.settings.consequence.concurrencyLive":
    "Pengaturan langsung berlaku untuk eksekusi ini tanpa memulai eksekusi baru.",
  "chat.toolCall.workflow.run.settings.consequence.errored":
    "Alur kerja akan dicoba lagi dalam eksekusi baru dengan pengaturan ini. Langkah yang sudah selesai akan dipertahankan.",
  "chat.toolCall.workflow.run.settings.consequence.pending":
    "Eksekusi baru akan dimulai dengan pengaturan ini. Belum ada langkah yang dimulai pada eksekusi saat ini.",
  "chat.toolCall.workflow.run.settings.consequence.running":
    "Eksekusi ini akan dihentikan dan eksekusi baru akan dimulai dengan pengaturan ini. Langkah yang sudah selesai akan dipertahankan.",
  "chat.toolCall.workflow.run.settings.consequence.stopped":
    "Alur kerja akan dilanjutkan dalam eksekusi baru dengan pengaturan ini. Langkah yang sudah selesai akan dipertahankan.",
  "chat.toolCall.workflow.run.settings.limit": "Konkurensi maksimum",
  "chat.toolCall.workflow.run.settings.limit.atDefault": "= default",
  "chat.toolCall.workflow.run.settings.limit.decrease":
    "Turunkan batas konkurensi",
  "chat.toolCall.workflow.run.settings.limit.default": "default {n}",
  "chat.toolCall.workflow.run.settings.limit.increase":
    "Naikkan batas konkurensi",
  "chat.toolCall.workflow.run.settings.model": "Model subagen",
  "chat.toolCall.workflow.run.settings.model.noCatalog":
    "Agen ini tidak memiliki katalog model. Subagen tetap menggunakan model sesi.",
  "chat.toolCall.workflow.run.settings.model.session": "model sesi",
  "chat.toolCall.workflow.run.settings.model.sessionFallback": "Model sesi",
  "chat.toolCall.workflow.run.settings.model.unavailable": "tidak tersedia",
  "chat.toolCall.workflow.run.settings.rejection.compile_failed":
    "Skrip yang tersimpan tidak lagi bisa dikompilasi dengan versi antarmuka alur kerja ini. Minta agen menyesuaikan alur kerja.",
  "chat.toolCall.workflow.run.settings.rejection.generic":
    "Gagal mengubah pengaturan ({code}).",
  "chat.toolCall.workflow.run.settings.rejection.missing_boundaries":
    "Catatan eksekusi ini terlalu lama sehingga pekerjaan yang sudah selesai tidak bisa dibawa ke eksekusi baru.",
  "chat.toolCall.workflow.run.settings.rejection.model_unavailable":
    "Model itu saat ini tidak tersedia untuk agen ini.",
  "chat.toolCall.workflow.run.settings.rejection.not_configurable":
    "Pengaturan eksekusi ini tidak bisa diubah lagi.",
  "chat.toolCall.workflow.run.settings.rejection.not_found":
    "Eksekusi ini tidak tercatat dalam riwayat percakapan ini.",
  "chat.toolCall.workflow.run.settings.rejection.script_missing":
    "Eksekusi ini tidak memiliki skrip tersimpan sehingga pengaturannya tidak bisa diubah di sini.",
  "chat.toolCall.workflow.run.settings.rejection.start_failed":
    "Gagal memulai eksekusi baru ({message}).",
  "chat.toolCall.workflow.run.settings.rejection.unchanged":
    "Eksekusi ini sudah menggunakan pengaturan tersebut.",
  "chat.toolCall.workflow.run.settings.rejection.unsupported":
    "Agen ini tidak bisa mengubah pengaturan alur kerja dari sini.",
  "chat.toolCall.workflow.run.settings.title": "Atur alur kerja",
  "chat.toolCall.workflow.run.status.completed": "Selesai",
  "chat.toolCall.workflow.run.status.errored": "Terjadi kesalahan",
  "chat.toolCall.workflow.run.status.pending": "Menunggu dimulai",
  "chat.toolCall.workflow.run.status.running": "Sedang berjalan",
  "chat.toolCall.workflow.run.status.stopped": "Dihentikan",
  "chat.toolCall.workflow.run.stopHint":
    "Anda dapat melanjutkannya nanti. Langkah yang sudah selesai tetap tersimpan.",
  "chat.toolCall.workflow.run.stopReason.interrupted": "proses telah berakhir",
  "chat.toolCall.workflow.run.stopReason.model": "oleh agen",
  "chat.toolCall.workflow.run.stopReason.provider": "kesalahan model",
  "chat.toolCall.workflow.run.stopReason.superseded": "telah digantikan",
  "chat.toolCall.workflow.run.stopReason.user": "oleh Anda",
  "chat.toolCall.workflow.run.subagentModel.label": "Subagen {model}",
  "chat.toolCall.workflow.run.supersededBy": "Digantikan oleh eksekusi",
  "chat.toolCall.workflow.run.throttle.reason.offpeak":
    "antrean di luar jam sibuk",
  "chat.toolCall.workflow.run.throttle.reason.overloaded": "kelebihan beban",
  "chat.toolCall.workflow.run.throttle.reason.rateLimited":
    "laju permintaan dibatasi",
  "chat.toolCall.workflow.run.throttle.reason.transient": "kesalahan sementara",
  "chat.toolCall.workflow.run.truncated":
    "Detail ditampilkan untuk {shown} dari {total} langkah",
  "chat.toolCall.workflow.run.untracked.body":
    "Hanya eksekusi terbaru yang statusnya dipantau secara langsung. Eksekusi ini sudah di luar cakupan itu, tetapi catatannya tetap lengkap.",
  "chat.toolCall.workflow.run.untracked.title":
    "Tidak lagi dipantau secara langsung",
  "chat.toolCall.workflow.run.usage.label": "Penggunaan",
  "chat.toolCall.workflow.run.usage.tokens": "{tokens} token",
  "chat.toolCall.workflow.run.usage.value": "{tokens} token · {steps} langkah",
  "chat.toolCall.workflow.running": "Sedang memvalidasi alur kerja",
  "chat.toolCall.workflow.save.overwrite": "timpa",
  "chat.toolCall.workflow.save.saved": "Alur kerja tersimpan",
  "chat.toolCall.workflow.save.saving": "Sedang menyimpan alur kerja",
  "chat.toolCall.workflow.save.scope.global":
    "Global · terlihat dari semua proyek",
  "chat.toolCall.workflow.save.scope.hiddenByProject":
    "Proyek ini sudah memiliki alur kerja dengan nama yang sama, sehingga alur kerja ini akan tersembunyi di sini",
  "chat.toolCall.workflow.save.scope.hidesGlobal":
    "Alur kerja ini akan menyembunyikan alur kerja global dengan nama yang sama",
  "chat.toolCall.workflow.save.scope.label": "Cakupan",
  "chat.toolCall.workflow.save.scope.project": "Proyek",
  "chat.toolCall.workflow.saveRun.action": "Simpan",
  "chat.toolCall.workflow.saveRun.announce.global":
    "Disimpan sebagai alur kerja global",
  "chat.toolCall.workflow.saveRun.announce.project": "Disimpan ke proyek",
  "chat.toolCall.workflow.saveRun.chip": "Tersimpan",
  "chat.toolCall.workflow.saveRun.chip.hint": "Lihat di pusat alur kerja",
  "chat.toolCall.workflow.saveRun.consequence":
    "Alur kerja akan ditulis ke {path}. Setelah itu, Anda bisa menjalankannya lagi berdasarkan nama dari Otomatisasi › Alur kerja.",
  "chat.toolCall.workflow.saveRun.description": "Deskripsi",
  "chat.toolCall.workflow.saveRun.description.helper":
    "Anda bisa menambahkan keterangan kapan alur kerja ini digunakan beserta argumennya nanti di pusat alur kerja.",
  "chat.toolCall.workflow.saveRun.error.compile_failed":
    "Skrip tidak lolos pemeriksaan tipe. Tidak ada file yang ditulis.",
  "chat.toolCall.workflow.saveRun.error.generic": "Gagal menyimpan.",
  "chat.toolCall.workflow.saveRun.error.invalid_name":
    "Hanya boleh memakai huruf, angka, tanda hubung (-), garis bawah (_), dan titik (.)",
  "chat.toolCall.workflow.saveRun.error.run_not_found":
    "Eksekusi ini tidak tercatat di sini sehingga tidak bisa langsung disimpan.",
  "chat.toolCall.workflow.saveRun.error.script_missing":
    "Skrip dari eksekusi ini tidak tersimpan. Gunakan cara yang dijelaskan di atas.",
  "chat.toolCall.workflow.saveRun.error.target_exists":
    "Alur kerja dengan nama ini sudah ada. Konfirmasikan bahwa Anda ingin menimpanya, lalu simpan lagi.",
  "chat.toolCall.workflow.saveRun.error.write_error":
    "Penulisan gagal. Tidak ada yang tersimpan.",
  "chat.toolCall.workflow.saveRun.lead":
    "Biarkan Quin menyempurnakan dan menyimpannya",
  "chat.toolCall.workflow.saveRun.lead.hint":
    "Quin merangkum langkah-langkahnya menjadi alur kerja yang dapat Anda gunakan kembali, lalu meminta konfirmasi Anda.",
  "chat.toolCall.workflow.saveRun.lead.sending": "Diserahkan ke Quin…",
  "chat.toolCall.workflow.saveRun.lead.unsupported":
    "Agen ini tidak dapat menyimpan secara langsung.",
  "chat.toolCall.workflow.saveRun.name": "Nama",
  "chat.toolCall.workflow.saveRun.name.helper":
    "Maksimal 64 karakter. Boleh memakai huruf, angka, tanda hubung (-), garis bawah (_), dan titik (.)",
  "chat.toolCall.workflow.saveRun.name.invalid":
    "Hanya boleh memakai huruf, angka, tanda hubung (-), garis bawah (_), dan titik (.)",
  "chat.toolCall.workflow.saveRun.name.placeholder": "pr-layered-review",
  "chat.toolCall.workflow.saveRun.or": "atau simpan apa adanya",
  "chat.toolCall.workflow.saveRun.overwrite":
    "Proyek ini sudah memiliki alur kerja dengan nama yang sama. Menyimpan akan menimpa alur kerja tersebut. Riwayat eksekusinya tetap tersimpan.",
  "chat.toolCall.workflow.saveRun.runAgain": "Jalankan lagi",
  "chat.toolCall.workflow.saveRun.scope.remoteOnly":
    "Untuk proyek jarak jauh, alur kerja hanya bisa disimpan di proyek itu sendiri.",
  "chat.toolCall.workflow.saveRun.shadowing": "{text}.",
  "chat.toolCall.workflow.saveRun.starting": "Sedang memulai…",
  "chat.toolCall.workflow.saveRun.submit": "Simpan apa adanya",
  "chat.toolCall.workflow.saveRun.submit.overwrite":
    "Timpa dan simpan apa adanya",
  "chat.toolCall.workflow.saveRun.submit.saving": "Menyimpan…",
  "chat.toolCall.workflow.saveRun.title": "Simpan alur kerja",
  "chat.toolCall.workflow.scope.global": "Global",
  "chat.toolCall.workflow.script.args.truncated":
    "Argumen dipersingkat sebelum dicatat di jurnal.",
  "chat.toolCall.workflow.script.kind.step": "Langkah",
  "chat.toolCall.workflow.script.listTruncated":
    "Hanya {count} langkah pertama yang ditampilkan.",
  "chat.toolCall.workflow.script.loadFailed":
    "Gagal memuat langkah-langkah skrip: {error}",
  "chat.toolCall.workflow.script.notStarted.body":
    "Aktivitas membaca, mencari, dan menjalankan perintah akan muncul di sini begitu skrip mengakses proyek.",
  "chat.toolCall.workflow.script.notStarted.title":
    "Skrip belum menjalankan langkah apa pun",
  "chat.toolCall.workflow.script.now": "sekarang",
  "chat.toolCall.workflow.script.result.empty": "Tidak ada yang cocok.",
  "chat.toolCall.workflow.script.result.files": "{count} file",
  "chat.toolCall.workflow.script.result.lines": "{count} baris",
  "chat.toolCall.workflow.script.result.loadFailed":
    "Gagal memuat hasil: {error}",
  "chat.toolCall.workflow.script.result.loading": "Memuat…",
  "chat.toolCall.workflow.script.result.matches": "{count} kecocokan",
  "chat.toolCall.workflow.script.result.more": "… {count} lainnya",
  "chat.toolCall.workflow.script.result.stderr": "stderr",
  "chat.toolCall.workflow.script.result.truncated":
    "Menampilkan {shown} hasil pertama dari {total}. Hasil lengkap tetap tersimpan di jurnal.",
  "chat.toolCall.workflow.script.search.in": "di",
  "chat.toolCall.workflow.script.startedAgo": "dimulai {ago} yang lalu",
  "chat.toolCall.workflow.script.status.exit": "kode keluar {code}",
  "chat.toolCall.workflow.script.status.replayed": "diputar ulang",
  "chat.toolCall.workflow.script.status.replayedHint":
    "Diputar ulang dari jurnal eksekusi sebelumnya. Perintah tidak dijalankan lagi.",
  "chat.toolCall.workflow.script.status.timedOut": "waktu habis",
  "chat.toolCall.workflow.script.summary.phases": "{count} tahap",
  "chat.toolCall.workflow.script.summary.phases.one": "1 tahap",
  "chat.toolCall.workflow.script.summary.steps": "{count} langkah",
  "chat.toolCall.workflow.script.summary.steps.one": "1 langkah",
  "chat.toolCall.workflow.script.title": "Skrip",
  "chat.toolCall.workflow.script.unavailable":
    "Sesi ini tidak bisa menampilkan langkah-langkah skrip. Perbarui CLI untuk melihatnya.",
  "chat.toolCall.workflow.script.verb.read": "Membaca",
  "chat.toolCall.workflow.script.verb.searched": "Mencari",
  "chat.toolCall.workflow.settingsChange.kind": "Pengaturan diubah",
  "chat.toolCall.workflow.settingsChange.limit": "maksimal {n} sekaligus",
  "chat.toolCall.workflow.settingsChange.limitDefault":
    "batas kembali ke nilai default",
  "chat.toolCall.workflow.settingsChange.model": "subagen menggunakan {model}",
  "chat.toolCall.workflow.settingsChange.modelSession":
    "subagen kembali menggunakan model sesi",
  "chat.toolCall.workflow.snippet.logsEmpty": "Tidak ada log",
  "chat.toolCall.workflow.snippet.passed": "LULUS",
  "chat.toolCall.workflow.snippet.ran": "Cuplikan alur kerja",
  "chat.toolCall.workflow.snippet.section.code": "Kode",
  "chat.toolCall.workflow.snippet.section.logs": "Log",
  "chat.toolCall.workflow.snippet.section.response": "Nilai kembalian",
  "chat.toolCall.workflow.snippet.validating":
    "Sedang menjalankan cuplikan alur kerja",
  "chat.toolCall.workflow.subagentModel.tooltip":
    "Subagen menggunakan {model}. Agen utama tetap menggunakan model sesi.",
  "chat.toolCall.workflow.subagentModel.withLevel":
    "{model} · tingkat penalaran {level}",
  "chat.toolCall.workflow.timeline.ledge.earlier":
    "{count} tahap sebelumnya tergulir keluar dari tampilan",
  "chat.toolCall.workflow.timeline.ledge.later":
    "{count} tahap berikutnya tergulir keluar dari tampilan",
  "chat.toolCall.workflow.timeline.openAgent": "Buka transkrip {name}",
  "chat.toolCall.workflow.timeline.openScript":
    "Buka langkah skrip pada tahap {phase}",
  "chat.toolCall.workflow.timeline.roster.done": "{count} selesai",
  "chat.toolCall.workflow.timeline.roster.door.fold":
    "{count} subagen lainnya · ciutkan daftar",
  "chat.toolCall.workflow.timeline.roster.door.list":
    "{count} subagen lainnya · tampilkan di sini",
  "chat.toolCall.workflow.timeline.roster.failed": "{count} gagal",
  "chat.toolCall.workflow.timeline.roster.more": "{count} lainnya",
  "chat.toolCall.workflow.timeline.roster.moreTitle":
    "{count} subagen lainnya · tampilkan semua subagen di panel eksekusi",
  "chat.toolCall.workflow.timeline.roster.pending": "{count} menunggu",
  "chat.toolCall.workflow.timeline.roster.running": "{count} sedang berjalan",
  "chat.toolCall.workflow.timeline.roster.unlisted.many":
    "{count} subagen lainnya tidak tercantum",
  "chat.toolCall.workflow.timeline.roster.unlisted.one":
    "1 subagen lainnya tidak tercantum",
  "chat.toolCall.workflow.timeline.rounds": "dikunjungi {count} kali",
  "chat.toolCall.workflow.timeline.scrollbar": "Posisi gulir linimasa",
  "chat.toolCall.workflow.toFix": "{count} perlu diperbaiki",
  "chat.toolCall.workflow.truncated":
    "Sebagian pesan diagnostik tidak ditampilkan.",
  "chat.toolCall.workflow.writing": "Sedang menulis alur kerja",
  "chat.toolbar.combined.effort": "Intensitas penalaran",
  "chat.toolbar.combined.models": "Model",
  "chat.toolbar.combined.provider": "Penyedia",
  "chat.toolbar.combined.selectModel": "Pilih model",
  "chat.toolbar.computerUse.label": "Computer Use",
  "chat.toolbar.computerUse.tooltip.error":
    "Gagal mengaktifkan Computer Use. Mulai ulang aplikasi Quin dan coba lagi, atau minta Quin memeriksa log",
  "chat.toolbar.computerUse.tooltip.idle":
    "Computer Use sedang tidak aktif dan akan berjalan otomatis saat pertama kali digunakan",
  "chat.toolbar.computerUse.tooltip.permissionRequired":
    "Izin macOS belum diberikan. Klik untuk memberikan izin",
  "chat.toolbar.computerUse.tooltip.ready":
    "Computer Use siap. Cukup jelaskan apa yang Anda ingin Quin lakukan",
  "chat.toolbar.computerUse.tooltip.sessionBusy":
    "Percakapan sedang berlangsung. Computer Use belum dapat diaktifkan atau dinonaktifkan. Coba lagi setelah percakapan selesai.",
  "chat.toolbar.computerUse.tooltip.starting":
    "Mengaktifkan plugin Computer Use…",
  "chat.toolbar.draftConfigWriteFailed":
    "Gagal memperbarui konfigurasi. Coba lagi.",
  "chat.toolbar.mode.description":
    "Ganti mode izin dan eksekusi tugas, misalnya mode default, perencanaan, atau terima suntingan.",
  "chat.toolbar.mode.label": "Ganti mode",
  "chat.toolbar.model.description":
    "Pilih model untuk tugas ini. Pintasan membuka menu model.",
  "chat.toolbar.model.empty": "Tidak ada model yang ditemukan",
  "chat.toolbar.model.label": "Pilih model",
  "chat.toolbar.model.loadFailedRetry": "Gagal memuat model. Coba lagi",
  "chat.toolbar.model.manageModels": "Kelola model",
  "chat.toolbar.model.remoteWaiting": "Menunggu model jarak jauh",
  "chat.toolbar.model.searchPlaceholder": "Cari model...",
  "chat.toolbar.model.targetMissing": "Tidak ada model tujuan",
  "chat.toolbar.modelSwitch.lockedByRunningTask":
    "Ada tugas yang sedang berjalan. Selesaikan tugas tersebut sebelum mengganti penyedia model.",
  "chat.toolbar.modelSwitch.lockedByRunningTask.short": "sibuk",
  "chat.toolbar.modelSwitch.stage.applyingCustomProvider":
    "Sedang menerapkan penyedia model kustom...",
  "chat.toolbar.modelSwitch.stage.fallbackConfigOption":
    "Beralih ke API opsi konfigurasi sebagai cadangan...",
  "chat.toolbar.modelSwitch.stage.persistingWorkspace":
    "Menyimpan model default workspace...",
  "chat.toolbar.modelSwitch.stage.restartingRuntime":
    "Memulai ulang runtime model...",
  "chat.toolbar.modelSwitch.stage.settingModel": "Sedang mengganti model...",
  "chat.toolbar.modelSwitch.stage.syncingSession":
    "Menyinkronkan model sesi...",
  "chat.toolbar.thoughtLevel.description":
    "Atur seberapa dalam agen berpikir sebelum menjawab. Intensitas yang lebih tinggi biasanya menghasilkan jawaban yang lebih konsisten, tetapi membutuhkan waktu lebih lama.",
  "chat.toolbar.thoughtLevel.label": "Intensitas penalaran",
  "chat.toolbar.thoughtLevel.placeholder": "Pilih tingkat penalaran",
  "chat.toolbar.thoughtLevel.tooltip": "Tingkat penalaran",
  "chat.toolbar.thoughtLevel.value.high": "Tinggi",
  "chat.toolbar.thoughtLevel.value.low": "Rendah",
  "chat.toolbar.thoughtLevel.value.max": "Maksimum",
  "chat.toolbar.thoughtLevel.value.medium": "Sedang",
  "chat.toolbar.thoughtLevel.value.minimal": "Minimal",
  "chat.toolbar.thoughtLevel.value.off": "Nonaktif",
  "chat.toolbar.thoughtLevel.value.on": "Aktif",
  "chat.toolbar.thoughtLevel.value.ultra": "Ultra",
  "chat.toolbar.thoughtLevel.value.xhigh": "Sangat tinggi",
  "chat.topicPreparation.failed": "Gagal menyiapkan materi",
  "chat.topicPreparation.preparing": "Menyiapkan materi",
  "chat.topicPreparation.retry": "Coba lagi",
  "chat.topicPreparation.waitingStop": "Menunggu proses saat ini berhenti",
  "chat.turnNavigator.emptyAssistant": "Belum ada teks dari asisten",
  "chat.turnNavigator.jumpToQuery": "Lompat ke pertanyaan ke-{index}",
  "chat.turnNavigator.label": "Peta pertanyaan dalam percakapan",
  "chat.turnNavigator.runningAssistant": "Asisten masih bekerja",
  "chat.turnNavigator.userFallback": "Pertanyaan pengguna",
  "chat.userInput.epilogue.label": "Instruksi mesin alur kerja",
  "chat.webElements.many": "{count} terpilih",
  "chat.webElements.one": "1 elemen web",
  "chat.webElements.remove": "Hapus konteks elemen web",
  "chat.workflowLaunch.scope.global": "Global",
  "chat.workflowLaunch.scope.project": "Proyek",
  "chat.workflowLaunch.settings.defaultLimit": "default",
  "chat.workflowLaunch.settings.defaultLimitValue": "default {n}",
  "chat.workflowLaunch.settings.limit": "Konkurensi maksimum",
  "chat.workflowLaunch.settings.model": "Model subagen",
  "chat.workflowLaunch.settings.sessionModel": "model sesi",
  "chat.workflowLaunch.settingsChangedByYou": "Anda mengubah pengaturan",
  "chat.workflowLaunch.startedByYou": "Anda memulainya dari pusat alur kerja",
  "chat.workspaceHookPending.dismiss": "Abaikan",
  "chat.workspaceHookPending.message":
    "{count} hook workspace menunggu peninjauan dan dinonaktifkan untuk sesi ini",
  "chat.workspaceHookPending.review": "Tinjau",
  "codeBlock.copyCode": "Salin kode",
  "codeBlock.mermaid.ariaLabel": "Diagram Mermaid",
  "codeBlock.mermaid.close": "Tutup pratinjau",
  "codeBlock.mermaid.empty": "Kode sumber Mermaid kosong.",
  "codeBlock.mermaid.error": "Gagal merender diagram Mermaid",
  "codeBlock.mermaid.fit": "Sesuaikan dengan jendela",
  "codeBlock.mermaid.loading": "Merender diagram...",
  "codeBlock.mermaid.openPreview": "Buka pratinjau",
  "codeBlock.mermaid.previewDescription":
    "Pratinjau diagram Mermaid yang dapat diperbesar, diperkecil, dan digeser.",
  "codeBlock.mermaid.reset": "Atur ulang zoom",
  "codeBlock.mermaid.resetZoom": "Atur ulang zoom",
  "codeBlock.mermaid.source": "Kode sumber",
  "codeBlock.mermaid.zoomIn": "Perbesar",
  "codeBlock.mermaid.zoomLevel": "Tingkat zoom",
  "codeBlock.mermaid.zoomOut": "Perkecil",
  "codeBlock.mermaid.zoomToFit": "Sesuaikan zoom dengan jendela",
  "codeBlock.mermaid.zoomToPercent": "Atur zoom ke {percent}%",
  "codeBlock.wrapLines": "Bungkus baris",
  "codeViewer.binary":
    "File ini tampaknya berisi data biner dan belum dapat dipratinjau sebagai kode.",
  "codeViewer.close": "Tutup penampil kode",
  "codeViewer.comment.add": "Tambahkan komentar",
  "codeViewer.comment.addTooltip": "Klik atau seret untuk menambahkan komentar",
  "codeViewer.comment.commentLabel": "Komentar",
  "codeViewer.comment.contextLabel": "Konteks kode",
  "codeViewer.comment.delete": "Hapus komentar",
  "codeViewer.comment.line": "Komentar pada baris {line}",
  "codeViewer.comment.placeholder": "Komentar opsional untuk kode ini...",
  "codeViewer.comment.range":
    "Komentar pada baris {startLine} hingga {endLine}",
  "codeViewer.comment.submit": "Tambahkan ke chat",
  "codeViewer.empty": "File kosong",
  "codeViewer.excel.sheetTabs": "Lembar kerja dalam buku kerja",
  "codeViewer.fileMissing":
    "File tidak ada atau lingkungan ini tidak dapat mengakses jalur tersebut.",
  "codeViewer.fileTooLarge":
    "Ukuran file ini melebihi batas pratinjau 512 KB. Buka di editor lain untuk melihat seluruh isinya.",
  "codeViewer.imageUnavailable": "Pratinjau gambar ini sedang tidak tersedia.",
  "codeViewer.loadingFile": "Memuat file...",
  "codeViewer.loadingImage": "Memuat pratinjau gambar...",
  "codeViewer.loadingMedia": "Memuat pratinjau media...",
  "codeViewer.loadingPdf": "Memuat pratinjau PDF...",
  "codeViewer.loadingPptx": "Memuat pratinjau presentasi...",
  "codeViewer.markdownMode": "Markdown",
  "codeViewer.markdownPreview": "Pratinjau",
  "codeViewer.markdownSource": "Kode sumber",
  "codeViewer.mediaLoadFailed":
    "Gagal memuat media. Coba lagi nanti atau buka media ini di aplikasi lain.",
  "codeViewer.mediaUnavailable": "Pratinjau media ini sedang tidak tersedia.",
  "codeViewer.mediaUnsupported":
    "Lingkungan ini tidak dapat memutar format media ini.",
  "codeViewer.officeTooLarge":
    "File Office ini terlalu besar untuk dipratinjau (maksimum 25 MB).",
  "codeViewer.officeUnavailable": "File Office ini tidak dapat dipratinjau.",
  "codeViewer.openSourcePreview": "Pratinjau kode sumber",
  "codeViewer.partialPreview": "Menampilkan 512 KB pertama",
  "codeViewer.partialPreviewBanner":
    "Ukuran file melebihi batas pratinjau. Buka dengan alat lain.",
  "codeViewer.partialPreviewHint":
    "File ini besar, sehingga hanya 512 KB pertama yang ditampilkan. Pilih Buka untuk melihat seluruh isinya.",
  "codeViewer.pdf.loadError": "Gagal memuat PDF",
  "codeViewer.pdf.loading": "Memuat PDF...",
  "codeViewer.pdf.nextPage": "Halaman berikutnya",
  "codeViewer.pdf.noData": "Tidak ada data PDF",
  "codeViewer.pdf.pageInput": "Nomor halaman",
  "codeViewer.pdf.previousPage": "Halaman sebelumnya",
  "codeViewer.pdf.zoomIn": "Perbesar",
  "codeViewer.pdf.zoomOut": "Perkecil",
  "codeViewer.pdfUnavailable": "Pratinjau PDF ini sedang tidak tersedia.",
  "codeViewer.pptx.addToConversation": "Tambahkan ke percakapan",
  "codeViewer.pptx.aiEdit": "Edit dengan AI",
  "codeViewer.pptx.cancelAiEdit": "Batal",
  "codeViewer.pptx.commentPlaceholder": "Tambahkan komentar untuk elemen ini",
  "codeViewer.pptx.exitElementSelection": "Keluar dari mode pemilihan",
  "codeViewer.pptx.exportPdf": "Ekspor sebagai PDF",
  "codeViewer.pptx.exportPdfFailed": "Gagal mengekspor PDF",
  "codeViewer.pptx.exportPdfSuccess": "PDF disimpan di {path}",
  "codeViewer.pptx.exportingPdf": "Mengekspor PDF...",
  "codeViewer.pptx.fileTooLarge":
    "Ukuran presentasi ini melebihi batas pratinjau 64 MB.",
  "codeViewer.pptx.incomplete":
    "Presentasi ini berubah atau terpotong saat dibaca sehingga tidak dapat dipratinjau. Coba lagi.",
  "codeViewer.pptx.legacyFileTooLarge":
    "Lingkungan jarak jauh ini dapat menampilkan pratinjau presentasi hingga 8 MB.",
  "codeViewer.pptx.loadError": "Gagal memuat presentasi",
  "codeViewer.pptx.loading": "Memuat presentasi...",
  "codeViewer.pptx.nextPage": "Slide berikutnya",
  "codeViewer.pptx.noSlides": "Presentasi ini tidak memiliki slide",
  "codeViewer.pptx.pageInput": "Nomor slide",
  "codeViewer.pptx.previousPage": "Slide sebelumnya",
  "codeViewer.pptx.selectElement": "Pilih elemen",
  "codeViewer.pptx.thumbnail": "Slide {pageNumber}",
  "codeViewer.pptx.thumbnails": "Gambar mini slide",
  "codeViewer.pptx.zoomIn": "Perbesar",
  "codeViewer.pptx.zoomOut": "Perkecil",
  "codeViewer.pptxUnavailable":
    "Pratinjau presentasi ini sedang tidak tersedia.",
  "codeViewer.review.targetLineMissing":
    "Baris tujuan tidak ada. Komentar ditampilkan di bagian atas file.",
  "codeViewer.svgMode": "SVG",
  "codeViewer.svgPreview": "Pratinjau",
  "codeViewer.svgSource": "Kode",
  "codeViewer.title": "Penampil kode",
  "codeViewer.viewCode": "Lihat kode",
  "codeViewer.viewDiff": "Lihat diff",
  "codeViewer.wrapLines": "Bungkus baris",
  "codingPlan.quotaReset.completed": "Telah direset",
  "codingPlan.quotaReset.completedAt": "Direset pada {time}",
  "codingPlan.quotaReset.confirm": "Reset",
  "codingPlan.quotaReset.confirmAria": "Konfirmasi reset kuota 5 jam",
  "codingPlan.quotaReset.confirmAriaWeek": "Konfirmasi reset kuota mingguan",
  "codingPlan.quotaReset.confirmTitle": "Reset kuota 5 jam Anda?",
  "codingPlan.quotaReset.confirmTitleWeek": "Reset kuota minggu ini?",
  "codingPlan.quotaReset.contextReminder.available":
    "Tersedia {count} kesempatan reset",
  "codingPlan.quotaReset.contextReminder.dismiss": "Tutup pengingat",
  "codingPlan.quotaReset.contextReminder.expiresIn":
    "Kesempatan reset berakhir dalam",
  "codingPlan.quotaReset.countdown.daysHours": "{days} hari {hours} jam",
  "codingPlan.quotaReset.countdown.daysOnly": "{days} hari",
  "codingPlan.quotaReset.countdown.hoursMinutes": "{hours} jam {minutes} menit",
  "codingPlan.quotaReset.countdown.hoursOnly": "{hours} jam",
  "codingPlan.quotaReset.countdown.minutesSeconds":
    "{minutes} menit {seconds} detik",
  "codingPlan.quotaReset.dialog.back": "Kembali",
  "codingPlan.quotaReset.dialog.confirmHint":
    "Tindakan ini menggunakan 1 kesempatan reset (berakhir pada {date}) dan tidak dapat dibatalkan.",
  "codingPlan.quotaReset.dialog.expiresIn": "Berakhir dalam {time}",
  "codingPlan.quotaReset.dialog.expiresInSoonest":
    "Paling cepat berakhir dalam {time}",
  "codingPlan.quotaReset.dialog.fiveHour": "Reset kuota 5 jam",
  "codingPlan.quotaReset.dialog.itemCount": "×{count}",
  "codingPlan.quotaReset.dialog.remaining": "Sisa kuota",
  "codingPlan.quotaReset.dialog.resettable": "Kesempatan reset yang tersedia",
  "codingPlan.quotaReset.dialog.title": "Kuota yang dapat direset",
  "codingPlan.quotaReset.dialog.week": "Reset kuota mingguan",
  "codingPlan.quotaReset.done": "Kuota 5 jam telah direset",
  "codingPlan.quotaReset.doneWeek": "Kuota mingguan telah direset",
  "codingPlan.quotaReset.expiresIn": "Berakhir dalam {time}",
  "codingPlan.quotaReset.failed": "Reset gagal. Coba lagi.",
  "codingPlan.quotaReset.openDialog": "Dapatkan {count} kesempatan reset kuota",
  "codingPlan.quotaReset.opportunity": "Tersedia {count} kesempatan reset",
  "codingPlan.quotaReset.processing": "Mereset kuota 5 jam…",
  "codingPlan.quotaReset.processingWeek": "Mereset kuota mingguan…",
  "codingPlan.quotaReset.reset": "Reset",
  "codingPlan.quotaReset.resetAria": "Reset kuota 5 jam",
  "codingPlan.quotaReset.resetAriaWeek": "Reset kuota mingguan",
  "codingPlan.quotaReset.success": "Reset berhasil",
  "collab.presence.hint":
    "Kolaborasi terhubung; suntingan Anda tersinkron real-time dengan anggota lain.",
  "collab.presence.online": "{count} online",
  "collab.presence.onlySelf": "Hanya Anda",
  "collab.presence.reconnecting": "Menghubungkan ulang",
  "collab.presence.tooltip": "Online: {names}",
  "collab.presence.unavailable": "Kolaborasi mati",
  "commandCenter.clearHistory": "Hapus riwayat pencarian",
  "commandCenter.collapseHistory": "Ciutkan riwayat pencarian",
  "commandCenter.empty.recentChanges":
    "Tidak ada perubahan terbaru di tugas saat ini",
  "commandCenter.empty.recentTasks": "Tidak ada tugas terbaru",
  "commandCenter.expandHistory": "Perluas riwayat pencarian",
  "commandCenter.history": "Riwayat pencarian",
  "commandCenter.moreResults": "Tampilkan hasil lainnya",
  "commandCenter.noResults": "Tidak ada hasil terkait",
  "commandCenter.open": "Cari",
  "commandCenter.placeholder": "Cari tindakan, tugas, atau file",
  "commandCenter.scope.all": "Semua",
  "commandCenter.scope.commands": "Tindakan",
  "commandCenter.scope.conversations": "Tugas",
  "commandCenter.scope.files": "File",
  "commandCenter.scopeTabs": "Bagian pusat perintah",
  "commandCenter.section.commands": "Tindakan cepat",
  "commandCenter.section.conversations": "Tugas",
  "commandCenter.section.files": "File",
  "commandCenter.section.recentChanges": "Perubahan terbaru",
  "commandCenter.section.recentTasks": "Tugas terbaru",
  "common.back": "Kembali",
  "common.cancel": "Batal",
  "common.close": "Tutup",
  "common.confirm": "Konfirmasi",
  "common.connecting": "Menghubungkan...",
  "common.delete": "Hapus",
  "common.generating": "Membuat...",
  "common.listSeparator": ", ",
  "common.loading": "Memuat...",
  "common.more": "Lainnya",
  "common.next": "Berikutnya",
  "common.open": "Buka",
  "common.refresh": "Segarkan",
  "common.retry": "Coba lagi",
  "common.save": "Simpan",
  "common.saving": "Menyimpan...",
  "confirmDialog.archivedTaskDeleteDescription":
    "Tugas akan dihapus dari daftar tugas dan Arsip.",
  "confirmDialog.archivedTaskDeleteTitle": "Hapus tugas yang diarsipkan ini?",
  "confirmDialog.projectRemoveDescription":
    "Proyek “{projectName}” akan dihapus dari bilah sisi, tetapi berkas di disk tidak tersentuh.",
  "confirmDialog.projectRemoveTitle": "Hapus proyek ini?",
  "confirmDialog.taskArchiveDescription":
    "Tugas keluar dari daftar tugas saat ini dan tersimpan di Tugas diarsipkan, di Pengaturan, tempat Anda bisa menghapusnya permanen nanti.",
  "confirmDialog.taskArchiveSkipNextTime": "Jangan tanya lagi",
  "confirmDialog.taskArchiveTitle": "Arsipkan “{taskTitle}”?",
  "confirmDialog.taskDeleteDescription":
    "Ini menghapus tugas dari perangkat ini secara permanen. Setelah itu tidak bisa dipulihkan dari Quin Work, jadi lanjutkan dengan hati-hati.",
  "confirmDialog.taskDeleteTitle": "Hapus tugas ini?",
  "conversationShare.artifact.dashboardInvalid":
    "Tidak dapat menampilkan dasbor",
  "conversationShare.artifact.dashboardUnavailable": "Dasbor tidak tersedia",
  "conversationShare.artifact.limitExceeded": "Batas ukuran berbagi terlampaui",
  "conversationShare.artifact.loading": "Memuat…",
  "conversationShare.artifact.notIncluded": "Artefak ini tidak disertakan",
  "conversationShare.artifact.openDownload": "Buka / unduh",
  "conversationShare.artifact.openFile": "Buka file",
  "conversationShare.artifact.previewFailed": "Pratinjau gagal; coba buka file",
  "conversationShare.artifact.resourceUnavailable":
    "Sumber daya tidak tersedia",
  "conversationShare.artifact.sourceUnavailable": "Sumber tidak tersedia",
  "conversationShare.artifact.unsupported": "Tidak didukung oleh berbagi ini",
  "conversationShare.capturedSnapshot": "Snapshot saat dibagikan",
  "conversationShare.copyFailed": "Tidak dapat menyalin tautan berbagi",
  "conversationShare.copyLink": "Salin tautan",
  "conversationShare.copySucceeded": "Tautan berbagi disalin",
  "conversationShare.disclosure.checkbox":
    "Saya sudah memeriksa: tidak ada info sensitif.",
  "conversationShare.disclosure.description": "Tidak ada pemeriksaan otomatis.",
  "conversationShare.disclosure.scope.conversation":
    "Konten percakapan: pesan pengguna, balasan asisten, dan judul tugas",
  "conversationShare.disclosure.scope.note":
    "Sistem tidak memindai atau menyamarkan konten ini secara otomatis. Tinjau setiap item sebelum berbagi.",
  "conversationShare.disclosure.scope.reviewLabel": "Tinjau area berikut",
  "conversationShare.disclosure.scope.sensitive":
    "Kredensial, token, kata sandi, kunci privat, alamat internal, dan informasi pribadi",
  "conversationShare.disclosure.scope.sensitiveLabel": "Periksa dengan cermat",
  "conversationShare.disclosure.scope.title": "Cakupan pemeriksaan",
  "conversationShare.disclosure.scope.trigger": "Apa yang perlu diperiksa",
  "conversationShare.error.activeSubagent":
    "Subtugas yang dipilih masih berjalan. Tunggu hingga selesai sebelum berbagi.",
  "conversationShare.error.activeToolCall":
    "Panggilan alat yang dipilih masih aktif. Tunggu hingga selesai sebelum berbagi.",
  "conversationShare.error.artifactChanged":
    "File pratinjau berubah sebelum dibagikan. Buat ulang file pratinjau lalu coba lagi.",
  "conversationShare.error.artifactExtensionMissing":
    "File pratinjau tidak memiliki ekstensi yang valid. Periksa file lalu coba lagi.",
  "conversationShare.error.artifactManifest":
    "Manifes file pratinjau tidak lengkap. Buat ulang file dan segarkan panel berbagi.",
  "conversationShare.error.artifactNotAllowed":
    "Jenis file pratinjau tidak didukung untuk dibagikan. Batalkan pilihan percakapan tersebut lalu coba lagi.",
  "conversationShare.error.artifactOutsideWorkspace":
    "File pratinjau berada di luar workspace saat ini. Buat ulang atau pindahkan, lalu coba lagi.",
  "conversationShare.error.artifactReadFailed":
    "File pratinjau tidak dapat dibaca. Pastikan file masih ada dan dapat diakses, lalu coba lagi.",
  "conversationShare.error.artifactSizeLimit":
    "Sebuah file melebihi batas ukuran per file. Batalkan pilihan giliran tersebut atau gunakan file yang lebih kecil, lalu coba lagi.",
  "conversationShare.error.artifactTypeNotAllowed":
    "Jenis file pratinjau tidak diizinkan untuk dibagikan. Batalkan pilihan gilirannya lalu coba lagi.",
  "conversationShare.error.authenticationRequired":
    "Masuk ke Quin sebelum berbagi. Jika Anda sudah masuk, masuk kembali lalu coba lagi.",
  "conversationShare.error.connectionUnavailable":
    "Koneksi desktop belum siap. Buka kembali panel berbagi lalu coba lagi.",
  "conversationShare.error.disclosureRequired":
    "Tinjau dan konfirmasi konten yang dibagikan sebelum membuat tautan.",
  "conversationShare.error.featureDisabled":
    "Fitur berbagi sedang tidak tersedia. Coba lagi nanti.",
  "conversationShare.error.inlineToolImage":
    "Giliran yang dipilih berisi gambar alat inline yang tidak didukung. Batalkan pilihan giliran tersebut lalu coba lagi.",
  "conversationShare.error.inputAttachment":
    "Lampiran input pengguna tidak dapat dibagikan. Pastikan lampiran masih ada lalu coba lagi.",
  "conversationShare.error.invalidContract":
    "Quin tidak dapat membaca respons layanan berbagi, sehingga berbagi tidak dapat diselesaikan. Coba lagi nanti. Jika masih gagal, salin ID permintaan dari Detail kesalahan dan hubungi dukungan.",
  "conversationShare.error.invalidContractHttp":
    "Layanan berbagi mengembalikan HTTP {status}. Coba lagi, dan berikan detail kesalahan jika masalah berlanjut.",
  "conversationShare.error.invalidConversation":
    "Percakapan yang dipilih tidak dapat dipublikasikan. Batalkan pilihan giliran terbaru lalu coba lagi. Jika masih gagal, salin ID permintaan dari detail kesalahan dan laporkan.",
  "conversationShare.error.invalidSelection":
    "Percakapan yang dipilih telah berubah. Buka kembali panel berbagi dan pilih lagi.",
  "conversationShare.error.limitExceeded":
    "Percakapan yang dipilih atau file-nya melebihi batas berbagi. Pilih lebih sedikit percakapan.",
  "conversationShare.error.missingProductTurn":
    "Percakapan yang dipilih tidak lengkap. Buka kembali panel berbagi dan pilih giliran lagi.",
  "conversationShare.error.network":
    "Koneksi berbagi terputus atau habis waktu. Periksa jaringan Anda lalu coba lagi.",
  "conversationShare.error.noShareableContent":
    "Pilihan saat ini tidak memiliki konten yang dapat dibagikan. Pilih giliran lain.",
  "conversationShare.error.payloadLimit":
    "Percakapan atau file yang dipilih melebihi batas berbagi. Kurangi pilihan lalu coba lagi.",
  "conversationShare.error.rateLimited":
    "Terlalu banyak percobaan berbagi. Tunggu sebentar, lalu coba lagi.",
  "conversationShare.error.runningTurn":
    "Giliran yang dipilih masih berjalan. Batalkan pilihannya dan tunggu hingga selesai sebelum berbagi.",
  "conversationShare.error.safetyCheckTimeout":
    "Pemeriksaan keamanan berbagi memakan waktu terlalu lama. Coba lagi nanti.",
  "conversationShare.error.streamingRow":
    "Respons yang dipilih masih di-streaming. Tunggu hingga giliran selesai sebelum berbagi.",
  "conversationShare.error.summary":
    "Berbagi gagal: ditemukan {count} masalah. Lihat panel berbagi untuk detailnya.",
  "conversationShare.error.unsafeUrl":
    "Konten yang dipilih berisi URL file lokal atau inline. Hapus sebelum berbagi.",
  "conversationShare.error.unsupportedTimeline":
    "Giliran yang dipilih berisi cabang atau catatan pemulihan yang tidak didukung. Batalkan pilihan giliran tersebut lalu coba lagi.",
  "conversationShare.error.uploadFailed":
    "Unggahan belum selesai atau status berbagi telah berubah. Coba lagi.",
  "conversationShare.expiry.genericDays": "{count} hari",
  "conversationShare.expiry.label": "Durasi",
  "conversationShare.expiry.oneDay": "1 hari",
  "conversationShare.expiry.oneHour": "1 jam",
  "conversationShare.expiry.sevenDays": "7 hari",
  "conversationShare.expiry.thirtyDays": "30 hari",
  "conversationShare.generatingLink": "Membuat tautan berbagi",
  "conversationShare.import.committing": "Membuat percakapan berbagi",
  "conversationShare.import.dividerLabel": "Diimpor dari berbagi",
  "conversationShare.import.downloading":
    "Mengunduh file berbagi: {completed}/{total}",
  "conversationShare.import.expired":
    "Berbagi sudah kedaluwarsa. Minta pembuatnya untuk membuat yang baru",
  "conversationShare.import.failed":
    "Impor berbagi gagal. Coba lagi nanti; jika masalah berlanjut, hubungi dukungan.",
  "conversationShare.import.failedWithArtifact":
    "Gagal mengunduh file berbagi {artifactDisplayName}. Periksa jaringan Anda dan coba lagi.",
  "conversationShare.import.fallbackDefaultWorkspace":
    "Diimpor dari berbagi: {title}. Tidak ada workspace tujuan yang tersedia, sehingga sesi dibuat di workspace default {workspacePath}.",
  "conversationShare.import.fallbackRemoteWorkspace":
    "Diimpor dari berbagi: {title}. Workspace saat ini berada di perangkat jarak jauh, yang belum didukung untuk impor, sehingga sesi dibuat di workspace lokal {workspacePath}.",
  "conversationShare.import.installing": "Memasang file berbagi",
  "conversationShare.import.integrityFailed":
    "Verifikasi berbagi gagal. Minta pembuatnya untuk membuat tautan baru.",
  "conversationShare.import.integrityFailedWithArtifact":
    "Verifikasi gagal untuk file berbagi {artifactDisplayName}; impor dihentikan. Minta pembuatnya untuk membuat tautan baru.",
  "conversationShare.import.loginRequired":
    "Berbagi ini tidak dapat diimpor secara anonim. Masuk ke Quin dan coba lagi",
  "conversationShare.import.notFound":
    "Berbagi tidak ditemukan atau akses ditolak. Periksa tautan dan akun Anda.",
  "conversationShare.import.retry": "Coba lagi",
  "conversationShare.import.source": "Diimpor dari berbagi: {title}",
  "conversationShare.issue.activeSubagent":
    "Giliran {turnOrdinal} memiliki subtugas yang sedang berjalan. Tunggu hingga selesai atau batalkan pilihannya.",
  "conversationShare.issue.activeToolCall":
    "Giliran {turnOrdinal} memiliki panggilan alat yang belum selesai. Batalkan pilihan giliran ini.",
  "conversationShare.issue.artifactChanged":
    "Giliran {turnOrdinal}: {artifactDisplayName} berubah saat sedang dibaca. Buat ulang file lalu coba lagi.",
  "conversationShare.issue.artifactCountLimit":
    "Percakapan memiliki {actual} artefak, melebihi batas {limit}. Kurangi giliran yang dipilih.",
  "conversationShare.issue.artifactExtensionMissing":
    "Giliran {turnOrdinal}: file pratinjau tidak memiliki ekstensi yang valid. Periksa nama file lalu coba lagi.",
  "conversationShare.issue.artifactManifest":
    "Manifes artefak pratinjau duplikat atau tidak lengkap. Buat ulang file dan segarkan panel berbagi.",
  "conversationShare.issue.artifactOutsideWorkspace":
    "Giliran {turnOrdinal}: file pratinjau berada di luar workspace saat ini. Pindahkan atau buat ulang, lalu coba lagi.",
  "conversationShare.issue.artifactReadFailed":
    "Giliran {turnOrdinal}: {artifactDisplayName} tidak dapat dibaca. Pastikan file masih ada dan dapat diakses.",
  "conversationShare.issue.artifactSizeLimit":
    "{artifactDisplayName} berukuran {actual}, melebihi batas per file {limit}. Batalkan pilihan giliran atau buat ulang file yang lebih kecil.",
  "conversationShare.issue.artifactTotalSizeLimit":
    "Total artefak {actual}, melebihi batas {limit}. Kurangi artefak atau batalkan pilihan giliran terkait.",
  "conversationShare.issue.artifactTypeNotAllowed":
    "Giliran {turnOrdinal}: {artifactDisplayName} ({artifactType}) tidak dapat dibagikan dan akan dilewati. Jenis yang didukung: {allowedFormats}.",
  "conversationShare.issue.clientRequestIdLabel": "ID permintaan klien",
  "conversationShare.issue.codeLabel": "Kode kesalahan",
  "conversationShare.issue.contentUnavailable":
    "Sebagian konten alur kerja dibagikan sebagai ringkasan. Lihat catatan ketersediaan di halaman berbagi.",
  "conversationShare.issue.copyRequestId": "Salin ID permintaan",
  "conversationShare.issue.deselectTurn": "Batalkan pilihan giliran ini",
  "conversationShare.issue.details": "Detail kesalahan",
  "conversationShare.issue.inlineToolImage":
    "Giliran {turnOrdinal} berisi gambar alat inline yang tidak dapat disertakan dalam berbagi publik.",
  "conversationShare.issue.inputAttachment":
    "Giliran {turnOrdinal} berisi lampiran input pengguna, yang tidak didukung di versi ini. Batalkan pilihan giliran ini.",
  "conversationShare.issue.inputAttachmentUnavailable":
    "Giliran {turnOrdinal} berisi lampiran input pengguna yang sudah tidak ada atau tidak dapat dibaca.",
  "conversationShare.issue.invalidConversation":
    "Percakapan yang dipilih tidak lengkap. Batalkan pilihan giliran yang terdampak lalu coba lagi.",
  "conversationShare.issue.invalidSelection":
    "Giliran yang dipilih telah berubah. Kembali ke pemilihan dan pilih lagi.",
  "conversationShare.issue.missingProductTurn":
    "Pilihan tidak memiliki identitas giliran yang lengkap. Pilih ulang percakapan.",
  "conversationShare.issue.more": "{count} masalah lainnya tidak ditampilkan.",
  "conversationShare.issue.noShareableContent":
    "Pilihan saat ini tidak memiliki konten yang dapat dibagikan. Pilih giliran lain.",
  "conversationShare.issue.payloadSizeLimit":
    "Permintaan berbagi berukuran {actual}, melebihi batas {limit}. Kurangi giliran atau artefak yang dipilih.",
  "conversationShare.issue.requestIdLabel": "ID permintaan server",
  "conversationShare.issue.requestIdMissing":
    "Tidak ada ID permintaan server yang diterima.",
  "conversationShare.issue.retryPreflight": "Periksa lagi",
  "conversationShare.issue.rowsLimit":
    "Percakapan memiliki {actual} baris, melebihi batas {limit}. Kurangi giliran yang dipilih.",
  "conversationShare.issue.runningTurn":
    "Giliran {turnOrdinal} masih berjalan. Tunggu hingga selesai atau batalkan pilihannya.",
  "conversationShare.issue.staleConversation":
    "Percakapan berubah saat berbagi sedang dipersiapkan. Kembali ke pemilihan lalu coba lagi.",
  "conversationShare.issue.streamingRow":
    "Giliran {turnOrdinal} masih menghasilkan respons. Tunggu hingga selesai atau batalkan pilihannya.",
  "conversationShare.issue.unknown":
    "Berbagi gagal saat {phase}; penyebabnya tidak dapat ditentukan. Coba lagi, dan sertakan detail galat jika masih terjadi.",
  "conversationShare.issue.unsafeUrl":
    "Giliran {turnOrdinal} berisi alamat file lokal atau inline, yang tidak didukung. Hapus lalu coba lagi.",
  "conversationShare.issue.unsupportedTimeline":
    "Giliran {turnOrdinal} berisi catatan linimasa yang tidak dapat disertakan dalam berbagi publik.",
  "conversationShare.issue.uploadIncomplete":
    "Konfirmasi unggahan untuk {artifactDisplayName} tidak cocok dengan file. Pastikan file tidak berubah, lalu coba lagi.",
  "conversationShare.manage.cancel": "Batal",
  "conversationShare.manage.copied": "Disalin",
  "conversationShare.manage.copyLink": "Salin tautan",
  "conversationShare.manage.createdAt": "Dibuat {time}",
  "conversationShare.manage.emptyDescription":
    "Percakapan yang Anda bagikan akan muncul di sini. Tautan berbagi yang kedaluwarsa tidak ditampilkan.",
  "conversationShare.manage.emptyTitle": "Tidak ada tautan berbagi aktif",
  "conversationShare.manage.expiresAt": "Kedaluwarsa {time}",
  "conversationShare.manage.importImportable": "Impor & lanjutkan",
  "conversationShare.manage.importReadonly": "Hanya lihat",
  "conversationShare.manage.loadFailed":
    "Tidak dapat memuat tautan berbagi Anda.",
  "conversationShare.manage.loadMore": "Muat lebih banyak",
  "conversationShare.manage.loadMoreFailed":
    "Tidak dapat memuat lebih banyak. Coba lagi.",
  "conversationShare.manage.loading": "Memuat…",
  "conversationShare.manage.loadingMore": "Memuat…",
  "conversationShare.manage.login": "Masuk",
  "conversationShare.manage.loginDescription":
    "Masuk dengan akun yang Anda gunakan untuk membuat tautan berbagi.",
  "conversationShare.manage.loginTitle":
    "Masuk untuk mengelola tautan berbagi Anda",
  "conversationShare.manage.more": "Tindakan lainnya",
  "conversationShare.manage.nav": "Berbagi",
  "conversationShare.manage.open": "Buka halaman berbagi",
  "conversationShare.manage.remainingDay": "Tersisa 1 hari",
  "conversationShare.manage.remainingDays": "Tersisa {count} hari",
  "conversationShare.manage.remainingHour": "Tersisa 1 jam",
  "conversationShare.manage.remainingHours": "Tersisa {count} jam",
  "conversationShare.manage.remainingLessThanHour": "Tersisa kurang dari 1 jam",
  "conversationShare.manage.remove": "Hapus",
  "conversationShare.manage.removeDescription":
    "Tautan akan berhenti berfungsi secara permanen dan konten yang dibagikan akan dihapus. Tindakan ini tidak dapat dibatalkan.",
  "conversationShare.manage.removeTitle": "Hapus tautan berbagi ini?",
  "conversationShare.manage.restore": "Lanjutkan berbagi",
  "conversationShare.manage.retry": "Coba lagi",
  "conversationShare.manage.revoke": "Hentikan berbagi",
  "conversationShare.manage.revokeDescription":
    "Tautan langsung berhenti berfungsi. Anda dapat melanjutkannya nanti. Tautan unduhan di halaman yang sudah terbuka akan segera kedaluwarsa; salinan yang telah diimpor tidak terpengaruh.",
  "conversationShare.manage.revokeTitle": "Hentikan berbagi ini?",
  "conversationShare.manage.rowFailed": "Tindakan gagal. Coba lagi.",
  "conversationShare.manage.rowRateLimited":
    "Terlalu banyak permintaan. Coba lagi nanti.",
  "conversationShare.manage.rowRemovedNotice":
    "Sebuah tautan berbagi tidak lagi tersedia dan telah dihapus dari daftar.",
  "conversationShare.manage.statusActive": "Aktif",
  "conversationShare.manage.statusRevoked": "Dihentikan",
  "conversationShare.manage.visibilityLink": "Siapa pun yang memiliki tautan",
  "conversationShare.manage.visibilityPrivate": "Hanya saya",
  "conversationShare.openLink": "Buka halaman berbagi",
  "conversationShare.partial.cancel": "Batal",
  "conversationShare.partial.confirm": "Buat tautan berbagi",
  "conversationShare.partial.empty":
    "Tidak ada percakapan selesai yang dapat dibagikan",
  "conversationShare.partial.panelLabel": "Pilih percakapan untuk dibagikan",
  "conversationShare.partial.preflightBlocked":
    "Sebagian konten tidak dapat dibagikan. Perbaiki masalah di bawah terlebih dahulu.",
  "conversationShare.partial.preflightChecking": "Memeriksa konten berbagi…",
  "conversationShare.partial.preflightDeferred":
    "Beberapa file belum dapat diperiksa. File tersebut akan diverifikasi lagi saat dipublikasikan.",
  "conversationShare.partial.preflightSkipped":
    "{count} berkas tidak akan disertakan dalam berbagi. Akan dilewati jika Anda melanjutkan.",
  "conversationShare.partial.publishing": "Membuat…",
  "conversationShare.partial.selectAll": "Pilih semua",
  "conversationShare.partial.selectionCount": "{selected}/{total}",
  "conversationShare.permission.linkEditor": "Tautan: impor & lanjutkan",
  "conversationShare.permission.linkEditorSummary": "Tautan: impor & lanjutkan",
  "conversationShare.permission.linkViewer": "Tautan: hanya lihat",
  "conversationShare.permission.linkViewerSummary": "Tautan: hanya lihat",
  "conversationShare.permission.private": "Hanya saya",
  "conversationShare.permission.privateSummary": "Hanya saya",
  "conversationShare.permissionLabel": "Akses",
  "conversationShare.phase.checking": "Konfirmasi publikasi",
  "conversationShare.phase.checkingPending": "Menunggu unggahan",
  "conversationShare.phase.collecting": "Siapkan konten",
  "conversationShare.phase.collectingComplete": "Percakapan dan artefak siap",
  "conversationShare.phase.collectingPending": "Menunggu dimulai",
  "conversationShare.phase.failed": "Gagal",
  "conversationShare.phase.uploading": "Unggah artefak",
  "conversationShare.phase.uploadingActive": "Mengunggah {completed} / {total}",
  "conversationShare.phase.uploadingComplete": "Artefak terunggah",
  "conversationShare.phase.uploadingPending": "Menunggu persiapan",
  "conversationShare.popover.title": "Bagikan percakapan",
  "conversationShare.preflight.reviewDeferred":
    "Beberapa file perlu diperiksa · Detail",
  "conversationShare.preflight.reviewIssues": "Tinjau masalah berbagi",
  "conversationShare.preflight.reviewSkipped":
    "Sebagian konten akan tidak lengkap · Detail",
  "conversationShare.progress.checking": "Mengonfirmasi publikasi…",
  "conversationShare.progress.checkingFailed": "Konfirmasi publikasi gagal",
  "conversationShare.progress.collecting":
    "Mengumpulkan percakapan dan artefak…",
  "conversationShare.progress.collectingFailed":
    "Gagal mengumpulkan percakapan dan artefak",
  "conversationShare.progress.uploading": "Mengunggah artefak…",
  "conversationShare.progress.uploadingFailed": "Gagal mengunggah artefak",
  "conversationShare.publicWarning":
    "Periksa percakapan, masukan dan keluaran alat, serta artefak terhadap informasi sensitif.",
  "conversationShare.publish.failedDescription":
    "Tinjau penyebab kegagalan dan detail kesalahan di bawah.",
  "conversationShare.publish.failedFooter":
    "Pilihan Anda tetap tersimpan. Tinjau kesalahan dan coba lagi.",
  "conversationShare.publish.failedTitle": "Publikasi berbagi gagal",
  "conversationShare.publish.footerMeta":
    "Bagikan {selected} giliran percakapan, {access}",
  "conversationShare.publish.retry": "Coba buat lagi",
  "conversationShare.publishFailed":
    "Tidak dapat membuat tautan berbagi. Coba lagi.",
  "conversationShare.publishSucceeded": "Tautan berbagi dibuat",
  "conversationShare.publishSucceededWithSkips":
    "Tautan berbagi dibuat; {count} berkas dilewati",
  "conversationShare.range.adjust": "Sesuaikan",
  "conversationShare.range.all": "Semua giliran selesai · {count}",
  "conversationShare.range.confirm": "Konfirmasi",
  "conversationShare.range.exceeded": "{count} baris melebihi batas",
  "conversationShare.range.label": "Konten yang dibagikan",
  "conversationShare.range.locate": "Temukan percakapan",
  "conversationShare.range.selected": "{count} dipilih",
  "conversationShare.result.dismiss": "Tutup hasil berbagi",
  "conversationShare.result.openInBrowser": "Lihat di browser",
  "conversationShare.result.title": "Berbagi dibuat",
  "conversationShare.shareTitle": "Judul berbagi",
  "conversationShare.trigger": "Bagikan",
  "conversationShare.warning.artifactChangedSkipped":
    "Giliran {turnOrdinal}: {artifactDisplayName} berubah sebelum dibagikan sehingga dilewati.",
  "conversationShare.warning.artifactSkipped":
    "Giliran {turnOrdinal}: {artifactDisplayName} tidak dapat dibaca sehingga dilewati. Jika file ini seharusnya dibagikan, buat ulang file dan bagikan lagi.",
  "conversationShare.warning.artifactTypeSkipped":
    "Giliran {turnOrdinal}: {artifactDisplayName} ({artifactType}) tidak didukung sehingga dilewati. Jenis yang didukung: {allowedFormats}.",
  "conversationShare.warning.inputAttachmentSkipped":
    "Giliran {turnOrdinal}: lampiran input tidak disertakan dalam berbagi; teks giliran tetap dibagikan.",
  "conversationShare.warning.inputAttachmentUnavailable":
    "Giliran {turnOrdinal}: {artifactDisplayName} sudah tidak ada atau tidak dapat dibaca sehingga dilewati.",
  "conversationShare.warning.summary":
    "Berhasil dibagikan. {count} berkas dilewati dan tidak disertakan dalam tautan.",
  "conversationShare.workflowPartial":
    "Sebagian data alur kerja tidak tersedia dalam snapshot ini",
  "conversationShare.workflowSnapshot":
    "Snapshot saat alat dijalankan; tidak diperbarui secara langsung",
  "conversationShare.workflowUnavailable": "Snapshot alur kerja tidak tersedia",
  "cua.confirmation.allowAlways": "Selalu izinkan",
  "cua.confirmation.allowOnce": "Izinkan sekali",
  "cua.confirmation.deny": "Tolak",
  "cua.confirmation.hint":
    "Izinkan sekali hanya berlaku untuk tindakan ini. Selalu izinkan menambahkan aplikasi ke daftar diizinkan di Pengaturan, tempat Anda bisa mencabutnya kapan saja.",
  "cua.confirmation.title": "Quin Work ingin mengendalikan komputer Anda",
  "cua.confirmation.unknownAction":
    "(tindakan ini tidak bisa dijelaskan dalam satu baris)",
  "cuaPermission.grantAlreadySatisfied": "Izin ini sudah diberikan.",
  "cuaPermission.live.cancel": "Nanti saja",
  "cuaPermission.live.confirm": "Beri izin",
  "cuaPermission.live.description":
    "Tugas Computer Use yang sedang berjalan memerlukan izin macOS. Buka panduan pemberian izin?",
  "cuaPermission.live.title": "Computer Use memerlukan izin macOS",
  "cuaPermission.modal.relaunchAppButton": "Mulai ulang Quin",
  "cuaPermission.modal.relaunchAppHint":
    "Masih belum berfungsi setelah Helper dimulai ulang? Mulai ulang Quin untuk memuat ulang seluruh proses Helper.",
  "cuaPermission.modal.restartButton": "Mulai ulang Helper",
  "cuaPermission.modal.restartFailed": "Gagal memulai ulang Helper: {error}",
  "cuaPermission.modal.restarting": "Memulai ulang Helper…",
  "cuaPermission.modal.unavailable":
    "Status izin Helper belum dapat diverifikasi (Helper mungkin masih dalam proses mulai). Periksa lagi sebelum membuka Pengaturan Sistem.",
  "cuaPermission.osFloorDescription":
    "Tingkatkan versi macOS sebelum menggunakan Computer Use. Penyiapan izin tidak dapat diselesaikan pada versi lama.",
  "cuaPermission.osFloorTitle":
    "Computer Use memerlukan macOS {minimum} atau lebih baru (versi saat ini diperkirakan macOS {current})",
  "cuaPermission.perm.accessibility": "Aksesibilitas",
  "cuaPermission.perm.accessibility.purpose":
    "Membaca dan mengendalikan elemen antarmuka serta menyimulasikan input",
  "cuaPermission.perm.screenRecording": "Perekaman layar",
  "cuaPermission.perm.screenRecording.purpose": "Mengambil tangkapan layar",
  "cuaPermission.probeVerifyingHint":
    "Izin sistem sudah diberikan. Kemampuan untuk mengendalikan komputer dan mengambil tangkapan layar sedang diuji.",
  "cuaPermission.ready": "Izin siap",
  "cuaPermission.ready.sessionValidationHint":
    "Saat sesi pertama Anda dimulai, Quin akan memverifikasi alat Computer Use khusus untuk sesi tersebut.",
  "cuaPermission.status.granted": "Diberikan",
  "cuaPermission.status.missing": "Belum diberikan",
  "cuaPermission.status.stale": "Izin perlu diverifikasi ulang",
  "cuaPermission.status.unknown": "Tidak diketahui",
  "cuaPermission.status.verifying": "Diberikan, sedang diverifikasi",
  "cuaPermission.tools.agentUpdateRequired":
    "Versi Agent yang terhubung terlalu lama untuk memeriksa kesiapan alat dengan aman. Perbarui atau mulai ulang Agent, lalu periksa lagi.",
  "cuaPermission.tools.preparing":
    "Izin sistem dan kontrol lokal sudah siap. Menunggu sesi ini memuat alat Computer Use.",
  "cuaPermission.tools.untrustedRuntime":
    "Alat Computer Use ditemukan, tetapi bukan berasal dari plugin Quin yang telah diverifikasi. Periksa instalasi plugin, lalu periksa lagi.",
  "debugInfo.copied": "Disalin",
  "debugInfo.provider": "Penyedia",
  "debugInfo.sessionId": "ID sesi",
  "debugInfo.taskId": "ID tugas",
  "debugInfo.traceId": "ID penelusuran",
  "desktopMenu.help.checkingForUpdates": "Memeriksa pembaruan...",
  "desktopMenu.help.downloadingUpdateProgress":
    "Mengunduh pembaruan... {progress}",
  "desktopMenu.help.downloadingUpdateVersion":
    "Mengunduh pembaruan {version}...",
  "desktopMenu.help.restartToUpdate":
    "Mulai ulang untuk memperbarui ({version})",
  "desktopMenu.help.restartUpdateAction": "Mulai ulang untuk memperbarui",
  "desktopMenu.help.updateAvailableVersion": "Pembaruan {version} tersedia",
  "developerTools.loadError":
    "Gagal membaca data debug. Sedang mencoba lagi. Catatan sebelumnya mungkin sudah usang.",
  "developerTools.network.attempt": "Percobaan",
  "developerTools.network.duration": "Durasi",
  "developerTools.network.empty": "Belum ada catatan status jaringan model",
  "developerTools.network.http": "HTTP",
  "developerTools.network.model": "Model",
  "developerTools.network.noHeaders": "Tidak ada header yang tercatat",
  "developerTools.network.provider": "Penyedia",
  "developerTools.network.requestHeaders": "Header permintaan ({count})",
  "developerTools.network.responseHeaders": "Header respons ({count})",
  "developerTools.network.retryDelay": "Jeda sebelum mencoba lagi",
  "developerTools.network.status.completed": "Permintaan selesai",
  "developerTools.network.status.failed": "Permintaan gagal",
  "developerTools.network.status.retry": "Percobaan ulang dijadwalkan",
  "developerTools.network.status.stalled": "Aliran respons terhenti",
  "developerTools.network.status.started": "Permintaan dimulai",
  "developerTools.networkSection": "Status jaringan",
  "developerTools.title": "Alat pengembang",
  "developerTools.tokenSection": "Debug token",
  "diff.close": "Tutup panel diff",
  "diff.error.description": "Coba lagi nanti. Kesalahan saat ini: {message}",
  "diff.error.title": "Gagal memuat data diff",
  "diff.loading.description":
    "Memuat data diff aktual dari lingkungan tempat workspace ini berada.",
  "diff.placeholder.badge": "Antarmuka sementara",
  "diff.placeholder.description":
    "Tahap ini berfokus pada kerangka panel Diff di sebelah kanan. Layanan Git yang sebenarnya dan eksekusi perintah akan diintegrasikan nanti.",
  "diff.placeholder.toast":
    "Panel Diff masih menggunakan antarmuka sementara karena layanan Git belum terhubung sepenuhnya.",
  "diff.preview.truncatedLines":
    "Pratinjau diff dipotong: {count} baris dilewati agar antarmuka tetap responsif.",
  "diff.title": "Diff",
  "diff.toggle": "Tampilkan/sembunyikan panel diff",
  "directoryBrowser.errorReadDir": "Gagal membaca direktori: {error}",
  "directoryBrowser.errorSystem": "Gagal mendapatkan informasi sistem",
  "directoryBrowser.go": "Buka",
  "directoryBrowser.hideHidden": "Sembunyikan direktori tersembunyi",
  "directoryBrowser.noSubdirs": "Tidak ada subdirektori",
  "directoryBrowser.pathPlaceholder": "Masukkan jalur",
  "directoryBrowser.selectDir": "Buka workspace di sini",
  "directoryBrowser.showHidden": "Tampilkan direktori tersembunyi",
  "directoryBrowser.title": "Pilih direktori",
  "docker.container": "Kontainer",
  "docker.containerPlaceholder":
    "Masukkan nama atau ID kontainer, misalnya my-container",
  "docker.description":
    "Hubungkan ke kontainer lokal memakai docker exec dan docker cp.",
  "docker.inputMode.manual": "Masukkan kontainer secara manual",
  "docker.inputMode.select": "Pilih kontainer yang sedang berjalan",
  "docker.loading": "Mendeteksi kontainer yang sedang berjalan...",
  "docker.manualContainerHint":
    "Jika daftar kontainer yang sedang berjalan tidak lengkap, masukkan nama atau ID kontainer secara manual untuk terhubung.",
  "docker.noContainers": "Tidak ada kontainer yang sedang berjalan",
  "docker.selectContainer": "Pilih kontainer yang sedang berjalan",
  "docker.unavailable": "Docker tidak tersedia",
  "docker.validation.required": "Nama atau ID kontainer wajib diisi",
  "extensions.activation.allow": "Aktifkan",
  "extensions.activation.allowedToast": "“{plugin}” diaktifkan",
  "extensions.activation.decline": "Biarkan nonaktif",
  "extensions.activation.declinedToast":
    "Kode ekstensi “{plugin}” tidak akan berjalan. Untuk mengaktifkannya, nonaktifkan lalu aktifkan kembali plugin di Pengaturan.",
  "extensions.activation.description":
    "Kode ekstensi yang baru diinstal, belum berjalan",
  "extensions.activation.dialog.body":
    "Ekstensi sudah memiliki izin sesi: {holders}.\n\n“{plugin}” baru saja diinstal dari toko plugin. Plugin ini berisi kode ekstensi yang belum berjalan. Kode ekstensi berjalan dalam proses yang sama dengan ekstensi lain, tanpa isolasi di antaranya. Setelah diaktifkan, kodenya juga dapat menggunakan izin ini. Aktifkan hanya plugin yang Anda percayai.\n\nJika tetap tidak diaktifkan, skill dan MCP plugin tetap berfungsi.",
  "extensions.activation.dialog.bodyUnknown":
    "Izin sesi yang telah diberikan tidak dapat diperiksa.\n\n“{plugin}” baru saja diinstal dari toko plugin. Plugin ini berisi kode ekstensi yang belum berjalan. Kode ekstensi berjalan dalam proses yang sama dengan ekstensi lain, tanpa isolasi di antaranya. Setelah diaktifkan, kodenya dapat menggunakan izin apa pun yang diberikan kepada ekstensi mana pun. Aktifkan hanya plugin yang Anda percayai.\n\nJika tetap tidak diaktifkan, skill dan MCP plugin tetap berfungsi.",
  "extensions.activation.dialog.title": "Aktifkan kode ekstensi “{plugin}”?",
  "extensions.activation.failedToast": "Tidak dapat memperbarui ekstensi",
  "extensions.activation.needsConfirmation": "Perlu konfirmasi",
  "extensions.activation.review": "Tinjau",
  "extensions.grants.dialog.body":
    "Kode ekstensi berjalan dalam proses yang sama dengan ekstensi lain, tanpa isolasi di antaranya. Secara teknis, setiap ekstensi yang aktif dapat menggunakan izin yang diberikan di sini. Aktifkan hanya plugin yang Anda percayai.\n\nBaca: judul, status, dan percakapan lengkap semua sesi, termasuk output alat. Tulis: membuat, membuat cabang, mengirim pesan ke, menghentikan, mengganti nama, membuka, mengarsipkan, dan menyematkan sesi apa pun di komputer ini. Jika sesi tujuan berjalan dalam mode akses penuh, pesan dari plugin akan membuat Agent langsung menjalankan alat.\n\nSesi di proyek plugin: plugin juga dapat menyetujui atau menolak panggilan alat atas nama Anda, menjawab pertanyaan Agent, dan mengganti mode izin.\n\nTindakan yang dimulai oleh plugin akan menampilkan sumbernya dan dicatat di log audit.",
  "extensions.grants.dialog.fullAccessBody":
    "Akses penuh: plugin dapat mengalihkan sesi di proyeknya ke akses penuh, sehingga Agent membaca dan menulis file, menjalankan perintah, serta menggunakan jaringan tanpa bertanya. Berikan izin ini hanya kepada plugin yang Anda percayai.",
  "extensions.grants.dialog.notificationsBody":
    "Notifikasi sistem: plugin dapat menampilkan notifikasi sistem saat jendela berada di latar belakang, dengan nama plugin di depan judul. Maksimal 1 per menit dan 20 per hari. Anda dapat menonaktifkannya di halaman detail plugin; tidak ada yang ditampilkan saat notifikasi sistem dinonaktifkan di Pengaturan.",
  "extensions.grants.dialog.titleNotifications":
    "Izinkan “{plugin}” mengirim notifikasi sistem?",
  "extensions.grants.dialog.titleRead": "Izinkan “{plugin}” membaca sesi?",
  "extensions.grants.dialog.titleWrite":
    "Izinkan “{plugin}” membaca dan mengubah sesi?",
  "extensions.grants.enable.body":
    "Ekstensi sudah memiliki izin sesi: {holders}.\n\nKode ekstensi berjalan dalam proses yang sama dengan ekstensi lain, tanpa isolasi di antaranya. Setelah “{plugin}” diaktifkan, kodenya juga dapat menggunakan izin ini. Aktifkan hanya plugin yang Anda percayai.",
  "extensions.grants.enable.bodyUnknown":
    "Izin sesi yang telah diberikan tidak dapat diperiksa.\n\nKode ekstensi berjalan dalam proses yang sama dengan ekstensi lain, tanpa isolasi di antaranya. Setelah “{plugin}” diaktifkan, kodenya dapat menggunakan izin apa pun yang diberikan kepada ekstensi mana pun. Aktifkan hanya plugin yang Anda percayai.",
  "extensions.grants.enable.confirm": "Aktifkan",
  "extensions.grants.enable.title": "Aktifkan “{plugin}”?",
  "extensions.grants.failedToast": "Tidak dapat memperbarui izin ekstensi",
  "extensions.grants.grant": "Beri izin",
  "extensions.grants.grantedToast": "Izin diberikan kepada “{plugin}”",
  "extensions.grants.holder": "“{plugin}” ({tiers})",
  "extensions.grants.needsConsent": "Perlu izin",
  "extensions.grants.revokedToast": "Izin “{plugin}” dicabut",
  "extensions.grants.tier.notifications": "Mengirim notifikasi sistem",
  "extensions.grants.tier.sessions.fullAccess":
    "Membaca dan mengubah sesi, dengan akses penuh",
  "extensions.grants.tier.sessions.read": "Membaca sesi",
  "extensions.grants.tier.sessions.write": "Membaca dan mengubah sesi",
  "extensions.launcher.reload": "Muat ulang",
  "extensions.launcher.stopped": "Ekstensi dihentikan",
  "extensions.launcher.stoppedDescription":
    "Berhenti memulai ulang setelah berulang kali crash atau macet.",
  "extensions.launcher.title": "Ekstensi",
  "extensions.logs.autoScroll": "Gulir otomatis ke akhir",
  "extensions.logs.clear": "Bersihkan tampilan",
  "extensions.logs.copied": "{count} baris log disalin",
  "extensions.logs.copy": "Salin log",
  "extensions.logs.copyFailed": "Gagal menyalin: {error}",
  "extensions.logs.empty": "Belum ada log",
  "extensions.logs.launcherDescription":
    "Lihat log langsung dari ekstensi dan host ekstensi.",
  "extensions.logs.level.all": "Semua level",
  "extensions.logs.level.error": "Hanya error",
  "extensions.logs.level.warn": "Peringatan dan error",
  "extensions.logs.levelFilter": "Filter menurut level",
  "extensions.logs.loading": "Memuat log…",
  "extensions.logs.noMatch": "Tidak ada log yang cocok dengan filter",
  "extensions.logs.source.all": "Semua sumber",
  "extensions.logs.source.host": "Host ekstensi",
  "extensions.logs.sourceFilter": "Filter menurut sumber",
  "extensions.logs.title": "Log ekstensi",
  "extensions.mention.denied": "Panggilan alat plugin ditolak",
  "extensions.mention.failed": "Tidak dapat memuat saran",
  "extensions.nav.badge.count": "{count} belum dibaca",
  "extensions.nav.badge.dot": "Aktivitas baru",
  "extensions.nav.stopped": "Dihentikan",
  "extensions.notifications.title": "{plugin}: {title}",
  "extensions.permissions.action.createSession": "Membuat sesi",
  "extensions.permissions.action.failed": "{action} (gagal)",
  "extensions.permissions.action.forkSession": "Membuat cabang sesi",
  "extensions.permissions.action.grant": "Diberikan: {tiers}",
  "extensions.permissions.action.interruptSession": "Menghentikan sesi",
  "extensions.permissions.action.notificationsOff":
    "Menonaktifkan notifikasi sistem",
  "extensions.permissions.action.notificationsOn":
    "Mengaktifkan notifikasi sistem",
  "extensions.permissions.action.openSession": "Membuka sesi",
  "extensions.permissions.action.other": "{capability}",
  "extensions.permissions.action.renameSession": "Mengganti nama sesi",
  "extensions.permissions.action.resolveInteraction":
    "Menjawab persetujuan atau pertanyaan",
  "extensions.permissions.action.revoke": "Dicabut: {tiers}",
  "extensions.permissions.action.sendToSession": "Mengirim pesan",
  "extensions.permissions.action.setPermissionMode": "Mengubah mode izin",
  "extensions.permissions.action.setSessionArchived":
    "Mengubah pengarsipan sesi",
  "extensions.permissions.action.setSessionPinned": "Mengubah penyematan sesi",
  "extensions.permissions.note":
    "Secara teknis, setiap ekstensi yang aktif dapat menggunakan izin ini.",
  "extensions.permissions.notifications": "Notifikasi sistem",
  "extensions.permissions.notificationsNote":
    "Saat notifikasi sistem dinonaktifkan di Pengaturan, tidak ada yang ditampilkan meskipun opsi ini aktif.",
  "extensions.permissions.recent": "Tindakan terbaru",
  "extensions.permissions.recentEmpty": "Belum ada tindakan",
  "extensions.permissions.recentLoading": "Memuat tindakan…",
  "extensions.permissions.revoke": "Cabut",
  "extensions.permissions.status.granted": "Diberikan",
  "extensions.permissions.status.inactive": "Diberikan (plugin nonaktif)",
  "extensions.permissions.title": "Izin",
  "extensions.state.failed": "Aktivasi gagal",
  "extensions.state.incompatible": "Versi tidak kompatibel",
  "extensions.state.invalid": "Manifest tidak valid",
  "extensions.state.reasonWithPath": "{path}: {reason}",
  "extensions.view.failed": "Tampilan ekstensi gagal dimuat: {reason}",
  "extensions.view.hostNotRunning":
    "Ekstensi tidak berjalan. Tampilan akan dibuka kembali saat ekstensi pulih.",
  "extensions.view.loading": "Memuat tampilan ekstensi…",
  "extensions.view.title": "Tampilan ekstensi",
  "extensions.view.unavailable": "Tampilan ekstensi ini sedang tidak tersedia.",
  "extensions.view.unsupported": "Tampilan ekstensi tidak didukung di sini.",
  "externalImport.category.automations": "Tugas terjadwal",
  "externalImport.category.automationsFound":
    "{count} tugas terjadwal baru dan {runs} catatan eksekusi baru ditemukan; tugas yang diimpor tidak akan berjalan otomatis.",
  "externalImport.category.capabilities": "Skill, konektor MCP, dan plugin",
  "externalImport.category.capabilitiesFound":
    "{skills} skill baru, {mcp} konektor MCP baru, {plugins} plugin baru, dan {commands} perintah baru ditemukan.",
  "externalImport.category.done": "{count} item diimpor kali ini.",
  "externalImport.category.empty": "Tidak ada data baru ditemukan.",
  "externalImport.category.found": "{count} catatan tugas baru ditemukan.",
  "externalImport.category.memory": "Memori",
  "externalImport.category.memoryFound": "{count} memori yang dapat diimpor ditemukan.",
  "externalImport.category.memorySummaryOnly":
    "{count} memori sesi terdeteksi; isinya satu ringkasan per sesi, bukan percakapan, jadi tidak diimpor.",
  "externalImport.category.noNew": "Tidak ada data baru ditemukan.",
  "externalImport.category.projects": "Proyek",
  "externalImport.category.projectsFound":
    "{count} proyek yang dapat diimpor ditemukan (hanya mendaftarkan entri ruang kerja; file tidak disalin).",
  "externalImport.category.scanFailed": "Pemeriksaan gagal. Coba lagi.",
  "externalImport.category.scanning": "Memeriksa…",
  "externalImport.category.sessions": "Riwayat tugas",
  "externalImport.category.unsupported":
    "Mengimpor jenis data ini saat ini tidak didukung.",
  "externalImport.committing": "Mengimpor…",
  "externalImport.description":
    "Impor riwayat sesi dari alat pengkodean lain; tanpa sinkronisasi otomatis, dan data sumber tidak pernah diubah.",
  "externalImport.detectedApps": "Aplikasi terdeteksi",
  "externalImport.empty": "Tidak ada data aplikasi yang dapat diimpor.",
  "externalImport.import": "Impor data",
  "externalImport.notDetected": "Tidak terdeteksi",
  "externalImport.reason.notSupported":
    "Sumber ini belum mendukung jenis data ini.",
  "externalImport.reason.workspacePathUnavailable":
    "Sumber ini tidak memiliki catatan direktori kerja, sehingga proyek tidak dapat diimpor.",
  "externalImport.redetect": "Deteksi ulang",
  "externalImport.report.errors": "Sebagian item gagal diimpor; lihat log.",
  "externalImport.report.failed": "Impor gagal. Coba lagi.",
  "externalImport.report.importedItems": "{count} item diimpor.",
  "externalImport.report.projectsCreated":
    "{created} proyek dibuat, {reused} digunakan ulang.",
  "externalImport.report.sessions": "{count} sesi diimpor.",
  "externalImport.report.sessionsFailed":
    "{count} sesi gagal diimpor (lihat log).",
  "externalImport.report.sessionsSkipped":
    "{count} sesi dilewati (tidak ada proyek cocok, hilang dari aplikasi sumber, atau ditolak saat menyimpan; lihat log).",
  "externalImport.report.skippedItems": "{count} item dilewati.",
  "externalImport.selected": "{count} dipilih",
  "externalImport.sessions.allMatched":
    "{total} dapat diimpor, semuanya kembali ke proyek asalnya.",
  "externalImport.sessions.empty":
    "Tidak ada riwayat sesi yang dapat diimpor (sesi kosong atau hanya berisi instruksi sistem).",
  "externalImport.sessions.noTarget":
    "Tidak ada proyek lokal, jadi sesi tanpa kecocokan tidak bisa diimpor.",
  "externalImport.sessions.scanFailed":
    "Gagal memindai riwayat sesi. Coba lagi.",
  "externalImport.sessions.scanning": "Memindai riwayat sesi…",
  "externalImport.sessions.summary":
    "{total} dapat diimpor: {matched} kembali ke proyek asalnya, {unmatched} perlu proyek tujuan.",
  "externalImport.sessions.targetLabel": "Impor sesi tanpa kecocokan ke",
  "externalImport.source.claude-code": "Claude Code",
  "externalImport.source.codex": "Codex CLI",
  "externalImport.source.deepseek-harness": "DeepSeek Harness",
  "externalImport.source.kimi-code": "Kimi Code",
  "externalImport.source.minimax-code": "MiniMax Code",
  "externalImport.source.pi": "PI",
  "externalImport.source.qoder": "Qoder",
  "externalImport.source.reasonix": "Reasonix",
  "externalImport.source.trae": "Trae",
  "externalImport.source.workbuddy": "WorkBuddy",
  "externalImport.source.zcode": "ZCode",
  "externalImport.source.cursor": "Cursor",
  "externalImport.title": "Impor dari aplikasi",
  "feedback.actor.dev": "Pengembang",
  "feedback.actor.productManager": "Manajer produk",
  "feedback.actor.user": "Pengguna",
  "feedback.background.collapse": "Ciutkan status pengiriman umpan balik",
  "feedback.background.defaultDetail":
    "Pengiriman umpan balik masih berlangsung dan akan berhenti jika Anda keluar dari aplikasi",
  "feedback.background.dismiss": "Sembunyikan status pengiriman umpan balik",
  "feedback.background.expand": "Perluas status pengiriman umpan balik",
  "feedback.background.open": "Buka detail pengiriman umpan balik",
  "feedback.background.openDetail": "Buka detail",
  "feedback.background.pauseLogs": "Jeda log",
  "feedback.background.title": "Mengirim umpan balik",
  "feedback.center.backToSubmit": "Kembali ke formulir umpan balik",
  "feedback.center.description":
    "Jelaskan masalahnya. Setelah mengirim umpan balik, Anda dapat memantau perkembangannya.",
  "feedback.center.submitTab": "Kirim",
  "feedback.center.submitTitle": "Kirim umpan balik",
  "feedback.center.ticketsTab": "Umpan balik saya",
  "feedback.center.ticketsTitle": "Umpan balik saya",
  "feedback.center.title": "Umpan balik",
  "feedback.detail.issueCopied": "ID masalah disalin",
  "feedback.detail.issueCopy": "Salin ID masalah",
  "feedback.detail.issueCopyFailed": "Gagal menyalin ID masalah",
  "feedback.detail.noActivity": "Belum ada aktivitas",
  "feedback.detail.viewFullProcess": "Lihat seluruh proses penanganan",
  "feedback.detail.yourDescription": "Deskripsi Anda",
  "feedback.duration.days": "{count} hari",
  "feedback.duration.hours": "{count} jam",
  "feedback.duration.instant": "Seketika",
  "feedback.duration.lessThanMinute": "Kurang dari 1 menit",
  "feedback.duration.minutes": "{count} menit",
  "feedback.featureRequest.contactLabel": "Kontak",
  "feedback.featureRequest.descriptionLabel": "Deskripsi usulan",
  "feedback.featureRequest.descriptionPlaceholder":
    "Contoh: Saya ingin menyimpan prompt yang sering digunakan saat tugas berjalan, lalu menyisipkannya nanti dengan satu klik.",
  "feedback.featureRequest.missingRequired":
    "Isi deskripsi usulan dan solusi yang diharapkan",
  "feedback.featureRequest.reset": "Atur ulang",
  "feedback.featureRequest.solutionLabel": "Solusi yang diharapkan",
  "feedback.featureRequest.solutionPlaceholder":
    "Contoh: Tambahkan menu akses cepat di samping kolom pesan untuk membuat, mengedit, dan menyisipkan prompt.",
  "feedback.featureRequest.source":
    "Menu bantuan di bagian atas workspace / Usulkan fitur",
  "feedback.featureRequest.submit": "Kirim usulan",
  "feedback.featureRequest.submittedToast":
    "Usulan terkirim. Kami akan meninjaunya dengan saksama.",
  "feedback.featureRequest.title": "Usulkan fitur",
  "feedback.module.agentTaskFailed": "Tugas agen gagal",
  "feedback.module.crashInternalError":
    "Aplikasi berhenti mendadak / kesalahan internal",
  "feedback.module.docsUsage": "Dokumentasi / pertanyaan penggunaan",
  "feedback.module.modelCallError": "Kesalahan saat memanggil model",
  "feedback.module.modelConfigApiKey": "Konfigurasi model / kunci API",
  "feedback.module.modelSlowQuota": "Respons model lambat / kuota",
  "feedback.module.other": "Lainnya",
  "feedback.module.permissionConfigSave": "Izin / penyimpanan pengaturan",
  "feedback.module.pluginMcp": "Plugin / MCP",
  "feedback.module.sshConnectionFailed": "Koneksi SSH gagal",
  "feedback.module.uiLayoutInteraction": "Tata letak UI / interaksi",
  "feedback.module.wslConnectionFailed": "Koneksi WSL gagal",
  "feedback.process.backToDetail": "Kembali ke detail",
  "feedback.process.currentLatest": "Terbaru:",
  "feedback.process.title": "Proses penanganan",
  "feedback.progress.assignee.dev": "Pengembang",
  "feedback.progress.assignee.unassigned": "Belum ditugaskan",
  "feedback.progress.currentHandler": "Penanggung jawab saat ini:",
  "feedback.progress.stage.closed": "Ditutup",
  "feedback.progress.stage.done": "Selesai",
  "feedback.progress.stage.inProgress": "Sedang ditangani",
  "feedback.progress.stage.reviewing": "Sedang ditinjau",
  "feedback.progress.stage.submitted": "Dikirim",
  "feedback.progress.title": "Progres penanganan",
  "feedback.severity.P1-高.label": "Tidak dapat digunakan",
  "feedback.severity.P2-中.label": "Mengganggu penggunaan",
  "feedback.severity.P3-低.label": "Masalah kecil/saran",
  "feedback.status.accepted": "Diterima",
  "feedback.status.closedByReply": "Ditutup setelah dibalas",
  "feedback.status.completed": "Selesai",
  "feedback.status.inDevelopment": "Dalam pengembangan",
  "feedback.status.needInfo": "Perlu informasi tambahan",
  "feedback.status.pendingReview": "Terkirim",
  "feedback.status.rejected": "Ditolak",
  "feedback.status.released": "Dirilis",
  "feedback.status.resolved": "Teratasi",
  "feedback.statusHint.accepted":
    "Umpan balik Anda diterima. Kami akan menjadwalkan perbaikan atau peningkatan.",
  "feedback.statusHint.archived":
    "Tim produk sudah membalas dan menutup umpan balik ini. Kirim umpan balik baru jika masalah masih terjadi.",
  "feedback.statusHint.closedByReply":
    "Tim produk sudah membalas dan menutup umpan balik ini. Kirim umpan balik baru jika masalah masih terjadi.",
  "feedback.statusHint.inDevelopment":
    "Kami sedang menanganinya. Pembaruan akan muncul di bawah.",
  "feedback.statusHint.needInfo":
    "Kami memerlukan sedikit informasi tambahan. Lihat balasan tim di bawah.",
  "feedback.statusHint.pendingReview":
    "Kami sudah menerima umpan balik Anda dan akan segera menanganinya.",
  "feedback.statusHint.rejected":
    "Kami belum berencana menindaklanjuti umpan balik ini. Anda dapat melihat penjelasannya di bawah.",
  "feedback.statusHint.released":
    "Perbaikan atau peningkatan terkait sudah tersedia. Terima kasih atas umpan balik Anda.",
  "feedback.statusHint.resolved":
    "Masalah sudah teratasi. Perbaikannya menunggu rilis.",
  "feedback.submission.canceledDetail": "Pengiriman umpan balik dibatalkan",
  "feedback.submission.canceledLabel": "Pengiriman umpan balik dibatalkan",
  "feedback.submission.cancelingCreateDetail":
    "Permintaan pembatalan diterima. Pembuatan tiket sedang dihentikan.",
  "feedback.submission.cancelingCreateLabel": "Sedang membatalkan pengiriman",
  "feedback.submission.connectingDetail":
    "Tangkapan layar dan log akan terus diunggah setelah tiket dibuat",
  "feedback.submission.connectingLabel":
    "Sedang menghubungkan ke layanan umpan balik",
  "feedback.submission.exportingLogDetail":
    "Proses ini mungkin memerlukan beberapa detik, tergantung pada ukuran log lokal",
  "feedback.submission.exportingLogLabel": "Sedang mengekspor log lengkap",
  "feedback.submission.failedLabel": "Gagal mengirim umpan balik",
  "feedback.submission.logUploadPausedDetail":
    "Log diperlukan untuk menelusuri masalah. Lanjutkan unggahan.",
  "feedback.submission.logUploadPausedLabel": "Unggahan log dijeda",
  "feedback.submission.logUploadSuccessLabel": "Unggahan log selesai",
  "feedback.submission.networkErrorDetail":
    "Tidak dapat terhubung ke layanan umpan balik. Periksa pengaturan jaringan, VPN, atau proksi Anda, lalu coba lagi.",
  "feedback.submission.pausingLogDetail":
    "Permintaan pembatalan diterima. Mohon tunggu.",
  "feedback.submission.pausingLogLabel": "Sedang menjeda unggahan log",
  "feedback.submission.postCreateNetworkErrorDetail":
    "Tiket umpan balik sudah dibuat, tetapi materi tambahan gagal diunggah. Buka tiket tersebut untuk menambahkan file yang belum terunggah. Jangan kirim ulang umpan balik.",
  "feedback.submission.preparingUploadDetail": "Sedang menyiapkan unggahan",
  "feedback.submission.submittedDetail": "Kami akan segera meninjaunya.",
  "feedback.submission.submittedLabel": "Umpan balik terkirim",
  "feedback.submission.submittedToast":
    "Umpan balik terkirim. Kami akan segera meninjaunya.",
  "feedback.submission.uploadingLogLabel": "Sedang mengunggah log lengkap",
  "feedback.submission.uploadingScreenshotLabel":
    "Sedang mengunggah tangkapan layar",
  "feedback.submit.addScreenshot": "Tambahkan tangkapan layar",
  "feedback.submit.bug.descriptionLabel": "Detail",
  "feedback.submit.bug.descriptionPlaceholder":
    "Jelaskan masalah yang Anda alami: bagian yang Anda klik, apa yang terjadi, apa yang Anda harapkan, dan apakah muncul pesan kesalahan. Kami menyimpan deskripsi asli Anda dan menganalisisnya setelah Anda mengirimkannya.",
  "feedback.submit.bug.helper.1": "Lokasi masalah",
  "feedback.submit.bug.helper.2": "Langkah untuk mereproduksi masalah",
  "feedback.submit.bug.helper.3": "Hasil yang diharapkan",
  "feedback.submit.bug.helper.4": "Hasil aktual / kesalahan",
  "feedback.submit.bug.missingDescription": "Jelaskan masalahnya",
  "feedback.submit.bug.missingTitle": "Masukkan judul",
  "feedback.submit.bug.screenshotHint":
    "Tempel tangkapan layar atau tambahkan tangkapan layar dari perangkat Anda sebagai lampiran.",
  "feedback.submit.bug.sectionTitle": "Apa yang terjadi?",
  "feedback.submit.bug.supplementalDescription": "",
  "feedback.submit.bug.titleLabel": "Judul",
  "feedback.submit.bug.titlePlaceholder": "Contoh: Koneksi SSH gagal",
  "feedback.submit.contact.hint":
    "Opsional, agar kami dapat menghubungi Anda untuk tindak lanjut. Anda juga dapat memasukkan akun media sosial lain.",
  "feedback.submit.contact.label": "Kontak",
  "feedback.submit.contact.placeholder":
    "example@domain.com / akun media sosial",
  "feedback.submit.continueUpload": "Lanjutkan unggahan",
  "feedback.submit.feature.descriptionLabel": "Saran",
  "feedback.submit.feature.descriptionPlaceholder":
    "Jelaskan apa yang ingin Anda tambahkan atau tingkatkan: situasi penggunaannya, kendala saat ini, cara kerja yang ideal, dan apa yang dapat Anda hemat.",
  "feedback.submit.feature.helper.1": "Situasi penggunaan",
  "feedback.submit.feature.helper.2": "Kendala saat ini",
  "feedback.submit.feature.helper.3": "Fitur / interaksi yang diharapkan",
  "feedback.submit.feature.helper.4": "Manfaat",
  "feedback.submit.feature.missingDescription": "Jelaskan saran Anda",
  "feedback.submit.feature.missingTitle": "Masukkan judul saran",
  "feedback.submit.feature.screenshotHint":
    "Anda dapat melampirkan tangkapan layar sebagai referensi, sketsa, atau tangkapan layar antarmuka yang saat ini sulit digunakan.",
  "feedback.submit.feature.sectionTitle": "Apa saran Anda?",
  "feedback.submit.feature.supplementalDescription":
    "Pilih modul agar kami dapat menilai prioritas dan dampaknya.",
  "feedback.submit.feature.titleLabel": "Judul saran",
  "feedback.submit.feature.titlePlaceholder":
    "Contoh: Tambahkan fitur ekspor laporan tugas dengan satu klik",
  "feedback.submit.missingDescription": "Jelaskan masalahnya terlebih dahulu",
  "feedback.submit.model.label": "Model saat ini",
  "feedback.submit.model.unavailable": "Model tidak terdeteksi",
  "feedback.submit.module.label": "Modul",
  "feedback.submit.notReported": "Tidak dilaporkan",
  "feedback.submit.performance.descriptionLabel": "Bagian yang lambat",
  "feedback.submit.performance.descriptionPlaceholder":
    "Jelaskan operasi yang lambat, seberapa lambat rasanya, apakah ini terjadi setiap kali, serta perkiraan volume data atau skala tugas.",
  "feedback.submit.performance.helper.1": "Operasi",
  "feedback.submit.performance.helper.2": "Lama jeda yang dirasakan",
  "feedback.submit.performance.helper.3":
    "Apakah masalah selalu muncul saat langkah diulang?",
  "feedback.submit.performance.helper.4": "Skala tugas / ukuran data",
  "feedback.submit.performance.missingDescription":
    "Jelaskan bagian yang berjalan lambat",
  "feedback.submit.performance.missingTitle":
    "Masukkan judul untuk masalah kinerja ini",
  "feedback.submit.performance.screenshotHint":
    "Anda dapat melampirkan tangkapan layar saat pemuatan, saat proses macet, atau yang menunjukkan penggunaan sumber daya.",
  "feedback.submit.performance.sectionTitle": "Bagian mana yang terasa lambat?",
  "feedback.submit.performance.supplementalDescription":
    "Secara default, log dilampirkan pada laporan kinerja. Informasi modul dan model membantu menemukan bagian proses yang lambat.",
  "feedback.submit.performance.titleLabel": "Judul masalah kinerja",
  "feedback.submit.performance.titlePlaceholder":
    "Contoh: Daftar tugas lama terbuka",
  "feedback.submit.processing": "Sedang memproses",
  "feedback.submit.removeScreenshot": "Hapus",
  "feedback.submit.screenshotLimit":
    "Anda dapat menambahkan hingga {count} tangkapan layar",
  "feedback.submit.severity.label": "Dampak",
  "feedback.submit.simple.contactTitle": "Kontak",
  "feedback.submit.simple.descriptionLabel": "Deskripsi",
  "feedback.submit.simple.descriptionPlaceholder":
    "Jelaskan masalahnya, di mana masalah terjadi, hasil yang Anda harapkan, atau hal yang ingin Anda perbaiki.",
  "feedback.submit.simple.descriptionTitle": "Deskripsi masalah",
  "feedback.submit.simple.footerHint":
    "Anda dapat memantau perkembangannya nanti di Umpan balik saya.",
  "feedback.submit.simple.logsHint":
    "Opsi ini aktif secara default dan dapat Anda nonaktifkan. Jika aktif, log diagnostik hari ini, bagian konfigurasi CLI yang aman untuk dibagikan, dan jejak pemanggilan model hari ini akan diunggah. Basis data tidak disertakan. Penyensoran otomatis mungkin masih menyisakan informasi bisnis. Pertimbangkan hal ini sebelum mengunggah.",
  "feedback.submit.simple.logsLabel": "Unggah log diagnostik",
  "feedback.submit.simple.logsTitle": "Log",
  "feedback.submit.simple.screenshotHint":
    "Tempel atau seret gambar ke sini, atau pilih file.",
  "feedback.submit.simple.screenshotPrivacyHint":
    "Periksa apakah gambar berisi informasi pribadi sebelum mengunggahnya.",
  "feedback.submit.simple.screenshotTitle": "Tangkapan layar",
  "feedback.submit.submit": "Kirim umpan balik",
  "feedback.submit.submitting": "Sedang mengirim",
  "feedback.submit.supplemental.title": "Informasi tambahan",
  "feedback.submit.template.bug.actual": "Hasil aktual / kesalahan:",
  "feedback.submit.template.bug.expected": "Hasil yang diharapkan:",
  "feedback.submit.template.bug.problem": "Masalah:",
  "feedback.submit.template.bug.steps": "Langkah-langkah:",
  "feedback.submit.template.feature.currentPain": "Kendala saat ini:",
  "feedback.submit.template.feature.expected":
    "Fitur / interaksi yang diharapkan:",
  "feedback.submit.template.feature.scenario": "Situasi penggunaan:",
  "feedback.submit.template.occurredAt": "Waktu kejadian: {timestamp}",
  "feedback.submit.template.occurredAtPrefix": "Waktu kejadian:",
  "feedback.submit.template.performance.action": "Operasi:",
  "feedback.submit.template.performance.delay": "Lama jeda yang dirasakan:",
  "feedback.submit.template.performance.reproducible":
    "Apakah masalah selalu muncul saat langkah diulang:",
  "feedback.submit.template.proposedAt": "Waktu pengusulan: {timestamp}",
  "feedback.submit.template.proposedAtPrefix": "Waktu pengusulan:",
  "feedback.submit.template.section.copyErrorHeading":
    "Informasi kesalahan Quin",
  "feedback.submit.template.section.errorDetail": "Detail kesalahan",
  "feedback.submit.template.section.errorHeading":
    "Saya mengalami kesalahan saat menggunakan aplikasi. Mohon bantu telusuri penyebabnya.",
  "feedback.submit.template.section.errorSummary": "Ringkasan kesalahan",
  "feedback.submit.template.section.errorSummaryLine":
    "Ringkasan kesalahan: {message}",
  "feedback.submit.template.section.errorTraceId": "TraceID: {traceId}",
  "feedback.submit.template.section.expectedResult": "Hasil yang diharapkan",
  "feedback.submit.template.section.featureSource": "Sumber",
  "feedback.submit.template.section.notProvided": "Tidak diberikan",
  "feedback.submit.template.section.problem": "Masalah",
  "feedback.submit.template.section.remoteConnectFailed":
    "Koneksi jarak jauh gagal",
  "feedback.submit.template.section.remoteEnvironment":
    "Lingkungan yang coba saya hubungi",
  "feedback.submit.template.section.remoteHeading":
    "Terjadi kesalahan saat membuat koneksi jarak jauh. Mohon bantu telusuri penyebabnya.",
  "feedback.submit.template.section.remoteLog":
    "Log koneksi (30 entri terakhir)",
  "feedback.submit.template.section.remoteLogEmpty":
    "Tidak ada log koneksi yang terekam",
  "feedback.submit.template.section.supplement": "Mohon jelaskan:",
  "feedback.submit.template.section.taskFeedbackTitle":
    "Umpan balik tentang tugas: {title}",
  "feedback.submit.template.section.taskHeading":
    "Saya mengalami masalah dengan tugas ini. Mohon bantu telusuri penyebabnya.",
  "feedback.submit.template.section.taskId": "ID tugas: {id}",
  "feedback.submit.template.section.taskInfo": "Informasi tugas",
  "feedback.submit.template.section.taskLogPath": "Log tugas: {path}",
  "feedback.submit.template.section.taskSessionPath": "Sesi tugas: {path}",
  "feedback.submit.template.section.taskTitle": "Judul tugas: {title}",
  "feedback.submit.template.section.taskWorkspace": "Workspace: {path}",
  "feedback.submit.template.section.whatDoing":
    "Yang sedang saya lakukan saat itu",
  "feedback.submit.template.usage.blockedStep": "Langkah yang terkendala:",
  "feedback.submit.template.usage.help": "Bantuan yang diperlukan:",
  "feedback.submit.template.usage.task": "Tugas saat ini:",
  "feedback.submit.template.usage.tried": "Yang sudah Anda coba:",
  "feedback.submit.type.hint":
    "Panduan pengisian deskripsi di bawah akan menyesuaikan dengan pilihan Anda",
  "feedback.submit.type.label": "Jenis umpan balik",
  "feedback.submit.usage.descriptionLabel": "Langkah yang terkendala",
  "feedback.submit.usage.descriptionPlaceholder":
    "Jelaskan apa yang ingin Anda lakukan, langkah yang terkendala, pesan yang muncul, dan penjelasan atau panduan yang Anda harapkan dari kami.",
  "feedback.submit.usage.helper.1": "Tugas saat ini",
  "feedback.submit.usage.helper.2": "Langkah yang terkendala",
  "feedback.submit.usage.helper.3": "Yang sudah Anda coba",
  "feedback.submit.usage.helper.4": "Bantuan yang diperlukan",
  "feedback.submit.usage.missingDescription":
    "Jelaskan langkah yang terkendala",
  "feedback.submit.usage.missingTitle": "Masukkan judul pertanyaan",
  "feedback.submit.usage.screenshotHint":
    "Anda dapat menempelkan tangkapan layar yang menunjukkan langkah yang terkendala.",
  "feedback.submit.usage.sectionTitle":
    "Di langkah mana Anda mengalami kendala?",
  "feedback.submit.usage.supplementalDescription":
    "Informasi tentang modul dan model membantu kami menemukan masalah pada dokumentasi, panduan, atau konfigurasi default.",
  "feedback.submit.usage.titleLabel": "Judul pertanyaan",
  "feedback.submit.usage.titlePlaceholder":
    "Contoh: Belum tahu cara mengatur koneksi jarak jauh",
  "feedback.supplement.addAttachment": "Tambahkan lampiran",
  "feedback.supplement.attachment": "Lampiran",
  "feedback.supplement.attachmentHint":
    "Anda dapat menempelkan tangkapan layar atau menambahkan file lokal. Ukuran setiap lampiran harus kurang dari 100 MB.",
  "feedback.supplement.attachmentLimit":
    "Anda dapat menambahkan hingga {count} lampiran",
  "feedback.supplement.attachmentTooLarge":
    "Ukuran {name} melebihi 100 MB dan belum dapat diunggah.",
  "feedback.supplement.continueDescription":
    "Saat melihat proses penanganan, Anda dapat menambahkan langkah untuk mereproduksi masalah, keterangan tangkapan layar, cuplikan log, atau petunjuk baru.",
  "feedback.supplement.continueTitle": "Tambahkan informasi lain",
  "feedback.supplement.description":
    "Tambahkan langkah untuk mereproduksi masalah, keterangan tangkapan layar, cuplikan log, atau petunjuk lain di sini.",
  "feedback.supplement.placeholder":
    "Tambahkan detail, tempel tangkapan layar, atau tambahkan file lokal...",
  "feedback.supplement.removeAttachment": "Hapus {name}",
  "feedback.supplement.send": "Kirim pembaruan",
  "feedback.supplement.sending": "Sedang mengirim",
  "feedback.supplement.title": "Informasi tambahan",
  "feedback.supplement.uploadedAttachments": "Lampiran: {names}",
  "feedback.tickets.backToList": "Kembali ke daftar",
  "feedback.tickets.column.description": "Deskripsi masalah",
  "feedback.tickets.column.id": "ID",
  "feedback.tickets.column.status": "Status",
  "feedback.tickets.empty.action": "Kirim umpan balik",
  "feedback.tickets.empty.description":
    "Kirim umpan balik setiap kali Anda menemui masalah. Kami akan memperbarui progresnya di sini.",
  "feedback.tickets.empty.title": "Belum ada umpan balik",
  "feedback.tickets.group.earlier": "Sebelumnya",
  "feedback.tickets.group.last24h": "24 jam terakhir",
  "feedback.tickets.group.last7d": "7 hari terakhir",
  "feedback.tickets.issuePrefix": "Masalah #",
  "feedback.tickets.newFeedback": "Umpan balik baru",
  "feedback.tickets.placeholder.description":
    "Balasan tim kami akan muncul di sini. Anda juga dapat menambahkan langkah untuk mereproduksi masalah, tangkapan layar, atau log di bagian detail.",
  "feedback.tickets.placeholder.title":
    "Pilih umpan balik untuk melihat detailnya",
  "feedback.time.daysAgo": "{count} hari lalu",
  "feedback.time.hoursAgo": "{count} jam lalu",
  "feedback.time.justNow": "baru saja",
  "feedback.time.minutesAgo": "{count} menit lalu",
  "feedback.time.submittedAt": "Dikirim {time}",
  "feedback.timeline.assignedToDev": "Ditugaskan kepada tim pengembang",
  "feedback.timeline.duration": "Memerlukan waktu {time}",
  "feedback.timeline.empty":
    "Belum ada aktivitas. Kami akan memberi tahu Anda di sini jika ada perkembangan.",
  "feedback.timeline.event.agentSubmitted":
    "{name} mengirim umpan balik melalui Agent",
  "feedback.timeline.event.conclusion": "Kesimpulan ditambahkan",
  "feedback.timeline.event.fullLogUploaded":
    "Log lengkap diunggah dan umpan balik dikirim",
  "feedback.timeline.event.markedStatus":
    "Ditandai sebagai {status}: {message}",
  "feedback.timeline.event.progressUpdated": "Progres diperbarui",
  "feedback.timeline.event.progressUpdatedWithMessage":
    "Progres diperbarui: {message}",
  "feedback.timeline.event.progressUpdatedWithStatus":
    "Progres diperbarui (status berubah menjadi {status}): {message}",
  "feedback.timeline.event.statusChanged": "Status berubah menjadi {status}",
  "feedback.timeline.event.submitted": "Umpan balik dikirim",
  "feedback.timeline.latestUpdate": "Diperbarui {time}",
  "feedback.timeline.officialReply": "Balasan tim",
  "feedback.timeline.stepCount": "{count} langkah",
  "feedback.timeline.syncWhenUpdated": "Pembaruan akan disinkronkan di sini",
  "feedback.timeline.yourSupplement": "Anda menambahkan informasi",
  "feedback.title.fallback": "Umpan balik pengguna",
  "feedback.type.bug.description":
    "Kesalahan, aplikasi berhenti mendadak, atau perilaku yang tidak sesuai harapan",
  "feedback.type.bug.label": "Bug",
  "feedback.type.feature.description":
    "Fitur baru atau peningkatan pengalaman pengguna",
  "feedback.type.feature.label": "Saran",
  "feedback.type.performance.description":
    "Aplikasi tersendat, respons lambat, atau masalah penggunaan sumber daya",
  "feedback.type.performance.label": "Kinerja lambat",
  "feedback.type.usage.description":
    "Langkah atau konfigurasi yang kurang jelas",
  "feedback.type.usage.label": "Bantuan penggunaan",
  "fileActions.copyAbsolutePath": "Salin jalur absolut",
  "fileActions.copyRelativePath": "Salin jalur relatif",
  "fileActions.defaultApp": "Default",
  "fileActions.downloadStarted": "Unduhan dimulai",
  "fileActions.moreOpenWith": "Aplikasi lainnya",
  "fileActions.openInApplication": "Buka di {application}",
  "fileActions.saveAs": "Simpan sebagai…",
  "fileActions.saveAsFailed":
    "Gagal menyimpan file ini. Periksa koneksi ke sumber, lalu coba lagi.",
  "fileActions.saveAsTooLarge":
    "File yang lebih besar dari 50 MiB tidak dapat disimpan di sini.",
  "fileActions.saveAsUnavailable": "File tidak dapat disimpan di sini",
  "fileActions.saved": "Tersimpan",
  "fileActions.scrollMoreApps": "Gulir untuk melihat aplikasi lainnya",
  "fileManager.empty": "Pilih file dari panel navigasi",
  "fileManager.title": "File",
  "fileTree.error": "Gagal memuat",
  "fileTree.loading": "Memuat...",
  "forceUpdate.action.check": "Periksa dan unduh pembaruan",
  "forceUpdate.action.reload": "Muat ulang halaman",
  "forceUpdate.action.restart": "Mulai ulang untuk memasang pembaruan",
  "forceUpdate.currentVersion": "Versi saat ini",
  "forceUpdate.description":
    "Versi Anda saat ini (v{currentVersion}) lebih lama dari versi minimum yang didukung (v{minimalVersion}). Perbarui aplikasi untuk terus menggunakan klien ini.",
  "forceUpdate.minimalVersion": "Versi minimum",
  "forceUpdate.title": "Perbarui Quin untuk melanjutkan",
  "forms.labels.color": "Warna",
  "forms.labels.description": "Deskripsi",
  "forms.labels.name": "Nama",
  "forms.labels.systemPrompt": "Prompt sistem",
  "forms.placeholders.agentDescription": "Masukkan deskripsi subagen",
  "forms.placeholders.agentName": "Masukkan nama subagen",
  "forms.placeholders.agentSystemPrompt": "Masukkan prompt sistem",
  "forms.validation.agentDescriptionHint":
    "Jelaskan secara singkat tujuan subagen",
  "forms.validation.agentNameHint":
    "Hanya huruf Latin (a–z), angka, dan tanda hubung (-), 3–50 karakter",
  "forms.validation.agentSystemPromptHint":
    "Tentukan perilaku dan kemampuan subagen",
  "forms.validation.descriptionRequired": "Deskripsi wajib diisi",
  "forms.validation.fileExists": "File {fileName} sudah ada",
  "forms.validation.nameMaxLength": "Nama tidak boleh melebihi {max} karakter",
  "forms.validation.nameMinLength":
    "Nama harus terdiri dari minimal {min} karakter",
  "forms.validation.namePattern":
    "Nama hanya boleh berisi huruf, angka, dan tanda hubung",
  "forms.validation.nameRequired": "Nama wajib diisi",
  "forms.validation.systemPromptRequired": "Prompt sistem wajib diisi",
  "genUi.cancel": "Batal",
  "genUi.collapse": "Ciutkan",
  "genUi.confirm": "Tampilan interaktif ingin mengirim pesan",
  "genUi.copyImage": "Salin gambar",
  "genUi.desktopOnly": "Buka tampilan interaktif ini di aplikasi desktop",
  "genUi.expand": "Perluas",
  "genUi.expanded": "Ditampilkan dalam tampilan diperluas",
  "genUi.failed": "Gagal memuat tampilan interaktif",
  "genUi.from": "Dari tampilan interaktif {name}",
  "genUi.incomplete":
    "Respons ini belum selesai. Tampilan interaktif tidak dimuat.",
  "genUi.invalid": "Referensi tampilan interaktif tidak valid",
  "genUi.loading": "Memuat…",
  "genUi.offline": "Workspace sedang offline. Hubungkan kembali dan coba lagi",
  "genUi.original": "Pratinjau nilai asli",
  "genUi.reset": "Atur ulang",
  "genUi.retry": "Coba lagi",
  "genUi.send": "Kirim",
  "genUi.submit": "Kirim perubahan desain",
  "genUi.title": "Tampilan interaktif",
  "genUi.tweak": "Sesuaikan desain",
  "genUi.waiting":
    "Tampilan interaktif akan muncul setelah respons selesai dibuat",
  "workspace.context.commitPush": "Commit & push",
  "git.help.open": "Tampilkan detail",
  "git.branchComparison.truncated":
    "Terlalu banyak file berubah. Hanya {shown} file ditampilkan.",
  "git.branchComparison.truncatedHelp.title":
    "Mengapa hanya sebagian file ditampilkan",
  "git.branchComparison.truncatedHelp.body":
    "Cabang saat ini dan upstream-nya berbeda di terlalu banyak file. Agar panel tetap responsif, keluaran Git tidak dibaca setelah {limit}, sehingga file lain tidak ditampilkan.",
  "git.branchComparison.truncatedHelp.hint":
    "Jika cabang upstream salah, ubah cabang pelacak lalu segarkan. Anda juga dapat menjalankan git diff --stat di terminal untuk melihat semua perubahan.",
  "git.branchComparison.help.shownLabel": "Ditampilkan",
  "git.branchComparison.help.shownOfTotal": "{shown} / {total} file",
  "git.branchComparison.help.shownOnly": "{shown} file",
  "git.branchComparison.help.compareLabel": "Dibandingkan dengan",
  "git.branchComparison.noCommonHistory.title":
    "Tidak dapat membandingkan dengan cabang upstream",
  "git.branchComparison.noCommonHistory.description":
    "Cabang saat ini tidak memiliki riwayat commit yang sama dengan {upstream}.",
  "git.branchComparison.noCommonHistory.helpTitle":
    "Mengapa perbandingan tidak mungkin",
  "git.branchComparison.noCommonHistory.reasonWrongUpstream":
    "Cabang melacak upstream yang salah",
  "git.branchComparison.noCommonHistory.reasonForcePush":
    "Upstream di-force-push dengan riwayat berbeda",
  "git.branchComparison.noCommonHistory.reasonShallow":
    "Clone dangkal (--depth) tidak memiliki commit yang sama",
  "git.branchComparison.noCommonHistory.helpHint":
    "Ubah cabang pelacak lalu segarkan. Perubahan yang belum di-stage dan sudah di-stage tidak terpengaruh.",
  "git.action.commit": "Commit",
  "git.action.discard": "Buang",
  "git.action.hideTree": "Sembunyikan pohon file",
  "git.action.refresh": "Segarkan",
  "git.action.showTree": "Tampilkan pohon file",
  "git.action.stage": "Siapkan untuk commit",
  "git.action.unstage": "Keluarkan dari staging",
  "git.actionMenu.commitDialog.action.commit": "Commit",
  "git.actionMenu.commitDialog.action.commitAndPush": "Commit dan push",
  "git.actionMenu.commitDialog.changesLabel": "Perubahan",
  "git.actionMenu.commitDialog.changesValue": "{count} file",
  "git.actionMenu.commitDialog.confirm": "Commit",
  "git.actionMenu.commitDialog.currentBranchLabel": "Branch saat ini",
  "git.actionMenu.commitDialog.description":
    "Simpan perubahan di workspace saat ini yang belum di-commit sebagai satu commit.",
  "git.actionMenu.commitDialog.error.generateFailed":
    "Gagal membuat pesan commit. Coba lagi atau masukkan pesan secara manual.",
  "git.actionMenu.commitDialog.error.messageRequired":
    "Masukkan atau buat pesan commit sebelum melakukan commit.",
  "git.actionMenu.commitDialog.error.noChanges":
    "Tidak ada perubahan yang dapat di-commit.",
  "git.actionMenu.commitDialog.error.pushAfterCommitFailed":
    "Commit berhasil, tetapi push gagal: {error}",
  "git.actionMenu.commitDialog.error.requestFailed": "Commit gagal: {error}",
  "git.actionMenu.commitDialog.generate": "Buat pesan",
  "git.actionMenu.commitDialog.identityMissing":
    "Identitas commit Git belum tersedia. Atur user.name dan user.email terlebih dahulu.",
  "git.actionMenu.commitDialog.includeUnstaged":
    "Sertakan perubahan yang belum disiapkan untuk commit",
  "git.actionMenu.commitDialog.messageHelper":
    "Pilih Buat pesan untuk mengisi pesan sebelum melakukan commit.",
  "git.actionMenu.commitDialog.messageLabel": "Pesan commit",
  "git.actionMenu.commitDialog.messagePlaceholder":
    "Pesan commit (kosongkan agar dibuat otomatis)",
  "git.actionMenu.commitDialog.regenerate": "Buat ulang",
  "git.actionMenu.commitDialog.title": "Commit perubahan",
  "git.actionMenu.commitDialog.toast.commitAndPushSuccess":
    "Perubahan saat ini berhasil di-commit dan di-push",
  "git.actionMenu.commitDialog.toast.success":
    "Perubahan saat ini berhasil di-commit",
  "git.actionMenu.push": "Push",
  "git.actionMenu.pushDialog.aheadBehindLabel": "Status sinkronisasi",
  "git.actionMenu.pushDialog.aheadBehindValue":
    "Di depan {ahead} / Di belakang {behind}",
  "git.actionMenu.pushDialog.confirm": "Push",
  "git.actionMenu.pushDialog.currentBranchLabel": "Branch",
  "git.actionMenu.pushDialog.description.tracked":
    "Kirim commit terbaru dari branch saat ini ke branch remote.",
  "git.actionMenu.pushDialog.description.untracked":
    "Push pertama akan menerbitkan branch saat ini di remote dan menetapkan upstream-nya.",
  "git.actionMenu.pushDialog.error.copy": "Salin pesan kesalahan",
  "git.actionMenu.pushDialog.error.copy.copied": "Disalin",
  "git.actionMenu.pushDialog.error.copyFailed":
    "Gagal menyalin detail kesalahan: {error}",
  "git.actionMenu.pushDialog.error.detailsLabel": "Detail kesalahan",
  "git.actionMenu.pushDialog.error.requestFailed": "Push gagal: {error}",
  "git.actionMenu.pushDialog.error.summary":
    "Push gagal. Periksa detail kesalahan di bawah ini.",
  "git.actionMenu.pushDialog.pushLabel": "Langkah berikutnya",
  "git.actionMenu.pushDialog.pushValue": "Push",
  "git.actionMenu.pushDialog.title": "Push perubahan",
  "git.actionMenu.pushDialog.toast.success": "Push ke {target} berhasil",
  "git.actionMenu.pushDialog.upToDate":
    "Tidak ada commit yang perlu di-push dari branch saat ini.",
  "git.actionMenu.pushDialog.upstreamLabel": "Branch remote",
  "git.actionMenu.pushDialog.upstreamPending":
    "Push pertama akan otomatis membuat branch upstream untuk branch saat ini.",
  "git.actionMenu.trigger": "Commit atau push",
  "git.actionMenu.trigger.ariaLabel": "Commit atau push",
  "git.branchSwitcher.blockedDialog.description.tracked":
    "Checkout akan menimpa perubahan Anda pada file berikut:",
  "git.branchSwitcher.blockedDialog.description.untracked":
    "Checkout akan menimpa file berikut yang belum dilacak:",
  "git.branchSwitcher.blockedDialog.filesLabel": "File terdampak",
  "git.branchSwitcher.blockedDialog.helper":
    "Commit perubahan saat ini terlebih dahulu, lalu lanjutkan peralihan branch.",
  "git.branchSwitcher.blockedDialog.submitAction": "Commit dan ganti branch...",
  "git.branchSwitcher.blockedDialog.title":
    "Commit perubahan untuk beralih branch",
  "git.branchSwitcher.commitDialog.changesLabel": "Perubahan",
  "git.branchSwitcher.commitDialog.changesValue": "{count} file",
  "git.branchSwitcher.commitDialog.confirm": "Commit dan ganti branch",
  "git.branchSwitcher.commitDialog.currentBranchLabel": "Branch saat ini",
  "git.branchSwitcher.commitDialog.description":
    "Setelah commit selesai, peralihan ke {branchName} akan dilanjutkan secara otomatis.",
  "git.branchSwitcher.commitDialog.error.requestFailed":
    "Commit gagal: {error}",
  "git.branchSwitcher.commitDialog.identityMissing":
    "Identitas commit Git belum tersedia. Atur user.name dan user.email terlebih dahulu.",
  "git.branchSwitcher.commitDialog.messageHelper":
    "Secara default, semua perubahan yang belum di-commit di workspace saat ini akan disertakan dalam commit ini.",
  "git.branchSwitcher.commitDialog.messageLabel": "Pesan commit",
  "git.branchSwitcher.commitDialog.messagePlaceholder":
    "Kosongkan agar pesan commit dibuat otomatis",
  "git.branchSwitcher.commitDialog.targetBranchLabel": "Branch tujuan",
  "git.branchSwitcher.commitDialog.title": "Commit perubahan",
  "git.branchSwitcher.createAction": "Buat dan beralih ke branch baru...",
  "git.branchSwitcher.createDialog.confirm": "Buat dan beralih",
  "git.branchSwitcher.createDialog.description":
    "Buat branch lokal baru dari HEAD saat ini, lalu langsung beralih ke branch tersebut setelah berhasil dibuat.",
  "git.branchSwitcher.createDialog.helper":
    "Pembuatan dan peralihan ke branch baru hanya didukung dari HEAD saat ini.",
  "git.branchSwitcher.createDialog.nameLabel": "Nama branch",
  "git.branchSwitcher.createDialog.placeholder":
    "Contoh: feature/git-branch-switcher",
  "git.branchSwitcher.createDialog.title": "Buat dan beralih ke branch baru",
  "git.branchSwitcher.currentDirty":
    "Perubahan yang belum di-commit: {count} file",
  "git.branchSwitcher.empty": "Tidak ada branch yang cocok",
  "git.branchSwitcher.error.branchAlreadyExists":
    "Branch tersebut sudah ada. Pilih nama lain.",
  "git.branchSwitcher.error.branchInOtherWorktree":
    "Branch tersebut sudah aktif di worktree lain.",
  "git.branchSwitcher.error.conflictsPresent":
    "Masih ada konflik di repositori. Selesaikan konflik sebelum beralih branch.",
  "git.branchSwitcher.error.invalidBranchName":
    "Nama branch tidak valid. Masukkan nama lain.",
  "git.branchSwitcher.error.moreFiles": " dan {count} file lainnya",
  "git.branchSwitcher.error.operationInProgress":
    "Operasi Git lain masih berjalan. Selesaikan operasi tersebut sebelum beralih branch.",
  "git.branchSwitcher.error.requestFailed": "Operasi branch gagal: {error}",
  "git.branchSwitcher.error.targetBranchNotFound":
    "Branch tujuan belum tersedia secara lokal.",
  "git.branchSwitcher.error.trackedOverwrite":
    "Peralihan diblokir karena file yang dilacak akan tertimpa: {paths}{extraPaths}.",
  "git.branchSwitcher.error.unknown": "Gagal beralih branch. Coba lagi.",
  "git.branchSwitcher.error.untrackedOverwrite":
    "Peralihan diblokir karena file yang belum dilacak akan tertimpa: {paths}{extraPaths}.",
  "git.branchSwitcher.label": "Branch",
  "git.branchSwitcher.searchPlaceholder": "Cari branch",
  "git.branchSwitcher.section.branches": "Branch",
  "git.branchSwitcher.toast.createSuccess":
    "Berhasil membuat dan beralih ke branch {branchName}",
  "git.branchSwitcher.toast.switchSuccess":
    "Berhasil beralih ke branch {branchName}",
  "git.branchSwitcher.trigger.ariaLabel": "Ganti branch Git",
  "git.changeContext.revealInFileManager": "Buka di pengelola file",
  "git.changeContext.revealInFileTree": "Tampilkan di pohon file",
  "git.close": "Tutup panel Git",
  "git.commit.enterMessage": "Masukkan pesan commit.",
  "git.commit.identityMissing":
    "Pemuatan nilai user.name dan user.email yang sebenarnya belum terhubung, sehingga tombol commit masih dinonaktifkan.",
  "git.commit.identityTitle": "Identitas commit",
  "git.commit.noStagedChanges":
    "Belum ada perubahan yang disiapkan untuk commit. Pilih file di sebelah kiri, lalu siapkan untuk commit.",
  "git.commit.placeholder":
    "Masukkan pesan commit (hanya placeholder antarmuka, perintah git commit belum akan dijalankan)",
  "git.commit.ready":
    "Validasi antarmuka berhasil. Commit dapat dijalankan setelah lapisan layanan terhubung.",
  "git.diff.binaryTitle": "Pratinjau diff biner tidak tersedia",
  "git.diff.selectFile": "Pilih file untuk melihat pratinjau diff",
  "git.diff.selectFileDescription":
    "Di sebelah kiri, ganti sumber, perluas direktori, lalu pilih file untuk melihat pratinjau diff di sini.",
  "git.diff.title": "Pratinjau diff",
  "git.diff.truncatedTitle": "Diff telah dipotong",
  "git.diff.unavailableDescription":
    "Data sementara saat ini hanya berisi ringkasan. Hasil lengkap akan muncul setelah layanan yang sebenarnya terhubung.",
  "git.diff.unavailableTitle": "Diff ini sedang tidak tersedia",
  "git.empty.description":
    "Beralih ke sumber lain atau tunggu hingga ada perubahan Git baru yang dapat diperiksa di workspace ini.",
  "git.empty.gitUnavailableDescription":
    "Instal Git terlebih dahulu atau pastikan lingkungan runtime saat ini dapat menjalankan perintah git.",
  "git.empty.gitUnavailableTitle": "Git tidak tersedia di lingkungan ini",
  "git.empty.lastTurnDescription":
    "Setelah Agent menulis file, tampilan ini akan menggunakan kembali snapshot tugas yang ada untuk peninjauan dalam mode hanya baca.",
  "git.empty.lastTurnTitle":
    "Belum ada perubahan file dari giliran terakhir tugas ini",
  "git.empty.notRepositoryDescription":
    "Buka direktori repositori Git agar panel ini menampilkan perubahan dalam lingkup workspace saat ini.",
  "git.empty.notRepositoryTitle": "Workspace ini berada di luar repositori Git",
  "git.empty.title": "Tidak ada perubahan di sumber ini",
  "git.error.description": "Git melaporkan kesalahan: {message}",
  "git.error.title": "Gagal memuat perubahan Git",
  "git.head.detached": "HEAD terlepas",
  "git.kind.added": "Ditambahkan",
  "git.kind.conflicted": "Berkonflik",
  "git.kind.deleted": "Dihapus",
  "git.kind.modified": "Diubah",
  "git.kind.renamed": "Diganti nama",
  "git.loading.description":
    "Sedang membaca status Git dan file yang berubah di workspace saat ini.",
  "git.managedWorktree.created.title": "Worktree dibuat",
  "git.managedWorktree.creation.continueLocal": "Jangan gunakan worktree",
  "git.managedWorktree.creation.creating": "Membuat worktree",
  "git.managedWorktree.creation.dismiss": "Tutup",
  "git.managedWorktree.creation.failed": "Penyiapan worktree gagal",
  "git.managedWorktree.creation.forkTitle": "Buat cabang di worktree baru",
  "git.managedWorktree.creation.hideOutput": "Sembunyikan output",
  "git.managedWorktree.creation.retry": "Coba lagi",
  "git.managedWorktree.creation.initialize": "Buat commit kosong dan lanjutkan",
  "git.managedWorktree.creation.showOutput": "Tampilkan output",
  "git.managedWorktree.creation.sidebarRow": "Membuat worktree…",
  "git.managedWorktree.creation.startingSession": "Memulai tugas",
  "git.managedWorktree.dialog.archived": "Diarsipkan",
  "git.managedWorktree.dialog.confirm.directory":
    "Ini menghapus folder worktree.",
  "git.managedWorktree.dialog.confirm.discardChanges":
    "Worktree ini punya perubahan yang belum di-commit. Perubahan itu akan dibuang.",
  "git.managedWorktree.dialog.confirm.ignored":
    "Berkas yang diabaikan (dependensi, keluaran build) juga dihapus.",
  "git.managedWorktree.dialog.confirm.tasks":
    "Tugas yang memakainya tetap ada tetapi menjadi hanya-baca.",
  "git.managedWorktree.dialog.confirm.title": "Hapus worktree {name}?",
  "git.managedWorktree.dialog.delete": "Hapus worktree",
  "git.managedWorktree.dialog.description":
    "Worktree yang dikelola Quin Work untuk {project}",
  "git.managedWorktree.dialog.detached": "terlepas · {sha}",
  "git.managedWorktree.dialog.dirty": "Dimodifikasi",
  "git.managedWorktree.dialog.empty": "Belum ada worktree",
  "git.managedWorktree.dialog.error.creating": "Worktree ini masih dibuat",
  "git.managedWorktree.dialog.error.dirty":
    "Worktree punya perubahan yang belum di-commit",
  "git.managedWorktree.dialog.error.generic": "Worktree tidak dapat dihapus",
  "git.managedWorktree.dialog.error.removing": "Worktree ini sedang dihapus",
  "git.managedWorktree.dialog.error.running": "Ada tugas yang sedang berjalan",
  "git.managedWorktree.dialog.error.sessionClose":
    "Tugas yang memakai worktree ini tidak dapat dilepas. Worktree dipertahankan.",
  "git.managedWorktree.dialog.error.tasks":
    "Ada tugas yang memakai worktree ini",
  "git.managedWorktree.dialog.error.terminal":
    "Tutup dulu terminal yang berjalan di folder itu",
  "git.managedWorktree.dialog.loadFailed": "Worktree tidak dapat dimuat",
  "git.managedWorktree.dialog.missing": "Folder hilang",
  "git.managedWorktree.dialog.noTasks": "Tidak ada tugas",
  "git.managedWorktree.dialog.openInEditorFailed":
    "Tidak dapat dibuka di {editor}",
  "git.managedWorktree.dialog.openTask": "Buka tugas",
  "git.managedWorktree.dialog.prune": "Hapus catatan",
  "git.managedWorktree.dialog.pruneFailed": "Catatan tidak dapat dihapus",
  "git.managedWorktree.dialog.title": "Worktree",
  "git.managedWorktree.dialog.untitledTask": "Tugas tanpa judul",
  "git.managedWorktree.error.bucket-exhausted":
    "Tidak dapat mengalokasikan folder worktree",
  "git.managedWorktree.error.carry-failed":
    "Tidak dapat membawa perubahan yang belum di-commit ke worktree baru",
  "git.managedWorktree.error.command-unconfirmed":
    "Tidak dapat memastikan apakah tugas sudah dimulai. Tidak ada yang dihapus. Coba lagi nanti.",
  "git.managedWorktree.error.copy-failed":
    "Tidak dapat menyalin file yang tercantum di .worktreeinclude",
  "git.managedWorktree.error.generic": "Operasi worktree gagal",
  "git.managedWorktree.error.git-failed": "Operasi Git gagal",
  "git.managedWorktree.error.invalid-start-ref":
    "Titik awal yang dipilih tidak ada",
  "git.managedWorktree.error.local-only":
    "Worktree hanya tersedia untuk proyek lokal",
  "git.managedWorktree.error.not-managed":
    "Folder ini bukan worktree yang dikelola oleh Quin",
  "git.managedWorktree.error.not-repository":
    "Folder proyek bukan repositori Git",
  "git.managedWorktree.error.removing":
    "Worktree ini sedang dihapus. Coba lagi nanti.",
  "git.managedWorktree.error.session-close-failed":
    "Tidak dapat membongkar tugas yang menggunakan worktree ini. Worktree tetap dipertahankan.",
  "git.managedWorktree.error.session-failed":
    "Worktree telah dibuat, tetapi tugas gagal dimulai",
  "git.managedWorktree.error.slash-unsupported":
    "Pesan pertama tugas worktree tidak boleh berupa perintah",
  "git.managedWorktree.error.start-ref-missing-subdir":
    "Titik awal yang dipilih tidak berisi folder proyek",
  "git.managedWorktree.error.task-immovable":
    "Tugas worktree tidak dapat dipindahkan ke proyek lain",
  "git.managedWorktree.error.unsupported-agent":
    "Versi Agent ini tidak mendukung worktree",
  "git.managedWorktree.error.worktree-dirty":
    "Worktree memiliki perubahan yang belum di-commit",
  "git.managedWorktree.error.worktree-in-use":
    "Ada tugas yang sedang menggunakan worktree ini",
  "git.managedWorktree.name": "{repo} · {bucket}",
  "git.managedWorktree.manage.unsupportedDevice":
    "Versi Quin di perangkat ini tidak dapat mengelola worktree. Perbarui layanan jarak jauh terlebih dahulu.",
  "git.managedWorktree.manage.summary.one": "{count} worktree · sekitar {size}",
  "git.managedWorktree.manage.summaryCount.one": "{count} worktree",
  "git.managedWorktree.manage.nav": "Worktrees",
  "git.managedWorktree.manage.summary": "{count} worktree · sekitar {size}",
  "git.managedWorktree.manage.summaryCount": "{count} worktree",
  "git.managedWorktree.manage.allProjects": "Semua proyek",
  "git.managedWorktree.manage.projectFilter": "Filter berdasarkan proyek",
  "git.managedWorktree.manage.unassigned": "Tanpa proyek",
  "git.managedWorktree.manage.refresh": "Segarkan",
  "git.managedWorktree.manage.loadFailed": "Gagal memuat worktree",
  "git.managedWorktree.manage.empty": "Belum ada worktree",
  "git.managedWorktree.manage.emptyFiltered":
    "Proyek ini tidak memiliki worktree",
  "git.managedWorktree.manage.detached": "detached @ {sha}",
  "git.managedWorktree.manage.created": "Dibuat {time}",
  "git.managedWorktree.manage.modified": "Diubah {time}",
  "git.managedWorktree.manage.measuring": "Menghitung…",
  "git.managedWorktree.manage.sizeEstimate":
    "Diperkirakan dari ukuran file. Hard link dan file copy-on-write dapat dihitung dua kali.",
  "git.managedWorktree.manage.status.dirty": "Diubah",
  "git.managedWorktree.manage.status.missing": "Direktori tidak ada",
  "git.managedWorktree.manage.status.sourceMissing":
    "Repositori sumber tidak ada",
  "git.managedWorktree.manage.status.removalLeftover":
    "Penghapusan belum selesai",
  "git.managedWorktree.manage.status.noTasks": "Tidak ada tugas",
  "git.managedWorktree.manage.status.creating": "Membuat",
  "git.managedWorktree.manage.status.removing": "Menghapus",
  "git.managedWorktree.manage.status.removeFailed": "Gagal menghapus",
  "git.managedWorktree.manage.openTask": "Buka tugas",
  "git.managedWorktree.manage.untitledTask": "Tugas tanpa judul",
  "git.managedWorktree.manage.archived": "Diarsipkan",
  "git.managedWorktree.manage.more": "Tindakan lain",
  "git.managedWorktree.manage.delete": "Hapus",
  "git.managedWorktree.manage.prune": "Hapus catatan",
  "git.managedWorktree.manage.pruneFailed": "Gagal menghapus catatan",
  "git.managedWorktree.manage.openInEditorFailed": "Gagal membuka di {editor}",
  "git.managedWorktree.manage.confirm.title": "Hapus worktree {name}?",
  "git.managedWorktree.manage.confirm.directory":
    "Direktori worktree akan dihapus.",
  "git.managedWorktree.manage.confirm.ignored":
    "File yang diabaikan, seperti dependensi dan keluaran build, juga akan dihapus.",
  "git.managedWorktree.manage.confirm.tasks":
    "Tugas yang memakainya tetap ada, tetapi menjadi hanya-baca.",
  "git.managedWorktree.manage.confirm.discardChanges":
    "Perubahan yang belum di-commit dan file yang tidak terlacak akan dihapus permanen. Quin tidak dapat memulihkannya.",
  "git.managedWorktree.manage.confirm.sourceMissing":
    "Repositori sumber sudah tidak ada, jadi perubahan yang belum di-commit tidak dapat diperiksa. Tindakan ini tidak dapat dibatalkan.",
  "git.managedWorktree.manage.confirm.removalLeftover":
    "Penghapusan sebelumnya belum selesai. Folder yang tersisa akan dihapus.",
  "git.managedWorktree.manage.confirm.background":
    "Penghapusan berjalan di latar belakang. Anda dapat terus bekerja.",
  "git.managedWorktree.manage.error.dirty":
    "Worktree memiliki perubahan yang belum di-commit",
  "git.managedWorktree.manage.error.running": "Ada tugas yang berjalan",
  "git.managedWorktree.manage.error.terminal":
    "Tutup dulu terminal yang berjalan di direktori ini",
  "git.managedWorktree.manage.error.creating": "Worktree ini masih dibuat",
  "git.managedWorktree.manage.error.generic": "Gagal menghapus worktree",
  "git.managedWorktree.manage.error.tasks": "Tugas sedang memakai worktree ini",
  "git.managedWorktree.manage.error.removing": "Worktree ini sedang dihapus",
  "git.managedWorktree.manage.error.sessionClose":
    "Gagal membongkar tugas yang memakai worktree ini. Worktree dipertahankan.",
  "git.managedWorktree.ref.currentHead": "HEAD saat ini ({ref})",
  "git.managedWorktree.ref.detached": "terlepas · {sha}",
  "git.managedWorktree.ref.localBranches": "Branch lokal",
  "git.managedWorktree.ref.note":
    "Worktree baru dibuat dari branch yang dipilih. Branch lokal Anda tidak berubah. Perubahan yang belum di-commit tidak disertakan.",
  "git.managedWorktree.ref.remoteBranches": "Branch remote",
  "git.managedWorktree.ref.title": "Buat worktree baru dari",
  "git.managedWorktree.toggle.label": "worktree",
  "git.managedWorktree.toggle.tooltip":
    "Jalankan di worktree baru: salinan terisolasi yang bekerja paralel dengan checkout lokal Anda",
  "git.readonly": "Hanya baca",
  "git.section.branch": "Perbandingan branch",
  "git.section.conflicted": "Berkonflik",
  "git.section.lastTurn": "Giliran terakhir",
  "git.section.staged": "Sudah masuk staging",
  "git.section.unstaged": "Belum masuk staging",
  "git.section.untracked": "Belum dilacak",
  "git.selection.count": "{count} dipilih",
  "git.selection.toggle": "Pilih atau batalkan pilihan untuk {file}",
  "git.source.branch": "Semua perubahan branch",
  "git.source.lastTurn": "Giliran terakhir",
  "git.source.lastTurnTurn": "Snapshot file tugas dari giliran {turn}",
  "git.source.staged": "Sudah masuk staging",
  "git.source.unstaged": "Belum masuk staging",
  "git.source.workspaceScope":
    "Secara default, hanya perubahan dalam workspace saat ini yang ditampilkan.",
  "git.summary.aheadBehind": "Di depan {ahead} / Di belakang {behind}",
  "git.summary.scopeWorkspace": "Subpohon workspace saat ini",
  "git.tree.clearSearch": "Hapus filter file",
  "git.tree.emptyDescription":
    "Sumber ini belum menyediakan struktur direktori yang dapat ditelusuri.",
  "git.tree.emptyDirectoryDescription":
    "Beralih ke direktori lain atau klik lagi direktori saat ini untuk kembali ke daftar lengkap.",
  "git.tree.emptyDirectoryTitle":
    "Tidak ada file yang berubah di direktori ini",
  "git.tree.emptySearchDescription":
    "Ubah teks pencarian atau hapus filter untuk melihat semua file di pohon saat ini.",
  "git.tree.emptySearchTitle": "Tidak ada file yang cocok dengan filter ini",
  "git.tree.emptyTitle": "Tidak ada direktori di sini",
  "git.tree.searchPlaceholder": "Filter file...",
  "git.tree.toggleFolder": "Perluas atau ciutkan folder",
  "gitGraph.column.author": "Penulis",
  "gitGraph.column.commit": "Commit",
  "gitGraph.column.date": "Tanggal",
  "gitGraph.column.description": "Deskripsi",
  "gitGraph.column.graph": "Graf",
  "gitGraph.detail.author": "Penulis",
  "gitGraph.detail.commit": "Commit",
  "gitGraph.detail.date": "Tanggal",
  "gitGraph.detail.parents": "Commit induk",
  "gitGraph.detail.subject": "Subjek",
  "gitGraph.dialogDescription": "Lihat graf commit repositori saat ini.",
  "gitGraph.empty.description": "Repositori ini belum memiliki riwayat commit.",
  "gitGraph.empty.title": "Belum ada commit",
  "gitGraph.error.requestFailed": "Gagal memuat graf Git: {error}",
  "gitGraph.graphAriaLabel": "Graf commit Git",
  "gitGraph.inspectAction": "Periksa commit",
  "gitGraph.loadMore": "Muat lebih banyak commit",
  "gitGraph.loadMore.loading": "Memuat lebih banyak...",
  "gitGraph.menuAction": "Graf Git",
  "gitGraph.metric.merges": "{count} penggabungan",
  "gitGraph.metric.refs": "{count} referensi",
  "gitGraph.refresh": "Segarkan graf Git",
  "gitGraph.refreshFailed": "Gagal menyegarkan graf Git: {error}",
  "gitGraph.selectedCommit": "Commit terpilih",
  "gitGraph.subtitle": "{count} commit di {lanes} jalur",
  "gitGraph.subtitle.hasMore": "{count} commit terbaru di {lanes} jalur",
  "gitGraph.title": "Graf Git",
  "globalNotice.highspeed.badge": "Manfaat eksklusif Quin & Coding Plan",
  "globalNotice.highspeed.close": "Tutup kartu berbagi Highspeed",
  "globalNotice.highspeed.copyImage": "Salin gambar",
  "globalNotice.highspeed.copySummary":
    "Saya memakai kartu Highspeed Quin dan menghemat {duration} detik. Coba juga. Unduh Quin di https://www.quinwork.com",
  "globalNotice.highspeed.imageCopied": "Statistik percepatan telah disalin",
  "globalNotice.highspeed.imageCopyFailed": "Gagal menyalin gambar. Coba lagi.",
  "globalNotice.highspeed.imageSummary":
    "{tokens} token · hemat {duration} detik",
  "globalNotice.highspeed.lessWaiting": "Waktu tunggu berkurang {percent}%",
  "globalNotice.highspeed.relativeTaskDuration": "Waktu pembuatan relatif",
  "globalNotice.highspeed.share": "Bagikan",
  "globalNotice.highspeed.sidebarTagline": "Bagikan hasil percepatan Anda",
  "globalNotice.highspeed.speedSummary": "HighSpeed · {duration}",
  "globalNotice.highspeed.standardTaskSpeed": "Kecepatan pembuatan standar",
  "globalNotice.highspeed.summary":
    "{tokens} token keluaran · {duration} detik",
  "globalNotice.highspeed.tagline": "Bagikan momen Highspeed",
  "globalNotice.highspeed.textCopied": "Teks untuk dibagikan telah disalin",
  "globalNotice.highspeed.textCopyFailed":
    "Gagal menyalin teks untuk dibagikan. Coba lagi.",
  "globalNotice.highspeed.title": "Proses Highspeed selesai",
  "globalNotice.highspeed.view": "Lihat",
  "imageEditor.addedToChat":
    "Ditambahkan. Anda dapat menghapusnya sebelum mengirim.",
  "imageEditor.applyText": "Tambahkan teks",
  "imageEditor.color": "Warna anotasi",
  "imageEditor.discard": "Buang perubahan",
  "imageEditor.keepEditing": "Lanjutkan mengedit",
  "imageEditor.noComposer":
    "Tidak ada kolom pesan yang dapat menerima gambar ini",
  "imageEditor.redo": "Ulangi",
  "imageEditor.saveFailed": "Gagal menyimpan gambar. Coba lagi.",
  "imageEditor.textValue": "Teks anotasi",
  "imageEditor.tools": "Alat penyunting gambar",
  "imageEditor.undo": "Urungkan",
  "imageEditor.unsavedDescription":
    "Tambahkan gambar yang telah diedit ke chat?",
  "imageEditor.unsavedTitle": "Gambar coretan Anda belum ditambahkan",
  "library.addLink": "Tambah tautan",
  "library.addLink.cancel": "Batal",
  "library.addLink.confirm": "Tambah",
  "library.addLink.title": "Judul tautan (opsional)",
  "library.addLink.titlePlaceholder": "Tambahkan judul untuk tautan",
  "library.addLink.url": "URL tautan",
  "library.addToTask": "Tambahkan ke tugas",
  "library.addToTask.emptyHint":
    "Tidak ada konten yang tersedia untuk entri ini.",
  "library.addToTask.started": "Tugas dibuat dengan konten pustaka",
  "library.allItemsTitle": "Materi lokal",
  "library.author.local": "Perangkat ini",
  "library.autosavedAt": "Disimpan otomatis {time}",
  "library.backToLibrary": "Kembali ke pustaka",
  "library.breadcrumb": "Folder saat ini",
  "library.cancelEdit": "Batal",
  "library.cloudUnavailable": "Fitur cloud belum tersedia",
  "library.code.copied": "Disalin",
  "library.code.copy": "Salin kode",
  "library.code.copyFailed": "Gagal menyalin",
  "library.code.lineNumbers": "Nomor baris",
  "library.code.wrap": "Bungkus baris",
  "library.col.author": "Penulis",
  "library.col.name": "Nama",
  "library.col.size": "Ukuran",
  "library.col.type": "Jenis",
  "library.col.updated": "Diperbarui",
  "library.copiedLink": "Tautan disalin",
  "library.create.csv": "Lembar baru (.csv)",
  "library.create.csvDefault": "Lembar tanpa judul",
  "library.create.doc": "Dokumen baru (.md)",
  "library.create.docDefault": "Dokumen tanpa judul",
  "library.createMenu": "Buat baru",
  "library.deleteConfirm.cancel": "Batal",
  "library.deleteConfirm.confirm": "Hapus",
  "library.deleteConfirm.description":
    '"{name}" dan isinya akan dihapus. Tindakan ini tidak bisa dibatalkan.',
  "library.deleteConfirm.title": "Hapus entri ini?",
  "library.edit": "Sunting",
  "library.editor.addBlock": "Tambah blok",
  "library.editor.aiClose": "Tutup suntingan AI",
  "library.editor.aiCopied": "Teks terpilih disalin — tempelkan ke percakapan",
  "library.editor.aiDefaultInstruction":
    "Rapikan konten ini tanpa mengubah maknanya.",
  "library.editor.aiEdit": "Suntingan AI",
  "library.editor.aiInstruction": "Instruksi suntingan AI",
  "library.editor.aiInstructionPlaceholder":
    "Beri tahu AI cara mengubah konten ini…",
  "library.editor.aiSelectText": "Pilih teks sebelum memakai suntingan AI",
  "library.editor.aiSelection": "Konten terpilih",
  "library.editor.aiSend": "Kirim ke chat",
  "library.editor.aiShortcutHint":
    "⌘/Ctrl + Enter untuk mengirim, Esc untuk batal",
  "library.editor.aiTaskStarted": "Tugas suntingan AI dibuat",
  "library.editor.aiTaskUnavailable": "Suntingan AI belum tersedia",
  "library.editor.alignCenter": "Rata tengah",
  "library.editor.alignLeft": "Rata kiri",
  "library.editor.alignRight": "Rata kanan",
  "library.editor.assetKindMismatch":
    "Berkas yang dipilih tidak cocok dengan jenis sisipan.",
  "library.editor.assetPickFailed": "Gagal memilih berkas. Coba lagi.",
  "library.editor.assetReadFailed": "Gagal membaca berkas. Coba lagi.",
  "library.editor.assetUnavailable": "Host ini tidak dapat memilih berkas.",
  "library.editor.assetWriteFailed":
    "Gagal menulis lampiran pustaka. Coba lagi.",
  "library.editor.block.callout": "Blok sorotan",
  "library.editor.block.columns": "Blok kolom",
  "library.editor.block.equation": "Blok persamaan",
  "library.editor.block.table": "Blok tabel",
  "library.editor.block.toggle": "Blok lipat",
  "library.editor.blockCopied": "Blok disalin",
  "library.editor.blockMenu": "Tindakan blok",
  "library.editor.blockToolbar": "Toolbar blok",
  "library.editor.blockType": "Jenis blok",
  "library.editor.bold": "Tebal",
  "library.editor.bulletList": "Daftar berpoin",
  "library.editor.callout": "Sorotan",
  "library.editor.callout.text": "Teks sorotan",
  "library.editor.callout.variant": "Jenis sorotan",
  "library.editor.code": "Kode sebaris",
  "library.editor.codeBlock": "Blok kode",
  "library.editor.codeLanguage": "Bahasa kode",
  "library.editor.color.accent": "Aksen",
  "library.editor.color.blue": "Biru",
  "library.editor.color.cyan": "Sian",
  "library.editor.color.default": "Bawaan",
  "library.editor.color.green": "Hijau",
  "library.editor.color.purple": "Ungu",
  "library.editor.color.red": "Merah",
  "library.editor.color.yellow": "Kuning",
  "library.editor.columns": "Kolom",
  "library.editor.columns.count": "Jumlah kolom",
  "library.editor.comment": "Komentar",
  "library.editor.commentUnavailable": "Komentar belum tersedia",
  "library.editor.copy": "Salin",
  "library.editor.copyBlock": "Salin blok",
  "library.editor.cut": "Potong",
  "library.editor.delete": "Hapus",
  "library.editor.divider": "Pembatas",
  "library.editor.draggingBlock": "Menyeret blok",
  "library.editor.duplicate": "Duplikat",
  "library.editor.duplicateBlock": "Duplikat",
  "library.editor.emoji": "Emoji",
  "library.editor.emptyHeading": "(Judul tanpa nama)",
  "library.editor.equation": "Persamaan",
  "library.editor.equation.edit": "Sunting persamaan",
  "library.editor.equation.source": "Sumber persamaan",
  "library.editor.file": "Berkas",
  "library.editor.fileUnavailable": "Sisipan video atau berkas belum tersedia",
  "library.editor.group.basic": "Blok dasar",
  "library.editor.group.media": "Media",
  "library.editor.heading1": "Judul 1",
  "library.editor.heading2": "Judul 2",
  "library.editor.heading3": "Judul 3",
  "library.editor.heading4": "Judul 4",
  "library.editor.heading5": "Judul 5",
  "library.editor.heading6": "Judul 6",
  "library.editor.image": "Gambar",
  "library.editor.imagePasteFailed": "Gagal menempel gambar. Coba lagi.",
  "library.editor.imageUnavailable":
    "Sisipan gambar belum tersedia. Tempelkan gambar saja.",
  "library.editor.indent": "Tambah indentasi",
  "library.editor.indentAlign": "Indentasi & rata",
  "library.editor.indentListOnly":
    "Indentasi hanya tersedia untuk item daftar (indentasi paragraf tidak bisa disimpan di Markdown)",
  "library.editor.insertAbove": "Sisipkan di atas",
  "library.editor.insertBelow": "Sisipkan di bawah",
  "library.editor.italic": "Miring",
  "library.editor.link": "Tautan",
  "library.editor.linkApply": "Terapkan",
  "library.editor.linkInvalid": "Hanya tautan http(s) dan mailto yang didukung",
  "library.editor.linkPlaceholder": "Tempel atau ketik tautan",
  "library.editor.linkRemove": "Hapus tautan",
  "library.editor.menuEmpty": "Tidak ada blok yang cocok",
  "library.editor.menuTitle": "Sisipkan blok",
  "library.editor.mermaid": "Diagram",
  "library.editor.noLanguage": "Bahasa tidak ditemukan",
  "library.editor.numberList": "Daftar bernomor",
  "library.editor.outdent": "Kurangi indentasi",
  "library.editor.outline": "Kerangka dokumen",
  "library.editor.paragraph": "Teks",
  "library.editor.placeholder":
    "Mulai mengetik, atau ketik / untuk menyisipkan konten",
  "library.editor.quote": "Kutipan",
  "library.editor.recentEditor": "Terakhir disunting oleh",
  "library.editor.searchLanguage": "Cari bahasa…",
  "library.editor.selectBlock": "Pilih blok saat ini",
  "library.editor.strikethrough": "Coret",
  "library.editor.table": "Tabel",
  "library.editor.table.addColumn": "Tambah kolom",
  "library.editor.table.addRow": "Tambah baris",
  "library.editor.table.removeColumn": "Hapus kolom",
  "library.editor.table.removeRow": "Hapus baris",
  "library.editor.taskList": "Daftar tugas",
  "library.editor.textColor": "Warna teks",
  "library.editor.textPlaceholder": "teks",
  "library.editor.toggle": "Lipat",
  "library.editor.toggle.summary": "Judul lipatan",
  "library.editor.toggle.text": "Isi lipatan",
  "library.editor.toolbar": "Toolbar Markdown",
  "library.editor.turnInto": "Ubah menjadi",
  "library.editor.underline": "Garis bawah",
  "library.editor.video": "Video",
  "library.empty.folders": "Belum ada materi — impor berkas untuk memulai.",
  "library.empty.items": "Materi lokal akan muncul di sini.",
  "library.empty.recent": "Item yang baru dipakai akan muncul di sini.",
  "library.empty.search": "Tidak ada materi yang cocok.",
  "library.entryMenu": "Tindakan entri",
  "library.favorites": "Favorit saya",
  "library.fileType.archive": "Arsip",
  "library.fileType.audio": "Audio",
  "library.fileType.code": "Kode",
  "library.fileType.document": "Dokumen",
  "library.fileType.image": "Gambar",
  "library.fileType.markdown": "Markdown",
  "library.fileType.other": "Lainnya",
  "library.fileType.pdf": "PDF",
  "library.fileType.presentation": "Presentasi",
  "library.fileType.spreadsheet": "Spreadsheet",
  "library.fileType.video": "Video",
  "library.fileType.website": "Situs web",
  "library.filter.allTypes": "Semua jenis",
  "library.folder.collapse": "Ciutkan folder",
  "library.folder.expand": "Bentangkan folder",
  "library.group.count": "{count} berkas",
  "library.importFiles": "Impor berkas",
  "library.info.created": "Dibuat",
  "library.info.size": "Ukuran",
  "library.info.type": "Jenis",
  "library.info.updated": "Diperbarui",
  "library.menu.delete": "Hapus",
  "library.menu.favorite": "Favoritkan",
  "library.menu.moveTo": "Pindahkan ke…",
  "library.menu.newSubfolder": "Subfolder baru",
  "library.menu.openFolder": "Buka folder",
  "library.menu.preview": "Pratinjau",
  "library.menu.rename": "Ganti nama",
  "library.menu.share": "Bagikan",
  "library.menu.shareCopied": "Tautan berbagi disalin",
  "library.menu.shareToFriend": "Bagikan ke teman",
  "library.menu.unfavorite": "Hapus dari favorit",
  "library.menu.uploadToCloud": "Unggah ke cloud",
  "library.nav.collapse": "Ciutkan bilah sisi",
  "library.nav.expand": "Bentangkan bilah sisi",
  "library.nav.localArtifacts": "Materi lokal",
  "library.nav.recent": "Terkini",
  "library.nav.search": "Cari",
  "library.newFolder": "Folder baru",
  "library.newFolderDefault": "Folder baru",
  "library.preview.back": "Kembali",
  "library.preview.binaryUnsupported":
    "Berkas biner ini belum bisa dipratinjau di sini.",
  "library.preview.copiedMarkdown": "Markdown disalin",
  "library.preview.copyLink": "Salin tautan",
  "library.preview.copyMarkdown": "Salin Markdown",
  "library.preview.csvParseFailed":
    "Gagal mengurai teks tabel. Periksa pengodean atau pemisah berkas.",
  "library.preview.docInfo": "Info dokumen",
  "library.preview.empty": "Berkas ini kosong",
  "library.preview.export": "Ekspor",
  "library.preview.exportFailed": "Ekspor gagal",
  "library.preview.exportMarkdown": "Ekspor paket Markdown",
  "library.preview.exportMarkdownSuccess": "Paket Markdown disimpan ke {path}",
  "library.preview.exportPdf": "Ekspor PDF",
  "library.preview.exportPdfSuccess": "PDF disimpan ke {path}",
  "library.preview.exportUnavailable": "Ekspor tidak tersedia di host ini.",
  "library.preview.externalHint": "Format ini terbuka di penampil dokumen.",
  "library.preview.flipHorizontal": "Balik horizontal",
  "library.preview.flipVertical": "Balik vertikal",
  "library.preview.loadFailed": "Gagal memuat. Coba lagi.",
  "library.preview.loading": "Memuat…",
  "library.preview.notWired":
    "Penampil untuk format ini akan hadir di versi berikutnya.",
  "library.preview.openExternal": "Buka di penampil",
  "library.preview.openInBrowser": "Buka di browser",
  "library.preview.oversized":
    "Berkas ini melewati batas pratinjau bawaan{size}. Unduh atau buka dengan aplikasi eksternal.",
  "library.preview.oversizedSize": " ({megabytes} MB)",
  "library.preview.pin": "Sematkan",
  "library.preview.previewMode": "Pratinjau",
  "library.preview.rotateLeft": "Putar ke kiri",
  "library.preview.rotateRight": "Putar ke kanan",
  "library.preview.stableText": "Teks stabil",
  "library.preview.truncated": "Teks dipotong pada batas ukuran",
  "library.preview.unpin": "Lepas sematan",
  "library.preview.unsupported": "Format ini belum bisa dipratinjau di sini.",
  "library.preview.videoUnsupported":
    "Video ini tidak dapat diputar di lingkungan saat ini.",
  "library.preview.visualize": "Visualkan",
  "library.preview.zoom": "Zoom",
  "library.preview.zoomIn": "Perbesar",
  "library.preview.zoomOut": "Perkecil",
  "library.preview.zoomReset": "Atur ulang zoom",
  "library.recent.col.lastAccessed": "Terakhir diakses",
  "library.recent.col.location": "Lokasi",
  "library.recent.col.owner": "Pemilik",
  "library.recent.empty.shared": "Berbagi di cloud belum didukung",
  "library.recent.tab.recentAccess": "Baru diakses",
  "library.recent.tab.sharedByMe": "Dibagikan oleh saya",
  "library.recent.tab.sharedWithMe": "Dibagikan ke saya",
  "library.recentTitle": "Terkini",
  "library.rootName": "Pustaka saya (akar)",
  "library.save": "Simpan",
  "library.saveFailed": "Gagal menyimpan, coba lagi",
  "library.saved": "Tersimpan",
  "library.saving": "Menyimpan…",
  "library.search.placeholder": "Cari di pustaka",
  "library.searchDialogClose": "Tutup",
  "library.searchDialogNavigate": "Navigasi",
  "library.searchDialogNoResults": "Tidak ada dokumen yang cocok",
  "library.searchDialogOpen": "Buka",
  "library.searchDialogRecent": "Baru dilihat",
  "library.searchDocsPlaceholder": "Cari dokumen",
  "library.searchDocsTitle": "Cari dokumen",
  "library.searchInResultsHint": "Kecocokan ditampilkan di area konten.",
  "library.searchResultsTitle": "Hasil pencarian",
  "library.section.myFiles": "Berkas saya",
  "library.section.teamSpace": "Ruang tim",
  "library.selection.clear": "Bersihkan pilihan",
  "library.selection.count": "{count} dipilih",
  "library.sidebar.collapse": "Ciutkan bilah sisi",
  "library.sidebar.expand": "Bentangkan bilah sisi",
  "library.teamSpace.comingSoon": "Fitur ini belum tersedia",
  "library.teamSpace.newMenu": "Baru di ruang tim",
  "library.teamSpace.unavailable": "Ruang tim akan segera hadir.",
  "library.title": "Pustaka",
  "library.type.doc": "Dokumen",
  "library.type.file": "Berkas",
  "library.type.sheet": "Lembar",
  "library.type.slides": "Slide",
  "library.unavailable": "Koneksi ini tidak menyediakan pustaka.",
  "library.ungrouped": "Tanpa grup",
  "library.upload.files": "Unggah berkas",
  "library.upload.folder": "Unggah folder",
  "library.uploadAndImport": "Unggah & impor",
  "library.visualize.started": "Tugas visualisasi dibuat",
  "library.visualize.unavailable": "Visualkan belum tersedia",
  "locale.switchLanguage": "Ganti bahasa",
  "login.apiKey.cancel": "Batal",
  "login.apiKey.continue": "Lanjutkan",
  "login.apiKey.emptyError": "Masukkan kunci API.",
  "login.apiKey.getApiKey": "Dapatkan kunci API",
  "login.apiKey.placeholder": "Masukkan kunci API",
  "login.apiKey.providerLabel": "Penyedia kunci API",
  "login.apiKey.providerLoading": "Memuat penyedia…",
  "login.apiKey.providerMissingError":
    "Konfigurasi penyedia bawaan untuk {provider} tidak ditemukan. Coba lagi nanti.",
  "login.apiKey.saveError": "Gagal menyimpan kunci API: {error}",
  "login.apiKey.skipError": "Gagal melewati penyiapan kunci API: {error}",
  "login.apiKey.title": "Kunci API",
  "login.description": "Masuk ke Z.AI untuk mulai menggunakan Quin",
  "login.expired.action": "Masuk lagi",
  "login.expired.description":
    "Untuk menjaga keamanan akun Anda, silakan masuk lagi.",
  "login.expired.restart": "Konfirmasi dan mulai ulang",
  "login.expired.title": "Sesi Anda telah kedaluwarsa",
  "login.oauth.activeProviderHint":
    "Penyedia yang aktif saat ini: {provider}. Jika Anda masuk lagi, identitas saat ini akan diganti.",
  "login.oauth.button": "Lanjutkan dengan {provider}",
  "login.oauth.button.bigmodel": "Hubungkan ke BigModel",
  "login.oauth.button.zai": "Hubungkan ke Z.ai",
  "login.oauth.cancel": "Batal",
  "login.oauth.loadingProviders": "Memuat penyedia akun...",
  "login.oauth.loginFailure": "Gagal masuk. Coba lagi",
  "login.oauth.regionTag.bigmodel": "CN",
  "login.oauth.regionTag.zai": "Global",
  "login.oauth.retry": "Coba masuk lagi",
  "login.oauth.waiting": "Menunggu autentikasi dari {provider}...",
  "login.selfHosted.connect": "Hubungkan instans mandiri",
  "login.selfHosted.waiting":
    "Browser terbuka — selesaikan masuk di sana; kredensial instans ini disimpan otomatis.",
  "login.skip": "Lewati untuk saat ini",
  "login.title": "Selamat datang di Quin",
  "login.useApiKey": "Gunakan kunci API",
  "logout.confirm.cancel": "Batal",
  "logout.confirm.descriptionDefault":
    "Aplikasi akan dimulai ulang setelah koneksi diputus. Anda perlu menghubungkan kembali akun Anda.",
  "logout.confirm.descriptionWithRunningSessions":
    "{count} sesi sedang berjalan. Memutuskan koneksi akan menghentikan sesi tersebut dan memulai ulang aplikasi.",
  "logout.confirm.ok": "Putuskan koneksi dan mulai ulang",
  "logout.confirm.title": "Putuskan koneksi dan mulai ulang Quin?",
  "manualClaimPlan.banner.aria": "Paket uji coba yang dapat diklaim",
  "manualClaimPlan.banner.bonus": "bonus",
  "manualClaimPlan.banner.claim": "Klaim",
  "manualClaimPlan.banner.close": "Tutup penawaran",
  "manualClaimPlan.banner.dismissConfirm.claim": "Klaim sekarang",
  "manualClaimPlan.banner.dismissConfirm.close": "Tetap tutup",
  "manualClaimPlan.banner.dismissConfirm.description":
    "Kesempatan klaim untuk penawaran ini terbatas. Jika Anda menutupnya, Anda mungkin melewatkan kesempatan ini. Apakah Anda ingin mengklaimnya sekarang?",
  "manualClaimPlan.banner.dismissConfirm.title":
    "Anda akan melewatkan kesempatan klaim",
  "manualClaimPlan.banner.period.daily": "Harian",
  "manualClaimPlan.banner.period.oneTime": "Satu kali",
  "manualClaimPlan.banner.subtitle.daily": "Bonus harian {model}",
  "manualClaimPlan.banner.subtitle.oneTime": "Bonus satu kali {model}",
  "manualClaimPlan.banner.tag": "Penawaran terbatas",
  "manualClaimPlan.banner.unit.tokens": "TOKEN",
  "manualClaimPlan.claim.dialog.acknowledge": "Mengerti",
  "manualClaimPlan.claim.dialog.confirm": "Mulai gunakan",
  "manualClaimPlan.claim.dialog.endsAt": "Berlaku hingga",
  "manualClaimPlan.claim.dialog.modelSettings": "Lihat paket",
  "manualClaimPlan.claim.dialog.replay": "Putar ulang animasi tiket",
  "manualClaimPlan.claim.dialog.startsAt": "Mulai",
  "manualClaimPlan.claim.failure.alreadyClaimed":
    "Anda sudah mengklaim paket ini.",
  "manualClaimPlan.claim.failure.generic":
    "Klaim gagal. Silakan coba lagi nanti.",
  "manualClaimPlan.claim.failure.ineligible":
    "Akun atau versi aplikasi Anda tidak memenuhi syarat untuk penawaran ini.",
  "manualClaimPlan.claim.failure.invalidRequest":
    "Permintaan klaim tidak valid. Segarkan dan coba lagi.",
  "manualClaimPlan.claim.failure.loginRequired":
    "Masuk terlebih dahulu sebelum mengklaim paket ini.",
  "manualClaimPlan.claim.failure.notFound": "Paket ini tidak ada.",
  "manualClaimPlan.claim.failure.quotaExhausted":
    "Kuota klaim hari ini telah habis.",
  "manualClaimPlan.claim.failure.quotaExhausted.nextTime":
    "Kuota klaim hari ini telah habis. Silakan kembali lain waktu.",
  "manualClaimPlan.claim.failure.quotaExhausted.tomorrow":
    "Kuota klaim hari ini telah habis. Silakan coba lagi besok.",
  "manualClaimPlan.claim.failure.title": "Klaim gagal",
  "manualClaimPlan.claim.failure.unavailable":
    "Penawaran ini telah berakhir atau tidak tersedia.",
  "manualClaimPlan.claim.share.actionFailed":
    "Gagal membagikan. Silakan coba lagi.",
  "manualClaimPlan.claim.share.close": "Tutup berbagi",
  "manualClaimPlan.claim.share.copyImage": "Salin gambar",
  "manualClaimPlan.claim.share.copyImageSucceeded": "Gambar disalin",
  "manualClaimPlan.claim.share.copyText": "Salin teks",
  "manualClaimPlan.claim.share.copyTextSucceeded": "Teks disalin",
  "manualClaimPlan.claim.share.getImage": "Dapatkan gambar",
  "manualClaimPlan.claim.share.label": "Salin & bagikan",
  "manualClaimPlan.claim.share.saveImage": "Simpan gambar",
  "manualClaimPlan.claim.share.twitterText":
    "Saya mengklaim {subtitle} di Quin. Unduh dan instal Quin untuk mengklaim milik Anda. https://www.quinwork.com",
  "manualClaimPlan.claim.share.twitterTextLabel": "Teks postingan Twitter/X",
  "manualClaimPlan.claim.startUsingUnavailable":
    "Start Plan belum siap. Pengaturan model Anda tidak diubah; segarkan dan coba lagi nanti.",
  "manualClaimPlan.claim.success.description": "Start Plan siap digunakan.",
  "manualClaimPlan.claim.success.description.prefix": "",
  "manualClaimPlan.claim.success.description.suffix": " siap digunakan.",
  "manualClaimPlan.claim.success.pending.description.afterTime": ".",
  "manualClaimPlan.claim.success.pending.description.beforeTime":
    " akan tersedia pada ",
  "manualClaimPlan.claim.success.pending.description.prefix": "",
  "manualClaimPlan.claim.success.title": "Anda kini memiliki akses ke {plan}",
  "manualClaimPlan.claim.ticket.benefit": "{model} {amount} {unit}",
  "manualClaimPlan.claim.ticket.benefit.daily":
    "{model} {amount} {unit} harian",
  "markdownImage.download": "Unduh gambar",
  "markdownImage.downloadFailed": "Gagal mengunduh gambar",
  "markdownImage.downloadStarted": "Pengunduhan gambar dimulai",
  "markdownImage.downloadSucceeded": "Gambar disimpan ke {path}",
  "markdownImage.next": "Gambar berikutnya",
  "markdownImage.previous": "Gambar sebelumnya",
  "markdownImage.zoomIn": "Perbesar",
  "markdownImage.zoomOut": "Perkecil",
  "markdownTable.collapseScrollMode": "Ciutkan area gulir tabel",
  "markdownTable.copyFailed": "Gagal menyalin tabel: {error}",
  "markdownTable.copyMarkdown": "Salin Markdown",
  "markdownTable.copySucceeded": "Tabel Markdown berhasil disalin",
  "markdownTable.downloadCsv": "Unduh CSV",
  "markdownTable.downloadFailed": "Gagal mengunduh tabel",
  "markdownTable.expandScrollMode": "Perluas area gulir tabel",
  "markdownTable.openPreview": "Pratinjau tabel",
  "markdownTable.previewDescription":
    "Tinjau tabel dalam tampilan yang lebih besar dan dapat digulir.",
  "markdownTable.previewTitle": "Pratinjau tabel",
  "marketingTouch.failed": "Tindakan gagal. Silakan coba lagi nanti.",
  "marketingTouch.idle": "Siap",
  "marketingTouch.preparing": "Berhasil. Menyiapkan hasil…",
  "marketingTouch.submitting": "Memproses…",
  "marketingTouch.succeeded": "Tindakan berhasil",
  "marketingTouch.uncertain":
    "Hasil tidak dapat dikonfirmasi. Periksa manfaat Anda nanti. Tindakan ini tidak akan dicoba ulang pada sesi ini untuk menghindari pengiriman ganda.",
  "marketingTouch.verifying": "Memverifikasi…",
  "mode.acceptEdits": "Terima perubahan",
  "mode.default": "Default",
  "mode.description.glm.build": "Minta konfirmasi sebelum mengubah file.",
  "mode.description.glm.default": "Gunakan pengaturan konfirmasi default.",
  "mode.description.glm.edit": "Edit file secara otomatis.",
  "mode.description.glm.guarded": "Minta konfirmasi jika ada risiko",
  "mode.description.glm.plan": "Susun rencana sebelum mengedit.",
  "mode.description.glm.yolo": "Jalankan dengan lebih sedikit konfirmasi.",
  "mode.label.glm.build": "Minta konfirmasi sebelum mengubah",
  "mode.label.glm.default": "Default",
  "mode.label.glm.edit": "Edit otomatis",
  "mode.label.glm.guarded": "Mode otonom",
  "mode.label.glm.plan": "Mode perencanaan",
  "mode.label.glm.yolo": "Akses penuh",
  "mode.plan": "Rencana",
  "mode.yoloConfirmation.acknowledgement":
    "Saya memahami risikonya dan bertanggung jawab atas keamanan data saya.",
  "mode.yoloConfirmation.commands": "Perintah terminal",
  "mode.yoloConfirmation.commands.description":
    "Menjalankan perintah, memasang perangkat lunak, atau mengubah pengaturan sistem.",
  "mode.yoloConfirmation.confirm": "Konfirmasi",
  "mode.yoloConfirmation.description":
    "Tugas dapat melakukan tindakan berikut tanpa meminta persetujuan Anda setiap kali.",
  "mode.yoloConfirmation.files": "File dan folder",
  "mode.yoloConfirmation.files.description":
    "Membaca, membuat, mengubah, dan menghapus file yang dapat diakses.",
  "mode.yoloConfirmation.network": "Jaringan dan aplikasi",
  "mode.yoloConfirmation.network.description":
    "Mengakses jaringan, mengirim data, dan menggunakan aplikasi yang terhubung.",
  "mode.yoloConfirmation.risk":
    "Tindakan ini dapat menyebabkan kehilangan atau kebocoran data. Aktifkan hanya untuk tugas yang Anda percayai. Anda dapat beralih ke mode izin lain kapan saja.",
  "mode.yoloConfirmation.title": "Aktifkan akses penuh?",
  "model.capability.vision": "Visi",
  "modelSelection.invalidated.fallback":
    "Model yang sebelumnya dipilih sudah tidak tersedia. Model kini beralih ke model default saat ini. Periksa pilihan ini sebelum melanjutkan.",
  "modelSelection.invalidated.reselect":
    "Model yang sebelumnya dipilih sudah tidak tersedia. Pilih kembali model.",
  "modelTrajectory.attempt": "Percobaan {attempt}",
  "modelTrajectory.close": "Tutup",
  "modelTrajectory.collapse": "Ciutkan",
  "modelTrajectory.collapseAll": "Ciutkan semua",
  "modelTrajectory.collapseContent": "Ciutkan",
  "modelTrajectory.copyContent": "Salin konten",
  "modelTrajectory.customExpansion": "Atur bagian yang diperluas",
  "modelTrajectory.empty":
    "Belum ada panggilan model yang tercatat (hanya Quin Agent yang menulis model-io)",
  "modelTrajectory.error": "Gagal memuat jejak panggilan",
  "modelTrajectory.expand": "Perluas",
  "modelTrajectory.expandAll": "Perluas semua",
  "modelTrajectory.finish.contentFilter": "Konten disaring",
  "modelTrajectory.finish.length": "Batas panjang tercapai",
  "modelTrajectory.finish.stop": "Berhenti",
  "modelTrajectory.finish.toolCalls": "Panggilan alat",
  "modelTrajectory.inputSection": "Masukan",
  "modelTrajectory.loading": "Memuat jejak panggilan…",
  "modelTrajectory.message": "Pesan",
  "modelTrajectory.openSourceDirectory": "Buka folder sumber",
  "modelTrajectory.outputSection": "Keluaran",
  "modelTrajectory.reasoning": "Penalaran",
  "modelTrajectory.refresh": "Segarkan",
  "modelTrajectory.role.assistant": "Asisten",
  "modelTrajectory.role.system": "Sistem",
  "modelTrajectory.role.tool": "Hasil alat",
  "modelTrajectory.role.user": "Pengguna",
  "modelTrajectory.search": "Cari dalam jejak panggilan",
  "modelTrajectory.searchClose": "Tutup pencarian",
  "modelTrajectory.searchNext": "Hasil berikutnya",
  "modelTrajectory.searchPlaceholder": "Cari isi jejak panggilan…",
  "modelTrajectory.searchPrevious": "Hasil sebelumnya",
  "modelTrajectory.showAll": "Perluas",
  "modelTrajectory.source.compact": "Pemadatan konteks",
  "modelTrajectory.source.main": "Sesi utama",
  "modelTrajectory.source.promptEnhance": "Penyempurnaan prompt",
  "modelTrajectory.source.sessionTitle": "Pembuatan judul",
  "modelTrajectory.source.sidecar": "Sidecar",
  "modelTrajectory.source.subagent": "Subagen",
  "modelTrajectory.source.targetCompletion": "Pemeriksaan tujuan",
  "modelTrajectory.source.unknown": "Sumber tidak diketahui",
  "modelTrajectory.summaryCalls": "{count} panggilan",
  "modelTrajectory.summaryTokens": "Total penggunaan token",
  "modelTrajectory.title": "Jejak panggilan model",
  "modelTrajectory.toolCall": "Panggilan alat",
  "modelTrajectory.toolId": "ID",
  "modelTrajectory.toolInput": "Masukan",
  "modelTrajectory.toolOutput": "Keluaran",
  "modelTrajectory.toolResult": "Hasil alat",
  "modelTrajectory.truncatedNotice":
    "Terlalu banyak catatan. Hanya panggilan terbaru yang ditampilkan",
  "modelTrajectory.usage.input": "input {count}",
  "modelTrajectory.usage.output": "output {count}",
  "newTab.filesPlaceholder": "Cari berkas",
  "newTab.loading": "Mencari berkas…",
  "newTab.noRecent": "Belum ada situs yang baru dibuka",
  "newTab.noResults": "Tidak ada hasil",
  "newTab.open": "Buka",
  "newTab.openWebsite": "Buka situs web",
  "newTab.recent": "Baru dibuka",
  "newTab.remove": "Hapus dari terkini",
  "newTab.results": "Hasil pencarian",
  "newTab.retry": "Coba lagi",
  "newTab.searchError": "Berkas tidak dapat dicari",
  "newTab.searchPlaceholder": "Cari berkas atau masukkan URL",
  "newTab.showLess": "Tampilkan lebih sedikit",
  "newTab.showMore": "Tampilkan lebih banyak",
  "newTab.unavailable": "Tidak tersedia di lingkungan ini",
  "notification.command": "Perintah: {command}",
  "notification.completed": "Tugas selesai",
  "notification.completedBody": "Tugas selesai",
  "notification.error": "Terjadi kesalahan pada tugas",
  "notification.file": "File: {paths}",
  "notification.inputRequired": "Tanggapan Anda diperlukan",
  "notification.permissionRequired": "Konfirmasi Anda diperlukan",
  "notification.planApprovalBody": "Tinjau rencana untuk melanjutkan.",
  "notification.planApprovalRequired": "Rencana menunggu persetujuan",
  "notification.taskWaiting": "Tugas menunggu konfirmasi Anda",
  "notification.taskWithTitle": "Tugas: {title}",
  "occupationOnboarding.accounting": "Akuntansi / Audit / Pajak",
  "occupationOnboarding.back": "Kembali",
  "occupationOnboarding.coding": "Mode coding",
  "occupationOnboarding.codingDescription":
    "Saya ingin melihat kode, output perintah, dan detail perubahan di sepanjang proses pengembangan.",
  "occupationOnboarding.continue": "Berikutnya",
  "occupationOnboarding.creator": "Media / Pembuatan Konten",
  "occupationOnboarding.description":
    "Pilih yang paling sesuai dengan pekerjaan sehari-hari Anda.",
  "occupationOnboarding.design": "UI / UX / Desain Visual",
  "occupationOnboarding.developer": "Perangkat Lunak / Data / AI",
  "occupationOnboarding.error": "Gagal menyimpan. Silakan coba lagi.",
  "occupationOnboarding.finance": "Keuangan / Akuntansi / Konsultasi",
  "occupationOnboarding.heroDescription":
    "Selesaikan tujuan kompleks dengan banyak agen.\nTetap memegang kendali, di mana pun Anda berada.",
  "occupationOnboarding.heroTitle": "Sederhana, Cepat, Siap Vibe!",
  "occupationOnboarding.independent": "Wirausaha / Freelance / OPC",
  "occupationOnboarding.infrastructure": "QA / Operasional / Keamanan",
  "occupationOnboarding.legal": "Hukum / Administrasi / SDM",
  "occupationOnboarding.marketing": "Pemasaran / Merek / PR",
  "occupationOnboarding.memory": "Aktifkan Memori Workspace",
  "occupationOnboarding.memoryDescription":
    "Biarkan Quin mengingat preferensi dan konteks kerja Anda.",
  "occupationOnboarding.migration": "Migrasikan percakapan",
  "occupationOnboarding.migrationDescription":
    "Migrasikan riwayat percakapan dari Claude Code",
  "occupationOnboarding.modeDescription":
    "Bagaimana Anda ingin Quin menampilkan proses kerjanya?",
  "occupationOnboarding.modeTitle": "Pilih mode UI Anda",
  "occupationOnboarding.office": "Profesional kantor",
  "occupationOnboarding.officeMode": "Mode kantor",
  "occupationOnboarding.officeModeDescription":
    "Saya fokus pada progres dan hasil tugas, tanpa perlu melihat kode, output perintah, atau detail teknis lainnya.",
  "occupationOnboarding.operations":
    "Operasional / Perdagangan / Layanan Pelanggan",
  "occupationOnboarding.other": "Profesi lainnya",
  "occupationOnboarding.preferences": "Personalisasi asisten kerja Anda",
  "occupationOnboarding.preferencesDescription":
    "Pilih fitur yang ingin diaktifkan.",
  "occupationOnboarding.product": "Produk / Proyek / Solusi",
  "occupationOnboarding.saving": "Menyimpan…",
  "occupationOnboarding.skip": "Lewati",
  "occupationOnboarding.start": "Mulai",
  "occupationOnboarding.stepMode": "Mode UI",
  "occupationOnboarding.stepPreferences": "Preferensi",
  "occupationOnboarding.stepRole": "Pekerjaan Anda",
  "occupationOnboarding.student": "Pelajar / Pengajar / Riset",
  "occupationOnboarding.suggestions": "Aktifkan saran tugas proaktif",
  "occupationOnboarding.suggestionsDescription":
    "Tampilkan saran di percakapan baru. Klik untuk mengisi kolom input.",
  "occupationOnboarding.suggestionsHeading": "Saran tugas",
  "occupationOnboarding.title": "Apa pekerjaan Anda?",
  "offPeak.action.cancel": "Batalkan tugas",
  "offPeak.action.continue": "Lanjutkan",
  "offPeak.action.continueHint":
    "Jika tiket antrean sudah kedaluwarsa, pilih “Lanjutkan” untuk memasukkan kembali tugas ke akhir antrean.",
  "offPeak.action.pause": "Jeda",
  "offPeak.action.pauseHint":
    "Tugas yang dijeda melebihi batas waktu tunggu antrean akan dimasukkan kembali ke antrean",
  "offPeak.badge.pausedPosition": "#{position} Dijeda",
  "offPeak.badge.queuePosition": "#{position} dalam antrean",
  "offPeak.boundSession.hint":
    "Tugas berjalan di sesi tersebut. Jika Anda menghentikan sesi saat tugas masih berjalan, tugas akan dibatalkan.",
  "offPeak.boundSession.label": "Berjalan di sesi: {title}",
  "offPeak.cancel.description":
    "“{title}” akan berhenti. Perubahan yang telah dibuat pada file akan tetap tersimpan.",
  "offPeak.cancel.title": "Batalkan tugas waktu senggang?",
  "offPeak.chatCreated.boundHint": "Berjalan di sesi ini",
  "offPeak.chatCreated.defaultTitle": "Tugas waktu senggang",
  "offPeak.chatCreated.open": "Buka tugas waktu senggang",
  "offPeak.chatCreated.queued": "Masuk antrean komputasi waktu senggang",
  "offPeak.chatCreated.queuedAt": "Antrean ke-{position}",
  "offPeak.create.availabilityUnavailable":
    "Gagal memverifikasi ketersediaan. Segarkan dan coba lagi.",
  "offPeak.create.codingPlanOnly": "Khusus pengguna Coding Plan",
  "offPeak.create.codingPlanToast":
    "Tugas waktu senggang hanya tersedia untuk pelanggan Coding Plan.",
  "offPeak.create.defaultTitle": "Tanpa judul",
  "offPeak.create.limitReachedAt":
    "Batas penggunaan gratis tercapai. Anda dapat membuat tugas lain dalam {time}.",
  "offPeak.create.remaining.hours": "{hours} jam",
  "offPeak.create.remaining.hoursMinutes": "{hours} jam {minutes} menit",
  "offPeak.create.remaining.lessThanMinute": "kurang dari 1 menit",
  "offPeak.create.remaining.minutes": "{minutes} menit",
  "offPeak.create.submit": "Buat tugas waktu senggang",
  "offPeak.create.subtitle":
    "Atur instruksi dan cara tugas ini dijalankan pada waktu senggang.",
  "offPeak.create.title": "Tugas waktu senggang baru",
  "offPeak.createButton": "Buat tugas waktu senggang",
  "offPeak.delete.confirm": "Hapus tugas waktu senggang",
  "offPeak.delete.description":
    "Tindakan ini tidak dapat diurungkan. Jika tugas sedang mengantre atau berjalan, tugas akan segera dihentikan.",
  "offPeak.delete.title": "Hapus tugas waktu senggang ini?",
  "offPeak.discard.confirm": "Buang",
  "offPeak.discard.description":
    "Perubahan Anda pada tugas waktu senggang ini akan hilang.",
  "offPeak.discard.title": "Buang draf tugas waktu senggang?",
  "offPeak.edit.peakHoursWarning":
    "Tugas ini berjalan pada jam sibuk sehingga mungkin terjadi kesalahan.",
  "offPeak.edit.save": "Simpan",
  "offPeak.edit.subtitle":
    "Perbarui instruksi dan cara tugas ini dijalankan pada waktu senggang.",
  "offPeak.edit.title": "Edit tugas waktu senggang",
  "offPeak.error.generic":
    "Gagal melakukan tindakan pada tugas waktu senggang.",
  "offPeak.error.quota": "Batas penggunaan gratis tercapai. Coba lagi nanti.",
  "offPeak.error.unavailable":
    "Layanan tugas waktu senggang untuk sementara tidak tersedia. Coba lagi nanti.",
  "offPeak.form.fullAccessHint":
    "Ubah izin menjadi Akses penuh untuk mengurangi risiko tugas gagal",
  "offPeak.form.instructionsLabel": "Instruksi",
  "offPeak.form.instructionsPlaceholder":
    "Jelaskan tugas yang dapat dikerjakan Quin di latar belakang, termasuk hasil yang diharapkan dan batasan yang berlaku…",
  "offPeak.form.keepAwakeHint":
    "Cegah komputer masuk mode tidur saat tidak digunakan. Pengaturan ini berlaku untuk seluruh aplikasi desktop dan juga tersedia di Pengaturan → Umum.",
  "offPeak.form.keepAwakeLabel": "Jaga agar komputer tetap aktif",
  "offPeak.form.modelLabel": "Model",
  "offPeak.form.permissionWarning":
    "Tugas waktu senggang berjalan tanpa pengawasan. Jika ada tindakan yang memerlukan konfirmasi, tugas akan dijeda sampai Anda merespons.",
  "offPeak.form.soonestAvailable": "Waktu paling awal yang tersedia",
  "offPeak.form.titleLabel": "Judul tugas",
  "offPeak.form.titlePlaceholder": "Mis. refaktor setiap malam",
  "offPeak.goToSession": "Buka sesi",
  "offPeak.history.col.instructions": "Instruksi",
  "offPeak.history.delete": "Hapus riwayat",
  "offPeak.history.durationMinutes": "{count} menit",
  "offPeak.history.empty": "Belum ada riwayat.",
  "offPeak.keepAwakeBanner":
    "Cegah komputer masuk mode tidur selama sesi percakapan Quin berlangsung.",
  "offPeak.list.empty":
    "Belum ada tugas waktu senggang. Buat tugas agar dapat dijalankan di luar jam sibuk tanpa biaya tambahan.",
  "offPeak.modelSelection.repairRequired":
    "Konfigurasi model perlu diperbarui. Pilih kembali model, lalu simpan.",
  "offPeak.nav.listUnavailable":
    "Gagal memuat daftar tugas waktu senggang. Segarkan dan coba lagi.",
  "offPeak.newTask.bannerText":
    "Fitur baru untuk pelanggan: Buat “Tugas waktu senggang”. Kami akan menyelesaikan tugas yang Anda berikan secara gratis saat kapasitas komputasi berlebih.",
  "offPeak.newTask.bannerTipText":
    "Fitur ini khusus untuk pelanggan dan tidak menggunakan kuota paket langganan Anda.",
  "offPeak.newTask.carousel.goToSlide":
    "Buka templat tugas waktu senggang ke-{index}",
  "offPeak.newTask.template.customize.description":
    "Lewati templat dan langsung beri tahu agen apa yang ingin Anda lakukan.",
  "offPeak.newTask.template.customize.title": "Sesuaikan",
  "offPeak.notify.completed.body": "“{title}” berhasil diselesaikan.",
  "offPeak.notify.completed.title": "Tugas waktu senggang selesai",
  "offPeak.notify.failed.body": "“{title}” berhenti karena terjadi kesalahan.",
  "offPeak.notify.failed.title": "Tugas waktu senggang gagal",
  "offPeak.sectionTitle": "Tugas waktu senggang",
  "offPeak.sidebar.groupTitle": "Tugas waktu senggang",
  "offPeak.status.cancelled": "Dibatalkan",
  "offPeak.status.completed": "Berhasil",
  "offPeak.status.failed": "Gagal",
  "offPeak.status.paused": "Dijeda",
  "offPeak.status.queued": "Menunggu kapasitas komputasi senggang",
  "offPeak.status.running": "Sedang berjalan",
  "offPeak.tab.history": "Riwayat",
  "offPeak.tab.settings": "Pengaturan",
  "offPeak.tabs.idle": "Tugas waktu senggang",
  "offPeak.tabs.scheduled": "Tugas terjadwal",
  "offPeak.templates.sectionTitle": "Templat tugas waktu senggang",
  "offPeak.thought.enabled": "Diaktifkan",
  "offPeak.thought.high": "Tinggi",
  "offPeak.thought.low": "Rendah",
  "offPeak.thought.max": "Maksimum",
  "offPeak.thought.nothink": "Tanpa penalaran",
  "offPeak.thought.off": "Nonaktif",
  "onboarding.action.beginMigration": "Mulai migrasi",
  "onboarding.action.continue": "Lanjutkan",
  "onboarding.agentSettings.categoryToggleAllAria":
    "Pilih atau batalkan pilihan {category} untuk semua agen",
  "onboarding.agentSettings.empty":
    "Saat ini tidak ada yang dapat diimpor. Pindai lagi atau lanjutkan tanpa migrasi.",
  "onboarding.agentSettings.providersToggleAllAria":
    "Pilih atau batalkan pilihan penyedia model untuk semua agen",
  "onboarding.agentsFile.confirmAction": "Timpa dan migrasikan",
  "onboarding.agentsFile.confirmDescription":
    "Quin akan menyalin {source} ke {target}.\nJika file tujuan sudah ada, konfigurasi AGENTS default Quin akan ditimpa.",
  "onboarding.agentsFile.confirmTitle": "Timpa AGENTS.md default?",
  "onboarding.agentsFile.copyTitle": "Salin CLAUDE.md ke AGENTS.md",
  "onboarding.agentsFile.error":
    "Gagal memeriksa status migrasi AGENTS.md: {error}",
  "onboarding.agentsFile.loading": "Memeriksa...",
  "onboarding.agentsFile.missingSource":
    "File ~/.claude/CLAUDE.md tidak ditemukan, sehingga memori pengguna Claude tidak dapat dimigrasikan.",
  "onboarding.agentsFile.sourceLabel": "Sumber",
  "onboarding.agentsFile.targetLabel": "Tujuan",
  "onboarding.dialog.description": "Pilih cara memulai sesi pertama Anda.",
  "onboarding.dialog.title": "Selamat datang di Quin Work",
  "onboarding.entry.back": "Kembali",
  "onboarding.entry.baseUrl": "Alamat perusahaan",
  "onboarding.entry.baseUrlPlaceholder": "https://team.example.com",
  "onboarding.entry.brandSubtitle": "Ruang kerja agen untuk perusahaan",
  "onboarding.entry.credentialHint":
    "Kredensial hanya dipakai untuk instans perusahaan ini; kata sandi tidak disimpan di perangkat ini.",
  "onboarding.entry.description":
    "Mode personal sepenuhnya berjalan di perangkat ini. Mode perusahaan terhubung ke layanan perusahaan Anda dan mengikuti kebijakan administrator.",
  "onboarding.entry.enterprise": "Perusahaan",
  "onboarding.entry.enterpriseDescription":
    "Hubungkan ke layanan perusahaan Anda untuk akun, pengetahuan, keterampilan, dan kolaborasi tim.",
  "onboarding.entry.enterpriseFormDescription":
    "Masukkan alamat layanan dan detail akun yang diberikan perusahaan Anda.",
  "onboarding.entry.enterpriseTitle": "Hubungkan ke perusahaan",
  "onboarding.entry.eyebrow": "Jalan pertama",
  "onboarding.entry.hidePassword": "Sembunyikan kata sandi",
  "onboarding.entry.invalidCredentials": "Akun atau kata sandi salah.",
  "onboarding.entry.invalidUrl":
    "Masukkan alamat perusahaan http:// atau https:// yang valid.",
  "onboarding.entry.loggingIn": "Menghubungkan…",
  "onboarding.entry.login": "Masuk ke ruang kerja",
  "onboarding.entry.password": "Kata sandi",
  "onboarding.entry.passwordPlaceholder": "Masukkan kata sandi perusahaan Anda",
  "onboarding.entry.personal": "Personal",
  "onboarding.entry.personalDescription":
    "Tidak perlu akun perusahaan. Ruang kerja, sesi, dan pengaturan model tetap di perangkat ini.",
  "onboarding.entry.privacyHint":
    "Berkas dan sesi personal tetap di perangkat ini. Permintaan jaringan hanya terjadi saat Anda memakai fitur cloud.",
  "onboarding.entry.rateLimited": "Terlalu banyak percobaan. Coba lagi nanti.",
  "onboarding.entry.required":
    "Masukkan alamat perusahaan, akun, dan kata sandi.",
  "onboarding.entry.showPassword": "Tampilkan kata sandi",
  "onboarding.entry.title": "Pilih cara bekerja",
  "onboarding.entry.unreachable":
    "Layanan perusahaan tidak dapat dihubungi. Periksa alamat dan jaringan.",
  "onboarding.entry.username": "Akun",
  "onboarding.entry.usernamePlaceholder": "Email atau nama pengguna",
  "onboarding.finish.currentAgentsFile": "Sedang memigrasikan AGENTS.md",
  "onboarding.finish.currentSettings": "Sedang mengimpor pengaturan agen",
  "onboarding.finish.currentWorkspace":
    "Sedang memigrasikan sesi dari {workspace}",
  "onboarding.finish.done": "Migrasi selesai",
  "onboarding.finish.ready":
    "Tinjau item yang telah diimpor sebelum melanjutkan.",
  "onboarding.finish.summary.agentsFile": "AGENTS.md",
  "onboarding.finish.summary.label.failed": "Gagal",
  "onboarding.finish.summary.label.imported": "Diimpor",
  "onboarding.finish.summary.label.skipped": "Dilewati",
  "onboarding.finish.summary.sessions": "Migrasi sesi",
  "onboarding.finish.summary.sessions.detail":
    "{imported} diimpor, {skipped} dilewati, {failed} gagal.",
  "onboarding.finish.summary.settings": "Impor pengaturan",
  "onboarding.finish.summary.settings.detail":
    "{imported} diimpor, {skipped} dilewati, {failed} gagal.",
  "onboarding.footer.helper":
    "Anda dapat melewati panduan ini kapan saja dan melanjutkan migrasi nanti melalui Pengaturan.",
  "onboarding.footer.selection": "{count} item dipilih",
  "onboarding.footer.workspaceSelection": "{count} workspace dipilih",
  "onboarding.migration.confirmCloseConfirm": "Tetap tutup",
  "onboarding.migration.confirmCloseDescription":
    "Migrasi riwayat masih berlangsung. Jika ditutup sekarang, proses impor akan terhenti. Tetap tutup?",
  "onboarding.migration.confirmCloseTitle": "Migrasi masih berlangsung",
  "onboarding.migration.progress": "Sedang memigrasikan... {progress}%",
  "onboarding.migration.ready": "Menyiapkan rencana migrasi...",
  "onboarding.sessions.chooseWorkspace": "Pilih workspace",
  "onboarding.sessions.count": "{count} sesi",
  "onboarding.sessions.empty":
    "Belum ada workspace. Pindai riwayat lokal, lalu pilih workspace yang ingin dimigrasikan.",
  "onboarding.sessions.unlimited": "Tanpa batas",
  "onboarding.step.agentSettings": "Pengaturan agen",
  "onboarding.step.agentsFile": "AGENTS.md",
  "onboarding.step.commandsImport": "Perintah",
  "onboarding.step.legacyImport": "Impor data lama",
  "onboarding.step.mcpImport": "Server MCP",
  "onboarding.step.migration": "Migrasi",
  "onboarding.step.pluginsImport": "Plugin",
  "onboarding.step.session": "Sesi",
  "onboarding.step.skillsImport": "Skill",
  "onboarding.stepDescription.agentSettings":
    "Pilih agen yang penyedia modelnya ingin Anda impor.",
  "onboarding.stepDescription.commandsImport":
    "Impor perintah yang dipilih dari agen eksternal sebelum migrasi akhir.",
  "onboarding.stepDescription.legacyImport":
    "Sebelum migrasi akhir, salin sesi, indeks tugas, keterampilan, alur kerja, dan memori dari direktori data lama dalam satu langkah.",
  "onboarding.stepDescription.mcpImport":
    "Impor definisi server MCP yang dipilih dari konfigurasi agen eksternal.",
  "onboarding.stepDescription.migration":
    "Mulai migrasi, lalu tunggu hingga Quin selesai mengimpor item pilihan Anda.",
  "onboarding.stepDescription.pluginsImport":
    "Impor plugin yang dipilih dari agen eksternal sebelum migrasi akhir.",
  "onboarding.stepDescription.session":
    "Tinjau hasil pemindaian, lalu pilih sesi dan workspace yang ingin dimigrasikan.",
  "onboarding.stepDescription.skillsImport":
    "Impor skill yang dipilih dari agen eksternal sebelum migrasi akhir.",
  "onboarding.welcome.eyebrow": "Penyiapan awal",
  "onboarding.welcome.helper":
    "Impor pengaturan alat yang sudah ada sekarang, atau lewati dan lakukan nanti dari Pengaturan.",
  "onboarding.welcome.migrate": "Panduan migrasi",
  "onboarding.welcome.start": "Mulai Quin Work",
  "onboarding.welcome.title": "Selamat datang di Quin Work",
  "onboarding.wizard.label": "Panduan migrasi",
  "personalization.customInstructions": "Instruksi khusus",
  "personalization.customInstructions.description":
    "Tetapkan beberapa aturan untuk Quin Work — berlaku untuk semua tugas",
  "personalization.customInstructions.placeholder":
    "mis. mulai dari kesimpulan…",
  "personalization.customInstructions.placeholderLabel": "Instruksi khusus",
  "personalization.greeting": "Memuat sapaan",
  "personalization.greeting.placeholder":
    "Satu kalimat ramah saat percakapan dimuat",
  "personalization.identity": "Penamaan & identitas",
  "personalization.identity.description":
    "Cara Quin Work menyapa Anda, dan namanya sendiri",
  "personalization.longTermMemory": "Memori jangka panjang Quin Work",
  "personalization.longTermMemory.placeholder":
    "Kosong — klik untuk menyunting",
  "personalization.persona": "Persona Quin Work",
  "personalization.persona.placeholder":
    "Jelaskan persona dan karakter Quin Work…",
  "personalization.replyStyle": "Gaya balasan",
  "personalization.replyStyle.description":
    "Pilih nada bawaan balasan Quin Work",
  "personalization.style.blunt": "Blak-blakan",
  "personalization.style.blunt.hint":
    "Ringkas, tanpa basa-basi, langsung ke inti",
  "personalization.style.coaching": "Pembimbing",
  "personalization.style.coaching.hint": "Memandu berpikir dengan pertanyaan",
  "personalization.style.default": "Bawaan",
  "personalization.style.default.hint": "Tanpa gaya khusus",
  "personalization.style.efficient": "Efisien",
  "personalization.style.efficient.hint": "Sedikit kata, banyak informasi",
  "personalization.style.friendly": "Ramah",
  "personalization.style.friendly.hint": "Hangat, mudah didekati, menyemangati",
  "personalization.style.imaginative": "Imajinatif",
  "personalization.style.imaginative.hint": "Kreatif, suka analogi",
  "personalization.style.professional": "Profesional",
  "personalization.style.professional.hint": "Jelas, akurat, dapat diandalkan",
  "personalization.style.sarcastic": "Sarkastik",
  "personalization.style.sarcastic.hint": "Cerdas menyindir, tidak menyakiti",
  "planTool.guidance.enterMode": "Mode perencanaan diaktifkan",
  "planTool.panel.badge": "Panel rencana",
  "planTool.panel.collapse": "Ciutkan rencana",
  "planTool.panel.copied": "Rencana disalin",
  "planTool.panel.copy": "Salin rencana",
  "planTool.panel.currentMode": "Mode {mode}",
  "planTool.panel.empty": "Belum ada langkah terstruktur.",
  "planTool.panel.expand": "Perluas rencana",
  "planTool.panel.modeActions": "Ganti mode",
  "planTool.panel.modeSwitchFailed": "Gagal mengganti mode: {message}",
  "planTool.panel.open": "Buka rencana di panel samping",
  "planTool.panel.planTab": "Rencana",
  "planTool.panel.rawTab": "Data mentah",
  "planTool.panel.syncing": "Menyinkronkan rencana…",
  "planTool.panel.viewFull": "Lihat rencana lengkap",
  "plugin.discovery.confirmTitle": "Rekomendasi plugin resmi",
  "plugin.discovery.enable": "Aktifkan",
  "plugin.discovery.enableInWorkspace": "Aktifkan di workspace ini",
  "plugin.discovery.install": "Instal",
  "plugin.discovery.installAndEnable": "Instal dan aktifkan di workspace ini",
  "plugin.discovery.official": "Marketplace resmi Quin",
  "plugin.discovery.responseFailed":
    "Tidak dapat mengirim pilihan Anda. Silakan coba lagi.",
  "plugin.discovery.skip": "Lewati",
  "plugin.discovery.userInstall":
    "Plugin yang diinstal disimpan untuk pengguna ini. Konfigurasi atau otorisasi mungkin masih diperlukan.",
  "plugin.discovery.workspaceEnable":
    "Aktifkan plugin ini di workspace saat ini.",
  "plugin.discovery.workspaceInstall":
    "Instal plugin dan aktifkan di workspace ini. Pengaturan workspace lain tidak berubah; konfigurasi atau otorisasi mungkin masih diperlukan.",
  "pluginCreator.add": "Tambah",
  "pluginCreator.addMarketplace": "Tambah marketplace plugin",
  "pluginCreator.create": "Buat plugin",
  "pluginCreator.unavailable":
    "Plugin Creator tidak tersedia. Periksa koneksi, lalu aktifkan atau pulihkan Plugin Creator di marketplace dan coba lagi.",
  "pluginUi.followUp.cancel": "Batal",
  "pluginUi.followUp.description":
    "Dari plugin {name}. Anda dapat mengedit pesan sebelum mengirimnya.",
  "pluginUi.followUp.send": "Kirim",
  "pluginUi.followUp.title": "Plugin ingin mengirim pesan atas nama Anda",
  "pluginUi.fromPlugin": "Dari plugin {name}",
  "pluginUi.loadFailed": "Gagal memuat antarmuka plugin.",
  "pluginUi.loading": "Memuat antarmuka plugin...",
  "pluginUi.modelContext.label": "Konteks plugin",
  "pluginUi.modelContext.remove": "Hapus konteks plugin",
  "pluginUi.openInSidePane": "Buka di panel samping",
  "pluginUi.openedInSidePane": "Dibuka di panel samping",
  "pluginUi.pin": "Biarkan tetap terbuka",
  "pluginUi.retry": "Muat ulang",
  "pluginUi.unpin": "Lepas sematan",
  "plugins.startupTimeout.notice":
    "Pemuatan plugin melewati batas waktu, jadi plugin tetap nonaktif pada peluncuran ini. Mulai ulang Quin Work untuk mencoba lagi.",
  "postUpdateReleaseNotes.acknowledge": "Mengerti",
  "postUpdateReleaseNotes.title": "Catatan rilis",
  "preinstalledTools.agentEnabled": "Agent menggunakan versi prainstal",
  "preinstalledTools.agentEnabledDescription":
    "Nonaktifkan agar Agent menggunakan {name} yang sudah terinstal di komputer ini.",
  "preinstalledTools.autoInstall": "Prainstal otomatis",
  "preinstalledTools.autoInstallDescription":
    "Siapkan alat di latar belakang saat Quin dijalankan. Menonaktifkannya akan menghentikan unduhan otomatis berikutnya. Alat yang sudah terinstal tetap dapat digunakan.",
  "preinstalledTools.cancel": "Batalkan unduhan",
  "preinstalledTools.commandFailed":
    "Operasi tidak dapat diselesaikan. Silakan coba lagi.",
  "preinstalledTools.currentInfo": "Saat ini menggunakan versi {current}.",
  "preinstalledTools.delete": "Hapus",
  "preinstalledTools.deleteAutoNotice":
    "Jika prainstal otomatis aktif, Quin akan mengunduhnya lagi saat dijalankan berikutnya.",
  "preinstalledTools.deleteCancel": "Batal",
  "preinstalledTools.deleteDescription":
    "Ini akan mengosongkan sekitar {size} GB ruang disk.",
  "preinstalledTools.deleteNotice.python":
    "Paket Python yang ditambahkan oleh Agent juga akan dihapus.",
  "preinstalledTools.deleteTitle": "Hapus {name}?",
  "preinstalledTools.deletionBlocked":
    "{name} sedang digunakan oleh Agent. Coba lagi nanti.",
  "preinstalledTools.description":
    "Alat-alat ini diinstal di komputer ini untuk tugas dokumen.",
  "preinstalledTools.download": "Unduh",
  "preinstalledTools.downloadInfo": "Mengunduh {loaded} / {total} MB",
  "preinstalledTools.entryOutOfSync":
    "Pengaturan Anda tersimpan tetapi belum berlaku. Silakan coba lagi.",
  "preinstalledTools.error.checksum":
    "File yang diunduh rusak. Silakan coba lagi.",
  "preinstalledTools.error.disk-space":
    "Ruang disk tidak cukup. Diperlukan sekitar {size} GB ruang kosong.",
  "preinstalledTools.error.extract": "Ekstraksi gagal. Silakan coba lagi.",
  "preinstalledTools.error.interrupted": "Unduhan terputus. Silakan coba lagi.",
  "preinstalledTools.error.network":
    "Tidak dapat terhubung ke server unduhan. Periksa pengaturan jaringan atau proxy Anda.",
  "preinstalledTools.error.runtime":
    "Alat tidak dapat dijalankan di komputer ini. Laporkan masalah melalui Bantuan → Ekspor log.",
  "preinstalledTools.error.unsupported": "Sistem ini belum didukung.",
  "preinstalledTools.loadFailed":
    "Alat prainstal tidak dapat dimulai. Mulai ulang Quin lalu coba lagi. Jika masalah berlanjut, laporkan melalui Bantuan → Ekspor log.",
  "preinstalledTools.loading": "Memuat…",
  "preinstalledTools.phase.checking": "Memeriksa apakah alat dapat dijalankan…",
  "preinstalledTools.phase.extracting": "Mengekstrak…",
  "preinstalledTools.phase.queued": "Menunggu alat lain selesai disiapkan…",
  "preinstalledTools.phase.verifying": "Memverifikasi file…",
  "preinstalledTools.purpose.libreoffice":
    "Untuk konversi dokumen ke PDF, konversi presentasi, dan penghitungan ulang rumus spreadsheet",
  "preinstalledTools.purpose.pandoc": "Membaca isi dokumen Word",
  "preinstalledTools.purpose.poppler":
    "Mengonversi halaman PDF menjadi gambar dan mengekstrak teks",
  "preinstalledTools.purpose.python":
    "Menjalankan skrip plugin dokumen dan menyediakan pustaka spreadsheet, Word, dan PDF",
  "preinstalledTools.purpose.qpdf":
    "Memisahkan, menggabungkan, mengenkripsi, dan memperbaiki file PDF",
  "preinstalledTools.readyInfo": "Versi {version} · {size} GB digunakan",
  "preinstalledTools.remoteNotice":
    "Workspace jarak jauh sedang terbuka. Dialog ini mengelola komputer ini dan tidak menginstal alat di perangkat jarak jauh.",
  "preinstalledTools.retry": "Coba lagi",
  "preinstalledTools.sizeInfo":
    "Unduhan sekitar {download} MB; {installed} GB setelah instalasi",
  "preinstalledTools.status.failed": "Persiapan gagal",
  "preinstalledTools.status.not-installed": "Belum terinstal",
  "preinstalledTools.status.preparing": "Menyiapkan",
  "preinstalledTools.status.ready": "Siap",
  "preinstalledTools.status.update-available": "Pembaruan tersedia",
  "preinstalledTools.title": "Alat prainstal",
  "preinstalledTools.unavailable": "Versi ini belum menyediakan alat ini.",
  "preinstalledTools.update": "Perbarui",
  "preinstalledTools.updateInfo":
    "Saat ini menggunakan versi {current}. Versi {version} memerlukan unduhan sekitar {download} MB dan {installed} GB untuk instalasi.",
  "preview.image.actions": "Tindakan gambar",
  "preview.image.addFailed":
    "Tidak dapat menambahkan gambar. Buka chat yang dapat diedit di workspace ini terlebih dahulu.",
  "preview.image.added": "Ditambahkan ke chat",
  "preview.image.annotate": "Coret",
  "preview.image.copied": "Gambar disalin",
  "preview.image.copy": "Salin gambar",
  "preview.image.copyFailed":
    "Tidak dapat menyalin gambar. Periksa akses clipboard lalu coba lagi.",
  "preview.image.resetZoom": "Atur ulang zoom",
  "project.actions": "Tindakan proyek",
  "project.add": "Tambah",
  "project.addFolder": "Tambahkan folder ke proyek",
  "project.addHost": "Tambahkan koneksi",
  "project.addRemoteDevice": "Tambahkan perangkat jarak jauh…",
  "project.addRemoteProject": "Tambahkan proyek jarak jauh",
  "project.addSourceFolder": "Tambah folder",
  "project.archived": "Diarsipkan",
  "project.back": "Kembali",
  "project.backToCreate": "Kembali ke proyek baru",
  "project.browse": "Pilih folder",
  "project.browseHint": "Quin dapat membaca dan mengedit folder ini",
  "project.cancel": "Batal",
  "project.collapseAll": "Ciutkan semua proyek",
  "project.connect": "Hubungkan",
  "project.connectAndBrowse": "Hubungkan dan pilih folder",
  "project.connectAndBrowseHint":
    "Status perangkat: {status}. Quin akan menghubungkannya terlebih dahulu.",
  "project.connectionUnavailable":
    "Perangkat ini tidak tersedia. Hubungkan ulang di pengaturan.",
  "project.create": "Buat proyek",
  "project.createTask": "Tugas baru",
  "project.delete": "Hapus proyek",
  "project.description":
    "Kelompokkan folder di host yang sama. Tugas yang sudah ada tetap menggunakan direktori kerjanya.",
  "project.device": "Perangkat",
  "project.deviceSettings": "Pengaturan perangkat jarak jauh",
  "project.deviceStatus.connecting": "Menghubungkan",
  "project.deviceStatus.failed": "Gagal",
  "project.deviceStatus.offline": "Offline",
  "project.deviceStatus.online": "Online",
  "project.deviceStatus.pending": "Perlu tindakan",
  "project.edit": "Edit proyek",
  "project.gitChanges": "Perubahan",
  "project.existingOnDeviceAction": "Tambahkan ke sidebar",
  "project.existingOnDeviceHint": "Sudah punya proyek di perangkat ini?",
  "project.expandAll": "Perluas semua proyek",
  "project.folderPath": "Path folder",
  "project.folders": "Folder sumber",
  "project.hasUnread": "Proyek memiliki tugas yang belum dibaca",
  "project.hostRemoved":
    "Perangkat ini telah dihapus dari daftar proyek. Pilih perangkat lagi.",
  "project.legacySingleRoot": "Folder tunggal",
  "project.legacyUpgradeRequired":
    "Tingkatkan server untuk membuat dan mengedit proyek",
  "project.local": "Lokal",
  "project.localDescription": "Edit, jalankan, dan uji file di komputer Anda",
  "project.manual": "Urutan proyek",
  "project.name": "Nama proyek",
  "project.new": "Proyek baru",
  "project.next": "Berikutnya",
  "project.noExistingProjects":
    "Belum ada proyek yang sudah ada di perangkat ini",
  "project.noFolders": "Tidak ada folder sumber di proyek ini",
  "project.offline": "Offline",
  "project.pin": "Sematkan",
  "project.primary": "Folder utama",
  "project.primaryBadge": "Utama",
  "project.primaryRootMissing":
    "Folder utama proyek ini telah dihapus atau dipindahkan",
  "project.primaryRootUnavailable":
    "Folder utama proyek ini tidak dapat diakses",
  "project.projectOrder": "Urutan proyek",
  "project.projects": "Proyek",
  "project.recent": "Aktivitas terbaru",
  "project.remote": "Jarak jauh",
  "project.remoteDescription": "Pilih folder di komputer yang terhubung",
  "project.removeEntry": "Hapus dari perangkat ini",
  "project.removeFolder": "Hapus folder",
  "project.removeHost": "Hapus koneksi",
  "project.restore": "Pulihkan proyek",
  "project.restoreDescription":
    "Proyek terhapus {name} menggunakan folder yang sama. Pulihkan?",
  "project.save": "Simpan",
  "project.selectHost": "Pilih koneksi jarak jauh",
  "project.setPrimary": "Jadikan utama",
  "project.showMore": "Tampilkan lebih banyak",
  "project.sidebarDataSourceMissing": "Bidang data proyek belum terhubung",
  "project.sort": "Urutkan proyek",
  "project.switchDevice": "Ganti perangkat?",
  "project.switchDeviceDescription":
    "Folder yang dipilih akan dikosongkan. Nama proyek tetap dipertahankan.",
  "project.taskOrder": "Urutan tugas",
  "project.tasks": "Tugas",
  "project.thisComputer": "Komputer ini",
  "project.timeline": "Linimasa",
  "project.trustFolderTitle": "Percayai folder ini?",
  "project.trustFoldersAndCreate": "Percayai folder dan buat",
  "project.trustFoldersAndRestore": "Percayai folder dan pulihkan",
  "project.trustFoldersDescription":
    "Quin dapat membaca dan mengedit file di folder-folder ini serta menjalankan perintah sesuai pengaturan izin Anda saat ini. Lanjutkan hanya jika Anda memercayai setiap folder yang tercantum.",
  "project.trustFoldersTitle": "Percayai folder-folder ini?",
  "project.type": "Jenis proyek",
  "project.unpin": "Lepas sematan",
  "project.unresolved": "Pilih proyek",
  "project.view": "Filter tampilan",
  "project.viewByProject": "Per proyek",
  "project.viewRecentlyUpdated": "Baru diperbarui",
  "project.viewUnread": "Belum dibaca",
  "project.worktrees": "Worktree",
  "projectManagement.clearSearch": "Hapus pencarian",
  "projectManagement.clearSelection": "Hapus",
  "projectManagement.column.device": "Perangkat",
  "projectManagement.column.lastActive": "Terakhir aktif",
  "projectManagement.column.project": "Proyek",
  "projectManagement.column.sessions": "Sesi",
  "projectManagement.confirm.cancel": "Batal",
  "projectManagement.confirm.data.calculating": "Menghitung…",
  "projectManagement.confirm.data.checkpoints": "Checkpoint file",
  "projectManagement.confirm.data.confirm": "Keluarkan dan hapus {size}",
  "projectManagement.confirm.data.description":
    "Proyek-proyek ini akan hilang dari sidebar dan pemilih proyek. {sessions} dari {count} proyek di komputer ini akan dihapus beserta filenya. Folder di disk tidak diubah.",
  "projectManagement.confirm.data.descriptionOne":
    "Proyek ini akan hilang dari sidebar dan pemilih proyek. {sessions} dari proyek di komputer ini akan dihapus beserta filenya. Folder di disk tidak diubah.",
  "projectManagement.confirm.data.memory": "Memori",
  "projectManagement.confirm.data.noRestore":
    "{count} proyek di komputer ini tidak dapat dipulihkan setelahnya.",
  "projectManagement.confirm.data.noRestoreOne":
    "Proyek di komputer ini tidak dapat dipulihkan setelahnya.",
  "projectManagement.confirm.data.notDeleted":
    "Tidak dihapus: folder Anda dan log aplikasi.",
  "projectManagement.confirm.data.notDeletedRemote":
    "Tidak dihapus: folder Anda, log aplikasi, dan data di {devices}.",
  "projectManagement.confirm.data.note":
    "Sesi, file sesi, checkpoint, dan memori dari {count} proyek di komputer ini.",
  "projectManagement.confirm.data.noteOne":
    "Sesi, file sesi, checkpoint, dan memori dari proyek di komputer ini.",
  "projectManagement.confirm.data.option": "Hapus juga data Quin-nya",
  "projectManagement.confirm.data.optionOne": "Hapus juga data Quin-nya",
  "projectManagement.confirm.data.sessions": "{count} sesi beserta filenya",
  "projectManagement.confirm.data.sessionsOne": "1 sesi beserta filenya",
  "projectManagement.confirm.data.title":
    "Keluarkan {count} proyek dan hapus datanya?",
  "projectManagement.confirm.data.titleOne":
    "Keluarkan 1 proyek dan hapus datanya?",
  "projectManagement.confirm.data.type": "Ketik {word} untuk mengonfirmasi",
  "projectManagement.confirm.data.word": "hapus",
  "projectManagement.confirm.description":
    "Proyek-proyek ini akan hilang dari sidebar dan pemilih proyek. Sesinya ({sessions}) tetap ada di Terbaru dan pencarian. Folder di disk tidak diubah.",
  "projectManagement.confirm.descriptionOne":
    "Proyek ini akan hilang dari sidebar dan pemilih proyek. Sesinya ({sessions}) tetap ada di Terbaru dan pencarian. Folder di disk tidak diubah.",
  "projectManagement.confirm.remoteNote":
    "Hanya dikeluarkan dari komputer ini. Proyek-proyek ini tetap ada di {device} untuk klien lainnya.",
  "projectManagement.confirm.remoteNoteOne":
    "Hanya dikeluarkan dari komputer ini. Proyek ini tetap ada di {device} untuk klien lainnya.",
  "projectManagement.confirm.restoreLocal":
    "Proyek di komputer ini dapat dipulihkan nanti dari Proyek yang dikeluarkan di halaman ini.",
  "projectManagement.confirm.restoreRemote":
    "Untuk mengembalikan proyek jarak jauh nanti, tambahkan lagi dari perangkatnya.",
  "projectManagement.confirm.title": "Keluarkan {count} proyek?",
  "projectManagement.confirm.titleOne": "Keluarkan 1 proyek?",
  "projectManagement.data.deletedToast":
    "Data {count} proyek dihapus · {size} dibebaskan",
  "projectManagement.data.deletedToastOne":
    "Data 1 proyek dihapus · {size} dibebaskan",
  "projectManagement.data.progress": "Menghapus data {count} proyek…",
  "projectManagement.data.progressAmount": "{done} dari {total}",
  "projectManagement.data.progressOne": "Menghapus data 1 proyek…",
  "projectManagement.data.removedToast":
    "{count} proyek dikeluarkan · {size} dibebaskan",
  "projectManagement.data.removedToastOne":
    "1 proyek dikeluarkan · {size} dibebaskan",
  "projectManagement.dismiss": "Tutup",
  "projectManagement.empty": "Belum ada proyek",
  "projectManagement.failure.purge":
    "Data {count} proyek tidak dihapus: {name} — {reason}",
  "projectManagement.failure.purgeOne":
    "Data 1 proyek tidak dihapus: {name} — {reason}",
  "projectManagement.failure.remove":
    "{count} proyek tidak dikeluarkan: {name} — {reason}",
  "projectManagement.failure.removeOne":
    "1 proyek tidak dikeluarkan: {name} — {reason}",
  "projectManagement.failure.restore":
    "Tidak dapat memulihkan {name} — {reason}",
  "projectManagement.failure.restoreOne":
    "Tidak dapat memulihkan {name} — {reason}",
  "projectManagement.failure.undo":
    "{count} proyek tidak dapat dipulihkan: {name} — {reason}",
  "projectManagement.failure.undoOne":
    "1 proyek tidak dapat dipulihkan: {name} — {reason}",
  "projectManagement.filter.all": "Semua proyek",
  "projectManagement.filter.unused": "Tampaknya tidak digunakan · {count}",
  "projectManagement.filterLabel": "Tampilkan",
  "projectManagement.intro":
    "Mengeluarkan proyek akan menghilangkannya dari sidebar dan pemilih proyek. Sesinya tetap ada di Terbaru dan pencarian, dan tidak ada yang diubah di disk.",
  "projectManagement.loadFailed": "Tidak dapat memuat proyek",
  "projectManagement.loading": "Memuat proyek…",
  "projectManagement.manage": "Kelola proyek…",
  "projectManagement.moreRoots": "{count} folder lainnya",
  "projectManagement.moreRootsOne": "1 folder lainnya",
  "projectManagement.nav": "Manajemen Proyek",
  "projectManagement.never": "Tidak pernah",
  "projectManagement.noResults": "Tidak ada proyek yang cocok",
  "projectManagement.noUnused":
    "Saat ini tidak ada yang tampak tidak digunakan",
  "projectManagement.ofShown": "dari {count} yang ditampilkan",
  "projectManagement.offline": "Perangkat offline",
  "projectManagement.pinned": "Disematkan",
  "projectManagement.projectsCount": "{count} proyek",
  "projectManagement.projectsCountOne": "1 proyek",
  "projectManagement.reason.empty": "Tidak ada sesi",
  "projectManagement.reason.idle": "Tidak aktif {months} bulan",
  "projectManagement.reason.missing": "Folder tidak ada",
  "projectManagement.removeOne": "Keluarkan…",
  "projectManagement.removeSelected": "Keluarkan {count} proyek",
  "projectManagement.removeSelectedOne": "Keluarkan 1 proyek",
  "projectManagement.removed.title": "Proyek yang dikeluarkan",
  "projectManagement.removed.when": "Dikeluarkan {time}",
  "projectManagement.removedToast": "{count} proyek dikeluarkan",
  "projectManagement.removedToastOne": "1 proyek dikeluarkan",
  "projectManagement.restore": "Pulihkan",
  "projectManagement.restoredToast": "{count} proyek dipulihkan",
  "projectManagement.restoredToastOne": "1 proyek dipulihkan",
  "projectManagement.retry": "Coba lagi",
  "projectManagement.review": "Tinjau {count}",
  "projectManagement.rowActions": "Tindakan untuk {name}",
  "projectManagement.search": "Cari proyek, folder, atau perangkat",
  "projectManagement.selectAll": "Pilih semua",
  "projectManagement.selectProject": "Pilih {name}",
  "projectManagement.selected": "{count} dipilih",
  "projectManagement.sessionsCount": "{count} sesi",
  "projectManagement.sessionsCountOne": "1 sesi",
  "projectManagement.showMore": "Tampilkan {count} lagi",
  "projectManagement.sort.lastActive": "Terakhir aktif",
  "projectManagement.sort.name": "Nama",
  "projectManagement.sort.sessions": "Sesi",
  "projectManagement.sortLabel": "Urutkan berdasarkan",
  "projectManagement.suggestion.empty": "{count} tidak memiliki sesi",
  "projectManagement.suggestion.emptyOne": "1 tidak memiliki sesi",
  "projectManagement.suggestion.idle": "{count} tidak aktif selama 90+ hari",
  "projectManagement.suggestion.idleOne": "1 tidak aktif selama 90+ hari",
  "projectManagement.suggestion.missing": "{count} foldernya tidak ditemukan",
  "projectManagement.suggestion.missingOne": "1 foldernya tidak ditemukan",
  "projectManagement.suggestion.title":
    "{count} proyek tampaknya tidak digunakan",
  "projectManagement.suggestion.titleOne": "1 proyek tampaknya tidak digunakan",
  "projectManagement.undo": "Urungkan",
  "projectManagement.unremovable": "Proyek ini tidak dapat dikeluarkan di sini",
  "projectSelector.heroDescription":
    "Pilih workspace, langsung lanjutkan pekerjaan, dan jaga tampilan tetap rapi.",
  "projectSelector.heroTitle": "Buka dengan cepat. Tetap fokus.",
  "purchase.entry.loading": "Memuat paket…",
  "purchase.entry.retry": "Tidak dapat memuat paket. Coba lagi",
  "pwa.install.action": "Pasang",
  "pwa.install.description":
    "Pasang sebagai aplikasi agar bisa dibuka dari desktop dan membaca konten yang sudah dimuat saat offline.",
  "pwa.install.dismiss": "Nanti saja",
  "pwa.install.iosHint":
    "Di Safari, ketuk Bagikan → Tambah ke Layar Utama untuk memasang.",
  "pwa.install.title": "Pasang Quin Work",
  "pwa.update.action": "Muat ulang",
  "pwa.update.description":
    "Muat ulang untuk menerapkannya. Sesi Anda saat ini tidak hilang.",
  "pwa.update.dismiss": "Nanti",
  "pwa.update.title": "Versi baru tersedia",
  "quickPick.command.addBrowserTab": "Tambah tab browser",
  "quickPick.command.addReviewTab": "Tambah tab tinjauan",
  "quickPick.command.addTerminalTab": "Tambah tab terminal",
  "quickPick.command.community": "Komunitas",
  "quickPick.command.feedback": "Masukan",
  "quickPick.command.find": "Cari tugas",
  "quickPick.command.goBack": "Kembali",
  "quickPick.command.goForward": "Maju",
  "quickPick.command.login": "Hubungkan",
  "quickPick.command.logout": "Putuskan koneksi",
  "quickPick.command.mcpServers": "Server MCP",
  "quickPick.command.myTickets": "Masukan saya",
  "quickPick.command.newTask": "Tugas baru",
  "quickPick.command.nextConversation": "Tugas berikutnya",
  "quickPick.command.openFile": "Cari file",
  "quickPick.command.openWorkspace": "Buka workspace",
  "quickPick.command.personalization": "Personalisasi",
  "quickPick.command.previousConversation": "Tugas sebelumnya",
  "quickPick.command.productDocs": "Dokumentasi produk",
  "quickPick.command.settings": "Pengaturan",
  "quickPick.command.skills": "Skill",
  "quickPick.command.switchThemeToDark": "Ganti tema ke gelap",
  "quickPick.command.switchThemeToLight": "Ganti tema ke terang",
  "quickPick.command.toggleBrowserPanel": "Tampilkan/sembunyikan panel browser",
  "quickPick.command.toggleDiffPanel": "Beralih ke panel diff",
  "quickPick.command.togglePreview": "Tampilkan/sembunyikan pratinjau",
  "quickPick.command.toggleSidePane": "Tampilkan/sembunyikan panel",
  "quickPick.command.toggleSidebar": "Tampilkan/sembunyikan sidebar",
  "quickPick.command.toggleTerminal": "Tampilkan/sembunyikan terminal",
  "quickPick.commandFailed": "Perintah gagal: {error}",
  "quickPick.description":
    "Cari dan jalankan perintah yang tersedia di workspace ini.",
  "quickPick.empty": "Tidak ada perintah yang cocok.",
  "quickPick.find.description":
    "Cari pesan dan perubahan file di tugas saat ini.",
  "quickPick.find.empty.changes": "Ketik untuk mencari file yang berubah",
  "quickPick.find.empty.conversation": "Ketik untuk mencari pesan",
  "quickPick.find.next": "Hasil berikutnya",
  "quickPick.find.noResults.changes": "Tidak ada perubahan file ditemukan",
  "quickPick.find.noResults.conversation": "Tidak ada pesan ditemukan",
  "quickPick.find.placeholder.changes": "Cari perubahan file...",
  "quickPick.find.placeholder.conversation": "Cari pesan...",
  "quickPick.find.previous": "Hasil sebelumnya",
  "quickPick.find.results": "{current} / {total} hasil",
  "quickPick.find.scope.changes": "Cari perubahan file",
  "quickPick.find.scope.conversation": "Cari pesan",
  "quickPick.find.scope.tooltip": "Ganti cakupan pencarian pesan/file",
  "quickPick.find.title": "Cari di tugas",
  "quickPick.placeholder": "Ketik perintah",
  "quickPick.section.app": "Aplikasi",
  "quickPick.section.chat": "Chat",
  "quickPick.section.config": "Konfigurasi",
  "quickPick.section.configure": "Konfigurasi",
  "quickPick.section.navigation": "Navigasi",
  "quickPick.section.panel": "Panel",
  "quickPick.section.panels": "Panel",
  "quickPick.section.recommended": "Direkomendasikan",
  "quickPick.section.suggested": "Disarankan",
  "quickPick.title": "Palet perintah",
  "quin.error.CLAUDE_UNKNOWN_COMMAND":
    "Claude Code tidak mengenali {command}. Periksa nama perintah, atau beralih ke Agen/skill yang mendukungnya lalu coba lagi.",
  "quin.error.CLAUDE_UNKNOWN_COMMAND_WITH_ARGS":
    "Claude Code tidak mengenali {command} (args: {args}). Periksa nama perintah, atau beralih ke Agen/skill yang mendukungnya lalu coba lagi.",
  "quin.error.MEDIA_BUDGET_CURRENT_ATTACHMENT_TOO_LARGE":
    "Lampiran saat ini terlalu besar untuk satu permintaan. Hapus atau kompres lampiran lalu coba lagi.",
  "quin.error.MEDIA_BUDGET_CURRENT_IMAGE_TOO_LARGE":
    "Lampiran gambar terlalu besar. Hapus atau kompres gambar lalu coba lagi.",
  "quin.error.MEDIA_BUDGET_CURRENT_VIDEO_TOO_LARGE":
    "Lampiran video terlalu besar. Hapus atau kompres video lalu coba lagi.",
  "quin.error.NO_ACTIVE_TASK_OWNER":
    "Tidak ada pemilik tugas aktif untuk tindakan ini.",
  "quin.error.OWNER_COMMAND_FAILED":
    "Pemilik tugas tidak dapat menyelesaikan tindakan ini.",
  "quin.error.QUIN_BIGMODEL_TEAM_PLAN_MEMBER_REQUIRED":
    "Model saat ini tidak tersedia. Periksa apakah akun saat ini sudah ditambahkan ke daftar anggota proyek.",
  "quin.error.QUIN_RUNTIME_MODEL_UNAVAILABLE":
    "Model saat ini tidak lagi tersedia. Pilih model yang tersedia di daftar model saat ini untuk melanjutkan.",
  "quin.error.STALE_TASK_OWNER_COMMAND":
    "Tindakan ini milik eksekusi lama dan diabaikan.",
  "quin.error.TASK_OWNED_BY_OTHER_HOST":
    "Tugas ini sudah berjalan di tampilan lain yang terhubung.",
  "quin.error.modelSuspiciousEmpty":
    "Model tidak mengembalikan konten (sering karena token kedaluwarsa atau masalah paket). Silakan kirim lagi.",
  "quin.error.providerBusiness.1005":
    "Kuota paket gratis hari ini sudah habis. Tingkatkan paket untuk lanjut sekarang, atau tunggu kuota diatur ulang.",
  "quin.error.providerBusiness.1006":
    "Sesi masuk Anda kedaluwarsa. Silakan masuk lagi.",
  "quin.error.providerBusiness.2007":
    "Layanan hulu sementara tidak tersedia. Coba lagi nanti.",
  "quin.error.providerBusiness.3001":
    "Parameter permintaan tidak valid. Periksa input lalu coba lagi.",
  "quin.error.providerBusiness.3002":
    "Anda mengirim permintaan terlalu cepat. Coba lagi nanti.",
  "quin.error.providerBusiness.3006":
    "Model saat ini tidak termasuk dalam paket ini. Beralih ke model yang diizinkan lalu coba lagi.",
  "quin.error.providerBusiness.3007":
    "Permintaan ditolak oleh pemeriksaan keamanan gateway. Coba lagi nanti atau hubungi dukungan.",
  "quin.error.providerBusiness.3008":
    "Sistem sedang sibuk. Ganti model, tingkatkan akun, atau coba lagi nanti.",
  "quin.error.providerBusiness.3009":
    "Sistem sedang sibuk. Ganti model, tingkatkan akun, atau coba lagi nanti.",
  "quin.error.providerBusiness.3010":
    "Sistem sedang sibuk. Ganti model, tingkatkan akun, atau coba lagi nanti.",
  "quin.error.providerBusiness.3102":
    "Eksekusi ini melewati waktu maksimum per eksekusi. Buat tugas baru di luar jam sibuk untuk melanjutkan.",
  "quin.error.providerBusiness.429":
    "Anda mengirim permintaan terlalu cepat. Coba lagi nanti.",
  "quin.initFailed": "Gagal memulai agen AI",
  "quin.unavailable": "Agen AI tidak tersedia",
  "remote.action.cancel": "Batalkan koneksi",
  "remote.action.confirm-identity": "Gunakan sebagai perangkat baru",
  "remote.action.connect": "Hubungkan",
  "remote.action.credentials": "Masukkan kata sandi",
  "remote.action.details": "Lihat detail",
  "remote.action.disconnect": "Putuskan",
  "remote.action.downgrade-server": "Alihkan perangkat jarak jauh ke {version}",
  "remote.action.edit-auth": "Edit kata sandi atau kunci",
  "remote.action.edit-host": "Edit host",
  "remote.action.install": "Instal dan hubungkan",
  "remote.action.none": "",
  "remote.action.retry": "Coba lagi",
  "remote.action.security": "Lihat informasi keamanan",
  "remote.action.update-desktop": "Perbarui aplikasi desktop",
  "remote.action.update-server": "Perbarui perangkat jarak jauh",
  "remote.addAndConnect": "Tambahkan dan hubungkan",
  "remote.backToConnection": "Kembali ke konfigurasi",
  "remote.background.cancel": "Batalkan koneksi",
  "remote.background.continue": "Lanjutkan",
  "remote.background.ready": "Koneksi berhasil dibuat",
  "remote.background.review": "Lihat atau selesaikan",
  "remote.boundaryHint":
    "Tugas jarak jauh tetap berjalan saat komputer ini offline.",
  "remote.cancelConnection": "Batalkan koneksi",
  "remote.chooseLater": "Pilih nanti",
  "remote.collapseContinues":
    "Proses koneksi berlanjut di latar belakang saat panel diciutkan",
  "remote.connect": "Hubungkan",
  "remote.connectedBanner": "Terhubung ke {device} · {profile} · {version}",
  "remote.connectedConfirmDescription":
    "Koneksi jarak jauh sudah siap, tetapi belum ada direktori yang dibuka. Jika Anda kembali atau menutup jendela ini sekarang, sesi jarak jauh saat ini akan dibuang.",
  "remote.connectedConfirmTitle": "Keluar dari sesi yang sudah terhubung ini?",
  "remote.connectedSummary": "Koneksi siap: {device}",
  "remote.connecting": "Menghubungkan...",
  "remote.connectingConfirmDescription":
    "Koneksi jarak jauh masih dalam proses. Jika Anda kembali atau menutup jendela ini sekarang, upaya koneksi saat ini akan dibatalkan.",
  "remote.connectingConfirmTitle": "Hentikan proses koneksi saat ini?",
  "remote.connectingHint": "Menghubungkan melalui {method}.",
  "remote.connectingStepDescription": "Menghubungkan melalui {method}…",
  "remote.connectingStepTitle": "Buat koneksi",
  "remote.connectingSubtitleConnected":
    "Terhubung ke {device} · kini Anda dapat memilih direktori",
  "remote.connectingSubtitleFailed":
    "Koneksi gagal · coba lagi atau sesuaikan konfigurasi lalu coba lagi",
  "remote.connectingSubtitleUpdating": "Sedang memperbarui server jarak jauh",
  "remote.connectionCancelled": "Dibatalkan",
  "remote.connectionLog": "Log koneksi",
  "remote.connectionLogEmpty": "menunggu output koneksi...",
  "remote.connectionLogLines": "{count} baris",
  "remote.connectionType": "Jenis koneksi",
  "remote.continueInBackground": "Lanjutkan di latar belakang",
  "remote.conversation.draft": "Draf belum terkirim",
  "remote.conversation.placeholder":
    "Perangkat terputus. Hubungkan kembali untuk melanjutkan percakapan ini.",
  "remote.conversation.reconnect": "Hubungkan kembali",
  "remote.conversation.sendUnavailable":
    "Perangkat terputus. Tidak dapat mengirim.",
  "remote.conversation.tasksContinue":
    "Tugas yang sudah berjalan di perangkat akan tetap berlanjut.",
  "remote.conversation.unavailable": "Hubungkan kembali untuk melanjutkan.",
  "remote.copyLog": "Salin log",
  "remote.description":
    "Hubungkan ke ruang kerja jarak jauh via SSH, Server, WSL, atau Docker, lalu pilih direktori di jendela ini.",
  "remote.deviceChat": "Chat di perangkat ini",
  "remote.deviceConnectChat": "Hubungkan dan mulai chat",
  "remote.deviceIdentify": "Hubungkan",
  "remote.deviceReconnect": "Hubungkan",
  "remote.deviceReinstall": "Instal ulang dan hubungkan",
  "remote.deviceStepDescription":
    "Pilih koneksi tersimpan atau tambahkan koneksi baru.",
  "remote.deviceStepTitle": "Hubungkan dari jarak jauh",
  "remote.directServer": "Koneksi langsung ke server",
  "remote.directory.willOpen": "Akan membuka {path}",
  "remote.dismissBoundaryHint": "Tutup petunjuk",
  "remote.downgradeConfirm": "Alihkan",
  "remote.downgradeConfirmDescription":
    "Layanan Quin di perangkat jarak jauh akan beralih dari {current} ke {version}, versi yang sama dengan aplikasi desktop ini. Perangkat yang masih menggunakan aplikasi desktop versi lebih baru harus memperbarui perangkat jarak jauh lagi saat terhubung. Versi lama mungkin tidak dapat menampilkan sepenuhnya konten yang ditulis oleh versi baru.",
  "remote.downgradeConfirmTitle": "Alihkan perangkat jarak jauh ke {version}?",
  "remote.downgradedHint":
    "Aplikasi desktop versi lama telah mengalihkan perangkat jarak jauh ini dari {from} ke versi saat ini. Perangkat jarak jauh hanya diperbarui setelah Anda mengonfirmasi.",
  "remote.error.authentication": "Autentikasi SSH gagal",
  "remote.error.authentication.reason":
    "Periksa nama pengguna SSH, kata sandi, atau kunci privat Anda, lalu coba lagi.",
  "remote.error.authenticationUnsupported":
    "Server memerlukan verifikasi tambahan",
  "remote.error.authenticationUnsupported.reason":
    "Setelah kata sandi, server ini meminta verifikasi tambahan (misalnya kode sekali pakai). Hanya login dengan kata sandi, kunci privat, dan SSH agent yang didukung. Gunakan kunci privat sebagai gantinya.",
  "remote.error.bindCanceled": "Penyambungan workspace jarak jauh dibatalkan.",
  "remote.error.bindCanceled.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.bindSessionMissing":
    "Sesi workspace jarak jauh sudah tidak tersedia. Hubungkan kembali dan coba lagi.",
  "remote.error.bindSessionMissing.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.connectionCanceled": "Koneksi dibatalkan",
  "remote.error.connectionCanceled.reason":
    "Koneksi dibatalkan. Anda dapat menghubungkan kembali kapan saja.",
  "remote.error.connectionClosed": "Koneksi jarak jauh telah ditutup",
  "remote.error.connectionClosed.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.connectionTimeout": "Waktu koneksi habis",
  "remote.error.connectionTimeout.docker": "Koneksi kontainer habis waktu",
  "remote.error.connectionTimeout.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.connectionTimeout.reason":
    "Perangkat tidak merespons tepat waktu. Periksa koneksi Anda dan coba lagi.",
  "remote.error.connectionTimeout.wsl": "Koneksi WSL habis waktu",
  "remote.error.connectionTimeout.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.credentialsRequired":
    "Tidak ada kata sandi SSH atau kunci privat yang dapat digunakan. Kembali ke pengaturan untuk menambahkan salah satunya.",
  "remote.error.credentialsRequired.reason":
    "Masukkan kata sandi atau frasa sandi kunci untuk koneksi ini.",
  "remote.error.details": "Detail",
  "remote.error.downloadFailed": "Unduhan gagal",
  "remote.error.downloadFailed.reason":
    "Paket instalasi tidak dapat diunduh. Periksa koneksi Anda dan coba lagi.",
  "remote.error.hostKeyChanged": "Identitas host telah berubah",
  "remote.error.hostKeyChanged.reason":
    "Identitas perangkat berbeda dengan catatan yang tersimpan. Verifikasi dengan administrator Anda sebelum memperbarui known hosts.",
  "remote.error.hostNotFound": "Host tidak ditemukan",
  "remote.error.hostNotFound.docker": "Kontainer tidak ditemukan",
  "remote.error.hostNotFound.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.hostNotFound.reason":
    "Periksa nama host atau coba gunakan alamat IP.",
  "remote.error.hostNotFound.wsl": "Distribusi tidak ditemukan",
  "remote.error.hostNotFound.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.hostUnreachable": "Tidak dapat terhubung ke host",
  "remote.error.hostUnreachable.docker": "Tidak dapat mengakses kontainer",
  "remote.error.hostUnreachable.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.hostUnreachable.reason":
    "Periksa alamat dan port perangkat, serta pastikan perangkat berjalan dan dapat dijangkau.",
  "remote.error.hostUnreachable.wsl": "Tidak dapat mengakses distribusi WSL",
  "remote.error.hostUnreachable.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.installFailed": "Pemasangan di perangkat jarak jauh gagal",
  "remote.error.installFailed.docker": "Instalasi kontainer gagal",
  "remote.error.installFailed.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.installFailed.reason":
    "Instalasi tidak selesai. Lihat detail dan coba lagi.",
  "remote.error.installFailed.wsl": "Instalasi distribusi gagal",
  "remote.error.installFailed.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.permissionDenied":
    "Izin untuk menulis di perangkat jarak jauh ditolak",
  "remote.error.permissionDenied.docker": "Tidak ada izin tulis di kontainer",
  "remote.error.permissionDenied.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.permissionDenied.reason":
    "Pengguna saat ini tidak dapat menulis ke direktori instalasi. Periksa izinnya.",
  "remote.error.permissionDenied.wsl": "Tidak ada izin tulis di distribusi",
  "remote.error.permissionDenied.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.platformUnsupported": "Sistem perangkat ini tidak didukung",
  "remote.error.platformUnsupported.reason":
    "Koneksi jarak jauh mendukung Linux dan macOS pada x64 dan arm64. Di Windows, hubungkan melalui WSL atau gunakan perangkat Linux.",
  "remote.error.preflightFailed": "Pemeriksaan lingkungan jarak jauh gagal",
  "remote.error.preflightFailed.docker":
    "Pemeriksaan lingkungan kontainer gagal",
  "remote.error.preflightFailed.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.preflightFailed.reason":
    "Perangkat tidak memenuhi persyaratan instalasi. Lihat detail.",
  "remote.error.preflightFailed.wsl": "Pemeriksaan lingkungan distribusi gagal",
  "remote.error.preflightFailed.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.recoveryBudgetExhausted":
    "Pemulihan otomatis berhenti setelah {attempt}/{limit} percobaan. Hubungkan kembali secara manual untuk mencoba lagi.",
  "remote.error.recoveryBudgetExhausted.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.retryableHint": "Anda dapat mencoba lagi nanti.",
  "remote.error.retryableHint.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.sourceServerControlUnresponsive":
    "Layanan jarak jauh tidak merespons",
  "remote.error.sourceServerControlUnresponsive.reason":
    "Layanan jarak jauh tidak merespons permintaan. Masuk ke perangkat untuk memeriksanya, lalu coba lagi.",
  "remote.error.sourceServerDowngradeUnconfirmed":
    "Perangkat jarak jauh telah diperbarui ke versi yang lebih baru. Operasi ini tidak mengembalikannya ke versi sebelumnya.",
  "remote.error.sourceServerDowngradeUnconfirmed.reason":
    "Hubungkan ulang untuk membaca versi terbaru perangkat jarak jauh.",
  "remote.error.sourceServerIdentityChangePending":
    "Identitas tujuan koneksi telah berubah. Konfirmasikan apakah Anda ingin menggunakannya sebagai perangkat baru.",
  "remote.error.sourceServerIdentityChangePending.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.sourceServerInstallRequired":
    "Quin Server belum terpasang di perangkat jarak jauh. Konfirmasi pemasangan untuk melanjutkan.",
  "remote.error.sourceServerInstallRequired.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.sourceServerRunningTasks":
    "Masih ada tugas yang berjalan di perangkat jarak jauh. Tunggu hingga tugas selesai atau konfirmasi pembaruan paksa.",
  "remote.error.sourceServerRunningTasks.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.sourceServerStopFailed": "Layanan jarak jauh gagal berhenti",
  "remote.error.sourceServerStopFailed.reason":
    "Layanan jarak jauh tidak berhenti dengan benar. Coba lagi nanti, atau masuk ke perangkat untuk memeriksanya.",
  "remote.error.sourceServerUpgradeRequired":
    "Perangkat jarak jauh tidak kompatibel dengan versi Quin Desktop ini dan harus diperbarui ke versi yang lebih baru.",
  "remote.error.sourceServerUpgradeRequired.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.spaceInsufficient":
    "Ruang penyimpanan di perangkat jarak jauh tidak cukup",
  "remote.error.spaceInsufficient.docker":
    "Ruang penyimpanan kontainer tidak cukup",
  "remote.error.spaceInsufficient.docker.reason":
    "Pastikan kontainer ada dan sedang berjalan.",
  "remote.error.spaceInsufficient.reason":
    "Kosongkan ruang disk di perangkat dan coba lagi.",
  "remote.error.spaceInsufficient.wsl":
    "Ruang penyimpanan distribusi tidak cukup",
  "remote.error.spaceInsufficient.wsl.reason":
    "Pastikan distribusi sudah terinstal dan dapat dijalankan.",
  "remote.error.unknown": "Koneksi gagal",
  "remote.error.unknown.reason":
    "Tidak dapat terhubung. Coba lagi atau lihat detail.",
  "remote.error.uploadFailed": "Unggahan gagal",
  "remote.error.uploadFailed.reason":
    "Paket instalasi tidak dapat dikirim ke perangkat. Periksa koneksi Anda dan coba lagi.",
  "remote.error.workspaceConfigConflict":
    "Ada konflik konfigurasi di direktori jarak jauh ini yang tidak dapat diselesaikan melalui penggabungan otomatis.",
  "remote.error.workspaceConfigConflict.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.workspaceDirectoryUnavailable":
    "Direktori proyek jarak jauh tidak ditemukan, bukan folder, atau tidak dapat diakses. Periksa direktori dan izin aksesnya, lalu coba lagi.",
  "remote.error.workspaceDirectoryUnavailable.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.workspaceDirectoryUnresponsive":
    "Perangkat jarak jauh tidak merespons selama 30 detik saat membaca folder proyek",
  "remote.error.workspaceDirectoryUnresponsive.reason":
    "Jika perangkat jarak jauh adalah Mac, periksa apakah ada permintaan akses folder di Mac tersebut. Jika folder berada di drive jaringan atau drive eksternal, pastikan drive tersebut tersedia. Lalu coba lagi.",
  "remote.error.workspaceMigrationPlanDiverged":
    "Identitas workspace baru muncul saat migrasi dijeda. Periksa laporan migrasi sebelum mencoba lagi.",
  "remote.error.workspaceMigrationPlanDiverged.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.workspaceSessionGenerationChanged":
    "Basis data sesi berubah saat migrasi dijeda. Pulihkan generasi basis data yang tercatat sebelum mencoba lagi.",
  "remote.error.workspaceSessionGenerationChanged.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.error.workspaceTaskIdentityConflict":
    "Ada konflik identitas tugas di direktori jarak jauh ini yang tidak dapat diselesaikan melalui penggabungan otomatis.",
  "remote.error.workspaceTaskIdentityConflict.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "remote.errorPanel.uploadFailedHint":
    "Jika server tujuan memiliki akses internet, opsi “Unduh di server jarak jauh” biasanya lebih cepat.",
  "remote.errorPanel.uploadFailedTitle": "Gagal mengunggah aset",
  "remote.errorRetry": "Coba lagi",
  "remote.goToDirectory": "Lanjutkan untuk memilih direktori",
  "remote.history.empty": "Tidak ada koneksi tersimpan yang cocok",
  "remote.infoUnavailable": "Tidak tersedia",
  "remote.installLocation": "Lokasi instalasi",
  "remote.installSize": "Ukuran paket instalasi",
  "remote.installTarget": "Akun tujuan",
  "remote.installVersion": "Versi yang akan diinstal",
  "remote.kind.docker": "Docker",
  "remote.kind.docker.wizardDescription": "Kontainer lokal",
  "remote.kind.server": "Server",
  "remote.kind.server.note":
    "Opsi Server (koneksi langsung ke layanan Quin yang sedang berjalan) hanya ditampilkan pada build pengembangan.",
  "remote.kind.server.wizardDescription": "Layanan Quin Work yang berjalan",
  "remote.kind.ssh": "SSH",
  "remote.kind.ssh.wizardDescription": "Host jarak jauh",
  "remote.kind.wsl": "WSL",
  "remote.kind.wsl.wizardDescription": "Subsistem Windows untuk Linux",
  "remote.kindStepDescription":
    "Pilih cara mengakses ruang kerja ini, lalu lanjutkan dengan pengaturan koneksi yang sesuai.",
  "remote.kindStepTitle": "Pilih metode",
  "remote.leaveConnectedSession": "Keluar dari sesi",
  "remote.link.deviceHint": "Detail perangkat akan muncul setelah terhubung",
  "remote.link.devicePending": "Perangkat jarak jauh",
  "remote.link.local": "Perangkat ini",
  "remote.link.localVersion": "Quin v{version}",
  "remote.log.dockerTarget": "Kontainer Docker tujuan: {container}",
  "remote.log.prepare":
    "Parameter panduan telah divalidasi. Menyiapkan permintaan koneksi.",
  "remote.log.requestingSession":
    "Meminta proses host untuk membuat sesi jarak jauh...",
  "remote.log.sessionReady":
    "Sesi jarak jauh berhasil dibuat. Selanjutnya, Anda dapat memilih direktori.",
  "remote.log.sshTarget": "Tujuan SSH: {username}@{host}:{port}",
  "remote.manage": "Kelola",
  "remote.methods": "Metode koneksi",
  "remote.minimize": "Ciutkan — proses koneksi akan berlanjut",
  "remote.minimized.connecting": "Menghubungkan ke {device}…",
  "remote.minimized.device": "Lanjutkan memilih perangkat",
  "remote.minimized.directory": "Pilih direktori di {device}",
  "remote.minimized.failed": "Koneksi ke {device} gagal",
  "remote.minimized.kind": "Lanjutkan memilih perangkat",
  "remote.minimized.resume": "Klik untuk melanjutkan panduan koneksi",
  "remote.minimized.settings": "Lanjutkan menyiapkan koneksi",
  "remote.minimized.waiting": "Menunggu konfirmasi atau informasi",
  "remote.openWorkspaceHere": "Buka workspace di sini",
  "remote.optionsLoadFailed":
    "Gagal memuat opsi runtime lokal. Anda tetap dapat memasukkan nilai secara manual.",
  "remote.phase.channel": "Hubungkan ke perangkat",
  "remote.phase.channel.docker": "Menghubungkan ke kontainer",
  "remote.phase.channel.ssh": "Menghubungkan ke host SSH",
  "remote.phase.channel.wsl": "Memulai dan menghubungkan ke distribusi",
  "remote.phase.deploy": "Instal Quin Server",
  "remote.phase.handshake": "Mulai dan periksa kompatibilitas",
  "remote.phase.identify": "Identifikasi perangkat",
  "remote.phase.workspace": "Buka folder proyek",
  "remote.phaseSub.channelEstablished": "Terhubung ke perangkat",
  "remote.phaseSub.channelEstablished.docker": "Terhubung ke kontainer",
  "remote.phaseSub.channelEstablished.ssh": "Terhubung ke host SSH",
  "remote.phaseSub.channelEstablished.wsl": "Terhubung ke distribusi",
  "remote.phaseSub.deploySkipped":
    "Perangkat jarak jauh sudah menggunakan v{version} · penerapan dilewati",
  "remote.phaseSub.deployUploading":
    "Sedang mengunggah {file} · {sent} / {total}",
  "remote.phaseSub.deployWaitingConfirm": "Menunggu konfirmasi instalasi…",
  "remote.phaseSub.downloading": "Mengunduh paket instalasi",
  "remote.phaseSub.extracting": "Sedang mengekstrak file server",
  "remote.phaseSub.handshakeDone": "systemd --user · port {port}",
  "remote.phaseSub.identifyExisting": "Terhubung ke perangkat {device}",
  "remote.phaseSub.identifyNew": "Perangkat baru · Quin Server belum terinstal",
  "remote.phaseSub.installed": "Instalasi selesai · sedang memulai koneksi",
  "remote.phaseSub.readyOnline": "Perangkat online · riwayat workspace siap",
  "remote.phaseSub.restarting": "Sedang memulai ulang server jarak jauh",
  "remote.phaseSub.uploadFailed": "Instalasi gagal: {reason}",
  "remote.phaseSub.uploading": "Sedang mengunggah arsip",
  "remote.phaseSub.verifyingArchive": "Sedang memverifikasi arsip",
  "remote.phaseSub.verifyingFiles": "Sedang memverifikasi file server",
  "remote.phaseSub.workspaceReading": "Sedang membaca {path}",
  "remote.progress.copied": "Disalin",
  "remote.progress.copyError": "Salin detail kesalahan",
  "remote.progress.elapsedMinutesSeconds":
    "{minutes} menit {seconds} detik berlalu",
  "remote.progress.elapsedSeconds": "{seconds} detik berlalu",
  "remote.progress.step": "Langkah {current}/{total}",
  "remote.quickOpen": "Buka cepat",
  "remote.quickOpenWithHistory":
    "Buka cepat — workspace jarak jauh yang baru digunakan dan yang sudah dikenal",
  "remote.recentDirectories": "Terbaru",
  "remote.recognizedDevice": "Terhubung ke perangkat {device}",
  "remote.recognizedDeviceBody":
    "Koneksi ini ({profile}) sudah siap. Riwayat tugas dan workspace tetap sama.",
  "remote.remoteRecord": "Catatan perangkat jarak jauh",
  "remote.renameDevice": "Nama perangkat",
  "remote.renameDeviceHint":
    "Beri nama yang mudah diingat saat pertama kali terhubung. Anda dapat mengubahnya kapan saja di Pengaturan · Perangkat jarak jauh.",
  "remote.renameFailed": "Tidak dapat menyimpan. Coba lagi.",
  "remote.renameSaved": "Tersimpan",
  "remote.retryConnection": "Coba hubungkan lagi",
  "remote.reusedConnection":
    "Perangkat ini sudah terhubung melalui {connection}. Koneksi yang ada kini digunakan.",
  "remote.runningTasksUnavailable":
    "Perangkat tidak menyediakan daftar tugas. Memaksa pembaruan akan menghentikan tugas yang sedang berjalan.",
  "remote.selectDirectoryDescription":
    "Pilih direktori yang dibuka di jendela ini setelah koneksi jarak jauh siap.",
  "remote.selectDirectoryTitle": "Pilih direktori",
  "remote.selectedMethod": "Metode yang dipilih",
  "remote.selection.aliases": "Host dari konfigurasi SSH",
  "remote.selection.back": "Kembali ke daftar",
  "remote.selection.connect": "Hubungkan",
  "remote.selection.docker": "Kontainer yang sedang berjalan",
  "remote.selection.empty":
    "Tidak ada perangkat yang cocok. Buat koneksi di bawah ini.",
  "remote.selection.keyboard":
    "Tab / ↑↓ untuk memilih · Enter untuk terhubung · Klik direktori terbaru untuk membukanya",
  "remote.selection.new.docker": "Masukkan kontainer Docker secara manual",
  "remote.selection.new.server": "Server pengembangan",
  "remote.selection.new.ssh": "Koneksi SSH baru",
  "remote.selection.new.wsl": "Masukkan distribusi WSL secara manual",
  "remote.selection.saved": "Perangkat tersimpan",
  "remote.selection.search": "Cari perangkat, host, atau kontainer",
  "remote.selection.step": "Pilih perangkat",
  "remote.selection.wsl": "Distribusi WSL",
  "remote.settingsStepDescription":
    "Masukkan detail yang diperlukan untuk koneksi {method} Anda agar sesi jarak jauh dapat disiapkan.",
  "remote.settingsStepTitle": "Koneksi baru",
  "remote.sourceServerBoundaryDescription":
    "Tugas jarak jauh tetap berjalan meskipun Anda menutup Quin atau mengalihkan komputer ke mode tidur.",
  "remote.sourceServerBoundaryEyebrow": "Koneksi jarak jauh baru",
  "remote.sourceServerBoundaryLocalDevice": "Komputer ini",
  "remote.sourceServerBoundaryLocalStatus": "Mode tidur / ditutup",
  "remote.sourceServerBoundaryRemoteStatus": "Masih berjalan",
  "remote.sourceServerBoundaryRemoteTask": "Tugas jarak jauh",
  "remote.sourceServerBoundaryTitle":
    "Tugas tetap berjalan saat komputer lokal offline",
  "remote.sourceServerInstallCancelled":
    "Instalasi dibatalkan. Anda dapat mencoba lagi saat siap.",
  "remote.sourceServerInstallConfirm": "Instal dan lanjutkan",
  "remote.sourceServerInstallDescription":
    "Quin akan mengunggah paket rilis yang sesuai, menginstalnya di ~/.quin/server, lalu memulai layanan jarak jauh. File lama yang ada di perangkat jarak jauh akan tetap disimpan.",
  "remote.sourceServerInstallTitle": "Quin Server perlu diinstal",
  "remote.startConnection": "Buat koneksi",
  "remote.status.connected": "Terhubung",
  "remote.status.connecting": "Menghubungkan",
  "remote.status.failed": "Koneksi gagal",
  "remote.status.needsCredentials": "Perlu kata sandi",
  "remote.status.needsIdentity": "Konfirmasi perangkat baru",
  "remote.status.needsInstall": "Perlu instalasi",
  "remote.status.needsUpdate": "Perlu pembaruan",
  "remote.status.offline": "Tidak terhubung",
  "remote.status.online": "Terhubung",
  "remote.status.pending": "Perlu tindakan",
  "remote.status.updating": "Memperbarui",
  "remote.step.connect": "Hubungkan",
  "remote.step.connecting": "Menghubungkan",
  "remote.step.directory": "Pilih direktori",
  "remote.step.kind": "Pilih metode",
  "remote.step.selectDirectory": "Pilih direktori",
  "remote.step.settings": "Isi pengaturan",
  "remote.stopConnecting": "Batalkan upaya koneksi",
  "remote.success": "Terhubung. Pilih direktori untuk melanjutkan.",
  "remote.syncAll": "Sinkronkan semua",
  "remote.syncMcp": "Sinkronkan konfigurasi MCP",
  "remote.syncPlugins": "Sinkronkan plugin",
  "remote.syncSkills": "Sinkronkan skill ke perangkat ini",
  "remote.title": "Hubungkan lingkungan jarak jauh",
  "remote.transferTimeRemaining": "Tersisa sekitar {seconds} dtk",
  "remote.runningTask.worktreeCreating": "Membuat worktree",
  "remote.runningTask.worktreeRemoving": "Menghapus worktree",
  "remote.transferTimeUnknown": "Memperkirakan sisa waktu",
  "remote.trigger": "Koneksi jarak jauh",
  "remote.useRemoteDownload": "Unduh langsung di perangkat",
  "remote.wizard": "Hubungkan dari jarak jauh",
  "remoteConnection.feedback": "Umpan balik",
  "remoteSync.action.clear": "Batalkan pilihan",
  "remoteSync.action.close": "Tutup",
  "remoteSync.action.connect": "Hubungkan",
  "remoteSync.action.connecting": "Menghubungkan…",
  "remoteSync.action.migrate": "Migrasikan data",
  "remoteSync.action.open": "Sinkronkan konfigurasi",
  "remoteSync.action.pushAll": "Kirim semua",
  "remoteSync.action.pushCategory": "Kirim {category}",
  "remoteSync.action.retry": "Coba lagi",
  "remoteSync.action.stop": "Hentikan",
  "remoteSync.action.transferAgain": "Sinkronkan lagi",
  "remoteSync.action.transferredAll": "Semua sudah disinkronkan",
  "remoteSync.action.transferring": "Menyinkronkan…",
  "remoteSync.action.transferringAll": "Menyinkronkan semua…",
  "remoteSync.blocked.compatDirectory":
    "Item di perangkat jarak jauh berada di direktori kompatibilitas ~/.agents sehingga tidak dapat ditimpa",
  "remoteSync.blocked.containsSymlink":
    "Item berisi tautan simbolis sehingga tidak dapat disinkronkan",
  "remoteSync.blocked.crossMarketplaceDependency":
    "Bergantung pada plugin dari marketplace lain. Pencerminan tidak mendukung dependensi lintas marketplace",
  "remoteSync.blocked.externalDirectory":
    "Plugin bernama sama di perangkat jarak jauh berada di luar ~/.quin/plugins (misalnya di direktori checkout untuk pengembangan) sehingga tidak dapat diperbarui",
  "remoteSync.blocked.remoteLatestMismatch":
    "Versi terbaru dari sumber jarak jauh berbeda dengan versi di perangkat ini",
  "remoteSync.blocked.sizeLimit":
    "Ukuran melebihi batas sehingga item tidak dapat disinkronkan",
  "remoteSync.blocked.sourceRemoved":
    "Sumber telah dihapus sehingga tidak dapat disinkronkan",
  "remoteSync.blocked.targetCompatConfig":
    "Perangkat jarak jauh menggunakan konfigurasi kompatibilitas ~/.agents. Pengiriman akan menonaktifkan konfigurasi tersebut",
  "remoteSync.blocked.targetSymlink":
    "Item di perangkat jarak jauh berupa tautan simbolis sehingga tidak dapat ditimpa",
  "remoteSync.blocked.unsupportedSource":
    "Jenis sumber ini tidak dapat disinkronkan",
  "remoteSync.category.commands": "Perintah",
  "remoteSync.category.empty":
    "Tidak ada item di perangkat ini yang dapat disinkronkan",
  "remoteSync.category.hooks": "Hook",
  "remoteSync.category.loadFailed": "Gagal memuat: {error}",
  "remoteSync.category.mcp": "Server MCP",
  "remoteSync.category.overview": "Ringkasan",
  "remoteSync.category.plugins": "Plugin",
  "remoteSync.category.providers": "Penyedia model",
  "remoteSync.category.providers.warning":
    "Konfigurasi model di perangkat ini menjadi acuan dan otomatis disinkronkan ke perangkat jarak jauh setelah Anda menyimpannya. Kunci API dan status login ikut disinkronkan.",
  "remoteSync.category.skills": "Skill",
  "remoteSync.category.subagents": "Subagen",
  "remoteSync.dependency.groupSeparator": "; ",
  "remoteSync.dependency.missingMcp":
    "MCP yang tidak tersedia di perangkat jarak jauh: {names}",
  "remoteSync.dependency.missingSkills":
    "Skill yang tidak tersedia di perangkat jarak jauh: {names}",
  "remoteSync.dependency.nameSeparator": ", ",
  "remoteSync.description":
    "Sinkronkan konfigurasi lokal ke perangkat jarak jauh.",
  "remoteSync.device.lastSynced": "Disinkronkan {time}",
  "remoteSync.device.lastSynced.today": "Disinkronkan hari ini pukul {time}",
  "remoteSync.device.neverSynced": "Belum disinkronkan",
  "remoteSync.device.status.connecting": "Menghubungkan…",
  "remoteSync.device.status.failed": "Sinkronisasi terakhir gagal",
  "remoteSync.device.status.offline": "Tidak terhubung",
  "remoteSync.device.status.online": "Terhubung",
  "remoteSync.dialog.categories": "Konten yang disinkronkan",
  "remoteSync.dialog.minimize":
    "Minimalkan jendela. Sinkronisasi tetap berjalan",
  "remoteSync.dialog.offline":
    "Perangkat sedang offline, sehingga tindakan dinonaktifkan. Daftar akan diperbarui secara otomatis saat perangkat kembali online.",
  "remoteSync.dialog.title": "Sinkronisasi data",
  "remoteSync.difference.changes": "{count} perubahan",
  "remoteSync.difference.matching": "Identik",
  "remoteSync.empty.connect": "Hubungkan perangkat jarak jauh",
  "remoteSync.empty.description":
    "Hubungkan perangkat SSH, WSL, atau Docker untuk mengirim konfigurasi perangkat ini ke direktori ~/.quin di perangkat tersebut.",
  "remoteSync.empty.title": "Tidak ada perangkat yang terhubung",
  "remoteSync.error.offline":
    "Koneksi perangkat terputus saat pengiriman. Pengiriman tidak selesai.",
  "remoteSync.error.preflightTimeout":
    "Pemeriksaan akses tulis di perangkat jarak jauh kehabisan waktu. Tidak ada data yang ditulis.",
  "remoteSync.error.pushFailed": "Pengiriman gagal: {error}",
  "remoteSync.item.conflict":
    "Item di perangkat jarak jauh telah berubah. Segarkan dan coba lagi.",
  "remoteSync.item.failed": "Sinkronisasi gagal: {error}",
  "remoteSync.item.stopped": "Dihentikan",
  "remoteSync.item.unknownError": "Kesalahan tidak diketahui",
  "remoteSync.minimized.failed":
    "Sinkronisasi perlu ditangani. Klik untuk melihat",
  "remoteSync.minimized.finished":
    "Sinkronisasi selesai. Klik untuk melihat hasilnya",
  "remoteSync.minimized.pushing": "Menyinkronkan… Klik untuk melihat",
  "remoteSync.minimized.restore":
    "Klik untuk menampilkan kembali jendela sinkronisasi",
  "remoteSync.operation.difference": "Perbedaan",
  "remoteSync.operation.push": "Kirim",
  "remoteSync.operation.synced": "Sudah disinkronkan",
  "remoteSync.operation.update": "Perbarui",
  "remoteSync.overview.autoSync": "Sinkronisasi otomatis",
  "remoteSync.overview.column.category": "Kategori",
  "remoteSync.overview.column.local": "Lokal",
  "remoteSync.overview.column.remote": "Jarak jauh",
  "remoteSync.overview.description":
    "Tinjau perbedaan konfigurasi antara perangkat ini dan perangkat tujuan.",
  "remoteSync.overview.loadFailed": "Gagal memuat",
  "remoteSync.overview.loading": "Memuat…",
  "remoteSync.overview.syncFailed": "Sinkronisasi gagal",
  "remoteSync.providers.apiKey": "Kunci API {key}",
  "remoteSync.providers.empty":
    "Tidak ada penyedia model kustom di perangkat ini",
  "remoteSync.providers.error.capabilityUnavailable":
    "Versi di perangkat jarak jauh tidak mendukung sinkronisasi konfigurasi model",
  "remoteSync.providers.error.hostExecutionFailed":
    "Sinkronisasi gagal dijalankan di perangkat ini",
  "remoteSync.providers.error.sessionUnavailable":
    "Koneksi ke perangkat jarak jauh tidak lagi tersedia",
  "remoteSync.providers.error.sourceReadFailed":
    "Gagal membaca konfigurasi model lokal",
  "remoteSync.providers.error.targetApplyFailed":
    "Perangkat jarak jauh gagal menerapkan konfigurasi",
  "remoteSync.providers.error.targetCallFailed":
    "Gagal menghubungi layanan sinkronisasi jarak jauh",
  "remoteSync.providers.error.targetCommitFailed":
    "Perangkat jarak jauh gagal mencatat hasil sinkronisasi",
  "remoteSync.providers.error.targetRefreshFailed":
    "Perangkat jarak jauh gagal memuat ulang konfigurasi model",
  "remoteSync.providers.error.targetWriteFailed":
    "Perangkat jarak jauh gagal menulis konfigurasi",
  "remoteSync.providers.error.unknown": "Kesalahan tidak diketahui",
  "remoteSync.providers.status.failed":
    "Sinkronisasi otomatis gagal {time}: {reason}",
  "remoteSync.providers.status.loadFailed":
    "Gagal membaca status sinkronisasi otomatis",
  "remoteSync.providers.status.never": "Belum disinkronkan secara otomatis",
  "remoteSync.providers.status.noLane":
    "Sinkronisasi berjalan otomatis setelah Anda membuka proyek di perangkat ini",
  "remoteSync.providers.status.running": "Menyinkronkan secara otomatis…",
  "remoteSync.providers.status.success": "Disinkronkan secara otomatis {time}",
  "remoteSync.rules.description":
    "Sinkronisasi hanya menambah atau memperbarui item. Konten yang hanya ada di perangkat jarak jauh tetap tersimpan.",
  "remoteSync.rules.title": "Aturan sinkronisasi",
  "remoteSync.selection.empty": "Belum ada item yang dipilih",
  "remoteSync.selection.failed": "{count} gagal",
  "remoteSync.selection.selectAll": "Pilih semua",
  "remoteSync.selection.summary": "{count} item akan disinkronkan",
  "remoteSync.title": "Sinkronisasi data",
  "remoteSync.version.contentDiffers": "Konten berbeda",
  "remoteSync.version.pushSourceOlder": "Versi lokal lebih lama",
  "resourceManager.appUsage": "Quin",
  "resourceManager.category.base": "Layanan dasar",
  "resourceManager.category.builtinPlugin": "Plugin bawaan",
  "resourceManager.category.communityPlugin": "Plugin komunitas",
  "resourceManager.category.task": "Proses tugas",
  "resourceManager.column.pid": "PID",
  "resourceManager.column.process": "Proses",
  "resourceManager.cpu": "CPU",
  "resourceManager.empty": "Tidak ada proses",
  "resourceManager.loading": "Membaca penggunaan sumber daya...",
  "resourceManager.memory": "Memori",
  "resourceManager.network": "Jaringan",
  "resourceManager.network.clear": "Kosongkan",
  "resourceManager.network.count":
    "{count} permintaan · {dropped} dikeluarkan atau dibuang",
  "resourceManager.network.description":
    "Mencatat permintaan aplikasi lokal selama jendela ini terbuka. Hanya 1.000 permintaan terbaru yang disimpan.",
  "resourceManager.network.empty": "Menunggu permintaan jaringan baru…",
  "resourceManager.network.filter":
    "Filter menurut URL, proses, PID, atau metode",
  "resourceManager.network.method": "Metode",
  "resourceManager.network.next": "Berikutnya",
  "resourceManager.network.noMatches": "Tidak ada permintaan yang cocok",
  "resourceManager.network.previous": "Sebelumnya",
  "resourceManager.network.process": "Proses / PID",
  "resourceManager.network.time": "Waktu",
  "resourceManager.network.unavailable":
    "Catatan permintaan jaringan tidak tersedia",
  "resourceManager.processCount": "{count} proses",
  "resourceManager.sampling": "Mengambil sampel metrik",
  "resourceManager.storage": "Penyimpanan",
  "resourceManager.storage.category.backups": "Cadangan",
  "resourceManager.storage.category.config":
    "Pengaturan, kredensial, dan workspace",
  "resourceManager.storage.category.devTraces": "Jejak pengembangan",
  "resourceManager.storage.category.exports":
    "Hasil ekspor dan paket umpan balik",
  "resourceManager.storage.category.logs": "Log dan laporan crash",
  "resourceManager.storage.category.modelTrajectory": "Jejak pemanggilan model",
  "resourceManager.storage.category.other": "Lainnya",
  "resourceManager.storage.category.runtimes": "Runtime agen dan plugin",
  "resourceManager.storage.category.sessionStore": "Sesi dan basis data",
  "resourceManager.storage.category.subagentTranscripts": "Transkrip subagen",
  "resourceManager.storage.category.toolOutputs":
    "Keluaran alat dan cache sementara",
  "resourceManager.storage.categoryDescription.backups":
    "Salinan basis data dan pengaturan yang dibuat sebelum peningkatan versi atau migrasi.",
  "resourceManager.storage.categoryDescription.config":
    "Pengaturan, kredensial, memori, dan file workspace default.",
  "resourceManager.storage.categoryDescription.devTraces":
    "Rekaman lalu lintas protokol selama pengembangan dan direktori diagnostik yang sudah tidak digunakan.",
  "resourceManager.storage.categoryDescription.exports":
    "Paket log yang diekspor dan lampiran umpan balik.",
  "resourceManager.storage.categoryDescription.logs":
    "Log aplikasi dan agen serta laporan crash. File hari ini tetap disimpan.",
  "resourceManager.storage.categoryDescription.modelTrajectory":
    "Rekaman lengkap permintaan dan respons model yang digunakan oleh penampil jejak pemanggilan.",
  "resourceManager.storage.categoryDescription.other":
    "File yang belum dikategorikan dan salinan lama yang tertinggal setelah direktori data diubah.",
  "resourceManager.storage.categoryDescription.runtimes":
    "Runtime agen bawaan, komponen Computer Use, dan plugin.",
  "resourceManager.storage.categoryDescription.sessionStore":
    "Indeks tugas, snapshot sesi, dan checkpoint. Hapus atau arsipkan tugas untuk membersihkan data ini.",
  "resourceManager.storage.categoryDescription.subagentTranscripts":
    "Rekaman percakapan lengkap dari setiap eksekusi subagen (transcript.jsonl). Ukuran tiap file dapat mencapai puluhan MB. Sesi yang aktif dalam 24 jam terakhir tetap disimpan.",
  "resourceManager.storage.categoryDescription.toolOutputs":
    "Arsip hasil alat, keluaran lengkap perintah, cache gambar, dan file sementara. Data ini belum dapat dibersihkan.",
  "resourceManager.storage.clean": "Bersihkan",
  "resourceManager.storage.cleanFailed": "Pembersihan gagal",
  "resourceManager.storage.cleanNothing": "Tidak ada yang perlu dibersihkan",
  "resourceManager.storage.cleanPartial":
    "{size} ruang berhasil dikosongkan. {count} item tidak dapat dihapus",
  "resourceManager.storage.cleanSuccess": "{size} ruang berhasil dikosongkan",
  "resourceManager.storage.cleaning": "Membersihkan…",
  "resourceManager.storage.confirmDescription.backups":
    "Salinan ini dapat digunakan untuk memulihkan data jika terjadi masalah saat peningkatan versi atau migrasi. Penghapusan salinan ini tidak dapat diurungkan.",
  "resourceManager.storage.confirmSize": "Sekitar {size} data akan dihapus.",
  "resourceManager.storage.confirmTitle": "Bersihkan “{category}”?",
  "resourceManager.storage.detailBack": "Kembali",
  "resourceManager.storage.disk": "Disk",
  "resourceManager.storage.diskFree": "{free} tersedia dari {total}",
  "resourceManager.storage.diskUnknown": "Kapasitas disk tidak tersedia",
  "resourceManager.storage.diskUsage": "Quin menggunakan {used}",
  "resourceManager.storage.errors":
    "{count} direktori tidak dapat dibaca. Totalnya mungkin lebih kecil dari ukuran sebenarnya.",
  "resourceManager.storage.estimate":
    "Ukuran ini merupakan perkiraan. Hard link dan file hasil kloning mungkin terhitung dua kali.",
  "resourceManager.storage.failed": "Penghitungan gagal",
  "resourceManager.storage.filesCount": "{count} file",
  "resourceManager.storage.idle": "Belum dihitung",
  "resourceManager.storage.lastScanned": "Terakhir dihitung {time}",
  "resourceManager.storage.legendMore": "{count} kategori lainnya",
  "resourceManager.storage.moreEntries": "{count} item lainnya",
  "resourceManager.storage.rescan": "Hitung ulang",
  "resourceManager.storage.reveal": "Tampilkan di pengelola file",
  "resourceManager.storage.roots": "Direktori data",
  "resourceManager.storage.scanning": "Menghitung…",
  "resourceManager.storage.summaryTotal": "Total ruang yang digunakan Quin",
  "resourceManager.systemUsage": "Sistem",
  "resourceManager.title": "Pengelola sumber daya",
  "resourceManager.unavailable":
    "Antarmuka penghubung pengelola sumber daya tidak tersedia",
  "rewards.loadFailed": "Tidak dapat memuat halaman ini. Silakan coba lagi.",
  "rewards.menuBadge": "Hadiah",
  "rewards.menuTitle": "Ajak teman",
  "rewards.openWebsite": "Buka situs web",
  "rewards.title": "Hadiah",
  "root.modelSelection.loadFailed": "Gagal memuat konfigurasi model.",
  "scheduledPreview.addSchedule": "Tambah jadwal",
  "scheduledPreview.keepAwakeDisabled": "Cegah mode tidur dinonaktifkan",
  "scheduledPreview.keepAwakeEnabled": "Cegah mode tidur diaktifkan",
  "scheduledPreview.toast.running": "Menjalankan “{title}”…",
  "scheduledPreview.toast.view": "Lihat",
  "server.description": "Hubungkan ke server Quin yang sudah berjalan.",
  "server.name": "Nama tampilan",
  "server.namePlaceholder": "Misalnya Studio",
  "server.token": "Token (opsional)",
  "server.tokenPlaceholder": "Masukkan token koneksi",
  "server.url": "URL server",
  "server.urlPlaceholder": "Misalnya https://studio.example.com:3030",
  "server.validation.invalidUrl": "URL server tidak valid",
  "server.validation.urlRequired": "URL server wajib diisi",
  "server.workspacePath": "Direktori default (opsional)",
  "server.workspacePathDescription":
    "Kosongkan untuk memilih direktori di server setelah terhubung.",
  "server.workspacePathPlaceholder": "Misalnya /srv/project",
  "settings.agentAlwaysBackground": "Selalu jalankan subagen di latar belakang",
  "settings.agentAlwaysBackgroundDescription":
    "Subagen selalu dimulai di latar belakang dan hasilnya dikirim pada giliran berikutnya, sehingga Anda bisa terus bekerja selama subagen berjalan. Nonaktifkan opsi ini agar model dapat memilih. Subagen kemudian berjalan di latar depan kecuali model meminta agar subagen berjalan di latar belakang. Pengaturan ini berlaku untuk sesi baru dan sesi yang dipulihkan setelah aplikasi dimulai ulang. Sesi aktif tetap menggunakan pengaturan saat ini.",
  "settings.agentBehavior.title": "Perilaku dan alat",
  "settings.appearance.codeDescription":
    "Atur tema, ukuran font, dan opsi tampilan kode secara terpisah dari ukuran font antarmuka.",
  "settings.appearance.codeTitle": "Pengaturan kode",
  "settings.appearance.interfaceDescription":
    "Pilih tema aplikasi dan ukuran teks antarmuka.",
  "settings.appearance.interfaceTitle": "Pengaturan antarmuka",
  "settings.appearanceTitle": "Tampilan",
  "settings.askUserQuestionAutoResolution":
    "Lanjutkan otomatis jika pertanyaan belum dijawab",
  "settings.askUserQuestionAutoResolutionDescription":
    "Jika diaktifkan, agen otomatis melanjutkan tugas setelah pertanyaannya tidak dijawab selama 5 menit. Jika dinonaktifkan, agen menunggu jawaban Anda untuk pertanyaan saat ini dan berikutnya.",
  "settings.autoDownloadAndInstallUpdates":
    "Unduh dan instal pembaruan secara otomatis",
  "settings.autoDownloadAndInstallUpdatesDescription":
    "Jika diaktifkan, pembaruan langsung diunduh begitu terdeteksi. Jika ada tugas yang sedang berjalan, aplikasi tetap meminta konfirmasi sebelum memulai ulang.",
  "settings.autoLaunchOnStartup": "Jalankan saat startup",
  "settings.autoLaunchOnStartupDescription":
    "Jalankan Quin Work otomatis saat Anda masuk. Di Windows, aplikasi tetap di baki sistem tanpa membuka jendela utama; klik ikon baki untuk membuka aplikasi.",
  "settings.automations.betaBadge": "Beta",
  "settings.automations.title": "Otomatisasi",
  "settings.breadcrumbLabel": "Jalur pengaturan",
  "settings.browser.clear.failed": "Gagal menghapus data browser bawaan.",
  "settings.browser.clearAll.action": "Hapus semua",
  "settings.browser.clearAll.confirmAction": "Hapus data",
  "settings.browser.clearAll.confirmDescription":
    "Anda akan keluar dari situs tempat Anda login di browser bawaan. Cookie, data situs, cache, dan riwayat kunjungan terbaru akan dihapus. Tindakan ini tidak dapat diurungkan.",
  "settings.browser.clearAll.confirmTitle": "Hapus semua data browser bawaan?",
  "settings.browser.clearAll.description":
    "Hapus cookie, data situs, cache, dan riwayat kunjungan terbaru dari browser bawaan. Tindakan ini tidak dapat diurungkan.",
  "settings.browser.clearAll.success": "Semua data browser bawaan dihapus",
  "settings.browser.clearAll.title": "Hapus semua data browser",
  "settings.browser.clearCache.action": "Hapus cache",
  "settings.browser.clearCache.description":
    "Hapus cache HTTP, Cache Storage, dan service worker. Cookie, data situs lokal, dan riwayat kunjungan terbaru tetap disimpan.",
  "settings.browser.clearCache.success": "Cache browser bawaan dihapus",
  "settings.browser.clearCache.title": "Hapus cache browser bawaan",
  "settings.browser.control.description":
    "Aktifkan plugin resmi Browser Use agar sesi baru dapat mengakses dan mengendalikan halaman web melalui browser.",
  "settings.browser.control.disabledToast":
    "Kontrol browser bawaan dinonaktifkan",
  "settings.browser.control.enabledToast": "Kontrol browser bawaan diaktifkan",
  "settings.browser.control.title": "Aktifkan kontrol browser",
  "settings.browser.data.section": "Data browser",
  "settings.browser.desktopOnly":
    "Data browser hanya dapat dikelola di aplikasi desktop Quin.",
  "settings.browser.htmlClickOpensBrowser":
    "Buka file HTML di browser bawaan saat diklik",
  "settings.browser.htmlClickOpensBrowserDescription":
    "Jika aktif, klik file .html lokal di pohon file untuk membukanya di browser bawaan. Jika nonaktif, klik tersebut membuka pratinjau kode sumber. Opsi “Buka” di menu konteks selalu membuka pratinjau kode sumber.",
  "settings.browser.htmlClickOpensBrowserSaveError":
    "Gagal menyimpan pengaturan. Coba lagi.",
  "settings.browser.import.accessDenied":
    "Impor dibatalkan karena akses ke Chrome Safe Storage di Keychain macOS tidak diizinkan. Tidak ada data Chrome yang diimpor.",
  "settings.browser.import.action": "Impor data browser",
  "settings.browser.import.adminConfirmAction": "Lanjutkan dan minta akses",
  "settings.browser.import.adminConfirmDescription":
    "Di Windows, Chrome melindungi cookie dengan enkripsi App-Bound. Khusus untuk impor ini, Quin akan meminta akses administrator, menjalankan layanan sistem sementara, lalu segera menghapus layanan tersebut setelah impor selesai. Quin tidak pernah membaca atau mengimpor sandi Chrome.",
  "settings.browser.import.adminConfirmTitle":
    "Izinkan akses administrator untuk mengimpor cookie Chrome?",
  "settings.browser.import.adminConsent":
    "Saya mengizinkan akses administrator hanya untuk impor cookie ini",
  "settings.browser.import.ambiguous":
    "Beberapa profil Chrome ditemukan, tetapi profil yang terakhir digunakan tidak dapat ditentukan. Buka profil yang ingin Anda impor, lalu coba lagi.",
  "settings.browser.import.appBoundFailed":
    "Windows gagal mendekripsi cookie Chrome yang dilindungi App-Bound. Tidak ada cookie yang diimpor.",
  "settings.browser.import.cookieProtected":
    "Cookie Chrome dilindungi oleh enkripsi yang terikat pada aplikasi sehingga tidak dapat diimpor dengan aman. Tidak ada data LocalStorage yang tersedia untuk diimpor.",
  "settings.browser.import.description":
    "Impor status login Chrome Anda satu kali ke browser bawaan agar AI dapat membuka situs tempat Anda sudah login dan bekerja lebih lancar.",
  "settings.browser.import.elevationCancelled":
    "Pemberian akses administrator Windows dibatalkan. Tidak ada cookie yang diimpor.",
  "settings.browser.import.elevationRequired":
    "Konfirmasikan akses administrator sebelum mengimpor cookie Chrome yang dilindungi enkripsi App-Bound.",
  "settings.browser.import.executableNotFound":
    "Chrome tidak ditemukan. Instal Chrome, lalu coba lagi.",
  "settings.browser.import.failed": "Gagal mengimpor data browser Chrome.",
  "settings.browser.import.helperVerificationFailed":
    "Quin gagal memverifikasi komponen impor amannya untuk Windows. Instal ulang atau perbarui Quin sebelum mengimpor cookie.",
  "settings.browser.import.localStorageFailed":
    "Snapshot LocalStorage Chrome tidak dapat dibaca. Tutup Chrome, lalu coba lagi.",
  "settings.browser.import.notFound":
    "Tidak ditemukan profil Chrome yang dapat diimpor. Buka Chrome dan pastikan profil tersebut berisi data penjelajahan.",
  "settings.browser.import.partialAppBound":
    "Berhasil mengimpor {entries} entri LocalStorage dari {origins} situs, tetapi cookie yang dilindungi App-Bound di Windows tidak diimpor.",
  "settings.browser.import.partialCookieProtected":
    "Berhasil mengimpor {cookies} cookie dan {entries} entri LocalStorage dari {origins} situs. Sebanyak {skipped} cookie tidak diimpor karena dilindungi Chrome.",
  "settings.browser.import.partialLocalStorage":
    "Berhasil mengimpor {cookies} cookie, tetapi sebagian data LocalStorage tidak diimpor. Menutup Chrome sebelum mencoba lagi mungkin memberikan hasil yang lebih baik.",
  "settings.browser.import.profileLocked":
    "Profil Chrome sedang digunakan sehingga snapshot yang konsisten tidak dapat dibuat. Tutup Chrome, lalu coba lagi.",
  "settings.browser.import.success":
    "Berhasil mengimpor {cookies} cookie dan {entries} entri LocalStorage dari {origins} situs.",
  "settings.browser.import.successWithSkipped":
    "Berhasil mengimpor {cookies} cookie dan {entries} entri LocalStorage dari {origins} situs. Sebanyak {skipped} cookie tidak diimpor.",
  "settings.browser.import.title": "Impor status login Chrome",
  "settings.browser.open.section": "Cara membuka file",
  "settings.browser.security.section": "Keamanan",
  "settings.browser.title": "Browser Use",
  "settings.closeToTrayGnomeHint":
    "Di GNOME, instal ekstensi AppIndicator lalu mulai ulang aplikasi untuk mengaktifkan opsi ini.",
  "settings.closeToTrayOnWindows":
    "Sembunyikan jendela ke baki sistem saat ditutup",
  "settings.closeToTrayOnWindowsDescription":
    "Tombol tutup dan pintasan untuk menutup jendela akan menyembunyikan jendela. Pilih Keluar dari baki sistem untuk menutup aplikasi sepenuhnya. Opsi ini aktif secara default di Windows. Di Linux, ketersediaannya bergantung pada apakah lingkungan desktop menyediakan baki sistem.",
  "settings.closeToTrayUnavailable":
    "Lingkungan desktop Anda tidak menyediakan baki sistem, sehingga opsi untuk menyembunyikan jendela ke baki saat ditutup tidak dapat diaktifkan.",
  "settings.commands.add": "Baru",
  "settings.commands.addDescription":
    "Isi nama perintah dan prompt, lalu simpan untuk kembali ke daftar.",
  "settings.commands.addNew": "Perintah baru",
  "settings.commands.backToList": "Kembali",
  "settings.commands.delete.description":
    'Yakin ingin menghapus perintah "{name}"? Tindakan ini tidak dapat dibatalkan.',
  "settings.commands.delete.title": "Hapus perintah",
  "settings.commands.description":
    "Kelola file perintah .md milik Quin Agent. Jalankan perintah dengan mengetik /command-name di chat.",
  "settings.commands.edit": "Edit perintah",
  "settings.commands.editDescription":
    "Ubah perintah, lalu simpan untuk kembali ke daftar.",
  "settings.commands.empty": "Belum ada perintah pengguna",
  "settings.commands.form.argumentHint.label": "Petunjuk argumen (opsional)",
  "settings.commands.form.argumentHint.placeholder": "Misalnya <file-path>",
  "settings.commands.form.description.label": "Deskripsi (opsional)",
  "settings.commands.form.description.placeholder":
    "Deskripsi singkat yang ditampilkan di pemilih perintah",
  "settings.commands.form.name.label": "Nama",
  "settings.commands.form.name.placeholder": "my-command",
  "settings.commands.form.prompt.label": "Prompt",
  "settings.commands.form.prompt.placeholder":
    "Tulis prompt yang akan dikirim saat perintah ini dipanggil...",
  "settings.commands.form.validation.nameCharacters":
    "Hanya huruf, angka, tanda hubung, dan garis bawah yang diperbolehkan",
  "settings.commands.form.validation.nameLength":
    "Panjang nama harus antara {min} dan {max} karakter",
  "settings.commands.form.validation.promptRequired": "Prompt wajib diisi",
  "settings.commands.group.local": "Perintah pengguna",
  "settings.commands.group.plugin": "Perintah plugin",
  "settings.commands.import.action": "Impor",
  "settings.commands.import.clearAll": "Batalkan semua pilihan",
  "settings.commands.import.collapseSource": "Sembunyikan perintah",
  "settings.commands.import.deselectSource":
    "Batalkan pilihan semua perintah dari sumber ini",
  "settings.commands.import.empty":
    "Tidak ditemukan perintah yang dapat diimpor. Periksa direktori perintah agen eksternal, lalu pindai lagi.",
  "settings.commands.import.expandSource": "Tampilkan perintah",
  "settings.commands.import.failed": "Gagal",
  "settings.commands.import.finish": "Selesai",
  "settings.commands.import.imported": "Diimpor",
  "settings.commands.import.importing": "Sedang mengimpor perintah ke Quin",
  "settings.commands.import.itemCount": "{count} perintah",
  "settings.commands.import.mode.copy": "Salin",
  "settings.commands.import.mode.copy.description":
    "Salin file perintah ke Quin. Perubahan berikutnya pada file agen eksternal tidak akan disinkronkan secara otomatis.",
  "settings.commands.import.mode.symlink": "Tautan simbolis",
  "settings.commands.import.mode.symlink.description":
    "Buat tautan ke file perintah agen eksternal. Quin mengikuti perubahan pada file sumber, tetapi perintah ini hanya berfungsi selama jalur sumber tetap dapat diakses.",
  "settings.commands.import.modeHelp": "Bantuan mode impor",
  "settings.commands.import.modeLabel": "Mode impor",
  "settings.commands.import.open": "Impor perintah dari agen eksternal",
  "settings.commands.import.resultEmpty":
    "Tidak ada hasil impor perintah yang dikembalikan.",
  "settings.commands.import.resultList": "Hasil impor perintah",
  "settings.commands.import.scanning":
    "Memindai perintah yang dapat diimpor...",
  "settings.commands.import.scope.global": "Global",
  "settings.commands.import.scope.project": "Proyek",
  "settings.commands.import.scopeEmpty":
    "Tidak ditemukan perintah dalam cakupan ini.",
  "settings.commands.import.scopeLabel": "Cakupan",
  "settings.commands.import.selectAll": "Pilih semua",
  "settings.commands.import.selectSource":
    "Pilih semua perintah dari sumber ini",
  "settings.commands.import.selectionCount": "{selected}/{total} dipilih",
  "settings.commands.import.skipReason.sameNameExists": "Nama sudah digunakan",
  "settings.commands.import.skipReason.targetExists": "File sudah ada",
  "settings.commands.import.skipped": "Dilewati",
  "settings.commands.import.start": "Impor perintah yang dipilih",
  "settings.commands.import.summary":
    "Ditemukan {count} perintah yang dapat diimpor",
  "settings.commands.import.target.global": "Impor ke cakupan global",
  "settings.commands.import.target.project": "Impor ke proyek",
  "settings.commands.import.targetLabel": "Tujuan impor",
  "settings.commands.import.title": "Impor perintah agen eksternal",
  "settings.commands.noDescription": "Tanpa deskripsi",
  "settings.commands.openUserCommandsFolder": "Buka folder perintah pengguna",
  "settings.commands.searchPlaceholder": "Cari perintah...",
  "settings.commands.source.quinAgent": "Agen Quin Work",
  "settings.commands.sourceFilterLabel": "Filter sumber",
  "settings.commands.title": "Perintah",
  "settings.computerUse.composerEntry.description":
    "Jika opsi ini dinonaktifkan, tombol di kolom pesan akan disembunyikan.",
  "settings.computerUse.composerEntry.label":
    "Tampilkan tombol Computer Use di kolom pesan",
  "settings.computerUse.composerEntry.requiresEnabled":
    "Aktifkan Computer Use terlebih dahulu untuk menampilkan tombol ini di kolom pesan.",
  "settings.computerUse.composerEntry.saveFailed": "Gagal menyimpan: {error}",
  "settings.computerUse.disabledToast":
    "Computer Use dinonaktifkan. Percakapan yang sudah ada memerlukan mulai ulang Quin agar berlaku.",
  "settings.computerUse.grants.count": "{count}",
  "settings.computerUse.grants.empty":
    "Belum ada aplikasi yang diizinkan. Tindakan tulis (klik/mengetik) ditolak; tindakan hanya-baca (tangkapan layar, daftar jendela) tetap berfungsi.",
  "settings.computerUse.grants.hint":
    "Aplikasi ini dapat dioperasikan oleh Computer Use (klik, mengetik). Pencabutan berlaku pada tindakan berikutnya — tanpa perlu memulai ulang.",
  "settings.computerUse.grants.revoke": "Cabut",
  "settings.computerUse.grants.title": "Aplikasi yang diizinkan",
  "settings.computerUse.pluginDisabledHint":
    "Plugin Computer Use belum aktif. Aktifkan di menu Plugin untuk menggunakan Computer Use.",
  "settings.computerUse.sandboxBlocksProcess":
    "Tingkat sandbox saat ini **ketat** (termasuk tanpa proses): meluncurkan aplikasi baru langsung ditolak.",
  "settings.computerUse.sandboxBlocksWrites":
    "Tingkat sandbox saat ini mencakup **hanya-baca**: tindakan tulis Computer Use (klik, mengetik) langsung ditolak, bahkan untuk aplikasi yang diizinkan. Tingkat ini adalah batas keras per sesi dan tabel izin tidak dapat mengesampingkannya.",
  "settings.computerUse.title": "Computer Use",
  "settings.computerUse.toggleDescription":
    "Mengaktifkan opsi ini akan mengaktifkan Computer Use beserta server MCP dan skill terkait.",
  "settings.computerUse.toggleLabel": "Aktifkan Computer Use",
  "settings.computerUse.unsupported.badge": "Tidak tersedia di sini",
  "settings.computerUse.unsupported.group": "Fitur bawaan yang tidak tersedia",
  "settings.computerUse.unsupported.linuxDescription":
    "Computer Use belum tersedia di desktop Linux. Beralihlah ke workspace lokal di macOS atau Windows.",
  "settings.computerUse.unsupported.remoteDescription":
    "Computer Use belum mendukung SSH, WSL, Docker, atau lingkungan jarak jauh lainnya. Beralihlah ke workspace lokal di macOS atau Windows.",
  "settings.computerUse.unsupported.title":
    "Computer Use tidak tersedia di sini",
  "settings.create.action": "Baru",
  "settings.darkTheme": "Tema kode gelap",
  "settings.darkThemeDescription":
    "Tema penyorotan kode untuk antarmuka gelap.",
  "settings.dataBaseDir": "Jalur penyimpanan data",
  "settings.dataBaseDirBrowse": "Pilih folder",
  "settings.dataBaseDirCopyFailed": "Gagal menyalin data. Jalur tidak berubah.",
  "settings.dataBaseDirCopying":
    "Sedang menyalin data, jangan tutup aplikasi...",
  "settings.dataBaseDirDescription":
    "Direktori akar untuk data aplikasi. Secara default, aplikasi menggunakan direktori home pengguna. Data yang ada akan disalin ke lokasi baru. Akhiran jalur .quin/v2 tidak dapat diubah.",
  "settings.dataBaseDirForbiddenInstallDir":
    "Di Windows, folder instalasi Quin tidak dapat digunakan sebagai direktori data. Pilih folder di luar lokasi instalasi aplikasi.",
  "settings.dataBaseDirMigrationCorrupt":
    "Pemeriksaan integritas basis data gagal. Jalur dan berkas asli tidak diubah.",
  "settings.dataBaseDirMigrationSymlink":
    "Direktori data sumber berisi tautan simbolik. Jalur tidak diubah. Ganti tautan yang ingin dimigrasikan dengan berkas atau folder sebenarnya, lalu coba lagi.",
  "settings.dataBaseDirMigrationUnverified":
    "Migrasi tidak dapat diverifikasi. Jalur tidak diubah. Simpan berkas asli dan coba lagi setelah memeriksanya, atau pilih folder lain.",
  "settings.dataBaseDirPlaceholder": "Default: direktori home pengguna",
  "settings.dataBaseDirRestartRequired":
    "Data telah disimpan. Mulai ulang aplikasi untuk menerapkan perubahan.",
  "settings.dataBaseDirSave": "Simpan",
  "settings.dataImport.title": "Impor data",
  "settings.desktopChromiumHardwareAcceleration":
    "Akselerasi perangkat keras Chrome",
  "settings.desktopChromiumHardwareAccelerationDescription":
    "Nonaktifkan opsi ini untuk mengatasi jendela kosong, aplikasi yang tiba-tiba berhenti, atau masalah perenderan akibat GPU atau driver tertentu. Mulai ulang aplikasi untuk menerapkan perubahan.",
  "settings.desktopChromiumHardwareAccelerationSavedHint":
    "Pengaturan akselerasi perangkat keras Chrome telah disimpan. Mulai ulang aplikasi untuk menerapkan perubahan.",
  "settings.desktopPet.description":
    "Biarkan maskot di desktop untuk menampilkan kemajuan tugas dan konfirmasi yang tertunda.",
  "settings.desktopPet.show": "Tampilkan maskot desktop",
  "settings.desktopPet.showDescription":
    "Matikan untuk menyembunyikan jendela maskot dan popup tugas. Anda dapat mengaktifkannya kembali di sini kapan saja.",
  "settings.desktopPet.size": "Ukuran",
  "settings.desktopPet.sizeDescription":
    "Hanya mengatur ukuran maskot mengambang; pulau dinamis tidak terpengaruh.",
  "settings.desktopPet.sizeValue": "{value}%",
  "settings.desktopPet.title": "Maskot Desktop",
  "settings.desktopPet.unavailable":
    "Maskot desktop tidak tersedia dalam sesi ini. Mulai ulang aplikasi untuk mencoba lagi.",
  "settings.desktopPet.walkEnabled": "Biarkan maskot berjalan-jalan",
  "settings.desktopPet.walkEnabledDescription":
    "Jika dimatikan, maskot tetap di tempatnya dan tidak berkeliaran sendiri.",
  "settings.dynamicWorkflow": "Alur kerja dinamis",
  "settings.dynamicWorkflow.defaultTag": "Default",
  "settings.dynamicWorkflow.option.alwaysOn": "Selalu aktif",
  "settings.dynamicWorkflow.option.alwaysOn.description":
    "Anda dapat mengetik /workflow. Model juga dapat memulai alur kerja sendiri jika permintaan Anda memerlukannya.",
  "settings.dynamicWorkflow.option.disabled": "Nonaktif",
  "settings.dynamicWorkflow.option.disabled.description":
    "Nonaktifkan alur kerja. Model tidak dapat memulai alur kerja baru, dan tab Alur kerja tidak lagi ditampilkan di halaman Otomatisasi. Alur kerja yang sudah ada dalam percakapan tetap dapat dibaca.",
  "settings.dynamicWorkflow.option.onDemand": "Melalui perintah",
  "settings.dynamicWorkflow.option.onDemand.description":
    "Model hanya memulai alur kerja saat Anda mengetik /workflow.",
  "settings.dynamicWorkflow.saveError":
    "Gagal menyimpan pengaturan alur kerja dinamis",
  "settings.dynamicWorkflowDescription":
    "Izinkan model mengoordinasikan banyak subagen yang bekerja secara paralel untuk menangani tugas kompleks dan menghasilkan pekerjaan berkualitas tinggi.",
  "settings.embeddedBrowserAllowInsecureCertificates":
    "Abaikan kesalahan sertifikat",
  "settings.embeddedBrowserAllowInsecureCertificatesDescription":
    "Jika diaktifkan, browser bawaan berhenti memverifikasi sertifikat HTTPS. Pengaturan ini hanya berlaku untuk browser bawaan. Mulai ulang aplikasi untuk menerapkannya.",
  "settings.embeddedBrowserAllowInsecureCertificatesSavedHint":
    "Pengaturan sertifikat disimpan. Mulai ulang aplikasi untuk menerapkannya.",
  "settings.evolution.after": "Setelah diterapkan",
  "settings.evolution.applicationsTitle": "Perubahan yang diterapkan",
  "settings.evolution.applied":
    "Diterapkan {path} (putusan pemutaran ulang: {verdict})",
  "settings.evolution.apply": "Terapkan",
  "settings.evolution.autoCycleInterval": "Interval evolusi otomatis (jam)",
  "settings.evolution.autoCycleIntervalDescription":
    "Saat waktunya tiba, menjalankan otomatis sinyal → kandidat → pembuatan usulan; mingguan (168) secara bawaan. Atur 0 untuk mematikannya. Usulan menunggu persetujuan Anda — verifikasi pemutaran ulang terjadi saat penerapan, dan aset tidak pernah diubah otomatis.",
  "settings.evolution.before": "Isi saat ini",
  "settings.evolution.beforeMissing": "(berkas tujuan tidak ada; akan dibuat)",
  "settings.evolution.description":
    "Usulan, bukti pemutaran ulang, dan catatan penerapan berada di direktori .evolution ruang kerja. Pemutaran ulang dijalankan sebelum setiap penerapan; putusan yang menurun atau tidak meyakinkan ditolak secara bawaan.",
  "settings.evolution.empty":
    "Belum ada usulan untuk ditinjau di ruang kerja ini.",
  "settings.evolution.forceApply": "Tetap terapkan (tercatat)",
  "settings.evolution.loading": "Memuat…",
  "settings.evolution.proposalsTitle": "Usulan menunggu tinjauan",
  "settings.evolution.refresh": "Segarkan",
  "settings.evolution.refused": "Penerapan ditolak: {reason}",
  "settings.evolution.replayMissing": "pemutaran ulang: belum diverifikasi",
  "settings.evolution.replayVerdict": "pemutaran ulang: {verdict}",
  "settings.evolution.revert": "Kembalikan",
  "settings.evolution.reverted": "Dikembalikan {path}",
  "settings.evolution.runsTitle": "Siklus evolusi terbaru",
  "settings.evolution.title": "Evolusi",
  "settings.evolution.unavailable":
    "Host ini tidak menyediakan layanan evolusi (diperlukan host desktop lokal).",
  "settings.evolution.workspaceLabel": "Jalur ruang kerja",
  "settings.evolution.workspacePlaceholder":
    "Jalur absolut ruang kerja yang akan ditinjau",
  "settings.fontSize": "Ukuran font kode",
  "settings.fontSizeDescription":
    "Atur ukuran font default untuk blok kode, pratinjau file, dan tampilan perbedaan.",
  "settings.fontSmoothing": "Penghalusan font",
  "settings.fontSmoothingDescription":
    "Gunakan penghalusan skala abu-abu. Teks mungkin tampak lebih tipis. Hasilnya bergantung pada layar.",
  "settings.hooks.add": "Hook baru",
  "settings.hooks.advanced": "Lanjutan",
  "settings.hooks.args": "Argumen",
  "settings.hooks.argsHint": "Satu argumen argv per baris.",
  "settings.hooks.argsPlaceholder": "Satu argumen argv per baris",
  "settings.hooks.async": "Jalankan di latar belakang",
  "settings.hooks.backToList": "Kembali",
  "settings.hooks.command": "Perintah",
  "settings.hooks.commandPlaceholder": "Misalnya echo 'Hello from hook'",
  "settings.hooks.customJson": "JSON untuk kolom kustom",
  "settings.hooks.customJsonObjectError":
    "Kolom kustom harus berupa objek JSON.",
  "settings.hooks.customJsonParseError":
    "Gagal mengurai JSON untuk kolom kustom.",
  "settings.hooks.delete": "Hapus hook",
  "settings.hooks.deleteDescription": "Hapus hook {event}?",
  "settings.hooks.description":
    "Kelola hook siklus hidup tugas untuk menjalankan perintah secara otomatis saat peristiwa tertentu terjadi.",
  "settings.hooks.disabled": "Nonaktif",
  "settings.hooks.edit": "Edit hook",
  "settings.hooks.empty": "Belum ada hook yang dikonfigurasi",
  "settings.hooks.enabled": "Aktif",
  "settings.hooks.event": "Peristiwa",
  "settings.hooks.group.compatibility": "Tersedia untuk diimpor",
  "settings.hooks.group.configured": "Hook yang dikonfigurasi",
  "settings.hooks.group.installed": "Terpasang",
  "settings.hooks.group.legacy": "Versi lama",
  "settings.hooks.group.plugins": "Hook plugin",
  "settings.hooks.import": "Impor",
  "settings.hooks.imported": "Hook telah diimpor",
  "settings.hooks.matchAll": "Cocokkan semua",
  "settings.hooks.matcher": "Pencocok",
  "settings.hooks.matcherHint":
    "Kosongkan untuk mencocokkan semua masukan pada peristiwa ini.",
  "settings.hooks.matcherPlaceholder": "Misalnya Write, Edit, Bash",
  "settings.hooks.plugin.authorize": "Izinkan hooks",
  "settings.hooks.plugin.authorized": "Hooks plugin ini diizinkan berjalan",
  "settings.hooks.plugin.remoteReadOnly":
    "Otorisasi hooks plugin hanya dapat diputuskan di desktop",
  "settings.hooks.plugin.revoke": "Cabut otorisasi",
  "settings.hooks.plugin.revoked":
    "Otorisasi hooks plugin ini dicabut (ini juga menghentikan plugin resmi)",
  "settings.hooks.plugin.trustFailed":
    "Tidak dapat menulis otorisasi; periksa akses tulis ke berkas konfigurasi pengguna",
  "settings.hooks.plugin.trustFailedRemote":
    "Otorisasi hooks plugin hanya dapat diputuskan di desktop. Otorisasi di sana.",
  "settings.hooks.plugin.trustRequired": "Belum diotorisasi",
  "settings.hooks.plugin.trustRequiredRemote": "Menunggu otorisasi desktop",
  "settings.hooks.plugin.trustedRemote": "Diotorisasi",
  "settings.hooks.review.notice":
    "Hook dapat berjalan di luar sandbox. Tinjau semua hook yang baru dipasang atau diubah.",
  "settings.hooks.review.reason.blocked_by_policy": "Diblokir oleh kebijakan",
  "settings.hooks.review.reason.bundle_changed":
    "Konfigurasi hook berubah. Tinjau kembali",
  "settings.hooks.review.reason.config_rebuild_failed":
    "Gagal menyusun ulang konfigurasi hook",
  "settings.hooks.review.reason.config_unreadable":
    "Konfigurasi hook tidak dapat dibaca",
  "settings.hooks.review.reason.config_write_failed":
    "Gagal menulis konfigurasi hook",
  "settings.hooks.review.reason.host_unavailable":
    "Hook ini tidak dapat ditinjau melalui koneksi ini",
  "settings.hooks.review.reason.interaction_timeout": "Waktu peninjauan habis",
  "settings.hooks.review.reason.policy_requires_pretrust":
    "Kebijakan mengharuskan hook ini ditandai sebagai tepercaya terlebih dahulu",
  "settings.hooks.review.reason.rejected": "Permintaan ditolak",
  "settings.hooks.review.reason.review_superseded":
    "Tinjauan telah diperbarui. Konfirmasikan kembali",
  "settings.hooks.review.reason.snapshot_mismatch":
    "Konfigurasi hook berubah. Tinjau kembali",
  "settings.hooks.review.reason.trust_store_corrupt":
    "Penyimpanan data kepercayaan rusak. Tinjau kembali",
  "settings.hooks.review.scriptUnavailable":
    "Skrip tidak ditemukan atau tidak dapat dibaca",
  "settings.hooks.review.trust": "Percayai",
  "settings.hooks.review.unavailable":
    "Hook ini tidak dapat ditandai sebagai tepercaya melalui koneksi ini.",
  "settings.hooks.review.worktreeNotice":
    "Kepercayaan ini berlaku untuk repositori sumber {path} dan semua worktree-nya",
  "settings.hooks.scopeUnknown": "Cakupan tidak diketahui",
  "settings.hooks.searchEmpty":
    "Tidak ada hook yang cocok dengan pencarian Anda.",
  "settings.hooks.searchPlaceholder": "Cari hook...",
  "settings.hooks.sessionSnapshot": "Perubahan hook berlaku untuk sesi baru.",
  "settings.hooks.shell": "Shell",
  "settings.hooks.shellPlaceholder": "Default sistem",
  "settings.hooks.statusMessage": "Pesan status",
  "settings.hooks.statusMessagePlaceholder":
    "Misalnya Sedang memeriksa workspace",
  "settings.hooks.timeout": "Batas waktu (detik)",
  "settings.hooks.timeoutHint": "Batas waktu dalam detik",
  "settings.hooks.title": "Hook",
  "settings.hooks.type": "Metode eksekusi",
  "settings.hooks.type.command": "Perintah shell",
  "settings.hooks.type.process": "Proses",
  "settings.hostFacts.copies":
    "{count} salinan, total {humanBytes}, {staleCount} usang",
  "settings.hostFacts.copiesEmpty":
    "Belum ada salinan ruang kerja sandbox (akan muncul setelah Anda mengaktifkan sandbox OS dan menjalankan sesi)",
  "settings.hostFacts.copiesLabel": "Salinan ruang kerja sandbox",
  "settings.hostFacts.description":
    "Ini fakta tentang mesin ini (ditulis ke disk oleh agen). Halaman ini hanya membacanya; ruang kerja jarak jauh dan klien web tidak dapat melihatnya.",
  "settings.hostFacts.imageWorkflowLabel": "Templat alur kerja gambar",
  "settings.hostFacts.title": "Mesin ini",
  "settings.hostFacts.videoWorkflowLabel":
    "Templat alur kerja video (eksperimental)",
  "settings.hostFacts.workflowHowTo":
    "Pembuatan gambar lokal butuh satu langkah lagi: ekspor alur kerja dari ComfyUI dengan «Save (API Format)» dan letakkan di jalur di atas (tidak perlu memulai ulang).",
  "settings.hostFacts.workflowMissing": "Tidak ada: {path}",
  "settings.hostFacts.workflowPresent": "Sudah ada: {path}",
  "settings.httpProxy": "Proksi HTTP",
  "settings.httpProxyCaCertPath": "Sertifikat khusus",
  "settings.httpProxyCaCertPathDescription":
    "Opsional. Tentukan jalur sertifikat akar PEM agar aplikasi menetapkan jalur tersebut sebagai NODE_EXTRA_CA_CERTS untuk model, MCP, alat perintah, dan ekstensi. Perender juga akan memercayai sertifikat itu saat memverifikasi sertifikat. Mulai ulang aplikasi untuk menerapkan perubahan.",
  "settings.httpProxyCaCertPathPlaceholder":
    "Misalnya /Users/name/certs/root-ca.pem",
  "settings.httpProxyDescription":
    'Lalu lintas keluar dari model, MCP, alat perintah, ekstensi, dan perender aplikasi dialihkan melalui proksi ini. Aplikasi tidak membaca variabel lingkungan sistem. Jika dikosongkan, lalu lintas tersebut menggunakan koneksi langsung, sedangkan browser bawaan mengikuti pengaturan proksi sistem. Mulai ulang aplikasi untuk menerapkan perubahan. Untuk ekstensi, Anda juga dapat menjalankan "Reload extensions" dari pusat perintah.',
  "settings.httpProxyNoProxy": "Tanpa proksi",
  "settings.httpProxyNoProxyDescription":
    "Permintaan ke host yang cocok dengan aturan ini menggunakan koneksi langsung tanpa melalui proksi HTTP. Pisahkan aturan dengan koma. Mulai ulang aplikasi untuk menerapkan perubahan.",
  "settings.httpProxyNoProxyPlaceholder":
    "Misalnya localhost,127.0.0.1,::1,.example.com,*.corp.com",
  "settings.httpProxyPlaceholder":
    "Kosongkan agar browser bawaan mengikuti proksi sistem. Contoh proksi: http://127.0.0.1:7890",
  "settings.httpProxySavedHint":
    "Pengaturan proksi jaringan telah disimpan. Mulai ulang aplikasi untuk menerapkan perubahan.",
  "settings.identity.addressStyle": "Gaya sapaan",
  "settings.identity.addressStyle.brief": "Singkat",
  "settings.identity.addressStyle.casual": "Santai",
  "settings.identity.addressStyle.formal": "Formal",
  "settings.identity.addressStyleHint":
    "Ditulis ke USER.md sebagai addressStyle.",
  "settings.identity.addressStyleNone": "Ikuti hubungan",
  "settings.identity.addressUnset": "belum diatur — tidak ada yang dibuat-buat",
  "settings.identity.assistantName": "Nama asisten",
  "settings.identity.assistantNameHint":
    "Ditulis ke IDENTITY.md sebagai name. Jika kosong, dipakai nama bawaan Quin.",
  "settings.identity.assistantNamePlaceholder": "mis. Quin",
  "settings.identity.behavior.clampedItem": "{knob}: {from} → {to}",
  "settings.identity.behavior.clampedTitle": "Dibatasi",
  "settings.identity.behavior.description":
    "Dibaca dari kolom behavior di SOUL.md. Penyetelan yang berlaku ditampilkan lebih dulu, lalu yang dibatasi atau dibuang — kebijakan keamanan tidak bisa dinegosiasikan.",
  "settings.identity.behavior.droppedReason.hard_bottom_line": "batas mutlak",
  "settings.identity.behavior.droppedReason.invalid_value": "nilai tidak valid",
  "settings.identity.behavior.droppedReason.unauthorized_tool":
    "alat tidak diizinkan",
  "settings.identity.behavior.droppedReason.unknown_knob":
    "penyetelan tidak dikenal",
  "settings.identity.behavior.droppedTitle":
    "Dibuang (tidak aman atau tidak valid — tidak berlaku)",
  "settings.identity.behavior.empty":
    "Persona tidak mendeklarasikan penyetelan perilaku apa pun.",
  "settings.identity.behavior.knob.askBeforeNonDestructiveEdit":
    "Tanya sebelum penyuntingan non-destruktif",
  "settings.identity.behavior.knob.autoRunTests":
    "Jalankan tes secara otomatis",
  "settings.identity.behavior.knob.languageStyle": "Preferensi gaya bahasa",
  "settings.identity.behavior.knob.optionsCount": "Jumlah opsi",
  "settings.identity.behavior.knob.planFirst": "Rencanakan lebih dulu",
  "settings.identity.behavior.knob.preferredToolOrder": "Urutan alat",
  "settings.identity.behavior.knob.proactiveness": "Tingkat inisiatif",
  "settings.identity.behavior.knob.verbosity": "Tingkat detail",
  "settings.identity.behavior.title": "Perilaku yang diklaim persona",
  "settings.identity.description":
    "Ini adalah berkas identitas (~/.quin/identity/*.md): nama asisten, cara ia menyapa Anda, persona, dan hubungan kerja Anda. Sunting dengan editor apa pun — perubahan langsung berlaku; nilai yang ditetapkan eksplisit di pengaturan lebih diutamakan.",
  "settings.identity.directory": "Direktori identitas",
  "settings.identity.directoryHint":
    "Ketiga berkas ada di sini dan bisa disunting langsung.",
  "settings.identity.dirtyHint": "Perubahan belum disimpan",
  "settings.identity.effective": "Sedang berlaku",
  "settings.identity.effectiveHint":
    "Nama dan bentuk sapaan ditentukan per kolom sebagai pengaturan > berkas identitas > bawaan, jadi nilai di berkas belum tentu yang berlaku.",
  "settings.identity.effectiveValue":
    "{name} (sumber: {source}) · sapaan: {address}",
  "settings.identity.export": "Ekspor",
  "settings.identity.exportDone": "{count} berkas diekspor ke {directory}",
  "settings.identity.externalChanged":
    "Berkas identitas berubah di disk. Suntingan yang belum disimpan tetap dipertahankan — muat ulang saat siap.",
  "settings.identity.import": "Impor",
  "settings.identity.importConfirm":
    "Mengimpor dari {directory} akan mengganti berkas saat ini (berkas yang tidak ada di sana dilewati). Lanjutkan?",
  "settings.identity.importDone": "Berkas identitas diimpor",
  "settings.identity.loading": "Memuat berkas identitas…",
  "settings.identity.localOnly":
    "Host ini tidak menyediakan pengaturan identitas",
  "settings.identity.openDirectory": "Buka folder",
  "settings.identity.outputStyle": "Persona plugin",
  "settings.identity.outputStyle.dangling":
    "Plugin penyedia persona yang dipilih sudah tidak ada (dicopot atau diganti nama), jadi berkas identitas yang berlaku.",
  "settings.identity.outputStyle.followSoul":
    "Ikuti berkas identitas (SOUL.md)",
  "settings.identity.outputStyleHint":
    "Memilih persona dari plugin mengalahkan SOUL.md di berkas identitas (gaya eksplisit per sesi tetap menang). {count} tersedia.",
  "settings.identity.relationship": "Hubungan kerja",
  "settings.identity.relationship.client": "Klien",
  "settings.identity.relationship.colleague": "Rekan kerja",
  "settings.identity.relationship.lead": "Jalur pelaporan",
  "settings.identity.relationship.mentor": "Mentor",
  "settings.identity.relationship.partner": "Mitra",
  "settings.identity.relationshipHint":
    "Ditulis ke USER.md sebagai relationship; memberi nada dan gaya sapaan bawaan.",
  "settings.identity.relationshipNone": "Tidak ditentukan",
  "settings.identity.reload": "Muat ulang",
  "settings.identity.save": "Simpan ke berkas identitas",
  "settings.identity.saved": "Tersimpan",
  "settings.identity.saving": "Menyimpan…",
  "settings.identity.scan.hint":
    "Ini hanya peringatan dan tidak pernah menghalangi penyimpanan: persona dapat membentuk perilaku, tetapi kebijakan keamanan membaca kolom terstruktur dan tidak pernah prosanya.",
  "settings.identity.scan.item": "{source} baris {line} · {label}: {excerpt}",
  "settings.identity.scan.title": "Teks persona yang perlu diperiksa",
  "settings.identity.settingsOverride": "Ada nilai eksplisit di pengaturan",
  "settings.identity.settingsOverrideHint":
    "Nama atau bentuk sapaan yang diisi di bagian atas mengalahkan kolom yang sama di berkas identitas. Kosongkan bagian itu agar hanya berkas yang dipakai.",
  "settings.identity.soulName": "Nama persona",
  "settings.identity.soulNameHint":
    "Ditulis ke SOUL.md sebagai name; sekaligus nama gaya keluaran.",
  "settings.identity.soulNamePlaceholder": "mis. Fokus mendalam",
  "settings.identity.soulPrompt": "Teks persona",
  "settings.identity.soulPromptHint":
    "Ditulis ke isi SOUL.md dan disuntikkan sebagai gaya keluaran: nada, gaya, dan cara kerja.",
  "settings.identity.soulPromptPlaceholder":
    "mis. Lewati basa-basi dan mulai dari kesimpulan; tanyakan daripada menebak.",
  "settings.identity.source.default": "bawaan",
  "settings.identity.source.file": "berkas identitas",
  "settings.identity.source.setting": "pengaturan",
  "settings.identity.source.unset": "belum diatur",
  "settings.identity.title": "Nama & identitas",
  "settings.identity.userAddress": "Cara ia menyapa Anda",
  "settings.identity.userAddressHint":
    "Ditulis ke USER.md sebagai address. Kosong berarti tidak ada bentuk sapaan yang dipakai — tidak ada yang dibuat-buat.",
  "settings.identity.userAddressPlaceholder": "mis. bos",
  "settings.imageSafety.classifierUrl": "URL layanan peninjauan",
  "settings.imageSafety.classifierUrlHint":
    "Lakukan POST ke URL ini dengan { imageBase64, mimeType } dan jawab { blocked, reason?, score? }. Layanan lokal apa pun dapat menyesuaikan bentuk ini dalam sekitar dua puluh baris.",
  "settings.imageSafety.classifierUrlMissing":
    "Diaktifkan tanpa URL: pembuatan akan langsung ditolak (tidak ada yang dihasilkan tanpa pemeriksaan).",
  "settings.imageSafety.description":
    "Pembuatan gambar lokal tidak melalui moderasi upstream, jadi ini adalah pengaman lokal di mesin. Penilaian didelegasikan ke layanan peninjauan lokal yang Anda tunjuk — Quin Work hanya memutuskan kapan memanggilnya dan menolak membuat jika tidak bisa. Tidak ada pemeriksaan bergaya daftar kata kunci.",
  "settings.imageSafety.enabled": "Aktifkan filter konten",
  "settings.imageSafety.enabledHint":
    "Setiap gambar yang dihasilkan dikirim ke layanan peninjauan sebelum disimpan; jika ada yang diblokir, tidak ada yang disimpan dari proses ini.",
  "settings.imageSafety.save": "Simpan",
  "settings.imageSafety.saved": "Tersimpan",
  "settings.imageSafety.threshold": "Ambang blokir",
  "settings.imageSafety.thresholdHint":
    "0–1, default 0,5. Hanya dipakai saat layanan mengembalikan skor (flag blocked eksplisit lebih diutamakan). Biarkan kosong untuk default.",
  "settings.imageSafety.title": "Filter konten yang dihasilkan",
  "settings.integratedTerminalShell": "Shell terminal terintegrasi",
  "settings.integratedTerminalShell.auto": "Otomatis",
  "settings.integratedTerminalShellDescription":
    "Shell ini digunakan untuk sesi baru dan sesi yang dipulihkan setelah aplikasi dimulai ulang. Sesi aktif tetap menggunakan shell saat ini. Di Windows, Bash menggunakan shell ini. Opsi Otomatis mencoba Git Bash, lalu cmd.exe.",
  "settings.interfaceMode": "Mode antarmuka",
  "settings.interfaceMode.coding": "Mode pemrograman",
  "settings.interfaceMode.description":
    "Mode kantor berfokus pada ringkasan dan hasil. Mode pemrograman menampilkan perintah, keluaran, dan perubahan kode.",
  "settings.interfaceMode.office": "Mode kantor",
  "settings.keepAwakeWhileRunning": "Jaga komputer tetap aktif",
  "settings.keepAwakeWhileRunningDescription":
    "Cegah sistem masuk ke mode tidur saat tidak digunakan. Anda tetap dapat mengaktifkan mode tidur secara manual atau dengan menutup layar laptop. Hanya tersedia di desktop.",
  "settings.legacyImport.conflict.merge":
    "Gabungkan: isi yang belum ada, pertahankan data yang ada",
  "settings.legacyImport.conflict.overwrite":
    "Timpa: ganti data yang ada dengan data sumber",
  "settings.legacyImport.conflict.skip": "Lewati dan laporkan (bawaan)",
  "settings.legacyImport.conflictLabel": "Saat data yang sama sudah ada",
  "settings.legacyImport.credentialsHint":
    "Dilewati secara bawaan. Kredensial lama mungkin sudah tidak berlaku, jadi kemungkinan Anda perlu masuk lagi.",
  "settings.legacyImport.credentialsLabel": "Impor kredensial juga",
  "settings.legacyImport.description":
    "Menyalin sesi, indeks tugas, skills, alur kerja, dan memori dari direktori data versi sebelumnya ke direktori saat ini. Direktori sumber hanya dibaca, tidak pernah diubah.",
  "settings.legacyImport.errorTitle": "Impor gagal",
  "settings.legacyImport.inspect": "Periksa",
  "settings.legacyImport.preview": "Pratinjau",
  "settings.legacyImport.reportCounts":
    "diimpor {copied}, dilewati {skipped}, gagal {failed}",
  "settings.legacyImport.reportSnapshot": "Snapshot pengembalian: {snapshot}",
  "settings.legacyImport.reportTitle": "Impor selesai",
  "settings.legacyImport.reportTitleDryRun":
    "Hasil pratinjau (tidak ada yang ditulis)",
  "settings.legacyImport.rollback": "Kembalikan ke sebelum impor",
  "settings.legacyImport.rollbackConfirmDescription":
    "Ini mengganti {target} dengan snapshot yang diambil sebelum impor. Semua yang ditulis sejak itu hilang, dan tindakan ini tidak dapat dibatalkan.",
  "settings.legacyImport.rollbackConfirmTitle":
    "Timpa data saat ini dengan snapshot?",
  "settings.legacyImport.rollbackDone": "Dikembalikan dari snapshot: {target}",
  "settings.legacyImport.sourceLabel": "Direktori data sumber",
  "settings.legacyImport.sourcePlaceholder":
    "Jalur absolut ke direktori data lama",
  "settings.legacyImport.start": "Mulai impor",
  "settings.legacyImport.targetHint": "Akan diimpor ke: {target}",
  "settings.legacyImport.title": "Impor data dari versi sebelumnya",
  "settings.legacyImport.unsupportedTitle": "Direktori sumber tidak tersedia",
  "settings.lightTheme": "Tema kode terang",
  "settings.lightThemeDescription":
    "Tema penyorotan kode untuk antarmuka terang.",
  "settings.locale": "Bahasa",
  "settings.locale.en-US": "Bahasa Inggris",
  "settings.locale.system": "Default sistem",
  "settings.locale.zh-CN": "Bahasa Mandarin (Aksara Sederhana)",
  "settings.localeDescription": "Pilih bahasa tampilan antarmuka aplikasi.",
  "settings.mcp.create.open": "Tambahkan server MCP",
  "settings.mcp.deleteConfirmAction": "Hapus server",
  "settings.mcp.deleteConfirmDescription":
    "Tindakan ini tidak dapat dibatalkan. Konfigurasi server akan dihapus dari file.",
  "settings.mcp.deleteConfirmTitle": 'Hapus server MCP "{name}"?',
  "settings.mcp.description":
    "Kelola konfigurasi server MCP yang digunakan Quin Agent.",
  "settings.mcp.emptyDescription":
    "Tambahkan server MCP untuk memperluas kemampuan agen.",
  "settings.mcp.emptyTitle": "Belum ada server MCP",
  "settings.mcp.failure.adviceTitle": "Langkah yang disarankan",
  "settings.mcp.failure.coding_plan_required":
    "Akun ini belum memiliki Coding Plan. Beli atau konfigurasikan Coding Plan untuk menggunakan server MCP ini.",
  "settings.mcp.failure.config_invalid":
    "Konfigurasi MCP tidak valid. Periksa pengaturan server.",
  "settings.mcp.failure.connection_failed":
    "Gagal terhubung ke server MCP. Coba lagi nanti.",
  "settings.mcp.failure.connection_timeout":
    "Waktu untuk terhubung ke server MCP habis. Coba lagi nanti.",
  "settings.mcp.failure.errorDetails": "Detail kesalahan",
  "settings.mcp.failure.network_unreachable":
    "Tidak dapat terhubung ke server MCP. Periksa jaringan, proksi, dan URL server.",
  "settings.mcp.failure.not_authenticated":
    "Anda belum masuk. Masuk ke Quin untuk menggunakan server MCP ini.",
  "settings.mcp.failure.oauth_authorization_failed":
    "Otorisasi MCP belum selesai atau waktunya habis. Lakukan otorisasi ulang.",
  "settings.mcp.failure.official_origin_untrusted":
    "URL server MCP tidak lolos pemeriksaan keamanan. Koneksi diblokir.",
  "settings.mcp.failure.process_start_failed": "Proses MCP gagal dimulai.",
  "settings.mcp.failure.protocol_error":
    "Permintaan protokol MCP gagal. Klien dan server mungkin tidak kompatibel.",
  "settings.mcp.failure.protocol_negotiation_failed":
    "Negosiasi protokol MCP gagal. Versi server mungkin tidak kompatibel. Coba edit server ini dan ubah pengaturan Versi protokol menjadi Kompatibilitas versi lama.",
  "settings.mcp.failure.rate_limited":
    "Terlalu banyak permintaan MCP. Coba lagi nanti.",
  "settings.mcp.failure.runtime_unavailable":
    "Lingkungan eksekusi MCP tidak tersedia. Periksa plugin dan dependensi lokal.",
  "settings.mcp.failure.server_internal_error":
    "Terjadi kesalahan internal pada layanan MCP. Coba lagi nanti.",
  "settings.mcp.failure.server_not_found":
    "Server MCP tidak ditemukan. Periksa konfigurasi plugin atau server.",
  "settings.mcp.failure.server_unavailable":
    "Layanan MCP untuk sementara tidak tersedia. Coba lagi nanti.",
  "settings.mcp.failure.status_unavailable":
    "Tidak dapat mengambil status MCP. Segarkan status atau mulai ulang Agent.",
  "settings.mcp.failure.technicalDetails": "Detail",
  "settings.mcp.failure.tool_list_failed":
    "Berhasil terhubung ke server MCP, tetapi gagal mengambil daftar alatnya.",
  "settings.mcp.failure.unexpected_disconnect":
    "Koneksi MCP terputus secara tak terduga.",
  "settings.mcp.failureAdvice.config_invalid":
    "Periksa perintah MCP, argumen, alamat server, dan variabel lingkungan. Perbaiki konfigurasi, lalu segarkan status.",
  "settings.mcp.failureAdvice.connection_failed":
    "Berdasarkan kesalahan di bawah, pastikan server berjalan serta konfigurasi dan jaringan sudah benar. Atasi masalahnya, lalu segarkan status.",
  "settings.mcp.failureAdvice.connection_timeout":
    "Pastikan server berjalan, periksa jaringan dan proksi, lalu tinjau log server. Jika server lambat saat dimulai, periksa pengaturan batas waktu koneksi.",
  "settings.mcp.failureAdvice.network_unreachable":
    "Pastikan perangkat yang menjalankan MCP dapat menjangkau alamat server. Periksa pengaturan proksi, VPN, firewall, dan port.",
  "settings.mcp.failureAdvice.oauth_authorization_failed":
    "Buka kembali tautan otorisasi server MCP ini. Selesaikan otorisasi di browser, lalu kembali ke Quin dan segarkan status.",
  "settings.mcp.failureAdvice.process_start_failed":
    "Pada perangkat yang menjalankan server MCP ini, periksa perintah untuk memulai server, direktori kerja, jalur skrip, dan izin eksekusi. Instal dependensi Python dari file persyaratan plugin (misalnya requirements.txt) menggunakan interpreter atau lingkungan virtual yang digunakan oleh perintah tersebut. Untuk server MCP berbasis Node, periksa Node.js dan dependensi paket. Segarkan status setelah memperbaiki lingkungan.",
  "settings.mcp.failureAdvice.protocol_error":
    "Periksa versi MCP pada klien dan server, lalu tinjau kesalahan protokol di log server. Perbarui plugin atau server jika perlu.",
  "settings.mcp.failureAdvice.protocol_negotiation_failed":
    "Periksa versi MCP yang didukung server. Untuk server versi lama, coba mode Kompatibilitas versi lama pada konfigurasinya. Pastikan log biasa tidak ditulis ke keluaran protokol.",
  "settings.mcp.failureAdvice.rate_limited":
    "Hentikan sementara percobaan berulang. Setelah pembatasan berakhir, segarkan status dan periksa batas permintaan akun.",
  "settings.mcp.failureAdvice.runtime_unavailable":
    "Pada perangkat yang menjalankan server MCP ini, instal atau konfigurasikan lingkungan eksekusi yang diperlukan. Pastikan Quin dapat menemukan perintah untuk memulai server.",
  "settings.mcp.failureAdvice.server_internal_error":
    "Coba lagi nanti. Jika masalah berlanjut, sampaikan kesalahan di bawah kepada penyedia layanan. Sertakan ID permintaan jika ada.",
  "settings.mcp.failureAdvice.server_not_found":
    "Periksa alamat server, jalur, dan versi plugin. Jika alamat berasal dari plugin, periksa pembaruan atau hubungi penyedia plugin.",
  "settings.mcp.failureAdvice.server_unavailable":
    "Segarkan status nanti. Jika masalah berlanjut, sampaikan kesalahan di bawah kepada penyedia layanan. Sertakan ID permintaan jika ada.",
  "settings.mcp.failureAdvice.status_unavailable":
    "Segarkan status. Jika status tetap tidak tersedia, mulai ulang Agent dan periksa log pada perangkat terkait.",
  "settings.mcp.failureAdvice.tool_list_failed":
    "Tinjau log server dan pastikan tools/list mengembalikan daftar alat MCP yang valid, lalu segarkan status.",
  "settings.mcp.failureAdvice.unexpected_disconnect":
    "Tinjau kesalahan di bawah dan log server. Periksa apakah proses berhenti, ada dependensi yang hilang, atau koneksi terputus, lalu segarkan status.",
  "settings.mcp.form.add": "Tambahkan",
  "settings.mcp.form.args": "Argumen (dipisahkan dengan spasi)",
  "settings.mcp.form.backToList": "Kembali",
  "settings.mcp.form.command": "Perintah",
  "settings.mcp.form.createDescription":
    "Isi konfigurasi MCP baru, lalu simpan untuk kembali ke daftar.",
  "settings.mcp.form.createTitle": "Server MCP baru",
  "settings.mcp.form.editDescription":
    "Ubah konfigurasi MCP saat ini, lalu simpan untuk kembali ke daftar.",
  "settings.mcp.form.editTitle": "Edit server MCP",
  "settings.mcp.form.envOptional": "Variabel lingkungan (opsional)",
  "settings.mcp.form.fullConfig": "Konfigurasi lengkap",
  "settings.mcp.form.headersOptional": "Header (opsional)",
  "settings.mcp.form.jsonParseError": "Gagal mengurai JSON",
  "settings.mcp.form.mode.form": "Formulir",
  "settings.mcp.form.name": "Nama",
  "settings.mcp.form.pasteHintMiddle": "atau",
  "settings.mcp.form.pasteHintPrefix": "Anda dapat menempelkan",
  "settings.mcp.form.pasteHintSuffix": ".",
  "settings.mcp.form.protocolVersion": "Versi protokol",
  "settings.mcp.form.protocolVersion.auto": "Otomatis (disarankan)",
  "settings.mcp.form.protocolVersion.legacy": "Kompatibilitas versi lama",
  "settings.mcp.form.protocolVersion.modern": "v2",
  "settings.mcp.form.timeoutMs": "Batas waktu (ms)",
  "settings.mcp.form.type": "Jenis",
  "settings.mcp.form.type.sse": "SSE (Server-Sent Events)",
  "settings.mcp.form.type.stdio": "stdio (perintah lokal)",
  "settings.mcp.group.local": "Server MCP yang sudah dikonfigurasi",
  "settings.mcp.group.plugin": "Server MCP dari plugin",
  "settings.mcp.host.active": "Bawaan Host",
  "settings.mcp.host.activeDescription":
    "Quin Work menyediakan server MCP ini untuk plugin {pluginName}. Identitas runtime-nya dikelola oleh Host.",
  "settings.mcp.import.action": "Impor",
  "settings.mcp.import.open": "Impor server MCP dari agen eksternal",
  "settings.mcp.oauth.openAuthorization": "Buka otorisasi",
  "settings.mcp.plugin.active": "Bawaan",
  "settings.mcp.plugin.activeDescription":
    "Server MCP ini disediakan dan dikelola oleh plugin yang aktif.",
  "settings.mcp.plugin.authorizationRequired": "Perlu otorisasi",
  "settings.mcp.plugin.authorizationRequiredDescription":
    "Buka otorisasi untuk menyelesaikan penyambungan server MCP dari plugin ini.",
  "settings.mcp.plugin.connected": "Terhubung",
  "settings.mcp.plugin.connectedDescription":
    "Server MCP dari plugin ini sudah terhubung dan tersedia.",
  "settings.mcp.plugin.connecting": "Sedang menghubungkan",
  "settings.mcp.plugin.connectingDescription":
    "Server MCP dari plugin ini sedang terhubung ke lingkungan eksekusinya.",
  "settings.mcp.plugin.disabled": "Plugin dinonaktifkan",
  "settings.mcp.plugin.disabledDescription":
    "Server MCP ini merupakan bagian dari plugin. Aktifkan plugin untuk memuat server.",
  "settings.mcp.plugin.disconnected": "Tidak terhubung",
  "settings.mcp.plugin.disconnectedDescription":
    "Server MCP dari plugin ini sudah dimuat, tetapi saat ini tidak terhubung.",
  "settings.mcp.plugin.unavailable": "Belum dimuat",
  "settings.mcp.plugin.unavailableDescription":
    "Plugin ini mendeklarasikan server MCP, tetapi server tersebut belum dimuat. Periksa diagnostik plugin.",
  "settings.mcp.refreshFailed": "Gagal menyegarkan status MCP: {error}",
  "settings.mcp.remoteContext": "Workspace jarak jauh saat ini: {target}",
  "settings.mcp.remoteSync.empty":
    "Tidak ada server MCP pengguna lokal yang ditemukan.",
  "settings.mcp.remoteSync.existing": "Sudah ada di jarak jauh",
  "settings.mcp.remoteSync.failed": "Gagal",
  "settings.mcp.remoteSync.filteredEmpty":
    "Semua server MCP pengguna lokal sudah ada di host jarak jauh.",
  "settings.mcp.remoteSync.loading": "Memuat server MCP lokal...",
  "settings.mcp.remoteSync.noSelection":
    "Pilih setidaknya satu server MCP yang belum ada.",
  "settings.mcp.remoteSync.open": "Sinkronkan MCP",
  "settings.mcp.remoteSync.resultEmpty":
    "Tidak ada hasil sinkronisasi MCP yang dikembalikan.",
  "settings.mcp.remoteSync.selectAll": "Pilih semua",
  "settings.mcp.remoteSync.selectionCount": "{selected}/{total} dipilih",
  "settings.mcp.remoteSync.showExisting":
    "Tampilkan server MCP jarak jauh yang sudah ada",
  "settings.mcp.remoteSync.skipped": "Dilewati",
  "settings.mcp.remoteSync.start": "Sinkronkan yang dipilih",
  "settings.mcp.remoteSync.synced": "Tersinkron",
  "settings.mcp.remoteSync.syncing": "Menyinkronkan server MCP...",
  "settings.mcp.remoteSync.target": "Target: {target}",
  "settings.mcp.remoteSync.title": "Sinkronkan server MCP ke target jarak jauh",
  "settings.mcp.remoteSync.warningDescription":
    "Sinkronisasi menyalin konfigurasi server MCP pengguna lokal ke host jarak jauh. URL MCP HTTP disalin, dan jalur MCP sistem berkas ditulis ulang untuk ruang kerja jarak jauh yang dipilih, tetapi tidak semua data dependen dan kemampuan lingkungan sistem dapat dijamin. Jika server MCP tidak tersedia karena lingkungan jarak jauh, izin, atau dependensi yang hilang, pasang atau tambahkan dependensinya di server jarak jauh.",
  "settings.mcp.remoteSync.warningTitle":
    "Ketersediaan data dan lingkungan MCP",
  "settings.mcp.searchPlaceholder": "Cari server MCP…",
  "settings.mcp.status.connectedReason": "Terhubung dan tersedia.",
  "settings.mcp.status.connectingReason":
    "Sedang menyambung ke lingkungan eksekusi MCP.",
  "settings.mcp.status.disconnectedReason": "Server MCP tidak terhubung.",
  "settings.mcp.status.errorReason": "Server MCP gagal terhubung.",
  "settings.mcp.status.toolCount": "{count} alat",
  "settings.mcp.status.unknownReason": "Status server MCP tidak tersedia.",
  "settings.mcp.statusOnlyUnsupported":
    "Quin Agent ini tidak dapat menyegarkan status OAuth. Perbarui atau mulai ulang Quin, lalu buka kembali pengaturan MCP untuk menjalankan penyegaran penuh.",
  "settings.mcp.trust.action": "Percayai",
  "settings.mcp.trust.deny": "Tolak",
  "settings.mcp.trust.failed":
    "Deklarasi telah berubah atau fitur kepercayaan tidak tersedia. Segarkan lalu coba lagi.",
  "settings.mcp.trust.pending":
    "Deklarasi saat ini menunggu konfirmasi kepercayaan",
  "settings.mcp.trust.pendingRemote":
    "Deklarasi saat ini menunggu kepercayaan. Setujui di aplikasi desktop untuk menyambungkan.",
  "settings.mcp.trust.revoke": "Cabut kepercayaan",
  "settings.mcp.trust.trusted": "Deklarasi saat ini dipercaya",
  "settings.mcpServers.import.clearAll": "Batalkan semua pilihan",
  "settings.mcpServers.import.collapseSource": "Sembunyikan server MCP",
  "settings.mcpServers.import.deselectSource":
    "Batalkan pilihan semua server MCP dari sumber ini",
  "settings.mcpServers.import.empty":
    "Tidak ditemukan server MCP yang dapat diimpor. Periksa file konfigurasi MCP agen eksternal, lalu pindai lagi.",
  "settings.mcpServers.import.expandSource": "Tampilkan server MCP",
  "settings.mcpServers.import.failed": "Gagal",
  "settings.mcpServers.import.finish": "Selesai",
  "settings.mcpServers.import.imported": "Diimpor",
  "settings.mcpServers.import.importing": "Mengimpor server MCP ke Quin",
  "settings.mcpServers.import.itemCount": "{count} server MCP",
  "settings.mcpServers.import.open": "Impor server MCP dari agen eksternal",
  "settings.mcpServers.import.resultEmpty":
    "Tidak ada hasil impor server MCP yang dikembalikan.",
  "settings.mcpServers.import.resultList": "Hasil impor server MCP",
  "settings.mcpServers.import.scanning":
    "Memindai server MCP yang dapat diimpor...",
  "settings.mcpServers.import.scope.global": "Global",
  "settings.mcpServers.import.scope.project": "Proyek",
  "settings.mcpServers.import.scopeEmpty":
    "Tidak ditemukan server MCP dalam cakupan ini.",
  "settings.mcpServers.import.scopeLabel": "Cakupan",
  "settings.mcpServers.import.selectAll": "Pilih semua",
  "settings.mcpServers.import.selectSource":
    "Pilih semua server MCP dari sumber ini",
  "settings.mcpServers.import.selectionCount": "{selected}/{total} dipilih",
  "settings.mcpServers.import.skipReason.sameNameExists": "Server sudah ada",
  "settings.mcpServers.import.skipped": "Dilewati",
  "settings.mcpServers.import.start": "Impor server MCP yang dipilih",
  "settings.mcpServers.import.summary":
    "Ditemukan {count} server MCP yang dapat diimpor",
  "settings.mcpServers.import.target.global": "Impor ke cakupan global",
  "settings.mcpServers.import.target.project": "Impor ke proyek",
  "settings.mcpServers.import.targetLabel": "Tujuan impor",
  "settings.mcpServers.import.title": "Impor server MCP dari agen eksternal",
  "settings.mcpTitle": "Server MCP",
  "settings.memory": "Memori",
  "settings.memory.badge.ignored": "Diabaikan",
  "settings.memory.badge.pinned": "Disematkan",
  "settings.memory.clear": "Hapus memori",
  "settings.memory.clearConfirm":
    "Hapus semua {count} memori di ruang kerja ini? Salinan yang diekspor tidak terpengaruh, tetapi penghapusan tidak dapat dibatalkan.",
  "settings.memory.editor.back": "Kembali ke memori",
  "settings.memory.editor.confidence": "Keyakinan",
  "settings.memory.editor.confidence.high": "Tinggi",
  "settings.memory.editor.confidence.low": "Rendah",
  "settings.memory.editor.confidence.medium": "Sedang",
  "settings.memory.editor.confidence.unrated": "Belum dinilai",
  "settings.memory.editor.confidenceDescription":
    "Seberapa yakin Anda bahwa memori ini tetap berguna. “Belum dinilai” tidak sama dengan “rendah”, jadi entri yang belum dinilai tidak pernah dipensiunkan karena keyakinan rendah.",
  "settings.memory.editor.conflict":
    "Berkas berubah di disk (ekstraksi memori mungkin telah menulisnya). Muat ulang sebelum menyimpan.",
  "settings.memory.editor.content": "Isi memori",
  "settings.memory.editor.copySessionId": "Salin ID sesi",
  "settings.memory.editor.deleteConfirm":
    "Hapus memori ini? Tindakan ini tidak dapat dibatalkan.",
  "settings.memory.editor.expiresAt": "Kedaluwarsa pada",
  "settings.memory.editor.expiresAtDescription":
    "Berhenti disisipkan pada akhir hari itu. Biarkan kosong agar tidak kedaluwarsa.",
  "settings.memory.editor.ignore": "Abaikan",
  "settings.memory.editor.ignoreDescription":
    "Jauhkan memori ini dari pengambilan. Berkas tetap di disk dan Anda dapat membatalkannya kapan saja.",
  "settings.memory.editor.indexReadOnly":
    "Quin Work memelihara MEMORY.md secara otomatis, jadi berkas ini tidak dapat diedit atau dihapus di sini.",
  "settings.memory.editor.invalidated": "Tandai tidak valid",
  "settings.memory.editor.invalidatedDescription":
    "Fakta baru telah membatalkan memori ini: berkas tetap di disk tetapi tidak lagi disisipkan.",
  "settings.memory.editor.jumpOtherWorkspace":
    "Tidak dapat memastikan memori ini milik ruang kerja saat ini, jadi tidak dibuka di sini (salin ID sesi untuk menemukannya).",
  "settings.memory.editor.jumpSession": "Kembali ke sesi",
  "settings.memory.editor.originSession": "Dari sesi",
  "settings.memory.editor.pin": "Sematkan",
  "settings.memory.editor.pinDescription":
    "Sertakan memori ini di setiap permintaan, tanpa bersaing untuk skor pengambilan.",
  "settings.memory.editor.reload": "Muat ulang",
  "settings.memory.editor.revert": "Kembalikan perubahan",
  "settings.memory.editor.saving": "Menyimpan…",
  "settings.memory.editor.sessionCopied": "Tersalin",
  "settings.memory.editor.stale": "Diperbarui di disk",
  "settings.memory.mergeConfirm":
    "Gabungkan 「{source}」 ke 「{target}」? Isi {source} ditambahkan ke {target} dengan penanda sumber, lalu {source} dihapus.",
  "settings.memory.mergeInto": "Gabungkan ke…",
  "settings.memory.sweep.apply": "Bersihkan entri ini",
  "settings.memory.sweep.dismiss": "Nanti saja",
  "settings.memory.sweep.reason.expired": "Kedaluwarsa ({date})",
  "settings.memory.sweep.reason.invalidated":
    "Digantikan fakta yang lebih baru",
  "settings.memory.sweep.title": "{count} memori disarankan dibersihkan",
  "settings.memory.sweepInterval": "Interval penyisiran (jam)",
  "settings.memory.sweepIntervalDescription":
    "Seberapa sering memori diperiksa untuk kedaluwarsa, pembatalan, dan duplikat. Hanya melaporkan — tidak ada yang dihapus otomatis. Gunakan 0 untuk mematikan penyisiran terjadwal.",
  "settings.memory.viewer.collapse": "Ciutkan item memori",
  "settings.memory.viewer.description":
    "Telusuri memori yang tersimpan di perangkat ini berdasarkan workspace.",
  "settings.memory.viewer.disabled":
    "Aktifkan Memori workspace untuk melihat memori yang tersimpan.",
  "settings.memory.viewer.empty": "Belum ada memori workspace yang tersimpan",
  "settings.memory.viewer.expand": "Perluas item memori",
  "settings.memory.viewer.fileChanged":
    "File memori ini diperbarui saat sedang dibaca. Buka kembali file atau segarkan daftar file.",
  "settings.memory.viewer.fileDeleted":
    "File memori ini telah dihapus. Segarkan daftar file untuk memperbaruinya.",
  "settings.memory.viewer.fileLoading": "Memuat file…",
  "settings.memory.viewer.fileTooLarge":
    "Ukuran file memori ini melebihi batas pratinjau 5 MiB.",
  "settings.memory.viewer.files": "File",
  "settings.memory.viewer.filesEmpty":
    "Ruang kerja ini belum memiliki entri memori.",
  "settings.memory.viewer.indexMissing": "MEMORY.md (belum dibuat)",
  "settings.memory.viewer.itemCount.one": "{count} item",
  "settings.memory.viewer.itemCount.other": "{count} item",
  "settings.memory.viewer.loading": "Memuat memori…",
  "settings.memory.viewer.localOnly":
    "Detail memori hanya tersedia di aplikasi desktop lokal. Buka pengaturan Memori di aplikasi tersebut untuk melihatnya.",
  "settings.memory.viewer.match.content": "Cocok: isi",
  "settings.memory.viewer.match.description": "Cocok: deskripsi",
  "settings.memory.viewer.match.name": "Cocok: nama",
  "settings.memory.viewer.memoryCount.one": "{count} memori",
  "settings.memory.viewer.memoryCount.other": "{count} memori",
  "settings.memory.viewer.noSelection":
    "Pilih file memori untuk melihat pratinjaunya.",
  "settings.memory.viewer.projectsDescription":
    "Pilih proyek untuk melihat semua memori yang tersimpan untuk proyek tersebut.",
  "settings.memory.viewer.refresh": "Segarkan",
  "settings.memory.viewer.searchEmpty": "Tidak ada file memori yang ditemukan.",
  "settings.memory.viewer.searchPlaceholder": "Cari file memori…",
  "settings.memory.viewer.searchReading": "Membaca isi entri untuk mencari…",
  "settings.memory.viewer.searchSkipped":
    "{count} entri tidak dicari (isinya tidak dapat dibaca).",
  "settings.memory.viewer.title": "Memori workspace yang tersimpan",
  "settings.memory.viewer.tree": "File memori",
  "settings.memory.viewer.updated.date": "{date} pukul {time}",
  "settings.memory.viewer.updated.dateMonthDay": "{day}/{month}",
  "settings.memory.viewer.updated.dateYearMonthDay": "{day}/{month}/{year}",
  "settings.memory.viewer.updated.justNow": "Baru saja",
  "settings.memory.viewer.updated.minutesAgo": "{count} menit lalu",
  "settings.memory.viewer.updated.today": "Hari ini pukul {time}",
  "settings.memory.viewer.updated.weekday": "{weekday} pukul {time}",
  "settings.memory.viewer.updated.weekdayZh": "{weekday}",
  "settings.memory.viewer.updated.yesterday": "Kemarin pukul {time}",
  "settings.memory.viewer.workspaceSearchEmpty":
    "Tidak ada workspace yang ditemukan.",
  "settings.memory.viewer.workspaceSearchPlaceholder": "Cari workspace…",
  "settings.memory.viewer.workspaces": "Workspace",
  "settings.memory.workspaceMemory": "Memori workspace",
  "settings.memoryDescription":
    "Simpan dan gunakan kembali konteks jangka panjang di workspace. Pengaturan ini berlaku untuk sesi baru dan dapat meningkatkan jumlah permintaan ke model serta biaya token.",
  "settings.messageStreamShowReasoning": "Tampilkan penalaran",
  "settings.messageStreamShowReasoningDescription":
    "Tampilkan seluruh proses penalaran dalam alur pesan. Jika dinonaktifkan, bagian penalaran pertama pada setiap giliran tetap terlihat.",
  "settings.messageStreamShowTodos": "Tampilkan daftar todo",
  "settings.messageStreamShowTodosDescription":
    "Tampilkan kartu alat Todo dalam alur pesan.",
  "settings.migration.badge.localOnly": "Catatan Claude lokal",
  "settings.migration.badge.manualOnly": "Hanya manual",
  "settings.migration.candidatesCount": "{count} kandidat",
  "settings.migration.candidatesDescription":
    "Pilih satu atau beberapa sesi untuk diimpor. Setiap sesi yang diimpor akan ditambahkan kembali ke daftar tugas di workspace masing-masing.",
  "settings.migration.candidatesTitle": "Kandidat impor",
  "settings.migration.clearSelection": "Batalkan pilihan",
  "settings.migration.currentWorkspace": "Workspace saat ini",
  "settings.migration.currentWorkspaceDescription":
    "Filter ini opsional. Jika Anda tidak memilih workspace saat ini, pemindaian mencakup semua catatan Claude.",
  "settings.migration.emptyDescription":
    "Sesuaikan filter, lalu klik “Pindai sesi” untuk memuat hasil yang cocok.",
  "settings.migration.emptyTitle": "Belum ada kandidat sesi",
  "settings.migration.failedTitle": "Kegagalan",
  "settings.migration.filtersDescription":
    "Filter berdasarkan workspace, aktivitas terbaru, dan jumlah hasil, lalu pindai secara manual untuk menemukan sesi yang dapat diimpor.",
  "settings.migration.filtersTitle": "Filter",
  "settings.migration.importFailedDescription": "Migrasi gagal: {error}",
  "settings.migration.importFailedTitle": "Impor gagal",
  "settings.migration.importSelected": "Impor sesi terpilih",
  "settings.migration.limitHint":
    "Pemindaian ini akan menampilkan hingga {max} sesi.",
  "settings.migration.limitLabel": "Jumlah hasil maksimum",
  "settings.migration.noticeDescription":
    "Migrasi menyalin file jsonl asli dan membuat snapshot tugas dengan data minimal. Tanpa filter workspace, pemindaian mencakup semua catatan Claude dan setiap sesi diimpor kembali ke workspace asalnya.",
  "settings.migration.noticeTitle": "Cara kerja migrasi",
  "settings.migration.range.30d": "30 hari terakhir",
  "settings.migration.range.7d": "7 hari terakhir",
  "settings.migration.range.90d": "90 hari terakhir",
  "settings.migration.range.all": "Sepanjang waktu",
  "settings.migration.rangeLabel": "Aktivitas terbaru",
  "settings.migration.reason.session_not_found_or_workspace_mismatch":
    "Sesi sumber tidak ditemukan atau tidak lagi cocok dengan filter workspace saat ini.",
  "settings.migration.resultSummary":
    "{imported} diimpor, {skipped} dilewati, {failed} gagal.",
  "settings.migration.resultTitle": "Hasil migrasi terakhir",
  "settings.migration.scan": "Pindai sesi",
  "settings.migration.scanFailedDescription":
    "Gagal membaca riwayat asli Claude: {error}",
  "settings.migration.scanFailedTitle": "Pemindaian gagal",
  "settings.migration.sectionDescription":
    "Pindai riwayat asli Claude Code di komputer ini. Jika perlu, filter berdasarkan workspace dan rentang waktu aktivitas, lalu impor sesi yang dipilih ke daftar tugas Quin yang sesuai.",
  "settings.migration.sectionTitle": "Migrasi riwayat Claude",
  "settings.migration.selectAll": "Pilih semua",
  "settings.migration.selectedCount": "{count} dipilih",
  "settings.migration.skippedTitle": "Dilewati",
  "settings.migration.sourceDirectory": "Direktori sumber",
  "settings.migration.title": "Migrasi",
  "settings.migration.unsupported.desktopOnly":
    "Saat ini, migrasi hanya tersedia di desktop.",
  "settings.migration.unsupported.title": "Migrasi tidak tersedia di sini",
  "settings.migration.updatedAt": "Terakhir aktif: {time}",
  "settings.migration.workspaceEmpty":
    "Tidak ada workspace aktif di halaman ini. Anda tetap dapat memindai semua catatan.",
  "settings.migration.workspaceFilter.all": "Semua workspace",
  "settings.migration.workspaceFilter.current": "Hanya workspace saat ini",
  "settings.migration.workspaceFilterLabel": "Filter workspace",
  "settings.migration.workspacePathLabel": "Workspace",
  "settings.mobile.title": "Seluler",
  "settings.modelIoFullRetention": "Simpan I/O model secara lengkap",
  "settings.modelIoFullRetentionDescription":
    "Simpan seluruh permintaan dan respons model tanpa kompresi, batas ukuran, atau penghapusan otomatis.",
  "settings.modelIoPersist": "Tulis I/O model ke disk",
  "settings.modelIoPersistDescription":
    "Nonaktif secara default. Jika aktif, permintaan dan respons model disimpan di mesin ini untuk debugging; matikan lagi untuk berhenti menulis.",
  "settings.modelProvider.accountProviderConfigMissing":
    "Konfigurasi penyedia untuk akun ini tidak tersedia. Segarkan dan coba lagi.",
  "settings.modelProvider.add": "Tambahkan penyedia",
  "settings.modelProvider.addFromCatalog": "Katalog penyedia",
  "settings.modelProvider.addModel": "Tambahkan model",
  "settings.modelProvider.addProviderAction": "Tambahkan penyedia",
  "settings.modelProvider.addProviderDescription":
    "Konfigurasikan endpoint API kustom dan model awal.",
  "settings.modelProvider.addProviderModelReminder":
    "Tambahkan setidaknya satu model sebelum menambahkan penyedia.",
  "settings.modelProvider.addProviderTitle": "Tambahkan penyedia model",
  "settings.modelProvider.addPureCustom": "Endpoint kustom",
  "settings.modelProvider.advanced": "Pengaturan lanjutan",
  "settings.modelProvider.advancedConfig": "Pengaturan lanjutan",
  "settings.modelProvider.anthropicEndpoint": "Endpoint Anthropic",
  "settings.modelProvider.anthropicEndpointPlaceholder":
    "mis. https://api.anthropic.com",
  "settings.modelProvider.apiFormat": "Format API",
  "settings.modelProvider.apiFormat.anthropicMessages":
    "Anthropic Messages (/anthropic/v1/messages)",
  "settings.modelProvider.apiFormat.chatCompletions":
    "Chat Completions (/v1/chat/completions)",
  "settings.modelProvider.apiFormat.responses": "Responses (/responses)",
  "settings.modelProvider.apiFormat.short.anthropicMessages": "Anthropic",
  "settings.modelProvider.apiFormat.short.chatCompletions": "Chat",
  "settings.modelProvider.apiFormat.short.responses": "Responses",
  "settings.modelProvider.apiFormat.title.anthropicMessages":
    "Anthropic Messages",
  "settings.modelProvider.apiFormat.title.chatCompletions": "Chat Completions",
  "settings.modelProvider.apiFormat.title.responses": "Responses",
  "settings.modelProvider.apiKey": "Kunci API",
  "settings.modelProvider.apiKeyDisabledHint":
    "Tetapkan kunci API untuk mengaktifkan penyedia ini.",
  "settings.modelProvider.apiKeyPlaceholder": "Masukkan kunci API",
  "settings.modelProvider.baseUrl": "URL dasar",
  "settings.modelProvider.baseUrlPlaceholder": "https://api.example.com/v1",
  "settings.modelProvider.cancel": "Batal",
  "settings.modelProvider.capabilities": "Kemampuan model",
  "settings.modelProvider.capability.embedding": "Embedding",
  "settings.modelProvider.capability.image": "Pembuatan gambar",
  "settings.modelProvider.capability.stt": "Pengenalan suara (ASR)",
  "settings.modelProvider.capability.text": "Teks",
  "settings.modelProvider.capability.tts": "Sintesis suara (TTS)",
  "settings.modelProvider.capability.ocr": "OCR",
  "settings.modelProvider.capability.video": "Pembuatan video",
  "settings.modelProvider.capabilityHint":
    "Kemampuan yang tidak dicentang tidak pernah dirutekan ke penyedia ini; teks adalah bawaan dan tidak dapat dimatikan.",
  "settings.modelProvider.catalogProviderEmpty":
    "Tidak ada penyedia yang ditemukan",
  "settings.modelProvider.catalogProviderSearch": "Cari penyedia",
  "settings.modelProvider.catalogProviderSelect": "Pilih penyedia",
  "settings.modelProvider.claudeMapping": "Pemetaan model Claude",
  "settings.modelProvider.claudeMappingDescription":
    "Pilih model yang sesuai untuk setiap slot model Claude",
  "settings.modelProvider.codingPlan.audience.enterprise": "Perusahaan",
  "settings.modelProvider.codingPlan.audience.personal": "Individu",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.summary":
    "Kuota penggunaan dasar",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.summary":
    "20 kali kuota penggunaan Lite + semua manfaat Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.summary":
    "5 kali kuota penggunaan Lite + semua manfaat Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail0":
    "Kuota penggunaan dasar",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail1":
    "Iterasi ringan pada repositori kecil",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail2":
    "Model terbaru dirilis secara bertahap",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail3":
    "20+ alat pemrograman",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail0":
    "20 kali kuota penggunaan Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail1":
    "Pengembangan mendalam pada repositori berukuran sedang hingga besar",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail2":
    "Akses pertama ke model terbaru",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail3":
    "Prioritas akses ke sumber daya pada jam sibuk",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail0":
    "5 kali kuota penggunaan Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail1":
    "Pengembangan harian pada repositori berukuran sedang",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail2":
    "Akses prioritas ke model terbaru",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail3":
    "Alat MCP pilihan",
  "settings.modelProvider.codingPlan.bigmodel.registerAction": "Daftar",
  "settings.modelProvider.codingPlan.bigmodel.unregisteredHint":
    "Akun BigModel ini belum terdaftar. Daftar terlebih dahulu.",
  "settings.modelProvider.codingPlan.billingDiscountInfo.open":
    "Lihat rincian promo kuota 150%",
  "settings.modelProvider.codingPlan.cancelUpgrade": "Kembali",
  "settings.modelProvider.codingPlan.checkingPlans": "Memeriksa...",
  "settings.modelProvider.codingPlan.connect": "Hubungkan ke {provider}",
  "settings.modelProvider.codingPlan.currentPlan": "Paket saat ini",
  "settings.modelProvider.codingPlan.description.checking":
    "Memeriksa hak akses Coding Plan dengan kunci API penyedia saat ini.",
  "settings.modelProvider.codingPlan.description.credentialFailed":
    "Gagal mengambil informasi paket Anda. Masuk kembali dan coba lagi.",
  "settings.modelProvider.codingPlan.description.disconnected":
    "Hubungkan untuk melihat hak akses Coding Plan.",
  "settings.modelProvider.codingPlan.description.notPurchased":
    "Tidak ditemukan Coding Plan aktif untuk kunci API atau akun saat ini.",
  "settings.modelProvider.codingPlan.description.purchased":
    "Coding Plan aktif dan dapat digunakan oleh penyedia ini.",
  "settings.modelProvider.codingPlan.description.unavailable":
    "Hak akses Coding Plan tidak dapat diverifikasi. Hubungkan kembali dan coba lagi.",
  "settings.modelProvider.codingPlan.description.unsupported":
    "Penyedia ini belum mendukung pemeriksaan status Coding Plan.",
  "settings.modelProvider.codingPlan.disconnect": "Lepas tautan",
  "settings.modelProvider.codingPlan.dynamicUnsupportedDescription":
    "Saat ini, langganan dalam aplikasi hanya tersedia untuk Coding Plan dari Z.ai / BigModel.",
  "settings.modelProvider.codingPlan.dynamicUnsupportedTitle":
    "Paket dinamis tidak tersedia",
  "settings.modelProvider.codingPlan.enterprise.amountDetails": "Rincian biaya",
  "settings.modelProvider.codingPlan.enterprise.autoRenewAuthorization":
    "Anda memberi kami izin untuk mengaktifkan perpanjangan otomatis bagi Anda",
  "settings.modelProvider.codingPlan.enterprise.balanceAvailable":
    "Tersedia: {amount}",
  "settings.modelProvider.codingPlan.enterprise.balanceTitle":
    "Potongan dari saldo",
  "settings.modelProvider.codingPlan.enterprise.benefitBilling":
    "Penagihan dan pembayaran terpusat",
  "settings.modelProvider.codingPlan.enterprise.benefitQuota":
    "Kuota pemrograman tim",
  "settings.modelProvider.codingPlan.enterprise.benefitSeats":
    "Akses tim berdasarkan jumlah lisensi",
  "settings.modelProvider.codingPlan.enterprise.calculateDescription":
    "Jumlah yang harus dibayar akan diperbarui setelah estimasi pesanan siap.",
  "settings.modelProvider.codingPlan.enterprise.calculating":
    "Sedang menghitung",
  "settings.modelProvider.codingPlan.enterprise.cancel": "Batal",
  "settings.modelProvider.codingPlan.enterprise.cashBalance": "Saldo tunai",
  "settings.modelProvider.codingPlan.enterprise.cashBalanceDeduction":
    "Potongan dari saldo tunai",
  "settings.modelProvider.codingPlan.enterprise.choosePurchaseMethod":
    "Skema layanan",
  "settings.modelProvider.codingPlan.enterprise.configTitle":
    "Konfigurasi paket tim",
  "settings.modelProvider.codingPlan.enterprise.confirmPay":
    "Konfirmasi dan bayar",
  "settings.modelProvider.codingPlan.enterprise.confirmTitle":
    "Beli paket perusahaan {product}",
  "settings.modelProvider.codingPlan.enterprise.continuousDescription":
    "Diperpanjang otomatis sesuai periode penagihan yang dipilih.",
  "settings.modelProvider.codingPlan.enterprise.currentCashBalance":
    "Saldo akun saat ini: {amount}",
  "settings.modelProvider.codingPlan.enterprise.currentGiftBalance":
    "Saldo bonus saat ini: {amount}",
  "settings.modelProvider.codingPlan.enterprise.duration": "Durasi",
  "settings.modelProvider.codingPlan.enterprise.durationDiscountOption":
    "Diskon 10%",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.month":
    "bulan",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.year":
    "tahun",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.month": "bln",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.quarter":
    "triwulan",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.year": "thn",
  "settings.modelProvider.codingPlan.enterprise.giftBalance": "Saldo bonus",
  "settings.modelProvider.codingPlan.enterprise.giftBalanceDeduction":
    "Potongan dari saldo bonus",
  "settings.modelProvider.codingPlan.enterprise.oneTimeDescription":
    "Pembelian satu kali untuk durasi yang dipilih.",
  "settings.modelProvider.codingPlan.enterprise.orderDiscount":
    "Diskon {discount}",
  "settings.modelProvider.codingPlan.enterprise.orderOriginalAmount":
    "Total awal pesanan",
  "settings.modelProvider.codingPlan.enterprise.packageSeats":
    "Jumlah lisensi paket",
  "settings.modelProvider.codingPlan.enterprise.packageType": "Jenis paket",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipComplete":
    "Setelah pembayaran berhasil, harga paket perusahaan dan hak akses Coding Plan akan diperbarui secara otomatis.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipDeduction":
    "Potongan dari saldo akun dan saldo bonus mengikuti estimasi yang telah dikonfirmasi di halaman konfirmasi pembayaran.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipTotal":
    "Nominal pembayaran pada kode QR adalah total yang dihitung berdasarkan jumlah lisensi dan durasi pembelian.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.title":
    "Pembayaran paket perusahaan {product}",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesDescription":
    "BigModel memperkirakan potongan dari saldo akun dan saldo bonus. Untuk langganan berkelanjutan, jumlah yang dibayar melalui pihak ketiga harus memenuhi batas minimum yang disyaratkan.",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesTitle":
    "Catatan pembayaran",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderCancel":
    "Batalkan pesanan",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderContinue":
    "Lanjutkan pembayaran",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderDescription":
    "Lanjutkan pesanan ini? Anda dapat membatalkan pesanan ini dan memilih paket baru, atau melanjutkan pembayaran untuk pesanan awal.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderProductMissing":
    "Paket untuk pesanan yang belum dibayar ini tidak ditemukan. Segarkan daftar paket, lalu coba lagi.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderTitle":
    "Anda memiliki pesanan yang belum dibayar",
  "settings.modelProvider.codingPlan.enterprise.productsEmptyDescription":
    "Saat ini belum ada paket tim yang tersedia.",
  "settings.modelProvider.codingPlan.enterprise.productsError":
    "Gagal memuat paket tim",
  "settings.modelProvider.codingPlan.enterprise.productsLoadingDescription":
    "Memuat harga paket tim dari BigModel.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethod":
    "Skema layanan",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodDescription":
    "Anda memberi kami izin untuk mengaktifkan perpanjangan otomatis bagi Anda. Pilih skema layanan, jumlah lisensi, dan durasi pembelian satu kali sebelum mengonfirmasi pembayaran.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipDescription":
    "1. Pembelian satu kali hanya tersedia untuk jangka waktu 1, 3, 6, atau 12 bulan. Pembelian 12 bulan mendapat diskon 10%.\n2. Untuk langganan berkelanjutan, pembayaran perpanjangan otomatis menggunakan saldo bonus terlebih dahulu, lalu saldo akun, kemudian Alipay.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipTitle":
    "Rincian skema layanan",
  "settings.modelProvider.codingPlan.enterprise.recharge": "Isi saldo",
  "settings.modelProvider.codingPlan.enterprise.refresh": "Segarkan",
  "settings.modelProvider.codingPlan.enterprise.seatCountValue":
    "{count} lisensi",
  "settings.modelProvider.codingPlan.enterprise.seatInputUnit": "lisensi",
  "settings.modelProvider.codingPlan.enterprise.seatMonthlyPrice":
    "{price} / lisensi / bulan",
  "settings.modelProvider.codingPlan.enterprise.seatQuantity": "Jumlah lisensi",
  "settings.modelProvider.codingPlan.enterprise.seats": "Jumlah lisensi",
  "settings.modelProvider.codingPlan.enterprise.seatsUnit": "lisensi",
  "settings.modelProvider.codingPlan.enterprise.singleSeatFrom":
    "Tarif per lisensi",
  "settings.modelProvider.codingPlan.enterprise.singleSeatPrice":
    "harga per lisensi",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementLink":
    "perjanjian pembelian paket tim",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementPrefix":
    "Saya menyetujui ",
  "settings.modelProvider.codingPlan.enterprise.tier.lite": "Lite",
  "settings.modelProvider.codingPlan.enterprise.tier.max": "Max",
  "settings.modelProvider.codingPlan.enterprise.tier.pro": "Pro",
  "settings.modelProvider.codingPlan.enterprise.unit.monthly":
    "/ lisensi / bulan",
  "settings.modelProvider.codingPlan.enterprise.unit.quarterly":
    "/ lisensi / triwulan",
  "settings.modelProvider.codingPlan.enterprise.unit.yearly":
    "/ lisensi / tahun",
  "settings.modelProvider.codingPlan.enterprise.unitPrice": "Harga per lisensi",
  "settings.modelProvider.codingPlan.enterprise.useCashBalance":
    "Gunakan saldo",
  "settings.modelProvider.codingPlan.enterprise.useGiftBalance":
    "Gunakan saldo bonus",
  "settings.modelProvider.codingPlan.expiresAt": "Kedaluwarsa pada {date}",
  "settings.modelProvider.codingPlan.login": "Masuk ke {provider}",
  "settings.modelProvider.codingPlan.manage": "Kelola",
  "settings.modelProvider.codingPlan.monthlyEquivalent":
    "Setara dengan {price}/bulan",
  "settings.modelProvider.codingPlan.monthlyFlexibleBilling":
    "Penagihan bulanan yang fleksibel",
  "settings.modelProvider.codingPlan.nextResetAt": "Kuota direset pada {date}",
  "settings.modelProvider.codingPlan.openApiKeyProvider":
    "Buka BigModel - Kunci API",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyAfterSupportedProducts":
    ". Berbagi akses, menjual kembali, mengalihkan, atau memberikan akses kepada pihak ketiga dilarang keras. Penggunaan yang tidak semestinya, tanpa izin, atau melanggar kebijakan dapat menyebabkan akun langsung dibatasi atau ditangguhkan tanpa pengembalian dana. Harap patuhi ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyBetween":
    " dan ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyPrefix":
    "GLM Coding Plan hanya boleh digunakan oleh pelanggan yang bersangkutan pada ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicySuffix":
    " kami.",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyTitle":
    "Kebijakan penggunaan akun",
  "settings.modelProvider.codingPlan.overseasPayment.addCard":
    "Tambahkan kartu",
  "settings.modelProvider.codingPlan.overseasPayment.addCardBeforeConfirm":
    "Tambahkan kartu sebelum mengonfirmasi.",
  "settings.modelProvider.codingPlan.overseasPayment.addressLine1":
    "Baris alamat 1",
  "settings.modelProvider.codingPlan.overseasPayment.amount.currentPlanCredit":
    "Kredit dari paket saat ini",
  "settings.modelProvider.codingPlan.overseasPayment.amount.deductions":
    "Potongan",
  "settings.modelProvider.codingPlan.overseasPayment.amount.discountActivity":
    "Diskon",
  "settings.modelProvider.codingPlan.overseasPayment.amount.originalAmount":
    "Harga awal",
  "settings.modelProvider.codingPlan.overseasPayment.amount.payAmount":
    "Jumlah yang harus dibayar",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationPrefix":
    "Anda setuju bahwa Z.ai akan membebankan jumlah di atas ke kartu Anda sekarang dan secara berkala sesuai dengan paket langganan Anda hingga Anda membatalkan langganan sesuai dengan ",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationSuffix":
    " kami.",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationTermsLink":
    "ketentuan",
  "settings.modelProvider.codingPlan.overseasPayment.billingAddress":
    "Alamat penagihan",
  "settings.modelProvider.codingPlan.overseasPayment.cardElementMissing":
    "Formulir kartu belum siap. Segarkan, lalu coba lagi.",
  "settings.modelProvider.codingPlan.overseasPayment.cardExpires":
    "Berlaku hingga {month}/{year}",
  "settings.modelProvider.codingPlan.overseasPayment.cardInformation":
    "Informasi kartu",
  "settings.modelProvider.codingPlan.overseasPayment.cardPayment":
    "Kartu kredit / kartu debit",
  "settings.modelProvider.codingPlan.overseasPayment.cardsLoading":
    "Memuat kartu tersimpan...",
  "settings.modelProvider.codingPlan.overseasPayment.changeCard": "Ganti kartu",
  "settings.modelProvider.codingPlan.overseasPayment.city": "Kota",
  "settings.modelProvider.codingPlan.overseasPayment.close": "Mungkin nanti",
  "settings.modelProvider.codingPlan.overseasPayment.confirm": "Konfirmasi",
  "settings.modelProvider.codingPlan.overseasPayment.country": "Negara",
  "settings.modelProvider.codingPlan.overseasPayment.countryRequired":
    "Pilih negara atau wilayah penagihan.",
  "settings.modelProvider.codingPlan.overseasPayment.deleteCard": "Hapus kartu",
  "settings.modelProvider.codingPlan.overseasPayment.description":
    "Jumlah yang harus dibayar: {price}. Pilih PayPal atau lanjutkan di halaman pembayaran resmi Z.ai.",
  "settings.modelProvider.codingPlan.overseasPayment.nameOnCard":
    "Nama pada kartu",
  "settings.modelProvider.codingPlan.overseasPayment.noSavedCards":
    "Belum ada kartu tersimpan.",
  "settings.modelProvider.codingPlan.overseasPayment.payWithCard":
    "Bayar dengan kartu",
  "settings.modelProvider.codingPlan.overseasPayment.paypal": "PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalAuthorize":
    "Lanjutkan ke PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalContinue":
    "Saya sudah memberikan otorisasi PayPal, lanjutkan pembayaran",
  "settings.modelProvider.codingPlan.overseasPayment.paypalDescription":
    "Buka halaman otorisasi PayPal, lalu kembali ke sini untuk melanjutkan.",
  "settings.modelProvider.codingPlan.overseasPayment.period.month": "bulan",
  "settings.modelProvider.codingPlan.overseasPayment.period.quarter":
    "triwulan",
  "settings.modelProvider.codingPlan.overseasPayment.period.year": "tahun",
  "settings.modelProvider.codingPlan.overseasPayment.policyLink": "Kebijakan",
  "settings.modelProvider.codingPlan.overseasPayment.postalCode": "Kode pos",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.month":
    "Bulanan",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.quarter":
    "Triwulanan",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.year":
    "Tahunan",
  "settings.modelProvider.codingPlan.overseasPayment.refreshCards":
    "Segarkan daftar kartu",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelPrefix":
    "Anda dapat menonaktifkan perpanjangan otomatis paling lambat 1 hari sebelum tanggal perpanjangan melalui ",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelSuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCharge":
    "Anda akan otomatis ditagih sebesar {price} per {period}.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalChargeFallback":
    "Perpanjangan berikutnya akan mengikuti siklus langganan yang Anda pilih. Jumlah yang harus dibayar akan tertera pada faktur perpanjangan Anda.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalDeduction":
    "Pembayaran akan menggunakan kredit bonus terlebih dahulu, lalu saldo akun Anda. Sisa tagihan akan dibebankan ke kartu kredit Anda.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalMinimum":
    "Ada batas minimum yang kecil untuk tagihan kartu kredit. Jika sisa tagihan kurang dari batas tersebut, kami akan membulatkannya ke atas hingga mencapai jumlah minimum.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalPolicyTitle":
    "Kebijakan perpanjangan",
  "settings.modelProvider.codingPlan.overseasPayment.renewalRecurring":
    "Penagihan {period} akan terus berulang hingga Anda membatalkan langganan sesuai dengan Ketentuan Layanan kami.",
  "settings.modelProvider.codingPlan.overseasPayment.saveCard": "Simpan kartu",
  "settings.modelProvider.codingPlan.overseasPayment.savedCards":
    "Kartu tersimpan",
  "settings.modelProvider.codingPlan.overseasPayment.selectPaymentMethod":
    "Metode pembayaran",
  "settings.modelProvider.codingPlan.overseasPayment.stripe3dsFailed":
    "Verifikasi 3DS Stripe gagal.",
  "settings.modelProvider.codingPlan.overseasPayment.stripeNotReady":
    "Stripe masih dimuat. Coba lagi sebentar lagi.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePaymentMethodFailed":
    "Gagal menggunakan metode pembayaran Stripe.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePublishableKeyMissing":
    "Formulir kartu Stripe belum dikonfigurasi untuk versi aplikasi ini.",
  "settings.modelProvider.codingPlan.overseasPayment.subscriptionSettingLink":
    "pengaturan langganan Anda",
  "settings.modelProvider.codingPlan.overseasPayment.supportedProductsLink":
    "produk yang didukung secara resmi",
  "settings.modelProvider.codingPlan.overseasPayment.termsLink": "Ketentuan",
  "settings.modelProvider.codingPlan.overseasPayment.title":
    "Pembayaran global {product}",
  "settings.modelProvider.codingPlan.paymentDialog.agreement":
    "Dengan melakukan pembayaran, Anda menyetujui ketentuan layanan serta ketentuan perpanjangan otomatis langganan. Dana pembelian produk virtual tidak dapat dikembalikan setelah pembayaran.",
  "settings.modelProvider.codingPlan.paymentDialog.agreementBetween": " dan ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementPrefix":
    "Dengan melakukan pembayaran, Anda menyetujui ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementSuffix":
    ". Setelah pembayaran, dana untuk pembelian produk virtual tidak dapat dikembalikan.",
  "settings.modelProvider.codingPlan.paymentDialog.alipayScan":
    "Pindai dengan Alipay untuk membayar",
  "settings.modelProvider.codingPlan.paymentDialog.close":
    "Tutup dialog pembayaran",
  "settings.modelProvider.codingPlan.paymentDialog.currentPlanCredit":
    "Sisa nilai paket saat ini",
  "settings.modelProvider.codingPlan.paymentDialog.deductions": "Potongan",
  "settings.modelProvider.codingPlan.paymentDialog.discountActivity": "Diskon",
  "settings.modelProvider.codingPlan.paymentDialog.originalAmount":
    "Harga paket",
  "settings.modelProvider.codingPlan.paymentDialog.payAmount":
    "Jumlah yang harus dibayar",
  "settings.modelProvider.codingPlan.paymentDialog.planOverviewLink":
    "ringkasan paket",
  "settings.modelProvider.codingPlan.paymentDialog.polling":
    "Menunggu konfirmasi pembayaran",
  "settings.modelProvider.codingPlan.paymentDialog.qrAlt": "Kode QR pembayaran",
  "settings.modelProvider.codingPlan.paymentDialog.qrError":
    "Gagal membuat kode QR. Coba lagi.",
  "settings.modelProvider.codingPlan.paymentDialog.qrExpired":
    "Kode QR sudah kedaluwarsa",
  "settings.modelProvider.codingPlan.paymentDialog.qrLoading":
    "Membuat kode QR",
  "settings.modelProvider.codingPlan.paymentDialog.refreshQr":
    "Segarkan kode QR",
  "settings.modelProvider.codingPlan.paymentDialog.ruleDescription":
    "Gunakan akun berlangganan hanya dalam cakupan produk yang diizinkan secara resmi. Jangan meminjamkan, mengalihkan, atau memberikan akun kepada pihak ketiga. Jangan gunakan akun untuk tindakan yang tidak semestinya atau melanggar aturan. Jika ditemukan pelanggaran, platform dapat membatasi atau memblokir akun tanpa pengembalian dana.",
  "settings.modelProvider.codingPlan.paymentDialog.ruleTitle":
    "Kebijakan penggunaan akun",
  "settings.modelProvider.codingPlan.paymentDialog.serviceAgreementLink":
    "Perjanjian layanan",
  "settings.modelProvider.codingPlan.paymentDialog.subscriptionAgreementLink":
    "Perjanjian langganan dan perpanjangan otomatis",
  "settings.modelProvider.codingPlan.paymentDialog.tipAutoRenew":
    "Langganan akan diperpanjang otomatis dengan biaya {price}/bulan.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancel":
    "Anda dapat menonaktifkan perpanjangan otomatis paling lambat 3 hari sebelum tanggal perpanjangan melalui ringkasan paket Anda.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelPrefix":
    "Anda dapat menonaktifkan perpanjangan otomatis paling lambat 3 hari sebelum tanggal perpanjangan melalui ",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelSuffix": " Anda.",
  "settings.modelProvider.codingPlan.paymentDialog.tipDeduction":
    "Urutan pembayaran: kredit terlebih dahulu, lalu saldo, kemudian Alipay.",
  "settings.modelProvider.codingPlan.paymentDialog.tipPeriodic":
    "Paket diperpanjang setiap bulan hingga Anda membatalkannya sesuai ketentuan layanan.",
  "settings.modelProvider.codingPlan.paymentDialog.title":
    "Paket {product} dengan perpanjangan otomatis",
  "settings.modelProvider.codingPlan.paymentTimeout":
    "Pembayaran masih tertunda. Periksa kembali status Coding Plan setelah proses di halaman pembayaran selesai.",
  "settings.modelProvider.codingPlan.paypalApproveUrlMissing":
    "PayPal tidak mengirimkan tautan persetujuan. Coba lagi nanti.",
  "settings.modelProvider.codingPlan.paypalCancelled":
    "Otorisasi PayPal dibatalkan. Pilih PayPal lagi untuk mencoba kembali.",
  "settings.modelProvider.codingPlan.paypalSetupRequired":
    "Berikan otorisasi kepada PayPal sebelum melanjutkan pembayaran.",
  "settings.modelProvider.codingPlan.paypalSubscribeFailed":
    "Langganan PayPal gagal dibuat. Pastikan otorisasi PayPal sudah selesai, lalu coba lagi atau bayar dengan kartu.",
  "settings.modelProvider.codingPlan.paypalUnsupported":
    "PayPal tidak didukung untuk akun atau wilayah ini.",
  "settings.modelProvider.codingPlan.pendingOrder":
    "Ada pesanan yang belum selesai. Selesaikan atau batalkan pesanan tersebut sebelum melakukan pembelian lain.",
  "settings.modelProvider.codingPlan.period.monthly": "Bulanan",
  "settings.modelProvider.codingPlan.period.quarterly": "Triwulanan",
  "settings.modelProvider.codingPlan.period.yearly": "Tahunan",
  "settings.modelProvider.codingPlan.plansTitle": "Coding Plan",
  "settings.modelProvider.codingPlan.priceUnavailable": "Harga tidak tersedia",
  "settings.modelProvider.codingPlan.product.delay": "Berlaku mulai {time}",
  "settings.modelProvider.codingPlan.product.firstPromo":
    "Diskon langganan pertama",
  "settings.modelProvider.codingPlan.product.forbidden":
    "Tidak tersedia untuk akun ini",
  "settings.modelProvider.codingPlan.product.included": "Sudah termasuk",
  "settings.modelProvider.codingPlan.product.soldOut": "Habis terjual",
  "settings.modelProvider.codingPlan.product.subscribeNow":
    "Berlangganan sekarang",
  "settings.modelProvider.codingPlan.product.unavailable": "Tidak tersedia",
  "settings.modelProvider.codingPlan.product.unavailableTooltipLink":
    "Lihat detail",
  "settings.modelProvider.codingPlan.product.unavailableTooltipPrefix":
    "Paket ini tidak dapat dibeli. ",
  "settings.modelProvider.codingPlan.productsEmpty":
    "Tidak ada paket yang tersedia",
  "settings.modelProvider.codingPlan.productsEmptyDescription":
    "{provider} tidak menampilkan produk Coding Plan yang dapat dibeli untuk akun ini.",
  "settings.modelProvider.codingPlan.productsError": "Gagal memuat paket",
  "settings.modelProvider.codingPlan.productsLoading": "Memuat Coding Plan",
  "settings.modelProvider.codingPlan.productsLoadingDescription":
    "Mengambil paket dan harga terbaru dari {provider}.",
  "settings.modelProvider.codingPlan.productsLoginRequired":
    "Hubungkan kembali akun {provider} Anda untuk memperbarui harga dan daftar produk Coding Plan yang tersedia.",
  "settings.modelProvider.codingPlan.productsReconnectTitle":
    "Hubungkan untuk melihat paket",
  "settings.modelProvider.codingPlan.providerFormDescription":
    "Coding Plan mengelola pengaturan ini. Untuk memasukkan kunci secara manual, gunakan opsi Kunci API.",
  "settings.modelProvider.codingPlan.purchase.authStateError":
    "Gagal membaca status masuk Anda. Coba lagi.",
  "settings.modelProvider.codingPlan.purchase.authStateRetry":
    "Periksa lagi status masuk",
  "settings.modelProvider.codingPlan.purchase.autoRenewPeriod":
    "Diperpanjang otomatis setiap {period}",
  "settings.modelProvider.codingPlan.purchase.billingCycleDescription":
    "Harga dan diskon diperbarui sebelum pembayaran. Jumlah akhir dikonfirmasi pada tahap pembayaran.",
  "settings.modelProvider.codingPlan.purchase.billingCycleTitle":
    "Pilih siklus penagihan",
  "settings.modelProvider.codingPlan.purchase.chooseBillingCycle":
    "Pilih siklus penagihan untuk {plan}",
  "settings.modelProvider.codingPlan.purchase.choosePlan": "Pilih paket",
  "settings.modelProvider.codingPlan.purchase.choosePlanDescription":
    "Bandingkan kapasitas tiap paket terlebih dahulu. Konfirmasikan siklus penagihan dan jumlah akhir pembayaran pada langkah berikutnya.",
  "settings.modelProvider.codingPlan.purchase.comingSoon": "Segera hadir",
  "settings.modelProvider.codingPlan.purchase.continueToPayment":
    "Lanjut ke pembayaran",
  "settings.modelProvider.codingPlan.purchase.done": "Selesai",
  "settings.modelProvider.codingPlan.purchase.durationValue":
    "{duration} {unit}",
  "settings.modelProvider.codingPlan.purchase.fromPrice": "{price}+",
  "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "",
  "settings.modelProvider.codingPlan.purchase.individualsSectionTitle":
    "Untuk individu",
  "settings.modelProvider.codingPlan.purchase.manageTeamPlan":
    "Kelola paket tim",
  "settings.modelProvider.codingPlan.purchase.moreInfo":
    "Informasi selengkapnya",
  "settings.modelProvider.codingPlan.purchase.paymentConfirmTitle":
    "Konfirmasi pembayaran",
  "settings.modelProvider.codingPlan.purchase.paymentInProgress":
    "Pembayaran sedang diproses",
  "settings.modelProvider.codingPlan.purchase.paymentPolling":
    "Menunggu konfirmasi pembayaran",
  "settings.modelProvider.codingPlan.purchase.paymentPreparing":
    "Menyiapkan pembayaran",
  "settings.modelProvider.codingPlan.purchase.paymentStarted":
    "Selesaikan pembayaran di halaman pembayaran ini",
  "settings.modelProvider.codingPlan.purchase.paymentStartedDescription":
    "Biarkan panel ini terbuka hingga penyedia pembayaran selesai memproses transaksi. Anda dapat kembali ke halaman konfirmasi pembayaran sebelum pembayaran berhasil.",
  "settings.modelProvider.codingPlan.purchase.paymentTitle": "Pembayaran",
  "settings.modelProvider.codingPlan.purchase.personal": "Individu",
  "settings.modelProvider.codingPlan.purchase.previewLoading":
    "Menghitung jumlah pembayaran",
  "settings.modelProvider.codingPlan.purchase.previewLoadingDescription":
    "Harap tunggu. Rincian pembayaran yang sama digunakan pada tahap konfirmasi dan pembayaran.",
  "settings.modelProvider.codingPlan.purchase.previewUnavailableDescription":
    "Jumlah pembayaran tidak tersedia. Kembali dan pilih lagi siklus penagihan.",
  "settings.modelProvider.codingPlan.purchase.pricingDescription":
    "Temukan paket yang paling sesuai untuk Anda dan mulai menulis kode dengan AI.",
  "settings.modelProvider.codingPlan.purchase.pricingTitle": "Harga",
  "settings.modelProvider.codingPlan.purchase.refreshNow": "Segarkan sekarang",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCancel":
    "Anda dapat menonaktifkan perpanjangan otomatis melalui menu pengelolaan paket sebelum perpanjangan berikutnya.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCharge":
    "Langganan Anda akan diperpanjang otomatis dengan tarif {price}{unit}, kecuali jika dibatalkan.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyPreview":
    "Diskon akhir, kredit, dan jumlah yang harus dibayar dikonfirmasi dalam pratinjau pembayaran pada langkah berikutnya.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyTitle":
    "Kebijakan perpanjangan",
  "settings.modelProvider.codingPlan.purchase.securityChecking":
    "Menunggu verifikasi keamanan",
  "settings.modelProvider.codingPlan.purchase.select": "Pilih",
  "settings.modelProvider.codingPlan.purchase.selectPlan": "Pilih",
  "settings.modelProvider.codingPlan.purchase.selected": "Dipilih",
  "settings.modelProvider.codingPlan.purchase.servicePeriod": "Masa layanan",
  "settings.modelProvider.codingPlan.purchase.statusActive": "Aktif",
  "settings.modelProvider.codingPlan.purchase.statusSyncing": "Menyinkronkan",
  "settings.modelProvider.codingPlan.purchase.successDescription":
    "Pembayaran Coding Plan Anda berhasil. Status penyedia akan diperbarui setelah Anda menutup panel ini.",
  "settings.modelProvider.codingPlan.purchase.successRefreshingDescription":
    "Pembayaran Anda berhasil. Status paket sedang diperbarui. Anda dapat menutup panel ini. Pembaruan akan berlanjut di halaman penyedia.",
  "settings.modelProvider.codingPlan.purchase.successTitle":
    "Pembayaran berhasil",
  "settings.modelProvider.codingPlan.purchase.summaryBillingCycle":
    "Siklus penagihan",
  "settings.modelProvider.codingPlan.purchase.summaryDueToday":
    "Total yang harus dibayar hari ini",
  "settings.modelProvider.codingPlan.purchase.summaryPlan": "Paket",
  "settings.modelProvider.codingPlan.purchase.summaryStatus": "Status",
  "settings.modelProvider.codingPlan.purchase.team": "Tim",
  "settings.modelProvider.codingPlan.purchase.teamCardDescription":
    "Kuota bersama, pengelolaan lisensi, dan penagihan terpusat.",
  "settings.modelProvider.codingPlan.purchase.teamDescription":
    "Lisensi, kuota bersama, dan penagihan terpusat akan tersedia nanti.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeDescription":
    "Tambahkan diri Anda atau anggota lain di halaman pengelolaan paket tim BigModel. Setelah anggota ditambahkan, kuota tim dapat digunakan di Quin.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeTitle":
    "Tambahkan anggota ke paket tim Anda",
  "settings.modelProvider.codingPlan.purchase.teamTitle": "Paket tim",
  "settings.modelProvider.codingPlan.purchase.teamsSectionTitle": "Untuk tim",
  "settings.modelProvider.codingPlan.purchase.termsAccepted":
    "Saya memahami dan menyetujui kebijakan perpanjangan serta ketentuan langganan.",
  "settings.modelProvider.codingPlan.purchase.title": "Tingkatkan Coding Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.personalDescription":
    "Untuk pengembang individu dengan kuota Coding Plan khusus.",
  "settings.modelProvider.codingPlan.purchaseBanner.personalTitle":
    "Untuk individu",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanDescription":
    "Coba model unggulan GLM dengan kuota gratis dari platform.",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanTitle":
    "Start Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.teamAdvancedDescription":
    "Untuk tim rekayasa dengan volume kerja tinggi yang membutuhkan kuota lebih besar dan lisensi yang fleksibel.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamDescription":
    "Untuk kolaborasi tim dengan lisensi anggota dan penagihan terpusat.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamStandardDescription":
    "Untuk tim kecil yang membutuhkan kuota bersama dan pengelolaan lisensi.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamTitle": "Untuk tim",
  "settings.modelProvider.codingPlan.purchaseBanner.temporarilySoldOut":
    "Sementara habis terjual",
  "settings.modelProvider.codingPlan.purchaseConnectRequiredShort":
    "Hubungkan untuk membeli",
  "settings.modelProvider.codingPlan.purchaseLoginRequired":
    "Hubungkan kembali akun Anda dan coba lagi.",
  "settings.modelProvider.codingPlan.purchaseLoginRequiredShort":
    "Masuk untuk membeli",
  "settings.modelProvider.codingPlan.purchased": "Sudah dibeli",
  "settings.modelProvider.codingPlan.recheck": "Periksa kembali",
  "settings.modelProvider.codingPlan.reconnectToViewPlans": "Hubungkan kembali",
  "settings.modelProvider.codingPlan.renew": "Perpanjang",
  "settings.modelProvider.codingPlan.renewsAt": "Diperpanjang pada {date}",
  "settings.modelProvider.codingPlan.retry": "Coba lagi",
  "settings.modelProvider.codingPlan.securityVerificationCancelled":
    "Verifikasi keamanan dibatalkan.",
  "settings.modelProvider.codingPlan.securityVerificationFailed":
    "Verifikasi keamanan gagal. Coba lagi sebentar lagi.",
  "settings.modelProvider.codingPlan.securityVerificationRequired":
    "Selesaikan verifikasi keamanan sebelum melanjutkan pembelian.",
  "settings.modelProvider.codingPlan.start.enabled": "Aktif",
  "settings.modelProvider.codingPlan.start.freeBadge": "Gratis",
  "settings.modelProvider.codingPlan.start.freeEquityDetails":
    "Fitur pemrograman dasar tersedia setelah Anda masuk.",
  "settings.modelProvider.codingPlan.start.freeEquityTitle":
    "Start Plan gratis",
  "settings.modelProvider.codingPlan.start.loginEnable":
    "Hubungkan untuk mengaktifkan",
  "settings.modelProvider.codingPlan.start.loginTrial": "Hubungkan ke Z.ai",
  "settings.modelProvider.codingPlan.startPlan.expiredAction": "Telah berakhir",
  "settings.modelProvider.codingPlan.startPlan.expiredBadge": "Kedaluwarsa",
  "settings.modelProvider.codingPlan.status.checking": "Memeriksa...",
  "settings.modelProvider.codingPlan.status.disconnected": "Tidak terhubung",
  "settings.modelProvider.codingPlan.status.loginRequired": "Belum masuk",
  "settings.modelProvider.codingPlan.status.notPurchased":
    "Belum berlangganan. Aktif setelah berlangganan.",
  "settings.modelProvider.codingPlan.status.purchased": "Sudah berlangganan",
  "settings.modelProvider.codingPlan.status.teamExpired":
    "Paket tim telah kedaluwarsa. Hubungi administrator tim Anda.",
  "settings.modelProvider.codingPlan.status.teamUnavailable":
    "Anda belum mendapat akses ke paket tim. Hubungi administrator tim Anda.",
  "settings.modelProvider.codingPlan.status.unavailable":
    "Gagal mengambil data",
  "settings.modelProvider.codingPlan.status.unsupported": "Belum didukung",
  "settings.modelProvider.codingPlan.subscribe": "Berlangganan",
  "settings.modelProvider.codingPlan.subscriptionBusy":
    "Layanan langganan sedang sibuk",
  "settings.modelProvider.codingPlan.subscriptionBusyButton":
    "Sistem sedang sibuk",
  "settings.modelProvider.codingPlan.switchAccount": "Ganti akun",
  "settings.modelProvider.codingPlan.systemBusy":
    "Sistem sedang sibuk. Coba lagi nanti.",
  "settings.modelProvider.codingPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.codingPlan.unit.cny.month": "/bulan",
  "settings.modelProvider.codingPlan.unit.cny.quarter": "/triwulan",
  "settings.modelProvider.codingPlan.unit.cny.year": "/tahun",
  "settings.modelProvider.codingPlan.unit.usd.month": "/bln",
  "settings.modelProvider.codingPlan.unit.usd.quarter": "/triwulan",
  "settings.modelProvider.codingPlan.unit.usd.year": "/tahun",
  "settings.modelProvider.codingPlan.upgrade": "Tingkatkan",
  "settings.modelProvider.codingPlan.useApiKeyProvider": "Gunakan kunci API",
  "settings.modelProvider.codingPlan.viewPrices": "Lihat harga",
  "settings.modelProvider.codingPlan.webview.authInjectFailed":
    "Gagal masuk ke halaman paket. Silakan coba lagi.",
  "settings.modelProvider.codingPlan.webview.loadFailed":
    "Gagal memuat halaman paket.",
  "settings.modelProvider.codingPlan.webview.openWebsite":
    "Beli di situs web resmi",
  "settings.modelProvider.codingPlan.webview.retry": "Coba lagi",
  "settings.modelProvider.codingPlan.webview.title": "Tingkatkan paket",
  "settings.modelProvider.codingPlan.zai.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.zai.plan.lite.summary":
    "Batas penggunaan dasar",
  "settings.modelProvider.codingPlan.zai.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.zai.plan.max.summary":
    "Semua manfaat Pro, dengan kuota penggunaan 20 kali kuota Lite",
  "settings.modelProvider.codingPlan.zai.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.zai.plan.pro.summary":
    "Semua manfaat Lite, dengan kuota penggunaan 5 kali kuota Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail0":
    "Kuota penggunaan dasar sudah termasuk",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail1":
    "Iterasi pada repositori kecil",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail2":
    "Akses bertahap ke model terbaru",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail3":
    "20+ alat pemrograman",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail0":
    "20 kali kuota penggunaan Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail1":
    "Pengembangan pada repositori berukuran sedang hingga besar",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail2":
    "Akses pertama ke model",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail3":
    "Prioritas pada jam sibuk",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail0":
    "5 kali kuota penggunaan Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail1":
    "Pengembangan pada repositori berukuran sedang",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail2":
    "Akses prioritas ke model",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail3":
    "Alat MCP pilihan",
  "settings.modelProvider.codingPlan.zaiOverseasPaymentRequired":
    "Paket global Z.ai harus dibayar melalui PayPal atau halaman pembayaran resmi Z.ai. Proses penandatanganan perjanjian Alipay tidak dapat digunakan.",
  "settings.modelProvider.connectionMode": "Mode koneksi",
  "settings.modelProvider.connectionMode.apiKeyBadge": "API",
  "settings.modelProvider.connectionMode.codingPlan": "Paket Individu",
  "settings.modelProvider.connectionMode.codingPlanBadge": "Individu",
  "settings.modelProvider.connectionMode.loadFailed":
    "Gagal memuat pengaturan koneksi",
  "settings.modelProvider.connectionMode.noAvailablePlan":
    "Tidak ada paket yang tersedia",
  "settings.modelProvider.connectionMode.oauth": "OAuth",
  "settings.modelProvider.connectionMode.startPlan": "Start Plan",
  "settings.modelProvider.connectionMode.startPlanBadge": "Gratis",
  "settings.modelProvider.connectionMode.startPlanCount":
    "Start Plan × {count}",
  "settings.modelProvider.connectionMode.switchToStartPlan":
    "Beralih ke Start Plan",
  "settings.modelProvider.connectionMode.switchToStartPlanPrefix": "Beralih ke",
  "settings.modelProvider.connectionMode.teamPlan": "Paket Tim",
  "settings.modelProvider.connectionMode.teamPlanBadge": "Tim",
  "settings.modelProvider.connectionMode.usageBasedApi":
    "API bayar sesuai penggunaan",
  "settings.modelProvider.connectionSuggestionStale":
    "Ketersediaan paket telah berubah. Silakan pilih koneksi di pengaturan model.",
  "settings.modelProvider.connectionSwitchFailed":
    "Tidak dapat beralih paket. Koneksi asli tidak berubah. Silakan coba lagi.",
  "settings.modelProvider.connectionUnavailable":
    "Koneksi yang dipilih tidak tersedia. Silakan pilih koneksi lain.",
  "settings.modelProvider.connectionUnavailableNotice":
    "Paket saat ini tidak tersedia.",
  "settings.modelProvider.contextWindow": "Jendela konteks",
  "settings.modelProvider.contextWindowBadgeLabel": "Jendela konteks: {value}",
  "settings.modelProvider.createCustomProvider": "Buat penyedia kustom",
  "settings.modelProvider.customTitle": "Penyedia kustom",
  "settings.modelProvider.delete": "Hapus",
  "settings.modelProvider.deleteConfirm": 'Hapus "{name}"?',
  "settings.modelProvider.deleteConfirmAction": "Hapus penyedia",
  "settings.modelProvider.deleteConfirmDescription":
    "Tindakan ini menghapus konfigurasi penyedia kustom. Perubahan terkait di halaman pengaturan ini tidak akan dipulihkan secara otomatis.",
  "settings.modelProvider.deleteConfirmTitle": 'Hapus penyedia "{name}"?',
  "settings.modelProvider.disableAction": "Nonaktifkan",
  "settings.modelProvider.disableProvider": "Nonaktifkan penyedia",
  "settings.modelProvider.disabledStatus": "Nonaktif",
  "settings.modelProvider.discovery.already": "{model} (sudah ditambahkan)",
  "settings.modelProvider.discovery.button": "Ambil daftar model",
  "settings.modelProvider.picker.title": "Pilih model",
  "settings.modelProvider.picker.lead":
    "Centang model yang ingin ditambahkan; model yang sudah ada di daftar tidak diduplikasi.",
  "settings.modelProvider.picker.search": "Cari model",
  "settings.modelProvider.picker.selectAll": "Pilih semua",
  "settings.modelProvider.picker.selectNone": "Kosongkan pilihan",
  "settings.modelProvider.picker.selectedCount": "{selected}/{total} dipilih",
  "settings.modelProvider.picker.onlySelected": "Hanya tampilkan yang dipilih",
  "settings.modelProvider.picker.notInProvider": "Tidak dikembalikan penyedia",
  "settings.modelProvider.picker.fromProvider": "Dari penyedia",
  "settings.modelProvider.picker.apply": "Terapkan",
  "settings.modelProvider.picker.refresh": "Segarkan",
  "settings.modelProvider.picker.loading": "Mengambil model…",
  "settings.modelProvider.picker.empty": "Tidak ada model yang cocok",
  "settings.modelProvider.discovery.detail.context": "konteks {tokens}k",
  "settings.modelProvider.discovery.detail.tools": "alat",
  "settings.modelProvider.discovery.detail.vision": "visi",
  "settings.modelProvider.discovery.found":
    "Endpoint menawarkan {count} model; klik salah satu untuk menambahkannya",
  "settings.modelProvider.edit": "Edit",
  "settings.modelProvider.editModel": "Edit pengaturan model",
  "settings.modelProvider.editModelDescription":
    "Edit jendela konteks untuk model ini.",
  "settings.modelProvider.empty": "Belum ada penyedia model kustom",
  "settings.modelProvider.enableAction": "Aktifkan",
  "settings.modelProvider.enableCurrentPlan": "Aktifkan paket saat ini",
  "settings.modelProvider.enableModel": "Aktifkan",
  "settings.modelProvider.enableProvider": "Aktifkan penyedia",
  "settings.modelProvider.enabledStatus": "Aktif",
  "settings.modelProvider.endpointNoMatch": "Tidak ada endpoint yang cocok",
  "settings.modelProvider.endpointPath": "Jalur endpoint: {format}",
  "settings.modelProvider.fieldHelp": "Tentang {field}",
  "settings.modelProvider.followRecommendedConfig": "Konfigurasi cerdas",
  "settings.modelProvider.geminiEndpoint": "Endpoint Gemini",
  "settings.modelProvider.geminiEndpointPlaceholder":
    "mis. https://generativelanguage.googleapis.com",
  "settings.modelProvider.getApiKey": "Dapatkan kunci API",
  "settings.modelProvider.help.advanced":
    "**Skema alat MFJS**: Mengaktifkan kompatibilitas dengan Moonshot Flavored JSON Schema, format yang umum digunakan oleh API model Kimi dari Moonshot. Aktifkan hanya jika API model memerlukan format ini.",
  "settings.modelProvider.help.capabilities":
    "- **Keluaran terstruktur**: Mendukung penggunaan JSON Schema untuk membatasi bidang, tipe, dan struktur keluaran.\n- **Pencarian web bawaan**: Mendukung fitur pencarian web bawaan API model.\n- **Pesan sistem di tengah percakapan**: Mendukung penyisipan instruksi sistem selama percakapan.\n\nAktifkan hanya kemampuan yang didukung model.",
  "settings.modelProvider.help.contextWindow":
    "Jumlah token konteks yang dapat diproses model sekaligus. Quin menggunakan nilai ini untuk mengelola konteks.\nJangan melebihi batas sebenarnya dari model.",
  "settings.modelProvider.help.followRecommendedConfig":
    "Mencocokkan konfigurasi yang direkomendasikan berdasarkan ID model, URL dasar, dan format API. Quin terus memperbarui rekomendasi dan otomatis menyinkronkannya untuk Anda.\nJika Anda mengubah suatu pengaturan secara manual, pengaturan tersebut beralih ke pengelolaan manual dan tidak lagi mengikuti pembaruan rekomendasi. Konfigurasi cerdas tetap mengelola pengaturan lainnya.",
  "settings.modelProvider.help.inputModalities":
    "Atur jenis konten yang dapat diterima model:\n\n- **Teks**: Menerima konten teks. Wajib dipilih.\n- **Gambar**: Menerima konten gambar.\n- **Video**: Menerima konten video.\n- **PDF**: Menerima dokumen PDF secara langsung.",
  "settings.modelProvider.help.maxOutputTokens":
    "Jumlah maksimum token yang boleh dihasilkan model dalam satu permintaan.\nJangan melebihi batas sebenarnya dari model.",
  "settings.modelProvider.help.outputModalities":
    "Jenis konten dalam balasan model. Saat ini hanya teks yang didukung.",
  "settings.modelProvider.help.pricing":
    "Masukkan harga satuan per kemampuan: teks per juta token, gambar per gambar, video per detik, ucapan per menit atau per seribu karakter. Membiarkan kolom kosong berarti belum dikonfigurasi — biaya dilaporkan sebagai tidak diketahui, bukan 0; 0 eksplisit berarti gratis.",
  "settings.modelProvider.help.reasoningLevelMapping":
    "Gunakan ekspresi CEL untuk memetakan tingkat penalaran saat ini, `reasoningLevel`, ke bidang permintaan API model. Objek JSON yang dihasilkan ekspresi akan digabungkan ke dalam isi permintaan yang dikirim.",
  "settings.modelProvider.help.reasoningLevelsOrdered":
    "Atur tingkat penalaran yang tersedia dalam chat. **Urutkan berdasarkan intensitas penalaran, dari yang terendah hingga tertinggi**.\nKonfigurasikan hanya tingkat penalaran yang didukung model.",
  "settings.modelProvider.inputModalities": "Jenis masukan",
  "settings.modelProvider.mappingNotSet": "Belum diatur",
  "settings.modelProvider.maxOutputTokens": "Jumlah maksimum token keluaran",
  "settings.modelProvider.modality.audio": "Audio",
  "settings.modelProvider.modality.image": "Gambar",
  "settings.modelProvider.modality.pdf": "PDF",
  "settings.modelProvider.modality.text": "Teks",
  "settings.modelProvider.modality.video": "Video",
  "settings.modelProvider.modelApiFormat.anthropic": "Anthropic Messages",
  "settings.modelProvider.modelApiFormat.openaiCompatible":
    "Kompatibel dengan OpenAI",
  "settings.modelProvider.modelApiFormat.openaiResponses": "OpenAI Responses",
  "settings.modelProvider.modelConfigIncomplete":
    "Konfigurasi model belum lengkap",
  "settings.modelProvider.modelDefaultsLoaded":
    "Konfigurasi cerdas yang sesuai untuk model ini ditemukan",
  "settings.modelProvider.modelDeleteFailure":
    "Gagal menghapus {provider} / {model}: {error}",
  "settings.modelProvider.modelDeleteSuccess":
    "{provider} / {model} telah dihapus",
  "settings.modelProvider.modelDeleting": "Menghapus {provider} / {model}...",
  "settings.modelProvider.modelDisplayName": "Nama tampilan",
  "settings.modelProvider.modelId": "ID model",
  "settings.modelProvider.modelMetadata.invalid.contextWindow":
    "Ukuran jendela konteks harus berupa bilangan bulat positif",
  "settings.modelProvider.modelMetadata.invalid.id": "ID model wajib diisi",
  "settings.modelProvider.modelMetadata.invalid.inputModalities":
    "Teks wajib dipilih sebagai jenis masukan",
  "settings.modelProvider.modelMetadata.invalid.kinds":
    "Pilih setidaknya satu format API",
  "settings.modelProvider.modelMetadata.invalid.maxOutputTokens":
    "Jumlah maksimum token keluaran harus berupa bilangan bulat positif",
  "settings.modelProvider.modelMetadata.invalid.pricing":
    "Harga harus berupa angka non-negatif; harga teks membutuhkan harga masukan dan keluaran",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelMap":
    "Pemetaan parameter penalaran tidak valid",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelValues":
    "Tingkat penalaran tidak boleh kosong atau berulang",
  "settings.modelProvider.modelPricingMissing":
    "Belum ada harga: biaya model ini dicatat sebagai tidak diketahui (bukan 0). Isi harga di pengaturan model untuk melihat jumlahnya di sini.",
  "settings.modelProvider.modelSaveFailure":
    "Gagal menyimpan {provider} / {model}: {error}",
  "settings.modelProvider.modelSaveSuccess":
    "{provider} / {model} telah disimpan",
  "settings.modelProvider.modelSaving": "Menyimpan {provider} / {model}...",
  "settings.modelProvider.models": "Daftar model",
  "settings.modelProvider.modelsCount": "{count} model",
  "settings.modelProvider.modelsEmpty":
    "Belum ada model yang dikonfigurasi. Tambahkan model untuk menggunakannya dalam chat.",
  "settings.modelProvider.modelsPlaceholder": "Satu nama model per baris",
  "settings.modelProvider.name": "Nama",
  "settings.modelProvider.namePlaceholder": "mis. Z.ai GLM",
  "settings.modelProvider.navigationUnavailable":
    "Penyedia yang diminta tidak tersedia. Silakan pilih penyedia lain.",
  "settings.modelProvider.newProviderName": "Penyedia baru",
  "settings.modelProvider.openaiEndpoint": "Endpoint OpenAI",
  "settings.modelProvider.openaiEndpointPlaceholder":
    "mis. https://api.openai.com/v1",
  "settings.modelProvider.or": "atau",
  "settings.modelProvider.otherSettings": "Pengaturan lainnya",
  "settings.modelProvider.outputModalities": "Jenis keluaran",
  "settings.modelProvider.planCard.codingPlan": "Coding Plan",
  "settings.modelProvider.planCard.startPlan": "Start Plan",
  "settings.modelProvider.planCard.usage.fiveHour": "Penggunaan 5 jam",
  "settings.modelProvider.planCard.usage.totalTokens": "Total token",
  "settings.modelProvider.planCard.usage.week": "Penggunaan 1 minggu",
  "settings.modelProvider.presetDescription":
    "Penyedia bawaan Z.ai dan BigModel dengan konfigurasi berbantuan OAuth.",
  "settings.modelProvider.presetEmpty":
    "Belum disinkronkan. Selesaikan proses masuk melalui OAuth terlebih dahulu.",
  "settings.modelProvider.presetTitle": "Penyedia",
  "settings.modelProvider.pricing": "Harga (akuntansi biaya)",
  "settings.modelProvider.pricing.currency":
    "Hanya angka; mata uang mengikuti yang ditagihkan oleh penerapan Anda.",
  "settings.modelProvider.pricing.field.embedding.inputPerMillionTokens":
    "Masukan (per juta token)",
  "settings.modelProvider.pricing.field.image.perImage": "Per gambar",
  "settings.modelProvider.pricing.field.stt.perMinute":
    "Per menit (salah satu dari keduanya)",
  "settings.modelProvider.pricing.field.stt.perThousandChars":
    "Per seribu karakter",
  "settings.modelProvider.pricing.field.text.cachedInputPerMillionTokens":
    "Masukan tersimpan (per juta token, opsional)",
  "settings.modelProvider.pricing.field.text.inputPerMillionTokens":
    "Masukan (per juta token)",
  "settings.modelProvider.pricing.field.text.outputPerMillionTokens":
    "Keluaran (per juta token)",
  "settings.modelProvider.pricing.field.tts.perMinute":
    "Per menit (salah satu dari keduanya)",
  "settings.modelProvider.pricing.field.tts.perThousandChars":
    "Per seribu karakter",
  "settings.modelProvider.pricing.field.video.perSecond": "Per detik",
  "settings.modelProvider.pricing.group.embedding": "Embedding",
  "settings.modelProvider.pricing.group.image": "Pembuatan gambar",
  "settings.modelProvider.pricing.group.stt": "Ucapan ke teks (STT)",
  "settings.modelProvider.pricing.group.text": "Teks",
  "settings.modelProvider.pricing.group.tts": "Teks ke ucapan (TTS)",
  "settings.modelProvider.pricing.group.video": "Pembuatan video",
  "settings.modelProvider.pricing.hint":
    "Harga hanya dipakai untuk akuntansi biaya lokal dan tidak pernah dikirim ke penyedia. Kosongkan untuk tidak memakainya.",
  "settings.modelProvider.providerSaveFailure":
    "Gagal menyimpan {provider}: {error}",
  "settings.modelProvider.providerSaveSuccess": "{provider} telah disimpan",
  "settings.modelProvider.providerSaving": "Menyimpan {provider}...",
  "settings.modelProvider.readOnlyField": "{field} (hanya baca)",
  "settings.modelProvider.readyStatus": "Siap",
  "settings.modelProvider.reasoning": "Pengaturan penalaran",
  "settings.modelProvider.reasoningLevelAdd": "Tambahkan tingkat penalaran",
  "settings.modelProvider.reasoningLevelDelete": "Hapus tingkat penalaran",
  "settings.modelProvider.reasoningLevelMapping":
    "Pemetaan parameter penalaran",
  "settings.modelProvider.reasoningLevelOptionSpecJson":
    "Spesifikasi opsi tingkat penalaran dalam JSON",
  "settings.modelProvider.reasoningLevelsOrdered":
    "Tingkat penalaran (rendah ke tinggi)",
  "settings.modelProvider.refresh": "Segarkan",
  "settings.modelProvider.renameProvider": "Ubah nama",
  "settings.modelProvider.reorderModel": "Seret untuk mengubah urutan model",
  "settings.modelProvider.reorderProvider":
    "Seret untuk mengubah urutan penyedia",
  "settings.modelProvider.requiresMfjsToolSchema": "Skema alat MFJS",
  "settings.modelProvider.resetForm": "Atur ulang formulir",
  "settings.modelProvider.restoreConfig": "Pulihkan",
  "settings.modelProvider.restoreDefaultAction": "Pulihkan pengaturan default",
  "settings.modelProvider.save": "Simpan",
  "settings.modelProvider.slot.haiku": "Haiku (tugas ringan)",
  "settings.modelProvider.slot.opus": "Opus (tugas kompleks)",
  "settings.modelProvider.slot.reasoning": "Penalaran (tugas penalaran)",
  "settings.modelProvider.slot.sonnet": "Sonnet (tugas umum)",
  "settings.modelProvider.startPlan.balance.remaining": "Tersisa {value} token",
  "settings.modelProvider.startPlan.balance.title": "Saldo hari ini",
  "settings.modelProvider.startPlan.balance.used": "{value} terpakai",
  "settings.modelProvider.startPlan.compatibility":
    "Mendukung BYOK dan BYOA. Quin mengelola URL dasar, format API, dan kunci API secara otomatis.",
  "settings.modelProvider.startPlan.eligibleNewUser": "Pengguna baru",
  "settings.modelProvider.startPlan.expiresAt": "Kedaluwarsa pada {date}",
  "settings.modelProvider.startPlan.highlight.metering.description":
    "Penggunaan baru dihitung setelah Anda menggunakan model unggulan GLM di platform ini.",
  "settings.modelProvider.startPlan.highlight.metering.label":
    "Penghitungan penggunaan",
  "settings.modelProvider.startPlan.highlight.metering.value":
    "Setelah model platform digunakan",
  "settings.modelProvider.startPlan.highlight.quota.description":
    "Model-model unggulan GLM di platform ini berbagi kuota uji coba sebesar 3 juta token per hari.",
  "settings.modelProvider.startPlan.highlight.quota.label": "Kuota harian",
  "settings.modelProvider.startPlan.highlight.quota.value":
    "3 juta token per hari",
  "settings.modelProvider.startPlan.highlight.trial.description":
    "Masa uji coba dimulai setelah Anda masuk ke Quin 3.x.",
  "settings.modelProvider.startPlan.highlight.trial.label": "Masa uji coba",
  "settings.modelProvider.startPlan.highlight.trial.value": "5 hari kalender",
  "settings.modelProvider.startPlan.login": "Masuk",
  "settings.modelProvider.startPlan.meta.today": "Hari ini",
  "settings.modelProvider.startPlan.meta.tomorrow": "Besok",
  "settings.modelProvider.startPlan.pendingUntil":
    "Menunggu aktivasi pada {date}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.each":
    "{models} masing-masing {quota}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.single":
    "{model} {quota}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.daily":
    "Kuota harian · {details}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.generic":
    "Kuota · {details}",
  "settings.modelProvider.startPlan.preview.period.daily": "{unit} per hari",
  "settings.modelProvider.startPlan.preview.unit.tokens": "token",
  "settings.modelProvider.startPlan.quotaSectionTitle": "Paket uji coba",
  "settings.modelProvider.startPlan.refreshEntitlement": "Segarkan hak akses",
  "settings.modelProvider.startPlan.status.expired":
    "Start Plan telah kedaluwarsa",
  "settings.modelProvider.startPlan.status.loginExpired":
    "Sesi Anda telah berakhir. Silakan masuk kembali.",
  "settings.modelProvider.startPlan.status.loginRequired":
    "Masuk untuk melihat dan menggunakan Start Plan Anda",
  "settings.modelProvider.startPlan.status.noPlan":
    "Tidak ada Start Plan yang tersedia",
  "settings.modelProvider.startPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.supportsJsonSchemaOutput": "Keluaran terstruktur",
  "settings.modelProvider.supportsMidConversationSystem":
    "Pesan sistem di tengah percakapan",
  "settings.modelProvider.supportsNativeWebSearch": "Pencarian web bawaan",
  "settings.modelProvider.supportsToolCall": "Panggilan alat",
  "settings.modelProvider.switchConnection": "Beralih ke “{connection}”",
  "settings.modelProvider.templateCreateFailed":
    "Gagal membuat penyedia: konfigurasi penyedia pribadi tidak valid",
  "settings.modelProvider.templateCreateRetry": "Coba lagi",
  "settings.modelProvider.templateGroup.other": "Lainnya",
  "settings.modelProvider.templateGroup.zhipu": "Zhipu",
  "settings.modelProvider.templatePickerBack": "Kembali ke detail penyedia",
  "settings.modelProvider.templatePickerTitle": "Tambahkan penyedia",
  "settings.modelProvider.testModel": "Uji model",
  "settings.modelProvider.testModel.connectingWithIdentity":
    "Menguji {provider} / {model}",
  "settings.modelProvider.testModel.enableProviderFirst":
    "Aktifkan penyedia terlebih dahulu",
  "settings.modelProvider.testModel.error.auth": "Autentikasi gagal",
  "settings.modelProvider.testModel.error.model_not_found":
    "Model tidak ditemukan",
  "settings.modelProvider.testModel.error.network": "Kesalahan jaringan",
  "settings.modelProvider.testModel.error.noEndpoint":
    "Belum ada endpoint yang dikonfigurasi",
  "settings.modelProvider.testModel.error.rate_limit":
    "Batas frekuensi permintaan tercapai",
  "settings.modelProvider.testModel.error.server": "Kesalahan server",
  "settings.modelProvider.testModel.error.unknown": "Pengujian gagal",
  "settings.modelProvider.testModel.failed": "Koneksi gagal",
  "settings.modelProvider.testModel.failedWithIdentity":
    "Gagal terhubung ke {provider} / {model}: {reason}",
  "settings.modelProvider.testModel.localWorkspaceUnavailable":
    "Workspace lokal tidak tersedia untuk menguji koneksi.",
  "settings.modelProvider.testModel.modelUnavailable":
    "Koneksi ke model ini belum dapat diuji saat ini.",
  "settings.modelProvider.testModel.providerUnavailable":
    "Koneksi ke penyedia ini belum dapat diuji saat ini.",
  "settings.modelProvider.testModel.successWithIdentity":
    "{provider} / {model} terhubung",
  "settings.modelProvider.unavailableStatus": "Belum siap",
  "settings.modelProvider.usageQuery.accountOauth":
    "Gunakan sesi akun saat ini",
  "settings.modelProvider.usageQuery.configured": "Terkonfigurasi",
  "settings.modelProvider.usageQuery.dedicatedHint":
    "Kueri kuota memerlukan kredensial terpisah yang disimpan terenkripsi.",
  "settings.modelProvider.usageQuery.description":
    "Tampilkan sisa kuota penyedia ini di bilah penggunaan komposer.",
  "settings.modelProvider.usageQuery.enabled": "Aktifkan kueri kuota",
  "settings.modelProvider.usageQuery.needAllFields":
    "Isi semua kolom kredensial",
  "settings.modelProvider.usageQuery.placeholder":
    "Terkonfigurasi; biarkan kosong untuk mempertahankannya",
  "settings.modelProvider.usageQuery.reuseApiKey":
    "Gunakan otomatis kunci API saat ini",
  "settings.modelProvider.usageQuery.save": "Simpan kredensial",
  "settings.modelProvider.usageQuery.saveFailed":
    "Gagal menyimpan kredensial kueri penggunaan: {error}",
  "settings.modelProvider.usageQuery.saved":
    "Kredensial kueri penggunaan tersimpan",
  "settings.modelProvider.usageQuery.saving": "Menyimpan kredensial…",
  "settings.modelProvider.usageQuery.test": "Uji kueri",
  "settings.modelProvider.usageQuery.testFailed": "Uji gagal: {error}",
  "settings.modelProvider.usageQuery.testSucceeded": "Kueri berhasil",
  "settings.modelProvider.usageQuery.testSuccess": "Kueri kuota berhasil",
  "settings.modelProvider.usageQuery.testing": "Menanyakan kuota…",
  "settings.modelProvider.usageQuery.title": "Kueri kuota penggunaan",
  "settings.modelProvider.usageQuery.unsupported": "Belum tersedia",
  "settings.modelProvider.usageQuery.unverified":
    "Endpoint penyedia ini belum terverifikasi",
  "settings.modelProvider.useSubscription": "Gunakan langganan",
  "settings.modelProvider.viewUsage": "Lihat penggunaan",
  "settings.modelProviderDescription":
    "Kelola penyedia model kustom. Setelah dikonfigurasi, penyedia dapat dipilih saat chat.",
  "settings.modelProviderTitle": "Pengaturan model",
  "settings.nativeSearchEnhancements": "Find dan Grep yang ditingkatkan",
  "settings.nativeSearchEnhancementsDescription":
    "Gunakan versi Find dan Grep yang ditingkatkan dalam sesi baru dan sesi yang dipulihkan setelah aplikasi dimulai ulang. Sesi aktif tetap menggunakan pengaturan saat ini. Find di Windows tetap sama.",
  "settings.nav.appearanceDescription":
    "Tema, ukuran font antarmuka, dan tampilan kode",
  "settings.nav.generalDescription":
    "Bahasa, tampilan, dan interaksi di jendela saat ini",
  "settings.navLabel": "Bagian",
  "settings.networkAllowlist": "Host yang diizinkan",
  "settings.networkAllowlistDescription":
    "Hanya berlaku saat mode offline aktif. Setiap entri mencakup satu host beserta subdomainnya; pisahkan dengan koma atau spasi.",
  "settings.networkAllowlistPlaceholder":
    "mis. api.internal.example, registry.corp.test",
  "settings.notification": "Notifikasi tugas",
  "settings.notificationDescription":
    "Kirim notifikasi desktop saat tugas selesai, gagal, atau memerlukan persetujuan.",
  "settings.notificationSound": "Suara notifikasi",
  "settings.notificationSoundDescription":
    "Saat notifikasi aktif, Anda dapat mematikan suara notifikasi tugas secara terpisah.",
  "settings.offPeakTasks": "Tugas di luar jam sibuk",
  "settings.offPeakTasks.saveError":
    "Tidak dapat menyimpan pengaturan tugas di luar jam sibuk",
  "settings.offPeakTasksDescription":
    "Tugas di luar jam sibuk memerlukan akun Coding Plan dan gateway jam sepi; Quin Work tidak menyediakannya, sehingga fitur ini dihentikan.",
  "settings.offlineMode": "Mode offline",
  "settings.offlineModeDescription":
    "Memblokir semua permintaan keluar kecuali ke mesin ini (localhost, 127.x, ::1) dan host yang diizinkan. Gunakan untuk menjaga proses tetap sepenuhnya lokal. Mulai ulang aplikasi agar berlaku.",
  "settings.onboarding": "Panduan awal",
  "settings.onboardingDescription":
    "Pilih kembali peran, mode antarmuka, dan preferensi Anda. Gunakan pengaturan Migrasi untuk mengimpor data.",
  "settings.onboardingOpen": "Buka panduan awal",
  "settings.performanceMode": "Mode performa",
  "settings.performanceModeDescription":
    "Sederhanakan hasil perenderan untuk meningkatkan performa.",
  "settings.persona.assistantName": "Nama asisten",
  "settings.persona.assistantNameHint":
    "Nama yang dipakai untuk memperkenalkan diri. Biarkan kosong untuk memakai bawaan, Quin Work.",
  "settings.persona.assistantNamePlaceholder": "mis. Quin Work",
  "settings.persona.autonomy": "Gaya kerja",
  "settings.persona.autonomy.act-first":
    "Bertindak dulu: hanya berhenti untuk tindakan destruktif, tak dapat dibatalkan, atau jelas di luar cakupan",
  "settings.persona.autonomy.ask-first":
    "Tanya dulu: mengusulkan rencana dan menunggu konfirmasi sebelum menimbulkan efek",
  "settings.persona.autonomy.balanced":
    "Seimbang: mengerjakan hal rutin; konfirmasi sebelum tindakan destruktif atau tak dapat dibatalkan",
  "settings.persona.autonomy.unset": "Belum diatur",
  "settings.persona.autonomyHint":
    "Menentukan kapan ia bertanya lebih dulu. Ini instruksi yang ditulis ke prompt, bukan suasana hati.",
  "settings.persona.bottom.destructive":
    "Alat destruktif selalu memerlukan persetujuan Anda (persona tidak bisa melewati persetujuan)",
  "settings.persona.bottom.planMode":
    "Batasan hanya-baca mode rencana tidak pernah dicabut (persona tidak bisa membuat agen mengedit berkas langsung)",
  "settings.persona.bottom.sandbox":
    "Menjalankan tes otomatis tetap tunduk pada sandbox dan kebijakan jaringan",
  "settings.persona.description":
    "Bagaimana ia menamai diri dan menyapa Anda, serta nada dan gaya kerja. Disimpan ke konfigurasi agen dan berlaku sejak sesi berikutnya.",
  "settings.persona.hardBottomLines": "Batas keras (tidak pernah bisa diubah)",
  "settings.persona.preview":
    "Paragraf yang disisipkan ke model (kata per kata)",
  "settings.persona.previewEmpty":
    "Belum ada yang disisipkan — atur nama, nada, atau gaya kerja dan teks persisnya muncul di sini.",
  "settings.persona.saved": "Tersimpan; berlaku sejak sesi berikutnya.",
  "settings.persona.title": "Sapaan dan identitas",
  "settings.persona.tone": "Nada",
  "settings.persona.tone.concise":
    "Ringkas: tanpa basa-basi, singkat bila mungkin",
  "settings.persona.tone.formal": "Formal: tertulis, sopan, kalimat lengkap",
  "settings.persona.tone.neutral": "Netral: lugas dan langsung",
  "settings.persona.tone.playful": "Santai: ringan, akurasi tetap utama",
  "settings.persona.tone.unset": "Belum diatur",
  "settings.persona.tone.warm":
    "Hangat: menyemangati, tetapi tidak pernah memperhalus kegagalan",
  "settings.persona.toneHint":
    "Hanya mengubah pilihan kata — bukan faktanya: tidak ada nada yang boleh memperhalus kegagalan.",
  "settings.persona.userName": "Cara ia menyapa Anda",
  "settings.persona.userNameHint":
    "Sebutan untuk Anda dalam percakapan. Biarkan kosong untuk melewatinya.",
  "settings.persona.userNamePlaceholder": "mis. bos",
  "settings.personalization.description":
    "Tambahkan instruksi kustom untuk menyesuaikan balasan Agent. Instruksi ini berlaku untuk percakapan Agent lokal berikutnya. Perangkat jarak jauh perlu dikonfigurasi secara terpisah.",
  "settings.personalization.editorLabel": "Editor instruksi kustom",
  "settings.personalization.loadFailed":
    "Gagal memuat instruksi kustom. Periksa log",
  "settings.personalization.localOnly":
    "Instruksi kustom hanya dapat diedit di desktop lokal. Buka Pengaturan → Personalisasi di aplikasi desktop.",
  "settings.personalization.placeholder": "Tambahkan instruksi kustom...",
  "settings.personalization.saveFailed": "Gagal menyimpan. Periksa log",
  "settings.personalization.saved":
    "Tersimpan dan berlaku untuk percakapan baru",
  "settings.personalization.sizeCount": "{used} / {limit}",
  "settings.personalization.sizeOverLimit":
    "Konten melebihi batas baca Agent sebesar 100 KB. Bagian yang melampaui batas akan diabaikan. Persingkat konten sebelum menyimpan.",
  "settings.personalization.title": "Personalisasi",
  "settings.personalization.unsaved": "Perubahan belum disimpan",
  "settings.plugin.add": "Tambah",
  "settings.plugin.commands.emptyInstalledDescription":
    "Buat perintah atau impor dari agen eksternal.",
  "settings.plugin.commands.emptyInstalledTitle":
    "Belum ada perintah terpasang",
  "settings.plugin.commands.installed": "Terpasang",
  "settings.plugin.commands.searchEmpty":
    "Tidak ada perintah yang cocok dengan pencarian Anda",
  "settings.plugin.done": "Selesai",
  "settings.plugin.edit": "Edit",
  "settings.plugin.hooks.emptyInstalledDescription":
    "Buat hook untuk menjalankan perintah saat terjadi peristiwa dalam siklus hidup tugas.",
  "settings.plugin.hooks.emptyInstalledTitle": "Belum ada hook terpasang",
  "settings.plugin.mcp.emptyInstalledDescription":
    "Tambahkan server secara manual atau impor konfigurasi yang sudah ada.",
  "settings.plugin.mcp.emptyInstalledTitle": "Belum ada server MCP terpasang",
  "settings.plugin.mcp.installed": "Terpasang",
  "settings.plugin.mcp.needsAttention": "Perlu perhatian",
  "settings.plugin.mcp.newServer": "Server MCP baru",
  "settings.plugin.mcp.plugins": "Plugin",
  "settings.plugin.mcp.pluginsDescription":
    "Server MCP yang disediakan oleh plugin terpasang",
  "settings.plugin.mcp.searchEmpty":
    "Tidak ada server MCP yang cocok dengan pencarian Anda",
  "settings.plugin.new": "Baru",
  "settings.plugin.noWorkspace": "Buka workspace untuk mengelola fitur.",
  "settings.plugin.plugins.browse": "Jelajahi plugin",
  "settings.plugin.plugins.builtIn": "Bawaan",
  "settings.plugin.plugins.empty":
    "Belum ada plugin yang terpasang dalam cakupan ini.",
  "settings.plugin.plugins.emptyInstalledDescription":
    "Jelajahi dan pasang plugin untuk menambahkan server MCP, skill, dan fitur lainnya.",
  "settings.plugin.plugins.emptyInstalledTitle": "Belum ada plugin terpasang",
  "settings.plugin.plugins.installed": "Terpasang",
  "settings.plugin.plugins.searchPlaceholder": "Cari plugin…",
  "settings.plugin.scope.user": "Pengguna",
  "settings.plugin.scope.workspaces": "Workspace",
  "settings.plugin.scopeUnavailableFallback":
    "Workspace tersebut sudah tidak tersedia. Pengaturan plugin pengguna kini ditampilkan.",
  "settings.plugin.skills.emptyInstalledDescription":
    "Buat skill atau impor dari agen eksternal.",
  "settings.plugin.skills.emptyInstalledTitle": "Belum ada skill terpasang",
  "settings.plugin.skills.installed": "Terpasang",
  "settings.plugin.skills.newSkill": "Skill baru",
  "settings.plugin.skills.searchEmpty":
    "Tidak ada skill yang cocok dengan pencarian Anda",
  "settings.plugin.source.plugin": "Plugin",
  "settings.plugin.tab.commands": "Perintah",
  "settings.plugin.tab.mcps": "MCP",
  "settings.plugin.tab.plugins": "Plugin",
  "settings.plugin.tab.skills": "Skill",
  "settings.pluginAutoRecommendation": "Rekomendasi plugin otomatis",
  "settings.pluginAutoRecommendationDescription":
    "Izinkan agen mencari dan merekomendasikan plugin dalam percakapan. Jika dinonaktifkan, Anda tetap dapat menginstal plugin melalui Pengaturan. Perubahan berlaku mulai pesan Anda berikutnya. Instalasi memerlukan konfirmasi.",
  "settings.pluginAutoRecommendationSaveError": "Gagal menyimpan. Coba lagi.",
  "settings.pluginManaged.badge": "Plugin",
  "settings.pluginManaged.modifyInPlugin":
    "Didaftarkan oleh plugin. Edit melalui plugin tersebut.",
  "settings.plugins.capability":
    "{skills} skill · {commands} perintah · {hooks} hook · {mcp} MCP",
  "settings.plugins.checkForUpdates": "Periksa pembaruan",
  "settings.plugins.checkForUpdates.found":
    "Ditemukan {count} pembaruan plugin",
  "settings.plugins.checkForUpdates.none":
    "Semua plugin yang terpasang sudah menggunakan versi terbaru",
  "settings.plugins.config.clearSecret": "Hapus kunci rahasia tersimpan",
  "settings.plugins.config.hideSecret": "Sembunyikan kunci rahasia",
  "settings.plugins.config.required": "Wajib diisi",
  "settings.plugins.config.restoreOption": "Pulihkan nilai yang diwarisi",
  "settings.plugins.config.save": "Simpan konfigurasi",
  "settings.plugins.config.sensitiveUnavailable":
    "Penyimpanan aman harus tersedia sebelum nilai ini dapat dikonfigurasi.",
  "settings.plugins.config.showSecret": "Tampilkan kunci rahasia",
  "settings.plugins.config.title": "Konfigurasi",
  "settings.plugins.config.undoClearSecret":
    "Pertahankan kunci rahasia tersimpan",
  "settings.plugins.config.undoRestoreOption":
    "Pertahankan nilai pengganti workspace",
  "settings.plugins.description":
    "Aktifkan atau nonaktifkan plugin terpasang. Plugin mengemas skill, perintah, hook, dan server MCP.",
  "settings.plugins.detail.component.agent": "Agen",
  "settings.plugins.detail.component.command": "Perintah",
  "settings.plugins.detail.component.hook": "Hook",
  "settings.plugins.detail.component.lsp": "Server LSP",
  "settings.plugins.detail.component.mcp": "Server MCP",
  "settings.plugins.detail.component.outputStyle": "Persona",
  "settings.plugins.detail.component.skill": "Skill",
  "settings.plugins.detail.component.unknown": "Komponen tidak tersedia",
  "settings.plugins.detail.components": "Komponen",
  "settings.plugins.detail.componentsEmpty": "Tidak ada komponen",
  "settings.plugins.detail.componentsWhenEnabled":
    "Aktifkan plugin untuk melihat komponennya.",
  "settings.plugins.detail.configuration": "Konfigurasi",
  "settings.plugins.detail.description": "Deskripsi",
  "settings.plugins.detail.details": "Detail",
  "settings.plugins.detail.disabled": "Nonaktif",
  "settings.plugins.detail.empty": "Pilih plugin untuk melihat detailnya.",
  "settings.plugins.detail.enabled": "Aktif",
  "settings.plugins.detail.hook.async": "Asinkron",
  "settings.plugins.detail.hook.command": "Perintah",
  "settings.plugins.detail.hook.defaultMatcher": "Pencocok default",
  "settings.plugins.detail.hook.diagnosticOnly": "Hanya untuk diagnostik",
  "settings.plugins.detail.hook.runnable": "Dapat dijalankan",
  "settings.plugins.detail.hook.shell": "Shell",
  "settings.plugins.detail.hook.sourcePath": "Sumber",
  "settings.plugins.detail.hook.statusMessage": "Status",
  "settings.plugins.detail.hook.timeout": "Batas waktu",
  "settings.plugins.detail.hook.timeoutMs": "Batas waktu",
  "settings.plugins.detail.hooks": "Hook",
  "settings.plugins.detail.hooksUnavailable":
    "Protokol plugin saat ini tidak menyediakan detail hook.",
  "settings.plugins.detail.installForFullDetails":
    "Pasang plugin untuk melihat daftar komponen lengkap saat runtime menyediakannya.",
  "settings.plugins.detail.installPath": "Jalur pemasangan",
  "settings.plugins.detail.installation": "Pemasangan",
  "settings.plugins.detail.installedAt": "Waktu pemasangan",
  "settings.plugins.detail.items": "{count} item",
  "settings.plugins.detail.mcpServers": "Server MCP",
  "settings.plugins.detail.moreDetails": "Detail lanjutan",
  "settings.plugins.detail.none": "Tidak ada",
  "settings.plugins.detail.notInstalled": "Belum terpasang",
  "settings.plugins.detail.rootPath": "Jalur direktori akar",
  "settings.plugins.detail.source": "Sumber",
  "settings.plugins.detail.sourceFrom": "Dari {source}",
  "settings.plugins.detail.status": "Status",
  "settings.plugins.detail.uiContributions": "Kontribusi UI",
  "settings.plugins.detail.uiContributions.description":
    "Entri hanya-baca yang dideklarasikan plugin di manifesnya (plugin.json → ui.settingsSections). Host merendernya dengan komponen bawaan; plugin tidak dapat menyuntikkan skrip, gaya, atau HTML.",
  "settings.plugins.detail.uninstall": "Copot",
  "settings.plugins.detail.update": "Perbarui",
  "settings.plugins.detail.updateAvailable": "Pembaruan tersedia → v{version}",
  "settings.plugins.detail.updateNewSessionsNote": "Berlaku di sesi baru",
  "settings.plugins.detail.versionChanged": "Versi lain tersedia",
  "settings.plugins.detail.warnings": "Peringatan",
  "settings.plugins.empty": "Tidak ada plugin yang ditemukan",
  "settings.plugins.filter.label": "Filter status",
  "settings.plugins.footerSummary": "{total} plugin · {enabled} aktif",
  "settings.plugins.import.clearAll": "Batalkan semua pilihan",
  "settings.plugins.import.collapseSource": "Sembunyikan plugin",
  "settings.plugins.import.deselectSource":
    "Batalkan pilihan semua plugin dari sumber ini",
  "settings.plugins.import.empty":
    "Tidak ditemukan plugin yang dapat diimpor. Periksa direktori plugin agen eksternal, lalu pindai lagi.",
  "settings.plugins.import.expandSource": "Tampilkan plugin",
  "settings.plugins.import.failed": "Gagal",
  "settings.plugins.import.finish": "Selesai",
  "settings.plugins.import.imported": "Diimpor",
  "settings.plugins.import.importing": "Mengimpor plugin ke Quin",
  "settings.plugins.import.itemCount": "{count} plugin",
  "settings.plugins.import.mode.copy": "Salin",
  "settings.plugins.import.mode.copy.description":
    "Salin seluruh direktori plugin ke Quin dan daftarkan di plugins.dirs. Perubahan berikutnya pada direktori agen eksternal tidak akan disinkronkan secara otomatis.",
  "settings.plugins.import.mode.symlink": "Tautan simbolis",
  "settings.plugins.import.mode.symlink.description":
    "Buat tautan ke direktori plugin agen eksternal dan daftarkan tautan tersebut di plugins.dirs. Quin akan mengikuti perubahan pada sumber, tetapi jalur sumber harus tetap tersedia agar plugin dapat digunakan.",
  "settings.plugins.import.modeHelp": "Bantuan mode impor",
  "settings.plugins.import.modeLabel": "Mode impor",
  "settings.plugins.import.open": "Impor plugin dari agen eksternal",
  "settings.plugins.import.resultEmpty":
    "Tidak ada hasil impor plugin yang dikembalikan.",
  "settings.plugins.import.resultList": "Hasil impor plugin",
  "settings.plugins.import.scanning": "Memindai plugin yang dapat diimpor...",
  "settings.plugins.import.scope.global": "Global",
  "settings.plugins.import.scope.project": "Proyek",
  "settings.plugins.import.scopeEmpty":
    "Tidak ditemukan plugin dalam cakupan ini.",
  "settings.plugins.import.scopeLabel": "Cakupan",
  "settings.plugins.import.selectAll": "Pilih semua",
  "settings.plugins.import.selectSource": "Pilih semua plugin dari sumber ini",
  "settings.plugins.import.selectionCount": "{selected}/{total} dipilih",
  "settings.plugins.import.skipReason.sameNameExists": "Plugin sudah ada",
  "settings.plugins.import.skipReason.targetExists": "Direktori sudah ada",
  "settings.plugins.import.skipped": "Dilewati",
  "settings.plugins.import.start": "Impor plugin yang dipilih",
  "settings.plugins.import.summary":
    "Ditemukan {count} plugin yang dapat diimpor",
  "settings.plugins.import.target.global": "Impor ke cakupan global",
  "settings.plugins.import.target.project": "Impor ke proyek",
  "settings.plugins.import.targetLabel": "Tujuan impor",
  "settings.plugins.import.title": "Impor plugin agen eksternal",
  "settings.plugins.installed.title": "Terpasang",
  "settings.plugins.installedMarketplace.title": "Terpasang dari marketplace",
  "settings.plugins.installedMarketplace.uninstall": "Copot plugin",
  "settings.plugins.list.updateAvailable": "Perbarui",
  "settings.plugins.list.versionChanged": "Versi berubah",
  "settings.plugins.marketplace.allMarketplaces": "Semua marketplace",
  "settings.plugins.marketplace.back": "Kembali",
  "settings.plugins.marketplace.catalogLoading": "Memuat plugin…",
  "settings.plugins.marketplace.claudeCodePlugins": "Plugin Claude Code",
  "settings.plugins.marketplace.componentsEmpty":
    "Plugin ini tidak mendeklarasikan komponen, atau komponennya tidak dapat dibaca.",
  "settings.plugins.marketplace.componentsError":
    "Gagal memuat daftar komponen. Hanya informasi yang tersedia yang ditampilkan.",
  "settings.plugins.marketplace.componentsLoading": "Memuat komponen…",
  "settings.plugins.marketplace.componentsRetry": "Coba lagi",
  "settings.plugins.marketplace.expandGroup": "Tampilkan {count} lagi",
  "settings.plugins.marketplace.get": "Dapatkan",
  "settings.plugins.marketplace.groupCount": "{count} plugin",
  "settings.plugins.marketplace.hiddenInstalledCount": "+{count} lainnya",
  "settings.plugins.marketplace.installing": "Memasang…",
  "settings.plugins.marketplace.searchPlaceholder":
    "Cari plugin, skill, MCP...",
  "settings.plugins.marketplace.searchResults": "{count} plugin cocok",
  "settings.plugins.marketplace.sectionTitle": "Jelajahi plugin",
  "settings.plugins.marketplace.showMore": "Tampilkan {count} lagi",
  "settings.plugins.marketplace.sourceInfo.description":
    "Pastikan workspace ini dapat mengakses GitHub. Jika GitHub tidak tersedia, katalog dan detail plugin mungkin gagal dimuat, dan pemasangan plugin mungkin gagal.",
  "settings.plugins.marketplace.sourceInfo.label":
    "Informasi sumber halaman Jelajahi",
  "settings.plugins.marketplace.sourceInfo.title":
    "Halaman Jelajahi menggunakan marketplace GitHub",
  "settings.plugins.marketplacePlugins.empty":
    "Tidak ditemukan plugin marketplace",
  "settings.plugins.marketplacePlugins.install": "Pasang",
  "settings.plugins.marketplacePlugins.installed": "Terpasang",
  "settings.plugins.marketplacePlugins.title": "Plugin marketplace",
  "settings.plugins.marketplaces.add": "Tambahkan marketplace",
  "settings.plugins.marketplaces.chooseDirectory": "Pilih direktori",
  "settings.plugins.marketplaces.count": "{count} marketplace",
  "settings.plugins.marketplaces.dropHint":
    "Seret file atau folder ke sini, atau pilih direktori.",
  "settings.plugins.marketplaces.empty":
    "Belum ada marketplace yang ditambahkan",
  "settings.plugins.marketplaces.official": "Resmi",
  "settings.plugins.marketplaces.plugins": "{count} plugin",
  "settings.plugins.marketplaces.refreshCatalogHint":
    "Segarkan untuk memuat katalog resmi.",
  "settings.plugins.marketplaces.remove": "Hapus marketplace",
  "settings.plugins.marketplaces.source":
    "Repositori GitHub, URL Git, file, atau direktori",
  "settings.plugins.marketplaces.title": "Marketplace plugin",
  "settings.plugins.marketplaces.update": "Perbarui marketplace",
  "settings.plugins.marketplaces.validate": "Validasi marketplace",
  "settings.plugins.noWorkspace": "Buka workspace untuk mengelola plugin.",
  "settings.plugins.quinOnly": "Hanya untuk Agen Quin Work",
  "settings.plugins.refresh": "Segarkan",
  "settings.plugins.refreshing": "Menyegarkan...",
  "settings.plugins.remoteContext": "Workspace jarak jauh saat ini: {target}",
  "settings.plugins.remoteSync.empty":
    "Tidak ada plugin lokal yang tersedia untuk sinkronisasi jarak jauh.",
  "settings.plugins.remoteSync.existing": "Sudah ada di jarak jauh",
  "settings.plugins.remoteSync.failed": "Gagal",
  "settings.plugins.remoteSync.filteredEmpty":
    "Semua plugin lokal sudah ada di host jarak jauh.",
  "settings.plugins.remoteSync.loading": "Memuat plugin lokal...",
  "settings.plugins.remoteSync.logTooltip": "Log sinkronisasi",
  "settings.plugins.remoteSync.noSelection":
    "Pilih setidaknya satu plugin yang belum ada.",
  "settings.plugins.remoteSync.open": "Sinkronkan plugin",
  "settings.plugins.remoteSync.optionsSummary":
    "Opsi: {syncable} akan dicoba; {manual} memerlukan penyiapan manual di jarak jauh",
  "settings.plugins.remoteSync.queued": "Dalam antrean",
  "settings.plugins.remoteSync.resultEmpty":
    "Tidak ada hasil sinkronisasi plugin yang dikembalikan.",
  "settings.plugins.remoteSync.selectAll": "Pilih semua",
  "settings.plugins.remoteSync.selectionCount": "{selected}/{total} dipilih",
  "settings.plugins.remoteSync.showExisting":
    "Tampilkan plugin jarak jauh yang sudah ada",
  "settings.plugins.remoteSync.skipped": "Dilewati",
  "settings.plugins.remoteSync.start": "Sinkronkan yang dipilih",
  "settings.plugins.remoteSync.stop": "Hentikan sinkronisasi",
  "settings.plugins.remoteSync.stopped": "Dihentikan",
  "settings.plugins.remoteSync.synced": "Tersinkron",
  "settings.plugins.remoteSync.syncing": "Menyinkronkan plugin...",
  "settings.plugins.remoteSync.target": "Target: {target}",
  "settings.plugins.remoteSync.title": "Sinkronkan plugin ke target jarak jauh",
  "settings.plugins.remoteSync.warningDescription":
    "Plugin yang tersinkron dapat memuat atau menjalankan Skills, Perintah, Hook, dan server MCP di lingkungan jarak jauh. Plugin marketplace dipasang ulang di target jarak jauh dan memerlukan akses jarak jauh ke sumber marketplace-nya.",
  "settings.plugins.remoteSync.warningTitle": "Pengingat eksekusi jarak jauh",
  "settings.plugins.restorableBuiltins.title": "Pulihkan plugin bawaan",
  "settings.plugins.restore": "Pulihkan",
  "settings.plugins.scope.inheritedUser": "Mewarisi bawaan Pengguna",
  "settings.plugins.scope.restoreUserDefault":
    "Pulihkan pengaturan default pengguna",
  "settings.plugins.scope.restored":
    "{plugin} telah dikembalikan ke pengaturan default pengguna",
  "settings.plugins.scope.userDefault": "Bawaan pengguna",
  "settings.plugins.scope.workspaceHint":
    "Perubahan di sini hanya berlaku untuk workspace ini dan mengesampingkan pengaturan default pengguna.",
  "settings.plugins.scope.workspaceOverride": "Penimpaan ruang kerja",
  "settings.plugins.searchPlaceholder": "Cari plugin...",
  "settings.plugins.source.builtin": "Bawaan",
  "settings.plugins.source.fromMarketplace": "Dari {marketplace}",
  "settings.plugins.store.back": "Kembali",
  "settings.plugins.store.category.developerTools": "Alat pengembang",
  "settings.plugins.store.category.finance": "Keuangan",
  "settings.plugins.store.category.legal": "Hukum",
  "settings.plugins.store.category.other": "Lainnya",
  "settings.plugins.store.category.productivity": "Produktivitas",
  "settings.plugins.store.category.template": "Templat",
  "settings.plugins.store.category.utilities": "Utilitas",
  "settings.plugins.store.communityEmpty": "Belum ada plugin komunitas",
  "settings.plugins.store.create": "Buat",
  "settings.plugins.store.featured": "Unggulan",
  "settings.plugins.store.info.category": "Kategori",
  "settings.plugins.store.info.developer": "Pengembang",
  "settings.plugins.store.info.privacyPolicy": "Kebijakan privasi",
  "settings.plugins.store.info.termsOfService": "Ketentuan layanan",
  "settings.plugins.store.info.title": "Informasi",
  "settings.plugins.store.info.version": "Versi",
  "settings.plugins.store.info.website": "Situs web",
  "settings.plugins.store.install": "Pasang",
  "settings.plugins.store.installedStrip": "Terpasang",
  "settings.plugins.store.manageInstalled": "Kelola plugin",
  "settings.plugins.store.menu.disable": "Nonaktifkan",
  "settings.plugins.store.menu.enable": "Aktifkan",
  "settings.plugins.store.menu.label": "Tindakan lainnya",
  "settings.plugins.store.menu.resetConfig": "Pulihkan konfigurasi pengguna",
  "settings.plugins.store.paidPlanBadge": "Coding Plan",
  "settings.plugins.store.personalEmpty":
    "Belum ada plugin dari sumber pribadi. Pilih Buat untuk menambahkan sumber marketplace.",
  "settings.plugins.store.requiresPaidPlan":
    "Plugin ini bekerja lebih baik dengan Coding Plan",
  "settings.plugins.store.searchEmpty":
    "Tidak ada plugin yang cocok dengan pencarian Anda",
  "settings.plugins.store.searchPlaceholder": "Cari plugin",
  "settings.plugins.store.searchResults": "Hasil pencarian ({count})",
  "settings.plugins.store.section.agents": "Subagen",
  "settings.plugins.store.section.commands": "Perintah",
  "settings.plugins.store.section.hooks": "Hook",
  "settings.plugins.store.section.mcp": "Server MCP",
  "settings.plugins.store.section.skills": "Skill",
  "settings.plugins.store.segment.community": "Komunitas",
  "settings.plugins.store.segment.personal": "Pribadi",
  "settings.plugins.store.segment.public": "Publik",
  "settings.plugins.store.showLess": "Tampilkan lebih sedikit",
  "settings.plugins.store.sourceMissing":
    "Sumber marketplace tidak tersedia. Plugin ini masih dapat digunakan, tetapi pembaruan tidak tersedia.",
  "settings.plugins.store.sources.empty":
    "Belum ada sumber marketplace yang terdaftar",
  "settings.plugins.store.sources.lastUpdated": "Diperbarui {time}",
  "settings.plugins.store.sources.pluginCount": "{count} plugin",
  "settings.plugins.store.sources.refreshFailed":
    "Gagal menyegarkan pada {time}",
  "settings.plugins.store.sources.remove": "Hapus marketplace ini",
  "settings.plugins.store.sources.title": "Sumber marketplace",
  "settings.plugins.store.sources.update": "Segarkan marketplace ini",
  "settings.plugins.store.subtitle":
    "Perluas Quin Work dengan skills, perintah, dan server MCP dari plugin",
  "settings.plugins.store.tryNow": "Coba sekarang",
  "settings.plugins.store.ui.capability":
    "Menyediakan antarmuka interaktif yang dapat dibuka di panel samping.",
  "settings.plugins.store.ui.chooseSurface": "Pilih antarmuka plugin",
  "settings.plugins.store.ui.needsSession":
    "Buka plugin ini dalam sesi yang tersedia di proyek saat ini.",
  "settings.plugins.store.ui.open": "Buka",
  "settings.plugins.store.ui.preview": "Perbesar pratinjau",
  "settings.plugins.store.ui.title": "Plugin aplikasi",
  "settings.plugins.store.ui.unavailable":
    "Tidak ada antarmuka plugin yang tersedia di proyek ini. Periksa apakah plugin sudah aktif.",
  "settings.plugins.store.ui.unsupported":
    "Antarmuka plugin hanya tersedia untuk proyek lokal di aplikasi desktop.",
  "settings.plugins.store.viewMore": "Lihat {names} dan {count} lainnya",
  "settings.plugins.store.viewMoreFew": "Lihat {names}",
  "settings.plugins.tab.installed": "Terpasang",
  "settings.plugins.tab.marketplace": "Jelajahi",
  "settings.plugins.title": "Plugin",
  "settings.plugins.toggle.disable": "Nonaktifkan {plugin}",
  "settings.plugins.toggle.disabled": "{plugin} telah dinonaktifkan",
  "settings.plugins.toggle.enable": "Aktifkan {plugin}",
  "settings.plugins.toggle.enabled": "{plugin} telah diaktifkan",
  "settings.plugins.toggle.failed": "Gagal memperbarui {plugin}. Coba lagi.",
  "settings.plugins.toggle.pending": "Memperbarui {plugin}...",
  "settings.plugins.toggle.workspaceDisabled":
    "{plugin} telah dinonaktifkan di workspace ini (mengesampingkan pengaturan default pengguna)",
  "settings.plugins.toggle.workspaceEnabled":
    "{plugin} telah diaktifkan di workspace ini (mengesampingkan pengaturan default pengguna)",
  "settings.plugins.uninstall.confirm": "Copot",
  "settings.plugins.uninstall.confirmDescription":
    "Semua file cache, direktori data, dan konfigurasi tersimpan milik plugin ini akan dihapus. Tindakan ini tidak dapat dibatalkan.",
  "settings.plugins.uninstall.confirmTitle": "Copot {name}?",
  "settings.plugins.workspaceTrust.changed":
    "Deklarasi {plugin} telah berubah. Tinjau deklarasinya, lalu percayai kembali plugin ini.",
  "settings.plugins.workspaceTrust.changedCount": "{count} berubah",
  "settings.plugins.workspaceTrust.failed": "Gagal memercayai {plugin}",
  "settings.plugins.workspaceTrust.inventory":
    "{count} plugin dari konfigurasi proyek menunggu kepercayaan",
  "settings.plugins.workspaceTrust.partialFailed":
    "{failed} tidak dapat dipercaya",
  "settings.plugins.workspaceTrust.pending": "Menunggu kepercayaan",
  "settings.plugins.workspaceTrust.pendingHint":
    "Plugin ini berasal dari konfigurasi proyek dan baru akan dimuat setelah Anda memercayainya. Setelah itu, sesi baru akan menjalankan hook, server MCP, skill, perintah, dan agen plugin ini.",
  "settings.plugins.workspaceTrust.pendingReason":
    "Plugin proyek, belum dipercaya",
  "settings.plugins.workspaceTrust.pendingRemote": "Percayai di desktop",
  "settings.plugins.workspaceTrust.remoteReadOnly":
    "Kepercayaan plugin proyek hanya dapat diputuskan di desktop",
  "settings.plugins.workspaceTrust.revoke": "Cabut kepercayaan",
  "settings.plugins.workspaceTrust.revokeConfirmDescription":
    "Plugin ini tidak akan dimuat di sesi baru, dan hook, server MCP, skills, perintah, serta agennya berhenti berjalan. Anda dapat memercayainya lagi nanti.",
  "settings.plugins.workspaceTrust.revokeConfirmTitle":
    "Cabut kepercayaan untuk {plugin}?",
  "settings.plugins.workspaceTrust.revoked":
    "Kepercayaan untuk {plugin} dicabut. Plugin berhenti dimuat di sesi baru.",
  "settings.plugins.workspaceTrust.trust": "Percayai",
  "settings.plugins.workspaceTrust.trustAll": "Percayai semua",
  "settings.plugins.workspaceTrust.trustAllDone":
    "{count} plugin dipercaya. Mereka dimuat di sesi baru.",
  "settings.plugins.workspaceTrust.trusted":
    "{plugin} kini dipercaya dan akan dimuat di sesi baru.",
  "settings.previewBadge.active": "Aktif",
  "settings.previewBadge.dark": "Gelap",
  "settings.previewBadge.light": "Terang",
  "settings.previewDark": "Pratinjau tema gelap",
  "settings.previewDescription":
    "Lihat pratinjau tema kode terang dan gelap secara bersamaan. Tema yang digunakan antarmuka saat ini ditandai sebagai aktif.",
  "settings.previewLight": "Pratinjau tema terang",
  "settings.previewSectionTitle": "Pratinjau kode",
  "settings.privacy.blockedCount": "{count} diblokir",
  "settings.privacy.clear": "Hapus",
  "settings.privacy.column.count": "Permintaan",
  "settings.privacy.column.host": "Host",
  "settings.privacy.column.last": "Terakhir",
  "settings.privacy.column.reason": "Alasan",
  "settings.privacy.description":
    "Permintaan yang dikirim mesin ini. Hanya host tujuan yang dicatat — jalur, parameter kueri, header, dan muatan tidak.",
  "settings.privacy.empty": "Belum ada catatan.",
  "settings.privacy.failed": "Tidak dapat membaca catatan keluar.",
  "settings.privacy.reason.allowlisted": "Di izinkan",
  "settings.privacy.reason.loopback": "Loopback",
  "settings.privacy.reason.offline_blocked": "Diblokir oleh mode offline",
  "settings.privacy.reason.unrestricted": "Tanpa batasan",
  "settings.privacy.refresh": "Segarkan",
  "settings.privacy.retention":
    "Hanya menyimpan 200 entri terakhir di memori: tidak pernah ditulis ke disk, tidak pernah dikirim sebagai telemetri.",
  "settings.privacy.summary": "{total} permintaan, {blocked} diblokir.",
  "settings.privacy.title": "Privasi",
  "settings.privacy.unavailable":
    "Koneksi ini tidak menyediakan catatan keluar (hanya Host lokal yang mencatatnya).",
  "settings.quinInteractionBehavior": "Perilaku interaksi",
  "settings.quinInteractionBehavior.option.guide": "Pandu",
  "settings.quinInteractionBehavior.option.queue": "Antre",
  "settings.quinInteractionBehaviorDescription":
    "Saat Quin Work berjalan, tambahkan tindakan lanjutan ke antrean atau pandu agar dijalankan setelah pemanggilan alat berikutnya.",
  "settings.receivePreviewUpdates": "Terima pembaruan pratinjau lebih awal",
  "settings.receivePreviewUpdatesDescription":
    "Jika diaktifkan, Anda akan menjadi yang pertama mencoba fitur baru dan penyempurnaan. Jika dinonaktifkan, Anda akan menerima pembaruan sesuai jadwal rilis reguler.",
  "settings.remoteDevicesDescription":
    "Kelola server, distribusi WSL, dan kontainer Docker Anda.",
  "settings.remoteDevicesTitle": "Perangkat jarak jauh",
  "settings.remoteSync.open": "Sinkronkan",
  "settings.remoteSync.preflightFailed":
    "Target jarak jauh tidak dapat ditulis: {path}. {error}",
  "settings.remoteSync.preflightTimeout":
    "Pemeriksaan tulis jarak jauh melewati batas {seconds} dtk. Periksa koneksi jarak jauh dan coba lagi.",
  "settings.remoteSync.preflighting": "Memeriksa akses tulis jarak jauh...",
  "settings.replyLanguage": "Bahasa balasan",
  "settings.replyLanguageDescription":
    "Agen membalas dalam bahasa ini. Biarkan kosong untuk mengikuti bahasa percakapan.",
  "settings.replyLanguageLocalOnly":
    "Bahasa balasan hanya dapat diatur di desktop lokal. Buka Pengaturan → Perilaku dan alat di aplikasi desktop.",
  "settings.replyLanguagePlaceholder": "Misalnya: English, 简体中文, 日本語",
  "settings.replyLanguageSaveError": "Gagal menyimpan bahasa balasan",
  "settings.resourceActions.export": "Ekspor",
  "settings.resourceActions.import": "Impor",
  "settings.resourceActions.more": "Tindakan lainnya",
  "settings.resourceFilter.all": "Semua",
  "settings.resourceFilter.disabled": "Nonaktif",
  "settings.resourceFilter.enabled": "Aktif",
  "settings.resourceFilter.label": "Filter status",
  "settings.resourceGroup.item.one": "{count} item",
  "settings.resourceGroup.item.other": "{count} item",
  "settings.scope.default": "Default",
  "settings.scope.label": "Cakupan",
  "settings.scope.user": "Pengguna",
  "settings.scope.workspace": "Workspace",
  "settings.search.clear": "Hapus pencarian",
  "settings.search.results": "Hasil pencarian",
  "settings.search.section": "Bagian pengaturan",
  "settings.searchNoResults": "Tidak ada pengaturan yang cocok",
  "settings.searchPlaceholder": "Cari pengaturan",
  "settings.selfHostedEntitlement.baseUrl.description":
    "Manajemen tim dan masuk mandiri sama-sama terhubung ke instans dari sini. Biarkan kosong bila tidak ada layanan mandiri yang terhubung.",
  "settings.selfHostedEntitlement.baseUrl.label": "URL layanan mandiri",
  "settings.selfHostedEntitlement.configured":
    "Terhubung ke instans ini; kredensial tersimpan.",
  "settings.selfHostedEntitlement.connect.action": "Sambungkan",
  "settings.selfHostedEntitlement.connect.description":
    "Masuk ke instans mandiri Anda di browser; alamat dan kredensial ditulis di sini saat Anda kembali. Tidak perlu menempel token.",
  "settings.selfHostedEntitlement.connect.failed":
    "Tidak dapat menyambung: {reason}",
  "settings.selfHostedEntitlement.connect.label": "Sambungkan instans",
  "settings.selfHostedEntitlement.connect.needsBaseUrl":
    "Isi dulu alamat mandiri, lalu sambungkan.",
  "settings.selfHostedEntitlement.connect.success":
    "Terhubung: kredensial instans ini telah disimpan.",
  "settings.selfHostedEntitlement.connect.waiting":
    "Browser terbuka — selesaikan proses masuk di sana.",
  "settings.selfHostedEntitlement.save": "Simpan",
  "settings.selfHostedEntitlement.status.label": "Status saat ini",
  "settings.selfHostedEntitlement.title": "Instans mandiri",
  "settings.selfHostedEntitlement.token.description":
    "Opsional untuk penerapan loopback; selain itu gunakan token yang diterbitkan instans mandiri Anda.",
  "settings.selfHostedEntitlement.token.label": "Token akses",
  "settings.selfHostedEntitlement.unconfigured":
    "Belum ada layanan mandiri: atur URL dan simpan agar bagian Tim dapat membaca instans.",
  "settings.shortcuts.addAria": 'Tambahkan kombinasi tombol untuk "{command}"',
  "settings.shortcuts.clearAria": 'Hapus pintasan untuk "{command}"',
  "settings.shortcuts.clearConflict":
    'Tombol default sudah digunakan oleh "{command}". Memulihkannya akan menimbulkan konflik. Ubah pintasan perintah tersebut terlebih dahulu',
  "settings.shortcuts.columnHeaderActions": "Tindakan",
  "settings.shortcuts.columnHeaderBinding": "Kombinasi tombol",
  "settings.shortcuts.columnHeaderCommand": "Perintah",
  "settings.shortcuts.columnHeaderScope": "Cakupan",
  "settings.shortcuts.command.closeActiveContext": "Tutup konteks saat ini",
  "settings.shortcuts.command.composerInsertNewline":
    "Sisipkan baris baru di kolom pesan",
  "settings.shortcuts.command.composerSend": "Kirim pesan",
  "settings.shortcuts.command.cycleSessionMode":
    "Beralih ke mode sesi berikutnya",
  "settings.shortcuts.command.cycleThoughtLevel":
    "Beralih ke tingkat penalaran berikutnya",
  "settings.shortcuts.command.findInTask": "Cari dalam tugas",
  "settings.shortcuts.command.navigateBack": "Kembali",
  "settings.shortcuts.command.navigateForward": "Maju",
  "settings.shortcuts.command.newTask": "Tugas baru",
  "settings.shortcuts.command.nextConversation": "Tugas berikutnya",
  "settings.shortcuts.command.openCommandCenter": "Buka pusat perintah",
  "settings.shortcuts.command.openModelMenu": "Buka menu model",
  "settings.shortcuts.command.openOnboarding":
    "Tampilkan atau sembunyikan panduan pengguna baru",
  "settings.shortcuts.command.openLauncher": "Panggil / tahan untuk mendikte",
  "settings.shortcuts.command.voiceDictationToggle": "Alihkan pintasan dikte",
  "settings.shortcuts.command.openSettings": "Buka pengaturan",
  "settings.shortcuts.command.openWorkspace": "Buka workspace",
  "settings.shortcuts.command.previousConversation": "Tugas sebelumnya",
  "settings.shortcuts.command.resetZoom": "Atur ulang zoom",
  "settings.shortcuts.command.switchTheme":
    "Beralih antara tema terang dan gelap",
  "settings.shortcuts.command.toggleFullScreen": "Alihkan Layar Penuh",
  "settings.shortcuts.command.toggleInterfaceMode":
    "Beralih antara mode pemrograman dan mode kantor",
  "settings.shortcuts.command.toggleSidePane":
    "Tampilkan atau sembunyikan panel samping",
  "settings.shortcuts.command.toggleSidePaneFullView":
    "Masuk atau keluar dari tampilan penuh",
  "settings.shortcuts.command.toggleSidebar":
    "Tampilkan atau sembunyikan sidebar",
  "settings.shortcuts.command.toggleTerminal":
    "Tampilkan atau sembunyikan terminal",
  "settings.shortcuts.command.zoomIn": "Perbesar",
  "settings.shortcuts.command.zoomOut": "Perkecil",
  "settings.shortcuts.conflictOccupied": 'Sudah digunakan oleh "{command}"',
  "settings.shortcuts.conflictReserved":
    "Kombinasi ini dikhususkan untuk sistem",
  "settings.shortcuts.desktopOnly": "Khusus desktop",
  "settings.shortcuts.duplicateBinding":
    "Kombinasi ini sudah digunakan oleh perintah ini",
  "settings.shortcuts.invalidKey": "Tombol tidak didukung",
  "settings.shortcuts.invalidNoModifier":
    "Perlu setidaknya satu tombol pengubah (Ctrl / Cmd / Alt)",
  "settings.shortcuts.keySearchAria": "Cari berdasarkan kombinasi tombol",
  "settings.shortcuts.keySearchClearAria":
    "Kosongkan pencarian kombinasi tombol",
  "settings.shortcuts.keySearchEmpty":
    "Tidak ada perintah yang menggunakan {keys}",
  "settings.shortcuts.keySearchPlaceholder":
    "Tekan kombinasi tombol untuk mencari…",
  "settings.shortcuts.notSet": "Belum ditetapkan",
  "settings.shortcuts.rebindAria": 'Ubah pintasan untuk "{command}"',
  "settings.shortcuts.recording": "Tekan kombinasi tombol baru…",
  "settings.shortcuts.recordingHint":
    "Esc untuk membatalkan · Backspace untuk memulihkan pengaturan default · tekan kombinasi baru jika terjadi konflik",
  "settings.shortcuts.removeBindingAria":
    'Hapus kombinasi tombol ini dari "{command}"',
  "settings.shortcuts.resetAll": "Pulihkan semua ke pengaturan default",
  "settings.shortcuts.resetAllConfirmDescription":
    "Semua kombinasi tombol kustom akan dihapus dan setiap perintah akan kembali menggunakan pintasan default.",
  "settings.shortcuts.resetAllConfirmTitle":
    "Pulihkan semua pintasan ke pengaturan default?",
  "settings.shortcuts.scopeComposer": "Kolom pesan",
  "settings.shortcuts.scopeGlobal": "Global",
  "settings.shortcuts.searchEmpty": "Tidak ada perintah yang cocok",
  "settings.shortcuts.searchPlaceholder": "Cari pintasan",
  "settings.shortcuts.stealConfirm":
    "Tetap gunakan kombinasi ini (perintah yang kini menggunakannya akan kehilangan pintasan ini)",
  "settings.shortcuts.title": "Pintasan keyboard",
  "settings.showLineNumbers": "Tampilkan nomor baris",
  "settings.showLineNumbersDescription":
    "Tampilkan nomor baris pada tampilan kode dan perbedaan.",
  "settings.sidebar.group.agentCapabilities": "Kemampuan agen",
  "settings.sidebar.group.basics": "Pengaturan dasar",
  "settings.sidebar.group.dataAndStats": "Data dan statistik",
  "settings.skills.agent.common": "Umum",
  "settings.skills.agent.glm": "Quin Agent",
  "settings.skills.agent.unknown": "Sumber tidak dikenal",
  "settings.skills.copiedToCommon": "Skill disalin ke folder umum.",
  "settings.skills.copyFailed": "Gagal menyalin skill.",
  "settings.skills.copyToCommon": "Salin ke folder umum",
  "settings.skills.create.open": "Skill baru",
  "settings.skills.create.taskCreateFailed":
    "Gagal membuat tugas baru untuk agen yang dipilih. Periksa apakah agen tersedia, lalu coba lagi.",
  "settings.skills.delete.description":
    'Hapus "{name}"? Tindakan ini menghapus folder skill dari disk dan tidak dapat dibatalkan.',
  "settings.skills.delete.title": "Hapus skill",
  "settings.skills.description":
    "Kelola skill workspace dan pengguna. Skill yang aktif dapat dirujuk di chat dengan $skill-name.",
  "settings.skills.detail.description": "Deskripsi",
  "settings.skills.detail.disabled": "Nonaktif",
  "settings.skills.detail.enabled": "Aktif",
  "settings.skills.detail.openPath": "Buka",
  "settings.skills.detail.ownerId": "ID pemilik",
  "settings.skills.detail.path": "Jalur file",
  "settings.skills.detail.publishedAt": "Waktu publikasi",
  "settings.skills.detail.scope": "Cakupan",
  "settings.skills.detail.slug": "Slug",
  "settings.skills.detail.status": "Status",
  "settings.skills.detail.version": "Versi",
  "settings.skills.diagnostics.code.skill_description_too_long":
    "`description` melebihi 1024 karakter",
  "settings.skills.diagnostics.code.skill_duplicate_name":
    "Nama skill yang duplikat diabaikan",
  "settings.skills.diagnostics.code.skill_invalid_frontmatter":
    "Format frontmatter tidak valid",
  "settings.skills.diagnostics.code.skill_invalid_name":
    "`name` hanya boleh berisi huruf kecil, angka, atau tanda hubung",
  "settings.skills.diagnostics.code.skill_missing_description":
    "Kolom `description` tidak ditemukan di frontmatter",
  "settings.skills.diagnostics.code.skill_missing_frontmatter":
    "Frontmatter YAML tidak ditemukan",
  "settings.skills.diagnostics.code.skill_missing_name":
    "Kolom `name` tidak ditemukan di frontmatter",
  "settings.skills.diagnostics.code.skill_not_found": "Skill tidak ditemukan",
  "settings.skills.diagnostics.code.skill_read_failed":
    "Gagal membaca SKILL.md",
  "settings.skills.diagnostics.code.skill_root_not_found":
    "Direktori akar skill tidak ditemukan",
  "settings.skills.diagnostics.code.skill_scan_failed":
    "Gagal memindai direktori skill",
  "settings.skills.diagnostics.code.skill_too_large":
    "SKILL.md terlalu besar sehingga isinya dipotong",
  "settings.skills.diagnostics.code.skill_unknown_frontmatter":
    "Kunci frontmatter tidak dikenal",
  "settings.skills.diagnostics.collapse": "Sembunyikan detail diagnostik",
  "settings.skills.diagnostics.expand": "Tampilkan detail diagnostik",
  "settings.skills.diagnostics.summary":
    "Diagnostik skill: {errorCount} kesalahan, {warningCount} peringatan",
  "settings.skills.empty": "Tidak ada skill yang ditemukan",
  "settings.skills.filter.all": "Semua",
  "settings.skills.filter.enabled.label": "Filter status",
  "settings.skills.filter.label": "Filter sumber",
  "settings.skills.footerSummary": "{total} skill · {enabled} aktif",
  "settings.skills.group.local": "Skill workspace dan pribadi",
  "settings.skills.group.plugin": "Skill plugin",
  "settings.skills.import.action": "Impor",
  "settings.skills.import.clearAll": "Batalkan semua pilihan",
  "settings.skills.import.collapseSource": "Sembunyikan skill",
  "settings.skills.import.completeDescription":
    "Daftar skill telah disegarkan. Skill yang sudah ada dengan nama yang sama tetap dipertahankan.",
  "settings.skills.import.description":
    "Pindai skill dari Claude Code, Codex CLI, dan OpenCode yang dapat digunakan kembali. Hanya skill yang belum ada yang akan diimpor.",
  "settings.skills.import.deselectSource":
    "Batalkan pilihan semua skill dari sumber ini",
  "settings.skills.import.empty":
    "Tidak ditemukan skill yang dapat diimpor. Periksa direktori skill agen eksternal, lalu pindai lagi.",
  "settings.skills.import.expandSource": "Tampilkan skill",
  "settings.skills.import.failed": "Gagal",
  "settings.skills.import.finish": "Selesai",
  "settings.skills.import.importable": "Dapat diimpor",
  "settings.skills.import.imported": "Diimpor",
  "settings.skills.import.importing": "Mengimpor skill ke Quin",
  "settings.skills.import.itemCount": "{count} skill",
  "settings.skills.import.mode.copy": "Salin",
  "settings.skills.import.mode.copy.description":
    "Salin seluruh direktori skill ke Quin. Perubahan berikutnya pada direktori agen eksternal tidak akan disinkronkan secara otomatis.",
  "settings.skills.import.mode.symlink": "Tautan simbolis",
  "settings.skills.import.mode.symlink.description":
    "Buat tautan ke direktori skill agen eksternal. Quin akan mengikuti perubahan pada sumber, tetapi jalur sumber harus tetap tersedia agar skill dapat digunakan.",
  "settings.skills.import.modeHelp": "Bantuan mode impor",
  "settings.skills.import.modeLabel": "Mode impor",
  "settings.skills.import.open": "Impor skill dari agen eksternal",
  "settings.skills.import.resultEmpty":
    "Tidak ada hasil impor skill yang dikembalikan.",
  "settings.skills.import.resultList": "Hasil impor skill",
  "settings.skills.import.scanning": "Memindai skill yang dapat diimpor...",
  "settings.skills.import.scope.global": "Global",
  "settings.skills.import.scope.project": "Proyek",
  "settings.skills.import.scopeEmpty":
    "Tidak ditemukan skill dalam cakupan ini.",
  "settings.skills.import.scopeLabel": "Cakupan",
  "settings.skills.import.selectAll": "Pilih semua",
  "settings.skills.import.selectSource": "Pilih semua skill dari sumber ini",
  "settings.skills.import.selectionCount": "{selected}/{total} dipilih",
  "settings.skills.import.skillCount": "{count} skill",
  "settings.skills.import.skillDetailsEmpty":
    "Detail skill belum tersedia. Pindai lagi setelah layanan aplikasi disegarkan.",
  "settings.skills.import.skipReason.sameNameExists": "Nama sudah digunakan",
  "settings.skills.import.skipReason.targetExists": "Direktori sudah ada",
  "settings.skills.import.skipped": "Dilewati",
  "settings.skills.import.start": "Impor skill yang dipilih",
  "settings.skills.import.summary":
    "Ditemukan {count} skill yang dapat diimpor",
  "settings.skills.import.target.global": "Impor ke cakupan global",
  "settings.skills.import.target.project": "Impor ke proyek",
  "settings.skills.import.targetLabel": "Tujuan impor",
  "settings.skills.import.title": "Impor skill agen eksternal",
  "settings.skills.noDescription": "Tanpa deskripsi",
  "settings.skills.refresh": "Segarkan",
  "settings.skills.refreshing": "Menyegarkan...",
  "settings.skills.remoteContext": "Workspace jarak jauh saat ini: {target}",
  "settings.skills.remoteSync.clearAll": "Hapus semua",
  "settings.skills.remoteSync.collapseDescription": "Tampilkan lebih sedikit",
  "settings.skills.remoteSync.complete": "Sinkronisasi skill selesai.",
  "settings.skills.remoteSync.empty":
    "Tidak ada skill pengguna lokal yang ditemukan.",
  "settings.skills.remoteSync.existing": "Sudah ada di jarak jauh",
  "settings.skills.remoteSync.expandDescription": "Tampilkan lebih banyak",
  "settings.skills.remoteSync.failed": "Gagal",
  "settings.skills.remoteSync.filteredEmpty":
    'Hanya Skill yang sudah ada di jarak jauh yang tersedia. Aktifkan "Tampilkan skill jarak jauh yang sudah ada" untuk melihatnya.',
  "settings.skills.remoteSync.loading": "Memuat Skill lokal...",
  "settings.skills.remoteSync.noSelection":
    "Pilih setidaknya satu skill yang belum ada.",
  "settings.skills.remoteSync.open": "Sinkronkan skill",
  "settings.skills.remoteSync.selectAll": "Pilih semua",
  "settings.skills.remoteSync.selectionCount": "{selected}/{total} dipilih",
  "settings.skills.remoteSync.showExisting":
    "Tampilkan skill jarak jauh yang sudah ada",
  "settings.skills.remoteSync.sizeLimit.archive":
    "Sinkronisasi gagal: arsip sinkronisasi yang dihasilkan sekitar {actualSize}, melebihi batas {maxSize} per sinkronisasi. Batalkan pilihan beberapa Skill lalu coba lagi. Tidak ada yang ditulis ke host jarak jauh.",
  "settings.skills.remoteSync.sizeLimit.extractedContent":
    "Sinkronisasi gagal: isi Skill yang diekstrak sekitar {actualSize}, melebihi batas jarak jauh {maxSize}. Batalkan pilihan beberapa Skill lalu coba lagi.",
  "settings.skills.remoteSync.sizeLimit.selectedContent":
    "Sinkronisasi gagal: Skill yang dipilih berisi sekitar {actualSize} konten, melebihi batas {maxSize} per sinkronisasi. Batalkan pilihan beberapa Skill lalu coba lagi. Tidak ada yang ditulis ke host jarak jauh.",
  "settings.skills.remoteSync.skipped": "Dilewati",
  "settings.skills.remoteSync.start": "Sinkronkan yang dipilih",
  "settings.skills.remoteSync.synced": "Tersinkron",
  "settings.skills.remoteSync.syncing": "Menyinkronkan skill...",
  "settings.skills.remoteSync.target": "Target: {target}",
  "settings.skills.remoteSync.title": "Sinkronkan Skill ke target jarak jauh",
  "settings.skills.remoteSync.warningDescription":
    "Sinkronisasi memindahkan Skill tingkat pengguna lokal ke host jarak jauh, tetapi tidak semua data dependen dan kemampuan lingkungan sistem dapat dijamin. Jika sebuah Skill tidak tersedia karena lingkungan jarak jauh, izin, atau dependensi yang hilang, pasang atau tambahkan dependensinya di server jarak jauh.",
  "settings.skills.remoteSync.warningTitle":
    "Ketersediaan data dan lingkungan Skill",
  "settings.skills.removeFailed": "Gagal menghapus skill.",
  "settings.skills.removeFromCommon": "Hapus dari folder umum",
  "settings.skills.removedFromCommon": "Skill dihapus dari folder umum.",
  "settings.skills.scope.personal": "Pribadi",
  "settings.skills.scope.plugin": "Plugin",
  "settings.skills.scope.workspaceFallback": "Proyek",
  "settings.skills.searchPlaceholder": "Cari skill...",
  "settings.skills.title": "Skill",
  "settings.skills.userScopeDesktopOnly":
    "Pada tahap ini, skill tingkat pengguna hanya tersedia di desktop.",
  "settings.source.abandonMigration": "Batalkan penggabungan",
  "settings.source.abandonMigrationDescription":
    "Riwayat lainnya akan diarsipkan. Direktori ini tetap menyimpan riwayat saat ini. Anda dapat mencoba menggabungkannya lagi nanti.",
  "settings.source.abandonMigrationTitle":
    "Pertahankan riwayat saat ini dan hentikan penggabungan otomatis?",
  "settings.source.addRoute":
    "Tambahkan koneksi — gunakan tujuan SSH lain untuk perangkat ini",
  "settings.source.archivedAt": "diarsipkan {time}",
  "settings.source.assetInstallModeMenu": "Metode unduh sumber daya",
  "settings.source.assetInstallModeShort.local-download-upload":
    "Unggah dari perangkat lokal",
  "settings.source.assetInstallModeShort.remote-download":
    "Unduh di perangkat jarak jauh",
  "settings.source.clearUnfinished": "Hapus semua",
  "settings.source.clearUnfinishedDescription":
    "Hapus semua catatan koneksi yang belum selesai. Perangkat yang pernah terhubung tetap disimpan.",
  "settings.source.connect": "Hubungkan",
  "settings.source.connectAndIdentify": "Hubungkan",
  "settings.source.connectionAddress": "Alamat",
  "settings.source.connectionHistoryNeedsAttention":
    "Riwayat koneksi perlu ditinjau",
  "settings.source.connectionName": "Nama koneksi",
  "settings.source.connectionNameHint":
    "Hanya digunakan untuk membedakan koneksi ini di Quin.",
  "settings.source.connectionNameRequired": "Nama koneksi wajib diisi.",
  "settings.source.controllerUpdateRequired":
    "Perbarui Quin Desktop ini terlebih dahulu. Server tidak dapat diperbarui dari sini.",
  "settings.source.copyDeviceId": "Salin ID perangkat",
  "settings.source.currentProfile": "Saat ini",
  "settings.source.defaultProfile": "Default",
  "settings.source.defaultProfileMenuItem": "Koneksi default",
  "settings.source.deleteConnectionRecord": "Hapus catatan koneksi",
  "settings.source.deleteProfileRecord": "Hapus catatan koneksi",
  "settings.source.deviceName": "Nama perangkat",
  "settings.source.deviceNameRequired": "Nama perangkat wajib diisi.",
  "settings.source.devicesHeading": "Perangkat",
  "settings.source.disconnect": "Putuskan koneksi",
  "settings.source.disconnectHint":
    "Tugas jarak jauh tetap berjalan setelah Anda memutus koneksi.",
  "settings.source.editConnection": "Edit",
  "settings.source.editConnectionDescription":
    "Perubahan koneksi berlaku saat Anda terhubung lagi. Proyek dan tugas yang ada tetap sama.",
  "settings.source.editConnectionTitle": "Edit koneksi",
  "settings.source.empty": "Belum ada koneksi ke perangkat jarak jauh.",
  "settings.source.error.connection-profile-unavailable":
    "Koneksi ini tidak lagi tersedia. Segarkan lalu coba lagi.",
  "settings.source.error.credentials-required":
    "Gagal mendapatkan kredensial SSH secara otomatis. Hubungkan ke perangkat ini satu kali terlebih dahulu.",
  "settings.source.error.recent-project-unresolved":
    "Proyek asal tidak dapat diidentifikasi. Pilih proyek dari sidebar.",
  "settings.source.error.source-server-control-unresponsive":
    "Layanan jarak jauh tidak merespons. Masuk ke perangkat untuk memeriksa layanan tersebut, lalu coba lagi.",
  "settings.source.error.source-server-operation-in-progress":
    "Operasi lain sedang berlangsung di perangkat ini. Coba lagi nanti.",
  "settings.source.error.source-server-remove-callback-failed":
    "Perangkat tidak dapat dihapus karena pembersihan koneksi gagal. Tidak ada yang dihapus.",
  "settings.source.error.source-server-remove-callback-failed.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "settings.source.error.source-server-remove-callback-missing":
    "Perangkat tidak dapat dihapus karena pembersihan koneksi desktop belum siap.",
  "settings.source.error.source-server-remove-callback-missing.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "settings.source.error.source-server-remove-persist-failed":
    "Koneksi perangkat telah terputus, tetapi sebagian catatan lokal gagal dihapus. Coba lagi nanti.",
  "settings.source.error.source-server-remove-persist-failed.reason":
    "Lihat detail, ikuti petunjuknya, lalu coba lagi.",
  "settings.source.error.source-server-stop-failed":
    "Layanan jarak jauh gagal berhenti. Coba lagi nanti atau masuk ke perangkat untuk memeriksa layanan tersebut.",
  "settings.source.exportMigrationJson": "Ekspor detail migrasi sebagai JSON",
  "settings.source.exportMigrationReport": "Ekspor JSON",
  "settings.source.forceUpdate": "Paksa pembaruan",
  "settings.source.forceUpdateDescription":
    "Pembaruan paksa menghentikan tugas yang masih berjalan di perangkat ini. Pastikan tugas tersebut boleh dihentikan.",
  "settings.source.forceUpdateTitle": "Paksa pembaruan perangkat ini?",
  "settings.source.hideMigrationReport": "Sembunyikan laporan migrasi",
  "settings.source.hideProjectDeviceNames":
    "Sembunyikan nama perangkat di baris proyek",
  "settings.source.hideProjectDeviceNamesDescription":
    "Sembunyikan nama perangkat jarak jauh di baris proyek pada daftar tugas. Arahkan penunjuk ke baris untuk melihat namanya.",
  "settings.source.identityChangeConfirm": "Gunakan sebagai perangkat baru",
  "settings.source.identityChangeDescription":
    "Konfirmasikan untuk membuat catatan perangkat baru dan catatan koneksi terpisah. Riwayat tugas yang ada tetap tersimpan pada perangkat sebelumnya.",
  "settings.source.identityChangeTitle":
    "Identitas perangkat tujuan koneksi telah berubah",
  "settings.source.info.deviceId": "ID perangkat",
  "settings.source.info.hostname": "Nama host",
  "settings.source.info.osUser": "Pengguna sistem",
  "settings.source.info.version": "Versi",
  "settings.source.keepSavedSecret":
    "Kosongkan untuk mempertahankan kredensial yang tersimpan",
  "settings.source.label": "Sumber",
  "settings.source.lastConnectError": "Kegagalan terakhir: {error}",
  "settings.source.lastConnected": "Terakhir berhasil terhubung {time}",
  "settings.source.lastOnline": "Terakhir online {time}",
  "settings.source.lastOnlineNow": "Baru saja online",
  "settings.source.linesTitle": "Koneksi",
  "settings.source.loginUnavailable":
    "Anda harus masuk ke akun langsung di perangkat ini. Opsi masuk tidak tersedia di Pengaturan.",
  "settings.source.managementTitle": "Koneksi jarak jauh",
  "settings.source.migrationConflictCount": "{count} konflik",
  "settings.source.migrationConnectRequired": "Tersedia setelah terhubung",
  "settings.source.migrationCountsRequireConnection":
    "Hubungkan perangkat ini untuk melihat jumlah item migrasi.",
  "settings.source.migrationDetailUnavailable": "Detail tidak tersedia",
  "settings.source.migrationMergedHistory":
    "Riwayat dari {count} koneksi telah digabungkan",
  "settings.source.migrationPhase.aliasPublished":
    "Alias workspace telah dipublikasikan",
  "settings.source.migrationPhase.backupsCreated": "Cadangan telah dibuat",
  "settings.source.migrationPhase.completed": "Migrasi selesai",
  "settings.source.migrationPhase.configDirsMerged":
    "Direktori konfigurasi telah digabungkan",
  "settings.source.migrationPhase.preflight": "Pemeriksaan awal",
  "settings.source.migrationPhase.sessionDbMerged":
    "Data sesi telah digabungkan",
  "settings.source.migrationPhase.taskDbMerged": "Data tugas telah digabungkan",
  "settings.source.migrationReport": "Laporan migrasi",
  "settings.source.migrationStatus.abandoned": "Diarsipkan",
  "settings.source.migrationStatus.abandonedDiverged":
    "Diarsipkan (berubah setelahnya)",
  "settings.source.migrationStatus.completed": "Selesai",
  "settings.source.migrationStatus.failed": "Gagal",
  "settings.source.migrationStatus.running": "Migrasi berlangsung",
  "settings.source.neverConnected": "Tidak terhubung",
  "settings.source.neverOnline": "Belum pernah online",
  "settings.source.newConnection": "Koneksi baru",
  "settings.source.newTask": "Tugas baru",
  "settings.source.noMigrationIssues": "Tidak ada masalah migrasi.",
  "settings.source.noOpenProjects":
    "Tidak ada proyek yang terbuka di perangkat ini.",
  "settings.source.offline": "Tidak terhubung",
  "settings.source.online": "Terhubung",
  "settings.source.operationFailed": "Operasi gagal. Coba lagi nanti.",
  "settings.source.otherSavedConnections": "Koneksi tersimpan lainnya",
  "settings.source.otherSavedConnectionsCount":
    "Koneksi tersimpan lainnya ({count})",
  "settings.source.pending": "Tidak terhubung",
  "settings.source.pendingDescription":
    "Detail perangkat diperbarui secara otomatis setelah terhubung",
  "settings.source.pendingMigrationCount": "{count} tertunda",
  "settings.source.preferences": "Preferensi",
  "settings.source.profileName": "Nama koneksi",
  "settings.source.projectCount": "{count} proyek",
  "settings.source.projectOpened": "Terbuka",
  "settings.source.recentLog": "Lihat log terbaru",
  "settings.source.recentProjects": "Proyek terbaru",
  "settings.source.reconnect": "Hubungkan kembali",
  "settings.source.reinstallAndConnect": "Instal ulang dan hubungkan",
  "settings.source.reinstallRemoteService": "Instal ulang layanan jarak jauh",
  "settings.source.reinstallRemoteServiceConfirm": "Instal ulang",
  "settings.source.reinstallRemoteServiceDescription":
    "Quin Server {version} akan diinstal ulang di {source}. File program yang rusak akan diganti. Proyek, tugas, pengaturan, dan informasi login tetap disimpan.",
  "settings.source.reinstallRemoteServiceHint":
    "Menggunakan versi dari komputer ini. Proyek dan tugas tetap disimpan.",
  "settings.source.reinstallRemoteServiceTitle":
    "Instal ulang layanan jarak jauh?",
  "settings.source.reinstallRequired":
    "Quin Server telah dihapus dari perangkat jarak jauh. Catatan koneksi dan tugas tetap tersimpan di perangkat ini.",
  "settings.source.remoteServiceInterruptionDescription":
    "Tindakan ini menghentikan semua tugas yang sedang berjalan di perangkat ini. Tugas tersebut tidak akan dilanjutkan secara otomatis.",
  "settings.source.remoteServiceNoRunningTasks":
    "Saat ini tidak ada tugas yang berjalan di perangkat ini.",
  "settings.source.remoteServiceOtherClientsNotice":
    "Jika Quin di komputer lain terhubung ke perangkat ini, Quin mungkin akan memulai kembali layanan jarak jauh.",
  "settings.source.remoteServiceRunningTasksUnavailable":
    "Perangkat tidak memberikan daftar tugas.",
  "settings.source.remoteServiceUpdateRequired":
    "Tersedia setelah layanan jarak jauh diperbarui",
  "settings.source.removeAllLines": "Hapus semua koneksi",
  "settings.source.removeOpenProjects":
    "Koneksi ke proyek yang sedang terbuka berikut akan diputus:\n{projects}",
  "settings.source.removeProfile": "Hapus koneksi",
  "settings.source.removeProfileDescription":
    "{name} beserta kredensialnya yang tersimpan akan dihapus dari perangkat ini.",
  "settings.source.removeProfileTitle": "Hapus koneksi ini?",
  "settings.source.removeSourceServer": "Hapus perangkat",
  "settings.source.removeSourceServerDescription":
    "Semua koneksi, kredensial, dan catatan proyek di perangkat lokal akan dihapus. Layanan dan data di perangkat jarak jauh tidak terpengaruh.",
  "settings.source.removeSourceServerTitle": "Hapus perangkat ini?",
  "settings.source.renameProfile": "Ubah nama koneksi",
  "settings.source.renameSource": "Ubah nama",
  "settings.source.restartRemoteService": "Mulai ulang layanan jarak jauh",
  "settings.source.restartRemoteServiceTitle":
    "Mulai ulang layanan jarak jauh?",
  "settings.source.retiredEntryNote":
    "Tujuan koneksi berubah. Identitas baru telah dikonfirmasi",
  "settings.source.retiredNameSuffix": " (lama)",
  "settings.source.retiredProfiles": "Koneksi yang diarsipkan",
  "settings.source.retiredProfilesDescription":
    "Diarsipkan setelah identitas perangkat tujuan koneksi berubah dan disimpan sebagai catatan",
  "settings.source.retiredProfilesWithCount":
    "Koneksi yang diarsipkan ({count})",
  "settings.source.retiredReason.reinstalled":
    "Diarsipkan setelah identitas tujuan koneksi berubah dan disimpan sebagai catatan",
  "settings.source.retry": "Coba lagi",
  "settings.source.retryMigration": "Coba gabungkan lagi",
  "settings.source.searchEmpty":
    "Tidak ada perangkat yang cocok dengan “{query}”",
  "settings.source.searchPlaceholder": "Cari perangkat, alamat, atau proyek",
  "settings.source.setDefault": "Jadikan koneksi default",
  "settings.source.showAllProjects": "Tampilkan semua ({count})",
  "settings.source.showInSidebar": "Tampilkan di sidebar",
  "settings.source.showLessProjects": "Tampilkan lebih sedikit",
  "settings.source.showMigrationReport": "Laporan migrasi",
  "settings.source.startupAutoReconnect":
    "Sambungkan kembali secara otomatis saat aplikasi dimulai",
  "settings.source.startupAutoReconnectDescription":
    "Saat aplikasi dimulai, perangkat yang terdeteksi online dalam 7 hari terakhir akan dihubungkan kembali. Perubahan berlaku saat aplikasi dimulai lagi.",
  "settings.source.state.absent": "Belum dikonfigurasi",
  "settings.source.state.bootstrapping": "Sedang dimulai",
  "settings.source.state.failed": "Koneksi gagal",
  "settings.source.state.identityChangePending":
    "Menunggu konfirmasi penggantian identitas",
  "settings.source.state.needsInstall": "Perlu dipasang",
  "settings.source.state.needsUpgrade": "Perlu ditingkatkan",
  "settings.source.state.offline": "Offline",
  "settings.source.state.online": "Online",
  "settings.source.state.retrying": "Sedang dipulihkan",
  "settings.source.state.updating": "Sedang diperbarui",
  "settings.source.stopRemoteService": "Hentikan layanan jarak jauh",
  "settings.source.stopRemoteServiceStartupReconnectNotice":
    "Opsi “Hubungkan kembali secara otomatis saat aplikasi dibuka” aktif, sehingga layanan jarak jauh akan berjalan kembali saat Anda membuka Quin lagi.",
  "settings.source.stopRemoteServiceTitle": "Hentikan layanan jarak jauh?",
  "settings.source.unfinishedConnections": "Koneksi yang belum selesai",
  "settings.source.unidentifiedProfiles": "Tidak terhubung",
  "settings.source.unidentifiedProfilesDescription":
    "Catatan ini berasal dari versi lama atau dari koneksi yang belum berhasil tersambung. Detail perangkat akan diperbarui setelah koneksi berhasil.",
  "settings.source.uninstalled": "Telah dihapus",
  "settings.source.unknownDevice": "Perangkat jarak jauh",
  "settings.source.update": "Perbarui",
  "settings.source.updateAvailable": "Pembaruan komponen jarak jauh tersedia.",
  "settings.source.updateAvailableVersion": "Perbarui ke v{version}",
  "settings.source.updateInProgress": "Memperbarui komponen jarak jauh…",
  "settings.source.updateLog": "Log pembaruan ({count})",
  "settings.source.updateLogWaiting": "Menunggu log pembaruan…",
  "settings.source.updateNow": "Perbarui sekarang",
  "settings.source.updatePhase.checking":
    "Memeriksa perangkat dan file pembaruan",
  "settings.source.updatePhase.completed": "Pembaruan selesai",
  "settings.source.updatePhase.downloading": "Mengunduh file pembaruan",
  "settings.source.updatePhase.installing": "Memasang Quin Server",
  "settings.source.updatePhase.preparing": "Menyiapkan pembaruan",
  "settings.source.updatePhase.reconnecting":
    "Memulai layanan dan menyambung kembali",
  "settings.source.updatePhase.uploading": "Mengunggah file pembaruan",
  "settings.source.updateProgress": "Progres pembaruan komponen jarak jauh",
  "settings.source.updateRequired":
    "Perbarui komponen jarak jauh sebelum menghubungkan.",
  "settings.source.versionDetails":
    "Versi saat ini v{current} · Versi minimum yang kompatibel v{minimum} · Tugas jarak jauh akan dijeda sebentar selama pembaruan",
  "settings.sourceServers.empty": "Belum ada perangkat yang ditambahkan.",
  "settings.sourceServers.loading": "Membaca status perangkat…",
  "settings.sourceServers.localOnly":
    "Manajemen perangkat hanya tersedia di desktop lokal.",
  "settings.sourceServers.refresh": "Segarkan",
  "settings.sourceServers.status.absent": "Belum dikonfigurasi",
  "settings.sourceServers.status.bootstrapping": "Melakukan bootstrap",
  "settings.sourceServers.status.failed": "Gagal",
  "settings.sourceServers.status.identity-change-pending":
    "Perubahan identitas tertunda",
  "settings.sourceServers.status.needs-install": "Perlu dipasang",
  "settings.sourceServers.status.needs-upgrade": "Perlu ditingkatkan",
  "settings.sourceServers.status.offline": "Offline",
  "settings.sourceServers.status.online": "Online",
  "settings.sourceServers.status.retrying": "Mencoba ulang",
  "settings.sourceServers.status.updating": "Memperbarui",
  "settings.sourceServers.summary": "{count} perangkat",
  "settings.sourceServers.title": "Perangkat",
  "settings.sourceServers.workspaceCount": "{count} ruang kerja",
  "settings.subagents.addDescription":
    "Isi nama subagen, alat, dan prompt sistem, lalu simpan untuk kembali ke daftar.",
  "settings.subagents.addNew": "Subagen baru",
  "settings.subagents.backToList": "Kembali",
  "settings.subagents.color.blue": "Biru",
  "settings.subagents.color.cyan": "Sian",
  "settings.subagents.color.green": "Hijau",
  "settings.subagents.color.orange": "Jingga",
  "settings.subagents.color.pink": "Merah muda",
  "settings.subagents.color.purple": "Ungu",
  "settings.subagents.color.red": "Merah",
  "settings.subagents.color.yellow": "Kuning",
  "settings.subagents.delete.description":
    'Yakin ingin menghapus subagen "{name}"? Tindakan ini tidak dapat dibatalkan.',
  "settings.subagents.delete.title": "Hapus subagen",
  "settings.subagents.description":
    "Kelola file Markdown subagen tingkat pengguna yang digunakan oleh Quin Agent.",
  "settings.subagents.edit": "Edit subagen",
  "settings.subagents.editDescription":
    "Ubah konfigurasi subagen, lalu simpan untuk kembali ke daftar.",
  "settings.subagents.empty": "Tidak ada subagen yang ditemukan",
  "settings.subagents.filter.all": "Semua",
  "settings.subagents.filter.disabled": "Nonaktif",
  "settings.subagents.filter.enabled": "Aktif",
  "settings.subagents.footerSummary": "{total} subagen · {enabled} aktif",
  "settings.subagents.form.background.description":
    "Izinkan subagen berjalan sebagai tugas latar belakang saat diminta oleh model.",
  "settings.subagents.form.background.label": "Jalankan di latar belakang",
  "settings.subagents.form.color.label": "Warna",
  "settings.subagents.form.description":
    "Saat Anda menyimpan, profil Markdown tingkat pengguna akan ditulis ke direktori akar penyimpanan yang juga digunakan oleh runtime.",
  "settings.subagents.form.description.label": "Deskripsi",
  "settings.subagents.form.description.placeholder":
    "Deskripsi singkat yang ditampilkan kepada model",
  "settings.subagents.form.disallowedTools.label": "Alat yang tidak diizinkan",
  "settings.subagents.form.injectAgentsMd.label": "Sisipkan AGENTS.md",
  "settings.subagents.form.maxTurns.label": "Jumlah giliran maksimum",
  "settings.subagents.form.maxTurns.placeholder": "Warisi",
  "settings.subagents.form.model.label": "Model",
  "settings.subagents.form.name.label": "Nama",
  "settings.subagents.form.name.placeholder": "code-reviewer",
  "settings.subagents.form.permissionMode.label": "Mode izin",
  "settings.subagents.form.skills.label": "Skill",
  "settings.subagents.form.systemPrompt.label": "Prompt sistem",
  "settings.subagents.form.systemPrompt.placeholder":
    "Jelaskan peran dan aturan subagen ini...",
  "settings.subagents.form.tools.card.title":
    "Atur alat yang dapat digunakan subagen ini.",
  "settings.subagents.form.tools.inheritAll": "Warisi semua",
  "settings.subagents.form.tools.label": "Alat yang diizinkan",
  "settings.subagents.form.tools.mode.all": "Izinkan semua secara default",
  "settings.subagents.form.tools.mode.custom":
    "Pilih sendiri alat yang diizinkan",
  "settings.subagents.form.validation.descriptionRequired":
    "Deskripsi wajib diisi",
  "settings.subagents.form.validation.modelUnavailable":
    "Pilih model yang tersedia sebelum menyimpan",
  "settings.subagents.form.validation.nameCharacters":
    "Hanya huruf Latin (a–z), angka, dan tanda hubung (-) yang diizinkan; spasi, garis bawah, dan karakter lain tidak didukung",
  "settings.subagents.form.validation.nameLength":
    "Panjang nama harus antara {min} dan {max} karakter",
  "settings.subagents.form.validation.promptRequired":
    "Prompt sistem wajib diisi",
  "settings.subagents.form.validation.thoughtLevelUnavailable":
    "Pilih tingkat upaya penalaran yang didukung oleh model ini",
  "settings.subagents.group.builtIn": "Subagen bawaan",
  "settings.subagents.group.builtIn.hint":
    "Profil bawaan digunakan secara default saat aplikasi berjalan dan tidak dapat diedit di sini.",
  "settings.subagents.group.plugin": "Subagen plugin",
  "settings.subagents.group.plugin.hint":
    "Profil plugin dimuat dari plugin yang aktif. Di sini, Anda hanya dapat mengganti model dan tingkat upaya penalaran.",
  "settings.subagents.group.user": "Terinstal",
  "settings.subagents.model.defaultMain": "Warisi pengaturan default",
  "settings.subagents.model.inherit": "Warisi",
  "settings.subagents.model.lite": "Ringan",
  "settings.subagents.model.main": "Utama",
  "settings.subagents.model.select": "Pilih model",
  "settings.subagents.modelLoadFailed": "Gagal memuat daftar model.",
  "settings.subagents.noDescription": "Tidak ada deskripsi",
  "settings.subagents.openUserAgentsFolder": "Buka folder subagen pengguna",
  "settings.subagents.permissionMode.acceptEdits": "Terima pengeditan",
  "settings.subagents.permissionMode.auto": "Otomatis",
  "settings.subagents.permissionMode.bypassPermissions":
    "Lewati pemeriksaan izin",
  "settings.subagents.permissionMode.default": "Default",
  "settings.subagents.permissionMode.dontAsk": "Jangan tanya",
  "settings.subagents.permissionMode.plan": "Mode perencanaan",
  "settings.subagents.reasoningUnavailable":
    "Tingkat upaya penalaran tidak tersedia",
  "settings.subagents.scope.builtIn": "Bawaan",
  "settings.subagents.scope.label": "Cakupan",
  "settings.subagents.scope.plugin": "Plugin",
  "settings.subagents.scope.workspace": "Workspace",
  "settings.subagents.searchPlaceholder": "Cari subagen...",
  "settings.subagents.table.enabled": "Aktif",
  "settings.subagents.table.model": "Model",
  "settings.subagents.table.name": "Nama",
  "settings.subagents.table.scope": "Cakupan",
  "settings.subagents.table.tools": "Alat",
  "settings.subagents.title": "Subagen",
  "settings.subagents.toggleAria": "Aktifkan atau nonaktifkan {name}",
  "settings.subagents.tools.all": "Semua alat",
  "settings.subagents.tools.inherit": "Warisi alat",
  "settings.subagents.toolsCount": "{count} alat",
  "settings.subagents.userScopeDesktopOnly":
    "Saat ini, subagen tingkat pengguna hanya tersedia di desktop.",
  "settings.subagents.workspaceScopeUnsupported":
    "Pembuatan atau pengeditan subagen di tingkat workspace tidak didukung",
  "settings.subtitle":
    "Pilih bagian pengaturan di sebelah kiri, lalu edit rinciannya di panel kanan.",
  "settings.systemDescription":
    "Preferensi ini memengaruhi tampilan dan interaksi di jendela saat ini.",
  "settings.systemTitle": "Umum",
  "settings.taskAutoArchive": "Arsipkan sesi lama secara otomatis",
  "settings.taskAutoArchiveDays": "Masa retensi sebelum pengarsipan",
  "settings.taskAutoArchiveDays.option.14": "Arsipkan setelah 14 hari",
  "settings.taskAutoArchiveDays.option.3": "Arsipkan setelah 3 hari",
  "settings.taskAutoArchiveDays.option.30": "Arsipkan setelah 30 hari",
  "settings.taskAutoArchiveDays.option.7": "Arsipkan setelah 7 hari",
  "settings.taskAutoArchiveDaysDescription":
    "Sesi baru dapat diarsipkan secara otomatis jika waktu sejak pembaruan terakhirnya telah melebihi masa retensi ini.",
  "settings.taskAutoArchiveDescription":
    "Secara berkala, arsipkan sesi yang tidak aktif lebih lama dari masa retensi. Sesi yang disematkan dan sesi yang sedang berjalan selalu dikecualikan.",
  "settings.teams.archive.action": "Arsipkan",
  "settings.teams.archive.confirmAction": "Arsipkan",
  "settings.teams.archive.confirmDescription":
    "Tim yang diarsipkan keluar dari daftar harian dan anggota, undangan, serta proyeknya dibekukan; Anda dapat membatalkannya kapan saja.",
  "settings.teams.archive.confirmTitle": "Arsipkan “{team}”?",
  "settings.teams.archived.badge": "Diarsipkan",
  "settings.teams.archived.notice":
    "Tim yang diarsipkan tidak menerima anggota, undangan, atau proyek baru. Untuk tetap mengelolanya, gunakan Pulihkan dulu.",
  "settings.teams.archived.noticeTitle": "Tim ini diarsipkan",
  "settings.teams.create.action": "Buat",
  "settings.teams.create.description":
    "Pembuat menjadi pemilik tim; hanya sesi akun yang dapat membuat tim.",
  "settings.teams.create.label": "Tim baru",
  "settings.teams.create.placeholder": "Nama tim",
  "settings.teams.delete.action": "Hapus tim",
  "settings.teams.delete.confirmAction": "Hapus permanen",
  "settings.teams.delete.confirmDescription":
    "Ini tidak dapat dibatalkan: keanggotaan, undangan, dan proyek tim ikut terhapus dan tidak dapat dipulihkan. Hapus permanen?",
  "settings.teams.delete.confirmTitle": "Hapus permanen “{team}”?",
  "settings.teams.description":
    "Buat tim serta kelola anggota dan undangan di instans mandiri ini. Alamat dan token dibagikan dengan Instans mandiri.",
  "settings.teams.inviteStatus.accepted": "Habis terpakai",
  "settings.teams.inviteStatus.expired": "Kedaluwarsa",
  "settings.teams.inviteStatus.pending": "Tertunda",
  "settings.teams.inviteStatus.revoked": "Dicabut",
  "settings.teams.invites.code.copied": "Tersalin.",
  "settings.teams.invites.code.copy": "Salin kode",
  "settings.teams.invites.code.copyFailed":
    "Gagal menyalin: lingkungan ini tidak mengizinkan akses papan klip.",
  "settings.teams.invites.code.description":
    "Setelah ini ditutup hanya statusnya yang tersisa: instans menyimpan ringkasan dan tautan membawa kodenya, jadi keduanya hanya dapat diberikan sekali.",
  "settings.teams.invites.code.dismiss": "Mengerti",
  "settings.teams.invites.code.title": "Kode mentah hanya ditampilkan sekali",
  "settings.teams.invites.create": "Buat kode undangan",
  "settings.teams.invites.createDescription":
    "Biarkan penggunaan dan hari kosong untuk memakai bawaan instans.",
  "settings.teams.invites.description":
    "Buat kode undangan lalu berikan; orang lain menukarkannya di pengaturan setelah masuk.",
  "settings.teams.invites.draftInvalid":
    "Penggunaan dan hari harus bilangan bulat positif: maksimal {maxDays} hari dan {maxUses} penggunaan.",
  "settings.teams.invites.emailLabel": "Email terikat (opsional)",
  "settings.teams.invites.emailPlaceholder":
    "Hanya email ini yang dapat menukarkannya",
  "settings.teams.invites.empty": "Belum ada undangan.",
  "settings.teams.invites.error": "Tidak dapat membaca undangan: {reason}",
  "settings.teams.invites.expiresLabel": "Hari berlaku (opsional)",
  "settings.teams.invites.expiresPlaceholder": "Hari",
  "settings.teams.invites.labelLabel": "Catatan (opsional)",
  "settings.teams.invites.labelPlaceholder": "Untuk siapa",
  "settings.teams.invites.link.copy": "Salin tautan",
  "settings.teams.invites.loading": "Memuat undangan…",
  "settings.teams.invites.maxUsesLabel": "Penggunaan (opsional)",
  "settings.teams.invites.maxUsesPlaceholder": "Penggunaan",
  "settings.teams.invites.refresh": "Segarkan",
  "settings.teams.invites.remaining": "Sisa {count} penggunaan",
  "settings.teams.invites.revoke": "Cabut",
  "settings.teams.invites.revoke.confirmAction": "Cabut",
  "settings.teams.invites.revoke.confirmDescription":
    "Kode langsung tidak berfungsi; orang yang sudah bergabung tidak terpengaruh.",
  "settings.teams.invites.revoke.confirmTitle": "Cabut undangan ini?",
  "settings.teams.invites.roleLabel": "Peran yang diberikan",
  "settings.teams.invites.title": "Undangan",
  "settings.teams.list.description":
    "Pilih tim untuk mengelola anggota, undangan, dan proyeknya di bawah.",
  "settings.teams.list.empty":
    "Belum ada tim di instans ini yang terlihat oleh Anda.",
  "settings.teams.list.error": "Tidak dapat membaca tim: {reason}",
  "settings.teams.list.label": "Tim",
  "settings.teams.list.loading": "Memuat tim…",
  "settings.teams.list.refresh": "Segarkan",
  "settings.teams.list.select": "Pilih",
  "settings.teams.list.selectHint": "Pilih tim di atas dulu.",
  "settings.teams.list.selected": "Dipilih",
  "settings.teams.members.add.action": "Tambah",
  "settings.teams.members.add.description":
    "Akun harus sudah ada di instans ini; pemilik hanya dapat berasal dari transfer.",
  "settings.teams.members.add.label": "Tambah anggota",
  "settings.teams.members.add.userIdLabel": "ID akun",
  "settings.teams.members.add.userIdPlaceholder": "ID akun mereka",
  "settings.teams.members.description":
    "Menambah anggota memakai ID akunnya di instans ini, bukan email.",
  "settings.teams.members.empty": "Tim ini belum memiliki anggota.",
  "settings.teams.members.error": "Tidak dapat membaca anggota: {reason}",
  "settings.teams.members.loading": "Memuat anggota…",
  "settings.teams.members.ownerHint":
    "Baris pemilik tidak dapat diubah atau dihapus: pemilik harus mentransfer kepemilikan dulu.",
  "settings.teams.members.readOnly":
    "Peran Anda ({role}) tidak dapat mengubah anggota; halaman ini hanya-baca.",
  "settings.teams.members.refresh": "Segarkan",
  "settings.teams.members.remove": "Hapus",
  "settings.teams.members.remove.confirmAction": "Hapus",
  "settings.teams.members.remove.confirmDescription":
    "{userId} langsung kehilangan akses ke tim ini. Ini tidak dapat dibatalkan.",
  "settings.teams.members.remove.confirmTitle": "Hapus anggota ini?",
  "settings.teams.members.roleLabel": "Peran",
  "settings.teams.members.save": "Simpan",
  "settings.teams.members.title": "Anggota",
  "settings.teams.members.transfer": "Transfer kepemilikan",
  "settings.teams.members.transfer.confirmAction": "Transfer",
  "settings.teams.members.transfer.confirmDescription":
    "Setelah transfer, peran Anda di tim ini turun menjadi admin, dan hanya {userId} yang dapat mengembalikannya.",
  "settings.teams.members.transfer.confirmTitle": "Transfer kepemilikan?",
  "settings.teams.members.usage": "{count} / {limit} anggota",
  "settings.teams.projects.create": "Proyek baru",
  "settings.teams.projects.description":
    "Proyek memerlukan jalur di sisi server sebelum muncul di daftar ruang kerja klien.",
  "settings.teams.projects.empty": "Tim ini belum memiliki proyek.",
  "settings.teams.projects.error": "Tidak dapat membaca proyek: {reason}",
  "settings.teams.projects.loading": "Memuat proyek…",
  "settings.teams.projects.nameLabel": "Nama proyek",
  "settings.teams.projects.namePlaceholder": "Nama proyek",
  "settings.teams.projects.noPath": "Tanpa jalur sisi server",
  "settings.teams.projects.pathLabel":
    "Jalur ruang kerja sisi server (opsional)",
  "settings.teams.projects.pathPlaceholder": "/srv/team/site",
  "settings.teams.projects.readOnly":
    "Hanya pemilik yang dapat membuat proyek.",
  "settings.teams.projects.refresh": "Segarkan",
  "settings.teams.projects.title": "Proyek",
  "settings.teams.redeem.action": "Tukarkan",
  "settings.teams.redeem.description":
    "Menerima undangan? Tempel kodenya di sini; penukaran yang berhasil langsung membawa Anda ke tim tersebut.",
  "settings.teams.redeem.placeholder": "Kode undangan",
  "settings.teams.redeem.title": "Tukarkan kode undangan",
  "settings.teams.restore.action": "Pulihkan",
  "settings.teams.restore.confirmAction": "Pulihkan",
  "settings.teams.restore.confirmDescription":
    "Tim kembali ke daftar; anggota, undangan, dan proyek tidak berubah.",
  "settings.teams.restore.confirmTitle": "Pulihkan “{team}”?",
  "settings.teams.role.admin": "Admin",
  "settings.teams.role.member": "Anggota",
  "settings.teams.role.owner": "Pemilik",
  "settings.teams.role.viewer": "Pengamat",
  "settings.teams.title": "Tim",
  "settings.teams.unconfigured.description":
    "Manajemen tim memerlukan instans: isi alamat layanan dan token di Instans mandiri (atau gunakan Sambungkan untuk masuk sekali), lalu kembali ke sini dan bagian ini membacanya otomatis.",
  "settings.teams.unconfigured.title": "Belum terhubung ke instans mandiri",
  "settings.terminalFontFamily": "Font terminal",
  "settings.terminalFontFamilyDescription":
    "Biarkan kosong untuk mendeteksi pengaturan terminal sistem secara otomatis. Isi untuk mengganti font terminal Quin.",
  "settings.terminalFontFamilyPlaceholder":
    "Kosongkan untuk mengikuti pengaturan sistem, atau isi misalnya MesloLGS NF, monospace",
  "settings.terminalProfile": "Warisi profil terminal sistem",
  "settings.terminalProfileDescription":
    "Saat terminal bawaan dibuka, gunakan lingkungan shell login, proksi, variabel Kubernetes, dan font terminal lokal jika memungkinkan.",
  "settings.themeCardDescription":
    "Gunakan tema terang, tema gelap, atau ikuti pengaturan sistem",
  "settings.themeCardTitle": "Tema",
  "settings.themeMode": "Tema aplikasi",
  "settings.themeMode.dark": "Gelap",
  "settings.themeMode.light": "Terang",
  "settings.themeMode.system": "Sistem",
  "settings.themeMode.zai-dark": "Gelap",
  "settings.themeMode.zai-light": "Terang",
  "settings.themeModeDescription":
    "Pilih tema terang, tema gelap, atau ikuti tema sistem.",
  "settings.title": "Pengaturan",
  "settings.toolGroupingChanges": "Kelompokkan perubahan berkas",
  "settings.toolGroupingChangesDescription":
    "Kelompokkan panggilan Write, Edit, dan ApplyPatch yang berurutan ke bagian Perubahan.",
  "settings.toolGroupingExplore": "Kelompokkan alat eksplorasi",
  "settings.toolGroupingExploreDescription":
    "Kelompokkan pembacaan dan pencarian berurutan ke bagian Jelajahi.",
  "settings.toolGroupingTerminal": "Kelompokkan perintah terminal",
  "settings.toolGroupingTerminalDescription":
    "Kelompokkan perintah shell berurutan yang bukan hanya-baca ke bagian Terminal.",
  "settings.toolSearch": "Pencarian alat",
  "settings.toolSearch.auto": "Otomatis",
  "settings.toolSearch.local": "Lokal",
  "settings.toolSearch.off": "Nonaktif",
  "settings.toolSearchDescription":
    "Otomatis memilih pencarian bawaan atau lokal sesuai model. Lokal memuat alat sesuai kebutuhan. Nonaktif mengirimkan seluruh katalog alat. Pengaturan ini berlaku untuk sesi baru dan sesi yang dipulihkan setelah aplikasi dimulai ulang. Sesi aktif tetap menggunakan pengaturannya.",
  "settings.totalTokensReminder": "Pengingat anggaran token",
  "settings.totalTokensReminderDescription":
    "Beri model anggaran token tetap dan beri tahu sisa anggarannya pada setiap giliran dalam sesi baru dan sesi yang dipulihkan setelah aplikasi dimulai ulang. Pengingat ini tidak membatasi penggunaan token. Sesi aktif tetap menggunakan pengaturan saat ini.",
  "settings.uiFontSize": "Ukuran font antarmuka",
  "settings.uiFontSizeDescription":
    "Sesuaikan ukuran teks antarmuka tanpa mengubah ukuran ikon atau tata letak.",
  "settings.usage.activeDays": "Hari aktif",
  "settings.usage.activityTitle": "Aktivitas",
  "settings.usage.appUsageLoadingDescription":
    "Sedang membaca riwayat sesi aplikasi lokal. Proses ini mungkin memerlukan beberapa saat.",
  "settings.usage.appUsageRangeTitle": "Rentang waktu",
  "settings.usage.averageDailyCredits": "Rata-rata kredit harian",
  "settings.usage.billingBanner.apiKeys": "Kunci API",
  "settings.usage.billingBanner.buy": "Beli Coding Plan",
  "settings.usage.billingBanner.compactDescription":
    "Hubungkan akun {provider} untuk menyinkronkan data penggunaan.",
  "settings.usage.billingBanner.description":
    "Hubungkan akun {provider} untuk melihat manfaat Coding Plan Anda. Setelah pembelian atau penyiapan selesai, lanjutkan menulis kode di Quin.",
  "settings.usage.billingBanner.title": "Coding Plan {provider}",
  "settings.usage.billingBanner.usageDetails": "Rincian penggunaan",
  "settings.usage.cacheHitRate": "Rasio hit cache",
  "settings.usage.calls": "Panggilan",
  "settings.usage.checkApiKey": "Periksa akun",
  "settings.usage.creditUnit": "kredit",
  "settings.usage.creditsTotal": "Total kredit",
  "settings.usage.currentStreak": "Hari aktif berturut-turut saat ini",
  "settings.usage.dailyChart.max": "Maksimum",
  "settings.usage.dailyChart.peak": "Hari dengan penggunaan tertinggi",
  "settings.usage.dailyChartDescription":
    "Tren penggunaan token per hari selama {days} hari.",
  "settings.usage.dailyChartTitle": "Grafik tren penggunaan token harian",
  "settings.usage.dayLabel.fri": "Jum",
  "settings.usage.dayLabel.mon": "Sen",
  "settings.usage.dayLabel.wed": "Rab",
  "settings.usage.duration.day": "hr",
  "settings.usage.duration.hour": "j",
  "settings.usage.duration.minute": "mnt",
  "settings.usage.duration.second": "dtk",
  "settings.usage.emptyDescription":
    "Belum ada data penggunaan untuk rentang waktu yang dipilih.",
  "settings.usage.emptyTitle": "Belum ada data penggunaan",
  "settings.usage.entitlementConcurrency": "Prioritas permintaan bersamaan",
  "settings.usage.entitlementConcurrencyValue": "{value}",
  "settings.usage.entitlementDescription":
    "Sinkronkan tingkat paket aktual, kuota prompt 5 jam, kuota mingguan, dan kuota alat bulanan dari akun Coding Plan yang terhubung.",
  "settings.usage.entitlementError":
    "Gagal memuat manfaat Coding Plan. Coba lagi nanti atau periksa konfigurasi penyedia.",
  "settings.usage.entitlementExpires": "Berakhir pada {date}",
  "settings.usage.entitlementFiveHourUsage": "Sisa kuota 5 jam",
  "settings.usage.entitlementHidden":
    "Penyedia menandai sisa kuota ini sebagai tersembunyi",
  "settings.usage.entitlementLoginRequired": "Perlu masuk",
  "settings.usage.entitlementMonthlyMcpUsage": "Panggilan alat",
  "settings.usage.entitlementNoPlan": "Tidak ada Coding Plan aktif",
  "settings.usage.entitlementNotConfigured":
    "Belum ada akun Coding Plan Z.ai atau BigModel yang terhubung untuk memeriksa kuota. Hubungkan akun Coding Plan terlebih dahulu.",
  "settings.usage.entitlementPlan": "Paket aktif",
  "settings.usage.entitlementPlanLevel": "Tingkat paket",
  "settings.usage.entitlementPolicyHint":
    "Besaran kuota mengikuti panduan penggunaan saat ini dan dapat berubah sesuai kebijakan platform.",
  "settings.usage.entitlementPromptCap": "Kuota prompt 5 jam",
  "settings.usage.entitlementPromptCapValue": "{value} prompt",
  "settings.usage.entitlementRealtime": "Disinkronkan dari API kuota penyedia",
  "settings.usage.entitlementRemaining": "Penggunaan alat",
  "settings.usage.entitlementResetAt": "Direset pada {time}",
  "settings.usage.entitlementResetTime": "Reset berikutnya",
  "settings.usage.entitlementServerMcpUsage": "Quin MCP",
  "settings.usage.entitlementStatusActive": "Aktif",
  "settings.usage.entitlementStatusError": "Kesalahan",
  "settings.usage.entitlementStatusLoading": "Memuat",
  "settings.usage.entitlementStatusLoginRequired": "Perlu masuk",
  "settings.usage.entitlementStatusNoPlan": "Tidak berlangganan",
  "settings.usage.entitlementStatusNotConfigured": "Belum dikonfigurasi",
  "settings.usage.entitlementTitle": "Manfaat Coding Plan",
  "settings.usage.entitlementTokenUsage":
    "{percent} dari kuota prompt 5 jam telah digunakan",
  "settings.usage.entitlementToolCap": "Kuota bulanan MCP/alat",
  "settings.usage.entitlementToolCapValue": "{value}/bulan",
  "settings.usage.entitlementUsageDetails": "Rincian penggunaan alat",
  "settings.usage.entitlementWeeklyUsage": "Sisa kuota mingguan",
  "settings.usage.error":
    "Gagal memuat statistik penggunaan. Coba lagi nanti atau periksa jaringan dan konfigurasi penyedia.",
  "settings.usage.estimationHint": "Perkiraan berdasarkan riwayat sesi lokal",
  "settings.usage.favoriteModel": "Model yang paling sering digunakan",
  "settings.usage.favoriteModelShare": "{share} dari total",
  "settings.usage.heatmap.intensity": "Intensitas puncak",
  "settings.usage.heatmap.less": "Lebih sedikit",
  "settings.usage.heatmap.more": "Lebih banyak",
  "settings.usage.heatmap.range.cumulative": "Kumulatif",
  "settings.usage.heatmap.range.daily": "Harian",
  "settings.usage.heatmap.range.weekly": "Mingguan",
  "settings.usage.heatmapCell": "{date}\n{tokens} token · {turns} pesan",
  "settings.usage.heatmapCumulativeCell":
    "Total hingga pekan {date}\n{tokens} token · {turns} pesan",
  "settings.usage.heatmapCumulativeToolCell":
    "Total hingga pekan {date}\n{tokens} token · {tools} penggunaan alat",
  "settings.usage.heatmapDescription":
    "Hari tersibuk adalah {day}, dengan sekitar {tokens} token.",
  "settings.usage.heatmapTitle": "Aktivitas token",
  "settings.usage.heatmapToolCell":
    "{date}\n{tokens} token · {tools} penggunaan alat",
  "settings.usage.heatmapWeeklyCell":
    "Pekan {date}\n{tokens} token · {turns} pesan",
  "settings.usage.heatmapWeeklyToolCell":
    "Pekan {date}\n{tokens} token · {tools} penggunaan alat",
  "settings.usage.lastRefreshTime": "Terakhir disegarkan: {time}",
  "settings.usage.lifetimePeakTokens": "Penggunaan token tertinggi",
  "settings.usage.lifetimeTotalTokens": "Total token",
  "settings.usage.loadingTitle": "Menghitung penggunaan",
  "settings.usage.longestSession": "Sesi terlama",
  "settings.usage.longestStreak": "Rekor hari aktif berturut-turut",
  "settings.usage.messages": "Pesan",
  "settings.usage.modelChart.cachedInput": "Dalam cache",
  "settings.usage.modelChart.input": "Masukan",
  "settings.usage.modelChart.other": "Model lainnya",
  "settings.usage.modelChart.output": "Keluaran",
  "settings.usage.modelChart.remoteTokens": "Dari API penggunaan model",
  "settings.usage.modelChart.uncachedInput": "Di luar cache",
  "settings.usage.modelChartDescription":
    "{model} saat ini memiliki porsi penggunaan terbesar, sekitar {share}.",
  "settings.usage.modelChartTitle": "Penggunaan model",
  "settings.usage.modelUsageTitle": "Penggunaan model",
  "settings.usage.peakHour": "Jam tersibuk",
  "settings.usage.peakHourTokens": "{tokens} token",
  "settings.usage.quotaTitle": "Sisa kuota",
  "settings.usage.range.30d": "30 hari terakhir",
  "settings.usage.range.7d": "7 hari terakhir",
  "settings.usage.range.all": "Sepanjang waktu",
  "settings.usage.refresh": "Segarkan",
  "settings.usage.remoteTokenHint":
    "Dari API penggunaan model penyedia yang dipilih",
  "settings.usage.sectionDescription":
    "Disusun dari riwayat sesi aplikasi yang tersimpan di perangkat.",
  "settings.usage.sectionDescriptionRemote":
    "Data penggunaan aktual token dan alat disinkronkan dari API pemantauan penyedia yang dipilih.",
  "settings.usage.sectionTitle": "Statistik penggunaan",
  "settings.usage.sessions": "Sesi",
  "settings.usage.sourceProvider": "Sumber: {provider}",
  "settings.usage.timesUnit": " kali",
  "settings.usage.tokenTotal": "Total penggunaan token",
  "settings.usage.tokenUnit": "token",
  "settings.usage.toolCallsEmpty": "Tidak ada panggilan alat dalam periode ini",
  "settings.usage.toolCallsTotal": "Panggilan alat",
  "settings.usage.toolCallsUnit": "panggilan",
  "settings.usage.toolChartDescription":
    "Jumlah panggilan Network Search, Web Reader, dan Zread dari API penggunaan alat penyedia yang dipilih.",
  "settings.usage.toolChartTitle": "Rincian penggunaan per alat",
  "settings.usage.toolUsageTitle": "Penggunaan alat",
  "settings.usage.totalTokens": "Penggunaan token",
  "settings.usage.totalUsageDuration": "Total durasi penggunaan",
  "settings.usage.trendsTitle": "Tren penggunaan",
  "settings.usage.unknownModel": "Model tidak dikenal",
  "settings.usageDataRetention": "Retensi data penggunaan",
  "settings.usageDataRetention.option.180": "180 hari",
  "settings.usageDataRetention.option.30": "30 hari",
  "settings.usageDataRetention.option.365": "365 hari",
  "settings.usageDataRetention.option.90": "90 hari",
  "settings.usageDataRetention.option.forever": "Simpan selamanya",
  "settings.usageDataRetention.saveError":
    "Gagal menyimpan retensi data penggunaan.",
  "settings.usageDataRetentionDescription":
    "Berapa lama detail penggunaan permintaan model, giliran, dan panggilan alat disimpan. Menyimpan selamanya membuat penggunaan disk bertambah seiring waktu; dengan periode terbatas, catatan lama dihapus pada penulisan penggunaan berikutnya dan perubahan berlaku setelah Agen dimulai lagi.",
  "settings.usageDescription":
    "Lihat perkiraan aktivitas dan penggunaan model berdasarkan data gabungan dari sesi lokal.",
  "settings.usageTitle": "Statistik penggunaan",
  "settings.voice.autoSend": "Kirim otomatis",
  "settings.voice.autoSendHint.auto":
    "Transkrip dikirim begitu siap — sama seperti Anda menekan kirim. Jika Anda tidak sedang melihat, pesan yang salah dengar sudah terlanjur terkirim.",
  "settings.voice.autoSendHint.autoWithUndo":
    "Transkrip dikirim {seconds} detik kemudian. Sampai saat itu muncul bilah urungkan di atas kotak masukan; tekan urungkan dan tidak ada yang terkirim (teks tetap di kotak masukan).",
  "settings.voice.autoSendHint.confirm":
    "Transkrip hanya disisipkan ke kotak masukan; Anda yang menekan kirim. Kata yang salah dengar masih bisa diperbaiki, dan Anda selalu menentukan apa yang terkirim.",
  "settings.voice.autoSendOption.auto": "Kirim otomatis",
  "settings.voice.autoSendOption.autoWithUndo":
    "Kirim otomatis dengan jendela urungkan",
  "settings.voice.autoSendOption.confirm":
    "Hanya sisipkan, tunggu konfirmasi (bawaan)",
  "settings.voice.autoSendWarn.auto":
    "Ini mengirim konten langsung ke model: kata yang salah dengar, atau kalimat yang belum selesai Anda ucapkan, tidak ditahan untuk konfirmasi.",
  "settings.voice.autoSendWarn.autoWithUndo":
    "Pesan yang sudah terkirim tidak dapat ditarik dari percakapan — “urungkan” di sini adalah berubah pikiran sebelum terkirim, dan begitu jendelanya tertutup pesan sudah pergi.",
  "settings.voice.description":
    "Penyedia mana yang mentranskripsi masukan mikrofon, bahasa apa yang Anda ucapkan, dan apakah transkrip dikirim untuk Anda. Biarkan kedua kolom transkripsi di “Otomatis” dan perutean mengikuti kemampuan serta mendeteksi bahasa sendiri.",
  "settings.voice.destination": "Ke mana rekaman Anda pergi",
  "settings.voice.destination.lan":
    "Rekaman Anda hanya menuju endpoint jaringan privat {host}; tidak pernah keluar dari jaringan Anda.",
  "settings.voice.destination.machine":
    "Rekaman Anda hanya menuju endpoint lokal {host}; tidak pernah keluar dari mesin ini.",
  "settings.voice.destination.providers":
    "Rekaman Anda akan diunggah ke salah satu penyedia transkripsi yang Anda konfigurasi: {labels}.",
  "settings.voice.destination.public": "Rekaman Anda akan diunggah ke {host}.",
  "settings.voice.destinationFact":
    "Selama transkripsi, rekaman ditulis sebentar ke folder .quin/voice/ di ruang kerja Anda dan dihapus begitu transkripsi selesai, baik berhasil maupun gagal. Quin Work tidak menyimpan salinan dan tidak meneruskan apa pun.",
  "settings.voice.dictation.hold": "Tahan untuk mendikte",
  "settings.voice.dictation.holdHint":
    "Tahan di dalam aplikasi untuk mendikte ke kotak masukan",
  "settings.voice.dictation.recording": "Tekan pintasan…",
  "settings.voice.dictation.title": "Dikte",
  "settings.voice.dictation.toggle": "Alihkan pintasan dikte",
  "settings.voice.dictation.toggleHint":
    "Tekan sekali untuk mulai mendikte, tekan lagi untuk berhenti",
  "settings.voice.dictation.unset": "Belum diatur",
  "settings.voice.globalHotkey": "Pintasan global",
  "settings.voice.globalHotkey.status.failed":
    "Permintaan pendaftaran gagal. Coba lagi.",
  "settings.voice.globalHotkey.status.invalid":
    "Kombinasi tersimpan tidak valid (perlu setidaknya satu modifier); tidak ada yang didaftarkan.",
  "settings.voice.globalHotkey.status.invalidKey":
    "Kombinasi ini tidak diterima, jadi tidak ada yang didaftarkan.",
  "settings.voice.globalHotkey.status.needKey":
    "Belum ada kombinasi yang direkam; tidak ada yang didaftarkan.",
  "settings.voice.globalHotkey.status.off": "Mati",
  "settings.voice.globalHotkey.status.registered": "Terdaftar {hotkey}",
  "settings.voice.globalHotkey.status.unavailable":
    "Kombinasi ini dipakai sistem atau aplikasi lain, jadi tidak didaftarkan. Coba yang lain.",
  "settings.voice.globalHotkey.status.unregistered": "Belum terdaftar.",
  "settings.voice.globalHotkeyClearAria": "Hapus pintasan global",
  "settings.voice.globalHotkeyDisabledHint":
    "Selama sakelar mati, tidak ada pintasan seluruh sistem yang didaftarkan.",
  "settings.voice.globalHotkeyHint":
    "Jika aktif, kombinasi ini memulai atau menghentikan masukan suara meskipun aplikasi tidak sedang fokus (Anda di jendela lain). Nonaktif secara bawaan.",
  "settings.voice.globalHotkeyKey": "Kombinasi tombol",
  "settings.voice.globalHotkeyKeyHint":
    "Klik Rekam dan tekan kombinasinya sekali. Perlu setidaknya satu modifier (Ctrl / Cmd / Alt), misalnya Ctrl+Shift+V.",
  "settings.voice.globalHotkeyPendingSave": "Berlaku setelah disimpan.",
  "settings.voice.globalHotkeyPrivacy":
    "Saat aplikasi tidak fokus, menekan kombinasi ini mulai merekam; audio tetap hanya menuju layanan transkripsi yang Anda konfigurasi.",
  "settings.voice.globalHotkeyRecord": "Rekam",
  "settings.voice.globalHotkeyRecording": "Tekan tombol…",
  "settings.voice.globalHotkeyRecordingHint":
    "Esc untuk batal · Backspace untuk mengosongkan",
  "settings.voice.language": "Bahasa lisan",
  "settings.voice.languageAuto": "Deteksi otomatis",
  "settings.voice.languageHint":
    "Deteksi otomatis salah membaca frasa pendek (mis. “buat dua kolom”); menetapkan bahasa yang biasa Anda pakai lebih andal.",
  "settings.voice.microphone": "Mikrofon",
  "settings.voice.microphoneDefault": "Bawaan sistem",
  "settings.voice.microphoneHint": "Dipakai untuk dikte masukan suara",
  "settings.voice.provider": "Penyedia transkripsi",
  "settings.voice.providerAuto": "Otomatis (rute berdasarkan kemampuan)",
  "settings.voice.providerEmpty":
    "Belum ada penyedia yang mengaktifkan kemampuan “ucapan ke teks”. Aktifkan pada salah satu di Penyedia model, jika tidak masukan suara tidak dapat bekerja.",
  "settings.voice.providerHint":
    "Hanya menampilkan penyedia yang mengaktifkan kemampuan “ucapan ke teks” di Penyedia model.",
  "settings.voice.saved":
    "Tersimpan — berlaku untuk rekaman atau baca dengan suara berikutnya.",
  "settings.voice.speed": "Kecepatan",
  "settings.voice.speedAuto": "Otomatis",
  "settings.voice.speedHint":
    "Pengali kecepatan pemutaran untuk baca dengan suara; biarkan kosong untuk bawaan penyedia.",
  "settings.voice.synthesisProvider": "Penyedia suara",
  "settings.voice.synthesisProviderEmpty":
    "Belum ada penyedia yang mengaktifkan kemampuan “sintesis suara”. Aktifkan pada salah satu di Penyedia model, jika tidak baca dengan suara tidak dapat bekerja.",
  "settings.voice.synthesisProviderHint":
    "Hanya menampilkan penyedia yang mengaktifkan kemampuan “sintesis suara” di Penyedia model.",
  "settings.voice.local.title": "Transkripsi lokal",
  "settings.voice.local.remoteProvider": "Penyedia jarak jauh",
  "settings.voice.local.remotePreset.deepseek": "DeepSeek ASR",
  "settings.voice.local.remotePreset.siliconflow": "SiliconFlow (SenseVoice)",
  "settings.voice.local.remotePreset.groq": "Groq (Whisper Turbo)",
  "settings.voice.local.remotePreset.openai": "OpenAI Transcribe",
  "settings.voice.local.remotePreset.custom": "Kompatibel OpenAI / di-hosting sendiri",
  "settings.voice.local.remoteTest": "Uji koneksi",
  "settings.voice.local.remoteSave": "Simpan dan terapkan",
  "settings.voice.local.remoteSaved": "Tersimpan",
  "settings.voice.local.remoteModelCustom": "Kustom…",
  "settings.voice.local.remoteBaseUrlRequired": "Masukkan alamat API",
  "settings.voice.local.remoteTestUnavailable":
    "Uji koneksi tidak tersedia di platform ini",
  "settings.voice.local.remoteProtocol": "Protokol antarmuka",
  "settings.voice.local.remoteProtocolOpenai": "Kompatibel OpenAI",
  "settings.voice.local.remoteProtocolDeepseek": "DeepSeek",
  "settings.voice.local.remoteBaseUrl": "Alamat API",
  "settings.voice.local.remoteBaseUrlHint":
    "Boleh isi origin, …/v1, atau endpoint lengkap. Kompatibel OpenAI memakai /audio/transcriptions; DeepSeek memakai /v1/tools/asr.",
  "settings.voice.local.remoteApiKey": "Kunci API",
  "settings.voice.local.remoteApiKeyHint":
    "Disimpan di kredensial terenkripsi perangkat ini, tidak pernah di file pengaturan.",
  "settings.voice.local.remoteApiKeySaved": "Tersimpan (masukkan nilai baru untuk mengganti)",
  "settings.voice.local.remoteModel": "Model",
  "settings.voice.local.remoteModelHint":
    "Mis. whisper-1, FunAudioLLM/SenseVoiceSmall; kosongkan agar server menentukan.",
  "settings.voice.local.remoteDirectDescription":
    "ASR jarak jauh memanggil endpoint di atas secara langsung: rekaman diunggah ke sana, waktu tunggu sekitar {timeout} dtk, hasilnya dimasukkan ke kolom input.",
  "settings.voice.local.recommendation":
    "Untuk rapat sehari-hari dalam Mandarin, Inggris, Jepang, Korea, atau Kanton, utamakan SenseVoice (tanda baca lengkap, tercepat). Beralih ke Whisper untuk bahasa yang jarang seperti Rusia, Jerman, atau Prancis.",
  "settings.voice.local.remoteProviderHint":
    "Hanya menampilkan penyedia dengan endpoint API yang dikonfigurasi. Transkripsi jarak jauh dikirim ke endpoint /audio/transcriptions yang kompatibel OpenAI.",
  "settings.voice.local.tab.local": "Pengenalan lokal",
  "settings.voice.local.tab.remote": "ASR jarak jauh",
  "settings.voice.local.whisperBaseDescription":
    "99 bahasa · ringan dan cepat · cocok untuk perangkat kelas bawah",
  "settings.voice.local.remoteDescription":
    "ASR jarak jauh menggunakan penyedia transkripsi yang Anda konfigurasi di Pengaturan model: rekaman diunggah ke penyedia tersebut dan hasilnya dimasukkan ke kolom input.",
  "settings.voice.local.sensevoiceDescription":
    "Terbaik untuk Mandarin, Inggris, Jepang, Korea, dan Kanton · tanda baca lengkap · sangat cepat",
  "settings.voice.local.whisperDescription":
    "99 bahasa · akurasi lebih tinggi · ukuran lebih besar",
  "settings.voice.local.inUse": "Sedang digunakan",
  "settings.voice.local.use": "Gunakan",
  "settings.voice.local.description":
    "Audio hanya diproses di perangkat ini dan tidak keluar darinya. Mesin dan model (sekitar 200–300 MB) diunduh saat pertama kali digunakan; jika pengenalan lokal gagal, Quin beralih ke penyedia transkripsi dan menampilkan alasannya.",
  "settings.voice.local.enabled": "Aktifkan transkripsi lokal",
  "settings.voice.local.model": "Model pengenalan",
  "settings.voice.local.ready": "Siap · {size}",
  "settings.voice.local.download": "Unduh dan aktifkan",
  "settings.voice.local.remove": "Hapus (bebaskan {size})",
  "settings.voice.local.enginePath": "Folder mesin (kosong = bawaan)",
  "settings.voice.title": "Suara",

  "settings.meeting.title": "Asisten rapat",
  "settings.meeting.detectEnabled": "Beri tahu saat aplikasi rapat terdeteksi",
  "settings.meeting.detectEnabledHint": "Deteksi hanya membaca status pemakaian mikrofon sistem; audio tidak diambil sampai Anda menekan Mulai merekam.",
  "settings.meeting.cooldown": "Jeda pemberitahuan",
  "settings.meeting.cooldownHint": "Aplikasi yang sama tidak diberi tahu lagi selama jeda.",
  "settings.meeting.cooldownOption": "{minutes} mnt",
  "settings.meeting.systemAudio": "Rekam audio sistem",
  "settings.meeting.systemAudioHint": "Juga merekam peserta jarak jauh; tanpa izin audio sistem otomatis hanya mikrofon.",
  "settings.meeting.retention": "Penyimpanan riwayat",
  "settings.meeting.retentionHint": "Rapat yang selesai dibersihkan otomatis setelah masa simpan (termasuk teks dan ringkasan).",
  "settings.meeting.retentionForever": "Simpan selamanya",
  "settings.meeting.retentionDays": "{days} hari",
  "settings.meeting.extraAppsHint": "Opsional: nama proses dipisah koma untuk perangkat lunak rapat yang tidak ada di atas.",
  "settings.meeting.apps": "Aplikasi rapat yang dikenali",
  "settings.meeting.appsHint": "Anda diberi tahu saat aplikasi terpilih memakai mikrofon; hanya pemberitahuan, tidak pernah merekam otomatis.",
  "settings.meeting.extraAppsAdvanced": "Aplikasi khusus (lanjutan)",
  "settings.meeting.engine": "Mesin suara lokal",

  "settings.meeting.engineHint": "Teks langsung mengikuti konfigurasi: jika transkripsi lokal aktif, mesin lokal harus siap; jika tidak, penyedia model dengan kemampuan “Pengenalan suara (ASR)” digunakan. Anda tetap bisa merekam saat belum siap, tetapi teks tidak dibuat.",
  "settings.meeting.engineRecheck": "Periksa ulang mesin",

  "settings.meeting.engineStatus.ready": "Siap",
  "settings.meeting.engineStatus.missing": "Belum siap",
  "settings.meeting.engineStatus.checking": "Memeriksa",  "settings.meeting.appsAll": "Semua aplikasi",
  "settings.meeting.appsSelected": "{count} dipilih",
  "settings.meeting.appsNone": "Tidak ada dipilih",
  "settings.meeting.appsSelectAll": "Pilih semua",
  "settings.meeting.appsClear": "Bersihkan",  "settings.meeting.engineChecking": "Memeriksa status mesin…",
  "settings.meeting.engineReady": "Siap: rapat mendapat teks langsung.",
  "settings.meeting.engineMissing": "Belum siap: bisa merekam, tetapi tanpa teks. Aktifkan transkripsi lokal di Suara atau centang Pengenalan suara (ASR) untuk model di Model.",
  "settings.meeting.privacy": "Privasi: audio diproses lokal dan tidak pernah disimpan; catatan rapat tersimpan di basis data lokal.",
  "settings.meeting.micDevice": "Mikrofon rapat",
  "settings.meeting.micDeviceHint": "Mikrofon untuk menangkap rapat; biarkan kosong agar mengikuti pengaturan input suara atau default sistem",
  "settings.meeting.language": "Bahasa pengenalan",
  "settings.meeting.languageHint": "Pengenalan lokal mendeteksi bahasa secara otomatis; ASR jarak jauh menggunakan petunjuk ini",
  "settings.meeting.languageAuto": "Otomatis",
  "settings.meeting.languageOption.zh": "Mandarin",
  "settings.meeting.languageOption.en": "Inggris",
  "settings.meeting.languageOption.ja": "Jepang",
  "settings.meeting.languageOption.ko": "Korea",
  "settings.meeting.languageOption.yue": "Kanton",
  "settings.meeting.speakerGuess": "Tebak nama pembicara dengan AI",
  "settings.meeting.speakerGuessHint": "Setelah rapat berakhir, gunakan model utama saat ini untuk menebak nama dari perkenalan diri/panggilan dan petunjuk lain (hanya mengirim teks transkrip; bisa dimatikan kapan saja)",
  "settings.meeting.speakerDisplay": "Tampilan pembicara",
  "settings.meeting.speakerDisplayHint": "Cara pembicara ditampilkan di subtitel",
  "settings.meeting.speakerModel": "Model pengenalan pembicara",
  "settings.meeting.speakerModelMissing": "Model pengenalan pembicara (CAM++) belum diunduh, sehingga pengelompokan pembicara tidak tersedia. Gunakan tombol di kanan untuk mengunduhnya, atau unduh ulang mesin di Suara › Transkripsi lokal.",
  "settings.meeting.speakerModelDownload": "Unduh model pembicara",
  "settings.meeting.speakerModelDownloading": "Mengunduh…",
  "settings.meeting.speakerModelFailed": "Gagal mengunduh: {error}",
  "settings.meeting.speakerDisplay.name": "Nama",
  "settings.meeting.speakerDisplay.nameNumber": "Nama (Pembicara N)",
  "settings.meeting.speakerDisplay.number": "Hanya nomor",
  "settings.meeting.echoDedupe": "Deduplikasi gema",
  "settings.meeting.echoDedupeHint": "Saat memakai speaker, mikrofon menangkap ulang suara remote; buang teks lokal yang duplikat",
  "settings.meeting.autoEnd": "Akhiri otomatis saat ditutup",
  "settings.meeting.autoEndHint": "Mengakhiri perekaman otomatis 30 detik setelah aplikasi rapat ditutup (bisa dibatalkan)",
  "settings.meeting.incrementalSummary": "Ringkasan inkremental langsung",
  "settings.meeting.incrementalSummaryHint": "Selama merekam, segarkan ringkasan setiap menit dengan transkrip baru (memanggil model beberapa kali)",
  "settings.meeting.platformNote": "Di Windows aplikasi rapat dideteksi akurat lewat pemakaian mikrofon sistem; di macOS/Linux versi pertama memberi tahu berdasarkan proses aplikasi rapat yang dikenal.",  "settings.voice.undoSeconds": "Jendela urungkan",
  "settings.voice.undoSecondsHint":
    "Berapa lama Anda bisa berubah pikiran sebelum kirim otomatis, 1–30 detik. Hanya berlaku untuk “Kirim otomatis dengan jendela urungkan”.",
  "settings.voice.voice": "Suara",
  "settings.voice.voiceHint":
    "Nama suara dari penyedia Anda (mis. alloy). Penamaannya berbeda antar penyedia, jadi ini teks bebas; biarkan kosong untuk suara bawaan penyedia.",
  "settings.voice.voicePlaceholder": "Kosong = suara bawaan penyedia",
  "settings.webPush": "Notifikasi browser",
  "settings.webPushDenied":
    "Browser menolak izin notifikasi. Izinkan notifikasi di pengaturan situs, lalu coba lagi.",
  "settings.webPushDescription":
    "Jika aktif, kemajuan sesi muncul di notifikasi sistem meskipun halaman berada di latar belakang. Mengklik notifikasi akan kembali ke sesi tersebut.",
  "settings.webPushFailed":
    "Tidak dapat mengaktifkan notifikasi push. Silakan coba lagi.",
  "settings.webPushServerUnavailable":
    "Tidak dapat menghubungi server untuk kunci push. Pastikan Anda sudah masuk ke server ini, lalu coba lagi.",
  "settings.webPushUnsupported":
    "Browser atau lingkungan ini tidak mendukung notifikasi push.",
  "settings.workspaceFileSearch.description":
    "Edit aturan .quinignore dengan sintaks .gitignore untuk mengatur cakupan pencarian file di workspace. Aturan berlaku pada pencarian berikutnya setelah disimpan.",
  "settings.workspaceFileSearch.editorLabel":
    "Editor aturan pengecualian pencarian workspace",
  "settings.workspaceFileSearch.loadFailed":
    "Gagal memuat aturan pengecualian. Periksa log",
  "settings.workspaceFileSearch.noWorkspace":
    "Belum ada workspace yang terbuka, sehingga aturan pengecualian pencarian tidak dapat diatur.",
  "settings.workspaceFileSearch.restoreDefaults": "Pulihkan aturan default",
  "settings.workspaceFileSearch.resync": "Sinkronkan dari .gitignore",
  "settings.workspaceFileSearch.reveal": "Tampilkan lokasi file",
  "settings.workspaceFileSearch.revealHint":
    "Simpan terlebih dahulu. File .quinignore berada di direktori akar workspace",
  "settings.workspaceFileSearch.save": "Simpan",
  "settings.workspaceFileSearch.saveFailed": "Gagal menyimpan. Periksa log",
  "settings.workspaceFileSearch.saved":
    "Tersimpan. Aturan berlaku pada pencarian berikutnya",
  "settings.workspaceFileSearch.templateHint":
    ".quinignore belum ada. Pratinjau awal di bawah ini berisi salinan .gitignore dan aturan pengecualian default. Isinya baru ditulis ke workspace setelah Anda menyimpannya.",
  "settings.workspaceFileSearch.title": "Cakupan pencarian workspace",
  "settings.workspaceFileSearch.transformFailed":
    "Gagal menerapkan operasi pada bagian ini. Periksa log",
  "settings.workspaceFileSearch.unsaved": "Perubahan belum disimpan",
  "settings.wrapLongLines": "Bungkus baris panjang",
  "settings.wrapLongLinesDescription":
    "Bungkus baris kode yang panjang secara otomatis.",
  "settingsSync.action.finish": "Mulai gunakan Quin",
  "settingsSync.action.importSelected": "Impor item yang dipilih",
  "settingsSync.action.importing": "Mengimpor...",
  "settingsSync.action.rescan": "Pindai lagi",
  "settingsSync.action.rescanning": "Memindai...",
  "settingsSync.action.skip": "Lain kali",
  "settingsSync.agent.agents": ".agents bersama",
  "settingsSync.agent.augment": "Augment",
  "settingsSync.agent.claudeCode": "Claude Code",
  "settingsSync.agent.codeBuddy": "CodeBuddy",
  "settingsSync.agent.workbuddy": "WorkBuddy",
  "settingsSync.agent.reasonix": "Reasonix",
  "settingsSync.agent.codexCli": "Codex CLI",
  "settingsSync.agent.continue": "Continue",
  "settingsSync.agent.goose": "Goose",
  "settingsSync.agent.kiroCli": "Kiro CLI",
  "settingsSync.agent.openClaw": "OpenClaw",
  "settingsSync.agent.openCode": "OpenCode",
  "settingsSync.agent.qode": "Qoder",
  "settingsSync.agent.qodeCn": "Qoder CN",
  "settingsSync.agent.quin": "Agen Quin Work",
  "settingsSync.agent.qwenCode": "Qwen Code",
  "settingsSync.agent.roo": "Roo Code",
  "settingsSync.agent.trae": "Trae",
  "settingsSync.agent.traeCn": "Trae CN",
  "settingsSync.agent.windsurf": "Windsurf",
  "settingsSync.category.default.description": "Pengaturan yang dapat diimpor.",
  "settingsSync.category.providers": "Penyedia model",
  "settingsSync.category.providers.description": "Model dan kredensial",
  "settingsSync.category.skills": "Skill",
  "settingsSync.category.skills.description":
    "Salin alur kerja SKILL.md lokal dari agen eksternal",
  "settingsSync.complete.finished": "Proses impor telah selesai.",
  "settingsSync.complete.summary":
    "{successCount} item diimpor, {skippedCount} dilewati, {failedCount} gagal.",
  "settingsSync.complete.title": "Impor pengaturan selesai",
  "settingsSync.dialog.description":
    "Hanya item yang belum ada yang akan diimpor. Pengaturan yang sudah ada akan dilewati secara otomatis.",
  "settingsSync.dialog.title": "Impor pengaturan",
  "settingsSync.discovery.agentCount": "Agen yang ditemukan: {count}",
  "settingsSync.discovery.categoryCount": "Kategori yang ditemukan: {count}",
  "settingsSync.discovery.continue": "Lanjutkan",
  "settingsSync.discovery.description":
    "Pengaturan agen yang dapat diimpor tidak lagi dipindai secara otomatis.",
  "settingsSync.discovery.error": "Pemindaian gagal: {error}",
  "settingsSync.discovery.helper":
    "Hanya item yang belum ada yang akan diimpor. Pengaturan Quin Anda saat ini tidak akan ditimpa.",
  "settingsSync.discovery.title": "Ditemukan pengaturan yang dapat diimpor",
  "settingsSync.importing.currentTask": "Saat ini: {agent} / {category}",
  "settingsSync.importing.finalizing": "Merampungkan hasil impor...",
  "settingsSync.importing.progressLabel": "Progres keseluruhan",
  "settingsSync.importing.summary.failed": "{count} gagal",
  "settingsSync.importing.summary.skipped": "{count} dilewati",
  "settingsSync.importing.summary.success": "{count} selesai",
  "settingsSync.importing.title": "Sedang mengimpor pengaturan",
  "settingsSync.selection.clearAll": "Batalkan semua pilihan",
  "settingsSync.selection.reloading":
    "Menyegarkan daftar pengaturan yang dapat diimpor...",
  "settingsSync.selection.selectAll": "Pilih semua",
  "settingsSync.selection.selectedCategoryCount": "{count} dipilih",
  "settingsSync.status.failed": "Gagal",
  "settingsSync.status.pending": "Menunggu",
  "settingsSync.status.running": "Sedang mengimpor",
  "settingsSync.status.skipped": "Dilewati",
  "settingsSync.status.success": "Selesai",
  "settingsSync.unit.categoryCount": "{count} kategori",
  "settingsSync.unit.itemCount": "{count} item",
  "sidePane.addTab": "Tambahkan tab",
  "sidePane.attachmentPreview": "Lampiran",
  "sidePane.closeAllTabs": "Tutup semua tab",
  "sidePane.closeCurrentTab": "Tutup tab",
  "sidePane.closeOtherTabs": "Tutup tab lain",
  "sidePane.closePanel": "Tutup panel kanan",
  "sidePane.closeTab": "Tutup {title}",
  "sidePane.closedRelativeTime": "Ditutup {time}",
  "sidePane.collapse": "Ciutkan panel samping",
  "sidePane.enterFullscreen": "Bentangkan panel",
  "sidePane.exitFullscreen": "Pulihkan panel",
  "sidePane.expand": "Perluas panel samping",
  "sidePane.fileTree": "Berkas",
  "sidePane.fullView.collapseMessages": "Ciutkan pesan",
  "sidePane.fullView.enter": "Masuk ke tampilan penuh",
  "sidePane.fullView.exit": "Keluar dari tampilan penuh",
  "sidePane.fullView.expandMessages": "Perluas pesan",
  "sidePane.fullView.handle":
    "Seret untuk memindahkan · Klik untuk melihat opsi",
  "sidePane.fullView.minimize": "Minimalkan editor",
  "sidePane.fullView.openAnswer": "Tampilkan pesan",
  "sidePane.fullView.openConversation": "Buka dalam tampilan penuh",
  "sidePane.fullView.restore": "Pulihkan editor",
  "sidePane.fullView.statusIdle": "Siaga",
  "sidePane.fullView.statusRunning": "Sedang berjalan",
  "sidePane.launcher.browser":
    "Jelajahi situs web dan lihat pratinjau aplikasi.",
  "sidePane.launcher.canvas": "Lihat artefak percakapan di kanvas.",
  "sidePane.launcher.developer-tools": "Periksa dan debug aplikasi.",
  "sidePane.launcher.review": "Tinjau perubahan kode dan diff.",
  "sidePane.launcher.selection-side-conversation":
    "Lanjutkan percakapan di panel samping.",
  "sidePane.launcher.terminal": "Jalankan perintah dan lihat output-nya.",
  "sidePane.maximize": "Perluas panel",
  "sidePane.noTabsFound": "Tidak ada tab yang ditemukan.",
  "sidePane.openFile": "Buka file",
  "sidePane.openFile.category": "File",
  "sidePane.openFile.emptyQuery": "Ketik untuk mencari file",
  "sidePane.openFileDescription":
    "Buka file dari workspace saat ini di panel samping.",
  "sidePane.openFileEmpty": "Tidak ada file yang ditemukan.",
  "sidePane.openFileLoading": "Memuat file...",
  "sidePane.openFilePlaceholder": "Cari file di workspace saat ini...",
  "sidePane.openPanel": "Buka panel kanan",
  "sidePane.launcher.empty": "Belum ada plugin",
  "sidePane.launcher.viewAllPlugins": "Lihat semua plugin",
  "sidePane.newTab": "Tab baru",
  "sidePane.openTab": "Tab baru",
  "sidePane.openTabDescription": "Pilih tab untuk dibuka di panel samping.",
  "sidePane.openTabs": "Tab terbuka",
  "sidePane.openedRelativeTime": "Dibuka {time}",
  "sidePane.pluginUi": "Plugin",
  "sidePane.recentlyClosedTabs": "Tab yang baru ditutup",
  "sidePane.restoreSize": "Pulihkan lebar panel",
  "sidePane.review": "Tinjauan",
  "sidePane.searchTabs": "Cari tab...",
  "sidePane.selectionChat": "Percakapan sampingan",
  "sidePane.subagent": "Subagen",
  "sidePane.subagentDirectory": "Daftar subagen",
  "sidePane.tabOverview": "Cari tab",
  "sidePane.time.daysAgo": "{count} hari lalu",
  "sidePane.time.hoursAgo": "{count} jam lalu",
  "sidePane.time.justNow": "baru saja",
  "sidePane.time.minutesAgo": "{count} menit lalu",
  "sidePane.workflowActor": "Subagen alur kerja",
  "sidePane.workflowArtifact": "Artefak",
  "sidePane.workflowDirectory": "Daftar eksekusi alur kerja",
  "sidePane.workflowRun": "Eksekusi alur kerja",
  "sidePane.workflowScript": "Langkah skrip",
  "sidebar.exportLogs": "Ekspor log",
  "sidebar.exportLogs.error": "Gagal mengekspor log: {error}",
  "sidebar.exportLogs.pending": "Mengekspor log...",
  "sidebar.menu.community": "Komunitas",
  "sidebar.newTask": "Tugas baru",
  "sidebar.profile.accountId": "ID: {id}",
  "sidebar.profile.copyUserId": "Klik untuk menyalin ID pengguna",
  "sidebar.profile.notLoggedIn": "Hubungkan",
  "sidebar.profile.userIdCopied": "ID pengguna disalin",
  "sidebar.profile.userIdCopyFailed": "Gagal menyalin. Coba lagi",
  "sidebar.settings.interfaceZoom": "Skala antarmuka",
  "sidebar.settings.locale.en-US": "English",
  "sidebar.settings.locale.zh-CN": "中文简体",
  "sidebar.settings.systemDefault": "Default sistem",
  "sidebar.settings.theme.dark": "Tema gelap",
  "sidebar.settings.theme.light": "Tema terang",
  "sidebar.settings.theme.zai-dark": "Tema gelap",
  "sidebar.settings.theme.zai-light": "Tema terang",
  "sidebar.usage.plan.audienceIndividual": "Individu",
  "sidebar.usage.plan.audienceTeam": "Tim",
  "sidebar.usage.plan.codingPlanTitle": "Coding Plan",
  "sidebar.usage.plan.currentPlan": "Tingkat paket",
  "sidebar.usage.plan.expires": "Direset",
  "sidebar.usage.plan.fiveHour": "5 jam",
  "sidebar.usage.plan.hidden":
    "Penyedia menandai sisa kuota ini sebagai tersembunyi",
  "sidebar.usage.plan.loading": "Menyinkronkan...",
  "sidebar.usage.plan.loginRequired": "Masuk untuk melihat penggunaan paket.",
  "sidebar.usage.plan.mcp": "Quin MCP",
  "sidebar.usage.plan.modelUsage": "Penggunaan model",
  "sidebar.usage.plan.noLimits": "Rincian kuota tidak tersedia.",
  "sidebar.usage.plan.noPlan": "Tidak ada Coding Plan aktif",
  "sidebar.usage.plan.noPlanShort": "Tidak ada paket",
  "sidebar.usage.plan.notConfigured":
    "Tidak ditemukan akun Coding Plan yang terhubung.",
  "sidebar.usage.plan.open": "Selengkapnya",
  "sidebar.usage.plan.openStats": "Statistik penggunaan",
  "sidebar.usage.plan.otherLimit": "Kuota",
  "sidebar.usage.plan.percentUsed": "{percent}% terpakai",
  "sidebar.usage.plan.planTypeValue": "Paket: {plan}",
  "sidebar.usage.plan.quinMcp": "MCP Quin Work",
  "sidebar.usage.plan.quinMcpDescription":
    "Kuota agregat harian untuk MCP plugin bawaan Quin Work",
  "sidebar.usage.plan.realtime": "Disinkronkan dari API kuota",
  "sidebar.usage.plan.refresh": "Segarkan kuota",
  "sidebar.usage.plan.refreshing": "Memperbarui kuota",
  "sidebar.usage.plan.remaining": "Sisa kuota alat",
  "sidebar.usage.plan.remainingShort": "Tersisa {value}",
  "sidebar.usage.plan.remainingValue": "Tersisa",
  "sidebar.usage.plan.resetAt": "Direset pada {time}",
  "sidebar.usage.plan.timeLimit": "Kuota waktu",
  "sidebar.usage.plan.title": "Sisa kuota",
  "sidebar.usage.plan.tokensLimit": "Kuota token",
  "sidebar.usage.plan.toolCalls": "Panggilan alat",
  "sidebar.usage.plan.total": "Total",
  "sidebar.usage.plan.unavailable": "Data manfaat paket belum tersedia.",
  "sidebar.usage.plan.updateFailed": "Kemungkinan ada masalah jaringan",
  "sidebar.usage.plan.updated": "Kuota telah diperbarui",
  "sidebar.usage.plan.weekly": "Mingguan",
  "skin.blurPanel": "Kaca buram",
  "skin.browse": "Telusuri…",
  "skin.clear": "Bersihkan",
  "skin.description":
    "Setelah diaktifkan, wallpaper berada di belakang antarmuka dengan opasitas per zona, kaca buram, dan efek dinamis.",
  "skin.effect": "Efek dinamis",
  "skin.effect.aurora": "Aurora",
  "skin.effect.none": "Tidak ada",
  "skin.effect.snow": "Salju",
  "skin.effect.stars": "Medan bintang",
  "skin.enabled": "Aktifkan skin",
  "skin.export": "Ekspor konfigurasi",
  "skin.glow.brightness": "Kecerahan",
  "skin.glow.collapse": "Ciutkan",
  "skin.glow.comet": "Mode komet",
  "skin.glow.configure": "Atur…",
  "skin.glow.direction": "Arah",
  "skin.glow.direction.alt": "Bolon-balik",
  "skin.glow.direction.ccw": "Berlawanan arah jarum jam",
  "skin.glow.direction.cw": "Searah jarum jam",
  "skin.glow.easing": "Peredaman",
  "skin.glow.glowBlur": "Sebaran pendar",
  "skin.glow.glowOpacity": "Intensitas pendar",
  "skin.glow.hotspot": "Titik panas",
  "skin.glow.hueCycle": "Siklus warna",
  "skin.glow.idleBack": "Jeda kembali ke diam",
  "skin.glow.mode.aurora": "Aurora (teknologis)",
  "skin.glow.mode.custom": "Kustom",
  "skin.glow.mode.lounge": "Lounge (lembut)",
  "skin.glow.mode.reactive": "Reaktif (mengikuti status)",
  "skin.glow.night": "Peredupan malam",
  "skin.glow.period": "Periode",
  "skin.glow.presetName": "Nama preset",
  "skin.glow.presetSave": "Simpan",
  "skin.glow.presets": "Preset saya",
  "skin.glow.state.blur": "Redup saat blur",
  "skin.glow.state.done": "Kilau saat selesai",
  "skin.glow.state.error": "Denyut galat",
  "skin.glow.state.focus": "Penguat fokus",
  "skin.glow.state.send": "Sapu saat kirim",
  "skin.glow.state.typing": "Percepatan saat mengetik",
  "skin.glow.state.working": "Aliran dan napas saat bekerja",
  "skin.glow.states": "Umpan balik status",
  "skin.glow.stops": "Titik warna",
  "skin.glow.title": "Tepi ambien kotak input",
  "skin.glow.trackWidth": "Lebar jalur",
  "skin.import": "Impor konfigurasi",
  "skin.status.error": "Titik galat",
  "skin.status.failOpacity": "Intensitas pendar",
  "skin.status.failPulse": "Pendar berdenyut titik galat",
  "skin.status.failSize": "Radius pendar",
  "skin.status.idle": "Titik diam",
  "skin.status.success": "Tanda berhasil",
  "skin.status.title": "Warna indikator status",
  "skin.status.unread": "Titik belum dibaca",
  "skin.tint": "Nuansa",
  "skin.tint.hint":
    "Format r,g,b (22,22,22 paling cocok untuk wallpaper gelap)",
  "skin.title": "Pengaturan skin",
  "skin.videoPaused": "Jeda",
  "skin.videoSpeed": "Kecepatan pemutaran",
  "skin.wallpaper": "Wallpaper",
  "skin.wallpaper.none": "Belum ada wallpaper",
  "skin.wallpaperBlur": "Blur wallpaper",
  "skin.zone.background": "Latar konten",
  "skin.zone.backgroundAlt": "Latar sekunder",
  "skin.zone.backgroundWinAlt": "Area utama",
  "skin.zone.border": "Batas",
  "skin.zone.card": "Kartu",
  "skin.zone.header": "Header",
  "skin.zone.input": "Input",
  "skin.zone.menu": "Menu",
  "skin.zone.panel": "Panel",
  "skin.zone.sidebar": "Bilah sisi",
  "skin.zone.surface": "Permukaan",
  "skin.zone.surfaceHover": "Permukaan saat kursor di atasnya",
  "skin.zone.terminal": "Terminal",
  "skin.zone.tooltip": "Tooltip",
  "skin.zones": "Opasitas per zona",
  "sourceServer.controllerUpdateAvailableToast":
    "Pembaruan Quin tersedia untuk {source}\nDesktop: {current} → {available}. Perbarui Quin agar versinya sesuai dengan sumber ini.",
  "sourceServer.updateAvailableToast":
    "Pembaruan tersedia untuk {source}\nVersi perangkat: {current} → {available}.",
  "sourceServer.updateCompletedToast":
    "{source} telah diperbarui dan terhubung kembali.",
  "sourceServer.updateFailedToast":
    "Gagal memperbarui {source}. Periksa log di bagian Perangkat jarak jauh, lalu coba lagi.",
  "sourceServer.updateRequiredToast":
    "{source} harus diperbarui sebelum dapat terhubung\nVersi saat ini: {current}. Versi yang diperlukan: {available}.",
  "sourceServer.updateStartedToast": "Memperbarui {source}…",
  "ssh.advancedOptions": "Opsi lanjutan",
  "ssh.assetInstallMode": "Metode pengunduhan sumber daya",
  "ssh.assetInstallMode.local-download-upload":
    "Unduh di perangkat lokal, lalu unggah",
  "ssh.assetInstallMode.remote-download": "Unduh di server jarak jauh",
  "ssh.assetInstallModeDescription":
    "Mengunduh di server jarak jauh mengurangi waktu tunggu unggahan, tetapi server harus dapat mengakses CDN Quin dan memiliki alat untuk mengunduh, mengekstrak, serta memverifikasi checksum.",
  "ssh.auth.password": "Kata sandi",
  "ssh.auth.privateKey": "Kunci privat",
  "ssh.authMethod": "Metode autentikasi",
  "ssh.cancel": "Batal",
  "ssh.configAlias": "Alias konfigurasi SSH (opsional)",
  "ssh.configAliasDescription":
    "Host, port, nama pengguna, dan kunci privat terisi otomatis dari ~/.ssh/config. Mengubah kolom mana pun akan memutus tautan ke alias.",
  "ssh.configAliasEmpty":
    "Tidak ada alias konfigurasi SSH yang tersedia di perangkat ini.",
  "ssh.configAliasLinked": "Tertaut ke Host {alias}",
  "ssh.configAliasLinkedHint": "Mengubah kolom mana pun akan memutus tautan",
  "ssh.configAliasLoadFailed":
    "Gagal memuat alias konfigurasi SSH. Anda tetap dapat memasukkan informasi koneksi secara manual.",
  "ssh.configAliasPlaceholder": "Belum ada alias yang dipilih",
  "ssh.configAliasSearchPlaceholder": "Cari alias konfigurasi SSH",
  "ssh.configAliasUnlink": "Putuskan tautan",
  "ssh.connect": "Hubungkan",
  "ssh.connecting": "Sedang menghubungkan...",
  "ssh.hidePassword": "Sembunyikan kata sandi",
  "ssh.host": "Host",
  "ssh.hostPlaceholder": "Masukkan alamat host atau IP, misalnya 192.168.1.100",
  "ssh.importEmpty": "Tidak ada host yang ditemukan dalam konfigurasi SSH",
  "ssh.importFromConfig": "Impor dari konfigurasi SSH",
  "ssh.password": "Kata sandi",
  "ssh.passwordPlaceholder": "Masukkan kata sandi SSH Anda",
  "ssh.pasteRecognized": "{target} dikenali",
  "ssh.port": "Port",
  "ssh.privateKey": "Kunci privat",
  "ssh.privateKeyPassphrase": "Frasa sandi kunci privat (opsional)",
  "ssh.privateKeyPassphrasePlaceholder":
    "Masukkan frasa sandi kunci privat Anda",
  "ssh.privateKeyPlaceholder": "Pilih atau masukkan jalur file kunci privat",
  "ssh.privateKeySelect": "Pilih file kunci privat",
  "ssh.showPassword": "Tampilkan kata sandi",
  "ssh.success": "Terhubung. Dibuka di jendela baru.",
  "ssh.title": "Koneksi jarak jauh melalui SSH",
  "ssh.trigger": "Koneksi SSH",
  "ssh.username": "Nama pengguna",
  "ssh.usernamePlaceholder": "Masukkan nama pengguna, misalnya root",
  "ssh.validation.passwordRequired": "Kata sandi wajib diisi",
  "ssh.validation.privateKeyRequired": "Jalur kunci privat wajib diisi",
  "ssh.validation.required": "Host dan nama pengguna wajib diisi",
  "startPlan.recommendation.decline": "Lain kali",
  "startPlan.recommendation.description":
    "Start Plan Anda masih memiliki kuota untuk {model}. Ingin menggunakannya?",
  "startPlan.recommendation.dismiss": "Jangan tampilkan lagi",
  "startPlan.recommendation.preferenceSaveFailed":
    "Tidak dapat menyimpan “Jangan tanya lagi”. Melanjutkan dengan pilihan Anda untuk operasi ini.",
  "startPlan.recommendation.subagentDescription":
    "Start Plan Anda masih memiliki kuota untuk {model}. Alihkan model subagen ini ke Start Plan?",
  "startPlan.recommendation.switch": "Ganti paket",
  "startPlan.recommendation.title": "Kuota Start Plan tersedia",
  "startup.database.checking": "Memeriksa riwayat",
  "startup.database.committing": "Menyimpan peningkatan",
  "startup.database.elapsed": "Berlalu: {minutes} mnt {seconds} dtk",
  "startup.database.failed": "Tidak dapat menyiapkan riwayat",
  "startup.database.failedHelp":
    "Database asli telah dipertahankan. Periksa log diagnostik, atasi masalahnya, lalu coba lagi.",
  "startup.database.help":
    "Workspace akan terbuka setelah siap. Biarkan aplikasi tetap berjalan.",
  "startup.database.longRunning":
    "Riwayat yang besar dapat memerlukan waktu lebih lama. Aplikasi masih menunggu database selesai.",
  "startup.database.migrating": "Meningkatkan riwayat",
  "startup.database.ready": "Riwayat siap",
  "startup.database.waiting_for_lock": "Menunggu jendela lain menyiapkan data",
  "startup.global.copied": "Disalin",
  "startup.global.copy": "Salin diagnostik",
  "startup.global.copyFailed": "Gagal menyalin. Harap catat ID diagnostik.",
  "startup.global.diagnostic": "ID Diagnostik",
  "startup.global.error.checksum_mismatch":
    "Catatan migrasi tidak cocok dengan versi aplikasi ini. Simpan data dan informasi diagnostik Anda, lalu hubungi dukungan.",
  "startup.global.error.corrupt":
    "Database tampaknya rusak. Simpan data dan informasi diagnostik Anda, lalu hubungi dukungan. Jangan hapus database.",
  "startup.global.error.io_error":
    "I/O database gagal. Periksa disk atau koneksi penyimpanan, lalu coba lagi.",
  "startup.global.error.lock_timeout":
    "Waktu tunggu kunci tulis database habis. Proses Quin atau CLI lain mungkin sedang memperbarui data. Coba lagi setelah proses tersebut selesai.",
  "startup.global.error.open_failed":
    "Database tidak dapat dibuka. Pastikan direktori data ada dan dapat diakses, lalu coba lagi.",
  "startup.global.error.out_of_memory":
    "Alokasi memori gagal saat menyiapkan data. Tutup aplikasi lain untuk mengosongkan memori, lalu coba lagi.",
  "startup.global.error.permission_denied":
    "Database tidak dapat ditulis. Periksa izin direktori data dan direktori sementara, lalu coba lagi.",
  "startup.global.error.sql_failed":
    "Persiapan tidak selesai. Salin informasi diagnostik dan periksa log. Atasi masalahnya, lalu coba lagi secara manual. Aplikasi tidak akan mencoba ulang secara otomatis.",
  "startup.global.error.startup_status_timeout":
    "Status startup tidak diterima. Keluar lalu buka kembali Quin. Jika masih gagal, berikan informasi diagnostik kepada dukungan.",
  "startup.global.error.storage_full":
    "Penyimpanan penuh atau batas kapasitas tercapai. Periksa drive yang berisi data Anda dan direktori sementara sistem. Kosongkan ruang atau sesuaikan kuota, lalu coba lagi.",
  "startup.global.error.transport_closed":
    "Proses persiapan keluar atau terputus. Keluar lalu buka kembali Quin untuk memeriksa ulang catatan migrasi.",
  "startup.global.error.unsupported_runtime":
    "Agent yang dikonfigurasi tidak mendukung persiapan penyimpanan. Pulihkan Agent bawaan, lalu buka kembali Quin.",
  "startup.global.exit": "Keluar",
  "startup.global.failed": "Persiapan startup gagal",
  "startup.global.finishing": "Menyelesaikan proses mulai",
  "startup.global.help":
    "Quin akan terbuka setelah persiapan selesai. Riwayat yang besar mungkin memerlukan waktu lebih lama. Biarkan aplikasi tetap berjalan.",
  "startup.global.initializing": "Menginisialisasi data lokal",
  "startup.global.preparing_host_storage": "Menyiapkan indeks tugas",
  "startup.global.preparing_session_storage": "Menyiapkan riwayat chat",
  "startup.global.ready": "Data lokal sudah siap",
  "startup.global.saving": "Menyimpan pembaruan",
  "startup.global.servicesFailed":
    "Data lokal sudah siap, tetapi layanan aplikasi gagal dimulai. Salin informasi diagnostik, lalu keluar dan buka kembali Quin.",
  "startup.global.silent": "Memulai Quin",
  "startup.global.starting": "Menyiapkan data lokal",
  "startup.global.starting_services": "Memulai Quin",
  "startup.global.upgrading": "Meningkatkan data lokal",
  "startup.global.waiting": "Menunggu persiapan database",
  "subagentDirectory.ended": "Berakhir",
  "subagentDirectory.loadFailed": "Tidak dapat memuat subagen.",
  "subagentDirectory.running": "Sedang berjalan",
  "subagentDirectory.runningEmpty": "Tidak ada subagen yang sedang berjalan",
  "subagentDirectory.showMore": "Tampilkan 20 lagi",
  "subagentDirectory.status.blocked": "Terhambat",
  "subagentDirectory.status.cancelled": "Dibatalkan",
  "subagentDirectory.status.failed": "Gagal",
  "subagentDirectory.status.lost": "Hilang",
  "subagentDirectory.status.running": "Sedang berjalan",
  "subagentDirectory.status.success": "Selesai",
  "subagentDirectory.status.waiting": "Menunggu",
  "subagentDirectory.title": "Daftar subagen",
  "taskGroup.add": "Grup baru",
  "taskGroup.changeColor": "Ubah warna",
  "taskGroup.collapse": "Ciutkan grup",
  "taskGroup.collapseAll": "Ciutkan semua grup",
  "taskGroup.color": "Warna grup",
  "taskGroup.color.blue": "Biru",
  "taskGroup.color.gray": "Abu-abu",
  "taskGroup.color.green": "Hijau",
  "taskGroup.color.orange": "Oranye",
  "taskGroup.color.purple": "Ungu",
  "taskGroup.color.red": "Merah",
  "taskGroup.color.yellow": "Kuning",
  "taskGroup.colorFailed": "Tidak dapat memperbarui warna grup",
  "taskGroup.createFailed": "Tidak dapat membuat grup",
  "taskGroup.cron": "Tugas terjadwal",
  "taskGroup.cronGroupName": "Tugas terjadwal",
  "taskGroup.defaultTitle": "Grup baru",
  "taskGroup.empty": "Seret tugas ke grup ini",
  "taskGroup.emptyDropZoneAction": "Tugas baru, atau seret ke sini.",
  "taskGroup.expand": "Perluas grup",
  "taskGroup.expandAll": "Perluas semua grup",
  "taskGroup.failed": "Tindakan grup gagal. Silakan coba lagi.",
  "taskGroup.menu": "Tindakan grup",
  "taskGroup.move": "Pindahkan ke grup",
  "taskGroup.moveToGroup": "Pindahkan ke grup",
  "taskGroup.moveToTop": "Pindahkan ke atas",
  "taskGroup.newGroup": "Grup baru",
  "taskGroup.newTask": "Tugas baru dalam grup",
  "taskGroup.noGroups": "Tidak ada grup",
  "taskGroup.offPeak": "Tugas di luar jam sibuk",
  "taskGroup.remove": "Keluarkan dari grup",
  "taskGroup.removeFromGroup": "Keluarkan dari grup",
  "taskGroup.rename": "Ganti nama grup",
  "taskGroup.renameAction": "Ganti nama",
  "taskGroup.renameFailed": "Tidak dapat mengganti nama grup",
  "taskGroup.reorder": "Seret untuk mengurutkan ulang",
  "taskGroup.retryPlacement": "Coba lagi penempatan grup",
  "taskGroup.ungroup": "Pisahkan grup",
  "taskGroup.ungroupFailed": "Tidak dapat memisahkan tugas dari grup",
  "taskGroup.updateFailed": "Tidak dapat memperbarui urutan grup",
  "taskGroup.view": "Per grup",
  "taskList.archive": "Arsipkan tugas",
  "taskList.archiveFailed": "Gagal mengarsipkan tugas",
  "taskList.archiveLocal": "Arsipkan tugas lokal",
  "taskList.archiveRemote": "Arsipkan tugas jarak jauh",
  "taskList.archivedActions": "Tindakan arsip",
  "taskList.archivedTaskCount": "{count} tugas diarsipkan",
  "taskList.attentionCount": "{label} · {count}",
  "taskList.changeStats": "+{added} -{removed}",
  "taskList.codexConnectivityUnavailable":
    "Saat persiapan awal, {host} tidak dapat dijangkau. Percakapan baru mungkin gagal dimulai hingga jaringan tersedia.",
  "taskList.cronTaskLabel": "Tugas terjadwal",
  "taskList.daysAgo": "{days} hari",
  "taskList.delete": "Hapus tugas",
  "taskList.deleteAllArchived": "Hapus semua tugas yang diarsipkan",
  "taskList.deleteAllArchivedBusy": "Memproses…",
  "taskList.deleteAllArchivedError":
    "Operasi atau penyegaran daftar gagal. Segarkan untuk memeriksa tugas yang tersisa.",
  "taskList.deleteAllArchivedMenu": "Hapus semua tugas yang diarsipkan…",
  "taskList.deleteAllArchivedResult":
    "Dihapus {deleted}, dilewati {skipped}, gagal {failed}.",
  "taskList.deleteAllArchivedTitle": "Hapus {count} tugas yang diarsipkan?",
  "taskList.deleteAllArchivedUnavailable":
    "Proyek berikut tidak dapat diproses saat ini: {projects}. Coba lagi setelah terhubung kembali.",
  "taskList.deleteFailed": "Tugas tidak dapat dihapus",
  "taskList.deletePermanently": "Hapus permanen",
  "taskList.feedback": "Laporkan masalah",
  "taskList.feedbackOpened":
    "Formulir masukan dibuka dengan konteks tugas saat ini terlampir",
  "taskList.forkedUntitled": "Tugas baru",
  "taskList.hoursAgo": "{hours} jam",
  "taskList.justNow": "sekarang",
  "taskList.loading": "Memuat tugas...",
  "taskList.markAsUnread": "Tandai sebagai belum dibaca",
  "taskList.markAsUnreadFailed": "Gagal menandai tugas sebagai belum dibaca",
  "taskList.minutesAgo": "{minutes} mnt",
  "taskList.mobileActive": "Tugas ini sedang digunakan di ponsel",
  "taskList.newTask": "Tugas baru",
  "taskList.newTask.claude": "Claude CLI",
  "taskList.newTask.codex": "Codex CLI",
  "taskList.newTask.gemini": "Gemini CLI",
  "taskList.newTask.opencode": "OpenCode CLI",
  "taskList.newThread": "Tugas baru",
  "taskList.noArchivedTasks": "Tidak ada tugas yang diarsipkan",
  "taskList.noTasks": "Belum ada tugas",
  "taskList.noUnreadTasks": "Tidak ada tugas yang belum dibaca",
  "taskList.offPeakTaskLabel": "Tugas di luar jam sibuk",
  "taskList.openInSplitPane": "Buka di tampilan terbagi",
  "taskList.openSettings": "Pengaturan",
  "taskList.permissionTag": "Menunggu persetujuan",
  "taskList.pin": "Sematkan tugas",
  "taskList.pinFailed": "Gagal memperbarui status sematan",
  "taskList.pinnedSection": "Disematkan",
  "taskList.recentSection": "Terkini",
  "taskList.rename": "Ubah nama tugas",
  "taskList.renameFailed": "Gagal mengubah nama tugas",
  "taskList.renamePlaceholder": "Nama tugas",
  "taskList.resume": "Lanjutkan",
  "taskList.selectProvider": "Pilih agen",
  "taskList.showLess": "Tampilkan lebih sedikit",
  "taskList.showMore": "Tampilkan lebih banyak",
  "taskList.status.completed": "Selesai",
  "taskList.status.failed": "Gagal",
  "taskList.status.notReady": "Belum siap",
  "taskList.status.ready": "Siap",
  "taskList.status.restoring": "Memulihkan",
  "taskList.status.streaming": "Berjalan",
  "taskList.stopCountdown": "Hentikan pewaktu",
  "taskList.switchBlockedByModelRestart":
    "Pergantian penyedia model sedang berlangsung. Anda belum bisa beralih tugas.",
  "taskList.syncingRemoteWorkspaces": "Memuat tugas jarak jauh...",
  "taskList.title": "Daftar tugas",
  "taskList.unarchive": "Keluarkan tugas dari arsip",
  "taskList.unpin": "Lepas sematan tugas",
  "taskList.untitled": "Tugas baru",
  "taskList.userInputTag": "Menunggu persetujuan",
  "taskList.viewModelTrajectory": "Lihat jejak panggilan model",
  "taskList.workflowRun.ariaLabel": "Eksekusi alur kerja {name}: {status}",
  "taskList.workflowRun.holeWaiting": "{name} · menunggu",
  "taskList.workflowRun.liveCount": "{count} alur kerja sedang berjalan",
  "taskList.workflowRun.moreRuns": "+{count} lainnya",
  "taskList.workflowRun.moreStations": "+{count}",
  "taskNav.back": "Kembali",
  "taskNav.forward": "Maju",
  "taskNav.noMoreBack": "Tidak ada tugas sebelumnya",
  "taskNav.noMoreForward": "Tidak ada tugas berikutnya",
  "taskSearch.button": "Cari",
  "taskSearch.description": "Cari tugas terbaru berdasarkan judul atau isi.",
  "taskSearch.expandMoreSnippets": "Tampilkan {count} cuplikan lagi",
  "taskSearch.loading": "Mencari...",
  "taskSearch.noRecent": "Tidak ada tugas terbaru",
  "taskSearch.noResults": "Tidak ada tugas yang ditemukan",
  "taskSearch.placeholder": "Cari tugas",
  "taskSearch.recent": "Tugas terbaru",
  "taskSearch.title": "Cari tugas",
  "taskTimeline.daysAgo": "{days} hari yang lalu",
  "taskTimeline.lastMonth": "Bulan lalu",
  "taskTimeline.lastWeek": "Minggu lalu",
  "taskTimeline.older": "Lebih lama",
  "taskTimeline.thisMonth": "Bulan ini",
  "taskTimeline.thisWeek": "Minggu ini",
  "taskTimeline.today": "Hari ini",
  "taskTimeline.yesterday": "Kemarin",
  "terminal.close": "Tutup panel terminal",
  "terminal.closeTab": "Tutup {title}",
  "terminal.contextMenu.copy": "Salin",
  "terminal.contextMenu.paste": "Tempel",
  "terminal.exited": "[Proses berakhir]",
  "terminal.hide": "Tampilkan atau sembunyikan terminal",
  "terminal.new": "Terminal baru",
  "terminal.openPanel": "Buka panel terminal",
  "terminal.show": "Tampilkan atau sembunyikan terminal",
  "terminal.title": "Terminal",
  "terminal.toggle": "Tampilkan atau sembunyikan terminal",
  "titleBar.menu.edit": "Sunting",
  "titleBar.menu.file": "File",
  "titleBar.menu.file.closeWindow": "Tutup jendela",
  "titleBar.menu.file.newTask": "Tugas baru",
  "titleBar.menu.file.openWorkspace": "Buka workspace",
  "titleBar.menu.help": "Bantuan",
  "titleBar.menu.help.about": "Tentang Quin",
  "titleBar.menu.help.checkForUpdates": "Periksa pembaruan",
  "titleBar.menu.help.clearAllData": "Hapus semua data",
  "titleBar.menu.help.exportLogs": "Ekspor log",
  "titleBar.menu.help.feedback": "Masukan",
  "titleBar.menu.help.resourceManager": "Pengelola sumber daya",
  "titleBar.menu.help.toggleDevTools":
    "Tampilkan atau sembunyikan alat pengembang",
  "titleBar.menu.help.toggleQuinStdioTap": "Tangkap lalu lintas stdio agen",
  "titleBar.menu.label": "Menu aplikasi",
  "titleBar.menu.more": "Menu",
  "titleBar.menu.view": "Tampilan",
  "titleBar.menu.view.actualSize": "Ukuran sebenarnya",
  "titleBar.menu.view.toggleFullScreen": "Masuk atau keluar dari layar penuh",
  "titleBar.menu.view.zoomIn": "Perbesar",
  "titleBar.menu.view.zoomOut": "Perkecil",
  "titleBar.window.minimize": "Minimalkan jendela",
  "titleBar.window.toggleMaximize": "Maksimalkan atau pulihkan jendela",
  "titleBar.windowMenu": "Menu jendela",
  "todo.panel.completed": "Todo selesai",
  "todo.panel.currentTask": "Tugas saat ini",
  "todo.panel.title": "Todo",
  "todo.panel.toggle": "Tampilkan atau sembunyikan panel todo",
  "tokenDebug.column.cacheRead": "Pembacaan cache",
  "tokenDebug.column.cacheWrite": "Penulisan cache",
  "tokenDebug.column.hitRate": "Rasio hit",
  "tokenDebug.column.input": "Masukan",
  "tokenDebug.column.output": "Keluaran",
  "tokenDebug.column.reasoning": "Penalaran",
  "tokenDebug.column.round": "Putaran",
  "tokenDebug.column.total": "Total",
  "tokenDebug.column.tps": "TPS (token/detik)",
  "tokenDebug.empty": "Belum ada catatan token untuk sesi utama",
  "tokenDebug.open": "Buka debug token",
  "tokenDebug.summary.average": "Rata-rata hit",
  "tokenDebug.summary.cacheRead": "Total pembacaan cache",
  "tokenDebug.summary.input": "Total masukan",
  "tokenDebug.summary.requests": "Permintaan utama",
  "tokenDebug.title": "Debug token",
  "tokenDebug.tpsDescription":
    "Jumlah token keluaran ÷ waktu dalam detik sejak token keluaran pertama hingga permintaan selesai",
  "treemapping.badge.live": "Langsung",
  "treemapping.badge.snapshot": "Snapshot",
  "treemapping.change.deleted": "Dihapus",
  "treemapping.change.modified": "Diubah",
  "treemapping.change.viewed": "Hanya dilihat",
  "treemapping.change.written": "Ditulis",
  "treemapping.detail.directoryFiles": "{count} file",
  "treemapping.empty.description":
    "Treemapping akan muncul setelah file dibaca, dicari, diedit, dibuat, atau dihapus pada giliran ini.",
  "treemapping.empty.running":
    "{count} panggilan alat sedang berjalan, tetapi jalur filenya belum diketahui.",
  "treemapping.empty.title": "Belum ada aktivitas file",
  "treemapping.scope.current": "Aktivitas alat pada giliran ini",
  "treemapping.scope.turn": "Aktivitas alat pada giliran {turn}",
  "treemapping.summary.diff": "Diff",
  "treemapping.summary.files": "File",
  "treemapping.summary.views": "Dilihat",
  "treemapping.title": "Treemapping",
  "update.toast.alreadyDownloading": "Mengunduh versi baru ({progress}%)",
  "update.toast.available": "Versi baru v{version} tersedia",
  "update.toast.availableAction": "Lihat pembaruan",
  "update.toast.devSkipped": "Pembaruan dinonaktifkan pada versi pengembangan",
  "update.toast.downloading": "Mengunduh versi baru v{version}",
  "update.toast.error": "Gagal memeriksa pembaruan: {error}",
  "update.toast.ready":
    "v{version} sudah diunduh. Mulai ulang untuk memasangnya.",
  "update.toast.upToDate": "Anda sudah menggunakan versi terbaru (v{version})",
  "updateAvailable.tooltip":
    "Versi baru v{version} tersedia. Klik untuk melihat detailnya.",
  "updateDialog.autoDownloadAndInstall":
    "Unduh dan pasang pembaruan berikutnya secara otomatis",
  "updateDialog.availableTitle": "Versi baru v{version}",
  "updateDialog.cancelDownload": "Batalkan unduhan",
  "updateDialog.downloadAndUpdate": "Unduh pembaruan",
  "updateDialog.downloadProgress": "Progres unduhan",
  "updateDialog.downloadingAction": "Mengunduh",
  "updateDialog.downloadingTitle": "Mengunduh v{version}",
  "updateDialog.installerSignatureInvalid":
    "Tanda tangan digital paket instalasi tidak valid. Instalasi diblokir.",
  "updateDialog.installerVerificationUnavailable":
    "Paket instalasi belum dapat diverifikasi saat ini.",
  "updateDialog.keepCurrentVersion": "Pertahankan versi saat ini",
  "updateDialog.later": "Nanti",
  "updateDialog.readyTitle": "v{version} siap",
  "updateDialog.releaseDate": "{date}",
  "updateDialog.releaseNotesCollapse": "Sembunyikan",
  "updateDialog.releaseNotesExpand": "Tampilkan",
  "updateDialog.restartToUpdate": "Mulai ulang untuk memperbarui",
  "updateDialog.retryVerification": "Coba verifikasi lagi",
  "updateDialog.skipVersion": "Lewati versi ini",
  "updateDialog.verifyingInstaller": "Memverifikasi paket instalasi…",
  "updateReady.confirm.cancel": "Nanti",
  "updateReady.confirm.description":
    "Aplikasi akan ditutup dan dimulai ulang untuk memasang pembaruan. Tugas yang sedang berjalan akan terhenti.",
  "updateReady.confirm.ok": "Mulai ulang dan perbarui sekarang",
  "updateReady.confirm.title": "Perbarui ke v{version}?",
  "updateReady.releaseNotesTitle": "Catatan rilis v{version}",
  "updateReady.shortTitle": "Pembaruan",
  "updateReady.title": "Pembaruan v{version}",
  "updateReady.tooltip":
    "v{version} siap. Klik untuk memulai ulang dan memperbarui aplikasi.",
  "usage.error.chatPlan.credential":
    "Gagal membaca kuota paket. Hubungkan kembali akun Coding Plan atau pastikan akun tersebut memiliki paket aktif.",
  "usage.error.chatPlan.generic":
    "Gagal membaca kuota paket. Coba lagi nanti atau periksa konfigurasi penyedia.",
  "usage.error.entitlement.credential":
    "Manfaat Coding Plan tidak ditemukan. Hubungkan kembali akun Coding Plan atau pastikan akun memiliki paket aktif.",
  "usage.error.entitlement.generic":
    "Gagal memuat manfaat Coding Plan. Coba lagi nanti atau periksa konfigurasi penyedia.",
  "usage.error.stats.credential":
    "Gagal memuat statistik penggunaan. Hubungkan kembali akun Coding Plan atau pastikan akun tersebut memiliki paket aktif.",
  "usage.error.stats.generic":
    "Gagal memuat statistik penggunaan. Coba lagi nanti atau periksa jaringan dan konfigurasi penyedia.",
  "usageStatusBar.context": "Konteks",
  "usageStatusBar.count.requests": "{count} req",
  "usageStatusBar.count.turns": "{count} putaran",
  "usageStatusBar.detail.balance": "Saldo",
  "usageStatusBar.detail.cacheHit": "Hit cache",
  "usageStatusBar.detail.cacheHitInline": " ({pct} dari cache)",
  "usageStatusBar.detail.calls": "Panggilan",
  "usageStatusBar.detail.contextNote":
    "Pertimbangkan memadatkan saat mendekati ambang.",
  "usageStatusBar.detail.contextTitle": "Jendela konteks",
  "usageStatusBar.detail.count": "Jumlah",
  "usageStatusBar.detail.errors": "Kesalahan",
  "usageStatusBar.detail.firstTokenLatency": "Token pertama",
  "usageStatusBar.detail.input": "Masukan",
  "usageStatusBar.detail.max": "Batas",
  "usageStatusBar.detail.model": "Per model",
  "usageStatusBar.detail.output": "Keluaran",
  "usageStatusBar.detail.outputSpeed": "Laju keluaran",
  "usageStatusBar.detail.perRequestDuration": "Per permintaan",
  "usageStatusBar.detail.rangeEmpty": "— — —",
  "usageStatusBar.detail.remaining": "Sisa",
  "usageStatusBar.detail.requests": "Permintaan",
  "usageStatusBar.detail.running": "Berjalan",
  "usageStatusBar.detail.runningStatus": "Status berjalan",
  "usageStatusBar.detail.sessionNote":
    "Pemakaian kumulatif semua permintaan di percakapan ini.",
  "usageStatusBar.detail.sessionRange": "Rentang waktu: {range}",
  "usageStatusBar.detail.sessionScale": "Skala",
  "usageStatusBar.detail.sessionTitle": "Total sesi · semua permintaan",
  "usageStatusBar.detail.sessionTotal": "Total",
  "usageStatusBar.detail.speedAverage": "Rata-rata",
  "usageStatusBar.detail.speedCurrent": "Pembacaan saat ini",
  "usageStatusBar.detail.speedNote":
    "Putaran selesai memakai waktu generasi nyata; putaran streaming diperkirakan dari delta karakter.",
  "usageStatusBar.detail.speedRecent": "Segmen terakhir",
  "usageStatusBar.detail.speedScale.1000to2000": "1000-2000",
  "usageStatusBar.detail.speedScale.150to200": "150-200",
  "usageStatusBar.detail.speedScale.200to300": "200-300",
  "usageStatusBar.detail.speedScale.300to500": "300-500",
  "usageStatusBar.detail.speedScale.40to70": "40-70",
  "usageStatusBar.detail.speedScale.500to800": "500-800",
  "usageStatusBar.detail.speedScale.70to150": "70-150",
  "usageStatusBar.detail.speedScale.800to1000": "800-1000",
  "usageStatusBar.detail.speedScale.gt2000": "✦≥2000 Ultra",
  "usageStatusBar.detail.speedScale.lt40": "<40",
  "usageStatusBar.detail.speedScale.title": "Skala kecepatan: ",
  "usageStatusBar.detail.speedScope": "Cakupan",
  "usageStatusBar.detail.speedScopeText":
    "Semua permintaan selesai di sesi ini: Σ keluaran (termasuk penalaran) ÷ Σ waktu generasi; menunggu alat dan subagen tidak dihitung",
  "usageStatusBar.detail.speedSource": "Sumber perkiraan",
  "usageStatusBar.detail.speedSourceCompleted": "Selesai",
  "usageStatusBar.detail.speedSourceStream": "Perkiraan streaming",
  "usageStatusBar.detail.speedTier": "Tingkat",
  "usageStatusBar.detail.speedTitle": "Kecepatan generasi · rata-rata sesi",
  "usageStatusBar.detail.status": "Status",
  "usageStatusBar.detail.subagentNoneRunning":
    "Tidak ada subagen yang berjalan",
  "usageStatusBar.detail.subagentNote":
    "Berdasarkan baris yang terlihat saat ini.",
  "usageStatusBar.detail.subagentPanelTitle": "Subagen · sesi saat ini",
  "usageStatusBar.detail.subagentRunningCount": "{count} berjalan",
  "usageStatusBar.detail.subagentSeparateNote":
    "Dihitung terpisah; tidak termasuk total sesi.",
  "usageStatusBar.detail.toCompactThreshold": "Hingga pemadatan",
  "usageStatusBar.detail.todayInput": "Masukan",
  "usageStatusBar.detail.todayOutput": "Keluaran",
  "usageStatusBar.detail.todayRequests": "Permintaan",
  "usageStatusBar.detail.todayTitle": "Hari ini · semua sesi",
  "usageStatusBar.detail.toolCallCount": "{calls} panggilan",
  "usageStatusBar.detail.toolErrorsSuffix": " · {errors} kesalahan",
  "usageStatusBar.detail.toolTitle": "Panggilan alat · total {calls}",
  "usageStatusBar.detail.toolsEmpty": "Tidak ada panggilan alat tercatat",
  "usageStatusBar.detail.toolsNote":
    "Berdasarkan baris yang terlihat saat ini.",
  "usageStatusBar.detail.totalDuration": "Durasi putaran",
  "usageStatusBar.detail.turnNote":
    "Kecepatan = Σ keluaran efektif ÷ Σ waktu generasi segmen efektif; waktu tunggu alat antar segmen tidak dihitung.",
  "usageStatusBar.detail.turnTitle": "Putaran · {requests} permintaan",
  "usageStatusBar.detail.turns": "Putaran",
  "usageStatusBar.detail.unratedNote": "{tokens} token tidak ikut diukur",
  "usageStatusBar.detail.used": "Terpakai",
  "usageStatusBar.quota": "Kuota",
  "usageStatusBar.quotaReason.auth_failed":
    "Kredensial tidak valid atau kedaluwarsa",
  "usageStatusBar.quotaReason.network":
    "Galat jaringan, kuota tidak dapat ditanyakan",
  "usageStatusBar.quotaReason.no_plan": "Tidak berlangganan paket",
  "usageStatusBar.quotaReason.parse_error": "Data kuota tidak dapat diurai",
  "usageStatusBar.quotaReason.unsupported": "Kueri kuota tidak didukung",
  "usageStatusBar.quotaScale.balanceDanger": "Saldo ≤{value} ",
  "usageStatusBar.quotaScale.balanceWarn": " ≤{value} ",
  "usageStatusBar.quotaScale.blue": "biru",
  "usageStatusBar.quotaScale.green": "hijau",
  "usageStatusBar.quotaScale.otherwise": "  lainnya ",
  "usageStatusBar.quotaScale.planDanger": "≥{value} terpakai ",
  "usageStatusBar.quotaScale.planWarn": " ≥{value} ",
  "usageStatusBar.quotaScale.prefix": "Skala: ",
  "usageStatusBar.quotaScale.red": "merah",
  "usageStatusBar.quotaStale": "Data mungkin sudah kedaluwarsa",
  "usageStatusBar.session": "Sesi",
  "usageStatusBar.speed": "Kecepatan",
  "usageStatusBar.speedTier.0": "Sangat lambat",
  "usageStatusBar.speedTier.1": "Sedang",
  "usageStatusBar.speedTier.2": "Lancar",
  "usageStatusBar.speedTier.3": "Cepat",
  "usageStatusBar.speedTier.4": "Sangat cepat",
  "usageStatusBar.speedTier.5": "Kencang",
  "usageStatusBar.speedTier.6": "Super cepat",
  "usageStatusBar.speedTier.7": "Kecepatan puncak",
  "usageStatusBar.speedTier.8": "Ekstrem",
  "usageStatusBar.speedTier.9": "Ultra",
  "usageStatusBar.subagent": "Subagen",
  "usageStatusBar.subagentRunning": "{running} berjalan",
  "usageStatusBar.today": "Hari ini",
  "usageStatusBar.tool": "Alat",
  "usageStatusBar.turn": "Putaran",
  "v4Pane.closePane": "Tutup panel",
  "v4Pane.closePaneTitle": "Tutup panel (sesi tetap berjalan)",
  "v4Pane.deleteSession": "Hapus sesi",
  "v4Pane.remote": "Jarak jauh",
  "v4Pane.renamePlaceholder": "Ubah nama sesi…",
  "v4Pane.renameSession": "Ubah nama sesi",
  "v4Pane.splitDown": "Bagi ke bawah",
  "v4Pane.splitDownTitle": "Bagi panel baru di bawah (sesi baru)",
  "v4Pane.splitRight": "Bagi ke kanan",
  "v4Pane.splitRightTitle": "Bagi panel baru di kanan (sesi baru)",
  "webRemoteControl.authRequired.description":
    "Masuk untuk mengendalikan komputer ini dari ponsel. Gunakan akun yang sama di kedua perangkat.",
  "webRemoteControl.authRequired.login": "Masuk",
  "webRemoteControl.authRequired.title": "Anda perlu masuk",
  "webRemoteControl.botChannel.configure": "Atur di Kanal bot",
  "webRemoteControl.botChannel.description":
    "Hubungkan bot chat untuk mengakses workspace dari ponsel lebih lama.",
  "webRemoteControl.botChannel.feishu.description":
    "Buka workspace ini dari Feishu.",
  "webRemoteControl.botChannel.feishu.title": "Feishu",
  "webRemoteControl.botChannel.lark.description":
    "Buka workspace ini dari Lark.",
  "webRemoteControl.botChannel.lark.title": "Lark",
  "webRemoteControl.botChannel.manageBots": "Kelola bot",
  "webRemoteControl.botChannel.telegram.description":
    "Buka workspace ini dari Telegram.",
  "webRemoteControl.botChannel.telegram.title": "Telegram",
  "webRemoteControl.botChannel.title": "Gunakan kanal bot",
  "webRemoteControl.botChannel.weixin.description":
    "Buka workspace ini dari chat Weixin.",
  "webRemoteControl.botChannel.weixin.title": "Weixin",
  "webRemoteControl.collapseNavigation": "Ciutkan daftar tugas dan workspace",
  "webRemoteControl.copyLink": "Salin tautan",
  "webRemoteControl.copyLink.copied": "Tautan kendali jarak jauh disalin",
  "webRemoteControl.copyLink.description":
    "Tidak bisa memindai? Buka tautan di ponsel.",
  "webRemoteControl.copyLinkFailed":
    "Gagal menyalin tautan kendali jarak jauh: {error}",
  "webRemoteControl.description":
    "Pindai kode QR atau buka tautan di ponsel untuk mengendalikan workspace ini.",
  "webRemoteControl.expandNavigation": "Perluas daftar tugas dan workspace",
  "webRemoteControl.failure.connectionRecoveryTimeout":
    "Koneksi ponsel tidak pulih tepat waktu sehingga kendali jarak jauh melalui web belum dapat melanjutkan sinkronisasi.",
  "webRemoteControl.failure.desktopBootstrapTimeout":
    "Jendela desktop tidak merespons tepat waktu. Pastikan jendela masih berjalan lalu muat ulang halaman.",
  "webRemoteControl.failure.desktopDisconnected":
    "Koneksi aplikasi desktop terputus sehingga sesi kendali jarak jauh melalui web ini tidak dapat dilanjutkan.",
  "webRemoteControl.failure.invalidMobileConnection":
    "Koneksi ponsel saat ini sudah tidak berlaku. Muat ulang halaman lalu hubungkan kembali.",
  "webRemoteControl.failure.kicked":
    "Relay memutuskan koneksi antarperangkat ini. Tutup halaman lain lalu buat kode QR baru dari aplikasi desktop.",
  "webRemoteControl.failure.relayUnavailable":
    "Koneksi ke relay eksternal tidak tersedia. Pastikan komputer online lalu coba lagi.",
  "webRemoteControl.failure.sessionConflict":
    "Tautan ini sedang digunakan di halaman lain. Tutup halaman tersebut lalu pindai lagi.",
  "webRemoteControl.failure.sessionExpired":
    "Sesi kendali jarak jauh melalui web ini telah berakhir. Buat tautan baru dari aplikasi desktop untuk melanjutkan.",
  "webRemoteControl.failure.sessionNotFound":
    "Tautan kendali jarak jauh melalui web ini sudah tidak berlaku. Mulai lagi kendali jarak jauh dari aplikasi desktop.",
  "webRemoteControl.failure.unexpectedError":
    "Gagal memulai kendali jarak jauh dari ponsel. Coba lagi dari aplikasi desktop.",
  "webRemoteControl.failure.unsupportedAction":
    "Mode kendali jarak jauh melalui web hanya dapat membuka workspace yang sudah terbuka di jendela desktop saat ini.",
  "webRemoteControl.failure.workspaceClosed":
    "Jendela desktop yang dibagikan sudah ditutup. Kembali ke aplikasi desktop lalu mulai lagi kendali jarak jauh melalui web.",
  "webRemoteControl.generating": "Sedang menyiapkan kode QR...",
  "webRemoteControl.linkLabel": "Tautan kendali jarak jauh",
  "webRemoteControl.linkPending":
    "Tautan kendali jarak jauh akan muncul di sini setelah siap.",
  "webRemoteControl.mobileHome.collapseAll": "Ciutkan semua ruang kerja",
  "webRemoteControl.mobileHome.connected": "Terhubung ke jendela desktop ini",
  "webRemoteControl.mobileHome.disconnected": "Terputus",
  "webRemoteControl.mobileHome.notice":
    "Koneksi ini dapat melihat proyek, tugas, dan sesi yang sedang terbuka di perangkat ini. Jika kode QR kedaluwarsa, kembali ke desktop dan hubungkan lagi.",
  "webRemoteControl.mobileHome.organize": "Atur tugas",
  "webRemoteControl.mobileHome.organizeByTimeline": "Linimasa",
  "webRemoteControl.mobileHome.organizeByWorkspace": "Per ruang kerja",
  "webRemoteControl.mobileHome.reconnect": "Hubungkan ulang",
  "webRemoteControl.mobileHome.reconnecting": "Menghubungkan ulang",
  "webRemoteControl.mobileHome.refresh": "Segarkan ruang kerja dan tugas",
  "webRemoteControl.mobileHome.sectionTitle":
    "Ruang kerja dan tugas di perangkat ini",
  "webRemoteControl.mobileHome.sortBy": "Urutkan menurut",
  "webRemoteControl.mobileHome.sortByCreated": "Waktu dibuat",
  "webRemoteControl.mobileHome.sortByUpdated": "Waktu diperbarui",
  "webRemoteControl.mobileHome.summary":
    "{workspaceCount} ruang kerja · {taskCount} tugas",
  "webRemoteControl.mobileHome.taskCount": "{count} tugas",
  "webRemoteControl.mobileHome.title": "Kendali jarak jauh Quin Work",
  "webRemoteControl.mobileHome.updatedAt": "Diperbarui {time}",
  "webRemoteControl.mobileHome.workspaceEmpty":
    "Tidak ada tugas di ruang kerja ini",
  "webRemoteControl.mobileHome.workspaceKind.conversation": "Percakapan",
  "webRemoteControl.mobileHome.workspaceKind.local": "Lokal",
  "webRemoteControl.mobileHome.workspaceKind.remote": "Jarak jauh",
  "webRemoteControl.mobileQr.description":
    "Gunakan kamera ponsel untuk membuka workspace ini dari jarak jauh.",
  "webRemoteControl.mobileQr.title": "Pindai dengan ponsel",
  "webRemoteControl.mobileShell.backHome": "Kembali ke beranda tugas",
  "webRemoteControl.mobileShell.chatTitle": "Chat tugas",
  "webRemoteControl.mobileShell.reconnecting":
    "Menghubungkan kembali secara otomatis...",
  "webRemoteControl.noSwitchableWorkspaces":
    "Tidak ada workspace lain yang dapat dipilih",
  "webRemoteControl.noTasks":
    "Tidak ada tugas yang tersedia di jendela desktop ini",
  "webRemoteControl.openTask": "Buka tugas {title}",
  "webRemoteControl.pullMobileLogs": "Ambil log ponsel",
  "webRemoteControl.qr.cancel": "Batal",
  "webRemoteControl.qr.closedToast": "Kendali jarak jauh web kini nonaktif",
  "webRemoteControl.qr.confirmRefresh.description":
    "Setelah disegarkan, tautan kendali jarak jauh yang sudah disalin atau dipindai jadi tidak berlaku. Ponsel yang terhubung perlu memindai lagi.",
  "webRemoteControl.qr.confirmRefresh.title": "Segarkan kode QR?",
  "webRemoteControl.qr.connected": "Ponsel terhubung",
  "webRemoteControl.qr.connectedHint":
    "Ponsel Anda kini dapat mengendalikan ruang kerja ini.",
  "webRemoteControl.qr.copied": "Disalin",
  "webRemoteControl.qr.copiedToast": "Tautan kendali jarak jauh disalin",
  "webRemoteControl.qr.copy": "Salin tautan",
  "webRemoteControl.qr.description":
    "Pindai dengan kamera ponsel untuk membuka ruang kerja ini di ponsel.",
  "webRemoteControl.qr.error": "Gagal memulai layanan pemasangan. Coba lagi.",
  "webRemoteControl.qr.fallback":
    "Tidak bisa memindai? Buka tautannya di ponsel.",
  "webRemoteControl.qr.hint":
    "Pindai dengan ponsel, atau buka tautannya di sana.",
  "webRemoteControl.qr.loopbackOnly":
    "Mesin ini tidak punya jaringan lokal, jadi tautan hanya berfungsi secara lokal. Hubungkan ulang setelah bergabung ke jaringan.",
  "webRemoteControl.qr.refresh": "Segarkan kode QR",
  "webRemoteControl.qr.start": "Mulai pemasangan",
  "webRemoteControl.qr.status.idle": "Pemasangan belum dimulai",
  "webRemoteControl.qr.status.ready": "Siap",
  "webRemoteControl.qr.status.starting": "Memulai layanan pemasangan…",
  "webRemoteControl.qr.stop": "Hentikan",
  "webRemoteControl.qr.title": "Pindai untuk terhubung",
  "webRemoteControl.qr.waiting": "Menunggu ponsel",
  "webRemoteControl.qrAlt": "Kode QR untuk kendali jarak jauh melalui web",
  "webRemoteControl.refreshQr": "Segarkan kode QR",
  "webRemoteControl.refreshQr.confirmDescription":
    "Jika kode QR disegarkan, semua tautan kendali jarak jauh yang sebelumnya disalin atau diperoleh lewat pemindaian akan kedaluwarsa. Ponsel yang terhubung perlu memindai kode QR baru.",
  "webRemoteControl.refreshQr.confirmTitle": "Segarkan kode QR?",
  "webRemoteControl.refreshQr.failed":
    "Gagal menyegarkan kode QR kendali jarak jauh: {error}",
  "webRemoteControl.refreshQr.success":
    "Kode QR kendali jarak jauh berhasil disegarkan",
  "webRemoteControl.singlePageNote":
    "Pemasangan melalui relay ini hanya mendukung satu halaman ponsel pada satu waktu. Jika sudah terbuka di tempat lain, tutup halaman lama terlebih dahulu.",
  "webRemoteControl.startFailed":
    "Gagal memulai kendali jarak jauh melalui web: {error}",
  "webRemoteControl.status.active": "Ponsel terhubung",
  "webRemoteControl.status.connecting": "Sedang menghubungkan ponsel",
  "webRemoteControl.status.error": "Koneksi gagal",
  "webRemoteControl.status.idle": "Siaga",
  "webRemoteControl.status.running": "Menunggu koneksi ponsel",
  "webRemoteControl.status.starting": "Sedang dimulai",
  "webRemoteControl.statusDetail.active":
    "Anda dapat mengendalikan workspace ini dari ponsel.",
  "webRemoteControl.statusDetail.connecting":
    "Ponsel sedang mencoba terhubung...",
  "webRemoteControl.statusDetail.error":
    "Gagal memulai kendali jarak jauh dari ponsel.",
  "webRemoteControl.statusDetail.idle": "Siap terhubung.",
  "webRemoteControl.statusDetail.running":
    "Pindai kode QR atau buka tautan di ponsel.",
  "webRemoteControl.statusDetail.starting":
    "Sedang memulai kendali jarak jauh...",
  "webRemoteControl.statusLabel": "Status sesi",
  "webRemoteControl.statusTag.phone": "Ponsel",
  "webRemoteControl.statusTag.ready": "Siap",
  "webRemoteControl.stop": "Hentikan",
  "webRemoteControl.stopFailed":
    "Gagal menghentikan kendali jarak jauh melalui web: {error}",
  "webRemoteControl.stopSuccess":
    "Kendali jarak jauh melalui web berhasil dihentikan",
  "webRemoteControl.switchWorkspace": "Ganti workspace",
  "webRemoteControl.taskStatus.completed": "Selesai",
  "webRemoteControl.taskStatus.error": "Kesalahan",
  "webRemoteControl.taskStatus.idle": "Siaga",
  "webRemoteControl.taskStatus.running": "Sedang berjalan",
  "webRemoteControl.themeMenu.trigger": "Pilih tema",
  "webRemoteControl.title": "Kendali jarak jauh dari ponsel",
  "webRemoteControl.trigger": "Kendali jarak jauh dari ponsel",
  "webRemoteControl.triggerStatus.connected": "Ponsel terhubung",
  "webRemoteControl.triggerStatus.connecting": "Sedang menghubungkan ponsel",
  "webRemoteControl.triggerStatus.error": "Kendali jarak jauh gagal",
  "webRemoteControl.triggerStatus.idle": "Kendali jarak jauh nonaktif",
  "webRemoteControl.triggerStatus.starting":
    "Kendali jarak jauh sedang dimulai",
  "webRemoteControl.triggerStatus.waiting": "Menunggu koneksi ponsel",
  "welcome.loggingIn": "Sedang masuk...",
  "welcome.login": "Masuk",
  "welcome.loginFailed": "Gagal masuk",
  "welcome.password": "Kata sandi",
  "welcome.title": "Selamat datang di Quin",
  "welcome.username": "Nama pengguna",
  "whiteboard.addToChat": "Tambahkan ke chat",
  "whiteboard.canvasLabel": "Kanvas papan tulis",
  "whiteboard.clear": "Kosongkan",
  "whiteboard.color": "Warna",
  "whiteboard.defaultName": "Papan tulis",
  "whiteboard.exportFailed": "Gagal mengekspor papan tulis: {message}",
  "whiteboard.exportMissing": "Papan tulis ini sudah tidak tersedia.",
  "whiteboard.missing": "Papan tulis ini sudah tidak tersedia.",
  "whiteboard.nameLabel": "Nama papan tulis",
  "whiteboard.redo": "Ulangi",
  "whiteboard.strokeWidth": "Ketebalan goresan",
  "whiteboard.title": "Papan tulis",
  "whiteboard.tool.eraser": "Penghapus",
  "whiteboard.tool.pen": "Pena",
  "whiteboard.undo": "Urungkan",
  "workflowDirectory.empty":
    "Belum ada alur kerja yang dijalankan dalam percakapan ini",
  "workflowDirectory.ended": "Berakhir",
  "workflowDirectory.endedEmpty": "Belum ada alur kerja yang berakhir",
  "workflowDirectory.running": "Sedang berjalan",
  "workflowDirectory.runningEmpty": "Tidak ada alur kerja yang sedang berjalan",
  "workflowDirectory.title": "Daftar eksekusi alur kerja",
  "workflowDirectory.truncated": "Hanya menampilkan {count} eksekusi terbaru",
  "workflowDirectory.unavailable":
    "Daftar eksekusi alur kerja untuk percakapan ini tidak dapat ditampilkan",
  "workflows.hub.artifacts.latest": "Artefak terbaru",
  "workflows.hub.card.argsMore": "+{count}",
  "workflows.hub.card.copyPath": "Salin jalur",
  "workflows.hub.card.delete": "Hapus alur kerja",
  "workflows.hub.card.menu": "Tindakan lainnya",
  "workflows.hub.card.moveToProject": "Pindahkan ke proyek…",
  "workflows.hub.card.open": "Lihat detail",
  "workflows.hub.card.promoteToGlobal": "Jadikan global",
  "workflows.hub.card.revise": "Revisi di chat",
  "workflows.hub.card.run": "Jalankan",
  "workflows.hub.copied": "Jalur disalin",
  "workflows.hub.createViaChat": "Buat di chat",
  "workflows.hub.delete.confirm": "Hapus",
  "workflows.hub.delete.description":
    "Tindakan ini menghapus {path} dari proyek. Riwayat eksekusi yang sudah ada tetap tersimpan.",
  "workflows.hub.delete.title": 'Hapus alur kerja "{name}"?',
  "workflows.hub.deleteFailed": "Gagal menghapus: {reason}",
  "workflows.hub.deleted": 'Alur kerja "{name}" telah dihapus',
  "workflows.hub.description":
    "Alur kerja yang tersimpan di proyek yang Anda buka. Isi argumennya untuk menjalankannya kembali.",
  "workflows.hub.detail.args": "Argumen",
  "workflows.hub.detail.args.add": "Tambah argumen",
  "workflows.hub.detail.args.default": "Nilai default",
  "workflows.hub.detail.args.description": "Deskripsi",
  "workflows.hub.detail.args.error.duplicate_name":
    "Nama argumen sudah digunakan",
  "workflows.hub.detail.args.error.empty_name": "Argumen harus memiliki nama",
  "workflows.hub.detail.args.error.invalid_default":
    "Nilai default tidak sesuai dengan tipe argumen",
  "workflows.hub.detail.args.name": "Nama",
  "workflows.hub.detail.args.remove": "Hapus argumen",
  "workflows.hub.detail.args.required": "Wajib diisi",
  "workflows.hub.detail.args.type": "Tipe",
  "workflows.hub.detail.basics": "Informasi dasar",
  "workflows.hub.detail.copyPath": "Salin jalur",
  "workflows.hub.detail.description": "Deskripsi",
  "workflows.hub.detail.loadError": "Gagal membaca alur kerja ini: {reason}",
  "workflows.hub.detail.meta.descriptionRequired": "Deskripsi wajib diisi",
  "workflows.hub.detail.meta.discard": "Buang perubahan",
  "workflows.hub.detail.meta.note":
    "Hanya metadata di awal file yang berubah. Isi skrip tetap sama.",
  "workflows.hub.detail.meta.save": "Simpan metadata",
  "workflows.hub.detail.meta.saveFailed": "Gagal menyimpan: {reason}",
  "workflows.hub.detail.meta.saved": "Metadata tersimpan",
  "workflows.hub.detail.notFound": "Alur kerja ini sudah tidak ada di proyek.",
  "workflows.hub.detail.projectColumn": "Proyek",
  "workflows.hub.detail.run": "Jalankan",
  "workflows.hub.detail.script": "Skrip",
  "workflows.hub.detail.script.copy": "Salin skrip",
  "workflows.hub.detail.script.note":
    "Skrip ini hanya dapat dibaca. Untuk mengubahnya, revisi skrip bersama Quin di chat, lalu simpan versi baru.",
  "workflows.hub.detail.tab.definition": "Definisi",
  "workflows.hub.detail.tab.history": "Riwayat eksekusi",
  "workflows.hub.detail.whenToUse": "Kapan digunakan",
  "workflows.hub.detail.whenToUse.help":
    "Petunjuk bagi Quin untuk menentukan kapan alur kerja ini tepat digunakan.",
  "workflows.hub.empty.hint":
    "Rancang alur kerja bersama Quin di chat. Setelah alur kerja berhasil dijalankan, minta Quin menyimpannya ke proyek. Proyek yang tidak sedang dibuka tidak muncul di sini.",
  "workflows.hub.empty.title":
    "Belum ada alur kerja tersimpan di proyek yang Anda buka",
  "workflows.hub.global.empty":
    "Belum ada alur kerja global. Cakupan ini cocok untuk alur kerja yang tidak bergantung pada proyek tertentu, seperti riset mendalam.",
  "workflows.hub.global.hint": "Terlihat dari semua proyek",
  "workflows.hub.global.noLocalRuntime":
    "Agen lokal tidak dapat dihubungi, sehingga alur kerja global tidak tersedia.",
  "workflows.hub.global.title": "Global",
  "workflows.hub.global.unsupported":
    "Agen saat ini tidak mendukung alur kerja global.",
  "workflows.hub.group.current": "Saat ini",
  "workflows.hub.history.empty": "Belum ada eksekusi.",
  "workflows.hub.history.note":
    'Catatan eksekusi berasal dari jurnal alur kerja proyek ini dan tetap tersimpan setelah aplikasi dimulai ulang. Pilih "Buka eksekusi" untuk kembali ke chat tempat alur kerja dijalankan dan membuka detail eksekusinya.',
  "workflows.hub.history.open": "Buka eksekusi",
  "workflows.hub.history.tokens": "{tokens} token",
  "workflows.hub.invalid": "{count} file tidak dapat dibaca",
  "workflows.hub.invalidOne": "{count} file tidak dapat dibaca",
  "workflows.hub.lastRun.completed": "Selesai",
  "workflows.hub.lastRun.errored": "Terjadi kesalahan",
  "workflows.hub.lastRun.never": "Belum dijalankan",
  "workflows.hub.lastRun.running": "Sedang berjalan",
  "workflows.hub.lastRun.stopped": "Dihentikan",
  "workflows.hub.launch.cancel": "Batal",
  "workflows.hub.launch.error.compile_failed":
    "Skrip alur kerja gagal dikompilasi",
  "workflows.hub.launch.error.generic": "Alur kerja gagal dimulai",
  "workflows.hub.launch.error.invalid_args": "Beberapa argumen tidak valid",
  "workflows.hub.launch.error.invalid_json": "JSON tidak valid",
  "workflows.hub.launch.error.invalid_name": "Nama alur kerja tidak valid",
  "workflows.hub.launch.error.invalid_number": "Harus berupa angka",
  "workflows.hub.launch.error.not_found": "Alur kerja ini tidak ditemukan",
  "workflows.hub.launch.error.required": "Wajib diisi",
  "workflows.hub.launch.error.session_busy": "Sesi sedang sibuk. Coba lagi.",
  "workflows.hub.launch.error.start_failed": "Alur kerja gagal dimulai",
  "workflows.hub.launch.error.unsupported":
    "Agen saat ini tidak mendukung eksekusi alur kerja secara langsung",
  "workflows.hub.launch.noLocalProject":
    "Buka proyek lokal untuk menjalankan alur kerja ini",
  "workflows.hub.launch.note": "Langsung berjalan dalam sesi baru di {project}",
  "workflows.hub.launch.required": "Wajib diisi",
  "workflows.hub.launch.scope.global": "Global",
  "workflows.hub.launch.scope.project": "Proyek",
  "workflows.hub.launch.submit": "Jalankan",
  "workflows.hub.launch.target": "Jalankan di",
  "workflows.hub.launch.title": "Jalankan {name}",
  "workflows.hub.loadError": "Gagal membaca alur kerja: {error}",
  "workflows.hub.move.failed": "Gagal memindahkan: {reason}",
  "workflows.hub.move.targetExists":
    "Alur kerja dengan nama yang sama sudah ada di lokasi tujuan",
  "workflows.hub.move.toast.project": "Dipindahkan ke {project}",
  "workflows.hub.moveDialog.noLocalProject":
    "Buka proyek lokal untuk memindahkan alur kerja ini",
  "workflows.hub.moveDialog.submit": "Pindahkan",
  "workflows.hub.moveDialog.title": "Pindahkan ke proyek",
  "workflows.hub.noWorkspace": "Buka workspace untuk melihat alur kerjanya.",
  "workflows.hub.openSettings": "Pengaturan alur kerja",
  "workflows.hub.promote.failed":
    "Gagal menjadikan alur kerja global: {reason}",
  "workflows.hub.reason.invalid_name": "Nama tidak valid",
  "workflows.hub.reason.not_found": "File tidak ditemukan",
  "workflows.hub.reason.parse_error": "Metadata di awal file gagal diurai",
  "workflows.hub.reason.read_error": "File tidak dapat dibaca",
  "workflows.hub.refresh": "Segarkan",
  "workflows.hub.sectionTitle": "Alur kerja tersimpan",
  "workflows.hub.time.duration.minutes": "{minutes} mnt {seconds} dtk",
  "workflows.hub.time.duration.seconds": "{seconds} dtk",
  "workspace.addNewWorkspace": "Tambah ruang kerja baru",
  "workspace.backToWorkspace": "Kembali ke workspace",
  "workspace.context.lastActivity": "Terakhir aktif {time}",
  "workspace.noActiveForNewTask":
    "Belum ada ruang kerja tersedia. Buka ruang kerja dulu.",
  "workspace.openFolder": "Buka folder",
  "workspace.openPluginsSettings": "Marketplace plugin",
  "workspace.openScheduledSettings": "Otomatisasi",
  "workspace.openWorkspace": "Buka workspace",
  "workspace.startFromScratch": "Mulai dari nol",
  "workspace.wslUncPrompt.continuePath": "Lanjutkan dengan jalur ini",
  "workspace.wslUncPrompt.description":
    "Anda memilih jalur WSL:\n{path}\n\nSebaiknya buka melalui koneksi WSL. Anda juga dapat melanjutkan dengan jalur tersebut.",
  "workspace.wslUncPrompt.openWsl": "Buka koneksi WSL",
  "workspace.wslUncPrompt.title": "Buka melalui koneksi jarak jauh WSL?",
  "workspaceFileTree.addToChat": "Tambahkan ke chat",
  "workspaceFileTree.backToTasks": "Kembali ke tugas",
  "workspaceFileTree.clearSearch": "Kosongkan pencarian file",
  "workspaceFileTree.collapseNavigation": "Ciutkan navigasi berkas",
  "workspaceFileTree.empty": "Direktori ini kosong.",
  "workspaceFileTree.gitStatus.ignored": "Diabaikan",
  "workspaceFileTree.noResults": "Tidak ada file yang cocok.",
  "workspaceFileTree.openFailed": "Tidak dapat membuka item ini",
  "workspaceFileTree.openInBrowser": "Buka di browser bawaan",
  "workspaceFileTree.openWith": "Buka dengan",
  "workspaceFileTree.readFailed": "Gagal membaca direktori",
  "workspaceFileTree.refresh": "Segarkan pohon file",
  "workspaceFileTree.searchLabel": "Cari file",
  "workspaceFileTree.searchPlaceholder": "Cari file...",
  "workspaceFileTree.showAllFiles": "Tampilkan semua file",
  "workspaceFileTree.showChangedFiles": "Tampilkan hanya file yang berubah",
  "workspaceFileTree.title": "Workspace",
  "workspaceHeader.help.community": "Komunitas pengguna",
  "workspaceHeader.help.copyDeviceMid": "Salin MID perangkat",
  "workspaceHeader.help.deviceMidCopied": "MID perangkat berhasil disalin",
  "workspaceHeader.help.deviceMidCopyFailed":
    "Gagal menyalin MID perangkat. Periksa izin akses clipboard, lalu coba lagi.",
  "workspaceHeader.help.docs": "Dokumentasi produk",
  "workspaceHeader.help.issueReport": "Laporkan masalah",
  "workspaceHeader.help.menu": "Bantuan",
  "workspaceHeader.help.productRequest": "Usulkan fitur",
  "workspaceHeader.help.productRequestDraft": "Saya ingin mengusulkan: ",
  "workspaceHeader.help.reportVulnerability": "Laporkan kerentanan",
  "workspaceSidebar.addProject": "Tambahkan proyek",
  "workspaceSidebar.archivedTasks": "Diarsipkan",
  "workspaceSidebar.closeTaskSearch": "Tutup pencarian tugas",
  "workspaceSidebar.collapseAllGroups": "Ciutkan semua",
  "workspaceSidebar.connecting": "Sedang menghubungkan",
  "workspaceSidebar.connectionDetails": "Lihat detail koneksi untuk {device}",
  "workspaceSidebar.projectDevice": "Perangkat",
  "workspaceSidebar.projectLine": "Jenis koneksi",
  "workspaceSidebar.projectPath": "Path proyek",
  "workspaceSidebar.conversationsSection": "Tugas",
  "workspaceSidebar.empty": "Belum ada ruang kerja. Buka satu untuk memulai.",
  "workspaceSidebar.expandAllGroups": "Bentangkan semua",
  "workspaceSidebar.hideSidebar": "Alihkan bilah sisi",
  "workspaceSidebar.newConversation": "Tugas baru",
  "workspaceSidebar.newRemoteConnection": "Koneksi jarak jauh baru…",
  "workspaceSidebar.noConversations": "Belum ada tugas",
  "workspaceSidebar.noProjects": "Tidak ada proyek terbuka",
  "workspaceSidebar.notConnected": "Tidak terhubung",
  "workspaceSidebar.openRemoteProject": "Buka proyek jarak jauh",
  "workspaceSidebar.organize": "Tampilan",
  "workspaceSidebar.organizeByProject": "Proyek",
  "workspaceSidebar.organizeChronologicalList": "Linimasa",
  "workspaceSidebar.organizeGrouped": "Kelompokkan",
  "workspaceSidebar.projectsSection": "Proyek",
  "workspaceSidebar.reconnect": "Hubungkan kembali",
  "workspaceSidebar.recoveringAutomaticShort":
    "Memulihkan koneksi {attempt}/{limit}",
  "workspaceSidebar.remoteProject": "Proyek jarak jauh",
  "workspaceSidebar.remove": "Hapus",
  "workspaceSidebar.removeRunningWorkspace.confirm": "Hapus dan hentikan",
  "workspaceSidebar.removeRunningWorkspace.description":
    "Proyek ini masih punya chat atau Agen yang berjalan. Menghapusnya akan menghentikan dan melepas status runtime terkait, tetapi riwayat tugas tidak dihapus.",
  "workspaceSidebar.removeRunningWorkspace.title":
    "Hapus proyek yang berjalan?",
  "workspaceSidebar.reorderSection": "Pindahkan bagian {section}",
  "workspaceSidebar.resizeSidebar": "Ubah ukuran sidebar",
  "workspaceSidebar.searchArchivedTasksPlaceholder": "Cari tugas diarsipkan...",
  "workspaceSidebar.searchTasks": "Cari tugas",
  "workspaceSidebar.searchTasksPlaceholder": "Cari tugas...",
  "workspaceSidebar.showFileTree": "Tampilkan file",
  "workspaceSidebar.showSidebar": "Alihkan bilah sisi",
  "workspaceSidebar.sortBy": "Urutkan berdasarkan",
  "workspaceSidebar.sortByCreated": "Waktu pembuatan",
  "workspaceSidebar.sortByUpdated": "Waktu pembaruan",
  "workspaceSidebar.sshConnectionAlias": "Alias",
  "workspaceSidebar.sshConnectionHost": "Host",
  "workspaceSidebar.sshConnectionPath": "Jalur",
  "workspaceSidebar.sshConnectionTitle": "Koneksi SSH",
  "workspaceSidebar.taskViewOptions": "Filter dan urutkan",
  "workspaceSidebar.toggleArchivedTasks": "Diarsipkan",
  "workspaceSidebar.toggleSidebar": "Tampilkan/sembunyikan sidebar",
  "workspaceSidebar.unavailableLocalDirectory":
    "Direktori workspace tidak ada atau tidak dapat diakses. Untuk saat ini, Anda hanya dapat melihat riwayat. Pulihkan direktori tersebut dan mulai ulang Quin untuk melanjutkan.",
  "workspaceSidebar.unavailableWorktree":
    "Worktree tugas ini telah dihapus. Untuk sekarang Anda hanya bisa melihat riwayat. Tugas baru tidak terpengaruh.",
  "workspaceSidebar.viewByWorkspace": "Per proyek",
  "workspaceSidebar.windowsReservedNameRisk":
    "Proyek dihapus, tetapi terdeteksi {count} berkas bernama terlarang Windows yang dapat mengganggu penghapusan atau penggantian nama folder nanti: {path}",
  "workspaceSidebar.workspaces": "Tugas",
  "wsl.defaultDistro": "Distribusi default",
  "wsl.defaultUser": "Pengguna default",
  "wsl.description":
    "Hubungkan ke distro bawaan, atau pilih distro tertentu yang terpasang di perangkat ini.",
  "wsl.detectedCount": "{count} distribusi terdeteksi di perangkat ini.",
  "wsl.distro": "Distribusi",
  "wsl.loading": "Mendeteksi distribusi WSL...",
  "wsl.noDistros":
    "Tidak ada distribusi WSL yang terdeteksi. Anda tetap dapat terhubung ke distribusi default jika WSL sudah terpasang.",
  "wsl.rootWarning":
    "Mode root menjalankan host jarak jauh, agen, dan terminal sebagai root. File yang dibuat selama sesi mungkin menjadi milik root.",
  "wsl.selectDistro": "Pilih distribusi",
  "wsl.user": "Pengguna Linux",
  "wsl.userDescription":
    "Kosongkan untuk menggunakan pengguna default distribusi. Masukkan root atau nama pengguna Linux lain yang sudah ada untuk menjalankan perintah WSL sebagai pengguna tersebut.",
  "wsl.validation.invalidUser":
    "Nama pengguna Linux tidak boleh mengandung karakter kontrol, titik dua, garis miring, atau garis miring terbalik. Panjangnya maksimal 64 karakter.",
  // 会议助手（P1）：入口、录制控制、字幕与降级提示。
  "meeting.title": "Asisten rapat",
  "meeting.template.general": "Rapat umum",
  "meeting.template.general.description": "Gaya bawaan, rangkuman sesuai isi.",
  "meeting.template.decision": "Rapat keputusan",
  "meeting.template.decision.description": "Topik, opsi, dan keputusan akhir.",
  "meeting.template.brainstorm": "Curah ide",
  "meeting.template.brainstorm.description": "Kumpulkan ide tanpa memaksakan kesimpulan.",
  "meeting.template.standup": "Standup harian",
  "meeting.template.standup.description": "Kemarin, hari ini, dan hambatan.",
  "meeting.template.kickoff": "Kickoff proyek",
  "meeting.template.kickoff.description": "Tujuan, ruang lingkup, peran, dan milestone.",
  "meeting.template.requirements-review": "Tinjauan kebutuhan",
  "meeting.template.requirements-review.description": "Latar, ruang lingkup, dan kesimpulan.",
  "meeting.template.tech-review": "Tinjauan teknis",
  "meeting.template.tech-review.description": "Usulan, risiko, dan catatan tinjauan.",
  "meeting.template.retrospective": "Retrospektif",
  "meeting.template.retrospective.description": "Yang baik, perbaikan, dan langkah berikutnya.",
  "meeting.template.customer-visit": "Kunjungan pelanggan / penjualan",
  "meeting.template.customer-visit.description": "Kebutuhan, keberatan, dan tindak lanjut.",
  "meeting.template.business-review": "Tinjauan bisnis",
  "meeting.template.business-review.description": "Metrik utama, masalah, dan keputusan.",
  "meeting.template.training": "Pelatihan / catatan kursus",
  "meeting.template.training.description": "Poin kunci, contoh, dan latihan.",
  "meeting.template.podcast": "Wawancara / podcast",
  "meeting.template.podcast.description": "Alur percakapan, pandangan, dan kutipan.",
  "meeting.template.weekly.description": "Agenda, kemajuan, keputusan, dan tugas.",
  "meeting.template.interview.description": "Performa kandidat, tanya jawab, dan evaluasi.",
  "meeting.template.one-on-one.description": "Umpan balik pribadi, tujuan, dan tindak lanjut.",
  "meeting.template.free.description": "Struktur mengikuti isi.",
  "meeting.filter.unarchived": "Belum diarsipkan",
  "meeting.filter.archived": "Diarsipkan",
  "meeting.groups.title": "Grup",
  "meeting.groups.ungrouped": "Tanpa grup",
  "meeting.groups.create": "Grup baru",
  "meeting.groups.namePlaceholder": "Nama grup",
  "meeting.groups.confirm": "Buat grup",
  "meeting.action.more": "Tindakan lain",
  "meeting.action.moveToGroup": "Pindah ke grup",
  "meeting.action.rename": "Ganti nama",
  "meeting.action.archive": "Arsipkan",
  "meeting.action.unarchive": "Batal arsipkan",
  "meeting.renamePlaceholder": "Nama rapat",
  "meeting.listening": "Mendengarkan…",
  "meeting.ask.title": "Tanya AI",
  "meeting.ask.placeholder": "Tanyakan tentang rapat ini…",
  "meeting.ask.send": "Tanya",
  "meeting.ask.empty": "Tanyakan kepada AI tentang rapat ini — jawaban hanya memakai transkrip.",
  "meeting.ask.failed": "Gagal bertanya: {error}",
  "meeting.summary.notFoundHint": "Endpoint model mengembalikan 404: periksa URL API dan nama model penyedia di Pengaturan › Pengaturan model (URL kompatibel OpenAI DeepSeek adalah https://api.deepseek.com/v1).",
  "meeting.description": "Teks langsung dan ringkasan · audio tidak disimpan",

  "meeting.filter.label": "Status rapat",
  "meeting.filter.all": "Semua",
  "meeting.filter.active": "Berlangsung",
  "meeting.filter.ended": "Selesai",
  "meeting.list.today": "Hari ini",
  "meeting.list.yesterday": "Kemarin",
  "meeting.engine.checking": "Memeriksa mesin suara…",
  "meeting.engine.ready": "Mesin suara siap",
  "meeting.engine.missing": "Pengenalan suara belum siap — tanpa teks",
  "meeting.todos.createTask": "Tambah sebagai tugas",
  "meeting.export": "Ekspor",
  "meeting.export.markdown": "Markdown (.md)",
  "meeting.export.docx": "Word (.doc)",
  "meeting.export.pdf": "PDF",
  "meeting.export.srt": "Subtitle SRT (.srt)",
  "meeting.export.vtt": "Subtitle WebVTT (.vtt)",
  "meeting.export.saved": "Diekspor",
  "meeting.export.failed": "Gagal mengekspor: {error}",
  "meeting.summary.title": "Ringkasan",
  "meeting.summary.todos": "Tugas",
  "meeting.summary.generate": "Buat ringkasan",
  "meeting.summary.regenerate": "Buat ulang",
  "meeting.summary.empty": "Belum ada ringkasan. Setelah dibuat, klik penanda waktu untuk kembali ke transkrip.",
  "meeting.summary.noModel": "Tidak ada model terkonfigurasi. Atur di Pengaturan › Penyedia model.",
  "meeting.summary.failed": "Gagal membuat: {error}",
  "meeting.summary.templateLabel": "Templat ringkasan",
  "meeting.summary.recordingHint": "Ringkasan dapat dibuat setelah rapat berakhir.",
  "meeting.summary.model": "Model: {model}",
  "meeting.template.weekly": "Rapat mingguan",
  "meeting.template.interview": "Catatan wawancara",
  "meeting.template.one-on-one": "1:1",
  "meeting.template.free": "Catatan bebas",
  "meeting.todos.empty": "Belum ada tugas. Diekstrak bersama ringkasan.",
  "meeting.todos.owner": "Penanggung jawab: {owner}",
  "meeting.todos.due": "Tenggat: {due}",
  "meeting.todos.seek": "Ke transkrip",
  "meeting.detect.prompt": "\"{app}\" sedang menggunakan mikrofon. Mulai merekam rapat ini?",
  "meeting.detect.start": "Mulai mendengarkan",  "meeting.start": "Mulai mendengarkan",
  "meeting.search.placeholder": "Cari rapat",
  "meeting.list.empty": "Belum ada rapat",
  "meeting.list.segmentCount": "{count} segmen",
  "meeting.list.hasSummary": "Ringkasan tersedia",
  "meeting.status.recording": "Merekam",
  "meeting.status.paused": "Dijeda",
  "meeting.status.ended": "Selesai",
  "meeting.pause": "Jeda",
  "meeting.resume": "Lanjutkan",
  "meeting.end": "Hentikan dan simpan",
  "meeting.delete": "Hapus rapat",
  "meeting.deleteConfirmShort": "Konfirmasi",
  "meeting.capture.localActive": "Mikrofon: merekam",
  "meeting.capture.localIdle": "Mikrofon: tidak ada audio",
  "meeting.capture.remoteActive": "Audio sistem: merekam",
  "meeting.capture.remoteIdle": "Audio sistem: tidak ada audio",
  "meeting.capture.engineMissing": "Pengenalan suara belum siap; teks tidak akan dibuat (aktifkan transkripsi lokal di Pengaturan › Suara atau centang Pengenalan suara (ASR) di Pengaturan › Model)",
  "meeting.capture.systemAudioDegraded": "Audio sistem tidak tertangkap (izin atau batasan platform); hanya mikrofon",
  "meeting.detail.waitingSegments": "Menunggu suara…",
  "meeting.detail.noSegments": "Rapat ini belum memiliki teks.",
  "meeting.empty.title": "Belum ada rapat",
  "meeting.empty.description": "Klik Mulai mendengarkan untuk menangkap mikrofon dan audio sistem. Audio diproses secara lokal dan tidak pernah disimpan.",
  "meeting.source.local": "Lokal",
  "meeting.source.remote": "Jarak jauh",
  "meeting.error.unsupported": "Asisten rapat tidak didukung di versi ini.",
  "meeting.error.micUnavailable": "Tidak dapat mengakses mikrofon. Periksa izin sistem.",
  "meeting.error.startFailed": "Gagal memulai perekaman.",
  "meeting.speaker.remoteLabel": "Remote · {name}",
  "meeting.speaker.rename": "Ganti nama",
  "meeting.speaker.namePlaceholder": "Masukkan nama pembicara",
  "meeting.speaker.mergeInto": "Gabungkan ke…",
  "meeting.speaker.assignSegment": "Pindahkan baris ini",
  "meeting.speaker.assignNone": "Tidak dikenal (hanya tampilkan remote)",
  "meeting.speaker.guessBadge": "Tebakan AI: {name}",
  "meeting.speaker.guessReject": "Bukan orang itu",
  "meeting.speaker.guessTitle": "Tebakan nama AI",
  "meeting.speaker.guessRunning": "Menebak nama…",
  "meeting.speaker.libraryLinked": "Pustaka suara: {name}",
  "meeting.speaker.librarySuggestion": "Mirip «{name}» di pustaka suara",
  "meeting.speaker.libraryUse": "Itu orangnya",
  "meeting.speaker.libraryDismiss": "Abaikan",
  "meeting.speaker.libraryRegister": "Ingat suara ini",
  "meeting.speaker.libraryRegisterTitle": "Ingat suara ini",
  "meeting.speaker.libraryRegisterConfirm": "Hanya menyimpan vektor cetak suara dari suara ini di perangkat ini (audio tidak disimpan dan tidak disinkronkan ke cloud), agar pembicara ini bisa dikenali otomatis nanti.",
  "meeting.speaker.libraryRegisterName": "Simpan sebagai nama",
  "meeting.speaker.libraryRemove": "Hapus cetak suara",
  "meeting.speaker.managerTitle": "Pembicara",
  "meeting.speaker.searchPlaceholder": "Cari pembicara",
  "meeting.speaker.undo": "Urungkan langkah terakhir",
  "meeting.speaker.anonymous": "Anonim di rapat ini",
  "meeting.speaker.anonymousHint": "Hanya tampilkan «Pembicara N», tanpa nama",
  "meeting.speaker.empty": "Belum ada pembicara remote yang terdeteksi",
  "meeting.speaker.librarySection": "Suara yang diingat",
  "meeting.speaker.libraryEmpty": "Belum ada suara yang diingat",
  "meeting.segment.edit": "Edit teks",
  "meeting.segment.save": "Simpan",
  "meeting.segment.cancel": "Batal",
  "meeting.segment.remove": "Hapus baris ini",
  "meeting.autoEnd.prompt": "Aplikasi rapat telah ditutup; perekaman akan berakhir otomatis dalam {seconds} detik",
  "meeting.autoEnd.keep": "Lanjutkan merekam",
  "launcher.capture.history": "Riwayat tangkapan layar",
  "launcher.capture.historyEmpty": "Belum ada riwayat tangkapan layar",
  "launcher.capture.historyDelete": "Hapus catatan",
  "launcher.capture.onboardingTitle": "Alat tangkapan layar mandiri",
  "launcher.capture.onboardingBody": "Seret untuk memilih area · pilih alat anotasi · Esc keluar bertahap; atur perilaku simpan dan salin di Pengaturan › Tangkapan layar.",
  "launcher.capture.historyLoadFailed": "Gagal membaca riwayat tangkapan layar",
  "launcher.capture.scrollRunning": "Sedang mengambil tangkapan gulir… {frames} bingkai tertangkap",
  "launcher.capture.scrollStop": "Berhenti",
  "launcher.capture.scrollResult": "Gambar panjang dibuat",
  "launcher.capture.scrollDiscard": "Buang",
  "settings.recording.format.mp4": "MP4 (H.264 + AAC)",
  "settings.recording.format.gif": "GIF animasi",
  "settings.recording.format.apng": "APNG animasi",
  "settings.recording.format.webp": "WebP animasi",
  "launcher.suggest.projectTitle": "Ganti proyek",
  "launcher.suggest.slashHint": "Perintah garis miring diproses oleh Agen ruang kerja: ketik perintah lengkap lalu tekan Enter (mis. /compact)",
  "launcher.capture.foregroundWindow": "Jendela latar depan",
  "launcher.capture.fullscreen": "Layar penuh",
  "pinManager.title": "Manajer pin",
  "pinManager.selectAll": "Pilih semua",
  "pinManager.selectNone": "Batalkan pilihan",
  "pinManager.copySelected": "Salin yang dipilih",
  "pinManager.saveSelected": "Simpan yang dipilih",
  "pinManager.closeSelected": "Tutup yang dipilih",
  "pinManager.closeOne": "Tutup",
  "pinManager.empty": "Tidak ada pin terbuka",
  "pinManager.savedCount": "{count} pin disimpan",
  "pinManager.copiedCount": "{count} pin disalin",
  "launcher.capture.color": "Warna",
  "launcher.composer.projectSwitchHint": "Pilih proyek · ▲▼ untuk beralih",
  "launcher.composer.attachHint": "Tambah lampiran {shortcut}",
  "launcher.composer.dictationHint": "Input suara — tahan {shortcut}",
  "launcher.dragCaptureHint": "Seret untuk tangkapan layar",
  "chat.placeholder.voiceHotkeyHint": ", atau tekan {hotkey} untuk input suara",
  "chat.composer.voice.hintLabel": "Input suara",
  "bots.botTokenDescription.discord": "Integrasi bot Discord sudah direncanakan.",
  "bots.botTokenDescription.wecom": "Integrasi bot WeCom sudah direncanakan.",
  "bots.feishuRegistration.success": "Pendaftaran berhasil",
  "browser.design.edit.appearance": "Tampilan",
  "browser.design.edit.background": "Latar belakang",
  "browser.design.edit.borderRadius": "Radius sudut",
  "browser.design.edit.color": "Warna",
  "browser.design.edit.content": "Konten",
  "browser.design.edit.fill": "Isian",
  "browser.design.edit.fontSize": "Ukuran font",
  "browser.design.edit.fontWeight": "Ketebalan font",
  "browser.design.edit.kind.button": "Tombol",
  "browser.design.edit.kind.container": "Kontainer",
  "browser.design.edit.kind.heading": "Judul",
  "browser.design.edit.kind.image": "Gambar",
  "browser.design.edit.kind.link": "Tautan",
  "browser.design.edit.kind.text": "Teks",
  "browser.design.edit.opacity": "Opasitas",
  "browser.design.edit.paddingBottom": "Padding bawah",
  "browser.design.edit.paddingLeft": "Padding kiri",
  "browser.design.edit.paddingRight": "Padding kanan",
  "browser.design.edit.paddingTop": "Padding atas",
  "browser.design.edit.parent": "Pilih elemen induk",
  "browser.design.edit.typography": "Tipografi",
  "browser.design.edit.weight.300": "Ringan (300)",
  "browser.design.edit.weight.400": "Reguler (400)",
  "browser.design.edit.weight.500": "Sedang (500)",
  "browser.design.edit.weight.600": "Semi tebal (600)",
  "browser.design.edit.weight.700": "Tebal (700)",
  "browser.design.edit.weight.800": "Ekstra tebal (800)",
  "browser.design.inspector.close": "Tutup inspektur desain",
  "browser.design.inspector.empty": "Pilih elemen di halaman untuk mengedit gayanya.",
  "browser.design.inspector.height": "Tinggi",
  "browser.design.inspector.layout": "Tata letak",
  "browser.design.inspector.selectedCount": "{count} elemen dipilih",
  "browser.design.inspector.title": "Inspektur desain",
  "browser.design.inspector.width": "Lebar",
  "browser.design.source.notMatched": "Lokasi sumber elemen ini tidak ditemukan.",
  "browser.design.source.pageUnavailable": "Halaman ini tidak dapat diedit.",
  "browser.design.source.unreadable": "File sumber tidak dapat dibaca.",
  "browser.design.variables": "Variabel halaman",
  "browser.design.variables.empty": "Tidak ada variabel halaman.",
  "browser.design.edit.align.left": "Rata kiri",
  "browser.design.edit.align.center": "Rata tengah",
  "browser.design.edit.align.right": "Rata kanan",
  "browser.design.edit.customColor": "Warna khusus",
  "browser.design.edit.pageColors": "Warna halaman",
  "browser.design.source.changed": "File sumber berubah di tempat lain. Muat ulang dan coba lagi.",
  "browser.design.source.notFound": "File sumber tidak ditemukan.",
  "browser.design.source.undoUnavailable": "Tidak ada perubahan untuk dibatalkan.",
  "browser.design.source.writeFailed": "Tidak dapat menulis perubahan ke file sumber.",
  "chat.contextOptimization.completedAuto": "Percakapan dioptimalkan secara otomatis",
  "chat.previewCards.copyLink": "Salin tautan",
  "chat.previewCards.openFileFailed": "Tidak dapat membuka file ini",
  "chat.previewCards.openWith": "Buka dengan…",
  "chat.previewCards.previewInSidePane": "Pratinjau di panel samping",
  "chat.remoteFolder.confirm": "Gunakan folder ini",
  "chat.remoteFolder.restored": "{project} dipulihkan di {device}",
  "chat.remoteFolder.unresolved": "Tidak ada proyek yang cocok untuk folder ini.",
  "chat.selections.commentAddTitle": "Tambahkan komentar",
  "chat.selections.commentDelete": "Hapus komentar",
  "chat.selections.commentDeleted": "Komentar dihapus",
  "chat.selections.commentEditHint": "Enter untuk menyimpan · Esc untuk membatalkan",
  "chat.selections.commentEditSave": "Simpan",
  "chat.selections.commentEditTitle": "Edit komentar",
  "chat.selections.commentHint": "Enter untuk menyimpan · Shift+Enter untuk baris baru",
  "chat.selections.commentPlaceholder": "Tulis komentar…",
  "chat.selections.commentSave": "Komentari",
  "chat.selections.commentUndo": "Urungkan",
  "chat.statusPanel.viewAllChanges": "Lihat semua perubahan",
  "chat.target.elapsed": "Berlalu {duration}",
  "chat.toolCall.fallback.error": "Kesalahan",
  "chat.toolCall.fallback.noResult": "Tidak ada hasil",
  "chat.toolCall.fallback.waiting": "Menunggu hasil…",
  "chat.toolCall.kind.webFetch": "Ambil web",
  "chat.toolCall.session.accepted": "Diterima",
  "chat.toolCall.session.attention": "Perlu perhatian",
  "chat.toolCall.session.cancelled": "Dibatalkan",
  "chat.toolCall.session.completed": "Selesai",
  "chat.toolCall.session.count": "{count} sesi",
  "chat.toolCall.session.empty": "Tidak ada sesi ditemukan.",
  "chat.toolCall.session.failed": "Gagal",
  "chat.toolCall.session.found": "{count} sesi ditemukan",
  "chat.toolCall.session.idle": "Diam",
  "chat.toolCall.session.message": "Pesan",
  "chat.toolCall.session.messages": "Pesan",
  "chat.toolCall.session.more": "Ada lebih banyak hasil.",
  "chat.toolCall.session.noMessages": "Tidak ada pesan.",
  "chat.toolCall.session.noResult": "Tidak ada hasil",
  "chat.toolCall.session.partial": "Beberapa sumber tidak dapat ditelusuri.",
  "chat.toolCall.session.pending": "Menunggu",
  "chat.toolCall.session.queued": "Dalam antrean",
  "chat.toolCall.session.rejected": "Ditolak",
  "chat.toolCall.session.result": "Hasil",
  "chat.toolCall.session.running": "Berjalan",
  "chat.toolCall.session.scope": "Cakupan pencarian",
  "chat.toolCall.session.sessions": "Sesi",
  "chat.toolCall.session.stopped": "Dihentikan",
  "chat.toolCall.session.target": "Target",
  "chat.toolCall.session.textResult": "Hasil teks",
  "chat.toolCall.session.timedOut": "Waktu habis",
  "chat.toolCall.session.unknown": "Tidak diketahui",
  "chat.toolCall.session.unknownSession": "Sesi tidak diketahui",
  "chat.toolCall.session.waitEnded": "Penantian berakhir",
  "chat.toolCall.session.waitingResult": "Menunggu hasil…",
  "chat.toolCall.session.ListSessions": "Daftar sesi",
  "chat.toolCall.session.ReadSession": "Baca sesi",
  "chat.toolCall.session.SendToSession": "Kirim ke sesi",
  "chat.toolCall.session.WaitSessions": "Tunggu sesi",
  "chat.toolCall.session.ListSessions.running": "Mendaftar sesi",
  "chat.toolCall.session.ReadSession.running": "Membaca sesi",
  "chat.toolCall.session.SendToSession.running": "Mengirim ke sesi",
  "chat.toolCall.session.WaitSessions.running": "Menunggu sesi",
  "chat.toolCall.session.role.user": "Pengguna",
  "chat.toolCall.session.role.assistant": "Asisten",
  "chat.toolCall.session.role.system": "Sistem",
  "chat.toolCall.session.role.tool": "Alat",
  "common.gotIt": "Mengerti",
  "common.hoursAgo": "{count} jam lalu",
  "common.justNow": "Baru saja",
  "common.minutesAgo": "{count} menit lalu",
  "common.saveChanges": "Simpan perubahan",
  "common.yesterday": "Kemarin",
  "composer.inputPrediction.acceptHint": "Tekan Tab untuk menerima",
  "conversationShare.disclosure.scope.generated": "Konten yang dihasilkan: file, gambar, dan artefak yang dibuat selama tugas",
  "conversationShare.disclosure.scope.tools": "Pemanggilan alat dan hasilnya",
  "directoryBrowser.errorUnavailable": "Direktori ini tidak tersedia.",
  "directoryBrowser.opening": "Membuka…",
  "git.branchComparison.noCommonHistory.helpBody": "Cabang saat ini tidak memiliki commit dasar yang sama dengan {upstream}, sehingga Git tidak dapat menghitung perbandingan.",
  "imageEditor.arrow": "Panah",
  "imageEditor.ellipse": "Elips",
  "imageEditor.pen": "Pena",
  "imageEditor.rectangle": "Persegi panjang",
  "imageEditor.select": "Pilih",
  "imageEditor.text": "Teks",
  "onboarding.stepDescription.agentsFile": "Tinjau dan pilih instruksi AGENTS.md yang akan dimigrasikan.",
  "preview.image.actionFailed": "Tidak dapat menyelesaikan tindakan ini. Coba lagi.",
  "preview.image.saveAndChooseApp": "Simpan dan pilih aplikasi",
  "preview.image.saveAndOpen": "Simpan dan buka",
  "resourceManager.storage.confirmDescription.config": "Berisi pengaturan, kredensial, memori, dan file ruang kerja; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.devTraces": "Berisi tangkapan protokol pengembangan dan diagnostik yang sudah tidak dipakai; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.exports": "Berisi bundel log yang diekspor dan lampiran umpan balik; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.logs": "Berisi log aplikasi dan agen serta laporan kerusakan; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.modelTrajectory": "Berisi catatan permintaan dan respons model lengkap yang digunakan penampil lintasan; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.other": "Berisi file tak terklasifikasi dan salinan lama setelah mengubah direktori data; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.runtimes": "Berisi runtime agen bawaan, komponen Computer Use, dan plugin; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.sessionStore": "Berisi indeks tugas, cuplikan sesi, dan titik pemeriksaan; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.subagentTranscripts": "Berisi catatan percakapan lengkap dari eksekusi subagen; menghapusnya tidak dapat dibatalkan.",
  "resourceManager.storage.confirmDescription.toolOutputs": "Berisi hasil alat yang diarsipkan, keluaran perintah, cache gambar, dan file sementara; menghapusnya tidak dapat dibatalkan.",
  "settings.evolution.evidence": "Bukti",
  "settings.machine.unknownRemote": "Perangkat tidak diketahui",
  "settings.mcp.failureAdvice.coding_plan_required": "Beli atau konfigurasikan Coding Plan untuk akun ini, lalu segarkan status.",
  "settings.mcp.failureAdvice.not_authenticated": "Masuk ke Quin Work, lalu segarkan status.",
  "settings.mcp.failureAdvice.official_origin_untrusted": "Periksa URL server MCP. Gunakan alamat resmi yang tepercaya atau perbarui konfigurasi server, lalu segarkan status.",
  "settings.mcpServers.import.mode.copy": "Salin",
  "settings.mcpServers.import.mode.copy.description": "Salin definisi server MCP ke Quin Work. Perubahan selanjutnya pada konfigurasi agen eksternal tidak akan disinkronkan secara otomatis.",
  "settings.mcpServers.import.mode.symlink": "Tautan simbolik",
  "settings.mcpServers.import.mode.symlink.description": "Buat tautan direktori ke konfigurasi agen eksternal. Quin Work mengikuti perubahan sumber berikutnya, tetapi server MCP bergantung pada ketersediaan jalur sumber tersebut.",
  "settings.mcpServers.import.modeHelp": "Bantuan mode impor",
  "settings.mcpServers.import.modeLabel": "Mode impor",
  "settings.mcpServers.import.skipReason.targetExists": "Target sudah ada",
  "settings.modelProvider.modelMetadata.invalid.inputFormat": "Input teks diperlukan",
  "settings.scope.deviceConnecting": "Menghubungkan ke {device}…",
  "settings.scope.deviceOffline": "{device} sedang offline",
  "settings.scope.localDevice": "Komputer ini",
  "sourceServer.restartCompletedToast": "{source} dimulai ulang dan disambungkan kembali.",
  "sourceServer.restartFailedToast": "Tidak dapat memulai ulang {source}. Tinjau log di Perangkat jarak jauh dan coba lagi.",
  "sourceServer.stopCompletedToast": "{source} dihentikan.",
  "sourceServer.stopFailedToast": "Tidak dapat menghentikan {source}. Tinjau log di Perangkat jarak jauh dan coba lagi.",
  "sourceServer.reinstallCompletedToast": "{source} dipasang ulang dan disambungkan kembali.",
  "sourceServer.reinstallFailedToast": "Tidak dapat memasang ulang {source}. Tinjau log di Perangkat jarak jauh dan coba lagi.",
  "ssh.validation.hostRequired": "Host wajib diisi",
  "ssh.validation.port": "Port harus antara 1 dan 65535",
  "ssh.validation.usernameRequired": "Nama pengguna wajib diisi",
  "taskList.managedWorktreeLabel": "Worktree terkelola",
  "webRemoteControl.switchDevice": "Ganti perangkat",
  "webRemoteControl.unnamedDevice": "Perangkat tanpa nama",
  "workspaceSidebar.manageDevice": "Kelola perangkat",
  "workspaceSidebar.openProjectHint": "Buka proyek untuk mulai bekerja di perangkat ini.",
  "workspaceSidebar.reconnectProjectHint": "Sambungkan kembali untuk membuka proyek di perangkat ini.",
  "workspaceSidebar.recoveringAutomaticAttempt": "Menyambungkan ulang secara otomatis ({attempt}/{limit})",
};

export default idID;
