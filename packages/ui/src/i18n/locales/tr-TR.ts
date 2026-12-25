/** tr-TR translations（上游共享键 + Quin 自研键全量译文；待译基线已清空，缺键仍按 en-US 回落） */
const trTR: Record<string, string> = {
  // 设置页：启动器 / 截图 / OCR / 录屏。
  "settings.launcher.title": "Başlatıcı",
  "settings.launcher.enabled": "Başlatıcı genel kısayol tuşunu etkinleştir",
  "settings.launcher.enabledHint": "Kapatıldığında çağırma kısayolu yanıt vermez; kapsül içindeki dikte ve ekran görüntüsü girişleri çalışmaya devam eder.",
  "settings.launcher.hotkeyUnavailable.accessibility": "Kısayol etkin değil: Quin Work için Erişilebilirlik iznini açın",
  "settings.launcher.hotkeyUnavailable.other": "Kısayol kaydedilemedi; başka bir uygulama tarafından kullanılıyor olabilir",
  "settings.launcher.hotkeyUnavailable.openSettings": "Sistem Ayarlarını Aç",
  "settings.launcher.hotkeyUnavailable.retry": "Yeniden Denetle",
  "settings.launcher.hotkeyUnavailable.tapOnly": "Burada basılı tutarak dikte kullanılamaz; bu kısayol yalnızca dokunarak çağırmayı destekler",
  "settings.launcher.shortcut": "Çağırma kısayolu",
  "settings.launcher.shortcutHint": "Genel kısayol tuşu kaydetmemek için boş bırakın. Varsayılan: {default}.",
  "settings.launcher.sound": "Uyarı sesleri",
  "settings.launcher.soundHint": "Görev tamamlandığında, kopyalama başarılı olduğunda, deklanşör, dikte ve kayıt başlangıç/bitişinde özgün uyarı seslerini çalar.",
  "settings.launcher.captureNote": "Sürükleyerek görüntü yakalama",
  "settings.launcher.captureNoteHint": "Başlatıcı içindeki kamera düğmesine tıklayın veya sürükleyin; alanı seçip ekran görüntüsünü ek olarak ekler.",
  "settings.launcher.captureNoteValue": "Yerleşik",
  "settings.screenshot.title": "Ekran görüntüsü",
  "settings.screenshot.enabled": "Bağımsız ekran görüntüsü aracını etkinleştir",
  "settings.screenshot.enabledHint": "Kapatıldığında bağımsız ekran görüntüsü kısayolu serbest kalır; başlatıcıda sürükleyerek yakalama etkilenmez.",
  "settings.screenshot.shortcut": "Ekran görüntüsü kısayolu",
  "settings.screenshot.shortcutHint": "Bağımsız ekran görüntüsü kısayol tuşu kaydetmemek için boş bırakın; varsayılan F1.",
  "settings.screenshot.delay": "Gecikmeli ekran görüntüsü (saniye)",
  "settings.screenshot.delayHint": "Bağımsız ekran görüntüsü çağrıldığında ekranı dondurmadan önce geri sayım; 0 hemen çekim yapar.",
  "settings.screenshot.saveDir": "Kayıt klasörü",
  "settings.screenshot.saveDirHint": "Boş bırakılırsa sistemin Resimler klasörüne kaydedilir.",
  "settings.screenshot.saveDirPlaceholder": "Sistem Resimler klasörü",
  "settings.screenshot.template": "Dosya adı şablonu",
  "settings.screenshot.templateHint": "YYYY, MM, DD, HH, mm, ss yer tutucularını destekler.",
  "settings.screenshot.format": "Görüntü biçimi",
  "settings.screenshot.formatHint": "WebP kodlayıcı henüz sağlanmadı; şu anda yalnızca PNG ve JPEG kaydedilebilir.",
  "settings.screenshot.formatWebpUnavailable": "WebP (kodlayıcı henüz sağlanmadı)",
  "settings.screenshot.format.png": "PNG",
  "settings.screenshot.format.jpeg": "JPEG",
  "settings.screenshot.quality": "Görüntü kalitesi",
  "settings.screenshot.qualityValue": "Kalite {value}",
  "settings.screenshot.afterCopy": "Kopyaladıktan sonra yapılacak işlem",
  "settings.screenshot.afterCopyHint": "Bağımsız ekran görüntüsü kopyalandıktan sonraki varsayılan davranış.",
  "settings.screenshot.afterCopy.exit": "Kopyala ve çık",
  "settings.screenshot.afterCopy.pin": "Kopyala ve sabitle",
  "settings.screenshot.afterCopy.save": "Kopyala ve kaydet",
  "settings.screenshot.afterCopy.silent": "Kopyala ve sessizce çık",
  "settings.screenshot.afterCopy.launcher": "Kopyala ve başlatıcıyı aç",
  "settings.screenshot.scrollInterval": "Kaydırmalı ekran görüntüsü aralığı (ms)",
  "settings.screenshot.scrollIntervalHint": "Otomatik kaydırma ile yakalama arasındaki aralık, 20–2000 ms.",
  "settings.screenshot.scrollIncludeToolbar": "Kaydırmalı ekran görüntüsüne araç çubuğunu dahil et",
  "settings.screenshot.scrollIncludeToolbarHint": "Varsayılan olarak ekran görüntüsü araç çubuğu uzun görüntüye dahil edilmez.",
  "settings.screenshot.historyMaxItems": "Geçmişte tutulacak en fazla öğe",
  "settings.screenshot.historyMaxDays": "Geçmişte tutulacak en fazla gün",
  "settings.screenshot.scrollNote": "Kaydırmalı ekran görüntüsü",
  "settings.screenshot.scrollNoteHint": "Kaydırmalı ekran görüntüsü, platformun tekerlek enjeksiyonu yeteneğine ihtiyaç duyar; mevcut sürüm henüz desteklenmediğini açıkça bildirir.",
  "settings.screenshot.scrollNoteValue": "Henüz sağlanmadı",
  "settings.ocr.title": "OCR",
  "settings.ocr.mode": "Tanıma modu",
  "settings.ocr.modeHint": "Varsayılan olarak yerel çevrimdışı tanıma; uzak moda geçildiğinde yalnızca seçim alanının PNG'si kendi yapılandırdığınız görüntü modeline gönderilir.",
  "settings.ocr.mode.local": "Yerel çevrimdışı",
  "settings.ocr.mode.remote": "Uzak model",
  "settings.ocr.localNote": "Yerel çevrimdışı mod",
  "settings.ocr.localNoteHint": "Windows sistem OCR'ını, macOS Vision'ı kullanır; ilgili yetenek yüklü değilse anlaşılır bir uyarı gösterilir.",
  "settings.ocr.localNoteValue": "İnternet gerekmez",
  "settings.ocr.remoteBaseUrl": "Uzak API adresi",
  "settings.ocr.remoteBaseUrlHint": "OpenAI uyumlu görüntü modeli API'sinin kök adresini girin (ör. Doubao / DeepSeek için /api/v3 veya /v1).",
  "settings.ocr.remoteModel": "Uzak model adı",
  "settings.ocr.remoteModelHint": "Görüntü girişini destekleyen çok kipli bir model seçin; ayrıntılar için sağlayıcının resmi belgelerine bakın.",
  "settings.ocr.remoteModelPlaceholder": "ör. doubao-1-5-vision-pro veya deepseek-vl",
  "settings.ocr.apiKey": "API anahtarı",
  "settings.ocr.apiKeyHint": "Anahtar sistemin şifreli kimlik bilgileri hizmetinde saklanır, setting.json dosyasına yazılmaz.",
  "settings.ocr.apiKeySavedHint": "Anahtar kaydedildi; üzerine yazmak için yeniden girin.",
  "settings.ocr.apiKeyPlaceholder": "Yeni anahtar girin",
  "settings.ocr.saveApiKey": "Anahtarı kaydet",
  "settings.ocr.apiKeySaved": "Uzak OCR anahtarı kaydedildi",
  "settings.ocr.language": "Tanıma dili ipucu",
  "settings.ocr.languageHint": "İsteğe bağlı, ör. zh-Hans / en-US; boş bırakılırsa otomatik algılanır.",
  "settings.ocr.copyResult": "OCR sonrası metni kopyala",
  "settings.ocr.copyResultHint": "Tanınan metni otomatik olarak panoya kopyalar.",
  "settings.recording.title": "Ekran kaydı",
  "settings.recording.enabled": "Ekran kaydını etkinleştir",
  "settings.recording.enabledHint": "Kapatıldığında ekran kaydı kısayol tuşu ve girişleri serbest bırakılır.",
  "settings.recording.shortcut": "Ekran kaydı kısayolu",
  "settings.recording.shortcutHint": "Genel ekran kaydı kısayol tuşu kaydetmemek için boş bırakın.",
  "settings.recording.regionMode": "Varsayılan kayıt alanı",
  "settings.recording.regionMode.region": "Alan",
  "settings.recording.regionMode.display": "Geçerli ekran",
  "settings.recording.regionMode.window": "Pencere",
  "settings.recording.systemAudio": "Sistem sesi",
  "settings.recording.systemAudioHint": "Sistemin çaldığı sesi kaydeder (Windows yerel loopback; macOS 14.2+ için ekran kaydı izni gerekir).",
  "settings.recording.microphone": "Mikrofon",
  "settings.recording.microphoneHint": "Mikrofonu da kaydedip sistem sesiyle karıştırır.",
  "settings.recording.frameRate": "Kare hızı",
  "settings.recording.resolution": "Çözünürlük",
  "settings.recording.resolution.720p": "720p",
  "settings.recording.resolution.1080p": "1080p",
  "settings.recording.resolution.native": "Özgün çözünürlük",
  "settings.recording.format": "Dışa aktarma biçimi",
  "settings.recording.formatHint": "WebM ve MP4 doğrudan kaydedilir; GIF/APNG/WebP kayıttan sonra kare kare dönüştürülür (en fazla 300 kare, 12 fps).",
  "settings.recording.format.webm": "WebM (VP9/VP8 + Opus)",
  "settings.recording.formatUnavailable": "{format} (kodlayıcı henüz sağlanmadı)",
  "settings.recording.quality": "Kalite",
  "settings.recording.qualityValue": "Kalite {value}",
  "settings.recording.countdown": "Kayıt geri sayımı (saniye)",
  "settings.recording.countdownHint": "Aralık 0–60; 0 kaydı hemen başlatır.",
  "settings.recording.saveDir": "Kayıt klasörü",
  "settings.recording.saveDirPlaceholder": "Sistem Videolar klasörü",
  "settings.recording.template": "Dosya adı şablonu",
  "settings.recording.showCursor": "Fare imlecini kaydet",
  "settings.recording.formatNote": "Dışa aktarma kodlayıcısı",
  "settings.recording.formatNoteHint": "Tüm formatlar etkin; MP4, Chromium H.264 desteğine bağlıdır ve desteklenmezse anlaşılır bir hata gösterir.",
  "settings.recording.formatNoteValue": "WebM / MP4 / GIF / APNG / WebP",
  // 桌面启动器 / 截图 / 录屏（独立窗口）。
  "launcher.placeholder": "Quin Work'a ne yapmak istediğinizi söyleyin…",
  "launcher.dictating": "Dinliyor…",
  "launcher.send": "Gönder",
  "launcher.attach": "Ek ekle",
  "launcher.screenshot": "Ekran görüntüsü",
  "launcher.dictationStart": "Dikteyi başlat",
  "launcher.dictationStop": "Dikteyi durdur",
  "launcher.selectProject": "Proje seç",
  "launcher.projectPickerTitle": "Proje seçin",
  "launcher.noProject": "Kullanılabilir proje yok",
  "launcher.noProjectHint": "Önce ana pencerede bir proje açın, ardından görevi göndermek için başlatıcıya dönün.",
  "launcher.removeAttachment": "Eki kaldır",
  "launcher.needContent": "İçerik girin veya ek ekleyin",
  "launcher.needPromptText": "Lütfen görev açıklaması ekleyin",
  "launcher.needProject": "Önce bir proje seçin",
  "launcher.pickFileFailed": "Dosya seçilemedi",
  "launcher.toast.submitFailed": "Gönderilemedi. Lütfen yeniden deneyin.",
  "launcher.dictation.failed": "Dikte başarısız. Lütfen yeniden deneyin.",
  "launcher.dictation.micError": "Mikrofona erişilemiyor. Lütfen sistem izinlerini kontrol edin.",
  "launcher.mini.title": "Quin çalışmaya başladı",
  "launcher.mini.viewTask": "Görevi görüntüle →",
  "launcher.onboarding.badge": "İlk kullanım",
  "launcher.onboarding.title": "Quin Work başlatıcısına hoş geldiniz",
  "launcher.onboarding.body": "Proje seçin ve görev yazın; konuşmak için kısayol tuşunu basılı tutun veya ekran görüntüsü için sürükleyin.",
  "launcher.onboarding.tipSubmit": "Görevi yazıp Enter tuşuna basarak görev listesine ekleyin",
  "launcher.onboarding.tipDictation": "Sesli dikteyi başlatmak için kısayol tuşunu 0,4 saniyeden uzun basılı tutun",
  "launcher.onboarding.tipCapture": "Ekran görüntüsü düğmesine tıklayın veya bu pencerede sürükleyerek alan seçin",
  "launcher.onboarding.shortcutHint": "Her zaman {shortcut} tuşuna basarak çağırın",
  "launcher.onboarding.start": "Başlayın",
  "launcher.capture.freezeFailed": "Ekran görüntüsü yakalanamadı",
  "launcher.capture.countdownHint": "Ekran görüntüsü birazdan başlıyor",
  "launcher.capture.dragHint": "Ekran görüntüsü alanını seçmek için sürükleyin · Çıkmak için Esc",
  "launcher.capture.magnifierHint": "Shift ile RGB/HEX değiştirin · Ctrl+C ile renk değerini kopyalayın",
  "launcher.capture.colorCopied": "Renk kopyalandı {color}",
  "launcher.capture.tool.select": "Seç / taşı",
  "launcher.capture.tool.rect": "Dikdörtgen",
  "launcher.capture.tool.ellipse": "Elips",
  "launcher.capture.tool.arrow": "Ok",
  "launcher.capture.tool.line": "Düz çizgi",
  "launcher.capture.tool.pen": "Kalem",
  "launcher.capture.tool.highlight": "Vurgula",
  "launcher.capture.tool.mosaic": "Mozaik",
  "launcher.capture.tool.text": "Metin",
  "launcher.capture.tool.number": "Sıra numarası",
  "launcher.capture.tool.eraser": "Silgi",
  "launcher.capture.strokeWidth": "Çizgi kalınlığı {width}",
  "launcher.capture.undo": "Geri al",
  "launcher.capture.redo": "Yinele",
  "launcher.capture.copy": "Kopyala",
  "launcher.capture.saveAs": "Farklı kaydet",
  "launcher.capture.download": "İndir",
  "launcher.capture.pin": "Sabitle",
  "launcher.capture.ocr": "Metni çıkar",
  "launcher.capture.scroll": "Kaydırmalı ekran görüntüsü",
  "launcher.capture.scrollUnsupported": "Bu platformda kaydırmalı ekran görüntüsü henüz desteklenmiyor",
  "launcher.capture.textPlaceholder": "Metin yazın, onaylamak için Enter",
  "launcher.capture.ocrResult": "Tanıma sonucu",
  "launcher.capture.ocrLoading": "Metin tanınıyor…",
  "launcher.capture.ocrRetry": "Yeniden dene",
  "launcher.capture.ocrEmpty": "(Metin tanınamadı)",
  "launcher.capture.ocrFailed": "Metin tanıma başarısız",
  "launcher.capture.ocrCopied": "Tanınan metin kopyalandı",
  "launcher.capture.copyFailed": "Kopyalama başarısız",
  "launcher.capture.copiedToLauncher": "Kopyalandı ve ek olarak eklendi",
  "launcher.capture.copied": "Panoya kopyalandı",
  "launcher.capture.pinFailed": "Sabitleme başarısız",
  "launcher.capture.saved": "Kaydedildi",
  "launcher.capture.saveFailed": "Kaydetme başarısız",
  "launcher.capture.pinned": "Ekrana sabitlendi",
  "launcher.ocr.modeLocal": "Yerel",
  "launcher.ocr.modeRemote": "Uzak",
  "recording.countdown": "Geri sayım",
  "recording.pause": "Duraklat",
  "recording.resume": "Devam et",
  "recording.stop": "Durdur",
  "recording.cancel": "İptal",
  "recording.exporting": "Video dışa aktarılıyor…",
  "recording.saved": "Ekran kaydı kaydedildi",
  "recording.savedTo": "{path} konumuna kaydedildi",
  "recording.idle": "Kayda hazır",
  "recording.startFailed": "Kayıt başlatılamadı: {error}",
  "recording.micError": "Mikrofona erişilemiyor",
  "recording.emptyRecording": "Hiçbir kare kaydedilmedi",
  "recording.saveFailed": "Ekran kaydı kaydedilemedi",
  "app.currentTheme": "Geçerli tema: {theme}",
  "app.login": "Bağlan",
  "app.logout": "Bağlantıyı kes",
  "app.selectFile": "Başlamak için bir dosya seçin",
  "app.workspace": "Çalışma alanı",
  "appError.description":
    "Sayfadaki hata yakalandı, böylece ekran boş kalmadı. Önce yeniden deneyin. Sorun sürerse uygulamayı yenileyin.",
  "appError.details": "Bileşen yığınını görüntüle",
  "appError.hint":
    "Sorunun incelenebilmesi için tanılama ayrıntıları kaydedildi.",
  "appError.reload": "Uygulamayı yeniden yükle",
  "appError.restart": "Uygulamayı yeniden başlat",
  "appError.restartHint":
    "Yeniden başlatma tüm uygulama pencerelerini kapatır. Kaydedilmemiş değişiklikler kaybolabilir.",
  "appError.retry": "Yeniden dene",
  "appError.sectionDescription":
    "Hata bu bölümle sınırlı. Uygulamanın geri kalanı çalışmaya devam edebilir. Önce bu bölümü yeniden deneyin. Sorun sürerse uygulamayı yenileyin.",
  "appError.sectionHint":
    "Sorunun incelenebilmesi için tanılama ayrıntıları kaydedildi.",
  "appError.sectionRetry": "Bu bölümü yeniden dene",
  "appError.sectionTitle": "Bu bölümde bir sorun oluştu",
  "appError.title": "Uygulamada bir sorun oluştu",
  "appError.unknown": "Bilinmeyen hata",
  "appHeader.copyClaudeJsonlPath": "JSONL yolunu kopyala",
  "appHeader.copyLogPath": "Günlük yolunu kopyala",
  "appHeader.copyPath": "Yolu kopyala",
  "appHeader.copySessionId": "Oturum kimliğini kopyala",
  "appHeader.copyTaskPath": "Görev yolunu kopyala",
  "appHeader.editorName.explorer": "Dosya Gezgini",
  "appHeader.goToProviderConfig": "Yapılandırmaya git",
  "appHeader.goToProviderConfigPrefix": "Şuna git:",
  "appHeader.goToProviderConfigSuffix": "yapılandırması",
  "appHeader.openInEditor": "{editor} ile aç",
  "appHeader.openInFileExplorer": "Dosya Gezgini’nde aç",
  "appHeader.openInFileManager": "Dosya yöneticisinde aç",
  "appHeader.openInFileManagerFailed": "Sistemin dosya yöneticisinde açılamadı",
  "appHeader.openInFinder": "Finder’da aç",
  "appHeader.openProviderConfigInEditorFailed":
    "Sağlayıcının yapılandırma dosyası {editor} ile açılamadı",
  "appHeader.openProviderConfigWithEditorMiddle": "ile",
  "appHeader.openProviderConfigWithEditorPrefix": "Şunu kullan:",
  "appHeader.openProviderConfigWithEditorSuffix": "yapılandırma dosyasını aç",
  "appHeader.reloadSession": "Oturumu yeniden yükle",
  "appHeader.reloadSessionFailed": "Oturum yeniden yüklenemedi",
  "appHeader.reloadSessionSuccess": "Oturum yeniden yüklendi",
  "appHeader.selectOpenApp": "Uygulama seç",
  "appHeader.workspaceSessionActionLoading":
    "Oturum değişiklikleri uygulanıyor...",
  "archives.allProjects": "Tüm projeler",
  "archives.cannotDelete": "Şu anda silinemez",
  "archives.checking": "Kontrol ediliyor...",
  "archives.checkingDescription":
    "Bu kontrol sırasında hiçbir şey silinmez. Kalan kontrolleri durdurmak için istediğiniz zaman iptal edebilirsiniz.",
  "archives.checkingProgress":
    "Oturumlar kontrol ediliyor: {completed}/{total}...",
  "archives.clearSearch": "Aramayı temizle",
  "archives.count": "{count} oturum",
  "archives.delete": "Kalıcı olarak sil",
  "archives.deleteAll": "Tümünü kalıcı olarak sil",
  "archives.deleteCount": "{count} oturumu kalıcı olarak sil",
  "archives.deleteDescription":
    "Oturum kayıtları bu cihazdan veya bulundukları uzak cihazdan kalıcı olarak silinecek. Kayıtları uygulamada geri yükleyemezsiniz. Aşağıda hangi kayıtların silineceğini gözden geçirin.",
  "archives.deleteFiltered": "Filtrelenen sonuçları kalıcı olarak sil",
  "archives.deleteItem":
    "“{title}”: sohbet, sohbete ait {children} alt oturum, girdi geçmişi ve dizinler, özel ek veya yürütme kaydı içeren {files} dosya",
  "archives.deleteTask": "“{title}” oturumunu kalıcı olarak sil",
  "archives.deleteTitle":
    "Arşivlenmiş {count} oturum kalıcı olarak silinsin mi?",
  "archives.deletedResult":
    "“{title}” kalıcı olarak silindi. Hâlâ başvurulan {count} ek korundu.",
  "archives.empty": "Arşivlenmiş oturum yok",
  "archives.groupActions": "{name} için arşiv işlemleri",
  "archives.incomplete":
    "Silme işleminin tamamlandığı doğrulanamadı. Tekrar deneyin. Silinen içerik geri yüklenemez.",
  "archives.keepAttachment":
    "Ek: {name}. Bu eke başvuranlar: {referrers}. Dosya korunacak.",
  "archives.keepExternal":
    "Çalışma alanı dosyaları, Git ve çalışma ağaçları, dizin düzeyindeki bellek ve denetim noktaları, dışa aktarılan kopyalar, yedekler ve uygulama günlükleri bu silme işleminin kapsamı dışındadır.",
  "archives.keepShares":
    "Yayımlanan paylaşım bağlantıları ve paylaşılan kopyalar değişmez ve erişilebilir kalır.",
  "archives.loadFailed": "Arşivlenmiş oturumlar yüklenemedi",
  "archives.loading": "Arşivlenmiş oturumlar yükleniyor...",
  "archives.localDevice": "Bu cihaz",
  "archives.nav": "Arşiv yönetimi",
  "archives.noResults": "Eşleşen arşivlenmiş oturum yok",
  "archives.none": "Yok",
  "archives.previousReference": "daha önce onaylanan sohbetler",
  "archives.projectLabel": "Proje",
  "archives.reason.changed":
    "Silinecek öğeler değişti. Yeniden gözden geçirip onaylayın.",
  "archives.reason.in-use":
    "Başka bir işlem bu oturumu kullanıyor. Oturumu orada kapatıp yeniden deneyin.",
  "archives.reason.not-archived":
    "Oturum artık arşivde değil. Hiçbir şey silinmedi.",
  "archives.reason.not-found":
    "Özgün oturum verileri bulunamadı. Hiçbir şey silinmedi.",
  "archives.reason.running":
    "Devam eden bir görev veya sırada bekleyen girdi var. Önce görevi durdurun ve sıradaki girdileri işleyin.",
  "archives.reason.unavailable":
    "Güvenli inceleme veya silme yapılamıyor. Ana cihaza erişilemiyor, cihazın sürümü desteklenmiyor veya veriler okunamadı. Sorunu giderip yeniden deneyin.",
  "archives.removed": "Kaldırıldı",
  "archives.removedProject": "Kaldırılmış proje",
  "archives.result":
    "Başarılı: {succeeded}, başarısız: {failed}, atlanan: {skipped}",
  "archives.retry": "Yeniden dene",
  "archives.search": "Arşivlenmiş oturumlarda ara",
  "archives.showMore": "Daha fazla göster",
  "archives.sort.created": "Oluşturulma zamanı",
  "archives.sort.updated": "Güncellenme zamanı",
  "archives.sortLabel": "Sıralama ölçütü",
  "archives.title": "Arşivlenmiş oturumlar",
  "archives.unarchive": "Arşivden çıkar",
  "archives.unarchiveAll": "Tümünü arşivden çıkar",
  "archives.unclassified": "Sınıflandırılmamış",
  "archives.willDelete": "Silinecek",
  "archives.willKeep": "Korunacak",
  "archives.working": "İşleniyor...",
  "artifact.html.frameTitle": "HTML yapıtı önizlemesi (sandbox içinde)",
  "artifact.html.showPreview": "Önizleme",
  "artifact.html.showSource": "Kaynak",
  "audit.class.bot_approval": "Bot onayı",
  "audit.class.bot_turn": "Bot turu",
  "audit.class.credential": "Kimlik bilgisi",
  "audit.class.destructive_tool": "Yıkıcı araç",
  "audit.class.login": "Oturum açma",
  "audit.class.member_change": "Üyelik değişikliği",
  "audit.class.permission_grant": "İzin verilmesi",
  "audit.class.sandbox_denial": "Sandbox reddi",
  "audit.class.share": "Paylaşım",
  "audit.empty":
    "Henüz denetim olayı yok. Oturum açmalar, izin verilmesi, yıkıcı araç çalıştırmaları, paylaşımlar ve üyelik değişiklikleri burada görünecek.",
  "audit.emptyForFilter": "Bu sınıfta henüz olay yok.",
  "audit.filter.all": "Tüm sınıflar",
  "audit.filter.class": "Olay sınıfı",
  "audit.outcome.allowed": "İzin verildi",
  "audit.outcome.cancelled": "İptal edildi",
  "audit.outcome.denied": "Reddedildi",
  "audit.outcome.failed": "Başarısız",
  "audit.outcome.succeeded": "Başarılı",
  "audit.readFailed":
    "Denetim günlüğü okunamadı. Dosya kilitli veya bozuk olabilir — bir denetim izindeki boşluklar asla sessizce atlanmaz, bu yüzden denetim dosyasını kontrol edin.",
  "audit.refresh": "Yenile",
  "audit.title": "Denetim",
  "audit.unsupported":
    "Denetim kayıtları bu bağlantıda kullanılamıyor. Denetim günlüğü yalnızca bu makinede veya kendi barındırdığınız bir örnekte tutulur.",
  "automations.breadcrumbLabel": "Otomasyon yolu",
  "automations.chatCreated.defaultTitle": "Zamanlanmış görev",
  "automations.chatCreated.open": "Zamanlanmış görevlere git",
  "automations.chatCreated.scheduleFallback": "Oluşturuldu",
  "automations.create": "Oluştur",
  "automations.createManually": "Zamanlanmış görev oluştur",
  "automations.createViaChat": "Sohbette oluştur",
  "automations.createViaChat.prompt":
    "Hafta içi her sabah saat 09.00'da bu projedeki kod değişikliklerini ve takip edilmesi gereken işleri özetle.",
  "automations.createdLabel": "Görev oluşturuldu",
  "automations.customRepeat.byDate": "Tarihe göre",
  "automations.customRepeat.byWeekday": "Haftanın gününe göre",
  "automations.customRepeat.compactFrequency": "Her {interval} {unit}",
  "automations.customRepeat.days": "gün",
  "automations.customRepeat.ends": "Bitiş",
  "automations.customRepeat.endsOption": "Belirli bir tarihte",
  "automations.customRepeat.every": "Her {interval}",
  "automations.customRepeat.frequency": "Yineleme sıklığı",
  "automations.customRepeat.hours": "saat",
  "automations.customRepeat.minutes": "dk",
  "automations.customRepeat.monthLabel": "{month}/{year}",
  "automations.customRepeat.neverEnds": "Hiçbir zaman bitmez",
  "automations.customRepeat.nextMonth": "Sonraki ay",
  "automations.customRepeat.previousMonth": "Önceki ay",
  "automations.customRepeat.rule": "Yineleme kuralı",
  "automations.customRepeat.title": "Özel yineleme",
  "automations.customRepeat.unit.day": "gün",
  "automations.customRepeat.unit.hour": "saat",
  "automations.customRepeat.unit.minute": "dakika",
  "automations.customRepeat.unit.month": "ay",
  "automations.customRepeat.unit.week": "hafta",
  "automations.customRepeat.unit.year": "yıl",
  "automations.delete": "Sil",
  "automations.delete.description":
    "“{title}” silinsin mi? Bu işlem geri alınamaz.",
  "automations.delete.title": "Zamanlanmış görevi sil",
  "automations.description":
    "Yinelenen görevleri zamanlayın veya sistem boştayken arka planda çalışacak işleri sıraya alın.",
  "automations.description.populated":
    "Görevleri zamanlamaya göre veya ihtiyaç duyduğunuzda çalıştırın.",
  "automations.edit": "Düzenle",
  "automations.edit.createButton": "Zamanlanmış görev oluştur",
  "automations.edit.createSubtitle":
    "Görevin ne zaman çalışacağını, ne yapacağını ve nasıl çalışacağını belirleyin.",
  "automations.edit.editSubtitle":
    "Görevin ne zaman çalışacağını, ne yapacağını ve nasıl çalışacağını düzenleyin.",
  "automations.edit.newTask": "Yeni görev",
  "automations.edit.promptPlaceholder":
    "Örn. Son 24 saatteki commit’leri incele, olası hataları ve düzeltme önerilerini özetle",
  "automations.edit.tab.history": "Geçmiş",
  "automations.edit.tab.settings": "Ayarlar",
  "automations.edit.titlePlaceholder": "Adsız otomasyon",
  "automations.empty.createManually": "Elle oluştur",
  "automations.empty.description":
    "Bir istemi düzenli aralıklarla çalıştırmak için görev oluşturun.",
  "automations.empty.title": "Henüz zamanlanmış görev yok.",
  "automations.error.create": "Görev oluşturulamadı. Tekrar deneyin.",
  "automations.error.createLimit":
    "Duraklatılmış, tamamlanmış ve başarısız görevler dahil en fazla {limit} zamanlanmış görev tutabilirsiniz. Yeni bir görev oluşturmadan önce birini silin.",
  "automations.error.delete": "Görev silinemedi. Tekrar deneyin.",
  "automations.error.restart": "Görev yeniden başlatılamadı. Tekrar deneyin.",
  "automations.error.targetNotFound":
    "Bu zamanlanmış görev bulunamadı. Silinmiş olabilir.",
  "automations.error.toggle": "Görev durumu güncellenemedi. Tekrar deneyin.",
  "automations.error.update": "Değişiklikler kaydedilemedi. Tekrar deneyin.",
  "automations.form.cancel": "İptal",
  "automations.form.createTitle": "Yeni zamanlanmış görev",
  "automations.form.dayOfMonth": "{day}. gün",
  "automations.form.editTitle": "Zamanlanmış görevi düzenle",
  "automations.form.maxRuns.label": "En fazla çalıştırma sayısı",
  "automations.form.maxRuns.placeholder": "Örn. 5",
  "automations.form.model.label": "Model",
  "automations.form.model.previewRetry":
    "Model bilgileri yüklenemedi. Yeniden dene",
  "automations.form.project.localRequired": "Önce yerel bir proje açın",
  "automations.form.prompt.label": "Talimatlar",
  "automations.form.prompt.placeholder":
    "Bu görev her çalıştığında ne yapmalı?",
  "automations.form.recurring.hint":
    "Görevin belirli sayıda çalıştıktan sonra durması için bu seçeneği kapatın.",
  "automations.form.recurring.label": "Süresiz yinele",
  "automations.form.save": "Kaydet",
  "automations.form.saving": "Kaydediliyor...",
  "automations.form.schedule.at": "saat",
  "automations.form.schedule.label": "Zamanlama",
  "automations.form.schedule.minutePrefix": "",
  "automations.form.schedule.minuteSuffix": ". dakikada",
  "automations.form.schedule.monthDayValue": "{day}/{month}",
  "automations.form.schedule.preview": "Çalışma zamanı: {summary}",
  "automations.form.schedule.weekdaysLabel": "Haftanın günlerini seçin",
  "automations.form.schedule.yearDateLabel": "Ay ve gün seçin",
  "automations.form.status.label": "Durum",
  "automations.form.title.label": "Görev başlığı",
  "automations.form.title.placeholder": "Örn. Günlük ekip toplantısı özeti",
  "automations.form.workspaceUnavailable":
    "Zamanlanmış görev oluşturmadan önce kullanılabilir bir proje açın.",
  "automations.form.workspaceUnavailableLabel": "Kullanılabilir proje yok",
  "automations.frequency.custom": "Özel",
  "automations.frequency.daily": "Her gün",
  "automations.frequency.hourly": "Her saat",
  "automations.frequency.monthly": "Her ay",
  "automations.frequency.weekdays": "Hafta içi her gün",
  "automations.frequency.weekly": "Her hafta",
  "automations.lifecycle.active": "Etkin",
  "automations.lifecycle.completed": "Tamamlandı",
  "automations.lifecycle.failed": "Başarısız",
  "automations.lifecycle.paused": "Duraklatıldı",
  "automations.list.title": "Zamanlanmış görevler",
  "automations.moreActions": "Diğer işlemler",
  "automations.moreIdeas": "Zamanlanmış görev şablonu",
  "automations.nextRun": "Sonraki çalıştırma: {when}",
  "automations.noWorkspace":
    "Zamanlanmış görevlerini yönetmek için bir çalışma alanı açın.",
  "automations.pageTab.ariaLabel": "Otomasyonlar sayfası",
  "automations.pageTab.automation": "Otomasyonlar",
  "automations.pageTab.workflow": "İş akışları",
  "automations.pause": "Duraklat",
  "automations.refresh": "Yenile",
  "automations.refreshing": "Yenileniyor...",
  "automations.restart": "Yeniden başlat",
  "automations.resume": "Devam et",
  "automations.retryQueued": "{attempt}. yeniden deneme sırada",
  "automations.runCount": "{count} kez çalıştı",
  "automations.runCountLimited": "{count}/{max} kez çalıştı",
  "automations.runNow": "Şimdi çalıştır",
  "automations.runNowAlreadyRunning": "Görev zaten çalışıyor",
  "automations.runNowFailed": "Çalıştırma tetiklenemedi",
  "automations.runNowHostMismatch":
    "Bu görev başka bir cihaza ait ve burada çalıştırılamaz",
  "automations.runNowQueued": "Tetiklendi — birazdan başlayacak",
  "automations.runs.awakeHint":
    "Zamanlanmış görevler yalnızca bilgisayarınız uyanıkken çalışır.",
  "automations.runs.col.duration": "Süre",
  "automations.runs.col.status": "Durum",
  "automations.runs.col.trigger": "Kaynak",
  "automations.runs.col.triggered": "Tetiklenme zamanı",
  "automations.runs.delete": "Çalıştırma kaydını sil",
  "automations.runs.empty": "Henüz çalıştırma kaydı yok.",
  "automations.runs.errorUnavailable": "Hata ayrıntıları mevcut değil",
  "automations.runs.nextPage": "Sonraki",
  "automations.runs.openSession": "Oturuma git",
  "automations.runs.openSessionFailed":
    "Hedef proje bağlı olmadığı için bu oturum açılamıyor.",
  "automations.runs.prevPage": "Önceki",
  "automations.runs.status.failed": "Başarısız",
  "automations.runs.status.running": "Devam ediyor",
  "automations.runs.status.skipped": "Atlandı",
  "automations.runs.status.stopped": "Durduruldu",
  "automations.runs.status.succeeded": "Başarılı",
  "automations.runs.title": "Çalıştırma geçmişi",
  "automations.schedule.custom": "Her {interval} {unit}, saat {time}",
  "automations.schedule.customDaily": "{interval} günde bir, saat {time}",
  "automations.schedule.customHourly":
    "{interval} saatte bir, saatin {time}. dakikasında",
  "automations.schedule.customMinutes": "{interval} dakikada bir",
  "automations.schedule.customMonthlyDates":
    "{interval} ayda bir, ayın {days}. günlerinde saat {time}",
  "automations.schedule.customMonthlyWeekday":
    "{interval} ayda bir, ayın ilk {day} günü saat {time}",
  "automations.schedule.customWeekly":
    "{interval} haftada bir, {days} günleri saat {time}",
  "automations.schedule.customYearly":
    "{interval} yılda bir, {day}/{month} tarihinde saat {time}",
  "automations.schedule.daily": "Her gün saat {time}",
  "automations.schedule.hourly": "Her saatin {minute}. dakikasında",
  "automations.schedule.monthly": "Her ayın {day}. günü saat {time}",
  "automations.schedule.once": "Tek seferlik",
  "automations.schedule.weekdays": "Hafta içi her gün saat {time}",
  "automations.schedule.weekly": "Her hafta {days} günleri saat {time}",
  "automations.statusFilter.all": "Tümü",
  "automations.statusFilter.completed": "Tamamlandı",
  "automations.statusFilter.empty": "Bu filtreyle eşleşen görev yok",
  "automations.statusFilter.failed": "Başarısız",
  "automations.statusFilter.inProgress": "Devam ediyor",
  "automations.templates.unavailable": "Kullanılabilir şablon yok",
  "automations.time.ago": "{amount} önce",
  "automations.time.days": "{value} gün",
  "automations.time.hours": "{value} sa",
  "automations.time.in": "{amount} sonra",
  "automations.time.justNow": "az önce",
  "automations.time.minutes": "{value} dk",
  "automations.time.soon": "yakında",
  "automations.trigger.manual": "Elle",
  "automations.trigger.schedule": "Zamanlanmış",
  "automations.unsaved.description":
    "Bu zamanlanmış görevde yaptığınız değişiklikler kaybolacak",
  "automations.unsaved.discard": "Taslağı sil",
  "automations.unsaved.save": "Kaydet",
  "automations.unsaved.title": "Zamanlanmış görev taslağı silinsin mi?",
  "automations.viewHistory": "Geçmişi görüntüle",
  "automations.weekday.0": "Paz",
  "automations.weekday.1": "Pzt",
  "automations.weekday.2": "Sal",
  "automations.weekday.3": "Çar",
  "automations.weekday.4": "Per",
  "automations.weekday.5": "Cum",
  "automations.weekday.6": "Cmt",
  "automations.weekday.separator": ", ",
  "automations.workspace.label": "Proje",
  "bashOutput.empty": "Henüz çıktı yok",
  "bashOutput.error.query_failed": "Görevin çalışma zamanına bağlanılamadı",
  "bashOutput.error.read_failed": "Çıktı dosyası okunamadı",
  "bashOutput.error.unavailable": "Göreve veya oturuma erişilemiyor",
  "bashOutput.error.unsupported":
    "Bu çalışma zamanı arka plan çıktısını desteklemiyor",
  "bashOutput.fullFile": "Çıktının tamamını içeren dosya",
  "bashOutput.open": "{title} çıktısını görüntüle",
  "bashOutput.retry": "Yeniden dene",
  "bashOutput.status.running": "Çalışıyor",
  "bots.add": "Ekle",
  "bots.addBinding": "Eşleştirme ekle",
  "bots.addBot": "Yeni bot",
  "bots.allowedCommands": "İzin verilen komutlar",
  "bots.allowedWorkspaces": "Proje erişimi",
  "bots.allowedWorkspaces.all": "Tümü",
  "bots.allowedWorkspaces.allDescription":
    "Bu bot, yapılandırılmış projelerin tümünü kullanabilir.",
  "bots.allowedWorkspaces.mode.all": "Tüm projeler",
  "bots.allowedWorkspaces.mode.selected": "Seçili projeler",
  "bots.allowedWorkspaces.selectedDescription":
    "Bu bot, seçili {count} projeyi kullanabilir.",
  "bots.authorizationQr": "Yetkilendirme QR kodu",
  "bots.bind": "Eşleştir",
  "bots.bindCode": "Eşleştirme kodu",
  "bots.bindCodeCreated": "Eşleştirme kodu oluşturuldu",
  "bots.bindCodeExpired":
    "Eşleştirme kodunun süresi doldu. Yeni bir kod oluşturun.",
  "bots.bindCodeExpires": "Eşleştirme kodunun süresi {time} sonra dolacak",
  "bots.bindCodeFailed": "Eşleştirme kodu oluşturulamadı: {error}",
  "bots.bindCommand": "Eşleştirme komutu",
  "bots.bindCommandCopied":
    "Eşleştirme komutu kopyalandı. Botla özel sohbeti açın, ardından komutu yapıştırıp gönderin.",
  "bots.bindCommandCopyFailed": "Eşleştirme komutu kopyalanamadı: {error}",
  "bots.bindCommandGuide":
    "Aşağıdaki eşleştirme komutunu kopyalayın, ardından bota özel sohbette gönderin.",
  "bots.bindCommandStep.copy": "Eşleştirme komutunu kopyalayın",
  "bots.bindCommandStep.openChat": "Botla özel sohbeti açın",
  "bots.bindCommandStep.send":
    "Geçerli çalışma alanını eşleştirmek için komutu yapıştırıp gönderin",
  "bots.bindHint": "{command} komutunu botla özel sohbette gönderin.",
  "bots.bindSuccess": "Eşleştirme başarılı",
  "bots.binding": "Eşleştirme",
  "bots.botMeta":
    "{users} eşleştirilmiş kullanıcı · çalışma alanı: {workspace}",
  "bots.botSummary":
    "{users} kullanıcı · {workspaces} çalışma alanı · {workspace}",
  "bots.botToken": "Botu bağla",
  "bots.botTokenDescription.feishu":
    "Uygulamanın kimlik bilgilerini almak için QR kodunu tarayın.",
  "bots.botTokenDescription.lark":
    "Uygulamanın kimlik bilgilerini almak için QR kodunu tarayın.",
  "bots.botTokenDescription.telegram": "BotFather token’ını kaydedin.",
  "bots.botTokenDescription.webhook":
    "Bu webhook botuna bağlanmak için kullanılır.",
  "bots.botTokenDescription.weixin":
    "QR kodu tarandıktan sonra kimlik bilgileri kaydedilir.",
  "bots.boundGroups.botOff":
    "Bot kapalı. Grupları etkinleştirmek veya devre dışı bırakmak için botu açın.",
  "bots.boundGroups.count": "{count} konu",
  "bots.boundGroups.countOne": "{count} konu",
  "bots.boundGroups.empty":
    "Bağlı grup yok. Bir grubu buraya eklemek için grupta botu etiketleyerek /enable komutunu gönderin.",
  "bots.boundGroups.loadFailed":
    "Gruplar yüklenemedi. Yeniden denemek için yenileyin.",
  "bots.boundGroups.loading": "Gruplar yükleniyor...",
  "bots.boundGroups.refresh": "Yenile",
  "bots.boundGroups.saveFailed":
    "Grup ayarındaki değişiklik doğrulanamadı. Yenileyip yeniden deneyin.",
  "bots.boundGroups.title": "Bağlı gruplar",
  "bots.boundGroups.toggle": "Grubu etkinleştir: {name}",
  "bots.callbackSecret": "Geri çağrı gizli anahtarı",
  "bots.callbackSecretPlaceholder": "Geri çağrı gizli anahtarı",
  "bots.channel.dingding": "DingTalk",
  "bots.channel.discord": "Discord",
  "bots.channel.feishu": "Feishu",
  "bots.channel.lark": "Lark",
  "bots.channel.telegram": "Telegram",
  "bots.channel.webhook": "Webhook",
  "bots.channel.wecom": "WeCom",
  "bots.channel.weixin": "Weixin",
  "bots.connected": "Bağlı",
  "bots.copyBindCommand": "Eşleştirme komutunu kopyala",
  "bots.credential": "Kimlik bilgisi",
  "bots.credentialPlaceholder": "Botu bağla",
  "bots.delete": "Botu sil",
  "bots.delete.description": "Bu botu kaldırın.",
  "bots.deleteConfirmDescription":
    "Botun yapılandırması, kimlik bilgileri ve eşleştirme durumu silinir. Bu işlem geri alınamaz.",
  "bots.deleteConfirmTitle": "“{name}” adlı bot silinsin mi?",
  "bots.deleteFailed": "Bot silinemedi: {error}",
  "bots.description":
    "Harici sohbetleri ve webhook'ları Quin botlarına bağlayın.",
  "bots.edit.basicSettings": "Temel ayarlar",
  "bots.edit.binding": "Eşleştirilmiş kullanıcılar",
  "bots.edit.emptyUsers":
    "Henüz eşleştirilmiş kullanıcı yok. Bir eşleştirme kodu oluşturun, ardından eşleştirme komutunu botla özel sohbette gönderin.",
  "bots.edit.userWorkspaces": "{count} çalışma alanına erişim izni var",
  "bots.editDescription":
    "Çalışma durumunu, varsayılan bağlamı, yanıtların ayrıntı düzeyini ve eşleştirilmiş kullanıcıları gözden geçirin.",
  "bots.empty": "Henüz yapılandırılmış bot yok.",
  "bots.enabled": "Etkin",
  "bots.enabled.description":
    "Bu botu açıp kapatabilir ve çalışma zamanı durumunu temizleyebilirsiniz.",
  "bots.enabledToggle": "{name} botunu etkinleştir",
  "bots.feishuAppId": "Feishu App ID",
  "bots.feishuAppIdPlaceholder": "Feishu App ID",
  "bots.feishuAppSecret": "Feishu App Secret",
  "bots.feishuAppSecretPlaceholder": "Feishu App Secret",
  "bots.feishuRegistration.access_denied": "Kayıt isteği reddedildi.",
  "bots.feishuRegistration.error": "Kayıt başarısız oldu.",
  "bots.feishuRegistration.expired":
    "QR kodunun süresi doldu. Yeniden başlatın.",
  "bots.feishuRegistrationButton": "Tara",
  "bots.feishuRegistrationDescription":
    "Uygulama oluşturup kimlik bilgilerini kaydetmek için kodu tarayın.",
  "bots.feishuRegistrationExpired":
    "QR kodunun süresi doldu. Yeniden başlatın.",
  "bots.feishuRegistrationFailed": "Feishu kaydı başlatılamadı: {error}",
  "bots.feishuRegistrationQrAlt": "Feishu uygulama kaydı için QR kodu",
  "bots.feishuRegistrationScanHint":
    "Kodu Feishu veya Lark ile tarayın ve uygulamanın oluşturulmasını onaylayın.",
  "bots.feishuRegistrationScanHint.feishu":
    "Kodu Feishu ile tarayın ve uygulamanın oluşturulmasını onaylayın.",
  "bots.feishuRegistrationScanHint.lark":
    "Kodu Lark ile tarayın ve uygulamanın oluşturulmasını onaylayın.",
  "bots.feishuRegistrationStarted": "Feishu kaydı başlatıldı",
  "bots.feishuRegistrationSuccess":
    "Feishu uygulamasının kimlik bilgileri forma girildi",
  "bots.feishuRegistrationTitle": "Uygulama oluşturmak için tara",
  "bots.generateBindCode": "Eşleştirme kodu oluştur",
  "bots.group.confirmNotReceived": "Kontrol edildi: alınmadı",
  "bots.group.confirmReceived": "Kontrol edildi: alındı",
  "bots.group.deliveryFailed": "Feishu'ya iletilemedi",
  "bots.group.deliveryUnknown": "Feishu'ya teslim doğrulanmadı",
  "bots.group.paused": "Grup eşitlemesi duraklatıldı",
  "bots.group.provider.feishu": "Feishu",
  "bots.group.resend": "Sonucu yeniden gönder",
  "bots.group.sharedWorkspace": "Üyeler çalışma alanındaki dosyaları paylaşır.",
  "bots.group.syncing": "Yanıtlar Feishu/Lark grubuyla eşitlenir",
  "bots.listTitle": "Botlar",
  "bots.loadFailed": "Botlar yüklenemedi: {error}",
  "bots.name": "Bot adı",
  "bots.namePlaceholder": "Bot adı",
  "bots.newBot.chooseChannel": "Kanal seç",
  "bots.newBot.comingSoon": "Yakında",
  "bots.newBot.description":
    "Bu botun mesaj alacağı kanalı seçin. Ardından kimlik bilgilerini, eşleştirmeyi, izin verilen çalışma alanlarını ve varsayılan ayarları yapılandırın.",
  "bots.newBot.fallbackName": "Yeni bot",
  "bots.newBot.providerDescription.dingding":
    "DingTalk bot entegrasyonu planlanıyor.",
  "bots.newBot.providerDescription.discord":
    "Discord bot entegrasyonu planlanıyor.",
  "bots.newBot.providerDescription.feishu":
    "Kodu tarayarak bir uygulama oluşturun, ardından mesaj göndererek eşleştirin.",
  "bots.newBot.providerDescription.lark":
    "Kodu tarayarak bir uygulama oluşturun, ardından mesaj göndererek eşleştirin.",
  "bots.newBot.providerDescription.telegram":
    "Bir bot oluşturun, ardından mesaj göndererek eşleştirin.",
  "bots.newBot.providerDescription.webhook":
    "Kendi sisteminizden geri çağrılar alın ve isterseniz yanıtları sisteminize iletin.",
  "bots.newBot.providerDescription.wecom":
    "WeCom bot entegrasyonu planlanıyor.",
  "bots.newBot.providerDescription.weixin":
    "Giriş yapmak için kodu tarayın. İlk mesaj sohbeti etkinleştirir.",
  "bots.newBot.selectProviderHint":
    "Bot oluşturmak için sağdan bir kanal seçin.",
  "bots.newBot.title": "Yeni bot",
  "bots.notConnected": "Bağlı değil",
  "bots.openBotFather": "BotFather’ı aç",
  "bots.privateDelivery.retry": "Yanıtı yeniden gönder",
  "bots.privateDelivery.retryFailed":
    "Gönderilemedi. Yeniden denemeden önce hata ayrıntılarını kontrol edin.",
  "bots.privateDelivery.retryHint":
    "Yanıtın tamamını metin olarak yeniden gönderir. Daha önce alınan içerik yinelenebilir.",
  "bots.provider": "Kanal",
  "bots.providerSettings": "Kanal ayarları",
  "bots.providerSettings.discord": "Discord desteği henüz sunulmuyor.",
  "bots.providerSettings.feishu":
    "Uygulamanın kimlik bilgilerini almak için kodu tarayın.",
  "bots.providerSettings.lark":
    "Uygulamanın kimlik bilgilerini almak için kodu tarayın.",
  "bots.providerSettings.telegram": "BotFather token'ını kaydedin.",
  "bots.providerSettings.webhook":
    "Webhook, gelen istekler için bir geri çağrı gizli anahtarı kullanır. Giden yanıtlar için isteğe bağlı bir URL kullanır.",
  "bots.providerSettings.wecom": "WeCom desteği henüz sunulmuyor.",
  "bots.providerSettings.weixin":
    "Kod tarandıktan sonra kimlik bilgileri kaydedilir. Weixin'deki ilk mesaj sohbeti etkinleştirir.",
  "bots.refresh": "Botları yenile",
  "bots.removeSecret": "Gizli anahtarı kaldır",
  "bots.removeSecretFailed": "Gizli anahtar kaldırılamadı: {error}",
  "bots.replyGranularity": "Bot yanıtlarının ayrıntı düzeyi",
  "bots.replyGranularity.assistantChanges": "Standart yanıt",
  "bots.replyGranularity.assistantChanges.description":
    "Asistanın metnini ve dosya değişikliklerini gönderir. Araç çağrılarının ilerleme durumunu göstermez.",
  "bots.replyGranularity.assistantToolcallsChanges": "Tam yanıt",
  "bots.replyGranularity.assistantToolcallsChanges.description":
    "Asistanın metnini, araç çağrılarının ilerleme durumunu ve dosya değişikliklerini gönderir.",
  "bots.replyGranularity.description": "Mesajların ayrıntı düzeyi.",
  "bots.replyGranularity.streamingCard": "Akış kartı",
  "bots.replyGranularity.streamingCard.description":
    "Feishu ve Lark yalnızca Card JSON 2.0 biçimindeki akış kartlarını destekler. Araç çağrıları yalnızca daraltılmış özetler halinde gösterilir.",
  "bots.replyGranularity.summaryChanges": "Özet yanıt",
  "bots.replyGranularity.summaryChanges.description":
    "Bildirimlerin daha az rahatsız etmesi için yalnızca nihai sonucu ve değişikliklerin özetini gönderir.",
  "bots.resetState": "Durumu sıfırla",
  "bots.runtime.botDisabled": "Bot devre dışı.",
  "bots.runtime.boundConnectionInterrupted": "Bağlantı kesildi",
  "bots.runtime.boundConnectionInterruptedDescription":
    "Bot eşleştirilmiş durumda ancak kalıcı bağlantısı kesildi.",
  "bots.runtime.cannotConnectFeishu": "Feishu’ya bağlanılamıyor",
  "bots.runtime.cannotConnectLark": "Lark’a bağlanılamıyor",
  "bots.runtime.connectionBlocksBinding":
    "Bot mesaj alamadığı için eşleştirme şu anda yapılamıyor.",
  "bots.runtime.connectionFailed": "Bot bağlantısı kurulamadı",
  "bots.runtime.credentialsSavedConnectionFailedDescription":
    "Uygulamanın kimlik bilgileri kaydedildi ancak kalıcı bağlantı kurulamadı.",
  "bots.runtime.deliveryFailed": "Botun yanıtı iletilemedi",
  "bots.runtime.deliveryFailedDescription":
    "Mesaj iletilemedi. Sorunun giderilmesi için aşağıdaki ayrıntıları paylaşın. Bir sonraki mesaj başarıyla gönderildiğinde bu bildirim kapanır.",
  "bots.runtime.errorCode": "Hata kodu",
  "bots.runtime.errorDetail": "Ayrıntılar",
  "bots.runtime.feishuConnectionFailed": "Feishu bağlantısı kurulamadı",
  "bots.runtime.feishuConnectionInterrupted": "Feishu bağlantısı kesildi",
  "bots.runtime.feishuConnectionRecoverySuggestion":
    "Kalıcı bağlantı sayısı sınıra ulaşmış veya Feishu şu anda yoğun olabilir. Daha sonra yeniden deneyin. Sorun sürerse yeni bir bot eşleştirin.",
  "bots.runtime.feishuWebSocketConnecting":
    "Feishu WebSocket bağlantısı kuruluyor.",
  "bots.runtime.feishuWebSocketRunning": "Feishu WebSocket çalışıyor.",
  "bots.runtime.feishuWebSocketStarting": "Feishu WebSocket başlatılıyor.",
  "bots.runtime.feishuWebSocketStopped": "Feishu WebSocket durdu.",
  "bots.runtime.larkConnectionFailed": "Lark bağlantısı kurulamadı",
  "bots.runtime.larkConnectionInterrupted": "Lark bağlantısı kesildi",
  "bots.runtime.larkConnectionRecoverySuggestion":
    "Kalıcı bağlantı sayısı sınıra ulaşmış veya Lark şu anda yoğun olabilir. Daha sonra yeniden deneyin. Sorun sürerse yeni bir bot eşleştirin.",
  "bots.runtime.telegramLongPollingHandledElsewhere":
    "Telegram için uzun yoklamayı başka bir Quin penceresi yürütüyor.",
  "bots.runtime.telegramLongPollingRunning":
    "Telegram için uzun yoklama çalışıyor.",
  "bots.runtime.telegramLongPollingStarting":
    "Telegram için uzun yoklama başlatılıyor.",
  "bots.runtime.telegramLongPollingStopped":
    "Telegram için uzun yoklama durdu.",
  "bots.runtime.telegramPollingFailedRetrying":
    "Telegram yoklaması başarısız oldu. Yeniden deneniyor.",
  "bots.runtime.telegramTokenMissing": "Telegram botunun kimlik bilgisi eksik.",
  "bots.runtime.unknownError": "Bilinmeyen bağlantı hatası",
  "bots.runtime.weixinLongPollingRunning":
    "Weixin için uzun yoklama çalışıyor.",
  "bots.runtime.weixinLongPollingStarting":
    "Weixin için uzun yoklama başlatılıyor.",
  "bots.runtime.weixinLongPollingStopped": "Weixin için uzun yoklama durdu.",
  "bots.saveFailed": "Bot kaydedilemedi: {error}",
  "bots.saveSecret": "Kaydet",
  "bots.saveSecrets": "Gizli anahtarları kaydet",
  "bots.saveSuccess": "Bot kaydedildi",
  "bots.scanQrCode": "QR kodunu tara",
  "bots.setup.allowedAll": "Tüm çalışma alanlarına izin ver (*)",
  "bots.setup.allowedAllDescription":
    "Bu bot, yapılandırılmış tüm çalışma alanlarını kullanabilir.",
  "bots.setup.allowedAllShort": "Tümü",
  "bots.setup.allowedSelected": "Yalnızca seçili çalışma alanlarına izin ver",
  "bots.setup.allowedSelectedShort": "Seçili olanlar",
  "bots.setup.allowedWorkspaces": "İzin verilen çalışma alanları",
  "bots.setup.bindAdvanceIn": "{seconds} saniye sonra sonraki adıma geçilecek.",
  "bots.setup.bindBot": "Botu eşleştir",
  "bots.setup.bindCodeCreating": "Eşleştirme kodu oluşturuluyor...",
  "bots.setup.bindDescription":
    "Bir eşleştirme kodu oluşturun, ardından eşleştirme komutunu botla özel sohbette gönderin.",
  "bots.setup.bindExpiresIn": "Eşleştirme kodunun süresi {time} sonra dolacak",
  "bots.setup.bindRegenerating":
    "Eşleştirme kodunun süresi doldu. Yeni kod oluşturuluyor...",
  "bots.setup.bound":
    "{count} kullanıcı eşleştirildi. Bu botu yapılandırmak için devam edin.",
  "bots.setup.callbackUrlDescription.webhook":
    "Harici sisteminiz, gelen mesajlara ait geri çağrıları bu adrese göndermelidir. Giden asenkron yanıtlar için solda girdiğiniz webhook URL'si kullanılmaya devam eder.",
  "bots.setup.callbackUrlDescription.webhookBind":
    "Webhook eşleştirmesi aynı uç noktayı kullanır. Buraya text = /bind <code> içeren bir özel mesaj geri çağrı isteği gönderin.",
  "bots.setup.callbackUrlTitle": "Geri çağrı URL'si",
  "bots.setup.chooseBot": "Bot seç",
  "bots.setup.createAndTest": "Test et ve devam et",
  "bots.setup.createBot": "Bot oluştur",
  "bots.setup.discardConfirm": "Kurulumdan vazgeç",
  "bots.setup.discardDescription":
    "Kurulum henüz tamamlanmadı. Geçici bot silinecek.",
  "bots.setup.discardTitle": "Bu bottan vazgeçilsin mi?",
  "bots.setup.finish": "Bitir",
  "bots.setup.footer.bind":
    "Eşleştirme kodu başlangıçta tüm çalışma alanlarına erişim sağlar. Nihai erişim kapsamı sonraki adımda kaydedilir.",
  "bots.setup.footer.choose": "Devam etmek için desteklenen bir bot seçin.",
  "bots.setup.footer.create":
    "Eşleştirmeye geçmek için bağlantı testi başarılı olmalıdır.",
  "bots.setup.footer.set":
    "“Bitir” düğmesine tıkladığınızda bot etkinleştirilir ve eklenen botlar listesinde görünür.",
  "bots.setup.guide.bindTitle": "Eşleştirme kılavuzu",
  "bots.setup.guide.createNote":
    "Önce üçüncü taraf platformdaki hazırlıkları tamamlayın. Ardından buraya dönüp “Test et ve devam et” düğmesine tıklayın.",
  "bots.setup.guide.createTitle": "Hazırlık kılavuzu",
  "bots.setup.guide.feishu.bind.1":
    "Uygulamayı kuruluşunuzun ortamına yükleyin ve botla özel sohbeti açın.",
  "bots.setup.guide.feishu.bind.2":
    "Bu özel sohbette {command} komutunu gönderin.",
  "bots.setup.guide.feishu.bind.3":
    "Eşleştirme başarılı olduğunda varsayılan çalışma alanı ve CLI ayarlarını tamamlamak için buraya dönün.",
  "bots.setup.guide.feishu.create.1":
    "Feishu/Lark geliştirici konsolunda kendi uygulamanızı oluşturun ve bot özelliğini etkinleştirin.",
  "bots.setup.guide.feishu.create.2":
    "App ID ve App Secret değerlerini kopyalayın. Ardından `im.message.receive_v1` ve kart eylemlerine ait olayları kalıcı bağlantı üzerinden almayı etkinleştirin.",
  "bots.setup.guide.feishu.create.3":
    "Burada kuruluşunuzla eşleşen Feishu veya Lark alan adını seçin ve kimlik bilgilerini forma yapıştırın.",
  "bots.setup.guide.telegram.bind.1":
    "Telegram'a dönün ve oluşturduğunuz botla özel sohbeti açın.",
  "bots.setup.guide.telegram.bind.2":
    "Sohbeti henüz başlatmadıysanız önce Start düğmesine basın veya herhangi bir mesaj gönderin. Ardından {command} komutunu gönderin.",
  "bots.setup.guide.telegram.bind.3":
    "Telegram eşleştirmenin başarılı olduğunu bildirdiğinde buraya dönün.",
  "bots.setup.guide.telegram.create.1":
    "Telegram'da @BotFather sohbetini açın ve yeni bir bot oluşturun.",
  "bots.setup.guide.telegram.create.2":
    "BotFather'ın verdiği HTTP API token'ını kopyalayıp bu forma yapıştırın.",
  "bots.setup.guide.telegram.create.3":
    "Eşleştirme komutunu botla özel sohbette göndermeniz gerekeceği için sohbeti şimdiden açmanız faydalı olur.",
  "bots.setup.guide.webhook.bind.1":
    "Quin'un `/api/bots/webhook` uç noktasına POST ile bir özel mesaj geri çağrısı gönderin.",
  "bots.setup.guide.webhook.bind.2":
    'İstek gövdesine en azından bu botun botId değerini, sabit bir userId değerini ve `chatType: "private"` alanını ekleyin. text alanını {command} olarak ayarlayın.',
  "bots.setup.guide.webhook.bind.3":
    "Bot gizli anahtar kullanıyorsa `x-quin-bot-secret` başlığını da gönderin. Eşleştirme başarılı olduğunda buraya dönün.",
  "bots.setup.guide.webhook.create.1":
    "Webhook modu, üçüncü taraf üründe yerleşik bir bot gerektirmez. Entegrasyonunuzun mesajları POST ile Quin'a göndermesi yeterlidir.",
  "bots.setup.guide.webhook.create.2":
    "Önce paylaşılan bir gizli anahtar belirleyin. Asenkron yanıtların sisteminize iletilmesini istiyorsanız giden yanıtlar için bir webhook URL'si de ekleyin.",
  "bots.setup.guide.webhook.create.3":
    "Eşleştirmenin ve sonraki bağlamın aynı kişiyle ilişkilendirilmesi için her harici kullanıcıya ait userId değerini sabit tutun.",
  "bots.setup.guide.weixin.bind.1":
    "Weixin'de eşleştirmek istediğiniz özel sohbeti açın.",
  "bots.setup.guide.weixin.bind.2": "{command} komutunu gönderin.",
  "bots.setup.guide.weixin.bind.3":
    "Eşleştirme başarılı olduğunda varsayılan çalışma alanı ve CLI ayarlarını tamamlamak için buraya dönün.",
  "bots.setup.guide.weixin.create.1":
    "Weixin'de QR koduyla girişi başlatın, kodu Weixin ile tarayın ve telefonunuzda girişi onaylayın.",
  "bots.setup.guide.weixin.create.2":
    "Quin, iLink'in döndürdüğü bot_token değerini otomatik olarak kaydeder. Kodu taradıktan sonra sohbeti etkinleştirmek için Weixin'de bota herhangi bir mesaj gönderin.",
  "bots.setup.guide.weixin.create.3":
    "Quin'un yerleşik iLink istemcisi, uzun yoklama için `/ilink/bot/getupdates`, yanıtlar için `/ilink/bot/sendmessage` uç noktasını kullanır.",
  "bots.setup.next": "İleri",
  "bots.setup.refreshBindCode": "Kodu yenile",
  "bots.setup.setBot": "Botu yapılandır",
  "bots.setup.testFailed": "Bağlantı testi başarısız",
  "bots.setup.testSuccess": "Bağlantı testi başarılı",
  "bots.setupDescription.bindBot":
    "Bir eşleştirme kodu oluşturun ve hesabı botla özel sohbette eşleştirin.",
  "bots.setupDescription.chooseBot":
    "Bağlanacak üçüncü taraf sohbet botunu seçin.",
  "bots.setupDescription.createBot":
    "Bot veya webhook kimlik bilgilerini girin. Sonraki adımda önce bağlantı test edilir.",
  "bots.setupDescription.setBot":
    "Varsayılan bağlamı, izin verilen çalışma alanlarını ve üçüncü taraf platformdaki yanıtların ayrıntı düzeyini ayarlayın.",
  "bots.storageRecovery.action": "Yedekle ve geri yükle",
  "bots.storageRecovery.backupDescription":
    "Hasarlı dosyalar önce kendi dizinlerinde yedeklenir. Yedekleme başarısız olursa kurtarma durur. Kimlik bilgileri ve görev geçmişi korunur.",
  "bots.storageRecovery.configImpact":
    "Yapılandırma dosyası hasarlı. Kurtarmadan sonra mevcut botların yeniden eklenmesi gerekir.",
  "bots.storageRecovery.confirm": "Kurtarmayı onayla",
  "bots.storageRecovery.confirmTitle":
    "Bot verileri yedeklenip geri yüklensin mi?",
  "bots.storageRecovery.description":
    "{files} hasarlı. Bot eklemeye devam etmek için yedekleyip yeniden oluşturun.",
  "bots.storageRecovery.failed":
    "Kurtarma tamamlanmadı. Dizin izinlerini ve boş disk alanını kontrol edip tekrar deneyin. Veriler değiştiyse kurtarmayı yeniden gözden geçirin.",
  "bots.storageRecovery.stateImpact":
    "Durum dosyası hasarlı. Bot yapılandırması korunur, ancak mevcut görev ilişkileri, grup yetkilendirmeleri ve mesaj imleçleri sıfırlanır. Yeni oturumlar başlatın veya grupları yeniden yetkilendirin.",
  "bots.storageRecovery.success":
    "Yedekleme ve geri yükleme tamamlandı. Artık yeniden bot ekleyebilirsiniz. Yedekler dosyaların özgün dizininde.",
  "bots.storageRecovery.title": "Bot verileri kurtarma gerektiriyor",
  "bots.telegramBotFatherQrAlt": "Telegram BotFather QR kodu",
  "bots.telegramBotFatherScanHint":
    "QR kodunu tarayarak BotFather’ı açın, bir bot oluşturun ve token’ı yapıştırın.",
  "bots.telegramBotToken": "Botu bağla",
  "bots.test": "Test et",
  "bots.testFailed": "Bot testi başarısız oldu: {error}",
  "bots.title": "Botlar",
  "bots.topic.context": "Bu turun bağlamı ve özeti",
  "bots.topic.correction":
    "Düzeltmeleri yeni bir istek olarak gönderin. Özgün kayıtlar korunur.",
  "bots.topic.coverage":
    "{count} tartışma mesajı arşivlendi. Arşiv yalnızca okunan aralığı kapsıyor.",
  "bots.topic.details": "Konu ayrıntıları",
  "bots.topic.gap":
    "{count} tartışma mesajı arşivlendi. Geçmişin bir kısmı arşiv kapsamı dışında.",
  "bots.topic.historyOff":
    "Konu geçmişi kapalı. Yalnızca mevcut istek ve açıkça belirtilen referanslar gönderilir.",
  "bots.topic.historyOn":
    "Bot bir sonraki etiketlemede konudaki yeni mesajları okur.",
  "bots.topic.loading": "Bağlam yükleniyor...",
  "bots.topic.open": "Konuyu Feishu / Lark'ta aç",
  "bots.topic.unavailable": "Bağlama erişilemiyor. Daha sonra yeniden deneyin.",
  "bots.unbind": "Eşleştirmeyi kaldır",
  "bots.unbindFailed": "Botun eşleştirmesi kaldırılamadı: {error}",
  "bots.unbindSuccess": "Botun eşleştirmesi kaldırıldı",
  "bots.unbound": "Eşleştirilmemiş",
  "bots.userCount": "{count} kullanıcı",
  "bots.webhookAuthHeaderName": "Kimlik doğrulama başlığının adı",
  "bots.webhookOutboundUrl": "Giden webhook URL’si",
  "bots.webhookSecret": "Webhook gizli anahtarı",
  "bots.webhookSecretPlaceholder": "Webhook gizli anahtarı",
  "bots.webhookUrl": "Webhook URL'si",
  "bots.webhookUrlPlaceholder": "Giden yanıtlar için webhook URL'si",
  "bots.weixinActivationHint":
    "Weixin'de bota herhangi bir mesaj gönderin. İlk mesajınıza yanıt olarak bir karşılama mesajı ve komut kılavuzu alacaksınız.",
  "bots.weixinBotToken": "Weixin bot_token",
  "bots.weixinBotTokenPlaceholder":
    "QR koduyla girişten sonra kaydedilir. bot_token değerini elle de yapıştırabilirsiniz",
  "bots.weixinRegistration.error": "Oturum açılamadı.",
  "bots.weixinRegistration.expired":
    "QR kodunun süresi doldu. Baştan başlayın.",
  "bots.weixinRegistration.pending": "Kodun taranması bekleniyor",
  "bots.weixinRegistration.scanned": "Kod tarandı, onay bekleniyor",
  "bots.weixinRegistration.success": "Oturum açıldı",
  "bots.weixinRegistrationButton": "Tara",
  "bots.weixinRegistrationDescription":
    "Giriş yapmak için kodu tarayın, ardından sohbeti etkinleştirmek için Weixin'de herhangi bir mesaj gönderin.",
  "bots.weixinRegistrationFailed":
    "QR koduyla Weixin girişi başlatılamadı: {error}",
  "bots.weixinRegistrationQrAlt": "Weixin girişi için QR kodu",
  "bots.weixinRegistrationScanHint":
    "Kodu Weixin ile tarayın ve girişi onaylayın.",
  "bots.weixinRegistrationStarted": "QR koduyla Weixin girişi başlatıldı",
  "bots.weixinRegistrationSuccess":
    "Weixin botu bağlandı. Etkinleştirmek için Weixin'de herhangi bir mesaj gönderin.",
  "bots.weixinRegistrationTitle": "QR koduyla Weixin girişi",
  "browser.addressPlaceholder": "Bir URL girip Enter tuşuna basın",
  "browser.back": "Geri",
  "browser.close": "Tarayıcı panelini kapat",
  "browser.design.contextUnavailable":
    "Bunu alabilecek bir mesaj alanı yok. Önce düzenlenebilir bir sohbet açın.",
  "browser.design.panel": "Düzenleme paneli",
  "browser.design.pluginCheckFailed":
    "Design eklentisinin durumu yüklenemedi. Lütfen tekrar deneyin.",
  "browser.design.pluginRequired.action": "Eklenti sayfasını aç",
  "browser.design.pluginRequired.description":
    "Öğeleri seçmek için Design eklentisinin yüklü ve etkin olması gerekir. Kurulumu tamamlamak için eklenti sayfasını açın.",
  "browser.design.pluginRequired.title": "Design eklentisi gerekli",
  "browser.design.slideNext": "Sonraki slayt",
  "browser.design.slidePrev": "Önceki slayt",
  "browser.design.toolbar": "Tasarım araçları",
  "browser.design.variant": "Sürüm",
  "browser.design.variant.all": "Tüm sürümler",
  "browser.desktopOnly": "Tarayıcı paneli yalnızca masaüstünde kullanılabilir",
  "browser.devtools": "DevTools’u aç",
  "browser.elementPicker.cancel": "Öğe seçimini iptal et",
  "browser.elementPicker.popover.background": "Arka plan",
  "browser.elementPicker.popover.color": "Renk",
  "browser.elementPicker.popover.font": "Yazı tipi",
  "browser.elementPicker.start": "Sohbete eklemek için sayfadan bir öğe seç",
  "browser.elementPickerFailed": "Sayfa öğesi seçilemedi: {message}",
  "browser.empty": "Bir sayfa açmak için URL yapıştırın veya yazın.",
  "browser.export.failed": "Dışa aktarılamadı. Tekrar deneyin.",
  "browser.export.pdf": "PDF olarak dışa aktar",
  "browser.export.png": "PNG olarak dışa aktar",
  "browser.export.success": "Şu konuma dışa aktarıldı: {path}",
  "browser.forward": "İleri",
  "browser.guestFailed.description":
    "Tarayıcı işlemi sayfayı görüntüleyemeden sonlandı. Sistem ortamını kontrol ettikten sonra tekrar deneyebilirsiniz.",
  "browser.guestFailed.detail":
    "Görüntüleme işlemi: {reason} (çıkış kodu {exitCode})",
  "browser.guestFailed.retry": "Tarayıcıyı başlatmayı yeniden dene",
  "browser.guestFailed.title": "Yerleşik tarayıcı başlatılamadı",
  "browser.hide": "Tarayıcıyı göster/gizle",
  "browser.invalidUrl":
    "Yalnızca http, https, file, about ve data URL'leri desteklenir",
  "browser.loadError.certHint":
    'Bu adrese güveniyorsanız Ayarlar → Tarayıcı → Güvenlik altında "Sertifika hatalarını yok say" seçeneğini etkinleştirin. Ardından siteye erişmek için uygulamayı yeniden başlatın.',
  "browser.loadError.certTitle": "Bu sitenin HTTPS sertifikasına güvenilmiyor",
  "browser.loadError.retry": "Yeniden yükle",
  "browser.loadError.title": "Bu sayfa açılamadı",
  "browser.loadFailed": "Sayfa yüklenemedi: {message}",
  "browser.more": "Diğer tarayıcı işlemleri",
  "browser.openExternal": "Varsayılan tarayıcıda aç",
  "browser.permission.allowAlways": "Bu sitede izin ver",
  "browser.permission.allowOnce": "Bir kez izin ver",
  "browser.permission.blockAlways": "Engelle",
  "browser.permission.cancel": "İptal",
  "browser.permission.clipboardRead": "panoyu okuma",
  "browser.permission.close": "Kapat",
  "browser.permission.connect": "Bağlan",
  "browser.permission.denyThisTime": "İzin verme",
  "browser.permission.deviceBluetooth": "Bluetooth cihazları",
  "browser.permission.deviceHid": "HID cihazları",
  "browser.permission.deviceSerial": "seri bağlantı noktası cihazları",
  "browser.permission.deviceTitle": "{origin} bir cihaz bağlamak istiyor",
  "browser.permission.deviceUsb": "USB cihazları",
  "browser.permission.fileSystem": "dosyalara erişim",
  "browser.permission.geolocation": "konum",
  "browser.permission.idleDetection": "hareketsizliği algılama",
  "browser.permission.keyboardLock": "klavye kilidi",
  "browser.permission.media": "kamera ve mikrofon",
  "browser.permission.mediaAudio": "mikrofon",
  "browser.permission.mediaBoth": "kamera ve mikrofon",
  "browser.permission.mediaVideo": "kamera",
  "browser.permission.midi": "MIDI cihazları",
  "browser.permission.notifications": "bildirimler",
  "browser.permission.promptAriaLabel": "Site izin isteği",
  "browser.permission.readError": "İzinler yüklenemedi.",
  "browser.permission.reset": "Site izinlerini sıfırla",
  "browser.permission.resetDone":
    "İzinler sıfırlandı. Yeniden erişim istemek için sayfayı yeniden yükleyin.",
  "browser.permission.resetError": "İzinleri sıfırlama işlemi tamamlanamadı.",
  "browser.permission.retry": "Tekrar dene",
  "browser.permission.saveError": "İzin değişiklikleri kaydedilemedi.",
  "browser.permission.saved":
    "İzinler güncellendi. Değişiklikleri kullanımda olan kaynaklara uygulamak için sayfayı yeniden yükleyin.",
  "browser.permission.screenGroup.screen": "Tüm ekran",
  "browser.permission.screenGroup.window": "Pencere",
  "browser.permission.screenShareDescription":
    "Paylaşılacak ekranı veya pencereyi seçin. Bu seçim yalnızca bu oturum için geçerlidir.",
  "browser.permission.screenShareTitle":
    "{origin} ekranınızı paylaşmak istiyor",
  "browser.permission.settings": "Site izinleri",
  "browser.permission.share": "Paylaş",
  "browser.permission.siteInfo": "Site bilgilerini görüntüle",
  "browser.permission.speakerSelection": "ses çıkışı seçimi",
  "browser.permission.stateAllow": "İzin ver",
  "browser.permission.stateAsk": "Sor",
  "browser.permission.stateDeny": "Engelle",
  "browser.permission.storageAccess": "depolama alanına erişim",
  "browser.permission.unknownCapability": "bilinmeyen bir yetenek",
  "browser.permission.unsupported":
    "Site izinleri masaüstü tarayıcısında kullanılabilir.",
  "browser.permission.wantsToUse": "şunu kullanmak istiyor:",
  "browser.permission.windowManagement": "pencere yönetimi",
  "browser.recentVisits.remove": "Son ziyaretlerden kaldır",
  "browser.recentVisits.title": "Son ziyaret edilenler",
  "browser.reload": "Yenile",
  "browser.resizeDuringOperationWarning":
    "Tarayıcı boyutu değişti. Bu, devam eden otomatik işlemi etkileyebilir",
  "browser.responsive.dimensionRangeError":
    "{min} ile {max} arasında bir tam sayı girin",
  "browser.responsive.enter": "Serbest boyutlu görünüm alanı",
  "browser.responsive.exit": "Serbest boyutlu görünüm alanından çık",
  "browser.responsive.fitToWindow": "Pencereye sığdır",
  "browser.responsive.height": "Tarayıcı görünüm alanı yüksekliği",
  "browser.responsive.preset": "Cihaz ön ayarı",
  "browser.responsive.preset.custom": "Özel",
  "browser.responsive.preset.desktop": "Masaüstü",
  "browser.responsive.preset.phone": "Telefon",
  "browser.responsive.preset.slide": "Slayt",
  "browser.responsive.preset.tablet": "Tablet",
  "browser.responsive.resizeHeight":
    "Tarayıcı görünüm alanının yüksekliğini değiştir",
  "browser.responsive.resizeWidth":
    "Tarayıcı görünüm alanının genişliğini değiştir",
  "browser.responsive.viewport": "Serbest boyutlu tarayıcı görünüm alanı",
  "browser.responsive.width": "Tarayıcı görünüm alanı genişliği",
  "browser.responsive.zoom": "Tarayıcı önizlemesinin yakınlaştırma düzeyi",
  "browser.show": "Tarayıcıyı göster/gizle",
  "browser.title": "Tarayıcı",
  "browser.toggle": "Tarayıcıyı göster/gizle",
  "canvas.addToContext": "Sohbete ekle",
  "canvas.alignBottom": "Alta hizala",
  "canvas.alignCenterX": "Yatay ortala",
  "canvas.alignCenterY": "Dikey ortala",
  "canvas.alignLeft": "Sola hizala",
  "canvas.alignMenu": "Hizala ve dağıt",
  "canvas.alignRight": "Sağa hizala",
  "canvas.alignTop": "Üste hizala",
  "canvas.batch.hint":
    "Buradaki eylemler seçili her öğeye uygulanır; yeniden adlandırma ve not ekleme tek tek yapılır.",
  "canvas.batch.title": "{count} seçili",
  "canvas.board.action.clear": "Tuvali temizle",
  "canvas.board.action.copyFailed":
    "Kopyalanamadı: tarayıcı pano erişimini engelledi",
  "canvas.board.action.copyImage": "Görüntü olarak kopyala",
  "canvas.board.action.deleteSelection": "Seçimi sil",
  "canvas.board.action.duplicate": "Çoğalt",
  "canvas.board.action.filter": "Türe göre seç",
  "canvas.board.action.search": "Tuvalde ara",
  "canvas.board.action.transparent": "Saydam arka planlı PNG dışa aktar",
  "canvas.board.background.crosses": "Artı",
  "canvas.board.background.dots": "Noktalar",
  "canvas.board.background.iso": "İzometrik",
  "canvas.board.background.label": "Arka plan",
  "canvas.board.background.lines": "Çizgiler",
  "canvas.board.background.none": "Düz",
  "canvas.board.background.ruled": "Çizgili",
  "canvas.board.geo.cloud": "Bulut",
  "canvas.board.geo.diamond": "Eşkenar dörtgen",
  "canvas.board.geo.ellipse": "Elips",
  "canvas.board.geo.hexagon": "Altıgen",
  "canvas.board.geo.rectangle": "Dikdörtgen",
  "canvas.board.geo.star": "Yıldız",
  "canvas.board.geo.triangle": "Üçgen",
  "canvas.board.menu": "Tuval menüsü",
  "canvas.board.more": "Diğer araçlar",
  "canvas.board.record.other": "Diğer",
  "canvas.board.style.color": "Renk",
  "canvas.board.style.dash": "Kalem stili",
  "canvas.board.style.dash.dashed": "Kesikli",
  "canvas.board.style.dash.dotted": "Noktalı",
  "canvas.board.style.dash.draw": "Eskiz",
  "canvas.board.style.dash.solid": "Düz",
  "canvas.board.style.fill": "Dolgu",
  "canvas.board.style.fill.none": "Yok",
  "canvas.board.style.fill.pattern": "Desen",
  "canvas.board.style.fill.semi": "Yarı",
  "canvas.board.style.fill.solid": "Dolu",
  "canvas.board.style.font": "Yazı tipi",
  "canvas.board.style.font.draw": "El yazısı",
  "canvas.board.style.font.mono": "Mono",
  "canvas.board.style.font.sans": "Sans",
  "canvas.board.style.font.serif": "Serif",
  "canvas.board.style.open": "Stil",
  "canvas.board.style.size": "Kalınlık",
  "canvas.board.style.size.l": "Kalın",
  "canvas.board.style.size.m": "Orta",
  "canvas.board.style.size.s": "İnce",
  "canvas.board.style.size.xl": "Çok kalın",
  "canvas.board.theme.dark": "Koyu",
  "canvas.board.theme.follow": "Uygulamayı izle",
  "canvas.board.theme.label": "Tema",
  "canvas.board.theme.light": "Açık",
  "canvas.board.tool.arrow": "Ok",
  "canvas.board.tool.draw": "Çiz",
  "canvas.board.tool.eraser": "Silgi",
  "canvas.board.tool.geo": "Şekil",
  "canvas.board.tool.hand": "El",
  "canvas.board.tool.highlight": "Fosforlu kalem",
  "canvas.board.tool.image": "Görsel",
  "canvas.board.tool.laser": "Lazer işaretçi",
  "canvas.board.tool.line": "Çizgi",
  "canvas.board.tool.note": "Not",
  "canvas.board.tool.select": "Seç",
  "canvas.board.tool.text": "Metin",
  "canvas.bringToFront": "Öne getir",
  "canvas.compare": "Yan yana karşılaştır",
  "canvas.compareCount": "{count} seçili",
  "canvas.compareDiff": "Farkları vurgula",
  "canvas.compareDiffExit": "Vurgudan çık",
  "canvas.compareDiffFailed":
    "Görüntü pikselleri okunamadı, bu yüzden fark hesaplanmadı.",
  "canvas.compareDiffSummary":
    "Piksellerin {ratio} kadarı farklı (tolerans {tolerance}/255)",
  "canvas.compareDiffUnavailable":
    "Bu ikisi piksel piksel karşılaştırılamaz — aynı boyutta iki görsel gerekir.",
  "canvas.compareModeSide": "Yan yana",
  "canvas.compareModeSlider": "Kaydırıcı",
  "canvas.compareSliderHint": "Karşılaştırmak için ayırıcıyı sürükleyin",
  "canvas.compareView": "Karşılaştırma görünümü",
  "canvas.distributeX": "Yatayda eşit dağıt",
  "canvas.distributeY": "Dikeyde eşit dağıt",
  "canvas.documents.cancel": "İptal",
  "canvas.documents.create": "Yeni tuval",
  "canvas.documents.current": "Geçerli tuval",
  "canvas.documents.delete": "Sil",
  "canvas.documents.deleteConfirm": "Silmeyi onayla",
  "canvas.documents.pick": "Tuval değiştir",
  "canvas.documents.rename": "Yeniden adlandır",
  "canvas.duplicate": "Çoğalt",
  "canvas.emptyHint":
    "Yapıtlar bağlandıkça burada görünecek; yakınlaştırma, sürükleme, çoklu seçim ve hizalama şimdiden çalışıyor.",
  "canvas.emptyTitle": "Tuval boş",
  "canvas.export": "Listeyi dışa aktar",
  "canvas.export.failed": "Dışa aktarma başarısız: {message}",
  "canvas.export.saved": "{count} kayıt {name} konumuna aktarıldı",
  "canvas.export.unsupported":
    "Bu ana makine dosya kaydedemiyor, bu yüzden hiçbir şey aktarılmadı",
  "canvas.exportImage.empty": "Dışa aktarılacak bir şey yok",
  "canvas.exportImage.saved":
    "Görsel {name} konumuna aktarıldı ({width}×{height})",
  "canvas.exportPng": "Görseli dışa aktar (PNG)",
  "canvas.exportSvg": "Görseli dışa aktar (SVG)",
  "canvas.fileCard.open": "Görüntüleyicide aç",
  "canvas.fileCard.openPdf": "PDF önizlemesini aç",
  "canvas.filter.allKinds": "Tüm türler",
  "canvas.filter.allSessions": "Tüm kaynaklar",
  "canvas.filter.selectAll": "Filtrelenen {count} öğeyi seç",
  "canvas.fit": "İçeriğe sığdır",
  "canvas.grid": "Izgara",
  "canvas.group.collapse": "Grubu daralt",
  "canvas.group.collapsed": "{count} öğe daraltıldı",
  "canvas.group.create": "Grupla",
  "canvas.group.expand": "Genişlet",
  "canvas.group.expandAll": "Tüm grupları genişlet",
  "canvas.group.ungroup": "Gruplamayı kaldır",
  "canvas.hide": "Tuvalden kaldır",
  "canvas.inspector.addTag": "Yazıp Enter'a basın",
  "canvas.inspector.close": "Daralt",
  "canvas.inspector.name": "Ad",
  "canvas.inspector.note": "Not",
  "canvas.inspector.notePlaceholder":
    "Kendiniz için notlar (örneğin neden sakladığınız)",
  "canvas.inspector.tags": "Etiketler",
  "canvas.inspector.title": "Bu öğe",
  "canvas.inspector.useDerivedName": "Özgün adı kullan",
  "canvas.lock": "Konumu kilitle",
  "canvas.mode.pan": "Kaydırma modu",
  "canvas.mode.select": "Seçim modu",
  "canvas.more": "Diğer eylemler",
  "canvas.pinToCanvas": "Tuvale sabitle",
  "canvas.restoreHidden": "Kaldırılan {count} öğeyi geri getir",
  "canvas.scale.reduced":
    "Bu tuvalde {count} düğüm var, sürükleme akıcı kalsın diye ızgara ve kılavuzlar kapatıldı.",
  "canvas.search.count": "{count} eşleşme",
  "canvas.search.empty": "Eşleşme yok",
  "canvas.search.idle": "Başlık, etiket veya not aramak için yazın",
  "canvas.search.next": "Sonraki",
  "canvas.search.placeholder": "Tuvalde bul…",
  "canvas.selectionCount": "{total} öğeden {count} seçili",
  "canvas.sendToBack": "Arkaya gönder",
  "canvas.snap": "Yapıştır",
  "canvas.tidy": "Toparla",
  "canvas.title": "Tuval",
  "canvas.toolArtifact.file": "Dosya",
  "canvas.toolArtifact.image": "Görsel",
  "canvas.toolArtifact.loading": "Yapıt yükleniyor…",
  "canvas.toolArtifact.unreadable": "Okunamadı (veya dosya çok büyük)",
  "canvas.toolArtifact.video": "Video",
  "canvas.unlock": "Kilidi aç",
  "canvas.unpinFromCanvas": "Sabitlemeyi kaldır",
  "canvas.video.loading": "Oynatma hazırlanıyor…",
  "canvas.video.play": "Oynat",
  "canvas.video.unavailable.inline":
    "Video satır içi veri olarak geldi; tuval bunu oynatmaz",
  "canvas.video.unavailable.prepare":
    "Video hazırlanamadı: dosya taşınmış veya okunamıyor olabilir",
  "canvas.video.unavailable.remote":
    "Uzak oturumdan gelen videolar burada akışa alınmaz (tam indirme yok)",
  "canvas.video.unavailable.service":
    "Bu ana makine videoyu önizleyemiyor (örneğin web sürümü)",
  "canvas.zoomIn": "Yakınlaştır",
  "canvas.zoomOut": "Uzaklaştır",
  "canvas.zoomReset": "100%",
  "carousel.nextSlide": "Sonraki slayt",
  "carousel.previousSlide": "Önceki slayt",
  "chat.capsule.activity.cancelled": "İptal edildi",
  "chat.capsule.activity.completed": "Tamamlandı",
  "chat.capsule.activity.failed": "Başarısız",
  "chat.capsule.activity.finished": "Bitti",
  "chat.capsule.activity.history": "Etkinlik geçmişi",
  "chat.capsule.activity.running": "Etkin",
  "chat.capsule.activity.stopped": "Durduruldu",
  "chat.capsule.activityLabel": "Etkinlik",
  "chat.capsule.branch": "Dal",
  "chat.capsule.fileChanged": "Değişti",
  "chat.capsule.files": "{count} dosya değişti",
  "chat.capsule.files.one": "{count} dosya değişti",
  "chat.capsule.goal.failed": "Başarısız",
  "chat.capsule.goal.notSatisfied": "Ulaşılamadı",
  "chat.capsule.goal.paused": "Duraklatıldı",
  "chat.capsule.goal.verified": "Tamamlandı",
  "chat.capsule.goal.verifying": "Doğrulanıyor",
  "chat.capsule.last-turn": "Önceki tur",
  "chat.capsule.staged": "Hazırlanan",
  "chat.capsule.todo.completed": "Tamamlandı",
  "chat.capsule.todo.pending": "Beklemede",
  "chat.capsule.todo.running": "Devam ediyor",
  "chat.capsule.unstaged": "Hazırlanmayan",
  "chat.agentSwitch.failed": "Ajan değiştirilemedi",
  "chat.agentSwitch.success": "Şuna geçildi: {provider}",
  "chat.agentSwitch.switchTo": "{provider}",
  "chat.annotation.action": "Not ekle",
  "chat.annotation.assignNone": "Atanmadı",
  "chat.annotation.assignTo": "Şuna ata",
  "chat.annotation.assigned": "Atandı",
  "chat.annotation.assignedToYou": "Bana atandı",
  "chat.annotation.empty": "Henüz not yok.",
  "chat.annotation.mark": "İşaretle",
  "chat.annotation.markLabel": "İşaretlendi",
  "chat.annotation.overview.kind.assign": "Atama",
  "chat.annotation.overview.kind.mark": "İşaret",
  "chat.annotation.overview.remove": "Notu sil",
  "chat.annotation.overview.resolve": "Çözüldü olarak işaretle",
  "chat.annotation.overview.resolved": "Çözüldü",
  "chat.annotation.overview.self": "Ben",
  "chat.annotation.overview.summary": "{open} açık / toplam {total}",
  "chat.annotation.overview.title": "İş birliği notları",
  "chat.annotation.overview.unresolve": "Yeniden aç",
  "chat.annotation.placeholder": "Bir not yazın…",
  "chat.annotation.resolve": "Çözüldü olarak işaretle",
  "chat.annotation.submit": "Not ekle",
  "chat.annotation.title": "Bu mesajdaki notlar",
  "chat.annotation.unmark": "İşareti kaldır",
  "chat.annotation.unresolve": "Çözüldü işaretini kaldır",
  "chat.apiRetryStatus": "Yeniden bağlanılıyor... {attempt}/{maxRetries}",
  "chat.askQuestion.asked": "Soruldu",
  "chat.askQuestion.asking": "Sorular soruluyor",
  "chat.askQuestion.autoContinued":
    "Yanıt verilmedi, otomatik olarak devam edildi",
  "chat.askQuestion.noAnswerProvided": "Yanıt verilmedi",
  "chat.askQuestion.questionsCount": "{count} soru",
  "chat.attachments.add": "Ek ekle",
  "chat.attachments.add.description":
    "Bu mesaja dosya ekleyin. Görselleri doğrudan da yapıştırabilirsiniz.",
  "chat.attachments.clipboardText": "Yapıştırılan metin",
  "chat.attachments.clipboardText.description": "{lineCount} satır",
  "chat.attachments.dragHint": "Eklemek için dosyaları buraya bırakın",
  "chat.attachments.maxFileSize": "Her ek en fazla {sizeMb} MB olabilir",
  "chat.attachments.maxFiles": "En fazla {count} ek ekleyebilirsiniz",
  "chat.attachments.missingInlineImageContent":
    "{filename} adlı görsel ekinin dosya içeriği eksik. Lütfen eki yeniden ekleyin.",
  "chat.attachments.missingInlinePdfContent":
    "{filename} adlı PDF ekinin dosya içeriği eksik. Lütfen eki yeniden ekleyin.",
  "chat.attachments.oversizedInlineImage":
    "{filename} adlı görsel eki çok büyük ({size}). Lütfen dosyayı en fazla {maxSize} olacak şekilde sıkıştırıp yeniden deneyin.",
  "chat.attachments.oversizedInlinePdf":
    "{filename} adlı PDF eki çok büyük ({size}). Lütfen dosyayı en fazla {maxSize} olacak şekilde sıkıştırıp yeniden deneyin.",
  "chat.attachments.oversizedInlineVideo":
    "{filename} adlı video eki çok büyük ({size}). Lütfen dosyayı en fazla {maxSize} olacak şekilde sıkıştırıp yeniden deneyin.",
  "chat.attachments.preview.attachmentUnavailable":
    "Bu ek artık önizlenemiyor.",
  "chat.attachments.preview.loading": "Görsel önizlemesi yükleniyor…",
  "chat.attachments.preview.open": "Görsel önizlemesini aç",
  "chat.attachments.preview.openFile": "Dosya önizlemesini aç",
  "chat.attachments.preview.openPdf": "PDF önizlemesini aç",
  "chat.attachments.preview.openText": "Metin ekini aç",
  "chat.attachments.preview.openVideo": "Video önizlemesini aç",
  "chat.attachments.preview.pdfLoading": "PDF önizlemesi yükleniyor…",
  "chat.attachments.preview.pdfUnavailable": "Bu PDF artık önizlenemiyor.",
  "chat.attachments.preview.title": "Görsel önizlemesi",
  "chat.attachments.preview.unavailable": "Bu görsel artık önizlenemiyor.",
  "chat.attachments.preview.videoLoading": "Video önizlemesi yükleniyor…",
  "chat.attachments.preview.videoUnavailable": "Bu video artık önizlenemiyor.",
  "chat.attachments.preview.videoUnsupported":
    "Videoyu yine de gönderebilirsiniz. Bu cihaz, videonun biçimi veya kullanılan kodek nedeniyle önizleme yapamıyor.",
  "chat.attachments.readFailed": "Ek okunamadı: {message}",
  "chat.attachments.remove": "Eki kaldır",
  "chat.attachments.restoreDropped":
    "Yeniden başlatma sonrasında taslaktaki bazı ekler geri yüklenemedi. Lütfen şu ekleri yeniden ekleyin: {filenames}",
  "chat.attachments.topicHistory": "Konu geçmişi · {count} mesaj",
  "chat.attachments.unreadable.malformedData":
    "{filename} adlı ek geçersiz veri içeriyor. Lütfen eki yeniden ekleyin.",
  "chat.attachments.unreadable.missingContent":
    "{filename} adlı ekin okunabilir içeriği yok. Lütfen eki yeniden ekleyin.",
  "chat.attachments.unreadable.readFailed":
    "{filename} adlı ek okunamadı. Lütfen eki yeniden ekleyin.",
  "chat.attachments.upload.committing": "Yükleme tamamlanıyor",
  "chat.attachments.upload.failed": "Yükleme başarısız: {message}",
  "chat.attachments.upload.queued": "Yükleme için bekliyor",
  "chat.attachments.upload.ready": "Yükleme tamamlandı",
  "chat.attachments.upload.remoteMaterializationRequired":
    "Bu uzak ek gönderime hazırlanamadığı için yerel dosya yolu gönderilmedi.",
  "chat.attachments.upload.retry": "Yüklemeyi yeniden dene",
  "chat.attachments.upload.runtimeRestarted":
    "Çalışma ortamı yeniden başlatıldığı için bu ek geçerliliğini yitirdi",
  "chat.attachments.upload.uploading": "Yükleniyor: %{progress}",
  "chat.attachments.upload.waitingSession": "Oturum bekleniyor",
  "chat.backgroundResult.workflow.answered": "Alt ajanın sorusu yanıtlandı",
  "chat.backgroundResult.workflow.artifacts.more": "+{count}",
  "chat.backgroundResult.workflow.asked": "Alt ajan bir soru sordu",
  "chat.backgroundResult.workflow.completed": "İş akışı tamamlandı",
  "chat.backgroundResult.workflow.errored": "İş akışında hata oluştu",
  "chat.backgroundResult.workflow.hole.filled": "Boşluk dolduruldu",
  "chat.backgroundResult.workflow.hole.left":
    "İş akışında bir boşluk bırakıldı",
  "chat.backgroundResult.workflow.hole.waiting": "İş akışı kod bekliyor",
  "chat.backgroundResult.workflow.stall": "İş akışı modeli bekliyor",
  "chat.backgroundResult.workflow.stall.body":
    "Bu çalıştırmada son {minutes} dakikada hiçbir model isteği başarılı olmadı. Çalıştırma hâlâ sürüyor ve denemeler arasında bekleyerek yeniden deniyor. Artık ihtiyacınız yoksa çalıştırma kartından durdurabilirsiniz.",
  "chat.backgroundResult.workflow.stall.cap": "Eşzamanlı işlem sınırı",
  "chat.backgroundResult.workflow.stall.reason": "Yeniden deneme nedeni",
  "chat.backgroundResult.workflow.stopped": "İş akışı durduruldu",
  "chat.backgroundResult.workflow.waiting": "Alt ajan yanıt bekliyor",
  "chat.changeSummary.collapse": "Değişen dosyaların listesini daralt",
  "chat.changeSummary.diffUnavailable": "Bu fark şu anda önizlenemiyor.",
  "chat.changeSummary.expand": "Değişen dosyaların listesini genişlet",
  "chat.changeSummary.filesChanged.one": "{count} dosya değişti",
  "chat.changeSummary.filesChanged.other": "{count} dosya değişti",
  "chat.changeSummary.openInEditor": "Düzenleyicide aç",
  "chat.changeSummary.reapply": "Yeniden uygula",
  "chat.changeSummary.reverted": "Geri alındı",
  "chat.changeSummary.review": "İncele",
  "chat.changeSummary.rewind": "Geri al",
  "chat.changeSummary.rewindDialog.cannotApply":
    "En az bir dosyadaki değişiklikler güvenle geri alınamadığı için hiçbir dosyaya yazılmadı.",
  "chat.changeSummary.rewindDialog.confirm":
    "Dosyalardaki değişiklikleri geri al",
  "chat.changeSummary.rewindDialog.description":
    "Quin, yazmadan önce dosyaların güncel içeriğini tekrar kontrol eder. Başka bir süreç bir dosyayı değiştirmişse hiçbir dosyaya yazılmaz.",
  "chat.changeSummary.rewindDialog.error":
    "Dosya değişikliklerini geri alma isteği başarısız oldu. Lütfen tekrar deneyin.",
  "chat.changeSummary.rewindDialog.ignoredTitle": "Yok sayılanlar ({count})",
  "chat.changeSummary.rewindDialog.loading":
    "Değişiklikleri geri alınabilecek dosyalar kontrol ediliyor…",
  "chat.changeSummary.rewindDialog.noPreview": "Henüz önizleme yok.",
  "chat.changeSummary.rewindDialog.noSafeFiles":
    "Değişiklikleri güvenle geri alınabilecek dosya yok.",
  "chat.changeSummary.rewindDialog.noUnsafeFiles":
    "Geri alınması sakıncalı dosya bulunamadı.",
  "chat.changeSummary.rewindDialog.operationCount": "{count} değişiklik",
  "chat.changeSummary.rewindDialog.reason.bashIgnored":
    "bash/shell değişikliği yok sayıldı",
  "chat.changeSummary.rewindDialog.reason.checkpointMissing":
    "denetim noktası eksik",
  "chat.changeSummary.rewindDialog.reason.checkpointUnreadable":
    "denetim noktası okunamıyor",
  "chat.changeSummary.rewindDialog.reason.externalModified":
    "dosya dışarıdan değiştirildi",
  "chat.changeSummary.rewindDialog.reason.fileReadFailed":
    "mevcut dosya okunamıyor",
  "chat.changeSummary.rewindDialog.reason.unsupportedCheckpoint":
    "eski denetim noktası güvenle geri yüklenemiyor",
  "chat.changeSummary.rewindDialog.safeTitle":
    "Güvenle geri alınabilir ({count})",
  "chat.changeSummary.rewindDialog.title": "Dosya değişikliklerini geri al",
  "chat.changeSummary.rewindDialog.unsafeTitle":
    "Güvenle geri alınamaz ({count})",
  "chat.codeCommentCards.collapseAll": "Yorumları daralt",
  "chat.codeCommentCards.expandAll": "{count} yorumu göster",
  "chat.codeCommentCards.openReview": "{title} için kod incelemesini aç",
  "chat.codeComments.many": "{count} yorum",
  "chat.codeComments.one": "1 yorum",
  "chat.codeComments.remove": "Kod yorumlarını kaldır",
  "chat.compact.duplicateBlocked":
    "Bir sıkıştırma işlemi zaten sürüyor veya sırada bekliyor.",
  "chat.compact.queued":
    "Sıkıştırma sıraya alındı. Sırası geldiğinde çalışacak.",
  "chat.compact.runningBlocked":
    "Bağlamı mevcut görev bittikten sonra sıkıştırın.",
  "chat.composer.actionMenu": "Bağlam ekle",
  "chat.composer.addSection": "Ekle",
  "chat.composer.addWorkflow": "İş akışı",
  "chat.composer.attachment": "Ekler",
  "chat.composer.backgroundWorks.ariaLabel":
    "Çalışan arka plan görevlerini aç: {bashCount} Bash, {workflowCount} iş akışı, {subagentCount} alt ajan, toplam {count}",
  "chat.composer.backgroundWorks.tooltipAgent": "Çalışan ajanları aç",
  "chat.composer.backgroundWorks.tooltipMixed":
    "Çalışan terminalleri ve ajanları aç",
  "chat.composer.backgroundWorks.tooltipTerminal": "Çalışan terminalleri aç",
  "chat.composer.backgroundWorks.tooltipWorkflow": "Çalışan iş akışlarını aç",
  "chat.composer.backgroundWorks.tooltipWorkflowDetails":
    "İş akışı ayrıntılarını aç",
  "chat.composer.capabilityShortcut": "Yetenekleri seç",
  "chat.composer.contextSearchHint":
    "Eklenti, dosya ve sohbet aramak için yazın",
  "chat.composer.contextShortcut": "Bağlam ekle",
  "chat.composer.draftRuntimeRebuilding":
    "Oturum yeniden oluşturuluyor, lütfen bekleyin",
  "chat.composer.inputPrediction.acceptHint": "Girdi tahminini kabul et",
  "chat.composer.insertMentionShortcut": "Bağlam eklemek için @ kullanın",
  "chat.composer.insertSessionShortcut": "# ile oturum ekle",
  "chat.composer.insertSkillShortcut": "Becerileri seçmek için $ kullanın",
  "chat.composer.insertSlashShortcut": "Yetenekleri seçmek için / kullanın",
  "chat.composer.skillShortcut": "Becerileri seç",
  "chat.composer.voice.autoSend.countdown": "{seconds} sn içinde gönderilecek",
  "chat.composer.voice.autoSend.undo": "Geri al",
  "chat.composer.voice.autoSend.undoLabel":
    "Otomatik göndermeyi iptal et ({seconds} sn kaldı)",
  "chat.composer.voice.autoSend.undoWindow":
    "Yazıya döküldü: {seconds} sn içinde otomatik gönderilecek. Geri alabilirsiniz.",
  "chat.composer.voice.autoSendHeld":
    "Otomatik gönderilemedi — metin giriş kutusunda bekliyor.",
  "chat.composer.voice.error.invalidAudio":
    "Kayıt verisi eksik. Lütfen tekrar kaydedin.",
  "chat.composer.voice.error.noAudio":
    "Ses kaydedilmedi. Mikrofonu kontrol edip tekrar deneyin.",
  "chat.composer.voice.error.noDevice":
    "Mikrofon bulunamadı. Bir cihaz bağlayıp tekrar deneyin.",
  "chat.composer.voice.error.permissionDenied":
    "Mikrofon erişimi engellendi. Sistem ayarlarından Quin Work'e mikrofon izni verin, sonra tekrar deneyin.",
  "chat.composer.voice.error.tooLarge":
    "Kayıt çok büyük (kayıt başına en fazla {limit} KB). Daha kısa parçalar hâlinde kaydedin.",
  "chat.composer.voice.error.transcribeFailed":
    "Yazıya dökme başarısız. Ayarlarda bir model sağlayıcısında “konuşmadan metne” yeteneğinin açık olduğunu kontrol edin.",
  "chat.composer.voice.error.unsupported":
    "Sesli giriş kullanılamıyor: bu ortam ses kaydedemiyor.",
  "chat.composer.voice.error.writeFailed":
    "Kayıt çalışma alanına yazılamadı (izinler veya disk).",
  "chat.composer.voice.hotkeyHint": "(veya {hotkey} tuşlarına basın)",

  "chat.composer.voice.holdHint": "Ses girişi — Sağ Alt tuşunu basılı tutun",

  "launcher.shortcutAltLeft": "Sol Alt",

  "launcher.shortcutAltRight": "Sağ Alt",

  "chat.composer.voice.notConfigured": "Konuşma tanıma yapılandırılmadı. Kaydetmeden önce Ayarlar › Ses bölümünde yerel transkripsiyonu açın veya Ayarlar › Modeller bölümünde model yeteneklerinde “Konuşma tanıma (ASR)” seçeneğini işaretleyin.",

  "chat.composer.voice.goSettings": "Ayarları aç",
  "chat.composer.voice.privacy.lan":
    "Kaydınız yalnızca özel ağ uç noktasına, {host} adresine gider — ağınızdan asla çıkmaz",
  "chat.composer.voice.privacy.machine":
    "Kaydınız yalnızca yerel uç noktaya, {host} adresine gider — bu makineden asla çıkmaz",
  "chat.composer.voice.privacy.providers":
    "Kaydınız yapılandırdığınız yazıya dökme sağlayıcılarından birine yüklenecek: {labels}",
  "chat.composer.voice.privacy.public": "Kaydınız {host} adresine yüklenecek",
  "chat.composer.voice.recording":
    "{elapsed} kaydediliyor — durdurmak ve yazıya dökmek için tıklayın; iptal için Alt+tıklama",
  "chat.composer.voice.start": "Sesli giriş (kısayol)",
  "chat.composer.voice.transcribing": "Yazıya dökülüyor…",
  "chat.composer.workspaceFileDragHint":
    "Bu dosyaya veya klasöre atıfta bulunmak için buraya bırakın",
  "chat.composerEdit.applyQueue.cancel": "Yalnızca bu mesaj",
  "chat.composerEdit.applyQueue.confirm": "Sıradaki mesajlara uygula",
  "chat.composerEdit.applyQueue.failed": "Sıradaki mesajlara uygulanamadı",
  "chat.composerEdit.applyQueue.mode":
    "İzin modunu {mode} olarak değiştirdiniz. Bu değişiklik sıradaki tüm mesajlara da uygulansın mı?",
  "chat.composerEdit.applyQueue.model":
    "Modeli {model} olarak değiştirdiniz. Bu değişiklik sıradaki tüm mesajlara da uygulansın mı?",
  "chat.composerEdit.applyQueue.modelAndMode":
    "İzin modunu {mode}, modeli de {model} olarak değiştirdiniz. Bu değişiklikler sıradaki tüm mesajlara da uygulansın mı?",
  "chat.composerEdit.applyQueue.title": "Sıradaki mesajlara uygulansın mı?",
  "chat.composerEdit.busy":
    "Düzenlemeden önce devam eden gönderme veya yükleme işleminin bitmesini bekleyin.",
  "chat.composerEdit.editingQueueItem": "Sıradaki bir mesajı düzenliyorsunuz",
  "chat.composerEdit.editingUserQuery": "Son mesajınızı düzenliyorsunuz",
  "chat.composerEdit.inComposerHint": "Aşağıda düzenleniyor",
  "chat.composerEdit.invalid.editLockLost":
    "Düzenleme kilidi başka bir cihazdan kaldırıldı. Gönderirseniz yeni bir mesaj oluşturulur.",
  "chat.composerEdit.invalid.notLatest":
    "Bu mesaj artık son mesaj değil. Gönderirseniz yeni bir mesaj oluşturulur.",
  "chat.composerEdit.invalid.queueItemRemoved":
    "Bu mesaj artık sırada değil. Gönderirseniz yeni bir mesaj oluşturulur.",
  "chat.composerEdit.kindMismatch.goal":
    "Hedef mesajının başındaki /goal ön eki korunmalıdır.",
  "chat.composerEdit.kindMismatch.text":
    "Normal bir mesaj /goal komutuna dönüştürülemez.",
  "chat.composerEdit.lockFailed.generic":
    "Bu mesaj düzenlenemedi. Tekrar deneyin.",
  "chat.composerEdit.lockFailed.locked":
    "Bu mesaj başka bir pencerede veya cihazda düzenleniyor.",
  "chat.composerEdit.lockFailed.reserved":
    "Bu mesaj gönderiliyor ve düzenlenemez.",
  "chat.composerEdit.saveFailed": "Değişiklik kaydedilemedi. Tekrar deneyin.",
  "chat.composerEdit.switchConfirm": "Vazgeç ve geçiş yap",
  "chat.composerEdit.switchDescription":
    "Başka bir mesaja geçerseniz mevcut değişiklikleriniz kaybolur.",
  "chat.composerEdit.switchTitle": "Mevcut değişikliklerden vazgeçilsin mi?",
  "chat.contextCompaction.completed": "Bağlam sıkıştırıldı",
  "chat.contextCompaction.completedAuto": "Bağlam otomatik olarak sıkıştırıldı",
  "chat.contextCompaction.failed": "Bağlam sıkıştırılamadı",
  "chat.contextCompaction.interrupted": "Bağlam sıkıştırma kesintiye uğradı",
  "chat.contextCompaction.retry": "Yeniden dene",
  "chat.contextCompaction.retrying":
    "Bağlam sıkıştırma yeniden deneniyor ({attempt}/{maxAttempts})",
  "chat.contextCompaction.skipped": "Bağlam güncel, sıkıştırma gerekmiyor",
  "chat.contextCompaction.started": "Bağlam sıkıştırılıyor",
  "chat.contextOptimization.completed": "Sohbet optimize edildi",
  "chat.contextOptimization.failed": "Sohbet optimize edilemedi",
  "chat.contextOptimization.interrupted": "Sohbet optimizasyonu durduruldu",
  "chat.contextOptimization.skipped": "Sohbeti optimize etmeye gerek yok",
  "chat.contextOptimization.started": "Sohbet optimize ediliyor",
  "chat.contextUsage": "Bağlam kullanımı: {used} / {total}",
  "chat.contextUsage.breakdown": "Bağlam kaynakları",
  "chat.contextUsage.breakdown.mcpTools": "MCP araçları",
  "chat.contextUsage.breakdown.messages": "Mesajlar",
  "chat.contextUsage.breakdown.metaUserContext": "Üst bağlam",
  "chat.contextUsage.breakdown.skills": "Beceriler",
  "chat.contextUsage.breakdown.systemPrompt": "Sistem istemi",
  "chat.contextUsage.breakdown.systemTools": "Sistem araçları",
  "chat.contextUsage.breakdown.toolPrompt": "Araç istemi",
  "chat.contextUsage.cacheHitRate": "Ortalama önbellek isabet oranı",
  "chat.contextUsage.compress": "Sıkıştır",
  "chat.contextUsage.compressDescription":
    "Mevcut bağlamı sıkıştırmak için {command} komutunu gönderin",
  "chat.contextUsage.title": "Bağlam penceresi",
  "chat.contextUsageDescription":
    "İstem metni, araç çağrıları ve yanıtlar aynı bağlam penceresini kullanır.",
  "chat.cuaPermission.openAccessibility": "Erişilebilirlik ayarlarını aç",
  "chat.cuaPermission.openFailed": "CUA izinleri açılamadı: {error}",
  "chat.cuaPermission.openScreenRecording": "Ekran kaydı ayarlarını aç",
  "chat.cuaPermission.opening": "Açılıyor...",
  "chat.cuaReadiness.toolsNotLoaded":
    "Quin Computer Use hâlâ hazırlanıyor. Araçların yüklenmesi henüz tamamlanmadı (yüklenen araç sayısı: {count}). Aşağıdaki izinleri verin. Yardımcı uygulama hazır olduğunda araçlar görünecek.",
  "chat.cuaReadiness.toolsPreparing":
    "Quin Computer Use hâlâ hazırlanıyor. Araçlar henüz yüklenmedi. Aşağıdaki izinleri verin. Yardımcı uygulama hazır olduğunda araçlar görünecek.",
  "chat.draft.suggestedPrompt.createPdf": "PDF oluştur",
  "chat.draft.suggestedPrompt.createPdf.prompt":
    "Geçerli çalışma alanının içeriğine göre bir PDF belgesi oluştur.",
  "chat.draft.suggestedPrompt.plugin.documentSkills": "Belge becerileri",
  "chat.draft.suggestedPrompt.plugin.github": "GitHub",
  "chat.draft.suggestedPrompt.pluginFlow.checking":
    "Eklenti durumu kontrol ediliyor…",
  "chat.draft.suggestedPrompt.pluginFlow.confirm": "Onayla",
  "chat.draft.suggestedPrompt.pluginFlow.enableConfirmation":
    "{pluginLabel} eklentisini etkinleştir",
  "chat.draft.suggestedPrompt.pluginFlow.enableFailed":
    "Eklenti etkinleştirilemedi",
  "chat.draft.suggestedPrompt.pluginFlow.enableSucceeded":
    "Eklenti başarıyla etkinleştirildi",
  "chat.draft.suggestedPrompt.pluginFlow.enabling":
    "Eklenti etkinleştiriliyor…",
  "chat.draft.suggestedPrompt.pluginFlow.installConfirmation":
    "{pluginLabel} eklentisini yükle",
  "chat.draft.suggestedPrompt.pluginFlow.installFailed": "Eklenti yüklenemedi",
  "chat.draft.suggestedPrompt.pluginFlow.installFailureToast":
    "{pluginLabel} yüklenemedi: {error}",
  "chat.draft.suggestedPrompt.pluginFlow.installReturnedEmpty":
    "İşlem sonucunda yüklü bir eklenti döndürülmedi",
  "chat.draft.suggestedPrompt.pluginFlow.installSucceeded": "Yükleme başarılı",
  "chat.draft.suggestedPrompt.pluginFlow.installTimedOut":
    "Yükleme zaman aşımına uğradı",
  "chat.draft.suggestedPrompt.pluginFlow.installing": "Eklenti yükleniyor…",
  "chat.draft.suggestedPrompt.pluginUnavailable":
    "{pluginLabel} eklentisi etkin değil veya yüklü değil",
  "chat.draft.suggestedPrompt.recentCommits":
    "Son 7 gündeki commit'leri incele",
  "chat.draft.suggestedPrompt.recentCommits.prompt":
    "Bu çalışma alanında son 7 günde yapılan Git commit'lerini incele, başlıca değişiklikleri özetle ve olası riskleri belirt.",
  "chat.edit.resetConversationAndFiles": "Dosyaları da sıfırla",
  "chat.edit.resetConversationAndFiles.available":
    "Bu turdaki dosyaları geri yükle, sohbeti sıfırla ve gönder",
  "chat.edit.resetConversationAndFiles.noFiles":
    "Bu turda geri alınabilecek dosya değişikliği yok",
  "chat.edit.resetConversationAndFiles.reverted":
    "Bu turdaki dosya değişiklikleri zaten geri alındı",
  "chat.edit.resetConversationAndFiles.running":
    "Devam eden işlemin durmasını bekleyin",
  "chat.edit.resetConversationAndFiles.tooltip":
    "Gönderirken bu turdaki dosya değişikliklerini geri al",
  "chat.edit.resetConversationAndFiles.unavailable":
    "Oturum çalışıyor veya bekleyen bir istek var. İşlem tamamlandıktan sonra değişiklikleri geri alabilirsiniz.",
  "chat.edit.workspaceConflict.conversationOnly":
    "Yalnızca sohbeti sıfırla ve gönder",
  "chat.edit.workspaceConflict.description":
    "Sohbet geçmişi değişmedi. Çakışan veya yok sayılan dosyaları inceleyin, ardından yalnızca sohbeti sıfırlayın veya işlemi iptal edin.",
  "chat.edit.workspaceConflict.title": "Dosyalar güvenle sıfırlanamadı",
  "chat.elicitation.collapseDialog": "Soru penceresini daralt",
  "chat.elicitation.collapseQuestion": "Soruyu daralt",
  "chat.elicitation.continue": "Devam et",
  "chat.elicitation.countdownSeconds": "{seconds} sn",
  "chat.elicitation.customAnswer": "Özel yanıt",
  "chat.elicitation.customAnswer.placeholder": "Yanıtınızı girin...",
  "chat.elicitation.dismiss": "Kapat",
  "chat.elicitation.expandDialog": "Soru penceresini genişlet",
  "chat.elicitation.expandQuestion": "Soruyu genişlet",
  "chat.elicitation.keyboardHint":
    "Seçenekler arasında gezinmek için Tab veya ok tuşlarını kullanın, ardından seçmek için Enter veya Space tuşuna basın",
  "chat.elicitation.nextQuestion": "Sonraki soru",
  "chat.elicitation.noAnswerProvided": "Yanıt verilmedi",
  "chat.elicitation.noQuestions": "Yanıtlanacak soru yok.",
  "chat.elicitation.planApproval.approve": "Onayla",
  "chat.elicitation.planApproval.approveDescription":
    "Plan modundan çık ve planı uygulamaya başla.",
  "chat.elicitation.previousQuestion": "Önceki soru",
  "chat.elicitation.review": "Gözden geçir",
  "chat.elicitation.submit": "Gönder",
  "chat.elicitation.title": "Girdi gerekiyor",
  "chat.empty.cliMenu": "CLI seç",
  "chat.empty.createWorkspace.error.createFailed":
    "Çalışma alanı oluşturulamadı.",
  "chat.empty.createWorkspace.error.required": "Çalışma alanı adı gerekli.",
  "chat.empty.createWorkspace.error.separator":
    "Çalışma alanı adı / veya \\ karakteri içeremez.",
  "chat.empty.createWorkspace.locationHint": "Konum: {path}",
  "chat.empty.createWorkspace.placeholder": "Çalışma alanı adı",
  "chat.empty.createWorkspace.title": "Çalışma alanı oluştur",
  "chat.empty.description":
    "{workspace} çalışma alanında yeni bir görev başlatın",
  "chat.empty.description.afterWorkspace": "",
  "chat.empty.description.beforeWorkspace": "Yeni bir görev başlatın:",
  "chat.empty.detachProject": "Geçerli projenin seçimini kaldır",
  "chat.empty.greeting.afternoon": "İyi günler! Gerisini bana bırakın.",
  "chat.empty.greeting.evening": "İyi akşamlar! Bugün harika iş çıkardınız.",
  "chat.empty.greeting.lateNight": "Geç oldu. Kendinize iyi bakmayı unutmayın.",
  "chat.empty.greeting.morning": "Günaydın! Nasıl yardımcı olabilirim?",
  "chat.empty.greeting.morningEarly":
    "Günaydın! Siz hazır olduğunuzda ben de hazırım.",
  "chat.empty.greeting.noon": "Öğle molası verelim mi?",
  "chat.empty.greeting.office": "Bugün hangi işleriniz var? Bana bırakın.",
  "chat.empty.home": "Ev dizini",
  "chat.empty.selectProject": "Proje seç",
  "chat.empty.title": "Sohbet başlat",
  "chat.empty.workOutsideProject": "Proje dışında çalış",
  "chat.empty.workspaceMenu": "Çalışma alanı seç",
  "chat.empty.workspaceSearchEmpty": "Eşleşen proje yok",
  "chat.empty.workspaceSearchPlaceholder": "Proje veya cihaz ara",
  "chat.emptyResult.description":
    "Bu görev, sohbet içeriği üretmeden sona erdi. Model yanıt vermeden önce durdurulmuş olabilir.",
  "chat.emptyResult.title": "Görüntülenecek çıktı yok",
  "chat.error.action.refreshQuota": "Kotayı yenile",
  "chat.error.action.relogin": "Yeniden oturum aç",
  "chat.error.action.retryLater": "Daha sonra yeniden dene",
  "chat.error.action.switchModel": "Modeli değiştir",
  "chat.error.collapseDetails": "Ayrıntıları gizle",
  "chat.error.connectionLost": "Ajanla bağlantı kesildi",
  "chat.error.copyFailed": "Hata ayrıntıları kopyalanamadı: {error}",
  "chat.error.copyFull": "Kopyala",
  "chat.error.copyFull.copied": "Tüm hata ayrıntıları kopyalandı",
  "chat.error.copyTraceId": "TraceID değerini kopyala",
  "chat.error.dismiss": "Hata iletisini kapat",
  "chat.error.expandDetails": "Ayrıntıları göster",
  "chat.error.feedback": "Sorun bildir",
  "chat.error.feedbackOpened":
    "Geri bildirim formu hata bağlamı eklenerek açıldı",
  "chat.error.modelSettings": "Model ayarları",
  "chat.error.noAvailableModel":
    "Kullanılabilir model yok. Planınızı yükseltin veya özel bir model ayarlayın.",
  "chat.error.processExited": "Ajan işlemi beklenmedik şekilde sonlandı",
  "chat.error.reloginProvider": "{provider} hesabında oturum aç",
  "chat.error.retry": "Yeniden dene",
  "chat.error.sendFailed": "Gönderilemedi. Daha sonra yeniden deneyin.",
  "chat.error.setModels": "Yapılandır",
  "chat.followup.addToQueue": "Sıraya ekle",
  "chat.followup.guideCurrent": "Devam eden görevi yönlendir",
  "chat.followup.sendNow": "Şimdi gönder",
  "chat.generateImage.action": "Görsel oluştur",
  "chat.generateImage.cost": "Maliyet {amount}",
  "chat.generateImage.costUnknown":
    "Maliyet bilinmiyor (bu sağlayıcı için fiyat tanımlı değil)",
  "chat.generateImage.count": "Görseller",
  "chat.generateImage.downgraded":
    'Yedek sağlayıcıya geçildi: "{provider}" (öndeki sağlayıcı başarısız oldu; toplam {tried} denendi).',
  "chat.generateImage.failed":
    "Görsel oluşturma başarısız. Günlüklere bakın veya sağlayıcınız için görsel oluşturma yeteneğini açın.",
  "chat.generateImage.imageReadFailed": "Görsel okunamadı",
  "chat.generateImage.promptLabel": "İstem",
  "chat.generateImage.promptPlaceholder":
    "İstediğiniz görseli tanımlayın. Ör. tuval üzerinde uyuklayan bir kedi, suluboya",
  "chat.generateImage.resultLabel": "Sonuç",
  "chat.generateImage.submit": "Oluştur",
  "chat.generateImage.success": "{count} görsel oluşturuldu. {cost}",
  "chat.goal.planModeBlocked":
    "Plan modunda hedef belirlenemez. Devam etmek için modu değiştirin.",
  "chat.goal.runningBlocked": "Hedefi mevcut görev bittikten sonra belirleyin.",
  "chat.goalBanner.label": "Hedef",
  "chat.goalVerification.cancelled": "Hedef doğrulaması kesintiye uğradı",
  "chat.goalVerification.checking": "Hedef doğrulanıyor",
  "chat.goalVerification.complete": "Hedefe ulaşıldı, görev sonlandırılıyor",
  "chat.goalVerification.incomplete": "Hedefe henüz ulaşılmadı, görev sürüyor",
  "chat.goalVerification.openSummary": "Özeti genişlet",
  "chat.highspeed.cardExpiredFallback":
    "Highspeed kartının süresi doldu. Bu turun geri kalanı önceki modelle devam edecek.",
  "chat.highspeed.expiresAt": "Highspeed kartının son geçerlilik saati: {time}",
  "chat.highspeed.generatedBy": "Highspeed tarafından üretildi",
  "chat.highspeed.label": "Highspeed",
  "chat.highspeed.modelLocked": "Highspeed etkinken model kilitlidir",
  "chat.highspeed.originalModel": "Önceki model: {model}",
  "chat.highspeed.remainingTime": "Kalan süre: {time}",
  "chat.highspeed.requestFailedFallback":
    "Highspeed geçici olarak kullanılamıyor. Bu turun geri kalanı önceki modelle devam edecek.",
  "chat.highspeed.savedDuration": "Yaklaşık {duration} kazanıldı",
  "chat.highspeed.share": "Bu hızlandırılmış çalıştırmayı paylaş",
  "chat.highspeed.shareAction": "Paylaş",
  "chat.highspeed.shareFailed": "Paylaşılamadı. Daha sonra tekrar deneyin.",
  "chat.highspeed.statusTag": "HighSpeed",
  "chat.highspeed.viewAction": "Görüntüle",
  "chat.history.duration.day": "g",
  "chat.history.duration.hour": "sa",
  "chat.history.duration.minute": "dk",
  "chat.history.duration.second": "sn",
  "chat.history.loadOlderMessages": "Önceki mesajları yükle",
  "chat.history.loadingOlderMessages": "Önceki mesajlar yükleniyor...",
  "chat.history.stopped": "Durduruldu",
  "chat.history.topicInterrupted": "Yeni bir mesaj nedeniyle kesildi",
  "chat.history.worked": "Çalıştı",
  "chat.history.workedFor": "{duration} boyunca çalıştı",
  "chat.history.workingFor": "Çalışıyor ({duration})",
  "chat.hooks.label": "Kancalar",
  "chat.hooks.source.plugin": "Eklenti",
  "chat.hooks.source.project": "Çalışma alanı",
  "chat.hooks.source.user": "Kullanıcı",
  "chat.hooks.state.blocked": "Engellendi",
  "chat.hooks.state.cancelled": "İptal edildi",
  "chat.hooks.state.completed": "Tamamlandı",
  "chat.hooks.state.failed": "Başarısız",
  "chat.hooks.state.running": "Çalışıyor",
  "chat.hooks.state.timedOut": "Zaman aşımına uğradı",
  "chat.interactionOrigin.subagent": "Alt ajan",
  "chat.interactionOrigin.subagent.named": "Alt ajan · {description}",
  "chat.interactionOrigin.subagent.title":
    "Alt ajandan gelen istek: {agentType}",
  "chat.interactionOrigin.subagent.titleNamed":
    "Alt ajandan gelen istek: {agentType} · {description}",
  "chat.loading.working": "Çalışıyor",
  "chat.longRunning.collapse": "Uzun süren işlemler panelini daralt",
  "chat.longRunning.elapsedMinutesSeconds":
    "{minutes} dakika {seconds} saniyedir çalışıyor",
  "chat.longRunning.elapsedSeconds": "{seconds} saniyedir çalışıyor",
  "chat.longRunning.expand": "Uzun süren işlemler panelini genişlet",
  "chat.mention.back": "Kategorilere dön",
  "chat.mention.category.empty": "Bahsedilebilecek öğe kategorisi yok",
  "chat.mention.category.files": "Dosyalar",
  "chat.mention.category.files.description":
    "Çalışma alanındaki dosyaları arayın ve bir dosyaya başvuru ekleyin",
  "chat.mention.category.files.searching":
    "Çalışma alanındaki dosyalarda “{query}” ifadesini ara",
  "chat.mention.category.loading": "Aranıyor...",
  "chat.mention.category.results": "{count} eşleşme",
  "chat.mention.emptyResults": "Bahsedilecek eşleşen öğe yok",
  "chat.mention.files.empty": "Eşleşen dosya yok",
  "chat.mention.files.title": "Dosyalar",
  "chat.mention.plugins.conflict":
    "Adı başka bir etkin eklentinin adıyla çakışıyor",
  "chat.mention.plugins.empty": "Başvurulabilecek eklenti yok",
  "chat.mention.plugins.title": "Eklentiler",
  "chat.mention.searchHint": "Eklenti, dosya veya sohbet aramak için yazın",
  "chat.mention.searching": "Filtreleniyor: {query}",
  "chat.mention.selectItem": "Düzenleyiciye eklenecek bir öğe seçin",
  "chat.mention.sessions.empty": "Eşleşen son oturum yok",
  "chat.mention.sessions.searchHint": "Son oturumları aramak için yazın",
  "chat.mention.sessions.title": "Oturumlar",
  "chat.mention.skills.empty": "Eşleşen beceri yok",
  "chat.mention.skills.searchHint": "Beceri aramak için yazın",
  "chat.mention.skills.title": "Beceriler",
  "chat.mention.subagents.empty": "Eşleşen ajan yok",
  "chat.mention.subagents.title": "Ajanlar",
  "chat.mention.title": "Bahset",
  "chat.mention.whiteboards.empty": "Eşleşen beyaz tahta yok",
  "chat.mention.whiteboards.strokeCount": "{count} kalem darbesi",
  "chat.mention.whiteboards.title": "Beyaz tahtalar",
  "chat.message.bodyPreview.loadFull": "Mesajın tamamını görüntüle",
  "chat.message.bodyPreview.loading": "Yükleniyor...",
  "chat.message.bodyPreview.notice":
    "Bu yanıt çok büyük. Yalnızca önizlemesi gösteriliyor ({previewBytes} / {fullBytes}).",
  "chat.message.bodyPreview.retry": "Yüklenemedi, tekrar dene",
  "chat.message.collapse": "Daralt",
  "chat.message.copy": "Kopyala",
  "chat.message.copy.copied": "Kopyalandı",
  "chat.message.copy.requiresFull":
    "Kopyalamadan önce mesajın tamamını yükleyin",
  "chat.message.dislike": "Beğenme",
  "chat.message.disliked": "Beğenmediniz",
  "chat.message.edit": "Düzenle",
  "chat.message.expand": "Genişlet",
  "chat.message.fork": "Dallandır",
  "chat.message.fork.derivedFrom": "Sohbetten dallandırıldı",
  "chat.message.fork.derivedFromMissing":
    "Eski bir sohbetten dallandırıldı (izleme bilgileri kayboldu)",
  "chat.message.fork.failed": "Oturum dallandırılamadı: {error}",
  "chat.message.fork.here": "Geçerli klasörde dallandır",
  "chat.message.fork.hereWorktree": "Geçerli çalışma ağacında dallandır",
  "chat.message.fork.noCheckpoint":
    "Dallandırma için denetim noktası bulunamadı",
  "chat.message.fork.parentMissing": "Kaynak sohbet artık mevcut değil",
  "chat.message.fork.targetMessageMissing": "Kaynak mesaj artık sohbette yok",
  "chat.message.fork.toWorktree": "Yeni bir çalışma ağacına dallandır",
  "chat.message.fork.toWorktreeHint": "Commit edilmemiş değişiklikleri içerir",
  "chat.message.fork.unavailable": "Görev tamamlandığında dallandırabilirsiniz",
  "chat.message.fork.unsupported":
    "Geçerli ajan henüz dallandırmayı desteklemiyor",
  "chat.message.fork.worktreeUnsupported": "Bu ajan sürümü desteklemiyor",
  "chat.message.forking": "Dallandırılıyor...",
  "chat.message.like": "Beğen",
  "chat.message.liked": "Beğendiniz",
  "chat.message.link.openInQuin": "Quin Work'te aç",
  "chat.message.mailbox.from": "{sessionId} oturumundan yeni mesaj",
  "chat.message.restore": "Geri yükle",
  "chat.message.retry": "Tekrar dene",
  "chat.message.sentByScheduledTask": "Zamanlanmış görev tarafından gönderildi",
  "chat.message.time.yesterday": "Dün {time}",
  "chat.message.toolSlice.loadMore": "Daha fazla araç çağrısı yükle",
  "chat.message.toolSlice.loading": "Yükleniyor...",
  "chat.message.toolSlice.notice":
    "Toplam {total} araç çağrısının {shown} tanesi gösteriliyor.",
  "chat.message.toolSlice.retry": "Yüklenemedi, tekrar dene",
  "chat.message.toolSnapshot.loadAll": "Tüm araç verilerini yükle",
  "chat.message.toolSnapshot.loading": "Yükleniyor...",
  "chat.message.toolSnapshot.notice":
    "Toplam {toolCount} araç çağrısı ({fullBytes}). Önizlemede {previewBytes} gösteriliyor.",
  "chat.message.toolSnapshot.retry": "Yüklenemedi, tekrar dene",
  "chat.message.turnSteer.guided": "Sohbet yönlendirildi",
  "chat.message.turnSteer.pending":
    "Devam eden görevi yönlendirmek için bekleniyor…",
  "chat.modelChange.switched": "Model değiştirildi: {from} → {to}",
  "chat.modelChange.using": "{model} kullanılıyor",
  "chat.modelChangeNotice.changed":
    "{fromModel} modelinden {toModel} modeline geçildi",
  "chat.modelSwitch.contextWindowGuard.compress": "Sıkıştır",
  "chat.modelSwitch.contextWindowGuard.description":
    "Bu sohbette {used} token kullanıldı. Bu miktar, {modelName} modelinde maksimum çıktı için yer ayrıldıktan sonra kalan {target} token bağlam sınırını aşıyor.\nÖnce mevcut modelle sohbeti sıkıştırın. Sıkıştırılmış bağlam sığarsa Quin model değiştirme işlemine devam eder.",
  "chat.modelSwitch.contextWindowGuard.runningBlocked":
    "Bu sohbetin kullandığı bağlam, hedef modelde maksimum çıktı için yer ayrıldıktan sonra kalan kapasiteyi aşıyor. Modeli değiştirmeden önce sohbeti sıkıştırmak gerekiyor. Mevcut görev hâlâ çalıştığı için bağlam şu anda sıkıştırılamıyor. Görevin bitmesini bekleyin, ardından modeli değiştirmeyi yeniden deneyin.",
  "chat.modelSwitch.contextWindowGuard.stillTooLarge":
    "Sıkıştırmadan sonra bile sohbetin kullandığı bağlam, hedef modelde maksimum çıktı için yer ayrıldıktan sonra kalan kapasiteyi aşıyor. Model değiştirme işlemi iptal edildi.",
  "chat.modelSwitch.contextWindowGuard.title":
    "Modeli değiştirmeden önce bağlamı sıkıştırın",
  "chat.officeSuggestions.closeDescription":
    "Önerileri Ayarlar'dan yeniden açabilirsiniz.",
  "chat.officeSuggestions.closeError":
    "Öneriler kapatılamadı. Lütfen yeniden deneyin.",
  "chat.officeSuggestions.closeTitle": "Görev önerileri kapatılsın mı?",
  "chat.officeSuggestions.refresh": "Daha fazla göster",
  "chat.officeSuggestions.saveError":
    "Öneri ayarları kaydedilemedi. Lütfen yeniden deneyin.",
  "chat.officeSuggestions.setting": "Proaktif görev önerileri",
  "chat.officeSuggestions.settingDescription":
    "Yalnızca Ofis modunda kullanılabilir.",
  "chat.pendingCommand.discarded":
    "CLI yeniden başlatılmadan önce gönderilen bir girdi sohbete ulaşmadı. Tekrar göndermek isteyip istemediğinizi onaylayın.",
  "chat.pendingCommand.dismiss": "Daha sonra",
  "chat.pendingCommand.resend": "Tekrar gönder",
  "chat.permission.allowAlways.description.command":
    "Aynı komut için tekrar sorma",
  "chat.permission.allowAlways.description.file":
    "Aynı dosya işlemi için tekrar sorma",
  "chat.permission.allowAlways.description.generic":
    "Aynı izin isteği için tekrar sorma",
  "chat.permission.allowAndSwitch": "İzin ver ve {mode} moduna geç",
  "chat.permission.allowCommand": "Bu komuta her zaman izin ver",
  "chat.permission.allowCommand.description":
    "Bu projede eşleşen komutlar için tekrar sorma",
  "chat.permission.allowForProject": "Bu projede her zaman izin ver",
  "chat.permission.allowForSession": "Bu oturum için izin ver",
  "chat.permission.allowOnce.description": "Yalnızca bu sefer izin ver",
  "chat.permission.approve": "İzin ver",
  "chat.permission.approveAlways": "Her zaman izin ver",
  "chat.permission.awaitingApproval": "Onay bekleniyor",
  "chat.permission.cua.allowForProject":
    "Bu projede Computer Use için her zaman izin ver",
  "chat.permission.cua.allowForProject.description":
    "Bu projedeki resmî Computer Use işlemleri için tekrar sorma",
  "chat.permission.deny": "Reddet",
  "chat.permission.denyAlways": "Her zaman reddet",
  "chat.permission.denyAlways.description.command":
    "Bundan sonra aynı komutu her zaman reddet",
  "chat.permission.denyAlways.description.file":
    "Bundan sonra aynı dosya işlemini her zaman reddet",
  "chat.permission.denyAlways.description.generic":
    "Bundan sonra aynı izin isteğini her zaman reddet",
  "chat.permission.denyOnce.description": "Şimdilik reddet",
  "chat.permission.feedback.ariaLabel":
    "İsteği reddederken modele verilecek isteğe bağlı geri bildirim",
  "chat.permission.feedback.placeholder":
    "Modele bunun yerine ne yapacağını söyleyin...",
  "chat.permission.fileChange.add": "Oluştur",
  "chat.permission.fileChange.addMany": "{count} dosya oluşturur",
  "chat.permission.fileChange.mixedMany": "{count} dosyayı güncelle",
  "chat.permission.fileChange.update": "Düzenle",
  "chat.permission.fileChange.updateMany": "{count} dosyayı günceller",
  "chat.permission.files": "Dosyalar",
  "chat.permission.fullAccess": "Tam erişim",
  "chat.permission.fullAccess.description":
    "Ajana tekrar onay istemeden tam erişim ver.",
  "chat.permission.keyboardHint":
    "Seçmek için Tab veya ok tuşlarını kullanın, ardından onaylamak için Enter tuşuna basın",
  "chat.permission.responseFailed": "Onay tamamlanamadı. Yeniden deneyin.",
  "chat.permission.scope.commandPrefix": "Komut ön eki",
  "chat.permission.scope.exactCommand": "Yalnızca bu komutun aynısı",
  "chat.permission.switchAction": "İzin ver ve şu moda geç:",
  "chat.permission.switchMode.placeholder": "Uygulama planı",
  "chat.permission.switchProjectHint":
    "Bu projedeki yeni oturumlar da bu modu kullanacak.",
  "chat.permission.title": "İzin gerekiyor",
  "chat.permission.workflow.allowForSession": "Bu oturumda her zaman izin ver",
  "chat.permission.workflow.allowForSession.adjusted":
    "Bu kez düzenlenen ayarlarla çalıştır. Sonraki iş akışları onay istenmeden kendi ayarlarıyla çalışır.",
  "chat.permission.workflow.allowForSession.description":
    "Bu oturumdaki iş akışları için tekrar sorma",
  "chat.permission.workflow.allowOnce.adjusted":
    "Düzenlenen ayarlarla bir kez çalıştır",
  "chat.permission.workflow.amend.title": "Bu iş akışı değiştirilsin mi?",
  "chat.permission.workflow.amends": "Değiştirilen çalıştırma",
  "chat.permission.workflow.amends.running": "hâlâ çalışıyor, durdurulacak",
  "chat.permission.workflow.amends.scriptUnchanged": "betik değişmedi",
  "chat.permission.workflow.hideScript": "Betiğin tamamını gizle",
  "chat.permission.workflow.hole.title": "Bu boşluk doldurulsun mu?",
  "chat.permission.workflow.holes.label": "Boşluklar",
  "chat.permission.workflow.holes.note":
    "İş akışı bir boşluğa geldiğinde duraklar ve ajan boşluğu doldurana kadar bekler.",
  "chat.permission.workflow.maxConcurrency":
    "Aynı anda en fazla {count} alt ajan",
  "chat.permission.workflow.refine": "Değişiklik öner",
  "chat.permission.workflow.refine.placeholder":
    "İş akışının nasıl değişmesi gerektiğini açıklayın…",
  "chat.permission.workflow.save.args": "Argümanlar",
  "chat.permission.workflow.save.args.default": "Varsayılan",
  "chat.permission.workflow.save.args.name": "Ad",
  "chat.permission.workflow.save.args.required": "Zorunlu",
  "chat.permission.workflow.save.args.requiredNo": "İsteğe bağlı",
  "chat.permission.workflow.save.args.requiredYes": "Zorunlu",
  "chat.permission.workflow.save.args.type": "Tür",
  "chat.permission.workflow.save.description": "Açıklama",
  "chat.permission.workflow.save.overwriteHint":
    "Bu konumda aynı ada sahip bir iş akışı zaten var. Kaydettiğinizde dosyanın tamamı değiştirilir.",
  "chat.permission.workflow.save.overwriteTitle":
    "Kayıtlı iş akışının üzerine yazılsın mı?",
  "chat.permission.workflow.save.path": "Dosya yolu",
  "chat.permission.workflow.save.title": "Bu iş akışı projeye kaydedilsin mi?",
  "chat.permission.workflow.save.whenToUse": "Ne zaman kullanılır",
  "chat.permission.workflow.saved.args": "Argümanlar",
  "chat.permission.workflow.saved.badge": "Kayıtlı iş akışı",
  "chat.permission.workflow.saved.scope.project": "proje",
  "chat.permission.workflow.settings.limit.lead": "Aynı anda en fazla",
  "chat.permission.workflow.settings.limit.none": "kendine ait sınırı yok",
  "chat.permission.workflow.settings.limit.trail": "alt ajan",
  "chat.permission.workflow.settings.model.lead":
    "Alt ajanların kullandığı model:",
  "chat.permission.workflow.settings.model.leadDefault":
    "Alt ajanların varsayılan olarak kullandığı model:",
  "chat.permission.workflow.settings.model.noCatalog":
    "Alt ajanlar oturum modelini kullanmaya devam eder",
  "chat.permission.workflow.settings.model.noCatalogDefault":
    "Alt ajanlar varsayılan olarak oturum modelini kullanmaya devam eder",
  "chat.permission.workflow.settings.model.noCatalogReason":
    "bu ajanın model kataloğu yok",
  "chat.permission.workflow.settings.reset": "Önerilen değere dön",
  "chat.permission.workflow.settings.was": "önceki değer: {value}",
  "chat.permission.workflow.showScript": "Betiğin tamamını göster",
  "chat.permission.workflow.subagentModel":
    "Alt ajanlar {model} modelini kullanır",
  "chat.permission.workflow.subagentModelDefault":
    "Alt ajanlar varsayılan olarak {model} modelini kullanır",
  "chat.permission.workflow.title": "Bu iş akışı çalıştırılsın mı?",
  "chat.placeholder.followUpAsk": "Ek değişiklikler isteyin",
  "chat.placeholder.followUpQueue":
    "Ek değişiklik isteklerini sıraya almak için yazmaya devam edin",
  "chat.placeholder.loading": "Görev başlatılıyor...",
  "chat.placeholder.newTask":
    "Quin'a istediğinizi sorun. Bağlam eklemek için @, komutlar veya yetenekler için / kullanın",
  "chat.placeholder.newTaskMobile": "Quin'a istediğinizi sorun…",
  "chat.plan.attachmentsBlocked":
    "/plan kısayolu şimdilik yalnızca metni destekler. Ekleri veya bağlamı kaldırıp tekrar deneyin.",
  "chat.plan.removeMarker": "Sonraki gönderim için Plan modunu kapat",
  "chat.planUsage.contextDetail": "{used} / {total}",
  "chat.planUsage.contextWindow": "Geçerli bağlam penceresi",
  "chat.planUsage.noPlan":
    "Bu hesap için etkin bir Coding Plan aboneliği bulunamadı. Bağlı hesabın aboneliği olduğunu doğrulayın.",
  "chat.planUsage.noQuotaLimits":
    "Coding Plan kotası bulunamadı. Bağlı hesapta etkin bir Coding Plan olduğunu doğrulayın.",
  "chat.planUsage.open": "Ayrıntılar",
  "chat.planUsage.promptPool": "5 saatlik istem havuzu",
  "chat.planUsage.promptReset": "Sıfırlama zamanı: {time}",
  "chat.planUsage.providerFallback": "Geçerli sağlayıcı",
  "chat.planUsage.title": "Plan kullanımı",
  "chat.planUsage.titleWithPlan": "{plan} planının kullanımı",
  "chat.planUsage.toolQuota": "Aylık MCP / araç kullanımı",
  "chat.planUsage.toolRemaining":
    "Kalan: {remaining} / {total} · sıfırlama zamanı: {time}",
  "chat.planUsage.toolUsed":
    "Kullanılan: {used} / {total} · sıfırlama zamanı: {time}",
  "chat.planUsage.weeklyQuota": "Haftalık kota",
  "chat.planUsage.weeklyReset": "Sıfırlama zamanı: {time}",
  "chat.plugins.browseMarketplace": "Eklenti mağazasına göz at",
  "chat.plugins.loadError":
    "Eklentiler yüklenemedi. Yeniden denemek için menüyü tekrar açın.",
  "chat.pptxElements.many": "{count} slayt öğesi",
  "chat.pptxElements.one": "1 slayt öğesi",
  "chat.pptxElements.previewFileMissing":
    "Başvurulan sunum artık mevcut değil.",
  "chat.pptxElements.previewPageMissing":
    "Slayt {pageNumber} artık yok. Bunun yerine sunum açıldı.",
  "chat.pptxElements.previewScopeUnavailable":
    "Bu sunum başvurusuna geçerli çalışma alanında erişilemiyor.",
  "chat.pptxElements.previewSourceChanged":
    "Sunum değişti. Slayt {pageNumber} açıldı ancak içeriği farklı olabilir.",
  "chat.pptxElements.remove": "Slayt öğesini kaldır",
  "chat.preparing": "Hazırlanıyor...",
  "chat.previewCards.audio": "Ses",
  "chat.previewCards.docx": "Belge · DOCX",
  "chat.previewCards.htmlWebsite": "Web sitesi · HTML",
  "chat.previewCards.markdown": "Belge · MD",
  "chat.previewCards.noOpenApps": "Uygulama bulunamadı",
  "chat.previewCards.openCard": "Aç: {title}",
  "chat.previewCards.openDefaultApp": "Varsayılan uygulamayla aç",
  "chat.previewCards.openExternal": "Tarayıcıda aç",
  "chat.previewCards.openExternalFailed": "Bu dosya tarayıcıda açılamadı",
  "chat.previewCards.pdf": "Belge · PDF",
  "chat.previewCards.pptx": "Sunu · PPTX",
  "chat.previewCards.text": "Metin · TXT",
  "chat.previewCards.video": "Video",
  "chat.previewCards.website": "Web sitesi",
  "chat.previewCards.xlsx": "Elektronik tablo · XLSX",
  "chat.promptEnhance.cancel": "İyileştirmeyi iptal et",
  "chat.promptEnhance.cancelDescription":
    "Devam eden istem iyileştirmesini iptal etmek için tekrar tıklayın.",
  "chat.promptEnhance.cancelled": "İstem iyileştirmesi iptal edildi",
  "chat.promptEnhance.description":
    "Geçerli taslağı seçili model ayarlarıyla iyileştirin.",
  "chat.promptEnhance.empty": "İyileştirmek için önce bir istem yazın",
  "chat.promptEnhance.error": "İstem iyileştirilemedi. Tekrar deneyin.",
  "chat.promptEnhance.errorWithDetail": "İstem iyileştirilemedi: {error}",
  "chat.promptEnhance.title": "İstemi iyileştir",
  "chat.promptEnhance.unsupported":
    "Seçili model şu anda doğrudan kullanılabilecek bir iyileştirme yapılandırması sunmuyor.",
  "chat.promptPolish.cancel": "İptal",
  "chat.promptPolish.disabled.empty":
    "İstemi iyileştirmeden önce bir talimat girin",
  "chat.promptPolish.disabled.structured":
    "İçerik, henüz desteklenmeyen yapılandırılmış öğeler içeriyor",
  "chat.promptPolish.disabled.template":
    "Şablon girdileri istem iyileştirmeyi desteklemiyor",
  "chat.promptPolish.failed.detail": "İstem iyileştirme başarısız: {detail}",
  "chat.promptPolish.failed.generic":
    "İstem iyileştirme başarısız. Özgün metin geri yüklendi. Doğrudan gönderebilirsiniz",
  "chat.promptPolish.loading": "İyileştiriliyor...",
  "chat.promptPolish.title": "İstemi iyileştir",
  "chat.promptPolish.undo": "Oluşturmayı geri al",
  "chat.queue.drag": "Sıralamayı değiştirmek için sürükleyin",
  "chat.queue.edit": "Düzenle",
  "chat.queue.editDraftConflict":
    "Kuyruktaki bir mesajı düzenlemeden önce geçerli taslağı gönderin veya temizleyin.",
  "chat.queue.editLockedByOther":
    "Başka bir pencerede veya cihazda düzenleniyor",
  "chat.queue.editRestoreFailed":
    "Kuyruktaki mesaj giriş alanına geri alınamadı. Tekrar deneyin.",
  "chat.queue.enqueue": "Mesajı sıraya al",
  "chat.queue.enqueue.description":
    "Mevcut taslağı sıraya alın. Geçerli yanıt tamamlandığında otomatik olarak gönderilir.",
  "chat.queue.paused.error": "Yanıt oluşturulamadığı için sıra duraklatıldı",
  "chat.queue.paused.generic": "Sıra duraklatıldı",
  "chat.queue.paused.stopped":
    "Geçerli yanıtı durdurduğunuz için sıra duraklatıldı",
  "chat.queue.releaseEdit": "Düzenleme kilidini kaldır",
  "chat.queue.remove": "Mesajı sıradan kaldır",
  "chat.queue.resume": "Devam et",
  "chat.queue.resume.description": "Mesajları sırayla göndermeye devam et",
  "chat.queue.runNow": "Şimdi çalıştır",
  "chat.queue.sendConfirm.clear": "Sırayı temizle",
  "chat.queue.sendConfirm.description":
    "Bir mesaj göndermek üzeresiniz. Daha önce sıraya alınan {count} mesaj temizlensin mi?",
  "chat.queue.sendConfirm.keep": "Mesajı gönder",
  "chat.queue.sendConfirm.title": "Mesaj gönderilsin mi?",
  "chat.queue.sendNow": "Yönlendir",
  "chat.queue.title": "Sıradaki mesajlar ({count})",
  "chat.queue.turnSteer.steering": "Sohbet yönlendiriliyor",
  "chat.quickTask.bugfix": "Hata düzeltme",
  "chat.quickTask.bugfix.prompt":
    "Projedeki mevcut hataları araştır ve düzelt.",
  "chat.quickTask.ppt": "PPT sunumu",
  "chat.quickTask.ppt.prompt": "Bir PPT sunumu hazırlamama yardım et.",
  "chat.quickTask.scheduled": "Zamanlanmış görev",
  "chat.quickTask.scheduled.prompt":
    "Belirlediğim saatte otomatik çalışan bir zamanlanmış görev oluştur.",
  "chat.quickTask.weeklyReport": "Haftalık rapor",
  "chat.quickTask.weeklyReport.prompt":
    "Bu haftanın ilerlemesini haftalık rapora dönüştür.",
  "chat.quota.action.refresh": "Kotayı yenile",
  "chat.quota.action.renew": "Yenile",
  "chat.quota.action.switchModel": "Modeli değiştir",
  "chat.quota.action.switchProvider": "Sağlayıcıyı değiştir",
  "chat.quota.action.upgrade": "Yükselt",
  "chat.quota.mcp.codingPlanRequired":
    'Quin MCP "{server}" için kota yok. Kullanmak için oturum açın veya Coding Plan aboneliği edinin.',
  "chat.quota.mcp.quotaExhausted":
    'Quin MCP "{server}" için bugünkü kota tükendi. Kota yarın sıfırlanacak.',
  "chat.quota.providerLimited":
    "Geçerli hesabın kotasına veya plan sınırına ulaşıldı. Devam etmek için planı yükseltin veya düzenleyin.",
  "chat.quota.startPlan.bucketActivityLow":
    "{model} için kalan kampanya kotası: {percent} ({remaining} token).",
  "chat.quota.startPlan.bucketDailyLow":
    "{model} için kalan günlük kota: {percent} ({remaining} token).",
  "chat.quota.startPlan.concurrentLimit":
    "Sistem meşgul. Modeli değiştirin, Coding Plan aboneliğine geçin veya daha sonra yeniden deneyin.",
  "chat.quota.startPlan.concurrentLimit.retryExhausted":
    "Sistem meşgul ve otomatik yeniden deneme sınırına ulaşıldı. Daha sonra yeniden deneyin veya Coding Plan aboneliğine geçin.",
  "chat.quota.startPlan.concurrentLimit.switchModel":
    "Geçerli model için eşzamanlı istek sınırına ulaşıldı. Geçerli göreve devam etmek için modeli değiştirin.",
  "chat.quota.startPlan.dailyExhausted":
    "Başlangıç Planı kotanız tükendi. Coding Plan aboneliğine geçin veya kotanın sıfırlanmasını bekleyin.",
  "chat.quota.startPlan.modelExhausted":
    "{model} için kullanılabilir kotanın tamamı tükendi. Başka bir modele veya Coding Plan aboneliğine geçin.",
  "chat.quota.startPlan.modelVeryLow":
    "{model} için kalan plan kotası: {percent} ({remaining} token).",
  "chat.readAloud.error.failed":
    "Sesli okuma başarısız. Ayarlarda bir model sağlayıcısında “konuşma sentezi” yeteneğinin açık olduğunu kontrol edin.",
  "chat.readAloud.error.playback":
    "Oynatma başarısız — kullanılabilir bir ses çıkış cihazı olmayabilir.",
  "chat.readAloud.error.tooLarge":
    "Sentezlenen ses çok büyük; daha kısa parçalar hâlinde okuyun.",
  "chat.readAloud.error.tooLong":
    "Bu parça bir seferde okunamayacak kadar uzun; daha kısa parçalar hâlinde okuyun.",
  "chat.readAloud.progress": "Parça {index}/{count}",
  "chat.readAloud.start": "Sesli oku",
  "chat.readAloud.stop": "Okumayı durdur",
  "chat.reasoning.durationFewSeconds": "birkaç saniye",
  "chat.reasoning.durationSeconds": "{seconds} saniye",
  "chat.reasoning.thinking": "Düşünüyor",
  "chat.reasoning.thought": "Düşündü",
  "chat.remoteGenerating": "Başka bir cihaz mesaj gönderiyor...",
  "chat.rewind.conflictConfirm":
    "Bu dosyalar bu turun dışında değiştirildi. Zorla geri almak çakışmalara yol açabilir:\n\n{paths}",
  "chat.row.unreadable":
    "Bu mesaj Quin Work'ün daha yeni bir sürümünden geliyor ve burada gösterilemiyor.",
  "chat.runtimeExit.dismiss": "Kapat",
  "chat.runtimeExit.generic":
    "Arka plandaki çalışma ortamı beklenmedik şekilde kapandı. Çalışan görevler ve alt ajanlar kesintiye uğradı.",
  "chat.runtimeExit.outOfMemory":
    "Sistemde bellek kalmadığı için arka plandaki çalışma ortamı beklenmedik şekilde kapandı. Başka bir program çok fazla bellek kullanıyor olabilir. Çalışan görevler ve alt ajanlar kesintiye uğradı.",
  "chat.scrollToBottom": "En alta kaydır",
  "chat.selections.addToTask": "Sohbete ekle",
  "chat.selections.askInSideChat": "Yan sohbete ekle",
  "chat.selections.comment": "Açıklama ekle",
  "chat.selections.count": "{count} açıklama",
  "chat.selections.file": "{name} · Seçim",
  "chat.selections.limit.single":
    "Bir açıklamada en fazla 8.000 karakter alıntılanabilir.",
  "chat.selections.limit.total":
    "Açıklamalarda toplam en fazla 16.000 karakter alıntılanabilir.",
  "chat.selections.mixedCount": "{count} seçim",
  "chat.selections.previewSideBlocked":
    "Önce ana görevdeki veya yan sohbetteki bekleyen istekleri sonuçlandırın.",
  "chat.selections.previewSideUnavailable":
    "Yan sohbetleri destekleyen, düzenlenebilir bir ana görev kullanın.",
  "chat.selections.remove": "Açıklamayı sil",
  "chat.selections.sideBlocked":
    "Başka bir seçim eklemeden önce yan sohbetteki isteği sonuçlandırın.",
  "chat.selections.type.assistant": "Asistan mesajı",
  "chat.selections.type.reasoning": "Akıl yürütme",
  "chat.selections.type.tool": "Araç sonucu",
  "chat.selections.type.user": "Kullanıcı mesajı",
  "chat.send": "Gönder",
  "chat.send.description": "Mevcut metni ve ekleri gönderin.",
  "chat.slash.app.side.description": "Yeni bir yan sohbet aç",
  "chat.slash.builtin.compact.description": "Geçerli konuşmayı isteğe bağlı talimatlarla sıkıştırır.",
  "chat.slash.builtin.dwf.description": "Dinamik iş akışı çalıştırmalarını listeler, iptal eder veya sürdürür.",
  "chat.slash.builtin.effort.description": "Geçerli oturumun akıl yürütme düzeyini gösterir veya değiştirir.",
  "chat.slash.builtin.expert.description": "Uzman iş akışını çalıştırır veya yönetir.",
  "chat.slash.builtin.fork.description": "Çalışma alanı denetim noktasından yeni bir oturum çatallar.",
  "chat.slash.builtin.goal.description": "Geçerli oturum hedefini gösterir veya ayarlar.",
  "chat.slash.builtin.help.description": "Bu eğik çizgi komutunun yardımını gösterir.",
  "chat.slash.builtin.init.description": "Çalışma alanı AGENTS.md talimatlarını oluşturur veya günceller.",
  "chat.slash.builtin.locale.description": "Arayüz dilini gösterir veya değiştirir.",
  "chat.slash.builtin.login.description": "Bir Coding Plan sağlayıcısı kurar.",
  "chat.slash.builtin.logout.description": "Paylaşılan Z.ai oturum açma bilgilerini kaldırır.",
  "chat.slash.builtin.mcp.description": "Yapılandırılmış MCP sunucularını gösterir veya yönetir.",
  "chat.slash.builtin.mode.description": "Geçerli izin modunu gösterir veya değiştirir.",
  "chat.slash.builtin.model.description": "Geçerli oturum modelini gösterir veya değiştirir.",
  "chat.slash.builtin.new.description": "TUI'de yeni bir oturum başlatır.",
  "chat.slash.builtin.plan.description": "Plan moduna geçer ve isteğe bağlı olarak bir görev gönderir.",
  "chat.slash.builtin.plugins.description": "Eklenti yöneticisini açar.",
  "chat.slash.builtin.resume.description": "Kaydedilmiş bir oturumu sürdürür.",
  "chat.slash.builtin.rewind.description": "Çalışma alanı denetim noktalarını inceler veya geri yükler.",
  "chat.slash.builtin.skill.description": "Becerileri listeler veya sonraki istemin birini yüklemesini zorlar.",
  "chat.slash.builtin.workflow.description": "Bir görev için dinamik iş akışı tasarlar ve başlatır.",
  "chat.slash.commands.title": "Komutlar",
  "chat.slash.emptyResults": "Eşleşen eğik çizgi komutu yok",
  "chat.slash.emptyUnavailable":
    "Geçerli Quin Agent oturumu için eğik çizgi komutu yayımlanmadı",
  "chat.slash.searchHint": "Komut, beceri veya ajan aramak için yazın",
  "chat.slash.skills.empty": "Eşleşen beceri yok",
  "chat.slash.skills.title": "Beceriler",
  "chat.slash.subagents.empty": "Eşleşen ajan yok",
  "chat.slash.subagents.title": "Ajanlar",
  "chat.slash.title": "Komutlar ve yetenekler",
  "chat.statusPanel.agents": "Ajanlar",
  "chat.statusPanel.branch": "Dal",
  "chat.statusPanel.changes": "Değişiklikler",
  "chat.statusPanel.clean": "Temiz",
  "chat.statusPanel.commitPush": "Commit / Push",
  "chat.statusPanel.endedAgents": "Sonlananlar",
  "chat.statusPanel.endedWorkflows": "Sonlanan iş akışları",
  "chat.statusPanel.environment": "Git araçları",
  "chat.statusPanel.goal": "Hedef",
  "chat.statusPanel.openPlan": "Planı aç: {title}",
  "chat.statusPanel.planFallback": "Plan",
  "chat.statusPanel.runningAgentsValue": "{count} çalışıyor",
  "chat.statusPanel.runningAgentsValuePlural": "{count} çalışıyor",
  "chat.statusPanel.runningStatusValue": "{count} arka planda",
  "chat.statusPanel.runningStatusValuePlural": "{count} arka planda",
  "chat.statusPanel.runningStop": "Durdur",
  "chat.statusPanel.sessionPlans": "Planlar",
  "chat.statusPanel.terminals": "Terminaller",
  "chat.statusPanel.todo": "İlerleme",
  "chat.statusPanel.todoCompletedExpanded": "{count} tamamlananı gizle",
  "chat.statusPanel.todoCompletedFold": "{count} tamamlandı",
  "chat.statusPanel.todoEarlierFold": "{count} önceki",
  "chat.statusPanel.todoLaterFold": "{count} sonraki",
  "chat.statusPanel.todoWaitingExpanded": "{count} bekleyeni gizle",
  "chat.statusPanel.todoWaitingFold": "{count} bekliyor",
  "chat.statusPanel.workflows": "İş akışları",
  "chat.statusPanel.workflowsLive": "{count} çalışıyor",
  "chat.stop": "Durdur",
  "chat.stop.description":
    "Yalnızca mevcut yanıtı durdurun. Siz devam ettirene kadar sıradaki mesajlar beklemede kalır.",
  "chat.stop.short": "Durdur",
  "chat.summaryGroup.change.completed.label": "Değiştirildi",
  "chat.summaryGroup.change.completed.one": "{count} dosya değiştirildi",
  "chat.summaryGroup.change.completed.other": "{count} dosya değiştirildi",
  "chat.summaryGroup.change.label": "Değiştiriliyor",
  "chat.summaryGroup.change.one": "{count} dosya değiştiriliyor",
  "chat.summaryGroup.change.other": "{count} dosya değiştiriliyor",
  "chat.summaryGroup.explore.completed.one": "{count} öğe incelendi",
  "chat.summaryGroup.explore.completed.other": "{count} öğe incelendi",
  "chat.summaryGroup.explore.one": "{count} öğe inceleniyor",
  "chat.summaryGroup.explore.other": "{count} öğe inceleniyor",
  "chat.summaryGroup.reasoning": "Akıl yürütme",
  "chat.summaryGroup.run.completed.one": "{count} komut çalıştırıldı",
  "chat.summaryGroup.run.completed.other": "{count} komut çalıştırıldı",
  "chat.summaryGroup.run.one": "{count} komut çalıştırılıyor",
  "chat.summaryGroup.run.other": "{count} komut çalıştırılıyor",
  "chat.summaryGroup.separator": ", ",
  "chat.summaryGroup.unresolved.completed.one":
    "{count} kez değiştirildi (yol bilinmiyor)",
  "chat.summaryGroup.unresolved.completed.other":
    "{count} kez değiştirildi (yol bilinmiyor)",
  "chat.summaryGroup.unresolved.one":
    "{count} kez değiştiriliyor (yol bilinmiyor)",
  "chat.summaryGroup.unresolved.other":
    "{count} kez değiştiriliyor (yol bilinmiyor)",
  "chat.summaryPanel.displayMode": "Durum paneli görünüm modu",
  "chat.summaryPanel.displayModeAuto": "Otomatik genişlet",
  "chat.summaryPanel.displayModeCollapsed": "Her zaman daralt",
  "chat.summaryPanel.displayModeExpanded": "Her zaman genişlet",
  "chat.summaryPanel.duration.hours": "sa",
  "chat.summaryPanel.duration.minutes": "dk",
  "chat.summaryPanel.duration.seconds": "sn",
  "chat.summaryPanel.goalIterationValue": "Yineleme {count}",
  "chat.summaryPanel.openRunningSubagentSession": "Alt ajan oturumunu aç",
  "chat.summaryPanel.runningBackgroundTasks": "Çalışan arka plan görevleri",
  "chat.summaryPanel.runningBackgroundTasksMiniValue": "{count} arka plan",
  "chat.summaryPanel.runningBackgroundTasksMiniValuePlural":
    "{count} arka plan",
  "chat.summaryPanel.showMini": "Kapsüle daralt",
  "chat.summaryPanel.showPanel": "Durumu genişlet",
  "chat.summaryPanel.stopRunningBackgroundTask":
    "Çalışan arka plan görevini durdur",
  "chat.summaryPanel.title": "Durum",
  "chat.summaryPanel.todoGoalIterationGroup": "Yineleme {count}",
  "chat.summaryPanel.todoSessionGroup": "Oturum",
  "chat.target.clear": "Hedefi temizle",
  "chat.target.pause": "Duraklat",
  "chat.target.resume": "Sürdür",
  "chat.target.status.active": "Etkin",
  "chat.target.status.budget_limited": "Bütçeyle sınırlı",
  "chat.target.status.complete": "Tamamlandı",
  "chat.target.status.paused": "Duraklatıldı",
  "chat.target.title": "Hedef",
  "chat.toolCall.agent.backgroundActivity": "Etkinlik",
  "chat.toolCall.agent.backgroundActivityReceived": "Alt ajan çıktısı alındı",
  "chat.toolCall.agent.backgroundActivityRunningWaiting":
    "Arka planda çalışıyor, çıktı bekleniyor",
  "chat.toolCall.agent.backgroundActivityStreaming":
    "Arka planda çalışıyor, çıktı eşitleniyor",
  "chat.toolCall.agent.backgroundActivityWaiting":
    "Alt ajan çıktısı bekleniyor",
  "chat.toolCall.agent.backgroundLaunch": "Başlat",
  "chat.toolCall.agent.backgroundLaunchFailed": "Başlatılamadı",
  "chat.toolCall.agent.backgroundLaunched": "Başlatıldı",
  "chat.toolCall.agent.backgroundLaunching": "Başlatılıyor",
  "chat.toolCall.agent.backgroundProcess": "Arka plandaki ajan işlemi",
  "chat.toolCall.agent.fallback": "Alt ajan",
  "chat.toolCall.agent.label": "Alt ajan",
  "chat.toolCall.agent.openInSidePane": "Yan bölmede aç",
  "chat.toolCall.agent.output": "Alt ajan çıktısı",
  "chat.toolCall.agent.output.empty": "Henüz çıktı yok",
  "chat.toolCall.agent.output.error": "Eşitleme başarısız: {error}",
  "chat.toolCall.agent.output.hiddenRows":
    "Önceki {count} satır gösterilmiyor. Çıktının tamamı için bölünmüş görünümü açın.",
  "chat.toolCall.agent.output.recentRows":
    "Son {visible} satır / toplam {total} satır",
  "chat.toolCall.agent.output.syncing": "Eşitleniyor",
  "chat.toolCall.agent.outputFile": "Çıktı dosyası",
  "chat.toolCall.agent.prompt": "İstem",
  "chat.toolCall.agent.thought": "Alt ajanın düşüncesi",
  "chat.toolCall.changesGroup.file.one": "{count} dosya",
  "chat.toolCall.changesGroup.file.other": "{count} dosya",
  "chat.toolCall.changesGroup.label": "Değişiklikler",
  "chat.toolCall.changesGroup.tool.one": "{count} araç",
  "chat.toolCall.changesGroup.tool.other": "{count} araç",
  "chat.toolCall.childCount": "{count} alt araç",
  "chat.toolCall.collapseDetails": "Araç ayrıntılarını gizle",
  "chat.toolCall.copyError": "Kopyala",
  "chat.toolCall.copyError.copied": "Kopyalandı",
  "chat.toolCall.cua.appName": "Computer Use",
  "chat.toolCall.cua.clickElement": "#{index} numaralı öğeye tıkla",
  "chat.toolCall.cua.clickElementFailed": "#{index} numaralı öğeye tıklanamadı",
  "chat.toolCall.cua.clickTarget": "{target} hedefine tıkla",
  "chat.toolCall.cua.clickTargetFailed": "{target} hedefine tıklanamadı",
  "chat.toolCall.cua.default": "Computer Use özelliğini kullan",
  "chat.toolCall.cua.details.accessIncomplete": "Computer Use izinleri eksik",
  "chat.toolCall.cua.details.accessReady": "Computer Use hazır",
  "chat.toolCall.cua.details.accessibility": "Erişilebilirlik",
  "chat.toolCall.cua.details.action": "Eylem",
  "chat.toolCall.cua.details.active": "Etkin",
  "chat.toolCall.cua.details.app": "Uygulama",
  "chat.toolCall.cua.details.appList": "Uygulama listesi",
  "chat.toolCall.cua.details.appsFound": "Çalışan {count} uygulama bulundu",
  "chat.toolCall.cua.details.automation": "Otomasyon",
  "chat.toolCall.cua.details.backend": "Bağlantı",
  "chat.toolCall.cua.details.bounds": "Sınırların uygulanması",
  "chat.toolCall.cua.details.changeCounts":
    "{added} öğe eklendi, {removed} öğe kaldırıldı",
  "chat.toolCall.cua.details.changes": "Arayüz değişiklikleri",
  "chat.toolCall.cua.details.clamped": "Ekran sınırlarıyla kısıtlandı",
  "chat.toolCall.cua.details.completed": "Eylem tamamlandı",
  "chat.toolCall.cua.details.coordinateTarget": "Koordinat: {x}, {y}",
  "chat.toolCall.cua.details.denied": "İzin verilmedi",
  "chat.toolCall.cua.details.dimensions": "Boyutlar",
  "chat.toolCall.cua.details.duration": "Bekleme süresi",
  "chat.toolCall.cua.details.elementStale": "Öğe artık geçerli değil",
  "chat.toolCall.cua.details.elementStaleAction":
    "Uygulama arayüzünü yeniden okuyun, ardından güncel arayüzden hedef öğeyi seçin.",
  "chat.toolCall.cua.details.elementStaleReason":
    "Arayüz değişti ve önceki öğe artık kullanılamıyor.",
  "chat.toolCall.cua.details.elementTarget": "#{index} numaralı arayüz öğesi",
  "chat.toolCall.cua.details.environment": "Ortam",
  "chat.toolCall.cua.details.failed": "Eylem başarısız oldu",
  "chat.toolCall.cua.details.failureReason": "Hata nedeni",
  "chat.toolCall.cua.details.focus": "Odak",
  "chat.toolCall.cua.details.focused": "Odakta",
  "chat.toolCall.cua.details.format": "Biçim",
  "chat.toolCall.cua.details.fullScreen": "Tam ekran",
  "chat.toolCall.cua.details.granted": "İzin verildi",
  "chat.toolCall.cua.details.inputPermission": "Girdi denetimi",
  "chat.toolCall.cua.details.keyPressed": "Kısayol gönderildi",
  "chat.toolCall.cua.details.mainWindow": "Ana pencere",
  "chat.toolCall.cua.details.noApps": "Çalışan uygulama bulunamadı",
  "chat.toolCall.cua.details.noWindows": "Pencere bulunamadı",
  "chat.toolCall.cua.details.observed": "Uygulama arayüzü okundu",
  "chat.toolCall.cua.details.openScreenshot":
    "Ekran görüntüsünün önizlemesini aç",
  "chat.toolCall.cua.details.opened": "Hedef açıldı",
  "chat.toolCall.cua.details.operation": "İşlem",
  "chat.toolCall.cua.details.permissionOwner": "İzin sahibi",
  "chat.toolCall.cua.details.permissions": "İzin durumu",
  "chat.toolCall.cua.details.platform": "Platform",
  "chat.toolCall.cua.details.raw": "Ham verileri görüntüle",
  "chat.toolCall.cua.details.rawInput": "Ham girdi",
  "chat.toolCall.cua.details.rawOutput": "Ham çıktı",
  "chat.toolCall.cua.details.region": "Kaynak bölge",
  "chat.toolCall.cua.details.result": "Sonuç",
  "chat.toolCall.cua.details.scope": "Kapsam",
  "chat.toolCall.cua.details.screenRecording": "Ekran kaydı",
  "chat.toolCall.cua.details.screenshot": "Ekran görüntüsü",
  "chat.toolCall.cua.details.screenshotCaptured": "Ekran görüntüsü alındı",
  "chat.toolCall.cua.details.screenshotUnavailable":
    "Ekran görüntüsü verileri kullanılamıyor",
  "chat.toolCall.cua.details.state": "Döndürülen arayüz durumu",
  "chat.toolCall.cua.details.stateId": "Durum kimliği",
  "chat.toolCall.cua.details.suggestedAction": "Önerilen işlem",
  "chat.toolCall.cua.details.target": "Hedef",
  "chat.toolCall.cua.details.typed": "{count} karakter yazıldı",
  "chat.toolCall.cua.details.unknown": "Bilinmiyor",
  "chat.toolCall.cua.details.untitledWindow": "Başlıksız pencere",
  "chat.toolCall.cua.details.value": "Değer",
  "chat.toolCall.cua.details.waited": "{duration} saniye beklendi",
  "chat.toolCall.cua.details.window": "Pencere",
  "chat.toolCall.cua.details.windowList": "Pencere listesi",
  "chat.toolCall.cua.details.windowsFound": "{count} pencere bulundu",
  "chat.toolCall.cua.details.zoomPreview": "Büyütülmüş önizleme",
  "chat.toolCall.cua.details.zoomUnavailable":
    "Büyütülmüş görüntünün verileri kullanılamıyor",
  "chat.toolCall.cua.details.zoomed": "Ekran bölgesi büyütüldü",
  "chat.toolCall.cua.doubleClick": "Çift tıkla",
  "chat.toolCall.cua.drag": "Sürükle",
  "chat.toolCall.cua.elementTarget": "#{index} numaralı öğe",
  "chat.toolCall.cua.getAppState": "Uygulama arayüzünü oku",
  "chat.toolCall.cua.group.completedLabel": "Bilgisayar denetimi",
  "chat.toolCall.cua.group.event.one": "{count} olay",
  "chat.toolCall.cua.group.event.other": "{count} olay",
  "chat.toolCall.cua.group.message.one": "{count} mesaj",
  "chat.toolCall.cua.group.message.other": "{count} mesaj",
  "chat.toolCall.cua.holdKey": "Tuşu basılı tut",
  "chat.toolCall.cua.key": "Tuşa bas",
  "chat.toolCall.cua.leftClick": "Tıkla",
  "chat.toolCall.cua.listApps": "Çalışan uygulamaları listele",
  "chat.toolCall.cua.listNamedWindows": "{app} pencerelerini listele",
  "chat.toolCall.cua.listWindows": "Uygulama pencerelerini listele",
  "chat.toolCall.cua.listWindowsCount": "{count} pencere",
  "chat.toolCall.cua.middleClick": "Orta tuşla tıkla",
  "chat.toolCall.cua.mouseMove": "İşaretçiyi hareket ettir",
  "chat.toolCall.cua.openApplication": "Uygulamayı aç",
  "chat.toolCall.cua.openNamedApplication": "{app} uygulamasını aç",
  "chat.toolCall.cua.openTarget": "“{target}” klasörünü aç",
  "chat.toolCall.cua.performAction": "Arayüz işlemini gerçekleştir",
  "chat.toolCall.cua.pressKey": "{key} tuşuna bas",
  "chat.toolCall.cua.pressKeyAction": "Bas",
  "chat.toolCall.cua.readClipboard": "Panoyu oku",
  "chat.toolCall.cua.readNamedApp": "{app} arayüzünü oku",
  "chat.toolCall.cua.requestAccess": "Computer Use erişimini kontrol et",
  "chat.toolCall.cua.rightClick": "Sağ tıkla",
  "chat.toolCall.cua.screenshot": "Tüm ekranın görüntüsünü al",
  "chat.toolCall.cua.scroll": "Kaydır",
  "chat.toolCall.cua.seconds": "{duration} saniye",
  "chat.toolCall.cua.selectText": "Metin seç",
  "chat.toolCall.cua.setValue": "Değer gir",
  "chat.toolCall.cua.stop": "Bilgisayar denetimini durdur",
  "chat.toolCall.cua.tripleClick": "Üç kez tıkla",
  "chat.toolCall.cua.type": "Metin yaz",
  "chat.toolCall.cua.typeText": "“{text}” metnini yaz",
  "chat.toolCall.cua.wait": "Arayüzün yanıt vermesini bekle",
  "chat.toolCall.cua.waitDuration": "{duration} saniye bekle",
  "chat.toolCall.cua.writeClipboard": "Panoya yaz",
  "chat.toolCall.cua.zoom": "Ekran bölgesini yakınlaştır",
  "chat.toolCall.edit.deleted": "Silindi",
  "chat.toolCall.edit.deleting": "Siliniyor",
  "chat.toolCall.edit.edited": "Düzenlendi",
  "chat.toolCall.edit.editing": "Düzenleniyor",
  "chat.toolCall.edit.multipleFiles": "{count} dosya",
  "chat.toolCall.edit.updated": "Güncellendi",
  "chat.toolCall.edit.updating": "Güncelleniyor",
  "chat.toolCall.edit.writing": "Yazılıyor",
  "chat.toolCall.edit.wrote": "Yazıldı",
  "chat.toolCall.execute.collapseCommand": "Daralt",
  "chat.toolCall.execute.conciseCompleted": "Bir komut çalıştırıldı",
  "chat.toolCall.execute.execute": "Çalıştır",
  "chat.toolCall.execute.expandCommand": "Komutun tamamını göster",
  "chat.toolCall.execute.noOutput": "Çıktı yok.",
  "chat.toolCall.execute.ran": "Çalıştırıldı",
  "chat.toolCall.execute.running": "Çalışıyor",
  "chat.toolCall.execute.terminal": "Terminal",
  "chat.toolCall.executeGroup.command.one": "{count} komut",
  "chat.toolCall.executeGroup.command.other": "{count} komut",
  "chat.toolCall.executeGroup.failed": "{count} başarısız",
  "chat.toolCall.executeGroup.label": "Terminal",
  "chat.toolCall.executeGroup.stopped": "{count} durduruldu",
  "chat.toolCall.expandDetails": "Araç ayrıntılarını göster",
  "chat.toolCall.explore.bucket.file.one": "dosya",
  "chat.toolCall.explore.bucket.file.other": "dosya",
  "chat.toolCall.explore.bucket.items": "öğe",
  "chat.toolCall.explore.bucket.list.one": "liste",
  "chat.toolCall.explore.bucket.list.other": "liste",
  "chat.toolCall.explore.bucket.search.one": "arama",
  "chat.toolCall.explore.bucket.search.other": "arama",
  "chat.toolCall.explore.emptySummary": "0 dosya",
  "chat.toolCall.explore.label": "İncele",
  "chat.toolCall.fallback.copyFailed": "Kopyalanamadı. Lütfen tekrar deneyin.",
  "chat.toolCall.fallback.noParameters": "Parametre yok",
  "chat.toolCall.goal.label": "Hedef",
  "chat.toolCall.kind.delete": "Sil",
  "chat.toolCall.kind.edit": "Düzenle",
  "chat.toolCall.kind.message": "Mesaj",
  "chat.toolCall.kind.nodeRepl": "Node.js",
  "chat.toolCall.kind.read": "Oku",
  "chat.toolCall.kind.response": "Yanıt",
  "chat.toolCall.kind.search": "Ara",
  "chat.toolCall.kind.sessionContext": "Oturum bağlamı",
  "chat.toolCall.kind.skill": "Beceri",
  "chat.toolCall.kind.taskOutput": "Görev çıktısı",
  "chat.toolCall.kind.taskStop": "Görevi durdur",
  "chat.toolCall.kind.terminal": "Terminal",
  "chat.toolCall.kind.todo": "Yapılacaklar",
  "chat.toolCall.kind.write": "Yaz",
  "chat.toolCall.loading": "Yükleniyor...",
  "chat.toolCall.mcp.callDetails": "Çağrı ayrıntılarını göster",
  "chat.toolCall.mcp.copyResult": "Sonucu kopyala",
  "chat.toolCall.mcp.description": "Açıklama",
  "chat.toolCall.mcp.parameters": "Parametreler",
  "chat.toolCall.mcp.result": "Sonuç",
  "chat.toolCall.mcp.wrapLines": "Satır kaydırmayı aç/kapat",
  "chat.toolCall.nodeRepl.completed": "Tamamlandı",
  "chat.toolCall.nodeRepl.configureFailed": "Çalışma dizini yapılandırılamadı",
  "chat.toolCall.nodeRepl.configured": "Çalışma dizini yapılandırıldı",
  "chat.toolCall.nodeRepl.configuring": "Çalışma dizini yapılandırılıyor",
  "chat.toolCall.nodeRepl.copyDetails": "Çalıştırma ayrıntılarını kopyala",
  "chat.toolCall.nodeRepl.copyResult": "Sonucu kopyala",
  "chat.toolCall.nodeRepl.denied": "İşlem gerçekleştirilmedi",
  "chat.toolCall.nodeRepl.detailContent": "Çalıştırma ayrıntıları",
  "chat.toolCall.nodeRepl.details": "Çalıştırma ayrıntılarını göster",
  "chat.toolCall.nodeRepl.failed": "İşlem başarısız oldu",
  "chat.toolCall.nodeRepl.finished": "İşlem tamamlandı",
  "chat.toolCall.nodeRepl.fullResult": "Sonucun tamamı kaydedildi ({size})",
  "chat.toolCall.nodeRepl.noResult": "Gösterilecek sonuç yok.",
  "chat.toolCall.nodeRepl.openFullResult": "Sonucun tamamını göster",
  "chat.toolCall.nodeRepl.processing": "Çalışıyor",
  "chat.toolCall.nodeRepl.reset": "Çalıştırma ortamı sıfırlandı",
  "chat.toolCall.nodeRepl.resetFailed": "Çalıştırma ortamı sıfırlanamadı",
  "chat.toolCall.nodeRepl.resetting": "Çalıştırma ortamı sıfırlanıyor",
  "chat.toolCall.nodeRepl.result": "Sonuç",
  "chat.toolCall.nodeRepl.resultImage": "Sonuç görseli",
  "chat.toolCall.nodeRepl.stopped": "İşlem durduruldu",
  "chat.toolCall.nodeRepl.technicalDetails": "Teknik ayrıntılar",
  "chat.toolCall.nodeRepl.wrapLines": "Satır kaydırmayı aç/kapat",
  "chat.toolCall.planFile": "Plan dosyası",
  "chat.toolCall.read.read": "Okundu",
  "chat.toolCall.read.reading": "Okunuyor",
  "chat.toolCall.respondToCoordinator.completed": "Tamamlandı",
  "chat.toolCall.respondToCoordinator.denied": "Yanıt reddedildi",
  "chat.toolCall.respondToCoordinator.failed": "Yanıt gönderilemedi",
  "chat.toolCall.respondToCoordinator.queued": "Yanıt sıraya alındı",
  "chat.toolCall.respondToCoordinator.replying": "Yanıt veriliyor",
  "chat.toolCall.respondToCoordinator.stopped": "Yanıt durduruldu",
  "chat.toolCall.result": "Sonuç",
  "chat.toolCall.search.find": "Bul",
  "chat.toolCall.search.findWithQuery": "Bul: {query}",
  "chat.toolCall.search.list": "Listele",
  "chat.toolCall.search.listIn": "{cwd} dizininde listele",
  "chat.toolCall.search.searched": "Arama tamamlandı",
  "chat.toolCall.search.searching": "Aranıyor",
  "chat.toolCall.sendMessage.denied": "Gönderme isteği reddedildi",
  "chat.toolCall.sendMessage.failed": "Mesaj gönderilemedi",
  "chat.toolCall.sendMessage.message": "Mesaj",
  "chat.toolCall.sendMessage.sending": "Gönderiliyor",
  "chat.toolCall.sendMessage.sent": "Gönderildi",
  "chat.toolCall.sendMessage.stopped": "Gönderme durduruldu",
  "chat.toolCall.sendMessage.summary": "Özet",
  "chat.toolCall.sendMessage.target": "Hedef alt ajan",
  "chat.toolCall.sendMessage.to": "alıcı",
  "chat.toolCall.sessionContext.noResult": "Sorgu bağlam döndürmedi.",
  "chat.toolCall.sessionContext.query": "Sorgu",
  "chat.toolCall.sessionContext.read": "Bağlam okundu",
  "chat.toolCall.sessionContext.reading": "Bağlam okunuyor",
  "chat.toolCall.sessionContext.result": "Sonuç",
  "chat.toolCall.sessionContext.title": "Oturum bağlamını oku",
  "chat.toolCall.skill.args": "Argümanlar",
  "chat.toolCall.skill.label": "Beceri",
  "chat.toolCall.skill.noOutput": "Çıktı yok.",
  "chat.toolCall.skill.ran": "Beceri çalıştırıldı",
  "chat.toolCall.skill.running": "Beceri çalıştırılıyor",
  "chat.toolCall.skill.unknown": "Bilinmeyen beceri",
  "chat.toolCall.snapshot.loadFull": "Araç verilerinin tamamını yükle",
  "chat.toolCall.snapshot.loading": "Yükleniyor...",
  "chat.toolCall.snapshot.notice":
    "Aracın {fields} alanı kısaltıldı. Gösterilen önizleme: {previewBytes} / {fullBytes}.",
  "chat.toolCall.snapshot.retry": "Yüklenemedi, tekrar dene",
  "chat.toolCall.source.subAgent": "Alt ajan",
  "chat.toolCall.status.completed": "Tamamlandı",
  "chat.toolCall.status.denied": "Reddedildi",
  "chat.toolCall.status.failed": "Başarısız",
  "chat.toolCall.status.pending": "Beklemede",
  "chat.toolCall.status.running": "Çalışıyor",
  "chat.toolCall.status.stopped": "Durduruldu",
  "chat.toolCall.submitResult.rejected": "Gönderim reddedildi",
  "chat.toolCall.submitResult.resultHeading": "Gönderilen sonuç",
  "chat.toolCall.submitResult.stopped": "Gönderim durduruldu",
  "chat.toolCall.submitResult.submitted": "Sonuç gönderildi",
  "chat.toolCall.submitResult.submitting": "Sonuç gönderiliyor",
  "chat.toolCall.taskOutput.completed": "Tamamlandı",
  "chat.toolCall.taskOutput.denied": "Çıktı alma isteği reddedildi",
  "chat.toolCall.taskOutput.failed": "Çıktı alınamadı",
  "chat.toolCall.taskOutput.fetching": "Çıktı alınıyor",
  "chat.toolCall.taskOutput.retrieved": "Çıktı alındı",
  "chat.toolCall.taskOutput.running": "Görev çalışıyor",
  "chat.toolCall.taskOutput.stopped": "Çıktı alma işlemi durduruldu",
  "chat.toolCall.taskOutput.taskFailed": "Görev başarısız oldu",
  "chat.toolCall.taskOutput.taskStopped": "Görev durduruldu",
  "chat.toolCall.taskOutput.timeout": "Bekleme zaman aşımına uğradı",
  "chat.toolCall.taskOutput.truncated": "Çıktının geri kalanı gösterilmiyor.",
  "chat.toolCall.taskStop.cancelled": "Durdurma işlemi iptal edildi",
  "chat.toolCall.taskStop.command": "Komut",
  "chat.toolCall.taskStop.denied": "Durdurma isteği reddedildi",
  "chat.toolCall.taskStop.description": "Görev açıklaması",
  "chat.toolCall.taskStop.failed": "Görev durdurulamadı",
  "chat.toolCall.taskStop.result": "Sonuç",
  "chat.toolCall.taskStop.stopped": "Durduruldu",
  "chat.toolCall.taskStop.stopping": "Durduruluyor",
  "chat.toolCall.taskStop.taskType": "Görev türü",
  "chat.toolCall.taskStop.truncated": "Bazı görev ayrıntıları kısaltıldı.",
  "chat.toolCall.todo.updated": "Yapılacak iş güncellendi",
  "chat.toolCall.todo.updating": "Yapılacaklar güncelleniyor",
  "chat.toolCall.toolCall": "Araç çağrısı",
  "chat.toolCall.webFetch.fetching": "Getiriliyor",
  "chat.toolCall.workflow.amend.amended": "İş akışı değiştirildi",
  "chat.toolCall.workflow.amend.amends": "Değiştirilen çalıştırma",
  "chat.toolCall.workflow.amend.awaitingConfirmation":
    "Değişiklik onay bekliyor",
  "chat.toolCall.workflow.amend.draft": "Değişiklik taslağı",
  "chat.toolCall.workflow.amend.ran": "İş akışı değişikliği",
  "chat.toolCall.workflow.amend.revising": "Değişiklik düzenleniyor",
  "chat.toolCall.workflow.amend.scriptUnchanged": "betik değişmedi",
  "chat.toolCall.workflow.amend.writing": "İş akışı değişikliği hazırlanıyor",
  "chat.toolCall.workflow.awaitingConfirmation": "İş akışı onay bekliyor",
  "chat.toolCall.workflow.card.agent": "{count} alt ajan",
  "chat.toolCall.workflow.card.agentWorking": "{count} alt ajan çalışıyor",
  "chat.toolCall.workflow.card.agents": "{count} alt ajan",
  "chat.toolCall.workflow.card.agentsWorking": "{count} alt ajan çalışıyor",
  "chat.toolCall.workflow.card.artifact": "{count} çıktı",
  "chat.toolCall.workflow.card.artifacts": "{count} çıktı",
  "chat.toolCall.workflow.card.completed": "İş akışı tamamlandı",
  "chat.toolCall.workflow.card.ended": "İş akışı sona erdi",
  "chat.toolCall.workflow.card.errored": "İş akışında hata oluştu",
  "chat.toolCall.workflow.card.hole": "{count} boşluk",
  "chat.toolCall.workflow.card.holes": "{count} boşluk",
  "chat.toolCall.workflow.card.phase": "{count} aşama",
  "chat.toolCall.workflow.card.phases": "{count} aşama",
  "chat.toolCall.workflow.card.round": "{count}. tur",
  "chat.toolCall.workflow.card.rounds": "{count} tur",
  "chat.toolCall.workflow.card.running": "İş akışı çalışıyor",
  "chat.toolCall.workflow.card.started": "İş akışı başladı",
  "chat.toolCall.workflow.card.steps": "{done}/{total} adım",
  "chat.toolCall.workflow.card.stopped": "İş akışı durduruldu",
  "chat.toolCall.workflow.card.superseded": "İş akışının yerini yenisi aldı",
  "chat.toolCall.workflow.card.tokens": "{count} token",
  "chat.toolCall.workflow.compiled": "derlendi",
  "chat.toolCall.workflow.completion.moreArtifacts": "{count} tane daha",
  "chat.toolCall.workflow.completion.phases": "aşamalar",
  "chat.toolCall.workflow.completion.subagents": "alt ajanlar",
  "chat.toolCall.workflow.completion.time": "süre",
  "chat.toolCall.workflow.completion.tokens": "token",
  "chat.toolCall.workflow.completion.unavailable": "Veri yok",
  "chat.toolCall.workflow.digest.hideAgents": "Alt ajanları gizle",
  "chat.toolCall.workflow.digest.hole": "Doldurulacak {count} boşluk",
  "chat.toolCall.workflow.digest.holes": "Doldurulacak {count} boşluk",
  "chat.toolCall.workflow.digest.question": "{count} soru",
  "chat.toolCall.workflow.digest.questions": "{count} soru",
  "chat.toolCall.workflow.digest.showAgents": "Alt ajanları göster",
  "chat.toolCall.workflow.draft": "İş akışı taslağı",
  "chat.toolCall.workflow.draftOrdinal": "{ordinal}. taslak",
  "chat.toolCall.workflow.escalate.answer": "Yanıt",
  "chat.toolCall.workflow.escalate.asked": "Ana ajana soruldu",
  "chat.toolCall.workflow.escalate.asking": "Ana ajana soruluyor",
  "chat.toolCall.workflow.escalate.context": "Bağlam",
  "chat.toolCall.workflow.escalate.fallbackName": "Soru",
  "chat.toolCall.workflow.escalate.question": "Soru",
  "chat.toolCall.workflow.fallbackName": "İş akışı betiği",
  "chat.toolCall.workflow.feedback": "Derleyici geri bildirimi",
  "chat.toolCall.workflow.feedback.count": "{count} not",
  "chat.toolCall.workflow.feedback.countOne": "{count} not",
  "chat.toolCall.workflow.feedback.lede":
    "Tür denetimi başarısız olduğu için hiçbir şey çalıştırılmadı. Betiği düzeltip yeniden göndermesi için geri bildirim modele iletildi.",
  "chat.toolCall.workflow.feedback.lede.saved":
    "Kaydedilen iş akışı dosyası tür denetiminden geçemediği için hiçbir şey çalıştırılmadı. Dosyayı düzeltmesi veya düzeltilmiş bir sürümünü kaydetmesi için geri bildirim modele iletildi.",
  "chat.toolCall.workflow.feedback.rule": "{code} kuralı",
  "chat.toolCall.workflow.getRun.age": "{age} önce",
  "chat.toolCall.workflow.getRun.fetched": "İş akışının durumu",
  "chat.toolCall.workflow.getRun.fetching":
    "İş akışının durumu kontrol ediliyor",
  "chat.toolCall.workflow.getRun.health.cachedSteps":
    "{count} adım önbellekten alındı",
  "chat.toolCall.workflow.getRun.health.cachedStepsOne":
    "{count} adım önbellekten alındı",
  "chat.toolCall.workflow.getRun.health.concurrency":
    "eşzamanlılık: {effective}/{cap}",
  "chat.toolCall.workflow.getRun.health.concurrencySince": "geçen süre: {age}",
  "chat.toolCall.workflow.getRun.health.failures":
    "art arda {count} başarısız deneme",
  "chat.toolCall.workflow.getRun.health.failuresOne":
    "art arda {count} başarısız deneme",
  "chat.toolCall.workflow.getRun.health.lastProgress":
    "son ilerleme {age} önce",
  "chat.toolCall.workflow.getRun.health.leftover":
    "Aşağıda çalışıyor olarak görünen {count} adım, sonlanan sürecin kayıtlarıdır. Artık yürütülmüyorlar.",
  "chat.toolCall.workflow.getRun.health.leftoverOne":
    "Aşağıda çalışıyor olarak görünen adım, sonlanan sürecin kaydıdır. Artık yürütülmüyor.",
  "chat.toolCall.workflow.getRun.health.notStalled": "duraklama yok",
  "chat.toolCall.workflow.getRun.health.stalled":
    "{age} boyunca ilerleme olmadı",
  "chat.toolCall.workflow.getRun.health.stalledNoClock": "ilerleme durdu",
  "chat.toolCall.workflow.getRun.interruptedHint":
    "Bu oturum, çalıştırmanın hâlâ sürdüğünü doğrulayamıyor. Çalıştırma kesintiye uğramış olabilir.",
  "chat.toolCall.workflow.getRun.logEmpty": "Henüz günlük kaydı yok",
  "chat.toolCall.workflow.getRun.nodesLine":
    "{observed} düğüm · {done} tamamlandı · {running} çalışıyor · {failed} başarısız",
  "chat.toolCall.workflow.getRun.phase.rounds": "{count} tur",
  "chat.toolCall.workflow.getRun.phase.roundsOne": "{count} tur",
  "chat.toolCall.workflow.getRun.phase.running": "{count} adım çalışıyor",
  "chat.toolCall.workflow.getRun.phase.settled": "{count} adım sonuçlandı",
  "chat.toolCall.workflow.getRun.phase.soFar": "şimdiye kadar {duration}",
  "chat.toolCall.workflow.getRun.phase.state.ahead": "henüz başlamadı",
  "chat.toolCall.workflow.getRun.phase.state.current": "sürüyor",
  "chat.toolCall.workflow.getRun.phase.state.done": "tamamlandı",
  "chat.toolCall.workflow.getRun.phase.state.unfinished": "tamamlanmadı",
  "chat.toolCall.workflow.getRun.phase.unfinished": "{count} adım tamamlanmadı",
  "chat.toolCall.workflow.getRun.questionsUnknown":
    "Bu oturum, çalıştırmada yanıt bekleyen soruları göremiyor. Çalıştırmayı sürdürdüğünüzde alt ajanların hâlâ yanıt beklediği sorular yeniden sorulur.",
  "chat.toolCall.workflow.getRun.runningNodes": "{count} düğüm çalışıyor",
  "chat.toolCall.workflow.getRun.section.actors": "Alt ajanlar",
  "chat.toolCall.workflow.getRun.section.error": "Hata",
  "chat.toolCall.workflow.getRun.section.logTail": "Günlükler",
  "chat.toolCall.workflow.getRun.section.result": "Sonuç",
  "chat.toolCall.workflow.getRun.subagent.inFlightAtStop":
    "durdurulduğunda hâlâ çalışıyordu",
  "chat.toolCall.workflow.getRun.subagent.lastTool": "son araç: {name}",
  "chat.toolCall.workflow.getRun.subagent.onStep":
    "bu adımda geçen süre: {age}",
  "chat.toolCall.workflow.getRun.subagent.parkedOn":
    "{qid} kimlikli soruya yanıt bekliyor",
  "chat.toolCall.workflow.getRun.subagent.phase": "aşama: {name}",
  "chat.toolCall.workflow.getRun.subagent.retryIn":
    "{duration} sonra yeniden denenecek",
  "chat.toolCall.workflow.getRun.subagent.state.done": "tamamlandı",
  "chat.toolCall.workflow.getRun.subagent.state.executing": "çalışıyor",
  "chat.toolCall.workflow.getRun.subagent.state.failed": "başarısız",
  "chat.toolCall.workflow.getRun.subagent.state.idle": "boşta",
  "chat.toolCall.workflow.getRun.subagent.state.parked": "beklemeye alındı",
  "chat.toolCall.workflow.getRun.subagent.state.unfinished": "tamamlanmadı",
  "chat.toolCall.workflow.getRun.subagent.state.waiting": "bekliyor",
  "chat.toolCall.workflow.getRun.subagent.steps": "{count} adım",
  "chat.toolCall.workflow.getRun.subagent.stepsFailed":
    "{count} adım başarısız",
  "chat.toolCall.workflow.getRun.subagent.stepsOne": "{count} adım",
  "chat.toolCall.workflow.getRun.subagent.task": "görev: {task}",
  "chat.toolCall.workflow.getRun.subagent.toolCalls": "{count} araç çağrısı",
  "chat.toolCall.workflow.getRun.subagent.toolCallsOne": "{count} araç çağrısı",
  "chat.toolCall.workflow.getRun.subagent.turn": "tur {count}",
  "chat.toolCall.workflow.getRun.subagent.waitedFor": "{age} boyunca",
  "chat.toolCall.workflow.getRun.subagent.waitingBackoff":
    "yeniden denemeden önce bekliyor",
  "chat.toolCall.workflow.getRun.subagent.waitingSlot":
    "bir yerin boşalmasını bekliyor",
  "chat.toolCall.workflow.getRun.truncated":
    "Bazı satırlar bu kartta gösterilmedi.",
  "chat.toolCall.workflow.graph.card.reads": "{count} okuma",
  "chat.toolCall.workflow.graph.card.tasks": "{count} görev",
  "chat.toolCall.workflow.graph.lane.anonymous": "Adsız alt ajan",
  "chat.toolCall.workflow.graph.lane.anonymousIndexed":
    "Adsız alt ajan {index}",
  "chat.toolCall.workflow.graph.lane.script": "Betik",
  "chat.toolCall.workflow.graph.lane.unresolved": "Çözümlenemedi",
  "chat.toolCall.workflow.graph.phase.unphased": "Gruplandırılmamış",
  "chat.toolCall.workflow.graph.phase.workflow": "İş akışı",
  "chat.toolCall.workflow.graph.status.done": "tamamlandı",
  "chat.toolCall.workflow.graph.status.failed": "başarısız",
  "chat.toolCall.workflow.graph.status.pending": "bekliyor",
  "chat.toolCall.workflow.graph.status.running": "çalışıyor",
  "chat.toolCall.workflow.graph.truncated":
    "Grafik çok büyük olduğundan bazı katılımcılar gösterilmiyor.",
  "chat.toolCall.workflow.hole.awaitingConfirmation":
    "Boşluk için hazırlanan içerik onay bekliyor",
  "chat.toolCall.workflow.hole.draft": "Boşluk için içerik taslağı",
  "chat.toolCall.workflow.hole.draftPath": "Taslak",
  "chat.toolCall.workflow.hole.filled": "Boşluk dolduruldu",
  "chat.toolCall.workflow.hole.head.title":
    "“{name}” boşluğu · ajan tarafından dolduruldu · {time}",
  "chat.toolCall.workflow.hole.head.title.untimed":
    "“{name}” boşluğu · ajan tarafından dolduruldu",
  "chat.toolCall.workflow.hole.open": "“{name}” boşluğuna eklenen içeriği aç",
  "chat.toolCall.workflow.hole.phasesAdded": "{count} aşama",
  "chat.toolCall.workflow.hole.ran": "Boşluğa eklenen içerik",
  "chat.toolCall.workflow.hole.revising": "Boşluğa eklenen içerik düzenleniyor",
  "chat.toolCall.workflow.hole.stands.after":
    "Boşluk “{before}” aşamasından sonra yer alıyor;",
  "chat.toolCall.workflow.hole.stands.before":
    "Boşluk “{after}” aşamasından önce yer alıyor;",
  "chat.toolCall.workflow.hole.stands.between":
    "Boşluk “{before}” aşamasından sonra, “{after}” aşamasından önce yer alıyor;",
  "chat.toolCall.workflow.hole.waited": "Bekliyor · {time}",
  "chat.toolCall.workflow.hole.waiting": "bekliyor",
  "chat.toolCall.workflow.hole.writing": "Boşluk dolduruluyor",
  "chat.toolCall.workflow.list.count": "{count} iş akışı",
  "chat.toolCall.workflow.list.countOne": "{count} iş akışı",
  "chat.toolCall.workflow.list.empty": "Bu projede kayıtlı iş akışı yok",
  "chat.toolCall.workflow.list.invalid": "{count} dosya okunamadı",
  "chat.toolCall.workflow.list.invalidOne": "{count} dosya okunamadı",
  "chat.toolCall.workflow.list.listed": "Kayıtlı iş akışları",
  "chat.toolCall.workflow.list.listing": "Kayıtlı iş akışları listeleniyor",
  "chat.toolCall.workflow.listRuns.count": "{count} çalıştırma",
  "chat.toolCall.workflow.listRuns.countOne": "{count} çalıştırma",
  "chat.toolCall.workflow.listRuns.empty": "Henüz iş akışı çalıştırması yok",
  "chat.toolCall.workflow.listRuns.interrupted": "kesintiye uğramış olabilir",
  "chat.toolCall.workflow.listRuns.listed": "İş akışı çalıştırmaları",
  "chat.toolCall.workflow.listRuns.listing":
    "İş akışı çalıştırmaları listeleniyor",
  "chat.toolCall.workflow.listRuns.ownSession": "bu oturum",
  "chat.toolCall.workflow.listRuns.truncated":
    "Yalnızca en son çalıştırmalar gösteriliyor",
  "chat.toolCall.workflow.models.count": "{count} model",
  "chat.toolCall.workflow.models.countOne": "{count} model",
  "chat.toolCall.workflow.models.current": "geçerli",
  "chat.toolCall.workflow.models.empty":
    "Bu makinede yapılandırılmış model yok",
  "chat.toolCall.workflow.models.levels":
    "Düşünme düzeyleri: {levels} (varsayılan: {default})",
  "chat.toolCall.workflow.models.levelsNoDefault":
    "Düşünme düzeyleri: {levels}",
  "chat.toolCall.workflow.models.listed": "Kullanılabilir modeller",
  "chat.toolCall.workflow.models.listing": "Modeller listeleniyor",
  "chat.toolCall.workflow.models.noLevels": "Düşünme düzeyi yok",
  "chat.toolCall.workflow.models.provider": "Sağlayıcı",
  "chat.toolCall.workflow.models.truncated":
    "Modellerin yalnızca bir kısmı gösteriliyor",
  "chat.toolCall.workflow.noScript": "İş akışı betiği belirtilmedi.",
  "chat.toolCall.workflow.notRun": "çalıştırılmadı",
  "chat.toolCall.workflow.openRunDetails": "Çalıştırma ayrıntılarını aç",
  "chat.toolCall.workflow.ran": "İş akışı",
  "chat.toolCall.workflow.resolveQuestion.answer": "Yanıt",
  "chat.toolCall.workflow.resolveQuestion.answered": "Soru yanıtlandı",
  "chat.toolCall.workflow.resolveQuestion.answering": "Soru yanıtlanıyor",
  "chat.toolCall.workflow.resolveQuestion.fallbackName": "Yanıt",
  "chat.toolCall.workflow.resolveQuestion.outcome": "Sonuç",
  "chat.toolCall.workflow.resolveQuestion.questionId": "Soru kimliği",
  "chat.toolCall.workflow.resumeRun.hint":
    "Çalıştırma aynı kimlikle devam eder. Tamamlanan adımlar günlükten yeniden oynatılır, tamamlanmayan adımlar yeniden atanır. Çalıştırma tamamlandığında nihai çıktıyı içeren bir bildirim alırsınız.",
  "chat.toolCall.workflow.resumeRun.inBackground": "Arka planda çalışıyor",
  "chat.toolCall.workflow.resumeRun.label":
    "İş akışı çalıştırması kaldığı yerden devam ediyor",
  "chat.toolCall.workflow.resumeRun.resuming":
    "İş akışı çalıştırması sürdürülüyor",
  "chat.toolCall.workflow.revising": "İş akışı düzenleniyor",
  "chat.toolCall.workflow.run.actor.notStarted.body":
    "Bu alt ajana henüz bir soru sorulmadı. İlk adım ajana iletilir iletilmez sohbet dökümü burada görünür.",
  "chat.toolCall.workflow.run.actor.notStarted.title": "Henüz başlatılmadı",
  "chat.toolCall.workflow.run.amends": "Düzenlenen önceki çalıştırma",
  "chat.toolCall.workflow.run.artifacts.addToCanvas": "Tuvale ekle",
  "chat.toolCall.workflow.run.artifacts.canvasPinEvicted":
    'Tuval, sabitlenen yapıt sınırına ulaştı; en önce sabitlenen "{title}" kaldırıldı.',
  "chat.toolCall.workflow.run.artifacts.collapse": "Çıktıları gizle",
  "chat.toolCall.workflow.run.artifacts.copied": "Kopyalandı",
  "chat.toolCall.workflow.run.artifacts.copy": "Kopyala",
  "chat.toolCall.workflow.run.artifacts.expand": "Çıktıları göster",
  "chat.toolCall.workflow.run.artifacts.kind.board": "Pano",
  "chat.toolCall.workflow.run.artifacts.kind.chart": "Grafik",
  "chat.toolCall.workflow.run.artifacts.kind.file": "Dosya",
  "chat.toolCall.workflow.run.artifacts.kind.markdown": "Belge",
  "chat.toolCall.workflow.run.artifacts.kind.metrics": "Metrikler",
  "chat.toolCall.workflow.run.artifacts.kind.table": "Tablo",
  "chat.toolCall.workflow.run.artifacts.loadError": "Bu çıktı yüklenemedi.",
  "chat.toolCall.workflow.run.artifacts.loading": "Çıktı yükleniyor…",
  "chat.toolCall.workflow.run.artifacts.localOnly":
    "Önizleme yalnızca yerel çalışma alanında kullanılabilir.",
  "chat.toolCall.workflow.run.artifacts.missing":
    "Bu çıktı artık kullanılamıyor.",
  "chat.toolCall.workflow.run.artifacts.nextVersion": "Sonraki sürüm",
  "chat.toolCall.workflow.run.artifacts.open": "Çıktıyı aç",
  "chat.toolCall.workflow.run.artifacts.openAsFile": "Dosya olarak aç",
  "chat.toolCall.workflow.run.artifacts.openAsFileFailed":
    "Bu çıktı dosya olarak açılamadı",
  "chat.toolCall.workflow.run.artifacts.openInBrowser": "Tarayıcıda aç",
  "chat.toolCall.workflow.run.artifacts.openInBrowserNote":
    "Bu sürüm için sabitlenen baytlar yerine çalışma alanınızdaki kopyayı açar.",
  "chat.toolCall.workflow.run.artifacts.preset.empty": "Henüz veri yok",
  "chat.toolCall.workflow.run.artifacts.preset.items": "{count} öğe",
  "chat.toolCall.workflow.run.artifacts.preset.otherColumn": "Diğer",
  "chat.toolCall.workflow.run.artifacts.presetInvalid":
    "Bu pano tanımı görüntülenemiyor.",
  "chat.toolCall.workflow.run.artifacts.previousVersion": "Önceki sürüm",
  "chat.toolCall.workflow.run.artifacts.removeFromCanvas": "Tuvalden kaldır",
  "chat.toolCall.workflow.run.artifacts.reveal": "Çalışma alanında göster",
  "chat.toolCall.workflow.run.artifacts.title": "Çıktılar",
  "chat.toolCall.workflow.run.artifacts.unavailable":
    "Bu sohbette çıktı ayrıntılarına erişilemiyor.",
  "chat.toolCall.workflow.run.artifacts.unsupported":
    "Bu dosya türü için önizleme yok. Dosyaya çalışma alanından erişebilirsiniz.",
  "chat.toolCall.workflow.run.artifacts.version": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionOf": "v{version} / {total}",
  "chat.toolCall.workflow.run.artifacts.versionTail": "v{version}",
  "chat.toolCall.workflow.run.cancel": "Çalıştırmayı durdur",
  "chat.toolCall.workflow.run.cancelDisabled":
    "Yalnızca çalışmakta olan bir iş akışı durdurulabilir.",
  "chat.toolCall.workflow.run.cancelling": "Durduruluyor…",
  "chat.toolCall.workflow.run.concurrency.cooldown":
    "{time} saatine kadar beklemede",
  "chat.toolCall.workflow.run.concurrency.label":
    "Eşzamanlı işlem sınırı: {cap}",
  "chat.toolCall.workflow.run.configure": "Yapılandır",
  "chat.toolCall.workflow.run.event.actorCreated": "Alt ajan oluşturuldu",
  "chat.toolCall.workflow.run.event.concurrencyChanged":
    "Eşzamanlı işlem sayısı {previous} → {next}",
  "chat.toolCall.workflow.run.event.escalationRaised": "Ana ajana soruldu",
  "chat.toolCall.workflow.run.event.escalationResolved": "Yanıtlandı",
  "chat.toolCall.workflow.run.event.importCacheClosed":
    "Çalışma alanına veri yazıldığı için önbellek kapatıldı",
  "chat.toolCall.workflow.run.event.log": "Günlük",
  "chat.toolCall.workflow.run.event.nodeDispatched": "İşleme gönderildi",
  "chat.toolCall.workflow.run.event.nodeExecuting": "İstek gönderildi",
  "chat.toolCall.workflow.run.event.nodeNudged": "Hatırlatma gönderildi",
  "chat.toolCall.workflow.run.event.nodeQueued": "Sıraya alındı",
  "chat.toolCall.workflow.run.event.nodeRepairing":
    "Onarılıyor (deneme {attempt})",
  "chat.toolCall.workflow.run.event.nodeSettled": "Sonuçlandı · {outcome}",
  "chat.toolCall.workflow.run.event.nodeSettledCached":
    "Sonuçlandı · {outcome} (önbellekten)",
  "chat.toolCall.workflow.run.event.nodeWaitingBackoff":
    "Sağlayıcı bekleniyor ({reason}) · {seconds} sn sonra yeniden denenecek",
  "chat.toolCall.workflow.run.event.nodeWaitingSlot":
    "Boş işlem yuvası bekleniyor",
  "chat.toolCall.workflow.run.event.phaseEntered": "Aşamaya geçildi",
  "chat.toolCall.workflow.run.event.report": "Raporlandı",
  "chat.toolCall.workflow.run.event.runCapsChanged":
    "Eşzamanlı işlem sınırı {previous} → {next}",
  "chat.toolCall.workflow.run.event.runSettled":
    "Çalıştırma sonuçlandı · {status}",
  "chat.toolCall.workflow.run.event.runStarted": "Çalıştırma başladı",
  "chat.toolCall.workflow.run.event.unknown": "{type}",
  "chat.toolCall.workflow.run.event.usageUpdated": "Kullanım güncellendi",
  "chat.toolCall.workflow.run.graph.unavailable":
    "İş akışı grafiği bu sohbetin görünür geçmişinde bulunmuyor.",
  "chat.toolCall.workflow.run.hole.filledAt": "Dolduruldu · {time}",
  "chat.toolCall.workflow.run.hole.waitingFor":
    "Ajanın boşluğu doldurması bekleniyor",
  "chat.toolCall.workflow.run.outcome.cancelled": "iptal edildi",
  "chat.toolCall.workflow.run.outcome.failed": "başarısız",
  "chat.toolCall.workflow.run.outcome.ok": "başarılı",
  "chat.toolCall.workflow.run.phase.collapse": "{name} aşamasını gizle",
  "chat.toolCall.workflow.run.phase.expand": "{name} aşamasını göster",
  "chat.toolCall.workflow.run.questions.title": "Yanıt bekleniyor",
  "chat.toolCall.workflow.run.rejection.cancel.cancel_not_supported":
    "Bu çalıştırma buradan durdurulamaz.",
  "chat.toolCall.workflow.run.rejection.cancel.generic":
    "Çalıştırma durdurulamadı ({code}).",
  "chat.toolCall.workflow.run.rejection.cancel.not_found":
    "Bu çalıştırma bu ajan tarafından yürütülmüyor. Hiçbir şey durdurulmadı.",
  "chat.toolCall.workflow.run.rejection.cancel.not_running":
    "Bu çalıştırma zaten sona erdi. Hiçbir şey durdurulmadı.",
  "chat.toolCall.workflow.run.rejection.cancel.unsupported":
    "Bu ajan iş akışı çalıştırmalarını durduramaz.",
  "chat.toolCall.workflow.run.rejection.resume.already_running":
    "Bu çalıştırma zaten sürüyor.",
  "chat.toolCall.workflow.run.rejection.resume.compile_failed":
    "Kayıtlı betik artık iş akışı arayüzünün bu sürümüyle derlenemiyor. Ajandan iş akışını sürdürmek yerine düzenlemesini isteyin.",
  "chat.toolCall.workflow.run.rejection.resume.generic":
    "Çalıştırma sürdürülemedi ({code}).",
  "chat.toolCall.workflow.run.rejection.resume.not_found":
    "Bu çalıştırma oturum günlüğünde yer almıyor.",
  "chat.toolCall.workflow.run.rejection.resume.not_resumable":
    "Yalnızca durdurulmuş bir çalıştırma sürdürülebilir.",
  "chat.toolCall.workflow.run.rejection.resume.script_mismatch":
    "Kayıtlı betiğin özet değeri artık kaydedilen değerle eşleşmiyor.",
  "chat.toolCall.workflow.run.rejection.resume.script_missing":
    "Bu çalıştırma için yeniden yürütülebilecek kayıtlı bir betik yok.",
  "chat.toolCall.workflow.run.rejection.resume.superseded":
    "Bu çalıştırmanın yerini düzenlenmiş bir çalıştırma aldı. Yeni çalıştırmayı açın.",
  "chat.toolCall.workflow.run.rejection.resume.unsupported":
    "Bu ajan iş akışı çalıştırmalarını sürdüremez.",
  "chat.toolCall.workflow.run.result.completedHint":
    "Bu çalıştırma tamamlandı. Sonuç, sohbete arka plan sonuç mesajı olarak iletildi.",
  "chat.toolCall.workflow.run.result.erroredTitle":
    "Çalıştırma hatayla sonlandı",
  "chat.toolCall.workflow.run.result.noError": "Hata ayrıntıları kaydedilmedi.",
  "chat.toolCall.workflow.run.result.stoppedTitle": "Çalıştırma durduruldu",
  "chat.toolCall.workflow.run.result.title": "Sonuç",
  "chat.toolCall.workflow.run.resumable": "sürdürülebilir",
  "chat.toolCall.workflow.run.resume": "Çalıştırmayı sürdür",
  "chat.toolCall.workflow.run.resumeHint":
    "Durduğu yerden devam eder. Tamamlanan adımlar yeniden kullanılır, kesintiye uğrayan adımlar yeniden çalıştırılır.",
  "chat.toolCall.workflow.run.settings.apply": "Uygula",
  "chat.toolCall.workflow.run.settings.applying": "Uygulanıyor…",
  "chat.toolCall.workflow.run.settings.consequence.concurrencyLive":
    "Bu çalıştırmaya hemen uygulanır. Yeni bir çalıştırma başlatılmaz.",
  "chat.toolCall.workflow.run.settings.consequence.errored":
    "Bu ayarlarla yeni bir çalıştırma olarak yeniden denenir. Tamamlanan adımlar korunur.",
  "chat.toolCall.workflow.run.settings.consequence.pending":
    "Bu ayarlarla yeni bir çalıştırma başlatılır. Mevcut çalıştırmada henüz hiçbir adım başlamadı.",
  "chat.toolCall.workflow.run.settings.consequence.running":
    "Bu çalıştırma durdurulur ve bu ayarlarla yeni bir çalıştırma başlatılır. Tamamlanan adımlar korunur.",
  "chat.toolCall.workflow.run.settings.consequence.stopped":
    "Bu ayarlarla yeni bir çalıştırma olarak devam eder. Tamamlanan adımlar korunur.",
  "chat.toolCall.workflow.run.settings.limit": "Eşzamanlı işlem sınırı",
  "chat.toolCall.workflow.run.settings.limit.atDefault": "= varsayılan",
  "chat.toolCall.workflow.run.settings.limit.decrease":
    "Eşzamanlı işlem sınırını azalt",
  "chat.toolCall.workflow.run.settings.limit.default": "varsayılan {n}",
  "chat.toolCall.workflow.run.settings.limit.increase":
    "Eşzamanlı işlem sınırını artır",
  "chat.toolCall.workflow.run.settings.model": "Alt ajan modeli",
  "chat.toolCall.workflow.run.settings.model.noCatalog":
    "Bu ajanın model kataloğu yok. Alt ajanlar oturum modelini kullanmaya devam eder.",
  "chat.toolCall.workflow.run.settings.model.session": "oturum modeli",
  "chat.toolCall.workflow.run.settings.model.sessionFallback": "Oturum modeli",
  "chat.toolCall.workflow.run.settings.model.unavailable": "kullanılamıyor",
  "chat.toolCall.workflow.run.settings.rejection.compile_failed":
    "Kayıtlı betik, iş akışı arayüzünün bu sürümüyle artık derlenemiyor. Ajandan iş akışını düzenlemesini isteyin.",
  "chat.toolCall.workflow.run.settings.rejection.generic":
    "Ayarlar değiştirilemedi ({code}).",
  "chat.toolCall.workflow.run.settings.rejection.missing_boundaries":
    "Bu çalıştırmanın kayıtları çok eski olduğu için tamamlanan adımlar yeni çalıştırmaya aktarılamıyor.",
  "chat.toolCall.workflow.run.settings.rejection.model_unavailable":
    "Bu model şu anda bu ajanda kullanılamıyor.",
  "chat.toolCall.workflow.run.settings.rejection.not_configurable":
    "Bu çalıştırmanın ayarları artık değiştirilemiyor.",
  "chat.toolCall.workflow.run.settings.rejection.not_found":
    "Bu çalıştırma sohbet kayıtlarında bulunmuyor.",
  "chat.toolCall.workflow.run.settings.rejection.script_missing":
    "Bu çalıştırmanın kayıtlı betiği olmadığından ayarları buradan değiştirilemiyor.",
  "chat.toolCall.workflow.run.settings.rejection.start_failed":
    "Yeni çalıştırma başlatılamadı ({message}).",
  "chat.toolCall.workflow.run.settings.rejection.unchanged":
    "Bunlar zaten bu çalıştırmanın geçerli ayarları.",
  "chat.toolCall.workflow.run.settings.rejection.unsupported":
    "Bu ajan iş akışı ayarlarını buradan değiştiremiyor.",
  "chat.toolCall.workflow.run.settings.title": "İş akışını yapılandır",
  "chat.toolCall.workflow.run.status.completed": "Tamamlandı",
  "chat.toolCall.workflow.run.status.errored": "Hata oluştu",
  "chat.toolCall.workflow.run.status.pending": "Başlamayı bekliyor",
  "chat.toolCall.workflow.run.status.running": "Çalışıyor",
  "chat.toolCall.workflow.run.status.stopped": "Durduruldu",
  "chat.toolCall.workflow.run.stopHint":
    "Daha sonra kaldığınız yerden devam edebilirsiniz. Tamamlanan adımlar korunur.",
  "chat.toolCall.workflow.run.stopReason.interrupted": "süreç sonlandı",
  "chat.toolCall.workflow.run.stopReason.model": "ajan durdurdu",
  "chat.toolCall.workflow.run.stopReason.provider": "model hatası",
  "chat.toolCall.workflow.run.stopReason.superseded":
    "yerini başka bir çalıştırma aldı",
  "chat.toolCall.workflow.run.stopReason.user": "siz durdurdunuz",
  "chat.toolCall.workflow.run.subagentModel.label": "Alt ajanlar: {model}",
  "chat.toolCall.workflow.run.supersededBy": "Yerine geçen çalıştırma",
  "chat.toolCall.workflow.run.throttle.reason.offpeak":
    "yoğun olmayan saatler için sırada",
  "chat.toolCall.workflow.run.throttle.reason.overloaded": "aşırı yük altında",
  "chat.toolCall.workflow.run.throttle.reason.rateLimited":
    "istek hız sınırına ulaşıldı",
  "chat.toolCall.workflow.run.throttle.reason.transient": "geçici hata",
  "chat.toolCall.workflow.run.truncated":
    "Toplam {total} adımdan {shown} tanesinin ayrıntıları gösteriliyor",
  "chat.toolCall.workflow.run.untracked.body":
    "Bu çalıştırma, durumu canlı izlenen son çalıştırmalar arasında yer almıyor. Çalıştırma kaydı hâlâ eksiksiz.",
  "chat.toolCall.workflow.run.untracked.title": "Artık canlı izlenmiyor",
  "chat.toolCall.workflow.run.usage.label": "Kullanım",
  "chat.toolCall.workflow.run.usage.tokens": "{tokens} token",
  "chat.toolCall.workflow.run.usage.value": "{tokens} token · {steps} adım",
  "chat.toolCall.workflow.running": "İş akışı doğrulanıyor",
  "chat.toolCall.workflow.save.overwrite": "üzerine yaz",
  "chat.toolCall.workflow.save.saved": "İş akışı kaydedildi",
  "chat.toolCall.workflow.save.saving": "İş akışı kaydediliyor",
  "chat.toolCall.workflow.save.scope.global": "Genel · tüm projelerde görünür",
  "chat.toolCall.workflow.save.scope.hiddenByProject":
    "Bu projede zaten aynı adlı bir iş akışı var. Bu iş akışını burada gizleyecek.",
  "chat.toolCall.workflow.save.scope.hidesGlobal":
    "Bu iş akışı, aynı adlı genel iş akışını gizleyecek",
  "chat.toolCall.workflow.save.scope.label": "Kapsam",
  "chat.toolCall.workflow.save.scope.project": "Proje",
  "chat.toolCall.workflow.saveRun.action": "Kaydet",
  "chat.toolCall.workflow.saveRun.announce.global":
    "Genel iş akışı olarak kaydedildi",
  "chat.toolCall.workflow.saveRun.announce.project": "Projeye kaydedildi",
  "chat.toolCall.workflow.saveRun.chip": "Kaydedildi",
  "chat.toolCall.workflow.saveRun.chip.hint": "İş akışı merkezinde görüntüle",
  "chat.toolCall.workflow.saveRun.consequence":
    "{path} konumuna yazılır. Ardından Otomasyonlar › İş akışları bölümünden adıyla yeniden çalıştırılabilir.",
  "chat.toolCall.workflow.saveRun.description": "Açıklama",
  "chat.toolCall.workflow.saveRun.description.helper":
    "İş akışının ne zaman kullanılacağı ve aldığı argümanlar daha sonra iş akışı merkezinde eklenebilir.",
  "chat.toolCall.workflow.saveRun.error.compile_failed":
    "Betik tür denetiminden geçemedi. Hiçbir şey yazılmadı.",
  "chat.toolCall.workflow.saveRun.error.generic":
    "Kaydetme işlemi başarısız oldu.",
  "chat.toolCall.workflow.saveRun.error.invalid_name":
    "Yalnızca harfler, rakamlar ve - _ . karakterleri kullanılabilir.",
  "chat.toolCall.workflow.saveRun.error.run_not_found":
    "Burada bu çalıştırmaya ait kayıt bulunmadığından doğrudan kaydedilemiyor.",
  "chat.toolCall.workflow.saveRun.error.script_missing":
    "Bu çalıştırmanın betiği saklanmadı. Yukarıdaki yolu kullanın.",
  "chat.toolCall.workflow.saveRun.error.target_exists":
    "Aynı adlı bir iş akışı var. Üzerine yazmayı onaylayıp tekrar kaydedin.",
  "chat.toolCall.workflow.saveRun.error.write_error":
    "Yazma işlemi başarısız oldu. Hiçbir şey kaydedilmedi.",
  "chat.toolCall.workflow.saveRun.lead": "Quin düzenleyip kaydetsin",
  "chat.toolCall.workflow.saveRun.lead.hint":
    "Quin sizin için yeniden kullanılabilir bir iş akışı oluşturur, ardından onayınızı ister.",
  "chat.toolCall.workflow.saveRun.lead.sending": "Quin'a iletildi…",
  "chat.toolCall.workflow.saveRun.lead.unsupported":
    "Bu ajan doğrudan kaydedemez.",
  "chat.toolCall.workflow.saveRun.name": "Ad",
  "chat.toolCall.workflow.saveRun.name.helper":
    "Harfler, rakamlar ve - _ . karakterleri kullanılabilir. En fazla 64 karakter.",
  "chat.toolCall.workflow.saveRun.name.invalid":
    "Yalnızca harfler, rakamlar ve - _ . karakterleri kullanılabilir.",
  "chat.toolCall.workflow.saveRun.name.placeholder": "pr-layered-review",
  "chat.toolCall.workflow.saveRun.or": "veya olduğu gibi kaydet",
  "chat.toolCall.workflow.saveRun.overwrite":
    "Bu projede aynı adlı bir iş akışı var. Kaydettiğinizde üzerine yazılır. Önceki çalıştırma kayıtları korunur.",
  "chat.toolCall.workflow.saveRun.runAgain": "Yeniden çalıştır",
  "chat.toolCall.workflow.saveRun.scope.remoteOnly":
    "Uzak bir projede iş akışı yalnızca o projeye kaydedilebilir.",
  "chat.toolCall.workflow.saveRun.shadowing": "{text}.",
  "chat.toolCall.workflow.saveRun.starting": "Başlatılıyor…",
  "chat.toolCall.workflow.saveRun.submit": "Olduğu gibi kaydet",
  "chat.toolCall.workflow.saveRun.submit.overwrite":
    "Üzerine yazarak olduğu gibi kaydet",
  "chat.toolCall.workflow.saveRun.submit.saving": "Kaydediliyor…",
  "chat.toolCall.workflow.saveRun.title": "İş akışını kaydet",
  "chat.toolCall.workflow.scope.global": "Genel",
  "chat.toolCall.workflow.script.args.truncated":
    "Argümanlar günlüğe kaydedilmeden önce kısaltıldı.",
  "chat.toolCall.workflow.script.kind.step": "Adım",
  "chat.toolCall.workflow.script.listTruncated":
    "Yalnızca ilk {count} adım gösteriliyor.",
  "chat.toolCall.workflow.script.loadFailed":
    "Betiğin adımları yüklenemedi: {error}",
  "chat.toolCall.workflow.script.notStarted.body":
    "Betik projeye erişir erişmez okuma işlemleri, aramalar ve komutlar burada görünür.",
  "chat.toolCall.workflow.script.notStarted.title":
    "Betik henüz hiçbir adımı çalıştırmadı",
  "chat.toolCall.workflow.script.now": "şimdi",
  "chat.toolCall.workflow.script.result.empty": "Eşleşme bulunamadı.",
  "chat.toolCall.workflow.script.result.files": "{count} dosya",
  "chat.toolCall.workflow.script.result.lines": "{count} satır",
  "chat.toolCall.workflow.script.result.loadFailed":
    "Sonuç yüklenemedi: {error}",
  "chat.toolCall.workflow.script.result.loading": "Yükleniyor…",
  "chat.toolCall.workflow.script.result.matches": "{count} eşleşme",
  "chat.toolCall.workflow.script.result.more": "… {count} tane daha",
  "chat.toolCall.workflow.script.result.stderr": "stderr",
  "chat.toolCall.workflow.script.result.truncated":
    "Toplam {total} öğenin ilk {shown} tanesi gösteriliyor. Sonucun tamamı günlükte saklanıyor.",
  "chat.toolCall.workflow.script.search.in": "konum:",
  "chat.toolCall.workflow.script.startedAgo": "{ago} önce başladı",
  "chat.toolCall.workflow.script.status.exit": "çıkış kodu {code}",
  "chat.toolCall.workflow.script.status.replayed": "yeniden oynatıldı",
  "chat.toolCall.workflow.script.status.replayedHint":
    "Önceki bir çalıştırmanın günlüğünden yeniden oynatıldı. Komut tekrar çalıştırılmadı.",
  "chat.toolCall.workflow.script.status.timedOut": "zaman aşımına uğradı",
  "chat.toolCall.workflow.script.summary.phases": "{count} aşama",
  "chat.toolCall.workflow.script.summary.phases.one": "1 aşama",
  "chat.toolCall.workflow.script.summary.steps": "{count} adım",
  "chat.toolCall.workflow.script.summary.steps.one": "1 adım",
  "chat.toolCall.workflow.script.title": "Betik",
  "chat.toolCall.workflow.script.unavailable":
    "Bu oturumda betiğin adımları gösterilemiyor. Adımları görmek için CLI'yi güncelleyin.",
  "chat.toolCall.workflow.script.verb.read": "Okundu",
  "chat.toolCall.workflow.script.verb.searched": "Arandı",
  "chat.toolCall.workflow.settingsChange.kind": "Ayarlar değiştirildi",
  "chat.toolCall.workflow.settingsChange.limit": "aynı anda en fazla {n}",
  "chat.toolCall.workflow.settingsChange.limitDefault":
    "sınır varsayılan değere döndü",
  "chat.toolCall.workflow.settingsChange.model":
    "alt ajanlar {model} modeline geçti",
  "chat.toolCall.workflow.settingsChange.modelSession":
    "alt ajanlar oturum modeline döndü",
  "chat.toolCall.workflow.snippet.logsEmpty": "Günlük kaydı yok",
  "chat.toolCall.workflow.snippet.passed": "GEÇTİ",
  "chat.toolCall.workflow.snippet.ran": "İş akışı kod parçacığı",
  "chat.toolCall.workflow.snippet.section.code": "Kod",
  "chat.toolCall.workflow.snippet.section.logs": "Günlükler",
  "chat.toolCall.workflow.snippet.section.response": "Dönüş değeri",
  "chat.toolCall.workflow.snippet.validating":
    "İş akışı kod parçacığı çalıştırılıyor",
  "chat.toolCall.workflow.subagentModel.tooltip":
    "Alt ajanlar {model} modelini kullanır. Ana ajan oturum modelini kullanmaya devam eder.",
  "chat.toolCall.workflow.subagentModel.withLevel":
    "{model} · düşünme düzeyi: {level}",
  "chat.toolCall.workflow.timeline.ledge.earlier":
    "Önceki {count} aşama kaydırma nedeniyle görünmüyor",
  "chat.toolCall.workflow.timeline.ledge.later":
    "Sonraki {count} aşama kaydırma nedeniyle görünmüyor",
  "chat.toolCall.workflow.timeline.openAgent":
    "{name} adlı ajanın sohbet dökümünü aç",
  "chat.toolCall.workflow.timeline.openScript":
    "{phase} aşamasındaki betik adımlarını aç",
  "chat.toolCall.workflow.timeline.roster.done": "{count} tamamlandı",
  "chat.toolCall.workflow.timeline.roster.door.fold":
    "{count} alt ajan daha · listeyi daralt",
  "chat.toolCall.workflow.timeline.roster.door.list":
    "{count} alt ajan daha · burada listele",
  "chat.toolCall.workflow.timeline.roster.failed": "{count} başarısız",
  "chat.toolCall.workflow.timeline.roster.more": "{count} tane daha",
  "chat.toolCall.workflow.timeline.roster.moreTitle":
    "{count} alt ajan daha · tümünü çalıştırma panelinde listele",
  "chat.toolCall.workflow.timeline.roster.pending": "{count} bekliyor",
  "chat.toolCall.workflow.timeline.roster.running": "{count} çalışıyor",
  "chat.toolCall.workflow.timeline.roster.unlisted.many":
    "Listelenmeyen {count} alt ajan daha var",
  "chat.toolCall.workflow.timeline.roster.unlisted.one":
    "Listelenmeyen 1 alt ajan daha var",
  "chat.toolCall.workflow.timeline.rounds": "{count} kez ziyaret edildi",
  "chat.toolCall.workflow.timeline.scrollbar":
    "Zaman çizelgesindeki kaydırma konumu",
  "chat.toolCall.workflow.toFix": "{count} düzeltme gerekiyor",
  "chat.toolCall.workflow.truncated": "Bazı tanılama iletileri gösterilmiyor.",
  "chat.toolCall.workflow.writing": "İş akışı yazılıyor",
  "chat.toolbar.combined.effort": "Çaba düzeyi",
  "chat.toolbar.combined.models": "Modeller",
  "chat.toolbar.combined.provider": "Sağlayıcı",
  "chat.toolbar.combined.selectModel": "Model seç",
  "chat.toolbar.computerUse.label": "Computer Use",
  "chat.toolbar.computerUse.tooltip.error":
    "Computer Use etkinleştirilemedi. Quin uygulamasını yeniden başlatıp tekrar deneyin veya Quin'dan günlükleri incelemesini isteyin.",
  "chat.toolbar.computerUse.tooltip.idle":
    "Computer Use beklemede. İlk kullanımda otomatik olarak başlayacak.",
  "chat.toolbar.computerUse.tooltip.permissionRequired":
    "Gerekli macOS izinleri eksik. İzin vermek için tıklayın.",
  "chat.toolbar.computerUse.tooltip.ready":
    "Computer Use hazır. Quin'un ne yapmasını istediğinizi söylemeniz yeterli.",
  "chat.toolbar.computerUse.tooltip.sessionBusy":
    "Bir sohbet devam ediyor. Computer Use şu anda açılıp kapatılamaz. Sohbet bittiğinde yeniden deneyin.",
  "chat.toolbar.computerUse.tooltip.starting":
    "Computer Use eklentisi etkinleştiriliyor…",
  "chat.toolbar.draftConfigWriteFailed":
    "Yapılandırma güncellenemedi. Lütfen yeniden deneyin.",
  "chat.toolbar.mode.description":
    "Görevin izin ve yürütme modunu değiştirin. Örneğin varsayılan modu, plan modunu veya düzenlemeleri kabul etme modunu seçebilirsiniz.",
  "chat.toolbar.mode.label": "Modu değiştir",
  "chat.toolbar.model.description":
    "Bu görevde kullanılacak modeli seçin. Klavye kısayolu model menüsünü açar.",
  "chat.toolbar.model.empty": "Model bulunamadı",
  "chat.toolbar.model.label": "Model seç",
  "chat.toolbar.model.loadFailedRetry": "Modeller yüklenemedi. Tekrar dene",
  "chat.toolbar.model.manageModels": "Modelleri yönet",
  "chat.toolbar.model.remoteWaiting": "Uzak modeller bekleniyor",
  "chat.toolbar.model.searchPlaceholder": "Model ara...",
  "chat.toolbar.model.targetMissing": "Hedef model yok",
  "chat.toolbar.modelSwitch.lockedByRunningTask":
    "Bir görev çalışıyor. Model sağlayıcısını değiştirmeden önce görevi bitirin.",
  "chat.toolbar.modelSwitch.lockedByRunningTask.short": "meşgul",
  "chat.toolbar.modelSwitch.stage.applyingCustomProvider":
    "Özel model sağlayıcısı uygulanıyor...",
  "chat.toolbar.modelSwitch.stage.fallbackConfigOption":
    "Yedek yöntem olarak yapılandırma seçeneği API'sine geçiliyor...",
  "chat.toolbar.modelSwitch.stage.persistingWorkspace":
    "Çalışma alanının varsayılan modeli kaydediliyor...",
  "chat.toolbar.modelSwitch.stage.restartingRuntime":
    "Modelin çalışma zamanı yeniden başlatılıyor...",
  "chat.toolbar.modelSwitch.stage.settingModel": "Model değiştiriliyor...",
  "chat.toolbar.modelSwitch.stage.syncingSession":
    "Oturum modeli eşitleniyor...",
  "chat.toolbar.thoughtLevel.description":
    "Ajanın yanıt vermeden önce ne kadar düşüneceğini ayarlayın. Daha yüksek çaba düzeyi genellikle daha tutarlı yanıtlar sağlar, ancak yanıt vermek daha uzun sürer.",
  "chat.toolbar.thoughtLevel.label": "Akıl yürütme çabası",
  "chat.toolbar.thoughtLevel.placeholder": "Akıl yürütme düzeyini seç",
  "chat.toolbar.thoughtLevel.tooltip": "Düşünme düzeyi",
  "chat.toolbar.thoughtLevel.value.high": "Yüksek",
  "chat.toolbar.thoughtLevel.value.low": "Düşük",
  "chat.toolbar.thoughtLevel.value.max": "Maksimum",
  "chat.toolbar.thoughtLevel.value.medium": "Orta",
  "chat.toolbar.thoughtLevel.value.minimal": "En düşük",
  "chat.toolbar.thoughtLevel.value.off": "Kapalı",
  "chat.toolbar.thoughtLevel.value.on": "Açık",
  "chat.toolbar.thoughtLevel.value.ultra": "Ultra",
  "chat.toolbar.thoughtLevel.value.xhigh": "Çok yüksek",
  "chat.topicPreparation.failed": "Materyaller hazırlanamadı",
  "chat.topicPreparation.preparing": "Materyaller hazırlanıyor",
  "chat.topicPreparation.retry": "Tekrar dene",
  "chat.topicPreparation.waitingStop": "Geçerli işlemin durması bekleniyor",
  "chat.turnNavigator.emptyAssistant": "Henüz asistanın yazdığı bir metin yok",
  "chat.turnNavigator.jumpToQuery": "{index}. soruya git",
  "chat.turnNavigator.label": "Sohbetteki soruların haritası",
  "chat.turnNavigator.runningAssistant": "Asistan hâlâ çalışıyor",
  "chat.turnNavigator.userFallback": "Kullanıcı sorusu",
  "chat.userInput.epilogue.label": "İş akışı motoru talimatları",
  "chat.webElements.many": "{count} öğe seçildi",
  "chat.webElements.one": "1 web öğesi",
  "chat.webElements.remove": "Web öğesinin bağlamını kaldır",
  "chat.workflowLaunch.scope.global": "Genel",
  "chat.workflowLaunch.scope.project": "Proje",
  "chat.workflowLaunch.settings.defaultLimit": "varsayılan",
  "chat.workflowLaunch.settings.defaultLimitValue": "varsayılan: {n}",
  "chat.workflowLaunch.settings.limit": "Eşzamanlı işlem sınırı",
  "chat.workflowLaunch.settings.model": "Alt ajan modeli",
  "chat.workflowLaunch.settings.sessionModel": "oturum modeli",
  "chat.workflowLaunch.settingsChangedByYou": "Ayarları siz değiştirdiniz",
  "chat.workflowLaunch.startedByYou": "İş akışları merkezinden siz başlattınız",
  "chat.workspaceHookPending.dismiss": "Kapat",
  "chat.workspaceHookPending.message":
    "{count} çalışma alanı kancası inceleme bekliyor. Bunlar bu oturumda devre dışı.",
  "chat.workspaceHookPending.review": "İncele",
  "codeBlock.copyCode": "Kodu kopyala",
  "codeBlock.mermaid.ariaLabel": "Mermaid diyagramı",
  "codeBlock.mermaid.close": "Önizlemeyi kapat",
  "codeBlock.mermaid.empty": "Mermaid kaynak kodu boş.",
  "codeBlock.mermaid.error": "Mermaid diyagramı çizilemedi",
  "codeBlock.mermaid.fit": "Pencereye sığdır",
  "codeBlock.mermaid.loading": "Diyagram çiziliyor...",
  "codeBlock.mermaid.openPreview": "Önizlemeyi aç",
  "codeBlock.mermaid.previewDescription":
    "Mermaid diyagramı önizlemesinde yakınlaştırma ve kaydırma yapılabilir.",
  "codeBlock.mermaid.reset": "Yakınlaştırmayı sıfırla",
  "codeBlock.mermaid.resetZoom": "Yakınlaştırmayı sıfırla",
  "codeBlock.mermaid.source": "Kaynak",
  "codeBlock.mermaid.zoomIn": "Yakınlaştır",
  "codeBlock.mermaid.zoomLevel": "Yakınlaştırma düzeyi",
  "codeBlock.mermaid.zoomOut": "Uzaklaştır",
  "codeBlock.mermaid.zoomToFit": "Görünüme sığdır",
  "codeBlock.mermaid.zoomToPercent": "Yakınlaştırmayı %{percent} olarak ayarla",
  "codeBlock.wrapLines": "Satırları kaydır",
  "codeViewer.binary":
    "Bu dosya ikili veri içeriyor gibi görünüyor ve henüz kod olarak önizlenemiyor.",
  "codeViewer.close": "Kod görüntüleyiciyi kapat",
  "codeViewer.comment.add": "Yorum ekle",
  "codeViewer.comment.addTooltip":
    "Yorum eklemek için tıklayın veya sürükleyin",
  "codeViewer.comment.commentLabel": "Yorum",
  "codeViewer.comment.contextLabel": "Kod bağlamı",
  "codeViewer.comment.delete": "Yorumu sil",
  "codeViewer.comment.line": "{line}. satıra yorum ekle",
  "codeViewer.comment.placeholder": "Bu kod için isteğe bağlı yorum...",
  "codeViewer.comment.range":
    "{startLine}–{endLine} arasındaki satırlara yorum ekle",
  "codeViewer.comment.submit": "Sohbete ekle",
  "codeViewer.empty": "Dosya boş",
  "codeViewer.excel.sheetTabs": "Çalışma kitabındaki sayfalar",
  "codeViewer.fileMissing": "Dosya yok veya bu ortam dosya yoluna erişemiyor.",
  "codeViewer.fileTooLarge":
    "Bu dosya 512 KB’lık önizleme sınırını aşıyor. İçeriğin tamamını görmek için dosyayı başka bir düzenleyicide açın.",
  "codeViewer.imageUnavailable": "Bu görsel şu anda önizlenemiyor.",
  "codeViewer.loadingFile": "Dosya yükleniyor...",
  "codeViewer.loadingImage": "Görsel önizlemesi yükleniyor...",
  "codeViewer.loadingMedia": "Medya önizlemesi yükleniyor...",
  "codeViewer.loadingPdf": "PDF önizlemesi yükleniyor...",
  "codeViewer.loadingPptx": "Sunum önizlemesi yükleniyor...",
  "codeViewer.markdownMode": "Markdown",
  "codeViewer.markdownPreview": "Önizleme",
  "codeViewer.markdownSource": "Kaynak",
  "codeViewer.mediaLoadFailed":
    "Medya yüklenemedi. Daha sonra tekrar deneyin veya harici bir uygulamada açın.",
  "codeViewer.mediaUnavailable": "Bu medya şu anda önizlenemiyor.",
  "codeViewer.mediaUnsupported": "Bu ortam bu medya biçimini oynatamıyor.",
  "codeViewer.officeTooLarge":
    "Bu Office dosyası önizleme için çok büyük (en fazla 25 MB).",
  "codeViewer.officeUnavailable": "Bu Office dosyası önizlenemiyor.",
  "codeViewer.openSourcePreview": "Kaynak kod önizlemesi",
  "codeViewer.partialPreview": "İlk 512 KB gösteriliyor",
  "codeViewer.partialPreviewBanner":
    "Dosya önizleme sınırını aşıyor. Başka bir araçla açın.",
  "codeViewer.partialPreviewHint":
    "Dosya büyük olduğu için yalnızca ilk 512 KB gösteriliyor. İçeriğin tamamını görmek için Aç seçeneğini kullanın.",
  "codeViewer.pdf.loadError": "PDF yüklenemedi",
  "codeViewer.pdf.loading": "PDF yükleniyor...",
  "codeViewer.pdf.nextPage": "Sonraki sayfa",
  "codeViewer.pdf.noData": "PDF verisi yok",
  "codeViewer.pdf.pageInput": "Sayfa numarası",
  "codeViewer.pdf.previousPage": "Önceki sayfa",
  "codeViewer.pdf.zoomIn": "Yakınlaştır",
  "codeViewer.pdf.zoomOut": "Uzaklaştır",
  "codeViewer.pdfUnavailable": "Bu PDF şu anda önizlenemiyor.",
  "codeViewer.pptx.addToConversation": "Sohbete ekle",
  "codeViewer.pptx.aiEdit": "Yapay zekâ ile düzenle",
  "codeViewer.pptx.cancelAiEdit": "İptal",
  "codeViewer.pptx.commentPlaceholder": "Bu öğeye yorum ekle",
  "codeViewer.pptx.exitElementSelection": "Seçim modundan çık",
  "codeViewer.pptx.exportPdf": "PDF olarak dışa aktar",
  "codeViewer.pptx.exportPdfFailed": "PDF dışa aktarılamadı",
  "codeViewer.pptx.exportPdfSuccess": "PDF şu konuma kaydedildi: {path}",
  "codeViewer.pptx.exportingPdf": "PDF dışa aktarılıyor...",
  "codeViewer.pptx.fileTooLarge":
    "Bu sunum 64 MB’lık önizleme sınırını aşıyor.",
  "codeViewer.pptx.incomplete":
    "Bu sunum okunurken değiştiği veya kesildiği için önizlenemiyor. Tekrar deneyin.",
  "codeViewer.pptx.legacyFileTooLarge":
    "Bu uzak ortamda en fazla 8 MB boyutundaki sunumlar önizlenebilir.",
  "codeViewer.pptx.loadError": "Sunum yüklenemedi",
  "codeViewer.pptx.loading": "Sunum yükleniyor...",
  "codeViewer.pptx.nextPage": "Sonraki slayt",
  "codeViewer.pptx.noSlides": "Bu sunumda slayt yok",
  "codeViewer.pptx.pageInput": "Slayt numarası",
  "codeViewer.pptx.previousPage": "Önceki slayt",
  "codeViewer.pptx.selectElement": "Öğe seç",
  "codeViewer.pptx.thumbnail": "Slayt {pageNumber}",
  "codeViewer.pptx.thumbnails": "Slayt küçük resimleri",
  "codeViewer.pptx.zoomIn": "Yakınlaştır",
  "codeViewer.pptx.zoomOut": "Uzaklaştır",
  "codeViewer.pptxUnavailable": "Bu sunum şu anda önizlenemiyor.",
  "codeViewer.review.targetLineMissing":
    "Hedef satır yok. Yorum dosyanın başında gösteriliyor.",
  "codeViewer.svgMode": "SVG",
  "codeViewer.svgPreview": "Önizleme",
  "codeViewer.svgSource": "Kod",
  "codeViewer.title": "Kod görüntüleyici",
  "codeViewer.viewCode": "Kodu görüntüle",
  "codeViewer.viewDiff": "Farkları görüntüle",
  "codeViewer.wrapLines": "Satırları kaydır",
  "codingPlan.quotaReset.completed": "Sıfırlandı",
  "codingPlan.quotaReset.completedAt": "Sıfırlanma zamanı: {time}",
  "codingPlan.quotaReset.confirm": "Sıfırla",
  "codingPlan.quotaReset.confirmAria":
    "5 saatlik kotanın sıfırlanmasını onayla",
  "codingPlan.quotaReset.confirmAriaWeek":
    "Haftalık kotanın sıfırlanmasını onayla",
  "codingPlan.quotaReset.confirmTitle": "5 saatlik kotanız sıfırlansın mı?",
  "codingPlan.quotaReset.confirmTitleWeek":
    "Bu haftanın kotası sıfırlansın mı?",
  "codingPlan.quotaReset.contextReminder.available":
    "{count} sıfırlama hakkı var",
  "codingPlan.quotaReset.contextReminder.dismiss": "Hatırlatmayı kapat",
  "codingPlan.quotaReset.contextReminder.expiresIn":
    "Sıfırlama hakkının bitimine kalan süre",
  "codingPlan.quotaReset.countdown.daysHours": "{days} gün {hours} sa",
  "codingPlan.quotaReset.countdown.daysOnly": "{days} gün",
  "codingPlan.quotaReset.countdown.hoursMinutes": "{hours} sa {minutes} dk",
  "codingPlan.quotaReset.countdown.hoursOnly": "{hours} sa",
  "codingPlan.quotaReset.countdown.minutesSeconds": "{minutes} dk {seconds} sn",
  "codingPlan.quotaReset.dialog.back": "Geri",
  "codingPlan.quotaReset.dialog.confirmHint":
    "Bu işlem 1 sıfırlama hakkı kullanır (son kullanma tarihi: {date}) ve geri alınamaz.",
  "codingPlan.quotaReset.dialog.expiresIn": "{time} sonra sona erer",
  "codingPlan.quotaReset.dialog.expiresInSoonest":
    "İlk hakkın süresi {time} sonra dolar",
  "codingPlan.quotaReset.dialog.fiveHour": "5 saatlik kotayı sıfırlama",
  "codingPlan.quotaReset.dialog.itemCount": "×{count}",
  "codingPlan.quotaReset.dialog.remaining": "Kalan kota",
  "codingPlan.quotaReset.dialog.resettable": "Kullanılabilir sıfırlama hakları",
  "codingPlan.quotaReset.dialog.title": "Sıfırlanabilir kota",
  "codingPlan.quotaReset.dialog.week": "Haftalık kotayı sıfırlama",
  "codingPlan.quotaReset.done": "5 saatlik kota sıfırlandı",
  "codingPlan.quotaReset.doneWeek": "Haftalık kota sıfırlandı",
  "codingPlan.quotaReset.expiresIn": "{time} sonra sona erer",
  "codingPlan.quotaReset.failed":
    "Sıfırlama başarısız oldu. Lütfen tekrar deneyin.",
  "codingPlan.quotaReset.openDialog": "{count} sıfırlama hakkı al",
  "codingPlan.quotaReset.opportunity": "{count} sıfırlama hakkı var",
  "codingPlan.quotaReset.processing": "5 saatlik kota sıfırlanıyor...",
  "codingPlan.quotaReset.processingWeek": "Haftalık kota sıfırlanıyor...",
  "codingPlan.quotaReset.reset": "Sıfırla",
  "codingPlan.quotaReset.resetAria": "5 saatlik kotayı sıfırla",
  "codingPlan.quotaReset.resetAriaWeek": "Haftalık kotayı sıfırla",
  "codingPlan.quotaReset.success": "Sıfırlama başarılı",
  "collab.presence.hint":
    "İş birliği bağlı; düzenlemeleriniz diğer üyelerle gerçek zamanlı eşitleniyor.",
  "collab.presence.online": "{count} çevrimiçi",
  "collab.presence.onlySelf": "Yalnızca siz",
  "collab.presence.reconnecting": "Yeniden bağlanıyor",
  "collab.presence.tooltip": "Çevrimiçi: {names}",
  "collab.presence.unavailable": "İş birliği kapalı",
  "commandCenter.clearHistory": "Arama geçmişini temizle",
  "commandCenter.collapseHistory": "Arama geçmişini daralt",
  "commandCenter.empty.recentChanges":
    "Geçerli görevde yakın zamanda değişiklik yapılmadı",
  "commandCenter.empty.recentTasks": "Yakın zamanda görev yok",
  "commandCenter.expandHistory": "Arama geçmişini genişlet",
  "commandCenter.history": "Arama geçmişi",
  "commandCenter.moreResults": "Daha fazla sonuç göster",
  "commandCenter.noResults": "İlgili sonuç bulunamadı",
  "commandCenter.open": "Ara",
  "commandCenter.placeholder": "İşlem, görev veya dosya ara",
  "commandCenter.scope.all": "Tümü",
  "commandCenter.scope.commands": "İşlemler",
  "commandCenter.scope.conversations": "Görevler",
  "commandCenter.scope.files": "Dosyalar",
  "commandCenter.scopeTabs": "Komut merkezi bölümleri",
  "commandCenter.section.commands": "Hızlı işlemler",
  "commandCenter.section.conversations": "Görevler",
  "commandCenter.section.files": "Dosyalar",
  "commandCenter.section.recentChanges": "Son değişiklikler",
  "commandCenter.section.recentTasks": "Son görevler",
  "common.back": "Geri",
  "common.cancel": "İptal",
  "common.close": "Kapat",
  "common.confirm": "Onayla",
  "common.connecting": "Bağlanılıyor...",
  "common.delete": "Sil",
  "common.generating": "Oluşturuluyor...",
  "common.listSeparator": ", ",
  "common.loading": "Yükleniyor...",
  "common.more": "Daha fazla",
  "common.next": "İleri",
  "common.open": "Aç",
  "common.refresh": "Yenile",
  "common.retry": "Tekrar dene",
  "common.save": "Kaydet",
  "common.saving": "Kaydediliyor...",
  "confirmDialog.archivedTaskDeleteDescription":
    "Görevler, görev listesinden ve arşivden kaldırılacak.",
  "confirmDialog.archivedTaskDeleteTitle": "Arşivlenmiş bu görev silinsin mi?",
  "confirmDialog.projectRemoveDescription":
    "“{projectName}” projesi kenar çubuğundan kaldırılacak, ancak diskteki dosyalar olduğu gibi kalacak.",
  "confirmDialog.projectRemoveTitle": "Bu proje kaldırılsın mı?",
  "confirmDialog.taskArchiveDescription":
    "Mevcut görev listesinden çıkıp Ayarlar'daki Arşivlenen görevler bölümüne geçecek; oradan daha sonra kalıcı olarak silebilirsiniz.",
  "confirmDialog.taskArchiveSkipNextTime": "Bir daha sorma",
  "confirmDialog.taskArchiveTitle": "“{taskTitle}” arşivlensin mi?",
  "confirmDialog.taskDeleteDescription":
    "Bu, görevi bu cihazdan kalıcı olarak siler. Sonradan Quin Work'ten kurtarılamaz, bu yüzden dikkatli ilerleyin.",
  "confirmDialog.taskDeleteTitle": "Bu görev silinsin mi?",
  "conversationShare.artifact.dashboardInvalid": "Pano görüntülenemiyor",
  "conversationShare.artifact.dashboardUnavailable": "Panoya erişilemiyor",
  "conversationShare.artifact.limitExceeded": "Paylaşım boyutu sınırı aşıldı",
  "conversationShare.artifact.loading": "Yükleniyor…",
  "conversationShare.artifact.notIncluded": "Bu çıktı paylaşıma dahil edilmedi",
  "conversationShare.artifact.openDownload": "Aç / indir",
  "conversationShare.artifact.openFile": "Dosyayı aç",
  "conversationShare.artifact.previewFailed":
    "Önizleme yüklenemedi. Dosyayı açmayı deneyin.",
  "conversationShare.artifact.resourceUnavailable": "Kaynağa erişilemiyor",
  "conversationShare.artifact.sourceUnavailable": "Kaynağa erişilemiyor",
  "conversationShare.artifact.unsupported":
    "Bu paylaşımda bu tür desteklenmiyor",
  "conversationShare.capturedSnapshot": "Paylaşım anındaki görüntü",
  "conversationShare.copyFailed": "Paylaşım bağlantısı kopyalanamadı",
  "conversationShare.copyLink": "Bağlantıyı kopyala",
  "conversationShare.copySucceeded": "Paylaşım bağlantısı kopyalandı",
  "conversationShare.disclosure.checkbox": "Kontrol ettim, hassas bilgi yok.",
  "conversationShare.disclosure.description": "Otomatik denetim yapılmaz.",
  "conversationShare.disclosure.scope.conversation":
    "Sohbet içeriği: kullanıcı mesajları, asistan yanıtları ve görev başlıkları",
  "conversationShare.disclosure.scope.note":
    "Sistem bu içeriği otomatik olarak taramaz veya hassas bilgileri maskelemez. Paylaşmadan önce her öğeyi inceleyin.",
  "conversationShare.disclosure.scope.reviewLabel": "Şu alanları inceleyin",
  "conversationShare.disclosure.scope.sensitive":
    "Kimlik bilgileri, token'lar, parolalar, özel anahtarlar, dahili adresler ve kişisel bilgiler",
  "conversationShare.disclosure.scope.sensitiveLabel":
    "Dikkatlice kontrol edin",
  "conversationShare.disclosure.scope.title": "İnceleme kapsamı",
  "conversationShare.disclosure.scope.trigger": "Neleri kontrol etmeliyim?",
  "conversationShare.error.activeSubagent":
    "Seçili alt görevlerden biri hâlâ çalışıyor. Paylaşmadan önce tamamlanmasını bekleyin.",
  "conversationShare.error.activeToolCall":
    "Seçili araç çağrılarından biri hâlâ etkin. Paylaşmadan önce tamamlanmasını bekleyin.",
  "conversationShare.error.artifactChanged":
    "Önizlenen dosyalardan biri paylaşımdan önce değişti. Önizleme dosyasını yeniden oluşturup tekrar deneyin.",
  "conversationShare.error.artifactExtensionMissing":
    "Önizlenen dosyalardan birinin geçerli bir uzantısı yok. Dosyayı kontrol edip tekrar deneyin.",
  "conversationShare.error.artifactManifest":
    "Önizleme dosyası listesi eksik. Dosyayı yeniden oluşturup paylaşım panelini yenileyin.",
  "conversationShare.error.artifactNotAllowed":
    "Önizlenen dosyalardan birinin türü paylaşım için desteklenmiyor. İlgili sohbeti seçimden çıkarıp tekrar deneyin.",
  "conversationShare.error.artifactOutsideWorkspace":
    "Önizlenen dosyalardan biri geçerli çalışma alanının dışında. Dosyayı yeniden oluşturun veya çalışma alanına taşıyıp tekrar deneyin.",
  "conversationShare.error.artifactReadFailed":
    "Önizlenen dosyalardan biri okunamadı. Dosyanın hâlâ mevcut ve erişilebilir olduğunu kontrol edip tekrar deneyin.",
  "conversationShare.error.artifactSizeLimit":
    "Bir dosya, dosya başına boyut sınırını aşıyor. İlgili turu seçimden çıkarın veya daha küçük bir dosya kullanın, ardından tekrar deneyin.",
  "conversationShare.error.artifactTypeNotAllowed":
    "Önizlenen dosyalardan birinin türü paylaşıma uygun değil. İlgili turu seçimden çıkarıp tekrar deneyin.",
  "conversationShare.error.authenticationRequired":
    "Paylaşmadan önce Quin'da oturum açın. Oturumunuz zaten açıksa yeniden oturum açıp tekrar deneyin.",
  "conversationShare.error.connectionUnavailable":
    "Masaüstü bağlantısı henüz hazır değil. Paylaşım panelini yeniden açıp tekrar deneyin.",
  "conversationShare.error.disclosureRequired":
    "Bağlantıyı oluşturmadan önce paylaşılacak içeriği gözden geçirip onaylayın.",
  "conversationShare.error.featureDisabled":
    "Paylaşım şu anda kullanılamıyor. Daha sonra tekrar deneyin.",
  "conversationShare.error.inlineToolImage":
    "Seçili turlardan birinde, aracın yanıtına gömülü bir görsel desteklenmiyor. Bu turu seçimden çıkarıp tekrar deneyin.",
  "conversationShare.error.inputAttachment":
    "Kullanıcı mesajındaki bir ek paylaşılamadı. Ekin hâlâ mevcut olduğunu kontrol edip tekrar deneyin.",
  "conversationShare.error.invalidContract":
    "Quin, paylaşım hizmetinin yanıtını okuyamadığı için paylaşım tamamlanamadı. Daha sonra tekrar deneyin. Sorun devam ederse Hata ayrıntıları bölümünden istek kimliğini kopyalayıp destek ekibiyle iletişime geçin.",
  "conversationShare.error.invalidContractHttp":
    "Paylaşım hizmeti HTTP {status} yanıtını verdi. Tekrar deneyin. Sorun devam ederse hata ayrıntılarını iletin.",
  "conversationShare.error.invalidConversation":
    "Seçili sohbet yayımlanamıyor. Son turları seçimden çıkarıp tekrar deneyin. Sorun devam ederse hata ayrıntılarından istek kimliğini kopyalayıp sorunu bu kimlikle bildirin.",
  "conversationShare.error.invalidSelection":
    "Seçili sohbet değişti. Paylaşım panelini yeniden açıp sohbeti tekrar seçin.",
  "conversationShare.error.limitExceeded":
    "Seçili sohbet veya dosyaları paylaşım sınırını aşıyor. Daha az sohbet seçin.",
  "conversationShare.error.missingProductTurn":
    "Seçili sohbet eksik. Paylaşım panelini yeniden açıp turu tekrar seçin.",
  "conversationShare.error.network":
    "Paylaşım bağlantısı kesildi veya zaman aşımına uğradı. Ağ bağlantınızı kontrol edip tekrar deneyin.",
  "conversationShare.error.noShareableContent":
    "Seçiminizde paylaşılabilir içerik yok. Başka turlar seçin.",
  "conversationShare.error.payloadLimit":
    "Seçili sohbet veya dosyalar paylaşım sınırını aşıyor. Daha az içerik seçip tekrar deneyin.",
  "conversationShare.error.rateLimited":
    "Çok fazla paylaşım denemesi yapıldı. Biraz bekleyip tekrar deneyin.",
  "conversationShare.error.runningTurn":
    "Seçili turlardan biri hâlâ sürüyor. Bu turu seçimden çıkarın ve paylaşmadan önce tamamlanmasını bekleyin.",
  "conversationShare.error.safetyCheckTimeout":
    "Paylaşımın güvenlik denetimi zaman aşımına uğradı. Daha sonra tekrar deneyin.",
  "conversationShare.error.streamingRow":
    "Seçili yanıtlardan biri hâlâ aktarılıyor. Paylaşmadan önce turun tamamlanmasını bekleyin.",
  "conversationShare.error.summary":
    "Paylaşım başarısız oldu. {count} sorun bulundu. Ayrıntılar için paylaşım paneline bakın.",
  "conversationShare.error.unsafeUrl":
    "Seçili içerikte yerel veya gömülü bir dosya URL'si var. Paylaşmadan önce bu URL'yi kaldırın.",
  "conversationShare.error.unsupportedTimeline":
    "Seçili turlardan biri desteklenmeyen bir dallanma veya geri yükleme kaydı içeriyor. Bu turu seçimden çıkarıp tekrar deneyin.",
  "conversationShare.error.uploadFailed":
    "Yükleme tamamlanmadı veya paylaşımın durumu değişti. Tekrar deneyin.",
  "conversationShare.expiry.genericDays": "{count} gün",
  "conversationShare.expiry.label": "Süre",
  "conversationShare.expiry.oneDay": "1 gün",
  "conversationShare.expiry.oneHour": "1 saat",
  "conversationShare.expiry.sevenDays": "7 gün",
  "conversationShare.expiry.thirtyDays": "30 gün",
  "conversationShare.generatingLink": "Paylaşım bağlantısı oluşturuluyor",
  "conversationShare.import.committing": "Paylaşılan sohbet oluşturuluyor",
  "conversationShare.import.dividerLabel": "Paylaşımdan içe aktarıldı",
  "conversationShare.import.downloading":
    "Paylaşılan dosyalar indiriliyor: {completed}/{total}",
  "conversationShare.import.expired":
    "Paylaşımın süresi doldu. Paylaşan kişiden yeni bir paylaşım oluşturmasını isteyin.",
  "conversationShare.import.failed":
    "Paylaşım içe aktarılamadı. Daha sonra yeniden deneyin. Sorun sürerse destek ekibiyle iletişime geçin.",
  "conversationShare.import.failedWithArtifact":
    "Paylaşılan {artifactDisplayName} dosyası indirilemedi. Ağ bağlantınızı kontrol edip yeniden deneyin.",
  "conversationShare.import.fallbackDefaultWorkspace":
    "Paylaşımdan içe aktarıldı: {title}. Kullanılabilir bir hedef çalışma alanı bulunamadığı için oturum varsayılan çalışma alanında oluşturuldu: {workspacePath}.",
  "conversationShare.import.fallbackRemoteWorkspace":
    "Paylaşımdan içe aktarıldı: {title}. Geçerli çalışma alanı uzak bir çalışma alanı. Uzak çalışma alanlarına içe aktarma henüz desteklenmediği için oturum yerel çalışma alanında oluşturuldu: {workspacePath}.",
  "conversationShare.import.installing": "Paylaşılan dosyalar kuruluyor",
  "conversationShare.import.integrityFailed":
    "Paylaşım doğrulanamadı. Paylaşan kişiden yeni bir bağlantı oluşturmasını isteyin.",
  "conversationShare.import.integrityFailedWithArtifact":
    "Paylaşılan {artifactDisplayName} dosyası doğrulanamadığı için içe aktarma durduruldu. Paylaşan kişiden yeni bir bağlantı oluşturmasını isteyin.",
  "conversationShare.import.loginRequired":
    "Bu paylaşımı içe aktarmak için oturum açmanız gerekiyor. Quin'da oturum açıp yeniden deneyin.",
  "conversationShare.import.notFound":
    "Paylaşım bulunamadı veya erişim reddedildi. Bağlantıyı ve hesabınızı kontrol edin.",
  "conversationShare.import.retry": "Yeniden dene",
  "conversationShare.import.source": "Paylaşımdan içe aktarıldı: {title}",
  "conversationShare.issue.activeSubagent":
    "{turnOrdinal}. turda bir alt görev hâlâ çalışıyor. Tamamlanmasını bekleyin veya turu seçimden çıkarın.",
  "conversationShare.issue.activeToolCall":
    "{turnOrdinal}. turda tamamlanmamış bir araç çağrısı var. Bu turu seçimden çıkarın.",
  "conversationShare.issue.artifactChanged":
    "{turnOrdinal}. tur: {artifactDisplayName} okunurken değişti. Dosyayı yeniden oluşturup tekrar deneyin.",
  "conversationShare.issue.artifactCountLimit":
    "Sohbette {actual} çıktı var. En fazla {limit} çıktı paylaşılabilir. Daha az tur seçin.",
  "conversationShare.issue.artifactExtensionMissing":
    "{turnOrdinal}. tur: Önizleme dosyasının geçerli bir uzantısı yok. Dosya adını kontrol edip tekrar deneyin.",
  "conversationShare.issue.artifactManifest":
    "Önizleme dosyaları listesinde yinelenen veya eksik kayıtlar var. Dosyaları yeniden oluşturup paylaşım panelini yenileyin.",
  "conversationShare.issue.artifactOutsideWorkspace":
    "{turnOrdinal}. tur: Önizleme dosyası geçerli çalışma alanının dışında. Dosyayı çalışma alanına taşıyın veya yeniden oluşturun, ardından tekrar deneyin.",
  "conversationShare.issue.artifactReadFailed":
    "{turnOrdinal}. tur: {artifactDisplayName} okunamadı. Dosyanın hâlâ mevcut ve erişilebilir olduğunu kontrol edin.",
  "conversationShare.issue.artifactSizeLimit":
    "{artifactDisplayName} dosyasının boyutu {actual}. Bu boyut, dosya başına {limit} sınırını aşıyor. Turu seçimden çıkarın veya dosyayı daha küçük boyutta yeniden oluşturun.",
  "conversationShare.issue.artifactTotalSizeLimit":
    "Çıktıların toplam boyutu ({actual}) izin verilen sınırı ({limit}) aşıyor. Çıktıları azaltın veya ilgili turları seçimden çıkarın.",
  "conversationShare.issue.artifactTypeNotAllowed":
    "{turnOrdinal}. tur: {artifactDisplayName} ({artifactType}) paylaşılamıyor ve atlanacak. Desteklenen türler: {allowedFormats}.",
  "conversationShare.issue.clientRequestIdLabel": "İstemci istek kimliği",
  "conversationShare.issue.codeLabel": "Hata kodu",
  "conversationShare.issue.contentUnavailable":
    "İş akışındaki bazı içerikler özet olarak paylaşılıyor. Hangi içeriklere erişilebildiğini görmek için paylaşımdaki notlara bakın.",
  "conversationShare.issue.copyRequestId": "İstek kimliğini kopyala",
  "conversationShare.issue.deselectTurn": "Bu turu seçimden çıkar",
  "conversationShare.issue.details": "Hata ayrıntıları",
  "conversationShare.issue.inlineToolImage":
    "{turnOrdinal}. turda aracın yanıtına gömülü bir görsel var. Bu görsel herkese açık bir paylaşıma dahil edilemiyor.",
  "conversationShare.issue.inputAttachment":
    "{turnOrdinal}. turda kullanıcı mesajına eklenmiş bir dosya var. Bu sürüm bu tür ekleri desteklemiyor. Bu turu seçimden çıkarın.",
  "conversationShare.issue.inputAttachmentUnavailable":
    "{turnOrdinal}. turda kullanıcı mesajına eklenmiş bir dosya var. Dosya artık mevcut değil veya okunamıyor.",
  "conversationShare.issue.invalidConversation":
    "Seçili sohbet eksik. Etkilenen turları seçimden çıkarıp tekrar deneyin.",
  "conversationShare.issue.invalidSelection":
    "Seçili turlar değişti. Seçim ekranına dönüp turları tekrar seçin.",
  "conversationShare.issue.missingProductTurn":
    "Seçimde tur kimliği eksik. Sohbeti yeniden seçin.",
  "conversationShare.issue.more": "Gösterilmeyen {count} sorun daha var.",
  "conversationShare.issue.noShareableContent":
    "Seçiminizde paylaşılabilir içerik yok. Başka turlar seçin.",
  "conversationShare.issue.payloadSizeLimit":
    "Paylaşım isteğinin boyutu ({actual}) izin verilen sınırı ({limit}) aşıyor. Daha az tur veya çıktı seçin.",
  "conversationShare.issue.requestIdLabel": "Sunucu istek kimliği",
  "conversationShare.issue.requestIdMissing":
    "Sunucudan istek kimliği alınmadı.",
  "conversationShare.issue.retryPreflight": "Yeniden denetle",
  "conversationShare.issue.rowsLimit":
    "Sohbette {actual} satır var. En fazla {limit} satır paylaşılabilir. Daha az tur seçin.",
  "conversationShare.issue.runningTurn":
    "{turnOrdinal}. tur hâlâ sürüyor. Tamamlanmasını bekleyin veya turu seçimden çıkarın.",
  "conversationShare.issue.staleConversation":
    "Paylaşım hazırlanırken sohbet değişti. Seçim ekranına dönüp tekrar deneyin.",
  "conversationShare.issue.streamingRow":
    "{turnOrdinal}. turda yanıt hâlâ oluşturuluyor. Tamamlanmasını bekleyin veya turu seçimden çıkarın.",
  "conversationShare.issue.unknown":
    "Paylaşım {phase} aşamasında başarısız oldu; nedeni belirlenemedi. Tekrar deneyin ve sürerse hata ayrıntılarını iletin.",
  "conversationShare.issue.unsafeUrl":
    "{turnOrdinal}. turda yerel veya gömülü bir dosya adresi var. Bu tür adresler desteklenmiyor. Adresi kaldırıp tekrar deneyin.",
  "conversationShare.issue.unsupportedTimeline":
    "{turnOrdinal}. turda herkese açık bir paylaşıma dahil edilemeyen bir zaman çizelgesi kaydı var.",
  "conversationShare.issue.uploadIncomplete":
    "{artifactDisplayName} için alınan yükleme onayı dosyayla eşleşmiyor. Dosyanın değişmediğinden emin olup yeniden deneyin.",
  "conversationShare.manage.cancel": "İptal",
  "conversationShare.manage.copied": "Kopyalandı",
  "conversationShare.manage.copyLink": "Bağlantıyı kopyala",
  "conversationShare.manage.createdAt": "Oluşturulma zamanı: {time}",
  "conversationShare.manage.emptyDescription":
    "Paylaştığınız sohbetler burada görünür. Süresi dolan paylaşımlar gösterilmez.",
  "conversationShare.manage.emptyTitle": "Etkin paylaşım yok",
  "conversationShare.manage.expiresAt": "Bitiş zamanı: {time}",
  "conversationShare.manage.importImportable": "İçe aktarılabilir",
  "conversationShare.manage.importReadonly": "Yalnızca görüntüleme",
  "conversationShare.manage.loadFailed": "Paylaşımlarınız yüklenemedi.",
  "conversationShare.manage.loadMore": "Daha fazla yükle",
  "conversationShare.manage.loadMoreFailed":
    "Daha fazla paylaşım yüklenemedi. Tekrar deneyin.",
  "conversationShare.manage.loading": "Yükleniyor...",
  "conversationShare.manage.loadingMore": "Yükleniyor...",
  "conversationShare.manage.login": "Oturum aç",
  "conversationShare.manage.loginDescription":
    "Paylaşımları oluştururken kullandığınız hesapla oturum açın.",
  "conversationShare.manage.loginTitle":
    "Paylaşımlarınızı yönetmek için oturum açın",
  "conversationShare.manage.more": "Diğer işlemler",
  "conversationShare.manage.nav": "Paylaşımlar",
  "conversationShare.manage.open": "Paylaşım sayfasını aç",
  "conversationShare.manage.remainingDay": "1 gün kaldı",
  "conversationShare.manage.remainingDays": "{count} gün kaldı",
  "conversationShare.manage.remainingHour": "1 saat kaldı",
  "conversationShare.manage.remainingHours": "{count} saat kaldı",
  "conversationShare.manage.remainingLessThanHour": "1 saatten az kaldı",
  "conversationShare.manage.remove": "Sil",
  "conversationShare.manage.removeDescription":
    "Bağlantı kalıcı olarak devre dışı kalır ve paylaşılan içerik kaldırılır. Bu işlemi geri alamazsınız.",
  "conversationShare.manage.removeTitle": "Bu paylaşım silinsin mi?",
  "conversationShare.manage.restore": "Paylaşımı sürdür",
  "conversationShare.manage.retry": "Tekrar dene",
  "conversationShare.manage.revoke": "Paylaşımı durdur",
  "conversationShare.manage.revokeDescription":
    "Bağlantı hemen devre dışı kalır. Paylaşımı daha sonra sürdürebilirsiniz. Zaten açık olan sayfalardaki indirme bağlantılarının süresi kısa süre içinde dolar. İçe aktarılan kopyalar etkilenmez.",
  "conversationShare.manage.revokeTitle": "Bu paylaşım durdurulsun mu?",
  "conversationShare.manage.rowFailed": "İşlem başarısız oldu. Tekrar deneyin.",
  "conversationShare.manage.rowRateLimited":
    "Çok fazla istek gönderildi. Daha sonra tekrar deneyin.",
  "conversationShare.manage.rowRemovedNotice":
    "Artık erişilemeyen bir paylaşım listeden kaldırıldı.",
  "conversationShare.manage.statusActive": "Etkin",
  "conversationShare.manage.statusRevoked": "Durduruldu",
  "conversationShare.manage.visibilityLink": "Bağlantıya sahip herkes",
  "conversationShare.manage.visibilityPrivate": "Yalnızca ben",
  "conversationShare.openLink": "Paylaşım sayfasını aç",
  "conversationShare.partial.cancel": "İptal",
  "conversationShare.partial.confirm": "Paylaşım bağlantısı oluştur",
  "conversationShare.partial.empty": "Paylaşılabilecek tamamlanmış sohbet yok",
  "conversationShare.partial.panelLabel": "Paylaşılacak sohbetleri seçin",
  "conversationShare.partial.preflightBlocked":
    "Bazı içerikler paylaşılamıyor. Önce aşağıdaki sorunları giderin.",
  "conversationShare.partial.preflightChecking":
    "Paylaşılacak içerik denetleniyor...",
  "conversationShare.partial.preflightDeferred":
    "Bazı dosyalar henüz denetlenemiyor. Yayımlama sırasında yeniden doğrulanacak.",
  "conversationShare.partial.preflightSkipped":
    "{count} dosya paylaşıma dahil edilmeyecek. Devam ederseniz atlanacaklar.",
  "conversationShare.partial.publishing": "Oluşturuluyor...",
  "conversationShare.partial.selectAll": "Tümünü seç",
  "conversationShare.partial.selectionCount": "{selected}/{total}",
  "conversationShare.permission.linkEditor":
    "Bağlantıyla içe aktarma ve devam etme",
  "conversationShare.permission.linkEditorSummary":
    "Bağlantıyla içe aktarma ve devam etme",
  "conversationShare.permission.linkViewer": "Bağlantıyla yalnızca görüntüleme",
  "conversationShare.permission.linkViewerSummary":
    "Bağlantıyla yalnızca görüntüleme",
  "conversationShare.permission.private": "Yalnızca ben",
  "conversationShare.permission.privateSummary": "Yalnızca ben",
  "conversationShare.permissionLabel": "Erişim",
  "conversationShare.phase.checking": "Yayımlama sonucunu doğrula",
  "conversationShare.phase.checkingPending":
    "Yüklemenin tamamlanması bekleniyor",
  "conversationShare.phase.collecting": "İçeriği hazırla",
  "conversationShare.phase.collectingComplete": "Sohbet ve çıktılar hazır",
  "conversationShare.phase.collectingPending": "Başlaması bekleniyor",
  "conversationShare.phase.failed": "Başarısız",
  "conversationShare.phase.uploading": "Çıktıları yükle",
  "conversationShare.phase.uploadingActive":
    "Yükleniyor: {completed} / {total}",
  "conversationShare.phase.uploadingComplete": "Çıktılar yüklendi",
  "conversationShare.phase.uploadingPending":
    "Hazırlığın tamamlanması bekleniyor",
  "conversationShare.popover.title": "Sohbeti paylaş",
  "conversationShare.preflight.reviewDeferred":
    "Bazı dosyaların denetlenmesi gerekiyor · Ayrıntılar",
  "conversationShare.preflight.reviewIssues": "Paylaşım sorunlarını incele",
  "conversationShare.preflight.reviewSkipped":
    "Bazı içerikler eksik olacak · Ayrıntılar",
  "conversationShare.progress.checking": "Yayımlama sonucu doğrulanıyor...",
  "conversationShare.progress.checkingFailed": "Yayımlama sonucu doğrulanamadı",
  "conversationShare.progress.collecting": "Sohbet ve çıktılar toplanıyor...",
  "conversationShare.progress.collectingFailed":
    "Sohbet ve çıktılar toplanamadı",
  "conversationShare.progress.uploading": "Çıktılar yükleniyor...",
  "conversationShare.progress.uploadingFailed": "Çıktılar yüklenemedi",
  "conversationShare.publicWarning":
    "Konuşmaları, araç girdi ve çıktılarını ve yapıtları hassas bilgi açısından kontrol edin.",
  "conversationShare.publish.failedDescription":
    "Aşağıdaki hata nedenini ve ayrıntılarını inceleyin.",
  "conversationShare.publish.failedFooter":
    "Seçiminiz korundu. Hatayı inceleyip yeniden deneyin.",
  "conversationShare.publish.failedTitle": "Paylaşım yayımlanamadı",
  "conversationShare.publish.footerMeta":
    "{selected} sohbet turunu paylaş, {access}",
  "conversationShare.publish.retry": "Bağlantıyı oluşturmayı yeniden dene",
  "conversationShare.publishFailed":
    "Paylaşım bağlantısı oluşturulamadı. Tekrar deneyin.",
  "conversationShare.publishSucceeded": "Paylaşım bağlantısı oluşturuldu",
  "conversationShare.publishSucceededWithSkips":
    "Paylaşım bağlantısı oluşturuldu; {count} dosya atlandı",
  "conversationShare.range.adjust": "Seçimi düzenle",
  "conversationShare.range.all": "Tamamlanan tüm turlar · {count}",
  "conversationShare.range.confirm": "Onayla",
  "conversationShare.range.exceeded": "Sınır {count} satır aşıldı",
  "conversationShare.range.label": "Paylaşılan içerik",
  "conversationShare.range.locate": "Sohbette göster",
  "conversationShare.range.selected": "{count} tur seçildi",
  "conversationShare.result.dismiss": "Paylaşım sonucunu kapat",
  "conversationShare.result.openInBrowser": "Tarayıcıda görüntüle",
  "conversationShare.result.title": "Paylaşım oluşturuldu",
  "conversationShare.shareTitle": "Paylaşım başlığı",
  "conversationShare.trigger": "Paylaş",
  "conversationShare.warning.artifactChangedSkipped":
    "{turnOrdinal}. tur: {artifactDisplayName} paylaşımdan önce değiştiği için atlandı.",
  "conversationShare.warning.artifactSkipped":
    "{turnOrdinal}. tur: {artifactDisplayName} okunamadığı için atlandı. Bu dosyayı paylaşmak istiyorsanız dosyayı yeniden oluşturup tekrar paylaşın.",
  "conversationShare.warning.artifactTypeSkipped":
    "{turnOrdinal}. tur: {artifactDisplayName} ({artifactType}) desteklenmediği için atlandı. Desteklenen türler: {allowedFormats}.",
  "conversationShare.warning.inputAttachmentSkipped":
    "{turnOrdinal}. tur: Kullanıcı mesajındaki ek paylaşıma dahil edilmedi. Turun metni paylaşıldı.",
  "conversationShare.warning.inputAttachmentUnavailable":
    "{turnOrdinal}. tur: {artifactDisplayName} artık mevcut olmadığı veya okunamadığı için atlandı.",
  "conversationShare.warning.summary":
    "Başarıyla paylaşıldı. {count} dosya atlandı ve bağlantıya dahil edilmedi.",
  "conversationShare.workflowPartial":
    "Bu anlık görüntüde bazı iş akışı verilerine erişilemiyor",
  "conversationShare.workflowSnapshot":
    "Bu anlık görüntü araç çalıştırıldığında alındı. Gerçek zamanlı olarak güncellenmez.",
  "conversationShare.workflowUnavailable":
    "İş akışının anlık görüntüsüne erişilemiyor",
  "cua.confirmation.allowAlways": "Her zaman izin ver",
  "cua.confirmation.allowOnce": "Bir kez izin ver",
  "cua.confirmation.deny": "Reddet",
  "cua.confirmation.hint":
    "Bir kez izin verme yalnızca bu eylemi etkiler. Her zaman izin ver, uygulamayı Ayarlar'daki izinli listeye ekler; listeden istediğiniz zaman kaldırabilirsiniz.",
  "cua.confirmation.title": "Quin Work bilgisayarınızı denetlemek istiyor",
  "cua.confirmation.unknownAction": "(bu eylem tek satırda açıklanamıyor)",
  "cuaPermission.grantAlreadySatisfied": "Bu izin zaten verildi.",
  "cuaPermission.live.cancel": "Şimdi değil",
  "cuaPermission.live.confirm": "Yetkilendir",
  "cuaPermission.live.description":
    "Çalışan bir Computer Use görevi için macOS izinleri gerekiyor. Yetkilendirme kılavuzu açılsın mı?",
  "cuaPermission.live.title": "Computer Use için macOS izinleri gerekiyor",
  "cuaPermission.modal.relaunchAppButton": "Quin’u yeniden başlat",
  "cuaPermission.modal.relaunchAppHint":
    "Helper’ı yeniden başlattıktan sonra hâlâ çalışmıyor mu? Helper sürecini tamamen yeniden yüklemek için Quin’u yeniden başlatın.",
  "cuaPermission.modal.restartButton": "Helper’ı yeniden başlat",
  "cuaPermission.modal.restartFailed": "Helper yeniden başlatılamadı: {error}",
  "cuaPermission.modal.restarting": "Helper yeniden başlatılıyor...",
  "cuaPermission.modal.unavailable":
    "Helper’ın izin durumu henüz doğrulanamadı (Helper hâlâ başlatılıyor olabilir). Sistem Ayarları’nı açmadan önce yeniden kontrol edin.",
  "cuaPermission.osFloorDescription":
    "Bu özelliği kullanmadan önce macOS’i yükseltin. Eski sürümlerde izin ayarları tamamlanamaz.",
  "cuaPermission.osFloorTitle":
    "Computer Use için macOS {minimum} veya üzeri gerekiyor (mevcut sürüm yaklaşık macOS {current})",
  "cuaPermission.perm.accessibility": "Erişilebilirlik",
  "cuaPermission.perm.accessibility.purpose":
    "Arayüz öğelerini okumak ve denetlemek, klavye ve fare girdisi üretmek",
  "cuaPermission.perm.screenRecording": "Ekran kaydı",
  "cuaPermission.perm.screenRecording.purpose": "Ekran görüntüsü almak",
  "cuaPermission.probeVerifyingHint":
    "Sistem izni mevcut. Bilgisayar denetiminin ve ekran görüntüsü almanın çalıştığı doğrulanıyor.",
  "cuaPermission.ready": "İzinler hazır",
  "cuaPermission.ready.sessionValidationHint":
    "İlk oturumunuz başladığında Quin, Computer Use araçlarını doğrudan o oturumda doğrulayacak.",
  "cuaPermission.status.granted": "İzin verildi",
  "cuaPermission.status.missing": "İzin eksik",
  "cuaPermission.status.stale": "Yetkilendirmenin doğrulanması gerekiyor",
  "cuaPermission.status.unknown": "Bilinmiyor",
  "cuaPermission.status.verifying": "İzin verildi, doğrulanıyor",
  "cuaPermission.tools.agentUpdateRequired":
    "Bağlı ajanın sürümü, araçların hazır olup olmadığını güvenle kontrol etmek için çok eski. Ajanı güncelleyin veya yeniden başlatın, ardından tekrar kontrol edin.",
  "cuaPermission.tools.preparing":
    "Sistem izinleri ve yerel denetim hazır. Bu oturumun Computer Use araçlarını yüklemesi bekleniyor.",
  "cuaPermission.tools.untrustedRuntime":
    "Computer Use araçları bulundu ancak doğrulanmış Quin eklentisinden gelmiyorlar. Eklenti kurulumunu gözden geçirip yeniden kontrol edin.",
  "debugInfo.copied": "Kopyalandı",
  "debugInfo.provider": "Sağlayıcı",
  "debugInfo.sessionId": "Oturum kimliği",
  "debugInfo.taskId": "Görev kimliği",
  "debugInfo.traceId": "İz kimliği",
  "desktopMenu.help.checkingForUpdates": "Güncellemeler denetleniyor...",
  "desktopMenu.help.downloadingUpdateProgress":
    "Güncelleme indiriliyor... {progress}",
  "desktopMenu.help.downloadingUpdateVersion":
    "{version} güncellemesi indiriliyor...",
  "desktopMenu.help.restartToUpdate":
    "Güncellemek için yeniden başlat ({version})",
  "desktopMenu.help.restartUpdateAction": "Güncellemek için yeniden başlat",
  "desktopMenu.help.updateAvailableVersion": "{version} güncellemesi mevcut",
  "developerTools.loadError":
    "Hata ayıklama verileri okunamadı. Yeniden deneniyor. Önceki kayıtlar güncelliğini yitirmiş olabilir.",
  "developerTools.network.attempt": "Deneme",
  "developerTools.network.duration": "Süre",
  "developerTools.network.empty": "Modelin ağ durumuyla ilgili henüz kayıt yok",
  "developerTools.network.http": "HTTP",
  "developerTools.network.model": "Model",
  "developerTools.network.noHeaders": "Başlık kaydedilmedi",
  "developerTools.network.provider": "Sağlayıcı",
  "developerTools.network.requestHeaders": "İstek başlıkları ({count})",
  "developerTools.network.responseHeaders": "Yanıt başlıkları ({count})",
  "developerTools.network.retryDelay":
    "Yeniden denemeden önceki bekleme süresi",
  "developerTools.network.status.completed": "İstek tamamlandı",
  "developerTools.network.status.failed": "İstek başarısız oldu",
  "developerTools.network.status.retry": "Yeniden deneme planlandı",
  "developerTools.network.status.stalled": "Yanıt akışı durakladı",
  "developerTools.network.status.started": "İstek başlatıldı",
  "developerTools.networkSection": "Ağ durumu",
  "developerTools.title": "Geliştirici araçları",
  "developerTools.tokenSection": "Token hata ayıklama",
  "diff.close": "Farklar panelini kapat",
  "diff.error.description":
    "Lütfen daha sonra yeniden deneyin. Alınan hata: {message}",
  "diff.error.title": "Fark verileri yüklenemedi",
  "diff.loading.description":
    "Gerçek fark verileri bu çalışma alanının bulunduğu ortamdan yükleniyor...",
  "diff.placeholder.badge": "Geçici arayüz",
  "diff.placeholder.description":
    "Bu aşamada öncelik sağdaki Fark panelinin arayüzünde. Gerçek Git hizmetleri ve komut çalıştırma desteği daha sonra bağlanacak.",
  "diff.placeholder.toast":
    "Git hizmetinin entegrasyonu henüz tamamlanmadığı için Fark paneli hâlâ geçici arayüz modunda.",
  "diff.preview.truncatedLines":
    "Fark önizlemesi kısaltıldı: Arayüzün akıcı kalması için {count} satır atlandı.",
  "diff.title": "Farklar",
  "diff.toggle": "Farklar panelini göster/gizle",
  "directoryBrowser.errorReadDir": "Dizin okunamadı: {error}",
  "directoryBrowser.errorSystem": "Sistem bilgileri alınamadı",
  "directoryBrowser.go": "Konuma git",
  "directoryBrowser.hideHidden": "Gizli dizinleri gizle",
  "directoryBrowser.noSubdirs": "Alt dizin yok",
  "directoryBrowser.pathPlaceholder": "Yolu girin",
  "directoryBrowser.selectDir": "Çalışma alanını burada aç",
  "directoryBrowser.showHidden": "Gizli dizinleri göster",
  "directoryBrowser.title": "Dizin seç",
  "docker.container": "Konteyner",
  "docker.containerPlaceholder":
    "Konteyner adını veya kimliğini girin, örn. my-container",
  "docker.description":
    "docker exec ve docker cp ile yerel bir kapsayıcıya bağlanın.",
  "docker.inputMode.manual": "Konteyneri elle gir",
  "docker.inputMode.select": "Çalışan bir konteyner seç",
  "docker.loading": "Çalışan konteynerler algılanıyor...",
  "docker.manualContainerHint":
    "Çalışan konteynerlerin listesi eksikse bağlanmak için konteyner adını veya kimliğini elle girin.",
  "docker.noContainers": "Çalışan konteyner yok",
  "docker.selectContainer": "Çalışan bir konteyner seçin",
  "docker.unavailable": "Docker kullanılamıyor",
  "docker.validation.required": "Konteyner adı veya kimliği gerekli",
  "extensions.activation.allow": "Etkinleştir",
  "extensions.activation.allowedToast": "“{plugin}” etkinleştirildi",
  "extensions.activation.decline": "Devre dışı kalsın",
  "extensions.activation.declinedToast":
    "“{plugin}” eklentisinin uzantı kodu çalışmayacak. Kodu etkinleştirmek için Ayarlar'da eklentiyi devre dışı bırakıp yeniden etkinleştirin.",
  "extensions.activation.description":
    "Yeni yüklenen uzantı kodu henüz çalışmıyor",
  "extensions.activation.dialog.body":
    "Oturum izinlerine zaten sahip olan uzantılar: {holders}.\n\n“{plugin}” eklenti mağazasından yeni yüklendi. İçerdiği uzantı kodu henüz çalışmıyor. Uzantı kodu diğer uzantılarla aynı işlemde çalışır. Uzantılar birbirinden yalıtılmaz. Etkinleştirildiğinde bu eklentinin kodu da söz konusu izinleri kullanabilir. Yalnızca güvendiğiniz eklentileri etkinleştirin.\n\nUzantı kodunu devre dışı bırakırsanız eklentinin becerileri ve MCP çalışmaya devam eder.",
  "extensions.activation.dialog.bodyUnknown":
    "Verilen oturum izinleri kontrol edilemedi.\n\n“{plugin}” eklenti mağazasından yeni yüklendi. İçerdiği uzantı kodu henüz çalışmıyor. Uzantı kodu diğer uzantılarla aynı işlemde çalışır. Uzantılar birbirinden yalıtılmaz. Etkinleştirildiğinde bu eklentinin kodu da herhangi bir uzantıya verilmiş tüm izinleri kullanabilir. Yalnızca güvendiğiniz eklentileri etkinleştirin.\n\nUzantı kodunu devre dışı bırakırsanız eklentinin becerileri ve MCP çalışmaya devam eder.",
  "extensions.activation.dialog.title":
    "“{plugin}” eklentisinin uzantı kodu etkinleştirilsin mi?",
  "extensions.activation.failedToast": "Uzantı güncellenemedi",
  "extensions.activation.needsConfirmation": "Onay gerekiyor",
  "extensions.activation.review": "İncele",
  "extensions.grants.dialog.body":
    "Uzantı kodu diğer uzantılarla aynı işlemde çalışır. Uzantılar birbirinden yalıtılmaz. Etkin olan her uzantı teknik olarak burada verilen izinleri kullanabilir. Yalnızca güvendiğiniz eklentileri etkinleştirin.\n\nOkuma: Araç çıktıları dahil tüm oturumların başlıklarını, durumlarını ve sohbetlerin tamamını okuma. Yazma: Bu bilgisayarda oturum oluşturma, herhangi bir oturumu dallandırma, oturuma mesaj gönderme, oturumu kesintiye uğratma, yeniden adlandırma, açma, arşivleme ve sabitleme. Hedef oturum tam erişim modundaysa eklentinin gönderdiği bir mesaj, ajanın araçları doğrudan çalıştırmasını sağlar.\n\nEklentinin projesindeki oturumlarda eklenti ayrıca sizin adınıza araç çağrılarını onaylayabilir veya reddedebilir, ajanın sorularını yanıtlayabilir ve izin modunu değiştirebilir.\n\nEklentinin başlattığı işlemlerin kaynağı gösterilir ve bu işlemler denetim günlüğüne kaydedilir.",
  "extensions.grants.dialog.fullAccessBody":
    "Tam erişim: Eklenti, kendi projesindeki oturumları tam erişim moduna geçirebilir. Böylece ajan onay istemeden dosyaları okuyup yazabilir, komut çalıştırabilir ve ağı kullanabilir. Bu izni yalnızca güvendiğiniz eklentilere verin.",
  "extensions.grants.dialog.notificationsBody":
    "Sistem bildirimleri: Pencere arka plandayken eklenti sistem bildirimleri gösterebilir. Bildirim başlığının önünde eklentinin adı yer alır. Dakikada en fazla 1, günde en fazla 20 bildirim gösterilir. Bildirimleri eklenti ayrıntıları sayfasından kapatabilirsiniz. Ayarlar'da sistem bildirimleri kapalıyken hiçbir bildirim gösterilmez.",
  "extensions.grants.dialog.titleNotifications":
    "“{plugin}” eklentisinin sistem bildirimleri göndermesine izin verilsin mi?",
  "extensions.grants.dialog.titleRead":
    "“{plugin}” eklentisinin oturumları okumasına izin verilsin mi?",
  "extensions.grants.dialog.titleWrite":
    "“{plugin}” eklentisinin oturumları okumasına ve değiştirmesine izin verilsin mi?",
  "extensions.grants.enable.body":
    "Oturum izinlerine zaten sahip olan uzantılar: {holders}.\n\nUzantı kodu diğer uzantılarla aynı işlemde çalışır. Uzantılar birbirinden yalıtılmaz. “{plugin}” eklentisi etkinleştirildiğinde onun kodu da bu izinleri kullanabilir. Yalnızca güvendiğiniz eklentileri etkinleştirin.",
  "extensions.grants.enable.bodyUnknown":
    "Verilen oturum izinleri kontrol edilemedi.\n\nUzantı kodu diğer uzantılarla aynı işlemde çalışır. Uzantılar birbirinden yalıtılmaz. “{plugin}” eklentisi etkinleştirildiğinde onun kodu da herhangi bir uzantıya verilmiş tüm izinleri kullanabilir. Yalnızca güvendiğiniz eklentileri etkinleştirin.",
  "extensions.grants.enable.confirm": "Etkinleştir",
  "extensions.grants.enable.title": "“{plugin}” eklentisi etkinleştirilsin mi?",
  "extensions.grants.failedToast": "Uzantı izni güncellenemedi",
  "extensions.grants.grant": "İzin ver",
  "extensions.grants.grantedToast": "“{plugin}” eklentisine izin verildi",
  "extensions.grants.holder": "“{plugin}” ({tiers})",
  "extensions.grants.needsConsent": "İzin gerekiyor",
  "extensions.grants.revokedToast":
    "“{plugin}” eklentisinin izinleri geri alındı",
  "extensions.grants.tier.notifications": "Sistem bildirimleri gönder",
  "extensions.grants.tier.sessions.fullAccess":
    "Oturumları tam erişimle oku ve değiştir",
  "extensions.grants.tier.sessions.read": "Oturumları oku",
  "extensions.grants.tier.sessions.write": "Oturumları oku ve değiştir",
  "extensions.launcher.reload": "Yeniden yükle",
  "extensions.launcher.stopped": "Uzantılar durdu",
  "extensions.launcher.stoppedDescription":
    "Tekrarlanan çökmeler veya donmalar nedeniyle yeniden başlatma denemeleri durduruldu.",
  "extensions.launcher.title": "Uzantılar",
  "extensions.logs.autoScroll": "Otomatik olarak sona kaydır",
  "extensions.logs.clear": "Görünümü temizle",
  "extensions.logs.copied": "{count} günlük satırı kopyalandı",
  "extensions.logs.copy": "Günlükleri kopyala",
  "extensions.logs.copyFailed": "Kopyalama başarısız oldu: {error}",
  "extensions.logs.empty": "Henüz günlük kaydı yok",
  "extensions.logs.launcherDescription":
    "Uzantıların ve uzantı işleminin günlüklerini anlık olarak görüntüleyin.",
  "extensions.logs.level.all": "Tüm düzeyler",
  "extensions.logs.level.error": "Yalnızca hatalar",
  "extensions.logs.level.warn": "Uyarılar ve hatalar",
  "extensions.logs.levelFilter": "Düzeye göre filtrele",
  "extensions.logs.loading": "Günlükler yükleniyor...",
  "extensions.logs.noMatch": "Filtrelerle eşleşen günlük kaydı yok",
  "extensions.logs.source.all": "Tüm kaynaklar",
  "extensions.logs.source.host": "Uzantı işlemi",
  "extensions.logs.sourceFilter": "Kaynağa göre filtrele",
  "extensions.logs.title": "Uzantı günlükleri",
  "extensions.mention.denied": "Eklentinin araç çağrısı reddedildi",
  "extensions.mention.failed": "Öneriler yüklenemedi",
  "extensions.nav.badge.count": "{count} okunmamış",
  "extensions.nav.badge.dot": "Yeni etkinlik",
  "extensions.nav.stopped": "Durduruldu",
  "extensions.notifications.title": "{plugin}: {title}",
  "extensions.permissions.action.createSession": "Oturum oluşturuldu",
  "extensions.permissions.action.failed": "{action} (başarısız)",
  "extensions.permissions.action.forkSession": "Oturum dallandırıldı",
  "extensions.permissions.action.grant": "Verilen izinler: {tiers}",
  "extensions.permissions.action.interruptSession":
    "Oturum kesintiye uğratıldı",
  "extensions.permissions.action.notificationsOff":
    "Sistem bildirimleri kapatıldı",
  "extensions.permissions.action.notificationsOn": "Sistem bildirimleri açıldı",
  "extensions.permissions.action.openSession": "Oturum açıldı",
  "extensions.permissions.action.other": "{capability}",
  "extensions.permissions.action.renameSession": "Oturum yeniden adlandırıldı",
  "extensions.permissions.action.resolveInteraction":
    "Bir onay isteği veya soru yanıtlandı",
  "extensions.permissions.action.revoke": "Geri alınan izinler: {tiers}",
  "extensions.permissions.action.sendToSession": "Mesaj gönderildi",
  "extensions.permissions.action.setPermissionMode": "İzin modu değiştirildi",
  "extensions.permissions.action.setSessionArchived":
    "Oturumun arşiv durumu değiştirildi",
  "extensions.permissions.action.setSessionPinned":
    "Oturumun sabitleme durumu değiştirildi",
  "extensions.permissions.note":
    "Etkin olan her uzantı teknik olarak bu izinleri kullanabilir.",
  "extensions.permissions.notifications": "Sistem bildirimleri",
  "extensions.permissions.notificationsNote":
    "Ayarlar'da sistem bildirimleri kapalıysa bu seçenek açık olsa bile hiçbir bildirim gösterilmez.",
  "extensions.permissions.recent": "Son işlemler",
  "extensions.permissions.recentEmpty": "Henüz işlem yok",
  "extensions.permissions.recentLoading": "İşlemler yükleniyor...",
  "extensions.permissions.revoke": "İzni geri al",
  "extensions.permissions.status.granted": "İzin verildi",
  "extensions.permissions.status.inactive": "İzin verildi (eklenti devre dışı)",
  "extensions.permissions.title": "İzinler",
  "extensions.state.failed": "Etkinleştirme başarısız",
  "extensions.state.incompatible": "Uyumsuz sürüm",
  "extensions.state.invalid": "Geçersiz manifest dosyası",
  "extensions.state.reasonWithPath": "{path}: {reason}",
  "extensions.view.failed": "Uzantı görünümü yüklenemedi: {reason}",
  "extensions.view.hostNotRunning":
    "Uzantılar çalışmıyor. Yeniden çalıştıklarında görünüm otomatik olarak açılacak.",
  "extensions.view.loading": "Uzantı görünümü yükleniyor...",
  "extensions.view.title": "Uzantı görünümü",
  "extensions.view.unavailable": "Bu uzantı görünümü şu anda kullanılamıyor.",
  "extensions.view.unsupported":
    "Bu ortamda uzantı görünümleri desteklenmiyor.",
  "externalImport.category.automations": "Zamanlanmış görevler",
  "externalImport.category.automationsFound":
    "{count} yeni zamanlanmış görev ve {runs} yeni çalıştırma kaydı bulundu; içe aktarılan görevler otomatik çalışmaz.",
  "externalImport.category.capabilities": "Beceriler, MCP bağlayıcıları ve eklentiler",
  "externalImport.category.capabilitiesFound":
    "{skills} yeni beceri, {mcp} yeni MCP bağlayıcısı, {plugins} yeni eklenti ve {commands} yeni komut bulundu.",
  "externalImport.category.done": "Bu sefer {count} öğe içe aktarıldı.",
  "externalImport.category.empty": "Yeni veri bulunamadı.",
  "externalImport.category.found": "{count} yeni görev kaydı bulundu.",
  "externalImport.category.memory": "Bellek",
  "externalImport.category.memoryFound": "{count} içe aktarılabilir bellek bulundu.",
  "externalImport.category.memorySummaryOnly":
    "{count} oturum anısı algılandı; bunlar oturum başına tek bir özet tutar, konuşma değil, bu yüzden içe aktarılmaz.",
  "externalImport.category.noNew": "Yeni veri bulunamadı.",
  "externalImport.category.projects": "Projeler",
  "externalImport.category.projectsFound":
    "{count} içe aktarılabilir proje bulundu (yalnızca çalışma alanı girdileri kaydedilir; dosyalar kopyalanmaz).",
  "externalImport.category.scanFailed": "Tarama başarısız. Tekrar deneyin.",
  "externalImport.category.scanning": "Taranıyor…",
  "externalImport.category.sessions": "Görev geçmişi",
  "externalImport.category.unsupported":
    "Bu veri türünün içe aktarılması şu anda desteklenmiyor.",
  "externalImport.committing": "İçe aktarılıyor…",
  "externalImport.description":
    "Diğer kodlama araçlarından oturum geçmişini içe aktarın; otomatik eşitleme yok ve kaynak veriler asla değiştirilmez.",
  "externalImport.detectedApps": "Algılanan uygulamalar",
  "externalImport.empty": "İçe aktarılabilir uygulama verisi algılanmadı.",
  "externalImport.import": "Verileri içe aktar",
  "externalImport.notDetected": "Algılanmadı",
  "externalImport.reason.notSupported":
    "Bu kaynak henüz bu veri türünü desteklemiyor.",
  "externalImport.reason.workspacePathUnavailable":
    "Bu kaynakta kayıtlı çalışma dizini yok, bu nedenle projeler içe aktarılamaz.",
  "externalImport.redetect": "Yeniden algıla",
  "externalImport.report.errors":
    "Bazı öğeler içe aktarılamadı; günlüklere bakın.",
  "externalImport.report.failed":
    "İçe aktarma başarısız. Lütfen tekrar deneyin.",
  "externalImport.report.importedItems": "{count} öğe içe aktarıldı.",
  "externalImport.report.projectsCreated":
    "{created} proje oluşturuldu, {reused} yeniden kullanıldı.",
  "externalImport.report.sessions": "{count} oturum içe aktarıldı.",
  "externalImport.report.sessionsFailed":
    "{count} oturum içe aktarılamadı (günlüklere bakın).",
  "externalImport.report.sessionsSkipped":
    "{count} oturum atlandı (eşleşen proje yok, kaynak uygulamadan kaybolmuş veya kaydederken reddedilmiş; günlüklere bakın).",
  "externalImport.report.skippedItems": "{count} öğe atlandı.",
  "externalImport.selected": "{count} seçili",
  "externalImport.sessions.allMatched":
    "{total} içe aktarılabilir, hepsi asıl projelerine dönecek.",
  "externalImport.sessions.empty":
    "İçe aktarılabilir oturum geçmişi yok (boş oturumlar veya yalnızca sistem istemleri).",
  "externalImport.sessions.noTarget":
    "Yerel proje yok, bu yüzden eşleşmeyen oturumlar içe aktarılamaz.",
  "externalImport.sessions.scanFailed":
    "Oturum geçmişi taranamadı. Lütfen tekrar deneyin.",
  "externalImport.sessions.scanning": "Oturum geçmişi taranıyor…",
  "externalImport.sessions.summary":
    "{total} içe aktarılabilir: {matched} asıl projesine dönecek, {unmatched} için hedef proje gerekli.",
  "externalImport.sessions.targetLabel": "Eşleşmeyen oturumları şuraya aktar",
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
  "externalImport.title": "Uygulamalardan içe aktar",
  "feedback.actor.dev": "Geliştirici",
  "feedback.actor.productManager": "Ürün yöneticisi",
  "feedback.actor.user": "Kullanıcı",
  "feedback.background.collapse": "Geri bildirim gönderim durumunu daralt",
  "feedback.background.defaultDetail":
    "Geri bildiriminiz gönderilmeye devam ediyor. Uygulamadan çıkarsanız gönderim durur.",
  "feedback.background.dismiss": "Geri bildirim gönderim durumunu gizle",
  "feedback.background.expand": "Geri bildirim gönderim durumunu genişlet",
  "feedback.background.open": "Geri bildirim gönderiminin ayrıntılarını aç",
  "feedback.background.openDetail": "Ayrıntıları aç",
  "feedback.background.pauseLogs": "Günlükleri duraklat",
  "feedback.background.title": "Geri bildirim gönderiliyor",
  "feedback.center.backToSubmit": "Geri bildirim formuna dön",
  "feedback.center.description":
    "Sorunu açıklayın. Geri bildiriminizi gönderdikten sonra süreci takip edebilirsiniz.",
  "feedback.center.submitTab": "Gönder",
  "feedback.center.submitTitle": "Geri bildirim gönder",
  "feedback.center.ticketsTab": "Geri bildirimlerim",
  "feedback.center.ticketsTitle": "Geri bildirimlerim",
  "feedback.center.title": "Geri bildirim",
  "feedback.detail.issueCopied": "Sorun kimliği kopyalandı",
  "feedback.detail.issueCopy": "Sorun kimliğini kopyala",
  "feedback.detail.issueCopyFailed": "Sorun kimliği kopyalanamadı",
  "feedback.detail.noActivity": "Henüz etkinlik yok",
  "feedback.detail.viewFullProcess": "Sürecin tamamını görüntüle",
  "feedback.detail.yourDescription": "Açıklamanız",
  "feedback.duration.days": "{count} gün",
  "feedback.duration.hours": "{count} saat",
  "feedback.duration.instant": "Anında",
  "feedback.duration.lessThanMinute": "1 dakikadan kısa",
  "feedback.duration.minutes": "{count} dakika",
  "feedback.featureRequest.contactLabel": "İletişim",
  "feedback.featureRequest.descriptionLabel": "Talep açıklaması",
  "feedback.featureRequest.descriptionPlaceholder":
    "Örnek: Bir görev çalışırken sık kullandığım istemleri kaydetmek ve daha sonra tek tıklamayla eklemek istiyorum.",
  "feedback.featureRequest.missingRequired":
    "Talep açıklamasını ve beklenen çözümü girin",
  "feedback.featureRequest.reset": "Sıfırla",
  "feedback.featureRequest.solutionLabel": "Beklenen çözüm",
  "feedback.featureRequest.solutionPlaceholder":
    "Örnek: Mesaj alanının yanına istem oluşturabileceğim, düzenleyebileceğim ve mesaja ekleyebileceğim bir hızlı istem menüsü ekleyin.",
  "feedback.featureRequest.source":
    "Çalışma alanı başlığındaki yardım menüsü / Özellik talep et",
  "feedback.featureRequest.submit": "Talebi gönder",
  "feedback.featureRequest.submittedToast":
    "Talebiniz gönderildi. Dikkatle değerlendireceğiz.",
  "feedback.featureRequest.title": "Özellik talep et",
  "feedback.module.agentTaskFailed": "Ajan görevi başarısız oldu",
  "feedback.module.crashInternalError": "Çökme / dahili hata",
  "feedback.module.docsUsage": "Belgeler / kullanımla ilgili soru",
  "feedback.module.modelCallError": "Model çağrısı hatası",
  "feedback.module.modelConfigApiKey": "Model yapılandırması / API anahtarı",
  "feedback.module.modelSlowQuota": "Yavaş model yanıtı / kota",
  "feedback.module.other": "Diğer",
  "feedback.module.permissionConfigSave": "İzinler / ayarları kaydetme",
  "feedback.module.pluginMcp": "Eklenti / MCP",
  "feedback.module.sshConnectionFailed": "SSH bağlantısı kurulamadı",
  "feedback.module.uiLayoutInteraction": "Arayüz düzeni / etkileşim",
  "feedback.module.wslConnectionFailed": "WSL bağlantısı kurulamadı",
  "feedback.process.backToDetail": "Ayrıntılara dön",
  "feedback.process.currentLatest": "Son durum:",
  "feedback.process.title": "Süreç",
  "feedback.progress.assignee.dev": "Geliştirici",
  "feedback.progress.assignee.unassigned": "Atanmadı",
  "feedback.progress.currentHandler": "Şu anki sorumlu:",
  "feedback.progress.stage.closed": "Kapatıldı",
  "feedback.progress.stage.done": "Tamamlandı",
  "feedback.progress.stage.inProgress": "Devam ediyor",
  "feedback.progress.stage.reviewing": "İnceleniyor",
  "feedback.progress.stage.submitted": "Gönderildi",
  "feedback.progress.title": "İlerleme",
  "feedback.severity.P1-高.label": "Kullanamıyorum",
  "feedback.severity.P2-中.label": "Kullanımı etkiliyor",
  "feedback.severity.P3-低.label": "Küçük sorun/öneri",
  "feedback.status.accepted": "Kabul edildi",
  "feedback.status.closedByReply": "Yanıtlandı ve kapatıldı",
  "feedback.status.completed": "Tamamlandı",
  "feedback.status.inDevelopment": "Geliştiriliyor",
  "feedback.status.needInfo": "Daha fazla bilgi gerekiyor",
  "feedback.status.pendingReview": "Gönderildi",
  "feedback.status.rejected": "Reddedildi",
  "feedback.status.released": "Yayımlandı",
  "feedback.status.resolved": "Çözüldü",
  "feedback.statusHint.accepted":
    "Geri bildiriminiz kabul edildi. Bir düzeltme veya iyileştirme planlayacağız.",
  "feedback.statusHint.archived":
    "Ürün ekibi geri bildiriminizi yanıtlayıp kapattı. Sorun devam ediyorsa yeni bir geri bildirim gönderin.",
  "feedback.statusHint.closedByReply":
    "Ürün ekibi geri bildiriminizi yanıtlayıp kapattı. Sorun devam ediyorsa yeni bir geri bildirim gönderin.",
  "feedback.statusHint.inDevelopment":
    "Üzerinde çalışıyoruz. Gelişmeleri aşağıda paylaşacağız.",
  "feedback.statusHint.needInfo":
    "Biraz daha bilgiye ihtiyacımız var. Ekibin aşağıdaki yanıtına göz atın.",
  "feedback.statusHint.pendingReview":
    "Geri bildiriminizi aldık. Kısa süre içinde ele alacağız.",
  "feedback.statusHint.rejected":
    "Şu an bu geri bildirimle ilgili bir çalışma planlanmıyor. Aşağıdaki açıklamaya göz atabilirsiniz.",
  "feedback.statusHint.released":
    "İlgili düzeltme veya iyileştirme kullanıma sunuldu. Geri bildiriminiz için teşekkürler.",
  "feedback.statusHint.resolved":
    "Sorun giderildi. Düzeltme yayımlanmayı bekliyor.",
  "feedback.submission.canceledDetail": "Geri bildirim gönderimi iptal edildi",
  "feedback.submission.canceledLabel": "Geri bildirim gönderimi iptal edildi",
  "feedback.submission.cancelingCreateDetail":
    "İptal isteği alındı. Geri bildirim kaydının oluşturulması durduruluyor...",
  "feedback.submission.cancelingCreateLabel": "Gönderim iptal ediliyor...",
  "feedback.submission.connectingDetail":
    "Geri bildirim kaydı oluşturulduktan sonra ekran görüntüleri ve günlükler yüklenmeye devam edecek",
  "feedback.submission.connectingLabel":
    "Geri bildirim hizmetine bağlanılıyor...",
  "feedback.submission.exportingLogDetail":
    "Bu işlem, yerel günlüklerin boyutuna bağlı olarak birkaç saniye sürebilir",
  "feedback.submission.exportingLogLabel":
    "Günlüklerin tamamı dışa aktarılıyor...",
  "feedback.submission.failedLabel": "Geri bildirim gönderilemedi",
  "feedback.submission.logUploadPausedDetail":
    "Sorunu incelemek için günlükler gerekli. Lütfen yüklemeye devam edin.",
  "feedback.submission.logUploadPausedLabel":
    "Günlüklerin yüklenmesi duraklatıldı",
  "feedback.submission.logUploadSuccessLabel": "Günlükler yüklendi",
  "feedback.submission.networkErrorDetail":
    "Geri bildirim hizmetine bağlanılamadı. Ağ, VPN veya proxy ayarlarınızı kontrol edip tekrar deneyin.",
  "feedback.submission.pausingLogDetail":
    "İptal isteği alındı. Lütfen bekleyin.",
  "feedback.submission.pausingLogLabel":
    "Günlüklerin yüklenmesi duraklatılıyor...",
  "feedback.submission.postCreateNetworkErrorDetail":
    "Geri bildirim kaydı oluşturuldu ancak ek dosyalar yüklenemedi. Eksik dosyaları eklemek için mevcut kaydı açın. Geri bildirimi tekrar göndermeyin.",
  "feedback.submission.preparingUploadDetail": "Yükleme hazırlanıyor...",
  "feedback.submission.submittedDetail": "En kısa sürede inceleyeceğiz.",
  "feedback.submission.submittedLabel": "Geri bildirim gönderildi",
  "feedback.submission.submittedToast":
    "Geri bildiriminiz gönderildi. En kısa sürede inceleyeceğiz.",
  "feedback.submission.uploadingLogLabel": "Günlüklerin tamamı yükleniyor...",
  "feedback.submission.uploadingScreenshotLabel":
    "Ekran görüntüsü yükleniyor...",
  "feedback.submit.addScreenshot": "Ekran görüntüsü ekle",
  "feedback.submit.bug.descriptionLabel": "Ayrıntılar",
  "feedback.submit.bug.descriptionPlaceholder":
    "Nereye tıkladığınızı, ne olduğunu, ne beklediğinizi ve bir hata alıp almadığınızı açıklayın. Açıklamanızı olduğu gibi saklayıp gönderimden sonra inceleyeceğiz.",
  "feedback.submit.bug.helper.1": "Sorunun görüldüğü yer",
  "feedback.submit.bug.helper.2": "Sorunu yeniden oluşturma adımları",
  "feedback.submit.bug.helper.3": "Beklenen sonuç",
  "feedback.submit.bug.helper.4": "Gerçekleşen sonuç / hata",
  "feedback.submit.bug.missingDescription": "Lütfen sorunu açıklayın",
  "feedback.submit.bug.missingTitle": "Lütfen bir başlık girin",
  "feedback.submit.bug.screenshotHint":
    "Bir ekran görüntüsü yapıştırın veya cihazınızdaki bir ekran görüntüsünü ek olarak yükleyin.",
  "feedback.submit.bug.sectionTitle": "Ne oldu?",
  "feedback.submit.bug.supplementalDescription": "",
  "feedback.submit.bug.titleLabel": "Başlık",
  "feedback.submit.bug.titlePlaceholder": "Örnek: SSH bağlantısı kurulamıyor",
  "feedback.submit.contact.hint":
    "Gerektiğinde size ulaşabilmemiz için iletişim bilgilerinizi paylaşabilirsiniz. Bu alan isteğe bağlıdır. Başka bir sosyal medya hesabı da girebilirsiniz.",
  "feedback.submit.contact.label": "İletişim",
  "feedback.submit.contact.placeholder":
    "example@domain.com / sosyal medya hesabı",
  "feedback.submit.continueUpload": "Yüklemeye devam et",
  "feedback.submit.feature.descriptionLabel": "Öneri",
  "feedback.submit.feature.descriptionPlaceholder":
    "Neyin eklenmesini veya iyileştirilmesini istediğinizi açıklayın. Kullanım senaryonuzu, şu anda neyin zor olduğunu, nasıl çalışmasını istediğinizi ve bunun size ne kazandıracağını belirtin.",
  "feedback.submit.feature.helper.1": "Kullanım senaryosu",
  "feedback.submit.feature.helper.2": "Şu an yaşanan zorluk",
  "feedback.submit.feature.helper.3": "Beklenen yetenek / etkileşim",
  "feedback.submit.feature.helper.4": "Sağlayacağı fayda",
  "feedback.submit.feature.missingDescription": "Lütfen önerinizi açıklayın",
  "feedback.submit.feature.missingTitle": "Lütfen önerinize bir başlık verin",
  "feedback.submit.feature.screenshotHint":
    "Örnek bir ekran görüntüsü, bir taslak veya kullanmakta zorlandığınız ekranın görüntüsünü ekleyebilirsiniz.",
  "feedback.submit.feature.sectionTitle": "Ne önerirsiniz?",
  "feedback.submit.feature.supplementalDescription":
    "Önceliği ve etkiyi değerlendirebilmemiz için bir modül seçin.",
  "feedback.submit.feature.titleLabel": "Öneri başlığı",
  "feedback.submit.feature.titlePlaceholder":
    "Örnek: Görev raporlarını tek tıklamayla dışa aktarma",
  "feedback.submit.missingDescription": "Önce sorunu açıklayın",
  "feedback.submit.model.label": "Kullanılan model",
  "feedback.submit.model.unavailable": "Model algılanamadı",
  "feedback.submit.module.label": "Modül",
  "feedback.submit.notReported": "Bildirilmedi",
  "feedback.submit.performance.descriptionLabel": "Yavaşlığın görüldüğü yer",
  "feedback.submit.performance.descriptionPlaceholder":
    "Hangi işlemin yavaş olduğunu, ne kadar yavaş çalıştığını, bunun her seferinde olup olmadığını ve yaklaşık veri miktarını veya görevin büyüklüğünü belirtin.",
  "feedback.submit.performance.helper.1": "İşlem",
  "feedback.submit.performance.helper.2": "Hissedilen gecikme",
  "feedback.submit.performance.helper.3": "Her denemede tekrarlanıyor mu?",
  "feedback.submit.performance.helper.4": "Görevin kapsamı / veri boyutu",
  "feedback.submit.performance.missingDescription":
    "Hangi işlemin yavaş olduğunu açıklayın",
  "feedback.submit.performance.missingTitle":
    "Performans sorunu için bir başlık girin",
  "feedback.submit.performance.screenshotHint":
    "Yükleme sırasında, işlem takıldığında veya kaynak kullanımını gösterirken alınan ekran görüntülerini ekleyebilirsiniz.",
  "feedback.submit.performance.sectionTitle": "Hangi işlem yavaş?",
  "feedback.submit.performance.supplementalDescription":
    "Günlükler varsayılan olarak performans raporlarına eklenir. Modül ve model bilgileri, işlemin hangi aşamada yavaşladığını belirlemeye yardımcı olur.",
  "feedback.submit.performance.titleLabel": "Performans sorununun başlığı",
  "feedback.submit.performance.titlePlaceholder":
    "Örnek: Görev listesi yavaş açılıyor",
  "feedback.submit.processing": "İşleniyor...",
  "feedback.submit.removeScreenshot": "Kaldır",
  "feedback.submit.screenshotLimit":
    "En fazla {count} ekran görüntüsü ekleyebilirsiniz",
  "feedback.submit.severity.label": "Etki düzeyi",
  "feedback.submit.simple.contactTitle": "İletişim",
  "feedback.submit.simple.descriptionLabel": "Açıklama",
  "feedback.submit.simple.descriptionPlaceholder":
    "Sorunu, nerede ortaya çıktığını, nasıl bir sonuç beklediğinizi veya neyin iyileştirilmesini istediğinizi açıklayın.",
  "feedback.submit.simple.descriptionTitle": "Sorun açıklaması",
  "feedback.submit.simple.footerHint":
    "Gönderimden sonra ilerlemeyi Geri bildirimlerim bölümünden takip edebilirsiniz.",
  "feedback.submit.simple.logsHint":
    "Bu seçenek varsayılan olarak açıktır. İsterseniz kapatabilirsiniz. Bugünkü tanılama günlükleri, CLI yapılandırmasının paylaşılması güvenli alanları ve bugünkü model çağrılarının izleri yüklenir. Veritabanları yüklenmez. Otomatik maskelemeden sonra bazı iş bilgileri görünür kalabilir. Seçiminizi buna göre yapın.",
  "feedback.submit.simple.logsLabel": "Tanılama günlüklerini yükle",
  "feedback.submit.simple.logsTitle": "Günlükler",
  "feedback.submit.simple.screenshotHint":
    "Görselleri buraya yapıştırın, sürükleyin veya dosya seçin.",
  "feedback.submit.simple.screenshotPrivacyHint":
    "Yüklemeden önce görsellerde özel bilgi olup olmadığını kontrol edin.",
  "feedback.submit.simple.screenshotTitle": "Ekran görüntüleri",
  "feedback.submit.submit": "Geri bildirim gönder",
  "feedback.submit.submitting": "Gönderiliyor...",
  "feedback.submit.supplemental.title": "Ek bilgiler",
  "feedback.submit.template.bug.actual": "Gerçekleşen sonuç / hata:",
  "feedback.submit.template.bug.expected": "Beklenen sonuç:",
  "feedback.submit.template.bug.problem": "Sorun:",
  "feedback.submit.template.bug.steps": "Adımlar:",
  "feedback.submit.template.feature.currentPain": "Şu anda yaşadığınız zorluk:",
  "feedback.submit.template.feature.expected": "Beklenen yetenek / etkileşim:",
  "feedback.submit.template.feature.scenario": "Kullanım senaryosu:",
  "feedback.submit.template.occurredAt": "Zaman: {timestamp}",
  "feedback.submit.template.occurredAtPrefix": "Zaman:",
  "feedback.submit.template.performance.action": "İşlem:",
  "feedback.submit.template.performance.delay": "Hissedilen gecikme:",
  "feedback.submit.template.performance.reproducible":
    "Her denemede tekrarlanıyor mu?",
  "feedback.submit.template.proposedAt": "Öneri zamanı: {timestamp}",
  "feedback.submit.template.proposedAtPrefix": "Öneri zamanı:",
  "feedback.submit.template.section.copyErrorHeading": "Quin hata bilgileri",
  "feedback.submit.template.section.errorDetail": "Hata ayrıntıları",
  "feedback.submit.template.section.errorHeading":
    "Kullanım sırasında bir hatayla karşılaştım. Hatayı incelememe yardımcı olur musunuz?",
  "feedback.submit.template.section.errorSummary": "Hata özeti",
  "feedback.submit.template.section.errorSummaryLine": "Hata özeti: {message}",
  "feedback.submit.template.section.errorTraceId": "TraceID: {traceId}",
  "feedback.submit.template.section.expectedResult": "Beklenen sonuç",
  "feedback.submit.template.section.featureSource": "Kaynak",
  "feedback.submit.template.section.notProvided": "Belirtilmedi",
  "feedback.submit.template.section.problem": "Sorun",
  "feedback.submit.template.section.remoteConnectFailed":
    "Uzak bağlantı kurulamadı",
  "feedback.submit.template.section.remoteEnvironment":
    "Bağlanmaya çalıştığım ortam",
  "feedback.submit.template.section.remoteHeading":
    "Uzak bağlantı kurulurken bir hata oluştu. Hatayı incelememe yardımcı olur musunuz?",
  "feedback.submit.template.section.remoteLog":
    "Bağlantı günlükleri (son 30 kayıt)",
  "feedback.submit.template.section.remoteLogEmpty":
    "Hiçbir bağlantı günlüğü kaydedilmedi",
  "feedback.submit.template.section.supplement": "Lütfen açıklayın:",
  "feedback.submit.template.section.taskFeedbackTitle":
    "Görevle ilgili geri bildirim: {title}",
  "feedback.submit.template.section.taskHeading":
    "Bu görevde bir sorunla karşılaştım. Sorunu incelememe yardımcı olur musunuz?",
  "feedback.submit.template.section.taskId": "Görev kimliği: {id}",
  "feedback.submit.template.section.taskInfo": "Görev bilgileri",
  "feedback.submit.template.section.taskLogPath": "Görev günlüğü: {path}",
  "feedback.submit.template.section.taskSessionPath": "Görev oturumu: {path}",
  "feedback.submit.template.section.taskTitle": "Görev başlığı: {title}",
  "feedback.submit.template.section.taskWorkspace": "Çalışma alanı: {path}",
  "feedback.submit.template.section.whatDoing": "O sırada ne yapıyordum?",
  "feedback.submit.template.usage.blockedStep": "Takıldığınız adım:",
  "feedback.submit.template.usage.help": "İhtiyaç duyduğunuz yardım:",
  "feedback.submit.template.usage.task": "Mevcut görev:",
  "feedback.submit.template.usage.tried": "Denedikleriniz:",
  "feedback.submit.type.hint":
    "Türü değiştirdiğinizde aşağıdaki açıklama yönergeleri güncellenir",
  "feedback.submit.type.label": "Geri bildirim türü",
  "feedback.submit.usage.descriptionLabel": "Takıldığınız adım",
  "feedback.submit.usage.descriptionPlaceholder":
    "Ne yapmaya çalıştığınızı, nerede takıldığınızı, ekranda hangi mesajı gördüğünüzü ve nasıl bir açıklama veya yönlendirme istediğinizi yazın.",
  "feedback.submit.usage.helper.1": "Üzerinde çalıştığınız görev",
  "feedback.submit.usage.helper.2": "Takıldığınız adım",
  "feedback.submit.usage.helper.3": "Denedikleriniz",
  "feedback.submit.usage.helper.4": "İhtiyacınız olan yardım",
  "feedback.submit.usage.missingDescription":
    "Lütfen nerede takıldığınızı açıklayın",
  "feedback.submit.usage.missingTitle": "Lütfen sorunuza bir başlık verin",
  "feedback.submit.usage.screenshotHint":
    "Takıldığınız ekranın görüntüsünü yapıştırabilirsiniz.",
  "feedback.submit.usage.sectionTitle": "Nerede takıldınız?",
  "feedback.submit.usage.supplementalDescription":
    "Modül ve model bilgisi, belgelerle, yönlendirmelerle veya varsayılan ayarlarla ilgili sorunları bulmamıza yardımcı olur.",
  "feedback.submit.usage.titleLabel": "Soru başlığı",
  "feedback.submit.usage.titlePlaceholder":
    "Örnek: Uzak bağlantıyı nasıl yapılandıracağımı bilmiyorum",
  "feedback.supplement.addAttachment": "Ek ekle",
  "feedback.supplement.attachment": "Ek",
  "feedback.supplement.attachmentHint":
    "Ekran görüntüsü yapıştırabilir veya yerel dosya ekleyebilirsiniz. Her ek 100 MB'tan küçük olmalıdır.",
  "feedback.supplement.attachmentLimit": "En fazla {count} ek ekleyebilirsiniz",
  "feedback.supplement.attachmentTooLarge":
    "{name} 100 MB sınırını aşıyor ve şu anda yüklenemiyor.",
  "feedback.supplement.continueDescription":
    "Süreci incelerken sorunu yeniden oluşturma adımlarını, ekran görüntüleriyle ilgili notları, günlüklerden alıntıları veya yeni ipuçlarını ekleyebilirsiniz.",
  "feedback.supplement.continueTitle": "Daha fazla bilgi ekle",
  "feedback.supplement.description":
    "Buraya sorunu yeniden oluşturma adımlarını, ekran görüntüleriyle ilgili notları, günlüklerden alıntıları veya başka ipuçlarını ekleyin.",
  "feedback.supplement.placeholder":
    "Daha fazla ayrıntı yazın, ekran görüntüsü yapıştırın veya yerel bir dosya ekleyin...",
  "feedback.supplement.removeAttachment": "Kaldır: {name}",
  "feedback.supplement.send": "Ek bilgiyi gönder",
  "feedback.supplement.sending": "Gönderiliyor",
  "feedback.supplement.title": "Ek bilgi",
  "feedback.supplement.uploadedAttachments": "Ekler: {names}",
  "feedback.tickets.backToList": "Listeye dön",
  "feedback.tickets.column.description": "Sorun açıklaması",
  "feedback.tickets.column.id": "Kimlik",
  "feedback.tickets.column.status": "Durum",
  "feedback.tickets.empty.action": "Geri bildirim gönder",
  "feedback.tickets.empty.description":
    "Bir sorunla karşılaştığınızda bize yazın. Gelişmeleri burada paylaşacağız.",
  "feedback.tickets.empty.title": "Henüz geri bildirim yok",
  "feedback.tickets.group.earlier": "Daha önce",
  "feedback.tickets.group.last24h": "Son 24 saat",
  "feedback.tickets.group.last7d": "Son 7 gün",
  "feedback.tickets.issuePrefix": "Sorun #",
  "feedback.tickets.newFeedback": "Yeni geri bildirim",
  "feedback.tickets.placeholder.description":
    "Ekibimizin yanıtları burada görünecek. Ayrıntılar bölümüne sorunu yeniden oluşturma adımlarını, ekran görüntülerini veya günlükleri de ekleyebilirsiniz.",
  "feedback.tickets.placeholder.title":
    "Ayrıntıları görmek için bir geri bildirim seçin",
  "feedback.time.daysAgo": "{count} gün önce",
  "feedback.time.hoursAgo": "{count} saat önce",
  "feedback.time.justNow": "az önce",
  "feedback.time.minutesAgo": "{count} dakika önce",
  "feedback.time.submittedAt": "{time} gönderildi",
  "feedback.timeline.assignedToDev": "Geliştirme ekibine atandı",
  "feedback.timeline.duration": "{time} sürdü",
  "feedback.timeline.empty":
    "Henüz etkinlik yok. Bir gelişme olduğunda size buradan haber vereceğiz.",
  "feedback.timeline.event.agentSubmitted":
    "{name}, ajan aracılığıyla geri bildirim gönderdi",
  "feedback.timeline.event.conclusion": "Sonuç eklendi",
  "feedback.timeline.event.fullLogUploaded":
    "Günlüklerin tamamı yüklendi ve geri bildirim gönderildi",
  "feedback.timeline.event.markedStatus":
    "“{status}” olarak işaretlendi: {message}",
  "feedback.timeline.event.progressUpdated": "İlerleme güncellendi",
  "feedback.timeline.event.progressUpdatedWithMessage":
    "İlerleme güncellendi: {message}",
  "feedback.timeline.event.progressUpdatedWithStatus":
    "İlerleme güncellendi (yeni durum: {status}): {message}",
  "feedback.timeline.event.statusChanged": "Durum değişti: {status}",
  "feedback.timeline.event.submitted": "Geri bildirim gönderildi",
  "feedback.timeline.latestUpdate": "{time} güncellendi",
  "feedback.timeline.officialReply": "Ekibin yanıtı",
  "feedback.timeline.stepCount": "{count} adım",
  "feedback.timeline.syncWhenUpdated": "Gelişmeler burada görünecek",
  "feedback.timeline.yourSupplement": "Bilgi eklediniz",
  "feedback.title.fallback": "Kullanıcı geri bildirimi",
  "feedback.type.bug.description":
    "Hatalar, çökmeler veya beklenmedik davranışlar",
  "feedback.type.bug.label": "Hata",
  "feedback.type.feature.description":
    "Yeni yetenekler veya kullanıcı deneyimi iyileştirmeleri",
  "feedback.type.feature.label": "Öneri",
  "feedback.type.performance.description":
    "Takılmalar, yavaş yanıtlar veya kaynak kullanımı sorunları",
  "feedback.type.performance.label": "Yavaş çalışma",
  "feedback.type.usage.description": "Anlaşılmayan adımlar veya ayarlar",
  "feedback.type.usage.label": "Kullanım yardımı",
  "fileActions.copyAbsolutePath": "Mutlak yolu kopyala",
  "fileActions.copyRelativePath": "Göreli yolu kopyala",
  "fileActions.defaultApp": "Varsayılan",
  "fileActions.downloadStarted": "İndirme başladı",
  "fileActions.moreOpenWith": "Diğer uygulamalar",
  "fileActions.openInApplication": "{application} ile aç",
  "fileActions.saveAs": "Farklı kaydet…",
  "fileActions.saveAsFailed":
    "Dosya kaydedilemedi. Kaynakla bağlantıyı kontrol edip yeniden deneyin.",
  "fileActions.saveAsTooLarge":
    "50 MiB’tan büyük dosyalar burada kaydedilemez.",
  "fileActions.saveAsUnavailable": "Burada dosya kaydedilemiyor",
  "fileActions.saved": "Kaydedildi",
  "fileActions.scrollMoreApps": "Diğer uygulamaları görmek için kaydırın",
  "fileManager.empty": "Gezinti bölmesinden bir dosya seçin",
  "fileManager.title": "Dosyalar",
  "fileTree.error": "Yüklenemedi",
  "fileTree.loading": "Yükleniyor...",
  "forceUpdate.action.check": "Güncellemeyi denetle ve indir",
  "forceUpdate.action.reload": "Sayfayı yeniden yükle",
  "forceUpdate.action.restart": "Güncellemeyi kurmak için yeniden başlat",
  "forceUpdate.currentVersion": "Mevcut sürüm",
  "forceUpdate.description":
    "Mevcut sürümünüz (v{currentVersion}), desteklenen en düşük sürümden (v{minimalVersion}) daha eski. Bu istemciyi kullanmaya devam etmek için önce güncelleyin.",
  "forceUpdate.minimalVersion": "En düşük sürüm",
  "forceUpdate.title": "Devam etmek için Quin’u güncelleyin",
  "forms.labels.color": "Renk",
  "forms.labels.description": "Açıklama",
  "forms.labels.name": "Ad",
  "forms.labels.systemPrompt": "Sistem istemi",
  "forms.placeholders.agentDescription": "Alt ajanın açıklamasını girin",
  "forms.placeholders.agentName": "Alt ajanın adını girin",
  "forms.placeholders.agentSystemPrompt": "Sistem istemini girin",
  "forms.validation.agentDescriptionHint":
    "Alt ajanın amacını kısaca açıklayın",
  "forms.validation.agentNameHint":
    "3–50 karakter. Yalnızca İngilizce harf (Türkçe karakter olmadan), rakam ve kısa çizgi (-) kullanın.",
  "forms.validation.agentSystemPromptHint":
    "Alt ajanın davranışını ve yeteneklerini tanımlayın",
  "forms.validation.descriptionRequired": "Açıklama gerekli",
  "forms.validation.fileExists": "{fileName} dosyası zaten var",
  "forms.validation.nameMaxLength": "Ad {max} karakteri aşamaz",
  "forms.validation.nameMinLength": "Ad en az {min} karakter olmalıdır",
  "forms.validation.namePattern":
    "Ad yalnızca harf, rakam ve kısa çizgi içerebilir",
  "forms.validation.nameRequired": "Ad gerekli",
  "forms.validation.systemPromptRequired": "Sistem istemi gerekli",
  "genUi.cancel": "İptal",
  "genUi.collapse": "Daralt",
  "genUi.confirm": "Etkileşimli görünüm bir mesaj göndermek istiyor",
  "genUi.copyImage": "Görseli kopyala",
  "genUi.desktopOnly": "Bu etkileşimli görünümü masaüstü uygulamasında açın",
  "genUi.expand": "Genişlet",
  "genUi.expanded": "Genişletilmiş görünümde gösteriliyor",
  "genUi.failed": "Etkileşimli görünüm yüklenemedi",
  "genUi.from": "{name} etkileşimli görünümünden",
  "genUi.incomplete": "Bu yanıt tamamlanmadı. Etkileşimli görünüm yüklenmedi.",
  "genUi.invalid": "Etkileşimli görünüm başvurusu geçersiz",
  "genUi.loading": "Yükleniyor...",
  "genUi.offline": "Çalışma alanı çevrimdışı. Yeniden bağlanıp tekrar deneyin",
  "genUi.original": "Özgün hâlini önizle",
  "genUi.reset": "Sıfırla",
  "genUi.retry": "Tekrar dene",
  "genUi.send": "Gönder",
  "genUi.submit": "Tasarım değişikliklerini gönder",
  "genUi.title": "Etkileşimli görünüm",
  "genUi.tweak": "Tasarımı düzenle",
  "genUi.waiting": "Yanıt oluşturulduğunda etkileşimli görünüm gösterilecek",
  "workspace.context.commitPush": "Commit ve gönder",
  "git.help.open": "Ayrıntıları göster",
  "git.branchComparison.truncated":
    "Çok fazla değişen dosya var. Yalnızca {shown} dosya gösteriliyor.",
  "git.branchComparison.truncatedHelp.title":
    "Neden yalnızca bazı dosyalar gösteriliyor",
  "git.branchComparison.truncatedHelp.body":
    "Geçerli dal ile upstream'i çok fazla dosyada farklı. Panelin akıcı kalması için Git çıktısı {limit} sonrasında okunmaz; bu yüzden diğer dosyalar gösterilmez.",
  "git.branchComparison.truncatedHelp.hint":
    "Upstream dal yanlışsa izlenen dalı değiştirip yenileyin. Tüm değişiklikleri görmek için terminalde git diff --stat da çalıştırabilirsiniz.",
  "git.branchComparison.help.shownLabel": "Gösterilen",
  "git.branchComparison.help.shownOfTotal": "{shown} / {total} dosya",
  "git.branchComparison.help.shownOnly": "{shown} dosya",
  "git.branchComparison.help.compareLabel": "Karşılaştırma",
  "git.branchComparison.noCommonHistory.title":
    "Upstream dalı ile karşılaştırılamıyor",
  "git.branchComparison.noCommonHistory.description":
    "Geçerli dalın {upstream} ile ortak commit geçmişi yok.",
  "git.branchComparison.noCommonHistory.helpTitle":
    "Karşılaştırma neden yapılamıyor",
  "git.branchComparison.noCommonHistory.reasonWrongUpstream":
    "Dal yanlış upstream'i izliyor",
  "git.branchComparison.noCommonHistory.reasonForcePush":
    "Upstream farklı geçmişle force-push edildi",
  "git.branchComparison.noCommonHistory.reasonShallow":
    "Sığ klonda (--depth) ortak commit yok",
  "git.branchComparison.noCommonHistory.helpHint":
    "İzlenen dalı değiştirip yenileyin. Sahnelenmemiş ve sahnelenmiş değişiklikler etkilenmez.",
  "git.action.commit": "İşle",
  "git.action.discard": "Değişiklikleri at",
  "git.action.hideTree": "Dosya ağacını gizle",
  "git.action.refresh": "Yenile",
  "git.action.showTree": "Dosya ağacını göster",
  "git.action.stage": "Hazırlama alanına ekle",
  "git.action.unstage": "Hazırlama alanından çıkar",
  "git.actionMenu.commitDialog.action.commit": "İşle",
  "git.actionMenu.commitDialog.action.commitAndPush": "İşle ve gönder",
  "git.actionMenu.commitDialog.changesLabel": "Değişiklikler",
  "git.actionMenu.commitDialog.changesValue": "{count} dosya",
  "git.actionMenu.commitDialog.confirm": "İşle",
  "git.actionMenu.commitDialog.currentBranchLabel": "Geçerli dal",
  "git.actionMenu.commitDialog.description":
    "Geçerli çalışma alanındaki işlenmemiş değişiklikleri tek bir işleme olarak kaydedin.",
  "git.actionMenu.commitDialog.error.generateFailed":
    "İşleme mesajı oluşturulamadı. Yeniden deneyin veya mesajı kendiniz girin.",
  "git.actionMenu.commitDialog.error.messageRequired":
    "Değişiklikleri işlemeden önce bir işleme mesajı girin veya oluşturun.",
  "git.actionMenu.commitDialog.error.noChanges": "İşlenecek değişiklik yok.",
  "git.actionMenu.commitDialog.error.pushAfterCommitFailed":
    "Değişiklikler işlendi ancak gönderilemedi: {error}",
  "git.actionMenu.commitDialog.error.requestFailed":
    "Değişiklikler işlenemedi: {error}",
  "git.actionMenu.commitDialog.generate": "Mesaj oluştur",
  "git.actionMenu.commitDialog.identityMissing":
    "Henüz bir Git işleme kimliği tanımlanmamış. Önce user.name ve user.email değerlerini yapılandırın.",
  "git.actionMenu.commitDialog.includeUnstaged":
    "Hazırlama alanına eklenmemiş değişiklikleri dahil et",
  "git.actionMenu.commitDialog.messageHelper":
    "“Mesaj oluştur” düğmesi, değişiklikleri işlemeden önce mesaj alanını doldurur.",
  "git.actionMenu.commitDialog.messageLabel": "İşleme mesajı",
  "git.actionMenu.commitDialog.messagePlaceholder":
    "İşleme mesajı (otomatik oluşturmak için boş bırakın)",
  "git.actionMenu.commitDialog.regenerate": "Yeniden oluştur",
  "git.actionMenu.commitDialog.title": "Değişiklikleri işle",
  "git.actionMenu.commitDialog.toast.commitAndPushSuccess":
    "Geçerli değişiklikler işlendi ve gönderildi",
  "git.actionMenu.commitDialog.toast.success": "Geçerli değişiklikler işlendi",
  "git.actionMenu.push": "Gönder",
  "git.actionMenu.pushDialog.aheadBehindLabel": "Eşitleme durumu",
  "git.actionMenu.pushDialog.aheadBehindValue":
    "{ahead} ileride / {behind} geride",
  "git.actionMenu.pushDialog.confirm": "Gönder",
  "git.actionMenu.pushDialog.currentBranchLabel": "Dal",
  "git.actionMenu.pushDialog.description.tracked":
    "Geçerli daldaki son işlemeleri uzak dala gönderin.",
  "git.actionMenu.pushDialog.description.untracked":
    "İlk gönderimde geçerli dal uzak depoda yayımlanır ve izleyeceği dal ayarlanır.",
  "git.actionMenu.pushDialog.error.copy": "Hatayı kopyala",
  "git.actionMenu.pushDialog.error.copy.copied": "Kopyalandı",
  "git.actionMenu.pushDialog.error.copyFailed":
    "Hata ayrıntıları kopyalanamadı: {error}",
  "git.actionMenu.pushDialog.error.detailsLabel": "Hata ayrıntıları",
  "git.actionMenu.pushDialog.error.requestFailed":
    "Gönderim başarısız oldu: {error}",
  "git.actionMenu.pushDialog.error.summary":
    "Gönderim başarısız oldu. Aşağıdaki hata ayrıntılarını inceleyin.",
  "git.actionMenu.pushDialog.pushLabel": "Sonraki adım",
  "git.actionMenu.pushDialog.pushValue": "Gönder",
  "git.actionMenu.pushDialog.title": "Değişiklikleri gönder",
  "git.actionMenu.pushDialog.toast.success": "Gönderildi: {target}",
  "git.actionMenu.pushDialog.upToDate":
    "Geçerli dalda gönderilecek işleme yok.",
  "git.actionMenu.pushDialog.upstreamLabel": "Uzak dal",
  "git.actionMenu.pushDialog.upstreamPending":
    "İlk gönderimde geçerli dalın izleyeceği uzak dal otomatik olarak oluşturulur.",
  "git.actionMenu.trigger": "İşle veya gönder",
  "git.actionMenu.trigger.ariaLabel": "İşle veya gönder",
  "git.branchSwitcher.blockedDialog.description.tracked":
    "Dal değiştirirseniz aşağıdaki dosyalarda yaptığınız değişikliklerin üzerine yazılır:",
  "git.branchSwitcher.blockedDialog.description.untracked":
    "Dal değiştirirseniz aşağıdaki izlenmeyen dosyaların üzerine yazılır:",
  "git.branchSwitcher.blockedDialog.filesLabel": "Etkilenen dosyalar",
  "git.branchSwitcher.blockedDialog.helper":
    "Önce geçerli değişiklikleri işleyin, ardından dal değiştirmeye devam edin.",
  "git.branchSwitcher.blockedDialog.submitAction": "İşle ve dal değiştir...",
  "git.branchSwitcher.blockedDialog.title":
    "Dal değiştirmek için değişiklikleri işle",
  "git.branchSwitcher.commitDialog.changesLabel": "Değişiklikler",
  "git.branchSwitcher.commitDialog.changesValue": "{count} dosya",
  "git.branchSwitcher.commitDialog.confirm": "İşle ve dal değiştir",
  "git.branchSwitcher.commitDialog.currentBranchLabel": "Geçerli dal",
  "git.branchSwitcher.commitDialog.description":
    "İşleme tamamlandığında {branchName} dalına geçiş otomatik olarak devam eder.",
  "git.branchSwitcher.commitDialog.error.requestFailed":
    "Değişiklikler işlenemedi: {error}",
  "git.branchSwitcher.commitDialog.identityMissing":
    "Henüz bir Git işleme kimliği tanımlanmamış. Önce user.name ve user.email değerlerini yapılandırın.",
  "git.branchSwitcher.commitDialog.messageHelper":
    "Varsayılan olarak geçerli çalışma alanındaki tüm işlenmemiş değişiklikler işlenir.",
  "git.branchSwitcher.commitDialog.messageLabel": "İşleme mesajı",
  "git.branchSwitcher.commitDialog.messagePlaceholder":
    "İşleme mesajını otomatik oluşturmak için boş bırakın",
  "git.branchSwitcher.commitDialog.targetBranchLabel": "Hedef dal",
  "git.branchSwitcher.commitDialog.title": "Değişiklikleri işle",
  "git.branchSwitcher.createAction": "Yeni dal oluştur ve o dala geç...",
  "git.branchSwitcher.createDialog.confirm": "Oluştur ve geç",
  "git.branchSwitcher.createDialog.description":
    "Geçerli HEAD'den yeni bir yerel dal oluşturun ve oluşturulur oluşturulmaz o dala geçin.",
  "git.branchSwitcher.createDialog.helper":
    "Yalnızca geçerli HEAD'den yeni bir dal oluşturup o dala geçebilirsiniz.",
  "git.branchSwitcher.createDialog.nameLabel": "Dal adı",
  "git.branchSwitcher.createDialog.placeholder":
    "Örneğin, feature/git-branch-switcher",
  "git.branchSwitcher.createDialog.title": "Yeni dal oluştur ve o dala geç",
  "git.branchSwitcher.currentDirty": "İşlenmemiş değişiklikler: {count} dosya",
  "git.branchSwitcher.empty": "Eşleşen dal yok",
  "git.branchSwitcher.error.branchAlreadyExists":
    "Bu dal zaten var. Başka bir ad seçin.",
  "git.branchSwitcher.error.branchInOtherWorktree":
    "Bu dal zaten başka bir çalışma ağacında etkin.",
  "git.branchSwitcher.error.conflictsPresent":
    "Depoda hâlâ çözülmemiş çakışmalar var. Dal değiştirmeden önce bunları çözün.",
  "git.branchSwitcher.error.invalidBranchName":
    "Dal adı geçersiz. Farklı bir ad girin.",
  "git.branchSwitcher.error.moreFiles": " ve {count} dosya daha",
  "git.branchSwitcher.error.operationInProgress":
    "Başka bir Git işlemi hâlâ sürüyor. Dal değiştirmeden önce bu işlemi tamamlayın.",
  "git.branchSwitcher.error.requestFailed":
    "Dal işlemi başarısız oldu: {error}",
  "git.branchSwitcher.error.targetBranchNotFound":
    "Hedef dal yerel depoda henüz yok.",
  "git.branchSwitcher.error.trackedOverwrite":
    "İzlenen dosyaların üzerine yazılacağı için dal geçişi engellendi: {paths}{extraPaths}.",
  "git.branchSwitcher.error.unknown":
    "Dal değiştirilemedi. Lütfen yeniden deneyin.",
  "git.branchSwitcher.error.untrackedOverwrite":
    "İzlenmeyen dosyaların üzerine yazılacağı için dal geçişi engellendi: {paths}{extraPaths}.",
  "git.branchSwitcher.label": "Dal",
  "git.branchSwitcher.searchPlaceholder": "Dallarda ara",
  "git.branchSwitcher.section.branches": "Dallar",
  "git.branchSwitcher.toast.createSuccess":
    "{branchName} dalı oluşturuldu ve bu dala geçildi",
  "git.branchSwitcher.toast.switchSuccess": "{branchName} dalına geçildi",
  "git.branchSwitcher.trigger.ariaLabel": "Git dalını değiştir",
  "git.changeContext.revealInFileManager": "Dosya yöneticisinde aç",
  "git.changeContext.revealInFileTree": "Dosya ağacında göster",
  "git.close": "Git panelini kapat",
  "git.commit.enterMessage": "Bir işleme mesajı girin.",
  "git.commit.identityMissing":
    "Gerçek user.name ve user.email değerlerini okuma işlevi henüz bağlanmadığı için İşle düğmesi şimdilik devre dışı.",
  "git.commit.identityTitle": "İşleme kimliği",
  "git.commit.noStagedChanges":
    "Henüz hazırlanmış değişiklik yok. Önce soldan dosyaları seçip hazırlama alanına ekleyin.",
  "git.commit.placeholder":
    "Bir işleme mesajı girin (bu alan şimdilik yalnızca arayüzde yer alıyor, git commit henüz çalıştırılmayacak)",
  "git.commit.ready":
    "Arayüz doğrulaması başarılı. Hizmet katmanı bağlandığında değişiklikler işlenebilecek.",
  "git.diff.binaryTitle": "İkili dosya farkı önizlenemiyor",
  "git.diff.selectFile": "Farkı önizlemek için bir dosya seçin",
  "git.diff.selectFileDescription":
    "Soldan kaynağı değiştirin, klasörleri genişletin ve farkını burada önizlemek istediğiniz dosyayı seçin.",
  "git.diff.title": "Fark önizlemesi",
  "git.diff.truncatedTitle": "Fark çıktısı kısaltıldı",
  "git.diff.unavailableDescription":
    "Geçici veriler şu anda yalnızca özet bilgileri içeriyor. Gerçek hizmet bağlandığında sonuçların tamamı gösterilecek.",
  "git.diff.unavailableTitle": "Bu fark şu anda görüntülenemiyor",
  "git.empty.description":
    "Başka bir kaynağa geçin veya bu çalışma alanında incelenecek yeni Git değişiklikleri oluşana kadar bekleyin.",
  "git.empty.gitUnavailableDescription":
    "Önce Git'i yükleyin veya geçerli çalışma ortamında git komutunun çalıştırılabildiğinden emin olun.",
  "git.empty.gitUnavailableTitle": "Bu ortamda Git kullanılamıyor",
  "git.empty.lastTurnDescription":
    "Ajan dosyalara yazdığında bu görünüm, değişiklikleri salt okunur olarak inceleyebilmeniz için görevin mevcut anlık görüntüsünü yeniden kullanır.",
  "git.empty.lastTurnTitle":
    "Bu görevde henüz son tura ait dosya değişikliği yok",
  "git.empty.notRepositoryDescription":
    "Bir Git deposunun dizinini açtığınızda bu panel, geçerli çalışma alanındaki değişiklikleri gösterir.",
  "git.empty.notRepositoryTitle": "Bu çalışma alanı bir Git deposunda değil",
  "git.empty.title": "Bu kaynakta değişiklik yok",
  "git.error.description": "Git bir hata döndürdü: {message}",
  "git.error.title": "Git değişiklikleri yüklenemedi",
  "git.head.detached": "Ayrık HEAD",
  "git.kind.added": "Eklendi",
  "git.kind.conflicted": "Çakışan",
  "git.kind.deleted": "Silindi",
  "git.kind.modified": "Değiştirildi",
  "git.kind.renamed": "Yeniden adlandırıldı",
  "git.loading.description":
    "Geçerli çalışma alanının Git durumu ve değişen dosyaları okunuyor...",
  "git.managedWorktree.created.title": "Çalışma ağacı oluşturuldu",
  "git.managedWorktree.creation.continueLocal": "Çalışma ağacı kullanma",
  "git.managedWorktree.creation.creating": "Çalışma ağacı oluşturuluyor",
  "git.managedWorktree.creation.dismiss": "Kapat",
  "git.managedWorktree.creation.failed": "Çalışma ağacı kurulamadı",
  "git.managedWorktree.creation.forkTitle":
    "Yeni bir çalışma ağacında dallandır",
  "git.managedWorktree.creation.hideOutput": "Çıktıyı gizle",
  "git.managedWorktree.creation.retry": "Yeniden dene",
  "git.managedWorktree.creation.initialize": "Boş commit oluşturup devam et",
  "git.managedWorktree.creation.showOutput": "Çıktıyı göster",
  "git.managedWorktree.creation.sidebarRow": "Çalışma ağacı oluşturuluyor...",
  "git.managedWorktree.creation.startingSession": "Görev başlatılıyor",
  "git.managedWorktree.dialog.archived": "Arşivlendi",
  "git.managedWorktree.dialog.confirm.directory":
    "Bu, çalışma ağacı klasörünü siler.",
  "git.managedWorktree.dialog.confirm.discardChanges":
    "Bu çalışma ağacında commit edilmemiş değişiklikler var. Bunlar atılacak.",
  "git.managedWorktree.dialog.confirm.ignored":
    "Yok sayılan dosyalar (bağımlılıklar, derleme çıktısı) da silinir.",
  "git.managedWorktree.dialog.confirm.tasks":
    "Onu kullanan görevler korunur ama salt okunur olur.",
  "git.managedWorktree.dialog.confirm.title":
    "{name} çalışma ağacı silinsin mi?",
  "git.managedWorktree.dialog.delete": "Çalışma ağacını sil",
  "git.managedWorktree.dialog.description":
    "Quin Work'ün {project} için yönettiği çalışma ağaçları",
  "git.managedWorktree.dialog.detached": "ayrık · {sha}",
  "git.managedWorktree.dialog.dirty": "Değiştirilmiş",
  "git.managedWorktree.dialog.empty": "Henüz çalışma ağacı yok",
  "git.managedWorktree.dialog.error.creating":
    "Bu çalışma ağacı hâlâ oluşturuluyor",
  "git.managedWorktree.dialog.error.dirty":
    "Çalışma ağacında commit edilmemiş değişiklikler var",
  "git.managedWorktree.dialog.error.generic": "Çalışma ağacı silinemedi",
  "git.managedWorktree.dialog.error.removing": "Bu çalışma ağacı siliniyor",
  "git.managedWorktree.dialog.error.running": "Çalışan bir görev var",
  "git.managedWorktree.dialog.error.sessionClose":
    "Bu çalışma ağacını kullanan görevler boşaltılamadı. Çalışma ağacı korundu.",
  "git.managedWorktree.dialog.error.tasks":
    "Bir görev bu çalışma ağacını kullanıyor",
  "git.managedWorktree.dialog.error.terminal":
    "Önce o klasörde çalışan terminalleri kapatın",
  "git.managedWorktree.dialog.loadFailed": "Çalışma ağaçları yüklenemedi",
  "git.managedWorktree.dialog.missing": "Klasör eksik",
  "git.managedWorktree.dialog.noTasks": "Görev yok",
  "git.managedWorktree.dialog.openInEditorFailed": "{editor} içinde açılamadı",
  "git.managedWorktree.dialog.openTask": "Görevi aç",
  "git.managedWorktree.dialog.prune": "Kaydı kaldır",
  "git.managedWorktree.dialog.pruneFailed": "Kayıt kaldırılamadı",
  "git.managedWorktree.dialog.title": "Çalışma ağaçları",
  "git.managedWorktree.dialog.untitledTask": "Adsız görev",
  "git.managedWorktree.error.bucket-exhausted":
    "Çalışma ağacı için klasör ayrılamadı",
  "git.managedWorktree.error.carry-failed":
    "Henüz işlenmemiş değişiklikler yeni çalışma ağacına aktarılamadı",
  "git.managedWorktree.error.command-unconfirmed":
    "Görevin başlayıp başlamadığı doğrulanamadı. Hiçbir şey silinmedi. Daha sonra yeniden deneyin.",
  "git.managedWorktree.error.copy-failed":
    ".worktreeinclude dosyasında listelenen dosyalar kopyalanamadı",
  "git.managedWorktree.error.generic": "Çalışma ağacı işlemi başarısız oldu",
  "git.managedWorktree.error.git-failed": "Git işlemi başarısız oldu",
  "git.managedWorktree.error.invalid-start-ref":
    "Seçilen başlangıç noktası mevcut değil",
  "git.managedWorktree.error.local-only":
    "Çalışma ağaçları yalnızca yerel projeler için kullanılabilir",
  "git.managedWorktree.error.not-managed":
    "Bu klasör Quin tarafından yönetilen bir çalışma ağacı değil",
  "git.managedWorktree.error.not-repository":
    "Proje klasörü bir Git deposu değil",
  "git.managedWorktree.error.removing":
    "Bu çalışma ağacı siliniyor. Daha sonra yeniden deneyin.",
  "git.managedWorktree.error.session-close-failed":
    "Bu çalışma ağacını kullanan görevler bellekten kaldırılamadı. Çalışma ağacı korundu.",
  "git.managedWorktree.error.session-failed":
    "Çalışma ağacı oluşturuldu ancak görev başlatılamadı",
  "git.managedWorktree.error.slash-unsupported":
    "Çalışma ağacındaki bir görevin ilk mesajı komut olamaz",
  "git.managedWorktree.error.start-ref-missing-subdir":
    "Seçilen başlangıç noktasında proje klasörü yok",
  "git.managedWorktree.error.task-immovable":
    "Çalışma ağacı görevleri başka bir projeye taşınamaz",
  "git.managedWorktree.error.unsupported-agent":
    "Bu ajan sürümü çalışma ağaçlarını desteklemiyor",
  "git.managedWorktree.error.worktree-dirty":
    "Çalışma ağacında henüz işlenmemiş değişiklikler var",
  "git.managedWorktree.error.worktree-in-use":
    "Bir görev bu çalışma ağacını kullanıyor",
  "git.managedWorktree.name": "{repo} · {bucket}",
  "git.managedWorktree.manage.unsupportedDevice":
    "Bu cihazdaki Quin sürümü worktree yönetemiyor. Önce uzak hizmeti güncelleyin.",
  "git.managedWorktree.manage.summary.one":
    "{count} worktree · yaklaşık {size}",
  "git.managedWorktree.manage.summaryCount.one": "{count} worktree",
  "git.managedWorktree.manage.nav": "Worktrees",
  "git.managedWorktree.manage.summary": "{count} worktree · yaklaşık {size}",
  "git.managedWorktree.manage.summaryCount": "{count} worktree",
  "git.managedWorktree.manage.allProjects": "Tüm projeler",
  "git.managedWorktree.manage.projectFilter": "Projeye göre filtrele",
  "git.managedWorktree.manage.unassigned": "Proje yok",
  "git.managedWorktree.manage.refresh": "Yenile",
  "git.managedWorktree.manage.loadFailed": "Worktree yüklenemedi",
  "git.managedWorktree.manage.empty": "Henüz worktree yok",
  "git.managedWorktree.manage.emptyFiltered": "Bu projede worktree yok",
  "git.managedWorktree.manage.detached": "detached @ {sha}",
  "git.managedWorktree.manage.created": "Oluşturuldu: {time}",
  "git.managedWorktree.manage.modified": "Değiştirildi: {time}",
  "git.managedWorktree.manage.measuring": "Hesaplanıyor…",
  "git.managedWorktree.manage.sizeEstimate":
    "Dosya boyutlarından tahmin edilir. Sabit bağlantılar ve copy-on-write dosyaları iki kez sayılabilir.",
  "git.managedWorktree.manage.status.dirty": "Değiştirildi",
  "git.managedWorktree.manage.status.missing": "Dizin yok",
  "git.managedWorktree.manage.status.sourceMissing": "Kaynak depo yok",
  "git.managedWorktree.manage.status.removalLeftover": "Silme tamamlanmadı",
  "git.managedWorktree.manage.status.noTasks": "Görev yok",
  "git.managedWorktree.manage.status.creating": "Oluşturuluyor",
  "git.managedWorktree.manage.status.removing": "Siliniyor",
  "git.managedWorktree.manage.status.removeFailed": "Silme başarısız",
  "git.managedWorktree.manage.openTask": "Görevi aç",
  "git.managedWorktree.manage.untitledTask": "Başlıksız görev",
  "git.managedWorktree.manage.archived": "Arşivlendi",
  "git.managedWorktree.manage.more": "Diğer işlemler",
  "git.managedWorktree.manage.delete": "Sil",
  "git.managedWorktree.manage.prune": "Kaydı kaldır",
  "git.managedWorktree.manage.pruneFailed": "Kayıt kaldırılamadı",
  "git.managedWorktree.manage.openInEditorFailed": "{editor} içinde açılamadı",
  "git.managedWorktree.manage.confirm.title": "worktree {name} silinsin mi?",
  "git.managedWorktree.manage.confirm.directory": "Worktree dizini silinecek.",
  "git.managedWorktree.manage.confirm.ignored":
    "Bağımlılıklar ve derleme çıktıları gibi yok sayılan dosyalar da silinir.",
  "git.managedWorktree.manage.confirm.tasks":
    "Onu kullanan görevler kalır ama salt okunur olur.",
  "git.managedWorktree.manage.confirm.discardChanges":
    "Commit edilmemiş değişiklikler ve izlenmeyen dosyalar kalıcı olarak silinir. Quin bunları geri getiremez.",
  "git.managedWorktree.manage.confirm.sourceMissing":
    "Kaynak depo artık yok, bu yüzden commit edilmemiş değişiklikler denetlenemiyor. Bu işlem geri alınamaz.",
  "git.managedWorktree.manage.confirm.removalLeftover":
    "Önceki silme tamamlanmadı. Kalan klasör silinecek.",
  "git.managedWorktree.manage.confirm.background":
    "Silme arka planda çalışır. Çalışmaya devam edebilirsiniz.",
  "git.managedWorktree.manage.error.dirty":
    "Worktree'de commit edilmemiş değişiklikler var",
  "git.managedWorktree.manage.error.running": "Çalışan bir görev var",
  "git.managedWorktree.manage.error.terminal":
    "Önce bu dizinde çalışan terminalleri kapatın",
  "git.managedWorktree.manage.error.creating": "Bu worktree hâlâ oluşturuluyor",
  "git.managedWorktree.manage.error.generic": "Worktree silinemedi",
  "git.managedWorktree.manage.error.tasks":
    "Bir görev bu worktree'yi kullanıyor",
  "git.managedWorktree.manage.error.removing": "Bu worktree siliniyor",
  "git.managedWorktree.manage.error.sessionClose":
    "Bu worktree'yi kullanan görevler boşaltılamadı. Worktree korundu.",
  "git.managedWorktree.ref.currentHead": "Geçerli HEAD ({ref})",
  "git.managedWorktree.ref.detached": "ayrık HEAD · {sha}",
  "git.managedWorktree.ref.localBranches": "Yerel dallar",
  "git.managedWorktree.ref.note":
    "Yeni çalışma ağacı seçilen daldan oluşturulur. Yerel dalınız değişmez. Henüz işlenmemiş değişiklikler dahil edilmez.",
  "git.managedWorktree.ref.remoteBranches": "Uzak dallar",
  "git.managedWorktree.ref.title": "Yeni çalışma ağacının başlangıç noktası",
  "git.managedWorktree.toggle.label": "çalışma ağacı",
  "git.managedWorktree.toggle.tooltip":
    "Yeni bir çalışma ağacında çalıştır: Bu bağımsız kopya, yerel çalışma kopyanızla paralel çalışır.",
  "git.readonly": "Salt okunur",
  "git.section.branch": "Dal karşılaştırması",
  "git.section.conflicted": "Çakışan",
  "git.section.lastTurn": "Son tur",
  "git.section.staged": "Hazırlanmış",
  "git.section.unstaged": "Hazırlanmamış",
  "git.section.untracked": "İzlenmeyen",
  "git.selection.count": "{count} öğe seçili",
  "git.selection.toggle": "{file} dosyasını seç veya seçimini kaldır",
  "git.source.branch": "Daldaki tüm değişiklikler",
  "git.source.lastTurn": "Son tur",
  "git.source.lastTurnTurn":
    "Görev dosyalarının {turn}. turdaki anlık görüntüsü",
  "git.source.staged": "Hazırlanmış",
  "git.source.unstaged": "Hazırlanmamış",
  "git.source.workspaceScope":
    "Varsayılan olarak yalnızca geçerli çalışma alanındaki değişiklikler gösterilir.",
  "git.summary.aheadBehind": "{ahead} ileride / {behind} geride",
  "git.summary.scopeWorkspace": "Geçerli çalışma alanının alt ağacı",
  "git.tree.clearSearch": "Dosya filtresini temizle",
  "git.tree.emptyDescription":
    "Bu kaynak şu anda gezinebileceğiniz bir dizin yapısı sunmuyor.",
  "git.tree.emptyDirectoryDescription":
    "Başka bir dizine geçin veya tam listeye dönmek için geçerli dizine yeniden tıklayın.",
  "git.tree.emptyDirectoryTitle": "Bu dizinde değişen dosya yok",
  "git.tree.emptySearchDescription":
    "Arama metnini değiştirin veya geçerli ağaçtaki tüm dosyaları görmek için filtreyi temizleyin.",
  "git.tree.emptySearchTitle": "Filtreyle eşleşen dosya yok",
  "git.tree.emptyTitle": "Burada dizin yok",
  "git.tree.searchPlaceholder": "Dosyaları filtrele...",
  "git.tree.toggleFolder": "Klasörü genişlet veya daralt",
  "gitGraph.column.author": "Yazar",
  "gitGraph.column.commit": "İşleme",
  "gitGraph.column.date": "Tarih",
  "gitGraph.column.description": "Açıklama",
  "gitGraph.column.graph": "Grafik",
  "gitGraph.detail.author": "Yazar",
  "gitGraph.detail.commit": "İşleme",
  "gitGraph.detail.date": "Tarih",
  "gitGraph.detail.parents": "Üst işlemeler",
  "gitGraph.detail.subject": "Konu",
  "gitGraph.dialogDescription":
    "Geçerli deponun işleme grafiğini görüntüleyin.",
  "gitGraph.empty.description": "Bu deponun henüz işleme geçmişi yok.",
  "gitGraph.empty.title": "İşleme yok",
  "gitGraph.error.requestFailed": "Git grafiği yüklenemedi: {error}",
  "gitGraph.graphAriaLabel": "Git işleme grafiği",
  "gitGraph.inspectAction": "İşlemeyi incele",
  "gitGraph.loadMore": "Daha fazla işleme yükle",
  "gitGraph.loadMore.loading": "Daha fazla işleme yükleniyor...",
  "gitGraph.menuAction": "Git grafiği",
  "gitGraph.metric.merges": "{count} birleştirme",
  "gitGraph.metric.refs": "{count} referans",
  "gitGraph.refresh": "Git grafiğini yenile",
  "gitGraph.refreshFailed": "Git grafiği yenilenemedi: {error}",
  "gitGraph.selectedCommit": "Seçili işleme",
  "gitGraph.subtitle": "{lanes} şeritte {count} işleme",
  "gitGraph.subtitle.hasMore": "{lanes} şeritte son {count} işleme",
  "gitGraph.title": "Git grafiği",
  "globalNotice.highspeed.badge": "Quin ve Coding Plan’a özel avantajlar",
  "globalNotice.highspeed.close": "Highspeed paylaşım kartını kapat",
  "globalNotice.highspeed.copyImage": "Görseli kopyala",
  "globalNotice.highspeed.copySummary":
    "Quin Highspeed kartını kullandım ve {duration} saniye kazandım. Sen de dene. Quin’u indir: https://www.quinwork.com",
  "globalNotice.highspeed.imageCopied": "Hızlandırma istatistikleri kopyalandı",
  "globalNotice.highspeed.imageCopyFailed":
    "Görsel kopyalanamadı. Tekrar deneyin.",
  "globalNotice.highspeed.imageSummary":
    "{tokens} token · {duration} sn kazanıldı",
  "globalNotice.highspeed.lessWaiting": "%{percent} daha az bekleme",
  "globalNotice.highspeed.relativeTaskDuration": "Göreli üretim süresi",
  "globalNotice.highspeed.share": "Paylaş",
  "globalNotice.highspeed.sidebarTagline": "Ne kadar hız kazandığını paylaş",
  "globalNotice.highspeed.speedSummary": "HighSpeed · {duration}",
  "globalNotice.highspeed.standardTaskSpeed": "Standart üretim hızı",
  "globalNotice.highspeed.summary": "{tokens} çıktı tokenı · {duration} sn",
  "globalNotice.highspeed.tagline": "Bir Highspeed anını paylaş",
  "globalNotice.highspeed.textCopied": "Paylaşım metni kopyalandı",
  "globalNotice.highspeed.textCopyFailed":
    "Paylaşım metni kopyalanamadı. Tekrar deneyin.",
  "globalNotice.highspeed.title": "Highspeed çalıştırması tamamlandı",
  "globalNotice.highspeed.view": "Görüntüle",
  "imageEditor.addedToChat": "Eklendi. Göndermeden önce kaldırabilirsiniz.",
  "imageEditor.applyText": "Metin ekle",
  "imageEditor.color": "İşaretleme rengi",
  "imageEditor.discard": "Değişiklikleri at",
  "imageEditor.keepEditing": "Düzenlemeye devam et",
  "imageEditor.noComposer":
    "Bu görseli ekleyebileceğiniz bir sohbet giriş alanı yok",
  "imageEditor.redo": "Yinele",
  "imageEditor.saveFailed": "Görsel kaydedilemedi. Yeniden deneyin.",
  "imageEditor.textValue": "İşaretleme metni",
  "imageEditor.tools": "Görsel düzenleme araçları",
  "imageEditor.undo": "Geri al",
  "imageEditor.unsavedDescription": "Düzenlenen görüntü sohbete eklensin mi?",
  "imageEditor.unsavedTitle": "Çiziminiz sohbete eklenmedi",
  "library.addLink": "Bağlantı ekle",
  "library.addLink.cancel": "İptal",
  "library.addLink.confirm": "Ekle",
  "library.addLink.title": "Bağlantı başlığı (isteğe bağlı)",
  "library.addLink.titlePlaceholder": "Bağlantı için bir başlık ekleyin",
  "library.addLink.url": "Bağlantı URL'si",
  "library.addToTask": "Göreve ekle",
  "library.addToTask.emptyHint": "Bu kayıt için kullanılabilir içerik yok.",
  "library.addToTask.started": "Kitaplık içeriğiyle görev oluşturuldu",
  "library.allItemsTitle": "Yerel materyaller",
  "library.author.local": "Bu cihaz",
  "library.autosavedAt": "Otomatik kaydedildi {time}",
  "library.backToLibrary": "Kitaplığa dön",
  "library.breadcrumb": "Geçerli klasör",
  "library.cancelEdit": "İptal",
  "library.cloudUnavailable": "Bulut özellikleri henüz kullanılamıyor",
  "library.code.copied": "Kopyalandı",
  "library.code.copy": "Kodu kopyala",
  "library.code.copyFailed": "Kopyalanamadı",
  "library.code.lineNumbers": "Satır numaraları",
  "library.code.wrap": "Satırları kaydır",
  "library.col.author": "Yazar",
  "library.col.name": "Ad",
  "library.col.size": "Boyut",
  "library.col.type": "Tür",
  "library.col.updated": "Güncellendi",
  "library.copiedLink": "Bağlantı kopyalandı",
  "library.create.csv": "Yeni sayfa (.csv)",
  "library.create.csvDefault": "Adsız sayfa",
  "library.create.doc": "Yeni belge (.md)",
  "library.create.docDefault": "Adsız belge",
  "library.createMenu": "Yeni oluştur",
  "library.deleteConfirm.cancel": "İptal",
  "library.deleteConfirm.confirm": "Sil",
  "library.deleteConfirm.description":
    '"{name}" ve içeriği kaldırılacak. Bu işlem geri alınamaz.',
  "library.deleteConfirm.title": "Bu kayıt silinsin mi?",
  "library.edit": "Düzenle",
  "library.editor.addBlock": "Blok ekle",
  "library.editor.aiClose": "AI düzenlemeyi kapat",
  "library.editor.aiCopied": "Seçili metin kopyalandı — konuşmaya yapıştırın",
  "library.editor.aiDefaultInstruction":
    "Bu içeriği anlamını koruyarak düzelt.",
  "library.editor.aiEdit": "AI düzenleme",
  "library.editor.aiInstruction": "AI düzenleme talimatı",
  "library.editor.aiInstructionPlaceholder":
    "Bu içeriğin nasıl değiştirileceğini AI'ya söyleyin…",
  "library.editor.aiSelectText": "AI düzenlemeyi kullanmadan önce metin seçin",
  "library.editor.aiSelection": "Seçili içerik",
  "library.editor.aiSend": "Sohbete gönder",
  "library.editor.aiShortcutHint":
    "Göndermek için ⌘/Ctrl + Enter, iptal için Esc",
  "library.editor.aiTaskStarted": "AI düzenleme görevi oluşturuldu",
  "library.editor.aiTaskUnavailable": "AI düzenleme henüz kullanılamıyor",
  "library.editor.alignCenter": "Ortala",
  "library.editor.alignLeft": "Sola hizala",
  "library.editor.alignRight": "Sağa hizala",
  "library.editor.assetKindMismatch":
    "Seçilen dosya ekleme türüyle eşleşmiyor.",
  "library.editor.assetPickFailed": "Dosya seçilemedi. Lütfen tekrar deneyin.",
  "library.editor.assetReadFailed": "Dosya okunamadı. Lütfen tekrar deneyin.",
  "library.editor.assetUnavailable": "Bu ana makine dosya seçemiyor.",
  "library.editor.assetWriteFailed":
    "Kitaplık eki yazılamadı. Lütfen tekrar deneyin.",
  "library.editor.block.callout": "Bilgi kutusu bloğu",
  "library.editor.block.columns": "Sütun bloğu",
  "library.editor.block.equation": "Denklem bloğu",
  "library.editor.block.table": "Tablo bloğu",
  "library.editor.block.toggle": "Açılır blok",
  "library.editor.blockCopied": "Blok kopyalandı",
  "library.editor.blockMenu": "Blok eylemleri",
  "library.editor.blockToolbar": "Blok araç çubuğu",
  "library.editor.blockType": "Blok türü",
  "library.editor.bold": "Kalın",
  "library.editor.bulletList": "Madde işaretli liste",
  "library.editor.callout": "Bilgi kutusu",
  "library.editor.callout.text": "Bilgi kutusu metni",
  "library.editor.callout.variant": "Bilgi kutusu türü",
  "library.editor.code": "Satır içi kod",
  "library.editor.codeBlock": "Kod bloğu",
  "library.editor.codeLanguage": "Kod dili",
  "library.editor.color.accent": "Vurgu",
  "library.editor.color.blue": "Mavi",
  "library.editor.color.cyan": "Camgöbeği",
  "library.editor.color.default": "Varsayılan",
  "library.editor.color.green": "Yeşil",
  "library.editor.color.purple": "Mor",
  "library.editor.color.red": "Kırmızı",
  "library.editor.color.yellow": "Sarı",
  "library.editor.columns": "Sütunlar",
  "library.editor.columns.count": "Sütun sayısı",
  "library.editor.comment": "Yorum",
  "library.editor.commentUnavailable": "Yorumlar henüz kullanılamıyor",
  "library.editor.copy": "Kopyala",
  "library.editor.copyBlock": "Bloğu kopyala",
  "library.editor.cut": "Kes",
  "library.editor.delete": "Sil",
  "library.editor.divider": "Ayırıcı",
  "library.editor.draggingBlock": "Blok sürükleniyor",
  "library.editor.duplicate": "Çoğalt",
  "library.editor.duplicateBlock": "Çoğalt",
  "library.editor.emoji": "Emoji",
  "library.editor.emptyHeading": "(Adsız başlık)",
  "library.editor.equation": "Denklem",
  "library.editor.equation.edit": "Denklemi düzenle",
  "library.editor.equation.source": "Denklem kaynağı",
  "library.editor.file": "Dosya",
  "library.editor.fileUnavailable":
    "Video veya dosya ekleme henüz kullanılamıyor",
  "library.editor.group.basic": "Temel bloklar",
  "library.editor.group.media": "Medya",
  "library.editor.heading1": "Başlık 1",
  "library.editor.heading2": "Başlık 2",
  "library.editor.heading3": "Başlık 3",
  "library.editor.heading4": "Başlık 4",
  "library.editor.heading5": "Başlık 5",
  "library.editor.heading6": "Başlık 6",
  "library.editor.image": "Görsel",
  "library.editor.imagePasteFailed":
    "Görsel yapıştırılamadı. Lütfen tekrar deneyin.",
  "library.editor.imageUnavailable":
    "Görsel ekleme henüz kullanılamıyor. Bunun yerine bir görsel yapıştırın.",
  "library.editor.indent": "Girintiyi artır",
  "library.editor.indentAlign": "Girinti ve hizalama",
  "library.editor.indentListOnly":
    "Girinti yalnızca liste öğeleri için kullanılabilir (paragraf girintisi Markdown'da saklanamaz)",
  "library.editor.insertAbove": "Üstüne ekle",
  "library.editor.insertBelow": "Altına ekle",
  "library.editor.italic": "İtalik",
  "library.editor.link": "Bağlantı",
  "library.editor.linkApply": "Uygula",
  "library.editor.linkInvalid":
    "Yalnızca http(s) ve mailto bağlantıları desteklenir",
  "library.editor.linkPlaceholder": "Bir bağlantı yapıştırın veya yazın",
  "library.editor.linkRemove": "Bağlantıyı kaldır",
  "library.editor.menuEmpty": "Eşleşen blok yok",
  "library.editor.menuTitle": "Blok ekle",
  "library.editor.mermaid": "Diyagram",
  "library.editor.noLanguage": "Dil bulunamadı",
  "library.editor.numberList": "Numaralı liste",
  "library.editor.outdent": "Girintiyi azalt",
  "library.editor.outline": "Belge ana hatları",
  "library.editor.paragraph": "Metin",
  "library.editor.placeholder":
    "Yazmaya başlayın veya içerik eklemek için / yazın",
  "library.editor.quote": "Alıntı",
  "library.editor.recentEditor": "Son düzenleyen",
  "library.editor.searchLanguage": "Dil ara…",
  "library.editor.selectBlock": "Geçerli bloğu seç",
  "library.editor.strikethrough": "Üstü çizili",
  "library.editor.table": "Tablo",
  "library.editor.table.addColumn": "Sütun ekle",
  "library.editor.table.addRow": "Satır ekle",
  "library.editor.table.removeColumn": "Sütunu kaldır",
  "library.editor.table.removeRow": "Satırı kaldır",
  "library.editor.taskList": "Görev listesi",
  "library.editor.textColor": "Metin rengi",
  "library.editor.textPlaceholder": "metin",
  "library.editor.toggle": "Açılır bölüm",
  "library.editor.toggle.summary": "Açılır başlık",
  "library.editor.toggle.text": "Açılır içerik",
  "library.editor.toolbar": "Markdown araç çubuğu",
  "library.editor.turnInto": "Şuna dönüştür",
  "library.editor.underline": "Altı çizili",
  "library.editor.video": "Video",
  "library.empty.folders":
    "Henüz materyal yok — başlamak için dosya içe aktarın.",
  "library.empty.items": "Yerel materyaller burada görünür.",
  "library.empty.recent": "Son kullanılan öğeler burada görünür.",
  "library.empty.search": "Eşleşen materyal yok.",
  "library.entryMenu": "Kayıt eylemleri",
  "library.favorites": "Favorilerim",
  "library.fileType.archive": "Arşivler",
  "library.fileType.audio": "Ses",
  "library.fileType.code": "Kod",
  "library.fileType.document": "Belgeler",
  "library.fileType.image": "Görseller",
  "library.fileType.markdown": "Markdown",
  "library.fileType.other": "Diğer",
  "library.fileType.pdf": "PDF",
  "library.fileType.presentation": "Sunumlar",
  "library.fileType.spreadsheet": "Elektronik tablolar",
  "library.fileType.video": "Videolar",
  "library.fileType.website": "Web siteleri",
  "library.filter.allTypes": "Tüm türler",
  "library.folder.collapse": "Klasörü daralt",
  "library.folder.expand": "Klasörü genişlet",
  "library.group.count": "{count} dosya",
  "library.importFiles": "Dosyaları içe aktar",
  "library.info.created": "Oluşturuldu",
  "library.info.size": "Boyut",
  "library.info.type": "Tür",
  "library.info.updated": "Güncellendi",
  "library.menu.delete": "Sil",
  "library.menu.favorite": "Favorilere ekle",
  "library.menu.moveTo": "Şuraya taşı…",
  "library.menu.newSubfolder": "Yeni alt klasör",
  "library.menu.openFolder": "Klasörü aç",
  "library.menu.preview": "Önizleme",
  "library.menu.rename": "Yeniden adlandır",
  "library.menu.share": "Paylaş",
  "library.menu.shareCopied": "Paylaşım bağlantısı kopyalandı",
  "library.menu.shareToFriend": "Arkadaşlarınızla paylaş",
  "library.menu.unfavorite": "Favorilerden çıkar",
  "library.menu.uploadToCloud": "Buluta yükle",
  "library.nav.collapse": "Kenar çubuğunu daralt",
  "library.nav.expand": "Kenar çubuğunu genişlet",
  "library.nav.localArtifacts": "Yerel materyaller",
  "library.nav.recent": "Son kullanılanlar",
  "library.nav.search": "Ara",
  "library.newFolder": "Yeni klasör",
  "library.newFolderDefault": "Yeni klasör",
  "library.preview.back": "Geri",
  "library.preview.binaryUnsupported":
    "Bu ikili dosya burada henüz önizlenemiyor.",
  "library.preview.copiedMarkdown": "Markdown kopyalandı",
  "library.preview.copyLink": "Bağlantıyı kopyala",
  "library.preview.copyMarkdown": "Markdown'ı kopyala",
  "library.preview.csvParseFailed":
    "Tablo metni ayrıştırılamadı. Dosya kodlamasını veya ayırıcıyı kontrol edin.",
  "library.preview.docInfo": "Belge bilgileri",
  "library.preview.empty": "Bu dosya boş",
  "library.preview.export": "Dışa aktar",
  "library.preview.exportFailed": "Dışa aktarma başarısız",
  "library.preview.exportMarkdown": "Markdown paketini dışa aktar",
  "library.preview.exportMarkdownSuccess":
    "Markdown paketi {path} konumuna kaydedildi",
  "library.preview.exportPdf": "PDF dışa aktar",
  "library.preview.exportPdfSuccess": "PDF {path} konumuna kaydedildi",
  "library.preview.exportUnavailable":
    "Bu ana makinede dışa aktarma kullanılamıyor.",
  "library.preview.externalHint": "Bu biçim belge görüntüleyicide açılır.",
  "library.preview.flipHorizontal": "Yatay çevir",
  "library.preview.flipVertical": "Dikey çevir",
  "library.preview.loadFailed": "Yüklenemedi. Lütfen tekrar deneyin.",
  "library.preview.loading": "Yükleniyor…",
  "library.preview.notWired":
    "Bu biçim için görüntüleyici ileriki bir sürümde gelecek.",
  "library.preview.openExternal": "Görüntüleyicide aç",
  "library.preview.openInBrowser": "Tarayıcıda aç",
  "library.preview.oversized":
    "Bu dosya yerleşik önizleme sınırını{size} aşıyor. İndirin veya harici bir uygulamayla açın.",
  "library.preview.oversizedSize": " ({megabytes} MB)",
  "library.preview.pin": "Sabitle",
  "library.preview.previewMode": "Önizleme",
  "library.preview.rotateLeft": "Sola döndür",
  "library.preview.rotateRight": "Sağa döndür",
  "library.preview.stableText": "Sabit metin",
  "library.preview.truncated": "Metin boyut sınırında kesildi",
  "library.preview.unpin": "Sabitlemeyi kaldır",
  "library.preview.unsupported": "Bu biçim burada henüz önizlenemiyor.",
  "library.preview.videoUnsupported": "Bu video mevcut ortamda oynatılamıyor.",
  "library.preview.visualize": "Görselleştir",
  "library.preview.zoom": "Yakınlaştırma",
  "library.preview.zoomIn": "Yakınlaştır",
  "library.preview.zoomOut": "Uzaklaştır",
  "library.preview.zoomReset": "Yakınlaştırmayı sıfırla",
  "library.recent.col.lastAccessed": "Son erişim",
  "library.recent.col.location": "Konum",
  "library.recent.col.owner": "Sahip",
  "library.recent.empty.shared": "Bulutta paylaşım henüz desteklenmiyor",
  "library.recent.tab.recentAccess": "Son erişilenler",
  "library.recent.tab.sharedByMe": "Benim paylaştıklarım",
  "library.recent.tab.sharedWithMe": "Benimle paylaşılanlar",
  "library.recentTitle": "Son kullanılanlar",
  "library.rootName": "Kitaplığım (kök)",
  "library.save": "Kaydet",
  "library.saveFailed": "Kaydedilemedi, lütfen tekrar deneyin",
  "library.saved": "Kaydedildi",
  "library.saving": "Kaydediliyor…",
  "library.search.placeholder": "Kitaplıkta ara",
  "library.searchDialogClose": "Kapat",
  "library.searchDialogNavigate": "Gezin",
  "library.searchDialogNoResults": "Eşleşen belge yok",
  "library.searchDialogOpen": "Aç",
  "library.searchDialogRecent": "Son görüntülenenler",
  "library.searchDocsPlaceholder": "Belgelerde ara",
  "library.searchDocsTitle": "Belgelerde ara",
  "library.searchInResultsHint": "Eşleşmeler içerik alanında listelenir.",
  "library.searchResultsTitle": "Arama sonuçları",
  "library.section.myFiles": "Dosyalarım",
  "library.section.teamSpace": "Ekip alanı",
  "library.selection.clear": "Seçimi temizle",
  "library.selection.count": "{count} seçili",
  "library.sidebar.collapse": "Kenar çubuğunu daralt",
  "library.sidebar.expand": "Kenar çubuğunu genişlet",
  "library.teamSpace.comingSoon": "Bu özellik henüz kullanılamıyor",
  "library.teamSpace.newMenu": "Ekip alanında yeni",
  "library.teamSpace.unavailable": "Ekip alanı yakında geliyor.",
  "library.title": "Kitaplık",
  "library.type.doc": "Belge",
  "library.type.file": "Dosya",
  "library.type.sheet": "Sayfa",
  "library.type.slides": "Slaytlar",
  "library.unavailable": "Bu bağlantı kitaplığı sunmuyor.",
  "library.ungrouped": "Gruplanmamış",
  "library.upload.files": "Dosya yükle",
  "library.upload.folder": "Klasör yükle",
  "library.uploadAndImport": "Yükle ve içe aktar",
  "library.visualize.started": "Görselleştirme görevi oluşturuldu",
  "library.visualize.unavailable": "Görselleştir henüz kullanılamıyor",
  "locale.switchLanguage": "Dili değiştir",
  "login.apiKey.cancel": "İptal",
  "login.apiKey.continue": "Devam et",
  "login.apiKey.emptyError": "Bir API anahtarı girin.",
  "login.apiKey.getApiKey": "API anahtarı al",
  "login.apiKey.placeholder": "API anahtarını girin",
  "login.apiKey.providerLabel": "API anahtarı sağlayıcısı",
  "login.apiKey.providerLoading": "Sağlayıcılar yükleniyor…",
  "login.apiKey.providerMissingError":
    "{provider} için yerleşik sağlayıcı yapılandırması bulunamadı. Lütfen daha sonra tekrar deneyin.",
  "login.apiKey.saveError": "API anahtarı kaydedilemedi: {error}",
  "login.apiKey.skipError": "API anahtarı kurulumu atlanamadı: {error}",
  "login.apiKey.title": "API anahtarı",
  "login.description":
    "Quin’u kullanmaya başlamak için Z.AI hesabınızla oturum açın",
  "login.expired.action": "Yeniden oturum aç",
  "login.expired.description":
    "Hesabınızı güvende tutmak için yeniden oturum açın.",
  "login.expired.restart": "Onayla ve yeniden başlat",
  "login.expired.title": "Oturumunuzun süresi doldu",
  "login.oauth.activeProviderHint":
    "Etkin sağlayıcı: {provider}. Yeniden oturum açarsanız mevcut oturum kimliğiniz değiştirilir.",
  "login.oauth.button": "{provider} ile devam et",
  "login.oauth.button.bigmodel": "BigModel’e bağlan",
  "login.oauth.button.zai": "Z.ai'ye bağlan",
  "login.oauth.cancel": "İptal",
  "login.oauth.loadingProviders": "Hesap sağlayıcıları yükleniyor...",
  "login.oauth.loginFailure": "Oturum açılamadı. Yeniden deneyin.",
  "login.oauth.regionTag.bigmodel": "CN",
  "login.oauth.regionTag.zai": "Küresel",
  "login.oauth.retry": "Oturum açmayı yeniden dene",
  "login.oauth.waiting": "{provider} ile kimlik doğrulaması bekleniyor...",
  "login.selfHosted.connect": "Kendi barındırdığınız bir örneğe bağlan",
  "login.selfHosted.waiting":
    "Tarayıcı açıldı — oturum açmayı orada tamamlayın; bu örneğin kimlik bilgisi otomatik kaydedilir.",
  "login.skip": "Şimdilik atla",
  "login.title": "Quin’a hoş geldiniz",
  "login.useApiKey": "API anahtarı kullan",
  "logout.confirm.cancel": "İptal",
  "logout.confirm.descriptionDefault":
    "Bağlantı kesildikten sonra uygulama yeniden başlayacak. Hesabınızı yeniden bağlamanız gerekecek.",
  "logout.confirm.descriptionWithRunningSessions":
    "Şu anda {count} oturum çalışıyor. Bağlantıyı kestiğinizde bu oturumlar kesintiye uğrayacak ve uygulama yeniden başlayacak.",
  "logout.confirm.ok": "Bağlantıyı kes ve yeniden başlat",
  "logout.confirm.title": "Bağlantı kesilsin ve Quin yeniden başlatılsın mı?",
  "manualClaimPlan.banner.aria": "Alabileceğiniz deneme planı",
  "manualClaimPlan.banner.bonus": "bonus",
  "manualClaimPlan.banner.claim": "Al",
  "manualClaimPlan.banner.close": "Teklifi kapat",
  "manualClaimPlan.banner.dismissConfirm.claim": "Şimdi al",
  "manualClaimPlan.banner.dismissConfirm.close": "Yine de kapat",
  "manualClaimPlan.banner.dismissConfirm.description":
    "Bu tekliften yararlanma fırsatları sınırlı. Teklifi kapatırsanız bu fırsatı kaçırabilirsiniz. Şimdi almak ister misiniz?",
  "manualClaimPlan.banner.dismissConfirm.title":
    "Tekliften yararlanma fırsatını kaçıracaksınız",
  "manualClaimPlan.banner.period.daily": "Günlük",
  "manualClaimPlan.banner.period.oneTime": "Tek seferlik",
  "manualClaimPlan.banner.subtitle.daily": "{model} günlük bonusu",
  "manualClaimPlan.banner.subtitle.oneTime": "{model} için tek seferlik bonus",
  "manualClaimPlan.banner.tag": "Sınırlı süreli teklif",
  "manualClaimPlan.banner.unit.tokens": "TOKEN",
  "manualClaimPlan.claim.dialog.acknowledge": "Anladım",
  "manualClaimPlan.claim.dialog.confirm": "Kullanmaya başla",
  "manualClaimPlan.claim.dialog.endsAt": "Geçerlilik sonu",
  "manualClaimPlan.claim.dialog.modelSettings": "Planı görüntüle",
  "manualClaimPlan.claim.dialog.replay": "Bilet animasyonunu yeniden oynat",
  "manualClaimPlan.claim.dialog.startsAt": "Başlangıç",
  "manualClaimPlan.claim.failure.alreadyClaimed": "Bu planı zaten aldınız.",
  "manualClaimPlan.claim.failure.generic":
    "Plan alınamadı. Daha sonra yeniden deneyin.",
  "manualClaimPlan.claim.failure.ineligible":
    "Hesabınız veya uygulama sürümünüz bu teklifin koşullarını karşılamıyor.",
  "manualClaimPlan.claim.failure.invalidRequest":
    "Planı alma isteği geçersiz. Yenileyip yeniden deneyin.",
  "manualClaimPlan.claim.failure.loginRequired":
    "Bu planı almak için önce oturum açın.",
  "manualClaimPlan.claim.failure.notFound": "Böyle bir plan yok.",
  "manualClaimPlan.claim.failure.quotaExhausted": "Bugünkü kontenjan doldu.",
  "manualClaimPlan.claim.failure.quotaExhausted.nextTime":
    "Bugünkü kontenjan doldu. Bir sonraki fırsatta tekrar kontrol edin.",
  "manualClaimPlan.claim.failure.quotaExhausted.tomorrow":
    "Bugünkü kontenjan doldu. Yarın yeniden deneyin.",
  "manualClaimPlan.claim.failure.title": "Plan alınamadı",
  "manualClaimPlan.claim.failure.unavailable":
    "Bu teklif sona erdi veya şu anda kullanılamıyor.",
  "manualClaimPlan.claim.share.actionFailed":
    "Paylaşım başarısız oldu. Lütfen tekrar deneyin.",
  "manualClaimPlan.claim.share.close": "Paylaşımı kapat",
  "manualClaimPlan.claim.share.copyImage": "Görseli kopyala",
  "manualClaimPlan.claim.share.copyImageSucceeded": "Görsel kopyalandı",
  "manualClaimPlan.claim.share.copyText": "Metni kopyala",
  "manualClaimPlan.claim.share.copyTextSucceeded": "Metin kopyalandı",
  "manualClaimPlan.claim.share.getImage": "Görseli al",
  "manualClaimPlan.claim.share.label": "Kopyala ve paylaş",
  "manualClaimPlan.claim.share.saveImage": "Görseli kaydet",
  "manualClaimPlan.claim.share.twitterText":
    "Quin'da {subtitle} aldım. Siz de almak için Quin'u indirip kurun. https://www.quinwork.com",
  "manualClaimPlan.claim.share.twitterTextLabel": "Twitter/X gönderi metni",
  "manualClaimPlan.claim.startUsingUnavailable":
    "Başlangıç Planı henüz hazır değil. Model ayarlarınız değişmedi. Daha sonra yenileyip yeniden deneyin.",
  "manualClaimPlan.claim.success.description":
    "Başlangıç Planı kullanıma hazır.",
  "manualClaimPlan.claim.success.description.prefix": "",
  "manualClaimPlan.claim.success.description.suffix": " kullanıma hazır.",
  "manualClaimPlan.claim.success.pending.description.afterTime":
    " tarihinde kullanıma açılacak.",
  "manualClaimPlan.claim.success.pending.description.beforeTime": ", ",
  "manualClaimPlan.claim.success.pending.description.prefix": "",
  "manualClaimPlan.claim.success.title": "Artık {plan} planına erişebilirsiniz",
  "manualClaimPlan.claim.ticket.benefit": "{model} {amount} {unit}",
  "manualClaimPlan.claim.ticket.benefit.daily":
    "{model} için günlük {amount} {unit}",
  "markdownImage.download": "Görseli indir",
  "markdownImage.downloadFailed": "Görsel indirilemedi",
  "markdownImage.downloadStarted": "Görsel indirme işlemi başladı",
  "markdownImage.downloadSucceeded": "Görsel {path} konumuna kaydedildi",
  "markdownImage.next": "Sonraki görsel",
  "markdownImage.previous": "Önceki görsel",
  "markdownImage.zoomIn": "Yakınlaştır",
  "markdownImage.zoomOut": "Uzaklaştır",
  "markdownTable.collapseScrollMode": "Tablonun kaydırma alanını daralt",
  "markdownTable.copyFailed": "Tablo kopyalanamadı: {error}",
  "markdownTable.copyMarkdown": "Markdown olarak kopyala",
  "markdownTable.copySucceeded": "Markdown tablosu kopyalandı",
  "markdownTable.downloadCsv": "CSV olarak indir",
  "markdownTable.downloadFailed": "Tablo indirilemedi",
  "markdownTable.expandScrollMode": "Tablonun kaydırma alanını genişlet",
  "markdownTable.openPreview": "Tabloyu önizle",
  "markdownTable.previewDescription":
    "Tabloyu daha geniş, kaydırılabilir bir görünümde inceleyin.",
  "markdownTable.previewTitle": "Tablo önizlemesi",
  "marketingTouch.failed": "İşlem başarısız oldu. Daha sonra yeniden deneyin.",
  "marketingTouch.idle": "Hazır",
  "marketingTouch.preparing": "İşlem başarılı. Sonuç hazırlanıyor...",
  "marketingTouch.submitting": "İşleniyor...",
  "marketingTouch.succeeded": "İşlem başarılı",
  "marketingTouch.uncertain":
    "Sonuç doğrulanamadı. Haklarınızı daha sonra kontrol edin. Aynı isteğin birden fazla kez gönderilmesini önlemek için bu oturumda işlem yeniden denenmeyecek.",
  "marketingTouch.verifying": "Doğrulanıyor...",
  "mode.acceptEdits": "Düzenlemeleri kabul et",
  "mode.default": "Varsayılan",
  "mode.description.glm.build": "Dosyaları değiştirmeden önce sor.",
  "mode.description.glm.default": "Varsayılan onay ayarlarını kullan.",
  "mode.description.glm.edit": "Dosyaları otomatik olarak düzenle.",
  "mode.description.glm.guarded": "Risk varsa sor",
  "mode.description.glm.plan": "Düzenlemeye başlamadan önce plan yap.",
  "mode.description.glm.yolo": "Daha az onay isteyerek çalış.",
  "mode.label.glm.build": "Değişiklik yapmadan önce sor",
  "mode.label.glm.default": "Varsayılan",
  "mode.label.glm.edit": "Otomatik düzenle",
  "mode.label.glm.guarded": "Özerk mod",
  "mode.label.glm.plan": "Plan modu",
  "mode.label.glm.yolo": "Tam erişim",
  "mode.plan": "Plan",
  "mode.yoloConfirmation.acknowledgement":
    "Riskleri anlıyorum ve verilerimin güvenliğinden sorumlu olduğumu kabul ediyorum.",
  "mode.yoloConfirmation.commands": "Terminal komutları",
  "mode.yoloConfirmation.commands.description":
    "Komut çalıştırabilir, yazılım yükleyebilir veya sistem ayarlarını değiştirebilir.",
  "mode.yoloConfirmation.confirm": "Onayla",
  "mode.yoloConfirmation.description":
    "Görevler her seferinde onayınızı istemeden aşağıdaki işlemleri gerçekleştirebilir.",
  "mode.yoloConfirmation.files": "Dosyalar ve klasörler",
  "mode.yoloConfirmation.files.description":
    "Erişilebilir dosyaları okuyabilir, oluşturabilir, değiştirebilir ve silebilir.",
  "mode.yoloConfirmation.network": "Ağ ve uygulamalar",
  "mode.yoloConfirmation.network.description":
    "Ağa erişebilir, veri gönderebilir ve bağlı uygulamaları kullanabilir.",
  "mode.yoloConfirmation.risk":
    "Bu işlemler verilerin kaybolmasına veya açığa çıkmasına yol açabilir. Tam erişimi yalnızca güvendiğiniz görevler için etkinleştirin. İstediğiniz zaman başka bir izin moduna geçebilirsiniz.",
  "mode.yoloConfirmation.title": "Tam erişim etkinleştirilsin mi?",
  "model.capability.vision": "Görsel algılama",
  "modelSelection.invalidated.fallback":
    "Önceki model seçiminiz artık kullanılamıyor. Geçerli varsayılan modele geçildi. Devam etmeden önce seçimi gözden geçirin.",
  "modelSelection.invalidated.reselect":
    "Önceki model seçiminiz artık kullanılamıyor. Yeniden bir model seçin.",
  "modelTrajectory.attempt": "Deneme {attempt}",
  "modelTrajectory.close": "Kapat",
  "modelTrajectory.collapse": "Daralt",
  "modelTrajectory.collapseAll": "Tümünü daralt",
  "modelTrajectory.collapseContent": "Daralt",
  "modelTrajectory.copyContent": "İçeriği kopyala",
  "modelTrajectory.customExpansion": "Özel genişletme",
  "modelTrajectory.empty":
    "Kaydedilmiş model çağrısı yok (model-io verilerini yalnızca Quin Agent yazar)",
  "modelTrajectory.error": "Çağrı geçmişi yüklenemedi",
  "modelTrajectory.expand": "Genişlet",
  "modelTrajectory.expandAll": "Tümünü genişlet",
  "modelTrajectory.finish.contentFilter": "İçerik filtrelendi",
  "modelTrajectory.finish.length": "Uzunluk sınırı",
  "modelTrajectory.finish.stop": "Tamamlandı",
  "modelTrajectory.finish.toolCalls": "Araç çağrısı",
  "modelTrajectory.inputSection": "Girdi",
  "modelTrajectory.loading": "Çağrı geçmişi yükleniyor...",
  "modelTrajectory.message": "Mesaj",
  "modelTrajectory.openSourceDirectory": "Kaynak klasörünü aç",
  "modelTrajectory.outputSection": "Çıktı",
  "modelTrajectory.reasoning": "Akıl yürütme",
  "modelTrajectory.refresh": "Yenile",
  "modelTrajectory.role.assistant": "Asistan",
  "modelTrajectory.role.system": "Sistem",
  "modelTrajectory.role.tool": "Araç sonucu",
  "modelTrajectory.role.user": "Kullanıcı",
  "modelTrajectory.search": "Çağrı geçmişinde ara",
  "modelTrajectory.searchClose": "Aramayı kapat",
  "modelTrajectory.searchNext": "Sonraki eşleşme",
  "modelTrajectory.searchPlaceholder": "Çağrı geçmişinin içeriğinde ara…",
  "modelTrajectory.searchPrevious": "Önceki eşleşme",
  "modelTrajectory.showAll": "Genişlet",
  "modelTrajectory.source.compact": "Bağlam sıkıştırma",
  "modelTrajectory.source.main": "Ana oturum",
  "modelTrajectory.source.promptEnhance": "İstem iyileştirme",
  "modelTrajectory.source.sessionTitle": "Başlık oluşturma",
  "modelTrajectory.source.sidecar": "Yardımcı istek",
  "modelTrajectory.source.subagent": "Alt ajan",
  "modelTrajectory.source.targetCompletion": "Hedef denetimi",
  "modelTrajectory.source.unknown": "Bilinmeyen kaynak",
  "modelTrajectory.summaryCalls": "{count} çağrı",
  "modelTrajectory.summaryTokens": "Toplam token kullanımı",
  "modelTrajectory.title": "Model çağrı geçmişi",
  "modelTrajectory.toolCall": "Araç çağrısı",
  "modelTrajectory.toolId": "ID",
  "modelTrajectory.toolInput": "Girdi",
  "modelTrajectory.toolOutput": "Çıktı",
  "modelTrajectory.toolResult": "Araç sonucu",
  "modelTrajectory.truncatedNotice":
    "Çok fazla kayıt var. En son çağrılar gösteriliyor",
  "modelTrajectory.usage.input": "girdi {count}",
  "modelTrajectory.usage.output": "çıktı {count}",
  "newTab.filesPlaceholder": "Dosyalarda ara",
  "newTab.loading": "Dosyalar aranıyor…",
  "newTab.noRecent": "Son açılan web sitesi yok",
  "newTab.noResults": "Sonuç yok",
  "newTab.open": "Aç",
  "newTab.openWebsite": "Web sitesini aç",
  "newTab.recent": "Son açılanlar",
  "newTab.remove": "Son kullanılanlardan kaldır",
  "newTab.results": "Arama sonuçları",
  "newTab.retry": "Tekrar dene",
  "newTab.searchError": "Dosyalarda arama yapılamadı",
  "newTab.searchPlaceholder": "Dosya arayın veya bir URL girin",
  "newTab.showLess": "Daha az göster",
  "newTab.showMore": "Daha fazla göster",
  "newTab.unavailable": "Bu ortamda kullanılamıyor",
  "notification.command": "Komut: {command}",
  "notification.completed": "Görev tamamlandı",
  "notification.completedBody": "Görev tamamlandı",
  "notification.error": "Görev sırasında hata oluştu",
  "notification.file": "Dosya: {paths}",
  "notification.inputRequired": "Yanıtınız gerekiyor",
  "notification.permissionRequired": "Onayınız gerekiyor",
  "notification.planApprovalBody": "Devam etmek için planı gözden geçirin.",
  "notification.planApprovalRequired": "Plan onay bekliyor",
  "notification.taskWaiting": "Görev onayınızı bekliyor",
  "notification.taskWithTitle": "Görev: {title}",
  "occupationOnboarding.accounting": "Muhasebe / Denetim / Vergi",
  "occupationOnboarding.back": "Geri",
  "occupationOnboarding.coding": "Kodlama modu",
  "occupationOnboarding.codingDescription":
    "Geliştirme süreci boyunca kodu, komut çıktılarını ve değişikliklerin ayrıntılarını görmek istiyorum.",
  "occupationOnboarding.continue": "İleri",
  "occupationOnboarding.creator": "Medya / İçerik üretimi",
  "occupationOnboarding.description":
    "Günlük işinize en yakın seçeneği belirleyin.",
  "occupationOnboarding.design": "UI / UX / Görsel tasarım",
  "occupationOnboarding.developer": "Yazılım / Veri / Yapay zekâ",
  "occupationOnboarding.error": "Kaydedilemedi. Lütfen yeniden deneyin.",
  "occupationOnboarding.finance": "Finans / Muhasebe / Danışmanlık",
  "occupationOnboarding.heroDescription":
    "Birden fazla ajanla karmaşık hedeflere ulaşın.\nNerede olursanız olun, kontrol sizde kalsın.",
  "occupationOnboarding.heroTitle": "Basit, hızlı, ritminize hazır!",
  "occupationOnboarding.independent": "Girişimcilik / Serbest çalışma / OPC",
  "occupationOnboarding.infrastructure":
    "Kalite güvencesi / BT operasyonları / Güvenlik",
  "occupationOnboarding.legal": "Hukuk / İdari işler / İnsan kaynakları",
  "occupationOnboarding.marketing": "Pazarlama / Marka / Halkla ilişkiler",
  "occupationOnboarding.memory": "Çalışma alanı belleğini etkinleştir",
  "occupationOnboarding.memoryDescription":
    "Quin tercihlerinizi ve çalışma bağlamınızı hatırlasın.",
  "occupationOnboarding.migration": "Sohbetleri taşı",
  "occupationOnboarding.migrationDescription":
    "Claude Code’daki sohbet geçmişini taşı",
  "occupationOnboarding.modeDescription":
    "Quin yaptığı işleri nasıl göstersin?",
  "occupationOnboarding.modeTitle": "Arayüz modunuzu seçin",
  "occupationOnboarding.office": "Ofis çalışanı",
  "occupationOnboarding.officeMode": "Ofis modu",
  "occupationOnboarding.officeModeDescription":
    "Görevlerin ilerleyişine ve sonuçlarına odaklanıyorum. Kodu, komut çıktılarını veya diğer teknik ayrıntıları görmeye ihtiyacım yok.",
  "occupationOnboarding.operations": "Operasyon / Ticaret / Müşteri hizmetleri",
  "occupationOnboarding.other": "Diğer meslekler",
  "occupationOnboarding.preferences": "İş asistanınızı kişiselleştirin",
  "occupationOnboarding.preferencesDescription":
    "Etkinleştirmek istediğiniz özellikleri seçin.",
  "occupationOnboarding.product": "Ürün / Proje / Çözümler",
  "occupationOnboarding.saving": "Kaydediliyor...",
  "occupationOnboarding.skip": "Atla",
  "occupationOnboarding.start": "Başla",
  "occupationOnboarding.stepMode": "Arayüz modu",
  "occupationOnboarding.stepPreferences": "Tercihler",
  "occupationOnboarding.stepRole": "İşiniz",
  "occupationOnboarding.student": "Öğrenci / Öğretim / Araştırma",
  "occupationOnboarding.suggestions": "Proaktif görev önerilerini etkinleştir",
  "occupationOnboarding.suggestionsDescription":
    "Yeni sohbetlerde öneriler gösterilir. Bir öneriye tıklayarak mesaj alanını doldurabilirsiniz.",
  "occupationOnboarding.suggestionsHeading": "Önerilen görevler",
  "occupationOnboarding.title": "Ne iş yapıyorsunuz?",
  "offPeak.action.cancel": "Görevi iptal et",
  "offPeak.action.continue": "Devam et",
  "offPeak.action.continueHint":
    "Sıra biletinin süresi dolmuşsa “Devam et” seçeneği görevi sıranın sonuna ekler.",
  "offPeak.action.pause": "Duraklat",
  "offPeak.action.pauseHint":
    "Sırada bekleme süresi sınırını aşacak kadar uzun süre duraklatılan görevler yeniden sıraya alınır",
  "offPeak.badge.pausedPosition": "#{position} Duraklatıldı",
  "offPeak.badge.queuePosition": "{position}. sırada",
  "offPeak.boundSession.hint":
    "Görev bu oturumda çalışır. Görev çalışırken oturumu durdurursanız görev iptal edilir.",
  "offPeak.boundSession.label": "Çalışacağı oturum: {title}",
  "offPeak.cancel.description":
    "“{title}” durdurulacak. Görevin dosyalarda yaptığı değişiklikler korunacak.",
  "offPeak.cancel.title": "Boş zaman görevi iptal edilsin mi?",
  "offPeak.chatCreated.boundHint": "Bu oturumda çalışır",
  "offPeak.chatCreated.defaultTitle": "Yoğun saat dışı görev",
  "offPeak.chatCreated.open": "Yoğun saat dışı görevlere git",
  "offPeak.chatCreated.queued": "Yoğun saat dışı işlem için sıraya alındı",
  "offPeak.chatCreated.queuedAt": "Sıradaki konum: {position}",
  "offPeak.create.availabilityUnavailable":
    "Kullanılabilirlik doğrulanamadı. Yenileyip tekrar deneyin.",
  "offPeak.create.codingPlanOnly": "Yalnızca Coding Plan kullanıcıları için",
  "offPeak.create.codingPlanToast":
    "Boş zaman görevlerini yalnızca Coding Plan aboneleri kullanabilir.",
  "offPeak.create.defaultTitle": "Adsız",
  "offPeak.create.limitReachedAt":
    "Ücretsiz kullanım sınırına ulaşıldı. {time} sonra yeni bir görev oluşturabilirsiniz.",
  "offPeak.create.remaining.hours": "{hours} sa",
  "offPeak.create.remaining.hoursMinutes": "{hours} sa {minutes} dk",
  "offPeak.create.remaining.lessThanMinute": "1 dk’dan az",
  "offPeak.create.remaining.minutes": "{minutes} dk",
  "offPeak.create.submit": "Boş zaman görevi oluştur",
  "offPeak.create.subtitle":
    "Görevin talimatlarını ve boş zamanlarda nasıl çalışacağını belirleyin.",
  "offPeak.create.title": "Yeni boş zaman görevi",
  "offPeak.createButton": "Boş zaman görevi oluştur",
  "offPeak.delete.confirm": "Boş zaman görevini sil",
  "offPeak.delete.description":
    "Bu işlem geri alınamaz. Görev şu anda sıradaysa veya çalışıyorsa hemen durdurulur.",
  "offPeak.delete.title": "Bu boş zaman görevi silinsin mi?",
  "offPeak.discard.confirm": "Taslağı sil",
  "offPeak.discard.description":
    "Bu boş zaman görevinde yaptığınız değişiklikler kaybolacak.",
  "offPeak.discard.title": "Boş zaman görevi taslağı silinsin mi?",
  "offPeak.edit.peakHoursWarning":
    "Bu görev yoğun saatlerde çalışır. Bu durum hatalara yol açabilir.",
  "offPeak.edit.save": "Kaydet",
  "offPeak.edit.subtitle":
    "Görevin talimatlarını ve boş zamanlarda nasıl çalışacağını güncelleyin.",
  "offPeak.edit.title": "Boş zaman görevini düzenle",
  "offPeak.error.generic": "Boş zaman göreviyle ilgili işlem başarısız oldu.",
  "offPeak.error.quota":
    "Ücretsiz kullanım sınırına ulaşıldı. Daha sonra tekrar deneyin.",
  "offPeak.error.unavailable":
    "Boş zaman görevi hizmeti geçici olarak kullanılamıyor. Daha sonra tekrar deneyin.",
  "offPeak.form.fullAccessHint":
    "Görevlerin başarısız olma olasılığını azaltmak için izinleri “Tam erişim” olarak değiştirin",
  "offPeak.form.instructionsLabel": "Talimatlar",
  "offPeak.form.instructionsPlaceholder":
    "Quin’un arka planda üzerinde çalışabileceği bir görevi, beklenen sonucu ve varsa kısıtlamaları açıklayın…",
  "offPeak.form.keepAwakeHint":
    "Bilgisayarın boşta kaldığında uykuya geçmesini önler. Masaüstü uygulamasının tamamı için geçerli olan bu ayara Ayarlar → Genel bölümünden de erişebilirsiniz.",
  "offPeak.form.keepAwakeLabel": "Bilgisayarı çalışır durumda tut",
  "offPeak.form.modelLabel": "Model",
  "offPeak.form.permissionWarning":
    "Boş zaman görevleri gözetimsiz çalışır. Onay gerektiren işlemler, siz yanıt verene kadar görevi duraklatır.",
  "offPeak.form.soonestAvailable": "İlk uygun zaman",
  "offPeak.form.titleLabel": "Görev başlığı",
  "offPeak.form.titlePlaceholder": "Örn. Her gece kodu yeniden yapılandır",
  "offPeak.goToSession": "Oturuma git",
  "offPeak.history.col.instructions": "Talimatlar",
  "offPeak.history.delete": "Geçmişi sil",
  "offPeak.history.durationMinutes": "{count} dk",
  "offPeak.history.empty": "Henüz geçmiş kaydı yok.",
  "offPeak.keepAwakeBanner":
    "Quin bir sohbet yürütürken bilgisayarınızı uyanık tutun.",
  "offPeak.list.empty":
    "Henüz boş zaman görevi yok. Yoğun olmayan saatlerde ek ücret ödemeden çalıştırmak için bir görev oluşturun.",
  "offPeak.modelSelection.repairRequired":
    "Model yapılandırmasının güncellenmesi gerekiyor. Yeniden bir model seçip kaydedin.",
  "offPeak.nav.listUnavailable":
    "Boş zaman görevleri listesi yüklenemedi. Yenileyip tekrar deneyin.",
  "offPeak.newTask.bannerText":
    "Abonelere özel yeni özellik: Bir “boş zaman görevi” oluşturun. Verdiğiniz görevi, işlem kapasitesi müsait olduğunda ücretsiz tamamlayacağız.",
  "offPeak.newTask.bannerTipText":
    "Bu özellik abonelik kotanızı kullanmaz ve yalnızca abonelere sunulur.",
  "offPeak.newTask.carousel.goToSlide":
    "{index}. boş zaman görevi şablonuna git",
  "offPeak.newTask.template.customize.description":
    "Şablonu atlayıp ne yapmak istediğinizi doğrudan söyleyin.",
  "offPeak.newTask.template.customize.title": "Özelleştir",
  "offPeak.notify.completed.body": "“{title}” başarıyla tamamlandı.",
  "offPeak.notify.completed.title": "Boş zaman görevi tamamlandı",
  "offPeak.notify.failed.body": "“{title}” bir hata nedeniyle durdu.",
  "offPeak.notify.failed.title": "Boş zaman görevi başarısız oldu",
  "offPeak.sectionTitle": "Boş zaman görevleri",
  "offPeak.sidebar.groupTitle": "Boş zaman görevleri",
  "offPeak.status.cancelled": "İptal edildi",
  "offPeak.status.completed": "Başarılı",
  "offPeak.status.failed": "Başarısız",
  "offPeak.status.paused": "Duraklatıldı",
  "offPeak.status.queued": "İşlem kapasitesinin boşalması bekleniyor",
  "offPeak.status.running": "Çalışıyor",
  "offPeak.tab.history": "Geçmiş",
  "offPeak.tab.settings": "Ayarlar",
  "offPeak.tabs.idle": "Boş zaman görevi",
  "offPeak.tabs.scheduled": "Zamanlanmış görevler",
  "offPeak.templates.sectionTitle": "Boş zaman görevi şablonu",
  "offPeak.thought.enabled": "Etkin",
  "offPeak.thought.high": "Yüksek",
  "offPeak.thought.low": "Düşük",
  "offPeak.thought.max": "En yüksek",
  "offPeak.thought.nothink": "Düşünme yok",
  "offPeak.thought.off": "Kapalı",
  "onboarding.action.beginMigration": "Taşımayı başlat",
  "onboarding.action.continue": "Devam et",
  "onboarding.agentSettings.categoryToggleAllAria":
    "Tüm ajanlar için {category} kategorisini seç veya seçimini kaldır",
  "onboarding.agentSettings.empty":
    "Şu anda içe aktarılacak öğe yok. Yeniden tarayın veya taşıma yapmadan devam edin.",
  "onboarding.agentSettings.providersToggleAllAria":
    "Tüm ajanların model sağlayıcılarını seç veya seçimlerini kaldır",
  "onboarding.agentsFile.confirmAction": "Üzerine yaz ve taşı",
  "onboarding.agentsFile.confirmDescription":
    "Quin, {source} dosyasını {target} konumuna kopyalayacak.\nHedef dosya zaten varsa Quin’un varsayılan AGENTS yapılandırmasının üzerine yazılacak.",
  "onboarding.agentsFile.confirmTitle":
    "Varsayılan AGENTS.md dosyasının üzerine yazılsın mı?",
  "onboarding.agentsFile.copyTitle":
    "CLAUDE.md dosyasını AGENTS.md dosyasına kopyala",
  "onboarding.agentsFile.error":
    "AGENTS.md dosyasının taşıma durumu kontrol edilemedi: {error}",
  "onboarding.agentsFile.loading": "Kontrol ediliyor...",
  "onboarding.agentsFile.missingSource":
    "~/.claude/CLAUDE.md bulunamadığı için Claude kullanıcı belleği taşınamıyor.",
  "onboarding.agentsFile.sourceLabel": "Kaynak",
  "onboarding.agentsFile.targetLabel": "Hedef",
  "onboarding.dialog.description":
    "İlk oturumunuza nasıl başlayacağınızı seçin.",
  "onboarding.dialog.title": "Quin Work'e hoş geldiniz",
  "onboarding.entry.back": "Geri",
  "onboarding.entry.baseUrl": "Kurumsal adres",
  "onboarding.entry.baseUrlPlaceholder": "https://team.example.com",
  "onboarding.entry.brandSubtitle": "Kurumlar için ajan çalışma alanı",
  "onboarding.entry.credentialHint":
    "Kimlik bilgileri yalnızca bu kurumsal örnek için kullanılır; parola bu cihazda saklanmaz.",
  "onboarding.entry.description":
    "Kişisel mod tamamen bu cihazda çalışır. Kurumsal mod şirket hizmetinize bağlanır ve yönetici politikasına uyar.",
  "onboarding.entry.enterprise": "Kurumsal",
  "onboarding.entry.enterpriseDescription":
    "Hesaplar, bilgi birikimi, yetenekler ve ekip iş birliği için şirket hizmetinize bağlanın.",
  "onboarding.entry.enterpriseFormDescription":
    "Şirketinizin verdiği hizmet adresini ve hesap bilgilerini girin.",
  "onboarding.entry.enterpriseTitle": "Kuruma bağlan",
  "onboarding.entry.eyebrow": "İlk çalıştırma",
  "onboarding.entry.hidePassword": "Parolayı gizle",
  "onboarding.entry.invalidCredentials": "Hesap veya parola hatalı.",
  "onboarding.entry.invalidUrl":
    "Geçerli bir http:// veya https:// kurumsal adresi girin.",
  "onboarding.entry.loggingIn": "Bağlanıyor…",
  "onboarding.entry.login": "Çalışma alanına giriş yap",
  "onboarding.entry.password": "Parola",
  "onboarding.entry.passwordPlaceholder": "Şirket parolanızı girin",
  "onboarding.entry.personal": "Kişisel",
  "onboarding.entry.personalDescription":
    "Şirket hesabı gerekmez. Çalışma alanları, oturumlar ve model ayarları bu cihazda kalır.",
  "onboarding.entry.privacyHint":
    "Kişisel dosyalar ve oturumlar bu cihazda kalır. Ağ istekleri yalnızca bulut özelliği kullandığınızda yapılır.",
  "onboarding.entry.rateLimited":
    "Çok fazla deneme. Daha sonra tekrar deneyin.",
  "onboarding.entry.required": "Kurumsal adresi, hesabı ve parolayı girin.",
  "onboarding.entry.showPassword": "Parolayı göster",
  "onboarding.entry.title": "Nasıl çalışacağınızı seçin",
  "onboarding.entry.unreachable":
    "Kurumsal hizmete ulaşılamadı. Adresi ve ağı kontrol edin.",
  "onboarding.entry.username": "Hesap",
  "onboarding.entry.usernamePlaceholder": "E-posta veya kullanıcı adı",
  "onboarding.finish.currentAgentsFile": "AGENTS.md taşınıyor",
  "onboarding.finish.currentSettings": "Ajan ayarları içe aktarılıyor",
  "onboarding.finish.currentWorkspace":
    "{workspace} çalışma alanındaki oturumlar taşınıyor",
  "onboarding.finish.done": "Taşıma tamamlandı",
  "onboarding.finish.ready":
    "Devam etmeden önce içe aktarılanları gözden geçirin.",
  "onboarding.finish.summary.agentsFile": "AGENTS.md",
  "onboarding.finish.summary.label.failed": "Başarısız",
  "onboarding.finish.summary.label.imported": "İçe aktarıldı",
  "onboarding.finish.summary.label.skipped": "Atlandı",
  "onboarding.finish.summary.sessions": "Oturum taşıma",
  "onboarding.finish.summary.sessions.detail":
    "İçe aktarılan: {imported}, atlanan: {skipped}, başarısız: {failed}.",
  "onboarding.finish.summary.settings": "Ayarları içe aktarma",
  "onboarding.finish.summary.settings.detail":
    "İçe aktarılan: {imported}, atlanan: {skipped}, başarısız: {failed}.",
  "onboarding.footer.helper":
    "İstediğiniz zaman bu adımı atlayabilir ve taşımaya daha sonra Ayarlar’dan devam edebilirsiniz.",
  "onboarding.footer.selection": "{count} öğe seçildi",
  "onboarding.footer.workspaceSelection": "{count} çalışma alanı seçildi",
  "onboarding.migration.confirmCloseConfirm": "Yine de kapat",
  "onboarding.migration.confirmCloseDescription":
    "Geçmiş hâlâ taşınıyor. Şimdi kapatırsanız devam eden içe aktarma işlemi kesilecek. Yine de kapatmak istiyor musunuz?",
  "onboarding.migration.confirmCloseTitle": "Taşıma hâlâ sürüyor",
  "onboarding.migration.progress": "Taşınıyor... %{progress}",
  "onboarding.migration.ready": "Taşıma planı hazırlanıyor...",
  "onboarding.sessions.chooseWorkspace": "Çalışma alanı seç",
  "onboarding.sessions.count": "{count} oturum",
  "onboarding.sessions.empty":
    "Henüz çalışma alanı yok. Yerel geçmişi tarayın, ardından taşımak istediğiniz çalışma alanlarını seçin.",
  "onboarding.sessions.unlimited": "Sınırsız",
  "onboarding.step.agentSettings": "Ajan ayarları",
  "onboarding.step.agentsFile": "AGENTS.md",
  "onboarding.step.commandsImport": "Komutlar",
  "onboarding.step.legacyImport": "Eski verileri içe aktar",
  "onboarding.step.mcpImport": "MCP sunucuları",
  "onboarding.step.migration": "Taşıma",
  "onboarding.step.pluginsImport": "Eklentiler",
  "onboarding.step.session": "Oturumlar",
  "onboarding.step.skillsImport": "Beceriler",
  "onboarding.stepDescription.agentSettings":
    "Hangi ajanların model sağlayıcılarını içe aktarmak istediğinizi seçin.",
  "onboarding.stepDescription.commandsImport":
    "Son taşıma adımından önce harici ajanlardan seçtiğiniz komutları içe aktarın.",
  "onboarding.stepDescription.legacyImport":
    "Son geçişten önce oturumları, görev dizinini, yetenekleri, iş akışlarını ve anıları eski veri dizininden tek seferde kopyalayın.",
  "onboarding.stepDescription.mcpImport":
    "Harici ajan yapılandırmalarından seçtiğiniz MCP sunucu tanımlarını içe aktarın.",
  "onboarding.stepDescription.migration":
    "Taşımayı başlatın ve Quin seçtiklerinizi içe aktarırken bekleyin.",
  "onboarding.stepDescription.pluginsImport":
    "Son taşıma adımından önce harici ajanlardan seçtiğiniz eklentileri içe aktarın.",
  "onboarding.stepDescription.session":
    "Tarama sonuçlarını inceleyip taşımak istediğiniz oturumları ve çalışma alanlarını seçin.",
  "onboarding.stepDescription.skillsImport":
    "Son taşıma adımından önce harici ajanlardan seçtiğiniz becerileri içe aktarın.",
  "onboarding.welcome.eyebrow": "İlk kurulum",
  "onboarding.welcome.helper":
    "Mevcut araç ayarlarını şimdi içe aktarın, ya da atlayıp sonra Ayarlar'dan yapın.",
  "onboarding.welcome.migrate": "Geçiş rehberi",
  "onboarding.welcome.start": "Quin Work'ü başlat",
  "onboarding.welcome.title": "Quin Work'e hoş geldiniz",
  "onboarding.wizard.label": "Taşıma kılavuzu",
  "personalization.customInstructions": "Özel talimatlar",
  "personalization.customInstructions.description":
    "Quin Work için birkaç kural belirleyin — her göreve uygulanır",
  "personalization.customInstructions.placeholder": "ör. önce sonucu söyle…",
  "personalization.customInstructions.placeholderLabel": "Özel talimatlar",
  "personalization.greeting": "Karşılama yükleniyor",
  "personalization.greeting.placeholder":
    "Konuşma yüklenirken gösterilecek sıcak bir cümle",
  "personalization.identity": "İsimlendirme ve kimlik",
  "personalization.identity.description":
    "Quin Work size nasıl hitap ediyor ve kendi adı",
  "personalization.longTermMemory": "Quin Work uzun süreli belleği",
  "personalization.longTermMemory.placeholder":
    "Boş — düzenlemek için tıklayın",
  "personalization.persona": "Quin Work personası",
  "personalization.persona.placeholder":
    "Quin Work'ün personasını ve karakterini tanımlayın…",
  "personalization.replyStyle": "Yanıt stili",
  "personalization.replyStyle.description":
    "Quin Work yanıtlarının varsayılan tonunu seçin",
  "personalization.style.blunt": "Dobra",
  "personalization.style.blunt.hint": "Kısa, süsten uzak, doğrudan konuya",
  "personalization.style.coaching": "Koç",
  "personalization.style.coaching.hint": "Sorularla düşünmeye yönlendirir",
  "personalization.style.default": "Varsayılan",
  "personalization.style.default.hint": "Belirli bir stil yok",
  "personalization.style.efficient": "Verimli",
  "personalization.style.efficient.hint": "En az kelime, en çok bilgi",
  "personalization.style.friendly": "Samimi",
  "personalization.style.friendly.hint":
    "Sıcak, yaklaşılabilir, cesaretlendirici",
  "personalization.style.imaginative": "Hayal gücü yüksek",
  "personalization.style.imaginative.hint": "Yaratıcı, benzetmeleri sever",
  "personalization.style.professional": "Profesyonel",
  "personalization.style.professional.hint": "Açık, doğru, güvenilir",
  "personalization.style.sarcastic": "İğneleyici",
  "personalization.style.sarcastic.hint": "Keskin zeka, asla incitici değil",
  "planTool.guidance.enterMode": "Plan moduna geçildi",
  "planTool.panel.badge": "Plan paneli",
  "planTool.panel.collapse": "Planı daralt",
  "planTool.panel.copied": "Plan kopyalandı",
  "planTool.panel.copy": "Planı kopyala",
  "planTool.panel.currentMode": "Mod: {mode}",
  "planTool.panel.empty": "Henüz yapılandırılmış adım yok.",
  "planTool.panel.expand": "Planı genişlet",
  "planTool.panel.modeActions": "Modu değiştir",
  "planTool.panel.modeSwitchFailed": "Mod değiştirilemedi: {message}",
  "planTool.panel.open": "Planı yan panelde aç",
  "planTool.panel.planTab": "Plan",
  "planTool.panel.rawTab": "Ham veri",
  "planTool.panel.syncing": "Plan eşitleniyor...",
  "planTool.panel.viewFull": "Planın tamamını görüntüle",
  "plugin.discovery.confirmTitle": "Resmî eklenti önerisi",
  "plugin.discovery.enable": "Etkinleştir",
  "plugin.discovery.enableInWorkspace": "Bu çalışma alanında etkinleştir",
  "plugin.discovery.install": "Kur",
  "plugin.discovery.installAndEnable":
    "Yükle ve bu çalışma alanında etkinleştir",
  "plugin.discovery.official": "Quin resmî eklenti mağazası",
  "plugin.discovery.responseFailed":
    "Seçiminiz gönderilemedi. Lütfen yeniden deneyin.",
  "plugin.discovery.skip": "Atla",
  "plugin.discovery.userInstall":
    "Kurulan eklentiler bu kullanıcı için kaydedilir. Yine de yapılandırma veya yetkilendirme gerekebilir.",
  "plugin.discovery.workspaceEnable":
    "Bu eklentiyi geçerli çalışma alanında etkinleştirin.",
  "plugin.discovery.workspaceInstall":
    "Eklentiyi yükleyip bu çalışma alanında etkinleştirin. Diğer çalışma alanlarının ayarları değişmez. Yapılandırma veya yetkilendirme gerekebilir.",
  "pluginCreator.add": "Ekle",
  "pluginCreator.addMarketplace": "Eklenti mağazası ekle",
  "pluginCreator.create": "Eklenti oluştur",
  "pluginCreator.unavailable":
    "Eklenti Oluşturucu kullanılamıyor. Bağlantıyı kontrol edin. Ardından mağazada Eklenti Oluşturucu'yu etkinleştirin veya geri yükleyin ve yeniden deneyin.",
  "pluginUi.followUp.cancel": "İptal",
  "pluginUi.followUp.description":
    "Bu mesaj {name} eklentisinden geldi. Göndermeden önce düzenleyebilirsiniz.",
  "pluginUi.followUp.send": "Gönder",
  "pluginUi.followUp.title":
    "Bir eklenti sizin adınıza mesaj göndermek istiyor",
  "pluginUi.fromPlugin": "{name} eklentisinden",
  "pluginUi.loadFailed": "Eklenti arayüzü yüklenemedi.",
  "pluginUi.loading": "Eklenti arayüzü yükleniyor...",
  "pluginUi.modelContext.label": "Eklenti bağlamı",
  "pluginUi.modelContext.remove": "Eklenti bağlamını kaldır",
  "pluginUi.openInSidePane": "Yan panelde aç",
  "pluginUi.openedInSidePane": "Yan panelde açıldı",
  "pluginUi.pin": "Genişletilmiş halde tut",
  "pluginUi.retry": "Yeniden yükle",
  "pluginUi.unpin": "Genişletilmiş halde tutmayı bırak",
  "plugins.startupTimeout.notice":
    "Eklenti yüklemesi zaman aşımına uğradı, bu yüzden eklentiler bu açılışta kapalı kalıyor. Tekrar denemek için Quin Work'ü yeniden başlatın.",
  "postUpdateReleaseNotes.acknowledge": "Anladım",
  "postUpdateReleaseNotes.title": "Sürüm notları",
  "preinstalledTools.agentEnabled": "Ajan önceden yüklenmiş sürümü kullanır",
  "preinstalledTools.agentEnabledDescription":
    "Ajanın {name} aracının bu bilgisayarda zaten yüklü olan sürümünü kullanması için bu ayarı kapatın.",
  "preinstalledTools.autoInstall": "Otomatik ön kurulum",
  "preinstalledTools.autoInstallDescription":
    "Quin başlatıldığında araçlar arka planda hazırlanır. Bu ayarı kapatırsanız bundan sonraki otomatik indirmeler durur. Yüklü araçları kullanmaya devam edebilirsiniz.",
  "preinstalledTools.cancel": "İndirmeyi iptal et",
  "preinstalledTools.commandFailed": "İşlem tamamlanamadı. Tekrar deneyin.",
  "preinstalledTools.currentInfo": "Şu anda kullanılan sürüm: {current}.",
  "preinstalledTools.delete": "Sil",
  "preinstalledTools.deleteAutoNotice":
    "Otomatik ön kurulum açıksa Quin bir sonraki başlatılışında bu aracı yeniden indirir.",
  "preinstalledTools.deleteCancel": "İptal",
  "preinstalledTools.deleteDescription":
    "Yaklaşık {size} GB disk alanı boşalacak.",
  "preinstalledTools.deleteNotice.python":
    "Ajanın eklediği Python paketleri de silinecek.",
  "preinstalledTools.deleteTitle": "{name} silinsin mi?",
  "preinstalledTools.deletionBlocked":
    "Ajan şu anda {name} aracını kullanıyor. Daha sonra tekrar deneyin.",
  "preinstalledTools.description":
    "Bu araçlar, belge işlemleri için bu bilgisayara yüklenir.",
  "preinstalledTools.download": "İndir",
  "preinstalledTools.downloadInfo": "İndiriliyor: {loaded} / {total} MB",
  "preinstalledTools.entryOutOfSync":
    "Ayarınız kaydedildi ancak henüz uygulanmadı. Tekrar deneyin.",
  "preinstalledTools.error.checksum": "İndirilen dosya bozuk. Tekrar deneyin.",
  "preinstalledTools.error.disk-space":
    "Yeterli disk alanı yok. Yaklaşık {size} GB boş alan gerekiyor.",
  "preinstalledTools.error.extract": "Dosyalar çıkarılamadı. Tekrar deneyin.",
  "preinstalledTools.error.interrupted":
    "İndirme kesintiye uğradı. Tekrar deneyin.",
  "preinstalledTools.error.network":
    "İndirme sunucusuna bağlanılamıyor. Ağ veya proxy ayarlarınızı kontrol edin.",
  "preinstalledTools.error.runtime":
    "Bu araç bu bilgisayarda çalıştırılamıyor. Yardım → Günlükleri dışa aktar seçeneğini kullanarak sorunu bildirin.",
  "preinstalledTools.error.unsupported": "Bu sistem henüz desteklenmiyor.",
  "preinstalledTools.loadFailed":
    "Önceden yüklenmiş araçlar başlatılamadı. Quin’u yeniden başlatıp tekrar deneyin. Sorun sürerse Yardım → Günlükleri dışa aktar seçeneğini kullanarak sorunu bildirin.",
  "preinstalledTools.loading": "Yükleniyor...",
  "preinstalledTools.phase.checking":
    "Aracın çalışıp çalışmadığı kontrol ediliyor...",
  "preinstalledTools.phase.extracting": "Dosyalar çıkarılıyor...",
  "preinstalledTools.phase.queued":
    "Diğer araçların hazır olması bekleniyor...",
  "preinstalledTools.phase.verifying": "Dosyalar doğrulanıyor...",
  "preinstalledTools.purpose.libreoffice":
    "Belgeleri PDF biçimine dönüştürür, sunumları dönüştürür ve elektronik tablo formüllerini yeniden hesaplar",
  "preinstalledTools.purpose.pandoc": "Word belgelerinin içeriğini okur",
  "preinstalledTools.purpose.poppler":
    "PDF sayfalarını görüntüye dönüştürür ve metinleri çıkarır",
  "preinstalledTools.purpose.python":
    "Belge eklentilerinin betiklerini çalıştırır ve elektronik tablo, Word ve PDF işlemleri için kitaplıklar sağlar",
  "preinstalledTools.purpose.qpdf":
    "PDF dosyalarını böler, birleştirir, şifreler ve onarır",
  "preinstalledTools.readyInfo": "Sürüm {version} · Kullanılan alan: {size} GB",
  "preinstalledTools.remoteNotice":
    "Uzak bir çalışma alanı açık. Bu pencere bu bilgisayardaki araçları yönetir. Uzak cihaza araç yüklemez.",
  "preinstalledTools.retry": "Tekrar dene",
  "preinstalledTools.sizeInfo":
    "İndirme yaklaşık {download} MB, kurulum sonrası kullanılan alan {installed} GB",
  "preinstalledTools.status.failed": "Hazırlama başarısız",
  "preinstalledTools.status.not-installed": "Yüklü değil",
  "preinstalledTools.status.preparing": "Hazırlanıyor",
  "preinstalledTools.status.ready": "Hazır",
  "preinstalledTools.status.update-available": "Güncelleme var",
  "preinstalledTools.title": "Önceden yüklenmiş araçlar",
  "preinstalledTools.unavailable": "Bu araç henüz bu sürümde sunulmuyor.",
  "preinstalledTools.update": "Güncelle",
  "preinstalledTools.updateInfo":
    "Şu anda kullanılan sürüm: {current}. {version} sürümü için yaklaşık {download} MB indirme ve kurulum için {installed} GB disk alanı gerekir.",
  "preview.image.actions": "Görüntü işlemleri",
  "preview.image.addFailed":
    "Görüntü eklenemedi. Önce bu çalışma alanında düzenlenebilir bir sohbet açın.",
  "preview.image.added": "Sohbete eklendi",
  "preview.image.annotate": "Çiz",
  "preview.image.copied": "Görüntü kopyalandı",
  "preview.image.copy": "Görüntüyü kopyala",
  "preview.image.copyFailed":
    "Görüntü kopyalanamadı. Pano erişim iznini kontrol edip tekrar deneyin.",
  "preview.image.resetZoom": "Yakınlaştırmayı sıfırla",
  "project.actions": "Proje işlemleri",
  "project.add": "Ekle",
  "project.addFolder": "Projeye klasör ekle",
  "project.addHost": "Bağlantı ekle",
  "project.addRemoteDevice": "Uzak cihaz ekle…",
  "project.addRemoteProject": "Uzak proje ekle",
  "project.addSourceFolder": "Klasör ekle",
  "project.archived": "Arşivlenmiş",
  "project.back": "Geri",
  "project.backToCreate": "Yeni proje oluşturmaya dön",
  "project.browse": "Klasör seç",
  "project.browseHint": "Quin bu klasörleri okuyabilir ve düzenleyebilir",
  "project.cancel": "İptal",
  "project.collapseAll": "Tüm projeleri daralt",
  "project.connect": "Bağlan",
  "project.connectAndBrowse": "Bağlan ve klasör seç",
  "project.connectAndBrowseHint":
    "Cihaz durumu: {status}. Quin önce cihaza bağlanır.",
  "project.connectionUnavailable":
    "Bu cihaza erişilemiyor. Ayarlardan cihaza yeniden bağlanın.",
  "project.create": "Proje oluştur",
  "project.createTask": "Yeni görev",
  "project.delete": "Projeyi sil",
  "project.description":
    "Aynı makinedeki klasörleri gruplandırın. Mevcut görevlerin çalışma dizinleri korunur.",
  "project.device": "Cihaz",
  "project.deviceSettings": "Uzak cihaz ayarları",
  "project.deviceStatus.connecting": "Bağlanıyor",
  "project.deviceStatus.failed": "Bağlantı başarısız",
  "project.deviceStatus.offline": "Çevrimdışı",
  "project.deviceStatus.online": "Çevrimiçi",
  "project.deviceStatus.pending": "İşlem gerekiyor",
  "project.edit": "Projeyi düzenle",
  "project.gitChanges": "Değişiklikler",
  "project.existingOnDeviceAction": "Kenar çubuğuna ekle",
  "project.existingOnDeviceHint": "Bu cihazda zaten projeleriniz var mı?",
  "project.expandAll": "Tüm projeleri genişlet",
  "project.folderPath": "Klasör yolu",
  "project.folders": "Kaynak klasörler",
  "project.hasUnread": "Projede okunmamış görevler var",
  "project.hostRemoved":
    "Bu cihaz proje listesinden kaldırıldı. Yeniden bir cihaz seçin.",
  "project.legacySingleRoot": "Tek klasör",
  "project.legacyUpgradeRequired":
    "Proje oluşturmak ve düzenlemek için sunucuyu yükseltin",
  "project.local": "Yerel",
  "project.localDescription":
    "Bilgisayarınızdaki dosyaları düzenleyin, çalıştırın ve test edin",
  "project.manual": "Proje sırası",
  "project.name": "Proje adı",
  "project.new": "Yeni proje",
  "project.next": "İleri",
  "project.noExistingProjects": "Bu cihazda mevcut proje yok",
  "project.noFolders": "Bu projede kaynak klasör yok",
  "project.offline": "Çevrimdışı",
  "project.pin": "Sabitle",
  "project.primary": "Ana klasör",
  "project.primaryBadge": "Ana",
  "project.primaryRootMissing":
    "Bu projenin ana klasörü silinmiş veya taşınmış",
  "project.primaryRootUnavailable": "Bu projenin ana klasörüne erişilemiyor",
  "project.projectOrder": "Proje sırası",
  "project.projects": "Projeler",
  "project.recent": "Son etkinlik",
  "project.remote": "Uzak",
  "project.remoteDescription": "Bağlı bir bilgisayardaki klasörleri seçin",
  "project.removeEntry": "Bu cihazdan kaldır",
  "project.removeFolder": "Klasörü kaldır",
  "project.removeHost": "Bağlantıyı kaldır",
  "project.restore": "Projeyi geri yükle",
  "project.restoreDescription":
    "Silinmiş {name} projesi aynı klasörleri kullanıyor. Geri yüklensin mi?",
  "project.save": "Kaydet",
  "project.selectHost": "Uzak bağlantı seç",
  "project.setPrimary": "Ana klasör olarak ayarla",
  "project.showMore": "Daha fazla göster",
  "project.sidebarDataSourceMissing": "Proje veri düzlemi henüz bağlı değil",
  "project.sort": "Projeleri sırala",
  "project.switchDevice": "Cihaz değiştirilsin mi?",
  "project.switchDeviceDescription":
    "Klasör seçimi temizlenecek. Proje adı korunacak.",
  "project.taskOrder": "Görev sırası",
  "project.tasks": "Görevler",
  "project.thisComputer": "Bu bilgisayar",
  "project.timeline": "Zaman çizelgesi",
  "project.trustFolderTitle": "Bu klasöre güveniyor musunuz?",
  "project.trustFoldersAndCreate": "Klasörlere güven ve projeyi oluştur",
  "project.trustFoldersAndRestore": "Klasörlere güven ve projeyi geri yükle",
  "project.trustFoldersDescription":
    "Quin, geçerli izin ayarlarınız kapsamında bu klasörlerdeki dosyaları okuyabilir, düzenleyebilir ve komut çalıştırabilir. Yalnızca listedeki tüm klasörlere güveniyorsanız devam edin.",
  "project.trustFoldersTitle": "Bu klasörlere güveniyor musunuz?",
  "project.type": "Proje türü",
  "project.unpin": "Sabitlemeyi kaldır",
  "project.unresolved": "Proje seç",
  "project.view": "Görünümü filtrele",
  "project.viewByProject": "Projeye göre",
  "project.viewRecentlyUpdated": "Son güncellenenler",
  "project.viewUnread": "Okunmamış",
  "project.worktrees": "Çalışma ağaçları",
  "projectManagement.clearSearch": "Aramayı temizle",
  "projectManagement.clearSelection": "Temizle",
  "projectManagement.column.device": "Cihaz",
  "projectManagement.column.lastActive": "Son etkinlik",
  "projectManagement.column.project": "Proje",
  "projectManagement.column.sessions": "Oturumlar",
  "projectManagement.confirm.cancel": "İptal",
  "projectManagement.confirm.data.calculating": "Hesaplanıyor...",
  "projectManagement.confirm.data.checkpoints": "Dosya denetim noktaları",
  "projectManagement.confirm.data.confirm": "Kaldır ve {size} veri sil",
  "projectManagement.confirm.data.description":
    "Projeler kenar çubuğundan ve proje seçiciden kaldırılacak. Bu bilgisayardaki {count} projeye ait {sessions} ve bunlara ait dosyalar silinecek. Diskteki klasörler değişmeyecek.",
  "projectManagement.confirm.data.descriptionOne":
    "Proje kenar çubuğundan ve proje seçiciden kaldırılacak. Bu bilgisayardaki projeye ait {sessions} ve bunlara ait dosyalar silinecek. Diskteki klasörler değişmeyecek.",
  "projectManagement.confirm.data.memory": "Bellek",
  "projectManagement.confirm.data.noRestore":
    "Bu bilgisayardaki {count} proje daha sonra geri yüklenemez.",
  "projectManagement.confirm.data.noRestoreOne":
    "Bu bilgisayardaki proje daha sonra geri yüklenemez.",
  "projectManagement.confirm.data.notDeleted":
    "Klasörleriniz ve uygulama günlükleri silinmeyecek.",
  "projectManagement.confirm.data.notDeletedRemote":
    "Klasörleriniz, uygulama günlükleri ve şu cihazlardaki veriler silinmeyecek: {devices}.",
  "projectManagement.confirm.data.note":
    "Bu bilgisayardaki {count} projeye ait oturumlar, oturum dosyaları, denetim noktaları ve bellek.",
  "projectManagement.confirm.data.noteOne":
    "Bu bilgisayardaki projeye ait oturumlar, oturum dosyaları, denetim noktaları ve bellek.",
  "projectManagement.confirm.data.option": "Projelerin Quin verilerini de sil",
  "projectManagement.confirm.data.optionOne": "Projenin Quin verilerini de sil",
  "projectManagement.confirm.data.sessions":
    "{count} oturum ve bunlara ait dosyalar",
  "projectManagement.confirm.data.sessionsOne": "1 oturum ve ona ait dosyalar",
  "projectManagement.confirm.data.title":
    "{count} proje kaldırılsın ve verileri silinsin mi?",
  "projectManagement.confirm.data.titleOne":
    "1 proje kaldırılsın ve verileri silinsin mi?",
  "projectManagement.confirm.data.type": "Onaylamak için {word} yazın",
  "projectManagement.confirm.data.word": "sil",
  "projectManagement.confirm.description":
    "Projeler kenar çubuğundan ve proje seçiciden kaldırılacak. Oturumları ({sessions}) Son Kullanılanlar bölümünde ve arama sonuçlarında görünmeye devam edecek. Diskteki klasörler değişmeyecek.",
  "projectManagement.confirm.descriptionOne":
    "Proje kenar çubuğundan ve proje seçiciden kaldırılacak. Oturumları ({sessions}) Son Kullanılanlar bölümünde ve arama sonuçlarında görünmeye devam edecek. Diskteki klasör değişmeyecek.",
  "projectManagement.confirm.remoteNote":
    "Projeler yalnızca bu bilgisayardan kaldırılacak. Diğer istemciler bu projelere {device} üzerinden erişmeye devam edebilecek.",
  "projectManagement.confirm.remoteNoteOne":
    "Proje yalnızca bu bilgisayardan kaldırılacak. Diğer istemciler bu projeye {device} üzerinden erişmeye devam edebilecek.",
  "projectManagement.confirm.restoreLocal":
    "Bu bilgisayardaki projeleri daha sonra bu sayfadaki Kaldırılmış projeler bölümünden geri yükleyebilirsiniz.",
  "projectManagement.confirm.restoreRemote":
    "Uzak bir projeyi geri getirmek için daha sonra bulunduğu cihazdan yeniden ekleyin.",
  "projectManagement.confirm.title": "{count} proje kaldırılsın mı?",
  "projectManagement.confirm.titleOne": "1 proje kaldırılsın mı?",
  "projectManagement.data.deletedToast":
    "{count} projenin verileri silindi · {size} alan boşaltıldı",
  "projectManagement.data.deletedToastOne":
    "1 projenin verileri silindi · {size} alan boşaltıldı",
  "projectManagement.data.progress": "{count} projenin verileri siliniyor...",
  "projectManagement.data.progressAmount": "{done} / {total}",
  "projectManagement.data.progressOne": "1 projenin verileri siliniyor...",
  "projectManagement.data.removedToast":
    "{count} proje kaldırıldı · {size} alan boşaltıldı",
  "projectManagement.data.removedToastOne":
    "1 proje kaldırıldı · {size} alan boşaltıldı",
  "projectManagement.dismiss": "Kapat",
  "projectManagement.empty": "Henüz proje yok",
  "projectManagement.failure.purge":
    "{count} projenin verileri silinemedi: {name} — {reason}",
  "projectManagement.failure.purgeOne":
    "1 projenin verileri silinemedi: {name} — {reason}",
  "projectManagement.failure.remove":
    "{count} proje kaldırılamadı: {name} — {reason}",
  "projectManagement.failure.removeOne":
    "1 proje kaldırılamadı: {name} — {reason}",
  "projectManagement.failure.restore": "{name} geri yüklenemedi — {reason}",
  "projectManagement.failure.restoreOne": "{name} geri yüklenemedi — {reason}",
  "projectManagement.failure.undo":
    "{count} proje geri yüklenemedi: {name} — {reason}",
  "projectManagement.failure.undoOne":
    "1 proje geri yüklenemedi: {name} — {reason}",
  "projectManagement.filter.all": "Tüm projeler",
  "projectManagement.filter.unused": "Kullanılmıyor gibi görünenler · {count}",
  "projectManagement.filterLabel": "Göster",
  "projectManagement.intro":
    "Bir projeyi kaldırdığınızda proje kenar çubuğundan ve proje seçiciden kaldırılır. Oturumları Son Kullanılanlar bölümünde ve arama sonuçlarında görünmeye devam eder. Diskte hiçbir şey değişmez.",
  "projectManagement.loadFailed": "Projeler yüklenemedi",
  "projectManagement.loading": "Projeler yükleniyor...",
  "projectManagement.manage": "Projeleri yönet…",
  "projectManagement.moreRoots": "{count} klasör daha",
  "projectManagement.moreRootsOne": "1 klasör daha",
  "projectManagement.nav": "Proje yönetimi",
  "projectManagement.never": "Hiç kullanılmadı",
  "projectManagement.noResults": "Eşleşen proje yok",
  "projectManagement.noUnused": "Şu anda kullanılmıyor gibi görünen proje yok",
  "projectManagement.ofShown": "/ {count} gösterilen",
  "projectManagement.offline": "Cihaz çevrimdışı",
  "projectManagement.pinned": "Sabitlendi",
  "projectManagement.projectsCount": "{count} proje",
  "projectManagement.projectsCountOne": "1 proje",
  "projectManagement.reason.empty": "Oturum yok",
  "projectManagement.reason.idle": "{months} aydır kullanılmıyor",
  "projectManagement.reason.missing": "Klasör eksik",
  "projectManagement.removeOne": "Kaldır…",
  "projectManagement.removeSelected": "{count} projeyi kaldır",
  "projectManagement.removeSelectedOne": "1 projeyi kaldır",
  "projectManagement.removed.title": "Kaldırılmış projeler",
  "projectManagement.removed.when": "Kaldırılma zamanı: {time}",
  "projectManagement.removedToast": "{count} proje kaldırıldı",
  "projectManagement.removedToastOne": "1 proje kaldırıldı",
  "projectManagement.restore": "Geri yükle",
  "projectManagement.restoredToast": "{count} proje geri yüklendi",
  "projectManagement.restoredToastOne": "1 proje geri yüklendi",
  "projectManagement.retry": "Yeniden dene",
  "projectManagement.review": "{count} projeyi gözden geçir",
  "projectManagement.rowActions": "{name} için işlemler",
  "projectManagement.search": "Projelerde, klasörlerde veya cihazlarda ara",
  "projectManagement.selectAll": "Tümünü seç",
  "projectManagement.selectProject": "{name} projesini seç",
  "projectManagement.selected": "{count} seçili",
  "projectManagement.sessionsCount": "{count} oturum",
  "projectManagement.sessionsCountOne": "1 oturum",
  "projectManagement.showMore": "{count} proje daha göster",
  "projectManagement.sort.lastActive": "Son etkinlik",
  "projectManagement.sort.name": "Ad",
  "projectManagement.sort.sessions": "Oturum sayısı",
  "projectManagement.sortLabel": "Sıralama ölçütü",
  "projectManagement.suggestion.empty": "{count} projede oturum yok",
  "projectManagement.suggestion.emptyOne": "1 projede oturum yok",
  "projectManagement.suggestion.idle":
    "{count} proje en az 90 gündür kullanılmıyor",
  "projectManagement.suggestion.idleOne":
    "1 proje en az 90 gündür kullanılmıyor",
  "projectManagement.suggestion.missing": "{count} projede eksik klasör var",
  "projectManagement.suggestion.missingOne": "1 projede eksik klasör var",
  "projectManagement.suggestion.title":
    "{count} proje kullanılmıyor gibi görünüyor",
  "projectManagement.suggestion.titleOne":
    "1 proje kullanılmıyor gibi görünüyor",
  "projectManagement.undo": "Geri al",
  "projectManagement.unremovable": "Bu proje buradan kaldırılamaz",
  "projectSelector.heroDescription":
    "Bir çalışma alanı seçin, kaldığınız yerden devam edin ve arayüzü sade tutun.",
  "projectSelector.heroTitle": "Hızlıca açın. İşinize odaklanın.",
  "purchase.entry.loading": "Planlar yükleniyor...",
  "purchase.entry.retry": "Planlar yüklenemedi. Yeniden dene",
  "pwa.install.action": "Yükle",
  "pwa.install.description":
    "Masaüstünüzden açmak ve çevrimdışıyken önceden yüklenenleri okumak için uygulama olarak yükleyin.",
  "pwa.install.dismiss": "Şimdi değil",
  "pwa.install.iosHint":
    "Safari'de Paylaş → Ana Ekrana Ekle'ye dokunarak yükleyin.",
  "pwa.install.title": "Quin Work'ü yükle",
  "pwa.update.action": "Yenile",
  "pwa.update.description":
    "Uygulamak için yenileyin. Geçerli oturumunuz kaybolmaz.",
  "pwa.update.dismiss": "Daha sonra",
  "pwa.update.title": "Yeni bir sürüm mevcut",
  "quickPick.command.addBrowserTab": "Tarayıcı sekmesi ekle",
  "quickPick.command.addReviewTab": "İnceleme sekmesi ekle",
  "quickPick.command.addTerminalTab": "Terminal sekmesi ekle",
  "quickPick.command.community": "Topluluk",
  "quickPick.command.feedback": "Geri bildirim",
  "quickPick.command.find": "Görevleri bul",
  "quickPick.command.goBack": "Geri",
  "quickPick.command.goForward": "İleri",
  "quickPick.command.login": "Bağlan",
  "quickPick.command.logout": "Bağlantıyı kes",
  "quickPick.command.mcpServers": "MCP sunucuları",
  "quickPick.command.myTickets": "Geri bildirimlerim",
  "quickPick.command.newTask": "Yeni görev",
  "quickPick.command.nextConversation": "Sonraki görev",
  "quickPick.command.openFile": "Dosyaları ara",
  "quickPick.command.openWorkspace": "Çalışma alanı aç",
  "quickPick.command.personalization": "Kişiselleştirme",
  "quickPick.command.previousConversation": "Önceki görev",
  "quickPick.command.productDocs": "Ürün belgeleri",
  "quickPick.command.settings": "Ayarlar",
  "quickPick.command.skills": "Beceriler",
  "quickPick.command.switchThemeToDark": "Koyu temaya geç",
  "quickPick.command.switchThemeToLight": "Açık temaya geç",
  "quickPick.command.toggleBrowserPanel": "Tarayıcı panelini göster/gizle",
  "quickPick.command.toggleDiffPanel": "Fark paneline geç",
  "quickPick.command.togglePreview": "Önizlemeyi göster/gizle",
  "quickPick.command.toggleSidePane": "Paneli göster/gizle",
  "quickPick.command.toggleSidebar": "Kenar çubuğunu göster/gizle",
  "quickPick.command.toggleTerminal": "Terminali göster/gizle",
  "quickPick.commandFailed": "Komut başarısız oldu: {error}",
  "quickPick.description":
    "Bu çalışma alanında kullanılabilen komutları arayıp çalıştırın.",
  "quickPick.empty": "Eşleşen komut yok.",
  "quickPick.find.description":
    "Geçerli görevdeki mesajlarda ve dosya değişikliklerinde arama yapın.",
  "quickPick.find.empty.changes": "Değiştirilen dosyaları aramak için yazın",
  "quickPick.find.empty.conversation": "Mesajlarda aramak için yazın",
  "quickPick.find.next": "Sonraki sonuç",
  "quickPick.find.noResults.changes": "Dosya değişikliği bulunamadı",
  "quickPick.find.noResults.conversation": "Mesaj bulunamadı",
  "quickPick.find.placeholder.changes": "Dosya değişikliklerinde ara...",
  "quickPick.find.placeholder.conversation": "Mesajlarda ara...",
  "quickPick.find.previous": "Önceki sonuç",
  "quickPick.find.results": "{current} / {total} sonuç",
  "quickPick.find.scope.changes": "Dosya değişikliklerinde ara",
  "quickPick.find.scope.conversation": "Mesajlarda ara",
  "quickPick.find.scope.tooltip":
    "Arama kapsamını mesajlar ve dosyalar arasında değiştir",
  "quickPick.find.title": "Görevde bul",
  "quickPick.placeholder": "Bir komut yazın",
  "quickPick.section.app": "Uygulama",
  "quickPick.section.chat": "Sohbet",
  "quickPick.section.config": "Yapılandırma",
  "quickPick.section.configure": "Yapılandır",
  "quickPick.section.navigation": "Gezinme",
  "quickPick.section.panel": "Paneller",
  "quickPick.section.panels": "Paneller",
  "quickPick.section.recommended": "Tavsiye edilenler",
  "quickPick.section.suggested": "Öneriler",
  "quickPick.title": "Komut paleti",
  "quin.error.CLAUDE_UNKNOWN_COMMAND":
    "Claude Code {command} komutunu tanımıyor. Komut adını kontrol edin veya bunu destekleyen bir Ajan/beceriye geçip tekrar deneyin.",
  "quin.error.CLAUDE_UNKNOWN_COMMAND_WITH_ARGS":
    "Claude Code {command} (args: {args}) komutunu tanımıyor. Komut adını kontrol edin veya bunu destekleyen bir Ajan/beceriye geçip tekrar deneyin.",
  "quin.error.MEDIA_BUDGET_CURRENT_ATTACHMENT_TOO_LARGE":
    "Geçerli ekler tek bir istek için çok büyük. Ekleri kaldırın veya sıkıştırın ve tekrar deneyin.",
  "quin.error.MEDIA_BUDGET_CURRENT_IMAGE_TOO_LARGE":
    "Geçerli görsel ekleri çok büyük. Görselleri kaldırın veya sıkıştırın ve tekrar deneyin.",
  "quin.error.MEDIA_BUDGET_CURRENT_VIDEO_TOO_LARGE":
    "Geçerli video ekleri çok büyük. Videoları kaldırın veya sıkıştırın ve tekrar deneyin.",
  "quin.error.NO_ACTIVE_TASK_OWNER":
    "Bu eylem için etkin bir görev sahibi yok.",
  "quin.error.OWNER_COMMAND_FAILED": "Görev sahibi bu eylemi tamamlayamadı.",
  "quin.error.QUIN_BIGMODEL_TEAM_PLAN_MEMBER_REQUIRED":
    "Geçerli model kullanılamıyor. Geçerli hesabın proje üye listesine eklenip eklenmediğini kontrol edin.",
  "quin.error.QUIN_RUNTIME_MODEL_UNAVAILABLE":
    "Geçerli model artık kullanılamıyor. Devam etmek için geçerli model listesinden kullanılabilir bir model seçin.",
  "quin.error.STALE_TASK_OWNER_COMMAND":
    "Bu eylem daha eski bir çalıştırmaya ait ve yok sayıldı.",
  "quin.error.TASK_OWNED_BY_OTHER_HOST":
    "Bu görev zaten başka bir bağlı görünümde çalışıyor.",
  "quin.error.modelSuspiciousEmpty":
    "Model içerik döndürmedi (genellikle süresi dolmuş token veya plan sorunlarından kaynaklanır). Lütfen tekrar gönderin.",
  "quin.error.providerBusiness.1005":
    "Bugünkü ücretsiz plan kotası doldu. Şimdi devam etmek için yükseltin ya da kotanın sıfırlanmasını bekleyin.",
  "quin.error.providerBusiness.1006":
    "Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın.",
  "quin.error.providerBusiness.2007":
    "Üst akış hizmeti geçici olarak kullanılamıyor. Lütfen daha sonra tekrar deneyin.",
  "quin.error.providerBusiness.3001":
    "İstek parametreleri geçersiz. Girdiyi kontrol edip tekrar deneyin.",
  "quin.error.providerBusiness.3002":
    "İstekleri çok hızlı gönderiyorsunuz. Lütfen daha sonra tekrar deneyin.",
  "quin.error.providerBusiness.3006":
    "Geçerli model bu planda yer almıyor. İzin verilen bir modele geçip tekrar deneyin.",
  "quin.error.providerBusiness.3007":
    "İstek, ağ geçidi güvenlik denetiminde reddedildi. Daha sonra tekrar deneyin veya destek ekibiyle iletişime geçin.",
  "quin.error.providerBusiness.3008":
    "Sistem yoğun. Model değiştirin, hesabınızı yükseltin ya da daha sonra tekrar deneyin.",
  "quin.error.providerBusiness.3009":
    "Sistem yoğun. Model değiştirin, hesabınızı yükseltin ya da daha sonra tekrar deneyin.",
  "quin.error.providerBusiness.3010":
    "Sistem yoğun. Model değiştirin, hesabınızı yükseltin ya da daha sonra tekrar deneyin.",
  "quin.error.providerBusiness.3102":
    "Bu çalıştırma tek çalıştırma için azami süreyi aştı. Devam etmek için yoğun olmayan saatlerde yeni bir görev oluşturun.",
  "quin.error.providerBusiness.429":
    "İstekleri çok hızlı gönderiyorsunuz. Lütfen daha sonra tekrar deneyin.",
  "quin.initFailed": "AI ajanı başlatılamadı",
  "quin.unavailable": "AI ajanı kullanılamıyor",
  "remote.action.cancel": "Bağlantıyı iptal et",
  "remote.action.confirm-identity": "Yeni cihaz olarak kullan",
  "remote.action.connect": "Bağlan",
  "remote.action.credentials": "Parola gir",
  "remote.action.details": "Ayrıntıları görüntüle",
  "remote.action.disconnect": "Bağlantıyı kes",
  "remote.action.downgrade-server": "Uzak cihazı {version} sürümüne geçir",
  "remote.action.edit-auth": "Parolayı veya özel anahtarı düzenle",
  "remote.action.edit-host": "Ana makineyi düzenle",
  "remote.action.install": "Kur ve bağlan",
  "remote.action.none": "",
  "remote.action.retry": "Yeniden dene",
  "remote.action.security": "Güvenlik bilgilerini görüntüle",
  "remote.action.update-desktop": "Masaüstü uygulamasını güncelle",
  "remote.action.update-server": "Uzak cihazı güncelle",
  "remote.addAndConnect": "Ekle ve bağlan",
  "remote.backToConnection": "Yapılandırmaya dön",
  "remote.background.cancel": "Bağlantıyı iptal et",
  "remote.background.continue": "Devam et",
  "remote.background.ready": "Bağlantı kuruldu",
  "remote.background.review": "Görüntüle veya çöz",
  "remote.boundaryHint":
    "Bu bilgisayar çevrimdışıyken uzak görevler çalışmaya devam eder.",
  "remote.cancelConnection": "Bağlantıyı iptal et",
  "remote.chooseLater": "Daha sonra seç",
  "remote.collapseContinues":
    "Sihirbaz daraltıldığında bağlantı arka planda devam eder",
  "remote.connect": "Bağlan",
  "remote.connectedBanner": "Bağlandı: {device} · {profile} · {version}",
  "remote.connectedConfirmDescription":
    "Uzak bağlantı hazır ancak henüz bir dizin açılmadı. Şimdi geri dönerseniz veya bu pencereyi kapatırsanız mevcut uzak oturum sonlandırılacak.",
  "remote.connectedConfirmTitle":
    "Bağlantısı kurulmuş bu oturumdan çıkılsın mı?",
  "remote.connectedSummary": "Bağlantı hazır: {device}",
  "remote.connecting": "Bağlanılıyor...",
  "remote.connectingConfirmDescription":
    "Uzak bağlantı hâlâ kuruluyor. Şimdi geri dönerseniz veya bu pencereyi kapatırsanız mevcut bağlantı girişimi iptal edilecek.",
  "remote.connectingConfirmTitle": "Geçerli bağlantı durdurulsun mu?",
  "remote.connectingHint": "{method} ile bağlantı kuruluyor.",
  "remote.connectingStepDescription": "{method} üzerinden bağlanılıyor...",
  "remote.connectingStepTitle": "Bağlantı kur",
  "remote.connectingSubtitleConnected":
    "{device} cihazına bağlanıldı · bir dizin seçebilirsiniz",
  "remote.connectingSubtitleFailed":
    "Bağlantı kurulamadı · yeniden deneyin veya yapılandırmayı değiştirip tekrar deneyin",
  "remote.connectingSubtitleUpdating": "Uzak sunucu güncelleniyor",
  "remote.connectionCancelled": "İptal edildi",
  "remote.connectionLog": "Bağlantı günlüğü",
  "remote.connectionLogEmpty": "Bağlantı çıktısı bekleniyor...",
  "remote.connectionLogLines": "{count} satır",
  "remote.connectionType": "Bağlantı türü",
  "remote.continueInBackground": "Arka planda devam et",
  "remote.conversation.draft": "Gönderilmemiş taslak",
  "remote.conversation.placeholder":
    "Cihazın bağlantısı kesildi. Bu sohbete devam etmek için yeniden bağlanın.",
  "remote.conversation.reconnect": "Yeniden bağlan",
  "remote.conversation.sendUnavailable":
    "Cihazın bağlantısı kesildi. Mesaj gönderilemiyor.",
  "remote.conversation.tasksContinue":
    "Cihazda zaten çalışan görevler çalışmaya devam edecek.",
  "remote.conversation.unavailable":
    "Çalışmaya devam etmek için yeniden bağlanın.",
  "remote.copyLog": "Günlükleri kopyala",
  "remote.description":
    "SSH, Server, WSL veya Docker üzerinden uzak bir çalışma alanına bağlanın, sonra geçerli pencerede bir dizin seçin.",
  "remote.deviceChat": "Bu cihazda sohbet et",
  "remote.deviceConnectChat": "Bağlan ve sohbet et",
  "remote.deviceIdentify": "Bağlan",
  "remote.deviceReconnect": "Bağlan",
  "remote.deviceReinstall": "Yeniden kur ve bağlan",
  "remote.deviceStepDescription":
    "Kayıtlı bir bağlantı seçin veya yeni bir bağlantı ekleyin.",
  "remote.deviceStepTitle": "Uzaktan bağlan",
  "remote.directServer": "Sunucuya doğrudan bağlantı",
  "remote.directory.willOpen": "{path} açılacak",
  "remote.dismissBoundaryHint": "İpucunu kapat",
  "remote.downgradeConfirm": "Sürümü değiştir",
  "remote.downgradeConfirmDescription":
    "Uzak cihazdaki Quin hizmeti, {current} sürümünden bu masaüstü uygulamasıyla aynı sürüme ({version}) geçecek. Masaüstü uygulamasının daha yeni sürümünü kullanmaya devam eden cihazların, bağlandıklarında uzak cihazı yeniden güncellemesi gerekecek. Eski sürüm, yeni sürümün yazdığı içeriği eksiksiz gösteremeyebilir.",
  "remote.downgradeConfirmTitle":
    "Uzak cihaz {version} sürümüne geçirilsin mi?",
  "remote.downgradedHint":
    "Daha eski bir masaüstü uygulaması bu uzak cihazı {from} sürümünden geçerli sürüme geçirdi. Uzak cihaz ancak onayınızdan sonra güncellenir.",
  "remote.error.authentication": "SSH kimlik doğrulaması başarısız oldu",
  "remote.error.authentication.reason":
    "SSH kullanıcı adınızı, parolanızı veya özel anahtarınızı kontrol edip yeniden deneyin.",
  "remote.error.authenticationUnsupported": "Sunucu ek doğrulama gerektiriyor",
  "remote.error.authenticationUnsupported.reason":
    "Bu sunucu paroladan sonra ek doğrulama (örneğin tek kullanımlık kod) istiyor. Oturum açmak için yalnızca parola, özel anahtar ve SSH aracısı desteklenir. Bunun yerine özel anahtarla oturum açın.",
  "remote.error.bindCanceled":
    "Uzak çalışma alanını bağlama işlemi iptal edildi.",
  "remote.error.bindCanceled.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.bindSessionMissing":
    "Uzak çalışma alanı oturumu artık kullanılamıyor. Yeniden bağlanıp tekrar deneyin.",
  "remote.error.bindSessionMissing.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.connectionCanceled": "Bağlantı iptal edildi",
  "remote.error.connectionCanceled.reason":
    "Bağlantı iptal edildi. İstediğiniz zaman yeniden bağlanabilirsiniz.",
  "remote.error.connectionClosed": "Uzak bağlantı kapatıldı",
  "remote.error.connectionClosed.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.connectionTimeout": "Bağlantı zaman aşımına uğradı",
  "remote.error.connectionTimeout.docker":
    "Konteyner bağlantısı zaman aşımına uğradı",
  "remote.error.connectionTimeout.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.connectionTimeout.reason":
    "Cihaz zamanında yanıt vermedi. Bağlantınızı kontrol edip yeniden deneyin.",
  "remote.error.connectionTimeout.wsl": "WSL bağlantısı zaman aşımına uğradı",
  "remote.error.connectionTimeout.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.credentialsRequired":
    "Kullanılabilir bir SSH parolası veya özel anahtar yok. Bunlardan birini eklemek için ayarlara dönün.",
  "remote.error.credentialsRequired.reason":
    "Bu bağlantı için parolayı veya anahtar parolasını girin.",
  "remote.error.details": "Ayrıntılar",
  "remote.error.downloadFailed": "İndirme başarısız oldu",
  "remote.error.downloadFailed.reason":
    "Kurulum paketi indirilemedi. Bağlantınızı kontrol edip yeniden deneyin.",
  "remote.error.hostKeyChanged": "Ana makinenin kimliği değişti",
  "remote.error.hostKeyChanged.reason":
    "Cihazın kimliği kayıtlı kimlikle eşleşmiyor. Bilinen ana makine kayıtlarını güncellemeden önce cihaz kimliğini yöneticinizle doğrulayın.",
  "remote.error.hostNotFound": "Ana makine bulunamadı",
  "remote.error.hostNotFound.docker": "Konteyner bulunamadı",
  "remote.error.hostNotFound.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.hostNotFound.reason":
    "Ana makine adını kontrol edin veya bir IP adresi deneyin.",
  "remote.error.hostNotFound.wsl": "Dağıtım bulunamadı",
  "remote.error.hostNotFound.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.hostUnreachable": "Ana makineye bağlanılamıyor",
  "remote.error.hostUnreachable.docker": "Konteynere erişilemiyor",
  "remote.error.hostUnreachable.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.hostUnreachable.reason":
    "Cihazın adresini ve bağlantı noktasını kontrol edin. Cihazın çalıştığından ve erişilebilir olduğundan emin olun.",
  "remote.error.hostUnreachable.wsl": "WSL dağıtımına erişilemiyor",
  "remote.error.hostUnreachable.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.installFailed": "Uzak cihazda kurulum başarısız oldu",
  "remote.error.installFailed.docker": "Konteyner kurulamadı",
  "remote.error.installFailed.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.installFailed.reason":
    "Kurulum tamamlanmadı. Ayrıntıları görüntüleyip yeniden deneyin.",
  "remote.error.installFailed.wsl": "Dağıtım kurulamadı",
  "remote.error.installFailed.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.permissionDenied": "Uzak cihaza yazma izni reddedildi",
  "remote.error.permissionDenied.docker": "Konteynerde yazma izni yok",
  "remote.error.permissionDenied.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.permissionDenied.reason":
    "Geçerli kullanıcı kurulum dizinine yazamıyor. Dizinin izinlerini kontrol edin.",
  "remote.error.permissionDenied.wsl": "Dağıtımda yazma izni yok",
  "remote.error.permissionDenied.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.platformUnsupported":
    "Bu cihazın işletim sistemi desteklenmiyor",
  "remote.error.platformUnsupported.reason":
    "Uzak bağlantılar x64 ve arm64 mimarilerinde Linux ve macOS'u destekler. Windows'ta WSL üzerinden bağlanın veya bir Linux cihazı kullanın.",
  "remote.error.preflightFailed": "Uzak ortam denetimi başarısız oldu",
  "remote.error.preflightFailed.docker":
    "Konteyner ortamı denetimi başarısız oldu",
  "remote.error.preflightFailed.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.preflightFailed.reason":
    "Cihaz kurulum gereksinimlerini karşılamıyor. Ayrıntıları görüntüleyin.",
  "remote.error.preflightFailed.wsl": "Dağıtım ortamı denetimi başarısız oldu",
  "remote.error.preflightFailed.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.recoveryBudgetExhausted":
    "{attempt}/{limit} denemeden sonra bağlantıyı otomatik olarak yeniden kurma işlemi durdu. Tekrar denemek için elle yeniden bağlanın.",
  "remote.error.recoveryBudgetExhausted.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.retryableHint": "Daha sonra tekrar deneyebilirsiniz.",
  "remote.error.retryableHint.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.sourceServerControlUnresponsive": "Uzak hizmet yanıt vermiyor",
  "remote.error.sourceServerControlUnresponsive.reason":
    "Uzak hizmet isteğe yanıt vermedi. Cihazda oturum açıp hizmeti kontrol edin, ardından yeniden deneyin.",
  "remote.error.sourceServerDowngradeUnconfirmed":
    "Uzak cihaz daha yeni bir sürüme güncellendi. Bu işlem cihazı önceki bir sürüme döndürmedi.",
  "remote.error.sourceServerDowngradeUnconfirmed.reason":
    "Uzak cihazdaki güncel sürüm bilgisini almak için yeniden bağlanın.",
  "remote.error.sourceServerIdentityChangePending":
    "Bağlanılan cihazın kimliği değişti. Yeni bir cihaz olarak kullanılıp kullanılmayacağını onaylayın.",
  "remote.error.sourceServerIdentityChangePending.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.sourceServerInstallRequired":
    "Uzak cihazda Quin Server kurulu değil. Devam etmek için kurulumu onaylayın.",
  "remote.error.sourceServerInstallRequired.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.sourceServerRunningTasks":
    "Uzak cihazda hâlâ çalışan görevler var. Tamamlanmalarını bekleyin veya zorla güncellemeyi onaylayın.",
  "remote.error.sourceServerRunningTasks.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.sourceServerStopFailed": "Uzak hizmet durmadı",
  "remote.error.sourceServerStopFailed.reason":
    "Uzak hizmet düzgün şekilde kapanmadı. Daha sonra yeniden deneyin veya hizmeti kontrol etmek için cihazda oturum açın.",
  "remote.error.sourceServerUpgradeRequired":
    "Uzak cihaz bu Quin Desktop sürümüyle uyumlu değil. Cihazın daha yeni bir sürüme yükseltilmesi gerekiyor.",
  "remote.error.sourceServerUpgradeRequired.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.spaceInsufficient": "Uzak cihazda yeterli boş alan yok",
  "remote.error.spaceInsufficient.docker": "Konteynerde boş alan kalmadı",
  "remote.error.spaceInsufficient.docker.reason":
    "Konteynerin mevcut olduğundan ve çalıştığından emin olun.",
  "remote.error.spaceInsufficient.reason":
    "Cihazda disk alanı açıp yeniden deneyin.",
  "remote.error.spaceInsufficient.wsl": "Dağıtımda boş alan kalmadı",
  "remote.error.spaceInsufficient.wsl.reason":
    "Dağıtımın kurulu olduğundan ve başlatılabildiğinden emin olun.",
  "remote.error.unknown": "Bağlantı başarısız oldu",
  "remote.error.unknown.reason":
    "Bağlantı kurulamadı. Yeniden deneyin veya ayrıntıları görüntüleyin.",
  "remote.error.uploadFailed": "Yükleme başarısız oldu",
  "remote.error.uploadFailed.reason":
    "Kurulum paketi cihaza gönderilemedi. Bağlantınızı kontrol edip yeniden deneyin.",
  "remote.error.workspaceConfigConflict":
    "Bu uzak dizindeki yapılandırmalar çakışıyor ve otomatik olarak birleştirilemiyor.",
  "remote.error.workspaceConfigConflict.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.workspaceDirectoryUnavailable":
    "Uzak proje dizini mevcut değil, bir klasör değil veya dizine erişilemiyor. Dizini ve izinleri kontrol edip tekrar deneyin.",
  "remote.error.workspaceDirectoryUnavailable.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.workspaceDirectoryUnresponsive":
    "Proje klasörü okunurken uzak cihaz 30 saniye boyunca yanıt vermedi",
  "remote.error.workspaceDirectoryUnresponsive.reason":
    "Uzak cihaz bir Mac ise Mac’te klasöre erişim izni isteyen bir ileti olup olmadığını kontrol edin. Klasör bir ağ sürücüsünde veya harici sürücüdeyse sürücünün erişilebilir olduğundan emin olun. Ardından yeniden deneyin.",
  "remote.error.workspaceMigrationPlanDiverged":
    "Taşıma işlemi duraklatılmışken yeni bir çalışma alanı kimliği ortaya çıktı. Yeniden denemeden önce taşıma raporunu inceleyin.",
  "remote.error.workspaceMigrationPlanDiverged.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.workspaceSessionGenerationChanged":
    "Taşıma işlemi duraklatılmışken oturum veritabanı değişti. Yeniden denemeden önce veritabanını raporda kayıtlı nesle geri yükleyin.",
  "remote.error.workspaceSessionGenerationChanged.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.error.workspaceTaskIdentityConflict":
    "Bu uzak dizindeki görev kimlikleri çakışıyor ve otomatik olarak birleştirilemiyor.",
  "remote.error.workspaceTaskIdentityConflict.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "remote.errorPanel.uploadFailedHint":
    "Hedef sunucunun internet erişimi varsa “Uzak sunucuda indir” seçeneği genellikle daha hızlıdır.",
  "remote.errorPanel.uploadFailedTitle": "Kaynak yüklenemedi",
  "remote.errorRetry": "Yeniden dene",
  "remote.goToDirectory": "Dizin seçimine geç",
  "remote.history.empty": "Eşleşen kayıtlı bağlantı yok",
  "remote.infoUnavailable": "Bilgi alınamıyor",
  "remote.installLocation": "Kurulum konumu",
  "remote.installSize": "Kurulum paketi boyutu",
  "remote.installTarget": "Hedef hesap",
  "remote.installVersion": "Kurulacak sürüm",
  "remote.kind.docker": "Docker",
  "remote.kind.docker.wizardDescription": "Yerel kapsayıcı",
  "remote.kind.server": "Sunucu",
  "remote.kind.server.note":
    "Sunucu seçeneği (çalışan bir Quin hizmetine doğrudan bağlantı) yalnızca geliştirme derlemelerinde gösterilir.",
  "remote.kind.server.wizardDescription": "Çalışan Quin Work hizmeti",
  "remote.kind.ssh": "SSH",
  "remote.kind.ssh.wizardDescription": "Uzak ana makine",
  "remote.kind.wsl": "WSL",
  "remote.kind.wsl.wizardDescription": "Windows için Linux Alt Sistemi",
  "remote.kindStepDescription":
    "Bu çalışma alanına nasıl erişeceğinizi seçin, sonra ilgili bağlantı ayarlarıyla devam edin.",
  "remote.kindStepTitle": "Yöntem seçin",
  "remote.leaveConnectedSession": "Oturumdan çık",
  "remote.link.deviceHint": "Cihaz ayrıntıları bağlantı kurulduğunda görünür",
  "remote.link.devicePending": "Uzak cihaz",
  "remote.link.local": "Bu cihaz",
  "remote.link.localVersion": "Quin v{version}",
  "remote.log.dockerTarget": "Hedef Docker konteyneri: {container}",
  "remote.log.prepare":
    "Sihirbaz parametreleri doğrulandı. Bağlantı isteği hazırlanıyor.",
  "remote.log.requestingSession":
    "Ana süreçten bir uzak oturum oluşturması isteniyor...",
  "remote.log.sessionReady":
    "Uzak oturum başarıyla oluşturuldu. Şimdi bir dizin seçebilirsiniz.",
  "remote.log.sshTarget": "SSH hedefi: {username}@{host}:{port}",
  "remote.manage": "Yönet",
  "remote.methods": "Bağlantı yöntemi",
  "remote.minimize": "Daralt — bağlantı kurulmaya devam eder",
  "remote.minimized.connecting": "{device} cihazına bağlanılıyor...",
  "remote.minimized.device": "Cihaz seçimine devam et",
  "remote.minimized.directory": "{device} cihazında bir dizin seç",
  "remote.minimized.failed": "{device} cihazına bağlanılamadı",
  "remote.minimized.kind": "Cihaz seçimine devam et",
  "remote.minimized.resume": "Bağlantı sihirbazına devam etmek için tıklayın",
  "remote.minimized.settings": "Bağlantı kurulumuna devam et",
  "remote.minimized.waiting": "Onay veya ek bilgi bekleniyor",
  "remote.openWorkspaceHere": "Çalışma alanını burada aç",
  "remote.optionsLoadFailed":
    "Yerel çalışma ortamı seçenekleri yüklenemedi. Değerleri yine de elle girebilirsiniz.",
  "remote.phase.channel": "Cihaza bağlan",
  "remote.phase.channel.docker": "Konteynere bağlanılıyor",
  "remote.phase.channel.ssh": "SSH sunucusuna bağlanılıyor",
  "remote.phase.channel.wsl": "Dağıtım başlatılıyor ve bağlantı kuruluyor",
  "remote.phase.deploy": "Quin Server’ı kur",
  "remote.phase.handshake": "Başlat ve uyumluluğu denetle",
  "remote.phase.identify": "Cihazı tanı",
  "remote.phase.workspace": "Proje klasörünü aç",
  "remote.phaseSub.channelEstablished": "Cihaza bağlanıldı",
  "remote.phaseSub.channelEstablished.docker": "Konteynere bağlanıldı",
  "remote.phaseSub.channelEstablished.ssh": "SSH ana makinesine bağlanıldı",
  "remote.phaseSub.channelEstablished.wsl": "Dağıtıma bağlanıldı",
  "remote.phaseSub.deploySkipped":
    "Uzak cihazda v{version} zaten kurulu · dağıtım atlandı",
  "remote.phaseSub.deployUploading": "{file} yükleniyor · {sent} / {total}",
  "remote.phaseSub.deployWaitingConfirm": "Kurulum onayı bekleniyor...",
  "remote.phaseSub.downloading": "Kurulum paketi indiriliyor",
  "remote.phaseSub.extracting": "Sunucu dosyaları arşivden çıkarılıyor",
  "remote.phaseSub.handshakeDone": "systemd --user · bağlantı noktası {port}",
  "remote.phaseSub.identifyExisting": "{device} cihazına bağlanıldı",
  "remote.phaseSub.identifyNew": "Yeni cihaz · Quin Server kurulu değil",
  "remote.phaseSub.installed": "Kurulum tamamlandı, bağlantı başlatılıyor",
  "remote.phaseSub.readyOnline":
    "Cihaz çevrimiçi · çalışma alanı geçmişi hazır",
  "remote.phaseSub.restarting": "Uzak sunucu yeniden başlatılıyor",
  "remote.phaseSub.uploadFailed": "Kurulum başarısız: {reason}",
  "remote.phaseSub.uploading": "Arşiv yükleniyor",
  "remote.phaseSub.verifyingArchive": "Arşiv doğrulanıyor",
  "remote.phaseSub.verifyingFiles": "Sunucu dosyaları doğrulanıyor",
  "remote.phaseSub.workspaceReading": "{path} okunuyor",
  "remote.progress.copied": "Kopyalandı",
  "remote.progress.copyError": "Hata ayrıntılarını kopyala",
  "remote.progress.elapsedMinutesSeconds": "{minutes} dk {seconds} sn geçti",
  "remote.progress.elapsedSeconds": "{seconds} sn geçti",
  "remote.progress.step": "Adım {current}/{total}",
  "remote.quickOpen": "Hızlı aç",
  "remote.quickOpenWithHistory":
    "Hızlı aç — son kullanılan ve bilinen uzak çalışma alanları",
  "remote.recentDirectories": "Son kullanılanlar",
  "remote.recognizedDevice": "{device} cihazına bağlanıldı",
  "remote.recognizedDeviceBody":
    "Bu bağlantı ({profile}) hazır. Görev ve çalışma alanı geçmişi korunur.",
  "remote.remoteRecord": "Uzak cihazdaki kayıt",
  "remote.renameDevice": "Cihaz adı",
  "remote.renameDeviceHint":
    "İlk bağlantıda cihaza akılda kalıcı bir ad verin. Bu adı istediğiniz zaman Ayarlar · Uzak cihazlar bölümünden değiştirebilirsiniz.",
  "remote.renameFailed": "Kaydedilemedi. Yeniden deneyin.",
  "remote.renameSaved": "Kaydedildi",
  "remote.retryConnection": "Bağlanmayı yeniden dene",
  "remote.reusedConnection":
    "Bu cihaz zaten {connection} üzerinden bağlı. Artık mevcut bağlantı kullanılıyor.",
  "remote.runningTasksUnavailable":
    "Cihaz görev listesini iletmedi. Güncellemeyi zorlamak, çalışan görevleri kesintiye uğratır.",
  "remote.selectDirectoryDescription":
    "Uzak bağlantı hazır olduğunda bu pencerede hangi dizinin açılacağını seçin.",
  "remote.selectDirectoryTitle": "Dizin seç",
  "remote.selectedMethod": "Seçili yöntem",
  "remote.selection.aliases": "SSH yapılandırmasındaki Host kayıtları",
  "remote.selection.back": "Listeye dön",
  "remote.selection.connect": "Bağlan",
  "remote.selection.docker": "Çalışan konteynerler",
  "remote.selection.empty":
    "Eşleşen cihaz yok. Aşağıdan yeni bir bağlantı oluşturun.",
  "remote.selection.keyboard":
    "Seçmek için Tab / ↑↓ · Bağlanmak için Enter · Son kullanılan bir dizini açmak için dizine tıklayın",
  "remote.selection.new.docker": "Docker bilgilerini elle gir",
  "remote.selection.new.server": "Geliştirme sunucusu",
  "remote.selection.new.ssh": "Yeni SSH bağlantısı",
  "remote.selection.new.wsl": "WSL bilgilerini elle gir",
  "remote.selection.saved": "Kayıtlı cihazlar",
  "remote.selection.search": "Cihaz, Host kaydı veya konteyner ara",
  "remote.selection.step": "Cihaz seç",
  "remote.selection.wsl": "WSL dağıtımları",
  "remote.settingsStepDescription":
    "{method} bağlantınız için gereken bilgileri girin, böylece uzak oturumu hazırlayabilelim.",
  "remote.settingsStepTitle": "Yeni bağlantı",
  "remote.sourceServerBoundaryDescription":
    "Quin'u kapatsanız veya bilgisayarınızı uyku moduna alsanız bile uzak görevler çalışmaya devam eder.",
  "remote.sourceServerBoundaryEyebrow": "Yeni uzak bağlantı",
  "remote.sourceServerBoundaryLocalDevice": "Bu bilgisayar",
  "remote.sourceServerBoundaryLocalStatus": "Uyku modunda / kapalı",
  "remote.sourceServerBoundaryRemoteStatus": "Çalışmaya devam ediyor",
  "remote.sourceServerBoundaryRemoteTask": "Uzak görevler",
  "remote.sourceServerBoundaryTitle":
    "Bu bilgisayar çevrimdışıyken görevler çalışmaya devam eder",
  "remote.sourceServerInstallCancelled":
    "Kurulum iptal edildi. Hazır olduğunuzda yeniden deneyebilirsiniz.",
  "remote.sourceServerInstallConfirm": "Kur ve devam et",
  "remote.sourceServerInstallDescription":
    "Quin, eşleşen sürüm paketini yükleyecek, ~/.quin/server dizinine kuracak ve uzak hizmeti başlatacak. Uzak cihazda önceki sürümden kalan dosyalar korunacak.",
  "remote.sourceServerInstallTitle": "Quin Server kurulumu gerekiyor",
  "remote.startConnection": "Bağlantı kur",
  "remote.status.connected": "Bağlı",
  "remote.status.connecting": "Bağlanıyor",
  "remote.status.failed": "Bağlantı başarısız",
  "remote.status.needsCredentials": "Parola gerekiyor",
  "remote.status.needsIdentity": "Yeni cihaz onayı gerekiyor",
  "remote.status.needsInstall": "Kurulum gerekiyor",
  "remote.status.needsUpdate": "Güncelleme gerekiyor",
  "remote.status.offline": "Bağlı değil",
  "remote.status.online": "Bağlı",
  "remote.status.pending": "İşlem gerekiyor",
  "remote.status.updating": "Güncelleniyor",
  "remote.step.connect": "Bağlan",
  "remote.step.connecting": "Bağlanıyor",
  "remote.step.directory": "Dizin seç",
  "remote.step.kind": "Yöntem seç",
  "remote.step.selectDirectory": "Dizin seç",
  "remote.step.settings": "Ayarları doldur",
  "remote.stopConnecting": "Bağlantı girişimini durdur",
  "remote.success": "Bağlandı. Devam etmek için bir dizin seçin.",
  "remote.syncAll": "Tümünü eşitle",
  "remote.syncMcp": "MCP yapılandırmasını eşitle",
  "remote.syncPlugins": "Eklentileri eşitle",
  "remote.syncSkills": "Becerileri bu cihaza eşitle",
  "remote.title": "Uzak ortama bağlan",
  "remote.transferTimeRemaining": "Yaklaşık {seconds} sn kaldı",
  "remote.runningTask.worktreeCreating": "worktree oluşturuluyor",
  "remote.runningTask.worktreeRemoving": "worktree siliniyor",
  "remote.transferTimeUnknown": "Kalan süre tahmin ediliyor",
  "remote.trigger": "Uzak bağlantı",
  "remote.useRemoteDownload": "Doğrudan cihazda indir",
  "remote.wizard": "Uzaktan bağlan",
  "remoteConnection.feedback": "Geri bildirim",
  "remoteSync.action.clear": "Seçimi temizle",
  "remoteSync.action.close": "Kapat",
  "remoteSync.action.connect": "Bağlan",
  "remoteSync.action.connecting": "Bağlanıyor...",
  "remoteSync.action.migrate": "Verileri taşı",
  "remoteSync.action.open": "Yapılandırmayı eşitle",
  "remoteSync.action.pushAll": "Tümünü gönder",
  "remoteSync.action.pushCategory": "{category} kategorisini gönder",
  "remoteSync.action.retry": "Yeniden dene",
  "remoteSync.action.stop": "Durdur",
  "remoteSync.action.transferAgain": "Yeniden eşitle",
  "remoteSync.action.transferredAll": "Tümü eşitlendi",
  "remoteSync.action.transferring": "Eşitleniyor...",
  "remoteSync.action.transferringAll": "Tümü eşitleniyor...",
  "remoteSync.blocked.compatDirectory":
    "Uzak cihazdaki öğe ~/.agents uyumluluk dizininde olduğu için üzerine yazılamıyor",
  "remoteSync.blocked.containsSymlink":
    "Sembolik bağlantı içerdiği için eşitlenemiyor",
  "remoteSync.blocked.crossMarketplaceDependency":
    "Başka bir eklenti mağazasındaki bir eklentiye bağımlı. Yansıtma, mağazalar arası bağımlılıkları desteklemiyor",
  "remoteSync.blocked.externalDirectory":
    "Uzak cihazdaki aynı adlı eklenti ~/.quin/plugins dizininin dışında (örneğin geliştirme için alınmış bir çalışma kopyasında) olduğu için güncellenemiyor",
  "remoteSync.blocked.remoteLatestMismatch":
    "Uzak kaynaktaki en son sürüm bu cihazdaki sürümden farklı",
  "remoteSync.blocked.sizeLimit": "Boyut sınırını aştığı için eşitlenemiyor",
  "remoteSync.blocked.sourceRemoved": "Kaynak kaldırıldığı için eşitlenemiyor",
  "remoteSync.blocked.targetCompatConfig":
    "Uzak cihaz ~/.agents uyumluluk yapılandırmasını kullanıyor. Gönderme işlemi bu yapılandırmayı devre dışı bırakır",
  "remoteSync.blocked.targetSymlink":
    "Uzak cihazdaki öğe sembolik bir bağlantı olduğu için üzerine yazılamıyor",
  "remoteSync.blocked.unsupportedSource": "Bu kaynak türü eşitlenemiyor",
  "remoteSync.category.commands": "Komutlar",
  "remoteSync.category.empty": "Bu cihazda eşitlenecek öğe yok",
  "remoteSync.category.hooks": "Kancalar",
  "remoteSync.category.loadFailed": "Yüklenemedi: {error}",
  "remoteSync.category.mcp": "MCP sunucuları",
  "remoteSync.category.overview": "Genel bakış",
  "remoteSync.category.plugins": "Eklentiler",
  "remoteSync.category.providers": "Model sağlayıcıları",
  "remoteSync.category.providers.warning":
    "Bu cihazdaki model yapılandırması esas alınır. Kaydettiğinizde yapılandırma, API anahtarları ve oturum açma durumu uzak cihazla otomatik olarak eşitlenir.",
  "remoteSync.category.skills": "Beceriler",
  "remoteSync.category.subagents": "Alt ajanlar",
  "remoteSync.dependency.groupSeparator": "; ",
  "remoteSync.dependency.missingMcp":
    "Uzak cihazda eksik olan MCP sunucuları: {names}",
  "remoteSync.dependency.missingSkills":
    "Uzak cihazda eksik olan beceriler: {names}",
  "remoteSync.dependency.nameSeparator": ", ",
  "remoteSync.description": "Yerel yapılandırmayı uzak cihazlara eşitleyin.",
  "remoteSync.device.lastSynced": "Eşitlendi: {time}",
  "remoteSync.device.lastSynced.today": "Bugün eşitlendi (saat {time})",
  "remoteSync.device.neverSynced": "Henüz eşitlenmedi",
  "remoteSync.device.status.connecting": "Bağlanıyor...",
  "remoteSync.device.status.failed": "Son eşitleme başarısız oldu",
  "remoteSync.device.status.offline": "Bağlı değil",
  "remoteSync.device.status.online": "Bağlı",
  "remoteSync.dialog.categories": "Eşitlenecek içerik",
  "remoteSync.dialog.minimize": "Simge durumuna küçült (eşitleme devam eder)",
  "remoteSync.dialog.offline":
    "Cihaz çevrimdışı olduğu için işlemler devre dışı. Cihaz yeniden çevrimiçi olduğunda liste otomatik olarak yenilenir.",
  "remoteSync.dialog.title": "Veri eşitleme",
  "remoteSync.difference.changes": "{count} değişiklik",
  "remoteSync.difference.matching": "Aynı",
  "remoteSync.empty.connect": "Uzak cihaz bağla",
  "remoteSync.empty.description":
    "Bu cihazın yapılandırmasını uzak cihazın ~/.quin dizinine göndermek için bir SSH, WSL veya Docker cihazı bağlayın.",
  "remoteSync.empty.title": "Bağlı cihaz yok",
  "remoteSync.error.offline":
    "Gönderme sırasında cihazın bağlantısı kesildi. Gönderme işlemi tamamlanmadı.",
  "remoteSync.error.preflightTimeout":
    "Uzak cihazdaki yazma izni denetimi zaman aşımına uğradı. Hiçbir şey yazılmadı.",
  "remoteSync.error.pushFailed": "Gönderilemedi: {error}",
  "remoteSync.item.conflict":
    "Uzak cihazdaki öğe değişti. Yenileyip tekrar deneyin.",
  "remoteSync.item.failed": "Eşitleme başarısız oldu: {error}",
  "remoteSync.item.stopped": "Durduruldu",
  "remoteSync.item.unknownError": "Bilinmeyen hata",
  "remoteSync.minimized.failed":
    "Eşitlemeye müdahale gerekiyor. Görüntülemek için tıklayın",
  "remoteSync.minimized.finished":
    "Eşitleme tamamlandı. Sonuçları görmek için tıklayın",
  "remoteSync.minimized.pushing": "Eşitleniyor... Görüntülemek için tıklayın",
  "remoteSync.minimized.restore":
    "Eşitleme penceresini geri getirmek için tıklayın",
  "remoteSync.operation.difference": "Fark",
  "remoteSync.operation.push": "Gönder",
  "remoteSync.operation.synced": "Eşitlendi",
  "remoteSync.operation.update": "Güncelle",
  "remoteSync.overview.autoSync": "Otomatik eşitleme",
  "remoteSync.overview.column.category": "Kategori",
  "remoteSync.overview.column.local": "Yerel",
  "remoteSync.overview.column.remote": "Uzak",
  "remoteSync.overview.description":
    "Bu cihaz ile hedef cihaz arasındaki yapılandırma farklarını inceleyin.",
  "remoteSync.overview.loadFailed": "Yüklenemedi",
  "remoteSync.overview.loading": "Yükleniyor...",
  "remoteSync.overview.syncFailed": "Eşitleme başarısız oldu",
  "remoteSync.providers.apiKey": "API anahtarı: {key}",
  "remoteSync.providers.empty": "Bu cihazda özel model sağlayıcısı yok",
  "remoteSync.providers.error.capabilityUnavailable":
    "Uzak cihazdaki sürüm model yapılandırmasını eşitlemeyi desteklemiyor",
  "remoteSync.providers.error.hostExecutionFailed":
    "Eşitleme bu cihazda çalıştırılamadı",
  "remoteSync.providers.error.sessionUnavailable":
    "Uzak bağlantı artık kullanılamıyor",
  "remoteSync.providers.error.sourceReadFailed":
    "Yerel model yapılandırması okunamadı",
  "remoteSync.providers.error.targetApplyFailed":
    "Uzak cihaz yapılandırmayı uygulayamadı",
  "remoteSync.providers.error.targetCallFailed":
    "Uzak eşitleme hizmetine ulaşılamadı",
  "remoteSync.providers.error.targetCommitFailed":
    "Uzak cihaz eşitleme sonucunu kaydedemedi",
  "remoteSync.providers.error.targetRefreshFailed":
    "Uzak cihaz model yapılandırmasını yeniden yükleyemedi",
  "remoteSync.providers.error.targetWriteFailed":
    "Uzak cihaz yapılandırmayı yazamadı",
  "remoteSync.providers.error.unknown": "Bilinmeyen hata",
  "remoteSync.providers.status.failed":
    "Otomatik eşitleme başarısız oldu ({time}): {reason}",
  "remoteSync.providers.status.loadFailed":
    "Otomatik eşitleme durumu okunamadı",
  "remoteSync.providers.status.never": "Henüz otomatik olarak eşitlenmedi",
  "remoteSync.providers.status.noLane":
    "Bu cihazda bir proje açtığınızda otomatik olarak eşitlenir",
  "remoteSync.providers.status.running": "Otomatik olarak eşitleniyor...",
  "remoteSync.providers.status.success": "Otomatik olarak eşitlendi ({time})",
  "remoteSync.rules.description":
    "Eşitleme yalnızca öğe ekler veya günceller. Yalnızca uzak cihazda bulunan içerik korunur.",
  "remoteSync.rules.title": "Eşitleme kuralları",
  "remoteSync.selection.empty": "Hiçbir öğe seçilmedi",
  "remoteSync.selection.failed": "{count} öğe eşitlenemedi",
  "remoteSync.selection.selectAll": "Tümünü seç",
  "remoteSync.selection.summary": "{count} öğe eşitlenecek",
  "remoteSync.title": "Veri eşitleme",
  "remoteSync.version.contentDiffers": "İçerik farklı",
  "remoteSync.version.pushSourceOlder": "Yerel sürüm daha eski",
  "resourceManager.appUsage": "Quin",
  "resourceManager.category.base": "Temel hizmetler",
  "resourceManager.category.builtinPlugin": "Yerleşik eklentiler",
  "resourceManager.category.communityPlugin": "Topluluk eklentileri",
  "resourceManager.category.task": "Görev işlemleri",
  "resourceManager.column.pid": "PID",
  "resourceManager.column.process": "İşlem",
  "resourceManager.cpu": "CPU",
  "resourceManager.empty": "İşlem yok",
  "resourceManager.loading": "Kaynak kullanımı okunuyor...",
  "resourceManager.memory": "Bellek",
  "resourceManager.network": "Ağ",
  "resourceManager.network.clear": "Temizle",
  "resourceManager.network.count":
    "{count} istek · {dropped} istek kayıttan çıkarıldı veya atıldı",
  "resourceManager.network.description":
    "Bu pencere açıkken yerel uygulamanın gönderdiği istekleri kaydeder. Son 1.000 isteği saklar.",
  "resourceManager.network.empty": "Yeni ağ istekleri bekleniyor...",
  "resourceManager.network.filter":
    "URL, işlem, PID veya yönteme göre filtrele",
  "resourceManager.network.method": "Yöntem",
  "resourceManager.network.next": "Sonraki",
  "resourceManager.network.noMatches": "Eşleşen istek yok",
  "resourceManager.network.previous": "Önceki",
  "resourceManager.network.process": "İşlem / PID",
  "resourceManager.network.time": "Zaman",
  "resourceManager.network.unavailable": "Ağ istekleri görüntülenemiyor",
  "resourceManager.processCount": "{count} işlem",
  "resourceManager.sampling": "Ölçüm örnekleri alınıyor",
  "resourceManager.storage": "Depolama",
  "resourceManager.storage.category.backups": "Yedekler",
  "resourceManager.storage.category.config":
    "Ayarlar, kimlik bilgileri ve çalışma alanı",
  "resourceManager.storage.category.devTraces": "Geliştirme izleri",
  "resourceManager.storage.category.exports":
    "Dışa aktarılanlar ve geri bildirim paketleri",
  "resourceManager.storage.category.logs": "Günlükler ve çökme raporları",
  "resourceManager.storage.category.modelTrajectory": "Model çağrı izleri",
  "resourceManager.storage.category.other": "Diğer",
  "resourceManager.storage.category.runtimes":
    "Ajan çalışma zamanları ve eklentiler",
  "resourceManager.storage.category.sessionStore": "Oturumlar ve veritabanları",
  "resourceManager.storage.category.subagentTranscripts":
    "Alt ajan sohbet dökümleri",
  "resourceManager.storage.category.toolOutputs":
    "Araç çıktıları ve geçici önbellekler",
  "resourceManager.storage.categoryDescription.backups":
    "Yükseltme veya taşıma öncesinde oluşturulan veritabanı ve ayar kopyaları.",
  "resourceManager.storage.categoryDescription.config":
    "Ayarlar, kimlik bilgileri, bellek kayıtları ve varsayılan çalışma alanının dosyaları.",
  "resourceManager.storage.categoryDescription.devTraces":
    "Geliştirme sırasında kaydedilen protokol trafiği ve artık kullanılmayan tanılama dizinleri.",
  "resourceManager.storage.categoryDescription.exports":
    "Dışa aktarılan günlük paketleri ve geri bildirim ekleri.",
  "resourceManager.storage.categoryDescription.logs":
    "Uygulama ve ajan günlükleriyle çökme raporları. Bugüne ait dosyalar korunur.",
  "resourceManager.storage.categoryDescription.modelTrajectory":
    "Çağrı izi görüntüleyicisinin kullandığı eksiksiz model istek ve yanıt kayıtları.",
  "resourceManager.storage.categoryDescription.other":
    "Sınıflandırılmamış dosyalar ve veri dizini değiştirildikten sonra geride kalan eski kopyalar.",
  "resourceManager.storage.categoryDescription.runtimes":
    "Uygulamayla birlikte gelen ajan çalışma zamanları, Computer Use bileşenleri ve eklentiler.",
  "resourceManager.storage.categoryDescription.sessionStore":
    "Görev dizini, oturum anlık görüntüleri ve kontrol noktaları. Görevler silindiğinde veya arşivlendiğinde temizlenir.",
  "resourceManager.storage.categoryDescription.subagentTranscripts":
    "Alt ajanların çalışırken oluşturduğu eksiksiz sohbet kayıtları (transcript.jsonl). Her dosya onlarca MB boyutuna ulaşabilir. Son 24 saat içinde etkin olan oturumlar korunur.",
  "resourceManager.storage.categoryDescription.toolOutputs":
    "Arşivlenmiş araç sonuçları, tam komut çıktıları, görüntü önbellekleri ve geçici dosyalar. Henüz temizlenemiyor.",
  "resourceManager.storage.clean": "Temizle",
  "resourceManager.storage.cleanFailed": "Temizleme başarısız oldu",
  "resourceManager.storage.cleanNothing": "Temizlenecek öğe yok",
  "resourceManager.storage.cleanPartial":
    "{size} alan boşaltıldı. {count} öğe silinemedi",
  "resourceManager.storage.cleanSuccess": "{size} alan boşaltıldı",
  "resourceManager.storage.cleaning": "Temizleniyor...",
  "resourceManager.storage.confirmDescription.backups":
    "Bu kopyalar, yükseltme veya taşıma sırasında bir sorun çıkarsa verilerin kurtarılmasını sağlar. Kopyaları silme işlemi geri alınamaz.",
  "resourceManager.storage.confirmSize": "Yaklaşık {size} veri silinecek.",
  "resourceManager.storage.confirmTitle": "“{category}” temizlensin mi?",
  "resourceManager.storage.detailBack": "Geri",
  "resourceManager.storage.disk": "Disk",
  "resourceManager.storage.diskFree": "Boş alan: {free} / Toplam: {total}",
  "resourceManager.storage.diskUnknown": "Disk kapasitesi bilgisi alınamadı",
  "resourceManager.storage.diskUsage": "Quin {used} alan kullanıyor",
  "resourceManager.storage.errors":
    "{count} dizin okunamadı. Toplamlar gerçek değerlerden düşük olabilir.",
  "resourceManager.storage.estimate":
    "Boyutlar yaklaşık değerlerdir. Sabit bağlantılar ve klonlanmış dosyalar iki kez sayılabilir.",
  "resourceManager.storage.failed": "Hesaplama başarısız oldu",
  "resourceManager.storage.filesCount": "{count} dosya",
  "resourceManager.storage.idle": "Henüz hesaplanmadı",
  "resourceManager.storage.lastScanned": "Son hesaplama: {time}",
  "resourceManager.storage.legendMore": "{count} diğer kategori",
  "resourceManager.storage.moreEntries": "{count} öğe daha",
  "resourceManager.storage.rescan": "Yeniden hesapla",
  "resourceManager.storage.reveal": "Dosya yöneticisinde göster",
  "resourceManager.storage.roots": "Veri dizinleri",
  "resourceManager.storage.scanning": "Hesaplanıyor...",
  "resourceManager.storage.summaryTotal": "Quin'un kullandığı toplam alan",
  "resourceManager.systemUsage": "Sistem",
  "resourceManager.title": "Kaynak yöneticisi",
  "resourceManager.unavailable": "Kaynak yöneticisi köprüsü kullanılamıyor",
  "rewards.loadFailed": "Sayfa yüklenemedi. Yeniden deneyin.",
  "rewards.menuBadge": "Ödüller",
  "rewards.menuTitle": "Bir arkadaşını davet et",
  "rewards.openWebsite": "Web sitesini aç",
  "rewards.title": "Ödüller",
  "root.modelSelection.loadFailed": "Model yapılandırması yüklenemedi.",
  "scheduledPreview.addSchedule": "Zamanlama ekle",
  "scheduledPreview.keepAwakeDisabled": "Uyanık tutma devre dışı",
  "scheduledPreview.keepAwakeEnabled": "Uyanık tutma etkin",
  "scheduledPreview.toast.running": "“{title}” çalıştırılıyor...",
  "scheduledPreview.toast.view": "Görüntüle",
  "server.description": "Çalışmakta olan bir Quin sunucusuna bağlanın.",
  "server.name": "Görünen ad",
  "server.namePlaceholder": "Örn. Studio",
  "server.token": "Token (isteğe bağlı)",
  "server.tokenPlaceholder": "Bağlantı token'ını girin",
  "server.url": "Sunucu URL'si",
  "server.urlPlaceholder": "Örn. https://studio.example.com:3030",
  "server.validation.invalidUrl": "Sunucu URL'si geçersiz",
  "server.validation.urlRequired": "Sunucu URL'si gerekli",
  "server.workspacePath": "Varsayılan dizin (isteğe bağlı)",
  "server.workspacePathDescription":
    "Bağlandıktan sonra sunucuda bir dizin seçmek için boş bırakın.",
  "server.workspacePathPlaceholder": "Örn. /srv/project",
  "settings.agentAlwaysBackground":
    "Alt ajanları her zaman arka planda çalıştır",
  "settings.agentAlwaysBackgroundDescription":
    "Alt ajanlar her zaman arka planda başlar ve sonuçları sonraki turlardan birinde gelir. Bu sırada çalışmaya devam edebilirsiniz. Seçimi modele bırakmak için bu ayarı kapatın. Bu durumda model arka planda çalışmayı istemedikçe alt ajanlar ön planda çalışır. Bu ayar yeni oturumlarda ve uygulama yeniden başlatıldığında geri yüklenen oturumlarda geçerlidir. Etkin oturumlar mevcut ayarlarını korur.",
  "settings.agentBehavior.title": "Davranış ve araçlar",
  "settings.appearance.codeDescription":
    "Kod temalarını, yazı boyutunu ve görüntüleme seçeneklerini arayüz yazı boyutundan bağımsız olarak seçin.",
  "settings.appearance.codeTitle": "Kod ayarları",
  "settings.appearance.interfaceDescription":
    "Uygulama temasını ve arayüz yazı boyutunu seçin.",
  "settings.appearance.interfaceTitle": "Arayüz ayarları",
  "settings.appearanceTitle": "Görünüm",
  "settings.askUserQuestionAutoResolution":
    "Yanıtlanmayan sorularda otomatik devam et",
  "settings.askUserQuestionAutoResolutionDescription":
    "Bu ayar açıkken ajan, sorusuna 5 dakika içinde yanıt gelmezse otomatik olarak devam eder. Kapalıyken hem mevcut soru hem de sonraki sorular için yanıtınızı bekler.",
  "settings.autoDownloadAndInstallUpdates":
    "Güncellemeleri otomatik olarak indir ve yükle",
  "settings.autoDownloadAndInstallUpdatesDescription":
    "Bu ayar açıkken güncellemeler bulunur bulunmaz indirilmeye başlar. Çalışan görevler varsa yeniden başlatma için yine onayınız gerekir.",
  "settings.autoLaunchOnStartup": "Başlangıçta aç",
  "settings.autoLaunchOnStartupDescription":
    "Oturum açtığınızda Quin Work otomatik başlar. Windows'ta ana pencereyi açmadan sistem tepsisinde kalır; uygulamayı açmak için tepsi simgesine tıklayın.",
  "settings.automations.betaBadge": "Beta",
  "settings.automations.title": "Otomasyonlar",
  "settings.breadcrumbLabel": "Ayarlar yolu",
  "settings.browser.clear.failed":
    "Yerleşik tarayıcının verileri temizlenemedi.",
  "settings.browser.clearAll.action": "Tümünü temizle",
  "settings.browser.clearAll.confirmAction": "Verileri temizle",
  "settings.browser.clearAll.confirmDescription":
    "Bu işlem, yerleşik tarayıcıda açık olan site oturumlarınızı kapatır ve çerezleri, site verilerini, önbelleği ve son ziyaretleri siler. Bu işlem geri alınamaz.",
  "settings.browser.clearAll.confirmTitle":
    "Yerleşik tarayıcının tüm verileri temizlensin mi?",
  "settings.browser.clearAll.description":
    "Yerleşik tarayıcıdaki çerezleri, site verilerini, önbelleği ve son ziyaretleri silin. Bu işlem geri alınamaz.",
  "settings.browser.clearAll.success":
    "Yerleşik tarayıcının tüm verileri temizlendi",
  "settings.browser.clearAll.title": "Tüm tarayıcı verilerini temizle",
  "settings.browser.clearCache.action": "Önbelleği temizle",
  "settings.browser.clearCache.description":
    "HTTP önbelleğini, Cache Storage verilerini ve servis çalışanlarını temizleyin. Çerezler, yerel site verileri ve son ziyaretler korunur.",
  "settings.browser.clearCache.success":
    "Yerleşik tarayıcının önbelleği temizlendi",
  "settings.browser.clearCache.title":
    "Yerleşik tarayıcının önbelleğini temizle",
  "settings.browser.control.description":
    "Yeni oturumların tarayıcı üzerinden web sayfalarına erişip bu sayfaları denetleyebilmesi için resmî Browser Use eklentisini etkinleştirin.",
  "settings.browser.control.disabledToast":
    "Yerleşik tarayıcı denetimi devre dışı bırakıldı",
  "settings.browser.control.enabledToast":
    "Yerleşik tarayıcı denetimi etkinleştirildi",
  "settings.browser.control.title": "Tarayıcı denetimini etkinleştir",
  "settings.browser.data.section": "Tarayıcı verileri",
  "settings.browser.desktopOnly":
    "Tarayıcı verileri yalnızca Quin masaüstü uygulamasında yönetilebilir.",
  "settings.browser.htmlClickOpensBrowser":
    "Tıklanan HTML dosyalarını yerleşik tarayıcıda aç",
  "settings.browser.htmlClickOpensBrowserDescription":
    "Bu ayar açıkken dosya ağacında yerel bir .html dosyasına tıkladığınızda dosya yerleşik tarayıcıda açılır. Ayar kapalıyken kaynak kod önizlemesi açılır. Bağlam menüsündeki “Aç” komutu her zaman kaynak kod önizlemesini açar.",
  "settings.browser.htmlClickOpensBrowserSaveError":
    "Ayar kaydedilemedi. Tekrar deneyin.",
  "settings.browser.import.accessDenied":
    "macOS Anahtar Zinciri'ndeki Chrome Safe Storage'a erişim izni verilmediği için içe aktarma iptal edildi. Hiçbir Chrome verisi içe aktarılmadı.",
  "settings.browser.import.action": "Tarayıcı verilerini içe aktar",
  "settings.browser.import.adminConfirmAction": "Devam et ve erişim iste",
  "settings.browser.import.adminConfirmDescription":
    "Chrome, Windows'ta çerezleri App-Bound şifrelemesiyle korur. Quin yalnızca bu içe aktarma işlemi için yönetici erişimi isteyecek, geçici bir sistem hizmeti başlatacak ve işlem biter bitmez hizmeti silecektir. Chrome parolaları hiçbir zaman okunmaz veya içe aktarılmaz.",
  "settings.browser.import.adminConfirmTitle":
    "Chrome çerezlerini içe aktarmak için yönetici erişimine izin verilsin mi?",
  "settings.browser.import.adminConsent":
    "Yönetici erişimine yalnızca bu çerezleri içe aktarmak için izin veriyorum",
  "settings.browser.import.ambiguous":
    "Birden fazla Chrome profili bulundu ancak en son kullanılan profil belirlenemedi. İçe aktarmak istediğiniz profili açıp tekrar deneyin.",
  "settings.browser.import.appBoundFailed":
    "Windows, Chrome'un App-Bound şifrelemesiyle korunan çerezlerinin şifresini çözemedi. Hiçbir çerez içe aktarılmadı.",
  "settings.browser.import.cookieProtected":
    "Chrome çerezleri uygulamaya bağlı şifrelemeyle korunduğundan güvenli bir şekilde içe aktarılamıyor. İçe aktarılabilecek LocalStorage verisi bulunamadı.",
  "settings.browser.import.description":
    "Chrome oturum durumunuzu yerleşik tarayıcıya bir kez aktarın. Böylece yapay zekâ, zaten oturum açtığınız siteleri açabilir ve daha sorunsuz çalışabilir.",
  "settings.browser.import.elevationCancelled":
    "Windows yönetici erişimi isteği iptal edildi. Hiçbir çerez içe aktarılmadı.",
  "settings.browser.import.elevationRequired":
    "App-Bound şifrelemesiyle korunan Chrome çerezlerini içe aktarmadan önce yönetici erişimini onaylayın.",
  "settings.browser.import.executableNotFound":
    "Chrome bulunamadı. Chrome'u yükleyip tekrar deneyin.",
  "settings.browser.import.failed":
    "Chrome tarayıcı verileri içe aktarılamadı.",
  "settings.browser.import.helperVerificationFailed":
    "Quin, Windows için güvenli içe aktarma bileşenini doğrulayamadı. Çerezleri içe aktarmadan önce Quin'u yeniden yükleyin veya güncelleyin.",
  "settings.browser.import.localStorageFailed":
    "Chrome LocalStorage anlık görüntüsü okunamadı. Chrome'u kapatıp tekrar deneyin.",
  "settings.browser.import.notFound":
    "İçe aktarılabilecek bir Chrome profili bulunamadı. Chrome'u açıp profilde göz atma verileri bulunduğundan emin olun.",
  "settings.browser.import.partialAppBound":
    "{origins} siteden {entries} LocalStorage kaydı içe aktarıldı ancak Windows'ta App-Bound şifrelemesiyle korunan çerezler içe aktarılmadı.",
  "settings.browser.import.partialCookieProtected":
    "{origins} siteden {cookies} çerez ve {entries} LocalStorage kaydı içe aktarıldı. Chrome tarafından korunan {skipped} çerez içe aktarılmadı.",
  "settings.browser.import.partialLocalStorage":
    "{cookies} çerez içe aktarıldı ancak bazı LocalStorage verileri içe aktarılmadı. Tekrar denemeden önce Chrome'u kapatmak daha iyi sonuç verebilir.",
  "settings.browser.import.profileLocked":
    "Chrome profili kullanımda olduğu için tutarlı bir anlık görüntü oluşturulamadı. Chrome'u kapatıp tekrar deneyin.",
  "settings.browser.import.success":
    "{origins} siteden {cookies} çerez ve {entries} LocalStorage kaydı içe aktarıldı.",
  "settings.browser.import.successWithSkipped":
    "{origins} siteden {cookies} çerez ve {entries} LocalStorage kaydı içe aktarıldı. {skipped} çerez içe aktarılmadı.",
  "settings.browser.import.title": "Chrome oturum durumunu içe aktar",
  "settings.browser.open.section": "Dosya açma",
  "settings.browser.security.section": "Güvenlik",
  "settings.browser.title": "Browser Use",
  "settings.closeToTrayGnomeHint":
    "GNOME'da bu özelliği etkinleştirmek için bir AppIndicator uzantısı yükleyip uygulamayı yeniden başlatın.",
  "settings.closeToTrayOnWindows": "Pencereyi kapatınca sistem tepsisine gizle",
  "settings.closeToTrayOnWindowsDescription":
    "Kapat düğmesi ve pencereyi kapatma kısayolu pencereyi gizler. Sistem tepsisindeki Çık seçeneği uygulamayı tamamen kapatır. Bu ayar Windows'ta varsayılan olarak açıktır. Linux'ta ise masaüstü ortamının sistem tepsisi sunup sunmadığına bağlıdır.",
  "settings.closeToTrayUnavailable":
    "Masaüstü ortamınızda sistem tepsisi bulunmadığından pencereyi kapatınca tepsiye gizleme seçeneği etkinleştirilemiyor.",
  "settings.commands.add": "Yeni",
  "settings.commands.addDescription":
    "Komut adını ve istemi girin, ardından listeye dönmek için kaydedin.",
  "settings.commands.addNew": "Yeni komut",
  "settings.commands.backToList": "Geri",
  "settings.commands.delete.description":
    '"{name}" komutunu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.',
  "settings.commands.delete.title": "Komutu sil",
  "settings.commands.description":
    "Quin Agent için .md komut dosyalarını yönetin. Sohbette /command-name yazarak komutları çağırabilirsiniz.",
  "settings.commands.edit": "Komutu düzenle",
  "settings.commands.editDescription":
    "Komutu düzenleyin ve listeye dönmek için kaydedin.",
  "settings.commands.empty": "Kullanıcı komutu yok",
  "settings.commands.form.argumentHint.label": "Argüman ipucu (isteğe bağlı)",
  "settings.commands.form.argumentHint.placeholder": "Örn. <file-path>",
  "settings.commands.form.description.label": "Açıklama (isteğe bağlı)",
  "settings.commands.form.description.placeholder":
    "Komut seçicide gösterilen kısa açıklama",
  "settings.commands.form.name.label": "Ad",
  "settings.commands.form.name.placeholder": "my-command",
  "settings.commands.form.prompt.label": "İstem",
  "settings.commands.form.prompt.placeholder":
    "Bu komut çağrıldığında gönderilecek istemi yazın...",
  "settings.commands.form.validation.nameCharacters":
    "Yalnızca harf, rakam, kısa çizgi ve alt çizgi kullanılabilir",
  "settings.commands.form.validation.nameLength":
    "Komut adı {min} ile {max} karakter arasında olmalıdır",
  "settings.commands.form.validation.promptRequired": "İstem gerekli",
  "settings.commands.group.local": "Kullanıcı komutları",
  "settings.commands.group.plugin": "Eklenti komutları",
  "settings.commands.import.action": "İçe aktar",
  "settings.commands.import.clearAll": "Tüm seçimleri kaldır",
  "settings.commands.import.collapseSource": "Komutları gizle",
  "settings.commands.import.deselectSource":
    "Bu kaynaktaki tüm komutların seçimini kaldır",
  "settings.commands.import.empty":
    "İçe aktarılabilecek komut bulunamadı. Harici ajanların komut dizinlerini kontrol edip yeniden tarayın.",
  "settings.commands.import.expandSource": "Komutları göster",
  "settings.commands.import.failed": "Başarısız",
  "settings.commands.import.finish": "Tamam",
  "settings.commands.import.imported": "İçe aktarıldı",
  "settings.commands.import.importing": "Komutlar Quin'a aktarılıyor",
  "settings.commands.import.itemCount": "{count} komut",
  "settings.commands.import.mode.copy": "Kopyala",
  "settings.commands.import.mode.copy.description":
    "Komut dosyasını Quin'a kopyalar. Harici ajanın dosyasında sonradan yapılan değişiklikler otomatik olarak eşitlenmez.",
  "settings.commands.import.mode.symlink": "Sembolik bağlantı",
  "settings.commands.import.mode.symlink.description":
    "Harici ajanın komut dosyasına sembolik bağlantı oluşturur. Quin kaynak dosyadaki değişiklikleri yansıtır, ancak komutun çalışması için kaynak yolunun erişilebilir kalması gerekir.",
  "settings.commands.import.modeHelp": "İçe aktarma yöntemi hakkında yardım",
  "settings.commands.import.modeLabel": "İçe aktarma yöntemi",
  "settings.commands.import.open": "Harici ajanlardan komutları içe aktar",
  "settings.commands.import.resultEmpty": "Komutlar için sonuç döndürülmedi.",
  "settings.commands.import.resultList": "Komut içe aktarma sonuçları",
  "settings.commands.import.scanning":
    "İçe aktarılabilecek komutlar taranıyor...",
  "settings.commands.import.scope.global": "Genel",
  "settings.commands.import.scope.project": "Proje",
  "settings.commands.import.scopeEmpty": "Bu kapsamda komut bulunamadı.",
  "settings.commands.import.scopeLabel": "Kapsam",
  "settings.commands.import.selectAll": "Tümünü seç",
  "settings.commands.import.selectSource": "Bu kaynaktaki tüm komutları seç",
  "settings.commands.import.selectionCount": "{selected}/{total} seçildi",
  "settings.commands.import.skipReason.sameNameExists": "Ad zaten kullanılıyor",
  "settings.commands.import.skipReason.targetExists": "Dosya zaten var",
  "settings.commands.import.skipped": "Atlandı",
  "settings.commands.import.start": "Seçili komutları içe aktar",
  "settings.commands.import.summary":
    "İçe aktarılabilecek {count} komut bulundu",
  "settings.commands.import.target.global": "Genel kapsama aktar",
  "settings.commands.import.target.project": "Projeye aktar",
  "settings.commands.import.targetLabel": "İçe aktarma hedefi",
  "settings.commands.import.title": "Harici ajan komutlarını içe aktar",
  "settings.commands.noDescription": "Açıklama yok",
  "settings.commands.openUserCommandsFolder":
    "Kullanıcı komutları klasörünü aç",
  "settings.commands.searchPlaceholder": "Komut ara...",
  "settings.commands.source.quinAgent": "Quin Work Ajanı",
  "settings.commands.sourceFilterLabel": "Kaynak filtresi",
  "settings.commands.title": "Komutlar",
  "settings.computerUse.composerEntry.description":
    "Bu ayar kapalıyken mesaj alanındaki düğme gizlenir.",
  "settings.computerUse.composerEntry.label":
    "Mesaj alanında Computer Use düğmesini göster",
  "settings.computerUse.composerEntry.requiresEnabled":
    "Bu düğmeyi mesaj alanında göstermek için önce Computer Use özelliğini etkinleştirin.",
  "settings.computerUse.composerEntry.saveFailed": "Kaydedilemedi: {error}",
  "settings.computerUse.disabledToast":
    "Computer Use devre dışı. Değişikliğin mevcut sohbetlerde geçerli olması için Quin'u yeniden başlatın.",
  "settings.computerUse.grants.count": "{count}",
  "settings.computerUse.grants.empty":
    "Henüz hiçbir uygulamaya izin verilmedi. Yazma işlemleri (tıklama/yazma) reddedilir; salt okunur işlemler (ekran görüntüsü, pencere listesi) çalışmaya devam eder.",
  "settings.computerUse.grants.hint":
    "Bu uygulamalar Computer Use tarafından işletilebilir (tıklama, yazma). İptal bir sonraki işlemde geçerli olur — yeniden başlatma gerekmez.",
  "settings.computerUse.grants.revoke": "İptal et",
  "settings.computerUse.grants.title": "İzin verilen uygulamalar",
  "settings.computerUse.pluginDisabledHint":
    "Computer Use eklentisi etkin değil. Computer Use özelliğini kullanmak için Eklentiler bölümünden eklentiyi etkinleştirin.",
  "settings.computerUse.sandboxBlocksProcess":
    "Geçerli sandbox düzeyi **katı** (süreç yok dahil): yeni uygulama başlatma doğrudan reddedilir.",
  "settings.computerUse.sandboxBlocksWrites":
    "Geçerli sandbox düzeyi **salt okunur** içeriyor: Computer Use yazma işlemleri (tıklama, yazma) izinli uygulamalar için bile doğrudan reddedilir. Düzey oturum düzeyinde sert bir sınırdır ve izin tablosu bunu geçersiz kılamaz.",
  "settings.computerUse.title": "Computer Use",
  "settings.computerUse.toggleDescription":
    "Bu ayarı açtığınızda Computer Use, MCP sunucusu ve becerileriyle birlikte etkinleşir.",
  "settings.computerUse.toggleLabel": "Computer Use özelliğini etkinleştir",
  "settings.computerUse.unsupported.badge": "Bu ortamda kullanılamıyor",
  "settings.computerUse.unsupported.group":
    "Kullanılamayan yerleşik yetenekler",
  "settings.computerUse.unsupported.linuxDescription":
    "Computer Use henüz Linux masaüstü ortamlarında desteklenmiyor. Yerel bir macOS veya Windows çalışma alanına geçin.",
  "settings.computerUse.unsupported.remoteDescription":
    "Computer Use henüz SSH, WSL, Docker veya diğer uzak ortamlarda desteklenmiyor. Yerel bir macOS veya Windows çalışma alanına geçin.",
  "settings.computerUse.unsupported.title":
    "Computer Use bu ortamda kullanılamıyor",
  "settings.create.action": "Yeni",
  "settings.darkTheme": "Koyu kod teması",
  "settings.darkThemeDescription":
    "Koyu renkli arayüzde kodu vurgulamak için kullanılan tema.",
  "settings.dataBaseDir": "Veri depolama yolu",
  "settings.dataBaseDirBrowse": "Klasör seç",
  "settings.dataBaseDirCopyFailed":
    "Veriler kopyalanamadı. Yol değiştirilmedi.",
  "settings.dataBaseDirCopying":
    "Veriler kopyalanıyor, lütfen uygulamayı kapatmayın...",
  "settings.dataBaseDirDescription":
    "Uygulama verilerinin kök dizinidir. Varsayılan olarak kullanıcının ev dizini kullanılır. Mevcut veriler yeni konuma kopyalanır. Yolun sonundaki .quin/v2 değiştirilemez.",
  "settings.dataBaseDirForbiddenInstallDir":
    "Windows'ta Quin kurulum klasörü veri dizini olarak kullanılamaz. Uygulamanın kurulum dizini dışında bir klasör seçin.",
  "settings.dataBaseDirMigrationCorrupt":
    "Veritabanı bütünlük denetimi başarısız oldu. Yol ve orijinal dosyalar değiştirilmedi.",
  "settings.dataBaseDirMigrationSymlink":
    "Kaynak veri dizini sembolik bağlantı içeriyor. Yol değiştirilmedi. Taşımak istediğiniz bağlantıları gerçek dosya veya klasörlerle değiştirip yeniden deneyin.",
  "settings.dataBaseDirMigrationUnverified":
    "Taşıma doğrulanamadı. Yol değiştirilmedi. Orijinal dosyaları koruyup denetledikten sonra yeniden deneyin veya başka bir klasör seçin.",
  "settings.dataBaseDirPlaceholder": "Varsayılan: kullanıcının ev dizini",
  "settings.dataBaseDirRestartRequired":
    "Veriler kaydedildi. Değişikliği uygulamak için uygulamayı yeniden başlatın.",
  "settings.dataBaseDirSave": "Kaydet",
  "settings.dataImport.title": "Veri içe aktarma",
  "settings.desktopChromiumHardwareAcceleration":
    "Chrome donanım hızlandırması",
  "settings.desktopChromiumHardwareAccelerationDescription":
    "Bazı grafik işlemcilerinin veya sürücülerin neden olduğu boş pencere, çökme ya da görüntüleme sorunlarını önlemek için bu ayarı kapatın. Değişikliği uygulamak için uygulamayı yeniden başlatın.",
  "settings.desktopChromiumHardwareAccelerationSavedHint":
    "Chrome donanım hızlandırma ayarı kaydedildi. Değişikliği uygulamak için uygulamayı yeniden başlatın.",
  "settings.desktopPet.description":
    "Görev ilerlemesini ve bekleyen onayları göstermek için maskotu masaüstünde tutun.",
  "settings.desktopPet.show": "Masaüstü maskotunu göster",
  "settings.desktopPet.showDescription":
    "Maskot penceresini ve görev açılır penceresini gizlemek için kapatın. Buradan istediğiniz zaman yeniden açabilirsiniz.",
  "settings.desktopPet.size": "Boyut",
  "settings.desktopPet.sizeDescription":
    "Yalnızca yüzen maskotun boyutunu ayarlar; dinamik ada etkilenmez.",
  "settings.desktopPet.sizeValue": "%{value}",
  "settings.desktopPet.title": "Masaüstü Maskotu",
  "settings.desktopPet.unavailable":
    "Masaüstü maskotu bu oturumda kullanılamıyor. Yeniden denemek için uygulamayı yeniden başlatın.",
  "settings.desktopPet.walkEnabled": "Maskot dolaşsın",
  "settings.desktopPet.walkEnabledDescription":
    "Kapalıyken maskot bulunduğu yerde kalır ve kendi başına dolaşmaz.",
  "settings.dynamicWorkflow": "Dinamik iş akışları",
  "settings.dynamicWorkflow.defaultTag": "Varsayılan",
  "settings.dynamicWorkflow.option.alwaysOn": "Her zaman açık",
  "settings.dynamicWorkflow.option.alwaysOn.description":
    "/workflow yazabilirsiniz. Model de isteğiniz gerektirdiğinde kendiliğinden bir iş akışı başlatabilir.",
  "settings.dynamicWorkflow.option.disabled": "Kapalı",
  "settings.dynamicWorkflow.option.disabled.description":
    "İş akışlarını kapatır. Model yeni iş akışı başlatamaz ve Otomasyonlar sayfasındaki İş akışları sekmesi gizlenir. Sohbetlerinizdeki mevcut iş akışlarını okumaya devam edebilirsiniz.",
  "settings.dynamicWorkflow.option.onDemand": "Komutla",
  "settings.dynamicWorkflow.option.onDemand.description":
    "Model yalnızca /workflow yazdığınızda bir iş akışı başlatır.",
  "settings.dynamicWorkflow.saveError": "Dinamik iş akışı ayarı kaydedilemedi",
  "settings.dynamicWorkflowDescription":
    "Modelin karmaşık görevleri üstlenip nitelikli sonuçlar sunabilmesi için paralel çalışan çok sayıda alt ajanı koordine etmesine izin verir.",
  "settings.embeddedBrowserAllowInsecureCertificates":
    "Sertifika hatalarını yok say",
  "settings.embeddedBrowserAllowInsecureCertificatesDescription":
    "Bu ayar etkinleştirildiğinde yerleşik tarayıcı HTTPS sertifikalarını doğrulamayı bırakır. Ayar yalnızca yerleşik tarayıcıyı etkiler. Değişikliğin uygulanması için uygulamayı yeniden başlatın.",
  "settings.embeddedBrowserAllowInsecureCertificatesSavedHint":
    "Sertifika ayarı kaydedildi. Değişikliğin uygulanması için uygulamayı yeniden başlatın.",
  "settings.evolution.after": "Uygulandıktan sonra",
  "settings.evolution.applicationsTitle": "Uygulanan değişiklikler",
  "settings.evolution.applied":
    "{path} uygulandı (yeniden oynatma kararı: {verdict})",
  "settings.evolution.apply": "Uygula",
  "settings.evolution.autoCycleInterval": "Otomatik evrim aralığı (saat)",
  "settings.evolution.autoCycleIntervalDescription":
    "Zamanı geldiğinde sinyaller → adaylar → öneri üretimi otomatik çalışır; varsayılan haftalık (168). Kapatmak için 0 yapın. Öneriler onayınızı bekler — yeniden oynatma doğrulaması uygulama anında yapılır ve varlıklar asla otomatik değiştirilmez.",
  "settings.evolution.before": "Geçerli içerik",
  "settings.evolution.beforeMissing": "(hedef dosya yok; oluşturulacak)",
  "settings.evolution.description":
    "Öneriler, yeniden oynatma kanıtları ve uygulama kayıtları çalışma alanının .evolution dizininde tutulur. Her uygulamadan önce bir yeniden oynatma çalışır; bozulmuş veya sonuçsuz karar varsayılan olarak reddedilir.",
  "settings.evolution.empty":
    "Bu çalışma alanında henüz incelenecek öneri yok.",
  "settings.evolution.forceApply": "Yine de uygula (kaydedilir)",
  "settings.evolution.loading": "Yükleniyor…",
  "settings.evolution.proposalsTitle": "İnceleme bekleyen öneriler",
  "settings.evolution.refresh": "Yenile",
  "settings.evolution.refused": "Uygulama reddedildi: {reason}",
  "settings.evolution.replayMissing": "yeniden oynatma: doğrulanmadı",
  "settings.evolution.replayVerdict": "yeniden oynatma: {verdict}",
  "settings.evolution.revert": "Geri al",
  "settings.evolution.reverted": "{path} geri alındı",
  "settings.evolution.runsTitle": "Son evrim döngüleri",
  "settings.evolution.title": "Evrim",
  "settings.evolution.unavailable":
    "Bu ana bilgisayar evrim hizmetini sunmuyor (yerel masaüstü ana bilgisayarı gerekir).",
  "settings.evolution.workspaceLabel": "Çalışma alanı yolu",
  "settings.evolution.workspacePlaceholder":
    "İncelenecek çalışma alanının tam yolu",
  "settings.fontSize": "Kod yazı tipi boyutu",
  "settings.fontSizeDescription":
    "Kod blokları, dosya önizlemeleri ve fark görünümleri için varsayılan yazı tipi boyutunu ayarlayın.",
  "settings.fontSmoothing": "Yazı tipi yumuşatma",
  "settings.fontSmoothingDescription":
    "Gri tonlamalı yumuşatma kullanın. Yazılar daha ince görünebilir. Sonuç ekrana göre değişir.",
  "settings.hooks.add": "Yeni kanca",
  "settings.hooks.advanced": "Gelişmiş",
  "settings.hooks.args": "Argümanlar",
  "settings.hooks.argsHint": "Her satıra bir argv argümanı girin.",
  "settings.hooks.argsPlaceholder": "Her satıra bir argv argümanı",
  "settings.hooks.async": "Arka planda çalıştır",
  "settings.hooks.backToList": "Geri",
  "settings.hooks.command": "Komut",
  "settings.hooks.commandPlaceholder": "Örn. echo 'Hello from hook'",
  "settings.hooks.customJson": "Özel alanlar (JSON)",
  "settings.hooks.customJsonObjectError":
    "Özel alanlar bir JSON nesnesi olmalıdır.",
  "settings.hooks.customJsonParseError":
    "Özel alanların JSON içeriği ayrıştırılamadı.",
  "settings.hooks.delete": "Kancayı sil",
  "settings.hooks.deleteDescription": "{event} kancası silinsin mi?",
  "settings.hooks.description":
    "Belirli olaylarda komutları otomatik olarak çalıştırmak için görev yaşam döngüsü kancalarını yönetin.",
  "settings.hooks.disabled": "Devre dışı",
  "settings.hooks.edit": "Kancayı düzenle",
  "settings.hooks.empty": "Yapılandırılmış kanca yok",
  "settings.hooks.enabled": "Etkin",
  "settings.hooks.event": "Olay",
  "settings.hooks.group.compatibility": "İçe aktarılabilecek kancalar",
  "settings.hooks.group.configured": "Yapılandırılmış kancalar",
  "settings.hooks.group.installed": "Yüklü",
  "settings.hooks.group.legacy": "Eski sürüm",
  "settings.hooks.group.plugins": "Eklenti kancaları",
  "settings.hooks.import": "İçe aktar",
  "settings.hooks.imported": "Kanca içe aktarıldı",
  "settings.hooks.matchAll": "Tümüyle eşleştir",
  "settings.hooks.matcher": "Eşleştirici",
  "settings.hooks.matcherHint":
    "Bu olayın tüm girdilerini eşleştirmek için boş bırakın.",
  "settings.hooks.matcherPlaceholder": "Örn. Write, Edit, Bash",
  "settings.hooks.plugin.authorize": "Hook'ları yetkilendir",
  "settings.hooks.plugin.authorized":
    "Bu eklentinin hook'ları çalışma izni aldı",
  "settings.hooks.plugin.remoteReadOnly":
    "Eklenti hook yetkilendirmesi yalnızca masaüstünde verilebilir",
  "settings.hooks.plugin.revoke": "Yetkiyi kaldır",
  "settings.hooks.plugin.revoked":
    "Bu eklentinin hook yetkisi kaldırıldı (resmi eklentiler de durur)",
  "settings.hooks.plugin.trustFailed":
    "Yetki yazılamadı; kullanıcı yapılandırma dosyasına yazma iznini denetleyin",
  "settings.hooks.plugin.trustFailedRemote":
    "Eklenti hook yetkilendirmesi yalnızca masaüstünde verilebilir. Lütfen orada yetkilendirin.",
  "settings.hooks.plugin.trustRequired": "Yetkisiz",
  "settings.hooks.plugin.trustRequiredRemote":
    "Masaüstü yetkilendirmesi bekleniyor",
  "settings.hooks.plugin.trustedRemote": "Yetkili",
  "settings.hooks.review.notice":
    "Kancalar korumalı alan dışında çalışabilir. Bu nedenle yakın zamanda yüklenen veya değiştirilen tüm kancaları gözden geçirin.",
  "settings.hooks.review.reason.blocked_by_policy": "İlke gereği engellendi",
  "settings.hooks.review.reason.bundle_changed":
    "Kanca yapılandırması değişti. Yeniden inceleme gerekli",
  "settings.hooks.review.reason.config_rebuild_failed":
    "Kanca yapılandırması yeniden oluşturulamadı",
  "settings.hooks.review.reason.config_unreadable":
    "Kanca yapılandırması okunamadı",
  "settings.hooks.review.reason.config_write_failed":
    "Kanca yapılandırması yazılamadı",
  "settings.hooks.review.reason.host_unavailable":
    "Bu bağlantı üzerinden bu kanca incelenemiyor",
  "settings.hooks.review.reason.interaction_timeout":
    "İnceleme zaman aşımına uğradı",
  "settings.hooks.review.reason.policy_requires_pretrust":
    "İlke, kancanın önceden güvenilir olarak işaretlenmesini gerektiriyor",
  "settings.hooks.review.reason.rejected": "İstek reddedildi",
  "settings.hooks.review.reason.review_superseded":
    "İnceleme güncellendi. Lütfen yeniden onaylayın",
  "settings.hooks.review.reason.snapshot_mismatch":
    "Kanca yapılandırması değişti. Yeniden inceleme gerekli",
  "settings.hooks.review.reason.trust_store_corrupt":
    "Güven deposu bozulmuş. Yeniden inceleme gerekli",
  "settings.hooks.review.scriptUnavailable": "Betik bulunamadı veya okunamıyor",
  "settings.hooks.review.trust": "Güven",
  "settings.hooks.review.unavailable":
    "Bu bağlantı üzerinden bu kanca güvenilir olarak işaretlenemiyor.",
  "settings.hooks.review.worktreeNotice":
    "Güven kararı {path} kaynak deposu ve bu deponun çalışma ağaçları için geçerlidir",
  "settings.hooks.scopeUnknown": "Kapsam bilinmiyor",
  "settings.hooks.searchEmpty": "Aramanızla eşleşen kanca yok.",
  "settings.hooks.searchPlaceholder": "Kanca ara...",
  "settings.hooks.sessionSnapshot":
    "Kanca değişiklikleri yeni oturumlarda geçerli olur.",
  "settings.hooks.shell": "Kabuk",
  "settings.hooks.shellPlaceholder": "Sistem varsayılanı",
  "settings.hooks.statusMessage": "Durum iletisi",
  "settings.hooks.statusMessagePlaceholder":
    "Örn. Çalışma alanı kontrol ediliyor",
  "settings.hooks.timeout": "Zaman aşımı (saniye)",
  "settings.hooks.timeoutHint": "Saniye cinsinden zaman aşımı",
  "settings.hooks.title": "Kancalar",
  "settings.hooks.type": "Çalıştırıcı",
  "settings.hooks.type.command": "Kabuk komutu",
  "settings.hooks.type.process": "Süreç",
  "settings.hostFacts.copies":
    "{count} kopya, toplam {humanBytes}, {staleCount} eski",
  "settings.hostFacts.copiesEmpty":
    "Henüz sandbox çalışma alanı kopyası yok (OS sandbox'ını açıp bir oturum çalıştırdığınızda görünürler)",
  "settings.hostFacts.copiesLabel": "Sandbox çalışma alanı kopyaları",
  "settings.hostFacts.description":
    "Bunlar bu makineye ait olgulardır (ajan tarafından diske yazılır). Bu sayfa yalnızca okur; uzak çalışma alanları ve web istemcisi bunları göremez.",
  "settings.hostFacts.imageWorkflowLabel": "Görsel iş akışı şablonu",
  "settings.hostFacts.title": "Bu makine",
  "settings.hostFacts.videoWorkflowLabel": "Video iş akışı şablonu (deneysel)",
  "settings.hostFacts.workflowHowTo":
    "Yerel görsel üretimi bir adım daha gerektirir: iş akışını ComfyUI'den «Save (API Format)» ile dışa aktarın ve yukarıdaki yola bırakın (yeniden başlatma gerekmez).",
  "settings.hostFacts.workflowMissing": "Eksik: {path}",
  "settings.hostFacts.workflowPresent": "Yerinde: {path}",
  "settings.httpProxy": "HTTP proxy",
  "settings.httpProxyCaCertPath": "Özel sertifika",
  "settings.httpProxyCaCertPathDescription":
    "İsteğe bağlıdır. Bir PEM kök sertifikasının yolunu belirtirseniz bu yol modellere, MCP'ye, komut araçlarına ve uzantılara NODE_EXTRA_CA_CERTS olarak aktarılır. Görüntüleme katmanı da sertifika doğrulamasında bu kök sertifikaya güvenir. Değişikliği uygulamak için uygulamayı yeniden başlatın.",
  "settings.httpProxyCaCertPathPlaceholder":
    "Ör. /Users/name/certs/root-ca.pem",
  "settings.httpProxyDescription":
    "Modellerin, MCP'nin, komut araçlarının, uzantıların ve uygulamanın görüntüleme katmanının giden trafiği bu proxy üzerinden yönlendirilir. Sistem ortam değişkenleri okunmaz. Alanı boş bırakırsanız bu bağlantılar doğrudan kurulur, yerleşik tarayıcı ise sistemin proxy ayarlarını kullanır. Değişikliği uygulamak için uygulamayı yeniden başlatın. Uzantılar için komut merkezinden “Uzantıları yeniden yükle” komutunu da çalıştırabilirsiniz.",
  "settings.httpProxyNoProxy": "Proxy dışında tutulan adresler",
  "settings.httpProxyNoProxyDescription":
    "Bu ana makinelerle eşleşen istekler HTTP proxy üzerinden geçmeden doğrudan bağlanır. Kuralları virgülle ayırın. Değişikliği uygulamak için uygulamayı yeniden başlatın.",
  "settings.httpProxyNoProxyPlaceholder":
    "Ör. localhost,127.0.0.1,::1,.example.com,*.corp.com",
  "settings.httpProxyPlaceholder":
    "Boş bırakırsanız yerleşik tarayıcı sistem proxy ayarlarını kullanır. Örnek adres: http://127.0.0.1:7890",
  "settings.httpProxySavedHint":
    "Ağ proxy ayarları kaydedildi. Ayarları uygulamak için uygulamayı yeniden başlatın.",
  "settings.identity.addressStyle": "Hitap tarzı",
  "settings.identity.addressStyle.brief": "Kısa",
  "settings.identity.addressStyle.casual": "Rahat",
  "settings.identity.addressStyle.formal": "Resmi",
  "settings.identity.addressStyleHint":
    "USER.md dosyasına addressStyle olarak yazılır.",
  "settings.identity.addressStyleNone": "İlişkiye göre",
  "settings.identity.addressUnset": "ayarlanmadı — hiçbiri uydurulmaz",
  "settings.identity.assistantName": "Asistan adı",
  "settings.identity.assistantNameHint":
    "IDENTITY.md dosyasına name olarak yazılır. Boş bırakılırsa yerleşik Quin adı kullanılır.",
  "settings.identity.assistantNamePlaceholder": "ör. Quin",
  "settings.identity.behavior.clampedItem": "{knob}: {from} → {to}",
  "settings.identity.behavior.clampedTitle": "Sınırlandı",
  "settings.identity.behavior.description":
    "SOUL.md dosyasındaki behavior alanından okunur. Önce yürürlükteki ayarlar, ardından sınırlandırılan veya bırakılanlar listelenir — güvenlik politikası pazarlık konusu değildir.",
  "settings.identity.behavior.droppedReason.hard_bottom_line": "aşılamaz sınır",
  "settings.identity.behavior.droppedReason.invalid_value": "geçersiz değer",
  "settings.identity.behavior.droppedReason.unauthorized_tool": "yetkisiz araç",
  "settings.identity.behavior.droppedReason.unknown_knob": "bilinmeyen ayar",
  "settings.identity.behavior.droppedTitle":
    "Bırakıldı (güvenli veya geçerli değil — yürürlükte değil)",
  "settings.identity.behavior.empty":
    "Persona hiçbir davranış ayarı tanımlamıyor.",
  "settings.identity.behavior.knob.askBeforeNonDestructiveEdit":
    "Yıkıcı olmayan düzenlemelerden önce sor",
  "settings.identity.behavior.knob.autoRunTests": "Testleri otomatik çalıştır",
  "settings.identity.behavior.knob.languageStyle": "İfade tercihi",
  "settings.identity.behavior.knob.optionsCount": "Seçenek sayısı",
  "settings.identity.behavior.knob.planFirst": "Önce planla",
  "settings.identity.behavior.knob.preferredToolOrder": "Araç sırası",
  "settings.identity.behavior.knob.proactiveness": "İnsiyatif düzeyi",
  "settings.identity.behavior.knob.verbosity": "Ayrıntı düzeyi",
  "settings.identity.behavior.title": "Personanın beyan ettiği davranış",
  "settings.identity.description":
    "Bunlar kimlik dosyalarıdır (~/.quin/identity/*.md): asistanın adı, size nasıl hitap ettiği, personasi ve çalışma ilişkiniz. Herhangi bir düzenleyiciyle değiştirin — değişiklikler hemen geçerli olur; ayarlarda açıkça belirtilen değerler önceliklidir.",
  "settings.identity.directory": "Kimlik dizini",
  "settings.identity.directoryHint":
    "Üç dosya da burada durur ve doğrudan düzenlenebilir.",
  "settings.identity.dirtyHint": "Kaydedilmemiş değişiklikler",
  "settings.identity.effective": "Şu anda yürürlükte",
  "settings.identity.effectiveHint":
    "Ad ve hitap biçimi her alan için ayarlar > kimlik dosyaları > varsayılan sırasıyla çözülür; bu yüzden dosyadaki değer her zaman yürürlükteki değer olmayabilir.",
  "settings.identity.effectiveValue":
    "{name} (kaynak: {source}) · hitap: {address}",
  "settings.identity.export": "Dışa aktar",
  "settings.identity.exportDone":
    "{count} dosya {directory} konumuna aktarıldı",
  "settings.identity.externalChanged":
    "Kimlik dosyaları diskte değişti. Kaydedilmemiş düzenlemeler korunuyor — hazır olduğunuzda yeniden yükleyin.",
  "settings.identity.import": "İçe aktar",
  "settings.identity.importConfirm":
    "{directory} konumundan içe aktarmak mevcut dosyaların yerine geçer (orada olmayan dosyalar atlanır). Devam edilsin mi?",
  "settings.identity.importDone": "Kimlik dosyaları içe aktarıldı",
  "settings.identity.loading": "Kimlik dosyaları yükleniyor…",
  "settings.identity.localOnly": "Bu ana makine kimlik ayarlarını sunmuyor",
  "settings.identity.openDirectory": "Klasörü aç",
  "settings.identity.outputStyle": "Eklenti personası",
  "settings.identity.outputStyle.dangling":
    "Seçili personayı sağlayan eklenti artık yok (kaldırılmış veya adı değişmiş), bu yüzden kimlik dosyaları geçerli.",
  "settings.identity.outputStyle.followSoul":
    "Kimlik dosyalarını izle (SOUL.md)",
  "settings.identity.outputStyleHint":
    "Bir eklentinin sağladığı personayı seçmek kimlik dosyalarındaki SOUL.md dosyasından üstündür (oturuma özel açık bir stil yine de kazanır). {count} kullanılabilir.",
  "settings.identity.relationship": "Çalışma ilişkisi",
  "settings.identity.relationship.client": "Müşteri",
  "settings.identity.relationship.colleague": "İş arkadaşı",
  "settings.identity.relationship.lead": "Raporlama hattı",
  "settings.identity.relationship.mentor": "Mentor",
  "settings.identity.relationship.partner": "Ortak",
  "settings.identity.relationshipHint":
    "USER.md dosyasına relationship olarak yazılır; varsayılan bir ton ve hitap tarzı sağlar.",
  "settings.identity.relationshipNone": "Belirtilmedi",
  "settings.identity.reload": "Yeniden yükle",
  "settings.identity.save": "Kimlik dosyalarına kaydet",
  "settings.identity.saved": "Kaydedildi",
  "settings.identity.saving": "Kaydediliyor…",
  "settings.identity.scan.hint":
    "Bunlar yalnızca uyarıdır ve kaydetmeyi asla engellemez: persona davranışı şekillendirebilir, ancak güvenlik politikası yapılandırılmış alanları okur, asla metni değil.",
  "settings.identity.scan.item": "{source} satır {line} · {label}: {excerpt}",
  "settings.identity.scan.title": "Göz atmaya değer persona metni",
  "settings.identity.settingsOverride": "Ayarlarda açık değerler var",
  "settings.identity.settingsOverrideHint":
    "Yukarıdaki bölümde girilen ad veya hitap biçimi, kimlik dosyalarındaki aynı alanı geçersiz kılar. Yalnızca dosyalara güvenmek için o bölümü temizleyin.",
  "settings.identity.soulName": "Persona adı",
  "settings.identity.soulNameHint":
    "SOUL.md dosyasına name olarak yazılır; aynı zamanda çıktı stilinin adıdır.",
  "settings.identity.soulNamePlaceholder": "ör. Derin odak",
  "settings.identity.soulPrompt": "Persona metni",
  "settings.identity.soulPromptHint":
    "SOUL.md gövdesine yazılır ve çıktı stili olarak enjekte edilir: ton, üslup, çalışma biçimi.",
  "settings.identity.soulPromptPlaceholder":
    "ör. Nezaket sözlerini atlayıp doğrudan sonuçla başla; tahmin etmek yerine sor.",
  "settings.identity.source.default": "varsayılan",
  "settings.identity.source.file": "kimlik dosyası",
  "settings.identity.source.setting": "ayarlar",
  "settings.identity.source.unset": "ayarlanmadı",
  "settings.identity.title": "Ad ve kimlik",
  "settings.identity.userAddress": "Size nasıl hitap ettiği",
  "settings.identity.userAddressHint":
    "USER.md dosyasına address olarak yazılır. Boş olması hiçbir hitap biçiminin kullanılmadığı anlamına gelir — hiçbiri uydurulmaz.",
  "settings.identity.userAddressPlaceholder": "ör. patron",
  "settings.imageSafety.classifierUrl": "İnceleme hizmeti URL'si",
  "settings.imageSafety.classifierUrlHint":
    "Bu URL'ye { imageBase64, mimeType } ile POST yapın ve { blocked, reason?, score? } yanıtı bekleyin. Herhangi bir yerel hizmet bu biçime yaklaşık yirmi satırda uyum sağlayabilir.",
  "settings.imageSafety.classifierUrlMissing":
    "URL olmadan açık: üretim doğrudan reddedilir (denetlenmeden hiçbir şey üretilmez).",
  "settings.imageSafety.description":
    "Yerel görsel üretimi hiçbir üst akış denetiminden geçmez, dolayısıyla bu makine yerel bir güvenlik ağıdır. Değerlendirme, işaret ettiğiniz yerel inceleme hizmetine devredilir — Quin Work yalnızca ne zaman çağıracağına karar verir ve çağıramadığında üretmeyi reddeder. Anahtar sözcük listesi türü denetimler yerleşik değildir.",
  "settings.imageSafety.enabled": "İçerik filtresini etkinleştir",
  "settings.imageSafety.enabledHint":
    "Üretilen her görsel kaydedilmeden önce inceleme hizmetine gönderilir; herhangi biri engellenirse bu çalıştırmadan hiçbir şey kaydedilmez.",
  "settings.imageSafety.save": "Kaydet",
  "settings.imageSafety.saved": "Kaydedildi",
  "settings.imageSafety.threshold": "Engelleme eşiği",
  "settings.imageSafety.thresholdHint":
    "0–1, varsayılan 0,5. Yalnızca hizmet bir puan döndürdüğünde kullanılır (açık blocked bayrağı önceliklidir). Varsayılan için boş bırakın.",
  "settings.imageSafety.title": "Üretilen içerik filtresi",
  "settings.integratedTerminalShell": "Tümleşik terminal kabuğu",
  "settings.integratedTerminalShell.auto": "Otomatik",
  "settings.integratedTerminalShellDescription":
    "Yeni oturumlarda ve uygulama yeniden başlatıldığında geri yüklenen oturumlarda kullanılır. Etkin oturumlar mevcut kabuklarını korur. Windows’ta Bash bu kabuğu kullanır. Otomatik seçenekte önce Git Bash, ardından cmd.exe denenir.",
  "settings.interfaceMode": "Arayüz modu",
  "settings.interfaceMode.coding": "Kodlama modu",
  "settings.interfaceMode.description":
    "Ofis modu özetlere ve sonuçlara odaklanır. Kodlama modu komutları, çıktıları ve kod değişikliklerini gösterir.",
  "settings.interfaceMode.office": "Ofis modu",
  "settings.keepAwakeWhileRunning": "Bilgisayarı uyanık tut",
  "settings.keepAwakeWhileRunningDescription":
    "Sistem boştayken uykuya geçmesini önler. Bilgisayarı elle veya kapağını kapatarak yine uykuya alabilirsiniz. Yalnızca masaüstü uygulamasında geçerlidir.",
  "settings.legacyImport.conflict.merge":
    "Birleştir: eksikleri doldur, mevcut veriyi koru",
  "settings.legacyImport.conflict.overwrite":
    "Üzerine yaz: mevcut veriyi kaynakla değiştir",
  "settings.legacyImport.conflict.skip": "Atla ve bildir (varsayılan)",
  "settings.legacyImport.conflictLabel": "Aynı veri zaten varsa",
  "settings.legacyImport.credentialsHint":
    "Varsayılan olarak atlanır. Eski kimlik bilgileri geçersiz olabilir; büyük olasılıkla yeniden oturum açmanız gerekir.",
  "settings.legacyImport.credentialsLabel": "Kimlik bilgilerini de içe aktar",
  "settings.legacyImport.description":
    "Önceki sürümün veri dizininden oturumları, görev dizinini, skill'leri, iş akışlarını ve anıları geçerli dizine kopyalar. Kaynak dizin yalnızca okunur, asla değiştirilmez.",
  "settings.legacyImport.errorTitle": "İçe aktarma başarısız",
  "settings.legacyImport.inspect": "Denetle",
  "settings.legacyImport.preview": "Önizle",
  "settings.legacyImport.reportCounts":
    "içe aktarılan {copied}, atlanan {skipped}, başarısız {failed}",
  "settings.legacyImport.reportSnapshot":
    "Geri alma anlık görüntüsü: {snapshot}",
  "settings.legacyImport.reportTitle": "İçe aktarma tamamlandı",
  "settings.legacyImport.reportTitleDryRun":
    "Önizleme sonucu (hiçbir şey yazılmadı)",
  "settings.legacyImport.rollback": "İçe aktarma öncesine geri dön",
  "settings.legacyImport.rollbackConfirmDescription":
    "Bu, {target} dizinini içe aktarmadan önce alınan anlık görüntüyle değiştirir. O zamandan beri yazılan her şey kaybolur ve işlem geri alınamaz.",
  "settings.legacyImport.rollbackConfirmTitle":
    "Geçerli veri anlık görüntüyle değiştirilsin mi?",
  "settings.legacyImport.rollbackDone":
    "Anlık görüntüden geri alındı: {target}",
  "settings.legacyImport.sourceLabel": "Kaynak veri dizini",
  "settings.legacyImport.sourcePlaceholder": "Eski veri dizininin tam yolu",
  "settings.legacyImport.start": "İçe aktarmayı başlat",
  "settings.legacyImport.targetHint": "Şuraya aktarılacak: {target}",
  "settings.legacyImport.title": "Verileri önceki sürümden içe aktar",
  "settings.legacyImport.unsupportedTitle": "Kaynak dizin kullanılamıyor",
  "settings.lightTheme": "Açık renkli kod teması",
  "settings.lightThemeDescription":
    "Açık renkli arayüzde kodu vurgulamak için kullanılan tema.",
  "settings.locale": "Dil",
  "settings.locale.en-US": "İngilizce",
  "settings.locale.system": "Sistem varsayılanı",
  "settings.locale.zh-CN": "Basitleştirilmiş Çince",
  "settings.localeDescription": "Uygulama arayüzünün dilini seçin.",
  "settings.mcp.create.open": "MCP sunucusu ekle",
  "settings.mcp.deleteConfirmAction": "Sunucuyu sil",
  "settings.mcp.deleteConfirmDescription":
    "Bu işlem geri alınamaz. Sunucu yapılandırması dosyadan kaldırılacak.",
  "settings.mcp.deleteConfirmTitle": "“{name}” adlı MCP sunucusu silinsin mi?",
  "settings.mcp.description":
    "Quin Agent tarafından kullanılan MCP sunucu yapılandırmalarını yönetin.",
  "settings.mcp.emptyDescription":
    "Ajana ek yetenekler kazandırmak için bir MCP sunucusu ekleyin.",
  "settings.mcp.emptyTitle": "Henüz MCP sunucusu yok",
  "settings.mcp.failure.adviceTitle": "Önerilen adımlar",
  "settings.mcp.failure.coding_plan_required":
    "Bu hesapta Coding Plan yok. Bu MCP sunucusunu kullanmak için bir Coding Plan satın alın veya yapılandırın.",
  "settings.mcp.failure.config_invalid":
    "MCP yapılandırması geçersiz. Sunucu ayarlarını kontrol edin.",
  "settings.mcp.failure.connection_failed":
    "MCP sunucusuna bağlanılamadı. Daha sonra tekrar deneyin.",
  "settings.mcp.failure.connection_timeout":
    "MCP sunucusuna bağlantı zaman aşımına uğradı. Daha sonra tekrar deneyin.",
  "settings.mcp.failure.errorDetails": "Hata ayrıntıları",
  "settings.mcp.failure.network_unreachable":
    "MCP sunucusuna bağlanılamıyor. Ağı, proxy'yi ve sunucu URL'sini kontrol edin.",
  "settings.mcp.failure.not_authenticated":
    "Oturum açmadınız. Bu MCP sunucusunu kullanmak için Quin'da oturum açın.",
  "settings.mcp.failure.oauth_authorization_failed":
    "MCP yetkilendirmesi tamamlanmadı veya zaman aşımına uğradı. Yeniden yetkilendirin.",
  "settings.mcp.failure.official_origin_untrusted":
    "MCP sunucusunun URL'si güvenlik denetiminden geçemedi. Bağlantı engellendi.",
  "settings.mcp.failure.process_start_failed": "MCP işlemi başlatılamadı.",
  "settings.mcp.failure.protocol_error":
    "MCP protokol isteği başarısız oldu. İstemci ve sunucu uyumsuz olabilir.",
  "settings.mcp.failure.protocol_negotiation_failed":
    "MCP protokolü üzerinde anlaşma sağlanamadı. Sunucu sürümü uyumsuz olabilir. Sunucu ayarlarını düzenleyip “Protokol sürümü” seçeneğini “Eski sürümlerle uyumluluk” olarak değiştirmeyi deneyin.",
  "settings.mcp.failure.rate_limited":
    "Çok fazla MCP isteği gönderildi. Daha sonra tekrar deneyin.",
  "settings.mcp.failure.runtime_unavailable":
    "MCP çalışma zamanı ortamı kullanılamıyor. Eklentiyi ve yerel bağımlılıkları kontrol edin.",
  "settings.mcp.failure.server_internal_error":
    "MCP hizmetinde bir iç hata oluştu. Daha sonra tekrar deneyin.",
  "settings.mcp.failure.server_not_found":
    "MCP sunucusu bulunamadı. Eklentiyi veya sunucu yapılandırmasını kontrol edin.",
  "settings.mcp.failure.server_unavailable":
    "MCP hizmeti geçici olarak kullanılamıyor. Daha sonra tekrar deneyin.",
  "settings.mcp.failure.status_unavailable":
    "MCP durumu alınamıyor. Durumu yenileyin veya ajanı yeniden başlatın.",
  "settings.mcp.failure.technicalDetails": "Ayrıntılar",
  "settings.mcp.failure.tool_list_failed":
    "MCP sunucusuna bağlanıldı ancak araç listesi alınamadı.",
  "settings.mcp.failure.unexpected_disconnect":
    "MCP bağlantısı beklenmedik şekilde kapandı.",
  "settings.mcp.failureAdvice.config_invalid":
    "MCP komutunu, argümanları, sunucu adresini ve ortam değişkenlerini kontrol edin. Yapılandırmayı düzeltip durumu yenileyin.",
  "settings.mcp.failureAdvice.connection_failed":
    "Aşağıdaki hatadan yararlanarak sunucunun çalıştığını, yapılandırmanın ve ağ ayarlarının doğru olduğunu kontrol edin. Sorunu giderip durumu yenileyin.",
  "settings.mcp.failureAdvice.connection_timeout":
    "Sunucunun çalıştığını doğrulayın, ağı ve proxy'yi kontrol edin ve sunucu günlüklerini inceleyin. Başlatma uzun sürüyorsa yapılandırılmış bağlantı zaman aşımı süresini kontrol edin.",
  "settings.mcp.failureAdvice.network_unreachable":
    "MCP'yi çalıştıran cihazın sunucu adresine erişebildiğini doğrulayın. Proxy, VPN, güvenlik duvarı ve bağlantı noktası ayarlarını gözden geçirin.",
  "settings.mcp.failureAdvice.oauth_authorization_failed":
    "Bu MCP sunucusunun yetkilendirme bağlantısını yeniden açın. Tarayıcıda yetkilendirmeyi tamamlayıp Quin'a dönün ve durumu yenileyin.",
  "settings.mcp.failureAdvice.process_start_failed":
    "Bu MCP sunucusunu çalıştıran cihazda başlatma komutunu, çalışma dizinini, betik yollarını ve çalıştırma izinlerini kontrol edin. Eklentinin bağımlılık dosyasında (örneğin requirements.txt) belirtilen Python bağımlılıklarını, komutun kullandığı yorumlayıcı veya sanal ortamla kurun. Node tabanlı MCP sunucuları için Node.js'i ve paket bağımlılıklarını kontrol edin. Ortamı düzelttikten sonra durumu yenileyin.",
  "settings.mcp.failureAdvice.protocol_error":
    "İstemcinin ve sunucunun MCP sürümlerini kontrol edin. Sunucu günlüklerindeki protokol hatalarını inceleyin. Gerekirse eklentiyi veya sunucuyu güncelleyin.",
  "settings.mcp.failureAdvice.protocol_negotiation_failed":
    "Sunucunun desteklediği MCP sürümlerini kontrol edin. Eski bir sunucu kullanıyorsanız yapılandırmada “Eski sürümlerle uyumluluk” modunu deneyin. Normal günlük kayıtlarının protokol çıktısına yazılmadığından emin olun.",
  "settings.mcp.failureAdvice.rate_limited":
    "Art arda denemelere ara verin. İstek sıklığı kısıtlaması kalkınca durumu yenileyin ve hesabın istek sınırlarını kontrol edin.",
  "settings.mcp.failureAdvice.runtime_unavailable":
    "Bu MCP sunucusunu çalıştıran cihazda gerekli çalışma zamanı ortamını kurun veya yapılandırın. Quin'un başlatma komutunu bulabildiğinden emin olun.",
  "settings.mcp.failureAdvice.server_internal_error":
    "Daha sonra tekrar deneyin. Sorun sürerse aşağıdaki hatayı ve varsa istek kimliğini hizmet sağlayıcısıyla paylaşın.",
  "settings.mcp.failureAdvice.server_not_found":
    "Sunucu adresini, yolu ve eklenti sürümünü kontrol edin. Adresi bir eklenti sağlıyorsa güncellemeleri kontrol edin veya eklenti sağlayıcısıyla iletişime geçin.",
  "settings.mcp.failureAdvice.server_unavailable":
    "Durumu daha sonra yenileyin. Sorun sürerse aşağıdaki hatayı ve varsa istek kimliğini hizmet sağlayıcısıyla paylaşın.",
  "settings.mcp.failureAdvice.status_unavailable":
    "Durumu yenileyin. Durum hâlâ alınamıyorsa ajanı yeniden başlatın ve ilgili cihazdaki günlükleri kontrol edin.",
  "settings.mcp.failureAdvice.tool_list_failed":
    "Sunucu günlüklerini inceleyin. tools/list isteğinin geçerli bir MCP araç listesi döndürdüğünü doğrulayıp durumu yenileyin.",
  "settings.mcp.failureAdvice.unexpected_disconnect":
    "Aşağıdaki hatayı ve sunucu günlüklerini inceleyin. İşlemin sonlanıp sonlanmadığını, eksik bağımlılık olup olmadığını ve bağlantının kesilip kesilmediğini kontrol edip durumu yenileyin.",
  "settings.mcp.form.add": "Ekle",
  "settings.mcp.form.args": "Argümanlar (boşlukla ayrılmış)",
  "settings.mcp.form.backToList": "Geri",
  "settings.mcp.form.command": "Komut",
  "settings.mcp.form.createDescription":
    "Yeni MCP yapılandırmasını girin. Listeye dönmek için kaydedin.",
  "settings.mcp.form.createTitle": "Yeni MCP sunucusu",
  "settings.mcp.form.editDescription":
    "Mevcut MCP yapılandırmasını düzenleyin. Listeye dönmek için kaydedin.",
  "settings.mcp.form.editTitle": "MCP sunucusunu düzenle",
  "settings.mcp.form.envOptional": "Ortam değişkenleri (isteğe bağlı)",
  "settings.mcp.form.fullConfig": "Tam yapılandırma",
  "settings.mcp.form.headersOptional": "İstek başlıkları (isteğe bağlı)",
  "settings.mcp.form.jsonParseError": "JSON ayrıştırılamadı",
  "settings.mcp.form.mode.form": "Form",
  "settings.mcp.form.name": "Ad",
  "settings.mcp.form.pasteHintMiddle": "veya",
  "settings.mcp.form.pasteHintPrefix": "Şunlardan birini yapıştırabilirsiniz:",
  "settings.mcp.form.pasteHintSuffix": ".",
  "settings.mcp.form.protocolVersion": "Protokol sürümü",
  "settings.mcp.form.protocolVersion.auto": "Otomatik (önerilen)",
  "settings.mcp.form.protocolVersion.legacy": "Eski sürümlerle uyumluluk",
  "settings.mcp.form.protocolVersion.modern": "v2",
  "settings.mcp.form.timeoutMs": "Zaman aşımı (ms)",
  "settings.mcp.form.type": "Tür",
  "settings.mcp.form.type.sse": "SSE (Sunucudan Gönderilen Olaylar)",
  "settings.mcp.form.type.stdio": "stdio (yerel komut)",
  "settings.mcp.group.local": "Yapılandırılmış MCP sunucuları",
  "settings.mcp.group.plugin": "Eklentilerin MCP sunucuları",
  "settings.mcp.host.active": "Host'a yerleşik",
  "settings.mcp.host.activeDescription":
    "Quin Work bu MCP sunucusunu {pluginName} eklentisi için sağlar. Çalışma zamanı kimliği Host tarafından yönetilir.",
  "settings.mcp.import.action": "İçe aktar",
  "settings.mcp.import.open": "Harici ajanlardan MCP sunucularını içe aktar",
  "settings.mcp.oauth.openAuthorization": "Yetkilendirme ekranını aç",
  "settings.mcp.plugin.active": "Yerleşik",
  "settings.mcp.plugin.activeDescription":
    "Etkin bir eklenti bu MCP sunucusunu sağlar ve yönetir.",
  "settings.mcp.plugin.authorizationRequired": "Yetkilendirme gerekli",
  "settings.mcp.plugin.authorizationRequiredDescription":
    "Eklentinin MCP sunucusuyla bağlantıyı tamamlamak için yetkilendirme ekranını açın.",
  "settings.mcp.plugin.connected": "Bağlı",
  "settings.mcp.plugin.connectedDescription":
    "Eklentinin MCP sunucusu bağlı ve kullanıma hazır.",
  "settings.mcp.plugin.connecting": "Bağlanıyor",
  "settings.mcp.plugin.connectingDescription":
    "Eklentinin MCP sunucusu kendi çalışma zamanı ortamına bağlanıyor.",
  "settings.mcp.plugin.disabled": "Eklenti devre dışı",
  "settings.mcp.plugin.disabledDescription":
    "Bu MCP sunucusu bir eklentiye yerleşiktir. Sunucuyu yüklemek için eklentiyi etkinleştirin.",
  "settings.mcp.plugin.disconnected": "Bağlı değil",
  "settings.mcp.plugin.disconnectedDescription":
    "Eklentinin MCP sunucusu yüklendi ancak şu anda bağlı değil.",
  "settings.mcp.plugin.unavailable": "Yüklenmedi",
  "settings.mcp.plugin.unavailableDescription":
    "Bu eklenti MCP sunucusunu tanımlıyor ancak sunucu şu anda yüklü değil. Eklentinin tanılama bilgilerini kontrol edin.",
  "settings.mcp.refreshFailed": "MCP durumu yenilenemedi: {error}",
  "settings.mcp.remoteContext": "Geçerli uzak çalışma alanı: {target}",
  "settings.mcp.remoteSync.empty": "Yerel kullanıcı MCP sunucusu bulunamadı.",
  "settings.mcp.remoteSync.existing": "Uzakta zaten var",
  "settings.mcp.remoteSync.failed": "Başarısız",
  "settings.mcp.remoteSync.filteredEmpty":
    "Tüm yerel kullanıcı MCP sunucuları uzak ana bilgisayarda zaten var.",
  "settings.mcp.remoteSync.loading": "Yerel MCP sunucuları yükleniyor...",
  "settings.mcp.remoteSync.noSelection": "En az bir eksik MCP sunucusu seçin.",
  "settings.mcp.remoteSync.open": "MCP'yi eşitle",
  "settings.mcp.remoteSync.resultEmpty": "MCP eşitleme sonucu dönmedi.",
  "settings.mcp.remoteSync.selectAll": "Tümünü seç",
  "settings.mcp.remoteSync.selectionCount": "{selected}/{total} seçildi",
  "settings.mcp.remoteSync.showExisting": "Mevcut uzak MCP sunucularını göster",
  "settings.mcp.remoteSync.skipped": "Atlandı",
  "settings.mcp.remoteSync.start": "Seçilenleri eşitle",
  "settings.mcp.remoteSync.synced": "Eşitlendi",
  "settings.mcp.remoteSync.syncing": "MCP sunucuları eşitleniyor...",
  "settings.mcp.remoteSync.target": "Hedef: {target}",
  "settings.mcp.remoteSync.title": "MCP sunucularını uzak hedefe eşitle",
  "settings.mcp.remoteSync.warningDescription":
    "Eşitleme, yerel kullanıcı MCP sunucu yapılandırmasını uzak ana bilgisayara kopyalar. HTTP MCP URL'leri kopyalanır, dosya sistemi MCP yolları seçilen uzak çalışma alanı için yeniden yazılır; ancak tüm bağımlı veriler ve sistem ortamı yetenekleri garanti edilemez. Bir MCP sunucusu uzak ortam, izinler veya eksik bağımlılıklar nedeniyle kullanılamıyorsa uzak sunucuda kurun veya bağımlılıkları ekleyin.",
  "settings.mcp.remoteSync.warningTitle":
    "MCP verisi ve ortam kullanılabilirliği",
  "settings.mcp.searchPlaceholder": "MCP sunucularını ara…",
  "settings.mcp.status.connectedReason": "Bağlı ve kullanıma hazır.",
  "settings.mcp.status.connectingReason":
    "MCP çalışma zamanı ortamına bağlanıyor.",
  "settings.mcp.status.disconnectedReason": "MCP sunucusu bağlı değil.",
  "settings.mcp.status.errorReason": "MCP sunucusuna bağlantı kurulamadı.",
  "settings.mcp.status.toolCount": "{count} araç",
  "settings.mcp.status.unknownReason": "MCP sunucusunun durumu alınamıyor.",
  "settings.mcp.statusOnlyUnsupported":
    "Bu Quin Agent, OAuth durumunu yenileyemiyor. Quin'u yükseltin veya yeniden başlatın, ardından tam yenileme için MCP ayarlarını yeniden açın.",
  "settings.mcp.trust.action": "Güven",
  "settings.mcp.trust.deny": "Reddet",
  "settings.mcp.trust.failed":
    "Tanım değişti veya güven hizmeti kullanılamıyor. Yenileyip tekrar deneyin.",
  "settings.mcp.trust.pending": "Mevcut tanım güven onayı bekliyor",
  "settings.mcp.trust.pendingRemote":
    "Mevcut bildirim güven bekliyor. Bağlanmak için masaüstü uygulamasında onaylayın.",
  "settings.mcp.trust.revoke": "Güveni geri al",
  "settings.mcp.trust.trusted": "Mevcut tanıma güveniliyor",
  "settings.mcpServers.import.clearAll": "Tüm seçimleri kaldır",
  "settings.mcpServers.import.collapseSource": "MCP sunucularını gizle",
  "settings.mcpServers.import.deselectSource":
    "Bu kaynaktaki tüm MCP sunucularının seçimini kaldır",
  "settings.mcpServers.import.empty":
    "İçe aktarılabilecek MCP sunucusu bulunamadı. Harici ajanların MCP yapılandırma dosyalarını kontrol edip yeniden tarayın.",
  "settings.mcpServers.import.expandSource": "MCP sunucularını göster",
  "settings.mcpServers.import.failed": "Başarısız",
  "settings.mcpServers.import.finish": "Tamam",
  "settings.mcpServers.import.imported": "İçe aktarıldı",
  "settings.mcpServers.import.importing":
    "MCP sunucuları Quin'a aktarılıyor...",
  "settings.mcpServers.import.itemCount": "{count} MCP sunucusu",
  "settings.mcpServers.import.open":
    "Harici ajanlardan MCP sunucularını içe aktar",
  "settings.mcpServers.import.resultEmpty":
    "MCP sunucularını içe aktarma işlemi için sonuç alınamadı.",
  "settings.mcpServers.import.resultList":
    "MCP sunucularını içe aktarma sonuçları",
  "settings.mcpServers.import.scanning":
    "İçe aktarılabilecek MCP sunucuları taranıyor...",
  "settings.mcpServers.import.scope.global": "Genel",
  "settings.mcpServers.import.scope.project": "Proje",
  "settings.mcpServers.import.scopeEmpty":
    "Bu kapsamda MCP sunucusu bulunamadı.",
  "settings.mcpServers.import.scopeLabel": "Kapsam",
  "settings.mcpServers.import.selectAll": "Tümünü seç",
  "settings.mcpServers.import.selectSource":
    "Bu kaynaktaki tüm MCP sunucularını seç",
  "settings.mcpServers.import.selectionCount": "{selected}/{total} seçildi",
  "settings.mcpServers.import.skipReason.sameNameExists": "Sunucu zaten mevcut",
  "settings.mcpServers.import.skipped": "Atlandı",
  "settings.mcpServers.import.start": "Seçili MCP sunucularını içe aktar",
  "settings.mcpServers.import.summary":
    "İçe aktarılabilecek {count} MCP sunucusu bulundu",
  "settings.mcpServers.import.target.global": "Genel kapsama içe aktar",
  "settings.mcpServers.import.target.project": "Projeye içe aktar",
  "settings.mcpServers.import.targetLabel": "İçe aktarma hedefi",
  "settings.mcpServers.import.title":
    "Harici ajanların MCP sunucularını içe aktar",
  "settings.mcpTitle": "MCP sunucuları",
  "settings.memory": "Bellek",
  "settings.memory.badge.ignored": "Yok sayıldı",
  "settings.memory.badge.pinned": "Sabitlendi",
  "settings.memory.clear": "Anıları temizle",
  "settings.memory.clearConfirm":
    "Bu çalışma alanındaki {count} anının tümü temizlensin mi? Dışa aktarılan kopyalar etkilenmez, ancak temizleme geri alınamaz.",
  "settings.memory.editor.back": "Anılara dön",
  "settings.memory.editor.confidence": "Güven",
  "settings.memory.editor.confidence.high": "Yüksek",
  "settings.memory.editor.confidence.low": "Düşük",
  "settings.memory.editor.confidence.medium": "Orta",
  "settings.memory.editor.confidence.unrated": "Değerlendirilmedi",
  "settings.memory.editor.confidenceDescription":
    "Bu anının yararlı kalacağına ne kadar emin olduğunuz. “Değerlendirilmedi”, “düşük” ile aynı değildir; bu yüzden değerlendirilmemiş kayıtlar düşük güven nedeniyle emekliye ayrılmaz.",
  "settings.memory.editor.conflict":
    "Dosya diskte değişti (anı çıkarımı yazmış olabilir). Kaydetmeden önce yeniden yükleyin.",
  "settings.memory.editor.content": "Anı içeriği",
  "settings.memory.editor.copySessionId": "Oturum kimliğini kopyala",
  "settings.memory.editor.deleteConfirm":
    "Bu anı silinsin mi? Bu işlem geri alınamaz.",
  "settings.memory.editor.expiresAt": "Sona erme tarihi",
  "settings.memory.editor.expiresAtDescription":
    "O günün sonunda artık eklenmez. Süresiz kalsın istiyorsanız boş bırakın.",
  "settings.memory.editor.ignore": "Yok say",
  "settings.memory.editor.ignoreDescription":
    "Bu anıyı geri çağırmadan uzak tutun. Dosya diskte kalır ve istediğiniz zaman geri alabilirsiniz.",
  "settings.memory.editor.indexReadOnly":
    "Quin Work MEMORY.md dosyasını otomatik yönetir; bu nedenle burada düzenlenemez veya silinemez.",
  "settings.memory.editor.invalidated": "Geçersiz olarak işaretle",
  "settings.memory.editor.invalidatedDescription":
    "Yeni olgular bu anının yerini aldı: dosya diskte kalır ama artık eklenmez.",
  "settings.memory.editor.jumpOtherWorkspace":
    "Bu anının geçerli çalışma alanına ait olduğu doğrulanamıyor, bu yüzden burada açılmıyor (bulmak için oturum kimliğini kopyalayın).",
  "settings.memory.editor.jumpSession": "Oturuma dön",
  "settings.memory.editor.originSession": "Oturumdan",
  "settings.memory.editor.pin": "Sabitle",
  "settings.memory.editor.pinDescription":
    "Bu anıyı her isteğe ekle, geri çağırma puanı için yarışmadan.",
  "settings.memory.editor.reload": "Yeniden yükle",
  "settings.memory.editor.revert": "Değişiklikleri geri al",
  "settings.memory.editor.saving": "Kaydediliyor…",
  "settings.memory.editor.sessionCopied": "Kopyalandı",
  "settings.memory.editor.stale": "Diskte güncellendi",
  "settings.memory.mergeConfirm":
    "「{source}」「{target}」ile birleştirilsin mi? {source} içeriği kaynak işaretiyle {target} dosyasına eklenir, ardından {source} silinir.",
  "settings.memory.mergeInto": "Şuna birleştir…",
  "settings.memory.sweep.apply": "Bu kayıtları temizle",
  "settings.memory.sweep.dismiss": "Şimdi değil",
  "settings.memory.sweep.reason.expired": "Süresi doldu ({date})",
  "settings.memory.sweep.reason.invalidated":
    "Daha yeni olgularla değiştirildi",
  "settings.memory.sweep.title": "{count} anının temizlenmesi öneriliyor",
  "settings.memory.sweepInterval": "Tarama aralığı (saat)",
  "settings.memory.sweepIntervalDescription":
    "Anıların süre, geçersizlik ve yinelenme açısından ne sıklıkla denetleneceği. Yalnızca raporlar — hiçbir şey otomatik silinmez. Zamanlanmış taramayı kapatmak için 0 kullanın.",
  "settings.memory.viewer.collapse": "Bellek öğelerini daralt",
  "settings.memory.viewer.description":
    "Bu cihazdaki bellek kayıtlarına çalışma alanına göre göz atın.",
  "settings.memory.viewer.disabled":
    "Kaydedilen bellek kayıtlarını görmek için çalışma alanı belleğini etkinleştirin.",
  "settings.memory.viewer.empty": "Kaydedilmiş çalışma alanı bellek kaydı yok",
  "settings.memory.viewer.expand": "Bellek öğelerini genişlet",
  "settings.memory.viewer.fileChanged":
    "Bu bellek dosyası okunurken güncellendi. Dosyayı yeniden açın veya dosya listesini yenileyin.",
  "settings.memory.viewer.fileDeleted":
    "Bu bellek dosyası silindi. Dosya listesini yenileyin.",
  "settings.memory.viewer.fileLoading": "Dosya yükleniyor...",
  "settings.memory.viewer.fileTooLarge":
    "Bu bellek dosyası 5 MiB önizleme sınırını aşıyor.",
  "settings.memory.viewer.files": "Dosyalar",
  "settings.memory.viewer.filesEmpty":
    "Bu çalışma alanında henüz anı kaydı yok.",
  "settings.memory.viewer.indexMissing": "MEMORY.md (oluşturulmadı)",
  "settings.memory.viewer.itemCount.one": "{count} öğe",
  "settings.memory.viewer.itemCount.other": "{count} öğe",
  "settings.memory.viewer.loading": "Bellek kayıtları yükleniyor...",
  "settings.memory.viewer.localOnly":
    "Bellek ayrıntıları yalnızca yerel masaüstü uygulamasında görüntülenebilir. Ayrıntıları görmek için o uygulamada Bellek ayarlarını açın.",
  "settings.memory.viewer.match.content": "Eşleşme: içerik",
  "settings.memory.viewer.match.description": "Eşleşme: açıklama",
  "settings.memory.viewer.match.name": "Eşleşme: ad",
  "settings.memory.viewer.memoryCount.one": "{count} bellek kaydı",
  "settings.memory.viewer.memoryCount.other": "{count} bellek kaydı",
  "settings.memory.viewer.noSelection":
    "Önizlemek için bir bellek dosyası seçin.",
  "settings.memory.viewer.projectsDescription":
    "Tüm bellek kayıtlarını görmek için bir proje seçin.",
  "settings.memory.viewer.refresh": "Yenile",
  "settings.memory.viewer.searchEmpty": "Bellek dosyası bulunamadı.",
  "settings.memory.viewer.searchPlaceholder": "Bellek dosyalarında ara…",
  "settings.memory.viewer.searchReading": "Arama için kayıt içeriği okunuyor…",
  "settings.memory.viewer.searchSkipped":
    "{count} kayıt aranmadı (içerikleri okunamadı).",
  "settings.memory.viewer.title": "Kaydedilen çalışma alanı bellek kayıtları",
  "settings.memory.viewer.tree": "Bellek dosyaları",
  "settings.memory.viewer.updated.date": "{date} {time}",
  "settings.memory.viewer.updated.dateMonthDay": "{day}.{month}",
  "settings.memory.viewer.updated.dateYearMonthDay": "{day}.{month}.{year}",
  "settings.memory.viewer.updated.justNow": "Az önce",
  "settings.memory.viewer.updated.minutesAgo": "{count} dk önce",
  "settings.memory.viewer.updated.today": "Bugün {time}",
  "settings.memory.viewer.updated.weekday": "{weekday} {time}",
  "settings.memory.viewer.updated.weekdayZh": "{weekday}",
  "settings.memory.viewer.updated.yesterday": "Dün {time}",
  "settings.memory.viewer.workspaceSearchEmpty": "Çalışma alanı bulunamadı.",
  "settings.memory.viewer.workspaceSearchPlaceholder":
    "Çalışma alanlarında ara…",
  "settings.memory.viewer.workspaces": "Çalışma alanları",
  "settings.memory.workspaceMemory": "Çalışma alanı belleği",
  "settings.memoryDescription":
    "Uzun süreli bağlamı çalışma alanlarında kaydedip yeniden kullanın. Yeni oturumlarda geçerli olur. Modele gönderilen istek sayısını ve token maliyetlerini artırabilir.",
  "settings.messageStreamShowReasoning": "Akıl yürütmeyi göster",
  "settings.messageStreamShowReasoningDescription":
    "Modelin akıl yürütme sürecinin tamamını mesaj akışında gösterir. Kapalıyken her turdaki ilk akıl yürütme adımı görünür kalır.",
  "settings.messageStreamShowTodos": "Yapılacakları göster",
  "settings.messageStreamShowTodosDescription":
    "Todo aracının kartlarını mesaj akışında gösterir.",
  "settings.migration.badge.localOnly": "Yerel Claude kayıtları",
  "settings.migration.badge.manualOnly": "Yalnızca elle",
  "settings.migration.candidatesCount": "{count} aday oturum",
  "settings.migration.candidatesDescription":
    "İçe aktarmak için bir veya daha fazla oturum seçin. İçe aktarılan her oturum, kendi çalışma alanının görev listesine eklenir.",
  "settings.migration.candidatesTitle": "Aday oturumlar",
  "settings.migration.clearSelection": "Seçimi temizle",
  "settings.migration.currentWorkspace": "Geçerli çalışma alanı",
  "settings.migration.currentWorkspaceDescription":
    "Bu filtre isteğe bağlıdır. Geçerli çalışma alanını seçmezseniz tüm Claude kayıtları taranır.",
  "settings.migration.emptyDescription":
    "Filtreleri ayarlayın, ardından eşleşen sonuçları yüklemek için “Oturumları tara” düğmesine tıklayın.",
  "settings.migration.emptyTitle": "Henüz aday oturum yok",
  "settings.migration.failedTitle": "Başarısız olanlar",
  "settings.migration.filtersDescription":
    "Çalışma alanını, son etkinlik zamanını ve sonuç sayısını filtreleyip aday oturumları listelemek için taramayı elle başlatın.",
  "settings.migration.filtersTitle": "Filtreler",
  "settings.migration.importFailedDescription":
    "Aktarım başarısız oldu: {error}",
  "settings.migration.importFailedTitle": "İçe aktarma başarısız oldu",
  "settings.migration.importSelected": "Seçilenleri içe aktar",
  "settings.migration.limitHint":
    "Bu taramada en fazla {max} oturum listelenir.",
  "settings.migration.limitLabel": "En fazla sonuç sayısı",
  "settings.migration.noticeDescription":
    "Aktarım sırasında özgün jsonl dosyaları kopyalanır ve yalnızca temel bilgileri içeren görev anlık görüntüleri oluşturulur. Çalışma alanı filtresi kullanılmazsa tüm Claude kayıtları taranır ve her oturum kendi kaynak çalışma alanına aktarılır.",
  "settings.migration.noticeTitle": "Aktarım nasıl çalışır?",
  "settings.migration.range.30d": "Son 30 gün",
  "settings.migration.range.7d": "Son 7 gün",
  "settings.migration.range.90d": "Son 90 gün",
  "settings.migration.range.all": "Tüm zamanlar",
  "settings.migration.rangeLabel": "Son etkinlik",
  "settings.migration.reason.session_not_found_or_workspace_mismatch":
    "Kaynak oturum bulunamadı veya artık geçerli çalışma alanı filtresiyle eşleşmiyor.",
  "settings.migration.resultSummary":
    "{imported} oturum içe aktarıldı, {skipped} oturum atlandı, {failed} oturum aktarılamadı.",
  "settings.migration.resultTitle": "Son aktarım sonucu",
  "settings.migration.scan": "Oturumları tara",
  "settings.migration.scanFailedDescription":
    "Claude'un kendi oturum geçmişi okunamadı: {error}",
  "settings.migration.scanFailedTitle": "Tarama başarısız oldu",
  "settings.migration.sectionDescription":
    "Bu bilgisayardaki özgün Claude Code geçmişini tarayın. İsterseniz çalışma alanına ve etkinlik zaman aralığına göre filtreleyin, ardından seçtiğiniz oturumları ilgili Quin görev listelerine aktarın.",
  "settings.migration.sectionTitle": "Claude geçmişini aktar",
  "settings.migration.selectAll": "Tümünü seç",
  "settings.migration.selectedCount": "{count} oturum seçildi",
  "settings.migration.skippedTitle": "Atlananlar",
  "settings.migration.sourceDirectory": "Kaynak dizin",
  "settings.migration.title": "Aktarım",
  "settings.migration.unsupported.desktopOnly":
    "Aktarım şu anda yalnızca masaüstü uygulamasında kullanılabilir.",
  "settings.migration.unsupported.title": "Aktarım bu ortamda kullanılamıyor",
  "settings.migration.updatedAt": "Son etkinlik: {time}",
  "settings.migration.workspaceEmpty":
    "Bu sayfada etkin çalışma alanı yok. Yine de tüm kayıtları tarayabilirsiniz.",
  "settings.migration.workspaceFilter.all": "Tüm çalışma alanları",
  "settings.migration.workspaceFilter.current":
    "Yalnızca geçerli çalışma alanı",
  "settings.migration.workspaceFilterLabel": "Çalışma alanı filtresi",
  "settings.migration.workspacePathLabel": "Çalışma alanı",
  "settings.mobile.title": "Mobil",
  "settings.modelIoFullRetention":
    "Model girdilerini ve çıktılarını eksiksiz sakla",
  "settings.modelIoFullRetentionDescription":
    "Model isteklerini ve yanıtlarını sıkıştırmadan, boyut sınırı uygulamadan veya otomatik olarak silmeden eksiksiz saklar.",
  "settings.modelIoPersist": "Model G/Ç'sini diske yaz",
  "settings.modelIoPersistDescription":
    "Varsayılan olarak kapalı. Açıkken model istekleri ve yanıtları hata ayıklama için bu makinede saklanır; yazmayı durdurmak için yeniden kapatın.",
  "settings.modelProvider.accountProviderConfigMissing":
    "Hesabın sağlayıcı yapılandırmasına erişilemiyor. Yenileyip tekrar deneyin.",
  "settings.modelProvider.add": "Sağlayıcı ekle",
  "settings.modelProvider.addFromCatalog": "Sağlayıcı kataloğu",
  "settings.modelProvider.addModel": "Model ekle",
  "settings.modelProvider.addProviderAction": "Sağlayıcı ekle",
  "settings.modelProvider.addProviderDescription":
    "Özel bir API uç noktası ve bir başlangıç modeli yapılandırın.",
  "settings.modelProvider.addProviderModelReminder":
    "Sağlayıcıyı eklemeden önce en az bir model ekleyin.",
  "settings.modelProvider.addProviderTitle": "Model sağlayıcısı ekle",
  "settings.modelProvider.addPureCustom": "Özel uç nokta",
  "settings.modelProvider.advanced": "Gelişmiş ayarlar",
  "settings.modelProvider.advancedConfig": "Gelişmiş ayarlar",
  "settings.modelProvider.anthropicEndpoint": "Anthropic uç noktası",
  "settings.modelProvider.anthropicEndpointPlaceholder":
    "Örn. https://api.anthropic.com",
  "settings.modelProvider.apiFormat": "API biçimi",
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
  "settings.modelProvider.apiKey": "API anahtarı",
  "settings.modelProvider.apiKeyDisabledHint":
    "Bu sağlayıcıyı etkinleştirmek için bir API anahtarı girin.",
  "settings.modelProvider.apiKeyPlaceholder": "API anahtarını girin",
  "settings.modelProvider.baseUrl": "Temel URL",
  "settings.modelProvider.baseUrlPlaceholder": "https://api.example.com/v1",
  "settings.modelProvider.cancel": "İptal",
  "settings.modelProvider.capabilities": "Model yetenekleri",
  "settings.modelProvider.capability.embedding": "Gömme",
  "settings.modelProvider.capability.image": "Görsel üretimi",
  "settings.modelProvider.capability.stt": "Konuşma tanıma (ASR)",
  "settings.modelProvider.capability.text": "Metin",
  "settings.modelProvider.capability.tts": "Konuşma sentezi (TTS)",
  "settings.modelProvider.capability.ocr": "OCR",
  "settings.modelProvider.capability.video": "Video üretimi",
  "settings.modelProvider.capabilityHint":
    "İşaretlenmeyen yetenekler bu sağlayıcıya asla yönlendirilmez; metin varsayılandır ve kapatılamaz.",
  "settings.modelProvider.catalogProviderEmpty": "Sağlayıcı bulunamadı",
  "settings.modelProvider.catalogProviderSearch": "Sağlayıcılarda ara",
  "settings.modelProvider.catalogProviderSelect": "Sağlayıcı seç",
  "settings.modelProvider.claudeMapping": "Claude model eşleştirmesi",
  "settings.modelProvider.claudeMappingDescription":
    "Her Claude model yuvası için karşılık gelen modeli seçin",
  "settings.modelProvider.codingPlan.audience.enterprise": "Kurumsal",
  "settings.modelProvider.codingPlan.audience.personal": "Bireysel",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.summary":
    "Temel kullanım kotası",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.summary":
    "Lite kullanım kotasının 20 katı + tüm Pro avantajları",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.summary":
    "Lite kullanım kotasının 5 katı + tüm Lite avantajları",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail0":
    "Temel kullanım hakkı",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail1":
    "Küçük kod depolarında ufak değişikliklerle geliştirme",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail2":
    "En yeni modellere kademeli erişim",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail3":
    "20+ kodlama aracı",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail0":
    "Lite kullanım hakkının 20 katı",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail1":
    "Orta ve büyük ölçekli kod depolarında kapsamlı geliştirme",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail2":
    "En yeni modellere ilk erişim",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail3":
    "Yoğun saatlerde kaynaklara öncelikli erişim",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail0":
    "Lite kullanım hakkının 5 katı",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail1":
    "Orta ölçekli kod depolarında günlük geliştirme",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail2":
    "En yeni modellere öncelikli erişim",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail3":
    "Özenle seçilmiş MCP araçları",
  "settings.modelProvider.codingPlan.bigmodel.registerAction": "Kaydol",
  "settings.modelProvider.codingPlan.bigmodel.unregisteredHint":
    "Bu BigModel hesabı henüz kayıtlı değil. Önce kaydolun.",
  "settings.modelProvider.codingPlan.billingDiscountInfo.open":
    "%150 kota kampanyasının ayrıntılarını görüntüle",
  "settings.modelProvider.codingPlan.cancelUpgrade": "Geri",
  "settings.modelProvider.codingPlan.checkingPlans": "Kontrol ediliyor...",
  "settings.modelProvider.codingPlan.connect":
    "{provider} sağlayıcısına bağlan",
  "settings.modelProvider.codingPlan.currentPlan": "Mevcut plan",
  "settings.modelProvider.codingPlan.description.checking":
    "Coding Plan erişiminiz, geçerli sağlayıcı API anahtarıyla kontrol ediliyor.",
  "settings.modelProvider.codingPlan.description.credentialFailed":
    "Plan bilgileriniz alınamadı. Yeniden oturum açıp tekrar deneyin.",
  "settings.modelProvider.codingPlan.description.disconnected":
    "Coding Plan kapsamındaki haklarınızı görmek için bağlanın.",
  "settings.modelProvider.codingPlan.description.notPurchased":
    "Geçerli API anahtarı veya hesap için etkin bir Coding Plan bulunamadı.",
  "settings.modelProvider.codingPlan.description.purchased":
    "Coding Plan etkin ve bu sağlayıcıyla kullanılabilir.",
  "settings.modelProvider.codingPlan.description.unavailable":
    "Coding Plan erişiminiz doğrulanamadı. Yeniden bağlanıp tekrar deneyin.",
  "settings.modelProvider.codingPlan.description.unsupported":
    "Bu sağlayıcı henüz Coding Plan durumunu kontrol etmeyi desteklemiyor.",
  "settings.modelProvider.codingPlan.disconnect": "Bağlantıyı kaldır",
  "settings.modelProvider.codingPlan.dynamicUnsupportedDescription":
    "Uygulama içi abonelik şu anda yalnızca Z.ai / BigModel Coding Plan için kullanılabilir.",
  "settings.modelProvider.codingPlan.dynamicUnsupportedTitle":
    "Dinamik planlar kullanılamıyor",
  "settings.modelProvider.codingPlan.enterprise.amountDetails": "Tutar dökümü",
  "settings.modelProvider.codingPlan.enterprise.autoRenewAuthorization":
    "Otomatik yenilemeyi sizin adınıza etkinleştirmemize izin veriyorsunuz",
  "settings.modelProvider.codingPlan.enterprise.balanceAvailable":
    "Kullanılabilir tutar: {amount}",
  "settings.modelProvider.codingPlan.enterprise.balanceTitle":
    "Bakiyeden düşülecek tutar",
  "settings.modelProvider.codingPlan.enterprise.benefitBilling":
    "Merkezi faturalandırma ve ödeme",
  "settings.modelProvider.codingPlan.enterprise.benefitQuota":
    "Ekip kodlama kotası",
  "settings.modelProvider.codingPlan.enterprise.benefitSeats":
    "Kullanıcı lisansına dayalı ekip erişimi",
  "settings.modelProvider.codingPlan.enterprise.calculateDescription":
    "Tahmini sipariş tutarı hesaplandığında ödenecek tutar güncellenir.",
  "settings.modelProvider.codingPlan.enterprise.calculating": "Hesaplanıyor",
  "settings.modelProvider.codingPlan.enterprise.cancel": "İptal",
  "settings.modelProvider.codingPlan.enterprise.cashBalance": "Nakit bakiyesi",
  "settings.modelProvider.codingPlan.enterprise.cashBalanceDeduction":
    "Nakit bakiyesinden düşülecek tutar",
  "settings.modelProvider.codingPlan.enterprise.choosePurchaseMethod":
    "Hizmet türü",
  "settings.modelProvider.codingPlan.enterprise.configTitle":
    "Ekip planı ayarları",
  "settings.modelProvider.codingPlan.enterprise.confirmPay": "Onayla ve öde",
  "settings.modelProvider.codingPlan.enterprise.confirmTitle":
    "{product} kurumsal planını satın al",
  "settings.modelProvider.codingPlan.enterprise.continuousDescription":
    "Seçilen fatura dönemine göre otomatik olarak yenilenir.",
  "settings.modelProvider.codingPlan.enterprise.currentCashBalance":
    "Güncel hesap bakiyesi: {amount}",
  "settings.modelProvider.codingPlan.enterprise.currentGiftBalance":
    "Güncel hediye bakiyesi: {amount}",
  "settings.modelProvider.codingPlan.enterprise.duration": "Süre",
  "settings.modelProvider.codingPlan.enterprise.durationDiscountOption":
    "%10 indirim",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.month": "ay",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.year": "yıl",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.month": "ay",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.quarter": "çeyrek",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.year": "yıl",
  "settings.modelProvider.codingPlan.enterprise.giftBalance": "Hediye bakiyesi",
  "settings.modelProvider.codingPlan.enterprise.giftBalanceDeduction":
    "Hediye bakiyesinden düşülecek tutar",
  "settings.modelProvider.codingPlan.enterprise.oneTimeDescription":
    "Seçilen süre için tek seferlik alım.",
  "settings.modelProvider.codingPlan.enterprise.orderDiscount":
    "{discount} indirim",
  "settings.modelProvider.codingPlan.enterprise.orderOriginalAmount":
    "İndirim öncesi sipariş tutarı",
  "settings.modelProvider.codingPlan.enterprise.packageSeats":
    "Plandaki kullanıcı lisansı sayısı",
  "settings.modelProvider.codingPlan.enterprise.packageType": "Plan türü",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipComplete":
    "Ödeme tamamlandığında kurumsal plan fiyatları ve Coding Plan kullanım hakları otomatik olarak güncellenir.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipDeduction":
    "Hesap bakiyesinden ve hediye bakiyesinden düşülecek tutarlar, ödeme onay sayfasında onaylanan tahmini hesaba göre belirlenir.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipTotal":
    "QR koduyla ödenecek tutar, kullanıcı lisansı sayısına ve satın alınan süreye göre hesaplanan toplam tutardır.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.title":
    "{product} kurumsal planı için ödeme",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesDescription":
    "Hesap bakiyesinden ve hediye bakiyesinden düşülecek tahmini tutarları BigModel hesaplar. Sürekli aboneliklerde üçüncü taraf üzerinden ödenecek tutar, gereken asgari tutarın altına düşmemelidir.",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesTitle":
    "Ödeme notları",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderCancel":
    "Siparişi iptal et",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderContinue":
    "Ödemeye devam et",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderDescription":
    "Bu siparişle devam etmek istiyor musunuz? Siparişi iptal edip yeni bir plan seçebilir veya mevcut siparişin ödemesine devam edebilirsiniz.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderProductMissing":
    "Ödenmemiş siparişe ait plan bulunamadı. Planları yenileyip tekrar deneyin.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderTitle":
    "Ödenmemiş bir siparişiniz var",
  "settings.modelProvider.codingPlan.enterprise.productsEmptyDescription":
    "Şu anda satın alınabilecek ekip planı yok.",
  "settings.modelProvider.codingPlan.enterprise.productsError":
    "Ekip planları yüklenemedi",
  "settings.modelProvider.codingPlan.enterprise.productsLoadingDescription":
    "Ekip planı fiyatları BigModel'den yükleniyor.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethod": "Hizmet türü",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodDescription":
    "Otomatik yenilemeyi sizin adınıza etkinleştirmemize izin veriyorsunuz. Ödemeyi onaylamadan önce hizmet türünü, kullanıcı lisansı sayısını ve tek seferlik alım süresini seçin.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipDescription":
    "1. Tek seferlik alımlarda yalnızca 1, 3, 6 veya 12 aylık süre seçilebilir. 12 aylık alımlarda %10 indirim uygulanır.\n2. Sürekli abonelikte otomatik yenileme ücreti sırasıyla hediye bakiyesinden, hesap bakiyesinden ve Alipay üzerinden tahsil edilir.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipTitle":
    "Hizmet türü ayrıntıları",
  "settings.modelProvider.codingPlan.enterprise.recharge": "Bakiye yükle",
  "settings.modelProvider.codingPlan.enterprise.refresh": "Yenile",
  "settings.modelProvider.codingPlan.enterprise.seatCountValue":
    "{count} kullanıcı lisansı",
  "settings.modelProvider.codingPlan.enterprise.seatInputUnit":
    "kullanıcı lisansı",
  "settings.modelProvider.codingPlan.enterprise.seatMonthlyPrice":
    "{price} / kullanıcı / ay",
  "settings.modelProvider.codingPlan.enterprise.seatQuantity":
    "Kullanıcı lisansı sayısı",
  "settings.modelProvider.codingPlan.enterprise.seats":
    "Kullanıcı lisansı sayısı",
  "settings.modelProvider.codingPlan.enterprise.seatsUnit": "kullanıcı lisansı",
  "settings.modelProvider.codingPlan.enterprise.singleSeatFrom":
    "Kullanıcı başına fiyatlandırma",
  "settings.modelProvider.codingPlan.enterprise.singleSeatPrice":
    "kullanıcı başına fiyat",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementLink":
    "Ekip planı satın alma sözleşmesi",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementPrefix":
    "Şu sözleşmeyi kabul ediyorum: ",
  "settings.modelProvider.codingPlan.enterprise.tier.lite": "Lite",
  "settings.modelProvider.codingPlan.enterprise.tier.max": "Max",
  "settings.modelProvider.codingPlan.enterprise.tier.pro": "Pro",
  "settings.modelProvider.codingPlan.enterprise.unit.monthly":
    "/ kullanıcı / ay",
  "settings.modelProvider.codingPlan.enterprise.unit.quarterly":
    "/ kullanıcı / çeyrek",
  "settings.modelProvider.codingPlan.enterprise.unit.yearly":
    "/ kullanıcı / yıl",
  "settings.modelProvider.codingPlan.enterprise.unitPrice":
    "Kullanıcı başına fiyat",
  "settings.modelProvider.codingPlan.enterprise.useCashBalance":
    "Bakiyeyi kullan",
  "settings.modelProvider.codingPlan.enterprise.useGiftBalance":
    "Hediye bakiyesini kullan",
  "settings.modelProvider.codingPlan.expiresAt": "Bitiş tarihi: {date}",
  "settings.modelProvider.codingPlan.login": "{provider} hesabında oturum aç",
  "settings.modelProvider.codingPlan.manage": "Yönet",
  "settings.modelProvider.codingPlan.monthlyEquivalent":
    "Aylık karşılığı: {price}",
  "settings.modelProvider.codingPlan.monthlyFlexibleBilling":
    "Esnek aylık faturalandırma",
  "settings.modelProvider.codingPlan.nextResetAt":
    "Kota sıfırlama tarihi: {date}",
  "settings.modelProvider.codingPlan.openApiKeyProvider":
    "BigModel - API anahtarı bölümünü aç",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyAfterSupportedProducts":
    " sınırlıdır. Paylaşım, yeniden satış, devir veya üçüncü tarafların erişimi kesinlikle yasaktır. Uygunsuz, yetkisiz veya politikamıza aykırı kullanım, ücret iadesi yapılmaksızın hesabınızın derhâl kısıtlanmasına veya askıya alınmasına yol açabilir. Lütfen ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyBetween":
    " ve ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyPrefix":
    "GLM Coding Plan'ı yalnızca abone kullanabilir. Kullanım yalnızca ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicySuffix":
    " uyun.",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyTitle":
    "Hesap kullanım politikası",
  "settings.modelProvider.codingPlan.overseasPayment.addCard": "Kart ekle",
  "settings.modelProvider.codingPlan.overseasPayment.addCardBeforeConfirm":
    "Onaylamadan önce bir kart ekleyin.",
  "settings.modelProvider.codingPlan.overseasPayment.addressLine1":
    "Adres satırı 1",
  "settings.modelProvider.codingPlan.overseasPayment.amount.currentPlanCredit":
    "Mevcut plandan aktarılan kredi",
  "settings.modelProvider.codingPlan.overseasPayment.amount.deductions":
    "Düşülen tutarlar",
  "settings.modelProvider.codingPlan.overseasPayment.amount.discountActivity":
    "İndirim",
  "settings.modelProvider.codingPlan.overseasPayment.amount.originalAmount":
    "İndirim öncesi fiyat",
  "settings.modelProvider.codingPlan.overseasPayment.amount.payAmount":
    "Ödenecek tutar",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationPrefix":
    "Z.ai'nin yukarıdaki tutarı şimdi kartınızdan tahsil etmesini ve aboneliğinizi ",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationSuffix":
    " uygun şekilde iptal edene kadar aynı tutarı abonelik planınıza göre kartınızdan düzenli olarak tahsil etmesini kabul ediyorsunuz.",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationTermsLink":
    "koşullarımıza",
  "settings.modelProvider.codingPlan.overseasPayment.billingAddress":
    "Fatura adresi",
  "settings.modelProvider.codingPlan.overseasPayment.cardElementMissing":
    "Kart bilgileri alanı henüz hazır değil. Sayfayı yenileyip tekrar deneyin.",
  "settings.modelProvider.codingPlan.overseasPayment.cardExpires":
    "Son kullanma tarihi: {month}/{year}",
  "settings.modelProvider.codingPlan.overseasPayment.cardInformation":
    "Kart bilgileri",
  "settings.modelProvider.codingPlan.overseasPayment.cardPayment":
    "Kredi kartı / banka kartı",
  "settings.modelProvider.codingPlan.overseasPayment.cardsLoading":
    "Kayıtlı kartlar yükleniyor...",
  "settings.modelProvider.codingPlan.overseasPayment.changeCard":
    "Kartı değiştir",
  "settings.modelProvider.codingPlan.overseasPayment.city": "Şehir",
  "settings.modelProvider.codingPlan.overseasPayment.close": "Belki daha sonra",
  "settings.modelProvider.codingPlan.overseasPayment.confirm": "Onayla",
  "settings.modelProvider.codingPlan.overseasPayment.country": "Ülke",
  "settings.modelProvider.codingPlan.overseasPayment.countryRequired":
    "Fatura adresiniz için bir ülke veya bölge seçin.",
  "settings.modelProvider.codingPlan.overseasPayment.deleteCard": "Kartı sil",
  "settings.modelProvider.codingPlan.overseasPayment.description":
    "Ödenecek tutar: {price}. PayPal'ı seçin veya resmi Z.ai ödeme sayfasında devam edin.",
  "settings.modelProvider.codingPlan.overseasPayment.nameOnCard":
    "Kart üzerindeki ad",
  "settings.modelProvider.codingPlan.overseasPayment.noSavedCards":
    "Henüz kayıtlı kart yok.",
  "settings.modelProvider.codingPlan.overseasPayment.payWithCard": "Kartla öde",
  "settings.modelProvider.codingPlan.overseasPayment.paypal": "PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalAuthorize":
    "PayPal'a geç",
  "settings.modelProvider.codingPlan.overseasPayment.paypalContinue":
    "PayPal'ı yetkilendirdim, ödemeye devam et",
  "settings.modelProvider.codingPlan.overseasPayment.paypalDescription":
    "PayPal yetkilendirme sayfasını açın, ardından devam etmek için buraya dönün.",
  "settings.modelProvider.codingPlan.overseasPayment.period.month": "ay",
  "settings.modelProvider.codingPlan.overseasPayment.period.quarter": "çeyrek",
  "settings.modelProvider.codingPlan.overseasPayment.period.year": "yıl",
  "settings.modelProvider.codingPlan.overseasPayment.policyLink":
    "Politikamıza",
  "settings.modelProvider.codingPlan.overseasPayment.postalCode": "Posta kodu",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.month":
    "Aylık",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.quarter":
    "Üç aylık",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.year":
    "Yıllık",
  "settings.modelProvider.codingPlan.overseasPayment.refreshCards":
    "Kartları yenile",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelPrefix":
    "Otomatik yenilemeyi, yenileme tarihinden en az 1 gün önce ",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelSuffix":
    " kapatabilirsiniz.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCharge":
    "Her {period} için {price} otomatik olarak tahsil edilir.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalChargeFallback":
    "Sonraki yenilemeler seçtiğiniz abonelik dönemine göre yapılır. Kesin yenileme tutarı, yenileme faturanızda belirtilir.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalDeduction":
    "Ödemeler önce bonus kredilerinizden, ardından hesap bakiyenizden, son olarak da kredi kartınızdan tahsil edilir.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalMinimum":
    "Kredi kartınızdan tahsilat yapılırken küçük bir asgari tutar uygulanır. Kalan tutar daha düşükse tahsil edilecek tutarı bu asgari tutara yuvarlarız.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalPolicyTitle":
    "Yenileme politikası",
  "settings.modelProvider.codingPlan.overseasPayment.renewalRecurring":
    "{period} ödemeler, aboneliğinizi Hizmet Koşullarımıza uygun şekilde iptal edene kadar düzenli olarak tahsil edilir.",
  "settings.modelProvider.codingPlan.overseasPayment.saveCard": "Kartı kaydet",
  "settings.modelProvider.codingPlan.overseasPayment.savedCards":
    "Kayıtlı kartlar",
  "settings.modelProvider.codingPlan.overseasPayment.selectPaymentMethod":
    "Ödeme yöntemi",
  "settings.modelProvider.codingPlan.overseasPayment.stripe3dsFailed":
    "Stripe 3DS doğrulaması başarısız oldu.",
  "settings.modelProvider.codingPlan.overseasPayment.stripeNotReady":
    "Stripe hâlâ yükleniyor. Biraz sonra tekrar deneyin.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePaymentMethodFailed":
    "Stripe ödeme yöntemi kullanılamadı.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePublishableKeyMissing":
    "Bu derlemede Stripe ile kart bilgisi girişi yapılandırılmamış.",
  "settings.modelProvider.codingPlan.overseasPayment.subscriptionSettingLink":
    "abonelik ayarlarınızdan",
  "settings.modelProvider.codingPlan.overseasPayment.supportedProductsLink":
    "resmî olarak desteklenen ürünlerle",
  "settings.modelProvider.codingPlan.overseasPayment.termsLink":
    "Koşullarımıza",
  "settings.modelProvider.codingPlan.overseasPayment.title":
    "{product} için uluslararası ödeme",
  "settings.modelProvider.codingPlan.paymentDialog.agreement":
    "Ödeme yaptığınızda hizmet koşullarını ve aboneliğin otomatik yenilenmesine ilişkin koşulları kabul etmiş olursunuz. Ödeme yapıldıktan sonra sanal ürünler için ücret iadesi yapılmaz.",
  "settings.modelProvider.codingPlan.paymentDialog.agreementBetween": " ve ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementPrefix":
    "Ödeme yaparak ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementSuffix":
    " kabul etmiş olursunuz. Ödeme yapıldıktan sonra sanal ürünler için ücret iadesi yapılmaz.",
  "settings.modelProvider.codingPlan.paymentDialog.alipayScan":
    "Ödemek için kodu Alipay ile tarayın",
  "settings.modelProvider.codingPlan.paymentDialog.close":
    "Ödeme penceresini kapat",
  "settings.modelProvider.codingPlan.paymentDialog.currentPlanCredit":
    "Mevcut planın kalan değeri",
  "settings.modelProvider.codingPlan.paymentDialog.deductions":
    "Düşülen tutarlar",
  "settings.modelProvider.codingPlan.paymentDialog.discountActivity": "İndirim",
  "settings.modelProvider.codingPlan.paymentDialog.originalAmount":
    "Plan fiyatı",
  "settings.modelProvider.codingPlan.paymentDialog.payAmount": "Ödenecek tutar",
  "settings.modelProvider.codingPlan.paymentDialog.planOverviewLink":
    "plan özeti",
  "settings.modelProvider.codingPlan.paymentDialog.polling":
    "Ödeme onayı bekleniyor",
  "settings.modelProvider.codingPlan.paymentDialog.qrAlt": "Ödeme için QR kodu",
  "settings.modelProvider.codingPlan.paymentDialog.qrError":
    "QR kodu oluşturulamadı. Tekrar deneyin.",
  "settings.modelProvider.codingPlan.paymentDialog.qrExpired":
    "QR kodunun süresi doldu",
  "settings.modelProvider.codingPlan.paymentDialog.qrLoading":
    "QR kodu oluşturuluyor",
  "settings.modelProvider.codingPlan.paymentDialog.refreshQr":
    "QR kodunu yenile",
  "settings.modelProvider.codingPlan.paymentDialog.ruleDescription":
    "Aboneliğinizin bağlı olduğu hesabı yalnızca ürünler için resmen izin verilen kapsamda kullanın. Hesabı üçüncü taraflara ödünç vermeyin, devretmeyin veya kullandırmayın. Hesabı uygunsuz ya da kurallara aykırı amaçlarla kullanmayın. İhlal tespit edilirse platform, ücret iadesi yapmadan hesabı kısıtlayabilir veya yasaklayabilir.",
  "settings.modelProvider.codingPlan.paymentDialog.ruleTitle":
    "Hesap kullanım politikası",
  "settings.modelProvider.codingPlan.paymentDialog.serviceAgreementLink":
    "Hizmet sözleşmesini",
  "settings.modelProvider.codingPlan.paymentDialog.subscriptionAgreementLink":
    "Abonelik ve otomatik yenileme sözleşmesini",
  "settings.modelProvider.codingPlan.paymentDialog.tipAutoRenew":
    "Aboneliğiniz aylık {price} karşılığında otomatik olarak yenilenecek.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancel":
    "Otomatik yenilemeyi yenileme tarihinden en az 3 gün önce plan özeti sayfanızdan kapatabilirsiniz.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelPrefix":
    "Otomatik yenilemeyi yenileme tarihinden en az 3 gün önce ",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelSuffix":
    " sayfanızdan kapatabilirsiniz.",
  "settings.modelProvider.codingPlan.paymentDialog.tipDeduction":
    "Ödeme için önce krediler, ardından bakiye, son olarak da Alipay kullanılır.",
  "settings.modelProvider.codingPlan.paymentDialog.tipPeriodic":
    "Planı hizmet koşullarına uygun şekilde iptal edene kadar plan her ay yenilenir.",
  "settings.modelProvider.codingPlan.paymentDialog.title":
    "Otomatik yenilenen {product} planı",
  "settings.modelProvider.codingPlan.paymentTimeout":
    "Ödeme hâlâ beklemede. Ödeme sayfasındaki işlem tamamlandığında Coding Plan durumunuzu yeniden kontrol edin.",
  "settings.modelProvider.codingPlan.paypalApproveUrlMissing":
    "PayPal bir onay bağlantısı sağlamadı. Daha sonra tekrar deneyin.",
  "settings.modelProvider.codingPlan.paypalCancelled":
    "PayPal yetkilendirmesi iptal edildi. Tekrar denemek için PayPal'ı yeniden seçin.",
  "settings.modelProvider.codingPlan.paypalSetupRequired":
    "Ödemeye devam etmeden önce PayPal’ı yetkilendirin.",
  "settings.modelProvider.codingPlan.paypalSubscribeFailed":
    "PayPal aboneliği oluşturulamadı. PayPal yetkilendirmesinin tamamlandığından emin olun, ardından tekrar deneyin veya kartla ödeyin.",
  "settings.modelProvider.codingPlan.paypalUnsupported":
    "Bu hesap veya bölge için PayPal desteklenmiyor.",
  "settings.modelProvider.codingPlan.pendingOrder":
    "Tamamlanmamış bir siparişiniz var. Yeni bir satın alma işlemi başlatmadan önce bu siparişi tamamlayın veya iptal edin.",
  "settings.modelProvider.codingPlan.period.monthly": "Aylık",
  "settings.modelProvider.codingPlan.period.quarterly": "Üç aylık",
  "settings.modelProvider.codingPlan.period.yearly": "Yıllık",
  "settings.modelProvider.codingPlan.plansTitle": "Coding Plan",
  "settings.modelProvider.codingPlan.priceUnavailable":
    "Fiyat bilgisi alınamıyor",
  "settings.modelProvider.codingPlan.product.delay": "Başlangıç zamanı: {time}",
  "settings.modelProvider.codingPlan.product.firstPromo":
    "İlk aboneliğe özel indirim",
  "settings.modelProvider.codingPlan.product.forbidden":
    "Bu hesapla satın alınamaz",
  "settings.modelProvider.codingPlan.product.included": "Dâhil",
  "settings.modelProvider.codingPlan.product.soldOut": "Tükendi",
  "settings.modelProvider.codingPlan.product.subscribeNow": "Hemen abone ol",
  "settings.modelProvider.codingPlan.product.unavailable": "Satın alınamaz",
  "settings.modelProvider.codingPlan.product.unavailableTooltipLink":
    "Ayrıntıları görüntüle",
  "settings.modelProvider.codingPlan.product.unavailableTooltipPrefix":
    "Bu plan satın alınamaz. ",
  "settings.modelProvider.codingPlan.productsEmpty": "Kullanılabilir plan yok",
  "settings.modelProvider.codingPlan.productsEmptyDescription":
    "{provider} bu hesap için satın alınabilir herhangi bir Coding Plan seçeneği döndürmedi.",
  "settings.modelProvider.codingPlan.productsError": "Planlar yüklenemedi",
  "settings.modelProvider.codingPlan.productsLoading": "Coding Plan yükleniyor",
  "settings.modelProvider.codingPlan.productsLoadingDescription":
    "{provider} sağlayıcısından güncel planlar ve fiyatlar alınıyor.",
  "settings.modelProvider.codingPlan.productsLoginRequired":
    "Fiyatları ve satın alınabilir Coding Plan seçeneklerini güncellemek için {provider} hesabınızı yeniden bağlayın.",
  "settings.modelProvider.codingPlan.productsReconnectTitle":
    "Planları görmek için bağlanın",
  "settings.modelProvider.codingPlan.providerFormDescription":
    "Bu ayarları Coding Plan yönetir. Anahtarı elle girmek için API anahtarı bölümünü kullanın.",
  "settings.modelProvider.codingPlan.purchase.authStateError":
    "Oturum durumunuz okunamadı. Lütfen tekrar deneyin.",
  "settings.modelProvider.codingPlan.purchase.authStateRetry":
    "Oturum durumunu yeniden kontrol et",
  "settings.modelProvider.codingPlan.purchase.autoRenewPeriod":
    "Her {period} sonunda otomatik yenilenir",
  "settings.modelProvider.codingPlan.purchase.billingCycleDescription":
    "Fiyatlar ve indirimler ödemeden önce güncellenir. Nihai tutar ödeme adımında onaylanır.",
  "settings.modelProvider.codingPlan.purchase.billingCycleTitle":
    "Faturalandırma dönemini seçin",
  "settings.modelProvider.codingPlan.purchase.chooseBillingCycle":
    "{plan} için faturalandırma dönemini seçin",
  "settings.modelProvider.codingPlan.purchase.choosePlan": "Bir plan seçin",
  "settings.modelProvider.codingPlan.purchase.choosePlanDescription":
    "Önce planların kapasitesini karşılaştırın. Sonraki adımlarda faturalandırma dönemini ve nihai ödeme tutarını onaylayacaksınız.",
  "settings.modelProvider.codingPlan.purchase.comingSoon": "Yakında",
  "settings.modelProvider.codingPlan.purchase.continueToPayment": "Ödemeye geç",
  "settings.modelProvider.codingPlan.purchase.done": "Tamam",
  "settings.modelProvider.codingPlan.purchase.durationValue":
    "{duration} {unit}",
  "settings.modelProvider.codingPlan.purchase.fromPrice": "{price}+",
  "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "",
  "settings.modelProvider.codingPlan.purchase.individualsSectionTitle":
    "Bireysel kullanıcılar için",
  "settings.modelProvider.codingPlan.purchase.manageTeamPlan":
    "Ekip planını yönet",
  "settings.modelProvider.codingPlan.purchase.moreInfo": "Daha fazla bilgi",
  "settings.modelProvider.codingPlan.purchase.paymentConfirmTitle":
    "Ödemeyi onayla",
  "settings.modelProvider.codingPlan.purchase.paymentInProgress":
    "Ödeme işleniyor",
  "settings.modelProvider.codingPlan.purchase.paymentPolling":
    "Ödeme onayı bekleniyor",
  "settings.modelProvider.codingPlan.purchase.paymentPreparing":
    "Ödeme hazırlanıyor",
  "settings.modelProvider.codingPlan.purchase.paymentStarted":
    "Ödemeyi bu ödeme sayfasında tamamlayın",
  "settings.modelProvider.codingPlan.purchase.paymentStartedDescription":
    "Ödeme sağlayıcısı işlemi tamamlayana kadar bu paneli açık tutun. Ödeme başarıyla tamamlanmadan önce ödeme onay sayfasına dönebilirsiniz.",
  "settings.modelProvider.codingPlan.purchase.paymentTitle": "Ödeme",
  "settings.modelProvider.codingPlan.purchase.personal": "Bireysel",
  "settings.modelProvider.codingPlan.purchase.previewLoading":
    "Ödeme tutarı hesaplanıyor",
  "settings.modelProvider.codingPlan.purchase.previewLoadingDescription":
    "Lütfen bekleyin. Onay ve ödeme adımlarında aynı ödeme bilgileri kullanılır.",
  "settings.modelProvider.codingPlan.purchase.previewUnavailableDescription":
    "Ödeme tutarı alınamadı. Geri dönüp faturalandırma dönemini yeniden seçin.",
  "settings.modelProvider.codingPlan.purchase.pricingDescription":
    "Size en uygun planı bulun ve yapay zekâyla kodlamaya başlayın.",
  "settings.modelProvider.codingPlan.purchase.pricingTitle": "Fiyatlandırma",
  "settings.modelProvider.codingPlan.purchase.refreshNow": "Şimdi yenile",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCancel":
    "Bir sonraki yenilemeden önce plan yönetiminden otomatik yenilemeyi kapatabilirsiniz.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCharge":
    "İptal etmediğiniz sürece aboneliğiniz {price}{unit} üzerinden otomatik olarak yenilenir.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyPreview":
    "Nihai indirimler, mahsup edilecek tutarlar ve ödeme tutarı sonraki adımda ödeme önizlemesinde onaylanır.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyTitle":
    "Yenileme politikası",
  "settings.modelProvider.codingPlan.purchase.securityChecking":
    "Güvenlik doğrulaması bekleniyor",
  "settings.modelProvider.codingPlan.purchase.select": "Seç",
  "settings.modelProvider.codingPlan.purchase.selectPlan": "Seç",
  "settings.modelProvider.codingPlan.purchase.selected": "Seçili",
  "settings.modelProvider.codingPlan.purchase.servicePeriod": "Hizmet dönemi",
  "settings.modelProvider.codingPlan.purchase.statusActive": "Etkin",
  "settings.modelProvider.codingPlan.purchase.statusSyncing": "Eşitleniyor",
  "settings.modelProvider.codingPlan.purchase.successDescription":
    "Coding Plan ödemeniz başarıyla tamamlandı. Bu paneli kapattığınızda sağlayıcı durumu güncellenecek.",
  "settings.modelProvider.codingPlan.purchase.successRefreshingDescription":
    "Ödemeniz başarıyla tamamlandı. Plan durumu güncelleniyor. Bu paneli kapatabilirsiniz. Güncelleme sağlayıcı sayfasında devam edecek.",
  "settings.modelProvider.codingPlan.purchase.successTitle": "Ödeme başarılı",
  "settings.modelProvider.codingPlan.purchase.summaryBillingCycle":
    "Faturalandırma dönemi",
  "settings.modelProvider.codingPlan.purchase.summaryDueToday":
    "Bugün ödenecek tutar",
  "settings.modelProvider.codingPlan.purchase.summaryPlan": "Plan",
  "settings.modelProvider.codingPlan.purchase.summaryStatus": "Durum",
  "settings.modelProvider.codingPlan.purchase.team": "Ekipler",
  "settings.modelProvider.codingPlan.purchase.teamCardDescription":
    "Ortak kota, kullanıcı lisansı yönetimi ve merkezi faturalandırma.",
  "settings.modelProvider.codingPlan.purchase.teamDescription":
    "Kullanıcı lisansları, ortak kota ve merkezi faturalandırma daha sonra sunulacak.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeDescription":
    "BigModel ekip planı yönetim sayfasından kendinizi veya diğer üyeleri ekleyin. Atama tamamlandığında ekip kotası Quin’da kullanılabilir.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeTitle":
    "Ekip planınıza üye atayın",
  "settings.modelProvider.codingPlan.purchase.teamTitle": "Ekip planları",
  "settings.modelProvider.codingPlan.purchase.teamsSectionTitle":
    "Ekipler için",
  "settings.modelProvider.codingPlan.purchase.termsAccepted":
    "Yenileme politikasını ve abonelik koşullarını anladım ve kabul ediyorum.",
  "settings.modelProvider.codingPlan.purchase.title": "Coding Plan’ı yükselt",
  "settings.modelProvider.codingPlan.purchaseBanner.personalDescription":
    "Bireysel geliştiriciler için kişiye özel Coding Plan kotası.",
  "settings.modelProvider.codingPlan.purchaseBanner.personalTitle":
    "Bireysel kullanıcılar için",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanDescription":
    "Platformun amiral gemisi GLM modeline ayrılan kotayı ücretsiz deneyin.",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanTitle":
    "Başlangıç Planı",
  "settings.modelProvider.codingPlan.purchaseBanner.teamAdvancedDescription":
    "Yoğun iş yükü için daha yüksek kotaya ve esnek kullanıcı lisanslarına ihtiyaç duyan mühendislik ekipleri için.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamDescription":
    "Ekiplerin birlikte çalışması için kullanıcı lisansları ve merkezi faturalandırma.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamStandardDescription":
    "Ortak kota ve kullanıcı lisansı yönetimine ihtiyaç duyan küçük ekipler için.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamTitle": "Ekipler için",
  "settings.modelProvider.codingPlan.purchaseBanner.temporarilySoldOut":
    "Geçici olarak tükendi",
  "settings.modelProvider.codingPlan.purchaseConnectRequiredShort":
    "Satın almak için bağlan",
  "settings.modelProvider.codingPlan.purchaseLoginRequired":
    "Hesabınızı yeniden bağlayıp tekrar deneyin.",
  "settings.modelProvider.codingPlan.purchaseLoginRequiredShort":
    "Satın almak için oturum aç",
  "settings.modelProvider.codingPlan.purchased": "Satın alındı",
  "settings.modelProvider.codingPlan.recheck": "Yeniden kontrol et",
  "settings.modelProvider.codingPlan.reconnectToViewPlans": "Yeniden bağlan",
  "settings.modelProvider.codingPlan.renew": "Yenile",
  "settings.modelProvider.codingPlan.renewsAt": "Yenileme tarihi: {date}",
  "settings.modelProvider.codingPlan.retry": "Tekrar dene",
  "settings.modelProvider.codingPlan.securityVerificationCancelled":
    "Güvenlik doğrulaması iptal edildi.",
  "settings.modelProvider.codingPlan.securityVerificationFailed":
    "Güvenlik doğrulaması başarısız oldu. Biraz sonra tekrar deneyin.",
  "settings.modelProvider.codingPlan.securityVerificationRequired":
    "Satın alma işlemine devam etmeden önce güvenlik doğrulamasını tamamlayın.",
  "settings.modelProvider.codingPlan.start.enabled": "Etkin",
  "settings.modelProvider.codingPlan.start.freeBadge": "Ücretsiz",
  "settings.modelProvider.codingPlan.start.freeEquityDetails":
    "Oturum açtıktan sonra temel kodlama yeteneklerini kullanabilirsiniz.",
  "settings.modelProvider.codingPlan.start.freeEquityTitle":
    "Ücretsiz Başlangıç Planı",
  "settings.modelProvider.codingPlan.start.loginEnable":
    "Etkinleştirmek için bağlan",
  "settings.modelProvider.codingPlan.start.loginTrial": "Z.ai'ye bağlan",
  "settings.modelProvider.codingPlan.startPlan.expiredAction": "Sona erdi",
  "settings.modelProvider.codingPlan.startPlan.expiredBadge": "Süresi doldu",
  "settings.modelProvider.codingPlan.status.checking": "Kontrol ediliyor...",
  "settings.modelProvider.codingPlan.status.disconnected": "Bağlı değil",
  "settings.modelProvider.codingPlan.status.loginRequired": "Oturum açık değil",
  "settings.modelProvider.codingPlan.status.notPurchased":
    "Abonelik yok. Abone olduğunuzda etkinleştirilir.",
  "settings.modelProvider.codingPlan.status.purchased": "Abonelik etkin",
  "settings.modelProvider.codingPlan.status.teamExpired":
    "Ekip planının süresi doldu. Ekip yöneticinizle iletişime geçin.",
  "settings.modelProvider.codingPlan.status.teamUnavailable":
    "Size bir ekip planı atanmamış. Ekip yöneticinizle iletişime geçin.",
  "settings.modelProvider.codingPlan.status.unavailable": "Veriler alınamadı",
  "settings.modelProvider.codingPlan.status.unsupported":
    "Henüz desteklenmiyor",
  "settings.modelProvider.codingPlan.subscribe": "Abone ol",
  "settings.modelProvider.codingPlan.subscriptionBusy":
    "Abonelik hizmeti meşgul",
  "settings.modelProvider.codingPlan.subscriptionBusyButton": "Sistem meşgul",
  "settings.modelProvider.codingPlan.switchAccount": "Hesap değiştir",
  "settings.modelProvider.codingPlan.systemBusy":
    "Sistem meşgul. Lütfen daha sonra tekrar deneyin.",
  "settings.modelProvider.codingPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.codingPlan.unit.cny.month": "/ay",
  "settings.modelProvider.codingPlan.unit.cny.quarter": "/3 ay",
  "settings.modelProvider.codingPlan.unit.cny.year": "/yıl",
  "settings.modelProvider.codingPlan.unit.usd.month": "/ay",
  "settings.modelProvider.codingPlan.unit.usd.quarter": "/3 ay",
  "settings.modelProvider.codingPlan.unit.usd.year": "/yıl",
  "settings.modelProvider.codingPlan.upgrade": "Yükselt",
  "settings.modelProvider.codingPlan.useApiKeyProvider": "API anahtarı kullan",
  "settings.modelProvider.codingPlan.viewPrices": "Fiyatları görüntüle",
  "settings.modelProvider.codingPlan.webview.authInjectFailed":
    "Plan sayfasında oturum açılamadı. Lütfen tekrar deneyin.",
  "settings.modelProvider.codingPlan.webview.loadFailed":
    "Plan sayfası yüklenemedi.",
  "settings.modelProvider.codingPlan.webview.openWebsite":
    "Resmî web sitesinden satın al",
  "settings.modelProvider.codingPlan.webview.retry": "Tekrar dene",
  "settings.modelProvider.codingPlan.webview.title": "Planı yükselt",
  "settings.modelProvider.codingPlan.zai.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.zai.plan.lite.summary":
    "Temel kullanım sınırları",
  "settings.modelProvider.codingPlan.zai.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.zai.plan.max.summary":
    "Pro planının tüm avantajları ve Lite planının 20 katı kullanım hakkı",
  "settings.modelProvider.codingPlan.zai.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.zai.plan.pro.summary":
    "Lite planının tüm avantajları ve Lite planının 5 katı kullanım hakkı",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail0":
    "Temel kullanım hakkı dâhil",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail1":
    "Küçük kod depolarında adım adım geliştirme",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail2":
    "En yeni modellere kademeli erişim",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail3":
    "20+ kodlama aracı",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail0":
    "Lite kullanım hakkının 20 katı",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail1":
    "Orta ve büyük ölçekli kod depolarında çalışma",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail2":
    "Modellere ilk erişim",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail3":
    "Yoğun saatlerde öncelik",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail0":
    "Lite kullanım hakkının 5 katı",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail1":
    "Orta ölçekli kod depolarında geliştirme",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail2":
    "Modellere öncelikli erişim",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail3":
    "Özenle seçilmiş MCP araçları",
  "settings.modelProvider.codingPlan.zaiOverseasPaymentRequired":
    "Z.ai küresel planları için ödemeyi PayPal veya resmi Z.ai ödeme sayfası üzerinden tamamlamanız gerekir. Alipay sözleşme onay süreci bu planlarda kullanılamaz.",
  "settings.modelProvider.connectionMode": "Bağlantı modu",
  "settings.modelProvider.connectionMode.apiKeyBadge": "API",
  "settings.modelProvider.connectionMode.codingPlan": "Bireysel Plan",
  "settings.modelProvider.connectionMode.codingPlanBadge": "Bireysel",
  "settings.modelProvider.connectionMode.loadFailed":
    "Bağlantı ayarları yüklenemedi",
  "settings.modelProvider.connectionMode.noAvailablePlan":
    "Kullanılabilir plan yok",
  "settings.modelProvider.connectionMode.oauth": "OAuth",
  "settings.modelProvider.connectionMode.startPlan": "Başlangıç Planı",
  "settings.modelProvider.connectionMode.startPlanBadge": "Ücretsiz",
  "settings.modelProvider.connectionMode.startPlanCount":
    "Başlangıç Planı × {count}",
  "settings.modelProvider.connectionMode.switchToStartPlan":
    "Başlangıç Planı'na geç",
  "settings.modelProvider.connectionMode.switchToStartPlanPrefix":
    "Şu plana geç:",
  "settings.modelProvider.connectionMode.teamPlan": "Ekip Planı",
  "settings.modelProvider.connectionMode.teamPlanBadge": "Ekip",
  "settings.modelProvider.connectionMode.usageBasedApi": "Kullanıma dayalı API",
  "settings.modelProvider.connectionSuggestionStale":
    "Planın kullanılabilirliği değişti. Model ayarlarından bir bağlantı seçin.",
  "settings.modelProvider.connectionSwitchFailed":
    "Plan değiştirilemedi. Önceki bağlantı korundu. Yeniden deneyin.",
  "settings.modelProvider.connectionUnavailable":
    "Seçili bağlantı kullanılamıyor. Başka bir bağlantı seçin.",
  "settings.modelProvider.connectionUnavailableNotice":
    "Mevcut plan kullanılamıyor.",
  "settings.modelProvider.contextWindow": "Bağlam penceresi",
  "settings.modelProvider.contextWindowBadgeLabel": "Bağlam penceresi: {value}",
  "settings.modelProvider.createCustomProvider": "Özel sağlayıcı oluştur",
  "settings.modelProvider.customTitle": "Özel sağlayıcılar",
  "settings.modelProvider.delete": "Sil",
  "settings.modelProvider.deleteConfirm": '"{name}" silinsin mi?',
  "settings.modelProvider.deleteConfirmAction": "Sağlayıcıyı sil",
  "settings.modelProvider.deleteConfirmDescription":
    "Bu işlem özel sağlayıcı yapılandırmasını kaldırır. Geçerli ayarlar sayfasındaki ilgili düzenlemeler otomatik olarak geri yüklenmez.",
  "settings.modelProvider.deleteConfirmTitle":
    '"{name}" sağlayıcısı silinsin mi?',
  "settings.modelProvider.disableAction": "Devre dışı bırak",
  "settings.modelProvider.disableProvider": "Sağlayıcıyı devre dışı bırak",
  "settings.modelProvider.disabledStatus": "Devre dışı",
  "settings.modelProvider.discovery.already": "{model} (zaten eklendi)",
  "settings.modelProvider.discovery.button": "Model listesini al",
  "settings.modelProvider.picker.title": "Model seç",
  "settings.modelProvider.picker.lead":
    "Eklemek istediğiniz modelleri işaretleyin; listede olanlar tekrar eklenmez.",
  "settings.modelProvider.picker.search": "Model ara",
  "settings.modelProvider.picker.selectAll": "Tümünü seç",
  "settings.modelProvider.picker.selectNone": "Seçimi temizle",
  "settings.modelProvider.picker.selectedCount": "{selected}/{total} seçili",
  "settings.modelProvider.picker.onlySelected": "Yalnızca seçilenleri göster",
  "settings.modelProvider.picker.notInProvider": "Sağlayıcının döndürmediği modeller",
  "settings.modelProvider.picker.fromProvider": "Sağlayıcıdan",
  "settings.modelProvider.picker.apply": "Uygula",
  "settings.modelProvider.picker.refresh": "Yenile",
  "settings.modelProvider.picker.loading": "Modeller alınıyor…",
  "settings.modelProvider.picker.empty": "Eşleşen model yok",
  "settings.modelProvider.discovery.detail.context": "{tokens}k bağlam",
  "settings.modelProvider.discovery.detail.tools": "araçlar",
  "settings.modelProvider.discovery.detail.vision": "görü",
  "settings.modelProvider.discovery.found":
    "Uç nokta {count} model sunuyor; eklemek için birine tıklayın",
  "settings.modelProvider.edit": "Düzenle",
  "settings.modelProvider.editModel": "Model ayarlarını düzenle",
  "settings.modelProvider.editModelDescription":
    "Bu modelin bağlam penceresini düzenleyin.",
  "settings.modelProvider.empty": "Henüz özel model sağlayıcısı yok",
  "settings.modelProvider.enableAction": "Etkinleştir",
  "settings.modelProvider.enableCurrentPlan": "Mevcut planı etkinleştir",
  "settings.modelProvider.enableModel": "Etkinleştir",
  "settings.modelProvider.enableProvider": "Sağlayıcıyı etkinleştir",
  "settings.modelProvider.enabledStatus": "Etkin",
  "settings.modelProvider.endpointNoMatch": "Eşleşen uç nokta yok",
  "settings.modelProvider.endpointPath": "Uç nokta yolu: {format}",
  "settings.modelProvider.fieldHelp": "{field} hakkında",
  "settings.modelProvider.followRecommendedConfig": "Akıllı yapılandırma",
  "settings.modelProvider.geminiEndpoint": "Gemini uç noktası",
  "settings.modelProvider.geminiEndpointPlaceholder":
    "Örn. https://generativelanguage.googleapis.com",
  "settings.modelProvider.getApiKey": "API anahtarı al",
  "settings.modelProvider.help.advanced":
    "**MFJS araç şeması**: Moonshot'ın Kimi model API'sinde yaygın olarak kullanılan Moonshot Flavored JSON Schema biçimiyle uyumluluğu etkinleştirir. Yalnızca model API'si bu biçimi gerektiriyorsa etkinleştirin.",
  "settings.modelProvider.help.capabilities":
    "- **Yapılandırılmış çıktı**: Çıktı alanlarının, türlerinin ve yapısının JSON Schema ile sınırlandırılmasını destekler.\n- **Yerleşik web araması**: Model API'sinin yerleşik web arama yeteneğini destekler.\n- **Sohbet sırasında sistem mesajları**: Sohbet devam ederken sistem talimatları eklenmesini destekler.\n\nModelin desteklemediği yetenekleri etkinleştirmeyin.",
  "settings.modelProvider.help.contextWindow":
    "Modelin tek seferde işleyebildiği bağlamın token cinsinden boyutu. Quin, bağlamı yönetmek için bu değeri kullanır.\nModelin gerçek sınırını aşmayın.",
  "settings.modelProvider.help.followRecommendedConfig":
    "Model kimliğine, temel URL'ye ve API biçimine göre önerilen yapılandırmayı bulur. Quin önerileri sürekli günceller ve bu güncellemeleri ayarlarınızla otomatik olarak eşitler.\nBir ayarı elle değiştirdiğinizde o ayarı artık siz yönetirsiniz ve öneri güncellemeleri o ayara uygulanmaz. Akıllı yapılandırma diğer ayarları yönetmeye devam eder.",
  "settings.modelProvider.help.inputModalities":
    "Modelin alabileceği içerik türlerini belirleyin:\n\n- **Metin**: Metin içeriği alır. Zorunludur.\n- **Görseller**: Görsel içerik alır.\n- **Video**: Video içeriği alır.\n- **PDF**: PDF belgelerini doğrudan alır.",
  "settings.modelProvider.help.maxOutputTokens":
    "Modelin tek bir isteğe yanıt olarak üretebileceği en yüksek token sayısı.\nModelin gerçek sınırını aşmayın.",
  "settings.modelProvider.help.outputModalities":
    "Modelin yanıtlarında kullandığı içerik türü. Şu anda yalnızca metin destekleniyor.",
  "settings.modelProvider.help.pricing":
    "Yetenek başına birim fiyat girin: metin milyon token başına, görsel görsel başına, video saniye başına, konuşma dakika veya bin karakter başına. Alanı boş bırakmak yapılandırılmadı anlamına gelir — maliyet 0 değil bilinmiyor olarak raporlanır; açık 0 ücretsiz demektir.",
  "settings.modelProvider.help.reasoningLevelMapping":
    "Geçerli akıl yürütme düzeyini (`reasoningLevel`) model API'sinin istek alanlarıyla eşleştirmek için bir CEL ifadesi kullanın. İfadenin döndürdüğü JSON nesnesi, gönderilen isteğin gövdesiyle birleştirilir.",
  "settings.modelProvider.help.reasoningLevelsOrdered":
    "Sohbette seçilebilecek akıl yürütme düzeylerini belirleyin. **Düzeyler, akıl yürütme çabasına göre düşükten yükseğe sıralanmalıdır**.\nModelin desteklemediği akıl yürütme düzeylerini yapılandırmayın.",
  "settings.modelProvider.inputModalities": "Girdi türleri",
  "settings.modelProvider.mappingNotSet": "Ayarlanmadı",
  "settings.modelProvider.maxOutputTokens": "En yüksek çıktı token sayısı",
  "settings.modelProvider.modality.audio": "Ses",
  "settings.modelProvider.modality.image": "Görsel",
  "settings.modelProvider.modality.pdf": "PDF",
  "settings.modelProvider.modality.text": "Metin",
  "settings.modelProvider.modality.video": "Video",
  "settings.modelProvider.modelApiFormat.anthropic": "Anthropic Messages",
  "settings.modelProvider.modelApiFormat.openaiCompatible": "OpenAI uyumlu",
  "settings.modelProvider.modelApiFormat.openaiResponses": "OpenAI Responses",
  "settings.modelProvider.modelConfigIncomplete": "Model yapılandırması eksik",
  "settings.modelProvider.modelDefaultsLoaded":
    "Bu modele uygun akıllı yapılandırma bulundu",
  "settings.modelProvider.modelDeleteFailure":
    "{provider} / {model} silinemedi: {error}",
  "settings.modelProvider.modelDeleteSuccess": "{provider} / {model} silindi",
  "settings.modelProvider.modelDeleting": "{provider} / {model} siliniyor...",
  "settings.modelProvider.modelDisplayName": "Görünen ad",
  "settings.modelProvider.modelId": "Model kimliği",
  "settings.modelProvider.modelMetadata.invalid.contextWindow":
    "Bağlam penceresinin boyutu pozitif bir tam sayı olmalıdır",
  "settings.modelProvider.modelMetadata.invalid.id": "Model kimliği zorunludur",
  "settings.modelProvider.modelMetadata.invalid.inputModalities":
    "Girdi türleri arasında metin bulunmalıdır",
  "settings.modelProvider.modelMetadata.invalid.kinds":
    "En az bir API biçimi seçin",
  "settings.modelProvider.modelMetadata.invalid.maxOutputTokens":
    "En yüksek çıktı token sayısı pozitif bir tam sayı olmalıdır",
  "settings.modelProvider.modelMetadata.invalid.pricing":
    "Fiyatlar negatif olmayan sayılar olmalıdır; metin fiyatı hem giriş hem çıkış fiyatı gerektirir",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelMap":
    "Akıl yürütme parametrelerinin eşleştirmesi geçersiz",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelValues":
    "Akıl yürütme düzeyleri boş bırakılamaz ve tekrarlanamaz",
  "settings.modelProvider.modelPricingMissing":
    "Henüz fiyat yok: bu modelin maliyeti bilinmiyor (0 değil) olarak kaydedilir. Burada tutarları görmek için model ayarlarında fiyat girin.",
  "settings.modelProvider.modelSaveFailure":
    "{provider} / {model} kaydedilemedi: {error}",
  "settings.modelProvider.modelSaveSuccess": "{provider} / {model} kaydedildi",
  "settings.modelProvider.modelSaving": "{provider} / {model} kaydediliyor...",
  "settings.modelProvider.models": "Model listesi",
  "settings.modelProvider.modelsCount": "{count} model",
  "settings.modelProvider.modelsEmpty":
    "Henüz model yapılandırılmadı. Sohbette kullanmak için bir model ekleyin.",
  "settings.modelProvider.modelsPlaceholder": "Her satıra bir model adı",
  "settings.modelProvider.name": "Ad",
  "settings.modelProvider.namePlaceholder": "Örn. Z.ai GLM",
  "settings.modelProvider.navigationUnavailable":
    "İstenen sağlayıcı kullanılamıyor. Başka bir sağlayıcı seçin.",
  "settings.modelProvider.newProviderName": "Yeni sağlayıcı",
  "settings.modelProvider.openaiEndpoint": "OpenAI uç noktası",
  "settings.modelProvider.openaiEndpointPlaceholder":
    "Örn. https://api.openai.com/v1",
  "settings.modelProvider.or": "veya",
  "settings.modelProvider.otherSettings": "Diğer ayarlar",
  "settings.modelProvider.outputModalities": "Çıktı türleri",
  "settings.modelProvider.planCard.codingPlan": "Coding Plan",
  "settings.modelProvider.planCard.startPlan": "Başlangıç Planı",
  "settings.modelProvider.planCard.usage.fiveHour": "5 saatlik kullanım",
  "settings.modelProvider.planCard.usage.totalTokens": "Toplam token sayısı",
  "settings.modelProvider.planCard.usage.week": "1 haftalık kullanım",
  "settings.modelProvider.presetDescription":
    "OAuth destekli yapılandırma sunan yerleşik Z.ai ve BigModel sağlayıcıları.",
  "settings.modelProvider.presetEmpty":
    "Henüz eşitlenmedi. Önce OAuth ile oturum açın.",
  "settings.modelProvider.presetTitle": "Sağlayıcılar",
  "settings.modelProvider.pricing": "Fiyatlandırma (maliyet muhasebesi)",
  "settings.modelProvider.pricing.currency":
    "Yalnızca sayı; para birimi dağıtımınızın faturalandırdığı birimdir.",
  "settings.modelProvider.pricing.field.embedding.inputPerMillionTokens":
    "Giriş (milyon token başına)",
  "settings.modelProvider.pricing.field.image.perImage": "Görsel başına",
  "settings.modelProvider.pricing.field.stt.perMinute":
    "Dakika başına (bu ikisinden en az biri)",
  "settings.modelProvider.pricing.field.stt.perThousandChars":
    "Bin karakter başına",
  "settings.modelProvider.pricing.field.text.cachedInputPerMillionTokens":
    "Önbellekli giriş (milyon token başına, isteğe bağlı)",
  "settings.modelProvider.pricing.field.text.inputPerMillionTokens":
    "Giriş (milyon token başına)",
  "settings.modelProvider.pricing.field.text.outputPerMillionTokens":
    "Çıkış (milyon token başına)",
  "settings.modelProvider.pricing.field.tts.perMinute":
    "Dakika başına (bu ikisinden en az biri)",
  "settings.modelProvider.pricing.field.tts.perThousandChars":
    "Bin karakter başına",
  "settings.modelProvider.pricing.field.video.perSecond": "Saniye başına",
  "settings.modelProvider.pricing.group.embedding": "Gömme",
  "settings.modelProvider.pricing.group.image": "Görsel üretimi",
  "settings.modelProvider.pricing.group.stt": "Konuşmadan metne (STT)",
  "settings.modelProvider.pricing.group.text": "Metin",
  "settings.modelProvider.pricing.group.tts": "Metinden konuşmaya (TTS)",
  "settings.modelProvider.pricing.group.video": "Video üretimi",
  "settings.modelProvider.pricing.hint":
    "Fiyatlar yalnızca yerel maliyet muhasebesi için kullanılır ve sağlayıcıya asla gönderilmez. Kullanmamak için boş bırakın.",
  "settings.modelProvider.providerSaveFailure":
    "{provider} kaydedilemedi: {error}",
  "settings.modelProvider.providerSaveSuccess": "{provider} kaydedildi",
  "settings.modelProvider.providerSaving": "{provider} kaydediliyor...",
  "settings.modelProvider.readOnlyField": "{field} (salt okunur)",
  "settings.modelProvider.readyStatus": "Hazır",
  "settings.modelProvider.reasoning": "Akıl yürütme ayarları",
  "settings.modelProvider.reasoningLevelAdd": "Akıl yürütme düzeyi ekle",
  "settings.modelProvider.reasoningLevelDelete": "Akıl yürütme düzeyini sil",
  "settings.modelProvider.reasoningLevelMapping":
    "Akıl yürütme parametrelerini eşleştirme",
  "settings.modelProvider.reasoningLevelOptionSpecJson":
    "Akıl yürütme düzeyi seçeneklerinin JSON tanımı",
  "settings.modelProvider.reasoningLevelsOrdered":
    "Akıl yürütme düzeyleri (düşükten yükseğe)",
  "settings.modelProvider.refresh": "Yenile",
  "settings.modelProvider.renameProvider": "Yeniden adlandır",
  "settings.modelProvider.reorderModel":
    "Sırasını değiştirmek için modeli sürükleyin",
  "settings.modelProvider.reorderProvider":
    "Sırasını değiştirmek için sağlayıcıyı sürükleyin",
  "settings.modelProvider.requiresMfjsToolSchema": "MFJS araç şeması",
  "settings.modelProvider.resetForm": "Formu sıfırla",
  "settings.modelProvider.restoreConfig": "Geri yükle",
  "settings.modelProvider.restoreDefaultAction": "Varsayılana dön",
  "settings.modelProvider.save": "Kaydet",
  "settings.modelProvider.slot.haiku": "Haiku (hafif görevler)",
  "settings.modelProvider.slot.opus": "Opus (karmaşık görevler)",
  "settings.modelProvider.slot.reasoning": "Reasoning (akıl yürütme görevleri)",
  "settings.modelProvider.slot.sonnet": "Sonnet (genel görevler)",
  "settings.modelProvider.startPlan.balance.remaining": "{value} token kaldı",
  "settings.modelProvider.startPlan.balance.title": "Bugünkü bakiye",
  "settings.modelProvider.startPlan.balance.used": "{value} kullanıldı",
  "settings.modelProvider.startPlan.compatibility":
    "BYOK ve BYOA desteklenir. Quin temel URL'yi, API biçimini ve API anahtarını otomatik olarak yönetir.",
  "settings.modelProvider.startPlan.eligibleNewUser": "Yeni kullanıcı",
  "settings.modelProvider.startPlan.expiresAt": "Bitiş tarihi: {date}",
  "settings.modelProvider.startPlan.highlight.metering.description":
    "Kullanım ölçümü yalnızca platformdaki amiral gemisi GLM modelleri kullanıldıktan sonra başlar.",
  "settings.modelProvider.startPlan.highlight.metering.label":
    "Kullanım ölçümü",
  "settings.modelProvider.startPlan.highlight.metering.value":
    "Platform modeli kullanıldıktan sonra",
  "settings.modelProvider.startPlan.highlight.quota.description":
    "Platformdaki amiral gemisi GLM modelleri, günlük 3 milyon tokenlık deneme kotasını paylaşır.",
  "settings.modelProvider.startPlan.highlight.quota.label": "Günlük kota",
  "settings.modelProvider.startPlan.highlight.quota.value":
    "Günde 3 milyon token",
  "settings.modelProvider.startPlan.highlight.trial.description":
    "Deneme süresi Quin 3.x'te oturum açtıktan sonra başlar.",
  "settings.modelProvider.startPlan.highlight.trial.label": "Deneme süresi",
  "settings.modelProvider.startPlan.highlight.trial.value": "5 takvim günü",
  "settings.modelProvider.startPlan.login": "Oturum aç",
  "settings.modelProvider.startPlan.meta.today": "Bugün",
  "settings.modelProvider.startPlan.meta.tomorrow": "Yarın",
  "settings.modelProvider.startPlan.pendingUntil":
    "{date} tarihine kadar beklemede",
  "settings.modelProvider.startPlan.preview.entitlementGroup.each":
    "{models}: her biri için {quota}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.single":
    "{model} {quota}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.daily":
    "Günlük kota · {details}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.generic":
    "Kota · {details}",
  "settings.modelProvider.startPlan.preview.period.daily": "Günde {unit}",
  "settings.modelProvider.startPlan.preview.unit.tokens": "token",
  "settings.modelProvider.startPlan.quotaSectionTitle": "Deneme planı",
  "settings.modelProvider.startPlan.refreshEntitlement":
    "Erişim haklarını yenile",
  "settings.modelProvider.startPlan.status.expired":
    "Başlangıç Planı'nın süresi doldu",
  "settings.modelProvider.startPlan.status.loginExpired":
    "Oturumunuzun süresi doldu. Lütfen yeniden oturum açın.",
  "settings.modelProvider.startPlan.status.loginRequired":
    "Başlangıç Planı'nı görüntülemek ve kullanmak için oturum açın",
  "settings.modelProvider.startPlan.status.noPlan":
    "Kullanılabilir Başlangıç Planı yok",
  "settings.modelProvider.startPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.supportsJsonSchemaOutput": "Yapılandırılmış çıktı",
  "settings.modelProvider.supportsMidConversationSystem":
    "Sohbet sırasında sistem mesajları",
  "settings.modelProvider.supportsNativeWebSearch": "Yerleşik web araması",
  "settings.modelProvider.supportsToolCall": "Araç çağrıları",
  "settings.modelProvider.switchConnection": "“{connection}” bağlantısına geç",
  "settings.modelProvider.templateCreateFailed":
    "Sağlayıcı oluşturulamadı: Kişisel sağlayıcı yapılandırması geçersiz.",
  "settings.modelProvider.templateCreateRetry": "Tekrar dene",
  "settings.modelProvider.templateGroup.other": "Diğer",
  "settings.modelProvider.templateGroup.zhipu": "Zhipu",
  "settings.modelProvider.templatePickerBack": "Sağlayıcı ayrıntılarına dön",
  "settings.modelProvider.templatePickerTitle": "Sağlayıcı ekle",
  "settings.modelProvider.testModel": "Modeli test et",
  "settings.modelProvider.testModel.connectingWithIdentity":
    "{provider} / {model} test ediliyor",
  "settings.modelProvider.testModel.enableProviderFirst":
    "Önce sağlayıcıyı etkinleştirin",
  "settings.modelProvider.testModel.error.auth": "Kimlik doğrulama başarısız",
  "settings.modelProvider.testModel.error.model_not_found": "Model bulunamadı",
  "settings.modelProvider.testModel.error.network": "Ağ hatası",
  "settings.modelProvider.testModel.error.noEndpoint":
    "Uç nokta yapılandırılmamış",
  "settings.modelProvider.testModel.error.rate_limit":
    "İstek hızı sınırına ulaşıldı",
  "settings.modelProvider.testModel.error.server": "Sunucu hatası",
  "settings.modelProvider.testModel.error.unknown": "Test başarısız",
  "settings.modelProvider.testModel.failed": "Bağlantı kurulamadı",
  "settings.modelProvider.testModel.failedWithIdentity":
    "{provider} / {model} bağlantısı kurulamadı: {reason}",
  "settings.modelProvider.testModel.localWorkspaceUnavailable":
    "Bağlantı testi için kullanılabilir bir yerel çalışma alanı yok.",
  "settings.modelProvider.testModel.modelUnavailable":
    "Bu model için şu anda bağlantı testi yapılamıyor.",
  "settings.modelProvider.testModel.providerUnavailable":
    "Bu sağlayıcı için şu anda bağlantı testi yapılamıyor.",
  "settings.modelProvider.testModel.successWithIdentity":
    "{provider} / {model} bağlantısı kuruldu",
  "settings.modelProvider.unavailableStatus": "Hazır değil",
  "settings.modelProvider.usageQuery.accountOauth":
    "Geçerli hesap oturumunu kullan",
  "settings.modelProvider.usageQuery.configured": "Yapılandırıldı",
  "settings.modelProvider.usageQuery.dedicatedHint":
    "Kota sorgusu, şifreli saklanan ayrı kimlik bilgileri gerektirir.",
  "settings.modelProvider.usageQuery.description":
    "Bu sağlayıcının kalan kotasını besteci kullanım çubuğunda göster.",
  "settings.modelProvider.usageQuery.enabled": "Kota sorgusunu etkinleştir",
  "settings.modelProvider.usageQuery.needAllFields":
    "Tüm kimlik bilgisi alanlarını doldurun",
  "settings.modelProvider.usageQuery.placeholder":
    "Yapılandırıldı; korumak için boş bırakın",
  "settings.modelProvider.usageQuery.reuseApiKey":
    "Geçerli API anahtarını otomatik olarak yeniden kullan",
  "settings.modelProvider.usageQuery.save": "Kimlik bilgilerini kaydet",
  "settings.modelProvider.usageQuery.saveFailed":
    "Kullanım sorgusu kimlik bilgileri kaydedilemedi: {error}",
  "settings.modelProvider.usageQuery.saved":
    "Kullanım sorgusu kimlik bilgileri kaydedildi",
  "settings.modelProvider.usageQuery.saving": "Kimlik bilgileri kaydediliyor…",
  "settings.modelProvider.usageQuery.test": "Sorguyu dene",
  "settings.modelProvider.usageQuery.testFailed": "Deneme başarısız: {error}",
  "settings.modelProvider.usageQuery.testSucceeded": "Sorgu başarılı",
  "settings.modelProvider.usageQuery.testSuccess": "Kota sorgusu başarılı",
  "settings.modelProvider.usageQuery.testing": "Kota sorgulanıyor…",
  "settings.modelProvider.usageQuery.title": "Kullanım kotası sorgusu",
  "settings.modelProvider.usageQuery.unsupported": "Henüz kullanılamıyor",
  "settings.modelProvider.usageQuery.unverified":
    "Bu sağlayıcının uç noktası doğrulanmamış",
  "settings.modelProvider.useSubscription": "Aboneliği kullan",
  "settings.modelProvider.viewUsage": "Kullanımı görüntüle",
  "settings.modelProviderDescription":
    "Özel model sağlayıcılarını yönetin. Yapılandırdığınız sağlayıcıları sohbet sırasında seçebilirsiniz.",
  "settings.modelProviderTitle": "Model ayarları",
  "settings.nativeSearchEnhancements": "Geliştirilmiş Find ve Grep",
  "settings.nativeSearchEnhancementsDescription":
    "Yeni oturumlarda ve uygulama yeniden başlatıldığında geri yüklenen oturumlarda geliştirilmiş Find ve Grep araçlarını kullanın. Etkin oturumlar mevcut ayarlarını korur. Windows’ta Find değişmez.",
  "settings.nav.appearanceDescription":
    "Tema, arayüz yazı boyutu ve kod görünümü",
  "settings.nav.generalDescription": "Dil ve geçerli pencerenin davranışı",
  "settings.navLabel": "Bölümler",
  "settings.networkAllowlist": "İzinli ana bilgisayarlar",
  "settings.networkAllowlistDescription":
    "Yalnızca çevrimdışı mod açıkken geçerlidir. Her giriş bir ana bilgisayarı ve alt alan adlarını kapsar; virgül veya boşlukla ayırın.",
  "settings.networkAllowlistPlaceholder":
    "örn. api.internal.example, registry.corp.test",
  "settings.notification": "Görev bildirimleri",
  "settings.notificationDescription":
    "Bir görev tamamlandığında, başarısız olduğunda veya onay gerektirdiğinde masaüstü bildirimi gönderin.",
  "settings.notificationSound": "Bildirim sesi",
  "settings.notificationSoundDescription":
    "Bildirimler açıkken görev bildirimlerinin sesini ayrıca kapatabilirsiniz.",
  "settings.offPeakTasks": "Yoğun olmayan saat görevleri",
  "settings.offPeakTasks.saveError":
    "Yoğun olmayan saat görevi ayarı kaydedilemedi",
  "settings.offPeakTasksDescription":
    "Yoğun olmayan saat görevleri bir Coding Plan hesabı ve yoğun olmayan saat ağ geçidi gerektirir; Quin Work bunları sağlamaz, bu nedenle özellik kaldırıldı.",
  "settings.offlineMode": "Çevrimdışı mod",
  "settings.offlineModeDescription":
    "Bu makineye (localhost, 127.x, ::1) ve izinli ana bilgisayarlara giden istekler dışında tüm dışa giden istekleri engeller. Çalıştırmaları tamamen yerel tutmak için kullanın. Etkinleşmesi için uygulamayı yeniden başlatın.",
  "settings.onboarding": "Başlangıç sihirbazı",
  "settings.onboardingDescription":
    "Rolünüzü, arayüz modunu ve tercihlerinizi yeniden seçin. Verileri içe aktarmak için taşıma ayarlarını kullanın.",
  "settings.onboardingOpen": "Başlangıç sihirbazını aç",
  "settings.performanceMode": "Performans modu",
  "settings.performanceModeDescription":
    "Performansı artırmak için görüntülenen çıktıyı sadeleştirir.",
  "settings.persona.assistantName": "Asistan adı",
  "settings.persona.assistantNameHint":
    "Kendini tanıtırken kullandığı ad. Varsayılan olan Quin Work için boş bırakın.",
  "settings.persona.assistantNamePlaceholder": "örn. Quin Work",
  "settings.persona.autonomy": "Çalışma tarzı",
  "settings.persona.autonomy.act-first":
    "Önce harekete geç: yalnızca yıkıcı, geri alınamaz veya kapsam dışı olduğu açık işlemlerde dur",
  "settings.persona.autonomy.ask-first":
    "Önce sor: yan etki doğurmadan önce bir plan öner ve onay bekle",
  "settings.persona.autonomy.balanced":
    "Dengeli: rutin işleri yap; yıkıcı veya geri alınamaz işlemlerden önce onay al",
  "settings.persona.autonomy.unset": "Ayarlanmadı",
  "settings.persona.autonomyHint":
    "Önce ne zaman soracağını belirler. Bu bir ruh hâli değil, isteme yazılan bir talimattır.",
  "settings.persona.bottom.destructive":
    "Yıkıcı araçlar her zaman onayınızı gerektirir (kişilik onayı atlayamaz)",
  "settings.persona.bottom.planMode":
    "Plan modunun salt okunur kısıtı hiçbir zaman kaldırılmaz (kişilik ajanın dosyaları doğrudan düzenlemesini sağlayamaz)",
  "settings.persona.bottom.sandbox":
    "Otomatik test çalıştırma yine sandbox ve ağ ilkesine tabidir",
  "settings.persona.description":
    "Kendini nasıl adlandırdığı, size nasıl hitap ettiği, ayrıca tonu ve çalışma tarzı. Ajan yapılandırmasına kaydedilir ve sonraki oturumdan itibaren uygulanır.",
  "settings.persona.hardBottomLines": "Katı sınırlar (asla değiştirilemez)",
  "settings.persona.preview": "Modele eklenen paragraf (kelimesi kelimesine)",
  "settings.persona.previewEmpty":
    "Henüz eklenecek bir şey yok — bir ad, ton veya çalışma tarzı ayarlayın; tam metin burada görünür.",
  "settings.persona.saved": "Kaydedildi; sonraki oturumdan itibaren geçerli.",
  "settings.persona.title": "Hitap ve kimlik",
  "settings.persona.tone": "Ton",
  "settings.persona.tone.concise":
    "Kısa ve öz: nezaket kalıpları yok, mümkünse kısa",
  "settings.persona.tone.formal": "Resmî: yazılı, saygılı, tam cümleler",
  "settings.persona.tone.neutral": "Nötr: sade ve doğrudan",
  "settings.persona.tone.playful": "Neşeli: hafif, doğruluk önce gelir",
  "settings.persona.tone.unset": "Ayarlanmadı",
  "settings.persona.tone.warm":
    "Sıcak: cesaretlendirici, ama bir başarısızlığı asla yumuşatmaz",
  "settings.persona.toneHint":
    "Yalnızca ifadeyi değiştirir — asla olguları: hiçbir ton bir başarısızlığı yumuşatamaz.",
  "settings.persona.userName": "Size nasıl hitap ediyor",
  "settings.persona.userNameHint":
    "Sohbette size ne diyor. Atlamak için boş bırakın.",
  "settings.persona.userNamePlaceholder": "örn. patron",
  "settings.personalization.description":
    "Ajanın yanıtlarını kişiselleştirmek için özel talimatlar ekleyin. Talimatlar, yerel ajanla yapacağınız yeni sohbetlerde geçerlidir. Uzak cihazları ayrı ayrı yapılandırmanız gerekir.",
  "settings.personalization.editorLabel": "Özel talimat düzenleyicisi",
  "settings.personalization.loadFailed":
    "Özel talimatlar yüklenemedi. Günlükleri kontrol edin.",
  "settings.personalization.localOnly":
    "Özel talimatlar yalnızca yerel masaüstü uygulamasında düzenlenebilir. Masaüstü uygulamasında Ayarlar → Kişiselleştirme bölümünü açın.",
  "settings.personalization.placeholder": "Özel talimatlar ekleyin...",
  "settings.personalization.saveFailed":
    "Kaydedilemedi. Günlükleri kontrol edin.",
  "settings.personalization.saved": "Kaydedildi. Yeni sohbetlerde geçerli.",
  "settings.personalization.sizeCount": "{used} / {limit}",
  "settings.personalization.sizeOverLimit":
    "İçerik, ajanın okuyabildiği 100 KB sınırını aşıyor. Sınırı aşan kısım yok sayılır. Kaydetmeden önce içeriği kısaltın.",
  "settings.personalization.title": "Kişiselleştirme",
  "settings.personalization.unsaved": "Kaydedilmemiş değişiklikler",
  "settings.plugin.add": "Ekle",
  "settings.plugin.commands.emptyInstalledDescription":
    "Bir komut oluşturun veya harici bir ajandan içe aktarın.",
  "settings.plugin.commands.emptyInstalledTitle": "Yüklü komut yok",
  "settings.plugin.commands.installed": "Yüklü",
  "settings.plugin.commands.searchEmpty": "Aramanızla eşleşen komut yok",
  "settings.plugin.done": "Tamam",
  "settings.plugin.edit": "Düzenle",
  "settings.plugin.hooks.emptyInstalledDescription":
    "Görevin yaşam döngüsündeki olaylarda komut çalıştırmak için bir kanca oluşturun.",
  "settings.plugin.hooks.emptyInstalledTitle": "Yüklü kanca yok",
  "settings.plugin.mcp.emptyInstalledDescription":
    "Elle bir sunucu ekleyin veya mevcut bir yapılandırmayı içe aktarın.",
  "settings.plugin.mcp.emptyInstalledTitle": "Yüklü MCP sunucusu yok",
  "settings.plugin.mcp.installed": "Yüklü",
  "settings.plugin.mcp.needsAttention": "Dikkat gerektiriyor",
  "settings.plugin.mcp.newServer": "Yeni MCP sunucusu",
  "settings.plugin.mcp.plugins": "Eklentiler",
  "settings.plugin.mcp.pluginsDescription":
    "Yüklü eklentilerin sağladığı MCP sunucuları",
  "settings.plugin.mcp.searchEmpty": "Aramanızla eşleşen MCP sunucusu yok",
  "settings.plugin.new": "Yeni",
  "settings.plugin.noWorkspace":
    "Yetenekleri yönetmek için bir çalışma alanı açın.",
  "settings.plugin.plugins.browse": "Eklentilere göz at",
  "settings.plugin.plugins.builtIn": "Yerleşik",
  "settings.plugin.plugins.empty": "Bu kapsamda yüklü eklenti yok.",
  "settings.plugin.plugins.emptyInstalledDescription":
    "MCP sunucuları, beceriler ve daha fazlasını eklemek için eklentileri keşfedin ve yükleyin.",
  "settings.plugin.plugins.emptyInstalledTitle": "Yüklü eklenti yok",
  "settings.plugin.plugins.installed": "Yüklü",
  "settings.plugin.plugins.searchPlaceholder": "Eklentilerde ara…",
  "settings.plugin.scope.user": "Kullanıcı",
  "settings.plugin.scope.workspaces": "Çalışma alanları",
  "settings.plugin.scopeUnavailableFallback":
    "Bu çalışma alanına artık erişilemiyor. Bunun yerine kullanıcı düzeyindeki eklenti ayarları gösteriliyor.",
  "settings.plugin.skills.emptyInstalledDescription":
    "Bir beceri oluşturun veya harici bir ajandan içe aktarın.",
  "settings.plugin.skills.emptyInstalledTitle": "Yüklü beceri yok",
  "settings.plugin.skills.installed": "Yüklü",
  "settings.plugin.skills.newSkill": "Yeni beceri",
  "settings.plugin.skills.searchEmpty": "Aramanızla eşleşen beceri yok",
  "settings.plugin.source.plugin": "Eklenti",
  "settings.plugin.tab.commands": "Komutlar",
  "settings.plugin.tab.mcps": "MCP",
  "settings.plugin.tab.plugins": "Eklentiler",
  "settings.plugin.tab.skills": "Beceriler",
  "settings.pluginAutoRecommendation": "Otomatik eklenti önerileri",
  "settings.pluginAutoRecommendationDescription":
    "Ajanın sohbetlerde eklenti bulup önermesine izin verir. Kapalıyken de Ayarlar'dan eklenti yükleyebilirsiniz. Değişiklik bir sonraki mesajınızdan itibaren geçerlidir. Yükleme için onayınız gerekir.",
  "settings.pluginAutoRecommendationSaveError":
    "Kaydedilemedi. Tekrar deneyin.",
  "settings.pluginManaged.badge": "Eklenti",
  "settings.pluginManaged.modifyInPlugin":
    "Bir eklenti tarafından kaydedildi. İlgili eklentide düzenleyin.",
  "settings.plugins.capability":
    "{skills} beceri · {commands} komut · {hooks} kanca · {mcp} MCP",
  "settings.plugins.checkForUpdates": "Güncellemeleri denetle",
  "settings.plugins.checkForUpdates.found":
    "{count} eklenti için güncelleme bulundu",
  "settings.plugins.checkForUpdates.none": "Yüklü eklentilerin tümü güncel",
  "settings.plugins.config.clearSecret": "Kayıtlı gizli değeri temizle",
  "settings.plugins.config.hideSecret": "Gizli değeri gizle",
  "settings.plugins.config.required": "Zorunlu",
  "settings.plugins.config.restoreOption": "Devralınan değeri geri yükle",
  "settings.plugins.config.save": "Yapılandırmayı kaydet",
  "settings.plugins.config.sensitiveUnavailable":
    "Bu değeri yapılandırmak için güvenli depolama gerekir.",
  "settings.plugins.config.showSecret": "Gizli değeri göster",
  "settings.plugins.config.title": "Yapılandırma",
  "settings.plugins.config.undoClearSecret": "Kayıtlı gizli değeri koru",
  "settings.plugins.config.undoRestoreOption":
    "Çalışma alanına özel değeri koru",
  "settings.plugins.description":
    "Yüklü eklentileri etkinleştirin veya devre dışı bırakın. Eklentiler becerileri, komutları, kancaları ve MCP sunucularını bir araya getirir.",
  "settings.plugins.detail.component.agent": "Ajanlar",
  "settings.plugins.detail.component.command": "Komutlar",
  "settings.plugins.detail.component.hook": "Kancalar",
  "settings.plugins.detail.component.lsp": "LSP sunucuları",
  "settings.plugins.detail.component.mcp": "MCP sunucuları",
  "settings.plugins.detail.component.outputStyle": "Kişilik",
  "settings.plugins.detail.component.skill": "Beceriler",
  "settings.plugins.detail.component.unknown":
    "Bileşen bilgileri kullanılamıyor",
  "settings.plugins.detail.components": "Bileşenler",
  "settings.plugins.detail.componentsEmpty": "Bileşen yok",
  "settings.plugins.detail.componentsWhenEnabled":
    "Bileşenlerini görmek için eklentiyi etkinleştirin.",
  "settings.plugins.detail.configuration": "Yapılandırma",
  "settings.plugins.detail.description": "Açıklama",
  "settings.plugins.detail.details": "Ayrıntılar",
  "settings.plugins.detail.disabled": "Devre dışı",
  "settings.plugins.detail.empty":
    "Ayrıntılarını görmek için bir eklenti seçin.",
  "settings.plugins.detail.enabled": "Etkin",
  "settings.plugins.detail.hook.async": "Eşzamansız",
  "settings.plugins.detail.hook.command": "Komut",
  "settings.plugins.detail.hook.defaultMatcher": "Varsayılan eşleştirici",
  "settings.plugins.detail.hook.diagnosticOnly": "Yalnızca tanılama için",
  "settings.plugins.detail.hook.runnable": "Çalıştırılabilir",
  "settings.plugins.detail.hook.shell": "Kabuk",
  "settings.plugins.detail.hook.sourcePath": "Kaynak",
  "settings.plugins.detail.hook.statusMessage": "Durum",
  "settings.plugins.detail.hook.timeout": "Zaman aşımı",
  "settings.plugins.detail.hook.timeoutMs": "Zaman aşımı",
  "settings.plugins.detail.hooks": "Kancalar",
  "settings.plugins.detail.hooksUnavailable":
    "Mevcut eklenti protokolü kanca ayrıntılarını sunmuyor.",
  "settings.plugins.detail.installForFullDetails":
    "Çalışma zamanı ortamı tam bileşen listesini sunduğunda listeyi görebilmek için eklentiyi yükleyin.",
  "settings.plugins.detail.installPath": "Kurulum yolu",
  "settings.plugins.detail.installation": "Kurulum",
  "settings.plugins.detail.installedAt": "Kurulum zamanı",
  "settings.plugins.detail.items": "{count} öğe",
  "settings.plugins.detail.mcpServers": "MCP sunucuları",
  "settings.plugins.detail.moreDetails": "Gelişmiş ayrıntılar",
  "settings.plugins.detail.none": "Yok",
  "settings.plugins.detail.notInstalled": "Yüklü değil",
  "settings.plugins.detail.rootPath": "Kök dizin yolu",
  "settings.plugins.detail.source": "Kaynak",
  "settings.plugins.detail.sourceFrom": "Kaynak: {source}",
  "settings.plugins.detail.status": "Durum",
  "settings.plugins.detail.uiContributions": "Arayüz katkıları",
  "settings.plugins.detail.uiContributions.description":
    "Eklentinin bildiriminde (plugin.json → ui.settingsSections) belirttiği salt okunur girdiler. Ana bilgisayar bunları yerleşik bileşenlerle işler; eklentiler betik, stil veya HTML enjekte edemez.",
  "settings.plugins.detail.uninstall": "Kaldır",
  "settings.plugins.detail.update": "Güncelle",
  "settings.plugins.detail.updateAvailable": "Güncelleme var → v{version}",
  "settings.plugins.detail.updateNewSessionsNote":
    "Yeni oturumlarda geçerli olur",
  "settings.plugins.detail.versionChanged": "Farklı bir sürüm mevcut",
  "settings.plugins.detail.warnings": "Uyarılar",
  "settings.plugins.empty": "Eklenti bulunamadı",
  "settings.plugins.filter.label": "Durum filtresi",
  "settings.plugins.footerSummary": "{total} eklenti · {enabled} etkin",
  "settings.plugins.import.clearAll": "Tüm seçimleri kaldır",
  "settings.plugins.import.collapseSource": "Eklentileri gizle",
  "settings.plugins.import.deselectSource":
    "Bu kaynaktaki tüm eklentilerin seçimini kaldır",
  "settings.plugins.import.empty":
    "İçe aktarılabilecek eklenti bulunamadı. Harici ajanların eklenti dizinlerini kontrol edip yeniden tarayın.",
  "settings.plugins.import.expandSource": "Eklentileri göster",
  "settings.plugins.import.failed": "Başarısız",
  "settings.plugins.import.finish": "Tamam",
  "settings.plugins.import.imported": "İçe aktarıldı",
  "settings.plugins.import.importing": "Eklentiler Quin'a aktarılıyor...",
  "settings.plugins.import.itemCount": "{count} eklenti",
  "settings.plugins.import.mode.copy": "Kopyala",
  "settings.plugins.import.mode.copy.description":
    "Eklenti dizininin tamamını Quin'a kopyalar ve plugins.dirs ayarına ekler. Harici ajanın dizininde daha sonra yapılan değişiklikler otomatik olarak eşitlenmez.",
  "settings.plugins.import.mode.symlink": "Sembolik bağlantı",
  "settings.plugins.import.mode.symlink.description":
    "Harici ajanın eklenti dizinine sembolik bağlantı oluşturur ve bağlantıyı plugins.dirs ayarına ekler. Quin kaynaktaki değişiklikleri izler. Eklentinin çalışması için kaynak yolunun erişilebilir kalması gerekir.",
  "settings.plugins.import.modeHelp": "İçe aktarma yöntemi hakkında yardım",
  "settings.plugins.import.modeLabel": "İçe aktarma yöntemi",
  "settings.plugins.import.open": "Harici ajanlardan eklenti içe aktar",
  "settings.plugins.import.resultEmpty": "Eklentiler için sonuç döndürülmedi.",
  "settings.plugins.import.resultList": "Eklenti içe aktarma sonuçları",
  "settings.plugins.import.scanning":
    "İçe aktarılabilecek eklentiler taranıyor...",
  "settings.plugins.import.scope.global": "Genel",
  "settings.plugins.import.scope.project": "Proje",
  "settings.plugins.import.scopeEmpty": "Bu kapsamda eklenti bulunamadı.",
  "settings.plugins.import.scopeLabel": "Kapsam",
  "settings.plugins.import.selectAll": "Tümünü seç",
  "settings.plugins.import.selectSource": "Bu kaynaktaki tüm eklentileri seç",
  "settings.plugins.import.selectionCount": "{selected}/{total} seçili",
  "settings.plugins.import.skipReason.sameNameExists": "Eklenti zaten var",
  "settings.plugins.import.skipReason.targetExists": "Dizin zaten var",
  "settings.plugins.import.skipped": "Atlandı",
  "settings.plugins.import.start": "Seçili eklentileri içe aktar",
  "settings.plugins.import.summary":
    "İçe aktarılabilecek {count} eklenti bulundu",
  "settings.plugins.import.target.global": "Genel kapsama içe aktar",
  "settings.plugins.import.target.project": "Projeye içe aktar",
  "settings.plugins.import.targetLabel": "İçe aktarma hedefi",
  "settings.plugins.import.title": "Harici ajan eklentilerini içe aktar",
  "settings.plugins.installed.title": "Yüklü",
  "settings.plugins.installedMarketplace.title":
    "Mağazalardan yüklenen eklentiler",
  "settings.plugins.installedMarketplace.uninstall": "Eklentiyi kaldır",
  "settings.plugins.list.updateAvailable": "Güncelleme var",
  "settings.plugins.list.versionChanged": "Sürüm değişti",
  "settings.plugins.marketplace.allMarketplaces": "Tüm eklenti mağazaları",
  "settings.plugins.marketplace.back": "Geri",
  "settings.plugins.marketplace.catalogLoading": "Eklentiler yükleniyor...",
  "settings.plugins.marketplace.claudeCodePlugins": "Claude Code eklentileri",
  "settings.plugins.marketplace.componentsEmpty":
    "Bu eklenti herhangi bir bileşen bildirmiyor veya bileşenler okunamadı.",
  "settings.plugins.marketplace.componentsError":
    "Bileşen listesi yüklenemedi. Yalnızca erişilebilen bilgiler gösteriliyor.",
  "settings.plugins.marketplace.componentsLoading": "Bileşenler yükleniyor...",
  "settings.plugins.marketplace.componentsRetry": "Yeniden dene",
  "settings.plugins.marketplace.expandGroup": "{count} tane daha göster",
  "settings.plugins.marketplace.get": "Al",
  "settings.plugins.marketplace.groupCount": "{count} eklenti",
  "settings.plugins.marketplace.hiddenInstalledCount": "+{count} tane daha",
  "settings.plugins.marketplace.installing": "Kuruluyor...",
  "settings.plugins.marketplace.searchPlaceholder":
    "Eklentilerde, becerilerde ve MCP sunucularında ara...",
  "settings.plugins.marketplace.searchResults": "Eşleşen {count} eklenti",
  "settings.plugins.marketplace.sectionTitle": "Eklentilere göz at",
  "settings.plugins.marketplace.showMore": "{count} tane daha göster",
  "settings.plugins.marketplace.sourceInfo.description":
    "Bu çalışma alanının GitHub'a erişebildiğinden emin olun. GitHub'a erişilemediğinde eklenti katalogları ve ayrıntıları yüklenemeyebilir, eklenti kurulumları başarısız olabilir.",
  "settings.plugins.marketplace.sourceInfo.label":
    "Keşfet sayfasının kaynakları hakkında",
  "settings.plugins.marketplace.sourceInfo.title":
    "Keşfet sayfası GitHub eklenti mağazalarını kullanır",
  "settings.plugins.marketplacePlugins.empty": "Mağaza eklentisi bulunamadı",
  "settings.plugins.marketplacePlugins.install": "Yükle",
  "settings.plugins.marketplacePlugins.installed": "Yüklü",
  "settings.plugins.marketplacePlugins.title": "Mağaza eklentileri",
  "settings.plugins.marketplaces.add": "Eklenti mağazası ekle",
  "settings.plugins.marketplaces.chooseDirectory": "Dizin seç",
  "settings.plugins.marketplaces.count": "{count} eklenti mağazası",
  "settings.plugins.marketplaces.dropHint":
    "Buraya bir dosya veya klasör sürükleyin ya da bir dizin seçin.",
  "settings.plugins.marketplaces.empty": "Henüz eklenti mağazası eklenmedi",
  "settings.plugins.marketplaces.official": "Resmî",
  "settings.plugins.marketplaces.plugins": "{count} eklenti",
  "settings.plugins.marketplaces.refreshCatalogHint":
    "Resmî kataloğu yüklemek için yenileyin.",
  "settings.plugins.marketplaces.remove": "Eklenti mağazasını kaldır",
  "settings.plugins.marketplaces.source":
    "GitHub deposu, Git URL’si, dosya veya dizin",
  "settings.plugins.marketplaces.title": "Eklenti mağazaları",
  "settings.plugins.marketplaces.update": "Eklenti mağazasını güncelle",
  "settings.plugins.marketplaces.validate": "Eklenti mağazasını doğrula",
  "settings.plugins.noWorkspace":
    "Eklentileri yönetmek için bir çalışma alanı açın.",
  "settings.plugins.quinOnly": "Yalnızca Quin Work Ajanı için",
  "settings.plugins.refresh": "Yenile",
  "settings.plugins.refreshing": "Yenileniyor...",
  "settings.plugins.remoteContext": "Geçerli uzak çalışma alanı: {target}",
  "settings.plugins.remoteSync.empty":
    "Uzaktan eşitleme için yerel eklenti yok.",
  "settings.plugins.remoteSync.existing": "Uzakta zaten var",
  "settings.plugins.remoteSync.failed": "Başarısız",
  "settings.plugins.remoteSync.filteredEmpty":
    "Tüm yerel eklentiler uzak ana bilgisayarda zaten var.",
  "settings.plugins.remoteSync.loading": "Yerel eklentiler yükleniyor...",
  "settings.plugins.remoteSync.logTooltip": "Eşitleme günlüğü",
  "settings.plugins.remoteSync.noSelection": "En az bir eksik eklenti seçin.",
  "settings.plugins.remoteSync.open": "Eklentiyi eşitle",
  "settings.plugins.remoteSync.optionsSummary":
    "Seçenekler: {syncable} denenecek; {manual} uzakta elle kurulum gerektirir",
  "settings.plugins.remoteSync.queued": "Sırada",
  "settings.plugins.remoteSync.resultEmpty": "Eklenti eşitleme sonucu dönmedi.",
  "settings.plugins.remoteSync.selectAll": "Tümünü seç",
  "settings.plugins.remoteSync.selectionCount": "{selected}/{total} seçildi",
  "settings.plugins.remoteSync.showExisting": "Mevcut uzak eklentileri göster",
  "settings.plugins.remoteSync.skipped": "Atlandı",
  "settings.plugins.remoteSync.start": "Seçilenleri eşitle",
  "settings.plugins.remoteSync.stop": "Eşitlemeyi durdur",
  "settings.plugins.remoteSync.stopped": "Durduruldu",
  "settings.plugins.remoteSync.synced": "Eşitlendi",
  "settings.plugins.remoteSync.syncing": "Eklentiler eşitleniyor...",
  "settings.plugins.remoteSync.target": "Hedef: {target}",
  "settings.plugins.remoteSync.title": "Eklentileri uzak hedefe eşitle",
  "settings.plugins.remoteSync.warningDescription":
    "Eşitlenen eklentiler uzak ortamda Skill'leri, Komutları, Hook'ları ve MCP sunucularını yükleyebilir veya çalıştırabilir. Marketplace eklentileri uzak hedefte yeniden kurulur ve marketplace kaynaklarına uzaktan erişim gerektirir.",
  "settings.plugins.remoteSync.warningTitle": "Uzaktan yürütme hatırlatması",
  "settings.plugins.restorableBuiltins.title":
    "Yerleşik eklentileri geri yükle",
  "settings.plugins.restore": "Geri yükle",
  "settings.plugins.scope.inheritedUser": "Kullanıcı varsayılanını devralır",
  "settings.plugins.scope.restoreUserDefault": "Kullanıcı varsayılanına dön",
  "settings.plugins.scope.restored":
    "{plugin} kullanıcı varsayılanına döndürüldü",
  "settings.plugins.scope.userDefault": "Kullanıcı varsayılanı",
  "settings.plugins.scope.workspaceHint":
    "Buradaki değişiklikler yalnızca bu çalışma alanını etkiler ve kullanıcı varsayılanını geçersiz kılar.",
  "settings.plugins.scope.workspaceOverride": "Çalışma alanı geçersiz kılması",
  "settings.plugins.searchPlaceholder": "Eklentilerde ara...",
  "settings.plugins.source.builtin": "Yerleşik",
  "settings.plugins.source.fromMarketplace": "Kaynak: {marketplace}",
  "settings.plugins.store.back": "Geri",
  "settings.plugins.store.category.developerTools": "Geliştirici araçları",
  "settings.plugins.store.category.finance": "Finans",
  "settings.plugins.store.category.legal": "Hukuk",
  "settings.plugins.store.category.other": "Diğer",
  "settings.plugins.store.category.productivity": "Üretkenlik",
  "settings.plugins.store.category.template": "Şablonlar",
  "settings.plugins.store.category.utilities": "Yardımcı araçlar",
  "settings.plugins.store.communityEmpty": "Henüz topluluk eklentisi yok",
  "settings.plugins.store.create": "Oluştur",
  "settings.plugins.store.featured": "Öne çıkanlar",
  "settings.plugins.store.info.category": "Kategori",
  "settings.plugins.store.info.developer": "Geliştirici",
  "settings.plugins.store.info.privacyPolicy": "Gizlilik politikası",
  "settings.plugins.store.info.termsOfService": "Hizmet koşulları",
  "settings.plugins.store.info.title": "Bilgi",
  "settings.plugins.store.info.version": "Sürüm",
  "settings.plugins.store.info.website": "Web sitesi",
  "settings.plugins.store.install": "Yükle",
  "settings.plugins.store.installedStrip": "Yüklü",
  "settings.plugins.store.manageInstalled": "Eklentileri yönet",
  "settings.plugins.store.menu.disable": "Devre dışı bırak",
  "settings.plugins.store.menu.enable": "Etkinleştir",
  "settings.plugins.store.menu.label": "Diğer işlemler",
  "settings.plugins.store.menu.resetConfig":
    "Kullanıcı yapılandırmasını geri yükle",
  "settings.plugins.store.paidPlanBadge": "Coding Plan",
  "settings.plugins.store.personalEmpty":
    "Henüz kişisel kaynaklardan gelen eklenti yok. Bir mağaza kaynağı eklemek için “Oluştur” seçeneğini kullanın.",
  "settings.plugins.store.requiresPaidPlan":
    "Bu eklenti Coding Plan ile daha iyi çalışır",
  "settings.plugins.store.searchEmpty": "Aramanızla eşleşen eklenti yok",
  "settings.plugins.store.searchPlaceholder": "Eklentilerde ara",
  "settings.plugins.store.searchResults": "Arama sonuçları ({count})",
  "settings.plugins.store.section.agents": "Alt ajanlar",
  "settings.plugins.store.section.commands": "Komutlar",
  "settings.plugins.store.section.hooks": "Kancalar",
  "settings.plugins.store.section.mcp": "MCP sunucuları",
  "settings.plugins.store.section.skills": "Beceriler",
  "settings.plugins.store.segment.community": "Topluluk",
  "settings.plugins.store.segment.personal": "Kişisel",
  "settings.plugins.store.segment.public": "Herkese açık",
  "settings.plugins.store.showLess": "Daha az göster",
  "settings.plugins.store.sourceMissing":
    "Eklenti mağazasının kaynağı eksik. Eklentiyi kullanmaya devam edebilirsiniz ancak güncellemeler kullanılamıyor.",
  "settings.plugins.store.sources.empty":
    "Henüz kayıtlı eklenti mağazası kaynağı yok",
  "settings.plugins.store.sources.lastUpdated": "Güncellendi: {time}",
  "settings.plugins.store.sources.pluginCount": "{count} eklenti",
  "settings.plugins.store.sources.refreshFailed":
    "Yenileme başarısız oldu: {time}",
  "settings.plugins.store.sources.remove": "Bu mağazayı kaldır",
  "settings.plugins.store.sources.title": "Eklenti mağazası kaynakları",
  "settings.plugins.store.sources.update": "Bu mağazayı yenile",
  "settings.plugins.store.subtitle":
    "Quin Work'ü eklentilerden gelen skill'ler, komutlar ve MCP sunucularıyla genişletin",
  "settings.plugins.store.tryNow": "Şimdi dene",
  "settings.plugins.store.ui.capability":
    "Yan panelde açılan etkileşimli arayüzler sağlar.",
  "settings.plugins.store.ui.chooseSurface": "Bir eklenti arayüzü seçin",
  "settings.plugins.store.ui.needsSession":
    "Bu eklentiyi mevcut projenin kullanılabilir bir oturumunda açın.",
  "settings.plugins.store.ui.open": "Aç",
  "settings.plugins.store.ui.preview": "Önizlemeyi büyüt",
  "settings.plugins.store.ui.title": "Uygulama eklentileri",
  "settings.plugins.store.ui.unavailable":
    "Bu projede kullanılabilir bir eklenti arayüzü yok. Eklentinin etkin olup olmadığını kontrol edin.",
  "settings.plugins.store.ui.unsupported":
    "Eklenti arayüzü yalnızca masaüstü uygulamasındaki yerel projelerde kullanılabilir.",
  "settings.plugins.store.viewMore": "Görüntüle: {names} ve {count} tane daha",
  "settings.plugins.store.viewMoreFew": "Görüntüle: {names}",
  "settings.plugins.tab.installed": "Yüklü",
  "settings.plugins.tab.marketplace": "Keşfet",
  "settings.plugins.title": "Eklentiler",
  "settings.plugins.toggle.disable": "{plugin} eklentisini devre dışı bırak",
  "settings.plugins.toggle.disabled": "{plugin} devre dışı bırakıldı",
  "settings.plugins.toggle.enable": "{plugin} eklentisini etkinleştir",
  "settings.plugins.toggle.enabled": "{plugin} etkinleştirildi",
  "settings.plugins.toggle.failed": "{plugin} güncellenemedi. Tekrar deneyin.",
  "settings.plugins.toggle.pending": "{plugin} güncelleniyor...",
  "settings.plugins.toggle.workspaceDisabled":
    "{plugin} bu çalışma alanında devre dışı bırakıldı (kullanıcı varsayılanı geçersiz kılındı)",
  "settings.plugins.toggle.workspaceEnabled":
    "{plugin} bu çalışma alanında etkinleştirildi (kullanıcı varsayılanı geçersiz kılındı)",
  "settings.plugins.uninstall.confirm": "Kaldır",
  "settings.plugins.uninstall.confirmDescription":
    "Eklentinin önbellek dosyaları, veri dizini ve kayıtlı tüm yapılandırmaları silinecek. Bu işlem geri alınamaz.",
  "settings.plugins.uninstall.confirmTitle": "{name} kaldırılsın mı?",
  "settings.plugins.workspaceTrust.changed":
    "{plugin} eklentisinin bildirimleri değişti. Bildirimleri gözden geçirip eklentiyi yeniden güvenilir olarak işaretleyin.",
  "settings.plugins.workspaceTrust.changedCount": "{count} değişti",
  "settings.plugins.workspaceTrust.failed":
    "{plugin} güvenilir olarak işaretlenemedi",
  "settings.plugins.workspaceTrust.inventory":
    "Proje yapılandırmasındaki {count} eklenti güven bekliyor",
  "settings.plugins.workspaceTrust.partialFailed":
    "{failed} eklentiye güven verilemedi",
  "settings.plugins.workspaceTrust.pending": "Güven onayı bekleniyor",
  "settings.plugins.workspaceTrust.pendingHint":
    "Bu eklenti proje yapılandırmasından gelir. Yüklenmesi için eklentiye güvenmeniz gerekir. Güven onayından sonra yeni oturumlar eklentinin kancalarını, MCP sunucularını, becerilerini, komutlarını ve ajanlarını çalıştırır.",
  "settings.plugins.workspaceTrust.pendingReason":
    "Proje eklentisi, henüz güvenilir değil",
  "settings.plugins.workspaceTrust.pendingRemote": "Masaüstünde güven",
  "settings.plugins.workspaceTrust.remoteReadOnly":
    "Proje eklentisi güveni yalnızca masaüstünde verilebilir",
  "settings.plugins.workspaceTrust.revoke": "Güveni kaldır",
  "settings.plugins.workspaceTrust.revokeConfirmDescription":
    "Bu eklenti yeni oturumlarda yüklenmez ve hook'ları, MCP sunucuları, skill'leri, komutları ve ajanları çalışmayı bırakır. Daha sonra yeniden güvenebilirsiniz.",
  "settings.plugins.workspaceTrust.revokeConfirmTitle":
    "{plugin} için güven kaldırılsın mı?",
  "settings.plugins.workspaceTrust.revoked":
    "{plugin} için güven kaldırıldı. Yeni oturumlarda yüklenmeyi durdurur.",
  "settings.plugins.workspaceTrust.trust": "Güven",
  "settings.plugins.workspaceTrust.trustAll": "Tümüne güven",
  "settings.plugins.workspaceTrust.trustAllDone":
    "{count} eklentiye güven verildi. Yeni oturumlarda yüklenirler.",
  "settings.plugins.workspaceTrust.trusted":
    "{plugin} güvenilir olarak işaretlendi. Yeni oturumlarda yüklenir.",
  "settings.previewBadge.active": "Etkin",
  "settings.previewBadge.dark": "Koyu",
  "settings.previewBadge.light": "Açık",
  "settings.previewDark": "Koyu tema önizlemesi",
  "settings.previewDescription":
    "Açık ve koyu kod temalarını birlikte önizleyin. Arayüzde kullanılan tema etkin olarak işaretlenir.",
  "settings.previewLight": "Açık tema önizlemesi",
  "settings.previewSectionTitle": "Kod önizlemesi",
  "settings.privacy.blockedCount": "{count} engellendi",
  "settings.privacy.clear": "Temizle",
  "settings.privacy.column.count": "İstekler",
  "settings.privacy.column.host": "Ana bilgisayar",
  "settings.privacy.column.last": "Son",
  "settings.privacy.column.reason": "Neden",
  "settings.privacy.description":
    "Bu makinenin gönderdiği istekler. Yalnızca hedef ana bilgisayar kaydedilir — yollar, sorgu parametreleri, başlıklar ve yükler kaydedilmez.",
  "settings.privacy.empty": "Henüz kayıt yok.",
  "settings.privacy.failed": "Giden kayıtlar okunamadı.",
  "settings.privacy.reason.allowlisted": "İzin listesinde",
  "settings.privacy.reason.loopback": "Geri döngü",
  "settings.privacy.reason.offline_blocked": "Çevrimdışı mod engelledi",
  "settings.privacy.reason.unrestricted": "Kısıtsız",
  "settings.privacy.refresh": "Yenile",
  "settings.privacy.retention":
    "Yalnızca son 200 kaydı bellekte tutar: diske asla yazılmaz, telemetri olarak asla gönderilmez.",
  "settings.privacy.summary": "{total} istek, {blocked} engellendi.",
  "settings.privacy.title": "Gizlilik",
  "settings.privacy.unavailable":
    "Bu bağlantı giden kayıt sunmaz (yalnızca yerel Host bunları kaydeder).",
  "settings.quinInteractionBehavior": "Etkileşim davranışı",
  "settings.quinInteractionBehavior.option.guide": "Yönlendir",
  "settings.quinInteractionBehavior.option.queue": "Sıraya al",
  "settings.quinInteractionBehaviorDescription":
    "Quin Work çalışırken takip işlemlerini sıraya ekleyin veya bir sonraki araç çağrısından sonra çalışmaları için yönlendirin.",
  "settings.receivePreviewUpdates": "Önizleme güncellemelerini erken al",
  "settings.receivePreviewUpdatesDescription":
    "Bu ayar açıkken yeni özelliklere ve iyileştirmelere ilk erişenlerden olursunuz. Kapalıyken güncellemeleri normal sürüm takvimine göre alırsınız.",
  "settings.remoteDevicesDescription":
    "Sunucularınızı, WSL dağıtımlarınızı ve Docker konteynerlerinizi yönetin.",
  "settings.remoteDevicesTitle": "Uzak cihazlar",
  "settings.remoteSync.open": "Eşitle",
  "settings.remoteSync.preflightFailed":
    "Uzak hedef yazılabilir değil: {path}. {error}",
  "settings.remoteSync.preflightTimeout":
    "Uzak yazma denetimi {seconds} sn sonra zaman aşımına uğradı. Uzak bağlantıyı denetleyip yeniden deneyin.",
  "settings.remoteSync.preflighting": "Uzak yazma erişimi denetleniyor...",
  "settings.replyLanguage": "Yanıt dili",
  "settings.replyLanguageDescription":
    "Ajan bu dilde yanıt verir. Sohbetin dilini kullanması için boş bırakın.",
  "settings.replyLanguageLocalOnly":
    "Yanıt dili yalnızca yerel masaüstü uygulamasında ayarlanabilir. Masaüstü uygulamasında Ayarlar → Davranış ve araçlar bölümünü açın.",
  "settings.replyLanguagePlaceholder": "Örneğin: English, 简体中文, 日本語",
  "settings.replyLanguageSaveError": "Yanıt dili kaydedilemedi",
  "settings.resourceActions.export": "Dışa aktar",
  "settings.resourceActions.import": "İçe aktar",
  "settings.resourceActions.more": "Diğer işlemler",
  "settings.resourceFilter.all": "Tümü",
  "settings.resourceFilter.disabled": "Devre dışı",
  "settings.resourceFilter.enabled": "Etkin",
  "settings.resourceFilter.label": "Durum filtresi",
  "settings.resourceGroup.item.one": "{count} öğe",
  "settings.resourceGroup.item.other": "{count} öğe",
  "settings.scope.default": "Varsayılan",
  "settings.scope.label": "Kapsam",
  "settings.scope.user": "Kullanıcı",
  "settings.scope.workspace": "Çalışma alanı",
  "settings.search.clear": "Aramayı temizle",
  "settings.search.results": "Arama sonuçları",
  "settings.search.section": "Ayarlar bölümü",
  "settings.searchNoResults": "Eşleşen ayar yok",
  "settings.searchPlaceholder": "Ayarlarda ara",
  "settings.selfHostedEntitlement.baseUrl.description":
    "Ekip yönetimi ve kendi sunucunda oturum açma buradan örneğe bağlanır. Bağlı bir kendi sunucu hizmeti yoksa boş bırakın.",
  "settings.selfHostedEntitlement.baseUrl.label": "Kendi sunucu hizmeti URL'si",
  "settings.selfHostedEntitlement.configured":
    "Bu örneğe bağlı; kimlik bilgisi kaydedildi.",
  "settings.selfHostedEntitlement.connect.action": "Bağlan",
  "settings.selfHostedEntitlement.connect.description":
    "Tarayıcıda kendi sunucu örneğinizde oturum açın; döndüğünüzde adres ve kimlik bilgisi buraya yazılır. Belirteci kopyalayıp yapıştırmanız gerekmez.",
  "settings.selfHostedEntitlement.connect.failed": "Bağlanılamadı: {reason}",
  "settings.selfHostedEntitlement.connect.label": "Bir örnek bağla",
  "settings.selfHostedEntitlement.connect.needsBaseUrl":
    "Önce kendi sunucu adresini doldurun, sonra bağlanın.",
  "settings.selfHostedEntitlement.connect.success":
    "Bağlandı: bu örneğin kimlik bilgisi kaydedildi.",
  "settings.selfHostedEntitlement.connect.waiting":
    "Tarayıcı açık — oturum açmayı orada tamamlayın.",
  "settings.selfHostedEntitlement.save": "Kaydet",
  "settings.selfHostedEntitlement.status.label": "Geçerli durum",
  "settings.selfHostedEntitlement.title": "Kendi sunucu örneği",
  "settings.selfHostedEntitlement.token.description":
    "Geri döngü dağıtımları için isteğe bağlı; aksi hâlde kendi sunucu örneğinizin verdiği belirteci kullanın.",
  "settings.selfHostedEntitlement.token.label": "Erişim belirteci",
  "settings.selfHostedEntitlement.unconfigured":
    "Henüz kendi sunucu hizmeti yok: URL'yi ayarlayıp kaydedin; böylece Ekipler bölümü örneği okuyabilsin.",
  "settings.shortcuts.addAria": "“{command}” komutuna tuş ataması ekle",
  "settings.shortcuts.clearAria": "“{command}” komutunun kısayolunu temizle",
  "settings.shortcuts.clearConflict":
    "Varsayılan tuşu “{command}” komutu kullanıyor. Geri yüklemek çakışmaya yol açar. Önce o komutun tuş atamasını değiştirin.",
  "settings.shortcuts.columnHeaderActions": "İşlemler",
  "settings.shortcuts.columnHeaderBinding": "Tuş ataması",
  "settings.shortcuts.columnHeaderCommand": "Komut",
  "settings.shortcuts.columnHeaderScope": "Kapsam",
  "settings.shortcuts.command.closeActiveContext": "Geçerli bağlamı kapat",
  "settings.shortcuts.command.composerInsertNewline":
    "Mesaj alanına yeni satır ekle",
  "settings.shortcuts.command.composerSend": "Mesaj gönder",
  "settings.shortcuts.command.cycleSessionMode": "Sonraki oturum moduna geç",
  "settings.shortcuts.command.cycleThoughtLevel":
    "Sonraki düşünme düzeyine geç",
  "settings.shortcuts.command.findInTask": "Görev içinde bul",
  "settings.shortcuts.command.navigateBack": "Geri git",
  "settings.shortcuts.command.navigateForward": "İleri git",
  "settings.shortcuts.command.newTask": "Yeni görev",
  "settings.shortcuts.command.nextConversation": "Sonraki görev",
  "settings.shortcuts.command.openCommandCenter": "Komut merkezini aç",
  "settings.shortcuts.command.openModelMenu": "Model menüsünü aç",
  "settings.shortcuts.command.openOnboarding":
    "Başlangıç kılavuzunu göster/gizle",
  "settings.shortcuts.command.openLauncher": "Çağır / dikte için basılı tut",
  "settings.shortcuts.command.voiceDictationToggle": "Dikte kısayolunu değiştir",
  "settings.shortcuts.command.openSettings": "Ayarları aç",
  "settings.shortcuts.command.openWorkspace": "Çalışma alanını aç",
  "settings.shortcuts.command.previousConversation": "Önceki görev",
  "settings.shortcuts.command.resetZoom": "Yakınlaştırmayı sıfırla",
  "settings.shortcuts.command.switchTheme":
    "Açık ve koyu tema arasında geçiş yap",
  "settings.shortcuts.command.toggleFullScreen": "Tam Ekranı Aç/Kapat",
  "settings.shortcuts.command.toggleInterfaceMode":
    "Kodlama ve ofis modları arasında geçiş yap",
  "settings.shortcuts.command.toggleSidePane": "Yan paneli göster/gizle",
  "settings.shortcuts.command.toggleSidePaneFullView":
    "Tam görünüme geç veya tam görünümden çık",
  "settings.shortcuts.command.toggleSidebar": "Kenar çubuğunu göster/gizle",
  "settings.shortcuts.command.toggleTerminal": "Terminali göster/gizle",
  "settings.shortcuts.command.zoomIn": "Yakınlaştır",
  "settings.shortcuts.command.zoomOut": "Uzaklaştır",
  "settings.shortcuts.conflictOccupied":
    "Bu tuş birleşimini “{command}” komutu kullanıyor",
  "settings.shortcuts.conflictReserved":
    "Bu tuş birleşimi sistem için ayrılmış",
  "settings.shortcuts.desktopOnly": "Yalnızca masaüstünde",
  "settings.shortcuts.duplicateBinding":
    "Bu tuş birleşimi zaten bu komuta atanmış",
  "settings.shortcuts.invalidKey": "Desteklenmeyen tuş",
  "settings.shortcuts.invalidNoModifier":
    "En az bir değiştirici tuş gerekli (Ctrl / Cmd / Alt)",
  "settings.shortcuts.keySearchAria": "Tuş birleşimine göre ara",
  "settings.shortcuts.keySearchClearAria": "Tuş aramasını temizle",
  "settings.shortcuts.keySearchEmpty":
    "{keys} tuş birleşimine atanmış komut yok",
  "settings.shortcuts.keySearchPlaceholder":
    "Aramak için bir tuş birleşimine basın…",
  "settings.shortcuts.notSet": "Atanmamış",
  "settings.shortcuts.rebindAria":
    "“{command}” komutunun kısayolunu yeniden ata",
  "settings.shortcuts.recording": "Yeni tuş birleşimine basın…",
  "settings.shortcuts.recordingHint":
    "İptal için Esc · Sıfırlamak için Backspace · Çakışma olursa yeni bir tuş birleşimine basın",
  "settings.shortcuts.removeBindingAria":
    "“{command}” komutundan bu tuş atamasını kaldır",
  "settings.shortcuts.resetAll": "Tümünü varsayılana sıfırla",
  "settings.shortcuts.resetAllConfirmDescription":
    "Tüm özel tuş atamaları temizlenir ve her komutun varsayılan tuş ataması geri yüklenir.",
  "settings.shortcuts.resetAllConfirmTitle":
    "Tüm kısayollar varsayılana sıfırlansın mı?",
  "settings.shortcuts.scopeComposer": "Mesaj alanı",
  "settings.shortcuts.scopeGlobal": "Genel",
  "settings.shortcuts.searchEmpty": "Eşleşen komut yok",
  "settings.shortcuts.searchPlaceholder": "Kısayol ara",
  "settings.shortcuts.stealConfirm":
    "Yine de ata (mevcut komut bu kısayolu kaybeder)",
  "settings.shortcuts.title": "Klavye kısayolları",
  "settings.showLineNumbers": "Satır numaralarını göster",
  "settings.showLineNumbersDescription":
    "Kod ve fark görünümlerinde satır numaralarını gösterir.",
  "settings.sidebar.group.agentCapabilities": "Ajan yetenekleri",
  "settings.sidebar.group.basics": "Temel ayarlar",
  "settings.sidebar.group.dataAndStats": "Veriler ve istatistikler",
  "settings.skills.agent.common": "Ortak",
  "settings.skills.agent.glm": "Quin Agent",
  "settings.skills.agent.unknown": "Bilinmeyen kaynak",
  "settings.skills.copiedToCommon": "Ortak becerilere kopyalandı.",
  "settings.skills.copyFailed": "Beceri kopyalanamadı.",
  "settings.skills.copyToCommon": "Ortak dizine kopyala",
  "settings.skills.create.open": "Yeni beceri",
  "settings.skills.create.taskCreateFailed":
    "Seçili ajan için yeni görev oluşturulamadı. Ajanın kullanılabilir olduğunu kontrol edip tekrar deneyin.",
  "settings.skills.delete.description":
    '"{name}" silinsin mi? Beceri klasörü diskten silinir. Bu işlem geri alınamaz.',
  "settings.skills.delete.title": "Beceriyi sil",
  "settings.skills.description":
    "Çalışma alanı ve kullanıcı becerilerini yönetin. Sohbette etkin becerilere $skill-name ile başvurabilirsiniz.",
  "settings.skills.detail.description": "Açıklama",
  "settings.skills.detail.disabled": "Devre dışı",
  "settings.skills.detail.enabled": "Etkin",
  "settings.skills.detail.openPath": "Aç",
  "settings.skills.detail.ownerId": "Sahip kimliği",
  "settings.skills.detail.path": "Dosya yolu",
  "settings.skills.detail.publishedAt": "Yayımlanma zamanı",
  "settings.skills.detail.scope": "Kapsam",
  "settings.skills.detail.slug": "Slug",
  "settings.skills.detail.status": "Durum",
  "settings.skills.detail.version": "Sürüm",
  "settings.skills.diagnostics.code.skill_description_too_long":
    "`description` 1024 karakteri aşıyor",
  "settings.skills.diagnostics.code.skill_duplicate_name":
    "Yinelenen beceri adı yok sayıldı",
  "settings.skills.diagnostics.code.skill_invalid_frontmatter":
    "Üst bilgi biçimi geçersiz",
  "settings.skills.diagnostics.code.skill_invalid_name":
    "`name` yalnızca küçük harf, rakam ve kısa çizgi içerebilir",
  "settings.skills.diagnostics.code.skill_missing_description":
    "Üst bilgide `description` alanı eksik",
  "settings.skills.diagnostics.code.skill_missing_frontmatter":
    "YAML üst bilgi bölümü eksik",
  "settings.skills.diagnostics.code.skill_missing_name":
    "Üst bilgide `name` alanı eksik",
  "settings.skills.diagnostics.code.skill_not_found": "Beceri bulunamadı",
  "settings.skills.diagnostics.code.skill_read_failed": "SKILL.md okunamadı",
  "settings.skills.diagnostics.code.skill_root_not_found":
    "Beceri kök dizini bulunamadı",
  "settings.skills.diagnostics.code.skill_scan_failed":
    "Beceri dizini taranamadı",
  "settings.skills.diagnostics.code.skill_too_large":
    "SKILL.md çok büyük olduğu için içerik kesildi",
  "settings.skills.diagnostics.code.skill_unknown_frontmatter":
    "Tanınmayan üst bilgi anahtarı",
  "settings.skills.diagnostics.collapse": "Tanılama ayrıntılarını gizle",
  "settings.skills.diagnostics.expand": "Tanılama ayrıntılarını göster",
  "settings.skills.diagnostics.summary":
    "Beceri tanılaması: {errorCount} hata, {warningCount} uyarı",
  "settings.skills.empty": "Beceri bulunamadı",
  "settings.skills.filter.all": "Tümü",
  "settings.skills.filter.enabled.label": "Durum filtresi",
  "settings.skills.filter.label": "Kaynak filtresi",
  "settings.skills.footerSummary": "{total} beceri · {enabled} etkin",
  "settings.skills.group.local":
    "Çalışma alanı becerileri ve kişisel beceriler",
  "settings.skills.group.plugin": "Eklenti becerileri",
  "settings.skills.import.action": "İçe aktar",
  "settings.skills.import.clearAll": "Seçimi temizle",
  "settings.skills.import.collapseSource": "Becerileri gizle",
  "settings.skills.import.completeDescription":
    "Beceri listesi yenilendi. Aynı adı taşıyan mevcut beceriler korundu.",
  "settings.skills.import.description":
    "Claude Code, Codex CLI ve OpenCode'daki yeniden kullanılabilir becerileri tarayın. Yalnızca eksik beceriler içe aktarılır.",
  "settings.skills.import.deselectSource":
    "Bu kaynaktaki tüm becerilerin seçimini kaldır",
  "settings.skills.import.empty":
    "İçe aktarılabilir beceri bulunamadı. Harici ajanların beceri dizinlerini kontrol edip yeniden tarayın.",
  "settings.skills.import.expandSource": "Becerileri göster",
  "settings.skills.import.failed": "Başarısız",
  "settings.skills.import.finish": "Tamam",
  "settings.skills.import.importable": "İçe aktarılabilir",
  "settings.skills.import.imported": "İçe aktarıldı",
  "settings.skills.import.importing": "Beceriler Quin'a aktarılıyor",
  "settings.skills.import.itemCount": "{count} beceri",
  "settings.skills.import.mode.copy": "Kopyala",
  "settings.skills.import.mode.copy.description":
    "Beceri dizininin tamamını Quin'a kopyalar. Harici ajanın dizininde daha sonra yapılan değişiklikler otomatik olarak eşitlenmez.",
  "settings.skills.import.mode.symlink": "Sembolik bağlantı",
  "settings.skills.import.mode.symlink.description":
    "Harici ajanın beceri dizinine sembolik bağlantı oluşturur. Kaynakta daha sonra yapılan değişiklikler Quin'a yansır. Becerinin çalışması için kaynak yolu erişilebilir kalmalıdır.",
  "settings.skills.import.modeHelp": "İçe aktarma yöntemi hakkında yardım",
  "settings.skills.import.modeLabel": "İçe aktarma yöntemi",
  "settings.skills.import.open": "Harici ajanlardan beceri içe aktar",
  "settings.skills.import.resultEmpty": "Beceriler için sonuç döndürülmedi.",
  "settings.skills.import.resultList": "Beceri içe aktarma sonuçları",
  "settings.skills.import.scanning": "İçe aktarılabilir beceriler taranıyor...",
  "settings.skills.import.scope.global": "Genel",
  "settings.skills.import.scope.project": "Proje",
  "settings.skills.import.scopeEmpty": "Bu kapsamda beceri bulunamadı.",
  "settings.skills.import.scopeLabel": "Kapsam",
  "settings.skills.import.selectAll": "Tümünü seç",
  "settings.skills.import.selectSource": "Bu kaynaktaki tüm becerileri seç",
  "settings.skills.import.selectionCount": "{selected}/{total} seçili",
  "settings.skills.import.skillCount": "{count} beceri",
  "settings.skills.import.skillDetailsEmpty":
    "Beceri ayrıntıları mevcut değil. Uygulama hizmetleri yenilendikten sonra yeniden tarayın.",
  "settings.skills.import.skipReason.sameNameExists": "Ad zaten kullanılıyor",
  "settings.skills.import.skipReason.targetExists": "Dizin zaten var",
  "settings.skills.import.skipped": "Atlandı",
  "settings.skills.import.start": "Seçili becerileri içe aktar",
  "settings.skills.import.summary": "İçe aktarılabilir {count} beceri bulundu",
  "settings.skills.import.target.global": "Genel kapsama aktar",
  "settings.skills.import.target.project": "Projeye aktar",
  "settings.skills.import.targetLabel": "İçe aktarma hedefi",
  "settings.skills.import.title": "Harici ajan becerilerini içe aktar",
  "settings.skills.noDescription": "Açıklama yok",
  "settings.skills.refresh": "Yenile",
  "settings.skills.refreshing": "Yenileniyor...",
  "settings.skills.remoteContext": "Geçerli uzak çalışma alanı: {target}",
  "settings.skills.remoteSync.clearAll": "Tümünü temizle",
  "settings.skills.remoteSync.collapseDescription": "Daha az göster",
  "settings.skills.remoteSync.complete": "Skill eşitlemesi tamamlandı.",
  "settings.skills.remoteSync.empty": "Yerel kullanıcı skill'i bulunamadı.",
  "settings.skills.remoteSync.existing": "Uzakta zaten var",
  "settings.skills.remoteSync.expandDescription": "Daha fazla göster",
  "settings.skills.remoteSync.failed": "Başarısız",
  "settings.skills.remoteSync.filteredEmpty":
    "Yalnızca uzakta zaten bulunan Skill'ler mevcut. Görmek için \"Mevcut uzak skill'leri göster\" seçeneğini açın.",
  "settings.skills.remoteSync.loading": "Yerel Skill'ler yükleniyor...",
  "settings.skills.remoteSync.noSelection": "En az bir eksik skill seçin.",
  "settings.skills.remoteSync.open": "Beceriyi eşitle",
  "settings.skills.remoteSync.selectAll": "Tümünü seç",
  "settings.skills.remoteSync.selectionCount": "{selected}/{total} seçildi",
  "settings.skills.remoteSync.showExisting": "Mevcut uzak skill'leri göster",
  "settings.skills.remoteSync.sizeLimit.archive":
    "Eşitleme başarısız: oluşturulan eşitleme arşivi yaklaşık {actualSize}, eşitleme başına {maxSize} sınırını aşıyor. Bazı Skill'lerin seçimini kaldırıp yeniden deneyin. Uzak ana bilgisayara hiçbir şey yazılmadı.",
  "settings.skills.remoteSync.sizeLimit.extractedContent":
    "Eşitleme başarısız: çıkarılan Skill içeriği yaklaşık {actualSize}, uzak sınır {maxSize} değerini aşıyor. Bazı Skill'lerin seçimini kaldırıp yeniden deneyin.",
  "settings.skills.remoteSync.sizeLimit.selectedContent":
    "Eşitleme başarısız: seçilen Skill'ler yaklaşık {actualSize} içerik barındırıyor, eşitleme başına {maxSize} sınırını aşıyor. Bazı Skill'lerin seçimini kaldırıp yeniden deneyin. Uzak ana bilgisayara hiçbir şey yazılmadı.",
  "settings.skills.remoteSync.skipped": "Atlandı",
  "settings.skills.remoteSync.start": "Seçilenleri eşitle",
  "settings.skills.remoteSync.synced": "Eşitlendi",
  "settings.skills.remoteSync.syncing": "Skill'ler eşitleniyor...",
  "settings.skills.remoteSync.target": "Hedef: {target}",
  "settings.skills.remoteSync.title": "Skill'leri uzak hedefe eşitle",
  "settings.skills.remoteSync.warningDescription":
    "Eşitleme, yerel kullanıcı düzeyi Skill'leri uzak ana bilgisayara taşır; ancak tüm bağımlı veriler ve sistem ortamı yetenekleri garanti edilemez. Bir Skill uzak ortam, izinler veya eksik bağımlılıklar nedeniyle kullanılamıyorsa uzak sunucuda kurun veya bağımlılıkları ekleyin.",
  "settings.skills.remoteSync.warningTitle":
    "Skill verisi ve ortam kullanılabilirliği",
  "settings.skills.removeFailed": "Beceri kaldırılamadı.",
  "settings.skills.removeFromCommon": "Ortak dizinden kaldır",
  "settings.skills.removedFromCommon": "Ortak becerilerden kaldırıldı.",
  "settings.skills.scope.personal": "Kişisel",
  "settings.skills.scope.plugin": "Eklenti",
  "settings.skills.scope.workspaceFallback": "Proje",
  "settings.skills.searchPlaceholder": "Beceri ara...",
  "settings.skills.title": "Beceriler",
  "settings.skills.userScopeDesktopOnly":
    "Kullanıcı düzeyindeki beceriler bu aşamada yalnızca masaüstünde kullanılabilir.",
  "settings.source.abandonMigration": "Birleştirmeden vazgeç",
  "settings.source.abandonMigrationDescription":
    "Diğer geçmiş kayıtları arşivlenecek. Mevcut geçmiş bu dizinde kalacak. Birleştirmeyi daha sonra yeniden deneyebilirsiniz.",
  "settings.source.abandonMigrationTitle":
    "Mevcut geçmiş korunsun ve otomatik birleştirme durdurulsun mu?",
  "settings.source.addRoute":
    "Bağlantı ekle — bu cihaz için başka bir SSH hedefi kullan",
  "settings.source.archivedAt": "Arşivlenme zamanı: {time}",
  "settings.source.assetInstallModeMenu": "Kaynak indirme yöntemi",
  "settings.source.assetInstallModeShort.local-download-upload":
    "Yerel cihazdan yükleme",
  "settings.source.assetInstallModeShort.remote-download":
    "Uzak cihazda indirme",
  "settings.source.clearUnfinished": "Tümünü temizle",
  "settings.source.clearUnfinishedDescription":
    "Tamamlanmamış tüm bağlantı kayıtlarını silin. Daha önce bağlanılan cihazlar korunur.",
  "settings.source.connect": "Bağlan",
  "settings.source.connectAndIdentify": "Bağlan",
  "settings.source.connectionAddress": "Adres",
  "settings.source.connectionHistoryNeedsAttention":
    "Bağlantı geçmişinin incelenmesi gerekiyor",
  "settings.source.connectionName": "Bağlantı adı",
  "settings.source.connectionNameHint":
    "Yalnızca bu bağlantıyı Quin'daki diğer bağlantılardan ayırt etmek için kullanılır.",
  "settings.source.connectionNameRequired": "Bağlantı adı gerekli.",
  "settings.source.controllerUpdateRequired":
    "Önce bu Quin Desktop kurulumunu güncelleyin. Quin Server buradan güncellenemez.",
  "settings.source.copyDeviceId": "Cihaz kimliğini kopyala",
  "settings.source.currentProfile": "Geçerli",
  "settings.source.defaultProfile": "Varsayılan",
  "settings.source.defaultProfileMenuItem": "Varsayılan bağlantı",
  "settings.source.deleteConnectionRecord": "Bağlantı kaydını sil",
  "settings.source.deleteProfileRecord": "Bağlantı kaydını sil",
  "settings.source.deviceName": "Cihaz adı",
  "settings.source.deviceNameRequired": "Cihaz adı gerekli.",
  "settings.source.devicesHeading": "Cihazlar",
  "settings.source.disconnect": "Bağlantıyı kes",
  "settings.source.disconnectHint":
    "Bağlantıyı kestikten sonra uzak görevler çalışmaya devam eder.",
  "settings.source.editConnection": "Düzenle",
  "settings.source.editConnectionDescription":
    "Bağlantıda yaptığınız değişiklikler bir sonraki bağlantıda geçerli olur. Mevcut proje ve görevler değişmez.",
  "settings.source.editConnectionTitle": "Bağlantıyı düzenle",
  "settings.source.empty": "Henüz uzak cihaz bağlantısı yok.",
  "settings.source.error.connection-profile-unavailable":
    "Bu bağlantı artık kullanılamıyor. Yenileyip tekrar deneyin.",
  "settings.source.error.credentials-required":
    "SSH kimlik bilgileri otomatik olarak alınamadı. Önce bu cihaza bir kez bağlanın.",
  "settings.source.error.recent-project-unresolved":
    "Önceki proje belirlenemedi. Kenar çubuğundan bir proje seçin.",
  "settings.source.error.source-server-control-unresponsive":
    "Uzak hizmet yanıt vermiyor. Cihazda oturum açıp hizmeti kontrol edin, ardından yeniden deneyin.",
  "settings.source.error.source-server-operation-in-progress":
    "Bu cihazda başka bir işlem sürüyor. Daha sonra yeniden deneyin.",
  "settings.source.error.source-server-remove-callback-failed":
    "Bağlantılar temizlenemediği için cihaz kaldırılamıyor. Hiçbir şey silinmedi.",
  "settings.source.error.source-server-remove-callback-failed.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "settings.source.error.source-server-remove-callback-missing":
    "Masaüstü bağlantılarını temizleme işlemi henüz hazır olmadığı için cihaz kaldırılamıyor.",
  "settings.source.error.source-server-remove-callback-missing.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "settings.source.error.source-server-remove-persist-failed":
    "Cihazın bağlantısı kesildi ancak yerel kayıtların tümü silinemedi. Daha sonra yeniden deneyin.",
  "settings.source.error.source-server-remove-persist-failed.reason":
    "Ayrıntılara bakın, yönergeleri izleyin ve yeniden deneyin.",
  "settings.source.error.source-server-stop-failed":
    "Uzak hizmet durdurulamadı. Daha sonra yeniden deneyin veya hizmeti kontrol etmek için cihazda oturum açın.",
  "settings.source.exportMigrationJson":
    "Geçiş ayrıntılarını JSON olarak dışa aktar",
  "settings.source.exportMigrationReport": "JSON olarak dışa aktar",
  "settings.source.forceUpdate": "Güncellemeyi zorla",
  "settings.source.forceUpdateDescription":
    "Zorla güncelleme, bu cihazda hâlâ çalışan görevleri durdurur. Bu görevlerin kesintiye uğramasını onaylayın.",
  "settings.source.forceUpdateTitle": "Bu cihaz zorla güncellensin mi?",
  "settings.source.hideMigrationReport": "Geçiş raporunu gizle",
  "settings.source.hideProjectDeviceNames":
    "Proje satırlarında cihaz adlarını gizle",
  "settings.source.hideProjectDeviceNamesDescription":
    "Görev listesindeki proje satırlarında uzak cihaz adlarını gizler. Adları görmek için imleci satırın üzerine getirin.",
  "settings.source.identityChangeConfirm": "Yeni cihaz olarak kullan",
  "settings.source.identityChangeDescription":
    "Yeni bir cihaz kaydı ve bağımsız bir bağlantı kaydı oluşturmak için onaylayın. Mevcut görev geçmişi önceki cihazda kalır.",
  "settings.source.identityChangeTitle": "Bağlantı hedefinin kimliği değişti",
  "settings.source.info.deviceId": "Cihaz kimliği",
  "settings.source.info.hostname": "Ana makine adı",
  "settings.source.info.osUser": "Sistem kullanıcısı",
  "settings.source.info.version": "Sürüm",
  "settings.source.keepSavedSecret":
    "Kayıtlı kimlik bilgisini korumak için boş bırakın",
  "settings.source.label": "Kaynak",
  "settings.source.lastConnectError": "Son bağlantı hatası: {error}",
  "settings.source.lastConnected": "Son başarılı bağlantı: {time}",
  "settings.source.lastOnline": "Son çevrimiçi olma zamanı: {time}",
  "settings.source.lastOnlineNow": "Az önce çevrimiçiydi",
  "settings.source.linesTitle": "Bağlantılar",
  "settings.source.loginUnavailable":
    "Hesabınızla bu cihazda oturum açmanız gerekir. Ayarlar bölümünden oturum açılamaz.",
  "settings.source.managementTitle": "Uzak bağlantılar",
  "settings.source.migrationConflictCount": "{count} çakışma",
  "settings.source.migrationConnectRequired":
    "Bağlandıktan sonra kullanılabilir",
  "settings.source.migrationCountsRequireConnection":
    "Geçiş sayılarını görmek için bu cihaza bağlanın.",
  "settings.source.migrationDetailUnavailable": "Ayrıntılara ulaşılamıyor",
  "settings.source.migrationMergedHistory":
    "{count} bağlantının geçmişi birleştirildi",
  "settings.source.migrationPhase.aliasPublished":
    "Çalışma alanının diğer adı yayımlandı",
  "settings.source.migrationPhase.backupsCreated": "Yedekler oluşturuldu",
  "settings.source.migrationPhase.completed": "Geçiş tamamlandı",
  "settings.source.migrationPhase.configDirsMerged":
    "Yapılandırma dizinleri birleştirildi",
  "settings.source.migrationPhase.preflight": "Ön kontrol",
  "settings.source.migrationPhase.sessionDbMerged":
    "Oturum verileri birleştirildi",
  "settings.source.migrationPhase.taskDbMerged": "Görev verileri birleştirildi",
  "settings.source.migrationReport": "Geçiş raporu",
  "settings.source.migrationStatus.abandoned": "Arşivlendi",
  "settings.source.migrationStatus.abandonedDiverged":
    "Arşivlendi (sonradan değişti)",
  "settings.source.migrationStatus.completed": "Tamamlandı",
  "settings.source.migrationStatus.failed": "Başarısız",
  "settings.source.migrationStatus.running": "Geçiş yapılıyor",
  "settings.source.neverConnected": "Bağlı değil",
  "settings.source.neverOnline": "Hiç çevrimiçi olmadı",
  "settings.source.newConnection": "Yeni bağlantı",
  "settings.source.newTask": "Yeni görev",
  "settings.source.noMigrationIssues": "Geçiş sorunu yok.",
  "settings.source.noOpenProjects": "Bu cihazda açık proje yok.",
  "settings.source.offline": "Bağlı değil",
  "settings.source.online": "Bağlı",
  "settings.source.operationFailed":
    "İşlem başarısız oldu. Daha sonra yeniden deneyin.",
  "settings.source.otherSavedConnections": "Diğer kayıtlı bağlantılar",
  "settings.source.otherSavedConnectionsCount":
    "Diğer kayıtlı bağlantılar ({count})",
  "settings.source.pending": "Bağlı değil",
  "settings.source.pendingDescription":
    "Bağlantı kurulduğunda cihaz bilgileri otomatik olarak güncellenir",
  "settings.source.pendingMigrationCount": "{count} beklemede",
  "settings.source.preferences": "Tercihler",
  "settings.source.profileName": "Bağlantı adı",
  "settings.source.projectCount": "{count} proje",
  "settings.source.projectOpened": "Açık",
  "settings.source.recentLog": "Son günlük kayıtlarını görüntüle",
  "settings.source.recentProjects": "Son projeler",
  "settings.source.reconnect": "Yeniden bağlan",
  "settings.source.reinstallAndConnect": "Yeniden kur ve bağlan",
  "settings.source.reinstallRemoteService": "Uzak hizmeti yeniden kur",
  "settings.source.reinstallRemoteServiceConfirm": "Yeniden kur",
  "settings.source.reinstallRemoteServiceDescription":
    "Quin Server {version}, {source} üzerinde yeniden kurulacak. Hasarlı program dosyaları değiştirilecek. Projeler, görevler, ayarlar ve oturum açma bilgileri korunacak.",
  "settings.source.reinstallRemoteServiceHint":
    "Bu bilgisayardaki sürüm kullanılır. Proje ve görevler korunur.",
  "settings.source.reinstallRemoteServiceTitle":
    "Uzak hizmet yeniden kurulsun mu?",
  "settings.source.reinstallRequired":
    "Quin Server uzak cihazdan kaldırıldı. Bağlantı ve görev kayıtları bu cihazda saklanmaya devam ediyor.",
  "settings.source.remoteServiceInterruptionDescription":
    "Bu işlem, cihazda çalışan tüm görevleri kesintiye uğratır. Görevler otomatik olarak devam etmez.",
  "settings.source.remoteServiceNoRunningTasks":
    "Şu anda bu cihazda çalışan görev yok.",
  "settings.source.remoteServiceOtherClientsNotice":
    "Başka bir bilgisayardaki Quin bu cihaza bağlıysa uzak hizmeti yeniden başlatabilir.",
  "settings.source.remoteServiceRunningTasksUnavailable":
    "Cihaz görev listesini iletmedi.",
  "settings.source.remoteServiceUpdateRequired":
    "Uzak hizmet güncellendikten sonra kullanılabilir",
  "settings.source.removeAllLines": "Tüm bağlantıları kaldır",
  "settings.source.removeOpenProjects":
    "Şu açık projelerin bağlantısı kesilecek:\n{projects}",
  "settings.source.removeProfile": "Bağlantıyı kaldır",
  "settings.source.removeProfileDescription":
    "{name} bağlantısı ve bu bağlantının kayıtlı kimlik bilgileri bu cihazdan kaldırılacak.",
  "settings.source.removeProfileTitle": "Bu bağlantı kaldırılsın mı?",
  "settings.source.removeSourceServer": "Cihazı kaldır",
  "settings.source.removeSourceServerDescription":
    "Bu işlem tüm yerel bağlantıları, kimlik bilgilerini ve proje kayıtlarını kaldırır. Uzak hizmetler ve veriler etkilenmez.",
  "settings.source.removeSourceServerTitle": "Bu cihaz kaldırılsın mı?",
  "settings.source.renameProfile": "Bağlantıyı yeniden adlandır",
  "settings.source.renameSource": "Yeniden adlandır",
  "settings.source.restartRemoteService": "Uzak hizmeti yeniden başlat",
  "settings.source.restartRemoteServiceTitle":
    "Uzak hizmet yeniden başlatılsın mı?",
  "settings.source.retiredEntryNote":
    "Bağlantı hedefi değişti. Yeni kimlik doğrulandı.",
  "settings.source.retiredNameSuffix": " (eski)",
  "settings.source.retiredProfiles": "Arşivlenmiş bağlantılar",
  "settings.source.retiredProfilesDescription":
    "Bağlantı hedefinin kimliği değiştiği için arşivlendi. Kayıt amacıyla saklanır.",
  "settings.source.retiredProfilesWithCount":
    "Arşivlenmiş bağlantılar ({count})",
  "settings.source.retiredReason.reinstalled":
    "Bağlantı hedefinin kimliği değiştiği için arşivlendi. Kayıt amacıyla saklanıyor.",
  "settings.source.retry": "Yeniden dene",
  "settings.source.retryMigration": "Birleştirmeyi yeniden dene",
  "settings.source.searchEmpty": "“{query}” ile eşleşen cihaz yok",
  "settings.source.searchPlaceholder": "Cihaz, adres veya proje ara",
  "settings.source.setDefault": "Varsayılan bağlantı olarak ayarla",
  "settings.source.showAllProjects": "Tümünü göster ({count})",
  "settings.source.showInSidebar": "Kenar çubuğunda göster",
  "settings.source.showLessProjects": "Daha az göster",
  "settings.source.showMigrationReport": "Geçiş raporu",
  "settings.source.startupAutoReconnect":
    "Başlangıçta otomatik olarak yeniden bağlan",
  "settings.source.startupAutoReconnectDescription":
    "Başlangıçta, son 7 gün içinde çevrimiçi görülen cihazlara yeniden bağlanır. Değişiklikler bir sonraki başlatmada geçerli olur.",
  "settings.source.state.absent": "Yapılandırılmadı",
  "settings.source.state.bootstrapping": "Başlatılıyor",
  "settings.source.state.failed": "Bağlantı kurulamadı",
  "settings.source.state.identityChangePending":
    "Kimlik değişikliği onay bekliyor",
  "settings.source.state.needsInstall": "Kurulum gerekli",
  "settings.source.state.needsUpgrade": "Sürüm yükseltmesi gerekli",
  "settings.source.state.offline": "Çevrimdışı",
  "settings.source.state.online": "Çevrimiçi",
  "settings.source.state.retrying": "Bağlantı yeniden kuruluyor",
  "settings.source.state.updating": "Güncelleniyor",
  "settings.source.stopRemoteService": "Uzak hizmeti durdur",
  "settings.source.stopRemoteServiceStartupReconnectNotice":
    "“Başlangıçta otomatik olarak yeniden bağlan” seçeneği açık olduğu için Quin'u bir sonraki açışınızda uzak hizmet yeniden başlatılacak.",
  "settings.source.stopRemoteServiceTitle": "Uzak hizmet durdurulsun mu?",
  "settings.source.unfinishedConnections": "Tamamlanmamış bağlantılar",
  "settings.source.unidentifiedProfiles": "Bağlı değil",
  "settings.source.unidentifiedProfilesDescription":
    "Önceki sürümlerden kalan veya henüz başarıyla bağlanılmamış bağlantı kayıtları. Bağlantı kurulduğunda cihaz bilgileri güncellenir.",
  "settings.source.uninstalled": "Kaldırıldı",
  "settings.source.unknownDevice": "Uzak cihaz",
  "settings.source.update": "Güncelle",
  "settings.source.updateAvailable": "Uzak bileşen için bir güncelleme var.",
  "settings.source.updateAvailableVersion": "v{version} sürümüne güncelle",
  "settings.source.updateInProgress": "Uzak bileşen güncelleniyor...",
  "settings.source.updateLog": "Güncelleme günlüğü ({count})",
  "settings.source.updateLogWaiting": "Güncelleme günlükleri bekleniyor…",
  "settings.source.updateNow": "Şimdi güncelle",
  "settings.source.updatePhase.checking":
    "Cihaz ve güncelleme dosyaları kontrol ediliyor",
  "settings.source.updatePhase.completed": "Güncelleme tamamlandı",
  "settings.source.updatePhase.downloading": "Güncelleme dosyaları indiriliyor",
  "settings.source.updatePhase.installing": "Quin Server kuruluyor",
  "settings.source.updatePhase.preparing": "Güncelleme hazırlanıyor",
  "settings.source.updatePhase.reconnecting":
    "Hizmet başlatılıyor ve yeniden bağlanılıyor",
  "settings.source.updatePhase.uploading": "Güncelleme dosyaları yükleniyor",
  "settings.source.updateProgress":
    "Uzak bileşen güncellemesinin ilerleme durumu",
  "settings.source.updateRequired":
    "Bağlanmadan önce uzak bileşeni güncelleyin.",
  "settings.source.versionDetails":
    "Geçerli sürüm v{current} · Uyumlu en düşük sürüm v{minimum} · Güncelleme sırasında uzak görevler kısa süreliğine duraklar",
  "settings.sourceServers.empty": "Henüz cihaz eklenmedi.",
  "settings.sourceServers.loading": "Cihaz durumu okunuyor…",
  "settings.sourceServers.localOnly":
    "Cihaz yönetimi yalnızca yerel masaüstünde kullanılabilir.",
  "settings.sourceServers.refresh": "Yenile",
  "settings.sourceServers.status.absent": "Yapılandırılmadı",
  "settings.sourceServers.status.bootstrapping": "Önyükleniyor",
  "settings.sourceServers.status.failed": "Başarısız",
  "settings.sourceServers.status.identity-change-pending":
    "Kimlik değişikliği bekliyor",
  "settings.sourceServers.status.needs-install": "Kurulum gerekli",
  "settings.sourceServers.status.needs-upgrade": "Yükseltme gerekli",
  "settings.sourceServers.status.offline": "Çevrimdışı",
  "settings.sourceServers.status.online": "Çevrimiçi",
  "settings.sourceServers.status.retrying": "Yeniden deneniyor",
  "settings.sourceServers.status.updating": "Güncelleniyor",
  "settings.sourceServers.summary": "{count} cihaz",
  "settings.sourceServers.title": "Cihazlar",
  "settings.sourceServers.workspaceCount": "{count} çalışma alanı",
  "settings.subagents.addDescription":
    "Alt ajanın adını, araçlarını ve sistem istemini girin. Listeye dönmek için kaydedin.",
  "settings.subagents.addNew": "Yeni alt ajan",
  "settings.subagents.backToList": "Geri",
  "settings.subagents.color.blue": "Mavi",
  "settings.subagents.color.cyan": "Camgöbeği",
  "settings.subagents.color.green": "Yeşil",
  "settings.subagents.color.orange": "Turuncu",
  "settings.subagents.color.pink": "Pembe",
  "settings.subagents.color.purple": "Mor",
  "settings.subagents.color.red": "Kırmızı",
  "settings.subagents.color.yellow": "Sarı",
  "settings.subagents.delete.description":
    "“{name}” adlı alt ajanı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.",
  "settings.subagents.delete.title": "Alt ajanı sil",
  "settings.subagents.description":
    "Quin Agent'ın kullandığı kullanıcı düzeyindeki alt ajan Markdown dosyalarını yönetin.",
  "settings.subagents.edit": "Alt ajanı düzenle",
  "settings.subagents.editDescription":
    "Alt ajanın yapılandırmasını düzenleyin. Listeye dönmek için kaydedin.",
  "settings.subagents.empty": "Alt ajan bulunamadı",
  "settings.subagents.filter.all": "Tümü",
  "settings.subagents.filter.disabled": "Devre dışı",
  "settings.subagents.filter.enabled": "Etkin",
  "settings.subagents.footerSummary": "{total} alt ajan · {enabled} etkin",
  "settings.subagents.form.background.description":
    "Model istediğinde alt ajanın arka plan görevi olarak çalışmasına izin verin.",
  "settings.subagents.form.background.label": "Arka planda çalıştır",
  "settings.subagents.form.color.label": "Renk",
  "settings.subagents.form.description":
    "Kaydettiğinizde kullanıcı düzeyindeki Markdown profili, çalışma zamanının kullandığı kök depolama dizinine yazılır.",
  "settings.subagents.form.description.label": "Açıklama",
  "settings.subagents.form.description.placeholder":
    "Modele gösterilen kısa açıklama",
  "settings.subagents.form.disallowedTools.label": "İzin verilmeyen araçlar",
  "settings.subagents.form.injectAgentsMd.label": "AGENTS.md içeriğini ekle",
  "settings.subagents.form.maxTurns.label": "En fazla tur sayısı",
  "settings.subagents.form.maxTurns.placeholder": "Devral",
  "settings.subagents.form.model.label": "Model",
  "settings.subagents.form.name.label": "Ad",
  "settings.subagents.form.name.placeholder": "code-reviewer",
  "settings.subagents.form.permissionMode.label": "İzin modu",
  "settings.subagents.form.skills.label": "Beceriler",
  "settings.subagents.form.systemPrompt.label": "Sistem istemi",
  "settings.subagents.form.systemPrompt.placeholder":
    "Bu alt ajanın rolünü ve kurallarını açıklayın...",
  "settings.subagents.form.tools.card.title":
    "Bu alt ajanın hangi araçları kullanabileceğini belirleyin.",
  "settings.subagents.form.tools.inheritAll": "Tümünü devral",
  "settings.subagents.form.tools.label": "İzin verilen araçlar",
  "settings.subagents.form.tools.mode.all": "Varsayılan olarak tüm izinler",
  "settings.subagents.form.tools.mode.custom":
    "İzin verilen araçları özelleştir",
  "settings.subagents.form.validation.descriptionRequired":
    "Açıklama zorunludur",
  "settings.subagents.form.validation.modelUnavailable":
    "Kaydetmeden önce kullanılabilir bir model seçin",
  "settings.subagents.form.validation.nameCharacters":
    "Yalnızca İngilizce harf, rakam ve kısa çizgi (-) kullanılabilir; boşluk, alt çizgi ve Türkçe karakterler desteklenmez",
  "settings.subagents.form.validation.nameLength":
    "Uzunluk {min} ile {max} karakter arasında olmalıdır",
  "settings.subagents.form.validation.promptRequired":
    "Sistem istemi zorunludur",
  "settings.subagents.form.validation.thoughtLevelUnavailable":
    "Bu modelin desteklediği bir akıl yürütme düzeyi seçin",
  "settings.subagents.group.builtIn": "Yerleşik alt ajanlar",
  "settings.subagents.group.builtIn.hint":
    "Yerleşik profiller, çalışma zamanının varsayılan profilleridir ve burada düzenlenemez.",
  "settings.subagents.group.plugin": "Eklenti alt ajanları",
  "settings.subagents.group.plugin.hint":
    "Eklenti profilleri etkin eklentilerden yüklenir. Burada yalnızca modeli ve akıl yürütme düzeyini değiştirebilirsiniz.",
  "settings.subagents.group.user": "Yüklü",
  "settings.subagents.model.defaultMain": "Varsayılanı devral",
  "settings.subagents.model.inherit": "Devral",
  "settings.subagents.model.lite": "Hafif model",
  "settings.subagents.model.main": "Ana model",
  "settings.subagents.model.select": "Model seç",
  "settings.subagents.modelLoadFailed": "Model listesi yüklenemedi.",
  "settings.subagents.noDescription": "Açıklama yok",
  "settings.subagents.openUserAgentsFolder":
    "Kullanıcının alt ajan klasörünü aç",
  "settings.subagents.permissionMode.acceptEdits": "Düzenlemeleri kabul et",
  "settings.subagents.permissionMode.auto": "Otomatik",
  "settings.subagents.permissionMode.bypassPermissions":
    "İzin denetimlerini atla",
  "settings.subagents.permissionMode.default": "Varsayılan",
  "settings.subagents.permissionMode.dontAsk": "Sorma",
  "settings.subagents.permissionMode.plan": "Plan modu",
  "settings.subagents.reasoningUnavailable":
    "Akıl yürütme düzeyi kullanılamıyor",
  "settings.subagents.scope.builtIn": "Yerleşik",
  "settings.subagents.scope.label": "Kapsam",
  "settings.subagents.scope.plugin": "Eklenti",
  "settings.subagents.scope.workspace": "Çalışma alanı",
  "settings.subagents.searchPlaceholder": "Alt ajan ara...",
  "settings.subagents.table.enabled": "Etkin",
  "settings.subagents.table.model": "Model",
  "settings.subagents.table.name": "Ad",
  "settings.subagents.table.scope": "Kapsam",
  "settings.subagents.table.tools": "Araçlar",
  "settings.subagents.title": "Alt ajanlar",
  "settings.subagents.toggleAria": "{name} etkinlik durumunu değiştir",
  "settings.subagents.tools.all": "Tüm araçlar",
  "settings.subagents.tools.inherit": "Araçları devral",
  "settings.subagents.toolsCount": "{count} araç",
  "settings.subagents.userScopeDesktopOnly":
    "Kullanıcı düzeyindeki alt ajanlar şu anda yalnızca masaüstünde kullanılabilir.",
  "settings.subagents.workspaceScopeUnsupported":
    "Çalışma alanı düzeyinde oluşturma ve düzenleme desteklenmiyor",
  "settings.subtitle":
    "Soldan bir ayar bölümü seçin ve ayrıntıları sağdaki panelde düzenleyin.",
  "settings.systemDescription":
    "Bu tercihler geçerli pencerenin görünümünü ve kullanımını etkiler.",
  "settings.systemTitle": "Genel",
  "settings.taskAutoArchive": "Eski oturumları otomatik arşivle",
  "settings.taskAutoArchiveDays": "Arşivleme öncesi saklama süresi",
  "settings.taskAutoArchiveDays.option.14": "14 gün sonra arşivle",
  "settings.taskAutoArchiveDays.option.3": "3 gün sonra arşivle",
  "settings.taskAutoArchiveDays.option.30": "30 gün sonra arşivle",
  "settings.taskAutoArchiveDays.option.7": "7 gün sonra arşivle",
  "settings.taskAutoArchiveDaysDescription":
    "Bir oturum ancak son güncellemesinden bu yana geçen süre bu süreyi aştığında otomatik arşivlemeye uygun olur.",
  "settings.taskAutoArchiveDescription":
    "Son etkinliğinden bu yana saklama süresini aşan oturumları düzenli aralıklarla arşivler. Sabitlenmiş ve çalışan oturumlar bundan etkilenmez.",
  "settings.teams.archive.action": "Arşivle",
  "settings.teams.archive.confirmAction": "Arşivle",
  "settings.teams.archive.confirmDescription":
    "Arşivlenen ekip günlük listeden çıkar; üyeleri, davetleri ve projeleri donar. Bunu istediğiniz zaman geri alabilirsiniz.",
  "settings.teams.archive.confirmTitle": "“{team}” arşivlensin mi?",
  "settings.teams.archived.badge": "Arşivlendi",
  "settings.teams.archived.notice":
    "Arşivlenen ekip yeni üye, davet veya proje kabul etmez. Yönetmeye devam etmek için önce Geri yükle'yi kullanın.",
  "settings.teams.archived.noticeTitle": "Bu ekip arşivlendi",
  "settings.teams.create.action": "Oluştur",
  "settings.teams.create.description":
    "Oluşturan kişi ekip sahibi olur; ekip yalnızca bir hesap oturumuyla oluşturulabilir.",
  "settings.teams.create.label": "Yeni ekip",
  "settings.teams.create.placeholder": "Ekip adı",
  "settings.teams.delete.action": "Ekibi sil",
  "settings.teams.delete.confirmAction": "Kalıcı olarak sil",
  "settings.teams.delete.confirmDescription":
    "Bu geri alınamaz: ekibin üyelikleri, davetleri ve projeleri onunla birlikte silinir ve kurtarılamaz. Kalıcı olarak silinsin mi?",
  "settings.teams.delete.confirmTitle": "“{team}” kalıcı olarak silinsin mi?",
  "settings.teams.description":
    "Bu kendi sunucu örneğinde ekipler oluşturun, üyeleri ve davetleri yönetin. Adres ve belirteç Kendi sunucu örneği ile paylaşılır.",
  "settings.teams.inviteStatus.accepted": "Tükendi",
  "settings.teams.inviteStatus.expired": "Süresi doldu",
  "settings.teams.inviteStatus.pending": "Beklemede",
  "settings.teams.inviteStatus.revoked": "İptal edildi",
  "settings.teams.invites.code.copied": "Kopyalandı.",
  "settings.teams.invites.code.copy": "Kodu kopyala",
  "settings.teams.invites.code.copyFailed":
    "Kopyalanamadı: bu ortam pano erişimine izin vermiyor.",
  "settings.teams.invites.code.description":
    "Bu kapatıldığında yalnızca durum kalır: sunucu bir özet saklar, kodu da bağlantı taşır; yani ikisi de yalnızca bir kez verilebilir.",
  "settings.teams.invites.code.dismiss": "Anladım",
  "settings.teams.invites.code.title": "Düz kod yalnızca bir kez gösterilir",
  "settings.teams.invites.create": "Davet kodu oluştur",
  "settings.teams.invites.createDescription":
    "Sunucu varsayılanlarını kullanmak için kullanım ve gün alanlarını boş bırakın.",
  "settings.teams.invites.description":
    "Bir davet kodu oluşturup verin; karşı taraf oturum açtıktan sonra ayarlarda kullanır.",
  "settings.teams.invites.draftInvalid":
    "Kullanım ve gün pozitif tam sayı olmalıdır: en fazla {maxDays} gün ve {maxUses} kullanım.",
  "settings.teams.invites.emailLabel": "Bağlı e-posta (isteğe bağlı)",
  "settings.teams.invites.emailPlaceholder": "Yalnızca bu e-posta kullanabilir",
  "settings.teams.invites.empty": "Henüz davet yok.",
  "settings.teams.invites.error": "Davetler okunamadı: {reason}",
  "settings.teams.invites.expiresLabel": "Geçerlilik günü (isteğe bağlı)",
  "settings.teams.invites.expiresPlaceholder": "Gün",
  "settings.teams.invites.labelLabel": "Not (isteğe bağlı)",
  "settings.teams.invites.labelPlaceholder": "Kimin için",
  "settings.teams.invites.link.copy": "Bağlantıyı kopyala",
  "settings.teams.invites.loading": "Davetler yükleniyor…",
  "settings.teams.invites.maxUsesLabel": "Kullanım (isteğe bağlı)",
  "settings.teams.invites.maxUsesPlaceholder": "Kullanım",
  "settings.teams.invites.refresh": "Yenile",
  "settings.teams.invites.remaining": "{count} kullanım kaldı",
  "settings.teams.invites.revoke": "İptal et",
  "settings.teams.invites.revoke.confirmAction": "İptal et",
  "settings.teams.invites.revoke.confirmDescription":
    "Kod hemen çalışmayı durdurur; zaten katılanlar etkilenmez.",
  "settings.teams.invites.revoke.confirmTitle": "Bu davet iptal edilsin mi?",
  "settings.teams.invites.roleLabel": "Verilen rol",
  "settings.teams.invites.title": "Davetler",
  "settings.teams.list.description":
    "Üyelerini, davetlerini ve projelerini aşağıda yönetmek için bir ekip seçin.",
  "settings.teams.list.empty":
    "Bu sunucudaki hiçbir ekip size henüz görünmüyor.",
  "settings.teams.list.error": "Ekipler okunamadı: {reason}",
  "settings.teams.list.label": "Ekipler",
  "settings.teams.list.loading": "Ekipler yükleniyor…",
  "settings.teams.list.refresh": "Yenile",
  "settings.teams.list.select": "Seç",
  "settings.teams.list.selectHint": "Önce yukarıdan bir ekip seçin.",
  "settings.teams.list.selected": "Seçildi",
  "settings.teams.members.add.action": "Ekle",
  "settings.teams.members.add.description":
    "Hesap bu sunucuda zaten var olmalıdır; sahiplik yalnızca devirle geçebilir.",
  "settings.teams.members.add.label": "Üye ekle",
  "settings.teams.members.add.userIdLabel": "Hesap kimliği",
  "settings.teams.members.add.userIdPlaceholder": "Onların hesap kimliği",
  "settings.teams.members.description":
    "Üye eklemek bu sunucudaki hesap kimliğini gerektirir, e-postasını değil.",
  "settings.teams.members.empty": "Bu ekibin henüz üyesi yok.",
  "settings.teams.members.error": "Üyeler okunamadı: {reason}",
  "settings.teams.members.loading": "Üyeler yükleniyor…",
  "settings.teams.members.ownerHint":
    "Sahip satırı değiştirilemez veya kaldırılamaz: sahip önce sahipliği devretmelidir.",
  "settings.teams.members.readOnly":
    "Rolünüz ({role}) üyeleri değiştiremez; bu sayfa salt okunurdur.",
  "settings.teams.members.refresh": "Yenile",
  "settings.teams.members.remove": "Kaldır",
  "settings.teams.members.remove.confirmAction": "Kaldır",
  "settings.teams.members.remove.confirmDescription":
    "{userId} bu ekibe erişimini hemen kaybeder. Bu geri alınamaz.",
  "settings.teams.members.remove.confirmTitle": "Bu üye kaldırılsın mı?",
  "settings.teams.members.roleLabel": "Rol",
  "settings.teams.members.save": "Kaydet",
  "settings.teams.members.title": "Üyeler",
  "settings.teams.members.transfer": "Sahipliği devret",
  "settings.teams.members.transfer.confirmAction": "Devret",
  "settings.teams.members.transfer.confirmDescription":
    "Devirden sonra bu ekipteki rolünüz yöneticiye düşer ve yalnızca {userId} geri devredebilir.",
  "settings.teams.members.transfer.confirmTitle": "Sahiplik devredilsin mi?",
  "settings.teams.members.usage": "{count} / {limit} üye",
  "settings.teams.projects.create": "Yeni proje",
  "settings.teams.projects.description":
    "Bir projenin istemcinin çalışma alanı listesinde görünmesi için sunucu tarafında bir yol gerekir.",
  "settings.teams.projects.empty": "Bu ekibin henüz projesi yok.",
  "settings.teams.projects.error": "Projeler okunamadı: {reason}",
  "settings.teams.projects.loading": "Projeler yükleniyor…",
  "settings.teams.projects.nameLabel": "Proje adı",
  "settings.teams.projects.namePlaceholder": "Proje adı",
  "settings.teams.projects.noPath": "Sunucu tarafı yol yok",
  "settings.teams.projects.pathLabel":
    "Sunucu tarafı çalışma alanı yolu (isteğe bağlı)",
  "settings.teams.projects.pathPlaceholder": "/srv/team/site",
  "settings.teams.projects.readOnly": "Yalnızca sahip proje oluşturabilir.",
  "settings.teams.projects.refresh": "Yenile",
  "settings.teams.projects.title": "Projeler",
  "settings.teams.redeem.action": "Kullan",
  "settings.teams.redeem.description":
    "Davet mi aldınız? Kodu buraya yapıştırın; başarılı kullanım sizi doğrudan o ekibe götürür.",
  "settings.teams.redeem.placeholder": "Davet kodu",
  "settings.teams.redeem.title": "Davet kodunu kullan",
  "settings.teams.restore.action": "Geri yükle",
  "settings.teams.restore.confirmAction": "Geri yükle",
  "settings.teams.restore.confirmDescription":
    "Ekip listeye döner; üyeler, davetler ve projeler değişmez.",
  "settings.teams.restore.confirmTitle": "“{team}” geri yüklensin mi?",
  "settings.teams.role.admin": "Yönetici",
  "settings.teams.role.member": "Üye",
  "settings.teams.role.owner": "Sahip",
  "settings.teams.role.viewer": "İzleyici",
  "settings.teams.title": "Ekipler",
  "settings.teams.unconfigured.description":
    "Ekip yönetimi bir sunucu örneği gerektirir: Kendi sunucu örneği altında hizmet adresini ve erişim belirtecini girin (ya da bir kez oturum açmak için Bağlan'ı kullanın), sonra buraya dönün; bu bölüm örneği otomatik okur.",
  "settings.teams.unconfigured.title":
    "Henüz kendi sunucu örneğine bağlı değil",
  "settings.terminalFontFamily": "Terminal yazı tipi",
  "settings.terminalFontFamilyDescription":
    "Sistem terminali ayarlarının otomatik algılanması için boş bırakın. Quin terminalinde farklı bir yazı tipi kullanmak için bir değer girin.",
  "settings.terminalFontFamilyPlaceholder":
    "Devralmak için boş bırakın. Örnek: MesloLGS NF, monospace",
  "settings.terminalProfile": "Sistem terminali profilini devral",
  "settings.terminalProfileDescription":
    "Yerleşik terminal başlatılırken mümkünse oturum açma kabuğunun ortamı, proxy ayarları, Kubernetes değişkenleri ve yerel terminalin yazı tipi devralınır.",
  "settings.themeCardDescription":
    "Açık veya koyu temayı kullanın ya da sistem ayarını izleyin",
  "settings.themeCardTitle": "Tema",
  "settings.themeMode": "Uygulama teması",
  "settings.themeMode.dark": "Koyu",
  "settings.themeMode.light": "Açık",
  "settings.themeMode.system": "Sistem",
  "settings.themeMode.zai-dark": "Koyu",
  "settings.themeMode.zai-light": "Açık",
  "settings.themeModeDescription":
    "Açık veya koyu temayı seçin ya da sistem temasını izleyin.",
  "settings.title": "Ayarlar",
  "settings.toolGroupingChanges": "Dosya değişikliklerini grupla",
  "settings.toolGroupingChangesDescription":
    "Ardışık Write, Edit ve ApplyPatch çağrılarını bir Değişiklikler bölümünde gruplar.",
  "settings.toolGroupingExplore": "Keşif araçlarını grupla",
  "settings.toolGroupingExploreDescription":
    "Ardışık okuma ve aramaları bir Keşfet bölümünde gruplar.",
  "settings.toolGroupingTerminal": "Terminal komutlarını grupla",
  "settings.toolGroupingTerminalDescription":
    "Ardışık salt okunur olmayan kabuk komutlarını bir Terminal bölümünde gruplar.",
  "settings.toolSearch": "Araç arama",
  "settings.toolSearch.auto": "Otomatik",
  "settings.toolSearch.local": "Yerel",
  "settings.toolSearch.off": "Kapalı",
  "settings.toolSearchDescription":
    "Otomatik mod, modele göre yerleşik veya yerel aramayı seçer. Yerel mod araçları gerektiğinde yükler. Arama kapalıyken araç kataloğunun tamamı gönderilir. Bu ayar yeni oturumlarda ve uygulama yeniden başlatıldığında geri yüklenen oturumlarda geçerlidir. Etkin oturumlar mevcut ayarlarını korur.",
  "settings.totalTokensReminder": "Token bütçesi hatırlatıcısı",
  "settings.totalTokensReminderDescription":
    "Yeni oturumlarda ve uygulama yeniden başlatıldığında geri yüklenen oturumlarda modele sabit bir token bütçesi bildirin ve her turda kalan miktarı iletin. Bu hatırlatıcı kullanımı sınırlamaz. Etkin oturumlar mevcut ayarlarını korur.",
  "settings.uiFontSize": "Arayüz yazı boyutu",
  "settings.uiFontSizeDescription":
    "Simgelerin veya düzenin boyutlarını değiştirmeden arayüz yazı boyutunu ayarlayın.",
  "settings.usage.activeDays": "Etkin günler",
  "settings.usage.activityTitle": "Etkinlik",
  "settings.usage.appUsageLoadingDescription":
    "Uygulamanın yerel oturum geçmişi okunuyor. Bu biraz sürebilir.",
  "settings.usage.appUsageRangeTitle": "Zaman aralığı",
  "settings.usage.averageDailyCredits": "Günlük ortalama kredi",
  "settings.usage.billingBanner.apiKeys": "API anahtarları",
  "settings.usage.billingBanner.buy": "Coding Plan satın al",
  "settings.usage.billingBanner.compactDescription":
    "Kullanım verilerini eşitlemek için {provider} hesabınızı bağlayın.",
  "settings.usage.billingBanner.description":
    "Coding Plan kullanım haklarınızı sorgulamak için {provider} hesabınızı bağlayın. Satın alma veya kurulumdan sonra Quin’da kodlamaya devam edin.",
  "settings.usage.billingBanner.title": "{provider} Coding Plan",
  "settings.usage.billingBanner.usageDetails": "Kullanım ayrıntıları",
  "settings.usage.cacheHitRate": "Önbellek isabet oranı",
  "settings.usage.calls": "Çağrılar",
  "settings.usage.checkApiKey": "Hesabı kontrol et",
  "settings.usage.creditUnit": "kredi",
  "settings.usage.creditsTotal": "Toplam kredi",
  "settings.usage.currentStreak": "Güncel gün serisi",
  "settings.usage.dailyChart.max": "En yüksek",
  "settings.usage.dailyChart.peak": "En yoğun gün",
  "settings.usage.dailyChartDescription":
    "{days} gün boyunca token kullanımının günlük değişimi.",
  "settings.usage.dailyChartTitle": "Günlük token kullanım eğilimi grafiği",
  "settings.usage.dayLabel.fri": "Cum",
  "settings.usage.dayLabel.mon": "Pzt",
  "settings.usage.dayLabel.wed": "Çar",
  "settings.usage.duration.day": "g",
  "settings.usage.duration.hour": "sa",
  "settings.usage.duration.minute": "dk",
  "settings.usage.duration.second": "sn",
  "settings.usage.emptyDescription":
    "Seçili aralıkta henüz kullanım verisi yok.",
  "settings.usage.emptyTitle": "Henüz kullanım verisi yok",
  "settings.usage.entitlementConcurrency": "Eşzamanlı işlem önceliği",
  "settings.usage.entitlementConcurrencyValue": "{value}",
  "settings.usage.entitlementDescription":
    "Bağlı Coding Plan hesabınızdan tam plan düzeyini, 5 saatlik istem havuzunu, haftalık kotayı ve aylık araç kotasını eşitleyin.",
  "settings.usage.entitlementError":
    "Coding Plan kullanım hakları yüklenemedi. Daha sonra tekrar deneyin veya sağlayıcı yapılandırmasını kontrol edin.",
  "settings.usage.entitlementExpires": "Bitiş tarihi: {date}",
  "settings.usage.entitlementFiveHourUsage": "Kalan 5 saatlik kota",
  "settings.usage.entitlementHidden":
    "Sağlayıcı bu bakiyeyi gizli olarak işaretledi",
  "settings.usage.entitlementLoginRequired": "Oturum açmanız gerekiyor",
  "settings.usage.entitlementMonthlyMcpUsage": "Araç çağrıları",
  "settings.usage.entitlementNoPlan": "Etkin Coding Plan aboneliği yok",
  "settings.usage.entitlementNotConfigured":
    "Kota sorgulamak için bağlı bir Z.ai veya BigModel Coding Plan hesabı bulunamadı. Önce bir Coding Plan hesabı bağlayın.",
  "settings.usage.entitlementPlan": "Etkin plan",
  "settings.usage.entitlementPlanLevel": "Plan düzeyi",
  "settings.usage.entitlementPolicyHint":
    "Kota değerleri güncel kullanım kılavuzuna dayanır ve platform politikasına göre değişebilir.",
  "settings.usage.entitlementPromptCap": "5 saatlik istem havuzu",
  "settings.usage.entitlementPromptCapValue": "{value} istem",
  "settings.usage.entitlementRealtime":
    "Sağlayıcının kota API’sinden eşitlendi",
  "settings.usage.entitlementRemaining": "Araç kullanımı",
  "settings.usage.entitlementResetAt": "Sıfırlama zamanı: {time}",
  "settings.usage.entitlementResetTime": "Sonraki sıfırlama",
  "settings.usage.entitlementServerMcpUsage": "Quin MCP",
  "settings.usage.entitlementStatusActive": "Etkin",
  "settings.usage.entitlementStatusError": "Hata",
  "settings.usage.entitlementStatusLoading": "Yükleniyor",
  "settings.usage.entitlementStatusLoginRequired": "Oturum açmanız gerekiyor",
  "settings.usage.entitlementStatusNoPlan": "Abonelik yok",
  "settings.usage.entitlementStatusNotConfigured": "Yapılandırılmadı",
  "settings.usage.entitlementTitle": "Coding Plan kullanım hakları",
  "settings.usage.entitlementTokenUsage":
    "5 saatlik istem havuzunda kullanılan oran: {percent}",
  "settings.usage.entitlementToolCap": "Aylık MCP/araç kotası",
  "settings.usage.entitlementToolCapValue": "{value}/ay",
  "settings.usage.entitlementUsageDetails": "Araç kullanım ayrıntıları",
  "settings.usage.entitlementWeeklyUsage": "Kalan haftalık kota",
  "settings.usage.error":
    "Kullanım istatistikleri yüklenemedi. Daha sonra yeniden deneyin veya ağı ve sağlayıcı yapılandırmasını kontrol edin.",
  "settings.usage.estimationHint":
    "Yerel oturum geçmişine göre tahmin edilmiştir",
  "settings.usage.favoriteModel": "En çok kullanılan model",
  "settings.usage.favoriteModelShare": "Kullanım payı: {share}",
  "settings.usage.heatmap.intensity": "En yüksek yoğunluk",
  "settings.usage.heatmap.less": "Daha az",
  "settings.usage.heatmap.more": "Daha çok",
  "settings.usage.heatmap.range.cumulative": "Birikimli",
  "settings.usage.heatmap.range.daily": "Günlük",
  "settings.usage.heatmap.range.weekly": "Haftalık",
  "settings.usage.heatmapCell": "{date}\n{tokens} token · {turns} mesaj",
  "settings.usage.heatmapCumulativeCell":
    "{date} haftası sonuna kadar toplam\n{tokens} token · {turns} mesaj",
  "settings.usage.heatmapCumulativeToolCell":
    "{date} haftası sonuna kadar toplam\n{tokens} token · {tools} araç çağrısı",
  "settings.usage.heatmapDescription":
    "En yoğun gün {day} idi. Yaklaşık {tokens} token kullanıldı.",
  "settings.usage.heatmapTitle": "Token etkinliği",
  "settings.usage.heatmapToolCell":
    "{date}\n{tokens} token · {tools} araç çağrısı",
  "settings.usage.heatmapWeeklyCell":
    "{date} haftası\n{tokens} token · {turns} mesaj",
  "settings.usage.heatmapWeeklyToolCell":
    "{date} haftası\n{tokens} token · {tools} araç çağrısı",
  "settings.usage.lastRefreshTime": "Son yenileme: {time}",
  "settings.usage.lifetimePeakTokens": "En yüksek token sayısı",
  "settings.usage.lifetimeTotalTokens": "Toplam token sayısı",
  "settings.usage.loadingTitle": "Kullanım hesaplanıyor",
  "settings.usage.longestSession": "En uzun oturum",
  "settings.usage.longestStreak": "En uzun gün serisi",
  "settings.usage.messages": "Mesajlar",
  "settings.usage.modelChart.cachedInput": "Önbelleğe alınan",
  "settings.usage.modelChart.input": "Girdi",
  "settings.usage.modelChart.other": "Diğer modeller",
  "settings.usage.modelChart.output": "Çıktı",
  "settings.usage.modelChart.remoteTokens": "Kaynak: model-usage API'si",
  "settings.usage.modelChart.uncachedInput": "Önbelleğe alınmayan",
  "settings.usage.modelChartDescription":
    "Şu anda en yüksek kullanım payı yaklaşık {share} ile {model} modelinde.",
  "settings.usage.modelChartTitle": "Model kullanımı",
  "settings.usage.modelUsageTitle": "Model kullanımı",
  "settings.usage.peakHour": "En yoğun saat",
  "settings.usage.peakHourTokens": "{tokens} token",
  "settings.usage.quotaTitle": "Kalan kota",
  "settings.usage.range.30d": "Son 30 gün",
  "settings.usage.range.7d": "Son 7 gün",
  "settings.usage.range.all": "Tüm zamanlar",
  "settings.usage.refresh": "Yenile",
  "settings.usage.remoteTokenHint":
    "Seçili sağlayıcının model kullanım API’sinden",
  "settings.usage.sectionDescription":
    "Uygulamanın yerel oturum geçmişinden derlenir.",
  "settings.usage.sectionDescriptionRemote":
    "Gerçek token ve araç kullanım verileri, seçili sağlayıcının izleme API’sinden eşitlenir.",
  "settings.usage.sectionTitle": "Kullanım istatistikleri",
  "settings.usage.sessions": "Oturumlar",
  "settings.usage.sourceProvider": "Kaynak: {provider}",
  "settings.usage.timesUnit": " kez",
  "settings.usage.tokenTotal": "Toplam token kullanımı",
  "settings.usage.tokenUnit": "token",
  "settings.usage.toolCallsEmpty": "Bu zaman aralığında araç çağrısı yok",
  "settings.usage.toolCallsTotal": "Araç çağrıları",
  "settings.usage.toolCallsUnit": "çağrı",
  "settings.usage.toolChartDescription":
    "Network Search, Web Reader ve Zread çağrı sayıları seçili sağlayıcının araç kullanım API’sinden alınır.",
  "settings.usage.toolChartTitle": "Araç kullanım dağılımı",
  "settings.usage.toolUsageTitle": "Araç kullanımı",
  "settings.usage.totalTokens": "Token kullanımı",
  "settings.usage.totalUsageDuration": "Toplam kullanım süresi",
  "settings.usage.trendsTitle": "Kullanım eğilimleri",
  "settings.usage.unknownModel": "Bilinmeyen model",
  "settings.usageDataRetention": "Kullanım verisi saklama",
  "settings.usageDataRetention.option.180": "180 gün",
  "settings.usageDataRetention.option.30": "30 gün",
  "settings.usageDataRetention.option.365": "365 gün",
  "settings.usageDataRetention.option.90": "90 gün",
  "settings.usageDataRetention.option.forever": "Süresiz sakla",
  "settings.usageDataRetention.saveError":
    "Kullanım verisi saklama ayarı kaydedilemedi.",
  "settings.usageDataRetentionDescription":
    "Model istekleri, tur ve araç çağrılarına ait kullanım ayrıntılarının ne kadar süre saklanacağı. Süresiz saklama zamanla disk kullanımını artırır; sınırlı sürede eski kayıtlar bir sonraki kullanım yazımında silinir ve değişiklik bir sonraki Ajan başlangıcından sonra geçerli olur.",
  "settings.usageDescription":
    "Yerel oturumlardan derlenen yaklaşık etkinlik ve model kullanım istatistiklerini inceleyin.",
  "settings.usageTitle": "Kullanım istatistikleri",
  "settings.voice.autoSend": "Otomatik gönder",
  "settings.voice.autoSendHint.auto":
    "Metin hazır olur olmaz gönderilir — sizin yerinize göndere basmış gibi. Ekrana bakmıyorsanız yanlış duyulmuş bir mesaj çoktan gitmiştir.",
  "settings.voice.autoSendHint.autoWithUndo":
    "Metin {seconds} saniye sonra gönderilir. O ana kadar giriş kutusunun üstünde bir geri al çubuğu görünür; geri al'a basarsanız hiçbir şey gönderilmez (metin giriş kutusunda kalır).",
  "settings.voice.autoSendHint.confirm":
    "Metin yalnızca giriş kutusuna eklenir; göndermeye siz basarsınız. Yanlış duyulan sözcükler yine düzeltilebilir ve ne gönderileceğine her zaman siz karar verirsiniz.",
  "settings.voice.autoSendOption.auto": "Otomatik gönder",
  "settings.voice.autoSendOption.autoWithUndo":
    "Geri alma penceresiyle otomatik gönder",
  "settings.voice.autoSendOption.confirm":
    "Yalnızca ekle, onay bekle (varsayılan)",
  "settings.voice.autoSendWarn.auto":
    "Bu, içeriği doğrudan modele gönderir: yanlış duyulan sözcükler veya henüz bitirmediğiniz bir cümle onay için bekletilmez.",
  "settings.voice.autoSendWarn.autoWithUndo":
    "Gönderilmiş bir mesaj sohbetten geri çekilemez — buradaki “geri al”, gönderilmeden önce fikrinizi değiştirmektir ve pencere kapandığında mesaj gitmiş olur.",
  "settings.voice.description":
    "Mikrofon girişinizi hangi sağlayıcının yazıya çevireceği, hangi dili konuştuğunuz ve metnin sizin yerinize gönderilip gönderilmeyeceği. İki metne çevirme alanını da “Otomatik”te bırakın: yönlendirme yeteneğe göre yapılır ve dil kendiliğinden algılanır.",
  "settings.voice.destination": "Kaydınız nereye gidiyor",
  "settings.voice.destination.lan":
    "Kaydınız yalnızca özel ağ uç noktasına ({host}) gider; ağınızdan asla çıkmaz.",
  "settings.voice.destination.machine":
    "Kaydınız yalnızca yerel uç noktaya ({host}) gider; bu makineden asla çıkmaz.",
  "settings.voice.destination.providers":
    "Kaydınız yapılandırdığınız metne çevirme sağlayıcılarından birine yüklenecek: {labels}.",
  "settings.voice.destination.public": "Kaydınız {host} adresine yüklenecek.",
  "settings.voice.destinationFact":
    "Yazıya çevirme sırasında kayıt kısa süreliğine çalışma alanınızdaki .quin/voice/ klasörüne yazılır ve işlem başarılı da olsa başarısız da olsa biter bitmez silinir. Quin Work hiçbir kopya tutmaz ve hiçbir şeyi aktarmaz.",
  "settings.voice.dictation.hold": "Dikte için basılı tut",
  "settings.voice.dictation.holdHint":
    "Giriş kutusuna dikte etmek için uygulama içinde basılı tutun",
  "settings.voice.dictation.recording": "Bir kısayola basın…",
  "settings.voice.dictation.title": "Dikte",
  "settings.voice.dictation.toggle": "Dikte kısayolunu değiştir",
  "settings.voice.dictation.toggleHint":
    "Dikteye başlamak için bir kez, durdurmak için tekrar basın",
  "settings.voice.dictation.unset": "Ayarlanmadı",
  "settings.voice.globalHotkey": "Genel kısayol",
  "settings.voice.globalHotkey.status.failed":
    "Kayıt isteği başarısız oldu. Yeniden deneyin.",
  "settings.voice.globalHotkey.status.invalid":
    "Kayıtlı bileşim geçersiz (en az bir değiştirici gerekir); hiçbir şey kaydedilmedi.",
  "settings.voice.globalHotkey.status.invalidKey":
    "Bu bileşim kabul edilmiyor, bu nedenle hiçbir şey kaydedilmedi.",
  "settings.voice.globalHotkey.status.needKey":
    "Henüz kaydedilmiş bir bileşim yok; hiçbir şey kaydedilmedi.",
  "settings.voice.globalHotkey.status.off": "Kapalı",
  "settings.voice.globalHotkey.status.registered": "{hotkey} kaydedildi",
  "settings.voice.globalHotkey.status.unavailable":
    "Bu bileşim sistem veya başka bir uygulama tarafından kullanılıyor, bu nedenle kaydedilmedi. Başka bir bileşim deneyin.",
  "settings.voice.globalHotkey.status.unregistered": "Henüz kaydedilmedi.",
  "settings.voice.globalHotkeyClearAria": "Genel kısayolu temizle",
  "settings.voice.globalHotkeyDisabledHint":
    "Anahtar kapalıyken sistem genelinde hiçbir kısayol kaydedilmez.",
  "settings.voice.globalHotkeyHint":
    "Açıkken bu bileşim uygulama odakta değilken bile (başka bir penceredesiniz) sesli girişi başlatır veya durdurur. Varsayılan olarak kapalı.",
  "settings.voice.globalHotkeyKey": "Tuş bileşimi",
  "settings.voice.globalHotkeyKeyHint":
    "Kaydet'e tıklayın ve bileşime bir kez basın. En az bir değiştirici (Ctrl / Cmd / Alt) gerekir, örneğin Ctrl+Shift+V.",
  "settings.voice.globalHotkeyPendingSave": "Kaydettikten sonra geçerli olur.",
  "settings.voice.globalHotkeyPrivacy":
    "Uygulama odakta değilken bu bileşime basmak kaydı başlatır; ses yine yalnızca yapılandırdığınız metne çevirme hizmetine gider.",
  "settings.voice.globalHotkeyRecord": "Kaydet",
  "settings.voice.globalHotkeyRecording": "Tuşlara basın…",
  "settings.voice.globalHotkeyRecordingHint":
    "İptal için Esc · Temizlemek için Backspace",
  "settings.voice.language": "Konuşulan dil",
  "settings.voice.languageAuto": "Otomatik algıla",
  "settings.voice.languageHint":
    "Otomatik algılama kısa ifadeleri yanlış okuyabilir (örn. “iki sütun yap”); her zamanki dilinizi sabitlemek daha güvenilirdir.",
  "settings.voice.microphone": "Mikrofon",
  "settings.voice.microphoneDefault": "Sistem varsayılanı",
  "settings.voice.microphoneHint": "Sesli giriş diktesi için kullanılır",
  "settings.voice.provider": "Metne çevirme sağlayıcısı",
  "settings.voice.providerAuto": "Otomatik (yeteneğe göre yönlendir)",
  "settings.voice.providerEmpty":
    "Henüz hiçbir sağlayıcıda “konuşmadan metne” yeteneği açık değil. Model sağlayıcıları altında birinde açın; aksi hâlde sesli giriş çalışmaz.",
  "settings.voice.providerHint":
    "Yalnızca Model sağlayıcıları altında “konuşmadan metne” yeteneği açık olan sağlayıcıları listeler.",
  "settings.voice.saved":
    "Kaydedildi — sonraki kaydınız veya sesli okumanız için geçerli.",
  "settings.voice.speed": "Hız",
  "settings.voice.speedAuto": "Otomatik",
  "settings.voice.speedHint":
    "Sesli okuma için oynatma hızı çarpanı; sağlayıcı varsayılanı için boş bırakın.",
  "settings.voice.synthesisProvider": "Konuşma sağlayıcısı",
  "settings.voice.synthesisProviderEmpty":
    "Henüz hiçbir sağlayıcıda “konuşma sentezi” yeteneği açık değil. Model sağlayıcıları altında birinde açın; aksi hâlde sesli okuma çalışmaz.",
  "settings.voice.synthesisProviderHint":
    "Yalnızca Model sağlayıcıları altında “konuşma sentezi” yeteneği açık olan sağlayıcıları listeler.",
  "settings.voice.local.title": "Yerel deşifre",
  "settings.voice.local.remoteProvider": "Uzak sağlayıcı",
  "settings.voice.local.remotePreset.deepseek": "DeepSeek ASR",
  "settings.voice.local.remotePreset.siliconflow": "SiliconFlow (SenseVoice)",
  "settings.voice.local.remotePreset.groq": "Groq (Whisper Turbo)",
  "settings.voice.local.remotePreset.openai": "OpenAI Transcribe",
  "settings.voice.local.remotePreset.custom": "OpenAI uyumlu / kendi sunucunuz",
  "settings.voice.local.remoteTest": "Bağlantıyı test et",
  "settings.voice.local.remoteSave": "Kaydet ve uygula",
  "settings.voice.local.remoteSaved": "Kaydedildi",
  "settings.voice.local.remoteModelCustom": "Özel…",
  "settings.voice.local.remoteBaseUrlRequired": "Bir API adresi girin",
  "settings.voice.local.remoteTestUnavailable":
    "Bağlantı testi bu platformda kullanılamıyor",
  "settings.voice.local.remoteProtocol": "Arayüz protokolü",
  "settings.voice.local.remoteProtocolOpenai": "OpenAI uyumlu",
  "settings.voice.local.remoteProtocolDeepseek": "DeepSeek",
  "settings.voice.local.remoteBaseUrl": "API adresi",
  "settings.voice.local.remoteBaseUrlHint":
    "Kaynak, …/v1 veya tam uç nokta yazabilirsiniz. OpenAI uyumlu /audio/transcriptions, DeepSeek /v1/tools/asr kullanır.",
  "settings.voice.local.remoteApiKey": "API anahtarı",
  "settings.voice.local.remoteApiKeyHint":
    "Bu cihazın şifreli kimlik bilgilerinde saklanır, ayar dosyasına yazılmaz.",
  "settings.voice.local.remoteApiKeySaved": "Kaydedildi (değiştirmek için yeni değer girin)",
  "settings.voice.local.remoteModel": "Model",
  "settings.voice.local.remoteModelHint":
    "Örn. whisper-1, FunAudioLLM/SenseVoiceSmall; boş bırakırsanız sunucu karar verir.",
  "settings.voice.local.remoteDirectDescription":
    "Uzak ASR yukarıdaki uç noktaya doğrudan istek atar: kayıt oraya yüklenir, yaklaşık {timeout} sn sonra zaman aşımına uğrar ve sonuç giriş alanına eklenir.",
  "settings.voice.local.recommendation":
    "Günlük Çince, İngilizce, Japonca, Korece veya Kantonca toplantılar için SenseVoice'u tercih edin (tam noktalama, en hızlı). Rusça, Almanca, Fransızca gibi daha az yaygın diller için Whisper'a geçin.",
  "settings.voice.local.remoteProviderHint":
    "Yalnızca API uç noktası yapılandırılmış sağlayıcıları listeler. Uzak deşifre, OpenAI uyumlu /audio/transcriptions uç noktasına gönderilir.",
  "settings.voice.local.tab.local": "Yerel tanıma",
  "settings.voice.local.tab.remote": "Uzak ASR",
  "settings.voice.local.whisperBaseDescription":
    "99 dil · hafif ve hızlı · düşük donanımlı cihazlar için",
  "settings.voice.local.remoteDescription":
    "Uzak ASR, «Model ayarları» altında yapılandırdığınız deşifre sağlayıcısını kullanır: kayıt o sağlayıcıya yüklenir ve sonuç giriş alanına eklenir.",
  "settings.voice.local.sensevoiceDescription":
    "Çince, İngilizce, Japonca, Korece ve Kantonca için en iyi · tam noktalama · çok hızlı",
  "settings.voice.local.whisperDescription":
    "99 dil · daha yüksek doğruluk · daha büyük boyut",
  "settings.voice.local.inUse": "Kullanımda",
  "settings.voice.local.use": "Kullan",
  "settings.voice.local.description":
    "Ses yalnızca bu cihazda işlenir ve cihazdan çıkmaz. Motor ve model (yaklaşık 200–300 MB) ilk kullanımda indirilir; yerel tanıma başarısız olursa Quin deşifre sağlayıcısına geri döner ve nedenini gösterir.",
  "settings.voice.local.enabled": "Yerel deşifreyi etkinleştir",
  "settings.voice.local.model": "Tanıma modeli",
  "settings.voice.local.ready": "Hazır · {size}",
  "settings.voice.local.download": "İndir ve etkinleştir",
  "settings.voice.local.remove": "Sil ({size} boşaltır)",
  "settings.voice.local.enginePath": "Motor klasörü (boş = varsayılan)",
  "settings.voice.title": "Ses",

  "settings.meeting.title": "Toplantı asistanı",
  "settings.meeting.detectEnabled": "Toplantı uygulaması algılandığında bildir",
  "settings.meeting.detectEnabledHint": "Algılama yalnızca sistem mikrofon kullanımını okur; Kaydı başlat'a basana kadar ses alınmaz.",
  "settings.meeting.cooldown": "Bildirim bekleme süresi",
  "settings.meeting.cooldownHint": "Aynı uygulama bekleme süresi boyunca yeniden bildirilmez.",
  "settings.meeting.cooldownOption": "{minutes} dk",
  "settings.meeting.systemAudio": "Sistem sesini kaydet",
  "settings.meeting.systemAudioHint": "Uzak katılımcıları da kaydeder; sistem sesi izni yoksa yalnızca mikrofon kullanılır.",
  "settings.meeting.retention": "Geçmiş saklama",
  "settings.meeting.retentionHint": "Biten toplantılar saklama süresi sonunda temizlenir (altyazı ve özet dahil).",
  "settings.meeting.retentionForever": "Sonsuza kadar sakla",
  "settings.meeting.retentionDays": "{days} gün",
  "settings.meeting.extraAppsHint": "İsteğe bağlı: yukarıdaki listede olmayan toplantı yazılımları için virgülle ayrılmış süreç adları.",
  "settings.meeting.apps": "Algılanacak toplantı uygulamaları",
  "settings.meeting.appsHint": "Seçili bir uygulama mikrofonu kullandığında bildirim alırsınız; yalnızca bildirim, otomatik kayıt yok.",
  "settings.meeting.extraAppsAdvanced": "Özel uygulamalar (gelişmiş)",
  "settings.meeting.engine": "Yerel konuşma motoru",

  "settings.meeting.engineHint": "Canlı altyazılar yapılandırmanıza uyar: yerel transkripsiyon açıksa yerel motor hazır olmalıdır; aksi halde “Konuşma tanıma (ASR)” yeteneği işaretli bir model sağlayıcısı kullanılır. Hazır değilken de kayıt yapabilirsiniz ancak altyazı oluşturulmaz.",
  "settings.meeting.engineRecheck": "Motoru yeniden denetle",

  "settings.meeting.engineStatus.ready": "Hazır",
  "settings.meeting.engineStatus.missing": "Hazır değil",
  "settings.meeting.engineStatus.checking": "Denetleniyor",  "settings.meeting.appsAll": "Tüm uygulamalar",
  "settings.meeting.appsSelected": "{count} seçili",
  "settings.meeting.appsNone": "Hiçbiri seçilmedi",
  "settings.meeting.appsSelectAll": "Tümünü seç",
  "settings.meeting.appsClear": "Temizle",  "settings.meeting.engineChecking": "Motor durumu denetleniyor…",
  "settings.meeting.engineReady": "Hazır: toplantılarda canlı altyazı üretilir.",
  "settings.meeting.engineMissing": "Hazır değil: kayıt yapılabilir ama altyazı yok. Ses bölümünde yerel transkripsiyonu açın veya Modeller bölümünde bir model için Konuşma tanıma (ASR) seçeneğini işaretleyin.",
  "settings.meeting.privacy": "Gizlilik: ses yerel olarak işlenir ve asla kaydedilmez; toplantı kayıtları yerel veritabanında kalır.",
  "settings.meeting.micDevice": "Toplantı mikrofonu",
  "settings.meeting.micDeviceHint": "Toplantı yakalama için kullanılan mikrofon; boş bırakılırsa ses girişi ayarları veya sistem varsayılanı kullanılır",
  "settings.meeting.language": "Tanıma dili",
  "settings.meeting.languageHint": "Yerel tanıma dili otomatik belirler; uzak ASR bu ipucunu kullanır",
  "settings.meeting.languageAuto": "Otomatik",
  "settings.meeting.languageOption.zh": "Çince",
  "settings.meeting.languageOption.en": "İngilizce",
  "settings.meeting.languageOption.ja": "Japonca",
  "settings.meeting.languageOption.ko": "Korece",
  "settings.meeting.languageOption.yue": "Kantonca",
  "settings.meeting.speakerGuess": "Konuşmacı adlarını AI ile tahmin et",
  "settings.meeting.speakerGuessHint": "Toplantı bittiğinde mevcut ana modelle kendini tanıtma/hitap gibi ipuçlarından ad tahmin eder (yalnızca transkript metni gönderilir; her zaman kapatılabilir)",
  "settings.meeting.speakerDisplay": "Konuşmacı görünümü",
  "settings.meeting.speakerDisplayHint": "Altyazılarda konuşmacıların nasıl görüneceği",
  "settings.meeting.speakerModel": "Konuşmacı tanıma modeli",
  "settings.meeting.speakerModelMissing": "Konuşmacı tanıma modeli (CAM++) indirilmemiş, bu yüzden konuşmacı kümeleme kullanılamıyor. İndirmek için sağdaki düğmeyi kullanın veya Ses › Yerel transkripsiyon bölümünde motoru yeniden indirin.",
  "settings.meeting.speakerModelDownload": "Konuşmacı modelini indir",
  "settings.meeting.speakerModelDownloading": "İndiriliyor…",
  "settings.meeting.speakerModelFailed": "İndirme başarısız: {error}",
  "settings.meeting.speakerDisplay.name": "Ad",
  "settings.meeting.speakerDisplay.nameNumber": "Ad (Konuşmacı N)",
  "settings.meeting.speakerDisplay.number": "Yalnızca numara",
  "settings.meeting.echoDedupe": "Yankı yinelenmesini giderme",
  "settings.meeting.echoDedupeHint": "Hoparlördeyken mikrofon uzak sesi tekrar yakalar; yinelenen yerel altyazılar atılır",
  "settings.meeting.autoEnd": "Kapatınca otomatik bitir",
  "settings.meeting.autoEndHint": "Toplantı uygulaması kapandıktan 30 saniye sonra kaydı otomatik sonlandırır (iptal edilebilir)",
  "settings.meeting.incrementalSummary": "Canlı artımlı özet",
  "settings.meeting.incrementalSummaryHint": "Kayıt sırasında her dakika özeti yeni transkriptle yeniler (modeli birden çok kez çağırır)",
  "settings.meeting.platformNote": "Windows'ta toplantı uygulamaları sistem mikrofon kullanımıyla kesin algılanır; macOS/Linux ilk sürümü bilinen toplantı uygulamalarının süreçlerine göre bildirir.",  "settings.voice.undoSeconds": "Geri alma penceresi",
  "settings.voice.undoSecondsHint":
    "Otomatik gönderim öncesinde fikrinizi değiştirmek için süre, 1–30 saniye. Yalnızca “Geri alma penceresiyle otomatik gönder” için geçerlidir.",
  "settings.voice.voice": "Ses tonu",
  "settings.voice.voiceHint":
    "Sağlayıcınızdan bir ses adı (örn. alloy). Adlar sağlayıcıdan sağlayıcıya değişir, bu yüzden serbest metindir; sağlayıcı varsayılan sesi için boş bırakın.",
  "settings.voice.voicePlaceholder": "Boş = sağlayıcı varsayılan sesi",
  "settings.webPush": "Tarayıcı bildirimleri",
  "settings.webPushDenied":
    "Tarayıcı bildirim iznini reddetti. Site ayarlarında bildirimlere izin verip yeniden deneyin.",
  "settings.webPushDescription":
    "Etkinleştirildiğinde sayfa arka planda olsa bile oturum ilerlemesi sistem bildirimlerinde görünür. Bir bildirime tıklamak o oturuma döner.",
  "settings.webPushFailed":
    "Anlık bildirimler etkinleştirilemedi. Lütfen yeniden deneyin.",
  "settings.webPushServerUnavailable":
    "Bildirim anahtarı için sunucuya ulaşılamadı. Bu sunucuya giriş yaptığınızdan emin olup yeniden deneyin.",
  "settings.webPushUnsupported":
    "Bu tarayıcı veya ortam anlık bildirimleri desteklemiyor.",
  "settings.workspaceFileSearch.description":
    "Çalışma alanındaki dosya aramalarının kapsamını belirlemek için .quinignore kurallarını gitignore söz dizimiyle düzenleyin. Değişiklikler kaydedildikten sonraki ilk aramada geçerli olur.",
  "settings.workspaceFileSearch.editorLabel":
    "Çalışma alanı aramaları için dışlama kuralları düzenleyicisi",
  "settings.workspaceFileSearch.loadFailed":
    "Dışlama kuralları yüklenemedi. Günlükleri kontrol edin",
  "settings.workspaceFileSearch.noWorkspace":
    "Açık çalışma alanı olmadığı için arama dışlama kuralları yapılandırılamıyor.",
  "settings.workspaceFileSearch.restoreDefaults":
    "Varsayılan kuralları geri yükle",
  "settings.workspaceFileSearch.resync": ".gitignore dosyasından eşitle",
  "settings.workspaceFileSearch.reveal": "Dosya konumunu göster",
  "settings.workspaceFileSearch.revealHint":
    "Önce kaydedin. .quinignore dosyası çalışma alanının kök dizininde bulunur",
  "settings.workspaceFileSearch.save": "Kaydet",
  "settings.workspaceFileSearch.saveFailed":
    "Kaydedilemedi. Günlükleri kontrol edin",
  "settings.workspaceFileSearch.saved":
    "Kaydedildi. Kurallar sonraki aramada geçerli olacak",
  "settings.workspaceFileSearch.templateHint":
    ".quinignore henüz yok. Aşağıda .gitignore dosyasının kopyasını ve varsayılan dışlama kurallarını içeren bir önizleme gösterilir. Bu içerik yalnızca kaydettiğinizde çalışma alanına yazılır.",
  "settings.workspaceFileSearch.title": "Çalışma alanı arama kapsamı",
  "settings.workspaceFileSearch.transformFailed":
    "İşlem bölüme uygulanamadı. Günlükleri kontrol edin",
  "settings.workspaceFileSearch.unsaved": "Kaydedilmemiş değişiklikler",
  "settings.wrapLongLines": "Uzun satırları kaydır",
  "settings.wrapLongLinesDescription":
    "Uzun kod satırlarını otomatik olarak alt satıra kaydırır.",
  "settingsSync.action.finish": "Quin'u kullanmaya başla",
  "settingsSync.action.importSelected": "Seçilenleri içe aktar",
  "settingsSync.action.importing": "İçe aktarılıyor...",
  "settingsSync.action.rescan": "Yeniden tara",
  "settingsSync.action.rescanning": "Taranıyor...",
  "settingsSync.action.skip": "Şimdi değil",
  "settingsSync.agent.agents": "Paylaşılan .agents",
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
  "settingsSync.agent.quin": "Quin Work Ajanı",
  "settingsSync.agent.qwenCode": "Qwen Code",
  "settingsSync.agent.roo": "Roo Code",
  "settingsSync.agent.trae": "Trae",
  "settingsSync.agent.traeCn": "Trae CN",
  "settingsSync.agent.windsurf": "Windsurf",
  "settingsSync.category.default.description": "İçe aktarılabilecek ayarlar.",
  "settingsSync.category.providers": "Model sağlayıcıları",
  "settingsSync.category.providers.description": "Modeller ve kimlik bilgileri",
  "settingsSync.category.skills": "Beceriler",
  "settingsSync.category.skills.description":
    "Harici ajanların yerel SKILL.md iş akışlarını kopyala",
  "settingsSync.complete.finished": "İçe aktarma işlemi sona erdi.",
  "settingsSync.complete.summary":
    "{successCount} öğe içe aktarıldı, {skippedCount} öğe atlandı, {failedCount} öğe içe aktarılamadı.",
  "settingsSync.complete.title": "Ayarları içe aktarma tamamlandı",
  "settingsSync.dialog.description":
    "Yalnızca eksik öğeler içe aktarılır. Mevcut ayarlar otomatik olarak atlanır.",
  "settingsSync.dialog.title": "Ayarları içe aktar",
  "settingsSync.discovery.agentCount": "Bulunan ajan sayısı: {count}",
  "settingsSync.discovery.categoryCount": "Bulunan kategori sayısı: {count}",
  "settingsSync.discovery.continue": "Devam et",
  "settingsSync.discovery.description":
    "İçe aktarılabilecek ajan ayarları artık otomatik olarak taranmıyor.",
  "settingsSync.discovery.error": "Tarama başarısız oldu: {error}",
  "settingsSync.discovery.helper":
    "Yalnızca eksik öğeler içe aktarılacak. Mevcut Quin ayarlarınız korunacak.",
  "settingsSync.discovery.title": "İçe aktarılabilecek ayarlar bulundu",
  "settingsSync.importing.currentTask": "Şu anda: {agent} / {category}",
  "settingsSync.importing.finalizing": "İçe aktarma sonuçları hazırlanıyor...",
  "settingsSync.importing.progressLabel": "Genel ilerleme",
  "settingsSync.importing.summary.failed": "Başarısız: {count}",
  "settingsSync.importing.summary.skipped": "Atlanan: {count}",
  "settingsSync.importing.summary.success": "Tamamlanan: {count}",
  "settingsSync.importing.title": "Ayarlar içe aktarılıyor",
  "settingsSync.selection.clearAll": "Tüm seçimleri kaldır",
  "settingsSync.selection.reloading":
    "İçe aktarılabilecek ayarlar yenileniyor...",
  "settingsSync.selection.selectAll": "Tümünü seç",
  "settingsSync.selection.selectedCategoryCount": "{count} kategori seçildi",
  "settingsSync.status.failed": "Başarısız",
  "settingsSync.status.pending": "Beklemede",
  "settingsSync.status.running": "İçe aktarılıyor",
  "settingsSync.status.skipped": "Atlandı",
  "settingsSync.status.success": "Tamamlandı",
  "settingsSync.unit.categoryCount": "{count} kategori",
  "settingsSync.unit.itemCount": "{count} öğe",
  "sidePane.addTab": "Sekme ekle",
  "sidePane.attachmentPreview": "Ek",
  "sidePane.closeAllTabs": "Tüm sekmeleri kapat",
  "sidePane.closeCurrentTab": "Sekmeyi kapat",
  "sidePane.closeOtherTabs": "Diğer sekmeleri kapat",
  "sidePane.closePanel": "Sağ paneli kapat",
  "sidePane.closeTab": "{title} sekmesini kapat",
  "sidePane.closedRelativeTime": "{time} kapatıldı",
  "sidePane.collapse": "Yan paneli daralt",
  "sidePane.enterFullscreen": "Paneli genişlet",
  "sidePane.exitFullscreen": "Paneli geri yükle",
  "sidePane.expand": "Yan paneli genişlet",
  "sidePane.fileTree": "Dosyalar",
  "sidePane.fullView.collapseMessages": "Mesajları daralt",
  "sidePane.fullView.enter": "Tam görünüme geç",
  "sidePane.fullView.exit": "Tam görünümden çık",
  "sidePane.fullView.expandMessages": "Mesajları genişlet",
  "sidePane.fullView.handle":
    "Taşımak için sürükleyin · Seçenekler için tıklayın",
  "sidePane.fullView.minimize": "Düzenleyiciyi simge durumuna küçült",
  "sidePane.fullView.openAnswer": "Mesajları göster",
  "sidePane.fullView.openConversation": "Tam görünümde aç",
  "sidePane.fullView.restore": "Düzenleyiciyi önceki boyutuna getir",
  "sidePane.fullView.statusIdle": "Boşta",
  "sidePane.fullView.statusRunning": "Çalışıyor",
  "sidePane.launcher.browser":
    "Web sitelerinde gezinin ve uygulamaları önizleyin.",
  "sidePane.launcher.canvas": "Konuşma yapıtlarını tuvalde görüntüleyin.",
  "sidePane.launcher.developer-tools":
    "Uygulamayı inceleyin ve hatalarını ayıklayın.",
  "sidePane.launcher.review": "Kod değişikliklerini ve farkları inceleyin.",
  "sidePane.launcher.selection-side-conversation":
    "Sohbete yan panelde devam edin.",
  "sidePane.launcher.terminal": "Komutları çalıştırın ve çıktıyı görüntüleyin.",
  "sidePane.maximize": "Paneli genişlet",
  "sidePane.noTabsFound": "Sekme bulunamadı.",
  "sidePane.openFile": "Dosya aç",
  "sidePane.openFile.category": "Dosyalar",
  "sidePane.openFile.emptyQuery": "Dosya aramak için yazın",
  "sidePane.openFileDescription":
    "Geçerli çalışma alanından bir dosyayı yan panelde açın.",
  "sidePane.openFileEmpty": "Dosya bulunamadı.",
  "sidePane.openFileLoading": "Dosyalar yükleniyor...",
  "sidePane.openFilePlaceholder": "Geçerli çalışma alanında dosya ara...",
  "sidePane.openPanel": "Sağ paneli aç",
  "sidePane.launcher.empty": "Henüz eklenti yok",
  "sidePane.launcher.viewAllPlugins": "Tüm eklentileri gör",
  "sidePane.newTab": "Yeni sekme",
  "sidePane.openTab": "Yeni sekme",
  "sidePane.openTabDescription": "Yan panelde açmak için bir sekme seçin.",
  "sidePane.openTabs": "Açık sekmeler",
  "sidePane.openedRelativeTime": "{time} açıldı",
  "sidePane.pluginUi": "Eklenti",
  "sidePane.recentlyClosedTabs": "Son kapatılan sekmeler",
  "sidePane.restoreSize": "Paneli önceki genişliğine getir",
  "sidePane.review": "İnceleme",
  "sidePane.searchTabs": "Sekmelerde ara...",
  "sidePane.selectionChat": "Yan sohbet",
  "sidePane.subagent": "Alt ajan",
  "sidePane.subagentDirectory": "Alt ajanlar",
  "sidePane.tabOverview": "Sekmelerde ara",
  "sidePane.time.daysAgo": "{count} gün önce",
  "sidePane.time.hoursAgo": "{count} sa önce",
  "sidePane.time.justNow": "az önce",
  "sidePane.time.minutesAgo": "{count} dk önce",
  "sidePane.workflowActor": "İş akışı alt ajanı",
  "sidePane.workflowArtifact": "Çıktı",
  "sidePane.workflowDirectory": "İş akışı çalıştırmaları",
  "sidePane.workflowRun": "İş akışı çalıştırması",
  "sidePane.workflowScript": "Betik adımları",
  "sidebar.exportLogs": "Günlükleri dışa aktar",
  "sidebar.exportLogs.error": "Günlükler dışa aktarılamadı: {error}",
  "sidebar.exportLogs.pending": "Günlükler dışa aktarılıyor...",
  "sidebar.menu.community": "Topluluk",
  "sidebar.newTask": "Yeni görev",
  "sidebar.profile.accountId": "Kimlik: {id}",
  "sidebar.profile.copyUserId": "Kullanıcı kimliğini kopyalamak için tıklayın",
  "sidebar.profile.notLoggedIn": "Bağlan",
  "sidebar.profile.userIdCopied": "Kullanıcı kimliği kopyalandı",
  "sidebar.profile.userIdCopyFailed": "Kopyalanamadı. Lütfen tekrar deneyin",
  "sidebar.settings.interfaceZoom": "Arayüz yakınlaştırması",
  "sidebar.settings.locale.en-US": "English",
  "sidebar.settings.locale.zh-CN": "中文简体",
  "sidebar.settings.systemDefault": "Sistem varsayılanı",
  "sidebar.settings.theme.dark": "Koyu tema",
  "sidebar.settings.theme.light": "Açık tema",
  "sidebar.settings.theme.zai-dark": "Koyu tema",
  "sidebar.settings.theme.zai-light": "Açık tema",
  "sidebar.usage.plan.audienceIndividual": "Bireysel",
  "sidebar.usage.plan.audienceTeam": "Ekip",
  "sidebar.usage.plan.codingPlanTitle": "Coding Plan",
  "sidebar.usage.plan.currentPlan": "Plan düzeyi",
  "sidebar.usage.plan.expires": "Sıfırlama zamanı",
  "sidebar.usage.plan.fiveHour": "5 saat",
  "sidebar.usage.plan.hidden": "Sağlayıcı bu bakiyeyi gizli olarak işaretledi",
  "sidebar.usage.plan.loading": "Eşitleniyor...",
  "sidebar.usage.plan.loginRequired":
    "Plan kullanımını görmek için oturum açın.",
  "sidebar.usage.plan.mcp": "Quin MCP",
  "sidebar.usage.plan.modelUsage": "Model kullanımı",
  "sidebar.usage.plan.noLimits": "Kota ayrıntılarına ulaşılamıyor.",
  "sidebar.usage.plan.noPlan": "Etkin Coding Plan aboneliği yok",
  "sidebar.usage.plan.noPlanShort": "Plan yok",
  "sidebar.usage.plan.notConfigured":
    "Bağlı bir Coding Plan hesabı bulunamadı.",
  "sidebar.usage.plan.open": "Daha fazla",
  "sidebar.usage.plan.openStats": "Kullanım istatistikleri",
  "sidebar.usage.plan.otherLimit": "Kota",
  "sidebar.usage.plan.percentUsed": "%{percent} kullanıldı",
  "sidebar.usage.plan.planTypeValue": "Plan: {plan}",
  "sidebar.usage.plan.quinMcp": "Quin Work MCP",
  "sidebar.usage.plan.quinMcpDescription":
    "Quin Work yerleşik eklenti MCP'leri için günlük toplam kota",
  "sidebar.usage.plan.realtime": "Kota API’sinden eşitlendi",
  "sidebar.usage.plan.refresh": "Kotayı yenile",
  "sidebar.usage.plan.refreshing": "Kota güncelleniyor",
  "sidebar.usage.plan.remaining": "Kalan araç kotası",
  "sidebar.usage.plan.remainingShort": "{value} kaldı",
  "sidebar.usage.plan.remainingValue": "Kalan",
  "sidebar.usage.plan.resetAt": "Sıfırlama zamanı: {time}",
  "sidebar.usage.plan.timeLimit": "Süre kotası",
  "sidebar.usage.plan.title": "Kalan kullanım hakkı",
  "sidebar.usage.plan.tokensLimit": "Token kotası",
  "sidebar.usage.plan.toolCalls": "Araç çağrıları",
  "sidebar.usage.plan.total": "Toplam",
  "sidebar.usage.plan.unavailable":
    "Kullanım haklarına ilişkin veriler henüz mevcut değil.",
  "sidebar.usage.plan.updateFailed": "Ağ sorunu olabilir",
  "sidebar.usage.plan.updated": "Kota güncellendi",
  "sidebar.usage.plan.weekly": "Haftalık",
  "skin.blurPanel": "Buzlu cam",
  "skin.browse": "Gözat…",
  "skin.clear": "Temizle",
  "skin.description":
    "Etkinleştirildiğinde arayüzün arkasında, bölge bazlı saydamlık, buzlu cam ve dinamik efektlerle bir duvar kağıdı durur.",
  "skin.effect": "Dinamik efektler",
  "skin.effect.aurora": "Kutup ışıkları",
  "skin.effect.none": "Yok",
  "skin.effect.snow": "Kar",
  "skin.effect.stars": "Yıldız alanı",
  "skin.enabled": "Temayı etkinleştir",
  "skin.export": "Yapılandırmayı dışa aktar",
  "skin.glow.brightness": "Parlaklık",
  "skin.glow.collapse": "Daralt",
  "skin.glow.comet": "Kuyruklu yıldız modu",
  "skin.glow.configure": "Yapılandır…",
  "skin.glow.direction": "Yön",
  "skin.glow.direction.alt": "Gidiş-dönüş",
  "skin.glow.direction.ccw": "Saat yönünün tersine",
  "skin.glow.direction.cw": "Saat yönünde",
  "skin.glow.easing": "Yumuşatma",
  "skin.glow.glowBlur": "Işıma yayılımı",
  "skin.glow.glowOpacity": "Işıma yoğunluğu",
  "skin.glow.hotspot": "Etkin nokta",
  "skin.glow.hueCycle": "Renk tonu döngüsü",
  "skin.glow.idleBack": "Boşta dönüş gecikmesi",
  "skin.glow.mode.aurora": "Aurora (teknolojik)",
  "skin.glow.mode.custom": "Özel",
  "skin.glow.mode.lounge": "Lounge (yumuşak)",
  "skin.glow.mode.reactive": "Tepkisel (duruma göre)",
  "skin.glow.night": "Gece kısıklığı",
  "skin.glow.period": "Periyot",
  "skin.glow.presetName": "Ön ayar adı",
  "skin.glow.presetSave": "Kaydet",
  "skin.glow.presets": "Ön ayarlarım",
  "skin.glow.state.blur": "Bulanıkken kıs",
  "skin.glow.state.done": "Bitince parla",
  "skin.glow.state.error": "Hata nabzı",
  "skin.glow.state.focus": "Odak artışı",
  "skin.glow.state.send": "Gönderirken süpürme",
  "skin.glow.state.typing": "Yazarken hızlanma",
  "skin.glow.state.working": "Çalışırken akış/nefes",
  "skin.glow.states": "Durum geri bildirimi",
  "skin.glow.stops": "Renk durakları",
  "skin.glow.title": "Giriş alanının ortam kenarı",
  "skin.glow.trackWidth": "İz genişliği",
  "skin.import": "Yapılandırmayı içe aktar",
  "skin.status.error": "Hata noktası",
  "skin.status.failOpacity": "Işıma yoğunluğu",
  "skin.status.failPulse": "Hata noktasının nabız gibi ışıması",
  "skin.status.failSize": "Işıma yarıçapı",
  "skin.status.idle": "Boşta noktası",
  "skin.status.success": "Başarı işareti",
  "skin.status.title": "Durum göstergesi renkleri",
  "skin.status.unread": "Okunmamış noktası",
  "skin.tint": "Renk tonu",
  "skin.tint.hint":
    "Biçim r,g,b (22,22,22 koyu duvar kağıtlarıyla en iyi sonucu verir)",
  "skin.title": "Tema ayarları",
  "skin.videoPaused": "Duraklat",
  "skin.videoSpeed": "Oynatma hızı",
  "skin.wallpaper": "Duvar kağıdı",
  "skin.wallpaper.none": "Duvar kağıdı ayarlanmadı",
  "skin.wallpaperBlur": "Duvar kağıdı bulanıklığı",
  "skin.zone.background": "İçerik arka planı",
  "skin.zone.backgroundAlt": "İkincil arka plan",
  "skin.zone.backgroundWinAlt": "Ana alan",
  "skin.zone.border": "Kenarlık",
  "skin.zone.card": "Kart",
  "skin.zone.header": "Başlık",
  "skin.zone.input": "Giriş",
  "skin.zone.menu": "Menü",
  "skin.zone.panel": "Panel",
  "skin.zone.sidebar": "Kenar çubuğu",
  "skin.zone.surface": "Yüzey",
  "skin.zone.surfaceHover": "İmleç üzerindeyken yüzey",
  "skin.zone.terminal": "Terminal",
  "skin.zone.tooltip": "İpucu",
  "skin.zones": "Bölge saydamlığı",
  "sourceServer.controllerUpdateAvailableToast":
    "{source} için bir Quin güncellemesi var\nMasaüstü sürümü: {current} → {available}. Bu kaynakla uyumlu olması için Quin uygulamasını güncelleyin.",
  "sourceServer.updateAvailableToast":
    "{source} için güncelleme var\nCihaz sürümü: {current} → {available}.",
  "sourceServer.updateCompletedToast":
    "{source} güncellendi ve yeniden bağlandı.",
  "sourceServer.updateFailedToast":
    "{source} güncellenemedi. Uzak cihazlar bölümündeki günlüğü inceleyip yeniden deneyin.",
  "sourceServer.updateRequiredToast":
    "{source} bağlanmadan önce güncellenmeli\nMevcut sürüm: {current}. Gereken sürüm: {available}.",
  "sourceServer.updateStartedToast": "{source} güncelleniyor…",
  "ssh.advancedOptions": "Gelişmiş seçenekler",
  "ssh.assetInstallMode": "Kaynakları indirme yöntemi",
  "ssh.assetInstallMode.local-download-upload":
    "Yerel cihaza indir, ardından yükle",
  "ssh.assetInstallMode.remote-download": "Uzak sunucuda indir",
  "ssh.assetInstallModeDescription":
    "Dosyaları uzak sunucuda indirmek yükleme için bekleme süresini kısaltır. Sunucunun Quin CDN’e erişebilmesi ve dosya indirme, arşiv açma ve sağlama toplamı doğrulama araçlarına sahip olması gerekir.",
  "ssh.auth.password": "Parola",
  "ssh.auth.privateKey": "Özel anahtar",
  "ssh.authMethod": "Kimlik doğrulama yöntemi",
  "ssh.cancel": "İptal",
  "ssh.configAlias": "SSH yapılandırmasındaki takma ad (isteğe bağlı)",
  "ssh.configAliasDescription":
    "Ana makine, bağlantı noktası, kullanıcı adı ve özel anahtar yolu ~/.ssh/config dosyasından alındı. Herhangi bir alanı değiştirirseniz takma adla ilişki kaldırılır.",
  "ssh.configAliasEmpty":
    "Bu makinenin SSH yapılandırmasında kullanılabilir takma ad yok.",
  "ssh.configAliasLinked": "{alias} adlı Host kaydıyla ilişkili",
  "ssh.configAliasLinkedHint":
    "Herhangi bir alanı değiştirmek ilişkiyi kaldırır",
  "ssh.configAliasLoadFailed":
    "SSH yapılandırmasındaki takma adlar yüklenemedi. Bağlantı bilgilerini yine de elle girebilirsiniz.",
  "ssh.configAliasPlaceholder": "Takma ad seçilmedi",
  "ssh.configAliasSearchPlaceholder": "SSH yapılandırmasında takma ad ara",
  "ssh.configAliasUnlink": "İlişkiyi kaldır",
  "ssh.connect": "Bağlan",
  "ssh.connecting": "Bağlanılıyor...",
  "ssh.hidePassword": "Parolayı gizle",
  "ssh.host": "Ana makine",
  "ssh.hostPlaceholder":
    "Ana makine adresini veya IP adresini girin, ör. 192.168.1.100",
  "ssh.importEmpty": "SSH yapılandırmasında Host kaydı bulunamadı",
  "ssh.importFromConfig": "SSH yapılandırmasından içe aktar",
  "ssh.password": "Parola",
  "ssh.passwordPlaceholder": "SSH parolanızı girin",
  "ssh.pasteRecognized": "{target} tanındı",
  "ssh.port": "Bağlantı noktası",
  "ssh.privateKey": "Özel anahtar",
  "ssh.privateKeyPassphrase": "Özel anahtar parolası (isteğe bağlı)",
  "ssh.privateKeyPassphrasePlaceholder": "Özel anahtar parolanızı girin",
  "ssh.privateKeyPlaceholder":
    "Özel anahtar dosyasının yolunu seçin veya girin",
  "ssh.privateKeySelect": "Özel anahtar dosyasını seç",
  "ssh.showPassword": "Parolayı göster",
  "ssh.success": "Bağlantı kuruldu. Yeni bir pencerede açıldı.",
  "ssh.title": "Uzak SSH bağlantısı",
  "ssh.trigger": "SSH bağlantısı",
  "ssh.username": "Kullanıcı adı",
  "ssh.usernamePlaceholder": "Kullanıcı adını girin, ör. root",
  "ssh.validation.passwordRequired": "Parola gerekli",
  "ssh.validation.privateKeyRequired": "Özel anahtar dosyasının yolu gerekli",
  "ssh.validation.required": "Ana makine ve kullanıcı adı zorunludur",
  "startPlan.recommendation.decline": "Şimdi değil",
  "startPlan.recommendation.description":
    "Başlangıç Planı'nızda {model} için hâlâ kota var. Kullanmak ister misiniz?",
  "startPlan.recommendation.dismiss": "Bir daha gösterme",
  "startPlan.recommendation.preferenceSaveFailed":
    "“Bir daha sorma” tercihi kaydedilemedi. Bu işlem seçiminize göre devam ediyor.",
  "startPlan.recommendation.subagentDescription":
    "Başlangıç Planı'nızda {model} için kullanılabilir kota var. Bu alt ajanın modeli Başlangıç Planı'na geçirilsin mi?",
  "startPlan.recommendation.switch": "Planı değiştir",
  "startPlan.recommendation.title":
    "Başlangıç Planı'nda kullanılabilir kota var",
  "startup.database.checking": "Geçmiş verileri kontrol ediliyor",
  "startup.database.committing": "Yükseltme sonucu kaydediliyor",
  "startup.database.elapsed": "Geçen süre: {minutes} dk {seconds} sn",
  "startup.database.failed": "Geçmiş verileri hazırlanamadı",
  "startup.database.failedHelp":
    "Özgün veritabanı korundu. Tanılama günlüklerini kontrol edin, sorunu giderip yeniden deneyin.",
  "startup.database.help":
    "Hazırlık tamamlandığında çalışma alanı açılacak. Uygulamayı açık tutun.",
  "startup.database.longRunning":
    "Geçmiş verileri fazlaysa hazırlık daha uzun sürebilir. Uygulama hâlâ veritabanı işleminin tamamlanmasını bekliyor.",
  "startup.database.migrating": "Geçmiş verileri yükseltiliyor",
  "startup.database.ready": "Geçmiş verileri hazır",
  "startup.database.waiting_for_lock":
    "Başka bir pencerenin verileri hazırlaması bekleniyor",
  "startup.global.copied": "Kopyalandı",
  "startup.global.copy": "Tanılama bilgilerini kopyala",
  "startup.global.copyFailed":
    "Kopyalanamadı. Lütfen tanılama kimliğini not edin.",
  "startup.global.diagnostic": "Tanılama kimliği",
  "startup.global.error.checksum_mismatch":
    "Veritabanı geçiş kayıtları bu uygulama sürümüyle eşleşmiyor. Verilerinizi ve tanılama bilgilerini saklayıp destek ekibiyle iletişime geçin.",
  "startup.global.error.corrupt":
    "Veritabanı hasarlı görünüyor. Verilerinizi ve tanılama bilgilerini saklayıp destek ekibiyle iletişime geçin. Veritabanını silmeyin.",
  "startup.global.error.io_error":
    "Veritabanında okuma/yazma işlemi başarısız oldu. Diski veya depolama bağlantısını kontrol edip yeniden deneyin.",
  "startup.global.error.lock_timeout":
    "Veritabanı yazma kilidi beklenirken zaman aşımına uğrandı. Başka bir Quin veya CLI işlemi verileri güncelliyor olabilir. İşlem bitince yeniden deneyin.",
  "startup.global.error.open_failed":
    "Veritabanı açılamadı. Veri dizininin mevcut ve erişilebilir olduğunu kontrol edip yeniden deneyin.",
  "startup.global.error.out_of_memory":
    "Veriler hazırlanırken bellek ayrılamadı. Bellekte yer açmak için diğer uygulamaları kapatıp yeniden deneyin.",
  "startup.global.error.permission_denied":
    "Veritabanına yazılamıyor. Veri dizinlerinin ve geçici dizinlerin izinlerini kontrol edip yeniden deneyin.",
  "startup.global.error.sql_failed":
    "Hazırlık tamamlanamadı. Tanılama bilgilerini kopyalayıp günlükleri kontrol edin. Sorunu giderdikten sonra elle yeniden deneyin. Uygulama otomatik olarak yeniden denemeyecek.",
  "startup.global.error.startup_status_timeout":
    "Başlatma durumuna ilişkin bilgi alınamadı. Quin'u kapatıp yeniden açın. Başlatma yine başarısız olursa tanılama bilgilerini destek ekibine iletin.",
  "startup.global.error.storage_full":
    "Depolama alanı dolu veya kapasite sınırına ulaşıldı. Verilerinizin ve sistemin geçici dizinlerinin bulunduğu sürücüleri kontrol edin. Yer açın veya kotayı ayarlayın, ardından yeniden deneyin.",
  "startup.global.error.transport_closed":
    "Hazırlık işlemi sonlandı veya bağlantısı kesildi. Geçiş kayıtlarının yeniden kontrol edilmesi için Quin'u kapatıp yeniden açın.",
  "startup.global.error.unsupported_runtime":
    "Yapılandırılan ajan, depolama alanının hazırlanmasını desteklemiyor. Uygulamayla birlikte gelen ajanı geri yükleyip Quin'u yeniden açın.",
  "startup.global.exit": "Çık",
  "startup.global.failed": "Başlatma hazırlığı başarısız oldu",
  "startup.global.finishing": "Başlatma tamamlanıyor",
  "startup.global.help":
    "Hazırlık tamamlandığında Quin açılacak. Geçmişiniz kapsamlıysa hazırlık daha uzun sürebilir. Lütfen uygulamayı açık tutun.",
  "startup.global.initializing": "Yerel veriler ilk kullanıma hazırlanıyor",
  "startup.global.preparing_host_storage": "Görev dizini hazırlanıyor",
  "startup.global.preparing_session_storage": "Sohbet geçmişi hazırlanıyor",
  "startup.global.ready": "Yerel veriler hazır",
  "startup.global.saving": "Güncellemeler kaydediliyor",
  "startup.global.servicesFailed":
    "Yerel veriler hazır ancak uygulama hizmetleri başlatılamadı. Tanılama bilgilerini kopyalayın, ardından Quin’u kapatıp yeniden açın.",
  "startup.global.silent": "Quin başlatılıyor",
  "startup.global.starting": "Yerel veriler hazırlanıyor",
  "startup.global.starting_services": "Quin başlatılıyor",
  "startup.global.upgrading": "Yerel veriler yeni sürüme geçiriliyor",
  "startup.global.waiting": "Veritabanının hazırlanması bekleniyor",
  "subagentDirectory.ended": "Sona erenler",
  "subagentDirectory.loadFailed": "Alt ajanlar yüklenemedi.",
  "subagentDirectory.running": "Çalışmakta olanlar",
  "subagentDirectory.runningEmpty": "Çalışan alt ajan yok",
  "subagentDirectory.showMore": "20 tane daha göster",
  "subagentDirectory.status.blocked": "Engellendi",
  "subagentDirectory.status.cancelled": "İptal edildi",
  "subagentDirectory.status.failed": "Başarısız",
  "subagentDirectory.status.lost": "Kayboldu",
  "subagentDirectory.status.running": "Çalışıyor",
  "subagentDirectory.status.success": "Tamamlandı",
  "subagentDirectory.status.waiting": "Bekliyor",
  "subagentDirectory.title": "Alt ajanlar",
  "taskGroup.add": "Yeni grup",
  "taskGroup.changeColor": "Rengi değiştir",
  "taskGroup.collapse": "Grubu daralt",
  "taskGroup.collapseAll": "Tüm grupları daralt",
  "taskGroup.color": "Grup rengi",
  "taskGroup.color.blue": "Mavi",
  "taskGroup.color.gray": "Gri",
  "taskGroup.color.green": "Yeşil",
  "taskGroup.color.orange": "Turuncu",
  "taskGroup.color.purple": "Mor",
  "taskGroup.color.red": "Kırmızı",
  "taskGroup.color.yellow": "Sarı",
  "taskGroup.colorFailed": "Grup rengi güncellenemedi",
  "taskGroup.createFailed": "Grup oluşturulamadı",
  "taskGroup.cron": "Zamanlanmış görevler",
  "taskGroup.cronGroupName": "Zamanlanmış görevler",
  "taskGroup.defaultTitle": "Yeni grup",
  "taskGroup.empty": "Görevleri bu gruba sürükleyin",
  "taskGroup.emptyDropZoneAction":
    "Yeni görev oluşturun veya bir görevi buraya sürükleyin.",
  "taskGroup.expand": "Grubu genişlet",
  "taskGroup.expandAll": "Tüm grupları genişlet",
  "taskGroup.failed": "Grup işlemi başarısız oldu. Yeniden deneyin.",
  "taskGroup.menu": "Grup işlemleri",
  "taskGroup.move": "Gruba taşı",
  "taskGroup.moveToGroup": "Gruba taşı",
  "taskGroup.moveToTop": "En üste taşı",
  "taskGroup.newGroup": "Yeni grup",
  "taskGroup.newTask": "Grupta yeni görev",
  "taskGroup.noGroups": "Grup yok",
  "taskGroup.offPeak": "Yoğun saatler dışındaki görevler",
  "taskGroup.remove": "Gruptan çıkar",
  "taskGroup.removeFromGroup": "Gruptan çıkar",
  "taskGroup.rename": "Grubu yeniden adlandır",
  "taskGroup.renameAction": "Yeniden adlandır",
  "taskGroup.renameFailed": "Grup yeniden adlandırılamadı",
  "taskGroup.reorder": "Sırayı değiştirmek için sürükleyin",
  "taskGroup.retryPlacement": "Gruba eklemeyi yeniden dene",
  "taskGroup.ungroup": "Gruplandırmayı kaldır",
  "taskGroup.ungroupFailed": "Görevlerin gruplandırması kaldırılamadı",
  "taskGroup.updateFailed": "Grup sırası güncellenemedi",
  "taskGroup.view": "Gruba göre",
  "taskList.archive": "Görevi arşivle",
  "taskList.archiveFailed": "Görev arşivlenemedi",
  "taskList.archiveLocal": "Yerel görevi arşivle",
  "taskList.archiveRemote": "Uzak görevi arşivle",
  "taskList.archivedActions": "Arşiv işlemleri",
  "taskList.archivedTaskCount": "{count} arşivlenmiş görev",
  "taskList.attentionCount": "{label} · {count}",
  "taskList.changeStats": "+{added} -{removed}",
  "taskList.codexConnectivityUnavailable":
    "Başlangıç kontrolünde {host} adresine ulaşılamadı. Ağ bağlantısı sağlanana kadar sohbet başlatılamayabilir.",
  "taskList.cronTaskLabel": "Zamanlanmış görev",
  "taskList.daysAgo": "{days} gün",
  "taskList.delete": "Görevi sil",
  "taskList.deleteAllArchived": "Arşivlenmiş tüm görevleri sil",
  "taskList.deleteAllArchivedBusy": "İşleniyor…",
  "taskList.deleteAllArchivedError":
    "İşlem veya listeyi yenileme başarısız oldu. Kalan görevleri kontrol etmek için listeyi yenileyin.",
  "taskList.deleteAllArchivedMenu": "Arşivlenmiş tüm görevleri sil…",
  "taskList.deleteAllArchivedResult":
    "{deleted} görev silindi, {skipped} görev atlandı, {failed} görev silinemedi.",
  "taskList.deleteAllArchivedTitle": "Arşivlenmiş {count} görev silinsin mi?",
  "taskList.deleteAllArchivedUnavailable":
    "Şu projeler şu anda işlenemiyor: {projects}. Yeniden bağlandıktan sonra tekrar deneyin.",
  "taskList.deleteFailed": "Görev silinemedi",
  "taskList.deletePermanently": "Kalıcı olarak sil",
  "taskList.feedback": "Sorun bildir",
  "taskList.feedbackOpened":
    "Geri bildirim formu açıldı ve mevcut görevin bağlamı forma eklendi",
  "taskList.forkedUntitled": "Yeni görev",
  "taskList.hoursAgo": "{hours} sa",
  "taskList.justNow": "şimdi",
  "taskList.loading": "Görevler yükleniyor...",
  "taskList.markAsUnread": "Okunmamış olarak işaretle",
  "taskList.markAsUnreadFailed": "Görev okunmamış olarak işaretlenemedi",
  "taskList.minutesAgo": "{minutes} dk",
  "taskList.mobileActive": "Bu görev telefonda kullanılıyor",
  "taskList.newTask": "Yeni görev",
  "taskList.newTask.claude": "Claude CLI",
  "taskList.newTask.codex": "Codex CLI",
  "taskList.newTask.gemini": "Gemini CLI",
  "taskList.newTask.opencode": "OpenCode CLI",
  "taskList.newThread": "Yeni görev",
  "taskList.noArchivedTasks": "Arşivlenmiş görev yok",
  "taskList.noTasks": "Henüz görev yok",
  "taskList.noUnreadTasks": "Okunmamış görev yok",
  "taskList.offPeakTaskLabel": "Yoğun olmayan saat görevi",
  "taskList.openInSplitPane": "Bölünmüş görünümde aç",
  "taskList.openSettings": "Ayarlar",
  "taskList.permissionTag": "Onay bekleniyor",
  "taskList.pin": "Görevi sabitle",
  "taskList.pinFailed": "Sabitleme durumu güncellenemedi",
  "taskList.pinnedSection": "Sabitlenenler",
  "taskList.recentSection": "Son kullanılanlar",
  "taskList.rename": "Görevi yeniden adlandır",
  "taskList.renameFailed": "Görev yeniden adlandırılamadı",
  "taskList.renamePlaceholder": "Görev adı",
  "taskList.resume": "Devam et",
  "taskList.selectProvider": "Ajan seç",
  "taskList.showLess": "Daha az göster",
  "taskList.showMore": "Daha fazla göster",
  "taskList.status.completed": "Bitti",
  "taskList.status.failed": "Başarısız",
  "taskList.status.notReady": "Hazır değil",
  "taskList.status.ready": "Hazır",
  "taskList.status.restoring": "Geri yükleniyor",
  "taskList.status.streaming": "Çalışıyor",
  "taskList.stopCountdown": "Zamanlayıcıyı durdur",
  "taskList.switchBlockedByModelRestart":
    "Model sağlayıcısı değiştiriliyor. Görevler arasında geçiş geçici olarak devre dışı.",
  "taskList.syncingRemoteWorkspaces": "Uzak görevler yükleniyor...",
  "taskList.title": "Görev listesi",
  "taskList.unarchive": "Görevi arşivden çıkar",
  "taskList.unpin": "Görevin sabitlemesini kaldır",
  "taskList.untitled": "Yeni görev",
  "taskList.userInputTag": "Onay bekleniyor",
  "taskList.viewModelTrajectory": "Model çağrı geçmişini görüntüle",
  "taskList.workflowRun.ariaLabel": "{name} iş akışı çalıştırması: {status}",
  "taskList.workflowRun.holeWaiting": "{name} · bekliyor",
  "taskList.workflowRun.liveCount": "{count} iş akışı çalışıyor",
  "taskList.workflowRun.moreRuns": "+{count} tane daha",
  "taskList.workflowRun.moreStations": "+{count}",
  "taskNav.back": "Geri git",
  "taskNav.forward": "İleri git",
  "taskNav.noMoreBack": "Önceki görev yok",
  "taskNav.noMoreForward": "Sonraki görev yok",
  "taskSearch.button": "Ara",
  "taskSearch.description":
    "Son görevlerde başlığa veya içeriğe göre arama yapın.",
  "taskSearch.expandMoreSnippets": "{count} metin parçası daha göster",
  "taskSearch.loading": "Aranıyor...",
  "taskSearch.noRecent": "Yakın zamanda görev yok",
  "taskSearch.noResults": "Görev bulunamadı",
  "taskSearch.placeholder": "Görevlerde ara",
  "taskSearch.recent": "Son görevler",
  "taskSearch.title": "Görevlerde ara",
  "taskTimeline.daysAgo": "{days} gün önce",
  "taskTimeline.lastMonth": "Geçen ay",
  "taskTimeline.lastWeek": "Geçen hafta",
  "taskTimeline.older": "Daha eski",
  "taskTimeline.thisMonth": "Bu ay",
  "taskTimeline.thisWeek": "Bu hafta",
  "taskTimeline.today": "Bugün",
  "taskTimeline.yesterday": "Dün",
  "terminal.close": "Terminal bölmesini kapat",
  "terminal.closeTab": "{title} sekmesini kapat",
  "terminal.contextMenu.copy": "Kopyala",
  "terminal.contextMenu.paste": "Yapıştır",
  "terminal.exited": "[Süreç sonlandı]",
  "terminal.hide": "Terminali göster/gizle",
  "terminal.new": "Yeni terminal",
  "terminal.openPanel": "Terminal panelini aç",
  "terminal.show": "Terminali göster/gizle",
  "terminal.title": "Terminal",
  "terminal.toggle": "Terminali göster/gizle",
  "titleBar.menu.edit": "Düzenle",
  "titleBar.menu.file": "Dosya",
  "titleBar.menu.file.closeWindow": "Pencereyi kapat",
  "titleBar.menu.file.newTask": "Yeni görev",
  "titleBar.menu.file.openWorkspace": "Çalışma alanı aç",
  "titleBar.menu.help": "Yardım",
  "titleBar.menu.help.about": "Quin hakkında",
  "titleBar.menu.help.checkForUpdates": "Güncellemeleri denetle",
  "titleBar.menu.help.clearAllData": "Tüm verileri temizle",
  "titleBar.menu.help.exportLogs": "Günlükleri dışa aktar",
  "titleBar.menu.help.feedback": "Geri bildirim",
  "titleBar.menu.help.resourceManager": "Kaynak yöneticisi",
  "titleBar.menu.help.toggleDevTools": "Geliştirici araçlarını aç/kapat",
  "titleBar.menu.help.toggleQuinStdioTap": "Ajan stdio trafiğini yakala",
  "titleBar.menu.label": "Uygulama menüsü",
  "titleBar.menu.more": "Menü",
  "titleBar.menu.view": "Görünüm",
  "titleBar.menu.view.actualSize": "Gerçek boyut",
  "titleBar.menu.view.toggleFullScreen": "Tam ekranı aç/kapat",
  "titleBar.menu.view.zoomIn": "Yakınlaştır",
  "titleBar.menu.view.zoomOut": "Uzaklaştır",
  "titleBar.window.minimize": "Pencereyi simge durumuna küçült",
  "titleBar.window.toggleMaximize":
    "Pencereyi büyüt veya önceki boyutuna getir",
  "titleBar.windowMenu": "Pencere menüsü",
  "todo.panel.completed": "Yapılacak iş tamamlandı",
  "todo.panel.currentTask": "Geçerli görev",
  "todo.panel.title": "Yapılacaklar",
  "todo.panel.toggle": "Yapılacaklar panelini aç/kapat",
  "tokenDebug.column.cacheRead": "Önbellekten okunan",
  "tokenDebug.column.cacheWrite": "Önbelleğe yazılan",
  "tokenDebug.column.hitRate": "İsabet oranı",
  "tokenDebug.column.input": "Girdi",
  "tokenDebug.column.output": "Çıktı",
  "tokenDebug.column.reasoning": "Akıl yürütme",
  "tokenDebug.column.round": "Tur",
  "tokenDebug.column.total": "Toplam",
  "tokenDebug.column.tps": "TPS (token/sn)",
  "tokenDebug.empty": "Ana oturum için henüz token kaydı yok",
  "tokenDebug.open": "Token hata ayıklama panelini aç",
  "tokenDebug.summary.average": "Ortalama isabet",
  "tokenDebug.summary.cacheRead": "Önbellekten okunan toplam",
  "tokenDebug.summary.input": "Toplam girdi",
  "tokenDebug.summary.requests": "Ana istekler",
  "tokenDebug.title": "Token hata ayıklama",
  "tokenDebug.tpsDescription":
    "Çıktı token sayısı ÷ ilk çıktı tokenından isteğin tamamlanmasına kadar geçen süre (saniye)",
  "treemapping.badge.live": "Canlı",
  "treemapping.badge.snapshot": "Anlık görüntü",
  "treemapping.change.deleted": "Silindi",
  "treemapping.change.modified": "Değiştirildi",
  "treemapping.change.viewed": "Yalnızca görüntülendi",
  "treemapping.change.written": "Yazıldı",
  "treemapping.detail.directoryFiles": "{count} dosya",
  "treemapping.empty.description":
    "Bu turda dosya okuma, arama, düzenleme, oluşturma veya silme işlemi yapıldığında ağaç haritası görünür.",
  "treemapping.empty.running":
    "{count} araç çağrısı çalışıyor. Henüz bir dosya yolu belirlenmedi.",
  "treemapping.empty.title": "Henüz dosya etkinliği yok",
  "treemapping.scope.current": "Bu turdaki araç etkinliği",
  "treemapping.scope.turn": "{turn}. turdaki araç etkinliği",
  "treemapping.summary.diff": "Fark",
  "treemapping.summary.files": "Dosyalar",
  "treemapping.summary.views": "Görüntülemeler",
  "treemapping.title": "Ağaç haritası",
  "update.toast.alreadyDownloading": "Yeni sürüm indiriliyor (%{progress})",
  "update.toast.available": "Yeni sürüm v{version} mevcut",
  "update.toast.availableAction": "Güncellemeyi görüntüle",
  "update.toast.devSkipped":
    "Geliştirme derlemelerinde güncellemeler devre dışı",
  "update.toast.downloading": "Yeni sürüm v{version} indiriliyor",
  "update.toast.error": "Güncellemeler denetlenemedi: {error}",
  "update.toast.ready": "v{version} indirildi. Kurmak için yeniden başlatın.",
  "update.toast.upToDate": "En son sürümü kullanıyorsunuz (v{version})",
  "updateAvailable.tooltip":
    "Yeni sürüm v{version} mevcut. İncelemek için tıklayın.",
  "updateDialog.autoDownloadAndInstall":
    "Bundan sonra güncellemeleri otomatik olarak indir ve kur",
  "updateDialog.availableTitle": "Yeni sürüm v{version}",
  "updateDialog.cancelDownload": "İndirmeyi iptal et",
  "updateDialog.downloadAndUpdate": "Güncellemeyi indir",
  "updateDialog.downloadProgress": "İndirme ilerlemesi",
  "updateDialog.downloadingAction": "İndiriliyor",
  "updateDialog.downloadingTitle": "v{version} indiriliyor",
  "updateDialog.installerSignatureInvalid":
    "Kurulum programının dijital imzası geçersiz. Kurulum engellendi.",
  "updateDialog.installerVerificationUnavailable":
    "Kurulum programı şu anda doğrulanamıyor.",
  "updateDialog.keepCurrentVersion": "Mevcut sürümü koru",
  "updateDialog.later": "Daha sonra",
  "updateDialog.readyTitle": "v{version} hazır",
  "updateDialog.releaseDate": "{date}",
  "updateDialog.releaseNotesCollapse": "Gizle",
  "updateDialog.releaseNotesExpand": "Göster",
  "updateDialog.restartToUpdate": "Güncellemek için yeniden başlat",
  "updateDialog.retryVerification": "Doğrulamayı yeniden dene",
  "updateDialog.skipVersion": "Bu sürümü atla",
  "updateDialog.verifyingInstaller": "Kurulum programı doğrulanıyor...",
  "updateReady.confirm.cancel": "Daha sonra",
  "updateReady.confirm.description":
    "Uygulama güncelleme için kapanıp yeniden başlayacak. Devam eden görevler kesintiye uğrayacak.",
  "updateReady.confirm.ok": "Şimdi yeniden başlat ve güncelle",
  "updateReady.confirm.title": "v{version} sürümüne güncellensin mi?",
  "updateReady.releaseNotesTitle": "v{version} sürüm notları",
  "updateReady.shortTitle": "Güncelleme",
  "updateReady.title": "v{version} güncellemesi",
  "updateReady.tooltip":
    "v{version} hazır. Yeniden başlatıp güncellemek için tıklayın.",
  "usage.error.chatPlan.credential":
    "Plan kotası okunamadı. Coding Plan hesabını yeniden bağlayın veya hesapta etkin bir plan olduğunu doğrulayın.",
  "usage.error.chatPlan.generic":
    "Plan kotası okunamadı. Daha sonra yeniden deneyin veya sağlayıcı yapılandırmasını kontrol edin.",
  "usage.error.entitlement.credential":
    "Coding Plan kullanım hakkı bulunamadı. Coding Plan hesabınızı yeniden bağlayın veya hesabınızda etkin bir plan olduğunu doğrulayın.",
  "usage.error.entitlement.generic":
    "Coding Plan kullanım hakları yüklenemedi. Daha sonra tekrar deneyin veya sağlayıcı yapılandırmasını kontrol edin.",
  "usage.error.stats.credential":
    "Kullanım istatistikleri yüklenemedi. Coding Plan hesabını yeniden bağlayın veya hesapta etkin bir plan olduğunu doğrulayın.",
  "usage.error.stats.generic":
    "Kullanım istatistikleri yüklenemedi. Daha sonra yeniden deneyin veya ağı ve sağlayıcı yapılandırmasını kontrol edin.",
  "usageStatusBar.context": "Bağlam",
  "usageStatusBar.count.requests": "{count} istek",
  "usageStatusBar.count.turns": "{count} tur",
  "usageStatusBar.detail.balance": "Bakiye",
  "usageStatusBar.detail.cacheHit": "Önbellek isabeti",
  "usageStatusBar.detail.cacheHitInline": " ({pct} önbellekte)",
  "usageStatusBar.detail.calls": "Çağrılar",
  "usageStatusBar.detail.contextNote":
    "Eşiğe yaklaşırken sıkıştırmayı düşünün.",
  "usageStatusBar.detail.contextTitle": "Bağlam penceresi",
  "usageStatusBar.detail.count": "Adet",
  "usageStatusBar.detail.errors": "Hatalar",
  "usageStatusBar.detail.firstTokenLatency": "İlk token",
  "usageStatusBar.detail.input": "Girdi",
  "usageStatusBar.detail.max": "Sınır",
  "usageStatusBar.detail.model": "Modele göre",
  "usageStatusBar.detail.output": "Çıktı",
  "usageStatusBar.detail.outputSpeed": "Çıktı hızı",
  "usageStatusBar.detail.perRequestDuration": "İstek başına",
  "usageStatusBar.detail.rangeEmpty": "— — —",
  "usageStatusBar.detail.remaining": "Kalan",
  "usageStatusBar.detail.requests": "İstekler",
  "usageStatusBar.detail.running": "Çalışıyor",
  "usageStatusBar.detail.runningStatus": "Çalışma durumu",
  "usageStatusBar.detail.sessionNote":
    "Bu konuşmadaki tüm isteklerin kümülatif kullanımı.",
  "usageStatusBar.detail.sessionRange": "Zaman aralığı: {range}",
  "usageStatusBar.detail.sessionScale": "Ölçek",
  "usageStatusBar.detail.sessionTitle": "Oturum toplamı · tüm istekler",
  "usageStatusBar.detail.sessionTotal": "Toplam",
  "usageStatusBar.detail.speedAverage": "Ortalama",
  "usageStatusBar.detail.speedCurrent": "Geçerli okuma",
  "usageStatusBar.detail.speedNote":
    "Tamamlanan turlar gerçek üretim süresini kullanır; akış turları karakter deltalarından tahmin eder.",
  "usageStatusBar.detail.speedRecent": "Son bölüm",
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
  "usageStatusBar.detail.speedScale.title": "Hız ölçeği: ",
  "usageStatusBar.detail.speedScope": "Kapsam",
  "usageStatusBar.detail.speedScopeText":
    "Bu oturumdaki tüm tamamlanan istekler: Σ çıktı (düşünme dahil) ÷ Σ üretim süresi; araç beklemesi ve alt ajanlar hariç",
  "usageStatusBar.detail.speedSource": "Tahmin kaynağı",
  "usageStatusBar.detail.speedSourceCompleted": "Tamamlandı",
  "usageStatusBar.detail.speedSourceStream": "Akış tahmini",
  "usageStatusBar.detail.speedTier": "Kademe",
  "usageStatusBar.detail.speedTitle": "Üretim hızı · oturum ortalaması",
  "usageStatusBar.detail.status": "Durum",
  "usageStatusBar.detail.subagentNoneRunning": "Çalışan alt ajan yok",
  "usageStatusBar.detail.subagentNote": "Şu anda görünen satırlara göre.",
  "usageStatusBar.detail.subagentPanelTitle": "Alt ajanlar · geçerli oturum",
  "usageStatusBar.detail.subagentRunningCount": "{count} çalışıyor",
  "usageStatusBar.detail.subagentSeparateNote":
    "Ayrı sayılır; oturum toplamlarına dahil edilmez.",
  "usageStatusBar.detail.toCompactThreshold": "Sıkıştırmaya kalan",
  "usageStatusBar.detail.todayInput": "Girdi",
  "usageStatusBar.detail.todayOutput": "Çıktı",
  "usageStatusBar.detail.todayRequests": "İstekler",
  "usageStatusBar.detail.todayTitle": "Bugün · tüm oturumlar",
  "usageStatusBar.detail.toolCallCount": "{calls} çağrı",
  "usageStatusBar.detail.toolErrorsSuffix": " · {errors} hata",
  "usageStatusBar.detail.toolTitle": "Araç çağrıları · toplam {calls}",
  "usageStatusBar.detail.toolsEmpty": "Kayıtlı araç çağrısı yok",
  "usageStatusBar.detail.toolsNote": "Şu anda görünen satırlara göre.",
  "usageStatusBar.detail.totalDuration": "Tur süresi",
  "usageStatusBar.detail.turnNote":
    "Hız = Σ etkin çıktı ÷ Σ etkin bölüm üretim süresi; bölümler arası araç beklemesi hariç.",
  "usageStatusBar.detail.turnTitle": "Tur · {requests} istek",
  "usageStatusBar.detail.turns": "Turlar",
  "usageStatusBar.detail.unratedNote": "{tokens} token ölçüme dahil değil",
  "usageStatusBar.detail.used": "Kullanılan",
  "usageStatusBar.quota": "Kota",
  "usageStatusBar.quotaReason.auth_failed":
    "Kimlik bilgileri geçersiz veya süresi dolmuş",
  "usageStatusBar.quotaReason.network": "Ağ hatası, kota sorgulanamadı",
  "usageStatusBar.quotaReason.no_plan": "Abone olunmuş plan yok",
  "usageStatusBar.quotaReason.parse_error": "Kota verisi ayrıştırılamadı",
  "usageStatusBar.quotaReason.unsupported": "Kota sorgusu desteklenmiyor",
  "usageStatusBar.quotaScale.balanceDanger": "Bakiye ≤{value} ",
  "usageStatusBar.quotaScale.balanceWarn": " ≤{value} ",
  "usageStatusBar.quotaScale.blue": "mavi",
  "usageStatusBar.quotaScale.green": "yeşil",
  "usageStatusBar.quotaScale.otherwise": "  diğer ",
  "usageStatusBar.quotaScale.planDanger": "≥{value} kullanıldı ",
  "usageStatusBar.quotaScale.planWarn": " ≥{value} ",
  "usageStatusBar.quotaScale.prefix": "Ölçek: ",
  "usageStatusBar.quotaScale.red": "kırmızı",
  "usageStatusBar.quotaStale": "Veriler güncel olmayabilir",
  "usageStatusBar.session": "Oturum",
  "usageStatusBar.speed": "Hız",
  "usageStatusBar.speedTier.0": "Çok yavaş",
  "usageStatusBar.speedTier.1": "Ölçülü",
  "usageStatusBar.speedTier.2": "Akıcı",
  "usageStatusBar.speedTier.3": "Hızlı",
  "usageStatusBar.speedTier.4": "Çok hızlı",
  "usageStatusBar.speedTier.5": "Şimşek gibi",
  "usageStatusBar.speedTier.6": "Süper hızlı",
  "usageStatusBar.speedTier.7": "En yüksek hız",
  "usageStatusBar.speedTier.8": "Aşırı",
  "usageStatusBar.speedTier.9": "Ultra",
  "usageStatusBar.subagent": "Alt ajanlar",
  "usageStatusBar.subagentRunning": "{running} çalışıyor",
  "usageStatusBar.today": "Bugün",
  "usageStatusBar.tool": "Araçlar",
  "usageStatusBar.turn": "Tur",
  "v4Pane.closePane": "Bölmeyi kapat",
  "v4Pane.closePaneTitle": "Bölmeyi kapat (oturum çalışmaya devam eder)",
  "v4Pane.deleteSession": "Oturumu sil",
  "v4Pane.remote": "Uzak",
  "v4Pane.renamePlaceholder": "Oturumu yeniden adlandır…",
  "v4Pane.renameSession": "Oturumu yeniden adlandır",
  "v4Pane.splitDown": "Aşağı böl",
  "v4Pane.splitDownTitle": "Altta yeni bir panel böl (yeni oturum)",
  "v4Pane.splitRight": "Sağa böl",
  "v4Pane.splitRightTitle": "Sağda yeni bir panel böl (yeni oturum)",
  "webRemoteControl.authRequired.description":
    "Bu bilgisayarı telefonunuzdan denetlemek için oturum açın. Her iki cihazda da aynı hesabı kullanın.",
  "webRemoteControl.authRequired.login": "Oturum aç",
  "webRemoteControl.authRequired.title": "Oturum açmanız gerekiyor",
  "webRemoteControl.botChannel.configure": "Bot kanallarında yapılandır",
  "webRemoteControl.botChannel.description":
    "Telefondan daha uzun süreli erişim için bir sohbet botu bağlayın.",
  "webRemoteControl.botChannel.feishu.description":
    "Bu çalışma alanını Feishu üzerinden açın.",
  "webRemoteControl.botChannel.feishu.title": "Feishu",
  "webRemoteControl.botChannel.lark.description":
    "Bu çalışma alanını Lark üzerinden açın.",
  "webRemoteControl.botChannel.lark.title": "Lark",
  "webRemoteControl.botChannel.manageBots": "Botları yönet",
  "webRemoteControl.botChannel.telegram.description":
    "Bu çalışma alanını Telegram üzerinden açın.",
  "webRemoteControl.botChannel.telegram.title": "Telegram",
  "webRemoteControl.botChannel.title": "Bot kanalı kullan",
  "webRemoteControl.botChannel.weixin.description":
    "Bu çalışma alanını Weixin sohbetinden açın.",
  "webRemoteControl.botChannel.weixin.title": "Weixin",
  "webRemoteControl.collapseNavigation":
    "Görevleri ve çalışma alanlarını daralt",
  "webRemoteControl.copyLink": "Bağlantıyı kopyala",
  "webRemoteControl.copyLink.copied": "Uzaktan denetim bağlantısı kopyalandı",
  "webRemoteControl.copyLink.description":
    "Kodu tarayamıyor musunuz? Bağlantıyı telefonunuzda açın.",
  "webRemoteControl.copyLinkFailed":
    "Uzaktan denetim bağlantısı kopyalanamadı: {error}",
  "webRemoteControl.description":
    "Bu çalışma alanını denetlemek için telefonunuzla QR kodunu tarayın veya bağlantıyı telefonunuzda açın.",
  "webRemoteControl.expandNavigation":
    "Görevleri ve çalışma alanlarını genişlet",
  "webRemoteControl.failure.connectionRecoveryTimeout":
    "Mobil bağlantı zamanında yeniden kurulamadığı için web üzerinden uzaktan denetimde eşitleme şu anda devam edemiyor.",
  "webRemoteControl.failure.desktopBootstrapTimeout":
    "Masaüstü penceresi zamanında yanıt vermedi. Pencerenin hâlâ açık ve çalışır durumda olduğundan emin olup sayfayı yenileyin.",
  "webRemoteControl.failure.desktopDisconnected":
    "Masaüstü uygulamasının bağlantısı kesildiği için web üzerinden uzaktan denetim oturumu devam edemiyor.",
  "webRemoteControl.failure.invalidMobileConnection":
    "Mevcut mobil bağlantı artık geçerli değil. Sayfayı yenileyip yeniden bağlanın.",
  "webRemoteControl.failure.kicked":
    "Aktarıcı bu eşleştirmeyi sonlandırdı. Diğer sayfayı kapatıp masaüstü uygulamasından yeni bir QR kodu oluşturun.",
  "webRemoteControl.failure.relayUnavailable":
    "Harici aktarıcıya bağlanılamıyor. Masaüstü uygulamasının çevrimiçi olduğundan emin olup yeniden deneyin.",
  "webRemoteControl.failure.sessionConflict":
    "Bu bağlantıyı başka bir sayfa kullanıyor. Diğer sayfayı kapatıp kodu yeniden tarayın.",
  "webRemoteControl.failure.sessionExpired":
    "Web üzerinden uzaktan denetim oturumu sona erdi. Devam etmek için masaüstü uygulamasından yeni bir bağlantı oluşturun.",
  "webRemoteControl.failure.sessionNotFound":
    "Bu web üzerinden uzaktan denetim bağlantısı artık geçerli değil. Uzaktan denetimi masaüstü uygulamasından yeniden başlatın.",
  "webRemoteControl.failure.unexpectedError":
    "Telefondan uzaktan denetim başlatılamadı. Masaüstü uygulamasından yeniden deneyin.",
  "webRemoteControl.failure.unsupportedAction":
    "Web üzerinden uzaktan denetim modunda yalnızca geçerli masaüstü penceresinde zaten açık olan çalışma alanlarını açabilirsiniz.",
  "webRemoteControl.failure.workspaceClosed":
    "Paylaşılan masaüstü penceresi kapatıldı. Masaüstü uygulamasına dönüp web üzerinden uzaktan denetimi yeniden başlatın.",
  "webRemoteControl.generating": "QR kodu hazırlanıyor...",
  "webRemoteControl.linkLabel": "Uzaktan denetim bağlantısı",
  "webRemoteControl.linkPending":
    "Uzaktan denetim bağlantısı hazır olduğunda burada görünecek.",
  "webRemoteControl.mobileHome.collapseAll": "Tüm çalışma alanlarını daralt",
  "webRemoteControl.mobileHome.connected": "Bu masaüstü penceresine bağlı",
  "webRemoteControl.mobileHome.disconnected": "Bağlantı kesildi",
  "webRemoteControl.mobileHome.notice":
    "Bu bağlantı, bu cihazda şu anda açık olan projeleri, görevleri ve oturumları görebilir. QR kod süresi dolarsa masaüstüne dönüp yeniden bağlanın.",
  "webRemoteControl.mobileHome.organize": "Görevleri düzenle",
  "webRemoteControl.mobileHome.organizeByTimeline": "Zaman çizelgesi",
  "webRemoteControl.mobileHome.organizeByWorkspace": "Çalışma alanına göre",
  "webRemoteControl.mobileHome.reconnect": "Yeniden bağlan",
  "webRemoteControl.mobileHome.reconnecting": "Yeniden bağlanıyor",
  "webRemoteControl.mobileHome.refresh":
    "Çalışma alanlarını ve görevleri yenile",
  "webRemoteControl.mobileHome.sectionTitle":
    "Bu cihazdaki çalışma alanları ve görevler",
  "webRemoteControl.mobileHome.sortBy": "Sıralama ölçütü",
  "webRemoteControl.mobileHome.sortByCreated": "Oluşturulma zamanı",
  "webRemoteControl.mobileHome.sortByUpdated": "Güncellenme zamanı",
  "webRemoteControl.mobileHome.summary":
    "{workspaceCount} çalışma alanı · {taskCount} görev",
  "webRemoteControl.mobileHome.taskCount": "{count} görev",
  "webRemoteControl.mobileHome.title": "Quin Work uzaktan kumanda",
  "webRemoteControl.mobileHome.updatedAt": "Güncellendi {time}",
  "webRemoteControl.mobileHome.workspaceEmpty": "Bu çalışma alanında görev yok",
  "webRemoteControl.mobileHome.workspaceKind.conversation": "Sohbet",
  "webRemoteControl.mobileHome.workspaceKind.local": "Yerel",
  "webRemoteControl.mobileHome.workspaceKind.remote": "Uzak",
  "webRemoteControl.mobileQr.description":
    "Bu çalışma alanını uzaktan açmak için kodu telefonunuzun kamerasıyla tarayın.",
  "webRemoteControl.mobileQr.title": "Telefonla tara",
  "webRemoteControl.mobileShell.backHome": "Görev ana sayfasına dön",
  "webRemoteControl.mobileShell.chatTitle": "Görev sohbeti",
  "webRemoteControl.mobileShell.reconnecting":
    "Otomatik olarak yeniden bağlanılıyor...",
  "webRemoteControl.noSwitchableWorkspaces":
    "Geçiş yapılabilecek çalışma alanı yok",
  "webRemoteControl.noTasks":
    "Geçerli masaüstü penceresinde gösterilecek görev yok",
  "webRemoteControl.openTask": "Görevi aç: {title}",
  "webRemoteControl.pullMobileLogs": "Telefon günlüklerini al",
  "webRemoteControl.qr.cancel": "İptal",
  "webRemoteControl.qr.closedToast": "Web uzaktan kumanda artık kapalı",
  "webRemoteControl.qr.confirmRefresh.description":
    "Yeniledikten sonra daha önce kopyalanan veya taranan uzaktan kumanda bağlantısı geçersiz olur. Bağlı telefonların yeniden taraması gerekir.",
  "webRemoteControl.qr.confirmRefresh.title": "QR kod yenilensin mi?",
  "webRemoteControl.qr.connected": "Telefon bağlandı",
  "webRemoteControl.qr.connectedHint":
    "Telefonunuz artık bu çalışma alanını yönetebilir.",
  "webRemoteControl.qr.copied": "Kopyalandı",
  "webRemoteControl.qr.copiedToast": "Uzaktan kumanda bağlantısı kopyalandı",
  "webRemoteControl.qr.copy": "Bağlantıyı kopyala",
  "webRemoteControl.qr.description":
    "Bu çalışma alanını mobilde açmak için telefonunuzun kamerasıyla tarayın.",
  "webRemoteControl.qr.error":
    "Eşleştirme hizmeti başlatılamadı. Lütfen tekrar deneyin.",
  "webRemoteControl.qr.fallback":
    "Tarayamıyor musunuz? Bağlantıyı telefonunuzda açın.",
  "webRemoteControl.qr.hint":
    "Telefonunuzla tarayın veya bağlantıyı orada açın.",
  "webRemoteControl.qr.loopbackOnly":
    "Bu makinede kullanılabilir bir yerel ağ yok, bu yüzden bağlantı yalnızca yerel olarak çalışır. Bir ağa katıldıktan sonra yeniden bağlanın.",
  "webRemoteControl.qr.refresh": "QR kodu yenile",
  "webRemoteControl.qr.start": "Eşleştirmeyi başlat",
  "webRemoteControl.qr.status.idle": "Eşleştirme başlamadı",
  "webRemoteControl.qr.status.ready": "Hazır",
  "webRemoteControl.qr.status.starting": "Eşleştirme hizmeti başlatılıyor…",
  "webRemoteControl.qr.stop": "Durdur",
  "webRemoteControl.qr.title": "Bağlanmak için tarayın",
  "webRemoteControl.qr.waiting": "Telefon bekleniyor",
  "webRemoteControl.qrAlt": "Web üzerinden uzaktan denetim için QR kodu",
  "webRemoteControl.refreshQr": "QR kodunu yenile",
  "webRemoteControl.refreshQr.confirmDescription":
    "QR kodunu yenilediğinizde daha önce kopyalanan veya taranan tüm uzaktan denetim bağlantıları geçersiz olur. Bağlı telefonlarda yeni QR kodunun taranması gerekir.",
  "webRemoteControl.refreshQr.confirmTitle": "QR kodu yenilensin mi?",
  "webRemoteControl.refreshQr.failed":
    "Uzaktan denetim QR kodu yenilenemedi: {error}",
  "webRemoteControl.refreshQr.success": "Uzaktan denetim QR kodu yenilendi",
  "webRemoteControl.singlePageNote":
    "Aktarıcı üzerinden yapılan bu eşleştirme, aynı anda yalnızca bir mobil sayfayı destekler. Bağlantı başka bir sayfada açıksa önce o sayfayı kapatın.",
  "webRemoteControl.startFailed":
    "Web üzerinden uzaktan denetim başlatılamadı: {error}",
  "webRemoteControl.status.active": "Telefon bağlandı",
  "webRemoteControl.status.connecting": "Telefon bağlanıyor",
  "webRemoteControl.status.error": "Bağlantı kurulamadı",
  "webRemoteControl.status.idle": "Etkin değil",
  "webRemoteControl.status.running": "Telefonun bağlanması bekleniyor",
  "webRemoteControl.status.starting": "Başlatılıyor",
  "webRemoteControl.statusDetail.active":
    "Bu çalışma alanını telefonunuzdan denetleyebilirsiniz.",
  "webRemoteControl.statusDetail.connecting": "Telefon bağlanıyor...",
  "webRemoteControl.statusDetail.error":
    "Telefondan uzaktan denetim başlatılamadı.",
  "webRemoteControl.statusDetail.idle": "Bağlantıya hazır.",
  "webRemoteControl.statusDetail.running":
    "Telefonunuzla QR kodunu tarayın veya bağlantıyı telefonunuzda açın.",
  "webRemoteControl.statusDetail.starting": "Uzaktan denetim başlatılıyor...",
  "webRemoteControl.statusLabel": "Oturum durumu",
  "webRemoteControl.statusTag.phone": "Telefon",
  "webRemoteControl.statusTag.ready": "Hazır",
  "webRemoteControl.stop": "Durdur",
  "webRemoteControl.stopFailed":
    "Web üzerinden uzaktan denetim durdurulamadı: {error}",
  "webRemoteControl.stopSuccess": "Web üzerinden uzaktan denetim durduruldu",
  "webRemoteControl.switchWorkspace": "Çalışma alanını değiştir",
  "webRemoteControl.taskStatus.completed": "Tamamlandı",
  "webRemoteControl.taskStatus.error": "Hata",
  "webRemoteControl.taskStatus.idle": "Boşta",
  "webRemoteControl.taskStatus.running": "Çalışıyor",
  "webRemoteControl.themeMenu.trigger": "Tema seç",
  "webRemoteControl.title": "Telefondan uzaktan denetim",
  "webRemoteControl.trigger": "Telefondan uzaktan denetim",
  "webRemoteControl.triggerStatus.connected": "Telefon bağlandı",
  "webRemoteControl.triggerStatus.connecting": "Telefon bağlanıyor",
  "webRemoteControl.triggerStatus.error":
    "Uzaktan denetim bağlantısı kurulamadı",
  "webRemoteControl.triggerStatus.idle": "Uzaktan denetim kapalı",
  "webRemoteControl.triggerStatus.starting": "Uzaktan denetim başlatılıyor",
  "webRemoteControl.triggerStatus.waiting": "Telefonun bağlanması bekleniyor",
  "welcome.loggingIn": "Oturum açılıyor...",
  "welcome.login": "Oturum aç",
  "welcome.loginFailed": "Oturum açılamadı",
  "welcome.password": "Parola",
  "welcome.title": "Quin’a hoş geldiniz",
  "welcome.username": "Kullanıcı adı",
  "whiteboard.addToChat": "Sohbete ekle",
  "whiteboard.canvasLabel": "Beyaz tahta çizim alanı",
  "whiteboard.clear": "Temizle",
  "whiteboard.color": "Renk",
  "whiteboard.defaultName": "Beyaz tahta",
  "whiteboard.exportFailed": "Beyaz tahta dışa aktarılamadı: {message}",
  "whiteboard.exportMissing": "Bu beyaz tahta artık kullanılamıyor.",
  "whiteboard.missing": "Bu beyaz tahta artık kullanılamıyor.",
  "whiteboard.nameLabel": "Beyaz tahta adı",
  "whiteboard.redo": "Yinele",
  "whiteboard.strokeWidth": "Çizgi kalınlığı",
  "whiteboard.title": "Beyaz tahta",
  "whiteboard.tool.eraser": "Silgi",
  "whiteboard.tool.pen": "Kalem",
  "whiteboard.undo": "Geri al",
  "workflowDirectory.empty": "Bu sohbette henüz iş akışı çalıştırılmadı",
  "workflowDirectory.ended": "Sona eren iş akışları",
  "workflowDirectory.endedEmpty": "Henüz sona eren iş akışı yok",
  "workflowDirectory.running": "Çalışan iş akışları",
  "workflowDirectory.runningEmpty": "Çalışan iş akışı yok",
  "workflowDirectory.title": "İş akışı çalıştırmaları",
  "workflowDirectory.truncated": "Yalnızca son {count} çalıştırma gösteriliyor",
  "workflowDirectory.unavailable":
    "Bu sohbetteki iş akışı çalıştırmaları listelenemiyor",
  "workflows.hub.artifacts.latest": "Son çıktılar",
  "workflows.hub.card.argsMore": "+{count}",
  "workflows.hub.card.copyPath": "Yolu kopyala",
  "workflows.hub.card.delete": "İş akışını sil",
  "workflows.hub.card.menu": "Diğer işlemler",
  "workflows.hub.card.moveToProject": "Projeye taşı…",
  "workflows.hub.card.open": "Ayrıntıları görüntüle",
  "workflows.hub.card.promoteToGlobal": "Genel kapsama al",
  "workflows.hub.card.revise": "Sohbette düzenle",
  "workflows.hub.card.run": "Çalıştır",
  "workflows.hub.copied": "Yol kopyalandı",
  "workflows.hub.createViaChat": "Sohbette oluştur",
  "workflows.hub.delete.confirm": "Sil",
  "workflows.hub.delete.description":
    "Bu işlem {path} dosyasını projeden kaldırır. Mevcut çalıştırma kayıtları korunur.",
  "workflows.hub.delete.title": "“{name}” iş akışı silinsin mi?",
  "workflows.hub.deleteFailed": "Silinemedi: {reason}",
  "workflows.hub.deleted": "“{name}” iş akışı silindi",
  "workflows.hub.description":
    "Açık projelerinizde kayıtlı iş akışları. Argümanları girip iş akışlarını yeniden çalıştırabilirsiniz.",
  "workflows.hub.detail.args": "Argümanlar",
  "workflows.hub.detail.args.add": "Argüman ekle",
  "workflows.hub.detail.args.default": "Varsayılan değer",
  "workflows.hub.detail.args.description": "Açıklama",
  "workflows.hub.detail.args.error.duplicate_name":
    "Bu argüman adı zaten kullanılıyor",
  "workflows.hub.detail.args.error.empty_name": "Argüman için bir ad gerekli",
  "workflows.hub.detail.args.error.invalid_default":
    "Varsayılan değer argüman türüyle uyuşmuyor",
  "workflows.hub.detail.args.name": "Ad",
  "workflows.hub.detail.args.remove": "Argümanı kaldır",
  "workflows.hub.detail.args.required": "Zorunlu",
  "workflows.hub.detail.args.type": "Tür",
  "workflows.hub.detail.basics": "Temel bilgiler",
  "workflows.hub.detail.copyPath": "Yolu kopyala",
  "workflows.hub.detail.description": "Açıklama",
  "workflows.hub.detail.loadError": "Bu iş akışı okunamadı: {reason}",
  "workflows.hub.detail.meta.descriptionRequired": "Açıklama zorunlu",
  "workflows.hub.detail.meta.discard": "Değişiklikleri at",
  "workflows.hub.detail.meta.note":
    "Yalnızca dosyanın başındaki üst veriler değişir. Betiğin gövdesi aynı kalır.",
  "workflows.hub.detail.meta.save": "Üst verileri kaydet",
  "workflows.hub.detail.meta.saveFailed": "Kaydedilemedi: {reason}",
  "workflows.hub.detail.meta.saved": "Üst veriler kaydedildi",
  "workflows.hub.detail.notFound": "Bu iş akışı artık projede değil.",
  "workflows.hub.detail.projectColumn": "Proje",
  "workflows.hub.detail.run": "Çalıştır",
  "workflows.hub.detail.script": "Betik",
  "workflows.hub.detail.script.copy": "Betiği kopyala",
  "workflows.hub.detail.script.note":
    "Betik salt okunurdur. Değiştirmek için sohbette Quin ile düzenleyip yeni bir sürüm kaydedin.",
  "workflows.hub.detail.tab.definition": "Tanım",
  "workflows.hub.detail.tab.history": "Çalıştırma geçmişi",
  "workflows.hub.detail.whenToUse": "Ne zaman kullanılır?",
  "workflows.hub.detail.whenToUse.help":
    "Quin’un bu iş akışını hangi durumlarda seçmesi gerektiğini belirtir.",
  "workflows.hub.empty.hint":
    "Sohbette Quin ile bir iş akışı tasarlayın. Çalıştığında Quin’dan iş akışını bir projeye kaydetmesini isteyin. Yalnızca açık projeler burada görünür.",
  "workflows.hub.empty.title": "Açık projelerinizde henüz kayıtlı iş akışı yok",
  "workflows.hub.global.empty":
    "Henüz genel iş akışı yok. Genel kapsam, derinlemesine araştırma gibi belirli bir projeye bağlı olmayan iş akışları için uygundur.",
  "workflows.hub.global.hint": "Tüm projelerde görünür",
  "workflows.hub.global.noLocalRuntime":
    "Yerel ajana ulaşılamadı. Genel iş akışları kullanılamıyor.",
  "workflows.hub.global.title": "Genel",
  "workflows.hub.global.unsupported":
    "Geçerli ajan genel iş akışlarını desteklemiyor.",
  "workflows.hub.group.current": "Geçerli",
  "workflows.hub.history.empty": "Henüz çalıştırma kaydı yok.",
  "workflows.hub.history.note":
    "Çalıştırma kayıtları bu projenin iş akışı günlüğünden alınır ve yeniden başlatmalarda korunur. “Çalıştırmayı aç” sizi çalıştırmanın başlatıldığı sohbete götürür ve çalıştırma ayrıntılarını açar.",
  "workflows.hub.history.open": "Çalıştırmayı aç",
  "workflows.hub.history.tokens": "{tokens} token",
  "workflows.hub.invalid": "{count} dosya okunamadı",
  "workflows.hub.invalidOne": "{count} dosya okunamadı",
  "workflows.hub.lastRun.completed": "Tamamlandı",
  "workflows.hub.lastRun.errored": "Hata oluştu",
  "workflows.hub.lastRun.never": "Henüz çalıştırılmadı",
  "workflows.hub.lastRun.running": "Çalışıyor",
  "workflows.hub.lastRun.stopped": "Durduruldu",
  "workflows.hub.launch.cancel": "İptal",
  "workflows.hub.launch.error.compile_failed": "İş akışı betiği derlenemedi",
  "workflows.hub.launch.error.generic": "İş akışı başlatılamadı",
  "workflows.hub.launch.error.invalid_args": "Bazı argümanlar geçersiz",
  "workflows.hub.launch.error.invalid_json": "Geçersiz JSON",
  "workflows.hub.launch.error.invalid_name": "Geçersiz iş akışı adı",
  "workflows.hub.launch.error.invalid_number": "Bir sayı olmalı",
  "workflows.hub.launch.error.not_found": "Bu iş akışı bulunamadı",
  "workflows.hub.launch.error.required": "Zorunlu",
  "workflows.hub.launch.error.session_busy": "Oturum meşgul. Yeniden deneyin.",
  "workflows.hub.launch.error.start_failed": "İş akışı başlatılamadı",
  "workflows.hub.launch.error.unsupported":
    "Geçerli ajan, iş akışlarını doğrudan çalıştırmayı desteklemiyor",
  "workflows.hub.launch.noLocalProject":
    "Bu iş akışını çalıştırmak için yerel bir proje açın",
  "workflows.hub.launch.note":
    "{project} projesinde yeni bir oturumda hemen başlar",
  "workflows.hub.launch.required": "Zorunlu",
  "workflows.hub.launch.scope.global": "Genel",
  "workflows.hub.launch.scope.project": "Proje",
  "workflows.hub.launch.submit": "Çalıştır",
  "workflows.hub.launch.target": "Çalıştırılacağı proje",
  "workflows.hub.launch.title": "{name} iş akışını çalıştır",
  "workflows.hub.loadError": "İş akışları okunamadı: {error}",
  "workflows.hub.move.failed": "Taşınamadı: {reason}",
  "workflows.hub.move.targetExists": "Hedefte zaten bu adda bir iş akışı var",
  "workflows.hub.move.toast.project": "{project} projesine taşındı",
  "workflows.hub.moveDialog.noLocalProject":
    "Bu iş akışını taşımak için yerel bir proje açın",
  "workflows.hub.moveDialog.submit": "Taşı",
  "workflows.hub.moveDialog.title": "Projeye taşı",
  "workflows.hub.noWorkspace":
    "İş akışlarını görmek için bir çalışma alanı açın.",
  "workflows.hub.openSettings": "İş akışı ayarları",
  "workflows.hub.promote.failed": "Genel kapsama alınamadı: {reason}",
  "workflows.hub.reason.invalid_name": "Geçersiz ad",
  "workflows.hub.reason.not_found": "Dosya bulunamadı",
  "workflows.hub.reason.parse_error":
    "Dosyanın başındaki üst veriler ayrıştırılamadı",
  "workflows.hub.reason.read_error": "Dosya okunamadı",
  "workflows.hub.refresh": "Yenile",
  "workflows.hub.sectionTitle": "Kayıtlı iş akışları",
  "workflows.hub.time.duration.minutes": "{minutes} dk {seconds} sn",
  "workflows.hub.time.duration.seconds": "{seconds} sn",
  "workspace.addNewWorkspace": "Yeni çalışma alanı ekle",
  "workspace.backToWorkspace": "Çalışma alanına dön",
  "workspace.context.lastActivity": "Son etkinlik: {time}",
  "workspace.noActiveForNewTask":
    "Henüz kullanılabilir çalışma alanı yok. Önce bir çalışma alanı açın.",
  "workspace.openFolder": "Klasör aç",
  "workspace.openPluginsSettings": "Eklenti Mağazası",
  "workspace.openScheduledSettings": "Otomasyonlar",
  "workspace.openWorkspace": "Çalışma alanı aç",
  "workspace.startFromScratch": "Sıfırdan başla",
  "workspace.wslUncPrompt.continuePath": "Seçilen yolla devam et",
  "workspace.wslUncPrompt.description":
    "Bir WSL yolu seçtiniz:\n{path}\n\nWSL bağlantısı üzerinden açmanızı öneririz. İsterseniz seçtiğiniz yolla devam edebilirsiniz.",
  "workspace.wslUncPrompt.openWsl": "WSL bağlantısını aç",
  "workspace.wslUncPrompt.title": "WSL uzak bağlantısı üzerinden açılsın mı?",
  "workspaceFileTree.addToChat": "Sohbete ekle",
  "workspaceFileTree.backToTasks": "Görevlere dön",
  "workspaceFileTree.clearSearch": "Dosya aramasını temizle",
  "workspaceFileTree.collapseNavigation": "Dosya gezinmesini daralt",
  "workspaceFileTree.empty": "Bu dizin boş.",
  "workspaceFileTree.gitStatus.ignored": "Yok sayıldı",
  "workspaceFileTree.noResults": "Eşleşen dosya yok.",
  "workspaceFileTree.openFailed": "Bu öğe açılamadı",
  "workspaceFileTree.openInBrowser": "Yerleşik tarayıcıda aç",
  "workspaceFileTree.openWith": "Birlikte aç",
  "workspaceFileTree.readFailed": "Dizin okunamadı",
  "workspaceFileTree.refresh": "Dosya ağacını yenile",
  "workspaceFileTree.searchLabel": "Dosya ara",
  "workspaceFileTree.searchPlaceholder": "Dosya ara...",
  "workspaceFileTree.showAllFiles": "Tüm dosyaları göster",
  "workspaceFileTree.showChangedFiles": "Yalnızca değişen dosyaları göster",
  "workspaceFileTree.title": "Çalışma alanı",
  "workspaceHeader.help.community": "Kullanıcı topluluğu",
  "workspaceHeader.help.copyDeviceMid": "Cihaz MID’sini kopyala",
  "workspaceHeader.help.deviceMidCopied": "Cihaz MID’si kopyalandı",
  "workspaceHeader.help.deviceMidCopyFailed":
    "Cihaz MID’si kopyalanamadı. Panoya erişim iznini kontrol edip yeniden deneyin.",
  "workspaceHeader.help.docs": "Ürün belgeleri",
  "workspaceHeader.help.issueReport": "Sorun bildir",
  "workspaceHeader.help.menu": "Yardım",
  "workspaceHeader.help.productRequest": "Özellik iste",
  "workspaceHeader.help.productRequestDraft": "Şunu önermek istiyorum: ",
  "workspaceHeader.help.reportVulnerability": "Güvenlik açığı bildir",
  "workspaceSidebar.addProject": "Proje ekle",
  "workspaceSidebar.archivedTasks": "Arşivlenenler",
  "workspaceSidebar.closeTaskSearch": "Görev aramasını kapat",
  "workspaceSidebar.collapseAllGroups": "Tümünü daralt",
  "workspaceSidebar.connecting": "Bağlanılıyor",
  "workspaceSidebar.connectionDetails":
    "{device} için bağlantı ayrıntılarını görüntüle",
  "workspaceSidebar.projectDevice": "Cihaz",
  "workspaceSidebar.projectLine": "Bağlantı türü",
  "workspaceSidebar.projectPath": "Proje yolu",
  "workspaceSidebar.conversationsSection": "Görevler",
  "workspaceSidebar.empty":
    "Henüz çalışma alanı yok. Başlamak için bir tane açın.",
  "workspaceSidebar.expandAllGroups": "Tümünü genişlet",
  "workspaceSidebar.hideSidebar": "Kenar çubuğunu aç/kapat",
  "workspaceSidebar.newConversation": "Yeni görev",
  "workspaceSidebar.newRemoteConnection": "Yeni uzak bağlantı…",
  "workspaceSidebar.noConversations": "Henüz görev yok",
  "workspaceSidebar.noProjects": "Açık proje yok",
  "workspaceSidebar.notConnected": "Bağlı değil",
  "workspaceSidebar.openRemoteProject": "Uzak projeyi aç",
  "workspaceSidebar.organize": "Görünüm",
  "workspaceSidebar.organizeByProject": "Proje",
  "workspaceSidebar.organizeChronologicalList": "Zaman çizelgesi",
  "workspaceSidebar.organizeGrouped": "Grupla",
  "workspaceSidebar.projectsSection": "Projeler",
  "workspaceSidebar.reconnect": "Yeniden bağlan",
  "workspaceSidebar.recoveringAutomaticShort":
    "Bağlantı kuruluyor {attempt}/{limit}",
  "workspaceSidebar.remoteProject": "Uzak proje",
  "workspaceSidebar.remove": "Kaldır",
  "workspaceSidebar.removeRunningWorkspace.confirm": "Kaldır ve durdur",
  "workspaceSidebar.removeRunningWorkspace.description":
    "Bu projede hâlâ çalışan bir sohbet veya Ajan var. Kaldırmak ilgili çalışma zamanı durumunu durdurup serbest bırakır, ancak görev geçmişi silinmez.",
  "workspaceSidebar.removeRunningWorkspace.title":
    "Çalışan bir proje kaldırılsın mı?",
  "workspaceSidebar.reorderSection": "{section} bölümünü taşı",
  "workspaceSidebar.resizeSidebar": "Kenar çubuğunun genişliğini ayarla",
  "workspaceSidebar.searchArchivedTasksPlaceholder":
    "Arşivlenen görevlerde ara...",
  "workspaceSidebar.searchTasks": "Görevlerde ara",
  "workspaceSidebar.searchTasksPlaceholder": "Görevlerde ara...",
  "workspaceSidebar.showFileTree": "Dosyaları göster",
  "workspaceSidebar.showSidebar": "Kenar çubuğunu aç/kapat",
  "workspaceSidebar.sortBy": "Sıralama ölçütü",
  "workspaceSidebar.sortByCreated": "Oluşturulma zamanı",
  "workspaceSidebar.sortByUpdated": "Güncellenme zamanı",
  "workspaceSidebar.sshConnectionAlias": "Takma ad",
  "workspaceSidebar.sshConnectionHost": "Ana makine",
  "workspaceSidebar.sshConnectionPath": "Yol",
  "workspaceSidebar.sshConnectionTitle": "SSH bağlantısı",
  "workspaceSidebar.taskViewOptions": "Filtrele ve sırala",
  "workspaceSidebar.toggleArchivedTasks": "Arşivlenenler",
  "workspaceSidebar.toggleSidebar": "Kenar çubuğunu göster/gizle",
  "workspaceSidebar.unavailableLocalDirectory":
    "Çalışma alanı dizini mevcut değil veya dizine erişilemiyor. Şimdilik yalnızca geçmişi görüntüleyebilirsiniz. Devam etmek için dizini geri yükleyip Quin’u yeniden başlatın.",
  "workspaceSidebar.unavailableWorktree":
    "Bu görevin çalışma ağacı silindi. Şimdilik yalnızca geçmişi görüntüleyebilirsiniz. Yeni görevler etkilenmez.",
  "workspaceSidebar.viewByWorkspace": "Projeye göre",
  "workspaceSidebar.windowsReservedNameRisk":
    "Proje kaldırıldı, ancak {count} Windows'a ayrılmış adlı dosya algılandı ve bunlar klasörün sonradan silinmesini veya yeniden adlandırılmasını etkileyebilir: {path}",
  "workspaceSidebar.workspaces": "Görevler",
  "wsl.defaultDistro": "Varsayılan dağıtım",
  "wsl.defaultUser": "Varsayılan kullanıcı",
  "wsl.description":
    "Varsayılan dağıtıma bağlanın veya bu cihazda yüklü belirli bir dağıtımı seçin.",
  "wsl.detectedCount": "Bu cihazda {count} dağıtım algılandı.",
  "wsl.distro": "Dağıtım",
  "wsl.loading": "WSL dağıtımı algılanıyor...",
  "wsl.noDistros":
    "WSL dağıtımı algılanmadı. WSL kuruluysa varsayılan dağıtıma yine de bağlanabilirsiniz.",
  "wsl.rootWarning":
    "Root modunda uzak ana bilgisayar, ajan ve terminal root olarak çalışır. Oturum sırasında oluşturulan dosyaların sahibi root olabilir.",
  "wsl.selectDistro": "Bir dağıtım seçin",
  "wsl.user": "Linux kullanıcısı",
  "wsl.userDescription":
    "Dağıtımın varsayılan kullanıcısını kullanmak için boş bırakın. WSL komutlarını başka bir kullanıcı olarak çalıştırmak için root veya mevcut bir Linux kullanıcısının adını girin.",
  "wsl.validation.invalidUser":
    "Linux kullanıcı adları denetim karakteri, iki nokta, eğik çizgi veya ters eğik çizgi içeremez ve en fazla 64 karakter uzunluğunda olabilir.",
  // 会议助手（P1）：入口、录制控制、字幕与降级提示。
  "meeting.title": "Toplantı asistanı",
  "meeting.template.general": "Genel toplantı",
  "meeting.template.general.description": "Varsayılan stil, içeriğe göre özet.",
  "meeting.template.decision": "Karar toplantısı",
  "meeting.template.decision.description": "Konular, seçenekler ve nihai kararlar.",
  "meeting.template.brainstorm": "Beyin fırtınası",
  "meeting.template.brainstorm.description": "Fikirleri toplayın, sonuca acele etmeyin.",
  "meeting.template.standup": "Günlük standup",
  "meeting.template.standup.description": "Dün, bugün ve engeller.",
  "meeting.template.kickoff": "Proje başlangıcı",
  "meeting.template.kickoff.description": "Hedefler, kapsam, roller, kilometre taşları.",
  "meeting.template.requirements-review": "Gereksinim incelemesi",
  "meeting.template.requirements-review.description": "Arka plan, kapsam, sonuçlar.",
  "meeting.template.tech-review": "Teknik inceleme",
  "meeting.template.tech-review.description": "Öneri, riskler, inceleme notları.",
  "meeting.template.retrospective": "Retrospektif",
  "meeting.template.retrospective.description": "İyi gidenler, iyileştirmeler, sonraki adımlar.",
  "meeting.template.customer-visit": "Müşteri ziyareti / satış",
  "meeting.template.customer-visit.description": "İhtiyaçlar, itirazlar, takip.",
  "meeting.template.business-review": "İş analizi toplantısı",
  "meeting.template.business-review.description": "Temel metrikler, sorunlar, kararlar.",
  "meeting.template.training": "Eğitim / ders notları",
  "meeting.template.training.description": "Kilit noktalar, örnekler, alıştırmalar.",
  "meeting.template.podcast": "Röportaj / podcast",
  "meeting.template.podcast.description": "Sohbet akışı, görüşler, alıntılar.",
  "meeting.template.weekly.description": "Gündem, ilerleme, kararlar, görevler.",
  "meeting.template.interview.description": "Aday performansı, soru-cevap, değerlendirme.",
  "meeting.template.one-on-one.description": "Kişisel geri bildirim, hedefler, takip.",
  "meeting.template.free.description": "İçeriğe göre doğal yapı.",
  "meeting.filter.unarchived": "Arşivlenmemiş",
  "meeting.filter.archived": "Arşivlenmiş",
  "meeting.groups.title": "Gruplar",
  "meeting.groups.ungrouped": "Grupsuz",
  "meeting.groups.create": "Yeni grup",
  "meeting.groups.namePlaceholder": "Grup adı",
  "meeting.groups.confirm": "Grup oluştur",
  "meeting.action.more": "Diğer işlemler",
  "meeting.action.moveToGroup": "Gruba taşı",
  "meeting.action.rename": "Yeniden adlandır",
  "meeting.action.archive": "Arşivle",
  "meeting.action.unarchive": "Arşivden çıkar",
  "meeting.renamePlaceholder": "Toplantı adı",
  "meeting.listening": "Dinleniyor…",
  "meeting.ask.title": "AI'a sor",
  "meeting.ask.placeholder": "Bu toplantı hakkında sorun…",
  "meeting.ask.send": "Sor",
  "meeting.ask.empty": "Bu toplantı hakkında AI'a sorun — yanıtlar yalnızca transkripti kullanır.",
  "meeting.ask.failed": "Soru başarısız: {error}",
  "meeting.summary.notFoundHint": "Model uç noktası 404 döndürdü: Ayarlar › Model ayarları bölümünde sağlayıcının API URL'sini ve model adını kontrol edin (DeepSeek'in OpenAI uyumlu URL'si https://api.deepseek.com/v1).",
  "meeting.description": "Canlı altyazı ve özet · ses kaydedilmez",

  "meeting.filter.label": "Toplantı durumu",
  "meeting.filter.all": "Tümü",
  "meeting.filter.active": "Sürüyor",
  "meeting.filter.ended": "Bitti",
  "meeting.list.today": "Bugün",
  "meeting.list.yesterday": "Dün",
  "meeting.engine.checking": "Konuşma motoru denetleniyor…",
  "meeting.engine.ready": "Konuşma motoru hazır",
  "meeting.engine.missing": "Konuşma tanıma hazır değil — altyazı yok",
  "meeting.todos.createTask": "Görev olarak ekle",
  "meeting.export": "Dışa aktar",
  "meeting.export.markdown": "Markdown (.md)",
  "meeting.export.docx": "Word (.doc)",
  "meeting.export.pdf": "PDF",
  "meeting.export.srt": "SRT altyazı (.srt)",
  "meeting.export.vtt": "WebVTT altyazı (.vtt)",
  "meeting.export.saved": "Dışa aktarıldı",
  "meeting.export.failed": "Dışa aktarma başarısız: {error}",
  "meeting.summary.title": "Özet",
  "meeting.summary.todos": "Görevler",
  "meeting.summary.generate": "Özet oluştur",
  "meeting.summary.regenerate": "Yeniden oluştur",
  "meeting.summary.empty": "Henüz özet yok. Oluşturduktan sonra zaman işaretine tıklayarak transkripte dönün.",
  "meeting.summary.noModel": "Yapılandırılmış model yok. Ayarlar › Model sağlayıcıları bölümünde ayarlayın.",
  "meeting.summary.failed": "Oluşturma başarısız: {error}",
  "meeting.summary.templateLabel": "Özet şablonu",
  "meeting.summary.recordingHint": "Toplantı bittikten sonra özet oluşturabilirsiniz.",
  "meeting.summary.model": "Model: {model}",
  "meeting.template.weekly": "Haftalık toplantı",
  "meeting.template.interview": "Mülakat notları",
  "meeting.template.one-on-one": "1:1",
  "meeting.template.free": "Serbest notlar",
  "meeting.todos.empty": "Henüz görev yok. Özetle birlikte çıkarılır.",
  "meeting.todos.owner": "Sorumlu: {owner}",
  "meeting.todos.due": "Bitiş: {due}",
  "meeting.todos.seek": "Transkripte git",
  "meeting.detect.prompt": "\"{app}\" mikrofonu kullanıyor. Bu toplantı kaydedilsin mi?",
  "meeting.detect.start": "Dinlemeyi başlat",  "meeting.start": "Dinlemeyi başlat",
  "meeting.search.placeholder": "Toplantı ara",
  "meeting.list.empty": "Henüz toplantı yok",
  "meeting.list.segmentCount": "{count} bölüm",
  "meeting.list.hasSummary": "Özet mevcut",
  "meeting.status.recording": "Kaydediliyor",
  "meeting.status.paused": "Duraklatıldı",
  "meeting.status.ended": "Bitti",
  "meeting.pause": "Duraklat",
  "meeting.resume": "Devam et",
  "meeting.end": "Durdur ve kaydet",
  "meeting.delete": "Toplantıyı sil",
  "meeting.deleteConfirmShort": "Onayla",
  "meeting.capture.localActive": "Mikrofon: kaydediliyor",
  "meeting.capture.localIdle": "Mikrofon: ses yok",
  "meeting.capture.remoteActive": "Sistem sesi: kaydediliyor",
  "meeting.capture.remoteIdle": "Sistem sesi: ses yok",
  "meeting.capture.engineMissing": "Konuşma tanıma hazır değil; altyazı oluşturulmayacak (Ayarlar › Ses bölümünde yerel transkripsiyonu açın veya Ayarlar › Modeller bölümünde Konuşma tanıma (ASR) seçeneğini işaretleyin)",
  "meeting.capture.systemAudioDegraded": "Sistem sesi yakalanamıyor (izin veya platform sınırı); yalnızca mikrofon",
  "meeting.detail.waitingSegments": "Konuşma bekleniyor…",
  "meeting.detail.noSegments": "Bu toplantının henüz altyazısı yok.",
  "meeting.empty.title": "Henüz toplantı yok",
  "meeting.empty.description": "Mikrofonu ve sistem sesini yakalamak için Dinlemeyi başlat'a basın. Ses yerel olarak işlenir ve asla kaydedilmez.",
  "meeting.source.local": "Yerel",
  "meeting.source.remote": "Uzak",
  "meeting.error.unsupported": "Toplantı asistanı bu sürümde desteklenmiyor.",
  "meeting.error.micUnavailable": "Mikrofona erişilemiyor. Sistem izinlerini kontrol edin.",
  "meeting.error.startFailed": "Kayıt başlatılamadı.",
  "meeting.speaker.remoteLabel": "Uzak · {name}",
  "meeting.speaker.rename": "Yeniden adlandır",
  "meeting.speaker.namePlaceholder": "Konuşmacı adını girin",
  "meeting.speaker.mergeInto": "Şununla birleştir…",
  "meeting.speaker.assignSegment": "Bu satırı yeniden ata",
  "meeting.speaker.assignNone": "Tanınmadı (yalnızca uzak göster)",
  "meeting.speaker.guessBadge": "AI tahmini: {name}",
  "meeting.speaker.guessReject": "O değil",
  "meeting.speaker.guessTitle": "AI ad tahmini",
  "meeting.speaker.guessRunning": "Ad tahmin ediliyor…",
  "meeting.speaker.libraryLinked": "Ses izi kitaplığı: {name}",
  "meeting.speaker.librarySuggestion": "Ses izi kitaplığındaki «{name}» gibi görünüyor",
  "meeting.speaker.libraryUse": "O",
  "meeting.speaker.libraryDismiss": "Yoksay",
  "meeting.speaker.libraryRegister": "Bu sesi hatırla",
  "meeting.speaker.libraryRegisterTitle": "Bu sesi hatırla",
  "meeting.speaker.libraryRegisterConfirm": "Bu sesin yalnızca ses izi vektörünü bu cihazda saklar (ses kaydedilmez, buluta eşitlenmez); böylece bu konuşmacı sonradan otomatik tanınabilir.",
  "meeting.speaker.libraryRegisterName": "Ad olarak kaydet",
  "meeting.speaker.libraryRemove": "Ses izini sil",
  "meeting.speaker.managerTitle": "Konuşmacılar",
  "meeting.speaker.searchPlaceholder": "Konuşmacı ara",
  "meeting.speaker.undo": "Son adımı geri al",
  "meeting.speaker.anonymous": "Bu toplantıda anonim",
  "meeting.speaker.anonymousHint": "Yalnızca «Konuşmacı N» göster, ad gösterme",
  "meeting.speaker.empty": "Henüz uzak konuşmacı tanınmadı",
  "meeting.speaker.librarySection": "Hatırlanan sesler",
  "meeting.speaker.libraryEmpty": "Henüz hatırlanan ses yok",
  "meeting.segment.edit": "Metni düzenle",
  "meeting.segment.save": "Kaydet",
  "meeting.segment.cancel": "İptal",
  "meeting.segment.remove": "Bu satırı sil",
  "meeting.autoEnd.prompt": "Toplantı uygulaması kapandı; kayıt {seconds} saniye içinde otomatik olarak sonlanacak",
  "meeting.autoEnd.keep": "Kaydetmeye devam et",
  "launcher.capture.history": "Ekran görüntüsü geçmişi",
  "launcher.capture.historyEmpty": "Henüz ekran görüntüsü geçmişi yok",
  "launcher.capture.historyDelete": "Kaydı sil",
  "launcher.capture.onboardingTitle": "Bağımsız ekran görüntüsü aracı",
  "launcher.capture.onboardingBody": "Alan seçmek için sürükleyin · açıklama aracı seçin · Esc adım adım çıkar; kaydetme ve kopyalama davranışını Ayarlar › Ekran Görüntüsü bölümünde değiştirebilirsiniz.",
  "launcher.capture.historyLoadFailed": "Ekran görüntüsü geçmişi okunamadı",
  "launcher.capture.scrollRunning": "Kaydırmalı ekran görüntüsü alınıyor… {frames} kare yakalandı",
  "launcher.capture.scrollStop": "Durdur",
  "launcher.capture.scrollResult": "Uzun görüntü oluşturuldu",
  "launcher.capture.scrollDiscard": "Vazgeç",
  "settings.recording.format.mp4": "MP4 (H.264 + AAC)",
  "settings.recording.format.gif": "Animasyonlu GIF",
  "settings.recording.format.apng": "Animasyonlu APNG",
  "settings.recording.format.webp": "Animasyonlu WebP",
  "launcher.suggest.projectTitle": "Projeyi değiştir",
  "launcher.suggest.slashHint": "Eğik çizgi komutları çalışma alanı Ajanı tarafından çözümlenir: komutun tamamını yazıp Enter'a basın (ör. /compact)",
  "launcher.capture.foregroundWindow": "Ön plandaki pencere",
  "launcher.capture.fullscreen": "Tam ekran",
  "pinManager.title": "Pin yöneticisi",
  "pinManager.selectAll": "Tümünü seç",
  "pinManager.selectNone": "Seçimi kaldır",
  "pinManager.copySelected": "Seçilenleri kopyala",
  "pinManager.saveSelected": "Seçilenleri kaydet",
  "pinManager.closeSelected": "Seçilenleri kapat",
  "pinManager.closeOne": "Kapat",
  "pinManager.empty": "Açık pin yok",
  "pinManager.savedCount": "{count} pin kaydedildi",
  "pinManager.copiedCount": "{count} pin kopyalandı",
  "launcher.capture.color": "Renk",
  "launcher.composer.projectSwitchHint": "Proje seç · ▲▼ ile değiştir",
  "launcher.composer.attachHint": "Ek ekle {shortcut}",
  "launcher.composer.dictationHint": "Ses girişi — {shortcut} tuşunu basılı tutun",
  "launcher.dragCaptureHint": "Ekran görüntüsü için sürükleyin",
  "chat.placeholder.voiceHotkeyHint": ", veya sesli giriş için {hotkey} tuşuna basın",
  "chat.composer.voice.hintLabel": "Sesli giriş",
  "bots.botTokenDescription.discord": "Discord bot entegrasyonu planlanıyor.",
  "bots.botTokenDescription.wecom": "WeCom bot entegrasyonu planlanıyor.",
  "bots.feishuRegistration.success": "Kayıt başarılı",
  "browser.design.edit.appearance": "Görünüm",
  "browser.design.edit.background": "Arka plan",
  "browser.design.edit.borderRadius": "Köşe yarıçapı",
  "browser.design.edit.color": "Renk",
  "browser.design.edit.content": "İçerik",
  "browser.design.edit.fill": "Dolgu",
  "browser.design.edit.fontSize": "Yazı tipi boyutu",
  "browser.design.edit.fontWeight": "Yazı tipi kalınlığı",
  "browser.design.edit.kind.button": "Düğme",
  "browser.design.edit.kind.container": "Kapsayıcı",
  "browser.design.edit.kind.heading": "Başlık",
  "browser.design.edit.kind.image": "Görsel",
  "browser.design.edit.kind.link": "Bağlantı",
  "browser.design.edit.kind.text": "Metin",
  "browser.design.edit.opacity": "Opaklık",
  "browser.design.edit.paddingBottom": "Alt iç boşluk",
  "browser.design.edit.paddingLeft": "Sol iç boşluk",
  "browser.design.edit.paddingRight": "Sağ iç boşluk",
  "browser.design.edit.paddingTop": "Üst iç boşluk",
  "browser.design.edit.parent": "Üst öğeyi seç",
  "browser.design.edit.typography": "Tipografi",
  "browser.design.edit.weight.300": "İnce (300)",
  "browser.design.edit.weight.400": "Normal (400)",
  "browser.design.edit.weight.500": "Orta (500)",
  "browser.design.edit.weight.600": "Yarı kalın (600)",
  "browser.design.edit.weight.700": "Kalın (700)",
  "browser.design.edit.weight.800": "Ekstra kalın (800)",
  "browser.design.inspector.close": "Tasarım denetçisini kapat",
  "browser.design.inspector.empty": "Stillerini düzenlemek için sayfada bir öğe seçin.",
  "browser.design.inspector.height": "Yükseklik",
  "browser.design.inspector.layout": "Düzen",
  "browser.design.inspector.selectedCount": "{count} öğe seçildi",
  "browser.design.inspector.title": "Tasarım denetçisi",
  "browser.design.inspector.width": "Genişlik",
  "browser.design.source.notMatched": "Bu öğenin kaynak konumu bulunamadı.",
  "browser.design.source.pageUnavailable": "Bu sayfa düzenlenemiyor.",
  "browser.design.source.unreadable": "Kaynak dosya okunamadı.",
  "browser.design.variables": "Sayfa değişkenleri",
  "browser.design.variables.empty": "Sayfa değişkeni bulunamadı.",
  "browser.design.edit.align.left": "Sola hizala",
  "browser.design.edit.align.center": "Ortala",
  "browser.design.edit.align.right": "Sağa hizala",
  "browser.design.edit.customColor": "Özel renk",
  "browser.design.edit.pageColors": "Sayfa renkleri",
  "browser.design.source.changed": "Kaynak dosya başka bir yerde değişti. Yeniden yükleyip tekrar deneyin.",
  "browser.design.source.notFound": "Kaynak dosya bulunamadı.",
  "browser.design.source.undoUnavailable": "Geri alınacak değişiklik yok.",
  "browser.design.source.writeFailed": "Değişiklik kaynak dosyaya yazılamadı.",
  "chat.contextOptimization.completedAuto": "Konuşma otomatik olarak optimize edildi",
  "chat.previewCards.copyLink": "Bağlantıyı kopyala",
  "chat.previewCards.openFileFailed": "Bu dosya açılamadı",
  "chat.previewCards.openWith": "Birlikte aç…",
  "chat.previewCards.previewInSidePane": "Yan panelde önizle",
  "chat.remoteFolder.confirm": "Bu klasörü kullan",
  "chat.remoteFolder.restored": "{device} üzerindeki {project} geri yüklendi",
  "chat.remoteFolder.unresolved": "Bu klasörle eşleşen bir proje bulunamadı.",
  "chat.selections.commentAddTitle": "Yorum ekle",
  "chat.selections.commentDelete": "Yorumu sil",
  "chat.selections.commentDeleted": "Yorum silindi",
  "chat.selections.commentEditHint": "Kaydetmek için Enter · İptal için Esc",
  "chat.selections.commentEditSave": "Kaydet",
  "chat.selections.commentEditTitle": "Yorumu düzenle",
  "chat.selections.commentHint": "Kaydetmek için Enter · Yeni satır için Shift+Enter",
  "chat.selections.commentPlaceholder": "Yorum yazın…",
  "chat.selections.commentSave": "Yorum yap",
  "chat.selections.commentUndo": "Geri al",
  "chat.statusPanel.viewAllChanges": "Tüm değişiklikleri görüntüle",
  "chat.target.elapsed": "Geçen süre {duration}",
  "chat.toolCall.fallback.error": "Hata",
  "chat.toolCall.fallback.noResult": "Sonuç yok",
  "chat.toolCall.fallback.waiting": "Sonuç bekleniyor…",
  "chat.toolCall.kind.webFetch": "Web getirme",
  "chat.toolCall.session.accepted": "Kabul edildi",
  "chat.toolCall.session.attention": "Dikkat gerekiyor",
  "chat.toolCall.session.cancelled": "İptal edildi",
  "chat.toolCall.session.completed": "Tamamlandı",
  "chat.toolCall.session.count": "{count} oturum",
  "chat.toolCall.session.empty": "Oturum bulunamadı.",
  "chat.toolCall.session.failed": "Başarısız",
  "chat.toolCall.session.found": "{count} oturum bulundu",
  "chat.toolCall.session.idle": "Boşta",
  "chat.toolCall.session.message": "Mesaj",
  "chat.toolCall.session.messages": "Mesajlar",
  "chat.toolCall.session.more": "Daha fazla sonuç var.",
  "chat.toolCall.session.noMessages": "Mesaj yok.",
  "chat.toolCall.session.noResult": "Sonuç yok",
  "chat.toolCall.session.partial": "Bazı kaynaklar aranamadı.",
  "chat.toolCall.session.pending": "Beklemede",
  "chat.toolCall.session.queued": "Sırada",
  "chat.toolCall.session.rejected": "Reddedildi",
  "chat.toolCall.session.result": "Sonuç",
  "chat.toolCall.session.running": "Çalışıyor",
  "chat.toolCall.session.scope": "Arama kapsamı",
  "chat.toolCall.session.sessions": "Oturumlar",
  "chat.toolCall.session.stopped": "Durduruldu",
  "chat.toolCall.session.target": "Hedef",
  "chat.toolCall.session.textResult": "Metin sonucu",
  "chat.toolCall.session.timedOut": "Zaman aşımı",
  "chat.toolCall.session.unknown": "Bilinmiyor",
  "chat.toolCall.session.unknownSession": "Bilinmeyen oturum",
  "chat.toolCall.session.waitEnded": "Bekleme sona erdi",
  "chat.toolCall.session.waitingResult": "Sonuç bekleniyor…",
  "chat.toolCall.session.ListSessions": "Oturumları listele",
  "chat.toolCall.session.ReadSession": "Oturumu oku",
  "chat.toolCall.session.SendToSession": "Oturuma gönder",
  "chat.toolCall.session.WaitSessions": "Oturumları bekle",
  "chat.toolCall.session.ListSessions.running": "Oturumlar listeleniyor",
  "chat.toolCall.session.ReadSession.running": "Oturum okunuyor",
  "chat.toolCall.session.SendToSession.running": "Oturuma gönderiliyor",
  "chat.toolCall.session.WaitSessions.running": "Oturumlar bekleniyor",
  "chat.toolCall.session.role.user": "Kullanıcı",
  "chat.toolCall.session.role.assistant": "Asistan",
  "chat.toolCall.session.role.system": "Sistem",
  "chat.toolCall.session.role.tool": "Araç",
  "common.gotIt": "Anladım",
  "common.hoursAgo": "{count} saat önce",
  "common.justNow": "Az önce",
  "common.minutesAgo": "{count} dk önce",
  "common.saveChanges": "Değişiklikleri kaydet",
  "common.yesterday": "Dün",
  "composer.inputPrediction.acceptHint": "Kabul etmek için Tab'a basın",
  "conversationShare.disclosure.scope.generated": "Oluşturulan içerik: görev sırasında oluşturulan dosyalar, görseller ve yapıtlar",
  "conversationShare.disclosure.scope.tools": "Araç çağrıları ve sonuçları",
  "directoryBrowser.errorUnavailable": "Bu dizin kullanılamıyor.",
  "directoryBrowser.opening": "Açılıyor…",
  "git.branchComparison.noCommonHistory.helpBody": "Geçerli dalın {upstream} ile ortak bir temel commit'i yok, bu nedenle Git karşılaştırma hesaplayamıyor.",
  "imageEditor.arrow": "Ok",
  "imageEditor.ellipse": "Elips",
  "imageEditor.pen": "Kalem",
  "imageEditor.rectangle": "Dikdörtgen",
  "imageEditor.select": "Seç",
  "imageEditor.text": "Metin",
  "onboarding.stepDescription.agentsFile": "Geçirilecek AGENTS.md yönergelerini inceleyin ve seçin.",
  "preview.image.actionFailed": "Bu işlem tamamlanamadı. Tekrar deneyin.",
  "preview.image.saveAndChooseApp": "Kaydet ve uygulama seç",
  "preview.image.saveAndOpen": "Kaydet ve aç",
  "resourceManager.storage.confirmDescription.config": "Bunlar ayarlar, kimlik bilgileri, anılar ve çalışma alanı dosyalarını içerir; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.devTraces": "Bunlar geliştirme protokolü yakalamaları ve kullanımdan kaldırılmış tanılama verileridir; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.exports": "Bunlar dışa aktarılmış günlük paketleri ve geri bildirim ekleridir; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.logs": "Bunlar uygulama ve ajan günlükleri ile çökme raporlarıdır; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.modelTrajectory": "Bunlar yörünge görüntüleyicisinin kullandığı tam model istek ve yanıt kayıtlarıdır; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.other": "Bunlar sınıflandırılmamış dosyalar ve veri dizini değiştirildikten sonra kalan eski kopyalardır; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.runtimes": "Bunlar paketlenmiş ajan çalışma zamanları, Computer Use bileşenleri ve eklentilerdir; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.sessionStore": "Bunlar görev dizini, oturum anlık görüntüleri ve kontrol noktalarıdır; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.subagentTranscripts": "Bunlar alt ajan çalışmalarının tam konuşma kayıtlarıdır; silinmeleri geri alınamaz.",
  "resourceManager.storage.confirmDescription.toolOutputs": "Bunlar arşivlenmiş araç sonuçları, komut çıktıları, görsel önbellekleri ve geçici dosyalardır; silinmeleri geri alınamaz.",
  "settings.evolution.evidence": "Kanıt",
  "settings.machine.unknownRemote": "Bilinmeyen cihaz",
  "settings.mcp.failureAdvice.coding_plan_required": "Bu hesap için bir Coding Plan satın alın veya yapılandırın, ardından durumu yenileyin.",
  "settings.mcp.failureAdvice.not_authenticated": "Quin Work'te oturum açın, ardından durumu yenileyin.",
  "settings.mcp.failureAdvice.official_origin_untrusted": "MCP sunucu URL'sini kontrol edin. Güvenilir bir resmi adres kullanın veya sunucu yapılandırmasını güncelleyin, ardından durumu yenileyin.",
  "settings.mcpServers.import.mode.copy": "Kopyala",
  "settings.mcpServers.import.mode.copy.description": "MCP sunucu tanımını Quin Work'e kopyalayın. Harici ajan yapılandırmasındaki sonraki değişiklikler otomatik olarak eşitlenmez.",
  "settings.mcpServers.import.mode.symlink": "Sembolik bağlantı",
  "settings.mcpServers.import.mode.symlink.description": "Harici ajan yapılandırmasına bir dizin bağlantısı oluşturun. Quin Work sonraki kaynak değişikliklerini izler, ancak MCP sunucusu o kaynak yolunun kullanılabilir kalmasına bağlıdır.",
  "settings.mcpServers.import.modeHelp": "İçe aktarma modu yardımı",
  "settings.mcpServers.import.modeLabel": "İçe aktarma modu",
  "settings.mcpServers.import.skipReason.targetExists": "Hedef zaten var",
  "settings.modelProvider.modelMetadata.invalid.inputFormat": "Metin girişi gerekli",
  "settings.scope.deviceConnecting": "{device} cihazına bağlanılıyor…",
  "settings.scope.deviceOffline": "{device} çevrimdışı",
  "settings.scope.localDevice": "Bu bilgisayar",
  "sourceServer.restartCompletedToast": "{source} yeniden başlatıldı ve yeniden bağlandı.",
  "sourceServer.restartFailedToast": "{source} yeniden başlatılamadı. Uzak cihazlar altındaki günlüğü inceleyip tekrar deneyin.",
  "sourceServer.stopCompletedToast": "{source} durduruldu.",
  "sourceServer.stopFailedToast": "{source} durdurulamadı. Uzak cihazlar altındaki günlüğü inceleyip tekrar deneyin.",
  "sourceServer.reinstallCompletedToast": "{source} yeniden yüklendi ve yeniden bağlandı.",
  "sourceServer.reinstallFailedToast": "{source} yeniden yüklenemedi. Uzak cihazlar altındaki günlüğü inceleyip tekrar deneyin.",
  "ssh.validation.hostRequired": "Ana makine gerekli",
  "ssh.validation.port": "Bağlantı noktası 1 ile 65535 arasında olmalıdır",
  "ssh.validation.usernameRequired": "Kullanıcı adı gerekli",
  "taskList.managedWorktreeLabel": "Yönetilen çalışma ağacı",
  "webRemoteControl.switchDevice": "Cihazı değiştir",
  "webRemoteControl.unnamedDevice": "Adsız cihaz",
  "workspaceSidebar.manageDevice": "Cihazı yönet",
  "workspaceSidebar.openProjectHint": "Bu cihazda çalışmaya başlamak için bir proje açın.",
  "workspaceSidebar.reconnectProjectHint": "Bu cihazdaki projeleri açmak için yeniden bağlanın.",
  "workspaceSidebar.recoveringAutomaticAttempt": "Otomatik olarak yeniden bağlanılıyor ({attempt}/{limit})",
};

export default trTR;
