/** hi-IN translations（上游共享键 + Quin 自研键全量译文；待译基线已清空，缺键仍按 en-US 回落） */
const hiIN: Record<string, string> = {
  // 设置页：启动器 / 截图 / OCR / 录屏。
  "settings.launcher.title": "लॉन्चर",
  "settings.launcher.enabled": "लॉन्चर वैश्विक हॉटकी सक्षम करें",
  "settings.launcher.enabledHint": "बंद करने पर समन शॉर्टकट काम नहीं करेगा; कैप्सूल के अंदर डिक्टेशन और कैप्चर अभी भी उपलब्ध रहेंगे।",
  "settings.launcher.hotkeyUnavailable.accessibility": "शॉर्टकट सक्रिय नहीं: Quin Work के लिए Accessibility अनुमति चालू करें",
  "settings.launcher.hotkeyUnavailable.other": "शॉर्टकट पंजीकृत नहीं हो सका; यह किसी अन्य ऐप द्वारा उपयोग में हो सकता है",
  "settings.launcher.hotkeyUnavailable.openSettings": "सिस्टम सेटिंग खोलें",
  "settings.launcher.hotkeyUnavailable.retry": "फिर से जांचें",
  "settings.launcher.hotkeyUnavailable.tapOnly": "यहाँ दबाकर रखने पर डिक्टेशन उपलब्ध नहीं है; यह शॉर्टकट केवल टैप से बुलाने का समर्थन करता है",
  "settings.launcher.shortcut": "समन शॉर्टकट",
  "settings.launcher.shortcutHint": "खाली छोड़ने पर ग्लोबल हॉटकी पंजीकृत नहीं होगी। डिफ़ॉल्ट: {default}।",
  "settings.launcher.sound": "सूचना ध्वनियाँ",
  "settings.launcher.soundHint": "कार्य पूरा होने, कॉपी सफल होने, स्क्रीनशॉट शटर, डिक्टेशन और रिकॉर्डिंग शुरू/बंद होने पर मौलिक ध्वनियाँ बजाएँ।",
  "settings.launcher.captureNote": "खींचकर कैप्चर",
  "settings.launcher.captureNoteHint": "लॉन्चर में कैमरा बटन पर क्लिक करें या खींचकर क्षेत्र चुनें, स्क्रीनशॉट कैप्चर करके संलग्नक के रूप में जोड़ें।",
  "settings.launcher.captureNoteValue": "अंतर्निहित",
  "settings.screenshot.title": "स्क्रीनशॉट",
  "settings.screenshot.enabled": "स्वतंत्र स्क्रीनशॉट टूल सक्षम करें",
  "settings.screenshot.enabledHint": "बंद करने पर स्वतंत्र स्क्रीनशॉट शॉर्टकट मुक्त होगा; लॉन्चर में खींचकर कैप्चर प्रभावित नहीं होगा।",
  "settings.screenshot.shortcut": "स्क्रीनशॉट शॉर्टकट",
  "settings.screenshot.shortcutHint": "खाली छोड़ने पर स्वतंत्र स्क्रीनशॉट हॉटकी पंजीकृत नहीं होगी; डिफ़ॉल्ट F1।",
  "settings.screenshot.delay": "विलंबित स्क्रीनशॉट (सेकंड)",
  "settings.screenshot.delayHint": "स्वतंत्र स्क्रीनशॉट शुरू करने पर स्क्रीन फ़्रीज़ करने से पहले उलटी गिनती; 0 का अर्थ तुरंत स्क्रीनशॉट।",
  "settings.screenshot.saveDir": "सहेजने का फ़ोल्डर",
  "settings.screenshot.saveDirHint": "खाली छोड़ने पर सिस्टम की Pictures फ़ोल्डर में सहेजा जाएगा।",
  "settings.screenshot.saveDirPlaceholder": "सिस्टम Pictures फ़ोल्डर",
  "settings.screenshot.template": "फ़ाइल नाम टेम्पलेट",
  "settings.screenshot.templateHint": "YYYY, MM, DD, HH, mm, ss प्लेसहोल्डर समर्थित हैं।",
  "settings.screenshot.format": "छवि प्रारूप",
  "settings.screenshot.formatHint": "WebP एन्कोडर अभी उपलब्ध नहीं है; वर्तमान में केवल PNG और JPEG सहेजे जा सकते हैं।",
  "settings.screenshot.formatWebpUnavailable": "WebP (एन्कोडर अभी उपलब्ध नहीं)",
  "settings.screenshot.format.png": "PNG",
  "settings.screenshot.format.jpeg": "JPEG",
  "settings.screenshot.quality": "छवि गुणवत्ता",
  "settings.screenshot.qualityValue": "गुणवत्ता {value}",
  "settings.screenshot.afterCopy": "कॉपी के बाद की कार्रवाई",
  "settings.screenshot.afterCopyHint": "स्वतंत्र स्क्रीनशॉट कॉपी होने के बाद डिफ़ॉल्ट व्यवहार।",
  "settings.screenshot.afterCopy.exit": "कॉपी करें और बाहर निकलें",
  "settings.screenshot.afterCopy.pin": "कॉपी करें और पिन करें",
  "settings.screenshot.afterCopy.save": "कॉपी करें और सहेजें",
  "settings.screenshot.afterCopy.silent": "कॉपी करें और चुपचाप बाहर निकलें",
  "settings.screenshot.afterCopy.launcher": "कॉपी करें और लॉन्चर खोलें",
  "settings.screenshot.scrollInterval": "स्क्रॉल स्क्रीनशॉट अंतराल (मि.से.)",
  "settings.screenshot.scrollIntervalHint": "स्क्रॉल और कैप्चर के बीच का अंतराल, 20–2000 मि.से.।",
  "settings.screenshot.scrollIncludeToolbar": "स्क्रॉल स्क्रीनशॉट में टूलबार शामिल करें",
  "settings.screenshot.scrollIncludeToolbarHint": "डिफ़ॉल्ट रूप से स्क्रीनशॉट टूलबार लंबी छवि में नहीं आता।",
  "settings.screenshot.historyMaxItems": "इतिहास में अधिकतम आइटम",
  "settings.screenshot.historyMaxDays": "इतिहास में अधिकतम दिन",
  "settings.screenshot.scrollNote": "स्क्रॉल स्क्रीनशॉट",
  "settings.screenshot.scrollNoteHint": "स्क्रॉल स्क्रीनशॉट के लिए प्लेटफ़ॉर्म के स्क्रॉल इंजेक्शन की आवश्यकता है; वर्तमान संस्करण स्पष्ट रूप से सूचित करता है कि यह अभी समर्थित नहीं है।",
  "settings.screenshot.scrollNoteValue": "अभी उपलब्ध नहीं",
  "settings.ocr.title": "OCR",
  "settings.ocr.mode": "पहचान मोड",
  "settings.ocr.modeHint": "डिफ़ॉल्ट रूप से स्थानीय ऑफ़लाइन पहचान; रिमोट चुनने पर केवल चयनित क्षेत्र का PNG आपके द्वारा कॉन्फ़िगर किए गए विज़न मॉडल पर भेजा जाएगा।",
  "settings.ocr.mode.local": "स्थानीय ऑफ़लाइन",
  "settings.ocr.mode.remote": "रिमोट मॉडल",
  "settings.ocr.localNote": "स्थानीय ऑफ़लाइन मोड",
  "settings.ocr.localNoteHint": "Windows पर सिस्टम OCR और macOS पर Vision का उपयोग होता है; क्षमता उपलब्ध न होने पर पठनीय संदेश दिया जाता है।",
  "settings.ocr.localNoteValue": "ऑफ़लाइन",
  "settings.ocr.remoteBaseUrl": "रिमोट API पता",
  "settings.ocr.remoteBaseUrlHint": "OpenAI-संगत विज़न मॉडल API का मूल पता भरें (जैसे Doubao / DeepSeek का /api/v3 या /v1)।",
  "settings.ocr.remoteModel": "रिमोट मॉडल नाम",
  "settings.ocr.remoteModelHint": "छवि इनपुट समर्थित मल्टीमॉडल मॉडल चुनें; विवरण के लिए विक्रेता की आधिकारिक जानकारी देखें।",
  "settings.ocr.remoteModelPlaceholder": "जैसे doubao-1-5-vision-pro या deepseek-vl",
  "settings.ocr.apiKey": "API कुंजी",
  "settings.ocr.apiKeyHint": "कुंजी सिस्टम की एन्क्रिप्टेड क्रेडेंशियल सेवा में सहेजी जाती है, setting.json में नहीं लिखी जाती।",
  "settings.ocr.apiKeySavedHint": "कुंजी सहेजी गई है; बदलने के लिए नई कुंजी फिर से दर्ज करें।",
  "settings.ocr.apiKeyPlaceholder": "नई कुंजी दर्ज करें",
  "settings.ocr.saveApiKey": "कुंजी सहेजें",
  "settings.ocr.apiKeySaved": "रिमोट OCR कुंजी सहेजी गई",
  "settings.ocr.language": "पहचान भाषा संकेत",
  "settings.ocr.languageHint": "वैकल्पिक, जैसे zh-Hans / en-US; खाली छोड़ने पर स्वतः पहचान होगी।",
  "settings.ocr.copyResult": "OCR के बाद पाठ कॉपी करें",
  "settings.ocr.copyResultHint": "पहचाने गए पाठ को स्वतः क्लिपबोर्ड पर कॉपी करें।",
  "settings.recording.title": "स्क्रीन रिकॉर्डिंग",
  "settings.recording.enabled": "स्क्रीन रिकॉर्डिंग सक्षम करें",
  "settings.recording.enabledHint": "बंद करने पर स्क्रीन रिकॉर्डिंग हॉटकी और प्रवेश बिंदु मुक्त हो जाएँगे।",
  "settings.recording.shortcut": "स्क्रीन रिकॉर्डिंग शॉर्टकट",
  "settings.recording.shortcutHint": "खाली छोड़ने पर ग्लोबल स्क्रीन रिकॉर्डिंग हॉटकी पंजीकृत नहीं होगी।",
  "settings.recording.regionMode": "डिफ़ॉल्ट रिकॉर्डिंग क्षेत्र",
  "settings.recording.regionMode.region": "क्षेत्र",
  "settings.recording.regionMode.display": "वर्तमान डिस्प्ले",
  "settings.recording.regionMode.window": "विंडो",
  "settings.recording.systemAudio": "सिस्टम ऑडियो",
  "settings.recording.systemAudioHint": "सिस्टम की ध्वनि रिकॉर्ड करें (Windows में नेटिव लूपबैक; macOS 14.2+ में स्क्रीन रिकॉर्डिंग अनुमति आवश्यक)।",
  "settings.recording.microphone": "माइक्रोफ़ोन",
  "settings.recording.microphoneHint": "माइक्रोफ़ोन को भी रिकॉर्ड कर सिस्टम ऑडियो के साथ मिलाएँ।",
  "settings.recording.frameRate": "फ़्रेम दर",
  "settings.recording.resolution": "रिज़ॉल्यूशन",
  "settings.recording.resolution.720p": "720p",
  "settings.recording.resolution.1080p": "1080p",
  "settings.recording.resolution.native": "मूल रिज़ॉल्यूशन",
  "settings.recording.format": "निर्यात प्रारूप",
  "settings.recording.formatHint": "WebM और MP4 सीधे रिकॉर्ड होते हैं; GIF/APNG/WebP रिकॉर्डिंग के बाद फ्रेम-दर-फ्रेम ट्रांसकोड होते हैं (अधिकतम 300 फ्रेम, 12 fps)।",
  "settings.recording.format.webm": "WebM (VP9/VP8 + Opus)",
  "settings.recording.formatUnavailable": "{format} (एन्कोडर अभी उपलब्ध नहीं)",
  "settings.recording.quality": "गुणवत्ता",
  "settings.recording.qualityValue": "गुणवत्ता {value}",
  "settings.recording.countdown": "रिकॉर्डिंग उलटी गिनती (सेकंड)",
  "settings.recording.countdownHint": "सीमा 0–60; 0 का अर्थ तुरंत रिकॉर्डिंग शुरू।",
  "settings.recording.saveDir": "सहेजने का फ़ोल्डर",
  "settings.recording.saveDirPlaceholder": "सिस्टम Videos फ़ोल्डर",
  "settings.recording.template": "फ़ाइल नाम टेम्पलेट",
  "settings.recording.showCursor": "माउस कर्सर रिकॉर्ड करें",
  "settings.recording.formatNote": "निर्यात एन्कोडर",
  "settings.recording.formatNoteHint": "सभी फ़ॉर्मैट उपलब्ध हैं; MP4 Chromium के H.264 समर्थन पर निर्भर करता है और उपलब्ध न होने पर स्पष्ट त्रुटि दिखाता है।",
  "settings.recording.formatNoteValue": "WebM / MP4 / GIF / APNG / WebP",
  // 桌面启动器 / 截图 / 录屏（独立窗口）。
  "launcher.placeholder": "Quin Work को बताइए कि आप क्या करना चाहते हैं…",
  "launcher.dictating": "सुन रहा है…",
  "launcher.send": "भेजें",
  "launcher.attach": "संलग्नक जोड़ें",
  "launcher.screenshot": "स्क्रीनशॉट",
  "launcher.dictationStart": "डिक्टेशन शुरू करें",
  "launcher.dictationStop": "डिक्टेशन रोकें",
  "launcher.selectProject": "प्रोजेक्ट चुनें",
  "launcher.projectPickerTitle": "प्रोजेक्ट चुनें",
  "launcher.noProject": "कोई प्रोजेक्ट उपलब्ध नहीं",
  "launcher.noProjectHint": "कृपया पहले मुख्य विंडो में कोई प्रोजेक्ट खोलें, फिर कार्य सबमिट करने के लिए लॉन्चर पर लौटें।",
  "launcher.removeAttachment": "संलग्नक हटाएँ",
  "launcher.needContent": "कृपया सामग्री दर्ज करें या संलग्नक जोड़ें",
  "launcher.needPromptText": "कृपया कार्य विवरण जोड़ें",
  "launcher.needProject": "कृपया पहले प्रोजेक्ट चुनें",
  "launcher.pickFileFailed": "फ़ाइल चुनने में विफल",
  "launcher.toast.submitFailed": "सबमिट करने में विफल, कृपया पुनः प्रयास करें",
  "launcher.dictation.failed": "डिक्टेशन विफल, कृपया पुनः प्रयास करें",
  "launcher.dictation.micError": "माइक्रोफ़ोन तक नहीं पहुँच सकते, कृपया सिस्टम अनुमतियाँ जाँचें",
  "launcher.mini.title": "Quin ने काम शुरू कर दिया",
  "launcher.mini.viewTask": "कार्य देखें →",
  "launcher.onboarding.badge": "पहली बार उपयोग",
  "launcher.onboarding.title": "Quin Work लॉन्चर में आपका स्वागत है",
  "launcher.onboarding.body": "प्रोजेक्ट चुनें और कार्य लिखें; बोलने के लिए हॉटकी दबाकर रखें, स्क्रीनशॉट के लिए खींचें।",
  "launcher.onboarding.tipSubmit": "कार्य लिखकर Enter दबाएँ, ताकि वह कार्य सूची में जुड़ जाए",
  "launcher.onboarding.tipDictation": "वॉइस डिक्टेशन शुरू करने के लिए हॉटकी 0.4 सेकंड से अधिक दबाकर रखें",
  "launcher.onboarding.tipCapture": "स्क्रीनशॉट बटन पर क्लिक करें या इस विंडो में खींचकर क्षेत्र चुनें",
  "launcher.onboarding.shortcutHint": "कभी भी {shortcut} दबाकर बुलाएँ",
  "launcher.onboarding.start": "शुरू करें",
  "launcher.capture.freezeFailed": "स्क्रीन कैप्चर नहीं हो सका",
  "launcher.capture.countdownHint": "स्क्रीनशॉट शुरू होने वाला है",
  "launcher.capture.dragHint": "स्क्रीनशॉट क्षेत्र चुनने के लिए खींचें · बाहर निकलने के लिए Esc",
  "launcher.capture.magnifierHint": "Shift से RGB/HEX बदलें · Ctrl+C से रंग मान कॉपी करें",
  "launcher.capture.colorCopied": "रंग कॉपी हुआ {color}",
  "launcher.capture.tool.select": "चुनें / खिसकाएँ",
  "launcher.capture.tool.rect": "आयत",
  "launcher.capture.tool.ellipse": "दीर्घवृत्त",
  "launcher.capture.tool.arrow": "तीर",
  "launcher.capture.tool.line": "सीधी रेखा",
  "launcher.capture.tool.pen": "पेन",
  "launcher.capture.tool.highlight": "हाइलाइट",
  "launcher.capture.tool.mosaic": "मोज़ेक",
  "launcher.capture.tool.text": "टेक्स्ट",
  "launcher.capture.tool.number": "क्रमांक",
  "launcher.capture.tool.eraser": "इरेज़र",
  "launcher.capture.strokeWidth": "रेखा मोटाई {width}",
  "launcher.capture.undo": "पूर्ववत करें",
  "launcher.capture.redo": "फिर से करें",
  "launcher.capture.copy": "कॉपी करें",
  "launcher.capture.saveAs": "इस रूप में सहेजें",
  "launcher.capture.download": "डाउनलोड करें",
  "launcher.capture.pin": "पिन करें",
  "launcher.capture.ocr": "टेक्स्ट निकालें",
  "launcher.capture.scroll": "स्क्रॉल स्क्रीनशॉट",
  "launcher.capture.scrollUnsupported": "वर्तमान प्लेटफ़ॉर्म पर स्क्रॉल स्क्रीनशॉट अभी समर्थित नहीं है",
  "launcher.capture.textPlaceholder": "टेक्स्ट लिखें, पुष्टि के लिए Enter दबाएँ",
  "launcher.capture.ocrResult": "पहचान परिणाम",
  "launcher.capture.ocrLoading": "टेक्स्ट पहचाना जा रहा है…",
  "launcher.capture.ocrRetry": "पुनः प्रयास करें",
  "launcher.capture.ocrEmpty": "(कोई टेक्स्ट नहीं पहचाना गया)",
  "launcher.capture.ocrFailed": "टेक्स्ट पहचान विफल",
  "launcher.capture.ocrCopied": "पहचाना गया टेक्स्ट कॉपी हुआ",
  "launcher.capture.copyFailed": "कॉपी विफल",
  "launcher.capture.copiedToLauncher": "कॉपी करके संलग्नक के रूप में जोड़ा गया",
  "launcher.capture.copied": "क्लिपबोर्ड पर कॉपी किया गया",
  "launcher.capture.pinFailed": "पिन करने में विफल",
  "launcher.capture.saved": "सहेजा गया",
  "launcher.capture.saveFailed": "सहेजने में विफल",
  "launcher.capture.pinned": "स्क्रीन पर पिन कर दिया गया",
  "launcher.ocr.modeLocal": "स्थानीय",
  "launcher.ocr.modeRemote": "रिमोट",
  "recording.countdown": "उलटी गिनती",
  "recording.pause": "विराम",
  "recording.resume": "फिर शुरू करें",
  "recording.stop": "रोकें",
  "recording.cancel": "रद्द करें",
  "recording.exporting": "वीडियो निर्यात हो रहा है…",
  "recording.saved": "स्क्रीन रिकॉर्डिंग सहेजी गई",
  "recording.savedTo": "{path} में सहेजा गया",
  "recording.idle": "रिकॉर्डिंग के लिए तैयार",
  "recording.startFailed": "रिकॉर्डिंग शुरू नहीं हो सकी: {error}",
  "recording.micError": "माइक्रोफ़ोन तक नहीं पहुँच सकते",
  "recording.emptyRecording": "कोई फ़्रेम रिकॉर्ड नहीं हुआ",
  "recording.saveFailed": "रिकॉर्डिंग सहेजने में विफल",
  "app.currentTheme": "मौजूदा थीम: {theme}",
  "app.login": "कनेक्ट करें",
  "app.logout": "डिस्कनेक्ट करें",
  "app.selectFile": "शुरू करने के लिए कोई फ़ाइल चुनें",
  "app.workspace": "वर्कस्पेस",
  "appError.description":
    "पेज की गड़बड़ी को संभाल लिया गया है, इसलिए ऐप की स्क्रीन खाली नहीं होगी। पहले फिर से कोशिश करें। समस्या बनी रहे तो ऐप रीलोड करें।",
  "appError.details": "कंपोनेंट स्टैक देखें",
  "appError.hint":
    "समस्या की जाँच के लिए डायग्नोस्टिक विवरण दर्ज कर लिए गए हैं।",
  "appError.reload": "ऐप रीलोड करें",
  "appError.restart": "ऐप रीस्टार्ट करें",
  "appError.restartHint":
    "रीस्टार्ट करने पर ऐप की सभी विंडो बंद हो जाएँगी। बिना सहेजे बदलाव खो सकते हैं।",
  "appError.retry": "फिर कोशिश करें",
  "appError.sectionDescription":
    "गड़बड़ी इसी हिस्से तक सीमित है, इसलिए बाकी ऐप काम करता रहेगा। पहले इस हिस्से में फिर से कोशिश करें। समस्या बनी रहे तो ऐप रीलोड करें।",
  "appError.sectionHint":
    "समस्या की जाँच के लिए डायग्नोस्टिक विवरण दर्ज कर लिए गए हैं।",
  "appError.sectionRetry": "इस हिस्से में फिर कोशिश करें",
  "appError.sectionTitle": "इस हिस्से में समस्या आई",
  "appError.title": "ऐप में समस्या आई",
  "appError.unknown": "अज्ञात त्रुटि",
  "appHeader.copyClaudeJsonlPath": "JSONL पाथ कॉपी करें",
  "appHeader.copyLogPath": "लॉग का पाथ कॉपी करें",
  "appHeader.copyPath": "पाथ कॉपी करें",
  "appHeader.copySessionId": "सेशन ID कॉपी करें",
  "appHeader.copyTaskPath": "टास्क का पाथ कॉपी करें",
  "appHeader.editorName.explorer": "फ़ाइल एक्सप्लोरर",
  "appHeader.goToProviderConfig": "कॉन्फ़िगरेशन पर जाएँ",
  "appHeader.goToProviderConfigPrefix": "खोलें:",
  "appHeader.goToProviderConfigSuffix": "कॉन्फ़िगरेशन",
  "appHeader.openInEditor": "{editor} में खोलें",
  "appHeader.openInFileExplorer": "File Explorer में खोलें",
  "appHeader.openInFileManager": "फ़ाइल मैनेजर में खोलें",
  "appHeader.openInFileManagerFailed":
    "सिस्टम के फ़ाइल मैनेजर में नहीं खोला जा सका",
  "appHeader.openInFinder": "Finder में खोलें",
  "appHeader.openProviderConfigInEditorFailed":
    "{editor} में प्रोवाइडर का कॉन्फ़िगरेशन नहीं खुल सका",
  "appHeader.openProviderConfigWithEditorMiddle": "में खोलें:",
  "appHeader.openProviderConfigWithEditorPrefix": "एडिटर",
  "appHeader.openProviderConfigWithEditorSuffix": "कॉन्फ़िगरेशन फ़ाइल",
  "appHeader.reloadSession": "सेशन रीलोड करें",
  "appHeader.reloadSessionFailed": "सेशन रीलोड नहीं हो सका",
  "appHeader.reloadSessionSuccess": "सेशन रीलोड हो गया",
  "appHeader.selectOpenApp": "ऐप चुनें",
  "appHeader.workspaceSessionActionLoading": "सेशन के बदलाव लागू हो रहे हैं...",
  "archives.allProjects": "सभी प्रोजेक्ट",
  "archives.cannotDelete": "अभी हटाए नहीं जा सकते",
  "archives.checking": "जाँच हो रही है...",
  "archives.checkingDescription":
    "इस जाँच के दौरान कुछ भी नहीं हटाया जाएगा। आगे की जाँच रोकने के लिए आप इसे कभी भी रद्द कर सकते हैं।",
  "archives.checkingProgress": "सेशन की जाँच हो रही है: {completed}/{total}...",
  "archives.clearSearch": "खोज साफ़ करें",
  "archives.count": "{count} सेशन",
  "archives.delete": "हमेशा के लिए हटाएँ",
  "archives.deleteAll": "सभी हमेशा के लिए हटाएँ",
  "archives.deleteCount": "{count} सेशन हमेशा के लिए हटाएँ",
  "archives.deleteDescription":
    "सेशन के रिकॉर्ड इस डिवाइस या उनके रिमोट होस्ट से हमेशा के लिए हटा दिए जाएँगे। आप उन्हें ऐप में बहाल नहीं कर पाएँगे। नीचे देखें कि क्या हटाया जाएगा।",
  "archives.deleteFiltered": "फ़िल्टर किए गए नतीजे हमेशा के लिए हटाएँ",
  "archives.deleteItem":
    "“{title}”: बातचीत, इसके {children} चाइल्ड सेशन, इनपुट का इतिहास और इंडेक्स, निजी अटैचमेंट या रन रिकॉर्ड की {files} फ़ाइलें",
  "archives.deleteTask": "“{title}” हमेशा के लिए हटाएँ",
  "archives.deleteTitle": "आर्काइव किए गए {count} सेशन हमेशा के लिए हटाएँ?",
  "archives.deletedResult":
    "“{title}” हमेशा के लिए हटा दिया गया। जिन {count} अटैचमेंट का अब भी इस्तेमाल हो रहा है, उन्हें रखा गया है।",
  "archives.empty": "आर्काइव में कोई सेशन नहीं है",
  "archives.groupActions": "{name} के लिए आर्काइव कार्रवाइयाँ",
  "archives.incomplete":
    "हटाने की कार्रवाई पूरी होने की पुष्टि नहीं हुई है। फिर कोशिश करें। हटाई गई सामग्री वापस नहीं लाई जा सकती।",
  "archives.keepAttachment":
    "अटैचमेंट {name}: {referrers} में इसका संदर्भ है, इसलिए फ़ाइल रखी जाएगी",
  "archives.keepExternal":
    "वर्कस्पेस की फ़ाइलें, Git/worktree, डायरेक्टरी स्तर की मेमोरी और चेकपॉइंट, एक्सपोर्ट, बैकअप और ऐप लॉग नहीं हटाए जाएँगे।",
  "archives.keepShares":
    "प्रकाशित शेयर लिंक और शेयर की गई कॉपियाँ बिना किसी बदलाव के उपलब्ध रहेंगी।",
  "archives.loadFailed": "आर्काइव किए गए सेशन लोड नहीं हो सके",
  "archives.loading": "आर्काइव किए गए सेशन लोड हो रहे हैं...",
  "archives.localDevice": "यह डिवाइस",
  "archives.nav": "आर्काइव प्रबंधन",
  "archives.noResults": "आर्काइव में कोई मेल खाता सेशन नहीं मिला",
  "archives.none": "कोई नहीं",
  "archives.previousReference": "पहले पुष्टि की गई बातचीत",
  "archives.projectLabel": "प्रोजेक्ट",
  "archives.reason.changed":
    "हटाई जाने वाली सामग्री बदल गई है। फिर से जाँचें और पुष्टि करें।",
  "archives.reason.in-use":
    "कोई दूसरी प्रोसेस इस सेशन का इस्तेमाल कर रही है। वहाँ सेशन बंद करें और फिर कोशिश करें।",
  "archives.reason.not-archived":
    "यह सेशन अब आर्काइव में नहीं है। कुछ भी नहीं हटाया गया।",
  "archives.reason.not-found":
    "सेशन का मूल डेटा नहीं मिला। कुछ भी नहीं हटाया गया।",
  "archives.reason.running":
    "काम या कतार में मौजूद इनपुट अभी लंबित है। पहले टास्क रोकें और कतार में मौजूद इनपुट का निपटारा करें।",
  "archives.reason.unavailable":
    "सुरक्षित रूप से जाँचा या हटाया नहीं जा सकता। होस्ट उपलब्ध नहीं है, उसका वर्शन समर्थित नहीं है या डेटा पढ़ा नहीं जा सका। समस्या ठीक करें और फिर कोशिश करें।",
  "archives.removed": "हटाया गया",
  "archives.removedProject": "हटाया गया प्रोजेक्ट",
  "archives.result": "सफल: {succeeded}, विफल: {failed}, छोड़े गए: {skipped}",
  "archives.retry": "फिर कोशिश करें",
  "archives.search": "आर्काइव किए गए सेशन खोजें",
  "archives.showMore": "और दिखाएँ",
  "archives.sort.created": "बनाए जाने का समय",
  "archives.sort.updated": "अपडेट का समय",
  "archives.sortLabel": "क्रम का आधार",
  "archives.title": "आर्काइव किए गए सेशन",
  "archives.unarchive": "आर्काइव से निकालें",
  "archives.unarchiveAll": "सभी को आर्काइव से निकालें",
  "archives.unclassified": "बिना श्रेणी के",
  "archives.willDelete": "हटा दिए जाएँगे",
  "archives.willKeep": "रखे जाएँगे",
  "archives.working": "प्रोसेस हो रहा है...",
  "artifact.html.frameTitle": "HTML आर्टिफ़ैक्ट पूर्वावलोकन (सैंडबॉक्स में)",
  "artifact.html.showPreview": "पूर्वावलोकन",
  "artifact.html.showSource": "स्रोत",
  "audit.class.bot_approval": "बॉट स्वीकृति",
  "audit.class.bot_turn": "बॉट चक्र",
  "audit.class.credential": "क्रेडेंशियल",
  "audit.class.destructive_tool": "विनाशकारी टूल",
  "audit.class.login": "साइन-इन",
  "audit.class.member_change": "सदस्यता परिवर्तन",
  "audit.class.permission_grant": "अनुमति प्रदान",
  "audit.class.sandbox_denial": "सैंडबॉक्स अस्वीकृति",
  "audit.class.share": "साझाकरण",
  "audit.empty":
    "अभी कोई ऑडिट घटना नहीं। साइन-इन, अनुमति प्रदान, विनाशकारी टूल रन, साझाकरण और सदस्यता परिवर्तन यहाँ दिखेंगे।",
  "audit.emptyForFilter": "इस वर्ग की अभी कोई घटना नहीं।",
  "audit.filter.all": "सभी वर्ग",
  "audit.filter.class": "घटना वर्ग",
  "audit.outcome.allowed": "अनुमत",
  "audit.outcome.cancelled": "रद्द",
  "audit.outcome.denied": "अस्वीकृत",
  "audit.outcome.failed": "विफल",
  "audit.outcome.succeeded": "सफल",
  "audit.readFailed":
    "ऑडिट लॉग पढ़ा नहीं जा सका। फ़ाइल लॉक या खराब हो सकती है — ऑडिट ट्रेल के अंतराल कभी चुपचाप नहीं छोड़े जाते, इसलिए ऑडिट फ़ाइल जाँचें।",
  "audit.refresh": "रिफ़्रेश",
  "audit.title": "ऑडिट",
  "audit.unsupported":
    "इस कनेक्शन पर ऑडिट रिकॉर्ड उपलब्ध नहीं हैं। ऑडिट लॉग केवल इस मशीन या स्व-होस्टेड इंस्टेंस पर रखा जाता है।",
  "automations.breadcrumbLabel": "ऑटोमेशन का पाथ",
  "automations.chatCreated.defaultTitle": "शेड्यूल किया गया टास्क",
  "automations.chatCreated.open": "शेड्यूल किए गए टास्क देखें",
  "automations.chatCreated.scheduleFallback": "बनाया गया",
  "automations.create": "बनाएँ",
  "automations.createManually": "शेड्यूल्ड टास्क बनाएँ",
  "automations.createViaChat": "चैट में बनाएँ",
  "automations.createViaChat.prompt":
    "हर सोमवार से शुक्रवार सुबह 9 बजे इस प्रोजेक्ट के कोड में हुए बदलावों और आगे किए जाने वाले कामों का सारांश दें।",
  "automations.createdLabel": "टास्क बनाया गया",
  "automations.customRepeat.byDate": "तारीख के अनुसार",
  "automations.customRepeat.byWeekday": "हफ़्ते के दिन के अनुसार",
  "automations.customRepeat.compactFrequency": "हर {interval} {unit}",
  "automations.customRepeat.days": "दिन",
  "automations.customRepeat.ends": "कब समाप्त हो",
  "automations.customRepeat.endsOption": "तय तारीख को",
  "automations.customRepeat.every": "हर {interval}",
  "automations.customRepeat.frequency": "कितनी बार दोहराएँ",
  "automations.customRepeat.hours": "घंटे",
  "automations.customRepeat.minutes": "मिनट",
  "automations.customRepeat.monthLabel": "{month}/{year}",
  "automations.customRepeat.neverEnds": "कभी समाप्त न हो",
  "automations.customRepeat.nextMonth": "अगला महीना",
  "automations.customRepeat.previousMonth": "पिछला महीना",
  "automations.customRepeat.rule": "दोहराने का नियम",
  "automations.customRepeat.title": "दोहराव सेट करें",
  "automations.customRepeat.unit.day": "दिन",
  "automations.customRepeat.unit.hour": "घंटे",
  "automations.customRepeat.unit.minute": "मिनट",
  "automations.customRepeat.unit.month": "महीने",
  "automations.customRepeat.unit.week": "हफ़्ते",
  "automations.customRepeat.unit.year": "साल",
  "automations.delete": "हटाएँ",
  "automations.delete.description":
    "“{title}” हटाएँ? यह कार्रवाई वापस नहीं ली जा सकती।",
  "automations.delete.title": "शेड्यूल्ड टास्क हटाएँ",
  "automations.description":
    "नियमित रूप से चलने वाले टास्क शेड्यूल करें या खाली समय में बैकग्राउंड में चलने वाले काम कतार में जोड़ें।",
  "automations.description.populated":
    "टास्क तय समय पर या जब भी ज़रूरत हो, रन करें।",
  "automations.edit": "संपादित करें",
  "automations.edit.createButton": "शेड्यूल्ड टास्क बनाएँ",
  "automations.edit.createSubtitle":
    "तय करें कि टास्क कब चलेगा, क्या करेगा और कैसे चलेगा।",
  "automations.edit.editSubtitle":
    "बदलें कि टास्क कब चलेगा, क्या करेगा और कैसे चलेगा।",
  "automations.edit.newTask": "नया टास्क",
  "automations.edit.promptPlaceholder":
    "जैसे, पिछले 24 घंटों के कमिट की समीक्षा करें और संभावित बग व उनके सुधारों का सारांश दें",
  "automations.edit.tab.history": "इतिहास",
  "automations.edit.tab.settings": "सेटिंग्स",
  "automations.edit.titlePlaceholder": "बिना शीर्षक का ऑटोमेशन",
  "automations.empty.createManually": "मैन्युअल रूप से बनाएँ",
  "automations.empty.description":
    "नियमित अंतराल पर प्रॉम्प्ट चलाने के लिए एक टास्क बनाएँ।",
  "automations.empty.title": "अभी तक कोई शेड्यूल्ड टास्क नहीं है।",
  "automations.error.create": "टास्क नहीं बन सका। फिर कोशिश करें।",
  "automations.error.createLimit":
    "आप अधिकतम {limit} शेड्यूल्ड टास्क रख सकते हैं। इनमें रुके हुए, पूरे हुए और विफल टास्क भी शामिल हैं। नया टास्क बनाने से पहले एक टास्क हटाएँ।",
  "automations.error.delete": "टास्क हटाया नहीं जा सका। फिर कोशिश करें।",
  "automations.error.restart": "टास्क फिर से शुरू नहीं हो सका। फिर कोशिश करें।",
  "automations.error.targetNotFound":
    "यह शेड्यूल्ड टास्क नहीं मिला। हो सकता है इसे हटा दिया गया हो।",
  "automations.error.toggle":
    "टास्क की स्थिति अपडेट नहीं हो सकी। फिर कोशिश करें।",
  "automations.error.update": "बदलाव सहेजे नहीं जा सके। फिर कोशिश करें।",
  "automations.form.cancel": "रद्द करें",
  "automations.form.createTitle": "नया टास्क शेड्यूल करें",
  "automations.form.dayOfMonth": "{day} तारीख",
  "automations.form.editTitle": "शेड्यूल किया गया टास्क संपादित करें",
  "automations.form.maxRuns.label": "अधिकतम कितनी बार चले",
  "automations.form.maxRuns.placeholder": "जैसे, 5",
  "automations.form.model.label": "मॉडल",
  "automations.form.model.previewRetry":
    "मॉडल की जानकारी लोड नहीं हो सकी। फिर कोशिश करें",
  "automations.form.project.localRequired": "पहले कोई लोकल प्रोजेक्ट खोलें",
  "automations.form.prompt.label": "निर्देश",
  "automations.form.prompt.placeholder": "हर बार चलने पर यह टास्क क्या करे?",
  "automations.form.recurring.hint":
    "तय संख्या में बार चलने के बाद टास्क रोकने के लिए इसे बंद करें।",
  "automations.form.recurring.label": "अनिश्चित काल तक दोहराएँ",
  "automations.form.save": "सहेजें",
  "automations.form.saving": "सहेजा जा रहा है...",
  "automations.form.schedule.at": "समय",
  "automations.form.schedule.label": "शेड्यूल",
  "automations.form.schedule.minutePrefix": "मिनट:",
  "automations.form.schedule.minuteSuffix": "",
  "automations.form.schedule.monthDayValue": "{day}/{month}",
  "automations.form.schedule.preview": "चलने का समय: {summary}",
  "automations.form.schedule.weekdaysLabel": "हफ़्ते के दिन चुनें",
  "automations.form.schedule.yearDateLabel": "महीना और तारीख चुनें",
  "automations.form.status.label": "स्थिति",
  "automations.form.title.label": "टास्क का शीर्षक",
  "automations.form.title.placeholder": "जैसे, रोज़ाना स्टैंडअप का सारांश",
  "automations.form.workspaceUnavailable":
    "टास्क शेड्यूल करने से पहले कोई उपलब्ध प्रोजेक्ट खोलें।",
  "automations.form.workspaceUnavailableLabel": "कोई प्रोजेक्ट उपलब्ध नहीं है",
  "automations.frequency.custom": "कस्टम",
  "automations.frequency.daily": "हर दिन",
  "automations.frequency.hourly": "हर घंटे",
  "automations.frequency.monthly": "हर महीने",
  "automations.frequency.weekdays": "हर सोमवार से शुक्रवार",
  "automations.frequency.weekly": "हर हफ़्ते",
  "automations.lifecycle.active": "सक्रिय",
  "automations.lifecycle.completed": "पूरा हुआ",
  "automations.lifecycle.failed": "विफल",
  "automations.lifecycle.paused": "रुका हुआ",
  "automations.list.title": "शेड्यूल्ड टास्क",
  "automations.moreActions": "अन्य कार्रवाइयाँ",
  "automations.moreIdeas": "शेड्यूल्ड टास्क का टेम्पलेट",
  "automations.nextRun": "अगला रन: {when}",
  "automations.noWorkspace":
    "शेड्यूल्ड टास्क प्रबंधित करने के लिए उनका वर्कस्पेस खोलें।",
  "automations.pageTab.ariaLabel": "ऑटोमेशन पेज",
  "automations.pageTab.automation": "ऑटोमेशन",
  "automations.pageTab.workflow": "वर्कफ़्लो",
  "automations.pause": "रोकें",
  "automations.refresh": "रीफ़्रेश करें",
  "automations.refreshing": "रीफ़्रेश हो रहा है...",
  "automations.restart": "फिर से शुरू करें",
  "automations.resume": "जारी रखें",
  "automations.retryQueued": "पुनः प्रयास #{attempt} कतार में है",
  "automations.runCount": "{count} बार चला",
  "automations.runCountLimited": "{count}/{max} बार चला",
  "automations.runNow": "अभी रन करें",
  "automations.runNowAlreadyRunning": "एक रन पहले से चल रहा है",
  "automations.runNowFailed": "रन ट्रिगर नहीं हो सका",
  "automations.runNowHostMismatch":
    "यह टास्क किसी दूसरे डिवाइस का है और यहाँ नहीं चल सकता",
  "automations.runNowQueued": "चलाने का अनुरोध भेजा गया — जल्द शुरू होगा",
  "automations.runs.awakeHint":
    "शेड्यूल किए गए टास्क तभी चलते हैं जब आपका कंप्यूटर चालू हो और स्लीप मोड में न हो।",
  "automations.runs.col.duration": "अवधि",
  "automations.runs.col.status": "स्थिति",
  "automations.runs.col.trigger": "स्रोत",
  "automations.runs.col.triggered": "ट्रिगर होने का समय",
  "automations.runs.delete": "रन हटाएँ",
  "automations.runs.empty": "अभी तक कोई रन नहीं हुआ।",
  "automations.runs.errorUnavailable": "त्रुटि का विवरण उपलब्ध नहीं है",
  "automations.runs.nextPage": "अगला",
  "automations.runs.openSession": "सेशन पर जाएँ",
  "automations.runs.openSessionFailed":
    "संबंधित प्रोजेक्ट कनेक्ट नहीं है, इसलिए यह सेशन खोला नहीं जा सकता।",
  "automations.runs.prevPage": "पिछला",
  "automations.runs.status.failed": "विफल",
  "automations.runs.status.running": "चल रहा है",
  "automations.runs.status.skipped": "छोड़ दिया गया",
  "automations.runs.status.stopped": "रोका गया",
  "automations.runs.status.succeeded": "सफल",
  "automations.runs.title": "रन का इतिहास",
  "automations.schedule.custom": "हर {interval} {unit}, {time} बजे",
  "automations.schedule.customDaily": "हर {interval} दिन {time} बजे",
  "automations.schedule.customHourly":
    "हर {interval} घंटे, घंटे के {time}वें मिनट पर",
  "automations.schedule.customMinutes": "हर {interval} मिनट",
  "automations.schedule.customMonthlyDates":
    "हर {interval} महीने, {days} तारीख को {time} बजे",
  "automations.schedule.customMonthlyWeekday":
    "हर {interval} महीने, पहले {day} को {time} बजे",
  "automations.schedule.customWeekly":
    "हर {interval} हफ़्ते, {days} को {time} बजे",
  "automations.schedule.customYearly":
    "हर {interval} साल, {day}/{month} को {time} बजे",
  "automations.schedule.daily": "रोज़ {time} बजे",
  "automations.schedule.hourly": "हर घंटे के {minute}वें मिनट पर",
  "automations.schedule.monthly": "हर महीने की {day} तारीख को {time} बजे",
  "automations.schedule.once": "सिर्फ़ एक बार",
  "automations.schedule.weekdays": "हर सोमवार से शुक्रवार {time} बजे",
  "automations.schedule.weekly": "हर हफ़्ते {days} को {time} बजे",
  "automations.statusFilter.all": "सभी",
  "automations.statusFilter.completed": "पूरे हुए",
  "automations.statusFilter.empty":
    "इस फ़िल्टर से मेल खाने वाला कोई टास्क नहीं है",
  "automations.statusFilter.failed": "विफल",
  "automations.statusFilter.inProgress": "जारी",
  "automations.templates.unavailable": "कोई टेम्पलेट उपलब्ध नहीं है",
  "automations.time.ago": "{amount} पहले",
  "automations.time.days": "{value} दिन",
  "automations.time.hours": "{value} घंटे",
  "automations.time.in": "{amount} में",
  "automations.time.justNow": "अभी-अभी",
  "automations.time.minutes": "{value} मिनट",
  "automations.time.soon": "जल्द",
  "automations.trigger.manual": "मैन्युअल",
  "automations.trigger.schedule": "शेड्यूल किया गया",
  "automations.unsaved.description":
    "शेड्यूल किए गए इस टास्क में आपके बदलाव खो जाएँगे",
  "automations.unsaved.discard": "हटा दें",
  "automations.unsaved.save": "सहेजें",
  "automations.unsaved.title": "शेड्यूल किए गए टास्क का ड्राफ़्ट हटा दें?",
  "automations.viewHistory": "इतिहास देखें",
  "automations.weekday.0": "रवि",
  "automations.weekday.1": "सोम",
  "automations.weekday.2": "मंगल",
  "automations.weekday.3": "बुध",
  "automations.weekday.4": "गुरु",
  "automations.weekday.5": "शुक्र",
  "automations.weekday.6": "शनि",
  "automations.weekday.separator": ", ",
  "automations.workspace.label": "प्रोजेक्ट",
  "bashOutput.empty": "अभी कोई आउटपुट नहीं है",
  "bashOutput.error.query_failed": "टास्क रनटाइम से कनेक्ट नहीं हो सका",
  "bashOutput.error.read_failed": "आउटपुट फ़ाइल पढ़ी नहीं जा सकी",
  "bashOutput.error.unavailable": "टास्क या सेशन उपलब्ध नहीं है",
  "bashOutput.error.unsupported":
    "यह रनटाइम बैकग्राउंड आउटपुट का समर्थन नहीं करता",
  "bashOutput.fullFile": "पूरे आउटपुट की फ़ाइल",
  "bashOutput.open": "{title} का आउटपुट देखें",
  "bashOutput.retry": "दोबारा कोशिश करें",
  "bashOutput.status.running": "चल रहा है",
  "bots.add": "जोड़ें",
  "bots.addBinding": "बाइंडिंग जोड़ें",
  "bots.addBot": "नया बॉट",
  "bots.allowedCommands": "अनुमत कमांड",
  "bots.allowedWorkspaces": "प्रोजेक्ट एक्सेस",
  "bots.allowedWorkspaces.all": "सभी",
  "bots.allowedWorkspaces.allDescription":
    "यह बॉट किसी भी कॉन्फ़िगर किए गए प्रोजेक्ट का इस्तेमाल कर सकता है।",
  "bots.allowedWorkspaces.mode.all": "सभी प्रोजेक्ट",
  "bots.allowedWorkspaces.mode.selected": "चुने हुए प्रोजेक्ट",
  "bots.allowedWorkspaces.selectedDescription":
    "यह बॉट चुने गए {count} प्रोजेक्ट का इस्तेमाल कर सकता है।",
  "bots.authorizationQr": "ऑथराइज़ेशन QR कोड",
  "bots.bind": "बाइंड करें",
  "bots.bindCode": "बाइंड कोड",
  "bots.bindCodeCreated": "बाइंड कोड बन गया",
  "bots.bindCodeExpired": "बाइंड कोड की अवधि समाप्त हो गई है। नया कोड बनाएँ।",
  "bots.bindCodeExpires": "बाइंड कोड की अवधि {time} में समाप्त होगी",
  "bots.bindCodeFailed": "बाइंड कोड नहीं बन सका: {error}",
  "bots.bindCommand": "बाइंड करने की कमांड",
  "bots.bindCommandCopied":
    "बाइंड करने की कमांड कॉपी हो गई है। बॉट के साथ निजी चैट खोलें, फिर कमांड पेस्ट करें और भेजें।",
  "bots.bindCommandCopyFailed": "बाइंड करने की कमांड कॉपी नहीं हो सकी: {error}",
  "bots.bindCommandGuide":
    "नीचे दी गई कमांड कॉपी करें, फिर उसे निजी चैट में बॉट को भेजें।",
  "bots.bindCommandStep.copy": "बाइंड करने की कमांड कॉपी करें",
  "bots.bindCommandStep.openChat": "बॉट के साथ निजी चैट खोलें",
  "bots.bindCommandStep.send":
    "मौजूदा वर्कस्पेस बाइंड करने के लिए कमांड पेस्ट करें और भेजें",
  "bots.bindHint": "बॉट के साथ निजी चैट में {command} भेजें।",
  "bots.bindSuccess": "सफलतापूर्वक बाइंड किया गया",
  "bots.binding": "बाइंडिंग",
  "bots.botMeta": "{users} बाइंड किए गए उपयोगकर्ता · वर्कस्पेस {workspace}",
  "bots.botSummary":
    "{users} उपयोगकर्ता · {workspaces} वर्कस्पेस · {workspace}",
  "bots.botToken": "बॉट लिंक करें",
  "bots.botTokenDescription.feishu":
    "ऐप के क्रेडेंशियल पाने के लिए स्कैन करें।",
  "bots.botTokenDescription.lark": "ऐप के क्रेडेंशियल पाने के लिए स्कैन करें।",
  "bots.botTokenDescription.telegram": "BotFather टोकन सहेजें।",
  "bots.botTokenDescription.webhook":
    "इस वेबहुक बॉट को कनेक्ट करने के लिए इस्तेमाल होता है।",
  "bots.botTokenDescription.weixin":
    "स्कैन करने के बाद क्रेडेंशियल सहेज लिए जाते हैं।",
  "bots.boundGroups.botOff":
    "बॉट बंद है। ग्रुप चालू या बंद करने के लिए बॉट चालू करें।",
  "bots.boundGroups.count": "{count} विषय",
  "bots.boundGroups.countOne": "{count} विषय",
  "bots.boundGroups.empty":
    "कोई ग्रुप जुड़ा नहीं है। किसी ग्रुप को यहाँ जोड़ने के लिए उस ग्रुप में बॉट को मेंशन करके /enable भेजें।",
  "bots.boundGroups.loadFailed":
    "ग्रुप लोड नहीं हो सके। दोबारा कोशिश करने के लिए रीफ़्रेश करें।",
  "bots.boundGroups.loading": "ग्रुप लोड हो रहे हैं…",
  "bots.boundGroups.refresh": "रीफ़्रेश करें",
  "bots.boundGroups.saveFailed":
    "ग्रुप में किए गए बदलाव की पुष्टि नहीं हो सकी। रीफ़्रेश करके दोबारा कोशिश करें।",
  "bots.boundGroups.title": "जुड़े हुए ग्रुप",
  "bots.boundGroups.toggle": "ग्रुप चालू करें: {name}",
  "bots.callbackSecret": "कॉलबैक सीक्रेट",
  "bots.callbackSecretPlaceholder": "कॉलबैक सीक्रेट",
  "bots.channel.dingding": "DingTalk",
  "bots.channel.discord": "Discord",
  "bots.channel.feishu": "Feishu",
  "bots.channel.lark": "Lark",
  "bots.channel.telegram": "Telegram",
  "bots.channel.webhook": "Webhook",
  "bots.channel.wecom": "WeCom",
  "bots.channel.weixin": "Weixin",
  "bots.connected": "कनेक्टेड",
  "bots.copyBindCommand": "बाइंड करने की कमांड कॉपी करें",
  "bots.credential": "क्रेडेंशियल",
  "bots.credentialPlaceholder": "बॉट लिंक करें",
  "bots.delete": "बॉट हटाएँ",
  "bots.delete.description": "यह बॉट हटाएँ।",
  "bots.deleteConfirmDescription":
    "इससे बॉट का कॉन्फ़िगरेशन, उसके क्रेडेंशियल और बाइंडिंग की स्थिति हट जाएगी। इस कार्रवाई को वापस नहीं लिया जा सकता।",
  "bots.deleteConfirmTitle": "क्या “{name}” बॉट हटाएँ?",
  "bots.deleteFailed": "बॉट हटाया नहीं जा सका: {error}",
  "bots.description": "बाहरी चैट और वेबहुक को Quin बॉट से कनेक्ट करें।",
  "bots.edit.basicSettings": "बुनियादी सेटिंग्स",
  "bots.edit.binding": "बाइंड किए गए उपयोगकर्ता",
  "bots.edit.emptyUsers":
    "अभी कोई उपयोगकर्ता बाइंड नहीं है। बाइंड कोड बनाएँ, फिर बॉट के साथ निजी चैट में बाइंड करने की कमांड भेजें।",
  "bots.edit.userWorkspaces": "{count} वर्कस्पेस इस्तेमाल करने की अनुमति",
  "bots.editDescription":
    "रनटाइम की स्थिति, डिफ़ॉल्ट कॉन्टेक्स्ट, जवाबों का विस्तार और बाइंड किए गए उपयोगकर्ता देखें।",
  "bots.empty": "अभी कोई बॉट कॉन्फ़िगर नहीं है।",
  "bots.enabled": "चालू",
  "bots.enabled.description":
    "इस बॉट को चालू या बंद करें और इसकी रनटाइम स्थिति साफ़ करें।",
  "bots.enabledToggle": "{name} चालू करें",
  "bots.feishuAppId": "Feishu App ID",
  "bots.feishuAppIdPlaceholder": "Feishu App ID",
  "bots.feishuAppSecret": "Feishu App Secret",
  "bots.feishuAppSecretPlaceholder": "Feishu App Secret",
  "bots.feishuRegistration.access_denied": "रजिस्ट्रेशन की अनुमति नहीं मिली।",
  "bots.feishuRegistration.error": "रजिस्ट्रेशन विफल रहा।",
  "bots.feishuRegistration.expired": "QR कोड समाप्त हो गया। फिर से शुरू करें।",
  "bots.feishuRegistrationButton": "स्कैन करें",
  "bots.feishuRegistrationDescription":
    "ऐप बनाने और क्रेडेंशियल सहेजने के लिए स्कैन करें।",
  "bots.feishuRegistrationExpired": "QR कोड समाप्त हो गया। फिर से शुरू करें।",
  "bots.feishuRegistrationFailed":
    "Feishu रजिस्ट्रेशन शुरू नहीं हो सका: {error}",
  "bots.feishuRegistrationQrAlt": "Feishu ऐप रजिस्ट्रेशन का QR कोड",
  "bots.feishuRegistrationScanHint":
    "Feishu/Lark से स्कैन करें और ऐप बनाने की पुष्टि करें।",
  "bots.feishuRegistrationScanHint.feishu":
    "Feishu से स्कैन करें और ऐप बनाने की पुष्टि करें।",
  "bots.feishuRegistrationScanHint.lark":
    "Lark से स्कैन करें और ऐप बनाने की पुष्टि करें।",
  "bots.feishuRegistrationStarted": "Feishu रजिस्ट्रेशन शुरू हो गया",
  "bots.feishuRegistrationSuccess": "Feishu ऐप के क्रेडेंशियल भर दिए गए हैं",
  "bots.feishuRegistrationTitle": "ऐप बनाने के लिए स्कैन करें",
  "bots.generateBindCode": "बाइंड कोड बनाएँ",
  "bots.group.confirmNotReceived": "जाँच की: संदेश नहीं मिला",
  "bots.group.confirmReceived": "जाँच की: संदेश मिला",
  "bots.group.deliveryFailed": "Feishu पर डिलीवरी विफल रही",
  "bots.group.deliveryUnknown": "Feishu पर डिलीवरी की पुष्टि नहीं हुई",
  "bots.group.paused": "ग्रुप सिंक रुका हुआ है",
  "bots.group.provider.feishu": "Feishu",
  "bots.group.resend": "परिणाम फिर भेजें",
  "bots.group.sharedWorkspace": "सदस्य वर्कस्पेस की फ़ाइलें साझा करते हैं।",
  "bots.group.syncing": "जवाब Feishu/Lark ग्रुप में सिंक होते हैं",
  "bots.listTitle": "बॉट",
  "bots.loadFailed": "बॉट लोड नहीं हो सके: {error}",
  "bots.name": "बॉट का नाम",
  "bots.namePlaceholder": "बॉट का नाम",
  "bots.newBot.chooseChannel": "चैनल चुनें",
  "bots.newBot.comingSoon": "जल्द उपलब्ध होगा",
  "bots.newBot.description":
    "वह चैनल चुनें जहाँ इस बॉट को संदेश मिलेंगे। चैनल चुनने के बाद क्रेडेंशियल, बाइंडिंग, अनुमत वर्कस्पेस और डिफ़ॉल्ट सेटिंग कॉन्फ़िगर करें।",
  "bots.newBot.fallbackName": "नया बॉट",
  "bots.newBot.providerDescription.dingding":
    "DingTalk बॉट इंटीग्रेशन की योजना है।",
  "bots.newBot.providerDescription.discord":
    "Discord बॉट इंटीग्रेशन की योजना है।",
  "bots.newBot.providerDescription.feishu":
    "स्कैन करके ऐप बनाएँ, फिर संदेश भेजकर बाइंड करें।",
  "bots.newBot.providerDescription.lark":
    "स्कैन करके ऐप बनाएँ, फिर संदेश भेजकर बाइंड करें।",
  "bots.newBot.providerDescription.telegram":
    "बॉट बनाएँ, फिर संदेश भेजकर बाइंड करें।",
  "bots.newBot.providerDescription.webhook":
    "अपने सिस्टम से कॉलबैक पाएँ और चाहें तो जवाब उसी सिस्टम पर भेजें।",
  "bots.newBot.providerDescription.wecom": "WeCom बॉट इंटीग्रेशन की योजना है।",
  "bots.newBot.providerDescription.weixin":
    "स्कैन करके लॉगिन करें। पहले संदेश से चैट सक्रिय होगी।",
  "bots.newBot.selectProviderHint": "बॉट बनाने के लिए दाईं ओर कोई चैनल चुनें।",
  "bots.newBot.title": "नया बॉट",
  "bots.notConnected": "कनेक्टेड नहीं है",
  "bots.openBotFather": "BotFather खोलें",
  "bots.privateDelivery.retry": "जवाब फिर भेजें",
  "bots.privateDelivery.retryFailed":
    "जवाब नहीं भेजा जा सका। दोबारा कोशिश करने से पहले गड़बड़ी का विवरण जाँचें।",
  "bots.privateDelivery.retryHint":
    "पूरा जवाब टेक्स्ट के रूप में फिर भेजा जाएगा। पहले मिल चुकी सामग्री दोबारा मिल सकती है।",
  "bots.provider": "चैनल",
  "bots.providerSettings": "चैनल सेटिंग",
  "bots.providerSettings.discord": "Discord के लिए समर्थन अभी उपलब्ध नहीं है।",
  "bots.providerSettings.feishu": "ऐप के क्रेडेंशियल पाने के लिए स्कैन करें।",
  "bots.providerSettings.lark": "ऐप के क्रेडेंशियल पाने के लिए स्कैन करें।",
  "bots.providerSettings.telegram": "BotFather टोकन सहेजें।",
  "bots.providerSettings.webhook":
    "वेबहुक आने वाले अनुरोधों के लिए कॉलबैक सीक्रेट इस्तेमाल करता है। जवाब भेजने के लिए आप वैकल्पिक आउटबाउंड URL सेट कर सकते हैं।",
  "bots.providerSettings.wecom": "WeCom के लिए समर्थन अभी उपलब्ध नहीं है।",
  "bots.providerSettings.weixin":
    "स्कैन करने के बाद क्रेडेंशियल सहेज लिए जाते हैं। Weixin में पहले संदेश से चैट सक्रिय होती है।",
  "bots.refresh": "बॉट सूची रीफ़्रेश करें",
  "bots.removeSecret": "सीक्रेट हटाएँ",
  "bots.removeSecretFailed": "सीक्रेट हटाया नहीं जा सका: {error}",
  "bots.replyGranularity": "बॉट के जवाबों में विवरण का स्तर",
  "bots.replyGranularity.assistantChanges": "मानक जवाब",
  "bots.replyGranularity.assistantChanges.description":
    "असिस्टेंट का टेक्स्ट और फ़ाइलों में हुए बदलाव भेजें। टूल कॉल की प्रगति शामिल नहीं होगी।",
  "bots.replyGranularity.assistantToolcallsChanges": "पूरा जवाब",
  "bots.replyGranularity.assistantToolcallsChanges.description":
    "असिस्टेंट का टेक्स्ट, टूल कॉल की प्रगति और फ़ाइलों में हुए बदलाव भेजें।",
  "bots.replyGranularity.description": "संदेशों में विवरण का स्तर।",
  "bots.replyGranularity.streamingCard": "स्ट्रीमिंग कार्ड",
  "bots.replyGranularity.streamingCard.description":
    "Feishu/Lark केवल Card JSON 2.0 स्ट्रीमिंग कार्ड का समर्थन करते हैं। टूल कॉल सिर्फ़ समेटे हुए सारांश के रूप में दिखते हैं।",
  "bots.replyGranularity.summaryChanges": "संक्षिप्त जवाब",
  "bots.replyGranularity.summaryChanges.description":
    "सूचनाओं से कम व्यवधान के लिए केवल अंतिम नतीजा और बदलावों का सारांश भेजें।",
  "bots.resetState": "स्थिति रीसेट करें",
  "bots.runtime.botDisabled": "बॉट बंद है।",
  "bots.runtime.boundConnectionInterrupted": "कनेक्शन टूट गया",
  "bots.runtime.boundConnectionInterruptedDescription":
    "बॉट बाइंड है, लेकिन उसका स्थायी कनेक्शन टूट गया है।",
  "bots.runtime.cannotConnectFeishu": "Feishu से कनेक्ट नहीं हो सका",
  "bots.runtime.cannotConnectLark": "Lark से कनेक्ट नहीं हो सका",
  "bots.runtime.connectionBlocksBinding":
    "बॉट संदेश प्राप्त नहीं कर पा रहा है, इसलिए अभी बाइंडिंग नहीं हो सकती।",
  "bots.runtime.connectionFailed": "बॉट से कनेक्शन विफल रहा",
  "bots.runtime.credentialsSavedConnectionFailedDescription":
    "ऐप के क्रेडेंशियल सहेजे गए हैं, लेकिन स्थायी कनेक्शन विफल रहा।",
  "bots.runtime.deliveryFailed": "बॉट का जवाब नहीं पहुँच सका",
  "bots.runtime.deliveryFailedDescription":
    "संदेश नहीं पहुँच सका। समस्या का पता लगाने के लिए नीचे दी गई जानकारी शेयर करें। अगला संदेश सफलतापूर्वक भेजे जाने पर यह सूचना हट जाएगी।",
  "bots.runtime.errorCode": "त्रुटि कोड",
  "bots.runtime.errorDetail": "विवरण",
  "bots.runtime.feishuConnectionFailed": "Feishu से कनेक्शन विफल रहा",
  "bots.runtime.feishuConnectionInterrupted": "Feishu से कनेक्शन टूट गया",
  "bots.runtime.feishuConnectionRecoverySuggestion":
    "संभव है कि स्थायी कनेक्शनों की सीमा पूरी हो गई हो या Feishu व्यस्त हो। बाद में फिर कोशिश करें। समस्या बनी रहे तो नया बॉट बाइंड करें।",
  "bots.runtime.feishuWebSocketConnecting":
    "Feishu WebSocket कनेक्ट हो रहा है।",
  "bots.runtime.feishuWebSocketRunning": "Feishu WebSocket चल रहा है।",
  "bots.runtime.feishuWebSocketStarting": "Feishu WebSocket शुरू हो रहा है।",
  "bots.runtime.feishuWebSocketStopped": "Feishu WebSocket बंद है।",
  "bots.runtime.larkConnectionFailed": "Lark से कनेक्शन विफल रहा",
  "bots.runtime.larkConnectionInterrupted": "Lark से कनेक्शन टूट गया",
  "bots.runtime.larkConnectionRecoverySuggestion":
    "संभव है कि स्थायी कनेक्शनों की सीमा पूरी हो गई हो या Lark व्यस्त हो। बाद में फिर कोशिश करें। समस्या बनी रहे तो नया बॉट बाइंड करें।",
  "bots.runtime.telegramLongPollingHandledElsewhere":
    "Quin की दूसरी विंडो Telegram की लॉन्ग पोलिंग संभाल रही है।",
  "bots.runtime.telegramLongPollingRunning":
    "Telegram की लॉन्ग पोलिंग चल रही है।",
  "bots.runtime.telegramLongPollingStarting":
    "Telegram की लॉन्ग पोलिंग शुरू हो रही है।",
  "bots.runtime.telegramLongPollingStopped": "Telegram की लॉन्ग पोलिंग बंद है।",
  "bots.runtime.telegramPollingFailedRetrying":
    "Telegram की पोलिंग विफल रही। फिर से कोशिश की जा रही है।",
  "bots.runtime.telegramTokenMissing":
    "Telegram बॉट का क्रेडेंशियल मौजूद नहीं है।",
  "bots.runtime.unknownError": "कनेक्शन की अज्ञात त्रुटि",
  "bots.runtime.weixinLongPollingRunning": "Weixin की लॉन्ग पोलिंग चल रही है।",
  "bots.runtime.weixinLongPollingStarting":
    "Weixin की लॉन्ग पोलिंग शुरू हो रही है।",
  "bots.runtime.weixinLongPollingStopped": "Weixin की लॉन्ग पोलिंग बंद है।",
  "bots.saveFailed": "बॉट सहेजा नहीं जा सका: {error}",
  "bots.saveSecret": "सहेजें",
  "bots.saveSecrets": "सीक्रेट सहेजें",
  "bots.saveSuccess": "बॉट सहेजा गया",
  "bots.scanQrCode": "QR कोड स्कैन करें",
  "bots.setup.allowedAll": "सभी वर्कस्पेस की अनुमति दें (*)",
  "bots.setup.allowedAllDescription":
    "यह बॉट सभी कॉन्फ़िगर किए गए वर्कस्पेस इस्तेमाल कर सकता है।",
  "bots.setup.allowedAllShort": "सभी",
  "bots.setup.allowedSelected": "केवल चुने हुए वर्कस्पेस की अनुमति दें",
  "bots.setup.allowedSelectedShort": "चुने हुए",
  "bots.setup.allowedWorkspaces": "अनुमत वर्कस्पेस",
  "bots.setup.bindAdvanceIn": "{seconds} सेकंड बाद अगला स्टेप शुरू होगा।",
  "bots.setup.bindBot": "बॉट बाइंड करें",
  "bots.setup.bindCodeCreating": "बाइंड कोड बन रहा है...",
  "bots.setup.bindDescription":
    "बाइंड कोड बनाएँ, फिर बॉट के साथ निजी चैट में बाइंड कमांड भेजें।",
  "bots.setup.bindExpiresIn": "बाइंड कोड {time} बाद समाप्त होगा",
  "bots.setup.bindRegenerating":
    "बाइंड कोड समाप्त हो गया। नया कोड बन रहा है...",
  "bots.setup.bound":
    "बाइंड किए गए उपयोगकर्ता: {count}। इस बॉट को कॉन्फ़िगर करने के लिए आगे बढ़ें।",
  "bots.setup.callbackUrlDescription.webhook":
    "आपका बाहरी सिस्टम आने वाले संदेशों के कॉलबैक इस पते पर भेजे। एसिंक्रोनस जवाब अब भी बाईं ओर दर्ज किए गए वेबहुक URL पर भेजे जाएँगे।",
  "bots.setup.callbackUrlDescription.webhookBind":
    "वेबहुक बाइंडिंग के लिए भी यही एंडपॉइंट इस्तेमाल होता है। यहाँ निजी चैट का कॉलबैक अनुरोध भेजें जिसमें text = /bind <code> हो।",
  "bots.setup.callbackUrlTitle": "कॉलबैक URL",
  "bots.setup.chooseBot": "बॉट चुनें",
  "bots.setup.createAndTest": "जाँचें और आगे बढ़ें",
  "bots.setup.createBot": "बॉट बनाएँ",
  "bots.setup.discardConfirm": "सेटअप रद्द करें",
  "bots.setup.discardDescription":
    "सेटअप अभी पूरा नहीं हुआ है। अस्थायी बॉट हटा दिया जाएगा।",
  "bots.setup.discardTitle": "यह बॉट हटा दें?",
  "bots.setup.finish": "पूरा करें",
  "bots.setup.footer.bind":
    "शुरू में बाइंड कोड सभी वर्कस्पेस की अनुमति देता है। किन वर्कस्पेस की अनुमति रहेगी, यह अगले स्टेप में सहेजा जाएगा।",
  "bots.setup.footer.choose": "आगे बढ़ने के लिए कोई समर्थित बॉट चुनें।",
  "bots.setup.footer.create":
    "बाइंडिंग से पहले कनेक्शन की जाँच सफल होनी चाहिए।",
  "bots.setup.footer.set":
    "“पूरा करें” पर क्लिक करने से बॉट चालू हो जाएगा और जोड़े गए बॉट की सूची में दिखेगा।",
  "bots.setup.guide.bindTitle": "बाइंडिंग के निर्देश",
  "bots.setup.guide.createNote":
    "पहले थर्ड-पार्टी प्लेटफ़ॉर्म पर तैयारी पूरी करें, फिर यहाँ लौटकर “जाँचें और आगे बढ़ें” पर क्लिक करें।",
  "bots.setup.guide.createTitle": "तैयारी के निर्देश",
  "bots.setup.guide.feishu.bind.1":
    "अपने टेनेंट में ऐप इंस्टॉल करें और बॉट के साथ निजी चैट खोलें।",
  "bots.setup.guide.feishu.bind.2": "उस निजी चैट में {command} भेजें।",
  "bots.setup.guide.feishu.bind.3":
    "बाइंडिंग सफल होने के बाद यहाँ लौटकर वर्कस्पेस और CLI की डिफ़ॉल्ट सेटिंग पूरी करें।",
  "bots.setup.guide.feishu.create.1":
    "Feishu/Lark डेवलपर कंसोल में अपना कस्टम ऐप बनाएँ और बॉट सुविधा चालू करें।",
  "bots.setup.guide.feishu.create.2":
    "App ID और App Secret कॉपी करें, फिर `im.message.receive_v1` और कार्ड ऐक्शन के लिए पर्सिस्टेंट कनेक्शन इवेंट चालू करें।",
  "bots.setup.guide.feishu.create.3":
    "यहाँ अपने टेनेंट से मेल खाने वाला Feishu या Lark डोमेन चुनें, फिर फ़ॉर्म में क्रेडेंशियल पेस्ट करें।",
  "bots.setup.guide.telegram.bind.1":
    "Telegram पर लौटें और अपने बनाए बॉट के साथ निजी चैट खोलें।",
  "bots.setup.guide.telegram.bind.2":
    "अगर चैट अभी तक शुरू नहीं हुई है, तो पहले Start दबाएँ या कोई संदेश भेजें। फिर {command} भेजें।",
  "bots.setup.guide.telegram.bind.3":
    "Telegram पर बाइंडिंग सफल होने की पुष्टि मिलने के बाद यहाँ लौटें।",
  "bots.setup.guide.telegram.create.1":
    "Telegram में @BotFather खोलें और नया बॉट बनाएँ।",
  "bots.setup.guide.telegram.create.2":
    "BotFather से मिला HTTP API टोकन कॉपी करके इस फ़ॉर्म में पेस्ट करें।",
  "bots.setup.guide.telegram.create.3":
    "बॉट के साथ निजी चैट अभी खोल लेना सुविधाजनक रहेगा, क्योंकि बाइंड कमांड वहीं भेजना होगा।",
  "bots.setup.guide.webhook.bind.1":
    "POST के ज़रिए Quin के `/api/bots/webhook` एंडपॉइंट पर निजी संदेश का कॉलबैक भेजें।",
  "bots.setup.guide.webhook.bind.2":
    'पेलोड में कम से कम इस बॉट का botId, एक स्थिर userId और `chatType: "private"` शामिल करें। text का मान {command} सेट करें।',
  "bots.setup.guide.webhook.bind.3":
    "अगर बॉट सीक्रेट इस्तेमाल करता है, तो `x-quin-bot-secret` भी भेजें। बाइंडिंग सफल होने के बाद यहाँ लौटें।",
  "bots.setup.guide.webhook.create.1":
    "वेबहुक मोड के लिए थर्ड-पार्टी प्लेटफ़ॉर्म पर नेटिव बॉट की ज़रूरत नहीं है। आपके इंटीग्रेशन को सिर्फ़ POST के ज़रिए Quin को संदेश भेजने होंगे।",
  "bots.setup.guide.webhook.create.2":
    "पहले साझा सीक्रेट सेट करें। अगर आप अपने सिस्टम पर एसिंक्रोनस जवाब भी पाना चाहते हैं, तो आउटबाउंड वेबहुक URL जोड़ें।",
  "bots.setup.guide.webhook.create.3":
    "हर बाहरी उपयोगकर्ता के लिए एक ही userId बनाए रखें ताकि बाइंडिंग और आगे का कॉन्टेक्स्ट उसी व्यक्ति से जुड़े रहें।",
  "bots.setup.guide.weixin.bind.1":
    "Weixin में वह निजी चैट खोलें जिसे आप बाइंड करना चाहते हैं।",
  "bots.setup.guide.weixin.bind.2": "{command} भेजें।",
  "bots.setup.guide.weixin.bind.3":
    "बाइंडिंग सफल होने के बाद यहाँ लौटकर वर्कस्पेस और CLI की डिफ़ॉल्ट सेटिंग पूरी करें।",
  "bots.setup.guide.weixin.create.1":
    "Weixin QR लॉगिन शुरू करें, Weixin से QR कोड स्कैन करें और अपने फ़ोन पर पुष्टि करें।",
  "bots.setup.guide.weixin.create.2":
    "Quin, iLink से मिला bot_token अपने आप सहेज लेता है। स्कैन करने के बाद चैट सक्रिय करने के लिए Weixin में बॉट को कोई भी संदेश भेजें।",
  "bots.setup.guide.weixin.create.3":
    "Quin में iLink क्लाइंट पहले से मौजूद है। यह लॉन्ग पोलिंग के लिए `/ilink/bot/getupdates` और जवाब भेजने के लिए `/ilink/bot/sendmessage` इस्तेमाल करता है।",
  "bots.setup.next": "आगे",
  "bots.setup.refreshBindCode": "कोड रीफ़्रेश करें",
  "bots.setup.setBot": "बॉट कॉन्फ़िगर करें",
  "bots.setup.testFailed": "कनेक्शन की जाँच विफल रही",
  "bots.setup.testSuccess": "कनेक्शन की जाँच सफल रही",
  "bots.setupDescription.bindBot":
    "बाइंड कोड बनाएँ और बॉट के साथ निजी चैट में खाता बाइंड करें।",
  "bots.setupDescription.chooseBot":
    "वह थर्ड-पार्टी चैट बॉट चुनें जिसे कनेक्ट करना है।",
  "bots.setupDescription.createBot":
    "बॉट या वेबहुक के क्रेडेंशियल दर्ज करें। अगले स्टेप में पहले कनेक्शन की जाँच होगी।",
  "bots.setupDescription.setBot":
    "डिफ़ॉल्ट कॉन्टेक्स्ट, अनुमत वर्कस्पेस और थर्ड-पार्टी प्लेटफ़ॉर्म पर जवाबों के विवरण का स्तर तय करें।",
  "bots.storageRecovery.action": "बैकअप लें और पुनर्स्थापित करें",
  "bots.storageRecovery.backupDescription":
    "क्षतिग्रस्त फ़ाइलों का बैकअप पहले उनके मूल निर्देशिका में लिया जाता है। बैकअप विफल होने पर रिकवरी रुक जाती है। क्रेडेंशियल और कार्य इतिहास सुरक्षित रहते हैं।",
  "bots.storageRecovery.configImpact":
    "कॉन्फ़िग फ़ाइल क्षतिग्रस्त है। रिकवरी के बाद मौजूदा बॉट फिर से जोड़ने होंगे।",
  "bots.storageRecovery.confirm": "रिकवरी की पुष्टि करें",
  "bots.storageRecovery.confirmTitle":
    "बॉट डेटा का बैकअप लेकर पुनर्स्थापित करें?",
  "bots.storageRecovery.description":
    "{files} क्षतिग्रस्त है। बॉट जोड़ना जारी रखने के लिए इसका बैकअप लेकर पुनर्निर्माण करें।",
  "bots.storageRecovery.failed":
    "रिकवरी पूरी नहीं हुई। निर्देशिका अनुमतियाँ और खाली डिस्क स्थान जाँचें, फिर प्रयास करें। यदि डेटा बदल गया है, तो रिकवरी दोबारा जाँचें।",
  "bots.storageRecovery.stateImpact":
    "स्टेट फ़ाइल क्षतिग्रस्त है। बॉट कॉन्फ़िगरेशन सुरक्षित है, पर मौजूदा कार्य संबद्धता, समूह प्राधिकरण और संदेश कर्सर रीसेट हो जाते हैं। नए सत्र शुरू करें या समूहों को फिर से अधिकृत करें।",
  "bots.storageRecovery.success":
    "बैकअप और पुनर्स्थापना पूरी हुई। अब आप फिर से बॉट जोड़ सकते हैं। बैकअप फ़ाइलों की मूल निर्देशिका में हैं।",
  "bots.storageRecovery.title": "बॉट डेटा की रिकवरी आवश्यक है",
  "bots.telegramBotFatherQrAlt": "Telegram BotFather का QR कोड",
  "bots.telegramBotFatherScanHint":
    "स्कैन करके BotFather खोलें, बॉट बनाएँ और टोकन पेस्ट करें।",
  "bots.telegramBotToken": "बॉट लिंक करें",
  "bots.test": "टेस्ट करें",
  "bots.testFailed": "बॉट का टेस्ट विफल रहा: {error}",
  "bots.title": "बॉट",
  "bots.topic.context": "इस टर्न की पृष्ठभूमि और सारांश",
  "bots.topic.correction":
    "सुधार नए अनुरोध के रूप में भेजें। मूल रिकॉर्ड सुरक्षित रहेंगे।",
  "bots.topic.coverage":
    "चर्चा के {count} संदेश संग्रहित हैं। इनमें केवल पढ़े गए हिस्से के संदेश शामिल हैं।",
  "bots.topic.details": "विषय का विवरण",
  "bots.topic.gap":
    "चर्चा के {count} संदेश संग्रहित हैं। इतिहास का कुछ हिस्सा शामिल नहीं है।",
  "bots.topic.historyOff":
    "विषय का इतिहास पढ़ना बंद है। केवल मौजूदा अनुरोध और स्पष्ट रूप से दिए गए संदर्भ भेजे जाते हैं।",
  "bots.topic.historyOn":
    "अगली बार मेंशन किए जाने पर बॉट इस विषय की चर्चा के नए संदेश पढ़ेगा।",
  "bots.topic.loading": "कॉन्टेक्स्ट लोड हो रहा है…",
  "bots.topic.open": "विषय Feishu / Lark में खोलें",
  "bots.topic.unavailable":
    "कॉन्टेक्स्ट उपलब्ध नहीं है। बाद में दोबारा कोशिश करें।",
  "bots.unbind": "अनबाइंड करें",
  "bots.unbindFailed": "बॉट अनबाइंड नहीं हो सका: {error}",
  "bots.unbindSuccess": "बॉट अनबाइंड हो गया",
  "bots.unbound": "बाइंड नहीं है",
  "bots.userCount": "{count} उपयोगकर्ता",
  "bots.webhookAuthHeaderName": "ऑथ हेडर का नाम",
  "bots.webhookOutboundUrl": "आउटबाउंड वेबहुक URL",
  "bots.webhookSecret": "वेबहुक सीक्रेट",
  "bots.webhookSecretPlaceholder": "वेबहुक सीक्रेट",
  "bots.webhookUrl": "वेबहुक URL",
  "bots.webhookUrlPlaceholder": "आउटबाउंड वेबहुक URL",
  "bots.weixinActivationHint":
    "Weixin में बॉट को कोई भी संदेश भेजें। पहले संदेश के जवाब में स्वागत संदेश और कमांड इस्तेमाल करने के निर्देश मिलेंगे।",
  "bots.weixinBotToken": "Weixin bot_token",
  "bots.weixinBotTokenPlaceholder":
    "QR लॉगिन के बाद अपने आप सहेजा जाएगा। आप bot_token मैन्युअल रूप से भी पेस्ट कर सकते हैं",
  "bots.weixinRegistration.error": "लॉगिन विफल रहा।",
  "bots.weixinRegistration.expired":
    "QR कोड की अवधि समाप्त हो गई है। फिर से शुरू करें।",
  "bots.weixinRegistration.pending": "स्कैन का इंतज़ार है",
  "bots.weixinRegistration.scanned": "स्कैन हो गया, पुष्टि का इंतज़ार है",
  "bots.weixinRegistration.success": "लॉगिन सफल हुआ",
  "bots.weixinRegistrationButton": "स्कैन करें",
  "bots.weixinRegistrationDescription":
    "स्कैन करके लॉगिन करें, फिर चैट सक्रिय करने के लिए Weixin में कोई भी संदेश भेजें।",
  "bots.weixinRegistrationFailed": "Weixin QR लॉगिन शुरू नहीं हो सका: {error}",
  "bots.weixinRegistrationQrAlt": "Weixin लॉगिन का QR कोड",
  "bots.weixinRegistrationScanHint":
    "Weixin से स्कैन करें और लॉगिन की पुष्टि करें।",
  "bots.weixinRegistrationStarted": "Weixin QR लॉगिन शुरू हो गया",
  "bots.weixinRegistrationSuccess":
    "Weixin बॉट लिंक हो गया। इसे सक्रिय करने के लिए Weixin में कोई भी संदेश भेजें।",
  "bots.weixinRegistrationTitle": "Weixin QR लॉगिन",
  "browser.addressPlaceholder": "URL दर्ज करें और Enter दबाएँ",
  "browser.back": "पीछे जाएँ",
  "browser.close": "ब्राउज़र पैनल बंद करें",
  "browser.design.contextUnavailable":
    "इसे भेजने के लिए कोई मैसेज बॉक्स उपलब्ध नहीं है। पहले ऐसी बातचीत खोलें जिसे आप एडिट कर सकें।",
  "browser.design.panel": "एडजस्ट पैनल",
  "browser.design.pluginCheckFailed":
    "Design प्लगइन की स्थिति लोड नहीं हो सकी। कृपया फिर कोशिश करें।",
  "browser.design.pluginRequired.action": "प्लगइन पेज खोलें",
  "browser.design.pluginRequired.description":
    "एलिमेंट चुनने के लिए Design प्लगइन इंस्टॉल और चालू होना चाहिए। सेटअप के लिए इसका प्लगइन पेज खोलें।",
  "browser.design.pluginRequired.title": "Design प्लगइन ज़रूरी है",
  "browser.design.slideNext": "अगली स्लाइड",
  "browser.design.slidePrev": "पिछली स्लाइड",
  "browser.design.toolbar": "डिज़ाइन टूल",
  "browser.design.variant": "वर्शन",
  "browser.design.variant.all": "सभी वर्शन",
  "browser.desktopOnly": "ब्राउज़र पैनल सिर्फ़ डेस्कटॉप पर उपलब्ध है",
  "browser.devtools": "DevTools खोलें",
  "browser.elementPicker.cancel": "एलिमेंट का चयन रद्द करें",
  "browser.elementPicker.popover.background": "बैकग्राउंड",
  "browser.elementPicker.popover.color": "रंग",
  "browser.elementPicker.popover.font": "फ़ॉन्ट",
  "browser.elementPicker.start": "चैट के लिए पेज का एलिमेंट चुनें",
  "browser.elementPickerFailed": "पेज का एलिमेंट नहीं चुन सके: {message}",
  "browser.empty": "पेज खोलने के लिए URL पेस्ट करें या टाइप करें।",
  "browser.export.failed": "एक्सपोर्ट नहीं हो सका। फिर कोशिश करें।",
  "browser.export.pdf": "PDF के रूप में एक्सपोर्ट करें",
  "browser.export.png": "PNG के रूप में एक्सपोर्ट करें",
  "browser.export.success": "{path} पर एक्सपोर्ट हो गया",
  "browser.forward": "आगे जाएँ",
  "browser.guestFailed.description":
    "पेज दिखाने से पहले ही ब्राउज़र प्रोसेस बंद हो गई। सिस्टम एनवायरनमेंट की जाँच करके फिर कोशिश करें।",
  "browser.guestFailed.detail": "रेंडरर: {reason} (एग्ज़िट कोड {exitCode})",
  "browser.guestFailed.retry": "ब्राउज़र फिर शुरू करने की कोशिश करें",
  "browser.guestFailed.title": "बिल्ट-इन ब्राउज़र शुरू नहीं हो सका",
  "browser.hide": "ब्राउज़र दिखाएँ या छिपाएँ",
  "browser.invalidUrl":
    "सिर्फ़ http, https, file, about और data वाले URL समर्थित हैं",
  "browser.loadError.certHint":
    'अगर आपको इस पते पर भरोसा है, तो सेटिंग्स → ब्राउज़र → सुरक्षा में "सर्टिफ़िकेट की गड़बड़ियाँ अनदेखी करें" चालू करें। फिर साइट खोलने के लिए ऐप रीस्टार्ट करें।',
  "browser.loadError.certTitle":
    "इस साइट का HTTPS सर्टिफ़िकेट विश्वसनीय नहीं है",
  "browser.loadError.retry": "फिर लोड करें",
  "browser.loadError.title": "यह पेज नहीं खुल सका",
  "browser.loadFailed": "पेज लोड नहीं हो सका: {message}",
  "browser.more": "ब्राउज़र की अन्य कार्रवाइयाँ",
  "browser.openExternal": "डिफ़ॉल्ट ब्राउज़र में खोलें",
  "browser.permission.allowAlways": "इस साइट पर अनुमति दें",
  "browser.permission.allowOnce": "एक बार अनुमति दें",
  "browser.permission.blockAlways": "ब्लॉक करें",
  "browser.permission.cancel": "रद्द करें",
  "browser.permission.clipboardRead": "क्लिपबोर्ड पढ़ने की सुविधा",
  "browser.permission.close": "बंद करें",
  "browser.permission.connect": "कनेक्ट करें",
  "browser.permission.denyThisTime": "अनुमति न दें",
  "browser.permission.deviceBluetooth": "Bluetooth डिवाइस",
  "browser.permission.deviceHid": "HID डिवाइस",
  "browser.permission.deviceSerial": "सीरियल डिवाइस",
  "browser.permission.deviceTitle": "{origin} एक डिवाइस कनेक्ट करना चाहती है",
  "browser.permission.deviceUsb": "USB डिवाइस",
  "browser.permission.fileSystem": "फ़ाइल ऐक्सेस",
  "browser.permission.geolocation": "लोकेशन",
  "browser.permission.idleDetection": "निष्क्रियता की पहचान",
  "browser.permission.keyboardLock": "कीबोर्ड लॉक",
  "browser.permission.media": "कैमरा और माइक्रोफ़ोन",
  "browser.permission.mediaAudio": "माइक्रोफ़ोन",
  "browser.permission.mediaBoth": "कैमरा और माइक्रोफ़ोन",
  "browser.permission.mediaVideo": "कैमरा",
  "browser.permission.midi": "MIDI डिवाइस",
  "browser.permission.notifications": "सूचनाएँ",
  "browser.permission.promptAriaLabel": "साइट की अनुमति का अनुरोध",
  "browser.permission.readError": "अनुमतियाँ लोड नहीं हो सकीं।",
  "browser.permission.reset": "साइट की अनुमतियाँ रीसेट करें",
  "browser.permission.resetDone":
    "अनुमतियाँ रीसेट हो गईं। ऐक्सेस का दोबारा अनुरोध करने के लिए पेज रीलोड करें।",
  "browser.permission.resetError":
    "अनुमतियाँ रीसेट करने की प्रक्रिया पूरी नहीं हो सकी।",
  "browser.permission.retry": "फिर कोशिश करें",
  "browser.permission.saveError":
    "अनुमतियों में किए गए बदलाव सहेजे नहीं जा सके।",
  "browser.permission.saved":
    "अनुमतियाँ अपडेट हो गईं। सक्रिय संसाधनों पर बदलाव लागू करने के लिए पेज रीलोड करें।",
  "browser.permission.screenGroup.screen": "पूरी स्क्रीन",
  "browser.permission.screenGroup.window": "विंडो",
  "browser.permission.screenShareDescription":
    "शेयर करने के लिए स्क्रीन या विंडो चुनें। यह चयन केवल इस सेशन पर लागू होगा।",
  "browser.permission.screenShareTitle":
    "{origin} आपकी स्क्रीन शेयर करना चाहती है",
  "browser.permission.settings": "साइट की अनुमतियाँ",
  "browser.permission.share": "शेयर करें",
  "browser.permission.siteInfo": "साइट की जानकारी देखें",
  "browser.permission.speakerSelection": "ऑडियो आउटपुट का चयन",
  "browser.permission.stateAllow": "अनुमति दें",
  "browser.permission.stateAsk": "पूछें",
  "browser.permission.stateDeny": "ब्लॉक करें",
  "browser.permission.storageAccess": "स्टोरेज ऐक्सेस",
  "browser.permission.unknownCapability": "एक अज्ञात सुविधा",
  "browser.permission.unsupported":
    "साइट की अनुमतियाँ डेस्कटॉप ब्राउज़र में उपलब्ध हैं।",
  "browser.permission.wantsToUse": "इसका इस्तेमाल करना चाहती है:",
  "browser.permission.windowManagement": "विंडो प्रबंधन",
  "browser.recentVisits.remove": "हाल ही में देखे गए पेजों की सूची से हटाएँ",
  "browser.recentVisits.title": "हाल ही में देखे गए पेज",
  "browser.reload": "रीफ़्रेश करें",
  "browser.resizeDuringOperationWarning":
    "ब्राउज़र का आकार बदल गया है। इससे मौजूदा स्वचालित कार्रवाई प्रभावित हो सकती है",
  "browser.responsive.dimensionRangeError":
    "{min} और {max} के बीच कोई पूर्णांक दर्ज करें",
  "browser.responsive.enter": "मनचाहे आकार का व्यूपोर्ट",
  "browser.responsive.exit": "मनचाहे आकार वाले व्यूपोर्ट से बाहर निकलें",
  "browser.responsive.fitToWindow": "विंडो में फ़िट करें",
  "browser.responsive.height": "ब्राउज़र व्यूपोर्ट की ऊँचाई",
  "browser.responsive.preset": "डिवाइस प्रीसेट",
  "browser.responsive.preset.custom": "कस्टम",
  "browser.responsive.preset.desktop": "डेस्कटॉप",
  "browser.responsive.preset.phone": "फ़ोन",
  "browser.responsive.preset.slide": "स्लाइड",
  "browser.responsive.preset.tablet": "टैबलेट",
  "browser.responsive.resizeHeight": "ब्राउज़र व्यूपोर्ट की ऊँचाई बदलें",
  "browser.responsive.resizeWidth": "ब्राउज़र व्यूपोर्ट की चौड़ाई बदलें",
  "browser.responsive.viewport": "मनचाहे आकार का ब्राउज़र व्यूपोर्ट",
  "browser.responsive.width": "ब्राउज़र व्यूपोर्ट की चौड़ाई",
  "browser.responsive.zoom": "ब्राउज़र प्रीव्यू का ज़ूम",
  "browser.show": "ब्राउज़र दिखाएँ या छिपाएँ",
  "browser.title": "ब्राउज़र",
  "browser.toggle": "ब्राउज़र दिखाएँ या छिपाएँ",
  "canvas.addToContext": "चैट में जोड़ें",
  "canvas.alignBottom": "नीचे संरेखित करें",
  "canvas.alignCenterX": "क्षैतिज केंद्र में",
  "canvas.alignCenterY": "ऊर्ध्वाधर केंद्र में",
  "canvas.alignLeft": "बाईं ओर संरेखित करें",
  "canvas.alignMenu": "संरेखित करें और वितरित करें",
  "canvas.alignRight": "दाईं ओर संरेखित करें",
  "canvas.alignTop": "ऊपर संरेखित करें",
  "canvas.batch.hint":
    "यहाँ की क्रियाएँ हर चयनित आइटम पर लागू होती हैं; नाम बदलें या टिप्पणी एक-एक करके करें।",
  "canvas.batch.title": "{count} चयनित",
  "canvas.board.action.clear": "कैनवास खाली करें",
  "canvas.board.action.copyFailed":
    "कॉपी नहीं हुई: ब्राउज़र ने क्लिपबोर्ड एक्सेस रोक दिया",
  "canvas.board.action.copyImage": "छवि के रूप में कॉपी करें",
  "canvas.board.action.deleteSelection": "चयन हटाएँ",
  "canvas.board.action.duplicate": "प्रतिलिपि बनाएँ",
  "canvas.board.action.filter": "प्रकार के अनुसार चुनें",
  "canvas.board.action.search": "कैनवास में खोजें",
  "canvas.board.action.transparent": "पारदर्शी पृष्ठभूमि वाला PNG निर्यात करें",
  "canvas.board.background.crosses": "क्रॉस",
  "canvas.board.background.dots": "बिंदु",
  "canvas.board.background.iso": "आइसोमेट्रिक",
  "canvas.board.background.label": "पृष्ठभूमि",
  "canvas.board.background.lines": "रेखाएँ",
  "canvas.board.background.none": "सादा",
  "canvas.board.background.ruled": "रेखांकित",
  "canvas.board.geo.cloud": "बादल",
  "canvas.board.geo.diamond": "समचतुर्भुज",
  "canvas.board.geo.ellipse": "दीर्घवृत्त",
  "canvas.board.geo.hexagon": "षट्भुज",
  "canvas.board.geo.rectangle": "आयत",
  "canvas.board.geo.star": "तारा",
  "canvas.board.geo.triangle": "त्रिभुज",
  "canvas.board.menu": "कैनवास मेन्यू",
  "canvas.board.more": "और टूल",
  "canvas.board.record.other": "अन्य",
  "canvas.board.style.color": "रंग",
  "canvas.board.style.dash": "पेन शैली",
  "canvas.board.style.dash.dashed": "डैश वाली",
  "canvas.board.style.dash.dotted": "बिंदुदार",
  "canvas.board.style.dash.draw": "हस्तरेखीय",
  "canvas.board.style.dash.solid": "सतत",
  "canvas.board.style.fill": "भरण",
  "canvas.board.style.fill.none": "कोई नहीं",
  "canvas.board.style.fill.pattern": "पैटर्न",
  "canvas.board.style.fill.semi": "अर्ध",
  "canvas.board.style.fill.solid": "ठोस",
  "canvas.board.style.font": "फ़ॉन्ट",
  "canvas.board.style.font.draw": "हस्तलिखित",
  "canvas.board.style.font.mono": "मोनो",
  "canvas.board.style.font.sans": "सैन्स",
  "canvas.board.style.font.serif": "सेरिफ़",
  "canvas.board.style.open": "शैली",
  "canvas.board.style.size": "मोटाई",
  "canvas.board.style.size.l": "मोटी",
  "canvas.board.style.size.m": "मध्यम",
  "canvas.board.style.size.s": "पतली",
  "canvas.board.style.size.xl": "अति मोटी",
  "canvas.board.theme.dark": "गहरा",
  "canvas.board.theme.follow": "ऐप का पालन करें",
  "canvas.board.theme.label": "थीम",
  "canvas.board.theme.light": "हल्का",
  "canvas.board.tool.arrow": "तीर",
  "canvas.board.tool.draw": "बनाएँ",
  "canvas.board.tool.eraser": "इरेज़र",
  "canvas.board.tool.geo": "आकृति",
  "canvas.board.tool.hand": "हाथ",
  "canvas.board.tool.highlight": "हाइलाइटर",
  "canvas.board.tool.image": "छवि",
  "canvas.board.tool.laser": "लेज़र पॉइंटर",
  "canvas.board.tool.line": "रेखा",
  "canvas.board.tool.note": "नोट",
  "canvas.board.tool.select": "चुनें",
  "canvas.board.tool.text": "टेक्स्ट",
  "canvas.bringToFront": "सामने लाएँ",
  "canvas.compare": "अगल-बगल तुलना करें",
  "canvas.compareCount": "{count} चयनित",
  "canvas.compareDiff": "अंतर हाइलाइट करें",
  "canvas.compareDiffExit": "हाइलाइट से बाहर",
  "canvas.compareDiffFailed":
    "छवि के पिक्सेल पढ़े नहीं जा सके, इसलिए कोई अंतर नहीं निकाला गया।",
  "canvas.compareDiffSummary":
    "{ratio} पिक्सेल भिन्न हैं (सहनशीलता {tolerance}/255)",
  "canvas.compareDiffUnavailable":
    "इन दोनों की पिक्सेल-दर-पिक्सेल तुलना नहीं हो सकती — समान आकार की दो छवियाँ चाहिए।",
  "canvas.compareModeSide": "अगल-बगल",
  "canvas.compareModeSlider": "स्लाइडर",
  "canvas.compareSliderHint": "तुलना के लिए विभाजक खींचें",
  "canvas.compareView": "तुलना दृश्य",
  "canvas.distributeX": "क्षैतिज रूप से वितरित करें",
  "canvas.distributeY": "ऊर्ध्वाधर रूप से वितरित करें",
  "canvas.documents.cancel": "रद्द करें",
  "canvas.documents.create": "नया कैनवास",
  "canvas.documents.current": "मौजूदा कैनवास",
  "canvas.documents.delete": "हटाएँ",
  "canvas.documents.deleteConfirm": "हटाने की पुष्टि करें",
  "canvas.documents.pick": "कैनवास बदलें",
  "canvas.documents.rename": "नाम बदलें",
  "canvas.duplicate": "प्रतिलिपि बनाएँ",
  "canvas.emptyHint":
    "आर्टिफ़ैक्ट जुड़ते ही यहाँ दिखेंगे; ज़ूम, खींचना, बहु-चयन और संरेखण पहले से काम करते हैं।",
  "canvas.emptyTitle": "कैनवास खाली है",
  "canvas.export": "सूची निर्यात करें",
  "canvas.export.failed": "निर्यात विफल: {message}",
  "canvas.export.saved": "{count} प्रविष्टियाँ {name} में निर्यात की गईं",
  "canvas.export.unsupported":
    "यह होस्ट फ़ाइलें सहेज नहीं सकता, इसलिए कुछ भी निर्यात नहीं हुआ",
  "canvas.exportImage.empty": "निर्यात करने के लिए कैनवास पर कुछ नहीं है",
  "canvas.exportImage.saved": "छवि {name} में निर्यात हुई ({width}×{height})",
  "canvas.exportPng": "छवि निर्यात करें (PNG)",
  "canvas.exportSvg": "छवि निर्यात करें (SVG)",
  "canvas.fileCard.open": "व्यूअर में खोलें",
  "canvas.fileCard.openPdf": "PDF पूर्वावलोकन खोलें",
  "canvas.filter.allKinds": "सभी प्रकार",
  "canvas.filter.allSessions": "सभी स्रोत",
  "canvas.filter.selectAll": "फ़िल्टर किए गए {count} चुनें",
  "canvas.fit": "सामग्री के अनुसार",
  "canvas.grid": "ग्रिड",
  "canvas.group.collapse": "समूह समेटें",
  "canvas.group.collapsed": "{count} आइटम समेटे गए",
  "canvas.group.create": "समूह बनाएँ",
  "canvas.group.expand": "फैलाएँ",
  "canvas.group.expandAll": "सभी समूह फैलाएँ",
  "canvas.group.ungroup": "समूह तोड़ें",
  "canvas.hide": "कैनवास से हटाएँ",
  "canvas.inspector.addTag": "लिखें और Enter दबाएँ",
  "canvas.inspector.close": "समेटें",
  "canvas.inspector.name": "नाम",
  "canvas.inspector.note": "टिप्पणी",
  "canvas.inspector.notePlaceholder": "अपने लिए नोट्स (जैसे यह क्यों रखा है)",
  "canvas.inspector.tags": "टैग",
  "canvas.inspector.title": "यह आइटम",
  "canvas.inspector.useDerivedName": "मूल नाम उपयोग करें",
  "canvas.lock": "स्थिति लॉक करें",
  "canvas.mode.pan": "पैन मोड",
  "canvas.mode.select": "चयन मोड",
  "canvas.more": "और क्रियाएँ",
  "canvas.pinToCanvas": "कैनवास पर पिन करें",
  "canvas.restoreHidden": "हटाए गए {count} बहाल करें",
  "canvas.scale.reduced":
    "इस कैनवास में {count} नोड हैं, इसलिए खींचना सहज रखने के लिए ग्रिड और गाइड बंद हैं।",
  "canvas.search.count": "{count} मेल",
  "canvas.search.empty": "कोई मेल नहीं",
  "canvas.search.idle": "शीर्षक, टैग या नोट्स खोजने के लिए लिखें",
  "canvas.search.next": "अगला",
  "canvas.search.placeholder": "कैनवास में खोजें…",
  "canvas.selectionCount": "{total} में से {count} चयनित",
  "canvas.sendToBack": "पीछे भेजें",
  "canvas.snap": "स्नैप",
  "canvas.tidy": "व्यवस्थित करें",
  "canvas.title": "कैनवास",
  "canvas.toolArtifact.file": "फ़ाइल",
  "canvas.toolArtifact.image": "छवि",
  "canvas.toolArtifact.loading": "आर्टिफ़ैक्ट लोड हो रहा है…",
  "canvas.toolArtifact.unreadable": "पढ़ा नहीं जा सका (या फ़ाइल बहुत बड़ी है)",
  "canvas.toolArtifact.video": "वीडियो",
  "canvas.unlock": "अनलॉक करें",
  "canvas.unpinFromCanvas": "अनपिन करें",
  "canvas.video.loading": "प्लेबैक तैयार हो रहा है…",
  "canvas.video.play": "चलाएँ",
  "canvas.video.unavailable.inline":
    "वीडियो इनलाइन डेटा के रूप में आया, जिसे कैनवास नहीं चलाता",
  "canvas.video.unavailable.prepare":
    "वीडियो तैयार नहीं हो सका: फ़ाइल हट गई होगी या पढ़ी नहीं जा सकती",
  "canvas.video.unavailable.remote":
    "रिमोट सत्र के वीडियो यहाँ स्ट्रीम नहीं होते (पूरा डाउनलोड नहीं)",
  "canvas.video.unavailable.service":
    "यह होस्ट वीडियो पूर्वावलोकन नहीं कर सकता (जैसे वेब संस्करण)",
  "canvas.zoomIn": "ज़ूम इन",
  "canvas.zoomOut": "ज़ूम आउट",
  "canvas.zoomReset": "100%",
  "carousel.nextSlide": "अगली स्लाइड",
  "carousel.previousSlide": "पिछली स्लाइड",
  "chat.capsule.activity.cancelled": "रद्द किया गया",
  "chat.capsule.activity.completed": "पूर्ण",
  "chat.capsule.activity.failed": "विफल",
  "chat.capsule.activity.finished": "समाप्त",
  "chat.capsule.activity.history": "गतिविधि इतिहास",
  "chat.capsule.activity.running": "सक्रिय",
  "chat.capsule.activity.stopped": "रोका गया",
  "chat.capsule.activityLabel": "गतिविधि",
  "chat.capsule.branch": "ब्रांच",
  "chat.capsule.fileChanged": "बदला गया",
  "chat.capsule.files": "{count} फ़ाइलें बदली गईं",
  "chat.capsule.files.one": "{count} फ़ाइल बदली गई",
  "chat.capsule.goal.failed": "विफल",
  "chat.capsule.goal.notSatisfied": "पूरा नहीं हुआ",
  "chat.capsule.goal.paused": "रोका गया",
  "chat.capsule.goal.verified": "पूर्ण",
  "chat.capsule.goal.verifying": "सत्यापन हो रहा है",
  "chat.capsule.last-turn": "पिछला टर्न",
  "chat.capsule.staged": "स्टेज किया गया",
  "chat.capsule.todo.completed": "पूर्ण",
  "chat.capsule.todo.pending": "लंबित",
  "chat.capsule.todo.running": "प्रगति पर",
  "chat.capsule.unstaged": "स्टेज नहीं किया गया",
  "chat.agentSwitch.failed": "एजेंट बदला नहीं जा सका",
  "chat.agentSwitch.success": "{provider} पर स्विच हो गया",
  "chat.agentSwitch.switchTo": "{provider}",
  "chat.annotation.action": "एनोटेट करें",
  "chat.annotation.assignNone": "अनासाइन किया गया",
  "chat.annotation.assignTo": "को असाइन करें",
  "chat.annotation.assigned": "असाइन किया गया",
  "chat.annotation.assignedToYou": "मुझे असाइन किया गया",
  "chat.annotation.empty": "अभी कोई एनोटेशन नहीं।",
  "chat.annotation.mark": "चिह्नित करें",
  "chat.annotation.markLabel": "चिह्नित",
  "chat.annotation.overview.kind.assign": "असाइनमेंट",
  "chat.annotation.overview.kind.mark": "चिह्न",
  "chat.annotation.overview.remove": "नोट हटाएँ",
  "chat.annotation.overview.resolve": "हल किया हुआ चिह्नित करें",
  "chat.annotation.overview.resolved": "हल हो गया",
  "chat.annotation.overview.self": "मैं",
  "chat.annotation.overview.summary": "{open} खुले / कुल {total}",
  "chat.annotation.overview.title": "सहयोग नोट्स",
  "chat.annotation.overview.unresolve": "फिर से खोलें",
  "chat.annotation.placeholder": "एनोटेशन लिखें…",
  "chat.annotation.resolve": "हल किया हुआ चिह्नित करें",
  "chat.annotation.submit": "एनोटेशन जोड़ें",
  "chat.annotation.title": "इस संदेश पर एनोटेशन",
  "chat.annotation.unmark": "चिह्न हटाएँ",
  "chat.annotation.unresolve": "हल किया हुआ न मानें",
  "chat.apiRetryStatus": "फिर से कनेक्ट हो रहा है... {attempt}/{maxRetries}",
  "chat.askQuestion.asked": "पूछा गया",
  "chat.askQuestion.asking": "सवाल पूछे जा रहे हैं",
  "chat.askQuestion.autoContinued": "जवाब नहीं मिला, अपने आप जारी रखा गया",
  "chat.askQuestion.noAnswerProvided": "कोई जवाब नहीं दिया गया",
  "chat.askQuestion.questionsCount": "{count} सवाल",
  "chat.attachments.add": "अटैचमेंट जोड़ें",
  "chat.attachments.add.description":
    "मौजूदा संदेश में फ़ाइलें अटैच करें। आप सीधे इमेज भी पेस्ट कर सकते हैं।",
  "chat.attachments.clipboardText": "पेस्ट किया गया टेक्स्ट",
  "chat.attachments.clipboardText.description": "{lineCount} पंक्तियाँ",
  "chat.attachments.dragHint": "अटैचमेंट जोड़ने के लिए यहाँ छोड़ें",
  "chat.attachments.maxFileSize":
    "हर अटैचमेंट का आकार {sizeMb} MB या इससे कम होना चाहिए",
  "chat.attachments.maxFiles": "आप अधिकतम {count} अटैचमेंट जोड़ सकते हैं",
  "chat.attachments.missingInlineImageContent":
    "इमेज अटैचमेंट {filename} की फ़ाइल का डेटा नहीं मिला। कृपया इसे फिर से जोड़ें।",
  "chat.attachments.missingInlinePdfContent":
    "PDF अटैचमेंट {filename} की फ़ाइल का डेटा नहीं मिला। कृपया इसे फिर से जोड़ें।",
  "chat.attachments.oversizedInlineImage":
    "इमेज अटैचमेंट {filename} बहुत बड़ा है ({size})। इसे कंप्रेस करके {maxSize} या इससे छोटा करें और फिर कोशिश करें।",
  "chat.attachments.oversizedInlinePdf":
    "PDF अटैचमेंट {filename} बहुत बड़ा है ({size})। इसे कंप्रेस करके {maxSize} या इससे छोटा करें और फिर कोशिश करें।",
  "chat.attachments.oversizedInlineVideo":
    "वीडियो अटैचमेंट {filename} बहुत बड़ा है ({size})। इसे कंप्रेस करके {maxSize} या इससे छोटा करें और फिर कोशिश करें।",
  "chat.attachments.preview.attachmentUnavailable":
    "इस अटैचमेंट का प्रीव्यू अब उपलब्ध नहीं है।",
  "chat.attachments.preview.loading": "इमेज का प्रीव्यू लोड हो रहा है...",
  "chat.attachments.preview.open": "इमेज का प्रीव्यू खोलें",
  "chat.attachments.preview.openFile": "फ़ाइल का प्रीव्यू खोलें",
  "chat.attachments.preview.openPdf": "PDF का प्रीव्यू खोलें",
  "chat.attachments.preview.openText": "टेक्स्ट अटैचमेंट खोलें",
  "chat.attachments.preview.openVideo": "वीडियो का प्रीव्यू खोलें",
  "chat.attachments.preview.pdfLoading": "PDF का प्रीव्यू लोड हो रहा है...",
  "chat.attachments.preview.pdfUnavailable":
    "इस PDF का प्रीव्यू अब उपलब्ध नहीं है।",
  "chat.attachments.preview.title": "इमेज का प्रीव्यू",
  "chat.attachments.preview.unavailable":
    "इस इमेज का प्रीव्यू अब उपलब्ध नहीं है।",
  "chat.attachments.preview.videoLoading":
    "वीडियो का प्रीव्यू लोड हो रहा है...",
  "chat.attachments.preview.videoUnavailable":
    "इस वीडियो का प्रीव्यू अब उपलब्ध नहीं है।",
  "chat.attachments.preview.videoUnsupported":
    "आप यह वीडियो भेज सकते हैं, लेकिन यह डिवाइस इसके फ़ॉर्मैट या कोडेक का प्रीव्यू नहीं दिखा सकता।",
  "chat.attachments.readFailed": "अटैचमेंट पढ़ा नहीं जा सका: {message}",
  "chat.attachments.remove": "अटैचमेंट हटाएँ",
  "chat.attachments.restoreDropped":
    "रीस्टार्ट के बाद ड्राफ़्ट के कुछ अटैचमेंट बहाल नहीं हो सके। कृपया इन्हें फिर से जोड़ें: {filenames}",
  "chat.attachments.topicHistory": "विषय का इतिहास · {count} संदेश",
  "chat.attachments.unreadable.malformedData":
    "अटैचमेंट {filename} में अमान्य डेटा है। कृपया इसे फिर से जोड़ें।",
  "chat.attachments.unreadable.missingContent":
    "अटैचमेंट {filename} में पढ़ने लायक कोई सामग्री नहीं है। कृपया इसे फिर से जोड़ें।",
  "chat.attachments.unreadable.readFailed":
    "अटैचमेंट {filename} पढ़ा नहीं जा सका। कृपया इसे फिर से जोड़ें।",
  "chat.attachments.upload.committing": "अपलोड पूरा हो रहा है",
  "chat.attachments.upload.failed": "अपलोड नहीं हो सका: {message}",
  "chat.attachments.upload.queued": "अपलोड का इंतज़ार है",
  "chat.attachments.upload.ready": "अपलोड पूरा हुआ",
  "chat.attachments.upload.remoteMaterializationRequired":
    "यह रिमोट अटैचमेंट स्टेज नहीं किया जा सका, इसलिए इसका लोकल पाथ नहीं भेजा गया।",
  "chat.attachments.upload.retry": "फिर से अपलोड करें",
  "chat.attachments.upload.runtimeRestarted":
    "रनटाइम रीस्टार्ट होने से यह अटैचमेंट अमान्य हो गया",
  "chat.attachments.upload.uploading": "अपलोड हो रहा है: {progress}%",
  "chat.attachments.upload.waitingSession": "सेशन का इंतज़ार है",
  "chat.backgroundResult.workflow.answered": "सबएजेंट के सवाल का जवाब दिया गया",
  "chat.backgroundResult.workflow.artifacts.more": "+{count}",
  "chat.backgroundResult.workflow.asked": "सबएजेंट ने एक सवाल पूछा",
  "chat.backgroundResult.workflow.completed": "वर्कफ़्लो पूरा हुआ",
  "chat.backgroundResult.workflow.errored": "वर्कफ़्लो में त्रुटि आई",
  "chat.backgroundResult.workflow.hole.filled": "खाली जगह भर दी गई",
  "chat.backgroundResult.workflow.hole.left": "वर्कफ़्लो ने एक जगह खाली छोड़ी",
  "chat.backgroundResult.workflow.hole.waiting":
    "वर्कफ़्लो को कोड का इंतज़ार है",
  "chat.backgroundResult.workflow.stall": "वर्कफ़्लो मॉडल की प्रतीक्षा में है",
  "chat.backgroundResult.workflow.stall.body":
    "पिछले {minutes} मिनट में इस रन का कोई भी मॉडल अनुरोध सफल नहीं हुआ। रन अब भी चल रहा है और बैकऑफ़ के साथ फिर से कोशिश कर रहा है। अगर अब इसकी ज़रूरत नहीं है, तो इसे रन कार्ड से रोकें।",
  "chat.backgroundResult.workflow.stall.cap":
    "एक साथ चलने वाले कामों की अधिकतम संख्या",
  "chat.backgroundResult.workflow.stall.reason": "दोबारा कोशिश की वजह",
  "chat.backgroundResult.workflow.stopped": "वर्कफ़्लो रुक गया",
  "chat.backgroundResult.workflow.waiting": "सबएजेंट जवाब की प्रतीक्षा में है",
  "chat.changeSummary.collapse": "बदली गई फ़ाइलों की सूची समेटें",
  "chat.changeSummary.diffUnavailable":
    "इस डिफ़ का प्रीव्यू अभी उपलब्ध नहीं है।",
  "chat.changeSummary.expand": "बदली गई फ़ाइलों की सूची फैलाएँ",
  "chat.changeSummary.filesChanged.one": "{count} फ़ाइल बदली गई",
  "chat.changeSummary.filesChanged.other": "{count} फ़ाइलें बदली गईं",
  "chat.changeSummary.openInEditor": "एडिटर में खोलें",
  "chat.changeSummary.reapply": "फिर से लागू करें",
  "chat.changeSummary.reverted": "पूर्ववत किया गया",
  "chat.changeSummary.review": "समीक्षा करें",
  "chat.changeSummary.rewind": "पूर्ववत करें",
  "chat.changeSummary.rewindDialog.cannotApply":
    "कम से कम एक फ़ाइल के बदलाव पूर्ववत करना असुरक्षित है, इसलिए किसी भी फ़ाइल में कुछ नहीं लिखा गया।",
  "chat.changeSummary.rewindDialog.confirm": "फ़ाइलों के बदलाव पूर्ववत करें",
  "chat.changeSummary.rewindDialog.description":
    "लिखने से पहले Quin फ़ाइलों की मौजूदा सामग्री दोबारा जाँचता है। अगर किसी दूसरे प्रोसेस ने कोई फ़ाइल बदली है, तो किसी भी फ़ाइल में कुछ नहीं लिखा जाएगा।",
  "chat.changeSummary.rewindDialog.error":
    "फ़ाइल के बदलाव पूर्ववत करने का अनुरोध विफल रहा। फिर कोशिश करें।",
  "chat.changeSummary.rewindDialog.ignoredTitle": "अनदेखे किए गए: {count}",
  "chat.changeSummary.rewindDialog.loading":
    "जाँचा जा रहा है कि किन फ़ाइलों के बदलाव पूर्ववत किए जा सकते हैं...",
  "chat.changeSummary.rewindDialog.noPreview":
    "अभी कोई प्रीव्यू उपलब्ध नहीं है।",
  "chat.changeSummary.rewindDialog.noSafeFiles":
    "किसी भी फ़ाइल के बदलाव सुरक्षित रूप से पूर्ववत नहीं किए जा सकते।",
  "chat.changeSummary.rewindDialog.noUnsafeFiles":
    "ऐसी कोई फ़ाइल नहीं मिली जिसके बदलाव पूर्ववत करना असुरक्षित हो।",
  "chat.changeSummary.rewindDialog.operationCount": "{count} बदलाव",
  "chat.changeSummary.rewindDialog.reason.bashIgnored":
    "bash/shell का बदलाव अनदेखा किया गया",
  "chat.changeSummary.rewindDialog.reason.checkpointMissing":
    "चेकपॉइंट नहीं मिला",
  "chat.changeSummary.rewindDialog.reason.checkpointUnreadable":
    "चेकपॉइंट पढ़ा नहीं जा सका",
  "chat.changeSummary.rewindDialog.reason.externalModified":
    "फ़ाइल बाहर से बदली गई",
  "chat.changeSummary.rewindDialog.reason.fileReadFailed":
    "मौजूदा फ़ाइल पढ़ी नहीं जा सकी",
  "chat.changeSummary.rewindDialog.reason.unsupportedCheckpoint":
    "पुराना चेकपॉइंट सुरक्षित रूप से बहाल नहीं किया जा सकता",
  "chat.changeSummary.rewindDialog.safeTitle":
    "सुरक्षित रूप से पूर्ववत किए जा सकने वाले: {count}",
  "chat.changeSummary.rewindDialog.title": "फ़ाइलों के बदलाव पूर्ववत करें",
  "chat.changeSummary.rewindDialog.unsafeTitle":
    "जिन्हें पूर्ववत करना असुरक्षित है: {count}",
  "chat.codeCommentCards.collapseAll": "टिप्पणियाँ समेटें",
  "chat.codeCommentCards.expandAll": "{count} टिप्पणियाँ दिखाएँ",
  "chat.codeCommentCards.openReview": "{title} का कोड रिव्यू खोलें",
  "chat.codeComments.many": "{count} टिप्पणियाँ",
  "chat.codeComments.one": "1 टिप्पणी",
  "chat.codeComments.remove": "कोड की टिप्पणियाँ हटाएँ",
  "chat.compact.duplicateBlocked":
    "कॉन्टेक्स्ट कंप्रेशन पहले से चल रहा है या कतार में है।",
  "chat.compact.queued":
    "कॉन्टेक्स्ट कंप्रेशन कतार में है। अपनी बारी पर शुरू होगा।",
  "chat.compact.runningBlocked":
    "मौजूदा टास्क पूरा होने के बाद कॉन्टेक्स्ट कंप्रेस करें।",
  "chat.composer.actionMenu": "कॉन्टेक्स्ट जोड़ें",
  "chat.composer.addSection": "जोड़ें",
  "chat.composer.addWorkflow": "वर्कफ़्लो",
  "chat.composer.attachment": "अटैचमेंट",
  "chat.composer.backgroundWorks.ariaLabel":
    "चल रहे पृष्ठभूमि कार्य खोलें: {bashCount} Bash, {workflowCount} वर्कफ़्लो, {subagentCount} सबएजेंट, कुल {count}",
  "chat.composer.backgroundWorks.tooltipAgent": "चल रहे एजेंट खोलें",
  "chat.composer.backgroundWorks.tooltipMixed": "चल रहे टर्मिनल और एजेंट खोलें",
  "chat.composer.backgroundWorks.tooltipTerminal": "चल रहे टर्मिनल खोलें",
  "chat.composer.backgroundWorks.tooltipWorkflow": "चल रहे वर्कफ़्लो खोलें",
  "chat.composer.backgroundWorks.tooltipWorkflowDetails":
    "वर्कफ़्लो विवरण खोलें",
  "chat.composer.capabilityShortcut": "क्षमताएँ चुनें",
  "chat.composer.contextSearchHint":
    "प्लगइन, फ़ाइलें और चैट खोजने के लिए टाइप करें",
  "chat.composer.contextShortcut": "कॉन्टेक्स्ट जोड़ें",
  "chat.composer.draftRuntimeRebuilding":
    "सेशन फिर से बनाया जा रहा है, कृपया प्रतीक्षा करें",
  "chat.composer.inputPrediction.acceptHint": "इनपुट अनुमान स्वीकारें",
  "chat.composer.insertMentionShortcut":
    "कॉन्टेक्स्ट जोड़ने के लिए @ इस्तेमाल करें",
  "chat.composer.insertSessionShortcut": "# से सेशन जोड़ें",
  "chat.composer.insertSkillShortcut": "स्किल चुनने के लिए $ इस्तेमाल करें",
  "chat.composer.insertSlashShortcut": "क्षमताएँ चुनने के लिए / इस्तेमाल करें",
  "chat.composer.skillShortcut": "स्किल चुनें",
  "chat.composer.voice.autoSend.countdown": "{seconds} सेकंड में भेजा जाएगा",
  "chat.composer.voice.autoSend.undo": "पूर्ववत करें",
  "chat.composer.voice.autoSend.undoLabel":
    "स्वतः भेजना रद्द करें ({seconds} सेकंड शेष)",
  "chat.composer.voice.autoSend.undoWindow":
    "ट्रांसक्राइब हो गया: {seconds} सेकंड में स्वतः भेजा जाएगा। आप पूर्ववत कर सकते हैं।",
  "chat.composer.voice.autoSendHeld":
    "स्वतः नहीं भेजा जा सका — ट्रांसक्रिप्ट इनपुट बॉक्स में प्रतीक्षा कर रही है।",
  "chat.composer.voice.error.invalidAudio":
    "रिकॉर्डिंग डेटा अधूरा है। फिर से रिकॉर्ड करें।",
  "chat.composer.voice.error.noAudio":
    "कोई ऑडियो रिकॉर्ड नहीं हुआ। माइक्रोफ़ोन जाँचें और फिर प्रयास करें।",
  "chat.composer.voice.error.noDevice":
    "कोई माइक्रोफ़ोन नहीं मिला। डिवाइस जोड़ें और फिर प्रयास करें।",
  "chat.composer.voice.error.permissionDenied":
    "माइक्रोफ़ोन एक्सेस अस्वीकृत। सिस्टम सेटिंग्स में Quin Work को माइक्रोफ़ोन उपयोग करने दें, फिर प्रयास करें।",
  "chat.composer.voice.error.tooLarge":
    "रिकॉर्डिंग बहुत बड़ी है (प्रति रिकॉर्डिंग अधिकतम {limit} KB)। इसे छोटे हिस्सों में रिकॉर्ड करें।",
  "chat.composer.voice.error.transcribeFailed":
    "ट्रांसक्रिप्शन विफल। सेटिंग्स में जाँचें कि किसी मॉडल प्रदाता की “वाणी से पाठ” क्षमता चालू है।",
  "chat.composer.voice.error.unsupported":
    "आवाज़ इनपुट उपलब्ध नहीं: यह वातावरण ऑडियो रिकॉर्ड नहीं कर सकता।",
  "chat.composer.voice.error.writeFailed":
    "रिकॉर्डिंग कार्यक्षेत्र में नहीं लिखी जा सकी (अनुमतियाँ या डिस्क)।",
  "chat.composer.voice.hotkeyHint": "(या {hotkey} दबाएँ)",

  "chat.composer.voice.holdHint": "वॉइस इनपुट — दायाँ Alt दबाए रखें",

  "launcher.shortcutAltLeft": "बायाँ Alt",

  "launcher.shortcutAltRight": "दायाँ Alt",

  "chat.composer.voice.notConfigured": "वाक् पहचान कॉन्फ़िगर नहीं है। रिकॉर्ड करने से पहले सेटिंग्स › वॉइस में स्थानीय ट्रांसक्रिप्शन चालू करें, या सेटिंग्स › मॉडल में मॉडल क्षमताओं के अंतर्गत “वाक् पहचान (ASR)” चुनें।",

  "chat.composer.voice.goSettings": "सेटिंग्स खोलें",
  "chat.composer.voice.privacy.lan":
    "आपकी रिकॉर्डिंग केवल निजी नेटवर्क एंडपॉइंट {host} पर जाती है — यह आपका नेटवर्क कभी नहीं छोड़ती",
  "chat.composer.voice.privacy.machine":
    "आपकी रिकॉर्डिंग केवल स्थानीय एंडपॉइंट {host} पर जाती है — यह इस मशीन से बाहर कभी नहीं जाती",
  "chat.composer.voice.privacy.providers":
    "आपकी रिकॉर्डिंग आपके कॉन्फ़िगर किए गए ट्रांसक्रिप्शन प्रदाताओं में से किसी एक पर अपलोड होगी: {labels}",
  "chat.composer.voice.privacy.public": "आपकी रिकॉर्डिंग {host} पर अपलोड होगी",
  "chat.composer.voice.recording":
    "{elapsed} रिकॉर्ड हो रहा है — रोककर ट्रांसक्राइब करने के लिए क्लिक करें; रद्द करने के लिए Alt+क्लिक",
  "chat.composer.voice.start": "आवाज़ इनपुट (शॉर्टकट)",
  "chat.composer.voice.transcribing": "ट्रांसक्राइब हो रहा है…",
  "chat.composer.workspaceFileDragHint":
    "इस फ़ाइल या फ़ोल्डर का उल्लेख करने के लिए यहाँ छोड़ें",
  "chat.composerEdit.applyQueue.cancel": "केवल यह संदेश",
  "chat.composerEdit.applyQueue.confirm": "कतार पर लागू करें",
  "chat.composerEdit.applyQueue.failed":
    "कतार के संदेशों पर बदलाव लागू नहीं हो सके",
  "chat.composerEdit.applyQueue.mode":
    "आपने अनुमति बदलकर {mode} कर दी है। क्या यह बदलाव कतार के सभी संदेशों पर भी लागू करें?",
  "chat.composerEdit.applyQueue.model":
    "आपने मॉडल बदलकर {model} कर दिया है। क्या यह बदलाव कतार के सभी संदेशों पर भी लागू करें?",
  "chat.composerEdit.applyQueue.modelAndMode":
    "आपने अनुमति बदलकर {mode} और मॉडल बदलकर {model} कर दिया है। क्या ये बदलाव कतार के सभी संदेशों पर भी लागू करें?",
  "chat.composerEdit.applyQueue.title": "कतार के संदेशों पर लागू करें?",
  "chat.composerEdit.busy":
    "संपादित करने से पहले संदेश भेजे जाने या अपलोड पूरा होने का इंतज़ार करें।",
  "chat.composerEdit.editingQueueItem":
    "आप कतार में मौजूद एक संदेश संपादित कर रहे हैं",
  "chat.composerEdit.editingUserQuery":
    "आप अपना आखिरी संदेश संपादित कर रहे हैं",
  "chat.composerEdit.inComposerHint": "नीचे संपादन जारी है",
  "chat.composerEdit.invalid.editLockLost":
    "दूसरे डिवाइस से संपादन लॉक हटा दिया गया है। भेजने पर नया संदेश बनेगा।",
  "chat.composerEdit.invalid.notLatest":
    "यह अब आखिरी संदेश नहीं है। भेजने पर नया संदेश बनेगा।",
  "chat.composerEdit.invalid.queueItemRemoved":
    "यह संदेश अब कतार में नहीं है। भेजने पर नया संदेश बनेगा।",
  "chat.composerEdit.kindMismatch.goal":
    "लक्ष्य वाले संदेश की शुरुआत में /goal रखना ज़रूरी है।",
  "chat.composerEdit.kindMismatch.text":
    "सामान्य संदेश को /goal कमांड में नहीं बदला जा सकता।",
  "chat.composerEdit.lockFailed.generic":
    "यह संदेश संपादित नहीं हो सका। फिर कोशिश करें।",
  "chat.composerEdit.lockFailed.locked":
    "यह संदेश किसी दूसरी विंडो या डिवाइस पर संपादित किया जा रहा है।",
  "chat.composerEdit.lockFailed.reserved":
    "यह संदेश भेजा जा रहा है। इसे संपादित नहीं किया जा सकता।",
  "chat.composerEdit.saveFailed": "बदलाव सहेजा नहीं जा सका। फिर कोशिश करें।",
  "chat.composerEdit.switchConfirm": "बदलाव छोड़कर दूसरे संदेश पर जाएँ",
  "chat.composerEdit.switchDescription":
    "दूसरे संदेश पर जाने से आपके मौजूदा बदलाव हट जाएँगे।",
  "chat.composerEdit.switchTitle": "मौजूदा बदलाव छोड़ें?",
  "chat.contextCompaction.completed": "कॉन्टेक्स्ट कंप्रेस हो गया",
  "chat.contextCompaction.completedAuto": "कॉन्टेक्स्ट अपने आप कंप्रेस हो गया",
  "chat.contextCompaction.failed": "कॉन्टेक्स्ट कंप्रेस नहीं हो सका",
  "chat.contextCompaction.interrupted": "कॉन्टेक्स्ट कंप्रेशन बीच में रुक गया",
  "chat.contextCompaction.retry": "फिर कोशिश करें",
  "chat.contextCompaction.retrying":
    "कॉन्टेक्स्ट कंप्रेस करने की फिर कोशिश हो रही है ({attempt}/{maxAttempts})",
  "chat.contextCompaction.skipped":
    "कॉन्टेक्स्ट अप टू डेट है। कंप्रेस करने की ज़रूरत नहीं है",
  "chat.contextCompaction.started": "कॉन्टेक्स्ट कंप्रेस हो रहा है",
  "chat.contextOptimization.completed": "बातचीत को ऑप्टिमाइज़ कर दिया गया",
  "chat.contextOptimization.failed": "बातचीत को ऑप्टिमाइज़ नहीं किया जा सका",
  "chat.contextOptimization.interrupted": "बातचीत का ऑप्टिमाइज़ेशन रुक गया",
  "chat.contextOptimization.skipped":
    "बातचीत को ऑप्टिमाइज़ करने की ज़रूरत नहीं है",
  "chat.contextOptimization.started": "बातचीत को ऑप्टिमाइज़ किया जा रहा है",
  "chat.contextUsage": "कॉन्टेक्स्ट उपयोग: {total} में से {used}",
  "chat.contextUsage.breakdown": "कॉन्टेक्स्ट के स्रोत",
  "chat.contextUsage.breakdown.mcpTools": "MCP टूल्स",
  "chat.contextUsage.breakdown.messages": "संदेश",
  "chat.contextUsage.breakdown.metaUserContext": "मेटा कॉन्टेक्स्ट",
  "chat.contextUsage.breakdown.skills": "स्किल्स",
  "chat.contextUsage.breakdown.systemPrompt": "सिस्टम प्रॉम्प्ट",
  "chat.contextUsage.breakdown.systemTools": "सिस्टम टूल्स",
  "chat.contextUsage.breakdown.toolPrompt": "टूल प्रॉम्प्ट",
  "chat.contextUsage.cacheHitRate": "औसत कैश हिट दर",
  "chat.contextUsage.compress": "कंप्रेस करें",
  "chat.contextUsage.compressDescription":
    "मौजूदा कॉन्टेक्स्ट को कंप्रेस करने के लिए {command} भेजें",
  "chat.contextUsage.title": "कॉन्टेक्स्ट विंडो",
  "chat.contextUsageDescription":
    "प्रॉम्प्ट का टेक्स्ट, टूल कॉल और जवाब इसी कॉन्टेक्स्ट विंडो का उपयोग करते हैं।",
  "chat.cuaPermission.openAccessibility": "सुलभता सेटिंग्स खोलें",
  "chat.cuaPermission.openFailed":
    "CUA की अनुमति सेटिंग्स नहीं खुल सकीं: {error}",
  "chat.cuaPermission.openScreenRecording": "स्क्रीन रिकॉर्डिंग सेटिंग्स खोलें",
  "chat.cuaPermission.opening": "खुल रहा है...",
  "chat.cuaReadiness.toolsNotLoaded":
    "Quin Computer Use अभी तैयार हो रहा है। इसके सभी टूल अभी लोड नहीं हुए हैं (लोड हुए: {count})। नीचे दी गई अनुमतियाँ दें। हेल्पर तैयार होते ही टूल दिखाई देंगे।",
  "chat.cuaReadiness.toolsPreparing":
    "Quin Computer Use अभी तैयार हो रहा है। इसके टूल अभी लोड नहीं हुए हैं। नीचे दी गई अनुमतियाँ दें। हेल्पर तैयार होते ही टूल दिखाई देंगे।",
  "chat.draft.suggestedPrompt.createPdf": "PDF बनाएँ",
  "chat.draft.suggestedPrompt.createPdf.prompt":
    "मौजूदा वर्कस्पेस की सामग्री के आधार पर एक PDF दस्तावेज़ बनाएँ।",
  "chat.draft.suggestedPrompt.plugin.documentSkills": "दस्तावेज़ स्किल्स",
  "chat.draft.suggestedPrompt.plugin.github": "GitHub",
  "chat.draft.suggestedPrompt.pluginFlow.checking":
    "प्लगइन की स्थिति जाँची जा रही है...",
  "chat.draft.suggestedPrompt.pluginFlow.confirm": "पुष्टि करें",
  "chat.draft.suggestedPrompt.pluginFlow.enableConfirmation":
    "{pluginLabel} प्लगइन सक्षम करें",
  "chat.draft.suggestedPrompt.pluginFlow.enableFailed":
    "प्लगइन सक्षम नहीं हो सका",
  "chat.draft.suggestedPrompt.pluginFlow.enableSucceeded":
    "प्लगइन सक्षम हो गया",
  "chat.draft.suggestedPrompt.pluginFlow.enabling": "प्लगइन सक्षम हो रहा है...",
  "chat.draft.suggestedPrompt.pluginFlow.installConfirmation":
    "{pluginLabel} प्लगइन इंस्टॉल करें",
  "chat.draft.suggestedPrompt.pluginFlow.installFailed":
    "प्लगइन इंस्टॉल नहीं हो सका",
  "chat.draft.suggestedPrompt.pluginFlow.installFailureToast":
    "{pluginLabel} इंस्टॉल नहीं हो सका: {error}",
  "chat.draft.suggestedPrompt.pluginFlow.installReturnedEmpty":
    "नतीजे में कोई इंस्टॉल किया हुआ प्लगइन नहीं मिला",
  "chat.draft.suggestedPrompt.pluginFlow.installSucceeded":
    "इंस्टॉलेशन सफल रहा",
  "chat.draft.suggestedPrompt.pluginFlow.installTimedOut":
    "इंस्टॉलेशन की समय सीमा समाप्त हो गई",
  "chat.draft.suggestedPrompt.pluginFlow.installing":
    "प्लगइन इंस्टॉल हो रहा है...",
  "chat.draft.suggestedPrompt.pluginUnavailable":
    "{pluginLabel} प्लगइन सक्षम या इंस्टॉल नहीं है",
  "chat.draft.suggestedPrompt.recentCommits":
    "पिछले 7 दिनों के कमिट की समीक्षा करें",
  "chat.draft.suggestedPrompt.recentCommits.prompt":
    "इस वर्कस्पेस में पिछले 7 दिनों के Git कमिट की समीक्षा करें, मुख्य बदलावों का सार दें और संभावित जोखिम बताएँ।",
  "chat.edit.resetConversationAndFiles": "फ़ाइलें भी रीसेट करें",
  "chat.edit.resetConversationAndFiles.available":
    "इस टर्न की फ़ाइलें बहाल करें, बातचीत रीसेट करें और भेजें",
  "chat.edit.resetConversationAndFiles.noFiles":
    "इस टर्न में फ़ाइलों का कोई बदलाव पूर्ववत नहीं किया जा सकता",
  "chat.edit.resetConversationAndFiles.reverted":
    "इस टर्न में फ़ाइलों में हुए बदलाव पहले ही पूर्ववत किए जा चुके हैं",
  "chat.edit.resetConversationAndFiles.running":
    "मौजूदा काम रुकने तक इंतज़ार करें",
  "chat.edit.resetConversationAndFiles.tooltip":
    "भेजते समय इस टर्न में फ़ाइलों में हुए बदलाव पूर्ववत करें",
  "chat.edit.resetConversationAndFiles.unavailable":
    "सेशन चल रहा है या कोई अनुरोध लंबित है। पूरा होने के बाद आप बदलाव पूर्ववत कर सकते हैं।",
  "chat.edit.workspaceConflict.conversationOnly":
    "सिर्फ़ चैट रीसेट करें और भेजें",
  "chat.edit.workspaceConflict.description":
    "बातचीत के इतिहास में कोई बदलाव नहीं हुआ। जिन फ़ाइलों में टकराव है या जिन्हें अनदेखा किया गया है, उनकी समीक्षा करें। फिर सिर्फ़ बातचीत रीसेट करें या रद्द करें।",
  "chat.edit.workspaceConflict.title":
    "फ़ाइलें सुरक्षित रूप से रीसेट नहीं की जा सकीं",
  "chat.elicitation.collapseDialog": "सवाल का डायलॉग समेटें",
  "chat.elicitation.collapseQuestion": "सवाल का विवरण समेटें",
  "chat.elicitation.continue": "जारी रखें",
  "chat.elicitation.countdownSeconds": "{seconds} सेकंड",
  "chat.elicitation.customAnswer": "अपना जवाब",
  "chat.elicitation.customAnswer.placeholder": "अपना जवाब दर्ज करें...",
  "chat.elicitation.dismiss": "बंद करें",
  "chat.elicitation.expandDialog": "सवाल का डायलॉग फैलाएँ",
  "chat.elicitation.expandQuestion": "सवाल का पूरा विवरण दिखाएँ",
  "chat.elicitation.keyboardHint":
    "विकल्प तक जाने के लिए Tab या तीर वाली कुंजियों का इस्तेमाल करें, फिर उसे चुनने के लिए Enter या Space दबाएँ",
  "chat.elicitation.nextQuestion": "अगला सवाल",
  "chat.elicitation.noAnswerProvided": "कोई जवाब नहीं दिया गया",
  "chat.elicitation.noQuestions": "कोई सवाल उपलब्ध नहीं है।",
  "chat.elicitation.planApproval.approve": "मंज़ूरी दें",
  "chat.elicitation.planApproval.approveDescription":
    "प्लान मोड से बाहर निकलें और प्लान पर काम शुरू करें।",
  "chat.elicitation.previousQuestion": "पिछला सवाल",
  "chat.elicitation.review": "समीक्षा करें",
  "chat.elicitation.submit": "सबमिट करें",
  "chat.elicitation.title": "इनपुट चाहिए",
  "chat.empty.cliMenu": "CLI चुनें",
  "chat.empty.createWorkspace.error.createFailed": "वर्कस्पेस नहीं बन सका।",
  "chat.empty.createWorkspace.error.required":
    "वर्कस्पेस का नाम देना ज़रूरी है।",
  "chat.empty.createWorkspace.error.separator":
    "वर्कस्पेस के नाम में / या \\ नहीं हो सकता।",
  "chat.empty.createWorkspace.locationHint": "स्थान: {path}",
  "chat.empty.createWorkspace.placeholder": "वर्कस्पेस का नाम",
  "chat.empty.createWorkspace.title": "वर्कस्पेस बनाएँ",
  "chat.empty.description": "{workspace} में नया टास्क शुरू करें",
  "chat.empty.description.afterWorkspace": "",
  "chat.empty.description.beforeWorkspace": "नया टास्क शुरू करें:",
  "chat.empty.detachProject": "मौजूदा प्रोजेक्ट का चयन हटाएँ",
  "chat.empty.greeting.afternoon": "शुभ दोपहर! बाकी काम मुझ पर छोड़ दें।",
  "chat.empty.greeting.evening": "शुभ संध्या! आज आपने अच्छा काम किया।",
  "chat.empty.greeting.lateNight":
    "काफ़ी रात हो गई है। अपना ख़याल रखना याद रखें।",
  "chat.empty.greeting.morning": "सुप्रभात! मैं आपकी कैसे मदद करूँ?",
  "chat.empty.greeting.morningEarly":
    "सुप्रभात! जब आप तैयार हों, मैं तैयार हूँ।",
  "chat.empty.greeting.noon": "दोपहर में थोड़ा ब्रेक लें?",
  "chat.empty.greeting.office": "आज क्या काम है? मुझे सौंप दीजिए।",
  "chat.empty.home": "होम फ़ोल्डर",
  "chat.empty.selectProject": "प्रोजेक्ट चुनें",
  "chat.empty.title": "बातचीत शुरू करें",
  "chat.empty.workOutsideProject": "प्रोजेक्ट के बाहर काम करें",
  "chat.empty.workspaceMenu": "वर्कस्पेस चुनें",
  "chat.empty.workspaceSearchEmpty": "कोई मेल खाता प्रोजेक्ट नहीं मिला",
  "chat.empty.workspaceSearchPlaceholder": "प्रोजेक्ट या डिवाइस खोजें",
  "chat.emptyResult.description":
    "यह टास्क बिना किसी चैट सामग्री के समाप्त हुआ। हो सकता है कि मॉडल का जवाब आने से पहले ही टास्क रोक दिया गया हो।",
  "chat.emptyResult.title": "दिखाने के लिए कोई आउटपुट नहीं है",
  "chat.error.action.refreshQuota": "कोटा रीफ़्रेश करें",
  "chat.error.action.relogin": "फिर से लॉगिन करें",
  "chat.error.action.retryLater": "बाद में फिर कोशिश करें",
  "chat.error.action.switchModel": "मॉडल बदलें",
  "chat.error.collapseDetails": "विवरण छिपाएँ",
  "chat.error.connectionLost": "एजेंट से कनेक्शन टूट गया",
  "chat.error.copyFailed": "त्रुटि का विवरण कॉपी नहीं हो सका: {error}",
  "chat.error.copyFull": "कॉपी करें",
  "chat.error.copyFull.copied": "त्रुटि का पूरा विवरण कॉपी हो गया",
  "chat.error.copyTraceId": "TraceID कॉपी करें",
  "chat.error.dismiss": "त्रुटि संदेश बंद करें",
  "chat.error.expandDetails": "विवरण दिखाएँ",
  "chat.error.feedback": "समस्या की रिपोर्ट करें",
  "chat.error.feedbackOpened":
    "फ़ीडबैक फ़ॉर्म खुल गया है। त्रुटि से जुड़ी जानकारी अटैच है।",
  "chat.error.modelSettings": "मॉडल सेटिंग्स",
  "chat.error.noAvailableModel":
    "कोई मॉडल उपलब्ध नहीं है। अपग्रेड करें या कस्टम मॉडल सेट करें।",
  "chat.error.processExited": "एजेंट की प्रोसेस अचानक बंद हो गई",
  "chat.error.reloginProvider": "{provider} में लॉगिन करें",
  "chat.error.retry": "फिर कोशिश करें",
  "chat.error.sendFailed": "भेजा नहीं जा सका। बाद में फिर कोशिश करें।",
  "chat.error.setModels": "सेट करें",
  "chat.followup.addToQueue": "कतार में जोड़ें",
  "chat.followup.guideCurrent": "मौजूदा रन को दिशा दें",
  "chat.followup.sendNow": "अभी भेजें",
  "chat.generateImage.action": "छवि बनाएँ",
  "chat.generateImage.cost": "लागत {amount}",
  "chat.generateImage.costUnknown":
    "लागत अज्ञात (इस प्रदाता का मूल्य सेट नहीं है)",
  "chat.generateImage.count": "छवियाँ",
  "chat.generateImage.downgraded":
    'बैकअप प्रदाता "{provider}" पर चला गया (पिछला प्रदाता विफल; कुल {tried} आज़माए गए)।',
  "chat.generateImage.failed":
    "छवि निर्माण विफल। लॉग देखें, या अपने प्रदाता के लिए छवि निर्माण क्षमता चालू करें।",
  "chat.generateImage.imageReadFailed": "छवि पढ़ी नहीं जा सकी",
  "chat.generateImage.promptLabel": "प्रॉम्प्ट",
  "chat.generateImage.promptPlaceholder":
    "जो छवि चाहिए उसका वर्णन करें। जैसे कैनवास पर सोती बिल्ली, जलरंग",
  "chat.generateImage.resultLabel": "परिणाम",
  "chat.generateImage.submit": "बनाएँ",
  "chat.generateImage.success": "{count} छवि(याँ) बनीं। {cost}",
  "chat.goal.planModeBlocked":
    "प्लान मोड में लक्ष्य उपलब्ध नहीं है। जारी रखने के लिए मोड बदलें।",
  "chat.goal.runningBlocked": "मौजूदा टास्क पूरा होने के बाद लक्ष्य तय करें।",
  "chat.goalBanner.label": "लक्ष्य",
  "chat.goalVerification.cancelled": "लक्ष्य की पुष्टि बीच में रुक गई",
  "chat.goalVerification.checking": "लक्ष्य की पुष्टि हो रही है",
  "chat.goalVerification.complete":
    "लक्ष्य पूरा हो गया, टास्क समाप्त हो रहा है",
  "chat.goalVerification.incomplete": "लक्ष्य अधूरा है, काम जारी है",
  "chat.goalVerification.openSummary": "सारांश का विस्तार करें",
  "chat.highspeed.cardExpiredFallback":
    "Highspeed कार्ड की वैधता समाप्त हो गई है। इस टर्न का बाकी हिस्सा मूल मॉडल के साथ जारी रहेगा।",
  "chat.highspeed.expiresAt": "Highspeed कार्ड की वैधता {time} पर समाप्त होगी",
  "chat.highspeed.generatedBy": "Highspeed द्वारा जनरेट किया गया",
  "chat.highspeed.label": "Highspeed",
  "chat.highspeed.modelLocked": "Highspeed सक्रिय रहने तक मॉडल लॉक है",
  "chat.highspeed.originalModel": "मूल मॉडल: {model}",
  "chat.highspeed.remainingTime": "बचा हुआ समय: {time}",
  "chat.highspeed.requestFailedFallback":
    "Highspeed फ़िलहाल उपलब्ध नहीं है। इस टर्न का बाकी हिस्सा मूल मॉडल के साथ जारी रहेगा।",
  "chat.highspeed.savedDuration": "लगभग {duration} की बचत",
  "chat.highspeed.share": "इस तेज़ रन को शेयर करें",
  "chat.highspeed.shareAction": "शेयर करें",
  "chat.highspeed.shareFailed": "शेयर नहीं हो सका। बाद में फिर कोशिश करें।",
  "chat.highspeed.statusTag": "HighSpeed",
  "chat.highspeed.viewAction": "देखें",
  "chat.history.duration.day": "दिन",
  "chat.history.duration.hour": "घं.",
  "chat.history.duration.minute": "मि.",
  "chat.history.duration.second": "से.",
  "chat.history.loadOlderMessages": "पुराने संदेश लोड करें",
  "chat.history.loadingOlderMessages": "पुराने संदेश लोड हो रहे हैं...",
  "chat.history.stopped": "रोक दिया गया",
  "chat.history.topicInterrupted": "नया संदेश आने से काम बीच में रुक गया",
  "chat.history.worked": "काम किया",
  "chat.history.workedFor": "{duration} तक काम किया",
  "chat.history.workingFor": "{duration} से काम चल रहा है",
  "chat.hooks.label": "हुक",
  "chat.hooks.source.plugin": "प्लगइन",
  "chat.hooks.source.project": "वर्कस्पेस",
  "chat.hooks.source.user": "उपयोगकर्ता",
  "chat.hooks.state.blocked": "अवरुद्ध",
  "chat.hooks.state.cancelled": "रद्द किया गया",
  "chat.hooks.state.completed": "पूरा हुआ",
  "chat.hooks.state.failed": "विफल",
  "chat.hooks.state.running": "चल रहा है",
  "chat.hooks.state.timedOut": "समय सीमा समाप्त",
  "chat.interactionOrigin.subagent": "सबएजेंट",
  "chat.interactionOrigin.subagent.named": "सबएजेंट · {description}",
  "chat.interactionOrigin.subagent.title": "सबएजेंट का अनुरोध: {agentType}",
  "chat.interactionOrigin.subagent.titleNamed":
    "सबएजेंट का अनुरोध: {agentType} · {description}",
  "chat.loading.working": "काम चल रहा है",
  "chat.longRunning.collapse": "लंबे समय तक चलने वाले टास्क का पैनल समेटें",
  "chat.longRunning.elapsedMinutesSeconds":
    "{minutes} मिनट {seconds} सेकंड से चल रहा है",
  "chat.longRunning.elapsedSeconds": "{seconds} सेकंड से चल रहा है",
  "chat.longRunning.expand": "लंबे समय तक चलने वाले टास्क का पैनल फैलाएँ",
  "chat.mention.back": "श्रेणियों पर वापस जाएँ",
  "chat.mention.category.empty": "उल्लेख के लिए कोई श्रेणी उपलब्ध नहीं है",
  "chat.mention.category.files": "फ़ाइलें",
  "chat.mention.category.files.description":
    "वर्कस्पेस में फ़ाइलें खोजें और उनका संदर्भ जोड़ें",
  "chat.mention.category.files.searching":
    "वर्कस्पेस की फ़ाइलों में “{query}” खोजें",
  "chat.mention.category.loading": "खोज जारी है...",
  "chat.mention.category.results": "{count} मेल खाते परिणाम",
  "chat.mention.emptyResults": "उल्लेख के लिए कोई मेल खाता परिणाम नहीं मिला",
  "chat.mention.files.empty": "कोई मेल खाती फ़ाइल नहीं मिली",
  "chat.mention.files.title": "फ़ाइलें",
  "chat.mention.plugins.conflict": "इसी नाम का एक और प्लगइन चालू है",
  "chat.mention.plugins.empty":
    "संदर्भ जोड़ने के लिए कोई प्लगइन उपलब्ध नहीं है",
  "chat.mention.plugins.title": "प्लगइन",
  "chat.mention.searchHint": "प्लगइन, फ़ाइलें या बातचीत खोजने के लिए टाइप करें",
  "chat.mention.searching": "फ़िल्टर किया जा रहा है: {query}",
  "chat.mention.selectItem": "एडिटर में जोड़ने के लिए कोई आइटम चुनें",
  "chat.mention.sessions.empty": "हाल के सेशन में कोई मेल नहीं मिला",
  "chat.mention.sessions.searchHint": "हाल के सेशन खोजने के लिए टाइप करें",
  "chat.mention.sessions.title": "सेशन",
  "chat.mention.skills.empty": "कोई मेल खाती स्किल नहीं मिली",
  "chat.mention.skills.searchHint": "स्किल खोजने के लिए टाइप करें",
  "chat.mention.skills.title": "स्किल",
  "chat.mention.subagents.empty": "कोई मेल खाता एजेंट नहीं मिला",
  "chat.mention.subagents.title": "एजेंट",
  "chat.mention.title": "उल्लेख",
  "chat.mention.whiteboards.empty": "कोई मेल खाता व्हाइटबोर्ड नहीं मिला",
  "chat.mention.whiteboards.strokeCount": "{count} स्ट्रोक",
  "chat.mention.whiteboards.title": "व्हाइटबोर्ड",
  "chat.message.bodyPreview.loadFull": "पूरा संदेश देखें",
  "chat.message.bodyPreview.loading": "लोड हो रहा है...",
  "chat.message.bodyPreview.notice":
    "यह जवाब बड़ा है। केवल प्रीव्यू दिखाया जा रहा है ({previewBytes} / {fullBytes})।",
  "chat.message.bodyPreview.retry": "लोड नहीं हो सका। फिर कोशिश करें",
  "chat.message.collapse": "समेटें",
  "chat.message.copy": "कॉपी करें",
  "chat.message.copy.copied": "कॉपी किया गया",
  "chat.message.copy.requiresFull": "कॉपी करने से पहले पूरा संदेश लोड करें",
  "chat.message.dislike": "नापसंद करें",
  "chat.message.disliked": "नापसंद किया",
  "chat.message.edit": "संपादित करें",
  "chat.message.expand": "विस्तार करें",
  "chat.message.fork": "फ़ोर्क करें",
  "chat.message.fork.derivedFrom": "बातचीत से फ़ोर्क किया गया",
  "chat.message.fork.derivedFromMissing":
    "पुरानी बातचीत से फ़ोर्क किया गया (ट्रैकिंग की जानकारी खो गई है)",
  "chat.message.fork.failed": "सत्र फ़ोर्क नहीं हो सका: {error}",
  "chat.message.fork.here": "मौजूदा फ़ोल्डर में फ़ोर्क करें",
  "chat.message.fork.hereWorktree": "मौजूदा वर्कट्री में फ़ोर्क करें",
  "chat.message.fork.noCheckpoint": "फ़ोर्क का चेकपॉइंट नहीं मिला",
  "chat.message.fork.parentMissing": "मूल बातचीत अब मौजूद नहीं है",
  "chat.message.fork.targetMessageMissing":
    "मूल संदेश अब बातचीत में मौजूद नहीं है",
  "chat.message.fork.toWorktree": "नए वर्कट्री में फ़ोर्क करें",
  "chat.message.fork.toWorktreeHint": "बिना कमिट किए गए बदलाव भी शामिल हैं",
  "chat.message.fork.unavailable": "टास्क समाप्त होने के बाद फ़ोर्क करें",
  "chat.message.fork.unsupported":
    "मौजूदा एजेंट अभी फ़ोर्क करने की सुविधा नहीं देता",
  "chat.message.fork.worktreeUnsupported":
    "एजेंट का यह वर्शन इसे सपोर्ट नहीं करता",
  "chat.message.forking": "फ़ोर्क हो रहा है...",
  "chat.message.like": "पसंद करें",
  "chat.message.liked": "पसंद किया",
  "chat.message.link.openInQuin": "Quin Work में खोलें",
  "chat.message.mailbox.from": "{sessionId} से नया संदेश",
  "chat.message.restore": "बहाल करें",
  "chat.message.retry": "फिर कोशिश करें",
  "chat.message.sentByScheduledTask": "शेड्यूल किए गए टास्क ने भेजा",
  "chat.message.time.yesterday": "कल {time}",
  "chat.message.toolSlice.loadMore": "और टूल कॉल लोड करें",
  "chat.message.toolSlice.loading": "लोड हो रहा है...",
  "chat.message.toolSlice.notice":
    "कुल {total} टूल कॉल में से {shown} दिखाए जा रहे हैं।",
  "chat.message.toolSlice.retry": "लोड नहीं हो सका। फिर कोशिश करें",
  "chat.message.toolSnapshot.loadAll": "टूल का सारा डेटा लोड करें",
  "chat.message.toolSnapshot.loading": "लोड हो रहा है...",
  "chat.message.toolSnapshot.notice":
    "कुल {toolCount} टूल कॉल ({fullBytes})। प्रीव्यू में {previewBytes} दिखाए जा रहे हैं।",
  "chat.message.toolSnapshot.retry": "लोड नहीं हो सका। फिर कोशिश करें",
  "chat.message.turnSteer.guided": "बातचीत को दिशा दी गई",
  "chat.message.turnSteer.pending": "मौजूदा रन को दिशा देने का इंतज़ार है…",
  "chat.modelChange.switched": "मॉडल बदला: {from} → {to}",
  "chat.modelChange.using": "{model} इस्तेमाल हो रहा है",
  "chat.modelChangeNotice.changed":
    "{fromModel} से {toModel} पर स्विच किया गया",
  "chat.modelSwitch.contextWindowGuard.compress": "कंप्रेस करें",
  "chat.modelSwitch.contextWindowGuard.description":
    "इस बातचीत में {used} टोकन इस्तेमाल हुए हैं। अधिकतम आउटपुट के लिए जगह रखने के बाद {modelName} के कॉन्टेक्स्ट में {target} टोकन की जगह उपलब्ध है, जो इस बातचीत के लिए कम है।\nपहले मौजूदा मॉडल से इस बातचीत को कंप्रेस करें। अगर कंप्रेस किया गया कॉन्टेक्स्ट उपलब्ध जगह में समा जाता है, तो Quin मॉडल बदलने की प्रक्रिया जारी रखेगा।",
  "chat.modelSwitch.contextWindowGuard.runningBlocked":
    "अधिकतम आउटपुट के लिए जगह रखने के बाद नए मॉडल में जितना कॉन्टेक्स्ट उपलब्ध है, यह बातचीत उससे ज़्यादा इस्तेमाल कर चुकी है। मॉडल बदलने से पहले बातचीत को कंप्रेस करना ज़रूरी है। मौजूदा टास्क चल रहा है, इसलिए अभी कंप्रेशन शुरू नहीं हो सकता। टास्क पूरा होने तक प्रतीक्षा करें, फिर मॉडल बदलने की कोशिश करें।",
  "chat.modelSwitch.contextWindowGuard.stillTooLarge":
    "कंप्रेशन के बाद भी इस बातचीत का कॉन्टेक्स्ट नए मॉडल में अधिकतम आउटपुट के लिए जगह रखने के बाद उपलब्ध कॉन्टेक्स्ट से बड़ा है। मॉडल बदलना रद्द कर दिया गया।",
  "chat.modelSwitch.contextWindowGuard.title":
    "मॉडल बदलने से पहले कॉन्टेक्स्ट कंप्रेस करें",
  "chat.officeSuggestions.closeDescription":
    "आप सेटिंग्स में इन्हें फिर से चालू कर सकते हैं।",
  "chat.officeSuggestions.closeError": "सुझाव बंद नहीं हो सके। फिर कोशिश करें।",
  "chat.officeSuggestions.closeTitle": "टास्क के सुझाव बंद करें?",
  "chat.officeSuggestions.refresh": "और दिखाएँ",
  "chat.officeSuggestions.saveError":
    "सुझावों की सेटिंग्स सहेजी नहीं जा सकीं। फिर कोशिश करें।",
  "chat.officeSuggestions.setting": "टास्क के लिए अपने आप सुझाव दें",
  "chat.officeSuggestions.settingDescription": "केवल ऑफ़िस मोड में उपलब्ध है।",
  "chat.pendingCommand.discarded":
    "CLI के रीस्टार्ट होने से पहले भेजा गया इनपुट बातचीत तक नहीं पहुँचा। क्या इसे फिर से भेजना है?",
  "chat.pendingCommand.dismiss": "बाद में",
  "chat.pendingCommand.resend": "फिर से भेजें",
  "chat.permission.allowAlways.description.command":
    "इसी कमांड के लिए दोबारा न पूछें",
  "chat.permission.allowAlways.description.file":
    "इसी फ़ाइल कार्रवाई के लिए दोबारा न पूछें",
  "chat.permission.allowAlways.description.generic":
    "अनुमति के इसी अनुरोध के लिए दोबारा न पूछें",
  "chat.permission.allowAndSwitch": "अनुमति दें और {mode} पर स्विच करें",
  "chat.permission.allowCommand": "इस कमांड को हमेशा अनुमति दें",
  "chat.permission.allowCommand.description":
    "इस प्रोजेक्ट में मेल खाती कमांड के लिए दोबारा न पूछें",
  "chat.permission.allowForProject": "इस प्रोजेक्ट में हमेशा अनुमति दें",
  "chat.permission.allowForSession": "इस सेशन के लिए अनुमति दें",
  "chat.permission.allowOnce.description": "सिर्फ़ इस बार अनुमति दें",
  "chat.permission.approve": "अनुमति दें",
  "chat.permission.approveAlways": "हमेशा अनुमति दें",
  "chat.permission.awaitingApproval": "मंज़ूरी का इंतज़ार है",
  "chat.permission.cua.allowForProject":
    "इस प्रोजेक्ट में Computer Use को हमेशा अनुमति दें",
  "chat.permission.cua.allowForProject.description":
    "इस प्रोजेक्ट में Computer Use की आधिकारिक कार्रवाइयों के लिए दोबारा न पूछें",
  "chat.permission.deny": "अनुमति न दें",
  "chat.permission.denyAlways": "कभी अनुमति न दें",
  "chat.permission.denyAlways.description.command":
    "आगे से इसी कमांड को हमेशा अस्वीकार करें",
  "chat.permission.denyAlways.description.file":
    "आगे से इसी फ़ाइल कार्रवाई को हमेशा अस्वीकार करें",
  "chat.permission.denyAlways.description.generic":
    "आगे से अनुमति के इसी अनुरोध को हमेशा अस्वीकार करें",
  "chat.permission.denyOnce.description": "फ़िलहाल अस्वीकार करें",
  "chat.permission.feedback.ariaLabel":
    "अनुमति अस्वीकार करते समय मॉडल के लिए वैकल्पिक फ़ीडबैक",
  "chat.permission.feedback.placeholder":
    "मॉडल को बताएँ कि इसके बजाय क्या करना है...",
  "chat.permission.fileChange.add": "बनाएँ",
  "chat.permission.fileChange.addMany": "{count} फ़ाइलें बनाता है",
  "chat.permission.fileChange.mixedMany": "{count} फ़ाइलें अपडेट करें",
  "chat.permission.fileChange.update": "संपादित करें",
  "chat.permission.fileChange.updateMany": "{count} फ़ाइलें अपडेट करता है",
  "chat.permission.files": "फ़ाइलें",
  "chat.permission.fullAccess": "पूर्ण एक्सेस",
  "chat.permission.fullAccess.description":
    "एजेंट को पूर्ण एक्सेस दें। आगे पुष्टि नहीं माँगी जाएगी।",
  "chat.permission.keyboardHint":
    "विकल्प चुनने के लिए Tab या तीर वाली कुंजियों का इस्तेमाल करें, फिर पुष्टि के लिए Enter दबाएँ",
  "chat.permission.responseFailed":
    "मंज़ूरी की प्रक्रिया पूरी नहीं हुई। फिर कोशिश करें।",
  "chat.permission.scope.commandPrefix": "कमांड प्रीफ़िक्स",
  "chat.permission.scope.exactCommand": "सिर्फ़ यही कमांड",
  "chat.permission.switchAction": "अनुमति दें और इस मोड पर जाएँ:",
  "chat.permission.switchMode.placeholder": "इम्प्लीमेंटेशन प्लान",
  "chat.permission.switchProjectHint":
    "इस प्रोजेक्ट के नए सेशन भी इसी मोड का इस्तेमाल करेंगे।",
  "chat.permission.title": "अनुमति चाहिए",
  "chat.permission.workflow.allowForSession": "इस सेशन में हमेशा अनुमति दें",
  "chat.permission.workflow.allowForSession.adjusted":
    "इस बार बदली हुई सेटिंग्स के साथ चलाएँ। आगे हर रन अपनी सेटिंग्स के साथ चलेगा और अनुमति दोबारा नहीं माँगी जाएगी।",
  "chat.permission.workflow.allowForSession.description":
    "इस सेशन में वर्कफ़्लो चलाने के लिए दोबारा न पूछें",
  "chat.permission.workflow.allowOnce.adjusted":
    "बदली हुई सेटिंग्स के साथ एक बार चलाएँ",
  "chat.permission.workflow.amend.title": "इस वर्कफ़्लो में बदलाव करें?",
  "chat.permission.workflow.amends": "बदला जाने वाला रन",
  "chat.permission.workflow.amends.running":
    "अभी चल रहा है, इसे रोक दिया जाएगा",
  "chat.permission.workflow.amends.scriptUnchanged":
    "स्क्रिप्ट में कोई बदलाव नहीं",
  "chat.permission.workflow.hideScript": "पूरी स्क्रिप्ट छिपाएँ",
  "chat.permission.workflow.hole.title": "यह खाली जगह भरें?",
  "chat.permission.workflow.holes.label": "खाली जगहें",
  "chat.permission.workflow.holes.note":
    "रन खाली जगह पर तब तक रुका रहता है जब तक एजेंट उसे भर नहीं देता।",
  "chat.permission.workflow.maxConcurrency": "एक साथ अधिकतम {count} सबएजेंट",
  "chat.permission.workflow.refine": "बदलाव सुझाएँ",
  "chat.permission.workflow.refine.placeholder":
    "बताएँ कि वर्कफ़्लो में क्या बदलना चाहिए…",
  "chat.permission.workflow.save.args": "आर्ग्युमेंट",
  "chat.permission.workflow.save.args.default": "डिफ़ॉल्ट",
  "chat.permission.workflow.save.args.name": "नाम",
  "chat.permission.workflow.save.args.required": "ज़रूरी",
  "chat.permission.workflow.save.args.requiredNo": "वैकल्पिक",
  "chat.permission.workflow.save.args.requiredYes": "ज़रूरी",
  "chat.permission.workflow.save.args.type": "प्रकार",
  "chat.permission.workflow.save.description": "विवरण",
  "chat.permission.workflow.save.overwriteHint":
    "इस पाथ पर इसी नाम का वर्कफ़्लो पहले से मौजूद है। सहेजने पर पूरी फ़ाइल बदल जाएगी।",
  "chat.permission.workflow.save.overwriteTitle":
    "पहले से सहेजे गए वर्कफ़्लो को ओवरराइट करें?",
  "chat.permission.workflow.save.path": "पाथ",
  "chat.permission.workflow.save.title":
    "इस वर्कफ़्लो को प्रोजेक्ट में सहेजें?",
  "chat.permission.workflow.save.whenToUse": "कब इस्तेमाल करें",
  "chat.permission.workflow.saved.args": "आर्ग्युमेंट",
  "chat.permission.workflow.saved.badge": "सहेजा गया वर्कफ़्लो",
  "chat.permission.workflow.saved.scope.project": "प्रोजेक्ट",
  "chat.permission.workflow.settings.limit.lead": "अधिकतम",
  "chat.permission.workflow.settings.limit.none": "इसकी अपनी कोई सीमा नहीं है",
  "chat.permission.workflow.settings.limit.trail": "सबएजेंट एक साथ",
  "chat.permission.workflow.settings.model.lead": "सबएजेंट का मॉडल",
  "chat.permission.workflow.settings.model.leadDefault":
    "सबएजेंट का डिफ़ॉल्ट मॉडल",
  "chat.permission.workflow.settings.model.noCatalog":
    "सबएजेंट सेशन का मॉडल ही इस्तेमाल करते हैं",
  "chat.permission.workflow.settings.model.noCatalogDefault":
    "डिफ़ॉल्ट रूप से सबएजेंट सेशन का मॉडल ही इस्तेमाल करते हैं",
  "chat.permission.workflow.settings.model.noCatalogReason":
    "इस एजेंट का कोई मॉडल कैटलॉग नहीं है",
  "chat.permission.workflow.settings.reset": "प्रस्तावित मान बहाल करें",
  "chat.permission.workflow.settings.was": "पहले {value} था",
  "chat.permission.workflow.showScript": "पूरी स्क्रिप्ट दिखाएँ",
  "chat.permission.workflow.subagentModel": "सबएजेंट {model} पर चलते हैं",
  "chat.permission.workflow.subagentModelDefault":
    "डिफ़ॉल्ट रूप से सबएजेंट {model} पर चलते हैं",
  "chat.permission.workflow.title": "यह वर्कफ़्लो चलाएँ?",
  "chat.placeholder.followUpAsk": "बताएँ कि आगे क्या बदलना है",
  "chat.placeholder.followUpQueue":
    "आगे के बदलाव कतार में जोड़ने के लिए लिखते रहें",
  "chat.placeholder.loading": "टास्क शुरू हो रहा है...",
  "chat.placeholder.newTask":
    "Quin से कुछ भी पूछें। कॉन्टेक्स्ट जोड़ने के लिए @ और कमांड या क्षमताएँ चुनने के लिए / इस्तेमाल करें",
  "chat.placeholder.newTaskMobile": "Quin से कुछ भी पूछें…",
  "chat.plan.attachmentsBlocked":
    "/plan शॉर्टकट अभी केवल टेक्स्ट समर्थित करता है। अटैचमेंट या कॉन्टेक्स्ट हटाकर फिर प्रयास करें।",
  "chat.plan.removeMarker": "अगले संदेश से प्लान मोड हटाएँ",
  "chat.planUsage.contextDetail": "{used} / {total}",
  "chat.planUsage.contextWindow": "वर्तमान कॉन्टेक्स्ट विंडो",
  "chat.planUsage.noPlan":
    "इस खाते के लिए कोई सक्रिय Coding Plan नहीं मिला। जाँचें कि कनेक्ट किए गए खाते पर सब्सक्रिप्शन सक्रिय है।",
  "chat.planUsage.noQuotaLimits":
    "Coding Plan का कोई कोटा नहीं मिला। पुष्टि करें कि जुड़े हुए खाते में Coding Plan सक्रिय है।",
  "chat.planUsage.open": "विवरण",
  "chat.planUsage.promptPool": "5 घंटे का प्रॉम्प्ट कोटा",
  "chat.planUsage.promptReset": "{time} पर रीसेट होगा",
  "chat.planUsage.providerFallback": "वर्तमान प्रोवाइडर",
  "chat.planUsage.title": "प्लान का उपयोग",
  "chat.planUsage.titleWithPlan": "{plan} प्लान का उपयोग",
  "chat.planUsage.toolQuota": "MCP / टूल का मासिक उपयोग",
  "chat.planUsage.toolRemaining":
    "{remaining} / {total} शेष · {time} पर रीसेट होगा",
  "chat.planUsage.toolUsed":
    "{used} / {total} इस्तेमाल हुआ · {time} पर रीसेट होगा",
  "chat.planUsage.weeklyQuota": "साप्ताहिक कोटा",
  "chat.planUsage.weeklyReset": "{time} पर रीसेट होगा",
  "chat.plugins.browseMarketplace": "प्लगइन मार्केटप्लेस ब्राउज़ करें",
  "chat.plugins.loadError":
    "प्लगइन लोड नहीं हो सके। फिर कोशिश करने के लिए मेन्यू दोबारा खोलें।",
  "chat.pptxElements.many": "{count} स्लाइड एलिमेंट",
  "chat.pptxElements.one": "1 स्लाइड एलिमेंट",
  "chat.pptxElements.previewFileMissing":
    "जिस प्रेज़ेंटेशन का संदर्भ दिया गया था, वह अब मौजूद नहीं है।",
  "chat.pptxElements.previewPageMissing":
    "स्लाइड {pageNumber} अब मौजूद नहीं है। उसकी जगह प्रेज़ेंटेशन खोला गया है।",
  "chat.pptxElements.previewScopeUnavailable":
    "इस प्रेज़ेंटेशन का संदर्भ मौजूदा वर्कस्पेस में उपलब्ध नहीं है।",
  "chat.pptxElements.previewSourceChanged":
    "प्रेज़ेंटेशन बदल गया है। स्लाइड {pageNumber} खोली गई है, लेकिन उसकी सामग्री अलग हो सकती है।",
  "chat.pptxElements.remove": "स्लाइड एलिमेंट हटाएँ",
  "chat.preparing": "तैयारी चल रही है...",
  "chat.previewCards.audio": "ऑडियो",
  "chat.previewCards.docx": "दस्तावेज़ · DOCX",
  "chat.previewCards.htmlWebsite": "वेबसाइट · HTML",
  "chat.previewCards.markdown": "दस्तावेज़ · MD",
  "chat.previewCards.noOpenApps": "कोई ऐप नहीं मिला",
  "chat.previewCards.openCard": "{title} खोलें",
  "chat.previewCards.openDefaultApp": "डिफ़ॉल्ट ऐप में खोलें",
  "chat.previewCards.openExternal": "ब्राउज़र में खोलें",
  "chat.previewCards.openExternalFailed": "यह फ़ाइल ब्राउज़र में नहीं खुल सकी",
  "chat.previewCards.pdf": "दस्तावेज़ · PDF",
  "chat.previewCards.pptx": "प्रेज़ेंटेशन · PPTX",
  "chat.previewCards.text": "टेक्स्ट · TXT",
  "chat.previewCards.video": "वीडियो",
  "chat.previewCards.website": "वेबसाइट",
  "chat.previewCards.xlsx": "स्प्रेडशीट · XLSX",
  "chat.promptEnhance.cancel": "प्रॉम्प्ट सुधारना रद्द करें",
  "chat.promptEnhance.cancelDescription":
    "प्रॉम्प्ट सुधारने की मौजूदा प्रक्रिया रद्द करने के लिए फिर क्लिक करें।",
  "chat.promptEnhance.cancelled":
    "प्रॉम्प्ट सुधारने की प्रक्रिया रद्द कर दी गई",
  "chat.promptEnhance.description":
    "चुने गए मॉडल कॉन्फ़िगरेशन से मौजूदा ड्राफ़्ट सुधारें।",
  "chat.promptEnhance.empty": "सुधारने से पहले प्रॉम्प्ट लिखें",
  "chat.promptEnhance.error": "प्रॉम्प्ट सुधारा नहीं जा सका। फिर कोशिश करें।",
  "chat.promptEnhance.errorWithDetail": "प्रॉम्प्ट सुधारा नहीं जा सका: {error}",
  "chat.promptEnhance.title": "प्रॉम्प्ट सुधारें",
  "chat.promptEnhance.unsupported":
    "चुना गया मॉडल फ़िलहाल प्रॉम्प्ट सुधारने के लिए सीधे इस्तेमाल किया जा सकने वाला कॉन्फ़िगरेशन उपलब्ध नहीं कराता।",
  "chat.promptPolish.cancel": "रद्द करें",
  "chat.promptPolish.disabled.empty":
    "प्रॉम्प्ट अनुकूलित करने से पहले निर्देश दर्ज करें",
  "chat.promptPolish.disabled.structured":
    "सामग्री में संरचित तत्व हैं जो अभी समर्थित नहीं हैं",
  "chat.promptPolish.disabled.template":
    "टेम्पलेट इनपुट में प्रॉम्प्ट अनुकूलन समर्थित नहीं है",
  "chat.promptPolish.failed.detail": "प्रॉम्प्ट अनुकूलन विफल: {detail}",
  "chat.promptPolish.failed.generic":
    "प्रॉम्प्ट अनुकूलन विफल। मूल टेक्स्ट बहाल कर दिया गया। आप इसे सीधे भेज सकते हैं",
  "chat.promptPolish.loading": "अनुकूलित हो रहा है...",
  "chat.promptPolish.title": "प्रॉम्प्ट अनुकूलित करें",
  "chat.promptPolish.undo": "जनरेशन पूर्ववत करें",
  "chat.queue.drag": "क्रम बदलने के लिए खींचें",
  "chat.queue.edit": "संपादित करें",
  "chat.queue.editDraftConflict":
    "कतार संदेश संपादित करने से पहले मौजूदा ड्राफ़्ट भेजें या साफ़ करें।",
  "chat.queue.editLockedByOther": "दूसरी विंडो या डिवाइस पर संपादन जारी है",
  "chat.queue.editRestoreFailed":
    "कतार संदेश इनपुट बॉक्स में वापस नहीं लाया जा सका। फिर प्रयास करें।",
  "chat.queue.enqueue": "संदेश कतार में जोड़ें",
  "chat.queue.enqueue.description":
    "मौजूदा ड्राफ़्ट को कतार में जोड़ें। मौजूदा जवाब पूरा होते ही यह अपने आप भेज दिया जाएगा।",
  "chat.queue.paused.error":
    "जवाब देने में त्रुटि हुई, इसलिए कतार रोक दी गई है",
  "chat.queue.paused.generic": "कतार रुकी हुई है",
  "chat.queue.paused.stopped":
    "आपने मौजूदा जवाब रोक दिया, इसलिए कतार रोक दी गई है",
  "chat.queue.releaseEdit": "लॉक हटाएँ",
  "chat.queue.remove": "संदेश कतार से हटाएँ",
  "chat.queue.resume": "जारी रखें",
  "chat.queue.resume.description":
    "कतार में मौजूद आइटम क्रम से भेजना जारी रखें",
  "chat.queue.runNow": "अभी चलाएँ",
  "chat.queue.sendConfirm.clear": "कतार खाली करें",
  "chat.queue.sendConfirm.description":
    "आप एक संदेश भेजने वाले हैं। क्या कतार में पहले से मौजूद {count} संदेश हटा दें?",
  "chat.queue.sendConfirm.keep": "संदेश भेजें",
  "chat.queue.sendConfirm.title": "संदेश भेजें?",
  "chat.queue.sendNow": "अभी दिशा दें",
  "chat.queue.title": "कतार में संदेश ({count})",
  "chat.queue.turnSteer.steering": "बातचीत को दिशा दी जा रही है",
  "chat.quickTask.bugfix": "त्रुटि सुधार",
  "chat.quickTask.bugfix.prompt":
    "परियोजना की मौजूदा त्रुटियों की जाँच करें और उन्हें ठीक करें।",
  "chat.quickTask.ppt": "PPT प्रस्तुति",
  "chat.quickTask.ppt.prompt": "मुझे एक PPT प्रस्तुति बनाने में मदद करें।",
  "chat.quickTask.scheduled": "निर्धारित कार्य",
  "chat.quickTask.scheduled.prompt":
    "ऐसा निर्धारित कार्य बनाएँ जो मेरे तय समय पर स्वतः चले।",
  "chat.quickTask.weeklyReport": "साप्ताहिक रिपोर्ट",
  "chat.quickTask.weeklyReport.prompt":
    "इस सप्ताह की प्रगति को साप्ताहिक रिपोर्ट में सारांशित करें।",
  "chat.quota.action.refresh": "कोटा रीफ़्रेश करें",
  "chat.quota.action.renew": "रिन्यू करें",
  "chat.quota.action.switchModel": "मॉडल बदलें",
  "chat.quota.action.switchProvider": "प्रोवाइडर बदलें",
  "chat.quota.action.upgrade": "अपग्रेड करें",
  "chat.quota.mcp.codingPlanRequired":
    'Quin MCP "{server}" के लिए कोई कोटा उपलब्ध नहीं है। इसका इस्तेमाल करने के लिए लॉगिन करें या Coding Plan लें।',
  "chat.quota.mcp.quotaExhausted":
    'Quin MCP "{server}" का आज का कोटा इस्तेमाल हो गया है। यह कल रीसेट होगा।',
  "chat.quota.providerLimited":
    "मौजूदा खाते का कोटा या प्लान की सीमा पूरी हो गई है। जारी रखने के लिए प्लान अपग्रेड करें या उसमें बदलाव करें।",
  "chat.quota.startPlan.bucketActivityLow":
    "{model} के प्रमोशनल कोटे का {percent} बचा है ({remaining} टोकन)।",
  "chat.quota.startPlan.bucketDailyLow":
    "{model} के दैनिक कोटे का {percent} बचा है ({remaining} टोकन)।",
  "chat.quota.startPlan.concurrentLimit":
    "सिस्टम व्यस्त है। मॉडल बदलें, Coding Plan सब्सक्रिप्शन पर स्विच करें या बाद में फिर कोशिश करें।",
  "chat.quota.startPlan.concurrentLimit.retryExhausted":
    "सिस्टम व्यस्त है और अपने आप दोबारा कोशिश करने की सीमा पूरी हो गई है। बाद में फिर कोशिश करें या Coding Plan सब्सक्रिप्शन पर स्विच करें।",
  "chat.quota.startPlan.concurrentLimit.switchModel":
    "मौजूदा मॉडल के लिए एक साथ अनुरोध भेजने की सीमा पूरी हो गई है। अपना मौजूदा टास्क जारी रखने के लिए मॉडल बदलें।",
  "chat.quota.startPlan.dailyExhausted":
    "आपका Start Plan कोटा इस्तेमाल हो गया है। Coding Plan सब्सक्रिप्शन पर स्विच करें या कोटा रीसेट होने का इंतज़ार करें।",
  "chat.quota.startPlan.modelExhausted":
    "{model} का पूरा उपलब्ध कोटा इस्तेमाल हो गया है। कोई दूसरा मॉडल चुनें या Coding Plan सब्सक्रिप्शन पर स्विच करें।",
  "chat.quota.startPlan.modelVeryLow":
    "{model} के प्लान कोटे का {percent} बचा है ({remaining} टोकन)।",
  "chat.readAloud.error.failed":
    "पढ़कर सुनाना विफल। सेटिंग्स में जाँचें कि किसी मॉडल प्रदाता की “वाणी संश्लेषण” क्षमता चालू है।",
  "chat.readAloud.error.playback":
    "प्लेबैक विफल — शायद कोई ऑडियो आउटपुट डिवाइस उपलब्ध नहीं है।",
  "chat.readAloud.error.tooLarge":
    "संश्लेषित ऑडियो बहुत बड़ा है; छोटे हिस्सों में पढ़ें।",
  "chat.readAloud.error.tooLong":
    "यह हिस्सा एक बार में पढ़ने के लिए बहुत लंबा है; छोटे हिस्सों में पढ़ें।",
  "chat.readAloud.progress": "भाग {index}/{count}",
  "chat.readAloud.start": "पढ़कर सुनाएँ",
  "chat.readAloud.stop": "पढ़ना रोकें",
  "chat.reasoning.durationFewSeconds": "कुछ सेकंड",
  "chat.reasoning.durationSeconds": "{seconds} सेकंड",
  "chat.reasoning.thinking": "सोच रहा है",
  "chat.reasoning.thought": "सोचा",
  "chat.remoteGenerating": "दूसरा डिवाइस संदेश भेज रहा है...",
  "chat.rewind.conflictConfirm":
    "इस टर्न के बाद इन फ़ाइलों में बाहर से बदलाव हुए हैं। ज़बरदस्ती रिवाइंड करने से टकराव हो सकते हैं:\n{paths}",
  "chat.row.unreadable":
    "यह संदेश Quin Work के नए संस्करण से है और यहाँ प्रदर्शित नहीं किया जा सकता।",
  "chat.runtimeExit.dismiss": "बंद करें",
  "chat.runtimeExit.generic":
    "बैकग्राउंड रनटाइम अचानक बंद हो गया। चल रहे टास्क और सबएजेंट बीच में रुक गए।",
  "chat.runtimeExit.outOfMemory":
    "सिस्टम की मेमोरी खत्म होने से बैकग्राउंड रनटाइम अचानक बंद हो गया। हो सकता है कि कोई और प्रोग्राम बहुत ज़्यादा मेमोरी इस्तेमाल कर रहा हो। चल रहे टास्क और सबएजेंट बीच में रुक गए।",
  "chat.scrollToBottom": "सबसे नीचे स्क्रॉल करें",
  "chat.selections.addToTask": "चैट में जोड़ें",
  "chat.selections.askInSideChat": "साइड चैट में जोड़ें",
  "chat.selections.comment": "एनोटेशन जोड़ें",
  "chat.selections.count": "{count} एनोटेशन",
  "chat.selections.file": "{name} · चयन",
  "chat.selections.limit.single":
    "एक एनोटेशन में अधिकतम 8,000 अक्षर उद्धृत किए जा सकते हैं।",
  "chat.selections.limit.total":
    "सभी एनोटेशन मिलाकर अधिकतम 16,000 अक्षर उद्धृत किए जा सकते हैं।",
  "chat.selections.mixedCount": "{count} चयन",
  "chat.selections.previewSideBlocked":
    "पहले मुख्य टास्क या साइड चैट के लंबित अनुरोधों को निपटाएँ।",
  "chat.selections.previewSideUnavailable":
    "ऐसा मुख्य टास्क इस्तेमाल करें जिसमें बदलाव किए जा सकें और जो साइड चैट का समर्थन करता हो।",
  "chat.selections.remove": "एनोटेशन हटाएँ",
  "chat.selections.sideBlocked":
    "कोई और चयन जोड़ने से पहले साइड चैट का अनुरोध निपटाएँ।",
  "chat.selections.type.assistant": "सहायक का संदेश",
  "chat.selections.type.reasoning": "सोच-विचार",
  "chat.selections.type.tool": "टूल का परिणाम",
  "chat.selections.type.user": "उपयोगकर्ता का संदेश",
  "chat.send": "भेजें",
  "chat.send.description": "मौजूदा टेक्स्ट और अटैचमेंट भेजें।",
  "chat.slash.app.side.description": "एक नई साइड चैट खोलें",
  "chat.slash.builtin.compact.description": "वैकल्पिक निर्देशों के साथ वर्तमान बातचीत को संकुचित करें।",
  "chat.slash.builtin.dwf.description": "डायनामिक वर्कफ़्लो रन की सूची दिखाएँ, रद्द करें या फिर से शुरू करें।",
  "chat.slash.builtin.effort.description": "वर्तमान सत्र की रीज़निंग क्षमता दिखाएँ या बदलें।",
  "chat.slash.builtin.expert.description": "विशेषज्ञ वर्कफ़्लो चलाएँ या प्रबंधित करें।",
  "chat.slash.builtin.fork.description": "वर्कस्पेस चेकपॉइंट से नया सत्र फोर्क करें।",
  "chat.slash.builtin.goal.description": "वर्तमान सत्र लक्ष्य दिखाएँ या सेट करें।",
  "chat.slash.builtin.help.description": "इस स्लैश कमांड का हेल्प दिखाएँ।",
  "chat.slash.builtin.init.description": "वर्कस्पेस AGENTS.md निर्देश बनाएँ या अपडेट करें।",
  "chat.slash.builtin.locale.description": "UI भाषा दिखाएँ या बदलें।",
  "chat.slash.builtin.login.description": "Coding Plan प्रदाता सेट करें।",
  "chat.slash.builtin.logout.description": "साझा Z.ai लॉगिन क्रेडेंशियल हटाएँ।",
  "chat.slash.builtin.mcp.description": "कॉन्फ़िगर किए गए MCP सर्वर दिखाएँ या प्रबंधित करें।",
  "chat.slash.builtin.mode.description": "वर्तमान अनुमति मोड दिखाएँ या बदलें।",
  "chat.slash.builtin.model.description": "वर्तमान सत्र मॉडल दिखाएँ या बदलें।",
  "chat.slash.builtin.new.description": "TUI में नया सत्र शुरू करें।",
  "chat.slash.builtin.plan.description": "Plan मोड में स्विच करें और वैकल्पिक रूप से कोई कार्य भेजें।",
  "chat.slash.builtin.plugins.description": "प्लगइन प्रबंधक खोलें।",
  "chat.slash.builtin.resume.description": "सहेजा गया सत्र फिर से शुरू करें।",
  "chat.slash.builtin.rewind.description": "वर्कस्पेस चेकपॉइंट देखें या पुनर्स्थापित करें।",
  "chat.slash.builtin.skill.description": "स्किल की सूची दिखाएँ, या अगले प्रॉम्प्ट को एक स्किल लोड करने के लिए बाध्य करें।",
  "chat.slash.builtin.workflow.description": "किसी कार्य के लिए डायनामिक वर्कफ़्लो डिज़ाइन करें और शुरू करें।",
  "chat.slash.commands.title": "कमांड",
  "chat.slash.emptyResults": "कोई मेल खाती स्लैश कमांड नहीं मिली",
  "chat.slash.emptyUnavailable":
    "मौजूदा Quin Agent सेशन के लिए कोई स्लैश कमांड उपलब्ध नहीं कराई गई है",
  "chat.slash.searchHint": "कमांड, स्किल या एजेंट खोजने के लिए टाइप करें",
  "chat.slash.skills.empty": "कोई मेल खाती स्किल नहीं मिली",
  "chat.slash.skills.title": "स्किल",
  "chat.slash.subagents.empty": "कोई मेल खाता एजेंट नहीं मिला",
  "chat.slash.subagents.title": "एजेंट",
  "chat.slash.title": "कमांड और क्षमताएँ",
  "chat.statusPanel.agents": "एजेंट",
  "chat.statusPanel.branch": "ब्रांच",
  "chat.statusPanel.changes": "परिवर्तन",
  "chat.statusPanel.clean": "साफ़",
  "chat.statusPanel.commitPush": "कमिट / पुश",
  "chat.statusPanel.endedAgents": "समाप्त",
  "chat.statusPanel.endedWorkflows": "समाप्त वर्कफ़्लो",
  "chat.statusPanel.environment": "Git टूल",
  "chat.statusPanel.goal": "लक्ष्य",
  "chat.statusPanel.openPlan": "योजना खोलें: {title}",
  "chat.statusPanel.planFallback": "योजना",
  "chat.statusPanel.runningAgentsValue": "{count} चल रहे",
  "chat.statusPanel.runningAgentsValuePlural": "{count} चल रहे",
  "chat.statusPanel.runningStatusValue": "{count} पृष्ठभूमि में",
  "chat.statusPanel.runningStatusValuePlural": "{count} पृष्ठभूमि में",
  "chat.statusPanel.runningStop": "रोकें",
  "chat.statusPanel.sessionPlans": "योजनाएँ",
  "chat.statusPanel.terminals": "टर्मिनल",
  "chat.statusPanel.todo": "प्रगति",
  "chat.statusPanel.todoCompletedExpanded": "{count} पूर्ण छिपाएँ",
  "chat.statusPanel.todoCompletedFold": "{count} पूर्ण",
  "chat.statusPanel.todoEarlierFold": "{count} पहले के",
  "chat.statusPanel.todoLaterFold": "{count} बाद के",
  "chat.statusPanel.todoWaitingExpanded": "{count} प्रतीक्षारत छिपाएँ",
  "chat.statusPanel.todoWaitingFold": "{count} प्रतीक्षारत",
  "chat.statusPanel.workflows": "वर्कफ़्लो",
  "chat.statusPanel.workflowsLive": "{count} चल रहे",
  "chat.stop": "रोकें",
  "chat.stop.description":
    "केवल मौजूदा जवाब रोकें। कतार के संदेश तब तक रुके रहेंगे जब तक आप उन्हें आगे भेजना जारी नहीं करते।",
  "chat.stop.short": "रोकें",
  "chat.summaryGroup.change.completed.label": "बदलाव किया गया",
  "chat.summaryGroup.change.completed.one": "{count} फ़ाइल बदली गई",
  "chat.summaryGroup.change.completed.other": "{count} फ़ाइलें बदली गईं",
  "chat.summaryGroup.change.label": "बदलाव",
  "chat.summaryGroup.change.one": "{count} फ़ाइल में बदलाव",
  "chat.summaryGroup.change.other": "{count} फ़ाइलों में बदलाव",
  "chat.summaryGroup.explore.completed.one": "{count} आइटम जाँचा",
  "chat.summaryGroup.explore.completed.other": "{count} आइटम जाँचे",
  "chat.summaryGroup.explore.one": "{count} आइटम की जाँच",
  "chat.summaryGroup.explore.other": "{count} आइटम की जाँच",
  "chat.summaryGroup.reasoning": "सोच-विचार",
  "chat.summaryGroup.run.completed.one": "{count} कमांड चलाई",
  "chat.summaryGroup.run.completed.other": "{count} कमांड चलाईं",
  "chat.summaryGroup.run.one": "{count} कमांड चलाना",
  "chat.summaryGroup.run.other": "{count} कमांड चलाना",
  "chat.summaryGroup.separator": ", ",
  "chat.summaryGroup.unresolved.completed.one":
    "{count} बार बदलाव किया गया (पाथ अज्ञात)",
  "chat.summaryGroup.unresolved.completed.other":
    "{count} बार बदलाव किया गया (पाथ अज्ञात)",
  "chat.summaryGroup.unresolved.one": "{count} बार बदलाव (पाथ अज्ञात)",
  "chat.summaryGroup.unresolved.other": "{count} बार बदलाव (पाथ अज्ञात)",
  "chat.summaryPanel.displayMode": "स्टेटस पैनल प्रदर्शन मोड",
  "chat.summaryPanel.displayModeAuto": "स्वतः फैलाएँ",
  "chat.summaryPanel.displayModeCollapsed": "सदा समेटा हुआ",
  "chat.summaryPanel.displayModeExpanded": "सदा फैला हुआ",
  "chat.summaryPanel.duration.hours": "घं.",
  "chat.summaryPanel.duration.minutes": "मि.",
  "chat.summaryPanel.duration.seconds": "से.",
  "chat.summaryPanel.goalIterationValue": "इटरेशन {count}",
  "chat.summaryPanel.openRunningSubagentSession": "सबएजेंट का सेशन खोलें",
  "chat.summaryPanel.runningBackgroundTasks": "चल रहे पृष्ठभूमि कार्य",
  "chat.summaryPanel.runningBackgroundTasksMiniValue": "{count} पृष्ठभूमि",
  "chat.summaryPanel.runningBackgroundTasksMiniValuePlural":
    "{count} पृष्ठभूमि",
  "chat.summaryPanel.showMini": "कैप्सूल में समेटें",
  "chat.summaryPanel.showPanel": "स्टेटस फैलाएँ",
  "chat.summaryPanel.stopRunningBackgroundTask":
    "चल रहा बैकग्राउंड टास्क रोकें",
  "chat.summaryPanel.title": "स्टेटस",
  "chat.summaryPanel.todoGoalIterationGroup": "पुनरावृत्ति {count}",
  "chat.summaryPanel.todoSessionGroup": "सत्र",
  "chat.target.clear": "लक्ष्य हटाएँ",
  "chat.target.pause": "रोकें",
  "chat.target.resume": "जारी रखें",
  "chat.target.status.active": "सक्रिय",
  "chat.target.status.budget_limited": "बजट सीमित है",
  "chat.target.status.complete": "पूरा हुआ",
  "chat.target.status.paused": "रुका हुआ",
  "chat.target.title": "लक्ष्य",
  "chat.toolCall.agent.backgroundActivity": "गतिविधि",
  "chat.toolCall.agent.backgroundActivityReceived": "सबएजेंट का आउटपुट मिला",
  "chat.toolCall.agent.backgroundActivityRunningWaiting":
    "बैकग्राउंड में चल रहा है, आउटपुट का इंतज़ार है",
  "chat.toolCall.agent.backgroundActivityStreaming":
    "बैकग्राउंड में चल रहा है, आउटपुट सिंक हो रहा है",
  "chat.toolCall.agent.backgroundActivityWaiting":
    "सबएजेंट के आउटपुट का इंतज़ार है",
  "chat.toolCall.agent.backgroundLaunch": "शुरू करें",
  "chat.toolCall.agent.backgroundLaunchFailed": "शुरू नहीं हो सका",
  "chat.toolCall.agent.backgroundLaunched": "शुरू हुआ",
  "chat.toolCall.agent.backgroundLaunching": "शुरू हो रहा है",
  "chat.toolCall.agent.backgroundProcess": "बैकग्राउंड एजेंट की प्रक्रिया",
  "chat.toolCall.agent.fallback": "सबएजेंट",
  "chat.toolCall.agent.label": "सबएजेंट",
  "chat.toolCall.agent.openInSidePane": "साइड पैनल में खोलें",
  "chat.toolCall.agent.output": "सबएजेंट का आउटपुट",
  "chat.toolCall.agent.output.empty": "अभी कोई आउटपुट नहीं है",
  "chat.toolCall.agent.output.error": "सिंक नहीं हो सका: {error}",
  "chat.toolCall.agent.output.hiddenRows":
    "पहले की {count} पंक्तियाँ नहीं दिखाई गई हैं। पूरा आउटपुट देखने के लिए स्प्लिट व्यू खोलें",
  "chat.toolCall.agent.output.recentRows":
    "नवीनतम {visible} पंक्तियाँ / कुल {total}",
  "chat.toolCall.agent.output.syncing": "सिंक हो रहा है",
  "chat.toolCall.agent.outputFile": "आउटपुट फ़ाइल",
  "chat.toolCall.agent.prompt": "प्रॉम्प्ट",
  "chat.toolCall.agent.thought": "सबएजेंट की सोच",
  "chat.toolCall.changesGroup.file.one": "{count} फ़ाइल",
  "chat.toolCall.changesGroup.file.other": "{count} फ़ाइलें",
  "chat.toolCall.changesGroup.label": "परिवर्तन",
  "chat.toolCall.changesGroup.tool.one": "{count} टूल",
  "chat.toolCall.changesGroup.tool.other": "{count} टूल",
  "chat.toolCall.childCount": "{count} चाइल्ड टूल",
  "chat.toolCall.collapseDetails": "टूल का विवरण समेटें",
  "chat.toolCall.copyError": "कॉपी करें",
  "chat.toolCall.copyError.copied": "कॉपी किया गया",
  "chat.toolCall.cua.appName": "Computer Use",
  "chat.toolCall.cua.clickElement": "एलिमेंट #{index} पर क्लिक करें",
  "chat.toolCall.cua.clickElementFailed":
    "एलिमेंट #{index} पर क्लिक नहीं हो सका",
  "chat.toolCall.cua.clickTarget": "{target} पर क्लिक करें",
  "chat.toolCall.cua.clickTargetFailed": "{target} पर क्लिक नहीं हो सका",
  "chat.toolCall.cua.default": "Computer Use का इस्तेमाल करें",
  "chat.toolCall.cua.details.accessIncomplete":
    "Computer Use के लिए सभी ज़रूरी अनुमतियाँ नहीं मिली हैं",
  "chat.toolCall.cua.details.accessReady": "Computer Use तैयार है",
  "chat.toolCall.cua.details.accessibility": "सुलभता",
  "chat.toolCall.cua.details.action": "कार्रवाई",
  "chat.toolCall.cua.details.active": "सक्रिय",
  "chat.toolCall.cua.details.app": "ऐप",
  "chat.toolCall.cua.details.appList": "ऐप की सूची",
  "chat.toolCall.cua.details.appsFound": "चल रहे {count} ऐप मिले",
  "chat.toolCall.cua.details.automation": "ऑटोमेशन",
  "chat.toolCall.cua.details.backend": "कनेक्शन",
  "chat.toolCall.cua.details.bounds": "सीमाओं का प्रबंधन",
  "chat.toolCall.cua.details.changeCounts":
    "{added} जोड़े गए, {removed} हटाए गए",
  "chat.toolCall.cua.details.changes": "इंटरफ़ेस में बदलाव",
  "chat.toolCall.cua.details.clamped": "स्क्रीन की सीमाओं तक सीमित किया गया",
  "chat.toolCall.cua.details.completed": "कार्रवाई पूरी हुई",
  "chat.toolCall.cua.details.coordinateTarget": "कोऑर्डिनेट {x}, {y}",
  "chat.toolCall.cua.details.denied": "अनुमति नहीं मिली",
  "chat.toolCall.cua.details.dimensions": "आयाम",
  "chat.toolCall.cua.details.duration": "प्रतीक्षा का समय",
  "chat.toolCall.cua.details.elementStale": "एलिमेंट अब मान्य नहीं है",
  "chat.toolCall.cua.details.elementStaleAction":
    "ऐप का इंटरफ़ेस फिर से पढ़ें, फिर उसकी नई स्थिति से टारगेट एलिमेंट चुनें।",
  "chat.toolCall.cua.details.elementStaleReason":
    "इंटरफ़ेस बदल गया है और मूल एलिमेंट अब उपलब्ध नहीं है।",
  "chat.toolCall.cua.details.elementTarget": "इंटरफ़ेस एलिमेंट #{index}",
  "chat.toolCall.cua.details.environment": "एनवायरनमेंट",
  "chat.toolCall.cua.details.failed": "कार्रवाई विफल रही",
  "chat.toolCall.cua.details.failureReason": "विफलता का कारण",
  "chat.toolCall.cua.details.focus": "फ़ोकस",
  "chat.toolCall.cua.details.focused": "फ़ोकस में",
  "chat.toolCall.cua.details.format": "फ़ॉर्मैट",
  "chat.toolCall.cua.details.fullScreen": "पूरी स्क्रीन",
  "chat.toolCall.cua.details.granted": "अनुमति मिली",
  "chat.toolCall.cua.details.inputPermission": "इनपुट नियंत्रण",
  "chat.toolCall.cua.details.keyPressed": "शॉर्टकट भेजा गया",
  "chat.toolCall.cua.details.mainWindow": "मुख्य विंडो",
  "chat.toolCall.cua.details.noApps": "कोई चलता हुआ ऐप नहीं मिला",
  "chat.toolCall.cua.details.noWindows": "कोई विंडो नहीं मिली",
  "chat.toolCall.cua.details.observed": "ऐप का इंटरफ़ेस पढ़ लिया गया",
  "chat.toolCall.cua.details.openScreenshot": "स्क्रीनशॉट का प्रीव्यू खोलें",
  "chat.toolCall.cua.details.opened": "टारगेट खोला गया",
  "chat.toolCall.cua.details.operation": "ऑपरेशन",
  "chat.toolCall.cua.details.permissionOwner": "अनुमति धारक",
  "chat.toolCall.cua.details.permissions": "अनुमतियों की स्थिति",
  "chat.toolCall.cua.details.platform": "प्लैटफ़ॉर्म",
  "chat.toolCall.cua.details.raw": "रॉ डेटा देखें",
  "chat.toolCall.cua.details.rawInput": "रॉ इनपुट",
  "chat.toolCall.cua.details.rawOutput": "रॉ आउटपुट",
  "chat.toolCall.cua.details.region": "स्रोत क्षेत्र",
  "chat.toolCall.cua.details.result": "परिणाम",
  "chat.toolCall.cua.details.scope": "दायरा",
  "chat.toolCall.cua.details.screenRecording": "स्क्रीन रिकॉर्डिंग",
  "chat.toolCall.cua.details.screenshot": "स्क्रीनशॉट",
  "chat.toolCall.cua.details.screenshotCaptured": "स्क्रीन कैप्चर की गई",
  "chat.toolCall.cua.details.screenshotUnavailable":
    "स्क्रीनशॉट का डेटा उपलब्ध नहीं है",
  "chat.toolCall.cua.details.state": "लौटाई गई इंटरफ़ेस स्थिति",
  "chat.toolCall.cua.details.stateId": "स्टेट ID",
  "chat.toolCall.cua.details.suggestedAction": "सुझाई गई कार्रवाई",
  "chat.toolCall.cua.details.target": "टारगेट",
  "chat.toolCall.cua.details.typed": "{count} अक्षर टाइप किए गए",
  "chat.toolCall.cua.details.unknown": "अज्ञात",
  "chat.toolCall.cua.details.untitledWindow": "बिना शीर्षक की विंडो",
  "chat.toolCall.cua.details.value": "मान",
  "chat.toolCall.cua.details.waited": "{duration} सेकंड प्रतीक्षा की",
  "chat.toolCall.cua.details.window": "विंडो",
  "chat.toolCall.cua.details.windowList": "विंडो की सूची",
  "chat.toolCall.cua.details.windowsFound": "{count} विंडो मिलीं",
  "chat.toolCall.cua.details.zoomPreview": "ज़ूम प्रीव्यू",
  "chat.toolCall.cua.details.zoomUnavailable":
    "ज़ूम की गई इमेज का डेटा उपलब्ध नहीं है",
  "chat.toolCall.cua.details.zoomed": "स्क्रीन का हिस्सा ज़ूम किया गया",
  "chat.toolCall.cua.doubleClick": "डबल-क्लिक करें",
  "chat.toolCall.cua.drag": "ड्रैग करें",
  "chat.toolCall.cua.elementTarget": "एलिमेंट #{index}",
  "chat.toolCall.cua.getAppState": "ऐप का इंटरफ़ेस पढ़ें",
  "chat.toolCall.cua.group.completedLabel": "कंप्यूटर नियंत्रण",
  "chat.toolCall.cua.group.event.one": "{count} घटना",
  "chat.toolCall.cua.group.event.other": "{count} घटनाएँ",
  "chat.toolCall.cua.group.message.one": "{count} संदेश",
  "chat.toolCall.cua.group.message.other": "{count} संदेश",
  "chat.toolCall.cua.holdKey": "कुंजी दबाए रखें",
  "chat.toolCall.cua.key": "कुंजी दबाएँ",
  "chat.toolCall.cua.leftClick": "क्लिक करें",
  "chat.toolCall.cua.listApps": "चल रहे ऐप्स की सूची दिखाएँ",
  "chat.toolCall.cua.listNamedWindows": "{app} की विंडो की सूची दिखाएँ",
  "chat.toolCall.cua.listWindows": "ऐप की विंडो की सूची दिखाएँ",
  "chat.toolCall.cua.listWindowsCount": "{count} विंडो",
  "chat.toolCall.cua.middleClick": "माउस के बीच वाले बटन से क्लिक करें",
  "chat.toolCall.cua.mouseMove": "पॉइंटर खिसकाएँ",
  "chat.toolCall.cua.openApplication": "ऐप खोलें",
  "chat.toolCall.cua.openNamedApplication": "{app} खोलें",
  "chat.toolCall.cua.openTarget": "“{target}” फ़ोल्डर खोलें",
  "chat.toolCall.cua.performAction": "इंटरफ़ेस पर कार्रवाई करें",
  "chat.toolCall.cua.pressKey": "{key} दबाएँ",
  "chat.toolCall.cua.pressKeyAction": "दबाएँ",
  "chat.toolCall.cua.readClipboard": "क्लिपबोर्ड पढ़ें",
  "chat.toolCall.cua.readNamedApp": "{app} का इंटरफ़ेस पढ़ें",
  "chat.toolCall.cua.requestAccess": "Computer Use की अनुमतियाँ जाँचें",
  "chat.toolCall.cua.rightClick": "राइट-क्लिक करें",
  "chat.toolCall.cua.screenshot": "पूरी स्क्रीन का स्क्रीनशॉट लें",
  "chat.toolCall.cua.scroll": "स्क्रॉल करें",
  "chat.toolCall.cua.seconds": "{duration} सेकंड",
  "chat.toolCall.cua.selectText": "टेक्स्ट चुनें",
  "chat.toolCall.cua.setValue": "मान भरें",
  "chat.toolCall.cua.stop": "कंप्यूटर का नियंत्रण रोकें",
  "chat.toolCall.cua.tripleClick": "ट्रिपल-क्लिक करें",
  "chat.toolCall.cua.type": "टेक्स्ट टाइप करें",
  "chat.toolCall.cua.typeText": "“{text}” टाइप करें",
  "chat.toolCall.cua.wait": "इंटरफ़ेस की प्रतिक्रिया की प्रतीक्षा करें",
  "chat.toolCall.cua.waitDuration": "{duration} सेकंड प्रतीक्षा करें",
  "chat.toolCall.cua.writeClipboard": "क्लिपबोर्ड में लिखें",
  "chat.toolCall.cua.zoom": "स्क्रीन के हिस्से पर ज़ूम करें",
  "chat.toolCall.edit.deleted": "हटा दिया गया",
  "chat.toolCall.edit.deleting": "हटाया जा रहा है",
  "chat.toolCall.edit.edited": "संपादित किया गया",
  "chat.toolCall.edit.editing": "संपादन जारी है",
  "chat.toolCall.edit.multipleFiles": "{count} फ़ाइलें",
  "chat.toolCall.edit.updated": "अपडेट हो गया",
  "chat.toolCall.edit.updating": "अपडेट हो रहा है",
  "chat.toolCall.edit.writing": "लिखा जा रहा है",
  "chat.toolCall.edit.wrote": "लिख दिया गया",
  "chat.toolCall.execute.collapseCommand": "समेटें",
  "chat.toolCall.execute.conciseCompleted": "एक कमांड चलाई",
  "chat.toolCall.execute.execute": "चलाएँ",
  "chat.toolCall.execute.expandCommand": "पूरी कमांड दिखाएँ",
  "chat.toolCall.execute.noOutput": "कोई आउटपुट नहीं है।",
  "chat.toolCall.execute.ran": "चलाया गया",
  "chat.toolCall.execute.running": "चल रहा है",
  "chat.toolCall.execute.terminal": "टर्मिनल",
  "chat.toolCall.executeGroup.command.one": "{count} कमांड",
  "chat.toolCall.executeGroup.command.other": "{count} कमांड",
  "chat.toolCall.executeGroup.failed": "{count} विफल",
  "chat.toolCall.executeGroup.label": "टर्मिनल",
  "chat.toolCall.executeGroup.stopped": "{count} रुके",
  "chat.toolCall.expandDetails": "टूल का विवरण दिखाएँ",
  "chat.toolCall.explore.bucket.file.one": "फ़ाइल",
  "chat.toolCall.explore.bucket.file.other": "फ़ाइलें",
  "chat.toolCall.explore.bucket.items": "आइटम",
  "chat.toolCall.explore.bucket.list.one": "सूची",
  "chat.toolCall.explore.bucket.list.other": "सूचियाँ",
  "chat.toolCall.explore.bucket.search.one": "खोज",
  "chat.toolCall.explore.bucket.search.other": "खोजें",
  "chat.toolCall.explore.emptySummary": "0 फ़ाइलें",
  "chat.toolCall.explore.label": "पड़ताल करें",
  "chat.toolCall.fallback.copyFailed":
    "कॉपी नहीं हो सका। कृपया फिर कोशिश करें।",
  "chat.toolCall.fallback.noParameters": "कोई पैरामीटर नहीं है",
  "chat.toolCall.goal.label": "लक्ष्य",
  "chat.toolCall.kind.delete": "हटाएँ",
  "chat.toolCall.kind.edit": "संपादित करें",
  "chat.toolCall.kind.message": "संदेश",
  "chat.toolCall.kind.nodeRepl": "Node.js",
  "chat.toolCall.kind.read": "पढ़ें",
  "chat.toolCall.kind.response": "जवाब",
  "chat.toolCall.kind.search": "खोजें",
  "chat.toolCall.kind.sessionContext": "सेशन कॉन्टेक्स्ट",
  "chat.toolCall.kind.skill": "स्किल",
  "chat.toolCall.kind.taskOutput": "टास्क का आउटपुट",
  "chat.toolCall.kind.taskStop": "टास्क रोकें",
  "chat.toolCall.kind.terminal": "टर्मिनल",
  "chat.toolCall.kind.todo": "टू-डू",
  "chat.toolCall.kind.write": "लिखें",
  "chat.toolCall.loading": "लोड हो रहा है...",
  "chat.toolCall.mcp.callDetails": "कॉल का विवरण देखें",
  "chat.toolCall.mcp.copyResult": "परिणाम कॉपी करें",
  "chat.toolCall.mcp.description": "विवरण",
  "chat.toolCall.mcp.parameters": "पैरामीटर",
  "chat.toolCall.mcp.result": "परिणाम",
  "chat.toolCall.mcp.wrapLines": "लाइन रैपिंग चालू या बंद करें",
  "chat.toolCall.nodeRepl.completed": "पूरा हुआ",
  "chat.toolCall.nodeRepl.configureFailed":
    "वर्किंग डायरेक्टरी कॉन्फ़िगर नहीं हो सकी",
  "chat.toolCall.nodeRepl.configured": "वर्किंग डायरेक्टरी कॉन्फ़िगर हो गई",
  "chat.toolCall.nodeRepl.configuring":
    "वर्किंग डायरेक्टरी कॉन्फ़िगर की जा रही है",
  "chat.toolCall.nodeRepl.copyDetails": "रन का विवरण कॉपी करें",
  "chat.toolCall.nodeRepl.copyResult": "परिणाम कॉपी करें",
  "chat.toolCall.nodeRepl.denied": "कार्रवाई नहीं की गई",
  "chat.toolCall.nodeRepl.detailContent": "रन का विवरण",
  "chat.toolCall.nodeRepl.details": "रन का विवरण देखें",
  "chat.toolCall.nodeRepl.failed": "कार्रवाई विफल हुई",
  "chat.toolCall.nodeRepl.finished": "कार्रवाई पूरी हुई",
  "chat.toolCall.nodeRepl.fullResult": "पूरा परिणाम सहेज लिया गया ({size})",
  "chat.toolCall.nodeRepl.noResult": "दिखाने के लिए कोई परिणाम नहीं है।",
  "chat.toolCall.nodeRepl.openFullResult": "पूरा परिणाम देखें",
  "chat.toolCall.nodeRepl.processing": "काम जारी है",
  "chat.toolCall.nodeRepl.reset": "रन एनवायरनमेंट रीसेट हो गया",
  "chat.toolCall.nodeRepl.resetFailed": "रन एनवायरनमेंट रीसेट नहीं हो सका",
  "chat.toolCall.nodeRepl.resetting": "रन एनवायरनमेंट रीसेट हो रहा है",
  "chat.toolCall.nodeRepl.result": "परिणाम",
  "chat.toolCall.nodeRepl.resultImage": "परिणाम की इमेज",
  "chat.toolCall.nodeRepl.stopped": "कार्रवाई रोक दी गई",
  "chat.toolCall.nodeRepl.technicalDetails": "तकनीकी विवरण",
  "chat.toolCall.nodeRepl.wrapLines": "लाइन रैपिंग चालू या बंद करें",
  "chat.toolCall.planFile": "प्लान फ़ाइल",
  "chat.toolCall.read.read": "पढ़ लिया",
  "chat.toolCall.read.reading": "पढ़ा जा रहा है",
  "chat.toolCall.respondToCoordinator.completed": "पूरा हुआ",
  "chat.toolCall.respondToCoordinator.denied": "जवाब देने की अनुमति नहीं मिली",
  "chat.toolCall.respondToCoordinator.failed": "जवाब नहीं भेजा जा सका",
  "chat.toolCall.respondToCoordinator.queued": "जवाब कतार में है",
  "chat.toolCall.respondToCoordinator.replying": "जवाब दिया जा रहा है",
  "chat.toolCall.respondToCoordinator.stopped": "जवाब रोक दिया गया",
  "chat.toolCall.result": "परिणाम",
  "chat.toolCall.search.find": "ढूँढें",
  "chat.toolCall.search.findWithQuery": "{query} ढूँढें",
  "chat.toolCall.search.list": "सूची दिखाएँ",
  "chat.toolCall.search.listIn": "{cwd} में मौजूद आइटम की सूची दिखाएँ",
  "chat.toolCall.search.searched": "खोज पूरी हुई",
  "chat.toolCall.search.searching": "खोज जारी है",
  "chat.toolCall.sendMessage.denied": "भेजने की अनुमति नहीं मिली",
  "chat.toolCall.sendMessage.failed": "संदेश नहीं भेजा जा सका",
  "chat.toolCall.sendMessage.message": "संदेश",
  "chat.toolCall.sendMessage.sending": "भेजा जा रहा है",
  "chat.toolCall.sendMessage.sent": "भेज दिया गया",
  "chat.toolCall.sendMessage.stopped": "भेजना रोक दिया गया",
  "chat.toolCall.sendMessage.summary": "सारांश",
  "chat.toolCall.sendMessage.target": "टारगेट सबएजेंट",
  "chat.toolCall.sendMessage.to": "को",
  "chat.toolCall.sessionContext.noResult": "कोई कॉन्टेक्स्ट नहीं मिला।",
  "chat.toolCall.sessionContext.query": "क्वेरी",
  "chat.toolCall.sessionContext.read": "कॉन्टेक्स्ट पढ़ लिया",
  "chat.toolCall.sessionContext.reading": "कॉन्टेक्स्ट पढ़ा जा रहा है",
  "chat.toolCall.sessionContext.result": "परिणाम",
  "chat.toolCall.sessionContext.title": "सेशन कॉन्टेक्स्ट पढ़ें",
  "chat.toolCall.skill.args": "आर्ग्युमेंट",
  "chat.toolCall.skill.label": "स्किल",
  "chat.toolCall.skill.noOutput": "कोई आउटपुट नहीं।",
  "chat.toolCall.skill.ran": "स्किल चलाई गई",
  "chat.toolCall.skill.running": "स्किल चल रही है",
  "chat.toolCall.skill.unknown": "अज्ञात स्किल",
  "chat.toolCall.snapshot.loadFull": "टूल का पूरा डेटा लोड करें",
  "chat.toolCall.snapshot.loading": "लोड हो रहा है...",
  "chat.toolCall.snapshot.notice":
    "टूल के {fields} फ़ील्ड का डेटा छोटा किया गया है। दिखाया जा रहा प्रीव्यू: {previewBytes} / {fullBytes}।",
  "chat.toolCall.snapshot.retry": "लोड नहीं हो सका, फिर कोशिश करें",
  "chat.toolCall.source.subAgent": "सबएजेंट",
  "chat.toolCall.status.completed": "पूरा हुआ",
  "chat.toolCall.status.denied": "अनुमति नहीं मिली",
  "chat.toolCall.status.failed": "विफल",
  "chat.toolCall.status.pending": "लंबित",
  "chat.toolCall.status.running": "चल रहा है",
  "chat.toolCall.status.stopped": "रुका हुआ",
  "chat.toolCall.submitResult.rejected": "जमा करने का अनुरोध अस्वीकार हुआ",
  "chat.toolCall.submitResult.resultHeading": "जमा किया गया परिणाम",
  "chat.toolCall.submitResult.stopped": "जमा करने की प्रक्रिया रोक दी गई",
  "chat.toolCall.submitResult.submitted": "परिणाम जमा हो गया",
  "chat.toolCall.submitResult.submitting": "परिणाम जमा किया जा रहा है",
  "chat.toolCall.taskOutput.completed": "पूरा हुआ",
  "chat.toolCall.taskOutput.denied": "आउटपुट लेने की अनुमति नहीं मिली",
  "chat.toolCall.taskOutput.failed": "आउटपुट नहीं मिल सका",
  "chat.toolCall.taskOutput.fetching": "आउटपुट लिया जा रहा है",
  "chat.toolCall.taskOutput.retrieved": "आउटपुट मिल गया",
  "chat.toolCall.taskOutput.running": "टास्क चल रहा है",
  "chat.toolCall.taskOutput.stopped": "आउटपुट लेने की प्रक्रिया रोक दी गई",
  "chat.toolCall.taskOutput.taskFailed": "टास्क विफल हुआ",
  "chat.toolCall.taskOutput.taskStopped": "टास्क रोक दिया गया",
  "chat.toolCall.taskOutput.timeout": "इंतज़ार का समय समाप्त हो गया",
  "chat.toolCall.taskOutput.truncated": "बाकी आउटपुट छोड़ दिया गया।",
  "chat.toolCall.taskStop.cancelled": "रोकने का अनुरोध रद्द हुआ",
  "chat.toolCall.taskStop.command": "कमांड",
  "chat.toolCall.taskStop.denied": "रोकने की अनुमति नहीं मिली",
  "chat.toolCall.taskStop.description": "टास्क का विवरण",
  "chat.toolCall.taskStop.failed": "टास्क रोका नहीं जा सका",
  "chat.toolCall.taskStop.result": "परिणाम",
  "chat.toolCall.taskStop.stopped": "रोक दिया गया",
  "chat.toolCall.taskStop.stopping": "रोका जा रहा है",
  "chat.toolCall.taskStop.taskType": "टास्क का प्रकार",
  "chat.toolCall.taskStop.truncated":
    "टास्क के विवरण का कुछ हिस्सा काट दिया गया।",
  "chat.toolCall.todo.updated": "टू-डू अपडेट हुए",
  "chat.toolCall.todo.updating": "टू-डू अपडेट हो रहे हैं",
  "chat.toolCall.toolCall": "टूल कॉल",
  "chat.toolCall.webFetch.fetching": "वेब पेज प्राप्त किया जा रहा है",
  "chat.toolCall.workflow.amend.amended": "वर्कफ़्लो में बदलाव हो गया",
  "chat.toolCall.workflow.amend.amends": "बदला जाने वाला रन",
  "chat.toolCall.workflow.amend.awaitingConfirmation":
    "बदलाव की पुष्टि का इंतज़ार है",
  "chat.toolCall.workflow.amend.draft": "बदलाव का ड्राफ़्ट",
  "chat.toolCall.workflow.amend.ran": "वर्कफ़्लो में बदलाव",
  "chat.toolCall.workflow.amend.revising": "बदलाव को संशोधित किया जा रहा है",
  "chat.toolCall.workflow.amend.scriptUnchanged":
    "स्क्रिप्ट में कोई बदलाव नहीं",
  "chat.toolCall.workflow.amend.writing": "वर्कफ़्लो में बदलाव किया जा रहा है",
  "chat.toolCall.workflow.awaitingConfirmation":
    "वर्कफ़्लो की पुष्टि का इंतज़ार है",
  "chat.toolCall.workflow.card.agent": "{count} सबएजेंट",
  "chat.toolCall.workflow.card.agentWorking": "{count} सबएजेंट काम कर रहा है",
  "chat.toolCall.workflow.card.agents": "{count} सबएजेंट",
  "chat.toolCall.workflow.card.agentsWorking": "{count} सबएजेंट काम कर रहे हैं",
  "chat.toolCall.workflow.card.artifact": "{count} आर्टिफ़ैक्ट",
  "chat.toolCall.workflow.card.artifacts": "{count} आर्टिफ़ैक्ट",
  "chat.toolCall.workflow.card.completed": "वर्कफ़्लो पूरा हुआ",
  "chat.toolCall.workflow.card.ended": "वर्कफ़्लो समाप्त हुआ",
  "chat.toolCall.workflow.card.errored": "वर्कफ़्लो में त्रुटि आई",
  "chat.toolCall.workflow.card.hole": "{count} खाली जगह",
  "chat.toolCall.workflow.card.holes": "{count} खाली जगहें",
  "chat.toolCall.workflow.card.phase": "{count} चरण",
  "chat.toolCall.workflow.card.phases": "{count} चरण",
  "chat.toolCall.workflow.card.round": "राउंड {count}",
  "chat.toolCall.workflow.card.rounds": "{count} राउंड",
  "chat.toolCall.workflow.card.running": "वर्कफ़्लो चल रहा है",
  "chat.toolCall.workflow.card.started": "वर्कफ़्लो शुरू हुआ",
  "chat.toolCall.workflow.card.steps": "{done}/{total} स्टेप",
  "chat.toolCall.workflow.card.stopped": "वर्कफ़्लो रोक दिया गया",
  "chat.toolCall.workflow.card.superseded":
    "वर्कफ़्लो की जगह नया वर्कफ़्लो आ गया",
  "chat.toolCall.workflow.card.tokens": "{count} टोकन",
  "chat.toolCall.workflow.compiled": "कंपाइल हो गया",
  "chat.toolCall.workflow.completion.moreArtifacts": "{count} और",
  "chat.toolCall.workflow.completion.phases": "चरण",
  "chat.toolCall.workflow.completion.subagents": "सबएजेंट",
  "chat.toolCall.workflow.completion.time": "समय",
  "chat.toolCall.workflow.completion.tokens": "टोकन",
  "chat.toolCall.workflow.completion.unavailable": "उपलब्ध नहीं",
  "chat.toolCall.workflow.digest.hideAgents": "सबएजेंट छिपाएँ",
  "chat.toolCall.workflow.digest.hole": "{count} खाली जगह भरनी है",
  "chat.toolCall.workflow.digest.holes": "{count} खाली जगहें भरनी हैं",
  "chat.toolCall.workflow.digest.question": "{count} सवाल",
  "chat.toolCall.workflow.digest.questions": "{count} सवाल",
  "chat.toolCall.workflow.digest.showAgents": "सबएजेंट दिखाएँ",
  "chat.toolCall.workflow.draft": "वर्कफ़्लो का ड्राफ़्ट",
  "chat.toolCall.workflow.draftOrdinal": "ड्राफ़्ट {ordinal}",
  "chat.toolCall.workflow.escalate.answer": "जवाब",
  "chat.toolCall.workflow.escalate.asked": "मुख्य एजेंट से पूछा गया",
  "chat.toolCall.workflow.escalate.asking": "मुख्य एजेंट से पूछा जा रहा है",
  "chat.toolCall.workflow.escalate.context": "कॉन्टेक्स्ट",
  "chat.toolCall.workflow.escalate.fallbackName": "सवाल",
  "chat.toolCall.workflow.escalate.question": "सवाल",
  "chat.toolCall.workflow.fallbackName": "वर्कफ़्लो स्क्रिप्ट",
  "chat.toolCall.workflow.feedback": "कंपाइलर का फ़ीडबैक",
  "chat.toolCall.workflow.feedback.count": "{count} टिप्पणियाँ",
  "chat.toolCall.workflow.feedback.countOne": "{count} टिप्पणी",
  "chat.toolCall.workflow.feedback.lede":
    "टाइप जाँच विफल हुई, इसलिए कुछ नहीं चला। संशोधन करके फिर से जमा करने के लिए फ़ीडबैक मॉडल को वापस भेज दिया गया।",
  "chat.toolCall.workflow.feedback.lede.saved":
    "सहेजी गई वर्कफ़्लो फ़ाइल की टाइप जाँच विफल हुई, इसलिए कुछ नहीं चला। फ़ाइल को ठीक करने या उसका सुधरा हुआ वर्शन सहेजने के लिए फ़ीडबैक मॉडल को वापस भेज दिया गया।",
  "chat.toolCall.workflow.feedback.rule": "नियम {code}",
  "chat.toolCall.workflow.getRun.age": "{age} पहले",
  "chat.toolCall.workflow.getRun.fetched": "वर्कफ़्लो की स्थिति",
  "chat.toolCall.workflow.getRun.fetching":
    "वर्कफ़्लो की स्थिति जाँची जा रही है...",
  "chat.toolCall.workflow.getRun.health.cachedSteps": "{count} स्टेप कैश से",
  "chat.toolCall.workflow.getRun.health.cachedStepsOne": "{count} स्टेप कैश से",
  "chat.toolCall.workflow.getRun.health.concurrency":
    "एक साथ चल रहे काम {effective}/{cap}",
  "chat.toolCall.workflow.getRun.health.concurrencySince": "{age} से",
  "chat.toolCall.workflow.getRun.health.failures": "लगातार {count} विफलताएँ",
  "chat.toolCall.workflow.getRun.health.failuresOne": "लगातार {count} विफलता",
  "chat.toolCall.workflow.getRun.health.lastProgress":
    "पिछली प्रगति {age} पहले",
  "chat.toolCall.workflow.getRun.health.leftover":
    "नीचे ‘जारी’ दिख रहे {count} स्टेप उस प्रोसेस के हैं जो बंद हो चुका है। ये स्टेप अब नहीं चल रहे हैं।",
  "chat.toolCall.workflow.getRun.health.leftoverOne":
    "नीचे ‘जारी’ दिख रहा स्टेप उस प्रोसेस का है जो बंद हो चुका है। यह स्टेप अब नहीं चल रहा है।",
  "chat.toolCall.workflow.getRun.health.notStalled": "अटका नहीं है",
  "chat.toolCall.workflow.getRun.health.stalled": "{age} से अटका हुआ",
  "chat.toolCall.workflow.getRun.health.stalledNoClock": "अटका हुआ",
  "chat.toolCall.workflow.getRun.interruptedHint":
    "इस सेशन में पुष्टि नहीं हो पा रही है कि यह रन अब भी चल रहा है। हो सकता है यह बीच में रुक गया हो।",
  "chat.toolCall.workflow.getRun.logEmpty": "अभी कोई लॉग नहीं है",
  "chat.toolCall.workflow.getRun.nodesLine":
    "{observed} नोड · {done} पूरे · {running} चल रहे हैं · {failed} विफल",
  "chat.toolCall.workflow.getRun.phase.rounds": "{count} राउंड",
  "chat.toolCall.workflow.getRun.phase.roundsOne": "{count} राउंड",
  "chat.toolCall.workflow.getRun.phase.running": "{count} स्टेप जारी",
  "chat.toolCall.workflow.getRun.phase.settled": "{count} स्टेप निपटे",
  "chat.toolCall.workflow.getRun.phase.soFar": "अब तक {duration}",
  "chat.toolCall.workflow.getRun.phase.state.ahead": "आगामी",
  "chat.toolCall.workflow.getRun.phase.state.current": "जारी",
  "chat.toolCall.workflow.getRun.phase.state.done": "पूरा",
  "chat.toolCall.workflow.getRun.phase.state.unfinished": "अधूरा",
  "chat.toolCall.workflow.getRun.phase.unfinished": "{count} स्टेप अधूरे",
  "chat.toolCall.workflow.getRun.questionsUnknown":
    "इस सेशन में इस रन के लंबित सवाल दिखाई नहीं देते। रन फिर से शुरू करने पर सबएजेंट वे सवाल दोबारा पूछेंगे जिनके जवाब उन्हें अब भी चाहिए।",
  "chat.toolCall.workflow.getRun.runningNodes": "{count} नोड चल रहे हैं",
  "chat.toolCall.workflow.getRun.section.actors": "सबएजेंट",
  "chat.toolCall.workflow.getRun.section.error": "त्रुटि",
  "chat.toolCall.workflow.getRun.section.logTail": "लॉग",
  "chat.toolCall.workflow.getRun.section.result": "परिणाम",
  "chat.toolCall.workflow.getRun.subagent.inFlightAtStop":
    "रन रुकने के समय काम जारी था",
  "chat.toolCall.workflow.getRun.subagent.lastTool": "पिछला टूल: {name}",
  "chat.toolCall.workflow.getRun.subagent.onStep": "इस स्टेप पर {age} से",
  "chat.toolCall.workflow.getRun.subagent.parkedOn":
    "सवाल {qid} के जवाब की प्रतीक्षा में",
  "chat.toolCall.workflow.getRun.subagent.phase": "चरण {name}",
  "chat.toolCall.workflow.getRun.subagent.retryIn": "{duration} बाद फिर कोशिश",
  "chat.toolCall.workflow.getRun.subagent.state.done": "पूरा",
  "chat.toolCall.workflow.getRun.subagent.state.executing": "काम जारी",
  "chat.toolCall.workflow.getRun.subagent.state.failed": "विफल",
  "chat.toolCall.workflow.getRun.subagent.state.idle": "निष्क्रिय",
  "chat.toolCall.workflow.getRun.subagent.state.parked": "विराम पर",
  "chat.toolCall.workflow.getRun.subagent.state.unfinished": "अधूरा",
  "chat.toolCall.workflow.getRun.subagent.state.waiting": "प्रतीक्षारत",
  "chat.toolCall.workflow.getRun.subagent.steps": "{count} स्टेप",
  "chat.toolCall.workflow.getRun.subagent.stepsFailed": "{count} स्टेप विफल",
  "chat.toolCall.workflow.getRun.subagent.stepsOne": "{count} स्टेप",
  "chat.toolCall.workflow.getRun.subagent.task": "टास्क: {task}",
  "chat.toolCall.workflow.getRun.subagent.toolCalls": "{count} टूल कॉल",
  "chat.toolCall.workflow.getRun.subagent.toolCallsOne": "{count} टूल कॉल",
  "chat.toolCall.workflow.getRun.subagent.turn": "टर्न {count}",
  "chat.toolCall.workflow.getRun.subagent.waitedFor": "{age} से",
  "chat.toolCall.workflow.getRun.subagent.waitingBackoff": "बैकऑफ़ में",
  "chat.toolCall.workflow.getRun.subagent.waitingSlot":
    "स्लॉट की प्रतीक्षा में",
  "chat.toolCall.workflow.getRun.truncated":
    "इस कार्ड पर कुछ पंक्तियाँ नहीं दिखाई गई हैं।",
  "chat.toolCall.workflow.graph.card.reads": "{count} बार पढ़ा गया",
  "chat.toolCall.workflow.graph.card.tasks": "{count} टास्क",
  "chat.toolCall.workflow.graph.lane.anonymous": "बिना नाम का सबएजेंट",
  "chat.toolCall.workflow.graph.lane.anonymousIndexed":
    "बिना नाम का सबएजेंट {index}",
  "chat.toolCall.workflow.graph.lane.script": "स्क्रिप्ट",
  "chat.toolCall.workflow.graph.lane.unresolved": "पहचान नहीं हो सकी",
  "chat.toolCall.workflow.graph.phase.unphased": "बिना समूह के",
  "chat.toolCall.workflow.graph.phase.workflow": "वर्कफ़्लो",
  "chat.toolCall.workflow.graph.status.done": "पूरा हुआ",
  "chat.toolCall.workflow.graph.status.failed": "विफल",
  "chat.toolCall.workflow.graph.status.pending": "लंबित",
  "chat.toolCall.workflow.graph.status.running": "चल रहा है",
  "chat.toolCall.workflow.graph.truncated":
    "ग्राफ़ बहुत बड़ा है — कुछ प्रतिभागी छोड़ दिए गए।",
  "chat.toolCall.workflow.hole.awaitingConfirmation":
    "खाली जगह में भरी गई सामग्री की पुष्टि का इंतज़ार है",
  "chat.toolCall.workflow.hole.draft": "खाली जगह भरने का ड्राफ़्ट",
  "chat.toolCall.workflow.hole.draftPath": "ड्राफ़्ट",
  "chat.toolCall.workflow.hole.filled": "खाली जगह भर दी गई",
  "chat.toolCall.workflow.hole.head.title":
    "खाली जगह “{name}” · एजेंट ने भरी · {time}",
  "chat.toolCall.workflow.hole.head.title.untimed":
    "खाली जगह “{name}” · एजेंट ने भरी",
  "chat.toolCall.workflow.hole.open": "“{name}” में भरी गई सामग्री खोलें",
  "chat.toolCall.workflow.hole.phasesAdded": "{count} चरण",
  "chat.toolCall.workflow.hole.ran": "खाली जगह में भरी गई सामग्री",
  "chat.toolCall.workflow.hole.revising":
    "खाली जगह में भरी गई सामग्री संशोधित की जा रही है",
  "chat.toolCall.workflow.hole.stands.after": "खाली जगह “{before}” के बाद है;",
  "chat.toolCall.workflow.hole.stands.before": "खाली जगह “{after}” से पहले है;",
  "chat.toolCall.workflow.hole.stands.between":
    "खाली जगह “{before}” के बाद और “{after}” से पहले है;",
  "chat.toolCall.workflow.hole.waited": "इंतज़ार में · {time}",
  "chat.toolCall.workflow.hole.waiting": "इंतज़ार में",
  "chat.toolCall.workflow.hole.writing": "खाली जगह भरी जा रही है",
  "chat.toolCall.workflow.list.count": "{count} वर्कफ़्लो",
  "chat.toolCall.workflow.list.countOne": "{count} वर्कफ़्लो",
  "chat.toolCall.workflow.list.empty":
    "इस प्रोजेक्ट में कोई सहेजा गया वर्कफ़्लो नहीं है",
  "chat.toolCall.workflow.list.invalid": "{count} फ़ाइलें पढ़ी नहीं जा सकीं",
  "chat.toolCall.workflow.list.invalidOne": "{count} फ़ाइल पढ़ी नहीं जा सकी",
  "chat.toolCall.workflow.list.listed": "सहेजे गए वर्कफ़्लो",
  "chat.toolCall.workflow.list.listing":
    "सहेजे गए वर्कफ़्लो की सूची बन रही है...",
  "chat.toolCall.workflow.listRuns.count": "{count} रन",
  "chat.toolCall.workflow.listRuns.countOne": "{count} रन",
  "chat.toolCall.workflow.listRuns.empty": "अभी कोई वर्कफ़्लो रन नहीं है",
  "chat.toolCall.workflow.listRuns.interrupted": "शायद बीच में रुक गया",
  "chat.toolCall.workflow.listRuns.listed": "वर्कफ़्लो रन",
  "chat.toolCall.workflow.listRuns.listing": "वर्कफ़्लो रन की सूची बन रही है",
  "chat.toolCall.workflow.listRuns.ownSession": "यह सेशन",
  "chat.toolCall.workflow.listRuns.truncated":
    "सिर्फ़ सबसे हाल के रन दिखाए जा रहे हैं",
  "chat.toolCall.workflow.models.count": "{count} मॉडल",
  "chat.toolCall.workflow.models.countOne": "{count} मॉडल",
  "chat.toolCall.workflow.models.current": "वर्तमान",
  "chat.toolCall.workflow.models.empty":
    "इस होस्ट पर कोई मॉडल कॉन्फ़िगर नहीं है",
  "chat.toolCall.workflow.models.levels":
    "सोचने के स्तर: {levels} (डिफ़ॉल्ट {default})",
  "chat.toolCall.workflow.models.levelsNoDefault": "सोचने के स्तर: {levels}",
  "chat.toolCall.workflow.models.listed": "उपलब्ध मॉडल",
  "chat.toolCall.workflow.models.listing": "मॉडल की सूची बन रही है...",
  "chat.toolCall.workflow.models.noLevels": "सोचने के स्तर उपलब्ध नहीं हैं",
  "chat.toolCall.workflow.models.provider": "प्रोवाइडर",
  "chat.toolCall.workflow.models.truncated": "सिर्फ़ कुछ मॉडल दिखाए गए हैं",
  "chat.toolCall.workflow.noScript": "कोई वर्कफ़्लो स्क्रिप्ट नहीं दी गई।",
  "chat.toolCall.workflow.notRun": "नहीं चला",
  "chat.toolCall.workflow.openRunDetails": "रन का विवरण खोलें",
  "chat.toolCall.workflow.ran": "वर्कफ़्लो",
  "chat.toolCall.workflow.resolveQuestion.answer": "जवाब",
  "chat.toolCall.workflow.resolveQuestion.answered": "सवाल का जवाब दिया गया",
  "chat.toolCall.workflow.resolveQuestion.answering":
    "सवाल का जवाब दिया जा रहा है",
  "chat.toolCall.workflow.resolveQuestion.fallbackName": "जवाब",
  "chat.toolCall.workflow.resolveQuestion.outcome": "परिणाम",
  "chat.toolCall.workflow.resolveQuestion.questionId": "सवाल का ID",
  "chat.toolCall.workflow.resumeRun.hint":
    "रन उसी रन ID के साथ जारी रहता है। पूरे हो चुके स्टेप जर्नल से रीप्ले होते हैं और अधूरे स्टेप फिर से सौंपे जाते हैं। रन पूरा होने पर अंतिम आउटपुट के साथ सूचना मिलेगी।",
  "chat.toolCall.workflow.resumeRun.inBackground": "बैकग्राउंड में चल रहा है",
  "chat.toolCall.workflow.resumeRun.label": "वर्कफ़्लो रन फिर से शुरू हुआ",
  "chat.toolCall.workflow.resumeRun.resuming":
    "वर्कफ़्लो रन फिर से शुरू हो रहा है",
  "chat.toolCall.workflow.revising": "वर्कफ़्लो संशोधित किया जा रहा है",
  "chat.toolCall.workflow.run.actor.notStarted.body":
    "इस सबएजेंट से अभी कुछ नहीं पूछा गया है। पहला स्टेप सौंपते ही इसकी बातचीत का रिकॉर्ड यहाँ दिखाई देगा।",
  "chat.toolCall.workflow.run.actor.notStarted.title": "अभी शुरू नहीं हुआ",
  "chat.toolCall.workflow.run.amends": "बदला जाने वाला रन",
  "chat.toolCall.workflow.run.artifacts.addToCanvas": "कैनवास में जोड़ें",
  "chat.toolCall.workflow.run.artifacts.canvasPinEvicted":
    'कैनवास पिन किए गए आर्टिफ़ैक्ट की सीमा तक पहुँच गया; सबसे पहले पिन किया गया "{title}" हटा दिया गया।',
  "chat.toolCall.workflow.run.artifacts.collapse": "आर्टिफ़ैक्ट छिपाएँ",
  "chat.toolCall.workflow.run.artifacts.copied": "कॉपी किया गया",
  "chat.toolCall.workflow.run.artifacts.copy": "कॉपी करें",
  "chat.toolCall.workflow.run.artifacts.expand": "आर्टिफ़ैक्ट दिखाएँ",
  "chat.toolCall.workflow.run.artifacts.kind.board": "बोर्ड",
  "chat.toolCall.workflow.run.artifacts.kind.chart": "चार्ट",
  "chat.toolCall.workflow.run.artifacts.kind.file": "फ़ाइल",
  "chat.toolCall.workflow.run.artifacts.kind.markdown": "दस्तावेज़",
  "chat.toolCall.workflow.run.artifacts.kind.metrics": "मेट्रिक्स",
  "chat.toolCall.workflow.run.artifacts.kind.table": "तालिका",
  "chat.toolCall.workflow.run.artifacts.loadError":
    "यह आर्टिफ़ैक्ट लोड नहीं हो सका।",
  "chat.toolCall.workflow.run.artifacts.loading":
    "आर्टिफ़ैक्ट लोड हो रहा है...",
  "chat.toolCall.workflow.run.artifacts.localOnly":
    "प्रीव्यू सिर्फ़ लोकल वर्कस्पेस में उपलब्ध है।",
  "chat.toolCall.workflow.run.artifacts.missing":
    "यह आर्टिफ़ैक्ट अब उपलब्ध नहीं है।",
  "chat.toolCall.workflow.run.artifacts.nextVersion": "अगला वर्शन",
  "chat.toolCall.workflow.run.artifacts.open": "आर्टिफ़ैक्ट खोलें",
  "chat.toolCall.workflow.run.artifacts.openAsFile": "फ़ाइल के रूप में खोलें",
  "chat.toolCall.workflow.run.artifacts.openAsFileFailed":
    "इस आर्टिफ़ैक्ट को फ़ाइल के रूप में नहीं खोला जा सका",
  "chat.toolCall.workflow.run.artifacts.openInBrowser": "ब्राउज़र में खोलें",
  "chat.toolCall.workflow.run.artifacts.openInBrowserNote":
    "इससे आपके वर्कस्पेस वाली कॉपी खुलती है, इस वर्शन के लिए पिन किए गए बाइट नहीं।",
  "chat.toolCall.workflow.run.artifacts.preset.empty": "अभी कोई डेटा नहीं है",
  "chat.toolCall.workflow.run.artifacts.preset.items": "{count} आइटम",
  "chat.toolCall.workflow.run.artifacts.preset.otherColumn": "अन्य",
  "chat.toolCall.workflow.run.artifacts.presetInvalid":
    "इस डैशबोर्ड की परिभाषा रेंडर नहीं की जा सकती।",
  "chat.toolCall.workflow.run.artifacts.previousVersion": "पिछला वर्शन",
  "chat.toolCall.workflow.run.artifacts.removeFromCanvas": "कैनवास से हटाएँ",
  "chat.toolCall.workflow.run.artifacts.reveal": "वर्कस्पेस में दिखाएँ",
  "chat.toolCall.workflow.run.artifacts.title": "आर्टिफ़ैक्ट",
  "chat.toolCall.workflow.run.artifacts.unavailable":
    "इस बातचीत के लिए आर्टिफ़ैक्ट का विवरण उपलब्ध नहीं है।",
  "chat.toolCall.workflow.run.artifacts.unsupported":
    "इस तरह की फ़ाइल का प्रीव्यू उपलब्ध नहीं है। फ़ाइल वर्कस्पेस में उपलब्ध है।",
  "chat.toolCall.workflow.run.artifacts.version": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionOf": "v{version} (कुल {total})",
  "chat.toolCall.workflow.run.artifacts.versionTail": "v{version}",
  "chat.toolCall.workflow.run.cancel": "रन रोकें",
  "chat.toolCall.workflow.run.cancelDisabled":
    "केवल चल रहे वर्कफ़्लो को रोका जा सकता है।",
  "chat.toolCall.workflow.run.cancelling": "रोका जा रहा है...",
  "chat.toolCall.workflow.run.concurrency.cooldown": "{time} तक विराम",
  "chat.toolCall.workflow.run.concurrency.label": "एक साथ अधिकतम {cap}",
  "chat.toolCall.workflow.run.configure": "कॉन्फ़िगर करें",
  "chat.toolCall.workflow.run.event.actorCreated": "सबएजेंट बनाया गया",
  "chat.toolCall.workflow.run.event.concurrencyChanged":
    "एक साथ चलने वाले कामों की संख्या {previous} → {next}",
  "chat.toolCall.workflow.run.event.escalationRaised":
    "मुख्य एजेंट से पूछा गया",
  "chat.toolCall.workflow.run.event.escalationResolved": "जवाब दिया गया",
  "chat.toolCall.workflow.run.event.importCacheClosed":
    "वर्कस्पेस में लिखे जाने से कैश बंद हुआ",
  "chat.toolCall.workflow.run.event.log": "लॉग",
  "chat.toolCall.workflow.run.event.nodeDispatched": "काम सौंपा गया",
  "chat.toolCall.workflow.run.event.nodeExecuting": "अनुरोध भेजा गया",
  "chat.toolCall.workflow.run.event.nodeNudged": "याद दिलाया गया",
  "chat.toolCall.workflow.run.event.nodeQueued": "कतार में जोड़ा गया",
  "chat.toolCall.workflow.run.event.nodeRepairing":
    "सुधार जारी है (प्रयास {attempt})",
  "chat.toolCall.workflow.run.event.nodeSettled": "समाप्त · {outcome}",
  "chat.toolCall.workflow.run.event.nodeSettledCached":
    "समाप्त · {outcome} (कैश से)",
  "chat.toolCall.workflow.run.event.nodeWaitingBackoff":
    "प्रोवाइडर का इंतज़ार है ({reason}) · {seconds} सेकंड बाद फिर कोशिश होगी",
  "chat.toolCall.workflow.run.event.nodeWaitingSlot": "स्लॉट का इंतज़ार है",
  "chat.toolCall.workflow.run.event.phaseEntered": "चरण में प्रवेश किया",
  "chat.toolCall.workflow.run.event.report": "रिपोर्ट दी गई",
  "chat.toolCall.workflow.run.event.runCapsChanged":
    "एक साथ चलने वाले कामों की सीमा {previous} → {next}",
  "chat.toolCall.workflow.run.event.runSettled": "रन समाप्त · {status}",
  "chat.toolCall.workflow.run.event.runStarted": "रन शुरू हुआ",
  "chat.toolCall.workflow.run.event.unknown": "{type}",
  "chat.toolCall.workflow.run.event.usageUpdated": "उपयोग का विवरण अपडेट हुआ",
  "chat.toolCall.workflow.run.graph.unavailable":
    "इस बातचीत के दिखाई देने वाले इतिहास में वर्कफ़्लो ग्राफ़ नहीं है।",
  "chat.toolCall.workflow.run.hole.filledAt": "भर दी गई · {time}",
  "chat.toolCall.workflow.run.hole.waitingFor":
    "एजेंट के इसे भरने का इंतज़ार है",
  "chat.toolCall.workflow.run.outcome.cancelled": "रद्द",
  "chat.toolCall.workflow.run.outcome.failed": "विफल",
  "chat.toolCall.workflow.run.outcome.ok": "सफल",
  "chat.toolCall.workflow.run.phase.collapse": "चरण {name} छिपाएँ",
  "chat.toolCall.workflow.run.phase.expand": "चरण {name} दिखाएँ",
  "chat.toolCall.workflow.run.questions.title": "जवाब का इंतज़ार है",
  "chat.toolCall.workflow.run.rejection.cancel.cancel_not_supported":
    "इस रन को यहाँ से नहीं रोका जा सकता।",
  "chat.toolCall.workflow.run.rejection.cancel.generic":
    "रन को रोका नहीं जा सका ({code})।",
  "chat.toolCall.workflow.run.rejection.cancel.not_found":
    "यह रन इस एजेंट में नहीं चल रहा है, इसलिए कुछ भी नहीं रोका गया।",
  "chat.toolCall.workflow.run.rejection.cancel.not_running":
    "यह रन पहले ही समाप्त हो चुका है, इसलिए कुछ भी नहीं रोका गया।",
  "chat.toolCall.workflow.run.rejection.cancel.unsupported":
    "यह एजेंट वर्कफ़्लो रन नहीं रोक सकता।",
  "chat.toolCall.workflow.run.rejection.resume.already_running":
    "यह रन पहले से चल रहा है।",
  "chat.toolCall.workflow.run.rejection.resume.compile_failed":
    "सहेजी गई स्क्रिप्ट अब वर्कफ़्लो फ़साड के इस वर्शन के साथ कंपाइल नहीं होती। एजेंट से कहें कि वर्कफ़्लो को फिर से शुरू करने के बजाय उसमें बदलाव करे।",
  "chat.toolCall.workflow.run.rejection.resume.generic":
    "रन फिर से शुरू नहीं किया जा सका ({code})।",
  "chat.toolCall.workflow.run.rejection.resume.not_found":
    "यह रन इस सेशन के जर्नल में नहीं है।",
  "chat.toolCall.workflow.run.rejection.resume.not_resumable":
    "केवल रुके हुए रन को फिर से शुरू किया जा सकता है।",
  "chat.toolCall.workflow.run.rejection.resume.script_mismatch":
    "सहेजी गई स्क्रिप्ट अब अपने दर्ज हैश से मेल नहीं खाती।",
  "chat.toolCall.workflow.run.rejection.resume.script_missing":
    "इस रन में दोबारा चलाने के लिए कोई स्क्रिप्ट सहेजी नहीं गई है।",
  "chat.toolCall.workflow.run.rejection.resume.superseded":
    "एक संशोधित रन ने इस रन की जगह ले ली है। नया रन खोलें।",
  "chat.toolCall.workflow.run.rejection.resume.unsupported":
    "यह एजेंट वर्कफ़्लो रन फिर से शुरू नहीं कर सकता।",
  "chat.toolCall.workflow.run.result.completedHint":
    "यह रन पूरा हो गया। इसका परिणाम बैकग्राउंड परिणाम संदेश के रूप में बातचीत में भेजा गया।",
  "chat.toolCall.workflow.run.result.erroredTitle": "रन में त्रुटि हुई",
  "chat.toolCall.workflow.run.result.noError":
    "त्रुटि का कोई विवरण दर्ज नहीं हुआ।",
  "chat.toolCall.workflow.run.result.stoppedTitle": "रन रुक गया",
  "chat.toolCall.workflow.run.result.title": "परिणाम",
  "chat.toolCall.workflow.run.resumable": "फिर से शुरू किया जा सकता है",
  "chat.toolCall.workflow.run.resume": "रन फिर से शुरू करें",
  "chat.toolCall.workflow.run.resumeHint":
    "जहाँ रन रुका था, वहीं से जारी रखें। पूरे हो चुके स्टेप दोबारा इस्तेमाल होते हैं और बीच में रुके स्टेप फिर से चलते हैं।",
  "chat.toolCall.workflow.run.settings.apply": "लागू करें",
  "chat.toolCall.workflow.run.settings.applying": "लागू किया जा रहा है...",
  "chat.toolCall.workflow.run.settings.consequence.concurrencyLive":
    "यह बदलाव इस रन पर तुरंत लागू होगा। नया रन शुरू नहीं होगा।",
  "chat.toolCall.workflow.run.settings.consequence.errored":
    "इन सेटिंग्स के साथ नए रन में फिर से कोशिश होगी। पूरे हो चुके स्टेप बरकरार रहेंगे।",
  "chat.toolCall.workflow.run.settings.consequence.pending":
    "इन सेटिंग्स के साथ नया रन शुरू होगा। इस रन का कोई स्टेप अभी शुरू नहीं हुआ है।",
  "chat.toolCall.workflow.run.settings.consequence.running":
    "यह रन रुकेगा और इन सेटिंग्स के साथ नया रन शुरू होगा। पूरे हो चुके स्टेप बरकरार रहेंगे।",
  "chat.toolCall.workflow.run.settings.consequence.stopped":
    "इन सेटिंग्स के साथ काम नए रन में जारी रहेगा। पूरे हो चुके स्टेप बरकरार रहेंगे।",
  "chat.toolCall.workflow.run.settings.limit":
    "एक साथ चलने वाले कामों की अधिकतम संख्या",
  "chat.toolCall.workflow.run.settings.limit.atDefault": "= डिफ़ॉल्ट",
  "chat.toolCall.workflow.run.settings.limit.decrease":
    "एक साथ चलने वाले कामों की सीमा घटाएँ",
  "chat.toolCall.workflow.run.settings.limit.default": "डिफ़ॉल्ट {n}",
  "chat.toolCall.workflow.run.settings.limit.increase":
    "एक साथ चलने वाले कामों की सीमा बढ़ाएँ",
  "chat.toolCall.workflow.run.settings.model": "सबएजेंट मॉडल",
  "chat.toolCall.workflow.run.settings.model.noCatalog":
    "इस एजेंट के पास मॉडल कैटलॉग नहीं है। सबएजेंट सेशन मॉडल ही इस्तेमाल करेंगे।",
  "chat.toolCall.workflow.run.settings.model.session": "सेशन मॉडल",
  "chat.toolCall.workflow.run.settings.model.sessionFallback": "सेशन मॉडल",
  "chat.toolCall.workflow.run.settings.model.unavailable": "अनुपलब्ध",
  "chat.toolCall.workflow.run.settings.rejection.compile_failed":
    "सहेजी गई स्क्रिप्ट अब वर्कफ़्लो फ़साड के इस वर्शन के साथ कंपाइल नहीं होती। एजेंट से वर्कफ़्लो में बदलाव करने को कहें।",
  "chat.toolCall.workflow.run.settings.rejection.generic":
    "सेटिंग्स नहीं बदली जा सकीं ({code})।",
  "chat.toolCall.workflow.run.settings.rejection.missing_boundaries":
    "इस रन के रिकॉर्ड इतने पुराने हैं कि पूरा हो चुका काम नए रन में नहीं ले जाया जा सकता।",
  "chat.toolCall.workflow.run.settings.rejection.model_unavailable":
    "यह मॉडल अभी इस एजेंट पर उपलब्ध नहीं है।",
  "chat.toolCall.workflow.run.settings.rejection.not_configurable":
    "अब इस रन की सेटिंग्स नहीं बदली जा सकतीं।",
  "chat.toolCall.workflow.run.settings.rejection.not_found":
    "इस बातचीत के रिकॉर्ड में यह रन नहीं है।",
  "chat.toolCall.workflow.run.settings.rejection.script_missing":
    "इस रन की स्क्रिप्ट सहेजी नहीं गई, इसलिए यहाँ इसकी सेटिंग्स नहीं बदली जा सकतीं।",
  "chat.toolCall.workflow.run.settings.rejection.start_failed":
    "नया रन शुरू नहीं हो सका ({message})।",
  "chat.toolCall.workflow.run.settings.rejection.unchanged":
    "ये इस रन की मौजूदा सेटिंग्स हैं।",
  "chat.toolCall.workflow.run.settings.rejection.unsupported":
    "यह एजेंट यहाँ से वर्कफ़्लो की सेटिंग्स नहीं बदल सकता।",
  "chat.toolCall.workflow.run.settings.title": "वर्कफ़्लो कॉन्फ़िगर करें",
  "chat.toolCall.workflow.run.status.completed": "पूरा",
  "chat.toolCall.workflow.run.status.errored": "त्रुटि आई",
  "chat.toolCall.workflow.run.status.pending": "लंबित",
  "chat.toolCall.workflow.run.status.running": "जारी",
  "chat.toolCall.workflow.run.status.stopped": "रुका हुआ",
  "chat.toolCall.workflow.run.stopHint":
    "आप इसे बाद में फिर से शुरू कर सकते हैं। पूरे हो चुके स्टेप सुरक्षित रहेंगे।",
  "chat.toolCall.workflow.run.stopReason.interrupted": "प्रोसेस बंद हो गया",
  "chat.toolCall.workflow.run.stopReason.model": "एजेंट ने रोका",
  "chat.toolCall.workflow.run.stopReason.provider": "मॉडल में त्रुटि",
  "chat.toolCall.workflow.run.stopReason.superseded": "दूसरे रन ने जगह ली",
  "chat.toolCall.workflow.run.stopReason.user": "आपने रोका",
  "chat.toolCall.workflow.run.subagentModel.label": "सबएजेंट: {model}",
  "chat.toolCall.workflow.run.supersededBy": "इसकी जगह लेने वाला रन",
  "chat.toolCall.workflow.run.throttle.reason.offpeak":
    "कम लोड वाले समय की कतार",
  "chat.toolCall.workflow.run.throttle.reason.overloaded":
    "लोड बहुत ज़्यादा है",
  "chat.toolCall.workflow.run.throttle.reason.rateLimited":
    "अनुरोधों की दर सीमित है",
  "chat.toolCall.workflow.run.throttle.reason.transient": "अस्थायी त्रुटि",
  "chat.toolCall.workflow.run.truncated":
    "कुल {total} में से {shown} स्टेप का विवरण दिखाया गया है",
  "chat.toolCall.workflow.run.untracked.body":
    "यह रन उन हाल के रन में शामिल नहीं है जिनकी स्थिति लाइव ट्रैक की जाती है। इसका रिकॉर्ड अब भी पूरा है।",
  "chat.toolCall.workflow.run.untracked.title": "लाइव ट्रैकिंग बंद है",
  "chat.toolCall.workflow.run.usage.label": "उपयोग",
  "chat.toolCall.workflow.run.usage.tokens": "{tokens} टोकन",
  "chat.toolCall.workflow.run.usage.value": "{tokens} टोकन · {steps} स्टेप",
  "chat.toolCall.workflow.running": "वर्कफ़्लो की जाँच हो रही है",
  "chat.toolCall.workflow.save.overwrite": "ओवरराइट करें",
  "chat.toolCall.workflow.save.saved": "वर्कफ़्लो सहेजा गया",
  "chat.toolCall.workflow.save.saving": "वर्कफ़्लो सहेजा जा रहा है...",
  "chat.toolCall.workflow.save.scope.global":
    "ग्लोबल · हर प्रोजेक्ट में दिखता है",
  "chat.toolCall.workflow.save.scope.hiddenByProject":
    "इस प्रोजेक्ट में पहले से इसी नाम का वर्कफ़्लो है, इसलिए यह वर्कफ़्लो यहाँ छिप जाएगा",
  "chat.toolCall.workflow.save.scope.hidesGlobal":
    "इस वर्कफ़्लो के कारण इसी नाम का ग्लोबल वर्कफ़्लो यहाँ छिप जाएगा",
  "chat.toolCall.workflow.save.scope.label": "दायरा",
  "chat.toolCall.workflow.save.scope.project": "प्रोजेक्ट",
  "chat.toolCall.workflow.saveRun.action": "सहेजें",
  "chat.toolCall.workflow.saveRun.announce.global":
    "ग्लोबल वर्कफ़्लो के रूप में सहेजा गया",
  "chat.toolCall.workflow.saveRun.announce.project": "प्रोजेक्ट में सहेजा गया",
  "chat.toolCall.workflow.saveRun.chip": "सहेजा गया",
  "chat.toolCall.workflow.saveRun.chip.hint": "वर्कफ़्लो हब में देखें",
  "chat.toolCall.workflow.saveRun.consequence":
    "{path} पर लिखा जाएगा। फिर ऑटोमेशन › वर्कफ़्लो से इसे नाम के ज़रिए दोबारा चला सकते हैं।",
  "chat.toolCall.workflow.saveRun.description": "विवरण",
  "chat.toolCall.workflow.saveRun.description.helper":
    "वर्कफ़्लो हब में बाद में बता सकते हैं कि इसे कब इस्तेमाल करें और इसके आर्ग्युमेंट जोड़ सकते हैं।",
  "chat.toolCall.workflow.saveRun.error.compile_failed":
    "स्क्रिप्ट की टाइप जाँच विफल रही। कुछ भी नहीं लिखा गया।",
  "chat.toolCall.workflow.saveRun.error.generic": "सहेजने में त्रुटि हुई।",
  "chat.toolCall.workflow.saveRun.error.invalid_name":
    "सिर्फ़ अक्षर, अंक और - _ . इस्तेमाल करें।",
  "chat.toolCall.workflow.saveRun.error.run_not_found":
    "यहाँ इस रन का रिकॉर्ड नहीं है, इसलिए इसे सीधे सहेजा नहीं जा सकता।",
  "chat.toolCall.workflow.saveRun.error.script_missing":
    "इस रन की स्क्रिप्ट सहेजी नहीं गई। ऊपर दिया गया विकल्प इस्तेमाल करें।",
  "chat.toolCall.workflow.saveRun.error.target_exists":
    "इस नाम का वर्कफ़्लो पहले से है। ओवरराइट करने की पुष्टि करें और फिर से सहेजें।",
  "chat.toolCall.workflow.saveRun.error.write_error":
    "लिखने में त्रुटि हुई। कुछ भी सहेजा नहीं गया।",
  "chat.toolCall.workflow.saveRun.lead": "Quin को इसे बेहतर बनाकर सहेजने दें",
  "chat.toolCall.workflow.saveRun.lead.hint":
    "Quin इससे आपके लिए दोबारा इस्तेमाल करने लायक वर्कफ़्लो तैयार करता है, फिर आपसे पुष्टि माँगता है।",
  "chat.toolCall.workflow.saveRun.lead.sending": "Quin को सौंप दिया गया...",
  "chat.toolCall.workflow.saveRun.lead.unsupported":
    "यह एजेंट सीधे सहेज नहीं सकता।",
  "chat.toolCall.workflow.saveRun.name": "नाम",
  "chat.toolCall.workflow.saveRun.name.helper":
    "अक्षर, अंक और - _ . इस्तेमाल कर सकते हैं। अधिकतम 64 वर्ण",
  "chat.toolCall.workflow.saveRun.name.invalid":
    "सिर्फ़ अक्षर, अंक और - _ . इस्तेमाल करें।",
  "chat.toolCall.workflow.saveRun.name.placeholder": "pr-layered-review",
  "chat.toolCall.workflow.saveRun.or": "या इसे ज्यों का त्यों सहेजें",
  "chat.toolCall.workflow.saveRun.overwrite":
    "इस प्रोजेक्ट में इस नाम का वर्कफ़्लो पहले से है। सहेजने पर वह ओवरराइट हो जाएगा। उसके रन रिकॉर्ड बने रहेंगे।",
  "chat.toolCall.workflow.saveRun.runAgain": "दोबारा चलाएँ",
  "chat.toolCall.workflow.saveRun.scope.remoteOnly":
    "रिमोट प्रोजेक्ट में वर्कफ़्लो सिर्फ़ उसी प्रोजेक्ट में सहेज सकते हैं।",
  "chat.toolCall.workflow.saveRun.shadowing": "{text}।",
  "chat.toolCall.workflow.saveRun.starting": "शुरू हो रहा है...",
  "chat.toolCall.workflow.saveRun.submit": "ज्यों का त्यों सहेजें",
  "chat.toolCall.workflow.saveRun.submit.overwrite":
    "ओवरराइट करके ज्यों का त्यों सहेजें",
  "chat.toolCall.workflow.saveRun.submit.saving": "सहेजा जा रहा है...",
  "chat.toolCall.workflow.saveRun.title": "वर्कफ़्लो सहेजें",
  "chat.toolCall.workflow.scope.global": "ग्लोबल",
  "chat.toolCall.workflow.script.args.truncated":
    "जर्नल में दर्ज करने से पहले आर्ग्युमेंट छोटे किए गए थे।",
  "chat.toolCall.workflow.script.kind.step": "स्टेप",
  "chat.toolCall.workflow.script.listTruncated":
    "सिर्फ़ पहले {count} स्टेप दिखाए गए हैं।",
  "chat.toolCall.workflow.script.loadFailed":
    "स्क्रिप्ट के स्टेप लोड नहीं हो सके: {error}",
  "chat.toolCall.workflow.script.notStarted.body":
    "जैसे ही स्क्रिप्ट प्रोजेक्ट पर काम करती है, यहाँ पढ़ने, खोजने और कमांड चलाने की गतिविधियाँ दिखाई देती हैं।",
  "chat.toolCall.workflow.script.notStarted.title":
    "स्क्रिप्ट ने अभी कोई स्टेप नहीं चलाया है",
  "chat.toolCall.workflow.script.now": "अभी",
  "chat.toolCall.workflow.script.result.empty": "कोई मिलान नहीं मिला।",
  "chat.toolCall.workflow.script.result.files": "{count} फ़ाइलें",
  "chat.toolCall.workflow.script.result.lines": "{count} पंक्तियाँ",
  "chat.toolCall.workflow.script.result.loadFailed":
    "परिणाम लोड नहीं हो सका: {error}",
  "chat.toolCall.workflow.script.result.loading": "लोड हो रहा है...",
  "chat.toolCall.workflow.script.result.matches": "{count} मिलान",
  "chat.toolCall.workflow.script.result.more": "… {count} और",
  "chat.toolCall.workflow.script.result.stderr": "stderr",
  "chat.toolCall.workflow.script.result.truncated":
    "कुल {total} में से पहले {shown} दिखाए गए हैं। पूरा परिणाम जर्नल में उपलब्ध है।",
  "chat.toolCall.workflow.script.search.in": "में",
  "chat.toolCall.workflow.script.startedAgo": "{ago} पहले शुरू हुआ",
  "chat.toolCall.workflow.script.status.exit": "एग्ज़िट कोड {code}",
  "chat.toolCall.workflow.script.status.replayed": "रीप्ले किया गया",
  "chat.toolCall.workflow.script.status.replayedHint":
    "पिछले किसी रन के जर्नल से रीप्ले किया गया। कमांड दोबारा नहीं चली।",
  "chat.toolCall.workflow.script.status.timedOut": "समय सीमा समाप्त",
  "chat.toolCall.workflow.script.summary.phases": "{count} चरण",
  "chat.toolCall.workflow.script.summary.phases.one": "1 चरण",
  "chat.toolCall.workflow.script.summary.steps": "{count} स्टेप",
  "chat.toolCall.workflow.script.summary.steps.one": "1 स्टेप",
  "chat.toolCall.workflow.script.title": "स्क्रिप्ट",
  "chat.toolCall.workflow.script.unavailable":
    "इस सेशन में स्क्रिप्ट के स्टेप नहीं दिखाए जा सकते। उन्हें देखने के लिए CLI अपडेट करें।",
  "chat.toolCall.workflow.script.verb.read": "पढ़ा",
  "chat.toolCall.workflow.script.verb.searched": "खोजा",
  "chat.toolCall.workflow.settingsChange.kind": "सेटिंग्स बदली गईं",
  "chat.toolCall.workflow.settingsChange.limit": "एक साथ अधिकतम {n}",
  "chat.toolCall.workflow.settingsChange.limitDefault":
    "सीमा फिर से डिफ़ॉल्ट पर है",
  "chat.toolCall.workflow.settingsChange.model":
    "सबएजेंट अब {model} इस्तेमाल कर रहे हैं",
  "chat.toolCall.workflow.settingsChange.modelSession":
    "सबएजेंट फिर से सेशन मॉडल इस्तेमाल कर रहे हैं",
  "chat.toolCall.workflow.snippet.logsEmpty": "कोई लॉग नहीं है",
  "chat.toolCall.workflow.snippet.passed": "पास",
  "chat.toolCall.workflow.snippet.ran": "वर्कफ़्लो स्निपेट",
  "chat.toolCall.workflow.snippet.section.code": "कोड",
  "chat.toolCall.workflow.snippet.section.logs": "लॉग",
  "chat.toolCall.workflow.snippet.section.response": "रिटर्न वैल्यू",
  "chat.toolCall.workflow.snippet.validating": "वर्कफ़्लो स्निपेट चल रहा है",
  "chat.toolCall.workflow.subagentModel.tooltip":
    "सबएजेंट {model} पर चलते हैं। मुख्य एजेंट सेशन के मॉडल का इस्तेमाल जारी रखता है।",
  "chat.toolCall.workflow.subagentModel.withLevel":
    "{model} · सोचने का स्तर {level}",
  "chat.toolCall.workflow.timeline.ledge.earlier":
    "पिछले {count} चरण स्क्रॉल करने से दिखाई नहीं दे रहे",
  "chat.toolCall.workflow.timeline.ledge.later":
    "अगले {count} चरण स्क्रॉल करने से दिखाई नहीं दे रहे",
  "chat.toolCall.workflow.timeline.openAgent":
    "{name} की बातचीत का रिकॉर्ड खोलें",
  "chat.toolCall.workflow.timeline.openScript":
    "{phase} में स्क्रिप्ट के स्टेप खोलें",
  "chat.toolCall.workflow.timeline.roster.done": "{count} पूरे",
  "chat.toolCall.workflow.timeline.roster.door.fold":
    "{count} और सबएजेंट · सूची समेटें",
  "chat.toolCall.workflow.timeline.roster.door.list":
    "{count} और सबएजेंट · इन्हें यहाँ दिखाएँ",
  "chat.toolCall.workflow.timeline.roster.failed": "{count} विफल",
  "chat.toolCall.workflow.timeline.roster.more": "{count} और",
  "chat.toolCall.workflow.timeline.roster.moreTitle":
    "{count} और सबएजेंट · रन पैनल में सभी को दिखाएँ",
  "chat.toolCall.workflow.timeline.roster.pending": "{count} लंबित",
  "chat.toolCall.workflow.timeline.roster.running": "{count} सक्रिय",
  "chat.toolCall.workflow.timeline.roster.unlisted.many":
    "{count} और सबएजेंट सूची में नहीं हैं",
  "chat.toolCall.workflow.timeline.roster.unlisted.one":
    "1 और सबएजेंट सूची में नहीं है",
  "chat.toolCall.workflow.timeline.rounds": "{count} बार यहाँ पहुँचा",
  "chat.toolCall.workflow.timeline.scrollbar": "टाइमलाइन में स्क्रॉल की स्थिति",
  "chat.toolCall.workflow.toFix": "{count} सुधार बाकी",
  "chat.toolCall.workflow.truncated": "जाँच के कुछ संदेश छोड़ दिए गए।",
  "chat.toolCall.workflow.writing": "वर्कफ़्लो लिखा जा रहा है",
  "chat.toolbar.combined.effort": "सोचने का स्तर",
  "chat.toolbar.combined.models": "मॉडल",
  "chat.toolbar.combined.provider": "प्रोवाइडर",
  "chat.toolbar.combined.selectModel": "मॉडल चुनें",
  "chat.toolbar.computerUse.label": "Computer Use",
  "chat.toolbar.computerUse.tooltip.error":
    "Computer Use चालू नहीं हो सका। Quin ऐप फिर से शुरू करके दोबारा कोशिश करें, या Quin से लॉग की जाँच करने को कहें",
  "chat.toolbar.computerUse.tooltip.idle":
    "Computer Use अभी निष्क्रिय है। पहली बार इस्तेमाल करने पर यह अपने आप शुरू होगा",
  "chat.toolbar.computerUse.tooltip.permissionRequired":
    "macOS की ज़रूरी अनुमतियाँ नहीं मिली हैं। अनुमति देने के लिए क्लिक करें",
  "chat.toolbar.computerUse.tooltip.ready":
    "Computer Use तैयार है। बस बताएँ कि आप Quin से क्या करवाना चाहते हैं",
  "chat.toolbar.computerUse.tooltip.sessionBusy":
    "बातचीत चल रही है। अभी Computer Use चालू या बंद नहीं किया जा सकता। बातचीत पूरी होने के बाद फिर कोशिश करें।",
  "chat.toolbar.computerUse.tooltip.starting":
    "Computer Use प्लगइन चालू हो रहा है...",
  "chat.toolbar.draftConfigWriteFailed":
    "कॉन्फ़िगरेशन अपडेट नहीं हो सका। फिर कोशिश करें।",
  "chat.toolbar.mode.description":
    "इस टास्क के लिए अनुमति और रन मोड बदलें, जैसे डिफ़ॉल्ट, प्लान या संपादन स्वीकार करें।",
  "chat.toolbar.mode.label": "मोड बदलें",
  "chat.toolbar.model.description":
    "इस टास्क के लिए मॉडल चुनें। शॉर्टकट से मॉडल मेन्यू खुलता है।",
  "chat.toolbar.model.empty": "कोई मॉडल नहीं मिला",
  "chat.toolbar.model.label": "मॉडल चुनें",
  "chat.toolbar.model.loadFailedRetry":
    "मॉडल लोड नहीं हो सके। दोबारा कोशिश करें",
  "chat.toolbar.model.manageModels": "मॉडल प्रबंधित करें",
  "chat.toolbar.model.remoteWaiting": "रिमोट मॉडल का इंतज़ार है",
  "chat.toolbar.model.searchPlaceholder": "मॉडल खोजें...",
  "chat.toolbar.model.targetMissing": "कोई मॉडल टारगेट नहीं है",
  "chat.toolbar.modelSwitch.lockedByRunningTask":
    "एक टास्क चल रहा है। मॉडल प्रोवाइडर बदलने से पहले उसे पूरा होने दें।",
  "chat.toolbar.modelSwitch.lockedByRunningTask.short": "व्यस्त",
  "chat.toolbar.modelSwitch.stage.applyingCustomProvider":
    "कस्टम मॉडल प्रोवाइडर लागू हो रहा है...",
  "chat.toolbar.modelSwitch.stage.fallbackConfigOption":
    "फ़ॉलबैक के तौर पर कॉन्फ़िगरेशन विकल्प API पर स्विच हो रहा है...",
  "chat.toolbar.modelSwitch.stage.persistingWorkspace":
    "वर्कस्पेस का डिफ़ॉल्ट मॉडल सहेजा जा रहा है...",
  "chat.toolbar.modelSwitch.stage.restartingRuntime":
    "मॉडल रनटाइम फिर से शुरू हो रहा है...",
  "chat.toolbar.modelSwitch.stage.settingModel": "मॉडल बदल रहा है...",
  "chat.toolbar.modelSwitch.stage.syncingSession":
    "सेशन का मॉडल सिंक हो रहा है...",
  "chat.toolbar.thoughtLevel.description":
    "तय करें कि जवाब देने से पहले एजेंट कितना सोचे। ऊँचा स्तर आम तौर पर ज़्यादा भरोसेमंद जवाब देता है, लेकिन इसमें ज़्यादा समय लगता है।",
  "chat.toolbar.thoughtLevel.label": "सोचने का स्तर",
  "chat.toolbar.thoughtLevel.placeholder": "सोचने का स्तर चुनें",
  "chat.toolbar.thoughtLevel.tooltip": "सोचने का स्तर",
  "chat.toolbar.thoughtLevel.value.high": "उच्च",
  "chat.toolbar.thoughtLevel.value.low": "कम",
  "chat.toolbar.thoughtLevel.value.max": "अधिकतम",
  "chat.toolbar.thoughtLevel.value.medium": "मध्यम",
  "chat.toolbar.thoughtLevel.value.minimal": "न्यूनतम",
  "chat.toolbar.thoughtLevel.value.off": "बंद",
  "chat.toolbar.thoughtLevel.value.on": "चालू",
  "chat.toolbar.thoughtLevel.value.ultra": "अल्ट्रा",
  "chat.toolbar.thoughtLevel.value.xhigh": "बहुत उच्च",
  "chat.topicPreparation.failed": "सामग्री तैयार नहीं हो सकी",
  "chat.topicPreparation.preparing": "सामग्री तैयार हो रही है",
  "chat.topicPreparation.retry": "फिर कोशिश करें",
  "chat.topicPreparation.waitingStop": "मौजूदा रन के रुकने का इंतज़ार है",
  "chat.turnNavigator.emptyAssistant": "सहायक ने अभी कोई टेक्स्ट नहीं लिखा है",
  "chat.turnNavigator.jumpToQuery": "सवाल {index} पर जाएँ",
  "chat.turnNavigator.label": "बातचीत के सवालों का नक्शा",
  "chat.turnNavigator.runningAssistant": "सहायक अभी भी काम कर रहा है",
  "chat.turnNavigator.userFallback": "उपयोगकर्ता का सवाल",
  "chat.userInput.epilogue.label": "वर्कफ़्लो इंजन के निर्देश",
  "chat.webElements.many": "{count} चुने गए",
  "chat.webElements.one": "1 वेब एलिमेंट",
  "chat.webElements.remove": "वेब एलिमेंट का कॉन्टेक्स्ट हटाएँ",
  "chat.workflowLaunch.scope.global": "ग्लोबल",
  "chat.workflowLaunch.scope.project": "प्रोजेक्ट",
  "chat.workflowLaunch.settings.defaultLimit": "डिफ़ॉल्ट",
  "chat.workflowLaunch.settings.defaultLimitValue": "डिफ़ॉल्ट {n}",
  "chat.workflowLaunch.settings.limit":
    "एक साथ चलने वाले कामों की अधिकतम संख्या",
  "chat.workflowLaunch.settings.model": "सबएजेंट मॉडल",
  "chat.workflowLaunch.settings.sessionModel": "सेशन मॉडल",
  "chat.workflowLaunch.settingsChangedByYou": "आपने सेटिंग्स बदलीं",
  "chat.workflowLaunch.startedByYou": "आपने वर्कफ़्लो हब से शुरू किया",
  "chat.workspaceHookPending.dismiss": "बंद करें",
  "chat.workspaceHookPending.message":
    "{count} वर्कस्पेस हुक की समीक्षा बाकी है। इस सेशन के लिए इन्हें बंद रखा गया है।",
  "chat.workspaceHookPending.review": "समीक्षा करें",
  "codeBlock.copyCode": "कोड कॉपी करें",
  "codeBlock.mermaid.ariaLabel": "Mermaid डायग्राम",
  "codeBlock.mermaid.close": "प्रीव्यू बंद करें",
  "codeBlock.mermaid.empty": "Mermaid सोर्स खाली है।",
  "codeBlock.mermaid.error": "Mermaid डायग्राम रेंडर नहीं हो सका",
  "codeBlock.mermaid.fit": "विंडो में फ़िट करें",
  "codeBlock.mermaid.loading": "डायग्राम रेंडर हो रहा है...",
  "codeBlock.mermaid.openPreview": "प्रीव्यू खोलें",
  "codeBlock.mermaid.previewDescription":
    "Mermaid डायग्राम के प्रीव्यू में ज़ूम और पैन कर सकते हैं।",
  "codeBlock.mermaid.reset": "ज़ूम रीसेट करें",
  "codeBlock.mermaid.resetZoom": "ज़ूम रीसेट करें",
  "codeBlock.mermaid.source": "सोर्स",
  "codeBlock.mermaid.zoomIn": "ज़ूम इन करें",
  "codeBlock.mermaid.zoomLevel": "ज़ूम का स्तर",
  "codeBlock.mermaid.zoomOut": "ज़ूम आउट करें",
  "codeBlock.mermaid.zoomToFit": "फ़िट करने के लिए ज़ूम करें",
  "codeBlock.mermaid.zoomToPercent": "ज़ूम {percent}% पर सेट करें",
  "codeBlock.wrapLines": "लाइनें रैप करें",
  "codeViewer.binary":
    "इस फ़ाइल में बाइनरी डेटा लगता है। अभी इसका कोड प्रीव्यू नहीं दिखाया जा सकता।",
  "codeViewer.close": "कोड व्यूअर बंद करें",
  "codeViewer.comment.add": "टिप्पणी जोड़ें",
  "codeViewer.comment.addTooltip": "टिप्पणी करने के लिए क्लिक या ड्रैग करें",
  "codeViewer.comment.commentLabel": "टिप्पणी",
  "codeViewer.comment.contextLabel": "कोड का कॉन्टेक्स्ट",
  "codeViewer.comment.delete": "टिप्पणी हटाएँ",
  "codeViewer.comment.line": "लाइन {line} पर टिप्पणी करें",
  "codeViewer.comment.placeholder": "इस कोड पर टिप्पणी लिखें (वैकल्पिक)...",
  "codeViewer.comment.range": "लाइन {startLine} से {endLine} तक टिप्पणी करें",
  "codeViewer.comment.submit": "चैट में जोड़ें",
  "codeViewer.empty": "फ़ाइल खाली है",
  "codeViewer.excel.sheetTabs": "वर्कबुक की शीटें",
  "codeViewer.fileMissing":
    "फ़ाइल मौजूद नहीं है या इस एनवायरनमेंट से उस पाथ तक पहुँचा नहीं जा सकता।",
  "codeViewer.fileTooLarge":
    "यह फ़ाइल प्रीव्यू की 512 KB की सीमा से बड़ी है। पूरी सामग्री देखने के लिए इसे किसी दूसरे एडिटर में खोलें।",
  "codeViewer.imageUnavailable": "इस इमेज का प्रीव्यू अभी उपलब्ध नहीं है।",
  "codeViewer.loadingFile": "फ़ाइल लोड हो रही है...",
  "codeViewer.loadingImage": "इमेज प्रीव्यू लोड हो रहा है...",
  "codeViewer.loadingMedia": "मीडिया प्रीव्यू लोड हो रहा है...",
  "codeViewer.loadingPdf": "PDF प्रीव्यू लोड हो रहा है...",
  "codeViewer.loadingPptx": "प्रेज़ेंटेशन का प्रीव्यू लोड हो रहा है...",
  "codeViewer.markdownMode": "Markdown",
  "codeViewer.markdownPreview": "प्रीव्यू",
  "codeViewer.markdownSource": "सोर्स",
  "codeViewer.mediaLoadFailed":
    "मीडिया लोड नहीं हो सका। बाद में फिर कोशिश करें या इसे किसी बाहरी ऐप में खोलें।",
  "codeViewer.mediaUnavailable": "इस मीडिया का प्रीव्यू अभी उपलब्ध नहीं है।",
  "codeViewer.mediaUnsupported":
    "इस एनवायरनमेंट में यह मीडिया फ़ॉर्मैट चलाया नहीं जा सकता।",
  "codeViewer.officeTooLarge":
    "यह Office फ़ाइल प्रीव्यू के लिए बहुत बड़ी है (अधिकतम 25 MB)।",
  "codeViewer.officeUnavailable":
    "इस Office फ़ाइल का प्रीव्यू नहीं दिखाया जा सकता।",
  "codeViewer.openSourcePreview": "सोर्स कोड का प्रीव्यू",
  "codeViewer.partialPreview": "पहले 512 KB दिखाए जा रहे हैं",
  "codeViewer.partialPreviewBanner":
    "फ़ाइल प्रीव्यू की सीमा से बड़ी है। इसे किसी दूसरे टूल से खोलें।",
  "codeViewer.partialPreviewHint":
    "फ़ाइल बड़ी है, इसलिए केवल पहले 512 KB दिखाए जा रहे हैं। पूरी सामग्री देखने के लिए ‘खोलें’ चुनें।",
  "codeViewer.pdf.loadError": "PDF लोड नहीं हो सका",
  "codeViewer.pdf.loading": "PDF लोड हो रहा है...",
  "codeViewer.pdf.nextPage": "अगला पेज",
  "codeViewer.pdf.noData": "कोई PDF डेटा नहीं है",
  "codeViewer.pdf.pageInput": "पेज नंबर",
  "codeViewer.pdf.previousPage": "पिछला पेज",
  "codeViewer.pdf.zoomIn": "ज़ूम इन करें",
  "codeViewer.pdf.zoomOut": "ज़ूम आउट करें",
  "codeViewer.pdfUnavailable": "इस PDF का प्रीव्यू अभी उपलब्ध नहीं है।",
  "codeViewer.pptx.addToConversation": "बातचीत में जोड़ें",
  "codeViewer.pptx.aiEdit": "AI से संपादित करें",
  "codeViewer.pptx.cancelAiEdit": "रद्द करें",
  "codeViewer.pptx.commentPlaceholder": "इस एलिमेंट पर टिप्पणी जोड़ें",
  "codeViewer.pptx.exitElementSelection": "चयन मोड से बाहर निकलें",
  "codeViewer.pptx.exportPdf": "PDF के रूप में एक्सपोर्ट करें",
  "codeViewer.pptx.exportPdfFailed": "PDF एक्सपोर्ट नहीं हो सका",
  "codeViewer.pptx.exportPdfSuccess": "PDF {path} पर सहेज लिया गया",
  "codeViewer.pptx.exportingPdf": "PDF एक्सपोर्ट हो रहा है...",
  "codeViewer.pptx.fileTooLarge":
    "यह प्रेज़ेंटेशन प्रीव्यू की 64 MB की सीमा से बड़ा है।",
  "codeViewer.pptx.incomplete":
    "पढ़ते समय प्रेज़ेंटेशन बदल गया या उसका कुछ हिस्सा कट गया, इसलिए प्रीव्यू नहीं दिखाया जा सकता। फिर कोशिश करें।",
  "codeViewer.pptx.legacyFileTooLarge":
    "इस रिमोट एनवायरनमेंट में 8 MB तक के प्रेज़ेंटेशन का प्रीव्यू देखा जा सकता है।",
  "codeViewer.pptx.loadError": "प्रेज़ेंटेशन लोड नहीं हो सका",
  "codeViewer.pptx.loading": "प्रेज़ेंटेशन लोड हो रहा है...",
  "codeViewer.pptx.nextPage": "अगली स्लाइड",
  "codeViewer.pptx.noSlides": "इस प्रेज़ेंटेशन में कोई स्लाइड नहीं है",
  "codeViewer.pptx.pageInput": "स्लाइड नंबर",
  "codeViewer.pptx.previousPage": "पिछली स्लाइड",
  "codeViewer.pptx.selectElement": "एलिमेंट चुनें",
  "codeViewer.pptx.thumbnail": "स्लाइड {pageNumber}",
  "codeViewer.pptx.thumbnails": "स्लाइड थंबनेल",
  "codeViewer.pptx.zoomIn": "ज़ूम इन करें",
  "codeViewer.pptx.zoomOut": "ज़ूम आउट करें",
  "codeViewer.pptxUnavailable":
    "इस प्रेज़ेंटेशन का प्रीव्यू अभी उपलब्ध नहीं है।",
  "codeViewer.review.targetLineMissing":
    "जिस लाइन पर टिप्पणी की गई थी, वह मौजूद नहीं है। टिप्पणी फ़ाइल की शुरुआत में दिखाई गई है।",
  "codeViewer.svgMode": "SVG",
  "codeViewer.svgPreview": "प्रीव्यू",
  "codeViewer.svgSource": "कोड",
  "codeViewer.title": "कोड व्यूअर",
  "codeViewer.viewCode": "कोड देखें",
  "codeViewer.viewDiff": "Diff देखें",
  "codeViewer.wrapLines": "लाइनें रैप करें",
  "codingPlan.quotaReset.completed": "रीसेट हो गया",
  "codingPlan.quotaReset.completedAt": "{time} पर रीसेट हुआ",
  "codingPlan.quotaReset.confirm": "रीसेट करें",
  "codingPlan.quotaReset.confirmAria":
    "5 घंटे का कोटा रीसेट करने की पुष्टि करें",
  "codingPlan.quotaReset.confirmAriaWeek":
    "साप्ताहिक कोटा रीसेट करने की पुष्टि करें",
  "codingPlan.quotaReset.confirmTitle": "अपना 5 घंटे का कोटा रीसेट करें?",
  "codingPlan.quotaReset.confirmTitleWeek": "इस सप्ताह का कोटा रीसेट करें?",
  "codingPlan.quotaReset.contextReminder.available": "{count} रीसेट उपलब्ध",
  "codingPlan.quotaReset.contextReminder.dismiss": "रिमाइंडर बंद करें",
  "codingPlan.quotaReset.contextReminder.expiresIn":
    "रीसेट समाप्त होने में शेष:",
  "codingPlan.quotaReset.countdown.daysHours": "{days} दिन {hours} घंटे",
  "codingPlan.quotaReset.countdown.daysOnly": "{days} दिन",
  "codingPlan.quotaReset.countdown.hoursMinutes": "{hours} घंटे {minutes} मिनट",
  "codingPlan.quotaReset.countdown.hoursOnly": "{hours} घंटे",
  "codingPlan.quotaReset.countdown.minutesSeconds":
    "{minutes} मिनट {seconds} सेकंड",
  "codingPlan.quotaReset.dialog.back": "वापस",
  "codingPlan.quotaReset.dialog.confirmHint":
    "इससे 1 रीसेट इस्तेमाल होगा (समाप्ति: {date})। इसे पूर्ववत नहीं किया जा सकता।",
  "codingPlan.quotaReset.dialog.expiresIn": "{time} में समाप्त होगा",
  "codingPlan.quotaReset.dialog.expiresInSoonest":
    "पहला रीसेट {time} में समाप्त होगा",
  "codingPlan.quotaReset.dialog.fiveHour": "5 घंटे के कोटे का रीसेट",
  "codingPlan.quotaReset.dialog.itemCount": "×{count}",
  "codingPlan.quotaReset.dialog.remaining": "शेष कोटा",
  "codingPlan.quotaReset.dialog.resettable": "उपलब्ध रीसेट",
  "codingPlan.quotaReset.dialog.title": "रीसेट किया जा सकने वाला कोटा",
  "codingPlan.quotaReset.dialog.week": "साप्ताहिक कोटे का रीसेट",
  "codingPlan.quotaReset.done": "5 घंटे का कोटा रीसेट हो गया",
  "codingPlan.quotaReset.doneWeek": "साप्ताहिक कोटा रीसेट हो गया",
  "codingPlan.quotaReset.expiresIn": "{time} में समाप्त होगा",
  "codingPlan.quotaReset.failed": "रीसेट नहीं हो सका। फिर कोशिश करें।",
  "codingPlan.quotaReset.openDialog":
    "{count} बार कोटा रीसेट करने के मौके पाएँ",
  "codingPlan.quotaReset.opportunity": "{count} रीसेट उपलब्ध",
  "codingPlan.quotaReset.processing": "5 घंटे का कोटा रीसेट हो रहा है...",
  "codingPlan.quotaReset.processingWeek": "साप्ताहिक कोटा रीसेट हो रहा है...",
  "codingPlan.quotaReset.reset": "रीसेट करें",
  "codingPlan.quotaReset.resetAria": "5 घंटे का कोटा रीसेट करें",
  "codingPlan.quotaReset.resetAriaWeek": "साप्ताहिक कोटा रीसेट करें",
  "codingPlan.quotaReset.success": "रीसेट सफल रहा",
  "collab.presence.hint":
    "सहयोग जुड़ा है; आपके संपादन अन्य सदस्यों के साथ रीयल-टाइम में सिंक होते हैं।",
  "collab.presence.online": "{count} ऑनलाइन",
  "collab.presence.onlySelf": "केवल आप",
  "collab.presence.reconnecting": "फिर से जुड़ रहा है",
  "collab.presence.tooltip": "ऑनलाइन: {names}",
  "collab.presence.unavailable": "सहयोग बंद",
  "commandCenter.clearHistory": "खोज इतिहास साफ़ करें",
  "commandCenter.collapseHistory": "खोज इतिहास समेटें",
  "commandCenter.empty.recentChanges":
    "मौजूदा टास्क में हाल में कोई बदलाव नहीं हुआ है",
  "commandCenter.empty.recentTasks": "हाल का कोई टास्क नहीं है",
  "commandCenter.expandHistory": "खोज इतिहास फैलाएँ",
  "commandCenter.history": "खोज इतिहास",
  "commandCenter.moreResults": "और नतीजे दिखाएँ",
  "commandCenter.noResults": "कोई संबंधित नतीजा नहीं मिला",
  "commandCenter.open": "खोजें",
  "commandCenter.placeholder": "कार्रवाइयाँ, टास्क या फ़ाइलें खोजें",
  "commandCenter.scope.all": "सभी",
  "commandCenter.scope.commands": "कार्रवाइयाँ",
  "commandCenter.scope.conversations": "टास्क",
  "commandCenter.scope.files": "फ़ाइलें",
  "commandCenter.scopeTabs": "कमांड सेंटर के सेक्शन",
  "commandCenter.section.commands": "त्वरित कार्रवाइयाँ",
  "commandCenter.section.conversations": "टास्क",
  "commandCenter.section.files": "फ़ाइलें",
  "commandCenter.section.recentChanges": "हाल के बदलाव",
  "commandCenter.section.recentTasks": "हाल के टास्क",
  "common.back": "पीछे",
  "common.cancel": "रद्द करें",
  "common.close": "बंद करें",
  "common.confirm": "पुष्टि करें",
  "common.connecting": "कनेक्ट हो रहा है...",
  "common.delete": "हटाएँ",
  "common.generating": "जनरेट हो रहा है...",
  "common.listSeparator": ", ",
  "common.loading": "लोड हो रहा है...",
  "common.more": "और",
  "common.next": "आगे",
  "common.open": "खोलें",
  "common.refresh": "रीफ़्रेश करें",
  "common.retry": "फिर कोशिश करें",
  "common.save": "सहेजें",
  "common.saving": "सहेजा जा रहा है...",
  "confirmDialog.archivedTaskDeleteDescription":
    "टास्क, टास्क सूची और आर्काइव दोनों से हटा दिए जाएँगे।",
  "confirmDialog.archivedTaskDeleteTitle": "यह आर्काइव किया गया टास्क हटाएँ?",
  "confirmDialog.projectRemoveDescription":
    "प्रोजेक्ट “{projectName}” साइडबार से हट जाएगा, पर डिस्क की फ़ाइलें अछूती रहेंगी।",
  "confirmDialog.projectRemoveTitle": "यह प्रोजेक्ट हटाएँ?",
  "confirmDialog.taskArchiveDescription":
    "यह मौजूदा कार्य सूची से हटकर सेटिंग्स के अंतर्गत संग्रहित कार्यों में रहेगा, जहाँ से आप इसे बाद में स्थायी रूप से हटा सकते हैं।",
  "confirmDialog.taskArchiveSkipNextTime": "दोबारा न पूछें",
  "confirmDialog.taskArchiveTitle": "“{taskTitle}” संग्रहित करें?",
  "confirmDialog.taskDeleteDescription":
    "यह कार्य इस डिवाइस से स्थायी रूप से हटा देता है। बाद में इसे Quin Work से बहाल नहीं किया जा सकेगा, इसलिए सावधानी से आगे बढ़ें।",
  "confirmDialog.taskDeleteTitle": "यह टास्क हटाएँ?",
  "conversationShare.artifact.dashboardInvalid": "डैशबोर्ड दिखाया नहीं जा सका",
  "conversationShare.artifact.dashboardUnavailable": "डैशबोर्ड उपलब्ध नहीं है",
  "conversationShare.artifact.limitExceeded": "शेयर का आकार सीमा से अधिक है",
  "conversationShare.artifact.loading": "लोड हो रहा है…",
  "conversationShare.artifact.notIncluded":
    "यह आर्टिफ़ैक्ट शामिल नहीं किया गया",
  "conversationShare.artifact.openDownload": "खोलें / डाउनलोड करें",
  "conversationShare.artifact.openFile": "फ़ाइल खोलें",
  "conversationShare.artifact.previewFailed":
    "प्रीव्यू नहीं खुला। फ़ाइल खोलकर देखें।",
  "conversationShare.artifact.resourceUnavailable": "संसाधन उपलब्ध नहीं है",
  "conversationShare.artifact.sourceUnavailable": "स्रोत उपलब्ध नहीं है",
  "conversationShare.artifact.unsupported":
    "इस शेयर में यह प्रकार समर्थित नहीं है",
  "conversationShare.capturedSnapshot": "शेयर करते समय का स्नैपशॉट",
  "conversationShare.copyFailed": "शेयर लिंक कॉपी नहीं हो सका",
  "conversationShare.copyLink": "लिंक कॉपी करें",
  "conversationShare.copySucceeded": "शेयर लिंक कॉपी हो गया",
  "conversationShare.disclosure.checkbox":
    "मैंने जाँच लिया है कि कोई संवेदनशील जानकारी नहीं है।",
  "conversationShare.disclosure.description": "अपने आप कोई जाँच नहीं होती।",
  "conversationShare.disclosure.scope.conversation":
    "बातचीत की सामग्री: उपयोगकर्ता के संदेश, असिस्टेंट के जवाब और टास्क के शीर्षक",
  "conversationShare.disclosure.scope.note":
    "सिस्टम इस सामग्री को अपने आप स्कैन नहीं करता और न ही संवेदनशील जानकारी छिपाता है। शेयर करने से पहले हर आइटम जाँचें।",
  "conversationShare.disclosure.scope.reviewLabel": "इन हिस्सों की जाँच करें",
  "conversationShare.disclosure.scope.sensitive":
    "क्रेडेंशियल, टोकन, पासवर्ड, प्राइवेट की, आंतरिक पते और व्यक्तिगत जानकारी",
  "conversationShare.disclosure.scope.sensitiveLabel": "ध्यान से जाँचें",
  "conversationShare.disclosure.scope.title": "जाँच का दायरा",
  "conversationShare.disclosure.scope.trigger": "क्या जाँचें",
  "conversationShare.error.activeSubagent":
    "चुना गया एक सबटास्क अभी चल रहा है। शेयर करने से पहले उसके पूरा होने का इंतज़ार करें।",
  "conversationShare.error.activeToolCall":
    "चुनी गई एक टूल कॉल अभी चल रही है। शेयर करने से पहले उसके पूरा होने का इंतज़ार करें।",
  "conversationShare.error.artifactChanged":
    "प्रीव्यू में दिखाई गई एक फ़ाइल शेयर करने से पहले बदल गई। प्रीव्यू फ़ाइल फिर से बनाएँ और फिर कोशिश करें।",
  "conversationShare.error.artifactExtensionMissing":
    "प्रीव्यू में दिखाई गई एक फ़ाइल का कोई मान्य एक्सटेंशन नहीं है। फ़ाइल जाँचें और फिर कोशिश करें।",
  "conversationShare.error.artifactManifest":
    "प्रीव्यू फ़ाइल का मैनिफ़ेस्ट अधूरा है। फ़ाइल फिर से बनाएँ और शेयर पैनल रीफ़्रेश करें।",
  "conversationShare.error.artifactNotAllowed":
    "प्रीव्यू में दिखाई गई एक फ़ाइल का प्रकार शेयर करने के लिए समर्थित नहीं है। उस बातचीत का चयन हटाकर फिर कोशिश करें।",
  "conversationShare.error.artifactOutsideWorkspace":
    "प्रीव्यू में दिखाई गई एक फ़ाइल मौजूदा वर्कस्पेस से बाहर है। उसे फिर से बनाएँ या वर्कस्पेस में ले जाएँ और फिर कोशिश करें।",
  "conversationShare.error.artifactReadFailed":
    "प्रीव्यू में दिखाई गई एक फ़ाइल पढ़ी नहीं जा सकी। जाँचें कि वह अब भी मौजूद है और उसे ऐक्सेस किया जा सकता है, फिर कोशिश करें।",
  "conversationShare.error.artifactSizeLimit":
    "एक फ़ाइल का आकार प्रति फ़ाइल सीमा से अधिक है। उस टर्न का चयन हटाएँ या छोटी फ़ाइल इस्तेमाल करें और फिर कोशिश करें।",
  "conversationShare.error.artifactTypeNotAllowed":
    "प्रीव्यू में दिखाई गई एक फ़ाइल का प्रकार शेयर करने की अनुमति नहीं है। उससे जुड़े टर्न का चयन हटाकर फिर कोशिश करें।",
  "conversationShare.error.authenticationRequired":
    "शेयर करने से पहले Quin में लॉगिन करें। अगर पहले से लॉगिन हैं, तो दोबारा लॉगिन करके फिर कोशिश करें।",
  "conversationShare.error.connectionUnavailable":
    "डेस्कटॉप कनेक्शन अभी तैयार नहीं है। शेयर पैनल फिर से खोलें और फिर कोशिश करें।",
  "conversationShare.error.disclosureRequired":
    "लिंक बनाने से पहले शेयर की जाने वाली सामग्री की समीक्षा और पुष्टि करें।",
  "conversationShare.error.featureDisabled":
    "फ़िलहाल शेयर करने की सुविधा उपलब्ध नहीं है। बाद में फिर कोशिश करें।",
  "conversationShare.error.inlineToolImage":
    "चुने गए एक टर्न में टूल की ऐसी इनलाइन इमेज है जो समर्थित नहीं है। उस टर्न का चयन हटाकर फिर कोशिश करें।",
  "conversationShare.error.inputAttachment":
    "उपयोगकर्ता का जोड़ा हुआ अटैचमेंट शेयर नहीं हो सका। जाँचें कि वह अब भी मौजूद है और फिर कोशिश करें।",
  "conversationShare.error.invalidContract":
    "Quin शेयर सेवा का जवाब नहीं पढ़ सका, इसलिए शेयर पूरा नहीं हुआ। बाद में फिर कोशिश करें। अगर फिर भी शेयर न हो, तो ‘त्रुटि का विवरण’ से अनुरोध ID कॉपी करें और सहायता टीम से संपर्क करें।",
  "conversationShare.error.invalidContractHttp":
    "शेयर सेवा ने HTTP {status} लौटाया। फिर कोशिश करें। समस्या बनी रहे तो त्रुटि का विवरण दें।",
  "conversationShare.error.invalidConversation":
    "चुनी गई बातचीत प्रकाशित नहीं हो सकती। सबसे हाल के टर्न का चयन हटाकर फिर कोशिश करें। अगर फिर भी प्रकाशित न हो, तो त्रुटि के विवरण से अनुरोध ID कॉपी करें और उसके साथ समस्या की रिपोर्ट करें।",
  "conversationShare.error.invalidSelection":
    "चुनी गई बातचीत बदल गई है। शेयर पैनल फिर से खोलें और बातचीत दोबारा चुनें।",
  "conversationShare.error.limitExceeded":
    "चुनी गई बातचीत या उसकी फ़ाइलें शेयर की सीमा से अधिक हैं। कम बातचीत चुनें।",
  "conversationShare.error.missingProductTurn":
    "चुनी गई बातचीत अधूरी है। शेयर पैनल फिर से खोलें और टर्न दोबारा चुनें।",
  "conversationShare.error.network":
    "शेयर करने के दौरान कनेक्शन टूट गया या उसका समय समाप्त हो गया। अपना नेटवर्क जाँचें और फिर कोशिश करें।",
  "conversationShare.error.noShareableContent":
    "मौजूदा चयन में शेयर करने योग्य सामग्री नहीं है। दूसरे टर्न चुनें।",
  "conversationShare.error.payloadLimit":
    "चुनी गई बातचीत या फ़ाइलें शेयर की सीमा से अधिक हैं। कम सामग्री चुनकर फिर कोशिश करें।",
  "conversationShare.error.rateLimited":
    "शेयर करने की बहुत ज़्यादा कोशिशें हुई हैं। थोड़ा रुककर फिर कोशिश करें।",
  "conversationShare.error.runningTurn":
    "चुना गया एक टर्न अभी चल रहा है। उसका चयन हटाएँ और शेयर करने से पहले उसके पूरा होने का इंतज़ार करें।",
  "conversationShare.error.safetyCheckTimeout":
    "शेयर की सुरक्षा जाँच में बहुत समय लग गया। बाद में फिर कोशिश करें।",
  "conversationShare.error.streamingRow":
    "चुना गया एक जवाब अभी स्ट्रीम हो रहा है। शेयर करने से पहले टर्न पूरा होने का इंतज़ार करें।",
  "conversationShare.error.summary":
    "शेयर नहीं हो सका। समस्याओं की संख्या: {count}। विवरण के लिए शेयर पैनल देखें।",
  "conversationShare.error.unsafeUrl":
    "चुनी गई सामग्री में लोकल या इनलाइन फ़ाइल URL है। शेयर करने से पहले उसे हटाएँ।",
  "conversationShare.error.unsupportedTimeline":
    "चुने गए एक टर्न में ऐसी ब्रांच या ऐसा रिस्टोर रिकॉर्ड है जो समर्थित नहीं है। उस टर्न का चयन हटाकर फिर कोशिश करें।",
  "conversationShare.error.uploadFailed":
    "अपलोड अधूरा है या शेयर की स्थिति बदल गई है। फिर कोशिश करें।",
  "conversationShare.expiry.genericDays": "{count} दिन",
  "conversationShare.expiry.label": "अवधि",
  "conversationShare.expiry.oneDay": "1 दिन",
  "conversationShare.expiry.oneHour": "1 घंटा",
  "conversationShare.expiry.sevenDays": "7 दिन",
  "conversationShare.expiry.thirtyDays": "30 दिन",
  "conversationShare.generatingLink": "शेयर लिंक बन रहा है",
  "conversationShare.import.committing": "शेयर की गई बातचीत बनाई जा रही है",
  "conversationShare.import.dividerLabel": "शेयर से इम्पोर्ट किया गया",
  "conversationShare.import.downloading":
    "शेयर की गई फ़ाइलें डाउनलोड हो रही हैं: {completed}/{total}",
  "conversationShare.import.expired":
    "इस शेयर की अवधि समाप्त हो गई है। शेयर करने वाले से नया शेयर बनाने को कहें",
  "conversationShare.import.failed":
    "शेयर इम्पोर्ट नहीं हो सका। बाद में दोबारा कोशिश करें। समस्या बनी रहे तो सहायता टीम से संपर्क करें।",
  "conversationShare.import.failedWithArtifact":
    "शेयर की गई फ़ाइल {artifactDisplayName} डाउनलोड नहीं हो सकी। अपना नेटवर्क जाँचें और दोबारा कोशिश करें।",
  "conversationShare.import.fallbackDefaultWorkspace":
    "शेयर से इम्पोर्ट किया गया: {title}। कोई टारगेट वर्कस्पेस उपलब्ध नहीं था, इसलिए सेशन डिफ़ॉल्ट वर्कस्पेस {workspacePath} में बनाया गया।",
  "conversationShare.import.fallbackRemoteWorkspace":
    "शेयर से इम्पोर्ट किया गया: {title}। मौजूदा वर्कस्पेस रिमोट है। रिमोट वर्कस्पेस में इम्पोर्ट अभी समर्थित नहीं है, इसलिए सेशन लोकल वर्कस्पेस {workspacePath} में बनाया गया।",
  "conversationShare.import.installing":
    "शेयर की गई फ़ाइलें इंस्टॉल हो रही हैं",
  "conversationShare.import.integrityFailed":
    "शेयर का सत्यापन विफल रहा। शेयर करने वाले से नया लिंक बनाने को कहें।",
  "conversationShare.import.integrityFailedWithArtifact":
    "शेयर की गई फ़ाइल {artifactDisplayName} का सत्यापन विफल रहा। इम्पोर्ट रोक दिया गया। शेयर करने वाले से नया लिंक बनाने को कहें।",
  "conversationShare.import.loginRequired":
    "लॉगिन किए बिना इस शेयर को इम्पोर्ट नहीं किया जा सकता। Quin में लॉगिन करके दोबारा कोशिश करें",
  "conversationShare.import.notFound":
    "शेयर नहीं मिला या आपको इसे खोलने की अनुमति नहीं है। लिंक और अपना अकाउंट जाँचें।",
  "conversationShare.import.retry": "दोबारा कोशिश करें",
  "conversationShare.import.source": "शेयर से इम्पोर्ट किया गया: {title}",
  "conversationShare.issue.activeSubagent":
    "टर्न {turnOrdinal} में एक सबटास्क चल रहा है। उसके पूरा होने का इंतज़ार करें या इस टर्न का चयन हटाएँ।",
  "conversationShare.issue.activeToolCall":
    "टर्न {turnOrdinal} में एक टूल कॉल अभी पूरी नहीं हुई है। इस टर्न का चयन हटाएँ।",
  "conversationShare.issue.artifactChanged":
    "टर्न {turnOrdinal}: पढ़ने के दौरान {artifactDisplayName} में बदलाव हुआ। फ़ाइल फिर से बनाएँ और फिर कोशिश करें।",
  "conversationShare.issue.artifactCountLimit":
    "बातचीत में आर्टिफ़ैक्ट की संख्या {actual} है, जो {limit} की सीमा से अधिक है। कम टर्न चुनें।",
  "conversationShare.issue.artifactExtensionMissing":
    "टर्न {turnOrdinal}: प्रीव्यू फ़ाइल का कोई मान्य एक्सटेंशन नहीं है। फ़ाइल का नाम जाँचें और फिर कोशिश करें।",
  "conversationShare.issue.artifactManifest":
    "प्रीव्यू आर्टिफ़ैक्ट की सूची में दोहराव है या सूची अधूरी है। फ़ाइलें फिर से बनाएँ और शेयर पैनल रीफ़्रेश करें।",
  "conversationShare.issue.artifactOutsideWorkspace":
    "टर्न {turnOrdinal}: प्रीव्यू फ़ाइल मौजूदा वर्कस्पेस से बाहर है। उसे वर्कस्पेस में ले जाएँ या फिर से बनाएँ और फिर कोशिश करें।",
  "conversationShare.issue.artifactReadFailed":
    "टर्न {turnOrdinal}: {artifactDisplayName} को पढ़ा नहीं जा सका। जाँचें कि यह अब भी मौजूद है और इसे ऐक्सेस किया जा सकता है।",
  "conversationShare.issue.artifactSizeLimit":
    "{artifactDisplayName} का आकार {actual} है, जो प्रति फ़ाइल सीमा {limit} से अधिक है। टर्न का चयन हटाएँ या नए सिरे से छोटी फ़ाइल बनाएँ।",
  "conversationShare.issue.artifactTotalSizeLimit":
    "आर्टिफ़ैक्ट का कुल आकार {actual} है, जो {limit} की सीमा से अधिक है। आर्टिफ़ैक्ट कम करें या संबंधित टर्न का चयन हटाएँ।",
  "conversationShare.issue.artifactTypeNotAllowed":
    "टर्न {turnOrdinal}: {artifactDisplayName} ({artifactType}) शेयर नहीं किया जा सकता और इसे छोड़ दिया जाएगा। समर्थित प्रकार: {allowedFormats}।",
  "conversationShare.issue.clientRequestIdLabel": "क्लाइंट अनुरोध ID",
  "conversationShare.issue.codeLabel": "त्रुटि कोड",
  "conversationShare.issue.contentUnavailable":
    "वर्कफ़्लो की कुछ सामग्री सारांश के रूप में शेयर की गई है। उपलब्धता के बारे में शेयर पेज पर दी गई जानकारी देखें।",
  "conversationShare.issue.copyRequestId": "अनुरोध ID कॉपी करें",
  "conversationShare.issue.deselectTurn": "इस टर्न का चयन हटाएँ",
  "conversationShare.issue.details": "त्रुटि का विवरण",
  "conversationShare.issue.inlineToolImage":
    "टर्न {turnOrdinal} में टूल की एक इनलाइन इमेज है, जिसे सार्वजनिक शेयर में शामिल नहीं किया जा सकता।",
  "conversationShare.issue.inputAttachment":
    "टर्न {turnOrdinal} में उपयोगकर्ता का जोड़ा हुआ अटैचमेंट है, जो इस वर्शन में समर्थित नहीं है। इस टर्न का चयन हटाएँ।",
  "conversationShare.issue.inputAttachmentUnavailable":
    "टर्न {turnOrdinal} में उपयोगकर्ता का जोड़ा हुआ अटैचमेंट अब मौजूद नहीं है या उसे पढ़ा नहीं जा सकता।",
  "conversationShare.issue.invalidConversation":
    "चुनी गई बातचीत अधूरी है। प्रभावित टर्न का चयन हटाकर फिर कोशिश करें।",
  "conversationShare.issue.invalidSelection":
    "चुने गए टर्न बदल गए हैं। चयन पर लौटें और उन्हें दोबारा चुनें।",
  "conversationShare.issue.missingProductTurn":
    "चयन में टर्न की पहचान संबंधी जानकारी अधूरी है। बातचीत दोबारा चुनें।",
  "conversationShare.issue.more": "{count} और समस्याएँ नहीं दिखाई गई हैं।",
  "conversationShare.issue.noShareableContent":
    "मौजूदा चयन में शेयर करने योग्य सामग्री नहीं है। दूसरे टर्न चुनें।",
  "conversationShare.issue.payloadSizeLimit":
    "शेयर अनुरोध का आकार {actual} है, जो {limit} की सीमा से अधिक है। कम टर्न या आर्टिफ़ैक्ट चुनें।",
  "conversationShare.issue.requestIdLabel": "सर्वर अनुरोध ID",
  "conversationShare.issue.requestIdMissing": "सर्वर से अनुरोध ID नहीं मिली।",
  "conversationShare.issue.retryPreflight": "फिर से जाँचें",
  "conversationShare.issue.rowsLimit":
    "बातचीत में पंक्तियों की संख्या {actual} है, जो {limit} की सीमा से अधिक है। कम टर्न चुनें।",
  "conversationShare.issue.runningTurn":
    "टर्न {turnOrdinal} अभी चल रहा है। इसके पूरा होने का इंतज़ार करें या इसका चयन हटाएँ।",
  "conversationShare.issue.staleConversation":
    "शेयर की तैयारी के दौरान बातचीत बदल गई। चयन पर लौटें और फिर कोशिश करें।",
  "conversationShare.issue.streamingRow":
    "टर्न {turnOrdinal} में जवाब अभी जनरेट हो रहा है। इसके पूरा होने का इंतज़ार करें या इस टर्न का चयन हटाएँ।",
  "conversationShare.issue.unknown":
    "{phase} के दौरान साझाकरण विफल रहा; कारण निर्धारित नहीं हो सका। फिर प्रयास करें, और यदि समस्या बनी रहे तो त्रुटि विवरण दें।",
  "conversationShare.issue.unsafeUrl":
    "टर्न {turnOrdinal} में लोकल या इनलाइन फ़ाइल का पता है, जो समर्थित नहीं है। उसे हटाकर फिर कोशिश करें।",
  "conversationShare.issue.unsupportedTimeline":
    "टर्न {turnOrdinal} में एक टाइमलाइन रिकॉर्ड है, जिसे सार्वजनिक शेयर में शामिल नहीं किया जा सकता।",
  "conversationShare.issue.uploadIncomplete":
    "{artifactDisplayName} के अपलोड की पुष्टि फ़ाइल से मेल नहीं खाती। जाँचें कि फ़ाइल बदली नहीं है, फिर दोबारा कोशिश करें।",
  "conversationShare.manage.cancel": "रद्द करें",
  "conversationShare.manage.copied": "कॉपी हो गया",
  "conversationShare.manage.copyLink": "लिंक कॉपी करें",
  "conversationShare.manage.createdAt": "बनाया गया: {time}",
  "conversationShare.manage.emptyDescription":
    "आप जो बातचीत शेयर करते हैं, वह यहाँ दिखती है। जिन शेयर लिंक की समय सीमा समाप्त हो चुकी है, वे यहाँ नहीं दिखते।",
  "conversationShare.manage.emptyTitle": "कोई सक्रिय शेयर लिंक नहीं है",
  "conversationShare.manage.expiresAt": "समय सीमा: {time}",
  "conversationShare.manage.importImportable": "इम्पोर्ट करें और जारी रखें",
  "conversationShare.manage.importReadonly": "सिर्फ़ देखें",
  "conversationShare.manage.loadFailed":
    "आपके शेयर किए गए लिंक लोड नहीं हो सके।",
  "conversationShare.manage.loadMore": "और लोड करें",
  "conversationShare.manage.loadMoreFailed":
    "और लिंक लोड नहीं हो सके। फिर कोशिश करें।",
  "conversationShare.manage.loading": "लोड हो रहा है...",
  "conversationShare.manage.loadingMore": "लोड हो रहा है...",
  "conversationShare.manage.login": "लॉगिन करें",
  "conversationShare.manage.loginDescription":
    "उसी खाते से लॉगिन करें जिससे आपने शेयर लिंक बनाए थे।",
  "conversationShare.manage.loginTitle":
    "अपने शेयर किए गए लिंक प्रबंधित करने के लिए लॉगिन करें",
  "conversationShare.manage.more": "और विकल्प",
  "conversationShare.manage.nav": "शेयर किए गए लिंक",
  "conversationShare.manage.open": "शेयर पेज खोलें",
  "conversationShare.manage.remainingDay": "1 दिन बाकी",
  "conversationShare.manage.remainingDays": "{count} दिन बाकी",
  "conversationShare.manage.remainingHour": "1 घंटा बाकी",
  "conversationShare.manage.remainingHours": "{count} घंटे बाकी",
  "conversationShare.manage.remainingLessThanHour": "1 घंटे से कम बाकी",
  "conversationShare.manage.remove": "हटाएँ",
  "conversationShare.manage.removeDescription":
    "लिंक हमेशा के लिए काम करना बंद कर देगा और शेयर की गई सामग्री हटा दी जाएगी। यह कार्रवाई वापस नहीं ली जा सकती।",
  "conversationShare.manage.removeTitle": "यह शेयर लिंक हटाएँ?",
  "conversationShare.manage.restore": "शेयर करना फिर शुरू करें",
  "conversationShare.manage.retry": "फिर कोशिश करें",
  "conversationShare.manage.revoke": "शेयर करना बंद करें",
  "conversationShare.manage.revokeDescription":
    "लिंक तुरंत काम करना बंद कर देगा। आप बाद में इसे फिर चालू कर सकते हैं। पहले से खुले पेजों के डाउनलोड लिंक कुछ ही देर में काम करना बंद कर देंगे। इम्पोर्ट की गई कॉपियों पर असर नहीं पड़ेगा।",
  "conversationShare.manage.revokeTitle": "इसे शेयर करना बंद करें?",
  "conversationShare.manage.rowFailed": "कार्रवाई विफल रही। फिर कोशिश करें।",
  "conversationShare.manage.rowRateLimited":
    "बहुत ज़्यादा अनुरोध आए हैं। बाद में फिर कोशिश करें।",
  "conversationShare.manage.rowRemovedNotice":
    "एक शेयर लिंक अब उपलब्ध नहीं है, इसलिए उसे सूची से हटा दिया गया है।",
  "conversationShare.manage.statusActive": "सक्रिय",
  "conversationShare.manage.statusRevoked": "बंद",
  "conversationShare.manage.visibilityLink": "कोई भी जिसके पास लिंक है",
  "conversationShare.manage.visibilityPrivate": "सिर्फ़ मैं",
  "conversationShare.openLink": "शेयर पेज खोलें",
  "conversationShare.partial.cancel": "रद्द करें",
  "conversationShare.partial.confirm": "शेयर लिंक बनाएँ",
  "conversationShare.partial.empty":
    "शेयर करने के लिए कोई पूरी हो चुकी बातचीत नहीं है",
  "conversationShare.partial.panelLabel": "शेयर करने के लिए बातचीत चुनें",
  "conversationShare.partial.preflightBlocked":
    "कुछ सामग्री शेयर नहीं की जा सकती। पहले नीचे दी गई समस्याएँ ठीक करें।",
  "conversationShare.partial.preflightChecking":
    "शेयर की जाने वाली सामग्री की जाँच हो रही है...",
  "conversationShare.partial.preflightDeferred":
    "कुछ फ़ाइलों की अभी जाँच नहीं की जा सकती। प्रकाशित करते समय इनकी फिर से जाँच होगी।",
  "conversationShare.partial.preflightSkipped":
    "{count} फ़ाइलें साझाकरण में शामिल नहीं होंगी। यदि आप जारी रखते हैं तो उन्हें छोड़ दिया जाएगा।",
  "conversationShare.partial.publishing": "लिंक बन रहा है...",
  "conversationShare.partial.selectAll": "सभी चुनें",
  "conversationShare.partial.selectionCount": "{selected}/{total}",
  "conversationShare.permission.linkEditor":
    "लिंक से इंपोर्ट करें और जारी रखें",
  "conversationShare.permission.linkEditorSummary":
    "लिंक से इंपोर्ट करें और जारी रखें",
  "conversationShare.permission.linkViewer": "लिंक से सिर्फ़ देखें",
  "conversationShare.permission.linkViewerSummary": "लिंक से सिर्फ़ देखें",
  "conversationShare.permission.private": "सिर्फ़ मैं",
  "conversationShare.permission.privateSummary": "सिर्फ़ मैं",
  "conversationShare.permissionLabel": "ऐक्सेस",
  "conversationShare.phase.checking": "प्रकाशन की पुष्टि करें",
  "conversationShare.phase.checkingPending": "अपलोड पूरा होने का इंतज़ार है",
  "conversationShare.phase.collecting": "सामग्री तैयार करें",
  "conversationShare.phase.collectingComplete":
    "बातचीत और आर्टिफ़ैक्ट तैयार हैं",
  "conversationShare.phase.collectingPending": "शुरू होने का इंतज़ार है",
  "conversationShare.phase.failed": "विफल",
  "conversationShare.phase.uploading": "आर्टिफ़ैक्ट अपलोड करें",
  "conversationShare.phase.uploadingActive":
    "अपलोड हो रहे हैं: {completed} / {total}",
  "conversationShare.phase.uploadingComplete": "आर्टिफ़ैक्ट अपलोड हो गए",
  "conversationShare.phase.uploadingPending": "तैयारी पूरी होने का इंतज़ार है",
  "conversationShare.popover.title": "बातचीत शेयर करें",
  "conversationShare.preflight.reviewDeferred":
    "कुछ फ़ाइलों की जाँच बाकी है · विवरण",
  "conversationShare.preflight.reviewIssues": "शेयर करने में आई समस्याएँ देखें",
  "conversationShare.preflight.reviewSkipped":
    "कुछ सामग्री अधूरी रहेगी · विवरण",
  "conversationShare.progress.checking": "प्रकाशन की पुष्टि हो रही है...",
  "conversationShare.progress.checkingFailed": "प्रकाशन की पुष्टि नहीं हो सकी",
  "conversationShare.progress.collecting":
    "बातचीत और आर्टिफ़ैक्ट इकट्ठे किए जा रहे हैं...",
  "conversationShare.progress.collectingFailed":
    "बातचीत और आर्टिफ़ैक्ट इकट्ठे नहीं किए जा सके",
  "conversationShare.progress.uploading": "आर्टिफ़ैक्ट अपलोड हो रहे हैं...",
  "conversationShare.progress.uploadingFailed": "आर्टिफ़ैक्ट अपलोड नहीं हो सके",
  "conversationShare.publicWarning":
    "बातचीत, टूल इनपुट और आउटपुट तथा आर्टिफ़ैक्ट में संवेदनशील जानकारी जाँचें।",
  "conversationShare.publish.failedDescription":
    "नीचे विफलता का कारण और त्रुटि का विवरण देखें।",
  "conversationShare.publish.failedFooter":
    "आपका चयन सुरक्षित है। त्रुटि देखें और दोबारा कोशिश करें।",
  "conversationShare.publish.failedTitle": "शेयर प्रकाशित नहीं हो सका",
  "conversationShare.publish.footerMeta":
    "बातचीत के {selected} टर्न शेयर करें, {access}",
  "conversationShare.publish.retry": "लिंक फिर से बनाने की कोशिश करें",
  "conversationShare.publishFailed": "शेयर लिंक नहीं बन सका। फिर कोशिश करें।",
  "conversationShare.publishSucceeded": "शेयर लिंक बन गया",
  "conversationShare.publishSucceededWithSkips":
    "साझा लिंक बन गया; {count} फ़ाइलें छोड़ी गईं",
  "conversationShare.range.adjust": "चयन बदलें",
  "conversationShare.range.all": "बातचीत के सभी पूरे हुए टर्न · {count}",
  "conversationShare.range.confirm": "पुष्टि करें",
  "conversationShare.range.exceeded": "सीमा से {count} पंक्तियाँ अधिक",
  "conversationShare.range.label": "शेयर की जाने वाली सामग्री",
  "conversationShare.range.locate": "बातचीत पर जाएँ",
  "conversationShare.range.selected": "{count} चुने गए",
  "conversationShare.result.dismiss": "शेयर का परिणाम बंद करें",
  "conversationShare.result.openInBrowser": "ब्राउज़र में देखें",
  "conversationShare.result.title": "शेयर बन गया",
  "conversationShare.shareTitle": "शेयर का शीर्षक",
  "conversationShare.trigger": "शेयर करें",
  "conversationShare.warning.artifactChangedSkipped":
    "टर्न {turnOrdinal}: शेयर करने से पहले {artifactDisplayName} बदल गई थी, इसलिए इसे छोड़ दिया गया।",
  "conversationShare.warning.artifactSkipped":
    "टर्न {turnOrdinal}: {artifactDisplayName} को पढ़ा नहीं जा सका, इसलिए इसे छोड़ दिया गया। अगर इस फ़ाइल को शेयर करना था, तो इसे फिर से बनाएँ और दोबारा शेयर करें।",
  "conversationShare.warning.artifactTypeSkipped":
    "टर्न {turnOrdinal}: {artifactDisplayName} ({artifactType}) सपोर्ट नहीं किया जाता, इसलिए इसे छोड़ दिया गया। समर्थित प्रकार: {allowedFormats}।",
  "conversationShare.warning.inputAttachmentSkipped":
    "टर्न {turnOrdinal}: इनपुट अटैचमेंट शेयर नहीं किया गया। इस टर्न का टेक्स्ट शेयर किया गया है।",
  "conversationShare.warning.inputAttachmentUnavailable":
    "टर्न {turnOrdinal}: {artifactDisplayName} अब मौजूद नहीं है या इसे पढ़ा नहीं जा सकता, इसलिए इसे छोड़ दिया गया।",
  "conversationShare.warning.summary":
    "सफलतापूर्वक साझा हुआ। {count} फ़ाइलें छोड़ी गईं और लिंक में शामिल नहीं हैं।",
  "conversationShare.workflowPartial":
    "इस स्नैपशॉट में वर्कफ़्लो का कुछ डेटा उपलब्ध नहीं है",
  "conversationShare.workflowSnapshot":
    "टूल चलने के समय का स्नैपशॉट है। यह लाइव अपडेट नहीं होता।",
  "conversationShare.workflowUnavailable":
    "वर्कफ़्लो का स्नैपशॉट उपलब्ध नहीं है",
  "cua.confirmation.allowAlways": "हमेशा अनुमति दें",
  "cua.confirmation.allowOnce": "एक बार अनुमति दें",
  "cua.confirmation.deny": "अस्वीकार करें",
  "cua.confirmation.hint":
    "एक बार अनुमति केवल इस क्रिया पर लागू होती है। हमेशा अनुमति देने से ऐप सेटिंग्स की अनुमत सूची में जुड़ जाता है, जहाँ आप कभी भी इसे रद्द कर सकते हैं।",
  "cua.confirmation.title": "Quin Work आपका कंप्यूटर नियंत्रित करना चाहता है",
  "cua.confirmation.unknownAction":
    "(यह क्रिया एक पंक्ति में नहीं बताई जा सकती)",
  "cuaPermission.grantAlreadySatisfied": "यह अनुमति पहले ही दी जा चुकी है।",
  "cuaPermission.live.cancel": "अभी नहीं",
  "cuaPermission.live.confirm": "अनुमति दें",
  "cuaPermission.live.description":
    "चल रहे Computer Use टास्क के लिए macOS की अनुमतियाँ चाहिए। अनुमति देने की गाइड खोलें?",
  "cuaPermission.live.title": "Computer Use को macOS की अनुमतियाँ चाहिए",
  "cuaPermission.modal.relaunchAppButton": "Quin रीस्टार्ट करें",
  "cuaPermission.modal.relaunchAppHint":
    "Helper रीस्टार्ट करने के बाद भी काम नहीं कर रहा? Helper की प्रोसेस पूरी तरह से रीलोड करने के लिए Quin रीस्टार्ट करें।",
  "cuaPermission.modal.restartButton": "Helper रीस्टार्ट करें",
  "cuaPermission.modal.restartFailed": "Helper रीस्टार्ट नहीं हो सका: {error}",
  "cuaPermission.modal.restarting": "Helper रीस्टार्ट हो रहा है...",
  "cuaPermission.modal.unavailable":
    "अभी Helper की अनुमतियों की पुष्टि नहीं हो सकी (शायद Helper अभी शुरू हो रहा है)। सिस्टम सेटिंग्स खोलने से पहले फिर से जाँचें।",
  "cuaPermission.osFloorDescription":
    "Computer Use इस्तेमाल करने से पहले macOS अपग्रेड करें। पुराने वर्शन पर अनुमतियों का सेटअप पूरा नहीं किया जा सकता।",
  "cuaPermission.osFloorTitle":
    "Computer Use के लिए macOS {minimum} या बाद का वर्शन चाहिए (मौजूदा वर्शन लगभग macOS {current} है)",
  "cuaPermission.perm.accessibility": "सुलभता (Accessibility)",
  "cuaPermission.perm.accessibility.purpose":
    "UI एलिमेंट पढ़ना और नियंत्रित करना, साथ ही कीबोर्ड और माउस इनपुट उत्पन्न करना",
  "cuaPermission.perm.screenRecording": "स्क्रीन रिकॉर्डिंग (Screen Recording)",
  "cuaPermission.perm.screenRecording.purpose": "स्क्रीन कैप्चर करना",
  "cuaPermission.probeVerifyingHint":
    "सिस्टम की अनुमति मिली है। अब जाँचा जा रहा है कि कंप्यूटर नियंत्रण और स्क्रीन कैप्चर काम कर रहे हैं।",
  "cuaPermission.ready": "अनुमतियाँ तैयार हैं",
  "cuaPermission.ready.sessionValidationHint":
    "आपका पहला सेशन शुरू होने पर Quin उसी सेशन के लिए Computer Use के टूल सत्यापित करेगा।",
  "cuaPermission.status.granted": "अनुमति मिली",
  "cuaPermission.status.missing": "अनुमति नहीं मिली",
  "cuaPermission.status.stale": "अनुमति की पुष्टि ज़रूरी है",
  "cuaPermission.status.unknown": "अज्ञात",
  "cuaPermission.status.verifying": "अनुमति मिली, पुष्टि हो रही है",
  "cuaPermission.tools.agentUpdateRequired":
    "कनेक्टेड एजेंट का वर्शन इतना पुराना है कि सुरक्षित रूप से जाँचा नहीं जा सकता कि टूल तैयार हैं या नहीं। एजेंट को अपडेट या रीस्टार्ट करें, फिर दोबारा जाँचें।",
  "cuaPermission.tools.preparing":
    "सिस्टम की अनुमतियाँ मिल गई हैं और लोकल नियंत्रण तैयार है। इस सेशन में Computer Use के टूल लोड होने की प्रतीक्षा है।",
  "cuaPermission.tools.untrustedRuntime":
    "Computer Use के टूल मिले, लेकिन वे सत्यापित Quin प्लगइन से नहीं आए हैं। प्लगइन का इंस्टॉलेशन जाँचें, फिर दोबारा जाँच करें।",
  "debugInfo.copied": "कॉपी हो गया",
  "debugInfo.provider": "प्रोवाइडर",
  "debugInfo.sessionId": "सेशन ID",
  "debugInfo.taskId": "टास्क ID",
  "debugInfo.traceId": "ट्रेस ID",
  "desktopMenu.help.checkingForUpdates": "अपडेट की जाँच हो रही है...",
  "desktopMenu.help.downloadingUpdateProgress":
    "अपडेट डाउनलोड हो रहा है... {progress}",
  "desktopMenu.help.downloadingUpdateVersion":
    "अपडेट {version} डाउनलोड हो रहा है...",
  "desktopMenu.help.restartToUpdate":
    "अपडेट करने के लिए रीस्टार्ट करें ({version})",
  "desktopMenu.help.restartUpdateAction": "अपडेट करने के लिए रीस्टार्ट करें",
  "desktopMenu.help.updateAvailableVersion": "अपडेट {version} उपलब्ध है",
  "developerTools.loadError":
    "डीबग डेटा पढ़ा नहीं जा सका। दोबारा कोशिश हो रही है। पिछले रिकॉर्ड पुराने हो सकते हैं।",
  "developerTools.network.attempt": "प्रयास",
  "developerTools.network.duration": "अवधि",
  "developerTools.network.empty":
    "मॉडल के नेटवर्क की स्थिति का अभी कोई रिकॉर्ड नहीं है",
  "developerTools.network.http": "HTTP",
  "developerTools.network.model": "मॉडल",
  "developerTools.network.noHeaders": "कोई हेडर दर्ज नहीं हुआ",
  "developerTools.network.provider": "प्रोवाइडर",
  "developerTools.network.requestHeaders": "रिक्वेस्ट हेडर ({count})",
  "developerTools.network.responseHeaders": "रिस्पॉन्स हेडर ({count})",
  "developerTools.network.retryDelay": "अगले प्रयास तक प्रतीक्षा",
  "developerTools.network.status.completed": "रिक्वेस्ट पूरी हुई",
  "developerTools.network.status.failed": "रिक्वेस्ट विफल हुई",
  "developerTools.network.status.retry": "अगला प्रयास निर्धारित है",
  "developerTools.network.status.stalled": "स्ट्रीम अटक गई",
  "developerTools.network.status.started": "रिक्वेस्ट शुरू हुई",
  "developerTools.networkSection": "नेटवर्क की स्थिति",
  "developerTools.title": "डेवलपर टूल्स",
  "developerTools.tokenSection": "टोकन डीबग",
  "diff.close": "Diff पैनल बंद करें",
  "diff.error.description":
    "कृपया बाद में फिर कोशिश करें। मौजूदा त्रुटि: {message}",
  "diff.error.title": "Diff डेटा लोड नहीं हो सका",
  "diff.loading.description":
    "इस वर्कस्पेस से जुड़े एनवायरनमेंट से वास्तविक Diff डेटा लोड हो रहा है।",
  "diff.placeholder.badge": "UI प्लेसहोल्डर",
  "diff.placeholder.description":
    "इस चरण में पहले दाईं ओर के Diff पैनल का ढाँचा तैयार किया जा रहा है। वास्तविक Git सेवाएँ और कमांड चलाने की सुविधा बाद में जोड़ी जाएँगी।",
  "diff.placeholder.toast":
    "Git सेवा अभी पूरी तरह जुड़ी नहीं है, इसलिए Diff पैनल फ़िलहाल UI प्लेसहोल्डर मोड में है।",
  "diff.preview.truncatedLines":
    "Diff प्रीव्यू छोटा किया गया: इंटरफ़ेस सुचारू रखने के लिए {count} पंक्तियाँ छोड़ी गई हैं।",
  "diff.title": "Diff",
  "diff.toggle": "Diff पैनल दिखाएँ या छिपाएँ",
  "directoryBrowser.errorReadDir": "डायरेक्टरी पढ़ी नहीं जा सकी: {error}",
  "directoryBrowser.errorSystem": "सिस्टम की जानकारी नहीं मिल सकी",
  "directoryBrowser.go": "जाएँ",
  "directoryBrowser.hideHidden": "छिपी हुई डायरेक्टरियाँ छिपाएँ",
  "directoryBrowser.noSubdirs": "कोई सबडायरेक्टरी नहीं है",
  "directoryBrowser.pathPlaceholder": "पाथ दर्ज करें",
  "directoryBrowser.selectDir": "यहाँ वर्कस्पेस खोलें",
  "directoryBrowser.showHidden": "छिपी हुई डायरेक्टरियाँ दिखाएँ",
  "directoryBrowser.title": "डायरेक्टरी चुनें",
  "docker.container": "कंटेनर",
  "docker.containerPlaceholder":
    "कंटेनर का नाम या ID दर्ज करें, जैसे my-container",
  "docker.description": "docker exec और docker cp से स्थानीय कंटेनर से जुड़ें।",
  "docker.inputMode.manual": "कंटेनर मैन्युअल रूप से दर्ज करें",
  "docker.inputMode.select": "चल रहा कंटेनर चुनें",
  "docker.loading": "चल रहे कंटेनर खोजे जा रहे हैं...",
  "docker.manualContainerHint":
    "अगर चल रहे कंटेनरों की सूची अधूरी है, तो कनेक्ट करने के लिए कंटेनर का नाम या ID खुद दर्ज करें।",
  "docker.noContainers": "कोई कंटेनर नहीं चल रहा है",
  "docker.selectContainer": "कोई चालू कंटेनर चुनें",
  "docker.unavailable": "Docker उपलब्ध नहीं है",
  "docker.validation.required": "कंटेनर का नाम या ID ज़रूरी है",
  "extensions.activation.allow": "सक्रिय करें",
  "extensions.activation.allowedToast": "“{plugin}” सक्रिय हो गया",
  "extensions.activation.decline": "निष्क्रिय रखें",
  "extensions.activation.declinedToast":
    "“{plugin}” का एक्सटेंशन कोड नहीं चलेगा। इसे सक्रिय करने के लिए सेटिंग्स में प्लगइन को बंद करके फिर चालू करें।",
  "extensions.activation.description":
    "एक्सटेंशन का कोड अभी इंस्टॉल हुआ है और अब तक चला नहीं है",
  "extensions.activation.dialog.body":
    "इन एक्सटेंशन के पास पहले से सेशन की अनुमतियाँ हैं: {holders}।\n\n“{plugin}” अभी प्लगइन स्टोर से इंस्टॉल हुआ है। इसमें एक्सटेंशन कोड है जो अभी चल नहीं रहा है। सभी एक्सटेंशन का कोड एक ही प्रोसेस में चलता है। वे एक-दूसरे से अलग-थलग नहीं हैं। सक्रिय होने पर इसका कोड भी इन अनुमतियों का इस्तेमाल कर सकता है। केवल उन्हीं प्लगइन को सक्रिय करें जिन पर आपको भरोसा है।\n\nकोड को निष्क्रिय रखने पर भी प्लगइन की स्किल्स और MCP काम करते रहेंगे।",
  "extensions.activation.dialog.bodyUnknown":
    "सेशन के लिए दी गई अनुमतियों की जाँच नहीं हो सकी।\n\n“{plugin}” अभी प्लगइन स्टोर से इंस्टॉल हुआ है। इसमें एक्सटेंशन कोड है जो अभी चल नहीं रहा है। सभी एक्सटेंशन का कोड एक ही प्रोसेस में चलता है। वे एक-दूसरे से अलग-थलग नहीं हैं। सक्रिय होने पर इसका कोड किसी भी एक्सटेंशन को दी गई किसी भी अनुमति का इस्तेमाल कर सकता है। केवल उन्हीं प्लगइन को सक्रिय करें जिन पर आपको भरोसा है।\n\nकोड को निष्क्रिय रखने पर भी प्लगइन की स्किल्स और MCP काम करते रहेंगे।",
  "extensions.activation.dialog.title":
    "“{plugin}” का एक्सटेंशन कोड सक्रिय करें?",
  "extensions.activation.failedToast": "एक्सटेंशन अपडेट नहीं हो सका",
  "extensions.activation.needsConfirmation": "पुष्टि चाहिए",
  "extensions.activation.review": "समीक्षा करें",
  "extensions.grants.dialog.body":
    "सभी एक्सटेंशन का कोड एक ही प्रोसेस में चलता है। वे एक-दूसरे से अलग-थलग नहीं हैं। तकनीकी रूप से कोई भी चालू एक्सटेंशन यहाँ दी गई अनुमतियों का इस्तेमाल कर सकता है। केवल उन्हीं प्लगइन को चालू करें जिन पर आपको भरोसा है।\n\nपढ़ना: सभी सेशन के शीर्षक, स्थिति और पूरी बातचीत देखना, जिसमें टूल का आउटपुट भी शामिल है। लिखना: इस कंप्यूटर पर नए सेशन बनाना और किसी भी सेशन को फ़ोर्क करना, उसमें संदेश भेजना, उसे बीच में रोकना, उसका नाम बदलना, उसे खोलना, आर्काइव करना या पिन करना। अगर जिस सेशन को संदेश भेजा गया है वह पूरी पहुँच वाले मोड में चल रहा है, तो प्लगइन का संदेश मिलने पर एजेंट सीधे टूल चलाता है।\n\nप्लगइन के प्रोजेक्ट के सेशन: प्लगइन आपकी ओर से टूल कॉल स्वीकार या अस्वीकार भी कर सकता है, एजेंट के सवालों के जवाब दे सकता है और अनुमति मोड बदल सकता है।\n\nप्लगइन से शुरू हुई कार्रवाइयों का स्रोत दिखाया जाता है और ये कार्रवाइयाँ ऑडिट लॉग में दर्ज होती हैं।",
  "extensions.grants.dialog.fullAccessBody":
    "पूरी पहुँच: प्लगइन अपने प्रोजेक्ट के सेशन को पूरी पहुँच वाले मोड में बदल सकता है। इससे एजेंट बिना पूछे फ़ाइलें पढ़ और लिख सकता है, कमांड चला सकता है और नेटवर्क का इस्तेमाल कर सकता है। यह अनुमति केवल उन्हीं प्लगइन को दें जिन पर आपको भरोसा है।",
  "extensions.grants.dialog.notificationsBody":
    "सिस्टम सूचनाएँ: विंडो बैकग्राउंड में होने पर प्लगइन सिस्टम सूचनाएँ दिखा सकता है। सूचना के शीर्षक से पहले प्लगइन का नाम दिखेगा। एक मिनट में अधिकतम 1 और एक दिन में अधिकतम 20 सूचनाएँ दिखाई जा सकती हैं। आप इन्हें प्लगइन के विवरण पेज पर बंद कर सकते हैं। सेटिंग्स में सिस्टम सूचनाएँ बंद होने पर कोई सूचना नहीं दिखेगी।",
  "extensions.grants.dialog.titleNotifications":
    "“{plugin}” को सिस्टम सूचनाएँ भेजने की अनुमति दें?",
  "extensions.grants.dialog.titleRead":
    "“{plugin}” को सेशन पढ़ने की अनुमति दें?",
  "extensions.grants.dialog.titleWrite":
    "“{plugin}” को सेशन पढ़ने और उनमें बदलाव करने की अनुमति दें?",
  "extensions.grants.enable.body":
    "इन एक्सटेंशन के पास पहले से सेशन की अनुमतियाँ हैं: {holders}।\n\nसभी एक्सटेंशन का कोड एक ही प्रोसेस में चलता है। वे एक-दूसरे से अलग-थलग नहीं हैं। “{plugin}” को चालू करने पर उसका कोड भी इन अनुमतियों का इस्तेमाल कर सकता है। केवल उन्हीं प्लगइन को चालू करें जिन पर आपको भरोसा है।",
  "extensions.grants.enable.bodyUnknown":
    "सेशन के लिए दी गई अनुमतियों की जाँच नहीं हो सकी।\n\nसभी एक्सटेंशन का कोड एक ही प्रोसेस में चलता है। वे एक-दूसरे से अलग-थलग नहीं हैं। “{plugin}” को चालू करने पर उसका कोड किसी भी एक्सटेंशन को दी गई किसी भी अनुमति का इस्तेमाल कर सकता है। केवल उन्हीं प्लगइन को चालू करें जिन पर आपको भरोसा है।",
  "extensions.grants.enable.confirm": "चालू करें",
  "extensions.grants.enable.title": "“{plugin}” को चालू करें?",
  "extensions.grants.failedToast": "एक्सटेंशन की अनुमति अपडेट नहीं हो सकी",
  "extensions.grants.grant": "अनुमति दें",
  "extensions.grants.grantedToast": "“{plugin}” को अनुमति दी गई",
  "extensions.grants.holder": "“{plugin}” ({tiers})",
  "extensions.grants.needsConsent": "अनुमति चाहिए",
  "extensions.grants.revokedToast": "“{plugin}” की अनुमतियाँ वापस ले ली गईं",
  "extensions.grants.tier.notifications": "सिस्टम सूचनाएँ भेजना",
  "extensions.grants.tier.sessions.fullAccess":
    "पूरी पहुँच के साथ सेशन पढ़ना और उनमें बदलाव करना",
  "extensions.grants.tier.sessions.read": "सेशन पढ़ना",
  "extensions.grants.tier.sessions.write": "सेशन पढ़ना और उनमें बदलाव करना",
  "extensions.launcher.reload": "फिर से लोड करें",
  "extensions.launcher.stopped": "एक्सटेंशन रुक गए हैं",
  "extensions.launcher.stoppedDescription":
    "बार-बार क्रैश या हैंग होने के बाद अपने आप रीस्टार्ट होना बंद हो गया है।",
  "extensions.launcher.title": "एक्सटेंशन",
  "extensions.logs.autoScroll": "अपने आप अंत तक स्क्रॉल करें",
  "extensions.logs.clear": "व्यू साफ़ करें",
  "extensions.logs.copied": "कॉपी की गई लॉग लाइनें: {count}",
  "extensions.logs.copy": "लॉग कॉपी करें",
  "extensions.logs.copyFailed": "कॉपी नहीं हो सका: {error}",
  "extensions.logs.empty": "अभी कोई लॉग नहीं है",
  "extensions.logs.launcherDescription":
    "एक्सटेंशन और एक्सटेंशन होस्ट के लाइव लॉग देखें।",
  "extensions.logs.level.all": "सभी स्तर",
  "extensions.logs.level.error": "केवल त्रुटियाँ",
  "extensions.logs.level.warn": "चेतावनियाँ और त्रुटियाँ",
  "extensions.logs.levelFilter": "स्तर के अनुसार फ़िल्टर करें",
  "extensions.logs.loading": "लॉग लोड हो रहे हैं...",
  "extensions.logs.noMatch": "फ़िल्टर से मेल खाता कोई लॉग नहीं मिला",
  "extensions.logs.source.all": "सभी स्रोत",
  "extensions.logs.source.host": "एक्सटेंशन होस्ट",
  "extensions.logs.sourceFilter": "स्रोत के अनुसार फ़िल्टर करें",
  "extensions.logs.title": "एक्सटेंशन लॉग",
  "extensions.mention.denied": "प्लगइन टूल कॉल की अनुमति नहीं दी गई",
  "extensions.mention.failed": "सुझाव लोड नहीं हो सके",
  "extensions.nav.badge.count": "{count} अपठित",
  "extensions.nav.badge.dot": "नई गतिविधि",
  "extensions.nav.stopped": "रुका हुआ",
  "extensions.notifications.title": "{plugin}: {title}",
  "extensions.permissions.action.createSession": "सेशन बनाया",
  "extensions.permissions.action.failed": "{action} (विफल)",
  "extensions.permissions.action.forkSession": "सेशन फ़ोर्क किया",
  "extensions.permissions.action.grant": "अनुमति दी गई: {tiers}",
  "extensions.permissions.action.interruptSession": "सेशन बीच में रोका",
  "extensions.permissions.action.notificationsOff": "सिस्टम सूचनाएँ बंद कीं",
  "extensions.permissions.action.notificationsOn": "सिस्टम सूचनाएँ चालू कीं",
  "extensions.permissions.action.openSession": "सेशन खोला",
  "extensions.permissions.action.other": "{capability}",
  "extensions.permissions.action.renameSession": "सेशन का नाम बदला",
  "extensions.permissions.action.resolveInteraction":
    "अनुमोदन अनुरोध या सवाल का जवाब दिया",
  "extensions.permissions.action.revoke": "अनुमति वापस ली गई: {tiers}",
  "extensions.permissions.action.sendToSession": "संदेश भेजा",
  "extensions.permissions.action.setPermissionMode": "अनुमति मोड बदला",
  "extensions.permissions.action.setSessionArchived":
    "सेशन की आर्काइव स्थिति बदली",
  "extensions.permissions.action.setSessionPinned": "सेशन की पिन स्थिति बदली",
  "extensions.permissions.note":
    "तकनीकी रूप से कोई भी चालू एक्सटेंशन इन अनुमतियों का इस्तेमाल कर सकता है।",
  "extensions.permissions.notifications": "सिस्टम सूचनाएँ",
  "extensions.permissions.notificationsNote":
    "अगर सेटिंग्स में सिस्टम सूचनाएँ बंद हैं, तो यह विकल्प चालू होने पर भी कोई सूचना नहीं दिखेगी।",
  "extensions.permissions.recent": "हाल की कार्रवाइयाँ",
  "extensions.permissions.recentEmpty": "अभी कोई कार्रवाई नहीं हुई है",
  "extensions.permissions.recentLoading": "कार्रवाइयाँ लोड हो रही हैं...",
  "extensions.permissions.revoke": "अनुमति वापस लें",
  "extensions.permissions.status.granted": "अनुमति दी गई",
  "extensions.permissions.status.inactive": "अनुमति दी गई (प्लगइन बंद है)",
  "extensions.permissions.title": "अनुमतियाँ",
  "extensions.state.failed": "सक्रिय नहीं हो सका",
  "extensions.state.incompatible": "असंगत वर्शन",
  "extensions.state.invalid": "अमान्य मैनिफ़ेस्ट",
  "extensions.state.reasonWithPath": "{path}: {reason}",
  "extensions.view.failed": "एक्सटेंशन व्यू लोड नहीं हो सका: {reason}",
  "extensions.view.hostNotRunning":
    "एक्सटेंशन नहीं चल रहे हैं। उनके फिर से चलने पर व्यू अपने आप खुल जाएगा।",
  "extensions.view.loading": "एक्सटेंशन व्यू लोड हो रहा है...",
  "extensions.view.title": "एक्सटेंशन व्यू",
  "extensions.view.unavailable": "यह एक्सटेंशन व्यू अभी उपलब्ध नहीं है।",
  "extensions.view.unsupported": "यहाँ एक्सटेंशन व्यू का समर्थन नहीं है।",
  "externalImport.category.automations": "शेड्यूल किए गए कार्य",
  "externalImport.category.automationsFound":
    "{count} नए शेड्यूल किए गए कार्य और {runs} नए निष्पादन रिकॉर्ड मिले; आयातित कार्य अपने आप नहीं चलेंगे।",
  "externalImport.category.capabilities": "स्किल्स, MCP कनेक्टर और प्लगइन",
  "externalImport.category.capabilitiesFound":
    "{skills} नए स्किल, {mcp} नए MCP कनेक्टर, {plugins} नए प्लगइन और {commands} नए कमांड मिले।",
  "externalImport.category.done": "इस बार {count} आइटम आयात हुए।",
  "externalImport.category.empty": "कोई नया डेटा नहीं मिला।",
  "externalImport.category.found": "{count} नए कार्य रिकॉर्ड मिले।",
  "externalImport.category.memory": "स्मृति",
  "externalImport.category.memoryFound": "{count} आयात-योग्य स्मृतियाँ मिलीं।",
  "externalImport.category.memorySummaryOnly":
    "{count} सत्र मेमोरी मिलीं; उनमें प्रति सत्र एक सारांश होता है, बातचीत नहीं, इसलिए वे आयात नहीं होतीं।",
  "externalImport.category.noNew": "कोई नया डेटा नहीं मिला।",
  "externalImport.category.projects": "प्रोजेक्ट्स",
  "externalImport.category.projectsFound":
    "{count} आयात-योग्य प्रोजेक्ट मिले (केवल वर्कस्पेस प्रविष्टियाँ दर्ज होती हैं; फ़ाइलें कॉपी नहीं होतीं)।",
  "externalImport.category.scanFailed": "जाँच विफल रही। फिर से प्रयास करें।",
  "externalImport.category.scanning": "जाँच हो रही है…",
  "externalImport.category.sessions": "कार्य इतिहास",
  "externalImport.category.unsupported":
    "इस प्रकार के डेटा का आयात अभी समर्थित नहीं है।",
  "externalImport.committing": "आयात हो रहा है…",
  "externalImport.description":
    "अन्य कोडिंग टूल से सत्र इतिहास आयात करें; कोई स्वतः सिंक नहीं, और स्रोत डेटा कभी नहीं बदला जाता।",
  "externalImport.detectedApps": "पहचाने गए ऐप",
  "externalImport.empty": "कोई आयात-योग्य ऐप डेटा नहीं मिला।",
  "externalImport.import": "डेटा आयात करें",
  "externalImport.notDetected": "नहीं मिला",
  "externalImport.reason.notSupported":
    "यह स्रोत अभी इस प्रकार के डेटा का समर्थन नहीं करता।",
  "externalImport.reason.workspacePathUnavailable":
    "इस स्रोत में कोई दर्ज कार्य निर्देशिका नहीं है, इसलिए प्रोजेक्ट आयात नहीं किए जा सकते।",
  "externalImport.redetect": "फिर से पहचानें",
  "externalImport.report.errors": "कुछ आइटम आयात नहीं हो सके; लॉग देखें।",
  "externalImport.report.failed": "आयात विफल। फिर प्रयास करें।",
  "externalImport.report.importedItems": "{count} आइटम आयात हुए।",
  "externalImport.report.projectsCreated":
    "{created} प्रोजेक्ट बनाए गए, {reused} पुनः उपयोग किए गए।",
  "externalImport.report.sessions": "{count} सत्र आयात हुए।",
  "externalImport.report.sessionsFailed":
    "{count} सत्र आयात नहीं हो सके (लॉग देखें)।",
  "externalImport.report.sessionsSkipped":
    "{count} सत्र छोड़े गए (कोई मेल खाता प्रोजेक्ट नहीं, स्रोत ऐप से हट गए, या सहेजते समय अस्वीकृत; लॉग देखें)।",
  "externalImport.report.skippedItems": "{count} आइटम छोड़े गए।",
  "externalImport.selected": "{count} चयनित",
  "externalImport.sessions.allMatched":
    "{total} आयात-योग्य, सभी अपने मूल प्रोजेक्ट में लौटेंगे।",
  "externalImport.sessions.empty":
    "कोई आयात-योग्य सत्र इतिहास नहीं (खाली सत्र, या केवल सिस्टम प्रॉम्प्ट)।",
  "externalImport.sessions.noTarget":
    "कोई स्थानीय प्रोजेक्ट उपलब्ध नहीं है, इसलिए बिना मेल वाले सत्र आयात नहीं हो सकते।",
  "externalImport.sessions.scanFailed":
    "सत्र इतिहास स्कैन नहीं हो सका। फिर प्रयास करें।",
  "externalImport.sessions.scanning": "सत्र इतिहास स्कैन हो रहा है…",
  "externalImport.sessions.summary":
    "{total} आयात-योग्य: {matched} अपने मूल प्रोजेक्ट में लौटेंगे, {unmatched} को लक्ष्य प्रोजेक्ट चाहिए।",
  "externalImport.sessions.targetLabel": "बिना मेल वाले सत्र यहाँ आयात करें",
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
  "externalImport.title": "ऐप से आयात करें",
  "feedback.actor.dev": "डेवलपर",
  "feedback.actor.productManager": "प्रोडक्ट मैनेजर",
  "feedback.actor.user": "यूज़र",
  "feedback.background.collapse": "फ़ीडबैक भेजने की स्थिति समेटें",
  "feedback.background.defaultDetail":
    "फ़ीडबैक भेजा जा रहा है। ऐप बंद करने पर यह प्रक्रिया रुक जाएगी।",
  "feedback.background.dismiss": "फ़ीडबैक भेजने की स्थिति छिपाएँ",
  "feedback.background.expand": "फ़ीडबैक भेजने की स्थिति विस्तार से दिखाएँ",
  "feedback.background.open": "फ़ीडबैक भेजने का विवरण खोलें",
  "feedback.background.openDetail": "विवरण खोलें",
  "feedback.background.pauseLogs": "लॉग रोकें",
  "feedback.background.title": "फ़ीडबैक भेजा जा रहा है",
  "feedback.center.backToSubmit": "फ़ीडबैक भेजने के लिए वापस जाएँ",
  "feedback.center.description":
    "समस्या का विवरण दें। फ़ीडबैक भेजने के बाद आप प्रगति देख सकते हैं।",
  "feedback.center.submitTab": "भेजें",
  "feedback.center.submitTitle": "फ़ीडबैक भेजें",
  "feedback.center.ticketsTab": "मेरा फ़ीडबैक",
  "feedback.center.ticketsTitle": "मेरा फ़ीडबैक",
  "feedback.center.title": "फ़ीडबैक",
  "feedback.detail.issueCopied": "समस्या की ID कॉपी हो गई",
  "feedback.detail.issueCopy": "समस्या की ID कॉपी करें",
  "feedback.detail.issueCopyFailed": "समस्या की ID कॉपी नहीं हो सकी",
  "feedback.detail.noActivity": "अभी तक कोई गतिविधि नहीं हुई",
  "feedback.detail.viewFullProcess": "पूरी प्रक्रिया देखें",
  "feedback.detail.yourDescription": "आपका विवरण",
  "feedback.duration.days": "{count} दिन",
  "feedback.duration.hours": "{count} घंटे",
  "feedback.duration.instant": "तुरंत",
  "feedback.duration.lessThanMinute": "1 मिनट से कम",
  "feedback.duration.minutes": "{count} मिनट",
  "feedback.featureRequest.contactLabel": "संपर्क",
  "feedback.featureRequest.descriptionLabel": "अनुरोध का विवरण",
  "feedback.featureRequest.descriptionPlaceholder":
    "उदाहरण: मुझे टास्क चलते समय अक्सर इस्तेमाल होने वाले प्रॉम्प्ट सहेजने की सुविधा चाहिए, ताकि बाद में उन्हें एक क्लिक में जोड़ सकूँ।",
  "feedback.featureRequest.missingRequired":
    "अनुरोध का विवरण और अपेक्षित समाधान दर्ज करें",
  "feedback.featureRequest.reset": "रीसेट करें",
  "feedback.featureRequest.solutionLabel": "अपेक्षित समाधान",
  "feedback.featureRequest.solutionPlaceholder":
    "उदाहरण: मैसेज बॉक्स के बगल में एक क्विक प्रॉम्प्ट मेन्यू जोड़ें, जहाँ से प्रॉम्प्ट बनाए, संपादित और डाले जा सकें।",
  "feedback.featureRequest.source":
    "वर्कस्पेस हेडर का सहायता मेन्यू / नई सुविधा का अनुरोध करें",
  "feedback.featureRequest.submit": "अनुरोध भेजें",
  "feedback.featureRequest.submittedToast":
    "अनुरोध भेज दिया गया। हम इसकी ध्यान से समीक्षा करेंगे।",
  "feedback.featureRequest.title": "नई सुविधा का अनुरोध करें",
  "feedback.module.agentTaskFailed": "एजेंट का टास्क विफल हुआ",
  "feedback.module.crashInternalError": "क्रैश / आंतरिक त्रुटि",
  "feedback.module.docsUsage": "दस्तावेज़ / इस्तेमाल से जुड़ा सवाल",
  "feedback.module.modelCallError": "मॉडल कॉल में त्रुटि",
  "feedback.module.modelConfigApiKey": "मॉडल कॉन्फ़िगरेशन / API कुंजी",
  "feedback.module.modelSlowQuota": "मॉडल से जवाब मिलने में देरी / कोटा",
  "feedback.module.other": "अन्य",
  "feedback.module.permissionConfigSave": "अनुमतियाँ / सेटिंग्स सहेजना",
  "feedback.module.pluginMcp": "प्लगइन / MCP",
  "feedback.module.sshConnectionFailed": "SSH कनेक्शन विफल हुआ",
  "feedback.module.uiLayoutInteraction": "UI लेआउट / इंटरैक्शन",
  "feedback.module.wslConnectionFailed": "WSL कनेक्शन विफल हुआ",
  "feedback.process.backToDetail": "विवरण पर लौटें",
  "feedback.process.currentLatest": "नवीनतम:",
  "feedback.process.title": "प्रक्रिया",
  "feedback.progress.assignee.dev": "डेवलपर",
  "feedback.progress.assignee.unassigned": "किसी को नहीं सौंपा गया",
  "feedback.progress.currentHandler": "अभी ज़िम्मेदारी इनके पास है:",
  "feedback.progress.stage.closed": "बंद",
  "feedback.progress.stage.done": "पूरा हुआ",
  "feedback.progress.stage.inProgress": "काम जारी है",
  "feedback.progress.stage.reviewing": "समीक्षा जारी है",
  "feedback.progress.stage.submitted": "सबमिट किया गया",
  "feedback.progress.title": "प्रगति",
  "feedback.severity.P1-高.label": "बिल्कुल इस्तेमाल नहीं हो पा रहा",
  "feedback.severity.P2-中.label": "इस्तेमाल पर असर पड़ता है",
  "feedback.severity.P3-低.label": "मामूली समस्या/सुझाव",
  "feedback.status.accepted": "स्वीकृत",
  "feedback.status.closedByReply": "जवाब के बाद बंद",
  "feedback.status.completed": "पूरा हुआ",
  "feedback.status.inDevelopment": "विकास जारी है",
  "feedback.status.needInfo": "अधिक जानकारी चाहिए",
  "feedback.status.pendingReview": "भेज दिया गया",
  "feedback.status.rejected": "अस्वीकृत",
  "feedback.status.released": "रिलीज़ हो गया",
  "feedback.status.resolved": "हल हो गया",
  "feedback.statusHint.accepted":
    "आपका फ़ीडबैक स्वीकार कर लिया गया है। हम समस्या ठीक करने या सुधार करने का समय तय करेंगे।",
  "feedback.statusHint.archived":
    "प्रोडक्ट टीम ने जवाब देकर यह फ़ीडबैक बंद कर दिया है। अगर समस्या बनी हुई है, तो नया फ़ीडबैक भेजें।",
  "feedback.statusHint.closedByReply":
    "प्रोडक्ट टीम ने जवाब देकर यह फ़ीडबैक बंद कर दिया है। अगर समस्या बनी हुई है, तो नया फ़ीडबैक भेजें।",
  "feedback.statusHint.inDevelopment":
    "हम इस पर काम कर रहे हैं। अपडेट नीचे दिखेंगे।",
  "feedback.statusHint.needInfo":
    "हमें थोड़ी और जानकारी चाहिए। नीचे टीम का जवाब देखें।",
  "feedback.statusHint.pendingReview":
    "हमें आपका फ़ीडबैक मिल गया है। हम जल्द इस पर काम करेंगे।",
  "feedback.statusHint.rejected":
    "फ़िलहाल इस फ़ीडबैक पर काम करने की योजना नहीं है। वजह नीचे देख सकते हैं।",
  "feedback.statusHint.released":
    "आपके फ़ीडबैक से जुड़ा फ़िक्स या सुधार अब उपलब्ध है। फ़ीडबैक के लिए धन्यवाद।",
  "feedback.statusHint.resolved":
    "समस्या ठीक कर दी गई है। इसे ठीक करने वाला बदलाव रिलीज़ होना बाकी है।",
  "feedback.submission.canceledDetail": "फ़ीडबैक भेजना रद्द कर दिया गया",
  "feedback.submission.canceledLabel": "फ़ीडबैक भेजना रद्द कर दिया गया",
  "feedback.submission.cancelingCreateDetail":
    "रद्द करने का अनुरोध मिला। टिकट बनाने की प्रक्रिया रोकी जा रही है...",
  "feedback.submission.cancelingCreateLabel":
    "फ़ीडबैक भेजना रद्द किया जा रहा है...",
  "feedback.submission.connectingDetail":
    "टिकट बनने के बाद भी स्क्रीनशॉट और लॉग का अपलोड जारी रहेगा",
  "feedback.submission.connectingLabel": "फ़ीडबैक सेवा से कनेक्ट हो रहा है...",
  "feedback.submission.exportingLogDetail":
    "लोकल लॉग के आकार के अनुसार इसमें कुछ सेकंड लग सकते हैं",
  "feedback.submission.exportingLogLabel": "सभी लॉग एक्सपोर्ट हो रहे हैं...",
  "feedback.submission.failedLabel": "फ़ीडबैक भेजने में विफल",
  "feedback.submission.logUploadPausedDetail":
    "जाँच के लिए लॉग ज़रूरी हैं। कृपया अपलोड जारी रखें।",
  "feedback.submission.logUploadPausedLabel": "लॉग अपलोड रुका हुआ है",
  "feedback.submission.logUploadSuccessLabel": "लॉग अपलोड पूरा हुआ",
  "feedback.submission.networkErrorDetail":
    "फ़ीडबैक सेवा से कनेक्ट नहीं हो सका। अपने नेटवर्क, VPN या प्रॉक्सी की सेटिंग जाँचें और फिर कोशिश करें।",
  "feedback.submission.pausingLogDetail":
    "रद्द करने का अनुरोध मिला। कृपया प्रतीक्षा करें।",
  "feedback.submission.pausingLogLabel": "लॉग अपलोड रोका जा रहा है...",
  "feedback.submission.postCreateNetworkErrorDetail":
    "फ़ीडबैक टिकट बन गया, लेकिन अतिरिक्त सामग्री अपलोड नहीं हो सकी। बाकी फ़ाइलें जोड़ने के लिए मौजूदा फ़ीडबैक खोलें। फ़ीडबैक दोबारा न भेजें।",
  "feedback.submission.preparingUploadDetail": "अपलोड की तैयारी हो रही है...",
  "feedback.submission.submittedDetail": "हम जल्द ही इसकी समीक्षा करेंगे।",
  "feedback.submission.submittedLabel": "फ़ीडबैक भेज दिया गया",
  "feedback.submission.submittedToast":
    "फ़ीडबैक भेज दिया गया। हम जल्द ही इसकी समीक्षा करेंगे।",
  "feedback.submission.uploadingLogLabel": "सभी लॉग अपलोड हो रहे हैं...",
  "feedback.submission.uploadingScreenshotLabel":
    "स्क्रीनशॉट अपलोड हो रहा है...",
  "feedback.submit.addScreenshot": "स्क्रीनशॉट जोड़ें",
  "feedback.submit.bug.descriptionLabel": "विवरण",
  "feedback.submit.bug.descriptionPlaceholder":
    "समस्या के बारे में बताएँ। आपने कहाँ क्लिक किया, क्या हुआ, आपको किस नतीजे की उम्मीद थी और क्या कोई त्रुटि दिखी? हम आपका मूल विवरण सुरक्षित रखते हैं और सबमिट होने के बाद उसका विश्लेषण करते हैं।",
  "feedback.submit.bug.helper.1": "समस्या कहाँ आई",
  "feedback.submit.bug.helper.2": "समस्या दोहराने के स्टेप",
  "feedback.submit.bug.helper.3": "अपेक्षित नतीजा",
  "feedback.submit.bug.helper.4": "वास्तविक नतीजा / त्रुटि",
  "feedback.submit.bug.missingDescription": "कृपया समस्या का विवरण दें",
  "feedback.submit.bug.missingTitle": "कृपया शीर्षक दर्ज करें",
  "feedback.submit.bug.screenshotHint":
    "स्क्रीनशॉट पेस्ट करें या अपने डिवाइस से स्क्रीनशॉट अटैच करें।",
  "feedback.submit.bug.sectionTitle": "क्या हुआ?",
  "feedback.submit.bug.supplementalDescription": "",
  "feedback.submit.bug.titleLabel": "शीर्षक",
  "feedback.submit.bug.titlePlaceholder": "उदाहरण: SSH कनेक्शन विफल हो जाता है",
  "feedback.submit.contact.hint":
    "वैकल्पिक। आगे संपर्क के लिए आप कोई दूसरा सोशल मीडिया अकाउंट भी दे सकते हैं।",
  "feedback.submit.contact.label": "संपर्क",
  "feedback.submit.contact.placeholder":
    "example@domain.com / सोशल मीडिया अकाउंट",
  "feedback.submit.continueUpload": "अपलोड जारी रखें",
  "feedback.submit.feature.descriptionLabel": "सुझाव",
  "feedback.submit.feature.descriptionPlaceholder":
    "बताएँ कि आप क्या जोड़ना या सुधारना चाहेंगे। आप इसका इस्तेमाल कब करेंगे, अभी क्या असुविधा होती है, इसे कैसे काम करना चाहिए और इससे आपकी क्या बचत होगी?",
  "feedback.submit.feature.helper.1": "इस्तेमाल की स्थिति",
  "feedback.submit.feature.helper.2": "मौजूदा असुविधा",
  "feedback.submit.feature.helper.3": "अपेक्षित सुविधा / इंटरैक्शन",
  "feedback.submit.feature.helper.4": "फ़ायदा",
  "feedback.submit.feature.missingDescription": "कृपया अपने सुझाव का विवरण दें",
  "feedback.submit.feature.missingTitle": "कृपया सुझाव का शीर्षक दर्ज करें",
  "feedback.submit.feature.screenshotHint":
    "आप संदर्भ के लिए स्क्रीनशॉट, कोई स्केच या उस स्क्रीन की तस्वीर अटैच कर सकते हैं जिसे इस्तेमाल करने में अभी दिक्कत होती है।",
  "feedback.submit.feature.sectionTitle": "आपका क्या सुझाव है?",
  "feedback.submit.feature.supplementalDescription":
    "मॉड्यूल चुनें ताकि हम प्राथमिकता और असर का आकलन कर सकें।",
  "feedback.submit.feature.titleLabel": "सुझाव का शीर्षक",
  "feedback.submit.feature.titlePlaceholder":
    "उदाहरण: एक क्लिक में टास्क रिपोर्ट एक्सपोर्ट करने की सुविधा",
  "feedback.submit.missingDescription": "पहले समस्या का विवरण दें",
  "feedback.submit.model.label": "मौजूदा मॉडल",
  "feedback.submit.model.unavailable": "मॉडल की पहचान नहीं हो सकी",
  "feedback.submit.module.label": "मॉड्यूल",
  "feedback.submit.notReported": "रिपोर्ट नहीं किया",
  "feedback.submit.performance.descriptionLabel": "कहाँ धीमापन महसूस होता है",
  "feedback.submit.performance.descriptionPlaceholder":
    "बताएँ कि कौन-सा काम धीमा है, कितना धीमा लगता है, क्या ऐसा हर बार होता है और डेटा या टास्क का अनुमानित आकार कितना है।",
  "feedback.submit.performance.helper.1": "कौन-सा काम",
  "feedback.submit.performance.helper.2": "कितनी देर लगी",
  "feedback.submit.performance.helper.3": "क्या समस्या हर बार होती है",
  "feedback.submit.performance.helper.4": "टास्क का पैमाना / डेटा का आकार",
  "feedback.submit.performance.missingDescription":
    "बताएँ कि क्या धीमा चल रहा है",
  "feedback.submit.performance.missingTitle":
    "परफ़ॉर्मेंस की समस्या का शीर्षक दर्ज करें",
  "feedback.submit.performance.screenshotHint":
    "आप लोडिंग, अटकी हुई प्रक्रिया या संसाधनों के इस्तेमाल के स्क्रीनशॉट जोड़ सकते हैं।",
  "feedback.submit.performance.sectionTitle": "क्या धीमा लग रहा है?",
  "feedback.submit.performance.supplementalDescription":
    "परफ़ॉर्मेंस रिपोर्ट में लॉग डिफ़ॉल्ट रूप से जुड़ते हैं। मॉड्यूल और मॉडल की जानकारी से पता लगाने में मदद मिलती है कि किस हिस्से में देर हो रही है।",
  "feedback.submit.performance.titleLabel":
    "परफ़ॉर्मेंस से जुड़ी समस्या का शीर्षक",
  "feedback.submit.performance.titlePlaceholder":
    "उदाहरण: टास्क सूची खुलने में देर लगती है",
  "feedback.submit.processing": "प्रोसेस हो रहा है...",
  "feedback.submit.removeScreenshot": "हटाएँ",
  "feedback.submit.screenshotLimit":
    "आप अधिकतम {count} स्क्रीनशॉट जोड़ सकते हैं",
  "feedback.submit.severity.label": "प्रभाव",
  "feedback.submit.simple.contactTitle": "संपर्क",
  "feedback.submit.simple.descriptionLabel": "विवरण",
  "feedback.submit.simple.descriptionPlaceholder":
    "बताएँ कि क्या समस्या आई, कहाँ आई, आपको क्या परिणाम चाहिए था या आप क्या सुधार चाहते हैं।",
  "feedback.submit.simple.descriptionTitle": "समस्या का विवरण",
  "feedback.submit.simple.footerHint":
    "बाद में “मेरा फ़ीडबैक” में प्रगति देखें।",
  "feedback.submit.simple.logsHint":
    "यह विकल्प डिफ़ॉल्ट रूप से चालू है। आप इसे बंद कर सकते हैं। चालू होने पर आज के डायग्नोस्टिक लॉग, CLI कॉन्फ़िगरेशन का सुरक्षित हिस्सा और आज की मॉडल कॉल के ट्रेस अपलोड होते हैं। डेटाबेस अपलोड नहीं होते। संवेदनशील जानकारी अपने आप हटाने के बाद भी कुछ व्यावसायिक जानकारी रह सकती है। सोच-समझकर चुनें।",
  "feedback.submit.simple.logsLabel": "डायग्नोस्टिक लॉग अपलोड करें",
  "feedback.submit.simple.logsTitle": "लॉग",
  "feedback.submit.simple.screenshotHint":
    "यहाँ इमेज पेस्ट करें, खींचकर छोड़ें या फ़ाइलें चुनें।",
  "feedback.submit.simple.screenshotPrivacyHint":
    "अपलोड करने से पहले जाँच लें कि इमेज में कोई निजी जानकारी तो नहीं है।",
  "feedback.submit.simple.screenshotTitle": "स्क्रीनशॉट",
  "feedback.submit.submit": "फ़ीडबैक भेजें",
  "feedback.submit.submitting": "भेजा जा रहा है...",
  "feedback.submit.supplemental.title": "अतिरिक्त जानकारी",
  "feedback.submit.template.bug.actual": "वास्तविक परिणाम / त्रुटि:",
  "feedback.submit.template.bug.expected": "अपेक्षित परिणाम:",
  "feedback.submit.template.bug.problem": "समस्या:",
  "feedback.submit.template.bug.steps": "स्टेप:",
  "feedback.submit.template.feature.currentPain": "मौजूदा दिक्कत:",
  "feedback.submit.template.feature.expected": "अपेक्षित सुविधा / इंटरैक्शन:",
  "feedback.submit.template.feature.scenario": "इस्तेमाल की स्थिति:",
  "feedback.submit.template.occurredAt": "समय: {timestamp}",
  "feedback.submit.template.occurredAtPrefix": "समय:",
  "feedback.submit.template.performance.action": "की गई कार्रवाई:",
  "feedback.submit.template.performance.delay": "कितनी देर लगी:",
  "feedback.submit.template.performance.reproducible":
    "क्या समस्या हर बार होती है:",
  "feedback.submit.template.proposedAt": "सुझाव देने का समय: {timestamp}",
  "feedback.submit.template.proposedAtPrefix": "सुझाव देने का समय:",
  "feedback.submit.template.section.copyErrorHeading":
    "Quin की त्रुटि की जानकारी",
  "feedback.submit.template.section.errorDetail": "त्रुटि का विवरण",
  "feedback.submit.template.section.errorHeading":
    "इस्तेमाल करते समय मुझे एक त्रुटि मिली। कृपया इसकी जाँच में मदद करें।",
  "feedback.submit.template.section.errorSummary": "त्रुटि का सारांश",
  "feedback.submit.template.section.errorSummaryLine":
    "त्रुटि का सारांश: {message}",
  "feedback.submit.template.section.errorTraceId": "TraceID: {traceId}",
  "feedback.submit.template.section.expectedResult": "अपेक्षित परिणाम",
  "feedback.submit.template.section.featureSource": "स्रोत",
  "feedback.submit.template.section.notProvided": "जानकारी नहीं दी गई",
  "feedback.submit.template.section.problem": "समस्या",
  "feedback.submit.template.section.remoteConnectFailed":
    "रिमोट कनेक्शन विफल रहा",
  "feedback.submit.template.section.remoteEnvironment":
    "जिस एनवायरनमेंट से मैंने कनेक्ट करने की कोशिश की",
  "feedback.submit.template.section.remoteHeading":
    "रिमोट कनेक्शन बनाते समय एक त्रुटि हुई। कृपया इसकी जाँच में मदद करें।",
  "feedback.submit.template.section.remoteLog":
    "कनेक्शन लॉग (पिछली 30 प्रविष्टियाँ)",
  "feedback.submit.template.section.remoteLogEmpty":
    "कोई कनेक्शन लॉग रिकॉर्ड नहीं हुआ",
  "feedback.submit.template.section.supplement": "कृपया विवरण दें:",
  "feedback.submit.template.section.taskFeedbackTitle":
    "टास्क पर फ़ीडबैक: {title}",
  "feedback.submit.template.section.taskHeading":
    "मुझे इस टास्क में एक समस्या आई। कृपया इसकी जाँच में मदद करें।",
  "feedback.submit.template.section.taskId": "टास्क ID: {id}",
  "feedback.submit.template.section.taskInfo": "टास्क की जानकारी",
  "feedback.submit.template.section.taskLogPath": "टास्क का लॉग: {path}",
  "feedback.submit.template.section.taskSessionPath": "टास्क का सेशन: {path}",
  "feedback.submit.template.section.taskTitle": "टास्क का शीर्षक: {title}",
  "feedback.submit.template.section.taskWorkspace": "वर्कस्पेस: {path}",
  "feedback.submit.template.section.whatDoing": "उस समय मेरा काम",
  "feedback.submit.template.usage.blockedStep": "जिस स्टेप पर काम अटका:",
  "feedback.submit.template.usage.help": "किस मदद की ज़रूरत है:",
  "feedback.submit.template.usage.task": "मौजूदा टास्क:",
  "feedback.submit.template.usage.tried": "आपने क्या आज़माया:",
  "feedback.submit.type.hint":
    "प्रकार बदलने पर नीचे विवरण लिखने के निर्देश बदल जाते हैं",
  "feedback.submit.type.label": "फ़ीडबैक का प्रकार",
  "feedback.submit.usage.descriptionLabel": "जिस स्टेप पर आप अटके हैं",
  "feedback.submit.usage.descriptionPlaceholder":
    "बताएँ कि आप क्या करना चाहते हैं, किस स्टेप पर अटके हैं और स्क्रीन पर क्या संदेश दिखा। आप हमसे किस तरह की जानकारी या मार्गदर्शन चाहते हैं?",
  "feedback.submit.usage.helper.1": "मौजूदा टास्क",
  "feedback.submit.usage.helper.2": "जिस स्टेप पर आप अटके हैं",
  "feedback.submit.usage.helper.3": "आपने क्या आज़माया",
  "feedback.submit.usage.helper.4": "किस मदद की ज़रूरत है",
  "feedback.submit.usage.missingDescription": "कृपया बताएँ कि आप कहाँ अटके हैं",
  "feedback.submit.usage.missingTitle": "कृपया सवाल का शीर्षक दर्ज करें",
  "feedback.submit.usage.screenshotHint":
    "आप उस स्क्रीन का स्क्रीनशॉट पेस्ट कर सकते हैं जहाँ आप अटके हैं।",
  "feedback.submit.usage.sectionTitle": "आप कहाँ अटके हैं?",
  "feedback.submit.usage.supplementalDescription":
    "मॉड्यूल और मॉडल की जानकारी से हमें दस्तावेज़ों, मार्गदर्शन या डिफ़ॉल्ट कॉन्फ़िगरेशन से जुड़ी समस्याएँ पहचानने में मदद मिलती है।",
  "feedback.submit.usage.titleLabel": "सवाल का शीर्षक",
  "feedback.submit.usage.titlePlaceholder":
    "उदाहरण: रिमोट कनेक्शन कैसे कॉन्फ़िगर करूँ?",
  "feedback.supplement.addAttachment": "अटैचमेंट जोड़ें",
  "feedback.supplement.attachment": "अटैचमेंट",
  "feedback.supplement.attachmentHint":
    "आप स्क्रीनशॉट पेस्ट कर सकते हैं या लोकल फ़ाइलें जोड़ सकते हैं। हर अटैचमेंट का आकार 100 MB से कम होना चाहिए।",
  "feedback.supplement.attachmentLimit":
    "आप अधिकतम {count} अटैचमेंट जोड़ सकते हैं",
  "feedback.supplement.attachmentTooLarge":
    "{name} का आकार 100 MB से ज़्यादा है। इसे अभी अपलोड नहीं किया जा सकता।",
  "feedback.supplement.continueDescription":
    "प्रक्रिया देखते समय आप समस्या दोहराने के स्टेप, स्क्रीनशॉट के बारे में नोट, लॉग के अंश या नए सुराग जोड़ सकते हैं।",
  "feedback.supplement.continueTitle": "और जानकारी जोड़ें",
  "feedback.supplement.description":
    "यहाँ समस्या दोहराने के स्टेप, स्क्रीनशॉट के बारे में नोट, लॉग के अंश या अन्य सुराग जोड़ें।",
  "feedback.supplement.placeholder":
    "और जानकारी जोड़ें, स्क्रीनशॉट पेस्ट करें या लोकल फ़ाइल जोड़ें...",
  "feedback.supplement.removeAttachment": "{name} हटाएँ",
  "feedback.supplement.send": "अपडेट भेजें",
  "feedback.supplement.sending": "भेजा जा रहा है...",
  "feedback.supplement.title": "अतिरिक्त जानकारी",
  "feedback.supplement.uploadedAttachments": "अटैचमेंट: {names}",
  "feedback.tickets.backToList": "सूची पर लौटें",
  "feedback.tickets.column.description": "समस्या का विवरण",
  "feedback.tickets.column.id": "ID",
  "feedback.tickets.column.status": "स्थिति",
  "feedback.tickets.empty.action": "फ़ीडबैक भेजें",
  "feedback.tickets.empty.description":
    "जब भी कोई समस्या आए, हमें लिखें। हम यहाँ उसकी प्रगति अपडेट करेंगे।",
  "feedback.tickets.empty.title": "अभी तक कोई फ़ीडबैक नहीं है",
  "feedback.tickets.group.earlier": "इससे पहले",
  "feedback.tickets.group.last24h": "पिछले 24 घंटे",
  "feedback.tickets.group.last7d": "पिछले 7 दिन",
  "feedback.tickets.issuePrefix": "समस्या #",
  "feedback.tickets.newFeedback": "नया फ़ीडबैक",
  "feedback.tickets.placeholder.description":
    "हमारी टीम के जवाब यहाँ दिखेंगे। आप विवरण में समस्या दोहराने के स्टेप, स्क्रीनशॉट या लॉग भी जोड़ सकते हैं।",
  "feedback.tickets.placeholder.title": "विवरण देखने के लिए फ़ीडबैक चुनें",
  "feedback.time.daysAgo": "{count} दिन पहले",
  "feedback.time.hoursAgo": "{count} घंटे पहले",
  "feedback.time.justNow": "अभी-अभी",
  "feedback.time.minutesAgo": "{count} मिनट पहले",
  "feedback.time.submittedAt": "{time} सबमिट किया गया",
  "feedback.timeline.assignedToDev": "डेवलपमेंट टीम को सौंपा गया",
  "feedback.timeline.duration": "{time} लगे",
  "feedback.timeline.empty":
    "अभी तक कोई गतिविधि नहीं हुई। काम आगे बढ़ने पर हम आपको यहाँ बताएँगे।",
  "feedback.timeline.event.agentSubmitted":
    "{name} ने एजेंट के ज़रिए फ़ीडबैक भेजा",
  "feedback.timeline.event.conclusion": "निष्कर्ष जोड़ा गया",
  "feedback.timeline.event.fullLogUploaded":
    "पूरे लॉग अपलोड हो गए और फ़ीडबैक सबमिट हो गया",
  "feedback.timeline.event.markedStatus":
    "{status} के रूप में चिह्नित किया गया: {message}",
  "feedback.timeline.event.progressUpdated": "प्रगति अपडेट की गई",
  "feedback.timeline.event.progressUpdatedWithMessage":
    "प्रगति अपडेट की गई: {message}",
  "feedback.timeline.event.progressUpdatedWithStatus":
    "प्रगति अपडेट की गई (नई स्थिति: {status}): {message}",
  "feedback.timeline.event.statusChanged": "स्थिति बदलकर {status} हो गई",
  "feedback.timeline.event.submitted": "फ़ीडबैक सबमिट किया गया",
  "feedback.timeline.latestUpdate": "{time} अपडेट किया गया",
  "feedback.timeline.officialReply": "टीम का जवाब",
  "feedback.timeline.stepCount": "{count} स्टेप",
  "feedback.timeline.syncWhenUpdated": "अपडेट यहाँ सिंक होंगे",
  "feedback.timeline.yourSupplement": "आपने जानकारी जोड़ी",
  "feedback.title.fallback": "यूज़र फ़ीडबैक",
  "feedback.type.bug.description": "त्रुटियाँ, क्रैश या अनपेक्षित व्यवहार",
  "feedback.type.bug.label": "बग",
  "feedback.type.feature.description": "नई सुविधाएँ या UX में सुधार",
  "feedback.type.feature.label": "सुझाव",
  "feedback.type.performance.description":
    "अटकना, धीमी प्रतिक्रिया या संसाधनों से जुड़ी समस्याएँ",
  "feedback.type.performance.label": "धीमी परफ़ॉर्मेंस",
  "feedback.type.usage.description": "स्टेप या कॉन्फ़िगरेशन स्पष्ट नहीं हैं",
  "feedback.type.usage.label": "इस्तेमाल में मदद",
  "fileActions.copyAbsolutePath": "एब्सोल्यूट पाथ कॉपी करें",
  "fileActions.copyRelativePath": "रिलेटिव पाथ कॉपी करें",
  "fileActions.defaultApp": "डिफ़ॉल्ट",
  "fileActions.downloadStarted": "डाउनलोड शुरू हो गया",
  "fileActions.moreOpenWith": "और ऐप्स",
  "fileActions.openInApplication": "{application} में खोलें",
  "fileActions.saveAs": "इस रूप में सहेजें…",
  "fileActions.saveAsFailed":
    "यह फ़ाइल सहेजी नहीं जा सकी। स्रोत से कनेक्शन जाँचें और फिर कोशिश करें।",
  "fileActions.saveAsTooLarge":
    "यहाँ 50 MiB से बड़ी फ़ाइलें सहेजी नहीं जा सकतीं।",
  "fileActions.saveAsUnavailable":
    "यहाँ फ़ाइलें सहेजने की सुविधा उपलब्ध नहीं है",
  "fileActions.saved": "सहेज लिया गया",
  "fileActions.scrollMoreApps": "और ऐप्स देखने के लिए स्क्रॉल करें",
  "fileManager.empty": "नेविगेशन से कोई फ़ाइल चुनें",
  "fileManager.title": "फ़ाइलें",
  "fileTree.error": "लोड नहीं हो सका",
  "fileTree.loading": "लोड हो रहा है...",
  "forceUpdate.action.check": "अपडेट की जाँच करें और डाउनलोड करें",
  "forceUpdate.action.reload": "पेज रीलोड करें",
  "forceUpdate.action.restart": "अपडेट इंस्टॉल करने के लिए रीस्टार्ट करें",
  "forceUpdate.currentVersion": "मौजूदा वर्शन",
  "forceUpdate.description":
    "आपका मौजूदा वर्शन v{currentVersion} न्यूनतम समर्थित वर्शन v{minimalVersion} से पुराना है। इस क्लाइंट का इस्तेमाल जारी रखने के लिए पहले अपडेट करें।",
  "forceUpdate.minimalVersion": "न्यूनतम वर्शन",
  "forceUpdate.title": "जारी रखने के लिए Quin अपडेट करें",
  "forms.labels.color": "रंग",
  "forms.labels.description": "विवरण",
  "forms.labels.name": "नाम",
  "forms.labels.systemPrompt": "सिस्टम प्रॉम्प्ट",
  "forms.placeholders.agentDescription": "सबएजेंट का विवरण दर्ज करें",
  "forms.placeholders.agentName": "सबएजेंट का नाम दर्ज करें",
  "forms.placeholders.agentSystemPrompt": "सिस्टम प्रॉम्प्ट दर्ज करें",
  "forms.validation.agentDescriptionHint":
    "सबएजेंट का उद्देश्य संक्षेप में बताएँ",
  "forms.validation.agentNameHint":
    "केवल अंग्रेज़ी अक्षर, अंक और हाइफ़न (-), 3–50 वर्ण",
  "forms.validation.agentSystemPromptHint":
    "तय करें कि सबएजेंट कैसे काम करेगा और क्या कर सकेगा",
  "forms.validation.descriptionRequired": "विवरण ज़रूरी है",
  "forms.validation.fileExists": "फ़ाइल {fileName} पहले से मौजूद है",
  "forms.validation.nameMaxLength": "नाम में अधिकतम {max} वर्ण हो सकते हैं",
  "forms.validation.nameMinLength": "नाम में कम से कम {min} वर्ण होने चाहिए",
  "forms.validation.namePattern":
    "नाम में केवल अक्षर, अंक और हाइफ़न हो सकते हैं",
  "forms.validation.nameRequired": "नाम ज़रूरी है",
  "forms.validation.systemPromptRequired": "सिस्टम प्रॉम्प्ट ज़रूरी है",
  "genUi.cancel": "रद्द करें",
  "genUi.collapse": "समेटें",
  "genUi.confirm": "इंटरैक्टिव व्यू एक संदेश भेजना चाहता है",
  "genUi.copyImage": "इमेज कॉपी करें",
  "genUi.desktopOnly": "यह इंटरैक्टिव व्यू डेस्कटॉप ऐप में खोलें",
  "genUi.expand": "बड़ा करें",
  "genUi.expanded": "बड़े व्यू में दिख रहा है",
  "genUi.failed": "इंटरैक्टिव व्यू लोड नहीं हो सका",
  "genUi.from": "इंटरैक्टिव व्यू {name} से",
  "genUi.incomplete": "यह जवाब अधूरा रह गया। इंटरैक्टिव व्यू लोड नहीं हुआ।",
  "genUi.invalid": "इंटरैक्टिव व्यू का संदर्भ अमान्य है",
  "genUi.loading": "लोड हो रहा है...",
  "genUi.offline":
    "वर्कस्पेस ऑफ़लाइन है। फिर से कनेक्ट करें और दोबारा कोशिश करें",
  "genUi.original": "मूल डिज़ाइन का प्रीव्यू देखें",
  "genUi.reset": "रीसेट करें",
  "genUi.retry": "दोबारा कोशिश करें",
  "genUi.send": "भेजें",
  "genUi.submit": "डिज़ाइन में किए गए बदलाव सबमिट करें",
  "genUi.title": "इंटरैक्टिव व्यू",
  "genUi.tweak": "डिज़ाइन बदलें",
  "genUi.waiting": "जवाब तैयार होने पर इंटरैक्टिव व्यू दिखेगा",
  "workspace.context.commitPush": "कमिट और पुश",
  "git.help.open": "विवरण दिखाएँ",
  "git.branchComparison.truncated":
    "बहुत अधिक फ़ाइलें बदली गईं। केवल {shown} फ़ाइलें दिखाई जा रही हैं।",
  "git.branchComparison.truncatedHelp.title":
    "केवल कुछ फ़ाइलें ही क्यों दिख रही हैं",
  "git.branchComparison.truncatedHelp.body":
    "वर्तमान ब्रांच और उसके upstream में बहुत अधिक फ़ाइलें भिन्न हैं। पैनल को तेज़ रखने के लिए {limit} के बाद Git आउटपुट नहीं पढ़ा जाता, इसलिए बाकी फ़ाइलें नहीं दिखतीं।",
  "git.branchComparison.truncatedHelp.hint":
    "अगर upstream ब्रांच गलत है तो ट्रैकिंग ब्रांच बदलकर रीफ़्रेश करें। टर्मिनल में git diff --stat चलाकर सभी बदलाव देख सकते हैं।",
  "git.branchComparison.help.shownLabel": "दिखाई गई",
  "git.branchComparison.help.shownOfTotal": "{shown} / {total} फ़ाइलें",
  "git.branchComparison.help.shownOnly": "{shown} फ़ाइलें",
  "git.branchComparison.help.compareLabel": "तुलना",
  "git.branchComparison.noCommonHistory.title":
    "upstream ब्रांच से तुलना नहीं हो सकती",
  "git.branchComparison.noCommonHistory.description":
    "वर्तमान ब्रांच का {upstream} के साथ कोई साझा कमिट इतिहास नहीं है।",
  "git.branchComparison.noCommonHistory.helpTitle": "तुलना क्यों संभव नहीं",
  "git.branchComparison.noCommonHistory.reasonWrongUpstream":
    "ब्रांच गलत upstream को ट्रैक कर रही है",
  "git.branchComparison.noCommonHistory.reasonForcePush":
    "upstream को भिन्न इतिहास के साथ force-push किया गया",
  "git.branchComparison.noCommonHistory.reasonShallow":
    "shallow clone (--depth) में साझा कमिट नहीं होता",
  "git.branchComparison.noCommonHistory.helpHint":
    "ट्रैकिंग ब्रांच बदलकर रीफ़्रेश करें। बिना स्टेज और स्टेज किए बदलाव प्रभावित नहीं होंगे।",
  "git.action.commit": "कमिट करें",
  "git.action.discard": "बदलाव हटाएँ",
  "git.action.hideTree": "फ़ाइल ट्री छिपाएँ",
  "git.action.refresh": "रीफ़्रेश करें",
  "git.action.showTree": "फ़ाइल ट्री दिखाएँ",
  "git.action.stage": "स्टेज करें",
  "git.action.unstage": "अनस्टेज करें",
  "git.actionMenu.commitDialog.action.commit": "कमिट करें",
  "git.actionMenu.commitDialog.action.commitAndPush": "कमिट और पुश करें",
  "git.actionMenu.commitDialog.changesLabel": "बदलाव",
  "git.actionMenu.commitDialog.changesValue": "{count} फ़ाइलें",
  "git.actionMenu.commitDialog.confirm": "कमिट करें",
  "git.actionMenu.commitDialog.currentBranchLabel": "मौजूदा ब्रांच",
  "git.actionMenu.commitDialog.description":
    "वर्कस्पेस के मौजूदा बदलाव जिन्हें अभी कमिट नहीं किया गया है, एक कमिट के रूप में सहेजें।",
  "git.actionMenu.commitDialog.error.generateFailed":
    "कमिट संदेश जनरेट नहीं हो सका। फिर कोशिश करें या खुद संदेश दर्ज करें।",
  "git.actionMenu.commitDialog.error.messageRequired":
    "कमिट करने से पहले कमिट संदेश दर्ज या जनरेट करें।",
  "git.actionMenu.commitDialog.error.noChanges":
    "कमिट करने के लिए कोई बदलाव उपलब्ध नहीं है।",
  "git.actionMenu.commitDialog.error.pushAfterCommitFailed":
    "कमिट हो गया, लेकिन पुश विफल रहा: {error}",
  "git.actionMenu.commitDialog.error.requestFailed": "कमिट विफल रहा: {error}",
  "git.actionMenu.commitDialog.generate": "संदेश जनरेट करें",
  "git.actionMenu.commitDialog.identityMissing":
    "Git कमिट के लिए अभी कोई पहचान उपलब्ध नहीं है। पहले user.name और user.email सेट करें।",
  "git.actionMenu.commitDialog.includeUnstaged":
    "बिना स्टेज किए बदलाव शामिल करें",
  "git.actionMenu.commitDialog.messageHelper":
    "“संदेश जनरेट करें” चुनने पर कमिट से पहले संदेश भर जाता है।",
  "git.actionMenu.commitDialog.messageLabel": "कमिट संदेश",
  "git.actionMenu.commitDialog.messagePlaceholder":
    "कमिट संदेश (अपने आप जनरेट करने के लिए खाली छोड़ें)",
  "git.actionMenu.commitDialog.regenerate": "फिर से जनरेट करें",
  "git.actionMenu.commitDialog.title": "बदलाव कमिट करें",
  "git.actionMenu.commitDialog.toast.commitAndPushSuccess":
    "मौजूदा बदलाव कमिट और पुश हो गए",
  "git.actionMenu.commitDialog.toast.success": "मौजूदा बदलाव कमिट हो गए",
  "git.actionMenu.push": "पुश करें",
  "git.actionMenu.pushDialog.aheadBehindLabel": "सिंक की स्थिति",
  "git.actionMenu.pushDialog.aheadBehindValue": "{ahead} आगे / {behind} पीछे",
  "git.actionMenu.pushDialog.confirm": "पुश करें",
  "git.actionMenu.pushDialog.currentBranchLabel": "ब्रांच",
  "git.actionMenu.pushDialog.description.tracked":
    "मौजूदा ब्रांच के नवीनतम कमिट रिमोट ब्रांच पर पुश करें।",
  "git.actionMenu.pushDialog.description.untracked":
    "पहले पुश पर मौजूदा ब्रांच रिमोट पर प्रकाशित होगी और उसका अपस्ट्रीम सेट हो जाएगा।",
  "git.actionMenu.pushDialog.error.copy": "त्रुटि कॉपी करें",
  "git.actionMenu.pushDialog.error.copy.copied": "कॉपी हो गया",
  "git.actionMenu.pushDialog.error.copyFailed":
    "त्रुटि का विवरण कॉपी नहीं हो सका: {error}",
  "git.actionMenu.pushDialog.error.detailsLabel": "त्रुटि का विवरण",
  "git.actionMenu.pushDialog.error.requestFailed": "पुश विफल रहा: {error}",
  "git.actionMenu.pushDialog.error.summary":
    "पुश विफल रहा। नीचे त्रुटि का विवरण देखें।",
  "git.actionMenu.pushDialog.pushLabel": "अगला स्टेप",
  "git.actionMenu.pushDialog.pushValue": "पुश करें",
  "git.actionMenu.pushDialog.title": "बदलाव पुश करें",
  "git.actionMenu.pushDialog.toast.success": "{target} पर पुश हो गया",
  "git.actionMenu.pushDialog.upToDate":
    "मौजूदा ब्रांच पर पुश करने के लिए कोई कमिट नहीं है।",
  "git.actionMenu.pushDialog.upstreamLabel": "रिमोट ब्रांच",
  "git.actionMenu.pushDialog.upstreamPending":
    "पहले पुश पर मौजूदा ब्रांच के लिए अपस्ट्रीम ब्रांच अपने आप बन जाएगी।",
  "git.actionMenu.trigger": "कमिट या पुश करें",
  "git.actionMenu.trigger.ariaLabel": "कमिट या पुश करें",
  "git.branchSwitcher.blockedDialog.description.tracked":
    "चेकआउट करने पर इन फ़ाइलों में आपके बदलाव ओवरराइट हो जाएँगे:",
  "git.branchSwitcher.blockedDialog.description.untracked":
    "चेकआउट करने पर ये अनट्रैक्ड फ़ाइलें ओवरराइट हो जाएँगी:",
  "git.branchSwitcher.blockedDialog.filesLabel": "प्रभावित फ़ाइलें",
  "git.branchSwitcher.blockedDialog.helper":
    "पहले मौजूदा बदलाव कमिट करें, फिर ब्रांच बदलें।",
  "git.branchSwitcher.blockedDialog.submitAction":
    "कमिट करें और ब्रांच बदलें...",
  "git.branchSwitcher.blockedDialog.title":
    "ब्रांच बदलने के लिए बदलाव कमिट करें",
  "git.branchSwitcher.commitDialog.changesLabel": "बदलाव",
  "git.branchSwitcher.commitDialog.changesValue": "{count} फ़ाइलें",
  "git.branchSwitcher.commitDialog.confirm": "कमिट करें और ब्रांच बदलें",
  "git.branchSwitcher.commitDialog.currentBranchLabel": "मौजूदा ब्रांच",
  "git.branchSwitcher.commitDialog.description":
    "कमिट पूरा होने के बाद {branchName} पर जाने की प्रक्रिया अपने आप जारी रहेगी।",
  "git.branchSwitcher.commitDialog.error.requestFailed":
    "कमिट विफल रहा: {error}",
  "git.branchSwitcher.commitDialog.identityMissing":
    "Git कमिट के लिए अभी कोई पहचान उपलब्ध नहीं है। पहले user.name और user.email सेट करें।",
  "git.branchSwitcher.commitDialog.messageHelper":
    "डिफ़ॉल्ट रूप से मौजूदा वर्कस्पेस के सभी बदलाव कमिट होंगे जिन्हें अभी कमिट नहीं किया गया है।",
  "git.branchSwitcher.commitDialog.messageLabel": "कमिट संदेश",
  "git.branchSwitcher.commitDialog.messagePlaceholder":
    "कमिट संदेश अपने आप जनरेट करने के लिए खाली छोड़ें",
  "git.branchSwitcher.commitDialog.targetBranchLabel": "टारगेट ब्रांच",
  "git.branchSwitcher.commitDialog.title": "बदलाव कमिट करें",
  "git.branchSwitcher.createAction": "नई ब्रांच बनाएँ और उस पर जाएँ...",
  "git.branchSwitcher.createDialog.confirm": "ब्रांच बनाएँ और उस पर जाएँ",
  "git.branchSwitcher.createDialog.description":
    "मौजूदा HEAD से नई लोकल ब्रांच बनाएँ और बनते ही उस पर जाएँ।",
  "git.branchSwitcher.createDialog.helper":
    "नई ब्रांच बनाकर उस पर जाने की सुविधा केवल मौजूदा HEAD से उपलब्ध है।",
  "git.branchSwitcher.createDialog.nameLabel": "ब्रांच का नाम",
  "git.branchSwitcher.createDialog.placeholder":
    "उदाहरण के लिए, feature/git-branch-switcher",
  "git.branchSwitcher.createDialog.title": "नई ब्रांच बनाएँ और उस पर जाएँ",
  "git.branchSwitcher.currentDirty": "बिना कमिट किए बदलाव: {count} फ़ाइलें",
  "git.branchSwitcher.empty": "कोई मेल खाती ब्रांच नहीं मिली",
  "git.branchSwitcher.error.branchAlreadyExists":
    "यह ब्रांच पहले से मौजूद है। दूसरा नाम चुनें।",
  "git.branchSwitcher.error.branchInOtherWorktree":
    "यह ब्रांच पहले से दूसरे worktree में चेकआउट की गई है।",
  "git.branchSwitcher.error.conflictsPresent":
    "रिपॉज़िटरी में अभी कुछ कॉन्फ़्लिक्ट अनसुलझे हैं। ब्रांच बदलने से पहले उन्हें सुलझाएँ।",
  "git.branchSwitcher.error.invalidBranchName":
    "ब्रांच का नाम अमान्य है। दूसरा नाम दर्ज करें।",
  "git.branchSwitcher.error.moreFiles": " और {count} अन्य फ़ाइलें",
  "git.branchSwitcher.error.operationInProgress":
    "Git की एक और कार्रवाई अभी चल रही है। ब्रांच बदलने से पहले उसे पूरा करें।",
  "git.branchSwitcher.error.requestFailed":
    "ब्रांच की कार्रवाई विफल रही: {error}",
  "git.branchSwitcher.error.targetBranchNotFound":
    "टारगेट ब्रांच अभी लोकल रिपॉज़िटरी में मौजूद नहीं है।",
  "git.branchSwitcher.error.trackedOverwrite":
    "ब्रांच बदलना रोक दिया गया क्योंकि ये ट्रैक की गई फ़ाइलें ओवरराइट हो जातीं: {paths}{extraPaths}।",
  "git.branchSwitcher.error.unknown":
    "ब्रांच नहीं बदली जा सकी। कृपया फिर कोशिश करें।",
  "git.branchSwitcher.error.untrackedOverwrite":
    "ब्रांच बदलना रोक दिया गया क्योंकि ये अनट्रैक्ड फ़ाइलें ओवरराइट हो जातीं: {paths}{extraPaths}।",
  "git.branchSwitcher.label": "ब्रांच",
  "git.branchSwitcher.searchPlaceholder": "ब्रांच खोजें",
  "git.branchSwitcher.section.branches": "ब्रांचें",
  "git.branchSwitcher.toast.createSuccess":
    "{branchName} ब्रांच बन गई है और अब आप उस पर हैं",
  "git.branchSwitcher.toast.switchSuccess": "अब {branchName} ब्रांच पर हैं",
  "git.branchSwitcher.trigger.ariaLabel": "Git ब्रांच बदलें",
  "git.changeContext.revealInFileManager": "फ़ाइल मैनेजर में खोलें",
  "git.changeContext.revealInFileTree": "फ़ाइल ट्री में दिखाएँ",
  "git.close": "Git पैनल बंद करें",
  "git.commit.enterMessage": "कमिट संदेश दर्ज करें।",
  "git.commit.identityMissing":
    "user.name और user.email के वास्तविक मान पढ़ने की सुविधा अभी जुड़ी नहीं है, इसलिए फ़िलहाल कमिट बटन निष्क्रिय है।",
  "git.commit.identityTitle": "कमिट की पहचान",
  "git.commit.noStagedChanges":
    "अभी कोई बदलाव स्टेज नहीं किया गया है। पहले बाईं ओर फ़ाइलें चुनें और उन्हें स्टेज करें।",
  "git.commit.placeholder":
    "कमिट संदेश दर्ज करें (फ़िलहाल यह केवल UI प्लेसहोल्डर है, वास्तविक git commit अभी नहीं चलेगा)",
  "git.commit.ready":
    "फ़्रंटएंड जाँच सफल रही। सर्विस लेयर जुड़ने के बाद वास्तविक कमिट हो सकेगा।",
  "git.diff.binaryTitle": "बाइनरी Diff का प्रीव्यू उपलब्ध नहीं है",
  "git.diff.selectFile": "Diff का प्रीव्यू देखने के लिए फ़ाइल चुनें",
  "git.diff.selectFileDescription":
    "बाईं ओर स्रोत बदलें, डायरेक्टरी खोलें और फ़ाइल चुनें। उसका Diff प्रीव्यू यहाँ दिखेगा।",
  "git.diff.title": "Diff प्रीव्यू",
  "git.diff.truncatedTitle": "Diff का कुछ हिस्सा काट दिया गया है",
  "git.diff.unavailableDescription":
    "प्लेसहोल्डर डेटा में अभी सिर्फ़ सारांश है। वास्तविक सेवा जुड़ने के बाद पूरे नतीजे दिखेंगे।",
  "git.diff.unavailableTitle": "यह Diff अभी उपलब्ध नहीं है",
  "git.empty.description":
    "दूसरे स्रोत पर जाएँ या समीक्षा के लिए इस वर्कस्पेस में नए Git बदलाव आने तक प्रतीक्षा करें।",
  "git.empty.gitUnavailableDescription":
    "पहले Git इंस्टॉल करें या सुनिश्चित करें कि मौजूदा रनटाइम एनवायरनमेंट में git कमांड चल सकती है।",
  "git.empty.gitUnavailableTitle": "इस एनवायरनमेंट में Git उपलब्ध नहीं है",
  "git.empty.lastTurnDescription":
    "एजेंट के फ़ाइलें लिखने के बाद, इस व्यू में समीक्षा के लिए टास्क का मौजूदा स्नैपशॉट केवल पढ़ने के मोड में दिखेगा।",
  "git.empty.lastTurnTitle":
    "मौजूदा टास्क के पिछले टर्न में फ़ाइलों में अभी तक कोई बदलाव नहीं हुआ है",
  "git.empty.notRepositoryDescription":
    "किसी Git रिपॉज़िटरी की डायरेक्टरी खोलें। इस पैनल में मौजूदा वर्कस्पेस के बदलाव दिखेंगे।",
  "git.empty.notRepositoryTitle":
    "यह वर्कस्पेस किसी Git रिपॉज़िटरी में नहीं है",
  "git.empty.title": "इस स्रोत में कोई बदलाव उपलब्ध नहीं है",
  "git.error.description": "Git से त्रुटि मिली: {message}",
  "git.error.title": "Git बदलाव लोड नहीं हो सके",
  "git.head.detached": "Detached HEAD",
  "git.kind.added": "जोड़ी गई",
  "git.kind.conflicted": "कॉन्फ़्लिक्ट है",
  "git.kind.deleted": "हटाई गई",
  "git.kind.modified": "बदली गई",
  "git.kind.renamed": "नाम बदला गया",
  "git.loading.description":
    "मौजूदा वर्कस्पेस की Git स्थिति और बदली हुई फ़ाइलें पढ़ी जा रही हैं...",
  "git.managedWorktree.created.title": "worktree बन गया",
  "git.managedWorktree.creation.continueLocal": "worktree का इस्तेमाल न करें",
  "git.managedWorktree.creation.creating": "worktree बन रहा है",
  "git.managedWorktree.creation.dismiss": "बंद करें",
  "git.managedWorktree.creation.failed": "worktree का सेटअप विफल रहा",
  "git.managedWorktree.creation.forkTitle": "नए worktree में फ़ोर्क करें",
  "git.managedWorktree.creation.hideOutput": "आउटपुट छिपाएँ",
  "git.managedWorktree.creation.retry": "फिर कोशिश करें",
  "git.managedWorktree.creation.initialize": "खाली कमिट बनाकर जारी रखें",
  "git.managedWorktree.creation.showOutput": "आउटपुट दिखाएँ",
  "git.managedWorktree.creation.sidebarRow": "worktree बन रहा है...",
  "git.managedWorktree.creation.startingSession": "टास्क शुरू हो रहा है",
  "git.managedWorktree.dialog.archived": "संग्रहित",
  "git.managedWorktree.dialog.confirm.directory":
    "इससे वर्कट्री फ़ोल्डर हट जाता है।",
  "git.managedWorktree.dialog.confirm.discardChanges":
    "इस वर्कट्री में बिना कमिट किए बदलाव हैं। वे खो जाएंगे।",
  "git.managedWorktree.dialog.confirm.ignored":
    "अनदेखे की गई फ़ाइलें (निर्भरताएँ, बिल्ड आउटपुट) भी हट जाती हैं।",
  "git.managedWorktree.dialog.confirm.tasks":
    "इसे उपयोग करने वाले कार्य बने रहते हैं पर केवल-पठन हो जाते हैं।",
  "git.managedWorktree.dialog.confirm.title": "वर्कट्री {name} हटाएँ?",
  "git.managedWorktree.dialog.delete": "वर्कट्री हटाएँ",
  "git.managedWorktree.dialog.description":
    "{project} के लिए Quin Work द्वारा प्रबंधित वर्कट्री",
  "git.managedWorktree.dialog.detached": "अलग · {sha}",
  "git.managedWorktree.dialog.dirty": "संशोधित",
  "git.managedWorktree.dialog.empty": "अभी कोई वर्कट्री नहीं",
  "git.managedWorktree.dialog.error.creating": "यह वर्कट्री अभी बन रही है",
  "git.managedWorktree.dialog.error.dirty":
    "वर्कट्री में बिना कमिट किए बदलाव हैं",
  "git.managedWorktree.dialog.error.generic": "वर्कट्री हटाई नहीं जा सकी",
  "git.managedWorktree.dialog.error.removing": "यह वर्कट्री हट रही है",
  "git.managedWorktree.dialog.error.running": "एक कार्य चल रहा है",
  "git.managedWorktree.dialog.error.sessionClose":
    "इस वर्कट्री का उपयोग करने वाले कार्य अनलोड नहीं हो सके। वर्कट्री रखी गई।",
  "git.managedWorktree.dialog.error.tasks":
    "एक कार्य इस वर्कट्री का उपयोग कर रहा है",
  "git.managedWorktree.dialog.error.terminal":
    "पहले उस फ़ोल्डर में चल रहे टर्मिनल बंद करें",
  "git.managedWorktree.dialog.loadFailed": "वर्कट्री लोड नहीं हो सकीं",
  "git.managedWorktree.dialog.missing": "फ़ोल्डर अनुपस्थित",
  "git.managedWorktree.dialog.noTasks": "कोई कार्य नहीं",
  "git.managedWorktree.dialog.openInEditorFailed": "{editor} में खोल नहीं सके",
  "git.managedWorktree.dialog.openTask": "कार्य खोलें",
  "git.managedWorktree.dialog.prune": "रिकॉर्ड हटाएँ",
  "git.managedWorktree.dialog.pruneFailed": "रिकॉर्ड हटाया नहीं जा सका",
  "git.managedWorktree.dialog.title": "वर्कट्री",
  "git.managedWorktree.dialog.untitledTask": "बिना नाम का कार्य",
  "git.managedWorktree.error.bucket-exhausted":
    "worktree के लिए फ़ोल्डर आवंटित नहीं हो पाया",
  "git.managedWorktree.error.carry-failed":
    "कमिट न किए गए बदलाव नए worktree में नहीं लाए जा सके",
  "git.managedWorktree.error.command-unconfirmed":
    "पुष्टि नहीं हो पाई कि टास्क शुरू हुआ या नहीं। कुछ भी नहीं हटाया गया। बाद में फिर कोशिश करें।",
  "git.managedWorktree.error.copy-failed":
    ".worktreeinclude में सूचीबद्ध फ़ाइलें कॉपी नहीं हो पाईं",
  "git.managedWorktree.error.generic": "worktree की कार्रवाई विफल रही",
  "git.managedWorktree.error.git-failed": "Git की कार्रवाई विफल रही",
  "git.managedWorktree.error.invalid-start-ref":
    "चुना गया शुरुआती बिंदु मौजूद नहीं है",
  "git.managedWorktree.error.local-only":
    "वर्कट्री केवल स्थानीय प्रोजेक्ट के लिए उपलब्ध हैं",
  "git.managedWorktree.error.not-managed":
    "यह फ़ोल्डर Quin के प्रबंधन वाला worktree नहीं है",
  "git.managedWorktree.error.not-repository":
    "प्रोजेक्ट फ़ोल्डर Git रिपॉज़िटरी नहीं है",
  "git.managedWorktree.error.removing":
    "यह worktree हटाया जा रहा है। बाद में फिर कोशिश करें।",
  "git.managedWorktree.error.session-close-failed":
    "इस worktree का इस्तेमाल कर रहे टास्क अनलोड नहीं हो पाए। worktree को बनाए रखा गया है।",
  "git.managedWorktree.error.session-failed":
    "worktree बन गया, लेकिन टास्क शुरू नहीं हो पाया",
  "git.managedWorktree.error.slash-unsupported":
    "worktree टास्क का पहला संदेश कमांड नहीं हो सकता",
  "git.managedWorktree.error.start-ref-missing-subdir":
    "चुने गए शुरुआती बिंदु में प्रोजेक्ट फ़ोल्डर नहीं है",
  "git.managedWorktree.error.task-immovable":
    "worktree के टास्क दूसरे प्रोजेक्ट में नहीं ले जाए जा सकते",
  "git.managedWorktree.error.unsupported-agent":
    "एजेंट का यह वर्शन worktree को सपोर्ट नहीं करता",
  "git.managedWorktree.error.worktree-dirty":
    "इस worktree में ऐसे बदलाव हैं जिन्हें कमिट नहीं किया गया है",
  "git.managedWorktree.error.worktree-in-use":
    "एक टास्क इस worktree का इस्तेमाल कर रहा है",
  "git.managedWorktree.name": "{repo} · {bucket}",
  "git.managedWorktree.manage.unsupportedDevice":
    "इस डिवाइस का Quin संस्करण worktree प्रबंधित नहीं कर सकता। पहले रिमोट सेवा अपडेट करें।",
  "git.managedWorktree.manage.summary.one": "{count} worktree · लगभग {size}",
  "git.managedWorktree.manage.summaryCount.one": "{count} worktree",
  "git.managedWorktree.manage.nav": "Worktrees",
  "git.managedWorktree.manage.summary": "{count} worktree · लगभग {size}",
  "git.managedWorktree.manage.summaryCount": "{count} worktree",
  "git.managedWorktree.manage.allProjects": "सभी प्रोजेक्ट",
  "git.managedWorktree.manage.projectFilter": "प्रोजेक्ट से फ़िल्टर करें",
  "git.managedWorktree.manage.unassigned": "कोई प्रोजेक्ट नहीं",
  "git.managedWorktree.manage.refresh": "रीफ़्रेश करें",
  "git.managedWorktree.manage.loadFailed": "worktree लोड नहीं हो सके",
  "git.managedWorktree.manage.empty": "अभी कोई worktree नहीं",
  "git.managedWorktree.manage.emptyFiltered":
    "इस प्रोजेक्ट में कोई worktree नहीं",
  "git.managedWorktree.manage.detached": "detached @ {sha}",
  "git.managedWorktree.manage.created": "{time} को बनाया",
  "git.managedWorktree.manage.modified": "{time} को बदला",
  "git.managedWorktree.manage.measuring": "गणना हो रही है…",
  "git.managedWorktree.manage.sizeEstimate":
    "फ़ाइल आकार से अनुमानित। हार्ड लिंक और copy-on-write फ़ाइलें दो बार गिनी जा सकती हैं।",
  "git.managedWorktree.manage.status.dirty": "बदला गया",
  "git.managedWorktree.manage.status.missing": "डायरेक्टरी नहीं है",
  "git.managedWorktree.manage.status.sourceMissing": "स्रोत रिपॉज़िटरी नहीं है",
  "git.managedWorktree.manage.status.removalLeftover": "हटाना अधूरा",
  "git.managedWorktree.manage.status.noTasks": "कोई टास्क नहीं",
  "git.managedWorktree.manage.status.creating": "बनाया जा रहा है",
  "git.managedWorktree.manage.status.removing": "हटाया जा रहा है",
  "git.managedWorktree.manage.status.removeFailed": "हटाना विफल",
  "git.managedWorktree.manage.openTask": "टास्क खोलें",
  "git.managedWorktree.manage.untitledTask": "बिना शीर्षक टास्क",
  "git.managedWorktree.manage.archived": "संग्रहीत",
  "git.managedWorktree.manage.more": "अधिक क्रियाएँ",
  "git.managedWorktree.manage.delete": "हटाएँ",
  "git.managedWorktree.manage.prune": "रिकॉर्ड हटाएँ",
  "git.managedWorktree.manage.pruneFailed": "रिकॉर्ड नहीं हटाया जा सका",
  "git.managedWorktree.manage.openInEditorFailed":
    "{editor} में नहीं खोला जा सका",
  "git.managedWorktree.manage.confirm.title": "worktree {name} हटाएँ?",
  "git.managedWorktree.manage.confirm.directory":
    "worktree की डायरेक्टरी हटा दी जाएगी।",
  "git.managedWorktree.manage.confirm.ignored":
    "निर्भरताएँ और बिल्ड आउटपुट जैसी अनदेखी फ़ाइलें भी हटा दी जाएंगी।",
  "git.managedWorktree.manage.confirm.tasks":
    "इसका उपयोग करने वाले टास्क रहेंगे, पर केवल-पढ़ने योग्य हो जाएँगे।",
  "git.managedWorktree.manage.confirm.discardChanges":
    "बिना कमिट किए बदलाव और अनट्रैक फ़ाइलें स्थायी रूप से हट जाएंगी। Quin उन्हें बहाल नहीं कर सकता।",
  "git.managedWorktree.manage.confirm.sourceMissing":
    "स्रोत रिपॉज़िटरी मौजूद नहीं है, इसलिए बिना कमिट किए बदलाव जाँचे नहीं जा सकते। इसे पूर्ववत नहीं किया जा सकता।",
  "git.managedWorktree.manage.confirm.removalLeftover":
    "पिछला हटाना पूरा नहीं हुआ था। बची हुई फ़ोल्डर हटा दी जाएगी।",
  "git.managedWorktree.manage.confirm.background":
    "हटाना पृष्ठभूमि में चलता है। आप काम करते रह सकते हैं।",
  "git.managedWorktree.manage.error.dirty":
    "worktree में बिना कमिट किए बदलाव हैं",
  "git.managedWorktree.manage.error.running": "एक टास्क चल रहा है",
  "git.managedWorktree.manage.error.terminal":
    "पहले इस डायरेक्टरी में चल रहे टर्मिनल बंद करें",
  "git.managedWorktree.manage.error.creating": "यह worktree अभी बन रहा है",
  "git.managedWorktree.manage.error.generic": "worktree हटाया नहीं जा सका",
  "git.managedWorktree.manage.error.tasks":
    "एक टास्क इस worktree का उपयोग कर रहा है",
  "git.managedWorktree.manage.error.removing": "यह worktree हटाया जा रहा है",
  "git.managedWorktree.manage.error.sessionClose":
    "इस worktree का उपयोग करने वाले टास्क अनलोड नहीं हो सके। worktree रखा गया है।",
  "git.managedWorktree.ref.currentHead": "मौजूदा HEAD ({ref})",
  "git.managedWorktree.ref.detached": "detached · {sha}",
  "git.managedWorktree.ref.localBranches": "लोकल ब्रांच",
  "git.managedWorktree.ref.note":
    "नया worktree चुनी गई ब्रांच से बनेगा। आपकी लोकल ब्रांच नहीं बदलेगी। जो बदलाव कमिट नहीं किए गए हैं, वे शामिल नहीं होंगे।",
  "git.managedWorktree.ref.remoteBranches": "रिमोट ब्रांच",
  "git.managedWorktree.ref.title": "नया worktree कहाँ से बनाएँ?",
  "git.managedWorktree.toggle.label": "worktree",
  "git.managedWorktree.toggle.tooltip":
    "नए worktree में रन करें: यह एक अलग कॉपी है जिसमें आप अपने लोकल चेकआउट के साथ-साथ काम कर सकते हैं",
  "git.readonly": "केवल पढ़ने के लिए",
  "git.section.branch": "ब्रांच की तुलना",
  "git.section.conflicted": "कॉन्फ़्लिक्ट वाले",
  "git.section.lastTurn": "पिछला टर्न",
  "git.section.staged": "स्टेज किए गए",
  "git.section.unstaged": "स्टेज नहीं किए गए",
  "git.section.untracked": "अनट्रैक्ड",
  "git.selection.count": "{count} चयनित",
  "git.selection.toggle": "{file} चुनें या उसका चयन हटाएँ",
  "git.source.branch": "ब्रांच के सभी बदलाव",
  "git.source.lastTurn": "पिछला टर्न",
  "git.source.lastTurnTurn": "टर्न {turn} में टास्क की फ़ाइलों का स्नैपशॉट",
  "git.source.staged": "स्टेज किए गए",
  "git.source.unstaged": "स्टेज नहीं किए गए",
  "git.source.workspaceScope":
    "डिफ़ॉल्ट रूप से सिर्फ़ मौजूदा वर्कस्पेस के दायरे में हुए बदलाव दिखाए जाते हैं।",
  "git.summary.aheadBehind": "{ahead} आगे / {behind} पीछे",
  "git.summary.scopeWorkspace": "मौजूदा वर्कस्पेस का सबट्री",
  "git.tree.clearSearch": "फ़ाइल फ़िल्टर साफ़ करें",
  "git.tree.emptyDescription":
    "इस स्रोत में अभी नेविगेशन के लिए कोई डायरेक्टरी संरचना उपलब्ध नहीं है।",
  "git.tree.emptyDirectoryDescription":
    "दूसरी डायरेक्टरी पर जाएँ या पूरी सूची पर लौटने के लिए मौजूदा डायरेक्टरी पर फिर क्लिक करें।",
  "git.tree.emptyDirectoryTitle":
    "इस डायरेक्टरी में किसी फ़ाइल में बदलाव नहीं हुआ है",
  "git.tree.emptySearchDescription":
    "खोज का टेक्स्ट बदलें या मौजूदा ट्री की सभी फ़ाइलें देखने के लिए फ़िल्टर साफ़ करें।",
  "git.tree.emptySearchTitle": "इस फ़िल्टर से मेल खाती कोई फ़ाइल नहीं है",
  "git.tree.emptyTitle": "यहाँ कोई डायरेक्टरी उपलब्ध नहीं है",
  "git.tree.searchPlaceholder": "फ़ाइलें फ़िल्टर करें...",
  "git.tree.toggleFolder": "फ़ोल्डर फैलाएँ या समेटें",
  "gitGraph.column.author": "लेखक",
  "gitGraph.column.commit": "कमिट",
  "gitGraph.column.date": "तारीख",
  "gitGraph.column.description": "विवरण",
  "gitGraph.column.graph": "ग्राफ़",
  "gitGraph.detail.author": "लेखक",
  "gitGraph.detail.commit": "कमिट",
  "gitGraph.detail.date": "तारीख",
  "gitGraph.detail.parents": "पैरेंट कमिट",
  "gitGraph.detail.subject": "विषय",
  "gitGraph.dialogDescription": "मौजूदा रिपॉज़िटरी का कमिट ग्राफ़ देखें।",
  "gitGraph.empty.description":
    "इस रिपॉज़िटरी में अभी कोई कमिट इतिहास नहीं है।",
  "gitGraph.empty.title": "कोई कमिट नहीं",
  "gitGraph.error.requestFailed": "Git ग्राफ़ लोड नहीं हो सका: {error}",
  "gitGraph.graphAriaLabel": "Git कमिट ग्राफ़",
  "gitGraph.inspectAction": "कमिट का विवरण देखें",
  "gitGraph.loadMore": "और कमिट लोड करें",
  "gitGraph.loadMore.loading": "और कमिट लोड हो रहे हैं...",
  "gitGraph.menuAction": "Git ग्राफ़",
  "gitGraph.metric.merges": "{count} मर्ज",
  "gitGraph.metric.refs": "{count} रेफ़",
  "gitGraph.refresh": "Git ग्राफ़ रीफ़्रेश करें",
  "gitGraph.refreshFailed": "Git ग्राफ़ रीफ़्रेश नहीं हो सका: {error}",
  "gitGraph.selectedCommit": "चुना गया कमिट",
  "gitGraph.subtitle": "{lanes} लेन में {count} कमिट",
  "gitGraph.subtitle.hasMore": "{lanes} लेन में नवीनतम {count} कमिट",
  "gitGraph.title": "Git ग्राफ़",
  "globalNotice.highspeed.badge": "Quin और Coding Plan के विशेष लाभ",
  "globalNotice.highspeed.close": "Highspeed शेयर कार्ड बंद करें",
  "globalNotice.highspeed.copyImage": "इमेज कॉपी करें",
  "globalNotice.highspeed.copySummary":
    "मैंने Quin Highspeed कार्ड इस्तेमाल करके {duration} सेकंड बचाए। आप भी आज़माएँ। Quin डाउनलोड करें: https://www.quinwork.com",
  "globalNotice.highspeed.imageCopied": "स्पीड बढ़ने के आँकड़े कॉपी हो गए",
  "globalNotice.highspeed.imageCopyFailed":
    "इमेज कॉपी नहीं हो सकी। फिर कोशिश करें।",
  "globalNotice.highspeed.imageSummary":
    "{tokens} टोकन · {duration} सेकंड की बचत",
  "globalNotice.highspeed.lessWaiting": "{percent}% कम प्रतीक्षा",
  "globalNotice.highspeed.relativeTaskDuration": "जनरेशन का सापेक्ष समय",
  "globalNotice.highspeed.share": "शेयर करें",
  "globalNotice.highspeed.sidebarTagline": "शेयर करें कि आपकी स्पीड कितनी बढ़ी",
  "globalNotice.highspeed.speedSummary": "HighSpeed · {duration}",
  "globalNotice.highspeed.standardTaskSpeed": "जनरेशन की मानक गति",
  "globalNotice.highspeed.summary": "{tokens} आउटपुट टोकन · {duration} सेकंड",
  "globalNotice.highspeed.tagline": "अपना Highspeed पल शेयर करें",
  "globalNotice.highspeed.textCopied": "शेयर करने का टेक्स्ट कॉपी हो गया",
  "globalNotice.highspeed.textCopyFailed":
    "शेयर करने का टेक्स्ट कॉपी नहीं हो सका। फिर कोशिश करें।",
  "globalNotice.highspeed.title": "Highspeed रन पूरा हुआ",
  "globalNotice.highspeed.view": "देखें",
  "imageEditor.addedToChat":
    "इमेज जोड़ दी गई है। भेजने से पहले इसे हटा सकते हैं।",
  "imageEditor.applyText": "टेक्स्ट जोड़ें",
  "imageEditor.color": "एनोटेशन का रंग",
  "imageEditor.discard": "बदलाव छोड़ें",
  "imageEditor.keepEditing": "एडिट करना जारी रखें",
  "imageEditor.noComposer": "इस इमेज के लिए कोई चैट इनपुट उपलब्ध नहीं है",
  "imageEditor.redo": "फिर से करें",
  "imageEditor.saveFailed": "इमेज सहेजी नहीं जा सकी। फिर कोशिश करें।",
  "imageEditor.textValue": "एनोटेशन का टेक्स्ट",
  "imageEditor.tools": "इमेज एडिटिंग टूल",
  "imageEditor.undo": "पूर्ववत करें",
  "imageEditor.unsavedDescription": "एडिट की गई इमेज चैट में जोड़ें?",
  "imageEditor.unsavedTitle": "आपकी ड्रॉइंग चैट में नहीं जोड़ी गई है",
  "library.addLink": "लिंक जोड़ें",
  "library.addLink.cancel": "रद्द करें",
  "library.addLink.confirm": "जोड़ें",
  "library.addLink.title": "लिंक शीर्षक (वैकल्पिक)",
  "library.addLink.titlePlaceholder": "लिंक के लिए शीर्षक जोड़ें",
  "library.addLink.url": "लिंक URL",
  "library.addToTask": "कार्य में जोड़ें",
  "library.addToTask.emptyHint":
    "इस प्रविष्टि के लिए कोई सामग्री उपलब्ध नहीं है।",
  "library.addToTask.started": "लाइब्रेरी सामग्री के साथ कार्य बनाया गया",
  "library.allItemsTitle": "स्थानीय सामग्री",
  "library.author.local": "यह डिवाइस",
  "library.autosavedAt": "स्वतः सहेजा गया {time}",
  "library.backToLibrary": "लाइब्रेरी पर लौटें",
  "library.breadcrumb": "मौजूदा फ़ोल्डर",
  "library.cancelEdit": "रद्द करें",
  "library.cloudUnavailable": "क्लाउड सुविधाएँ अभी उपलब्ध नहीं हैं",
  "library.code.copied": "कॉपी हो गया",
  "library.code.copy": "कोड कॉपी करें",
  "library.code.copyFailed": "कॉपी नहीं हुई",
  "library.code.lineNumbers": "पंक्ति संख्याएँ",
  "library.code.wrap": "पंक्तियाँ लपेटें",
  "library.col.author": "लेखक",
  "library.col.name": "नाम",
  "library.col.size": "आकार",
  "library.col.type": "प्रकार",
  "library.col.updated": "अपडेट किया गया",
  "library.copiedLink": "लिंक कॉपी हो गया",
  "library.create.csv": "नई शीट (.csv)",
  "library.create.csvDefault": "बिना नाम की शीट",
  "library.create.doc": "नया दस्तावेज़ (.md)",
  "library.create.docDefault": "बिना नाम का दस्तावेज़",
  "library.createMenu": "नया बनाएँ",
  "library.deleteConfirm.cancel": "रद्द करें",
  "library.deleteConfirm.confirm": "हटाएँ",
  "library.deleteConfirm.description":
    '"{name}" और उसकी सामग्री हटा दी जाएगी। इसे पूर्ववत नहीं किया जा सकता।',
  "library.deleteConfirm.title": "यह प्रविष्टि हटाएँ?",
  "library.edit": "संपादित करें",
  "library.editor.addBlock": "ब्लॉक जोड़ें",
  "library.editor.aiClose": "AI संपादन बंद करें",
  "library.editor.aiCopied":
    "चयनित टेक्स्ट कॉपी हो गया — इसे बातचीत में पेस्ट करें",
  "library.editor.aiDefaultInstruction":
    "इस सामग्री को अर्थ बनाए रखते हुए निखारें।",
  "library.editor.aiEdit": "AI संपादन",
  "library.editor.aiInstruction": "AI संपादन निर्देश",
  "library.editor.aiInstructionPlaceholder":
    "AI को बताएँ कि इस सामग्री को कैसे बदलना है…",
  "library.editor.aiSelectText": "AI संपादन से पहले टेक्स्ट चुनें",
  "library.editor.aiSelection": "चयनित सामग्री",
  "library.editor.aiSend": "चैट में भेजें",
  "library.editor.aiShortcutHint":
    "भेजने के लिए ⌘/Ctrl + Enter, रद्द करने के लिए Esc",
  "library.editor.aiTaskStarted": "AI संपादन कार्य बनाया गया",
  "library.editor.aiTaskUnavailable": "AI संपादन अभी उपलब्ध नहीं है",
  "library.editor.alignCenter": "मध्य में",
  "library.editor.alignLeft": "बाईं ओर",
  "library.editor.alignRight": "दाईं ओर",
  "library.editor.assetKindMismatch":
    "चयनित फ़ाइल सिसिपन प्रकार से मेल नहीं खाती।",
  "library.editor.assetPickFailed": "फ़ाइल चुनने में विफल। फिर से प्रयास करें।",
  "library.editor.assetReadFailed": "फ़ाइल पढ़ने में विफल। फिर से प्रयास करें।",
  "library.editor.assetUnavailable": "यह होस्ट फ़ाइलें चुन नहीं सकता।",
  "library.editor.assetWriteFailed":
    "लाइब्रेरी अटैचमेंट लिखने में विफल। फिर से प्रयास करें।",
  "library.editor.block.callout": "कॉलआउट ब्लॉक",
  "library.editor.block.columns": "कॉलम ब्लॉक",
  "library.editor.block.equation": "समीकरण ब्लॉक",
  "library.editor.block.table": "तालिका ब्लॉक",
  "library.editor.block.toggle": "टॉगल ब्लॉक",
  "library.editor.blockCopied": "ब्लॉक कॉपी हो गया",
  "library.editor.blockMenu": "ब्लॉक क्रियाएँ",
  "library.editor.blockToolbar": "ब्लॉक टूलबार",
  "library.editor.blockType": "ब्लॉक प्रकार",
  "library.editor.bold": "बोल्ड",
  "library.editor.bulletList": "बुलेट सूची",
  "library.editor.callout": "कॉलआउट",
  "library.editor.callout.text": "कॉलआउट टेक्स्ट",
  "library.editor.callout.variant": "कॉलआउट प्रकार",
  "library.editor.code": "इनलाइन कोड",
  "library.editor.codeBlock": "कोड ब्लॉक",
  "library.editor.codeLanguage": "कोड भाषा",
  "library.editor.color.accent": "एक्सेंट",
  "library.editor.color.blue": "नीला",
  "library.editor.color.cyan": "सियान",
  "library.editor.color.default": "डिफ़ॉल्ट",
  "library.editor.color.green": "हरा",
  "library.editor.color.purple": "बैंगनी",
  "library.editor.color.red": "लाल",
  "library.editor.color.yellow": "पीला",
  "library.editor.columns": "कॉलम",
  "library.editor.columns.count": "कॉलम संख्या",
  "library.editor.comment": "टिप्पणी",
  "library.editor.commentUnavailable": "टिप्पणियाँ अभी उपलब्ध नहीं हैं",
  "library.editor.copy": "कॉपी करें",
  "library.editor.copyBlock": "ब्लॉक कॉपी करें",
  "library.editor.cut": "काटें",
  "library.editor.delete": "हटाएँ",
  "library.editor.divider": "विभाजक",
  "library.editor.draggingBlock": "ब्लॉक खींचा जा रहा है",
  "library.editor.duplicate": "प्रतिलिपि बनाएँ",
  "library.editor.duplicateBlock": "प्रतिलिपि बनाएँ",
  "library.editor.emoji": "इमोजी",
  "library.editor.emptyHeading": "(बिना नाम का शीर्षक)",
  "library.editor.equation": "समीकरण",
  "library.editor.equation.edit": "समीकरण संपादित करें",
  "library.editor.equation.source": "समीकरण स्रोत",
  "library.editor.file": "फ़ाइल",
  "library.editor.fileUnavailable": "वीडियो या फ़ाइल सिसिपन अभी उपलब्ध नहीं है",
  "library.editor.group.basic": "मूल ब्लॉक",
  "library.editor.group.media": "मीडिया",
  "library.editor.heading1": "शीर्षक 1",
  "library.editor.heading2": "शीर्षक 2",
  "library.editor.heading3": "शीर्षक 3",
  "library.editor.heading4": "शीर्षक 4",
  "library.editor.heading5": "शीर्षक 5",
  "library.editor.heading6": "शीर्षक 6",
  "library.editor.image": "छवि",
  "library.editor.imagePasteFailed":
    "छवि पेस्ट नहीं हो सकी। फिर से प्रयास करें।",
  "library.editor.imageUnavailable":
    "छवि सिसिपन अभी उपलब्ध नहीं है। इसके बजाय छवि पेस्ट करें।",
  "library.editor.indent": "इंडेंट बढ़ाएँ",
  "library.editor.indentAlign": "इंडेंट और संरेखण",
  "library.editor.indentListOnly":
    "इंडेंट केवल सूची आइटम के लिए उपलब्ध है (पैराग्राफ इंडेंट Markdown में सहेजा नहीं जा सकता)",
  "library.editor.insertAbove": "ऊपर सिसिप्त करें",
  "library.editor.insertBelow": "नीचे सिसिप्त करें",
  "library.editor.italic": "इटैलिक",
  "library.editor.link": "लिंक",
  "library.editor.linkApply": "लागू करें",
  "library.editor.linkInvalid": "केवल http(s) और mailto लिंक समर्थित हैं",
  "library.editor.linkPlaceholder": "लिंक पेस्ट करें या लिखें",
  "library.editor.linkRemove": "लिंक हटाएँ",
  "library.editor.menuEmpty": "कोई मेल खाता ब्लॉक नहीं",
  "library.editor.menuTitle": "ब्लॉक सिसिप्त करें",
  "library.editor.mermaid": "आरेख",
  "library.editor.noLanguage": "कोई भाषा नहीं मिली",
  "library.editor.numberList": "क्रमांकित सूची",
  "library.editor.outdent": "इंडेंट घटाएँ",
  "library.editor.outline": "दस्तावेज़ रूपरेखा",
  "library.editor.paragraph": "टेक्स्ट",
  "library.editor.placeholder":
    "टाइप करना शुरू करें, या सामग्री सिसिप्त करने के लिए / टाइप करें",
  "library.editor.quote": "उद्धरण",
  "library.editor.recentEditor": "अंतिम बार संपादित",
  "library.editor.searchLanguage": "भाषा खोजें…",
  "library.editor.selectBlock": "मौजूदा ब्लॉक चुनें",
  "library.editor.strikethrough": "स्ट्राइकथ्रू",
  "library.editor.table": "तालिका",
  "library.editor.table.addColumn": "कॉलम जोड़ें",
  "library.editor.table.addRow": "पंक्ति जोड़ें",
  "library.editor.table.removeColumn": "कॉलम हटाएँ",
  "library.editor.table.removeRow": "पंक्ति हटाएँ",
  "library.editor.taskList": "कार्य सूची",
  "library.editor.textColor": "टेक्स्ट रंग",
  "library.editor.textPlaceholder": "टेक्स्ट",
  "library.editor.toggle": "टॉगल",
  "library.editor.toggle.summary": "टॉगल शीर्षक",
  "library.editor.toggle.text": "टॉगल सामग्री",
  "library.editor.toolbar": "Markdown टूलबार",
  "library.editor.turnInto": "में बदलें",
  "library.editor.underline": "रेखांकन",
  "library.editor.video": "वीडियो",
  "library.empty.folders":
    "अभी कोई सामग्री नहीं — शुरू करने के लिए फ़ाइलें आयात करें।",
  "library.empty.items": "स्थानीय सामग्री यहाँ दिखेगी।",
  "library.empty.recent": "हाल में इस्तेमाल की गई चीज़ें यहाँ दिखेंगी।",
  "library.empty.search": "कोई मेल खाती सामग्री नहीं।",
  "library.entryMenu": "प्रविष्टि क्रियाएँ",
  "library.favorites": "मेरे पसंदीदा",
  "library.fileType.archive": "संग्रह",
  "library.fileType.audio": "ऑडियो",
  "library.fileType.code": "कोड",
  "library.fileType.document": "दस्तावेज़",
  "library.fileType.image": "छवियाँ",
  "library.fileType.markdown": "Markdown",
  "library.fileType.other": "अन्य",
  "library.fileType.pdf": "PDF",
  "library.fileType.presentation": "प्रस्तुतियाँ",
  "library.fileType.spreadsheet": "स्प्रेडशीट",
  "library.fileType.video": "वीडियो",
  "library.fileType.website": "वेबसाइटें",
  "library.filter.allTypes": "सभी प्रकार",
  "library.folder.collapse": "फ़ोल्डर समेटें",
  "library.folder.expand": "फ़ोल्डर फैलाएँ",
  "library.group.count": "{count} फ़ाइलें",
  "library.importFiles": "फ़ाइलें आयात करें",
  "library.info.created": "बनाया गया",
  "library.info.size": "आकार",
  "library.info.type": "प्रकार",
  "library.info.updated": "अपडेट किया गया",
  "library.menu.delete": "हटाएँ",
  "library.menu.favorite": "पसंदीदा बनाएँ",
  "library.menu.moveTo": "यहाँ ले जाएँ…",
  "library.menu.newSubfolder": "नया उपफ़ोल्डर",
  "library.menu.openFolder": "फ़ोल्डर खोलें",
  "library.menu.preview": "पूर्वावलोकन",
  "library.menu.rename": "नाम बदलें",
  "library.menu.share": "साझा करें",
  "library.menu.shareCopied": "साझा लिंक कॉपी हो गया",
  "library.menu.shareToFriend": "मित्रों के साथ साझा करें",
  "library.menu.unfavorite": "पसंदीदा से हटाएँ",
  "library.menu.uploadToCloud": "क्लाउड पर अपलोड करें",
  "library.nav.collapse": "साइडबार समेटें",
  "library.nav.expand": "साइडबार फैलाएँ",
  "library.nav.localArtifacts": "स्थानीय सामग्री",
  "library.nav.recent": "हाल के",
  "library.nav.search": "खोजें",
  "library.newFolder": "नया फ़ोल्डर",
  "library.newFolderDefault": "नया फ़ोल्डर",
  "library.preview.back": "वापस",
  "library.preview.binaryUnsupported":
    "यह बाइनरी फ़ाइल अभी यहाँ पूर्वावलोकित नहीं की जा सकती।",
  "library.preview.copiedMarkdown": "Markdown कॉपी हो गया",
  "library.preview.copyLink": "लिंक कॉपी करें",
  "library.preview.copyMarkdown": "Markdown कॉपी करें",
  "library.preview.csvParseFailed":
    "तालिका पाठ का विश्लेषण विफल। फ़ाइल का एन्कोडिंग या विभाजक जाँचें।",
  "library.preview.docInfo": "दस्तावेज़ जानकारी",
  "library.preview.empty": "यह फ़ाइल खाली है",
  "library.preview.export": "निर्यात",
  "library.preview.exportFailed": "निर्यात विफल",
  "library.preview.exportMarkdown": "Markdown बंडल निर्यात करें",
  "library.preview.exportMarkdownSuccess": "Markdown बंडल {path} में सहेजा गया",
  "library.preview.exportPdf": "PDF निर्यात करें",
  "library.preview.exportPdfSuccess": "PDF {path} में सहेजा गया",
  "library.preview.exportUnavailable": "इस होस्ट में निर्यात उपलब्ध नहीं है।",
  "library.preview.externalHint": "यह प्रारूप दस्तावेज़ व्यूअर में खुलता है।",
  "library.preview.flipHorizontal": "क्षैतिज पलटें",
  "library.preview.flipVertical": "ऊर्ध्वाधर पलटें",
  "library.preview.loadFailed": "लोड नहीं हो सका। फिर से प्रयास करें।",
  "library.preview.loading": "लोड हो रहा है…",
  "library.preview.notWired": "इस प्रारूप का व्यूअर आगामी संस्करण में आएगा।",
  "library.preview.openExternal": "व्यूअर में खोलें",
  "library.preview.openInBrowser": "ब्राउज़र में खोलें",
  "library.preview.oversized":
    "यह फ़ाइल अंतर्निहित पूर्वावलोकन सीमा{size} से बड़ी है। इसे डाउनलोड करें या किसी बाहरी ऐप से खोलें।",
  "library.preview.oversizedSize": " ({megabytes} MB)",
  "library.preview.pin": "पिन करें",
  "library.preview.previewMode": "पूर्वावलोकन",
  "library.preview.rotateLeft": "बाएँ घुमाएँ",
  "library.preview.rotateRight": "दाएँ घुमाएँ",
  "library.preview.stableText": "स्थिर टेक्स्ट",
  "library.preview.truncated": "आकार सीमा पर टेक्स्ट काटा गया",
  "library.preview.unpin": "अनपिन करें",
  "library.preview.unsupported":
    "यह प्रारूप अभी यहाँ पूर्वावलोकित नहीं किया जा सकता।",
  "library.preview.videoUnsupported":
    "यह वीडियो मौजूदा वातावरण में नहीं चलाया जा सकता।",
  "library.preview.visualize": "विज़ुअलाइज़ करें",
  "library.preview.zoom": "ज़ूम",
  "library.preview.zoomIn": "ज़ूम इन",
  "library.preview.zoomOut": "ज़ूम आउट",
  "library.preview.zoomReset": "ज़ूम रीसेट करें",
  "library.recent.col.lastAccessed": "अंतिम एक्सेस",
  "library.recent.col.location": "स्थान",
  "library.recent.col.owner": "स्वामी",
  "library.recent.empty.shared": "क्लाउड साझाकरण अभी समर्थित नहीं है",
  "library.recent.tab.recentAccess": "हाल में एक्सेस किए",
  "library.recent.tab.sharedByMe": "मेरे द्वारा साझा",
  "library.recent.tab.sharedWithMe": "मेरे साथ साझा",
  "library.recentTitle": "हाल के",
  "library.rootName": "मेरी लाइब्रेरी (रूट)",
  "library.save": "सहेजें",
  "library.saveFailed": "सहेजना विफल, फिर से प्रयास करें",
  "library.saved": "सहेजा गया",
  "library.saving": "सहेजा जा रहा है…",
  "library.search.placeholder": "लाइब्रेरी खोजें",
  "library.searchDialogClose": "बंद करें",
  "library.searchDialogNavigate": "नेविगेट करें",
  "library.searchDialogNoResults": "कोई मेल खाता दस्तावेज़ नहीं",
  "library.searchDialogOpen": "खोलें",
  "library.searchDialogRecent": "हाल में देखे गए",
  "library.searchDocsPlaceholder": "दस्तावेज़ खोजें",
  "library.searchDocsTitle": "दस्तावेज़ खोजें",
  "library.searchInResultsHint": "मेल सामग्री क्षेत्र में सूचीबद्ध हैं।",
  "library.searchResultsTitle": "खोज परिणाम",
  "library.section.myFiles": "मेरी फ़ाइलें",
  "library.section.teamSpace": "टीम स्पेस",
  "library.selection.clear": "चयन हटाएँ",
  "library.selection.count": "{count} चयनित",
  "library.sidebar.collapse": "साइडबार समेटें",
  "library.sidebar.expand": "साइडबार फैलाएँ",
  "library.teamSpace.comingSoon": "यह सुविधा अभी उपलब्ध नहीं है",
  "library.teamSpace.newMenu": "टीम स्पेस में नया",
  "library.teamSpace.unavailable": "टीम स्पेस जल्द आ रहा है।",
  "library.title": "लाइब्रेरी",
  "library.type.doc": "दस्तावेज़",
  "library.type.file": "फ़ाइल",
  "library.type.sheet": "शीट",
  "library.type.slides": "स्लाइड",
  "library.unavailable": "यह कनेक्शन लाइब्रेरी प्रदान नहीं करता।",
  "library.ungrouped": "बिना समूह",
  "library.upload.files": "फ़ाइलें अपलोड करें",
  "library.upload.folder": "फ़ोल्डर अपलोड करें",
  "library.uploadAndImport": "अपलोड और आयात",
  "library.visualize.started": "विज़ुअलाइज़ेशन कार्य बनाया गया",
  "library.visualize.unavailable": "विज़ुअलाइज़ अभी उपलब्ध नहीं है",
  "locale.switchLanguage": "भाषा बदलें",
  "login.apiKey.cancel": "रद्द करें",
  "login.apiKey.continue": "जारी रखें",
  "login.apiKey.emptyError": "API कुंजी दर्ज करें।",
  "login.apiKey.getApiKey": "API कुंजी प्राप्त करें",
  "login.apiKey.placeholder": "API कुंजी दर्ज करें",
  "login.apiKey.providerLabel": "API कुंजी प्रोवाइडर",
  "login.apiKey.providerLoading": "प्रदाता लोड हो रहे हैं…",
  "login.apiKey.providerMissingError":
    "{provider} के लिए बिल्ट-इन प्रोवाइडर कॉन्फ़िगरेशन नहीं मिला। कृपया बाद में फिर कोशिश करें।",
  "login.apiKey.saveError": "API कुंजी सहेजी नहीं जा सकी: {error}",
  "login.apiKey.skipError": "API कुंजी का सेटअप छोड़ा नहीं जा सका: {error}",
  "login.apiKey.title": "API कुंजी",
  "login.description": "Quin का इस्तेमाल शुरू करने के लिए Z.AI में लॉगिन करें",
  "login.expired.action": "दोबारा लॉगिन करें",
  "login.expired.description":
    "अपना खाता सुरक्षित रखने के लिए दोबारा लॉगिन करें।",
  "login.expired.restart": "पुष्टि करें और रीस्टार्ट करें",
  "login.expired.title": "आपके सेशन की अवधि समाप्त हो गई है",
  "login.oauth.activeProviderHint":
    "अभी सक्रिय प्रोवाइडर: {provider}। दोबारा लॉगिन करने पर मौजूदा पहचान बदल जाएगी।",
  "login.oauth.button": "{provider} के साथ जारी रखें",
  "login.oauth.button.bigmodel": "BigModel से कनेक्ट करें",
  "login.oauth.button.zai": "Z.ai से कनेक्ट करें",
  "login.oauth.cancel": "रद्द करें",
  "login.oauth.loadingProviders": "खाता प्रोवाइडर लोड हो रहे हैं...",
  "login.oauth.loginFailure": "लॉगिन विफल रहा। फिर कोशिश करें।",
  "login.oauth.regionTag.bigmodel": "CN",
  "login.oauth.regionTag.zai": "ग्लोबल",
  "login.oauth.retry": "लॉगिन की फिर कोशिश करें",
  "login.oauth.waiting": "{provider} से प्रमाणीकरण का इंतज़ार है...",
  "login.selfHosted.connect": "स्व-होस्टेड इंस्टेंस जोड़ें",
  "login.selfHosted.waiting":
    "ब्राउज़र खुला है — वहाँ साइन-इन पूरा करें; इस इंस्टेंस का क्रेडेंशियल स्वतः सहेजा जाता है।",
  "login.skip": "अभी छोड़ें",
  "login.title": "Quin में आपका स्वागत है",
  "login.useApiKey": "API कुंजी इस्तेमाल करें",
  "logout.confirm.cancel": "रद्द करें",
  "logout.confirm.descriptionDefault":
    "डिस्कनेक्ट करने के बाद ऐप रीस्टार्ट होगा। आपको अपना खाता फिर से कनेक्ट करना होगा।",
  "logout.confirm.descriptionWithRunningSessions":
    "अभी सक्रिय सेशन की संख्या {count} है। डिस्कनेक्ट करने पर ये सेशन बीच में रुक जाएँगे और ऐप रीस्टार्ट होगा।",
  "logout.confirm.ok": "डिस्कनेक्ट करके रीस्टार्ट करें",
  "logout.confirm.title": "डिस्कनेक्ट करके Quin रीस्टार्ट करें?",
  "manualClaimPlan.banner.aria": "पाने के लिए उपलब्ध ट्रायल प्लान",
  "manualClaimPlan.banner.bonus": "बोनस",
  "manualClaimPlan.banner.claim": "प्राप्त करें",
  "manualClaimPlan.banner.close": "ऑफ़र बंद करें",
  "manualClaimPlan.banner.dismissConfirm.claim": "अभी प्राप्त करें",
  "manualClaimPlan.banner.dismissConfirm.close": "फिर भी बंद करें",
  "manualClaimPlan.banner.dismissConfirm.description":
    "यह ऑफ़र पाने के मौके सीमित हैं। इसे बंद करने पर आप यह मौका खो सकते हैं। क्या आप अभी ऑफ़र प्राप्त करना चाहते हैं?",
  "manualClaimPlan.banner.dismissConfirm.title":
    "आप ऑफ़र पाने का एक मौका खो देंगे",
  "manualClaimPlan.banner.period.daily": "दैनिक",
  "manualClaimPlan.banner.period.oneTime": "एक बार",
  "manualClaimPlan.banner.subtitle.daily": "{model} का दैनिक बोनस",
  "manualClaimPlan.banner.subtitle.oneTime":
    "{model} का एक बार मिलने वाला बोनस",
  "manualClaimPlan.banner.tag": "सीमित समय का ऑफ़र",
  "manualClaimPlan.banner.unit.tokens": "टोकन",
  "manualClaimPlan.claim.dialog.acknowledge": "ठीक है",
  "manualClaimPlan.claim.dialog.confirm": "इस्तेमाल शुरू करें",
  "manualClaimPlan.claim.dialog.endsAt": "इस समय तक मान्य",
  "manualClaimPlan.claim.dialog.modelSettings": "प्लान देखें",
  "manualClaimPlan.claim.dialog.replay": "टिकट का ऐनिमेशन फिर चलाएँ",
  "manualClaimPlan.claim.dialog.startsAt": "शुरुआत",
  "manualClaimPlan.claim.failure.alreadyClaimed":
    "आप यह प्लान पहले ही प्राप्त कर चुके हैं।",
  "manualClaimPlan.claim.failure.generic":
    "प्लान प्राप्त नहीं हो सका। बाद में दोबारा कोशिश करें।",
  "manualClaimPlan.claim.failure.ineligible":
    "आपका खाता या ऐप वर्शन इस ऑफ़र के लिए पात्र नहीं है।",
  "manualClaimPlan.claim.failure.invalidRequest":
    "प्लान पाने का अनुरोध अमान्य है। रीफ़्रेश करके दोबारा कोशिश करें।",
  "manualClaimPlan.claim.failure.loginRequired":
    "यह प्लान पाने के लिए पहले लॉगिन करें।",
  "manualClaimPlan.claim.failure.notFound": "यह प्लान मौजूद नहीं है।",
  "manualClaimPlan.claim.failure.quotaExhausted":
    "आज प्लान पाने का कोटा पूरा हो गया है।",
  "manualClaimPlan.claim.failure.quotaExhausted.nextTime":
    "आज प्लान पाने का कोटा पूरा हो गया है। अगली बार फिर जाँचें।",
  "manualClaimPlan.claim.failure.quotaExhausted.tomorrow":
    "आज प्लान पाने का कोटा पूरा हो गया है। कल दोबारा कोशिश करें।",
  "manualClaimPlan.claim.failure.title": "प्लान प्राप्त नहीं हो सका",
  "manualClaimPlan.claim.failure.unavailable":
    "यह ऑफ़र समाप्त हो गया है या उपलब्ध नहीं है।",
  "manualClaimPlan.claim.share.actionFailed":
    "शेयर नहीं हो सका। फिर कोशिश करें।",
  "manualClaimPlan.claim.share.close": "शेयरिंग बंद करें",
  "manualClaimPlan.claim.share.copyImage": "इमेज कॉपी करें",
  "manualClaimPlan.claim.share.copyImageSucceeded": "इमेज कॉपी हो गई",
  "manualClaimPlan.claim.share.copyText": "टेक्स्ट कॉपी करें",
  "manualClaimPlan.claim.share.copyTextSucceeded": "टेक्स्ट कॉपी हो गया",
  "manualClaimPlan.claim.share.getImage": "इमेज प्राप्त करें",
  "manualClaimPlan.claim.share.label": "कॉपी करें और शेयर करें",
  "manualClaimPlan.claim.share.saveImage": "इमेज सहेजें",
  "manualClaimPlan.claim.share.twitterText":
    "मैंने Quin पर {subtitle} प्राप्त किया। आप भी इसे पाने के लिए Quin डाउनलोड और इंस्टॉल करें। https://www.quinwork.com",
  "manualClaimPlan.claim.share.twitterTextLabel": "Twitter/X पोस्ट का टेक्स्ट",
  "manualClaimPlan.claim.startUsingUnavailable":
    "Start Plan अभी तैयार नहीं है। आपकी मॉडल सेटिंग्स में कोई बदलाव नहीं हुआ है। बाद में रीफ़्रेश करके दोबारा कोशिश करें।",
  "manualClaimPlan.claim.success.description":
    "Start Plan इस्तेमाल के लिए तैयार है।",
  "manualClaimPlan.claim.success.description.prefix": "",
  "manualClaimPlan.claim.success.description.suffix":
    " इस्तेमाल के लिए तैयार है।",
  "manualClaimPlan.claim.success.pending.description.afterTime":
    " से उपलब्ध होगा।",
  "manualClaimPlan.claim.success.pending.description.beforeTime": ", ",
  "manualClaimPlan.claim.success.pending.description.prefix": "",
  "manualClaimPlan.claim.success.title": "अब आपके पास {plan} का एक्सेस है",
  "manualClaimPlan.claim.ticket.benefit": "{model} {amount} {unit}",
  "manualClaimPlan.claim.ticket.benefit.daily":
    "{model} के लिए रोज़ {amount} {unit}",
  "markdownImage.download": "इमेज डाउनलोड करें",
  "markdownImage.downloadFailed": "इमेज डाउनलोड नहीं हो सकी",
  "markdownImage.downloadStarted": "इमेज का डाउनलोड शुरू हुआ",
  "markdownImage.downloadSucceeded": "छवि {path} में सहेजी गई",
  "markdownImage.next": "अगली इमेज",
  "markdownImage.previous": "पिछली इमेज",
  "markdownImage.zoomIn": "ज़ूम इन करें",
  "markdownImage.zoomOut": "ज़ूम आउट करें",
  "markdownTable.collapseScrollMode": "तालिका का स्क्रॉल क्षेत्र समेटें",
  "markdownTable.copyFailed": "तालिका कॉपी नहीं हो सकी: {error}",
  "markdownTable.copyMarkdown": "Markdown कॉपी करें",
  "markdownTable.copySucceeded": "Markdown तालिका कॉपी हो गई",
  "markdownTable.downloadCsv": "CSV डाउनलोड करें",
  "markdownTable.downloadFailed": "तालिका डाउनलोड नहीं हो सकी",
  "markdownTable.expandScrollMode": "तालिका का स्क्रॉल क्षेत्र बढ़ाएँ",
  "markdownTable.openPreview": "तालिका का प्रीव्यू देखें",
  "markdownTable.previewDescription":
    "तालिका को बड़े व्यू में स्क्रॉल करके देखें।",
  "markdownTable.previewTitle": "तालिका का प्रीव्यू",
  "marketingTouch.failed": "कार्रवाई विफल रही। बाद में दोबारा कोशिश करें।",
  "marketingTouch.idle": "तैयार",
  "marketingTouch.preparing": "कार्रवाई सफल रही। परिणाम तैयार हो रहा है…",
  "marketingTouch.submitting": "प्रोसेस हो रहा है…",
  "marketingTouch.succeeded": "कार्रवाई सफल रही",
  "marketingTouch.uncertain":
    "परिणाम की पुष्टि नहीं हो सकी। अपने लाभ बाद में जाँचें। अनुरोध दो बार भेजने से बचने के लिए इस सेशन में यह कार्रवाई दोबारा नहीं की जाएगी।",
  "marketingTouch.verifying": "सत्यापन हो रहा है…",
  "mode.acceptEdits": "बदलाव स्वीकार करें",
  "mode.default": "डिफ़ॉल्ट",
  "mode.description.glm.build": "फ़ाइलों में बदलाव से पहले पूछें।",
  "mode.description.glm.default":
    "पुष्टि के लिए डिफ़ॉल्ट सेटिंग्स इस्तेमाल करें।",
  "mode.description.glm.edit": "फ़ाइलें अपने आप संपादित करें।",
  "mode.description.glm.guarded": "जोखिम होने पर पूछें",
  "mode.description.glm.plan": "संपादन से पहले प्लान बनाएँ।",
  "mode.description.glm.yolo": "टास्क चलाते समय कम बार पुष्टि माँगें।",
  "mode.label.glm.build": "बदलाव से पहले पूछें",
  "mode.label.glm.default": "डिफ़ॉल्ट",
  "mode.label.glm.edit": "अपने आप संपादित करें",
  "mode.label.glm.guarded": "स्वायत्त मोड",
  "mode.label.glm.plan": "प्लान मोड",
  "mode.label.glm.yolo": "पूरा ऐक्सेस",
  "mode.plan": "प्लान",
  "mode.yoloConfirmation.acknowledgement":
    "मुझे जोखिमों की समझ है और मेरे डेटा की सुरक्षा की ज़िम्मेदारी मेरी है।",
  "mode.yoloConfirmation.commands": "टर्मिनल कमांड",
  "mode.yoloConfirmation.commands.description":
    "कमांड चलाना, सॉफ़्टवेयर इंस्टॉल करना या सिस्टम सेटिंग्स बदलना।",
  "mode.yoloConfirmation.confirm": "पुष्टि करें",
  "mode.yoloConfirmation.description":
    "टास्क हर बार आपकी मंज़ूरी लिए बिना ये कार्रवाइयाँ कर सकते हैं।",
  "mode.yoloConfirmation.files": "फ़ाइलें और फ़ोल्डर",
  "mode.yoloConfirmation.files.description":
    "ऐक्सेस के दायरे में फ़ाइलें पढ़ना, बनाना, बदलना और हटाना।",
  "mode.yoloConfirmation.network": "नेटवर्क और ऐप",
  "mode.yoloConfirmation.network.description":
    "नेटवर्क ऐक्सेस करना, डेटा भेजना और जुड़े हुए ऐप इस्तेमाल करना।",
  "mode.yoloConfirmation.risk":
    "इन कार्रवाइयों से डेटा खो सकता है या उजागर हो सकता है। पूरा ऐक्सेस सिर्फ़ उन टास्क के लिए चालू करें जिन पर आपको भरोसा है। आप कभी भी कोई दूसरा अनुमति मोड चुन सकते हैं।",
  "mode.yoloConfirmation.title": "पूरा ऐक्सेस चालू करें?",
  "model.capability.vision": "विज़न",
  "modelSelection.invalidated.fallback":
    "पहले चुना गया मॉडल अब उपलब्ध नहीं है। मौजूदा डिफ़ॉल्ट मॉडल चुन लिया गया है। जारी रखने से पहले इसे जाँचें।",
  "modelSelection.invalidated.reselect":
    "पहले चुना गया मॉडल अब उपलब्ध नहीं है। मॉडल फिर से चुनें।",
  "modelTrajectory.attempt": "प्रयास {attempt}",
  "modelTrajectory.close": "बंद करें",
  "modelTrajectory.collapse": "समेटें",
  "modelTrajectory.collapseAll": "सभी समेटें",
  "modelTrajectory.collapseContent": "समेटें",
  "modelTrajectory.copyContent": "कॉन्टेंट कॉपी करें",
  "modelTrajectory.customExpansion": "कस्टम विस्तार",
  "modelTrajectory.empty":
    "कोई मॉडल कॉल दर्ज नहीं है (सिर्फ़ Quin Agent ही model-io लिखता है)",
  "modelTrajectory.error": "कॉल ट्रेस लोड नहीं हो सका",
  "modelTrajectory.expand": "विस्तार करें",
  "modelTrajectory.expandAll": "सभी का विस्तार करें",
  "modelTrajectory.finish.contentFilter": "कॉन्टेंट फ़िल्टर किया गया",
  "modelTrajectory.finish.length": "लंबाई की सीमा",
  "modelTrajectory.finish.stop": "रुक गया",
  "modelTrajectory.finish.toolCalls": "टूल कॉल",
  "modelTrajectory.inputSection": "इनपुट",
  "modelTrajectory.loading": "कॉल ट्रेस लोड हो रहा है...",
  "modelTrajectory.message": "संदेश",
  "modelTrajectory.openSourceDirectory": "सोर्स फ़ोल्डर खोलें",
  "modelTrajectory.outputSection": "आउटपुट",
  "modelTrajectory.reasoning": "रीजनिंग",
  "modelTrajectory.refresh": "रीफ़्रेश करें",
  "modelTrajectory.role.assistant": "असिस्टेंट",
  "modelTrajectory.role.system": "सिस्टम",
  "modelTrajectory.role.tool": "टूल का नतीजा",
  "modelTrajectory.role.user": "यूज़र",
  "modelTrajectory.search": "कॉल ट्रेस में खोजें",
  "modelTrajectory.searchClose": "खोज बंद करें",
  "modelTrajectory.searchNext": "अगला मिलान",
  "modelTrajectory.searchPlaceholder": "कॉल ट्रेस के कॉन्टेंट में खोजें…",
  "modelTrajectory.searchPrevious": "पिछला मिलान",
  "modelTrajectory.showAll": "विस्तार करें",
  "modelTrajectory.source.compact": "कॉन्टेक्स्ट कंप्रेशन",
  "modelTrajectory.source.main": "मुख्य सेशन",
  "modelTrajectory.source.promptEnhance": "प्रॉम्प्ट सुधार",
  "modelTrajectory.source.sessionTitle": "शीर्षक बनाना",
  "modelTrajectory.source.sidecar": "साइडकार",
  "modelTrajectory.source.subagent": "सबएजेंट",
  "modelTrajectory.source.targetCompletion": "लक्ष्य की जाँच",
  "modelTrajectory.source.unknown": "अज्ञात स्रोत",
  "modelTrajectory.summaryCalls": "{count} कॉल",
  "modelTrajectory.summaryTokens": "कुल टोकन खपत",
  "modelTrajectory.title": "मॉडल कॉल ट्रेस",
  "modelTrajectory.toolCall": "टूल कॉल",
  "modelTrajectory.toolId": "ID",
  "modelTrajectory.toolInput": "इनपुट",
  "modelTrajectory.toolOutput": "आउटपुट",
  "modelTrajectory.toolResult": "टूल का नतीजा",
  "modelTrajectory.truncatedNotice":
    "रिकॉर्ड बहुत ज़्यादा हैं। सबसे हाल के कॉल दिखाए जा रहे हैं",
  "modelTrajectory.usage.input": "इनपुट {count}",
  "modelTrajectory.usage.output": "आउटपुट {count}",
  "newTab.filesPlaceholder": "फ़ाइलें खोजें",
  "newTab.loading": "फ़ाइलें खोजी जा रही हैं…",
  "newTab.noRecent": "हाल में खोली गई कोई वेबसाइट नहीं",
  "newTab.noResults": "कोई परिणाम नहीं",
  "newTab.open": "खोलें",
  "newTab.openWebsite": "वेबसाइट खोलें",
  "newTab.recent": "हाल में खोले",
  "newTab.remove": "हाल से हटाएँ",
  "newTab.results": "खोज परिणाम",
  "newTab.retry": "फिर प्रयास करें",
  "newTab.searchError": "फ़ाइलें खोजी नहीं जा सकीं",
  "newTab.searchPlaceholder": "फ़ाइलें खोजें या URL दर्ज करें",
  "newTab.showLess": "कम दिखाएँ",
  "newTab.showMore": "और दिखाएँ",
  "newTab.unavailable": "इस वातावरण में उपलब्ध नहीं",
  "notification.command": "कमांड: {command}",
  "notification.completed": "टास्क पूरा हुआ",
  "notification.completedBody": "टास्क पूरा हुआ",
  "notification.error": "टास्क में गड़बड़ी हुई",
  "notification.file": "फ़ाइल: {paths}",
  "notification.inputRequired": "आपका जवाब ज़रूरी है",
  "notification.permissionRequired": "आपकी पुष्टि ज़रूरी है",
  "notification.planApprovalBody": "आगे बढ़ने के लिए प्लान की समीक्षा करें।",
  "notification.planApprovalRequired": "प्लान को मंज़ूरी का इंतज़ार है",
  "notification.taskWaiting": "टास्क आपकी पुष्टि का इंतज़ार कर रहा है",
  "notification.taskWithTitle": "टास्क: {title}",
  "occupationOnboarding.accounting": "लेखांकन / ऑडिट / कर",
  "occupationOnboarding.back": "पीछे",
  "occupationOnboarding.coding": "कोडिंग मोड",
  "occupationOnboarding.codingDescription":
    "मुझे डेवलपमेंट के हर चरण में कोड, कमांड आउटपुट और बदलावों का विवरण देखना है।",
  "occupationOnboarding.continue": "आगे",
  "occupationOnboarding.creator": "मीडिया / कंटेंट निर्माण",
  "occupationOnboarding.description":
    "अपने रोज़मर्रा के काम से सबसे ज़्यादा मेल खाने वाला विकल्प चुनें।",
  "occupationOnboarding.design": "UI / UX / विज़ुअल डिज़ाइन",
  "occupationOnboarding.developer": "सॉफ़्टवेयर / डेटा / AI",
  "occupationOnboarding.error": "सहेजा नहीं जा सका। फिर कोशिश करें।",
  "occupationOnboarding.finance": "वित्त / लेखांकन / परामर्श",
  "occupationOnboarding.heroDescription":
    "कई एजेंटों के साथ मिलकर जटिल लक्ष्य पूरे करें।\nआप जहाँ भी हों, नियंत्रण आपके हाथ में रहे।",
  "occupationOnboarding.heroTitle": "आसान, तेज़, वाइब कोडिंग के लिए तैयार!",
  "occupationOnboarding.independent": "उद्यमिता / फ़्रीलांसिंग / OPC",
  "occupationOnboarding.infrastructure": "QA / आईटी संचालन / सुरक्षा",
  "occupationOnboarding.legal": "कानून / प्रशासन / HR",
  "occupationOnboarding.marketing": "मार्केटिंग / ब्रांड / जनसंपर्क",
  "occupationOnboarding.memory": "वर्कस्पेस मेमोरी चालू करें",
  "occupationOnboarding.memoryDescription":
    "Quin को अपनी पसंद और अपने काम का कॉन्टेक्स्ट याद रखने दें।",
  "occupationOnboarding.migration": "बातचीत माइग्रेट करें",
  "occupationOnboarding.migrationDescription":
    "Claude Code से बातचीत का इतिहास माइग्रेट करें",
  "occupationOnboarding.modeDescription":
    "आप चाहते हैं कि Quin अपने काम की प्रक्रिया कैसे दिखाए?",
  "occupationOnboarding.modeTitle": "अपना UI मोड चुनें",
  "occupationOnboarding.office": "ऑफ़िस पेशेवर",
  "occupationOnboarding.officeMode": "ऑफ़िस मोड",
  "occupationOnboarding.officeModeDescription":
    "मेरा ध्यान टास्क की प्रगति और नतीजों पर रहता है। मुझे कोड, कमांड आउटपुट या दूसरी तकनीकी जानकारी देखने की ज़रूरत नहीं है।",
  "occupationOnboarding.operations": "संचालन / वाणिज्य / ग्राहक सेवा",
  "occupationOnboarding.other": "अन्य पेशे",
  "occupationOnboarding.preferences":
    "अपने काम के असिस्टेंट को अपनी पसंद के अनुसार ढालें",
  "occupationOnboarding.preferencesDescription":
    "चुनें कि कौन-सी सुविधाएँ चालू करनी हैं।",
  "occupationOnboarding.product": "प्रोडक्ट / प्रोजेक्ट / समाधान",
  "occupationOnboarding.saving": "सहेजा जा रहा है...",
  "occupationOnboarding.skip": "छोड़ें",
  "occupationOnboarding.start": "शुरू करें",
  "occupationOnboarding.stepMode": "UI मोड",
  "occupationOnboarding.stepPreferences": "पसंद",
  "occupationOnboarding.stepRole": "आपका काम",
  "occupationOnboarding.student": "विद्यार्थी / शिक्षण / शोध",
  "occupationOnboarding.suggestions": "टास्क के सुझाव अपने आप दिखाना चालू करें",
  "occupationOnboarding.suggestionsDescription":
    "नई बातचीत में सुझाव दिखाएँ। किसी सुझाव पर क्लिक करें और वह संदेश बॉक्स में भर जाएगा।",
  "occupationOnboarding.suggestionsHeading": "सुझाए गए टास्क",
  "occupationOnboarding.title": "आप क्या काम करते हैं?",
  "offPeak.action.cancel": "टास्क रद्द करें",
  "offPeak.action.continue": "जारी रखें",
  "offPeak.action.continueHint":
    "अगर कतार के टिकट की अवधि समाप्त हो गई है, तो “जारी रखें” चुनने पर टास्क फिर से कतार के अंत में रखा जाएगा।",
  "offPeak.action.pause": "रोकें",
  "offPeak.action.pauseHint":
    "कतार की प्रतीक्षा अवधि से ज़्यादा देर तक रुके टास्क फिर से कतार में रखे जाएँगे।",
  "offPeak.badge.pausedPosition": "#{position} रुका हुआ",
  "offPeak.badge.queuePosition": "कतार में #{position}",
  "offPeak.boundSession.hint":
    "टास्क उस सेशन में चलता है। टास्क चलते समय सेशन रोकने पर टास्क रद्द हो जाएगा।",
  "offPeak.boundSession.label": "इस सेशन में चलता है: {title}",
  "offPeak.cancel.description":
    "“{title}” चलना बंद हो जाएगा। फ़ाइलों में इसके किए गए बदलाव बने रहेंगे।",
  "offPeak.cancel.title": "खाली समय का टास्क रद्द करें?",
  "offPeak.chatCreated.boundHint": "इस सेशन में चलता है",
  "offPeak.chatCreated.defaultTitle": "खाली समय का टास्क",
  "offPeak.chatCreated.open": "खाली समय के टास्क पर जाएँ",
  "offPeak.chatCreated.queued":
    "खाली समय के कंप्यूट संसाधनों के लिए कतार में है",
  "offPeak.chatCreated.queuedAt": "कतार में #{position}",
  "offPeak.create.availabilityUnavailable":
    "उपलब्धता की पुष्टि नहीं हो सकी। रीफ़्रेश करके फिर कोशिश करें।",
  "offPeak.create.codingPlanOnly": "केवल Coding Plan यूज़र के लिए",
  "offPeak.create.codingPlanToast":
    "खाली समय के टास्क केवल Coding Plan सब्सक्राइबर के लिए उपलब्ध हैं।",
  "offPeak.create.defaultTitle": "बिना शीर्षक",
  "offPeak.create.limitReachedAt":
    "मुफ़्त टियर की सीमा पूरी हो गई है। आप {time} बाद एक और टास्क बना सकते हैं।",
  "offPeak.create.remaining.hours": "{hours} घंटे",
  "offPeak.create.remaining.hoursMinutes": "{hours} घंटे {minutes} मिनट",
  "offPeak.create.remaining.lessThanMinute": "1 मिनट से कम",
  "offPeak.create.remaining.minutes": "{minutes} मिनट",
  "offPeak.create.submit": "खाली समय का टास्क बनाएँ",
  "offPeak.create.subtitle":
    "निर्देश तय करें और चुनें कि खाली समय में यह टास्क कैसे चलेगा।",
  "offPeak.create.title": "खाली समय का नया टास्क",
  "offPeak.createButton": "खाली समय का टास्क बनाएँ",
  "offPeak.delete.confirm": "खाली समय का टास्क हटाएँ",
  "offPeak.delete.description":
    "यह कार्रवाई वापस नहीं ली जा सकती। अगर टास्क अभी कतार में है या चल रहा है, तो वह तुरंत रुक जाएगा।",
  "offPeak.delete.title": "खाली समय का यह टास्क हटाएँ?",
  "offPeak.discard.confirm": "ड्राफ़्ट छोड़ें",
  "offPeak.discard.description":
    "खाली समय के मौजूदा टास्क में आपके किए गए बदलाव खो जाएँगे।",
  "offPeak.discard.title": "खाली समय के टास्क का ड्राफ़्ट छोड़ें?",
  "offPeak.edit.peakHoursWarning":
    "यह टास्क अधिक माँग वाले समय में चलता है, जिससे गड़बड़ी हो सकती है।",
  "offPeak.edit.save": "सहेजें",
  "offPeak.edit.subtitle":
    "निर्देश और खाली समय में टास्क चलाने का तरीका बदलें।",
  "offPeak.edit.title": "खाली समय का टास्क संपादित करें",
  "offPeak.error.generic": "खाली समय के टास्क पर कार्रवाई विफल हुई।",
  "offPeak.error.quota":
    "मुफ़्त टियर की सीमा पूरी हो गई है। बाद में फिर कोशिश करें।",
  "offPeak.error.unavailable":
    "खाली समय के टास्क की सेवा फ़िलहाल उपलब्ध नहीं है। बाद में फिर कोशिश करें।",
  "offPeak.form.fullAccessHint":
    "टास्क विफल होने की संभावना कम करने के लिए अनुमति को “पूरी पहुँच” पर सेट करें",
  "offPeak.form.instructionsLabel": "निर्देश",
  "offPeak.form.instructionsPlaceholder":
    "बताएँ कि Quin बैकग्राउंड में कौन-सा टास्क करे, अपेक्षित परिणाम क्या है और किन सीमाओं का ध्यान रखना है…",
  "offPeak.form.keepAwakeHint":
    "निष्क्रिय होने पर कंप्यूटर को स्लीप मोड में जाने से रोकें (यह स्विच पूरे डेस्कटॉप ऐप पर लागू होता है और सेटिंग्स → सामान्य में भी उपलब्ध है)।",
  "offPeak.form.keepAwakeLabel": "कंप्यूटर चालू रखें",
  "offPeak.form.modelLabel": "मॉडल",
  "offPeak.form.permissionWarning":
    "खाली समय के टास्क बिना निगरानी के चलते हैं। किसी कार्रवाई के लिए पुष्टि चाहिए तो टास्क आपके जवाब तक रुका रहेगा।",
  "offPeak.form.soonestAvailable": "सबसे पहला उपलब्ध समय",
  "offPeak.form.titleLabel": "टास्क का शीर्षक",
  "offPeak.form.titlePlaceholder": "जैसे, हर रात कोड रीफ़ैक्टर करना",
  "offPeak.goToSession": "सेशन पर जाएँ",
  "offPeak.history.col.instructions": "निर्देश",
  "offPeak.history.delete": "इतिहास हटाएँ",
  "offPeak.history.durationMinutes": "{count} मिनट",
  "offPeak.history.empty": "अभी तक कोई इतिहास नहीं है।",
  "offPeak.keepAwakeBanner":
    "जब Quin में चैट चल रही हो, तो कंप्यूटर को स्लीप मोड में जाने से रोकें।",
  "offPeak.list.empty":
    "अभी तक खाली समय का कोई टास्क नहीं है। कम माँग वाले समय में बिना अतिरिक्त शुल्क के चलाने के लिए एक टास्क बनाएँ।",
  "offPeak.modelSelection.repairRequired":
    "मॉडल की सेटिंग अपडेट करनी होगी। मॉडल फिर से चुनें और सहेजें।",
  "offPeak.nav.listUnavailable":
    "खाली समय के टास्क की सूची लोड नहीं हो सकी। रीफ़्रेश करके फिर कोशिश करें।",
  "offPeak.newTask.bannerText":
    "सब्सक्राइबर के लिए नई सुविधा: “खाली समय का टास्क” बनाएँ। अतिरिक्त कंप्यूटिंग क्षमता उपलब्ध होने पर हम आपका सौंपा हुआ टास्क मुफ़्त में पूरा करेंगे।",
  "offPeak.newTask.bannerTipText":
    "यह सुविधा केवल सब्सक्राइबर के लिए उपलब्ध है। इसे इस्तेमाल करने पर आपके सब्सक्रिप्शन प्लान का कोटा खर्च नहीं होता।",
  "offPeak.newTask.carousel.goToSlide":
    "खाली समय के टास्क के टेम्पलेट {index} पर जाएँ",
  "offPeak.newTask.template.customize.description":
    "टेम्पलेट छोड़ें और सीधे बताएँ कि आप क्या करना चाहते हैं।",
  "offPeak.newTask.template.customize.title": "कस्टमाइज़ करें",
  "offPeak.notify.completed.body": "“{title}” सफलतापूर्वक पूरा हुआ।",
  "offPeak.notify.completed.title": "खाली समय का टास्क पूरा हुआ",
  "offPeak.notify.failed.body": "गड़बड़ी के कारण “{title}” रुक गया।",
  "offPeak.notify.failed.title": "खाली समय का टास्क विफल हुआ",
  "offPeak.sectionTitle": "खाली समय के टास्क",
  "offPeak.sidebar.groupTitle": "खाली समय के टास्क",
  "offPeak.status.cancelled": "रद्द",
  "offPeak.status.completed": "सफल",
  "offPeak.status.failed": "विफल",
  "offPeak.status.paused": "रुका हुआ",
  "offPeak.status.queued": "खाली कंप्यूटिंग क्षमता की प्रतीक्षा में",
  "offPeak.status.running": "चल रहा है",
  "offPeak.tab.history": "इतिहास",
  "offPeak.tab.settings": "सेटिंग्स",
  "offPeak.tabs.idle": "खाली समय का टास्क",
  "offPeak.tabs.scheduled": "शेड्यूल्ड टास्क",
  "offPeak.templates.sectionTitle": "खाली समय के टास्क का टेम्पलेट",
  "offPeak.thought.enabled": "सक्षम",
  "offPeak.thought.high": "उच्च",
  "offPeak.thought.low": "कम",
  "offPeak.thought.max": "अधिकतम",
  "offPeak.thought.nothink": "बिना थिंकिंग",
  "offPeak.thought.off": "बंद",
  "onboarding.action.beginMigration": "माइग्रेशन शुरू करें",
  "onboarding.action.continue": "जारी रखें",
  "onboarding.agentSettings.categoryToggleAllAria":
    "सभी एजेंटों के लिए {category} चुनें या चयन हटाएँ",
  "onboarding.agentSettings.empty":
    "अभी इम्पोर्ट करने के लिए कुछ नहीं है। फिर से स्कैन करें या माइग्रेशन के बिना आगे बढ़ें।",
  "onboarding.agentSettings.providersToggleAllAria":
    "सभी एजेंटों के मॉडल प्रोवाइडर चुनें या उनका चयन हटाएँ",
  "onboarding.agentsFile.confirmAction": "ओवरराइट करके माइग्रेट करें",
  "onboarding.agentsFile.confirmDescription":
    "Quin {source} को {target} में कॉपी करेगा।\nअगर टारगेट फ़ाइल पहले से मौजूद है, तो Quin का डिफ़ॉल्ट AGENTS कॉन्फ़िगरेशन ओवरराइट हो जाएगा।",
  "onboarding.agentsFile.confirmTitle": "डिफ़ॉल्ट AGENTS.md को ओवरराइट करें?",
  "onboarding.agentsFile.copyTitle": "CLAUDE.md को AGENTS.md में कॉपी करें",
  "onboarding.agentsFile.error":
    "AGENTS.md के माइग्रेशन की स्थिति जाँची नहीं जा सकी: {error}",
  "onboarding.agentsFile.loading": "जाँच जारी है...",
  "onboarding.agentsFile.missingSource":
    "~/.claude/CLAUDE.md नहीं मिली, इसलिए Claude की यूज़र मेमोरी माइग्रेट नहीं की जा सकती।",
  "onboarding.agentsFile.sourceLabel": "स्रोत",
  "onboarding.agentsFile.targetLabel": "टारगेट",
  "onboarding.dialog.description": "अपना पहला सत्र कैसे शुरू करना है, चुनें।",
  "onboarding.dialog.title": "Quin Work में आपका स्वागत है",
  "onboarding.entry.back": "वापस",
  "onboarding.entry.baseUrl": "एंटरप्राइज़ पता",
  "onboarding.entry.baseUrlPlaceholder": "https://team.example.com",
  "onboarding.entry.brandSubtitle": "कंपनियों के लिए एजेंट वर्कस्पेस",
  "onboarding.entry.credentialHint":
    "क्रेडेंशियल केवल इस एंटरप्राइज़ इंस्टेंस के लिए उपयोग होते हैं; पासवर्ड इस डिवाइस पर संग्रहीत नहीं होता।",
  "onboarding.entry.description":
    "पर्सनल मोड पूरी तरह इसी डिवाइस पर चलता है। एंटरप्राइज़ मोड आपकी कंपनी की सेवा से जुड़ता है और व्यवस्थापक की नीति का पालन करता है।",
  "onboarding.entry.enterprise": "एंटरप्राइज़",
  "onboarding.entry.enterpriseDescription":
    "खातों, ज्ञान, कौशल और टीम सहयोग के लिए अपनी कंपनी की सेवा से जुड़ें।",
  "onboarding.entry.enterpriseFormDescription":
    "अपनी कंपनी द्वारा दिया गया सेवा पता और खाता विवरण दर्ज करें।",
  "onboarding.entry.enterpriseTitle": "एंटरप्राइज़ से जुड़ें",
  "onboarding.entry.eyebrow": "पहला प्रारंभ",
  "onboarding.entry.hidePassword": "पासवर्ड छिपाएँ",
  "onboarding.entry.invalidCredentials": "खाता या पासवर्ड गलत है।",
  "onboarding.entry.invalidUrl":
    "http:// या https:// वाला मान्य एंटरप्राइज़ पता दर्ज करें।",
  "onboarding.entry.loggingIn": "कनेक्ट हो रहा है…",
  "onboarding.entry.login": "वर्कस्पेस में साइन इन करें",
  "onboarding.entry.password": "पासवर्ड",
  "onboarding.entry.passwordPlaceholder": "अपनी कंपनी का पासवर्ड दर्ज करें",
  "onboarding.entry.personal": "पर्सनल",
  "onboarding.entry.personalDescription":
    "कंपनी खाते की आवश्यकता नहीं। वर्कस्पेस, सत्र और मॉडल सेटिंग्स इसी डिवाइस पर रहते हैं।",
  "onboarding.entry.privacyHint":
    "पर्सनल फ़ाइलें और सत्र इसी डिवाइस पर रहते हैं। नेटवर्क अनुरोध केवल तब होते हैं जब आप कोई क्लाउड सुविधा उपयोग करते हैं।",
  "onboarding.entry.rateLimited": "बहुत अधिक प्रयास। बाद में फिर प्रयास करें।",
  "onboarding.entry.required": "एंटरप्राइज़ पता, खाता और पासवर्ड दर्ज करें।",
  "onboarding.entry.showPassword": "पासवर्ड दिखाएँ",
  "onboarding.entry.title": "काम करने का तरीका चुनें",
  "onboarding.entry.unreachable":
    "एंटरप्राइज़ सेवा तक नहीं पहुँचा जा सका। पता और नेटवर्क जाँचें।",
  "onboarding.entry.username": "खाता",
  "onboarding.entry.usernamePlaceholder": "ईमेल या उपयोगकर्ता नाम",
  "onboarding.finish.currentAgentsFile": "AGENTS.md माइग्रेट हो रही है",
  "onboarding.finish.currentSettings": "एजेंट सेटिंग्स इम्पोर्ट हो रही हैं",
  "onboarding.finish.currentWorkspace":
    "{workspace} से सेशन माइग्रेट हो रहे हैं",
  "onboarding.finish.done": "माइग्रेशन पूरा हुआ",
  "onboarding.finish.ready": "आगे बढ़ने से पहले इम्पोर्ट किए गए आइटम देखें।",
  "onboarding.finish.summary.agentsFile": "AGENTS.md",
  "onboarding.finish.summary.label.failed": "विफल",
  "onboarding.finish.summary.label.imported": "इम्पोर्ट हुए",
  "onboarding.finish.summary.label.skipped": "छोड़े गए",
  "onboarding.finish.summary.sessions": "सेशन माइग्रेशन",
  "onboarding.finish.summary.sessions.detail":
    "इम्पोर्ट हुए: {imported}, छोड़े गए: {skipped}, विफल: {failed}।",
  "onboarding.finish.summary.settings": "सेटिंग्स का इम्पोर्ट",
  "onboarding.finish.summary.settings.detail":
    "इम्पोर्ट हुए: {imported}, छोड़े गए: {skipped}, विफल: {failed}।",
  "onboarding.footer.helper":
    "कभी भी छोड़ें और बाद में सेटिंग्स से माइग्रेशन जारी रखें।",
  "onboarding.footer.selection": "{count} आइटम चुने गए",
  "onboarding.footer.workspaceSelection": "{count} वर्कस्पेस चुने गए",
  "onboarding.migration.confirmCloseConfirm": "फिर भी बंद करें",
  "onboarding.migration.confirmCloseDescription":
    "इतिहास का माइग्रेशन अभी जारी है। अभी बंद करने से इम्पोर्ट की मौजूदा प्रक्रिया रुक जाएगी। फिर भी बंद करें?",
  "onboarding.migration.confirmCloseTitle": "माइग्रेशन अभी जारी है",
  "onboarding.migration.progress": "माइग्रेशन जारी है... {progress}%",
  "onboarding.migration.ready": "माइग्रेशन की योजना तैयार हो रही है...",
  "onboarding.sessions.chooseWorkspace": "वर्कस्पेस चुनें",
  "onboarding.sessions.count": "{count} सेशन",
  "onboarding.sessions.empty":
    "अभी कोई वर्कस्पेस नहीं है। लोकल इतिहास स्कैन करें, फिर माइग्रेट करने के लिए वर्कस्पेस चुनें।",
  "onboarding.sessions.unlimited": "असीमित",
  "onboarding.step.agentSettings": "एजेंट सेटिंग्स",
  "onboarding.step.agentsFile": "AGENTS.md",
  "onboarding.step.commandsImport": "कमांड",
  "onboarding.step.legacyImport": "पुराना डेटा आयात करें",
  "onboarding.step.mcpImport": "MCP सर्वर",
  "onboarding.step.migration": "माइग्रेशन",
  "onboarding.step.pluginsImport": "प्लगइन",
  "onboarding.step.session": "सेशन",
  "onboarding.step.skillsImport": "स्किल्स",
  "onboarding.stepDescription.agentSettings":
    "चुनें कि किन एजेंटों के मॉडल प्रोवाइडर इम्पोर्ट करने हैं।",
  "onboarding.stepDescription.commandsImport":
    "अंतिम माइग्रेशन से पहले बाहरी एजेंटों से चुने हुए कमांड इम्पोर्ट करें।",
  "onboarding.stepDescription.legacyImport":
    "अंतिम माइग्रेशन से पहले, पुरानी डेटा निर्देशिका से सत्र, कार्य सूचकांक, कौशल, वर्कफ़्लो और मेमोरी एक बार में कॉपी करें।",
  "onboarding.stepDescription.mcpImport":
    "बाहरी एजेंटों के कॉन्फ़िगरेशन से चुनी हुई MCP सर्वर परिभाषाएँ इम्पोर्ट करें।",
  "onboarding.stepDescription.migration":
    "माइग्रेशन शुरू करें और Quin के चुने हुए आइटम इम्पोर्ट करने तक इंतज़ार करें।",
  "onboarding.stepDescription.pluginsImport":
    "अंतिम माइग्रेशन से पहले बाहरी एजेंटों से चुने हुए प्लगइन इम्पोर्ट करें।",
  "onboarding.stepDescription.session":
    "स्कैन के नतीजे देखें और माइग्रेट करने के लिए सेशन और वर्कस्पेस चुनें।",
  "onboarding.stepDescription.skillsImport":
    "अंतिम माइग्रेशन से पहले बाहरी एजेंटों से चुनी हुई स्किल्स इम्पोर्ट करें।",
  "onboarding.welcome.eyebrow": "पहली बार सेटअप",
  "onboarding.welcome.helper":
    "मौजूदा टूल सेटिंग्स अभी आयात करें, या छोड़कर बाद में सेटिंग्स से करें।",
  "onboarding.welcome.migrate": "माइग्रेशन गाइड",
  "onboarding.welcome.start": "Quin Work शुरू करें",
  "onboarding.welcome.title": "Quin Work में आपका स्वागत है",
  "onboarding.wizard.label": "माइग्रेशन गाइड",
  "personalization.customInstructions": "कस्टम निर्देश",
  "personalization.customInstructions.description":
    "Quin Work के लिए कुछ नियम तय करें — हर कार्य पर लागू",
  "personalization.customInstructions.placeholder": "जैसे पहले निष्कर्ष दें…",
  "personalization.customInstructions.placeholderLabel": "कस्टम निर्देश",
  "personalization.greeting": "स्वागत पंक्ति लोड हो रही है",
  "personalization.greeting.placeholder":
    "बातचीत लोड होते समय एक सौहार्दपूर्ण पंक्ति",
  "personalization.identity": "नामकरण और पहचान",
  "personalization.identity.description":
    "Quin Work आपको कैसे संबोधित करता है, और उसका अपना नाम",
  "personalization.longTermMemory": "Quin Work दीर्घकालिक मेमोरी",
  "personalization.longTermMemory.placeholder":
    "खाली — संपादित करने के लिए क्लिक करें",
  "personalization.persona": "Quin Work पर्सोना",
  "personalization.persona.placeholder":
    "Quin Work के पर्सोना और चरित्र का वर्णन करें…",
  "personalization.replyStyle": "उत्तर शैली",
  "personalization.replyStyle.description":
    "Quin Work के उत्तरों का डिफ़ॉल्ट लहजा चुनें",
  "personalization.style.blunt": "सीधी बात",
  "personalization.style.blunt.hint":
    "संक्षिप्त, बिना लाग-लपेट, सीधे मुद्दे पर",
  "personalization.style.coaching": "मार्गदर्शक",
  "personalization.style.coaching.hint": "सवालों से सोच का मार्गदर्शन",
  "personalization.style.default": "डिफ़ॉल्ट",
  "personalization.style.default.hint": "कोई विशेष शैली नहीं",
  "personalization.style.efficient": "कुशल",
  "personalization.style.efficient.hint": "कम शब्द, अधिक जानकारी",
  "personalization.style.friendly": "मित्रवत",
  "personalization.style.friendly.hint": "गर्मजोश, सहज, प्रोत्साहक",
  "personalization.style.imaginative": "कल्पनाशील",
  "personalization.style.imaginative.hint": "रचनात्मक, उपमाओं का शौकीन",
  "personalization.style.professional": "पेशेवर",
  "personalization.style.professional.hint": "स्पष्ट, सटीक, भरोसेमंद",
  "personalization.style.sarcastic": "व्यंग्यपूर्ण",
  "personalization.style.sarcastic.hint": "तीखा हास्य, कभी चोट नहीं",
  "planTool.guidance.enterMode": "प्लान मोड चालू हो गया",
  "planTool.panel.badge": "प्लान पैनल",
  "planTool.panel.collapse": "प्लान समेटें",
  "planTool.panel.copied": "प्लान कॉपी हो गया",
  "planTool.panel.copy": "प्लान कॉपी करें",
  "planTool.panel.currentMode": "मोड: {mode}",
  "planTool.panel.empty": "अभी कोई संरचित स्टेप नहीं है।",
  "planTool.panel.expand": "प्लान का विस्तार करें",
  "planTool.panel.modeActions": "मोड बदलें",
  "planTool.panel.modeSwitchFailed": "मोड नहीं बदला जा सका: {message}",
  "planTool.panel.open": "प्लान साइड पैनल में खोलें",
  "planTool.panel.planTab": "प्लान",
  "planTool.panel.rawTab": "मूल डेटा",
  "planTool.panel.syncing": "प्लान सिंक हो रहा है...",
  "planTool.panel.viewFull": "पूरा प्लान देखें",
  "plugin.discovery.confirmTitle": "आधिकारिक तौर पर सुझाया गया प्लगइन",
  "plugin.discovery.enable": "चालू करें",
  "plugin.discovery.enableInWorkspace": "इस वर्कस्पेस में चालू करें",
  "plugin.discovery.install": "इंस्टॉल करें",
  "plugin.discovery.installAndEnable":
    "इंस्टॉल करें और इस वर्कस्पेस में चालू करें",
  "plugin.discovery.official": "Quin का आधिकारिक मार्केटप्लेस",
  "plugin.discovery.responseFailed":
    "आपका चयन सबमिट नहीं हो सका। फिर कोशिश करें।",
  "plugin.discovery.skip": "छोड़ें",
  "plugin.discovery.userInstall":
    "इंस्टॉल किए गए प्लगइन इस उपयोगकर्ता के लिए सहेजे जाते हैं। इनके इस्तेमाल के लिए कॉन्फ़िगरेशन या अनुमति की ज़रूरत पड़ सकती है।",
  "plugin.discovery.workspaceEnable":
    "इस प्लगइन को मौजूदा वर्कस्पेस में चालू करें।",
  "plugin.discovery.workspaceInstall":
    "प्लगइन इंस्टॉल करें और इसे इस वर्कस्पेस में चालू करें। दूसरे वर्कस्पेस की सेटिंग नहीं बदलेंगी। इसे इस्तेमाल करने के लिए कॉन्फ़िगरेशन या अनुमति की ज़रूरत पड़ सकती है।",
  "pluginCreator.add": "जोड़ें",
  "pluginCreator.addMarketplace": "प्लगइन मार्केटप्लेस जोड़ें",
  "pluginCreator.create": "प्लगइन बनाएँ",
  "pluginCreator.unavailable":
    "Plugin Creator उपलब्ध नहीं है। कनेक्शन जाँचें, फिर मार्केटप्लेस में Plugin Creator को चालू या बहाल करके दोबारा कोशिश करें।",
  "pluginUi.followUp.cancel": "रद्द करें",
  "pluginUi.followUp.description":
    "यह संदेश प्लगइन {name} से आया है। भेजने से पहले आप इसे बदल सकते हैं।",
  "pluginUi.followUp.send": "भेजें",
  "pluginUi.followUp.title": "एक प्लगइन आपके नाम से संदेश भेजना चाहता है",
  "pluginUi.fromPlugin": "प्लगइन {name} से",
  "pluginUi.loadFailed": "प्लगइन UI लोड नहीं हो सका।",
  "pluginUi.loading": "प्लगइन UI लोड हो रहा है...",
  "pluginUi.modelContext.label": "प्लगइन कॉन्टेक्स्ट",
  "pluginUi.modelContext.remove": "प्लगइन कॉन्टेक्स्ट हटाएँ",
  "pluginUi.openInSidePane": "साइड पैनल में खोलें",
  "pluginUi.openedInSidePane": "साइड पैनल में खोला गया",
  "pluginUi.pin": "पैनल फैला हुआ रखें",
  "pluginUi.retry": "फिर लोड करें",
  "pluginUi.unpin": "पैनल को फैला हुआ रखने का विकल्प बंद करें",
  "plugins.startupTimeout.notice":
    "प्लगइन लोड होने का समय समाप्त हो गया, इसलिए इस बार प्लगइन बंद रहेंगे। फिर प्रयास करने के लिए Quin Work पुनः आरंभ करें।",
  "postUpdateReleaseNotes.acknowledge": "ठीक है",
  "postUpdateReleaseNotes.title": "रिलीज़ नोट्स",
  "preinstalledTools.agentEnabled":
    "एजेंट प्रीइंस्टॉल किया गया वर्शन इस्तेमाल करता है",
  "preinstalledTools.agentEnabledDescription":
    "इसे बंद करें ताकि एजेंट इस कंप्यूटर पर पहले से इंस्टॉल किए गए {name} का इस्तेमाल कर सके।",
  "preinstalledTools.autoInstall": "ऑटोमैटिक प्रीइंस्टॉल",
  "preinstalledTools.autoInstallDescription":
    "Quin शुरू होने पर बैकग्राउंड में टूल तैयार करें। इसे बंद करने पर आगे ऑटोमैटिक डाउनलोड नहीं होंगे। इंस्टॉल किए गए टूल उपलब्ध रहेंगे।",
  "preinstalledTools.cancel": "डाउनलोड रद्द करें",
  "preinstalledTools.commandFailed":
    "कार्रवाई पूरी नहीं हो सकी। फिर कोशिश करें।",
  "preinstalledTools.currentInfo": "अभी वर्शन {current} इस्तेमाल हो रहा है।",
  "preinstalledTools.delete": "हटाएँ",
  "preinstalledTools.deleteAutoNotice":
    "ऑटोमैटिक प्रीइंस्टॉल चालू होने पर Quin अगली बार शुरू होते ही इसे फिर से डाउनलोड करेगा।",
  "preinstalledTools.deleteCancel": "रद्द करें",
  "preinstalledTools.deleteDescription":
    "इससे डिस्क पर लगभग {size} GB जगह खाली होगी।",
  "preinstalledTools.deleteNotice.python":
    "एजेंट के जोड़े गए Python पैकेज भी हटा दिए जाएँगे।",
  "preinstalledTools.deleteTitle": "{name} हटाएँ?",
  "preinstalledTools.deletionBlocked":
    "एजेंट अभी {name} इस्तेमाल कर रहा है। बाद में फिर कोशिश करें।",
  "preinstalledTools.description":
    "दस्तावेज़ों से जुड़े कामों के लिए ये टूल इस कंप्यूटर पर इंस्टॉल किए गए हैं।",
  "preinstalledTools.download": "डाउनलोड करें",
  "preinstalledTools.downloadInfo": "{loaded} / {total} MB डाउनलोड हो रहा है",
  "preinstalledTools.entryOutOfSync":
    "आपकी सेटिंग सहेज ली गई है, लेकिन अभी लागू नहीं हुई है। फिर कोशिश करें।",
  "preinstalledTools.error.checksum":
    "डाउनलोड की गई फ़ाइल खराब है। फिर कोशिश करें।",
  "preinstalledTools.error.disk-space":
    "डिस्क पर पर्याप्त जगह नहीं है। लगभग {size} GB खाली जगह चाहिए।",
  "preinstalledTools.error.extract":
    "फ़ाइलें निकाली नहीं जा सकीं। फिर कोशिश करें।",
  "preinstalledTools.error.interrupted":
    "डाउनलोड बीच में रुक गया। फिर कोशिश करें।",
  "preinstalledTools.error.network":
    "डाउनलोड सर्वर से कनेक्ट नहीं हो सका। अपने नेटवर्क या प्रॉक्सी की सेटिंग जाँचें।",
  "preinstalledTools.error.runtime":
    "यह टूल इस कंप्यूटर पर नहीं चल सकता। सहायता → लॉग एक्सपोर्ट करें के ज़रिए समस्या की रिपोर्ट करें।",
  "preinstalledTools.error.unsupported":
    "इस सिस्टम के लिए अभी सपोर्ट उपलब्ध नहीं है।",
  "preinstalledTools.loadFailed":
    "प्रीइंस्टॉल किए गए टूल शुरू नहीं हो सके। Quin रीस्टार्ट करें और फिर कोशिश करें। समस्या बनी रहे तो सहायता → लॉग एक्सपोर्ट करें के ज़रिए इसकी रिपोर्ट करें।",
  "preinstalledTools.loading": "लोड हो रहा है...",
  "preinstalledTools.phase.checking":
    "जाँच हो रही है कि टूल चल सकता है या नहीं...",
  "preinstalledTools.phase.extracting": "फ़ाइलें निकाली जा रही हैं...",
  "preinstalledTools.phase.queued": "दूसरे टूल तैयार होने का इंतज़ार है...",
  "preinstalledTools.phase.verifying": "फ़ाइलों का सत्यापन हो रहा है...",
  "preinstalledTools.purpose.libreoffice":
    "दस्तावेज़ों को PDF में बदलने, प्रेज़ेंटेशन का फ़ॉर्मैट बदलने और स्प्रेडशीट फ़ॉर्मूलों की दोबारा गणना करने के लिए",
  "preinstalledTools.purpose.pandoc": "Word दस्तावेज़ों की सामग्री पढ़ता है",
  "preinstalledTools.purpose.poppler":
    "PDF पेजों को इमेज में बदलता है और टेक्स्ट निकालता है",
  "preinstalledTools.purpose.python":
    "दस्तावेज़ प्लगइन की स्क्रिप्ट चलाता है और स्प्रेडशीट, Word और PDF के लिए लाइब्रेरी उपलब्ध कराता है",
  "preinstalledTools.purpose.qpdf":
    "PDF फ़ाइलों को बाँटता, जोड़ता और एन्क्रिप्ट करता है, और उनकी मरम्मत करता है",
  "preinstalledTools.readyInfo": "वर्शन {version} · {size} GB इस्तेमाल में",
  "preinstalledTools.remoteNotice":
    "एक रिमोट वर्कस्पेस खुला है। इस डायलॉग से इस कंप्यूटर के टूल प्रबंधित होते हैं। रिमोट डिवाइस पर टूल इंस्टॉल नहीं होते।",
  "preinstalledTools.retry": "फिर कोशिश करें",
  "preinstalledTools.sizeInfo":
    "डाउनलोड के लिए लगभग {download} MB, इंस्टॉल होने के बाद {installed} GB",
  "preinstalledTools.status.failed": "तैयारी विफल रही",
  "preinstalledTools.status.not-installed": "इंस्टॉल नहीं है",
  "preinstalledTools.status.preparing": "तैयारी जारी है",
  "preinstalledTools.status.ready": "तैयार",
  "preinstalledTools.status.update-available": "अपडेट उपलब्ध है",
  "preinstalledTools.title": "प्रीइंस्टॉल किए गए टूल",
  "preinstalledTools.unavailable": "इस वर्शन में यह टूल अभी उपलब्ध नहीं है।",
  "preinstalledTools.update": "अपडेट करें",
  "preinstalledTools.updateInfo":
    "अभी वर्शन {current} इस्तेमाल हो रहा है। वर्शन {version} के लिए लगभग {download} MB डाउनलोड करना होगा और इंस्टॉल करने के लिए {installed} GB जगह चाहिए।",
  "preview.image.actions": "इमेज के विकल्प",
  "preview.image.addFailed":
    "इमेज नहीं जोड़ी जा सकी। पहले इस वर्कस्पेस में ऐसी चैट खोलें जिसमें बदलाव किए जा सकें।",
  "preview.image.added": "चैट में जोड़ दी गई",
  "preview.image.annotate": "ड्रॉ करें",
  "preview.image.copied": "इमेज कॉपी हो गई",
  "preview.image.copy": "इमेज कॉपी करें",
  "preview.image.copyFailed":
    "इमेज कॉपी नहीं हो सकी। क्लिपबोर्ड की अनुमति जाँचें और फिर कोशिश करें।",
  "preview.image.resetZoom": "ज़ूम रीसेट करें",
  "project.actions": "प्रोजेक्ट की कार्रवाइयाँ",
  "project.add": "जोड़ें",
  "project.addFolder": "प्रोजेक्ट में फ़ोल्डर जोड़ें",
  "project.addHost": "कनेक्शन जोड़ें",
  "project.addRemoteDevice": "रिमोट डिवाइस जोड़ें…",
  "project.addRemoteProject": "रिमोट प्रोजेक्ट जोड़ें",
  "project.addSourceFolder": "फ़ोल्डर जोड़ें",
  "project.archived": "आर्काइव किए गए",
  "project.back": "वापस",
  "project.backToCreate": "नया प्रोजेक्ट बनाने पर वापस जाएँ",
  "project.browse": "फ़ोल्डर चुनें",
  "project.browseHint": "Quin इन फ़ोल्डरों को पढ़ और संपादित कर सकता है",
  "project.cancel": "रद्द करें",
  "project.collapseAll": "सभी प्रोजेक्ट समेटें",
  "project.connect": "कनेक्ट करें",
  "project.connectAndBrowse": "कनेक्ट करें और फ़ोल्डर चुनें",
  "project.connectAndBrowseHint":
    "डिवाइस की स्थिति: {status}। Quin पहले कनेक्ट होगा।",
  "project.connectionUnavailable":
    "यह डिवाइस उपलब्ध नहीं है। सेटिंग्स में जाकर इसे फिर से कनेक्ट करें।",
  "project.create": "प्रोजेक्ट बनाएँ",
  "project.createTask": "नया टास्क",
  "project.delete": "प्रोजेक्ट हटाएँ",
  "project.description":
    "एक ही होस्ट के फ़ोल्डर एक साथ रखें। मौजूदा टास्क अपनी वर्किंग डायरेक्टरी का इस्तेमाल करते रहेंगे।",
  "project.device": "डिवाइस",
  "project.deviceSettings": "रिमोट डिवाइस की सेटिंग",
  "project.deviceStatus.connecting": "कनेक्ट हो रहा है",
  "project.deviceStatus.failed": "कनेक्शन विफल",
  "project.deviceStatus.offline": "ऑफ़लाइन",
  "project.deviceStatus.online": "ऑनलाइन",
  "project.deviceStatus.pending": "ध्यान दें",
  "project.edit": "प्रोजेक्ट संपादित करें",
  "project.gitChanges": "परिवर्तन",
  "project.existingOnDeviceAction": "साइडबार में जोड़ें",
  "project.existingOnDeviceHint": "क्या इस डिवाइस पर पहले से प्रोजेक्ट हैं?",
  "project.expandAll": "सभी प्रोजेक्ट फैलाएँ",
  "project.folderPath": "फ़ोल्डर का पाथ",
  "project.folders": "सोर्स फ़ोल्डर",
  "project.hasUnread": "प्रोजेक्ट में अपठित टास्क हैं",
  "project.hostRemoved":
    "इस डिवाइस को प्रोजेक्ट की सूची से हटा दिया गया है। फिर से कोई डिवाइस चुनें।",
  "project.legacySingleRoot": "एक फ़ोल्डर",
  "project.legacyUpgradeRequired":
    "प्रोजेक्ट बनाने और संपादित करने के लिए सर्वर अपग्रेड करें",
  "project.local": "लोकल",
  "project.localDescription":
    "अपने कंप्यूटर पर फ़ाइलें एडिट करें, रन करें और टेस्ट करें",
  "project.manual": "प्रोजेक्ट का क्रम",
  "project.name": "प्रोजेक्ट का नाम",
  "project.new": "नया प्रोजेक्ट",
  "project.next": "आगे",
  "project.noExistingProjects": "इस डिवाइस पर कोई मौजूदा प्रोजेक्ट नहीं है",
  "project.noFolders": "इस प्रोजेक्ट में कोई सोर्स फ़ोल्डर नहीं है",
  "project.offline": "ऑफ़लाइन",
  "project.pin": "पिन करें",
  "project.primary": "मुख्य फ़ोल्डर",
  "project.primaryBadge": "मुख्य",
  "project.primaryRootMissing":
    "इस प्रोजेक्ट का मुख्य फ़ोल्डर हटा दिया गया है या दूसरी जगह ले जाया गया है",
  "project.primaryRootUnavailable":
    "इस प्रोजेक्ट का मुख्य फ़ोल्डर ऐक्सेस नहीं किया जा सकता",
  "project.projectOrder": "प्रोजेक्ट का क्रम",
  "project.projects": "प्रोजेक्ट",
  "project.recent": "हाल की गतिविधि",
  "project.remote": "रिमोट",
  "project.remoteDescription": "कनेक्ट किए गए कंप्यूटर पर फ़ोल्डर चुनें",
  "project.removeEntry": "इस डिवाइस से हटाएँ",
  "project.removeFolder": "फ़ोल्डर हटाएँ",
  "project.removeHost": "कनेक्शन हटाएँ",
  "project.restore": "प्रोजेक्ट बहाल करें",
  "project.restoreDescription":
    "हटाया गया प्रोजेक्ट {name} भी इन्हीं फ़ोल्डर का इस्तेमाल करता है। उसे बहाल करें?",
  "project.save": "सहेजें",
  "project.selectHost": "रिमोट कनेक्शन चुनें",
  "project.setPrimary": "मुख्य फ़ोल्डर बनाएँ",
  "project.showMore": "और दिखाएँ",
  "project.sidebarDataSourceMissing": "प्रोजेक्ट डेटा प्लेन अभी जुड़ा नहीं है",
  "project.sort": "प्रोजेक्ट क्रमबद्ध करें",
  "project.switchDevice": "डिवाइस बदलें?",
  "project.switchDeviceDescription":
    "फ़ोल्डर का चयन साफ़ हो जाएगा। प्रोजेक्ट का नाम बना रहेगा।",
  "project.taskOrder": "टास्क का क्रम",
  "project.tasks": "टास्क",
  "project.thisComputer": "यह कंप्यूटर",
  "project.timeline": "टाइमलाइन",
  "project.trustFolderTitle": "क्या आप इस फ़ोल्डर पर भरोसा करते हैं?",
  "project.trustFoldersAndCreate": "फ़ोल्डरों पर भरोसा करें और प्रोजेक्ट बनाएँ",
  "project.trustFoldersAndRestore":
    "फ़ोल्डरों पर भरोसा करें और प्रोजेक्ट बहाल करें",
  "project.trustFoldersDescription":
    "आपकी मौजूदा अनुमतियों के अनुसार Quin इन फ़ोल्डरों की फ़ाइलें पढ़ और संपादित कर सकता है और कमांड चला सकता है। तभी आगे बढ़ें जब आपको सूची के हर फ़ोल्डर पर भरोसा हो।",
  "project.trustFoldersTitle": "क्या आप इन फ़ोल्डरों पर भरोसा करते हैं?",
  "project.type": "प्रोजेक्ट का प्रकार",
  "project.unpin": "अनपिन करें",
  "project.unresolved": "प्रोजेक्ट चुनें",
  "project.view": "व्यू फ़िल्टर करें",
  "project.viewByProject": "प्रोजेक्ट के अनुसार",
  "project.viewRecentlyUpdated": "हाल में अपडेट किए गए",
  "project.viewUnread": "अपठित",
  "project.worktrees": "Worktrees",
  "projectManagement.clearSearch": "खोज साफ़ करें",
  "projectManagement.clearSelection": "चयन साफ़ करें",
  "projectManagement.column.device": "डिवाइस",
  "projectManagement.column.lastActive": "आखिरी गतिविधि",
  "projectManagement.column.project": "प्रोजेक्ट",
  "projectManagement.column.sessions": "सेशन",
  "projectManagement.confirm.cancel": "रद्द करें",
  "projectManagement.confirm.data.calculating": "गणना हो रही है...",
  "projectManagement.confirm.data.checkpoints": "फ़ाइल चेकपॉइंट",
  "projectManagement.confirm.data.confirm": "प्रोजेक्ट और {size} डेटा हटाएँ",
  "projectManagement.confirm.data.description":
    "ये प्रोजेक्ट साइडबार और प्रोजेक्ट चुनने की सूची से हट जाएँगे। इस कंप्यूटर के {count} प्रोजेक्ट के {sessions} उनकी फ़ाइलों समेत हटा दिए जाएँगे। डिस्क पर मौजूद फ़ोल्डर नहीं बदलेंगे।",
  "projectManagement.confirm.data.descriptionOne":
    "यह प्रोजेक्ट साइडबार और प्रोजेक्ट चुनने की सूची से हट जाएगा। इस कंप्यूटर पर इस प्रोजेक्ट के {sessions} उनकी फ़ाइलों समेत हटा दिए जाएँगे। डिस्क पर मौजूद फ़ोल्डर नहीं बदलेंगे।",
  "projectManagement.confirm.data.memory": "मेमोरी",
  "projectManagement.confirm.data.noRestore":
    "इसके बाद इस कंप्यूटर के {count} प्रोजेक्ट बहाल नहीं किए जा सकेंगे।",
  "projectManagement.confirm.data.noRestoreOne":
    "इसके बाद इस कंप्यूटर का यह प्रोजेक्ट बहाल नहीं किया जा सकेगा।",
  "projectManagement.confirm.data.notDeleted":
    "आपके फ़ोल्डर और ऐप लॉग नहीं हटाए जाएँगे।",
  "projectManagement.confirm.data.notDeletedRemote":
    "आपके फ़ोल्डर, ऐप लॉग और {devices} पर मौजूद डेटा नहीं हटाए जाएँगे।",
  "projectManagement.confirm.data.note":
    "इस कंप्यूटर के {count} प्रोजेक्ट के सेशन, सेशन फ़ाइलें, चेकपॉइंट और मेमोरी।",
  "projectManagement.confirm.data.noteOne":
    "इस कंप्यूटर के प्रोजेक्ट के सेशन, सेशन फ़ाइलें, चेकपॉइंट और मेमोरी।",
  "projectManagement.confirm.data.option": "इनका Quin डेटा भी हटाएँ",
  "projectManagement.confirm.data.optionOne": "इसका Quin डेटा भी हटाएँ",
  "projectManagement.confirm.data.sessions": "{count} सेशन और उनकी फ़ाइलें",
  "projectManagement.confirm.data.sessionsOne": "1 सेशन और उसकी फ़ाइलें",
  "projectManagement.confirm.data.title":
    "{count} प्रोजेक्ट और उनका डेटा हटाएँ?",
  "projectManagement.confirm.data.titleOne": "1 प्रोजेक्ट और उसका डेटा हटाएँ?",
  "projectManagement.confirm.data.type": "पुष्टि करने के लिए {word} टाइप करें",
  "projectManagement.confirm.data.word": "डिलीट",
  "projectManagement.confirm.description":
    "ये प्रोजेक्ट साइडबार और प्रोजेक्ट चुनने की सूची से हट जाएँगे। इनके सेशन ({sessions}) ‘हाल के’ और खोज में मिलते रहेंगे। डिस्क पर मौजूद फ़ोल्डर नहीं बदलेंगे।",
  "projectManagement.confirm.descriptionOne":
    "यह प्रोजेक्ट साइडबार और प्रोजेक्ट चुनने की सूची से हट जाएगा। इसके सेशन ({sessions}) ‘हाल के’ और खोज में मिलते रहेंगे। डिस्क पर मौजूद फ़ोल्डर नहीं बदलेगा।",
  "projectManagement.confirm.remoteNote":
    "ये प्रोजेक्ट सिर्फ़ इस कंप्यूटर से हटेंगे। दूसरे क्लाइंट के लिए ये {device} पर उपलब्ध रहेंगे।",
  "projectManagement.confirm.remoteNoteOne":
    "यह प्रोजेक्ट सिर्फ़ इस कंप्यूटर से हटेगा। दूसरे क्लाइंट के लिए यह {device} पर उपलब्ध रहेगा।",
  "projectManagement.confirm.restoreLocal":
    "इस कंप्यूटर के प्रोजेक्ट बाद में इसी पेज पर ‘हटाए गए प्रोजेक्ट’ से बहाल किए जा सकते हैं।",
  "projectManagement.confirm.restoreRemote":
    "किसी रिमोट प्रोजेक्ट को वापस लाने के लिए बाद में उसे उसके डिवाइस से फिर जोड़ें।",
  "projectManagement.confirm.title": "{count} प्रोजेक्ट हटाएँ?",
  "projectManagement.confirm.titleOne": "1 प्रोजेक्ट हटाएँ?",
  "projectManagement.data.deletedToast":
    "{count} प्रोजेक्ट का डेटा हटाया गया · {size} जगह खाली हुई",
  "projectManagement.data.deletedToastOne":
    "1 प्रोजेक्ट का डेटा हटाया गया · {size} जगह खाली हुई",
  "projectManagement.data.progress":
    "{count} प्रोजेक्ट का डेटा हटाया जा रहा है...",
  "projectManagement.data.progressAmount": "{total} में से {done}",
  "projectManagement.data.progressOne":
    "1 प्रोजेक्ट का डेटा हटाया जा रहा है...",
  "projectManagement.data.removedToast":
    "{count} प्रोजेक्ट हटाए गए · {size} जगह खाली हुई",
  "projectManagement.data.removedToastOne":
    "1 प्रोजेक्ट हटाया गया · {size} जगह खाली हुई",
  "projectManagement.dismiss": "बंद करें",
  "projectManagement.empty": "अभी कोई प्रोजेक्ट नहीं है",
  "projectManagement.failure.purge":
    "{count} प्रोजेक्ट का डेटा हटाया नहीं जा सका: {name} — {reason}",
  "projectManagement.failure.purgeOne":
    "1 प्रोजेक्ट का डेटा हटाया नहीं जा सका: {name} — {reason}",
  "projectManagement.failure.remove":
    "{count} प्रोजेक्ट हटाए नहीं जा सके: {name} — {reason}",
  "projectManagement.failure.removeOne":
    "1 प्रोजेक्ट हटाया नहीं जा सका: {name} — {reason}",
  "projectManagement.failure.restore": "{name} को बहाल नहीं कर सके — {reason}",
  "projectManagement.failure.restoreOne":
    "{name} को बहाल नहीं कर सके — {reason}",
  "projectManagement.failure.undo":
    "{count} प्रोजेक्ट बहाल नहीं किए जा सके: {name} — {reason}",
  "projectManagement.failure.undoOne":
    "1 प्रोजेक्ट बहाल नहीं किया जा सका: {name} — {reason}",
  "projectManagement.filter.all": "सभी प्रोजेक्ट",
  "projectManagement.filter.unused": "इस्तेमाल में नहीं लगते · {count}",
  "projectManagement.filterLabel": "दिखाएँ",
  "projectManagement.intro":
    "प्रोजेक्ट हटाने पर वह साइडबार और प्रोजेक्ट चुनने की सूची से हट जाता है। उसके सेशन ‘हाल के’ और खोज में मिलते रहेंगे। डिस्क पर कुछ भी नहीं बदलेगा।",
  "projectManagement.loadFailed": "प्रोजेक्ट लोड नहीं हो सके",
  "projectManagement.loading": "प्रोजेक्ट लोड हो रहे हैं...",
  "projectManagement.manage": "प्रोजेक्ट प्रबंधित करें…",
  "projectManagement.moreRoots": "{count} और फ़ोल्डर",
  "projectManagement.moreRootsOne": "1 और फ़ोल्डर",
  "projectManagement.nav": "प्रोजेक्ट प्रबंधन",
  "projectManagement.never": "कभी नहीं",
  "projectManagement.noResults": "कोई मेल खाता प्रोजेक्ट नहीं मिला",
  "projectManagement.noUnused":
    "फिलहाल कोई ऐसा प्रोजेक्ट नहीं दिख रहा जो इस्तेमाल में न हो",
  "projectManagement.ofShown": "दिखाए गए {count} में से",
  "projectManagement.offline": "डिवाइस ऑफ़लाइन है",
  "projectManagement.pinned": "पिन किया गया",
  "projectManagement.projectsCount": "{count} प्रोजेक्ट",
  "projectManagement.projectsCountOne": "1 प्रोजेक्ट",
  "projectManagement.reason.empty": "कोई सेशन नहीं",
  "projectManagement.reason.idle": "{months} महीने से निष्क्रिय",
  "projectManagement.reason.missing": "फ़ोल्डर नहीं मिला",
  "projectManagement.removeOne": "हटाएँ…",
  "projectManagement.removeSelected": "{count} प्रोजेक्ट हटाएँ",
  "projectManagement.removeSelectedOne": "1 प्रोजेक्ट हटाएँ",
  "projectManagement.removed.title": "हटाए गए प्रोजेक्ट",
  "projectManagement.removed.when": "{time} हटाया गया",
  "projectManagement.removedToast": "{count} प्रोजेक्ट हटाए गए",
  "projectManagement.removedToastOne": "1 प्रोजेक्ट हटाया गया",
  "projectManagement.restore": "बहाल करें",
  "projectManagement.restoredToast": "{count} प्रोजेक्ट बहाल किए गए",
  "projectManagement.restoredToastOne": "1 प्रोजेक्ट बहाल किया गया",
  "projectManagement.retry": "फिर कोशिश करें",
  "projectManagement.review": "{count} प्रोजेक्ट की जाँच करें",
  "projectManagement.rowActions": "{name} के लिए कार्रवाइयाँ",
  "projectManagement.search": "प्रोजेक्ट, फ़ोल्डर या डिवाइस खोजें",
  "projectManagement.selectAll": "सभी चुनें",
  "projectManagement.selectProject": "{name} चुनें",
  "projectManagement.selected": "{count} चयनित",
  "projectManagement.sessionsCount": "{count} सेशन",
  "projectManagement.sessionsCountOne": "1 सेशन",
  "projectManagement.showMore": "{count} और दिखाएँ",
  "projectManagement.sort.lastActive": "आखिरी गतिविधि",
  "projectManagement.sort.name": "नाम",
  "projectManagement.sort.sessions": "सेशन की संख्या",
  "projectManagement.sortLabel": "क्रम का आधार",
  "projectManagement.suggestion.empty":
    "{count} प्रोजेक्ट में कोई सेशन नहीं है",
  "projectManagement.suggestion.emptyOne": "1 प्रोजेक्ट में कोई सेशन नहीं है",
  "projectManagement.suggestion.idle":
    "{count} प्रोजेक्ट कम से कम 90 दिन से निष्क्रिय हैं",
  "projectManagement.suggestion.idleOne":
    "1 प्रोजेक्ट कम से कम 90 दिन से निष्क्रिय है",
  "projectManagement.suggestion.missing":
    "{count} प्रोजेक्ट के फ़ोल्डर नहीं मिले",
  "projectManagement.suggestion.missingOne": "1 प्रोजेक्ट का फ़ोल्डर नहीं मिला",
  "projectManagement.suggestion.title":
    "लगता है कि {count} प्रोजेक्ट इस्तेमाल में नहीं हैं",
  "projectManagement.suggestion.titleOne":
    "लगता है कि 1 प्रोजेक्ट इस्तेमाल में नहीं है",
  "projectManagement.undo": "पूर्ववत करें",
  "projectManagement.unremovable": "यह प्रोजेक्ट यहाँ से हटाया नहीं जा सकता",
  "projectSelector.heroDescription":
    "वर्कस्पेस चुनें, जहाँ छोड़ा था वहीं से काम जारी रखें और इंटरफ़ेस साफ़-सुथरा रखें।",
  "projectSelector.heroTitle": "झटपट खोलें। काम पर ध्यान बनाए रखें।",
  "purchase.entry.loading": "प्लान लोड हो रहे हैं…",
  "purchase.entry.retry": "प्लान लोड नहीं हो सके। दोबारा कोशिश करें",
  "pwa.install.action": "इंस्टॉल करें",
  "pwa.install.description":
    "इसे ऐप के रूप में इंस्टॉल करें ताकि डेस्कटॉप से खोल सकें और ऑफ़लाइन रहते हुए जो पहले लोड किया है उसे पढ़ सकें।",
  "pwa.install.dismiss": "अभी नहीं",
  "pwa.install.iosHint":
    "Safari में, शेयर → होम स्क्रीन में जोड़ें पर टैप करके इंस्टॉल करें।",
  "pwa.install.title": "Quin Work इंस्टॉल करें",
  "pwa.update.action": "रिफ़्रेश",
  "pwa.update.description":
    "लागू करने के लिए रिफ़्रेश करें। आपका मौजूदा सत्र नहीं खोएगा।",
  "pwa.update.dismiss": "बाद में",
  "pwa.update.title": "नया संस्करण उपलब्ध है",
  "quickPick.command.addBrowserTab": "ब्राउज़र टैब जोड़ें",
  "quickPick.command.addReviewTab": "समीक्षा टैब जोड़ें",
  "quickPick.command.addTerminalTab": "टर्मिनल टैब जोड़ें",
  "quickPick.command.community": "समुदाय",
  "quickPick.command.feedback": "फ़ीडबैक",
  "quickPick.command.find": "टास्क खोजें",
  "quickPick.command.goBack": "पीछे जाएँ",
  "quickPick.command.goForward": "आगे जाएँ",
  "quickPick.command.login": "कनेक्ट करें",
  "quickPick.command.logout": "डिस्कनेक्ट करें",
  "quickPick.command.mcpServers": "MCP सर्वर",
  "quickPick.command.myTickets": "मेरा फ़ीडबैक",
  "quickPick.command.newTask": "नया टास्क",
  "quickPick.command.nextConversation": "अगला टास्क",
  "quickPick.command.openFile": "फ़ाइलें खोजें",
  "quickPick.command.openWorkspace": "वर्कस्पेस खोलें",
  "quickPick.command.personalization": "पर्सनलाइज़ेशन",
  "quickPick.command.previousConversation": "पिछला टास्क",
  "quickPick.command.productDocs": "उत्पाद के दस्तावेज़",
  "quickPick.command.settings": "सेटिंग्स",
  "quickPick.command.skills": "स्किल्स",
  "quickPick.command.switchThemeToDark": "डार्क थीम पर स्विच करें",
  "quickPick.command.switchThemeToLight": "लाइट थीम पर स्विच करें",
  "quickPick.command.toggleBrowserPanel": "ब्राउज़र पैनल दिखाएँ या छिपाएँ",
  "quickPick.command.toggleDiffPanel": "डिफ़ पैनल पर जाएँ",
  "quickPick.command.togglePreview": "प्रीव्यू दिखाएँ या छिपाएँ",
  "quickPick.command.toggleSidePane": "पैनल दिखाएँ या छिपाएँ",
  "quickPick.command.toggleSidebar": "साइडबार दिखाएँ या छिपाएँ",
  "quickPick.command.toggleTerminal": "टर्मिनल दिखाएँ या छिपाएँ",
  "quickPick.commandFailed": "कमांड विफल रहा: {error}",
  "quickPick.description": "इस वर्कस्पेस में उपलब्ध कमांड खोजें और चलाएँ।",
  "quickPick.empty": "कोई मेल खाता कमांड नहीं मिला।",
  "quickPick.find.description":
    "मौजूदा टास्क के संदेशों और फ़ाइलों में हुए बदलावों में खोजें।",
  "quickPick.find.empty.changes": "बदली गई फ़ाइलें खोजने के लिए टाइप करें",
  "quickPick.find.empty.conversation": "संदेश खोजने के लिए टाइप करें",
  "quickPick.find.next": "अगला परिणाम",
  "quickPick.find.noResults.changes": "फ़ाइलों में कोई बदलाव नहीं मिला",
  "quickPick.find.noResults.conversation": "कोई संदेश नहीं मिला",
  "quickPick.find.placeholder.changes": "फ़ाइलों में हुए बदलाव खोजें...",
  "quickPick.find.placeholder.conversation": "संदेश खोजें...",
  "quickPick.find.previous": "पिछला परिणाम",
  "quickPick.find.results": "{current} / {total} परिणाम",
  "quickPick.find.scope.changes": "फ़ाइलों में हुए बदलाव खोजें",
  "quickPick.find.scope.conversation": "संदेश खोजें",
  "quickPick.find.scope.tooltip": "खोज का दायरा बदलें: संदेश या फ़ाइलें",
  "quickPick.find.title": "टास्क में खोजें",
  "quickPick.placeholder": "कमांड टाइप करें",
  "quickPick.section.app": "ऐप्लिकेशन",
  "quickPick.section.chat": "चैट",
  "quickPick.section.config": "कॉन्फ़िगरेशन",
  "quickPick.section.configure": "कॉन्फ़िगर करें",
  "quickPick.section.navigation": "नेविगेशन",
  "quickPick.section.panel": "पैनल",
  "quickPick.section.panels": "पैनल",
  "quickPick.section.recommended": "अनुशंसित",
  "quickPick.section.suggested": "सुझाव",
  "quickPick.title": "कमांड पैलेट",
  "quin.error.CLAUDE_UNKNOWN_COMMAND":
    "Claude Code {command} को नहीं पहचानता। कमांड नाम जाँचें, या ऐसे Agent/skill पर जाएँ जो इसे समर्थित करता हो और फिर प्रयास करें।",
  "quin.error.CLAUDE_UNKNOWN_COMMAND_WITH_ARGS":
    "Claude Code {command} (args: {args}) को नहीं पहचानता। कमांड नाम जाँचें, या ऐसे Agent/skill पर जाएँ जो इसे समर्थित करता हो और फिर प्रयास करें।",
  "quin.error.MEDIA_BUDGET_CURRENT_ATTACHMENT_TOO_LARGE":
    "मौजूदा अटैचमेंट एक अनुरोध के लिए बहुत बड़े हैं। अटैचमेंट हटाएँ या संपीड़ित करें और फिर प्रयास करें।",
  "quin.error.MEDIA_BUDGET_CURRENT_IMAGE_TOO_LARGE":
    "मौजूदा छवि अटैचमेंट बहुत बड़े हैं। छवियाँ हटाएँ या संपीड़ित करें और फिर प्रयास करें।",
  "quin.error.MEDIA_BUDGET_CURRENT_VIDEO_TOO_LARGE":
    "मौजूदा वीडियो अटैचमेंट बहुत बड़े हैं। वीडियो हटाएँ या संपीड़ित करें और फिर प्रयास करें।",
  "quin.error.NO_ACTIVE_TASK_OWNER":
    "इस क्रिया के लिए कोई सक्रिय कार्य स्वामी उपलब्ध नहीं है।",
  "quin.error.OWNER_COMMAND_FAILED": "कार्य स्वामी यह क्रिया पूरी नहीं कर सका।",
  "quin.error.QUIN_BIGMODEL_TEAM_PLAN_MEMBER_REQUIRED":
    "मौजूदा मॉडल उपलब्ध नहीं है। जाँचें कि मौजूदा खाता प्रोजेक्ट सदस्य सूची में जोड़ा गया है या नहीं।",
  "quin.error.QUIN_RUNTIME_MODEL_UNAVAILABLE":
    "मौजूदा मॉडल अब उपलब्ध नहीं है। जारी रखने के लिए मौजूदा मॉडल सूची से उपलब्ध मॉडल चुनें।",
  "quin.error.STALE_TASK_OWNER_COMMAND":
    "यह क्रिया पुराने रन की है और अनदेखी की गई।",
  "quin.error.TASK_OWNED_BY_OTHER_HOST":
    "यह कार्य पहले से किसी अन्य जुड़े हुए दृश्य में चल रहा है।",
  "quin.error.modelSuspiciousEmpty":
    "मॉडल ने कोई सामग्री नहीं लौटाई (अक्सर समाप्त टोकन या प्लान समस्याओं के कारण)। कृपया फिर से भेजें।",
  "quin.error.providerBusiness.1005":
    "आज का मुफ़्त प्लान कोटा समाप्त हो गया है। अभी जारी रखने के लिए अपग्रेड करें, या कोटा रीसेट होने की प्रतीक्षा करें।",
  "quin.error.providerBusiness.1006":
    "आपका लॉगिन सत्र समाप्त हो गया है। कृपया फिर से साइन इन करें।",
  "quin.error.providerBusiness.2007":
    "अपस्ट्रीम सेवा अस्थायी रूप से उपलब्ध नहीं है। कृपया बाद में प्रयास करें।",
  "quin.error.providerBusiness.3001":
    "अनुरोध पैरामीटर अमान्य हैं। इनपुट जाँचें और फिर प्रयास करें।",
  "quin.error.providerBusiness.3002":
    "आप बहुत तेज़ी से अनुरोध भेज रहे हैं। कृपया बाद में प्रयास करें।",
  "quin.error.providerBusiness.3006":
    "मौजूदा मॉडल इस प्लान में शामिल नहीं है। अनुमत मॉडल पर जाएँ और फिर प्रयास करें।",
  "quin.error.providerBusiness.3007":
    "गेटवे सुरक्षा जाँच ने अनुरोध अस्वीकार कर दिया। बाद में प्रयास करें या सहायता से संपर्क करें।",
  "quin.error.providerBusiness.3008":
    "सिस्टम व्यस्त है। मॉडल बदलें, खाता अपग्रेड करें, या बाद में प्रयास करें।",
  "quin.error.providerBusiness.3009":
    "सिस्टम व्यस्त है। मॉडल बदलें, खाता अपग्रेड करें, या बाद में प्रयास करें।",
  "quin.error.providerBusiness.3010":
    "सिस्टम व्यस्त है। मॉडल बदलें, खाता अपग्रेड करें, या बाद में प्रयास करें।",
  "quin.error.providerBusiness.3102":
    "यह रन अधिकतम एकल-रन समय से बढ़ गया। जारी रखने के लिए ऑफ-पीक समय में नया कार्य बनाएँ।",
  "quin.error.providerBusiness.429":
    "आप बहुत तेज़ी से अनुरोध भेज रहे हैं। कृपया बाद में प्रयास करें।",
  "quin.initFailed": "AI एजेंट शुरू नहीं हो सका",
  "quin.unavailable": "AI एजेंट उपलब्ध नहीं",
  "remote.action.cancel": "कनेक्शन रद्द करें",
  "remote.action.confirm-identity": "नए डिवाइस के रूप में इस्तेमाल करें",
  "remote.action.connect": "कनेक्ट करें",
  "remote.action.credentials": "पासवर्ड दर्ज करें",
  "remote.action.details": "विवरण देखें",
  "remote.action.disconnect": "डिस्कनेक्ट करें",
  "remote.action.downgrade-server": "रिमोट डिवाइस को {version} पर स्विच करें",
  "remote.action.edit-auth": "पासवर्ड या प्राइवेट की बदलें",
  "remote.action.edit-host": "होस्ट संपादित करें",
  "remote.action.install": "इंस्टॉल करके कनेक्ट करें",
  "remote.action.none": "",
  "remote.action.retry": "फिर कोशिश करें",
  "remote.action.security": "सुरक्षा की जानकारी देखें",
  "remote.action.update-desktop": "डेस्कटॉप ऐप अपडेट करें",
  "remote.action.update-server": "रिमोट डिवाइस अपडेट करें",
  "remote.addAndConnect": "जोड़ें और कनेक्ट करें",
  "remote.backToConnection": "कॉन्फ़िगरेशन पर लौटें",
  "remote.background.cancel": "कनेक्शन रद्द करें",
  "remote.background.continue": "जारी रखें",
  "remote.background.ready": "कनेक्शन बन गया",
  "remote.background.review": "देखें या हल करें",
  "remote.boundaryHint":
    "यह कंप्यूटर ऑफ़लाइन होने पर भी रिमोट टास्क चलते रहते हैं।",
  "remote.cancelConnection": "कनेक्शन रद्द करें",
  "remote.chooseLater": "बाद में चुनें",
  "remote.collapseContinues":
    "पैनल समेटने पर कनेक्शन की प्रक्रिया बैकग्राउंड में जारी रहती है",
  "remote.connect": "कनेक्ट करें",
  "remote.connectedBanner": "{device} से कनेक्ट हो गया · {profile} · {version}",
  "remote.connectedConfirmDescription":
    "रिमोट कनेक्शन तैयार है, लेकिन अभी कोई डायरेक्टरी नहीं खोली गई है। अगर आप अभी वापस जाते हैं या यह विंडो बंद करते हैं, तो मौजूदा रिमोट सेशन हटा दिया जाएगा।",
  "remote.connectedConfirmTitle": "कनेक्टेड सेशन छोड़ें?",
  "remote.connectedSummary": "कनेक्शन तैयार है: {device}",
  "remote.connecting": "कनेक्ट हो रहा है...",
  "remote.connectingConfirmDescription":
    "रिमोट कनेक्शन अभी स्थापित हो रहा है। अगर आप अभी वापस जाते हैं या यह विंडो बंद करते हैं, तो कनेक्ट करने की मौजूदा कोशिश रद्द हो जाएगी।",
  "remote.connectingConfirmTitle": "मौजूदा कनेक्शन रोकें?",
  "remote.connectingHint": "{method} के ज़रिए कनेक्ट हो रहा है।",
  "remote.connectingStepDescription": "{method} के ज़रिए कनेक्ट हो रहा है…",
  "remote.connectingStepTitle": "कनेक्शन स्थापित करें",
  "remote.connectingSubtitleConnected":
    "{device} से कनेक्ट हो गया · अब डायरेक्टरी चुन सकते हैं",
  "remote.connectingSubtitleFailed":
    "कनेक्शन विफल रहा · फिर कोशिश करें या कॉन्फ़िगरेशन बदलकर दोबारा कोशिश करें",
  "remote.connectingSubtitleUpdating": "रिमोट सर्वर अपडेट हो रहा है",
  "remote.connectionCancelled": "रद्द किया गया",
  "remote.connectionLog": "कनेक्शन लॉग",
  "remote.connectionLogEmpty": "कनेक्शन आउटपुट का इंतज़ार है...",
  "remote.connectionLogLines": "पंक्तियाँ: {count}",
  "remote.connectionType": "कनेक्शन का प्रकार",
  "remote.continueInBackground": "बैकग्राउंड में जारी रखें",
  "remote.conversation.draft": "न भेजा गया ड्राफ़्ट",
  "remote.conversation.placeholder":
    "डिवाइस डिस्कनेक्ट है। यह बातचीत जारी रखने के लिए फिर से कनेक्ट करें।",
  "remote.conversation.reconnect": "फिर से कनेक्ट करें",
  "remote.conversation.sendUnavailable":
    "डिवाइस डिस्कनेक्ट है। संदेश भेजना संभव नहीं है।",
  "remote.conversation.tasksContinue":
    "डिवाइस पर पहले से चल रहे टास्क चलते रहेंगे।",
  "remote.conversation.unavailable": "काम जारी रखने के लिए फिर से कनेक्ट करें।",
  "remote.copyLog": "लॉग कॉपी करें",
  "remote.description":
    "SSH, Server, WSL या Docker से रिमोट वर्कस्पेस से जुड़ें, फिर मौजूदा विंडो में एक निर्देशिका चुनें।",
  "remote.deviceChat": "इस डिवाइस पर चैट करें",
  "remote.deviceConnectChat": "कनेक्ट करें और चैट करें",
  "remote.deviceIdentify": "कनेक्ट करें",
  "remote.deviceReconnect": "कनेक्ट करें",
  "remote.deviceReinstall": "फिर से इंस्टॉल करें और कनेक्ट करें",
  "remote.deviceStepDescription":
    "कोई सहेजा गया कनेक्शन चुनें या नया कनेक्शन जोड़ें।",
  "remote.deviceStepTitle": "रिमोट डिवाइस से कनेक्ट करें",
  "remote.directServer": "सर्वर से सीधा कनेक्शन",
  "remote.directory.willOpen": "{path} खुलेगा",
  "remote.dismissBoundaryHint": "सुझाव बंद करें",
  "remote.downgradeConfirm": "स्विच करें",
  "remote.downgradeConfirmDescription":
    "रिमोट Quin सेवा {current} से {version} पर स्विच होगी। यह इस डेस्कटॉप ऐप का वर्शन है। जो डिवाइस अभी भी डेस्कटॉप ऐप का नया वर्शन इस्तेमाल करते हैं, उन्हें कनेक्ट करते समय रिमोट डिवाइस को फिर से अपडेट करना होगा। हो सकता है कि पुराना वर्शन नए वर्शन में लिखी गई सामग्री पूरी तरह न दिखा पाए।",
  "remote.downgradeConfirmTitle": "रिमोट डिवाइस को {version} पर स्विच करें?",
  "remote.downgradedHint":
    "एक पुराने डेस्कटॉप ऐप ने इस रिमोट डिवाइस को {from} से मौजूदा वर्शन पर स्विच किया था। आपकी पुष्टि के बाद ही रिमोट डिवाइस अपडेट होगा।",
  "remote.error.authentication": "SSH प्रमाणीकरण विफल रहा",
  "remote.error.authentication.reason":
    "अपना SSH यूज़रनेम, पासवर्ड या प्राइवेट की जाँचें और फिर कोशिश करें।",
  "remote.error.authenticationUnsupported": "सर्वर को अतिरिक्त सत्यापन चाहिए",
  "remote.error.authenticationUnsupported.reason":
    "पासवर्ड के बाद यह सर्वर अतिरिक्त सत्यापन माँगता है, जैसे वन-टाइम कोड। लॉगिन करने के लिए सिर्फ़ पासवर्ड, प्राइवेट की और SSH एजेंट समर्थित हैं। पासवर्ड की जगह प्राइवेट की इस्तेमाल करें।",
  "remote.error.bindCanceled":
    "रिमोट वर्कस्पेस को जोड़ने की कार्रवाई रद्द कर दी गई।",
  "remote.error.bindCanceled.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.bindSessionMissing":
    "रिमोट वर्कस्पेस का सेशन अब उपलब्ध नहीं है। फिर से कनेक्ट करें और दोबारा कोशिश करें।",
  "remote.error.bindSessionMissing.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.connectionCanceled": "कनेक्शन रद्द कर दिया गया",
  "remote.error.connectionCanceled.reason":
    "कनेक्शन रद्द कर दिया गया। आप कभी भी फिर से कनेक्ट कर सकते हैं।",
  "remote.error.connectionClosed": "रिमोट कनेक्शन बंद हो गया",
  "remote.error.connectionClosed.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.connectionTimeout": "कनेक्शन का समय समाप्त हो गया",
  "remote.error.connectionTimeout.docker":
    "कंटेनर कनेक्शन का समय समाप्त हो गया",
  "remote.error.connectionTimeout.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.connectionTimeout.reason":
    "डिवाइस ने समय पर जवाब नहीं दिया। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
  "remote.error.connectionTimeout.wsl": "WSL कनेक्शन का समय समाप्त हो गया",
  "remote.error.connectionTimeout.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.credentialsRequired":
    "इस्तेमाल करने योग्य SSH पासवर्ड या प्राइवेट की उपलब्ध नहीं है। इनमें से कोई एक जोड़ने के लिए सेटिंग्स पर वापस जाएँ।",
  "remote.error.credentialsRequired.reason":
    "इस कनेक्शन का पासवर्ड या प्राइवेट की का पासफ़्रेज़ दर्ज करें।",
  "remote.error.details": "विवरण",
  "remote.error.downloadFailed": "डाउनलोड विफल रहा",
  "remote.error.downloadFailed.reason":
    "इंस्टॉलेशन पैकेज डाउनलोड नहीं हो पाया। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
  "remote.error.hostKeyChanged": "होस्ट की पहचान बदल गई है",
  "remote.error.hostKeyChanged.reason":
    "डिवाइस की पहचान सहेजे गए रिकॉर्ड से मेल नहीं खाती। ज्ञात होस्ट की सूची अपडेट करने से पहले अपने एडमिन से इसकी पुष्टि करें।",
  "remote.error.hostNotFound": "होस्ट नहीं मिला",
  "remote.error.hostNotFound.docker": "कंटेनर नहीं मिला",
  "remote.error.hostNotFound.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.hostNotFound.reason": "होस्टनेम जाँचें या IP पता आज़माएँ।",
  "remote.error.hostNotFound.wsl": "डिस्ट्रिब्यूशन नहीं मिला",
  "remote.error.hostNotFound.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.hostUnreachable": "होस्ट से कनेक्ट नहीं हो सका",
  "remote.error.hostUnreachable.docker": "कंटेनर ऐक्सेस नहीं हो पा रहा",
  "remote.error.hostUnreachable.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.hostUnreachable.reason":
    "डिवाइस का पता और पोर्ट जाँचें। सुनिश्चित करें कि डिवाइस चालू है और उससे कनेक्ट किया जा सकता है।",
  "remote.error.hostUnreachable.wsl":
    "WSL डिस्ट्रिब्यूशन ऐक्सेस नहीं हो पा रहा",
  "remote.error.hostUnreachable.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.installFailed": "रिमोट इंस्टॉलेशन विफल रहा",
  "remote.error.installFailed.docker": "कंटेनर इंस्टॉल नहीं हो सका",
  "remote.error.installFailed.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.installFailed.reason":
    "इंस्टॉलेशन पूरा नहीं हुआ। विवरण देखें और फिर कोशिश करें।",
  "remote.error.installFailed.wsl": "डिस्ट्रिब्यूशन इंस्टॉल नहीं हो सका",
  "remote.error.installFailed.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.permissionDenied": "रिमोट डिवाइस पर लिखने की अनुमति नहीं मिली",
  "remote.error.permissionDenied.docker": "कंटेनर में लिखने की अनुमति नहीं है",
  "remote.error.permissionDenied.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.permissionDenied.reason":
    "मौजूदा यूज़र इंस्टॉलेशन डायरेक्टरी में लिख नहीं सकता। डायरेक्टरी की अनुमतियाँ जाँचें।",
  "remote.error.permissionDenied.wsl":
    "डिस्ट्रिब्यूशन में लिखने की अनुमति नहीं है",
  "remote.error.permissionDenied.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.platformUnsupported": "इस डिवाइस का सिस्टम समर्थित नहीं है",
  "remote.error.platformUnsupported.reason":
    "रिमोट कनेक्शन x64 और arm64 पर Linux और macOS को सपोर्ट करते हैं। Windows पर WSL के ज़रिए कनेक्ट करें या Linux डिवाइस इस्तेमाल करें।",
  "remote.error.preflightFailed": "रिमोट एनवायरनमेंट की जाँच विफल रही",
  "remote.error.preflightFailed.docker":
    "कंटेनर के एनवायरनमेंट की जाँच विफल रही",
  "remote.error.preflightFailed.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.preflightFailed.reason":
    "डिवाइस इंस्टॉलेशन की ज़रूरतें पूरी नहीं करता। विवरण देखें।",
  "remote.error.preflightFailed.wsl":
    "डिस्ट्रिब्यूशन के एनवायरनमेंट की जाँच विफल रही",
  "remote.error.preflightFailed.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.recoveryBudgetExhausted":
    "{attempt}/{limit} कोशिशों के बाद कनेक्शन की स्वचालित बहाली रुक गई। दोबारा कोशिश करने के लिए मैन्युअल रूप से फिर से कनेक्ट करें।",
  "remote.error.recoveryBudgetExhausted.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.retryableHint": "आप बाद में फिर कोशिश कर सकते हैं।",
  "remote.error.retryableHint.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.sourceServerControlUnresponsive":
    "रिमोट सेवा जवाब नहीं दे रही है",
  "remote.error.sourceServerControlUnresponsive.reason":
    "रिमोट सेवा ने अनुरोध का जवाब नहीं दिया। डिवाइस में लॉगिन करके सेवा की जाँच करें, फिर कोशिश करें।",
  "remote.error.sourceServerDowngradeUnconfirmed":
    "रिमोट डिवाइस को नए वर्शन पर अपडेट किया गया था। इस कार्रवाई से वह डाउनग्रेड नहीं हुआ।",
  "remote.error.sourceServerDowngradeUnconfirmed.reason":
    "रिमोट डिवाइस का लेटेस्ट वर्शन जानने के लिए फिर से कनेक्ट करें।",
  "remote.error.sourceServerIdentityChangePending":
    "जिस डिवाइस से कनेक्ट हो रहे हैं, उसकी पहचान बदल गई है। पुष्टि करें कि इसे नए डिवाइस के रूप में इस्तेमाल करना है या नहीं।",
  "remote.error.sourceServerIdentityChangePending.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.sourceServerInstallRequired":
    "रिमोट डिवाइस पर Quin Server इंस्टॉल नहीं है। जारी रखने के लिए इंस्टॉलेशन की पुष्टि करें।",
  "remote.error.sourceServerInstallRequired.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.sourceServerRunningTasks":
    "रिमोट डिवाइस पर अभी भी टास्क चल रहे हैं। उनके पूरा होने का इंतज़ार करें या फ़ोर्स अपडेट की पुष्टि करें।",
  "remote.error.sourceServerRunningTasks.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.sourceServerStopFailed": "रिमोट सेवा बंद नहीं हुई",
  "remote.error.sourceServerStopFailed.reason":
    "रिमोट सेवा ठीक से बंद नहीं हुई। बाद में फिर कोशिश करें या सेवा की जाँच के लिए डिवाइस में लॉगिन करें।",
  "remote.error.sourceServerUpgradeRequired":
    "रिमोट डिवाइस Quin Desktop के इस वर्शन के साथ संगत नहीं है। डिवाइस को अपग्रेड करना ज़रूरी है।",
  "remote.error.sourceServerUpgradeRequired.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.spaceInsufficient": "रिमोट डिवाइस पर पर्याप्त जगह नहीं है",
  "remote.error.spaceInsufficient.docker": "कंटेनर में जगह खत्म हो गई है",
  "remote.error.spaceInsufficient.docker.reason":
    "सुनिश्चित करें कि कंटेनर मौजूद है और चल रहा है।",
  "remote.error.spaceInsufficient.reason":
    "डिवाइस की डिस्क पर जगह खाली करें और फिर कोशिश करें।",
  "remote.error.spaceInsufficient.wsl": "डिस्ट्रिब्यूशन में जगह खत्म हो गई है",
  "remote.error.spaceInsufficient.wsl.reason":
    "सुनिश्चित करें कि डिस्ट्रिब्यूशन इंस्टॉल है और शुरू हो सकता है।",
  "remote.error.unknown": "कनेक्शन विफल रहा",
  "remote.error.unknown.reason":
    "कनेक्ट नहीं हो पाया। फिर कोशिश करें या विवरण देखें।",
  "remote.error.uploadFailed": "अपलोड विफल रहा",
  "remote.error.uploadFailed.reason":
    "इंस्टॉलेशन पैकेज डिवाइस पर भेजा नहीं जा सका। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
  "remote.error.workspaceConfigConflict":
    "इस रिमोट डायरेक्टरी में कॉन्फ़िगरेशन में टकराव है। इन्हें अपने आप मर्ज नहीं किया जा सकता।",
  "remote.error.workspaceConfigConflict.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.workspaceDirectoryUnavailable":
    "रिमोट प्रोजेक्ट की डायरेक्टरी मौजूद नहीं है, फ़ोल्डर नहीं है या उसे ऐक्सेस नहीं किया जा सकता। डायरेक्टरी और अनुमतियाँ जाँचें, फिर दोबारा कोशिश करें।",
  "remote.error.workspaceDirectoryUnavailable.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.workspaceDirectoryUnresponsive":
    "प्रोजेक्ट फ़ोल्डर पढ़ते समय रिमोट डिवाइस ने 30 सेकंड तक जवाब नहीं दिया",
  "remote.error.workspaceDirectoryUnresponsive.reason":
    "अगर रिमोट डिवाइस Mac है, तो उस पर देखें कि फ़ोल्डर का ऐक्सेस देने का अनुरोध आया है या नहीं। अगर फ़ोल्डर नेटवर्क ड्राइव या बाहरी ड्राइव पर है, तो सुनिश्चित करें कि ड्राइव उपलब्ध है। फिर कोशिश करें।",
  "remote.error.workspaceMigrationPlanDiverged":
    "माइग्रेशन रुका हुआ था और इस दौरान वर्कस्पेस की एक नई पहचान सामने आई। दोबारा कोशिश करने से पहले माइग्रेशन रिपोर्ट की समीक्षा करें।",
  "remote.error.workspaceMigrationPlanDiverged.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.workspaceSessionGenerationChanged":
    "माइग्रेशन रुका हुआ था और इस दौरान सेशन डेटाबेस की जनरेशन बदल गई। दोबारा कोशिश करने से पहले दर्ज की गई जनरेशन बहाल करें।",
  "remote.error.workspaceSessionGenerationChanged.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.error.workspaceTaskIdentityConflict":
    "इस रिमोट डायरेक्टरी में टास्क की पहचान में टकराव है। इन्हें अपने आप मर्ज नहीं किया जा सकता।",
  "remote.error.workspaceTaskIdentityConflict.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "remote.errorPanel.uploadFailedHint":
    "अगर टारगेट सर्वर पर इंटरनेट उपलब्ध है, तो “रिमोट सर्वर पर डाउनलोड करें” विकल्प आम तौर पर तेज़ होता है।",
  "remote.errorPanel.uploadFailedTitle": "एसेट अपलोड विफल रहा",
  "remote.errorRetry": "फिर कोशिश करें",
  "remote.goToDirectory": "डायरेक्टरी चुनने के लिए आगे बढ़ें",
  "remote.history.empty": "कोई मेल खाता सहेजा गया कनेक्शन नहीं मिला",
  "remote.infoUnavailable": "उपलब्ध नहीं है",
  "remote.installLocation": "इंस्टॉल करने का स्थान",
  "remote.installSize": "इंस्टॉलेशन पैकेज का आकार",
  "remote.installTarget": "टारगेट खाता",
  "remote.installVersion": "इंस्टॉल होने वाला वर्शन",
  "remote.kind.docker": "Docker",
  "remote.kind.docker.wizardDescription": "स्थानीय कंटेनर",
  "remote.kind.server": "सर्वर",
  "remote.kind.server.note":
    "सर्वर (चल रही Quin सेवा से सीधा कनेक्शन) का विकल्प केवल डेवलपमेंट बिल्ड में दिखता है।",
  "remote.kind.server.wizardDescription": "चल रही Quin Work सेवा",
  "remote.kind.ssh": "SSH",
  "remote.kind.ssh.wizardDescription": "रिमोट होस्ट",
  "remote.kind.wsl": "WSL",
  "remote.kind.wsl.wizardDescription": "Windows के लिए Linux सबसिस्टम",
  "remote.kindStepDescription":
    "इस वर्कस्पेस तक पहुँचने का तरीका चुनें, फिर संबंधित कनेक्शन सेटिंग्स के साथ आगे बढ़ें।",
  "remote.kindStepTitle": "तरीका चुनें",
  "remote.leaveConnectedSession": "सेशन छोड़ें",
  "remote.link.deviceHint": "कनेक्ट होने पर डिवाइस की जानकारी दिखेगी",
  "remote.link.devicePending": "रिमोट डिवाइस",
  "remote.link.local": "यह डिवाइस",
  "remote.link.localVersion": "Quin v{version}",
  "remote.log.dockerTarget": "Docker कंटेनर टारगेट: {container}",
  "remote.log.prepare":
    "विज़ार्ड के पैरामीटर जाँच लिए गए हैं। कनेक्शन अनुरोध तैयार हो रहा है।",
  "remote.log.requestingSession":
    "होस्ट प्रोसेस से रिमोट सेशन बनाने का अनुरोध किया जा रहा है...",
  "remote.log.sessionReady":
    "रिमोट सेशन सफलतापूर्वक बन गया है। अब आप डायरेक्टरी चुन सकते हैं।",
  "remote.log.sshTarget": "SSH टारगेट: {username}@{host}:{port}",
  "remote.manage": "प्रबंधित करें",
  "remote.methods": "कनेक्शन का तरीका",
  "remote.minimize": "समेटें — कनेक्ट होने की प्रक्रिया जारी रहेगी",
  "remote.minimized.connecting": "{device} से कनेक्ट हो रहा है…",
  "remote.minimized.device": "डिवाइस चुनना जारी रखें",
  "remote.minimized.directory": "{device} पर डायरेक्टरी चुनें",
  "remote.minimized.failed": "{device} से कनेक्शन विफल रहा",
  "remote.minimized.kind": "डिवाइस चुनना जारी रखें",
  "remote.minimized.resume":
    "कनेक्शन विज़ार्ड में जहाँ छोड़ा था, वहाँ से जारी रखने के लिए क्लिक करें",
  "remote.minimized.settings": "कनेक्शन सेटअप जारी रखें",
  "remote.minimized.waiting": "पुष्टि या जानकारी का इंतज़ार है",
  "remote.openWorkspaceHere": "यहाँ वर्कस्पेस खोलें",
  "remote.optionsLoadFailed":
    "लोकल रनटाइम विकल्प लोड नहीं हो सके। आप अब भी मान खुद दर्ज कर सकते हैं।",
  "remote.phase.channel": "डिवाइस से कनेक्ट करें",
  "remote.phase.channel.docker": "कंटेनर से कनेक्शन बन रहा है",
  "remote.phase.channel.ssh": "SSH होस्ट से कनेक्शन बन रहा है",
  "remote.phase.channel.wsl":
    "डिस्ट्रिब्यूशन शुरू हो रहा है और उससे कनेक्शन बन रहा है",
  "remote.phase.deploy": "Quin Server इंस्टॉल करें",
  "remote.phase.handshake": "शुरू करें और संगतता जाँचें",
  "remote.phase.identify": "डिवाइस की पहचान करें",
  "remote.phase.workspace": "प्रोजेक्ट फ़ोल्डर खोलें",
  "remote.phaseSub.channelEstablished": "डिवाइस से कनेक्ट हो गया",
  "remote.phaseSub.channelEstablished.docker": "कंटेनर से कनेक्ट हो गया",
  "remote.phaseSub.channelEstablished.ssh": "SSH होस्ट से कनेक्ट हो गया",
  "remote.phaseSub.channelEstablished.wsl": "डिस्ट्रिब्यूशन से कनेक्ट हो गया",
  "remote.phaseSub.deploySkipped":
    "रिमोट डिवाइस पर पहले से v{version} है · डिप्लॉयमेंट छोड़ दिया गया",
  "remote.phaseSub.deployUploading":
    "{file} अपलोड हो रही है · {sent} / {total}",
  "remote.phaseSub.deployWaitingConfirm":
    "इंस्टॉल करने की पुष्टि का इंतज़ार है…",
  "remote.phaseSub.downloading": "इंस्टॉलेशन पैकेज डाउनलोड हो रहा है",
  "remote.phaseSub.extracting": "सर्वर की फ़ाइलें निकाली जा रही हैं",
  "remote.phaseSub.handshakeDone": "systemd --user · पोर्ट {port}",
  "remote.phaseSub.identifyExisting": "डिवाइस {device} से कनेक्ट हो गया",
  "remote.phaseSub.identifyNew": "नया डिवाइस · Quin Server इंस्टॉल नहीं है",
  "remote.phaseSub.installed": "इंस्टॉल हो गया · कनेक्शन शुरू हो रहा है",
  "remote.phaseSub.readyOnline":
    "डिवाइस ऑनलाइन है · वर्कस्पेस का इतिहास तैयार है",
  "remote.phaseSub.restarting": "रिमोट सर्वर फिर से शुरू हो रहा है",
  "remote.phaseSub.uploadFailed": "इंस्टॉलेशन विफल रहा: {reason}",
  "remote.phaseSub.uploading": "आर्काइव अपलोड हो रहा है",
  "remote.phaseSub.verifyingArchive": "आर्काइव सत्यापित किया जा रहा है",
  "remote.phaseSub.verifyingFiles": "सर्वर की फ़ाइलें सत्यापित की जा रही हैं",
  "remote.phaseSub.workspaceReading": "{path} पढ़ा जा रहा है",
  "remote.progress.copied": "कॉपी हो गया",
  "remote.progress.copyError": "त्रुटि का विवरण कॉपी करें",
  "remote.progress.elapsedMinutesSeconds":
    "बीता समय: {minutes} मिनट {seconds} सेकंड",
  "remote.progress.elapsedSeconds": "बीता समय: {seconds} सेकंड",
  "remote.progress.step": "स्टेप {current}/{total}",
  "remote.quickOpen": "तुरंत खोलें",
  "remote.quickOpenWithHistory":
    "तुरंत खोलें — हाल में इस्तेमाल किए गए और पहले से ज्ञात रिमोट वर्कस्पेस",
  "remote.recentDirectories": "हाल के",
  "remote.recognizedDevice": "डिवाइस {device} से कनेक्ट हो गया",
  "remote.recognizedDeviceBody":
    "यह कनेक्शन ({profile}) तैयार है। टास्क और वर्कस्पेस का इतिहास पहले जैसा रहेगा।",
  "remote.remoteRecord": "रिमोट रिकॉर्ड",
  "remote.renameDevice": "डिवाइस का नाम",
  "remote.renameDeviceHint":
    "पहली बार कनेक्ट करते समय ऐसा नाम दें जो याद रहे। इसे कभी भी सेटिंग्स · रिमोट डिवाइस में बदल सकते हैं।",
  "remote.renameFailed": "सहेजा नहीं जा सका। फिर कोशिश करें।",
  "remote.renameSaved": "सहेज लिया गया",
  "remote.retryConnection": "कनेक्ट करने की फिर कोशिश करें",
  "remote.reusedConnection":
    "यह डिवाइस पहले से {connection} के ज़रिए कनेक्ट है। अब उसी कनेक्शन का इस्तेमाल हो रहा है।",
  "remote.runningTasksUnavailable":
    "डिवाइस ने टास्क की सूची नहीं दी। ज़बरदस्ती अपडेट करने से चल रहे टास्क बीच में रुक जाएँगे।",
  "remote.selectDirectoryDescription":
    "रिमोट कनेक्शन तैयार होने पर इस विंडो में कौन-सी निर्देशिका खोलनी है चुनें।",
  "remote.selectDirectoryTitle": "डायरेक्टरी चुनें",
  "remote.selectedMethod": "चुना गया तरीका",
  "remote.selection.aliases": "SSH कॉन्फ़िग के होस्ट",
  "remote.selection.back": "सूची पर वापस जाएँ",
  "remote.selection.connect": "कनेक्ट करें",
  "remote.selection.docker": "चल रहे कंटेनर",
  "remote.selection.empty":
    "कोई मेल खाता डिवाइस नहीं मिला। नीचे नया कनेक्शन बनाएँ।",
  "remote.selection.keyboard":
    "चुनने के लिए Tab / ↑↓ दबाएँ · कनेक्ट करने के लिए Enter दबाएँ · हाल की डायरेक्टरी खोलने के लिए उस पर क्लिक करें",
  "remote.selection.new.docker": "Docker का विवरण मैन्युअल रूप से दर्ज करें",
  "remote.selection.new.server": "डेवलपमेंट सर्वर",
  "remote.selection.new.ssh": "नया SSH कनेक्शन",
  "remote.selection.new.wsl": "WSL का विवरण मैन्युअल रूप से दर्ज करें",
  "remote.selection.saved": "सहेजे गए डिवाइस",
  "remote.selection.search": "डिवाइस, होस्ट या कंटेनर खोजें",
  "remote.selection.step": "डिवाइस चुनें",
  "remote.selection.wsl": "WSL डिस्ट्रिब्यूशन",
  "remote.settingsStepDescription":
    "अपने {method} कनेक्शन के लिए आवश्यक विवरण दर्ज करें ताकि हम रिमोट सत्र तैयार कर सकें।",
  "remote.settingsStepTitle": "नया कनेक्शन",
  "remote.sourceServerBoundaryDescription":
    "Quin बंद करने या कंप्यूटर को स्लीप मोड में डालने पर भी रिमोट टास्क चलते रहते हैं।",
  "remote.sourceServerBoundaryEyebrow": "नया रिमोट कनेक्शन",
  "remote.sourceServerBoundaryLocalDevice": "यह कंप्यूटर",
  "remote.sourceServerBoundaryLocalStatus": "स्लीप मोड में / बंद",
  "remote.sourceServerBoundaryRemoteStatus": "अब भी चल रहे हैं",
  "remote.sourceServerBoundaryRemoteTask": "रिमोट टास्क",
  "remote.sourceServerBoundaryTitle":
    "यह कंप्यूटर ऑफ़लाइन होने पर भी टास्क चलते रहते हैं",
  "remote.sourceServerInstallCancelled":
    "इंस्टॉलेशन रद्द हो गया। तैयार होने पर फिर कोशिश कर सकते हैं।",
  "remote.sourceServerInstallConfirm": "इंस्टॉल करें और जारी रखें",
  "remote.sourceServerInstallDescription":
    "Quin संगत रिलीज़ अपलोड करेगा, उसे ~/.quin/server में इंस्टॉल करेगा और रिमोट सेवा शुरू करेगा। रिमोट डिवाइस पर मौजूद पुराने वर्शन की फ़ाइलें बनी रहेंगी।",
  "remote.sourceServerInstallTitle": "Quin Server इंस्टॉल करना ज़रूरी है",
  "remote.startConnection": "कनेक्शन स्थापित करें",
  "remote.status.connected": "कनेक्टेड",
  "remote.status.connecting": "कनेक्ट हो रहा है",
  "remote.status.failed": "कनेक्शन विफल रहा",
  "remote.status.needsCredentials": "पासवर्ड ज़रूरी है",
  "remote.status.needsIdentity": "नए डिवाइस की पुष्टि करें",
  "remote.status.needsInstall": "इंस्टॉल करना ज़रूरी है",
  "remote.status.needsUpdate": "अपडेट करना ज़रूरी है",
  "remote.status.offline": "कनेक्ट नहीं है",
  "remote.status.online": "कनेक्ट है",
  "remote.status.pending": "ध्यान देने की ज़रूरत है",
  "remote.status.updating": "अपडेट हो रहा है",
  "remote.step.connect": "जुड़ें",
  "remote.step.connecting": "जुड़ रहा है",
  "remote.step.directory": "डायरेक्टरी चुनें",
  "remote.step.kind": "तरीका चुनें",
  "remote.step.selectDirectory": "निर्देशिका चुनें",
  "remote.step.settings": "सेटिंग्स भरें",
  "remote.stopConnecting": "कनेक्ट करने की कोशिश रोकें",
  "remote.success": "जुड़ गया। जारी रखने के लिए निर्देशिका चुनें।",
  "remote.syncAll": "सभी सिंक करें",
  "remote.syncMcp": "MCP कॉन्फ़िगरेशन सिंक करें",
  "remote.syncPlugins": "प्लगइन सिंक करें",
  "remote.syncSkills": "इस डिवाइस पर स्किल्स सिंक करें",
  "remote.title": "रिमोट वातावरण से जुड़ें",
  "remote.transferTimeRemaining": "लगभग {seconds} सेकंड बाकी",
  "remote.runningTask.worktreeCreating": "worktree बनाया जा रहा है",
  "remote.runningTask.worktreeRemoving": "worktree हटाया जा रहा है",
  "remote.transferTimeUnknown": "बचे हुए समय का अनुमान लगाया जा रहा है",
  "remote.trigger": "रिमोट कनेक्शन",
  "remote.useRemoteDownload": "सीधे डिवाइस पर डाउनलोड करें",
  "remote.wizard": "रिमोट कनेक्शन बनाएँ",
  "remoteConnection.feedback": "फ़ीडबैक",
  "remoteSync.action.clear": "चयन हटाएँ",
  "remoteSync.action.close": "बंद करें",
  "remoteSync.action.connect": "कनेक्ट करें",
  "remoteSync.action.connecting": "कनेक्ट हो रहा है...",
  "remoteSync.action.migrate": "डेटा माइग्रेट करें",
  "remoteSync.action.open": "कॉन्फ़िगरेशन सिंक करें",
  "remoteSync.action.pushAll": "सभी पुश करें",
  "remoteSync.action.pushCategory": "{category} पुश करें",
  "remoteSync.action.retry": "फिर कोशिश करें",
  "remoteSync.action.stop": "रोकें",
  "remoteSync.action.transferAgain": "दोबारा सिंक करें",
  "remoteSync.action.transferredAll": "सभी आइटम सिंक हो गए",
  "remoteSync.action.transferring": "सिंक हो रहा है...",
  "remoteSync.action.transferringAll": "सभी आइटम सिंक हो रहे हैं...",
  "remoteSync.blocked.compatDirectory":
    "रिमोट आइटम ~/.agents कम्पैटिबिलिटी डायरेक्टरी में है, इसलिए इसे ओवरराइट नहीं किया जा सकता",
  "remoteSync.blocked.containsSymlink":
    "इसमें एक सिंबॉलिक लिंक है, इसलिए इसे सिंक नहीं किया जा सकता",
  "remoteSync.blocked.crossMarketplaceDependency":
    "यह दूसरे मार्केटप्लेस के प्लगइन पर निर्भर है। मिररिंग अलग-अलग मार्केटप्लेस के बीच ऐसी निर्भरताओं का समर्थन नहीं करती",
  "remoteSync.blocked.externalDirectory":
    "इसी नाम का रिमोट प्लगइन ~/.quin/plugins के बाहर है (जैसे किसी डेवलपमेंट चेकआउट में), इसलिए इसे अपडेट नहीं किया जा सकता",
  "remoteSync.blocked.remoteLatestMismatch":
    "रिमोट स्रोत का नवीनतम वर्शन इस डिवाइस के वर्शन से अलग है",
  "remoteSync.blocked.sizeLimit":
    "आकार तय सीमा से ज़्यादा है, इसलिए आइटम सिंक नहीं हो सकता",
  "remoteSync.blocked.sourceRemoved":
    "स्रोत हटा दिया गया है, इसलिए इसे सिंक नहीं किया जा सकता",
  "remoteSync.blocked.targetCompatConfig":
    "रिमोट डिवाइस ~/.agents कम्पैटिबिलिटी कॉन्फ़िगरेशन इस्तेमाल करता है। पुश करने से यह निष्क्रिय हो जाएगा",
  "remoteSync.blocked.targetSymlink":
    "रिमोट आइटम एक सिंबॉलिक लिंक है, इसलिए इसे ओवरराइट नहीं किया जा सकता",
  "remoteSync.blocked.unsupportedSource":
    "इस तरह के स्रोत को सिंक नहीं किया जा सकता",
  "remoteSync.category.commands": "कमांड",
  "remoteSync.category.empty": "इस डिवाइस पर सिंक करने के लिए कोई आइटम नहीं है",
  "remoteSync.category.hooks": "हुक",
  "remoteSync.category.loadFailed": "लोड नहीं हो सका: {error}",
  "remoteSync.category.mcp": "MCP सर्वर",
  "remoteSync.category.overview": "अवलोकन",
  "remoteSync.category.plugins": "प्लगइन",
  "remoteSync.category.providers": "मॉडल प्रोवाइडर",
  "remoteSync.category.providers.warning":
    "इस डिवाइस का मॉडल कॉन्फ़िगरेशन ही मान्य है। सहेजने पर यह अपने आप रिमोट डिवाइस पर सिंक हो जाता है। API कुंजियाँ और लॉगिन की स्थिति भी इसके साथ सिंक होती हैं।",
  "remoteSync.category.skills": "स्किल",
  "remoteSync.category.subagents": "सबएजेंट",
  "remoteSync.dependency.groupSeparator": "; ",
  "remoteSync.dependency.missingMcp":
    "रिमोट डिवाइस पर ये MCP सर्वर नहीं हैं: {names}",
  "remoteSync.dependency.missingSkills":
    "रिमोट डिवाइस पर ये स्किल नहीं हैं: {names}",
  "remoteSync.dependency.nameSeparator": ", ",
  "remoteSync.description": "लोकल कॉन्फ़िगरेशन को रिमोट डिवाइस पर सिंक करें।",
  "remoteSync.device.lastSynced": "सिंक हुआ: {time}",
  "remoteSync.device.lastSynced.today": "आज {time} पर सिंक हुआ",
  "remoteSync.device.neverSynced": "अभी तक सिंक नहीं हुआ",
  "remoteSync.device.status.connecting": "कनेक्ट हो रहा है...",
  "remoteSync.device.status.failed": "पिछला सिंक विफल रहा",
  "remoteSync.device.status.offline": "कनेक्ट नहीं है",
  "remoteSync.device.status.online": "कनेक्टेड",
  "remoteSync.dialog.categories": "सिंक की जाने वाली सामग्री",
  "remoteSync.dialog.minimize": "मिनिमाइज़ करें। सिंक जारी रहेगा",
  "remoteSync.dialog.offline":
    "डिवाइस ऑफ़लाइन है, इसलिए कार्रवाइयाँ उपलब्ध नहीं हैं। डिवाइस के फिर से ऑनलाइन आने पर सूची अपने आप रीफ़्रेश हो जाएगी।",
  "remoteSync.dialog.title": "डेटा सिंक",
  "remoteSync.difference.changes": "{count} बदलाव",
  "remoteSync.difference.matching": "एक समान",
  "remoteSync.empty.connect": "रिमोट डिवाइस कनेक्ट करें",
  "remoteSync.empty.description":
    "इस डिवाइस का कॉन्फ़िगरेशन किसी SSH, WSL या Docker डिवाइस की ~/.quin डायरेक्टरी में भेजने के लिए उस डिवाइस को कनेक्ट करें।",
  "remoteSync.empty.title": "कोई डिवाइस कनेक्टेड नहीं है",
  "remoteSync.error.offline":
    "पुश के दौरान डिवाइस डिस्कनेक्ट हो गया। पुश पूरा नहीं हुआ।",
  "remoteSync.error.preflightTimeout":
    "रिमोट डिवाइस पर लिखने की अनुमति जाँचने का समय समाप्त हो गया। कुछ भी नहीं लिखा गया।",
  "remoteSync.error.pushFailed": "पुश विफल रहा: {error}",
  "remoteSync.item.conflict":
    "रिमोट आइटम बदल गया है। रीफ़्रेश करके फिर कोशिश करें।",
  "remoteSync.item.failed": "सिंक विफल रहा: {error}",
  "remoteSync.item.stopped": "रोक दिया गया",
  "remoteSync.item.unknownError": "अज्ञात त्रुटि",
  "remoteSync.minimized.failed":
    "सिंक पर ध्यान देने की ज़रूरत है। देखने के लिए क्लिक करें",
  "remoteSync.minimized.finished":
    "सिंक पूरा हुआ। नतीजे देखने के लिए क्लिक करें",
  "remoteSync.minimized.pushing": "सिंक हो रहा है... देखने के लिए क्लिक करें",
  "remoteSync.minimized.restore": "सिंक विंडो फिर से खोलने के लिए क्लिक करें",
  "remoteSync.operation.difference": "अंतर",
  "remoteSync.operation.push": "पुश करें",
  "remoteSync.operation.synced": "सिंक हो गया",
  "remoteSync.operation.update": "अपडेट करें",
  "remoteSync.overview.autoSync": "ऑटो सिंक",
  "remoteSync.overview.column.category": "श्रेणी",
  "remoteSync.overview.column.local": "लोकल",
  "remoteSync.overview.column.remote": "रिमोट",
  "remoteSync.overview.description":
    "इस डिवाइस और टारगेट डिवाइस के कॉन्फ़िगरेशन में अंतर देखें।",
  "remoteSync.overview.loadFailed": "लोड नहीं हो सका",
  "remoteSync.overview.loading": "लोड हो रहा है...",
  "remoteSync.overview.syncFailed": "सिंक विफल रहा",
  "remoteSync.providers.apiKey": "API कुंजी {key}",
  "remoteSync.providers.empty": "इस डिवाइस पर कोई कस्टम मॉडल प्रोवाइडर नहीं है",
  "remoteSync.providers.error.capabilityUnavailable":
    "रिमोट वर्शन में मॉडल कॉन्फ़िगरेशन सिंक की सुविधा नहीं है",
  "remoteSync.providers.error.hostExecutionFailed":
    "इस डिवाइस पर सिंक नहीं चल सका",
  "remoteSync.providers.error.sessionUnavailable":
    "रिमोट कनेक्शन अब उपलब्ध नहीं है",
  "remoteSync.providers.error.sourceReadFailed":
    "लोकल मॉडल कॉन्फ़िगरेशन पढ़ा नहीं जा सका",
  "remoteSync.providers.error.targetApplyFailed":
    "रिमोट डिवाइस कॉन्फ़िगरेशन लागू नहीं कर सका",
  "remoteSync.providers.error.targetCallFailed":
    "रिमोट सिंक सेवा से संपर्क नहीं हो सका",
  "remoteSync.providers.error.targetCommitFailed":
    "रिमोट डिवाइस सिंक का नतीजा दर्ज नहीं कर सका",
  "remoteSync.providers.error.targetRefreshFailed":
    "रिमोट डिवाइस मॉडल कॉन्फ़िगरेशन फिर से लोड नहीं कर सका",
  "remoteSync.providers.error.targetWriteFailed":
    "रिमोट डिवाइस कॉन्फ़िगरेशन लिख नहीं सका",
  "remoteSync.providers.error.unknown": "अज्ञात त्रुटि",
  "remoteSync.providers.status.failed": "{time} ऑटो सिंक विफल रहा: {reason}",
  "remoteSync.providers.status.loadFailed":
    "ऑटो सिंक की स्थिति पढ़ी नहीं जा सकी",
  "remoteSync.providers.status.never": "अभी तक ऑटो सिंक नहीं हुआ",
  "remoteSync.providers.status.noLane":
    "इस डिवाइस पर प्रोजेक्ट खोलने के बाद अपने आप सिंक हो जाता है",
  "remoteSync.providers.status.running": "अपने आप सिंक हो रहा है...",
  "remoteSync.providers.status.success": "{time} अपने आप सिंक हुआ",
  "remoteSync.rules.description":
    "सिंक केवल आइटम जोड़ता या अपडेट करता है। जो सामग्री सिर्फ़ रिमोट डिवाइस पर है, वह बनी रहती है।",
  "remoteSync.rules.title": "सिंक के नियम",
  "remoteSync.selection.empty": "कोई आइटम नहीं चुना गया",
  "remoteSync.selection.failed": "{count} विफल",
  "remoteSync.selection.selectAll": "सभी चुनें",
  "remoteSync.selection.summary": "सिंक के लिए {count} आइटम",
  "remoteSync.title": "डेटा सिंक",
  "remoteSync.version.contentDiffers": "सामग्री अलग है",
  "remoteSync.version.pushSourceOlder": "लोकल वर्शन पुराना है",
  "resourceManager.appUsage": "Quin",
  "resourceManager.category.base": "बुनियादी सेवाएँ",
  "resourceManager.category.builtinPlugin": "बिल्ट-इन प्लगइन",
  "resourceManager.category.communityPlugin": "कम्युनिटी प्लगइन",
  "resourceManager.category.task": "टास्क प्रोसेस",
  "resourceManager.column.pid": "PID",
  "resourceManager.column.process": "प्रोसेस",
  "resourceManager.cpu": "CPU",
  "resourceManager.empty": "कोई प्रोसेस नहीं है",
  "resourceManager.loading": "संसाधनों के उपयोग का डेटा पढ़ा जा रहा है...",
  "resourceManager.memory": "मेमोरी",
  "resourceManager.network": "नेटवर्क",
  "resourceManager.network.clear": "साफ़ करें",
  "resourceManager.network.count":
    "{count} अनुरोध · {dropped} हटाए या छोड़ दिए गए",
  "resourceManager.network.description":
    "यह विंडो खुली रहने तक लोकल ऐप के अनुरोध रिकॉर्ड होते हैं। सबसे हाल के 1,000 अनुरोध रखे जाते हैं।",
  "resourceManager.network.empty": "नए नेटवर्क अनुरोधों का इंतज़ार है...",
  "resourceManager.network.filter":
    "URL, प्रोसेस, PID या मेथड के आधार पर फ़िल्टर करें",
  "resourceManager.network.method": "मेथड",
  "resourceManager.network.next": "अगला",
  "resourceManager.network.noMatches": "कोई मेल खाता अनुरोध नहीं मिला",
  "resourceManager.network.previous": "पिछला",
  "resourceManager.network.process": "प्रोसेस / PID",
  "resourceManager.network.time": "समय",
  "resourceManager.network.unavailable": "नेटवर्क अनुरोध उपलब्ध नहीं हैं",
  "resourceManager.processCount": "{count} प्रोसेस",
  "resourceManager.sampling": "मेट्रिक्स के सैंपल लिए जा रहे हैं",
  "resourceManager.storage": "स्टोरेज",
  "resourceManager.storage.category.backups": "बैकअप",
  "resourceManager.storage.category.config":
    "सेटिंग्स, क्रेडेंशियल और वर्कस्पेस",
  "resourceManager.storage.category.devTraces": "डेवलपमेंट ट्रेस",
  "resourceManager.storage.category.exports": "एक्सपोर्ट और फ़ीडबैक बंडल",
  "resourceManager.storage.category.logs": "लॉग और क्रैश रिपोर्ट",
  "resourceManager.storage.category.modelTrajectory": "मॉडल कॉल की ट्रैजेक्टरी",
  "resourceManager.storage.category.other": "अन्य",
  "resourceManager.storage.category.runtimes": "एजेंट रनटाइम और प्लगइन",
  "resourceManager.storage.category.sessionStore": "सेशन और डेटाबेस",
  "resourceManager.storage.category.subagentTranscripts":
    "सबएजेंट के संवाद रिकॉर्ड",
  "resourceManager.storage.category.toolOutputs": "टूल आउटपुट और अस्थायी कैश",
  "resourceManager.storage.categoryDescription.backups":
    "अपग्रेड या माइग्रेशन से पहले बनाई गई डेटाबेस और सेटिंग्स की प्रतियाँ।",
  "resourceManager.storage.categoryDescription.config":
    "सेटिंग्स, क्रेडेंशियल, मेमोरी और डिफ़ॉल्ट वर्कस्पेस की फ़ाइलें।",
  "resourceManager.storage.categoryDescription.devTraces":
    "डेवलपमेंट के दौरान कैप्चर किया गया प्रोटोकॉल ट्रैफ़िक और अब इस्तेमाल न होने वाली डायग्नोस्टिक्स डायरेक्टरी।",
  "resourceManager.storage.categoryDescription.exports":
    "एक्सपोर्ट किए गए लॉग बंडल और फ़ीडबैक अटैचमेंट।",
  "resourceManager.storage.categoryDescription.logs":
    "ऐप और एजेंट के लॉग और क्रैश रिपोर्ट। आज की फ़ाइलें रखी जाती हैं।",
  "resourceManager.storage.categoryDescription.modelTrajectory":
    "मॉडल के अनुरोधों और जवाबों के पूरे रिकॉर्ड, जिनका इस्तेमाल मॉडल कॉल का क्रम दिखाने के लिए होता है।",
  "resourceManager.storage.categoryDescription.other":
    "बिना श्रेणी वाली फ़ाइलें और डेटा डायरेक्टरी बदलने के बाद बची पुरानी प्रतियाँ।",
  "resourceManager.storage.categoryDescription.runtimes":
    "ऐप के साथ आने वाले एजेंट रनटाइम, Computer Use घटक और प्लगइन।",
  "resourceManager.storage.categoryDescription.sessionStore":
    "टास्क इंडेक्स, सेशन स्नैपशॉट और चेकपॉइंट। टास्क हटाने या आर्काइव करने पर इनकी सफ़ाई होती है।",
  "resourceManager.storage.categoryDescription.subagentTranscripts":
    "सबएजेंट के हर रन की पूरी बातचीत का रिकॉर्ड (transcript.jsonl)। हर रिकॉर्ड का आकार कई दसियों MB तक हो सकता है। पिछले 24 घंटों में सक्रिय रहे सेशन रखे जाते हैं।",
  "resourceManager.storage.categoryDescription.toolOutputs":
    "आर्काइव किए गए टूल परिणाम, कमांड के पूरे आउटपुट, इमेज कैश और अस्थायी फ़ाइलें। इन्हें अभी साफ़ नहीं किया जा सकता।",
  "resourceManager.storage.clean": "साफ़ करें",
  "resourceManager.storage.cleanFailed": "सफ़ाई विफल रही",
  "resourceManager.storage.cleanNothing": "साफ़ करने के लिए कुछ नहीं है",
  "resourceManager.storage.cleanPartial":
    "{size} जगह खाली हुई। {count} आइटम हटाए नहीं जा सके",
  "resourceManager.storage.cleanSuccess": "{size} जगह खाली हुई",
  "resourceManager.storage.cleaning": "सफ़ाई हो रही है...",
  "resourceManager.storage.confirmDescription.backups":
    "अपग्रेड या माइग्रेशन में गड़बड़ी होने पर इन प्रतियों से डेटा बहाल किया जा सकता है। इन्हें हटाने की कार्रवाई वापस नहीं ली जा सकती।",
  "resourceManager.storage.confirmSize": "लगभग {size} डेटा हटाया जाएगा।",
  "resourceManager.storage.confirmTitle": "“{category}” साफ़ करें?",
  "resourceManager.storage.detailBack": "वापस",
  "resourceManager.storage.disk": "डिस्क",
  "resourceManager.storage.diskFree": "कुल {total} में से {free} खाली",
  "resourceManager.storage.diskUnknown": "डिस्क की क्षमता उपलब्ध नहीं है",
  "resourceManager.storage.diskUsage": "Quin {used} जगह इस्तेमाल करता है",
  "resourceManager.storage.errors":
    "{count} डायरेक्टरी पढ़ी नहीं जा सकीं। कुल आकार वास्तविक आकार से कम हो सकता है।",
  "resourceManager.storage.estimate":
    "आकार अनुमानित हैं। हार्ड लिंक और क्लोन की गई फ़ाइलें दो बार गिनी जा सकती हैं।",
  "resourceManager.storage.failed": "गणना विफल रही",
  "resourceManager.storage.filesCount": "{count} फ़ाइलें",
  "resourceManager.storage.idle": "अभी गणना नहीं हुई",
  "resourceManager.storage.lastScanned": "पिछली गणना: {time}",
  "resourceManager.storage.legendMore": "{count} अन्य श्रेणियाँ",
  "resourceManager.storage.moreEntries": "{count} और आइटम",
  "resourceManager.storage.rescan": "फिर से गणना करें",
  "resourceManager.storage.reveal": "फ़ाइल मैनेजर में दिखाएँ",
  "resourceManager.storage.roots": "डेटा डायरेक्टरी",
  "resourceManager.storage.scanning": "गणना हो रही है...",
  "resourceManager.storage.summaryTotal": "Quin द्वारा इस्तेमाल की गई कुल जगह",
  "resourceManager.systemUsage": "सिस्टम",
  "resourceManager.title": "रिसोर्स मैनेजर",
  "resourceManager.unavailable": "रिसोर्स मैनेजर ब्रिज उपलब्ध नहीं है",
  "rewards.loadFailed": "यह पेज लोड नहीं हो सका। दोबारा कोशिश करें।",
  "rewards.menuBadge": "इनाम",
  "rewards.menuTitle": "दोस्त को आमंत्रित करें",
  "rewards.openWebsite": "वेबसाइट खोलें",
  "rewards.title": "इनाम",
  "root.modelSelection.loadFailed": "मॉडल कॉन्फ़िगरेशन लोड नहीं हो सका।",
  "scheduledPreview.addSchedule": "शेड्यूल जोड़ें",
  "scheduledPreview.keepAwakeDisabled": "डिवाइस को जगाए रखना बंद है",
  "scheduledPreview.keepAwakeEnabled": "डिवाइस को जगाए रखना चालू है",
  "scheduledPreview.toast.running": "“{title}” चल रहा है...",
  "scheduledPreview.toast.view": "देखें",
  "server.description": "पहले से चल रहे Quin सर्वर से कनेक्ट करें।",
  "server.name": "डिस्प्ले नाम",
  "server.namePlaceholder": "जैसे Studio",
  "server.token": "Token (वैकल्पिक)",
  "server.tokenPlaceholder": "कनेक्शन token दर्ज करें",
  "server.url": "सर्वर URL",
  "server.urlPlaceholder": "जैसे https://studio.example.com:3030",
  "server.validation.invalidUrl": "सर्वर URL अमान्य है",
  "server.validation.urlRequired": "सर्वर URL ज़रूरी है",
  "server.workspacePath": "डिफ़ॉल्ट डायरेक्टरी (वैकल्पिक)",
  "server.workspacePathDescription":
    "कनेक्ट होने के बाद सर्वर पर डायरेक्टरी चुनने के लिए इसे खाली छोड़ें।",
  "server.workspacePathPlaceholder": "जैसे /srv/project",
  "settings.agentAlwaysBackground": "सबएजेंट हमेशा बैकग्राउंड में चलाएँ",
  "settings.agentAlwaysBackgroundDescription":
    "सबएजेंट हमेशा बैकग्राउंड में शुरू होते हैं और उनके नतीजे बाद के किसी टर्न में मिलते हैं। उनके चलते समय आप काम जारी रख सकते हैं। इसे बंद करने पर मॉडल तय करता है। तब सबएजेंट फ़ोरग्राउंड में चलते हैं, जब तक मॉडल उन्हें बैकग्राउंड में चलाने को न कहे। यह सेटिंग नए सेशन और ऐप रीस्टार्ट होने के बाद बहाल किए गए सेशन पर लागू होती है। सक्रिय सेशन अपनी मौजूदा सेटिंग इस्तेमाल करते रहते हैं।",
  "settings.agentBehavior.title": "व्यवहार और टूल",
  "settings.appearance.codeDescription":
    "इंटरफ़ेस के फ़ॉन्ट आकार से अलग, कोड की थीम, फ़ॉन्ट आकार और डिस्प्ले विकल्प चुनें।",
  "settings.appearance.codeTitle": "कोड सेटिंग्स",
  "settings.appearance.interfaceDescription":
    "ऐप की थीम और इंटरफ़ेस के टेक्स्ट का आकार चुनें।",
  "settings.appearance.interfaceTitle": "इंटरफ़ेस सेटिंग",
  "settings.appearanceTitle": "रूप-रंग",
  "settings.askUserQuestionAutoResolution":
    "सवाल का जवाब न मिलने पर अपने आप आगे बढ़ें",
  "settings.askUserQuestionAutoResolutionDescription":
    "चालू होने पर एजेंट अपने सवाल का जवाब 5 मिनट तक न मिलने पर अपने आप आगे बढ़ता है। बंद होने पर एजेंट मौजूदा और आगे के सवालों पर आपके जवाब का इंतज़ार करता है।",
  "settings.autoDownloadAndInstallUpdates":
    "अपडेट अपने आप डाउनलोड और इंस्टॉल करें",
  "settings.autoDownloadAndInstallUpdatesDescription":
    "चालू होने पर अपडेट मिलते ही डाउनलोड शुरू हो जाता है। अगर कोई टास्क चल रहा है, तो रीस्टार्ट करने से पहले आपकी पुष्टि अब भी ज़रूरी है।",
  "settings.autoLaunchOnStartup": "स्टार्टअप पर लॉन्च करें",
  "settings.autoLaunchOnStartupDescription":
    "साइन इन करने पर Quin Work अपने आप शुरू हो जाए। Windows पर यह मुख्य विंडो खोले बिना सिस्टम ट्रे में रहता है; ऐप खोलने के लिए ट्रे आइकन पर क्लिक करें।",
  "settings.automations.betaBadge": "बीटा",
  "settings.automations.title": "ऑटोमेशन",
  "settings.breadcrumbLabel": "सेटिंग्स का पथ",
  "settings.browser.clear.failed":
    "बिल्ट-इन ब्राउज़र का डेटा साफ़ नहीं हो सका।",
  "settings.browser.clearAll.action": "सब साफ़ करें",
  "settings.browser.clearAll.confirmAction": "डेटा साफ़ करें",
  "settings.browser.clearAll.confirmDescription":
    "इससे आप बिल्ट-इन ब्राउज़र की साइटों से साइन आउट हो जाएँगे। कुकीज़, साइट डेटा, कैश और हाल की विज़िट का रिकॉर्ड हटा दिया जाएगा। यह कार्रवाई वापस नहीं ली जा सकती।",
  "settings.browser.clearAll.confirmTitle":
    "बिल्ट-इन ब्राउज़र का सारा डेटा साफ़ करें?",
  "settings.browser.clearAll.description":
    "बिल्ट-इन ब्राउज़र से कुकीज़, साइट डेटा, कैश और हाल की विज़िट का रिकॉर्ड हटाएँ। यह कार्रवाई वापस नहीं ली जा सकती।",
  "settings.browser.clearAll.success":
    "बिल्ट-इन ब्राउज़र का सारा डेटा साफ़ हो गया",
  "settings.browser.clearAll.title": "ब्राउज़र का सारा डेटा साफ़ करें",
  "settings.browser.clearCache.action": "कैश साफ़ करें",
  "settings.browser.clearCache.description":
    "HTTP कैश, Cache Storage और सर्विस वर्कर साफ़ करें। कुकीज़, लोकल साइट डेटा और हाल की विज़िट का रिकॉर्ड बना रहेगा।",
  "settings.browser.clearCache.success": "बिल्ट-इन ब्राउज़र का कैश साफ़ हो गया",
  "settings.browser.clearCache.title": "बिल्ट-इन ब्राउज़र का कैश साफ़ करें",
  "settings.browser.control.description":
    "आधिकारिक Browser Use प्लगइन चालू करें ताकि नए सेशन ब्राउज़र के ज़रिए वेब पेज खोल और नियंत्रित कर सकें।",
  "settings.browser.control.disabledToast": "बिल्ट-इन ब्राउज़र नियंत्रण बंद है",
  "settings.browser.control.enabledToast": "बिल्ट-इन ब्राउज़र नियंत्रण चालू है",
  "settings.browser.control.title": "ब्राउज़र नियंत्रण चालू करें",
  "settings.browser.data.section": "ब्राउज़र डेटा",
  "settings.browser.desktopOnly":
    "ब्राउज़र डेटा केवल Quin डेस्कटॉप ऐप में प्रबंधित किया जा सकता है।",
  "settings.browser.htmlClickOpensBrowser":
    "क्लिक करने पर HTML फ़ाइलें बिल्ट-इन ब्राउज़र में खोलें",
  "settings.browser.htmlClickOpensBrowserDescription":
    "यह सेटिंग चालू होने पर फ़ाइल ट्री में किसी लोकल .html फ़ाइल पर क्लिक करने से वह बिल्ट-इन ब्राउज़र में खुलती है। सेटिंग बंद होने पर सोर्स कोड का प्रीव्यू खुलता है। राइट-क्लिक मेन्यू में ‘खोलें’ चुनने पर हमेशा सोर्स कोड का प्रीव्यू खुलता है।",
  "settings.browser.htmlClickOpensBrowserSaveError":
    "सेटिंग सहेजी नहीं जा सकी। फिर कोशिश करें।",
  "settings.browser.import.accessDenied":
    "इम्पोर्ट रद्द हो गया क्योंकि macOS Keychain में Chrome Safe Storage तक पहुँच की अनुमति नहीं मिली। Chrome का कोई डेटा इम्पोर्ट नहीं हुआ।",
  "settings.browser.import.action": "ब्राउज़र डेटा इम्पोर्ट करें",
  "settings.browser.import.adminConfirmAction": "जारी रखें और अनुमति माँगें",
  "settings.browser.import.adminConfirmDescription":
    "Windows पर Chrome, App-Bound एन्क्रिप्शन से कुकीज़ को सुरक्षित रखता है। केवल इस इम्पोर्ट के लिए Quin एडमिन अनुमति माँगेगा, एक अस्थायी सिस्टम सेवा शुरू करेगा और इम्पोर्ट के तुरंत बाद उसे हटा देगा। Quin कभी भी Chrome के पासवर्ड नहीं पढ़ता या इम्पोर्ट करता।",
  "settings.browser.import.adminConfirmTitle":
    "Chrome कुकीज़ इम्पोर्ट करने के लिए एडमिन अनुमति दें?",
  "settings.browser.import.adminConsent":
    "केवल इस बार कुकीज़ इम्पोर्ट करने के लिए मेरी एडमिन अनुमति है",
  "settings.browser.import.ambiguous":
    "एक से अधिक Chrome प्रोफ़ाइल मिलीं। यह पता नहीं चल सका कि आखिरी बार कौन-सी इस्तेमाल हुई थी। जिस प्रोफ़ाइल को इम्पोर्ट करना है, उसे खोलें और फिर कोशिश करें।",
  "settings.browser.import.appBoundFailed":
    "Windows, Chrome की App-Bound कुकीज़ अनलॉक नहीं कर सका। कोई कुकी इम्पोर्ट नहीं हुई।",
  "settings.browser.import.cookieProtected":
    "Chrome की कुकीज़ ऐप से जुड़े एन्क्रिप्शन द्वारा सुरक्षित हैं और इन्हें सुरक्षित रूप से इम्पोर्ट नहीं किया जा सकता। इम्पोर्ट के लिए कोई LocalStorage डेटा उपलब्ध नहीं था।",
  "settings.browser.import.description":
    "Chrome की लॉगिन स्थिति एक बार बिल्ट-इन ब्राउज़र में इम्पोर्ट करें। इससे AI उन साइटों को खोल सकेगा जिन पर आप पहले से लॉगिन हैं और आसानी से काम कर सकेगा।",
  "settings.browser.import.elevationCancelled":
    "Windows की एडमिन अनुमति का अनुरोध रद्द हो गया। कोई कुकी इम्पोर्ट नहीं हुई।",
  "settings.browser.import.elevationRequired":
    "App-Bound एन्क्रिप्शन से सुरक्षित Chrome कुकीज़ इम्पोर्ट करने से पहले एडमिन अनुमति की पुष्टि करें।",
  "settings.browser.import.executableNotFound":
    "Chrome नहीं मिला। Chrome इंस्टॉल करें और फिर कोशिश करें।",
  "settings.browser.import.failed":
    "Chrome का ब्राउज़र डेटा इम्पोर्ट नहीं हो सका।",
  "settings.browser.import.helperVerificationFailed":
    "Quin अपने Windows सुरक्षित इम्पोर्ट कंपोनेंट की जाँच नहीं कर सका। कुकीज़ इम्पोर्ट करने से पहले Quin फिर से इंस्टॉल करें या अपडेट करें।",
  "settings.browser.import.localStorageFailed":
    "Chrome का LocalStorage स्नैपशॉट पढ़ा नहीं जा सका। Chrome बंद करें और फिर कोशिश करें।",
  "settings.browser.import.notFound":
    "इम्पोर्ट करने योग्य कोई Chrome प्रोफ़ाइल नहीं मिली। Chrome खोलें और पक्का करें कि प्रोफ़ाइल में ब्राउज़िंग डेटा है।",
  "settings.browser.import.partialAppBound":
    "{origins} साइटों से {entries} LocalStorage प्रविष्टियाँ इम्पोर्ट हुईं, लेकिन Windows की App-Bound कुकीज़ इम्पोर्ट नहीं हुईं।",
  "settings.browser.import.partialCookieProtected":
    "{origins} साइटों से {cookies} कुकीज़ और {entries} LocalStorage प्रविष्टियाँ इम्पोर्ट हुईं। Chrome की सुरक्षा के कारण {skipped} कुकीज़ इम्पोर्ट नहीं हुईं।",
  "settings.browser.import.partialLocalStorage":
    "{cookies} कुकीज़ इम्पोर्ट हुईं, लेकिन कुछ LocalStorage डेटा इम्पोर्ट नहीं हुआ। Chrome बंद करके फिर कोशिश करने पर बेहतर परिणाम मिल सकता है।",
  "settings.browser.import.profileLocked":
    "Chrome प्रोफ़ाइल इस्तेमाल में है, इसलिए डेटा का सुसंगत स्नैपशॉट नहीं बन सका। Chrome बंद करें और फिर कोशिश करें।",
  "settings.browser.import.success":
    "{origins} साइटों से {cookies} कुकीज़ और {entries} LocalStorage प्रविष्टियाँ इम्पोर्ट हुईं।",
  "settings.browser.import.successWithSkipped":
    "{origins} साइटों से {cookies} कुकीज़ और {entries} LocalStorage प्रविष्टियाँ इम्पोर्ट हुईं। {skipped} कुकीज़ इम्पोर्ट नहीं हुईं।",
  "settings.browser.import.title": "Chrome की लॉगिन स्थिति इम्पोर्ट करें",
  "settings.browser.open.section": "फ़ाइलें खोलने का तरीका",
  "settings.browser.security.section": "सुरक्षा",
  "settings.browser.title": "Browser Use",
  "settings.closeToTrayGnomeHint":
    "GNOME पर यह विकल्प चालू करने के लिए AppIndicator एक्सटेंशन इंस्टॉल करें और ऐप रीस्टार्ट करें।",
  "settings.closeToTrayOnWindows":
    "विंडो बंद करने पर उसे सिस्टम ट्रे में छिपाएँ",
  "settings.closeToTrayOnWindowsDescription":
    "बंद करने का बटन और विंडो बंद करने का शॉर्टकट विंडो को छिपा देते हैं। ट्रे में ‘बाहर निकलें’ चुनने पर ऐप पूरी तरह बंद हो जाता है। Windows पर यह सेटिंग डिफ़ॉल्ट रूप से चालू है। Linux पर यह इस बात पर निर्भर करता है कि डेस्कटॉप एनवायरनमेंट में सिस्टम ट्रे उपलब्ध है या नहीं।",
  "settings.closeToTrayUnavailable":
    "आपके डेस्कटॉप एनवायरनमेंट में सिस्टम ट्रे नहीं है, इसलिए विंडो बंद करने पर उसे ट्रे में छिपाने का विकल्प चालू नहीं किया जा सकता।",
  "settings.commands.add": "नया",
  "settings.commands.addDescription":
    "कमांड का नाम और प्रॉम्प्ट दर्ज करें, फिर सूची पर लौटने के लिए सहेजें।",
  "settings.commands.addNew": "नया कमांड",
  "settings.commands.backToList": "वापस",
  "settings.commands.delete.description":
    'क्या आप वाकई "{name}" कमांड हटाना चाहते हैं? यह कार्रवाई वापस नहीं ली जा सकती।',
  "settings.commands.delete.title": "कमांड हटाएँ",
  "settings.commands.description":
    "Quin Agent की .md कमांड फ़ाइलें प्रबंधित करें। चैट में /command-name से कमांड चला सकते हैं।",
  "settings.commands.edit": "कमांड संपादित करें",
  "settings.commands.editDescription":
    "कमांड में बदलाव करें, फिर सूची पर लौटने के लिए सहेजें।",
  "settings.commands.empty": "कोई यूज़र कमांड नहीं है",
  "settings.commands.form.argumentHint.label":
    "आर्ग्युमेंट के लिए संकेत (वैकल्पिक)",
  "settings.commands.form.argumentHint.placeholder": "जैसे <file-path>",
  "settings.commands.form.description.label": "विवरण (वैकल्पिक)",
  "settings.commands.form.description.placeholder":
    "कमांड चुनते समय दिखने वाला संक्षिप्त विवरण",
  "settings.commands.form.name.label": "नाम",
  "settings.commands.form.name.placeholder": "my-command",
  "settings.commands.form.prompt.label": "प्रॉम्प्ट",
  "settings.commands.form.prompt.placeholder":
    "वह प्रॉम्प्ट लिखें जो इस कमांड को चलाने पर भेजा जाएगा...",
  "settings.commands.form.validation.nameCharacters":
    "केवल अक्षर, अंक, हाइफ़न और अंडरस्कोर इस्तेमाल कर सकते हैं",
  "settings.commands.form.validation.nameLength":
    "नाम की लंबाई {min} से {max} वर्णों के बीच होनी चाहिए",
  "settings.commands.form.validation.promptRequired":
    "प्रॉम्प्ट दर्ज करना ज़रूरी है",
  "settings.commands.group.local": "यूज़र कमांड",
  "settings.commands.group.plugin": "प्लगइन कमांड",
  "settings.commands.import.action": "इम्पोर्ट करें",
  "settings.commands.import.clearAll": "सभी का चयन हटाएँ",
  "settings.commands.import.collapseSource": "कमांड छिपाएँ",
  "settings.commands.import.deselectSource":
    "इस स्रोत के सभी कमांड का चयन हटाएँ",
  "settings.commands.import.empty":
    "इम्पोर्ट करने के लिए कोई कमांड नहीं मिला। बाहरी एजेंटों के कमांड फ़ोल्डर जाँचें और फिर से स्कैन करें।",
  "settings.commands.import.expandSource": "कमांड दिखाएँ",
  "settings.commands.import.failed": "विफल",
  "settings.commands.import.finish": "हो गया",
  "settings.commands.import.imported": "इम्पोर्ट हुआ",
  "settings.commands.import.importing":
    "Quin में कमांड इम्पोर्ट किए जा रहे हैं",
  "settings.commands.import.itemCount": "{count} कमांड",
  "settings.commands.import.mode.copy": "कॉपी",
  "settings.commands.import.mode.copy.description":
    "कमांड फ़ाइल को Quin में कॉपी करें। बाहरी एजेंट की फ़ाइल में बाद में किए गए बदलाव अपने आप सिंक नहीं होंगे।",
  "settings.commands.import.mode.symlink": "सिमलिंक",
  "settings.commands.import.mode.symlink.description":
    "बाहरी एजेंट की कमांड फ़ाइल का लिंक बनाएँ। स्रोत फ़ाइल में बाद में किए गए बदलाव Quin में भी दिखेंगे, लेकिन कमांड के काम करने के लिए स्रोत पाथ उपलब्ध रहना चाहिए।",
  "settings.commands.import.modeHelp": "इम्पोर्ट के तरीके की जानकारी",
  "settings.commands.import.modeLabel": "इम्पोर्ट का तरीका",
  "settings.commands.import.open": "बाहरी एजेंटों से कमांड इम्पोर्ट करें",
  "settings.commands.import.resultEmpty": "किसी कमांड का नतीजा नहीं मिला।",
  "settings.commands.import.resultList": "कमांड इम्पोर्ट के नतीजे",
  "settings.commands.import.scanning":
    "इम्पोर्ट के लिए उपलब्ध कमांड स्कैन किए जा रहे हैं...",
  "settings.commands.import.scope.global": "ग्लोबल",
  "settings.commands.import.scope.project": "प्रोजेक्ट",
  "settings.commands.import.scopeEmpty": "इस दायरे में कोई कमांड नहीं मिला।",
  "settings.commands.import.scopeLabel": "दायरा",
  "settings.commands.import.selectAll": "सभी चुनें",
  "settings.commands.import.selectSource": "इस स्रोत के सभी कमांड चुनें",
  "settings.commands.import.selectionCount": "{selected}/{total} चुने गए",
  "settings.commands.import.skipReason.sameNameExists": "नाम पहले से मौजूद है",
  "settings.commands.import.skipReason.targetExists": "फ़ाइल पहले से मौजूद है",
  "settings.commands.import.skipped": "छोड़ दिया गया",
  "settings.commands.import.start": "चुने गए कमांड इम्पोर्ट करें",
  "settings.commands.import.summary": "इम्पोर्ट के लिए {count} कमांड मिले",
  "settings.commands.import.target.global": "ग्लोबल दायरे में इम्पोर्ट करें",
  "settings.commands.import.target.project": "प्रोजेक्ट में इम्पोर्ट करें",
  "settings.commands.import.targetLabel": "इम्पोर्ट का टारगेट",
  "settings.commands.import.title": "बाहरी एजेंटों के कमांड इम्पोर्ट करें",
  "settings.commands.noDescription": "कोई विवरण नहीं है",
  "settings.commands.openUserCommandsFolder": "यूज़र कमांड का फ़ोल्डर खोलें",
  "settings.commands.searchPlaceholder": "कमांड खोजें...",
  "settings.commands.source.quinAgent": "Quin Work एजेंट",
  "settings.commands.sourceFilterLabel": "स्रोत के अनुसार फ़िल्टर",
  "settings.commands.title": "कमांड",
  "settings.computerUse.composerEntry.description":
    "इसे बंद करने पर मैसेज बॉक्स का बटन छिप जाता है।",
  "settings.computerUse.composerEntry.label":
    "मैसेज बॉक्स में Computer Use बटन दिखाएँ",
  "settings.computerUse.composerEntry.requiresEnabled":
    "मैसेज बॉक्स में यह बटन दिखाने के लिए पहले Computer Use चालू करें।",
  "settings.computerUse.composerEntry.saveFailed": "सहेजा नहीं जा सका: {error}",
  "settings.computerUse.disabledToast":
    "Computer Use बंद है। मौजूदा बातचीत में यह बदलाव लागू करने के लिए Quin रीस्टार्ट करें।",
  "settings.computerUse.grants.count": "{count}",
  "settings.computerUse.grants.empty":
    "अभी कोई ऐप अनुमत नहीं है। लिखने वाली क्रियाएँ (क्लिक/टाइप) अस्वीकार होती हैं; केवल-पढ़ने वाली क्रियाएँ (स्क्रीनशॉट, विंडो सूची) अभी भी काम करती हैं।",
  "settings.computerUse.grants.hint":
    "इन ऐप्स को Computer Use संचालित कर सकता है (क्लिक, टाइपिंग)। रद्द करने का असर अगली ही क्रिया से होता है — पुनः आरंभ की आवश्यकता नहीं।",
  "settings.computerUse.grants.revoke": "रद्द करें",
  "settings.computerUse.grants.title": "अनुमत ऐप्स",
  "settings.computerUse.pluginDisabledHint":
    "Computer Use प्लगइन बंद है। Computer Use इस्तेमाल करने के लिए प्लगइन सेक्शन में इसे चालू करें।",
  "settings.computerUse.sandboxBlocksProcess":
    "मौजूदा सैंडबॉक्स स्तर **कड़ा** है (कोई प्रक्रिया नहीं भी शामिल): नए ऐप लॉन्च करना सीधे अस्वीकार होता है।",
  "settings.computerUse.sandboxBlocksWrites":
    "मौजूदा सैंडबॉक्स स्तर में **केवल-पढ़ें** शामिल है: Computer Use की लिखने वाली क्रियाएँ (क्लिक, टाइपिंग) सीधे अस्वीकार होती हैं — अनुमत ऐप्स के लिए भी। यह स्तर सत्र-स्तरीय कठोर सीमा है और अनुमति तालिका इसे ओवरराइड नहीं कर सकती।",
  "settings.computerUse.title": "Computer Use",
  "settings.computerUse.toggleDescription":
    "इसे चालू करने पर Computer Use के साथ उसका MCP सर्वर और उसकी स्किल भी सक्रिय हो जाती हैं।",
  "settings.computerUse.toggleLabel": "Computer Use चालू करें",
  "settings.computerUse.unsupported.badge": "यहाँ उपलब्ध नहीं है",
  "settings.computerUse.unsupported.group": "अनुपलब्ध बिल्ट-इन सुविधाएँ",
  "settings.computerUse.unsupported.linuxDescription":
    "Computer Use अभी Linux डेस्कटॉप पर समर्थित नहीं है। लोकल macOS या Windows वर्कस्पेस पर स्विच करें।",
  "settings.computerUse.unsupported.remoteDescription":
    "Computer Use अभी SSH, WSL, Docker या अन्य रिमोट एनवायरनमेंट में समर्थित नहीं है। लोकल macOS या Windows वर्कस्पेस पर स्विच करें।",
  "settings.computerUse.unsupported.title": "Computer Use यहाँ उपलब्ध नहीं है",
  "settings.create.action": "नया बनाएँ",
  "settings.darkTheme": "डार्क कोड थीम",
  "settings.darkThemeDescription":
    "डार्क इंटरफ़ेस में कोड हाइलाइट करने की थीम।",
  "settings.dataBaseDir": "डेटा स्टोरेज पाथ",
  "settings.dataBaseDirBrowse": "फ़ोल्डर चुनें",
  "settings.dataBaseDirCopyFailed": "डेटा कॉपी नहीं हो सका। पाथ नहीं बदला गया।",
  "settings.dataBaseDirCopying": "डेटा कॉपी हो रहा है। ऐप बंद न करें...",
  "settings.dataBaseDirDescription":
    "ऐप डेटा की रूट डायरेक्टरी (डिफ़ॉल्ट रूप से यूज़र की होम डायरेक्टरी)। मौजूदा डेटा नई जगह पर कॉपी किया जाएगा। पाथ के अंत में .quin/v2 को बदला नहीं जा सकता।",
  "settings.dataBaseDirForbiddenInstallDir":
    "Windows पर Quin के इंस्टॉलेशन फ़ोल्डर को डेटा डायरेक्टरी के तौर पर इस्तेमाल नहीं किया जा सकता। ऐप के इंस्टॉलेशन फ़ोल्डर से बाहर कोई फ़ोल्डर चुनें।",
  "settings.dataBaseDirMigrationCorrupt":
    "डेटाबेस की अखंडता जाँच विफल रही। पथ और मूल फ़ाइलें नहीं बदली गईं।",
  "settings.dataBaseDirMigrationSymlink":
    "स्रोत डेटा निर्देशिका में सिम्बॉलिक लिंक है। पथ नहीं बदला गया। जिन लिंक को माइग्रेट करना है उन्हें वास्तविक फ़ाइल या फ़ोल्डर से बदलें, फिर पुनः प्रयास करें।",
  "settings.dataBaseDirMigrationUnverified":
    "माइग्रेशन सत्यापित नहीं हो सका। पथ नहीं बदला गया। मूल फ़ाइलें सुरक्षित रखें, जाँच के बाद पुनः प्रयास करें या कोई दूसरा फ़ोल्डर चुनें।",
  "settings.dataBaseDirPlaceholder": "डिफ़ॉल्ट: यूज़र की होम डायरेक्टरी",
  "settings.dataBaseDirRestartRequired":
    "डेटा सहेज लिया गया है। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.dataBaseDirSave": "सहेजें",
  "settings.dataImport.title": "डेटा आयात",
  "settings.desktopChromiumHardwareAcceleration": "Chrome हार्डवेयर एक्सेलरेशन",
  "settings.desktopChromiumHardwareAccelerationDescription":
    "कुछ GPU या ड्राइवर की वजह से खाली विंडो, क्रैश या रेंडरिंग की समस्या आ सकती है। इससे बचने के लिए यह सेटिंग बंद करें। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.desktopChromiumHardwareAccelerationSavedHint":
    "Chrome हार्डवेयर एक्सेलरेशन सेटिंग सहेज ली गई है। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.desktopPet.description":
    "कार्य की प्रगति और लंबित पुष्टि दिखाने के लिए मैसकॉट को डेस्कटॉप पर रखें।",
  "settings.desktopPet.show": "डेस्कटॉप पेट दिखाएँ",
  "settings.desktopPet.showDescription":
    "पेट विंडो और कार्य पॉपअप छिपाने के लिए इसे बंद करें। आप इसे यहाँ कभी भी फिर से चालू कर सकते हैं।",
  "settings.desktopPet.size": "आकार",
  "settings.desktopPet.sizeDescription":
    "केवल तैरते पेट का आकार बदलता है; डायनामिक आइलैंड पर असर नहीं होता।",
  "settings.desktopPet.sizeValue": "{value}%",
  "settings.desktopPet.title": "डेस्कटॉप पेट",
  "settings.desktopPet.unavailable":
    "इस सत्र में डेस्कटॉप पेट उपलब्ध नहीं है। पुनः प्रयास के लिए ऐप रीस्टार्ट करें।",
  "settings.desktopPet.walkEnabled": "पेट को घूमने दें",
  "settings.desktopPet.walkEnabledDescription":
    "बंद होने पर पेट अपनी जगह रहता है और अपने आप इधर-उधर नहीं घूमता।",
  "settings.dynamicWorkflow": "डायनेमिक वर्कफ़्लो",
  "settings.dynamicWorkflow.defaultTag": "डिफ़ॉल्ट",
  "settings.dynamicWorkflow.option.alwaysOn": "हमेशा चालू",
  "settings.dynamicWorkflow.option.alwaysOn.description":
    "आप /workflow टाइप कर सकते हैं। आपके अनुरोध के लिए वर्कफ़्लो की ज़रूरत होने पर मॉडल उसे खुद भी शुरू कर सकता है।",
  "settings.dynamicWorkflow.option.disabled": "बंद",
  "settings.dynamicWorkflow.option.disabled.description":
    "वर्कफ़्लो बंद करें। मॉडल नए वर्कफ़्लो शुरू नहीं कर पाएगा और ऑटोमेशन पेज से वर्कफ़्लो टैब हट जाएगा। बातचीत में पहले से मौजूद वर्कफ़्लो अब भी पढ़े जा सकेंगे।",
  "settings.dynamicWorkflow.option.onDemand": "कमांड देने पर",
  "settings.dynamicWorkflow.option.onDemand.description":
    "मॉडल तभी वर्कफ़्लो शुरू करता है जब आप /workflow टाइप करते हैं।",
  "settings.dynamicWorkflow.saveError":
    "डायनेमिक वर्कफ़्लो सेटिंग सहेजी नहीं जा सकी",
  "settings.dynamicWorkflowDescription":
    "मॉडल को एक साथ काम करने वाले कई सबएजेंट का समन्वय करने दें, ताकि वह जटिल टास्क संभाल सके और बेहतरीन नतीजे दे सके।",
  "settings.embeddedBrowserAllowInsecureCertificates":
    "सर्टिफ़िकेट की त्रुटियाँ अनदेखी करें",
  "settings.embeddedBrowserAllowInsecureCertificatesDescription":
    "यह सेटिंग चालू होने पर बिल्ट-इन ब्राउज़र HTTPS सर्टिफ़िकेट की जाँच बंद कर देता है। इसका असर केवल बिल्ट-इन ब्राउज़र पर होता है। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.embeddedBrowserAllowInsecureCertificatesSavedHint":
    "सर्टिफ़िकेट सेटिंग सहेज ली गई। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.evolution.after": "लागू करने के बाद",
  "settings.evolution.applicationsTitle": "लागू किए गए बदलाव",
  "settings.evolution.applied":
    "{path} लागू किया गया (रीप्ले निर्णय: {verdict})",
  "settings.evolution.apply": "लागू करें",
  "settings.evolution.autoCycleInterval": "स्वतः-विकास अंतराल (घंटे)",
  "settings.evolution.autoCycleIntervalDescription":
    "समय आने पर स्वतः संकेत → उम्मीदवार → प्रस्ताव निर्माण चलाता है; डिफ़ॉल्ट साप्ताहिक (168)। बंद करने के लिए 0 रखें। प्रस्ताव आपकी स्वीकृति की प्रतीक्षा करते हैं — रीप्ले सत्यापन लागू करते समय होता है, और संपत्तियाँ कभी अपने आप नहीं बदलतीं।",
  "settings.evolution.before": "मौजूदा सामग्री",
  "settings.evolution.beforeMissing":
    "(लक्ष्य फ़ाइल मौजूद नहीं है; इसे बनाया जाएगा)",
  "settings.evolution.description":
    "प्रस्ताव, रीप्ले साक्ष्य और लागू करने के रिकॉर्ड कार्यक्षेत्र की .evolution निर्देशिका में रहते हैं। हर लागू करने से पहले रीप्ले चलता है; घटिया या अनिर्णीत निर्णय डिफ़ॉल्ट रूप से अस्वीकृत होता है।",
  "settings.evolution.empty":
    "इस कार्यक्षेत्र में अभी समीक्षा के लिए कोई प्रस्ताव नहीं है।",
  "settings.evolution.forceApply": "फिर भी लागू करें (दर्ज होगा)",
  "settings.evolution.loading": "लोड हो रहा है…",
  "settings.evolution.proposalsTitle": "समीक्षा की प्रतीक्षा में प्रस्ताव",
  "settings.evolution.refresh": "रीफ़्रेश करें",
  "settings.evolution.refused": "लागू करना अस्वीकृत: {reason}",
  "settings.evolution.replayMissing": "रीप्ले: सत्यापित नहीं",
  "settings.evolution.replayVerdict": "रीप्ले: {verdict}",
  "settings.evolution.revert": "वापस लें",
  "settings.evolution.reverted": "{path} वापस लिया गया",
  "settings.evolution.runsTitle": "हाल के विकास चक्र",
  "settings.evolution.title": "विकास",
  "settings.evolution.unavailable":
    "यह होस्ट विकास सेवा उजागर नहीं करता (स्थानीय डेस्कटॉप होस्ट आवश्यक है)।",
  "settings.evolution.workspaceLabel": "कार्यक्षेत्र पथ",
  "settings.evolution.workspacePlaceholder":
    "समीक्षा हेतु कार्यक्षेत्र का पूर्ण पथ",
  "settings.fontSize": "कोड का फ़ॉन्ट आकार",
  "settings.fontSizeDescription":
    "कोड ब्लॉक, फ़ाइल प्रीव्यू और डिफ़ व्यू के लिए डिफ़ॉल्ट फ़ॉन्ट आकार बदलें।",
  "settings.fontSmoothing": "फ़ॉन्ट स्मूदिंग",
  "settings.fontSmoothingDescription":
    "ग्रेस्केल स्मूदिंग का उपयोग करें। अक्षर पतले दिख सकते हैं। असर डिस्प्ले के हिसाब से बदलता है।",
  "settings.hooks.add": "नया हुक",
  "settings.hooks.advanced": "उन्नत",
  "settings.hooks.args": "आर्ग्युमेंट",
  "settings.hooks.argsHint": "हर पंक्ति में एक argv आर्ग्युमेंट दर्ज करें।",
  "settings.hooks.argsPlaceholder": "हर पंक्ति में एक argv आर्ग्युमेंट",
  "settings.hooks.async": "बैकग्राउंड में चलाएँ",
  "settings.hooks.backToList": "वापस",
  "settings.hooks.command": "कमांड",
  "settings.hooks.commandPlaceholder": "जैसे echo 'Hello from hook'",
  "settings.hooks.customJson": "कस्टम फ़ील्ड का JSON",
  "settings.hooks.customJsonObjectError":
    "कस्टम फ़ील्ड एक JSON ऑब्जेक्ट के रूप में होने चाहिए।",
  "settings.hooks.customJsonParseError":
    "कस्टम फ़ील्ड का JSON पार्स नहीं हो सका।",
  "settings.hooks.delete": "हुक हटाएँ",
  "settings.hooks.deleteDescription": "{event} हुक हटाएँ?",
  "settings.hooks.description":
    "टास्क के जीवनचक्र से जुड़े हुक प्रबंधित करें ताकि तय इवेंट पर कमांड अपने आप चलें।",
  "settings.hooks.disabled": "अक्षम",
  "settings.hooks.edit": "हुक संपादित करें",
  "settings.hooks.empty": "कोई हुक कॉन्फ़िगर नहीं किया गया है",
  "settings.hooks.enabled": "सक्षम",
  "settings.hooks.event": "इवेंट",
  "settings.hooks.group.compatibility": "इम्पोर्ट के लिए उपलब्ध",
  "settings.hooks.group.configured": "कॉन्फ़िगर किए गए हुक",
  "settings.hooks.group.installed": "इंस्टॉल किए गए",
  "settings.hooks.group.legacy": "पुराना वर्शन",
  "settings.hooks.group.plugins": "प्लगइन हुक",
  "settings.hooks.import": "इम्पोर्ट करें",
  "settings.hooks.imported": "हुक इम्पोर्ट हुआ",
  "settings.hooks.matchAll": "सभी से मैच करें",
  "settings.hooks.matcher": "मैचर",
  "settings.hooks.matcherHint":
    "इस इवेंट के सभी इनपुट से मैच करने के लिए इसे खाली छोड़ें।",
  "settings.hooks.matcherPlaceholder": "जैसे Write, Edit, Bash",
  "settings.hooks.plugin.authorize": "hooks अधिकृत करें",
  "settings.hooks.plugin.authorized":
    "इस प्लगइन के hooks चलाने के लिए अधिकृत किए गए",
  "settings.hooks.plugin.remoteReadOnly":
    "प्लगइन hook प्राधिकरण केवल डेस्कटॉप पर तय हो सकता है",
  "settings.hooks.plugin.revoke": "प्राधिकरण रद्द करें",
  "settings.hooks.plugin.revoked":
    "इस प्लगइन का hook प्राधिकरण रद्द किया गया (यह आधिकारिक प्लगइन भी रोक देता है)",
  "settings.hooks.plugin.trustFailed":
    "प्राधिकरण लिखा नहीं जा सका; उपयोगकर्ता कॉन्फ़िग फ़ाइल में लिखने की अनुमति जाँचें",
  "settings.hooks.plugin.trustFailedRemote":
    "प्लगइन hook प्राधिकरण केवल डेस्कटॉप पर तय हो सकता है। कृपया वहाँ अधिकृत करें।",
  "settings.hooks.plugin.trustRequired": "अधिकृत नहीं",
  "settings.hooks.plugin.trustRequiredRemote":
    "डेस्कटॉप प्राधिकरण की प्रतीक्षा",
  "settings.hooks.plugin.trustedRemote": "अधिकृत",
  "settings.hooks.review.notice":
    "हुक सैंडबॉक्स के बाहर चल सकते हैं, इसलिए हाल ही में इंस्टॉल किए गए या बदले गए सभी हुक की समीक्षा करें।",
  "settings.hooks.review.reason.blocked_by_policy":
    "नीति के तहत ब्लॉक किया गया",
  "settings.hooks.review.reason.bundle_changed":
    "हुक का कॉन्फ़िगरेशन बदल गया है — समीक्षा ज़रूरी है",
  "settings.hooks.review.reason.config_rebuild_failed":
    "हुक का कॉन्फ़िगरेशन दोबारा बनाया नहीं जा सका",
  "settings.hooks.review.reason.config_unreadable":
    "हुक का कॉन्फ़िगरेशन पढ़ा नहीं जा सका",
  "settings.hooks.review.reason.config_write_failed":
    "हुक का कॉन्फ़िगरेशन लिखा नहीं जा सका",
  "settings.hooks.review.reason.host_unavailable":
    "इस कनेक्शन से इस हुक की समीक्षा नहीं की जा सकती",
  "settings.hooks.review.reason.interaction_timeout":
    "समीक्षा का समय समाप्त हो गया",
  "settings.hooks.review.reason.policy_requires_pretrust":
    "नीति के अनुसार हुक को पहले से भरोसेमंद घोषित करना ज़रूरी है",
  "settings.hooks.review.reason.rejected": "अनुरोध अस्वीकार हुआ",
  "settings.hooks.review.reason.review_superseded":
    "समीक्षा अपडेट हुई है — फिर से पुष्टि करें",
  "settings.hooks.review.reason.snapshot_mismatch":
    "हुक का कॉन्फ़िगरेशन बदल गया है — समीक्षा ज़रूरी है",
  "settings.hooks.review.reason.trust_store_corrupt":
    "ट्रस्ट स्टोर खराब हो गया है — समीक्षा ज़रूरी है",
  "settings.hooks.review.scriptUnavailable":
    "स्क्रिप्ट मौजूद नहीं है या पढ़ी नहीं जा सकती",
  "settings.hooks.review.trust": "भरोसा करें",
  "settings.hooks.review.unavailable":
    "इस कनेक्शन से इस हुक को भरोसेमंद घोषित नहीं किया जा सकता।",
  "settings.hooks.review.worktreeNotice":
    "आपका भरोसा स्रोत रिपॉज़िटरी {path} और उसके वर्कट्री पर लागू होता है।",
  "settings.hooks.scopeUnknown": "दायरा अज्ञात है",
  "settings.hooks.searchEmpty": "आपकी खोज से मेल खाने वाला कोई हुक नहीं मिला।",
  "settings.hooks.searchPlaceholder": "हुक खोजें...",
  "settings.hooks.sessionSnapshot":
    "हुक में किए गए बदलाव नए सेशन पर लागू होते हैं।",
  "settings.hooks.shell": "शेल",
  "settings.hooks.shellPlaceholder": "सिस्टम डिफ़ॉल्ट",
  "settings.hooks.statusMessage": "स्थिति संदेश",
  "settings.hooks.statusMessagePlaceholder": "जैसे वर्कस्पेस की जाँच हो रही है",
  "settings.hooks.timeout": "टाइमआउट (सेकंड)",
  "settings.hooks.timeoutHint": "टाइमआउट सेकंड में",
  "settings.hooks.title": "हुक",
  "settings.hooks.type": "रनर",
  "settings.hooks.type.command": "शेल कमांड",
  "settings.hooks.type.process": "प्रोसेस",
  "settings.hostFacts.copies":
    "{count} प्रतियाँ, कुल {humanBytes}, {staleCount} पुरानी",
  "settings.hostFacts.copiesEmpty":
    "अभी सैंडबॉक्स कार्यक्षेत्र की कोई प्रति नहीं है (जब आप OS सैंडबॉक्स चालू करके सत्र चलाएँगे तब दिखेंगी)",
  "settings.hostFacts.copiesLabel": "सैंडबॉक्स कार्यक्षेत्र प्रतियाँ",
  "settings.hostFacts.description":
    "ये इस मशीन के तथ्य हैं (एजेंट द्वारा डिस्क पर लिखे गए)। यह पृष्ठ केवल इन्हें पढ़ता है; रिमोट कार्यक्षेत्र और वेब क्लाइंट इन्हें नहीं देख सकते।",
  "settings.hostFacts.imageWorkflowLabel": "इमेज वर्कफ़्लो टेम्पलेट",
  "settings.hostFacts.title": "यह मशीन",
  "settings.hostFacts.videoWorkflowLabel":
    "वीडियो वर्कफ़्लो टेम्पलेट (प्रयोगात्मक)",
  "settings.hostFacts.workflowHowTo":
    "स्थानीय इमेज जनरेशन के लिए एक और कदम चाहिए: ComfyUI से वर्कफ़्लो को「Save (API Format)」से निर्यात करें और ऊपर दिए पथ पर रखें (रीस्टार्ट की आवश्यकता नहीं)।",
  "settings.hostFacts.workflowMissing": "अनुपस्थित: {path}",
  "settings.hostFacts.workflowPresent": "मौजूद: {path}",
  "settings.httpProxy": "HTTP प्रॉक्सी",
  "settings.httpProxyCaCertPath": "कस्टम सर्टिफ़िकेट",
  "settings.httpProxyCaCertPathDescription":
    "वैकल्पिक। PEM रूट सर्टिफ़िकेट का पाथ सेट करें। मॉडल, MCP, कमांड टूल और एक्सटेंशन को यह पाथ NODE_EXTRA_CA_CERTS के तौर पर दिया जाएगा। रेंडरर भी सर्टिफ़िकेट की जाँच करते समय इस रूट सर्टिफ़िकेट पर भरोसा करेगा। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.httpProxyCaCertPathPlaceholder":
    "उदाहरण: /Users/name/certs/root-ca.pem",
  "settings.httpProxyDescription":
    'मॉडल, MCP, कमांड टूल, एक्सटेंशन और ऐप रेंडरर का आउटगोइंग ट्रैफ़िक इस प्रॉक्सी से भेजें। सिस्टम के एनवायरनमेंट वेरिएबल नहीं पढ़े जाते। खाली छोड़ने पर यह ट्रैफ़िक सीधे जाता है और एम्बेडेड ब्राउज़र सिस्टम की प्रॉक्सी सेटिंग्स इस्तेमाल करता है। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें। एक्सटेंशन के लिए आप कमांड सेंटर से "Reload extensions" भी चला सकते हैं।',
  "settings.httpProxyNoProxy": "प्रॉक्सी के बिना कनेक्ट होने वाले होस्ट",
  "settings.httpProxyNoProxyDescription":
    "इन होस्ट से मेल खाने वाले अनुरोध HTTP प्रॉक्सी के बिना सीधे जाते हैं। नियमों को कॉमा से अलग करें। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.httpProxyNoProxyPlaceholder":
    "उदाहरण: localhost,127.0.0.1,::1,.example.com,*.corp.com",
  "settings.httpProxyPlaceholder":
    "खाली छोड़ने पर एम्बेडेड ब्राउज़र सिस्टम प्रॉक्सी इस्तेमाल करेगा। उदाहरण: http://127.0.0.1:7890",
  "settings.httpProxySavedHint":
    "नेटवर्क प्रॉक्सी सेटिंग्स सहेज ली गई हैं। बदलाव लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.identity.addressStyle": "संबोधन शैली",
  "settings.identity.addressStyle.brief": "संक्षिप्त",
  "settings.identity.addressStyle.casual": "अनौपचारिक",
  "settings.identity.addressStyle.formal": "औपचारिक",
  "settings.identity.addressStyleHint":
    "USER.md में addressStyle के रूप में लिखा जाता है।",
  "settings.identity.addressStyleNone": "संबंध के अनुसार चलें",
  "settings.identity.addressUnset": "सेट नहीं — कोई नाम गढ़ा नहीं जाता",
  "settings.identity.assistantName": "सहायक का नाम",
  "settings.identity.assistantNameHint":
    "IDENTITY.md में name के रूप में लिखा जाता है। खाली छोड़ने पर अंतर्निहित नाम Quin उपयोग होता है।",
  "settings.identity.assistantNamePlaceholder": "जैसे Quin",
  "settings.identity.behavior.clampedItem": "{knob}: {from} → {to}",
  "settings.identity.behavior.clampedTitle": "सीमित",
  "settings.identity.behavior.description":
    "SOUL.md के behavior फ़ील्ड से पढ़ा जाता है। पहले प्रभावी सेटिंग दिखाई जाती हैं, फिर जो सीमित या हटाए गए — सुरक्षा नीति पर बात नहीं होती।",
  "settings.identity.behavior.droppedReason.hard_bottom_line": "अंतिम सीमा",
  "settings.identity.behavior.droppedReason.invalid_value": "अमान्य मान",
  "settings.identity.behavior.droppedReason.unauthorized_tool": "अनधिकृत टूल",
  "settings.identity.behavior.droppedReason.unknown_knob": "अज्ञात सेटिंग",
  "settings.identity.behavior.droppedTitle":
    "हटाया गया (असुरक्षित या अमान्य — लागू नहीं)",
  "settings.identity.behavior.empty": "पर्सोना कोई व्यवहार सेटिंग नहीं बताता।",
  "settings.identity.behavior.knob.askBeforeNonDestructiveEdit":
    "गैर-विनाशकारी संपादन से पहले पूछें",
  "settings.identity.behavior.knob.autoRunTests": "टेस्ट स्वतः चलाएँ",
  "settings.identity.behavior.knob.languageStyle": "शब्दावली पसंद",
  "settings.identity.behavior.knob.optionsCount": "विकल्पों की संख्या",
  "settings.identity.behavior.knob.planFirst": "पहले योजना बनाएँ",
  "settings.identity.behavior.knob.preferredToolOrder": "टूल का क्रम",
  "settings.identity.behavior.knob.proactiveness": "सक्रियता",
  "settings.identity.behavior.knob.verbosity": "विस्तार स्तर",
  "settings.identity.behavior.title": "पर्सोना द्वारा बताया गया व्यवहार",
  "settings.identity.description":
    "ये पहचान फ़ाइलें हैं (~/.quin/identity/*.md): सहायक का नाम, आपको कैसे संबोधित करता है, उसका पर्सोना और आपका कार्य संबंध। इन्हें किसी भी एडिटर में बदलें — बदलाव तुरंत लागू होते हैं; सेटिंग्स में स्पष्ट रूप से दिए मान को प्राथमिकता मिलती है।",
  "settings.identity.directory": "पहचान निर्देशिका",
  "settings.identity.directoryHint":
    "तीनों फ़ाइलें यहीं हैं और सीधे संपादित की जा सकती हैं।",
  "settings.identity.dirtyHint": "बिना सहेजे बदलाव",
  "settings.identity.effective": "अभी प्रभावी",
  "settings.identity.effectiveHint":
    "नाम और संबोधन हर फ़ील्ड में सेटिंग्स > पहचान फ़ाइलें > डिफ़ॉल्ट के क्रम से तय होते हैं, इसलिए फ़ाइल का मान हमेशा प्रभावी नहीं होता।",
  "settings.identity.effectiveValue":
    "{name} (स्रोत: {source}) · संबोधन: {address}",
  "settings.identity.export": "निर्यात",
  "settings.identity.exportDone":
    "{count} फ़ाइलें {directory} में निर्यात की गईं",
  "settings.identity.externalChanged":
    "पहचान फ़ाइलें डिस्क पर बदल गई हैं। बिना सहेजे बदलाव सुरक्षित रखे गए हैं — तैयार होने पर फिर लोड करें।",
  "settings.identity.import": "आयात",
  "settings.identity.importConfirm":
    "{directory} से आयात मौजूदा फ़ाइलों को बदल देगा (वहाँ न मौजूद फ़ाइलें छोड़ दी जाएंगी)। जारी रखें?",
  "settings.identity.importDone": "पहचान फ़ाइलें आयात हो गईं",
  "settings.identity.loading": "पहचान फ़ाइलें लोड हो रही हैं…",
  "settings.identity.localOnly": "यह होस्ट पहचान सेटिंग्स उपलब्ध नहीं कराता",
  "settings.identity.openDirectory": "फ़ोल्डर खोलें",
  "settings.identity.outputStyle": "प्लगइन पर्सोना",
  "settings.identity.outputStyle.dangling":
    "चुने गए पर्सोना को देने वाला प्लगइन अब मौजूद नहीं है (अनइंस्टॉल या नाम बदला), इसलिए पहचान फ़ाइलें लागू होती हैं।",
  "settings.identity.outputStyle.followSoul":
    "पहचान फ़ाइलों का पालन करें (SOUL.md)",
  "settings.identity.outputStyleHint":
    "किसी प्लगइन के पर्सोना को चुनना पहचान फ़ाइलों के SOUL.md से ऊपर रहता है (सत्र-विशिष्ट स्पष्ट शैली फिर भी जीतती है)। {count} उपलब्ध।",
  "settings.identity.relationship": "कार्य संबंध",
  "settings.identity.relationship.client": "ग्राहक",
  "settings.identity.relationship.colleague": "सहकर्मी",
  "settings.identity.relationship.lead": "रिपोर्टिंग लाइन",
  "settings.identity.relationship.mentor": "मेंटर",
  "settings.identity.relationship.partner": "साझेदार",
  "settings.identity.relationshipHint":
    "USER.md में relationship के रूप में लिखा जाता है; यह डिफ़ॉल्ट लहजा और संबोधन शैली देता है।",
  "settings.identity.relationshipNone": "निर्दिष्ट नहीं",
  "settings.identity.reload": "फिर लोड करें",
  "settings.identity.save": "पहचान फ़ाइलों में सहेजें",
  "settings.identity.saved": "सहेजा गया",
  "settings.identity.saving": "सहेजा जा रहा है…",
  "settings.identity.scan.hint":
    "ये केवल चेतावनियाँ हैं और सहेजने को कभी नहीं रोकतीं: पर्सोना व्यवहार बदल सकता है, पर सुरक्षा नीति संरचित फ़ील्ड पढ़ती है, कभी गद्य नहीं।",
  "settings.identity.scan.item": "{source} पंक्ति {line} · {label}: {excerpt}",
  "settings.identity.scan.title": "पर्सोना का वह पाठ जिस पर ध्यान दें",
  "settings.identity.settingsOverride": "सेटिंग्स में स्पष्ट मान मौजूद हैं",
  "settings.identity.settingsOverrideHint":
    "ऊपर के भाग में भरा नाम या संबोधन पहचान फ़ाइलों के उसी फ़ील्ड को ओवरराइड करता है। केवल फ़ाइलों पर निर्भर रहने के लिए वह भाग खाली करें।",
  "settings.identity.soulName": "पर्सोना का नाम",
  "settings.identity.soulNameHint":
    "SOUL.md में name के रूप में लिखा जाता है; यह आउटपुट शैली का नाम भी है।",
  "settings.identity.soulNamePlaceholder": "जैसे गहन एकाग्रता",
  "settings.identity.soulPrompt": "पर्सोना पाठ",
  "settings.identity.soulPromptHint":
    "SOUL.md के मुख्य भाग में लिखा जाता है और आउटपुट शैली के रूप में इंजेक्ट होता है: लहजा, शैली, काम करने का तरीका।",
  "settings.identity.soulPromptPlaceholder":
    "जैसे औपचारिकता छोड़ें और सीधे निष्कर्ष से शुरू करें; अनुमान लगाने के बजाय पूछें।",
  "settings.identity.source.default": "डिफ़ॉल्ट",
  "settings.identity.source.file": "पहचान फ़ाइल",
  "settings.identity.source.setting": "सेटिंग्स",
  "settings.identity.source.unset": "सेट नहीं",
  "settings.identity.title": "नाम और पहचान",
  "settings.identity.userAddress": "आपको कैसे संबोधित करता है",
  "settings.identity.userAddressHint":
    "USER.md में address के रूप में लिखा जाता है। खाली का अर्थ है कोई संबोधन नहीं — कोई नाम गढ़ा नहीं जाता।",
  "settings.identity.userAddressPlaceholder": "जैसे बॉस",
  "settings.imageSafety.classifierUrl": "समीक्षा सेवा URL",
  "settings.imageSafety.classifierUrlHint":
    "इस URL पर { imageBase64, mimeType } के साथ POST करें और { blocked, reason?, score? } लौटाएँ। कोई भी स्थानीय सेवा लगभग बीस पंक्तियों में इस स्वरूप के अनुरूप हो सकती है।",
  "settings.imageSafety.classifierUrlMissing":
    "बिना URL के चालू: जनरेशन सीधे अस्वीकार होगा (बिना जाँच कुछ नहीं बनेगा)।",
  "settings.imageSafety.description":
    "स्थानीय इमेज जनरेशन किसी अपस्ट्रीम मॉडरेशन से नहीं गुज़रता, इसलिए यह मशीन-स्तरीय सुरक्षा जाल है। निर्णय आपके बताए स्थानीय समीक्षा सेवा पर छोड़ा जाता है — Quin Work केवल तय करता है कि उसे कब बुलाना है और जब नहीं बुला सकता तो बनाने से इनकार कर देता है। कीवर्ड-सूची जैसी जाँच अंतर्निहित नहीं है।",
  "settings.imageSafety.enabled": "कंटेंट फ़िल्टर चालू करें",
  "settings.imageSafety.enabledHint":
    "हर बनी इमेज सहेजने से पहले समीक्षा सेवा को भेजी जाती है; कोई इमेज ब्लॉक हुई तो इस रन का कुछ भी नहीं सहेजा जाता।",
  "settings.imageSafety.save": "सहेजें",
  "settings.imageSafety.saved": "सहेजा गया",
  "settings.imageSafety.threshold": "ब्लॉक सीमा",
  "settings.imageSafety.thresholdHint":
    "0–1, डिफ़ॉल्ट 0.5। केवल तब उपयोग होता है जब सेवा स्कोर लौटाए (स्पष्ट blocked फ़्लैग प्राथमिक है)। डिफ़ॉल्ट के लिए खाली छोड़ें।",
  "settings.imageSafety.title": "जनरेटेड कंटेंट फ़िल्टर",
  "settings.integratedTerminalShell": "इंटीग्रेटेड टर्मिनल शेल",
  "settings.integratedTerminalShell.auto": "ऑटो",
  "settings.integratedTerminalShellDescription":
    "यह शेल नए सेशन और ऐप रीस्टार्ट होने के बाद बहाल किए गए सेशन में इस्तेमाल होता है। सक्रिय सेशन अपना मौजूदा शेल इस्तेमाल करते रहते हैं। Windows पर Bash इसी शेल का उपयोग करता है। ऑटो विकल्प पहले Git Bash आज़माता है, फिर cmd.exe।",
  "settings.interfaceMode": "इंटरफ़ेस मोड",
  "settings.interfaceMode.coding": "कोडिंग मोड",
  "settings.interfaceMode.description":
    "ऑफ़िस मोड में सारांश और नतीजों पर ज़ोर रहता है। कोडिंग मोड में कमांड, आउटपुट और कोड में हुए बदलाव दिखते हैं।",
  "settings.interfaceMode.office": "ऑफ़िस मोड",
  "settings.keepAwakeWhileRunning": "कंप्यूटर चालू रखें",
  "settings.keepAwakeWhileRunningDescription":
    "निष्क्रिय रहने पर सिस्टम को स्लीप मोड में जाने से रोकें। आप अब भी खुद सिस्टम को स्लीप मोड में डाल सकते हैं या लैपटॉप का ढक्कन बंद कर सकते हैं। केवल डेस्कटॉप पर उपलब्ध।",
  "settings.legacyImport.conflict.merge":
    "मिलाएँ: जो नहीं है भरें, मौजूदा डेटा रखें",
  "settings.legacyImport.conflict.overwrite":
    "अधिलेखित करें: मौजूदा डेटा को स्रोत से बदलें",
  "settings.legacyImport.conflict.skip": "छोड़ें और रिपोर्ट करें (डिफ़ॉल्ट)",
  "settings.legacyImport.conflictLabel": "जब वही डेटा पहले से हो",
  "settings.legacyImport.credentialsHint":
    "डिफ़ॉल्ट रूप से छोड़ा जाता है। पुराने क्रेडेंशियल पहले ही अमान्य हो सकते हैं, इसलिए संभवतः आपको फिर से साइन इन करना होगा।",
  "settings.legacyImport.credentialsLabel": "क्रेडेंशियल भी आयात करें",
  "settings.legacyImport.description":
    "पिछले संस्करण की डेटा निर्देशिका से सत्र, कार्य सूचकांक, स्किल, वर्कफ़्लो और स्मृतियाँ वर्तमान में कॉपी करता है। स्रोत निर्देशिका केवल पढ़ी जाती है, कभी बदली नहीं जाती।",
  "settings.legacyImport.errorTitle": "आयात विफल",
  "settings.legacyImport.inspect": "जाँचें",
  "settings.legacyImport.preview": "पूर्वावलोकन",
  "settings.legacyImport.reportCounts":
    "आयातित {copied}, छोड़े {skipped}, विफल {failed}",
  "settings.legacyImport.reportSnapshot": "वापसी स्नैपशॉट: {snapshot}",
  "settings.legacyImport.reportTitle": "आयात पूरा हुआ",
  "settings.legacyImport.reportTitleDryRun":
    "पूर्वावलोकन परिणाम (कुछ नहीं लिखा गया)",
  "settings.legacyImport.rollback": "आयात से पहले की स्थिति पर लौटें",
  "settings.legacyImport.rollbackConfirmDescription":
    "यह {target} को आयात से पहले लिए स्नैपशॉट से बदल देता है। तब से लिखा गया सब कुछ खो जाएगा, और यह क्रिया पूर्ववत नहीं हो सकती।",
  "settings.legacyImport.rollbackConfirmTitle":
    "मौजूदा डेटा को स्नैपशॉट से बदलें?",
  "settings.legacyImport.rollbackDone": "स्नैपशॉट से वापस लाया गया: {target}",
  "settings.legacyImport.sourceLabel": "स्रोत डेटा निर्देशिका",
  "settings.legacyImport.sourcePlaceholder":
    "पुरानी डेटा निर्देशिका का पूर्ण पथ",
  "settings.legacyImport.start": "आयात शुरू करें",
  "settings.legacyImport.targetHint": "यहाँ आयात होगा: {target}",
  "settings.legacyImport.title": "पिछले संस्करण से डेटा आयात करें",
  "settings.legacyImport.unsupportedTitle": "स्रोत निर्देशिका उपलब्ध नहीं",
  "settings.lightTheme": "कोड की लाइट थीम",
  "settings.lightThemeDescription":
    "लाइट इंटरफ़ेस में कोड हाइलाइट करने की थीम।",
  "settings.locale": "भाषा",
  "settings.locale.en-US": "अंग्रेज़ी",
  "settings.locale.system": "सिस्टम डिफ़ॉल्ट",
  "settings.locale.zh-CN": "सरलीकृत चीनी",
  "settings.localeDescription": "ऐप के इंटरफ़ेस की भाषा चुनें।",
  "settings.mcp.create.open": "MCP सर्वर जोड़ें",
  "settings.mcp.deleteConfirmAction": "सर्वर हटाएँ",
  "settings.mcp.deleteConfirmDescription":
    "यह कार्रवाई वापस नहीं ली जा सकती। फ़ाइल से सर्वर का कॉन्फ़िगरेशन हटा दिया जाएगा।",
  "settings.mcp.deleteConfirmTitle": "MCP सर्वर “{name}” हटाएँ?",
  "settings.mcp.description":
    "Quin Agent में इस्तेमाल होने वाले MCP सर्वर कॉन्फ़िगरेशन प्रबंधित करें।",
  "settings.mcp.emptyDescription":
    "एजेंट की क्षमताएँ बढ़ाने के लिए MCP सर्वर जोड़ें।",
  "settings.mcp.emptyTitle": "अभी कोई MCP सर्वर नहीं है",
  "settings.mcp.failure.adviceTitle": "सुझाए गए कदम",
  "settings.mcp.failure.coding_plan_required":
    "इस खाते में कोई Coding Plan नहीं है। इस MCP सर्वर का इस्तेमाल करने के लिए Coding Plan खरीदें या कॉन्फ़िगर करें।",
  "settings.mcp.failure.config_invalid":
    "MCP कॉन्फ़िगरेशन अमान्य है। सर्वर सेटिंग्स जाँचें।",
  "settings.mcp.failure.connection_failed":
    "MCP सर्वर से कनेक्ट नहीं हो सका। बाद में फिर कोशिश करें।",
  "settings.mcp.failure.connection_timeout":
    "MCP सर्वर से कनेक्ट करने की समय सीमा समाप्त हो गई। बाद में फिर कोशिश करें।",
  "settings.mcp.failure.errorDetails": "त्रुटि का विवरण",
  "settings.mcp.failure.network_unreachable":
    "MCP सर्वर से कनेक्ट नहीं हो सका। नेटवर्क, प्रॉक्सी और सर्वर का URL जाँचें।",
  "settings.mcp.failure.not_authenticated":
    "आपने लॉगिन नहीं किया है। इस MCP सर्वर का इस्तेमाल करने के लिए Quin में लॉगिन करें।",
  "settings.mcp.failure.oauth_authorization_failed":
    "MCP की अनुमति प्रक्रिया पूरी नहीं हुई या उसकी समय सीमा समाप्त हो गई। दोबारा अनुमति दें।",
  "settings.mcp.failure.official_origin_untrusted":
    "MCP सर्वर का URL सुरक्षा जाँच में विफल रहा। कनेक्शन रोक दिया गया।",
  "settings.mcp.failure.process_start_failed": "MCP प्रोसेस शुरू नहीं हो सका।",
  "settings.mcp.failure.protocol_error":
    "MCP प्रोटोकॉल अनुरोध विफल रहा। क्लाइंट और सर्वर असंगत हो सकते हैं।",
  "settings.mcp.failure.protocol_negotiation_failed":
    "MCP प्रोटोकॉल नेगोशिएशन विफल रहा। सर्वर का वर्शन असंगत हो सकता है। इस सर्वर को संपादित करके “प्रोटोकॉल वर्शन” को “पुराने वर्शन के साथ संगतता” पर सेट करके देखें।",
  "settings.mcp.failure.rate_limited":
    "बहुत ज़्यादा MCP अनुरोध भेजे गए हैं। बाद में फिर कोशिश करें।",
  "settings.mcp.failure.runtime_unavailable":
    "MCP रनटाइम उपलब्ध नहीं है। प्लगइन और लोकल डिपेंडेंसी जाँचें।",
  "settings.mcp.failure.server_internal_error":
    "MCP सेवा में आंतरिक त्रुटि हुई। बाद में फिर कोशिश करें।",
  "settings.mcp.failure.server_not_found":
    "MCP सर्वर नहीं मिला। प्लगइन या सर्वर का कॉन्फ़िगरेशन जाँचें।",
  "settings.mcp.failure.server_unavailable":
    "MCP सेवा फ़िलहाल उपलब्ध नहीं है। बाद में फिर कोशिश करें।",
  "settings.mcp.failure.status_unavailable":
    "MCP की स्थिति नहीं मिल सकी। रीफ़्रेश करें या एजेंट रीस्टार्ट करें।",
  "settings.mcp.failure.technicalDetails": "विवरण",
  "settings.mcp.failure.tool_list_failed":
    "MCP सर्वर से कनेक्शन हो गया, लेकिन उसकी टूल सूची नहीं मिल सकी।",
  "settings.mcp.failure.unexpected_disconnect": "MCP कनेक्शन अचानक बंद हो गया।",
  "settings.mcp.failureAdvice.config_invalid":
    "MCP कमांड, आर्ग्युमेंट, सर्वर पता और एनवायरनमेंट वेरिएबल जाँचें। कॉन्फ़िगरेशन ठीक करें, फिर स्थिति रीफ़्रेश करें।",
  "settings.mcp.failureAdvice.connection_failed":
    "नीचे दी गई त्रुटि के आधार पर जाँचें कि सर्वर चल रहा है और कॉन्फ़िगरेशन व नेटवर्क सही हैं। समस्या ठीक करें, फिर स्थिति रीफ़्रेश करें।",
  "settings.mcp.failureAdvice.connection_timeout":
    "सुनिश्चित करें कि सर्वर चल रहा है। नेटवर्क और प्रॉक्सी जाँचें और सर्वर लॉग देखें। अगर सर्वर शुरू होने में समय लगता है, तो कनेक्शन के लिए सेट की गई टाइमआउट अवधि जाँचें।",
  "settings.mcp.failureAdvice.network_unreachable":
    "जाँचें कि जिस डिवाइस पर MCP चल रहा है, उससे सर्वर के पते तक पहुँचा जा सकता है। प्रॉक्सी, VPN, फ़ायरवॉल और पोर्ट की सेटिंग्स जाँचें।",
  "settings.mcp.failureAdvice.oauth_authorization_failed":
    "इस MCP सर्वर का अनुमति लिंक दोबारा खोलें। ब्राउज़र में अनुमति प्रक्रिया पूरी करें, फिर Quin पर लौटकर स्थिति रीफ़्रेश करें।",
  "settings.mcp.failureAdvice.process_start_failed":
    "जिस डिवाइस पर यह MCP चलता है, उस पर स्टार्टअप कमांड, वर्किंग डायरेक्टरी, स्क्रिप्ट पाथ और स्क्रिप्ट चलाने की अनुमतियाँ जाँचें। प्लगइन की डिपेंडेंसी फ़ाइल (जैसे requirements.txt) से Python डिपेंडेंसी इंस्टॉल करें। इसके लिए वही इंटरप्रेटर या वर्चुअल एनवायरनमेंट इस्तेमाल करें जो स्टार्टअप कमांड इस्तेमाल करती है। Node वाले MCP सर्वर के लिए Node.js और पैकेज डिपेंडेंसी जाँचें। एनवायरनमेंट ठीक करने के बाद रीफ़्रेश करें।",
  "settings.mcp.failureAdvice.protocol_error":
    "क्लाइंट और सर्वर के MCP वर्शन जाँचें और सर्वर लॉग में प्रोटोकॉल से जुड़ी त्रुटियाँ देखें। ज़रूरत हो तो प्लगइन या सर्वर अपडेट करें।",
  "settings.mcp.failureAdvice.protocol_negotiation_failed":
    "जाँचें कि सर्वर MCP के किन वर्शन का समर्थन करता है। पुराने सर्वर के लिए उसके कॉन्फ़िगरेशन में “पुराने वर्शन के साथ संगतता” आज़माएँ। सुनिश्चित करें कि सामान्य लॉग प्रोटोकॉल आउटपुट में नहीं लिखे जा रहे हैं।",
  "settings.mcp.failureAdvice.rate_limited":
    "अभी बार-बार कोशिश न करें। अनुरोधों पर लगी रोक हटने के बाद रीफ़्रेश करें और खाते की अनुरोध सीमाएँ जाँचें।",
  "settings.mcp.failureAdvice.runtime_unavailable":
    "जिस डिवाइस पर यह MCP चलता है, उस पर ज़रूरी रनटाइम इंस्टॉल या कॉन्फ़िगर करें। सुनिश्चित करें कि Quin को स्टार्टअप कमांड मिल रही है।",
  "settings.mcp.failureAdvice.server_internal_error":
    "बाद में फिर कोशिश करें। अगर समस्या बनी रहती है, तो सर्विस प्रोवाइडर को नीचे दी गई त्रुटि भेजें। अनुरोध ID मौजूद हो तो उसे भी भेजें।",
  "settings.mcp.failureAdvice.server_not_found":
    "सर्वर का पता, पाथ और प्लगइन वर्शन जाँचें। अगर पता किसी प्लगइन से मिला है, तो प्लगइन के अपडेट जाँचें या प्लगइन प्रोवाइडर से संपर्क करें।",
  "settings.mcp.failureAdvice.server_unavailable":
    "बाद में स्थिति रीफ़्रेश करें। अगर समस्या बनी रहती है, तो सर्विस प्रोवाइडर को नीचे दी गई त्रुटि भेजें। अनुरोध ID मौजूद हो तो उसे भी भेजें।",
  "settings.mcp.failureAdvice.status_unavailable":
    "स्थिति रीफ़्रेश करें। अगर फिर भी स्थिति उपलब्ध नहीं है, तो एजेंट रीस्टार्ट करें और संबंधित डिवाइस पर लॉग जाँचें।",
  "settings.mcp.failureAdvice.tool_list_failed":
    "सर्वर लॉग देखें और सुनिश्चित करें कि tools/list एक मान्य MCP टूल सूची लौटाता है। फिर स्थिति रीफ़्रेश करें।",
  "settings.mcp.failureAdvice.unexpected_disconnect":
    "नीचे दी गई त्रुटि और सर्वर लॉग देखें। जाँचें कि कहीं प्रोसेस बंद तो नहीं हुआ, कोई डिपेंडेंसी गायब तो नहीं है या कनेक्शन बीच में टूटा तो नहीं। फिर स्थिति रीफ़्रेश करें।",
  "settings.mcp.form.add": "जोड़ें",
  "settings.mcp.form.args": "आर्ग्युमेंट (स्पेस से अलग करें)",
  "settings.mcp.form.backToList": "वापस",
  "settings.mcp.form.command": "कमांड",
  "settings.mcp.form.createDescription":
    "नए MCP कॉन्फ़िगरेशन का विवरण भरें, फिर सूची पर लौटने के लिए सहेजें।",
  "settings.mcp.form.createTitle": "नया MCP सर्वर",
  "settings.mcp.form.editDescription":
    "मौजूदा MCP कॉन्फ़िगरेशन बदलें, फिर सूची पर लौटने के लिए सहेजें।",
  "settings.mcp.form.editTitle": "MCP सर्वर संपादित करें",
  "settings.mcp.form.envOptional": "एनवायरनमेंट वेरिएबल (वैकल्पिक)",
  "settings.mcp.form.fullConfig": "पूरा कॉन्फ़िगरेशन",
  "settings.mcp.form.headersOptional": "हेडर (वैकल्पिक)",
  "settings.mcp.form.jsonParseError": "JSON पार्स नहीं हो सका",
  "settings.mcp.form.mode.form": "फ़ॉर्म",
  "settings.mcp.form.name": "नाम",
  "settings.mcp.form.pasteHintMiddle": "या",
  "settings.mcp.form.pasteHintPrefix": "आप",
  "settings.mcp.form.pasteHintSuffix": " पेस्ट कर सकते हैं।",
  "settings.mcp.form.protocolVersion": "प्रोटोकॉल वर्शन",
  "settings.mcp.form.protocolVersion.auto": "ऑटो (सुझाया गया)",
  "settings.mcp.form.protocolVersion.legacy": "पुराने वर्शन के साथ संगतता",
  "settings.mcp.form.protocolVersion.modern": "v2",
  "settings.mcp.form.timeoutMs": "टाइमआउट (मिलीसेकंड)",
  "settings.mcp.form.type": "प्रकार",
  "settings.mcp.form.type.sse": "SSE (Server-Sent Events)",
  "settings.mcp.form.type.stdio": "stdio (लोकल कमांड)",
  "settings.mcp.group.local": "कॉन्फ़िगर किए गए MCP सर्वर",
  "settings.mcp.group.plugin": "प्लगइन के MCP सर्वर",
  "settings.mcp.host.active": "Host में अंतर्निहित",
  "settings.mcp.host.activeDescription":
    "Quin Work यह MCP सर्वर {pluginName} प्लगइन के लिए देता है। इसकी रनटाइम पहचान Host द्वारा प्रबंधित होती है।",
  "settings.mcp.import.action": "इम्पोर्ट करें",
  "settings.mcp.import.open": "बाहरी एजेंटों से MCP सर्वर इम्पोर्ट करें",
  "settings.mcp.oauth.openAuthorization": "अनुमति पेज खोलें",
  "settings.mcp.plugin.active": "बिल्ट-इन",
  "settings.mcp.plugin.activeDescription":
    "यह MCP सर्वर एक सक्रिय प्लगइन उपलब्ध कराता है। वही प्लगइन इसे प्रबंधित करता है।",
  "settings.mcp.plugin.authorizationRequired": "अनुमति ज़रूरी है",
  "settings.mcp.plugin.authorizationRequiredDescription":
    "प्लगइन के इस MCP सर्वर का कनेक्शन पूरा करने के लिए अनुमति पेज खोलें।",
  "settings.mcp.plugin.connected": "कनेक्टेड",
  "settings.mcp.plugin.connectedDescription":
    "प्लगइन का यह MCP सर्वर कनेक्टेड है और उपलब्ध है।",
  "settings.mcp.plugin.connecting": "कनेक्ट हो रहा है...",
  "settings.mcp.plugin.connectingDescription":
    "प्लगइन का यह MCP सर्वर अपने रनटाइम से कनेक्ट हो रहा है।",
  "settings.mcp.plugin.disabled": "प्लगइन बंद है",
  "settings.mcp.plugin.disabledDescription":
    "यह MCP सर्वर एक प्लगइन में शामिल है। सर्वर लोड करने के लिए प्लगइन चालू करें।",
  "settings.mcp.plugin.disconnected": "डिस्कनेक्टेड",
  "settings.mcp.plugin.disconnectedDescription":
    "प्लगइन का यह MCP सर्वर लोड है, लेकिन फ़िलहाल कनेक्टेड नहीं है।",
  "settings.mcp.plugin.unavailable": "लोड नहीं हुआ",
  "settings.mcp.plugin.unavailableDescription":
    "प्लगइन में इस MCP सर्वर की घोषणा है, लेकिन सर्वर फ़िलहाल लोड नहीं है। प्लगइन डायग्नोस्टिक्स देखें।",
  "settings.mcp.refreshFailed": "MCP की स्थिति रीफ़्रेश नहीं हो सकी: {error}",
  "settings.mcp.remoteContext": "मौजूदा रिमोट वर्कस्पेस: {target}",
  "settings.mcp.remoteSync.empty":
    "कोई स्थानीय उपयोगकर्ता MCP सर्वर नहीं मिला।",
  "settings.mcp.remoteSync.existing": "रिमोट पर पहले से मौजूद",
  "settings.mcp.remoteSync.failed": "विफल",
  "settings.mcp.remoteSync.filteredEmpty":
    "सभी स्थानीय उपयोगकर्ता MCP सर्वर रिमोट होस्ट पर पहले से मौजूद हैं।",
  "settings.mcp.remoteSync.loading": "स्थानीय MCP सर्वर लोड हो रहे हैं...",
  "settings.mcp.remoteSync.noSelection":
    "कम से कम एक अनुपस्थित MCP सर्वर चुनें।",
  "settings.mcp.remoteSync.open": "MCP सिंक करें",
  "settings.mcp.remoteSync.resultEmpty": "कोई MCP सिंक परिणाम नहीं लौटा।",
  "settings.mcp.remoteSync.selectAll": "सभी चुनें",
  "settings.mcp.remoteSync.selectionCount": "{selected}/{total} चुने गए",
  "settings.mcp.remoteSync.showExisting": "मौजूद रिमोट MCP सर्वर दिखाएँ",
  "settings.mcp.remoteSync.skipped": "छोड़ा गया",
  "settings.mcp.remoteSync.start": "चुने गए सिंक करें",
  "settings.mcp.remoteSync.synced": "सिंक हुआ",
  "settings.mcp.remoteSync.syncing": "MCP सर्वर सिंक हो रहे हैं...",
  "settings.mcp.remoteSync.target": "लक्ष्य: {target}",
  "settings.mcp.remoteSync.title": "MCP सर्वर को रिमोट लक्ष्य पर सिंक करें",
  "settings.mcp.remoteSync.warningDescription":
    "सिंक स्थानीय उपयोगकर्ता MCP सर्वर कॉन्फ़िगरेशन को रिमोट होस्ट पर कॉपी करता है। HTTP MCP URL कॉपी होते हैं और फ़ाइलसिस्टम MCP पथ चुने गए रिमोट कार्यक्षेत्र के लिए फिर से लिखे जाते हैं, पर सभी निर्भर डेटा और सिस्टम वातावरण क्षमताओं की गारंटी नहीं दी जा सकती। यदि रिमोट वातावरण, अनुमतियों या गायब निर्भरताओं के कारण कोई MCP सर्वर उपलब्ध नहीं है, तो उसे रिमोट सर्वर पर इंस्टॉल करें या निर्भरताएँ जोड़ें।",
  "settings.mcp.remoteSync.warningTitle": "MCP डेटा और वातावरण की उपलब्धता",
  "settings.mcp.searchPlaceholder": "MCP सर्वर खोजें…",
  "settings.mcp.status.connectedReason": "कनेक्टेड है और उपलब्ध है।",
  "settings.mcp.status.connectingReason": "MCP रनटाइम से कनेक्ट हो रहा है।",
  "settings.mcp.status.disconnectedReason": "MCP सर्वर कनेक्टेड नहीं है।",
  "settings.mcp.status.errorReason": "MCP सर्वर कनेक्ट नहीं हो सका।",
  "settings.mcp.status.toolCount": "{count} टूल",
  "settings.mcp.status.unknownReason": "MCP सर्वर की स्थिति उपलब्ध नहीं है।",
  "settings.mcp.statusOnlyUnsupported":
    "यह Quin Agent OAuth की स्थिति रीफ़्रेश नहीं कर सकता। Quin को अपग्रेड या रीस्टार्ट करें, फिर पूरी स्थिति रीफ़्रेश करने के लिए MCP सेटिंग्स दोबारा खोलें।",
  "settings.mcp.trust.action": "भरोसा करें",
  "settings.mcp.trust.deny": "अस्वीकार करें",
  "settings.mcp.trust.failed":
    "घोषणा बदल गई है या भरोसा दर्ज करने की सुविधा उपलब्ध नहीं है। रीफ़्रेश करके फिर कोशिश करें।",
  "settings.mcp.trust.pending": "मौजूदा घोषणा पर अभी भरोसा करना बाकी है",
  "settings.mcp.trust.pendingRemote":
    "मौजूदा घोषणा विश्वास की प्रतीक्षा में है। कनेक्ट करने के लिए इसे डेस्कटॉप ऐप में स्वीकृत करें।",
  "settings.mcp.trust.revoke": "भरोसा वापस लें",
  "settings.mcp.trust.trusted": "मौजूदा घोषणा पर भरोसा किया गया है",
  "settings.mcpServers.import.clearAll": "सभी का चयन हटाएँ",
  "settings.mcpServers.import.collapseSource": "MCP सर्वर छिपाएँ",
  "settings.mcpServers.import.deselectSource":
    "इस स्रोत के सभी MCP सर्वर का चयन हटाएँ",
  "settings.mcpServers.import.empty":
    "इम्पोर्ट करने के लिए कोई MCP सर्वर नहीं मिला। बाहरी एजेंटों की MCP कॉन्फ़िगरेशन फ़ाइलें जाँचें और फिर स्कैन करें।",
  "settings.mcpServers.import.expandSource": "MCP सर्वर दिखाएँ",
  "settings.mcpServers.import.failed": "विफल",
  "settings.mcpServers.import.finish": "हो गया",
  "settings.mcpServers.import.imported": "इम्पोर्ट किए गए",
  "settings.mcpServers.import.importing":
    "Quin में MCP सर्वर इम्पोर्ट हो रहे हैं...",
  "settings.mcpServers.import.itemCount": "{count} MCP सर्वर",
  "settings.mcpServers.import.open": "बाहरी एजेंटों से MCP सर्वर इम्पोर्ट करें",
  "settings.mcpServers.import.resultEmpty":
    "MCP सर्वर इम्पोर्ट का कोई नतीजा नहीं मिला।",
  "settings.mcpServers.import.resultList": "MCP सर्वर इम्पोर्ट के नतीजे",
  "settings.mcpServers.import.scanning":
    "इम्पोर्ट किए जा सकने वाले MCP सर्वर खोजे जा रहे हैं...",
  "settings.mcpServers.import.scope.global": "ग्लोबल",
  "settings.mcpServers.import.scope.project": "प्रोजेक्ट",
  "settings.mcpServers.import.scopeEmpty":
    "इस दायरे में कोई MCP सर्वर नहीं मिला।",
  "settings.mcpServers.import.scopeLabel": "दायरा",
  "settings.mcpServers.import.selectAll": "सभी चुनें",
  "settings.mcpServers.import.selectSource": "इस स्रोत के सभी MCP सर्वर चुनें",
  "settings.mcpServers.import.selectionCount": "चयनित: {selected}/{total}",
  "settings.mcpServers.import.skipReason.sameNameExists":
    "सर्वर पहले से मौजूद है",
  "settings.mcpServers.import.skipped": "छोड़ दिए गए",
  "settings.mcpServers.import.start": "चुने गए MCP सर्वर इम्पोर्ट करें",
  "settings.mcpServers.import.summary":
    "इम्पोर्ट करने के लिए {count} MCP सर्वर मिले",
  "settings.mcpServers.import.target.global":
    "ग्लोबल सेटिंग्स में इम्पोर्ट करें",
  "settings.mcpServers.import.target.project": "प्रोजेक्ट में इम्पोर्ट करें",
  "settings.mcpServers.import.targetLabel": "इम्पोर्ट का टारगेट",
  "settings.mcpServers.import.title":
    "बाहरी एजेंटों के MCP सर्वर इम्पोर्ट करें",
  "settings.mcpTitle": "MCP सर्वर",
  "settings.memory": "मेमोरी",
  "settings.memory.badge.ignored": "अनदेखा",
  "settings.memory.badge.pinned": "पिन किया",
  "settings.memory.clear": "स्मृतियाँ साफ़ करें",
  "settings.memory.clearConfirm":
    "इस कार्यक्षेत्र की सभी {count} स्मृतियाँ साफ़ करें? निर्यात की गई प्रतियाँ अप्रभावित रहेंगी, पर साफ़ करना पूर्ववत नहीं हो सकता।",
  "settings.memory.editor.back": "स्मृतियों पर वापस",
  "settings.memory.editor.confidence": "विश्वास",
  "settings.memory.editor.confidence.high": "उच्च",
  "settings.memory.editor.confidence.low": "निम्न",
  "settings.memory.editor.confidence.medium": "मध्यम",
  "settings.memory.editor.confidence.unrated": "मूल्यांकित नहीं",
  "settings.memory.editor.confidenceDescription":
    "आपको कितना भरोसा है कि यह स्मृति उपयोगी रहेगी। “मूल्यांकित नहीं” और “निम्न” एक नहीं हैं, इसलिए बिना मूल्यांकन वाली प्रविष्टियाँ कभी कम-विश्वास के कारण हटाई नहीं जातीं।",
  "settings.memory.editor.conflict":
    "डिस्क पर फ़ाइल बदल गई (स्मृति निष्कर्षण ने इसे लिखा हो सकता है)। सहेजने से पहले पुनः लोड करें।",
  "settings.memory.editor.content": "स्मृति सामग्री",
  "settings.memory.editor.copySessionId": "सत्र ID कॉपी करें",
  "settings.memory.editor.deleteConfirm":
    "यह स्मृति हटाएँ? इसे पूर्ववत नहीं किया जा सकता।",
  "settings.memory.editor.expiresAt": "समाप्ति तिथि",
  "settings.memory.editor.expiresAtDescription":
    "उस दिन के अंत में इंजेक्ट होना बंद हो जाती है। समाप्ति न चाहिए तो खाली छोड़ें।",
  "settings.memory.editor.ignore": "अनदेखा करें",
  "settings.memory.editor.ignoreDescription":
    "इस स्मृति को पुनःप्राप्ति से बाहर रखें। फ़ाइल डिस्क पर रहती है और आप इसे कभी भी पूर्ववत कर सकते हैं।",
  "settings.memory.editor.indexReadOnly":
    "Quin Work MEMORY.md को स्वतः बनाए रखता है, इसलिए इसे यहाँ संपादित या हटाया नहीं जा सकता।",
  "settings.memory.editor.invalidated": "अमान्य चिह्नित करें",
  "settings.memory.editor.invalidatedDescription":
    "नए तथ्यों ने इस स्मृति को अमान्य कर दिया है: फ़ाइल डिस्क पर रहती है पर अब इंजेक्ट नहीं होती।",
  "settings.memory.editor.jumpOtherWorkspace":
    "यह पुष्टि नहीं हो सकती कि यह स्मृति मौजूदा कार्यक्षेत्र की है, इसलिए यहाँ नहीं खोली जाती (खोजने के लिए सत्र ID कॉपी करें)।",
  "settings.memory.editor.jumpSession": "सत्र पर वापस जाएँ",
  "settings.memory.editor.originSession": "सत्र से",
  "settings.memory.editor.pin": "पिन करें",
  "settings.memory.editor.pinDescription":
    "इस स्मृति को हर अनुरोध में शामिल करें, पुनःप्राप्ति स्कोर के लिए प्रतिस्पर्धा किए बिना।",
  "settings.memory.editor.reload": "पुनः लोड करें",
  "settings.memory.editor.revert": "परिवर्तन वापस लें",
  "settings.memory.editor.saving": "सहेजा जा रहा है…",
  "settings.memory.editor.sessionCopied": "कॉपी किया",
  "settings.memory.editor.stale": "डिस्क पर अपडेट हुआ",
  "settings.memory.mergeConfirm":
    "「{source}」को「{target}」में मिलाएँ? {source} की सामग्री स्रोत चिह्न के साथ {target} में जोड़ी जाती है, फिर {source} हटा दी जाती है।",
  "settings.memory.mergeInto": "में मिलाएँ…",
  "settings.memory.sweep.apply": "इन प्रविष्टियों को साफ़ करें",
  "settings.memory.sweep.dismiss": "अभी नहीं",
  "settings.memory.sweep.reason.expired": "समाप्त ({date})",
  "settings.memory.sweep.reason.invalidated": "नए तथ्यों द्वारा प्रतिस्थापित",
  "settings.memory.sweep.title": "{count} स्मृतियाँ साफ़ करने की सलाह है",
  "settings.memory.sweepInterval": "स्वीप अंतराल (घंटे)",
  "settings.memory.sweepIntervalDescription":
    "समाप्ति, अमान्यता और दोहराव के लिए स्मृतियाँ कितनी बार जाँची जाएँ। यह केवल रिपोर्ट करता है — कुछ भी अपने आप नहीं हटता। निर्धारित स्वीप बंद करने के लिए 0 रखें।",
  "settings.memory.viewer.collapse": "मेमोरी प्रविष्टियाँ समेटें",
  "settings.memory.viewer.description":
    "इस डिवाइस पर हर वर्कस्पेस की सहेजी गई मेमोरी प्रविष्टियाँ देखें।",
  "settings.memory.viewer.disabled":
    "सहेजी गई मेमोरी प्रविष्टियाँ देखने के लिए वर्कस्पेस मेमोरी चालू करें।",
  "settings.memory.viewer.empty":
    "वर्कस्पेस की कोई मेमोरी प्रविष्टि सहेजी नहीं गई है",
  "settings.memory.viewer.expand": "मेमोरी प्रविष्टियाँ फैलाएँ",
  "settings.memory.viewer.fileChanged":
    "यह मेमोरी फ़ाइल पढ़े जाने के दौरान अपडेट हुई। इसे दोबारा खोलें या फ़ाइल सूची रीफ़्रेश करें।",
  "settings.memory.viewer.fileDeleted":
    "यह मेमोरी फ़ाइल हटा दी गई है। फ़ाइल सूची अपडेट करने के लिए उसे रीफ़्रेश करें।",
  "settings.memory.viewer.fileLoading": "फ़ाइल लोड हो रही है...",
  "settings.memory.viewer.fileTooLarge":
    "यह मेमोरी फ़ाइल प्रीव्यू की 5 MiB सीमा से बड़ी है।",
  "settings.memory.viewer.files": "फ़ाइलें",
  "settings.memory.viewer.filesEmpty":
    "इस कार्यक्षेत्र में अभी कोई स्मृति प्रविष्टि नहीं है।",
  "settings.memory.viewer.indexMissing": "MEMORY.md (अभी बनी नहीं है)",
  "settings.memory.viewer.itemCount.one": "{count} आइटम",
  "settings.memory.viewer.itemCount.other": "{count} आइटम",
  "settings.memory.viewer.loading": "मेमोरी प्रविष्टियाँ लोड हो रही हैं...",
  "settings.memory.viewer.localOnly":
    "मेमोरी का विवरण केवल लोकल डेस्कटॉप ऐप में उपलब्ध है। इसे देखने के लिए वहाँ मेमोरी सेटिंग्स खोलें।",
  "settings.memory.viewer.match.content": "मेल: सामग्री",
  "settings.memory.viewer.match.description": "मेल: विवरण",
  "settings.memory.viewer.match.name": "मेल: नाम",
  "settings.memory.viewer.memoryCount.one": "{count} मेमोरी प्रविष्टि",
  "settings.memory.viewer.memoryCount.other": "{count} मेमोरी प्रविष्टियाँ",
  "settings.memory.viewer.noSelection":
    "प्रीव्यू देखने के लिए मेमोरी फ़ाइल चुनें।",
  "settings.memory.viewer.projectsDescription":
    "किसी प्रोजेक्ट की सभी सहेजी गई मेमोरी प्रविष्टियाँ देखने के लिए उसे चुनें।",
  "settings.memory.viewer.refresh": "रीफ़्रेश करें",
  "settings.memory.viewer.searchEmpty": "कोई मेमोरी फ़ाइल नहीं मिली।",
  "settings.memory.viewer.searchPlaceholder": "मेमोरी फ़ाइलें खोजें…",
  "settings.memory.viewer.searchReading":
    "खोज के लिए प्रविष्टि सामग्री पढ़ी जा रही है…",
  "settings.memory.viewer.searchSkipped":
    "{count} प्रविष्टियाँ खोजी नहीं गईं (उनकी सामग्री पढ़ी नहीं जा सकी)।",
  "settings.memory.viewer.title": "वर्कस्पेस की सहेजी गई मेमोरी प्रविष्टियाँ",
  "settings.memory.viewer.tree": "मेमोरी फ़ाइलें",
  "settings.memory.viewer.updated.date": "{date} {time}",
  "settings.memory.viewer.updated.dateMonthDay": "{day}/{month}",
  "settings.memory.viewer.updated.dateYearMonthDay": "{day}/{month}/{year}",
  "settings.memory.viewer.updated.justNow": "अभी-अभी",
  "settings.memory.viewer.updated.minutesAgo": "{count} मिनट पहले",
  "settings.memory.viewer.updated.today": "आज {time}",
  "settings.memory.viewer.updated.weekday": "{weekday} {time}",
  "settings.memory.viewer.updated.weekdayZh": "{weekday}",
  "settings.memory.viewer.updated.yesterday": "कल {time}",
  "settings.memory.viewer.workspaceSearchEmpty": "कोई वर्कस्पेस नहीं मिला।",
  "settings.memory.viewer.workspaceSearchPlaceholder": "वर्कस्पेस खोजें…",
  "settings.memory.viewer.workspaces": "वर्कस्पेस",
  "settings.memory.workspaceMemory": "वर्कस्पेस मेमोरी",
  "settings.memoryDescription":
    "वर्कस्पेस में लंबे समय का कॉन्टेक्स्ट सहेजें और उसका दोबारा इस्तेमाल करें। यह नए सेशन पर लागू होता है। इससे मॉडल अनुरोधों की संख्या और टोकन की लागत बढ़ सकती है।",
  "settings.messageStreamShowReasoning": "सोचने की प्रक्रिया दिखाएँ",
  "settings.messageStreamShowReasoningDescription":
    "मैसेज स्ट्रीम में मॉडल के सोचने की पूरी प्रक्रिया दिखाएँ। बंद होने पर भी हर टर्न में इस प्रक्रिया का पहला हिस्सा दिखाई देता है।",
  "settings.messageStreamShowTodos": "टू-डू सूची दिखाएँ",
  "settings.messageStreamShowTodosDescription":
    "मैसेज स्ट्रीम में Todo टूल के कार्ड दिखाएँ।",
  "settings.migration.badge.localOnly": "लोकल Claude रिकॉर्ड",
  "settings.migration.badge.manualOnly": "केवल मैन्युअल",
  "settings.migration.candidatesCount": "{count} सेशन उपलब्ध",
  "settings.migration.candidatesDescription":
    "इम्पोर्ट करने के लिए एक या अधिक सेशन चुनें। इम्पोर्ट किया गया हर सेशन अपने वर्कस्पेस की टास्क सूची में वापस जुड़ जाता है।",
  "settings.migration.candidatesTitle": "इम्पोर्ट के लिए उपलब्ध सेशन",
  "settings.migration.clearSelection": "चयन हटाएँ",
  "settings.migration.currentWorkspace": "मौजूदा वर्कस्पेस",
  "settings.migration.currentWorkspaceDescription":
    "यह फ़िल्टर वैकल्पिक है। अगर आप मौजूदा वर्कस्पेस नहीं चुनते हैं, तो सभी Claude रिकॉर्ड स्कैन किए जाते हैं।",
  "settings.migration.emptyDescription":
    "फ़िल्टर बदलें, फिर मेल खाने वाले परिणाम लोड करने के लिए ‘सेशन स्कैन करें’ पर क्लिक करें।",
  "settings.migration.emptyTitle":
    "अभी इम्पोर्ट के लिए कोई सेशन उपलब्ध नहीं है",
  "settings.migration.failedTitle": "विफलताएँ",
  "settings.migration.filtersDescription":
    "वर्कस्पेस, हाल की गतिविधि और नतीजों की संख्या के हिसाब से फ़िल्टर करें। फिर मेल खाने वाले सेशन मैन्युअल रूप से लोड करें।",
  "settings.migration.filtersTitle": "फ़िल्टर",
  "settings.migration.importFailedDescription": "माइग्रेशन विफल रहा: {error}",
  "settings.migration.importFailedTitle": "इम्पोर्ट विफल रहा",
  "settings.migration.importSelected": "चुने हुए सेशन इम्पोर्ट करें",
  "settings.migration.limitHint": "इस स्कैन में अधिकतम {max} सेशन दिखेंगे।",
  "settings.migration.limitLabel": "अधिकतम परिणाम",
  "settings.migration.noticeDescription":
    "माइग्रेशन मूल jsonl फ़ाइलों को कॉपी करता है और हर टास्क का केवल ज़रूरी जानकारी वाला स्नैपशॉट बनाता है। वर्कस्पेस फ़िल्टर के बिना सभी Claude रिकॉर्ड स्कैन किए जाते हैं और हर सेशन उसी वर्कस्पेस में इम्पोर्ट होता है जहाँ से वह आया था।",
  "settings.migration.noticeTitle": "माइग्रेशन कैसे काम करता है",
  "settings.migration.range.30d": "पिछले 30 दिन",
  "settings.migration.range.7d": "पिछले 7 दिन",
  "settings.migration.range.90d": "पिछले 90 दिन",
  "settings.migration.range.all": "पूरी अवधि",
  "settings.migration.rangeLabel": "हाल की गतिविधि",
  "settings.migration.reason.session_not_found_or_workspace_mismatch":
    "मूल सेशन नहीं मिला या वह अब मौजूदा वर्कस्पेस फ़िल्टर से मेल नहीं खाता।",
  "settings.migration.resultSummary":
    "{imported} इम्पोर्ट हुए, {skipped} छोड़े गए, {failed} विफल रहे।",
  "settings.migration.resultTitle": "पिछले माइग्रेशन का परिणाम",
  "settings.migration.scan": "सेशन स्कैन करें",
  "settings.migration.scanFailedDescription":
    "Claude की मूल हिस्ट्री पढ़ी नहीं जा सकी: {error}",
  "settings.migration.scanFailedTitle": "स्कैन विफल रहा",
  "settings.migration.sectionDescription":
    "इस कंप्यूटर पर Claude Code की मूल हिस्ट्री स्कैन करें। चाहें तो वर्कस्पेस और गतिविधि की अवधि के हिसाब से फ़िल्टर करें, फिर चुने गए सेशन उनकी संबंधित Quin टास्क सूचियों में इम्पोर्ट करें।",
  "settings.migration.sectionTitle": "Claude हिस्ट्री का माइग्रेशन",
  "settings.migration.selectAll": "सभी चुनें",
  "settings.migration.selectedCount": "{count} चयनित",
  "settings.migration.skippedTitle": "छोड़े गए सेशन",
  "settings.migration.sourceDirectory": "सोर्स डायरेक्टरी",
  "settings.migration.title": "माइग्रेशन",
  "settings.migration.unsupported.desktopOnly":
    "माइग्रेशन फ़िलहाल केवल डेस्कटॉप पर उपलब्ध है।",
  "settings.migration.unsupported.title": "यहाँ माइग्रेशन उपलब्ध नहीं है",
  "settings.migration.updatedAt": "पिछली गतिविधि: {time}",
  "settings.migration.workspaceEmpty":
    "इस पेज पर कोई सक्रिय वर्कस्पेस नहीं है। आप फिर भी सभी रिकॉर्ड स्कैन कर सकते हैं।",
  "settings.migration.workspaceFilter.all": "सभी वर्कस्पेस",
  "settings.migration.workspaceFilter.current": "केवल मौजूदा वर्कस्पेस",
  "settings.migration.workspaceFilterLabel": "वर्कस्पेस फ़िल्टर",
  "settings.migration.workspacePathLabel": "वर्कस्पेस",
  "settings.mobile.title": "मोबाइल",
  "settings.modelIoFullRetention": "मॉडल का पूरा I/O रखें",
  "settings.modelIoFullRetentionDescription":
    "मॉडल के सभी अनुरोध और जवाब पूरे रखें। उन पर कम्प्रेशन या आकार की सीमा लागू नहीं होगी और वे अपने आप नहीं हटेंगे।",
  "settings.modelIoPersist": "मॉडल I/O डिस्क पर लिखें",
  "settings.modelIoPersistDescription":
    "डिफ़ॉल्ट रूप से बंद। चालू होने पर मॉडल के अनुरोध और प्रतिक्रियाएँ डिबगिंग के लिए इस मशीन पर रखी जाती हैं; लिखना रोकने के लिए इसे फिर बंद करें।",
  "settings.modelProvider.accountProviderConfigMissing":
    "खाते के प्रोवाइडर का कॉन्फ़िगरेशन उपलब्ध नहीं है। रीफ़्रेश करके फिर कोशिश करें।",
  "settings.modelProvider.add": "प्रोवाइडर जोड़ें",
  "settings.modelProvider.addFromCatalog": "प्रोवाइडर कैटलॉग",
  "settings.modelProvider.addModel": "मॉडल जोड़ें",
  "settings.modelProvider.addProviderAction": "प्रोवाइडर जोड़ें",
  "settings.modelProvider.addProviderDescription":
    "कस्टम API एंडपॉइंट और शुरुआती मॉडल कॉन्फ़िगर करें।",
  "settings.modelProvider.addProviderModelReminder":
    "प्रोवाइडर जोड़ने से पहले कम से कम एक मॉडल जोड़ें।",
  "settings.modelProvider.addProviderTitle": "मॉडल प्रोवाइडर जोड़ें",
  "settings.modelProvider.addPureCustom": "कस्टम एंडपॉइंट",
  "settings.modelProvider.advanced": "उन्नत सेटिंग्स",
  "settings.modelProvider.advancedConfig": "उन्नत सेटिंग्स",
  "settings.modelProvider.anthropicEndpoint": "Anthropic एंडपॉइंट",
  "settings.modelProvider.anthropicEndpointPlaceholder":
    "जैसे https://api.anthropic.com",
  "settings.modelProvider.apiFormat": "API फ़ॉर्मैट",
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
  "settings.modelProvider.apiKey": "API कुंजी",
  "settings.modelProvider.apiKeyDisabledHint":
    "इस प्रोवाइडर को चालू करने के लिए API कुंजी सेट करें।",
  "settings.modelProvider.apiKeyPlaceholder": "API कुंजी दर्ज करें",
  "settings.modelProvider.baseUrl": "बेस URL",
  "settings.modelProvider.baseUrlPlaceholder": "https://api.example.com/v1",
  "settings.modelProvider.cancel": "रद्द करें",
  "settings.modelProvider.capabilities": "मॉडल की क्षमताएँ",
  "settings.modelProvider.capability.embedding": "एम्बेडिंग",
  "settings.modelProvider.capability.image": "इमेज जनरेशन",
  "settings.modelProvider.capability.stt": "वाक् पहचान (ASR)",
  "settings.modelProvider.capability.text": "टेक्स्ट",
  "settings.modelProvider.capability.tts": "वाक् संश्लेषण (TTS)",
  "settings.modelProvider.capability.ocr": "OCR",
  "settings.modelProvider.capability.video": "वीडियो जनरेशन",
  "settings.modelProvider.capabilityHint":
    "बिना चुनी गई क्षमताएँ कभी इस प्रदाता को नहीं भेजी जातीं; टेक्स्ट डिफ़ॉल्ट है और इसे बंद नहीं किया जा सकता।",
  "settings.modelProvider.catalogProviderEmpty": "कोई प्रोवाइडर नहीं मिला",
  "settings.modelProvider.catalogProviderSearch": "प्रोवाइडर खोजें",
  "settings.modelProvider.catalogProviderSelect": "प्रोवाइडर चुनें",
  "settings.modelProvider.claudeMapping": "Claude मॉडल मैपिंग",
  "settings.modelProvider.claudeMappingDescription":
    "Claude के हर मॉडल स्लॉट के लिए उससे मेल खाने वाला मॉडल चुनें",
  "settings.modelProvider.codingPlan.audience.enterprise": "एंटरप्राइज़",
  "settings.modelProvider.codingPlan.audience.personal": "व्यक्तिगत उपयोगकर्ता",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.summary":
    "बुनियादी उपयोग कोटा",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.summary":
    "Lite का 20 गुना उपयोग कोटा + Pro के सभी लाभ",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.summary":
    "Lite का 5 गुना उपयोग कोटा + Lite के सभी लाभ",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail0":
    "बुनियादी उपयोग कोटा",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail1":
    "छोटे रेपो में छोटे-छोटे बदलाव",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail2":
    "नवीनतम मॉडल चरणों में उपलब्ध होंगे",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail3":
    "20+ कोडिंग टूल",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail0":
    "Lite का 20 गुना उपयोग कोटा",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail1":
    "मध्यम से बड़े रेपो में गहन डेवलपमेंट",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail2":
    "नवीनतम मॉडल का ऐक्सेस सबसे पहले",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail3":
    "अधिक माँग के समय संसाधनों में प्राथमिकता",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail0":
    "Lite का 5 गुना उपयोग कोटा",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail1":
    "मध्यम आकार के रेपो में रोज़मर्रा का डेवलपमेंट",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail2":
    "नवीनतम मॉडल के ऐक्सेस में प्राथमिकता",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail3":
    "चुनिंदा MCP टूल",
  "settings.modelProvider.codingPlan.bigmodel.registerAction": "पंजीकरण करें",
  "settings.modelProvider.codingPlan.bigmodel.unregisteredHint":
    "यह BigModel खाता अभी पंजीकृत नहीं है। पहले पंजीकरण करें।",
  "settings.modelProvider.codingPlan.billingDiscountInfo.open":
    "150% कोटा ऑफ़र का विवरण देखें",
  "settings.modelProvider.codingPlan.cancelUpgrade": "वापस",
  "settings.modelProvider.codingPlan.checkingPlans": "जाँच हो रही है...",
  "settings.modelProvider.codingPlan.connect": "{provider} से कनेक्ट करें",
  "settings.modelProvider.codingPlan.currentPlan": "मौजूदा प्लान",
  "settings.modelProvider.codingPlan.description.checking":
    "मौजूदा प्रोवाइडर की API कुंजी से Coding Plan के लाभों की जाँच हो रही है।",
  "settings.modelProvider.codingPlan.description.credentialFailed":
    "आपके प्लान की जानकारी नहीं मिल सकी। फिर से लॉगिन करें और दोबारा कोशिश करें।",
  "settings.modelProvider.codingPlan.description.disconnected":
    "Coding Plan के लाभ देखने के लिए कनेक्ट करें।",
  "settings.modelProvider.codingPlan.description.notPurchased":
    "मौजूदा API कुंजी या खाते के लिए कोई सक्रिय Coding Plan नहीं मिला।",
  "settings.modelProvider.codingPlan.description.purchased":
    "Coding Plan सक्रिय है और इस प्रोवाइडर के साथ इस्तेमाल किया जा सकता है।",
  "settings.modelProvider.codingPlan.description.unavailable":
    "Coding Plan के लाभों की पुष्टि नहीं हो सकी। फिर से कनेक्ट करें और दोबारा कोशिश करें।",
  "settings.modelProvider.codingPlan.description.unsupported":
    "यह प्रोवाइडर अभी Coding Plan की स्थिति जाँचने की सुविधा नहीं देता।",
  "settings.modelProvider.codingPlan.disconnect": "अनलिंक करें",
  "settings.modelProvider.codingPlan.dynamicUnsupportedDescription":
    "फ़िलहाल ऐप में सिर्फ़ Z.ai / BigModel Coding Plan का सब्सक्रिप्शन लिया जा सकता है।",
  "settings.modelProvider.codingPlan.dynamicUnsupportedTitle":
    "डायनैमिक प्लान उपलब्ध नहीं हैं",
  "settings.modelProvider.codingPlan.enterprise.amountDetails": "राशि का विवरण",
  "settings.modelProvider.codingPlan.enterprise.autoRenewAuthorization":
    "आप हमें अपने लिए ऑटो-रिन्यूअल चालू करने की अनुमति देते हैं",
  "settings.modelProvider.codingPlan.enterprise.balanceAvailable":
    "उपलब्ध राशि: {amount}",
  "settings.modelProvider.codingPlan.enterprise.balanceTitle":
    "बैलेंस से कटौती",
  "settings.modelProvider.codingPlan.enterprise.benefitBilling":
    "केंद्रीकृत बिलिंग और भुगतान",
  "settings.modelProvider.codingPlan.enterprise.benefitQuota":
    "टीम का कोडिंग कोटा",
  "settings.modelProvider.codingPlan.enterprise.benefitSeats":
    "सीटों के हिसाब से टीम को ऐक्सेस",
  "settings.modelProvider.codingPlan.enterprise.calculateDescription":
    "ऑर्डर का अनुमान तैयार होते ही भुगतान राशि अपडेट हो जाएगी।",
  "settings.modelProvider.codingPlan.enterprise.calculating":
    "गणना हो रही है...",
  "settings.modelProvider.codingPlan.enterprise.cancel": "रद्द करें",
  "settings.modelProvider.codingPlan.enterprise.cashBalance": "कैश बैलेंस",
  "settings.modelProvider.codingPlan.enterprise.cashBalanceDeduction":
    "कैश बैलेंस से कटौती",
  "settings.modelProvider.codingPlan.enterprise.choosePurchaseMethod":
    "सेवा का तरीका",
  "settings.modelProvider.codingPlan.enterprise.configTitle":
    "टीम प्लान की सेटिंग",
  "settings.modelProvider.codingPlan.enterprise.confirmPay":
    "पुष्टि करें और भुगतान करें",
  "settings.modelProvider.codingPlan.enterprise.confirmTitle":
    "{product} एंटरप्राइज़ प्लान खरीदें",
  "settings.modelProvider.codingPlan.enterprise.continuousDescription":
    "प्लान चुनी हुई बिलिंग अवधि के अनुसार अपने आप रिन्यू होता है।",
  "settings.modelProvider.codingPlan.enterprise.currentCashBalance":
    "खाते का मौजूदा बैलेंस: {amount}",
  "settings.modelProvider.codingPlan.enterprise.currentGiftBalance":
    "मौजूदा गिफ़्ट बैलेंस: {amount}",
  "settings.modelProvider.codingPlan.enterprise.duration": "अवधि",
  "settings.modelProvider.codingPlan.enterprise.durationDiscountOption":
    "10% की छूट",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.month":
    "महीने",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.year": "वर्ष",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.month": "माह",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.quarter": "तिमाही",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.year": "वर्ष",
  "settings.modelProvider.codingPlan.enterprise.giftBalance": "गिफ़्ट बैलेंस",
  "settings.modelProvider.codingPlan.enterprise.giftBalanceDeduction":
    "गिफ़्ट बैलेंस से कटौती",
  "settings.modelProvider.codingPlan.enterprise.oneTimeDescription":
    "चुनी हुई अवधि के लिए एकमुश्त खरीद।",
  "settings.modelProvider.codingPlan.enterprise.orderDiscount":
    "{discount} की छूट",
  "settings.modelProvider.codingPlan.enterprise.orderOriginalAmount":
    "ऑर्डर की मूल राशि",
  "settings.modelProvider.codingPlan.enterprise.packageSeats": "प्लान की सीटें",
  "settings.modelProvider.codingPlan.enterprise.packageType": "प्लान का प्रकार",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipComplete":
    "भुगतान सफल होने पर एंटरप्राइज़ प्लान की कीमतें और Coding Plan के तहत मिलने वाले लाभ अपने आप अपडेट हो जाएँगे।",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipDeduction":
    "बैलेंस और गिफ़्ट बैलेंस से कटौतियाँ भुगतान की पुष्टि वाले पेज पर तय किए गए अनुमान के अनुसार होंगी।",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipTotal":
    "QR कोड में दी गई कुल राशि की गणना सीटों की संख्या और खरीद की अवधि के आधार पर की गई है।",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.title":
    "{product} एंटरप्राइज़ प्लान का भुगतान",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesDescription":
    "BigModel बैलेंस और गिफ़्ट बैलेंस से होने वाली कटौतियों का अनुमान लगाता है। निरंतर सब्सक्रिप्शन के लिए इन कटौतियों के बाद भी तीसरे पक्ष के ज़रिए भुगतान की न्यूनतम आवश्यक राशि बची रहनी चाहिए।",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesTitle":
    "भुगतान संबंधी जानकारी",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderCancel":
    "ऑर्डर रद्द करें",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderContinue":
    "भुगतान जारी रखें",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderDescription":
    "इसी ऑर्डर के साथ आगे बढ़ें? आप इस ऑर्डर को रद्द करके नया प्लान चुन सकते हैं या मूल ऑर्डर का भुगतान जारी रख सकते हैं।",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderProductMissing":
    "जिस ऑर्डर का भुगतान बाकी है, उसका प्लान नहीं मिला। प्लान की सूची रीफ़्रेश करके फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderTitle":
    "आपके एक ऑर्डर का भुगतान बाकी है",
  "settings.modelProvider.codingPlan.enterprise.productsEmptyDescription":
    "फ़िलहाल कोई टीम प्लान उपलब्ध नहीं है।",
  "settings.modelProvider.codingPlan.enterprise.productsError":
    "टीम प्लान लोड नहीं हो सके",
  "settings.modelProvider.codingPlan.enterprise.productsLoadingDescription":
    "BigModel से टीम प्लान की कीमतें लोड हो रही हैं...",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethod":
    "सेवा का तरीका",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodDescription":
    "आप हमें अपने लिए ऑटो-रिन्यूअल चालू करने की अनुमति देते हैं। भुगतान की पुष्टि करने से पहले सेवा का तरीका, सीटों की संख्या और एकमुश्त खरीद की अवधि चुनें।",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipDescription":
    "1. मासिक प्लान की एकमुश्त खरीद केवल 1, 3, 6 या 12 महीने के लिए उपलब्ध है। 12 महीने की खरीद पर 10% की छूट मिलती है।\n2. निरंतर सब्सक्रिप्शन: ऑटो-रिन्यूअल की राशि पहले गिफ़्ट बैलेंस से, फिर बैलेंस से और अंत में Alipay से कटती है।",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipTitle":
    "सेवा के तरीके का विवरण",
  "settings.modelProvider.codingPlan.enterprise.recharge": "बैलेंस जोड़ें",
  "settings.modelProvider.codingPlan.enterprise.refresh": "रीफ़्रेश करें",
  "settings.modelProvider.codingPlan.enterprise.seatCountValue":
    "{count} सीटें",
  "settings.modelProvider.codingPlan.enterprise.seatInputUnit": "सीटें",
  "settings.modelProvider.codingPlan.enterprise.seatMonthlyPrice":
    "{price} / सीट / माह",
  "settings.modelProvider.codingPlan.enterprise.seatQuantity": "सीटें",
  "settings.modelProvider.codingPlan.enterprise.seats": "सीटें",
  "settings.modelProvider.codingPlan.enterprise.seatsUnit": "सीटें",
  "settings.modelProvider.codingPlan.enterprise.singleSeatFrom":
    "प्रति सीट के हिसाब से कीमत",
  "settings.modelProvider.codingPlan.enterprise.singleSeatPrice":
    "प्रति सीट कीमत",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementLink":
    "टीम प्लान खरीद अनुबंध",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementPrefix":
    "मुझे स्वीकार है: ",
  "settings.modelProvider.codingPlan.enterprise.tier.lite": "Lite",
  "settings.modelProvider.codingPlan.enterprise.tier.max": "Max",
  "settings.modelProvider.codingPlan.enterprise.tier.pro": "Pro",
  "settings.modelProvider.codingPlan.enterprise.unit.monthly": "/ सीट / माह",
  "settings.modelProvider.codingPlan.enterprise.unit.quarterly":
    "/ सीट / तिमाही",
  "settings.modelProvider.codingPlan.enterprise.unit.yearly": "/ सीट / वर्ष",
  "settings.modelProvider.codingPlan.enterprise.unitPrice": "प्रति सीट कीमत",
  "settings.modelProvider.codingPlan.enterprise.useCashBalance":
    "बैलेंस इस्तेमाल करें",
  "settings.modelProvider.codingPlan.enterprise.useGiftBalance":
    "गिफ़्ट बैलेंस इस्तेमाल करें",
  "settings.modelProvider.codingPlan.expiresAt": "{date} को अवधि समाप्त होगी",
  "settings.modelProvider.codingPlan.login": "{provider} में लॉगिन करें",
  "settings.modelProvider.codingPlan.manage": "प्रबंधित करें",
  "settings.modelProvider.codingPlan.monthlyEquivalent": "{price}/माह के बराबर",
  "settings.modelProvider.codingPlan.monthlyFlexibleBilling":
    "लचीली मासिक बिलिंग",
  "settings.modelProvider.codingPlan.nextResetAt": "{date} को कोटा रीसेट होगा",
  "settings.modelProvider.codingPlan.openApiKeyProvider":
    "BigModel - API कुंजी खोलें",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyAfterSupportedProducts":
    " में। इसे साझा करना, दोबारा बेचना, हस्तांतरित करना या किसी तीसरे पक्ष को ऐक्सेस देना सख्त मना है। अनुचित या अनधिकृत इस्तेमाल या नीति के उल्लंघन पर खाता तुरंत प्रतिबंधित या निलंबित किया जा सकता है और कोई रिफ़ंड नहीं मिलेगा। कृपया हमारी ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyBetween":
    " और ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyPrefix":
    "केवल सब्सक्राइबर ही GLM Coding Plan का इस्तेमाल कर सकता है, और वह भी केवल ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicySuffix":
    " का पालन करें।",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyTitle":
    "खाता उपयोग नीति",
  "settings.modelProvider.codingPlan.overseasPayment.addCard": "कार्ड जोड़ें",
  "settings.modelProvider.codingPlan.overseasPayment.addCardBeforeConfirm":
    "पुष्टि करने से पहले कार्ड जोड़ें।",
  "settings.modelProvider.codingPlan.overseasPayment.addressLine1":
    "पते की पहली पंक्ति",
  "settings.modelProvider.codingPlan.overseasPayment.amount.currentPlanCredit":
    "मौजूदा प्लान का क्रेडिट",
  "settings.modelProvider.codingPlan.overseasPayment.amount.deductions":
    "कटौतियाँ",
  "settings.modelProvider.codingPlan.overseasPayment.amount.discountActivity":
    "छूट",
  "settings.modelProvider.codingPlan.overseasPayment.amount.originalAmount":
    "मूल कीमत",
  "settings.modelProvider.codingPlan.overseasPayment.amount.payAmount":
    "देय राशि",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationPrefix":
    "आप सहमत हैं कि Z.ai आपके कार्ड से ऊपर दी गई राशि अभी लेगा और फिर आपके सब्सक्रिप्शन प्लान के अनुसार नियमित रूप से लेता रहेगा, जब तक आप हमारी ",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationSuffix":
    " के अनुसार सब्सक्रिप्शन रद्द नहीं करते।",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationTermsLink":
    "शर्तों",
  "settings.modelProvider.codingPlan.overseasPayment.billingAddress":
    "बिलिंग पता",
  "settings.modelProvider.codingPlan.overseasPayment.cardElementMissing":
    "कार्ड की जानकारी भरने का फ़ॉर्म अभी तैयार नहीं है। रीफ़्रेश करके फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.overseasPayment.cardExpires":
    "वैधता समाप्ति: {month}/{year}",
  "settings.modelProvider.codingPlan.overseasPayment.cardInformation":
    "कार्ड की जानकारी",
  "settings.modelProvider.codingPlan.overseasPayment.cardPayment":
    "क्रेडिट कार्ड / डेबिट कार्ड",
  "settings.modelProvider.codingPlan.overseasPayment.cardsLoading":
    "सहेजे गए कार्ड लोड हो रहे हैं...",
  "settings.modelProvider.codingPlan.overseasPayment.changeCard": "कार्ड बदलें",
  "settings.modelProvider.codingPlan.overseasPayment.city": "शहर",
  "settings.modelProvider.codingPlan.overseasPayment.close": "शायद बाद में",
  "settings.modelProvider.codingPlan.overseasPayment.confirm": "पुष्टि करें",
  "settings.modelProvider.codingPlan.overseasPayment.country": "देश",
  "settings.modelProvider.codingPlan.overseasPayment.countryRequired":
    "बिलिंग के लिए देश या क्षेत्र चुनें।",
  "settings.modelProvider.codingPlan.overseasPayment.deleteCard": "कार्ड हटाएँ",
  "settings.modelProvider.codingPlan.overseasPayment.description":
    "देय राशि: {price}। PayPal चुनें या Z.ai के आधिकारिक भुगतान पेज पर आगे बढ़ें।",
  "settings.modelProvider.codingPlan.overseasPayment.nameOnCard":
    "कार्ड पर लिखा नाम",
  "settings.modelProvider.codingPlan.overseasPayment.noSavedCards":
    "अभी कोई कार्ड सहेजा नहीं गया है।",
  "settings.modelProvider.codingPlan.overseasPayment.payWithCard":
    "कार्ड से भुगतान करें",
  "settings.modelProvider.codingPlan.overseasPayment.paypal": "PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalAuthorize":
    "PayPal पर जाएँ",
  "settings.modelProvider.codingPlan.overseasPayment.paypalContinue":
    "मैंने PayPal को अनुमति दे दी है, भुगतान जारी रखें",
  "settings.modelProvider.codingPlan.overseasPayment.paypalDescription":
    "PayPal को अनुमति देने वाला पेज खोलें, फिर आगे बढ़ने के लिए यहाँ लौटें।",
  "settings.modelProvider.codingPlan.overseasPayment.period.month": "माह",
  "settings.modelProvider.codingPlan.overseasPayment.period.quarter": "तिमाही",
  "settings.modelProvider.codingPlan.overseasPayment.period.year": "वर्ष",
  "settings.modelProvider.codingPlan.overseasPayment.policyLink": "नीति",
  "settings.modelProvider.codingPlan.overseasPayment.postalCode": "डाक कोड",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.month":
    "मासिक",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.quarter":
    "तिमाही",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.year":
    "वार्षिक",
  "settings.modelProvider.codingPlan.overseasPayment.refreshCards":
    "कार्ड की सूची रीफ़्रेश करें",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelPrefix":
    "रिन्यूअल की तारीख से कम से कम 1 दिन पहले आप अपनी ",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelSuffix":
    " में ऑटो-रिन्यूअल बंद कर सकते हैं।",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCharge":
    "हर {period} {price} अपने आप चार्ज किए जाएँगे।",
  "settings.modelProvider.codingPlan.overseasPayment.renewalChargeFallback":
    "आगे के रिन्यूअल आपके चुने हुए सब्सक्रिप्शन चक्र के अनुसार होंगे। रिन्यूअल की असल राशि आपके रिन्यूअल बिल के अनुसार तय होगी।",
  "settings.modelProvider.codingPlan.overseasPayment.renewalDeduction":
    "भुगतान पहले बोनस क्रेडिट से, फिर आपके खाते की शेष राशि से और अंत में क्रेडिट कार्ड से लिया जाएगा।",
  "settings.modelProvider.codingPlan.overseasPayment.renewalMinimum":
    "क्रेडिट कार्ड से भुगतान के लिए एक छोटी न्यूनतम राशि तय है। अगर बची हुई राशि इससे कम है, तो हम कटौती बढ़ाकर इस न्यूनतम राशि के बराबर कर देंगे।",
  "settings.modelProvider.codingPlan.overseasPayment.renewalPolicyTitle":
    "रिन्यूअल नीति",
  "settings.modelProvider.codingPlan.overseasPayment.renewalRecurring":
    "जब तक आप हमारी सेवा की शर्तों के अनुसार सब्सक्रिप्शन रद्द नहीं करते, {period} शुल्क लिया जाता रहेगा।",
  "settings.modelProvider.codingPlan.overseasPayment.saveCard": "कार्ड सहेजें",
  "settings.modelProvider.codingPlan.overseasPayment.savedCards":
    "सहेजे गए कार्ड",
  "settings.modelProvider.codingPlan.overseasPayment.selectPaymentMethod":
    "भुगतान का तरीका",
  "settings.modelProvider.codingPlan.overseasPayment.stripe3dsFailed":
    "Stripe 3DS सत्यापन विफल रहा।",
  "settings.modelProvider.codingPlan.overseasPayment.stripeNotReady":
    "Stripe अभी लोड हो रहा है। थोड़ी देर में फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.overseasPayment.stripePaymentMethodFailed":
    "Stripe का भुगतान तरीका विफल रहा।",
  "settings.modelProvider.codingPlan.overseasPayment.stripePublishableKeyMissing":
    "इस बिल्ड में Stripe से कार्ड की जानकारी दर्ज करने की सुविधा कॉन्फ़िगर नहीं की गई है।",
  "settings.modelProvider.codingPlan.overseasPayment.subscriptionSettingLink":
    "सब्सक्रिप्शन सेटिंग",
  "settings.modelProvider.codingPlan.overseasPayment.supportedProductsLink":
    "आधिकारिक रूप से समर्थित प्रोडक्ट",
  "settings.modelProvider.codingPlan.overseasPayment.termsLink": "शर्तों",
  "settings.modelProvider.codingPlan.overseasPayment.title":
    "{product} का वैश्विक भुगतान",
  "settings.modelProvider.codingPlan.paymentDialog.agreement":
    "भुगतान करके आप सेवा की शर्तों और सब्सक्रिप्शन के ऑटो-रिन्यूअल की शर्तों से सहमत होते हैं। भुगतान के बाद वर्चुअल उत्पादों के लिए रिफ़ंड नहीं मिलता।",
  "settings.modelProvider.codingPlan.paymentDialog.agreementBetween": " और ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementPrefix":
    "भुगतान करके आप ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementSuffix":
    " से सहमत होते हैं। भुगतान के बाद वर्चुअल प्रोडक्ट के लिए रिफ़ंड नहीं मिलता।",
  "settings.modelProvider.codingPlan.paymentDialog.alipayScan":
    "भुगतान के लिए Alipay से स्कैन करें",
  "settings.modelProvider.codingPlan.paymentDialog.close":
    "भुगतान डायलॉग बंद करें",
  "settings.modelProvider.codingPlan.paymentDialog.currentPlanCredit":
    "मौजूदा प्लान का शेष मूल्य",
  "settings.modelProvider.codingPlan.paymentDialog.deductions": "कटौतियाँ",
  "settings.modelProvider.codingPlan.paymentDialog.discountActivity": "छूट",
  "settings.modelProvider.codingPlan.paymentDialog.originalAmount":
    "प्लान की कीमत",
  "settings.modelProvider.codingPlan.paymentDialog.payAmount": "देय राशि",
  "settings.modelProvider.codingPlan.paymentDialog.planOverviewLink":
    "प्लान के सारांश",
  "settings.modelProvider.codingPlan.paymentDialog.polling":
    "भुगतान की पुष्टि का इंतज़ार है...",
  "settings.modelProvider.codingPlan.paymentDialog.qrAlt": "भुगतान का QR कोड",
  "settings.modelProvider.codingPlan.paymentDialog.qrError":
    "QR कोड नहीं बन सका। फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.paymentDialog.qrExpired":
    "QR कोड की वैधता समाप्त हो गई",
  "settings.modelProvider.codingPlan.paymentDialog.qrLoading":
    "QR कोड बन रहा है...",
  "settings.modelProvider.codingPlan.paymentDialog.refreshQr":
    "QR कोड रीफ़्रेश करें",
  "settings.modelProvider.codingPlan.paymentDialog.ruleDescription":
    "सब्सक्रिप्शन वाले खाते का उपयोग केवल उत्पादों के लिए आधिकारिक रूप से तय दायरे में करें। खाता किसी तीसरे पक्ष को उधार न दें, हस्तांतरित न करें और न ही उसे इस्तेमाल करने के लिए दें। इसका उपयोग किसी अनुचित काम या नियमों का उल्लंघन करने के लिए न करें। उल्लंघन पाए जाने पर प्लेटफ़ॉर्म बिना रिफ़ंड के खाते पर पाबंदियाँ लगा सकता है या उसे प्रतिबंधित कर सकता है।",
  "settings.modelProvider.codingPlan.paymentDialog.ruleTitle":
    "खाता उपयोग नीति",
  "settings.modelProvider.codingPlan.paymentDialog.serviceAgreementLink":
    "सेवा समझौते",
  "settings.modelProvider.codingPlan.paymentDialog.subscriptionAgreementLink":
    "सब्सक्रिप्शन और ऑटो-रिन्यूअल समझौते",
  "settings.modelProvider.codingPlan.paymentDialog.tipAutoRenew":
    "सब्सक्रिप्शन {price}/माह की दर से अपने आप रिन्यू होगा।",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancel":
    "रिन्यूअल की तारीख से कम से कम 3 दिन पहले आप अपने प्लान के सारांश से ऑटो-रिन्यूअल बंद कर सकते हैं।",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelPrefix":
    "रिन्यूअल की तारीख से कम से कम 3 दिन पहले आप अपने ",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelSuffix":
    " से ऑटो-रिन्यूअल बंद कर सकते हैं।",
  "settings.modelProvider.codingPlan.paymentDialog.tipDeduction":
    "राशि पहले क्रेडिट से, फिर बैलेंस से और अंत में Alipay से कटेगी।",
  "settings.modelProvider.codingPlan.paymentDialog.tipPeriodic":
    "प्लान हर महीने रिन्यू होगा, जब तक आप सेवा की शर्तों के अनुसार इसे रद्द नहीं करते।",
  "settings.modelProvider.codingPlan.paymentDialog.title":
    "{product} का ऑटो-रिन्यूअल प्लान",
  "settings.modelProvider.codingPlan.paymentTimeout":
    "भुगतान अभी लंबित है। भुगतान पेज पर प्रक्रिया पूरी होने के बाद अपने Coding Plan की स्थिति फिर से जाँचें।",
  "settings.modelProvider.codingPlan.paypalApproveUrlMissing":
    "PayPal से अनुमति का लिंक नहीं मिला। थोड़ी देर बाद फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.paypalCancelled":
    "PayPal को अनुमति देने की प्रक्रिया रद्द हो गई। फिर से कोशिश करने के लिए PayPal दोबारा चुनें।",
  "settings.modelProvider.codingPlan.paypalSetupRequired":
    "भुगतान जारी रखने से पहले PayPal को अनुमति दें।",
  "settings.modelProvider.codingPlan.paypalSubscribeFailed":
    "PayPal सब्सक्रिप्शन शुरू नहीं हो सका। जाँचें कि PayPal को अनुमति देने की प्रक्रिया पूरी हो गई है, फिर दोबारा कोशिश करें या कार्ड से भुगतान करें।",
  "settings.modelProvider.codingPlan.paypalUnsupported":
    "इस खाते या क्षेत्र के लिए PayPal समर्थित नहीं है।",
  "settings.modelProvider.codingPlan.pendingOrder":
    "एक ऑर्डर अधूरा है। नई खरीद शुरू करने से पहले उसे पूरा करें या रद्द करें।",
  "settings.modelProvider.codingPlan.period.monthly": "मासिक",
  "settings.modelProvider.codingPlan.period.quarterly": "तिमाही",
  "settings.modelProvider.codingPlan.period.yearly": "वार्षिक",
  "settings.modelProvider.codingPlan.plansTitle": "Coding Plan",
  "settings.modelProvider.codingPlan.priceUnavailable": "कीमत उपलब्ध नहीं है",
  "settings.modelProvider.codingPlan.product.delay": "{time} से लागू",
  "settings.modelProvider.codingPlan.product.firstPromo":
    "पहले सब्सक्रिप्शन पर छूट",
  "settings.modelProvider.codingPlan.product.forbidden":
    "इस खाते के लिए उपलब्ध नहीं है",
  "settings.modelProvider.codingPlan.product.included": "शामिल है",
  "settings.modelProvider.codingPlan.product.soldOut": "बिक चुका है",
  "settings.modelProvider.codingPlan.product.subscribeNow":
    "अभी सब्सक्राइब करें",
  "settings.modelProvider.codingPlan.product.unavailable": "उपलब्ध नहीं है",
  "settings.modelProvider.codingPlan.product.unavailableTooltipLink":
    "विवरण देखें",
  "settings.modelProvider.codingPlan.product.unavailableTooltipPrefix":
    "यह प्लान खरीदने के लिए उपलब्ध नहीं है। ",
  "settings.modelProvider.codingPlan.productsEmpty": "कोई प्लान उपलब्ध नहीं है",
  "settings.modelProvider.codingPlan.productsEmptyDescription":
    "{provider} से इस खाते के लिए खरीदने योग्य कोई Coding Plan विकल्प नहीं मिला।",
  "settings.modelProvider.codingPlan.productsError": "प्लान लोड नहीं हो सके",
  "settings.modelProvider.codingPlan.productsLoading":
    "Coding Plan लोड हो रहा है...",
  "settings.modelProvider.codingPlan.productsLoadingDescription":
    "{provider} से नवीनतम प्लान और कीमतें प्राप्त की जा रही हैं।",
  "settings.modelProvider.codingPlan.productsLoginRequired":
    "कीमतें और उपलब्ध Coding Plan विकल्प रीफ़्रेश करने के लिए अपना {provider} खाता फिर से कनेक्ट करें।",
  "settings.modelProvider.codingPlan.productsReconnectTitle":
    "प्लान देखने के लिए कनेक्ट करें",
  "settings.modelProvider.codingPlan.providerFormDescription":
    "Coding Plan इन सेटिंग्स को प्रबंधित करता है। कुंजी खुद दर्ज करने के लिए API कुंजी वाला विकल्प चुनें।",
  "settings.modelProvider.codingPlan.purchase.authStateError":
    "आपके लॉगिन की स्थिति पता नहीं चल सकी। दोबारा कोशिश करें।",
  "settings.modelProvider.codingPlan.purchase.authStateRetry":
    "लॉगिन की स्थिति फिर से जाँचें",
  "settings.modelProvider.codingPlan.purchase.autoRenewPeriod":
    "हर {period} अपने आप रिन्यू होगा",
  "settings.modelProvider.codingPlan.purchase.billingCycleDescription":
    "भुगतान से पहले कीमतें और छूट अपडेट होंगी। अंतिम राशि की पुष्टि भुगतान के स्टेप में होगी।",
  "settings.modelProvider.codingPlan.purchase.billingCycleTitle":
    "बिलिंग चक्र चुनें",
  "settings.modelProvider.codingPlan.purchase.chooseBillingCycle":
    "{plan} के लिए बिलिंग चक्र चुनें",
  "settings.modelProvider.codingPlan.purchase.choosePlan": "प्लान चुनें",
  "settings.modelProvider.codingPlan.purchase.choosePlanDescription":
    "पहले प्लानों की क्षमता की तुलना करें। अगले चरण में बिलिंग चक्र और अंतिम भुगतान राशि की पुष्टि होगी।",
  "settings.modelProvider.codingPlan.purchase.comingSoon": "जल्द उपलब्ध होगा",
  "settings.modelProvider.codingPlan.purchase.continueToPayment":
    "भुगतान के लिए आगे बढ़ें",
  "settings.modelProvider.codingPlan.purchase.done": "हो गया",
  "settings.modelProvider.codingPlan.purchase.durationValue":
    "{duration} {unit}",
  "settings.modelProvider.codingPlan.purchase.fromPrice": "{price}+",
  "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "",
  "settings.modelProvider.codingPlan.purchase.individualsSectionTitle":
    "व्यक्तिगत उपयोगकर्ताओं के लिए",
  "settings.modelProvider.codingPlan.purchase.manageTeamPlan":
    "टीम प्लान प्रबंधित करें",
  "settings.modelProvider.codingPlan.purchase.moreInfo": "अधिक जानकारी",
  "settings.modelProvider.codingPlan.purchase.paymentConfirmTitle":
    "भुगतान की पुष्टि करें",
  "settings.modelProvider.codingPlan.purchase.paymentInProgress":
    "भुगतान जारी है...",
  "settings.modelProvider.codingPlan.purchase.paymentPolling":
    "भुगतान की पुष्टि की प्रतीक्षा है...",
  "settings.modelProvider.codingPlan.purchase.paymentPreparing":
    "भुगतान की तैयारी हो रही है...",
  "settings.modelProvider.codingPlan.purchase.paymentStarted":
    "इस भुगतान पेज पर भुगतान पूरा करें",
  "settings.modelProvider.codingPlan.purchase.paymentStartedDescription":
    "भुगतान सेवा की प्रक्रिया पूरी होने तक यह पैनल खुला रखें। भुगतान सफल होने से पहले आप भुगतान की पुष्टि वाले पेज पर वापस जा सकते हैं।",
  "settings.modelProvider.codingPlan.purchase.paymentTitle": "भुगतान",
  "settings.modelProvider.codingPlan.purchase.personal": "व्यक्तिगत उपयोगकर्ता",
  "settings.modelProvider.codingPlan.purchase.previewLoading":
    "भुगतान राशि की गणना हो रही है...",
  "settings.modelProvider.codingPlan.purchase.previewLoadingDescription":
    "कृपया प्रतीक्षा करें। पुष्टि और भुगतान के लिए एक ही भुगतान विवरण इस्तेमाल होगा।",
  "settings.modelProvider.codingPlan.purchase.previewUnavailableDescription":
    "भुगतान राशि उपलब्ध नहीं है। वापस जाएँ और बिलिंग चक्र फिर से चुनें।",
  "settings.modelProvider.codingPlan.purchase.pricingDescription":
    "अपने लिए सही प्लान चुनें और AI के साथ कोडिंग शुरू करें।",
  "settings.modelProvider.codingPlan.purchase.pricingTitle": "कीमतें",
  "settings.modelProvider.codingPlan.purchase.refreshNow": "अभी रीफ़्रेश करें",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCancel":
    "अगले रिन्यूअल से पहले आप प्लान प्रबंधन में जाकर ऑटो-रिन्यूअल बंद कर सकते हैं।",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCharge":
    "जब तक आप सब्सक्रिप्शन रद्द नहीं करते, यह {price}{unit} की दर से अपने आप रिन्यू होता रहेगा।",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyPreview":
    "अगले चरण में भुगतान का पूर्वावलोकन दिखेगा, जहाँ अंतिम छूट, क्रेडिट और भुगतान राशि की पुष्टि होगी।",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyTitle":
    "रिन्यूअल नीति",
  "settings.modelProvider.codingPlan.purchase.securityChecking":
    "सुरक्षा सत्यापन की प्रतीक्षा है...",
  "settings.modelProvider.codingPlan.purchase.select": "चुनें",
  "settings.modelProvider.codingPlan.purchase.selectPlan": "चुनें",
  "settings.modelProvider.codingPlan.purchase.selected": "चुना गया",
  "settings.modelProvider.codingPlan.purchase.servicePeriod": "सेवा अवधि",
  "settings.modelProvider.codingPlan.purchase.statusActive": "सक्रिय",
  "settings.modelProvider.codingPlan.purchase.statusSyncing":
    "सिंक हो रहा है...",
  "settings.modelProvider.codingPlan.purchase.successDescription":
    "आपके Coding Plan का भुगतान सफल रहा। यह पैनल बंद करने के बाद प्रोवाइडर की स्थिति रीफ़्रेश होगी।",
  "settings.modelProvider.codingPlan.purchase.successRefreshingDescription":
    "आपका भुगतान सफल रहा। प्लान की स्थिति रीफ़्रेश हो रही है। आप यह पैनल बंद कर सकते हैं। प्रोवाइडर के पेज पर रीफ़्रेश जारी रहेगा।",
  "settings.modelProvider.codingPlan.purchase.successTitle": "भुगतान सफल रहा",
  "settings.modelProvider.codingPlan.purchase.summaryBillingCycle":
    "बिलिंग चक्र",
  "settings.modelProvider.codingPlan.purchase.summaryDueToday": "आज देय राशि",
  "settings.modelProvider.codingPlan.purchase.summaryPlan": "प्लान",
  "settings.modelProvider.codingPlan.purchase.summaryStatus": "स्थिति",
  "settings.modelProvider.codingPlan.purchase.team": "टीमें",
  "settings.modelProvider.codingPlan.purchase.teamCardDescription":
    "साझा कोटा, सीट प्रबंधन और केंद्रीकृत बिलिंग।",
  "settings.modelProvider.codingPlan.purchase.teamDescription":
    "सीटें, साझा कोटा और केंद्रीकृत बिलिंग बाद में उपलब्ध होंगे।",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeDescription":
    "BigModel के टीम प्लान प्रबंधन पेज पर खुद को या अन्य सदस्यों को जोड़ें। सदस्य जोड़ने के बाद Quin में टीम का कोटा उपलब्ध होगा।",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeTitle":
    "अपने टीम प्लान में सदस्य जोड़ें",
  "settings.modelProvider.codingPlan.purchase.teamTitle": "टीम प्लान",
  "settings.modelProvider.codingPlan.purchase.teamsSectionTitle":
    "टीमों के लिए",
  "settings.modelProvider.codingPlan.purchase.termsAccepted":
    "मैंने रिन्यूअल नीति और सब्सक्रिप्शन की शर्तें समझ ली हैं और मैं उनसे सहमत हूँ।",
  "settings.modelProvider.codingPlan.purchase.title":
    "Coding Plan अपग्रेड करें",
  "settings.modelProvider.codingPlan.purchaseBanner.personalDescription":
    "व्यक्तिगत डेवलपर के लिए, Coding Plan के अपने अलग कोटे के साथ।",
  "settings.modelProvider.codingPlan.purchaseBanner.personalTitle":
    "व्यक्तिगत उपयोगकर्ताओं के लिए",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanDescription":
    "प्लैटफ़ॉर्म पर GLM के फ़्लैगशिप मॉडल का कोटा मुफ़्त में आज़माएँ।",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanTitle":
    "Start Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.teamAdvancedDescription":
    "बड़ी मात्रा में काम करने वाली इंजीनियरिंग टीमों के लिए जिन्हें अधिक कोटा और सीटें आवंटित करने में लचीलापन चाहिए।",
  "settings.modelProvider.codingPlan.purchaseBanner.teamDescription":
    "टीम में मिलकर काम करने के लिए, सीटों और केंद्रीकृत बिलिंग के साथ।",
  "settings.modelProvider.codingPlan.purchaseBanner.teamStandardDescription":
    "छोटी टीमों के लिए जिन्हें साझा कोटा और सीट प्रबंधन चाहिए।",
  "settings.modelProvider.codingPlan.purchaseBanner.teamTitle": "टीमों के लिए",
  "settings.modelProvider.codingPlan.purchaseBanner.temporarilySoldOut":
    "फ़िलहाल बिक चुका है",
  "settings.modelProvider.codingPlan.purchaseConnectRequiredShort":
    "खरीदने के लिए कनेक्ट करें",
  "settings.modelProvider.codingPlan.purchaseLoginRequired":
    "अपना खाता फिर से कनेक्ट करें और दोबारा कोशिश करें।",
  "settings.modelProvider.codingPlan.purchaseLoginRequiredShort":
    "खरीदने के लिए लॉगिन करें",
  "settings.modelProvider.codingPlan.purchased": "खरीदा गया",
  "settings.modelProvider.codingPlan.recheck": "फिर से जाँचें",
  "settings.modelProvider.codingPlan.reconnectToViewPlans":
    "फिर से कनेक्ट करें",
  "settings.modelProvider.codingPlan.renew": "रिन्यू करें",
  "settings.modelProvider.codingPlan.renewsAt": "{date} को रिन्यू होगा",
  "settings.modelProvider.codingPlan.retry": "दोबारा कोशिश करें",
  "settings.modelProvider.codingPlan.securityVerificationCancelled":
    "सुरक्षा सत्यापन रद्द हो गया।",
  "settings.modelProvider.codingPlan.securityVerificationFailed":
    "सुरक्षा सत्यापन विफल रहा। थोड़ी देर में फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.securityVerificationRequired":
    "खरीदारी जारी रखने से पहले सुरक्षा सत्यापन पूरा करें।",
  "settings.modelProvider.codingPlan.start.enabled": "चालू है",
  "settings.modelProvider.codingPlan.start.freeBadge": "मुफ़्त",
  "settings.modelProvider.codingPlan.start.freeEquityDetails":
    "लॉगिन करने के बाद कोडिंग की बुनियादी सुविधाएँ उपलब्ध होंगी।",
  "settings.modelProvider.codingPlan.start.freeEquityTitle":
    "मुफ़्त प्लान शुरू करें",
  "settings.modelProvider.codingPlan.start.loginEnable":
    "चालू करने के लिए कनेक्ट करें",
  "settings.modelProvider.codingPlan.start.loginTrial": "Z.ai से कनेक्ट करें",
  "settings.modelProvider.codingPlan.startPlan.expiredAction": "समाप्त",
  "settings.modelProvider.codingPlan.startPlan.expiredBadge": "अवधि समाप्त",
  "settings.modelProvider.codingPlan.status.checking": "जाँच हो रही है...",
  "settings.modelProvider.codingPlan.status.disconnected": "कनेक्ट नहीं है",
  "settings.modelProvider.codingPlan.status.loginRequired": "लॉगिन नहीं हैं",
  "settings.modelProvider.codingPlan.status.notPurchased":
    "सब्सक्रिप्शन नहीं है। सब्सक्रिप्शन लेने पर चालू होगा",
  "settings.modelProvider.codingPlan.status.purchased":
    "सब्सक्रिप्शन सक्रिय है",
  "settings.modelProvider.codingPlan.status.teamExpired":
    "टीम प्लान की अवधि समाप्त हो गई है। अपनी टीम के एडमिन से संपर्क करें।",
  "settings.modelProvider.codingPlan.status.teamUnavailable":
    "आपको टीम प्लान आवंटित नहीं किया गया है। अपनी टीम के एडमिन से संपर्क करें।",
  "settings.modelProvider.codingPlan.status.unavailable":
    "जानकारी नहीं मिल सकी",
  "settings.modelProvider.codingPlan.status.unsupported": "अभी समर्थित नहीं है",
  "settings.modelProvider.codingPlan.subscribe": "सब्सक्राइब करें",
  "settings.modelProvider.codingPlan.subscriptionBusy":
    "सब्सक्रिप्शन सेवा व्यस्त है",
  "settings.modelProvider.codingPlan.subscriptionBusyButton":
    "सिस्टम व्यस्त है",
  "settings.modelProvider.codingPlan.switchAccount": "खाता बदलें",
  "settings.modelProvider.codingPlan.systemBusy":
    "सिस्टम व्यस्त है। थोड़ी देर बाद फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.codingPlan.unit.cny.month": "/माह",
  "settings.modelProvider.codingPlan.unit.cny.quarter": "/तिमाही",
  "settings.modelProvider.codingPlan.unit.cny.year": "/वर्ष",
  "settings.modelProvider.codingPlan.unit.usd.month": "/माह",
  "settings.modelProvider.codingPlan.unit.usd.quarter": "/तिमाही",
  "settings.modelProvider.codingPlan.unit.usd.year": "/वर्ष",
  "settings.modelProvider.codingPlan.upgrade": "अपग्रेड करें",
  "settings.modelProvider.codingPlan.useApiKeyProvider":
    "API कुंजी इस्तेमाल करें",
  "settings.modelProvider.codingPlan.viewPrices": "कीमतें देखें",
  "settings.modelProvider.codingPlan.webview.authInjectFailed":
    "प्लान पेज पर आपका लॉगिन नहीं हो सका। फिर कोशिश करें।",
  "settings.modelProvider.codingPlan.webview.loadFailed":
    "प्लान पेज लोड नहीं हो सका।",
  "settings.modelProvider.codingPlan.webview.openWebsite":
    "आधिकारिक वेबसाइट से खरीदें",
  "settings.modelProvider.codingPlan.webview.retry": "फिर कोशिश करें",
  "settings.modelProvider.codingPlan.webview.title": "प्लान अपग्रेड करें",
  "settings.modelProvider.codingPlan.zai.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.zai.plan.lite.summary":
    "बुनियादी उपयोग सीमाएँ",
  "settings.modelProvider.codingPlan.zai.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.zai.plan.max.summary":
    "Pro के सभी लाभ और Lite की तुलना में 20 गुना उपयोग",
  "settings.modelProvider.codingPlan.zai.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.zai.plan.pro.summary":
    "Lite के सभी लाभ और Lite की तुलना में 5 गुना उपयोग",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail0":
    "बुनियादी उपयोग शामिल है",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail1":
    "छोटे रेपो में क्रमिक बदलाव",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail2":
    "नवीनतम मॉडल धीरे-धीरे उपलब्ध होंगे",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail3":
    "20+ कोडिंग टूल",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail0":
    "Lite की तुलना में 20 गुना उपयोग",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail1":
    "मध्यम से बड़े रेपो में काम",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail2":
    "मॉडल का ऐक्सेस सबसे पहले",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail3":
    "अधिक माँग के समय प्राथमिकता",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail0":
    "Lite की तुलना में 5 गुना उपयोग",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail1":
    "मध्यम आकार के रेपो में डेवलपमेंट",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail2":
    "मॉडल के ऐक्सेस में प्राथमिकता",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail3":
    "चुनिंदा MCP टूल",
  "settings.modelProvider.codingPlan.zaiOverseasPaymentRequired":
    "Z.ai के ग्लोबल प्लान का भुगतान PayPal या Z.ai के आधिकारिक भुगतान पेज से करना होगा। इसके लिए Alipay की भुगतान अनुबंध प्रक्रिया इस्तेमाल नहीं की जा सकती।",
  "settings.modelProvider.connectionMode": "कनेक्शन मोड",
  "settings.modelProvider.connectionMode.apiKeyBadge": "API",
  "settings.modelProvider.connectionMode.codingPlan": "व्यक्तिगत प्लान",
  "settings.modelProvider.connectionMode.codingPlanBadge": "व्यक्तिगत",
  "settings.modelProvider.connectionMode.loadFailed":
    "कनेक्शन सेटिंग्स लोड नहीं हो सकीं",
  "settings.modelProvider.connectionMode.noAvailablePlan":
    "कोई प्लान उपलब्ध नहीं है",
  "settings.modelProvider.connectionMode.oauth": "OAuth",
  "settings.modelProvider.connectionMode.startPlan": "Start Plan",
  "settings.modelProvider.connectionMode.startPlanBadge": "मुफ़्त",
  "settings.modelProvider.connectionMode.startPlanCount":
    "Start Plan × {count}",
  "settings.modelProvider.connectionMode.switchToStartPlan":
    "Start Plan पर स्विच करें",
  "settings.modelProvider.connectionMode.switchToStartPlanPrefix":
    "स्विच करें:",
  "settings.modelProvider.connectionMode.teamPlan": "टीम प्लान",
  "settings.modelProvider.connectionMode.teamPlanBadge": "टीम",
  "settings.modelProvider.connectionMode.usageBasedApi": "उपयोग-आधारित API",
  "settings.modelProvider.connectionSuggestionStale":
    "प्लान की उपलब्धता बदल गई है। मॉडल सेटिंग्स में कनेक्शन चुनें।",
  "settings.modelProvider.connectionSwitchFailed":
    "प्लान नहीं बदला जा सका। मूल कनेक्शन बरकरार है। दोबारा कोशिश करें।",
  "settings.modelProvider.connectionUnavailable":
    "चुना गया कनेक्शन उपलब्ध नहीं है। दूसरा कनेक्शन चुनें।",
  "settings.modelProvider.connectionUnavailableNotice":
    "मौजूदा प्लान उपलब्ध नहीं है।",
  "settings.modelProvider.contextWindow": "कॉन्टेक्स्ट विंडो",
  "settings.modelProvider.contextWindowBadgeLabel":
    "कॉन्टेक्स्ट विंडो: {value}",
  "settings.modelProvider.createCustomProvider": "कस्टम प्रोवाइडर बनाएँ",
  "settings.modelProvider.customTitle": "कस्टम प्रोवाइडर",
  "settings.modelProvider.delete": "हटाएँ",
  "settings.modelProvider.deleteConfirm": "“{name}” हटाएँ?",
  "settings.modelProvider.deleteConfirmAction": "प्रोवाइडर हटाएँ",
  "settings.modelProvider.deleteConfirmDescription":
    "इससे कस्टम प्रोवाइडर का कॉन्फ़िगरेशन हट जाएगा। मौजूदा सेटिंग्स पेज पर किए गए संबंधित बदलाव अपने आप बहाल नहीं होंगे।",
  "settings.modelProvider.deleteConfirmTitle": "प्रोवाइडर “{name}” हटाएँ?",
  "settings.modelProvider.disableAction": "अक्षम करें",
  "settings.modelProvider.disableProvider": "प्रोवाइडर अक्षम करें",
  "settings.modelProvider.disabledStatus": "अक्षम",
  "settings.modelProvider.discovery.already": "{model} (पहले से जोड़ा गया)",
  "settings.modelProvider.discovery.button": "मॉडल सूची प्राप्त करें",
  "settings.modelProvider.picker.title": "मॉडल चुनें",
  "settings.modelProvider.picker.lead":
    "जोड़ने के लिए मॉडल चुनें; सूची में मौजूद मॉडल दोबारा नहीं जुड़ेंगे।",
  "settings.modelProvider.picker.search": "मॉडल खोजें",
  "settings.modelProvider.picker.selectAll": "सभी चुनें",
  "settings.modelProvider.picker.selectNone": "सभी हटाएँ",
  "settings.modelProvider.picker.selectedCount": "{selected}/{total} चयनित",
  "settings.modelProvider.picker.onlySelected": "केवल चयनित दिखाएँ",
  "settings.modelProvider.picker.notInProvider": "प्रदाता ने नहीं लौटाए",
  "settings.modelProvider.picker.fromProvider": "प्रदाता से",
  "settings.modelProvider.picker.apply": "लागू करें",
  "settings.modelProvider.picker.refresh": "रीफ़्रेश करें",
  "settings.modelProvider.picker.loading": "मॉडल प्राप्त हो रहे हैं…",
  "settings.modelProvider.picker.empty": "कोई मेल खाता मॉडल नहीं",
  "settings.modelProvider.discovery.detail.context": "{tokens}k कॉन्टेक्स्ट",
  "settings.modelProvider.discovery.detail.tools": "टूल",
  "settings.modelProvider.discovery.detail.vision": "विज़न",
  "settings.modelProvider.discovery.found":
    "यह एंडपॉइंट {count} मॉडल देता है; जोड़ने के लिए किसी एक पर क्लिक करें",
  "settings.modelProvider.edit": "संपादित करें",
  "settings.modelProvider.editModel": "मॉडल की सेटिंग्स संपादित करें",
  "settings.modelProvider.editModelDescription":
    "इस मॉडल की कॉन्टेक्स्ट विंडो बदलें।",
  "settings.modelProvider.empty": "अभी कोई कस्टम मॉडल प्रोवाइडर नहीं है",
  "settings.modelProvider.enableAction": "सक्षम करें",
  "settings.modelProvider.enableCurrentPlan": "मौजूदा प्लान सक्षम करें",
  "settings.modelProvider.enableModel": "सक्षम करें",
  "settings.modelProvider.enableProvider": "प्रोवाइडर सक्षम करें",
  "settings.modelProvider.enabledStatus": "सक्षम",
  "settings.modelProvider.endpointNoMatch": "कोई मेल खाता एंडपॉइंट नहीं मिला",
  "settings.modelProvider.endpointPath": "एंडपॉइंट पाथ: {format}",
  "settings.modelProvider.fieldHelp": "{field} के बारे में",
  "settings.modelProvider.followRecommendedConfig": "स्मार्ट कॉन्फ़िगरेशन",
  "settings.modelProvider.geminiEndpoint": "Gemini एंडपॉइंट",
  "settings.modelProvider.geminiEndpointPlaceholder":
    "जैसे https://generativelanguage.googleapis.com",
  "settings.modelProvider.getApiKey": "API कुंजी प्राप्त करें",
  "settings.modelProvider.help.advanced":
    "**MFJS टूल स्कीमा**: Moonshot Flavored JSON Schema के साथ संगतता सक्षम करता है। यह फ़ॉर्मैट आम तौर पर Moonshot के Kimi मॉडल API में इस्तेमाल होता है। इसे तभी सक्षम करें जब मॉडल API को इस फ़ॉर्मैट की ज़रूरत हो।",
  "settings.modelProvider.help.capabilities":
    "- **संरचित आउटपुट**: JSON Schema के ज़रिए आउटपुट के फ़ील्ड, प्रकार और संरचना पर पाबंदियाँ तय की जा सकती हैं।\n- **बिल्ट-इन वेब सर्च**: मॉडल API की बिल्ट-इन वेब सर्च सुविधा का इस्तेमाल किया जा सकता है।\n- **बातचीत के बीच सिस्टम संदेश**: चल रही बातचीत में सिस्टम निर्देश जोड़े जा सकते हैं।\n\nकेवल वही क्षमताएँ सक्षम करें जिन्हें मॉडल सपोर्ट करता है।",
  "settings.modelProvider.help.contextWindow":
    "मॉडल एक बार में जितने टोकन का कॉन्टेक्स्ट प्रोसेस कर सकता है। Quin इसी मान के आधार पर कॉन्टेक्स्ट प्रबंधित करता है।\nमॉडल की वास्तविक सीमा से अधिक मान न दें।",
  "settings.modelProvider.help.followRecommendedConfig":
    "मॉडल ID, बेस URL और API फ़ॉर्मैट के आधार पर सुझाया गया कॉन्फ़िगरेशन चुनता है। Quin सुझावों को लगातार अपडेट करता है और उन्हें आपके लिए अपने आप सिंक करता है।\nजब आप कोई सेटिंग खुद बदलते हैं, तो उसका प्रबंधन आपके हाथ में आ जाता है और आगे के सुझाव उस पर लागू नहीं होते। बाकी सेटिंग्स का प्रबंधन स्मार्ट कॉन्फ़िगरेशन करता रहता है।",
  "settings.modelProvider.help.inputModalities":
    "तय करें कि मॉडल किस तरह का इनपुट ले सकता है:\n\n- **टेक्स्ट**: टेक्स्ट इनपुट लेता है। यह ज़रूरी है।\n- **इमेज**: इमेज इनपुट लेता है।\n- **वीडियो**: वीडियो इनपुट लेता है।\n- **PDF**: सीधे PDF दस्तावेज़ लेता है।",
  "settings.modelProvider.help.maxOutputTokens":
    "एक अनुरोध के जवाब में मॉडल अधिकतम जितने टोकन जनरेट कर सकता है।\nमॉडल की वास्तविक सीमा से अधिक मान न दें।",
  "settings.modelProvider.help.outputModalities":
    "मॉडल के जवाबों में आने वाली सामग्री का प्रकार। फ़िलहाल केवल टेक्स्ट समर्थित है।",
  "settings.modelProvider.help.pricing":
    "प्रति क्षमता इकाई मूल्य दर्ज करें: टेक्स्ट प्रति दस लाख टोकन, इमेज प्रति इमेज, वीडियो प्रति सेकंड, स्पीच प्रति मिनट या प्रति हज़ार अक्षर। फ़ील्ड खाली छोड़ने का अर्थ है कॉन्फ़िगर नहीं है — लागत अज्ञात बताई जाती है, 0 नहीं; स्पष्ट 0 का अर्थ मुफ़्त है।",
  "settings.modelProvider.help.reasoningLevelMapping":
    "मौजूदा रीजनिंग स्तर `reasoningLevel` को मॉडल API के अनुरोध फ़ील्ड से मैप करने के लिए CEL एक्सप्रेशन का इस्तेमाल करें। एक्सप्रेशन से मिला JSON ऑब्जेक्ट भेजी जाने वाली अनुरोध बॉडी में मर्ज किया जाता है।",
  "settings.modelProvider.help.reasoningLevelsOrdered":
    "चैट में उपलब्ध रीजनिंग स्तर तय करें। **इन्हें रीजनिंग में लगने वाले प्रयास के अनुसार कम से अधिक के क्रम में रखना ज़रूरी है**।\nकेवल वही रीजनिंग स्तर सेट करें जिन्हें मॉडल सपोर्ट करता है।",
  "settings.modelProvider.inputModalities": "इनपुट प्रकार",
  "settings.modelProvider.mappingNotSet": "सेट नहीं है",
  "settings.modelProvider.maxOutputTokens": "अधिकतम आउटपुट टोकन",
  "settings.modelProvider.modality.audio": "ऑडियो",
  "settings.modelProvider.modality.image": "इमेज",
  "settings.modelProvider.modality.pdf": "PDF",
  "settings.modelProvider.modality.text": "टेक्स्ट",
  "settings.modelProvider.modality.video": "वीडियो",
  "settings.modelProvider.modelApiFormat.anthropic": "Anthropic Messages",
  "settings.modelProvider.modelApiFormat.openaiCompatible": "OpenAI-संगत",
  "settings.modelProvider.modelApiFormat.openaiResponses": "OpenAI Responses",
  "settings.modelProvider.modelConfigIncomplete": "मॉडल कॉन्फ़िगरेशन अधूरा है",
  "settings.modelProvider.modelDefaultsLoaded":
    "इस मॉडल के लिए स्मार्ट कॉन्फ़िगरेशन मिल गया",
  "settings.modelProvider.modelDeleteFailure":
    "{provider} / {model} हटाया नहीं जा सका: {error}",
  "settings.modelProvider.modelDeleteSuccess": "{provider} / {model} हटाया गया",
  "settings.modelProvider.modelDeleting":
    "{provider} / {model} हटाया जा रहा है...",
  "settings.modelProvider.modelDisplayName": "दिखाया जाने वाला नाम",
  "settings.modelProvider.modelId": "मॉडल ID",
  "settings.modelProvider.modelMetadata.invalid.contextWindow":
    "कॉन्टेक्स्ट विंडो का आकार एक धनात्मक पूर्णांक होना चाहिए",
  "settings.modelProvider.modelMetadata.invalid.id": "मॉडल ID ज़रूरी है",
  "settings.modelProvider.modelMetadata.invalid.inputModalities":
    "इनपुट प्रकारों में टेक्स्ट शामिल होना ज़रूरी है",
  "settings.modelProvider.modelMetadata.invalid.kinds":
    "कम से कम एक API फ़ॉर्मैट चुनें",
  "settings.modelProvider.modelMetadata.invalid.maxOutputTokens":
    "आउटपुट टोकन की अधिकतम संख्या एक धनात्मक पूर्णांक होनी चाहिए",
  "settings.modelProvider.modelMetadata.invalid.pricing":
    "मूल्य ऋणात्मक नहीं हो सकते; टेक्स्ट मूल्य के लिए इनपुट और आउटपुट दोनों चाहिए",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelMap":
    "रीजनिंग पैरामीटर मैपिंग अमान्य है",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelValues":
    "रीजनिंग स्तर खाली नहीं हो सकते और न ही दोहराए जा सकते हैं",
  "settings.modelProvider.modelPricingMissing":
    "अभी कोई मूल्य नहीं: इस मॉडल की लागत अज्ञात (0 नहीं) दर्ज होती है। यहाँ राशि देखने के लिए मॉडल सेटिंग में मूल्य भरें।",
  "settings.modelProvider.modelSaveFailure":
    "{provider} / {model} सहेजा नहीं जा सका: {error}",
  "settings.modelProvider.modelSaveSuccess": "{provider} / {model} सहेजा गया",
  "settings.modelProvider.modelSaving":
    "{provider} / {model} सहेजा जा रहा है...",
  "settings.modelProvider.models": "मॉडल सूची",
  "settings.modelProvider.modelsCount": "{count} मॉडल",
  "settings.modelProvider.modelsEmpty":
    "अभी कोई मॉडल कॉन्फ़िगर नहीं किया गया है। चैट में इस्तेमाल करने के लिए मॉडल जोड़ें।",
  "settings.modelProvider.modelsPlaceholder": "हर पंक्ति में एक मॉडल का नाम",
  "settings.modelProvider.name": "नाम",
  "settings.modelProvider.namePlaceholder": "जैसे Z.ai GLM",
  "settings.modelProvider.navigationUnavailable":
    "अनुरोधित प्रोवाइडर उपलब्ध नहीं है। दूसरा प्रोवाइडर चुनें।",
  "settings.modelProvider.newProviderName": "नया प्रोवाइडर",
  "settings.modelProvider.openaiEndpoint": "OpenAI एंडपॉइंट",
  "settings.modelProvider.openaiEndpointPlaceholder":
    "जैसे https://api.openai.com/v1",
  "settings.modelProvider.or": "या",
  "settings.modelProvider.otherSettings": "अन्य सेटिंग्स",
  "settings.modelProvider.outputModalities": "आउटपुट प्रकार",
  "settings.modelProvider.planCard.codingPlan": "Coding Plan",
  "settings.modelProvider.planCard.startPlan": "Start Plan",
  "settings.modelProvider.planCard.usage.fiveHour": "5 घंटे का उपयोग",
  "settings.modelProvider.planCard.usage.totalTokens": "कुल टोकन",
  "settings.modelProvider.planCard.usage.week": "1 हफ़्ते का उपयोग",
  "settings.modelProvider.presetDescription":
    "Z.ai और BigModel के बिल्ट-इन प्रोवाइडर, जिन्हें OAuth की मदद से कॉन्फ़िगर किया जा सकता है।",
  "settings.modelProvider.presetEmpty":
    "अभी सिंक नहीं हुआ है। पहले OAuth लॉगिन पूरा करें।",
  "settings.modelProvider.presetTitle": "प्रोवाइडर",
  "settings.modelProvider.pricing": "मूल्य (लागत लेखांकन)",
  "settings.modelProvider.pricing.currency":
    "केवल संख्याएँ; मुद्रा वही है जिसमें आपका डिप्लॉयमेंट बिल करता है।",
  "settings.modelProvider.pricing.field.embedding.inputPerMillionTokens":
    "इनपुट (प्रति दस लाख टोकन)",
  "settings.modelProvider.pricing.field.image.perImage": "प्रति इमेज",
  "settings.modelProvider.pricing.field.stt.perMinute":
    "प्रति मिनट (इन दोनों में से कम से कम एक)",
  "settings.modelProvider.pricing.field.stt.perThousandChars":
    "प्रति हज़ार अक्षर",
  "settings.modelProvider.pricing.field.text.cachedInputPerMillionTokens":
    "कैश इनपुट (प्रति दस लाख टोकन, वैकल्पिक)",
  "settings.modelProvider.pricing.field.text.inputPerMillionTokens":
    "इनपुट (प्रति दस लाख टोकन)",
  "settings.modelProvider.pricing.field.text.outputPerMillionTokens":
    "आउटपुट (प्रति दस लाख टोकन)",
  "settings.modelProvider.pricing.field.tts.perMinute":
    "प्रति मिनट (इन दोनों में से कम से कम एक)",
  "settings.modelProvider.pricing.field.tts.perThousandChars":
    "प्रति हज़ार अक्षर",
  "settings.modelProvider.pricing.field.video.perSecond": "प्रति सेकंड",
  "settings.modelProvider.pricing.group.embedding": "एम्बेडिंग",
  "settings.modelProvider.pricing.group.image": "इमेज जनरेशन",
  "settings.modelProvider.pricing.group.stt": "स्पीच से टेक्स्ट (STT)",
  "settings.modelProvider.pricing.group.text": "टेक्स्ट",
  "settings.modelProvider.pricing.group.tts": "टेक्स्ट से स्पीच (TTS)",
  "settings.modelProvider.pricing.group.video": "वीडियो जनरेशन",
  "settings.modelProvider.pricing.hint":
    "मूल्य केवल स्थानीय लागत लेखांकन के लिए हैं और कभी प्रदाता को नहीं भेजे जाते। उपयोग न करना हो तो खाली छोड़ें।",
  "settings.modelProvider.providerSaveFailure":
    "{provider} सहेजा नहीं जा सका: {error}",
  "settings.modelProvider.providerSaveSuccess": "{provider} सहेजा गया",
  "settings.modelProvider.providerSaving": "{provider} सहेजा जा रहा है...",
  "settings.modelProvider.readOnlyField": "{field} (केवल पढ़ने के लिए)",
  "settings.modelProvider.readyStatus": "तैयार",
  "settings.modelProvider.reasoning": "रीजनिंग सेटिंग्स",
  "settings.modelProvider.reasoningLevelAdd": "रीजनिंग स्तर जोड़ें",
  "settings.modelProvider.reasoningLevelDelete": "रीजनिंग स्तर हटाएँ",
  "settings.modelProvider.reasoningLevelMapping": "रीजनिंग पैरामीटर मैपिंग",
  "settings.modelProvider.reasoningLevelOptionSpecJson":
    "रीजनिंग स्तर के विकल्पों का विनिर्देश (JSON)",
  "settings.modelProvider.reasoningLevelsOrdered": "रीजनिंग स्तर (कम से अधिक)",
  "settings.modelProvider.refresh": "रीफ़्रेश करें",
  "settings.modelProvider.renameProvider": "नाम बदलें",
  "settings.modelProvider.reorderModel": "मॉडल का क्रम बदलने के लिए खींचें",
  "settings.modelProvider.reorderProvider":
    "प्रोवाइडर का क्रम बदलने के लिए खींचें",
  "settings.modelProvider.requiresMfjsToolSchema": "MFJS टूल स्कीमा",
  "settings.modelProvider.resetForm": "फ़ॉर्म रीसेट करें",
  "settings.modelProvider.restoreConfig": "बहाल करें",
  "settings.modelProvider.restoreDefaultAction": "डिफ़ॉल्ट बहाल करें",
  "settings.modelProvider.save": "सहेजें",
  "settings.modelProvider.slot.haiku": "Haiku (हल्के टास्क)",
  "settings.modelProvider.slot.opus": "Opus (जटिल टास्क)",
  "settings.modelProvider.slot.reasoning": "Reasoning (तर्क वाले टास्क)",
  "settings.modelProvider.slot.sonnet": "Sonnet (सामान्य टास्क)",
  "settings.modelProvider.startPlan.balance.remaining": "{value} टोकन शेष",
  "settings.modelProvider.startPlan.balance.title": "आज का बैलेंस",
  "settings.modelProvider.startPlan.balance.used": "{value} इस्तेमाल किए गए",
  "settings.modelProvider.startPlan.compatibility":
    "BYOK और BYOA समर्थित हैं। Quin बेस URL, API फ़ॉर्मैट और API कुंजी अपने आप प्रबंधित करता है।",
  "settings.modelProvider.startPlan.eligibleNewUser": "नया यूज़र",
  "settings.modelProvider.startPlan.expiresAt": "{date} को अवधि समाप्त होगी",
  "settings.modelProvider.startPlan.highlight.metering.description":
    "उपयोग की गणना प्लैटफ़ॉर्म के GLM फ़्लैगशिप मॉडल इस्तेमाल करने के बाद ही होती है।",
  "settings.modelProvider.startPlan.highlight.metering.label": "उपयोग की गणना",
  "settings.modelProvider.startPlan.highlight.metering.value":
    "प्लैटफ़ॉर्म का मॉडल इस्तेमाल करने के बाद",
  "settings.modelProvider.startPlan.highlight.quota.description":
    "प्लैटफ़ॉर्म के GLM फ़्लैगशिप मॉडल रोज़ 30 लाख टोकन का ट्रायल कोटा साझा करते हैं।",
  "settings.modelProvider.startPlan.highlight.quota.label": "दैनिक कोटा",
  "settings.modelProvider.startPlan.highlight.quota.value": "रोज़ 30 लाख टोकन",
  "settings.modelProvider.startPlan.highlight.trial.description":
    "Quin 3.x में लॉगिन करने के बाद ट्रायल की अवधि शुरू होती है।",
  "settings.modelProvider.startPlan.highlight.trial.label": "ट्रायल की अवधि",
  "settings.modelProvider.startPlan.highlight.trial.value": "5 कैलेंडर दिन",
  "settings.modelProvider.startPlan.login": "लॉगिन करें",
  "settings.modelProvider.startPlan.meta.today": "आज",
  "settings.modelProvider.startPlan.meta.tomorrow": "कल",
  "settings.modelProvider.startPlan.pendingUntil": "{date} तक लंबित",
  "settings.modelProvider.startPlan.preview.entitlementGroup.each":
    "{models} में से प्रत्येक के लिए {quota}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.single":
    "{model} {quota}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.daily":
    "दैनिक कोटा · {details}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.generic":
    "कोटा · {details}",
  "settings.modelProvider.startPlan.preview.period.daily": "{unit} प्रति दिन",
  "settings.modelProvider.startPlan.preview.unit.tokens": "टोकन",
  "settings.modelProvider.startPlan.quotaSectionTitle": "ट्रायल प्लान",
  "settings.modelProvider.startPlan.refreshEntitlement": "ऐक्सेस रीफ़्रेश करें",
  "settings.modelProvider.startPlan.status.expired":
    "Start Plan की अवधि समाप्त हो गई",
  "settings.modelProvider.startPlan.status.loginExpired":
    "आपका लॉगिन समाप्त हो गया है। फिर से लॉगिन करें।",
  "settings.modelProvider.startPlan.status.loginRequired":
    "अपना Start Plan देखने और इस्तेमाल करने के लिए लॉगिन करें",
  "settings.modelProvider.startPlan.status.noPlan":
    "कोई Start Plan उपलब्ध नहीं है",
  "settings.modelProvider.startPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.supportsJsonSchemaOutput": "संरचित आउटपुट",
  "settings.modelProvider.supportsMidConversationSystem":
    "बातचीत के बीच सिस्टम संदेश",
  "settings.modelProvider.supportsNativeWebSearch": "बिल्ट-इन वेब सर्च",
  "settings.modelProvider.supportsToolCall": "टूल कॉल",
  "settings.modelProvider.switchConnection": "“{connection}” पर स्विच करें",
  "settings.modelProvider.templateCreateFailed":
    "प्रोवाइडर नहीं बन सका: व्यक्तिगत प्रोवाइडर का कॉन्फ़िगरेशन अमान्य है",
  "settings.modelProvider.templateCreateRetry": "फिर कोशिश करें",
  "settings.modelProvider.templateGroup.other": "अन्य",
  "settings.modelProvider.templateGroup.zhipu": "Zhipu",
  "settings.modelProvider.templatePickerBack": "प्रोवाइडर के विवरण पर लौटें",
  "settings.modelProvider.templatePickerTitle": "प्रोवाइडर जोड़ें",
  "settings.modelProvider.testModel": "मॉडल जाँचें",
  "settings.modelProvider.testModel.connectingWithIdentity":
    "{provider} / {model} का कनेक्शन जाँचा जा रहा है",
  "settings.modelProvider.testModel.enableProviderFirst":
    "पहले प्रोवाइडर सक्षम करें",
  "settings.modelProvider.testModel.error.auth": "प्रमाणीकरण विफल रहा",
  "settings.modelProvider.testModel.error.model_not_found": "मॉडल नहीं मिला",
  "settings.modelProvider.testModel.error.network": "नेटवर्क त्रुटि",
  "settings.modelProvider.testModel.error.noEndpoint":
    "कोई एंडपॉइंट कॉन्फ़िगर नहीं किया गया है",
  "settings.modelProvider.testModel.error.rate_limit":
    "अनुरोधों की दर सीमा तक पहुँच गई है",
  "settings.modelProvider.testModel.error.server": "सर्वर त्रुटि",
  "settings.modelProvider.testModel.error.unknown": "जाँच विफल रही",
  "settings.modelProvider.testModel.failed": "कनेक्शन विफल रहा",
  "settings.modelProvider.testModel.failedWithIdentity":
    "{provider} / {model} से कनेक्शन विफल रहा: {reason}",
  "settings.modelProvider.testModel.localWorkspaceUnavailable":
    "कनेक्शन की जाँच के लिए लोकल वर्कस्पेस उपलब्ध नहीं है।",
  "settings.modelProvider.testModel.modelUnavailable":
    "कनेक्शन की जाँच के लिए यह मॉडल फ़िलहाल उपलब्ध नहीं है।",
  "settings.modelProvider.testModel.providerUnavailable":
    "कनेक्शन की जाँच के लिए यह प्रोवाइडर फ़िलहाल उपलब्ध नहीं है।",
  "settings.modelProvider.testModel.successWithIdentity":
    "{provider} / {model} से कनेक्शन स्थापित हुआ",
  "settings.modelProvider.unavailableStatus": "तैयार नहीं है",
  "settings.modelProvider.usageQuery.accountOauth":
    "मौजूदा खाता सत्र का उपयोग करें",
  "settings.modelProvider.usageQuery.configured": "कॉन्फ़िगर किया गया",
  "settings.modelProvider.usageQuery.dedicatedHint":
    "कोटा क्वेरी के लिए अलग क्रेडेंशियल चाहिए, जो एन्क्रिप्ट करके रखे जाते हैं।",
  "settings.modelProvider.usageQuery.description":
    "कंपोज़र के उपयोग बार में इस प्रदाता का शेष कोटा दिखाएँ।",
  "settings.modelProvider.usageQuery.enabled": "कोटा क्वेरी चालू करें",
  "settings.modelProvider.usageQuery.needAllFields":
    "क्रेडेंशियल के सभी फ़ील्ड भरें",
  "settings.modelProvider.usageQuery.placeholder":
    "कॉन्फ़िगर है; बनाए रखने के लिए खाली छोड़ें",
  "settings.modelProvider.usageQuery.reuseApiKey":
    "मौजूदा API कुंजी अपने आप दोबारा उपयोग करें",
  "settings.modelProvider.usageQuery.save": "क्रेडेंशियल सहेजें",
  "settings.modelProvider.usageQuery.saveFailed":
    "उपयोग क्वेरी क्रेडेंशियल सहेजे नहीं जा सके: {error}",
  "settings.modelProvider.usageQuery.saved":
    "उपयोग क्वेरी क्रेडेंशियल सहेजे गए",
  "settings.modelProvider.usageQuery.saving": "क्रेडेंशियल सहेजे जा रहे हैं…",
  "settings.modelProvider.usageQuery.test": "क्वेरी जाँचें",
  "settings.modelProvider.usageQuery.testFailed": "जाँच विफल: {error}",
  "settings.modelProvider.usageQuery.testSucceeded": "क्वेरी सफल",
  "settings.modelProvider.usageQuery.testSuccess": "कोटा क्वेरी सफल रही",
  "settings.modelProvider.usageQuery.testing": "कोटा पूछा जा रहा है…",
  "settings.modelProvider.usageQuery.title": "उपयोग कोटा क्वेरी",
  "settings.modelProvider.usageQuery.unsupported": "अभी उपलब्ध नहीं",
  "settings.modelProvider.usageQuery.unverified":
    "इस प्रदाता का एंडपॉइंट सत्यापित नहीं है",
  "settings.modelProvider.useSubscription": "सब्सक्रिप्शन इस्तेमाल करें",
  "settings.modelProvider.viewUsage": "उपयोग देखें",
  "settings.modelProviderDescription":
    "कस्टम मॉडल प्रोवाइडर प्रबंधित करें। सेटअप के बाद आप उन्हें चैट के दौरान चुन सकते हैं।",
  "settings.modelProviderTitle": "मॉडल सेटिंग्स",
  "settings.nativeSearchEnhancements": "उन्नत Find और Grep",
  "settings.nativeSearchEnhancementsDescription":
    "नए सेशन और ऐप रीस्टार्ट होने के बाद बहाल किए गए सेशन में उन्नत Find और Grep का उपयोग करें। सक्रिय सेशन अपनी मौजूदा सेटिंग इस्तेमाल करते रहते हैं। Windows पर Find में कोई बदलाव नहीं होता।",
  "settings.nav.appearanceDescription":
    "थीम, UI फ़ॉन्ट का आकार और कोड दिखाने का तरीका",
  "settings.nav.generalDescription": "भाषा और मौजूदा विंडो का अनुभव",
  "settings.navLabel": "अनुभाग",
  "settings.networkAllowlist": "अनुमत होस्ट",
  "settings.networkAllowlistDescription":
    "केवल ऑफ़लाइन मोड चालू होने पर लागू होता है। प्रत्येक प्रविष्टि एक होस्ट और उसके सबडोमेन से मेल खाती है; कॉमा या स्पेस से अलग करें।",
  "settings.networkAllowlistPlaceholder":
    "उदा. api.internal.example, registry.corp.test",
  "settings.notification": "टास्क नोटिफ़िकेशन",
  "settings.notificationDescription":
    "टास्क पूरा होने, विफल होने या मंज़ूरी की ज़रूरत होने पर डेस्कटॉप नोटिफ़िकेशन भेजें।",
  "settings.notificationSound": "नोटिफ़िकेशन की आवाज़",
  "settings.notificationSoundDescription":
    "नोटिफ़िकेशन चालू होने पर भी आप टास्क नोटिफ़िकेशन की आवाज़ अलग से बंद कर सकते हैं।",
  "settings.offPeakTasks": "ऑफ़-पीक कार्य",
  "settings.offPeakTasks.saveError": "ऑफ़-पीक कार्य सेटिंग सहेजी नहीं जा सकी",
  "settings.offPeakTasksDescription":
    "ऑफ़-पीक कार्यों के लिए Coding Plan खाता और ऑफ़-पीक गेटवे चाहिए; Quin Work ये प्रदान नहीं करता, इसलिए यह सुविधा हटा दी गई है।",
  "settings.offlineMode": "ऑफ़लाइन मोड",
  "settings.offlineModeDescription":
    "इस मशीन (localhost, 127.x, ::1) और अनुमत होस्ट के अलावा हर बाहर जाने वाला अनुरोध अवरुद्ध करता है। रन को पूरी तरह स्थानीय रखने के लिए इसका उपयोग करें। लागू करने के लिए ऐप रीस्टार्ट करें।",
  "settings.onboarding": "शुरुआती सेटअप",
  "settings.onboardingDescription":
    "अपनी भूमिका, इंटरफ़ेस मोड और प्राथमिकताएँ फिर से चुनें। डेटा इम्पोर्ट करने के लिए माइग्रेशन सेटिंग्स का इस्तेमाल करें।",
  "settings.onboardingOpen": "शुरुआती सेटअप खोलें",
  "settings.performanceMode": "परफ़ॉर्मेंस मोड",
  "settings.performanceModeDescription":
    "परफ़ॉर्मेंस बेहतर करने के लिए रेंडर किए गए आउटपुट को सरल बनाएँ।",
  "settings.persona.assistantName": "सहायक का नाम",
  "settings.persona.assistantNameHint":
    "जिस नाम से वह खुद को परिचित कराता है। डिफ़ॉल्ट, Quin Work, के लिए खाली छोड़ें।",
  "settings.persona.assistantNamePlaceholder": "उदा. Quin Work",
  "settings.persona.autonomy": "कार्यशैली",
  "settings.persona.autonomy.act-first":
    "पहले करें: केवल विनाशकारी, अपरिवर्तनीय या स्पष्ट रूप से दायरे से बाहर की क्रियाओं पर रुकें",
  "settings.persona.autonomy.ask-first":
    "पहले पूछें: प्रभाव डालने से पहले योजना सुझाएँ और पुष्टि की प्रतीक्षा करें",
  "settings.persona.autonomy.balanced":
    "संतुलित: नियमित काम करें; विनाशकारी या अपरिवर्तनीय क्रियाओं से पहले पुष्टि करें",
  "settings.persona.autonomy.unset": "सेट नहीं",
  "settings.persona.autonomyHint":
    "यह तय करता है कि वह पहले कब पूछेगा। यह प्रॉम्प्ट में लिखा निर्देश है, कोई मनोदशा नहीं।",
  "settings.persona.bottom.destructive":
    "विनाशकारी टूल के लिए हमेशा आपकी स्वीकृति चाहिए (व्यक्तित्व स्वीकृति को बायपास नहीं कर सकता)",
  "settings.persona.bottom.planMode":
    "प्लान मोड की केवल-पढ़ें बाधा कभी नहीं उठती (व्यक्तित्व एजेंट को सीधे फ़ाइलें संपादित करने नहीं दे सकता)",
  "settings.persona.bottom.sandbox":
    "टेस्ट का स्वतः-संचालन अब भी सैंडबॉक्स और नेटवर्क नीति के अधीन है",
  "settings.persona.description":
    "वह खुद को कैसे नाम देता है और आपसे कैसे बात करता है, साथ ही लहजा और कार्यशैली। एजेंट कॉन्फ़िग में सहेजा जाता है और अगले सत्र से लागू होता है।",
  "settings.persona.hardBottomLines": "कठोर सीमाएँ (कभी बदली नहीं जा सकतीं)",
  "settings.persona.preview": "मॉडल में डाला गया पैराग्राफ (शब्द-दर-शब्द)",
  "settings.persona.previewEmpty":
    "अभी डालने को कुछ नहीं — नाम, लहजा या कार्यशैली सेट करें और सटीक टेक्स्ट यहाँ दिखेगा।",
  "settings.persona.saved": "सहेजा गया; अगले सत्र से लागू।",
  "settings.persona.title": "संबोधन और पहचान",
  "settings.persona.tone": "लहजा",
  "settings.persona.tone.concise":
    "संक्षिप्त: औपचारिकताएँ छोड़ें, जहाँ संभव हो छोटा",
  "settings.persona.tone.formal": "औपचारिक: लिखित, सम्मानजनक, पूर्ण वाक्य",
  "settings.persona.tone.neutral": "तटस्थ: सरल और सीधा",
  "settings.persona.tone.playful": "हल्का-फुल्का: मनोरंजक, सटीकता पहले",
  "settings.persona.tone.unset": "सेट नहीं",
  "settings.persona.tone.warm":
    "स्नेही: प्रोत्साहक, पर विफलता को कभी हल्का नहीं करता",
  "settings.persona.toneHint":
    "केवल शब्द बदलता है — तथ्य नहीं: कोई भी लहजा विफलता को हल्का नहीं कर सकता।",
  "settings.persona.userName": "वह आपको कैसे संबोधित करता है",
  "settings.persona.userNameHint":
    "बातचीत में वह आपको क्या कहता है। छोड़ने के लिए खाली रखें।",
  "settings.persona.userNamePlaceholder": "उदा. बॉस",
  "settings.personalization.description":
    "एजेंट के जवाब अपनी पसंद के मुताबिक पाने के लिए कस्टम निर्देश जोड़ें। ये निर्देश लोकल एजेंट की आगे की बातचीत पर लागू होंगे। रिमोट डिवाइस पर इन्हें अलग से सेट करना होगा।",
  "settings.personalization.editorLabel": "कस्टम निर्देश संपादक",
  "settings.personalization.loadFailed":
    "कस्टम निर्देश लोड नहीं हो सके। लॉग देखें",
  "settings.personalization.localOnly":
    "कस्टम निर्देश केवल लोकल डेस्कटॉप पर संपादित किए जा सकते हैं। डेस्कटॉप ऐप में सेटिंग्स → पर्सनलाइज़ेशन खोलें।",
  "settings.personalization.placeholder": "कस्टम निर्देश जोड़ें...",
  "settings.personalization.saveFailed": "सहेजा नहीं जा सका। लॉग देखें",
  "settings.personalization.saved": "सहेज लिया गया। नई बातचीत में लागू होगा",
  "settings.personalization.sizeCount": "{used} / {limit}",
  "settings.personalization.sizeOverLimit":
    "सामग्री 100 KB की सीमा से ज़्यादा है। एजेंट केवल पहले 100 KB पढ़ता है और बाकी सामग्री अनदेखी कर देता है। सहेजने से पहले सामग्री छोटी करें।",
  "settings.personalization.title": "पर्सनलाइज़ेशन",
  "settings.personalization.unsaved": "बदलाव अभी सहेजे नहीं गए हैं",
  "settings.plugin.add": "जोड़ें",
  "settings.plugin.commands.emptyInstalledDescription":
    "कमांड बनाएँ या किसी बाहरी एजेंट से इम्पोर्ट करें।",
  "settings.plugin.commands.emptyInstalledTitle": "कोई कमांड इंस्टॉल नहीं है",
  "settings.plugin.commands.installed": "इंस्टॉल किए गए",
  "settings.plugin.commands.searchEmpty":
    "आपकी खोज से मेल खाता कोई कमांड नहीं मिला",
  "settings.plugin.done": "हो गया",
  "settings.plugin.edit": "संपादित करें",
  "settings.plugin.hooks.emptyInstalledDescription":
    "टास्क के जीवनचक्र में इवेंट होने पर कमांड चलाने के लिए हुक बनाएँ।",
  "settings.plugin.hooks.emptyInstalledTitle": "कोई हुक इंस्टॉल नहीं है",
  "settings.plugin.mcp.emptyInstalledDescription":
    "मैन्युअल रूप से सर्वर जोड़ें या मौजूदा कॉन्फ़िगरेशन इम्पोर्ट करें।",
  "settings.plugin.mcp.emptyInstalledTitle": "कोई MCP सर्वर इंस्टॉल नहीं है",
  "settings.plugin.mcp.installed": "इंस्टॉल किए गए",
  "settings.plugin.mcp.needsAttention": "ध्यान दें",
  "settings.plugin.mcp.newServer": "नया MCP सर्वर",
  "settings.plugin.mcp.plugins": "प्लगइन",
  "settings.plugin.mcp.pluginsDescription":
    "इंस्टॉल किए गए प्लगइन से उपलब्ध MCP सर्वर",
  "settings.plugin.mcp.searchEmpty":
    "आपकी खोज से मेल खाता कोई MCP सर्वर नहीं मिला",
  "settings.plugin.new": "नया",
  "settings.plugin.noWorkspace":
    "सुविधाएँ प्रबंधित करने के लिए वर्कस्पेस खोलें।",
  "settings.plugin.plugins.browse": "प्लगइन ब्राउज़ करें",
  "settings.plugin.plugins.builtIn": "बिल्ट-इन",
  "settings.plugin.plugins.empty": "इस दायरे में कोई प्लगइन इंस्टॉल नहीं है।",
  "settings.plugin.plugins.emptyInstalledDescription":
    "MCP सर्वर, स्किल और दूसरी सुविधाएँ जोड़ने के लिए प्लगइन खोजें और इंस्टॉल करें।",
  "settings.plugin.plugins.emptyInstalledTitle": "कोई प्लगइन इंस्टॉल नहीं है",
  "settings.plugin.plugins.installed": "इंस्टॉल किए गए",
  "settings.plugin.plugins.searchPlaceholder": "प्लगइन खोजें…",
  "settings.plugin.scope.user": "यूज़र",
  "settings.plugin.scope.workspaces": "वर्कस्पेस",
  "settings.plugin.scopeUnavailableFallback":
    "वह वर्कस्पेस अब उपलब्ध नहीं है। उसकी जगह यूज़र की प्लगइन सेटिंग दिखाई जा रही हैं।",
  "settings.plugin.skills.emptyInstalledDescription":
    "स्किल बनाएँ या किसी बाहरी एजेंट से इम्पोर्ट करें।",
  "settings.plugin.skills.emptyInstalledTitle": "कोई स्किल इंस्टॉल नहीं है",
  "settings.plugin.skills.installed": "इंस्टॉल की गईं",
  "settings.plugin.skills.newSkill": "नई स्किल",
  "settings.plugin.skills.searchEmpty":
    "आपकी खोज से मेल खाती कोई स्किल नहीं मिली",
  "settings.plugin.source.plugin": "प्लगइन",
  "settings.plugin.tab.commands": "कमांड",
  "settings.plugin.tab.mcps": "MCP",
  "settings.plugin.tab.plugins": "प्लगइन",
  "settings.plugin.tab.skills": "स्किल",
  "settings.pluginAutoRecommendation": "प्लगइन के ऑटोमैटिक सुझाव",
  "settings.pluginAutoRecommendationDescription":
    "एजेंट को बातचीत में प्लगइन खोजने और सुझाने दें। यह विकल्प बंद होने पर भी आप सेटिंग्स से प्लगइन इंस्टॉल कर सकते हैं। बदलाव आपके अगले मैसेज से लागू होगा। इंस्टॉल करने के लिए पुष्टि ज़रूरी है।",
  "settings.pluginAutoRecommendationSaveError":
    "सहेजा नहीं जा सका। फिर कोशिश करें।",
  "settings.pluginManaged.badge": "प्लगइन",
  "settings.pluginManaged.modifyInPlugin":
    "इसे एक प्लगइन ने रजिस्टर किया है। बदलाव उसी प्लगइन में करें।",
  "settings.plugins.capability":
    "{skills} स्किल · {commands} कमांड · {hooks} हुक · {mcp} MCP",
  "settings.plugins.checkForUpdates": "अपडेट की जाँच करें",
  "settings.plugins.checkForUpdates.found": "{count} प्लगइन के लिए अपडेट मिले",
  "settings.plugins.checkForUpdates.none":
    "सभी इंस्टॉल किए गए प्लगइन अप टू डेट हैं",
  "settings.plugins.config.clearSecret": "सहेजा गया सीक्रेट हटाएँ",
  "settings.plugins.config.hideSecret": "सीक्रेट छिपाएँ",
  "settings.plugins.config.required": "ज़रूरी",
  "settings.plugins.config.restoreOption": "इनहेरिट किया गया मान बहाल करें",
  "settings.plugins.config.save": "कॉन्फ़िगरेशन सहेजें",
  "settings.plugins.config.sensitiveUnavailable":
    "यह मान सेट करने के लिए पहले सुरक्षित स्टोरेज उपलब्ध होना ज़रूरी है।",
  "settings.plugins.config.showSecret": "सीक्रेट दिखाएँ",
  "settings.plugins.config.title": "कॉन्फ़िगरेशन",
  "settings.plugins.config.undoClearSecret": "सहेजा गया सीक्रेट रखें",
  "settings.plugins.config.undoRestoreOption": "वर्कस्पेस का ओवरराइड रखें",
  "settings.plugins.description":
    "इंस्टॉल किए गए प्लगइन चालू या बंद करें। प्लगइन में स्किल, कमांड, हुक और MCP सर्वर एक साथ मिलते हैं।",
  "settings.plugins.detail.component.agent": "एजेंट",
  "settings.plugins.detail.component.command": "कमांड",
  "settings.plugins.detail.component.hook": "हुक",
  "settings.plugins.detail.component.lsp": "LSP सर्वर",
  "settings.plugins.detail.component.mcp": "MCP सर्वर",
  "settings.plugins.detail.component.outputStyle": "व्यक्तित्व",
  "settings.plugins.detail.component.skill": "स्किल",
  "settings.plugins.detail.component.unknown":
    "कंपोनेंट की जानकारी उपलब्ध नहीं है",
  "settings.plugins.detail.components": "कंपोनेंट",
  "settings.plugins.detail.componentsEmpty": "कोई कंपोनेंट नहीं है",
  "settings.plugins.detail.componentsWhenEnabled":
    "कंपोनेंट देखने के लिए प्लगइन सक्षम करें।",
  "settings.plugins.detail.configuration": "कॉन्फ़िगरेशन",
  "settings.plugins.detail.description": "विवरण",
  "settings.plugins.detail.details": "विस्तृत जानकारी",
  "settings.plugins.detail.disabled": "अक्षम",
  "settings.plugins.detail.empty": "विवरण देखने के लिए कोई प्लगइन चुनें।",
  "settings.plugins.detail.enabled": "सक्षम",
  "settings.plugins.detail.hook.async": "असिंक",
  "settings.plugins.detail.hook.command": "कमांड",
  "settings.plugins.detail.hook.defaultMatcher": "डिफ़ॉल्ट मैचर",
  "settings.plugins.detail.hook.diagnosticOnly": "केवल डायग्नोस्टिक के लिए",
  "settings.plugins.detail.hook.runnable": "चलाया जा सकता है",
  "settings.plugins.detail.hook.shell": "शेल",
  "settings.plugins.detail.hook.sourcePath": "स्रोत",
  "settings.plugins.detail.hook.statusMessage": "स्थिति",
  "settings.plugins.detail.hook.timeout": "टाइमआउट",
  "settings.plugins.detail.hook.timeoutMs": "टाइमआउट",
  "settings.plugins.detail.hooks": "हुक",
  "settings.plugins.detail.hooksUnavailable":
    "मौजूदा प्लगइन प्रोटोकॉल हुक का विवरण उपलब्ध नहीं कराता।",
  "settings.plugins.detail.installForFullDetails":
    "प्लगइन इंस्टॉल करें। जब रनटाइम कंपोनेंट की पूरी सूची उपलब्ध कराएगा, तब आप उसे देख सकेंगे।",
  "settings.plugins.detail.installPath": "इंस्टॉलेशन पाथ",
  "settings.plugins.detail.installation": "इंस्टॉलेशन",
  "settings.plugins.detail.installedAt": "इंस्टॉलेशन का समय",
  "settings.plugins.detail.items": "{count} आइटम",
  "settings.plugins.detail.mcpServers": "MCP सर्वर",
  "settings.plugins.detail.moreDetails": "उन्नत विवरण",
  "settings.plugins.detail.none": "कोई नहीं",
  "settings.plugins.detail.notInstalled": "इंस्टॉल नहीं है",
  "settings.plugins.detail.rootPath": "रूट पाथ",
  "settings.plugins.detail.source": "स्रोत",
  "settings.plugins.detail.sourceFrom": "{source} से",
  "settings.plugins.detail.status": "स्थिति",
  "settings.plugins.detail.uiContributions": "UI योगदान",
  "settings.plugins.detail.uiContributions.description":
    "प्लगइन अपने मैनिफ़ेस्ट (plugin.json → ui.settingsSections) में जो केवल-पढ़ें प्रविष्टियाँ घोषित करता है। होस्ट उन्हें अंतर्निहित कंपोनेंट से रेंडर करता है; प्लगइन स्क्रिप्ट, स्टाइल या HTML नहीं डाल सकते।",
  "settings.plugins.detail.uninstall": "अनइंस्टॉल करें",
  "settings.plugins.detail.update": "अपडेट करें",
  "settings.plugins.detail.updateAvailable": "अपडेट उपलब्ध है → v{version}",
  "settings.plugins.detail.updateNewSessionsNote": "नए सेशन में लागू होगा",
  "settings.plugins.detail.versionChanged": "एक अलग वर्शन उपलब्ध है",
  "settings.plugins.detail.warnings": "चेतावनियाँ",
  "settings.plugins.empty": "कोई प्लगइन नहीं मिला",
  "settings.plugins.filter.label": "स्थिति के अनुसार फ़िल्टर",
  "settings.plugins.footerSummary": "{total} प्लगइन · {enabled} चालू",
  "settings.plugins.import.clearAll": "सभी का चयन हटाएँ",
  "settings.plugins.import.collapseSource": "प्लगइन छिपाएँ",
  "settings.plugins.import.deselectSource":
    "इस स्रोत के सभी प्लगइन का चयन हटाएँ",
  "settings.plugins.import.empty":
    "इम्पोर्ट करने के लिए कोई प्लगइन नहीं मिला। बाहरी एजेंट की प्लगइन डायरेक्टरी जाँचें और फिर स्कैन करें।",
  "settings.plugins.import.expandSource": "प्लगइन दिखाएँ",
  "settings.plugins.import.failed": "विफल",
  "settings.plugins.import.finish": "हो गया",
  "settings.plugins.import.imported": "इम्पोर्ट किया गया",
  "settings.plugins.import.importing": "Quin में प्लगइन इम्पोर्ट हो रहे हैं...",
  "settings.plugins.import.itemCount": "{count} प्लगइन",
  "settings.plugins.import.mode.copy": "कॉपी",
  "settings.plugins.import.mode.copy.description":
    "प्लगइन की पूरी डायरेक्टरी Quin में कॉपी करें और उसे plugins.dirs में रजिस्टर करें। बाहरी एजेंट की डायरेक्टरी में बाद में किए गए बदलाव अपने आप सिंक नहीं होंगे।",
  "settings.plugins.import.mode.symlink": "सिमलिंक",
  "settings.plugins.import.mode.symlink.description":
    "बाहरी एजेंट की प्लगइन डायरेक्टरी का लिंक बनाएँ और उसे plugins.dirs में रजिस्टर करें। स्रोत में बाद में किए गए बदलाव Quin में भी दिखेंगे, लेकिन प्लगइन के काम करने के लिए स्रोत का पाथ उपलब्ध रहना ज़रूरी है।",
  "settings.plugins.import.modeHelp": "इम्पोर्ट मोड के बारे में सहायता",
  "settings.plugins.import.modeLabel": "इम्पोर्ट मोड",
  "settings.plugins.import.open": "बाहरी एजेंट से प्लगइन इम्पोर्ट करें",
  "settings.plugins.import.resultEmpty": "किसी प्लगइन का नतीजा नहीं मिला।",
  "settings.plugins.import.resultList": "प्लगइन इम्पोर्ट के नतीजे",
  "settings.plugins.import.scanning":
    "इम्पोर्ट किए जा सकने वाले प्लगइन स्कैन हो रहे हैं...",
  "settings.plugins.import.scope.global": "ग्लोबल",
  "settings.plugins.import.scope.project": "प्रोजेक्ट",
  "settings.plugins.import.scopeEmpty": "इस दायरे में कोई प्लगइन नहीं मिला।",
  "settings.plugins.import.scopeLabel": "दायरा",
  "settings.plugins.import.selectAll": "सभी चुनें",
  "settings.plugins.import.selectSource": "इस स्रोत के सभी प्लगइन चुनें",
  "settings.plugins.import.selectionCount": "{selected}/{total} चुने गए",
  "settings.plugins.import.skipReason.sameNameExists":
    "प्लगइन पहले से मौजूद है",
  "settings.plugins.import.skipReason.targetExists":
    "डायरेक्टरी पहले से मौजूद है",
  "settings.plugins.import.skipped": "छोड़ा गया",
  "settings.plugins.import.start": "चुने गए प्लगइन इम्पोर्ट करें",
  "settings.plugins.import.summary": "इम्पोर्ट करने के लिए {count} प्लगइन मिले",
  "settings.plugins.import.target.global": "ग्लोबल दायरे में इम्पोर्ट करें",
  "settings.plugins.import.target.project": "प्रोजेक्ट में इम्पोर्ट करें",
  "settings.plugins.import.targetLabel": "इम्पोर्ट का टारगेट",
  "settings.plugins.import.title": "बाहरी एजेंट के प्लगइन इम्पोर्ट करें",
  "settings.plugins.installed.title": "इंस्टॉल किए गए",
  "settings.plugins.installedMarketplace.title":
    "मार्केटप्लेस से इंस्टॉल किए गए प्लगइन",
  "settings.plugins.installedMarketplace.uninstall": "प्लगइन अनइंस्टॉल करें",
  "settings.plugins.list.updateAvailable": "अपडेट उपलब्ध है",
  "settings.plugins.list.versionChanged": "वर्शन बदला है",
  "settings.plugins.marketplace.allMarketplaces": "सभी मार्केटप्लेस",
  "settings.plugins.marketplace.back": "वापस",
  "settings.plugins.marketplace.catalogLoading": "प्लगइन लोड हो रहे हैं...",
  "settings.plugins.marketplace.claudeCodePlugins": "Claude Code प्लगइन",
  "settings.plugins.marketplace.componentsEmpty":
    "इस प्लगइन ने कोई कंपोनेंट घोषित नहीं किया है या घोषित कंपोनेंट पढ़े नहीं जा सके।",
  "settings.plugins.marketplace.componentsError":
    "कंपोनेंट की सूची लोड नहीं हो सकी। केवल उपलब्ध जानकारी दिखाई जा रही है।",
  "settings.plugins.marketplace.componentsLoading":
    "कंपोनेंट लोड हो रहे हैं...",
  "settings.plugins.marketplace.componentsRetry": "फिर कोशिश करें",
  "settings.plugins.marketplace.expandGroup": "{count} और दिखाएँ",
  "settings.plugins.marketplace.get": "प्राप्त करें",
  "settings.plugins.marketplace.groupCount": "{count} प्लगइन",
  "settings.plugins.marketplace.hiddenInstalledCount": "+{count} और",
  "settings.plugins.marketplace.installing": "इंस्टॉल हो रहा है...",
  "settings.plugins.marketplace.searchPlaceholder":
    "प्लगइन, स्किल और MCP खोजें...",
  "settings.plugins.marketplace.searchResults": "{count} मेल खाते प्लगइन",
  "settings.plugins.marketplace.sectionTitle": "प्लगइन ब्राउज़ करें",
  "settings.plugins.marketplace.showMore": "{count} और दिखाएँ",
  "settings.plugins.marketplace.sourceInfo.description":
    "सुनिश्चित करें कि इस वर्कस्पेस से GitHub ऐक्सेस किया जा सकता है। GitHub उपलब्ध न होने पर प्लगइन कैटलॉग और विवरण लोड करने या प्लगइन इंस्टॉल करने में समस्या आ सकती है।",
  "settings.plugins.marketplace.sourceInfo.label":
    "डिस्कवर के स्रोतों की जानकारी",
  "settings.plugins.marketplace.sourceInfo.title":
    "डिस्कवर में प्लगइन GitHub मार्केटप्लेस से आते हैं",
  "settings.plugins.marketplacePlugins.empty":
    "मार्केटप्लेस का कोई प्लगइन नहीं मिला",
  "settings.plugins.marketplacePlugins.install": "इंस्टॉल करें",
  "settings.plugins.marketplacePlugins.installed": "इंस्टॉल किया गया",
  "settings.plugins.marketplacePlugins.title": "मार्केटप्लेस के प्लगइन",
  "settings.plugins.marketplaces.add": "मार्केटप्लेस जोड़ें",
  "settings.plugins.marketplaces.chooseDirectory": "डायरेक्टरी चुनें",
  "settings.plugins.marketplaces.count": "{count} मार्केटप्लेस",
  "settings.plugins.marketplaces.dropHint":
    "फ़ाइल या फ़ोल्डर यहाँ खींचकर छोड़ें या कोई डायरेक्टरी चुनें।",
  "settings.plugins.marketplaces.empty": "कोई मार्केटप्लेस नहीं जोड़ा गया",
  "settings.plugins.marketplaces.official": "आधिकारिक",
  "settings.plugins.marketplaces.plugins": "{count} प्लगइन",
  "settings.plugins.marketplaces.refreshCatalogHint":
    "आधिकारिक कैटलॉग लोड करने के लिए रीफ़्रेश करें।",
  "settings.plugins.marketplaces.remove": "मार्केटप्लेस हटाएँ",
  "settings.plugins.marketplaces.source":
    "GitHub रिपॉज़िटरी, Git URL, फ़ाइल या डायरेक्टरी",
  "settings.plugins.marketplaces.title": "मार्केटप्लेस",
  "settings.plugins.marketplaces.update": "मार्केटप्लेस अपडेट करें",
  "settings.plugins.marketplaces.validate": "मार्केटप्लेस की वैधता जाँचें",
  "settings.plugins.noWorkspace":
    "प्लगइन प्रबंधित करने के लिए वर्कस्पेस खोलें।",
  "settings.plugins.quinOnly": "केवल Quin Work एजेंट के लिए",
  "settings.plugins.refresh": "रीफ़्रेश करें",
  "settings.plugins.refreshing": "रीफ़्रेश हो रहा है...",
  "settings.plugins.remoteContext": "मौजूदा रिमोट वर्कस्पेस: {target}",
  "settings.plugins.remoteSync.empty":
    "रिमोट सिंक के लिए कोई स्थानीय प्लगइन उपलब्ध नहीं।",
  "settings.plugins.remoteSync.existing": "रिमोट पर पहले से मौजूद",
  "settings.plugins.remoteSync.failed": "विफल",
  "settings.plugins.remoteSync.filteredEmpty":
    "सभी स्थानीय प्लगइन रिमोट होस्ट पर पहले से मौजूद हैं।",
  "settings.plugins.remoteSync.loading": "स्थानीय प्लगइन लोड हो रहे हैं...",
  "settings.plugins.remoteSync.logTooltip": "सिंक लॉग",
  "settings.plugins.remoteSync.noSelection":
    "कम से कम एक अनुपस्थित प्लगइन चुनें।",
  "settings.plugins.remoteSync.open": "प्लगइन सिंक करें",
  "settings.plugins.remoteSync.optionsSummary":
    "विकल्प: {syncable} का प्रयास होगा; {manual} के लिए रिमोट पर मैनुअल सेटअप चाहिए",
  "settings.plugins.remoteSync.queued": "कतार में",
  "settings.plugins.remoteSync.resultEmpty":
    "कोई प्लगइन सिंक परिणाम नहीं लौटा।",
  "settings.plugins.remoteSync.selectAll": "सभी चुनें",
  "settings.plugins.remoteSync.selectionCount": "{selected}/{total} चुने गए",
  "settings.plugins.remoteSync.showExisting": "मौजूद रिमोट प्लगइन दिखाएँ",
  "settings.plugins.remoteSync.skipped": "छोड़ा गया",
  "settings.plugins.remoteSync.start": "चुने गए सिंक करें",
  "settings.plugins.remoteSync.stop": "सिंक रोकें",
  "settings.plugins.remoteSync.stopped": "रोका गया",
  "settings.plugins.remoteSync.synced": "सिंक हुआ",
  "settings.plugins.remoteSync.syncing": "प्लगइन सिंक हो रहे हैं...",
  "settings.plugins.remoteSync.target": "लक्ष्य: {target}",
  "settings.plugins.remoteSync.title": "प्लगइन को रिमोट लक्ष्य पर सिंक करें",
  "settings.plugins.remoteSync.warningDescription":
    "सिंक किए गए प्लगइन रिमोट वातावरण में Skills, कमांड, Hooks और MCP सर्वर लोड या चला सकते हैं। Marketplace प्लगइन रिमोट लक्ष्य पर फिर से इंस्टॉल होते हैं और उनके marketplace स्रोत तक रिमोट पहुँच चाहिए।",
  "settings.plugins.remoteSync.warningTitle": "रिमोट निष्पादन अनुस्मारक",
  "settings.plugins.restorableBuiltins.title": "बिल्ट-इन प्लगइन बहाल करें",
  "settings.plugins.restore": "बहाल करें",
  "settings.plugins.scope.inheritedUser": "उपयोगकर्ता डिफ़ॉल्ट विरासत में",
  "settings.plugins.scope.restoreUserDefault":
    "यूज़र की डिफ़ॉल्ट सेटिंग बहाल करें",
  "settings.plugins.scope.restored":
    "{plugin} के लिए यूज़र की डिफ़ॉल्ट सेटिंग बहाल की गई",
  "settings.plugins.scope.userDefault": "उपयोगकर्ता डिफ़ॉल्ट",
  "settings.plugins.scope.workspaceHint":
    "यहाँ किए गए बदलाव केवल इस वर्कस्पेस पर लागू होते हैं और यूज़र की डिफ़ॉल्ट सेटिंग को ओवरराइड करते हैं।",
  "settings.plugins.scope.workspaceOverride": "कार्यक्षेत्र ओवरराइड",
  "settings.plugins.searchPlaceholder": "प्लगइन खोजें...",
  "settings.plugins.source.builtin": "बिल्ट-इन",
  "settings.plugins.source.fromMarketplace": "{marketplace} से",
  "settings.plugins.store.back": "वापस",
  "settings.plugins.store.category.developerTools": "डेवलपर टूल",
  "settings.plugins.store.category.finance": "वित्त",
  "settings.plugins.store.category.legal": "कानूनी",
  "settings.plugins.store.category.other": "अन्य",
  "settings.plugins.store.category.productivity": "उत्पादकता",
  "settings.plugins.store.category.template": "टेम्पलेट",
  "settings.plugins.store.category.utilities": "यूटिलिटी",
  "settings.plugins.store.communityEmpty": "अभी समुदाय का कोई प्लगइन नहीं है",
  "settings.plugins.store.create": "बनाएँ",
  "settings.plugins.store.featured": "चुनिंदा",
  "settings.plugins.store.info.category": "श्रेणी",
  "settings.plugins.store.info.developer": "डेवलपर",
  "settings.plugins.store.info.privacyPolicy": "गोपनीयता नीति",
  "settings.plugins.store.info.termsOfService": "सेवा की शर्तें",
  "settings.plugins.store.info.title": "जानकारी",
  "settings.plugins.store.info.version": "वर्शन",
  "settings.plugins.store.info.website": "वेबसाइट",
  "settings.plugins.store.install": "इंस्टॉल करें",
  "settings.plugins.store.installedStrip": "इंस्टॉल किए गए",
  "settings.plugins.store.manageInstalled": "प्लगइन प्रबंधित करें",
  "settings.plugins.store.menu.disable": "बंद करें",
  "settings.plugins.store.menu.enable": "चालू करें",
  "settings.plugins.store.menu.label": "अन्य कार्रवाइयाँ",
  "settings.plugins.store.menu.resetConfig": "यूज़र का कॉन्फ़िगरेशन बहाल करें",
  "settings.plugins.store.paidPlanBadge": "Coding Plan",
  "settings.plugins.store.personalEmpty":
    "अभी व्यक्तिगत स्रोतों से कोई प्लगइन उपलब्ध नहीं है। मार्केटप्लेस स्रोत जोड़ने के लिए ‘बनाएँ’ चुनें।",
  "settings.plugins.store.requiresPaidPlan":
    "यह प्लगइन Coding Plan के साथ बेहतर काम करता है",
  "settings.plugins.store.searchEmpty":
    "आपकी खोज से मेल खाता कोई प्लगइन नहीं मिला",
  "settings.plugins.store.searchPlaceholder": "प्लगइन खोजें",
  "settings.plugins.store.searchResults": "खोज के नतीजे ({count})",
  "settings.plugins.store.section.agents": "सबएजेंट",
  "settings.plugins.store.section.commands": "कमांड",
  "settings.plugins.store.section.hooks": "हुक",
  "settings.plugins.store.section.mcp": "MCP सर्वर",
  "settings.plugins.store.section.skills": "स्किल",
  "settings.plugins.store.segment.community": "समुदाय",
  "settings.plugins.store.segment.personal": "व्यक्तिगत",
  "settings.plugins.store.segment.public": "सार्वजनिक",
  "settings.plugins.store.showLess": "कम दिखाएँ",
  "settings.plugins.store.sourceMissing":
    "मार्केटप्लेस का स्रोत उपलब्ध नहीं है। आप अभी भी प्लगइन का उपयोग कर सकते हैं, लेकिन इसके अपडेट उपलब्ध नहीं हैं।",
  "settings.plugins.store.sources.empty":
    "अभी कोई मार्केटप्लेस स्रोत रजिस्टर नहीं है",
  "settings.plugins.store.sources.lastUpdated": "आखिरी अपडेट: {time}",
  "settings.plugins.store.sources.pluginCount": "{count} प्लगइन",
  "settings.plugins.store.sources.refreshFailed": "रीफ़्रेश विफल हुआ: {time}",
  "settings.plugins.store.sources.remove": "यह मार्केटप्लेस हटाएँ",
  "settings.plugins.store.sources.title": "मार्केटप्लेस स्रोत",
  "settings.plugins.store.sources.update": "इस मार्केटप्लेस को रीफ़्रेश करें",
  "settings.plugins.store.subtitle":
    "प्लगइन से मिलने वाले skills, कमांड और MCP सर्वर से Quin Work बढ़ाएँ",
  "settings.plugins.store.tryNow": "अभी आज़माएँ",
  "settings.plugins.store.ui.capability":
    "साइड पैनल में खुलने वाले इंटरैक्टिव इंटरफ़ेस उपलब्ध कराता है।",
  "settings.plugins.store.ui.chooseSurface": "प्लगइन इंटरफ़ेस चुनें",
  "settings.plugins.store.ui.needsSession":
    "इस प्लगइन को मौजूदा प्रोजेक्ट के किसी उपलब्ध सेशन में खोलें।",
  "settings.plugins.store.ui.open": "खोलें",
  "settings.plugins.store.ui.preview": "प्रीव्यू बड़ा करें",
  "settings.plugins.store.ui.title": "ऐप प्लगइन",
  "settings.plugins.store.ui.unavailable":
    "इस प्रोजेक्ट में कोई प्लगइन UI उपलब्ध नहीं है। जाँचें कि प्लगइन चालू है या नहीं।",
  "settings.plugins.store.ui.unsupported":
    "प्लगइन UI केवल लोकल डेस्कटॉप प्रोजेक्ट में उपलब्ध है।",
  "settings.plugins.store.viewMore": "{names} और {count} अन्य देखें",
  "settings.plugins.store.viewMoreFew": "{names} देखें",
  "settings.plugins.tab.installed": "इंस्टॉल किए गए",
  "settings.plugins.tab.marketplace": "डिस्कवर",
  "settings.plugins.title": "प्लगइन",
  "settings.plugins.toggle.disable": "{plugin} बंद करें",
  "settings.plugins.toggle.disabled": "{plugin} बंद किया गया",
  "settings.plugins.toggle.enable": "{plugin} चालू करें",
  "settings.plugins.toggle.enabled": "{plugin} चालू किया गया",
  "settings.plugins.toggle.failed":
    "{plugin} अपडेट नहीं हो सका। फिर कोशिश करें।",
  "settings.plugins.toggle.pending": "{plugin} अपडेट हो रहा है...",
  "settings.plugins.toggle.workspaceDisabled":
    "इस वर्कस्पेस में {plugin} बंद किया गया (यूज़र की डिफ़ॉल्ट सेटिंग ओवरराइड की गई)",
  "settings.plugins.toggle.workspaceEnabled":
    "इस वर्कस्पेस में {plugin} चालू किया गया (यूज़र की डिफ़ॉल्ट सेटिंग ओवरराइड की गई)",
  "settings.plugins.uninstall.confirm": "अनइंस्टॉल करें",
  "settings.plugins.uninstall.confirmDescription":
    "इससे प्लगइन की कैश की गई फ़ाइलें, उसकी डेटा डायरेक्टरी और कोई भी सहेजा गया कॉन्फ़िगरेशन हट जाएगा। यह कार्रवाई वापस नहीं ली जा सकती।",
  "settings.plugins.uninstall.confirmTitle": "{name} अनइंस्टॉल करें?",
  "settings.plugins.workspaceTrust.changed":
    "{plugin} की घोषणाएँ बदल गई हैं। उनकी समीक्षा करें और प्लगइन पर दोबारा भरोसा करें।",
  "settings.plugins.workspaceTrust.changedCount": "{count} बदले",
  "settings.plugins.workspaceTrust.failed":
    "{plugin} को भरोसेमंद के रूप में चिह्नित नहीं किया जा सका",
  "settings.plugins.workspaceTrust.inventory":
    "प्रोजेक्ट कॉन्फ़िगरेशन के {count} प्लगइन विश्वास की प्रतीक्षा में हैं",
  "settings.plugins.workspaceTrust.partialFailed":
    "{failed} पर भरोसा नहीं किया जा सका",
  "settings.plugins.workspaceTrust.pending": "भरोसे की पुष्टि बाकी है",
  "settings.plugins.workspaceTrust.pendingHint":
    "यह प्लगइन प्रोजेक्ट के कॉन्फ़िगरेशन से आता है और आपके भरोसा करने पर ही लोड होगा। इसके बाद नए सेशन में इसके हुक, MCP सर्वर, स्किल, कमांड और एजेंट चलेंगे।",
  "settings.plugins.workspaceTrust.pendingReason":
    "प्रोजेक्ट प्लगइन, अभी भरोसेमंद नहीं",
  "settings.plugins.workspaceTrust.pendingRemote": "डेस्कटॉप पर भरोसा करें",
  "settings.plugins.workspaceTrust.remoteReadOnly":
    "प्रोजेक्ट प्लगइन का भरोसा केवल डेस्कटॉप पर तय हो सकता है",
  "settings.plugins.workspaceTrust.revoke": "भरोसा वापस लें",
  "settings.plugins.workspaceTrust.revokeConfirmDescription":
    "यह प्लगइन नए सत्रों में लोड नहीं होगा, और इसके hooks, MCP सर्वर, skills, कमांड और एजेंट चलना बंद कर देंगे। आप बाद में फिर भरोसा कर सकते हैं।",
  "settings.plugins.workspaceTrust.revokeConfirmTitle":
    "{plugin} का भरोसा वापस लें?",
  "settings.plugins.workspaceTrust.revoked":
    "{plugin} का भरोसा वापस लिया गया। यह नए सत्रों में लोड होना बंद कर देगा।",
  "settings.plugins.workspaceTrust.trust": "भरोसा करें",
  "settings.plugins.workspaceTrust.trustAll": "सभी पर भरोसा करें",
  "settings.plugins.workspaceTrust.trustAllDone":
    "{count} प्लगइन पर भरोसा किया गया। वे नए सत्रों में लोड होंगे।",
  "settings.plugins.workspaceTrust.trusted":
    "{plugin} को भरोसेमंद माना गया। यह नए सेशन में लोड होगा।",
  "settings.previewBadge.active": "सक्रिय",
  "settings.previewBadge.dark": "डार्क",
  "settings.previewBadge.light": "लाइट",
  "settings.previewDark": "डार्क प्रीव्यू",
  "settings.previewDescription":
    "लाइट और डार्क कोड थीम का प्रीव्यू एक साथ देखें। मौजूदा इंटरफ़ेस में इस्तेमाल हो रही थीम पर “सक्रिय” का निशान है।",
  "settings.previewLight": "लाइट प्रीव्यू",
  "settings.previewSectionTitle": "कोड प्रीव्यू",
  "settings.privacy.blockedCount": "{count} अवरुद्ध",
  "settings.privacy.clear": "साफ़ करें",
  "settings.privacy.column.count": "अनुरोध",
  "settings.privacy.column.host": "होस्ट",
  "settings.privacy.column.last": "अंतिम",
  "settings.privacy.column.reason": "कारण",
  "settings.privacy.description":
    "इस मशीन ने जो अनुरोध भेजे। केवल लक्ष्य होस्ट दर्ज होता है — पथ, क्वेरी पैरामीटर, हेडर और पेलोड नहीं।",
  "settings.privacy.empty": "अभी कुछ दर्ज नहीं हुआ।",
  "settings.privacy.failed": "इग्रेस रिकॉर्ड पढ़े नहीं जा सके।",
  "settings.privacy.reason.allowlisted": "अनुमत सूची में",
  "settings.privacy.reason.loopback": "लूपबैक",
  "settings.privacy.reason.offline_blocked": "ऑफ़लाइन मोड ने अवरुद्ध किया",
  "settings.privacy.reason.unrestricted": "अप्रतिबंधित",
  "settings.privacy.refresh": "रीफ़्रेश करें",
  "settings.privacy.retention":
    "केवल अंतिम 200 प्रविष्टियाँ मेमोरी में रखता है: कभी डिस्क पर नहीं लिखी जातीं, कभी टेलीमेट्री के रूप में नहीं भेजी जातीं।",
  "settings.privacy.summary": "{total} अनुरोध, {blocked} अवरुद्ध।",
  "settings.privacy.title": "गोपनीयता",
  "settings.privacy.unavailable":
    "यह कनेक्शन इग्रेस रिकॉर्ड नहीं देता (केवल स्थानीय Host इन्हें दर्ज करता है)।",
  "settings.quinInteractionBehavior": "इंटरैक्शन व्यवहार",
  "settings.quinInteractionBehavior.option.guide": "मार्गदर्शन",
  "settings.quinInteractionBehavior.option.queue": "कतार",
  "settings.quinInteractionBehaviorDescription":
    "जब Quin Work चल रहा हो, अनुवर्ती क्रियाएँ कतार में जोड़ें या उन्हें अगली टूल कॉल के बाद चलाने के लिए मार्गदर्शित करें।",
  "settings.receivePreviewUpdates": "प्रीव्यू अपडेट जल्दी पाएँ",
  "settings.receivePreviewUpdatesDescription":
    "चालू होने पर आपको नए फ़ीचर और सुधार सबसे पहले मिलेंगे। बंद होने पर आपको नियमित रिलीज़ शेड्यूल के अनुसार अपडेट मिलेंगे।",
  "settings.remoteDevicesDescription":
    "अपने सर्वर, WSL डिस्ट्रिब्यूशन और Docker कंटेनर प्रबंधित करें।",
  "settings.remoteDevicesTitle": "रिमोट डिवाइस",
  "settings.remoteSync.open": "सिंक करें",
  "settings.remoteSync.preflightFailed":
    "रिमोट लक्ष्य लिखने योग्य नहीं है: {path}. {error}",
  "settings.remoteSync.preflightTimeout":
    "रिमोट लेखन जाँच {seconds} सेकंड में समाप्त हो गई। रिमोट कनेक्शन जाँचें और पुनः प्रयास करें।",
  "settings.remoteSync.preflighting": "रिमोट लेखन पहुँच जाँची जा रही है...",
  "settings.replyLanguage": "जवाब की भाषा",
  "settings.replyLanguageDescription":
    "एजेंट इस भाषा में जवाब देगा। बातचीत की भाषा अपनाने के लिए खाली छोड़ें।",
  "settings.replyLanguageLocalOnly":
    "जवाब की भाषा केवल लोकल डेस्कटॉप पर सेट की जा सकती है। डेस्कटॉप ऐप में सेटिंग्स → व्यवहार और टूल खोलें।",
  "settings.replyLanguagePlaceholder": "उदाहरण: English, 简体中文, 日本語",
  "settings.replyLanguageSaveError": "जवाब की भाषा सहेजी नहीं जा सकी",
  "settings.resourceActions.export": "एक्सपोर्ट करें",
  "settings.resourceActions.import": "इम्पोर्ट करें",
  "settings.resourceActions.more": "अन्य कार्रवाइयाँ",
  "settings.resourceFilter.all": "सभी",
  "settings.resourceFilter.disabled": "अक्षम",
  "settings.resourceFilter.enabled": "सक्षम",
  "settings.resourceFilter.label": "स्थिति के अनुसार फ़िल्टर",
  "settings.resourceGroup.item.one": "{count} आइटम",
  "settings.resourceGroup.item.other": "{count} आइटम",
  "settings.scope.default": "डिफ़ॉल्ट",
  "settings.scope.label": "दायरा",
  "settings.scope.user": "यूज़र",
  "settings.scope.workspace": "वर्कस्पेस",
  "settings.search.clear": "खोज साफ़ करें",
  "settings.search.results": "खोज के नतीजे",
  "settings.search.section": "सेटिंग अनुभाग",
  "settings.searchNoResults": "कोई मेल खाती सेटिंग नहीं",
  "settings.searchPlaceholder": "सेटिंग खोजें",
  "settings.selfHostedEntitlement.baseUrl.description":
    "टीम प्रबंधन और स्व-होस्टेड साइन-इन दोनों यहीं से इंस्टेंस से जुड़ते हैं। कोई स्व-होस्टेड सेवा जुड़ी न हो तो खाली छोड़ें।",
  "settings.selfHostedEntitlement.baseUrl.label": "स्व-होस्टेड सेवा URL",
  "settings.selfHostedEntitlement.configured":
    "इस इंस्टेंस से जुड़ा है; क्रेडेंशियल सहेजा गया है।",
  "settings.selfHostedEntitlement.connect.action": "कनेक्ट करें",
  "settings.selfHostedEntitlement.connect.description":
    "ब्राउज़र में अपने स्व-होस्टेड इंस्टेंस में साइन इन करें; लौटने पर पता और क्रेडेंशियल यहाँ लिखे जाते हैं। टोकन कॉपी-पेस्ट नहीं करना पड़ता।",
  "settings.selfHostedEntitlement.connect.failed":
    "कनेक्ट नहीं हो सका: {reason}",
  "settings.selfHostedEntitlement.connect.label": "इंस्टेंस कनेक्ट करें",
  "settings.selfHostedEntitlement.connect.needsBaseUrl":
    "पहले स्व-होस्टेड पता भरें, फिर कनेक्ट करें।",
  "settings.selfHostedEntitlement.connect.success":
    "जुड़ गया: इस इंस्टेंस का क्रेडेंशियल सहेज लिया गया है।",
  "settings.selfHostedEntitlement.connect.waiting":
    "ब्राउज़र खुला है — वहाँ साइन-इन पूरा करें।",
  "settings.selfHostedEntitlement.save": "सहेजें",
  "settings.selfHostedEntitlement.status.label": "वर्तमान स्थिति",
  "settings.selfHostedEntitlement.title": "स्व-होस्टेड इंस्टेंस",
  "settings.selfHostedEntitlement.token.description":
    "लूपबैक परिनियोजन के लिए वैकल्पिक; अन्यथा अपने स्व-होस्टेड इंस्टेंस द्वारा जारी टोकन उपयोग करें।",
  "settings.selfHostedEntitlement.token.label": "एक्सेस टोकन",
  "settings.selfHostedEntitlement.unconfigured":
    "अभी कोई स्व-होस्टेड सेवा नहीं: URL सेट करें और सहेजें ताकि टीम अनुभाग इंस्टेंस पढ़ सके।",
  "settings.shortcuts.addAria": '"{command}" के लिए शॉर्टकट जोड़ें',
  "settings.shortcuts.clearAria": '"{command}" का शॉर्टकट हटाएँ',
  "settings.shortcuts.clearConflict":
    '"{command}" पहले से डिफ़ॉल्ट कुंजी का उपयोग करती है। इसे बहाल करने से टकराव होगा। पहले उस कमांड का शॉर्टकट बदलें',
  "settings.shortcuts.columnHeaderActions": "कार्रवाइयाँ",
  "settings.shortcuts.columnHeaderBinding": "कुंजी संयोजन",
  "settings.shortcuts.columnHeaderCommand": "कमांड",
  "settings.shortcuts.columnHeaderScope": "दायरा",
  "settings.shortcuts.command.closeActiveContext":
    "मौजूदा कॉन्टेक्स्ट बंद करें",
  "settings.shortcuts.command.composerInsertNewline":
    "संदेश बॉक्स में नई पंक्ति डालें",
  "settings.shortcuts.command.composerSend": "संदेश भेजें",
  "settings.shortcuts.command.cycleSessionMode": "अगले सेशन मोड पर जाएँ",
  "settings.shortcuts.command.cycleThoughtLevel": "सोचने के अगले स्तर पर जाएँ",
  "settings.shortcuts.command.findInTask": "टास्क में खोजें",
  "settings.shortcuts.command.navigateBack": "पीछे जाएँ",
  "settings.shortcuts.command.navigateForward": "आगे जाएँ",
  "settings.shortcuts.command.newTask": "नया टास्क",
  "settings.shortcuts.command.nextConversation": "अगला टास्क",
  "settings.shortcuts.command.openCommandCenter": "कमांड सेंटर खोलें",
  "settings.shortcuts.command.openModelMenu": "मॉडल मेन्यू खोलें",
  "settings.shortcuts.command.openOnboarding": "शुरुआती गाइड दिखाएँ या छिपाएँ",
  "settings.shortcuts.command.openLauncher": "दिखाएँ / डिक्टेशन के लिए दबाए रखें",
  "settings.shortcuts.command.voiceDictationToggle": "डिक्टेशन शॉर्टकट टॉगल करें",
  "settings.shortcuts.command.openSettings": "सेटिंग्स खोलें",
  "settings.shortcuts.command.openWorkspace": "वर्कस्पेस खोलें",
  "settings.shortcuts.command.previousConversation": "पिछला टास्क",
  "settings.shortcuts.command.resetZoom": "ज़ूम रीसेट करें",
  "settings.shortcuts.command.switchTheme":
    "लाइट और डार्क थीम के बीच स्विच करें",
  "settings.shortcuts.command.toggleFullScreen": "पूर्ण स्क्रीन टॉगल करें",
  "settings.shortcuts.command.toggleInterfaceMode":
    "कोडिंग और ऑफ़िस मोड के बीच स्विच करें",
  "settings.shortcuts.command.toggleSidePane": "साइड पैनल दिखाएँ या छिपाएँ",
  "settings.shortcuts.command.toggleSidePaneFullView":
    "पूर्ण दृश्य खोलें या उससे बाहर निकलें",
  "settings.shortcuts.command.toggleSidebar": "साइडबार दिखाएँ या छिपाएँ",
  "settings.shortcuts.command.toggleTerminal": "टर्मिनल दिखाएँ या छिपाएँ",
  "settings.shortcuts.command.zoomIn": "ज़ूम इन करें",
  "settings.shortcuts.command.zoomOut": "ज़ूम आउट करें",
  "settings.shortcuts.conflictOccupied":
    '"{command}" पहले से इस संयोजन का उपयोग करती है',
  "settings.shortcuts.conflictReserved":
    "यह कुंजी संयोजन सिस्टम के लिए आरक्षित है",
  "settings.shortcuts.desktopOnly": "केवल डेस्कटॉप पर",
  "settings.shortcuts.duplicateBinding":
    "यह संयोजन पहले से इस कमांड को असाइन किया गया है",
  "settings.shortcuts.invalidKey": "यह कुंजी समर्थित नहीं है",
  "settings.shortcuts.invalidNoModifier":
    "कम से कम एक मॉडिफ़ायर कुंजी ज़रूरी है (Ctrl / Cmd / Alt)",
  "settings.shortcuts.keySearchAria": "कुंजी संयोजन से खोजें",
  "settings.shortcuts.keySearchClearAria": "कुंजी संयोजन की खोज साफ़ करें",
  "settings.shortcuts.keySearchEmpty": "{keys} से कोई कमांड जुड़ी नहीं है",
  "settings.shortcuts.keySearchPlaceholder": "खोजने के लिए कुंजी संयोजन दबाएँ…",
  "settings.shortcuts.notSet": "असाइन नहीं किया गया",
  "settings.shortcuts.rebindAria": '"{command}" का शॉर्टकट बदलें',
  "settings.shortcuts.recording": "नया कुंजी संयोजन दबाएँ…",
  "settings.shortcuts.recordingHint":
    "रद्द करने के लिए Esc · रीसेट करने के लिए Backspace · टकराव होने पर नया कुंजी संयोजन दबाएँ",
  "settings.shortcuts.removeBindingAria": '"{command}" से यह शॉर्टकट हटाएँ',
  "settings.shortcuts.resetAll": "सभी को डिफ़ॉल्ट पर रीसेट करें",
  "settings.shortcuts.resetAllConfirmDescription":
    "इससे शॉर्टकट में किए गए सभी कस्टम बदलाव हट जाएँगे और हर कमांड का डिफ़ॉल्ट शॉर्टकट बहाल हो जाएगा।",
  "settings.shortcuts.resetAllConfirmTitle":
    "सभी शॉर्टकट डिफ़ॉल्ट पर रीसेट करें?",
  "settings.shortcuts.scopeComposer": "संदेश बॉक्स",
  "settings.shortcuts.scopeGlobal": "ग्लोबल",
  "settings.shortcuts.searchEmpty": "कोई मेल खाती कमांड नहीं मिली",
  "settings.shortcuts.searchPlaceholder": "शॉर्टकट खोजें",
  "settings.shortcuts.stealConfirm":
    "फिर भी असाइन करें (मौजूदा कमांड से यह शॉर्टकट हट जाएगा)",
  "settings.shortcuts.title": "कीबोर्ड शॉर्टकट",
  "settings.showLineNumbers": "लाइन नंबर दिखाएँ",
  "settings.showLineNumbersDescription":
    "कोड और डिफ़ व्यू में लाइन नंबर दिखाएँ।",
  "settings.sidebar.group.agentCapabilities": "एजेंट की क्षमताएँ",
  "settings.sidebar.group.basics": "बुनियादी सेटिंग्स",
  "settings.sidebar.group.dataAndStats": "डेटा और आँकड़े",
  "settings.skills.agent.common": "साझा",
  "settings.skills.agent.glm": "Quin Agent",
  "settings.skills.agent.unknown": "अज्ञात स्रोत",
  "settings.skills.copiedToCommon": "स्किल साझा फ़ोल्डर में कॉपी हो गई।",
  "settings.skills.copyFailed": "स्किल कॉपी नहीं हो सकी।",
  "settings.skills.copyToCommon": "साझा फ़ोल्डर में कॉपी करें",
  "settings.skills.create.open": "नई स्किल",
  "settings.skills.create.taskCreateFailed":
    "चुने गए एजेंट के लिए नया टास्क नहीं बनाया जा सका। जाँचें कि एजेंट उपलब्ध है और फिर कोशिश करें।",
  "settings.skills.delete.description":
    "“{name}” हटाएँ? स्किल का फ़ोल्डर डिस्क से हट जाएगा। इस कार्रवाई को वापस नहीं लिया जा सकता।",
  "settings.skills.delete.title": "स्किल हटाएँ",
  "settings.skills.description":
    "वर्कस्पेस और यूज़र की स्किल प्रबंधित करें। चालू की गई स्किल का चैट में $skill-name से उल्लेख किया जा सकता है।",
  "settings.skills.detail.description": "विवरण",
  "settings.skills.detail.disabled": "अक्षम",
  "settings.skills.detail.enabled": "सक्षम",
  "settings.skills.detail.openPath": "खोलें",
  "settings.skills.detail.ownerId": "मालिक की ID",
  "settings.skills.detail.path": "फ़ाइल पाथ",
  "settings.skills.detail.publishedAt": "प्रकाशन का समय",
  "settings.skills.detail.scope": "दायरा",
  "settings.skills.detail.slug": "स्लग",
  "settings.skills.detail.status": "स्थिति",
  "settings.skills.detail.version": "वर्शन",
  "settings.skills.diagnostics.code.skill_description_too_long":
    "`description` में 1024 से ज़्यादा वर्ण हैं",
  "settings.skills.diagnostics.code.skill_duplicate_name":
    "स्किल का डुप्लिकेट नाम अनदेखा किया गया",
  "settings.skills.diagnostics.code.skill_invalid_frontmatter":
    "फ़्रंटमैटर का फ़ॉर्मैट अमान्य है",
  "settings.skills.diagnostics.code.skill_invalid_name":
    "`name` में केवल छोटे अक्षर, अंक और हाइफ़न इस्तेमाल करें",
  "settings.skills.diagnostics.code.skill_missing_description":
    "फ़्रंटमैटर में `description` फ़ील्ड मौजूद नहीं है",
  "settings.skills.diagnostics.code.skill_missing_frontmatter":
    "YAML फ़्रंटमैटर मौजूद नहीं है",
  "settings.skills.diagnostics.code.skill_missing_name":
    "फ़्रंटमैटर में `name` फ़ील्ड मौजूद नहीं है",
  "settings.skills.diagnostics.code.skill_not_found": "स्किल नहीं मिली",
  "settings.skills.diagnostics.code.skill_read_failed":
    "SKILL.md को पढ़ा नहीं जा सका",
  "settings.skills.diagnostics.code.skill_root_not_found":
    "स्किल की रूट डायरेक्टरी नहीं मिली",
  "settings.skills.diagnostics.code.skill_scan_failed":
    "स्किल डायरेक्टरी स्कैन नहीं हो सकी",
  "settings.skills.diagnostics.code.skill_too_large":
    "SKILL.md बहुत बड़ी है। इसकी सामग्री काट दी गई है",
  "settings.skills.diagnostics.code.skill_unknown_frontmatter":
    "फ़्रंटमैटर की कुंजी पहचानी नहीं गई",
  "settings.skills.diagnostics.collapse": "जाँच का विवरण छिपाएँ",
  "settings.skills.diagnostics.expand": "जाँच का विवरण दिखाएँ",
  "settings.skills.diagnostics.summary":
    "स्किल जाँच: {errorCount} त्रुटियाँ, {warningCount} चेतावनियाँ",
  "settings.skills.empty": "कोई स्किल नहीं मिली",
  "settings.skills.filter.all": "सभी",
  "settings.skills.filter.enabled.label": "स्थिति के अनुसार फ़िल्टर",
  "settings.skills.filter.label": "स्रोत के अनुसार फ़िल्टर",
  "settings.skills.footerSummary": "{total} स्किल · {enabled} सक्षम",
  "settings.skills.group.local": "वर्कस्पेस और व्यक्तिगत स्किल",
  "settings.skills.group.plugin": "प्लगइन स्किल",
  "settings.skills.import.action": "इम्पोर्ट करें",
  "settings.skills.import.clearAll": "सभी का चयन हटाएँ",
  "settings.skills.import.collapseSource": "स्किल छिपाएँ",
  "settings.skills.import.completeDescription":
    "स्किल की सूची रीफ़्रेश हो गई है। एक ही नाम वाली मौजूदा स्किल बरकरार हैं।",
  "settings.skills.import.description":
    "Claude Code, Codex CLI और OpenCode में दोबारा इस्तेमाल की जा सकने वाली स्किल स्कैन करें। केवल वही स्किल इम्पोर्ट होंगी जो पहले से मौजूद नहीं हैं।",
  "settings.skills.import.deselectSource": "इस स्रोत की सभी स्किल का चयन हटाएँ",
  "settings.skills.import.empty":
    "इम्पोर्ट करने के लिए कोई स्किल नहीं मिली। बाहरी एजेंटों की स्किल डायरेक्टरी जाँचें और फिर स्कैन करें।",
  "settings.skills.import.expandSource": "स्किल दिखाएँ",
  "settings.skills.import.failed": "विफल",
  "settings.skills.import.finish": "हो गया",
  "settings.skills.import.importable": "इम्पोर्ट के लिए उपलब्ध",
  "settings.skills.import.imported": "इम्पोर्ट हुई",
  "settings.skills.import.importing": "Quin में स्किल इम्पोर्ट की जा रही हैं",
  "settings.skills.import.itemCount": "{count} स्किल",
  "settings.skills.import.mode.copy": "कॉपी",
  "settings.skills.import.mode.copy.description":
    "स्किल की पूरी डायरेक्टरी Quin में कॉपी करें। बाद में बाहरी एजेंट की डायरेक्टरी में किए गए बदलाव अपने आप सिंक नहीं होंगे।",
  "settings.skills.import.mode.symlink": "सिमलिंक",
  "settings.skills.import.mode.symlink.description":
    "बाहरी एजेंट की स्किल डायरेक्टरी का लिंक बनाएँ। स्रोत में बाद में किए गए बदलाव Quin में भी दिखेंगे। स्किल के काम करने के लिए स्रोत का पाथ उपलब्ध रहना चाहिए।",
  "settings.skills.import.modeHelp": "इम्पोर्ट मोड की सहायता",
  "settings.skills.import.modeLabel": "इम्पोर्ट मोड",
  "settings.skills.import.open": "बाहरी एजेंटों से स्किल इम्पोर्ट करें",
  "settings.skills.import.resultEmpty":
    "स्किल इम्पोर्ट का कोई नतीजा नहीं मिला।",
  "settings.skills.import.resultList": "स्किल इम्पोर्ट के नतीजे",
  "settings.skills.import.scanning":
    "इम्पोर्ट की जा सकने वाली स्किल स्कैन की जा रही हैं...",
  "settings.skills.import.scope.global": "ग्लोबल",
  "settings.skills.import.scope.project": "प्रोजेक्ट",
  "settings.skills.import.scopeEmpty": "इस दायरे में कोई स्किल नहीं मिली।",
  "settings.skills.import.scopeLabel": "दायरा",
  "settings.skills.import.selectAll": "सभी चुनें",
  "settings.skills.import.selectSource": "इस स्रोत की सभी स्किल चुनें",
  "settings.skills.import.selectionCount": "{selected}/{total} चयनित",
  "settings.skills.import.skillCount": "{count} स्किल",
  "settings.skills.import.skillDetailsEmpty":
    "स्किल का विवरण उपलब्ध नहीं है। ऐप की सेवाएँ रीफ़्रेश होने के बाद फिर स्कैन करें।",
  "settings.skills.import.skipReason.sameNameExists": "नाम पहले से मौजूद है",
  "settings.skills.import.skipReason.targetExists":
    "डायरेक्टरी पहले से मौजूद है",
  "settings.skills.import.skipped": "छोड़ी गई",
  "settings.skills.import.start": "चुनी गई स्किल इम्पोर्ट करें",
  "settings.skills.import.summary": "इम्पोर्ट करने के लिए {count} स्किल मिलीं",
  "settings.skills.import.target.global": "ग्लोबल दायरे में इम्पोर्ट करें",
  "settings.skills.import.target.project": "प्रोजेक्ट में इम्पोर्ट करें",
  "settings.skills.import.targetLabel": "इम्पोर्ट का टारगेट",
  "settings.skills.import.title": "बाहरी एजेंटों की स्किल इम्पोर्ट करें",
  "settings.skills.noDescription": "कोई विवरण नहीं",
  "settings.skills.refresh": "रीफ़्रेश करें",
  "settings.skills.refreshing": "रीफ़्रेश हो रहा है...",
  "settings.skills.remoteContext": "मौजूदा रिमोट वर्कस्पेस: {target}",
  "settings.skills.remoteSync.clearAll": "सभी साफ़ करें",
  "settings.skills.remoteSync.collapseDescription": "कम दिखाएँ",
  "settings.skills.remoteSync.complete": "स्किल सिंक पूरा हुआ।",
  "settings.skills.remoteSync.empty": "कोई स्थानीय उपयोगकर्ता स्किल नहीं मिली।",
  "settings.skills.remoteSync.existing": "रिमोट पर पहले से मौजूद",
  "settings.skills.remoteSync.expandDescription": "अधिक दिखाएँ",
  "settings.skills.remoteSync.failed": "विफल",
  "settings.skills.remoteSync.filteredEmpty":
    'केवल वही Skills उपलब्ध हैं जो रिमोट पर पहले से मौजूद हैं। "मौजूद रिमोट skills दिखाएँ" चालू करें।',
  "settings.skills.remoteSync.loading": "स्थानीय Skills लोड हो रही हैं...",
  "settings.skills.remoteSync.noSelection":
    "कम से कम एक अनुपस्थित skill चुनें।",
  "settings.skills.remoteSync.open": "स्किल सिंक करें",
  "settings.skills.remoteSync.selectAll": "सभी चुनें",
  "settings.skills.remoteSync.selectionCount": "{selected}/{total} चुनी गईं",
  "settings.skills.remoteSync.showExisting": "मौजूद रिमोट skills दिखाएँ",
  "settings.skills.remoteSync.sizeLimit.archive":
    "सिंक विफल: बना सिंक आर्काइव लगभग {actualSize} है, जो प्रति-सिंक सीमा {maxSize} से अधिक है। कुछ Skills अचयनित करें और पुनः प्रयास करें। रिमोट होस्ट पर कुछ नहीं लिखा गया।",
  "settings.skills.remoteSync.sizeLimit.extractedContent":
    "सिंक विफल: निकाली गई Skill सामग्री लगभग {actualSize} है, जो रिमोट सीमा {maxSize} से अधिक है। कुछ Skills अचयनित करें और पुनः प्रयास करें।",
  "settings.skills.remoteSync.sizeLimit.selectedContent":
    "सिंक विफल: चुनी गई Skills में लगभग {actualSize} सामग्री है, जो प्रति-सिंक सीमा {maxSize} से अधिक है। कुछ Skills अचयनित करें और पुनः प्रयास करें। रिमोट होस्ट पर कुछ नहीं लिखा गया।",
  "settings.skills.remoteSync.skipped": "छोड़ा गया",
  "settings.skills.remoteSync.start": "चुनी गई सिंक करें",
  "settings.skills.remoteSync.synced": "सिंक हुई",
  "settings.skills.remoteSync.syncing": "Skills सिंक हो रही हैं...",
  "settings.skills.remoteSync.target": "लक्ष्य: {target}",
  "settings.skills.remoteSync.title": "Skill को रिमोट लक्ष्य पर सिंक करें",
  "settings.skills.remoteSync.warningDescription":
    "सिंक स्थानीय उपयोगकर्ता-स्तरीय Skills को रिमोट होस्ट पर ले जाता है, पर सभी निर्भर डेटा और सिस्टम वातावरण क्षमताओं की गारंटी नहीं दी जा सकती। यदि रिमोट वातावरण, अनुमतियों या गायब निर्भरताओं के कारण कोई Skill उपलब्ध नहीं है, तो उसे रिमोट सर्वर पर इंस्टॉल करें या निर्भरताएँ जोड़ें।",
  "settings.skills.remoteSync.warningTitle": "Skill डेटा और वातावरण उपलब्धता",
  "settings.skills.removeFailed": "स्किल हटाई नहीं जा सकी।",
  "settings.skills.removeFromCommon": "साझा फ़ोल्डर से हटाएँ",
  "settings.skills.removedFromCommon": "स्किल साझा फ़ोल्डर से हटा दी गई।",
  "settings.skills.scope.personal": "व्यक्तिगत",
  "settings.skills.scope.plugin": "प्लगइन",
  "settings.skills.scope.workspaceFallback": "प्रोजेक्ट",
  "settings.skills.searchPlaceholder": "स्किल खोजें...",
  "settings.skills.title": "स्किल",
  "settings.skills.userScopeDesktopOnly":
    "फ़िलहाल यूज़र स्तर की स्किल केवल डेस्कटॉप पर उपलब्ध हैं।",
  "settings.source.abandonMigration": "मर्ज छोड़ें",
  "settings.source.abandonMigrationDescription":
    "बाकी इतिहास आर्काइव हो जाएगा। इस डायरेक्टरी में मौजूदा इतिहास रहेगा। आप बाद में मर्ज करने की फिर कोशिश कर सकते हैं।",
  "settings.source.abandonMigrationTitle":
    "मौजूदा इतिहास रखें और अपने आप होने वाला मर्ज रोकें?",
  "settings.source.addRoute":
    "कनेक्शन जोड़ें — इस डिवाइस के लिए किसी दूसरे SSH टारगेट का उपयोग करें",
  "settings.source.archivedAt": "{time} आर्काइव किया गया",
  "settings.source.assetInstallModeMenu": "संसाधन डाउनलोड करने का तरीका",
  "settings.source.assetInstallModeShort.local-download-upload": "लोकल अपलोड",
  "settings.source.assetInstallModeShort.remote-download": "रिमोट डाउनलोड",
  "settings.source.clearUnfinished": "सभी साफ़ करें",
  "settings.source.clearUnfinishedDescription":
    "अधूरे कनेक्शन के सभी रिकॉर्ड हटाएँ। पहले कनेक्ट किए गए डिवाइस बने रहेंगे।",
  "settings.source.connect": "कनेक्ट करें",
  "settings.source.connectAndIdentify": "कनेक्ट करें",
  "settings.source.connectionAddress": "पता",
  "settings.source.connectionHistoryNeedsAttention":
    "कनेक्शन के इतिहास पर ध्यान दें",
  "settings.source.connectionName": "कनेक्शन का नाम",
  "settings.source.connectionNameHint":
    "इस नाम का उपयोग केवल Quin में इस कनेक्शन को पहचानने के लिए होता है।",
  "settings.source.connectionNameRequired": "कनेक्शन का नाम देना ज़रूरी है।",
  "settings.source.controllerUpdateRequired":
    "पहले इस Quin Desktop को अपडेट करें। यहाँ से Server को अपडेट नहीं किया जा सकता।",
  "settings.source.copyDeviceId": "डिवाइस ID कॉपी करें",
  "settings.source.currentProfile": "मौजूदा",
  "settings.source.defaultProfile": "डिफ़ॉल्ट",
  "settings.source.defaultProfileMenuItem": "डिफ़ॉल्ट कनेक्शन",
  "settings.source.deleteConnectionRecord": "कनेक्शन रिकॉर्ड हटाएँ",
  "settings.source.deleteProfileRecord": "कनेक्शन रिकॉर्ड हटाएँ",
  "settings.source.deviceName": "डिवाइस का नाम",
  "settings.source.deviceNameRequired": "डिवाइस का नाम देना ज़रूरी है।",
  "settings.source.devicesHeading": "डिवाइस",
  "settings.source.disconnect": "डिस्कनेक्ट करें",
  "settings.source.disconnectHint":
    "डिस्कनेक्ट करने के बाद भी रिमोट टास्क चलते रहेंगे।",
  "settings.source.editConnection": "संपादित करें",
  "settings.source.editConnectionDescription":
    "कनेक्शन में किए गए बदलाव अगली बार कनेक्ट करने पर लागू होंगे। मौजूदा प्रोजेक्ट और टास्क पहले जैसे रहेंगे।",
  "settings.source.editConnectionTitle": "कनेक्शन संपादित करें",
  "settings.source.empty": "अभी तक कोई रिमोट डिवाइस कनेक्शन नहीं है।",
  "settings.source.error.connection-profile-unavailable":
    "यह कनेक्शन अब उपलब्ध नहीं है। रीफ़्रेश करें और फिर कोशिश करें।",
  "settings.source.error.credentials-required":
    "SSH क्रेडेंशियल अपने आप प्राप्त नहीं हो सके। पहले इस डिवाइस से एक बार कनेक्ट करें।",
  "settings.source.error.recent-project-unresolved":
    "मूल प्रोजेक्ट की पहचान नहीं हो सकी। साइडबार से कोई प्रोजेक्ट चुनें।",
  "settings.source.error.source-server-control-unresponsive":
    "रिमोट सेवा जवाब नहीं दे रही है। डिवाइस पर लॉगिन करके सेवा की जाँच करें, फिर दोबारा कोशिश करें।",
  "settings.source.error.source-server-operation-in-progress":
    "इस डिवाइस पर दूसरी कार्रवाई चल रही है। बाद में फिर कोशिश करें।",
  "settings.source.error.source-server-remove-callback-failed":
    "कनेक्शन साफ़ करने की प्रक्रिया विफल होने के कारण डिवाइस हटाया नहीं जा सका। कुछ भी नहीं हटाया गया।",
  "settings.source.error.source-server-remove-callback-failed.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "settings.source.error.source-server-remove-callback-missing":
    "डिवाइस हटाया नहीं जा सकता क्योंकि डेस्कटॉप कनेक्शन साफ़ करने की प्रक्रिया अभी तैयार नहीं है।",
  "settings.source.error.source-server-remove-callback-missing.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "settings.source.error.source-server-remove-persist-failed":
    "डिवाइस डिस्कनेक्ट हो गया है, लेकिन लोकल रिकॉर्ड पूरी तरह नहीं हटाए जा सके। बाद में फिर कोशिश करें।",
  "settings.source.error.source-server-remove-persist-failed.reason":
    "विवरण देखें, निर्देशों का पालन करें और फिर कोशिश करें।",
  "settings.source.error.source-server-stop-failed":
    "रिमोट सेवा नहीं रुकी। बाद में फिर कोशिश करें या डिवाइस पर लॉगिन करके सेवा की जाँच करें।",
  "settings.source.exportMigrationJson":
    "माइग्रेशन का विवरण JSON में एक्सपोर्ट करें",
  "settings.source.exportMigrationReport": "JSON एक्सपोर्ट करें",
  "settings.source.forceUpdate": "फ़ोर्स अपडेट करें",
  "settings.source.forceUpdateDescription":
    "फ़ोर्स अपडेट करने से इस डिवाइस पर अभी चल रहे टास्क रुक जाएँगे। पुष्टि करें कि इन टास्क को बीच में रोका जा सकता है।",
  "settings.source.forceUpdateTitle": "इस डिवाइस को फ़ोर्स अपडेट करें?",
  "settings.source.hideMigrationReport": "माइग्रेशन रिपोर्ट छिपाएँ",
  "settings.source.hideProjectDeviceNames":
    "प्रोजेक्ट की पंक्तियों में डिवाइस के नाम छिपाएँ",
  "settings.source.hideProjectDeviceNamesDescription":
    "टास्क सूची में प्रोजेक्ट की पंक्तियों से रिमोट डिवाइस के नाम छिपाएँ। नाम देखने के लिए पंक्ति पर कर्सर रखें।",
  "settings.source.identityChangeConfirm": "नए डिवाइस के रूप में इस्तेमाल करें",
  "settings.source.identityChangeDescription":
    "नया डिवाइस रिकॉर्ड और अलग कनेक्शन रिकॉर्ड बनाने के लिए पुष्टि करें। मौजूदा टास्क इतिहास पिछले डिवाइस से जुड़ा रहेगा।",
  "settings.source.identityChangeTitle": "कनेक्शन टारगेट की पहचान बदल गई है",
  "settings.source.info.deviceId": "डिवाइस ID",
  "settings.source.info.hostname": "होस्टनेम",
  "settings.source.info.osUser": "सिस्टम यूज़र",
  "settings.source.info.version": "वर्शन",
  "settings.source.keepSavedSecret":
    "सहेजा गया क्रेडेंशियल बनाए रखने के लिए इसे खाली छोड़ें",
  "settings.source.label": "स्रोत",
  "settings.source.lastConnectError": "पिछली विफलता: {error}",
  "settings.source.lastConnected": "आखिरी सफल कनेक्शन: {time}",
  "settings.source.lastOnline": "आखिरी बार ऑनलाइन: {time}",
  "settings.source.lastOnlineNow": "अभी-अभी ऑनलाइन था",
  "settings.source.linesTitle": "कनेक्शन",
  "settings.source.loginUnavailable":
    "अकाउंट में लॉगिन इसी डिवाइस पर करना होगा; यह सेटिंग्स से नहीं किया जा सकता।",
  "settings.source.managementTitle": "रिमोट कनेक्शन",
  "settings.source.migrationConflictCount": "{count} टकराव",
  "settings.source.migrationConnectRequired": "कनेक्ट करने के बाद उपलब्ध होगा",
  "settings.source.migrationCountsRequireConnection":
    "माइग्रेशन की गिनती देखने के लिए इस डिवाइस को कनेक्ट करें।",
  "settings.source.migrationDetailUnavailable": "विवरण उपलब्ध नहीं है",
  "settings.source.migrationMergedHistory":
    "{count} कनेक्शन का इतिहास मर्ज हुआ",
  "settings.source.migrationPhase.aliasPublished":
    "वर्कस्पेस का उपनाम प्रकाशित हुआ",
  "settings.source.migrationPhase.backupsCreated": "बैकअप बनाए गए",
  "settings.source.migrationPhase.completed": "माइग्रेशन पूरा हुआ",
  "settings.source.migrationPhase.configDirsMerged":
    "कॉन्फ़िगरेशन डायरेक्टरी मर्ज हो गईं",
  "settings.source.migrationPhase.preflight": "प्रारंभिक जाँच",
  "settings.source.migrationPhase.sessionDbMerged": "सेशन डेटा मर्ज हुआ",
  "settings.source.migrationPhase.taskDbMerged": "टास्क डेटा मर्ज हुआ",
  "settings.source.migrationReport": "माइग्रेशन रिपोर्ट",
  "settings.source.migrationStatus.abandoned": "आर्काइव किया गया",
  "settings.source.migrationStatus.abandonedDiverged":
    "आर्काइव किया गया (बाद में बदला गया)",
  "settings.source.migrationStatus.completed": "पूरा हुआ",
  "settings.source.migrationStatus.failed": "विफल",
  "settings.source.migrationStatus.running": "माइग्रेशन जारी है",
  "settings.source.neverConnected": "कनेक्ट नहीं है",
  "settings.source.neverOnline": "कभी ऑनलाइन नहीं हुआ",
  "settings.source.newConnection": "नया कनेक्शन",
  "settings.source.newTask": "नया टास्क",
  "settings.source.noMigrationIssues": "माइग्रेशन में कोई समस्या नहीं है।",
  "settings.source.noOpenProjects": "इस डिवाइस पर कोई प्रोजेक्ट खुला नहीं है।",
  "settings.source.offline": "कनेक्ट नहीं है",
  "settings.source.online": "कनेक्ट है",
  "settings.source.operationFailed":
    "कार्रवाई पूरी नहीं हो सकी। बाद में फिर कोशिश करें।",
  "settings.source.otherSavedConnections": "अन्य सहेजे गए कनेक्शन",
  "settings.source.otherSavedConnectionsCount":
    "अन्य सहेजे गए कनेक्शन ({count})",
  "settings.source.pending": "कनेक्ट नहीं है",
  "settings.source.pendingDescription":
    "कनेक्ट होने पर डिवाइस का विवरण अपने आप अपडेट हो जाता है",
  "settings.source.pendingMigrationCount": "{count} लंबित",
  "settings.source.preferences": "प्राथमिकताएँ",
  "settings.source.profileName": "कनेक्शन का नाम",
  "settings.source.projectCount": "{count} प्रोजेक्ट",
  "settings.source.projectOpened": "खुला है",
  "settings.source.recentLog": "हाल के लॉग देखें",
  "settings.source.recentProjects": "हाल के प्रोजेक्ट",
  "settings.source.reconnect": "दोबारा कनेक्ट करें",
  "settings.source.reinstallAndConnect": "दोबारा इंस्टॉल करें और कनेक्ट करें",
  "settings.source.reinstallRemoteService": "रिमोट सेवा दोबारा इंस्टॉल करें",
  "settings.source.reinstallRemoteServiceConfirm": "दोबारा इंस्टॉल करें",
  "settings.source.reinstallRemoteServiceDescription":
    "{source} पर Quin Server {version} दोबारा इंस्टॉल होगा। खराब प्रोग्राम फ़ाइलें बदल दी जाएँगी। प्रोजेक्ट, टास्क, सेटिंग और लॉगिन की जानकारी बनी रहेगी।",
  "settings.source.reinstallRemoteServiceHint":
    "इस कंप्यूटर वाला वर्शन इस्तेमाल होगा। प्रोजेक्ट और टास्क बने रहेंगे।",
  "settings.source.reinstallRemoteServiceTitle":
    "रिमोट सेवा दोबारा इंस्टॉल करें?",
  "settings.source.reinstallRequired":
    "रिमोट डिवाइस पर Quin Server अनइंस्टॉल हो गया है। कनेक्शन और टास्क के रिकॉर्ड इस डिवाइस पर मौजूद हैं।",
  "settings.source.remoteServiceInterruptionDescription":
    "इससे इस डिवाइस पर चल रहे सभी टास्क रुक जाएँगे। वे अपने आप दोबारा शुरू नहीं होंगे।",
  "settings.source.remoteServiceNoRunningTasks":
    "इस डिवाइस पर अभी कोई टास्क नहीं चल रहा है।",
  "settings.source.remoteServiceOtherClientsNotice":
    "अगर किसी दूसरे कंप्यूटर पर Quin इस डिवाइस से जुड़ा है, तो वह रिमोट सेवा फिर से शुरू कर सकता है।",
  "settings.source.remoteServiceRunningTasksUnavailable":
    "डिवाइस ने टास्क की सूची उपलब्ध नहीं कराई।",
  "settings.source.remoteServiceUpdateRequired":
    "रिमोट सेवा अपडेट करने के बाद उपलब्ध होगा",
  "settings.source.removeAllLines": "सभी कनेक्शन हटाएँ",
  "settings.source.removeOpenProjects":
    "इन खुले प्रोजेक्ट का कनेक्शन टूट जाएगा:\n{projects}",
  "settings.source.removeProfile": "कनेक्शन हटाएँ",
  "settings.source.removeProfileDescription":
    "इस डिवाइस से {name} और उसके सहेजे गए क्रेडेंशियल हटा दिए जाएँगे।",
  "settings.source.removeProfileTitle": "यह कनेक्शन हटाएँ?",
  "settings.source.removeSourceServer": "डिवाइस हटाएँ",
  "settings.source.removeSourceServerDescription":
    "इससे सभी लोकल कनेक्शन, क्रेडेंशियल और प्रोजेक्ट रिकॉर्ड हट जाएँगे। रिमोट सेवाओं और डेटा पर कोई असर नहीं पड़ेगा।",
  "settings.source.removeSourceServerTitle": "यह डिवाइस हटाएँ?",
  "settings.source.renameProfile": "कनेक्शन का नाम बदलें",
  "settings.source.renameSource": "नाम बदलें",
  "settings.source.restartRemoteService": "रिमोट सेवा रीस्टार्ट करें",
  "settings.source.restartRemoteServiceTitle": "रिमोट सेवा रीस्टार्ट करें?",
  "settings.source.retiredEntryNote":
    "कनेक्शन टारगेट बदल गया है। नई पहचान की पुष्टि हो गई है।",
  "settings.source.retiredNameSuffix": " (पुराना)",
  "settings.source.retiredProfiles": "आर्काइव किए गए कनेक्शन",
  "settings.source.retiredProfilesDescription":
    "कनेक्शन टारगेट की पहचान बदलने पर आर्काइव किया गया; सिर्फ़ रिकॉर्ड के लिए रखा गया है",
  "settings.source.retiredProfilesWithCount":
    "आर्काइव किए गए कनेक्शन ({count})",
  "settings.source.retiredReason.reinstalled":
    "कनेक्शन टारगेट की पहचान बदलने के बाद इसे आर्काइव किया गया। इसे रिकॉर्ड के लिए रखा गया है।",
  "settings.source.retry": "फिर कोशिश करें",
  "settings.source.retryMigration": "मर्ज करने की फिर कोशिश करें",
  "settings.source.searchEmpty":
    "“{query}” से मेल खाने वाला कोई डिवाइस नहीं मिला",
  "settings.source.searchPlaceholder": "डिवाइस, पते या प्रोजेक्ट खोजें",
  "settings.source.setDefault": "डिफ़ॉल्ट कनेक्शन बनाएँ",
  "settings.source.showAllProjects": "सभी दिखाएँ ({count})",
  "settings.source.showInSidebar": "साइडबार में दिखाएँ",
  "settings.source.showLessProjects": "कम दिखाएँ",
  "settings.source.showMigrationReport": "माइग्रेशन रिपोर्ट",
  "settings.source.startupAutoReconnect":
    "स्टार्टअप पर अपने आप दोबारा कनेक्ट करें",
  "settings.source.startupAutoReconnectDescription":
    "स्टार्टअप पर उन डिवाइस से अपने आप दोबारा कनेक्ट होता है जो पिछले 7 दिनों में ऑनलाइन दिखे थे। बदलाव अगले स्टार्टअप पर लागू होंगे।",
  "settings.source.state.absent": "कॉन्फ़िगर नहीं है",
  "settings.source.state.bootstrapping": "शुरू हो रहा है",
  "settings.source.state.failed": "कनेक्शन विफल",
  "settings.source.state.identityChangePending":
    "पहचान बदलने की पुष्टि लंबित है",
  "settings.source.state.needsInstall": "इंस्टॉल करना ज़रूरी है",
  "settings.source.state.needsUpgrade": "अपग्रेड करना ज़रूरी है",
  "settings.source.state.offline": "ऑफ़लाइन",
  "settings.source.state.online": "ऑनलाइन",
  "settings.source.state.retrying": "कनेक्शन बहाल हो रहा है",
  "settings.source.state.updating": "अपडेट हो रहा है",
  "settings.source.stopRemoteService": "रिमोट सेवा रोकें",
  "settings.source.stopRemoteServiceStartupReconnectNotice":
    "“स्टार्टअप पर अपने आप दोबारा कनेक्ट करें” चालू है, इसलिए अगली बार Quin खोलने पर रिमोट सेवा फिर से शुरू हो जाएगी।",
  "settings.source.stopRemoteServiceTitle": "रिमोट सेवा रोकें?",
  "settings.source.unfinishedConnections": "अधूरे कनेक्शन",
  "settings.source.unidentifiedProfiles": "कनेक्ट नहीं है",
  "settings.source.unidentifiedProfilesDescription":
    "पुराने वर्शन से सहेजे गए रिकॉर्ड, या ऐसे रिकॉर्ड जिनका कनेक्शन अभी तक सफल नहीं हुआ है। कनेक्शन सफल होने पर डिवाइस का विवरण अपडेट हो जाएगा।",
  "settings.source.uninstalled": "अनइंस्टॉल हो चुका है",
  "settings.source.unknownDevice": "रिमोट डिवाइस",
  "settings.source.update": "अपडेट करें",
  "settings.source.updateAvailable": "रिमोट कंपोनेंट के लिए अपडेट उपलब्ध है।",
  "settings.source.updateAvailableVersion": "v{version} पर अपडेट करें",
  "settings.source.updateInProgress": "रिमोट कंपोनेंट अपडेट हो रहा है...",
  "settings.source.updateLog": "अपडेट लॉग ({count})",
  "settings.source.updateLogWaiting": "अपडेट लॉग का इंतज़ार है...",
  "settings.source.updateNow": "अभी अपडेट करें",
  "settings.source.updatePhase.checking":
    "डिवाइस और अपडेट फ़ाइलों की जाँच हो रही है",
  "settings.source.updatePhase.completed": "अपडेट पूरा हुआ",
  "settings.source.updatePhase.downloading": "अपडेट फ़ाइलें डाउनलोड हो रही हैं",
  "settings.source.updatePhase.installing": "Quin Server इंस्टॉल हो रहा है",
  "settings.source.updatePhase.preparing": "अपडेट की तैयारी हो रही है",
  "settings.source.updatePhase.reconnecting":
    "सेवा शुरू की जा रही है और कनेक्शन दोबारा स्थापित हो रहा है",
  "settings.source.updatePhase.uploading": "अपडेट फ़ाइलें अपलोड हो रही हैं",
  "settings.source.updateProgress": "रिमोट कंपोनेंट के अपडेट की प्रगति",
  "settings.source.updateRequired":
    "कनेक्ट करने से पहले रिमोट कंपोनेंट अपडेट करें।",
  "settings.source.versionDetails":
    "मौजूदा वर्शन v{current} · न्यूनतम संगत वर्शन v{minimum} · अपडेट के दौरान रिमोट टास्क थोड़ी देर के लिए रुकते हैं",
  "settings.sourceServers.empty": "अभी कोई डिवाइस नहीं जोड़ा गया।",
  "settings.sourceServers.loading": "डिवाइस स्थिति पढ़ी जा रही है…",
  "settings.sourceServers.localOnly":
    "डिवाइस प्रबंधन केवल स्थानीय डेस्कटॉप पर उपलब्ध है।",
  "settings.sourceServers.refresh": "रीफ़्रेश करें",
  "settings.sourceServers.status.absent": "कॉन्फ़िगर नहीं",
  "settings.sourceServers.status.bootstrapping": "बूटस्ट्रैप हो रहा है",
  "settings.sourceServers.status.failed": "विफल",
  "settings.sourceServers.status.identity-change-pending":
    "पहचान परिवर्तन लंबित",
  "settings.sourceServers.status.needs-install": "इंस्टॉल चाहिए",
  "settings.sourceServers.status.needs-upgrade": "अपग्रेड चाहिए",
  "settings.sourceServers.status.offline": "ऑफ़लाइन",
  "settings.sourceServers.status.online": "ऑनलाइन",
  "settings.sourceServers.status.retrying": "पुनः प्रयास",
  "settings.sourceServers.status.updating": "अपडेट हो रहा है",
  "settings.sourceServers.summary": "{count} डिवाइस",
  "settings.sourceServers.title": "डिवाइस",
  "settings.sourceServers.workspaceCount": "{count} कार्यक्षेत्र",
  "settings.subagents.addDescription":
    "सबएजेंट का नाम, टूल और सिस्टम प्रॉम्प्ट दर्ज करें। फिर सूची पर लौटने के लिए सहेजें।",
  "settings.subagents.addNew": "नया सबएजेंट",
  "settings.subagents.backToList": "वापस",
  "settings.subagents.color.blue": "नीला",
  "settings.subagents.color.cyan": "सायन",
  "settings.subagents.color.green": "हरा",
  "settings.subagents.color.orange": "नारंगी",
  "settings.subagents.color.pink": "गुलाबी",
  "settings.subagents.color.purple": "बैंगनी",
  "settings.subagents.color.red": "लाल",
  "settings.subagents.color.yellow": "पीला",
  "settings.subagents.delete.description":
    'क्या आप वाकई सबएजेंट "{name}" को हटाना चाहते हैं? इस कार्रवाई को वापस नहीं लिया जा सकता।',
  "settings.subagents.delete.title": "सबएजेंट हटाएँ",
  "settings.subagents.description":
    "यूज़र स्तर की उन सबएजेंट Markdown फ़ाइलों को मैनेज करें जिन्हें Quin Agent इस्तेमाल करता है।",
  "settings.subagents.edit": "सबएजेंट संपादित करें",
  "settings.subagents.editDescription":
    "सबएजेंट की सेटिंग बदलें। फिर सूची पर लौटने के लिए सहेजें।",
  "settings.subagents.empty": "कोई सबएजेंट नहीं मिला",
  "settings.subagents.filter.all": "सभी",
  "settings.subagents.filter.disabled": "अक्षम",
  "settings.subagents.filter.enabled": "सक्षम",
  "settings.subagents.footerSummary": "{total} सबएजेंट · {enabled} सक्षम",
  "settings.subagents.form.background.description":
    "मॉडल के अनुरोध पर सबएजेंट को बैकग्राउंड टास्क के रूप में चलने दें।",
  "settings.subagents.form.background.label": "बैकग्राउंड में चलाएँ",
  "settings.subagents.form.color.label": "रंग",
  "settings.subagents.form.description":
    "सहेजने पर यूज़र स्तर की Markdown प्रोफ़ाइल उसी स्टोरेज रूट में लिखी जाती है जिसे रनटाइम इस्तेमाल करता है।",
  "settings.subagents.form.description.label": "विवरण",
  "settings.subagents.form.description.placeholder":
    "मॉडल को दिखाया जाने वाला संक्षिप्त विवरण",
  "settings.subagents.form.disallowedTools.label": "प्रतिबंधित टूल",
  "settings.subagents.form.injectAgentsMd.label": "AGENTS.md इंजेक्ट करें",
  "settings.subagents.form.maxTurns.label": "अधिकतम टर्न",
  "settings.subagents.form.maxTurns.placeholder": "इनहेरिट करें",
  "settings.subagents.form.model.label": "मॉडल",
  "settings.subagents.form.name.label": "नाम",
  "settings.subagents.form.name.placeholder": "code-reviewer",
  "settings.subagents.form.permissionMode.label": "अनुमति मोड",
  "settings.subagents.form.skills.label": "स्किल",
  "settings.subagents.form.systemPrompt.label": "सिस्टम प्रॉम्प्ट",
  "settings.subagents.form.systemPrompt.placeholder":
    "इस सबएजेंट की भूमिका और नियम बताएँ...",
  "settings.subagents.form.tools.card.title":
    "तय करें कि यह सबएजेंट किन टूल का इस्तेमाल कर सकता है।",
  "settings.subagents.form.tools.inheritAll": "सभी इनहेरिट करें",
  "settings.subagents.form.tools.label": "अनुमत टूल",
  "settings.subagents.form.tools.mode.all": "डिफ़ॉल्ट रूप से सभी अनुमतियाँ",
  "settings.subagents.form.tools.mode.custom": "अनुमत टूल खुद चुनें",
  "settings.subagents.form.validation.descriptionRequired": "विवरण ज़रूरी है",
  "settings.subagents.form.validation.modelUnavailable":
    "सहेजने से पहले उपलब्ध मॉडल चुनें",
  "settings.subagents.form.validation.nameCharacters":
    "केवल अंग्रेज़ी अक्षर, अंक और हाइफ़न (-) इस्तेमाल कर सकते हैं; स्पेस, अंडरस्कोर और दूसरे वर्ण नहीं चलेंगे",
  "settings.subagents.form.validation.nameLength":
    "लंबाई {min} से {max} वर्णों के बीच होनी चाहिए",
  "settings.subagents.form.validation.promptRequired":
    "सिस्टम प्रॉम्प्ट ज़रूरी है",
  "settings.subagents.form.validation.thoughtLevelUnavailable":
    "रीजनिंग का ऐसा स्तर चुनें जिसे यह मॉडल सपोर्ट करता है",
  "settings.subagents.group.builtIn": "बिल्ट-इन सबएजेंट",
  "settings.subagents.group.builtIn.hint":
    "बिल्ट-इन प्रोफ़ाइल रनटाइम की डिफ़ॉल्ट प्रोफ़ाइल हैं। इन्हें यहाँ संपादित नहीं किया जा सकता।",
  "settings.subagents.group.plugin": "प्लगइन सबएजेंट",
  "settings.subagents.group.plugin.hint":
    "प्लगइन प्रोफ़ाइल सक्षम प्लगइन से लोड होती हैं। यहाँ आप केवल मॉडल और रीजनिंग का स्तर बदल सकते हैं।",
  "settings.subagents.group.user": "इंस्टॉल किए गए",
  "settings.subagents.model.defaultMain": "डिफ़ॉल्ट इनहेरिट करें",
  "settings.subagents.model.inherit": "इनहेरिट करें",
  "settings.subagents.model.lite": "लाइट",
  "settings.subagents.model.main": "मुख्य",
  "settings.subagents.model.select": "मॉडल चुनें",
  "settings.subagents.modelLoadFailed": "मॉडल की सूची लोड नहीं हो सकी।",
  "settings.subagents.noDescription": "कोई विवरण नहीं",
  "settings.subagents.openUserAgentsFolder":
    "यूज़र के सबएजेंट का फ़ोल्डर खोलें",
  "settings.subagents.permissionMode.acceptEdits": "बदलाव स्वीकार करें",
  "settings.subagents.permissionMode.auto": "ऑटो",
  "settings.subagents.permissionMode.bypassPermissions":
    "अनुमति जाँच बायपास करें",
  "settings.subagents.permissionMode.default": "डिफ़ॉल्ट",
  "settings.subagents.permissionMode.dontAsk": "न पूछें",
  "settings.subagents.permissionMode.plan": "प्लान मोड",
  "settings.subagents.reasoningUnavailable": "रीजनिंग का स्तर उपलब्ध नहीं है",
  "settings.subagents.scope.builtIn": "बिल्ट-इन",
  "settings.subagents.scope.label": "दायरा",
  "settings.subagents.scope.plugin": "प्लगइन",
  "settings.subagents.scope.workspace": "वर्कस्पेस",
  "settings.subagents.searchPlaceholder": "सबएजेंट खोजें...",
  "settings.subagents.table.enabled": "सक्षम",
  "settings.subagents.table.model": "मॉडल",
  "settings.subagents.table.name": "नाम",
  "settings.subagents.table.scope": "दायरा",
  "settings.subagents.table.tools": "टूल",
  "settings.subagents.title": "सबएजेंट",
  "settings.subagents.toggleAria": "{name} को सक्षम या अक्षम करें",
  "settings.subagents.tools.all": "सभी टूल",
  "settings.subagents.tools.inherit": "टूल इनहेरिट करें",
  "settings.subagents.toolsCount": "{count} टूल",
  "settings.subagents.userScopeDesktopOnly":
    "फ़िलहाल यूज़र स्तर के सबएजेंट केवल डेस्कटॉप पर उपलब्ध हैं।",
  "settings.subagents.workspaceScopeUnsupported":
    "वर्कस्पेस स्तर पर सबएजेंट बनाना या संपादित करना समर्थित नहीं है",
  "settings.subtitle":
    "बाईं ओर मुख्य सेटिंग चुनें और दाईं ओर के पैनल में उसका विवरण संपादित करें।",
  "settings.systemDescription":
    "ये सेटिंग्स मौजूदा विंडो के रूप-रंग और उसमें काम करने के तरीके पर असर डालती हैं।",
  "settings.systemTitle": "सामान्य",
  "settings.taskAutoArchive": "पुराने सेशन अपने आप आर्काइव करें",
  "settings.taskAutoArchiveDays": "आर्काइव करने से पहले की अवधि",
  "settings.taskAutoArchiveDays.option.14": "14 दिन बाद आर्काइव करें",
  "settings.taskAutoArchiveDays.option.3": "3 दिन बाद आर्काइव करें",
  "settings.taskAutoArchiveDays.option.30": "30 दिन बाद आर्काइव करें",
  "settings.taskAutoArchiveDays.option.7": "7 दिन बाद आर्काइव करें",
  "settings.taskAutoArchiveDaysDescription":
    "किसी सेशन को अपने आप आर्काइव करने के लिए उसके आखिरी अपडेट के बाद यह अवधि बीतना ज़रूरी है।",
  "settings.taskAutoArchiveDescription":
    "समय-समय पर ऐसे सेशन आर्काइव करें जिनकी आखिरी गतिविधि के बाद तय अवधि बीत चुकी है। पिन किए गए और चल रहे सेशन कभी आर्काइव नहीं किए जाते।",
  "settings.teams.archive.action": "संग्रह करें",
  "settings.teams.archive.confirmAction": "संग्रह करें",
  "settings.teams.archive.confirmDescription":
    "संग्रहित टीम रोज़मर्रा की सूची से हट जाती है और उसके सदस्य, आमंत्रण व प्रोजेक्ट फ़्रीज़ हो जाते हैं; आप इसे कभी भी पूर्ववत कर सकते हैं।",
  "settings.teams.archive.confirmTitle": "“{team}” संग्रहित करें?",
  "settings.teams.archived.badge": "संग्रहित",
  "settings.teams.archived.notice":
    "संग्रहित टीम नए सदस्य, आमंत्रण या प्रोजेक्ट स्वीकार नहीं करती। प्रबंधन जारी रखने के लिए पहले पुनर्स्थापित करें का उपयोग करें।",
  "settings.teams.archived.noticeTitle": "यह टीम संग्रहित है",
  "settings.teams.create.action": "बनाएँ",
  "settings.teams.create.description":
    "बनाने वाला टीम का स्वामी बनता है; केवल खाता सत्र ही टीम बना सकता है।",
  "settings.teams.create.label": "नई टीम",
  "settings.teams.create.placeholder": "टीम का नाम",
  "settings.teams.delete.action": "टीम हटाएँ",
  "settings.teams.delete.confirmAction": "स्थायी रूप से हटाएँ",
  "settings.teams.delete.confirmDescription":
    "इसे पूर्ववत नहीं किया जा सकता: टीम की सदस्यताएँ, आमंत्रण और प्रोजेक्ट उसके साथ हट जाते हैं और वापस नहीं आ सकते। स्थायी रूप से हटाएँ?",
  "settings.teams.delete.confirmTitle": "“{team}” स्थायी रूप से हटाएँ?",
  "settings.teams.description":
    "इस स्व-होस्टेड इंस्टेंस पर टीम बनाएँ और सदस्यों व आमंत्रणों का प्रबंधन करें। पता और टोकन स्व-होस्टेड इंस्टेंस के साथ साझा होते हैं।",
  "settings.teams.inviteStatus.accepted": "समाप्त",
  "settings.teams.inviteStatus.expired": "समय-समाप्त",
  "settings.teams.inviteStatus.pending": "लंबित",
  "settings.teams.inviteStatus.revoked": "निरस्त",
  "settings.teams.invites.code.copied": "कॉपी किया।",
  "settings.teams.invites.code.copy": "कोड कॉपी करें",
  "settings.teams.invites.code.copyFailed":
    "कॉपी विफल: यह वातावरण क्लिपबोर्ड एक्सेस की अनुमति नहीं देता।",
  "settings.teams.invites.code.description":
    "इसे बंद करने पर केवल स्थिति बचती है: इंस्टेंस डाइजेस्ट रखता है और लिंक में कोड होता है, इसलिए दोनों केवल एक बार दिए जा सकते हैं।",
  "settings.teams.invites.code.dismiss": "समझ गया",
  "settings.teams.invites.code.title": "सादा कोड केवल एक बार दिखता है",
  "settings.teams.invites.create": "आमंत्रण कोड बनाएँ",
  "settings.teams.invites.createDescription":
    "इंस्टेंस डिफ़ॉल्ट के लिए उपयोग और दिन खाली छोड़ें।",
  "settings.teams.invites.description":
    "आमंत्रण कोड बनाएँ और सौंपें; दूसरा व्यक्ति साइन इन के बाद सेटिंग में इसे रिडीम करता है।",
  "settings.teams.invites.draftInvalid":
    "उपयोग और दिन धनात्मक पूर्णांक होने चाहिए: अधिकतम {maxDays} दिन और {maxUses} उपयोग।",
  "settings.teams.invites.emailLabel": "बद्ध ईमेल (वैकल्पिक)",
  "settings.teams.invites.emailPlaceholder": "केवल यही ईमेल रिडीम कर सकता है",
  "settings.teams.invites.empty": "अभी कोई आमंत्रण नहीं।",
  "settings.teams.invites.error": "आमंत्रण पढ़े नहीं जा सके: {reason}",
  "settings.teams.invites.expiresLabel": "वैध दिन (वैकल्पिक)",
  "settings.teams.invites.expiresPlaceholder": "दिन",
  "settings.teams.invites.labelLabel": "टिप्पणी (वैकल्पिक)",
  "settings.teams.invites.labelPlaceholder": "किसके लिए",
  "settings.teams.invites.link.copy": "लिंक कॉपी करें",
  "settings.teams.invites.loading": "आमंत्रण लोड हो रहे हैं…",
  "settings.teams.invites.maxUsesLabel": "उपयोग (वैकल्पिक)",
  "settings.teams.invites.maxUsesPlaceholder": "उपयोग",
  "settings.teams.invites.refresh": "रीफ़्रेश करें",
  "settings.teams.invites.remaining": "{count} उपयोग शेष",
  "settings.teams.invites.revoke": "निरस्त करें",
  "settings.teams.invites.revoke.confirmAction": "निरस्त करें",
  "settings.teams.invites.revoke.confirmDescription":
    "कोड तुरंत काम करना बंद कर देगा; जो पहले जुड़ चुके हैं उन पर असर नहीं होगा।",
  "settings.teams.invites.revoke.confirmTitle": "यह आमंत्रण निरस्त करें?",
  "settings.teams.invites.roleLabel": "दी गई भूमिका",
  "settings.teams.invites.title": "आमंत्रण",
  "settings.teams.list.description":
    "नीचे सदस्य, आमंत्रण और प्रोजेक्ट प्रबंधित करने के लिए टीम चुनें।",
  "settings.teams.list.empty":
    "इस इंस्टेंस पर अभी आपको कोई टीम दिखाई नहीं देती।",
  "settings.teams.list.error": "टीमें पढ़ी नहीं जा सकीं: {reason}",
  "settings.teams.list.label": "टीमें",
  "settings.teams.list.loading": "टीमें लोड हो रही हैं…",
  "settings.teams.list.refresh": "रीफ़्रेश करें",
  "settings.teams.list.select": "चुनें",
  "settings.teams.list.selectHint": "पहले ऊपर से एक टीम चुनें।",
  "settings.teams.list.selected": "चुनी गई",
  "settings.teams.members.add.action": "जोड़ें",
  "settings.teams.members.add.description":
    "खाता पहले से इस इंस्टेंस पर होना चाहिए; स्वामी केवल हस्तांतरण से बन सकता है।",
  "settings.teams.members.add.label": "सदस्य जोड़ें",
  "settings.teams.members.add.userIdLabel": "खाता ID",
  "settings.teams.members.add.userIdPlaceholder": "उनका खाता ID",
  "settings.teams.members.description":
    "सदस्य जोड़ने के लिए इस इंस्टेंस पर उनका खाता ID चाहिए, ईमेल नहीं।",
  "settings.teams.members.empty": "इस टीम में अभी कोई सदस्य नहीं है।",
  "settings.teams.members.error": "सदस्य पढ़े नहीं जा सके: {reason}",
  "settings.teams.members.loading": "सदस्य लोड हो रहे हैं…",
  "settings.teams.members.ownerHint":
    "स्वामी की पंक्ति बदली या हटाई नहीं जा सकती: स्वामी को पहले स्वामित्व हस्तांतरित करना होगा।",
  "settings.teams.members.readOnly":
    "आपकी भूमिका ({role}) सदस्य नहीं बदल सकती; यह पृष्ठ केवल-पढ़ें है।",
  "settings.teams.members.refresh": "रीफ़्रेश करें",
  "settings.teams.members.remove": "हटाएँ",
  "settings.teams.members.remove.confirmAction": "हटाएँ",
  "settings.teams.members.remove.confirmDescription":
    "{userId} तुरंत इस टीम तक पहुँच खो देगा। इसे पूर्ववत नहीं किया जा सकता।",
  "settings.teams.members.remove.confirmTitle": "यह सदस्य हटाएँ?",
  "settings.teams.members.roleLabel": "भूमिका",
  "settings.teams.members.save": "सहेजें",
  "settings.teams.members.title": "सदस्य",
  "settings.teams.members.transfer": "स्वामित्व हस्तांतरित करें",
  "settings.teams.members.transfer.confirmAction": "हस्तांतरित करें",
  "settings.teams.members.transfer.confirmDescription":
    "हस्तांतरण के बाद इस टीम में आपकी भूमिका एडमिन हो जाएगी, और केवल {userId} इसे वापस हस्तांतरित कर सकता है।",
  "settings.teams.members.transfer.confirmTitle": "स्वामित्व हस्तांतरित करें?",
  "settings.teams.members.usage": "{count} / {limit} सदस्य",
  "settings.teams.projects.create": "नया प्रोजेक्ट",
  "settings.teams.projects.description":
    "क्लाइंट की कार्यक्षेत्र सूची में दिखने से पहले प्रोजेक्ट के लिए सर्वर-पक्ष पथ आवश्यक है।",
  "settings.teams.projects.empty": "इस टीम में अभी कोई प्रोजेक्ट नहीं है।",
  "settings.teams.projects.error": "प्रोजेक्ट पढ़े नहीं जा सके: {reason}",
  "settings.teams.projects.loading": "प्रोजेक्ट लोड हो रहे हैं…",
  "settings.teams.projects.nameLabel": "प्रोजेक्ट का नाम",
  "settings.teams.projects.namePlaceholder": "प्रोजेक्ट का नाम",
  "settings.teams.projects.noPath": "सर्वर-पक्ष पथ नहीं",
  "settings.teams.projects.pathLabel": "सर्वर-पक्ष कार्यक्षेत्र पथ (वैकल्पिक)",
  "settings.teams.projects.pathPlaceholder": "/srv/team/site",
  "settings.teams.projects.readOnly": "केवल स्वामी प्रोजेक्ट बना सकता है।",
  "settings.teams.projects.refresh": "रीफ़्रेश करें",
  "settings.teams.projects.title": "प्रोजेक्ट",
  "settings.teams.redeem.action": "रिडीम करें",
  "settings.teams.redeem.description":
    "आमंत्रण मिला? कोड यहाँ चिपकाएँ; सफल रिडीम आपको सीधे उस टीम पर ले जाता है।",
  "settings.teams.redeem.placeholder": "आमंत्रण कोड",
  "settings.teams.redeem.title": "आमंत्रण कोड रिडीम करें",
  "settings.teams.restore.action": "पुनर्स्थापित करें",
  "settings.teams.restore.confirmAction": "पुनर्स्थापित करें",
  "settings.teams.restore.confirmDescription":
    "यह टीम सूची में लौट आती है; सदस्य, आमंत्रण और प्रोजेक्ट अपरिवर्तित रहते हैं।",
  "settings.teams.restore.confirmTitle": "“{team}” पुनर्स्थापित करें?",
  "settings.teams.role.admin": "एडमिन",
  "settings.teams.role.member": "सदस्य",
  "settings.teams.role.owner": "स्वामी",
  "settings.teams.role.viewer": "दर्शक",
  "settings.teams.title": "टीमें",
  "settings.teams.unconfigured.description":
    "टीम प्रबंधन के लिए इंस्टेंस चाहिए: स्व-होस्टेड इंस्टेंस में सेवा पता और टोकन भरें (या एक बार साइन इन के लिए कनेक्ट करें), फिर यहाँ लौटें और यह अनुभाग इसे अपने आप पढ़ लेगा।",
  "settings.teams.unconfigured.title": "अभी स्व-होस्टेड इंस्टेंस से जुड़ा नहीं",
  "settings.terminalFontFamily": "टर्मिनल फ़ॉन्ट",
  "settings.terminalFontFamilyDescription":
    "सिस्टम टर्मिनल की सेटिंग्स अपने आप पहचानने के लिए खाली छोड़ें। Quin टर्मिनल में अलग फ़ॉन्ट लगाने के लिए उसका नाम दर्ज करें।",
  "settings.terminalFontFamilyPlaceholder":
    "सिस्टम सेटिंग अपनाने के लिए खाली छोड़ें, जैसे MesloLGS NF, monospace",
  "settings.terminalProfile": "सिस्टम टर्मिनल की प्रोफ़ाइल अपनाएँ",
  "settings.terminalProfileDescription":
    "बिल्ट-इन टर्मिनल शुरू करते समय, जहाँ संभव हो, लॉगिन शेल का एनवायरनमेंट, प्रॉक्सी, Kubernetes वेरिएबल और लोकल टर्मिनल का फ़ॉन्ट अपनाएँ।",
  "settings.themeCardDescription":
    "लाइट या डार्क थीम चुनें या सिस्टम सेटिंग अपनाएँ",
  "settings.themeCardTitle": "थीम",
  "settings.themeMode": "ऐप थीम",
  "settings.themeMode.dark": "डार्क",
  "settings.themeMode.light": "लाइट",
  "settings.themeMode.system": "सिस्टम",
  "settings.themeMode.zai-dark": "डार्क",
  "settings.themeMode.zai-light": "लाइट",
  "settings.themeModeDescription":
    "लाइट या डार्क थीम चुनें या सिस्टम की थीम अपनाएँ।",
  "settings.title": "सेटिंग्स",
  "settings.toolGroupingChanges": "फ़ाइल परिवर्तन समूहित करें",
  "settings.toolGroupingChangesDescription":
    "लगातार Write, Edit और ApplyPatch कॉल को एक परिवर्तन अनुभाग में समूहित करें।",
  "settings.toolGroupingExplore": "अन्वेषण टूल समूहित करें",
  "settings.toolGroupingExploreDescription":
    "लगातार पढ़ने और खोजने की क्रियाओं को एक अन्वेषण अनुभाग में समूहित करें।",
  "settings.toolGroupingTerminal": "टर्मिनल आदेश समूहित करें",
  "settings.toolGroupingTerminalDescription":
    "लगातार गैर-केवल-पढ़ें शेल आदेशों को एक टर्मिनल अनुभाग में समूहित करें।",
  "settings.toolSearch": "टूल खोज",
  "settings.toolSearch.auto": "ऑटो",
  "settings.toolSearch.local": "लोकल",
  "settings.toolSearch.off": "बंद",
  "settings.toolSearchDescription":
    "ऑटो विकल्प मॉडल के हिसाब से नेटिव या लोकल खोज चुनता है। लोकल विकल्प ज़रूरत पड़ने पर टूल लोड करता है। बंद विकल्प टूल की पूरी सूची भेजता है। यह सेटिंग नए सेशन और ऐप रीस्टार्ट होने के बाद बहाल किए गए सेशन पर लागू होती है। सक्रिय सेशन अपनी मौजूदा सेटिंग्स इस्तेमाल करते रहते हैं।",
  "settings.totalTokensReminder": "टोकन बजट का रिमाइंडर",
  "settings.totalTokensReminderDescription":
    "नए सेशन और ऐप रीस्टार्ट होने के बाद बहाल किए गए सेशन में मॉडल को एक तय टोकन बजट दें और हर टर्न में बताएँ कि कितने टोकन बचे हैं। यह केवल रिमाइंडर है और खपत पर कोई सीमा नहीं लगाता। सक्रिय सेशन अपनी मौजूदा सेटिंग इस्तेमाल करते रहते हैं।",
  "settings.uiFontSize": "UI फ़ॉन्ट का आकार",
  "settings.uiFontSizeDescription":
    "आइकन या लेआउट का आकार बदले बिना इंटरफ़ेस के टेक्स्ट का आकार बदलें।",
  "settings.usage.activeDays": "सक्रिय दिन",
  "settings.usage.activityTitle": "गतिविधि",
  "settings.usage.appUsageLoadingDescription":
    "ऐप के लोकल सेशन का इतिहास पढ़ा जा रहा है। इसमें थोड़ा समय लग सकता है।",
  "settings.usage.appUsageRangeTitle": "समयावधि",
  "settings.usage.averageDailyCredits": "औसत दैनिक क्रेडिट",
  "settings.usage.billingBanner.apiKeys": "API कुंजियाँ",
  "settings.usage.billingBanner.buy": "Coding Plan खरीदें",
  "settings.usage.billingBanner.compactDescription":
    "उपयोग के आँकड़े सिंक करने के लिए अपना {provider} खाता कनेक्ट करें।",
  "settings.usage.billingBanner.description":
    "Coding Plan के लाभ देखने के लिए अपना {provider} खाता कनेक्ट करें। खरीदारी या सेटअप के बाद Quin में कोडिंग जारी रखें।",
  "settings.usage.billingBanner.title": "{provider} Coding Plan",
  "settings.usage.billingBanner.usageDetails": "उपयोग का विवरण",
  "settings.usage.cacheHitRate": "कैश हिट दर",
  "settings.usage.calls": "कॉल",
  "settings.usage.checkApiKey": "खाता जाँचें",
  "settings.usage.creditUnit": "क्रेडिट",
  "settings.usage.creditsTotal": "कुल क्रेडिट",
  "settings.usage.currentStreak": "लगातार सक्रिय दिन",
  "settings.usage.dailyChart.max": "अधिकतम",
  "settings.usage.dailyChart.peak": "सर्वाधिक उपयोग वाला दिन",
  "settings.usage.dailyChartDescription":
    "{days} दिनों में रोज़ाना टोकन उपयोग का रुझान।",
  "settings.usage.dailyChartTitle": "दैनिक टोकन उपयोग के रुझान का चार्ट",
  "settings.usage.dayLabel.fri": "शुक्र",
  "settings.usage.dayLabel.mon": "सोम",
  "settings.usage.dayLabel.wed": "बुध",
  "settings.usage.duration.day": "दिन",
  "settings.usage.duration.hour": "घं.",
  "settings.usage.duration.minute": "मि.",
  "settings.usage.duration.second": "से.",
  "settings.usage.emptyDescription":
    "चुनी गई अवधि के लिए अभी उपयोग का कोई डेटा नहीं है।",
  "settings.usage.emptyTitle": "अभी उपयोग का कोई डेटा नहीं है",
  "settings.usage.entitlementConcurrency": "समवर्ती अनुरोधों की प्राथमिकता",
  "settings.usage.entitlementConcurrencyValue": "{value}",
  "settings.usage.entitlementDescription":
    "कनेक्ट किए गए Coding Plan खाते से प्लान का वास्तविक स्तर, 5 घंटे का प्रॉम्प्ट कोटा, साप्ताहिक कोटा और मासिक टूल कोटा सिंक करें।",
  "settings.usage.entitlementError":
    "Coding Plan के लाभ लोड नहीं हो सके। बाद में फिर कोशिश करें या प्रोवाइडर का कॉन्फ़िगरेशन जाँचें।",
  "settings.usage.entitlementExpires": "{date} को समाप्त होगा",
  "settings.usage.entitlementFiveHourUsage": "5 घंटे का शेष कोटा",
  "settings.usage.entitlementHidden": "प्रोवाइडर ने यह शेष कोटा छिपाया है",
  "settings.usage.entitlementLoginRequired": "लॉगिन आवश्यक है",
  "settings.usage.entitlementMonthlyMcpUsage": "टूल कॉल",
  "settings.usage.entitlementNoPlan": "कोई सक्रिय Coding Plan नहीं है",
  "settings.usage.entitlementNotConfigured":
    "कोटा देखने के लिए Z.ai या BigModel का कोई Coding Plan खाता कनेक्ट नहीं है। पहले एक Coding Plan खाता कनेक्ट करें।",
  "settings.usage.entitlementPlan": "सक्रिय प्लान",
  "settings.usage.entitlementPlanLevel": "प्लान का स्तर",
  "settings.usage.entitlementPolicyHint":
    "कोटे की सीमाएँ मौजूदा उपयोग गाइड के अनुसार हैं और प्लेटफ़ॉर्म की नीति के साथ बदल सकती हैं।",
  "settings.usage.entitlementPromptCap": "5 घंटे का प्रॉम्प्ट कोटा",
  "settings.usage.entitlementPromptCapValue": "{value} प्रॉम्प्ट",
  "settings.usage.entitlementRealtime":
    "प्रोवाइडर के कोटा API से सिंक किया गया",
  "settings.usage.entitlementRemaining": "टूल का उपयोग",
  "settings.usage.entitlementResetAt": "{time} पर रीसेट होगा",
  "settings.usage.entitlementResetTime": "अगला रीसेट",
  "settings.usage.entitlementServerMcpUsage": "Quin MCP",
  "settings.usage.entitlementStatusActive": "सक्रिय",
  "settings.usage.entitlementStatusError": "त्रुटि",
  "settings.usage.entitlementStatusLoading": "लोड हो रहा है",
  "settings.usage.entitlementStatusLoginRequired": "लॉगिन आवश्यक है",
  "settings.usage.entitlementStatusNoPlan": "सब्सक्रिप्शन नहीं है",
  "settings.usage.entitlementStatusNotConfigured": "कॉन्फ़िगर नहीं किया गया",
  "settings.usage.entitlementTitle": "Coding Plan के लाभ",
  "settings.usage.entitlementTokenUsage":
    "5 घंटे के प्रॉम्प्ट कोटे का {percent} इस्तेमाल हुआ",
  "settings.usage.entitlementToolCap": "मासिक MCP/टूल कोटा",
  "settings.usage.entitlementToolCapValue": "{value}/माह",
  "settings.usage.entitlementUsageDetails": "टूल उपयोग का विवरण",
  "settings.usage.entitlementWeeklyUsage": "शेष साप्ताहिक कोटा",
  "settings.usage.error":
    "उपयोग के आँकड़े लोड नहीं हो सके। बाद में फिर कोशिश करें या नेटवर्क और प्रोवाइडर का कॉन्फ़िगरेशन जाँचें।",
  "settings.usage.estimationHint": "लोकल सेशन के इतिहास पर आधारित अनुमान",
  "settings.usage.favoriteModel": "सबसे ज़्यादा इस्तेमाल किया गया मॉडल",
  "settings.usage.favoriteModelShare": "{share} हिस्सेदारी",
  "settings.usage.heatmap.intensity": "अधिकतम तीव्रता",
  "settings.usage.heatmap.less": "कम",
  "settings.usage.heatmap.more": "ज़्यादा",
  "settings.usage.heatmap.range.cumulative": "कुल मिलाकर",
  "settings.usage.heatmap.range.daily": "दैनिक",
  "settings.usage.heatmap.range.weekly": "साप्ताहिक",
  "settings.usage.heatmapCell": "{date}\n{tokens} टोकन · {turns} संदेश",
  "settings.usage.heatmapCumulativeCell":
    "{date} वाले सप्ताह तक का कुल उपयोग\n{tokens} टोकन · {turns} संदेश",
  "settings.usage.heatmapCumulativeToolCell":
    "{date} वाले सप्ताह तक का कुल उपयोग\n{tokens} टोकन · {tools} टूल",
  "settings.usage.heatmapDescription":
    "सबसे व्यस्त दिन {day} था, जब लगभग {tokens} टोकन इस्तेमाल हुए।",
  "settings.usage.heatmapTitle": "टोकन गतिविधि",
  "settings.usage.heatmapToolCell": "{date}\n{tokens} टोकन · {tools} टूल",
  "settings.usage.heatmapWeeklyCell":
    "{date} वाला सप्ताह\n{tokens} टोकन · {turns} संदेश",
  "settings.usage.heatmapWeeklyToolCell":
    "{date} वाला सप्ताह\n{tokens} टोकन · {tools} टूल",
  "settings.usage.lastRefreshTime": "पिछला रीफ़्रेश: {time}",
  "settings.usage.lifetimePeakTokens": "टोकन की अधिकतम संख्या",
  "settings.usage.lifetimeTotalTokens": "कुल टोकन",
  "settings.usage.loadingTitle": "उपयोग की गणना हो रही है",
  "settings.usage.longestSession": "सबसे लंबा सेशन",
  "settings.usage.longestStreak": "सर्वाधिक लगातार सक्रिय दिन",
  "settings.usage.messages": "संदेश",
  "settings.usage.modelChart.cachedInput": "कैश किया गया",
  "settings.usage.modelChart.input": "इनपुट",
  "settings.usage.modelChart.other": "अन्य मॉडल",
  "settings.usage.modelChart.output": "आउटपुट",
  "settings.usage.modelChart.remoteTokens": "model-usage API से",
  "settings.usage.modelChart.uncachedInput": "कैश नहीं किया गया",
  "settings.usage.modelChartDescription":
    "फ़िलहाल {model} की हिस्सेदारी सबसे ज़्यादा है, लगभग {share}।",
  "settings.usage.modelChartTitle": "मॉडल उपयोग",
  "settings.usage.modelUsageTitle": "मॉडल उपयोग",
  "settings.usage.peakHour": "सबसे व्यस्त घंटा",
  "settings.usage.peakHourTokens": "{tokens} टोकन",
  "settings.usage.quotaTitle": "शेष कोटा",
  "settings.usage.range.30d": "पिछले 30 दिन",
  "settings.usage.range.7d": "पिछले 7 दिन",
  "settings.usage.range.all": "अब तक",
  "settings.usage.refresh": "रीफ़्रेश करें",
  "settings.usage.remoteTokenHint": "चुने गए प्रोवाइडर के मॉडल उपयोग API से",
  "settings.usage.sectionDescription":
    "ये आँकड़े ऐप के लोकल सेशन इतिहास पर आधारित हैं।",
  "settings.usage.sectionDescriptionRemote":
    "टोकन और टूल के वास्तविक उपयोग के आँकड़े चुने गए प्रोवाइडर के मॉनिटरिंग API से सिंक होते हैं।",
  "settings.usage.sectionTitle": "उपयोग के आँकड़े",
  "settings.usage.sessions": "सेशन",
  "settings.usage.sourceProvider": "स्रोत: {provider}",
  "settings.usage.timesUnit": " बार",
  "settings.usage.tokenTotal": "कुल टोकन उपयोग",
  "settings.usage.tokenUnit": "टोकन",
  "settings.usage.toolCallsEmpty": "इस अवधि में कोई टूल कॉल नहीं हुई",
  "settings.usage.toolCallsTotal": "टूल कॉल",
  "settings.usage.toolCallsUnit": "कॉल",
  "settings.usage.toolChartDescription":
    "चुने गए प्रोवाइडर के टूल उपयोग API से Network Search / Web Reader / Zread की कॉल संख्या।",
  "settings.usage.toolChartTitle": "टूल के अनुसार उपयोग",
  "settings.usage.toolUsageTitle": "टूल उपयोग",
  "settings.usage.totalTokens": "टोकन उपयोग",
  "settings.usage.totalUsageDuration": "उपयोग की कुल अवधि",
  "settings.usage.trendsTitle": "उपयोग के रुझान",
  "settings.usage.unknownModel": "अज्ञात मॉडल",
  "settings.usageDataRetention": "उपयोग डेटा प्रतिधारण",
  "settings.usageDataRetention.option.180": "180 दिन",
  "settings.usageDataRetention.option.30": "30 दिन",
  "settings.usageDataRetention.option.365": "365 दिन",
  "settings.usageDataRetention.option.90": "90 दिन",
  "settings.usageDataRetention.option.forever": "हमेशा रखें",
  "settings.usageDataRetention.saveError":
    "उपयोग डेटा प्रतिधारण सहेजा नहीं जा सका।",
  "settings.usageDataRetentionDescription":
    "मॉडल अनुरोधों, टर्न और टूल कॉल के उपयोग विवरण कितने समय रखे जाएँ। हमेशा रखने से समय के साथ डिस्क उपयोग बढ़ता है; सीमित अवधि में पुराने रिकॉर्ड अगली उपयोग-लेखन पर हटा दिए जाते हैं और बदलाव अगले एजेंट स्टार्ट के बाद लागू होता है।",
  "settings.usageDescription":
    "लोकल सेशन की गतिविधि और मॉडल उपयोग के अनुमानित कुल आँकड़े देखें।",
  "settings.usageTitle": "उपयोग के आँकड़े",
  "settings.voice.autoSend": "स्वतः भेजें",
  "settings.voice.autoSendHint.auto":
    "ट्रांसक्रिप्ट तैयार होते ही भेज दिया जाता है — मानो आपने स्वयं भेजा हो। अगर आप देख नहीं रहे, तो गलत सुना गया संदेश जा चुका है।",
  "settings.voice.autoSendHint.autoWithUndo":
    "ट्रांसक्रिप्ट {seconds} सेकंड बाद भेजा जाता है। तब तक इनपुट बॉक्स के ऊपर पूर्ववत करें पट्टी दिखती है; पूर्ववत दबाएँ और कुछ नहीं भेजा जाता (टेक्स्ट इनपुट बॉक्स में रहता है)।",
  "settings.voice.autoSendHint.confirm":
    "ट्रांसक्रिप्ट केवल इनपुट बॉक्स में डाला जाता है; भेजने के लिए आप दबाते हैं। गलत सुने शब्द अब भी सुधारे जा सकते हैं, और क्या भेजना है यह हमेशा आप तय करते हैं।",
  "settings.voice.autoSendOption.auto": "स्वतः भेजें",
  "settings.voice.autoSendOption.autoWithUndo":
    "पूर्ववत करने की विंडो के साथ स्वतः भेजें",
  "settings.voice.autoSendOption.confirm":
    "केवल डालें, पुष्टि की प्रतीक्षा करें (डिफ़ॉल्ट)",
  "settings.voice.autoSendWarn.auto":
    "यह सामग्री सीधे मॉडल को भेजता है: गलत सुने शब्द, या अधूरा बोला गया वाक्य, पुष्टि के लिए नहीं रोका जाता।",
  "settings.voice.autoSendWarn.autoWithUndo":
    "भेजा गया संदेश बातचीत से वापस नहीं खींचा जा सकता — यहाँ “पूर्ववत” का अर्थ भेजने से पहले इरादा बदलना है, और विंडो बंद होते ही संदेश जा चुका होता है।",
  "settings.voice.description":
    "कौन सा प्रदाता माइक्रोफ़ोन इनपुट को ट्रांसक्राइब करता है, आप कौन सी भाषा बोलते हैं, और क्या ट्रांसक्रिप्ट आपकी ओर से भेजा जाए। दोनों ट्रांसक्रिप्शन फ़ील्ड “स्वतः” पर रखें तो रूटिंग क्षमता से होती है और भाषा अपने आप पहचानी जाती है।",
  "settings.voice.destination": "आपकी रिकॉर्डिंग कहाँ जाती है",
  "settings.voice.destination.lan":
    "आपकी रिकॉर्डिंग केवल निजी-नेटवर्क एंडपॉइंट {host} पर जाती है; यह आपका नेटवर्क कभी नहीं छोड़ती।",
  "settings.voice.destination.machine":
    "आपकी रिकॉर्डिंग केवल स्थानीय एंडपॉइंट {host} पर जाती है; यह इस मशीन से कभी नहीं निकलती।",
  "settings.voice.destination.providers":
    "आपकी रिकॉर्डिंग आपके कॉन्फ़िगर किए ट्रांसक्रिप्शन प्रदाताओं में से एक पर अपलोड होगी: {labels}।",
  "settings.voice.destination.public": "आपकी रिकॉर्डिंग {host} पर अपलोड होगी।",
  "settings.voice.destinationFact":
    "ट्रांसक्रिप्शन के दौरान रिकॉर्डिंग थोड़ी देर आपके कार्यक्षेत्र के .quin/voice/ फ़ोल्डर में लिखी जाती है और ट्रांसक्रिप्शन खत्म होते ही हटा दी जाती है, चाहे सफल हो या विफल। Quin Work कोई प्रति नहीं रखता और कुछ भी आगे नहीं भेजता।",
  "settings.voice.dictation.hold": "डिक्टेशन के लिए दबाए रखें",
  "settings.voice.dictation.holdHint":
    "इनपुट बॉक्स में डिक्टेट करने के लिए ऐप के भीतर दबाए रखें",
  "settings.voice.dictation.recording": "कोई शॉर्टकट दबाएँ…",
  "settings.voice.dictation.title": "डिक्टेशन",
  "settings.voice.dictation.toggle": "डिक्टेशन शॉर्टकट टॉगल करें",
  "settings.voice.dictation.toggleHint":
    "डिक्टेट शुरू करने के लिए एक बार दबाएँ, रोकने के लिए फिर दबाएँ",
  "settings.voice.dictation.unset": "सेट नहीं",
  "settings.voice.globalHotkey": "वैश्विक हॉटकी",
  "settings.voice.globalHotkey.status.failed":
    "पंजीकरण अनुरोध विफल रहा। पुनः प्रयास करें।",
  "settings.voice.globalHotkey.status.invalid":
    "सहेजा गया संयोजन अमान्य है (कम से कम एक मॉडिफ़ायर चाहिए), कुछ भी पंजीकृत नहीं हुआ।",
  "settings.voice.globalHotkey.status.invalidKey":
    "यह संयोजन स्वीकार्य नहीं है, इसलिए कुछ भी पंजीकृत नहीं हुआ।",
  "settings.voice.globalHotkey.status.needKey":
    "अभी कोई संयोजन दर्ज नहीं हुआ, कुछ भी पंजीकृत नहीं हुआ।",
  "settings.voice.globalHotkey.status.off": "बंद",
  "settings.voice.globalHotkey.status.registered": "{hotkey} पंजीकृत",
  "settings.voice.globalHotkey.status.unavailable":
    "यह संयोजन सिस्टम या किसी अन्य ऐप ने ले रखा है, इसलिए पंजीकृत नहीं हुआ। कोई दूसरा आज़माएँ।",
  "settings.voice.globalHotkey.status.unregistered": "अभी पंजीकृत नहीं।",
  "settings.voice.globalHotkeyClearAria": "वैश्विक हॉटकी साफ़ करें",
  "settings.voice.globalHotkeyDisabledHint":
    "टॉगल बंद रहने पर कोई सिस्टम-व्यापी शॉर्टकट पंजीकृत नहीं होता।",
  "settings.voice.globalHotkeyHint":
    "चालू होने पर यह संयोजन ऐप के फ़ोकस में न होने पर भी (आप दूसरी विंडो में हों) वॉइस इनपुट शुरू या बंद करता है। डिफ़ॉल्ट रूप से बंद।",
  "settings.voice.globalHotkeyKey": "कुंजी संयोजन",
  "settings.voice.globalHotkeyKeyHint":
    "रिकॉर्ड पर क्लिक करें और संयोजन एक बार दबाएँ। इसमें कम से कम एक मॉडिफ़ायर (Ctrl / Cmd / Alt) चाहिए, जैसे Ctrl+Shift+V।",
  "settings.voice.globalHotkeyPendingSave": "सहेजने के बाद लागू होगा।",
  "settings.voice.globalHotkeyPrivacy":
    "ऐप के फ़ोकस में न होने पर यह संयोजन दबाने से रिकॉर्डिंग शुरू होती है; ऑडियो अब भी केवल उसी ट्रांसक्रिप्शन सेवा को जाता है जो आपने कॉन्फ़िगर की है।",
  "settings.voice.globalHotkeyRecord": "रिकॉर्ड करें",
  "settings.voice.globalHotkeyRecording": "कुंजियाँ दबाएँ…",
  "settings.voice.globalHotkeyRecordingHint":
    "रद्द करने के लिए Esc · साफ़ करने के लिए Backspace",
  "settings.voice.language": "बोली जाने वाली भाषा",
  "settings.voice.languageAuto": "स्वतः पहचानें",
  "settings.voice.languageHint":
    "स्वतः पहचान छोटे वाक्यांशों को गलत पढ़ती है (जैसे “इसे दो कॉलम में बनाओ”); अपनी सामान्य भाषा तय करना अधिक भरोसेमंद है।",
  "settings.voice.microphone": "माइक्रोफ़ोन",
  "settings.voice.microphoneDefault": "सिस्टम डिफ़ॉल्ट",
  "settings.voice.microphoneHint": "वॉइस इनपुट डिक्टेशन के लिए उपयोग होता है",
  "settings.voice.provider": "ट्रांसक्रिप्शन प्रदाता",
  "settings.voice.providerAuto": "स्वतः (क्षमता से रूट करें)",
  "settings.voice.providerEmpty":
    "अभी किसी प्रदाता में “स्पीच से टेक्स्ट” क्षमता चालू नहीं है। मॉडल प्रदाताओं में किसी एक के लिए इसे चालू करें, अन्यथा वॉइस इनपुट काम नहीं कर सकता।",
  "settings.voice.providerHint":
    "केवल वे प्रदाता दिखाता है जिनमें मॉडल प्रदाताओं में “स्पीच से टेक्स्ट” क्षमता चालू है।",
  "settings.voice.saved":
    "सहेजा गया — अगली रिकॉर्डिंग या पढ़कर सुनाने पर लागू।",
  "settings.voice.speed": "गति",
  "settings.voice.speedAuto": "स्वतः",
  "settings.voice.speedHint":
    "पढ़कर सुनाने के लिए प्लेबैक गति गुणक; प्रदाता के डिफ़ॉल्ट के लिए खाली छोड़ें।",
  "settings.voice.synthesisProvider": "स्पीच प्रदाता",
  "settings.voice.synthesisProviderEmpty":
    "अभी किसी प्रदाता में “स्पीच सिंथेसिस” क्षमता चालू नहीं है। मॉडल प्रदाताओं में किसी एक के लिए इसे चालू करें, अन्यथा पढ़कर सुनाना काम नहीं कर सकता।",
  "settings.voice.synthesisProviderHint":
    "केवल वे प्रदाता दिखाता है जिनमें मॉडल प्रदाताओं में “स्पीच सिंथेसिस” क्षमता चालू है।",
  "settings.voice.local.title": "स्थानीय ट्रांसक्रिप्शन",
  "settings.voice.local.remoteProvider": "रिमोट प्रदाता",
  "settings.voice.local.remotePreset.deepseek": "DeepSeek ASR",
  "settings.voice.local.remotePreset.siliconflow": "SiliconFlow (SenseVoice)",
  "settings.voice.local.remotePreset.groq": "Groq (Whisper Turbo)",
  "settings.voice.local.remotePreset.openai": "OpenAI Transcribe",
  "settings.voice.local.remotePreset.custom": "OpenAI-संगत / स्व-होस्टेड",
  "settings.voice.local.remoteTest": "कनेक्शन परीक्षण",
  "settings.voice.local.remoteSave": "सहेजें और लागू करें",
  "settings.voice.local.remoteSaved": "सहेजा गया",
  "settings.voice.local.remoteModelCustom": "कस्टम…",
  "settings.voice.local.remoteBaseUrlRequired": "API पता दर्ज करें",
  "settings.voice.local.remoteTestUnavailable":
    "इस प्लेटफ़ॉर्म पर कनेक्शन परीक्षण उपलब्ध नहीं है",
  "settings.voice.local.remoteProtocol": "इंटरफ़ेस प्रोटोकॉल",
  "settings.voice.local.remoteProtocolOpenai": "OpenAI-संगत",
  "settings.voice.local.remoteProtocolDeepseek": "DeepSeek",
  "settings.voice.local.remoteBaseUrl": "API पता",
  "settings.voice.local.remoteBaseUrlHint":
    "मूल साइट, …/v1 या पूरा एंडपॉइंट दे सकते हैं। OpenAI-संगत /audio/transcriptions पर और DeepSeek /v1/tools/asr पर अनुरोध करता है।",
  "settings.voice.local.remoteApiKey": "API कुंजी",
  "settings.voice.local.remoteApiKeyHint":
    "इस डिवाइस के एन्क्रिप्टेड क्रेडेंशियल में सहेजी जाती है, सेटिंग फ़ाइल में नहीं।",
  "settings.voice.local.remoteApiKeySaved": "सहेजी गई (बदलने के लिए नया मान दर्ज करें)",
  "settings.voice.local.remoteModel": "मॉडल",
  "settings.voice.local.remoteModelHint":
    "उदा. whisper-1, FunAudioLLM/SenseVoiceSmall; खाली छोड़ें तो सर्वर तय करेगा।",
  "settings.voice.local.remoteDirectDescription":
    "रिमोट ASR सीधे ऊपर दिए एंडपॉइंट को कॉल करता है: रिकॉर्डिंग वहाँ अपलोड होती है, लगभग {timeout} सेकंड में टाइमआउट होती है और परिणाम इनपुट बॉक्स में भर जाता है।",
  "settings.voice.local.recommendation":
    "रोज़मर्रा की चीनी, अंग्रेज़ी, जापानी, कोरियाई या कैंटोनीज़ बैठकों के लिए SenseVoice को प्राथमिकता दें (पूर्ण विराम चिह्न, सबसे तेज़)। रूसी, जर्मन, फ़्रेंच जैसी कम आम भाषाओं के लिए Whisper पर स्विच करें।",
  "settings.voice.local.remoteProviderHint":
    "केवल वे प्रदाता दिखाता है जिनका API एंडपॉइंट कॉन्फ़िगर है। रिमोट ट्रांसक्रिप्शन उनके OpenAI-संगत /audio/transcriptions एंडपॉइंट पर भेजा जाता है।",
  "settings.voice.local.tab.local": "स्थानीय पहचान",
  "settings.voice.local.tab.remote": "रिमोट ASR",
  "settings.voice.local.whisperBaseDescription":
    "99 भाषाएँ · हल्का और तेज़ · कम क्षमता वाले डिवाइस के लिए",
  "settings.voice.local.remoteDescription":
    "रिमोट ASR उस ट्रांसक्रिप्शन प्रदाता का उपयोग करता है जिसे आपने मॉडल सेटिंग्स में कॉन्फ़िगर किया है: रिकॉर्डिंग उस प्रदाता को अपलोड होती है और परिणाम इनपुट बॉक्स में भर जाता है।",
  "settings.voice.local.sensevoiceDescription":
    "चीनी, अंग्रेज़ी, जापानी, कोरियाई और कैंटोनीज़ के लिए सर्वोत्तम · पूर्ण विराम चिह्न · बहुत तेज़",
  "settings.voice.local.whisperDescription":
    "99 भाषाएँ · अधिक सटीक · बड़ा आकार",
  "settings.voice.local.inUse": "उपयोग में",
  "settings.voice.local.use": "उपयोग करें",
  "settings.voice.local.description":
    "ऑडियो केवल इस डिवाइस पर प्रोसेस होता है और बाहर नहीं भेजा जाता। पहली बार उपयोग करने पर इंजन और मॉडल (लगभग 200–300 MB) डाउनलोड होते हैं; स्थानीय पहचान विफल होने पर Quin ट्रांसक्रिप्शन प्रदाता पर वापस जाता है और कारण दिखाता है।",
  "settings.voice.local.enabled": "स्थानीय ट्रांसक्रिप्शन सक्षम करें",
  "settings.voice.local.model": "पहचान मॉडल",
  "settings.voice.local.ready": "तैयार · {size}",
  "settings.voice.local.download": "डाउनलोड करें और सक्षम करें",
  "settings.voice.local.remove": "हटाएँ ({size} मुक्त करें)",
  "settings.voice.local.enginePath": "इंजन फ़ोल्डर (खाली = डिफ़ॉल्ट)",
  "settings.voice.title": "आवाज़",

  "settings.meeting.title": "मीटिंग सहायक",
  "settings.meeting.detectEnabled": "मीटिंग ऐप मिलने पर सूचित करें",
  "settings.meeting.detectEnabledHint": "पहचान केवल सिस्टम माइक्रोफ़ोन उपयोग की स्थिति पढ़ती है; «रिकॉर्डिंग शुरू करें» दबाने तक कोई ऑडियो नहीं लिया जाता।",
  "settings.meeting.cooldown": "सूचना कूलडाउन",
  "settings.meeting.cooldownHint": "कूलडाउन के दौरान उसी ऐप के लिए दोबारा सूचना नहीं।",
  "settings.meeting.cooldownOption": "{minutes} मिनट",
  "settings.meeting.systemAudio": "सिस्टम ऑडियो कैप्चर करें",
  "settings.meeting.systemAudioHint": "दूर के प्रतिभागियों को भी रिकॉर्ड करता है; अनुमति न होने पर केवल माइक्रोफ़ोन।",
  "settings.meeting.retention": "इतिहास रखरखाव",
  "settings.meeting.retentionHint": "अवधि पूरी होने पर समाप्त मीटिंग अपने-आप साफ़ हो जाती हैं (कैप्शन व सारांश सहित)।",
  "settings.meeting.retentionForever": "हमेशा रखें",
  "settings.meeting.retentionDays": "{days} दिन",
  "settings.meeting.extraAppsHint": "वैकल्पिक: ऊपर सूचीबद्ध न होने वाले मीटिंग सॉफ़्टवेयर के लिए कॉमा-पृथक प्रोसेस नाम।",
  "settings.meeting.apps": "पहचाने जाने वाले मीटिंग ऐप",
  "settings.meeting.appsHint": "चुना गया ऐप माइक्रोफ़ोन उपयोग करे तो सूचना मिलती है; केवल सूचना, कभी स्वतः रिकॉर्ड नहीं।",
  "settings.meeting.extraAppsAdvanced": "कस्टम ऐप (उन्नत)",
  "settings.meeting.engine": "स्थानीय वाक् इंजन",

  "settings.meeting.engineHint": "लाइव कैप्शन आपके कॉन्फ़िगरेशन का पालन करते हैं: स्थानीय ट्रांसक्रिप्शन चालू होने पर स्थानीय इंजन तैयार होना चाहिए; अन्यथा “वाक् पहचान (ASR)” क्षमता वाला मॉडल प्रदाता उपयोग होता है। तैयार न होने पर भी रिकॉर्ड कर सकते हैं, पर कैप्शन नहीं बनेंगे।",
  "settings.meeting.engineRecheck": "इंजन फिर से जाँचें",

  "settings.meeting.engineStatus.ready": "तैयार",
  "settings.meeting.engineStatus.missing": "तैयार नहीं",
  "settings.meeting.engineStatus.checking": "जाँच हो रही है",  "settings.meeting.appsAll": "सभी ऐप",
  "settings.meeting.appsSelected": "{count} चयनित",
  "settings.meeting.appsNone": "कुछ नहीं चयनित",
  "settings.meeting.appsSelectAll": "सभी चुनें",
  "settings.meeting.appsClear": "साफ़ करें",  "settings.meeting.engineChecking": "इंजन स्थिति जाँची जा रही है…",
  "settings.meeting.engineReady": "तैयार: मीटिंग में लाइव कैप्शन बनेंगे।",
  "settings.meeting.engineMissing": "तैयार नहीं: रिकॉर्ड कर सकते हैं, कैप्शन नहीं। «वॉइस» में स्थानीय ट्रांसक्रिप्शन चालू करें या «मॉडल» में मॉडल के लिए वाक् पहचान (ASR) चुनें।",
  "settings.meeting.privacy": "गोपनीयता: ऑडियो स्थानीय रूप से संसाधित होता है, कभी सहेजा नहीं जाता; रिकॉर्ड स्थानीय डेटाबेस में रहते हैं।",
  "settings.meeting.micDevice": "मीटिंग माइक्रोफ़ोन",
  "settings.meeting.micDeviceHint": "मीटिंग कैप्चर के लिए माइक्रोफ़ोन; खाली छोड़ने पर वॉइस इनपुट सेटिंग या सिस्टम डिफ़ॉल्ट माना जाता है",
  "settings.meeting.language": "पहचान भाषा",
  "settings.meeting.languageHint": "स्थानीय पहचान भाषा स्वतः तय करती है; रिमोट ASR इस संकेत का उपयोग करता है",
  "settings.meeting.languageAuto": "स्वतः",
  "settings.meeting.languageOption.zh": "चीनी",
  "settings.meeting.languageOption.en": "English",
  "settings.meeting.languageOption.ja": "जापानी",
  "settings.meeting.languageOption.ko": "कोरियाई",
  "settings.meeting.languageOption.yue": "कैंटोनीज़",
  "settings.meeting.speakerGuess": "AI वक्ता का नाम अनुमान लगाए",
  "settings.meeting.speakerGuessHint": "मीटिंग समाप्त होने पर वर्तमान मुख्य मॉडल परिचय/संबोधन जैसे संकेतों से नाम का अनुमान लगाता है (केवल ट्रांसक्रिप्ट टेक्स्ट भेजता है; कभी भी बंद किया जा सकता है)",
  "settings.meeting.speakerDisplay": "वक्ता प्रदर्शन",
  "settings.meeting.speakerDisplayHint": "कैप्शन में वक्ताओं के प्रदर्शन का तरीका",
  "settings.meeting.speakerModel": "वक्ता पहचान मॉडल",
  "settings.meeting.speakerModelMissing": "वक्ता पहचान मॉडल (CAM++) डाउनलोड नहीं है, इसलिए वक्ता क्लस्टरिंग उपलब्ध नहीं है। इसे डाउनलोड करने के लिए दाईं ओर का बटन दबाएँ, या वॉइस › स्थानीय ट्रांसक्रिप्शन में इंजन दोबारा डाउनलोड करें।",
  "settings.meeting.speakerModelDownload": "वक्ता पहचान मॉडल डाउनलोड करें",
  "settings.meeting.speakerModelDownloading": "डाउनलोड हो रहा है…",
  "settings.meeting.speakerModelFailed": "डाउनलोड विफल: {error}",
  "settings.meeting.speakerDisplay.name": "नाम",
  "settings.meeting.speakerDisplay.nameNumber": "नाम (वक्ता N)",
  "settings.meeting.speakerDisplay.number": "केवल संख्या",
  "settings.meeting.echoDedupe": "प्रतिध्वनि डिडुप्लीकेशन",
  "settings.meeting.echoDedupeHint": "स्पीकर पर माइक्रोफ़ोन रिमोट आवाज़ दोबारा पकड़ता है; डुप्लिकेट स्थानीय कैप्शन छोड़ दिए जाते हैं",
  "settings.meeting.autoEnd": "काटने पर स्वतः समाप्त",
  "settings.meeting.autoEndHint": "मीटिंग ऐप काटने के 30 सेकंड बाद रिकॉर्डिंग स्वतः समाप्त होती है (रद्द किया जा सकता है)",
  "settings.meeting.incrementalSummary": "लाइव वृद्धिशील सारांश",
  "settings.meeting.incrementalSummaryHint": "रिकॉर्डिंग के दौरान हर मिनट नए ट्रांसक्रिप्ट से सारांश ताज़ा होता है (मॉडल को कई बार कॉल करता है)",
  "settings.meeting.platformNote": "Windows पर सिस्टम माइक्रोफ़ोन उपयोग से सटीक पहचान होती है; macOS/Linux पर पहला संस्करण ज्ञात मीटिंग ऐप प्रोसेस के आधार पर सूचित करता है।",  "settings.voice.undoSeconds": "पूर्ववत विंडो",
  "settings.voice.undoSecondsHint":
    "स्वतः भेजने से पहले इरादा बदलने का समय, 1–30 सेकंड। केवल “पूर्ववत करने की विंडो के साथ स्वतः भेजें” पर लागू।",
  "settings.voice.voice": "स्वर",
  "settings.voice.voiceHint":
    "आपके प्रदाता का स्वर नाम (जैसे alloy)। नाम प्रदाता के अनुसार भिन्न होते हैं, इसलिए यह मुक्त टेक्स्ट है; प्रदाता के डिफ़ॉल्ट स्वर के लिए खाली छोड़ें।",
  "settings.voice.voicePlaceholder": "खाली = प्रदाता का डिफ़ॉल्ट स्वर",
  "settings.webPush": "ब्राउज़र पुश",
  "settings.webPushDenied":
    "ब्राउज़र ने सूचना अनुमति अस्वीकार की। साइट सेटिंग में सूचनाएँ अनुमत करें, फिर पुनः प्रयास करें।",
  "settings.webPushDescription":
    "चालू होने पर पेज बैकग्राउंड में होने पर भी सत्र की प्रगति सिस्टम सूचनाओं में दिखती है। सूचना पर क्लिक करने से उस सत्र पर वापस आते हैं।",
  "settings.webPushFailed":
    "पुश सूचनाएँ चालू नहीं हो सकीं। कृपया पुनः प्रयास करें।",
  "settings.webPushServerUnavailable":
    "पुश कुंजी के लिए सर्वर से संपर्क नहीं हो सका। सुनिश्चित करें कि आप इस सर्वर में साइन इन हैं, फिर पुनः प्रयास करें।",
  "settings.webPushUnsupported":
    "यह ब्राउज़र या वातावरण पुश सूचनाओं का समर्थन नहीं करता।",
  "settings.workspaceFileSearch.description":
    "वर्कस्पेस में फ़ाइल खोज का दायरा तय करने के लिए .quinignore के नियम संपादित करें (gitignore सिंटैक्स)। सहेजने के बाद नियम अगली खोज से लागू होंगे।",
  "settings.workspaceFileSearch.editorLabel":
    "वर्कस्पेस खोज से फ़ाइलें बाहर रखने के नियमों का एडिटर",
  "settings.workspaceFileSearch.loadFailed":
    "फ़ाइलें बाहर रखने के नियम लोड नहीं हो सके। लॉग जाँचें",
  "settings.workspaceFileSearch.noWorkspace":
    "कोई वर्कस्पेस खुला नहीं है, इसलिए खोज से फ़ाइलें बाहर रखने के नियम सेट नहीं किए जा सकते।",
  "settings.workspaceFileSearch.restoreDefaults": "डिफ़ॉल्ट नियम बहाल करें",
  "settings.workspaceFileSearch.resync": ".gitignore से सिंक करें",
  "settings.workspaceFileSearch.reveal": "फ़ाइल का स्थान दिखाएँ",
  "settings.workspaceFileSearch.revealHint":
    "पहले सहेजें। .quinignore वर्कस्पेस के रूट फ़ोल्डर में मिलेगी",
  "settings.workspaceFileSearch.save": "सहेजें",
  "settings.workspaceFileSearch.saveFailed": "सहेजा नहीं जा सका। लॉग जाँचें",
  "settings.workspaceFileSearch.saved":
    "नियम सहेज लिए गए। अगली खोज से लागू होंगे",
  "settings.workspaceFileSearch.templateHint":
    ".quinignore अभी मौजूद नहीं है। नीचे शुरुआती सामग्री का प्रीव्यू है (.gitignore की कॉपी और डिफ़ॉल्ट रूप से बाहर रखने के नियम)। यह सामग्री सहेजने पर ही वर्कस्पेस में लिखी जाएगी।",
  "settings.workspaceFileSearch.title": "वर्कस्पेस में खोज का दायरा",
  "settings.workspaceFileSearch.transformFailed":
    "सेक्शन पर कार्रवाई लागू नहीं हो सकी। लॉग जाँचें",
  "settings.workspaceFileSearch.unsaved": "बदलाव सहेजे नहीं गए हैं",
  "settings.wrapLongLines": "लंबी लाइनें रैप करें",
  "settings.wrapLongLinesDescription": "कोड की लंबी लाइनें अपने आप रैप करें।",
  "settingsSync.action.finish": "Quin इस्तेमाल करना शुरू करें",
  "settingsSync.action.importSelected": "चुने गए आइटम इम्पोर्ट करें",
  "settingsSync.action.importing": "इम्पोर्ट हो रहा है...",
  "settingsSync.action.rescan": "फिर से स्कैन करें",
  "settingsSync.action.rescanning": "स्कैन हो रहा है...",
  "settingsSync.action.skip": "अभी नहीं",
  "settingsSync.agent.agents": "साझा .agents",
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
  "settingsSync.agent.quin": "Quin Work एजेंट",
  "settingsSync.agent.qwenCode": "Qwen Code",
  "settingsSync.agent.roo": "Roo Code",
  "settingsSync.agent.trae": "Trae",
  "settingsSync.agent.traeCn": "Trae CN",
  "settingsSync.agent.windsurf": "Windsurf",
  "settingsSync.category.default.description":
    "इम्पोर्ट की जा सकने वाली सेटिंग्स।",
  "settingsSync.category.providers": "मॉडल प्रोवाइडर",
  "settingsSync.category.providers.description": "मॉडल और क्रेडेंशियल",
  "settingsSync.category.skills": "स्किल",
  "settingsSync.category.skills.description":
    "बाहरी एजेंटों के लोकल SKILL.md वर्कफ़्लो कॉपी करें",
  "settingsSync.complete.finished": "इम्पोर्ट की प्रक्रिया पूरी हो गई है।",
  "settingsSync.complete.summary":
    "{successCount} आइटम इम्पोर्ट हुए, {skippedCount} छोड़े गए और {failedCount} का इम्पोर्ट विफल रहा।",
  "settingsSync.complete.title": "सेटिंग्स का इम्पोर्ट पूरा हुआ",
  "settingsSync.dialog.description":
    "केवल वे आइटम इम्पोर्ट होंगे जो पहले से मौजूद नहीं हैं। मौजूदा सेटिंग्स अपने आप छोड़ दी जाएँगी।",
  "settingsSync.dialog.title": "सेटिंग्स इम्पोर्ट करें",
  "settingsSync.discovery.agentCount": "मिले एजेंट: {count}",
  "settingsSync.discovery.categoryCount": "मिली श्रेणियाँ: {count}",
  "settingsSync.discovery.continue": "जारी रखें",
  "settingsSync.discovery.description":
    "इम्पोर्ट की जा सकने वाली एजेंट सेटिंग्स अब अपने आप स्कैन नहीं होतीं।",
  "settingsSync.discovery.error": "स्कैन विफल रहा: {error}",
  "settingsSync.discovery.helper":
    "सिर्फ़ वे आइटम इम्पोर्ट होंगे जो अभी मौजूद नहीं हैं। आपकी मौजूदा Quin सेटिंग्स ओवरराइट नहीं होंगी।",
  "settingsSync.discovery.title": "इम्पोर्ट की जा सकने वाली सेटिंग्स मिलीं",
  "settingsSync.importing.currentTask": "अभी: {agent} / {category}",
  "settingsSync.importing.finalizing":
    "इम्पोर्ट के नतीजों को अंतिम रूप दिया जा रहा है...",
  "settingsSync.importing.progressLabel": "कुल प्रगति",
  "settingsSync.importing.summary.failed": "विफल: {count}",
  "settingsSync.importing.summary.skipped": "छोड़े गए: {count}",
  "settingsSync.importing.summary.success": "पूरे हुए: {count}",
  "settingsSync.importing.title": "सेटिंग्स इम्पोर्ट हो रही हैं",
  "settingsSync.selection.clearAll": "सभी का चयन हटाएँ",
  "settingsSync.selection.reloading":
    "इम्पोर्ट की जा सकने वाली सेटिंग्स रीफ़्रेश हो रही हैं...",
  "settingsSync.selection.selectAll": "सभी चुनें",
  "settingsSync.selection.selectedCategoryCount": "चयनित: {count}",
  "settingsSync.status.failed": "विफल",
  "settingsSync.status.pending": "लंबित",
  "settingsSync.status.running": "इम्पोर्ट जारी है",
  "settingsSync.status.skipped": "छोड़ दिया गया",
  "settingsSync.status.success": "पूरा हुआ",
  "settingsSync.unit.categoryCount": "{count} श्रेणियाँ",
  "settingsSync.unit.itemCount": "{count} आइटम",
  "sidePane.addTab": "टैब जोड़ें",
  "sidePane.attachmentPreview": "अटैचमेंट",
  "sidePane.closeAllTabs": "सभी टैब बंद करें",
  "sidePane.closeCurrentTab": "टैब बंद करें",
  "sidePane.closeOtherTabs": "अन्य टैब बंद करें",
  "sidePane.closePanel": "दायाँ पैनल बंद करें",
  "sidePane.closeTab": "{title} बंद करें",
  "sidePane.closedRelativeTime": "{time} बंद किया गया",
  "sidePane.collapse": "साइड पैनल समेटें",
  "sidePane.enterFullscreen": "पैनल फैलाएँ",
  "sidePane.exitFullscreen": "पैनल बहाल करें",
  "sidePane.expand": "साइड पैनल फैलाएँ",
  "sidePane.fileTree": "फ़ाइलें",
  "sidePane.fullView.collapseMessages": "संदेश समेटें",
  "sidePane.fullView.enter": "फ़ुल व्यू खोलें",
  "sidePane.fullView.exit": "फ़ुल व्यू से बाहर निकलें",
  "sidePane.fullView.expandMessages": "संदेश फैलाएँ",
  "sidePane.fullView.handle":
    "जगह बदलने के लिए खींचें · विकल्प देखने के लिए क्लिक करें",
  "sidePane.fullView.minimize": "एडिटर छोटा करें",
  "sidePane.fullView.openAnswer": "संदेश दिखाएँ",
  "sidePane.fullView.openConversation": "फ़ुल व्यू में खोलें",
  "sidePane.fullView.restore": "एडिटर को पिछले आकार में लाएँ",
  "sidePane.fullView.statusIdle": "निष्क्रिय",
  "sidePane.fullView.statusRunning": "चल रहा है",
  "sidePane.launcher.browser":
    "वेबसाइटें ब्राउज़ करें और ऐप का प्रीव्यू देखें।",
  "sidePane.launcher.canvas": "कैनवास पर बातचीत के आर्टिफ़ैक्ट देखें।",
  "sidePane.launcher.developer-tools": "ऐप की जाँच करें और उसे डीबग करें।",
  "sidePane.launcher.review": "कोड के बदलावों और उनके Diff की समीक्षा करें।",
  "sidePane.launcher.selection-side-conversation":
    "साइड पैनल में बातचीत जारी रखें।",
  "sidePane.launcher.terminal": "कमांड रन करें और आउटपुट देखें।",
  "sidePane.maximize": "पैनल फैलाएँ",
  "sidePane.noTabsFound": "कोई टैब नहीं मिला।",
  "sidePane.openFile": "फ़ाइल खोलें",
  "sidePane.openFile.category": "फ़ाइलें",
  "sidePane.openFile.emptyQuery": "फ़ाइलें खोजने के लिए टाइप करें",
  "sidePane.openFileDescription":
    "मौजूदा वर्कस्पेस की कोई फ़ाइल साइड पैनल में खोलें।",
  "sidePane.openFileEmpty": "कोई फ़ाइल नहीं मिली।",
  "sidePane.openFileLoading": "फ़ाइलें लोड हो रही हैं...",
  "sidePane.openFilePlaceholder": "मौजूदा वर्कस्पेस में फ़ाइलें खोजें...",
  "sidePane.openPanel": "दायाँ पैनल खोलें",
  "sidePane.launcher.empty": "अभी कोई प्लगइन उपलब्ध नहीं",
  "sidePane.launcher.viewAllPlugins": "सभी प्लगइन देखें",
  "sidePane.newTab": "नया टैब",
  "sidePane.openTab": "नया टैब",
  "sidePane.openTabDescription": "साइड पैन में खोलने के लिए टैब चुनें।",
  "sidePane.openTabs": "खुले टैब",
  "sidePane.openedRelativeTime": "{time} खोला गया",
  "sidePane.pluginUi": "प्लगइन",
  "sidePane.recentlyClosedTabs": "हाल ही में बंद किए गए टैब",
  "sidePane.restoreSize": "पैनल की पिछली चौड़ाई बहाल करें",
  "sidePane.review": "समीक्षा",
  "sidePane.searchTabs": "टैब खोजें...",
  "sidePane.selectionChat": "साइड चैट",
  "sidePane.subagent": "सबएजेंट",
  "sidePane.subagentDirectory": "सबएजेंट",
  "sidePane.tabOverview": "टैब खोजें",
  "sidePane.time.daysAgo": "{count} दिन पहले",
  "sidePane.time.hoursAgo": "{count} घंटे पहले",
  "sidePane.time.justNow": "अभी",
  "sidePane.time.minutesAgo": "{count} मिनट पहले",
  "sidePane.workflowActor": "वर्कफ़्लो सबएजेंट",
  "sidePane.workflowArtifact": "आर्टिफ़ैक्ट",
  "sidePane.workflowDirectory": "वर्कफ़्लो रन",
  "sidePane.workflowRun": "वर्कफ़्लो रन",
  "sidePane.workflowScript": "स्क्रिप्ट के स्टेप",
  "sidebar.exportLogs": "लॉग एक्सपोर्ट करें",
  "sidebar.exportLogs.error": "लॉग एक्सपोर्ट नहीं हो सके: {error}",
  "sidebar.exportLogs.pending": "लॉग एक्सपोर्ट हो रहे हैं...",
  "sidebar.menu.community": "समुदाय",
  "sidebar.newTask": "नया टास्क",
  "sidebar.profile.accountId": "ID: {id}",
  "sidebar.profile.copyUserId": "यूज़र ID कॉपी करने के लिए क्लिक करें",
  "sidebar.profile.notLoggedIn": "कनेक्ट करें",
  "sidebar.profile.userIdCopied": "यूज़र ID कॉपी हो गई",
  "sidebar.profile.userIdCopyFailed": "कॉपी नहीं हो सकी। कृपया फिर कोशिश करें",
  "sidebar.settings.interfaceZoom": "इंटरफ़ेस ज़ूम",
  "sidebar.settings.locale.en-US": "अंग्रेज़ी",
  "sidebar.settings.locale.zh-CN": "सरलीकृत चीनी",
  "sidebar.settings.systemDefault": "सिस्टम डिफ़ॉल्ट",
  "sidebar.settings.theme.dark": "डार्क थीम",
  "sidebar.settings.theme.light": "लाइट थीम",
  "sidebar.settings.theme.zai-dark": "डार्क थीम",
  "sidebar.settings.theme.zai-light": "लाइट थीम",
  "sidebar.usage.plan.audienceIndividual": "व्यक्तिगत",
  "sidebar.usage.plan.audienceTeam": "टीम",
  "sidebar.usage.plan.codingPlanTitle": "Coding Plan",
  "sidebar.usage.plan.currentPlan": "प्लान का स्तर",
  "sidebar.usage.plan.expires": "रीसेट का समय",
  "sidebar.usage.plan.fiveHour": "5 घंटे",
  "sidebar.usage.plan.hidden": "प्रोवाइडर ने यह शेष कोटा छिपाया है",
  "sidebar.usage.plan.loading": "सिंक हो रहा है...",
  "sidebar.usage.plan.loginRequired": "प्लान का उपयोग देखने के लिए लॉगिन करें।",
  "sidebar.usage.plan.mcp": "Quin MCP",
  "sidebar.usage.plan.modelUsage": "मॉडल का उपयोग",
  "sidebar.usage.plan.noLimits": "कोटे का विवरण उपलब्ध नहीं है।",
  "sidebar.usage.plan.noPlan": "कोई सक्रिय Coding Plan नहीं है",
  "sidebar.usage.plan.noPlanShort": "कोई प्लान नहीं",
  "sidebar.usage.plan.notConfigured":
    "कोई कनेक्ट किया गया Coding Plan खाता नहीं मिला।",
  "sidebar.usage.plan.open": "और देखें",
  "sidebar.usage.plan.openStats": "उपयोग के आँकड़े",
  "sidebar.usage.plan.otherLimit": "कोटा",
  "sidebar.usage.plan.percentUsed": "{percent}% इस्तेमाल हुआ",
  "sidebar.usage.plan.planTypeValue": "प्लान: {plan}",
  "sidebar.usage.plan.quinMcp": "Quin Work MCP",
  "sidebar.usage.plan.quinMcpDescription":
    "Quin Work के अंतर्निहित प्लगइन MCP के लिए दैनिक कुल कोटा",
  "sidebar.usage.plan.realtime": "कोटा API से सिंक किया गया",
  "sidebar.usage.plan.refresh": "कोटा रीफ़्रेश करें",
  "sidebar.usage.plan.refreshing": "कोटा अपडेट हो रहा है",
  "sidebar.usage.plan.remaining": "शेष टूल कोटा",
  "sidebar.usage.plan.remainingShort": "{value} शेष",
  "sidebar.usage.plan.remainingValue": "शेष",
  "sidebar.usage.plan.resetAt": "{time} पर रीसेट होगा",
  "sidebar.usage.plan.timeLimit": "समय कोटा",
  "sidebar.usage.plan.title": "शेष कोटा",
  "sidebar.usage.plan.tokensLimit": "टोकन कोटा",
  "sidebar.usage.plan.toolCalls": "टूल कॉल",
  "sidebar.usage.plan.total": "कुल",
  "sidebar.usage.plan.unavailable":
    "प्लान के लाभों की जानकारी अभी उपलब्ध नहीं है।",
  "sidebar.usage.plan.updateFailed": "नेटवर्क में समस्या हो सकती है",
  "sidebar.usage.plan.updated": "कोटा अपडेट हो गया",
  "sidebar.usage.plan.weekly": "साप्ताहिक",
  "skin.blurPanel": "धुँधला काँच",
  "skin.browse": "ब्राउज़ करें…",
  "skin.clear": "साफ़ करें",
  "skin.description":
    "सक्षम होने पर वॉलपेपर इंटरफ़ेस के पीछे रहता है, हर क्षेत्र की अलग अपारदर्शिता, धुँधला काँच और गतिशील प्रभावों के साथ।",
  "skin.effect": "गतिशील प्रभाव",
  "skin.effect.aurora": "ध्रुवीय ज्योति",
  "skin.effect.none": "कोई नहीं",
  "skin.effect.snow": "बर्फ़",
  "skin.effect.stars": "ताराक्षेत्र",
  "skin.enabled": "स्किन सक्षम करें",
  "skin.export": "कॉन्फ़िगरेशन निर्यात करें",
  "skin.glow.brightness": "चमक",
  "skin.glow.collapse": "समेटें",
  "skin.glow.comet": "धूमकेतु मोड",
  "skin.glow.configure": "कॉन्फ़िगर करें…",
  "skin.glow.direction": "दिशा",
  "skin.glow.direction.alt": "आगे-पीछे",
  "skin.glow.direction.ccw": "वामावर्त",
  "skin.glow.direction.cw": "दक्षिणावर्त",
  "skin.glow.easing": "सहजता",
  "skin.glow.glowBlur": "चमक फैलाव",
  "skin.glow.glowOpacity": "चमक तीव्रता",
  "skin.glow.hotspot": "सक्रिय बिंदु",
  "skin.glow.hueCycle": "रंग चक्र",
  "skin.glow.idleBack": "निष्क्रिय वापसी विलंब",
  "skin.glow.mode.aurora": "ऑरोरा (तकनीकी)",
  "skin.glow.mode.custom": "कस्टम",
  "skin.glow.mode.lounge": "लाउंज (कोमल)",
  "skin.glow.mode.reactive": "प्रतिक्रियाशील (स्थिति के अनुसार)",
  "skin.glow.night": "रात्रि मंदन",
  "skin.glow.period": "अवधि",
  "skin.glow.presetName": "प्रीसेट नाम",
  "skin.glow.presetSave": "सहेजें",
  "skin.glow.presets": "मेरे प्रीसेट",
  "skin.glow.state.blur": "ब्लर पर मंद",
  "skin.glow.state.done": "पूर्ण होने पर चमक",
  "skin.glow.state.error": "त्रुटि स्पंदन",
  "skin.glow.state.focus": "फ़ोकस बढ़ावा",
  "skin.glow.state.send": "भेजते समय बहाव",
  "skin.glow.state.typing": "टाइप करते समय तेज़ी",
  "skin.glow.state.working": "काम करते समय प्रवाह/श्वास",
  "skin.glow.states": "स्थिति प्रतिक्रिया",
  "skin.glow.stops": "रंग पड़ाव",
  "skin.glow.title": "इनपुट का परिवेशी किनारा",
  "skin.glow.trackWidth": "ट्रैक चौड़ाई",
  "skin.import": "कॉन्फ़िगरेशन आयात करें",
  "skin.status.error": "त्रुटि बिंदु",
  "skin.status.failOpacity": "चमक तीव्रता",
  "skin.status.failPulse": "त्रुटि बिंदु की स्पंदित चमक",
  "skin.status.failSize": "चमक त्रिज्या",
  "skin.status.idle": "निष्क्रिय बिंदु",
  "skin.status.success": "सफलता चिह्न",
  "skin.status.title": "स्थिति संकेतक रंग",
  "skin.status.unread": "अपठित बिंदु",
  "skin.tint": "टिंट",
  "skin.tint.hint":
    "प्रारूप r,g,b (गहरे वॉलपेपर के साथ 22,22,22 सबसे अच्छा रहता है)",
  "skin.title": "स्किन सेटिंग्स",
  "skin.videoPaused": "रोकें",
  "skin.videoSpeed": "प्लेबैक गति",
  "skin.wallpaper": "वॉलपेपर",
  "skin.wallpaper.none": "कोई वॉलपेपर सेट नहीं",
  "skin.wallpaperBlur": "वॉलपेपर ब्लर",
  "skin.zone.background": "सामग्री पृष्ठभूमि",
  "skin.zone.backgroundAlt": "द्वितीयक पृष्ठभूमि",
  "skin.zone.backgroundWinAlt": "मुख्य क्षेत्र",
  "skin.zone.border": "सीमा",
  "skin.zone.card": "कार्ड",
  "skin.zone.header": "शीर्षक पट्टी",
  "skin.zone.input": "इनपुट",
  "skin.zone.menu": "मेन्यू",
  "skin.zone.panel": "पैनल",
  "skin.zone.sidebar": "साइडबार",
  "skin.zone.surface": "सतह",
  "skin.zone.surfaceHover": "कर्सर ऊपर होने पर सतह",
  "skin.zone.terminal": "टर्मिनल",
  "skin.zone.tooltip": "टूलटिप",
  "skin.zones": "प्रति क्षेत्र अपारदर्शिता",
  "sourceServer.controllerUpdateAvailableToast":
    "{source} के लिए Quin का अपडेट उपलब्ध है\nडेस्कटॉप {current} → {available}। इस स्रोत से मेल खाने के लिए Quin अपडेट करें।",
  "sourceServer.updateAvailableToast":
    "{source} के लिए अपडेट उपलब्ध है\nडिवाइस {current} → {available}।",
  "sourceServer.updateCompletedToast":
    "{source} अपडेट हो गया और दोबारा कनेक्ट हो गया।",
  "sourceServer.updateFailedToast":
    "{source} अपडेट नहीं हो सका। ‘रिमोट डिवाइस’ में लॉग देखें और फिर कोशिश करें।",
  "sourceServer.updateRequiredToast":
    "कनेक्ट करने से पहले {source} को अपडेट करना ज़रूरी है\nमौजूदा वर्शन {current}, ज़रूरी वर्शन {available}।",
  "sourceServer.updateStartedToast": "{source} अपडेट हो रहा है...",
  "ssh.advancedOptions": "उन्नत विकल्प",
  "ssh.assetInstallMode": "संसाधन डाउनलोड करने का तरीका",
  "ssh.assetInstallMode.local-download-upload":
    "लोकल डिवाइस पर डाउनलोड करें, फिर अपलोड करें",
  "ssh.assetInstallMode.remote-download": "रिमोट सर्वर पर डाउनलोड करें",
  "ssh.assetInstallModeDescription":
    "रिमोट सर्वर पर डाउनलोड करने से अपलोड का इंतज़ार कम होता है। इसके लिए सर्वर को Quin CDN तक पहुँच और डाउनलोड, एक्सट्रैक्शन व चेकसम जाँच के टूल चाहिए।",
  "ssh.auth.password": "पासवर्ड",
  "ssh.auth.privateKey": "प्राइवेट की",
  "ssh.authMethod": "प्रमाणीकरण का तरीका",
  "ssh.cancel": "रद्द करें",
  "ssh.configAlias": "SSH कॉन्फ़िग का उपनाम (वैकल्पिक)",
  "ssh.configAliasDescription":
    "होस्ट, पोर्ट, यूज़रनेम और प्राइवेट की का पाथ ~/.ssh/config से भर दिए गए हैं। कोई भी फ़ील्ड बदलने पर उपनाम का लिंक हट जाएगा।",
  "ssh.configAliasEmpty":
    "इस मशीन पर SSH कॉन्फ़िग का कोई उपनाम उपलब्ध नहीं है।",
  "ssh.configAliasLinked": "Host {alias} से लिंक है",
  "ssh.configAliasLinkedHint": "कोई भी फ़ील्ड बदलने पर लिंक हट जाएगा",
  "ssh.configAliasLoadFailed":
    "SSH कॉन्फ़िग के उपनाम लोड नहीं हो सके। आप अब भी कनेक्शन का विवरण मैन्युअल रूप से दर्ज कर सकते हैं।",
  "ssh.configAliasPlaceholder": "कोई उपनाम नहीं चुना गया",
  "ssh.configAliasSearchPlaceholder": "SSH कॉन्फ़िग का उपनाम खोजें",
  "ssh.configAliasUnlink": "लिंक हटाएँ",
  "ssh.connect": "कनेक्ट करें",
  "ssh.connecting": "कनेक्शन बन रहा है...",
  "ssh.hidePassword": "पासवर्ड छिपाएँ",
  "ssh.host": "होस्ट",
  "ssh.hostPlaceholder": "होस्ट का पता या IP दर्ज करें, जैसे 192.168.1.100",
  "ssh.importEmpty": "SSH कॉन्फ़िग में कोई होस्ट नहीं मिला",
  "ssh.importFromConfig": "SSH कॉन्फ़िग से इंपोर्ट करें",
  "ssh.password": "पासवर्ड",
  "ssh.passwordPlaceholder": "अपना SSH पासवर्ड दर्ज करें",
  "ssh.pasteRecognized": "{target} की पहचान हो गई",
  "ssh.port": "पोर्ट",
  "ssh.privateKey": "प्राइवेट की",
  "ssh.privateKeyPassphrase": "प्राइवेट की का पासफ़्रेज़ (वैकल्पिक)",
  "ssh.privateKeyPassphrasePlaceholder":
    "अपनी प्राइवेट की का पासफ़्रेज़ दर्ज करें",
  "ssh.privateKeyPlaceholder": "प्राइवेट की फ़ाइल का पाथ चुनें या दर्ज करें",
  "ssh.privateKeySelect": "प्राइवेट की फ़ाइल चुनें",
  "ssh.showPassword": "पासवर्ड दिखाएँ",
  "ssh.success": "कनेक्शन बन गया। नई विंडो में खोला गया।",
  "ssh.title": "SSH रिमोट कनेक्शन",
  "ssh.trigger": "SSH कनेक्शन",
  "ssh.username": "यूज़रनेम",
  "ssh.usernamePlaceholder": "यूज़रनेम दर्ज करें, जैसे root",
  "ssh.validation.passwordRequired": "पासवर्ड ज़रूरी है",
  "ssh.validation.privateKeyRequired": "प्राइवेट की फ़ाइल का पाथ ज़रूरी है",
  "ssh.validation.required": "होस्ट और उपयोगकर्ता नाम आवश्यक हैं",
  "startPlan.recommendation.decline": "अभी नहीं",
  "startPlan.recommendation.description":
    "आपके Start Plan में {model} के लिए अभी भी कोटा बचा है। क्या आप इसका इस्तेमाल करना चाहेंगे?",
  "startPlan.recommendation.dismiss": "दोबारा न दिखाएँ",
  "startPlan.recommendation.preferenceSaveFailed":
    "“दोबारा न पूछें” सेटिंग सहेजी नहीं जा सकी। यह कार्रवाई आपकी पसंद के अनुसार जारी है।",
  "startPlan.recommendation.subagentDescription":
    "आपके Start Plan में {model} के लिए कोटा उपलब्ध है। क्या इस सबएजेंट के मॉडल के लिए Start Plan इस्तेमाल करें?",
  "startPlan.recommendation.switch": "प्लान बदलें",
  "startPlan.recommendation.title": "Start Plan में कोटा उपलब्ध है",
  "startup.database.checking": "इतिहास की जाँच हो रही है",
  "startup.database.committing": "अपग्रेड सहेजा जा रहा है",
  "startup.database.elapsed": "बीता समय: {minutes} मिनट {seconds} सेकंड",
  "startup.database.failed": "इतिहास तैयार नहीं हो सका",
  "startup.database.failedHelp":
    "मूल डेटाबेस सुरक्षित है। डायग्नोस्टिक लॉग जाँचें, समस्या ठीक करें और दोबारा कोशिश करें।",
  "startup.database.help":
    "तैयारी पूरी होने पर वर्कस्पेस खुल जाएगा। ऐप चालू रखें।",
  "startup.database.longRunning":
    "इतिहास में ज़्यादा डेटा होने पर अधिक समय लग सकता है। ऐप अब भी डेटाबेस का काम पूरा होने का इंतज़ार कर रहा है।",
  "startup.database.migrating": "इतिहास अपग्रेड हो रहा है",
  "startup.database.ready": "इतिहास तैयार है",
  "startup.database.waiting_for_lock":
    "दूसरी विंडो में डेटा तैयार होने का इंतज़ार है",
  "startup.global.copied": "कॉपी हो गया",
  "startup.global.copy": "डायग्नोस्टिक जानकारी कॉपी करें",
  "startup.global.copyFailed": "कॉपी नहीं हो सका। डायग्नोस्टिक ID नोट कर लें।",
  "startup.global.diagnostic": "डायग्नोस्टिक ID",
  "startup.global.error.checksum_mismatch":
    "माइग्रेशन रिकॉर्ड ऐप के इस वर्शन से मेल नहीं खाते। अपना डेटा और डायग्नोस्टिक जानकारी सुरक्षित रखें और सहायता टीम से संपर्क करें।",
  "startup.global.error.corrupt":
    "डेटाबेस क्षतिग्रस्त लगता है। अपना डेटा और डायग्नोस्टिक जानकारी सुरक्षित रखें और सहायता टीम से संपर्क करें। डेटाबेस न हटाएँ।",
  "startup.global.error.io_error":
    "डेटाबेस I/O विफल रहा। डिस्क या स्टोरेज कनेक्शन जाँचें, फिर कोशिश करें।",
  "startup.global.error.lock_timeout":
    "डेटाबेस के राइट लॉक का इंतज़ार करते हुए समय सीमा समाप्त हो गई। हो सकता है कि कोई दूसरी Quin या CLI प्रक्रिया डेटा अपडेट कर रही हो। उसके पूरा होने पर दोबारा कोशिश करें।",
  "startup.global.error.open_failed":
    "डेटाबेस नहीं खुल सका। जाँचें कि डेटा डायरेक्टरी मौजूद है और उसे ऐक्सेस किया जा सकता है। फिर दोबारा कोशिश करें।",
  "startup.global.error.out_of_memory":
    "डेटा तैयार करते समय मेमोरी आवंटित नहीं हो सकी। मेमोरी खाली करने के लिए दूसरे ऐप बंद करें, फिर कोशिश करें।",
  "startup.global.error.permission_denied":
    "डेटाबेस में लिखा नहीं जा सकता। डेटा और अस्थायी डायरेक्टरी की अनुमतियाँ जाँचें, फिर कोशिश करें।",
  "startup.global.error.sql_failed":
    "तैयारी पूरी नहीं हुई। डायग्नोस्टिक जानकारी कॉपी करें और लॉग जाँचें। समस्या ठीक करके खुद दोबारा कोशिश करें। ऐप अपने आप दोबारा कोशिश नहीं करेगा।",
  "startup.global.error.startup_status_timeout":
    "स्टार्टअप की स्थिति नहीं मिली। Quin बंद करके फिर खोलें। अगर स्टार्टअप फिर विफल हो, तो सहायता टीम को डायग्नोस्टिक जानकारी दें।",
  "startup.global.error.storage_full":
    "स्टोरेज भर गया है या उसकी क्षमता सीमा पूरी हो गई है। उन ड्राइव की जाँच करें जिन पर आपका डेटा और सिस्टम की अस्थायी डायरेक्टरी हैं। जगह खाली करें या कोटा बदलें, फिर कोशिश करें।",
  "startup.global.error.transport_closed":
    "तैयारी की प्रक्रिया बंद हो गई या उसका कनेक्शन टूट गया। माइग्रेशन रिकॉर्ड फिर से जाँचने के लिए Quin बंद करके फिर खोलें।",
  "startup.global.error.unsupported_runtime":
    "कॉन्फ़िगर किया गया एजेंट स्टोरेज तैयार करने का समर्थन नहीं करता। ऐप के साथ आए एजेंट को बहाल करें, फिर Quin खोलें।",
  "startup.global.exit": "बाहर निकलें",
  "startup.global.failed": "स्टार्टअप की तैयारी पूरी नहीं हो सकी",
  "startup.global.finishing": "स्टार्टअप पूरा हो रहा है",
  "startup.global.help":
    "तैयारी पूरी होते ही Quin खुल जाएगा। अगर इतिहास में बहुत सारी एंट्री हैं, तो ज़्यादा समय लग सकता है। ऐप चालू रखें।",
  "startup.global.initializing": "लोकल डेटा इनिशियलाइज़ हो रहा है",
  "startup.global.preparing_host_storage": "टास्क इंडेक्स तैयार हो रहा है",
  "startup.global.preparing_session_storage": "चैट इतिहास तैयार हो रहा है",
  "startup.global.ready": "लोकल डेटा तैयार है",
  "startup.global.saving": "अपडेट सहेजे जा रहे हैं",
  "startup.global.servicesFailed":
    "लोकल डेटा तैयार है, लेकिन ऐप की सेवाएँ शुरू नहीं हो सकीं। डायग्नोस्टिक जानकारी कॉपी करें, फिर Quin बंद करके दोबारा खोलें।",
  "startup.global.silent": "Quin शुरू हो रहा है",
  "startup.global.starting": "लोकल डेटा तैयार हो रहा है",
  "startup.global.starting_services": "Quin शुरू हो रहा है",
  "startup.global.upgrading": "लोकल डेटा अपग्रेड हो रहा है",
  "startup.global.waiting": "डेटाबेस तैयार होने का इंतज़ार है",
  "subagentDirectory.ended": "समाप्त",
  "subagentDirectory.loadFailed": "सबएजेंट लोड नहीं हो सके।",
  "subagentDirectory.running": "चालू",
  "subagentDirectory.runningEmpty": "कोई सबएजेंट नहीं चल रहा है",
  "subagentDirectory.showMore": "20 और दिखाएँ",
  "subagentDirectory.status.blocked": "ब्लॉक है",
  "subagentDirectory.status.cancelled": "रद्द",
  "subagentDirectory.status.failed": "विफल",
  "subagentDirectory.status.lost": "गुम",
  "subagentDirectory.status.running": "चालू",
  "subagentDirectory.status.success": "पूरा हुआ",
  "subagentDirectory.status.waiting": "इंतज़ार में",
  "subagentDirectory.title": "सबएजेंट",
  "taskGroup.add": "नया ग्रुप",
  "taskGroup.changeColor": "रंग बदलें",
  "taskGroup.collapse": "ग्रुप समेटें",
  "taskGroup.collapseAll": "सभी ग्रुप समेटें",
  "taskGroup.color": "ग्रुप का रंग",
  "taskGroup.color.blue": "नीला",
  "taskGroup.color.gray": "स्लेटी",
  "taskGroup.color.green": "हरा",
  "taskGroup.color.orange": "नारंगी",
  "taskGroup.color.purple": "बैंगनी",
  "taskGroup.color.red": "लाल",
  "taskGroup.color.yellow": "पीला",
  "taskGroup.colorFailed": "ग्रुप का रंग अपडेट नहीं हो पाया",
  "taskGroup.createFailed": "ग्रुप नहीं बन पाया",
  "taskGroup.cron": "शेड्यूल किए गए टास्क",
  "taskGroup.cronGroupName": "शेड्यूल्ड टास्क",
  "taskGroup.defaultTitle": "नया ग्रुप",
  "taskGroup.empty": "टास्क इस ग्रुप में खींचें",
  "taskGroup.emptyDropZoneAction": "नया टास्क बनाएँ या कोई टास्क यहाँ खींचें।",
  "taskGroup.expand": "ग्रुप फैलाएँ",
  "taskGroup.expandAll": "सभी ग्रुप फैलाएँ",
  "taskGroup.failed": "ग्रुप की कार्रवाई विफल रही। फिर कोशिश करें।",
  "taskGroup.menu": "ग्रुप की कार्रवाइयाँ",
  "taskGroup.move": "ग्रुप में ले जाएँ",
  "taskGroup.moveToGroup": "ग्रुप में ले जाएँ",
  "taskGroup.moveToTop": "सबसे ऊपर ले जाएँ",
  "taskGroup.newGroup": "नया ग्रुप",
  "taskGroup.newTask": "ग्रुप में नया टास्क",
  "taskGroup.noGroups": "कोई ग्रुप नहीं है",
  "taskGroup.offPeak": "कम व्यस्त समय के टास्क",
  "taskGroup.remove": "ग्रुप से हटाएँ",
  "taskGroup.removeFromGroup": "ग्रुप से हटाएँ",
  "taskGroup.rename": "ग्रुप का नाम बदलें",
  "taskGroup.renameAction": "नाम बदलें",
  "taskGroup.renameFailed": "ग्रुप का नाम नहीं बदल पाया",
  "taskGroup.reorder": "क्रम बदलने के लिए खींचें",
  "taskGroup.retryPlacement": "ग्रुप में जोड़ने की फिर कोशिश करें",
  "taskGroup.ungroup": "टास्क को ग्रुप से अलग करें",
  "taskGroup.ungroupFailed": "टास्क को ग्रुप से अलग नहीं किया जा सका",
  "taskGroup.updateFailed": "ग्रुप का क्रम अपडेट नहीं हो पाया",
  "taskGroup.view": "ग्रुप के अनुसार",
  "taskList.archive": "टास्क आर्काइव करें",
  "taskList.archiveFailed": "टास्क आर्काइव नहीं हो सका",
  "taskList.archiveLocal": "स्थानीय कार्य संग्रहित करें",
  "taskList.archiveRemote": "रिमोट कार्य संग्रहित करें",
  "taskList.archivedActions": "आर्काइव की कार्रवाइयाँ",
  "taskList.archivedTaskCount": "{count} आर्काइव किए गए टास्क",
  "taskList.attentionCount": "{label} · {count}",
  "taskList.changeStats": "+{added} -{removed}",
  "taskList.codexConnectivityUnavailable":
    "शुरुआती जाँच में {host} से कनेक्शन नहीं बन सका। नेटवर्क उपलब्ध होने तक बातचीत शुरू करने में समस्या आ सकती है।",
  "taskList.cronTaskLabel": "शेड्यूल किया गया टास्क",
  "taskList.daysAgo": "{days} दिन",
  "taskList.delete": "कार्य हटाएँ",
  "taskList.deleteAllArchived": "सभी आर्काइव किए गए टास्क हटाएँ",
  "taskList.deleteAllArchivedBusy": "प्रोसेस हो रहा है…",
  "taskList.deleteAllArchivedError":
    "कार्रवाई पूरी नहीं हो सकी या सूची रीफ़्रेश नहीं हो सकी। बचे हुए टास्क देखने के लिए सूची रीफ़्रेश करें।",
  "taskList.deleteAllArchivedMenu": "सभी आर्काइव किए गए टास्क हटाएँ…",
  "taskList.deleteAllArchivedResult":
    "{deleted} हटाए गए, {skipped} छोड़े गए, {failed} विफल रहे।",
  "taskList.deleteAllArchivedTitle": "{count} आर्काइव किए गए टास्क हटाएँ?",
  "taskList.deleteAllArchivedUnavailable":
    "इन प्रोजेक्ट पर अभी कार्रवाई नहीं हो सकती: {projects}। दोबारा कनेक्ट होने के बाद फिर कोशिश करें।",
  "taskList.deleteFailed": "कार्य हटाया नहीं जा सका",
  "taskList.deletePermanently": "स्थायी रूप से हटाएँ",
  "taskList.feedback": "समस्या की रिपोर्ट करें",
  "taskList.feedbackOpened":
    "फ़ीडबैक खुल गया है। मौजूदा टास्क का कॉन्टेक्स्ट संलग्न है।",
  "taskList.forkedUntitled": "नया टास्क",
  "taskList.hoursAgo": "{hours} घं.",
  "taskList.justNow": "अभी",
  "taskList.loading": "टास्क लोड हो रहे हैं...",
  "taskList.markAsUnread": "अपठित चिह्नित करें",
  "taskList.markAsUnreadFailed": "टास्क को अपठित चिह्नित नहीं किया जा सका",
  "taskList.minutesAgo": "{minutes} मि.",
  "taskList.mobileActive": "फ़ोन पर इस टास्क का इस्तेमाल हो रहा है",
  "taskList.newTask": "नया कार्य",
  "taskList.newTask.claude": "Claude CLI",
  "taskList.newTask.codex": "Codex CLI",
  "taskList.newTask.gemini": "Gemini CLI",
  "taskList.newTask.opencode": "OpenCode CLI",
  "taskList.newThread": "नया टास्क",
  "taskList.noArchivedTasks": "कोई आर्काइव किया गया टास्क नहीं है",
  "taskList.noTasks": "अभी कोई टास्क नहीं है",
  "taskList.noUnreadTasks": "कोई अपठित टास्क नहीं है",
  "taskList.offPeakTaskLabel": "खाली समय में चलने वाला टास्क",
  "taskList.openInSplitPane": "विभाजित दृश्य में खोलें",
  "taskList.openSettings": "सेटिंग्स",
  "taskList.permissionTag": "मंज़ूरी का इंतज़ार है",
  "taskList.pin": "टास्क पिन करें",
  "taskList.pinFailed": "पिन की स्थिति अपडेट नहीं हो सकी",
  "taskList.pinnedSection": "पिन किए गए",
  "taskList.recentSection": "हाल के",
  "taskList.rename": "टास्क का नाम बदलें",
  "taskList.renameFailed": "टास्क का नाम नहीं बदला जा सका",
  "taskList.renamePlaceholder": "टास्क का नाम",
  "taskList.resume": "फिर शुरू करें",
  "taskList.selectProvider": "एजेंट चुनें",
  "taskList.showLess": "कम दिखाएँ",
  "taskList.showMore": "और दिखाएँ",
  "taskList.status.completed": "पूर्ण",
  "taskList.status.failed": "विफल",
  "taskList.status.notReady": "तैयार नहीं",
  "taskList.status.ready": "तैयार",
  "taskList.status.restoring": "बहाल हो रहा है",
  "taskList.status.streaming": "चल रहा",
  "taskList.stopCountdown": "टाइमर रोकें",
  "taskList.switchBlockedByModelRestart":
    "मॉडल प्रोवाइडर बदला जा रहा है। फ़िलहाल दूसरे टास्क पर जाना बंद है।",
  "taskList.syncingRemoteWorkspaces": "रिमोट कार्य लोड हो रहे हैं...",
  "taskList.title": "टास्क सूची",
  "taskList.unarchive": "टास्क को आर्काइव से निकालें",
  "taskList.unpin": "टास्क अनपिन करें",
  "taskList.untitled": "नया टास्क",
  "taskList.userInputTag": "मंज़ूरी का इंतज़ार है",
  "taskList.viewModelTrajectory": "मॉडल कॉल ट्रेस देखें",
  "taskList.workflowRun.ariaLabel": "वर्कफ़्लो रन {name}: {status}",
  "taskList.workflowRun.holeWaiting": "{name} · इंतज़ार में",
  "taskList.workflowRun.liveCount": "{count} वर्कफ़्लो चल रहे हैं",
  "taskList.workflowRun.moreRuns": "+{count} और",
  "taskList.workflowRun.moreStations": "+{count}",
  "taskNav.back": "पीछे जाएँ",
  "taskNav.forward": "आगे जाएँ",
  "taskNav.noMoreBack": "कोई पिछला टास्क नहीं है",
  "taskNav.noMoreForward": "कोई अगला टास्क नहीं है",
  "taskSearch.button": "खोजें",
  "taskSearch.description": "हाल के टास्क उनके शीर्षक या सामग्री से खोजें।",
  "taskSearch.expandMoreSnippets": "{count} और अंश दिखाएँ",
  "taskSearch.loading": "खोज जारी है...",
  "taskSearch.noRecent": "हाल का कोई टास्क नहीं है",
  "taskSearch.noResults": "कोई टास्क नहीं मिला",
  "taskSearch.placeholder": "टास्क खोजें",
  "taskSearch.recent": "हाल के टास्क",
  "taskSearch.title": "टास्क खोजें",
  "taskTimeline.daysAgo": "{days} दिन पहले",
  "taskTimeline.lastMonth": "पिछले महीने",
  "taskTimeline.lastWeek": "पिछले हफ़्ते",
  "taskTimeline.older": "इससे पहले",
  "taskTimeline.thisMonth": "इस महीने",
  "taskTimeline.thisWeek": "इस हफ़्ते",
  "taskTimeline.today": "आज",
  "taskTimeline.yesterday": "कल",
  "terminal.close": "टर्मिनल पैन बंद करें",
  "terminal.closeTab": "{title} बंद करें",
  "terminal.contextMenu.copy": "कॉपी करें",
  "terminal.contextMenu.paste": "पेस्ट करें",
  "terminal.exited": "[प्रोसेस समाप्त हुआ]",
  "terminal.hide": "टर्मिनल दिखाएँ/छिपाएँ",
  "terminal.new": "नया टर्मिनल",
  "terminal.openPanel": "टर्मिनल पैनल खोलें",
  "terminal.show": "टर्मिनल दिखाएँ/छिपाएँ",
  "terminal.title": "टर्मिनल",
  "terminal.toggle": "टर्मिनल दिखाएँ/छिपाएँ",
  "titleBar.menu.edit": "संपादित करें",
  "titleBar.menu.file": "फ़ाइल",
  "titleBar.menu.file.closeWindow": "विंडो बंद करें",
  "titleBar.menu.file.newTask": "नया टास्क",
  "titleBar.menu.file.openWorkspace": "वर्कस्पेस खोलें",
  "titleBar.menu.help": "सहायता",
  "titleBar.menu.help.about": "Quin के बारे में",
  "titleBar.menu.help.checkForUpdates": "अपडेट की जाँच करें",
  "titleBar.menu.help.clearAllData": "सारा डेटा साफ़ करें",
  "titleBar.menu.help.exportLogs": "लॉग एक्सपोर्ट करें",
  "titleBar.menu.help.feedback": "फ़ीडबैक",
  "titleBar.menu.help.resourceManager": "रिसोर्स मैनेजर",
  "titleBar.menu.help.toggleDevTools": "डेवलपर टूल्स दिखाएँ या छिपाएँ",
  "titleBar.menu.help.toggleQuinStdioTap": "एजेंट stdio ट्रैफ़िक कैप्चर करें",
  "titleBar.menu.label": "ऐप मेन्यू",
  "titleBar.menu.more": "मेन्यू",
  "titleBar.menu.view": "व्यू",
  "titleBar.menu.view.actualSize": "वास्तविक आकार",
  "titleBar.menu.view.toggleFullScreen": "फ़ुल स्क्रीन चालू या बंद करें",
  "titleBar.menu.view.zoomIn": "ज़ूम इन करें",
  "titleBar.menu.view.zoomOut": "ज़ूम आउट करें",
  "titleBar.window.minimize": "विंडो मिनिमाइज़ करें",
  "titleBar.window.toggleMaximize":
    "विंडो मैक्सिमाइज़ करें या पिछले आकार में लाएँ",
  "titleBar.windowMenu": "विंडो मेन्यू",
  "todo.panel.completed": "टू-डू पूरा हुआ",
  "todo.panel.currentTask": "मौजूदा टास्क",
  "todo.panel.title": "टू-डू",
  "todo.panel.toggle": "टू-डू पैनल दिखाएँ या छिपाएँ",
  "tokenDebug.column.cacheRead": "कैश रीड",
  "tokenDebug.column.cacheWrite": "कैश राइट",
  "tokenDebug.column.hitRate": "हिट दर",
  "tokenDebug.column.input": "इनपुट",
  "tokenDebug.column.output": "आउटपुट",
  "tokenDebug.column.reasoning": "रीजनिंग",
  "tokenDebug.column.round": "राउंड",
  "tokenDebug.column.total": "कुल",
  "tokenDebug.column.tps": "TPS (टोकन/सेकंड)",
  "tokenDebug.empty": "मुख्य सेशन के टोकन का अभी कोई रिकॉर्ड नहीं है",
  "tokenDebug.open": "टोकन डीबग खोलें",
  "tokenDebug.summary.average": "औसत हिट दर",
  "tokenDebug.summary.cacheRead": "कुल कैश रीड",
  "tokenDebug.summary.input": "कुल इनपुट",
  "tokenDebug.summary.requests": "मुख्य रिक्वेस्ट",
  "tokenDebug.title": "टोकन डीबग",
  "tokenDebug.tpsDescription":
    "आउटपुट टोकन की संख्या ÷ पहले आउटपुट टोकन से रिक्वेस्ट पूरी होने तक लगे सेकंड",
  "treemapping.badge.live": "लाइव",
  "treemapping.badge.snapshot": "स्नैपशॉट",
  "treemapping.change.deleted": "हटाई गई",
  "treemapping.change.modified": "बदली गई",
  "treemapping.change.viewed": "सिर्फ़ देखी गई",
  "treemapping.change.written": "लिखी गई",
  "treemapping.detail.directoryFiles": "{count} फ़ाइलें",
  "treemapping.empty.description":
    "इस टर्न में फ़ाइलें पढ़ने, खोजने, बदलने, बनाने या हटाने के बाद ट्रीमैपिंग दिखेगी।",
  "treemapping.empty.running":
    "{count} टूल कॉल चल रहे हैं। अभी इनके लिए कोई फ़ाइल पाथ नहीं मिला है।",
  "treemapping.empty.title": "अभी तक कोई फ़ाइल गतिविधि नहीं हुई",
  "treemapping.scope.current": "इस टर्न की टूल गतिविधि",
  "treemapping.scope.turn": "टर्न {turn} की टूल गतिविधि",
  "treemapping.summary.diff": "Diff",
  "treemapping.summary.files": "फ़ाइलें",
  "treemapping.summary.views": "व्यू",
  "treemapping.title": "ट्रीमैपिंग",
  "update.toast.alreadyDownloading":
    "नया वर्शन डाउनलोड हो रहा है ({progress}%)",
  "update.toast.available": "नया वर्शन v{version} उपलब्ध है",
  "update.toast.availableAction": "अपडेट देखें",
  "update.toast.devSkipped": "डेवलपमेंट बिल्ड में अपडेट बंद हैं",
  "update.toast.downloading": "नया वर्शन v{version} डाउनलोड हो रहा है",
  "update.toast.error": "अपडेट की जाँच विफल रही: {error}",
  "update.toast.ready":
    "v{version} डाउनलोड हो गया है। इंस्टॉल करने के लिए रीस्टार्ट करें",
  "update.toast.upToDate": "आप नवीनतम वर्शन (v{version}) इस्तेमाल कर रहे हैं",
  "updateAvailable.tooltip":
    "नया वर्शन v{version} उपलब्ध है। विवरण देखने के लिए क्लिक करें।",
  "updateDialog.autoDownloadAndInstall":
    "अगली बार से अपडेट अपने आप डाउनलोड और इंस्टॉल करें",
  "updateDialog.availableTitle": "नया वर्शन v{version}",
  "updateDialog.cancelDownload": "डाउनलोड रद्द करें",
  "updateDialog.downloadAndUpdate": "अपडेट डाउनलोड करें",
  "updateDialog.downloadProgress": "डाउनलोड की प्रगति",
  "updateDialog.downloadingAction": "डाउनलोड हो रहा है",
  "updateDialog.downloadingTitle": "v{version} डाउनलोड हो रहा है",
  "updateDialog.installerSignatureInvalid":
    "इंस्टॉलर का डिजिटल हस्ताक्षर अमान्य है। इंस्टॉलेशन रोक दिया गया है।",
  "updateDialog.installerVerificationUnavailable":
    "अभी इंस्टॉलर की पुष्टि नहीं की जा सकती।",
  "updateDialog.keepCurrentVersion": "मौजूदा वर्शन रखें",
  "updateDialog.later": "बाद में",
  "updateDialog.readyTitle": "v{version} तैयार है",
  "updateDialog.releaseDate": "{date}",
  "updateDialog.releaseNotesCollapse": "छिपाएँ",
  "updateDialog.releaseNotesExpand": "दिखाएँ",
  "updateDialog.restartToUpdate": "अपडेट करने के लिए रीस्टार्ट करें",
  "updateDialog.retryVerification": "फिर से पुष्टि करें",
  "updateDialog.skipVersion": "यह वर्शन छोड़ें",
  "updateDialog.verifyingInstaller": "इंस्टॉलर की पुष्टि हो रही है...",
  "updateReady.confirm.cancel": "बाद में",
  "updateReady.confirm.description":
    "अपडेट के लिए ऐप बंद होकर फिर से शुरू होगा। चल रहे टास्क बीच में रुक जाएँगे।",
  "updateReady.confirm.ok": "अभी रीस्टार्ट और अपडेट करें",
  "updateReady.confirm.title": "v{version} पर अपडेट करें?",
  "updateReady.releaseNotesTitle": "v{version} के रिलीज़ नोट्स",
  "updateReady.shortTitle": "अपडेट",
  "updateReady.title": "अपडेट v{version}",
  "updateReady.tooltip":
    "v{version} तैयार है। रीस्टार्ट और अपडेट करने के लिए क्लिक करें",
  "usage.error.chatPlan.credential":
    "प्लान का कोटा पढ़ा नहीं जा सका। Coding Plan का खाता फिर से जोड़ें या पुष्टि करें कि खाते में प्लान सक्रिय है।",
  "usage.error.chatPlan.generic":
    "प्लान का कोटा पढ़ा नहीं जा सका। बाद में फिर कोशिश करें या प्रोवाइडर का कॉन्फ़िगरेशन जाँचें।",
  "usage.error.entitlement.credential":
    "Coding Plan का कोई लाभ नहीं मिला। Coding Plan खाता फिर से कनेक्ट करें या जाँचें कि खाते पर कोई प्लान सक्रिय है।",
  "usage.error.entitlement.generic":
    "Coding Plan के लाभ लोड नहीं हो सके। बाद में फिर कोशिश करें या प्रोवाइडर का कॉन्फ़िगरेशन जाँचें।",
  "usage.error.stats.credential":
    "उपयोग के आँकड़े लोड नहीं हो सके। Coding Plan का खाता फिर से जोड़ें या पुष्टि करें कि खाते में प्लान सक्रिय है।",
  "usage.error.stats.generic":
    "उपयोग के आँकड़े लोड नहीं हो सके। बाद में फिर कोशिश करें या नेटवर्क और प्रोवाइडर का कॉन्फ़िगरेशन जाँचें।",
  "usageStatusBar.context": "कॉन्टेक्स्ट",
  "usageStatusBar.count.requests": "{count} अनुरोध",
  "usageStatusBar.count.turns": "{count} चक्र",
  "usageStatusBar.detail.balance": "शेष",
  "usageStatusBar.detail.cacheHit": "कैश हिट",
  "usageStatusBar.detail.cacheHitInline": " ({pct} कैश से)",
  "usageStatusBar.detail.calls": "कॉल",
  "usageStatusBar.detail.contextNote":
    "सीमा के करीब आने पर कॉन्टेक्स्ट संपीड़ित करने पर विचार करें।",
  "usageStatusBar.detail.contextTitle": "कॉन्टेक्स्ट विंडो",
  "usageStatusBar.detail.count": "संख्या",
  "usageStatusBar.detail.errors": "त्रुटियाँ",
  "usageStatusBar.detail.firstTokenLatency": "पहला टोकन",
  "usageStatusBar.detail.input": "इनपुट",
  "usageStatusBar.detail.max": "सीमा",
  "usageStatusBar.detail.model": "मॉडल के अनुसार",
  "usageStatusBar.detail.output": "आउटपुट",
  "usageStatusBar.detail.outputSpeed": "आउटपुट गति",
  "usageStatusBar.detail.perRequestDuration": "प्रति अनुरोध",
  "usageStatusBar.detail.rangeEmpty": "— — —",
  "usageStatusBar.detail.remaining": "शेष",
  "usageStatusBar.detail.requests": "अनुरोध",
  "usageStatusBar.detail.running": "चल रहा",
  "usageStatusBar.detail.runningStatus": "चालन स्थिति",
  "usageStatusBar.detail.sessionNote":
    "इस बातचीत के सभी अनुरोधों का संचयी उपयोग।",
  "usageStatusBar.detail.sessionRange": "समय सीमा: {range}",
  "usageStatusBar.detail.sessionScale": "पैमाना",
  "usageStatusBar.detail.sessionTitle": "सत्र कुल · सभी अनुरोध",
  "usageStatusBar.detail.sessionTotal": "कुल",
  "usageStatusBar.detail.speedAverage": "औसत",
  "usageStatusBar.detail.speedCurrent": "मौजूदा रीडिंग",
  "usageStatusBar.detail.speedNote":
    "पूर्ण चक्र वास्तविक जनरेशन समय लेते हैं; स्ट्रीमिंग चक्र वर्ण डेल्टा से अनुमान लगाते हैं।",
  "usageStatusBar.detail.speedRecent": "नवीनतम खंड",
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
  "usageStatusBar.detail.speedScale.title": "गति पैमाना: ",
  "usageStatusBar.detail.speedScope": "दायरा",
  "usageStatusBar.detail.speedScopeText":
    "इस सत्र के सभी पूर्ण अनुरोध: Σ आउटपुट (सोच सहित) ÷ Σ जनरेशन समय; टूल प्रतीक्षा और सबएजेंट शामिल नहीं",
  "usageStatusBar.detail.speedSource": "अनुमान स्रोत",
  "usageStatusBar.detail.speedSourceCompleted": "पूर्ण",
  "usageStatusBar.detail.speedSourceStream": "स्ट्रीमिंग अनुमान",
  "usageStatusBar.detail.speedTier": "श्रेणी",
  "usageStatusBar.detail.speedTitle": "जनरेशन गति · सत्र औसत",
  "usageStatusBar.detail.status": "स्थिति",
  "usageStatusBar.detail.subagentNoneRunning": "कोई सबएजेंट नहीं चल रहा",
  "usageStatusBar.detail.subagentNote": "मौजूदा दृश्य पंक्तियों पर आधारित।",
  "usageStatusBar.detail.subagentPanelTitle": "सबएजेंट · मौजूदा सत्र",
  "usageStatusBar.detail.subagentRunningCount": "{count} चल रहे",
  "usageStatusBar.detail.subagentSeparateNote":
    "अलग से गिने जाते हैं; सत्र कुल में शामिल नहीं।",
  "usageStatusBar.detail.toCompactThreshold": "संपीड़न तक",
  "usageStatusBar.detail.todayInput": "इनपुट",
  "usageStatusBar.detail.todayOutput": "आउटपुट",
  "usageStatusBar.detail.todayRequests": "अनुरोध",
  "usageStatusBar.detail.todayTitle": "आज · सभी सत्र",
  "usageStatusBar.detail.toolCallCount": "{calls} कॉल",
  "usageStatusBar.detail.toolErrorsSuffix": " · {errors} त्रुटियाँ",
  "usageStatusBar.detail.toolTitle": "टूल कॉल · कुल {calls}",
  "usageStatusBar.detail.toolsEmpty": "कोई टूल कॉल दर्ज नहीं",
  "usageStatusBar.detail.toolsNote": "मौजूदा दृश्य पंक्तियों पर आधारित।",
  "usageStatusBar.detail.totalDuration": "चक्र अवधि",
  "usageStatusBar.detail.turnNote":
    "गति = Σ प्रभावी आउटपुट ÷ Σ प्रभावी खंड जनरेशन समय; खंडों के बीच टूल प्रतीक्षा शामिल नहीं।",
  "usageStatusBar.detail.turnTitle": "चक्र · {requests} अनुरोध",
  "usageStatusBar.detail.turns": "चक्र",
  "usageStatusBar.detail.unratedNote": "{tokens} टोकन माप से बाहर",
  "usageStatusBar.detail.used": "उपयोग",
  "usageStatusBar.quota": "कोटा",
  "usageStatusBar.quotaReason.auth_failed": "क्रेडेंशियल अमान्य या समाप्त",
  "usageStatusBar.quotaReason.network":
    "नेटवर्क त्रुटि, कोटा क्वेरी नहीं हो सकी",
  "usageStatusBar.quotaReason.no_plan": "कोई प्लान सब्सक्राइब नहीं",
  "usageStatusBar.quotaReason.parse_error": "कोटा डेटा पढ़ा नहीं जा सका",
  "usageStatusBar.quotaReason.unsupported": "कोटा क्वेरी समर्थित नहीं है",
  "usageStatusBar.quotaScale.balanceDanger": "शेष ≤{value} ",
  "usageStatusBar.quotaScale.balanceWarn": " ≤{value} ",
  "usageStatusBar.quotaScale.blue": "नीला",
  "usageStatusBar.quotaScale.green": "हरा",
  "usageStatusBar.quotaScale.otherwise": "  अन्य ",
  "usageStatusBar.quotaScale.planDanger": "≥{value} उपयोग ",
  "usageStatusBar.quotaScale.planWarn": " ≥{value} ",
  "usageStatusBar.quotaScale.prefix": "पैमाना: ",
  "usageStatusBar.quotaScale.red": "लाल",
  "usageStatusBar.quotaStale": "डेटा पुराना हो सकता है",
  "usageStatusBar.session": "सत्र",
  "usageStatusBar.speed": "गति",
  "usageStatusBar.speedTier.0": "बहुत धीमा",
  "usageStatusBar.speedTier.1": "सामान्य",
  "usageStatusBar.speedTier.2": "सहज",
  "usageStatusBar.speedTier.3": "तेज़",
  "usageStatusBar.speedTier.4": "बहुत तेज़",
  "usageStatusBar.speedTier.5": "अत्यंत तेज़",
  "usageStatusBar.speedTier.6": "सुपर फ़ास्ट",
  "usageStatusBar.speedTier.7": "चरम गति",
  "usageStatusBar.speedTier.8": "अति चरम",
  "usageStatusBar.speedTier.9": "Ultra",
  "usageStatusBar.subagent": "सबएजेंट",
  "usageStatusBar.subagentRunning": "{running} चल रहे",
  "usageStatusBar.today": "आज",
  "usageStatusBar.tool": "टूल",
  "usageStatusBar.turn": "चक्र",
  "v4Pane.closePane": "पैनल बंद करें",
  "v4Pane.closePaneTitle": "पैनल बंद करें (सेशन चलता रहेगा)",
  "v4Pane.deleteSession": "सेशन हटाएँ",
  "v4Pane.remote": "रिमोट",
  "v4Pane.renamePlaceholder": "सेशन का नाम बदलें…",
  "v4Pane.renameSession": "सेशन का नाम बदलें",
  "v4Pane.splitDown": "नीचे विभाजित करें",
  "v4Pane.splitDownTitle": "नीचे नया पैनल विभाजित करें (नया सत्र)",
  "v4Pane.splitRight": "दाएँ विभाजित करें",
  "v4Pane.splitRightTitle": "दाएँ नया पैनल विभाजित करें (नया सत्र)",
  "webRemoteControl.authRequired.description":
    "अपने फ़ोन से इस कंप्यूटर को नियंत्रित करने के लिए लॉगिन करें। दोनों डिवाइस पर एक ही खाते का इस्तेमाल करें।",
  "webRemoteControl.authRequired.login": "लॉगिन करें",
  "webRemoteControl.authRequired.title": "लॉगिन करना ज़रूरी है",
  "webRemoteControl.botChannel.configure": "बॉट चैनल में कॉन्फ़िगर करें",
  "webRemoteControl.botChannel.description":
    "फ़ोन से लंबे समय तक वर्कस्पेस ऐक्सेस करने के लिए चैट बॉट कनेक्ट करें।",
  "webRemoteControl.botChannel.feishu.description":
    "Feishu से यह वर्कस्पेस खोलें।",
  "webRemoteControl.botChannel.feishu.title": "Feishu",
  "webRemoteControl.botChannel.lark.description": "Lark से यह वर्कस्पेस खोलें।",
  "webRemoteControl.botChannel.lark.title": "Lark",
  "webRemoteControl.botChannel.manageBots": "बॉट प्रबंधित करें",
  "webRemoteControl.botChannel.telegram.description":
    "Telegram से यह वर्कस्पेस खोलें।",
  "webRemoteControl.botChannel.telegram.title": "Telegram",
  "webRemoteControl.botChannel.title": "बॉट चैनल का इस्तेमाल करें",
  "webRemoteControl.botChannel.weixin.description":
    "Weixin चैट से यह वर्कस्पेस खोलें।",
  "webRemoteControl.botChannel.weixin.title": "Weixin",
  "webRemoteControl.collapseNavigation": "टास्क और वर्कस्पेस की सूची समेटें",
  "webRemoteControl.copyLink": "लिंक कॉपी करें",
  "webRemoteControl.copyLink.copied": "रिमोट कंट्रोल लिंक कॉपी हो गया",
  "webRemoteControl.copyLink.description":
    "स्कैन नहीं कर पा रहे हैं? अपने फ़ोन पर लिंक खोलें।",
  "webRemoteControl.copyLinkFailed":
    "रिमोट कंट्रोल लिंक कॉपी नहीं हो सका: {error}",
  "webRemoteControl.description":
    "इस वर्कस्पेस को नियंत्रित करने के लिए अपने फ़ोन से QR कोड स्कैन करें या फ़ोन पर लिंक खोलें।",
  "webRemoteControl.expandNavigation": "टास्क और वर्कस्पेस की सूची फैलाएँ",
  "webRemoteControl.failure.connectionRecoveryTimeout":
    "मोबाइल कनेक्शन समय पर बहाल नहीं हुआ, इसलिए वेब रिमोट कंट्रोल फ़िलहाल सिंक जारी नहीं रख सकता।",
  "webRemoteControl.failure.desktopBootstrapTimeout":
    "डेस्कटॉप विंडो ने समय पर जवाब नहीं दिया। जाँचें कि विंडो अब भी चल रही है, फिर पेज रीलोड करें।",
  "webRemoteControl.failure.desktopDisconnected":
    "डेस्कटॉप का कनेक्शन टूट गया है, इसलिए यह वेब रिमोट कंट्रोल सेशन अब जारी नहीं रह सकता।",
  "webRemoteControl.failure.invalidMobileConnection":
    "मौजूदा मोबाइल कनेक्शन अब मान्य नहीं है। पेज रीलोड करें और फिर कनेक्ट करें।",
  "webRemoteControl.failure.kicked":
    "रिले ने यह पेयरिंग समाप्त कर दी है। दूसरा पेज बंद करें और डेस्कटॉप से नया QR कोड बनाएँ।",
  "webRemoteControl.failure.relayUnavailable":
    "बाहरी रिले कनेक्शन उपलब्ध नहीं है। जाँचें कि डेस्कटॉप ऑनलाइन है, फिर कोशिश करें।",
  "webRemoteControl.failure.sessionConflict":
    "यह लिंक पहले से किसी दूसरे पेज पर इस्तेमाल हो रहा है। दूसरा पेज बंद करें और फिर स्कैन करें।",
  "webRemoteControl.failure.sessionExpired":
    "यह वेब रिमोट कंट्रोल सेशन समाप्त हो चुका है। जारी रखने के लिए डेस्कटॉप से नया लिंक बनाएँ।",
  "webRemoteControl.failure.sessionNotFound":
    "यह वेब रिमोट कंट्रोल लिंक अब मान्य नहीं है। डेस्कटॉप से वेब रिमोट कंट्रोल फिर शुरू करें।",
  "webRemoteControl.failure.unexpectedError":
    "मोबाइल रिमोट कंट्रोल शुरू नहीं हो सका। डेस्कटॉप से फिर कोशिश करें।",
  "webRemoteControl.failure.unsupportedAction":
    "वेब रिमोट कंट्रोल मोड में सिर्फ़ वही वर्कस्पेस खोल सकते हैं जो मौजूदा डेस्कटॉप विंडो में पहले से खुले हैं।",
  "webRemoteControl.failure.workspaceClosed":
    "शेयर की गई डेस्कटॉप विंडो बंद हो गई है। डेस्कटॉप पर वापस जाएँ और वेब रिमोट कंट्रोल फिर शुरू करें।",
  "webRemoteControl.generating": "QR कोड तैयार हो रहा है...",
  "webRemoteControl.linkLabel": "रिमोट कंट्रोल लिंक",
  "webRemoteControl.linkPending":
    "रिमोट कंट्रोल लिंक तैयार होने पर यहाँ दिखेगा।",
  "webRemoteControl.mobileHome.collapseAll": "सभी वर्कस्पेस समेटें",
  "webRemoteControl.mobileHome.connected": "इस डेस्कटॉप विंडो से जुड़ा",
  "webRemoteControl.mobileHome.disconnected": "डिस्कनेक्टेड",
  "webRemoteControl.mobileHome.notice":
    "यह कनेक्शन इस डिवाइस पर अभी खुले प्रोजेक्ट, कार्य और सत्र देख सकता है। यदि QR कोड समाप्त हो जाए, तो डेस्कटॉप पर लौटकर फिर से जुड़ें।",
  "webRemoteControl.mobileHome.organize": "कार्य व्यवस्थित करें",
  "webRemoteControl.mobileHome.organizeByTimeline": "टाइमलाइन",
  "webRemoteControl.mobileHome.organizeByWorkspace": "वर्कस्पेस के अनुसार",
  "webRemoteControl.mobileHome.reconnect": "फिर से जुड़ें",
  "webRemoteControl.mobileHome.reconnecting": "फिर से जुड़ रहा है",
  "webRemoteControl.mobileHome.refresh": "वर्कस्पेस और कार्य ताज़ा करें",
  "webRemoteControl.mobileHome.sectionTitle": "इस डिवाइस पर वर्कस्पेस और कार्य",
  "webRemoteControl.mobileHome.sortBy": "इसके अनुसार क्रमबद्ध करें",
  "webRemoteControl.mobileHome.sortByCreated": "बनाने का समय",
  "webRemoteControl.mobileHome.sortByUpdated": "अपडेट का समय",
  "webRemoteControl.mobileHome.summary":
    "{workspaceCount} वर्कस्पेस · {taskCount} कार्य",
  "webRemoteControl.mobileHome.taskCount": "{count} कार्य",
  "webRemoteControl.mobileHome.title": "Quin Work रिमोट कंट्रोल",
  "webRemoteControl.mobileHome.updatedAt": "अपडेट {time}",
  "webRemoteControl.mobileHome.workspaceEmpty":
    "इस वर्कस्पेस में कोई कार्य नहीं",
  "webRemoteControl.mobileHome.workspaceKind.conversation": "बातचीत",
  "webRemoteControl.mobileHome.workspaceKind.local": "स्थानीय",
  "webRemoteControl.mobileHome.workspaceKind.remote": "रिमोट",
  "webRemoteControl.mobileQr.description":
    "इस वर्कस्पेस को रिमोट रूप से खोलने के लिए अपने फ़ोन के कैमरे से स्कैन करें।",
  "webRemoteControl.mobileQr.title": "फ़ोन से स्कैन करें",
  "webRemoteControl.mobileShell.backHome": "टास्क के होम पेज पर लौटें",
  "webRemoteControl.mobileShell.chatTitle": "टास्क चैट",
  "webRemoteControl.mobileShell.reconnecting":
    "अपने आप दोबारा कनेक्ट हो रहा है...",
  "webRemoteControl.noSwitchableWorkspaces":
    "स्विच करने के लिए कोई वर्कस्पेस उपलब्ध नहीं है",
  "webRemoteControl.noTasks":
    "मौजूदा डेस्कटॉप विंडो में कोई टास्क उपलब्ध नहीं है",
  "webRemoteControl.openTask": "टास्क {title} खोलें",
  "webRemoteControl.pullMobileLogs": "फ़ोन से लॉग प्राप्त करें",
  "webRemoteControl.qr.cancel": "रद्द करें",
  "webRemoteControl.qr.closedToast": "वेब रिमोट कंट्रोल अब बंद है",
  "webRemoteControl.qr.confirmRefresh.description":
    "ताज़ा करने के बाद पहले कॉपी या स्कैन किया गया रिमोट कंट्रोल लिंक अमान्य हो जाएगा। जुड़े फ़ोन को फिर से स्कैन करना होगा।",
  "webRemoteControl.qr.confirmRefresh.title": "QR कोड ताज़ा करें?",
  "webRemoteControl.qr.connected": "फ़ोन जुड़ गया",
  "webRemoteControl.qr.connectedHint":
    "आपका फ़ोन अब इस वर्कस्पेस को नियंत्रित कर सकता है।",
  "webRemoteControl.qr.copied": "कॉपी हो गया",
  "webRemoteControl.qr.copiedToast": "रिमोट कंट्रोल लिंक कॉपी हो गया",
  "webRemoteControl.qr.copy": "लिंक कॉपी करें",
  "webRemoteControl.qr.description":
    "इस वर्कस्पेस को मोबाइल पर खोलने के लिए फ़ोन के कैमरे से स्कैन करें।",
  "webRemoteControl.qr.error":
    "पेयरिंग सेवा शुरू नहीं हो सकी। फिर प्रयास करें।",
  "webRemoteControl.qr.fallback": "स्कैन नहीं कर सकते? लिंक फ़ोन पर खोलें।",
  "webRemoteControl.qr.hint": "फ़ोन से स्कैन करें, या उस पर लिंक खोलें।",
  "webRemoteControl.qr.loopbackOnly":
    "इस मशीन पर कोई लैन नेटवर्क उपलब्ध नहीं है, इसलिए लिंक केवल स्थानीय रूप से काम करता है। किसी नेटवर्क से जुड़ने के बाद फिर से कनेक्ट करें।",
  "webRemoteControl.qr.refresh": "QR कोड ताज़ा करें",
  "webRemoteControl.qr.start": "पेयरिंग शुरू करें",
  "webRemoteControl.qr.status.idle": "पेयरिंग शुरू नहीं हुई",
  "webRemoteControl.qr.status.ready": "तैयार",
  "webRemoteControl.qr.status.starting": "पेयरिंग सेवा शुरू हो रही है…",
  "webRemoteControl.qr.stop": "रोकें",
  "webRemoteControl.qr.title": "जुड़ने के लिए स्कैन करें",
  "webRemoteControl.qr.waiting": "फ़ोन की प्रतीक्षा",
  "webRemoteControl.qrAlt": "वेब रिमोट कंट्रोल का QR कोड",
  "webRemoteControl.refreshQr": "QR कोड रीफ़्रेश करें",
  "webRemoteControl.refreshQr.confirmDescription":
    "रीफ़्रेश करने पर पहले कॉपी किए गए या स्कैन करके पाए गए सभी रिमोट कंट्रोल लिंक अमान्य हो जाएँगे। जुड़े हुए फ़ोन पर नया QR कोड स्कैन करना होगा।",
  "webRemoteControl.refreshQr.confirmTitle": "QR कोड रीफ़्रेश करें?",
  "webRemoteControl.refreshQr.failed":
    "रिमोट कंट्रोल का QR कोड रीफ़्रेश नहीं हो सका: {error}",
  "webRemoteControl.refreshQr.success":
    "रिमोट कंट्रोल का QR कोड रीफ़्रेश हो गया",
  "webRemoteControl.singlePageNote":
    "इस रिले पेयरिंग में एक समय में फ़ोन पर एक ही पेज इस्तेमाल कर सकते हैं। अगर यह कहीं और खुला है, तो पहले पुराना पेज बंद करें।",
  "webRemoteControl.startFailed": "वेब रिमोट कंट्रोल शुरू नहीं हो सका: {error}",
  "webRemoteControl.status.active": "फ़ोन कनेक्ट हो गया",
  "webRemoteControl.status.connecting": "फ़ोन कनेक्ट हो रहा है",
  "webRemoteControl.status.error": "कनेक्शन विफल रहा",
  "webRemoteControl.status.idle": "बंद",
  "webRemoteControl.status.running": "फ़ोन के कनेक्ट होने का इंतज़ार है",
  "webRemoteControl.status.starting": "शुरू हो रहा है",
  "webRemoteControl.statusDetail.active":
    "आप अपने फ़ोन से इस वर्कस्पेस को नियंत्रित कर सकते हैं।",
  "webRemoteControl.statusDetail.connecting": "फ़ोन कनेक्ट हो रहा है...",
  "webRemoteControl.statusDetail.error":
    "मोबाइल रिमोट कंट्रोल शुरू नहीं हो सका।",
  "webRemoteControl.statusDetail.idle": "कनेक्ट करने के लिए तैयार है।",
  "webRemoteControl.statusDetail.running":
    "अपने फ़ोन से QR कोड स्कैन करें या फ़ोन पर लिंक खोलें।",
  "webRemoteControl.statusDetail.starting": "रिमोट कंट्रोल शुरू हो रहा है...",
  "webRemoteControl.statusLabel": "सेशन की स्थिति",
  "webRemoteControl.statusTag.phone": "फ़ोन",
  "webRemoteControl.statusTag.ready": "तैयार",
  "webRemoteControl.stop": "रोकें",
  "webRemoteControl.stopFailed": "वेब रिमोट कंट्रोल बंद नहीं हो सका: {error}",
  "webRemoteControl.stopSuccess": "वेब रिमोट कंट्रोल बंद हो गया",
  "webRemoteControl.switchWorkspace": "वर्कस्पेस बदलें",
  "webRemoteControl.taskStatus.completed": "पूरा हुआ",
  "webRemoteControl.taskStatus.error": "त्रुटि",
  "webRemoteControl.taskStatus.idle": "निष्क्रिय",
  "webRemoteControl.taskStatus.running": "चल रहा है",
  "webRemoteControl.themeMenu.trigger": "थीम चुनें",
  "webRemoteControl.title": "मोबाइल रिमोट कंट्रोल",
  "webRemoteControl.trigger": "मोबाइल रिमोट कंट्रोल",
  "webRemoteControl.triggerStatus.connected": "फ़ोन कनेक्ट हो गया",
  "webRemoteControl.triggerStatus.connecting": "फ़ोन कनेक्ट हो रहा है",
  "webRemoteControl.triggerStatus.error": "रिमोट कंट्रोल विफल रहा",
  "webRemoteControl.triggerStatus.idle": "रिमोट कंट्रोल बंद है",
  "webRemoteControl.triggerStatus.starting": "रिमोट कंट्रोल शुरू हो रहा है",
  "webRemoteControl.triggerStatus.waiting": "फ़ोन के कनेक्ट होने का इंतज़ार है",
  "welcome.loggingIn": "लॉगिन हो रहा है...",
  "welcome.login": "लॉगिन करें",
  "welcome.loginFailed": "लॉगिन विफल रहा",
  "welcome.password": "पासवर्ड",
  "welcome.title": "Quin में आपका स्वागत है",
  "welcome.username": "उपयोगकर्ता नाम",
  "whiteboard.addToChat": "चैट में जोड़ें",
  "whiteboard.canvasLabel": "व्हाइटबोर्ड कैनवस",
  "whiteboard.clear": "साफ़ करें",
  "whiteboard.color": "रंग",
  "whiteboard.defaultName": "व्हाइटबोर्ड",
  "whiteboard.exportFailed": "व्हाइटबोर्ड एक्सपोर्ट नहीं हो सका: {message}",
  "whiteboard.exportMissing": "यह व्हाइटबोर्ड अब उपलब्ध नहीं है।",
  "whiteboard.missing": "यह व्हाइटबोर्ड अब उपलब्ध नहीं है।",
  "whiteboard.nameLabel": "व्हाइटबोर्ड का नाम",
  "whiteboard.redo": "फिर से करें",
  "whiteboard.strokeWidth": "रेखा की मोटाई",
  "whiteboard.title": "व्हाइटबोर्ड",
  "whiteboard.tool.eraser": "इरेज़र",
  "whiteboard.tool.pen": "पेन",
  "whiteboard.undo": "पहले जैसा करें",
  "workflowDirectory.empty": "इस बातचीत में अभी तक कोई वर्कफ़्लो नहीं चला है",
  "workflowDirectory.ended": "समाप्त",
  "workflowDirectory.endedEmpty": "अभी तक कोई वर्कफ़्लो समाप्त नहीं हुआ है",
  "workflowDirectory.running": "चल रहे",
  "workflowDirectory.runningEmpty": "कोई वर्कफ़्लो नहीं चल रहा है",
  "workflowDirectory.title": "वर्कफ़्लो रन",
  "workflowDirectory.truncated":
    "सिर्फ़ सबसे हाल के {count} रन दिखाए जा रहे हैं",
  "workflowDirectory.unavailable":
    "इस बातचीत के वर्कफ़्लो रन की सूची नहीं दिखाई जा सकती",
  "workflows.hub.artifacts.latest": "नवीनतम आर्टिफ़ैक्ट",
  "workflows.hub.card.argsMore": "+{count}",
  "workflows.hub.card.copyPath": "पाथ कॉपी करें",
  "workflows.hub.card.delete": "वर्कफ़्लो हटाएँ",
  "workflows.hub.card.menu": "अन्य कार्रवाइयाँ",
  "workflows.hub.card.moveToProject": "प्रोजेक्ट में ले जाएँ…",
  "workflows.hub.card.open": "विवरण देखें",
  "workflows.hub.card.promoteToGlobal": "ग्लोबल बनाएँ",
  "workflows.hub.card.revise": "चैट में संशोधित करें",
  "workflows.hub.card.run": "रन करें",
  "workflows.hub.copied": "पाथ कॉपी हो गया",
  "workflows.hub.createViaChat": "चैट में बनाएँ",
  "workflows.hub.delete.confirm": "हटाएँ",
  "workflows.hub.delete.description":
    "इससे प्रोजेक्ट से {path} हट जाएगा। पिछले रन के रिकॉर्ड बने रहेंगे।",
  "workflows.hub.delete.title": "वर्कफ़्लो “{name}” हटाएँ?",
  "workflows.hub.deleteFailed": "हटाया नहीं जा सका: {reason}",
  "workflows.hub.deleted": "वर्कफ़्लो “{name}” हटा दिया गया",
  "workflows.hub.description":
    "आपके खुले प्रोजेक्ट में सहेजे गए वर्कफ़्लो। आर्ग्युमेंट भरें और इन्हें फिर से रन करें।",
  "workflows.hub.detail.args": "आर्ग्युमेंट",
  "workflows.hub.detail.args.add": "आर्ग्युमेंट जोड़ें",
  "workflows.hub.detail.args.default": "डिफ़ॉल्ट मान",
  "workflows.hub.detail.args.description": "विवरण",
  "workflows.hub.detail.args.error.duplicate_name":
    "इस नाम का आर्ग्युमेंट पहले से है",
  "workflows.hub.detail.args.error.empty_name": "आर्ग्युमेंट का नाम ज़रूरी है",
  "workflows.hub.detail.args.error.invalid_default":
    "डिफ़ॉल्ट मान इस प्रकार से मेल नहीं खाता",
  "workflows.hub.detail.args.name": "नाम",
  "workflows.hub.detail.args.remove": "आर्ग्युमेंट हटाएँ",
  "workflows.hub.detail.args.required": "ज़रूरी",
  "workflows.hub.detail.args.type": "प्रकार",
  "workflows.hub.detail.basics": "बुनियादी जानकारी",
  "workflows.hub.detail.copyPath": "पाथ कॉपी करें",
  "workflows.hub.detail.description": "विवरण",
  "workflows.hub.detail.loadError": "यह वर्कफ़्लो पढ़ा नहीं जा सका: {reason}",
  "workflows.hub.detail.meta.descriptionRequired": "विवरण ज़रूरी है",
  "workflows.hub.detail.meta.discard": "बदलाव छोड़ें",
  "workflows.hub.detail.meta.note":
    "सिर्फ़ फ़ाइल की शुरुआत का मेटाडेटा बदलता है। स्क्रिप्ट का मुख्य भाग जैसा है वैसा ही रहता है।",
  "workflows.hub.detail.meta.save": "मेटाडेटा सहेजें",
  "workflows.hub.detail.meta.saveFailed": "सहेजा नहीं जा सका: {reason}",
  "workflows.hub.detail.meta.saved": "मेटाडेटा सहेज लिया गया",
  "workflows.hub.detail.notFound": "यह वर्कफ़्लो अब प्रोजेक्ट में नहीं है।",
  "workflows.hub.detail.projectColumn": "प्रोजेक्ट",
  "workflows.hub.detail.run": "रन करें",
  "workflows.hub.detail.script": "स्क्रिप्ट",
  "workflows.hub.detail.script.copy": "स्क्रिप्ट कॉपी करें",
  "workflows.hub.detail.script.note":
    "स्क्रिप्ट यहाँ सिर्फ़ पढ़ी जा सकती है। इसे बदलने के लिए चैट में Quin के साथ संशोधित करें और नया वर्शन सहेजें।",
  "workflows.hub.detail.tab.definition": "परिभाषा",
  "workflows.hub.detail.tab.history": "रन का इतिहास",
  "workflows.hub.detail.whenToUse": "कब इस्तेमाल करें",
  "workflows.hub.detail.whenToUse.help":
    "Quin के लिए संकेत कि किन परिस्थितियों में यह वर्कफ़्लो चुनना चाहिए।",
  "workflows.hub.empty.hint":
    "चैट में Quin के साथ वर्कफ़्लो डिज़ाइन करें। जब वह ठीक से चलने लगे, तो Quin से उसे किसी प्रोजेक्ट में सहेजने को कहें। यहाँ सिर्फ़ खुले प्रोजेक्ट दिखते हैं।",
  "workflows.hub.empty.title":
    "आपके खुले प्रोजेक्ट में अभी कोई वर्कफ़्लो सहेजा नहीं गया है",
  "workflows.hub.global.empty":
    "अभी कोई ग्लोबल वर्कफ़्लो नहीं है। यहाँ ऐसे वर्कफ़्लो रखना उपयोगी है जो किसी खास प्रोजेक्ट पर निर्भर नहीं हैं, जैसे डीप रिसर्च।",
  "workflows.hub.global.hint": "हर प्रोजेक्ट में दिखता है",
  "workflows.hub.global.noLocalRuntime":
    "लोकल एजेंट से कनेक्ट नहीं हो सका। ग्लोबल वर्कफ़्लो उपलब्ध नहीं हैं।",
  "workflows.hub.global.title": "ग्लोबल",
  "workflows.hub.global.unsupported":
    "वर्तमान एजेंट ग्लोबल वर्कफ़्लो का समर्थन नहीं करता।",
  "workflows.hub.group.current": "वर्तमान",
  "workflows.hub.history.empty": "अभी कोई रन नहीं हुआ है।",
  "workflows.hub.history.note":
    "रन के रिकॉर्ड इस प्रोजेक्ट के वर्कफ़्लो जर्नल से आते हैं और रीस्टार्ट के बाद भी बने रहते हैं। “रन खोलें” चुनने पर आप उस चैट में लौटते हैं जहाँ से रन शुरू हुआ था और रन का विवरण खुल जाता है।",
  "workflows.hub.history.open": "रन खोलें",
  "workflows.hub.history.tokens": "{tokens} टोकन",
  "workflows.hub.invalid": "{count} फ़ाइलें पढ़ी नहीं जा सकीं",
  "workflows.hub.invalidOne": "{count} फ़ाइल पढ़ी नहीं जा सकी",
  "workflows.hub.lastRun.completed": "पूरा हुआ",
  "workflows.hub.lastRun.errored": "गड़बड़ी हुई",
  "workflows.hub.lastRun.never": "अभी तक रन नहीं किया गया",
  "workflows.hub.lastRun.running": "चल रहा है...",
  "workflows.hub.lastRun.stopped": "रुक गया",
  "workflows.hub.launch.cancel": "रद्द करें",
  "workflows.hub.launch.error.compile_failed":
    "वर्कफ़्लो स्क्रिप्ट कंपाइल नहीं हो सकी",
  "workflows.hub.launch.error.generic": "वर्कफ़्लो शुरू नहीं हो सका",
  "workflows.hub.launch.error.invalid_args": "कुछ आर्ग्युमेंट मान्य नहीं हैं",
  "workflows.hub.launch.error.invalid_json": "JSON मान्य नहीं है",
  "workflows.hub.launch.error.invalid_name": "वर्कफ़्लो का नाम मान्य नहीं है",
  "workflows.hub.launch.error.invalid_number": "संख्या दर्ज करें",
  "workflows.hub.launch.error.not_found": "यह वर्कफ़्लो नहीं मिला",
  "workflows.hub.launch.error.required": "ज़रूरी",
  "workflows.hub.launch.error.session_busy": "सेशन व्यस्त है। फिर कोशिश करें",
  "workflows.hub.launch.error.start_failed": "वर्कफ़्लो शुरू नहीं हो सका",
  "workflows.hub.launch.error.unsupported":
    "वर्तमान एजेंट सीधे वर्कफ़्लो चलाने का समर्थन नहीं करता",
  "workflows.hub.launch.noLocalProject":
    "इस वर्कफ़्लो को रन करने के लिए कोई लोकल प्रोजेक्ट खोलें",
  "workflows.hub.launch.note": "{project} में एक नए सेशन में तुरंत शुरू होगा",
  "workflows.hub.launch.required": "ज़रूरी",
  "workflows.hub.launch.scope.global": "ग्लोबल",
  "workflows.hub.launch.scope.project": "प्रोजेक्ट",
  "workflows.hub.launch.submit": "रन करें",
  "workflows.hub.launch.target": "किस प्रोजेक्ट में रन करें",
  "workflows.hub.launch.title": "{name} रन करें",
  "workflows.hub.loadError": "वर्कफ़्लो पढ़े नहीं जा सके: {error}",
  "workflows.hub.move.failed": "स्थान बदला नहीं जा सका: {reason}",
  "workflows.hub.move.targetExists":
    "वहाँ इसी नाम का वर्कफ़्लो पहले से मौजूद है",
  "workflows.hub.move.toast.project": "{project} में ले जाया गया",
  "workflows.hub.moveDialog.noLocalProject":
    "इस वर्कफ़्लो को ले जाने के लिए कोई लोकल प्रोजेक्ट खोलें",
  "workflows.hub.moveDialog.submit": "ले जाएँ",
  "workflows.hub.moveDialog.title": "प्रोजेक्ट में ले जाएँ",
  "workflows.hub.noWorkspace": "वर्कस्पेस के वर्कफ़्लो देखने के लिए उसे खोलें।",
  "workflows.hub.openSettings": "वर्कफ़्लो सेटिंग्स",
  "workflows.hub.promote.failed": "ग्लोबल नहीं बनाया जा सका: {reason}",
  "workflows.hub.reason.invalid_name": "नाम मान्य नहीं है",
  "workflows.hub.reason.not_found": "फ़ाइल नहीं मिली",
  "workflows.hub.reason.parse_error":
    "फ़ाइल की शुरुआत का मेटाडेटा पार्स नहीं हो सका",
  "workflows.hub.reason.read_error": "फ़ाइल पढ़ी नहीं जा सकी",
  "workflows.hub.refresh": "रीफ़्रेश करें",
  "workflows.hub.sectionTitle": "सहेजे गए वर्कफ़्लो",
  "workflows.hub.time.duration.minutes": "{minutes} मि. {seconds} से.",
  "workflows.hub.time.duration.seconds": "{seconds} से.",
  "workspace.addNewWorkspace": "नया वर्कस्पेस जोड़ें",
  "workspace.backToWorkspace": "वर्कस्पेस पर लौटें",
  "workspace.context.lastActivity": "आखिरी बार सक्रिय: {time}",
  "workspace.noActiveForNewTask":
    "अभी कोई वर्कस्पेस उपलब्ध नहीं है। पहले एक वर्कस्पेस खोलें।",
  "workspace.openFolder": "फ़ोल्डर खोलें",
  "workspace.openPluginsSettings": "प्लगइन मार्केटप्लेस",
  "workspace.openScheduledSettings": "ऑटोमेशन",
  "workspace.openWorkspace": "वर्कस्पेस खोलें",
  "workspace.startFromScratch": "शून्य से शुरू करें",
  "workspace.wslUncPrompt.continuePath": "पाथ से खोलें",
  "workspace.wslUncPrompt.description":
    "आपने WSL पाथ चुना है:\n{path}\n\nहम इसे WSL कनेक्शन से खोलने की सलाह देते हैं। आप चाहें तो इसे सीधे पाथ से भी खोल सकते हैं।",
  "workspace.wslUncPrompt.openWsl": "WSL कनेक्शन खोलें",
  "workspace.wslUncPrompt.title": "इसे WSL रिमोट कनेक्शन से खोलें?",
  "workspaceFileTree.addToChat": "चैट में जोड़ें",
  "workspaceFileTree.backToTasks": "टास्क पर वापस जाएँ",
  "workspaceFileTree.clearSearch": "फ़ाइल खोज साफ़ करें",
  "workspaceFileTree.collapseNavigation": "फ़ाइल नेविगेशन समेटें",
  "workspaceFileTree.empty": "यह डायरेक्टरी खाली है।",
  "workspaceFileTree.gitStatus.ignored": "अनदेखा किया गया",
  "workspaceFileTree.noResults": "कोई मेल खाती फ़ाइल नहीं मिली।",
  "workspaceFileTree.openFailed": "यह आइटम नहीं खुल सका",
  "workspaceFileTree.openInBrowser": "बिल्ट-इन ब्राउज़र में खोलें",
  "workspaceFileTree.openWith": "इससे खोलें",
  "workspaceFileTree.readFailed": "डायरेक्टरी पढ़ने में विफल",
  "workspaceFileTree.refresh": "फ़ाइल ट्री रीफ़्रेश करें",
  "workspaceFileTree.searchLabel": "फ़ाइलें खोजें",
  "workspaceFileTree.searchPlaceholder": "फ़ाइलें खोजें...",
  "workspaceFileTree.showAllFiles": "सभी फ़ाइलें दिखाएँ",
  "workspaceFileTree.showChangedFiles": "सिर्फ़ बदली गई फ़ाइलें दिखाएँ",
  "workspaceFileTree.title": "वर्कस्पेस",
  "workspaceHeader.help.community": "उपयोगकर्ता समुदाय",
  "workspaceHeader.help.copyDeviceMid": "डिवाइस MID कॉपी करें",
  "workspaceHeader.help.deviceMidCopied": "डिवाइस MID कॉपी हो गया",
  "workspaceHeader.help.deviceMidCopyFailed":
    "डिवाइस MID कॉपी नहीं हो सका। क्लिपबोर्ड ऐक्सेस की अनुमति जाँचें और फिर कोशिश करें।",
  "workspaceHeader.help.docs": "प्रोडक्ट दस्तावेज़",
  "workspaceHeader.help.issueReport": "समस्या की रिपोर्ट करें",
  "workspaceHeader.help.menu": "सहायता",
  "workspaceHeader.help.productRequest": "फ़ीचर का अनुरोध करें",
  "workspaceHeader.help.productRequestDraft": "मेरा सुझाव है: ",
  "workspaceHeader.help.reportVulnerability": "सुरक्षा खामी की रिपोर्ट करें",
  "workspaceSidebar.addProject": "प्रोजेक्ट जोड़ें",
  "workspaceSidebar.archivedTasks": "आर्काइव किए गए टास्क",
  "workspaceSidebar.closeTaskSearch": "कार्य खोज बंद करें",
  "workspaceSidebar.collapseAllGroups": "सभी समेटें",
  "workspaceSidebar.connecting": "कनेक्शन बन रहा है",
  "workspaceSidebar.connectionDetails": "{device} के कनेक्शन का विवरण देखें",
  "workspaceSidebar.projectDevice": "डिवाइस",
  "workspaceSidebar.projectLine": "कनेक्शन का प्रकार",
  "workspaceSidebar.projectPath": "प्रोजेक्ट का पाथ",
  "workspaceSidebar.conversationsSection": "टास्क",
  "workspaceSidebar.empty":
    "अभी कोई वर्कस्पेस नहीं। शुरू करने के लिए एक खोलें।",
  "workspaceSidebar.expandAllGroups": "सभी फैलाएँ",
  "workspaceSidebar.hideSidebar": "साइडबार टॉगल करें",
  "workspaceSidebar.newConversation": "नया टास्क",
  "workspaceSidebar.newRemoteConnection": "नया रिमोट कनेक्शन…",
  "workspaceSidebar.noConversations": "अभी कोई कार्य नहीं",
  "workspaceSidebar.noProjects": "कोई खुला प्रोजेक्ट नहीं",
  "workspaceSidebar.notConnected": "कनेक्ट नहीं है",
  "workspaceSidebar.openRemoteProject": "रिमोट प्रोजेक्ट खोलें",
  "workspaceSidebar.organize": "व्यू",
  "workspaceSidebar.organizeByProject": "प्रोजेक्ट",
  "workspaceSidebar.organizeChronologicalList": "टाइमलाइन",
  "workspaceSidebar.organizeGrouped": "समूह बनाएँ",
  "workspaceSidebar.projectsSection": "प्रोजेक्ट",
  "workspaceSidebar.reconnect": "फिर से कनेक्ट करें",
  "workspaceSidebar.recoveringAutomaticShort":
    "बहाली जारी है {attempt}/{limit}",
  "workspaceSidebar.remoteProject": "रिमोट प्रोजेक्ट",
  "workspaceSidebar.remove": "हटाएँ",
  "workspaceSidebar.removeRunningWorkspace.confirm": "हटाएँ और रोकें",
  "workspaceSidebar.removeRunningWorkspace.description":
    "इस प्रोजेक्ट में अभी एक चैट या Agent चल रहा है। इसे हटाने पर संबंधित रनटाइम स्थिति रुक जाएगी और मुक्त हो जाएगी, लेकिन कार्य इतिहास नहीं हटेगा।",
  "workspaceSidebar.removeRunningWorkspace.title": "चल रहा प्रोजेक्ट हटाएँ?",
  "workspaceSidebar.reorderSection": "{section} सेक्शन की जगह बदलें",
  "workspaceSidebar.resizeSidebar": "साइडबार की चौड़ाई बदलें",
  "workspaceSidebar.searchArchivedTasksPlaceholder": "संग्रहित कार्य खोजें...",
  "workspaceSidebar.searchTasks": "कार्य खोजें",
  "workspaceSidebar.searchTasksPlaceholder": "कार्य खोजें...",
  "workspaceSidebar.showFileTree": "फ़ाइलें दिखाएँ",
  "workspaceSidebar.showSidebar": "साइडबार टॉगल करें",
  "workspaceSidebar.sortBy": "सॉर्ट करने का आधार",
  "workspaceSidebar.sortByCreated": "बनाने का समय",
  "workspaceSidebar.sortByUpdated": "अपडेट का समय",
  "workspaceSidebar.sshConnectionAlias": "उपनाम",
  "workspaceSidebar.sshConnectionHost": "होस्ट",
  "workspaceSidebar.sshConnectionPath": "पथ",
  "workspaceSidebar.sshConnectionTitle": "SSH कनेक्शन",
  "workspaceSidebar.taskViewOptions": "फ़िल्टर और सॉर्ट करें",
  "workspaceSidebar.toggleArchivedTasks": "संग्रहित",
  "workspaceSidebar.toggleSidebar": "साइडबार दिखाएँ या छिपाएँ",
  "workspaceSidebar.unavailableLocalDirectory":
    "वर्कस्पेस डायरेक्टरी मौजूद नहीं है या उसे ऐक्सेस नहीं किया जा सकता। फ़िलहाल आप सिर्फ़ इतिहास देख सकते हैं। जारी रखने के लिए डायरेक्टरी बहाल करें और Quin को रीस्टार्ट करें।",
  "workspaceSidebar.unavailableWorktree":
    "इस कार्य की वर्कट्री हटा दी गई है। अभी आप केवल इतिहास देख सकते हैं। नए कार्य प्रभावित नहीं होते।",
  "workspaceSidebar.viewByWorkspace": "प्रोजेक्ट के अनुसार",
  "workspaceSidebar.windowsReservedNameRisk":
    "प्रोजेक्ट हटाया गया, पर {count} Windows आरक्षित-नाम फ़ाइलें मिलीं जो बाद में फ़ोल्डर हटाने या नाम बदलने को प्रभावित कर सकती हैं: {path}",
  "workspaceSidebar.workspaces": "टास्क",
  "wsl.defaultDistro": "डिफ़ॉल्ट डिस्ट्रिब्यूशन",
  "wsl.defaultUser": "डिफ़ॉल्ट यूज़र",
  "wsl.description":
    "डिफ़ॉल्ट डिस्ट्रो से जुड़ें, या इस डिवाइस पर इंस्टॉल कोई विशेष डिस्ट्रो चुनें।",
  "wsl.detectedCount": "इस डिवाइस पर मिले डिस्ट्रिब्यूशन की संख्या: {count}।",
  "wsl.distro": "डिस्ट्रिब्यूशन",
  "wsl.loading": "WSL डिस्ट्रिब्यूशन खोजा जा रहा है...",
  "wsl.noDistros":
    "कोई WSL डिस्ट्रिब्यूशन नहीं मिला। अगर WSL इंस्टॉल है, तो आप अब भी डिफ़ॉल्ट डिस्ट्रिब्यूशन से कनेक्ट कर सकते हैं।",
  "wsl.rootWarning":
    "root मोड में रिमोट होस्ट, एजेंट और टर्मिनल root के रूप में चलते हैं। सेशन के दौरान बनाई गई फ़ाइलों का मालिक root हो सकता है।",
  "wsl.selectDistro": "वितरण चुनें",
  "wsl.user": "Linux यूज़र",
  "wsl.userDescription":
    "डिस्ट्रिब्यूशन का डिफ़ॉल्ट यूज़र इस्तेमाल करने के लिए इसे खाली छोड़ें। किसी खास यूज़र के रूप में WSL कमांड चलाने के लिए root या किसी अन्य मौजूदा Linux यूज़र का नाम दर्ज करें।",
  "wsl.validation.invalidUser":
    "Linux यूज़रनेम में कंट्रोल कैरेक्टर, कोलन, स्लैश या बैकस्लैश नहीं हो सकते। यूज़रनेम की लंबाई अधिकतम 64 कैरेक्टर हो सकती है।",
  // 会议助手（P1）：入口、录制控制、字幕与降级提示。
  "meeting.title": "मीटिंग सहायक",
  "meeting.template.general": "नियमित बैठक",
  "meeting.template.general.description": "डिफ़ॉल्ट शैली, सामग्री के अनुसार सामान्य सारांश।",
  "meeting.template.decision": "निर्णय बैठक",
  "meeting.template.decision.description": "विषय, विकल्प और अंतिम निर्णय।",
  "meeting.template.brainstorm": "विचार-मंथन",
  "meeting.template.brainstorm.description": "विचार जमा करें, जल्दी निष्कर्ष न निकालें।",
  "meeting.template.standup": "दैनिक स्टैंडअप",
  "meeting.template.standup.description": "कल की प्रगति, आज की योजना और बाधाएँ।",
  "meeting.template.kickoff": "प्रोजेक्ट किकऑफ़",
  "meeting.template.kickoff.description": "लक्ष्य, दायरा, भूमिकाएँ और माइलस्टोन।",
  "meeting.template.requirements-review": "आवश्यकता समीक्षा",
  "meeting.template.requirements-review.description": "पृष्ठभूमि, दायरा और समीक्षा निष्कर्ष।",
  "meeting.template.tech-review": "तकनीकी समीक्षा",
  "meeting.template.tech-review.description": "प्रस्ताव, जोखिम और समीक्षा टिप्पणियाँ।",
  "meeting.template.retrospective": "समीक्षा (रेट्रो)",
  "meeting.template.retrospective.description": "क्या अच्छा हुआ, सुधार और अगले कदम।",
  "meeting.template.customer-visit": "ग्राहक मुलाकात / बिक्री",
  "meeting.template.customer-visit.description": "ग्राहक की ज़रूरत, आपत्तियाँ और फ़ॉलो-अप।",
  "meeting.template.business-review": "व्यापार समीक्षा",
  "meeting.template.business-review.description": "मुख्य मेट्रिक्स, समस्याएँ और निर्णय।",
  "meeting.template.training": "प्रशिक्षण / कोर्स नोट्स",
  "meeting.template.training.description": "मुख्य बिंदु, उदाहरण और अभ्यास।",
  "meeting.template.podcast": "इंटरव्यू / पॉडकास्ट",
  "meeting.template.podcast.description": "बातचीत का प्रवाह, विचार और उद्धरण।",
  "meeting.template.weekly.description": "एजेंडा, प्रगति, निर्णय और कार्य।",
  "meeting.template.interview.description": "उम्मीदवार का प्रदर्शन, प्रश्नोत्तर और मूल्यांकन।",
  "meeting.template.one-on-one.description": "व्यक्तिगत फ़ीडबैक, लक्ष्य और फ़ॉलो-अप।",
  "meeting.template.free.description": "सामग्री के अनुसार स्वाभाविक संरचना।",
  "meeting.filter.unarchived": "संग्रहीत नहीं",
  "meeting.filter.archived": "संग्रहीत",
  "meeting.groups.title": "समूह",
  "meeting.groups.ungrouped": "बिना समूह",
  "meeting.groups.create": "नया समूह",
  "meeting.groups.namePlaceholder": "समूह नाम",
  "meeting.groups.confirm": "समूह बनाएँ",
  "meeting.action.more": "और क्रियाएँ",
  "meeting.action.moveToGroup": "समूह में ले जाएँ",
  "meeting.action.rename": "नाम बदलें",
  "meeting.action.archive": "संग्रह करें",
  "meeting.action.unarchive": "संग्रह से हटाएँ",
  "meeting.renamePlaceholder": "मीटिंग नाम",
  "meeting.listening": "सुन रहे हैं…",
  "meeting.ask.title": "AI से पूछें",
  "meeting.ask.placeholder": "इस मीटिंग के बारे में पूछें…",
  "meeting.ask.send": "पूछें",
  "meeting.ask.empty": "इस मीटिंग के बारे में AI से पूछें — उत्तर केवल ट्रांसक्रिप्ट पर आधारित होंगे।",
  "meeting.ask.failed": "पूछने में विफल: {error}",
  "meeting.summary.notFoundHint": "मॉडल एंडपॉइंट ने 404 लौटाया: सेटिंग्स › मॉडल सेटिंग्स में प्रदाता का API URL व मॉडल नाम जाँचें (DeepSeek का OpenAI-संगत URL https://api.deepseek.com/v1 है)।",
  "meeting.description": "लाइव कैप्शन व सारांश · ऑडियो कभी सेव नहीं",

  "meeting.filter.label": "मीटिंग स्थिति",
  "meeting.filter.all": "सभी",
  "meeting.filter.active": "सक्रिय",
  "meeting.filter.ended": "समाप्त",
  "meeting.list.today": "आज",
  "meeting.list.yesterday": "कल",
  "meeting.engine.checking": "वाक् इंजन जाँचा जा रहा है…",
  "meeting.engine.ready": "वाक् इंजन तैयार",
  "meeting.engine.missing": "वाक् पहचान तैयार नहीं — कैप्शन नहीं",
  "meeting.todos.createTask": "कार्य के रूप में जोड़ें",
  "meeting.export": "निर्यात",
  "meeting.export.markdown": "Markdown (.md)",
  "meeting.export.docx": "Word (.doc)",
  "meeting.export.pdf": "PDF",
  "meeting.export.srt": "SRT उपशीर्षक (.srt)",
  "meeting.export.vtt": "WebVTT उपशीर्षक (.vtt)",
  "meeting.export.saved": "निर्यात हो गया",
  "meeting.export.failed": "निर्यात विफल: {error}",
  "meeting.summary.title": "सारांश",
  "meeting.summary.todos": "कार्य",
  "meeting.summary.generate": "सारांश बनाएँ",
  "meeting.summary.regenerate": "फिर से बनाएँ",
  "meeting.summary.empty": "अभी कोई सारांश नहीं। बनाने के बाद समय चिह्न पर क्लिक करके ट्रांसक्रिप्ट पर जाएँ।",
  "meeting.summary.noModel": "कोई मॉडल कॉन्फ़िगर नहीं है। सेटिंग्स › मॉडल प्रदाता में सेट करें।",
  "meeting.summary.failed": "बनाने में विफल: {error}",
  "meeting.summary.templateLabel": "सारांश टेम्पलेट",
  "meeting.summary.recordingHint": "मीटिंग समाप्त होने के बाद सारांश बना सकते हैं।",
  "meeting.summary.model": "मॉडल: {model}",
  "meeting.template.weekly": "साप्ताहिक बैठक",
  "meeting.template.interview": "इंटरव्यू नोट्स",
  "meeting.template.one-on-one": "1:1",
  "meeting.template.free": "मुक्त नोट्स",
  "meeting.todos.empty": "अभी कोई कार्य नहीं। सारांश के साथ निकाले जाते हैं।",
  "meeting.todos.owner": "ज़िम्मेदार: {owner}",
  "meeting.todos.due": "समय-सीमा: {due}",
  "meeting.todos.seek": "ट्रांसक्रिप्ट पर जाएँ",
  "meeting.detect.prompt": "\"{app}\" माइक्रोफ़ोन का उपयोग कर रहा है। यह मीटिंग रिकॉर्ड करें?",
  "meeting.detect.start": "सुनना शुरू करें",  "meeting.start": "सुनना शुरू करें",
  "meeting.search.placeholder": "मीटिंग खोजें",
  "meeting.list.empty": "अभी कोई मीटिंग नहीं",
  "meeting.list.segmentCount": "{count} अंश",
  "meeting.list.hasSummary": "सारांश उपलब्ध",
  "meeting.status.recording": "रिकॉर्ड हो रहा है",
  "meeting.status.paused": "रोका गया",
  "meeting.status.ended": "समाप्त",
  "meeting.pause": "रोकें",
  "meeting.resume": "जारी रखें",
  "meeting.end": "रोकें और सहेजें",
  "meeting.delete": "मीटिंग हटाएँ",
  "meeting.deleteConfirmShort": "पुष्टि करें",
  "meeting.capture.localActive": "माइक्रोफ़ोन: कैप्चर हो रहा है",
  "meeting.capture.localIdle": "माइक्रोफ़ोन: कोई ऑडियो नहीं",
  "meeting.capture.remoteActive": "सिस्टम ऑडियो: कैप्चर हो रहा है",
  "meeting.capture.remoteIdle": "सिस्टम ऑडियो: कोई ऑडियो नहीं",
  "meeting.capture.engineMissing": "वाक् पहचान तैयार नहीं है; कैप्शन नहीं बनेंगे (सेटिंग्स › वॉइस में स्थानीय ट्रांसक्रिप्शन चालू करें या सेटिंग्स › मॉडल में वाक् पहचान (ASR) चुनें)",
  "meeting.capture.systemAudioDegraded": "सिस्टम ऑडियो कैप्चर नहीं हो रहा (अनुमति या प्लेटफ़ॉर्म सीमा); केवल माइक्रोफ़ोन",
  "meeting.detail.waitingSegments": "आवाज़ की प्रतीक्षा…",
  "meeting.detail.noSegments": "इस मीटिंग में अभी कोई कैप्शन नहीं है।",
  "meeting.empty.title": "अभी कोई मीटिंग नहीं",
  "meeting.empty.description": "«सुनना शुरू करें» दबाकर माइक्रोफ़ोन और सिस्टम ऑडियो कैप्चर करें। ऑडियो स्थानीय रूप से संसाधित होता है और कभी सहेजा नहीं जाता।",
  "meeting.source.local": "स्थानीय",
  "meeting.source.remote": "रिमोट",
  "meeting.error.unsupported": "इस संस्करण में मीटिंग सहायक समर्थित नहीं है।",
  "meeting.error.micUnavailable": "माइक्रोफ़ोन तक पहुँच नहीं है। सिस्टम अनुमतियाँ जाँचें।",
  "meeting.error.startFailed": "रिकॉर्डिंग शुरू नहीं हो सकी।",
  "meeting.speaker.remoteLabel": "रिमोट · {name}",
  "meeting.speaker.rename": "नाम बदलें",
  "meeting.speaker.namePlaceholder": "वक्ता का नाम दर्ज करें",
  "meeting.speaker.mergeInto": "इसमें मिलाएँ…",
  "meeting.speaker.assignSegment": "यह पंक्ति पुनर्निर्धारित करें",
  "meeting.speaker.assignNone": "अपरिचित (केवल रिमोट दिखाएँ)",
  "meeting.speaker.guessBadge": "AI अनुमान: {name}",
  "meeting.speaker.guessReject": "यह वही नहीं है",
  "meeting.speaker.guessTitle": "AI नाम अनुमान",
  "meeting.speaker.guessRunning": "नाम का अनुमान लगाया जा रहा है…",
  "meeting.speaker.libraryLinked": "वॉइसप्रिंट लाइब्रेरी: {name}",
  "meeting.speaker.librarySuggestion": "वॉइसप्रिंट लाइब्रेरी में «{name}» जैसा लगता है",
  "meeting.speaker.libraryUse": "यह वही है",
  "meeting.speaker.libraryDismiss": "अनदेखा करें",
  "meeting.speaker.libraryRegister": "यह आवाज़ याद रखें",
  "meeting.speaker.libraryRegisterTitle": "यह आवाज़ याद रखें",
  "meeting.speaker.libraryRegisterConfirm": "इस आवाज़ का वॉइसप्रिंट वेक्टर केवल इस डिवाइस पर सहेजा जाएगा (ऑडियो सहेजा या क्लाउड पर सिंक नहीं होता), ताकि आगे इस वक्ता को स्वतः पहचाना जा सके।",
  "meeting.speaker.libraryRegisterName": "नाम के रूप में सहेजें",
  "meeting.speaker.libraryRemove": "वॉइसप्रिंट हटाएँ",
  "meeting.speaker.managerTitle": "वक्ता",
  "meeting.speaker.searchPlaceholder": "वक्ता खोजें",
  "meeting.speaker.undo": "पिछला चरण पूर्ववत करें",
  "meeting.speaker.anonymous": "इस मीटिंग में गुमनाम",
  "meeting.speaker.anonymousHint": "केवल «वक्ता N» दिखाएँ, नाम नहीं",
  "meeting.speaker.empty": "अभी तक कोई रिमोट वक्ता नहीं पहचाना गया",
  "meeting.speaker.librarySection": "याद रखी गई आवाज़ें",
  "meeting.speaker.libraryEmpty": "अभी तक कोई आवाज़ याद नहीं की गई",
  "meeting.segment.edit": "टेक्स्ट संपादित करें",
  "meeting.segment.save": "सहेजें",
  "meeting.segment.cancel": "रद्द करें",
  "meeting.segment.remove": "यह पंक्ति हटाएँ",
  "meeting.autoEnd.prompt": "मीटिंग ऐप काट दिया गया है; {seconds} सेकंड में रिकॉर्डिंग स्वतः समाप्त हो जाएगी",
  "meeting.autoEnd.keep": "रिकॉर्डिंग जारी रखें",
  "launcher.capture.history": "स्क्रीनशॉट इतिहास",
  "launcher.capture.historyEmpty": "अभी कोई स्क्रीनशॉट इतिहास नहीं",
  "launcher.capture.historyDelete": "रिकॉर्ड हटाएँ",
  "launcher.capture.onboardingTitle": "स्वतंत्र स्क्रीनशॉट टूल",
  "launcher.capture.onboardingBody": "क्षेत्र चुनने के लिए खींचें · एनोटेशन टूल चुनें · Esc से एक-एक स्तर बाहर निकलें; सहेजने और कॉपी व्यवहार को सेटिंग्स › स्क्रीनशॉट में बदलें।",
  "launcher.capture.historyLoadFailed": "स्क्रीनशॉट इतिहास पढ़ने में विफल",
  "launcher.capture.scrollRunning": "स्क्रॉल स्क्रीनशॉट हो रहा है… {frames} फ़्रेम कैप्चर हुए",
  "launcher.capture.scrollStop": "रोकें",
  "launcher.capture.scrollResult": "लंबी छवि तैयार है",
  "launcher.capture.scrollDiscard": "छोड़ दें",
  "settings.recording.format.mp4": "MP4 (H.264 + AAC)",
  "settings.recording.format.gif": "एनिमेटेड GIF",
  "settings.recording.format.apng": "एनिमेटेड APNG",
  "settings.recording.format.webp": "एनिमेटेड WebP",
  "launcher.suggest.projectTitle": "प्रोजेक्ट बदलें",
  "launcher.suggest.slashHint": "स्लैश कमांड वर्कस्पेस एजेंट द्वारा पार्स किए जाते हैं: पूरा कमांड लिखें और Enter दबाएँ (जैसे /compact)",
  "launcher.capture.foregroundWindow": "अग्रभूमि विंडो",
  "launcher.capture.fullscreen": "पूर्ण स्क्रीन",
  "pinManager.title": "पिन प्रबंधक",
  "pinManager.selectAll": "सभी चुनें",
  "pinManager.selectNone": "चयन हटाएँ",
  "pinManager.copySelected": "चयनित कॉपी करें",
  "pinManager.saveSelected": "चयनित सहेजें",
  "pinManager.closeSelected": "चयनित बंद करें",
  "pinManager.closeOne": "बंद करें",
  "pinManager.empty": "कोई खुला पिन नहीं",
  "pinManager.savedCount": "{count} पिन सहेजे गए",
  "pinManager.copiedCount": "{count} पिन कॉपी किए गए",
  "launcher.capture.color": "रंग",
  "launcher.composer.projectSwitchHint": "प्रोजेक्ट चुनें · ▲▼ से बदलें",
  "launcher.composer.attachHint": "फ़ाइल जोड़ें {shortcut}",
  "launcher.composer.dictationHint": "वॉइस इनपुट — {shortcut} दबाए रखें",
  "launcher.dragCaptureHint": "स्क्रीनशॉट के लिए खींचें",
  "chat.placeholder.voiceHotkeyHint": ", या वॉइस इनपुट के लिए {hotkey} दबाएँ",
  "chat.composer.voice.hintLabel": "वॉइस इनपुट",
  "bots.botTokenDescription.discord": "Discord बॉट एकीकरण की योजना है।",
  "bots.botTokenDescription.wecom": "WeCom बॉट एकीकरण की योजना है।",
  "bots.feishuRegistration.success": "पंजीकरण सफल रहा",
  "browser.design.edit.appearance": "दिखावट",
  "browser.design.edit.background": "पृष्ठभूमि",
  "browser.design.edit.borderRadius": "किनारे की त्रिज्या",
  "browser.design.edit.color": "रंग",
  "browser.design.edit.content": "सामग्री",
  "browser.design.edit.fill": "भरण",
  "browser.design.edit.fontSize": "फ़ॉन्ट आकार",
  "browser.design.edit.fontWeight": "फ़ॉन्ट मोटाई",
  "browser.design.edit.kind.button": "बटन",
  "browser.design.edit.kind.container": "कंटेनर",
  "browser.design.edit.kind.heading": "शीर्षक",
  "browser.design.edit.kind.image": "छवि",
  "browser.design.edit.kind.link": "लिंक",
  "browser.design.edit.kind.text": "टेक्स्ट",
  "browser.design.edit.opacity": "अपारदर्शिता",
  "browser.design.edit.paddingBottom": "नीचे का पैडिंग",
  "browser.design.edit.paddingLeft": "बायाँ पैडिंग",
  "browser.design.edit.paddingRight": "दायाँ पैडिंग",
  "browser.design.edit.paddingTop": "ऊपर का पैडिंग",
  "browser.design.edit.parent": "मूल तत्व चुनें",
  "browser.design.edit.typography": "टाइपोग्राफ़ी",
  "browser.design.edit.weight.300": "हल्का (300)",
  "browser.design.edit.weight.400": "सामान्य (400)",
  "browser.design.edit.weight.500": "मध्यम (500)",
  "browser.design.edit.weight.600": "अर्ध-मोटा (600)",
  "browser.design.edit.weight.700": "मोटा (700)",
  "browser.design.edit.weight.800": "अति मोटा (800)",
  "browser.design.inspector.close": "डिज़ाइन निरीक्षक बंद करें",
  "browser.design.inspector.empty": "शैलियाँ संपादित करने के लिए पेज पर कोई तत्व चुनें।",
  "browser.design.inspector.height": "ऊँचाई",
  "browser.design.inspector.layout": "लेआउट",
  "browser.design.inspector.selectedCount": "{count} तत्व चुने गए",
  "browser.design.inspector.title": "डिज़ाइन निरीक्षक",
  "browser.design.inspector.width": "चौड़ाई",
  "browser.design.source.notMatched": "इस तत्व का स्रोत स्थान नहीं मिला।",
  "browser.design.source.pageUnavailable": "यह पेज संपादित नहीं किया जा सकता।",
  "browser.design.source.unreadable": "स्रोत फ़ाइल पढ़ी नहीं जा सकी।",
  "browser.design.variables": "पेज वेरिएबल",
  "browser.design.variables.empty": "कोई पेज वेरिएबल नहीं मिला।",
  "browser.design.edit.align.left": "बाएँ संरेखित करें",
  "browser.design.edit.align.center": "मध्य में संरेखित करें",
  "browser.design.edit.align.right": "दाएँ संरेखित करें",
  "browser.design.edit.customColor": "कस्टम रंग",
  "browser.design.edit.pageColors": "पेज के रंग",
  "browser.design.source.changed": "स्रोत फ़ाइल कहीं और बदल गई है। पुनः लोड करके फिर प्रयास करें।",
  "browser.design.source.notFound": "स्रोत फ़ाइल नहीं मिली।",
  "browser.design.source.undoUnavailable": "पूर्ववत करने के लिए कोई बदलाव नहीं है।",
  "browser.design.source.writeFailed": "स्रोत फ़ाइल में बदलाव लिखा नहीं जा सका।",
  "chat.contextOptimization.completedAuto": "बातचीत स्वचालित रूप से अनुकूलित की गई",
  "chat.previewCards.copyLink": "लिंक कॉपी करें",
  "chat.previewCards.openFileFailed": "यह फ़ाइल नहीं खोली जा सकी",
  "chat.previewCards.openWith": "इसके साथ खोलें…",
  "chat.previewCards.previewInSidePane": "साइड पैन में पूर्वावलोकन करें",
  "chat.remoteFolder.confirm": "इस फ़ोल्डर का उपयोग करें",
  "chat.remoteFolder.restored": "{device} पर {project} बहाल किया गया",
  "chat.remoteFolder.unresolved": "इस फ़ोल्डर से मेल खाने वाला कोई प्रोजेक्ट नहीं मिला।",
  "chat.selections.commentAddTitle": "टिप्पणी जोड़ें",
  "chat.selections.commentDelete": "टिप्पणी हटाएँ",
  "chat.selections.commentDeleted": "टिप्पणी हटा दी गई",
  "chat.selections.commentEditHint": "सहेजने के लिए Enter · रद्द करने के लिए Esc",
  "chat.selections.commentEditSave": "सहेजें",
  "chat.selections.commentEditTitle": "टिप्पणी संपादित करें",
  "chat.selections.commentHint": "सहेजने के लिए Enter · नई पंक्ति के लिए Shift+Enter",
  "chat.selections.commentPlaceholder": "टिप्पणी लिखें…",
  "chat.selections.commentSave": "टिप्पणी करें",
  "chat.selections.commentUndo": "पूर्ववत करें",
  "chat.statusPanel.viewAllChanges": "सभी बदलाव देखें",
  "chat.target.elapsed": "बीता समय {duration}",
  "chat.toolCall.fallback.error": "त्रुटि",
  "chat.toolCall.fallback.noResult": "कोई परिणाम नहीं",
  "chat.toolCall.fallback.waiting": "परिणाम की प्रतीक्षा हो रही है…",
  "chat.toolCall.kind.webFetch": "वेब फ़ेच",
  "chat.toolCall.session.accepted": "स्वीकृत",
  "chat.toolCall.session.attention": "ध्यान चाहिए",
  "chat.toolCall.session.cancelled": "रद्द किया गया",
  "chat.toolCall.session.completed": "पूर्ण",
  "chat.toolCall.session.count": "{count} सत्र",
  "chat.toolCall.session.empty": "कोई सत्र नहीं मिला।",
  "chat.toolCall.session.failed": "विफल",
  "chat.toolCall.session.found": "{count} सत्र मिले",
  "chat.toolCall.session.idle": "निष्क्रिय",
  "chat.toolCall.session.message": "संदेश",
  "chat.toolCall.session.messages": "संदेश",
  "chat.toolCall.session.more": "और परिणाम उपलब्ध हैं।",
  "chat.toolCall.session.noMessages": "कोई संदेश नहीं।",
  "chat.toolCall.session.noResult": "कोई परिणाम नहीं",
  "chat.toolCall.session.partial": "कुछ स्रोत खोजे नहीं जा सके।",
  "chat.toolCall.session.pending": "लंबित",
  "chat.toolCall.session.queued": "कतार में",
  "chat.toolCall.session.rejected": "अस्वीकृत",
  "chat.toolCall.session.result": "परिणाम",
  "chat.toolCall.session.running": "चल रहा है",
  "chat.toolCall.session.scope": "खोज का दायरा",
  "chat.toolCall.session.sessions": "सत्र",
  "chat.toolCall.session.stopped": "रुका हुआ",
  "chat.toolCall.session.target": "लक्ष्य",
  "chat.toolCall.session.textResult": "टेक्स्ट परिणाम",
  "chat.toolCall.session.timedOut": "समय समाप्त",
  "chat.toolCall.session.unknown": "अज्ञात",
  "chat.toolCall.session.unknownSession": "अज्ञात सत्र",
  "chat.toolCall.session.waitEnded": "प्रतीक्षा समाप्त",
  "chat.toolCall.session.waitingResult": "परिणाम की प्रतीक्षा हो रही है…",
  "chat.toolCall.session.ListSessions": "सत्र सूचीबद्ध करें",
  "chat.toolCall.session.ReadSession": "सत्र पढ़ें",
  "chat.toolCall.session.SendToSession": "सत्र में भेजें",
  "chat.toolCall.session.WaitSessions": "सत्रों की प्रतीक्षा करें",
  "chat.toolCall.session.ListSessions.running": "सत्र सूचीबद्ध हो रहे हैं",
  "chat.toolCall.session.ReadSession.running": "सत्र पढ़ा जा रहा है",
  "chat.toolCall.session.SendToSession.running": "सत्र में भेजा जा रहा है",
  "chat.toolCall.session.WaitSessions.running": "सत्रों की प्रतीक्षा हो रही है",
  "chat.toolCall.session.role.user": "उपयोगकर्ता",
  "chat.toolCall.session.role.assistant": "सहायक",
  "chat.toolCall.session.role.system": "सिस्टम",
  "chat.toolCall.session.role.tool": "टूल",
  "common.gotIt": "समझ गया",
  "common.hoursAgo": "{count} घंटे पहले",
  "common.justNow": "अभी-अभी",
  "common.minutesAgo": "{count} मिनट पहले",
  "common.saveChanges": "बदलाव सहेजें",
  "common.yesterday": "कल",
  "composer.inputPrediction.acceptHint": "स्वीकार करने के लिए Tab दबाएँ",
  "conversationShare.disclosure.scope.generated": "उत्पन्न सामग्री: कार्य के दौरान बनाई गई फ़ाइलें, छवियाँ और आर्टिफ़ैक्ट",
  "conversationShare.disclosure.scope.tools": "टूल कॉल और उनके परिणाम",
  "directoryBrowser.errorUnavailable": "यह निर्देशिका उपलब्ध नहीं है।",
  "directoryBrowser.opening": "खोला जा रहा है…",
  "git.branchComparison.noCommonHistory.helpBody": "वर्तमान ब्रांच का {upstream} के साथ कोई सामान्य आधार कमिट नहीं है, इसलिए Git तुलना की गणना नहीं कर सकता।",
  "imageEditor.arrow": "तीर",
  "imageEditor.ellipse": "दीर्घवृत्त",
  "imageEditor.pen": "पेन",
  "imageEditor.rectangle": "आयत",
  "imageEditor.select": "चुनें",
  "imageEditor.text": "टेक्स्ट",
  "onboarding.stepDescription.agentsFile": "माइग्रेट करने के लिए AGENTS.md निर्देशों की समीक्षा करें और चुनें।",
  "preview.image.actionFailed": "यह कार्रवाई पूरी नहीं हो सकी। फिर प्रयास करें।",
  "preview.image.saveAndChooseApp": "सहेजें और ऐप चुनें",
  "preview.image.saveAndOpen": "सहेजें और खोलें",
  "resourceManager.storage.confirmDescription.config": "इनमें सेटिंग्स, क्रेडेंशियल, यादें और वर्कस्पेस फ़ाइलें हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.devTraces": "इनमें डेवलपमेंट प्रोटोकॉल कैप्चर और सेवानिवृत्त डायग्नोस्टिक्स हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.exports": "इनमें निर्यात किए गए लॉग बंडल और फ़ीडबैक अटैचमेंट हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.logs": "इनमें ऐप और एजेंट लॉग तथा क्रैश रिपोर्ट हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.modelTrajectory": "इनमें ट्रैजेक्टरी व्यूअर द्वारा उपयोग किए जाने वाले पूर्ण मॉडल अनुरोध और प्रतिक्रिया रिकॉर्ड हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.other": "इनमें अवर्गीकृत फ़ाइलें और डेटा निर्देशिका बदलने के बाद छूटी पुरानी प्रतियाँ हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.runtimes": "इनमें बंडल किए गए एजेंट रनटाइम, Computer Use घटक और प्लगइन हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.sessionStore": "इनमें कार्य सूचकांक, सत्र स्नैपशॉट और चेकपॉइंट हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.subagentTranscripts": "इनमें सबएजेंट रन के पूर्ण बातचीत रिकॉर्ड हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "resourceManager.storage.confirmDescription.toolOutputs": "इनमें संग्रहीत टूल परिणाम, कमांड आउटपुट, छवि कैश और अस्थायी फ़ाइलें हैं; इन्हें हटाना पूर्ववत नहीं किया जा सकता।",
  "settings.evolution.evidence": "प्रमाण",
  "settings.machine.unknownRemote": "अज्ञात डिवाइस",
  "settings.mcp.failureAdvice.coding_plan_required": "इस खाते के लिए Coding Plan खरीदें या कॉन्फ़िगर करें, फिर स्थिति ताज़ा करें।",
  "settings.mcp.failureAdvice.not_authenticated": "Quin Work में साइन इन करें, फिर स्थिति ताज़ा करें।",
  "settings.mcp.failureAdvice.official_origin_untrusted": "MCP सर्वर URL जाँचें। किसी विश्वसनीय आधिकारिक पते का उपयोग करें या सर्वर कॉन्फ़िगरेशन अपडेट करें, फिर स्थिति ताज़ा करें।",
  "settings.mcpServers.import.mode.copy": "कॉपी",
  "settings.mcpServers.import.mode.copy.description": "MCP सर्वर परिभाषा को Quin Work में कॉपी करें। बाहरी एजेंट कॉन्फ़िगरेशन में बाद के बदलाव अपने आप सिंक नहीं होंगे।",
  "settings.mcpServers.import.mode.symlink": "सिमलिंक",
  "settings.mcpServers.import.mode.symlink.description": "बाहरी एजेंट कॉन्फ़िगरेशन के लिए निर्देशिका लिंक बनाएँ। Quin Work बाद के स्रोत बदलावों का अनुसरण करता है, लेकिन MCP सर्वर उस स्रोत पाथ के उपलब्ध रहने पर निर्भर करता है।",
  "settings.mcpServers.import.modeHelp": "आयात मोड सहायता",
  "settings.mcpServers.import.modeLabel": "आयात मोड",
  "settings.mcpServers.import.skipReason.targetExists": "लक्ष्य पहले से मौजूद है",
  "settings.modelProvider.modelMetadata.invalid.inputFormat": "टेक्स्ट इनपुट आवश्यक है",
  "settings.scope.deviceConnecting": "{device} से कनेक्ट हो रहा है…",
  "settings.scope.deviceOffline": "{device} ऑफ़लाइन है",
  "settings.scope.localDevice": "यह कंप्यूटर",
  "sourceServer.restartCompletedToast": "{source} पुनः आरंभ और पुनः कनेक्ट हो गया।",
  "sourceServer.restartFailedToast": "{source} पुनः आरंभ नहीं किया जा सका। रिमोट डिवाइस के अंतर्गत लॉग देखें और फिर प्रयास करें।",
  "sourceServer.stopCompletedToast": "{source} रोक दिया गया।",
  "sourceServer.stopFailedToast": "{source} रोका नहीं जा सका। रिमोट डिवाइस के अंतर्गत लॉग देखें और फिर प्रयास करें।",
  "sourceServer.reinstallCompletedToast": "{source} पुनः स्थापित और पुनः कनेक्ट हो गया।",
  "sourceServer.reinstallFailedToast": "{source} पुनः स्थापित नहीं किया जा सका। रिमोट डिवाइस के अंतर्गत लॉग देखें और फिर प्रयास करें।",
  "ssh.validation.hostRequired": "होस्ट आवश्यक है",
  "ssh.validation.port": "पोर्ट 1 से 65535 के बीच होना चाहिए",
  "ssh.validation.usernameRequired": "उपयोगकर्ता नाम आवश्यक है",
  "taskList.managedWorktreeLabel": "प्रबंधित वर्कट्री",
  "webRemoteControl.switchDevice": "डिवाइस बदलें",
  "webRemoteControl.unnamedDevice": "बिना नाम का डिवाइस",
  "workspaceSidebar.manageDevice": "डिवाइस प्रबंधित करें",
  "workspaceSidebar.openProjectHint": "इस डिवाइस पर काम शुरू करने के लिए कोई प्रोजेक्ट खोलें।",
  "workspaceSidebar.reconnectProjectHint": "इस डिवाइस पर प्रोजेक्ट खोलने के लिए पुनः कनेक्ट करें।",
  "workspaceSidebar.recoveringAutomaticAttempt": "स्वचालित रूप से पुनः कनेक्ट हो रहा है ({attempt}/{limit})",
};

export default hiIN;
