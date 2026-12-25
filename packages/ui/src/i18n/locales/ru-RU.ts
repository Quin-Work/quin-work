import { requestSecurityMessagesRuRU } from "../../request-security-edition/messages.js";
/**
 * Русский（ru-RU）переводы.
 *
 * I0 只完成语言枚举与回退；I1/I2 的翻译尚未开始，因此这里是**骨架包**：
 * 空对象 + IntlProvider 的合并回退（缺键回落 en-US），新语言在功能上完全可用，
 * 只是文案仍是英文。补翻译时在这里逐个加键即可，不需要改加载链路。
 */
const ruRU: Record<string, string> = {
  // 设置页：启动器 / 截图 / OCR / 录屏。
  "settings.launcher.title": "Лаунчер",
  "settings.launcher.enabled": "Включить глобальную горячую клавишу лаунчера",
  "settings.launcher.enabledHint": "При выключении клавиша вызова перестанет реагировать; диктовка и захват экрана внутри капсулы останутся доступны.",
  "settings.launcher.hotkeyUnavailable.accessibility": "Сочетание не работает: включите доступ «Универсальный доступ» для Quin Work",
  "settings.launcher.hotkeyUnavailable.other": "Не удалось зарегистрировать сочетание: возможно, его использует другое приложение",
  "settings.launcher.hotkeyUnavailable.openSettings": "Открыть системные настройки",
  "settings.launcher.hotkeyUnavailable.retry": "Проверить снова",
  "settings.launcher.hotkeyUnavailable.tapOnly": "Удержание для диктовки недоступно в этой среде; это сочетание поддерживает только нажатие для вызова",
  "settings.launcher.shortcut": "Клавиша вызова",
  "settings.launcher.shortcutHint": "Оставьте пустым, чтобы не регистрировать глобальную горячую клавишу. По умолчанию: {default}.",
  "settings.launcher.sound": "Звуковые сигналы",
  "settings.launcher.soundHint": "Проигрывать оригинальные звуки при завершении задачи, успешном копировании, затворе снимка, диктовке и начале/остановке записи экрана.",
  "settings.launcher.captureNote": "Захват перетаскиванием",
  "settings.launcher.captureNoteHint": "Нажмите кнопку камеры или потяните внутри лаунчера, чтобы выделить область, сделать снимок и прикрепить его.",
  "settings.launcher.captureNoteValue": "Встроено",
  "settings.screenshot.title": "Снимок экрана",
  "settings.screenshot.enabled": "Включить отдельный инструмент снимков экрана",
  "settings.screenshot.enabledHint": "При выключении отдельная горячая клавиша снимка будет освобождена; захват перетаскиванием в лаунчере не затрагивается.",
  "settings.screenshot.shortcut": "Горячая клавиша снимка экрана",
  "settings.screenshot.shortcutHint": "Оставьте пустым, чтобы не регистрировать отдельную горячую клавишу снимка экрана; по умолчанию F1.",
  "settings.screenshot.delay": "Задержка снимка (секунды)",
  "settings.screenshot.delayHint": "Обратный отсчёт перед заморозкой экрана для отдельного снимка; 0 — снимок сразу.",
  "settings.screenshot.saveDir": "Папка сохранения",
  "settings.screenshot.saveDirHint": "Если поле пустое, сохраняется в системную папку «Изображения».",
  "settings.screenshot.saveDirPlaceholder": "Системная папка «Изображения»",
  "settings.screenshot.template": "Шаблон имени файла",
  "settings.screenshot.templateHint": "Поддерживаются заполнители YYYY, MM, DD, HH, mm, ss.",
  "settings.screenshot.format": "Формат изображения",
  "settings.screenshot.formatHint": "Кодировщик WebP пока не предоставлен; сейчас можно сохранять только PNG и JPEG.",
  "settings.screenshot.formatWebpUnavailable": "WebP (кодировщик пока не предоставлен)",
  "settings.screenshot.format.png": "PNG",
  "settings.screenshot.format.jpeg": "JPEG",
  "settings.screenshot.quality": "Качество изображения",
  "settings.screenshot.qualityValue": "Качество {value}",
  "settings.screenshot.afterCopy": "Действие после копирования",
  "settings.screenshot.afterCopyHint": "Поведение по умолчанию после успешного копирования отдельного снимка экрана.",
  "settings.screenshot.afterCopy.exit": "Скопировать и закрыть",
  "settings.screenshot.afterCopy.pin": "Скопировать и закрепить",
  "settings.screenshot.afterCopy.save": "Скопировать и сохранить",
  "settings.screenshot.afterCopy.silent": "Скопировать и закрыть без уведомления",
  "settings.screenshot.afterCopy.launcher": "Скопировать и открыть лаунчер",
  "settings.screenshot.scrollInterval": "Интервал прокруточного снимка (мс)",
  "settings.screenshot.scrollIntervalHint": "Интервал между прокруткой и захватом, от 20 до 2000 мс.",
  "settings.screenshot.scrollIncludeToolbar": "Включать панель инструментов в прокруточный снимок",
  "settings.screenshot.scrollIncludeToolbarHint": "По умолчанию панель инструментов снимка не попадает на длинное изображение.",
  "settings.screenshot.historyMaxItems": "Максимум записей в истории",
  "settings.screenshot.historyMaxDays": "Максимум дней хранения истории",
  "settings.screenshot.scrollNote": "Прокруточный снимок",
  "settings.screenshot.scrollNoteHint": "Для прокруточного снимка нужна платформенная инъекция прокрутки; текущая версия явно сообщает, что пока не поддерживает её.",
  "settings.screenshot.scrollNoteValue": "Пока не предоставлено",
  "settings.ocr.title": "OCR",
  "settings.ocr.mode": "Режим распознавания",
  "settings.ocr.modeHint": "По умолчанию локальное офлайн-распознавание; при переключении на удалённый режим в настроенную вами модель машинного зрения отправляется только PNG выделенной области.",
  "settings.ocr.mode.local": "Локально офлайн",
  "settings.ocr.mode.remote": "Удалённая модель",
  "settings.ocr.localNote": "Локальный офлайн-режим",
  "settings.ocr.localNoteHint": "В Windows используется системный OCR, в macOS — Vision; если компонент не установлен, показывается понятное сообщение.",
  "settings.ocr.localNoteValue": "Без сети",
  "settings.ocr.remoteBaseUrl": "Адрес удалённого API",
  "settings.ocr.remoteBaseUrlHint": "Укажите корневой адрес OpenAI-совместимого API модели зрения (например, /api/v3 или /v1 у Doubao / DeepSeek).",
  "settings.ocr.remoteModel": "Имя удалённой модели",
  "settings.ocr.remoteModelHint": "Выберите мультимодальную модель с поддержкой изображений; уточните на официальном сайте производителя.",
  "settings.ocr.remoteModelPlaceholder": "например, doubao-1-5-vision-pro или deepseek-vl",
  "settings.ocr.apiKey": "Ключ API",
  "settings.ocr.apiKeyHint": "Ключ хранится в системной службе зашифрованных учётных данных и не записывается в setting.json.",
  "settings.ocr.apiKeySavedHint": "Ключ сохранён; введите новый, чтобы перезаписать его.",
  "settings.ocr.apiKeyPlaceholder": "Введите новый ключ",
  "settings.ocr.saveApiKey": "Сохранить ключ",
  "settings.ocr.apiKeySaved": "Ключ удалённого OCR сохранён",
  "settings.ocr.language": "Подсказка языка распознавания",
  "settings.ocr.languageHint": "Необязательно, например zh-Hans / en-US; оставьте пустым для автоопределения.",
  "settings.ocr.copyResult": "Копировать текст после OCR",
  "settings.ocr.copyResultHint": "Автоматически копировать результат распознавания в буфер обмена.",
  "settings.recording.title": "Запись экрана",
  "settings.recording.enabled": "Включить запись экрана",
  "settings.recording.enabledHint": "При выключении горячая клавиша и точки входа записи экрана освобождаются.",
  "settings.recording.shortcut": "Горячая клавиша записи экрана",
  "settings.recording.shortcutHint": "Оставьте пустым, чтобы не регистрировать глобальную горячую клавишу записи экрана.",
  "settings.recording.regionMode": "Область записи по умолчанию",
  "settings.recording.regionMode.region": "Область",
  "settings.recording.regionMode.display": "Текущий дисплей",
  "settings.recording.regionMode.window": "Окно",
  "settings.recording.systemAudio": "Системный звук",
  "settings.recording.systemAudioHint": "Записывать воспроизводимый системой звук (в Windows — нативный loopback; в macOS 14.2+ нужно разрешение на запись экрана).",
  "settings.recording.microphone": "Микрофон",
  "settings.recording.microphoneHint": "Также записывать микрофон и смешивать его с системным звуком.",
  "settings.recording.frameRate": "Частота кадров",
  "settings.recording.resolution": "Разрешение",
  "settings.recording.resolution.720p": "720p",
  "settings.recording.resolution.1080p": "1080p",
  "settings.recording.resolution.native": "Исходное разрешение",
  "settings.recording.format": "Формат экспорта",
  "settings.recording.formatHint": "WebM и MP4 записываются напрямую; GIF/APNG/WebP перекодируются по кадрам после записи (до 300 кадров, 12 fps).",
  "settings.recording.format.webm": "WebM (VP9/VP8 + Opus)",
  "settings.recording.formatUnavailable": "{format} (кодировщик пока не предоставлен)",
  "settings.recording.quality": "Качество",
  "settings.recording.qualityValue": "Качество {value}",
  "settings.recording.countdown": "Обратный отсчёт записи (секунды)",
  "settings.recording.countdownHint": "Диапазон 0–60; 0 — начать запись сразу.",
  "settings.recording.saveDir": "Папка сохранения",
  "settings.recording.saveDirPlaceholder": "Системная папка «Видео»",
  "settings.recording.template": "Шаблон имени файла",
  "settings.recording.showCursor": "Записывать курсор мыши",
  "settings.recording.formatNote": "Кодировщик экспорта",
  "settings.recording.formatNoteHint": "Все форматы доступны; MP4 зависит от поддержки H.264 в Chromium и при её отсутствии показывает понятную ошибку.",
  "settings.recording.formatNoteValue": "WebM / MP4 / GIF / APNG / WebP",
  // 桌面启动器 / 截图 / 录屏（独立窗口）。
  "launcher.placeholder": "Скажите Quin Work, что нужно сделать…",
  "launcher.dictating": "Слушаю…",
  "launcher.send": "Отправить",
  "launcher.attach": "Добавить вложение",
  "launcher.screenshot": "Снимок экрана",
  "launcher.dictationStart": "Начать диктовку",
  "launcher.dictationStop": "Остановить диктовку",
  "launcher.selectProject": "Выбрать проект",
  "launcher.projectPickerTitle": "Выберите проект",
  "launcher.noProject": "Нет доступных проектов",
  "launcher.noProjectHint": "Сначала откройте проект в главном окне, затем вернитесь в лаунчер, чтобы отправить задачу.",
  "launcher.removeAttachment": "Удалить вложение",
  "launcher.needContent": "Введите текст или добавьте вложения",
  "launcher.needPromptText": "Добавьте описание задачи",
  "launcher.needProject": "Сначала выберите проект",
  "launcher.pickFileFailed": "Не удалось выбрать файл",
  "launcher.toast.submitFailed": "Не удалось отправить. Повторите попытку.",
  "launcher.dictation.failed": "Диктовка не удалась. Повторите попытку.",
  "launcher.dictation.micError": "Нет доступа к микрофону. Проверьте системные разрешения.",
  "launcher.mini.title": "Quin приступил к работе",
  "launcher.mini.viewTask": "Посмотреть задачу →",
  "launcher.onboarding.badge": "Первый раз",
  "launcher.onboarding.title": "Добро пожаловать в лаунчер Quin Work",
  "launcher.onboarding.body": "Выберите проект и введите задачу; зажмите горячую клавишу, чтобы говорить, или потяните, чтобы сделать снимок.",
  "launcher.onboarding.tipSubmit": "Введите задачу и нажмите Enter, чтобы добавить её в список задач",
  "launcher.onboarding.tipDictation": "Зажмите горячую клавишу дольше 0,4 с, чтобы начать голосовую диктовку",
  "launcher.onboarding.tipCapture": "Нажмите кнопку снимка или потяните в этом окне, чтобы выделить область",
  "launcher.onboarding.shortcutHint": "Нажмите {shortcut} в любой момент для вызова",
  "launcher.onboarding.start": "Начать",
  "launcher.capture.freezeFailed": "Не удалось захватить экран",
  "launcher.capture.countdownHint": "Снимок экрана начнётся через мгновение",
  "launcher.capture.dragHint": "Потяните, чтобы выделить область снимка · Esc — выход",
  "launcher.capture.magnifierHint": "Shift переключает RGB/HEX · Ctrl+C копирует значение цвета",
  "launcher.capture.colorCopied": "Цвет скопирован {color}",
  "launcher.capture.tool.select": "Выбрать / переместить",
  "launcher.capture.tool.rect": "Прямоугольник",
  "launcher.capture.tool.ellipse": "Эллипс",
  "launcher.capture.tool.arrow": "Стрелка",
  "launcher.capture.tool.line": "Линия",
  "launcher.capture.tool.pen": "Карандаш",
  "launcher.capture.tool.highlight": "Выделение",
  "launcher.capture.tool.mosaic": "Мозаика",
  "launcher.capture.tool.text": "Текст",
  "launcher.capture.tool.number": "Номер",
  "launcher.capture.tool.eraser": "Ластик",
  "launcher.capture.strokeWidth": "Толщина линии {width}",
  "launcher.capture.undo": "Отменить",
  "launcher.capture.redo": "Повторить",
  "launcher.capture.copy": "Копировать",
  "launcher.capture.saveAs": "Сохранить как",
  "launcher.capture.download": "Скачать",
  "launcher.capture.pin": "Закрепить",
  "launcher.capture.ocr": "Извлечь текст",
  "launcher.capture.scroll": "Прокруточный снимок",
  "launcher.capture.scrollUnsupported": "На этой платформе прокруточный снимок пока не поддерживается",
  "launcher.capture.textPlaceholder": "Введите текст и нажмите Enter для подтверждения",
  "launcher.capture.ocrResult": "Результат распознавания",
  "launcher.capture.ocrLoading": "Распознавание текста…",
  "launcher.capture.ocrRetry": "Повторить",
  "launcher.capture.ocrEmpty": "(Текст не распознан)",
  "launcher.capture.ocrFailed": "Не удалось распознать текст",
  "launcher.capture.ocrCopied": "Распознанный текст скопирован",
  "launcher.capture.copyFailed": "Не удалось скопировать",
  "launcher.capture.copiedToLauncher": "Скопировано и добавлено как вложение",
  "launcher.capture.copied": "Скопировано в буфер обмена",
  "launcher.capture.pinFailed": "Не удалось закрепить",
  "launcher.capture.saved": "Сохранено",
  "launcher.capture.saveFailed": "Не удалось сохранить",
  "launcher.capture.pinned": "Закреплено на экране",
  "launcher.ocr.modeLocal": "Локально",
  "launcher.ocr.modeRemote": "Удалённо",
  "recording.countdown": "Обратный отсчёт",
  "recording.pause": "Пауза",
  "recording.resume": "Продолжить",
  "recording.stop": "Остановить",
  "recording.cancel": "Отмена",
  "recording.exporting": "Экспорт видео…",
  "recording.saved": "Запись экрана сохранена",
  "recording.savedTo": "Сохранено в {path}",
  "recording.idle": "Готово к записи",
  "recording.startFailed": "Не удалось начать запись: {error}",
  "recording.micError": "Нет доступа к микрофону",
  "recording.emptyRecording": "Кадры не записаны",
  "recording.saveFailed": "Не удалось сохранить запись",
  "chat.capsule.activity.cancelled": "Отменено",
  "chat.capsule.activity.completed": "Завершено",
  "chat.capsule.activity.failed": "Ошибка",
  "chat.capsule.activity.finished": "Завершено",
  "chat.capsule.activity.history": "История активности",
  "chat.capsule.activity.running": "Активно",
  "chat.capsule.activity.stopped": "Остановлено",
  "chat.capsule.activityLabel": "Активность",
  "chat.capsule.branch": "Ветка",
  "chat.capsule.fileChanged": "Изменено",
  "chat.capsule.files": "Изменено файлов: {count}",
  "chat.capsule.files.one": "Изменён {count} файл",
  "chat.capsule.goal.failed": "Ошибка",
  "chat.capsule.goal.notSatisfied": "Не достигнуто",
  "chat.capsule.goal.paused": "Приостановлено",
  "chat.capsule.goal.verified": "Завершено",
  "chat.capsule.goal.verifying": "Проверка",
  "chat.capsule.last-turn": "Прошлый ход",
  "chat.capsule.staged": "Проиндексировано",
  "chat.capsule.todo.completed": "Завершено",
  "chat.capsule.todo.pending": "В ожидании",
  "chat.capsule.todo.running": "В процессе",
  "chat.capsule.unstaged": "Не проиндексировано",
  "chat.officeSuggestions.setting": "Проактивные подсказки задач",
  "chat.officeSuggestions.settingDescription":
    "Доступно только в офисном режиме.",
  "chat.plugins.browseMarketplace": "Открыть маркетплейс плагинов",
  "chat.plugins.loadError":
    "Не удалось загрузить плагины. Откройте меню снова, чтобы повторить.",
  "chat.officeSuggestions.saveError":
    "Не удалось сохранить настройки подсказок. Повторите попытку.",
  "chat.officeSuggestions.refresh": "Показать ещё",
  "chat.officeSuggestions.closeTitle": "Отключить подсказки задач?",
  "chat.officeSuggestions.closeDescription":
    "Их можно снова включить в настройках.",
  "chat.officeSuggestions.closeError":
    "Не удалось отключить подсказки. Повторите попытку.",
  "chat.selections.comment": "Аннотировать",
  "chat.selections.previewSideBlocked":
    "Сначала обработайте ожидающие запросы в основной задаче или побочном диалоге.",
  "chat.selections.previewSideUnavailable":
    "Используйте редактируемую основную задачу с поддержкой побочных диалогов.",
  "chat.selections.file": "{name} · Выделение",
  "chat.selections.mixedCount": "Выделений: {count}",
  "chat.previewCards.openExternalFailed": "Не удалось открыть файл в браузере",
  "chat.composer.contextSearchHint":
    "Начните ввод для поиска плагинов, файлов и чатов",
  "chat.annotation.overview.title": "Заметки о совместной работе",
  "chat.annotation.overview.summary": "Открыто: {open} / всего: {total}",
  "chat.annotation.overview.self": "Я",
  "chat.annotation.overview.kind.assign": "Назначено",
  "chat.annotation.overview.kind.mark": "Отмечено",
  "chat.annotation.overview.resolved": "Решено",
  "chat.annotation.overview.resolve": "Отметить как решённое",
  "chat.annotation.overview.unresolve": "Открыть заново",
  "chat.annotation.overview.remove": "Удалить заметку",
  "chat.readAloud.start": "Прочитать вслух",
  "chat.readAloud.stop": "Остановить чтение",
  "chat.readAloud.progress": "Часть {index}/{count}",
  "chat.readAloud.error.failed":
    "Не удалось прочитать вслух. Проверьте, что у поставщика моделей в настройках включена возможность «синтез речи».",
  "chat.readAloud.error.tooLong":
    "Эта часть слишком длинная для чтения за один раз. Читайте её меньшими фрагментами.",
  "chat.readAloud.error.tooLarge":
    "Синтезированный звук слишком большой. Читайте меньшими фрагментами.",
  "chat.readAloud.error.playback":
    "Не удалось воспроизвести — возможно, нет доступного устройства вывода звука.",
  "chat.generateImage.action": "Сгенерировать изображение",
  "chat.quickTask.weeklyReport": "Недельный отчёт",
  "chat.quickTask.weeklyReport.prompt":
    "Составьте недельный отчёт о прогрессе за эту неделю.",
  "chat.quickTask.bugfix": "Исправление ошибки",
  "chat.quickTask.bugfix.prompt":
    "Изучите текущие ошибки в проекте и исправьте их.",
  "chat.quickTask.ppt": "Презентация PPT",
  "chat.quickTask.ppt.prompt": "Помогите создать презентацию PPT.",
  "chat.quickTask.scheduled": "Задача по расписанию",
  "chat.quickTask.scheduled.prompt":
    "Создайте задачу по расписанию, которая запускается автоматически в заданное мной время.",
  "chat.promptPolish.title": "Оптимизировать prompt",
  "chat.promptPolish.loading": "Оптимизация...",
  "chat.promptPolish.cancel": "Отмена",
  "chat.promptPolish.undo": "Отменить генерацию",
  "chat.promptPolish.disabled.empty":
    "Введите инструкцию перед оптимизацией prompt",
  "chat.promptPolish.disabled.template":
    "Оптимизация prompt не поддерживается для ввода из шаблона",
  "chat.promptPolish.disabled.structured":
    "Содержимое включает структурированные элементы, которые пока не поддерживаются",
  "chat.promptPolish.failed.generic":
    "Не удалось оптимизировать prompt. Исходный текст восстановлен. Его можно отправить напрямую",
  "chat.promptPolish.failed.detail":
    "Не удалось оптимизировать prompt: {detail}",
  "chat.generateImage.promptLabel": "Prompt",
  "chat.generateImage.promptPlaceholder":
    "Опишите нужное изображение. Например: кот дремлет на холсте, акварель",
  "chat.generateImage.count": "Изображения",
  "chat.generateImage.submit": "Сгенерировать",
  "chat.generateImage.success": "Сгенерировано изображений: {count}. {cost}",
  "chat.generateImage.cost": "Стоимость {amount}",
  "chat.generateImage.costUnknown":
    "Стоимость неизвестна (у этого поставщика не настроена цена)",
  "chat.generateImage.failed":
    "Не удалось сгенерировать изображение. Проверьте журналы или включите возможность генерации изображений для своего поставщика.",
  "chat.generateImage.resultLabel": "Результат",
  "chat.generateImage.downgraded":
    "Выполнен переход на резервного поставщика «{provider}» (предшествующий ему отказал; всего попыток: {tried}).",
  "chat.generateImage.imageReadFailed": "Не удалось прочитать изображение",
  "chat.composer.voice.start": "Голосовой ввод (сочетание клавиш)",
  "chat.composer.voice.recording":
    "Запись {elapsed} — нажмите, чтобы остановить и распознать; Alt+клик — отмена",
  "chat.composer.voice.transcribing": "Распознавание…",
  "chat.composer.voice.hotkeyHint": "(или нажмите {hotkey})",

  "chat.composer.voice.holdHint": "Голосовой ввод — удерживайте правый Alt",

  "launcher.shortcutAltLeft": "Левый Alt",

  "launcher.shortcutAltRight": "Правый Alt",

  "chat.composer.voice.notConfigured": "Распознавание речи не настроено. Включите локальную транскрипцию в «Настройки › Голос» или отметьте «Распознавание речи (ASR)» в возможностях модели в «Настройки › Модели», затем записывайте.",

  "chat.composer.voice.goSettings": "Открыть настройки",
  "chat.composer.voice.privacy.machine":
    "Запись отправляется только на локальный адрес {host} — она не покидает этот компьютер",
  "chat.composer.voice.privacy.lan":
    "Запись отправляется только на адрес локальной сети {host} — она не покидает вашу сеть",
  "chat.composer.voice.privacy.public": "Запись будет отправлена на {host}",
  "chat.composer.voice.privacy.providers":
    "Запись будет отправлена одному из настроенных поставщиков распознавания речи: {labels}",
  "chat.composer.voice.error.unsupported":
    "Голосовой ввод недоступен: в этой среде нельзя записывать звук.",
  "chat.composer.voice.error.permissionDenied":
    "Доступ к микрофону запрещён. Разрешите Quin Work использовать микрофон в системных настройках и повторите попытку.",
  "chat.composer.voice.error.noDevice":
    "Микрофон не найден. Подключите устройство и повторите попытку.",
  "chat.composer.voice.error.noAudio":
    "Звук не записан. Проверьте микрофон и повторите попытку.",
  "chat.composer.voice.error.tooLarge":
    "Запись слишком большая (до {limit} КБ на одну запись). Записывайте более короткими фрагментами.",
  "chat.composer.voice.error.invalidAudio":
    "Данные записи неполные. Запишите заново.",
  "chat.composer.voice.error.writeFailed":
    "Не удалось записать запись в рабочую область (права доступа или диск).",
  "chat.composer.voice.error.transcribeFailed":
    "Не удалось распознать речь. Проверьте, что у поставщика моделей в настройках включена возможность «преобразование речи в текст».",
  "chat.composer.voice.autoSend.countdown": "Отправка через {seconds} с",
  "chat.composer.voice.autoSend.undo": "Отменить",
  "chat.composer.voice.autoSend.undoLabel":
    "Отменить автоотправку (осталось {seconds} с)",
  "chat.composer.voice.autoSend.undoWindow":
    "Распознано: автоматическая отправка через {seconds} с. Можно отменить.",
  "chat.composer.voice.autoSendHeld":
    "Не удалось отправить автоматически — распознанный текст ожидает в поле ввода.",
  "chat.composer.contextShortcut": "Добавить контекст",
  "chat.composer.capabilityShortcut": "Выбрать возможности",
  "chat.composer.skillShortcut": "Выбрать навыки",
  "chat.composer.addSection": "Добавить",
  "chat.composer.addWorkflow": "Рабочий процесс",
  "chat.composer.attachment": "Вложения",
  "chat.permission.feedback.ariaLabel":
    "Необязательный отзыв для модели при отказе",
  "chat.permission.feedback.placeholder":
    "Скажите модели, что сделать вместо этого...",
  "chat.runtimeExit.outOfMemory":
    "Фоновая среда выполнения неожиданно завершилась: в системе закончилась память. Возможно, другая программа использует много памяти. Выполнявшиеся задачи и субагенты прерваны.",
  "chat.runtimeExit.generic":
    "Фоновая среда выполнения неожиданно завершилась. Выполнявшиеся задачи и субагенты прерваны.",
  "chat.runtimeExit.dismiss": "Закрыть",
  "chat.loading.working": "Работаю",
  "common.loading": "Загрузка...",
  "common.listSeparator": ", ",
  "common.generating": "Генерация...",
  "common.connecting": "Подключение...",
  "common.cancel": "Отмена",
  "common.retry": "Повторить",
  "common.close": "Закрыть",
  "chat.plan.removeMarker": "Убрать план из следующей отправки",
  "common.confirm": "Подтвердить",
  "common.more": "Ещё",
  "common.refresh": "Обновить",
  "common.open": "Открыть",
  "common.save": "Сохранить",
  "common.saving": "Сохранение...",
  "common.delete": "Удалить",
  "chat.statusPanel.endedAgents": "Завершённые",
  "chat.statusPanel.endedWorkflows": "Завершённые рабочие процессы",
  "chat.statusPanel.workflowsLive": "Выполняется: {count}",
  "chat.selections.addToTask": "Добавить в чат",
  "chat.selections.askInSideChat": "Добавить в побочный чат",
  "chat.selections.sideBlocked":
    "Обработайте запрос побочного диалога, прежде чем добавлять новое выделение.",
  "chat.selections.count": "Аннотаций: {count}",
  "chat.selections.remove": "Удалить аннотацию",
  "chat.selections.type.user": "Сообщение пользователя",
  "chat.selections.type.assistant": "Сообщение ассистента",
  "chat.selections.type.reasoning": "Рассуждение",
  "chat.selections.type.tool": "Результат инструмента",
  "chat.selections.limit.single":
    "Аннотация может цитировать не более 8 000 символов.",
  "chat.selections.limit.total":
    "Аннотации могут цитировать не более 16 000 символов в сумме.",
  "chat.toolbar.model.loadFailedRetry":
    "Не удалось загрузить модели. Повторить",
  "chat.toolbar.model.remoteWaiting": "Ожидание удалённых моделей",
  "chat.toolbar.model.targetMissing": "Нет целевой модели",
  "chat.codeComments.one": "Комментариев: 1",
  "chat.codeComments.many": "Комментариев: {count}",
  "chat.codeComments.remove": "Удалить комментарии к коду",
  "chat.codeCommentCards.expandAll": "Показать комментарии ({count})",
  "chat.codeCommentCards.collapseAll": "Свернуть комментарии",
  "chat.codeCommentCards.openReview": "Открыть ревью кода для {title}",
  "chat.webElements.one": "Веб-элементов: 1",
  "chat.pptxElements.one": "Элементов слайда: 1",
  "chat.pptxElements.many": "Элементов слайда: {count}",
  "chat.pptxElements.remove": "Удалить элемент слайда",
  "chat.pptxElements.previewFileMissing":
    "Указанная презентация больше не существует.",
  "chat.pptxElements.previewPageMissing":
    "Слайда {pageNumber} больше нет. Открыта презентация.",
  "chat.pptxElements.previewSourceChanged":
    "Презентация изменилась. Открыт слайд {pageNumber}, но его содержимое может отличаться.",
  "chat.pptxElements.previewScopeUnavailable":
    "Эта ссылка на презентацию недоступна в текущем рабочем пространстве.",
  "chat.webElements.many": "Выбрано: {count}",
  "chat.webElements.remove": "Удалить контекст веб-элемента",
  "common.back": "Назад",
  "common.next": "Далее",
  "chat.history.loadingOlderMessages": "Загрузка более ранних сообщений...",
  "chat.history.loadOlderMessages": "Загрузить более ранние сообщения",
  "chat.pendingCommand.discarded":
    "Ввод, отправленный до перезапуска CLI, не попал в диалог. Подтвердите, отправить ли его снова.",
  "chat.pendingCommand.resend": "Отправить снова",
  "chat.pendingCommand.dismiss": "Позже",
  "chat.workspaceHookPending.message":
    "Хуков рабочего пространства на проверке: {count}; в этом сеансе они отключены",
  "chat.workspaceHookPending.review": "Проверить",
  "chat.workspaceHookPending.dismiss": "Скрыть",
  "chat.toolCall.agent.openInSidePane": "Открыть в боковой панели",
  "chat.changeSummary.filesChanged.one": "Изменено файлов: {count}",
  "chat.changeSummary.filesChanged.other": "Изменено файлов: {count}",
  "chat.changeSummary.expand": "Развернуть изменённые файлы",
  "chat.changeSummary.collapse": "Свернуть изменённые файлы",
  "chat.changeSummary.diffUnavailable": "Предпросмотр diff сейчас недоступен.",
  "chat.changeSummary.review": "Ревью",
  "chat.changeSummary.openInEditor": "Открыть в редакторе",
  "chat.changeSummary.rewind": "Отменить",
  "chat.changeSummary.reapply": "Применить снова",
  "chat.changeSummary.reverted": "Отменено",
  "chat.changeSummary.rewindDialog.title": "Отменить изменения файлов",
  "chat.changeSummary.rewindDialog.description":
    "Перед записью Quin повторно проверяет текущее содержимое файлов. Если файл изменил другой процесс, ни один файл не будет записан.",
  "chat.changeSummary.rewindDialog.loading":
    "Проверка файлов, которые можно откатить…",
  "chat.changeSummary.rewindDialog.safeTitle":
    "Можно безопасно отменить: {count}",
  "chat.changeSummary.rewindDialog.unsafeTitle":
    "Нельзя безопасно отменить: {count}",
  "chat.changeSummary.rewindDialog.ignoredTitle": "Пропущено: {count}",
  "chat.changeSummary.rewindDialog.noSafeFiles":
    "Нет файлов, которые можно безопасно отменить.",
  "chat.changeSummary.rewindDialog.noUnsafeFiles":
    "Небезопасных файлов не найдено.",
  "chat.changeSummary.rewindDialog.noPreview": "Предпросмотр пока недоступен.",
  "chat.changeSummary.rewindDialog.confirm": "Отменить файлы",
  "chat.changeSummary.rewindDialog.cannotApply":
    "Как минимум один файл небезопасен, поэтому ни один файл не записан.",
  "chat.changeSummary.rewindDialog.error":
    "Не удалось отменить изменения файлов. Повторите попытку.",
  "chat.changeSummary.rewindDialog.operationCount": "Изменений: {count}",
  "chat.changeSummary.rewindDialog.reason.bashIgnored":
    "изменение bash/shell пропущено",
  "chat.changeSummary.rewindDialog.reason.checkpointMissing":
    "контрольная точка отсутствует",
  "chat.changeSummary.rewindDialog.reason.checkpointUnreadable":
    "контрольная точка не читается",
  "chat.changeSummary.rewindDialog.reason.externalModified":
    "файл изменён извне",
  "chat.changeSummary.rewindDialog.reason.fileReadFailed":
    "текущий файл не читается",
  "chat.changeSummary.rewindDialog.reason.unsupportedCheckpoint":
    "старую контрольную точку нельзя безопасно восстановить",
  "chat.edit.resetConversationAndFiles": "Сбросить чат и файлы",
  "chat.edit.resetConversationAndFiles.tooltip": "Сбросить вместе с файлами",
  "chat.edit.resetConversationAndFiles.available":
    "Восстановить файлы этого хода, сбросить диалог и отправить",
  "chat.edit.resetConversationAndFiles.noFiles":
    "В этом ходе нет обратимых изменений файлов",
  "chat.edit.resetConversationAndFiles.reverted":
    "Изменения файлов этого хода уже отменены",
  "chat.edit.resetConversationAndFiles.running":
    "Дождитесь остановки текущей работы",
  "chat.edit.resetConversationAndFiles.unavailable":
    "Сеанс выполняется или есть ожидающий запрос. Отменить можно после завершения.",
  "chat.edit.workspaceConflict.title": "Не удалось безопасно сбросить файлы",
  "chat.edit.workspaceConflict.description":
    "История диалога не изменена. Просмотрите конфликтующие или пропущенные файлы, затем сбросьте только диалог или отмените.",
  "chat.edit.workspaceConflict.conversationOnly":
    "Сбросить только чат и отправить",
  "chat.previewCards.website": "Сайт",
  "chat.previewCards.htmlWebsite": "Сайт · HTML",
  "chat.previewCards.markdown": "Документ · MD",
  "chat.previewCards.text": "Текст · TXT",
  "chat.previewCards.docx": "Документ · DOCX",
  "chat.previewCards.xlsx": "Таблица · XLSX",
  "chat.previewCards.pptx": "Презентация · PPTX",
  "chat.previewCards.pdf": "Документ · PDF",
  "chat.previewCards.video": "Видео",
  "chat.previewCards.audio": "Аудио",
  "chat.previewCards.openExternal": "Открыть в браузере",
  "chat.previewCards.noOpenApps": "Приложения не найдены",
  "chat.turnNavigator.label": "Карта запросов диалога",
  "chat.turnNavigator.jumpToQuery": "Перейти к запросу {index}",
  "chat.turnNavigator.emptyAssistant": "Текста ассистента пока нет",
  "chat.turnNavigator.runningAssistant": "Ассистент ещё работает",
  "chat.turnNavigator.userFallback": "Запрос пользователя",
  "chat.rewind.conflictConfirm":
    "Эти файлы изменились вне этого хода. Принудительный откат может вызвать конфликты:\n\n{paths}",
  "chat.empty.greeting.office": "Что у вас сегодня? Поручите это мне.",
  "chat.toolCall.execute.conciseCompleted": "Выполнена команда",
  "chat.contextOptimization.started": "Оптимизация диалога",
  "chat.contextOptimization.skipped": "Оптимизация диалога не требуется",
  "chat.contextOptimization.interrupted": "Оптимизация диалога остановлена",
  "chat.contextOptimization.failed": "Ошибка оптимизации диалога",
  "chat.contextOptimization.completed": "Диалог оптимизирован",
  "chat.annotation.assignTo": "Назначить",
  "chat.annotation.assignNone": "Не назначено",
  "chat.annotation.assigned": "Назначено",
  "chat.annotation.assignedToYou": "Назначено мне",
  "chat.annotation.mark": "Отметить",
  "chat.annotation.unmark": "Снять отметку",
  "chat.annotation.markLabel": "Отмечено",
  "chat.annotation.action": "Аннотировать",
  "chat.annotation.title": "Аннотации к этому сообщению",
  "chat.annotation.empty": "Аннотаций пока нет.",
  "chat.annotation.placeholder": "Напишите аннотацию…",
  "chat.annotation.submit": "Добавить аннотацию",
  "chat.annotation.resolve": "Отметить как решённое",
  "chat.annotation.unresolve": "Снять отметку о решении",
  "chat.planUsage.title": "Использование тарифа",
  "chat.planUsage.titleWithPlan": "Использование тарифа {plan}",
  "chat.planUsage.providerFallback": "Текущий провайдер",
  "chat.planUsage.open": "Подробнее",
  "chat.planUsage.noPlan":
    "Для этого аккаунта не найден активный Coding Plan. Убедитесь, что подключённый аккаунт подписан.",
  "chat.planUsage.contextWindow": "Текущее контекстное окно",
  "chat.planUsage.contextDetail": "{used} / {total}",
  "chat.planUsage.promptPool": "5-часовой пул запросов",
  "chat.planUsage.promptReset": "Сброс: {time}",
  "chat.planUsage.weeklyQuota": "Недельная квота",
  "chat.planUsage.weeklyReset": "Сброс: {time}",
  "chat.planUsage.toolQuota": "Месячное использование MCP / инструментов",
  "chat.planUsage.toolRemaining":
    "Осталось {remaining} / {total} · сброс: {time}",
  "chat.planUsage.toolUsed": "Использовано {used} / {total} · сброс: {time}",
  "chat.planUsage.noQuotaLimits":
    "Квота Coding Plan не найдена. Убедитесь, что у подключённого аккаунта есть активный Coding Plan.",
  "chat.empty.title": "Начните диалог",
  "chat.empty.description": "Новая задача в {workspace}",
  "chat.empty.description.beforeWorkspace": "Новая задача в",
  "chat.empty.description.afterWorkspace": "",
  "chat.empty.greeting.morningEarly":
    "Доброе утро! Начнём, когда будете готовы",
  "chat.empty.greeting.morning": "Доброе утро! Чем помочь?",
  "chat.empty.greeting.noon": "Время обеда?",
  "chat.empty.greeting.afternoon": "Добрый день! Остальное оставьте мне.",
  "chat.empty.greeting.evening": "Добрый вечер! Сегодня вы отлично поработали",
  "chat.empty.greeting.lateNight": "Уже поздно — не забывайте о себе.",
  "chat.draft.suggestedPrompt.recentCommits":
    "Обзор коммитов за последние 7 дней",
  "chat.draft.suggestedPrompt.recentCommits.prompt":
    "Просмотри Git-коммиты за последние 7 дней в этом рабочем пространстве, кратко опиши основные изменения и укажи возможные риски.",
  "chat.draft.suggestedPrompt.createPdf": "Создать PDF",
  "chat.draft.suggestedPrompt.createPdf.prompt":
    "Создай PDF-документ на основе содержимого текущего рабочего пространства.",
  "chat.draft.suggestedPrompt.plugin.documentSkills": "Document Skills",
  "chat.draft.suggestedPrompt.plugin.github": "Github",
  "chat.draft.suggestedPrompt.pluginUnavailable":
    "Плагин {pluginLabel} не включён или не установлен",
  "chat.draft.suggestedPrompt.pluginFlow.installing": "Установка плагина…",
  "chat.draft.suggestedPrompt.pluginFlow.enabling": "Включение плагина…",
  "chat.draft.suggestedPrompt.pluginFlow.checking": "Проверка статуса плагина…",
  "chat.draft.suggestedPrompt.pluginFlow.installConfirmation":
    "Установить плагин {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.enableConfirmation":
    "Включить плагин {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.confirm": "Подтвердить",
  "chat.draft.suggestedPrompt.pluginFlow.installSucceeded":
    "Установка выполнена",
  "chat.draft.suggestedPrompt.pluginFlow.installFailed":
    "Не удалось установить плагин",
  "chat.draft.suggestedPrompt.pluginFlow.installFailureToast":
    "Не удалось установить {pluginLabel}: {error}",
  "chat.draft.suggestedPrompt.pluginFlow.installTimedOut":
    "Время установки истекло",
  "chat.draft.suggestedPrompt.pluginFlow.installReturnedEmpty":
    "Установленный плагин не возвращён",
  "chat.draft.suggestedPrompt.pluginFlow.enableSucceeded": "Плагин включён",
  "chat.draft.suggestedPrompt.pluginFlow.enableFailed":
    "Не удалось включить плагин",
  "chat.empty.workspaceMenu": "Выбрать рабочее пространство",
  "chat.empty.selectProject": "Выбрать проект",
  "chat.empty.workOutsideProject": "Работать вне проекта",
  "chat.empty.detachProject": "Снять выбор текущего проекта",
  "chat.empty.workspaceSearchPlaceholder": "Поиск проектов или устройств",
  "chat.empty.workspaceSearchEmpty": "Нет подходящих проектов",
  "chat.empty.cliMenu": "Выбрать CLI",
  "chat.empty.home": "Главная",
  "chat.empty.createWorkspace.title": "Создать рабочее пространство",
  "chat.empty.createWorkspace.placeholder": "Название рабочего пространства",
  "chat.empty.createWorkspace.locationHint": "Расположение: {path}",
  "chat.empty.createWorkspace.error.required":
    "Укажите название рабочего пространства.",
  "chat.empty.createWorkspace.error.separator":
    "Название рабочего пространства не может содержать / или \\.",
  "chat.empty.createWorkspace.error.createFailed":
    "Не удалось создать рабочее пространство.",
  "chat.emptyResult.title": "Нет видимого вывода",
  "chat.emptyResult.description":
    "Задача завершилась без содержимого в чате. Возможно, она была остановлена до того, как модель дала ответ.",
  "chat.placeholder.newTask":
    "Спросите Quin о чём угодно, @ — добавить контекст, / — команды и возможности",
  "chat.placeholder.newTaskMobile": "Спросите Quin о чём угодно…",
  "chat.placeholder.followUpAsk": "Попросите внести дополнительные изменения",
  "chat.placeholder.followUpQueue":
    "Продолжайте печатать, чтобы поставить изменения в очередь",
  "chat.placeholder.loading": "Инициализация задачи...",
  "chat.attachments.dragHint": "Отпустите, чтобы добавить вложения",
  "chat.composer.workspaceFileDragHint":
    "Отпустите, чтобы упомянуть этот файл или папку",
  "chat.send": "Отправить",
  "chat.scrollToBottom": "Прокрутить вниз",
  "chat.message.link.openInQuin": "Открыть в Quin Work",
  "chat.message.edit": "Изменить",
  "chat.message.sentByScheduledTask": "Отправлено запланированной задачей",
  "chat.message.restore": "Восстановить",
  "chat.message.copy": "Копировать",
  "chat.message.copy.copied": "Скопировано",
  "chat.message.copy.requiresFull":
    "Загрузите сообщение полностью перед копированием",
  "chat.message.like": "Нравится",
  "chat.message.liked": "Понравилось",
  "chat.message.dislike": "Не нравится",
  "chat.message.disliked": "Не понравилось",
  "chat.message.fork": "Ответвить",
  "chat.message.forking": "Ответвление...",
  "chat.message.fork.unavailable": "Ответвить можно после завершения задачи",
  "chat.message.fork.unsupported":
    "Текущий агент пока не поддерживает ответвление",
  "chat.message.fork.failed": "Не удалось ответвить сеанс: {error}",
  "chat.message.fork.here": "Ответвить в текущей папке",
  "chat.message.fork.hereWorktree": "Ответвить в текущем worktree",
  "chat.message.fork.toWorktree": "Ответвить в новый worktree",
  "chat.message.fork.toWorktreeHint": "Включая незакоммиченные изменения",
  "chat.message.fork.worktreeUnsupported":
    "Не поддерживается этой версией Agent",
  "chat.message.fork.derivedFrom": "Ответвлено от диалога",
  "chat.message.fork.derivedFromMissing":
    "Ответвлено от старого диалога (данные отслеживания утеряны)",
  "chat.message.fork.parentMissing": "Исходный диалог больше не существует",
  "chat.message.fork.noCheckpoint": "Контрольная точка ответвления не найдена",
  "chat.message.fork.targetMessageMissing":
    "Исходное сообщение больше не существует в диалоге",
  "chat.hooks.label": "Хуки",
  "chat.hooks.source.user": "Пользователь",
  "chat.hooks.source.project": "Рабочее пространство",
  "chat.hooks.source.plugin": "Плагин",
  "chat.hooks.state.running": "Выполняется",
  "chat.hooks.state.completed": "Завершён",
  "chat.hooks.state.blocked": "Заблокирован",
  "chat.hooks.state.failed": "Ошибка",
  "chat.hooks.state.cancelled": "Отменён",
  "chat.hooks.state.timedOut": "Тайм-аут",
  "chat.message.mailbox.from": "Новое сообщение от {sessionId}",
  "chat.message.expand": "Развернуть",
  "chat.message.collapse": "Свернуть",
  "chat.userInput.epilogue.label": "Инструкции движка рабочих процессов",
  "chat.message.bodyPreview.notice":
    "Ответ слишком большой. Показан только фрагмент ({previewBytes} / {fullBytes}).",
  "chat.message.bodyPreview.loadFull": "Показать сообщение полностью",
  "chat.message.bodyPreview.loading": "Загрузка...",
  "chat.message.bodyPreview.retry": "Ошибка загрузки, повторить",
  "chat.message.toolSlice.notice":
    "Показано вызовов инструментов: {shown} / {total}.",
  "chat.message.toolSlice.loadMore": "Загрузить ещё вызовы инструментов",
  "chat.message.toolSlice.loading": "Загрузка...",
  "chat.message.toolSlice.retry": "Ошибка загрузки, повторить",
  "chat.message.toolSnapshot.notice":
    "Всего вызовов инструментов: {toolCount} ({fullBytes}), в превью: {previewBytes}.",
  "chat.message.toolSnapshot.loadAll": "Загрузить все данные инструментов",
  "chat.message.toolSnapshot.loading": "Загрузка...",
  "chat.message.toolSnapshot.retry": "Ошибка загрузки, повторить",
  "chat.message.time.yesterday": "Вчера {time}",
  "chat.message.retry": "Повторить",
  "chat.history.workingFor": "Работаю: {duration}",
  "chat.history.workedFor": "Время работы: {duration}",
  "chat.history.worked": "Работа завершена",
  "chat.topicPreparation.preparing": "Подготовка материалов",
  "chat.topicPreparation.waitingStop": "Ожидание остановки текущего запуска",
  "chat.topicPreparation.failed": "Не удалось подготовить материалы",
  "chat.topicPreparation.retry": "Повторить",
  "chat.history.topicInterrupted": "Прервано новым сообщением",
  "chat.history.stopped": "Остановлено",
  "chat.history.duration.day": "д",
  "chat.history.duration.hour": "ч",
  "chat.history.duration.minute": "мин",
  "chat.history.duration.second": "с",
  "chat.stop": "Остановить",
  "chat.stop.short": "Стоп",
  "chat.promptEnhance.title": "Улучшить промпт",
  "chat.promptEnhance.description":
    "Доработать текущий черновик с помощью выбранной конфигурации модели.",
  "chat.promptEnhance.cancel": "Отменить улучшение",
  "chat.promptEnhance.cancelDescription":
    "Нажмите ещё раз, чтобы отменить текущее улучшение промпта.",
  "chat.promptEnhance.cancelled": "Улучшение промпта отменено",
  "chat.promptEnhance.empty": "Введите промпт перед улучшением",
  "chat.promptEnhance.unsupported":
    "Выбранная модель пока не предоставляет конфигурацию для прямого улучшения.",
  "chat.promptEnhance.error": "Не удалось улучшить промпт. Повторите попытку.",
  "chat.promptEnhance.errorWithDetail": "Не удалось улучшить промпт: {error}",
  "chat.queue.enqueue": "В очередь",
  "chat.queue.title": "Сообщения в очереди ({count})",
  "chat.queue.drag": "Перетащите, чтобы изменить порядок",
  "chat.queue.sendNow": "Скорректировать",
  "chat.queue.runNow": "Запустить сейчас",
  "chat.queue.edit": "Изменить",
  "chat.queue.editDraftConflict":
    "Отправьте или очистите текущий черновик, прежде чем редактировать сообщение из очереди.",
  "chat.queue.editRestoreFailed":
    "Не удалось вернуть сообщение из очереди в редактор. Повторите попытку.",
  "chat.queue.remove": "Удалить из очереди",
  "chat.queue.turnSteer.steering": "Корректировка диалога",
  "chat.queue.paused.stopped":
    "Очередь приостановлена, так как вы остановили текущий ответ",
  "chat.queue.paused.error": "Очередь приостановлена из-за ошибки ответа",
  "chat.queue.paused.generic": "Очередь приостановлена",
  "chat.queue.resume": "Продолжить",
  "chat.queue.resume.description":
    "Продолжить отправку элементов очереди по порядку",
  "chat.queue.sendConfirm.title": "Отправить сообщение?",
  "chat.queue.sendConfirm.description":
    "Вы собираетесь отправить сообщение. Очистить сообщения в очереди ({count})?",
  "chat.queue.sendConfirm.clear": "Очистить очередь",
  "chat.queue.sendConfirm.keep": "Отправить сообщение",
  "chat.message.turnSteer.guided": "Диалог скорректирован",
  "chat.message.turnSteer.pending": "Ожидание корректировки текущего запуска…",
  "chat.followup.guideCurrent": "Скорректировать текущий запуск",
  "chat.followup.sendNow": "Отправить сейчас",
  "chat.followup.addToQueue": "Добавить в очередь",
  "chat.modelChangeNotice.changed": "Переключено с {fromModel} на {toModel}",
  "chat.preparing": "Подготовка...",
  "chat.remoteGenerating": "Другое устройство отправляет сообщение...",
  "chat.reasoning.thinking": "Думаю",
  "chat.reasoning.thought": "Размышление",
  "chat.reasoning.durationFewSeconds": "несколько секунд",
  "chat.reasoning.durationSeconds": "{seconds} с",
  "chat.contextUsage": "Использование контекста: {used} из {total}",
  "chat.contextUsage.title": "Контекстные окна",
  "chat.contextUsageDescription":
    "Текст промпта, вызовы инструментов и ответы используют одно контекстное окно.",
  "chat.contextUsage.cacheHitRate": "Средняя доля попаданий в кэш",
  "chat.contextUsage.breakdown": "Источники контекста",
  "chat.contextUsage.breakdown.messages": "Сообщения",
  "chat.contextUsage.breakdown.systemPrompt": "Системный промпт",
  "chat.contextUsage.breakdown.metaUserContext": "Метаконтекст",
  "chat.contextUsage.breakdown.skills": "Навыки",
  "chat.contextUsage.breakdown.toolPrompt": "Промпт инструментов",
  "chat.contextUsage.breakdown.systemTools": "Системные инструменты",
  "chat.contextUsage.breakdown.mcpTools": "Инструменты MCP",
  "chat.contextUsage.compress": "Сжать",
  "chat.contextUsage.compressDescription":
    "Отправьте {command}, чтобы сжать текущий контекст",
  "chat.contextCompaction.started": "Сжатие контекста",
  "chat.contextCompaction.retrying":
    "Повтор сжатия контекста ({attempt}/{maxAttempts})",
  "chat.contextCompaction.skipped": "Контекст актуален; сжатие не требуется",
  "chat.contextCompaction.completed": "Контекст сжат",
  "chat.modelChange.switched": "Модель переключена: {from} → {to}",
  "chat.modelChange.using": "Используется {model}",
  "chat.contextCompaction.completedAuto": "Контекст сжат автоматически",
  "chat.contextCompaction.failed": "Не удалось сжать контекст",
  "chat.contextCompaction.interrupted": "Сжатие контекста прервано",
  "chat.contextCompaction.retry": "Повторить",
  "chat.goalVerification.checking": "Проверка цели",
  "chat.goalVerification.incomplete": "Цель не достигнута, продолжаем",
  "chat.goalVerification.complete": "Цель достигнута, завершаем задачу",
  "chat.goalVerification.cancelled": "Проверка цели прервана",
  "chat.goalVerification.openSummary": "Развернуть сводку",
  "chat.goalBanner.label": "Цель",
  "chat.apiRetryStatus": "Переподключение... {attempt}/{maxRetries}",
  "chat.target.title": "Цель",
  "chat.target.status.active": "Активна",
  "chat.target.status.paused": "Приостановлена",
  "chat.target.status.budget_limited": "Ограничена бюджетом",
  "chat.target.status.complete": "Выполнена",
  "chat.target.pause": "Приостановить цель",
  "chat.target.resume": "Возобновить цель",
  "chat.target.clear": "Сбросить цель",
  "chat.summaryGroup.explore.one": "Изучение элементов: {count}",
  "chat.summaryGroup.explore.other": "Изучение элементов: {count}",
  "chat.summaryGroup.run.one": "Выполнение команд: {count}",
  "chat.summaryGroup.run.other": "Выполнение команд: {count}",
  "chat.summaryGroup.change.label": "Изменение",
  "chat.summaryGroup.change.one": "Изменение файлов: {count}",
  "chat.summaryGroup.change.other": "Изменение файлов: {count}",
  "chat.summaryGroup.unresolved.one": "Изменений: {count} (путь неизвестен)",
  "chat.summaryGroup.unresolved.other": "Изменений: {count} (путь неизвестен)",
  "chat.summaryGroup.separator": ", ",
  "chat.summaryGroup.reasoning": "Рассуждение",
  "chat.summaryGroup.explore.completed.one": "Изучено элементов: {count}",
  "chat.summaryGroup.explore.completed.other": "Изучено элементов: {count}",
  "chat.summaryGroup.run.completed.one": "Выполнено команд: {count}",
  "chat.summaryGroup.run.completed.other": "Выполнено команд: {count}",
  "chat.summaryGroup.change.completed.label": "Изменено",
  "chat.summaryGroup.change.completed.one": "Изменено файлов: {count}",
  "chat.summaryGroup.change.completed.other": "Изменено файлов: {count}",
  "chat.summaryGroup.unresolved.completed.one":
    "Изменений: {count} (путь неизвестен)",
  "chat.summaryGroup.unresolved.completed.other":
    "Изменений: {count} (путь неизвестен)",
  "chat.summaryPanel.title": "Статус",
  "chat.summaryPanel.duration.hours": "ч",
  "chat.summaryPanel.duration.minutes": "мин",
  "chat.summaryPanel.duration.seconds": "с",
  "chat.summaryPanel.showMini": "Свернуть в капсулу",
  "chat.summaryPanel.showPanel": "Развернуть статус",
  "chat.summaryPanel.displayMode": "Режим отображения панели статуса",
  "chat.summaryPanel.displayModeAuto": "Разворачивать автоматически",
  "chat.summaryPanel.displayModeExpanded": "Всегда развёрнута",
  "chat.summaryPanel.displayModeCollapsed": "Всегда свёрнута",
  "chat.summaryPanel.runningBackgroundTasks": "Фоновые задачи в работе",
  "chat.summaryPanel.runningBackgroundTasksMiniValue": "В фоне: {count}",
  "chat.summaryPanel.runningBackgroundTasksMiniValuePlural": "В фоне: {count}",
  "chat.summaryPanel.stopRunningBackgroundTask": "Остановить фоновую задачу",
  "chat.summaryPanel.openRunningSubagentSession": "Открыть сеанс субагента",
  "chat.composer.backgroundWorks.tooltipTerminal":
    "Открыть запущенные терминалы",
  "chat.composer.backgroundWorks.tooltipAgent": "Открыть запущенных агентов",
  "chat.composer.backgroundWorks.tooltipWorkflow":
    "Открыть запущенные рабочие процессы",
  "chat.composer.backgroundWorks.tooltipWorkflowDetails":
    "Открыть сведения о рабочем процессе",
  "chat.composer.backgroundWorks.tooltipMixed":
    "Открыть запущенные терминалы и агентов",
  "chat.composer.backgroundWorks.ariaLabel":
    "Открыть фоновые задачи: Bash — {bashCount}, рабочие процессы — {workflowCount}, субагенты — {subagentCount}, всего — {count}",
  "chat.summaryPanel.goalIterationValue": "Итерация {count}",
  "chat.summaryPanel.todoGoalIterationGroup": "Итерация {count}",
  "chat.summaryPanel.todoSessionGroup": "Сеанс",
  "chat.statusPanel.environment": "Инструменты Git",
  "chat.statusPanel.changes": "Изменения",
  "chat.statusPanel.branch": "Ветка",
  "chat.statusPanel.commitPush": "Коммит / Push",
  "chat.statusPanel.clean": "Чисто",
  "chat.statusPanel.goal": "Цель",
  "chat.statusPanel.sessionPlans": "Планы",
  "chat.statusPanel.planFallback": "План",
  "chat.statusPanel.openPlan": "Открыть план: {title}",
  "chat.statusPanel.todo": "Прогресс",
  "chat.statusPanel.todoCompletedExpanded": "Скрыть выполненные ({count})",
  "chat.statusPanel.todoCompletedFold": "Выполнено: {count}",
  "chat.statusPanel.todoEarlierFold": "Ранее: {count}",
  "chat.statusPanel.todoLaterFold": "Далее: {count}",
  "chat.statusPanel.todoWaitingExpanded": "Скрыть ожидающие ({count})",
  "chat.statusPanel.todoWaitingFold": "Ожидают: {count}",
  "chat.statusPanel.terminals": "Терминалы",
  "chat.statusPanel.agents": "Агенты",
  "chat.statusPanel.workflows": "Рабочие процессы",
  "chat.statusPanel.runningStatusValue": "В фоне: {count}",
  "chat.statusPanel.runningStatusValuePlural": "В фоне: {count}",
  "chat.statusPanel.runningAgentsValue": "Выполняется: {count}",
  "chat.statusPanel.runningAgentsValuePlural": "Выполняется: {count}",
  "chat.statusPanel.runningStop": "Остановить",
  "chat.toolbar.model.label": "Выбор модели",
  "chat.toolbar.draftConfigWriteFailed":
    "Не удалось обновить конфигурацию. Повторите попытку.",
  "chat.toolbar.model.description":
    "Выберите модель для этой задачи. Сочетание клавиш открывает меню моделей.",
  "chat.agentSwitch.switchTo": "{provider}",
  "chat.agentSwitch.success": "Переключено на {provider}",
  "chat.agentSwitch.failed": "Не удалось переключить агента",
  "chat.toolbar.model.manageModels": "Управление моделями",
  "chat.toolbar.combined.provider": "Провайдер",
  "chat.toolbar.combined.models": "Модели",
  "chat.toolbar.combined.effort": "Рассуждение",
  "chat.toolbar.combined.selectModel": "Выбрать модель",
  "chat.toolbar.model.searchPlaceholder": "Поиск моделей...",
  "chat.toolbar.model.empty": "Модели не найдены",
  "chat.toolbar.modelSwitch.stage.settingModel": "Переключение модели...",
  "chat.toolbar.modelSwitch.stage.fallbackConfigOption":
    "Переход на API параметров конфигурации...",
  "chat.toolbar.modelSwitch.stage.applyingCustomProvider":
    "Применение пользовательского провайдера моделей...",
  "chat.toolbar.modelSwitch.stage.restartingRuntime":
    "Перезапуск среды модели...",
  "chat.toolbar.modelSwitch.stage.syncingSession":
    "Синхронизация модели сеанса...",
  "chat.toolbar.modelSwitch.stage.persistingWorkspace":
    "Сохранение модели по умолчанию для рабочего пространства...",
  "chat.toolbar.modelSwitch.lockedByRunningTask":
    "Выполняется задача. Завершите её, прежде чем переключать провайдера моделей.",
  "chat.toolbar.modelSwitch.lockedByRunningTask.short": "занято",
  "chat.goal.runningBlocked": "Задайте цель после завершения текущей задачи.",
  "chat.goal.planModeBlocked":
    "Цель недоступна в режиме планирования. Смените режим, чтобы продолжить.",
  "chat.plan.attachmentsBlocked":
    "Сочетание /plan пока поддерживает только текст. Удалите вложения или контекст и повторите попытку.",
  "chat.compact.runningBlocked":
    "Сожмите контекст после завершения текущей задачи.",
  "chat.compact.queued":
    "Сжатие поставлено в очередь и будет выполнено по порядку.",
  "chat.compact.duplicateBlocked":
    "Сжатие уже выполняется или стоит в очереди.",
  "chat.modelSwitch.contextWindowGuard.title":
    "Сожмите контекст перед сменой модели",
  "chat.modelSwitch.contextWindowGuard.description":
    "В этом диалоге использовано {used} токенов — больше, чем доступный контекст {modelName} ({target} токенов) с учётом резерва на максимальный вывод.\nСначала сожмите текущий диалог текущей моделью. Если сжатый контекст поместится, Quin продолжит переключение модели.",
  "chat.modelSwitch.contextWindowGuard.compress": "Сжать",
  "chat.modelSwitch.contextWindowGuard.runningBlocked":
    "Этот диалог использовал больше контекста, чем доступно целевой модели с учётом резерва на максимальный вывод. Перед сменой модели диалог нужно сжать, но текущая задача ещё выполняется и сжатие сейчас невозможно. Дождитесь завершения задачи и снова переключите модель.",
  "chat.modelSwitch.contextWindowGuard.stillTooLarge":
    "После сжатия контекст этого диалога всё ещё больше доступного контекста целевой модели с учётом резерва на максимальный вывод. Переключение модели отменено.",
  "chat.toolbar.mode.label": "Сменить режим",
  "chat.toolbar.computerUse.label": "Computer Use",
  "chat.toolbar.computerUse.tooltip.idle":
    "Computer Use неактивен — запустится автоматически при первом использовании",
  "chat.toolbar.computerUse.tooltip.starting":
    "Включение плагина Computer Use…",
  "chat.toolbar.computerUse.tooltip.ready":
    "Computer Use готов — просто опишите, что Quin должен сделать",
  "chat.toolbar.computerUse.tooltip.permissionRequired":
    "Нет разрешений macOS — нажмите, чтобы выдать",
  "chat.toolbar.computerUse.tooltip.error":
    "Не удалось включить Computer Use. Перезапустите приложение Quin и повторите попытку или попросите Quin изучить логи",
  "chat.toolbar.computerUse.tooltip.sessionBusy":
    "Выполняется диалог. Сейчас Computer Use нельзя переключить — повторите после его завершения.",
  "chat.toolbar.mode.description":
    "Переключение режима разрешений и выполнения задачи: по умолчанию, план, принятие правок и т. д.",
  "chat.toolbar.thoughtLevel.label": "Уровень рассуждения",
  "chat.toolbar.thoughtLevel.tooltip": "Уровень рассуждения",
  "chat.toolbar.thoughtLevel.placeholder": "Выберите уровень рассуждения",
  "chat.toolbar.thoughtLevel.description":
    "Насколько долго агент думает перед ответом. Более высокий уровень обычно надёжнее, но медленнее.",
  "chat.toolbar.thoughtLevel.value.off": "Выкл.",
  "chat.toolbar.thoughtLevel.value.on": "Вкл.",
  "chat.toolbar.thoughtLevel.value.minimal": "Минимальный",
  "chat.toolbar.thoughtLevel.value.low": "Низкий",
  "chat.toolbar.thoughtLevel.value.medium": "Средний",
  "chat.toolbar.thoughtLevel.value.high": "Высокий",
  "chat.toolbar.thoughtLevel.value.xhigh": "Очень высокий",
  "chat.toolbar.thoughtLevel.value.max": "Максимальный",
  "chat.toolbar.thoughtLevel.value.ultra": "Ультра",
  "chat.longRunning.expand": "Развернуть панель долгих задач",
  "chat.longRunning.collapse": "Свернуть панель долгих задач",
  "chat.longRunning.elapsedSeconds": "Выполняется {seconds} с",
  "chat.longRunning.elapsedMinutesSeconds":
    "Выполняется {minutes} мин {seconds} с",
  "chat.toolCall.status.pending": "Ожидание",
  "chat.toolCall.status.running": "Выполняется",
  "chat.toolCall.status.completed": "Завершено",
  "chat.toolCall.status.failed": "Ошибка",
  "chat.toolCall.status.denied": "Отклонено",
  "chat.toolCall.status.stopped": "Остановлено",
  "chat.toolCall.expandDetails": "Развернуть сведения об инструменте",
  "chat.toolCall.collapseDetails": "Свернуть сведения об инструменте",
  "chat.toolCall.childCount": "Дочерних инструментов: {count}",
  "chat.toolCall.loading": "Загрузка...",
  "chat.toolCall.planFile": "Файл плана",
  "chat.toolCall.result": "Результат",
  "chat.toolCall.mcp.callDetails": "Подробности вызова",
  "chat.toolCall.mcp.result": "Результат",
  "chat.toolCall.mcp.copyResult": "Копировать результат",
  "chat.toolCall.mcp.wrapLines": "Переключить перенос строк",
  "chat.toolCall.mcp.description": "Описание",
  "chat.toolCall.mcp.parameters": "Параметры",
  "chat.toolCall.toolCall": "Вызов инструмента",
  "chat.toolCall.kind.read": "Чтение",
  "chat.toolCall.kind.search": "Поиск",
  "chat.toolCall.kind.write": "Запись",
  "chat.toolCall.kind.edit": "Правка",
  "chat.toolCall.kind.delete": "Удаление",
  "chat.toolCall.kind.terminal": "Терминал",
  "chat.toolCall.kind.skill": "Навык",
  "chat.toolCall.kind.sessionContext": "Контекст сеанса",
  "chat.toolCall.kind.nodeRepl": "Node.js",
  "chat.toolCall.kind.message": "Сообщение",
  "chat.toolCall.kind.response": "Ответ",
  "chat.toolCall.kind.taskOutput": "Вывод задачи",
  "chat.toolCall.kind.taskStop": "Остановка задачи",
  "chat.toolCall.kind.todo": "Список дел",
  "chat.toolCall.goal.label": "Цель",
  "chat.toolCall.edit.writing": "Запись",
  "chat.toolCall.edit.wrote": "Записано",
  "chat.toolCall.edit.updating": "Обновление",
  "chat.toolCall.edit.updated": "Обновлено",
  "chat.toolCall.edit.deleting": "Удаление",
  "chat.toolCall.edit.deleted": "Удалено",
  "chat.toolCall.edit.editing": "Правка",
  "chat.toolCall.edit.edited": "Изменено",
  "chat.toolCall.edit.multipleFiles": "Файлов: {count}",
  "chat.toolCall.snapshot.notice":
    "Обрезано полей инструмента: {fields}. Показано превью {previewBytes} / {fullBytes}.",
  "chat.toolCall.snapshot.loadFull": "Загрузить все данные инструмента",
  "chat.toolCall.snapshot.loading": "Загрузка...",
  "chat.toolCall.snapshot.retry": "Ошибка загрузки, повторить",
  "chat.toolCall.execute.running": "Выполняется",
  "chat.toolCall.execute.ran": "Выполнено",
  "chat.toolCall.execute.execute": "Выполнить",
  "chat.toolCall.executeGroup.label": "Терминал",
  "chat.toolCall.changesGroup.label": "Изменения",
  "chat.toolCall.changesGroup.file.one": "Файлов: {count}",
  "chat.toolCall.changesGroup.file.other": "Файлов: {count}",
  "chat.toolCall.changesGroup.tool.one": "Инструментов: {count}",
  "chat.toolCall.changesGroup.tool.other": "Инструментов: {count}",
  "chat.toolCall.execute.terminal": "Терминал",
  "chat.toolCall.fallback.noParameters": "Нет параметров",
  "chat.toolCall.fallback.copyFailed":
    "Не удалось скопировать. Повторите попытку.",
  "chat.toolCall.webFetch.fetching": "Загрузка",
  "chat.toolCall.execute.expandCommand": "Показать команду полностью",
  "chat.toolCall.execute.collapseCommand": "Свернуть",
  "chat.toolCall.execute.noOutput": "Нет вывода.",
  "chat.toolCall.executeGroup.command.one": "Команд: {count}",
  "chat.toolCall.executeGroup.command.other": "Команд: {count}",
  "chat.toolCall.executeGroup.failed": "Ошибок: {count}",
  "chat.toolCall.executeGroup.stopped": "Остановлено: {count}",
  "chat.toolCall.nodeRepl.processing": "Работаю",
  "chat.toolCall.nodeRepl.completed": "Завершено",
  "chat.toolCall.nodeRepl.finished": "Операция завершена",
  "chat.toolCall.nodeRepl.failed": "Ошибка операции",
  "chat.toolCall.nodeRepl.denied": "Операция не выполнена",
  "chat.toolCall.nodeRepl.stopped": "Операция остановлена",
  "chat.toolCall.nodeRepl.resetting": "Сброс среды выполнения",
  "chat.toolCall.nodeRepl.reset": "Среда выполнения сброшена",
  "chat.toolCall.nodeRepl.resetFailed": "Не удалось сбросить среду выполнения",
  "chat.toolCall.nodeRepl.configuring": "Настройка рабочего каталога",
  "chat.toolCall.nodeRepl.configured": "Рабочий каталог настроен",
  "chat.toolCall.nodeRepl.configureFailed":
    "Не удалось настроить рабочий каталог",
  "chat.toolCall.nodeRepl.result": "Результат",
  "chat.toolCall.nodeRepl.noResult": "Нет результата для отображения.",
  "chat.toolCall.nodeRepl.details": "Подробности выполнения",
  "chat.toolCall.nodeRepl.detailContent": "Подробности выполнения",
  "chat.toolCall.nodeRepl.technicalDetails": "Технические подробности",
  "chat.toolCall.nodeRepl.copyResult": "Копировать результат",
  "chat.toolCall.nodeRepl.copyDetails": "Копировать подробности выполнения",
  "chat.toolCall.nodeRepl.wrapLines": "Переключить перенос строк",
  "chat.toolCall.nodeRepl.resultImage": "Изображение результата",
  "chat.toolCall.nodeRepl.fullResult": "Полный результат сохранён ({size})",
  "chat.toolCall.nodeRepl.openFullResult": "Показать полный результат",
  "chat.toolCall.sendMessage.sending": "Отправка",
  "chat.toolCall.sendMessage.sent": "Отправлено",
  "chat.toolCall.sendMessage.failed": "Сообщение не отправлено",
  "chat.toolCall.sendMessage.denied": "Отправка отклонена",
  "chat.toolCall.sendMessage.stopped": "Отправка остановлена",
  "chat.toolCall.sendMessage.target": "Целевой субагент",
  "chat.toolCall.sendMessage.summary": "Сводка",
  "chat.toolCall.sendMessage.message": "Сообщение",
  "chat.toolCall.sendMessage.to": "→",
  "chat.toolCall.respondToCoordinator.replying": "Ответ",
  "chat.toolCall.respondToCoordinator.queued": "Ответ в очереди",
  "chat.toolCall.respondToCoordinator.completed": "Завершено",
  "chat.toolCall.respondToCoordinator.failed": "Ошибка ответа",
  "chat.toolCall.respondToCoordinator.denied": "Ответ отклонён",
  "chat.toolCall.respondToCoordinator.stopped": "Ответ остановлен",
  "chat.toolCall.submitResult.submitting": "Отправка результата",
  "chat.toolCall.submitResult.submitted": "Результат отправлен",
  "chat.toolCall.submitResult.rejected": "Отправка отклонена",
  "chat.toolCall.submitResult.stopped": "Отправка остановлена",
  "chat.toolCall.submitResult.resultHeading": "Отправленный результат",
  "chat.toolCall.taskOutput.fetching": "Получение вывода",
  "chat.toolCall.taskOutput.completed": "Завершено",
  "chat.toolCall.taskOutput.retrieved": "Вывод получен",
  "chat.toolCall.taskOutput.running": "Задача выполняется",
  "chat.toolCall.taskOutput.timeout": "Время ожидания истекло",
  "chat.toolCall.taskOutput.failed": "Не удалось получить вывод",
  "chat.toolCall.taskOutput.taskFailed": "Ошибка задачи",
  "chat.toolCall.taskOutput.denied": "Получение отклонено",
  "chat.toolCall.taskOutput.stopped": "Получение остановлено",
  "chat.toolCall.taskOutput.taskStopped": "Задача остановлена",
  "chat.toolCall.taskOutput.truncated": "Остальной вывод опущен.",
  "chat.toolCall.taskStop.stopping": "Остановка",
  "chat.toolCall.taskStop.stopped": "Остановлено",
  "chat.toolCall.taskStop.failed": "Не удалось остановить задачу",
  "chat.toolCall.taskStop.denied": "Остановка отклонена",
  "chat.toolCall.taskStop.cancelled": "Остановка отменена",
  "chat.toolCall.taskStop.taskType": "Тип задачи",
  "chat.toolCall.taskStop.command": "Команда",
  "chat.toolCall.taskStop.description": "Описание задачи",
  "chat.toolCall.taskStop.result": "Результат",
  "chat.toolCall.taskStop.truncated": "Часть сведений о задаче обрезана.",
  "chat.toolCall.skill.running": "Выполнение навыка",
  "chat.toolCall.skill.ran": "Навык выполнен",
  "chat.toolCall.skill.label": "Навык",
  "chat.toolCall.skill.args": "Аргументы",
  "chat.toolCall.skill.unknown": "Неизвестный навык",
  "chat.toolCall.skill.noOutput": "Нет вывода.",
  "chat.toolCall.workflow.writing": "Создание рабочего процесса",
  "chat.toolCall.workflow.revising": "Доработка рабочего процесса",
  "chat.toolCall.workflow.draft": "Черновик рабочего процесса",
  "chat.toolCall.workflow.draftOrdinal": "черновик {ordinal}",
  "chat.toolCall.workflow.awaitingConfirmation":
    "Ожидание подтверждения рабочего процесса",
  "chat.toolCall.workflow.amend.writing": "Изменение рабочего процесса",
  "chat.toolCall.workflow.amend.revising": "Доработка изменения",
  "chat.toolCall.workflow.amend.draft": "Черновик изменения",
  "chat.toolCall.workflow.amend.awaitingConfirmation":
    "Ожидание подтверждения изменения",
  "chat.toolCall.workflow.amend.ran": "Изменение рабочего процесса",
  "chat.toolCall.workflow.amend.amended": "Рабочий процесс изменён",
  "chat.toolCall.workflow.amend.amends": "Изменяет запуск",
  "chat.toolCall.workflow.amend.scriptUnchanged": "скрипт не изменён",
  "chat.toolCall.workflow.running": "Проверка рабочего процесса",
  "chat.toolCall.workflow.ran": "Рабочий процесс",
  "chat.toolCall.workflow.fallbackName": "Скрипт рабочего процесса",
  "chat.toolCall.workflow.feedback": "Замечания компилятора",
  "chat.toolCall.workflow.feedback.lede":
    "Проверка типов не пройдена, поэтому ничего не запущено. Замечания возвращены модели для доработки и повторной отправки.",
  "chat.toolCall.workflow.feedback.lede.saved":
    "Сохранённый файл рабочего процесса не прошёл проверку типов, поэтому ничего не запущено. Замечания возвращены модели, чтобы исправить файл или сохранить исправленную версию.",
  "chat.toolCall.workflow.feedback.count": "Замечаний: {count}",
  "chat.toolCall.workflow.feedback.countOne": "Замечаний: {count}",
  "chat.toolCall.workflow.feedback.rule": "правило {code}",
  "chat.toolCall.workflow.compiled": "скомпилирован",
  "chat.toolCall.workflow.toFix": "Исправить: {count}",
  "chat.toolCall.workflow.notRun": "не запущен",
  "chat.toolCall.workflow.truncated": "Часть диагностики опущена.",
  "chat.toolCall.workflow.noScript": "Скрипт рабочего процесса не указан.",
  "chat.toolCall.workflow.graph.truncated":
    "Граф слишком большой — некоторые участники опущены.",
  "chat.toolCall.workflow.graph.lane.script": "Скрипт",
  "chat.toolCall.workflow.graph.lane.unresolved": "Не определено",
  "chat.toolCall.workflow.graph.lane.anonymous": "Анонимный субагент",
  "chat.toolCall.workflow.graph.lane.anonymousIndexed":
    "Анонимный субагент {index}",
  "chat.toolCall.workflow.graph.card.tasks": "Задач: {count}",
  "chat.toolCall.workflow.graph.card.reads": "Чтений: {count}",
  "chat.toolCall.workflow.graph.status.running": "выполняется",
  "chat.toolCall.workflow.graph.status.done": "готово",
  "chat.toolCall.workflow.graph.status.failed": "ошибка",
  "chat.toolCall.workflow.graph.status.pending": "ожидание",
  "chat.toolCall.workflow.graph.phase.unphased": "Без группы",
  "chat.toolCall.workflow.graph.phase.workflow": "Рабочий процесс",
  "chat.toolCall.workflow.timeline.rounds": "посещений: {count}",
  "chat.toolCall.workflow.timeline.openAgent": "Открыть журнал {name}",
  "chat.toolCall.workflow.timeline.openScript":
    "Открыть шаги скрипта на этапе {phase}",
  "chat.toolCall.workflow.timeline.roster.done": "Готово: {count}",
  "chat.toolCall.workflow.timeline.roster.running": "Выполняется: {count}",
  "chat.toolCall.workflow.timeline.roster.failed": "Ошибок: {count}",
  "chat.toolCall.workflow.timeline.roster.pending": "Ожидают: {count}",
  "chat.toolCall.workflow.timeline.roster.more": "Ещё {count}",
  "chat.toolCall.workflow.timeline.roster.moreTitle":
    "Ещё субагентов: {count} · показать всех на панели запуска",
  "chat.toolCall.workflow.timeline.roster.door.list":
    "Ещё субагентов: {count} · показать здесь",
  "chat.toolCall.workflow.timeline.roster.door.fold":
    "Ещё субагентов: {count} · свернуть",
  "chat.toolCall.workflow.timeline.roster.unlisted.one":
    "Ещё 1 агент не показан",
  "chat.toolCall.workflow.timeline.roster.unlisted.many":
    "Ещё агентов не показано: {count}",
  "chat.toolCall.workflow.timeline.ledge.earlier":
    "Более ранних этапов вне видимости: {count}",
  "chat.toolCall.workflow.timeline.ledge.later":
    "Более поздних этапов вне видимости: {count}",
  "chat.toolCall.workflow.timeline.scrollbar":
    "Позиция прокрутки шкалы времени",
  "chat.toolCall.workflow.card.started": "Рабочий процесс запущен",
  "chat.toolCall.workflow.card.running": "Рабочий процесс выполняется",
  "chat.toolCall.workflow.card.completed": "Рабочий процесс завершён",
  "chat.toolCall.workflow.card.errored": "Ошибка рабочего процесса",
  "chat.toolCall.workflow.card.stopped": "Рабочий процесс остановлен",
  "chat.toolCall.workflow.card.superseded": "Рабочий процесс заменён",
  "chat.toolCall.workflow.card.ended": "Рабочий процесс окончен",
  "chat.toolCall.workflow.card.steps": "Шагов: {done}/{total}",
  "chat.toolCall.workflow.card.phase": "Этапов: {count}",
  "chat.toolCall.workflow.card.phases": "Этапов: {count}",
  "chat.toolCall.workflow.card.agent": "Агентов: {count}",
  "chat.toolCall.workflow.card.agents": "Агентов: {count}",
  "chat.toolCall.workflow.card.agentWorking": "Работает агентов: {count}",
  "chat.toolCall.workflow.card.agentsWorking": "Работает агентов: {count}",
  "chat.toolCall.workflow.card.tokens": "Токенов: {count}",
  "chat.toolCall.workflow.card.round": "раунд {count}",
  "chat.toolCall.workflow.card.rounds": "Раундов: {count}",
  "chat.toolCall.workflow.card.artifact": "Артефактов: {count}",
  "chat.toolCall.workflow.card.artifacts": "Артефактов: {count}",
  "chat.toolCall.workflow.digest.question": "Вопросов: {count}",
  "chat.toolCall.workflow.digest.questions": "Вопросов: {count}",
  "chat.toolCall.workflow.digest.hole": "Пустых заполнителей: {count}",
  "chat.toolCall.workflow.digest.holes": "Пустых заполнителей: {count}",
  "chat.toolCall.workflow.card.hole": "Заполнителей: {count}",
  "chat.toolCall.workflow.card.holes": "Заполнителей: {count}",
  "chat.toolCall.workflow.hole.waiting": "ожидание",
  "chat.toolCall.workflow.hole.head.title":
    "Заполнитель «{name}» · код написал агент · {time}",
  "chat.toolCall.workflow.hole.head.title.untimed":
    "Заполнитель «{name}» · код написал агент",
  "chat.toolCall.workflow.hole.open": "Открыть код заполнителя «{name}»",
  "chat.toolCall.workflow.hole.writing": "Написание кода для заполнителя",
  "chat.toolCall.workflow.hole.revising": "Доработка кода для заполнителя",
  "chat.toolCall.workflow.hole.draft": "Черновик кода для заполнителя",
  "chat.toolCall.workflow.hole.awaitingConfirmation":
    "Код для заполнителя ожидает подтверждения",
  "chat.toolCall.workflow.hole.ran": "Код для заполнителя",
  "chat.toolCall.workflow.hole.filled": "Код для заполнителя готов",
  "chat.toolCall.workflow.hole.phasesAdded": "Этапов: {count}",
  "chat.toolCall.workflow.hole.stands.between":
    "Заполнитель находится после «{before}» и перед «{after}»;",
  "chat.toolCall.workflow.hole.stands.after":
    "Заполнитель находится после «{before}»;",
  "chat.toolCall.workflow.hole.stands.before":
    "Заполнитель находится перед «{after}»;",
  "chat.toolCall.workflow.hole.draftPath": "Черновик",
  "chat.toolCall.workflow.hole.waited": "Ожидание · {time}",
  "chat.backgroundResult.workflow.hole.waiting": "Рабочий процесс ожидает код",
  "chat.backgroundResult.workflow.hole.filled": "Код для заполнителя готов",
  "chat.backgroundResult.workflow.hole.left":
    "Рабочий процесс оставил заполнитель",
  "chat.toolCall.workflow.run.hole.waitingFor": "Ожидание заполнения агентом",
  "chat.toolCall.workflow.run.hole.filledAt": "Заполнено · {time}",
  "chat.permission.workflow.hole.title": "Вставить код в этот заполнитель?",
  "chat.permission.workflow.holes.label": "Заполнители",
  "chat.permission.workflow.holes.note":
    "Запуск приостанавливается на заполнителе, пока агент не напишет для него код.",
  "chat.toolCall.workflow.digest.showAgents": "Показать субагентов",
  "chat.toolCall.workflow.digest.hideAgents": "Скрыть субагентов",
  "chat.toolCall.workflow.completion.time": "время",
  "chat.toolCall.workflow.completion.tokens": "токены",
  "chat.toolCall.workflow.completion.subagents": "субагенты",
  "chat.toolCall.workflow.completion.phases": "этапы",
  "chat.toolCall.workflow.completion.unavailable": "Недоступно",
  "chat.toolCall.workflow.completion.moreArtifacts": "Ещё {count}",
  "chat.toolCall.workflow.run.phase.expand": "Показать этап {name}",
  "chat.toolCall.workflow.run.phase.collapse": "Скрыть этап {name}",
  "chat.workflowLaunch.scope.project": "Проект",
  "chat.workflowLaunch.scope.global": "Глобально",
  "chat.workflowLaunch.startedByYou":
    "Запущено вами из центра рабочих процессов",
  "chat.workflowLaunch.settingsChangedByYou": "Настройки изменены вами",
  "chat.workflowLaunch.settings.model": "Модель субагентов",
  "chat.workflowLaunch.settings.limit": "Макс. параллельность",
  "chat.workflowLaunch.settings.sessionModel": "модель сеанса",
  "chat.workflowLaunch.settings.defaultLimit": "по умолчанию",
  "chat.workflowLaunch.settings.defaultLimitValue": "по умолчанию {n}",
  "chat.toolCall.workflow.save.saving": "Сохранение рабочего процесса",
  "chat.toolCall.workflow.save.saved": "Рабочий процесс сохранён",
  "chat.toolCall.workflow.save.overwrite": "перезапись",
  "chat.toolCall.workflow.save.scope.label": "Область",
  "chat.toolCall.workflow.save.scope.project": "Проект",
  "chat.toolCall.workflow.save.scope.global":
    "Глобально · виден из всех проектов",
  "chat.toolCall.workflow.save.scope.hidesGlobal":
    "Глобальный рабочий процесс с таким именем будет скрыт этим",
  "chat.toolCall.workflow.save.scope.hiddenByProject":
    "В этом проекте уже есть рабочий процесс с таким именем — здесь он скроет этот",
  "chat.toolCall.workflow.scope.global": "Глобально",
  "chat.toolCall.workflow.list.listing":
    "Получение сохранённых рабочих процессов",
  "chat.toolCall.workflow.list.listed": "Сохранённые рабочие процессы",
  "chat.toolCall.workflow.list.count": "Рабочих процессов: {count}",
  "chat.toolCall.workflow.list.countOne": "Рабочих процессов: {count}",
  "chat.toolCall.workflow.list.empty":
    "В этом проекте нет сохранённых рабочих процессов",
  "chat.toolCall.workflow.list.invalid": "Не удалось прочитать файлов: {count}",
  "chat.toolCall.workflow.list.invalidOne":
    "Не удалось прочитать файлов: {count}",
  "chat.toolCall.workflow.models.listing": "Получение списка моделей",
  "chat.toolCall.workflow.models.listed": "Доступные модели",
  "chat.toolCall.workflow.models.count": "Моделей: {count}",
  "chat.toolCall.workflow.models.countOne": "Моделей: {count}",
  "chat.toolCall.workflow.models.empty":
    "На этом хосте не настроено ни одной модели",
  "chat.toolCall.workflow.models.provider": "Провайдер",
  "chat.toolCall.workflow.models.current": "текущая",
  "chat.toolCall.workflow.models.levels":
    "Уровни рассуждения: {levels} (по умолчанию {default})",
  "chat.toolCall.workflow.models.levelsNoDefault":
    "Уровни рассуждения: {levels}",
  "chat.toolCall.workflow.models.noLevels": "Нет уровней рассуждения",
  "chat.toolCall.workflow.models.truncated": "Показаны не все модели",
  "chat.toolCall.workflow.getRun.fetching":
    "Проверка статуса рабочего процесса",
  "chat.toolCall.workflow.getRun.runningNodes": "Выполняется узлов: {count}",
  "chat.toolCall.workflow.getRun.fetched": "Статус рабочего процесса",
  "chat.toolCall.workflow.getRun.nodesLine":
    "Узлов: {observed} · готово: {done} · выполняется: {running} · ошибок: {failed}",
  "chat.toolCall.workflow.getRun.section.actors": "Субагенты",
  "chat.toolCall.workflow.getRun.section.logTail": "Логи",
  "chat.toolCall.workflow.getRun.section.result": "Результат",
  "chat.toolCall.workflow.getRun.section.error": "Ошибка",
  "chat.toolCall.workflow.getRun.logEmpty": "Логов пока нет",
  "chat.toolCall.workflow.getRun.interruptedHint":
    "Этот сеанс не может подтвердить, что запуск ещё активен: возможно, он был прерван.",
  "chat.toolCall.workflow.getRun.age": "{age} назад",
  "chat.toolCall.workflow.getRun.truncated":
    "Часть строк не показана на этой карточке.",
  "chat.toolCall.workflow.getRun.questionsUnknown":
    "Этот сеанс не видит ожидающие вопросы этого запуска. При возобновлении запуска субагенты заново зададут то, что им ещё нужно.",
  "chat.toolCall.workflow.getRun.phase.state.done": "готово",
  "chat.toolCall.workflow.getRun.phase.state.current": "текущий",
  "chat.toolCall.workflow.getRun.phase.state.ahead": "впереди",
  "chat.toolCall.workflow.getRun.phase.state.unfinished": "не завершён",
  "chat.toolCall.workflow.getRun.phase.rounds": "Раундов: {count}",
  "chat.toolCall.workflow.getRun.phase.roundsOne": "Раундов: {count}",
  "chat.toolCall.workflow.getRun.phase.settled": "Завершено: {count}",
  "chat.toolCall.workflow.getRun.phase.running": "Выполняется: {count}",
  "chat.toolCall.workflow.getRun.phase.unfinished": "Не завершено: {count}",
  "chat.toolCall.workflow.getRun.phase.soFar": "Пока: {duration}",
  "chat.toolCall.workflow.getRun.subagent.state.idle": "простаивает",
  "chat.toolCall.workflow.getRun.subagent.state.executing": "выполняется",
  "chat.toolCall.workflow.getRun.subagent.state.waiting": "ожидает",
  "chat.toolCall.workflow.getRun.subagent.state.parked": "припаркован",
  "chat.toolCall.workflow.getRun.subagent.state.done": "готово",
  "chat.toolCall.workflow.getRun.subagent.state.failed": "ошибка",
  "chat.toolCall.workflow.getRun.subagent.state.unfinished": "не завершён",
  "chat.toolCall.workflow.getRun.subagent.phase": "этап {name}",
  "chat.toolCall.workflow.getRun.subagent.parkedOn": "на вопросе {qid}",
  "chat.toolCall.workflow.getRun.subagent.waitingSlot": "ожидает слота",
  "chat.toolCall.workflow.getRun.subagent.waitingBackoff":
    "в паузе перед повтором",
  "chat.toolCall.workflow.getRun.subagent.waitedFor": "уже {age}",
  "chat.toolCall.workflow.getRun.subagent.retryIn": "повтор через {duration}",
  "chat.toolCall.workflow.getRun.subagent.inFlightAtStop":
    "выполнялся в момент остановки",
  "chat.toolCall.workflow.getRun.subagent.onStep": "{age} на этом шаге",
  "chat.toolCall.workflow.getRun.subagent.turn": "ход {count}",
  "chat.toolCall.workflow.getRun.subagent.toolCalls":
    "Вызовов инструментов: {count}",
  "chat.toolCall.workflow.getRun.subagent.toolCallsOne":
    "Вызовов инструментов: {count}",
  "chat.toolCall.workflow.getRun.subagent.lastTool": "последний: {name}",
  "chat.toolCall.workflow.getRun.subagent.steps": "Шагов: {count}",
  "chat.toolCall.workflow.getRun.subagent.stepsOne": "Шагов: {count}",
  "chat.toolCall.workflow.getRun.subagent.stepsFailed": "Ошибок: {count}",
  "chat.toolCall.workflow.getRun.subagent.task": "задача: {task}",
  "chat.toolCall.workflow.getRun.health.lastProgress":
    "последний прогресс {age} назад",
  "chat.toolCall.workflow.getRun.health.concurrency":
    "параллельность {effective}/{cap}",
  "chat.toolCall.workflow.getRun.health.concurrencySince": "уже {age}",
  "chat.toolCall.workflow.getRun.health.stalled": "завис {age} назад",
  "chat.toolCall.workflow.getRun.health.stalledNoClock": "завис",
  "chat.toolCall.workflow.getRun.health.notStalled": "не завис",
  "chat.toolCall.workflow.getRun.health.failures": "Ошибок подряд: {count}",
  "chat.toolCall.workflow.getRun.health.failuresOne": "Ошибок подряд: {count}",
  "chat.toolCall.workflow.getRun.health.cachedSteps": "Шагов из кэша: {count}",
  "chat.toolCall.workflow.getRun.health.cachedStepsOne":
    "Шагов из кэша: {count}",
  "chat.toolCall.workflow.getRun.health.leftover":
    "Шаги ниже со статусом «выполняется» ({count}) — остатки завершившегося процесса, а не текущая работа.",
  "chat.toolCall.workflow.getRun.health.leftoverOne":
    "Шаг ниже со статусом «выполняется» — остаток завершившегося процесса, а не текущая работа.",
  "chat.toolCall.workflow.resumeRun.resuming":
    "Возобновление запуска рабочего процесса",
  "chat.toolCall.workflow.resumeRun.label":
    "Запуск рабочего процесса возобновлён",
  "chat.toolCall.workflow.resumeRun.inBackground": "Выполняется в фоне",
  "chat.toolCall.workflow.resumeRun.hint":
    "Запуск продолжается с тем же run ID: завершённые шаги воспроизводятся из журнала, незавершённые отправляются заново. Придёт уведомление о завершении с итоговым выводом.",
  "chat.toolCall.workflow.listRuns.listing":
    "Получение запусков рабочих процессов",
  "chat.toolCall.workflow.listRuns.listed": "Запуски рабочих процессов",
  "chat.toolCall.workflow.listRuns.count": "Запусков: {count}",
  "chat.toolCall.workflow.listRuns.countOne": "Запусков: {count}",
  "chat.toolCall.workflow.listRuns.empty":
    "Запусков рабочих процессов пока нет",
  "chat.toolCall.workflow.listRuns.truncated":
    "Показаны только последние запуски",
  "chat.toolCall.workflow.listRuns.ownSession": "этот сеанс",
  "chat.toolCall.workflow.listRuns.interrupted": "возможно, прерван",
  "chat.toolCall.workflow.snippet.validating":
    "Выполнение фрагмента рабочего процесса",
  "chat.toolCall.workflow.snippet.ran": "Фрагмент рабочего процесса",
  "chat.toolCall.workflow.snippet.passed": "PASS",
  "chat.toolCall.workflow.snippet.section.code": "Код",
  "chat.toolCall.workflow.snippet.section.logs": "Логи",
  "chat.toolCall.workflow.snippet.section.response": "Возвращаемое значение",
  "chat.toolCall.workflow.snippet.logsEmpty": "Нет логов",
  "chat.backgroundResult.workflow.completed": "Рабочий процесс завершён",
  "chat.backgroundResult.workflow.errored": "Ошибка рабочего процесса",
  "chat.backgroundResult.workflow.stopped": "Рабочий процесс остановлен",
  "chat.backgroundResult.workflow.stall": "Рабочий процесс ожидает модель",
  "chat.backgroundResult.workflow.stall.body":
    "Ни один запрос к модели в этом запуске не был успешным уже {minutes} мин. Запуск продолжается и повторяет попытки с паузами; остановите его на карточке запуска, если он больше не нужен.",
  "chat.backgroundResult.workflow.stall.reason": "Причина повтора",
  "chat.backgroundResult.workflow.stall.cap": "Макс. параллельность",
  "chat.backgroundResult.workflow.waiting": "Субагент ждёт ответа",
  "chat.backgroundResult.workflow.answered": "Вопрос субагента отвечен",
  "chat.backgroundResult.workflow.asked": "Субагент задал вопрос",
  "chat.backgroundResult.workflow.artifacts.more": "+{count}",
  "chat.toolCall.workflow.escalate.asking": "Вопрос основному агенту",
  "chat.toolCall.workflow.escalate.asked": "Вопрос задан основному агенту",
  "chat.toolCall.workflow.escalate.question": "Вопрос",
  "chat.toolCall.workflow.escalate.context": "Контекст",
  "chat.toolCall.workflow.escalate.answer": "Ответ",
  "chat.toolCall.workflow.escalate.fallbackName": "Вопрос",
  "chat.toolCall.workflow.resolveQuestion.answering": "Ответ на вопрос",
  "chat.toolCall.workflow.resolveQuestion.answered": "Вопрос отвечен",
  "chat.toolCall.workflow.resolveQuestion.questionId": "ID вопроса",
  "chat.toolCall.workflow.resolveQuestion.answer": "Ответ",
  "chat.toolCall.workflow.resolveQuestion.outcome": "Итог",
  "chat.toolCall.workflow.resolveQuestion.fallbackName": "Ответ",
  "chat.toolCall.workflow.openRunDetails": "Открыть подробности запуска",
  "chat.toolCall.workflow.run.status.pending": "Ожидание",
  "chat.toolCall.workflow.run.status.running": "Выполняется",
  "chat.toolCall.workflow.run.status.completed": "Завершён",
  "chat.toolCall.workflow.run.status.errored": "Ошибка",
  "chat.toolCall.workflow.run.status.stopped": "Остановлен",
  "chat.toolCall.workflow.run.stopReason.user": "вами",
  "chat.toolCall.workflow.run.stopReason.model": "агентом",
  "chat.toolCall.workflow.run.stopReason.provider": "ошибка модели",
  "chat.toolCall.workflow.run.stopReason.interrupted": "процесс завершился",
  "chat.toolCall.workflow.run.stopReason.superseded": "заменён",
  "chat.toolCall.workflow.run.resumable": "можно возобновить",
  "chat.toolCall.workflow.run.amends": "Изменяет запуск",
  "chat.toolCall.workflow.run.supersededBy": "Заменён запуском",
  "chat.toolCall.workflow.run.outcome.ok": "успешно",
  "chat.toolCall.workflow.run.outcome.failed": "ошибка",
  "chat.toolCall.workflow.run.outcome.cancelled": "отменено",
  "chat.toolCall.workflow.run.usage.label": "Использование",
  "chat.toolCall.workflow.run.usage.tokens": "Токенов: {tokens}",
  "chat.toolCall.workflow.run.usage.value":
    "Токенов: {tokens} · шагов: {steps}",
  "chat.toolCall.workflow.run.truncated":
    "Показаны подробности шагов: {shown} из {total}",
  "chat.toolCall.workflow.run.cancel": "Остановить запуск",
  "chat.toolCall.workflow.run.cancelling": "Остановка…",
  "chat.toolCall.workflow.run.cancelDisabled":
    "Остановить можно только выполняющийся рабочий процесс.",
  "chat.toolCall.workflow.run.stopHint":
    "Можно возобновить позже; завершённые шаги сохраняются.",
  "chat.toolCall.workflow.run.rejection.cancel.not_found":
    "Этот запуск не выполняется в этом агенте, поэтому ничего не остановлено.",
  "chat.toolCall.workflow.run.rejection.cancel.not_running":
    "Этот запуск уже завершён, поэтому ничего не остановлено.",
  "chat.toolCall.workflow.run.rejection.cancel.cancel_not_supported":
    "Этот запуск нельзя остановить отсюда.",
  "chat.toolCall.workflow.run.rejection.cancel.unsupported":
    "Этот агент не умеет останавливать запуски рабочих процессов.",
  "chat.toolCall.workflow.run.rejection.cancel.generic":
    "Не удалось остановить запуск ({code}).",
  "chat.toolCall.workflow.run.rejection.resume.compile_failed":
    "Сохранённый скрипт больше не компилируется с этой версией фасада рабочих процессов. Попросите агента изменить рабочий процесс вместо возобновления.",
  "chat.toolCall.workflow.run.rejection.resume.not_found":
    "Этого запуска нет в журнале этого сеанса.",
  "chat.toolCall.workflow.run.rejection.resume.not_resumable":
    "Возобновить можно только остановленный запуск.",
  "chat.toolCall.workflow.run.rejection.resume.superseded":
    "Этот запуск заменён изменённым; откройте последующий.",
  "chat.toolCall.workflow.run.rejection.resume.already_running":
    "Этот запуск уже выполняется.",
  "chat.toolCall.workflow.run.rejection.resume.script_missing":
    "У этого запуска нет сохранённого скрипта для повторного выполнения.",
  "chat.toolCall.workflow.run.rejection.resume.script_mismatch":
    "Сохранённый скрипт больше не соответствует записанному хешу.",
  "chat.toolCall.workflow.run.rejection.resume.unsupported":
    "Этот агент не умеет возобновлять запуски рабочих процессов.",
  "chat.toolCall.workflow.run.rejection.resume.generic":
    "Не удалось возобновить запуск ({code}).",
  "chat.toolCall.workflow.run.resume": "Возобновить запуск",
  "chat.toolCall.workflow.run.resumeHint":
    "Продолжить с места остановки: завершённые шаги переиспользуются, прерванные выполняются заново.",
  "chat.toolCall.workflow.saveRun.action": "Сохранить",
  "chat.toolCall.workflow.saveRun.runAgain": "Запустить снова",
  "chat.toolCall.workflow.saveRun.starting": "Запуск…",
  "chat.toolCall.workflow.saveRun.chip": "Сохранено",
  "chat.toolCall.workflow.saveRun.chip.hint":
    "Открыть в центре рабочих процессов",
  "chat.toolCall.workflow.saveRun.announce.project": "Сохранено в проект",
  "chat.toolCall.workflow.saveRun.announce.global":
    "Сохранено как глобальный рабочий процесс",
  "chat.toolCall.workflow.saveRun.title": "Сохранить рабочий процесс",
  "chat.toolCall.workflow.saveRun.lead": "Пусть Quin доработает и сохранит",
  "chat.toolCall.workflow.saveRun.lead.hint":
    "Quin выделит для вас переиспользуемый рабочий процесс и попросит подтвердить.",
  "chat.toolCall.workflow.saveRun.lead.sending": "Передано Quin…",
  "chat.toolCall.workflow.saveRun.lead.unsupported":
    "Этот агент не умеет сохранять напрямую.",
  "chat.toolCall.workflow.saveRun.or": "или сохраните как есть",
  "chat.toolCall.workflow.saveRun.name": "Имя",
  "chat.toolCall.workflow.saveRun.name.placeholder": "pr-layered-review",
  "chat.toolCall.workflow.saveRun.name.helper":
    "Буквы, цифры, - _ . ; не более 64 символов",
  "chat.toolCall.workflow.saveRun.name.invalid": "Только буквы, цифры и - _ .",
  "chat.toolCall.workflow.saveRun.scope.remoteOnly":
    "Удалённый проект может сохранять только в проект.",
  "chat.toolCall.workflow.saveRun.description": "Описание",
  "chat.toolCall.workflow.saveRun.description.helper":
    "«Когда использовать» и аргументы можно добавить позже в центре рабочих процессов.",
  "chat.toolCall.workflow.saveRun.consequence":
    "Будет записан {path}; затем его можно снова запускать по имени из раздела «Автоматизации › Рабочие процессы».",
  "chat.toolCall.workflow.saveRun.overwrite":
    "В этом проекте уже есть рабочий процесс с таким именем; сохранение перезапишет его. Записи о запусках останутся.",
  "chat.toolCall.workflow.saveRun.shadowing": "{text}.",
  "chat.toolCall.workflow.saveRun.submit": "Сохранить как есть",
  "chat.toolCall.workflow.saveRun.submit.overwrite":
    "Перезаписать и сохранить как есть",
  "chat.toolCall.workflow.saveRun.submit.saving": "Сохранение…",
  "chat.toolCall.workflow.saveRun.error.invalid_name":
    "Только буквы, цифры и - _ .",
  "chat.toolCall.workflow.saveRun.error.run_not_found":
    "Для этого запуска здесь нет записи, поэтому сохранить его напрямую нельзя.",
  "chat.toolCall.workflow.saveRun.error.script_missing":
    "Этот запуск не сохранил свой скрипт, поэтому воспользуйтесь способом выше.",
  "chat.toolCall.workflow.saveRun.error.target_exists":
    "Рабочий процесс с таким именем существует; подтвердите перезапись и сохраните снова.",
  "chat.toolCall.workflow.saveRun.error.compile_failed":
    "Скрипт не прошёл проверку типов; ничего не записано.",
  "chat.toolCall.workflow.saveRun.error.write_error":
    "Ошибка записи; ничего не сохранено.",
  "chat.toolCall.workflow.saveRun.error.generic": "Не удалось сохранить.",
  "chat.toolCall.workflow.run.configure": "Настроить",
  "chat.toolCall.workflow.run.settings.title": "Настройка рабочего процесса",
  "chat.toolCall.workflow.run.settings.model": "Модель субагентов",
  "chat.toolCall.workflow.run.settings.model.session": "модель сеанса",
  "chat.toolCall.workflow.run.settings.model.sessionFallback": "Модель сеанса",
  "chat.toolCall.workflow.run.settings.model.unavailable": "недоступна",
  "chat.toolCall.workflow.run.settings.model.noCatalog":
    "У этого агента нет каталога моделей; субагенты используют модель сеанса.",
  "chat.toolCall.workflow.run.settings.limit": "Макс. параллельность",
  "chat.toolCall.workflow.run.settings.limit.default": "по умолчанию {n}",
  "chat.toolCall.workflow.run.settings.limit.atDefault": "= по умолчанию",
  "chat.toolCall.workflow.run.settings.limit.decrease":
    "Уменьшить макс. параллельность",
  "chat.toolCall.workflow.run.settings.limit.increase":
    "Увеличить макс. параллельность",
  "chat.toolCall.workflow.run.settings.consequence.running":
    "Останавливает этот запуск и начинает новый с этими настройками; завершённые шаги сохраняются.",
  "chat.toolCall.workflow.run.settings.consequence.pending":
    "Начинает новый запуск с этими настройками; этот ещё не начал ни одного шага.",
  "chat.toolCall.workflow.run.settings.consequence.stopped":
    "Продолжается как новый запуск с этими настройками; завершённые шаги сохраняются.",
  "chat.toolCall.workflow.run.settings.consequence.errored":
    "Повторяется как новый запуск с этими настройками; завершённые шаги сохраняются.",
  "chat.toolCall.workflow.run.settings.consequence.concurrencyLive":
    "Применяется к этому запуску сразу; новый запуск не начинается.",
  "chat.toolCall.workflow.run.settings.apply": "Применить",
  "chat.toolCall.workflow.run.settings.applying": "Применение…",
  "chat.toolCall.workflow.run.settings.rejection.not_found":
    "Этого запуска нет в записях этого диалога.",
  "chat.toolCall.workflow.run.settings.rejection.not_configurable":
    "Этот запуск больше нельзя настроить.",
  "chat.toolCall.workflow.run.settings.rejection.unchanged":
    "Это текущие настройки запуска.",
  "chat.toolCall.workflow.run.settings.rejection.script_missing":
    "У этого запуска нет сохранённого скрипта, поэтому его настройки здесь изменить нельзя.",
  "chat.toolCall.workflow.run.settings.rejection.model_unavailable":
    "Эта модель сейчас недоступна в этом агенте.",
  "chat.toolCall.workflow.run.settings.rejection.compile_failed":
    "Сохранённый скрипт больше не компилируется с этой версией фасада рабочих процессов. Попросите агента изменить рабочий процесс.",
  "chat.toolCall.workflow.run.settings.rejection.missing_boundaries":
    "Записи этого запуска слишком старые, чтобы перенести его завершённую работу.",
  "chat.toolCall.workflow.run.settings.rejection.start_failed":
    "Не удалось начать новый запуск ({message}).",
  "chat.toolCall.workflow.run.settings.rejection.unsupported":
    "Этот агент не умеет менять настройки рабочего процесса отсюда.",
  "chat.toolCall.workflow.run.settings.rejection.generic":
    "Не удалось изменить настройки ({code}).",
  "chat.toolCall.workflow.settingsChange.kind": "Настройки изменены",
  "chat.toolCall.workflow.settingsChange.model": "субагенты на {model}",
  "chat.toolCall.workflow.settingsChange.modelSession":
    "субагенты снова на модели сеанса",
  "chat.toolCall.workflow.settingsChange.limit": "не более {n} одновременно",
  "chat.toolCall.workflow.settingsChange.limitDefault":
    "лимит снова по умолчанию",
  "chat.toolCall.workflow.run.result.title": "Результат",
  "chat.toolCall.workflow.run.result.completedHint":
    "Этот запуск завершён. Его результат доставлен в диалог как сообщение с фоновым результатом.",
  "chat.toolCall.workflow.run.result.erroredTitle": "Ошибка запуска",
  "chat.toolCall.workflow.run.result.stoppedTitle": "Запуск остановлен",
  "chat.toolCall.workflow.run.result.noError":
    "Подробности ошибки не записаны.",
  "chat.toolCall.workflow.run.artifacts.title": "Артефакты",
  "chat.toolCall.workflow.run.artifacts.expand": "Показать артефакты",
  "chat.toolCall.workflow.run.artifacts.collapse": "Скрыть артефакты",
  "chat.toolCall.workflow.run.artifacts.kind.file": "Файл",
  "chat.toolCall.workflow.run.artifacts.kind.markdown": "Документ",
  "chat.toolCall.workflow.run.artifacts.kind.chart": "Диаграмма",
  "chat.toolCall.workflow.run.artifacts.kind.table": "Таблица",
  "chat.toolCall.workflow.run.artifacts.kind.metrics": "Метрики",
  "chat.toolCall.workflow.run.artifacts.kind.board": "Доска",
  "chat.toolCall.workflow.run.artifacts.version": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionTail": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionOf": "v{version} из {total}",
  "chat.toolCall.workflow.run.artifacts.previousVersion": "Предыдущая версия",
  "chat.toolCall.workflow.run.artifacts.nextVersion": "Следующая версия",
  "chat.toolCall.workflow.run.artifacts.open": "Открыть артефакт",
  "chat.toolCall.workflow.run.artifacts.reveal":
    "Показать в рабочем пространстве",
  "chat.toolCall.workflow.run.artifacts.copy": "Копировать",
  "chat.toolCall.workflow.run.artifacts.copied": "Скопировано",
  "chat.toolCall.workflow.run.artifacts.addToCanvas": "Добавить на холст",
  "chat.toolCall.workflow.run.artifacts.removeFromCanvas": "Убрать с холста",
  "chat.toolCall.workflow.run.artifacts.canvasPinEvicted":
    "Холст достиг лимита закреплённых артефактов; самый ранний закреплённый «{title}» удалён.",
  "chat.toolCall.workflow.run.artifacts.openAsFile": "Открыть как файл",
  "chat.toolCall.workflow.run.artifacts.openAsFileFailed":
    "Не удалось открыть этот артефакт как файл",
  "chat.toolCall.workflow.run.artifacts.openInBrowser": "Открыть в браузере",
  "chat.toolCall.workflow.run.artifacts.openInBrowserNote":
    "Открывает копию в рабочем пространстве, а не содержимое, закреплённое за этой версией.",
  "chat.toolCall.workflow.run.artifacts.localOnly":
    "Превью доступно только в локальном рабочем пространстве.",
  "chat.toolCall.workflow.run.artifacts.loading": "Загрузка артефакта…",
  "chat.toolCall.workflow.run.artifacts.missing":
    "Этот артефакт больше недоступен.",
  "chat.toolCall.workflow.run.artifacts.loadError":
    "Не удалось загрузить этот артефакт.",
  "chat.toolCall.workflow.run.artifacts.unsupported":
    "Для этого типа файлов нет превью. Файл остаётся доступен в рабочем пространстве.",
  "chat.toolCall.workflow.run.artifacts.presetInvalid":
    "Это определение дашборда не удаётся отобразить.",
  "chat.toolCall.workflow.run.artifacts.unavailable":
    "Сведения об артефактах недоступны для этого диалога.",
  "chat.toolCall.workflow.run.artifacts.preset.otherColumn": "Прочее",
  "chat.toolCall.workflow.run.artifacts.preset.empty": "Данных пока нет",
  "chat.toolCall.workflow.run.artifacts.preset.items": "Элементов: {count}",
  "chat.toolCall.workflow.run.questions.title": "Ожидание ответа",
  "chat.toolCall.workflow.run.graph.unavailable":
    "Граф рабочего процесса отсутствует в видимой истории этого диалога.",
  "chat.toolCall.workflow.run.untracked.title":
    "Больше не отслеживается в реальном времени",
  "chat.toolCall.workflow.run.untracked.body":
    "Этот запуск не входит в число последних запусков, для которых хранится живой статус. Его запись по-прежнему полная.",
  "chat.toolCall.workflow.script.title": "Скрипт",
  "chat.toolCall.workflow.script.notStarted.title":
    "Скрипт пока ничего не выполнил",
  "chat.toolCall.workflow.script.notStarted.body":
    "Чтения, поиски и команды появятся здесь, как только скрипт обратится к проекту.",
  "chat.toolCall.workflow.script.summary.phases": "Этапов: {count}",
  "chat.toolCall.workflow.script.summary.phases.one": "1 этап",
  "chat.toolCall.workflow.script.summary.steps": "Шагов: {count}",
  "chat.toolCall.workflow.script.summary.steps.one": "1 шаг",
  "chat.toolCall.workflow.script.verb.read": "Прочитано",
  "chat.toolCall.workflow.script.verb.searched": "Найдено",
  "chat.toolCall.workflow.script.search.in": "в",
  "chat.toolCall.workflow.script.startedAgo": "запущен {ago} назад",
  "chat.toolCall.workflow.script.now": "сейчас",
  "chat.toolCall.workflow.script.result.more": "… ещё {count}",
  "chat.toolCall.workflow.script.unavailable":
    "Этот сеанс не может показать шаги скрипта. Обновите CLI, чтобы их увидеть.",
  "chat.toolCall.workflow.script.loadFailed":
    "Не удалось загрузить шаги скрипта: {error}",
  "chat.toolCall.workflow.script.listTruncated":
    "Показаны только первые шаги ({count}).",
  "chat.toolCall.workflow.script.kind.step": "Шаг",
  "chat.toolCall.workflow.script.status.exit": "код выхода {code}",
  "chat.toolCall.workflow.script.status.timedOut": "тайм-аут",
  "chat.toolCall.workflow.script.status.replayed": "воспроизведён",
  "chat.toolCall.workflow.script.status.replayedHint":
    "Воспроизведено из журнала предыдущего запуска; команда повторно не выполнялась.",
  "chat.toolCall.workflow.script.result.files": "Файлов: {count}",
  "chat.toolCall.workflow.script.result.matches": "Совпадений: {count}",
  "chat.toolCall.workflow.script.result.lines": "Строк: {count}",
  "chat.toolCall.workflow.script.result.empty": "Совпадений нет.",
  "chat.toolCall.workflow.script.result.loading": "Загрузка…",
  "chat.toolCall.workflow.script.result.loadFailed":
    "Не удалось загрузить результат: {error}",
  "chat.toolCall.workflow.script.result.truncated":
    "Показаны первые {shown} из {total}; полный результат хранится в журнале.",
  "chat.toolCall.workflow.script.result.stderr": "stderr",
  "chat.toolCall.workflow.script.args.truncated":
    "Аргументы были сокращены перед записью в журнал.",
  "chat.toolCall.workflow.run.actor.notStarted.title": "Ещё не запущен",
  "chat.toolCall.workflow.run.actor.notStarted.body":
    "Этому субагенту ещё ничего не поручили. Журнал появится здесь, как только будет отправлен его первый шаг.",
  "chat.toolCall.workflow.run.event.runStarted": "Запуск начат",
  "chat.toolCall.workflow.run.event.actorCreated": "Субагент создан",
  "chat.toolCall.workflow.run.event.nodeQueued": "В очереди",
  "chat.toolCall.workflow.run.event.nodeDispatched": "Отправлено",
  "chat.toolCall.workflow.run.event.nodeRepairing":
    "Исправление (попытка {attempt})",
  "chat.toolCall.workflow.run.event.nodeNudged": "Подтолкнут",
  "chat.toolCall.workflow.run.event.nodeSettled": "Завершено · {outcome}",
  "chat.toolCall.workflow.run.event.nodeSettledCached":
    "Завершено · {outcome} (из кэша)",
  "chat.toolCall.workflow.run.event.usageUpdated": "Использование обновлено",
  "chat.toolCall.workflow.run.event.log": "Лог",
  "chat.toolCall.workflow.run.event.importCacheClosed":
    "Кэш закрыт из-за записи в рабочее пространство",
  "chat.toolCall.workflow.run.event.report": "Отчёт отправлен",
  "chat.toolCall.workflow.run.event.phaseEntered": "Начат этап",
  "chat.toolCall.workflow.run.event.escalationRaised":
    "Вопрос основному агенту",
  "chat.toolCall.workflow.run.event.escalationResolved": "Отвечено",
  "chat.toolCall.workflow.run.event.runSettled": "Запуск завершён · {status}",
  "chat.toolCall.workflow.run.event.unknown": "{type}",
  "chat.toolCall.workflow.run.event.nodeWaitingSlot": "Ожидание слота",
  "chat.toolCall.workflow.run.event.nodeWaitingBackoff":
    "Ожидание провайдера ({reason}) · повтор через {seconds} с",
  "chat.toolCall.workflow.run.event.nodeExecuting": "Запрос отправлен",
  "chat.toolCall.workflow.run.event.concurrencyChanged":
    "Параллельность {previous} → {next}",
  "chat.toolCall.workflow.run.event.runCapsChanged":
    "Лимит параллельности {previous} → {next}",
  "chat.toolCall.workflow.run.throttle.reason.rateLimited":
    "превышен лимит запросов",
  "chat.toolCall.workflow.run.throttle.reason.overloaded": "перегрузка",
  "chat.toolCall.workflow.run.throttle.reason.offpeak":
    "очередь вне пиковых часов",
  "chat.toolCall.workflow.run.throttle.reason.transient": "временная ошибка",
  "chat.toolCall.workflow.run.concurrency.label": "Макс. параллельность {cap}",
  "chat.toolCall.workflow.run.concurrency.cooldown": "пауза до {time}",
  "chat.toolCall.workflow.run.subagentModel.label": "Субагенты: {model}",
  "chat.toolCall.workflow.subagentModel.withLevel":
    "{model} · размышление {level}",
  "chat.toolCall.workflow.subagentModel.tooltip":
    "Субагенты работают на {model}. Основной агент остаётся на модели сеанса.",
  "chat.toolCall.todo.updating": "Обновление списка дел",
  "chat.toolCall.todo.updated": "Список дел обновлён",
  "chat.toolCall.search.find": "Поиск",
  "chat.toolCall.search.findWithQuery": "Поиск {query}",
  "chat.toolCall.search.list": "Список",
  "chat.toolCall.search.listIn": "Список в {cwd}",
  "chat.toolCall.search.searching": "Поиск",
  "chat.toolCall.search.searched": "Найдено",
  "chat.toolCall.read.reading": "Чтение",
  "chat.toolCall.read.read": "Прочитано",
  "chat.toolCall.sessionContext.reading": "Чтение контекста",
  "chat.toolCall.sessionContext.read": "Контекст прочитан",
  "chat.toolCall.sessionContext.title": "Чтение контекста сеанса",
  "chat.toolCall.sessionContext.query": "Запрос",
  "chat.toolCall.sessionContext.result": "Результат",
  "chat.toolCall.sessionContext.noResult": "Контекст не возвращён.",
  "chat.toolCall.explore.label": "Исследование",
  "chat.toolCall.explore.bucket.search.one": "поиск",
  "chat.toolCall.explore.bucket.search.other": "поиск",
  "chat.toolCall.explore.bucket.list.one": "список",
  "chat.toolCall.explore.bucket.list.other": "список",
  "chat.toolCall.explore.bucket.file.one": "файл",
  "chat.toolCall.explore.bucket.file.other": "файл",
  "chat.toolCall.explore.bucket.items": "элементов",
  "chat.toolCall.explore.emptySummary": "0 файлов",
  "chat.toolCall.source.subAgent": "Субагент",
  "chat.toolCall.agent.label": "Субагент",
  "chat.toolCall.agent.prompt": "Промпт",
  "chat.toolCall.agent.fallback": "Субагент",
  "chat.toolCall.agent.backgroundProcess": "Фоновый процесс агента",
  "chat.toolCall.agent.backgroundLaunch": "Запуск",
  "chat.toolCall.agent.backgroundLaunchFailed": "Ошибка запуска",
  "chat.toolCall.agent.backgroundLaunching": "Запуск",
  "chat.toolCall.agent.backgroundLaunched": "Запущен",
  "chat.toolCall.agent.backgroundActivity": "Активность",
  "chat.toolCall.agent.backgroundActivityStreaming":
    "Работает в фоне, синхронизация вывода",
  "chat.toolCall.agent.backgroundActivityRunningWaiting":
    "Работает в фоне, ожидание вывода",
  "chat.toolCall.agent.backgroundActivityReceived": "Вывод субагента получен",
  "chat.toolCall.agent.backgroundActivityWaiting": "Ожидание вывода субагента",
  "chat.toolCall.agent.outputFile": "Файл вывода",
  "chat.toolCall.agent.thought": "Размышления субагента",
  "chat.toolCall.agent.output": "Вывод субагента",
  "chat.toolCall.agent.output.syncing": "Синхронизация",
  "chat.toolCall.agent.output.error": "Ошибка синхронизации: {error}",
  "chat.toolCall.agent.output.recentRows":
    "Строк: последние {visible} из {total}",
  "chat.toolCall.agent.output.hiddenRows":
    "Более ранних строк скрыто: {count}; откройте разделённый вид для полного вывода",
  "chat.toolCall.agent.output.empty": "Вывода пока нет",
  "chat.toolCall.copyError": "Копировать",
  "chat.toolCall.copyError.copied": "Скопировано",
  "chat.attachments.add": "Добавить вложение",
  "chat.attachments.add.description":
    "Добавьте файлы к текущему сообщению. Изображения можно также вставить напрямую.",
  "chat.attachments.remove": "Удалить вложение",
  "chat.attachments.maxFiles": "Максимум вложений: {count}",
  "chat.attachments.maxFileSize": "Размер вложения — не более {sizeMb} МБ",
  "chat.attachments.readFailed": "Не удалось прочитать вложение: {message}",
  "chat.attachments.missingInlineImageContent":
    "У вложенного изображения {filename} отсутствует содержимое. Добавьте его снова.",
  "chat.attachments.unreadable.missingContent":
    "Во вложении {filename} нет читаемого содержимого. Добавьте его снова.",
  "chat.attachments.unreadable.malformedData":
    "Данные вложения {filename} имеют неверный формат. Добавьте его снова.",
  "chat.attachments.unreadable.readFailed":
    "Не удалось прочитать вложение {filename}. Добавьте его снова.",
  "chat.attachments.missingInlinePdfContent":
    "У вложенного PDF {filename} отсутствует содержимое. Добавьте его снова.",
  "chat.attachments.oversizedInlineImage":
    "Изображение {filename} слишком большое ({size}). Сожмите его до {maxSize} или меньше и повторите попытку.",
  "chat.attachments.oversizedInlineVideo":
    "Видео {filename} слишком большое ({size}). Сожмите его до {maxSize} или меньше и повторите попытку.",
  "chat.attachments.oversizedInlinePdf":
    "PDF {filename} слишком большой ({size}). Сожмите его до {maxSize} или меньше и повторите попытку.",
  "chat.attachments.restoreDropped":
    "Некоторые вложения черновика не удалось восстановить после перезапуска. Добавьте их снова: {filenames}",
  "chat.attachments.clipboardText": "Вставленный текст",
  "chat.attachments.clipboardText.description": "Строк: {lineCount}",
  "chat.attachments.preview.open": "Открыть превью изображения",
  "chat.attachments.preview.openVideo": "Открыть превью видео",
  "chat.attachments.preview.openText": "Открыть текстовое вложение",
  "chat.attachments.topicHistory": "История темы · сообщений: {count}",
  "chat.attachments.preview.openPdf": "Открыть превью PDF",
  "chat.attachments.preview.openFile": "Открыть превью файла",
  "chat.attachments.preview.attachmentUnavailable":
    "Это вложение больше недоступно для просмотра.",
  "chat.attachments.preview.title": "Превью изображения",
  "chat.attachments.preview.pdfLoading": "Загрузка превью PDF…",
  "chat.attachments.preview.pdfUnavailable":
    "Этот PDF больше недоступен для просмотра.",
  "chat.attachments.preview.loading": "Загрузка превью изображения…",
  "chat.attachments.preview.videoLoading": "Загрузка превью видео…",
  "chat.attachments.preview.unavailable":
    "Это изображение больше недоступно для просмотра.",
  "chat.attachments.preview.videoUnavailable":
    "Это видео больше недоступно для просмотра.",
  "chat.attachments.preview.videoUnsupported":
    "Это видео можно отправить, но это устройство не может показать превью его формата или кодека.",
  "chat.attachments.upload.waitingSession": "Ожидание сеанса",
  "chat.attachments.upload.queued": "Ожидание загрузки",
  "chat.attachments.upload.uploading": "Загрузка {progress}%",
  "chat.attachments.upload.committing": "Завершение загрузки",
  "chat.attachments.upload.ready": "Загрузка завершена",
  "chat.attachments.upload.failed": "Ошибка загрузки: {message}",
  "chat.attachments.upload.runtimeRestarted":
    "Среда выполнения перезапустилась, и это вложение стало недействительным",
  "chat.composer.draftRuntimeRebuilding": "Пересборка сеанса, подождите",
  "chat.attachments.upload.remoteMaterializationRequired":
    "Не удалось подготовить это удалённое вложение, поэтому его локальный путь не был отправлен.",
  "chat.attachments.upload.retry": "Повторить загрузку",
  "chat.composer.actionMenu": "Добавить контекст",
  "chat.composer.inputPrediction.acceptHint": "Принять прогноз ввода",
  "chat.composer.insertMentionShortcut": "@ — добавить контекст",
  "chat.composer.insertSessionShortcut": "Вставить # сеанс",
  "chat.composer.insertSlashShortcut": "/ — возможности",
  "chat.composer.insertSkillShortcut": "$ — навыки",
  "chat.send.description": "Отправить текущий текст и вложения.",
  "chat.queue.enqueue.description":
    "Поставить текущий черновик в очередь и отправить автоматически после завершения текущего ответа.",
  "chat.stop.description":
    "Остановить только текущий ответ. Сообщения в очереди будут ждать, пока вы их не продолжите.",
  "chat.mention.title": "Упоминание",
  "chat.mention.back": "Назад к категориям",
  "chat.mention.selectItem": "Выберите элемент для вставки в редактор",
  "chat.mention.searchHint":
    "Начните вводить для поиска плагинов, файлов или диалогов",
  "chat.mention.searching": "Фильтр: {query}",
  "chat.mention.emptyResults": "Нет подходящих результатов",
  "chat.mention.category.empty": "Нет доступных категорий упоминаний",
  "chat.mention.category.files": "Файлы",
  "chat.mention.category.files.description":
    "Поиск файлов рабочего пространства и вставка ссылки",
  "chat.mention.category.files.searching":
    "Поиск «{query}» в файлах рабочего пространства",
  "chat.mention.category.loading": "Поиск...",
  "chat.mention.category.results": "Совпадений: {count}",
  "chat.mention.files.title": "Файлы",
  "chat.mention.files.empty": "Нет подходящих файлов",
  "chat.mention.skills.title": "Навыки",
  "chat.mention.skills.empty": "Нет подходящих навыков",
  "chat.mention.skills.searchHint": "Начните вводить для поиска навыков",
  "chat.mention.subagents.title": "Агенты",
  "chat.mention.subagents.empty": "Нет подходящих агентов",
  "chat.mention.whiteboards.title": "Доски",
  "chat.mention.whiteboards.empty": "Нет подходящих досок",
  "chat.mention.whiteboards.strokeCount": "Штрихов: {count}",
  "chat.mention.plugins.title": "Плагины",
  "chat.mention.plugins.empty": "Нет плагинов для ссылки",
  "chat.mention.plugins.conflict":
    "Имя конфликтует с другим включённым плагином",
  "chat.mention.sessions.title": "Сеансы",
  "chat.mention.sessions.empty": "Нет подходящих недавних сеансов",
  "chat.mention.sessions.searchHint":
    "Начните вводить для поиска недавних сеансов",
  "chat.slash.title": "Команды и возможности",
  "chat.slash.searchHint":
    "Начните вводить для поиска команд, навыков или агентов",
  "chat.slash.app.side.description": "Открыть новый побочный диалог",
  "chat.slash.builtin.compact.description": "Сжать текущий диалог с необязательными инструкциями.",
  "chat.slash.builtin.dwf.description": "Показать, отменить или возобновить запуски динамических рабочих процессов.",
  "chat.slash.builtin.effort.description": "Показать или переключить уровень рассуждений текущей сессии.",
  "chat.slash.builtin.expert.description": "Запустить или настроить экспертный рабочий процесс.",
  "chat.slash.builtin.fork.description": "Создать новую сессию из контрольной точки рабочей области.",
  "chat.slash.builtin.goal.description": "Показать или задать цель текущей сессии.",
  "chat.slash.builtin.help.description": "Показать справку по этой слэш-команде.",
  "chat.slash.builtin.init.description": "Создать или обновить инструкции AGENTS.md в рабочей области.",
  "chat.slash.builtin.locale.description": "Показать или переключить язык интерфейса.",
  "chat.slash.builtin.login.description": "Настроить провайдера Coding Plan.",
  "chat.slash.builtin.logout.description": "Удалить общие учётные данные Z.ai.",
  "chat.slash.builtin.mcp.description": "Показать или настроить серверы MCP.",
  "chat.slash.builtin.mode.description": "Показать или переключить текущий режим разрешений.",
  "chat.slash.builtin.model.description": "Показать или переключить модель текущей сессии.",
  "chat.slash.builtin.new.description": "Начать новую сессию в TUI.",
  "chat.slash.builtin.plan.description": "Переключиться в режим Plan и при необходимости отправить задачу.",
  "chat.slash.builtin.plugins.description": "Открыть менеджер плагинов.",
  "chat.slash.builtin.resume.description": "Возобновить сохранённую сессию.",
  "chat.slash.builtin.rewind.description": "Просмотреть или восстановить контрольные точки рабочей области.",
  "chat.slash.builtin.skill.description": "Список навыков или принудительная загрузка навыка в следующем запросе.",
  "chat.slash.builtin.workflow.description": "Спроектировать и запустить динамический рабочий процесс для задачи.",
  "chat.slash.commands.title": "Команды",
  "chat.slash.skills.title": "Навыки",
  "chat.slash.skills.empty": "Нет подходящих навыков",
  "chat.slash.subagents.title": "Агенты",
  "chat.slash.subagents.empty": "Нет подходящих агентов",
  "chat.slash.emptyUnavailable":
    "Текущий сеанс Quin Agent не передал слеш-команд",
  "chat.slash.emptyResults": "Нет подходящих слеш-команд",
  "chat.error.connectionLost": "Соединение с агентом потеряно",
  "chat.error.processExited": "Процесс агента неожиданно завершился",
  "chat.error.dismiss": "Скрыть ошибку",
  "chat.error.retry": "Повторить",
  "chat.error.reloginProvider": "Войти в {provider}",
  "chat.error.action.relogin": "Войти снова",
  "chat.error.action.refreshQuota": "Обновить квоту",
  "chat.error.action.switchModel": "Сменить модель",
  "chat.error.action.retryLater": "Повторить позже",
  "chat.error.copyTraceId": "Копировать TraceID",
  "chat.error.copyFull": "Копировать",
  "chat.error.copyFull.copied": "Полные сведения об ошибке скопированы",
  "chat.error.copyFailed": "Не удалось скопировать сведения об ошибке: {error}",
  "chat.error.expandDetails": "Показать подробности",
  "chat.error.collapseDetails": "Скрыть подробности",
  "chat.error.feedback": "Сообщить о проблеме",
  "chat.error.feedbackOpened":
    "Открыта форма обратной связи с приложенным контекстом ошибки",
  "chat.error.noAvailableModel":
    "Нет доступной модели. Повысьте тариф или настройте пользовательскую модель.",
  "chat.error.sendFailed": "Не удалось отправить. Повторите попытку позже.",
  "chat.error.modelSettings": "Настройки моделей",
  "chat.error.setModels": "Настроить",
  "chat.quota.startPlan.bucketDailyLow":
    "У {model} осталось {percent} дневной квоты ({remaining} токенов).",
  "chat.quota.startPlan.bucketActivityLow":
    "У {model} осталось {percent} промоквоты ({remaining} токенов).",
  "chat.quota.startPlan.modelVeryLow":
    "У {model} осталось {percent} квоты тарифа ({remaining} токенов).",
  "chat.quota.startPlan.modelExhausted":
    "Вся доступная квота {model} израсходована. Переключитесь на другую модель или на подписку Coding Plan.",
  "chat.quota.startPlan.dailyExhausted":
    "Квота Start Plan израсходована. Перейдите на подписку Coding Plan или дождитесь сброса квоты.",
  "chat.quota.startPlan.concurrentLimit":
    "Система занята. Смените модель, перейдите на подписку Coding Plan или повторите попытку позже.",
  "chat.quota.startPlan.concurrentLimit.retryExhausted":
    "Система занята, а автоматические повторы достигли максимума. Повторите попытку позже или перейдите на подписку Coding Plan.",
  "chat.quota.startPlan.concurrentLimit.switchModel":
    "Достигнут лимит параллельных запросов к текущей модели. Смените модель, чтобы продолжить текущую задачу.",
  "chat.quota.mcp.quotaExhausted":
    "Quin MCP «{server}» израсходовал квоту на сегодня. Сброс — завтра.",
  "chat.quota.mcp.codingPlanRequired":
    "Нет квоты Quin MCP «{server}». Войдите или оформите Coding Plan, чтобы пользоваться им.",
  "chat.quota.providerLimited":
    "Достигнут лимит квоты или тарифа текущего аккаунта. Повысьте или измените тариф, чтобы продолжить.",
  "chat.quota.action.upgrade": "Повысить",
  "chat.quota.action.renew": "Продлить",
  "chat.quota.action.switchModel": "Сменить модель",
  "chat.quota.action.switchProvider": "Сменить провайдера",
  "chat.quota.action.refresh": "Обновить квоту",
  "chat.permission.title": "Требуется разрешение",
  "chat.permission.awaitingApproval": "Ожидает одобрения",
  "chat.permission.approve": "Разрешить",
  "chat.permission.approveAlways": "Всегда разрешать",
  "chat.permission.allowForSession": "Разрешить на сеанс",
  "chat.permission.responseFailed":
    "Одобрение не завершено. Повторите попытку.",
  "chat.permission.fullAccess": "Полный доступ",
  "chat.permission.fullAccess.description":
    "Предоставить агенту полный доступ без дальнейших подтверждений.",
  "chat.permission.switchAction": "Разрешить и сменить режим:",
  "chat.permission.allowAndSwitch": "Разрешить и переключить режим на {mode}",
  "chat.permission.switchProjectHint":
    "Новые сеансы в этом проекте также будут использовать выбранный режим.",
  "chat.permission.allowCommand.description":
    "Больше не спрашивать для подобных команд в этом проекте",
  "chat.permission.allowCommand": "Всегда разрешать эту команду",
  "chat.permission.allowForProject": "Всегда разрешать в этом проекте",
  "chat.permission.cua.allowForProject":
    "Всегда разрешать Computer Use в этом проекте",
  "chat.permission.cua.allowForProject.description":
    "Больше не спрашивать для официальных действий Computer Use в этом проекте",
  "chat.permission.deny": "Запретить",
  "chat.permission.denyAlways": "Всегда запрещать",
  "chat.permission.files": "Файлы",
  "chat.permission.keyboardHint":
    "Tab / стрелки — выбор, Enter — подтверждение",
  "chat.permission.scope.commandPrefix": "Префикс команды",
  "chat.permission.scope.exactCommand": "Только точная команда",
  "chat.permission.workflow.title": "Запустить этот рабочий процесс?",
  "chat.permission.workflow.showScript": "Показать скрипт полностью",
  "chat.permission.workflow.hideScript": "Скрыть полный скрипт",
  "chat.permission.workflow.refine": "Доработать",
  "chat.permission.workflow.refine.placeholder":
    "Опишите, как изменить рабочий процесс…",
  "chat.permission.workflow.allowForSession": "Всегда разрешать в этом сеансе",
  "chat.permission.workflow.allowForSession.description":
    "Больше не спрашивать о рабочих процессах в этом сеансе",
  "chat.permission.workflow.amend.title": "Изменить этот рабочий процесс?",
  "chat.permission.workflow.amends": "Изменяет запуск",
  "chat.permission.workflow.amends.running":
    "ещё выполняется, будет остановлен",
  "chat.permission.workflow.amends.scriptUnchanged": "скрипт не изменён",
  "chat.permission.workflow.maxConcurrency":
    "Субагентов одновременно: не более {count}",
  "chat.permission.workflow.subagentModel": "Субагенты работают на {model}",
  "chat.permission.workflow.subagentModelDefault":
    "По умолчанию субагенты работают на {model}",
  "chat.permission.workflow.settings.model.lead": "Субагенты работают на",
  "chat.permission.workflow.settings.model.noCatalog":
    "Субагенты остаются на модели сеанса",
  "chat.permission.workflow.settings.model.noCatalogReason":
    "у этого агента нет каталога моделей",
  "chat.permission.workflow.settings.model.leadDefault":
    "По умолчанию субагенты работают на",
  "chat.permission.workflow.settings.model.noCatalogDefault":
    "По умолчанию субагенты остаются на модели сеанса",
  "chat.permission.workflow.settings.limit.lead": "Не более",
  "chat.permission.workflow.settings.limit.trail": "субагентов одновременно",
  "chat.permission.workflow.settings.limit.none": "без собственного лимита",
  "chat.permission.workflow.settings.was": "было {value}",
  "chat.permission.workflow.settings.reset": "Вернуть предложенное значение",
  "chat.permission.workflow.allowOnce.adjusted":
    "Запустить один раз с изменёнными настройками",
  "chat.permission.workflow.allowForSession.adjusted":
    "Этот запуск — с изменёнными настройками; последующие запуски не запрашиваются и используют свои",
  "chat.permission.workflow.saved.badge": "Сохранённый рабочий процесс",
  "chat.permission.workflow.saved.scope.project": "проект",
  "chat.permission.workflow.saved.args": "Аргументы",
  "chat.permission.workflow.save.title":
    "Сохранить этот рабочий процесс в проект?",
  "chat.permission.workflow.save.overwriteTitle":
    "Перезаписать существующий сохранённый рабочий процесс?",
  "chat.permission.workflow.save.overwriteHint":
    "По этому пути уже есть рабочий процесс с таким именем. При сохранении файл будет заменён целиком.",
  "chat.permission.workflow.save.path": "Путь",
  "chat.permission.workflow.save.description": "Описание",
  "chat.permission.workflow.save.whenToUse": "Когда использовать",
  "chat.permission.workflow.save.args": "Аргументы",
  "chat.permission.workflow.save.args.name": "Имя",
  "chat.permission.workflow.save.args.type": "Тип",
  "chat.permission.workflow.save.args.required": "Обязательный",
  "chat.permission.workflow.save.args.requiredYes": "Обязательный",
  "chat.permission.workflow.save.args.requiredNo": "Необязательный",
  "chat.permission.workflow.save.args.default": "По умолчанию",
  "chat.interactionOrigin.subagent": "Субагент",
  "chat.interactionOrigin.subagent.title": "Запрос от субагента: {agentType}",
  "chat.interactionOrigin.subagent.named": "Субагент · {description}",
  "chat.interactionOrigin.subagent.titleNamed":
    "Запрос от субагента: {agentType} · {description}",
  "chat.cuaPermission.openAccessibility":
    "Открыть настройки универсального доступа",
  "chat.cuaPermission.openScreenRecording": "Открыть «Запись экрана»",
  "chat.cuaPermission.opening": "Открытие...",
  "chat.cuaPermission.openFailed": "Не удалось открыть разрешения CUA: {error}",
  "chat.elicitation.title": "Требуется ввод",
  "chat.elicitation.keyboardHint":
    "Tab / стрелки — выбор, Enter или пробел — отметить",
  "chat.elicitation.customAnswer": "Свой ответ",
  "chat.elicitation.customAnswer.placeholder": "Введите ответ...",
  "chat.elicitation.noAnswerProvided": "Ответ не дан",
  "chat.elicitation.noQuestions": "Нет вопросов.",
  "chat.elicitation.dismiss": "Закрыть",
  "chat.elicitation.continue": "Продолжить",
  "chat.elicitation.review": "Проверить",
  "chat.elicitation.submit": "Отправить",
  "chat.elicitation.previousQuestion": "Предыдущий вопрос",
  "chat.elicitation.nextQuestion": "Следующий вопрос",
  "chat.elicitation.countdownSeconds": "{seconds} с",
  "chat.elicitation.expandQuestion": "Развернуть вопрос",
  "chat.elicitation.collapseQuestion": "Свернуть вопрос",
  "chat.elicitation.expandDialog": "Развернуть окно вопросов",
  "chat.elicitation.collapseDialog": "Свернуть окно вопросов",
  "chat.elicitation.planApproval.approve": "Одобрить",
  "chat.elicitation.planApproval.approveDescription":
    "Выйти из режима планирования и начать реализацию.",
  "chat.askQuestion.asking": "Задаю вопросы",
  "chat.askQuestion.asked": "Вопросы заданы",
  "chat.askQuestion.questionsCount": "Вопросов: {count}",
  "chat.askQuestion.noAnswerProvided": "Ответ не дан",
  "chat.askQuestion.autoContinued": "Ответа нет; продолжено автоматически",
  "chat.permission.allowOnce.description": "Разрешить только сейчас",
  "chat.permission.allowAlways.description.command":
    "Больше не спрашивать для этой команды",
  "chat.permission.allowAlways.description.file":
    "Больше не спрашивать для этой операции с файлом",
  "chat.permission.allowAlways.description.generic":
    "Больше не спрашивать для этого запроса разрешения",
  "chat.permission.denyOnce.description": "Отклонить сейчас",
  "chat.permission.denyAlways.description.command":
    "Всегда отклонять эту команду в будущем",
  "chat.permission.denyAlways.description.file":
    "Всегда отклонять эту операцию с файлом в будущем",
  "chat.permission.denyAlways.description.generic":
    "Всегда отклонять этот запрос разрешения в будущем",
  "chat.permission.fileChange.add": "Создать",
  "chat.permission.fileChange.update": "Изменить",
  "chat.permission.fileChange.addMany": "Будет создано файлов: {count}",
  "chat.permission.fileChange.updateMany": "Будет изменено файлов: {count}",
  "chat.permission.fileChange.mixedMany": "Изменить файлов: {count}",
  "chat.permission.switchMode.placeholder": "План реализации",
  "chat.cuaReadiness.toolsNotLoaded":
    "Quin Computer Use ещё готовится — его инструменты пока не загружены (загружено: {count}). Выдайте разрешения ниже; инструменты появятся, когда помощник будет готов.",
  "chat.cuaReadiness.toolsPreparing":
    "Quin Computer Use ещё готовится — его инструменты пока не загружены. Выдайте разрешения ниже; инструменты появятся, когда помощник будет готов.",
  "chat.toolCall.cua.requestAccess": "Проверить доступ Computer Use",
  "chat.toolCall.cua.appName": "Computer Use",
  "chat.toolCall.cua.group.completedLabel": "Computer Use",
  "chat.toolCall.cua.group.event.one": "Событий: {count}",
  "chat.toolCall.cua.group.event.other": "Событий: {count}",
  "chat.toolCall.cua.group.message.one": "Сообщений: {count}",
  "chat.toolCall.cua.group.message.other": "Сообщений: {count}",
  "chat.toolCall.cua.listApps": "Список запущенных приложений",
  "chat.toolCall.cua.getAppState": "Чтение интерфейса приложения",
  "chat.toolCall.cua.listWindows": "Список окон приложения",
  "chat.toolCall.cua.listWindowsCount": "Окон: {count}",
  "chat.toolCall.cua.screenshot": "Снимок всего экрана",
  "chat.toolCall.cua.zoom": "Увеличение области экрана",
  "chat.toolCall.cua.openApplication": "Открытие приложения",
  "chat.toolCall.cua.openNamedApplication": "Открыть {app}",
  "chat.toolCall.cua.readNamedApp": "Чтение интерфейса {app}",
  "chat.toolCall.cua.listNamedWindows": "Список окон {app}",
  "chat.toolCall.cua.openTarget": "Открыть папку «{target}»",
  "chat.toolCall.cua.leftClick": "Нажатие",
  "chat.toolCall.cua.elementTarget": "Элемент #{index}",
  "chat.toolCall.cua.clickElement": "Нажать элемент #{index}",
  "chat.toolCall.cua.clickElementFailed": "Не удалось нажать элемент #{index}",
  "chat.toolCall.cua.clickTarget": "Нажать {target}",
  "chat.toolCall.cua.clickTargetFailed": "Не удалось нажать {target}",
  "chat.toolCall.cua.doubleClick": "Двойной щелчок",
  "chat.toolCall.cua.tripleClick": "Тройной щелчок",
  "chat.toolCall.cua.rightClick": "Правый щелчок",
  "chat.toolCall.cua.middleClick": "Средний щелчок",
  "chat.toolCall.cua.scroll": "Прокрутка",
  "chat.toolCall.cua.drag": "Перетаскивание",
  "chat.toolCall.cua.mouseMove": "Перемещение указателя",
  "chat.toolCall.cua.type": "Ввод текста",
  "chat.toolCall.cua.typeText": "Ввести «{text}»",
  "chat.toolCall.cua.details.action": "Действие",
  "chat.toolCall.cua.details.result": "Результат",
  "chat.toolCall.cua.details.state": "Возвращённое состояние интерфейса",
  "chat.toolCall.cua.details.raw": "Исходные данные",
  "chat.toolCall.cua.details.rawInput": "Исходный ввод",
  "chat.toolCall.cua.details.rawOutput": "Исходный вывод",
  "chat.toolCall.cua.details.app": "Приложение",
  "chat.toolCall.cua.details.operation": "Операция",
  "chat.toolCall.cua.details.value": "Значение",
  "chat.toolCall.cua.details.target": "Цель",
  "chat.toolCall.cua.details.window": "Окно",
  "chat.toolCall.cua.details.focus": "Фокус",
  "chat.toolCall.cua.details.stateId": "ID состояния",
  "chat.toolCall.cua.details.changes": "Изменения интерфейса",
  "chat.toolCall.cua.details.elementTarget": "Элемент интерфейса #{index}",
  "chat.toolCall.cua.details.coordinateTarget": "Координаты {x}, {y}",
  "chat.toolCall.cua.details.changeCounts":
    "Добавлено: {added}, удалено: {removed}",
  "chat.toolCall.cua.details.completed": "Действие выполнено",
  "chat.toolCall.cua.details.failed": "Ошибка действия",
  "chat.toolCall.cua.details.typed": "Введено символов: {count}",
  "chat.toolCall.cua.details.keyPressed": "Сочетание клавиш отправлено",
  "chat.toolCall.cua.details.opened": "Цель открыта",
  "chat.toolCall.cua.details.observed": "Интерфейс приложения прочитан",
  "chat.toolCall.cua.details.appsFound":
    "Найдено запущенных приложений: {count}",
  "chat.toolCall.cua.details.noApps": "Запущенные приложения не найдены",
  "chat.toolCall.cua.details.windowsFound": "Найдено окон: {count}",
  "chat.toolCall.cua.details.noWindows": "Окна не найдены",
  "chat.toolCall.cua.details.appList": "Список приложений",
  "chat.toolCall.cua.details.windowList": "Список окон",
  "chat.toolCall.cua.details.active": "Активно",
  "chat.toolCall.cua.details.mainWindow": "Главное окно",
  "chat.toolCall.cua.details.focused": "В фокусе",
  "chat.toolCall.cua.details.untitledWindow": "Окно без названия",
  "chat.toolCall.cua.details.accessReady": "Computer Use готов",
  "chat.toolCall.cua.details.accessIncomplete":
    "Разрешения Computer Use выданы не полностью",
  "chat.toolCall.cua.details.permissions": "Статус разрешений",
  "chat.toolCall.cua.details.environment": "Среда",
  "chat.toolCall.cua.details.accessibility": "Универсальный доступ",
  "chat.toolCall.cua.details.screenRecording": "Запись экрана",
  "chat.toolCall.cua.details.automation": "Автоматизация",
  "chat.toolCall.cua.details.inputPermission": "Управление вводом",
  "chat.toolCall.cua.details.granted": "Выдано",
  "chat.toolCall.cua.details.denied": "Не выдано",
  "chat.toolCall.cua.details.unknown": "Неизвестно",
  "chat.toolCall.cua.details.platform": "Платформа",
  "chat.toolCall.cua.details.backend": "Подключение",
  "chat.toolCall.cua.details.permissionOwner": "Владелец разрешения",
  "chat.toolCall.cua.details.elementStale": "Элемент устарел",
  "chat.toolCall.cua.details.failureReason": "Причина ошибки",
  "chat.toolCall.cua.details.elementStaleReason":
    "Интерфейс изменился, и исходный элемент больше недоступен.",
  "chat.toolCall.cua.details.suggestedAction": "Рекомендуемое действие",
  "chat.toolCall.cua.details.elementStaleAction":
    "Снова прочитайте интерфейс приложения, затем выберите цель из нового состояния.",
  "chat.toolCall.cua.details.duration": "Время ожидания",
  "chat.toolCall.cua.details.waited": "Ожидание: {duration} с",
  "chat.toolCall.cua.details.screenshotCaptured": "Экран снят",
  "chat.toolCall.cua.details.screenshot": "Скриншот",
  "chat.toolCall.cua.details.screenshotUnavailable":
    "Данные скриншота недоступны",
  "chat.toolCall.cua.details.openScreenshot": "Открыть превью скриншота",
  "chat.toolCall.cua.details.scope": "Область",
  "chat.toolCall.cua.details.fullScreen": "Весь экран",
  "chat.toolCall.cua.details.dimensions": "Размеры",
  "chat.toolCall.cua.details.format": "Формат",
  "chat.toolCall.cua.details.zoomed": "Область экрана увеличена",
  "chat.toolCall.cua.details.zoomPreview": "Превью увеличения",
  "chat.toolCall.cua.details.zoomUnavailable":
    "Данные увеличенного изображения недоступны",
  "chat.toolCall.cua.details.region": "Исходная область",
  "chat.toolCall.cua.details.bounds": "Обработка границ",
  "chat.toolCall.cua.details.clamped": "Ограничено границами экрана",
  "chat.toolCall.cua.setValue": "Заполнить значение",
  "chat.toolCall.cua.selectText": "Выделить текст",
  "chat.toolCall.cua.key": "Нажатие клавиши",
  "chat.toolCall.cua.holdKey": "Удержание клавиши",
  "chat.toolCall.cua.pressKey": "Нажать {key}",
  "chat.toolCall.cua.pressKeyAction": "Нажать",
  "chat.toolCall.cua.performAction": "Действие в интерфейсе",
  "chat.toolCall.cua.wait": "Ожидание интерфейса",
  "chat.toolCall.cua.waitDuration": "Ждать {duration} с",
  "chat.toolCall.cua.seconds": "{duration} с",
  "chat.toolCall.cua.readClipboard": "Чтение буфера обмена",
  "chat.toolCall.cua.writeClipboard": "Запись в буфер обмена",
  "chat.toolCall.cua.stop": "Остановить управление компьютером",
  "chat.toolCall.cua.default": "Использование Computer Use",
  "chat.highspeed.label": "Highspeed",
  "chat.highspeed.expiresAt": "Карта Highspeed истекает {time}",
  "chat.highspeed.modelLocked": "Пока активен Highspeed, модель заблокирована",
  "chat.highspeed.originalModel": "Исходная модель: {model}",
  "chat.highspeed.remainingTime": "Осталось времени: {time}",
  "chat.highspeed.generatedBy": "Сгенерировано с Highspeed",
  "chat.highspeed.shareAction": "Поделиться",
  "chat.highspeed.viewAction": "Открыть",
  "chat.highspeed.share": "Поделиться этим ускоренным запуском",
  "chat.highspeed.shareFailed":
    "Не удалось поделиться. Повторите попытку позже.",
  "chat.highspeed.savedDuration": "Сэкономлено около {duration}",
  "chat.highspeed.statusTag": "HighSpeed",
  "chat.highspeed.cardExpiredFallback":
    "Срок действия карты Highspeed истёк. Оставшаяся часть хода продолжится на исходной модели.",
  "chat.highspeed.requestFailedFallback":
    "Highspeed временно недоступен. Оставшаяся часть хода продолжится на исходной модели.",
  "chat.previewCards.openDefaultApp": "Открыть в приложении по умолчанию",
  "chat.previewCards.openCard": "Открыть {title}",
  "chat.row.unreadable":
    "Это сообщение создано более новой версией Quin Work и не может быть показано здесь.",
  "chat.composerEdit.editingUserQuery": "Редактирование последнего сообщения",
  "chat.composerEdit.editingQueueItem": "Редактирование сообщения в очереди",
  "chat.composerEdit.invalid.notLatest":
    "Это сообщение больше не последнее. При отправке будет создано новое сообщение.",
  "chat.composerEdit.invalid.queueItemRemoved":
    "Сообщения больше нет в очереди. При отправке будет создано новое сообщение.",
  "chat.composerEdit.invalid.editLockLost":
    "Редактирование снято с другого устройства. При отправке будет создано новое сообщение.",
  "chat.composerEdit.inComposerHint": "Редактируется ниже",
  "chat.composerEdit.busy":
    "Дождитесь завершения текущей отправки или загрузки, прежде чем редактировать.",
  "chat.composerEdit.switchTitle": "Отменить текущие правки?",
  "chat.composerEdit.switchDescription":
    "При переходе к другому сообщению текущие правки будут потеряны.",
  "chat.composerEdit.switchConfirm": "Отменить и перейти",
  "chat.composerEdit.lockFailed.reserved":
    "Это сообщение отправляется, его нельзя изменить.",
  "chat.composerEdit.lockFailed.locked":
    "Это сообщение редактируется в другом окне или на другом устройстве.",
  "chat.composerEdit.lockFailed.generic":
    "Не удалось изменить сообщение. Попробуйте ещё раз.",
  "chat.composerEdit.saveFailed":
    "Не удалось сохранить правки. Попробуйте ещё раз.",
  "chat.composerEdit.applyQueue.title": "Применить к сообщениям в очереди?",
  "chat.composerEdit.applyQueue.modelAndMode":
    "Вы изменили разрешения на {mode} и модель на {model}. Применить это ко всем сообщениям в очереди?",
  "chat.composerEdit.applyQueue.model":
    "Вы изменили модель на {model}. Применить это ко всем сообщениям в очереди?",
  "chat.composerEdit.applyQueue.mode":
    "Вы изменили разрешения на {mode}. Применить это ко всем сообщениям в очереди?",
  "chat.composerEdit.applyQueue.confirm": "Применить к очереди",
  "chat.composerEdit.applyQueue.cancel": "Только это сообщение",
  "chat.composerEdit.applyQueue.failed":
    "Не удалось применить к сообщениям в очереди",
  "chat.composerEdit.kindMismatch.goal":
    "Сообщение-цель должно начинаться с /goal.",
  "chat.composerEdit.kindMismatch.text":
    "Обычное сообщение нельзя превратить в команду /goal.",
  "chat.queue.editLockedByOther":
    "Редактируется в другом окне или на другом устройстве",
  "chat.queue.releaseEdit": "Снять",
  "settings.modelProvider.connectionMode.switchToStartPlan":
    "Перейти на Start Plan",
  "settings.selfHostedEntitlement.title": "Собственный экземпляр",
  "settings.selfHostedEntitlement.connect.label": "Подключить экземпляр",
  "settings.selfHostedEntitlement.connect.description":
    "Войдите в свой экземпляр в браузере: адрес и учётные данные подставятся сюда автоматически после возврата. Копировать token вручную не нужно.",
  "settings.selfHostedEntitlement.connect.action": "Подключить",
  "settings.selfHostedEntitlement.connect.waiting":
    "Браузер открыт — завершите вход в нём.",
  "settings.selfHostedEntitlement.connect.success":
    "Подключено: учётные данные экземпляра сохранены.",
  "settings.selfHostedEntitlement.connect.needsBaseUrl":
    "Сначала укажите адрес собственного экземпляра, затем подключитесь.",
  "settings.selfHostedEntitlement.connect.failed":
    "Не удалось подключиться: {reason}",
  "settings.selfHostedEntitlement.baseUrl.label": "URL собственного экземпляра",
  "settings.selfHostedEntitlement.baseUrl.description":
    "Управление командой и вход в собственный экземпляр используют этот адрес. Оставьте поле пустым, если собственный экземпляр не подключён.",
  "settings.selfHostedEntitlement.token.label": "Token доступа",
  "settings.selfHostedEntitlement.token.description":
    "Необязательно для развёртываний на loopback; в остальных случаях используйте token, выданный вашим экземпляром.",
  "settings.selfHostedEntitlement.status.label": "Текущее состояние",
  "settings.selfHostedEntitlement.unconfigured":
    "Собственный экземпляр не подключён: укажите URL и сохраните, чтобы раздел «Команды» мог его прочитать.",
  "settings.selfHostedEntitlement.configured":
    "Экземпляр подключён, учётные данные сохранены.",
  "settings.selfHostedEntitlement.save": "Сохранить",
  "settings.computerUse.grants.title": "Разрешённые приложения",
  "settings.computerUse.grants.hint":
    "Этими приложениями может управлять Computer Use (щелчки, ввод текста). Отзыв разрешения действует со следующего действия — перезапуск не нужен.",
  "settings.computerUse.grants.empty":
    "Пока ни одно приложение не разрешено. Действия записи (щелчок/ввод) отклоняются; действия только для чтения (снимок экрана, список окон) продолжают работать.",
  "settings.computerUse.grants.count": "{count}",
  "settings.computerUse.grants.revoke": "Отозвать",
  "settings.computerUse.sandboxBlocksWrites":
    "Текущий уровень sandbox включает режим **только для чтения**: действия записи Computer Use (щелчки, ввод текста) отклоняются полностью, даже для разрешённых приложений. Уровень — жёсткая граница на уровне сеанса, таблица разрешений её не переопределяет.",
  "settings.computerUse.sandboxBlocksProcess":
    "Текущий уровень sandbox — **строгий** (включает запрет процессов): запуск новых приложений отклоняется полностью.",
  "settings.computerUse.disabledToast":
    "Computer Use отключён. Для существующих диалогов изменения вступят в силу после перезапуска Quin.",
  "settings.modelProvider.connectionUnavailableNotice":
    "Текущий план недоступен.",
  "settings.modelProvider.switchConnection": "Переключиться на «{connection}»",
  "settings.modelProvider.connectionSuggestionStale":
    "Доступность планов изменилась. Выберите подключение в настройках модели.",
  "settings.modelProvider.connectionSwitchFailed":
    "Не удалось сменить план. Исходное подключение не изменено. Повторите попытку.",
  "settings.modelProvider.connectionUnavailable":
    "Выбранное подключение недоступно. Выберите другое.",
  "settings.modelProvider.navigationUnavailable":
    "Запрошенный провайдер недоступен. Выберите другого.",
  "settings.browser.open.section": "Открытие файлов",
  "settings.browser.htmlClickOpensBrowser":
    "Открывать HTML-файлы во встроенном браузере по щелчку",
  "settings.browser.htmlClickOpensBrowserDescription":
    "Если включено, щелчок по локальному файлу .html в дереве файлов открывает его во встроенном браузере. Если выключено, открывается предпросмотр исходного кода. Пункт «Открыть» в контекстном меню всегда открывает предпросмотр исходного кода.",
  "settings.browser.htmlClickOpensBrowserSaveError":
    "Не удалось сохранить настройку. Повторите попытку.",
  "settings.resourceGroup.item.one": "Элементов: {count}",
  "settings.resourceGroup.item.other": "Элементов: {count}",
  "settings.create.action": "Создать",
  "settings.resourceActions.import": "Импорт",
  "settings.resourceActions.export": "Экспорт",
  "settings.resourceActions.more": "Другие действия",
  "settings.onboarding": "Знакомство",
  "settings.onboardingDescription":
    "Заново выбрать роль, режим интерфейса и предпочтения. Для импорта данных используйте настройки миграции.",
  "settings.onboardingOpen": "Открыть мастер",
  "settings.subagents.modelLoadFailed": "Не удалось загрузить список моделей.",
  "settings.voice.microphone": "Микрофон",
  "settings.voice.microphoneHint": "Используется для диктовки голосового ввода",
  "settings.voice.microphoneDefault": "Системный по умолчанию",
  "settings.voice.dictation.title": "Диктовка",
  "settings.voice.dictation.hold": "Удерживать для диктовки",
  "settings.voice.dictation.holdHint":
    "Удерживайте в приложении, чтобы надиктовать текст в поле ввода",
  "settings.voice.dictation.toggle": "Переключение диктовки",
  "settings.voice.dictation.toggleHint":
    "Нажмите один раз, чтобы начать диктовку, и ещё раз, чтобы остановить",
  "settings.voice.dictation.unset": "Не задано",
  "settings.voice.dictation.recording": "Нажмите сочетание клавиш…",
  "settings.voice.local.title": "Локальная расшифровка",
  "settings.voice.local.remoteProvider": "Удалённый провайдер",
  "settings.voice.local.remotePreset.deepseek": "DeepSeek ASR",
  "settings.voice.local.remotePreset.siliconflow": "SiliconFlow (SenseVoice)",
  "settings.voice.local.remotePreset.groq": "Groq (Whisper Turbo)",
  "settings.voice.local.remotePreset.openai": "OpenAI Transcribe",
  "settings.voice.local.remotePreset.custom": "Совместимый с OpenAI / свой сервер",
  "settings.voice.local.remoteTest": "Проверить соединение",
  "settings.voice.local.remoteSave": "Сохранить и применить",
  "settings.voice.local.remoteSaved": "Сохранено",
  "settings.voice.local.remoteModelCustom": "Другой…",
  "settings.voice.local.remoteBaseUrlRequired": "Введите адрес API",
  "settings.voice.local.remoteTestUnavailable":
    "Проверка соединения недоступна на этой платформе",
  "settings.voice.local.remoteProtocol": "Протокол",
  "settings.voice.local.remoteProtocolOpenai": "Совместимый с OpenAI",
  "settings.voice.local.remoteProtocolDeepseek": "DeepSeek",
  "settings.voice.local.remoteBaseUrl": "Адрес API",
  "settings.voice.local.remoteBaseUrlHint":
    "Можно указать источник, …/v1 или полный эндпоинт. OpenAI-совместимый — /audio/transcriptions, DeepSeek — /v1/tools/asr.",
  "settings.voice.local.remoteApiKey": "API-ключ",
  "settings.voice.local.remoteApiKeyHint":
    "Хранится в зашифрованных учётных данных устройства, не в файле настроек.",
  "settings.voice.local.remoteApiKeySaved": "Сохранён (введите новое значение для замены)",
  "settings.voice.local.remoteModel": "Модель",
  "settings.voice.local.remoteModelHint":
    "Например whisper-1, FunAudioLLM/SenseVoiceSmall; пусто — решит сервер.",
  "settings.voice.local.remoteDirectDescription":
    "Удалённый ASR обращается напрямую к указанному эндпоинту: запись загружается туда, таймаут около {timeout} с, результат вставляется в поле ввода.",
  "settings.voice.local.recommendation":
    "Для повседневных встреч на китайском, английском, японском, корейском и кантонском выбирайте SenseVoice (полная пунктуация, самый быстрый). Для редких языков — русского, немецкого, французского — переключитесь на Whisper.",
  "settings.voice.local.remoteProviderHint":
    "Показывает только провайдеров с настроенным API-эндпоинтом. Удалённая расшифровка отправляется на их OpenAI-совместимый /audio/transcriptions.",
  "settings.voice.local.tab.local": "Локальное распознавание",
  "settings.voice.local.tab.remote": "Удалённый ASR",
  "settings.voice.local.whisperBaseDescription":
    "99 языков · лёгкий и быстрый · для маломощных устройств",
  "settings.voice.local.remoteDescription":
    "Удалённый ASR использует провайдера расшифровки, настроенного в разделе «Модели»: запись загружается этому провайдеру, а результат вставляется в поле ввода.",
  "settings.voice.local.sensevoiceDescription":
    "Лучше всего для китайского, английского, японского, корейского и кантонского · полная пунктуация · очень быстро",
  "settings.voice.local.whisperDescription":
    "99 языков · выше точность · больше размер",
  "settings.voice.local.inUse": "Используется",
  "settings.voice.local.use": "Использовать",
  "settings.voice.local.description":
    "Аудио обрабатывается только на этом устройстве и не покидает его. При первом использовании скачиваются движок и модель (около 200–300 МБ). Если локальное распознавание не удалось, Quin переключается на провайдера расшифровки и показывает причину.",
  "settings.voice.local.enabled": "Включить локальную расшифровку",
  "settings.voice.local.model": "Модель распознавания",
  "settings.voice.local.ready": "Готово · {size}",
  "settings.voice.local.download": "Скачать и включить",
  "settings.voice.local.remove": "Удалить (освободит {size})",
  "settings.voice.local.enginePath": "Папка движка (пусто — по умолчанию)",
  "settings.voice.title": "Голос",

  "settings.meeting.title": "Помощник встреч",
  "settings.meeting.detectEnabled": "Сообщать при обнаружении приложения встреч",
  "settings.meeting.detectEnabledHint": "Обнаружение только читает состояние использования микрофона системой; звук не записывается до нажатия «Начать запись».",
  "settings.meeting.cooldown": "Пауза уведомлений",
  "settings.meeting.cooldownHint": "Повторное уведомление о том же приложении не показывается в течение паузы.",
  "settings.meeting.cooldownOption": "{minutes} мин",
  "settings.meeting.systemAudio": "Записывать системный звук",
  "settings.meeting.systemAudioHint": "Также записывает удалённых участников; без разрешения на системный звук — только микрофон.",
  "settings.meeting.retention": "Хранение истории",
  "settings.meeting.retentionHint": "Завершённые встречи удаляются по истечении срока (включая субтитры и конспект).",
  "settings.meeting.retentionForever": "Хранить вечно",
  "settings.meeting.retentionDays": "{days} дн.",
  "settings.meeting.extraAppsHint": "Необязательно: имена процессов через запятую для ПО встреч, которого нет в списке.",
  "settings.meeting.apps": "Обнаруживаемые приложения встреч",
  "settings.meeting.appsHint": "При использовании микрофона выбранным приложением вы получите уведомление; только уведомление, без авто-записи.",
  "settings.meeting.extraAppsAdvanced": "Свои приложения (для опытных)",
  "settings.meeting.engine": "Локальный речевой движок",

  "settings.meeting.engineHint": "Субтитры в реальном времени следуют настройкам: при включённой локальной транскрипции нужен локальный движок; при выключенной используется провайдер модели с возможностью «Распознавание речи (ASR)». Без готовности запись возможна, но субтитры не создаются.",
  "settings.meeting.engineRecheck": "Проверить движок снова",

  "settings.meeting.engineStatus.ready": "Готов",
  "settings.meeting.engineStatus.missing": "Не готов",
  "settings.meeting.engineStatus.checking": "Проверка",  "settings.meeting.appsAll": "Все приложения",
  "settings.meeting.appsSelected": "Выбрано: {count}",
  "settings.meeting.appsNone": "Ничего не выбрано",
  "settings.meeting.appsSelectAll": "Выбрать все",
  "settings.meeting.appsClear": "Очистить",  "settings.meeting.engineChecking": "Проверка состояния движка…",
  "settings.meeting.engineReady": "Готов: на встречах создаются субтитры в реальном времени.",
  "settings.meeting.engineMissing": "Не готово: запись возможна, но без субтитров. Включите локальную транскрипцию в «Голос» или отметьте «Распознавание речи (ASR)» для модели в «Модели».",
  "settings.meeting.privacy": "Конфиденциальность: звук обрабатывается локально и не сохраняется; записи встреч остаются в локальной базе.",
  "settings.meeting.micDevice": "Микрофон для встреч",
  "settings.meeting.micDeviceHint": "Микрофон для записи встреч; оставьте пустым, чтобы следовать настройкам голосового ввода или системному умолчанию",
  "settings.meeting.language": "Язык распознавания",
  "settings.meeting.languageHint": "Локальное распознавание определяет язык автоматически; удалённый ASR использует эту подсказку",
  "settings.meeting.languageAuto": "Авто",
  "settings.meeting.languageOption.zh": "Китайский",
  "settings.meeting.languageOption.en": "Английский",
  "settings.meeting.languageOption.ja": "Японский",
  "settings.meeting.languageOption.ko": "Корейский",
  "settings.meeting.languageOption.yue": "Кантонский",
  "settings.meeting.speakerGuess": "Угадывать имена говорящих с помощью ИИ",
  "settings.meeting.speakerGuessHint": "После окончания встречи текущая основная модель угадывает имена по самопрезентациям, обращениям и другим подсказкам (отправляется только текст транскрипции; можно отключить в любой момент)",
  "settings.meeting.speakerDisplay": "Отображение говорящих",
  "settings.meeting.speakerDisplayHint": "Как говорящие отображаются в субтитрах",
  "settings.meeting.speakerModel": "Модель распознавания говорящих",
  "settings.meeting.speakerModelMissing": "Модель распознавания говорящих (CAM++) не загружена, поэтому кластеризация говорящих недоступна. Нажмите кнопку справа, чтобы загрузить её, или заново скачайте движок в разделе «Голос › Локальная транскрипция».",
  "settings.meeting.speakerModelDownload": "Скачать модель говорящих",
  "settings.meeting.speakerModelDownloading": "Загрузка…",
  "settings.meeting.speakerModelFailed": "Ошибка загрузки: {error}",
  "settings.meeting.speakerDisplay.name": "Имя",
  "settings.meeting.speakerDisplay.nameNumber": "Имя (Говорящий N)",
  "settings.meeting.speakerDisplay.number": "Только номер",
  "settings.meeting.echoDedupe": "Подавление эха",
  "settings.meeting.echoDedupeHint": "При воспроизведении через динамики микрофон снова ловит удалённый звук; дублирующиеся локальные субтитры отбрасываются",
  "settings.meeting.autoEnd": "Автозавершение при отбое",
  "settings.meeting.autoEndHint": "Автоматически завершает запись через 30 секунд после того, как приложение встречи завершило звонок (можно отменить)",
  "settings.meeting.incrementalSummary": "Живой инкрементальный протокол",
  "settings.meeting.incrementalSummaryHint": "Во время записи раз в минуту обновляет протокол новым транскриптом (вызывает модель несколько раз)",
  "settings.meeting.platformNote": "В Windows приложения встреч определяются точно по использованию микрофона; в macOS/Linux первая версия сообщает по процессам известных приложений встреч.",  "settings.mobile.title": "Мобильные устройства",
  "settings.title": "Настройки",
  "settings.breadcrumbLabel": "Путь настроек",
  "settings.subtitle":
    "Выбирайте разделы слева и изменяйте параметры на панели справа.",
  "settings.navLabel": "Разделы",
  "settings.sidebar.group.basics": "Основное",
  "settings.sidebar.group.agentCapabilities": "Возможности агента",
  "settings.sidebar.group.dataAndStats": "Данные и статистика",
  "settings.nav.generalDescription": "Язык и работа текущего окна",
  "settings.nav.appearanceDescription":
    "Тема, размер шрифта интерфейса и отображение кода",
  "settings.themeCardTitle": "Тема",
  "settings.themeCardDescription": "Светлая, тёмная или как в системе",
  "settings.interfaceMode": "Режим интерфейса",
  "settings.interfaceMode.office": "Офисный режим",
  "settings.interfaceMode.coding": "Режим разработки",
  "settings.interfaceMode.description":
    "Офисный режим показывает сводки и результаты. Режим разработки показывает команды, вывод и изменения кода.",
  "settings.themeMode": "Тема приложения",
  "settings.themeModeDescription":
    "Выберите светлую, тёмную или системную тему.",
  "settings.themeMode.light": "Светлая",
  "settings.themeMode.dark": "Тёмная",
  "settings.themeMode.zai-light": "Светлая",
  "settings.themeMode.zai-dark": "Тёмная",
  "settings.themeMode.system": "Системная",
  "settings.appearanceTitle": "Внешний вид",
  "settings.agentBehavior.title": "Поведение и инструменты",
  "settings.shortcuts.title": "Сочетания клавиш",
  "settings.shortcuts.searchPlaceholder": "Поиск сочетаний",
  "settings.shortcuts.keySearchAria": "Поиск по сочетанию клавиш",
  "settings.shortcuts.keySearchPlaceholder":
    "Нажмите сочетание клавиш для поиска…",
  "settings.shortcuts.keySearchClearAria": "Очистить поиск по клавишам",
  "settings.shortcuts.keySearchEmpty": "Нет команд, привязанных к {keys}",
  "settings.shortcuts.searchEmpty": "Подходящих команд нет",
  "settings.shortcuts.resetAll": "Сбросить все по умолчанию",
  "settings.shortcuts.resetAllConfirmTitle":
    "Сбросить все сочетания клавиш по умолчанию?",
  "settings.shortcuts.resetAllConfirmDescription":
    "Все пользовательские назначения будут удалены, для каждой команды восстановится сочетание по умолчанию.",
  "settings.shortcuts.columnHeaderCommand": "Команда",
  "settings.shortcuts.columnHeaderBinding": "Сочетание",
  "settings.shortcuts.columnHeaderActions": "Действия",
  "settings.shortcuts.columnHeaderScope": "Область",
  "settings.shortcuts.notSet": "Не назначено",
  "settings.shortcuts.desktopOnly": "Только в приложении",
  "settings.shortcuts.scopeComposer": "Поле ввода",
  "settings.shortcuts.scopeGlobal": "Глобально",
  "settings.shortcuts.recording": "Нажмите новое сочетание…",
  "settings.shortcuts.recordingHint":
    "Esc — отмена · Backspace — сброс · при конфликте нажмите другое сочетание",
  "settings.shortcuts.conflictReserved":
    "Это сочетание зарезервировано системой",
  "settings.shortcuts.conflictOccupied":
    "Уже используется командой «{command}»",
  "settings.shortcuts.clearConflict":
    "Клавиша по умолчанию уже используется командой «{command}»; восстановление вызовет конфликт. Сначала измените ту команду",
  "settings.shortcuts.stealConfirm":
    "Всё равно назначить (текущая команда его потеряет)",
  "settings.shortcuts.invalidNoModifier":
    "Нужна хотя бы одна клавиша-модификатор (Ctrl / Cmd / Alt)",
  "settings.shortcuts.invalidKey": "Клавиша не поддерживается",
  "settings.shortcuts.rebindAria": "Переназначить сочетание для «{command}»",
  "settings.shortcuts.addAria": "Добавить сочетание для «{command}»",
  "settings.shortcuts.removeBindingAria":
    "Удалить это сочетание для «{command}»",
  "settings.shortcuts.duplicateBinding": "Уже назначено этой команде",
  "settings.shortcuts.clearAria": "Очистить сочетание для «{command}»",
  "settings.shortcuts.command.newTask": "Новая задача",
  "settings.shortcuts.command.composerSend": "Отправить сообщение",
  "settings.shortcuts.command.composerInsertNewline":
    "Новая строка в поле ввода",
  "settings.shortcuts.command.openWorkspace": "Открыть рабочее пространство",
  "settings.shortcuts.command.closeActiveContext": "Закрыть текущий контекст",
  "settings.shortcuts.command.toggleSidebar": "Показать/скрыть боковую панель",
  "settings.shortcuts.command.switchTheme": "Переключить светлую/тёмную тему",
  "settings.shortcuts.command.toggleSidePane":
    "Показать/скрыть боковую панель справа",
  "settings.shortcuts.command.toggleSidePaneFullView":
    "Переключить полноэкранный вид боковой панели",
  "settings.shortcuts.command.toggleTerminal": "Показать/скрыть терминал",
  "settings.shortcuts.command.previousConversation": "Предыдущая задача",
  "settings.shortcuts.command.nextConversation": "Следующая задача",
  "settings.shortcuts.command.toggleInterfaceMode":
    "Переключить режим разработки/офисный",
  "settings.shortcuts.command.openOnboarding":
    "Показать/скрыть мастер знакомства",
  "settings.shortcuts.command.openLauncher": "Показать / удерживать для диктовки",
  "settings.shortcuts.command.voiceDictationToggle": "Переключение диктовки",
  "settings.shortcuts.command.navigateBack": "Назад",
  "settings.shortcuts.command.navigateForward": "Вперёд",
  "settings.shortcuts.command.openModelMenu": "Открыть меню моделей",
  "settings.shortcuts.command.cycleSessionMode": "Сменить режим сеанса",
  "settings.shortcuts.command.cycleThoughtLevel": "Сменить уровень рассуждения",
  "settings.shortcuts.command.findInTask": "Поиск в задаче",
  "settings.shortcuts.command.openCommandCenter": "Открыть центр команд",
  "settings.shortcuts.command.openSettings": "Открыть настройки",
  "settings.shortcuts.command.zoomIn": "Увеличить",
  "settings.shortcuts.command.zoomOut": "Уменьшить",
  "settings.shortcuts.command.resetZoom": "Сбросить масштаб",
  "settings.shortcuts.command.toggleFullScreen":
    "Переключить полноэкранный режим",
  "settings.appearance.interfaceTitle": "Интерфейс",
  "settings.appearance.interfaceDescription":
    "Выберите тему приложения и размер текста интерфейса.",
  "settings.appearance.codeTitle": "Настройки кода",
  "settings.appearance.codeDescription":
    "Темы кода, размер шрифта и параметры отображения настраиваются отдельно от шрифта интерфейса.",
  "settings.uiFontSize": "Размер шрифта интерфейса",
  "settings.uiFontSizeDescription":
    "Меняет размер текста интерфейса без изменения значков и размеров макета.",
  "settings.systemTitle": "Общие",
  "settings.remoteDevicesTitle": "Удалённые устройства",
  "settings.systemDescription": "Эти параметры влияют на работу текущего окна.",
  "settings.desktopPet.title": "Питомец на рабочем столе",
  "settings.desktopPet.description":
    "Держите маскота на рабочем столе, чтобы видеть прогресс задач и ожидающие подтверждения.",
  "settings.desktopPet.show": "Показывать питомца на рабочем столе",
  "settings.desktopPet.showDescription":
    "Выключите, чтобы скрыть окно питомца и всплывающее окно задач. Включить снова можно здесь в любой момент.",
  "settings.desktopPet.unavailable":
    "Питомец на рабочем столе недоступен в этом сеансе. Перезапустите приложение, чтобы повторить попытку.",
  "settings.desktopPet.size": "Размер",
  "settings.desktopPet.sizeDescription":
    "Меняет размер только плавающего питомца; dynamic island не затрагивается.",
  "settings.desktopPet.sizeValue": "{value}%",
  "settings.desktopPet.walkEnabled": "Разрешить питомцу гулять",
  "settings.desktopPet.walkEnabledDescription":
    "Если выключено, питомец остаётся на месте и больше не перемещается сам.",
  "settings.locale": "Язык",
  "settings.localeDescription": "Выберите язык интерфейса приложения.",
  "settings.terminalProfile": "Наследовать профиль системного терминала",
  "settings.terminalProfileDescription":
    "При запуске встроенного терминала по возможности наследовать окружение login shell, прокси, переменные Kubernetes и шрифт локального терминала.",
  "settings.terminalFontFamily": "Шрифт терминала",
  "settings.terminalFontFamilyDescription":
    "Оставьте пустым, чтобы определить настройки системного терминала автоматически; укажите значение, чтобы переопределить шрифт терминала Quin.",
  "settings.terminalFontFamilyPlaceholder":
    "Пусто — наследовать, например MesloLGS NF, monospace",
  "settings.integratedTerminalShell": "Shell встроенного терминала",
  "settings.integratedTerminalShellDescription":
    "Используется в новых сеансах и сеансах, восстановленных после перезапуска. Активные сеансы сохраняют текущий shell. В Windows Bash использует этот shell; «Авто» пробует Git Bash, затем cmd.exe.",
  "settings.integratedTerminalShell.auto": "Авто",
  "settings.toolSearch": "Поиск инструментов",
  "settings.toolSearchDescription":
    "«Авто» выбирает нативный или локальный поиск для модели. «Локальный» загружает инструменты по запросу. «Выкл.» отправляет весь каталог инструментов. Применяется к новым сеансам и сеансам, восстановленным после перезапуска; активные сеансы сохраняют свои настройки.",
  "settings.toolSearch.auto": "Авто",
  "settings.toolSearch.local": "Локальный",
  "settings.toolSearch.off": "Выкл.",
  "settings.nativeSearchEnhancements": "Улучшенные Find и Grep",
  "settings.nativeSearchEnhancementsDescription":
    "Использовать улучшенные Find и Grep в новых сеансах и сеансах, восстановленных после перезапуска. Активные сеансы сохраняют текущую настройку; в Windows Find не меняется.",
  "settings.agentAlwaysBackground": "Всегда запускать субагентов в фоне",
  "settings.agentAlwaysBackgroundDescription":
    "Субагенты всегда запускаются в фоне, а их результаты приходят на следующих ходах, поэтому во время их работы можно продолжать. Если выключить, выбирает модель: субагенты работают на переднем плане, пока модель не запросит фон. Действует в новых сеансах и сеансах, восстановленных после перезапуска; активные сеансы сохраняют текущую настройку.",
  "settings.replyLanguage": "Язык ответов",
  "settings.replyLanguageDescription":
    "Агент отвечает на этом языке. Оставьте пустым, чтобы следовать языку беседы.",
  "settings.replyLanguagePlaceholder": "Например: Русский, English, 日本語",
  "settings.replyLanguageSaveError": "Не удалось сохранить язык ответов",
  "settings.replyLanguageLocalOnly":
    "Язык ответа можно задать только в локальном приложении в разделе «Общие».",
  "settings.totalTokensReminder": "Напоминание о бюджете токенов",
  "settings.totalTokensReminderDescription":
    "В новых сеансах и сеансах, восстановленных после перезапуска, сообщать модели фиксированный бюджет токенов и остаток на каждом ходе. Это только напоминание, расход не ограничивается. Активные сеансы сохраняют текущую настройку.",
  "settings.pluginAutoRecommendation": "Автоматические рекомендации плагинов",
  "settings.pluginAutoRecommendationDescription":
    "Разрешить агенту искать и рекомендовать плагины в диалоге. Если выключить, плагины можно по-прежнему устанавливать вручную на странице настроек. Применяется со следующего сообщения; установка требует подтверждения.",
  "settings.pluginAutoRecommendationSaveError":
    "Не удалось сохранить. Попробуйте ещё раз.",
  "settings.memory": "Память",
  "settings.persona.title": "Обращение и идентичность",
  "settings.hostFacts.title": "Этот компьютер",
  "settings.hostFacts.description":
    "Это сведения об этом компьютере (agent записывает их на диск). Страница только читает их; удалённые рабочие области и веб-клиент их не видят.",
  "settings.hostFacts.copiesLabel": "Копии рабочих областей sandbox",
  "settings.hostFacts.copies":
    "Копий: {count}, всего {humanBytes}, устаревших: {staleCount}",
  "settings.hostFacts.copiesEmpty":
    "Копий рабочих областей sandbox пока нет (они появятся, когда вы включите sandbox ОС и запустите сеанс)",
  "settings.hostFacts.imageWorkflowLabel": "Шаблон workflow для изображений",
  "settings.hostFacts.videoWorkflowLabel":
    "Шаблон workflow для видео (экспериментально)",
  "settings.hostFacts.workflowPresent": "На месте: {path}",
  "settings.hostFacts.workflowMissing": "Отсутствует: {path}",
  "settings.hostFacts.workflowHowTo":
    "Для локальной генерации изображений нужен ещё один шаг: экспортируйте workflow из ComfyUI через «Save (API Format)» и поместите его по указанному выше пути (перезапуск не требуется).",
  "settings.imageSafety.title": "Фильтр сгенерированного контента",
  "settings.imageSafety.description":
    "Локальная генерация изображений не проходит модерацию на стороне провайдера, поэтому здесь работает локальная защита на этом компьютере. Решение принимает указанный вами локальный сервис проверки — Quin Work лишь решает, когда к нему обратиться, и отказывается генерировать, если это невозможно. Проверки по спискам ключевых слов не встроены.",
  "settings.imageSafety.enabled": "Включить фильтр контента",
  "settings.imageSafety.enabledHint":
    "Каждое сгенерированное изображение перед сохранением отправляется в сервис проверки; если хотя бы одно изображение заблокировано, ничего из этого запуска не сохраняется.",
  "settings.imageSafety.classifierUrl": "URL сервиса проверки",
  "settings.imageSafety.classifierUrlHint":
    "POST на этот URL с { imageBase64, mimeType } и ответ { blocked, reason?, score? }. Любой локальный сервис подстраивается под этот формат примерно за двадцать строк кода.",
  "settings.imageSafety.classifierUrlMissing":
    "Включено без URL: генерация будет отклоняться полностью (ничего не создаётся без проверки).",
  "settings.imageSafety.threshold": "Порог блокировки",
  "settings.imageSafety.thresholdHint":
    "0–1, по умолчанию 0.5. Используется, только если сервис возвращает score (явный флаг blocked имеет приоритет). Оставьте пустым для значения по умолчанию.",
  "settings.imageSafety.save": "Сохранить",
  "settings.imageSafety.saved": "Сохранено",
  "settings.voice.description":
    "Какой провайдер расшифровывает звук с микрофона, на каком языке вы говорите и отправляется ли расшифровка автоматически. Оставьте оба поля расшифровки в режиме «Авто» — маршрутизация пойдёт по возможностям, а язык определится сам.",
  "settings.voice.autoSend": "Автоотправка",
  "settings.voice.autoSendHint.confirm":
    "Расшифровка только вставляется в поле ввода, отправку выполняете вы. Ошибки распознавания можно исправить, и решение об отправке всегда за вами.",
  "settings.voice.autoSendHint.auto":
    "Расшифровка отправляется сразу после готовности — как если бы вы нажали «Отправить» сами. Если вы не смотрите на экран, сообщение с ошибкой распознавания уже уйдёт.",
  "settings.voice.autoSendHint.autoWithUndo":
    "Расшифровка отправится через {seconds} с. До этого над полем ввода показывается панель отмены: нажмите «Отменить», и ничего не отправится (текст останется в поле ввода).",
  "settings.voice.autoSendOption.confirm":
    "Только вставка, ожидание подтверждения (по умолчанию)",
  "settings.voice.autoSendOption.auto": "Отправлять автоматически",
  "settings.voice.autoSendOption.autoWithUndo":
    "Отправлять автоматически с окном отмены",
  "settings.voice.autoSendWarn.auto":
    "Содержимое уходит прямо в модель: ошибки распознавания или незаконченная фраза не будут ждать подтверждения.",
  "settings.voice.autoSendWarn.autoWithUndo":
    "Отправленное сообщение нельзя отозвать из диалога: «отмена» здесь означает передумать до отправки, а когда окно закроется, сообщение уже уйдёт.",
  "settings.voice.undoSeconds": "Окно отмены",
  "settings.voice.undoSecondsHint":
    "Сколько времени есть на отмену перед автоотправкой, 1–30 секунд. Действует только для режима «Отправлять автоматически с окном отмены».",
  "settings.voice.provider": "Провайдер расшифровки",
  "settings.voice.providerHint":
    "Показаны только провайдеры, у которых в разделе «Провайдеры моделей» включена возможность «распознавание речи».",
  "settings.voice.providerEmpty":
    "Ни у одного провайдера ещё не включена возможность «распознавание речи». Включите её для одного из них в разделе «Провайдеры моделей», иначе голосовой ввод не работает.",
  "settings.voice.providerAuto": "Авто (по возможностям)",
  "settings.voice.destination": "Куда уходит запись",
  "settings.voice.destination.machine":
    "Запись отправляется только на локальную конечную точку {host} и не покидает этот компьютер.",
  "settings.voice.destination.lan":
    "Запись отправляется только на конечную точку в локальной сети {host} и не покидает вашу сеть.",
  "settings.voice.destination.public": "Запись будет загружена на {host}.",
  "settings.voice.destination.providers":
    "Запись будет загружена одному из настроенных провайдеров расшифровки: {labels}.",
  "settings.voice.destinationFact":
    "Во время расшифровки запись ненадолго сохраняется в папку .quin/voice/ внутри рабочей области и удаляется сразу после завершения расшифровки — независимо от результата. Quin Work не хранит копию и ничего не пересылает.",
  "settings.voice.language": "Язык речи",
  "settings.voice.languageHint":
    "Автоопределение ошибается на коротких фразах (напр. «сделай две колонки»); надёжнее указать привычный язык.",
  "settings.voice.languageAuto": "Определять автоматически",
  "settings.voice.synthesisProvider": "Провайдер синтеза речи",
  "settings.voice.synthesisProviderHint":
    "Показаны только провайдеры, у которых в разделе «Провайдеры моделей» включена возможность «синтез речи».",
  "settings.voice.synthesisProviderEmpty":
    "Ни у одного провайдера ещё не включена возможность «синтез речи». Включите её для одного из них в разделе «Провайдеры моделей», иначе чтение вслух не работает.",
  "settings.voice.voice": "Голос",
  "settings.voice.voiceHint":
    "Название голоса у вашего провайдера (напр. alloy). У разных провайдеров оно своё, поэтому это свободный текст; оставьте пустым для голоса по умолчанию.",
  "settings.voice.voicePlaceholder": "Пусто = голос провайдера по умолчанию",
  "settings.voice.speed": "Скорость",
  "settings.voice.speedHint":
    "Множитель скорости воспроизведения при чтении вслух; оставьте пустым для значения по умолчанию.",
  "settings.voice.speedAuto": "Авто",
  "settings.voice.saved":
    "Сохранено — применится к следующей записи или чтению вслух.",
  "settings.voice.globalHotkey": "Глобальное сочетание клавиш",
  "settings.voice.globalHotkeyHint":
    "Если включено, это сочетание запускает и останавливает голосовой ввод, даже когда приложение не в фокусе (вы в другом окне). По умолчанию выключено.",
  "settings.voice.globalHotkeyPrivacy":
    "Когда приложение не в фокусе, нажатие этого сочетания начинает запись; звук по-прежнему уходит только в настроенный вами сервис расшифровки.",
  "settings.voice.globalHotkeyKey": "Сочетание клавиш",
  "settings.voice.globalHotkeyKeyHint":
    "Нажмите «Записать» и один раз введите сочетание. Нужен хотя бы один модификатор (Ctrl / Cmd / Alt), например Ctrl+Shift+V.",
  "settings.voice.globalHotkeyRecord": "Записать",
  "settings.voice.globalHotkeyRecording": "Нажмите клавиши…",
  "settings.voice.globalHotkeyRecordingHint":
    "Esc — отмена · Backspace — очистить",
  "settings.voice.globalHotkeyClearAria":
    "Очистить глобальное сочетание клавиш",
  "settings.voice.globalHotkeyDisabledHint":
    "Пока переключатель выключен, общесистемное сочетание не регистрируется.",
  "settings.voice.globalHotkeyPendingSave": "Вступит в силу после сохранения.",
  "settings.voice.globalHotkey.status.off": "Выкл.",
  "settings.voice.globalHotkey.status.needKey":
    "Сочетание ещё не записано, ничего не зарегистрировано.",
  "settings.voice.globalHotkey.status.registered": "Зарегистрировано {hotkey}",
  "settings.voice.globalHotkey.status.unavailable":
    "Это сочетание занято системой или другим приложением, поэтому оно не зарегистрировано. Попробуйте другое.",
  "settings.voice.globalHotkey.status.invalidKey":
    "Это сочетание не поддерживается, поэтому ничего не зарегистрировано.",
  "settings.voice.globalHotkey.status.invalid":
    "Сохранённое сочетание некорректно (нужен хотя бы один модификатор), ничего не зарегистрировано.",
  "settings.voice.globalHotkey.status.unregistered": "Ещё не зарегистрировано.",
  "settings.voice.globalHotkey.status.failed":
    "Не удалось зарегистрировать. Повторите попытку.",
  "settings.persona.description":
    "Как оно себя называет и как обращается к вам, а также тон и стиль работы. Сохраняется в конфигурацию agent и применяется со следующего сеанса.",
  "settings.persona.assistantName": "Имя ассистента",
  "settings.persona.assistantNameHint":
    "Имя, которым оно представляется. Оставьте пустым, чтобы использовать значение по умолчанию — Quin Work.",
  "settings.persona.assistantNamePlaceholder": "напр. Quin Work",
  "settings.persona.userName": "Как обращаться к вам",
  "settings.persona.userNameHint":
    "Как оно называет вас в диалоге. Оставьте пустым, чтобы пропустить.",
  "settings.persona.userNamePlaceholder": "напр. шеф",
  "settings.persona.tone": "Тон",
  "settings.persona.toneHint":
    "Меняет только формулировки, но не факты: ни один тон не может смягчить сообщение об ошибке.",
  "settings.persona.tone.unset": "Не задано",
  "settings.persona.tone.neutral": "Нейтральный: просто и прямо",
  "settings.persona.tone.concise":
    "Краткий: без любезностей, коротко где возможно",
  "settings.persona.tone.warm":
    "Тёплый: поддерживающий, но никогда не смягчает ошибку",
  "settings.persona.tone.playful":
    "Игривый: с лёгкостью, но точность прежде всего",
  "settings.persona.tone.formal":
    "Официальный: книжный, уважительный, полные предложения",
  "settings.persona.autonomy": "Стиль работы",
  "settings.persona.autonomyHint":
    "Определяет, когда оно сначала спрашивает вас. Это инструкция, записанная в prompt, а не настроение.",
  "settings.persona.autonomy.unset": "Не задано",
  "settings.persona.autonomy.ask-first":
    "Сначала спросить: предложить план и дождаться подтверждения перед побочными действиями",
  "settings.persona.autonomy.balanced":
    "Сбалансированный: рутинную работу выполняет сам; подтверждает деструктивные и необратимые действия",
  "settings.persona.autonomy.act-first":
    "Сначала действовать: останавливается только для деструктивных, необратимых или явно выходящих за рамки действий",
  "settings.persona.hardBottomLines":
    "Жёсткие ограничения (нельзя переопределить)",
  "settings.persona.bottom.destructive":
    "Деструктивные инструменты всегда требуют вашего подтверждения (персона не может его обойти)",
  "settings.persona.bottom.planMode":
    "Ограничение режима плана «только чтение» никогда не снимается (персона не может разрешить agent напрямую редактировать файлы)",
  "settings.persona.bottom.sandbox":
    "Автозапуск тестов по-прежнему подчиняется политике sandbox и сети",
  "settings.persona.preview": "Абзац, который вставляется в модель (дословно)",
  "settings.persona.previewEmpty":
    "Пока нечего вставлять — задайте имя, тон или стиль работы, и точный текст появится здесь.",
  "settings.persona.saved": "Сохранено; применяется со следующего сеанса.",
  "settings.personalization.title": "Персонализация",
  "settings.personalization.description":
    "Добавьте пользовательские инструкции, чтобы настроить ответы агента. Инструкции применяются к будущим диалогам локального агента; удалённые устройства настраиваются отдельно.",
  "settings.personalization.placeholder":
    "Добавьте пользовательские инструкции...",
  "settings.personalization.editorLabel":
    "Редактор пользовательских инструкций",
  "settings.personalization.saved": "Сохранено; действует для новых диалогов",
  "settings.personalization.saveFailed": "Не удалось сохранить. Проверьте логи",
  "settings.personalization.loadFailed":
    "Не удалось загрузить пользовательские инструкции. Проверьте логи",
  "settings.personalization.localOnly":
    "Пользовательские инструкции можно изменить только в локальном приложении. Откройте «Настройки → Персонализация» в настольном приложении.",
  "settings.personalization.unsaved": "Несохранённые изменения",
  "settings.personalization.sizeCount": "{used} / {limit}",
  "settings.personalization.sizeOverLimit":
    "Содержимое превышает лимит 100 KB, который читает агент; всё сверх него игнорируется. Сократите перед сохранением.",
  "settings.sourceServers.title": "Устройства",
  "settings.sourceServers.summary": "Устройств: {count}",
  "settings.sourceServers.refresh": "Обновить",
  "settings.sourceServers.loading": "Чтение состояния устройств…",
  "settings.sourceServers.empty": "Устройства ещё не добавлены.",
  "settings.sourceServers.localOnly":
    "Управление устройствами доступно только в локальном десктопном приложении.",
  "settings.sourceServers.workspaceCount": "Рабочих областей: {count}",
  "settings.sourceServers.status.online": "В сети",
  "settings.sourceServers.status.offline": "Не в сети",
  "settings.sourceServers.status.failed": "Ошибка",
  "settings.sourceServers.status.absent": "Не настроено",
  "settings.sourceServers.status.bootstrapping": "Инициализация",
  "settings.sourceServers.status.needs-install": "Требуется установка",
  "settings.sourceServers.status.needs-upgrade": "Требуется обновление",
  "settings.sourceServers.status.updating": "Обновление",
  "settings.sourceServers.status.retrying": "Повторная попытка",
  "settings.sourceServers.status.identity-change-pending":
    "Ожидается смена идентификатора",
  "settings.memory.workspaceMemory": "Память рабочего пространства",
  "settings.memoryDescription":
    "Сохранять и повторно использовать долгосрочный контекст в рабочих пространствах. Применяется к новым сеансам и может увеличить число запросов к модели и расход токенов.",
  "settings.memory.sweep.title":
    "Рекомендуется очистить записи памяти: {count}",
  "settings.memory.sweep.reason.invalidated": "Заменено более новыми фактами",
  "settings.memory.sweep.reason.expired": "Истекло ({date})",
  "settings.memory.sweep.apply": "Очистить эти записи",
  "settings.memory.sweep.dismiss": "Не сейчас",
  "settings.memory.viewer.disabled":
    "Включите память рабочего пространства, чтобы просматривать сохранённое.",
  "settings.memory.sweepInterval": "Интервал очистки (часы)",
  "settings.memory.sweepIntervalDescription":
    "Как часто проверять память на истечение срока, замену и дубликаты. Проверка только сообщает о находках — ничего не удаляется автоматически. Укажите 0, чтобы отключить очистку по расписанию.",
  "settings.memory.viewer.localOnly":
    "Подробности памяти доступны только в локальном приложении. Откройте там настройки памяти.",
  "settings.memory.viewer.title": "Сохранённая память рабочих пространств",
  "settings.memory.viewer.description":
    "Просмотр памяти, сохранённой по рабочим пространствам на этом устройстве.",
  "settings.memory.viewer.projectsDescription":
    "Выберите проект, чтобы увидеть всю его сохранённую память.",
  "settings.memory.viewer.refresh": "Обновить",
  "settings.memory.clear": "Очистить память",
  "settings.memory.mergeInto": "Объединить с…",
  "settings.memory.mergeConfirm":
    "Объединить «{source}» с «{target}»? Содержимое {source} будет добавлено к {target} с пометкой источника, после чего {source} удаляется.",
  "settings.memory.clearConfirm":
    "Очистить все записи памяти в этой рабочей области ({count})? Экспортированные копии не затрагиваются, но очистку нельзя отменить.",
  "settings.memory.viewer.loading": "Загрузка памяти…",
  "settings.memory.viewer.empty": "Сохранённой памяти рабочих пространств нет",
  "settings.memory.viewer.workspaces": "Рабочие пространства",
  "settings.memory.viewer.files": "Файлы",
  "settings.memory.viewer.searchPlaceholder": "Поиск файлов памяти…",
  "settings.memory.viewer.searchEmpty": "Файлы памяти не найдены.",
  "settings.memory.viewer.filesEmpty":
    "В этой рабочей области ещё нет записей памяти.",
  "settings.memory.viewer.searchReading":
    "Чтение содержимого записей для поиска…",
  "settings.memory.viewer.searchSkipped":
    "Не проверено записей: {count} (не удалось прочитать их содержимое).",
  "settings.memory.viewer.match.name": "Совпадение: имя",
  "settings.memory.viewer.match.description": "Совпадение: описание",
  "settings.memory.viewer.match.content": "Совпадение: содержимое",
  "settings.memory.viewer.workspaceSearchPlaceholder":
    "Поиск рабочих пространств…",
  "settings.memory.viewer.workspaceSearchEmpty":
    "Рабочие пространства не найдены.",
  "settings.memory.viewer.itemCount.one": "Элементов: {count}",
  "settings.memory.viewer.itemCount.other": "Элементов: {count}",
  "settings.memory.viewer.memoryCount.one": "Записей памяти: {count}",
  "settings.memory.viewer.memoryCount.other": "Записей памяти: {count}",
  "settings.memory.viewer.updated.justNow": "Только что",
  "settings.memory.viewer.updated.minutesAgo": "{count} мин назад",
  "settings.memory.viewer.updated.today": "Сегодня {time}",
  "settings.memory.viewer.updated.yesterday": "Вчера {time}",
  "settings.memory.viewer.updated.weekday": "{weekday} {time}",
  "settings.memory.viewer.updated.weekdayZh": "{weekday}",
  "settings.memory.viewer.updated.date": "{date} {time}",
  "settings.memory.viewer.updated.dateMonthDay": "{day}.{month}",
  "settings.memory.viewer.updated.dateYearMonthDay": "{day}.{month}.{year}",
  "settings.memory.viewer.tree": "Файлы памяти",
  "settings.memory.viewer.indexMissing": "MEMORY.md (не создан)",
  "settings.memory.viewer.collapse": "Свернуть элементы памяти",
  "settings.memory.viewer.expand": "Развернуть элементы памяти",
  "settings.memory.viewer.fileLoading": "Загрузка файла…",
  "settings.memory.viewer.fileDeleted":
    "Этот файл памяти удалён. Обновите список файлов.",
  "settings.memory.viewer.fileTooLarge":
    "Файл памяти превышает лимит предпросмотра 5 MiB.",
  "settings.memory.viewer.fileChanged":
    "Файл памяти обновился во время чтения. Откройте его заново или обновите список файлов.",
  "settings.memory.viewer.noSelection":
    "Выберите файл памяти для предпросмотра.",
  "settings.evolution.unavailable":
    "Этот хост не предоставляет службу эволюции (требуется локальный десктопный хост).",
  "settings.evolution.autoCycleInterval": "Интервал автоэволюции (часы)",
  "settings.evolution.autoCycleIntervalDescription":
    "По наступлении срока автоматически выполняет цепочку сигналы → кандидаты → генерация предложений; по умолчанию раз в неделю (168). Укажите 0, чтобы отключить. Предложения ждут вашего подтверждения — проверка воспроизведением выполняется при применении, а ресурсы никогда не меняются автоматически.",
  "settings.evolution.title": "Эволюция",
  "settings.evolution.workspaceLabel": "Путь рабочей области",
  "settings.evolution.workspacePlaceholder":
    "Абсолютный путь рабочей области для проверки",
  "settings.evolution.description":
    "Предложения, доказательства воспроизведения и записи о применении хранятся в каталоге .evolution рабочей области. Перед каждым применением выполняется воспроизведение; при пониженном или неопределённом результате применение по умолчанию отклоняется.",
  "settings.evolution.refresh": "Обновить",
  "settings.evolution.loading": "Загрузка…",
  "settings.evolution.empty":
    "В этой рабочей области пока нет предложений для проверки.",
  "settings.evolution.proposalsTitle": "Предложения, ожидающие проверки",
  "settings.evolution.applicationsTitle": "Применённые изменения",
  "settings.evolution.runsTitle": "Последние циклы эволюции",
  "settings.evolution.before": "Текущее содержимое",
  "settings.evolution.after": "После применения",
  "settings.evolution.beforeMissing":
    "(целевой файл не существует; он будет создан)",
  "settings.evolution.apply": "Применить",
  "settings.evolution.forceApply": "Всё равно применить (с записью)",
  "settings.evolution.revert": "Откатить",
  "settings.evolution.applied":
    "Применено {path} (результат воспроизведения: {verdict})",
  "settings.evolution.reverted": "Откатано {path}",
  "settings.evolution.refused": "Применение отклонено: {reason}",
  "settings.evolution.replayVerdict": "воспроизведение: {verdict}",
  "settings.evolution.replayMissing": "воспроизведение: не проверено",
  "settings.memory.badge.pinned": "Закреплено",
  "settings.memory.badge.ignored": "Игнорируется",
  "settings.memory.editor.back": "Назад к записям памяти",
  "settings.memory.editor.content": "Содержимое записи",
  "settings.memory.editor.pin": "Закрепить",
  "settings.memory.editor.pinDescription":
    "Включать эту запись в каждый запрос, вне конкуренции по оценке релевантности.",
  "settings.memory.editor.ignore": "Игнорировать",
  "settings.memory.editor.ignoreDescription":
    "Исключить эту запись из поиска по памяти. Файл остаётся на диске, и действие можно отменить в любой момент.",
  "settings.memory.editor.invalidated": "Пометить как недействительную",
  "settings.memory.editor.invalidatedDescription":
    "Более новые факты отменили эту запись: файл остаётся на диске, но больше не подставляется.",
  "settings.memory.editor.expiresAt": "Действует до",
  "settings.memory.editor.expiresAtDescription":
    "Перестаёт подставляться в конце этого дня. Оставьте пустым, чтобы запись не истекала.",
  "settings.memory.editor.confidence": "Уверенность",
  "settings.memory.editor.confidenceDescription":
    "Насколько вы уверены, что запись останется полезной. «Без оценки» не равно «низкая», поэтому записи без оценки никогда не отбрасываются как ненадёжные.",
  "settings.memory.editor.confidence.unrated": "Без оценки",
  "settings.memory.editor.confidence.low": "Низкая",
  "settings.memory.editor.confidence.medium": "Средняя",
  "settings.memory.editor.confidence.high": "Высокая",
  "settings.memory.editor.indexReadOnly":
    "Quin Work поддерживает MEMORY.md автоматически, поэтому здесь его нельзя изменить или удалить.",
  "settings.memory.editor.conflict":
    "Файл изменился на диске (возможно, его записало извлечение памяти). Перезагрузите перед сохранением.",
  "settings.memory.editor.reload": "Перезагрузить",
  "settings.memory.editor.revert": "Отменить изменения",
  "settings.memory.editor.saving": "Сохранение…",
  "settings.memory.editor.stale": "Обновлено на диске",
  "settings.memory.editor.originSession": "Из сеанса",
  "settings.memory.editor.copySessionId": "Копировать ID сеанса",
  "settings.memory.editor.sessionCopied": "Скопировано",
  "settings.memory.editor.jumpSession": "Перейти к сеансу",
  "settings.memory.editor.jumpOtherWorkspace":
    "Не удаётся подтвердить, что эта запись относится к текущей рабочей области, поэтому она здесь не открывается (скопируйте ID сеанса, чтобы найти его).",
  "settings.memory.editor.deleteConfirm":
    "Удалить эту запись памяти? Отменить это действие нельзя.",
  "settings.httpProxy": "HTTP-прокси",
  "settings.httpProxyDescription":
    "Направлять через этот прокси исходящий трафик моделей, MCP, командных инструментов и рендерера приложения; системные переменные окружения не читаются. Если оставить пустым, этот трафик идёт напрямую, а встроенный браузер следует системным настройкам прокси. Требуется перезапуск приложения.",
  "settings.httpProxyPlaceholder":
    "Пусто — встроенный браузер следует системному прокси, например http://127.0.0.1:7890",
  "settings.httpProxyNoProxy": "Без прокси",
  "settings.httpProxyNoProxyDescription":
    "Запросы к этим хостам идут напрямую, минуя HTTP-прокси. Разделяйте правила запятыми. Требуется перезапуск приложения.",
  "settings.httpProxyNoProxyPlaceholder":
    "например, localhost,127.0.0.1,::1,.example.com,*.corp.com",
  "settings.httpProxyCaCertPath": "Пользовательский сертификат",
  "settings.httpProxyCaCertPathDescription":
    "Необязательно. Укажите путь к корневому сертификату PEM, чтобы передать его как NODE_EXTRA_CA_CERTS моделям, MCP и командным инструментам и доверять ему при проверке сертификатов в рендерере. Требуется перезапуск приложения.",
  "settings.httpProxyCaCertPathPlaceholder":
    "например, /Users/name/certs/root-ca.pem",
  "settings.offlineMode": "Автономный режим",
  "settings.offlineModeDescription":
    "Блокирует все исходящие запросы, кроме запросов к этому компьютеру (localhost, 127.x, ::1) и к хостам из списка разрешённых. Помогает полностью удерживать работу локально. Для применения перезапустите приложение.",
  "settings.networkAllowlist": "Разрешённые хосты",
  "settings.networkAllowlistDescription":
    "Действует, только пока включён автономный режим. Запись соответствует хосту и его поддоменам; разделяйте записи запятыми или пробелами.",
  "settings.networkAllowlistPlaceholder":
    "напр. api.internal.example, registry.corp.test",
  "settings.httpProxySavedHint":
    "Настройки сетевого прокси сохранены. Перезапустите приложение, чтобы они вступили в силу.",
  "settings.desktopChromiumHardwareAcceleration": "Аппаратное ускорение Chrome",
  "settings.desktopChromiumHardwareAccelerationDescription":
    "Отключите, если из-за некоторых GPU или драйверов окна пустые, приложение падает или есть проблемы с отрисовкой. Требуется перезапуск приложения.",
  "settings.desktopChromiumHardwareAccelerationSavedHint":
    "Настройка аппаратного ускорения Chrome сохранена. Перезапустите приложение, чтобы она вступила в силу.",
  "settings.receivePreviewUpdates": "Получать предварительные обновления",
  "settings.receivePreviewUpdatesDescription":
    "Если включено, вы первыми получаете новые функции и улучшения. Если выключено, обновления приходят по обычному графику релизов.",
  "settings.autoDownloadAndInstallUpdates":
    "Автоматически скачивать и устанавливать обновления",
  "settings.autoDownloadAndInstallUpdatesDescription":
    "Если включено, обновления начинают загружаться сразу после обнаружения. Перезапуск при выполняемых задачах по-прежнему требует подтверждения.",
  "settings.notification": "Уведомления о задачах",
  "settings.notificationDescription":
    "Отправлять уведомления на рабочий стол, когда задача завершена, завершилась с ошибкой или требует одобрения.",
  "settings.notificationSound": "Звук уведомлений",
  "settings.notificationSoundDescription":
    "При включённых уведомлениях можно отдельно отключить звук уведомлений о задачах.",
  "settings.webPush": "Push-уведомления браузера",
  "settings.webPushDescription":
    "Если включено, прогресс сеанса отображается в системных уведомлениях, даже когда страница в фоне. Щелчок по уведомлению возвращает к этому сеансу.",
  "settings.webPushDenied":
    "Браузер запретил показ уведомлений. Разрешите уведомления в настройках сайта и повторите попытку.",
  "settings.webPushFailed":
    "Не удалось включить push-уведомления. Повторите попытку.",
  "settings.webPushServerUnavailable":
    "Не удалось получить ключ push с сервера. Убедитесь, что вы вошли на этот сервер, и повторите попытку.",
  "settings.webPushUnsupported":
    "Этот браузер или окружение не поддерживает push-уведомления.",
  "settings.closeToTrayOnWindows": "Сворачивать в трей при закрытии окна",
  "settings.closeToTrayOnWindowsDescription":
    "Кнопка закрытия и сочетание закрытия окна скрывают окно, а «Выход» в трее завершает приложение. По умолчанию включено в Windows; в Linux зависит от наличия системного трея в окружении рабочего стола.",
  "settings.closeToTrayUnavailable":
    "В вашем окружении рабочего стола нет системного трея, поэтому сворачивание в трей включить нельзя.",
  "settings.closeToTrayGnomeHint":
    "В GNOME установите расширение AppIndicator и перезапустите приложение, чтобы включить эту функцию.",
  "settings.keepAwakeWhileRunning": "Не давать компьютеру засыпать",
  "settings.keepAwakeWhileRunningDescription":
    "Предотвращает переход системы в сон из-за простоя. Перевести в сон вручную или закрыв крышку по-прежнему можно. Только для настольного приложения.",
  "settings.autoLaunchOnStartup": "Запускать при входе в систему",
  "settings.autoLaunchOnStartupDescription":
    "Автоматически запускать Quin Work при входе в систему. В Windows приложение остаётся в системном трее, не открывая главное окно; чтобы открыть его, щёлкните значок в трее.",
  "settings.messageStreamShowReasoning": "Показывать рассуждения",
  "settings.messageStreamShowReasoningDescription":
    "Показывать полные рассуждения в ленте сообщений. Если выключено, остаётся видимым первое рассуждение каждого хода.",
  "settings.messageStreamShowTodos": "Показывать задачи Todo",
  "settings.messageStreamShowTodosDescription":
    "Показывать карточки инструмента Todo в ленте сообщений. ",
  "settings.toolGroupingExplore": "Группировать инструменты исследования",
  "settings.toolGroupingExploreDescription":
    "Объединять последовательные чтения и поиски в раздел «Исследование».",
  "settings.toolGroupingTerminal": "Группировать команды терминала",
  "settings.toolGroupingTerminalDescription":
    "Объединять последовательные shell-команды, изменяющие состояние, в раздел «Терминал».",
  "settings.toolGroupingChanges": "Группировать изменения файлов",
  "settings.toolGroupingChangesDescription":
    "Объединять последовательные вызовы Write, Edit и ApplyPatch в раздел «Изменения».",
  "settings.quinInteractionBehavior": "Поведение при взаимодействии",
  "settings.quinInteractionBehaviorDescription":
    "Пока Quin Work выполняется, добавлять последующие действия в очередь или направлять их на выполнение после следующего вызова инструмента.",
  "settings.quinInteractionBehavior.option.queue": "Очередь",
  "settings.quinInteractionBehavior.option.guide": "Направлять",
  "settings.askUserQuestionAutoResolution": "Автоматически продолжать вопросы",
  "settings.askUserQuestionAutoResolutionDescription":
    "Если включено, вопросы агента автоматически продолжаются через 5 минут без ответа. Если выключено, текущие и будущие вопросы ждут вашего ответа.",
  "settings.modelIoPersist": "Записывать ввод-вывод модели на диск",
  "settings.modelIoPersistDescription":
    "По умолчанию выключено. Если включено, запросы и ответы модели сохраняются на этом компьютере для отладки; выключите, чтобы прекратить запись.",
  "settings.offPeakTasks": "Задачи в непиковые часы",
  "settings.offPeakTasksDescription":
    "Для задач в непиковые часы нужны учётная запись Coding Plan и шлюз непиковых часов; Quin Work их не предоставляет, поэтому функция упразднена.",
  "settings.offPeakTasks.saveError":
    "Не удалось сохранить настройку задач в непиковые часы",
  "settings.dynamicWorkflow": "Динамические рабочие процессы",
  "settings.dynamicWorkflowDescription":
    "Модель может управлять множеством параллельно работающих субагентов, чтобы браться за сложные задачи и выдавать качественный результат.",
  "settings.dynamicWorkflow.option.disabled": "Выкл.",
  "settings.dynamicWorkflow.option.disabled.description":
    "Отключить рабочие процессы. Модель не сможет запускать новые, а вкладка «Рабочие процессы» исчезнет со страницы автоматизаций. Рабочие процессы, уже имеющиеся в диалогах, останутся доступными для чтения.",
  "settings.dynamicWorkflow.option.onDemand": "По команде",
  "settings.dynamicWorkflow.option.onDemand.description":
    "Модель запускает рабочий процесс, только когда вы вводите /workflow.",
  "settings.dynamicWorkflow.option.alwaysOn": "Всегда вкл.",
  "settings.dynamicWorkflow.option.alwaysOn.description":
    "Можно ввести /workflow, а модель также может сама запустить рабочий процесс, когда этого требует запрос.",
  "settings.dynamicWorkflow.defaultTag": "По умолчанию",
  "settings.dynamicWorkflow.saveError":
    "Не удалось сохранить настройку динамических рабочих процессов",
  "settings.modelIoFullRetention": "Хранить полный ввод-вывод модели",
  "settings.modelIoFullRetentionDescription":
    "Хранить полные запросы и ответы модели без сжатия, лимитов размера и автоудаления.",
  "settings.performanceMode": "Режим производительности",
  "settings.performanceModeDescription":
    "Упростить отрисовку вывода для повышения производительности.",
  "settings.taskAutoArchive": "Автоархивация старых сеансов",
  "settings.taskAutoArchiveDescription":
    "Периодически архивировать сеансы, последняя активность которых старше срока хранения; закреплённые и выполняющиеся сеансы не затрагиваются.",
  "settings.taskAutoArchiveDays": "Срок до архивации",
  "settings.taskAutoArchiveDaysDescription":
    "Сеанс подлежит автоархивации, только если его последнее обновление старше этого срока.",
  "settings.taskAutoArchiveDays.option.3": "Архивировать через 3 дня",
  "settings.taskAutoArchiveDays.option.7": "Архивировать через 7 дней",
  "settings.taskAutoArchiveDays.option.14": "Архивировать через 14 дней",
  "settings.taskAutoArchiveDays.option.30": "Архивировать через 30 дней",
  "settings.dataBaseDir": "Путь хранения данных",
  "settings.dataBaseDirDescription":
    "Корневая папка данных приложения (по умолчанию домашняя папка пользователя). Существующие данные будут скопированы в новое место. Суффикс .quin/v2 изменить нельзя.",
  "settings.dataBaseDirPlaceholder":
    "По умолчанию: домашняя папка пользователя",
  "settings.dataBaseDirBrowse": "Выбрать папку",
  "settings.dataBaseDirSave": "Сохранить",
  "settings.dataBaseDirCopying":
    "Копирование данных, не закрывайте приложение...",
  "settings.dataBaseDirCopyFailed":
    "Не удалось скопировать данные. Путь не изменён.",
  "settings.dataBaseDirMigrationCorrupt":
    "Проверка целостности базы данных не пройдена. Путь и исходные файлы не изменены.",
  "settings.dataBaseDirMigrationSymlink":
    "Исходный каталог данных содержит символическую ссылку. Путь не изменён. Замените ссылки, которые нужно перенести, реальными файлами или папками и повторите попытку.",
  "settings.dataBaseDirMigrationUnverified":
    "Не удалось подтвердить целостность переносимых данных. Путь не изменён. Сохраните исходные файлы, проверьте их и повторите попытку или выберите другую папку.",
  "settings.dataBaseDirForbiddenInstallDir":
    "В Windows папка данных не может совпадать с папкой установки Quin. Выберите папку вне места установки приложения.",
  "settings.dataBaseDirRestartRequired":
    "Данные сохранены. Перезапустите приложение, чтобы изменения вступили в силу.",
  "settings.usageDataRetention": "Срок хранения данных об использовании",
  "settings.usageDataRetentionDescription":
    "Как долго хранятся сведения об использовании для запросов к модели, ходов и вызовов инструментов. Бессрочное хранение со временем увеличивает занятое место; при ограниченном сроке старые записи удаляются при следующей записи статистики, а изменение вступает в силу после следующего запуска Agent.",
  "settings.usageDataRetention.option.forever": "Хранить бессрочно",
  "settings.usageDataRetention.option.30": "30 дней",
  "settings.usageDataRetention.option.90": "90 дней",
  "settings.usageDataRetention.option.180": "180 дней",
  "settings.usageDataRetention.option.365": "365 дней",
  "settings.usageDataRetention.saveError":
    "Не удалось сохранить срок хранения данных об использовании.",
  "settings.locale.system": "Как в системе",
  "settings.locale.zh-CN": "中文简体",
  "settings.locale.en-US": "English",
  "settings.migration.title": "Миграция",
  "settings.migration.sectionTitle": "Миграция истории Claude",
  "settings.migration.sectionDescription":
    "Сканировать нативную историю Claude Code на этом компьютере, при необходимости отфильтровать по рабочему пространству и периоду активности, затем импортировать выбранные сеансы в соответствующие списки задач Quin.",
  "settings.migration.badge.localOnly": "Локальные записи Claude",
  "settings.migration.badge.manualOnly": "Только вручную",
  "settings.migration.currentWorkspace": "Текущее рабочее пространство",
  "settings.migration.currentWorkspaceDescription":
    "Это необязательный фильтр. Если не выбрать текущее рабочее пространство, сканируются все записи Claude.",
  "settings.migration.workspaceEmpty":
    "На этой странице нет активного рабочего пространства. Можно сканировать все записи.",
  "settings.migration.sourceDirectory": "Исходная папка",
  "settings.migration.noticeTitle": "Как работает миграция",
  "settings.migration.noticeDescription":
    "Миграция копирует нативные файлы jsonl и создаёт минимальные снимки задач. Без фильтра по рабочему пространству сканируются все записи Claude, и каждый сеанс импортируется в своё исходное рабочее пространство.",
  "settings.migration.unsupported.title": "Миграция здесь недоступна",
  "settings.migration.unsupported.desktopOnly":
    "Миграция сейчас доступна только в настольном приложении.",
  "settings.migration.filtersTitle": "Фильтры",
  "settings.migration.filtersDescription":
    "Отфильтруйте по рабочему пространству, недавней активности и числу результатов, затем вручную получите сеансы-кандидаты.",
  "settings.migration.workspaceFilterLabel": "Фильтр рабочего пространства",
  "settings.migration.workspaceFilter.all": "Все рабочие пространства",
  "settings.migration.workspaceFilter.current":
    "Только текущее рабочее пространство",
  "settings.migration.rangeLabel": "Недавняя активность",
  "settings.migration.range.7d": "Последние 7 дней",
  "settings.migration.range.30d": "Последние 30 дней",
  "settings.migration.range.90d": "Последние 90 дней",
  "settings.migration.range.all": "За всё время",
  "settings.migration.limitLabel": "Макс. результатов",
  "settings.migration.limitHint": "Сканирование вернёт не более {max} сеансов.",
  "settings.dataImport.title": "Импорт данных",
  "settings.privacy.title": "Конфиденциальность",
  "settings.privacy.description":
    "Запросы, отправленные с этого компьютера. Записывается только целевой хост — пути, параметры запроса, заголовки и тела не сохраняются.",
  "settings.privacy.retention":
    "Хранит последние 200 записей только в памяти: они никогда не пишутся на диск и не отправляются как телеметрия.",
  "settings.privacy.unavailable":
    "Это подключение не предоставляет записи исходящих запросов (их ведёт только локальный Host).",
  "settings.privacy.failed": "Не удалось прочитать записи исходящих запросов.",
  "settings.privacy.empty": "Пока ничего не записано.",
  "settings.privacy.summary": "Запросов: {total}, заблокировано: {blocked}.",
  "settings.privacy.blockedCount": "Заблокировано: {count}",
  "settings.privacy.column.host": "Хост",
  "settings.privacy.column.count": "Запросы",
  "settings.privacy.column.last": "Последний",
  "settings.privacy.column.reason": "Причина",
  "settings.privacy.reason.loopback": "Loopback",
  "settings.privacy.reason.allowlisted": "В списке разрешённых",
  "settings.privacy.reason.offline_blocked": "Заблокировано автономным режимом",
  "settings.privacy.reason.unrestricted": "Без ограничений",
  "settings.privacy.refresh": "Обновить",
  "settings.privacy.clear": "Очистить",
  "settings.legacyImport.title": "Импорт данных из предыдущей версии",
  "settings.legacyImport.description":
    "Копирует сеансы, индекс задач, skill, workflow и записи памяти из каталога данных предыдущей версии в текущий. Исходный каталог только читается и никогда не изменяется.",
  "settings.legacyImport.sourceLabel": "Исходный каталог данных",
  "settings.legacyImport.sourcePlaceholder":
    "Абсолютный путь к старому каталогу данных",
  "settings.legacyImport.inspect": "Проверить",
  "settings.legacyImport.targetHint": "Импорт будет выполнен в: {target}",
  "settings.legacyImport.unsupportedTitle": "Исходный каталог недоступен",
  "settings.legacyImport.conflictLabel": "Если такие данные уже существуют",
  "settings.legacyImport.conflict.skip": "Пропустить и сообщить (по умолчанию)",
  "settings.legacyImport.conflict.merge":
    "Объединить: добавить недостающее, сохранить существующие данные",
  "settings.legacyImport.conflict.overwrite":
    "Перезаписать: заменить существующие данные данными источника",
  "settings.legacyImport.credentialsLabel":
    "Также импортировать учётные данные",
  "settings.legacyImport.credentialsHint":
    "По умолчанию пропускается. Старые учётные данные могут быть уже недействительны, поэтому, скорее всего, потребуется войти заново.",
  "settings.legacyImport.preview": "Предпросмотр",
  "settings.legacyImport.start": "Начать импорт",
  "settings.legacyImport.errorTitle": "Импорт не удался",
  "settings.legacyImport.reportTitle": "Импорт завершён",
  "settings.legacyImport.reportTitleDryRun":
    "Результат предпросмотра (ничего не записано)",
  "settings.legacyImport.reportCounts":
    "импортировано: {copied}, пропущено: {skipped}, с ошибкой: {failed}",
  "settings.legacyImport.rollback": "Откатить к состоянию до импорта",
  "settings.legacyImport.rollbackConfirmTitle":
    "Заменить текущие данные снимком?",
  "settings.legacyImport.rollbackConfirmDescription":
    "Это заменит {target} снимком, сделанным перед импортом. Всё, что было записано после, будет потеряно, и действие нельзя отменить.",
  "settings.legacyImport.rollbackDone": "Выполнен откат по снимку: {target}",
  "settings.legacyImport.reportSnapshot": "Снимок для отката: {snapshot}",
  "settings.migration.scan": "Сканировать сеансы",
  "settings.migration.scanFailedTitle": "Ошибка сканирования",
  "settings.migration.scanFailedDescription":
    "Не удалось прочитать нативную историю Claude: {error}",
  "settings.migration.candidatesTitle": "Кандидаты",
  "settings.migration.candidatesDescription":
    "Выберите один или несколько сеансов для импорта. Каждый импортированный сеанс записывается в список задач своего рабочего пространства.",
  "settings.migration.candidatesCount": "Кандидатов: {count}",
  "settings.migration.selectedCount": "Выбрано: {count}",
  "settings.migration.selectAll": "Выбрать все",
  "settings.migration.clearSelection": "Сбросить",
  "settings.migration.importSelected": "Импортировать выбранные",
  "settings.migration.importFailedTitle": "Ошибка импорта",
  "settings.migration.importFailedDescription": "Ошибка миграции: {error}",
  "settings.migration.resultTitle": "Результат последней миграции",
  "settings.migration.resultSummary":
    "Импортировано: {imported}, пропущено: {skipped}, с ошибкой: {failed}.",
  "settings.migration.emptyTitle": "Сеансов-кандидатов пока нет",
  "settings.migration.emptyDescription":
    "Настройте фильтры и нажмите «Сканировать сеансы», чтобы загрузить результаты.",
  "settings.migration.workspacePathLabel": "Рабочее пространство",
  "settings.migration.updatedAt": "Последняя активность: {time}",
  "settings.migration.skippedTitle": "Пропущено",
  "settings.migration.failedTitle": "Ошибки",
  "settings.migration.reason.session_not_found_or_workspace_mismatch":
    "Исходный сеанс не найден или больше не соответствует текущему фильтру рабочего пространства.",
  "settings.usageTitle": "Статистика использования",
  "settings.usageDescription":
    "Примерная активность и использование моделей по данным локальных сеансов.",
  "settings.browser.title": "Browser Use",
  "settings.browser.control.title": "Разрешить управление встроенным браузером",
  "settings.browser.control.description":
    "Включить официальный плагин Browser Use, чтобы новые сеансы могли открывать веб-страницы во встроенном браузере и управлять ими.",
  "settings.browser.control.enabledToast":
    "Управление встроенным браузером включено",
  "settings.browser.control.disabledToast":
    "Управление встроенным браузером выключено",
  "settings.browser.security.section": "Безопасность",
  "settings.embeddedBrowserAllowInsecureCertificates":
    "Игнорировать ошибки сертификатов",
  "settings.embeddedBrowserAllowInsecureCertificatesDescription":
    "Если включено, встроенный браузер не проверяет HTTPS-сертификаты. Влияет только на встроенный браузер. Требуется перезапуск.",
  "settings.embeddedBrowserAllowInsecureCertificatesSavedHint":
    "Настройка сертификатов сохранена. Перезапустите приложение, чтобы она вступила в силу.",
  "settings.browser.data.section": "Данные браузера",
  "settings.browser.desktopOnly":
    "Данными браузера можно управлять только в настольном приложении Quin.",
  "settings.browser.otherBrowser.defaultBrowser": "Браузер по умолчанию",
  "settings.browser.otherBrowser.defaultBrowserDescription":
    "Выберите встроенный браузер или внешний, например Google Chrome.",
  "settings.browser.otherBrowser.option.iab": "Встроенный браузер",
  "settings.browser.otherBrowser.option.chrome": "Google Chrome",
  "settings.browser.otherBrowser.option.edge": "Microsoft Edge",
  "settings.browser.otherBrowser.saveError":
    "Не удалось сохранить настройку браузера по умолчанию.",
  "settings.browser.otherBrowser.control.chrome":
    "Управлять моим Google Chrome",
  "settings.browser.otherBrowser.control.edge": "Управлять моим Microsoft Edge",
  "settings.browser.otherBrowser.connected": "Подключено",
  "settings.browser.otherBrowser.notInstalled":
    "Расширение не обнаружено. Установите расширение «Мост браузера Quin» в {browser}.",
  "settings.browser.otherBrowser.steps.chrome":
    "Установка: откройте {url} в браузере, включите «Режим разработчика» в правом верхнем углу, нажмите «Загрузить распакованное расширение» в левом верхнем углу и выберите папку ниже.",
  "settings.browser.otherBrowser.steps.edge":
    "Установка: откройте {url} в браузере, включите «Режим разработчика» внизу левой боковой панели, нажмите «Загрузить распакованное» в разделе «Параметры для разработчиков» в верхней части страницы и выберите папку ниже.",
  "settings.browser.otherBrowser.extensionsPageCopied":
    "Скопировано. Вставьте в браузер, чтобы открыть.",
  "settings.browser.otherBrowser.extensionsPageFailed":
    "Не удалось открыть страницу расширений. Введите {url} в адресной строке браузера.",
  "settings.browser.otherBrowser.openFolder": "Открыть папку расширения",
  "settings.browser.otherBrowser.openFailed":
    "Не удалось открыть папку расширения.",
  "settings.browser.otherBrowser.unavailable":
    "Порт подключения занят. Закройте лишние окна или экземпляры Quin и перезапустите Quin.",
  "settings.browser.import.title": "Импорт состояния входа Chrome",
  "settings.browser.import.description":
    "Однократно перенести состояние входа Chrome во встроенный браузер, чтобы AI мог открывать сайты, где вы уже вошли, и работать без лишних шагов.",
  "settings.browser.import.action": "Импортировать данные браузера",
  "settings.browser.import.notFound":
    "Профиль Chrome для импорта не найден. Откройте Chrome и убедитесь, что в профиле есть данные просмотра.",
  "settings.browser.import.ambiguous":
    "Найдено несколько профилей Chrome, но последний использованный определить не удалось. Откройте нужный профиль и повторите.",
  "settings.browser.import.executableNotFound":
    "Chrome не найден. Установите Chrome и повторите.",
  "settings.browser.import.accessDenied":
    "Импорт отменён: доступ к Chrome Safe Storage в связке ключей macOS не разрешён. Данные Chrome не импортированы.",
  "settings.browser.import.elevationRequired":
    "Подтвердите права администратора перед импортом cookie Chrome, защищённых шифрованием App-Bound.",
  "settings.browser.import.elevationCancelled":
    "Запрос прав администратора Windows отменён. Cookie не импортированы.",
  "settings.browser.import.helperVerificationFailed":
    "Quin не смог проверить компонент безопасного импорта Windows. Переустановите или обновите Quin перед импортом cookie.",
  "settings.browser.import.appBoundFailed":
    "Windows не смогла разблокировать cookie Chrome с App-Bound. Cookie не импортированы.",
  "settings.browser.import.adminConfirmTitle":
    "Разрешить права администратора для импорта cookie Chrome?",
  "settings.browser.import.adminConfirmDescription":
    "В Windows Chrome защищает cookie шифрованием App-Bound. Только для этого импорта Quin запросит права администратора, запустит временную системную службу и сразу удалит её. Пароли Chrome никогда не читаются и не импортируются.",
  "settings.browser.import.adminConsent":
    "Подтверждаю права администратора только для этого импорта cookie",
  "settings.browser.import.adminConfirmAction": "Продолжить и запросить доступ",
  "settings.browser.import.cookieProtected":
    "Cookie Chrome защищены шифрованием App-Bound, безопасно импортировать их нельзя. Данных LocalStorage для импорта нет.",
  "settings.browser.import.profileLocked":
    "Профиль Chrome используется, согласованный снимок создать не удалось. Закройте Chrome и повторите.",
  "settings.browser.import.localStorageFailed":
    "Не удалось прочитать снимок LocalStorage Chrome. Закройте Chrome и повторите.",
  "settings.browser.import.failed":
    "Не удалось импортировать данные браузера Chrome.",
  "settings.browser.import.success":
    "Импортировано cookie: {cookies}, записей LocalStorage: {entries} с сайтов: {origins}.",
  "settings.browser.import.successWithSkipped":
    "Импортировано cookie: {cookies}, записей LocalStorage: {entries} с сайтов: {origins}; не импортировано cookie: {skipped}.",
  "settings.browser.import.partialCookieProtected":
    "Импортировано cookie: {cookies}, записей LocalStorage: {entries} с сайтов: {origins}; cookie, защищённых Chrome и не импортированных: {skipped}.",
  "settings.browser.import.partialAppBound":
    "Импортировано записей LocalStorage: {entries} с сайтов: {origins}, но cookie Windows App-Bound не импортированы.",
  "settings.browser.import.partialLocalStorage":
    "Импортировано cookie: {cookies}, но часть данных LocalStorage не импортирована. Закройте Chrome перед повтором — это может помочь.",
  "settings.browser.clearCache.title": "Очистить кэш встроенного браузера",
  "settings.browser.clearCache.description":
    "Очистить HTTP-кэш, Cache Storage и service workers, сохранив cookie и локальные данные сайтов.",
  "settings.browser.clearCache.action": "Очистить кэш",
  "settings.browser.clearCache.success": "Кэш встроенного браузера очищен",
  "settings.browser.clearAll.title": "Очистить все данные браузера",
  "settings.browser.clearAll.description":
    "Удалить cookie, данные сайтов и кэш встроенного браузера. Это действие необратимо.",
  "settings.browser.clearAll.action": "Очистить всё",
  "settings.browser.clearAll.success":
    "Все данные встроенного браузера очищены",
  "settings.browser.clear.failed":
    "Не удалось очистить данные встроенного браузера.",
  "settings.browser.clearAll.confirmTitle":
    "Очистить все данные встроенного браузера?",
  "settings.browser.clearAll.confirmDescription":
    "Вы выйдете из сайтов во встроенном браузере, будут удалены cookie, данные сайтов и кэш. Это действие необратимо.",
  "settings.browser.clearAll.confirmAction": "Очистить данные",
  "settings.lightTheme": "Светлая тема кода",
  "settings.lightThemeDescription": "Тема подсветки кода в светлом интерфейсе.",
  "settings.darkTheme": "Тёмная тема кода",
  "settings.darkThemeDescription": "Тема подсветки кода в тёмном интерфейсе.",
  "settings.showLineNumbers": "Показывать номера строк",
  "settings.showLineNumbersDescription":
    "Показывать номера строк в представлениях кода и diff.",
  "settings.wrapLongLines": "Переносить длинные строки",
  "settings.wrapLongLinesDescription":
    "Автоматически переносить длинные строки кода.",
  "settings.fontSize": "Размер шрифта кода",
  "settings.fontSizeDescription":
    "Размер шрифта по умолчанию для блоков кода, предпросмотра файлов и diff.",
  "settings.previewSectionTitle": "Предпросмотр кода",
  "settings.previewLight": "Светлый предпросмотр",
  "settings.previewDark": "Тёмный предпросмотр",
  "settings.previewDescription":
    "Предпросмотр светлой и тёмной тем кода вместе. Тема текущего интерфейса отмечена как активная.",
  "settings.previewBadge.active": "Активна",
  "settings.previewBadge.light": "Светлая",
  "settings.previewBadge.dark": "Тёмная",
  "settings.modelProviderTitle": "Настройки моделей",
  "settings.mcpTitle": "MCP-серверы",
  "settings.mcp.description":
    "Управление конфигурациями MCP-серверов, которые использует Quin Agent.",
  "settings.mcp.trust.action": "Доверять",
  "settings.mcp.trust.revoke": "Отозвать доверие",
  "settings.mcp.trust.deny": "Отклонить",
  "settings.mcp.trust.pending": "Текущее объявление ожидает доверия",
  "settings.mcp.trust.pendingRemote":
    "Текущее объявление ожидает доверия. Чтобы подключиться, подтвердите его в настройках приложения на компьютере.",
  "settings.mcp.trust.trusted": "Текущему объявлению доверяют",
  "settings.mcp.trust.failed":
    "Объявление изменилось или доверие недоступно. Обновите и повторите.",
  "settings.mcp.create.open": "Добавить MCP-сервер",
  "settings.mcp.import.open": "Импорт MCP-серверов из внешних агентов",
  "settings.mcp.import.action": "Импорт",
  "settings.mcp.emptyTitle": "MCP-серверов пока нет",
  "settings.mcp.emptyDescription":
    "Добавьте MCP-сервер, чтобы расширить возможности агента.",
  "settings.mcp.searchPlaceholder": "Поиск MCP-серверов…",
  "settings.mcp.group.local": "Настроенные MCP-серверы",
  "settings.mcp.group.plugin": "MCP-серверы плагинов",
  "settings.remoteSync.open": "Синхронизировать",
  "settings.remoteSync.preflighting":
    "Проверка доступа на запись к удалённому хосту...",
  "settings.remoteSync.preflightTimeout":
    "Проверка записи на удалённый хост не уложилась в {seconds} с. Проверьте удалённое подключение и повторите попытку.",
  "settings.remoteSync.preflightFailed":
    "Удалённая цель недоступна для записи: {path}. {error}",
  "settings.mcp.remoteSync.open": "Синхронизировать MCP",
  "settings.mcp.remoteSync.title":
    "Синхронизировать серверы MCP с удалённой целью",
  "settings.mcp.remoteSync.warningTitle": "Данные MCP и доступность окружения",
  "settings.mcp.remoteSync.warningDescription":
    "Синхронизация копирует конфигурацию локальных пользовательских серверов MCP на удалённый хост. URL серверов MCP по HTTP копируются, а пути файловых серверов MCP переписываются под выбранную удалённую рабочую область, но гарантировать все зависимые данные и возможности системного окружения нельзя. Если сервер MCP недоступен из-за удалённого окружения, разрешений или отсутствующих зависимостей, установите его или добавьте зависимости на удалённом сервере.",
  "settings.mcp.remoteSync.target": "Цель: {target}",
  "settings.mcp.remoteSync.loading": "Загрузка локальных серверов MCP...",
  "settings.mcp.remoteSync.empty":
    "Локальные пользовательские серверы MCP не найдены.",
  "settings.mcp.remoteSync.filteredEmpty":
    "Все локальные пользовательские серверы MCP уже есть на удалённом хосте.",
  "settings.mcp.remoteSync.showExisting":
    "Показать существующие удалённые серверы MCP",
  "settings.mcp.remoteSync.selectAll": "Выбрать все",
  "settings.mcp.remoteSync.start": "Синхронизировать выбранное",
  "settings.mcp.remoteSync.syncing": "Синхронизация серверов MCP...",
  "settings.mcp.remoteSync.existing": "Уже есть на удалённом хосте",
  "settings.mcp.remoteSync.synced": "Синхронизировано",
  "settings.mcp.remoteSync.skipped": "Пропущено",
  "settings.mcp.remoteSync.failed": "Ошибка",
  "settings.mcp.remoteSync.resultEmpty":
    "Результаты синхронизации MCP не получены.",
  "settings.mcp.remoteSync.selectionCount": "Выбрано: {selected}/{total}",
  "settings.mcp.remoteSync.noSelection":
    "Выберите хотя бы один отсутствующий сервер MCP.",
  "settings.plugins.remoteContext":
    "Текущее удалённое рабочее пространство: {target}",
  "settings.plugins.remoteSync.open": "Синхронизировать плагины",
  "settings.plugins.remoteSync.title":
    "Синхронизировать plugin с удалённой целью",
  "settings.plugins.remoteSync.warningTitle":
    "Напоминание об удалённом выполнении",
  "settings.plugins.remoteSync.warningDescription":
    "Синхронизированные plugin могут загружать и запускать Skill, Command, Hook и серверы MCP в удалённом окружении. Plugin из магазина устанавливаются на удалённой цели заново и требуют удалённого доступа к источнику магазина.",
  "settings.plugins.remoteSync.target": "Цель: {target}",
  "settings.plugins.remoteSync.loading": "Загрузка локальных plugin...",
  "settings.plugins.remoteSync.empty":
    "Нет локальных plugin, доступных для удалённой синхронизации.",
  "settings.plugins.remoteSync.filteredEmpty":
    "Все локальные plugin уже есть на удалённом хосте.",
  "settings.plugins.remoteSync.showExisting":
    "Показать существующие удалённые plugin",
  "settings.plugins.remoteSync.selectAll": "Выбрать все",
  "settings.plugins.remoteSync.start": "Синхронизировать выбранное",
  "settings.plugins.remoteSync.syncing": "Синхронизация plugin...",
  "settings.plugins.remoteSync.queued": "В очереди",
  "settings.plugins.remoteSync.existing": "Уже есть на удалённом хосте",
  "settings.plugins.remoteSync.synced": "Синхронизировано",
  "settings.plugins.remoteSync.skipped": "Пропущено",
  "settings.plugins.remoteSync.failed": "Ошибка",
  "settings.plugins.remoteSync.stopped": "Остановлено",
  "settings.plugins.remoteSync.stop": "Остановить синхронизацию",
  "settings.plugins.remoteSync.logTooltip": "Журнал синхронизации",
  "settings.plugins.remoteSync.optionsSummary":
    "Параметры: будет выполнено: {syncable}; требуют ручной настройки на удалённом хосте: {manual}",
  "settings.plugins.remoteSync.resultEmpty":
    "Результаты синхронизации plugin не получены.",
  "settings.plugins.remoteSync.selectionCount": "Выбрано: {selected}/{total}",
  "settings.plugins.remoteSync.noSelection":
    "Выберите хотя бы один отсутствующий plugin.",
  "settings.mcp.remoteContext":
    "Текущее удалённое рабочее пространство: {target}",
  "settings.mcp.plugin.active": "Встроенный",
  "settings.mcp.plugin.activeDescription":
    "Этот MCP-сервер предоставлен включённым плагином и управляется им.",
  "settings.mcp.plugin.connecting": "Подключение",
  "settings.mcp.plugin.connectingDescription":
    "MCP-сервер плагина подключается к среде выполнения.",
  "settings.mcp.plugin.connected": "Подключён",
  "settings.mcp.plugin.connectedDescription":
    "MCP-сервер плагина подключён и доступен.",
  "settings.mcp.plugin.disconnected": "Отключён",
  "settings.mcp.plugin.disconnectedDescription":
    "MCP-сервер плагина загружен, но сейчас не подключён.",
  "settings.mcp.host.active": "Встроен в Host",
  "settings.mcp.host.activeDescription":
    "Quin Work предоставляет этот сервер MCP для plugin {pluginName}. Его идентификатор в среде выполнения управляется хостом.",
  "settings.mcp.plugin.disabled": "Плагин отключён",
  "settings.mcp.plugin.disabledDescription":
    "Этот MCP-сервер встроен в плагин. Включите плагин, чтобы загрузить его.",
  "settings.mcp.plugin.unavailable": "Не загружен",
  "settings.mcp.plugin.unavailableDescription":
    "Плагин объявляет этот MCP-сервер, но сейчас он не загружен. Проверьте диагностику плагина.",
  "settings.mcp.plugin.authorizationRequired": "Требуется авторизация",
  "settings.mcp.plugin.authorizationRequiredDescription":
    "Откройте авторизацию, чтобы завершить подключение MCP-сервера плагина.",
  "settings.mcp.oauth.openAuthorization": "Открыть авторизацию",
  "settings.mcp.statusOnlyUnsupported":
    "Этот Quin Agent не умеет обновлять статус OAuth. Обновите или перезапустите Quin и снова откройте настройки MCP для полного обновления.",
  "settings.mcp.refreshFailed": "Не удалось обновить статус MCP: {error}",
  "settings.mcp.status.toolCount": "Инструментов: {count}",
  "settings.mcp.status.connectedReason": "Подключён и доступен.",
  "settings.mcp.status.connectingReason": "Подключение к среде выполнения MCP.",
  "settings.mcp.status.errorReason": "MCP-сервер не смог подключиться.",
  "settings.mcp.status.disconnectedReason": "MCP-сервер не подключён.",
  "settings.mcp.status.unknownReason": "Статус MCP-сервера недоступен.",
  "settings.mcp.failure.config_invalid":
    "Недопустимая конфигурация MCP. Проверьте настройки сервера.",
  "settings.mcp.failure.runtime_unavailable":
    "Среда выполнения MCP недоступна. Проверьте плагин и локальные зависимости.",
  "settings.mcp.failure.process_start_failed":
    "Не удалось запустить процесс MCP.",
  "settings.mcp.failure.network_unreachable":
    "Не удаётся подключиться к MCP-серверу. Проверьте сеть, прокси и URL сервера.",
  "settings.mcp.failure.connection_timeout":
    "Истекло время подключения к MCP-серверу. Повторите позже.",
  "settings.mcp.failure.protocol_negotiation_failed":
    "Не удалось согласовать протокол MCP. Версия сервера может быть несовместимой. Попробуйте изменить сервер и переключить версию протокола на «Совместимость с Legacy».",
  "settings.mcp.failure.tool_list_failed":
    "Подключение к MCP-серверу установлено, но получить список инструментов не удалось.",
  "settings.mcp.failure.unexpected_disconnect":
    "Подключение MCP неожиданно закрыто.",
  "settings.mcp.failure.oauth_authorization_failed":
    "Авторизация MCP не завершена или истекло время. Авторизуйтесь снова.",
  "settings.mcp.failure.official_origin_untrusted":
    "URL MCP-сервера не прошёл проверку безопасности. Подключение заблокировано.",
  "settings.mcp.failure.not_authenticated":
    "Вы не вошли. Войдите в Quin, чтобы использовать этот MCP-сервер.",
  "settings.mcp.failure.coding_plan_required":
    "У этого аккаунта нет Coding Plan. Купите или настройте Coding Plan, чтобы использовать этот MCP-сервер.",
  "settings.mcp.failure.server_not_found":
    "MCP-сервер не найден. Проверьте конфигурацию плагина или сервера.",
  "settings.mcp.failure.server_unavailable":
    "Сервис MCP временно недоступен. Повторите позже.",
  "settings.mcp.failure.rate_limited":
    "Слишком много запросов MCP. Повторите позже.",
  "settings.mcp.failure.server_internal_error":
    "Внутренняя ошибка сервиса MCP. Повторите позже.",
  "settings.mcp.failure.protocol_error":
    "Ошибка запроса протокола MCP. Клиент и сервер могут быть несовместимы.",
  "settings.mcp.failure.status_unavailable":
    "Не удалось получить статус MCP. Обновите или перезапустите агент.",
  "settings.mcp.failure.connection_failed":
    "Не удалось подключиться к MCP-серверу. Повторите позже.",
  "settings.mcp.failure.technicalDetails": "Подробности",
  "settings.mcp.deleteConfirmTitle": "Удалить MCP-сервер «{name}»?",
  "settings.mcp.deleteConfirmDescription":
    "Это действие необратимо. Конфигурация сервера будет удалена из файла.",
  "settings.mcp.deleteConfirmAction": "Удалить сервер",
  "settings.mcp.form.backToList": "Назад",
  "settings.mcp.form.createTitle": "Новый MCP-сервер",
  "settings.mcp.form.editTitle": "Изменить MCP-сервер",
  "settings.mcp.form.createDescription":
    "Заполните новую конфигурацию MCP и сохраните, чтобы вернуться к списку.",
  "settings.mcp.form.editDescription":
    "Измените текущую конфигурацию MCP и сохраните, чтобы вернуться к списку.",
  "settings.mcp.form.jsonParseError": "Ошибка разбора JSON",
  "settings.mcp.form.envOptional": "Переменные окружения (необязательно)",
  "settings.mcp.form.headersOptional": "Заголовки (необязательно)",
  "settings.mcp.form.mode.form": "Форма",
  "settings.mcp.form.fullConfig": "Полная конфигурация",
  "settings.mcp.form.pasteHintPrefix": "Можно вставить",
  "settings.mcp.form.pasteHintMiddle": "или",
  "settings.mcp.form.pasteHintSuffix": ".",
  "settings.mcp.form.name": "Имя",
  "settings.mcp.form.type": "Тип",
  "settings.mcp.form.timeoutMs": "Таймаут, мс",
  "settings.mcp.form.protocolVersion": "Версия протокола",
  "settings.mcp.form.protocolVersion.auto": "Авто (рекомендуется)",
  "settings.mcp.form.protocolVersion.legacy": "Совместимость с Legacy",
  "settings.mcp.form.protocolVersion.modern": "v2",
  "settings.mcp.form.type.stdio": "stdio (локальная команда)",
  "settings.mcp.form.type.sse": "SSE (Server-Sent Events)",
  "settings.mcp.form.command": "Команда",
  "settings.mcp.form.args": "Аргументы (через пробел)",
  "settings.mcp.form.add": "Добавить",
  "settings.mcpServers.import.open": "Импорт MCP-серверов из внешних агентов",
  "settings.mcpServers.import.title": "Импорт MCP-серверов внешних агентов",
  "settings.mcpServers.import.scanning": "Поиск MCP-серверов для импорта...",
  "settings.mcpServers.import.empty":
    "MCP-серверы для импорта не найдены. Проверьте файлы конфигурации MCP внешних агентов и повторите поиск.",
  "settings.mcpServers.import.summary":
    "Найдено MCP-серверов для импорта: {count}",
  "settings.mcpServers.import.scopeLabel": "Область",
  "settings.mcpServers.import.scope.global": "Глобально",
  "settings.mcpServers.import.scope.project": "Проект",
  "settings.mcpServers.import.scopeEmpty":
    "В этой области MCP-серверы не найдены.",
  "settings.mcpServers.import.selectAll": "Выбрать все",
  "settings.mcpServers.import.clearAll": "Снять все",
  "settings.mcpServers.import.selectionCount": "Выбрано {selected}/{total}",
  "settings.mcpServers.import.expandSource": "Показать MCP-серверы",
  "settings.mcpServers.import.collapseSource": "Скрыть MCP-серверы",
  "settings.mcpServers.import.selectSource":
    "Выбрать все MCP-серверы из этого источника",
  "settings.mcpServers.import.deselectSource":
    "Снять выбор со всех MCP-серверов этого источника",
  "settings.mcpServers.import.itemCount": "MCP-серверов: {count}",
  "settings.mcpServers.import.skipReason.sameNameExists":
    "Сервер уже существует",
  "settings.mcpServers.import.start": "Импортировать выбранные MCP-серверы",
  "settings.mcpServers.import.targetLabel": "Куда импортировать",
  "settings.mcpServers.import.target.global": "Импорт в глобальные",
  "settings.mcpServers.import.target.project": "Импорт в проект",
  "settings.mcpServers.import.importing": "Импорт MCP-серверов в Quin",
  "settings.mcpServers.import.imported": "Импортировано",
  "settings.mcpServers.import.skipped": "Пропущено",
  "settings.mcpServers.import.failed": "Ошибка",
  "settings.mcpServers.import.resultList": "Результаты по MCP-серверам",
  "settings.mcpServers.import.resultEmpty": "Результатов по MCP-серверам нет.",
  "settings.mcpServers.import.finish": "Готово",
  "settings.scope.label": "Область",
  "settings.scope.user": "Пользователь",
  "settings.scope.workspace": "Рабочее пространство",
  "settings.scope.default": "По умолчанию",
  "settings.plugins.scope.inheritedUser":
    "Наследует пользовательское значение по умолчанию",
  "settings.plugins.scope.userDefault":
    "Пользовательское значение по умолчанию",
  "settings.plugins.scope.workspaceOverride":
    "Переопределение в рабочей области",
  "settings.plugins.scope.restoreUserDefault":
    "Восстановить значение пользователя",
  "settings.plugins.scope.restored":
    "Для {plugin} восстановлено значение пользователя",
  "settings.plugins.scope.workspaceHint":
    "Изменения здесь влияют только на это рабочее пространство и переопределяют значение пользователя.",
  "settings.plugins.toggle.enable": "Включить {plugin}",
  "settings.plugins.toggle.disable": "Отключить {plugin}",
  "settings.plugins.toggle.pending": "Обновление {plugin}...",
  "settings.plugins.toggle.enabled": "{plugin} включён",
  "settings.plugins.toggle.disabled": "{plugin} отключён",
  "settings.plugins.toggle.workspaceEnabled":
    "{plugin} включён в этом рабочем пространстве (переопределяет значение пользователя)",
  "settings.plugins.toggle.workspaceDisabled":
    "{plugin} отключён в этом рабочем пространстве (переопределяет значение пользователя)",
  "settings.plugins.toggle.failed":
    "Не удалось обновить {plugin}. Повторите попытку.",
  "settings.modelProviderDescription":
    "Свои провайдеры моделей: после настройки их можно выбрать в чате.",
  "settings.modelProvider.add": "Добавить провайдера",
  "settings.modelProvider.createCustomProvider": "Создать своего провайдера",
  "settings.modelProvider.templateCreateFailed":
    "Не удалось создать провайдера: недопустимая конфигурация личного провайдера",
  "settings.modelProvider.templateCreateRetry": "Повторить",
  "settings.modelProvider.edit": "Изменить",
  "settings.modelProvider.editModel": "Изменить настройки модели",
  "settings.modelProvider.editModelDescription":
    "Изменить контекстное окно этой модели.",
  "settings.modelProvider.delete": "Удалить",
  "settings.modelProvider.save": "Сохранить",
  "settings.modelProvider.providerSaveSuccess": "{provider} сохранён",
  "settings.modelProvider.providerSaving": "Сохранение {provider}",
  "settings.modelProvider.providerSaveFailure":
    "Не удалось сохранить {provider}: {error}",
  "settings.modelProvider.modelSaving": "Сохранение {provider} / {model}",
  "settings.modelProvider.modelSaveSuccess": "{provider} / {model} сохранено",
  "settings.modelProvider.modelDeleting": "Удаление {provider} / {model}",
  "settings.modelProvider.modelDeleteSuccess": "{provider} / {model} удалено",
  "settings.modelProvider.modelDeleteFailure":
    "Не удалось удалить {provider} / {model}: {error}",
  "settings.modelProvider.modelSaveFailure":
    "Не удалось сохранить {provider} / {model}: {error}",
  "settings.modelProvider.cancel": "Отмена",
  "settings.modelProvider.name": "Имя",
  "settings.modelProvider.namePlaceholder": "например, Z.ai GLM",
  "settings.modelProvider.addProviderTitle": "Добавить провайдера моделей",
  "settings.modelProvider.addProviderDescription":
    "Настройте свой API endpoint и начальную модель.",
  "settings.modelProvider.addFromCatalog": "Каталог провайдеров",
  "settings.modelProvider.addPureCustom": "Свой endpoint",
  "settings.modelProvider.catalogProviderSelect": "Выберите провайдера",
  "settings.modelProvider.catalogProviderSearch": "Поиск провайдеров",
  "settings.modelProvider.catalogProviderEmpty": "Провайдеры не найдены",
  "settings.modelProvider.addProviderAction": "Добавить провайдера",
  "settings.modelProvider.templatePickerTitle": "Добавить провайдера",
  "settings.modelProvider.templateGroup.zhipu": "Zhipu",
  "settings.modelProvider.templateGroup.other": "Другие",
  "settings.modelProvider.templatePickerBack": "Назад к сведениям о провайдере",
  "settings.modelProvider.addProviderModelReminder":
    "Добавьте хотя бы одну модель, прежде чем добавлять провайдера.",
  "settings.modelProvider.baseUrl": "Base URL",
  "settings.modelProvider.baseUrlPlaceholder": "https://api.example.com/v1",
  "settings.modelProvider.readOnlyField": "{field} (только чтение)",
  "settings.modelProvider.endpointPath": "Путь endpoint: {format}",
  "settings.modelProvider.apiFormat": "Формат API",
  "settings.modelProvider.apiFormat.chatCompletions":
    "Chat completions (/v1/chat/completions)",
  "settings.modelProvider.apiFormat.responses": "Responses (/responses)",
  "settings.modelProvider.apiFormat.anthropicMessages":
    "Anthropic messages (/anthropic/v1/messages)",
  "settings.modelProvider.apiFormat.short.chatCompletions": "Chat",
  "settings.modelProvider.apiFormat.short.responses": "Responses",
  "settings.modelProvider.apiFormat.short.anthropicMessages": "Anthropic",
  "settings.modelProvider.apiFormat.title.chatCompletions": "Chat completions",
  "settings.modelProvider.apiFormat.title.responses": "Responses",
  "settings.modelProvider.apiFormat.title.googleInteractions":
    "Google Interactions",
  "settings.modelProvider.apiFormat.title.googleGenerateContent":
    "Google generateContent",
  "settings.modelProvider.apiFormat.title.anthropicMessages":
    "Anthropic messages",
  "settings.modelProvider.anthropicEndpoint": "Endpoint Anthropic",
  "settings.modelProvider.anthropicEndpointPlaceholder":
    "например, https://api.anthropic.com",
  "settings.modelProvider.openaiEndpoint": "Endpoint OpenAI",
  "settings.modelProvider.openaiEndpointPlaceholder":
    "например, https://api.openai.com/v1",
  "settings.modelProvider.geminiEndpoint": "Endpoint Gemini",
  "settings.modelProvider.geminiEndpointPlaceholder":
    "например, https://generativelanguage.googleapis.com",
  "settings.modelProvider.endpointNoMatch": "Подходящих endpoint нет",
  "settings.modelProvider.apiKey": "API Key",
  "settings.modelProvider.apiKeyPlaceholder": "Введите API Key",
  "settings.modelProvider.usageQuery.title": "Запрос квоты использования",
  "settings.modelProvider.usageQuery.description":
    "Показывать оставшуюся квоту этого провайдера в строке использования в поле ввода.",
  "settings.modelProvider.usageQuery.enabled": "Включить запрос квоты",
  "settings.modelProvider.usageQuery.reuseApiKey":
    "Автоматически использовать текущий API-ключ",
  "settings.modelProvider.usageQuery.accountOauth":
    "Использовать текущий сеанс учётной записи",
  "settings.modelProvider.usageQuery.dedicatedHint":
    "Для запроса квоты нужны отдельные учётные данные; они хранятся в зашифрованном виде.",
  "settings.modelProvider.usageQuery.placeholder":
    "Настроено; оставьте пустым, чтобы не менять",
  "settings.modelProvider.usageQuery.configured": "Настроено",
  "settings.modelProvider.usageQuery.unverified":
    "Эндпоинт этого провайдера не проверен",
  "settings.modelProvider.usageQuery.save": "Сохранить учётные данные",
  "settings.modelProvider.usageQuery.saving": "Сохранение учётных данных…",
  "settings.modelProvider.usageQuery.saved":
    "Учётные данные для запроса квоты сохранены",
  "settings.modelProvider.usageQuery.saveFailed":
    "Не удалось сохранить учётные данные для запроса квоты: {error}",
  "settings.modelProvider.usageQuery.needAllFields":
    "Заполните все поля учётных данных",
  "settings.modelProvider.usageQuery.test": "Проверить запрос",
  "settings.modelProvider.usageQuery.testing": "Запрос квоты…",
  "settings.modelProvider.usageQuery.testSuccess": "Запрос квоты выполнен",
  "settings.modelProvider.usageQuery.testSucceeded": "Запрос выполнен",
  "settings.modelProvider.usageQuery.testFailed":
    "Проверка не удалась: {error}",
  "settings.modelProvider.usageQuery.unsupported": "Пока недоступно",
  "settings.modelProvider.apiKeyDisabledHint":
    "Задайте API Key, чтобы включить этого провайдера.",
  "settings.modelProvider.getApiKey": "Получить API Key",
  "settings.modelProvider.viewUsage": "Посмотреть использование",
  "settings.modelProvider.useSubscription": "Использовать подписку",
  "settings.modelProvider.or": "или",
  "settings.modelProvider.connectionMode": "Режим подключения",
  "settings.modelProvider.connectionMode.oauth": "OAuth",
  "settings.modelProvider.connectionMode.codingPlan": "Личный тариф",
  "settings.modelProvider.connectionMode.startPlan": "Start Plan",
  "settings.modelProvider.connectionMode.startPlanCount":
    "Start Plan × {count}",
  "settings.modelProvider.connectionMode.switchToStartPlanPrefix": "Перейти на",
  "settings.modelProvider.connectionMode.teamPlan": "Командный тариф",
  "settings.modelProvider.connectionMode.apiKeyBadge": "API",
  "settings.modelProvider.connectionMode.usageBasedApi":
    "API с оплатой по использованию",
  "settings.modelProvider.connectionMode.codingPlanBadge": "Личный",
  "settings.modelProvider.connectionMode.startPlanBadge": "Бесплатно",
  "settings.modelProvider.connectionMode.teamPlanBadge": "Команда",
  "settings.modelProvider.connectionMode.loadFailed":
    "Ошибка настроек подключения",
  "settings.modelProvider.connectionMode.noAvailablePlan":
    "Нет доступного плана",
  "settings.modelProvider.accountProviderConfigMissing":
    "Конфигурация провайдера аккаунта недоступна. Обновите и повторите.",
  "settings.modelProvider.startPlan.login": "Войти",
  "settings.modelProvider.startPlan.status.loginRequired":
    "Войдите, чтобы посмотреть и использовать Start Plan",
  "settings.modelProvider.startPlan.status.expired": "Срок Start Plan истёк",
  "settings.modelProvider.startPlan.status.noPlan": "Нет доступного Start Plan",
  "settings.modelProvider.startPlan.status.loginExpired":
    "Срок входа истёк. Войдите снова.",
  "settings.modelProvider.startPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.startPlan.meta.today": "Сегодня",
  "settings.modelProvider.startPlan.meta.tomorrow": "Завтра",
  "settings.modelProvider.startPlan.quotaSectionTitle": "Пробный план",
  "settings.modelProvider.startPlan.eligibleNewUser": "Новый пользователь",
  "settings.modelProvider.startPlan.preview.unit.tokens": "токенов",
  "settings.modelProvider.startPlan.preview.period.daily": "{unit} в день",
  "settings.modelProvider.startPlan.preview.entitlementSummary.daily":
    "Дневная квота · {details}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.generic":
    "Квота · {details}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.single":
    "{model} {quota}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.each":
    "{models} по {quota}",
  "settings.modelProvider.startPlan.balance.title": "Баланс на сегодня",
  "settings.modelProvider.startPlan.balance.remaining":
    "Осталось токенов: {value}",
  "settings.modelProvider.startPlan.balance.used": "Использовано: {value}",
  "settings.modelProvider.startPlan.highlight.trial.label": "Пробный период",
  "settings.modelProvider.startPlan.highlight.trial.value":
    "5 календарных дней",
  "settings.modelProvider.startPlan.highlight.trial.description":
    "Отсчёт начинается после входа в Quin 3.x.",
  "settings.modelProvider.startPlan.highlight.quota.label": "Дневная квота",
  "settings.modelProvider.startPlan.highlight.quota.value": "3M токенов в день",
  "settings.modelProvider.startPlan.highlight.quota.description":
    "Флагманские модели GLM платформы делят общую пробную квоту 3M токенов в день.",
  "settings.modelProvider.startPlan.highlight.metering.label": "Учёт",
  "settings.modelProvider.startPlan.highlight.metering.value":
    "После использования моделей платформы",
  "settings.modelProvider.startPlan.highlight.metering.description":
    "Учитывается только после использования флагманских моделей GLM платформы.",
  "settings.modelProvider.startPlan.compatibility":
    "Поддерживает BYOK и BYOA. Base URL, формат API и API Key Quin поддерживает автоматически.",
  "settings.modelProvider.codingPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.codingPlan.webview.title": "Улучшить план",
  "settings.modelProvider.codingPlan.webview.authInjectFailed":
    "Не удалось выполнить вход на странице плана. Повторите попытку.",
  "settings.modelProvider.codingPlan.webview.retry": "Повторить",
  "settings.modelProvider.codingPlan.webview.loadFailed":
    "Не удалось загрузить страницу плана.",
  "settings.modelProvider.codingPlan.webview.openWebsite":
    "Купить на официальном сайте",
  "settings.modelProvider.codingPlan.status.loginRequired": "Вход не выполнен",
  "settings.modelProvider.codingPlan.status.disconnected": "Не подключено",
  "settings.modelProvider.codingPlan.status.checking": "Проверка",
  "settings.modelProvider.codingPlan.status.notPurchased":
    "Нет подписки, включится после оформления",
  "settings.modelProvider.codingPlan.status.purchased": "Подписка оформлена",
  "settings.modelProvider.codingPlan.status.unavailable": "Не удалось получить",
  "settings.modelProvider.codingPlan.status.teamExpired":
    "Срок командного плана истёк. Обратитесь к администратору команды.",
  "settings.modelProvider.codingPlan.status.teamUnavailable":
    "Командный план не назначен. Обратитесь к администратору команды.",
  "settings.modelProvider.codingPlan.status.unsupported":
    "Пока не поддерживается",
  "settings.modelProvider.codingPlan.bigmodel.unregisteredHint":
    "Этот аккаунт BigModel ещё не зарегистрирован. Сначала зарегистрируйтесь.",
  "settings.modelProvider.codingPlan.bigmodel.registerAction":
    "Зарегистрироваться",
  "settings.modelProvider.codingPlan.description.disconnected":
    "Подключитесь, чтобы увидеть права Coding Plan.",
  "settings.modelProvider.codingPlan.description.checking":
    "Проверка прав Coding Plan с API Key текущего провайдера.",
  "settings.modelProvider.codingPlan.description.notPurchased":
    "Для текущего API Key или аккаунта активный Coding Plan не найден.",
  "settings.modelProvider.codingPlan.description.purchased":
    "Coding Plan активен и может использоваться этим провайдером.",
  "settings.modelProvider.codingPlan.description.credentialFailed":
    "Не удалось получить ваш план. Войдите снова и повторите.",
  "settings.modelProvider.codingPlan.description.unavailable":
    "Не удалось проверить права Coding Plan. Подключитесь снова и повторите.",
  "settings.modelProvider.codingPlan.description.unsupported":
    "Этот провайдер пока не поддерживает проверку статуса Coding Plan.",
  "settings.modelProvider.codingPlan.login": "Войти в {provider}",
  "settings.modelProvider.codingPlan.connect": "Подключиться к {provider}",
  "settings.modelProvider.codingPlan.purchaseLoginRequiredShort":
    "Войдите для покупки",
  "settings.modelProvider.codingPlan.purchaseConnectRequiredShort":
    "Подключитесь для покупки",
  "settings.modelProvider.codingPlan.disconnect": "Отвязать",
  "settings.modelProvider.codingPlan.subscribe": "Подписаться",
  "settings.modelProvider.codingPlan.upgrade": "Улучшить",
  "settings.modelProvider.codingPlan.renew": "Продлить",
  "settings.modelProvider.codingPlan.currentPlan": "Текущий",
  "settings.modelProvider.codingPlan.purchased": "Куплен",
  "settings.modelProvider.codingPlan.startPlan.expiredBadge": "Истёк",
  "settings.modelProvider.codingPlan.startPlan.expiredAction": "Завершён",
  "settings.modelProvider.codingPlan.cancelUpgrade": "Назад",
  "settings.modelProvider.codingPlan.purchase.title": "Улучшить Coding Plan",
  "settings.modelProvider.codingPlan.purchase.pricingTitle": "Цены",
  "settings.modelProvider.codingPlan.purchase.pricingDescription":
    "Подберите подходящий план и начните программировать с AI.",
  "settings.modelProvider.codingPlan.purchase.moreInfo": "Подробнее",
  "settings.modelProvider.codingPlan.purchase.billingCycleTitle":
    "Выберите период оплаты",
  "settings.modelProvider.codingPlan.purchase.paymentConfirmTitle":
    "Подтверждение оплаты",
  "settings.modelProvider.codingPlan.purchase.paymentTitle": "Оплата",
  "settings.modelProvider.codingPlan.purchase.personal": "Для себя",
  "settings.modelProvider.codingPlan.purchase.team": "Для команд",
  "settings.modelProvider.codingPlan.purchase.individualsSectionTitle":
    "Для частных пользователей",
  "settings.modelProvider.codingPlan.purchase.teamsSectionTitle": "Для команд",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanTitle":
    "Start Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanDescription":
    "Бесплатно попробуйте квоту флагманских моделей GLM платформы.",
  "settings.modelProvider.codingPlan.purchaseBanner.personalTitle":
    "Для частных пользователей",
  "settings.modelProvider.codingPlan.purchaseBanner.personalDescription":
    "Для индивидуальных разработчиков с отдельной квотой Coding Plan.",
  "settings.modelProvider.codingPlan.purchaseBanner.temporarilySoldOut":
    "Временно распродано",
  "settings.modelProvider.codingPlan.purchaseBanner.teamTitle": "Для команд",
  "settings.modelProvider.codingPlan.purchaseBanner.teamDescription":
    "Для совместной работы команды с местами и централизованной оплатой.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamStandardDescription":
    "Для небольших команд, которым нужны общая квота и управление местами.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamAdvancedDescription":
    "Для высоконагруженных команд разработчиков, которым нужны большая квота и гибкие места.",
  "settings.modelProvider.codingPlan.purchase.choosePlan": "Выберите план",
  "settings.modelProvider.codingPlan.purchase.choosePlanDescription":
    "Сначала сравните объём планов. Период оплаты и итоговый платёж подтверждаются далее.",
  "settings.modelProvider.codingPlan.purchase.selectPlan": "Выбрать",
  "settings.modelProvider.codingPlan.purchase.select": "Выбрать",
  "settings.modelProvider.codingPlan.purchase.selected": "Выбран",
  "settings.modelProvider.codingPlan.purchase.fromPrice": "от {price}",
  "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "",
  "settings.modelProvider.codingPlan.purchase.previewLoading":
    "Расчёт суммы платежа",
  "settings.modelProvider.codingPlan.purchase.previewLoadingDescription":
    "Подождите. Для подтверждения и оплаты используются одни и те же платёжные данные.",
  "settings.modelProvider.codingPlan.purchase.previewUnavailableDescription":
    "Сумма платежа недоступна. Вернитесь и снова выберите период оплаты.",
  "settings.modelProvider.codingPlan.purchase.teamTitle": "Командные планы",
  "settings.modelProvider.codingPlan.purchase.teamDescription":
    "Места, общая квота и централизованная оплата появятся позже.",
  "settings.modelProvider.codingPlan.purchase.teamCardDescription":
    "Общая квота, управление местами и централизованная оплата.",
  "settings.modelProvider.codingPlan.purchase.comingSoon": "Скоро",
  "settings.modelProvider.codingPlan.purchase.chooseBillingCycle":
    "Период оплаты для {plan}",
  "settings.modelProvider.codingPlan.purchase.billingCycleDescription":
    "Цены и скидки обновляются перед оплатой. Итоговая сумма подтверждается на шаге оплаты.",
  "settings.modelProvider.codingPlan.purchase.continueToPayment":
    "Перейти к оплате",
  "settings.modelProvider.codingPlan.purchase.summaryPlan": "План",
  "settings.modelProvider.codingPlan.purchase.summaryBillingCycle":
    "Период оплаты",
  "settings.modelProvider.codingPlan.purchase.summaryDueToday":
    "К оплате сегодня",
  "settings.modelProvider.codingPlan.purchase.summaryStatus": "Статус",
  "settings.modelProvider.codingPlan.purchase.servicePeriod":
    "Срок обслуживания",
  "settings.modelProvider.codingPlan.purchase.durationValue":
    "{duration} {unit}",
  "settings.modelProvider.codingPlan.purchase.autoRenewPeriod":
    "Автопродление каждые {period}",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyTitle":
    "Правила продления",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCharge":
    "Подписка продлевается автоматически по цене {price}{unit}, если её не отменить.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyPreview":
    "Итоговые скидки, бонусы и сумма платежа подтверждаются на следующем шаге предпросмотра оплаты.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCancel":
    "Автопродление можно отключить в управлении планом до следующего продления.",
  "settings.modelProvider.codingPlan.purchase.termsAccepted":
    "Я понимаю и принимаю правила продления и условия подписки.",
  "settings.modelProvider.codingPlan.purchase.paymentPreparing":
    "Подготовка оплаты",
  "settings.modelProvider.codingPlan.purchase.securityChecking":
    "Ожидание проверки безопасности",
  "settings.modelProvider.codingPlan.purchase.paymentPolling":
    "Ожидание подтверждения оплаты",
  "settings.modelProvider.codingPlan.purchase.paymentStarted":
    "Завершите оплату на этой странице",
  "settings.modelProvider.codingPlan.purchase.paymentStartedDescription":
    "Не закрывайте эту панель, пока платёжный канал не завершит операцию. До успешной оплаты можно вернуться на страницу подтверждения.",
  "settings.modelProvider.codingPlan.purchase.paymentInProgress": "Идёт оплата",
  "settings.modelProvider.codingPlan.purchase.successTitle":
    "Оплата прошла успешно",
  "settings.modelProvider.codingPlan.purchase.successDescription":
    "Оплата Coding Plan прошла успешно. Статус провайдера обновится после закрытия этой панели.",
  "settings.modelProvider.codingPlan.purchase.successRefreshingDescription":
    "Оплата прошла успешно. Статус плана обновляется; панель можно закрыть — страница провайдера продолжит обновление.",
  "settings.modelProvider.codingPlan.purchase.statusSyncing": "Синхронизация",
  "settings.modelProvider.codingPlan.purchase.statusActive": "Активен",
  "settings.modelProvider.codingPlan.purchase.refreshNow": "Обновить сейчас",
  "settings.modelProvider.codingPlan.purchase.done": "Готово",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeTitle":
    "Назначьте участников командного плана",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeDescription":
    "Добавьте себя или других участников на странице управления командным планом BigModel. После назначения командная квота станет доступна в Quin.",
  "settings.modelProvider.codingPlan.purchase.manageTeamPlan":
    "Управление командным планом",
  "settings.modelProvider.codingPlan.manage": "Управление",
  "settings.modelProvider.planCard.codingPlan": "Coding Plan",
  "settings.modelProvider.planCard.startPlan": "Start Plan",
  "settings.modelProvider.planCard.usage.fiveHour": "Использование за 5 ч",
  "settings.modelProvider.planCard.usage.week": "Использование за 1 нед.",
  "settings.modelProvider.planCard.usage.totalTokens": "Всего токенов",
  "settings.modelProvider.codingPlan.recheck": "Проверить снова",
  "settings.modelProvider.codingPlan.checkingPlans": "Проверка...",
  "settings.modelProvider.codingPlan.switchAccount": "Сменить аккаунт",
  "settings.modelProvider.codingPlan.useApiKeyProvider": "Использовать API Key",
  "settings.modelProvider.codingPlan.nextResetAt": "Сброс квоты: {date}",
  "settings.modelProvider.codingPlan.renewsAt": "Продление: {date}",
  "settings.modelProvider.codingPlan.expiresAt": "Истекает: {date}",
  "settings.modelProvider.startPlan.pendingUntil": "Ожидание до {date}",
  "settings.modelProvider.startPlan.refreshEntitlement": "Обновить доступ",
  "settings.modelProvider.startPlan.expiresAt": "Истекает: {date}",
  "settings.modelProvider.codingPlan.openApiKeyProvider":
    "Открыть BigModel - API Key",
  "settings.modelProvider.codingPlan.plansTitle": "Coding Plan",
  "settings.modelProvider.codingPlan.billingDiscountInfo.open":
    "Подробнее об акции «квота 150%»",
  "settings.modelProvider.codingPlan.audience.personal": "Для частных лиц",
  "settings.modelProvider.codingPlan.audience.enterprise": "Для компаний",
  "settings.modelProvider.codingPlan.period.monthly": "Ежемесячно",
  "settings.modelProvider.codingPlan.period.quarterly": "Ежеквартально",
  "settings.modelProvider.codingPlan.period.yearly": "Ежегодно",
  "settings.modelProvider.codingPlan.unit.usd.month": "/мес.",
  "settings.modelProvider.codingPlan.unit.usd.quarter": "/квартал",
  "settings.modelProvider.codingPlan.unit.usd.year": "/год",
  "settings.modelProvider.codingPlan.unit.cny.month": "/мес.",
  "settings.modelProvider.codingPlan.unit.cny.quarter": "/квартал",
  "settings.modelProvider.codingPlan.unit.cny.year": "/год",
  "settings.modelProvider.codingPlan.monthlyEquivalent":
    "Эквивалентно {price}/мес.",
  "settings.modelProvider.codingPlan.monthlyFlexibleBilling":
    "Гибкая помесячная оплата",
  "settings.modelProvider.codingPlan.providerFormDescription":
    "Эти настройки управляются Coding Plan. Для ручного ввода ключей используйте раздел API Key.",
  "settings.modelProvider.codingPlan.retry": "Повторить",
  "settings.modelProvider.codingPlan.viewPrices": "Посмотреть цены",
  "settings.modelProvider.codingPlan.productsLoading": "Загрузка Coding Plan",
  "settings.modelProvider.codingPlan.productsLoadingDescription":
    "Получаем актуальные тарифы и цены от {provider}.",
  "settings.modelProvider.codingPlan.purchase.authStateError":
    "Не удалось получить статус входа. Повторите попытку.",
  "settings.modelProvider.codingPlan.purchase.authStateRetry":
    "Повторить проверку входа",
  "settings.modelProvider.codingPlan.productsError":
    "Не удалось загрузить тарифы",
  "settings.modelProvider.codingPlan.productsReconnectTitle":
    "Подключитесь, чтобы увидеть тарифы",
  "settings.modelProvider.codingPlan.reconnectToViewPlans": "Переподключить",
  "settings.modelProvider.codingPlan.productsLoginRequired":
    "Переподключите аккаунт {provider}, чтобы обновить цены и доступные тарифы Coding Plan.",
  "settings.modelProvider.codingPlan.purchaseLoginRequired":
    "Переподключите аккаунт и повторите попытку.",
  "settings.modelProvider.codingPlan.productsEmpty": "Нет доступных тарифов",
  "settings.modelProvider.codingPlan.productsEmptyDescription":
    "{provider} не вернул доступных для покупки тарифов Coding Plan для этого аккаунта.",
  "settings.modelProvider.codingPlan.dynamicUnsupportedTitle":
    "Динамические тарифы недоступны",
  "settings.modelProvider.codingPlan.dynamicUnsupportedDescription":
    "Подписка в приложении пока доступна только для Z.ai / BigModel Coding Plan.",
  "settings.modelProvider.codingPlan.priceUnavailable": "Цена недоступна",
  "settings.modelProvider.codingPlan.systemBusy":
    "Система занята. Повторите попытку позже.",
  "settings.modelProvider.codingPlan.subscriptionBusy": "Сервис подписки занят",
  "settings.modelProvider.codingPlan.subscriptionBusyButton": "Система занята",
  "settings.modelProvider.codingPlan.pendingOrder":
    "Есть незавершённый заказ. Завершите или отмените его, прежде чем оформлять новую покупку.",
  "settings.modelProvider.codingPlan.paymentTimeout":
    "Оплата ещё обрабатывается. Проверьте статус Coding Plan после завершения на странице оплаты.",
  "settings.modelProvider.codingPlan.zaiOverseasPaymentRequired":
    "Глобальные тарифы Z.ai оплачиваются через PayPal или официальную страницу оплаты Z.ai, а не через подписание в Alipay.",
  "settings.modelProvider.codingPlan.paypalSetupRequired":
    "Авторизуйте PayPal, чтобы продолжить оплату.",
  "settings.modelProvider.codingPlan.paypalApproveUrlMissing":
    "PayPal не вернул ссылку для подтверждения. Повторите попытку позже.",
  "settings.modelProvider.codingPlan.paypalUnsupported":
    "PayPal не поддерживается для этого аккаунта или региона.",
  "settings.modelProvider.codingPlan.paypalCancelled":
    "Авторизация PayPal отменена. Чтобы повторить, снова выберите PayPal.",
  "settings.modelProvider.codingPlan.paypalSubscribeFailed":
    "Не удалось оформить подписку через PayPal. Убедитесь, что авторизация PayPal завершена, и повторите попытку или оплатите картой.",
  "settings.modelProvider.codingPlan.securityVerificationRequired":
    "Пройдите проверку безопасности, чтобы продолжить покупку.",
  "settings.modelProvider.codingPlan.securityVerificationCancelled":
    "Проверка безопасности отменена.",
  "settings.modelProvider.codingPlan.securityVerificationFailed":
    "Проверка безопасности не пройдена. Повторите попытку чуть позже.",
  "settings.modelProvider.codingPlan.start.loginEnable":
    "Подключить и включить",
  "settings.modelProvider.codingPlan.start.loginTrial": "Подключить Z.ai",
  "settings.modelProvider.codingPlan.start.enabled": "Включено",
  "settings.modelProvider.codingPlan.start.freeBadge": "Бесплатно",
  "settings.modelProvider.codingPlan.start.freeEquityTitle":
    "Начать бесплатный тариф",
  "settings.modelProvider.codingPlan.start.freeEquityDetails":
    "Базовые возможности для программирования доступны после входа.",
  "settings.modelProvider.codingPlan.paymentDialog.title":
    "{product}: тариф с автопродлением",
  "settings.modelProvider.codingPlan.paymentDialog.close":
    "Закрыть окно оплаты",
  "settings.modelProvider.codingPlan.paymentDialog.originalAmount":
    "Цена тарифа",
  "settings.modelProvider.codingPlan.paymentDialog.discountActivity": "Скидка",
  "settings.modelProvider.codingPlan.paymentDialog.currentPlanCredit":
    "Остаток стоимости текущего тарифа",
  "settings.modelProvider.codingPlan.paymentDialog.payAmount": "К оплате",
  "settings.modelProvider.codingPlan.paymentDialog.deductions": "Списания",
  "settings.modelProvider.codingPlan.paymentDialog.alipayScan":
    "Отсканируйте в Alipay для оплаты",
  "settings.modelProvider.codingPlan.paymentDialog.polling":
    "Ожидание подтверждения оплаты",
  "settings.modelProvider.codingPlan.paymentDialog.qrAlt": "QR-код для оплаты",
  "settings.modelProvider.codingPlan.paymentDialog.qrLoading":
    "Создание QR-кода",
  "settings.modelProvider.codingPlan.paymentDialog.qrError":
    "Не удалось создать QR-код. Повторите попытку.",
  "settings.modelProvider.codingPlan.paymentDialog.qrExpired":
    "Срок действия QR-кода истёк",
  "settings.modelProvider.codingPlan.paymentDialog.refreshQr":
    "Обновить QR-код",
  "settings.modelProvider.codingPlan.paymentDialog.tipAutoRenew":
    "Подписка будет автоматически продлеваться по цене {price}/мес.",
  "settings.modelProvider.codingPlan.paymentDialog.tipDeduction":
    "Порядок списания: сначала бонусы, затем баланс, затем Alipay.",
  "settings.modelProvider.codingPlan.paymentDialog.tipPeriodic":
    "Тариф продлевается ежемесячно, пока вы не отмените его в соответствии с условиями обслуживания.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancel":
    "Отключить автопродление можно не позднее чем за 3 дня до даты продления в обзоре тарифа.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelPrefix":
    "Отключить автопродление можно не позднее чем за 3 дня до даты продления в разделе ",
  "settings.modelProvider.codingPlan.paymentDialog.planOverviewLink":
    "обзор тарифа",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelSuffix": ".",
  "settings.modelProvider.codingPlan.paymentDialog.ruleTitle":
    "Правила использования аккаунта",
  "settings.modelProvider.codingPlan.paymentDialog.ruleDescription":
    "Используйте аккаунт с подпиской только в рамках официально разрешённых продуктов. Не передавайте, не одалживайте и не предоставляйте его третьим лицам и не используйте для недобросовестных действий или нарушения правил. При выявлении нарушений платформа может ограничить или заблокировать аккаунт без возврата средств.",
  "settings.modelProvider.codingPlan.paymentDialog.agreement":
    "Оплачивая, вы принимаете условия обслуживания и автопродления подписки. Виртуальные товары после оплаты возврату не подлежат.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethod":
    "Способ обслуживания",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipTitle":
    "Подробнее о способах обслуживания",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipDescription":
    "1. Разовая помесячная покупка доступна только на 1, 3, 6 или 12 месяцев. За 12 месяцев — скидка 10%.\n2. Непрерывная подписка: при автопродлении списание идёт в порядке: бонусный баланс > баланс > Alipay.",
  "settings.modelProvider.codingPlan.enterprise.tier.lite": "Lite",
  "settings.modelProvider.codingPlan.enterprise.tier.pro": "Pro",
  "settings.modelProvider.codingPlan.enterprise.tier.max": "Max",
  "settings.modelProvider.codingPlan.enterprise.configTitle":
    "Настройка командного тарифа",
  "settings.modelProvider.codingPlan.enterprise.packageType": "Тип тарифа",
  "settings.modelProvider.codingPlan.enterprise.packageSeats": "Места в тарифе",
  "settings.modelProvider.codingPlan.enterprise.autoRenewAuthorization":
    "Вы разрешаете нам включить для вас автопродление",
  "settings.modelProvider.codingPlan.enterprise.seatMonthlyPrice":
    "{price} / место / мес.",
  "settings.modelProvider.codingPlan.enterprise.refresh": "Обновить",
  "settings.modelProvider.codingPlan.enterprise.singleSeatPrice":
    "цена за одно место",
  "settings.modelProvider.codingPlan.enterprise.singleSeatFrom":
    "Цена за одно место",
  "settings.modelProvider.codingPlan.enterprise.unitPrice":
    "Цена за одно место",
  "settings.modelProvider.codingPlan.enterprise.seats": "Места",
  "settings.modelProvider.codingPlan.enterprise.seatInputUnit": "мест",
  "settings.modelProvider.codingPlan.enterprise.seatsUnit": "мест",
  "settings.modelProvider.codingPlan.enterprise.duration": "Срок",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.month": "мес.",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.quarter": "кв.",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.year": "г.",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.month":
    "мес.",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.year": "лет",
  "settings.modelProvider.codingPlan.enterprise.durationDiscountOption":
    "Скидка 10%",
  "settings.modelProvider.codingPlan.enterprise.calculating": "Расчёт",
  "settings.modelProvider.codingPlan.enterprise.productsLoadingDescription":
    "Загрузка цен командного тарифа из BigModel.",
  "settings.modelProvider.codingPlan.enterprise.productsEmptyDescription":
    "Сейчас нет доступных командных тарифов.",
  "settings.modelProvider.codingPlan.enterprise.productsError":
    "Не удалось загрузить командные тарифы",
  "settings.modelProvider.codingPlan.enterprise.choosePurchaseMethod":
    "Способ обслуживания",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodDescription":
    "Вы разрешаете нам включить для вас автопродление. Перед подтверждением оплаты выберите способ обслуживания, число мест и срок разовой покупки.",
  "settings.modelProvider.codingPlan.enterprise.continuousDescription":
    "Автоматически продлевается на выбранный расчётный период.",
  "settings.modelProvider.codingPlan.enterprise.oneTimeDescription":
    "Разовая покупка на выбранный срок.",
  "settings.modelProvider.codingPlan.enterprise.unit.monthly": "/ место / мес.",
  "settings.modelProvider.codingPlan.enterprise.unit.quarterly":
    "/ место / квартал",
  "settings.modelProvider.codingPlan.enterprise.unit.yearly": "/ место / год",
  "settings.modelProvider.codingPlan.enterprise.benefitSeats":
    "Доступ для команды по местам",
  "settings.modelProvider.codingPlan.enterprise.benefitBilling":
    "Централизованные счета и оплата",
  "settings.modelProvider.codingPlan.enterprise.benefitQuota":
    "Командная квота на программирование",
  "settings.modelProvider.codingPlan.enterprise.balanceTitle":
    "Списание с баланса",
  "settings.modelProvider.codingPlan.enterprise.useGiftBalance":
    "Использовать бонусный баланс",
  "settings.modelProvider.codingPlan.enterprise.useCashBalance":
    "Использовать баланс",
  "settings.modelProvider.codingPlan.enterprise.currentGiftBalance":
    "Текущий бонусный баланс: {amount}",
  "settings.modelProvider.codingPlan.enterprise.currentCashBalance":
    "Текущий баланс аккаунта: {amount}",
  "settings.modelProvider.codingPlan.enterprise.recharge": "Пополнить",
  "settings.modelProvider.codingPlan.enterprise.giftBalance": "Бонусный баланс",
  "settings.modelProvider.codingPlan.enterprise.cashBalance": "Денежный баланс",
  "settings.modelProvider.codingPlan.enterprise.balanceAvailable":
    "Доступно: {amount}",
  "settings.modelProvider.codingPlan.enterprise.giftBalanceDeduction":
    "Списание с бонусного баланса",
  "settings.modelProvider.codingPlan.enterprise.cashBalanceDeduction":
    "Списание с денежного баланса",
  "settings.modelProvider.codingPlan.enterprise.calculateDescription":
    "Сумма к оплате обновится после расчёта заказа.",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesTitle":
    "Примечания к оплате",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesDescription":
    "Списания с баланса и бонусов рассчитываются BigModel. Для непрерывной подписки требуется минимальная сумма оплаты через сторонний сервис.",
  "settings.modelProvider.codingPlan.enterprise.amountDetails": "Детали суммы",
  "settings.modelProvider.codingPlan.enterprise.seatQuantity": "Места",
  "settings.modelProvider.codingPlan.enterprise.seatCountValue":
    "Мест: {count}",
  "settings.modelProvider.codingPlan.enterprise.orderOriginalAmount":
    "Исходная сумма заказа",
  "settings.modelProvider.codingPlan.enterprise.orderDiscount":
    "Скидка: {discount}",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementPrefix":
    "Я принимаю ",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementLink":
    "Соглашение о покупке командного тарифа",
  "settings.modelProvider.codingPlan.enterprise.cancel": "Отмена",
  "settings.modelProvider.codingPlan.enterprise.confirmPay":
    "Подтвердить и оплатить",
  "settings.modelProvider.codingPlan.enterprise.confirmTitle":
    "Покупка корпоративного тарифа {product}",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.title":
    "Оплата корпоративного тарифа {product}",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipTotal":
    "Сумма в QR-коде — итоговая стоимость за выбранные места и срок.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipDeduction":
    "Списания с баланса и бонусов выполняются согласно подтверждённому расчёту на странице подтверждения оплаты.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipComplete":
    "После успешной оплаты корпоративные цены и доступ к Coding Plan обновятся автоматически.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderTitle":
    "У вас есть неоплаченный заказ",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderDescription":
    "Продолжить с ним? Можно отменить заказ и выбрать новый тариф или продолжить оплату исходного заказа.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderCancel":
    "Отменить заказ",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderContinue":
    "Продолжить оплату",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderProductMissing":
    "Тариф для этого неоплаченного заказа не найден. Обновите список тарифов и повторите попытку.",
  "settings.modelProvider.codingPlan.overseasPayment.title":
    "{product}: глобальная оплата",
  "settings.modelProvider.codingPlan.overseasPayment.description":
    "К оплате: {price}. Выберите PayPal или продолжите на официальной странице оплаты Z.ai.",
  "settings.modelProvider.codingPlan.overseasPayment.paypal": "PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalDescription":
    "Откройте авторизацию PayPal, затем вернитесь сюда, чтобы продолжить.",
  "settings.modelProvider.codingPlan.overseasPayment.paypalAuthorize":
    "Перейти в PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalContinue":
    "Я авторизовал PayPal, продолжить оплату",
  "settings.modelProvider.codingPlan.overseasPayment.selectPaymentMethod":
    "Способ оплаты",
  "settings.modelProvider.codingPlan.overseasPayment.cardPayment":
    "Кредитная / дебетовая карта",
  "settings.modelProvider.codingPlan.overseasPayment.savedCards":
    "Сохранённые карты",
  "settings.modelProvider.codingPlan.overseasPayment.refreshCards":
    "Обновить список карт",
  "settings.modelProvider.codingPlan.overseasPayment.deleteCard":
    "Удалить карту",
  "settings.modelProvider.codingPlan.overseasPayment.cardsLoading":
    "Загрузка сохранённых карт...",
  "settings.modelProvider.codingPlan.overseasPayment.noSavedCards":
    "Сохранённых карт пока нет.",
  "settings.modelProvider.codingPlan.overseasPayment.addCard": "Добавить карту",
  "settings.modelProvider.codingPlan.overseasPayment.changeCard":
    "Сменить карту",
  "settings.modelProvider.codingPlan.overseasPayment.cardExpires":
    "Срок действия {month}/{year}",
  "settings.modelProvider.codingPlan.overseasPayment.cardInformation":
    "Данные карты",
  "settings.modelProvider.codingPlan.overseasPayment.nameOnCard":
    "Имя на карте",
  "settings.modelProvider.codingPlan.overseasPayment.billingAddress":
    "Платёжный адрес",
  "settings.modelProvider.codingPlan.overseasPayment.country": "Страна",
  "settings.modelProvider.codingPlan.overseasPayment.countryRequired":
    "Выберите страну или регион для платёжного адреса.",
  "settings.modelProvider.codingPlan.overseasPayment.addressLine1":
    "Адрес, строка 1",
  "settings.modelProvider.codingPlan.overseasPayment.city": "Город",
  "settings.modelProvider.codingPlan.overseasPayment.postalCode":
    "Почтовый индекс",
  "settings.modelProvider.codingPlan.overseasPayment.payWithCard":
    "Оплатить картой",
  "settings.modelProvider.codingPlan.overseasPayment.saveCard":
    "Сохранить карту",
  "settings.modelProvider.codingPlan.overseasPayment.confirm": "Подтвердить",
  "settings.modelProvider.codingPlan.overseasPayment.amount.originalAmount":
    "Исходная цена",
  "settings.modelProvider.codingPlan.overseasPayment.amount.discountActivity":
    "Скидка",
  "settings.modelProvider.codingPlan.overseasPayment.amount.currentPlanCredit":
    "Зачёт текущего тарифа",
  "settings.modelProvider.codingPlan.overseasPayment.amount.payAmount":
    "К оплате",
  "settings.modelProvider.codingPlan.overseasPayment.amount.deductions":
    "Списания",
  "settings.modelProvider.codingPlan.overseasPayment.addCardBeforeConfirm":
    "Добавьте карту перед подтверждением.",
  "settings.modelProvider.codingPlan.overseasPayment.stripeNotReady":
    "Stripe ещё загружается. Повторите попытку чуть позже.",
  "settings.modelProvider.codingPlan.overseasPayment.cardElementMissing":
    "Поле ввода карты не готово. Обновите страницу и повторите попытку.",
  "settings.modelProvider.codingPlan.overseasPayment.stripe3dsFailed":
    "Проверка Stripe 3DS не пройдена.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePaymentMethodFailed":
    "Ошибка способа оплаты Stripe.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePublishableKeyMissing":
    "Ввод карты через Stripe не настроен в этой сборке.",
  "settings.modelProvider.codingPlan.overseasPayment.close": "Позже",
  "settings.modelProvider.codingPlan.overseasPayment.renewalPolicyTitle":
    "Правила продления",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyTitle":
    "Правила использования аккаунта",
  "settings.modelProvider.codingPlan.overseasPayment.period.month": "месяц",
  "settings.modelProvider.codingPlan.overseasPayment.period.quarter": "квартал",
  "settings.modelProvider.codingPlan.overseasPayment.period.year": "год",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.month":
    "Ежемесячно",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.quarter":
    "Ежеквартально",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.year":
    "Ежегодно",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCharge":
    "Сумма {price} будет списываться автоматически за каждый период ({period}).",
  "settings.modelProvider.codingPlan.overseasPayment.renewalChargeFallback":
    "Последующие продления будут проходить по выбранному циклу подписки. Фактическая сумма продления указывается в счёте на продление.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalDeduction":
    "Оплата списывается сначала с бонусных кредитов, затем с баланса аккаунта и в последнюю очередь с кредитной карты.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalMinimum":
    "Обратите внимание: при списании с кредитной карты действует небольшая минимальная сумма. Если остаток меньше, списание будет округлено до этого минимума.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalRecurring":
    "Списания ({period}) будут продолжаться регулярно, пока вы не отмените подписку в соответствии с Условиями обслуживания.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelPrefix":
    "Отключить автопродление можно не позднее чем за 1 день до даты продления в разделе ",
  "settings.modelProvider.codingPlan.overseasPayment.subscriptionSettingLink":
    "настройки подписки",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelSuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyPrefix":
    "GLM Coding Plan предназначен исключительно для использования подписчиком в рамках ",
  "settings.modelProvider.codingPlan.overseasPayment.supportedProductsLink":
    "официально поддерживаемых продуктов",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyAfterSupportedProducts":
    ". Любая совместная передача, перепродажа, передача прав или доступ третьих лиц строго запрещены. Любое недобросовестное, несанкционированное или нарушающее правила использование может привести к немедленному ограничению или блокировке аккаунта без возврата средств. Соблюдайте наши ",
  "settings.modelProvider.codingPlan.overseasPayment.termsLink": "Условия",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyBetween":
    " и ",
  "settings.modelProvider.codingPlan.overseasPayment.policyLink": "Политику",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicySuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationPrefix":
    "Вы соглашаетесь, что Z.ai спишет с вашей карты указанную сумму сейчас и будет списывать её регулярно согласно вашему тарифу, пока вы не отмените подписку в соответствии с нашими ",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationTermsLink":
    "условиями",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationSuffix": ".",
  "settings.modelProvider.codingPlan.paymentDialog.agreementPrefix":
    "Оплачивая, вы принимаете ",
  "settings.modelProvider.codingPlan.paymentDialog.serviceAgreementLink":
    "Соглашение об обслуживании",
  "settings.modelProvider.codingPlan.paymentDialog.agreementBetween": " и ",
  "settings.modelProvider.codingPlan.paymentDialog.subscriptionAgreementLink":
    "Соглашение о подписке и автопродлении",
  "settings.modelProvider.codingPlan.paymentDialog.agreementSuffix":
    ". Виртуальные товары после оплаты возврату не подлежат.",
  "settings.modelProvider.codingPlan.product.soldOut": "Распродано",
  "settings.modelProvider.codingPlan.product.forbidden":
    "Недоступно для этого аккаунта",
  "settings.modelProvider.codingPlan.product.unavailable": "Недоступно",
  "settings.modelProvider.codingPlan.product.subscribeNow": "Подписаться",
  "settings.modelProvider.codingPlan.product.unavailableTooltipPrefix":
    "Этот тариф недоступен для покупки. ",
  "settings.modelProvider.codingPlan.product.unavailableTooltipLink":
    "подробнее",
  "settings.modelProvider.codingPlan.product.included": "Включено",
  "settings.modelProvider.codingPlan.product.firstPromo":
    "Скидка на первую подписку",
  "settings.modelProvider.codingPlan.product.delay": "Вступает в силу: {time}",
  "settings.modelProvider.codingPlan.zai.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.zai.plan.lite.summary":
    "Базовые лимиты использования",
  "settings.modelProvider.codingPlan.zai.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.zai.plan.pro.summary":
    "Всё из Lite плюс в 5 раз больше лимитов Lite",
  "settings.modelProvider.codingPlan.zai.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.zai.plan.max.summary":
    "Всё из Pro плюс в 20 раз больше лимитов Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.summary":
    "Базовая квота использования",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.summary":
    "Квота ×5 от Lite + все преимущества Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.summary":
    "Квота ×20 от Lite + все преимущества Pro",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail0":
    "Базовый объём использования",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail1":
    "Лёгкие итерации для небольших репозиториев",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail2":
    "Новейшие модели — по мере выхода",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail3":
    "20+ инструментов для программирования",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail0":
    "Объём ×5 от Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail1":
    "Ежедневная разработка в репозиториях среднего размера",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail2":
    "Приоритетный доступ к новейшим моделям",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail3":
    "Подборка инструментов MCP",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail0":
    "Объём ×20 от Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail1":
    "Глубокая работа с крупными и средними репозиториями",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail2":
    "Первым — доступ к новейшим моделям",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail3":
    "Приоритет ресурсов в часы пик",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail0":
    "Базовый объём использования",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail1":
    "Итерации в небольших репозиториях",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail2":
    "Новейшие модели — по мере выхода",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail3":
    "20+ инструментов для программирования",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail0":
    "Объём ×5 от Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail1":
    "Разработка в репозиториях среднего размера",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail2":
    "Приоритетный доступ к моделям",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail3":
    "Подборка инструментов MCP",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail0":
    "Объём ×20 от Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail1":
    "Работа со средними и крупными репозиториями",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail2":
    "Первым — доступ к моделям",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail3":
    "Приоритет в часы пик",
  "settings.modelProvider.enabledStatus": "Включено",
  "settings.modelProvider.enableModel": "Включить",
  "settings.modelProvider.disabledStatus": "Отключено",
  "settings.modelProvider.unavailableStatus": "Не готово",
  "settings.modelProvider.readyStatus": "Готово",
  "settings.modelProvider.enableProvider": "Включить провайдера",
  "settings.modelProvider.disableProvider": "Отключить провайдера",
  "settings.modelProvider.renameProvider": "Переименовать",
  "settings.modelProvider.enableCurrentPlan": "Включить текущий тариф",
  "settings.modelProvider.enableAction": "Включить",
  "settings.modelProvider.disableAction": "Отключить",
  "settings.modelProvider.restoreDefaultAction": "Восстановить по умолчанию",
  "settings.modelProvider.followRecommendedConfig": "Умная настройка",
  "settings.modelProvider.restoreConfig": "Восстановить",
  "settings.modelProvider.resetForm": "Сбросить форму",
  "settings.modelProvider.fieldHelp": "О поле «{field}»",
  "settings.modelProvider.help.contextWindow":
    "Объём контекста, который модель может обработать за раз, в токенах. Quin использует это значение для управления контекстом.\nНе превышайте фактический лимит модели.",
  "settings.modelProvider.help.maxOutputTokens":
    "Максимальное число токенов, которое модель может сгенерировать за один запрос.\nНе превышайте фактический лимит модели.",
  "settings.modelProvider.help.inputModalities":
    "Укажите типы содержимого, которые модель может принимать:\n\n- **Текст**: принимает текст. Обязательно.\n- **Изображения**: принимает изображения.\n- **Видео**: принимает видео.\n- **PDF**: принимает PDF-документы напрямую.",
  "settings.modelProvider.help.outputModalities":
    "Тип содержимого ответов модели. Сейчас поддерживается только текст.",
  "settings.modelProvider.help.capabilities":
    "- **Структурированный вывод**: поддержка ограничений JSON Schema на поля, типы и структуру вывода.\n- **Встроенный веб-поиск**: поддержка встроенного веб-поиска в API модели.\n- **Системные сообщения в ходе диалога**: поддержка вставки системных инструкций во время диалога.\n\nНе включайте возможности, которые модель не поддерживает.",
  "settings.modelProvider.help.reasoningLevelsOrdered":
    "Задайте уровни рассуждения, доступные в чате. **Они должны быть упорядочены от наименьших затрат на рассуждение к наибольшим**.\nНе настраивайте уровни, которые модель не поддерживает.",
  "settings.modelProvider.help.reasoningLevelMapping":
    "Выражение CEL сопоставляет текущий уровень рассуждения `reasoningLevel` с полями запроса к API модели. JSON-объект, возвращаемый выражением, объединяется с телом исходящего запроса.",
  "settings.modelProvider.help.advanced":
    "**MFJS tool schema**: включает совместимость с Moonshot Flavored JSON Schema, которую обычно использует API моделей Kimi от Moonshot. Включайте, только если API модели требует этот формат.",
  "settings.modelProvider.help.followRecommendedConfig":
    "Подбирает рекомендуемую конфигурацию по ID модели, Base URL и формату API. Quin постоянно обновляет рекомендации и автоматически синхронизирует их.\nЕсли вы вручную измените параметр, он перейдёт в ручное управление и перестанет следовать обновлениям рекомендаций; остальные параметры останутся под управлением умной настройки.",
  "settings.modelProvider.modelDefaultsLoaded":
    "Для этой модели подобрана умная настройка",
  "settings.modelProvider.modelConfigIncomplete":
    "Конфигурация модели неполная",
  "settings.modelProvider.models": "Список моделей",
  "settings.modelProvider.modelsEmpty":
    "Модели не настроены. Добавьте модель, чтобы использовать её в чате.",
  "settings.modelProvider.addModel": "Добавить модель",
  "settings.modelProvider.modelId": "ID модели",
  "settings.modelProvider.modelDisplayName": "Отображаемое имя",
  "settings.modelProvider.modelApiFormat.anthropic": "Anthropic messages",
  "settings.modelProvider.modelApiFormat.openaiCompatible":
    "Совместимый с OpenAI",
  "settings.modelProvider.modelApiFormat.openaiResponses": "OpenAI Responses",
  "settings.modelProvider.contextWindow": "Контекстное окно",
  "settings.modelProvider.capabilities": "Возможности модели",
  "settings.modelProvider.capability.text": "Текст",
  "settings.modelProvider.capability.image": "Генерация изображений",
  "settings.modelProvider.capability.video": "Генерация видео",
  "settings.modelProvider.capability.embedding":
    "Векторные представления (embeddings)",
  "settings.modelProvider.capability.stt": "Распознавание речи (ASR)",
  "settings.modelProvider.capability.tts": "Синтез речи (TTS)",
  "settings.modelProvider.capability.ocr": "OCR",
  "settings.modelProvider.capabilityHint":
    "Непроверенные возможности никогда не направляются этому провайдеру; текст включён по умолчанию и его нельзя отключить.",
  "settings.modelProvider.supportsToolCall": "Вызовы инструментов",
  "settings.modelProvider.supportsJsonSchemaOutput": "Структурированный вывод",
  "settings.modelProvider.supportsNativeWebSearch": "Встроенный веб-поиск",
  "settings.modelProvider.supportsMidConversationSystem":
    "Системные сообщения в ходе диалога",
  "settings.modelProvider.requiresMfjsToolSchema": "MFJS tool schema",
  "settings.modelProvider.otherSettings": "Прочие настройки",
  "settings.modelProvider.reasoningLevelOptionSpecJson":
    "JSON спецификации вариантов уровня рассуждения",
  "settings.modelProvider.reasoningLevelsOrdered":
    "Уровни рассуждения (от низкого к высокому)",
  "settings.modelProvider.reasoningLevelAdd": "Добавить уровень рассуждения",
  "settings.modelProvider.reasoningLevelMapping":
    "Сопоставление параметров рассуждения",
  "settings.modelProvider.reasoningLevelDelete": "Удалить уровень рассуждения",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelValues":
    "Уровни рассуждения не могут быть пустыми или повторяться",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelMap":
    "Недопустимое сопоставление параметров рассуждения",
  "settings.modelProvider.pricing": "Цены (учёт затрат)",
  "settings.modelProvider.help.pricing":
    "Укажите цены за единицу по каждой возможности: текст — за миллион token, изображение — за изображение, видео — за секунду, речь — за минуту или за тысячу символов. Пустое поле означает «не настроено» — стоимость показывается как неизвестная, а не 0; явный 0 означает бесплатно.",
  "settings.modelProvider.pricing.hint":
    "Цены используются только для локального учёта затрат и никогда не отправляются провайдеру. Оставьте поля пустыми, чтобы не указывать их.",
  "settings.modelProvider.pricing.currency":
    "Только числа; валюта — та, в которой выставляются счета в вашем развёртывании.",
  "settings.modelProvider.pricing.group.text": "Текст",
  "settings.modelProvider.pricing.group.image": "Генерация изображений",
  "settings.modelProvider.pricing.group.video": "Генерация видео",
  "settings.modelProvider.pricing.group.embedding": "Векторные представления",
  "settings.modelProvider.pricing.group.tts": "Синтез речи (TTS)",
  "settings.modelProvider.pricing.group.stt": "Распознавание речи (STT)",
  "settings.modelProvider.pricing.field.text.inputPerMillionTokens":
    "Ввод (за миллион token)",
  "settings.modelProvider.pricing.field.text.outputPerMillionTokens":
    "Вывод (за миллион token)",
  "settings.modelProvider.pricing.field.text.cachedInputPerMillionTokens":
    "Кешированный ввод (за миллион token, необязательно)",
  "settings.modelProvider.pricing.field.image.perImage": "За изображение",
  "settings.modelProvider.pricing.field.video.perSecond": "За секунду",
  "settings.modelProvider.pricing.field.embedding.inputPerMillionTokens":
    "Ввод (за миллион token)",
  "settings.modelProvider.pricing.field.tts.perMinute":
    "За минуту (нужно хотя бы одно из двух)",
  "settings.modelProvider.pricing.field.tts.perThousandChars":
    "За тысячу символов",
  "settings.modelProvider.pricing.field.stt.perMinute":
    "За минуту (нужно хотя бы одно из двух)",
  "settings.modelProvider.pricing.field.stt.perThousandChars":
    "За тысячу символов",
  "settings.modelProvider.modelMetadata.invalid.pricing":
    "Цены должны быть неотрицательными числами; для текста нужны цены и на ввод, и на вывод",
  "settings.modelProvider.contextWindowBadgeLabel": "Контекстное окно: {value}",
  "settings.modelProvider.advanced": "Расширенные настройки",
  "settings.modelProvider.advancedConfig": "Расширенные настройки",
  "settings.modelProvider.reasoning": "Настройки рассуждения",
  "settings.hooks.advanced": "Дополнительно",
  "settings.modelProvider.maxOutputTokens": "Макс. токенов вывода",
  "settings.modelProvider.inputModalities": "Типы ввода",
  "settings.modelProvider.outputModalities": "Типы вывода",
  "settings.modelProvider.modality.text": "Текст",
  "settings.modelProvider.modality.image": "Изображение",
  "settings.modelProvider.modality.video": "Видео",
  "settings.modelProvider.modality.audio": "Аудио",
  "settings.modelProvider.modality.pdf": "PDF",
  "settings.modelProvider.modelMetadata.invalid.id": "Укажите ID модели",
  "settings.modelProvider.modelMetadata.invalid.kinds":
    "Выберите хотя бы один формат API",
  "settings.modelProvider.modelMetadata.invalid.contextWindow":
    "Контекстное окно должно быть положительным целым числом",
  "settings.modelProvider.modelMetadata.invalid.maxOutputTokens":
    "Макс. токенов вывода должно быть положительным целым числом",
  "settings.modelProvider.modelMetadata.invalid.inputModalities":
    "Текстовый тип ввода обязателен",
  "settings.modelProvider.newProviderName": "Новый провайдер",
  "settings.modelProvider.modelsPlaceholder": "Одно имя модели в строке",
  "settings.modelProvider.modelsCount": "Моделей: {count}",
  "settings.modelProvider.claudeMapping": "Сопоставление моделей Claude",
  "settings.modelProvider.claudeMappingDescription":
    "Выберите подходящую модель для каждого слота моделей Claude",
  "settings.modelProvider.slot.haiku": "Haiku (лёгкие задачи)",
  "settings.modelProvider.slot.sonnet": "Sonnet (общие задачи)",
  "settings.modelProvider.slot.opus": "Opus (сложные задачи)",
  "settings.modelProvider.slot.reasoning": "Reasoning (задачи на рассуждение)",
  "settings.modelProvider.mappingNotSet": "Не задано",
  "settings.modelProvider.presetTitle": "Провайдеры",
  "settings.modelProvider.presetDescription":
    "Встроенные провайдеры Z.ai и BigModel с настройкой через OAuth.",
  "settings.usage.sectionTitle": "Статистика использования",
  "settings.usage.sectionDescription":
    "На основе локальной истории сеансов приложения.",
  "settings.usage.sectionDescriptionRemote":
    "Синхронизируется из API мониторинга выбранного провайдера: реальное использование токенов и инструментов.",
  "settings.usage.remoteTokenHint":
    "Из API использования моделей выбранного провайдера",
  "settings.usage.calls": "Вызовы",
  "settings.usage.toolCallsTotal": "Вызовы инструментов",
  "settings.usage.toolCallsEmpty": "За этот период вызовов инструментов нет",
  "settings.usage.toolCallsUnit": "вызовов",
  "settings.usage.toolChartTitle": "Использование инструментов",
  "settings.usage.toolChartDescription":
    "Из API использования инструментов выбранного провайдера: число вызовов Network Search / Web Reader / Zread.",
  "settings.usage.sourceProvider": "Источник: {provider}",
  "settings.usage.billingBanner.title": "{provider} Coding Plan",
  "settings.usage.billingBanner.description":
    "Подключите аккаунт {provider}, чтобы проверить доступ к Coding Plan, а после покупки или настройки продолжайте программировать в Quin.",
  "settings.usage.billingBanner.compactDescription":
    "Подключите аккаунт {provider} для синхронизации использования.",
  "settings.usage.billingBanner.buy": "Купить Coding Plan",
  "settings.usage.billingBanner.apiKeys": "API-ключи",
  "settings.usage.billingBanner.usageDetails": "Подробности использования",
  "settings.usage.entitlementTitle": "Доступ к Coding Plan",
  "settings.usage.entitlementDescription":
    "Синхронизация уровня тарифа, 5-часового пула запросов, недельной квоты и месячной квоты инструментов из подключённого аккаунта Coding Plan.",
  "settings.usage.entitlementError":
    "Не удалось загрузить доступ к Coding Plan. Повторите попытку позже или проверьте настройки провайдера.",
  "settings.usage.entitlementRemaining": "Использование инструментов",
  "settings.usage.entitlementRealtime":
    "Синхронизировано из API квот провайдера",
  "settings.usage.entitlementHidden": "Провайдер скрыл этот баланс",
  "settings.usage.entitlementPlan": "Активный тариф",
  "settings.usage.entitlementPlanLevel": "Уровень тарифа",
  "settings.usage.entitlementNoPlan": "Нет активного Coding Plan",
  "settings.usage.entitlementExpires": "Истекает: {date}",
  "settings.usage.entitlementResetTime": "Следующий сброс",
  "settings.usage.entitlementTokenUsage":
    "Использовано из 5-часового пула запросов: {percent}",
  "settings.usage.quotaTitle": "Остаток квоты",
  "settings.usage.trendsTitle": "Динамика использования",
  "settings.usage.entitlementFiveHourUsage": "Остаток за 5 часов",
  "settings.usage.entitlementWeeklyUsage": "Остаток за неделю",
  "settings.usage.entitlementMonthlyMcpUsage": "Вызовы инструментов",
  "settings.usage.entitlementServerMcpUsage": "Quin MCP",
  "settings.usage.entitlementResetAt": "Сброс: {time}",
  "settings.usage.entitlementUsageDetails":
    "Подробности использования инструментов",
  "settings.usage.entitlementPromptCap": "5-часовой пул запросов",
  "settings.usage.entitlementPromptCapValue": "Запросов: {value}",
  "settings.usage.entitlementToolCap": "Месячная квота MCP/инструментов",
  "settings.usage.entitlementToolCapValue": "{value}/мес.",
  "settings.usage.entitlementConcurrency": "Приоритет параллельности",
  "settings.usage.entitlementConcurrencyValue": "{value}",
  "settings.usage.entitlementPolicyHint":
    "Значения квот соответствуют текущему руководству по использованию и могут меняться в зависимости от политики платформы.",
  "settings.usage.entitlementLoginRequired": "Требуется вход",
  "settings.usage.entitlementNotConfigured":
    "Нет подключённого аккаунта Z.ai или BigModel Coding Plan для проверки квоты. Сначала подключите аккаунт Coding Plan.",
  "settings.usage.entitlementStatusActive": "Активен",
  "settings.usage.entitlementStatusError": "Ошибка",
  "settings.usage.entitlementStatusLoading": "Загрузка",
  "settings.usage.entitlementStatusLoginRequired": "Требуется вход",
  "settings.usage.entitlementStatusNoPlan": "Нет подписки",
  "settings.usage.entitlementStatusNotConfigured": "Не настроено",
  "settings.usage.range.all": "За всё время",
  "settings.usage.range.7d": "Последние 7 дней",
  "settings.usage.range.30d": "Последние 30 дней",
  "settings.usage.appUsageRangeTitle": "Период",
  "settings.usage.refresh": "Обновить",
  "settings.usage.loadingTitle": "Подсчёт использования",
  "settings.usage.appUsageLoadingDescription":
    "Читаем локальную историю сеансов приложения — это может занять немного времени.",
  "settings.usage.lastRefreshTime": "Последнее обновление: {time}",
  "settings.usage.error":
    "Не удалось загрузить статистику использования. Повторите попытку позже или проверьте сеть и настройки провайдера.",
  "settings.usage.checkApiKey": "Проверить аккаунт",
  "settings.usage.emptyTitle": "Данных об использовании пока нет",
  "settings.usage.emptyDescription":
    "За выбранный период данных об использовании пока нет.",
  "settings.usage.estimationHint": "Оценка по локальной истории сеансов",
  "settings.usage.totalTokens": "Использование токенов",
  "settings.usage.tokenUnit": "токенов",
  "settings.usage.creditUnit": "кредитов",
  "settings.usage.sessions": "Сеансы",
  "settings.usage.messages": "Сообщения",
  "settings.usage.activeDays": "Активные дни",
  "settings.usage.favoriteModel": "Любимая модель",
  "settings.usage.favoriteModelShare": "Доля: {share}",
  "settings.usage.longestSession": "Самый длинный сеанс",
  "settings.usage.totalUsageDuration": "Общее время",
  "settings.usage.activityTitle": "Активность",
  "settings.usage.lifetimeTotalTokens": "Всего токенов",
  "settings.usage.lifetimePeakTokens": "Пик токенов",
  "settings.usage.currentStreak": "Текущая серия",
  "settings.usage.longestStreak": "Лучшая серия",
  "settings.usage.cacheHitRate": "Доля попаданий в кэш",
  "settings.usage.creditsTotal": "Всего кредитов",
  "settings.usage.averageDailyCredits": "Кредитов в день в среднем",
  "settings.usage.peakHour": "Пиковый час",
  "settings.usage.peakHourTokens": "Токенов: {tokens}",
  "settings.usage.unknownModel": "Неизвестная модель",
  "settings.usage.heatmapTitle": "Активность по токенам",
  "settings.usage.heatmapCell":
    "{date}\nТокенов: {tokens} · сообщений: {turns}",
  "settings.usage.heatmapToolCell":
    "{date}\nТокенов: {tokens} · инструментов: {tools}",
  "settings.usage.heatmapWeeklyCell":
    "Неделя {date}\nТокенов: {tokens} · сообщений: {turns}",
  "settings.usage.heatmapWeeklyToolCell":
    "Неделя {date}\nТокенов: {tokens} · инструментов: {tools}",
  "settings.usage.heatmapCumulativeCell":
    "Нарастающим итогом до недели {date}\nТокенов: {tokens} · сообщений: {turns}",
  "settings.usage.heatmapCumulativeToolCell":
    "Нарастающим итогом до недели {date}\nТокенов: {tokens} · инструментов: {tools}",
  "settings.usage.heatmapDescription":
    "Самый активный день: {day}, около {tokens} токенов.",
  "settings.usage.heatmap.intensity": "Пиковая интенсивность",
  "settings.usage.heatmap.less": "Меньше",
  "settings.usage.heatmap.more": "Больше",
  "settings.usage.heatmap.range.daily": "По дням",
  "settings.usage.heatmap.range.weekly": "По неделям",
  "settings.usage.heatmap.range.cumulative": "Накопительно",
  "settings.usage.dailyChartTitle": "График токенов по дням",
  "settings.usage.dailyChartDescription":
    "Динамика использования токенов по дням за {days} дн.",
  "settings.usage.dailyChart.peak": "Пиковый день",
  "settings.usage.dailyChart.max": "Макс.",
  "settings.usage.modelChartTitle": "Использование моделей",
  "settings.usage.modelUsageTitle": "Использование моделей",
  "settings.usage.toolUsageTitle": "Использование инструментов",
  "settings.usage.tokenTotal": "Общее использование токенов",
  "settings.usage.timesUnit": " раз",
  "settings.usage.modelChartDescription":
    "Сейчас наибольшая доля у {model}: около {share}.",
  "settings.usage.modelChart.other": "Другие модели",
  "settings.usage.modelChart.input": "Вход",
  "settings.usage.modelChart.cachedInput": "Кэш",
  "settings.usage.modelChart.uncachedInput": "Без кэша",
  "settings.usage.modelChart.output": "Выход",
  "settings.usage.modelChart.remoteTokens": "Из API использования моделей",
  "settings.usage.duration.day": "д",
  "settings.usage.duration.hour": "ч",
  "settings.usage.duration.minute": "мин",
  "settings.usage.duration.second": "с",
  "settings.usage.dayLabel.mon": "Пн",
  "settings.usage.dayLabel.wed": "Ср",
  "settings.usage.dayLabel.fri": "Пт",
  "settings.modelProvider.presetEmpty":
    "Ещё не синхронизировано. Сначала выполните вход через OAuth.",
  "settings.modelProvider.customTitle": "Пользовательские провайдеры",
  "settings.modelProvider.refresh": "Обновить",
  "settings.modelProvider.reorderProvider":
    "Перетащите, чтобы изменить порядок провайдеров",
  "settings.modelProvider.reorderModel":
    "Перетащите, чтобы изменить порядок моделей",
  "settings.modelProvider.empty":
    "Пользовательских провайдеров моделей пока нет",
  "settings.modelProvider.deleteConfirm": "Удалить «{name}»?",
  "settings.modelProvider.deleteConfirmTitle": "Удалить провайдера «{name}»?",
  "settings.modelProvider.deleteConfirmDescription":
    "Конфигурация пользовательского провайдера будет удалена. Связанные изменения на текущей странице настроек не будут восстановлены автоматически.",
  "settings.modelProvider.deleteConfirmAction": "Удалить провайдера",
  "settings.modelProvider.testModel": "Проверить модель",
  "settings.modelProvider.testModel.enableProviderFirst":
    "Сначала включите провайдера",
  "settings.modelProvider.testModel.providerUnavailable":
    "Этот провайдер сейчас недоступен для проверки подключения.",
  "settings.modelProvider.testModel.modelUnavailable":
    "Эта модель сейчас недоступна для проверки подключения.",
  "settings.modelProvider.testModel.connectingWithIdentity":
    "Проверка {provider} / {model}",
  "settings.modelProvider.testModel.successWithIdentity":
    "{provider} / {model}: подключено",
  "settings.modelProvider.testModel.failed": "Ошибка подключения",
  "settings.modelProvider.testModel.failedWithIdentity":
    "Не удалось подключиться к {provider} / {model}: {reason}",
  "settings.modelProvider.testModel.localWorkspaceUnavailable":
    "Локальное рабочее пространство недоступно для проверки подключения.",
  "settings.modelProvider.testModel.error.auth": "Ошибка аутентификации",
  "settings.modelProvider.testModel.error.model_not_found": "Модель не найдена",
  "settings.modelProvider.testModel.error.rate_limit":
    "Превышен лимит запросов",
  "settings.modelProvider.testModel.error.network": "Ошибка сети",
  "settings.modelProvider.testModel.error.server": "Ошибка сервера",
  "settings.modelProvider.testModel.error.unknown": "Проверка не пройдена",
  "settings.modelProvider.testModel.error.noEndpoint": "Эндпоинт не настроен",
  "settings.skills.title": "Навыки",
  "settings.skills.description":
    "Управление навыками рабочего пространства и пользователя. На включённые навыки можно ссылаться в чате через $skill-name.",
  "settings.skills.searchPlaceholder": "Поиск навыков...",
  "settings.skills.refresh": "Обновить",
  "settings.skills.refreshing": "Обновление...",
  "settings.skills.remoteContext":
    "Текущее удалённое рабочее пространство: {target}",
  "settings.skills.empty": "Навыки не найдены",
  "settings.skills.footerSummary": "Навыков: {total} · включено: {enabled}",
  "settings.skills.noDescription": "Нет описания",
  "settings.skills.group.local": "Навыки рабочего пространства и личные",
  "settings.skills.group.plugin": "Навыки плагинов",
  "settings.skills.filter.label": "Фильтр по источнику",
  "settings.skills.filter.all": "Все",
  "settings.skills.filter.enabled.label": "Фильтр по статусу",
  "settings.resourceFilter.label": "Фильтр по статусу",
  "settings.resourceFilter.all": "Все",
  "settings.resourceFilter.enabled": "Включённые",
  "settings.resourceFilter.disabled": "Отключённые",
  "settings.skills.agent.common": "Общие",
  "settings.skills.copyToCommon": "Копировать в общие",
  "settings.skills.removeFromCommon": "Удалить из общих",
  "settings.skills.copiedToCommon": "Скопировано в общие навыки.",
  "settings.skills.removedFromCommon": "Удалено из общих навыков.",
  "settings.skills.copyFailed": "Не удалось скопировать навык.",
  "settings.skills.removeFailed": "Не удалось удалить навык.",
  "settings.skills.delete.title": "Удалить навык",
  "settings.skills.delete.description":
    "Удалить «{name}»? Папка навыка будет удалена с диска. Это действие нельзя отменить.",
  "settings.skills.agent.glm": "Quin Agent",
  "settings.skills.agent.unknown": "Неизвестный источник",
  "settings.skills.create.open": "Новый навык",
  "settings.skills.create.taskCreateFailed":
    "Не удалось создать задачу для выбранного агента. Проверьте его доступность и повторите попытку.",
  "settings.skills.import.open": "Импорт навыков из внешних агентов",
  "settings.skills.import.action": "Импорт",
  "settings.skills.import.title": "Импорт навыков внешних агентов",
  "settings.skills.import.description":
    "Поиск переиспользуемых навыков в Claude Code, Codex CLI и OpenCode. Импортируются только отсутствующие навыки.",
  "settings.skills.import.scanning": "Поиск навыков для импорта...",
  "settings.skills.import.empty":
    "Навыки для импорта не найдены. Проверьте каталоги навыков внешних агентов и повторите поиск.",
  "settings.skills.import.summary": "Найдено навыков для импорта: {count}",
  "settings.skills.import.scopeLabel": "Область",
  "settings.skills.import.scope.global": "Глобально",
  "settings.skills.import.scope.project": "Проект",
  "settings.skills.import.scopeEmpty": "В этой области навыки не найдены.",
  "settings.skills.import.selectAll": "Выбрать все",
  "settings.skills.import.clearAll": "Снять все",
  "settings.skills.import.selectionCount": "Выбрано {selected}/{total}",
  "settings.skills.import.expandSource": "Показать навыки",
  "settings.skills.import.collapseSource": "Скрыть навыки",
  "settings.skills.import.selectSource":
    "Выбрать все навыки из этого источника",
  "settings.skills.import.deselectSource":
    "Снять выбор со всех навыков этого источника",
  "settings.skills.import.skillCount": "Навыков: {count}",
  "settings.skills.import.skillDetailsEmpty":
    "Сведения о навыках недоступны. Повторите поиск после обновления служб приложения.",
  "settings.skills.import.itemCount": "Навыков: {count}",
  "settings.skills.import.importable": "Можно импортировать",
  "settings.skills.import.skipReason.targetExists": "Каталог существует",
  "settings.skills.import.skipReason.sameNameExists": "Имя занято",
  "settings.skills.import.start": "Импортировать выбранные",
  "settings.skills.import.targetLabel": "Куда импортировать",
  "settings.skills.import.target.global": "Импорт в глобальные",
  "settings.skills.import.target.project": "Импорт в проект",
  "settings.skills.import.modeLabel": "Режим импорта",
  "settings.skills.import.modeHelp": "Справка по режиму импорта",
  "settings.skills.import.mode.copy": "Копирование",
  "settings.skills.import.mode.symlink": "Символьная ссылка",
  "settings.skills.import.mode.copy.description":
    "Полностью копирует каталог навыка в Quin. Последующие изменения в каталоге внешнего агента не синхронизируются автоматически.",
  "settings.skills.import.mode.symlink.description":
    "Создаёт ссылку на каталог навыка внешнего агента. Quin подхватывает изменения в источнике, но навык зависит от доступности исходного пути.",
  "settings.skills.import.importing": "Импорт навыков в Quin",
  "settings.skills.import.imported": "Импортировано",
  "settings.skills.import.skipped": "Пропущено",
  "settings.skills.import.failed": "Ошибка",
  "settings.skills.import.resultList": "Результаты по навыкам",
  "settings.skills.import.resultEmpty": "Результаты по навыкам не получены.",
  "settings.skills.import.completeDescription":
    "Список навыков обновлён. Существующие навыки с теми же именами сохранены.",
  "settings.skills.import.finish": "Готово",
  "settings.skills.remoteSync.open": "Синхронизировать навык",
  "settings.skills.remoteSync.title":
    "Синхронизировать skill с удалённой целью",
  "settings.skills.remoteSync.warningTitle":
    "Данные skill и доступность окружения",
  "settings.skills.remoteSync.warningDescription":
    "Синхронизация переносит локальные пользовательские skill на удалённый хост, но гарантировать все зависимые данные и возможности системного окружения нельзя. Если skill недоступен из-за удалённого окружения, разрешений или отсутствующих зависимостей, установите его или добавьте зависимости на удалённом сервере.",
  "settings.skills.remoteSync.target": "Цель: {target}",
  "settings.skills.remoteSync.loading": "Загрузка локальных skill...",
  "settings.skills.remoteSync.empty":
    "Локальные пользовательские skill не найдены.",
  "settings.skills.remoteSync.filteredEmpty":
    "Доступны только skill, которые уже есть на удалённом хосте. Включите «Показать существующие удалённые skill», чтобы увидеть их.",
  "settings.skills.remoteSync.showExisting":
    "Показать существующие удалённые skill",
  "settings.skills.remoteSync.selectAll": "Выбрать все",
  "settings.skills.remoteSync.clearAll": "Снять весь выбор",
  "settings.skills.remoteSync.start": "Синхронизировать выбранное",
  "settings.skills.remoteSync.syncing": "Синхронизация skill...",
  "settings.skills.remoteSync.existing": "Уже есть на удалённом хосте",
  "settings.skills.remoteSync.expandDescription": "Показать больше",
  "settings.skills.remoteSync.collapseDescription": "Показать меньше",
  "settings.skills.remoteSync.synced": "Синхронизировано",
  "settings.skills.remoteSync.skipped": "Пропущено",
  "settings.skills.remoteSync.failed": "Ошибка",
  "settings.skills.remoteSync.complete": "Синхронизация skill завершена.",
  "settings.skills.remoteSync.selectionCount": "Выбрано: {selected}/{total}",
  "settings.skills.remoteSync.noSelection":
    "Выберите хотя бы один отсутствующий skill.",
  "settings.skills.remoteSync.sizeLimit.selectedContent":
    "Синхронизация не удалась: объём выбранных skill — около {actualSize}, что превышает лимит {maxSize} на одну синхронизацию. Снимите выбор с части skill и повторите попытку. На удалённый хост ничего не записано.",
  "settings.skills.remoteSync.sizeLimit.archive":
    "Синхронизация не удалась: размер созданного архива — около {actualSize}, что превышает лимит {maxSize} на одну синхронизацию. Снимите выбор с части skill и повторите попытку. На удалённый хост ничего не записано.",
  "settings.skills.remoteSync.sizeLimit.extractedContent":
    "Синхронизация не удалась: объём распакованного содержимого skill — около {actualSize}, что превышает удалённый лимит {maxSize}. Снимите выбор с части skill и повторите попытку.",
  "settings.skills.userScopeDesktopOnly":
    "Навыки уровня пользователя на этом этапе доступны только в десктопной версии.",
  "settings.skills.detail.description": "Описание",
  "settings.skills.detail.path": "Путь к файлу",
  "settings.skills.detail.openPath": "Открыть",
  "settings.skills.detail.scope": "Область",
  "settings.skills.detail.status": "Статус",
  "settings.skills.detail.version": "Версия",
  "settings.skills.detail.slug": "Slug",
  "settings.skills.detail.ownerId": "ID владельца",
  "settings.skills.detail.publishedAt": "Опубликовано",
  "settings.skills.detail.enabled": "Включён",
  "settings.skills.detail.disabled": "Отключён",
  "settings.skills.scope.personal": "Личный",
  "settings.skills.scope.plugin": "Плагин",
  "settings.skills.scope.workspaceFallback": "Проект",
  "settings.skills.diagnostics.summary":
    "Диагностика навыков: ошибок — {errorCount}, предупреждений — {warningCount}",
  "settings.skills.diagnostics.expand": "Развернуть диагностику",
  "settings.skills.diagnostics.collapse": "Свернуть диагностику",
  "settings.skills.diagnostics.code.skill_root_not_found":
    "Корневой каталог навыка не найден",
  "settings.skills.diagnostics.code.skill_scan_failed":
    "Не удалось просканировать каталог навыка",
  "settings.skills.diagnostics.code.skill_read_failed":
    "Не удалось прочитать SKILL.md",
  "settings.skills.diagnostics.code.skill_missing_frontmatter":
    "Отсутствует YAML frontmatter",
  "settings.skills.diagnostics.code.skill_invalid_frontmatter":
    "Неверный формат frontmatter",
  "settings.skills.diagnostics.code.skill_missing_name":
    "В frontmatter нет поля `name`",
  "settings.skills.diagnostics.code.skill_invalid_name":
    "`name` может содержать только строчные буквы, цифры и дефисы",
  "settings.skills.diagnostics.code.skill_missing_description":
    "В frontmatter нет поля `description`",
  "settings.skills.diagnostics.code.skill_description_too_long":
    "`description` длиннее 1024 символов",
  "settings.skills.diagnostics.code.skill_unknown_frontmatter":
    "Неизвестный ключ frontmatter",
  "settings.skills.diagnostics.code.skill_duplicate_name":
    "Повторяющееся имя навыка проигнорировано",
  "settings.skills.diagnostics.code.skill_too_large":
    "SKILL.md слишком большой; содержимое обрезано",
  "settings.skills.diagnostics.code.skill_not_found": "Навык не найден",
  "settings.subagents.title": "Субагенты",
  "settings.subagents.description":
    "Управление Markdown-файлами субагентов уровня пользователя, которые использует Quin Agent.",
  "settings.subagents.workspaceScopeUnsupported":
    "Создание и редактирование на уровне рабочего пространства не поддерживается",
  "settings.subagents.searchPlaceholder": "Поиск субагентов...",
  "settings.subagents.empty": "Субагенты не найдены",
  "settings.subagents.addNew": "Новый субагент",
  "settings.subagents.addDescription":
    "Укажите имя, инструменты и системный промпт субагента, затем сохраните, чтобы вернуться к списку.",
  "settings.subagents.edit": "Редактировать субагента",
  "settings.subagents.editDescription":
    "Измените конфигурацию субагента, затем сохраните, чтобы вернуться к списку.",
  "settings.subagents.backToList": "Назад",
  "settings.subagents.openUserAgentsFolder":
    "Открыть папку субагентов пользователя",
  "settings.subagents.noDescription": "Нет описания",
  "settings.subagents.userScopeDesktopOnly":
    "Субагенты уровня пользователя сейчас доступны только в десктопной версии.",
  "settings.subagents.group.user": "Установленные",
  "settings.subagents.group.plugin": "Субагенты плагинов",
  "settings.subagents.group.plugin.hint":
    "Профили плагинов загружаются из включённых плагинов; здесь можно переопределить только модель и уровень рассуждения.",
  "settings.subagents.group.builtIn": "Встроенные субагенты",
  "settings.subagents.group.builtIn.hint":
    "Встроенные профили — значения по умолчанию среды выполнения, их нельзя редактировать здесь.",
  "settings.subagents.scope.builtIn": "Встроенный",
  "settings.subagents.scope.plugin": "Плагин",
  "settings.subagents.scope.workspace": "Рабочее пространство",
  "settings.subagents.scope.label": "Область",
  "settings.subagents.filter.all": "Все",
  "settings.subagents.filter.enabled": "Включённые",
  "settings.subagents.filter.disabled": "Отключённые",
  "settings.subagents.table.name": "Имя",
  "settings.subagents.table.scope": "Область",
  "settings.subagents.table.model": "Модель",
  "settings.subagents.table.tools": "Инструменты",
  "settings.subagents.table.enabled": "Включён",
  "settings.subagents.footerSummary":
    "Субагентов: {total} · включено: {enabled}",
  "settings.subagents.toolsCount": "Инструментов: {count}",
  "settings.subagents.tools.inherit": "Наследовать инструменты",
  "settings.subagents.tools.all": "Все инструменты",
  "settings.subagents.toggleAria": "Переключить {name}",
  "settings.subagents.delete.title": "Удалить субагента",
  "settings.subagents.delete.description":
    "Удалить субагента «{name}»? Это действие нельзя отменить.",
  "settings.subagents.form.description":
    "При сохранении Markdown-профиль уровня пользователя записывается в то же хранилище, которое использует среда выполнения.",
  "settings.subagents.form.name.label": "Имя",
  "settings.subagents.form.name.placeholder": "code-reviewer",
  "settings.subagents.form.description.label": "Описание",
  "settings.subagents.form.description.placeholder":
    "Краткое описание, которое увидит модель",
  "settings.subagents.form.model.label": "Модель",
  "settings.subagents.form.permissionMode.label": "Режим разрешений",
  "settings.subagents.form.maxTurns.label": "Макс. ходов",
  "settings.subagents.form.maxTurns.placeholder": "Наследовать",
  "settings.subagents.form.color.label": "Цвет",
  "settings.subagents.form.tools.label": "Разрешённые инструменты",
  "settings.subagents.form.tools.inheritAll": "Наследовать все",
  "settings.subagents.form.tools.card.title":
    "Определите, какие инструменты может использовать этот субагент.",
  "settings.subagents.form.tools.mode.all": "Все разрешения по умолчанию",
  "settings.subagents.form.tools.mode.custom":
    "Свой список разрешённых инструментов",
  "settings.subagents.form.disallowedTools.label": "Запрещённые инструменты",
  "settings.subagents.form.skills.label": "Навыки",
  "settings.subagents.form.background.label": "Запуск в фоне",
  "settings.subagents.form.background.description":
    "Разрешить субагенту работать как фоновая задача по запросу модели.",
  "settings.subagents.form.injectAgentsMd.label": "Внедрять AGENTS.md",
  "settings.subagents.form.systemPrompt.label": "Системный промпт",
  "settings.subagents.form.systemPrompt.placeholder":
    "Опишите роль и правила этого субагента...",
  "settings.subagents.form.validation.nameLength":
    "Длина должна быть от {min} до {max}",
  "settings.subagents.form.validation.nameCharacters":
    "Допускаются только буквы, цифры и дефисы",
  "settings.subagents.form.validation.descriptionRequired":
    "Описание обязательно",
  "settings.subagents.form.validation.promptRequired":
    "Системный промпт обязателен",
  "settings.subagents.form.validation.modelUnavailable":
    "Перед сохранением выберите доступную модель",
  "settings.subagents.form.validation.thoughtLevelUnavailable":
    "Выберите уровень рассуждения, поддерживаемый этой моделью",
  "settings.subagents.reasoningUnavailable": "Уровень рассуждения недоступен",
  "settings.subagents.model.inherit": "Наследовать",
  "settings.subagents.model.defaultBuiltIn": "По умолчанию",
  "settings.subagents.model.defaultBuiltIn.tooltip":
    "GLM-5.3-Flash того же провайдера, если в сессии GLM-5.4 / GLM-5.3; иначе — как основная модель",
  "settings.subagents.model.followMain": "Как основная модель",
  "settings.subagents.model.defaultMain": "Наследовать по умолчанию",
  "settings.subagents.model.select": "Выбрать модель",
  "settings.subagents.model.main": "Основная",
  "settings.subagents.model.lite": "Lite",
  "settings.subagents.permissionMode.default": "По умолчанию",
  "settings.subagents.permissionMode.acceptEdits": "Принимать правки",
  "settings.subagents.permissionMode.auto": "Авто",
  "settings.subagents.permissionMode.bypassPermissions": "Обход разрешений",
  "settings.subagents.permissionMode.dontAsk": "Не спрашивать",
  "settings.subagents.permissionMode.plan": "Планирование",
  "settings.subagents.color.blue": "Синий",
  "settings.subagents.color.cyan": "Голубой",
  "settings.subagents.color.green": "Зелёный",
  "settings.subagents.color.orange": "Оранжевый",
  "settings.subagents.color.pink": "Розовый",
  "settings.subagents.color.purple": "Фиолетовый",
  "settings.subagents.color.red": "Красный",
  "settings.subagents.color.yellow": "Жёлтый",
  "settings.pluginManaged.badge": "Плагин",
  "settings.pluginManaged.modifyInPlugin":
    "Зарегистрировано плагином. Редактируйте в плагине.",
  "settings.plugins.title": "Плагины",
  "settings.plugin.scope.user": "Пользователь",
  "settings.plugin.scope.workspaces": "Рабочие пространства",
  "settings.plugin.tab.plugins": "Плагины",
  "settings.plugin.tab.mcps": "MCP",
  "settings.plugin.tab.skills": "Навыки",
  "settings.plugin.tab.commands": "Команды",
  "settings.search.clear": "Очистить поиск",
  "settings.searchPlaceholder": "Поиск настроек",
  "settings.searchNoResults": "Подходящих настроек нет",
  "settings.plugin.plugins.installed": "Установленные",
  "settings.plugin.plugins.builtIn": "Встроенные",
  "settings.plugin.mcp.installed": "Установленные",
  "settings.plugin.mcp.plugins": "Плагины",
  "settings.plugin.mcp.pluginsDescription":
    "MCP, предоставляемые установленными плагинами",
  "settings.plugin.mcp.needsAttention": "Требуют внимания",
  "settings.plugin.plugins.searchPlaceholder": "Поиск плагинов…",
  "settings.plugin.plugins.empty": "В этой области плагины не установлены.",
  "settings.plugin.plugins.emptyInstalledTitle": "Плагины не установлены",
  "settings.plugin.plugins.emptyInstalledDescription":
    "Находите и устанавливайте плагины, чтобы добавить MCP, навыки и многое другое.",
  "settings.plugin.plugins.browse": "Обзор plugin",
  "settings.plugin.mcp.emptyInstalledTitle": "MCP-серверы не установлены",
  "settings.plugin.mcp.emptyInstalledDescription":
    "Добавьте сервер вручную или импортируйте существующую конфигурацию.",
  "settings.plugin.mcp.newServer": "Новый MCP-сервер",
  "settings.plugin.mcp.searchEmpty":
    "Нет MCP-серверов, соответствующих запросу",
  "settings.plugin.skills.emptyInstalledTitle": "Навыки не установлены",
  "settings.plugin.skills.installed": "Установленные",
  "settings.plugin.skills.emptyInstalledDescription":
    "Создайте навык или импортируйте его из внешнего агента.",
  "settings.plugin.skills.newSkill": "Новый навык",
  "settings.plugin.skills.searchEmpty": "Нет навыков, соответствующих запросу",
  "settings.plugin.commands.installed": "Установленные",
  "settings.plugin.commands.emptyInstalledTitle": "Команды не установлены",
  "settings.plugin.commands.emptyInstalledDescription":
    "Создайте команду или импортируйте её из внешнего агента.",
  "settings.plugin.commands.searchEmpty": "Нет команд, соответствующих запросу",
  "settings.plugin.hooks.emptyInstalledTitle": "Хуки не установлены",
  "settings.plugin.hooks.emptyInstalledDescription":
    "Создайте хук, чтобы запускать команды при событиях жизненного цикла задачи.",
  "settings.plugin.noWorkspace":
    "Откройте рабочее пространство, чтобы управлять возможностями.",
  "settings.plugin.scopeUnavailableFallback":
    "Это рабочее пространство больше недоступно. Показаны настройки плагинов пользователя.",
  "settings.plugin.edit": "Изменить",
  "settings.plugin.done": "Готово",
  "settings.plugin.add": "Добавить",
  "settings.plugin.new": "Создать",
  "settings.plugin.source.plugin": "Плагин",
  "settings.plugins.description":
    "Включайте и отключайте установленные плагины. Плагины объединяют навыки, команды, хуки и MCP-серверы.",
  "settings.plugins.store.subtitle":
    "Расширяйте Quin Work с помощью skill, команд и серверов MCP из plugin",
  "settings.plugins.store.searchPlaceholder": "Поиск плагинов",
  "settings.plugins.store.searchResults": "Результаты поиска ({count})",
  "settings.plugins.store.searchEmpty": "Нет плагинов, соответствующих запросу",
  "settings.plugins.store.installedStrip": "Установленные",
  "settings.plugins.store.manageInstalled": "Управление плагинами",
  "settings.plugins.store.segment.public": "Публичные",
  "settings.plugins.store.segment.community": "Сообщество",
  "settings.plugins.store.segment.personal": "Личные",
  "settings.plugins.store.communityEmpty": "Плагинов сообщества пока нет",
  "settings.plugins.store.featured": "Рекомендуемые",
  "settings.plugins.store.category.developerTools": "Инструменты разработчика",
  "settings.plugins.store.category.productivity": "Продуктивность",
  "settings.plugins.store.category.utilities": "Утилиты",
  "settings.plugins.store.category.legal": "Право",
  "settings.plugins.store.category.finance": "Финансы",
  "settings.plugins.store.category.template": "Шаблоны",
  "settings.plugins.store.category.other": "Прочее",
  "settings.plugins.store.viewMore": "{names} и ещё {count}",
  "settings.plugins.store.viewMoreFew": "{names}",
  "settings.plugins.store.showLess": "Свернуть",
  "settings.plugins.store.install": "Установить",
  "settings.plugins.store.paidPlanBadge": "Coding Plan",
  "settings.plugins.store.requiresPaidPlan":
    "Этот плагин лучше работает с Coding Plan",
  "settings.plugins.store.tryNow": "Попробовать",
  "settings.plugins.store.sourceMissing":
    "Источник маркетплейса отсутствует. Плагин по-прежнему работает, но обновления недоступны.",
  "settings.plugins.store.menu.label": "Другие действия",
  "settings.plugins.store.menu.enable": "Включить",
  "settings.plugins.store.menu.disable": "Отключить",
  "settings.plugins.store.menu.resetConfig":
    "Восстановить конфигурацию пользователя",
  "settings.plugins.store.back": "Назад",
  "settings.plugins.store.create": "Создать",
  "settings.plugins.store.sources.title": "Источники маркетплейса",
  "settings.plugins.store.sources.empty":
    "Источники маркетплейса пока не зарегистрированы",
  "settings.plugins.store.sources.pluginCount": "Плагинов: {count}",
  "settings.plugins.store.sources.lastUpdated": "Обновлено: {time}",
  "settings.plugins.store.sources.refreshFailed": "Ошибка обновления: {time}",
  "settings.plugins.store.sources.update": "Обновить этот маркетплейс",
  "settings.plugins.store.sources.remove": "Удалить этот маркетплейс",
  "settings.plugins.store.section.mcp": "MCP-серверы",
  "settings.plugins.store.section.skills": "Навыки",
  "settings.plugins.store.section.commands": "Команды",
  "settings.plugins.store.section.agents": "Субагенты",
  "settings.plugins.store.section.hooks": "Хуки",
  "settings.plugins.store.info.title": "Информация",
  "settings.plugins.store.info.developer": "Разработчик",
  "settings.plugins.store.info.category": "Категория",
  "settings.plugins.store.info.version": "Версия",
  "settings.plugins.store.info.website": "Сайт",
  "settings.plugins.store.info.privacyPolicy": "Политика конфиденциальности",
  "settings.plugins.store.info.termsOfService": "Условия использования",
  "settings.plugins.store.personalEmpty":
    "Плагинов из личных источников пока нет. Нажмите «Создать», чтобы добавить источник маркетплейса.",
  "settings.plugins.filter.label": "Фильтр по статусу",
  "settings.plugins.footerSummary": "Плагинов: {total} · включено: {enabled}",
  "settings.plugins.searchPlaceholder": "Поиск плагинов...",
  "settings.plugins.refresh": "Обновить",
  "settings.plugins.refreshing": "Обновление...",
  "settings.plugins.empty": "Плагины не найдены",
  "settings.plugins.noWorkspace":
    "Откройте рабочее пространство, чтобы управлять плагинами.",
  "settings.plugins.source.builtin": "Встроенный",
  "settings.plugins.source.fromMarketplace": "Из {marketplace}",
  "settings.plugins.capability":
    "Навыков: {skills} · команд: {commands} · хуков: {hooks} · MCP: {mcp}",
  "settings.plugins.tab.installed": "Установленные",
  "settings.plugins.tab.marketplace": "Обзор",
  "settings.plugins.installed.title": "Установленные",
  "settings.plugins.marketplaces.title": "Маркетплейсы",
  "settings.plugins.marketplaces.count": "Маркетплейсов: {count}",
  "settings.plugins.marketplaces.source":
    "Репозиторий GitHub, git URL, файл или каталог",
  "settings.plugins.marketplaces.chooseDirectory": "Выбрать каталог",
  "settings.plugins.marketplaces.dropHint":
    "Перетащите сюда файл или папку либо выберите каталог.",
  "settings.plugins.marketplaces.validate": "Проверить маркетплейс",
  "settings.plugins.marketplaces.add": "Добавить маркетплейс",
  "settings.plugins.marketplaces.update": "Обновить маркетплейс",
  "settings.plugins.marketplaces.remove": "Удалить маркетплейс",
  "settings.plugins.marketplaces.empty": "Маркетплейсы не добавлены",
  "settings.plugins.marketplaces.official": "Официальный",
  "settings.plugins.marketplaces.plugins": "Плагинов: {count}",
  "settings.plugins.marketplaces.refreshCatalogHint":
    "Обновите, чтобы загрузить официальный каталог.",
  "settings.plugins.marketplacePlugins.title": "Плагины маркетплейса",
  "settings.plugins.marketplacePlugins.empty":
    "Плагины маркетплейса не найдены",
  "settings.plugins.marketplacePlugins.install": "Установить",
  "settings.plugins.marketplacePlugins.installed": "Установлен",
  "settings.plugins.marketplace.searchPlaceholder":
    "Поиск плагинов, навыков, MCP...",
  "settings.plugins.marketplace.claudeCodePlugins": "Плагины Claude Code",
  "settings.plugins.marketplace.catalogLoading": "Загрузка плагинов…",
  "settings.plugins.marketplace.sourceInfo.label":
    "Сведения об источнике обзора",
  "settings.plugins.marketplace.sourceInfo.title":
    "Обзор использует маркетплейсы на GitHub",
  "settings.plugins.marketplace.sourceInfo.description":
    "Убедитесь, что из этого рабочего пространства доступен GitHub. Если GitHub недоступен, каталоги, сведения и установка плагинов могут не работать.",
  "settings.plugins.marketplace.searchResults": "Найдено плагинов: {count}",
  "settings.plugins.marketplace.groupCount": "Плагинов: {count}",
  "settings.plugins.marketplace.expandGroup": "Показать ещё {count}",
  "settings.plugins.marketplace.showMore": "Показать ещё {count}",
  "settings.plugins.marketplace.hiddenInstalledCount": "+ещё {count}",
  "settings.plugins.installedMarketplace.title": "Установлено из маркетплейсов",
  "settings.plugins.installedMarketplace.uninstall": "Удалить плагин",
  "settings.plugins.detail.uninstall": "Удалить",
  "settings.plugins.detail.update": "Обновить",
  "settings.plugins.detail.updateAvailable": "Доступно обновление → v{version}",
  "settings.plugins.detail.versionChanged": "Доступна другая версия",
  "settings.plugins.detail.updateNewSessionsNote":
    "Вступит в силу в новых сеансах",
  "settings.plugins.checkForUpdates": "Проверить обновления",
  "settings.plugins.checkForUpdates.found":
    "Доступно обновлений плагинов: {count}",
  "settings.plugins.checkForUpdates.none":
    "Все установленные плагины обновлены",
  "settings.plugins.list.updateAvailable": "Обновить",
  "settings.plugins.workspaceTrust.pending": "Ожидает доверия",
  "settings.plugins.workspaceTrust.pendingHint":
    "Этот плагин задан в конфигурации проекта и не загружается, пока вы ему не доверитесь. После этого новые сеансы запускают его хуки, MCP-серверы, навыки, команды и агентов.",
  "settings.plugins.workspaceTrust.pendingReason":
    "Плагин проекта, ещё не доверенный",
  "settings.plugins.workspaceTrust.pendingRemote":
    "Ожидает доверия на компьютере",
  "settings.plugins.workspaceTrust.remoteReadOnly":
    "Доверие плагинам проекта задаётся только на компьютере",
  "settings.plugins.workspaceTrust.trust": "Доверять",
  "settings.plugins.workspaceTrust.revoke": "Отозвать доверие",
  "settings.plugins.workspaceTrust.trusted":
    "Плагину {plugin} выдано доверие. Он загрузится в новых сеансах.",
  "settings.plugins.workspaceTrust.revoked":
    "Доверие к {plugin} отозвано; в новых сеансах он не загружается",
  "settings.plugins.workspaceTrust.changed":
    "Объявления плагина {plugin} изменились. Проверьте их и доверьтесь снова.",
  "settings.plugins.workspaceTrust.changedCount": "{count} шт.",
  "settings.plugins.workspaceTrust.failed":
    "Не удалось доверить плагину {plugin}",
  "settings.plugins.workspaceTrust.partialFailed":
    "Не удалось доверить: {failed}",
  "settings.plugins.workspaceTrust.trustAll": "Доверять всем",
  "settings.plugins.workspaceTrust.trustAllDone":
    "Доверие выдано для плагинов: {count}. Применится в новых сеансах",
  "settings.plugins.workspaceTrust.inventory":
    "Ожидают доверия плагинов проекта: {count}",
  "settings.plugins.workspaceTrust.revokeConfirmTitle":
    "Отозвать доверие к {plugin}?",
  "settings.plugins.workspaceTrust.revokeConfirmDescription":
    "После отзыва плагин не будет загружаться в новых сеансах: его хуки, MCP, навыки, команды и агенты перестанут работать. Доверие можно выдать снова.",
  "settings.plugins.list.versionChanged": "Изменён",
  "settings.plugins.restore": "Восстановить",
  "settings.plugins.restorableBuiltins.title":
    "Восстановить встроенные плагины",
  "settings.plugins.uninstall.confirmTitle": "Удалить {name}?",
  "settings.plugins.uninstall.confirmDescription":
    "Будут удалены кэшированные файлы плагина, его каталог данных и вся сохранённая конфигурация. Это действие нельзя отменить.",
  "settings.plugins.uninstall.confirm": "Удалить",
  "settings.plugins.detail.empty":
    "Выберите плагин, чтобы увидеть подробности.",
  "settings.plugins.detail.enabled": "Включён",
  "settings.plugins.detail.disabled": "Отключён",
  "settings.plugins.detail.notInstalled": "Не установлен",
  "settings.plugins.detail.components": "Компоненты",
  "settings.plugins.detail.description": "Описание",
  "settings.plugins.detail.source": "Источник",
  "settings.plugins.detail.sourceFrom": "Из {source}",
  "settings.plugins.detail.details": "Подробности",
  "settings.plugins.detail.warnings": "Предупреждения",
  "settings.plugins.detail.items": "Элементов: {count}",
  "settings.plugins.detail.installation": "Установка",
  "settings.plugins.detail.status": "Статус",
  "settings.plugins.detail.moreDetails": "Расширенные сведения",
  "settings.plugins.detail.componentsEmpty": "Нет компонентов",
  "settings.plugins.detail.componentsWhenEnabled":
    "Включите плагин, чтобы увидеть его компоненты.",
  "settings.plugins.detail.component.agent": "Агенты",
  "settings.plugins.detail.component.command": "Команды",
  "settings.plugins.detail.component.skill": "Навыки",
  "settings.plugins.detail.component.hook": "Хуки",
  "settings.plugins.detail.component.mcp": "MCP-серверы",
  "settings.plugins.detail.component.lsp": "LSP-серверы",
  "settings.plugins.detail.component.unknown": "Компоненты недоступны",
  "settings.plugins.detail.configuration": "Конфигурация",
  "settings.plugins.detail.hooks": "Хуки",
  "settings.plugins.detail.hook.async": "Асинхронно",
  "settings.plugins.detail.hook.command": "Команда",
  "settings.plugins.detail.hook.defaultMatcher": "Матчер по умолчанию",
  "settings.plugins.detail.hook.diagnosticOnly": "Только диагностика",
  "settings.plugins.detail.hook.runnable": "Исполняемый",
  "settings.plugins.detail.hook.shell": "Shell",
  "settings.plugins.detail.hook.sourcePath": "Источник",
  "settings.plugins.detail.hook.statusMessage": "Статус",
  "settings.plugins.detail.hook.timeout": "Тайм-аут",
  "settings.plugins.detail.hook.timeoutMs": "Тайм-аут",
  "settings.plugins.detail.mcpServers": "MCP-серверы",
  "settings.plugins.detail.uiContributions": "Вклад в интерфейс",
  "settings.plugins.detail.uiContributions.description":
    "Записи только для чтения, которые plugin объявляет в манифесте (plugin.json → ui.settingsSections). Хост отрисовывает их встроенными компонентами; plugin не могут внедрять скрипты, стили или HTML.",
  "settings.plugins.detail.rootPath": "Корневой путь",
  "settings.plugins.detail.installPath": "Путь установки",
  "settings.plugins.detail.installedAt": "Установлено",
  "settings.plugins.detail.none": "Нет",
  "settings.plugins.detail.hooksUnavailable":
    "Текущий протокол плагинов не предоставляет сведения о хуках.",
  "settings.plugins.detail.installForFullDetails":
    "Установите плагин, чтобы увидеть полный список компонентов, когда среда выполнения его предоставит.",
  "settings.plugins.marketplace.allMarketplaces": "Все маркетплейсы",
  "settings.plugins.marketplace.sectionTitle": "Обзор плагинов",
  "settings.plugins.marketplace.back": "Назад",
  "settings.plugins.marketplace.get": "Получить",
  "settings.plugins.marketplace.installing": "Установка…",
  "settings.plugins.marketplace.componentsLoading": "Загрузка компонентов…",
  "settings.plugins.marketplace.componentsError":
    "Не удалось загрузить список компонентов. Показаны только доступные сведения.",
  "settings.plugins.marketplace.componentsRetry": "Повторить",
  "settings.plugins.marketplace.componentsEmpty":
    "Плагин не объявляет компоненты, или их не удалось прочитать.",
  "settings.plugins.config.title": "Конфигурация",
  "settings.plugins.config.required": "Обязательно",
  "settings.plugins.config.save": "Сохранить конфигурацию",
  "settings.plugins.config.showSecret": "Показать секрет",
  "settings.plugins.config.hideSecret": "Скрыть секрет",
  "settings.plugins.config.clearSecret": "Удалить сохранённый секрет",
  "settings.plugins.config.undoClearSecret": "Оставить сохранённый секрет",
  "settings.plugins.config.restoreOption":
    "Восстановить унаследованное значение",
  "settings.plugins.config.undoRestoreOption":
    "Оставить переопределение рабочего пространства",
  "settings.plugins.config.sensitiveUnavailable":
    "Для настройки этого значения требуется защищённое хранилище.",
  "settings.plugins.import.open": "Импорт плагинов из внешних агентов",
  "settings.plugins.import.title": "Импорт плагинов внешних агентов",
  "settings.plugins.import.scanning": "Поиск плагинов для импорта...",
  "settings.plugins.import.empty":
    "Плагины для импорта не найдены. Проверьте каталоги плагинов внешних агентов и повторите поиск.",
  "settings.plugins.import.summary": "Найдено плагинов для импорта: {count}",
  "settings.plugins.import.scopeLabel": "Область",
  "settings.plugins.import.scope.global": "Глобально",
  "settings.plugins.import.scope.project": "Проект",
  "settings.plugins.import.scopeEmpty": "В этой области плагины не найдены.",
  "settings.plugins.import.selectAll": "Выбрать все",
  "settings.plugins.import.clearAll": "Снять все",
  "settings.plugins.import.selectionCount": "Выбрано {selected}/{total}",
  "settings.plugins.import.expandSource": "Показать плагины",
  "settings.plugins.import.collapseSource": "Скрыть плагины",
  "settings.plugins.import.selectSource":
    "Выбрать все плагины из этого источника",
  "settings.plugins.import.deselectSource":
    "Снять выбор со всех плагинов этого источника",
  "settings.plugins.import.itemCount": "Плагинов: {count}",
  "settings.plugins.import.skipReason.targetExists": "Каталог существует",
  "settings.plugins.import.skipReason.sameNameExists": "Плагин существует",
  "settings.plugins.import.start": "Импортировать выбранные",
  "settings.plugins.import.targetLabel": "Куда импортировать",
  "settings.plugins.import.target.global": "Импорт в глобальные",
  "settings.plugins.import.target.project": "Импорт в проект",
  "settings.plugins.import.modeLabel": "Режим импорта",
  "settings.plugins.import.modeHelp": "Справка по режиму импорта",
  "settings.plugins.import.mode.copy": "Копирование",
  "settings.plugins.import.mode.symlink": "Символьная ссылка",
  "settings.plugins.import.mode.copy.description":
    "Полностью копирует каталог плагина в Quin и регистрирует его в plugins.dirs. Последующие изменения в каталоге внешнего агента не синхронизируются автоматически.",
  "settings.plugins.import.mode.symlink.description":
    "Создаёт ссылку на каталог плагина внешнего агента и регистрирует её в plugins.dirs. Quin подхватывает изменения в источнике, но плагин зависит от доступности исходного пути.",
  "settings.plugins.import.importing": "Импорт плагинов в Quin",
  "settings.plugins.import.imported": "Импортировано",
  "settings.plugins.import.skipped": "Пропущено",
  "settings.plugins.import.failed": "Ошибка",
  "settings.plugins.import.resultList": "Результаты по плагинам",
  "settings.plugins.import.resultEmpty": "Результаты по плагинам не получены.",
  "settings.plugins.import.finish": "Готово",
  "settings.commands.title": "Команды",
  "settings.commands.description":
    "Управление файлами команд .md для Quin Agent. Команды вызываются в чате через /command-name.",
  "settings.commands.sourceFilterLabel": "Фильтр по источнику",
  "settings.commands.source.quinAgent": "Quin Work Agent",
  "settings.commands.add": "Создать",
  "settings.commands.addNew": "Новая команда",
  "settings.commands.addDescription":
    "Укажите имя и промпт команды, затем сохраните, чтобы вернуться к списку.",
  "settings.commands.edit": "Редактировать команду",
  "settings.commands.editDescription":
    "Измените команду и сохраните, чтобы вернуться к списку.",
  "settings.commands.backToList": "Назад",
  "settings.commands.delete.title": "Удалить команду",
  "settings.commands.delete.description":
    "Удалить команду «{name}»? Это действие нельзя отменить.",
  "settings.commands.empty": "Нет пользовательских команд",
  "settings.commands.searchPlaceholder": "Поиск команд...",
  "settings.commands.group.local": "Пользовательские команды",
  "settings.commands.group.plugin": "Команды плагинов",
  "settings.commands.openUserCommandsFolder":
    "Открыть папку пользовательских команд",
  "settings.commands.noDescription": "Нет описания",
  "settings.commands.form.name.label": "Имя",
  "settings.commands.form.name.placeholder": "my-command",
  "settings.commands.form.description.label": "Описание (необязательно)",
  "settings.commands.form.description.placeholder":
    "Краткое описание в списке команд",
  "settings.commands.form.argumentHint.label":
    "Подсказка по аргументам (необязательно)",
  "settings.commands.form.argumentHint.placeholder": "например, <file-path>",
  "settings.commands.form.prompt.label": "Промпт",
  "settings.commands.form.prompt.placeholder":
    "Напишите промпт, который будет отправлен при вызове команды...",
  "settings.commands.form.validation.nameLength":
    "Длина должна быть от {min} до {max}",
  "settings.commands.form.validation.nameCharacters":
    "Допускаются только буквы, цифры, дефисы и подчёркивания",
  "settings.commands.form.validation.promptRequired": "Промпт обязателен",
  "settings.commands.import.open": "Импорт команд из внешних агентов",
  "settings.commands.import.action": "Импорт",
  "settings.commands.import.title": "Импорт команд внешних агентов",
  "settings.commands.import.scanning": "Поиск команд для импорта...",
  "settings.commands.import.empty":
    "Команды для импорта не найдены. Проверьте каталоги команд внешних агентов и повторите поиск.",
  "settings.commands.import.summary": "Найдено команд для импорта: {count}",
  "settings.commands.import.scopeLabel": "Область",
  "settings.commands.import.scope.global": "Глобально",
  "settings.commands.import.scope.project": "Проект",
  "settings.commands.import.scopeEmpty": "В этой области команды не найдены.",
  "settings.commands.import.selectAll": "Выбрать все",
  "settings.commands.import.clearAll": "Снять все",
  "settings.commands.import.selectionCount": "Выбрано {selected}/{total}",
  "settings.commands.import.expandSource": "Показать команды",
  "settings.commands.import.collapseSource": "Скрыть команды",
  "settings.commands.import.selectSource":
    "Выбрать все команды из этого источника",
  "settings.commands.import.deselectSource":
    "Снять выбор со всех команд этого источника",
  "settings.commands.import.itemCount": "Команд: {count}",
  "settings.commands.import.skipReason.targetExists": "Файл существует",
  "settings.commands.import.skipReason.sameNameExists": "Имя занято",
  "settings.commands.import.start": "Импортировать выбранные",
  "settings.commands.import.targetLabel": "Куда импортировать",
  "settings.commands.import.target.global": "Импорт в глобальные",
  "settings.commands.import.target.project": "Импорт в проект",
  "settings.commands.import.modeLabel": "Режим импорта",
  "settings.commands.import.modeHelp": "Справка по режиму импорта",
  "settings.commands.import.mode.copy": "Копирование",
  "settings.commands.import.mode.symlink": "Символьная ссылка",
  "settings.commands.import.mode.copy.description":
    "Копирует файл команды в Quin. Последующие изменения в файле внешнего агента не синхронизируются автоматически.",
  "settings.commands.import.mode.symlink.description":
    "Создаёт ссылку на файл команды внешнего агента. Quin подхватывает изменения в источнике, но команда зависит от доступности исходного пути.",
  "settings.commands.import.importing": "Импорт команд в Quin",
  "settings.commands.import.imported": "Импортировано",
  "settings.commands.import.skipped": "Пропущено",
  "settings.commands.import.failed": "Ошибка",
  "settings.commands.import.resultList": "Результаты по командам",
  "settings.commands.import.resultEmpty": "Результаты по командам не получены.",
  "settings.commands.import.finish": "Готово",
  "settings.hooks.review.trust": "Доверять",
  "settings.hooks.review.notice":
    "Хуки могут выполняться вне песочницы, поэтому просим проверить недавно установленные или изменённые хуки",
  "settings.hooks.review.worktreeNotice":
    "Доверие применяется к исходному репозиторию {path} и его worktree",
  "settings.hooks.review.unavailable":
    "Это подключение не может доверять этому хуку.",
  "settings.hooks.review.reason.review_superseded":
    "Проверка обновлена — подтвердите ещё раз",
  "settings.hooks.review.reason.snapshot_mismatch":
    "Конфигурация хука изменилась — требуется проверка",
  "settings.hooks.review.reason.bundle_changed":
    "Конфигурация хука изменилась — требуется проверка",
  "settings.hooks.review.scriptUnavailable":
    "Скрипт отсутствует или не читается",
  "settings.hooks.review.reason.config_unreadable":
    "Не удалось прочитать конфигурацию хука",
  "settings.hooks.review.reason.config_write_failed":
    "Не удалось записать конфигурацию хука",
  "settings.hooks.review.reason.config_rebuild_failed":
    "Не удалось пересобрать конфигурацию хука",
  "settings.hooks.review.reason.trust_store_corrupt":
    "Хранилище доверия повреждено — требуется проверка",
  "settings.hooks.review.reason.blocked_by_policy": "Заблокировано политикой",
  "settings.hooks.review.reason.policy_requires_pretrust":
    "Политика требует заранее установленного доверия",
  "settings.hooks.review.reason.interaction_timeout": "Время проверки истекло",
  "settings.hooks.review.reason.host_unavailable":
    "Это подключение не может проверить этот хук",
  "settings.hooks.review.reason.rejected": "Запрос отклонён",
  "settings.hooks.title": "Хуки",
  "settings.workspaceFileSearch.title": "Область поиска в рабочем пространстве",
  "settings.workspaceFileSearch.description":
    "Редактируйте правила .quinignore (синтаксис gitignore), ограничивающие поиск файлов в рабочем пространстве. Вступают в силу при следующем поиске после сохранения.",
  "settings.workspaceFileSearch.templateHint":
    "Файла .quinignore пока нет: ниже показан исходный вариант (копия .gitignore + исключения по умолчанию); в рабочее пространство он будет записан только после сохранения.",
  "settings.workspaceFileSearch.editorLabel":
    "Редактор правил исключения для поиска в рабочем пространстве",
  "settings.workspaceFileSearch.save": "Сохранить",
  "settings.workspaceFileSearch.saved":
    "Сохранено; вступит в силу при следующем поиске",
  "settings.workspaceFileSearch.saveFailed":
    "Не удалось сохранить; проверьте логи",
  "settings.workspaceFileSearch.loadFailed":
    "Не удалось загрузить правила исключения; проверьте логи",
  "settings.workspaceFileSearch.resync": "Синхронизировать из .gitignore",
  "settings.workspaceFileSearch.restoreDefaults":
    "Восстановить правила по умолчанию",
  "settings.workspaceFileSearch.transformFailed":
    "Не удалось применить операцию с разделом; проверьте логи",
  "settings.workspaceFileSearch.reveal": "Показать расположение файла",
  "settings.workspaceFileSearch.revealHint":
    "Сначала сохраните; .quinignore находится в корне рабочего пространства",
  "settings.workspaceFileSearch.unsaved": "Несохранённые изменения",
  "settings.workspaceFileSearch.noWorkspace":
    "Рабочее пространство не открыто, поэтому правила исключения для поиска настроить нельзя.",
  "settings.hooks.description":
    "Управление хуками жизненного цикла задачи для автоматического выполнения команд при определённых событиях.",
  "settings.hooks.enabled": "Включён",
  "settings.hooks.disabled": "Отключён",
  "settings.hooks.scopeUnknown": "Область неизвестна",
  "settings.hooks.plugin.trustRequired": "Не авторизовано",
  "settings.hooks.plugin.authorize": "Авторизовать hook",
  "settings.hooks.plugin.revoke": "Отозвать авторизацию",
  "settings.hooks.plugin.authorized":
    "Hook этого plugin разрешены к выполнению",
  "settings.hooks.plugin.revoked":
    "Авторизация hook этого plugin отозвана (это также останавливает официальные plugin)",
  "settings.hooks.plugin.trustFailed":
    "Не удалось записать авторизацию; проверьте права на запись в файл пользовательской конфигурации",
  "settings.hooks.plugin.trustedRemote": "Разрешено",
  "settings.hooks.plugin.trustRequiredRemote":
    "Ожидает разрешения на компьютере",
  "settings.hooks.plugin.remoteReadOnly":
    "Доверие хукам плагинов задаётся только на компьютере",
  "settings.hooks.plugin.trustFailedRemote":
    "Доверие хукам плагинов задаётся только на компьютере; выполните действие на компьютере",
  "settings.hooks.add": "Новый хук",
  "settings.hooks.edit": "Редактировать хук",
  "settings.hooks.delete": "Удалить хук",
  "settings.hooks.deleteDescription": "Удалить хук {event}?",
  "settings.hooks.empty": "Хуки не настроены",
  "settings.hooks.matchAll": "Совпадение со всем",
  "settings.hooks.sessionSnapshot":
    "Изменения хуков применяются к новым сеансам.",
  "settings.hooks.group.configured": "Настроенные хуки",
  "settings.hooks.group.compatibility": "Доступны для импорта",
  "settings.hooks.group.plugins": "Хуки плагинов",
  "settings.hooks.group.installed": "Установленные",
  "settings.hooks.group.legacy": "Устаревшие",
  "settings.hooks.import": "Импорт",
  "settings.hooks.imported": "Хук импортирован",
  "settings.hooks.event": "Событие",
  "settings.hooks.type": "Исполнитель",
  "settings.hooks.type.process": "Процесс",
  "settings.hooks.type.command": "Shell-команда",
  "settings.hooks.matcher": "Матчер",
  "settings.hooks.command": "Команда",
  "settings.hooks.timeout": "Тайм-аут (секунды)",
  "settings.hooks.searchPlaceholder": "Поиск хуков...",
  "settings.hooks.searchEmpty": "Нет хуков, соответствующих запросу.",
  "settings.hooks.backToList": "Назад",
  "settings.hooks.matcherPlaceholder": "например, Write, Edit, Bash",
  "settings.hooks.matcherHint":
    "Оставьте пустым, чтобы совпадать со всем вводом для этого события.",
  "settings.hooks.commandPlaceholder": "например, echo 'Hello from hook'",
  "settings.hooks.args": "Аргументы",
  "settings.hooks.argsPlaceholder": "Один аргумент argv в строке",
  "settings.hooks.argsHint": "Один аргумент argv в строке.",
  "settings.hooks.shell": "Shell",
  "settings.hooks.shellPlaceholder": "Системный по умолчанию",
  "settings.hooks.async": "Запуск в фоне",
  "settings.hooks.statusMessage": "Сообщение о статусе",
  "settings.hooks.statusMessagePlaceholder":
    "например, проверка рабочего пространства",
  "settings.hooks.timeoutHint": "Тайм-аут в секундах",
  "settings.hooks.customJson": "JSON пользовательских полей",
  "settings.hooks.customJsonObjectError":
    "Пользовательские поля должны быть JSON-объектом.",
  "settings.hooks.customJsonParseError":
    "Не удалось разобрать JSON пользовательских полей.",
  "settings.plugins.quinOnly": "Только для Quin Work Agent",
  "settings.automations.title": "Автоматизации",
  "settings.automations.betaBadge": "Beta",
  "settings.computerUse.title": "Computer Use",
  "settings.computerUse.toggleLabel": "Включить Computer Use",
  "settings.computerUse.toggleDescription":
    "Включает Computer Use — его MCP-сервер и навыки.",
  "settings.computerUse.composerEntry.label":
    "Показывать кнопку Computer Use в поле ввода",
  "settings.computerUse.composerEntry.description":
    "Если выключено, кнопка в поле ввода скрыта.",
  "settings.computerUse.composerEntry.requiresEnabled":
    "Сначала включите Computer Use, чтобы показать эту кнопку в поле ввода.",
  "settings.computerUse.composerEntry.saveFailed":
    "Не удалось сохранить: {error}",
  "settings.computerUse.pluginDisabledHint":
    "Плагин Computer Use не включён. Включите его в разделе «Плагины», чтобы пользоваться Computer Use.",
  "settings.computerUse.unsupported.title": "Computer Use здесь недоступен",
  "settings.computerUse.unsupported.remoteDescription":
    "Computer Use пока не поддерживается для SSH, WSL, Docker и других удалённых сред. Переключитесь на локальное рабочее пространство macOS или Windows.",
  "settings.computerUse.unsupported.linuxDescription":
    "Computer Use пока не поддерживается на десктопах Linux. Переключитесь на локальное рабочее пространство macOS или Windows.",
  "settings.computerUse.unsupported.badge": "Здесь недоступно",
  "settings.computerUse.unsupported.group":
    "Недоступные встроенные возможности",
  "settings.identity.title": "Имя и идентичность",
  "settings.identity.description":
    "Это файлы идентичности (~/.quin/identity/*.md): имя ассистента, обращение к вам, его персона и ваши рабочие отношения. Редактируйте их в любом редакторе — изменения вступают в силу сразу; значения, явно заданные в настройках, имеют приоритет.",
  "settings.identity.loading": "Загрузка файлов идентичности…",
  "settings.identity.effective": "Действует сейчас",
  "settings.identity.effectiveHint":
    "Имя и обращение определяются для каждого поля по порядку: настройки > файлы идентичности > значение по умолчанию, поэтому значение из файла не всегда действует.",
  "settings.identity.effectiveValue":
    "{name} (источник: {source}) · обращение: {address}",
  "settings.identity.source.setting": "настройки",
  "settings.identity.source.file": "файл идентичности",
  "settings.identity.source.default": "значение по умолчанию",
  "settings.identity.source.unset": "не задано",
  "settings.identity.addressUnset": "не задано — ничего не придумывается",
  "settings.identity.settingsOverride": "В настройках заданы явные значения",
  "settings.identity.settingsOverrideHint":
    "Имя или обращение, указанные в разделе выше, переопределяют то же поле в файлах идентичности. Очистите этот раздел, чтобы использовать только файлы.",
  "settings.identity.assistantName": "Имя ассистента",
  "settings.identity.assistantNameHint":
    "Записывается в IDENTITY.md как name. Если пусто, используется встроенное Quin.",
  "settings.identity.assistantNamePlaceholder": "напр. Quin Work",
  "settings.identity.userAddress": "Как обращаться к вам",
  "settings.identity.userAddressHint":
    "Записывается в USER.md как address. Пустое значение означает, что обращение не используется — ничего не придумывается.",
  "settings.identity.userAddressPlaceholder": "напр. шеф",
  "settings.identity.relationship": "Рабочие отношения",
  "settings.identity.relationshipHint":
    "Записывается в USER.md как relationship; задаёт тон и стиль обращения по умолчанию.",
  "settings.identity.relationshipNone": "Не указано",
  "settings.identity.relationship.colleague": "Коллега",
  "settings.identity.relationship.partner": "Партнёр",
  "settings.identity.relationship.mentor": "Наставник",
  "settings.identity.relationship.lead": "Линейный руководитель",
  "settings.identity.relationship.client": "Клиент",
  "settings.identity.addressStyle": "Стиль обращения",
  "settings.identity.addressStyleHint":
    "Записывается в USER.md как addressStyle.",
  "settings.identity.addressStyleNone": "Как в рабочих отношениях",
  "settings.identity.addressStyle.formal": "Официальный",
  "settings.identity.addressStyle.casual": "Неформальный",
  "settings.identity.addressStyle.brief": "Краткий",
  "settings.identity.soulName": "Имя персоны",
  "settings.identity.soulNameHint":
    "Записывается в SOUL.md как name; также имя стиля вывода.",
  "settings.identity.soulNamePlaceholder": "напр. Глубокая концентрация",
  "settings.identity.soulPrompt": "Текст персоны",
  "settings.identity.soulPromptHint":
    "Записывается в тело SOUL.md и подставляется как стиль вывода: тон, стиль, способ работы.",
  "settings.identity.soulPromptPlaceholder":
    "напр. Без любезностей, начинайте с выводов; спрашивайте, а не догадывайтесь.",
  "settings.identity.behavior.title": "Поведение, заявленное персоной",
  "settings.identity.behavior.description":
    "Читается из поля behavior в SOUL.md. Сначала перечислены действующие параметры, затем всё ограниченное или отброшенное — политика безопасности не обсуждается.",
  "settings.identity.behavior.empty":
    "Персона не объявляет параметров поведения.",
  "settings.identity.behavior.clampedTitle": "Ограничено",
  "settings.identity.behavior.clampedItem": "{knob}: {from} → {to}",
  "settings.identity.behavior.droppedTitle":
    "Отброшено (небезопасно или некорректно — не действует)",
  "settings.identity.behavior.droppedReason.hard_bottom_line":
    "жёсткое ограничение",
  "settings.identity.behavior.droppedReason.unknown_knob":
    "неизвестный параметр",
  "settings.identity.behavior.droppedReason.invalid_value":
    "некорректное значение",
  "settings.identity.behavior.droppedReason.unauthorized_tool":
    "неавторизованный инструмент",
  "settings.identity.behavior.knob.proactiveness": "Инициативность",
  "settings.identity.behavior.knob.verbosity": "Подробность",
  "settings.identity.behavior.knob.askBeforeNonDestructiveEdit":
    "Спрашивать перед безопасными правками",
  "settings.identity.behavior.knob.autoRunTests":
    "Автоматически запускать тесты",
  "settings.identity.behavior.knob.planFirst": "Сначала план",
  "settings.identity.behavior.knob.optionsCount": "Число вариантов",
  "settings.identity.behavior.knob.languageStyle":
    "Предпочтения в формулировках",
  "settings.identity.behavior.knob.preferredToolOrder": "Порядок инструментов",
  "settings.identity.scan.title":
    "Текст персоны, на который стоит обратить внимание",
  "settings.identity.scan.hint":
    "Это только предупреждения, они никогда не блокируют сохранение: персона может влиять на поведение, но политика безопасности читает структурированные поля и никогда — текст.",
  "settings.identity.scan.item": "{source}, строка {line} · {label}: {excerpt}",
  "settings.identity.directory": "Каталог идентичности",
  "settings.identity.directoryHint":
    "Все три файла находятся здесь, и их можно редактировать напрямую.",
  "settings.identity.openDirectory": "Открыть папку",
  "settings.identity.export": "Экспорт",
  "settings.identity.exportDone":
    "Экспортировано файлов: {count} в {directory}",
  "settings.identity.import": "Импорт",
  "settings.identity.importConfirm":
    "Импорт из {directory} заменит текущие файлы (отсутствующие там файлы будут пропущены). Продолжить?",
  "settings.identity.importDone": "Файлы идентичности импортированы",
  "settings.identity.save": "Сохранить в файлы идентичности",
  "settings.identity.saving": "Сохранение…",
  "settings.identity.saved": "Сохранено",
  "settings.identity.dirtyHint": "Несохранённые изменения",
  "settings.identity.reload": "Перезагрузить",
  "settings.identity.externalChanged":
    "Файлы идентичности изменились на диске. Несохранённые правки сохранены — перезагрузите, когда будете готовы.",
  "settings.identity.localOnly":
    "Этот хост не предоставляет настройки идентичности",
  "settings.plugins.detail.component.outputStyle": "Персона",
  "settings.identity.outputStyle": "Персона из plugin",
  "settings.identity.outputStyleHint":
    "Выбранная персона из plugin имеет приоритет над SOUL.md в файлах идентичности (явно заданный стиль для сеанса всё равно важнее). Доступно: {count}.",
  "settings.identity.outputStyle.followSoul":
    "Как в файлах идентичности (SOUL.md)",
  "settings.identity.outputStyle.dangling":
    "Plugin, предоставлявший выбранную персону, больше не существует (удалён или переименован), поэтому используются файлы идентичности.",
  "settings.modelProvider.discovery.detail.tools": "инструменты",
  "settings.modelProvider.discovery.detail.vision": "зрение",
  "settings.modelProvider.discovery.detail.context": "контекст {tokens}k",
  "settings.modelProvider.discovery.button": "Получить список моделей",
  "settings.modelProvider.picker.title": "Выбор моделей",
  "settings.modelProvider.picker.lead":
    "Отметьте модели для добавления; уже добавленные не дублируются.",
  "settings.modelProvider.picker.search": "Поиск моделей",
  "settings.modelProvider.picker.selectAll": "Выбрать все",
  "settings.modelProvider.picker.selectNone": "Снять выбор",
  "settings.modelProvider.picker.selectedCount": "Выбрано {selected}/{total}",
  "settings.modelProvider.picker.onlySelected": "Только выбранные",
  "settings.modelProvider.picker.notInProvider": "Не возвращено провайдером",
  "settings.modelProvider.picker.fromProvider": "От провайдера",
  "settings.modelProvider.picker.apply": "Применить",
  "settings.modelProvider.picker.refresh": "Обновить",
  "settings.modelProvider.picker.loading": "Получение моделей…",
  "settings.modelProvider.picker.empty": "Нет подходящих моделей",
  "settings.modelProvider.discovery.found":
    "Эндпоинт предлагает моделей: {count}; щёлкните по нужной, чтобы добавить её",
  "settings.modelProvider.discovery.already": "{model} (уже добавлена)",
  "settings.modelProvider.modelPricingMissing":
    "Цены пока нет: стоимость этой модели записывается как неизвестная (не 0). Укажите цену в настройках модели, чтобы видеть суммы здесь.",
  "settings.teams.title": "Команды",
  "settings.teams.description":
    "Создавайте команды и управляйте участниками и приглашениями на этом собственном экземпляре. Адрес и token используются те же, что в разделе «Собственный экземпляр».",
  "settings.teams.unconfigured.title": "Собственный экземпляр ещё не подключён",
  "settings.teams.unconfigured.description":
    "Для управления командами нужен экземпляр: укажите адрес службы и token доступа в разделе «Собственный экземпляр» (или один раз войдите через «Подключить»), затем вернитесь сюда — этот раздел прочитает их автоматически.",
  "settings.teams.list.label": "Команды",
  "settings.teams.list.description":
    "Выберите команду, чтобы управлять её участниками, приглашениями и проектами ниже.",
  "settings.teams.list.loading": "Загрузка команд…",
  "settings.teams.list.empty":
    "Вам пока не видна ни одна команда на этом экземпляре.",
  "settings.teams.list.error": "Не удалось прочитать команды: {reason}",
  "settings.teams.list.refresh": "Обновить",
  "settings.teams.list.select": "Выбрать",
  "settings.teams.list.selected": "Выбрано",
  "settings.teams.list.selectHint": "Сначала выберите команду выше.",
  "settings.teams.archived.badge": "В архиве",
  "settings.teams.archived.noticeTitle": "Эта команда в архиве",
  "settings.teams.archived.notice":
    "Архивная команда не принимает новых участников, приглашения и проекты. Чтобы продолжить управление, сначала нажмите «Восстановить» выше.",
  "settings.teams.archive.action": "В архив",
  "settings.teams.archive.confirmTitle": "Отправить «{team}» в архив?",
  "settings.teams.archive.confirmDescription":
    "Архивная команда исчезает из обычного списка, а её участники, приглашения и проекты замораживаются; отменить это можно в любой момент.",
  "settings.teams.archive.confirmAction": "В архив",
  "settings.teams.restore.action": "Восстановить",
  "settings.teams.restore.confirmTitle": "Восстановить «{team}»?",
  "settings.teams.restore.confirmDescription":
    "Команда вернётся в список команд; участники, приглашения и проекты не изменятся.",
  "settings.teams.restore.confirmAction": "Восстановить",
  "settings.teams.delete.action": "Удалить команду",
  "settings.teams.delete.confirmTitle": "Удалить «{team}» безвозвратно?",
  "settings.teams.delete.confirmDescription":
    "Отменить это действие нельзя: участие, приглашения и проекты команды удаляются вместе с ней и не подлежат восстановлению. Удалить безвозвратно?",
  "settings.teams.delete.confirmAction": "Удалить безвозвратно",
  "settings.teams.create.label": "Новая команда",
  "settings.teams.create.description":
    "Создатель становится владельцем команды; создать команду можно только в сеансе учётной записи.",
  "settings.teams.create.placeholder": "Название команды",
  "settings.teams.create.action": "Создать",
  "settings.teams.role.owner": "Владелец",
  "settings.teams.role.admin": "Администратор",
  "settings.teams.role.member": "Участник",
  "settings.teams.role.viewer": "Наблюдатель",
  "settings.teams.members.title": "Участники",
  "settings.teams.members.description":
    "Для добавления участника нужен его ID учётной записи на этом экземпляре, а не адрес почты.",
  "settings.teams.members.readOnly":
    "Ваша роль ({role}) не позволяет изменять участников; эта страница доступна только для чтения.",
  "settings.teams.members.refresh": "Обновить",
  "settings.teams.members.loading": "Загрузка участников…",
  "settings.teams.members.empty": "В этой команде пока нет участников.",
  "settings.teams.members.usage": "Участников: {count} / {limit}",
  "settings.teams.members.error": "Не удалось прочитать участников: {reason}",
  "settings.teams.members.roleLabel": "Роль",
  "settings.teams.members.save": "Сохранить",
  "settings.teams.members.remove": "Удалить",
  "settings.teams.members.transfer": "Передать владение",
  "settings.teams.members.ownerHint":
    "Строку владельца нельзя изменить или удалить: владелец должен сначала передать владение.",
  "settings.teams.members.add.label": "Добавить участника",
  "settings.teams.members.add.description":
    "Учётная запись должна уже существовать на этом экземпляре; владельцем можно стать только через передачу владения.",
  "settings.teams.members.add.userIdLabel": "ID учётной записи",
  "settings.teams.members.add.userIdPlaceholder": "ID его учётной записи",
  "settings.teams.members.add.action": "Добавить",
  "settings.teams.members.remove.confirmTitle": "Удалить этого участника?",
  "settings.teams.members.remove.confirmDescription":
    "{userId} сразу потеряет доступ к этой команде. Отменить это действие нельзя.",
  "settings.teams.members.remove.confirmAction": "Удалить",
  "settings.teams.members.transfer.confirmTitle": "Передать владение?",
  "settings.teams.members.transfer.confirmDescription":
    "После передачи ваша роль в этой команде станет «Администратор», и вернуть владение сможет только {userId}.",
  "settings.teams.members.transfer.confirmAction": "Передать",
  "settings.teams.invites.title": "Приглашения",
  "settings.teams.invites.description":
    "Создайте код приглашения и передайте его; другой человек активирует его в настройках после входа.",
  "settings.teams.invites.create": "Создать код приглашения",
  "settings.teams.invites.createDescription":
    "Оставьте поля числа использований и дней пустыми, чтобы использовать значения экземпляра по умолчанию.",
  "settings.teams.invites.refresh": "Обновить",
  "settings.teams.invites.loading": "Загрузка приглашений…",
  "settings.teams.invites.empty": "Приглашений пока нет.",
  "settings.teams.invites.error": "Не удалось прочитать приглашения: {reason}",
  "settings.teams.invites.roleLabel": "Выдаваемая роль",
  "settings.teams.invites.emailLabel": "Привязанная почта (необязательно)",
  "settings.teams.invites.emailPlaceholder":
    "Активировать сможет только эта почта",
  "settings.teams.invites.labelLabel": "Заметка (необязательно)",
  "settings.teams.invites.labelPlaceholder": "Для кого",
  "settings.teams.invites.maxUsesLabel": "Использований (необязательно)",
  "settings.teams.invites.maxUsesPlaceholder": "Использований",
  "settings.teams.invites.expiresLabel": "Срок в днях (необязательно)",
  "settings.teams.invites.expiresPlaceholder": "Дней",
  "settings.teams.invites.draftInvalid":
    "Число использований и дней должно быть положительным целым: не более {maxDays} дней и {maxUses} использований.",
  "settings.teams.invites.remaining": "Осталось использований: {count}",
  "settings.teams.invites.revoke": "Отозвать",
  "settings.teams.invites.revoke.confirmTitle": "Отозвать это приглашение?",
  "settings.teams.invites.revoke.confirmDescription":
    "Код сразу перестанет работать; на тех, кто уже присоединился, это не повлияет.",
  "settings.teams.invites.revoke.confirmAction": "Отозвать",
  "settings.teams.invites.code.title":
    "Код в открытом виде показывается только один раз",
  "settings.teams.invites.code.description":
    "После закрытия останется только статус: экземпляр хранит дайджест, а ссылка содержит код, поэтому передать их можно только один раз.",
  "settings.teams.invites.code.copy": "Копировать код",
  "settings.teams.invites.link.copy": "Копировать ссылку",
  "settings.teams.invites.code.copied": "Скопировано.",
  "settings.teams.invites.code.copyFailed":
    "Не удалось скопировать: это окружение не разрешает доступ к буферу обмена.",
  "settings.teams.invites.code.dismiss": "Понятно",
  "settings.teams.inviteStatus.pending": "Ожидает",
  "settings.teams.inviteStatus.accepted": "Использовано",
  "settings.teams.inviteStatus.expired": "Истекло",
  "settings.teams.inviteStatus.revoked": "Отозвано",
  "settings.teams.projects.title": "Проекты",
  "settings.teams.projects.description":
    "Проекту нужен путь на сервере, прежде чем он появится в списке рабочих областей клиента.",
  "settings.teams.projects.refresh": "Обновить",
  "settings.teams.projects.loading": "Загрузка проектов…",
  "settings.teams.projects.empty": "В этой команде пока нет проектов.",
  "settings.teams.projects.error": "Не удалось прочитать проекты: {reason}",
  "settings.teams.projects.noPath": "Путь на сервере не указан",
  "settings.teams.projects.create": "Новый проект",
  "settings.teams.projects.nameLabel": "Название проекта",
  "settings.teams.projects.namePlaceholder": "Название проекта",
  "settings.teams.projects.pathLabel":
    "Путь рабочей области на сервере (необязательно)",
  "settings.teams.projects.pathPlaceholder": "/srv/team/site",
  "settings.teams.projects.readOnly":
    "Создавать проекты может только владелец.",
  "settings.teams.redeem.title": "Активировать код приглашения",
  "settings.teams.redeem.description":
    "Получили приглашение? Вставьте код здесь; после успешной активации вы сразу перейдёте в эту команду.",
  "settings.teams.redeem.placeholder": "Код приглашения",
  "settings.teams.redeem.action": "Активировать",
  "settings.source.currentProfile": "Текущий",
  "settings.source.info.version": "Версия",
  "settings.source.info.hostname": "Имя хоста",
  "settings.source.info.osUser": "Системный пользователь",
  "settings.source.info.deviceId": "ID устройства",
  "settings.source.unfinishedConnections": "Незавершённые подключения",
  "settings.source.clearUnfinished": "Очистить все",
  "settings.source.clearUnfinishedDescription":
    "Удалить все записи незавершённых подключений. Ранее подключённые устройства сохранятся.",
  "settings.source.error.source-server-remove-callback-missing.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "settings.source.error.source-server-remove-callback-failed.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "settings.source.error.source-server-remove-persist-failed.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "settings.source.pending": "Не подключено",
  "settings.source.pendingDescription":
    "Сведения об устройстве обновятся автоматически после подключения",
  "settings.source.recentLog": "Недавние логи",
  "settings.source.label": "Источник",
  "settings.source.offline": "Не подключено",
  "settings.source.uninstalled": "Удалено",
  "settings.source.operationFailed": "Операция не выполнена. Повторите позже.",
  "settings.source.versionDetails":
    "Текущая v{current} · Минимальная совместимая v{minimum} · Во время обновления удалённые задачи ненадолго приостанавливаются",
  "settings.source.managementTitle": "Удалённые подключения",
  "settings.remoteDevicesDescription":
    "Управляйте серверами, дистрибутивами WSL и контейнерами Docker.",
  "settings.source.newConnection": "Новое подключение",
  "settings.source.addRoute":
    "Добавить подключение — другая цель SSH для этого устройства",
  "settings.source.archivedAt": "архивировано {time}",
  "settings.source.retiredReason.reinstalled":
    "Архивировано после смены идентификатора цели подключения; сохранено для истории",
  "settings.source.retiredEntryNote":
    "Цель подключения изменилась; новый идентификатор подтверждён",
  "settings.source.retiredNameSuffix": " (старое)",
  "settings.source.reinstallRequired":
    "Quin Server был удалён на удалённой стороне; записи о подключении и задачах остались на этом устройстве.",
  "settings.source.reinstallAndConnect": "Переустановить и подключиться",
  "settings.source.copyDeviceId": "Копировать ID устройства",
  "settings.source.profileName": "Имя подключения",
  "settings.source.linesTitle": "Подключения",
  "settings.source.editConnection": "Изменить",
  "settings.source.editConnectionTitle": "Изменить подключение",
  "settings.source.editConnectionDescription":
    "Изменения подключения вступят в силу при следующем подключении. Существующие проекты и задачи не изменятся.",
  "settings.source.deviceName": "Имя устройства",
  "settings.source.removeSourceServer": "Удалить устройство",
  "settings.source.restartRemoteService": "Перезапустить удалённый сервис",
  "settings.source.restartRemoteServiceTitle":
    "Перезапустить удалённый сервис?",
  "settings.source.reinstallRemoteService": "Переустановить удалённый сервис",
  "settings.source.reinstallRemoteServiceHint":
    "Используется версия этого компьютера. Проекты и задачи сохраняются.",
  "settings.source.reinstallRemoteServiceTitle":
    "Переустановить удалённый сервис?",
  "settings.source.reinstallRemoteServiceDescription":
    "Quin Server {version} будет переустановлен на {source}. Повреждённые файлы программы будут заменены. Проекты, задачи, настройки и данные входа сохранятся.",
  "settings.source.reinstallRemoteServiceConfirm": "Переустановить",
  "settings.source.stopRemoteService": "Остановить удалённый сервис",
  "settings.source.stopRemoteServiceTitle": "Остановить удалённый сервис?",
  "settings.source.remoteServiceInterruptionDescription":
    "Все выполняемые задачи на этом устройстве будут прерваны. Автоматически они не возобновятся.",
  "settings.source.remoteServiceRunningTasksUnavailable":
    "Устройство не передало список задач.",
  "settings.source.remoteServiceNoRunningTasks":
    "Сейчас на этом устройстве нет выполняемых задач.",
  "settings.source.remoteServiceOtherClientsNotice":
    "Если к этому устройству подключён Quin с другого компьютера, он может снова запустить удалённый сервис.",
  "settings.source.stopRemoteServiceStartupReconnectNotice":
    "Включено «Автоматически переподключаться при запуске», поэтому удалённый сервис снова запустится при следующем открытии Quin.",
  "settings.source.remoteServiceUpdateRequired":
    "Доступно после обновления удалённого сервиса",
  "settings.source.removeOpenProjects":
    "Эти открытые проекты будут отключены:\n{projects}",
  "settings.source.noOpenProjects": "На этом устройстве нет открытых проектов.",
  "settings.source.disconnectHint":
    "Удалённые задачи продолжат выполняться после отключения.",
  "settings.source.connectionName": "Имя подключения",
  "settings.source.connectionAddress": "Адрес",
  "settings.source.connectionNameHint":
    "Используется только для различения подключения в Quin.",
  "settings.source.deviceNameRequired": "Имя устройства обязательно.",
  "settings.source.error.connection-profile-unavailable":
    "Это подключение больше недоступно. Обновите и повторите.",
  "settings.source.error.recent-project-unresolved":
    "Не удалось определить исходный проект. Выберите проект на боковой панели.",
  "settings.source.error.credentials-required":
    "Не удалось автоматически получить учётные данные SSH. Сначала один раз подключитесь к этому устройству.",
  "settings.source.error.source-server-stop-failed":
    "Удалённый сервис не остановился. Повторите позже или войдите на устройство, чтобы проверить его.",
  "settings.source.error.source-server-control-unresponsive":
    "Удалённый сервис не отвечает. Войдите на устройство, проверьте его и повторите.",
  "settings.source.error.source-server-operation-in-progress":
    "На этом устройстве выполняется другая операция. Повторите позже.",
  "settings.source.connectionNameRequired": "Имя подключения обязательно.",
  "settings.source.keepSavedSecret":
    "Оставьте пустым, чтобы сохранить текущие учётные данные",
  "settings.source.otherSavedConnections": "Другие сохранённые подключения",
  "settings.source.otherSavedConnectionsCount":
    "Другие сохранённые подключения ({count})",
  "settings.source.retry": "Повторить",
  "settings.source.lastConnected": "Последнее успешное: {time}",
  "settings.source.lastConnectError": "Последняя ошибка: {error}",
  "settings.source.devicesHeading": "Устройства",
  "settings.source.searchPlaceholder": "Поиск устройств, адресов или проектов",
  "settings.source.searchEmpty": "Нет устройств, подходящих под «{query}»",
  "settings.source.recentProjects": "Недавние проекты",
  "settings.source.showAllProjects": "Показать все ({count})",
  "settings.source.showLessProjects": "Свернуть",
  "settings.source.projectOpened": "Открыт",
  "settings.source.projectCount": "Проектов: {count}",
  "settings.source.lastOnline": "Был в сети {time}",
  "settings.source.lastOnlineNow": "Был в сети только что",
  "settings.source.neverOnline": "Ни разу не был в сети",
  "settings.source.migrationConnectRequired": "Доступно после подключения",
  "settings.source.connectionHistoryNeedsAttention":
    "История подключений требует внимания",
  "settings.source.showMigrationReport": "Отчёт о миграции",
  "settings.source.hideMigrationReport": "Скрыть отчёт о миграции",
  "settings.source.online": "Подключено",
  "settings.source.unknownDevice": "Удалённое устройство",
  "settings.source.updateAvailable":
    "Доступно обновление удалённого компонента.",
  "settings.source.updateRequired":
    "Перед подключением обновите удалённый компонент.",
  "settings.source.updateInProgress": "Обновление удалённого компонента…",
  "settings.source.updateProgress": "Ход обновления удалённого компонента",
  "settings.source.updatePhase.preparing": "Подготовка обновления",
  "settings.source.updatePhase.checking":
    "Проверка устройства и файлов обновления",
  "settings.source.updatePhase.downloading": "Загрузка файлов обновления",
  "settings.source.updatePhase.uploading": "Передача файлов обновления",
  "settings.source.updatePhase.installing": "Установка Quin Server",
  "settings.source.updatePhase.reconnecting":
    "Запуск сервиса и переподключение",
  "settings.source.updatePhase.completed": "Обновление завершено",
  "settings.source.updateLog": "Журнал обновления ({count})",
  "settings.source.updateLogWaiting": "Ожидание журнала обновления…",
  "settings.source.defaultProfile": "По умолчанию",
  "settings.source.defaultProfileMenuItem": "Подключение по умолчанию",
  "settings.source.setDefault": "Сделать подключением по умолчанию",
  "settings.source.removeProfile": "Удалить подключение",
  "settings.source.renameProfile": "Переименовать подключение",
  "settings.source.assetInstallModeMenu": "Способ загрузки ресурсов",
  "settings.source.assetInstallModeShort.local-download-upload":
    "Локальная передача",
  "settings.source.assetInstallModeShort.remote-download":
    "Загрузка на устройстве",
  "settings.source.showInSidebar": "Показывать на боковой панели",
  "settings.source.renameSource": "Переименовать",
  "settings.source.connectAndIdentify": "Подключиться",
  "settings.source.deleteProfileRecord": "Удалить запись подключения",
  "settings.source.deleteConnectionRecord": "Удалить запись подключения",
  "settings.source.pendingMigrationCount": "Ожидают: {count}",
  "settings.source.removeAllLines": "Удалить все подключения",
  "settings.source.removeSourceServerTitle": "Удалить это устройство?",
  "settings.source.removeSourceServerDescription":
    "Будут удалены все локальные подключения, учётные данные и записи проектов. Удалённые сервисы и данные не затрагиваются.",
  "settings.source.preferences": "Предпочтения",
  "settings.source.hideProjectDeviceNames":
    "Скрывать имена устройств в строках проектов",
  "settings.source.hideProjectDeviceNamesDescription":
    "Скрывать имена удалённых устройств в строках проектов списка задач. Наведите курсор, чтобы увидеть.",
  "settings.source.startupAutoReconnect":
    "Автоматически переподключаться при запуске",
  "settings.source.startupAutoReconnectDescription":
    "При запуске переподключает устройства, бывшие в сети за последние 7 дней. Изменения вступят в силу при следующем запуске.",
  "settings.source.updateAvailableVersion": "Обновить до v{version}",
  "settings.source.error.source-server-remove-callback-missing":
    "Устройство нельзя удалить: очистка подключений приложения не готова.",
  "settings.source.error.source-server-remove-callback-failed":
    "Устройство нельзя удалить: не удалось очистить подключения. Ничего не удалено.",
  "settings.source.error.source-server-remove-persist-failed":
    "Устройство отключено, но локальные записи удалены не полностью. Повторите позже.",
  "settings.source.identityChangeTitle":
    "Идентификатор цели подключения изменился",
  "settings.source.identityChangeDescription":
    "Подтвердите, чтобы создать новую запись устройства и отдельную запись подключения. Существующая история задач останется за прежним устройством.",
  "settings.source.identityChangeConfirm": "Использовать как новое устройство",
  "settings.source.removeProfileTitle": "Удалить это подключение?",
  "settings.source.removeProfileDescription":
    "{name} и сохранённые учётные данные будут удалены с этого устройства.",
  "settings.source.connect": "Подключиться",
  "settings.source.reconnect": "Переподключить",
  "settings.source.disconnect": "Отключиться",
  "settings.source.newTask": "Новая задача",
  "settings.source.update": "Обновить",
  "settings.source.updateNow": "Обновить сейчас",
  "sourceServer.updateAvailableToast":
    "Для {source} доступно обновление\nУстройство {current} → {available}.",
  "sourceServer.updateRequiredToast":
    "{source} нужно обновить перед подключением\nТекущая {current}; требуется {available}.",
  "sourceServer.updateStartedToast": "Обновление {source}…",
  "sourceServer.updateCompletedToast": "{source} обновлён и переподключён.",
  "sourceServer.updateFailedToast":
    "Не удалось обновить {source}. Посмотрите журнал в разделе «Удалённые устройства» и повторите.",
  "sourceServer.controllerUpdateAvailableToast":
    "Для {source} есть обновление Quin Work\nПриложение {current} → {available}; обновите Quin Work под этот источник.",
  "settings.source.forceUpdate": "Принудительное обновление",
  "settings.source.forceUpdateTitle": "Принудительно обновить это устройство?",
  "settings.source.forceUpdateDescription":
    "Принудительное обновление остановит задачи, ещё выполняющиеся на этом устройстве. Подтвердите, что их можно прервать.",
  "settings.source.controllerUpdateRequired":
    "Сначала обновите этот Quin Desktop; отсюда Server обновить нельзя.",
  "settings.source.neverConnected": "Не подключено",
  "settings.source.unidentifiedProfiles": "Не подключено",
  "settings.source.unidentifiedProfilesDescription":
    "Записи из старых версий или ещё не подключавшиеся успешно. Сведения об устройстве обновятся после успешного подключения.",
  "settings.source.retiredProfiles": "Архивные подключения",
  "settings.source.retiredProfilesWithCount": "Архивные подключения ({count})",
  "settings.source.retiredProfilesDescription":
    "Архивировано после смены идентификатора цели подключения; сохранено для истории",
  "settings.source.empty": "Подключений к удалённым устройствам пока нет.",
  "settings.source.migrationCountsRequireConnection":
    "Подключите устройство, чтобы посмотреть статистику миграции.",
  "settings.source.migrationReport": "Отчёт о миграции",
  "settings.source.loginUnavailable":
    "Вход в аккаунт нужно выполнить на этом устройстве, из настроек он недоступен.",
  "settings.source.exportMigrationReport": "Экспорт JSON",
  "settings.source.exportMigrationJson": "Экспорт подробностей миграции в JSON",
  "settings.source.noMigrationIssues": "Проблем миграции нет.",
  "settings.source.abandonMigration": "Отказаться от слияния",
  "settings.source.abandonMigrationTitle":
    "Сохранить текущую историю и остановить автоматическое слияние?",
  "settings.source.abandonMigrationDescription":
    "Остальная история будет архивирована. В этой папке останется текущая история; повторить слияние можно позже.",
  "settings.source.retryMigration": "Повторить слияние",
  "settings.source.migrationConflictCount": "Конфликтов: {count}",
  "settings.source.migrationMergedHistory":
    "Объединена история подключений: {count}",
  "settings.source.migrationDetailUnavailable": "Подробности недоступны",
  "settings.source.state.absent": "Не настроено",
  "settings.source.state.bootstrapping": "Запуск",
  "settings.source.state.needsInstall": "Требуется установка",
  "settings.source.state.needsUpgrade": "Требуется обновление",
  "settings.source.state.updating": "Обновление",
  "settings.source.state.online": "В сети",
  "settings.source.state.retrying": "Восстановление",
  "settings.source.state.offline": "Не в сети",
  "settings.source.state.identityChangePending":
    "Ожидает замены идентификатора",
  "settings.source.state.failed": "Ошибка подключения",
  "settings.source.migrationStatus.running": "Миграция",
  "settings.source.migrationStatus.completed": "Завершено",
  "settings.source.migrationStatus.failed": "Ошибка",
  "settings.source.migrationStatus.abandoned": "Архивировано",
  "settings.source.migrationStatus.abandonedDiverged":
    "Архивировано (позже изменено)",
  "settings.source.migrationPhase.preflight": "Предварительная проверка",
  "settings.source.migrationPhase.backupsCreated": "Резервные копии созданы",
  "settings.source.migrationPhase.taskDbMerged": "Данные задач объединены",
  "settings.source.migrationPhase.sessionDbMerged": "Данные сеансов объединены",
  "settings.source.migrationPhase.configDirsMerged":
    "Папки конфигурации объединены",
  "settings.source.migrationPhase.aliasPublished":
    "Псевдоним рабочего пространства опубликован",
  "settings.source.migrationPhase.completed": "Миграция завершена",
  "settings.mcp.failureAdvice.config_invalid":
    "Проверьте команду MCP, аргументы, адрес сервера и переменные окружения. Исправьте конфигурацию и обновите статус.",
  "settings.mcp.failureAdvice.runtime_unavailable":
    "На устройстве, где запускается этот MCP, установите или настройте нужную среду выполнения и убедитесь, что Quin находит команду запуска.",
  "settings.mcp.failureAdvice.process_start_failed":
    "На устройстве, где запускается этот MCP, проверьте команду запуска, рабочий каталог, пути к скриптам и права на выполнение. Установите зависимости Python из файла requirements плагина (например, requirements.txt), используя интерпретатор или виртуальное окружение этой команды. Для MCP на Node проверьте Node.js и зависимости пакетов. После исправления обновите статус.",
  "settings.mcp.failureAdvice.network_unreachable":
    "Проверьте, что устройство, на котором работает MCP, может подключиться к адресу сервера. Проверьте настройки прокси, VPN, брандмауэра и порта.",
  "settings.mcp.failureAdvice.connection_timeout":
    "Убедитесь, что сервер запущен, проверьте сеть, прокси и журналы сервера. Если запуск медленный, проверьте настроенный тайм-аут подключения.",
  "settings.mcp.failureAdvice.protocol_negotiation_failed":
    "Проверьте версии MCP, поддерживаемые сервером. Для старого сервера попробуйте режим Legacy в его конфигурации. Убедитесь, что обычные журналы не пишутся в вывод протокола.",
  "settings.mcp.failureAdvice.tool_list_failed":
    "Проверьте журналы сервера и убедитесь, что tools/list возвращает корректный список инструментов MCP, затем обновите статус.",
  "settings.mcp.failureAdvice.unexpected_disconnect":
    "Изучите ошибку ниже и журналы сервера. Проверьте, не завершился ли процесс, не отсутствует ли зависимость и не прервалось ли соединение, затем обновите статус.",
  "settings.mcp.failureAdvice.oauth_authorization_failed":
    "Снова откройте ссылку авторизации этого сервера MCP. Завершите авторизацию в браузере, вернитесь в Quin и обновите статус.",
  "settings.mcp.failureAdvice.server_not_found":
    "Проверьте адрес сервера, путь и версию плагина. Если адрес задан плагином, проверьте обновления или обратитесь к поставщику плагина.",
  "settings.mcp.failureAdvice.server_unavailable":
    "Обновите статус позже. Если проблема сохраняется, передайте поставщику сервиса ошибку ниже и ID запроса, если он есть.",
  "settings.mcp.failureAdvice.rate_limited":
    "Прекратите повторные попытки. Обновите статус после снятия ограничения и проверьте лимиты запросов учётной записи.",
  "settings.mcp.failureAdvice.server_internal_error":
    "Повторите попытку позже. Если проблема сохраняется, передайте поставщику сервиса ошибку ниже и ID запроса, если он есть.",
  "settings.mcp.failureAdvice.protocol_error":
    "Проверьте версии MCP на клиенте и сервере и просмотрите ошибки протокола в журналах сервера. При необходимости обновите плагин или сервер.",
  "settings.mcp.failureAdvice.status_unavailable":
    "Обновите статус. Если он по-прежнему недоступен, перезапустите Agent и проверьте журналы на соответствующем устройстве.",
  "settings.mcp.failureAdvice.connection_failed":
    "Используя ошибку ниже, проверьте, что сервер запущен, а конфигурация и сеть корректны. Исправьте проблему и обновите статус.",
  "settings.mcp.failure.adviceTitle": "Рекомендуемые действия",
  "settings.mcp.failure.errorDetails": "Сведения об ошибке",
  "settings.plugins.store.ui.open": "Открыть",
  "settings.plugins.store.ui.unsupported":
    "Интерфейс плагинов доступен только в локальных десктопных проектах.",
  "settings.plugins.store.ui.needsSession":
    "Откройте этот плагин в доступном сеансе текущего проекта.",
  "settings.plugins.store.ui.unavailable":
    "В этом проекте нет интерфейса плагина. Проверьте, включён ли плагин.",
  "settings.plugins.store.ui.chooseSurface": "Выберите интерфейс плагина",
  "settings.plugins.store.ui.preview": "Увеличить превью",
  "settings.plugins.store.ui.capability":
    "Предоставляет интерактивные интерфейсы, открывающиеся на боковой панели.",
  "settings.plugins.store.ui.title": "Плагины-приложения",
  "project.switchDevice": "Сменить устройство?",
  "project.switchDeviceDescription":
    "Выбранные папки будут сброшены. Название проекта сохранится.",
  "project.connectAndBrowse": "Подключиться и выбрать папку",
  "project.hostRemoved":
    "Это устройство удалено из списка проектов. Выберите устройство заново.",
  "project.connectionUnavailable":
    "Устройство недоступно. Переподключите его в настройках.",
  "project.addRemoteDevice": "Добавить удалённое устройство…",
  "project.deviceStatus.online": "В сети",
  "project.deviceStatus.offline": "Не в сети",
  "project.deviceStatus.connecting": "Подключение",
  "project.deviceStatus.pending": "Требует внимания",
  "project.deviceStatus.failed": "Ошибка",
  "project.device": "Устройство",
  "project.thisComputer": "Этот компьютер",
  "projectManagement.nav": "Управление проектами",
  "projectManagement.intro":
    "Убранный проект исчезает с боковой панели и из выбора проектов. Его сеансы остаются в «Недавних» и в поиске, файлы на диске не затрагиваются.",
  "projectManagement.manage": "Управление проектами…",
  "projectManagement.suggestion.title":
    "Похоже, не используются проекты: {count}",
  "projectManagement.suggestion.titleOne": "Похоже, 1 проект не используется",
  "projectManagement.suggestion.missing": "С отсутствующей папкой: {count}",
  "projectManagement.suggestion.missingOne": "С отсутствующей папкой: 1",
  "projectManagement.suggestion.empty": "Без сеансов: {count}",
  "projectManagement.suggestion.emptyOne": "Без сеансов: 1",
  "projectManagement.suggestion.idle": "Без активности 90+ дней: {count}",
  "projectManagement.suggestion.idleOne": "Без активности 90+ дней: 1",
  "projectManagement.review": "Просмотреть ({count})",
  "projectManagement.search": "Поиск проектов, папок или устройств",
  "projectManagement.clearSearch": "Очистить поиск",
  "projectManagement.filterLabel": "Показать",
  "projectManagement.filter.all": "Все проекты",
  "projectManagement.filter.unused": "Похоже, не используются · {count}",
  "projectManagement.sortLabel": "Сортировка",
  "projectManagement.sort.lastActive": "Последняя активность",
  "projectManagement.sort.name": "Название",
  "projectManagement.sort.sessions": "Сеансы",
  "projectManagement.column.project": "Проект",
  "projectManagement.column.device": "Устройство",
  "projectManagement.column.sessions": "Сеансы",
  "projectManagement.column.lastActive": "Последняя активность",
  "projectManagement.selectAll": "Выбрать все",
  "projectManagement.selectProject": "Выбрать {name}",
  "projectManagement.rowActions": "Действия для {name}",
  "projectManagement.removeOne": "Убрать…",
  "projectManagement.pinned": "Закреплён",
  "projectManagement.moreRoots": "Ещё папок: {count}",
  "projectManagement.moreRootsOne": "Ещё 1 папка",
  "projectManagement.reason.missing": "Папка отсутствует",
  "projectManagement.reason.empty": "Нет сеансов",
  "projectManagement.reason.idle": "Без активности, мес.: {months}",
  "projectManagement.never": "Никогда",
  "projectManagement.offline": "Устройство не в сети",
  "projectManagement.unremovable": "Этот проект нельзя убрать здесь",
  "projectManagement.sessionsCount": "Сеансов: {count}",
  "projectManagement.sessionsCountOne": "Сеансов: 1",
  "projectManagement.projectsCount": "Проектов: {count}",
  "projectManagement.projectsCountOne": "1 проект",
  "projectManagement.showMore": "Показать ещё ({count})",
  "projectManagement.selected": "Выбрано: {count}",
  "projectManagement.ofShown": "из показанных: {count}",
  "projectManagement.clearSelection": "Сбросить",
  "projectManagement.removeSelected": "Убрать проекты ({count})",
  "projectManagement.removeSelectedOne": "Убрать 1 проект",
  "projectManagement.confirm.title": "Убрать проекты ({count})?",
  "projectManagement.confirm.titleOne": "Убрать 1 проект?",
  "projectManagement.confirm.description":
    "Они исчезнут с боковой панели и из выбора проектов. Их сеансы ({sessions}) останутся в «Недавних» и в поиске. Папки на диске не затрагиваются.",
  "projectManagement.confirm.descriptionOne":
    "Он исчезнет с боковой панели и из выбора проектов. Его сеансы ({sessions}) останутся в «Недавних» и в поиске. Папка на диске не затрагивается.",
  "projectManagement.confirm.remoteNote":
    "Убираются только с этого компьютера. На {device} они остаются для других клиентов.",
  "projectManagement.confirm.remoteNoteOne":
    "Убирается только с этого компьютера. На {device} он остаётся для других клиентов.",
  "projectManagement.confirm.restoreLocal":
    "Проекты на этом компьютере можно позже восстановить в разделе «Убранные проекты» на этой странице.",
  "projectManagement.confirm.restoreRemote":
    "Чтобы вернуть удалённый проект, добавьте его снова со своего устройства.",
  "projectManagement.confirm.data.option": "Также удалить их данные Quin",
  "projectManagement.confirm.data.optionOne": "Также удалить его данные Quin",
  "projectManagement.confirm.data.note":
    "Сеансы, файлы сеансов, контрольные точки и память проектов на этом компьютере (проектов: {count}).",
  "projectManagement.confirm.data.noteOne":
    "Сеансы, файлы сеансов, контрольные точки и память проекта на этом компьютере.",
  "projectManagement.confirm.data.calculating": "Подсчёт…",
  "projectManagement.confirm.data.sessions": "Сеансы и их файлы: {count}",
  "projectManagement.confirm.data.sessionsOne": "1 сеанс и его файлы",
  "projectManagement.confirm.data.checkpoints": "Контрольные точки файлов",
  "projectManagement.confirm.data.memory": "Память",
  "projectManagement.confirm.data.notDeleted":
    "Не удаляются: ваши папки и логи приложения.",
  "projectManagement.confirm.data.notDeletedRemote":
    "Не удаляются: ваши папки, логи приложения и данные на {devices}.",
  "projectManagement.confirm.data.title":
    "Убрать проекты ({count}) и удалить их данные?",
  "projectManagement.confirm.data.titleOne":
    "Убрать 1 проект и удалить его данные?",
  "projectManagement.confirm.data.description":
    "Они исчезнут с боковой панели и из выбора проектов. Сеансы проектов на этом компьютере (проектов: {count}) будут удалены вместе с файлами. {sessions}. Папки на диске не затрагиваются.",
  "projectManagement.confirm.data.descriptionOne":
    "Он исчезнет с боковой панели и из выбора проектов. Сеансы проекта на этом компьютере будут удалены вместе с файлами. {sessions}. Папки на диске не затрагиваются.",
  "projectManagement.confirm.data.noRestore":
    "Проекты на этом компьютере ({count}) потом нельзя будет восстановить.",
  "projectManagement.confirm.data.noRestoreOne":
    "Проект на этом компьютере потом нельзя будет восстановить.",
  "projectManagement.confirm.data.type": "Введите «{word}» для подтверждения",
  "projectManagement.confirm.data.word": "удалить",
  "projectManagement.confirm.data.confirm": "Убрать и удалить {size}",
  "projectManagement.data.progress": "Удаление данных проектов ({count})…",
  "projectManagement.data.progressOne": "Удаление данных 1 проекта…",
  "projectManagement.data.progressAmount": "{done} из {total}",
  "projectManagement.data.removedToast":
    "Убрано проектов: {count} · освобождено {size}",
  "projectManagement.data.removedToastOne":
    "Убран 1 проект · освобождено {size}",
  "projectManagement.data.deletedToast":
    "Удалены данные проектов ({count}) · освобождено {size}",
  "projectManagement.data.deletedToastOne":
    "Удалены данные 1 проекта · освобождено {size}",
  "projectManagement.confirm.cancel": "Отмена",
  "projectManagement.removedToast": "Убрано проектов: {count}",
  "projectManagement.removedToastOne": "Убран 1 проект",
  "projectManagement.restoredToast": "Восстановлено проектов: {count}",
  "projectManagement.restoredToastOne": "Восстановлен 1 проект",
  "projectManagement.undo": "Отменить",
  "projectManagement.failure.remove":
    "Не убрано проектов: {count}: {name} — {reason}",
  "projectManagement.failure.removeOne": "1 проект не убран: {name} — {reason}",
  "projectManagement.failure.undo":
    "Не удалось восстановить проектов: {count}: {name} — {reason}",
  "projectManagement.failure.undoOne":
    "Не удалось восстановить 1 проект: {name} — {reason}",
  "projectManagement.failure.restore":
    "Не удалось восстановить {name} — {reason}",
  "projectManagement.failure.restoreOne":
    "Не удалось восстановить {name} — {reason}",
  "projectManagement.failure.purge":
    "Данные проектов не удалены ({count}): {name} — {reason}",
  "projectManagement.failure.purgeOne":
    "Данные 1 проекта не удалены: {name} — {reason}",
  "projectManagement.retry": "Повторить",
  "projectManagement.dismiss": "Скрыть",
  "projectManagement.removed.title": "Убранные проекты",
  "projectManagement.removed.when": "Убран {time}",
  "projectManagement.restore": "Восстановить",
  "projectManagement.loading": "Загрузка проектов…",
  "projectManagement.loadFailed": "Не удалось загрузить проекты",
  "projectManagement.empty": "Проектов пока нет",
  "projectManagement.noResults": "Подходящих проектов нет",
  "projectManagement.noUnused":
    "Сейчас нет проектов, похожих на неиспользуемые",
  "project.hasUnread": "В проекте есть непрочитанные задачи",
  "project.projectOrder": "Порядок проектов",
  "project.taskOrder": "Порядок задач",
  "project.browseHint": "Quin может читать и изменять эти папки",
  "project.connectAndBrowseHint":
    "Статус устройства: {status}. Сначала Quin подключится.",
  "project.selectHost": "Выберите удалённое подключение",
  "project.back": "Назад",
  "project.next": "Далее",
  "project.remoteDescription": "Выбрать папки на подключённом компьютере",
  "project.localDescription":
    "Изменять, запускать и тестировать файлы на вашем компьютере",
  "project.remote": "Удалённый",
  "project.local": "Локальный",
  "project.type": "Тип проекта",
  "project.create": "Создать проект",
  "project.trustFolderTitle": "Доверять этой папке?",
  "project.trustFoldersTitle": "Доверять этим папкам?",
  "project.trustFoldersDescription":
    "Quin сможет читать и изменять файлы в этих папках и выполнять команды в рамках текущих настроек разрешений. Продолжайте, только если доверяете каждой папке из списка.",
  "project.trustFoldersAndCreate": "Доверять и создать",
  "project.trustFoldersAndRestore": "Доверять и восстановить",
  "project.existingOnDeviceHint": "Уже есть проекты на этом устройстве?",
  "project.existingOnDeviceAction": "Добавить на боковую панель",
  "project.backToCreate": "Назад к новому проекту",
  "project.noExistingProjects": "На этом устройстве нет проектов",
  "project.addRemoteProject": "Добавить удалённый проект",
  "project.connect": "Подключиться",
  "project.removeHost": "Удалить подключение",
  "project.addHost": "Добавить подключение",
  "project.offline": "Не в сети",
  "project.legacySingleRoot": "Одна папка",
  "project.legacyUpgradeRequired":
    "Обновите сервер, чтобы создавать и изменять проекты",
  "project.unresolved": "Выберите проект",
  "project.removeEntry": "Убрать с этого устройства",
  "project.addFolder": "Добавить папку в проект",
  "project.projects": "Проекты",
  "project.timeline": "Хронология",
  "project.view": "Фильтр вида",
  "taskGroup.view": "По группам",
  "taskGroup.add": "Новая группа",
  "taskGroup.defaultTitle": "Новая группа",
  "taskGroup.move": "Переместить в группу",
  "taskGroup.remove": "Убрать из группы",
  "taskGroup.noGroups": "Групп нет",
  "taskGroup.failed":
    "Не удалось выполнить действие с группой. Повторите попытку.",
  "taskGroup.retryPlacement": "Повторить размещение в группе",
  "taskGroup.expandAll": "Развернуть все группы",
  "taskGroup.collapseAll": "Свернуть все группы",
  "taskGroup.expand": "Развернуть группу",
  "taskGroup.collapse": "Свернуть группу",
  "taskGroup.reorder": "Перетащите, чтобы изменить порядок",
  "taskGroup.menu": "Действия с группой",
  "taskGroup.empty": "Перетащите задачи в эту группу",
  "taskGroup.cron": "Запланированные задачи",
  "taskGroup.offPeak": "Задачи на время простоя",
  "project.viewByProject": "По проектам",
  "project.viewRecentlyUpdated": "Недавно обновлённые",
  "project.viewUnread": "Непрочитанные",
  "project.archived": "Архив",
  "project.sort": "Сортировка проектов",
  "project.manual": "Порядок проектов",
  "project.recent": "Недавняя активность",
  "project.expandAll": "Развернуть все проекты",
  "project.collapseAll": "Свернуть все проекты",
  "project.new": "Новый проект",
  "project.tasks": "Задачи",
  "project.createTask": "Новая задача",
  "project.worktrees": "Worktree…",
  "project.showMore": "Показать ещё",
  "project.restore": "Восстановить проект",
  "project.edit": "Изменить проект",
  "project.gitChanges": "Изменения",
  "project.deviceSettings": "Настройки удалённого устройства",
  "project.description":
    "Объединяйте папки на одном хосте. Существующие задачи сохраняют свою рабочую папку.",
  "project.name": "Название проекта",
  "project.folders": "Исходные папки",
  "project.primary": "Основная папка",
  "project.primaryBadge": "Основная",
  "project.setPrimary": "Сделать основной",
  "project.addSourceFolder": "Добавить папку",
  "project.removeFolder": "Убрать папку",
  "project.folderPath": "Путь к папке",
  "project.add": "Добавить",
  "project.sidebarDataSourceMissing":
    "Плоскость данных проекта ещё не подключена",
  "project.browse": "Выбрать папку",
  "project.noFolders": "В проекте нет исходных папок",
  "project.primaryRootMissing": "Основная папка проекта удалена или перемещена",
  "project.primaryRootUnavailable": "Основная папка проекта недоступна",
  "project.cancel": "Отмена",
  "project.save": "Сохранить",
  "project.restoreDescription":
    "Удалённый проект {name} использует те же папки. Восстановить его?",
  "project.actions": "Действия с проектом",
  "project.unpin": "Открепить",
  "project.pin": "Закрепить",
  "project.delete": "Удалить проект",
  "workspaceSidebar.remoteProject": "Удалённый проект",
  "taskList.title": "Список задач",
  "startPlan.recommendation.subagentDescription":
    "В вашем Start Plan есть квота для {model}. Переключить модель этого субагента на Start Plan?",
  "startPlan.recommendation.preferenceSaveFailed":
    "Не удалось сохранить «Больше не спрашивать». Для этой операции будет использован ваш выбор.",
  "startPlan.recommendation.title": "Доступна квота Start Plan",
  "startPlan.recommendation.description":
    "В вашем Start Plan ещё есть квота для {model}. Использовать её?",
  "startPlan.recommendation.switch": "Сменить план",
  "startPlan.recommendation.decline": "Не сейчас",
  "startPlan.recommendation.dismiss": "Больше не показывать",
  "occupationOnboarding.stepMode": "Режим интерфейса",
  "occupationOnboarding.modeTitle": "Выберите режим интерфейса",
  "occupationOnboarding.modeDescription": "Как Quin показывать свою работу?",
  "occupationOnboarding.coding": "Режим разработки",
  "occupationOnboarding.codingDescription":
    "Хочу видеть код, вывод команд и подробности изменений на всех этапах разработки.",
  "occupationOnboarding.officeMode": "Офисный режим",
  "occupationOnboarding.officeModeDescription":
    "Мне важны ход и результат задачи, без кода, вывода команд и других технических деталей.",
  "collab.presence.unavailable": "Совместная работа выключена",
  "collab.presence.onlySelf": "Только вы",
  "collab.presence.online": "В сети: {count}",
  "collab.presence.reconnecting": "Переподключение",
  "collab.presence.hint":
    "Совместная работа подключена; ваши правки синхронизируются с другими участниками в реальном времени.",
  "collab.presence.tooltip": "В сети: {names}",
  "occupationOnboarding.suggestionsHeading": "Предлагаемые задачи",
  "occupationOnboarding.infrastructure": "QA / Эксплуатация / Безопасность",
  "occupationOnboarding.product": "Продукт / Проекты / Решения",
  "occupationOnboarding.design": "UI / UX / Визуальный дизайн",
  "occupationOnboarding.creator": "Медиа / Создание контента",
  "occupationOnboarding.operations":
    "Операции / Коммерция / Поддержка клиентов",
  "occupationOnboarding.marketing": "Маркетинг / Бренд / PR",
  "occupationOnboarding.finance": "Финансы / Учёт / Консалтинг",
  "occupationOnboarding.independent": "Предпринимательство / Фриланс / OPC",
  "occupationOnboarding.accounting": "Бухгалтерия / Аудит / Налоги",
  "occupationOnboarding.legal": "Право / Администрирование / HR",
  "occupationOnboarding.skip": "Пропустить",
  "occupationOnboarding.start": "Начать",
  "occupationOnboarding.continue": "Далее",
  "occupationOnboarding.saving": "Сохранение…",
  "occupationOnboarding.back": "Назад",
  "occupationOnboarding.error": "Не удалось сохранить. Повторите попытку.",
  "occupationOnboarding.stepRole": "Ваша работа",
  "occupationOnboarding.stepPreferences": "Предпочтения",
  "occupationOnboarding.heroTitle": "Просто, быстро, в ритме вайба!",
  "occupationOnboarding.heroDescription":
    "Решайте сложные задачи с несколькими агентами.\nДержите всё под контролем, где бы вы ни были.",
  "occupationOnboarding.title": "Чем вы занимаетесь?",
  "occupationOnboarding.description":
    "Выберите вариант, ближе всего к вашей повседневной работе.",
  "occupationOnboarding.office": "Офисный специалист",
  "occupationOnboarding.developer": "ПО / Данные / AI",
  "occupationOnboarding.student": "Учёба / Преподавание / Исследования",
  "occupationOnboarding.other": "Другие профессии",
  "occupationOnboarding.preferences": "Настройте своего рабочего ассистента",
  "occupationOnboarding.preferencesDescription":
    "Выберите, какие функции включить.",
  "occupationOnboarding.migration": "Перенос диалогов",
  "occupationOnboarding.migrationDescription":
    "Перенести историю диалогов из Claude Code",
  "occupationOnboarding.memory": "Включить память рабочего пространства",
  "occupationOnboarding.memoryDescription":
    "Quin будет запоминать ваши предпочтения и контекст работы.",
  "occupationOnboarding.suggestions": "Включить проактивные подсказки задач",
  "occupationOnboarding.suggestionsDescription":
    "Показывать подсказки в новых диалогах. Нажмите, чтобы подставить в поле ввода.",
  "startup.global.silent": "Запуск Quin",
  "startup.global.upgrading": "Обновление локальных данных",
  "startup.global.initializing": "Инициализация локальных данных",
  "startup.global.waiting": "Ожидание подготовки базы данных",
  "startup.global.saving": "Сохранение обновлений",
  "startup.global.finishing": "Завершение запуска",
  "startup.global.servicesFailed":
    "Локальные данные готовы, но сервисы приложения не запустились. Скопируйте диагностику, затем закройте и снова откройте Quin.",
  "startup.global.starting": "Подготовка локальных данных",
  "startup.global.preparing_host_storage": "Подготовка индекса задач",
  "startup.global.preparing_session_storage": "Подготовка истории чатов",
  "startup.global.starting_services": "Запуск Quin",
  "startup.global.ready": "Локальные данные готовы",
  "startup.global.failed": "Ошибка подготовки к запуску",
  "startup.global.help":
    "Quin откроется после завершения подготовки. При большой истории это может занять больше времени. Не закрывайте приложение.",
  "startup.global.diagnostic": "ID диагностики",
  "startup.global.copy": "Копировать диагностику",
  "startup.global.exit": "Выйти",
  "startup.global.copied": "Скопировано",
  "startup.global.copyFailed":
    "Не удалось скопировать. Запишите ID диагностики.",
  "startup.global.error.storage_full":
    "Хранилище заполнено или достигнут лимит. Проверьте диски с данными и системными временными папками. Освободите место или измените квоту и повторите попытку.",
  "startup.global.error.permission_denied":
    "База данных недоступна для записи. Проверьте права на папки данных и временные папки и повторите попытку.",
  "startup.global.error.io_error":
    "Ошибка ввода-вывода базы данных. Проверьте диск или подключение хранилища и повторите попытку.",
  "startup.global.error.out_of_memory":
    "Не удалось выделить память при подготовке данных. Закройте другие приложения и повторите попытку.",
  "startup.global.error.corrupt":
    "База данных, похоже, повреждена. Сохраните данные и диагностику и обратитесь в поддержку. Не удаляйте базу данных.",
  "startup.global.error.checksum_mismatch":
    "Записи миграций не соответствуют этой версии приложения. Сохраните данные и диагностику и обратитесь в поддержку.",
  "startup.global.error.open_failed":
    "Не удалось открыть базу данных. Проверьте, что папка данных существует и доступна, и повторите попытку.",
  "startup.global.error.lock_timeout":
    "Истекло время ожидания блокировки записи базы данных. Возможно, данные обновляет другой процесс Quin или CLI. Повторите после его завершения.",
  "startup.global.error.sql_failed":
    "Подготовка не завершена. Скопируйте диагностику и проверьте логи. Устраните проблему и повторите вручную. Приложение не будет повторять автоматически.",
  "startup.global.error.startup_status_timeout":
    "Статус запуска не получен. Закройте и снова откройте Quin. Если ошибка повторится, передайте диагностику в поддержку.",
  "startup.global.error.transport_closed":
    "Процесс подготовки завершился или отключился. Закройте и снова откройте Quin, чтобы заново проверить записи миграций.",
  "startup.global.error.unsupported_runtime":
    "Настроенный агент не поддерживает подготовку хранилища. Восстановите встроенный агент и снова откройте Quin.",
  "startup.database.checking": "Проверка истории",
  "startup.database.waiting_for_lock":
    "Ожидание подготовки данных другим окном",
  "startup.database.migrating": "Обновление истории",
  "startup.database.committing": "Сохранение обновления",
  "startup.database.ready": "История готова",
  "startup.database.failed": "Не удалось подготовить историю",
  "startup.database.help":
    "Рабочее пространство откроется, когда всё будет готово. Не закрывайте приложение.",
  "startup.database.failedHelp":
    "Исходная база данных сохранена. Проверьте диагностические логи, устраните проблему и повторите попытку.",
  "startup.database.elapsed": "Прошло: {minutes} мин {seconds} с",
  "startup.database.longRunning":
    "При большой истории это может занять больше времени. Приложение всё ещё ждёт завершения работы базы данных.",
  "rewards.title": "Награды",
  "rewards.menuTitle": "Пригласить друга",
  "rewards.menuBadge": "Награды",
  "rewards.loadFailed": "Не удалось загрузить страницу. Повторите попытку.",
  "rewards.openWebsite": "Открыть сайт",
  "bashOutput.open": "Посмотреть вывод: {title}",
  "bashOutput.fullFile": "Полный файл вывода",
  "bashOutput.retry": "Повторить",
  "bashOutput.empty": "Вывода пока нет",
  "bashOutput.status.running": "Выполняется",
  "bashOutput.error.unavailable": "Задача или сеанс недоступны",
  "bashOutput.error.unsupported":
    "Эта среда выполнения не поддерживает фоновый вывод",
  "bashOutput.error.read_failed": "Не удалось прочитать файл вывода",
  "bashOutput.error.query_failed":
    "Не удалось подключиться к среде выполнения задачи",
  "purchase.entry.loading": "Загрузка планов…",
  "purchase.entry.retry": "Не удалось загрузить планы. Повторить",
  "bots.runtime.deliveryFailed": "Не удалось доставить ответ бота",
  "bots.runtime.deliveryFailedDescription":
    "Сообщение не доставлено. Передайте подробности ниже для диагностики. Уведомление исчезнет после следующей успешной отправки.",
  "usageStatusBar.speed": "Скорость",
  "usageStatusBar.turn": "Ход",
  "usageStatusBar.session": "Session",
  "usageStatusBar.context": "Контекст",
  "usageStatusBar.today": "Сегодня",
  "usageStatusBar.subagent": "Subagents",
  "usageStatusBar.tool": "Инструменты",
  "usageStatusBar.quota": "Квота",
  "usageStatusBar.quotaStale": "Данные могут быть устаревшими",
  "usageStatusBar.quotaScale.prefix": "Шкала: ",
  "usageStatusBar.quotaScale.balanceDanger": "Баланс ≤{value} ",
  "usageStatusBar.quotaScale.balanceWarn": " ≤{value} ",
  "usageStatusBar.quotaScale.planDanger": "≥{value} использовано ",
  "usageStatusBar.quotaScale.planWarn": " ≥{value} ",
  "usageStatusBar.quotaScale.otherwise": " иначе ",
  "usageStatusBar.quotaScale.red": "красный",
  "usageStatusBar.quotaScale.blue": "синий",
  "usageStatusBar.quotaScale.green": "зелёный",
  "usageStatusBar.quotaReason.no_plan": "Тариф не оформлен",
  "usageStatusBar.quotaReason.auth_failed":
    "Неверные или просроченные учётные данные",
  "usageStatusBar.quotaReason.unsupported": "Запрос квоты не поддерживается",
  "usageStatusBar.quotaReason.parse_error": "Не удалось разобрать данные квоты",
  "usageStatusBar.quotaReason.network":
    "Сетевая ошибка, не удалось запросить квоту",
  "usageStatusBar.count.requests": "Запросов: {count}",
  "usageStatusBar.count.turns": "Ходов: {count}",
  "usageStatusBar.subagentRunning": "Выполняется: {running}",
  "usageStatusBar.detail.turnTitle": "Ход · запросов: {requests}",
  "usageStatusBar.detail.sessionTitle": "Итого за сеанс · все запросы",
  "usageStatusBar.detail.sessionTotal": "Всего",
  "usageStatusBar.detail.sessionScale": "Шкала",
  "usageStatusBar.detail.sessionRange": "Диапазон времени: {range}",
  "usageStatusBar.detail.rangeEmpty": "— — —",
  "usageStatusBar.detail.model": "По моделям",
  "usageStatusBar.detail.outputSpeed": "Скорость вывода",
  "usageStatusBar.detail.unratedNote": "Token не учтено в скорости: {tokens}",
  "usageStatusBar.detail.contextTitle": "Окно контекста",
  "usageStatusBar.detail.speedTitle": "Скорость генерации · среднее за сеанс",
  "usageStatusBar.detail.speedCurrent": "Текущее значение",
  "usageStatusBar.detail.speedAverage": "Среднее",
  "usageStatusBar.detail.speedRecent": "Последний сегмент",
  "usageStatusBar.detail.speedTier": "Уровень",
  "usageStatusBar.detail.speedScope": "Охват",
  "usageStatusBar.detail.speedScopeText":
    "Все завершённые запросы в этом сеансе: Σ вывода (включая размышления) ÷ Σ времени генерации; ожидание инструментов и subagent не учитываются",
  "usageStatusBar.speedTier.0": "Очень медленно",
  "usageStatusBar.speedTier.1": "Умеренно",
  "usageStatusBar.speedTier.2": "Ровно",
  "usageStatusBar.speedTier.3": "Быстро",
  "usageStatusBar.speedTier.4": "Очень быстро",
  "usageStatusBar.speedTier.5": "Стремительно",
  "usageStatusBar.speedTier.6": "Сверхбыстро",
  "usageStatusBar.speedTier.7": "Максимальная скорость",
  "usageStatusBar.speedTier.8": "Экстремально",
  "usageStatusBar.speedTier.9": "Ультра",
  "usageStatusBar.detail.speedSource": "Источник оценки",
  "usageStatusBar.detail.speedSourceCompleted": "Завершено",
  "usageStatusBar.detail.speedSourceStream": "Потоковая оценка",
  "usageStatusBar.detail.speedNote":
    "Для завершённых ходов используется фактическое время генерации; для потоковых ходов оценка по приращению символов.",
  "usageStatusBar.detail.speedScale.title": "Шкала скорости: ",
  "usageStatusBar.detail.speedScale.lt40": "<40",
  "usageStatusBar.detail.speedScale.40to70": "40-70",
  "usageStatusBar.detail.speedScale.70to150": "70-150",
  "usageStatusBar.detail.speedScale.150to200": "150-200",
  "usageStatusBar.detail.speedScale.200to300": "200-300",
  "usageStatusBar.detail.speedScale.300to500": "300-500",
  "usageStatusBar.detail.speedScale.500to800": "500-800",
  "usageStatusBar.detail.speedScale.800to1000": "800-1000",
  "usageStatusBar.detail.speedScale.1000to2000": "1000-2000",
  "usageStatusBar.detail.speedScale.gt2000": "✦≥2000 Ультра",
  "usageStatusBar.detail.toolTitle": "Вызовы инструментов · всего {calls}",
  "usageStatusBar.detail.toolErrorsSuffix": " · ошибок: {errors}",
  "usageStatusBar.detail.toolCallCount": "Вызовов: {calls}",
  "usageStatusBar.detail.toolsEmpty": "Вызовы инструментов не записаны",
  "usageStatusBar.detail.subagentPanelTitle": "Subagents · текущий сеанс",
  "usageStatusBar.detail.subagentSeparateNote":
    "Учитываются отдельно и не входят в итоги сеанса.",
  "usageStatusBar.detail.todayTitle": "Сегодня · все сеансы",
  "usageStatusBar.detail.todayInput": "Ввод",
  "usageStatusBar.detail.todayOutput": "Вывод",
  "usageStatusBar.detail.todayRequests": "Запросы",
  "usageStatusBar.detail.input": "Ввод",
  "usageStatusBar.detail.output": "Вывод",
  "usageStatusBar.detail.requests": "Запросы",
  "usageStatusBar.detail.perRequestDuration": "На запрос",
  "usageStatusBar.detail.firstTokenLatency": "Первый token",
  "usageStatusBar.detail.totalDuration": "Длительность хода",
  "usageStatusBar.detail.cacheHit": "Попадание в кеш",
  "usageStatusBar.detail.cacheHitInline": " (в кеше: {pct})",
  "usageStatusBar.detail.turns": "Ходы",
  "usageStatusBar.detail.used": "Использовано",
  "usageStatusBar.detail.max": "Лимит",
  "usageStatusBar.detail.remaining": "Осталось",
  "usageStatusBar.detail.toCompactThreshold": "До сжатия",
  "usageStatusBar.detail.calls": "Вызовы",
  "usageStatusBar.detail.errors": "Ошибки",
  "usageStatusBar.detail.count": "Количество",
  "usageStatusBar.detail.running": "Выполняется",
  "usageStatusBar.detail.runningStatus": "Состояние выполнения",
  "usageStatusBar.detail.subagentNoneRunning": "Нет выполняющихся subagent",
  "usageStatusBar.detail.subagentRunningCount": "Выполняется: {count}",
  "usageStatusBar.detail.status": "Состояние",
  "usageStatusBar.detail.balance": "Баланс",
  "usageStatusBar.detail.turnNote":
    "Скорость = Σ эффективного вывода ÷ Σ эффективного времени генерации сегментов; ожидание инструментов между сегментами не учитывается.",
  "usageStatusBar.detail.sessionNote":
    "Суммарное использование всех запросов в этом диалоге.",
  "usageStatusBar.detail.contextNote":
    "При приближении к порогу стоит сжать контекст.",
  "usageStatusBar.detail.toolsNote": "На основе видимых в данный момент строк.",
  "usageStatusBar.detail.subagentNote":
    "На основе видимых в данный момент строк.",
  "offPeak.chatCreated.defaultTitle": "Задача в простое",
  "offPeak.chatCreated.queued": "В очереди на вычисления в простое",
  "offPeak.chatCreated.queuedAt": "№{position} в очереди",
  "offPeak.chatCreated.open": "К задачам в простое",
  "cua.confirmation.title": "Quin Work хочет управлять вашим компьютером",
  "cua.confirmation.unknownAction":
    "(это действие нельзя описать одной строкой)",
  "cua.confirmation.hint":
    "«Разрешить один раз» действует только на это действие. «Всегда разрешать» добавляет приложение в список разрешённых в настройках, где разрешение можно отозвать в любой момент.",
  "cua.confirmation.allowOnce": "Разрешить один раз",
  "cua.confirmation.allowAlways": "Всегда разрешать",
  "cua.confirmation.deny": "Запретить",
  "pwa.install.title": "Установить Quin Work",
  "pwa.install.description":
    "Установите его как приложение, чтобы открывать с рабочего стола и читать уже загруженное без подключения к сети.",
  "pwa.install.action": "Установить",
  "pwa.install.dismiss": "Не сейчас",
  "pwa.install.iosHint":
    "В Safari нажмите «Поделиться» → «На экран „Домой“», чтобы установить.",
  "pwa.update.title": "Доступна новая версия",
  "pwa.update.description":
    "Обновите страницу, чтобы применить её. Текущий сеанс не будет потерян.",
  "pwa.update.action": "Обновить",
  "pwa.update.dismiss": "Позже",
  "marketingTouch.idle": "Готово",
  "marketingTouch.verifying": "Проверка…",
  "marketingTouch.submitting": "Обработка…",
  "marketingTouch.preparing": "Успешно. Подготовка результата…",
  "marketingTouch.failed": "Не удалось выполнить действие. Повторите позже.",
  "marketingTouch.uncertain":
    "Не удалось подтвердить результат. Проверьте свои бонусы позже. Чтобы избежать повторной отправки, в этом сеансе действие повторяться не будет.",
  "marketingTouch.succeeded": "Действие выполнено",
  "workspace.context.lastActivity": "Последняя активность {time}",
  "bots.privateDelivery.retry": "Отправить ответ повторно",
  "bots.privateDelivery.retryHint":
    "Полный ответ будет отправлен повторно в виде текста. Уже полученное содержимое может продублироваться.",
  "bots.privateDelivery.retryFailed":
    "Не удалось отправить. Проверьте подробности ошибки перед повтором.",
  "bots.boundGroups.title": "Привязанные группы",
  "bots.boundGroups.count": "Тем: {count}",
  "bots.boundGroups.countOne": "Тем: {count}",
  "bots.boundGroups.toggle": "Включить группу: {name}",
  "bots.boundGroups.loading": "Загрузка групп…",
  "bots.boundGroups.empty":
    "Привязанных групп нет. Упомяните бота с /enable в группе, чтобы добавить её сюда.",
  "bots.boundGroups.botOff":
    "Бот выключен. Включите его, чтобы менять переключатели групп.",
  "bots.boundGroups.loadFailed":
    "Не удалось загрузить группы. Обновите, чтобы повторить.",
  "bots.boundGroups.saveFailed":
    "Не удалось подтвердить изменение группы. Обновите и повторите попытку.",
  "bots.boundGroups.refresh": "Обновить",
  "bots.topic.open": "Открыть тему в Feishu / Lark",
  "bots.topic.details": "Подробности темы",
  "bots.topic.loading": "Загрузка контекста…",
  "bots.topic.unavailable": "Контекст недоступен. Повторите позже.",
  "bots.topic.coverage":
    "Архивировано сообщений обсуждения: {count}; охвачен только прочитанный диапазон.",
  "bots.topic.gap":
    "Архивировано сообщений обсуждения: {count}; часть истории не охвачена.",
  "bots.topic.historyOn":
    "При следующем упоминании будет прочитано новое обсуждение темы.",
  "bots.topic.historyOff":
    "История темы отключена; отправляются только текущий запрос и явные ссылки.",
  "bots.topic.context": "Контекст и сводка хода",
  "bots.topic.correction":
    "Отправляйте исправления как новый запрос. Исходные записи сохраняются.",
  "bots.group.syncing": "Ответы синхронизируются в группу Feishu/Lark",
  "bots.group.paused": "Синхронизация группы приостановлена",
  "bots.group.sharedWorkspace":
    "Участники совместно используют файлы рабочего пространства.",
  "bots.group.deliveryUnknown": "Доставка в Feishu не подтверждена",
  "bots.group.deliveryFailed": "Не удалось доставить в Feishu",
  "bots.group.confirmReceived": "Проверено: получено",
  "bots.group.confirmNotReceived": "Проверено: не получено",
  "bots.group.resend": "Отправить результат повторно",
  "bots.group.provider.feishu": "Feishu",
  "manualClaimPlan.banner.aria": "Пробный план, доступный для получения",
  "manualClaimPlan.banner.tag": "Ограниченное предложение",
  "manualClaimPlan.banner.unit.tokens": "ТОКЕНОВ",
  "manualClaimPlan.banner.subtitle.daily": "Ежедневный бонус {model}",
  "manualClaimPlan.banner.subtitle.oneTime": "Разовый бонус {model}",
  "manualClaimPlan.claim.ticket.benefit": "{model} {amount} {unit}",
  "manualClaimPlan.claim.ticket.benefit.daily":
    "{model} ежедневно {amount} {unit}",
  "manualClaimPlan.banner.period.daily": "Ежедневно",
  "manualClaimPlan.banner.period.oneTime": "Разово",
  "manualClaimPlan.banner.bonus": "бонус",
  "manualClaimPlan.banner.close": "Закрыть предложение",
  "manualClaimPlan.banner.claim": "Получить",
  "manualClaimPlan.banner.dismissConfirm.title":
    "Вы упустите возможность получить бонус",
  "manualClaimPlan.banner.dismissConfirm.description":
    "Возможностей получить это предложение немного. Если закрыть его, можно упустить шанс. Получить сейчас?",
  "manualClaimPlan.banner.dismissConfirm.claim": "Получить сейчас",
  "manualClaimPlan.banner.dismissConfirm.close": "Всё равно закрыть",
  "manualClaimPlan.claim.success.title": "Теперь вам доступен {plan}",
  "manualClaimPlan.claim.success.description":
    "Start Plan готов к использованию.",
  "manualClaimPlan.claim.success.description.prefix": "",
  "manualClaimPlan.claim.success.description.suffix": " готов к использованию.",
  "manualClaimPlan.claim.success.pending.description.prefix": "",
  "manualClaimPlan.claim.success.pending.description.beforeTime":
    " станет доступен ",
  "manualClaimPlan.claim.success.pending.description.afterTime": ".",
  "manualClaimPlan.claim.failure.title": "Не удалось получить",
  "manualClaimPlan.claim.failure.notFound": "Такого плана не существует.",
  "manualClaimPlan.claim.failure.unavailable":
    "Предложение завершено или недоступно.",
  "manualClaimPlan.claim.failure.alreadyClaimed": "Вы уже получили этот план.",
  "manualClaimPlan.claim.failure.ineligible":
    "Ваш аккаунт или версия приложения не подходят для этого предложения.",
  "manualClaimPlan.claim.failure.quotaExhausted": "Квота на сегодня исчерпана.",
  "manualClaimPlan.claim.failure.quotaExhausted.nextTime":
    "Квота на сегодня исчерпана. Загляните в следующий раз.",
  "manualClaimPlan.claim.failure.quotaExhausted.tomorrow":
    "Квота на сегодня исчерпана. Попробуйте завтра.",
  "manualClaimPlan.claim.failure.invalidRequest":
    "Недопустимый запрос. Обновите страницу и повторите попытку.",
  "manualClaimPlan.claim.failure.loginRequired":
    "Войдите, чтобы получить этот план.",
  "manualClaimPlan.claim.failure.generic":
    "Не удалось получить. Повторите позже.",
  "manualClaimPlan.claim.startUsingUnavailable":
    "Start Plan ещё не готов. Настройки модели не изменены; обновите и повторите позже.",
  "manualClaimPlan.claim.dialog.confirm": "Начать использовать",
  "manualClaimPlan.claim.dialog.modelSettings": "Посмотреть план",
  "manualClaimPlan.claim.dialog.acknowledge": "Понятно",
  "manualClaimPlan.claim.dialog.startsAt": "Начало",
  "manualClaimPlan.claim.dialog.endsAt": "Действует до",
  "manualClaimPlan.claim.dialog.replay": "Повторить анимацию билета",
  "manualClaimPlan.claim.share.label": "Копировать и поделиться",
  "manualClaimPlan.claim.share.close": "Закрыть",
  "manualClaimPlan.claim.share.getImage": "Получить изображение",
  "manualClaimPlan.claim.share.saveImage": "Сохранить изображение",
  "manualClaimPlan.claim.share.copyImage": "Копировать изображение",
  "manualClaimPlan.claim.share.copyText": "Копировать текст",
  "manualClaimPlan.claim.share.copyTextSucceeded": "Текст скопирован",
  "manualClaimPlan.claim.share.copyImageSucceeded": "Изображение скопировано",
  "manualClaimPlan.claim.share.actionFailed":
    "Не удалось поделиться. Повторите попытку.",
  "manualClaimPlan.claim.share.twitterText":
    "Я получил {subtitle} в Quin. Скачайте и установите Quin, чтобы получить свой. https://www.quinwork.com",
  "manualClaimPlan.claim.share.twitterTextLabel": "Текст поста для Twitter/X",
  "browser.design.contextUnavailable":
    "Нет поля ввода, которое может это принять. Сначала откройте редактируемый диалог",
  "browser.design.panel": "Панель настройки",
  "browser.design.pluginCheckFailed":
    "Не удалось загрузить состояние плагина Design. Повторите попытку.",
  "browser.design.pluginRequired.action": "Открыть страницу плагина",
  "browser.design.pluginRequired.description":
    "Чтобы выбирать элементы, установите и включите плагин Design на его странице.",
  "browser.design.pluginRequired.title": "Требуется плагин Design",
  "browser.design.slideNext": "Следующий слайд",
  "browser.design.slidePrev": "Предыдущий слайд",
  "browser.design.toolbar": "Инструменты дизайна",
  "browser.design.variant": "Версия",
  "browser.design.variant.all": "Все версии",
  "browser.export.failed": "Не удалось экспортировать. Повторите попытку.",
  "browser.export.pdf": "Экспорт в PDF",
  "browser.export.png": "Экспорт в PNG",
  "browser.export.success": "Экспортировано в {path}",
  "browser.recentVisits.remove": "Удалить из недавних посещений",
  "browser.recentVisits.title": "Недавно посещённые",
  "browser.responsive.preset": "Предустановка устройства",
  "browser.responsive.preset.phone": "Телефон",
  "browser.responsive.preset.tablet": "Планшет",
  "browser.responsive.preset.desktop": "Компьютер",
  "browser.responsive.preset.slide": "Слайд",
  "browser.responsive.preset.custom": "Свой размер",
  "fileManager.title": "Файлы",
  "fileManager.empty": "Выберите файл в навигации",
  "conversationShare.manage.nav": "Общий доступ",
  "conversationShare.manage.loginTitle":
    "Войдите, чтобы управлять общим доступом",
  "conversationShare.manage.loginDescription":
    "Войдите с учётной записью, использованной при создании ссылок.",
  "conversationShare.manage.login": "Войти",
  "conversationShare.manage.loading": "Загрузка…",
  "conversationShare.manage.loadFailed": "Не удалось загрузить список ссылок.",
  "conversationShare.manage.retry": "Повторить",
  "conversationShare.manage.emptyTitle": "Активных ссылок нет",
  "conversationShare.manage.emptyDescription":
    "Ссылки, созданные в сеансах, появятся здесь. Просроченные не показываются.",
  "conversationShare.manage.statusActive": "Активно",
  "conversationShare.manage.statusRevoked": "Остановлено",
  "conversationShare.manage.visibilityPrivate": "Только я",
  "conversationShare.manage.visibilityLink": "Все, у кого есть ссылка",
  "conversationShare.manage.importReadonly": "Только просмотр",
  "conversationShare.manage.importImportable": "Импорт и продолжение",
  "conversationShare.manage.remainingDay": "Остался 1 день",
  "conversationShare.manage.remainingDays": "Осталось {count} дн.",
  "conversationShare.manage.remainingHour": "Остался 1 час",
  "conversationShare.manage.remainingHours": "Осталось {count} ч",
  "conversationShare.manage.remainingLessThanHour": "Осталось меньше часа",
  "conversationShare.manage.createdAt": "Создано {time}",
  "conversationShare.manage.expiresAt": "Истекает {time}",
  "conversationShare.manage.copyLink": "Копировать ссылку",
  "conversationShare.manage.copied": "Скопировано",
  "conversationShare.manage.open": "Открыть страницу",
  "conversationShare.manage.more": "Ещё действия",
  "conversationShare.manage.revoke": "Остановить доступ",
  "conversationShare.manage.restore": "Возобновить доступ",
  "conversationShare.manage.remove": "Удалить",
  "conversationShare.manage.loadMore": "Показать ещё",
  "conversationShare.manage.loadingMore": "Загрузка…",
  "conversationShare.manage.loadMoreFailed":
    "Не удалось загрузить ещё. Повторите попытку.",
  "conversationShare.manage.cancel": "Отмена",
  "conversationShare.manage.revokeTitle": "Остановить этот доступ?",
  "conversationShare.manage.revokeDescription":
    "Ссылка сразу перестанет работать. Доступ можно возобновить позже. Ссылки на скачивание на уже открытых страницах скоро истекут; импортированные копии не затронуты.",
  "conversationShare.manage.removeTitle": "Удалить этот доступ?",
  "conversationShare.manage.removeDescription":
    "Ссылка перестанет работать навсегда, а общий контент будет удалён. Отменить это нельзя.",
  "conversationShare.manage.rowFailed":
    "Не удалось выполнить действие. Повторите попытку.",
  "conversationShare.manage.rowRateLimited":
    "Слишком много запросов. Повторите попытку позже.",
  "conversationShare.manage.rowRemovedNotice":
    "Недоступная ссылка удалена из списка.",
  "conversationShare.trigger": "Поделиться",
  "conversationShare.shareTitle": "Заголовок публикации",
  "conversationShare.permissionLabel": "Доступ",
  "conversationShare.expiry.label": "Срок",
  "conversationShare.expiry.oneHour": "1 час",
  "conversationShare.expiry.oneDay": "1 день",
  "conversationShare.expiry.sevenDays": "7 дней",
  "conversationShare.expiry.thirtyDays": "30 дней",
  "conversationShare.expiry.genericDays": "Дней: {count}",
  "conversationShare.permission.private": "Только я",
  "conversationShare.permission.linkViewer": "По ссылке: только просмотр",
  "conversationShare.permission.linkViewerSummary":
    "По ссылке: только просмотр",
  "conversationShare.permission.linkEditor": "По ссылке: импорт и продолжение",
  "conversationShare.permission.linkEditorSummary":
    "По ссылке: импорт и продолжение",
  "conversationShare.permission.privateSummary": "Только я",
  "conversationShare.openLink": "Открыть страницу публикации",
  "conversationShare.result.title": "Публикация создана",
  "conversationShare.result.openInBrowser": "Открыть в браузере",
  "conversationShare.result.dismiss": "Закрыть результат публикации",
  "conversationShare.generatingLink": "Создание ссылки",
  "conversationShare.copyLink": "Копировать ссылку",
  "conversationShare.copySucceeded": "Ссылка скопирована",
  "conversationShare.publishSucceeded": "Ссылка создана",
  "conversationShare.publishSucceededWithSkips":
    "Ссылка создана; пропущено файлов: {count}",
  "conversationShare.copyFailed": "Не удалось скопировать ссылку",
  "conversationShare.publishFailed":
    "Не удалось создать ссылку. Повторите попытку.",
  "conversationShare.error.authenticationRequired":
    "Войдите в Quin, чтобы поделиться. Если вы уже вошли, войдите снова и повторите попытку.",
  "conversationShare.error.featureDisabled":
    "Публикация сейчас недоступна. Повторите позже.",
  "conversationShare.error.artifactNotAllowed":
    "Тип просматриваемого файла не поддерживается для публикации. Снимите выбор с этого диалога и повторите.",
  "conversationShare.error.limitExceeded":
    "Выбранный диалог или его файлы превышают лимит публикации. Выберите меньше диалогов.",
  "conversationShare.error.rateLimited":
    "Слишком много попыток. Подождите немного и повторите.",
  "conversationShare.error.invalidContractHttp":
    "Сервис публикации вернул HTTP {status}. Повторите попытку; если проблема сохранится, передайте подробности ошибки.",
  "conversationShare.error.invalidContract":
    "Quin не смог прочитать ответ сервиса публикации, поэтому публикация не завершена. Повторите позже. Если ошибка сохранится, скопируйте ID запроса из подробностей ошибки и обратитесь в поддержку.",
  "conversationShare.issue.clientRequestIdLabel": "ID клиентского запроса",
  "conversationShare.issue.codeLabel": "Код ошибки",
  "conversationShare.error.network":
    "Соединение прервано или истекло время ожидания. Проверьте сеть и повторите попытку.",
  "conversationShare.error.safetyCheckTimeout":
    "Проверка безопасности заняла слишком много времени. Повторите позже.",
  "conversationShare.error.invalidSelection":
    "Выбранный диалог изменился. Откройте панель публикации заново и выберите его снова.",
  "conversationShare.error.invalidConversation":
    "Выбранный диалог нельзя опубликовать. Просмотрите проблемы и повторите попытку.",
  "conversationShare.error.runningTurn":
    "Выбранный ход ещё выполняется. Снимите выбор или дождитесь завершения, прежде чем делиться.",
  "conversationShare.error.streamingRow":
    "Выбранный ответ ещё генерируется. Дождитесь завершения хода, прежде чем делиться.",
  "conversationShare.error.activeToolCall":
    "Выбранный вызов инструмента ещё активен. Дождитесь его завершения, прежде чем делиться.",
  "conversationShare.error.activeSubagent":
    "Выбранная подзадача ещё выполняется. Дождитесь её завершения, прежде чем делиться.",
  "conversationShare.error.inputAttachment":
    "Не удалось опубликовать вложение пользователя. Проверьте, что оно существует, и повторите попытку.",
  "conversationShare.error.inlineToolImage":
    "Выбранный ход содержит неподдерживаемое встроенное изображение инструмента. Снимите выбор с хода и повторите.",
  "conversationShare.error.unsupportedTimeline":
    "Выбранный ход содержит неподдерживаемую ветку или запись восстановления. Снимите выбор с хода и повторите.",
  "conversationShare.error.unsafeUrl":
    "Выбранное содержимое содержит локальный или встроенный URL файла. Удалите его перед публикацией.",
  "conversationShare.error.missingProductTurn":
    "Выбранный диалог неполный. Откройте панель публикации заново и выберите ход снова.",
  "conversationShare.error.artifactTypeNotAllowed":
    "Тип просматриваемого файла не разрешён для публикации. Снимите выбор с его хода и повторите.",
  "conversationShare.error.artifactExtensionMissing":
    "У просматриваемого файла нет допустимого расширения. Проверьте файл и повторите.",
  "conversationShare.error.artifactOutsideWorkspace":
    "Просматриваемый файл находится вне текущего рабочего пространства. Создайте его заново или переместите и повторите.",
  "conversationShare.error.artifactChanged":
    "Просматриваемый файл изменился до публикации. Создайте файл предпросмотра заново и повторите.",
  "conversationShare.error.artifactReadFailed":
    "Не удалось прочитать просматриваемый файл. Проверьте, что он существует и доступен, и повторите.",
  "conversationShare.error.artifactSizeLimit":
    "Файл превышает лимит размера. Снимите выбор с хода или используйте файл поменьше и повторите.",
  "conversationShare.error.artifactManifest":
    "Манифест файлов предпросмотра неполный. Создайте файл заново и обновите панель публикации.",
  "conversationShare.error.payloadLimit":
    "Выбранный диалог или файлы превышают лимит публикации. Выберите меньше и повторите.",
  "conversationShare.error.disclosureRequired":
    "Проверьте и подтвердите публикуемое содержимое перед созданием ссылки.",
  "conversationShare.error.uploadFailed":
    "Загрузка не завершена или состояние публикации изменилось. Повторите попытку.",
  "conversationShare.error.connectionUnavailable":
    "Подключение к приложению не готово. Откройте панель публикации заново и повторите.",
  "conversationShare.error.noShareableContent":
    "В текущем выборе нет содержимого для публикации. Выберите другие ходы.",
  "conversationShare.error.summary":
    "Не удалось опубликовать: найдено проблем: {count}. Подробности — на панели публикации.",
  "conversationShare.issue.artifactTypeNotAllowed":
    "Ход {turnOrdinal}: {artifactDisplayName} ({artifactType}) нельзя опубликовать, он будет пропущен. Поддерживаемые типы: {allowedFormats}.",
  "conversationShare.issue.artifactExtensionMissing":
    "Ход {turnOrdinal}: у файла предпросмотра нет допустимого расширения. Проверьте имя файла и повторите.",
  "conversationShare.issue.artifactOutsideWorkspace":
    "Ход {turnOrdinal}: файл предпросмотра вне текущего рабочего пространства. Переместите или создайте его заново и повторите.",
  "conversationShare.issue.artifactChanged":
    "Ход {turnOrdinal}: {artifactDisplayName} изменился во время чтения. Создайте файл заново и повторите.",
  "conversationShare.issue.contentUnavailable":
    "Часть содержимого рабочих процессов публикуется в виде сводки. См. примечания о доступности в публикации.",
  "conversationShare.issue.artifactReadFailed":
    "Ход {turnOrdinal}: не удалось прочитать {artifactDisplayName}. Проверьте, что файл существует и доступен.",
  "conversationShare.issue.inputAttachment":
    "Ход {turnOrdinal} содержит вложение пользователя, которое не поддерживается в этой версии. Снимите выбор с этого хода.",
  "conversationShare.issue.inputAttachmentUnavailable":
    "Ход {turnOrdinal} содержит вложение пользователя, которое больше не существует или не читается.",
  "conversationShare.issue.inlineToolImage":
    "Ход {turnOrdinal} содержит встроенное изображение инструмента, которое нельзя включить в публичную публикацию.",
  "conversationShare.issue.runningTurn":
    "Ход {turnOrdinal} ещё выполняется. Дождитесь завершения или снимите выбор.",
  "conversationShare.issue.streamingRow":
    "Ход {turnOrdinal} ещё генерируется. Дождитесь завершения или снимите выбор.",
  "conversationShare.issue.activeToolCall":
    "В ходе {turnOrdinal} есть незавершённый вызов инструмента. Снимите выбор с этого хода.",
  "conversationShare.issue.activeSubagent":
    "В ходе {turnOrdinal} выполняется подзадача. Дождитесь завершения или снимите выбор.",
  "conversationShare.issue.unsupportedTimeline":
    "Ход {turnOrdinal} содержит запись хронологии, которую нельзя включить в публичную публикацию.",
  "conversationShare.issue.noShareableContent":
    "В текущем выборе нет содержимого для публикации. Выберите другие ходы.",
  "conversationShare.issue.unsafeUrl":
    "Ход {turnOrdinal} содержит локальный или встроенный адрес файла, это не поддерживается. Удалите его и повторите.",
  "conversationShare.issue.missingProductTurn":
    "В выборе нет полного идентификатора хода. Выберите диалог заново.",
  "conversationShare.issue.invalidSelection":
    "Выбранные ходы изменились. Вернитесь к выбору и выберите их снова.",
  "conversationShare.issue.invalidConversation":
    "Выбранный диалог неполный. Снимите выбор с затронутых ходов и повторите.",
  "conversationShare.issue.staleConversation":
    "Диалог изменился во время подготовки публикации. Вернитесь к выбору и повторите.",
  "conversationShare.issue.rowsLimit":
    "В диалоге строк: {actual}, лимит: {limit}. Уменьшите число выбранных ходов.",
  "conversationShare.issue.artifactCountLimit":
    "В диалоге артефактов: {actual}, лимит: {limit}. Уменьшите число выбранных ходов.",
  "conversationShare.issue.artifactSizeLimit":
    "Размер {artifactDisplayName}: {actual}, лимит на файл: {limit}. Снимите выбор с хода или создайте файл меньшего размера.",
  "conversationShare.issue.artifactTotalSizeLimit":
    "Общий размер артефактов: {actual}, лимит: {limit}. Уменьшите число артефактов или снимите выбор с затронутых ходов.",
  "conversationShare.issue.payloadSizeLimit":
    "Размер запроса публикации: {actual}, лимит: {limit}. Уменьшите число выбранных ходов или артефактов.",
  "conversationShare.issue.artifactManifest":
    "Манифест артефактов предпросмотра дублируется или неполный. Создайте файлы заново и обновите панель публикации.",
  "conversationShare.issue.uploadIncomplete":
    "Подтверждение загрузки для {artifactDisplayName} не соответствует файлу. Убедитесь, что он не изменился, и повторите.",
  "conversationShare.issue.unknown":
    "Публикация не удалась на этапе {phase}; причину определить не удалось. Повторите попытку и передайте подробности ошибки, если проблема сохранится.",
  "conversationShare.issue.details": "Подробности ошибки",
  "conversationShare.issue.requestIdLabel": "ID запроса на сервере",
  "conversationShare.issue.requestIdMissing":
    "ID запроса на сервере не получен.",
  "conversationShare.issue.copyRequestId": "Копировать ID запроса",
  "conversationShare.issue.deselectTurn": "Снять выбор с хода",
  "conversationShare.issue.retryPreflight": "Проверить снова",
  "conversationShare.issue.more": "Ещё не показано проблем: {count}.",
  "conversationShare.warning.summary":
    "Опубликовано. Пропущено файлов: {count}, они не включены в ссылку.",
  "conversationShare.warning.artifactSkipped":
    "Ход {turnOrdinal}: не удалось прочитать {artifactDisplayName}, файл пропущен. Если он нужен в публикации, создайте его заново и поделитесь снова.",
  "conversationShare.warning.inputAttachmentSkipped":
    "Ход {turnOrdinal}: входное вложение не включено в публикацию; текст хода опубликован.",
  "conversationShare.warning.inputAttachmentUnavailable":
    "Ход {turnOrdinal}: {artifactDisplayName} больше не существует или не читается и пропущен.",
  "conversationShare.warning.artifactTypeSkipped":
    "Ход {turnOrdinal}: {artifactDisplayName} ({artifactType}) не поддерживается и пропущен. Поддерживаемые типы: {allowedFormats}.",
  "conversationShare.warning.artifactChangedSkipped":
    "Ход {turnOrdinal}: {artifactDisplayName} изменился до публикации и пропущен.",
  "conversationShare.partial.panelLabel": "Выберите диалоги для публикации",
  "conversationShare.partial.empty": "Нет завершённых диалогов для публикации",
  "conversationShare.partial.preflightChecking":
    "Проверка содержимого публикации…",
  "conversationShare.partial.preflightBlocked":
    "Часть содержимого нельзя опубликовать. Сначала устраните проблемы ниже.",
  "conversationShare.partial.preflightSkipped":
    "Файлов не будет включено в публикацию: {count}. Если продолжить, они будут пропущены.",
  "conversationShare.partial.preflightDeferred":
    "Часть файлов пока нельзя проверить. Они будут проверены снова при публикации.",
  "conversationShare.publish.failedTitle": "Не удалось опубликовать",
  "conversationShare.publish.failedDescription":
    "Причина и подробности ошибки ниже.",
  "conversationShare.publish.retry": "Повторить",
  "conversationShare.publish.footerMeta": "Ходов диалога: {selected}, {access}",
  "conversationShare.publish.failedFooter":
    "Ваш выбор сохранён. Просмотрите ошибку и повторите.",
  "conversationShare.partial.selectAll": "Выбрать все",
  "conversationShare.partial.selectionCount": "{selected}/{total}",
  "conversationShare.partial.cancel": "Отмена",
  "conversationShare.partial.confirm": "Создать ссылку",
  "conversationShare.partial.publishing": "Создание…",
  "conversationShare.progress.collecting": "Сбор диалога и артефактов…",
  "conversationShare.progress.uploading": "Загрузка артефактов…",
  "conversationShare.progress.checking": "Подтверждение публикации…",
  "conversationShare.progress.collectingFailed":
    "Не удалось собрать диалог и артефакты",
  "conversationShare.progress.uploadingFailed":
    "Не удалось загрузить артефакты",
  "conversationShare.progress.checkingFailed":
    "Не удалось подтвердить публикацию",
  "conversationShare.phase.collecting": "Подготовка содержимого",
  "conversationShare.phase.uploading": "Загрузка артефактов",
  "conversationShare.phase.checking": "Подтверждение публикации",
  "conversationShare.phase.collectingComplete": "Диалог и артефакты готовы",
  "conversationShare.phase.uploadingComplete": "Артефакты загружены",
  "conversationShare.phase.uploadingActive": "Загрузка {completed} / {total}",
  "conversationShare.phase.collectingPending": "Ожидание начала",
  "conversationShare.phase.uploadingPending": "Ожидание подготовки",
  "conversationShare.phase.checkingPending": "Ожидание загрузки",
  "conversationShare.phase.failed": "Ошибка",
  "conversationShare.publicWarning":
    "Проверьте диалоги, входные и выходные данные инструментов и артефакты на наличие конфиденциальной информации.",
  "conversationShare.disclosure.description": "Автоматических проверок нет.",
  "conversationShare.disclosure.checkbox":
    "Я проверил: конфиденциальных данных нет.",
  "conversationShare.disclosure.scope.trigger": "Что проверить",
  "conversationShare.disclosure.scope.title": "Область проверки",
  "conversationShare.disclosure.scope.reviewLabel": "Проверьте эти области",
  "conversationShare.disclosure.scope.conversation":
    "Содержимое диалога: сообщения пользователя, ответы ассистента и заголовки задач",
  "conversationShare.disclosure.scope.sensitiveLabel":
    "Проверьте особенно внимательно",
  "conversationShare.disclosure.scope.sensitive":
    "Учётные данные, токены, пароли, закрытые ключи, внутренние адреса и персональные данные",
  "conversationShare.disclosure.scope.note":
    "Система не сканирует и не скрывает это содержимое автоматически. Проверьте каждый пункт перед публикацией.",
  "conversationShare.import.source": "Импортировано из публикации: {title}",
  "conversationShare.import.dividerLabel": "Импортировано из публикации",
  "conversationShare.import.fallbackRemoteWorkspace":
    "Импортировано из публикации: {title}. Текущее рабочее пространство удалённое, импорт в него пока не поддерживается, поэтому сеанс создан в локальном рабочем пространстве {workspacePath}.",
  "conversationShare.import.fallbackDefaultWorkspace":
    "Импортировано из публикации: {title}. Целевое рабочее пространство недоступно, поэтому сеанс создан в рабочем пространстве по умолчанию {workspacePath}.",
  "conversationShare.import.downloading":
    "Загрузка общих файлов: {completed}/{total}",
  "conversationShare.import.installing": "Установка общих файлов",
  "conversationShare.import.committing": "Создание общего диалога",
  "conversationShare.import.loginRequired":
    "Эту публикацию нельзя импортировать анонимно. Войдите в Quin и повторите попытку",
  "conversationShare.import.notFound":
    "Публикация не найдена или доступ запрещён. Проверьте ссылку и аккаунт.",
  "conversationShare.import.expired":
    "Срок публикации истёк. Попросите автора создать новую",
  "conversationShare.import.integrityFailed":
    "Проверка публикации не пройдена. Попросите автора создать новую ссылку.",
  "conversationShare.import.failed":
    "Не удалось импортировать публикацию. Повторите позже; если проблема сохранится, обратитесь в поддержку.",
  "conversationShare.import.integrityFailedWithArtifact":
    "Проверка общего файла {artifactDisplayName} не пройдена; импорт остановлен. Попросите автора создать новую ссылку.",
  "conversationShare.import.failedWithArtifact":
    "Не удалось скачать общий файл {artifactDisplayName}. Проверьте сеть и повторите попытку.",
  "conversationShare.import.retry": "Повторить",
  "conversationShare.range.adjust": "Изменить",
  "conversationShare.range.confirm": "Подтвердить",
  "conversationShare.range.exceeded": "Сверх лимита строк: {count}",
  "conversationShare.range.label": "Что публикуется",
  "conversationShare.range.locate": "Найти в диалоге",
  "conversationShare.range.selected": "Выбрано: {count}",
  "conversationShare.preflight.reviewIssues": "Проблемы публикации",
  "conversationShare.preflight.reviewSkipped":
    "Файлы будут пропущены · Подробнее",
  "conversationShare.preflight.reviewDeferred":
    "Часть файлов нужно проверить · Подробнее",
  "conversationShare.popover.title": "Поделиться диалогом",
  "conversationShare.range.all": "Все завершённые ходы · {count}",
  "conversationShare.artifact.dashboardInvalid": "Не удалось показать дашборд",
  "conversationShare.artifact.dashboardUnavailable": "Дашборд недоступен",
  "conversationShare.artifact.limitExceeded":
    "Превышен лимит размера публикации",
  "conversationShare.artifact.loading": "Загрузка…",
  "conversationShare.artifact.notIncluded": "Этот артефакт не включён",
  "conversationShare.artifact.openDownload": "Открыть / скачать",
  "conversationShare.artifact.openFile": "Открыть файл",
  "conversationShare.artifact.previewFailed":
    "Ошибка предпросмотра; попробуйте открыть файл",
  "conversationShare.artifact.resourceUnavailable": "Ресурс недоступен",
  "conversationShare.artifact.sourceUnavailable": "Источник недоступен",
  "conversationShare.artifact.unsupported":
    "Не поддерживается в этой публикации",
  "conversationShare.capturedSnapshot": "Снимок на момент публикации",
  "conversationShare.workflowPartial":
    "Часть данных рабочего процесса в этом снимке недоступна",
  "conversationShare.workflowSnapshot":
    "Снимок на момент выполнения инструмента; не обновляется",
  "conversationShare.workflowUnavailable":
    "Снимок рабочего процесса недоступен",
  "pluginCreator.add": "Добавить",
  "pluginCreator.create": "Создать плагин",
  "pluginCreator.addMarketplace": "Добавить маркетплейс плагинов",
  "plugins.startupTimeout.notice":
    "Загрузка плагинов превысила лимит времени, поэтому в этот запуск плагины недоступны. Перезапустите Quin Work, чтобы повторить попытку.",
  "pluginCreator.unavailable":
    "Plugin Creator недоступен. Проверьте подключение, затем включите или восстановите Plugin Creator в маркетплейсе и повторите.",
  "carousel.previousSlide": "Предыдущий слайд",
  "carousel.nextSlide": "Следующий слайд",
  "quickPick.title": "Палитра команд",
  "quickPick.description":
    "Поиск и запуск команд, доступных в этом рабочем пространстве.",
  "quickPick.placeholder": "Введите команду",
  "quickPick.empty": "Подходящих команд нет.",
  "quickPick.commandFailed": "Ошибка команды: {error}",
  "quickPick.find.title": "Поиск в задаче",
  "quickPick.find.description":
    "Поиск по сообщениям и изменениям файлов в текущей задаче.",
  "quickPick.find.results": "Результаты: {current} / {total}",
  "quickPick.find.placeholder.conversation": "Поиск по сообщениям...",
  "quickPick.find.placeholder.changes": "Поиск по изменениям файлов...",
  "quickPick.find.noResults.conversation": "Сообщения не найдены",
  "quickPick.find.noResults.changes": "Изменения файлов не найдены",
  "quickPick.find.empty.conversation": "Начните ввод для поиска по сообщениям",
  "quickPick.find.empty.changes":
    "Начните ввод для поиска по изменённым файлам",
  "quickPick.find.previous": "Предыдущий результат",
  "quickPick.find.next": "Следующий результат",
  "quickPick.find.scope.conversation": "Поиск по сообщениям",
  "quickPick.find.scope.changes": "Поиск по изменениям файлов",
  "quickPick.find.scope.tooltip": "Переключить область поиска: сообщения/файлы",
  "quickPick.section.suggested": "Предложенные",
  "quickPick.section.recommended": "Рекомендуемые",
  "quickPick.section.chat": "Чат",
  "quickPick.section.navigation": "Навигация",
  "quickPick.section.panels": "Панели",
  "quickPick.section.configure": "Настройка",
  "quickPick.section.panel": "Панели",
  "quickPick.section.config": "Конфигурация",
  "quickPick.section.app": "Приложение",
  "quickPick.command.newTask": "Новая задача",
  "quickPick.command.openWorkspace": "Открыть рабочее пространство",
  "quickPick.command.openFile": "Поиск файлов",
  "quickPick.command.settings": "Настройки",
  "quickPick.command.previousConversation": "Предыдущая задача",
  "quickPick.command.nextConversation": "Следующая задача",
  "quickPick.command.find": "Поиск задач",
  "quickPick.command.goBack": "Назад",
  "quickPick.command.goForward": "Вперёд",
  "quickPick.command.switchThemeToDark": "Включить тёмную тему",
  "quickPick.command.switchThemeToLight": "Включить светлую тему",
  "quickPick.command.mcpServers": "MCP-серверы",
  "quickPick.command.personalization": "Персонализация",
  "quickPick.command.skills": "Навыки",
  "quickPick.command.toggleSidebar": "Показать/скрыть боковую панель",
  "quickPick.command.toggleTerminal": "Показать/скрыть терминал",
  "quickPick.command.togglePreview": "Показать/скрыть предпросмотр",
  "quickPick.command.addTerminalTab": "Добавить вкладку терминала",
  "quickPick.command.addBrowserTab": "Добавить вкладку браузера",
  "quickPick.command.addReviewTab": "Добавить вкладку ревью",
  "quickPick.command.toggleSidePane": "Показать/скрыть панель",
  "quickPick.command.toggleBrowserPanel": "Показать/скрыть панель браузера",
  "quickPick.command.toggleDiffPanel": "Перейти к панели diff",
  "quickPick.command.feedback": "Обратная связь",
  "quickPick.command.myTickets": "Мои обращения",
  "quickPick.command.community": "Сообщество",
  "quickPick.command.productDocs": "Документация",
  "quickPick.command.login": "Подключиться",
  "quickPick.command.logout": "Отключиться",
  "commandCenter.placeholder": "Поиск действий, задач или файлов",
  "commandCenter.open": "Поиск",
  "commandCenter.noResults": "Ничего не найдено",
  "commandCenter.scopeTabs": "Разделы центра команд",
  "commandCenter.scope.all": "Все",
  "commandCenter.scope.commands": "Действия",
  "commandCenter.scope.conversations": "Задачи",
  "commandCenter.scope.files": "Файлы",
  "commandCenter.history": "История поиска",
  "commandCenter.clearHistory": "Очистить историю поиска",
  "commandCenter.expandHistory": "Развернуть историю поиска",
  "commandCenter.collapseHistory": "Свернуть историю поиска",
  "commandCenter.section.recentChanges": "Недавние изменения",
  "commandCenter.section.recentTasks": "Недавние задачи",
  "commandCenter.section.commands": "Быстрые действия",
  "commandCenter.section.conversations": "Задачи",
  "commandCenter.section.files": "Файлы",
  "commandCenter.empty.recentChanges":
    "В текущей задаче нет недавних изменений",
  "commandCenter.empty.recentTasks": "Нет недавних задач",
  "commandCenter.moreResults": "Показать больше результатов",
  "confirmDialog.taskDeleteTitle": "Удалить эту задачу?",
  "confirmDialog.taskDeleteDescription":
    "Задача будет безвозвратно удалена с этого устройства; восстановить её в Quin Work потом нельзя. Действуйте осторожно.",
  "confirmDialog.archivedTaskDeleteTitle": "Удалить эту архивную задачу?",
  "confirmDialog.archivedTaskDeleteDescription":
    "Задачи будут удалены из списка задач и из архива.",
  "taskList.deleteAllArchived": "Удалить все архивные задачи",
  "taskList.archivedActions": "Действия с архивом",
  "taskList.archivedTaskCount": "Архивных задач: {count}",
  "taskList.deleteAllArchivedMenu": "Удалить все архивные задачи…",
  "taskList.deleteAllArchivedTitle": "Удалить архивные задачи ({count})?",
  "taskList.deleteAllArchivedBusy": "Обработка…",
  "taskList.deleteAllArchivedUnavailable":
    "Сейчас нельзя обработать проекты: {projects}. Повторите после переподключения.",
  "taskList.deleteAllArchivedResult":
    "Удалено: {deleted}, пропущено: {skipped}, с ошибкой: {failed}.",
  "taskList.deleteAllArchivedError":
    "Не удалось выполнить операцию или обновить список. Обновите, чтобы проверить оставшиеся задачи.",
  "confirmDialog.taskArchiveTitle": "Архивировать «{taskTitle}»?",
  "confirmDialog.taskArchiveDescription":
    "Задача исчезнет из текущего списка и останется в архивированных задачах в настройках, где её можно будет удалить безвозвратно.",
  "confirmDialog.taskArchiveSkipNextTime": "Больше не спрашивать",
  "confirmDialog.projectRemoveTitle": "Удалить этот проект?",
  "confirmDialog.projectRemoveDescription":
    "Проект «{projectName}» будет убран с боковой панели, но файлы на диске останутся нетронутыми.",
  "bots.title": "Боты",
  "bots.description": "Подключайте внешние чаты и webhook к ботам Quin.",
  "bots.listTitle": "Боты",
  "bots.addBot": "Новый бот",
  "bots.addBinding": "Добавить привязку",
  "bots.setup.chooseBot": "Выбор бота",
  "bots.setup.createBot": "Создание бота",
  "bots.setup.createAndTest": "Проверить и продолжить",
  "bots.setup.bindBot": "Привязка бота",
  "bots.setup.setBot": "Настройка бота",
  "bots.setup.next": "Далее",
  "bots.setup.finish": "Готово",
  "bots.setup.bindDescription":
    "Создайте код привязки и отправьте команду привязки в личный чат с ботом.",
  "bots.setup.bindCodeCreating": "Создание кода привязки...",
  "bots.setup.bindExpiresIn": "Код привязки истекает через {time}",
  "bots.setup.bindRegenerating": "Код привязки истёк. Создаётся новый...",
  "bots.setup.refreshBindCode": "Обновить код",
  "bots.setup.bound":
    "Привязано пользователей: {count}. Продолжите настройку бота.",
  "bots.setup.bindAdvanceIn": "Продолжение через {seconds} с.",
  "bots.setup.allowedWorkspaces": "Разрешённые рабочие пространства",
  "bots.setup.allowedAll": "Разрешить все рабочие пространства (*)",
  "bots.setup.allowedSelected": "Разрешить только выбранные",
  "bots.setup.allowedAllShort": "Все",
  "bots.setup.allowedSelectedShort": "Выбранные",
  "bots.setup.allowedAllDescription":
    "Бот может использовать все настроенные рабочие пространства.",
  "bots.setupDescription.chooseBot":
    "Выберите сторонний чат-бот для подключения.",
  "bots.setupDescription.createBot":
    "Введите учётные данные бота или webhook. На следующем шаге сначала проверяется подключение.",
  "bots.setupDescription.bindBot":
    "Создайте код привязки и привяжите аккаунт в личном чате с ботом.",
  "bots.setupDescription.setBot":
    "Задайте контекст по умолчанию, разрешённые рабочие пространства и детализацию ответов.",
  "bots.setup.guide.createTitle": "Подготовка",
  "bots.setup.guide.bindTitle": "Привязка",
  "bots.setup.guide.createNote":
    "Сначала подготовьте стороннюю платформу, затем вернитесь и нажмите «Проверить и продолжить».",
  "bots.setup.callbackUrlTitle": "URL обратного вызова",
  "bots.setup.callbackUrlDescription.webhook":
    "Внешняя система должна отправлять callback входящих сообщений на этот адрес. Асинхронные исходящие ответы по-прежнему идут на Webhook URL, указанный слева.",
  "bots.setup.callbackUrlDescription.webhookBind":
    "Привязка webhook использует тот же endpoint: отправьте сюда личный callback-запрос с text = /bind <code>.",
  "bots.setup.guide.telegram.create.1":
    "Откройте @BotFather в Telegram и создайте нового бота.",
  "bots.setup.guide.telegram.create.2":
    "Скопируйте HTTP API token, который выдал BotFather, и вставьте его в эту форму.",
  "bots.setup.guide.telegram.create.3":
    "Лучше сразу открыть личный чат с ботом: команду привязки нужно отправить туда.",
  "bots.setup.guide.telegram.bind.1":
    "Вернитесь в Telegram и откройте личный чат с созданным ботом.",
  "bots.setup.guide.telegram.bind.2":
    "Если чат ещё не начат, нажмите Start или отправьте любое сообщение, затем отправьте {command}.",
  "bots.setup.guide.telegram.bind.3":
    "Вернитесь сюда, когда Telegram подтвердит успешную привязку.",
  "bots.setup.guide.weixin.create.1":
    "Запустите вход в Weixin по QR-коду, отсканируйте код в Weixin и подтвердите на телефоне.",
  "bots.setup.guide.weixin.create.2":
    "Quin автоматически сохраняет bot_token от iLink; после сканирования отправьте боту в Weixin любое сообщение, чтобы активировать чат.",
  "bots.setup.guide.weixin.create.3":
    "Quin использует встроенный клиент iLink: `/ilink/bot/getupdates` для long polling и `/ilink/bot/sendmessage` для ответов.",
  "bots.setup.guide.weixin.bind.1":
    "Откройте личный чат Weixin, который нужно привязать.",
  "bots.setup.guide.weixin.bind.2": "Отправьте {command}.",
  "bots.setup.guide.weixin.bind.3":
    "После успешной привязки вернитесь сюда, чтобы задать рабочее пространство и параметры CLI.",
  "bots.setup.guide.feishu.create.1":
    "Создайте собственное приложение в консоли разработчика Feishu/Lark и включите возможность бота.",
  "bots.setup.guide.feishu.create.2":
    "Скопируйте App ID и App Secret, затем включите события постоянного соединения для `im.message.receive_v1` и действий карточек.",
  "bots.setup.guide.feishu.create.3":
    "Выберите здесь нужный домен Feishu или Lark и вставьте учётные данные в форму.",
  "bots.setup.guide.feishu.bind.1":
    "Установите приложение в свой тенант и откройте личный чат с ботом.",
  "bots.setup.guide.feishu.bind.2": "Отправьте {command} в этот личный чат.",
  "bots.setup.guide.feishu.bind.3":
    "После успешной привязки вернитесь сюда, чтобы задать рабочее пространство и параметры CLI.",
  "bots.setup.guide.webhook.create.1":
    "Режиму webhook не нужен собственный бот в сторонней платформе: интеграции достаточно отправлять сообщения в Quin методом POST.",
  "bots.setup.guide.webhook.create.2":
    "Сначала задайте общий секрет; добавьте исходящий webhook URL, если нужны асинхронные ответы.",
  "bots.setup.guide.webhook.create.3":
    "Используйте один постоянный userId для каждого внешнего пользователя, чтобы привязка и контекст относились к одному человеку.",
  "bots.setup.guide.webhook.bind.1":
    "Отправьте POST-callback личного сообщения на endpoint Quin `/api/bots/webhook`.",
  "bots.setup.guide.webhook.bind.2":
    'В теле запроса должны быть как минимум этот botId, стабильный userId, `chatType: "private"`, а text должен быть равен {command}.',
  "bots.setup.guide.webhook.bind.3":
    "Если у бота есть секрет, также передайте `x-quin-bot-secret`; после успешной привязки вернитесь сюда.",
  "bots.setup.footer.choose":
    "Выберите поддерживаемого бота, чтобы продолжить.",
  "bots.setup.footer.create":
    "Перед привязкой проверка подключения должна пройти успешно.",
  "bots.setup.testSuccess": "Проверка подключения пройдена",
  "bots.setup.testFailed": "Проверка подключения не пройдена",
  "bots.setup.footer.bind":
    "Код привязки сначала разрешает все рабочие пространства; итоговая область сохраняется на следующем шаге.",
  "bots.setup.footer.set":
    "«Готово» включает бота и возвращает его в список добавленных.",
  "bots.setup.discardTitle": "Отменить создание бота?",
  "bots.setup.discardDescription":
    "Настройка не завершена. Временный бот будет удалён.",
  "bots.setup.discardConfirm": "Отменить настройку",
  "bots.refresh": "Обновить ботов",
  "bots.namePlaceholder": "Имя бота",
  "bots.credentialPlaceholder": "Привязать бота",
  "bots.weixinBotTokenPlaceholder":
    "Сохраняется после входа по QR; можно вставить bot_token вручную",
  "bots.webhookSecretPlaceholder": "Секрет webhook",
  "bots.webhookUrlPlaceholder": "Исходящий webhook URL",
  "bots.feishuAppIdPlaceholder": "Feishu App ID",
  "bots.feishuAppSecretPlaceholder": "Feishu App Secret",
  "bots.callbackSecretPlaceholder": "Секрет callback",
  "bots.feishuRegistrationTitle": "Создать приложение по QR",
  "bots.feishuRegistrationDescription":
    "Отсканируйте, чтобы создать приложение и сохранить учётные данные.",
  "bots.feishuRegistrationButton": "Сканировать",
  "bots.feishuRegistrationQrAlt": "QR-код регистрации приложения Feishu",
  "bots.feishuRegistrationScanHint":
    "Отсканируйте в Feishu/Lark и подтвердите создание приложения.",
  "bots.feishuRegistrationScanHint.feishu":
    "Отсканируйте в Feishu и подтвердите создание приложения.",
  "bots.feishuRegistrationScanHint.lark":
    "Отсканируйте в Lark и подтвердите создание приложения.",
  "bots.feishuRegistrationStarted": "Регистрация в Feishu начата",
  "bots.feishuRegistrationSuccess":
    "Учётные данные приложения Feishu заполнены",
  "bots.feishuRegistrationFailed":
    "Не удалось начать регистрацию в Feishu: {error}",
  "bots.feishuRegistrationExpired": "QR-код истёк. Начните заново.",
  "bots.feishuRegistration.access_denied": "В регистрации отказано.",
  "bots.feishuRegistration.expired": "QR-код истёк. Начните заново.",
  "bots.feishuRegistration.error": "Ошибка регистрации.",
  "bots.enabledToggle": "Включить {name}",
  "bots.replyGranularity": "Детализация ответов бота",
  "bots.replyGranularity.description": "Уровень детализации сообщений.",
  "bots.replyGranularity.assistantChanges": "Обычный ответ",
  "bots.replyGranularity.assistantChanges.description":
    "Отправлять текст ассистента и изменения файлов, без хода вызовов инструментов.",
  "bots.replyGranularity.assistantToolcallsChanges": "Полный ответ",
  "bots.replyGranularity.assistantToolcallsChanges.description":
    "Отправлять текст ассистента, ход вызовов инструментов и изменения файлов.",
  "bots.replyGranularity.summaryChanges": "Краткий ответ",
  "bots.replyGranularity.summaryChanges.description":
    "Отправлять только итоговый результат и сводку изменений — меньше уведомлений.",
  "bots.replyGranularity.streamingCard": "Потоковая карточка",
  "bots.replyGranularity.streamingCard.description":
    "Feishu/Lark поддерживают только потоковые карточки Card JSON 2.0; вызовы инструментов показываются лишь свёрнутыми сводками.",
  "bots.add": "Добавить",
  "bots.channel.telegram": "Telegram",
  "bots.channel.weixin": "Weixin",
  "bots.channel.feishu": "Feishu",
  "bots.channel.lark": "Lark",
  "bots.channel.dingding": "DingTalk",
  "bots.channel.discord": "Discord",
  "bots.channel.wecom": "WeCom",
  "bots.channel.webhook": "Webhook",
  "bots.newBot.title": "Новый бот",
  "bots.newBot.chooseChannel": "Выберите канал",
  "bots.newBot.description":
    "Выберите, где бот будет получать сообщения. После выбора канала настройте учётные данные, привязку, разрешённые рабочие пространства и параметры по умолчанию.",
  "bots.newBot.selectProviderHint":
    "Выберите канал справа, чтобы создать бота.",
  "bots.newBot.fallbackName": "Новый бот",
  "bots.newBot.comingSoon": "Скоро",
  "bots.newBot.providerDescription.telegram":
    "Создайте бота, затем привяжите сообщением.",
  "bots.newBot.providerDescription.weixin":
    "Войдите по QR; первое сообщение активирует чат.",
  "bots.newBot.providerDescription.feishu":
    "Создайте приложение по QR, затем привяжите сообщением.",
  "bots.newBot.providerDescription.lark":
    "Создайте приложение по QR, затем привяжите сообщением.",
  "bots.newBot.providerDescription.dingding":
    "Интеграция с ботом DingTalk запланирована.",
  "bots.newBot.providerDescription.webhook":
    "Получайте callback из своей системы и при необходимости отправляйте ответы обратно.",
  "bots.newBot.providerDescription.discord":
    "Интеграция с ботом Discord запланирована.",
  "bots.newBot.providerDescription.wecom":
    "Интеграция с ботом WeCom запланирована.",
  "bots.empty": "Боты не настроены.",
  "bots.name": "Имя бота",
  "bots.provider": "Канал",
  "bots.enabled": "Включён",
  "bots.enabled.description":
    "Включить или выключить бота и сбросить его состояние.",
  "bots.credential": "Учётные данные",
  "bots.webhookSecret": "Секрет webhook",
  "bots.webhookUrl": "Webhook URL",
  "bots.providerSettings": "Настройки канала",
  "bots.providerSettings.telegram": "Сохраните token от BotFather.",
  "bots.providerSettings.weixin":
    "Учётные данные сохраняются после сканирования; первое сообщение в Weixin активирует чат.",
  "bots.providerSettings.feishu":
    "Отсканируйте, чтобы получить учётные данные приложения.",
  "bots.providerSettings.lark":
    "Отсканируйте, чтобы получить учётные данные приложения.",
  "bots.providerSettings.webhook":
    "Webhook использует секрет callback для входящих запросов и необязательный исходящий URL для ответов.",
  "bots.providerSettings.discord": "Поддержка Discord пока недоступна.",
  "bots.providerSettings.wecom": "Поддержка WeCom пока недоступна.",
  "bots.telegramBotToken": "Привязать бота",
  "bots.weixinRegistrationTitle": "Вход в Weixin по QR",
  "bots.weixinRegistrationDescription":
    "Войдите по QR, затем отправьте любое сообщение в Weixin, чтобы активировать чат.",
  "bots.weixinRegistrationButton": "Сканировать",
  "bots.weixinRegistrationQrAlt": "QR-код входа в Weixin",
  "bots.weixinRegistrationScanHint":
    "Отсканируйте в Weixin и подтвердите вход.",
  "bots.weixinRegistrationStarted": "Вход в Weixin по QR начат",
  "bots.weixinRegistrationSuccess":
    "Бот Weixin привязан. Отправьте любое сообщение в Weixin, чтобы активировать его.",
  "bots.weixinActivationHint":
    "Отправьте боту любое сообщение в Weixin; в ответ на первое придут приветствие и список команд.",
  "bots.weixinRegistrationFailed":
    "Не удалось начать вход в Weixin по QR: {error}",
  "bots.weixinRegistration.pending": "Ожидание сканирования",
  "bots.weixinRegistration.scanned": "Отсканировано, ожидание подтверждения",
  "bots.weixinRegistration.success": "Вход выполнен",
  "bots.weixinRegistration.expired": "QR-код истёк. Начните заново.",
  "bots.weixinRegistration.error": "Ошибка входа.",
  "bots.weixinBotToken": "Weixin bot_token",
  "bots.feishuAppSecret": "Feishu App Secret",
  "bots.callbackSecret": "Секрет callback",
  "bots.webhookOutboundUrl": "Исходящий Webhook URL",
  "bots.webhookAuthHeaderName": "Имя заголовка авторизации",
  "bots.feishuAppId": "Feishu App ID",
  "bots.saveSecrets": "Сохранить секреты",
  "bots.saveSecret": "Сохранить",
  "bots.removeSecret": "Удалить секрет",
  "bots.removeSecretFailed": "Не удалось удалить секрет: {error}",
  "bots.botToken": "Привязать бота",
  "bots.botTokenDescription.telegram": "Сохраните token от BotFather.",
  "bots.botTokenDescription.feishu":
    "Отсканируйте, чтобы получить учётные данные приложения.",
  "bots.botTokenDescription.lark":
    "Отсканируйте, чтобы получить учётные данные приложения.",
  "bots.botTokenDescription.weixin":
    "Учётные данные сохраняются после сканирования.",
  "bots.botTokenDescription.webhook":
    "Используется для подключения этого webhook-бота.",
  "bots.telegramBotFatherQrAlt": "QR-код Telegram BotFather",
  "bots.telegramBotFatherScanHint":
    "Отсканируйте, чтобы открыть BotFather, создайте бота и вставьте token.",
  "bots.openBotFather": "Открыть BotFather",
  "bots.connected": "Подключён",
  "bots.notConnected": "Не подключён",
  "bots.runtime.telegramLongPollingRunning": "Telegram long polling работает.",
  "bots.runtime.telegramLongPollingStarting":
    "Telegram long polling запускается.",
  "bots.runtime.telegramLongPollingStopped":
    "Telegram long polling остановлен.",
  "bots.runtime.telegramLongPollingHandledElsewhere":
    "Telegram long polling обрабатывается другим окном Quin.",
  "bots.runtime.telegramTokenMissing": "Нет учётных данных бота Telegram.",
  "bots.runtime.telegramPollingFailedRetrying":
    "Ошибка опроса Telegram; повтор.",
  "bots.runtime.feishuWebSocketStarting": "Feishu WebSocket запускается.",
  "bots.runtime.feishuWebSocketConnecting": "Feishu WebSocket подключается.",
  "bots.runtime.feishuWebSocketRunning": "Feishu WebSocket работает.",
  "bots.runtime.feishuWebSocketStopped": "Feishu WebSocket остановлен.",
  "bots.runtime.connectionFailed": "Ошибка подключения бота",
  "bots.runtime.feishuConnectionFailed": "Ошибка подключения к Feishu",
  "bots.runtime.larkConnectionFailed": "Ошибка подключения к Lark",
  "bots.runtime.cannotConnectFeishu": "Не удаётся подключиться к Feishu",
  "bots.runtime.cannotConnectLark": "Не удаётся подключиться к Lark",
  "bots.runtime.feishuConnectionInterrupted": "Подключение к Feishu прервано",
  "bots.runtime.larkConnectionInterrupted": "Подключение к Lark прервано",
  "bots.runtime.boundConnectionInterrupted": "Отключено",
  "bots.runtime.boundConnectionInterruptedDescription":
    "Бот привязан, но его постоянное подключение прервано.",
  "bots.runtime.credentialsSavedConnectionFailedDescription":
    "Учётные данные приложения сохранены, но постоянное подключение не установлено.",
  "bots.runtime.connectionBlocksBinding":
    "Бот не может получать сообщения, поэтому привязка временно недоступна.",
  "bots.runtime.feishuConnectionRecoverySuggestion":
    "Возможно, достигнут лимит постоянных подключений или Feishu перегружен. Повторите позже; если проблема сохранится, привяжите нового бота.",
  "bots.runtime.larkConnectionRecoverySuggestion":
    "Возможно, достигнут лимит постоянных подключений или Lark перегружен. Повторите позже; если проблема сохранится, привяжите нового бота.",
  "bots.runtime.errorCode": "Код ошибки",
  "bots.runtime.errorDetail": "Подробности",
  "bots.runtime.unknownError": "Неизвестная ошибка подключения",
  "bots.runtime.weixinLongPollingRunning": "Weixin long polling работает.",
  "bots.runtime.weixinLongPollingStarting": "Weixin long polling запускается.",
  "bots.runtime.weixinLongPollingStopped": "Weixin long polling остановлен.",
  "bots.runtime.botDisabled": "Бот выключен.",
  "bots.scanQrCode": "Сканировать QR-код",
  "bots.authorizationQr": "QR-код авторизации",
  "bots.bindCommand": "Команда привязки",
  "bots.binding": "Привязка",
  "bots.allowedCommands": "Разрешённые команды",
  "bots.unbound": "Не привязан",
  "bots.generateBindCode": "Создать код привязки",
  "bots.resetState": "Сбросить состояние",
  "bots.allowedWorkspaces": "Доступ к проектам",
  "bots.allowedWorkspaces.all": "Все",
  "bots.allowedWorkspaces.mode.all": "Все проекты",
  "bots.allowedWorkspaces.mode.selected": "Выбранные проекты",
  "bots.allowedWorkspaces.allDescription":
    "Бот может использовать любой настроенный проект.",
  "bots.allowedWorkspaces.selectedDescription":
    "Бот может использовать выбранные проекты: {count}.",
  "bots.botMeta":
    "Привязано пользователей: {users} · рабочее пространство {workspace}",
  "bots.botSummary":
    "Пользователей: {users} · пространств: {workspaces} · {workspace}",
  "bots.userCount": "Пользователей: {count}",
  "bots.editDescription":
    "Состояние, контекст по умолчанию, детализация ответов и привязанные пользователи.",
  "bots.edit.basicSettings": "Основные настройки",
  "bots.edit.binding": "Привязанные пользователи",
  "bots.edit.emptyUsers":
    "Привязанных пользователей нет. Создайте код привязки и отправьте команду привязки в личный чат с ботом.",
  "bots.edit.userWorkspaces": "Разрешено рабочих пространств: {count}",
  "bots.test": "Проверить",
  "bots.bind": "Привязать",
  "bots.unbind": "Отвязать",
  "bots.delete": "Удалить бота",
  "bots.delete.description": "Удалить этого бота.",
  "bots.deleteConfirmTitle": "Удалить бота «{name}»?",
  "bots.deleteConfirmDescription":
    "Будут удалены конфигурация бота, учётные данные и состояние привязки. Это действие необратимо.",
  "bots.bindCode": "Код привязки",
  "bots.bindHint": "Отправьте {command} в личный чат с ботом.",
  "bots.bindCodeExpires": "Код привязки истекает через {time}",
  "bots.bindCodeExpired": "Код привязки истёк. Создайте новый.",
  "bots.bindSuccess": "Привязка выполнена",
  "bots.copyBindCommand": "Копировать команду привязки",
  "bots.bindCommandGuide":
    "Скопируйте команду привязки ниже и отправьте её боту в личном чате.",
  "bots.bindCommandStep.copy": "Скопируйте команду привязки",
  "bots.bindCommandStep.openChat": "Откройте личный чат с ботом",
  "bots.bindCommandStep.send":
    "Вставьте и отправьте её, чтобы привязать текущее рабочее пространство",
  "bots.bindCommandCopied":
    "Команда привязки скопирована. Откройте личный чат с ботом, вставьте и отправьте её.",
  "bots.bindCommandCopyFailed":
    "Не удалось скопировать команду привязки: {error}",
  "bots.loadFailed": "Не удалось загрузить ботов: {error}",
  "bots.saveSuccess": "Бот сохранён",
  "bots.saveFailed": "Не удалось сохранить бота: {error}",
  "bots.storageRecovery.title": "Данные ботов требуют восстановления",
  "bots.storageRecovery.description":
    "{files} повреждён. Создайте резервную копию и пересоздайте файл, чтобы продолжить добавлять ботов.",
  "bots.storageRecovery.action": "Резервная копия и восстановление",
  "bots.storageRecovery.confirmTitle":
    "Создать резервную копию и восстановить данные ботов?",
  "bots.storageRecovery.configImpact":
    "Файл конфигурации повреждён. После восстановления существующих ботов нужно добавить заново.",
  "bots.storageRecovery.stateImpact":
    "Файл состояния повреждён. Конфигурация ботов сохраняется, но текущие привязки задач, авторизации групп и курсоры сообщений сбрасываются. Создайте сеансы заново или авторизуйте группы повторно.",
  "bots.storageRecovery.backupDescription":
    "Повреждённые файлы сначала копируются в исходный каталог. При неудачном копировании восстановление не выполняется. Учётные данные и история задач сохраняются.",
  "bots.storageRecovery.confirm": "Подтвердить восстановление",
  "bots.storageRecovery.success":
    "Копия создана и данные восстановлены. Можно снова добавлять ботов. Копии находятся в каталоге исходного файла.",
  "bots.storageRecovery.failed":
    "Восстановление не завершено. Проверьте права на каталог и свободное место, затем повторите. Если данные изменились, подтвердите восстановление снова.",
  "bots.testFailed": "Проверка бота не пройдена: {error}",
  "bots.bindCodeCreated": "Код привязки создан",
  "bots.bindCodeFailed": "Не удалось создать код привязки: {error}",
  "bots.unbindSuccess": "Бот отвязан",
  "bots.unbindFailed": "Не удалось отвязать бота: {error}",
  "bots.deleteFailed": "Не удалось удалить бота: {error}",
  "welcome.title": "Добро пожаловать в Quin",
  "welcome.username": "Имя пользователя",
  "welcome.password": "Пароль",
  "welcome.login": "Войти",
  "welcome.loggingIn": "Вход...",
  "welcome.loginFailed": "Не удалось войти",
  "login.title": "Добро пожаловать в Quin",
  "login.description": "Подключите аккаунт, чтобы начать работу с Quin",
  "login.oauth.activeProviderHint":
    "Текущий провайдер: {provider}. Повторный вход заменит текущую учётную запись.",
  "login.oauth.loadingProviders": "Загрузка провайдеров аккаунтов...",
  "login.oauth.button": "Продолжить с {provider}",
  "login.oauth.button.zai": "Подключиться к Z.ai",
  "login.oauth.button.bigmodel": "Подключиться к BigModel",
  "login.oauth.regionTag.zai": "Global",
  "login.oauth.regionTag.bigmodel": "CN",
  "login.oauth.waiting": "Ожидание аутентификации {provider}...",
  "login.oauth.loginFailure": "Не удалось войти, повторите попытку",
  "login.oauth.cancel": "Отмена",
  "login.oauth.retry": "Повторить вход",
  "login.expired.title": "Сеанс истёк",
  "login.expired.description": "Для безопасности аккаунта войдите снова.",
  "login.expired.action": "Войти снова",
  "login.expired.restart": "Подтвердить и перезапустить",
  "login.selfHosted.connect": "Подключить собственный экземпляр",
  "login.selfHosted.waiting":
    "Браузер открыт — завершите вход в нём; учётные данные этого экземпляра сохранятся автоматически.",
  "login.useApiKey": "Использовать API Key",
  "login.apiKey.title": "API Key",
  "login.apiKey.placeholder": "Введите API Key",
  "login.apiKey.providerLabel": "Провайдер API Key",
  "login.apiKey.providerLoading": "Загрузка провайдеров…",
  "login.apiKey.getApiKey": "Получить API Key",
  "login.apiKey.cancel": "Отмена",
  "login.apiKey.continue": "Продолжить",
  "login.apiKey.emptyError": "Введите API Key.",
  "login.apiKey.providerMissingError":
    "Встроенная конфигурация провайдера {provider} не найдена. Повторите попытку позже.",
  "login.apiKey.saveError": "Не удалось сохранить API Key: {error}",
  "login.apiKey.skipError": "Не удалось пропустить настройку API Key: {error}",
  "login.skip": "Пропустить",
  "app.currentTheme": "Текущая: {theme}",
  "app.login": "Подключиться",
  "app.logout": "Отключиться",
  "logout.confirm.title": "Отключиться и перезапустить Quin?",
  "logout.confirm.descriptionWithRunningSessions":
    "Запущено сеансов: {count}. Отключение прервёт их и перезапустит приложение.",
  "logout.confirm.descriptionDefault":
    "После отключения приложение перезапустится. Аккаунт нужно будет подключить заново.",
  "logout.confirm.ok": "Отключиться и перезапустить",
  "logout.confirm.cancel": "Отмена",
  "sidebar.profile.accountId": "ID: {id}",
  "sidebar.profile.copyUserId": "Нажмите, чтобы скопировать ID пользователя",
  "sidebar.profile.userIdCopied": "ID пользователя скопирован",
  "sidebar.profile.userIdCopyFailed":
    "Не удалось скопировать. Повторите попытку",
  "sidebar.profile.notLoggedIn": "Подключиться",
  "app.selectFile": "Выберите файл, чтобы начать",
  "app.workspace": "Рабочее пространство",
  "browser.title": "Браузер",
  "browser.addressPlaceholder": "Введите URL и нажмите Enter",
  "browser.permission.promptAriaLabel": "Запрос разрешения сайта",
  "browser.permission.wantsToUse": "запрашивает доступ:",
  "browser.permission.siteInfo": "Сведения о сайте",
  "browser.permission.settings": "Разрешения сайта",
  "browser.permission.close": "Закрыть",
  "browser.permission.saved":
    "Разрешения обновлены. Перезагрузите страницу, чтобы применить их к активным ресурсам.",
  "browser.permission.readError": "Не удалось загрузить разрешения.",
  "browser.permission.saveError": "Не удалось сохранить изменения разрешений.",
  "browser.permission.resetError": "Не удалось сбросить разрешения.",
  "browser.permission.retry": "Повторить",
  "browser.permission.unsupported":
    "Разрешения сайтов доступны в браузере настольного приложения.",
  "browser.permission.reset": "Сбросить разрешения сайта",
  "browser.permission.resetDone":
    "Разрешения сброшены. Перезагрузите страницу, чтобы снова запросить доступ.",
  "browser.permission.allowOnce": "Разрешить один раз",
  "browser.permission.denyThisTime": "Не разрешать",
  "browser.permission.allowAlways": "Разрешить на этом сайте",
  "browser.permission.blockAlways": "Блокировать",
  "browser.permission.cancel": "Отмена",
  "browser.permission.share": "Поделиться",
  "browser.permission.media": "камера и микрофон",
  "browser.permission.mediaVideo": "камера",
  "browser.permission.mediaAudio": "микрофон",
  "browser.permission.mediaBoth": "камера и микрофон",
  "browser.permission.clipboardRead": "чтение буфера обмена",
  "browser.permission.geolocation": "местоположение",
  "browser.permission.notifications": "уведомления",
  "browser.permission.midi": "MIDI-устройства",
  "browser.permission.idleDetection": "определение простоя",
  "browser.permission.speakerSelection": "выбор аудиовыхода",
  "browser.permission.windowManagement": "управление окнами",
  "browser.permission.storageAccess": "доступ к хранилищу",
  "browser.permission.keyboardLock": "блокировка клавиатуры",
  "browser.permission.fileSystem": "доступ к файлам",
  "browser.permission.deviceHid": "HID-устройства",
  "browser.permission.deviceUsb": "USB-устройства",
  "browser.permission.deviceSerial": "последовательные порты",
  "browser.permission.deviceBluetooth": "Bluetooth-устройства",
  "browser.permission.unknownCapability": "неизвестная возможность",
  "browser.permission.screenShareTitle": "{origin} запрашивает показ экрана",
  "browser.permission.screenShareDescription":
    "Выберите экран или окно для показа. Выбор действует только для этого сеанса.",
  "browser.permission.deviceTitle":
    "{origin} запрашивает подключение устройства",
  "browser.permission.connect": "Подключить",
  "browser.permission.screenGroup.screen": "Весь экран",
  "browser.permission.screenGroup.window": "Окно",
  "browser.permission.stateAllow": "Разрешить",
  "browser.permission.stateDeny": "Блокировать",
  "browser.permission.stateAsk": "Спрашивать",
  "browser.back": "Назад",
  "browser.forward": "Вперёд",
  "browser.reload": "Обновить",
  "browser.more": "Другие действия браузера",
  "browser.openExternal": "Открыть в браузере по умолчанию",
  "browser.devtools": "Открыть DevTools",
  "browser.responsive.enter": "Свободный размер окна просмотра",
  "browser.responsive.exit": "Выйти из свободного размера",
  "browser.responsive.viewport": "Окно просмотра браузера свободного размера",
  "browser.responsive.resizeWidth": "Изменить ширину окна просмотра",
  "browser.responsive.resizeHeight": "Изменить высоту окна просмотра",
  "browser.responsive.width": "Ширина окна просмотра",
  "browser.responsive.height": "Высота окна просмотра",
  "browser.responsive.zoom": "Масштаб предпросмотра браузера",
  "browser.responsive.fitToWindow": "По размеру окна",
  "browser.responsive.dimensionRangeError":
    "Введите целое число от {min} до {max}",
  "browser.elementPicker.start": "Выбрать элемент страницы для чата",
  "browser.elementPicker.cancel": "Отменить выбор элемента",
  "browser.elementPickerFailed":
    "Не удалось выбрать элемент страницы: {message}",
  "browser.elementPicker.popover.background": "Фон",
  "browser.elementPicker.popover.color": "Цвет",
  "browser.elementPicker.popover.font": "Шрифт",
  "browser.show": "Показать/скрыть браузер",
  "browser.hide": "Показать/скрыть браузер",
  "browser.toggle": "Показать/скрыть браузер",
  "browser.close": "Закрыть панель браузера",
  "browser.desktopOnly":
    "Панель браузера доступна только в настольном приложении",
  "browser.empty": "Вставьте или введите URL, чтобы открыть страницу.",
  "browser.guestFailed.title": "Не удалось запустить встроенный браузер",
  "browser.guestFailed.description":
    "Процесс браузера завершился до показа страницы. Проверьте системное окружение и повторите попытку.",
  "browser.guestFailed.detail": "Рендерер: {reason} (код выхода {exitCode})",
  "browser.guestFailed.retry": "Перезапустить браузер",
  "browser.invalidUrl":
    "Поддерживаются только URL http, https, file, about и data",
  "browser.loadFailed": "Не удалось загрузить страницу: {message}",
  "browser.loadError.title": "Не удалось открыть страницу",
  "browser.loadError.certTitle":
    "HTTPS-сертификат этого сайта не является доверенным",
  "browser.loadError.certHint":
    "Если вы доверяете этому адресу, включите «Игнорировать ошибки сертификатов» в разделе «Настройки → Браузер → Безопасность» и перезапустите приложение.",
  "browser.loadError.retry": "Перезагрузить",
  "browser.resizeDuringOperationWarning":
    "Размер браузера изменился, это может повлиять на текущее автоматическое действие",
  "diff.title": "Diff",
  "diff.toggle": "Показать/скрыть панель diff",
  "diff.close": "Закрыть панель diff",
  "sidePane.expand": "Развернуть боковую панель",
  "sidePane.enterFullscreen": "Развернуть панель",
  "sidePane.exitFullscreen": "Восстановить панель",
  "sidePane.collapse": "Свернуть боковую панель",
  "sidePane.fullView.enter": "Полноэкранный вид",
  "sidePane.fullView.exit": "Выйти из полноэкранного вида",
  "sidePane.fullView.openAnswer": "Показать сообщения",
  "sidePane.fullView.minimize": "Свернуть редактор",
  "sidePane.fullView.restore": "Восстановить редактор",
  "sidePane.fullView.openConversation": "Открыть в полноэкранном виде",
  "sidePane.fullView.handle":
    "Перетащите для перемещения · Нажмите для параметров",
  "sidePane.fullView.expandMessages": "Развернуть сообщения",
  "sidePane.fullView.collapseMessages": "Свернуть сообщения",
  "sidePane.fullView.statusRunning": "Выполняется",
  "sidePane.fullView.statusIdle": "Ожидание",
  "sidePane.openPanel": "Открыть правую панель",
  "sidePane.closePanel": "Закрыть правую панель",
  "sidePane.maximize": "Развернуть панель",
  "sidePane.restoreSize": "Восстановить ширину панели",
  "sidePane.addTab": "Добавить вкладку",
  "newTab.open": "Открыть",
  "newTab.recent": "Недавние",
  "newTab.searchPlaceholder": "Поиск файлов или ввод URL",
  "newTab.filesPlaceholder": "Поиск файлов",
  "newTab.openWebsite": "Открыть сайт",
  "newTab.results": "Результаты поиска",
  "newTab.loading": "Идёт поиск файлов…",
  "newTab.searchError": "Не удалось выполнить поиск файлов",
  "newTab.retry": "Повторить",
  "newTab.noResults": "Нет результатов",
  "newTab.noRecent": "Нет недавно открытых сайтов",
  "newTab.remove": "Убрать из недавних",
  "newTab.showMore": "Показать ещё",
  "newTab.showLess": "Свернуть",
  "newTab.unavailable": "Недоступно в этой среде",
  "sidePane.launcher.empty": "Плагинов пока нет",
  "sidePane.launcher.viewAllPlugins": "Все плагины",
  "sidePane.newTab": "Новая вкладка",
  "sidePane.openTab": "Новая вкладка",
  "sidePane.launcher.review": "Ревью изменений кода и diff.",
  "sidePane.launcher.terminal": "Выполнять команды и смотреть вывод.",
  "sidePane.launcher.browser": "Просматривать сайты и приложения.",
  "sidePane.launcher.canvas": "Просматривайте артефакты диалога на холсте.",
  "sidePane.launcher.selection-side-conversation":
    "Продолжить диалог в боковой панели.",
  "sidePane.launcher.developer-tools":
    "Инспектировать и отлаживать приложение.",
  "sidePane.subagent": "Субагент",
  "sidePane.subagentDirectory": "Субагенты",
  "sidePane.selectionChat": "Побочный диалог",
  "sidePane.workflowRun": "Запуск рабочего процесса",
  "sidePane.workflowDirectory": "Запуски рабочих процессов",
  "sidePane.workflowActor": "Субагент рабочего процесса",
  "sidePane.workflowScript": "Шаги скрипта",
  "sidePane.workflowArtifact": "Артефакт",
  "sidePane.attachmentPreview": "Вложение",
  "subagentDirectory.title": "Субагенты",
  "subagentDirectory.running": "Выполняются",
  "subagentDirectory.runningEmpty": "Нет выполняющихся субагентов",
  "subagentDirectory.ended": "Завершённые",
  "subagentDirectory.showMore": "Показать ещё 20",
  "subagentDirectory.loadFailed": "Не удалось загрузить субагентов.",
  "subagentDirectory.status.running": "Выполняется",
  "subagentDirectory.status.waiting": "Ожидание",
  "subagentDirectory.status.blocked": "Заблокирован",
  "subagentDirectory.status.success": "Завершён",
  "subagentDirectory.status.failed": "Ошибка",
  "subagentDirectory.status.cancelled": "Отменён",
  "subagentDirectory.status.lost": "Потерян",
  "workflowDirectory.title": "Запуски рабочих процессов",
  "workflowDirectory.running": "Выполняются",
  "workflowDirectory.runningEmpty": "Нет выполняющихся рабочих процессов",
  "workflowDirectory.ended": "Завершённые",
  "workflowDirectory.endedEmpty": "Завершённых рабочих процессов пока нет",
  "workflowDirectory.empty":
    "В этом диалоге рабочие процессы ещё не запускались",
  "workflowDirectory.truncated": "Показаны только последние запуски: {count}",
  "workflowDirectory.unavailable":
    "Не удалось получить список запусков рабочих процессов для этого диалога",
  "sidePane.openTabDescription":
    "Выберите вкладку, чтобы открыть её на боковой панели.",
  "sidePane.openFile": "Открыть файл",
  "sidePane.openFileDescription":
    "Открыть файл текущего рабочего пространства в боковой панели.",
  "sidePane.openFilePlaceholder":
    "Поиск файлов в текущем рабочем пространстве...",
  "sidePane.openFileLoading": "Загрузка файлов...",
  "sidePane.openFileEmpty": "Файлы не найдены.",
  "sidePane.openFile.category": "Файлы",
  "sidePane.openFile.emptyQuery": "Начните ввод для поиска файлов",
  "sidePane.review": "Ревью",
  "sidePane.fileTree": "Файлы",
  "pluginUi.loading": "Загрузка интерфейса плагина...",
  "pluginUi.loadFailed": "Не удалось загрузить интерфейс плагина.",
  "pluginUi.retry": "Перезагрузить",
  "pluginUi.pin": "Оставлять развёрнутым",
  "pluginUi.unpin": "Не оставлять развёрнутым",
  "pluginUi.openInSidePane": "Открыть в боковой панели",
  "pluginUi.openedInSidePane": "Открыто в боковой панели",
  "genUi.copyImage": "Копировать изображение",
  "genUi.title": "Интерактивный вид",
  "genUi.desktopOnly":
    "Откройте этот интерактивный вид в настольном приложении",
  "genUi.offline":
    "Рабочее пространство не в сети. Переподключитесь и повторите",
  "genUi.failed": "Не удалось загрузить интерактивный вид",
  "genUi.loading": "Загрузка…",
  "genUi.retry": "Повторить",
  "genUi.tweak": "Изменить дизайн",
  "genUi.expand": "Развернуть",
  "genUi.collapse": "Свернуть",
  "genUi.expanded": "Показано в развёрнутом виде",
  "genUi.confirm": "Интерактивный вид хочет отправить сообщение",
  "genUi.cancel": "Отмена",
  "genUi.send": "Отправить",
  "genUi.incomplete": "Ответ не завершён. Интерактивный вид не загружен.",
  "genUi.waiting": "Интерактивный вид появится после завершения генерации",
  "genUi.invalid": "Недопустимая ссылка на интерактивный вид",
  "genUi.reset": "Сбросить",
  "genUi.original": "Предпросмотр оригинала",
  "genUi.submit": "Отправить изменения дизайна",
  "genUi.from": "Из интерактивного вида {name}",
  "pluginUi.fromPlugin": "Из плагина {name}",
  "pluginUi.followUp.title": "Плагин хочет отправить сообщение от вашего имени",
  "pluginUi.followUp.description":
    "Из плагина {name}. Перед отправкой его можно изменить.",
  "pluginUi.followUp.send": "Отправить",
  "pluginUi.followUp.cancel": "Отмена",
  "pluginUi.modelContext.label": "Контекст плагина",
  "pluginUi.modelContext.remove": "Удалить контекст плагина",
  "sidePane.pluginUi": "Плагин",
  "whiteboard.title": "Доска",
  "whiteboard.defaultName": "Доска",
  "whiteboard.nameLabel": "Название доски",
  "whiteboard.canvasLabel": "Холст доски",
  "whiteboard.tool.pen": "Перо",
  "whiteboard.tool.eraser": "Ластик",
  "whiteboard.color": "Цвет",
  "whiteboard.strokeWidth": "Толщина линии",
  "whiteboard.addToChat": "Добавить в чат",
  "whiteboard.undo": "Отменить",
  "whiteboard.redo": "Повторить",
  "whiteboard.clear": "Очистить",
  "whiteboard.missing": "Эта доска больше недоступна.",
  "whiteboard.exportMissing": "Эта доска больше недоступна.",
  "whiteboard.exportFailed": "Не удалось экспортировать доску: {message}",
  "treemapping.title": "Карта файлов",
  "modelTrajectory.title": "Траектория модели",
  "modelTrajectory.usage.input": "вход {count}",
  "modelTrajectory.usage.output": "выход {count}",
  "root.modelSelection.loadFailed":
    "Не удалось загрузить конфигурацию моделей.",
  "modelTrajectory.openSourceDirectory": "Открыть исходную папку",
  "modelTrajectory.refresh": "Обновить",
  "modelTrajectory.close": "Закрыть",
  "modelTrajectory.loading": "Загрузка траектории…",
  "modelTrajectory.empty":
    "Вызовы модели не записаны (model-io пишет только Quin Agent)",
  "modelTrajectory.error": "Не удалось загрузить траекторию",
  "modelTrajectory.truncatedNotice":
    "Слишком много записей, показаны последние вызовы",
  "modelTrajectory.summaryCalls": "Вызовов: {count}",
  "modelTrajectory.summaryTokens": "Всего токенов",
  "modelTrajectory.attempt": "Попытка {attempt}",
  "modelTrajectory.finish.stop": "Остановлено",
  "modelTrajectory.finish.toolCalls": "Вызов инструмента",
  "modelTrajectory.finish.length": "Лимит длины",
  "modelTrajectory.finish.contentFilter": "Отфильтровано",
  "modelTrajectory.source.main": "Основной сеанс",
  "modelTrajectory.source.sessionTitle": "Генерация заголовка",
  "modelTrajectory.source.compact": "Сжатие",
  "modelTrajectory.source.promptEnhance": "Улучшение промпта",
  "modelTrajectory.source.targetCompletion": "Проверка цели",
  "modelTrajectory.source.subagent": "Субагент",
  "modelTrajectory.source.sidecar": "Sidecar",
  "modelTrajectory.source.unknown": "Неизвестный источник",
  "modelTrajectory.inputSection": "Вход",
  "modelTrajectory.outputSection": "Выход",
  "modelTrajectory.reasoning": "Рассуждение",
  "modelTrajectory.message": "Сообщение",
  "modelTrajectory.expand": "Развернуть",
  "modelTrajectory.collapse": "Свернуть",
  "modelTrajectory.expandAll": "Развернуть все",
  "modelTrajectory.collapseAll": "Свернуть все",
  "modelTrajectory.customExpansion": "Выборочное раскрытие",
  "modelTrajectory.search": "Поиск по траектории",
  "modelTrajectory.searchPlaceholder": "Поиск по содержимому траектории…",
  "modelTrajectory.searchPrevious": "Предыдущее совпадение",
  "modelTrajectory.searchNext": "Следующее совпадение",
  "modelTrajectory.searchClose": "Закрыть поиск",
  "modelTrajectory.copyContent": "Копировать содержимое",
  "modelTrajectory.showAll": "Развернуть",
  "modelTrajectory.collapseContent": "Свернуть",
  "modelTrajectory.toolCall": "Вызов инструмента",
  "modelTrajectory.toolId": "ID",
  "modelTrajectory.toolInput": "Вход",
  "modelTrajectory.toolOutput": "Выход",
  "modelTrajectory.toolResult": "Результат инструмента",
  "modelTrajectory.role.system": "Система",
  "modelTrajectory.role.user": "Пользователь",
  "modelTrajectory.role.assistant": "Ассистент",
  "modelTrajectory.role.tool": "Результат инструмента",
  "treemapping.badge.live": "Онлайн",
  "treemapping.badge.snapshot": "Снимок",
  "treemapping.scope.current": "Активность инструментов в текущем ходе",
  "treemapping.scope.turn": "Активность инструментов в ходе {turn}",
  "treemapping.summary.files": "Файлы",
  "treemapping.summary.diff": "Diff",
  "treemapping.summary.views": "Просмотры",
  "treemapping.empty.title": "Активности с файлами пока нет",
  "treemapping.empty.description":
    "Карта появится, когда в этом ходе будут прочитаны, найдены, изменены, созданы или удалены файлы.",
  "treemapping.empty.running":
    "Вызовов инструментов без пути к файлу: {count}.",
  "treemapping.change.written": "Записан",
  "treemapping.change.modified": "Изменён",
  "treemapping.change.deleted": "Удалён",
  "treemapping.change.viewed": "Только просмотр",
  "treemapping.detail.directoryFiles": "Файлов: {count}",
  "diff.placeholder.badge": "Заглушка UI",
  "diff.placeholder.description":
    "На этом этапе реализована только оболочка панели Diff справа. Реальные сервисы Git и выполнение команд будут подключены позже.",
  "diff.placeholder.toast":
    "Панель Diff пока работает в режиме заглушки UI, так как сервис Git ещё не подключён полностью.",
  "workspace.context.commitPush": "Коммит и отправка",
  "git.help.open": "Показать подробности",
  "git.branchComparison.truncated":
    "Слишком много изменённых файлов. Показаны только {shown}.",
  "git.branchComparison.truncatedHelp.title":
    "Почему показана только часть файлов",
  "git.branchComparison.truncatedHelp.body":
    "Ветка и её upstream различаются слишком во многих файлах. Чтобы панель оставалась отзывчивой, вывод Git после {limit} не читается, поэтому остальные файлы не показаны.",
  "git.branchComparison.truncatedHelp.hint":
    "Если upstream-ветка указана неверно, смените отслеживаемую ветку и обновите. Можно также выполнить git diff --stat в терминале, чтобы увидеть все изменения.",
  "git.branchComparison.help.shownLabel": "Показано",
  "git.branchComparison.help.shownOfTotal": "{shown} / {total} файлов",
  "git.branchComparison.help.shownOnly": "{shown} файлов",
  "git.branchComparison.help.compareLabel": "Сравнение с",
  "git.branchComparison.noCommonHistory.title":
    "Невозможно сравнить с upstream-веткой",
  "git.branchComparison.noCommonHistory.description":
    "У текущей ветки нет общей истории коммитов с {upstream}.",
  "git.branchComparison.noCommonHistory.helpTitle":
    "Почему сравнение невозможно",
  "git.branchComparison.noCommonHistory.reasonWrongUpstream":
    "Ветка отслеживает неверный upstream",
  "git.branchComparison.noCommonHistory.reasonForcePush":
    "В upstream был выполнен force-push с другой историей",
  "git.branchComparison.noCommonHistory.reasonShallow":
    "В поверхностном клоне (--depth) нет общего коммита",
  "git.branchComparison.noCommonHistory.helpHint":
    "Смените отслеживаемую ветку и обновите. Незастейдженные и застейдженные изменения не затронуты.",
  "git.readonly": "Только чтение",
  "git.head.detached": "Отсоединённый HEAD",
  "git.summary.aheadBehind": "Впереди {ahead} / Позади {behind}",
  "git.summary.scopeWorkspace": "Поддерево текущего рабочего пространства",
  "git.source.unstaged": "Неиндексированные",
  "git.source.staged": "Индексированные",
  "git.source.branch": "Все изменения ветки",
  "git.source.lastTurn": "Последний ход",
  "git.source.workspaceScope":
    "По умолчанию показана только область текущего рабочего пространства.",
  "git.source.lastTurnTurn": "Снимок файлов задачи из хода {turn}",
  "git.section.staged": "Индексированные",
  "git.section.unstaged": "Неиндексированные",
  "git.section.untracked": "Неотслеживаемые",
  "git.section.conflicted": "Конфликты",
  "git.section.branch": "Сравнение веток",
  "git.section.lastTurn": "Последний ход",
  "git.kind.modified": "Изменён",
  "git.kind.added": "Добавлен",
  "git.kind.deleted": "Удалён",
  "git.kind.renamed": "Переименован",
  "git.kind.conflicted": "Конфликт",
  "git.diff.title": "Предпросмотр diff",
  "git.diff.selectFile": "Выберите файл для предпросмотра diff",
  "git.diff.selectFileDescription":
    "Переключайте источники, раскрывайте папки и выбирайте файл слева, чтобы увидеть здесь его diff.",
  "git.diff.binaryTitle": "Предпросмотр diff для бинарных файлов недоступен",
  "git.diff.truncatedTitle": "Diff был обрезан",
  "git.diff.unavailableTitle": "Этот diff сейчас недоступен",
  "git.diff.unavailableDescription":
    "Данные-заглушки пока содержат только сводку. Полные результаты появятся после подключения реального сервиса.",
  "diff.loading.description":
    "Загрузка реальных данных diff из окружения, которому принадлежит это рабочее пространство.",
  "diff.error.title": "Не удалось загрузить данные diff",
  "diff.error.description":
    "Повторите попытку позже. Текущая ошибка: {message}",
  "diff.preview.truncatedLines":
    "Предпросмотр diff обрезан: пропущено строк: {count}, чтобы интерфейс не тормозил.",
  "sidePane.tabOverview": "Поиск вкладок",
  "sidePane.searchTabs": "Поиск вкладок...",
  "sidePane.openTabs": "Открытые вкладки",
  "sidePane.recentlyClosedTabs": "Недавно закрытые вкладки",
  "sidePane.noTabsFound": "Вкладки не найдены.",
  "sidePane.closeTab": "Закрыть {title}",
  "sidePane.closeCurrentTab": "Закрыть вкладку",
  "sidePane.closeOtherTabs": "Закрыть другие вкладки",
  "sidePane.closeAllTabs": "Закрыть все вкладки",
  "sidePane.openedRelativeTime": "Открыта {time}",
  "sidePane.closedRelativeTime": "Закрыта {time}",
  "sidePane.time.justNow": "только что",
  "sidePane.time.minutesAgo": "{count} мин назад",
  "sidePane.time.hoursAgo": "{count} ч назад",
  "sidePane.time.daysAgo": "{count} дн. назад",
  "git.action.refresh": "Обновить",
  "git.action.stage": "Индексировать",
  "git.action.unstage": "Убрать из индекса",
  "git.action.discard": "Отменить изменения",
  "git.action.commit": "Коммит",
  "git.action.showTree": "Показать дерево файлов",
  "git.action.hideTree": "Скрыть дерево файлов",
  "git.changeContext.revealInFileManager": "Открыть в файловом менеджере",
  "git.changeContext.revealInFileTree": "Показать в дереве файлов",
  "git.close": "Закрыть панель Git",
  "git.tree.toggleFolder": "Развернуть/свернуть папку",
  "git.tree.searchPlaceholder": "Фильтр файлов...",
  "git.tree.clearSearch": "Сбросить фильтр файлов",
  "git.tree.emptyTitle": "Здесь нет доступных папок",
  "git.tree.emptyDescription":
    "Этот источник сейчас не предоставляет структуру папок для навигации.",
  "git.tree.emptySearchTitle": "Нет файлов, подходящих под фильтр",
  "git.tree.emptySearchDescription":
    "Измените текст поиска или сбросьте фильтр, чтобы увидеть все файлы текущего дерева.",
  "git.tree.emptyDirectoryTitle": "В этой папке нет изменённых файлов",
  "git.tree.emptyDirectoryDescription":
    "Перейдите в другую папку или снова нажмите текущую, чтобы вернуться к полному списку.",
  "git.selection.count": "Выбрано: {count}",
  "git.selection.toggle": "Переключить выбор {file}",
  "git.empty.title": "В этом источнике нет изменений",
  "git.empty.description":
    "Переключитесь на другой источник или дождитесь новых изменений Git в этом рабочем пространстве.",
  "git.loading.description":
    "Чтение статуса Git и изменённых файлов текущего рабочего пространства.",
  "git.error.title": "Не удалось загрузить изменения Git",
  "git.error.description": "Git вернул ошибку: {message}",
  "git.empty.gitUnavailableTitle": "Git недоступен в этом окружении",
  "git.empty.gitUnavailableDescription":
    "Сначала установите Git или убедитесь, что текущее окружение может выполнять команду git.",
  "git.empty.notRepositoryTitle":
    "Рабочее пространство не находится в репозитории Git",
  "git.empty.notRepositoryDescription":
    "Откройте папку репозитория Git, и эта панель покажет изменения в пределах текущего рабочего пространства.",
  "git.empty.lastTurnTitle":
    "В текущей задаче пока нет изменений файлов за последний ход",
  "git.empty.lastTurnDescription":
    "Когда агент запишет файлы, это представление покажет снимок задачи для ревью в режиме только чтения.",
  "git.commit.identityTitle": "Автор коммита",
  "git.commit.identityMissing":
    "Загрузка реальных user.name / user.email ещё не подключена, поэтому кнопка коммита пока недоступна.",
  "git.commit.noStagedChanges":
    "Пока нет staged-изменений. Выберите файлы слева и сначала добавьте их в stage.",
  "git.commit.enterMessage": "Введите сообщение коммита.",
  "git.commit.ready":
    "Проверка на стороне интерфейса пройдена. Реальный коммит заработает после подключения сервисного слоя.",
  "git.commit.placeholder":
    "Введите сообщение коммита (только заглушка UI, реальный git commit пока не выполняется)",
  "git.actionMenu.trigger": "Коммит или push",
  "git.actionMenu.trigger.ariaLabel": "Коммит или push",
  "git.actionMenu.push": "Отправить (push)",
  "git.actionMenu.commitDialog.title": "Закоммитить изменения",
  "git.actionMenu.commitDialog.description":
    "Сохранить текущие незакоммиченные изменения рабочего пространства в коммит.",
  "git.actionMenu.commitDialog.currentBranchLabel": "Текущая ветка",
  "git.actionMenu.commitDialog.changesLabel": "Изменения",
  "git.actionMenu.commitDialog.changesValue": "Файлов: {count}",
  "git.actionMenu.commitDialog.messageLabel": "Сообщение коммита",
  "git.actionMenu.commitDialog.messagePlaceholder":
    "Сообщение коммита (оставьте пустым для генерации)",
  "git.actionMenu.commitDialog.messageHelper":
    "«Сгенерировать» заполнит сообщение перед коммитом.",
  "git.actionMenu.commitDialog.generate": "Сгенерировать",
  "git.actionMenu.commitDialog.regenerate": "Сгенерировать заново",
  "git.actionMenu.commitDialog.includeUnstaged":
    "Включить неиндексированные изменения",
  "git.actionMenu.commitDialog.action.commit": "Закоммитить",
  "git.actionMenu.commitDialog.action.commitAndPush": "Закоммитить и отправить",
  "git.actionMenu.commitDialog.confirm": "Закоммитить",
  "git.actionMenu.commitDialog.identityMissing":
    "Автор коммитов Git пока не задан. Сначала настройте user.name и user.email.",
  "git.actionMenu.commitDialog.error.noChanges": "Нет изменений для коммита.",
  "git.actionMenu.commitDialog.error.messageRequired":
    "Перед коммитом введите или сгенерируйте сообщение.",
  "git.actionMenu.commitDialog.error.generateFailed":
    "Не удалось сгенерировать сообщение коммита. Повторите попытку или введите его вручную.",
  "git.actionMenu.commitDialog.error.requestFailed": "Ошибка коммита: {error}",
  "git.actionMenu.commitDialog.error.pushAfterCommitFailed":
    "Коммит создан, но push не удался: {error}",
  "git.actionMenu.commitDialog.toast.success": "Текущие изменения закоммичены",
  "git.actionMenu.commitDialog.toast.commitAndPushSuccess":
    "Текущие изменения закоммичены и отправлены",
  "git.actionMenu.pushDialog.title": "Отправить изменения",
  "git.actionMenu.pushDialog.description.tracked":
    "Отправить последние коммиты текущей ветки в удалённую ветку.",
  "git.actionMenu.pushDialog.description.untracked":
    "Первый push опубликует текущую ветку на remote и задаст её upstream.",
  "git.actionMenu.pushDialog.currentBranchLabel": "Ветка",
  "git.actionMenu.pushDialog.upstreamLabel": "Удалённая ветка",
  "git.actionMenu.pushDialog.aheadBehindLabel": "Синхронизация",
  "git.actionMenu.pushDialog.aheadBehindValue":
    "Впереди {ahead} / Позади {behind}",
  "git.actionMenu.pushDialog.upstreamPending":
    "Первый push автоматически создаст upstream-ветку для текущей ветки.",
  "git.actionMenu.pushDialog.pushLabel": "Следующий шаг",
  "git.actionMenu.pushDialog.pushValue": "Отправить (push)",
  "git.actionMenu.pushDialog.upToDate":
    "В текущей ветке нет коммитов для отправки.",
  "git.actionMenu.pushDialog.confirm": "Отправить",
  "git.actionMenu.pushDialog.error.summary":
    "Push не удался. Подробности ошибки ниже.",
  "git.actionMenu.pushDialog.error.detailsLabel": "Подробности ошибки",
  "git.actionMenu.pushDialog.error.copy": "Копировать ошибку",
  "git.actionMenu.pushDialog.error.copy.copied": "Скопировано",
  "git.actionMenu.pushDialog.error.copyFailed":
    "Не удалось скопировать подробности ошибки: {error}",
  "git.actionMenu.pushDialog.error.requestFailed": "Ошибка push: {error}",
  "git.actionMenu.pushDialog.toast.success": "Отправлено в {target}",
  "git.branchSwitcher.label": "Ветка",
  "git.branchSwitcher.trigger.ariaLabel": "Сменить ветку Git",
  "git.branchSwitcher.searchPlaceholder": "Поиск веток",
  "git.branchSwitcher.section.branches": "Ветки",
  "git.branchSwitcher.empty": "Подходящих веток нет",
  "git.branchSwitcher.currentDirty": "Незакоммиченных файлов: {count}",
  "git.branchSwitcher.createAction": "Создать новую ветку и перейти...",
  "git.branchSwitcher.createDialog.title":
    "Создать новую ветку и перейти на неё",
  "git.branchSwitcher.createDialog.description":
    "Создать локальную ветку от текущего HEAD и сразу перейти на неё.",
  "git.branchSwitcher.createDialog.nameLabel": "Имя ветки",
  "git.branchSwitcher.createDialog.placeholder":
    "Например, feature/git-branch-switcher",
  "git.branchSwitcher.createDialog.helper":
    "Поддерживается создание и переход только от текущего HEAD.",
  "git.branchSwitcher.createDialog.confirm": "Создать и перейти",
  "git.branchSwitcher.blockedDialog.title":
    "Закоммитьте изменения, чтобы сменить ветку",
  "git.branchSwitcher.blockedDialog.description.tracked":
    "Изменения в следующих файлах будут перезаписаны при checkout:",
  "git.branchSwitcher.blockedDialog.description.untracked":
    "Следующие неотслеживаемые файлы будут перезаписаны при checkout:",
  "git.branchSwitcher.blockedDialog.filesLabel": "Затронутые файлы",
  "git.branchSwitcher.blockedDialog.helper":
    "Сначала закоммитьте текущие изменения, затем продолжите смену ветки.",
  "git.branchSwitcher.blockedDialog.submitAction":
    "Закоммитить и сменить ветку...",
  "git.branchSwitcher.commitDialog.title": "Закоммитить изменения",
  "git.branchSwitcher.commitDialog.description":
    "После коммита переход на {branchName} продолжится автоматически.",
  "git.branchSwitcher.commitDialog.currentBranchLabel": "Текущая ветка",
  "git.branchSwitcher.commitDialog.targetBranchLabel": "Целевая ветка",
  "git.branchSwitcher.commitDialog.changesLabel": "Изменения",
  "git.branchSwitcher.commitDialog.changesValue": "Файлов: {count}",
  "git.branchSwitcher.commitDialog.messageLabel": "Сообщение коммита",
  "git.branchSwitcher.commitDialog.messagePlaceholder":
    "Оставьте пустым, чтобы сгенерировать сообщение автоматически",
  "git.branchSwitcher.commitDialog.messageHelper":
    "По умолчанию будут закоммичены все незакоммиченные изменения текущего рабочего пространства.",
  "git.branchSwitcher.commitDialog.confirm": "Закоммитить и сменить ветку",
  "git.branchSwitcher.commitDialog.identityMissing":
    "Автор коммитов Git пока не задан. Сначала настройте user.name и user.email.",
  "git.branchSwitcher.commitDialog.error.requestFailed":
    "Ошибка коммита: {error}",
  "git.branchSwitcher.toast.switchSuccess":
    "Выполнен переход на ветку {branchName}",
  "git.branchSwitcher.toast.createSuccess":
    "Создана ветка {branchName}, выполнен переход",
  "git.branchSwitcher.error.invalidBranchName":
    "Недопустимое имя ветки. Введите другое имя.",
  "git.branchSwitcher.error.branchAlreadyExists":
    "Такая ветка уже существует. Выберите другое имя.",
  "git.branchSwitcher.error.targetBranchNotFound":
    "Целевой ветки пока нет локально.",
  "git.branchSwitcher.error.trackedOverwrite":
    "Переход заблокирован: будут перезаписаны отслеживаемые файлы: {paths}{extraPaths}.",
  "git.branchSwitcher.error.untrackedOverwrite":
    "Переход заблокирован: будут перезаписаны неотслеживаемые файлы: {paths}{extraPaths}.",
  "git.branchSwitcher.error.moreFiles": " и ещё файлов: {count}",
  "git.branchSwitcher.error.conflictsPresent":
    "В репозитории остались неразрешённые конфликты. Разрешите их перед сменой ветки.",
  "git.branchSwitcher.error.operationInProgress":
    "Выполняется другая операция Git. Завершите её перед сменой ветки.",
  "git.branchSwitcher.error.branchInOtherWorktree":
    "Эта ветка уже выбрана в другом worktree.",
  "git.branchSwitcher.error.unknown":
    "Не удалось сменить ветку. Повторите попытку.",
  "git.branchSwitcher.error.requestFailed": "Ошибка операции с веткой: {error}",
  "git.managedWorktree.name": "{repo} · {bucket}",
  "git.managedWorktree.manage.unsupportedDevice":
    "Версия Quin на этом устройстве не поддерживает управление worktree. Сначала обновите удалённую службу.",
  "git.managedWorktree.manage.summary.one": "{count} worktree · около {size}",
  "git.managedWorktree.manage.summaryCount.one": "{count} worktree",
  "git.managedWorktree.manage.nav": "Worktrees",
  "git.managedWorktree.manage.summary": "{count} worktree · около {size}",
  "git.managedWorktree.manage.summaryCount": "{count} worktree",
  "git.managedWorktree.manage.allProjects": "Все проекты",
  "git.managedWorktree.manage.projectFilter": "Фильтр по проекту",
  "git.managedWorktree.manage.unassigned": "Без проекта",
  "git.managedWorktree.manage.refresh": "Обновить",
  "git.managedWorktree.manage.loadFailed": "Не удалось загрузить worktree",
  "git.managedWorktree.manage.empty": "Пока нет worktree",
  "git.managedWorktree.manage.emptyFiltered": "В этом проекте нет worktree",
  "git.managedWorktree.manage.detached": "detached @ {sha}",
  "git.managedWorktree.manage.created": "Создан {time}",
  "git.managedWorktree.manage.modified": "Изменён {time}",
  "git.managedWorktree.manage.measuring": "Вычисление…",
  "git.managedWorktree.manage.sizeEstimate":
    "Оценка по размерам файлов. Жёсткие ссылки и файлы copy-on-write могут учитываться дважды.",
  "git.managedWorktree.manage.status.dirty": "Изменён",
  "git.managedWorktree.manage.status.missing": "Каталог отсутствует",
  "git.managedWorktree.manage.status.sourceMissing":
    "Исходный репозиторий отсутствует",
  "git.managedWorktree.manage.status.removalLeftover": "Удаление не завершено",
  "git.managedWorktree.manage.status.noTasks": "Нет задач",
  "git.managedWorktree.manage.status.creating": "Создание",
  "git.managedWorktree.manage.status.removing": "Удаление",
  "git.managedWorktree.manage.status.removeFailed": "Ошибка удаления",
  "git.managedWorktree.manage.openTask": "Открыть задачу",
  "git.managedWorktree.manage.untitledTask": "Задача без названия",
  "git.managedWorktree.manage.archived": "В архиве",
  "git.managedWorktree.manage.more": "Другие действия",
  "git.managedWorktree.manage.delete": "Удалить",
  "git.managedWorktree.manage.prune": "Удалить запись",
  "git.managedWorktree.manage.pruneFailed": "Не удалось удалить запись",
  "git.managedWorktree.manage.openInEditorFailed":
    "Не удалось открыть в {editor}",
  "git.managedWorktree.manage.confirm.title": "Удалить worktree {name}?",
  "git.managedWorktree.manage.confirm.directory":
    "Каталог worktree будет удалён.",
  "git.managedWorktree.manage.confirm.ignored":
    "Игнорируемые файлы (зависимости, результаты сборки) также будут удалены.",
  "git.managedWorktree.manage.confirm.tasks":
    "Задачи, использующие его, сохранятся, но станут доступны только для чтения.",
  "git.managedWorktree.manage.confirm.discardChanges":
    "Незакоммиченные изменения и неотслеживаемые файлы будут удалены безвозвратно. Quin не сможет их восстановить.",
  "git.managedWorktree.manage.confirm.sourceMissing":
    "Исходный репозиторий не существует, поэтому незакоммиченные изменения проверить нельзя. Отменить это невозможно.",
  "git.managedWorktree.manage.confirm.removalLeftover":
    "Предыдущее удаление не завершилось. Оставшийся каталог будет удалён.",
  "git.managedWorktree.manage.confirm.background":
    "Удаление выполняется в фоне. Можно продолжать работу.",
  "git.managedWorktree.manage.error.dirty":
    "В worktree есть незакоммиченные изменения",
  "git.managedWorktree.manage.error.running": "Есть выполняющаяся задача",
  "git.managedWorktree.manage.error.terminal":
    "Сначала закройте терминалы, работающие в этом каталоге",
  "git.managedWorktree.manage.error.creating": "Этот worktree ещё создаётся",
  "git.managedWorktree.manage.error.generic": "Не удалось удалить worktree",
  "git.managedWorktree.manage.error.tasks": "Задача использует этот worktree",
  "git.managedWorktree.manage.error.removing": "Этот worktree сейчас удаляется",
  "git.managedWorktree.manage.error.sessionClose":
    "Не удалось выгрузить задачи, использующие этот worktree. Worktree сохранён.",
  "git.managedWorktree.error.not-repository":
    "Папка проекта не является репозиторием Git",
  "git.managedWorktree.error.invalid-start-ref":
    "Выбранная начальная точка не существует",
  "git.managedWorktree.error.start-ref-missing-subdir":
    "Выбранная начальная точка не содержит папку проекта",
  "git.managedWorktree.error.bucket-exhausted":
    "Не удалось выделить папку для worktree",
  "git.managedWorktree.error.worktree-dirty":
    "В worktree есть незафиксированные изменения",
  "git.managedWorktree.error.worktree-in-use":
    "Этот worktree используется задачей",
  "git.managedWorktree.error.not-managed":
    "Эта папка не является worktree, управляемым Quin Work",
  "git.managedWorktree.error.local-only":
    "Worktree доступны только для локальных проектов",
  "git.managedWorktree.error.git-failed": "Операция Git не удалась",
  "git.managedWorktree.error.task-immovable":
    "Задачи worktree нельзя переместить в другой проект",
  "git.managedWorktree.error.generic": "Операция с worktree не удалась",
  "git.managedWorktree.error.slash-unsupported":
    "Первое сообщение задачи worktree не может быть командой",
  "git.managedWorktree.error.copy-failed":
    "Не удалось скопировать файлы, перечисленные в .worktreeinclude",
  "git.managedWorktree.error.session-failed":
    "Worktree создан, но задачу не удалось запустить",
  "git.managedWorktree.error.unsupported-agent":
    "Эта версия Agent не поддерживает worktree",
  "git.managedWorktree.error.carry-failed":
    "Не удалось перенести незафиксированные изменения в новый worktree",
  "git.managedWorktree.error.session-close-failed":
    "Не удалось выгрузить задачи, использующие этот worktree. Worktree сохранён.",
  "git.managedWorktree.error.command-unconfirmed":
    "Не удалось подтвердить запуск задачи. Ничего не удалено. Повторите попытку позже.",
  "git.managedWorktree.error.removing":
    "Этот worktree удаляется. Повторите попытку позже.",
  "git.managedWorktree.toggle.label": "worktree",
  "git.managedWorktree.toggle.tooltip":
    "Запустить в новом worktree: изолированная копия, работающая параллельно с локальной копией",
  "git.managedWorktree.ref.title": "Создать новый worktree от",
  "git.managedWorktree.ref.currentHead": "Текущий HEAD ({ref})",
  "git.managedWorktree.ref.detached": "отсоединён · {sha}",
  "git.managedWorktree.ref.localBranches": "Локальные ветки",
  "git.managedWorktree.ref.remoteBranches": "Удалённые ветки",
  "git.managedWorktree.ref.note":
    "Новый worktree создаётся от выбранной ветки. Ваша локальная ветка не меняется. Незафиксированные изменения не включаются.",
  "git.managedWorktree.creation.creating": "Создание worktree",
  "git.managedWorktree.creation.startingSession": "Запуск задачи",
  "git.managedWorktree.creation.failed": "Не удалось настроить worktree",
  "git.managedWorktree.creation.forkTitle": "Ответвить в новый worktree",
  "git.managedWorktree.creation.retry": "Повторить",
  "git.managedWorktree.creation.initialize":
    "Создать пустой коммит и продолжить",
  "git.managedWorktree.creation.continueLocal": "Без worktree",
  "git.managedWorktree.creation.dismiss": "Скрыть",
  "git.managedWorktree.creation.showOutput": "Показать вывод",
  "git.managedWorktree.creation.hideOutput": "Скрыть вывод",
  "git.managedWorktree.creation.sidebarRow": "Создание worktree…",
  "git.managedWorktree.created.title": "Worktree создан",
  "git.managedWorktree.dialog.title": "Worktree",
  "git.managedWorktree.dialog.description":
    "Worktree, которыми Quin Work управляет для {project}",
  "git.managedWorktree.dialog.loadFailed": "Не удалось загрузить worktree",
  "git.managedWorktree.dialog.empty": "Worktree пока нет",
  "git.managedWorktree.dialog.detached": "detached · {sha}",
  "git.managedWorktree.dialog.dirty": "Изменён",
  "git.managedWorktree.dialog.missing": "Папка отсутствует",
  "git.managedWorktree.dialog.noTasks": "Нет задач",
  "git.managedWorktree.dialog.openTask": "Открыть задачу",
  "git.managedWorktree.dialog.untitledTask": "Задача без названия",
  "git.managedWorktree.dialog.archived": "В архиве",
  "git.managedWorktree.dialog.delete": "Удалить worktree",
  "git.managedWorktree.dialog.prune": "Удалить запись",
  "git.managedWorktree.dialog.pruneFailed": "Не удалось удалить запись",
  "git.managedWorktree.dialog.openInEditorFailed":
    "Не удалось открыть в {editor}",
  "git.managedWorktree.dialog.confirm.title": "Удалить worktree {name}?",
  "git.managedWorktree.dialog.confirm.directory":
    "Папка worktree будет удалена.",
  "git.managedWorktree.dialog.confirm.ignored":
    "Игнорируемые файлы (зависимости, результаты сборки) тоже удаляются.",
  "git.managedWorktree.dialog.confirm.tasks":
    "Задачи, использующие его, сохранятся, но станут доступны только для чтения.",
  "git.managedWorktree.dialog.error.dirty":
    "В worktree есть незафиксированные изменения",
  "git.managedWorktree.dialog.error.running": "Выполняется задача",
  "git.managedWorktree.dialog.error.terminal":
    "Сначала закройте терминалы, работающие в этой папке",
  "git.managedWorktree.dialog.confirm.discardChanges":
    "В worktree есть незафиксированные изменения. При удалении они будут потеряны.",
  "git.managedWorktree.dialog.error.creating": "Этот worktree ещё создаётся",
  "git.managedWorktree.dialog.error.generic": "Не удалось удалить worktree",
  "git.managedWorktree.dialog.error.tasks":
    "Этот worktree используется задачей",
  "git.managedWorktree.dialog.error.removing": "Этот worktree удаляется",
  "git.managedWorktree.dialog.error.sessionClose":
    "Не удалось выгрузить задачи, использующие этот worktree. Worktree сохранён.",
  "gitGraph.title": "Git Graph",
  "gitGraph.subtitle": "Коммитов: {count} · линий: {lanes}",
  "gitGraph.subtitle.hasMore": "Последние коммиты: {count} · линий: {lanes}",
  "gitGraph.metric.merges": "Слияний: {count}",
  "gitGraph.metric.refs": "Ссылок: {count}",
  "gitGraph.graphAriaLabel": "Граф коммитов Git",
  "gitGraph.selectedCommit": "Выбранный коммит",
  "gitGraph.inspectAction": "Просмотреть коммит",
  "gitGraph.menuAction": "Git Graph",
  "gitGraph.dialogDescription": "Граф коммитов текущего репозитория.",
  "gitGraph.column.graph": "Граф",
  "gitGraph.column.description": "Описание",
  "gitGraph.column.date": "Дата",
  "gitGraph.column.author": "Автор",
  "gitGraph.column.commit": "Коммит",
  "gitGraph.detail.subject": "Тема",
  "gitGraph.detail.commit": "Коммит",
  "gitGraph.detail.author": "Автор",
  "gitGraph.detail.date": "Дата",
  "gitGraph.detail.parents": "Родители",
  "gitGraph.empty.title": "Коммитов нет",
  "gitGraph.empty.description": "В этом репозитории пока нет истории коммитов.",
  "gitGraph.error.requestFailed": "Не удалось загрузить Git Graph: {error}",
  "gitGraph.refresh": "Обновить Git Graph",
  "gitGraph.refreshFailed": "Не удалось обновить Git Graph: {error}",
  "gitGraph.loadMore": "Загрузить ещё коммиты",
  "gitGraph.loadMore.loading": "Загрузка...",
  "codeViewer.title": "Просмотр кода",
  "codeViewer.close": "Закрыть просмотр кода",
  "codeViewer.loadingFile": "Загрузка файла...",
  "codeViewer.loadingImage": "Загрузка предпросмотра изображения...",
  "codeViewer.fileMissing":
    "Файл не существует или путь недоступен в этом окружении.",
  "codeViewer.binary":
    "Файл похож на бинарные данные, предпросмотр как кода пока недоступен.",
  "codeViewer.imageUnavailable": "Предпросмотр изображения сейчас недоступен.",
  "codeViewer.loadingMedia": "Загрузка предпросмотра медиа...",
  "codeViewer.mediaUnavailable": "Предпросмотр медиа сейчас недоступен.",
  "codeViewer.mediaUnsupported":
    "В этом окружении нельзя воспроизвести этот формат.",
  "codeViewer.mediaLoadFailed":
    "Не удалось загрузить медиа. Повторите позже или откройте во внешнем приложении.",
  "codeViewer.loadingPdf": "Загрузка предпросмотра PDF...",
  "codeViewer.pdfUnavailable": "Предпросмотр PDF сейчас недоступен.",
  "codeViewer.pdf.loading": "Загрузка PDF...",
  "codeViewer.pdf.loadError": "Не удалось загрузить PDF",
  "codeViewer.pdf.noData": "Нет данных PDF",
  "codeViewer.pdf.previousPage": "Предыдущая страница",
  "codeViewer.pdf.nextPage": "Следующая страница",
  "codeViewer.pdf.pageInput": "Номер страницы",
  "codeViewer.pdf.zoomIn": "Увеличить",
  "codeViewer.pdf.zoomOut": "Уменьшить",
  "codeViewer.officeUnavailable": "Предпросмотр этого файла Office недоступен.",
  "codeViewer.officeTooLarge":
    "Файл Office слишком большой для предпросмотра (максимум 25 MB).",
  "codeViewer.excel.sheetTabs": "Листы книги",
  "codeViewer.loadingPptx": "Загрузка предпросмотра презентации...",
  "codeViewer.pptxUnavailable": "Предпросмотр презентации сейчас недоступен.",
  "codeViewer.pptx.loading": "Загрузка презентации...",
  "codeViewer.pptx.loadError": "Не удалось загрузить презентацию",
  "codeViewer.pptx.noSlides": "В презентации нет слайдов",
  "codeViewer.pptx.fileTooLarge":
    "Презентация превышает лимит предпросмотра 64 MB.",
  "codeViewer.pptx.legacyFileTooLarge":
    "В этом удалённом окружении можно просматривать презентации до 8 MB.",
  "codeViewer.pptx.incomplete":
    "Презентация изменилась или была обрезана во время чтения, предпросмотр невозможен. Повторите попытку.",
  "codeViewer.pptx.previousPage": "Предыдущий слайд",
  "codeViewer.pptx.nextPage": "Следующий слайд",
  "codeViewer.pptx.pageInput": "Номер слайда",
  "codeViewer.pptx.zoomIn": "Увеличить",
  "codeViewer.pptx.selectElement": "Выбрать элемент",
  "codeViewer.pptx.exitElementSelection": "Выйти из выбора",
  "codeViewer.pptx.aiEdit": "AI-правка",
  "codeViewer.pptx.commentPlaceholder": "Комментарий к этому элементу",
  "codeViewer.pptx.cancelAiEdit": "Отмена",
  "codeViewer.pptx.addToConversation": "Добавить в диалог",
  "codeViewer.pptx.zoomOut": "Уменьшить",
  "codeViewer.pptx.thumbnails": "Миниатюры слайдов",
  "codeViewer.pptx.thumbnail": "Слайд {pageNumber}",
  "codeViewer.pptx.exportPdf": "Экспорт в PDF",
  "codeViewer.pptx.exportingPdf": "Экспорт PDF...",
  "codeViewer.pptx.exportPdfSuccess": "PDF сохранён в {path}",
  "codeViewer.pptx.exportPdfFailed": "Не удалось экспортировать PDF",
  "codeViewer.empty": "Файл пуст",
  "codeViewer.partialPreview": "Показаны первые 512 KB",
  "codeViewer.partialPreviewHint":
    "Файл большой, поэтому показаны только первые 512 KB. Чтобы увидеть всё содержимое, используйте «Открыть».",
  "codeViewer.partialPreviewBanner":
    "Файл превышает лимит предпросмотра. Откройте его в другом приложении.",
  "codeViewer.fileTooLarge":
    "Файл превышает лимит предпросмотра 512 KB. Откройте его в другом редакторе, чтобы увидеть полностью.",
  "codeViewer.viewCode": "Код",
  "codeViewer.viewDiff": "Diff",
  "codeViewer.openSourcePreview": "Предпросмотр исходника",
  "codeViewer.markdownMode": "Markdown",
  "codeViewer.markdownPreview": "Предпросмотр",
  "codeViewer.markdownSource": "Исходник",
  "codeViewer.svgMode": "SVG",
  "codeViewer.svgPreview": "Предпросмотр",
  "codeViewer.svgSource": "Код",
  "codeViewer.wrapLines": "Перенос строк",
  "codeBlock.mermaid.ariaLabel": "Диаграмма Mermaid",
  "codeBlock.wrapLines": "Перенос строк",
  "codeBlock.copyCode": "Копировать код",
  "codeBlock.mermaid.empty": "Исходный код Mermaid пуст.",
  "codeBlock.mermaid.error": "Не удалось отрисовать диаграмму Mermaid",
  "codeBlock.mermaid.openPreview": "Открыть предпросмотр",
  "codeBlock.mermaid.previewDescription":
    "Предпросмотр диаграммы Mermaid с масштабированием и перемещением.",
  "codeBlock.mermaid.zoomIn": "Увеличить",
  "codeBlock.mermaid.zoomOut": "Уменьшить",
  "codeBlock.mermaid.zoomLevel": "Масштаб",
  "codeBlock.mermaid.zoomToPercent": "Масштаб {percent}%",
  "codeBlock.mermaid.zoomToFit": "Вписать",
  "codeBlock.mermaid.fit": "По размеру окна",
  "codeBlock.mermaid.resetZoom": "Сбросить масштаб",
  "codeBlock.mermaid.reset": "Сбросить масштаб",
  "codeBlock.mermaid.close": "Закрыть предпросмотр",
  "codeBlock.mermaid.loading": "Отрисовка диаграммы...",
  "codeBlock.mermaid.source": "Исходник",
  "markdownTable.copyMarkdown": "Копировать Markdown",
  "markdownTable.downloadCsv": "Скачать CSV",
  "markdownTable.openPreview": "Предпросмотр таблицы",
  "markdownTable.expandScrollMode": "Развернуть область прокрутки таблицы",
  "markdownTable.collapseScrollMode": "Свернуть область прокрутки таблицы",
  "markdownTable.previewTitle": "Предпросмотр таблицы",
  "markdownTable.previewDescription":
    "Просмотр таблицы в большом окне с прокруткой.",
  "markdownTable.copySucceeded": "Таблица Markdown скопирована",
  "markdownTable.copyFailed": "Не удалось скопировать таблицу: {error}",
  "markdownTable.downloadFailed": "Не удалось скачать таблицу",
  "codeViewer.comment.add": "Добавить комментарий",
  "codeViewer.comment.addTooltip":
    "Нажмите или выделите, чтобы прокомментировать",
  "codeViewer.comment.placeholder":
    "Комментарий к этому коду (необязательно)...",
  "codeViewer.comment.submit": "Добавить в чат",
  "codeViewer.comment.delete": "Удалить комментарий",
  "codeViewer.comment.line": "Комментарий к строке {line}",
  "codeViewer.comment.range": "Комментарий к строкам {startLine}–{endLine}",
  "codeViewer.comment.contextLabel": "Контекст кода",
  "codeViewer.comment.commentLabel": "Комментарий",
  "codeViewer.review.targetLineMissing":
    "Целевой строки нет. Комментарий показан в начале файла.",
  "appHeader.editorName.explorer": "Проводник",
  "appHeader.openInFinder": "Открыть в Finder",
  "appHeader.openInFileExplorer": "Открыть в Проводнике",
  "appHeader.openInFileManager": "Открыть в файловом менеджере",
  "appHeader.openInFileManagerFailed":
    "Не удалось открыть в системном файловом менеджере",
  "appHeader.openInEditor": "Открыть в {editor}",
  "appHeader.selectOpenApp": "Выбрать приложение",
  "appHeader.copyPath": "Копировать путь",
  "fileActions.copyAbsolutePath": "Копировать абсолютный путь",
  "fileActions.copyRelativePath": "Копировать относительный путь",
  "appHeader.copyTaskPath": "Копировать путь задачи",
  "appHeader.copyClaudeJsonlPath": "Копировать путь JSONL",
  "appHeader.copySessionId": "Копировать ID сеанса",
  "appHeader.reloadSession": "Перезагрузить сеанс",
  "appHeader.reloadSessionSuccess": "Сеанс перезагружен",
  "appHeader.reloadSessionFailed": "Не удалось перезагрузить сеанс",
  "appHeader.workspaceSessionActionLoading": "Применение изменений сеанса...",
  "appHeader.copyLogPath": "Копировать путь к логу",
  "appHeader.goToProviderConfig": "К конфигурации",
  "appHeader.goToProviderConfigPrefix": "Перейти к",
  "appHeader.goToProviderConfigSuffix": "конфигурации",
  "appHeader.openProviderConfigWithEditorPrefix": "С помощью",
  "appHeader.openProviderConfigWithEditorMiddle": "открыть",
  "appHeader.openProviderConfigWithEditorSuffix": "файл конфигурации",
  "appHeader.openProviderConfigInEditorFailed":
    "Не удалось открыть конфигурацию провайдера в {editor}",
  "workspaceHeader.help.menu": "Справка",
  "workspaceHeader.help.copyDeviceMid": "Копировать MID устройства",
  "workspaceHeader.help.deviceMidCopied": "MID устройства скопирован",
  "workspaceHeader.help.deviceMidCopyFailed":
    "Не удалось скопировать MID устройства. Проверьте доступ к буферу обмена и повторите.",
  "workspaceHeader.help.issueReport": "Сообщить о проблеме",
  "workspaceHeader.help.reportVulnerability": "Сообщить об уязвимости",
  "workspaceHeader.help.productRequest": "Предложить функцию",
  "workspaceHeader.help.productRequestDraft": "Хочу предложить: ",
  "workspaceHeader.help.community": "Сообщество пользователей",
  "workspaceHeader.help.docs": "Документация",
  "titleBar.menu.label": "Меню приложения",
  "titleBar.menu.file": "Файл",
  "titleBar.menu.edit": "Правка",
  "titleBar.menu.view": "Вид",
  "titleBar.menu.more": "Меню",
  "titleBar.menu.help": "Справка",
  "titleBar.menu.file.newTask": "Новая задача",
  "titleBar.menu.file.openWorkspace": "Открыть рабочее пространство",
  "titleBar.menu.file.closeWindow": "Закрыть окно",
  "titleBar.windowMenu": "Меню окна",
  "titleBar.window.minimize": "Свернуть окно",
  "titleBar.window.toggleMaximize": "Развернуть или восстановить окно",
  "titleBar.menu.view.toggleFullScreen": "Полноэкранный режим",
  "titleBar.menu.view.actualSize": "Фактический размер",
  "titleBar.menu.view.zoomIn": "Увеличить",
  "titleBar.menu.view.zoomOut": "Уменьшить",
  "titleBar.menu.help.about": "О Quin",
  "titleBar.menu.help.checkForUpdates": "Проверить обновления",
  "titleBar.menu.help.feedback": "Обратная связь",
  "sidebar.menu.community": "Сообщество",
  "titleBar.menu.help.exportLogs": "Экспорт логов",
  "titleBar.menu.help.toggleDevTools": "Инструменты разработчика",
  "titleBar.menu.help.resourceManager": "Диспетчер ресурсов",
  "titleBar.menu.help.toggleQuinStdioTap": "Записывать обмен stdio с agent",
  "titleBar.menu.help.clearAllData": "Очистить все данные",
  "directoryBrowser.title": "Выбор папки",
  "directoryBrowser.pathPlaceholder": "Введите путь",
  "directoryBrowser.go": "Перейти",
  "directoryBrowser.showHidden": "Показать скрытые папки",
  "directoryBrowser.hideHidden": "Скрыть скрытые папки",
  "directoryBrowser.noSubdirs": "Нет вложенных папок",
  "directoryBrowser.selectDir": "Открыть рабочее пространство здесь",
  "directoryBrowser.errorSystem": "Не удалось получить сведения о системе",
  "directoryBrowser.errorReadDir": "Не удалось прочитать папку: {error}",
  "updateReady.shortTitle": "Обновить",
  "updateReady.title": "Обновить до v{version}",
  "updateReady.releaseNotesTitle": "Что нового в v{version}",
  "updateReady.tooltip":
    "v{version} готова, нажмите для перезапуска и обновления",
  "updateAvailable.tooltip":
    "Доступна новая версия v{version}. Нажмите, чтобы посмотреть.",
  "updateReady.confirm.title": "Обновить до v{version}?",
  "updateReady.confirm.description":
    "Приложение закроется и перезапустится для обновления. Выполняемые задачи будут прерваны.",
  "updateReady.confirm.ok": "Перезапустить и обновить",
  "updateReady.confirm.cancel": "Позже",
  "updateDialog.availableTitle": "Новая версия v{version}",
  "updateDialog.downloadingTitle": "Загрузка v{version}",
  "updateDialog.readyTitle": "v{version} готова",
  "updateDialog.releaseDate": "{date}",
  "updateDialog.releaseNotesExpand": "Показать",
  "updateDialog.releaseNotesCollapse": "Скрыть",
  "updateDialog.downloadAndUpdate": "Скачать обновление",
  "updateDialog.cancelDownload": "Отменить загрузку",
  "updateDialog.autoDownloadAndInstall":
    "В следующий раз скачивать и устанавливать обновления автоматически",
  "updateDialog.downloadingAction": "Загрузка",
  "updateDialog.downloadProgress": "Прогресс загрузки",
  "updateDialog.restartToUpdate": "Перезапустить для обновления",
  "updateDialog.verifyingInstaller": "Проверка установщика…",
  "updateDialog.installerVerificationUnavailable":
    "Сейчас невозможно проверить установщик.",
  "updateDialog.installerSignatureInvalid":
    "Цифровая подпись установщика недействительна. Установка заблокирована.",
  "updateDialog.retryVerification": "Повторить проверку",
  "updateDialog.keepCurrentVersion": "Оставить текущую версию",
  "updateDialog.skipVersion": "Пропустить эту версию",
  "updateDialog.later": "Позже",
  "update.toast.upToDate": "У вас последняя версия (v{version})",
  "update.toast.available": "Доступна новая версия v{version}",
  "update.toast.availableAction": "Просмотреть обновление",
  "update.toast.downloading": "Загрузка новой версии v{version}",
  "update.toast.alreadyDownloading": "Загрузка новой версии ({progress}%)",
  "update.toast.ready": "v{version} загружена, перезапустите для установки",
  "update.toast.devSkipped": "Обновления отключены в dev-сборках",
  "update.toast.error": "Не удалось проверить обновления: {error}",
  "forceUpdate.title": "Обновите Quin, чтобы продолжить",
  "forceUpdate.description":
    "Текущая версия v{currentVersion} ниже минимально поддерживаемой v{minimalVersion}. Обновите клиент, чтобы продолжить работу.",
  "forceUpdate.currentVersion": "Текущая версия",
  "forceUpdate.minimalVersion": "Минимальная версия",
  "forceUpdate.action.check": "Проверить и скачать обновление",
  "forceUpdate.action.restart": "Перезапустить для установки",
  "forceUpdate.action.reload": "Перезагрузить страницу",
  "desktopMenu.help.checkingForUpdates": "Проверка обновлений...",
  "desktopMenu.help.updateAvailableVersion": "Доступно обновление {version}",
  "desktopMenu.help.downloadingUpdateVersion":
    "Загрузка обновления {version}...",
  "desktopMenu.help.downloadingUpdateProgress":
    "Загрузка обновления... {progress}",
  "desktopMenu.help.restartUpdateAction": "Перезапустить для обновления",
  "desktopMenu.help.restartToUpdate":
    "Перезапустить для обновления ({version})",
  "postUpdateReleaseNotes.title": "Что нового",
  "postUpdateReleaseNotes.acknowledge": "Понятно",
  "projectSelector.heroTitle": "Быстрый старт. Полная концентрация.",
  "projectSelector.heroDescription":
    "Выберите рабочее пространство и продолжайте работу без лишнего.",
  "appError.title": "В приложении возникла проблема",
  "appError.description":
    "Ошибка страницы перехвачена, поэтому приложение не показывает пустой экран. Сначала попробуйте ещё раз, а если проблема повторяется, перезагрузите приложение.",
  "appError.retry": "Повторить",
  "appError.reload": "Перезагрузить приложение",
  "appError.restart": "Перезапустить приложение",
  "appError.restartHint":
    "При перезапуске все окна приложения закроются. Несохранённые изменения могут быть потеряны.",
  "appError.hint": "Диагностические сведения записаны для расследования.",
  "appError.details": "Показать стек компонентов",
  "appError.unknown": "Неизвестная ошибка",
  "appError.sectionTitle": "В этом разделе возникла проблема",
  "appError.sectionDescription":
    "Ошибка ограничена этим разделом, остальное приложение продолжает работать. Сначала попробуйте открыть раздел снова, а если проблема повторяется, перезагрузите приложение.",
  "appError.sectionRetry": "Повторить для раздела",
  "appError.sectionHint":
    "Диагностические сведения записаны для расследования.",
  "workspace.openWorkspace": "Открыть рабочее пространство",
  "workspace.addNewWorkspace": "Добавить рабочую область",
  "workspace.startFromScratch": "Начать с нуля",
  "workspace.openFolder": "Открыть папку",
  "workspace.openPluginsSettings": "Маркетплейс плагинов",
  "workspace.backToWorkspace": "К рабочей области",
  "workspace.noActiveForNewTask":
    "Доступных рабочих областей пока нет. Сначала откройте рабочую область.",
  "workspace.wslUncPrompt.title": "Открыть через удалённое подключение WSL?",
  "workspace.wslUncPrompt.description":
    "Выбран путь WSL:\n{path}\n\nРекомендуем открыть его через подключение WSL, но можно продолжить и с этим путём.",
  "workspace.wslUncPrompt.openWsl": "Подключиться через WSL",
  "workspace.wslUncPrompt.continuePath": "Продолжить с путём",
  "taskList.codexConnectivityUnavailable":
    "Прогрев не смог достучаться до {host}. Пока сеть недоступна, начать диалог может не получиться.",
  "workspaceSidebar.workspaces": "Задачи",
  "workspaceSidebar.archivedTasks": "Архив",
  "workspaceSidebar.taskViewOptions": "Фильтр и сортировка",
  "workspaceSidebar.organize": "Вид",
  "workspaceSidebar.organizeGrouped": "Группы",
  "workspaceSidebar.organizeByProject": "Проект",
  "workspaceSidebar.conversationsSection": "Задачи",
  "workspaceSidebar.projectsSection": "Проекты",
  "workspaceSidebar.newConversation": "Новая задача",
  "workspaceSidebar.reorderSection": "Переместить раздел {section}",
  "workspaceSidebar.addProject": "Добавить проект",
  "workspaceSidebar.newRemoteConnection": "Новое удалённое подключение…",
  "workspaceSidebar.openRemoteProject": "Открыть удалённый проект",
  "workspaceSidebar.connectionDetails": "Сведения о подключении {device}",
  "workspaceSidebar.projectDevice": "Устройство",
  "workspaceSidebar.projectLine": "Тип подключения",
  "workspaceSidebar.projectPath": "Путь к проекту",
  "workspaceSidebar.recoveringAutomaticShort":
    "Восстановление {attempt}/{limit}",
  "workspaceSidebar.noConversations": "Задач пока нет",
  "workspaceSidebar.noProjects": "Нет открытых проектов",
  "workspaceSidebar.viewByWorkspace": "По проектам",
  "workspaceSidebar.organizeChronologicalList": "Хронология",
  "workspaceSidebar.sortBy": "Сортировка",
  "workspaceSidebar.sortByCreated": "По созданию",
  "workspaceSidebar.sortByUpdated": "По обновлению",
  "workspaceSidebar.expandAllGroups": "Развернуть всё",
  "workspaceSidebar.collapseAllGroups": "Свернуть всё",
  "workspaceSidebar.searchTasks": "Поиск задач",
  "workspaceSidebar.searchTasksPlaceholder": "Поиск задач...",
  "workspaceSidebar.searchArchivedTasksPlaceholder": "Поиск задач в архиве...",
  "workspaceSidebar.closeTaskSearch": "Закрыть поиск задач",
  "workspaceSidebar.remove": "Удалить",
  "workspaceSidebar.removeRunningWorkspace.title": "Удалить запущенный проект?",
  "workspaceSidebar.removeRunningWorkspace.description":
    "В этом проекте ещё выполняется чат или Agent. Удаление остановит и освободит связанное состояние выполнения, но история задач не удалится.",
  "workspaceSidebar.removeRunningWorkspace.confirm": "Удалить и остановить",
  "workspaceSidebar.windowsReservedNameRisk":
    "Проект удалён, но обнаружены файлы с зарезервированными именами Windows: {count} — они могут помешать последующему удалению или переименованию папки: {path}",
  "workspaceSidebar.reconnect": "Переподключить",
  "workspaceSidebar.connecting": "Подключение",
  "workspaceSidebar.notConnected": "Не подключено",
  "workspaceSidebar.empty":
    "Рабочих областей пока нет. Откройте рабочую область, чтобы начать.",
  "workspaceSidebar.unavailableLocalDirectory":
    "Папка рабочего пространства не существует или недоступна. Сейчас можно только просматривать историю. Восстановите папку и перезапустите Quin, чтобы продолжить.",
  "workspaceSidebar.unavailableWorktree":
    "Worktree этой задачи удалён. Пока можно только просматривать историю. Новые задачи это не затрагивает.",
  "workspaceSidebar.showSidebar": "Переключить боковую панель",
  "workspaceSidebar.hideSidebar": "Переключить боковую панель",
  "workspaceSidebar.toggleSidebar": "Показать/скрыть боковую панель",
  "workspaceSidebar.resizeSidebar": "Изменить ширину боковой панели",
  "workspaceSidebar.toggleArchivedTasks": "В архиве",
  "workspaceSidebar.showFileTree": "Показать файлы",
  "workspaceSidebar.sshConnectionTitle": "Подключение SSH",
  "workspaceSidebar.sshConnectionAlias": "Псевдоним",
  "workspaceSidebar.sshConnectionHost": "Хост",
  "workspaceSidebar.sshConnectionPath": "Путь",
  "workspaceFileTree.title": "Рабочее пространство",
  "workspaceFileTree.collapseNavigation": "Свернуть навигацию по файлам",
  "workspaceFileTree.backToTasks": "Назад к задачам",
  "workspaceFileTree.refresh": "Обновить дерево файлов",
  "workspaceFileTree.empty": "Папка пуста.",
  "workspaceFileTree.noResults": "Подходящих файлов нет.",
  "workspaceFileTree.searchLabel": "Поиск файлов",
  "workspaceFileTree.searchPlaceholder": "Поиск файлов...",
  "workspaceFileTree.clearSearch": "Очистить поиск файлов",
  "workspaceFileTree.showChangedFiles": "Только изменённые файлы",
  "workspaceFileTree.showAllFiles": "Все файлы",
  "workspaceFileTree.readFailed": "Не удалось прочитать папку",
  "workspaceFileTree.openWith": "Открыть с помощью",
  "workspaceFileTree.openInBrowser": "Открыть во встроенном браузере",
  "workspaceFileTree.openFailed": "Не удалось открыть этот элемент",
  "workspaceFileTree.addToChat": "Добавить в чат",
  "workspaceFileTree.gitStatus.ignored": "Игнорируется",
  "ssh.trigger": "Подключение SSH",
  "ssh.title": "Удалённое подключение SSH",
  "ssh.host": "Хост",
  "ssh.hostPlaceholder": "Введите адрес хоста или IP, например 192.168.1.100",
  "ssh.port": "Порт",
  "ssh.username": "Имя пользователя",
  "ssh.usernamePlaceholder": "Введите имя пользователя, например root",
  "ssh.authMethod": "Способ аутентификации",
  "ssh.auth.password": "Пароль",
  "ssh.auth.privateKey": "Закрытый ключ",
  "ssh.assetInstallMode": "Способ загрузки ресурсов",
  "ssh.assetInstallMode.local-download-upload":
    "Скачать локально и загрузить на сервер",
  "ssh.assetInstallMode.remote-download": "Скачать на удалённом сервере",
  "ssh.assetInstallModeDescription":
    "Загрузка на удалённом сервере сокращает ожидание, но сервер должен иметь доступ к CDN Quin и инструменты для загрузки, распаковки и проверки контрольных сумм.",
  "ssh.password": "Пароль",
  "ssh.passwordPlaceholder": "Введите пароль SSH",
  "ssh.privateKey": "Закрытый ключ",
  "ssh.privateKeyPlaceholder":
    "Выберите или введите путь к файлу закрытого ключа",
  "ssh.privateKeyPassphrase": "Парольная фраза ключа (необязательно)",
  "ssh.privateKeyPassphrasePlaceholder":
    "Введите парольную фразу закрытого ключа",
  "ssh.privateKeySelect": "Выбрать файл закрытого ключа",
  "ssh.configAlias": "Псевдоним из SSH config (необязательно)",
  "ssh.configAliasPlaceholder": "Псевдоним не выбран",
  "ssh.configAliasSearchPlaceholder": "Поиск псевдонима SSH config",
  "ssh.configAliasEmpty": "На этом компьютере нет псевдонимов SSH config.",
  "ssh.configAliasLoadFailed":
    "Не удалось загрузить псевдонимы SSH config. Данные подключения можно ввести вручную.",
  "ssh.configAliasDescription":
    "Хост, порт, имя пользователя и закрытый ключ заполнены из ~/.ssh/config; изменение любого поля отвязывает псевдоним.",
  "ssh.connect": "Подключиться",
  "ssh.cancel": "Отмена",
  "ssh.connecting": "Подключение...",
  "ssh.success": "Подключено. Открыто в новом окне.",
  "ssh.validation.required": "Укажите хост и имя пользователя",
  "ssh.validation.passwordRequired": "Пароль обязателен",
  "ssh.validation.privateKeyRequired": "Путь к закрытому ключу обязателен",
  "remote.trigger": "Удалённое подключение",
  "remote.wizard": "Удалённое подключение",
  "remoteConnection.feedback": "Обратная связь",
  "remote.step.kind": "Выбор способа",
  "remote.step.settings": "Параметры",
  "remote.step.connecting": "Подключение",
  "remote.step.directory": "Папка",
  "remote.kindStepTitle": "Выберите способ",
  "remote.kindStepDescription":
    "Выберите способ доступа к этой рабочей области, затем перейдите к соответствующим настройкам подключения.",
  "remote.settingsStepTitle": "Новое подключение",
  "remote.settingsStepDescription":
    "Введите данные для подключения {method}, чтобы мы могли подготовить удалённый сеанс.",
  "remote.history.empty": "Подходящих сохранённых подключений нет",
  "remote.connectingStepTitle": "Установка связи",
  "remote.connectingStepDescription": "Подключение через {method}…",
  "webRemoteControl.trigger": "Мобильное управление",
  "webRemoteControl.triggerStatus.idle": "Удалённое управление выключено",
  "webRemoteControl.triggerStatus.starting": "Удалённое управление запускается",
  "webRemoteControl.triggerStatus.waiting": "Ожидание телефона",
  "webRemoteControl.triggerStatus.connecting": "Подключение телефона",
  "webRemoteControl.triggerStatus.connected": "Телефон подключён",
  "webRemoteControl.triggerStatus.error": "Ошибка удалённого управления",
  "webRemoteControl.title": "Мобильное управление",
  "webRemoteControl.description":
    "Отсканируйте QR-код или откройте ссылку на телефоне, чтобы управлять этим рабочим пространством.",
  "webRemoteControl.qr.title": "Сканируйте, чтобы подключиться",
  "webRemoteControl.qr.description":
    "Отсканируйте камерой телефона, чтобы открыть эту рабочую область на мобильном устройстве.",
  "webRemoteControl.qr.waiting": "Ожидание телефона",
  "webRemoteControl.qr.hint":
    "Отсканируйте код телефоном или откройте ссылку на нём.",
  "webRemoteControl.qr.status.ready": "Готово",
  "webRemoteControl.qr.connected": "Телефон подключён",
  "webRemoteControl.qr.connectedHint":
    "Теперь телефон может управлять этой рабочей областью.",
  "webRemoteControl.qr.closedToast": "Веб-управление с телефона выключено",
  "webRemoteControl.qr.status.starting": "Запуск службы сопряжения…",
  "webRemoteControl.qr.status.idle": "Сопряжение не запущено",
  "webRemoteControl.qr.error":
    "Не удалось запустить службу сопряжения. Повторите попытку.",
  "webRemoteControl.qr.start": "Запустить сопряжение",
  "webRemoteControl.qr.stop": "Остановить",
  "webRemoteControl.qr.refresh": "Обновить QR-код",
  "webRemoteControl.qr.cancel": "Отмена",
  "webRemoteControl.qr.confirmRefresh.title": "Обновить QR-код?",
  "webRemoteControl.qr.confirmRefresh.description":
    "После обновления ранее скопированная или отсканированная ссылка для управления станет недействительной. Подключённым телефонам потребуется отсканировать код заново.",
  "webRemoteControl.qr.copiedToast": "Ссылка для управления скопирована",
  "webRemoteControl.qr.copy": "Копировать ссылку",
  "skin.title": "Настройки скина",
  "skin.description":
    "После включения за интерфейсом отображаются обои с прозрачностью по зонам, эффектом матового стекла и динамическими эффектами.",
  "skin.enabled": "Включить скин",
  "skin.wallpaper": "Обои",
  "skin.browse": "Обзор…",
  "skin.clear": "Очистить",
  "skin.wallpaper.none": "Обои не заданы",
  "skin.wallpaperBlur": "Размытие обоев",
  "skin.videoSpeed": "Скорость воспроизведения",
  "skin.videoPaused": "Пауза",
  "skin.zones": "Прозрачность зон",
  "skin.zone.backgroundWinAlt": "Основная область",
  "skin.zone.background": "Фон содержимого",
  "skin.zone.backgroundAlt": "Вторичный фон",
  "skin.zone.surface": "Поверхность",
  "skin.zone.surfaceHover": "Поверхность при наведении",
  "skin.zone.sidebar": "Боковая панель",
  "skin.zone.header": "Заголовок",
  "skin.zone.panel": "Панель",
  "skin.zone.card": "Карточка",
  "skin.zone.input": "Поле ввода",
  "skin.zone.tooltip": "Подсказка",
  "skin.zone.menu": "Меню",
  "skin.zone.terminal": "Терминал",
  "skin.zone.border": "Граница",
  "skin.blurPanel": "Матовое стекло",
  "skin.tint": "Оттенок",
  "skin.tint.hint":
    "Формат r,g,b (22,22,22 лучше всего подходит для тёмных обоев)",
  "skin.glow.title": "Подсветка поля ввода",
  "skin.glow.state.focus": "Усиление при фокусе",
  "skin.glow.state.typing": "Ускорение при вводе",
  "skin.glow.state.blur": "Затухание при потере фокуса",
  "skin.glow.state.send": "Вспышка при отправке",
  "skin.glow.state.working": "Поток при работе",
  "skin.glow.state.done": "Свечение при завершении",
  "skin.glow.state.error": "Пульсация при ошибке",
  "skin.glow.mode.lounge": "Lounge (мягкий)",
  "skin.glow.mode.aurora": "Aurora (техно)",
  "skin.glow.mode.reactive": "Reactive (по состоянию)",
  "skin.glow.mode.custom": "Свой",
  "skin.glow.stops": "Цветовые точки",
  "skin.glow.period": "Период",
  "skin.glow.brightness": "Яркость",
  "skin.glow.trackWidth": "Ширина дорожки",
  "skin.glow.glowBlur": "Размах свечения",
  "skin.glow.glowOpacity": "Интенсивность свечения",
  "skin.glow.hotspot": "Горячая точка",
  "skin.glow.comet": "Режим кометы",
  "skin.glow.hueCycle": "Циклическая смена оттенка",
  "skin.glow.direction": "Направление",
  "skin.glow.direction.cw": "По часовой стрелке",
  "skin.glow.direction.ccw": "Против часовой стрелки",
  "skin.glow.direction.alt": "Маятник",
  "skin.glow.easing": "Сглаживание",
  "skin.glow.collapse": "Свернуть",
  "skin.glow.configure": "Настроить…",
  "skin.glow.states": "Реакция на состояние",
  "skin.glow.idleBack": "Задержка возврата в покой",
  "skin.glow.night": "Ночное приглушение",
  "skin.glow.presets": "Мои пресеты",
  "skin.glow.presetName": "Название пресета",
  "skin.glow.presetSave": "Сохранить",
  "skin.status.title": "Цвета индикаторов состояния",
  "skin.status.error": "Точка ошибки",
  "skin.status.unread": "Точка непрочитанного",
  "skin.status.idle": "Точка простоя",
  "skin.status.success": "Галочка успеха",
  "skin.status.failPulse": "Пульсирующее свечение точки ошибки",
  "skin.status.failSize": "Радиус свечения",
  "skin.status.failOpacity": "Интенсивность свечения",
  "skin.export": "Экспортировать конфигурацию",
  "skin.import": "Импортировать конфигурацию",
  "skin.effect": "Динамические эффекты",
  "skin.effect.none": "Нет",
  "skin.effect.stars": "Звёздное поле",
  "skin.effect.snow": "Снег",
  "skin.effect.aurora": "Полярное сияние",
  "webRemoteControl.qr.copied": "Скопировано",
  "webRemoteControl.qr.fallback":
    "Не можете отсканировать? Откройте ссылку на телефоне.",
  "webRemoteControl.qr.loopbackOnly":
    "На этой машине нет локальной сети, поэтому ссылка работает только локально. Подключитесь заново после подключения к сети.",
  "webRemoteControl.statusLabel": "Статус сеанса",
  "webRemoteControl.status.idle": "Ожидание",
  "webRemoteControl.status.starting": "Запуск",
  "webRemoteControl.status.running": "Ожидание телефона",
  "webRemoteControl.status.connecting": "Подключение телефона",
  "webRemoteControl.status.active": "Телефон подключён",
  "webRemoteControl.status.error": "Ошибка подключения",
  "webRemoteControl.themeMenu.trigger": "Выбрать тему",
  "webRemoteControl.statusDetail.idle": "Готово к подключению.",
  "webRemoteControl.statusDetail.starting": "Запуск удалённого управления...",
  "webRemoteControl.statusDetail.running":
    "Отсканируйте QR-код или откройте ссылку на телефоне.",
  "webRemoteControl.statusDetail.connecting": "Телефон подключается...",
  "webRemoteControl.statusDetail.active":
    "Телефон может управлять этим рабочим пространством.",
  "webRemoteControl.statusDetail.error":
    "Не удалось запустить мобильное управление.",
  "webRemoteControl.generating": "Подготовка QR-кода...",
  "webRemoteControl.qrAlt": "QR-код веб-управления",
  "webRemoteControl.mobileQr.title": "Сканировать с телефона",
  "webRemoteControl.mobileQr.description":
    "Откройте это рабочее пространство удалённо с помощью камеры телефона.",
  "webRemoteControl.pullMobileLogs": "Получить мобильные логи",
  "webRemoteControl.authRequired.title": "Требуется вход",
  "webRemoteControl.authRequired.description":
    "Войдите, чтобы управлять этим компьютером с телефона. Используйте один аккаунт на обоих устройствах.",
  "webRemoteControl.authRequired.login": "Войти",
  "webRemoteControl.statusTag.phone": "Телефон",
  "webRemoteControl.statusTag.ready": "Готово",
  "webRemoteControl.botChannel.title": "Через канал бота",
  "webRemoteControl.botChannel.description":
    "Подключите чат-бота для долговременного мобильного доступа.",
  "webRemoteControl.botChannel.weixin.title": "Weixin",
  "webRemoteControl.botChannel.weixin.description":
    "Открыть это рабочее пространство из чата Weixin.",
  "webRemoteControl.botChannel.feishu.title": "Feishu",
  "webRemoteControl.botChannel.feishu.description":
    "Открыть это рабочее пространство из Feishu.",
  "webRemoteControl.botChannel.lark.title": "Lark",
  "webRemoteControl.botChannel.lark.description":
    "Открыть это рабочее пространство из Lark.",
  "webRemoteControl.botChannel.telegram.title": "Telegram",
  "webRemoteControl.botChannel.telegram.description":
    "Открыть это рабочее пространство из Telegram.",
  "webRemoteControl.botChannel.configure": "Настроить в каналах ботов",
  "webRemoteControl.botChannel.manageBots": "Управление ботами",
  "webRemoteControl.linkLabel": "Ссылка удалённого управления",
  "webRemoteControl.linkPending":
    "Ссылка удалённого управления появится здесь, когда будет готова.",
  "webRemoteControl.singlePageNote":
    "Это сопряжение через relay поддерживает одну страницу на телефоне. Если она уже открыта в другом месте, сначала закройте старую.",
  "webRemoteControl.copyLink.description":
    "Не получается отсканировать? Откройте ссылку на телефоне.",
  "webRemoteControl.failure.sessionNotFound":
    "Ссылка веб-управления больше недействительна. Запустите управление заново на компьютере.",
  "webRemoteControl.failure.sessionExpired":
    "Сеанс веб-управления уже завершён. Создайте новую ссылку на компьютере, чтобы продолжить.",
  "webRemoteControl.failure.sessionConflict":
    "Эта ссылка уже используется другой страницей. Закройте её и отсканируйте снова.",
  "webRemoteControl.failure.kicked":
    "Relay разорвал это сопряжение. Закройте другую страницу и создайте новый QR-код на компьютере.",
  "webRemoteControl.failure.workspaceClosed":
    "Общее окно на компьютере закрыто. Вернитесь к компьютеру и снова запустите веб-управление.",
  "webRemoteControl.failure.desktopDisconnected":
    "Компьютер отключился, сеанс веб-управления продолжить нельзя.",
  "webRemoteControl.failure.invalidMobileConnection":
    "Текущее мобильное подключение недействительно. Перезагрузите страницу и подключитесь снова.",
  "webRemoteControl.failure.desktopBootstrapTimeout":
    "Окно на компьютере не ответило вовремя. Убедитесь, что оно работает, и перезагрузите страницу.",
  "webRemoteControl.failure.connectionRecoveryTimeout":
    "Мобильное подключение не восстановилось вовремя, синхронизация веб-управления пока невозможна.",
  "webRemoteControl.failure.relayUnavailable":
    "Внешнее relay-подключение недоступно. Убедитесь, что компьютер в сети, и повторите попытку.",
  "webRemoteControl.failure.unsupportedAction":
    "В режиме веб-управления можно открывать только рабочие пространства, уже открытые в текущем окне на компьютере.",
  "webRemoteControl.failure.unexpectedError":
    "Не удалось запустить мобильное управление. Повторите попытку на компьютере.",
  "webRemoteControl.copyLink": "Копировать ссылку",
  "webRemoteControl.copyLink.copied":
    "Ссылка удалённого управления скопирована",
  "webRemoteControl.copyLinkFailed":
    "Не удалось скопировать ссылку удалённого управления: {error}",
  "webRemoteControl.refreshQr": "Обновить QR",
  "webRemoteControl.refreshQr.confirmTitle": "Обновить QR-код?",
  "webRemoteControl.refreshQr.confirmDescription":
    "После обновления ранее скопированные или отсканированные ссылки станут недействительны. Подключённым телефонам нужно будет отсканировать новый QR-код.",
  "webRemoteControl.refreshQr.success": "QR-код удалённого управления обновлён",
  "webRemoteControl.refreshQr.failed":
    "Не удалось обновить QR-код удалённого управления: {error}",
  "webRemoteControl.stop": "Остановить",
  "webRemoteControl.switchWorkspace": "Сменить рабочее пространство",
  "webRemoteControl.expandNavigation":
    "Развернуть задачи и рабочие пространства",
  "webRemoteControl.collapseNavigation":
    "Свернуть задачи и рабочие пространства",
  "webRemoteControl.noSwitchableWorkspaces":
    "Нет рабочих пространств для переключения",
  "webRemoteControl.noTasks": "В текущем окне на компьютере нет задач",
  "webRemoteControl.openTask": "Открыть задачу {title}",
  "webRemoteControl.taskStatus.idle": "Ожидание",
  "webRemoteControl.taskStatus.running": "Выполняется",
  "webRemoteControl.taskStatus.completed": "Готово",
  "webRemoteControl.taskStatus.error": "Ошибка",
  "webRemoteControl.mobileHome.title": "Управление Quin Work с телефона",
  "webRemoteControl.mobileHome.connected":
    "Подключено к этому окну на компьютере",
  "webRemoteControl.mobileHome.notice":
    "Это подключение может просматривать проекты, задачи и сеансы, открытые сейчас на этом устройстве. Если срок действия QR-кода истечёт, вернитесь на компьютер и подключитесь заново.",
  "webRemoteControl.mobileHome.sectionTitle":
    "Рабочие области и задачи на этом устройстве",
  "webRemoteControl.mobileHome.summary":
    "Рабочих областей: {workspaceCount} · задач: {taskCount}",
  "webRemoteControl.mobileHome.collapseAll": "Свернуть все рабочие области",
  "webRemoteControl.mobileHome.organize": "Группировка задач",
  "webRemoteControl.mobileHome.organizeByWorkspace": "По рабочим областям",
  "webRemoteControl.mobileHome.organizeByTimeline": "Хронология",
  "webRemoteControl.mobileHome.sortBy": "Сортировать по",
  "webRemoteControl.mobileHome.sortByCreated": "Времени создания",
  "webRemoteControl.mobileHome.sortByUpdated": "Времени обновления",
  "webRemoteControl.mobileHome.refresh": "Обновить рабочие области и задачи",
  "webRemoteControl.mobileHome.workspaceKind.local": "Локальная",
  "webRemoteControl.mobileHome.workspaceKind.conversation": "Диалог",
  "webRemoteControl.mobileHome.workspaceKind.remote": "Удалённая",
  "webRemoteControl.mobileHome.disconnected": "Отключено",
  "webRemoteControl.mobileHome.reconnect": "Подключиться заново",
  "webRemoteControl.mobileHome.reconnecting": "Переподключение",
  "webRemoteControl.mobileHome.updatedAt": "Обновлено {time}",
  "webRemoteControl.mobileHome.taskCount": "Задач: {count}",
  "webRemoteControl.mobileHome.workspaceEmpty":
    "В этой рабочей области нет задач",
  "webRemoteControl.mobileShell.backHome": "К списку задач",
  "webRemoteControl.mobileShell.chatTitle": "Чат задачи",
  "webRemoteControl.mobileShell.reconnecting":
    "Автоматическое переподключение...",
  "webRemoteControl.stopSuccess": "Веб-управление остановлено",
  "webRemoteControl.startFailed":
    "Не удалось запустить веб-управление: {error}",
  "webRemoteControl.stopFailed":
    "Не удалось остановить веб-управление: {error}",
  "remote.title": "Подключить удалённое окружение",
  "remote.description":
    "Подключитесь к удалённой рабочей области по SSH, Server, WSL или Docker, затем выберите каталог в текущем окне.",
  "remote.step.connect": "Подключение",
  "remote.step.selectDirectory": "Выбор каталога",
  "remote.selectDirectoryTitle": "Выбор папки",
  "remote.selectDirectoryDescription":
    "Когда удалённое подключение будет готово, выберите папку для открытия в этом окне.",
  "remote.backToConnection": "Назад к конфигурации",
  "remote.selectedMethod": "Выбранный способ",
  "remote.methods": "Способ подключения",
  "remote.kind.ssh": "SSH",
  "remote.kind.server": "Сервер",
  "remote.kind.wsl": "WSL",
  "remote.kind.docker": "Docker",
  "remote.kind.ssh.wizardDescription": "Удалённый хост",
  "remote.kind.server.wizardDescription": "Запущенная служба Quin Work",
  "remote.kind.wsl.wizardDescription": "Подсистема Windows для Linux",
  "remote.kind.docker.wizardDescription": "Локальный контейнер",
  "remote.connect": "Подключиться",
  "remote.connecting": "Подключение...",
  "remote.minimize": "Свернуть — подключение продолжится",
  "remote.startConnection": "Установить связь",
  "remote.retryConnection": "Повторить подключение",
  "remote.connectingHint": "Подключение через {method}.",
  "remote.connectionLog": "Журнал подключения",
  "remote.connectionLogEmpty": "ожидание вывода подключения...",
  "remote.connectingConfirmTitle": "Прервать текущее подключение?",
  "remote.connectingConfirmDescription":
    "Удалённое подключение ещё устанавливается. Если сейчас вернуться назад или закрыть окно, текущая попытка будет отменена.",
  "remote.stopConnecting": "Прервать подключение",
  "remote.connectedConfirmTitle": "Покинуть подключённый сеанс?",
  "remote.connectedConfirmDescription":
    "Удалённое подключение готово, но папка ещё не открыта. Если сейчас вернуться назад или закрыть окно, текущий удалённый сеанс будет сброшен.",
  "remote.leaveConnectedSession": "Покинуть сеанс",
  "remote.success": "Подключено. Выберите каталог, чтобы продолжить.",
  "remote.optionsLoadFailed":
    "Не удалось загрузить локальные параметры окружения. Значения можно ввести вручную.",
  "remote.log.prepare":
    "Параметры мастера проверены. Подготовка запроса на подключение.",
  "remote.log.sshTarget": "Цель SSH: {username}@{host}:{port}",
  "remote.log.dockerTarget": "Целевой контейнер Docker: {container}",
  "remote.log.requestingSession":
    "Запрос к хост-процессу на создание удалённого сеанса...",
  "remote.log.sessionReady":
    "Удалённый сеанс создан. Теперь можно выбрать папку.",
  "server.description": "Подключение к уже запущенному серверу Quin.",
  "server.url": "URL сервера",
  "server.urlPlaceholder": "например, https://studio.example.com:3030",
  "server.name": "Отображаемое имя",
  "server.namePlaceholder": "например, Studio",
  "server.token": "Token (необязательно)",
  "server.tokenPlaceholder": "Введите токен подключения",
  "server.workspacePath": "Папка по умолчанию (необязательно)",
  "server.workspacePathPlaceholder": "например, /srv/project",
  "server.workspacePathDescription":
    "Оставьте пустым, чтобы выбрать папку на сервере после подключения.",
  "server.validation.urlRequired": "URL сервера обязателен",
  "server.validation.invalidUrl": "Недопустимый URL сервера",
  "wsl.description":
    "Подключитесь к дистрибутиву по умолчанию или выберите конкретный дистрибутив, установленный на этом устройстве.",
  "wsl.distro": "Дистрибутив",
  "wsl.selectDistro": "Выберите дистрибутив",
  "wsl.defaultDistro": "Дистрибутив по умолчанию",
  "wsl.user": "Пользователь Linux",
  "wsl.defaultUser": "Пользователь по умолчанию",
  "wsl.userDescription":
    "Оставьте пустым, чтобы использовать пользователя дистрибутива по умолчанию. Укажите root или другого существующего пользователя Linux, чтобы выполнять команды WSL от его имени.",
  "wsl.rootWarning":
    "В режиме root удалённый хост, агент и терминал работают от root. Файлы, созданные в сеансе, могут принадлежать root.",
  "wsl.validation.invalidUser":
    "Имя пользователя Linux не может содержать управляющие символы, двоеточия, слэши и обратные слэши и должно быть не длиннее 64 символов.",
  "wsl.loading": "Поиск дистрибутивов WSL...",
  "wsl.detectedCount": "Найдено дистрибутивов на этом устройстве: {count}.",
  "wsl.noDistros":
    "Дистрибутивы WSL не найдены. Если WSL установлен, можно подключиться к дистрибутиву по умолчанию.",
  "docker.description":
    "Подключитесь к локальному контейнеру с помощью docker exec и docker cp.",
  "docker.container": "Контейнер",
  "docker.containerPlaceholder":
    "Введите имя или ID контейнера, например my-container",
  "docker.manualContainerHint":
    "Если список запущенных контейнеров неполный, введите имя или ID контейнера вручную.",
  "docker.selectContainer": "Выберите запущенный контейнер",
  "docker.loading": "Поиск запущенных контейнеров...",
  "docker.unavailable": "Docker недоступен",
  "docker.noContainers": "Нет запущенных контейнеров",
  "docker.validation.required": "Имя или ID контейнера обязательно",
  "locale.switchLanguage": "Сменить язык",
  "fileTree.loading": "Загрузка...",
  "fileTree.error": "Не удалось загрузить",
  "terminal.exited": "[Процесс завершён]",
  "terminal.title": "Терминал",
  "terminal.show": "Показать/скрыть терминал",
  "terminal.hide": "Показать/скрыть терминал",
  "terminal.toggle": "Показать/скрыть терминал",
  "terminal.openPanel": "Открыть панель терминала",
  "terminal.close": "Закрыть панель терминала",
  "terminal.new": "Новый терминал",
  "terminal.closeTab": "Закрыть {title}",
  "terminal.contextMenu.copy": "Копировать",
  "terminal.contextMenu.paste": "Вставить",
  "taskList.newTask": "Новая задача",
  "taskList.newThread": "Новая задача",
  "taskList.newTask.claude": "Claude CLI",
  "taskList.newTask.opencode": "OpenCode CLI",
  "taskList.newTask.gemini": "Gemini CLI",
  "taskList.newTask.codex": "Codex CLI",
  "taskList.forkedUntitled": "Новая задача",
  "taskList.selectProvider": "Выберите agent",
  "taskList.noTasks": "Задач пока нет",
  "taskList.noUnreadTasks": "Нет непрочитанных задач",
  "taskList.noArchivedTasks": "Архивных задач нет",
  "taskList.loading": "Загрузка задач...",
  "taskList.syncingRemoteWorkspaces": "Загрузка удалённых задач...",
  "taskList.showMore": "Показать ещё",
  "taskList.showLess": "Свернуть",
  "taskList.pinnedSection": "Закреплённые",
  "taskList.recentSection": "Недавние",
  "taskList.delete": "Удалить задачу",
  "taskList.pin": "Закрепить задачу",
  "taskList.unpin": "Открепить задачу",
  "taskList.rename": "Переименовать задачу",
  "taskList.archive": "Архивировать задачу",
  "taskList.deletePermanently": "Удалить безвозвратно",
  "taskList.deleteFailed": "Не удалось удалить задачу",
  "taskList.archiveLocal": "Архивировать локальную задачу",
  "taskList.archiveRemote": "Архивировать удалённую задачу",
  "taskList.archiveFailed": "Не удалось архивировать задачу",
  "taskList.unarchive": "Разархивировать задачу",
  "taskList.renamePlaceholder": "Название задачи",
  "taskList.renameFailed": "Не удалось переименовать задачу",
  "taskList.pinFailed": "Не удалось изменить закрепление",
  "taskList.markAsUnread": "Отметить как непрочитанную",
  "taskList.openInSplitPane": "Открыть в разделённом виде",
  "v4Pane.splitRight": "Разделить справа",
  "v4Pane.renamePlaceholder": "Переименовать сеанс…",
  "v4Pane.renameSession": "Переименовать сеанс",
  "v4Pane.deleteSession": "Удалить сеанс",
  "v4Pane.splitRightTitle": "Разделить и создать панель справа (новый сеанс)",
  "v4Pane.splitDown": "Разделить снизу",
  "v4Pane.splitDownTitle": "Разделить и создать панель снизу (новый сеанс)",
  "v4Pane.closePane": "Закрыть панель",
  "v4Pane.closePaneTitle": "Закрыть панель (сеанс продолжит работу)",
  "v4Pane.remote": "Удалённая",
  "taskList.markAsUnreadFailed": "Не удалось отметить задачу как непрочитанную",
  "taskList.feedback": "Сообщить о проблеме",
  "taskList.viewModelTrajectory": "Траектория модели",
  "taskList.feedbackOpened":
    "Форма обратной связи открыта с контекстом текущей задачи",
  "taskList.resume": "Продолжить",
  "taskList.untitled": "Новая задача",
  "taskList.justNow": "сейчас",
  "taskList.minutesAgo": "{minutes} мин",
  "taskList.hoursAgo": "{hours} ч",
  "taskList.daysAgo": "{days} дн.",
  "taskList.status.streaming": "Выполняется",
  "taskList.status.restoring": "Восстановление",
  "taskList.status.ready": "Готово",
  "taskList.status.completed": "Готово",
  "taskList.status.failed": "Ошибка",
  "taskList.status.notReady": "Не готово",
  "taskList.openSettings": "Настройки",
  "taskList.permissionTag": "Ждёт ответа",
  "taskList.userInputTag": "Ждёт ответа",
  "taskList.stopCountdown": "Остановить таймер",
  "taskList.attentionCount": "{label} · {count}",
  "taskList.mobileActive": "Задача используется с телефона",
  "taskList.changeStats": "+{added} -{removed}",
  "taskGroup.newGroup": "Новая группа",
  "taskGroup.newTask": "Новая задача в группе",
  "taskGroup.emptyDropZoneAction": "Новая задача или перетащите сюда.",
  "taskGroup.rename": "Переименовать группу",
  "taskGroup.renameAction": "Переименовать",
  "taskGroup.color": "Цвет группы",
  "taskGroup.changeColor": "Изменить цвет",
  "taskGroup.moveToGroup": "Переместить в группу",
  "taskGroup.moveToTop": "Переместить наверх",
  "taskGroup.removeFromGroup": "Убрать из группы",
  "taskGroup.color.gray": "Серый",
  "taskGroup.color.red": "Красный",
  "taskGroup.color.orange": "Оранжевый",
  "taskGroup.color.yellow": "Жёлтый",
  "taskGroup.color.green": "Зелёный",
  "taskGroup.color.blue": "Синий",
  "taskGroup.color.purple": "Фиолетовый",
  "taskGroup.ungroup": "Разгруппировать",
  "taskGroup.createFailed": "Не удалось создать группу",
  "taskGroup.renameFailed": "Не удалось переименовать группу",
  "taskGroup.colorFailed": "Не удалось изменить цвет группы",
  "taskGroup.ungroupFailed": "Не удалось разгруппировать задачи",
  "taskGroup.updateFailed": "Не удалось изменить порядок групп",
  "taskSearch.button": "Поиск",
  "taskSearch.title": "Поиск задач",
  "taskSearch.description":
    "Поиск недавних задач по заголовку или содержимому.",
  "taskSearch.placeholder": "Поиск задач",
  "taskSearch.recent": "Недавние задачи",
  "taskSearch.loading": "Поиск...",
  "taskSearch.noRecent": "Нет недавних задач",
  "taskSearch.noResults": "Задачи не найдены",
  "taskSearch.expandMoreSnippets": "Показать ещё фрагменты ({count})",
  "taskTimeline.today": "Сегодня",
  "taskTimeline.yesterday": "Вчера",
  "taskTimeline.daysAgo": "{days} дн. назад",
  "taskTimeline.thisWeek": "На этой неделе",
  "taskTimeline.lastWeek": "На прошлой неделе",
  "taskTimeline.thisMonth": "В этом месяце",
  "taskTimeline.lastMonth": "В прошлом месяце",
  "taskTimeline.older": "Ранее",
  "taskNav.back": "Назад",
  "taskNav.forward": "Вперёд",
  "taskNav.noMoreBack": "Предыдущих задач нет",
  "taskNav.noMoreForward": "Следующих задач нет",
  "taskList.switchBlockedByModelRestart":
    "Идёт смена провайдера модели. Переключение задач временно недоступно.",
  "sidebar.exportLogs": "Экспорт логов",
  "sidebar.exportLogs.pending": "Экспорт логов...",
  "sidebar.exportLogs.error": "Не удалось экспортировать логи: {error}",
  "sidebar.newTask": "Новая задача",
  "remoteSync.title": "Синхронизация данных",
  "canvas.title": "Холст",
  "audit.title": "Аудит",
  "library.title": "Библиотека",
  "library.unavailable": "Это подключение не предоставляет библиотеку.",
  "library.importFiles": "Импорт файлов",
  "library.newFolder": "Новая папка",
  "library.newFolderDefault": "Новая папка",
  "library.rootName": "Моя библиотека (корень)",
  "library.ungrouped": "Без группы",
  "library.group.count": "Файлов: {count}",
  "library.nav.search": "Поиск",
  "library.nav.recent": "Недавние",
  "library.nav.localArtifacts": "Локальные ресурсы",
  "library.nav.collapse": "Свернуть боковую панель",
  "library.nav.expand": "Развернуть боковую панель",
  "library.section.myFiles": "Мои файлы",
  "library.section.teamSpace": "Пространство команды",
  "library.teamSpace.unavailable": "Пространство команды появится позже.",
  "library.teamSpace.comingSoon": "Эта функция пока недоступна",
  "library.teamSpace.newMenu": "Новое в пространстве команды",
  "library.favorites": "Моё избранное",
  "library.folder.expand": "Развернуть папку",
  "library.folder.collapse": "Свернуть папку",
  "library.autosavedAt": "Автосохранено {time}",
  "library.editor.bold": "Полужирный",
  "library.editor.italic": "Курсив",
  "library.editor.strikethrough": "Зачёркнутый",
  "library.editor.bulletList": "Маркированный список",
  "library.editor.numberList": "Нумерованный список",
  "library.editor.quote": "Цитата",
  "library.editor.code": "Встроенный код",
  "library.editor.codeBlock": "Блок кода",
  "library.editor.indent": "Увеличить отступ",
  "library.editor.outdent": "Уменьшить отступ",
  "library.editor.indentListOnly":
    "Отступ доступен только для элементов списка (отступ абзаца нельзя сохранить в Markdown)",
  "library.editor.indentAlign": "Отступ и выравнивание",
  "library.editor.alignLeft": "Выровнять по левому краю",
  "library.editor.alignCenter": "Выровнять по центру",
  "library.editor.alignRight": "Выровнять по правому краю",
  "library.editor.recentEditor": "Последнее изменение",
  "library.editor.toolbar": "Панель Markdown",
  "library.editor.paragraph": "Текст",
  "library.editor.taskList": "Список задач",
  "library.editor.aiEdit": "Редактирование с AI",
  "library.editor.aiCopied":
    "Выделенный текст скопирован — вставьте его в диалог",
  "library.editor.aiSelectText": "Выделите текст перед редактированием с AI",
  "library.editor.imagePasteFailed":
    "Не удалось вставить изображение. Повторите попытку.",
  "library.editor.duplicate": "Дублировать",
  "library.editor.copy": "Копировать",
  "library.editor.cut": "Вырезать",
  "library.editor.delete": "Удалить",
  "library.editor.comment": "Комментарий",
  "library.editor.commentUnavailable": "Комментарии пока недоступны",
  "library.editor.textPlaceholder": "текст",
  "library.editor.placeholder":
    "Начните вводить текст или введите / для вставки содержимого",
  "library.editor.underline": "Подчёркнутый",
  "library.editor.link": "Ссылка",
  "library.editor.linkPlaceholder": "Вставьте или введите ссылку",
  "library.editor.linkApply": "Применить",
  "library.editor.linkRemove": "Удалить ссылку",
  "library.editor.linkInvalid": "Поддерживаются только ссылки http(s) и mailto",
  "library.editor.textColor": "Цвет текста",
  "library.editor.color.default": "По умолчанию",
  "library.editor.color.accent": "Акцент",
  "library.editor.color.red": "Красный",
  "library.editor.color.blue": "Синий",
  "library.editor.color.purple": "Фиолетовый",
  "library.editor.color.green": "Зелёный",
  "library.editor.color.yellow": "Жёлтый",
  "library.editor.color.cyan": "Голубой",
  "library.editor.blockType": "Тип блока",
  "library.editor.menuTitle": "Вставить блок",
  "library.editor.menuEmpty": "Подходящих блоков нет",
  "library.editor.addBlock": "Добавить блок",
  "library.editor.selectBlock": "Выбрать текущий блок",
  "library.editor.image": "Изображение",
  "library.editor.video": "Видео",
  "library.editor.file": "Файл",
  "library.editor.mermaid": "Диаграмма",
  "library.editor.table": "Таблица",
  "library.editor.equation": "Формула",
  "library.editor.callout": "Выноска",
  "library.editor.toggle": "Раскрывающийся блок",
  "library.editor.columns": "Колонки",
  "library.editor.emoji": "Эмодзи",
  "library.editor.block.table": "Блок таблицы",
  "library.editor.block.equation": "Блок формулы",
  "library.editor.block.callout": "Блок выноски",
  "library.editor.block.toggle": "Раскрывающийся блок",
  "library.editor.block.columns": "Блок колонок",
  "library.editor.table.addRow": "Добавить строку",
  "library.editor.table.addColumn": "Добавить столбец",
  "library.editor.table.removeRow": "Удалить строку",
  "library.editor.table.removeColumn": "Удалить столбец",
  "library.editor.equation.edit": "Изменить формулу",
  "library.editor.equation.source": "Исходный код формулы",
  "library.editor.callout.variant": "Тип выноски",
  "library.editor.callout.text": "Текст выноски",
  "library.editor.toggle.summary": "Заголовок раскрывающегося блока",
  "library.editor.toggle.text": "Содержимое раскрывающегося блока",
  "library.editor.columns.count": "Количество столбцов",
  "library.editor.heading1": "Заголовок 1",
  "library.editor.heading2": "Заголовок 2",
  "library.editor.heading3": "Заголовок 3",
  "library.editor.heading4": "Заголовок 4",
  "library.editor.heading5": "Заголовок 5",
  "library.editor.heading6": "Заголовок 6",
  "library.editor.group.basic": "Базовые блоки",
  "library.editor.group.media": "Медиа",
  "library.editor.blockMenu": "Действия с блоком",
  "library.editor.blockToolbar": "Панель блока",
  "library.editor.turnInto": "Преобразовать в",
  "library.editor.insertAbove": "Вставить выше",
  "library.editor.insertBelow": "Вставить ниже",
  "library.editor.copyBlock": "Копировать блок",
  "library.editor.duplicateBlock": "Дублировать",
  "library.editor.blockCopied": "Блок скопирован",
  "library.editor.codeLanguage": "Язык кода",
  "library.editor.searchLanguage": "Поиск языка…",
  "library.editor.noLanguage": "Языки не найдены",
  "library.editor.draggingBlock": "Перетаскивание блока",
  "library.editor.emptyHeading": "(Заголовок без названия)",
  "library.editor.aiSelection": "Выделенное содержимое",
  "library.editor.aiInstruction": "Инструкция для редактирования с AI",
  "library.editor.aiInstructionPlaceholder":
    "Опишите AI, как изменить это содержимое…",
  "library.editor.aiDefaultInstruction":
    "Отредактируйте это содержимое, сохранив его смысл.",
  "library.editor.aiSend": "Отправить в чат",
  "library.editor.aiClose": "Закрыть редактирование с AI",
  "library.editor.aiShortcutHint": "⌘/Ctrl + Enter — отправить, Esc — отмена",
  "library.editor.aiTaskStarted": "Задача редактирования с AI создана",
  "library.editor.aiTaskUnavailable": "Редактирование с AI пока недоступно",
  "library.editor.assetUnavailable": "Этот хост не может выбирать файлы.",
  "library.editor.assetPickFailed":
    "Не удалось выбрать файл. Повторите попытку.",
  "library.editor.assetReadFailed":
    "Не удалось прочитать файл. Повторите попытку.",
  "library.editor.assetWriteFailed":
    "Не удалось записать вложение библиотеки. Повторите попытку.",
  "library.editor.assetKindMismatch":
    "Выбранный файл не соответствует типу вставки.",
  "library.editor.divider": "Разделитель",
  "library.editor.imageUnavailable":
    "Вставка изображений пока недоступна. Вставьте изображение из буфера обмена.",
  "library.editor.fileUnavailable": "Вставка видео и файлов пока недоступна",
  "library.editor.outline": "Структура документа",
  "library.code.lineNumbers": "Номера строк",
  "library.code.wrap": "Переносить строки",
  "library.code.copy": "Копировать код",
  "library.code.copied": "Скопировано",
  "library.code.copyFailed": "Не удалось скопировать",
  "library.saveFailed": "Не удалось сохранить. Повторите попытку",
  "library.filter.allTypes": "Все типы",
  "library.fileType.document": "Документы",
  "library.fileType.spreadsheet": "Таблицы",
  "library.fileType.presentation": "Презентации",
  "library.fileType.pdf": "PDF",
  "library.fileType.image": "Изображения",
  "library.fileType.video": "Видео",
  "library.fileType.audio": "Аудио",
  "library.fileType.website": "Веб-сайты",
  "library.fileType.markdown": "Markdown",
  "library.fileType.code": "Код",
  "library.fileType.other": "Другое",
  "library.fileType.archive": "Архивы",
  "library.col.name": "Название",
  "library.col.type": "Тип",
  "library.col.author": "Автор",
  "library.col.updated": "Обновлено",
  "library.col.size": "Размер",
  "library.author.local": "Это устройство",
  "library.selection.count": "Выбрано: {count}",
  "library.selection.clear": "Снять выделение",
  "library.type.doc": "Документ",
  "library.type.sheet": "Таблица",
  "library.type.slides": "Презентация",
  "library.type.file": "Файл",
  "library.edit": "Изменить",
  "library.save": "Сохранить",
  "library.saving": "Сохранение…",
  "library.cancelEdit": "Отмена",
  "library.saved": "Сохранено",
  "library.sidebar.collapse": "Свернуть боковую панель",
  "library.sidebar.expand": "Развернуть боковую панель",
  "library.createMenu": "Создать",
  "library.create.doc": "Новый документ (.md)",
  "library.create.csv": "Новая таблица (.csv)",
  "library.create.docDefault": "Документ без названия",
  "library.create.csvDefault": "Таблица без названия",
  "library.uploadAndImport": "Загрузить и импортировать",
  "library.upload.files": "Загрузить файлы",
  "library.upload.folder": "Загрузить папку",
  "library.addLink": "Добавить ссылку",
  "library.addLink.url": "URL ссылки",
  "library.addLink.title": "Название ссылки (необязательно)",
  "library.addLink.titlePlaceholder": "Добавьте название ссылки",
  "library.addLink.confirm": "Добавить",
  "library.addLink.cancel": "Отмена",
  "library.copiedLink": "Ссылка скопирована",
  "library.preview.openInBrowser": "Открыть в браузере",
  "library.preview.copyLink": "Копировать ссылку",
  "library.preview.copyMarkdown": "Копировать Markdown",
  "library.preview.copiedMarkdown": "Markdown скопирован",
  "library.preview.zoom": "Масштаб",
  "library.preview.zoomIn": "Увеличить",
  "library.preview.zoomOut": "Уменьшить",
  "library.preview.zoomReset": "Сбросить масштаб",
  "library.preview.visualize": "Визуализировать",
  "library.preview.export": "Экспорт",
  "library.preview.exportPdf": "Экспорт в PDF",
  "library.preview.exportMarkdown": "Экспорт набора Markdown",
  "library.preview.exportPdfSuccess": "PDF сохранён в {path}",
  "library.preview.exportMarkdownSuccess": "Набор Markdown сохранён в {path}",
  "library.preview.exportFailed": "Не удалось экспортировать",
  "library.preview.exportUnavailable": "Экспорт недоступен на этом хосте.",
  "library.visualize.started": "Задача визуализации создана",
  "library.visualize.unavailable": "Визуализация пока недоступна",
  "library.preview.rotateLeft": "Повернуть влево",
  "library.preview.rotateRight": "Повернуть вправо",
  "library.preview.flipHorizontal": "Отразить по горизонтали",
  "library.preview.flipVertical": "Отразить по вертикали",
  "library.preview.docInfo": "Сведения о документе",
  "library.preview.previewMode": "Предпросмотр",
  "library.info.type": "Тип",
  "library.info.size": "Размер",
  "library.info.updated": "Обновлено",
  "library.info.created": "Создано",
  "library.searchDocsTitle": "Поиск документов",
  "library.searchDocsPlaceholder": "Поиск документов",
  "library.searchDialogRecent": "Недавно просмотренные",
  "library.searchDialogNavigate": "Навигация",
  "library.searchDialogOpen": "Открыть",
  "library.searchDialogClose": "Закрыть",
  "library.searchDialogNoResults": "Подходящих документов нет",
  "library.search.placeholder": "Поиск по библиотеке",
  "library.empty.folders":
    "Материалов пока нет — импортируйте файлы, чтобы начать.",
  "library.empty.recent": "Здесь появятся недавно использованные элементы.",
  "library.empty.items": "Здесь появятся локальные ресурсы.",
  "library.empty.search": "Подходящих материалов нет.",
  "library.entryMenu": "Действия с элементом",
  "library.menu.preview": "Предпросмотр",
  "library.menu.rename": "Переименовать",
  "library.menu.newSubfolder": "Новая вложенная папка",
  "library.menu.moveTo": "Переместить в…",
  "library.menu.delete": "Удалить",
  "library.menu.share": "Поделиться",
  "library.menu.shareCopied": "Ссылка для общего доступа скопирована",
  "library.menu.favorite": "Добавить в избранное",
  "library.menu.unfavorite": "Убрать из избранного",
  "library.menu.uploadToCloud": "Загрузить в облако",
  "library.menu.openFolder": "Открыть папку",
  "library.menu.shareToFriend": "Поделиться с друзьями",
  "library.cloudUnavailable": "Облачные функции пока недоступны",
  "library.preview.pin": "Закрепить",
  "library.preview.unpin": "Открепить",
  "library.breadcrumb": "Текущая папка",
  "library.deleteConfirm.title": "Удалить этот элемент?",
  "library.deleteConfirm.description":
    "«{name}» и его содержимое будут удалены. Отменить это действие нельзя.",
  "library.deleteConfirm.confirm": "Удалить",
  "library.deleteConfirm.cancel": "Отмена",
  "library.preview.stableText": "Устойчивый текст",
  "library.preview.truncated": "Текст обрезан по ограничению размера",
  "library.preview.loadFailed": "Не удалось загрузить. Повторите попытку.",
  "library.preview.loading": "Загрузка…",
  "library.preview.empty": "Этот файл пуст",
  "library.preview.oversized":
    "Этот файл превышает ограничение встроенного предпросмотра{size}. Скачайте его или откройте во внешнем приложении.",
  "library.preview.oversizedSize": " ({megabytes} МБ)",
  "library.preview.unsupported": "Этот формат пока нельзя просмотреть здесь.",
  "library.preview.binaryUnsupported":
    "Этот двоичный файл пока нельзя просмотреть здесь.",
  "library.preview.videoUnsupported":
    "Это видео нельзя воспроизвести в текущей среде.",
  "library.preview.csvParseFailed":
    "Не удалось разобрать текст таблицы. Проверьте кодировку или разделитель файла.",
  "library.preview.notWired":
    "Средство предпросмотра для этого формата появится в следующей версии.",
  "library.preview.externalHint":
    "Этот формат открывается в средстве предпросмотра документов.",
  "library.preview.openExternal": "Открыть в средстве предпросмотра",
  "library.addToTask": "Добавить в задачу",
  "library.addToTask.emptyHint":
    "Для этого элемента нет доступного содержимого.",
  "library.addToTask.started": "Задача создана с содержимым библиотеки",
  "library.recentTitle": "Недавние",
  "library.recent.tab.recentAccess": "Недавно открытые",
  "library.recent.tab.sharedByMe": "Мои общие",
  "library.recent.tab.sharedWithMe": "Доступные мне",
  "library.recent.empty.shared":
    "Общий доступ через облако пока не поддерживается",
  "library.recent.col.owner": "Владелец",
  "library.recent.col.location": "Расположение",
  "library.recent.col.lastAccessed": "Последнее открытие",
  "library.allItemsTitle": "Локальные ресурсы",
  "library.searchResultsTitle": "Результаты поиска",
  "library.searchInResultsHint": "Совпадения показаны в области содержимого.",
  "library.preview.back": "Назад",
  "library.backToLibrary": "Назад в библиотеку",
  "audit.unsupported":
    "Записи аудита недоступны для этого подключения. Журнал аудита хранится только на этом компьютере или в собственном экземпляре.",
  "audit.filter.class": "Класс события",
  "audit.filter.all": "Все классы",
  "audit.refresh": "Обновить",
  "audit.readFailed":
    "Не удалось прочитать журнал аудита. Возможно, файл заблокирован или повреждён — пропуски в журнале аудита никогда не скрываются, поэтому проверьте файл аудита.",
  "audit.empty":
    "Событий аудита пока нет. Здесь появятся входы, выдача разрешений, запуски деструктивных инструментов, общий доступ и изменения состава участников.",
  "audit.emptyForFilter": "В этом классе пока нет событий.",
  "audit.class.credential": "Учётные данные",
  "audit.class.destructive_tool": "Деструктивный инструмент",
  "audit.class.login": "Вход",
  "audit.class.member_change": "Изменение состава участников",
  "audit.class.permission_grant": "Выдача разрешения",
  "audit.class.sandbox_denial": "Отказ sandbox",
  "audit.class.share": "Общий доступ",
  "audit.class.bot_turn": "Ход бота",
  "audit.class.bot_approval": "Утверждение бота",
  "audit.outcome.cancelled": "Отменено",
  "audit.outcome.allowed": "Разрешено",
  "audit.outcome.denied": "Запрещено",
  "audit.outcome.failed": "Ошибка",
  "audit.outcome.succeeded": "Успешно",
  "canvas.emptyTitle": "Холст пуст",
  "canvas.emptyHint":
    "Артефакты появятся здесь после подключения; масштабирование, перетаскивание, множественное выделение и выравнивание уже работают.",
  "canvas.zoomIn": "Увеличить",
  "canvas.zoomOut": "Уменьшить",
  "canvas.zoomReset": "100%",
  "canvas.fit": "Вписать содержимое",
  "canvas.alignLeft": "Выровнять по левому краю",
  "canvas.alignCenterX": "Выровнять по центру",
  "canvas.alignRight": "Выровнять по правому краю",
  "canvas.alignTop": "Выровнять по верху",
  "canvas.alignCenterY": "Выровнять по середине",
  "canvas.alignBottom": "Выровнять по низу",
  "canvas.distributeX": "Распределить по горизонтали",
  "canvas.distributeY": "Распределить по вертикали",
  "canvas.tidy": "Упорядочить",
  "canvas.bringToFront": "На передний план",
  "canvas.sendToBack": "На задний план",
  "canvas.lock": "Заблокировать позицию",
  "canvas.unlock": "Разблокировать",
  "canvas.duplicate": "Дублировать",
  "canvas.addToContext": "Добавить в чат",
  "canvas.pinToCanvas": "Закрепить на холсте",
  "canvas.unpinFromCanvas": "Открепить",
  "canvas.export": "Экспорт списка",
  "canvas.exportPng": "Экспорт изображения (PNG)",
  "canvas.exportSvg": "Экспорт изображения (SVG)",
  "canvas.exportImage.saved":
    "Изображение экспортировано в {name} ({width}×{height})",
  "canvas.exportImage.empty": "На холсте нечего экспортировать",
  "canvas.snap": "Привязка",
  "canvas.grid": "Сетка",
  "canvas.mode.select": "Режим выделения",
  "canvas.mode.pan": "Режим панорамирования",
  "canvas.search.placeholder": "Найти на холсте…",
  "canvas.search.next": "Далее",
  "canvas.search.idle":
    "Введите текст для поиска по названиям, тегам или заметкам",
  "canvas.search.empty": "Совпадений нет",
  "canvas.search.count": "Совпадений: {count}",
  "canvas.filter.allKinds": "Все виды",
  "canvas.filter.allSessions": "Все источники",
  "canvas.filter.selectAll": "Выбрать отфильтрованные: {count}",
  "canvas.group.create": "Сгруппировать",
  "canvas.group.ungroup": "Разгруппировать",
  "canvas.group.collapse": "Свернуть группу",
  "canvas.group.expandAll": "Развернуть все группы",
  "canvas.group.collapsed": "Свёрнуто элементов: {count}",
  "canvas.group.expand": "Развернуть",
  "canvas.fileCard.open": "Открыть в средстве просмотра",
  "canvas.fileCard.openPdf": "Открыть предпросмотр PDF",
  "canvas.alignMenu": "Выравнивание и распределение",
  "canvas.more": "Другие действия",
  "canvas.scale.reduced":
    "Узлов на холсте: {count}, поэтому сетка и направляющие отключены для плавного перетаскивания.",
  "canvas.documents.pick": "Переключить холст",
  "canvas.documents.create": "Новый холст",
  "canvas.documents.rename": "Переименовать",
  "canvas.documents.cancel": "Отмена",
  "canvas.documents.delete": "Удалить",
  "canvas.documents.deleteConfirm": "Подтвердить удаление",
  "canvas.documents.current": "Текущий холст",
  "canvas.board.tool.select": "Выделение",
  "canvas.board.tool.hand": "Рука",
  "canvas.board.tool.draw": "Рисование",
  "canvas.board.tool.highlight": "Маркер",
  "canvas.board.tool.eraser": "Ластик",
  "canvas.board.tool.laser": "Лазер",
  "canvas.board.tool.arrow": "Стрелка",
  "canvas.board.tool.line": "Линия",
  "canvas.board.tool.geo": "Фигура",
  "canvas.board.tool.text": "Текст",
  "canvas.board.tool.note": "Заметка",
  "canvas.board.tool.image": "Изображение",
  "canvas.board.menu": "Меню доски",
  "canvas.board.style.open": "Стиль",
  "canvas.board.style.color": "Цвет",
  "canvas.board.style.size": "Размер",
  "canvas.board.style.size.s": "Тонкая",
  "canvas.board.style.size.m": "Средняя",
  "canvas.board.style.size.l": "Толстая",
  "canvas.board.style.size.xl": "Очень толстая",
  "canvas.board.style.dash": "Стиль пера",
  "canvas.board.style.dash.draw": "Набросок",
  "canvas.board.style.dash.solid": "Сплошная",
  "canvas.board.style.dash.dashed": "Штриховая",
  "canvas.board.style.dash.dotted": "Пунктирная",
  "canvas.board.style.fill": "Заливка",
  "canvas.board.style.fill.none": "Нет",
  "canvas.board.style.fill.semi": "Полупрозрачная",
  "canvas.board.style.fill.solid": "Сплошная",
  "canvas.board.style.fill.pattern": "Узор",
  "canvas.board.style.font": "Шрифт",
  "canvas.board.style.font.draw": "Рукописный",
  "canvas.board.style.font.sans": "Без засечек",
  "canvas.board.style.font.serif": "С засечками",
  "canvas.board.style.font.mono": "Моноширинный",
  "canvas.board.action.duplicate": "Дублировать",
  "canvas.board.action.deleteSelection": "Удалить выделенное",
  "canvas.board.action.clear": "Очистить доску",
  "canvas.board.action.copyImage": "Копировать как изображение",
  "canvas.board.action.copyFailed":
    "Не удалось скопировать: браузер заблокировал доступ к буферу обмена",
  "canvas.board.action.transparent": "Экспорт PNG — прозрачный фон",
  "canvas.board.action.search": "Поиск по доске",
  "canvas.board.action.filter": "Выбрать по типу",
  "canvas.board.more": "Другие инструменты",
  "canvas.board.geo.rectangle": "Прямоугольник",
  "canvas.board.geo.ellipse": "Эллипс",
  "canvas.board.geo.triangle": "Треугольник",
  "canvas.board.geo.diamond": "Ромб",
  "canvas.board.geo.hexagon": "Шестиугольник",
  "canvas.board.geo.star": "Звезда",
  "canvas.board.geo.cloud": "Облако",
  "canvas.board.record.other": "Другое",
  "canvas.board.background.label": "Фон",
  "canvas.board.background.none": "Однотонный",
  "canvas.board.background.lines": "Линии",
  "canvas.board.background.ruled": "В линейку",
  "canvas.board.background.dots": "Точки",
  "canvas.board.background.crosses": "Крестики",
  "canvas.board.background.iso": "Изометрия",
  "canvas.board.theme.label": "Тема",
  "canvas.board.theme.follow": "Как в приложении",
  "canvas.board.theme.light": "Светлая",
  "canvas.board.theme.dark": "Тёмная",
  "canvas.export.saved": "Экспортировано записей: {count} в {name}",
  "canvas.export.unsupported":
    "Этот хост не может сохранять файлы, поэтому ничего не экспортировано",
  "canvas.export.failed": "Не удалось экспортировать: {message}",
  "canvas.batch.title": "Выбрано: {count}",
  "canvas.batch.hint":
    "Действия здесь применяются ко всем выбранным элементам; переименовывайте и добавляйте заметки по одному.",
  "canvas.hide": "Убрать с холста",
  "canvas.restoreHidden": "Восстановить удалённые: {count}",
  "canvas.inspector.title": "Этот элемент",
  "canvas.inspector.close": "Свернуть",
  "canvas.inspector.name": "Название",
  "canvas.inspector.useDerivedName": "Использовать исходное название",
  "canvas.inspector.tags": "Теги",
  "canvas.inspector.addTag": "Введите и нажмите Enter, чтобы добавить",
  "canvas.inspector.note": "Заметка",
  "canvas.inspector.notePlaceholder":
    "Заметки для себя (например, почему этот элемент сохранён)",
  "canvas.toolArtifact.image": "Изображение",
  "canvas.toolArtifact.video": "Видео",
  "canvas.toolArtifact.file": "Файл",
  "canvas.toolArtifact.loading": "Загрузка артефакта…",
  "canvas.toolArtifact.unreadable":
    "Не удалось прочитать (или файл слишком большой)",
  "canvas.video.play": "Воспроизвести",
  "canvas.video.loading": "Подготовка к воспроизведению…",
  "canvas.video.unavailable.service":
    "Этот хост не может воспроизводить видео (например, веб-сборка)",
  "canvas.video.unavailable.remote":
    "Видео из удалённого сеанса здесь не передаются (без полной загрузки)",
  "canvas.video.unavailable.inline":
    "Видео поступило как встроенные данные, которые холст не воспроизводит",
  "canvas.video.unavailable.prepare":
    "Не удалось подготовить видео: возможно, файл отсутствует или недоступен для чтения",
  "canvas.compare": "Сравнить рядом",
  "canvas.compareView": "Режим сравнения",
  "canvas.compareCount": "Выбрано: {count}",
  "canvas.compareModeSide": "Рядом",
  "canvas.compareModeSlider": "Слайдер",
  "canvas.compareSliderHint": "Перетащите разделитель для сравнения",
  "canvas.compareDiff": "Выделить различия",
  "canvas.compareDiffExit": "Выйти из режима выделения",
  "canvas.compareDiffSummary":
    "Различается пикселей: {ratio} (допуск {tolerance}/255)",
  "canvas.compareDiffUnavailable":
    "Эти два элемента нельзя сравнить попиксельно — нужны два изображения одного размера.",
  "canvas.compareDiffFailed":
    "Не удалось прочитать пиксели изображения, поэтому разница не вычислена.",
  "canvas.selectionCount": "Выбрано: {count} из {total}",
  "notification.taskWithTitle": "Задача: {title}",
  "notification.taskWaiting": "Задача ждёт вашего подтверждения",
  "notification.completed": "Задача завершена",
  "notification.completedBody": "Задача завершена",
  "notification.error": "Ошибка в задаче",
  "notification.permissionRequired": "Требуется ваше подтверждение",
  "notification.inputRequired": "Требуется ваш ответ",
  "notification.planApprovalRequired": "План ожидает одобрения",
  "notification.planApprovalBody": "Просмотрите план, чтобы продолжить.",
  "notification.command": "Команда: {command}",
  "notification.file": "Файл: {paths}",
  "sidebar.settings.systemDefault": "Как в системе",
  "sidebar.settings.locale.en-US": "English",
  "sidebar.settings.locale.zh-CN": "中文简体",
  "sidebar.settings.interfaceZoom": "Масштаб интерфейса",
  "sidebar.settings.theme.light": "Светлая тема",
  "sidebar.settings.theme.zai-light": "Светлая тема",
  "sidebar.settings.theme.zai-dark": "Тёмная тема",
  "sidebar.settings.theme.dark": "Тёмная тема",
  "externalImport.title": "Импорт из приложений",
  "externalImport.description":
    "Импорт истории сеансов из других средств разработки; автоматическая синхронизация не выполняется, исходные данные не изменяются.",
  "externalImport.detectedApps": "Обнаруженные приложения",
  "externalImport.redetect": "Обнаружить заново",
  "externalImport.empty": "Импортируемые данные приложений не обнаружены.",
  "externalImport.notDetected": "Не обнаружено",
  "externalImport.selected": "Выбрано: {count}",
  "externalImport.import": "Импорт данных",
  "externalImport.source.claude-code": "Claude Code",
  "externalImport.source.codex": "Codex CLI",
  "externalImport.source.zcode": "ZCode",
  "externalImport.source.cursor": "Cursor",
  "externalImport.source.kimi-code": "Kimi Code",
  "externalImport.source.workbuddy": "WorkBuddy",
  "externalImport.source.qoder": "Qoder",
  "externalImport.source.minimax-code": "MiniMax Code",
  "externalImport.source.trae": "Trae",
  "externalImport.source.deepseek-harness": "DeepSeek Harness",
  "externalImport.source.pi": "PI",
  "externalImport.source.reasonix": "Reasonix",
  "externalImport.category.sessions": "История задач",
  "externalImport.category.projects": "Проекты",
  "externalImport.category.automations": "Запланированные задачи",
  "externalImport.category.memory": "Память",
  "externalImport.category.capabilities": "Навыки, MCP-коннекторы и плагины",
  "externalImport.category.empty": "Новых данных не найдено.",
  "externalImport.category.found": "Найдено новых записей задач: {count}.",
  "externalImport.category.projectsFound":
    "Найдено импортируемых проектов: {count} (регистрируются только записи рабочих пространств, файлы не копируются).",
  "externalImport.category.automationsFound":
    "Найдено новых запланированных задач: {count} и новых записей запусков: {runs}; импортированные задачи не будут запускаться автоматически.",
  "externalImport.category.memoryFound": "Найдено импортируемых записей памяти: {count}.",
  "externalImport.category.capabilitiesFound":
    "Найдено новых навыков: {skills}, новых MCP-коннекторов: {mcp}, новых плагинов: {plugins} и новых команд: {commands}.",
  "externalImport.category.scanning": "Сканирование…",
  "externalImport.category.scanFailed":
    "Не удалось выполнить сканирование. Попробуйте ещё раз.",
  "externalImport.category.done": "На этот раз импортировано элементов: {count}.",
  "externalImport.category.unsupported": "Импорт данных этого типа сейчас не поддерживается.",
  "externalImport.category.noNew": "Новых данных не обнаружено.",
  "externalImport.category.memorySummaryOnly":
    "Обнаружено воспоминаний о сеансах: {count}; в каждом хранится только сводка сеанса, а не диалог, поэтому они не импортируются.",
  "externalImport.committing": "Импорт…",
  "externalImport.sessions.scanning": "Сканирование истории сеансов…",
  "externalImport.sessions.scanFailed":
    "Не удалось просканировать историю сеансов. Повторите попытку.",
  "externalImport.sessions.empty":
    "Нет импортируемой истории сеансов (сеансы пусты или содержат только системные prompt).",
  "externalImport.sessions.summary":
    "Импортируемых: {total}; вернутся в исходные проекты: {matched}; требуют целевого проекта: {unmatched}.",
  "externalImport.sessions.allMatched":
    "Импортируемых: {total}, все вернутся в исходные проекты.",
  "externalImport.sessions.targetLabel":
    "Импортировать несопоставленные сеансы в",
  "externalImport.sessions.noTarget":
    "Нет доступного локального проекта, поэтому несопоставленные сеансы нельзя импортировать.",
  "externalImport.report.sessions": "Импортировано сеансов: {count}.",
  "externalImport.report.sessionsSkipped":
    "Пропущено сеансов: {count} (нет подходящего проекта, они исчезли из исходного приложения или были отклонены при сохранении; см. журналы).",
  "externalImport.report.sessionsFailed":
    "Не удалось импортировать сеансов: {count} (см. журналы).",
  "externalImport.report.errors":
    "Некоторые элементы не удалось импортировать; см. журналы.",
  "externalImport.report.failed":
    "Не удалось импортировать. Повторите попытку.",
  "externalImport.report.importedItems": "Импортировано элементов: {count}.",
  "externalImport.report.skippedItems": "Пропущено элементов: {count}.",
  "externalImport.report.projectsCreated":
    "Создано проектов: {created}, повторно использовано: {reused}.",
  "externalImport.reason.workspacePathUnavailable":
    "У этого источника нет записей о рабочих каталогах, поэтому проекты импортировать нельзя.",
  "externalImport.reason.notSupported": "Этот источник пока не поддерживает такой тип данных.",
  "resourceManager.storage.summaryTotal": "Всего занято Quin",
  "resourceManager.storage.scanning": "Подсчёт…",
  "resourceManager.storage.lastScanned": "Последний подсчёт {time}",
  "resourceManager.storage.idle": "Ещё не подсчитано",
  "resourceManager.storage.failed": "Ошибка подсчёта",
  "resourceManager.storage.rescan": "Пересчитать",
  "resourceManager.storage.disk": "Диск",
  "resourceManager.storage.diskUsage": "Quin занимает {used}",
  "resourceManager.storage.diskFree": "Свободно {free} из {total}",
  "resourceManager.storage.diskUnknown": "Ёмкость диска недоступна",
  "resourceManager.storage.roots": "Папки данных",
  "resourceManager.storage.legendMore": "Других категорий: {count}",
  "resourceManager.storage.estimate":
    "Размеры приблизительные; жёсткие ссылки и клонированные файлы могут учитываться дважды.",
  "resourceManager.storage.errors":
    "Не удалось прочитать папок: {count}; итог может быть занижен.",
  "resourceManager.storage.filesCount": "Файлов: {count}",
  "resourceManager.storage.moreEntries": "Ещё элементов: {count}",
  "resourceManager.storage.reveal": "Показать в файловом менеджере",
  "resourceManager.storage.detailBack": "Назад",
  "resourceManager.storage.clean": "Очистить",
  "resourceManager.storage.cleaning": "Очистка…",
  "resourceManager.storage.cleanSuccess": "Освобождено {size}",
  "resourceManager.storage.cleanPartial":
    "Освобождено {size}; не удалось удалить элементов: {count}",
  "resourceManager.storage.cleanNothing": "Нечего очищать",
  "resourceManager.storage.cleanFailed": "Ошибка очистки",
  "resourceManager.storage.confirmTitle": "Очистить «{category}»?",
  "resourceManager.storage.confirmSize": "Будет удалено около {size}.",
  "resourceManager.storage.category.sessionStore": "Сеансы и базы данных",
  "resourceManager.storage.category.subagentTranscripts": "Записи субагентов",
  "resourceManager.storage.category.toolOutputs":
    "Вывод инструментов и временные кэши",
  "resourceManager.storage.category.modelTrajectory":
    "Траектории вызовов моделей",
  "resourceManager.storage.category.devTraces": "Отладочные трассировки",
  "resourceManager.storage.category.logs": "Логи и отчёты о сбоях",
  "resourceManager.storage.category.backups": "Резервные копии",
  "resourceManager.storage.category.exports": "Экспорт и пакеты обратной связи",
  "resourceManager.storage.category.runtimes":
    "Среды выполнения агентов и плагины",
  "resourceManager.storage.category.config":
    "Настройки, учётные данные и рабочее пространство",
  "resourceManager.storage.category.other": "Прочее",
  "resourceManager.storage.categoryDescription.sessionStore":
    "Индекс задач, снимки сеансов и контрольные точки; очищаются удалением или архивацией задач.",
  "resourceManager.storage.categoryDescription.subagentTranscripts":
    "Полные записи диалогов субагентов (transcript.jsonl), до десятков МБ каждая; сеансы, активные за последние 24 часа, сохраняются.",
  "resourceManager.storage.categoryDescription.toolOutputs":
    "Архивные результаты инструментов, полный вывод команд, кэши изображений и временные файлы; пока не очищаются.",
  "resourceManager.storage.categoryDescription.modelTrajectory":
    "Полные записи запросов и ответов моделей для просмотра траекторий.",
  "resourceManager.storage.categoryDescription.devTraces":
    "Захваты протоколов разработки и устаревшие папки диагностики.",
  "resourceManager.storage.categoryDescription.logs":
    "Логи приложения и агента, а также отчёты о сбоях; сегодняшние файлы сохраняются.",
  "resourceManager.storage.categoryDescription.backups":
    "Копии баз данных и настроек, созданные перед обновлениями или миграциями.",
  "resourceManager.storage.categoryDescription.exports":
    "Экспортированные пакеты логов и вложения обратной связи.",
  "resourceManager.storage.categoryDescription.runtimes":
    "Встроенные среды выполнения агентов, компоненты Computer Use и плагины.",
  "resourceManager.storage.categoryDescription.config":
    "Настройки, учётные данные, память и файлы рабочего пространства по умолчанию.",
  "resourceManager.storage.categoryDescription.other":
    "Неклассифицированные файлы и устаревшие копии, оставшиеся после смены папки данных.",
  "resourceManager.storage.confirmDescription.backups":
    "Эти копии позволяют восстановиться при неудачном обновлении или миграции; удаление нельзя отменить.",
  "model.capability.vision": "Зрение",
  "usage.error.entitlement.credential":
    "Доступ к Coding Plan не найден. Переподключите аккаунт Coding Plan или убедитесь, что у аккаунта есть активный тариф.",
  "usage.error.entitlement.generic":
    "Не удалось загрузить доступ к Coding Plan. Повторите попытку позже или проверьте настройки провайдера.",
  "codingPlan.quotaReset.openDialog": "Получить сбросы квоты ({count})",
  "codingPlan.quotaReset.countdown.daysHours": "{days} д {hours} ч",
  "codingPlan.quotaReset.countdown.daysOnly": "{days} д",
  "codingPlan.quotaReset.countdown.hoursMinutes": "{hours} ч {minutes} мин",
  "codingPlan.quotaReset.countdown.hoursOnly": "{hours} ч",
  "codingPlan.quotaReset.countdown.minutesSeconds": "{minutes} мин {seconds} с",
  "codingPlan.quotaReset.dialog.title": "Сбрасываемая квота",
  "codingPlan.quotaReset.dialog.remaining": "Остаток квоты",
  "codingPlan.quotaReset.dialog.resettable": "Доступные сбросы",
  "codingPlan.quotaReset.dialog.fiveHour": "Сброс 5-часовой квоты",
  "codingPlan.quotaReset.dialog.week": "Сброс недельной квоты",
  "codingPlan.quotaReset.dialog.expiresIn": "Истекает через {time}",
  "codingPlan.quotaReset.dialog.expiresInSoonest":
    "Ближайший истекает через {time}",
  "codingPlan.quotaReset.dialog.itemCount": "×{count}",
  "codingPlan.quotaReset.opportunity": "Доступно сбросов: {count}",
  "codingPlan.quotaReset.expiresIn": "Истекает через {time}",
  "codingPlan.quotaReset.contextReminder.available":
    "Доступно сбросов: {count}",
  "codingPlan.quotaReset.contextReminder.expiresIn": "Сброс истекает через",
  "codingPlan.quotaReset.contextReminder.dismiss": "Скрыть напоминание",
  "codingPlan.quotaReset.reset": "Сбросить",
  "codingPlan.quotaReset.resetAria": "Сбросить 5-часовую квоту",
  "codingPlan.quotaReset.resetAriaWeek": "Сбросить недельную квоту",
  "codingPlan.quotaReset.confirm": "Сбросить",
  "codingPlan.quotaReset.confirmTitle": "Сбросить 5-часовую квоту?",
  "codingPlan.quotaReset.confirmTitleWeek": "Сбросить квоту этой недели?",
  "codingPlan.quotaReset.confirmAria": "Подтвердить сброс 5-часовой квоты",
  "codingPlan.quotaReset.confirmAriaWeek": "Подтвердить сброс недельной квоты",
  "codingPlan.quotaReset.dialog.back": "Назад",
  "codingPlan.quotaReset.dialog.confirmHint":
    "Будет использован 1 сброс (истекает {date}). Отменить это нельзя.",
  "codingPlan.quotaReset.success": "Сброс выполнен",
  "codingPlan.quotaReset.failed":
    "Не удалось выполнить сброс. Повторите попытку.",
  "codingPlan.quotaReset.processing": "Сброс 5-часовой квоты…",
  "codingPlan.quotaReset.processingWeek": "Сброс недельной квоты…",
  "codingPlan.quotaReset.done": "5-часовая квота сброшена",
  "codingPlan.quotaReset.doneWeek": "Недельная квота сброшена",
  "codingPlan.quotaReset.completed": "Сброшено",
  "codingPlan.quotaReset.completedAt": "Сброшено в {time}",
  "sidebar.usage.plan.title": "Остаток использования",
  "sidebar.usage.plan.codingPlanTitle": "Coding Plan",
  "sidebar.usage.plan.audienceIndividual": "Личный",
  "sidebar.usage.plan.audienceTeam": "Командный",
  "sidebar.usage.plan.open": "Ещё",
  "sidebar.usage.plan.loading": "Синхронизация...",
  "sidebar.usage.plan.unavailable": "Данных о доступе пока нет.",
  "sidebar.usage.plan.loginRequired":
    "Войдите, чтобы увидеть использование тарифа.",
  "sidebar.usage.plan.notConfigured":
    "Подключённый аккаунт Coding Plan не найден.",
  "sidebar.usage.plan.noPlanShort": "Нет тарифа",
  "sidebar.usage.plan.remainingShort": "Осталось: {value}",
  "sidebar.usage.plan.planTypeValue": "Тариф: {plan}",
  "sidebar.usage.plan.tokensLimit": "Квота токенов",
  "sidebar.usage.plan.timeLimit": "Квота по времени",
  "sidebar.usage.plan.otherLimit": "Квота",
  "sidebar.usage.plan.percentUsed": "Использовано: {percent}%",
  "sidebar.usage.plan.remainingValue": "Осталось",
  "sidebar.usage.plan.total": "Всего",
  "sidebar.usage.plan.resetAt": "Сброс: {time}",
  "sidebar.usage.plan.modelUsage": "Использование моделей",
  "sidebar.usage.plan.openStats": "Статистика использования",
  "sidebar.usage.plan.refresh": "Обновить квоту",
  "sidebar.usage.plan.refreshing": "Обновление квоты",
  "sidebar.usage.plan.updateFailed": "Возможна проблема с сетью",
  "sidebar.usage.plan.updated": "Квота обновлена",
  "sidebar.usage.plan.noLimits": "Сведения о квоте недоступны.",
  "sidebar.usage.plan.remaining": "Остаток квоты инструментов",
  "sidebar.usage.plan.realtime": "Синхронизировано из API квот",
  "sidebar.usage.plan.hidden": "Провайдер скрыл этот баланс",
  "sidebar.usage.plan.currentPlan": "Уровень тарифа",
  "sidebar.usage.plan.noPlan": "Нет активного Coding Plan",
  "sidebar.usage.plan.expires": "Сброс",
  "sidebar.usage.plan.fiveHour": "5 часов",
  "sidebar.usage.plan.weekly": "Неделя",
  "sidebar.usage.plan.toolCalls": "Вызовы инструментов",
  "sidebar.usage.plan.mcp": "Quin MCP",
  "sidebar.usage.plan.quinMcp": "Quin Work MCP",
  "sidebar.usage.plan.quinMcpDescription":
    "Суточная суммарная квота для встроенных плагинов MCP Quin Work",
  "usage.error.chatPlan.credential":
    "Не удалось получить квоту тарифа. Переподключите аккаунт Coding Plan или убедитесь, что у аккаунта есть активный тариф.",
  "usage.error.chatPlan.generic":
    "Не удалось получить квоту тарифа. Повторите попытку позже или проверьте настройки провайдера.",
  "usage.error.stats.credential":
    "Не удалось загрузить статистику использования. Переподключите аккаунт Coding Plan или убедитесь, что у аккаунта есть активный тариф.",
  "usage.error.stats.generic":
    "Не удалось загрузить статистику использования. Повторите попытку позже или проверьте сеть и настройки провайдера.",
  "personalization.replyStyle": "Стиль ответов",
  "personalization.replyStyle.description":
    "Выберите тон ответов Quin Work по умолчанию",
  "personalization.style.default": "По умолчанию",
  "personalization.style.default.hint": "Без особого стиля",
  "personalization.style.professional": "Профессиональный",
  "personalization.style.professional.hint": "Чётко, точно, надёжно",
  "personalization.style.friendly": "Дружелюбный",
  "personalization.style.friendly.hint": "Тепло, открыто, поддерживающе",
  "personalization.style.blunt": "Прямой",
  "personalization.style.blunt.hint": "Кратко, без воды, по существу",
  "personalization.style.imaginative": "Образный",
  "personalization.style.imaginative.hint": "Творческий, любит аналогии",
  "personalization.style.efficient": "Эффективный",
  "personalization.style.efficient.hint": "Минимум слов, максимум информации",
  "personalization.style.sarcastic": "Саркастичный",
  "personalization.style.sarcastic.hint": "Острый юмор без обид",
  "personalization.style.coaching": "Наставнический",
  "personalization.style.coaching.hint": "Направляет мышление вопросами",
  "personalization.greeting": "Загрузка приветствия",
  "personalization.greeting.placeholder":
    "Дружелюбная фраза на время загрузки диалога",
  "personalization.customInstructions": "Пользовательские инструкции",
  "personalization.customInstructions.description":
    "Задайте несколько правил для Quin Work — они применяются к каждой задаче",
  "personalization.customInstructions.placeholderLabel":
    "Пользовательские инструкции",
  "personalization.customInstructions.placeholder":
    "например: сначала вывод, потом объяснение…",
  "personalization.identity": "Имена и идентичность",
  "personalization.identity.description":
    "Как Quin Work обращается к вам и как называется сам",
  "personalization.persona": "Персона Quin Work",
  "personalization.persona.placeholder":
    "Опишите персону и характер Quin Work…",
  "personalization.longTermMemory": "Долговременная память Quin Work",
  "personalization.longTermMemory.placeholder":
    "Пусто — нажмите, чтобы изменить",
  "settingsSync.dialog.title": "Импорт настроек",
  "settingsSync.dialog.description":
    "Импортируются только отсутствующие элементы. Существующие настройки будут пропущены автоматически.",
  "settingsSync.action.skip": "Не сейчас",
  "settingsSync.action.rescan": "Сканировать снова",
  "settingsSync.action.rescanning": "Сканирование...",
  "settingsSync.action.importSelected": "Импортировать выбранное",
  "settingsSync.action.importing": "Импорт...",
  "settingsSync.action.finish": "Начать работу с Quin",
  "settingsSync.agent.quin": "Quin Work Agent",
  "settingsSync.agent.claudeCode": "Claude Code",
  "settingsSync.agent.codexCli": "Codex CLI",
  "settingsSync.agent.openCode": "OpenCode",
  "settingsSync.agent.openClaw": "OpenClaw",
  "settingsSync.agent.augment": "Augment",
  "settingsSync.agent.continue": "Continue",
  "settingsSync.agent.goose": "Goose",
  "settingsSync.agent.qwenCode": "Qwen Code",
  "settingsSync.agent.qode": "Qoder",
  "settingsSync.agent.qodeCn": "Qoder CN",
  "settingsSync.agent.windsurf": "Windsurf",
  "settingsSync.agent.trae": "Trae",
  "settingsSync.agent.traeCn": "Trae CN",
  "settingsSync.agent.kiroCli": "Kiro CLI",
  "settingsSync.agent.roo": "Roo Code",
  "settingsSync.agent.codeBuddy": "CodeBuddy",
  "settingsSync.agent.workbuddy": "WorkBuddy",
  "settingsSync.agent.reasonix": "Reasonix",
  "settingsSync.agent.agents": "Общий .agents",
  "settingsSync.category.providers": "Провайдеры",
  "settingsSync.category.providers.description": "Модели и учётные данные",
  "settingsSync.category.skills": "Навыки",
  "settingsSync.category.skills.description":
    "Копирование локальных рабочих процессов SKILL.md из внешних агентов",
  "settingsSync.category.default.description": "Настройки для импорта.",
  "settingsSync.unit.categoryCount": "Категорий: {count}",
  "settingsSync.unit.itemCount": "Элементов: {count}",
  "settingsSync.selection.selectedCategoryCount": "Выбрано: {count}",
  "settingsSync.selection.reloading": "Обновление настроек для импорта...",
  "settingsSync.selection.selectAll": "Выбрать все",
  "settingsSync.selection.clearAll": "Снять все",
  "settingsSync.status.pending": "Ожидание",
  "settingsSync.status.running": "Импорт",
  "settingsSync.status.success": "Завершено",
  "settingsSync.status.skipped": "Пропущено",
  "settingsSync.status.failed": "Ошибка",
  "settingsSync.importing.title": "Импорт настроек",
  "settingsSync.importing.progressLabel": "Общий прогресс",
  "settingsSync.importing.currentTask": "Сейчас: {agent} / {category}",
  "settingsSync.importing.finalizing": "Подведение итогов импорта...",
  "settingsSync.importing.summary.success": "Завершено: {count}",
  "settingsSync.importing.summary.skipped": "Пропущено: {count}",
  "settingsSync.importing.summary.failed": "Ошибок: {count}",
  "settingsSync.complete.title": "Импорт настроек завершён",
  "settingsSync.complete.summary":
    "Импортировано: {successCount}, пропущено: {skippedCount}, ошибок: {failedCount}.",
  "settingsSync.complete.finished": "Процесс импорта завершён.",
  "settingsSync.discovery.title": "Найдены настройки для импорта",
  "settingsSync.discovery.description":
    "Настройки агентов для импорта больше не сканируются автоматически.",
  "settingsSync.discovery.helper":
    "Импортируются только отсутствующие элементы; текущие настройки Quin не будут перезаписаны.",
  "settingsSync.discovery.agentCount": "Найдено агентов: {count}",
  "settingsSync.discovery.categoryCount": "Найдено категорий: {count}",
  "settingsSync.discovery.error": "Ошибка сканирования: {error}",
  "settingsSync.discovery.continue": "Продолжить",
  "onboarding.entry.brandSubtitle": "Рабочее пространство агента для компаний",
  "onboarding.entry.eyebrow": "Первый запуск",
  "onboarding.entry.title": "Выберите способ работы",
  "onboarding.entry.description":
    "Личный режим работает полностью на этом устройстве. Корпоративный подключается к сервису компании и следует политике администратора.",
  "onboarding.entry.personal": "Личное использование",
  "onboarding.entry.personalDescription":
    "Корпоративная учётная запись не нужна. Рабочие пространства, сеансы и настройки моделей хранятся на этом устройстве.",
  "onboarding.entry.enterprise": "Корпоративное использование",
  "onboarding.entry.enterpriseDescription":
    "Подключение к сервису компании: аккаунты, база знаний, навыки и командная работа.",
  "onboarding.entry.enterpriseFormDescription":
    "Укажите адрес сервиса и данные учётной записи, выданные компанией, чтобы подключиться к Quin Work вашей организации.",
  "onboarding.entry.back": "Назад",
  "onboarding.entry.enterpriseTitle": "Подключение к компании",
  "onboarding.entry.baseUrl": "Адрес компании",
  "onboarding.entry.baseUrlPlaceholder": "https://team.example.com",
  "onboarding.entry.username": "Учётная запись",
  "onboarding.entry.usernamePlaceholder": "Эл. почта или имя пользователя",
  "onboarding.entry.password": "Пароль",
  "onboarding.entry.passwordPlaceholder":
    "Введите пароль корпоративной учётной записи",
  "onboarding.entry.showPassword": "Показать пароль",
  "onboarding.entry.hidePassword": "Скрыть пароль",
  "onboarding.entry.login": "Войти в рабочее пространство",
  "onboarding.entry.loggingIn": "Подключение к компании…",
  "onboarding.entry.required":
    "Укажите адрес компании, учётную запись и пароль.",
  "onboarding.entry.invalidUrl":
    "Неверный адрес компании. Укажите адрес с http:// или https://.",
  "onboarding.entry.invalidCredentials": "Неверная учётная запись или пароль.",
  "onboarding.entry.rateLimited": "Слишком много попыток. Повторите позже.",
  "onboarding.entry.unreachable":
    "Не удалось подключиться к сервису компании. Проверьте адрес и сеть.",
  "onboarding.entry.privacyHint":
    "В личном режиме файлы и сеансы хранятся на этом устройстве; сетевые запросы выполняются только при явном использовании облачных функций.",
  "onboarding.entry.credentialHint":
    "Данные входа используются только для текущего корпоративного экземпляра, пароль не сохраняется на этом устройстве.",
  "onboarding.dialog.title": "Добро пожаловать в Quin Work",
  "onboarding.dialog.description": "Выберите, как начать первый сеанс.",
  "onboarding.wizard.label": "Мастер миграции",
  "onboarding.welcome.eyebrow": "Первоначальная настройка",
  "onboarding.welcome.title": "Добро пожаловать в Quin Work",
  "onboarding.welcome.start": "Начать работу с Quin Work",
  "onboarding.welcome.migrate": "Руководство по миграции",
  "onboarding.welcome.helper":
    "Импортируйте настройки существующих инструментов сейчас или пропустите и продолжите позже из настроек.",
  "onboarding.step.session": "Сеансы",
  "onboarding.step.skillsImport": "Навыки",
  "onboarding.step.mcpImport": "MCP-серверы",
  "onboarding.step.pluginsImport": "Плагины",
  "onboarding.step.legacyImport": "Импорт старых данных",
  "onboarding.step.commandsImport": "Команды",
  "onboarding.step.agentsFile": "AGENTS.md",
  "onboarding.step.agentSettings": "Настройки агентов",
  "onboarding.step.migration": "Миграция",
  "onboarding.stepDescription.session":
    "Просмотрите найденное и выберите сеансы и рабочие пространства для миграции.",
  "onboarding.stepDescription.skillsImport":
    "Импортируйте выбранные навыки из внешних агентов перед финальной миграцией.",
  "onboarding.stepDescription.mcpImport":
    "Импортируйте выбранные определения MCP-серверов из конфигураций внешних агентов.",
  "onboarding.stepDescription.pluginsImport":
    "Импортируйте выбранные плагины из внешних агентов перед финальной миграцией.",
  "onboarding.stepDescription.legacyImport":
    "Перед финальной миграцией скопируйте за один проход сеансы, индекс задач, skill, workflow и воспоминания из старого каталога данных.",
  "onboarding.stepDescription.commandsImport":
    "Импортируйте выбранные команды из внешних агентов перед финальной миграцией.",
  "onboarding.stepDescription.agentSettings":
    "Выберите, провайдеров каких агентов перенести.",
  "onboarding.stepDescription.migration":
    "Запустите миграцию и подождите, пока Quin импортирует выбранное.",
  "onboarding.sessions.empty":
    "Рабочих пространств пока нет. Просканируйте локальную историю, затем выберите рабочие пространства для миграции.",
  "onboarding.sessions.count": "Сеансов: {count}",
  "onboarding.sessions.unlimited": "Без ограничений",
  "onboarding.sessions.chooseWorkspace": "Выбрать рабочее пространство",
  "onboarding.agentSettings.empty":
    "Сейчас импортировать нечего. Просканируйте снова или продолжите без миграции.",
  "onboarding.agentSettings.providersToggleAllAria":
    "Выбрать или снять провайдеров для всех агентов",
  "onboarding.agentSettings.categoryToggleAllAria":
    "Выбрать или снять «{category}» для всех агентов",
  "onboarding.agentsFile.copyTitle": "Скопировать CLAUDE.md в AGENTS.md",
  "onboarding.agentsFile.sourceLabel": "Источник",
  "onboarding.agentsFile.targetLabel": "Назначение",
  "onboarding.agentsFile.loading": "Проверка...",
  "onboarding.agentsFile.missingSource":
    "Не найден ~/.claude/CLAUDE.md, поэтому пользовательскую память Claude перенести нельзя.",
  "onboarding.agentsFile.error":
    "Не удалось проверить статус миграции AGENTS.md: {error}",
  "onboarding.agentsFile.confirmTitle": "Перезаписать AGENTS.md по умолчанию?",
  "onboarding.agentsFile.confirmDescription":
    "Quin скопирует {source} в {target}.\nЕсли целевой файл уже существует, конфигурация AGENTS по умолчанию в Quin будет перезаписана.",
  "onboarding.agentsFile.confirmAction": "Перезаписать и перенести",
  "onboarding.finish.summary.label.imported": "Импортировано",
  "onboarding.finish.summary.label.skipped": "Пропущено",
  "onboarding.finish.summary.label.failed": "Ошибка",
  "onboarding.footer.helper":
    "Можно пропустить в любой момент и продолжить миграцию позже в настройках.",
  "onboarding.footer.selection": "Выбрано элементов: {count}",
  "onboarding.footer.workspaceSelection":
    "Выбрано рабочих пространств: {count}",
  "onboarding.action.continue": "Продолжить",
  "onboarding.action.beginMigration": "Начать миграцию",
  "onboarding.migration.progress": "Миграция... {progress}%",
  "onboarding.migration.ready": "Подготовка плана миграции...",
  "onboarding.migration.confirmCloseTitle": "Миграция ещё выполняется",
  "onboarding.migration.confirmCloseDescription":
    "Миграция истории ещё идёт. Если закрыть сейчас, текущий импорт будет прерван. Всё равно закрыть?",
  "onboarding.migration.confirmCloseConfirm": "Всё равно закрыть",
  "onboarding.finish.done": "Миграция завершена",
  "onboarding.finish.ready":
    "Прежде чем продолжить, просмотрите, что было импортировано.",
  "onboarding.finish.currentWorkspace": "Миграция сеансов из {workspace}",
  "onboarding.finish.currentAgentsFile": "Миграция AGENTS.md",
  "onboarding.finish.currentSettings": "Импорт настроек агентов",
  "onboarding.finish.summary.sessions": "Миграция сеансов",
  "onboarding.finish.summary.sessions.detail":
    "Импортировано: {imported}, пропущено: {skipped}, ошибок: {failed}.",
  "onboarding.finish.summary.settings": "Импорт настроек",
  "onboarding.finish.summary.agentsFile": "AGENTS.md",
  "onboarding.finish.summary.settings.detail":
    "Импортировано: {imported}, пропущено: {skipped}, ошибок: {failed}.",
  "tokenDebug.open": "Открыть отладку токенов",
  "tokenDebug.column.tps": "TPS (токенов/с)",
  "tokenDebug.tpsDescription":
    "Токены вывода ÷ секунды от первого токена вывода до завершения запроса",
  "developerTools.loadError":
    "Не удалось прочитать данные отладки. Повторяем попытку; предыдущие записи могут быть устаревшими.",
  "tokenDebug.title": "Отладка токенов",
  "tokenDebug.summary.requests": "Основные запросы",
  "tokenDebug.summary.average": "Среднее попадание",
  "tokenDebug.summary.input": "Всего ввода",
  "tokenDebug.summary.cacheRead": "Всего чтений из кэша",
  "tokenDebug.column.round": "Раунд",
  "tokenDebug.column.input": "Ввод",
  "tokenDebug.column.output": "Вывод",
  "tokenDebug.column.total": "Всего",
  "tokenDebug.column.reasoning": "Рассуждение",
  "tokenDebug.column.cacheRead": "Чтение кэша",
  "tokenDebug.column.cacheWrite": "Запись кэша",
  "tokenDebug.column.hitRate": "Доля попаданий",
  "tokenDebug.empty": "Записей о токенах основного сеанса пока нет",
  "developerTools.title": "Инструменты разработчика",
  "developerTools.tokenSection": "Отладка токенов",
  "developerTools.networkSection": "Состояние сети",
  "developerTools.network.empty":
    "Записей о сетевом состоянии моделей пока нет",
  "developerTools.network.model": "Модель",
  "developerTools.network.provider": "Провайдер",
  "developerTools.network.attempt": "Попытка",
  "developerTools.network.http": "HTTP",
  "developerTools.network.duration": "Длительность",
  "developerTools.network.retryDelay": "Задержка повтора",
  "developerTools.network.requestHeaders": "Заголовки запроса ({count})",
  "developerTools.network.responseHeaders": "Заголовки ответа ({count})",
  "developerTools.network.noHeaders": "Заголовки не записаны",
  "developerTools.network.status.started": "Запрос начат",
  "developerTools.network.status.completed": "Запрос выполнен",
  "developerTools.network.status.failed": "Ошибка запроса",
  "developerTools.network.status.retry": "Повтор запланирован",
  "developerTools.network.status.stalled": "Поток завис",
  "taskList.workflowRun.holeWaiting": "{name} · ожидание",
  "automations.pageTab.ariaLabel": "Страница автоматизаций",
  "automations.pageTab.automation": "Автоматизации",
  "automations.pageTab.workflow": "Рабочие процессы",
  "workflows.hub.description":
    "Рабочие процессы, сохранённые в открытых проектах. Заполните аргументы и запустите их снова.",
  "workflows.hub.sectionTitle": "Сохранённые рабочие процессы",
  "workflows.hub.refresh": "Обновить",
  "workflows.hub.openSettings": "Настройки рабочих процессов",
  "workflows.hub.createViaChat": "Создать в чате",
  "workflows.hub.group.current": "Текущий",
  "workflows.hub.global.title": "Глобальные",
  "workflows.hub.global.hint": "Видны из всех проектов",
  "workflows.hub.global.empty":
    "Глобальных рабочих процессов пока нет. Подходят для процессов, не привязанных к конкретному проекту, например для глубокого исследования.",
  "workflows.hub.global.unsupported":
    "Текущий агент не поддерживает глобальные рабочие процессы.",
  "workflows.hub.global.noLocalRuntime":
    "Не удалось связаться с локальным агентом; глобальные рабочие процессы недоступны.",
  "workflows.hub.empty.title":
    "В открытых проектах пока нет сохранённых рабочих процессов",
  "workflows.hub.empty.hint":
    "Разработайте рабочий процесс вместе с Quin в чате, а когда он заработает, попросите сохранить его в проект. Неоткрытые проекты здесь не отображаются.",
  "workflows.hub.noWorkspace":
    "Откройте рабочее пространство, чтобы увидеть его рабочие процессы.",
  "workflows.hub.loadError": "Не удалось прочитать рабочие процессы: {error}",
  "workflows.hub.invalid": "Не удалось прочитать файлов: {count}",
  "workflows.hub.invalidOne": "Не удалось прочитать файлов: {count}",
  "workflows.hub.card.run": "Запустить",
  "workflows.hub.card.menu": "Другие действия",
  "workflows.hub.card.open": "Подробнее",
  "workflows.hub.card.revise": "Доработать в чате",
  "workflows.hub.card.copyPath": "Копировать путь",
  "workflows.hub.card.promoteToGlobal": "Сделать глобальным",
  "workflows.hub.card.moveToProject": "Переместить в проект…",
  "workflows.hub.card.delete": "Удалить рабочий процесс",
  "workflows.hub.card.argsMore": "+{count}",
  "workflows.hub.lastRun.never": "Ещё не запускался",
  "workflows.hub.lastRun.completed": "Завершён",
  "workflows.hub.lastRun.errored": "Ошибка",
  "workflows.hub.lastRun.running": "Выполняется",
  "workflows.hub.lastRun.stopped": "Остановлен",
  "workflows.hub.copied": "Путь скопирован",
  "workflows.hub.delete.title": "Удалить рабочий процесс «{name}»?",
  "workflows.hub.delete.description":
    "{path} будет удалён из проекта. Существующие записи о запусках сохранятся.",
  "workflows.hub.delete.confirm": "Удалить",
  "workflows.hub.deleted": "Рабочий процесс «{name}» удалён",
  "workflows.hub.deleteFailed": "Не удалось удалить: {reason}",
  "workflows.hub.promote.failed": "Не удалось сделать глобальным: {reason}",
  "workflows.hub.move.toast.project": "Перемещено в {project}",
  "workflows.hub.move.targetExists":
    "Там уже есть рабочий процесс с таким именем",
  "workflows.hub.move.failed": "Не удалось переместить: {reason}",
  "workflows.hub.moveDialog.title": "Переместить в проект",
  "workflows.hub.moveDialog.noLocalProject":
    "Откройте локальный проект, чтобы переместить этот рабочий процесс",
  "workflows.hub.moveDialog.submit": "Переместить",
  "workflows.hub.launch.title": "Запуск {name}",
  "workflows.hub.launch.target": "Где запустить",
  "workflows.hub.launch.noLocalProject":
    "Откройте локальный проект, чтобы запустить этот рабочий процесс",
  "workflows.hub.launch.required": "Обязательно",
  "workflows.hub.launch.scope.project": "Проект",
  "workflows.hub.launch.scope.global": "Глобально",
  "workflows.hub.launch.note": "Запустится сразу в новом сеансе в {project}",
  "workflows.hub.launch.cancel": "Отмена",
  "workflows.hub.launch.submit": "Запустить",
  "workflows.hub.launch.error.required": "Обязательно",
  "workflows.hub.launch.error.invalid_number": "Должно быть числом",
  "workflows.hub.launch.error.invalid_json": "Недопустимый JSON",
  "workflows.hub.launch.error.invalid_name":
    "Недопустимое имя рабочего процесса",
  "workflows.hub.launch.error.not_found": "Рабочий процесс не найден",
  "workflows.hub.launch.error.invalid_args": "Некоторые аргументы недопустимы",
  "workflows.hub.launch.error.compile_failed":
    "Скрипт рабочего процесса не скомпилировался",
  "workflows.hub.launch.error.session_busy": "Сеанс занят; повторите попытку",
  "workflows.hub.launch.error.start_failed":
    "Не удалось запустить рабочий процесс",
  "workflows.hub.launch.error.unsupported":
    "Текущий агент не поддерживает прямой запуск рабочих процессов",
  "workflows.hub.launch.error.generic": "Не удалось запустить рабочий процесс",
  "workflows.hub.detail.tab.definition": "Определение",
  "workflows.hub.detail.tab.history": "История запусков",
  "workflows.hub.detail.projectColumn": "Проект",
  "workflows.hub.detail.copyPath": "Копировать путь",
  "workflows.hub.detail.run": "Запустить",
  "workflows.hub.detail.basics": "Основное",
  "workflows.hub.detail.description": "Описание",
  "workflows.hub.detail.whenToUse": "Когда использовать",
  "workflows.hub.detail.whenToUse.help":
    "Подсказка для Quin: в каких случаях подходит этот рабочий процесс.",
  "workflows.hub.detail.args": "Аргументы",
  "workflows.hub.detail.args.name": "Имя",
  "workflows.hub.detail.args.type": "Тип",
  "workflows.hub.detail.args.required": "Обязательный",
  "workflows.hub.detail.args.default": "По умолчанию",
  "workflows.hub.detail.args.description": "Описание",
  "workflows.hub.detail.args.add": "Добавить аргумент",
  "workflows.hub.detail.args.remove": "Удалить аргумент",
  "workflows.hub.detail.args.error.empty_name": "У аргумента должно быть имя",
  "workflows.hub.detail.args.error.duplicate_name":
    "Повторяющееся имя аргумента",
  "workflows.hub.detail.args.error.invalid_default":
    "Значение по умолчанию не соответствует типу",
  "workflows.hub.detail.meta.note":
    "Меняются только метаданные в начале файла; тело скрипта остаётся без изменений.",
  "workflows.hub.detail.meta.discard": "Отменить изменения",
  "workflows.hub.detail.meta.save": "Сохранить метаданные",
  "workflows.hub.detail.meta.saved": "Метаданные сохранены",
  "workflows.hub.detail.meta.saveFailed": "Не удалось сохранить: {reason}",
  "workflows.hub.detail.meta.descriptionRequired": "Описание обязательно",
  "workflows.hub.detail.script": "Скрипт",
  "workflows.hub.detail.script.note":
    "Скрипт только для чтения. Чтобы изменить его, доработайте его с Quin в чате и сохраните новую версию.",
  "workflows.hub.detail.script.copy": "Копировать скрипт",
  "workflows.hub.detail.loadError":
    "Не удалось прочитать этот рабочий процесс: {reason}",
  "workflows.hub.detail.notFound":
    "Этого рабочего процесса больше нет в проекте.",
  "workflows.hub.history.empty": "Запусков пока нет.",
  "workflows.hub.history.open": "Открыть запуск",
  "workflows.hub.history.note":
    "Записи о запусках берутся из журнала рабочих процессов проекта и сохраняются после перезапуска. «Открыть запуск» возвращает в чат, из которого он был запущен, и открывает подробности.",
  "workflows.hub.history.tokens": "Токенов: {tokens}",
  "workflows.hub.artifacts.latest": "Последние артефакты",
  "workflows.hub.reason.invalid_name": "Недопустимое имя",
  "workflows.hub.reason.not_found": "Файл не найден",
  "workflows.hub.reason.parse_error":
    "Не удалось разобрать метаданные в начале файла",
  "workflows.hub.reason.read_error": "Не удалось прочитать файл",
  "workflows.hub.time.duration.seconds": "{seconds} с",
  "workflows.hub.time.duration.minutes": "{minutes} мин {seconds} с",
  "markdownImage.previous": "Предыдущее изображение",
  "markdownImage.next": "Следующее изображение",
  "markdownImage.zoomIn": "Увеличить",
  "markdownImage.zoomOut": "Уменьшить",
  "markdownImage.download": "Скачать изображение",
  "markdownImage.downloadFailed": "Не удалось скачать изображение",
  "markdownImage.downloadStarted": "Скачивание изображения начато",
  "markdownImage.downloadSucceeded": "Изображение сохранено в {path}",
  "imageEditor.noComposer": "Нет поля ввода чата для этого изображения",
  "imageEditor.addedToChat": "Добавлено. Его можно убрать перед отправкой.",
  "imageEditor.saveFailed":
    "Не удалось сохранить изображение. Повторите попытку.",
  "imageEditor.textValue": "Текст аннотации",
  "imageEditor.applyText": "Добавить текст",
  "imageEditor.unsavedTitle": "Рисунок не добавлен",
  "imageEditor.unsavedDescription": "Добавить изменённое изображение в чат?",
  "imageEditor.keepEditing": "Продолжить редактирование",
  "imageEditor.discard": "Отменить изменения",
  "imageEditor.tools": "Инструменты редактирования изображения",
  "imageEditor.color": "Цвет аннотации",
  "imageEditor.undo": "Отменить",
  "imageEditor.redo": "Повторить",
  "preview.image.resetZoom": "Сбросить масштаб",
  "preview.image.annotate": "Рисовать",
  "preview.image.copy": "Копировать изображение",
  "preview.image.actions": "Действия с изображением",
  "preview.image.added": "Добавлено в чат",
  "preview.image.addFailed":
    "Не удалось добавить изображение. Сначала откройте в этом рабочем пространстве чат, доступный для редактирования.",
  "preview.image.copied": "Изображение скопировано",
  "preview.image.copyFailed":
    "Не удалось скопировать изображение. Проверьте доступ к буферу обмена и повторите попытку.",
  "mode.default": "По умолчанию",
  "mode.plan": "Планирование",
  "mode.acceptEdits": "Принимать правки",
  "mode.label.glm.default": "По умолчанию",
  "mode.label.glm.build": "С подтверждением",
  "mode.label.glm.edit": "Править автоматически",
  "mode.label.glm.plan": "Режим планирования",
  "mode.label.glm.guarded": "Автономный режим",
  "mode.description.glm.guarded": "Спрашивать при риске",
  "mode.yoloConfirmation.title": "Включить полный доступ?",
  "mode.yoloConfirmation.description":
    "Задачи смогут выполнять следующие действия, не запрашивая каждый раз вашего одобрения.",
  "mode.yoloConfirmation.files": "Файлы и папки",
  "mode.yoloConfirmation.files.description":
    "Читать, создавать, изменять и удалять доступные файлы.",
  "mode.yoloConfirmation.commands": "Команды терминала",
  "mode.yoloConfirmation.commands.description":
    "Выполнять команды, устанавливать ПО или менять системные настройки.",
  "mode.yoloConfirmation.network": "Сеть и приложения",
  "mode.yoloConfirmation.network.description":
    "Обращаться к сети, отправлять данные и использовать подключённые приложения.",
  "mode.yoloConfirmation.risk":
    "Эти действия могут привести к потере или раскрытию данных. Включайте только для задач, которым доверяете. Переключиться на другой режим разрешений можно в любой момент.",
  "mode.yoloConfirmation.acknowledgement":
    "Я понимаю риски и беру на себя ответственность за безопасность своих данных.",
  "mode.yoloConfirmation.confirm": "Подтвердить",
  "mode.label.glm.yolo": "Полный доступ",
  "mode.description.glm.default": "Стандартные подтверждения.",
  "mode.description.glm.build": "Спрашивать перед изменением файлов.",
  "mode.description.glm.edit": "Править файлы автоматически.",
  "mode.description.glm.plan": "Планировать перед правками.",
  "mode.description.glm.yolo": "Работать с меньшим числом подтверждений.",
  "todo.panel.title": "Список дел",
  "todo.panel.currentTask": "Текущая задача",
  "todo.panel.completed": "Все пункты выполнены",
  "todo.panel.toggle": "Показать/скрыть список дел",
  "planTool.panel.badge": "Панель плана",
  "planTool.panel.planTab": "План",
  "planTool.panel.rawTab": "Исходник",
  "planTool.panel.currentMode": "Режим {mode}",
  "planTool.panel.modeActions": "Сменить режим",
  "planTool.panel.modeSwitchFailed": "Не удалось сменить режим: {message}",
  "planTool.panel.empty": "Структурированных шагов пока нет.",
  "planTool.panel.expand": "Развернуть план",
  "planTool.panel.collapse": "Свернуть план",
  "planTool.panel.copy": "Копировать план",
  "planTool.panel.copied": "План скопирован",
  "planTool.panel.open": "Открыть план на боковой панели",
  "planTool.panel.viewFull": "Показать план полностью",
  "planTool.panel.syncing": "Синхронизация плана…",
  "planTool.guidance.enterMode": "Включён режим планирования",
  "quin.unavailable": "AI agent недоступен",
  "quin.initFailed": "Не удалось запустить AI agent",
  "quin.error.TASK_OWNED_BY_OTHER_HOST":
    "Эта задача уже выполняется в другом подключённом представлении.",
  "quin.error.STALE_TASK_OWNER_COMMAND":
    "Это действие относится к более раннему запуску и было проигнорировано.",
  "quin.error.NO_ACTIVE_TASK_OWNER":
    "Для этого действия нет активного владельца задачи.",
  "quin.error.OWNER_COMMAND_FAILED":
    "Владелец задачи не смог выполнить это действие.",
  "quin.error.MEDIA_BUDGET_CURRENT_ATTACHMENT_TOO_LARGE":
    "Текущие вложения слишком велики для одного запроса. Удалите или сожмите вложения и повторите попытку.",
  "quin.error.MEDIA_BUDGET_CURRENT_IMAGE_TOO_LARGE":
    "Текущие вложения-изображения слишком велики. Удалите или сожмите изображения и повторите попытку.",
  "quin.error.MEDIA_BUDGET_CURRENT_VIDEO_TOO_LARGE":
    "Текущие вложения-видео слишком велики. Удалите или сожмите видео и повторите попытку.",
  "quin.error.QUIN_RUNTIME_MODEL_UNAVAILABLE":
    "Текущая модель больше недоступна. Выберите доступную модель из текущего списка моделей, чтобы продолжить.",
  "quin.error.QUIN_BIGMODEL_TEAM_PLAN_MEMBER_REQUIRED":
    "Текущая модель недоступна. Проверьте, добавлена ли текущая учётная запись в список участников проекта.",
  "quin.error.CLAUDE_UNKNOWN_COMMAND":
    "Claude Code не распознаёт {command}. Проверьте название команды или переключитесь на agent/skill, который её поддерживает, и повторите попытку.",
  "quin.error.CLAUDE_UNKNOWN_COMMAND_WITH_ARGS":
    "Claude Code не распознаёт {command} (аргументы: {args}). Проверьте название команды или переключитесь на agent/skill, который её поддерживает, и повторите попытку.",
  "quin.error.providerBusiness.1006":
    "Срок действия сеанса входа истёк. Войдите снова.",
  "quin.error.providerBusiness.1005":
    "Суточная квота бесплатного плана исчерпана. Обновите план, чтобы продолжить сейчас, или дождитесь сброса квоты.",
  "quin.error.providerBusiness.3006":
    "Текущая модель не входит в этот план. Переключитесь на разрешённую модель и повторите попытку.",
  "quin.error.providerBusiness.3002":
    "Слишком много запросов. Повторите попытку позже.",
  "quin.error.providerBusiness.3001":
    "Параметры запроса недопустимы. Проверьте введённые данные и повторите попытку.",
  "quin.error.providerBusiness.3008":
    "Система занята. Переключите модель, улучшите учётную запись или повторите попытку позже.",
  "quin.error.providerBusiness.3009":
    "Система занята. Переключите модель, улучшите учётную запись или повторите попытку позже.",
  "quin.error.providerBusiness.3010":
    "Система занята. Переключите модель, улучшите учётную запись или повторите попытку позже.",
  "quin.error.providerBusiness.3102":
    "Этот запуск превысил максимальное время одного запуска. Создайте новую задачу в непиковые часы, чтобы продолжить.",
  "quin.error.providerBusiness.2007":
    "Вышестоящая служба временно недоступна. Повторите попытку позже.",
  "quin.error.providerBusiness.429":
    "Слишком много запросов. Повторите попытку позже.",
  "debugInfo.taskId": "ID задачи",
  "debugInfo.traceId": "Trace ID",
  "debugInfo.sessionId": "ID сеанса",
  "debugInfo.provider": "Провайдер",
  "debugInfo.copied": "Скопировано",
  "resourceManager.title": "Диспетчер ресурсов",
  "resourceManager.loading": "Чтение использования ресурсов...",
  "resourceManager.unavailable": "Мост диспетчера ресурсов недоступен",
  "resourceManager.processCount": "Процессов: {count}",
  "resourceManager.cpu": "CPU",
  "resourceManager.memory": "Память",
  "resourceManager.network": "Сеть",
  "resourceManager.network.description":
    "Записывает запросы локального приложения, пока открыто это окно. Хранятся последние 1000.",
  "resourceManager.network.filter": "Фильтр по URL, процессу, PID или методу",
  "resourceManager.network.clear": "Очистить",
  "resourceManager.network.unavailable": "Сетевые запросы недоступны",
  "resourceManager.network.count":
    "Запросов: {count} · вытеснено или отброшено: {dropped}",
  "resourceManager.network.previous": "Назад",
  "resourceManager.network.next": "Далее",
  "resourceManager.network.time": "Время",
  "resourceManager.network.process": "Процесс / PID",
  "resourceManager.network.method": "Метод",
  "resourceManager.network.empty": "Ожидание новых сетевых запросов…",
  "resourceManager.network.noMatches": "Нет подходящих запросов",
  "resourceManager.storage": "Хранилище",
  "resourceManager.appUsage": "Quin",
  "resourceManager.systemUsage": "Система",
  "resourceManager.category.base": "Базовые службы",
  "resourceManager.category.task": "Процессы задач",
  "resourceManager.category.builtinPlugin": "Встроенные плагины",
  "resourceManager.category.communityPlugin": "Плагины сообщества",
  "resourceManager.empty": "Нет процессов",
  "resourceManager.sampling": "Сбор метрик",
  "resourceManager.column.process": "Процесс",
  "resourceManager.column.pid": "PID",
  "feedback.center.title": "Обратная связь",
  "feedback.center.description":
    "Опишите проблему и отслеживайте прогресс после отправки.",
  "feedback.center.submitTitle": "Отправить отзыв",
  "feedback.center.ticketsTitle": "Мои отзывы",
  "feedback.center.backToSubmit": "Назад к отправке отзыва",
  "feedback.center.submitTab": "Отправить",
  "feedback.center.ticketsTab": "Мои отзывы",
  "feedback.background.title": "Отправка отзыва",
  "feedback.background.open": "Открыть сведения об отправке отзыва",
  "feedback.background.openDetail": "Открыть подробности",
  "feedback.background.defaultDetail":
    "Отправка отзыва продолжается и прервётся, если закрыть приложение",
  "feedback.background.expand": "Развернуть статус отправки отзыва",
  "feedback.background.collapse": "Свернуть статус отправки отзыва",
  "feedback.background.dismiss": "Скрыть статус отправки отзыва",
  "feedback.background.pauseLogs": "Приостановить логи",
  "feedback.module.pluginMcp": "Плагин / MCP",
  "feedback.module.agentTaskFailed": "Ошибка задачи агента",
  "feedback.module.modelConfigApiKey": "Конфигурация модели / API Key",
  "feedback.module.modelCallError": "Ошибка вызова модели",
  "feedback.module.permissionConfigSave": "Сохранение разрешений / настроек",
  "feedback.module.sshConnectionFailed": "Ошибка подключения SSH",
  "feedback.module.wslConnectionFailed": "Ошибка подключения WSL",
  "feedback.module.uiLayoutInteraction": "Интерфейс / взаимодействие",
  "feedback.module.modelSlowQuota": "Медленный ответ модели / квота",
  "feedback.module.crashInternalError": "Сбой / внутренняя ошибка",
  "feedback.module.docsUsage": "Документация / вопрос по использованию",
  "feedback.module.other": "Другое",
  "feedback.status.pendingReview": "Отправлено",
  "feedback.status.needInfo": "Нужны подробности",
  "feedback.status.accepted": "Принято",
  "feedback.status.closedByReply": "Закрыто после ответа",
  "feedback.status.completed": "Завершено",
  "feedback.status.rejected": "Отклонено",
  "feedback.status.inDevelopment": "В разработке",
  "feedback.status.resolved": "Решено",
  "feedback.status.released": "Выпущено",
  "feedback.statusHint.pendingReview":
    "Мы получили отзыв и скоро его обработаем.",
  "feedback.statusHint.needInfo":
    "Нам нужно немного больше информации. Посмотрите ответ команды ниже.",
  "feedback.statusHint.accepted":
    "Ваш отзыв принят. Мы запланируем исправление или улучшение.",
  "feedback.statusHint.closedByReply":
    "Команда продукта ответила и закрыла этот отзыв. Если проблема осталась, отправьте новый.",
  "feedback.statusHint.archived":
    "Команда продукта ответила и закрыла этот отзыв. Если проблема осталась, отправьте новый.",
  "feedback.statusHint.rejected":
    "Этот отзыв пока не запланирован. Пояснение — ниже.",
  "feedback.statusHint.inDevelopment":
    "Мы работаем над этим. Обновления появятся ниже.",
  "feedback.statusHint.resolved": "Проблема исправлена и ожидает выпуска.",
  "feedback.statusHint.released":
    "Исправление или улучшение уже выпущено. Спасибо за отзыв.",
  "feedback.time.justNow": "только что",
  "feedback.time.minutesAgo": "{count} мин назад",
  "feedback.time.hoursAgo": "{count} ч назад",
  "feedback.time.daysAgo": "{count} дн. назад",
  "feedback.time.submittedAt": "Отправлено {time}",
  "feedback.title.fallback": "Отзыв пользователя",
  "feedback.submit.notReported": "Не указано",
  "feedback.tickets.newFeedback": "Новый отзыв",
  "feedback.tickets.backToList": "Назад к списку",
  "feedback.tickets.empty.title": "Отзывов пока нет",
  "feedback.tickets.empty.description":
    "Напишите, как только столкнётесь с проблемой. Прогресс будет отображаться здесь.",
  "feedback.tickets.empty.action": "Отправить отзыв",
  "feedback.tickets.placeholder.title":
    "Выберите отзыв, чтобы увидеть подробности",
  "feedback.tickets.placeholder.description":
    "Здесь появятся ответы нашей команды. В подробностях также можно добавить шаги воспроизведения, скриншоты или логи.",
  "feedback.tickets.group.last24h": "Последние 24 часа",
  "feedback.tickets.group.last7d": "Последние 7 дней",
  "feedback.tickets.group.earlier": "Ранее",
  "feedback.tickets.column.status": "Статус",
  "feedback.tickets.column.description": "Описание проблемы",
  "feedback.tickets.column.id": "ID",
  "feedback.tickets.issuePrefix": "Проблема #",
  "feedback.detail.noActivity": "Активности пока нет",
  "feedback.detail.issueCopy": "Копировать ID проблемы",
  "feedback.detail.issueCopied": "ID проблемы скопирован",
  "feedback.detail.issueCopyFailed": "Не удалось скопировать ID проблемы",
  "feedback.detail.viewFullProcess": "Весь процесс",
  "feedback.detail.yourDescription": "Ваше описание",
  "feedback.process.backToDetail": "Назад к подробностям",
  "feedback.process.title": "Процесс",
  "feedback.process.currentLatest": "Последнее:",
  "feedback.progress.title": "Прогресс",
  "feedback.progress.currentHandler": "Сейчас обрабатывает:",
  "feedback.progress.assignee.dev": "Разработчик",
  "feedback.progress.assignee.unassigned": "Не назначено",
  "feedback.progress.stage.submitted": "Отправлено",
  "feedback.progress.stage.reviewing": "Рассмотрение",
  "feedback.progress.stage.inProgress": "В работе",
  "feedback.progress.stage.done": "Готово",
  "feedback.progress.stage.closed": "Закрыто",
  "feedback.timeline.stepCount": "Шагов: {count}",
  "feedback.timeline.latestUpdate": "Обновлено {time}",
  "feedback.timeline.syncWhenUpdated": "Обновления будут появляться здесь",
  "feedback.timeline.officialReply": "Ответ команды",
  "feedback.timeline.yourSupplement": "Вы добавили информацию",
  "feedback.timeline.empty":
    "Активности пока нет. Мы сообщим здесь, когда появится прогресс.",
  "feedback.timeline.duration": "Заняло {time}",
  "feedback.timeline.assignedToDev": "Передано в разработку",
  "feedback.timeline.event.submitted": "Отзыв отправлен",
  "feedback.timeline.event.progressUpdated": "Прогресс обновлён",
  "feedback.timeline.event.conclusion": "Добавлено заключение",
  "feedback.timeline.event.fullLogUploaded":
    "Полные логи загружены; отзыв отправлен",
  "feedback.timeline.event.statusChanged": "Статус изменён на «{status}»",
  "feedback.timeline.event.agentSubmitted":
    "{name} отправил(а) отзыв через агента",
  "feedback.timeline.event.progressUpdatedWithStatus":
    "Прогресс обновлён (статус: {status}): {message}",
  "feedback.timeline.event.progressUpdatedWithMessage":
    "Прогресс обновлён: {message}",
  "feedback.timeline.event.markedStatus": "Отмечено как «{status}»: {message}",
  "feedback.actor.user": "Пользователь",
  "feedback.actor.productManager": "Менеджер продукта",
  "feedback.actor.dev": "Разработчик",
  "feedback.duration.instant": "Мгновенно",
  "feedback.duration.lessThanMinute": "Меньше 1 мин",
  "feedback.duration.minutes": "{count} мин",
  "feedback.duration.hours": "{count} ч",
  "feedback.duration.days": "{count} дн.",
  "feedback.supplement.title": "Дополнительная информация",
  "feedback.supplement.description":
    "Добавьте сюда шаги воспроизведения, пояснения к скриншотам, фрагменты логов или другие подсказки.",
  "feedback.supplement.continueTitle": "Добавить информацию",
  "feedback.supplement.continueDescription":
    "Во время просмотра процесса можно добавить шаги воспроизведения, пояснения к скриншотам, фрагменты логов или новые подсказки.",
  "feedback.supplement.attachmentLimit": "Максимум вложений: {count}",
  "feedback.supplement.attachmentTooLarge":
    "{name} больше 100 МБ и пока не может быть загружен.",
  "feedback.supplement.attachment": "Вложение",
  "feedback.supplement.uploadedAttachments": "Вложения: {names}",
  "feedback.supplement.addAttachment": "Добавить вложение",
  "feedback.supplement.placeholder":
    "Добавьте подробности, вставьте скриншот или добавьте локальный файл...",
  "feedback.supplement.removeAttachment": "Удалить {name}",
  "feedback.supplement.attachmentHint":
    "Поддерживаются вставленные скриншоты и локальные файлы. Каждое вложение — до 100 МБ.",
  "feedback.supplement.sending": "Отправка",
  "feedback.supplement.send": "Отправить дополнение",
  "feedback.type.bug.label": "Ошибка",
  "feedback.type.bug.description": "Ошибки, сбои или неожиданное поведение",
  "feedback.type.usage.label": "Помощь с использованием",
  "feedback.type.usage.description": "Непонятные шаги или настройки",
  "feedback.type.feature.label": "Предложение",
  "feedback.type.feature.description": "Новые возможности или улучшение UX",
  "feedback.type.performance.label": "Низкая производительность",
  "feedback.type.performance.description":
    "Подвисания, медленный отклик или проблемы с ресурсами",
  "feedback.severity.P1-高.label": "Невозможно пользоваться",
  "feedback.severity.P2-中.label": "Мешает работе",
  "feedback.severity.P3-低.label": "Мелкая проблема/предложение",
  "feedback.submit.bug.sectionTitle": "Что произошло?",
  "feedback.submit.bug.titleLabel": "Заголовок",
  "feedback.submit.bug.titlePlaceholder":
    "Пример: не удаётся подключиться по SSH",
  "feedback.submit.bug.descriptionLabel": "Подробности",
  "feedback.submit.bug.descriptionPlaceholder":
    "Опишите, с чем вы столкнулись: куда нажимали, что произошло, чего ожидали и была ли ошибка. Мы сохраним исходное описание и проанализируем его после отправки.",
  "feedback.submit.bug.helper.1": "Где",
  "feedback.submit.bug.helper.2": "Шаги воспроизведения",
  "feedback.submit.bug.helper.3": "Ожидаемый результат",
  "feedback.submit.bug.helper.4": "Фактический результат / ошибка",
  "feedback.submit.bug.supplementalDescription": "",
  "feedback.submit.bug.screenshotHint":
    "Вставьте скриншот или добавьте локальный скриншот как вложение.",
  "feedback.submit.bug.missingTitle": "Введите заголовок",
  "feedback.submit.bug.missingDescription": "Опишите проблему",
  "feedback.submit.usage.sectionTitle": "Где вы застряли?",
  "feedback.submit.usage.titleLabel": "Заголовок вопроса",
  "feedback.submit.usage.titlePlaceholder":
    "Пример: не понимаю, как настроить удалённое подключение",
  "feedback.submit.usage.descriptionLabel": "Шаг, на котором застряли",
  "feedback.submit.usage.descriptionPlaceholder":
    "Опишите, что вы пытаетесь сделать, где застряли, какое сообщение увидели и как нам лучше объяснить или помочь.",
  "feedback.submit.usage.helper.1": "Текущая задача",
  "feedback.submit.usage.helper.2": "Шаг, на котором застряли",
  "feedback.submit.usage.helper.3": "Что пробовали",
  "feedback.submit.usage.helper.4": "Какая помощь нужна",
  "feedback.submit.usage.supplementalDescription":
    "Модуль и модель помогают нам найти проблемы в документации, подсказках или настройках по умолчанию.",
  "feedback.submit.usage.screenshotHint":
    "Можно вставить скриншот экрана, на котором вы застряли.",
  "feedback.submit.usage.missingTitle": "Введите заголовок вопроса",
  "feedback.submit.usage.missingDescription": "Опишите, где вы застряли",
  "feedback.submit.feature.sectionTitle": "Что вы предлагаете?",
  "feedback.submit.feature.titleLabel": "Заголовок предложения",
  "feedback.submit.feature.titlePlaceholder":
    "Пример: экспорт отчёта о задаче в один клик",
  "feedback.submit.feature.descriptionLabel": "Предложение",
  "feedback.submit.feature.descriptionPlaceholder":
    "Опишите, что добавить или улучшить: сценарий, что сейчас неудобно, идеальное поведение и что это вам сэкономит.",
  "feedback.submit.feature.helper.1": "Сценарий",
  "feedback.submit.feature.helper.2": "Текущие неудобства",
  "feedback.submit.feature.helper.3": "Ожидаемая возможность / взаимодействие",
  "feedback.submit.feature.helper.4": "Польза",
  "feedback.submit.feature.supplementalDescription":
    "Выберите модуль, чтобы мы могли оценить приоритет и влияние.",
  "feedback.submit.feature.screenshotHint":
    "Можно приложить скриншот-пример, набросок или текущий неудобный экран.",
  "feedback.submit.feature.missingTitle": "Введите заголовок предложения",
  "feedback.submit.feature.missingDescription": "Опишите предложение",
  "feedback.submit.performance.sectionTitle": "Что работает медленно?",
  "feedback.submit.performance.titleLabel":
    "Заголовок проблемы с производительностью",
  "feedback.submit.performance.titlePlaceholder":
    "Пример: список задач медленно открывается",
  "feedback.submit.performance.descriptionLabel": "Где медленно",
  "feedback.submit.performance.descriptionPlaceholder":
    "Опишите, какая операция медленная, насколько, происходит ли это каждый раз и примерный объём данных или задачи.",
  "feedback.submit.performance.helper.1": "Операция",
  "feedback.submit.performance.helper.2": "Ощущаемая задержка",
  "feedback.submit.performance.helper.3": "Стабильно воспроизводится",
  "feedback.submit.performance.helper.4": "Масштаб задачи / объём данных",
  "feedback.submit.performance.supplementalDescription":
    "К отчётам о производительности по умолчанию прикладываются логи. Модуль и модель помогают найти медленное место.",
  "feedback.submit.performance.screenshotHint":
    "Можно приложить скриншоты загрузки, зависания или использования ресурсов.",
  "feedback.submit.performance.missingTitle":
    "Введите заголовок проблемы с производительностью",
  "feedback.submit.performance.missingDescription":
    "Опишите, что работает медленно",
  "feedback.submit.template.bug.problem": "Проблема:",
  "feedback.submit.template.bug.steps": "Шаги:",
  "feedback.submit.template.bug.expected": "Ожидаемый результат:",
  "feedback.submit.template.bug.actual": "Фактический результат / ошибка:",
  "feedback.submit.template.usage.task": "Текущая задача:",
  "feedback.submit.template.usage.blockedStep": "Шаг, на котором застряли:",
  "feedback.submit.template.usage.tried": "Что пробовали:",
  "feedback.submit.template.usage.help": "Какая помощь нужна:",
  "feedback.submit.template.feature.scenario": "Сценарий:",
  "feedback.submit.template.feature.currentPain": "Текущие неудобства:",
  "feedback.submit.template.feature.expected":
    "Ожидаемая возможность / взаимодействие:",
  "feedback.submit.template.performance.action": "Операция:",
  "feedback.submit.template.performance.delay": "Ощущаемая задержка:",
  "feedback.submit.template.performance.reproducible":
    "Стабильно воспроизводится:",
  "feedback.submit.template.occurredAt": "Время: {timestamp}",
  "feedback.submit.template.occurredAtPrefix": "Время:",
  "feedback.submit.template.proposedAt": "Предложено: {timestamp}",
  "feedback.submit.template.proposedAtPrefix": "Предложено:",
  "feedback.submit.template.section.errorHeading":
    "Во время работы возникла ошибка. Помогите разобраться.",
  "feedback.submit.template.section.errorSummary": "Сводка ошибки",
  "feedback.submit.template.section.errorSummaryLine":
    "Сводка ошибки: {message}",
  "feedback.submit.template.section.errorDetail": "Подробности ошибки",
  "feedback.submit.template.section.errorTraceId": "TraceID: {traceId}",
  "feedback.submit.template.section.copyErrorHeading":
    "Сведения об ошибке Quin",
  "feedback.submit.template.section.notProvided": "Не указано",
  "feedback.submit.template.section.remoteLogEmpty":
    "Логи подключения не собраны",
  "feedback.submit.template.section.taskFeedbackTitle":
    "Отзыв о задаче: {title}",
  "feedback.submit.template.section.remoteConnectFailed":
    "Ошибка удалённого подключения",
  "feedback.submit.template.section.taskHeading":
    "С этой задачей возникла проблема. Помогите разобраться.",
  "feedback.submit.template.section.taskInfo": "Сведения о задаче",
  "feedback.submit.template.section.taskTitle": "Название задачи: {title}",
  "feedback.submit.template.section.taskId": "ID задачи: {id}",
  "feedback.submit.template.section.taskWorkspace":
    "Рабочее пространство: {path}",
  "feedback.submit.template.section.taskSessionPath": "Сеанс задачи: {path}",
  "feedback.submit.template.section.taskLogPath": "Лог задачи: {path}",
  "feedback.submit.template.section.problem": "Проблема",
  "feedback.submit.template.section.whatDoing": "Что я делал(а)",
  "feedback.submit.template.section.expectedResult": "Ожидаемый результат",
  "feedback.submit.template.section.supplement": "Опишите:",
  "feedback.submit.template.section.remoteHeading":
    "При удалённом подключении возникла ошибка. Помогите разобраться.",
  "feedback.submit.template.section.remoteLog":
    "Логи подключения (последние 30)",
  "feedback.submit.template.section.remoteEnvironment":
    "Среда, к которой я подключался(ась)",
  "feedback.submit.template.section.featureSource": "Источник",
  "feedback.submit.type.label": "Тип отзыва",
  "feedback.submit.type.hint":
    "При смене типа обновится подсказка к описанию ниже",
  "feedback.submit.simple.descriptionTitle": "Описание проблемы",
  "feedback.submit.simple.descriptionLabel": "Описание",
  "feedback.submit.simple.descriptionPlaceholder":
    "Опишите проблему, где она возникла, чего вы ожидали или что хотите улучшить.",
  "feedback.submit.simple.screenshotTitle": "Скриншоты",
  "feedback.submit.simple.screenshotHint":
    "Вставьте или перетащите изображения сюда либо выберите файлы.",
  "feedback.submit.simple.screenshotPrivacyHint":
    "Перед загрузкой проверьте изображения на наличие личной информации.",
  "feedback.submit.simple.contactTitle": "Контакты",
  "feedback.submit.simple.logsTitle": "Логи",
  "feedback.submit.simple.logsLabel": "Загрузить диагностические логи",
  "feedback.submit.simple.logsHint":
    "Включено по умолчанию; можно отключить. Загружаются диагностические логи за сегодня, безопасная выборка конфигурации CLI и трассировки вызовов моделей за сегодня; базы данных не включаются. Автоматическое скрытие данных может удалить не всю бизнес-информацию. Решайте внимательно.",
  "feedback.submit.simple.footerHint":
    "Следить за прогрессом можно позже в разделе «Мои отзывы».",
  "feedback.submit.missingDescription": "Сначала опишите проблему",
  "feedback.submit.addScreenshot": "Добавить скриншот",
  "feedback.submit.removeScreenshot": "Удалить",
  "feedback.submit.contact.label": "Контакты",
  "feedback.submit.contact.hint":
    "Необязательно, для обратной связи. Можно указать другой аккаунт в соцсетях.",
  "feedback.submit.contact.placeholder":
    "example@domain.com / аккаунт в соцсетях",
  "feedback.submit.supplemental.title": "Дополнительная информация",
  "feedback.submit.module.label": "Модуль",
  "feedback.submit.severity.label": "Влияние",
  "feedback.submit.model.label": "Текущая модель",
  "feedback.submit.model.unavailable": "Модель не определена",
  "feedback.submit.continueUpload": "Продолжить загрузку",
  "feedback.submit.processing": "Обработка",
  "feedback.submit.submitting": "Отправка",
  "feedback.submit.submit": "Отправить отзыв",
  "feedback.submit.screenshotLimit": "Максимум скриншотов: {count}",
  "feedback.featureRequest.title": "Предложить функцию",
  "feedback.featureRequest.descriptionLabel": "Описание запроса",
  "feedback.featureRequest.descriptionPlaceholder":
    "Пример: хочу сохранять частые промпты во время выполнения задачи, а потом вставлять их одним кликом.",
  "feedback.featureRequest.solutionLabel": "Ожидаемое решение",
  "feedback.featureRequest.solutionPlaceholder":
    "Пример: добавить рядом с полем ввода меню быстрых промптов с созданием, редактированием и вставкой.",
  "feedback.featureRequest.contactLabel": "Контакты",
  "feedback.featureRequest.reset": "Сбросить",
  "feedback.featureRequest.submit": "Отправить запрос",
  "feedback.featureRequest.missingRequired":
    "Заполните описание запроса и ожидаемое решение",
  "feedback.featureRequest.source":
    "Workspace Header: меню справки / Предложить функцию",
  "feedback.featureRequest.submittedToast":
    "Запрос отправлен. Мы внимательно его рассмотрим.",
  "feedback.submission.connectingLabel": "Подключение к сервису обратной связи",
  "feedback.submission.connectingDetail":
    "Скриншоты и логи продолжат загружаться после создания обращения",
  "feedback.submission.cancelingCreateLabel": "Отмена отправки",
  "feedback.submission.cancelingCreateDetail":
    "Запрос на отмену получен. Останавливаем создание обращения.",
  "feedback.submission.canceledLabel": "Отправка отзыва отменена",
  "feedback.submission.canceledDetail": "Отправка отзыва отменена",
  "feedback.submission.uploadingScreenshotLabel": "Загрузка скриншота",
  "feedback.submission.submittedLabel": "Отзыв отправлен",
  "feedback.submission.submittedDetail": "Мы скоро его рассмотрим.",
  "feedback.submission.submittedToast":
    "Отзыв отправлен. Мы скоро его рассмотрим.",
  "feedback.submission.failedLabel": "Не удалось отправить отзыв",
  "feedback.submission.networkErrorDetail":
    "Не удалось подключиться к сервису обратной связи. Проверьте сеть, VPN или прокси и повторите попытку.",
  "feedback.submission.postCreateNetworkErrorDetail":
    "Отзыв создан, но дополнительные материалы не загрузились. Откройте существующий отзыв, чтобы добавить недостающие файлы; не отправляйте его повторно.",
  "feedback.submission.pausingLogLabel": "Приостановка загрузки логов",
  "feedback.submission.pausingLogDetail":
    "Запрос на отмену получен. Подождите.",
  "feedback.submission.exportingLogLabel": "Экспорт полных логов",
  "feedback.submission.exportingLogDetail":
    "Это может занять несколько секунд в зависимости от объёма локальных логов",
  "feedback.submission.uploadingLogLabel": "Загрузка полных логов",
  "feedback.submission.logUploadSuccessLabel": "Загрузка логов завершена",
  "feedback.submission.logUploadPausedLabel": "Загрузка логов приостановлена",
  "feedback.submission.logUploadPausedDetail":
    "Логи нужны для расследования. Продолжите загрузку.",
  "feedback.submission.preparingUploadDetail": "Подготовка загрузки",
  "forms.labels.name": "Имя",
  "forms.labels.description": "Описание",
  "forms.labels.color": "Цвет",
  "forms.labels.systemPrompt": "Системный промпт",
  "forms.placeholders.agentName": "Введите имя субагента",
  "forms.placeholders.agentDescription": "Введите описание субагента",
  "forms.placeholders.agentSystemPrompt": "Введите системный промпт",
  "forms.validation.nameRequired": "Имя обязательно",
  "forms.validation.nameMinLength": "Минимальная длина имени (символов): {min}",
  "forms.validation.nameMaxLength":
    "Максимальная длина имени (символов): {max}",
  "forms.validation.namePattern":
    "Имя может содержать только буквы, цифры и дефисы",
  "forms.validation.descriptionRequired": "Описание обязательно",
  "forms.validation.systemPromptRequired": "Системный промпт обязателен",
  "forms.validation.agentNameHint":
    "Только буквы, цифры и дефисы, 3–50 символов",
  "forms.validation.agentDescriptionHint":
    "Кратко опишите назначение субагента",
  "forms.validation.agentSystemPromptHint":
    "Определите поведение и возможности субагента",
  "forms.validation.fileExists": "Файл {fileName} уже существует",
  "taskList.cronTaskLabel": "Запланированная задача",
  "taskList.offPeakTaskLabel": "Задача на время простоя",
  "taskList.workflowRun.ariaLabel": "Запуск рабочего процесса {name}: {status}",
  "taskList.workflowRun.moreRuns": "+ещё {count}",
  "taskList.workflowRun.moreStations": "+{count}",
  "taskList.workflowRun.liveCount": "Выполняется рабочих процессов: {count}",
  "taskGroup.cronGroupName": "Запланированные задачи",
  "workspace.openScheduledSettings": "Автоматизации",
  "automations.breadcrumbLabel": "Путь автоматизации",
  "automations.noWorkspace":
    "Откройте рабочее пространство, чтобы управлять его запланированными задачами.",
  "automations.workspace.label": "Проект",
  "automations.description":
    "Планируйте регулярные задачи или ставьте в очередь фоновую работу на время простоя.",
  "automations.description.populated":
    "Запускайте задачи по расписанию или когда нужно.",
  "automations.refresh": "Обновить",
  "automations.refreshing": "Обновление…",
  "automations.create": "Создать",
  "automations.createViaChat": "Создать в чате",
  "automations.createViaChat.prompt":
    "Каждый будний день в 9:00 подводи итоги изменений кода и последующих шагов по этому проекту.",
  "automations.createManually": "Создать запланированную задачу",
  "automations.list.title": "Запланированные задачи",
  "automations.createdLabel": "Задача создана",
  "offPeak.notify.completed.title": "Задача на время простоя завершена",
  "offPeak.notify.completed.body": "«{title}» успешно выполнена.",
  "offPeak.notify.failed.title": "Ошибка задачи на время простоя",
  "offPeak.notify.failed.body": "«{title}» остановлена с ошибкой.",
  "offPeak.sidebar.groupTitle": "Задачи на время простоя",
  "offPeak.newTask.bannerText":
    "Новое для подписчиков: создайте «задачу на время простоя» — мы бесплатно выполним её в периоды избытка вычислительных мощностей.",
  "offPeak.newTask.bannerTipText":
    "Эта функция не расходует квоту вашего тарифа и доступна только подписчикам.",
  "offPeak.newTask.carousel.goToSlide":
    "Перейти к шаблону задачи на время простоя {index}",
  "offPeak.newTask.template.customize.title": "Свой вариант",
  "offPeak.newTask.template.customize.description":
    "Без шаблона — просто опишите, что нужно сделать.",
  "offPeak.tabs.scheduled": "Запланированные задачи",
  "offPeak.tabs.idle": "Задача на время простоя",
  "automations.statusFilter.all": "Все",
  "automations.statusFilter.inProgress": "В работе",
  "automations.statusFilter.completed": "Завершённые",
  "automations.statusFilter.failed": "С ошибкой",
  "automations.statusFilter.empty": "Нет задач, соответствующих фильтру",
  "offPeak.keepAwakeBanner":
    "Не давайте компьютеру уснуть, пока Quin ведёт чат.",
  "offPeak.sectionTitle": "Задачи на время простоя",
  "offPeak.createButton": "Создать задачу на время простоя",
  "offPeak.templates.sectionTitle": "Шаблоны задач на время простоя",
  "offPeak.list.empty":
    "Задач на время простоя пока нет. Создайте задачу, чтобы она выполнялась в непиковые часы без доплаты.",
  "offPeak.badge.pausedPosition": "№{position} · пауза",
  "offPeak.action.pauseHint":
    "Задачи, приостановленные дольше времени ожидания в очереди, будут поставлены в очередь заново",
  "offPeak.action.continueHint":
    "Если талон очереди истёк, «Продолжить» поставит задачу в конец очереди.",
  "offPeak.badge.queuePosition": "№{position} в очереди",
  "offPeak.status.queued": "Ожидание свободных мощностей",
  "offPeak.status.paused": "Приостановлена",
  "offPeak.status.running": "Выполняется",
  "offPeak.status.completed": "Успешно",
  "offPeak.status.failed": "Ошибка",
  "offPeak.status.cancelled": "Отменена",
  "offPeak.goToSession": "Перейти к сеансу",
  "offPeak.boundSession.label": "Выполняется в: {title}",
  "offPeak.nav.listUnavailable":
    "Не удалось загрузить список задач на время простоя. Обновите и повторите попытку.",
  "offPeak.boundSession.hint":
    "Выполняется в этом сеансе; если остановить сеанс во время выполнения, задача будет отменена.",
  "offPeak.chatCreated.boundHint": "Выполняется в этом сеансе",
  "offPeak.action.pause": "Пауза",
  "offPeak.action.continue": "Продолжить",
  "offPeak.action.cancel": "Отменить задачу",
  "offPeak.cancel.title": "Отменить задачу на время простоя?",
  "offPeak.cancel.description":
    "«{title}» перестанет выполняться. Уже изменённые файлы сохранятся.",
  "offPeak.delete.title": "Удалить эту задачу на время простоя?",
  "offPeak.delete.description":
    "Это действие нельзя отменить. Если задача в очереди или выполняется, она будет немедленно остановлена.",
  "offPeak.delete.confirm": "Удалить задачу на время простоя",
  "offPeak.error.quota":
    "Достигнут лимит бесплатного уровня. Повторите попытку позже.",
  "offPeak.error.unavailable":
    "Сервис задач на время простоя временно недоступен. Повторите попытку позже.",
  "offPeak.error.generic":
    "Не удалось выполнить операцию с задачей на время простоя.",
  "offPeak.create.title": "Новая задача на время простоя",
  "offPeak.create.subtitle":
    "Настройте инструкции и порядок выполнения задачи во время простоя.",
  "offPeak.create.defaultTitle": "Без названия",
  "offPeak.edit.title": "Редактировать задачу на время простоя",
  "offPeak.edit.subtitle":
    "Обновите инструкции и порядок выполнения задачи во время простоя.",
  "offPeak.modelSelection.repairRequired":
    "Конфигурацию модели нужно обновить. Выберите модель заново и сохраните.",
  "modelSelection.invalidated.fallback":
    "Ранее выбранная модель больше недоступна. Выбрана текущая модель по умолчанию; проверьте её, прежде чем продолжить.",
  "modelSelection.invalidated.reselect":
    "Ранее выбранная модель больше недоступна. Выберите модель заново.",
  "offPeak.create.submit": "Создать задачу на время простоя",
  "offPeak.edit.save": "Сохранить",
  "offPeak.edit.peakHoursWarning":
    "Эта задача выполняется в часы пик, что может вызывать ошибки.",
  "offPeak.form.soonestAvailable": "Как можно скорее",
  "offPeak.form.titleLabel": "Название задачи",
  "offPeak.form.titlePlaceholder": "например, ночной рефакторинг",
  "offPeak.form.instructionsLabel": "Инструкции",
  "offPeak.form.instructionsPlaceholder":
    "Опишите задачу, которую Quin может выполнить в фоне, включая ожидаемый результат и ограничения…",
  "offPeak.form.permissionWarning":
    "Запуски во время простоя проходят без присмотра. Действия, требующие подтверждения, приостановят задачу до вашего ответа.",
  "offPeak.form.modelLabel": "Модель",
  "offPeak.thought.max": "Максимальный",
  "offPeak.thought.high": "Высокий",
  "offPeak.thought.low": "Низкий",
  "offPeak.thought.enabled": "Включено",
  "offPeak.thought.off": "Выкл.",
  "offPeak.thought.nothink": "Без размышления",
  "offPeak.form.keepAwakeLabel": "Не выключать компьютер",
  "offPeak.form.keepAwakeHint":
    "Запретить переход в сон при простое (общий переключатель; также доступен в разделе «Настройки → Общие»).",
  "offPeak.tab.settings": "Настройки",
  "offPeak.tab.history": "История",
  "offPeak.history.empty": "Истории пока нет.",
  "offPeak.history.col.instructions": "Инструкции",
  "offPeak.history.delete": "Удалить историю",
  "offPeak.history.durationMinutes": "{count} мин",
  "offPeak.form.fullAccessHint":
    "Переключите разрешения на «Полный доступ», чтобы задачи реже завершались ошибкой",
  "offPeak.discard.title": "Отменить черновик задачи на время простоя?",
  "offPeak.discard.description":
    "Изменения текущей задачи на время простоя будут потеряны.",
  "offPeak.discard.confirm": "Отменить",
  "offPeak.create.codingPlanOnly": "Только для пользователей Coding Plan",
  "offPeak.create.availabilityUnavailable":
    "Не удалось проверить доступность. Обновите и повторите попытку.",
  "offPeak.create.limitReachedAt":
    "Достигнут лимит бесплатного уровня. Создать новую задачу можно через {time}.",
  "offPeak.create.remaining.hoursMinutes": "{hours} ч {minutes} мин",
  "offPeak.create.remaining.hours": "{hours} ч",
  "offPeak.create.remaining.minutes": "{minutes} мин",
  "offPeak.create.remaining.lessThanMinute": "меньше 1 мин",
  "offPeak.create.codingPlanToast":
    "Задачи на время простоя доступны только подписчикам Coding Plan.",
  "automations.moreIdeas": "Шаблоны запланированных задач",
  "automations.templates.unavailable": "Нет доступных шаблонов",
  "automations.runNow": "Запустить сейчас",
  "automations.runNowQueued": "Запущено — скоро начнётся",
  "automations.runNowAlreadyRunning": "Запуск уже выполняется",
  "automations.runNowFailed": "Не удалось запустить",
  "automations.runNowHostMismatch":
    "Задача принадлежит другому устройству и не может быть запущена здесь",
  "automations.error.create": "Не удалось создать задачу. Повторите попытку.",
  "automations.error.createLimit":
    "Можно хранить не более {limit} запланированных задач, включая приостановленные, завершённые и с ошибкой. Удалите одну, прежде чем создавать новую.",
  "automations.error.update":
    "Не удалось сохранить изменения. Повторите попытку.",
  "automations.error.toggle":
    "Не удалось обновить статус задачи. Повторите попытку.",
  "automations.error.restart":
    "Не удалось перезапустить задачу. Повторите попытку.",
  "automations.error.delete": "Не удалось удалить задачу. Повторите попытку.",
  "automations.error.targetNotFound":
    "Эта запланированная задача не найдена. Возможно, она была удалена.",
  "automations.edit.newTask": "Новая задача",
  "automations.edit.createSubtitle":
    "Настройте, когда запускается задача, что она делает и как работает.",
  "automations.edit.editSubtitle":
    "Измените, когда запускается задача, что она делает и как работает.",
  "automations.edit.tab.settings": "Настройки",
  "automations.edit.tab.history": "История",
  "automations.edit.createButton": "Создать запланированную задачу",
  "automations.edit.titlePlaceholder": "Автоматизация без названия",
  "automations.edit.promptPlaceholder":
    "например, просмотри коммиты за последние 24 часа и кратко опиши вероятные баги и исправления",
  "automations.empty.title": "Запланированных задач пока нет.",
  "automations.empty.description":
    "Создайте задачу, чтобы регулярно запускать промпт по расписанию.",
  "automations.empty.createManually": "Создать вручную",
  "automations.lifecycle.active": "Активна",
  "automations.lifecycle.paused": "Приостановлена",
  "automations.lifecycle.completed": "Завершена",
  "automations.lifecycle.failed": "Ошибка",
  "automations.retryQueued": "Повтор №{attempt} в очереди",
  "automations.nextRun": "Следующий запуск: {when}",
  "automations.runCount": "Запусков: {count}",
  "automations.runCountLimited": "Запусков: {count}/{max}",
  "automations.pause": "Пауза",
  "automations.resume": "Продолжить",
  "automations.restart": "Перезапустить",
  "automations.moreActions": "Другие действия",
  "automations.edit": "Изменить",
  "automations.viewHistory": "История",
  "automations.delete": "Удалить",
  "automations.delete.title": "Удалить запланированную задачу",
  "automations.delete.description":
    "Удалить «{title}»? Это действие нельзя отменить.",
  "automations.frequency.hourly": "Каждый час",
  "automations.frequency.daily": "Каждый день",
  "automations.frequency.weekdays": "Каждый будний день",
  "automations.frequency.weekly": "Каждую неделю",
  "automations.frequency.monthly": "Каждый месяц",
  "automations.frequency.custom": "Свой вариант",
  "automations.weekday.0": "Вс",
  "automations.weekday.1": "Пн",
  "automations.weekday.2": "Вт",
  "automations.weekday.3": "Ср",
  "automations.weekday.4": "Чт",
  "automations.weekday.5": "Пт",
  "automations.weekday.6": "Сб",
  "automations.weekday.separator": ", ",
  "automations.schedule.hourly": "Каждый час в {minute} мин",
  "automations.schedule.daily": "Ежедневно в {time}",
  "automations.schedule.weekdays": "Каждый будний день в {time}",
  "automations.schedule.weekly": "Еженедельно: {days} в {time}",
  "automations.schedule.monthly": "Ежемесячно, {day}-го числа в {time}",
  "automations.schedule.customMinutes": "Раз в {interval} мин",
  "automations.schedule.customHourly": "Раз в {interval} ч в {time} мин",
  "automations.schedule.customDaily": "Раз в {interval} дн. в {time}",
  "automations.schedule.custom": "Раз в {interval} {unit} в {time}",
  "automations.schedule.customWeekly": "Раз в {interval} нед.: {days} в {time}",
  "automations.schedule.customMonthlyDates":
    "Раз в {interval} мес., числа: {days}, в {time}",
  "automations.schedule.customMonthlyWeekday":
    "Раз в {interval} мес., в первый {day} в {time}",
  "automations.schedule.customYearly":
    "Раз в {interval} г., {day}.{month} в {time}",
  "automations.schedule.once": "Однократно",
  "automations.time.soon": "скоро",
  "automations.time.justNow": "только что",
  "automations.time.minutes": "{value} мин",
  "automations.time.hours": "{value} ч",
  "automations.time.days": "{value} д",
  "automations.time.in": "через {amount}",
  "automations.time.ago": "{amount} назад",
  "automations.trigger.schedule": "По расписанию",
  "automations.trigger.manual": "Вручную",
  "automations.chatCreated.defaultTitle": "Запланированная задача",
  "automations.chatCreated.scheduleFallback": "Создана",
  "automations.chatCreated.open": "К запланированным задачам",
  "automations.form.createTitle": "Новая запланированная задача",
  "automations.form.editTitle": "Редактировать запланированную задачу",
  "automations.form.status.label": "Статус",
  "automations.form.title.label": "Название задачи",
  "automations.form.title.placeholder": "например, сводка ежедневной планёрки",
  "automations.form.project.localRequired": "Сначала откройте локальный проект",
  "automations.form.schedule.label": "Расписание",
  "automations.form.schedule.preview": "Запуск: {summary}",
  "automations.form.schedule.at": "в",
  "automations.form.schedule.monthDayValue": "{day}.{month}",
  "automations.form.schedule.yearDateLabel": "Выберите месяц и день",
  "automations.form.schedule.minutePrefix": "в",
  "automations.form.schedule.minuteSuffix": "мин",
  "automations.form.schedule.weekdaysLabel": "Выберите дни недели",
  "automations.customRepeat.title": "Своё повторение",
  "automations.customRepeat.frequency": "Частота повторения",
  "automations.customRepeat.ends": "Окончание",
  "automations.customRepeat.neverEnds": "Без окончания",
  "automations.customRepeat.endsOption": "В дату",
  "automations.customRepeat.hours": "ч",
  "automations.customRepeat.days": "дн.",
  "automations.customRepeat.minutes": "мин",
  "automations.customRepeat.every": "Раз в {interval}",
  "automations.customRepeat.compactFrequency": "Раз в {interval} {unit}",
  "automations.customRepeat.unit.minute": "мин",
  "automations.customRepeat.unit.hour": "ч",
  "automations.customRepeat.unit.day": "дн.",
  "automations.customRepeat.unit.week": "нед.",
  "automations.customRepeat.unit.month": "мес.",
  "automations.customRepeat.unit.year": "г.",
  "automations.customRepeat.rule": "Правило повторения",
  "automations.customRepeat.byDate": "По дате",
  "automations.customRepeat.byWeekday": "По дню недели",
  "automations.customRepeat.previousMonth": "Предыдущий месяц",
  "automations.customRepeat.nextMonth": "Следующий месяц",
  "automations.customRepeat.monthLabel": "{month}/{year}",
  "automations.form.dayOfMonth": "День {day}",
  "automations.form.prompt.label": "Инструкции",
  "automations.form.prompt.placeholder":
    "Что должна делать эта задача при каждом запуске?",
  "automations.form.model.label": "Модель",
  "automations.form.model.previewRetry":
    "Не удалось загрузить сведения о модели. Повторить",
  "automations.form.workspaceUnavailableLabel": "Нет доступного проекта",
  "automations.form.workspaceUnavailable":
    "Откройте доступный проект, прежде чем создавать запланированную задачу.",
  "automations.form.recurring.label": "Повторять бесконечно",
  "automations.form.recurring.hint":
    "Отключите, чтобы остановиться после заданного числа запусков.",
  "automations.form.maxRuns.label": "Макс. запусков",
  "automations.form.maxRuns.placeholder": "например, 5",
  "automations.form.cancel": "Отмена",
  "automations.form.save": "Сохранить",
  "automations.form.saving": "Сохранение…",
  "automations.unsaved.title": "Отменить черновик запланированной задачи?",
  "automations.unsaved.description":
    "Изменения этой запланированной задачи будут потеряны",
  "automations.unsaved.discard": "Отменить",
  "automations.unsaved.save": "Сохранить",
  "automations.runs.title": "История запусков",
  "automations.runs.awakeHint":
    "Запланированные задачи выполняются, только когда компьютер не спит.",
  "automations.runs.empty": "Запусков пока нет.",
  "automations.runs.col.triggered": "Запущено",
  "automations.runs.col.trigger": "Источник",
  "automations.runs.col.status": "Статус",
  "automations.runs.col.duration": "Длительность",
  "automations.runs.status.running": "В работе",
  "automations.runs.status.succeeded": "Успешно",
  "automations.runs.status.failed": "Ошибка",
  "automations.runs.errorUnavailable": "Подробности ошибки недоступны",
  "automations.runs.status.stopped": "Остановлено",
  "automations.runs.status.skipped": "Пропущено",
  "automations.runs.openSession": "Перейти к сеансу",
  "automations.runs.openSessionFailed":
    "Целевой проект не подключён, поэтому этот сеанс открыть нельзя.",
  "automations.runs.delete": "Удалить запуск",
  "automations.runs.prevPage": "Назад",
  "automations.runs.nextPage": "Далее",
  "cuaPermission.modal.unavailable":
    "Пока не удалось проверить статус разрешений Helper (возможно, он ещё запускается). Проверьте снова, прежде чем открывать системные настройки.",
  "cuaPermission.live.title": "Computer Use требуются разрешения macOS",
  "cuaPermission.live.description":
    "Выполняющейся задаче Computer Use нужны разрешения macOS. Открыть руководство по выдаче разрешений?",
  "cuaPermission.live.confirm": "Разрешить",
  "cuaPermission.live.cancel": "Не сейчас",
  "cuaPermission.modal.restartButton": "Перезапустить Helper",
  "cuaPermission.modal.restarting": "Перезапуск Helper…",
  "cuaPermission.modal.restartFailed":
    "Не удалось перезапустить Helper: {error}",
  "cuaPermission.modal.relaunchAppButton": "Перезапустить Quin",
  "cuaPermission.modal.relaunchAppHint":
    "Не помогает даже после перезапуска Helper? Перезапустите Quin, чтобы полностью перезагрузить процесс Helper.",
  "cuaPermission.status.granted": "Выдано",
  "cuaPermission.status.missing": "Отсутствует",
  "cuaPermission.status.unknown": "Неизвестно",
  "cuaPermission.status.stale": "Требуется проверка разрешения",
  "cuaPermission.status.verifying": "Выдано, проверка",
  "cuaPermission.probeVerifyingHint":
    "Системное разрешение есть. Проверяем реальное управление и захват экрана.",
  "cuaPermission.tools.preparing":
    "Системные разрешения и локальное управление готовы. Ожидание загрузки инструментов Computer Use в этом сеансе.",
  "cuaPermission.grantAlreadySatisfied": "Это разрешение уже выдано.",
  "cuaPermission.tools.agentUpdateRequired":
    "Подключённый агент слишком старый для безопасной проверки готовности. Обновите или перезапустите его и проверьте снова.",
  "cuaPermission.tools.untrustedRuntime":
    "Инструменты Computer Use найдены, но они получены не из проверенного плагина Quin. Проверьте установку плагина и повторите проверку.",
  "cuaPermission.perm.accessibility": "Универсальный доступ",
  "cuaPermission.perm.accessibility.purpose":
    "Чтение и управление элементами интерфейса + эмуляция ввода",
  "cuaPermission.perm.screenRecording": "Запись экрана",
  "cuaPermission.perm.screenRecording.purpose": "Захват экрана",
  "cuaPermission.osFloorTitle":
    "Для Computer Use требуется macOS {minimum} или новее (сейчас примерно macOS {current})",
  "cuaPermission.osFloorDescription":
    "Перед использованием обновите macOS. На старых версиях настройку разрешений завершить нельзя.",
  "cuaPermission.ready": "Разрешения готовы",
  "cuaPermission.ready.sessionValidationHint":
    "При запуске первого сеанса Quin проверит инструменты Computer Use именно для этого сеанса.",
  "scheduledPreview.keepAwakeEnabled": "Запрет сна включён",
  "scheduledPreview.keepAwakeDisabled": "Запрет сна выключен",
  "scheduledPreview.toast.running": "Выполняется «{title}»…",
  "scheduledPreview.toast.view": "Открыть",
  "scheduledPreview.addSchedule": "Добавить расписание",
  "artifact.html.showSource": "Исходный код",
  "artifact.html.showPreview": "Предпросмотр",
  "artifact.html.frameTitle": "Предпросмотр артефакта HTML (в sandbox)",
  "globalNotice.highspeed.title": "Запуск Highspeed завершён",
  "globalNotice.highspeed.summary": "Токенов вывода: {tokens} · {duration} с",
  "globalNotice.highspeed.tagline": "Поделитесь моментом Highspeed",
  "globalNotice.highspeed.sidebarTagline": "Поделитесь ускорением",
  "globalNotice.highspeed.share": "Поделиться",
  "globalNotice.highspeed.view": "Открыть",
  "globalNotice.highspeed.imageCopied": "Статистика ускорения скопирована",
  "globalNotice.highspeed.imageCopyFailed":
    "Не удалось скопировать изображение. Повторите попытку.",
  "globalNotice.highspeed.textCopied": "Текст для публикации скопирован",
  "globalNotice.highspeed.textCopyFailed":
    "Не удалось скопировать текст для публикации. Повторите попытку.",
  "globalNotice.highspeed.copyImage": "Копировать изображение",
  "globalNotice.highspeed.badge":
    "Эксклюзивные преимущества Quin & Coding Plan",
  "globalNotice.highspeed.standardTaskSpeed": "Стандартная скорость генерации",
  "globalNotice.highspeed.relativeTaskDuration":
    "Относительное время генерации",
  "globalNotice.highspeed.speedSummary": "HighSpeed · {duration}",
  "globalNotice.highspeed.lessWaiting": "На {percent}% меньше ожидания",
  "globalNotice.highspeed.copySummary":
    "Я воспользовался картой Quin Highspeed и сэкономил {duration} с. Попробуйте и вы. Скачать Quin: https://www.quinwork.com",
  "globalNotice.highspeed.imageSummary":
    "Токенов: {tokens} · сэкономлено {duration} с",
  "globalNotice.highspeed.close": "Закрыть карточку Highspeed",
  "fileActions.saved": "Сохранено",
  "fileActions.downloadStarted": "Загрузка началась",
  "fileActions.saveAs": "Сохранить как…",
  "fileActions.saveAsUnavailable": "Здесь сохранение файлов недоступно",
  "fileActions.saveAsFailed":
    "Не удалось сохранить файл. Проверьте подключение к источнику и повторите.",
  "fileActions.saveAsTooLarge": "Файлы больше 50 MiB здесь сохранить нельзя.",
  "fileActions.moreOpenWith": "Другие приложения",
  "fileActions.scrollMoreApps": "Прокрутите, чтобы увидеть другие приложения",
  "fileActions.openInApplication": "Открыть в {application}",
  "fileActions.defaultApp": "По умолчанию",
  "remote.chooseLater": "Выбрать позже",
  "remote.conversation.unavailable":
    "Переподключитесь, чтобы продолжить работу.",
  "remote.conversation.tasksContinue":
    "Задачи, уже запущенные на устройстве, продолжат выполняться.",
  "remote.conversation.reconnect": "Переподключить",
  "remote.conversation.placeholder":
    "Устройство отключено. Переподключитесь, чтобы продолжить диалог.",
  "remote.conversation.sendUnavailable":
    "Устройство отключено. Отправка недоступна.",
  "remote.conversation.draft": "Неотправленный черновик",
  "remote.status.online": "Подключено",
  "remote.status.connecting": "Подключение",
  "remote.status.offline": "Не подключено",
  "remote.status.pending": "Требует внимания",
  "remote.status.failed": "Ошибка подключения",
  "remote.status.updating": "Обновление",
  "remote.status.needsInstall": "Требуется установка",
  "remote.status.needsUpdate": "Требуется обновление",
  "remote.status.needsIdentity": "Подтвердите новое устройство",
  "remote.status.needsCredentials": "Требуется пароль",
  "remote.action.connect": "Подключиться",
  "remote.action.disconnect": "Отключиться",
  "remote.action.cancel": "Отменить подключение",
  "remote.action.update-server": "Обновить удалённое устройство",
  "remote.action.update-desktop": "Обновить приложение",
  "remote.action.downgrade-server":
    "Перевести удалённое устройство на {version}",
  "remote.downgradeConfirmTitle":
    "Перевести удалённое устройство на {version}?",
  "remote.downgradeConfirmDescription":
    "Удалённый сервис Quin будет переключён с {current} на {version} — ту же версию, что у этого приложения. Устройствам с более новым приложением при подключении придётся снова обновить удалённую сторону. Старая версия может не полностью отображать содержимое, записанное новой.",
  "remote.downgradeConfirm": "Переключить",
  "remote.downgradedHint":
    "Более старое приложение переключило это удалённое устройство с {from} на текущую версию. Удалённая сторона обновится только после вашего подтверждения.",
  "remote.action.install": "Установить и подключиться",
  "remote.action.confirm-identity": "Использовать как новое устройство",
  "remote.reusedConnection":
    "Это устройство уже подключено через {connection}. Используется существующее подключение.",
  "remote.connectionCancelled": "Отменено",
  "remote.cancelConnection": "Отменить подключение",
  "remote.action.credentials": "Ввести пароль",
  "remote.action.edit-auth": "Изменить пароль или ключ",
  "remote.action.edit-host": "Изменить хост",
  "remote.action.security": "Сведения о безопасности",
  "remote.action.details": "Подробности",
  "remote.action.retry": "Повторить",
  "remote.action.none": "",
  "remote.error.authentication": "Ошибка аутентификации SSH",
  "remote.error.authenticationUnsupported":
    "Сервер требует дополнительную проверку",
  "remote.error.details": "Подробности",
  "remote.error.hostUnreachable.reason":
    "Проверьте адрес и порт устройства, убедитесь, что оно включено и доступно.",
  "remote.error.connectionTimeout.reason":
    "Устройство не ответило вовремя. Проверьте подключение и повторите попытку.",
  "remote.error.hostNotFound.reason":
    "Проверьте имя хоста или попробуйте IP-адрес.",
  "remote.error.hostKeyChanged.reason":
    "Идентификатор устройства отличается от сохранённого. Проверьте его с администратором, прежде чем обновлять known hosts.",
  "remote.error.downloadFailed.reason":
    "Не удалось скачать установочный пакет. Проверьте подключение и повторите попытку.",
  "remote.error.uploadFailed.reason":
    "Не удалось передать установочный пакет на устройство. Проверьте подключение и повторите попытку.",
  "remote.error.preflightFailed.reason":
    "Устройство не соответствует требованиям установки. См. подробности.",
  "remote.error.installFailed.reason":
    "Установка не завершена. Посмотрите подробности и повторите попытку.",
  "remote.error.spaceInsufficient.reason":
    "Освободите место на диске устройства и повторите попытку.",
  "remote.error.permissionDenied.reason":
    "Текущий пользователь не может писать в папку установки. Проверьте права доступа.",
  "remote.error.platformUnsupported.reason":
    "Удалённые подключения поддерживают Linux и macOS на x64 и arm64. В Windows подключайтесь через WSL или используйте устройство с Linux.",
  "remote.error.connectionCanceled.reason":
    "Подключение отменено. Переподключиться можно в любой момент.",
  "remote.error.credentialsRequired.reason":
    "Введите пароль или парольную фразу ключа для этого подключения.",
  "remote.error.authentication.reason":
    "Проверьте имя пользователя SSH, пароль или закрытый ключ и повторите попытку.",
  "remote.error.authenticationUnsupported.reason":
    "После пароля сервер запрашивает дополнительную проверку (например, одноразовый код). Поддерживается только вход по паролю, закрытому ключу и через SSH agent. Используйте закрытый ключ.",
  "remote.error.unknown.reason":
    "Не удалось подключиться. Повторите попытку или посмотрите подробности.",
  "remote.error.hostUnreachable.wsl": "Нет доступа к дистрибутиву WSL",
  "remote.error.hostUnreachable.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.hostUnreachable.docker": "Нет доступа к контейнеру",
  "remote.error.hostUnreachable.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.connectionTimeout.wsl": "Истекло время подключения к WSL",
  "remote.error.connectionTimeout.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.connectionTimeout.docker":
    "Истекло время подключения к контейнеру",
  "remote.error.connectionTimeout.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.hostNotFound.wsl": "Дистрибутив не найден",
  "remote.error.hostNotFound.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.hostNotFound.docker": "Контейнер не найден",
  "remote.error.hostNotFound.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.preflightFailed.wsl":
    "Проверка окружения дистрибутива не пройдена",
  "remote.error.preflightFailed.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.preflightFailed.docker":
    "Проверка окружения контейнера не пройдена",
  "remote.error.preflightFailed.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.installFailed.wsl": "Ошибка установки в дистрибутив",
  "remote.error.installFailed.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.installFailed.docker": "Ошибка установки в контейнер",
  "remote.error.installFailed.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.spaceInsufficient.wsl": "В дистрибутиве недостаточно места",
  "remote.error.spaceInsufficient.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.spaceInsufficient.docker": "В контейнере недостаточно места",
  "remote.error.spaceInsufficient.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.permissionDenied.wsl": "Нет прав на запись в дистрибутиве",
  "remote.error.permissionDenied.wsl.reason":
    "Убедитесь, что дистрибутив установлен и может запуститься.",
  "remote.error.permissionDenied.docker": "Нет прав на запись в контейнере",
  "remote.error.permissionDenied.docker.reason":
    "Убедитесь, что контейнер существует и запущен.",
  "remote.error.sourceServerInstallRequired.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.sourceServerIdentityChangePending.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.sourceServerUpgradeRequired.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.sourceServerRunningTasks.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.sourceServerDowngradeUnconfirmed.reason":
    "Переподключитесь, чтобы получить последнюю версию удалённого устройства.",
  "remote.error.workspaceTaskIdentityConflict.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.workspaceConfigConflict.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.bindCanceled.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.bindSessionMissing.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.workspaceDirectoryUnavailable.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.workspaceDirectoryUnresponsive.reason":
    "Если удалённое устройство — Mac, проверьте, нет ли на нём запроса доступа к папке. Если папка на сетевом или внешнем диске, убедитесь, что диск доступен. Затем повторите попытку.",
  "remote.error.recoveryBudgetExhausted.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.sourceServerStopFailed.reason":
    "Удалённый сервис завершился некорректно. Повторите позже или войдите на устройство, чтобы проверить его.",
  "remote.error.sourceServerControlUnresponsive.reason":
    "Удалённый сервис не ответил на запрос. Войдите на устройство, проверьте его и повторите попытку.",
  "remote.error.workspaceMigrationPlanDiverged.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.workspaceSessionGenerationChanged.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.retryableHint.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.error.connectionClosed.reason":
    "Посмотрите подробности, следуйте инструкциям и повторите попытку.",
  "remote.continueInBackground": "Продолжить в фоне",
  "remote.copyLog": "Копировать логи",
  "remote.phaseSub.downloading": "Загрузка установочного пакета",
  "remote.renameSaved": "Сохранено",
  "remote.renameFailed": "Не удалось сохранить. Повторите попытку.",
  "remote.boundaryHint":
    "Удалённые задачи продолжают выполняться, даже когда этот компьютер не в сети.",
  "remote.dismissBoundaryHint": "Скрыть подсказку",
  "remote.recentDirectories": "Недавние",
  "remote.status.connected": "Подключено",
  "remote.infoUnavailable": "Недоступно",
  "remote.installSize": "Размер установочного пакета",
  "remote.runningTasksUnavailable":
    "Устройство не передало список задач. Принудительное обновление прервёт выполняемые задачи.",
  "remote.runningTask.worktreeCreating": "Создание worktree",
  "remote.runningTask.worktreeRemoving": "Удаление worktree",
  "remote.transferTimeUnknown": "Оценка оставшегося времени",
  "remote.transferTimeRemaining": "Осталось около {seconds} с",
  "remote.phase.channel.ssh": "Подключение к хосту SSH",
  "remote.phase.channel.wsl": "Запуск дистрибутива и подключение",
  "remote.phase.channel.docker": "Подключение к контейнеру",
  "remote.directory.willOpen": "Будет открыто: {path}",
  "remote.error.sourceServerInstallRequired":
    "На удалённом устройстве ничего не установлено. Подтвердите установку, чтобы продолжить.",
  "remote.error.sourceServerIdentityChangePending":
    "Идентификатор цели подключения изменился. Подтвердите, использовать ли её как новое устройство.",
  "remote.error.credentialsRequired":
    "Нет подходящего пароля SSH или закрытого ключа. Вернитесь в настройки и добавьте их.",
  "remote.error.sourceServerUpgradeRequired":
    "Удалённое устройство несовместимо с этой версией Quin Desktop и требует обновления.",
  "remote.error.sourceServerRunningTasks":
    "На удалённом устройстве выполняются задачи. Дождитесь их завершения или подтвердите принудительное обновление.",
  "remote.error.sourceServerDowngradeUnconfirmed":
    "Удалённое устройство обновлено до более новой версии. Эта операция не понизила её.",
  "remote.error.workspaceTaskIdentityConflict":
    "В этой удалённой папке есть конфликты идентификаторов задач, которые нельзя объединить автоматически.",
  "remote.error.workspaceConfigConflict":
    "В этой удалённой папке есть конфликты конфигурации, которые нельзя объединить автоматически.",
  "remote.error.bindCanceled":
    "Подключение удалённого рабочего пространства отменено.",
  "remote.error.bindSessionMissing":
    "Сеанс удалённого рабочего пространства больше недоступен. Переподключитесь и повторите.",
  "remote.error.workspaceDirectoryUnavailable":
    "Удалённая папка проекта отсутствует, не является папкой или недоступна. Проверьте папку и права доступа и повторите.",
  "remote.error.workspaceDirectoryUnresponsive":
    "Удалённое устройство не отвечало 30 секунд при чтении папки проекта",
  "remote.error.recoveryBudgetExhausted":
    "Автоматическое восстановление остановлено после {attempt}/{limit} попыток. Переподключитесь вручную.",
  "remote.error.sourceServerStopFailed": "Удалённый сервис не остановился",
  "remote.error.sourceServerControlUnresponsive":
    "Удалённый сервис не отвечает",
  "remote.error.workspaceMigrationPlanDiverged":
    "Во время паузы миграции появился новый идентификатор рабочего пространства. Изучите отчёт о миграции перед повтором.",
  "remote.error.workspaceSessionGenerationChanged":
    "Во время паузы миграции изменилась база данных сеансов. Восстановите записанное поколение перед повтором.",
  "remote.error.hostUnreachable": "Не удаётся подключиться к хосту",
  "remote.error.connectionTimeout": "Истекло время подключения",
  "remote.error.hostNotFound": "Хост не найден",
  "remote.error.hostKeyChanged": "Идентификатор хоста изменился",
  "remote.error.downloadFailed": "Ошибка загрузки",
  "remote.error.uploadFailed": "Ошибка передачи",
  "remote.error.preflightFailed": "Проверка удалённого окружения не пройдена",
  "remote.error.installFailed": "Ошибка удалённой установки",
  "remote.error.spaceInsufficient":
    "Недостаточно места на удалённом устройстве",
  "remote.error.permissionDenied": "Нет прав на запись на удалённом устройстве",
  "remote.error.platformUnsupported":
    "Система этого устройства не поддерживается",
  "remote.error.connectionCanceled": "Подключение отменено",
  "remote.error.unknown": "Ошибка подключения",
  "remote.error.retryableHint": "Можно повторить попытку позже.",
  "remote.error.connectionClosed": "Удалённое подключение закрыто",
  "remote.selection.step": "Выбор устройства",
  "remote.selection.connect": "Подключиться",
  "remote.selection.search": "Поиск устройств, Host или контейнеров",
  "remote.selection.saved": "Сохранённые устройства",
  "remote.selection.aliases": "Host из SSH config",
  "remote.selection.wsl": "Дистрибутивы WSL",
  "remote.selection.docker": "Запущенные контейнеры",
  "remote.selection.empty":
    "Подходящих устройств нет. Создайте подключение ниже.",
  "remote.selection.new.ssh": "Новое подключение SSH",
  "remote.selection.new.wsl": "Ввести WSL вручную",
  "remote.selection.new.docker": "Ввести Docker вручную",
  "remote.selection.new.server": "Сервер разработки",
  "remote.selection.keyboard":
    "Tab / ↑↓ — выбор · Enter — подключение · Нажмите на недавнюю папку, чтобы открыть",
  "remote.selection.back": "Назад к списку",
  "remote.background.ready": "Подключение завершено",
  "remote.background.continue": "Продолжить",
  "remote.background.review": "Посмотреть или решить",
  "remote.background.cancel": "Отменить подключение",
  "remote.minimized.device": "Продолжить выбор устройства",
  "remote.minimized.kind": "Продолжить выбор устройства",
  "remote.minimized.settings": "Продолжить настройку подключения",
  "remote.minimized.directory": "Выберите папку на {device}",
  "remote.minimized.resume": "Нажмите, чтобы вернуться в мастер подключения",
  "remote.minimized.connecting": "Подключение к {device}…",
  "remote.minimized.failed": "Не удалось подключиться к {device}",
  "remote.minimized.waiting": "Ожидание подтверждения или данных",
  "remote.deviceStepTitle": "Удалённое подключение",
  "remote.deviceStepDescription":
    "Выберите сохранённое подключение или добавьте новое.",
  "remote.deviceChat": "Чат на этом устройстве",
  "remote.deviceConnectChat": "Подключиться и начать чат",
  "remote.deviceReconnect": "Подключиться",
  "remote.deviceReinstall": "Переустановить и подключиться",
  "remote.deviceIdentify": "Подключиться",
  "remote.directServer": "Прямое подключение к серверу",
  "remote.manage": "Управление",
  "remote.connectingSubtitleConnected":
    "Подключено к {device} · можно выбрать папку",
  "remote.connectingSubtitleUpdating": "Обновление удалённого сервера",
  "remote.phaseSub.uploading": "Передача архива",
  "remote.phaseSub.extracting": "Распаковка файлов сервера",
  "remote.phaseSub.verifyingArchive": "Проверка архива",
  "remote.phaseSub.verifyingFiles": "Проверка файлов сервера",
  "remote.phaseSub.restarting": "Перезапуск удалённого сервера",
  "remote.connectingSubtitleFailed":
    "Ошибка подключения · повторите или измените конфигурацию",
  "remote.phase.channel": "Подключение к устройству",
  "remote.phase.identify": "Определение устройства",
  "remote.phase.deploy": "Установка Quin Server",
  "remote.phase.handshake": "Запуск и проверка совместимости",
  "remote.phase.workspace": "Открытие папки проекта",
  "remote.phaseSub.workspaceReading": "Чтение {path}",
  "remote.progress.step": "Шаг {current}/{total}",
  "remote.progress.elapsedSeconds": "Прошло {seconds} с",
  "remote.progress.elapsedMinutesSeconds": "Прошло {minutes} мин {seconds} с",
  "remote.progress.copyError": "Копировать подробности ошибки",
  "remote.progress.copied": "Скопировано",
  "remote.link.local": "Это устройство",
  "remote.link.localVersion": "Quin v{version}",
  "remote.link.deviceHint": "Сведения об устройстве появятся после подключения",
  "remote.link.devicePending": "Удалённое устройство",
  "remote.recognizedDevice": "Подключено к устройству {device}",
  "remote.recognizedDeviceBody":
    "Подключение ({profile}) готово; история задач и рабочих пространств не изменена.",
  "remote.connectedBanner": "Подключено {device} · {profile} · {version}",
  "remote.connectedSummary": "Подключение готово: {device}",
  "remote.remoteRecord": "Удалённая запись",
  "remote.quickOpenWithHistory":
    "Быстрое открытие — недавние и известные удалённые рабочие пространства",
  "remote.syncAll": "Синхронизировать всё",
  "remote.syncSkills": "Синхронизировать навыки на это устройство",
  "remote.syncMcp": "Синхронизировать конфигурацию MCP",
  "remote.syncPlugins": "Синхронизировать плагины",
  "remote.collapseContinues": "При сворачивании подключение продолжится в фоне",
  "remote.goToDirectory": "Перейти к выбору папки",
  "remote.openWorkspaceHere": "Открыть рабочее пространство здесь",
  "remote.useRemoteDownload": "Скачать прямо на устройстве",
  "remote.errorRetry": "Повторить",
  "remote.renameDevice": "Имя устройства",
  "remote.renameDeviceHint":
    "Дайте понятное имя при первом подключении; изменить его можно в разделе «Настройки · Удалённые устройства»",
  "remote.quickOpen": "Быстрое открытие",
  "remote.connectionLogLines": "Строк: {count}",
  "remote.errorPanel.uploadFailedTitle": "Не удалось передать ресурсы",
  "remote.errorPanel.uploadFailedHint":
    "Если у целевого сервера есть доступ в интернет, вариант «Скачать на удалённом сервере» обычно быстрее.",
  "remote.phaseSub.channelEstablished.ssh": "Подключено к хосту SSH",
  "remote.phaseSub.channelEstablished.wsl": "Подключено к дистрибутиву",
  "remote.phaseSub.channelEstablished.docker": "Подключено к контейнеру",
  "remote.phaseSub.channelEstablished": "Подключено к устройству",
  "remote.phaseSub.identifyExisting": "Подключено к устройству {device}",
  "remote.phaseSub.identifyNew": "Новое устройство · Quin Server не установлен",
  "remote.phaseSub.deploySkipped":
    "На удалённой стороне уже v{version} · развёртывание пропущено",
  "remote.phaseSub.deployWaitingConfirm": "Ожидание подтверждения установки…",
  "remote.phaseSub.deployUploading": "Передача {file} · {sent} / {total}",
  "remote.phaseSub.installed": "Установлено; запуск подключения",
  "remote.phaseSub.uploadFailed": "Ошибка установки: {reason}",
  "remote.phaseSub.handshakeDone": "systemd --user · порт {port}",
  "remote.phaseSub.readyOnline":
    "Устройство в сети; история рабочих пространств готова",
  "remote.sourceServerInstallCancelled":
    "Установка отменена. Повторите, когда будете готовы.",
  "remote.connectionType": "Тип подключения",
  "remote.kind.server.note":
    "Сервер (прямое подключение к запущенному сервису Quin) показывается только в dev-сборках.",
  "remote.addAndConnect": "Добавить и подключиться",
  "remote.sourceServerInstallTitle": "Требуется установка Quin Server",
  "remote.sourceServerInstallDescription":
    "Quin загрузит подходящий релиз, установит его в ~/.quin/server и запустит удалённый сервис. Существующие старые удалённые файлы сохранятся.",
  "remote.sourceServerInstallConfirm": "Установить и продолжить",
  "remote.installTarget": "Целевой аккаунт",
  "remote.installVersion": "Устанавливаемая версия",
  "remote.installLocation": "Место установки",
  "remote.sourceServerBoundaryTitle": "Локально офлайн — задачи выполняются",
  "remote.sourceServerBoundaryDescription":
    "Удалённые задачи продолжают выполняться, даже если закрыть Quin или перевести компьютер в сон.",
  "remote.sourceServerBoundaryEyebrow": "Новое удалённое подключение",
  "remote.sourceServerBoundaryLocalDevice": "Этот компьютер",
  "remote.sourceServerBoundaryLocalStatus": "Сон / закрыт",
  "remote.sourceServerBoundaryRemoteTask": "Удалённые задачи",
  "remote.sourceServerBoundaryRemoteStatus": "Продолжают выполняться",
  "ssh.importFromConfig": "Импорт из SSH config",
  "ssh.advancedOptions": "Дополнительные параметры",
  "ssh.importEmpty": "В SSH config не найдено хостов",
  "ssh.configAliasLinked": "Привязано к Host {alias}",
  "ssh.configAliasUnlink": "Отвязать",
  "ssh.configAliasLinkedHint": "Изменение любого поля отвяжет его",
  "ssh.pasteRecognized": "Распознано: {target}",
  "ssh.showPassword": "Показать пароль",
  "ssh.hidePassword": "Скрыть пароль",
  "docker.inputMode.select": "Выбрать запущенный контейнер",
  "docker.inputMode.manual": "Ввести контейнер вручную",
  "remoteSync.description":
    "Синхронизация локальной конфигурации с удалёнными устройствами.",
  "remoteSync.rules.title": "Правила синхронизации",
  "remoteSync.rules.description":
    "Только добавляет или обновляет элементы. Содержимое, которое есть только на удалённом устройстве, сохраняется.",
  "remoteSync.device.status.online": "Подключено",
  "remoteSync.empty.title": "Нет подключённых устройств",
  "remoteSync.empty.description":
    "Подключите устройство SSH, WSL или Docker, чтобы отправить конфигурацию этого устройства в его каталог ~/.quin.",
  "remoteSync.empty.connect": "Подключить удалённое устройство",
  "remoteSync.device.neverSynced": "Ещё не синхронизировано",
  "remoteSync.device.lastSynced.today": "Синхронизировано сегодня в {time}",
  "remoteSync.device.lastSynced": "Синхронизировано: {time}",
  "remoteSync.device.status.failed": "Последняя синхронизация не удалась",
  "remoteSync.device.status.offline": "Не подключено",
  "remoteSync.device.status.connecting": "Подключение…",
  "remoteSync.action.open": "Синхронизировать конфигурацию",
  "remoteSync.action.migrate": "Перенести данные",
  "remoteSync.action.retry": "Повторить",
  "remoteSync.action.connect": "Подключить",
  "remoteSync.action.connecting": "Подключение…",
  "remoteSync.action.close": "Закрыть",
  "remoteSync.action.pushAll": "Отправить всё",
  "remoteSync.action.transferringAll": "Синхронизация всего…",
  "remoteSync.action.transferredAll": "Всё синхронизировано",
  "remoteSync.action.pushCategory": "Отправить: {category}",
  "remoteSync.action.clear": "Снять выделение",
  "remoteSync.action.transferring": "Синхронизация…",
  "remoteSync.action.transferAgain": "Синхронизировать снова",
  "remoteSync.action.stop": "Остановить",
  "remoteSync.dialog.title": "Синхронизация данных",
  "remoteSync.dialog.minimize": "Свернуть и продолжить синхронизацию",
  "remoteSync.minimized.pushing": "Синхронизация… Нажмите для просмотра",
  "remoteSync.minimized.failed": "Требуется внимание. Нажмите для просмотра",
  "remoteSync.minimized.finished":
    "Синхронизация завершена. Посмотреть результат",
  "remoteSync.minimized.restore": "Нажмите, чтобы открыть синхронизацию",
  "remoteSync.dialog.categories": "Что синхронизировать",
  "remoteSync.dialog.offline":
    "Устройство не в сети, поэтому действия недоступны. Список обновится автоматически, когда устройство вернётся в сеть.",
  "remoteSync.category.overview": "Обзор",
  "remoteSync.category.plugins": "Плагины",
  "remoteSync.category.subagents": "Субагенты",
  "remoteSync.category.skills": "Навыки",
  "remoteSync.category.mcp": "MCP-серверы",
  "remoteSync.category.commands": "Команды",
  "remoteSync.category.hooks": "Хуки",
  "remoteSync.category.empty":
    "На этом устройстве нет элементов для синхронизации",
  "remoteSync.category.loadFailed": "Не удалось загрузить: {error}",
  "remoteSync.overview.description":
    "Просмотр различий конфигурации между этим устройством и целевым.",
  "remoteSync.overview.column.category": "Категория",
  "remoteSync.overview.column.local": "Локально",
  "remoteSync.overview.column.remote": "Удалённо",
  "remoteSync.overview.loading": "Загрузка…",
  "remoteSync.overview.loadFailed": "Не удалось загрузить",
  "remoteSync.difference.matching": "Совпадает",
  "remoteSync.difference.changes": "Изменений: {count}",
  "remoteSync.selection.selectAll": "Выбрать все",
  "remoteSync.selection.empty": "Ничего не выбрано",
  "remoteSync.selection.summary": "Элементов к синхронизации: {count}",
  "remoteSync.selection.failed": "Ошибок: {count}",
  "remoteSync.version.pushSourceOlder": "Локальная версия старее",
  "remoteSync.version.contentDiffers": "Содержимое отличается",
  "remoteSync.operation.push": "Отправить",
  "remoteSync.operation.update": "Обновить",
  "remoteSync.operation.difference": "Различие",
  "remoteSync.operation.synced": "Синхронизировано",
  "remoteSync.blocked.sizeLimit":
    "Превышает лимит размера, синхронизация невозможна",
  "remoteSync.blocked.containsSymlink":
    "Содержит символьную ссылку, синхронизация невозможна",
  "remoteSync.blocked.targetSymlink":
    "Удалённый элемент — символьная ссылка, перезаписать его нельзя",
  "remoteSync.blocked.compatDirectory":
    "Удалённый элемент находится в каталоге совместимости ~/.agents, перезаписать его нельзя",
  "remoteSync.blocked.externalDirectory":
    "Удалённый плагин с тем же именем находится вне ~/.quin/plugins (например, рабочая копия для разработки), обновить его нельзя",
  "remoteSync.blocked.targetCompatConfig":
    "Удалённое устройство использует конфигурацию совместимости ~/.agents; отправка отключит её",
  "remoteSync.blocked.sourceRemoved":
    "Источник удалён, синхронизация невозможна",
  "remoteSync.blocked.remoteLatestMismatch":
    "Последняя версия из удалённого источника отличается от версии на этом устройстве",
  "remoteSync.blocked.crossMarketplaceDependency":
    "Зависит от плагина из другого маркетплейса. Зеркалирование не поддерживает зависимости между маркетплейсами",
  "remoteSync.blocked.unsupportedSource":
    "Этот тип источника нельзя синхронизировать",
  "remoteSync.item.conflict":
    "Удалённый элемент изменился. Обновите и повторите попытку.",
  "remoteSync.item.failed": "Ошибка синхронизации: {error}",
  "remoteSync.item.unknownError": "Неизвестная ошибка",
  "remoteSync.item.stopped": "Остановлено",
  "remoteSync.dependency.missingMcp":
    "На удалённом устройстве нет MCP: {names}",
  "remoteSync.dependency.missingSkills":
    "На удалённом устройстве нет навыков: {names}",
  "remoteSync.dependency.nameSeparator": ", ",
  "remoteSync.dependency.groupSeparator": "; ",
  "remoteSync.error.offline":
    "Устройство отключилось во время отправки. Отправка не завершена.",
  "remoteSync.error.preflightTimeout":
    "Истекло время проверки прав записи на удалённом устройстве. Ничего не записано.",
  "remoteSync.error.pushFailed": "Ошибка отправки: {error}",
  "remoteSync.category.providers": "Провайдеры моделей",
  "remoteSync.category.providers.warning":
    "Конфигурация моделей этого устройства является основной и после сохранения автоматически синхронизируется с удалённым устройством. API-ключи и состояние входа синхронизируются вместе с ней.",
  "remoteSync.overview.autoSync": "Автосинхронизация",
  "remoteSync.overview.syncFailed": "Ошибка синхронизации",
  "remoteSync.providers.empty":
    "На этом устройстве нет пользовательских провайдеров моделей",
  "remoteSync.providers.apiKey": "API Key {key}",
  "remoteSync.providers.status.noLane":
    "Синхронизируется автоматически после открытия проекта на этом устройстве",
  "remoteSync.providers.status.running": "Автоматическая синхронизация…",
  "remoteSync.providers.status.never":
    "Автоматическая синхронизация ещё не выполнялась",
  "remoteSync.providers.status.success":
    "Автоматически синхронизировано {time}",
  "remoteSync.providers.status.failed":
    "Автоматическая синхронизация не удалась {time}: {reason}",
  "remoteSync.providers.status.loadFailed":
    "Не удалось получить статус автоматической синхронизации",
  "remoteSync.providers.error.sourceReadFailed":
    "Не удалось прочитать локальную конфигурацию моделей",
  "remoteSync.providers.error.targetCallFailed":
    "Не удалось связаться с удалённым сервисом синхронизации",
  "remoteSync.providers.error.targetWriteFailed":
    "Удалённому устройству не удалось записать конфигурацию",
  "remoteSync.providers.error.targetRefreshFailed":
    "Удалённому устройству не удалось перезагрузить конфигурацию моделей",
  "remoteSync.providers.error.targetCommitFailed":
    "Удалённому устройству не удалось записать результат синхронизации",
  "remoteSync.providers.error.targetApplyFailed":
    "Удалённому устройству не удалось применить конфигурацию",
  "remoteSync.providers.error.capabilityUnavailable":
    "Удалённая версия не поддерживает синхронизацию конфигурации моделей",
  "remoteSync.providers.error.sessionUnavailable":
    "Удалённое подключение больше недоступно",
  "remoteSync.providers.error.hostExecutionFailed":
    "Синхронизацию не удалось выполнить на этом устройстве",
  "remoteSync.providers.error.unknown": "Неизвестная ошибка",
  "archives.nav": "Управление архивом",
  "archives.checking": "Проверка…",
  "archives.checkingProgress": "Проверка сеансов: {completed}/{total}…",
  "archives.checkingDescription":
    "Во время проверки ничего не удаляется. Отменить можно в любой момент, чтобы остановить дальнейшие проверки.",
  "archives.willDelete": "Будет удалено",
  "archives.deleteCount": "Удалить безвозвратно сеансов: {count}",
  "archives.willKeep": "Будет сохранено",
  "archives.cannotDelete": "Сейчас удалить нельзя",
  "archives.none": "Нет",
  "archives.deleteItem":
    "«{title}»: диалог, дочерних сеансов: {children}, история ввода и индексы, приватных файлов вложений или записей выполнения: {files}",
  "archives.keepAttachment":
    "Вложение {name}: на него ссылаются {referrers}; файл будет сохранён",
  "archives.previousReference": "ранее подтверждённые диалоги",
  "archives.keepShares":
    "Опубликованные ссылки общего доступа и общие копии остаются без изменений и доступны.",
  "archives.keepExternal":
    "Файлы рабочей области, Git/worktree, память и контрольные точки уровня каталога, экспорт, резервные копии и журналы приложения не затрагиваются этим удалением.",
  "archives.incomplete":
    "Удаление не подтверждено как завершённое. Повторите попытку; удалённое содержимое восстановить нельзя.",
  "archives.reason.running":
    "Есть незавершённая работа или ввод в очереди. Сначала остановите задачу и разберите её очередь.",
  "archives.reason.in-use":
    "Этот сеанс используется другим процессом. Закройте его там и повторите попытку.",
  "archives.reason.not-found":
    "Исходные данные сеанса не найдены. Ничего не удалено.",
  "archives.reason.not-archived":
    "Сеанс больше не находится в архиве. Ничего не удалено.",
  "archives.reason.changed":
    "Область удаления изменилась. Проверьте и подтвердите заново.",
  "archives.reason.unavailable":
    "Не удаётся безопасно проверить или удалить: хост недоступен, его версия не поддерживается или чтение не удалось. Устраните проблему и повторите попытку.",
  "archives.deletedResult":
    "«{title}» удалён безвозвратно; сохранено вложений, на которые есть ссылки: {count}.",
  "archives.localDevice": "Это устройство",
  "archives.title": "Архивные сеансы",
  "archives.deleteAll": "Удалить все",
  "archives.allProjects": "Все проекты",
  "archives.deleteFiltered": "Удалить отфильтрованные безвозвратно",
  "archives.empty": "Архивных сеансов нет",
  "archives.unarchive": "Разархивировать",
  "archives.working": "Обработка…",
  "archives.search": "Поиск архивных сеансов",
  "archives.clearSearch": "Очистить поиск",
  "archives.sortLabel": "Сортировка",
  "archives.sort.updated": "По времени обновления",
  "archives.sort.created": "По времени создания",
  "archives.projectLabel": "Проект",
  "archives.unclassified": "Без проекта",
  "archives.removedProject": "Удалённый проект",
  "archives.removed": "Удалён",
  "archives.count": "Сеансов: {count}",
  "archives.groupActions": "Действия с архивом для {name}",
  "archives.delete": "Удалить",
  "archives.deleteTask": "Удалить «{title}»",
  "archives.unarchiveAll": "Разархивировать все",
  "archives.showMore": "Показать ещё",
  "archives.deleteTitle": "Удалить архивные сеансы ({count})?",
  "archives.deleteDescription":
    "Будут удалены только сеансы из подтверждённого выбора. Восстановить их в приложении будет нельзя.",
  "archives.result":
    "Успешно: {succeeded}; с ошибкой: {failed}; пропущено из-за изменений: {skipped}",
  "archives.loadFailed": "Не удалось загрузить архивные сеансы",
  "archives.retry": "Повторить",
  "archives.loading": "Загрузка архивных сеансов…",
  "archives.noResults": "Подходящих архивных сеансов нет",
  "extensions.logs.title": "Журналы extension",
  "extensions.logs.launcherDescription":
    "Просмотр журналов extension и хоста extension в реальном времени.",
  "extensions.logs.sourceFilter": "Фильтр по источнику",
  "extensions.logs.levelFilter": "Фильтр по уровню",
  "extensions.logs.source.all": "Все источники",
  "extensions.logs.source.host": "Хост extension",
  "extensions.logs.level.all": "Все уровни",
  "extensions.logs.level.warn": "Предупреждения и ошибки",
  "extensions.logs.level.error": "Только ошибки",
  "extensions.logs.autoScroll": "Автопрокрутка до конца",
  "extensions.logs.copy": "Копировать журналы",
  "extensions.logs.copied": "Скопировано строк журнала: {count}",
  "extensions.logs.copyFailed": "Не удалось скопировать: {error}",
  "extensions.logs.clear": "Очистить представление",
  "extensions.logs.loading": "Загрузка журналов…",
  "extensions.logs.empty": "Журналов пока нет",
  "extensions.logs.noMatch": "Нет журналов, подходящих под фильтры",
  "extensions.launcher.title": "Extensions",
  "extensions.launcher.stopped": "Extension остановлены",
  "extensions.launcher.stoppedDescription":
    "Перезапуск прекращён после повторяющихся сбоев или зависаний.",
  "extensions.launcher.reload": "Перезагрузить",
  "extensions.nav.stopped": "Остановлено",
  "extensions.nav.badge.count": "Непрочитанных: {count}",
  "extensions.nav.badge.dot": "Новая активность",
  "extensions.notifications.title": "{plugin}: {title}",
  "extensions.state.failed": "Не удалось активировать",
  "extensions.state.invalid": "Недопустимый манифест",
  "extensions.state.incompatible": "Несовместимая версия",
  "extensions.state.reasonWithPath": "{path}: {reason}",
  "extensions.mention.denied": "Вызов инструмента плагина отклонён",
  "extensions.mention.failed": "Не удалось загрузить предложения",
  "extensions.view.title": "Представление extension",
  "extensions.view.loading": "Загрузка представления extension…",
  "extensions.view.hostNotRunning":
    "Extension не запущены. Представление откроется снова, когда они восстановятся.",
  "extensions.view.unavailable":
    "Это представление extension сейчас недоступно.",
  "extensions.view.unsupported":
    "Представления extension здесь не поддерживаются.",
  "extensions.view.failed":
    "Не удалось загрузить представление extension: {reason}",
  "extensions.grants.needsConsent": "Требуется разрешение",
  "extensions.grants.grant": "Предоставить",
  "extensions.grants.tier.sessions.read": "Чтение сеансов",
  "extensions.grants.tier.sessions.write": "Чтение и изменение сеансов",
  "extensions.grants.tier.sessions.fullAccess":
    "Чтение и изменение сеансов с полным доступом",
  "extensions.grants.tier.notifications": "Отправка системных уведомлений",
  "extensions.grants.dialog.titleRead": "Разрешить «{plugin}» читать сеансы?",
  "extensions.grants.dialog.titleWrite":
    "Разрешить «{plugin}» читать и изменять сеансы?",
  "extensions.grants.dialog.titleNotifications":
    "Разрешить «{plugin}» отправлять системные уведомления?",
  "extensions.grants.dialog.notificationsBody":
    "Системные уведомления: плагин может показывать системные уведомления, пока окно находится в фоне, с именем плагина перед заголовком. Не более 1 в минуту и 20 в день. Их можно отключить на странице сведений о плагине; пока системные уведомления выключены в настройках, ничего не показывается.",
  "extensions.grants.dialog.body":
    "Код extension выполняется в том же процессе, что и другие extension, без изоляции между ними. Технически любое включённое extension может использовать разрешения, предоставленные здесь. Включайте только плагины, которым доверяете.\n\nЧтение: заголовки, статус и полные диалоги всех сеансов, включая вывод инструментов. Запись: создание, ответвление, отправка сообщений, прерывание, переименование, открытие, архивирование и закрепление любого сеанса на этом компьютере. Если целевой сеанс работает в режиме полного доступа, сообщение от плагина заставит Agent выполнять инструменты напрямую.\n\nСеансы в проекте плагина: плагин также может одобрять или отклонять вызовы инструментов за вас, отвечать на вопросы Agent и переключать режим разрешений.\n\nДействия, запущенные плагином, показывают свой источник и записываются в журнал аудита.",
  "extensions.grants.dialog.fullAccessBody":
    "Полный доступ: плагин может переключать сеансы в своём проекте в режим полного доступа, и тогда Agent читает и записывает файлы, выполняет команды и использует сеть без запроса. Предоставляйте это только плагинам, которым доверяете.",
  "extensions.grants.grantedToast": "Предоставлено «{plugin}»",
  "extensions.grants.revokedToast": "Разрешения «{plugin}» отозваны",
  "extensions.grants.failedToast": "Не удалось обновить разрешение extension",
  "extensions.grants.holder": "«{plugin}» ({tiers})",
  "extensions.grants.enable.title": "Включить «{plugin}»?",
  "extensions.grants.enable.body":
    "Extension уже имеют разрешения на сеансы: {holders}.\n\nКод extension выполняется в том же процессе, что и другие extension, без изоляции между ними. После включения «{plugin}» его код тоже сможет использовать эти разрешения. Включайте только плагины, которым доверяете.",
  "extensions.grants.enable.bodyUnknown":
    "Не удалось проверить предоставленные разрешения на сеансы.\n\nКод extension выполняется в том же процессе, что и другие extension, без изоляции между ними. После включения «{plugin}» его код сможет использовать любое разрешение, предоставленное любому extension. Включайте только плагины, которым доверяете.",
  "extensions.grants.enable.confirm": "Включить",
  "extensions.activation.needsConfirmation": "Требуется подтверждение",
  "extensions.activation.description":
    "Код только что установленного extension, ещё не выполняется",
  "extensions.activation.review": "Просмотреть",
  "extensions.activation.dialog.title":
    "Активировать код extension «{plugin}»?",
  "extensions.activation.dialog.body":
    "Extension уже имеют разрешения на сеансы: {holders}.\n\n«{plugin}» только что установлен из магазина плагинов. Он содержит код extension, который ещё не выполняется. Код extension выполняется в том же процессе, что и другие extension, без изоляции между ними. После активации его код тоже сможет использовать эти разрешения. Активируйте только плагины, которым доверяете.\n\nЕсли оставить его неактивным, skill и MCP плагина продолжат работать.",
  "extensions.activation.dialog.bodyUnknown":
    "Не удалось проверить предоставленные разрешения на сеансы.\n\n«{plugin}» только что установлен из магазина плагинов. Он содержит код extension, который ещё не выполняется. Код extension выполняется в том же процессе, что и другие extension, без изоляции между ними. После активации его код сможет использовать любое разрешение, предоставленное любому extension. Активируйте только плагины, которым доверяете.\n\nЕсли оставить его неактивным, skill и MCP плагина продолжат работать.",
  "extensions.activation.allow": "Активировать",
  "extensions.activation.decline": "Оставить неактивным",
  "extensions.activation.allowedToast": "«{plugin}» активирован",
  "extensions.activation.declinedToast":
    "Код extension «{plugin}» не будет выполняться. Чтобы активировать его, отключите и снова включите плагин в настройках.",
  "extensions.activation.failedToast": "Не удалось обновить extension",
  "extensions.permissions.title": "Разрешения",
  "extensions.permissions.status.granted": "Предоставлено",
  "extensions.permissions.status.inactive": "Предоставлено (плагин отключён)",
  "extensions.permissions.revoke": "Отозвать",
  "extensions.permissions.note":
    "Технически любое включённое extension может использовать эти разрешения.",
  "extensions.permissions.recent": "Недавние действия",
  "extensions.permissions.recentEmpty": "Действий пока нет",
  "extensions.permissions.recentLoading": "Загрузка действий…",
  "extensions.permissions.action.grant": "Предоставлено: {tiers}",
  "extensions.permissions.action.revoke": "Отозвано: {tiers}",
  "extensions.permissions.action.notificationsOn":
    "Системные уведомления включены",
  "extensions.permissions.action.notificationsOff":
    "Системные уведомления выключены",
  "extensions.permissions.notifications": "Системные уведомления",
  "extensions.permissions.notificationsNote":
    "Если системные уведомления выключены в настройках, ничего не показывается, даже если здесь включено.",
  "extensions.permissions.action.other": "{capability}",
  "extensions.permissions.action.createSession": "Создан сеанс",
  "extensions.permissions.action.forkSession": "Сеанс ответвлён",
  "extensions.permissions.action.sendToSession": "Отправлено сообщение",
  "extensions.permissions.action.interruptSession": "Сеанс прерван",
  "extensions.permissions.action.renameSession": "Сеанс переименован",
  "extensions.permissions.action.openSession": "Открыт сеанс",
  "extensions.permissions.action.setSessionArchived":
    "Изменена архивация сеанса",
  "extensions.permissions.action.setSessionPinned":
    "Изменено закрепление сеанса",
  "extensions.permissions.action.resolveInteraction":
    "Дан ответ на подтверждение или вопрос",
  "extensions.permissions.action.setPermissionMode": "Изменён режим разрешений",
  "extensions.permissions.action.failed": "{action} (не удалось)",
  // 上游 v3.18 迁移新增：插件安装审批卡（plugin.discovery.*）与设置深度搜索/字体平滑（settings.search.*、settings.fontSmoothing*）。
  // 值取自上游官方译文，仅做品牌归一；ja/ko/ru 缺译时回落到英文（IntlProvider 按 key 回退）。
  "plugin.discovery.installAndEnable":
    "Установить и включить в этой рабочей области",
  "plugin.discovery.enableInWorkspace": "Включить в этой рабочей области",
  "plugin.discovery.workspaceInstall":
    "Установить плагин и включить его в этой рабочей области. Настройки других рабочих областей не изменятся. Может потребоваться настройка или авторизация.",
  "settings.search.results": "Результаты поиска",
  "settings.search.section": "Раздел настроек",
  "settings.fontSmoothing": "Сглаживание шрифта",
  "settings.fontSmoothingDescription":
    "Сглаживание в оттенках серого. Текст может выглядеть тоньше; результат зависит от дисплея.",
  "plugin.discovery.confirmTitle": "Рекомендация официального плагина",
  "plugin.discovery.official": "Официальный маркетплейс Quin",
  "plugin.discovery.install": "Установить",
  "plugin.discovery.enable": "Включить",
  "plugin.discovery.skip": "Пропустить",
  "plugin.discovery.workspaceEnable":
    "Включить этот плагин в текущей рабочей области.",
  "plugin.discovery.userInstall":
    "Плагины устанавливаются для текущего пользователя. Перед использованием может потребоваться настройка или авторизация.",
  "plugin.discovery.responseFailed":
    "Не удалось отправить выбор. Попробуйте снова.",
  ...requestSecurityMessagesRuRU,
  // 预装工具（Help → Preinstalled tools）：49 条，与上游同键名。
  "preinstalledTools.purpose.python":
    "Выполняет скрипты плагинов документов и предоставляет библиотеки для таблиц, Word и PDF",
  "preinstalledTools.purpose.qpdf":
    "Разделяет, объединяет, шифрует и восстанавливает PDF",
  "preinstalledTools.purpose.pandoc": "Читает содержимое документов Word",
  "preinstalledTools.purpose.poppler":
    "Преобразует страницы PDF в изображения и извлекает текст",
  "preinstalledTools.phase.queued":
    "Ожидание завершения подготовки других инструментов…",
  "preinstalledTools.update": "Обновить",
  "preinstalledTools.status.update-available": "Доступно обновление",
  "preinstalledTools.currentInfo": "Сейчас используется версия {current}.",
  "preinstalledTools.updateInfo":
    "Сейчас используется версия {current}. Для версии {version} потребуется скачать около {download} МБ и установить {installed} ГБ.",
  "preinstalledTools.delete": "Удалить",
  "preinstalledTools.deleteTitle": "Удалить {name}?",
  "preinstalledTools.deleteDescription":
    "Освободится около {size} ГБ дискового пространства.",
  "preinstalledTools.deleteNotice.python":
    "Пакеты Python, добавленные агентом, также будут удалены.",
  "preinstalledTools.deleteAutoNotice":
    "Если включена автоматическая предустановка, Quin Work загрузит его снова при следующем запуске.",
  "preinstalledTools.deleteCancel": "Отмена",
  "preinstalledTools.deletionBlocked":
    "{name} используется агентом. Повторите попытку позже.",
  "preinstalledTools.autoInstall": "Автоматическая предустановка",
  "preinstalledTools.entryOutOfSync":
    "Настройка сохранена, но ещё не применена. Повторите попытку.",
  "preinstalledTools.agentEnabled": "Агент использует предустановленную версию",
  "preinstalledTools.agentEnabledDescription":
    "Отключите, чтобы агент использовал {name}, уже установленный на этом компьютере.",
  "preinstalledTools.autoInstallDescription":
    "Подготавливает инструменты в фоне при запуске Quin Work. При отключении будущие автоматические загрузки прекращаются; установленные инструменты остаются доступны.",
  "preinstalledTools.remoteNotice":
    "Открыто удалённое рабочее пространство. Этот диалог управляет этим компьютером и не устанавливает инструменты на удалённое устройство.",
  "preinstalledTools.download": "Скачать",
  "preinstalledTools.cancel": "Отменить загрузку",
  "preinstalledTools.retry": "Повторить",
  "preinstalledTools.commandFailed":
    "Не удалось выполнить операцию. Повторите попытку.",
  "preinstalledTools.title": "Предустановленные инструменты",
  "preinstalledTools.description":
    "Эти инструменты устанавливаются на этот компьютер для работы с документами.",
  "preinstalledTools.purpose.libreoffice":
    "Для преобразования документов и презентаций в PDF и пересчёта формул в таблицах",
  "preinstalledTools.loading": "Загрузка…",
  "preinstalledTools.loadFailed":
    "Не удалось запустить предустановленные инструменты. Перезапустите Quin Work и повторите попытку. Если проблема сохраняется, сообщите через «Справка → Экспорт журналов».",
  "preinstalledTools.unavailable":
    "Эта версия пока не предоставляет этот инструмент.",
  "preinstalledTools.readyInfo": "Версия {version} · используется {size} ГБ",
  "preinstalledTools.downloadInfo": "Загрузка {loaded} / {total} МБ",
  "preinstalledTools.sizeInfo":
    "Скачать около {download} МБ; после установки {installed} ГБ",
  "preinstalledTools.status.not-installed": "Не установлено",
  "preinstalledTools.status.preparing": "Подготовка",
  "preinstalledTools.status.ready": "Готово",
  "preinstalledTools.status.failed": "Ошибка подготовки",
  "preinstalledTools.phase.verifying": "Проверка файлов…",
  "preinstalledTools.phase.extracting": "Распаковка…",
  "preinstalledTools.phase.checking": "Проверка запуска инструмента…",
  "preinstalledTools.error.network":
    "Не удаётся подключиться к серверу загрузки. Проверьте сеть или настройки прокси.",
  "preinstalledTools.error.interrupted":
    "Загрузка прервана. Повторите попытку.",
  "preinstalledTools.error.disk-space":
    "Недостаточно места на диске. Требуется около {size} ГБ свободного пространства.",
  "preinstalledTools.error.checksum":
    "Загруженный файл повреждён. Повторите попытку.",
  "preinstalledTools.error.extract":
    "Не удалось распаковать. Повторите попытку.",
  "preinstalledTools.error.runtime":
    "Инструмент не может работать на этом компьютере. Сообщите об этом через «Справка → Экспорт журналов».",
  "preinstalledTools.error.unsupported": "Эта система пока не поддерживается.",
  // 会议助手（P1）：入口、录制控制、字幕与降级提示。
  "meeting.title": "Помощник встреч",
  "meeting.template.general": "Общая встреча",
  "meeting.template.general.description": "Стандартный стиль, структура по содержанию.",
  "meeting.template.decision": "Решение",
  "meeting.template.decision.description": "Темы, варианты и итоговые решения.",
  "meeting.template.brainstorm": "Мозговой штурм",
  "meeting.template.brainstorm.description": "Собирайте идеи, не спешите с выводами.",
  "meeting.template.standup": "Ежедневный стендап",
  "meeting.template.standup.description": "Вчера, сегодня, препятствия.",
  "meeting.template.kickoff": "Запуск проекта",
  "meeting.template.kickoff.description": "Цели, рамки, роли, этапы.",
  "meeting.template.requirements-review": "Ревью требований",
  "meeting.template.requirements-review.description": "Контекст, рамки, выводы.",
  "meeting.template.tech-review": "Техническое ревью",
  "meeting.template.tech-review.description": "Предложение, риски, замечания.",
  "meeting.template.retrospective": "Ретроспектива",
  "meeting.template.retrospective.description": "Что хорошо, что улучшить, следующие шаги.",
  "meeting.template.customer-visit": "Визит к клиенту / продажи",
  "meeting.template.customer-visit.description": "Потребности, возражения, follow-up.",
  "meeting.template.business-review": "Обзор бизнеса",
  "meeting.template.business-review.description": "Ключевые метрики, проблемы, решения.",
  "meeting.template.training": "Обучение / конспект курса",
  "meeting.template.training.description": "Ключевые пункты, примеры, упражнения.",
  "meeting.template.podcast": "Интервью / подкаст",
  "meeting.template.podcast.description": "Ход беседы, взгляды, цитаты.",
  "meeting.template.weekly.description": "Повестка, прогресс, решения, задачи.",
  "meeting.template.interview.description": "Оценка кандидата, вопросы и выводы.",
  "meeting.template.one-on-one.description": "Личная обратная связь, цели, шаги.",
  "meeting.template.free.description": "Структура по содержанию.",
  "meeting.filter.unarchived": "Неархивные",
  "meeting.filter.archived": "Архивные",
  "meeting.groups.title": "Группы",
  "meeting.groups.ungrouped": "Без группы",
  "meeting.groups.create": "Новая группа",
  "meeting.groups.namePlaceholder": "Имя группы",
  "meeting.groups.confirm": "Создать группу",
  "meeting.action.more": "Другие действия",
  "meeting.action.moveToGroup": "Переместить в группу",
  "meeting.action.rename": "Переименовать",
  "meeting.action.archive": "В архив",
  "meeting.action.unarchive": "Из архива",
  "meeting.renamePlaceholder": "Название встречи",
  "meeting.listening": "Прослушивание…",
  "meeting.ask.title": "Спросить ИИ",
  "meeting.ask.placeholder": "Спросите о встрече…",
  "meeting.ask.send": "Спросить",
  "meeting.ask.empty": "Спросите ИИ о встрече — ответы основаны только на транскрипте.",
  "meeting.ask.failed": "Не удалось спросить: {error}",
  "meeting.summary.notFoundHint": "Эндпоинт модели вернул 404: проверьте API URL и имя модели в Настройки › Настройки моделей (OpenAI-совместимый URL DeepSeek — https://api.deepseek.com/v1).",
  "meeting.description": "Субтитры и конспект · звук не сохраняется",

  "meeting.filter.label": "Статус встречи",
  "meeting.filter.all": "Все",
  "meeting.filter.active": "Активные",
  "meeting.filter.ended": "Завершённые",
  "meeting.list.today": "Сегодня",
  "meeting.list.yesterday": "Вчера",
  "meeting.engine.checking": "Проверка речевого движка…",
  "meeting.engine.ready": "Речевой движок готов",
  "meeting.engine.missing": "Распознавание речи не готово — без субтитров",
  "meeting.todos.createTask": "Добавить как задачу",
  "meeting.export": "Экспорт",
  "meeting.export.markdown": "Markdown (.md)",
  "meeting.export.docx": "Word (.doc)",
  "meeting.export.pdf": "PDF",
  "meeting.export.srt": "Субтитры SRT (.srt)",
  "meeting.export.vtt": "Субтитры WebVTT (.vtt)",
  "meeting.export.saved": "Экспортировано",
  "meeting.export.failed": "Не удалось экспортировать: {error}",
  "meeting.summary.title": "Конспект",
  "meeting.summary.todos": "Задачи",
  "meeting.summary.generate": "Создать конспект",
  "meeting.summary.regenerate": "Создать заново",
  "meeting.summary.empty": "Конспекта пока нет. После создания нажмите на отметку времени, чтобы вернуться к транскрипту.",
  "meeting.summary.noModel": "Модель не настроена. Настройте в Настройки › Провайдеры моделей.",
  "meeting.summary.failed": "Не удалось создать: {error}",
  "meeting.summary.templateLabel": "Шаблон конспекта",
  "meeting.summary.recordingHint": "Создать конспект можно после окончания встречи.",
  "meeting.summary.model": "Модель: {model}",
  "meeting.template.weekly": "Еженедельная встреча",
  "meeting.template.interview": "Заметки с интервью",
  "meeting.template.one-on-one": "1:1",
  "meeting.template.free": "Свободные заметки",
  "meeting.todos.empty": "Задач пока нет. Они извлекаются вместе с конспектом.",
  "meeting.todos.owner": "Ответственный: {owner}",
  "meeting.todos.due": "Срок: {due}",
  "meeting.todos.seek": "К транскрипту",
  "meeting.detect.prompt": "\"{app}\" использует микрофон. Начать запись этой встречи?",
  "meeting.detect.start": "Начать прослушивание",  "meeting.start": "Начать прослушивание",
  "meeting.search.placeholder": "Поиск встреч",
  "meeting.list.empty": "Встреч пока нет",
  "meeting.list.segmentCount": "{count} фрагментов",
  "meeting.list.hasSummary": "Есть конспект",
  "meeting.status.recording": "Идёт запись",
  "meeting.status.paused": "Пауза",
  "meeting.status.ended": "Завершена",
  "meeting.pause": "Пауза",
  "meeting.resume": "Продолжить",
  "meeting.end": "Остановить и сохранить",
  "meeting.delete": "Удалить встречу",
  "meeting.deleteConfirmShort": "Подтвердить",
  "meeting.capture.localActive": "Микрофон: запись",
  "meeting.capture.localIdle": "Микрофон: нет звука",
  "meeting.capture.remoteActive": "Системный звук: запись",
  "meeting.capture.remoteIdle": "Системный звук: нет звука",
  "meeting.capture.engineMissing": "Распознавание речи не готово; субтитры не создаются (включите локальную транскрипцию в Настройки › Голос или отметьте «Распознавание речи (ASR)» в Настройки › Модели)",
  "meeting.capture.systemAudioDegraded": "Системный звук не записывается (права или ограничение платформы); только микрофон",
  "meeting.detail.waitingSegments": "Ожидание речи…",
  "meeting.detail.noSegments": "У этой встречи пока нет субтитров.",
  "meeting.empty.title": "Встреч пока нет",
  "meeting.empty.description": "Нажмите «Начать прослушивание», чтобы записать микрофон и системный звук. Звук обрабатывается локально и не сохраняется.",
  "meeting.source.local": "Локально",
  "meeting.source.remote": "Удалённо",
  "meeting.error.unsupported": "Помощник встреч не поддерживается в этой версии.",
  "meeting.error.micUnavailable": "Нет доступа к микрофону. Проверьте системные разрешения.",
  "meeting.error.startFailed": "Не удалось начать запись.",
  "meeting.speaker.remoteLabel": "Удалённо · {name}",
  "meeting.speaker.rename": "Переименовать",
  "meeting.speaker.namePlaceholder": "Введите имя говорящего",
  "meeting.speaker.mergeInto": "Объединить с…",
  "meeting.speaker.assignSegment": "Переназначить эту реплику",
  "meeting.speaker.assignNone": "Не распознано (показывать только удалённо)",
  "meeting.speaker.guessBadge": "Предположение ИИ: {name}",
  "meeting.speaker.guessReject": "Это не он(а)",
  "meeting.speaker.guessTitle": "Имя от ИИ",
  "meeting.speaker.guessRunning": "Угадываю имя…",
  "meeting.speaker.libraryLinked": "Голосовая библиотека: {name}",
  "meeting.speaker.librarySuggestion": "Похоже на «{name}» из голосовой библиотеки",
  "meeting.speaker.libraryUse": "Это он(а)",
  "meeting.speaker.libraryDismiss": "Игнорировать",
  "meeting.speaker.libraryRegister": "Запомнить этот голос",
  "meeting.speaker.libraryRegisterTitle": "Запомнить этот голос",
  "meeting.speaker.libraryRegisterConfirm": "Будет сохранён только вектор голосового отпечатка этого голоса на этом устройстве (аудио не сохраняется и не синхронизируется с облаком), чтобы в дальнейшем автоматически узнавать этого говорящего.",
  "meeting.speaker.libraryRegisterName": "Сохранить как имя",
  "meeting.speaker.libraryRemove": "Удалить отпечаток голоса",
  "meeting.speaker.managerTitle": "Говорящие",
  "meeting.speaker.searchPlaceholder": "Поиск говорящих",
  "meeting.speaker.undo": "Отменить последний шаг",
  "meeting.speaker.anonymous": "Анонимно в этой встрече",
  "meeting.speaker.anonymousHint": "Показывать только «Говорящий N», без имён",
  "meeting.speaker.empty": "Удалённые говорящие пока не распознаны",
  "meeting.speaker.librarySection": "Запомненные голоса",
  "meeting.speaker.libraryEmpty": "Пока нет запомненных голосов",
  "meeting.segment.edit": "Редактировать текст",
  "meeting.segment.save": "Сохранить",
  "meeting.segment.cancel": "Отмена",
  "meeting.segment.remove": "Удалить эту реплику",
  "meeting.autoEnd.prompt": "Приложение встречи завершило звонок; запись автоматически остановится через {seconds} с",
  "meeting.autoEnd.keep": "Продолжить запись",
  "launcher.capture.history": "История снимков экрана",
  "launcher.capture.historyEmpty": "История снимков экрана пуста",
  "launcher.capture.historyDelete": "Удалить запись",
  "launcher.capture.onboardingTitle": "Отдельный инструмент снимков экрана",
  "launcher.capture.onboardingBody": "Потяните, чтобы выделить область · выберите инструмент разметки · Esc выходит по шагам; сохранение и копирование настраиваются в Настройки › Снимок экрана.",
  "launcher.capture.historyLoadFailed": "Не удалось загрузить историю снимков экрана",
  "launcher.capture.scrollRunning": "Прокруточный снимок… захвачено кадров: {frames}",
  "launcher.capture.scrollStop": "Остановить",
  "launcher.capture.scrollResult": "Длинное изображение готово",
  "launcher.capture.scrollDiscard": "Отбросить",
  "settings.recording.format.mp4": "MP4 (H.264 + AAC)",
  "settings.recording.format.gif": "Анимированный GIF",
  "settings.recording.format.apng": "Анимированный APNG",
  "settings.recording.format.webp": "Анимированный WebP",
  "launcher.suggest.projectTitle": "Сменить проект",
  "launcher.suggest.slashHint": "Слэш-команды разбираются агентом рабочей области: введите полную команду и нажмите Enter (например, /compact)",
  "launcher.capture.foregroundWindow": "Активное окно",
  "launcher.capture.fullscreen": "Весь экран",
  "pinManager.title": "Менеджер закреплённых",
  "pinManager.selectAll": "Выбрать все",
  "pinManager.selectNone": "Снять выбор",
  "pinManager.copySelected": "Копировать выбранные",
  "pinManager.saveSelected": "Сохранить выбранные",
  "pinManager.closeSelected": "Закрыть выбранные",
  "pinManager.closeOne": "Закрыть",
  "pinManager.empty": "Нет открытых закреплённых",
  "pinManager.savedCount": "Сохранено закреплённых: {count}",
  "pinManager.copiedCount": "Скопировано закреплённых: {count}",
  "launcher.capture.color": "Цвет",
  "launcher.composer.projectSwitchHint": "Выбрать проект · ▲▼ для переключения",
  "launcher.composer.attachHint": "Добавить вложение {shortcut}",
  "launcher.composer.dictationHint": "Голосовой ввод — удерживайте {shortcut}",
  "launcher.dragCaptureHint": "Потяните для снимка экрана",
  "chat.placeholder.voiceHotkeyHint": ", или нажмите {hotkey} для голосового ввода",
  "chat.composer.voice.hintLabel": "Голосовой ввод",
  "bots.botTokenDescription.discord": "Интеграция с ботами Discord запланирована.",
  "bots.botTokenDescription.wecom": "Интеграция с ботами WeCom запланирована.",
  "bots.feishuRegistration.success": "Регистрация выполнена",
  "browser.design.edit.appearance": "Внешний вид",
  "browser.design.edit.background": "Фон",
  "browser.design.edit.borderRadius": "Радиус скругления",
  "browser.design.edit.color": "Цвет",
  "browser.design.edit.content": "Содержимое",
  "browser.design.edit.fill": "Заливка",
  "browser.design.edit.fontSize": "Размер шрифта",
  "browser.design.edit.fontWeight": "Насыщенность шрифта",
  "browser.design.edit.kind.button": "Кнопка",
  "browser.design.edit.kind.container": "Контейнер",
  "browser.design.edit.kind.heading": "Заголовок",
  "browser.design.edit.kind.image": "Изображение",
  "browser.design.edit.kind.link": "Ссылка",
  "browser.design.edit.kind.text": "Текст",
  "browser.design.edit.opacity": "Непрозрачность",
  "browser.design.edit.paddingBottom": "Нижний отступ",
  "browser.design.edit.paddingLeft": "Левый отступ",
  "browser.design.edit.paddingRight": "Правый отступ",
  "browser.design.edit.paddingTop": "Верхний отступ",
  "browser.design.edit.parent": "Выбрать родительский элемент",
  "browser.design.edit.typography": "Типографика",
  "browser.design.edit.weight.300": "Светлый (300)",
  "browser.design.edit.weight.400": "Обычный (400)",
  "browser.design.edit.weight.500": "Средний (500)",
  "browser.design.edit.weight.600": "Полужирный (600)",
  "browser.design.edit.weight.700": "Жирный (700)",
  "browser.design.edit.weight.800": "Очень жирный (800)",
  "browser.design.inspector.close": "Закрыть инспектор дизайна",
  "browser.design.inspector.empty": "Выберите элемент на странице, чтобы изменить его стили.",
  "browser.design.inspector.height": "Высота",
  "browser.design.inspector.layout": "Макет",
  "browser.design.inspector.selectedCount": "Выбрано элементов: {count}",
  "browser.design.inspector.title": "Инспектор дизайна",
  "browser.design.inspector.width": "Ширина",
  "browser.design.source.notMatched": "Не удалось найти исходное расположение этого элемента.",
  "browser.design.source.pageUnavailable": "Эту страницу нельзя редактировать.",
  "browser.design.source.unreadable": "Не удалось прочитать исходный файл.",
  "browser.design.variables": "Переменные страницы",
  "browser.design.variables.empty": "Переменные страницы не найдены.",
  "browser.design.edit.align.left": "Выровнять по левому краю",
  "browser.design.edit.align.center": "Выровнять по центру",
  "browser.design.edit.align.right": "Выровнять по правому краю",
  "browser.design.edit.customColor": "Пользовательский цвет",
  "browser.design.edit.pageColors": "Цвета страницы",
  "browser.design.source.changed": "Исходный файл изменён в другом месте. Перезагрузите и повторите попытку.",
  "browser.design.source.notFound": "Исходный файл не найден.",
  "browser.design.source.undoUnavailable": "Нет изменений для отмены.",
  "browser.design.source.writeFailed": "Не удалось записать изменение в исходный файл.",
  "chat.contextOptimization.completedAuto": "Разговор автоматически оптимизирован",
  "chat.previewCards.copyLink": "Копировать ссылку",
  "chat.previewCards.openFileFailed": "Не удалось открыть этот файл",
  "chat.previewCards.openWith": "Открыть с помощью…",
  "chat.previewCards.previewInSidePane": "Предпросмотр в боковой панели",
  "chat.remoteFolder.confirm": "Использовать эту папку",
  "chat.remoteFolder.restored": "Восстановлено: {project} на {device}",
  "chat.remoteFolder.unresolved": "Не найден проект, соответствующий этой папке.",
  "chat.selections.commentAddTitle": "Добавить комментарий",
  "chat.selections.commentDelete": "Удалить комментарий",
  "chat.selections.commentDeleted": "Комментарий удалён",
  "chat.selections.commentEditHint": "Enter — сохранить · Esc — отмена",
  "chat.selections.commentEditSave": "Сохранить",
  "chat.selections.commentEditTitle": "Редактировать комментарий",
  "chat.selections.commentHint": "Enter — сохранить · Shift+Enter — новая строка",
  "chat.selections.commentPlaceholder": "Напишите комментарий…",
  "chat.selections.commentSave": "Комментировать",
  "chat.selections.commentUndo": "Отменить",
  "chat.statusPanel.viewAllChanges": "Показать все изменения",
  "chat.target.elapsed": "Прошло {duration}",
  "chat.toolCall.fallback.error": "Ошибка",
  "chat.toolCall.fallback.noResult": "Нет результата",
  "chat.toolCall.fallback.waiting": "Ожидание результата…",
  "chat.toolCall.kind.webFetch": "Загрузка веб-страницы",
  "chat.toolCall.session.accepted": "Принято",
  "chat.toolCall.session.attention": "Требует внимания",
  "chat.toolCall.session.cancelled": "Отменено",
  "chat.toolCall.session.completed": "Завершено",
  "chat.toolCall.session.count": "Сеансов: {count}",
  "chat.toolCall.session.empty": "Сеансы не найдены.",
  "chat.toolCall.session.failed": "Ошибка",
  "chat.toolCall.session.found": "Найдено сеансов: {count}",
  "chat.toolCall.session.idle": "Простаивает",
  "chat.toolCall.session.message": "Сообщение",
  "chat.toolCall.session.messages": "Сообщения",
  "chat.toolCall.session.more": "Есть дополнительные результаты.",
  "chat.toolCall.session.noMessages": "Нет сообщений.",
  "chat.toolCall.session.noResult": "Нет результата",
  "chat.toolCall.session.partial": "Некоторые источники не удалось проверить.",
  "chat.toolCall.session.pending": "В ожидании",
  "chat.toolCall.session.queued": "В очереди",
  "chat.toolCall.session.rejected": "Отклонено",
  "chat.toolCall.session.result": "Результат",
  "chat.toolCall.session.running": "Выполняется",
  "chat.toolCall.session.scope": "Область поиска",
  "chat.toolCall.session.sessions": "Сеансы",
  "chat.toolCall.session.stopped": "Остановлено",
  "chat.toolCall.session.target": "Цель",
  "chat.toolCall.session.textResult": "Текстовый результат",
  "chat.toolCall.session.timedOut": "Время ожидания истекло",
  "chat.toolCall.session.unknown": "Неизвестно",
  "chat.toolCall.session.unknownSession": "Неизвестный сеанс",
  "chat.toolCall.session.waitEnded": "Ожидание завершено",
  "chat.toolCall.session.waitingResult": "Ожидание результата…",
  "chat.toolCall.session.ListSessions": "Список сеансов",
  "chat.toolCall.session.ReadSession": "Прочитать сеанс",
  "chat.toolCall.session.SendToSession": "Отправить в сеанс",
  "chat.toolCall.session.WaitSessions": "Ожидать сеансы",
  "chat.toolCall.session.ListSessions.running": "Получение списка сеансов",
  "chat.toolCall.session.ReadSession.running": "Чтение сеанса",
  "chat.toolCall.session.SendToSession.running": "Отправка в сеанс",
  "chat.toolCall.session.WaitSessions.running": "Ожидание сеансов",
  "chat.toolCall.session.role.user": "Пользователь",
  "chat.toolCall.session.role.assistant": "Ассистент",
  "chat.toolCall.session.role.system": "Система",
  "chat.toolCall.session.role.tool": "Инструмент",
  "common.gotIt": "Понятно",
  "common.hoursAgo": "{count} ч назад",
  "common.justNow": "Только что",
  "common.minutesAgo": "{count} мин назад",
  "common.saveChanges": "Сохранить изменения",
  "common.yesterday": "Вчера",
  "composer.inputPrediction.acceptHint": "Нажмите Tab, чтобы принять",
  "conversationShare.disclosure.scope.generated": "Сгенерированное содержимое: файлы, изображения и артефакты, созданные во время задачи",
  "conversationShare.disclosure.scope.tools": "Вызовы инструментов и их результаты",
  "directoryBrowser.errorUnavailable": "Этот каталог недоступен.",
  "directoryBrowser.opening": "Открытие…",
  "git.branchComparison.noCommonHistory.helpBody": "У текущей ветки нет общей базовой фиксации с {upstream}, поэтому Git не может вычислить сравнение.",
  "imageEditor.arrow": "Стрелка",
  "imageEditor.ellipse": "Эллипс",
  "imageEditor.pen": "Перо",
  "imageEditor.rectangle": "Прямоугольник",
  "imageEditor.select": "Выбор",
  "imageEditor.text": "Текст",
  "onboarding.stepDescription.agentsFile": "Просмотрите и выберите инструкции AGENTS.md для переноса.",
  "preview.image.actionFailed": "Не удалось выполнить действие. Повторите попытку.",
  "preview.image.saveAndChooseApp": "Сохранить и выбрать приложение",
  "preview.image.saveAndOpen": "Сохранить и открыть",
  "resourceManager.storage.confirmDescription.config": "Здесь хранятся настройки, учётные данные, память и файлы рабочей области; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.devTraces": "Здесь хранятся записи протоколов разработки и устаревшая диагностика; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.exports": "Здесь хранятся экспортированные пакеты журналов и вложения отзывов; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.logs": "Здесь хранятся журналы приложения и агента, а также отчёты о сбоях; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.modelTrajectory": "Здесь хранятся полные записи запросов и ответов модели для просмотра траектории; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.other": "Здесь хранятся неклассифицированные файлы и устаревшие копии после смены каталога данных; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.runtimes": "Здесь хранятся встроенные среды выполнения агента, компоненты Computer Use и плагины; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.sessionStore": "Здесь хранятся индекс задач, снимки сеансов и контрольные точки; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.subagentTranscripts": "Здесь хранятся полные журналы разговоров субагентов; удаление нельзя отменить.",
  "resourceManager.storage.confirmDescription.toolOutputs": "Здесь хранятся архивные результаты инструментов, вывод команд, кэш изображений и временные файлы; удаление нельзя отменить.",
  "settings.evolution.evidence": "Доказательства",
  "settings.machine.unknownRemote": "Неизвестное устройство",
  "settings.mcp.failureAdvice.coding_plan_required": "Приобретите или настройте Coding Plan для этой учётной записи, затем обновите статус.",
  "settings.mcp.failureAdvice.not_authenticated": "Войдите в Quin Work, затем обновите статус.",
  "settings.mcp.failureAdvice.official_origin_untrusted": "Проверьте URL сервера MCP. Используйте доверенный официальный адрес или обновите конфигурацию сервера, затем обновите статус.",
  "settings.mcpServers.import.mode.copy": "Копировать",
  "settings.mcpServers.import.mode.copy.description": "Скопируйте определение сервера MCP в Quin Work. Последующие изменения в конфигурации внешнего агента не будут синхронизироваться автоматически.",
  "settings.mcpServers.import.mode.symlink": "Симлинк",
  "settings.mcpServers.import.mode.symlink.description": "Создайте ссылку на каталог конфигурации внешнего агента. Quin Work будет отслеживать последующие изменения источника, но сервер MCP зависит от доступности этого пути.",
  "settings.mcpServers.import.modeHelp": "Справка по режиму импорта",
  "settings.mcpServers.import.modeLabel": "Режим импорта",
  "settings.mcpServers.import.skipReason.targetExists": "Цель уже существует",
  "settings.modelProvider.modelMetadata.invalid.inputFormat": "Требуется текстовый ввод",
  "settings.scope.deviceConnecting": "Подключение к {device}…",
  "settings.scope.deviceOffline": "{device} не в сети",
  "settings.scope.localDevice": "Этот компьютер",
  "sourceServer.restartCompletedToast": "{source} перезапущен и переподключён.",
  "sourceServer.restartFailedToast": "Не удалось перезапустить {source}. Проверьте журнал в разделе «Удалённые устройства» и повторите попытку.",
  "sourceServer.stopCompletedToast": "{source} остановлен.",
  "sourceServer.stopFailedToast": "Не удалось остановить {source}. Проверьте журнал в разделе «Удалённые устройства» и повторите попытку.",
  "sourceServer.reinstallCompletedToast": "{source} переустановлен и переподключён.",
  "sourceServer.reinstallFailedToast": "Не удалось переустановить {source}. Проверьте журнал в разделе «Удалённые устройства» и повторите попытку.",
  "ssh.validation.hostRequired": "Укажите хост",
  "ssh.validation.port": "Порт должен быть от 1 до 65535",
  "ssh.validation.usernameRequired": "Укажите имя пользователя",
  "taskList.managedWorktreeLabel": "Управляемое рабочее дерево",
  "webRemoteControl.switchDevice": "Сменить устройство",
  "webRemoteControl.unnamedDevice": "Устройство без имени",
  "workspaceSidebar.manageDevice": "Управление устройством",
  "workspaceSidebar.openProjectHint": "Откройте проект, чтобы начать работу на этом устройстве.",
  "workspaceSidebar.reconnectProjectHint": "Переподключитесь, чтобы открыть проекты на этом устройстве.",
  "workspaceSidebar.recoveringAutomaticAttempt": "Автоматическое переподключение ({attempt}/{limit})",
};

export default ruRU;
