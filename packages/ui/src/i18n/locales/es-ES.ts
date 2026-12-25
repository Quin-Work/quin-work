/** es-ES translations（上游共享键 + Quin 自研键全量译文；待译基线已清空，缺键仍按 en-US 回落） */
const esES: Record<string, string> = {
  // 设置页：启动器 / 截图 / OCR / 录屏。
  "settings.launcher.title": "Lanzador",
  "settings.launcher.enabled": "Activar el atajo global del lanzador",
  "settings.launcher.enabledHint": "Si lo desactivas, el atajo de invocación deja de responder; el dictado y la captura dentro de la cápsula siguen disponibles.",
  "settings.launcher.hotkeyUnavailable.accessibility": "El atajo no está activo: activa el permiso de Accesibilidad para Quin Work",
  "settings.launcher.hotkeyUnavailable.other": "No se pudo registrar el atajo; puede estar en uso por otra aplicación",
  "settings.launcher.hotkeyUnavailable.openSettings": "Abrir Ajustes del Sistema",
  "settings.launcher.hotkeyUnavailable.retry": "Comprobar de nuevo",
  "settings.launcher.hotkeyUnavailable.tapOnly": "Mantener pulsado para dictar no está disponible aquí; este atajo solo admite pulsación breve para invocar",
  "settings.launcher.shortcut": "Atajo de invocación",
  "settings.launcher.shortcutHint": "Déjalo vacío para no registrar un atajo global. Predeterminado: {default}.",
  "settings.launcher.sound": "Sonidos de aviso",
  "settings.launcher.soundHint": "Reproduce sonidos originales al completar tareas, al copiar, al disparar la captura, al dictar y al iniciar o detener la grabación.",
  "settings.launcher.captureNote": "Captura arrastrando",
  "settings.launcher.captureNoteHint": "Haz clic en el botón de cámara o arrastra dentro del lanzador para capturar y adjuntar.",
  "settings.launcher.captureNoteValue": "Integrado",
  "settings.screenshot.title": "Captura de pantalla",
  "settings.screenshot.enabled": "Activar herramienta de captura de pantalla independiente",
  "settings.screenshot.enabledHint": "Si lo desactivas, se libera el atajo independiente de captura de pantalla; la captura arrastrando dentro del lanzador no se ve afectada.",
  "settings.screenshot.shortcut": "Atajo de captura de pantalla",
  "settings.screenshot.shortcutHint": "Déjalo vacío para no registrar el atajo global de captura de pantalla; predeterminado F1.",
  "settings.screenshot.delay": "Retardo de captura (segundos)",
  "settings.screenshot.delayHint": "Cuenta atrás antes de congelar la pantalla para la captura independiente; 0 captura de inmediato.",
  "settings.screenshot.saveDir": "Carpeta de guardado",
  "settings.screenshot.saveDirHint": "Si se deja vacío, se guarda en la carpeta Imágenes del sistema.",
  "settings.screenshot.saveDirPlaceholder": "Carpeta Imágenes del sistema",
  "settings.screenshot.template": "Plantilla de nombre de archivo",
  "settings.screenshot.templateHint": "Admite los marcadores YYYY, MM, DD, HH, mm, ss.",
  "settings.screenshot.format": "Formato de imagen",
  "settings.screenshot.formatHint": "El codificador WebP aún no está disponible; actualmente solo se pueden guardar PNG y JPEG.",
  "settings.screenshot.formatWebpUnavailable": "WebP (codificador aún no disponible)",
  "settings.screenshot.format.png": "PNG",
  "settings.screenshot.format.jpeg": "JPEG",
  "settings.screenshot.quality": "Calidad de imagen",
  "settings.screenshot.qualityValue": "Calidad {value}",
  "settings.screenshot.afterCopy": "Acción tras copiar",
  "settings.screenshot.afterCopyHint": "Comportamiento predeterminado después de copiar una captura de pantalla independiente.",
  "settings.screenshot.afterCopy.exit": "Copiar y salir",
  "settings.screenshot.afterCopy.pin": "Copiar y fijar en pantalla",
  "settings.screenshot.afterCopy.save": "Copiar y guardar",
  "settings.screenshot.afterCopy.silent": "Copiar y salir sin avisar",
  "settings.screenshot.afterCopy.launcher": "Copiar y abrir el lanzador",
  "settings.screenshot.scrollInterval": "Intervalo de captura con desplazamiento (ms)",
  "settings.screenshot.scrollIntervalHint": "Intervalo entre el desplazamiento y la captura; de 20 a 2000 ms.",
  "settings.screenshot.scrollIncludeToolbar": "Incluir la barra de herramientas en la captura con desplazamiento",
  "settings.screenshot.scrollIncludeToolbarHint": "De forma predeterminada, la barra de herramientas de captura no se incluye en la imagen larga.",
  "settings.screenshot.historyMaxItems": "Elementos máximos del historial",
  "settings.screenshot.historyMaxDays": "Días máximos del historial",
  "settings.screenshot.scrollNote": "Captura con desplazamiento",
  "settings.screenshot.scrollNoteHint": "La captura con desplazamiento requiere inyección de rueda del sistema; la versión actual avisa claramente de que aún no es compatible.",
  "settings.screenshot.scrollNoteValue": "Aún no disponible",
  "settings.ocr.title": "OCR",
  "settings.ocr.mode": "Modo de reconocimiento",
  "settings.ocr.modeHint": "De forma predeterminada, reconocimiento local sin conexión; al cambiar a remoto, solo se envía el PNG de la selección al modelo de visión que configures.",
  "settings.ocr.mode.local": "Local sin conexión",
  "settings.ocr.mode.remote": "Modelo remoto",
  "settings.ocr.localNote": "Modo local sin conexión",
  "settings.ocr.localNoteHint": "En Windows se usa el OCR del sistema y en macOS Vision; si no está disponible, se muestra un aviso legible.",
  "settings.ocr.localNoteValue": "Sin conexión",
  "settings.ocr.remoteBaseUrl": "Dirección de la interfaz remota",
  "settings.ocr.remoteBaseUrlHint": "Introduce la URL raíz de una interfaz de modelo de visión compatible con OpenAI (por ejemplo, /api/v3 o /v1 de Doubao o DeepSeek).",
  "settings.ocr.remoteModel": "Nombre del modelo remoto",
  "settings.ocr.remoteModelHint": "Elige un modelo multimodal compatible con entrada de imagen; consulta la documentación del proveedor.",
  "settings.ocr.remoteModelPlaceholder": "p. ej. doubao-1-5-vision-pro o deepseek-vl",
  "settings.ocr.apiKey": "Clave de API",
  "settings.ocr.apiKeyHint": "La clave se guarda en el servicio de credenciales cifrado del sistema, no en setting.json.",
  "settings.ocr.apiKeySavedHint": "Clave guardada; vuelve a introducirla para sobrescribirla.",
  "settings.ocr.apiKeyPlaceholder": "Introduce una nueva clave",
  "settings.ocr.saveApiKey": "Guardar clave",
  "settings.ocr.apiKeySaved": "Clave de OCR remoto guardada",
  "settings.ocr.language": "Indicación de idioma",
  "settings.ocr.languageHint": "Opcional, por ejemplo zh-Hans / en-US; déjalo vacío para detectarlo automáticamente.",
  "settings.ocr.copyResult": "Copiar el texto tras el OCR",
  "settings.ocr.copyResultHint": "Copia automáticamente el texto reconocido en el portapapeles.",
  "settings.recording.title": "Grabación de pantalla",
  "settings.recording.enabled": "Activar grabación de pantalla",
  "settings.recording.enabledHint": "Si lo desactivas, se liberan el atajo y los accesos de grabación de pantalla.",
  "settings.recording.shortcut": "Atajo de grabación de pantalla",
  "settings.recording.shortcutHint": "Déjalo vacío para no registrar un atajo global de grabación de pantalla.",
  "settings.recording.regionMode": "Área de grabación predeterminada",
  "settings.recording.regionMode.region": "Región",
  "settings.recording.regionMode.display": "Pantalla actual",
  "settings.recording.regionMode.window": "Ventana",
  "settings.recording.systemAudio": "Audio del sistema",
  "settings.recording.systemAudioHint": "Graba el sonido reproducido por el sistema (loopback nativo en Windows; en macOS 14.2+ requiere permiso de grabación de pantalla).",
  "settings.recording.microphone": "Micrófono",
  "settings.recording.microphoneHint": "Graba también el micrófono y lo mezcla con el audio del sistema.",
  "settings.recording.frameRate": "Velocidad de fotogramas",
  "settings.recording.resolution": "Resolución",
  "settings.recording.resolution.720p": "720p",
  "settings.recording.resolution.1080p": "1080p",
  "settings.recording.resolution.native": "Resolución original",
  "settings.recording.format": "Formato de exportación",
  "settings.recording.formatHint": "WebM y MP4 se graban directamente; GIF/APNG/WebP se transcodifican fotograma a fotograma al terminar (hasta 300 fotogramas, 12 fps).",
  "settings.recording.format.webm": "WebM (VP9/VP8 + Opus)",
  "settings.recording.formatUnavailable": "{format} (codificador aún no disponible)",
  "settings.recording.quality": "Calidad",
  "settings.recording.qualityValue": "Calidad {value}",
  "settings.recording.countdown": "Cuenta atrás de grabación (segundos)",
  "settings.recording.countdownHint": "Intervalo 0–60; 0 inicia la grabación de inmediato.",
  "settings.recording.saveDir": "Carpeta de guardado",
  "settings.recording.saveDirPlaceholder": "Carpeta Vídeos del sistema",
  "settings.recording.template": "Plantilla de nombre de archivo",
  "settings.recording.showCursor": "Grabar el cursor del ratón",
  "settings.recording.formatNote": "Codificador de exportación",
  "settings.recording.formatNoteHint": "Todos los formatos están habilitados; MP4 depende del soporte H.264 de Chromium y muestra un error legible si no está disponible.",
  "settings.recording.formatNoteValue": "WebM / MP4 / GIF / APNG / WebP",
  // 桌面启动器 / 截图 / 录屏（独立窗口）。
  "launcher.placeholder": "Dile a Quin Work qué quieres hacer…",
  "launcher.dictating": "Escuchando…",
  "launcher.send": "Enviar",
  "launcher.attach": "Añadir adjunto",
  "launcher.screenshot": "Captura de pantalla",
  "launcher.dictationStart": "Iniciar dictado",
  "launcher.dictationStop": "Detener dictado",
  "launcher.selectProject": "Seleccionar proyecto",
  "launcher.projectPickerTitle": "Elegir proyecto",
  "launcher.noProject": "No hay proyectos disponibles",
  "launcher.noProjectHint": "Abre primero un proyecto en la ventana principal y vuelve al lanzador para enviar una tarea.",
  "launcher.removeAttachment": "Quitar adjunto",
  "launcher.needContent": "Introduce contenido o añade adjuntos",
  "launcher.needPromptText": "Añade una descripción de la tarea",
  "launcher.needProject": "Selecciona primero un proyecto",
  "launcher.pickFileFailed": "No se pudo seleccionar el archivo",
  "launcher.toast.submitFailed": "Error al enviar. Inténtalo de nuevo.",
  "launcher.dictation.failed": "Error en el dictado. Inténtalo de nuevo.",
  "launcher.dictation.micError": "No se puede acceder al micrófono. Comprueba los permisos del sistema.",
  "launcher.mini.title": "Quin se ha puesto en marcha",
  "launcher.mini.viewTask": "Ver tarea →",
  "launcher.onboarding.badge": "Primera vez",
  "launcher.onboarding.title": "Te damos la bienvenida al lanzador de Quin Work",
  "launcher.onboarding.body": "Elige un proyecto y escribe una tarea; mantén pulsado el atajo para hablar o arrastra para capturar.",
  "launcher.onboarding.tipSubmit": "Tras escribir la tarea, pulsa Enter para añadirla a la lista de tareas",
  "launcher.onboarding.tipDictation": "Mantén pulsado el atajo más de 0,4 s para iniciar el dictado por voz",
  "launcher.onboarding.tipCapture": "Haz clic en el botón de captura o arrastra en esta ventana para seleccionar un área",
  "launcher.onboarding.shortcutHint": "Pulsa {shortcut} en cualquier momento para invocar",
  "launcher.onboarding.start": "Empezar",
  "launcher.capture.freezeFailed": "No se pudo capturar la pantalla",
  "launcher.capture.countdownHint": "La captura empezará en breve",
  "launcher.capture.dragHint": "Arrastra para seleccionar el área de captura · Esc para salir",
  "launcher.capture.magnifierHint": "Mayús alterna RGB/HEX · Ctrl+C copia el valor de color",
  "launcher.capture.colorCopied": "Color copiado {color}",
  "launcher.capture.tool.select": "Seleccionar / mover",
  "launcher.capture.tool.rect": "Rectángulo",
  "launcher.capture.tool.ellipse": "Elipse",
  "launcher.capture.tool.arrow": "Flecha",
  "launcher.capture.tool.line": "Línea",
  "launcher.capture.tool.pen": "Lápiz",
  "launcher.capture.tool.highlight": "Resaltar",
  "launcher.capture.tool.mosaic": "Mosaico",
  "launcher.capture.tool.text": "Texto",
  "launcher.capture.tool.number": "Número",
  "launcher.capture.tool.eraser": "Borrador",
  "launcher.capture.strokeWidth": "Grosor de línea {width}",
  "launcher.capture.undo": "Deshacer",
  "launcher.capture.redo": "Rehacer",
  "launcher.capture.copy": "Copiar",
  "launcher.capture.saveAs": "Guardar como",
  "launcher.capture.download": "Descargar",
  "launcher.capture.pin": "Fijar en pantalla",
  "launcher.capture.ocr": "Extraer texto",
  "launcher.capture.scroll": "Captura con desplazamiento",
  "launcher.capture.scrollUnsupported": "La captura con desplazamiento aún no es compatible con esta plataforma",
  "launcher.capture.textPlaceholder": "Escribe el texto y pulsa Enter para confirmar",
  "launcher.capture.ocrResult": "Texto reconocido",
  "launcher.capture.ocrLoading": "Reconociendo texto…",
  "launcher.capture.ocrRetry": "Reintentar",
  "launcher.capture.ocrEmpty": "(No se reconoció texto)",
  "launcher.capture.ocrFailed": "Error al reconocer el texto",
  "launcher.capture.ocrCopied": "Texto reconocido copiado",
  "launcher.capture.copyFailed": "Error al copiar",
  "launcher.capture.copiedToLauncher": "Copiado y añadido como adjunto",
  "launcher.capture.copied": "Copiado al portapapeles",
  "launcher.capture.pinFailed": "Error al fijar en pantalla",
  "launcher.capture.saved": "Guardado",
  "launcher.capture.saveFailed": "Error al guardar",
  "launcher.capture.pinned": "Fijado en la pantalla",
  "launcher.ocr.modeLocal": "Local",
  "launcher.ocr.modeRemote": "Remoto",
  "recording.countdown": "Cuenta atrás",
  "recording.pause": "Pausar",
  "recording.resume": "Reanudar",
  "recording.stop": "Detener",
  "recording.cancel": "Cancelar",
  "recording.exporting": "Exportando vídeo…",
  "recording.saved": "Grabación guardada",
  "recording.savedTo": "Guardado en {path}",
  "recording.idle": "Listo para grabar",
  "recording.startFailed": "No se pudo iniciar la grabación: {error}",
  "recording.micError": "No se puede acceder al micrófono",
  "recording.emptyRecording": "No se grabó ningún fotograma",
  "recording.saveFailed": "Error al guardar la grabación",
  "app.currentTheme": "Actual: {theme}",
  "app.login": "Conectar",
  "app.logout": "Desconectar",
  "app.selectFile": "Selecciona un archivo para empezar",
  "app.workspace": "Espacio de trabajo",
  "appError.description":
    "Se interceptó el error de la página, así que la aplicación no tiene que mostrar una pantalla en blanco. Primero vuelve a intentarlo y, si el problema persiste, recarga la aplicación.",
  "appError.details": "Ver pila de componentes",
  "appError.hint":
    "Se registraron los detalles de diagnóstico para facilitar la investigación.",
  "appError.reload": "Recargar aplicación",
  "appError.restart": "Reiniciar aplicación",
  "appError.restartHint":
    "Al reiniciar se cerrarán todas las ventanas de la aplicación. Es posible que se pierdan los cambios no guardados.",
  "appError.retry": "Reintentar",
  "appError.sectionDescription":
    "El error está aislado en esta sección, así que el resto de la aplicación puede seguir funcionando. Primero vuelve a intentar cargar esta sección y, si el problema persiste, recarga la aplicación.",
  "appError.sectionHint":
    "Se registraron los detalles de diagnóstico para facilitar la investigación.",
  "appError.sectionRetry": "Reintentar esta sección",
  "appError.sectionTitle": "Esta sección tuvo un problema",
  "appError.title": "La aplicación tuvo un problema",
  "appError.unknown": "Error desconocido",
  "appHeader.copyClaudeJsonlPath": "Copiar ruta del JSONL",
  "appHeader.copyLogPath": "Copiar ruta del registro",
  "appHeader.copyPath": "Copiar ruta",
  "appHeader.copySessionId": "Copiar ID de sesión",
  "appHeader.copyTaskPath": "Copiar ruta de la tarea",
  "appHeader.editorName.explorer": "Explorador de archivos",
  "appHeader.goToProviderConfig": "Ir a la configuración",
  "appHeader.goToProviderConfigPrefix": "Ir a la configuración de",
  "appHeader.goToProviderConfigSuffix": "",
  "appHeader.openInEditor": "Abrir en {editor}",
  "appHeader.openInFileExplorer": "Abrir en el Explorador de archivos",
  "appHeader.openInFileManager": "Abrir en el gestor de archivos",
  "appHeader.openInFileManagerFailed":
    "No se pudo abrir en el gestor de archivos del sistema",
  "appHeader.openInFinder": "Abrir en Finder",
  "appHeader.openProviderConfigInEditorFailed":
    "No se pudo abrir la configuración del proveedor en {editor}",
  "appHeader.openProviderConfigWithEditorMiddle":
    "el archivo de configuración de",
  "appHeader.openProviderConfigWithEditorPrefix": "Abrir con",
  "appHeader.openProviderConfigWithEditorSuffix": "",
  "appHeader.reloadSession": "Recargar sesión",
  "appHeader.reloadSessionFailed": "No se pudo recargar la sesión",
  "appHeader.reloadSessionSuccess": "Sesión recargada",
  "appHeader.selectOpenApp": "Elegir aplicación",
  "appHeader.workspaceSessionActionLoading":
    "Aplicando cambios de la sesión...",
  "archives.allProjects": "Todos los proyectos",
  "archives.cannotDelete": "No se puede eliminar ahora",
  "archives.checking": "Comprobando…",
  "archives.checkingDescription":
    "No se elimina nada durante esta comprobación. Puedes cancelar en cualquier momento para detener las comprobaciones restantes.",
  "archives.checkingProgress": "Comprobando sesiones: {completed}/{total}…",
  "archives.clearSearch": "Borrar búsqueda",
  "archives.count": "{count} sesiones",
  "archives.delete": "Eliminar permanentemente",
  "archives.deleteAll": "Eliminar todo permanentemente",
  "archives.deleteCount": "Eliminar permanentemente {count} sesiones",
  "archives.deleteDescription":
    "Los registros de sesión se eliminarán permanentemente de este dispositivo o de su host remoto. No podrás restaurarlos en la app. Revisa el alcance a continuación.",
  "archives.deleteFiltered":
    "Eliminar permanentemente los resultados filtrados",
  "archives.deleteItem":
    "«{title}»: conversación, {children} sesiones secundarias propias, historial de entrada e índices, {files} archivos privados de adjuntos o registros de ejecución",
  "archives.deleteTask": "Eliminar permanentemente «{title}»",
  "archives.deleteTitle":
    "¿Eliminar permanentemente {count} sesiones archivadas?",
  "archives.deletedResult":
    "«{title}» se eliminó permanentemente; se conservaron {count} adjuntos que siguen referenciados.",
  "archives.empty": "No hay sesiones archivadas",
  "archives.groupActions": "Acciones de archivado para {name}",
  "archives.incomplete":
    "No se ha confirmado que la eliminación se haya completado. Inténtalo de nuevo; el contenido eliminado no se puede restaurar.",
  "archives.keepAttachment":
    "Adjunto {name}: referenciado por {referrers}; el archivo se conservará",
  "archives.keepExternal":
    "Los archivos del espacio de trabajo, Git/worktrees, la memoria y los puntos de control a nivel de directorio, las exportaciones, las copias de seguridad y los registros de la aplicación quedan fuera de esta eliminación.",
  "archives.keepShares":
    "Los enlaces compartidos publicados y las copias compartidas no cambian y siguen siendo accesibles.",
  "archives.loadFailed": "No se pudieron cargar las sesiones archivadas",
  "archives.loading": "Cargando sesiones archivadas…",
  "archives.localDevice": "Este dispositivo",
  "archives.nav": "Gestión de archivados",
  "archives.noResults": "No hay sesiones archivadas que coincidan",
  "archives.none": "Ninguno",
  "archives.previousReference": "conversaciones confirmadas anteriormente",
  "archives.projectLabel": "Proyecto",
  "archives.reason.changed":
    "El alcance de la eliminación cambió. Revísalo y vuelve a confirmar.",
  "archives.reason.in-use":
    "Otro proceso está usando esta sesión. Ciérrala allí y vuelve a intentarlo.",
  "archives.reason.not-archived":
    "La sesión ya no está archivada. No se eliminó nada.",
  "archives.reason.not-found":
    "No se encontraron los datos originales de la sesión. No se eliminó nada.",
  "archives.reason.running":
    "Hay trabajo o entradas en cola pendientes. Detén primero la tarea y resuelve su cola.",
  "archives.reason.unavailable":
    "No se puede inspeccionar ni eliminar de forma segura: el host no está disponible, su versión no es compatible o falló la lectura. Resuelve el problema y vuelve a intentarlo.",
  "archives.removed": "Quitado",
  "archives.removedProject": "Proyecto quitado",
  "archives.result":
    "Correctas: {succeeded}; fallidas: {failed}; omitidas: {skipped}",
  "archives.retry": "Reintentar",
  "archives.search": "Buscar sesiones archivadas",
  "archives.showMore": "Mostrar más",
  "archives.sort.created": "Fecha de creación",
  "archives.sort.updated": "Fecha de actualización",
  "archives.sortLabel": "Ordenar por",
  "archives.title": "Sesiones archivadas",
  "archives.unarchive": "Desarchivar",
  "archives.unarchiveAll": "Desarchivar todo",
  "archives.unclassified": "Sin clasificar",
  "archives.willDelete": "Se eliminará",
  "archives.willKeep": "Se conservará",
  "archives.working": "Procesando…",
  "artifact.html.frameTitle":
    "Vista previa del artefacto HTML (en espacio aislado)",
  "artifact.html.showPreview": "Vista previa",
  "artifact.html.showSource": "Código",
  "audit.class.bot_approval": "Aprobación de bot",
  "audit.class.bot_turn": "Turno de bot",
  "audit.class.credential": "Credencial",
  "audit.class.destructive_tool": "Herramienta destructiva",
  "audit.class.login": "Inicio de sesión",
  "audit.class.member_change": "Cambio de miembros",
  "audit.class.permission_grant": "Concesión de permiso",
  "audit.class.sandbox_denial": "Denegación del sandbox",
  "audit.class.share": "Compartición",
  "audit.empty":
    "Aún no hay eventos de auditoría. Los inicios de sesión, las concesiones de permisos, las ejecuciones de herramientas destructivas, las comparticiones y los cambios de miembros aparecerán aquí.",
  "audit.emptyForFilter": "Aún no hay eventos de esta clase.",
  "audit.filter.all": "Todas las clases",
  "audit.filter.class": "Clase de evento",
  "audit.outcome.allowed": "Permitido",
  "audit.outcome.cancelled": "Cancelado",
  "audit.outcome.denied": "Denegado",
  "audit.outcome.failed": "Fallido",
  "audit.outcome.succeeded": "Correcto",
  "audit.readFailed":
    "No se pudo leer el registro de auditoría. Puede que el archivo esté bloqueado o dañado: los huecos en un rastro de auditoría nunca se omiten en silencio, así que revisa el archivo de auditoría.",
  "audit.refresh": "Actualizar",
  "audit.title": "Auditoría",
  "audit.unsupported":
    "Los registros de auditoría no están disponibles en esta conexión. El registro solo se guarda en esta máquina o en una instancia autoalojada.",
  "automations.breadcrumbLabel": "Ruta de automatización",
  "automations.chatCreated.defaultTitle": "Tarea programada",
  "automations.chatCreated.open": "Ir a tareas programadas",
  "automations.chatCreated.scheduleFallback": "Creada",
  "automations.create": "Crear",
  "automations.createManually": "Crear tarea programada",
  "automations.createViaChat": "Crear en el chat",
  "automations.createViaChat.prompt":
    "Cada día laborable a las 9:00, resume los cambios de código y los asuntos pendientes de este proyecto.",
  "automations.createdLabel": "Tarea creada",
  "automations.customRepeat.byDate": "Por fecha",
  "automations.customRepeat.byWeekday": "Por día de la semana",
  "automations.customRepeat.compactFrequency": "Cada {interval} {unit}",
  "automations.customRepeat.days": "días",
  "automations.customRepeat.ends": "Finaliza",
  "automations.customRepeat.endsOption": "En una fecha",
  "automations.customRepeat.every": "Cada {interval}",
  "automations.customRepeat.frequency": "Frecuencia de repetición",
  "automations.customRepeat.hours": "horas",
  "automations.customRepeat.minutes": "min",
  "automations.customRepeat.monthLabel": "{month}/{year}",
  "automations.customRepeat.neverEnds": "Nunca finaliza",
  "automations.customRepeat.nextMonth": "Mes siguiente",
  "automations.customRepeat.previousMonth": "Mes anterior",
  "automations.customRepeat.rule": "Regla de repetición",
  "automations.customRepeat.title": "Repetición personalizada",
  "automations.customRepeat.unit.day": "días",
  "automations.customRepeat.unit.hour": "horas",
  "automations.customRepeat.unit.minute": "minutos",
  "automations.customRepeat.unit.month": "meses",
  "automations.customRepeat.unit.week": "semanas",
  "automations.customRepeat.unit.year": "años",
  "automations.delete": "Eliminar",
  "automations.delete.description":
    "¿Eliminar «{title}»? Esta acción no se puede deshacer.",
  "automations.delete.title": "Eliminar tarea programada",
  "automations.description":
    "Programa tareas recurrentes o pon en cola trabajo en segundo plano que se ejecute en tiempo inactivo.",
  "automations.description.populated":
    "Ejecuta tareas según una programación o cuando las necesites.",
  "automations.edit": "Editar",
  "automations.edit.createButton": "Crear tarea programada",
  "automations.edit.createSubtitle":
    "Configura cuándo se ejecuta esta tarea, qué hace y cómo funciona.",
  "automations.edit.editSubtitle":
    "Ajusta cuándo se ejecuta esta tarea, qué hace y cómo funciona.",
  "automations.edit.newTask": "Nueva tarea",
  "automations.edit.promptPlaceholder":
    "p. ej., Revisa los commits de las últimas 24 horas y resume los posibles errores y sus soluciones",
  "automations.edit.tab.history": "Historial",
  "automations.edit.tab.settings": "Configuración",
  "automations.edit.titlePlaceholder": "Automatización sin título",
  "automations.empty.createManually": "Crear manualmente",
  "automations.empty.description":
    "Crea una tarea para ejecutar un prompt de forma periódica.",
  "automations.empty.title": "Aún no hay tareas programadas.",
  "automations.error.create": "No se pudo crear la tarea. Inténtalo de nuevo.",
  "automations.error.createLimit":
    "Puedes conservar hasta {limit} tareas programadas, incluidas las pausadas, completadas y fallidas. Elimina una antes de crear otra.",
  "automations.error.delete":
    "No se pudo eliminar la tarea. Inténtalo de nuevo.",
  "automations.error.restart":
    "No se pudo reiniciar la tarea. Inténtalo de nuevo.",
  "automations.error.targetNotFound":
    "No se encontró esta tarea programada. Es posible que se haya eliminado.",
  "automations.error.toggle":
    "No se pudo actualizar el estado de la tarea. Inténtalo de nuevo.",
  "automations.error.update":
    "No se pudieron guardar los cambios. Inténtalo de nuevo.",
  "automations.form.cancel": "Cancelar",
  "automations.form.createTitle": "Nueva tarea programada",
  "automations.form.dayOfMonth": "Día {day}",
  "automations.form.editTitle": "Editar tarea programada",
  "automations.form.maxRuns.label": "Máximo de ejecuciones",
  "automations.form.maxRuns.placeholder": "p. ej., 5",
  "automations.form.model.label": "Modelo",
  "automations.form.model.previewRetry":
    "No se pudo cargar la información del modelo. Reintentar",
  "automations.form.project.localRequired": "Primero abre un proyecto local",
  "automations.form.prompt.label": "Instrucciones",
  "automations.form.prompt.placeholder":
    "¿Qué debe hacer esta tarea cada vez que se ejecute?",
  "automations.form.recurring.hint":
    "Desactívalo para detenerla tras un número fijo de ejecuciones.",
  "automations.form.recurring.label": "Repetir indefinidamente",
  "automations.form.save": "Guardar",
  "automations.form.saving": "Guardando…",
  "automations.form.schedule.at": "a las",
  "automations.form.schedule.label": "Programación",
  "automations.form.schedule.minutePrefix": "en el minuto",
  "automations.form.schedule.minuteSuffix": "",
  "automations.form.schedule.monthDayValue": "{day}/{month}",
  "automations.form.schedule.preview": "Se ejecuta: {summary}",
  "automations.form.schedule.weekdaysLabel": "Elige los días de la semana",
  "automations.form.schedule.yearDateLabel": "Selecciona mes y día",
  "automations.form.status.label": "Estado",
  "automations.form.title.label": "Título de la tarea",
  "automations.form.title.placeholder": "p. ej., Resumen de la reunión diaria",
  "automations.form.workspaceUnavailable":
    "Abre un proyecto disponible antes de crear una tarea programada.",
  "automations.form.workspaceUnavailableLabel": "No hay proyectos disponibles",
  "automations.frequency.custom": "Personalizado",
  "automations.frequency.daily": "Cada día",
  "automations.frequency.hourly": "Cada hora",
  "automations.frequency.monthly": "Cada mes",
  "automations.frequency.weekdays": "Cada día laborable",
  "automations.frequency.weekly": "Cada semana",
  "automations.lifecycle.active": "Activa",
  "automations.lifecycle.completed": "Completada",
  "automations.lifecycle.failed": "Fallida",
  "automations.lifecycle.paused": "En pausa",
  "automations.list.title": "Tareas programadas",
  "automations.moreActions": "Más acciones",
  "automations.moreIdeas": "Plantilla de tarea programada",
  "automations.nextRun": "Próxima ejecución {when}",
  "automations.noWorkspace":
    "Abre un espacio de trabajo para gestionar sus tareas programadas.",
  "automations.pageTab.ariaLabel": "Página de automatizaciones",
  "automations.pageTab.automation": "Automatizaciones",
  "automations.pageTab.workflow": "Flujos de trabajo",
  "automations.pause": "Pausar",
  "automations.refresh": "Actualizar",
  "automations.refreshing": "Actualizando…",
  "automations.restart": "Reiniciar",
  "automations.resume": "Continuar",
  "automations.retryQueued": "Reintento n.º {attempt} en cola",
  "automations.runCount": "Ejecutada {count} veces",
  "automations.runCountLimited": "Ejecutada {count}/{max} veces",
  "automations.runNow": "Ejecutar ahora",
  "automations.runNowAlreadyRunning": "Ya hay una ejecución en curso",
  "automations.runNowFailed": "No se pudo activar la ejecución",
  "automations.runNowHostMismatch":
    "Esta tarea pertenece a otro dispositivo y no se puede ejecutar aquí",
  "automations.runNowQueued": "Activada: se iniciará en breve",
  "automations.runs.awakeHint":
    "Las tareas programadas solo se ejecutan mientras tu equipo está activo.",
  "automations.runs.col.duration": "Duración",
  "automations.runs.col.status": "Estado",
  "automations.runs.col.trigger": "Origen",
  "automations.runs.col.triggered": "Hora de activación",
  "automations.runs.delete": "Eliminar ejecución",
  "automations.runs.empty": "Aún no hay ejecuciones.",
  "automations.runs.errorUnavailable": "No hay detalles del error disponibles",
  "automations.runs.nextPage": "Siguiente",
  "automations.runs.openSession": "Ir a la sesión",
  "automations.runs.openSessionFailed":
    "El proyecto de destino no está conectado, por lo que no se puede abrir esta sesión.",
  "automations.runs.prevPage": "Anterior",
  "automations.runs.status.failed": "Error",
  "automations.runs.status.running": "En curso",
  "automations.runs.status.skipped": "Omitida",
  "automations.runs.status.stopped": "Detenida",
  "automations.runs.status.succeeded": "Correcta",
  "automations.runs.title": "Historial de ejecuciones",
  "automations.schedule.custom": "Cada {interval} {unit} a las {time}",
  "automations.schedule.customDaily": "Cada {interval} días a las {time}",
  "automations.schedule.customHourly":
    "Cada {interval} horas, en el minuto {time}",
  "automations.schedule.customMinutes": "Cada {interval} minutos",
  "automations.schedule.customMonthlyDates":
    "Cada {interval} meses el día {days} a las {time}",
  "automations.schedule.customMonthlyWeekday":
    "Cada {interval} meses el primer {day} a las {time}",
  "automations.schedule.customWeekly":
    "Cada {interval} semanas los {days} a las {time}",
  "automations.schedule.customYearly":
    "Cada {interval} año(s) el {day}/{month} a las {time}",
  "automations.schedule.daily": "Todos los días a las {time}",
  "automations.schedule.hourly": "Cada hora, en el minuto {minute}",
  "automations.schedule.monthly": "Mensualmente el día {day} a las {time}",
  "automations.schedule.once": "Una sola vez",
  "automations.schedule.weekdays": "Cada día laborable a las {time}",
  "automations.schedule.weekly": "Semanalmente los {days} a las {time}",
  "automations.statusFilter.all": "Todas",
  "automations.statusFilter.completed": "Completadas",
  "automations.statusFilter.empty": "Ninguna tarea coincide con este filtro",
  "automations.statusFilter.failed": "Fallidas",
  "automations.statusFilter.inProgress": "En curso",
  "automations.templates.unavailable": "No hay plantillas disponibles",
  "automations.time.ago": "hace {amount}",
  "automations.time.days": "{value} d",
  "automations.time.hours": "{value} h",
  "automations.time.in": "en {amount}",
  "automations.time.justNow": "justo ahora",
  "automations.time.minutes": "{value} min",
  "automations.time.soon": "en breve",
  "automations.trigger.manual": "Manual",
  "automations.trigger.schedule": "Programada",
  "automations.unsaved.description":
    "Se perderán los cambios que hiciste en esta tarea programada",
  "automations.unsaved.discard": "Descartar",
  "automations.unsaved.save": "Guardar",
  "automations.unsaved.title": "¿Descartar el borrador de la tarea programada?",
  "automations.viewHistory": "Ver historial",
  "automations.weekday.0": "dom",
  "automations.weekday.1": "lun",
  "automations.weekday.2": "mar",
  "automations.weekday.3": "mié",
  "automations.weekday.4": "jue",
  "automations.weekday.5": "vie",
  "automations.weekday.6": "sáb",
  "automations.weekday.separator": ", ",
  "automations.workspace.label": "Proyecto",
  "bashOutput.empty": "Aún no hay salida",
  "bashOutput.error.query_failed":
    "No se pudo conectar con el entorno de ejecución de la tarea",
  "bashOutput.error.read_failed": "No se pudo leer el archivo de salida",
  "bashOutput.error.unavailable": "La tarea o la sesión no está disponible",
  "bashOutput.error.unsupported":
    "Este entorno de ejecución no admite la salida en segundo plano",
  "bashOutput.fullFile": "Archivo de salida completo",
  "bashOutput.open": "Ver la salida de {title}",
  "bashOutput.retry": "Reintentar",
  "bashOutput.status.running": "En ejecución",
  "bots.add": "Añadir",
  "bots.addBinding": "Añadir vinculación",
  "bots.addBot": "Nuevo bot",
  "bots.allowedCommands": "Comandos permitidos",
  "bots.allowedWorkspaces": "Acceso a proyectos",
  "bots.allowedWorkspaces.all": "Todos",
  "bots.allowedWorkspaces.allDescription":
    "Este bot puede usar cualquier proyecto configurado.",
  "bots.allowedWorkspaces.mode.all": "Todos los proyectos",
  "bots.allowedWorkspaces.mode.selected": "Proyectos seleccionados",
  "bots.allowedWorkspaces.selectedDescription":
    "Este bot puede usar {count} proyectos seleccionados.",
  "bots.authorizationQr": "QR de autorización",
  "bots.bind": "Vincular",
  "bots.bindCode": "Código de vinculación",
  "bots.bindCodeCreated": "Código de vinculación creado",
  "bots.bindCodeExpired": "El código de vinculación caducó. Genera uno nuevo.",
  "bots.bindCodeExpires": "El código de vinculación caduca en {time}",
  "bots.bindCodeFailed": "Error al crear el código de vinculación: {error}",
  "bots.bindCommand": "Comando de vinculación",
  "bots.bindCommandCopied":
    "Comando de vinculación copiado. Abre el chat privado con el bot, pégalo y envíalo.",
  "bots.bindCommandCopyFailed":
    "Error al copiar el comando de vinculación: {error}",
  "bots.bindCommandGuide":
    "Copia el comando de vinculación de abajo y envíaselo al bot en un chat privado.",
  "bots.bindCommandStep.copy": "Copia el comando de vinculación",
  "bots.bindCommandStep.openChat": "Abre el chat privado con el bot",
  "bots.bindCommandStep.send":
    "Pégalo y envíalo para vincular el espacio de trabajo actual",
  "bots.bindHint": "Envía {command} en un chat privado con el bot.",
  "bots.bindSuccess": "Vinculado correctamente",
  "bots.binding": "Vinculación",
  "bots.botMeta":
    "{users} usuarios vinculados · espacio de trabajo {workspace}",
  "bots.botSummary":
    "{users} usuarios · {workspaces} espacios de trabajo · {workspace}",
  "bots.botToken": "Vincular bot",
  "bots.botTokenDescription.feishu":
    "Escanea para obtener las credenciales de la app.",
  "bots.botTokenDescription.lark":
    "Escanea para obtener las credenciales de la app.",
  "bots.botTokenDescription.telegram": "Guarda el token de BotFather.",
  "bots.botTokenDescription.webhook":
    "Se usa para conectar este bot de webhook.",
  "bots.botTokenDescription.weixin":
    "Las credenciales se guardan tras escanear.",
  "bots.boundGroups.botOff":
    "El bot está desactivado. Actívalo para cambiar los interruptores de los grupos.",
  "bots.boundGroups.count": "{count} temas",
  "bots.boundGroups.countOne": "{count} tema",
  "bots.boundGroups.empty":
    "No hay grupos vinculados. Menciona al bot con /enable en un grupo para añadirlo aquí.",
  "bots.boundGroups.loadFailed":
    "No se pudieron cargar los grupos. Actualiza para volver a intentarlo.",
  "bots.boundGroups.loading": "Cargando grupos…",
  "bots.boundGroups.refresh": "Actualizar",
  "bots.boundGroups.saveFailed":
    "No se pudo confirmar el cambio del grupo. Actualiza y vuelve a intentarlo.",
  "bots.boundGroups.title": "Grupos vinculados",
  "bots.boundGroups.toggle": "Activar grupo: {name}",
  "bots.callbackSecret": "Secreto de callback",
  "bots.callbackSecretPlaceholder": "Secreto de callback",
  "bots.channel.dingding": "DingTalk",
  "bots.channel.discord": "Discord",
  "bots.channel.feishu": "Feishu",
  "bots.channel.lark": "Lark",
  "bots.channel.telegram": "Telegram",
  "bots.channel.webhook": "Webhook",
  "bots.channel.wecom": "WeCom",
  "bots.channel.weixin": "Weixin",
  "bots.connected": "Conectado",
  "bots.copyBindCommand": "Copiar comando de vinculación",
  "bots.credential": "Credencial",
  "bots.credentialPlaceholder": "Vincular bot",
  "bots.delete": "Eliminar bot",
  "bots.delete.description": "Elimina este bot.",
  "bots.deleteConfirmDescription":
    "Se eliminarán la configuración, las credenciales y el estado de vinculación del bot. Esta acción no se puede deshacer.",
  "bots.deleteConfirmTitle": "¿Eliminar el bot «{name}»?",
  "bots.deleteFailed": "Error al eliminar el bot: {error}",
  "bots.description": "Conecta chats externos y webhooks a los bots de Quin.",
  "bots.edit.basicSettings": "Configuración básica",
  "bots.edit.binding": "Usuarios vinculados",
  "bots.edit.emptyUsers":
    "Aún no hay usuarios vinculados. Crea un código de vinculación y envía el comando de vinculación en el chat privado del bot.",
  "bots.edit.userWorkspaces": "{count} espacio(s) de trabajo permitido(s)",
  "bots.editDescription":
    "Revisa el estado de ejecución, el contexto predeterminado, el nivel de detalle de las respuestas y los usuarios vinculados.",
  "bots.empty": "No hay bots configurados.",
  "bots.enabled": "Activado",
  "bots.enabled.description":
    "Activa o desactiva este bot y borra su estado de ejecución.",
  "bots.enabledToggle": "Activar {name}",
  "bots.feishuAppId": "App ID de Feishu",
  "bots.feishuAppIdPlaceholder": "App ID de Feishu",
  "bots.feishuAppSecret": "App Secret de Feishu",
  "bots.feishuAppSecretPlaceholder": "App Secret de Feishu",
  "bots.feishuRegistration.access_denied": "Se denegó el registro.",
  "bots.feishuRegistration.error": "Error en el registro.",
  "bots.feishuRegistration.expired":
    "El código QR ha caducado. Vuelve a empezar.",
  "bots.feishuRegistrationButton": "Escanear",
  "bots.feishuRegistrationDescription":
    "Escanea para crear una app y guardar las credenciales.",
  "bots.feishuRegistrationExpired":
    "El código QR ha caducado. Vuelve a empezar.",
  "bots.feishuRegistrationFailed":
    "No se pudo iniciar el registro de Feishu: {error}",
  "bots.feishuRegistrationQrAlt": "Código QR de registro de app de Feishu",
  "bots.feishuRegistrationScanHint":
    "Escanea con Feishu/Lark y confirma la creación de la app.",
  "bots.feishuRegistrationScanHint.feishu":
    "Escanea con Feishu y confirma la creación de la app.",
  "bots.feishuRegistrationScanHint.lark":
    "Escanea con Lark y confirma la creación de la app.",
  "bots.feishuRegistrationStarted": "Registro de Feishu iniciado",
  "bots.feishuRegistrationSuccess":
    "Credenciales de la app de Feishu completadas",
  "bots.feishuRegistrationTitle": "Escanear para crear app",
  "bots.generateBindCode": "Generar código de vinculación",
  "bots.group.confirmNotReceived": "Comprobado: no recibido",
  "bots.group.confirmReceived": "Comprobado: recibido",
  "bots.group.deliveryFailed": "Error en la entrega en Feishu",
  "bots.group.deliveryUnknown": "Entrega en Feishu sin confirmar",
  "bots.group.paused": "Sincronización del grupo en pausa",
  "bots.group.provider.feishu": "Feishu",
  "bots.group.resend": "Reenviar resultado",
  "bots.group.sharedWorkspace":
    "Los miembros comparten los archivos del espacio de trabajo.",
  "bots.group.syncing":
    "Las respuestas se sincronizan con el grupo de Feishu/Lark",
  "bots.listTitle": "Bots",
  "bots.loadFailed": "Error al cargar los bots: {error}",
  "bots.name": "Nombre del bot",
  "bots.namePlaceholder": "Nombre del bot",
  "bots.newBot.chooseChannel": "Elegir canal",
  "bots.newBot.comingSoon": "Próximamente",
  "bots.newBot.description":
    "Elige dónde recibirá mensajes este bot. Tras seleccionar un canal, configura las credenciales, la vinculación, los espacios de trabajo permitidos y los valores predeterminados.",
  "bots.newBot.fallbackName": "Nuevo bot",
  "bots.newBot.providerDescription.dingding":
    "La integración con bots de DingTalk está prevista.",
  "bots.newBot.providerDescription.discord":
    "La integración con bots de Discord está prevista.",
  "bots.newBot.providerDescription.feishu":
    "Escanea para crear una app y vincúlala por mensaje.",
  "bots.newBot.providerDescription.lark":
    "Escanea para crear una app y vincúlala por mensaje.",
  "bots.newBot.providerDescription.telegram":
    "Crea un bot y vincúlalo por mensaje.",
  "bots.newBot.providerDescription.webhook":
    "Recibe callbacks de tu propio sistema y, opcionalmente, envía las respuestas de vuelta.",
  "bots.newBot.providerDescription.wecom":
    "La integración con bots de WeCom está prevista.",
  "bots.newBot.providerDescription.weixin":
    "Escanea para iniciar sesión; el primer mensaje lo activa.",
  "bots.newBot.selectProviderHint":
    "Elige un canal a la derecha para crear un bot.",
  "bots.newBot.title": "Nuevo bot",
  "bots.notConnected": "No conectado",
  "bots.openBotFather": "Abrir BotFather",
  "bots.privateDelivery.retry": "Reenviar respuesta",
  "bots.privateDelivery.retryFailed":
    "Error al enviar. Revisa los detalles del error antes de volver a intentarlo.",
  "bots.privateDelivery.retryHint":
    "Reenvía la respuesta completa como texto. El contenido ya recibido podría duplicarse.",
  "bots.provider": "Canal",
  "bots.providerSettings": "Configuración del canal",
  "bots.providerSettings.discord": "Discord aún no está disponible.",
  "bots.providerSettings.feishu":
    "Escanea para obtener las credenciales de la app.",
  "bots.providerSettings.lark":
    "Escanea para obtener las credenciales de la app.",
  "bots.providerSettings.telegram": "Guarda el token de BotFather.",
  "bots.providerSettings.webhook":
    "El webhook usa un secreto de callback para las solicitudes entrantes y una URL saliente opcional para las respuestas.",
  "bots.providerSettings.wecom": "WeCom aún no está disponible.",
  "bots.providerSettings.weixin":
    "Las credenciales se guardan tras escanear; el primer mensaje de Weixin activa el chat.",
  "bots.refresh": "Actualizar bots",
  "bots.removeSecret": "Eliminar secreto",
  "bots.removeSecretFailed": "Error al eliminar el secreto: {error}",
  "bots.replyGranularity": "Nivel de detalle de las respuestas del bot",
  "bots.replyGranularity.assistantChanges": "Respuesta estándar",
  "bots.replyGranularity.assistantChanges.description":
    "Envía el texto del asistente y los cambios de archivos, sin el progreso de las llamadas a herramientas.",
  "bots.replyGranularity.assistantToolcallsChanges": "Respuesta completa",
  "bots.replyGranularity.assistantToolcallsChanges.description":
    "Envía el texto del asistente, el progreso de las llamadas a herramientas y los cambios de archivos.",
  "bots.replyGranularity.description": "Nivel de detalle de los mensajes.",
  "bots.replyGranularity.streamingCard": "Tarjeta en streaming",
  "bots.replyGranularity.streamingCard.description":
    "Solo Feishu/Lark admiten tarjetas en streaming de Card JSON 2.0; las llamadas a herramientas se muestran únicamente como resúmenes contraídos.",
  "bots.replyGranularity.summaryChanges": "Respuesta resumida",
  "bots.replyGranularity.summaryChanges.description":
    "Envía solo el resultado final y el resumen de cambios para notificaciones más discretas.",
  "bots.resetState": "Restablecer estado",
  "bots.runtime.botDisabled": "El bot está desactivado.",
  "bots.runtime.boundConnectionInterrupted": "Desconectado",
  "bots.runtime.boundConnectionInterruptedDescription":
    "El bot está vinculado, pero su conexión persistente se ha interrumpido.",
  "bots.runtime.cannotConnectFeishu": "No se puede conectar con Feishu",
  "bots.runtime.cannotConnectLark": "No se puede conectar con Lark",
  "bots.runtime.connectionBlocksBinding":
    "El bot no puede recibir mensajes, por lo que la vinculación no está disponible temporalmente.",
  "bots.runtime.connectionFailed": "Error de conexión del bot",
  "bots.runtime.credentialsSavedConnectionFailedDescription":
    "Las credenciales de la app están guardadas, pero la conexión persistente falló.",
  "bots.runtime.deliveryFailed": "No se pudo enviar la respuesta del bot",
  "bots.runtime.deliveryFailedDescription":
    "No se pudo entregar el mensaje. Comparte los detalles a continuación para solucionar el problema. Este aviso desaparecerá tras el próximo envío correcto.",
  "bots.runtime.errorCode": "Código de error",
  "bots.runtime.errorDetail": "Detalles",
  "bots.runtime.feishuConnectionFailed": "Error de conexión con Feishu",
  "bots.runtime.feishuConnectionInterrupted":
    "Conexión con Feishu interrumpida",
  "bots.runtime.feishuConnectionRecoverySuggestion":
    "Es posible que se haya alcanzado el límite de conexiones persistentes o que Feishu esté ocupado. Inténtalo de nuevo más tarde; si el problema persiste, vincula un bot nuevo.",
  "bots.runtime.feishuWebSocketConnecting":
    "El WebSocket de Feishu se está conectando.",
  "bots.runtime.feishuWebSocketRunning":
    "El WebSocket de Feishu está en ejecución.",
  "bots.runtime.feishuWebSocketStarting":
    "El WebSocket de Feishu se está iniciando.",
  "bots.runtime.feishuWebSocketStopped":
    "El WebSocket de Feishu está detenido.",
  "bots.runtime.larkConnectionFailed": "Error de conexión con Lark",
  "bots.runtime.larkConnectionInterrupted": "Conexión con Lark interrumpida",
  "bots.runtime.larkConnectionRecoverySuggestion":
    "Es posible que se haya alcanzado el límite de conexiones persistentes o que Lark esté ocupado. Inténtalo de nuevo más tarde; si el problema persiste, vincula un bot nuevo.",
  "bots.runtime.telegramLongPollingHandledElsewhere":
    "Otra ventana de Quin está gestionando el long polling de Telegram.",
  "bots.runtime.telegramLongPollingRunning":
    "El long polling de Telegram está en ejecución.",
  "bots.runtime.telegramLongPollingStarting":
    "El long polling de Telegram se está iniciando.",
  "bots.runtime.telegramLongPollingStopped":
    "El long polling de Telegram está detenido.",
  "bots.runtime.telegramPollingFailedRetrying":
    "Error en el polling de Telegram; reintentando.",
  "bots.runtime.telegramTokenMissing":
    "Falta la credencial del bot de Telegram.",
  "bots.runtime.unknownError": "Error de conexión desconocido",
  "bots.runtime.weixinLongPollingRunning":
    "El long polling de Weixin está en ejecución.",
  "bots.runtime.weixinLongPollingStarting":
    "El long polling de Weixin se está iniciando.",
  "bots.runtime.weixinLongPollingStopped":
    "El long polling de Weixin está detenido.",
  "bots.saveFailed": "Error al guardar el bot: {error}",
  "bots.saveSecret": "Guardar",
  "bots.saveSecrets": "Guardar secretos",
  "bots.saveSuccess": "Bot guardado",
  "bots.scanQrCode": "Escanear código QR",
  "bots.setup.allowedAll": "Permitir todos los espacios de trabajo (*)",
  "bots.setup.allowedAllDescription":
    "Este bot puede usar todos los espacios de trabajo configurados.",
  "bots.setup.allowedAllShort": "Todos",
  "bots.setup.allowedSelected":
    "Permitir solo los espacios de trabajo seleccionados",
  "bots.setup.allowedSelectedShort": "Seleccionados",
  "bots.setup.allowedWorkspaces": "Espacios de trabajo permitidos",
  "bots.setup.bindAdvanceIn": "Continuando en {seconds} s.",
  "bots.setup.bindBot": "Vincular bot",
  "bots.setup.bindCodeCreating": "Creando código de vinculación...",
  "bots.setup.bindDescription":
    "Crea un código de vinculación y luego envía el comando de vinculación en el chat privado del bot.",
  "bots.setup.bindExpiresIn": "El código de vinculación caduca en {time}",
  "bots.setup.bindRegenerating":
    "El código de vinculación ha caducado. Creando uno nuevo...",
  "bots.setup.bound":
    "{count} usuario(s) vinculado(s). Continúa para configurar este bot.",
  "bots.setup.callbackUrlDescription.webhook":
    "Tu sistema externo debe enviar los callbacks de mensajes entrantes a esta dirección. Las respuestas salientes asíncronas siguen usando la URL de webhook introducida a la izquierda.",
  "bots.setup.callbackUrlDescription.webhookBind":
    "La vinculación por webhook usa el mismo endpoint: envía aquí una solicitud de callback privada con text = /bind <code>.",
  "bots.setup.callbackUrlTitle": "URL de callback",
  "bots.setup.chooseBot": "Elegir bot",
  "bots.setup.createAndTest": "Probar y continuar",
  "bots.setup.createBot": "Crear bot",
  "bots.setup.discardConfirm": "Descartar configuración",
  "bots.setup.discardDescription":
    "Esta configuración no ha terminado. Se eliminará el bot temporal.",
  "bots.setup.discardTitle": "¿Descartar este bot?",
  "bots.setup.finish": "Finalizar",
  "bots.setup.footer.bind":
    "El código de vinculación permite inicialmente todos los espacios de trabajo; el alcance final se guarda en el siguiente paso.",
  "bots.setup.footer.choose": "Elige un bot compatible para continuar.",
  "bots.setup.footer.create":
    "La prueba de conectividad debe superarse antes de la vinculación.",
  "bots.setup.footer.set":
    "Al finalizar, el bot se activa y vuelve a la lista de bots añadidos.",
  "bots.setup.guide.bindTitle": "Guía de vinculación",
  "bots.setup.guide.createNote":
    "Prepara primero la plataforma de terceros y luego vuelve aquí y haz clic en Probar y continuar.",
  "bots.setup.guide.createTitle": "Guía de preparación",
  "bots.setup.guide.feishu.bind.1":
    "Instala la app en tu tenant y abre un chat directo con el bot.",
  "bots.setup.guide.feishu.bind.2": "Envía {command} en ese chat directo.",
  "bots.setup.guide.feishu.bind.3":
    "Vuelve aquí cuando la vinculación se complete para terminar de configurar el espacio de trabajo y la CLI predeterminados.",
  "bots.setup.guide.feishu.create.1":
    "Crea una app propia en la consola para desarrolladores de Feishu/Lark y activa la capacidad de bot.",
  "bots.setup.guide.feishu.create.2":
    "Copia el App ID y el App Secret y, a continuación, activa los eventos de conexión persistente para `im.message.receive_v1` y las acciones de tarjeta.",
  "bots.setup.guide.feishu.create.3":
    "Elige aquí el dominio correspondiente de Feishu o Lark y pega las credenciales en el formulario.",
  "bots.setup.guide.telegram.bind.1":
    "Vuelve a Telegram y abre el chat privado con el bot que creaste.",
  "bots.setup.guide.telegram.bind.2":
    "Si el chat nunca se ha iniciado, pulsa Start o envía primero cualquier mensaje y luego envía {command}.",
  "bots.setup.guide.telegram.bind.3":
    "Vuelve aquí cuando Telegram confirme que la vinculación se ha completado.",
  "bots.setup.guide.telegram.create.1":
    "Abre @BotFather en Telegram y crea un nuevo bot.",
  "bots.setup.guide.telegram.create.2":
    "Copia el token de la API HTTP que devuelve BotFather y pégalo en este formulario.",
  "bots.setup.guide.telegram.create.3":
    "Conviene abrir ya el chat privado del bot, porque el comando de vinculación debe enviarse allí.",
  "bots.setup.guide.webhook.bind.1":
    "Envía mediante POST un callback de mensaje privado al endpoint `/api/bots/webhook` de Quin.",
  "bots.setup.guide.webhook.bind.2":
    'El payload debe incluir al menos este botId, un userId estable y `chatType: "private"`, y el campo text debe ser {command}.',
  "bots.setup.guide.webhook.bind.3":
    "Si el bot usa un secreto, envía también `x-quin-bot-secret`; luego vuelve aquí cuando la vinculación se complete.",
  "bots.setup.guide.webhook.create.1":
    "El modo webhook no requiere un bot nativo en el producto de terceros; tu integración solo necesita enviar mensajes mediante POST a Quin.",
  "bots.setup.guide.webhook.create.2":
    "Define primero un secreto compartido; añade también una URL de webhook saliente si quieres recibir respuestas asíncronas.",
  "bots.setup.guide.webhook.create.3":
    "Mantén un userId estable para cada usuario externo, de modo que la vinculación y el contexto futuro correspondan a la misma persona.",
  "bots.setup.guide.weixin.bind.1":
    "Abre el chat directo de Weixin que quieres vincular.",
  "bots.setup.guide.weixin.bind.2": "Envía {command}.",
  "bots.setup.guide.weixin.bind.3":
    "Vuelve aquí cuando la vinculación se complete para terminar de configurar el espacio de trabajo y la CLI predeterminados.",
  "bots.setup.guide.weixin.create.1":
    "Inicia el inicio de sesión de Weixin con QR, escanea el código QR con Weixin y confirma en tu teléfono.",
  "bots.setup.guide.weixin.create.2":
    "Quin guarda automáticamente el bot_token devuelto por iLink; después de escanear, envía cualquier mensaje al bot en Weixin para activar el chat.",
  "bots.setup.guide.weixin.create.3":
    "Quin usa un cliente iLink integrado: `/ilink/bot/getupdates` para el long polling y `/ilink/bot/sendmessage` para las respuestas.",
  "bots.setup.next": "Siguiente",
  "bots.setup.refreshBindCode": "Actualizar código",
  "bots.setup.setBot": "Configurar bot",
  "bots.setup.testFailed": "Error en la prueba de conectividad",
  "bots.setup.testSuccess": "Prueba de conectividad superada",
  "bots.setupDescription.bindBot":
    "Crea un código de vinculación y vincula la cuenta en el chat privado del bot.",
  "bots.setupDescription.chooseBot":
    "Elige el bot de chat de terceros que quieres conectar.",
  "bots.setupDescription.createBot":
    "Introduce las credenciales del bot o del webhook. El siguiente paso prueba primero la conectividad.",
  "bots.setupDescription.setBot":
    "Configura el contexto predeterminado, los espacios de trabajo permitidos y el nivel de detalle de las respuestas a terceros.",
  "bots.storageRecovery.action": "Copiar y restaurar",
  "bots.storageRecovery.backupDescription":
    "Los archivos dañados se copian primero en su directorio original. Si la copia falla, la recuperación se detiene. Las credenciales y el historial de tareas se conservan.",
  "bots.storageRecovery.configImpact":
    "El archivo de configuración está dañado. Tras la recuperación hay que volver a añadir los bots existentes.",
  "bots.storageRecovery.confirm": "Confirmar la recuperación",
  "bots.storageRecovery.confirmTitle":
    "¿Copiar y restaurar los datos de los bots?",
  "bots.storageRecovery.description":
    "{files} está dañado. Cópialo y recréalo para seguir añadiendo bots.",
  "bots.storageRecovery.failed":
    "La recuperación no terminó. Revisa los permisos del directorio y el espacio libre en disco, y vuelve a intentarlo. Si los datos cambiaron, revisa la recuperación otra vez.",
  "bots.storageRecovery.stateImpact":
    "El archivo de estado está dañado. La configuración de los bots se conserva, pero se restablecen las asociaciones de tareas actuales, las autorizaciones de grupos y los cursores de mensajes. Inicia sesiones nuevas o vuelve a autorizar los grupos.",
  "bots.storageRecovery.success":
    "Copia y restauración completadas. Ya puedes añadir bots. Las copias están en el directorio original de los archivos.",
  "bots.storageRecovery.title": "Los datos de los bots necesitan recuperación",
  "bots.telegramBotFatherQrAlt": "Código QR de BotFather de Telegram",
  "bots.telegramBotFatherScanHint":
    "Escanea para abrir BotFather, crea un bot y pega el token.",
  "bots.telegramBotToken": "Vincular bot",
  "bots.test": "Probar",
  "bots.testFailed": "Error en la prueba del bot: {error}",
  "bots.title": "Bots",
  "bots.topic.context": "Contexto y resumen del turno",
  "bots.topic.correction":
    "Envía las correcciones como una nueva solicitud. Se conservan los registros originales.",
  "bots.topic.coverage":
    "{count} mensajes de la discusión archivados; solo se cubre el rango leído.",
  "bots.topic.details": "Detalles del tema",
  "bots.topic.gap":
    "{count} mensajes de la discusión archivados; parte del historial no está cubierta.",
  "bots.topic.historyOff":
    "El historial del tema está desactivado; solo se envían la solicitud actual y las referencias explícitas.",
  "bots.topic.historyOn":
    "La próxima mención leerá la nueva discusión del tema.",
  "bots.topic.loading": "Cargando contexto…",
  "bots.topic.open": "Abrir tema en Feishu / Lark",
  "bots.topic.unavailable":
    "El contexto no está disponible. Vuelve a intentarlo más tarde.",
  "bots.unbind": "Desvincular",
  "bots.unbindFailed": "Error al desvincular el bot: {error}",
  "bots.unbindSuccess": "Bot desvinculado",
  "bots.unbound": "No vinculado",
  "bots.userCount": "{count} usuarios",
  "bots.webhookAuthHeaderName": "Nombre del encabezado de autenticación",
  "bots.webhookOutboundUrl": "URL del webhook saliente",
  "bots.webhookSecret": "Secreto del webhook",
  "bots.webhookSecretPlaceholder": "Secreto del webhook",
  "bots.webhookUrl": "URL del webhook",
  "bots.webhookUrlPlaceholder": "URL de webhook saliente",
  "bots.weixinActivationHint":
    "Envía cualquier mensaje al bot en Weixin; el primer mensaje recibirá una bienvenida y una guía de comandos.",
  "bots.weixinBotToken": "bot_token de Weixin",
  "bots.weixinBotTokenPlaceholder":
    "Se guarda tras el inicio de sesión con QR; también puedes pegar bot_token manualmente",
  "bots.weixinRegistration.error": "Error al iniciar sesión.",
  "bots.weixinRegistration.expired": "El código QR caducó. Vuelve a empezar.",
  "bots.weixinRegistration.pending": "Esperando escaneo",
  "bots.weixinRegistration.scanned": "Escaneado, esperando confirmación",
  "bots.weixinRegistration.success": "Inicio de sesión correcto",
  "bots.weixinRegistrationButton": "Escanear",
  "bots.weixinRegistrationDescription":
    "Escanea para iniciar sesión y luego envía cualquier mensaje en Weixin para activar el chat.",
  "bots.weixinRegistrationFailed":
    "No se pudo iniciar el inicio de sesión de Weixin con QR: {error}",
  "bots.weixinRegistrationQrAlt": "Código QR de inicio de sesión de Weixin",
  "bots.weixinRegistrationScanHint":
    "Escanea con Weixin y confirma el inicio de sesión.",
  "bots.weixinRegistrationStarted":
    "Inicio de sesión de Weixin con QR iniciado",
  "bots.weixinRegistrationSuccess":
    "Bot de Weixin vinculado. Envía cualquier mensaje en Weixin para activarlo.",
  "bots.weixinRegistrationTitle": "Inicio de sesión de Weixin con QR",
  "browser.addressPlaceholder": "Introduce una URL y pulsa Enter",
  "browser.back": "Atrás",
  "browser.close": "Cerrar panel del navegador",
  "browser.design.contextUnavailable":
    "No hay ningún editor de mensajes que pueda recibir esto. Abre primero una conversación editable.",
  "browser.design.panel": "Panel de ajustes",
  "browser.design.pluginCheckFailed":
    "No se pudo cargar el estado del plugin Design. Inténtalo de nuevo.",
  "browser.design.pluginRequired.action": "Abrir página del plugin",
  "browser.design.pluginRequired.description":
    "Para seleccionar elementos, el plugin Design debe estar instalado y activado. Abre su página de plugin para configurarlo.",
  "browser.design.pluginRequired.title": "Se requiere el plugin Design",
  "browser.design.slideNext": "Diapositiva siguiente",
  "browser.design.slidePrev": "Diapositiva anterior",
  "browser.design.toolbar": "Herramientas de diseño",
  "browser.design.variant": "Versión",
  "browser.design.variant.all": "Todas las versiones",
  "browser.desktopOnly":
    "El panel del navegador solo está disponible en escritorio",
  "browser.devtools": "Abrir DevTools",
  "browser.elementPicker.cancel": "Cancelar selección de elemento",
  "browser.elementPicker.popover.background": "Fondo",
  "browser.elementPicker.popover.color": "Color",
  "browser.elementPicker.popover.font": "Fuente",
  "browser.elementPicker.start":
    "Seleccionar elemento de la página para el chat",
  "browser.elementPickerFailed":
    "No se pudo seleccionar el elemento de la página: {message}",
  "browser.empty": "Pega o escribe una URL para abrir una página.",
  "browser.export.failed": "No se pudo exportar. Inténtalo de nuevo.",
  "browser.export.pdf": "Exportar como PDF",
  "browser.export.png": "Exportar como PNG",
  "browser.export.success": "Exportado a {path}",
  "browser.forward": "Adelante",
  "browser.guestFailed.description":
    "El proceso del navegador se cerró antes de poder mostrar la página. Puedes reintentarlo tras revisar el entorno del sistema.",
  "browser.guestFailed.detail":
    "Renderizador: {reason} (código de salida {exitCode})",
  "browser.guestFailed.retry": "Reintentar navegador",
  "browser.guestFailed.title": "No se pudo iniciar el navegador integrado",
  "browser.hide": "Mostrar u ocultar navegador",
  "browser.invalidUrl": "Solo se admiten URL http, https, file, about y data",
  "browser.loadError.certHint":
    "Si confías en esta dirección, activa «Ignorar errores de certificado» en Configuración → Navegador → Seguridad y reinicia la app para acceder.",
  "browser.loadError.certTitle":
    "El certificado HTTPS de este sitio no es de confianza",
  "browser.loadError.retry": "Recargar",
  "browser.loadError.title": "No se pudo abrir esta página",
  "browser.loadFailed": "No se pudo cargar la página: {message}",
  "browser.more": "Más acciones del navegador",
  "browser.openExternal": "Abrir en el navegador predeterminado",
  "browser.permission.allowAlways": "Permitir en este sitio",
  "browser.permission.allowOnce": "Permitir una vez",
  "browser.permission.blockAlways": "Bloquear",
  "browser.permission.cancel": "Cancelar",
  "browser.permission.clipboardRead": "la lectura del portapapeles",
  "browser.permission.close": "Cerrar",
  "browser.permission.connect": "Conectar",
  "browser.permission.denyThisTime": "No permitir",
  "browser.permission.deviceBluetooth": "dispositivos Bluetooth",
  "browser.permission.deviceHid": "dispositivos HID",
  "browser.permission.deviceSerial": "dispositivos serie",
  "browser.permission.deviceTitle": "{origin} quiere conectar un dispositivo",
  "browser.permission.deviceUsb": "dispositivos USB",
  "browser.permission.fileSystem": "el acceso a archivos",
  "browser.permission.geolocation": "la ubicación",
  "browser.permission.idleDetection": "la detección de inactividad",
  "browser.permission.keyboardLock": "el bloqueo del teclado",
  "browser.permission.media": "la cámara y el micrófono",
  "browser.permission.mediaAudio": "el micrófono",
  "browser.permission.mediaBoth": "la cámara y el micrófono",
  "browser.permission.mediaVideo": "la cámara",
  "browser.permission.midi": "dispositivos MIDI",
  "browser.permission.notifications": "las notificaciones",
  "browser.permission.promptAriaLabel": "Solicitud de permiso del sitio",
  "browser.permission.readError": "No se pudieron cargar los permisos.",
  "browser.permission.reset": "Restablecer permisos del sitio",
  "browser.permission.resetDone":
    "Permisos restablecidos. Recarga la página para volver a solicitar acceso.",
  "browser.permission.resetError":
    "No se pudo completar el restablecimiento de permisos.",
  "browser.permission.retry": "Reintentar",
  "browser.permission.saveError":
    "No se pudieron guardar los cambios de permisos.",
  "browser.permission.saved":
    "Permisos actualizados. Recarga la página para aplicar los cambios a los recursos activos.",
  "browser.permission.screenGroup.screen": "Pantalla completa",
  "browser.permission.screenGroup.window": "Ventana",
  "browser.permission.screenShareDescription":
    "Elige la pantalla o ventana que quieres compartir. Esta elección solo se aplica a esta sesión.",
  "browser.permission.screenShareTitle":
    "{origin} quiere compartir tu pantalla",
  "browser.permission.settings": "Permisos del sitio",
  "browser.permission.share": "Compartir",
  "browser.permission.siteInfo": "Ver información del sitio",
  "browser.permission.speakerSelection": "la selección de salida de audio",
  "browser.permission.stateAllow": "Permitir",
  "browser.permission.stateAsk": "Preguntar",
  "browser.permission.stateDeny": "Bloquear",
  "browser.permission.storageAccess": "el acceso al almacenamiento",
  "browser.permission.unknownCapability": "una función desconocida",
  "browser.permission.unsupported":
    "Los permisos del sitio están disponibles en el navegador de escritorio.",
  "browser.permission.wantsToUse": "quiere usar",
  "browser.permission.windowManagement": "la administración de ventanas",
  "browser.recentVisits.remove": "Quitar de visitas recientes",
  "browser.recentVisits.title": "Visitados recientemente",
  "browser.reload": "Actualizar",
  "browser.resizeDuringOperationWarning":
    "El tamaño del navegador cambió y puede afectar a la acción automatizada en curso",
  "browser.responsive.dimensionRangeError":
    "Introduce un número entero entre {min} y {max}",
  "browser.responsive.enter": "Ventana gráfica de tamaño libre",
  "browser.responsive.exit": "Salir de la ventana gráfica de tamaño libre",
  "browser.responsive.fitToWindow": "Ajustar a la ventana",
  "browser.responsive.height": "Alto de la ventana gráfica del navegador",
  "browser.responsive.preset": "Dispositivo predefinido",
  "browser.responsive.preset.custom": "Personalizado",
  "browser.responsive.preset.desktop": "Escritorio",
  "browser.responsive.preset.phone": "Teléfono",
  "browser.responsive.preset.slide": "Diapositiva",
  "browser.responsive.preset.tablet": "Tableta",
  "browser.responsive.resizeHeight":
    "Cambiar el alto de la ventana gráfica del navegador",
  "browser.responsive.resizeWidth":
    "Cambiar el ancho de la ventana gráfica del navegador",
  "browser.responsive.viewport":
    "Ventana gráfica del navegador de tamaño libre",
  "browser.responsive.width": "Ancho de la ventana gráfica del navegador",
  "browser.responsive.zoom": "Zoom de la vista previa del navegador",
  "browser.show": "Mostrar u ocultar navegador",
  "browser.title": "Navegador",
  "browser.toggle": "Mostrar u ocultar navegador",
  "canvas.addToContext": "Añadir al chat",
  "canvas.alignBottom": "Alinear abajo",
  "canvas.alignCenterX": "Centrar horizontalmente",
  "canvas.alignCenterY": "Centrar verticalmente",
  "canvas.alignLeft": "Alinear a la izquierda",
  "canvas.alignMenu": "Alinear y distribuir",
  "canvas.alignRight": "Alinear a la derecha",
  "canvas.alignTop": "Alinear arriba",
  "canvas.batch.hint":
    "Las acciones de aquí se aplican a todos los elementos seleccionados; renombra o anota de uno en uno.",
  "canvas.batch.title": "{count} seleccionados",
  "canvas.board.action.clear": "Vaciar el lienzo",
  "canvas.board.action.copyFailed":
    "No se pudo copiar: el navegador bloqueó el acceso al portapapeles",
  "canvas.board.action.copyImage": "Copiar como imagen",
  "canvas.board.action.deleteSelection": "Eliminar selección",
  "canvas.board.action.duplicate": "Duplicar",
  "canvas.board.action.filter": "Seleccionar por tipo",
  "canvas.board.action.search": "Buscar en el lienzo",
  "canvas.board.action.transparent": "Exportar PNG con fondo transparente",
  "canvas.board.background.crosses": "Cruces",
  "canvas.board.background.dots": "Puntos",
  "canvas.board.background.iso": "Isométrico",
  "canvas.board.background.label": "Fondo",
  "canvas.board.background.lines": "Líneas",
  "canvas.board.background.none": "Liso",
  "canvas.board.background.ruled": "Rayado",
  "canvas.board.geo.cloud": "Nube",
  "canvas.board.geo.diamond": "Rombo",
  "canvas.board.geo.ellipse": "Elipse",
  "canvas.board.geo.hexagon": "Hexágono",
  "canvas.board.geo.rectangle": "Rectángulo",
  "canvas.board.geo.star": "Estrella",
  "canvas.board.geo.triangle": "Triángulo",
  "canvas.board.menu": "Menú del lienzo",
  "canvas.board.more": "Más herramientas",
  "canvas.board.record.other": "Otros",
  "canvas.board.style.color": "Color",
  "canvas.board.style.dash": "Estilo de trazo",
  "canvas.board.style.dash.dashed": "Discontinua",
  "canvas.board.style.dash.dotted": "Punteada",
  "canvas.board.style.dash.draw": "A mano",
  "canvas.board.style.dash.solid": "Continua",
  "canvas.board.style.fill": "Relleno",
  "canvas.board.style.fill.none": "Ninguno",
  "canvas.board.style.fill.pattern": "Trama",
  "canvas.board.style.fill.semi": "Semi",
  "canvas.board.style.fill.solid": "Sólido",
  "canvas.board.style.font": "Fuente",
  "canvas.board.style.font.draw": "Manuscrita",
  "canvas.board.style.font.mono": "Monoespaciada",
  "canvas.board.style.font.sans": "Sans",
  "canvas.board.style.font.serif": "Serif",
  "canvas.board.style.open": "Estilo",
  "canvas.board.style.size": "Grosor",
  "canvas.board.style.size.l": "Grueso",
  "canvas.board.style.size.m": "Medio",
  "canvas.board.style.size.s": "Fino",
  "canvas.board.style.size.xl": "Muy grueso",
  "canvas.board.theme.dark": "Oscuro",
  "canvas.board.theme.follow": "Seguir la app",
  "canvas.board.theme.label": "Tema",
  "canvas.board.theme.light": "Claro",
  "canvas.board.tool.arrow": "Flecha",
  "canvas.board.tool.draw": "Dibujar",
  "canvas.board.tool.eraser": "Goma",
  "canvas.board.tool.geo": "Forma",
  "canvas.board.tool.hand": "Mano",
  "canvas.board.tool.highlight": "Resaltador",
  "canvas.board.tool.image": "Imagen",
  "canvas.board.tool.laser": "Puntero láser",
  "canvas.board.tool.line": "Línea",
  "canvas.board.tool.note": "Nota",
  "canvas.board.tool.select": "Seleccionar",
  "canvas.board.tool.text": "Texto",
  "canvas.bringToFront": "Traer al frente",
  "canvas.compare": "Comparar lado a lado",
  "canvas.compareCount": "{count} seleccionados",
  "canvas.compareDiff": "Resaltar diferencias",
  "canvas.compareDiffExit": "Salir del resaltado",
  "canvas.compareDiffFailed":
    "No se pudieron leer los píxeles de la imagen, así que no se calculó ninguna diferencia.",
  "canvas.compareDiffSummary":
    "El {ratio} de los píxeles difiere (tolerancia {tolerance}/255)",
  "canvas.compareDiffUnavailable":
    "Estas dos no se pueden comparar píxel a píxel: se necesitan dos imágenes del mismo tamaño.",
  "canvas.compareModeSide": "Lado a lado",
  "canvas.compareModeSlider": "Deslizador",
  "canvas.compareSliderHint": "Arrastra el divisor para comparar",
  "canvas.compareView": "Vista de comparación",
  "canvas.distributeX": "Distribuir horizontalmente",
  "canvas.distributeY": "Distribuir verticalmente",
  "canvas.documents.cancel": "Cancelar",
  "canvas.documents.create": "Nuevo lienzo",
  "canvas.documents.current": "Lienzo actual",
  "canvas.documents.delete": "Eliminar",
  "canvas.documents.deleteConfirm": "Confirmar eliminación",
  "canvas.documents.pick": "Cambiar de lienzo",
  "canvas.documents.rename": "Renombrar",
  "canvas.duplicate": "Duplicar",
  "canvas.emptyHint":
    "Los artefactos aparecerán aquí en cuanto se conecten; el zoom, el arrastre, la selección múltiple y la alineación ya funcionan.",
  "canvas.emptyTitle": "El lienzo está vacío",
  "canvas.export": "Exportar lista",
  "canvas.export.failed": "Error al exportar: {message}",
  "canvas.export.saved": "Se exportaron {count} entradas a {name}",
  "canvas.export.unsupported":
    "Este host no puede guardar archivos, así que no se exportó nada",
  "canvas.exportImage.empty": "No hay nada en el lienzo para exportar",
  "canvas.exportImage.saved": "Imagen exportada a {name} ({width}×{height})",
  "canvas.exportPng": "Exportar imagen (PNG)",
  "canvas.exportSvg": "Exportar imagen (SVG)",
  "canvas.fileCard.open": "Abrir en el visor",
  "canvas.fileCard.openPdf": "Abrir la vista previa del PDF",
  "canvas.filter.allKinds": "Todos los tipos",
  "canvas.filter.allSessions": "Todas las fuentes",
  "canvas.filter.selectAll": "Seleccionar los {count} filtrados",
  "canvas.fit": "Ajustar al contenido",
  "canvas.grid": "Cuadrícula",
  "canvas.group.collapse": "Contraer grupo",
  "canvas.group.collapsed": "{count} elementos contraídos",
  "canvas.group.create": "Agrupar",
  "canvas.group.expand": "Expandir",
  "canvas.group.expandAll": "Expandir todos los grupos",
  "canvas.group.ungroup": "Desagrupar",
  "canvas.hide": "Quitar del lienzo",
  "canvas.inspector.addTag": "Escribe y pulsa Intro para añadir",
  "canvas.inspector.close": "Contraer",
  "canvas.inspector.name": "Nombre",
  "canvas.inspector.note": "Nota",
  "canvas.inspector.notePlaceholder":
    "Notas para ti (por ejemplo, por qué conservas este elemento)",
  "canvas.inspector.tags": "Etiquetas",
  "canvas.inspector.title": "Este elemento",
  "canvas.inspector.useDerivedName": "Usar el nombre original",
  "canvas.lock": "Bloquear posición",
  "canvas.mode.pan": "Modo desplazamiento",
  "canvas.mode.select": "Modo selección",
  "canvas.more": "Más acciones",
  "canvas.pinToCanvas": "Fijar al lienzo",
  "canvas.restoreHidden": "Restaurar {count} eliminados",
  "canvas.scale.reduced":
    "Este lienzo tiene {count} nodos, así que la cuadrícula y las guías están desactivadas para que el arrastre siga fluido.",
  "canvas.search.count": "{count} coincidencias",
  "canvas.search.empty": "Sin coincidencias",
  "canvas.search.idle": "Escribe para buscar por título, etiquetas o notas",
  "canvas.search.next": "Siguiente",
  "canvas.search.placeholder": "Buscar en el lienzo…",
  "canvas.selectionCount": "{count} de {total} seleccionados",
  "canvas.sendToBack": "Enviar al fondo",
  "canvas.snap": "Ajustar",
  "canvas.tidy": "Ordenar",
  "canvas.title": "Lienzo",
  "canvas.toolArtifact.file": "Archivo",
  "canvas.toolArtifact.image": "Imagen",
  "canvas.toolArtifact.loading": "Cargando artefacto…",
  "canvas.toolArtifact.unreadable":
    "No se pudo leer (o el archivo es demasiado grande)",
  "canvas.toolArtifact.video": "Vídeo",
  "canvas.unlock": "Desbloquear",
  "canvas.unpinFromCanvas": "Desfijar",
  "canvas.video.loading": "Preparando la reproducción…",
  "canvas.video.play": "Reproducir",
  "canvas.video.unavailable.inline":
    "El vídeo llegó como datos en línea, y el lienzo no lo reproduce así",
  "canvas.video.unavailable.prepare":
    "No se pudo preparar el vídeo: puede que el archivo ya no esté o no se pueda leer",
  "canvas.video.unavailable.remote":
    "Los vídeos de una sesión remota no se transmiten aquí (no se descargan enteros)",
  "canvas.video.unavailable.service":
    "Este host no puede previsualizar vídeo (por ejemplo, la versión web)",
  "canvas.zoomIn": "Acercar",
  "canvas.zoomOut": "Alejar",
  "canvas.zoomReset": "100%",
  "carousel.nextSlide": "Diapositiva siguiente",
  "carousel.previousSlide": "Diapositiva anterior",
  "chat.capsule.activity.cancelled": "Cancelado",
  "chat.capsule.activity.completed": "Completado",
  "chat.capsule.activity.failed": "Fallido",
  "chat.capsule.activity.finished": "Finalizado",
  "chat.capsule.activity.history": "Historial de actividad",
  "chat.capsule.activity.running": "Activo",
  "chat.capsule.activity.stopped": "Detenido",
  "chat.capsule.activityLabel": "Actividad",
  "chat.capsule.branch": "Rama",
  "chat.capsule.fileChanged": "Modificado",
  "chat.capsule.files": "{count} archivos modificados",
  "chat.capsule.files.one": "{count} archivo modificado",
  "chat.capsule.goal.failed": "Fallido",
  "chat.capsule.goal.notSatisfied": "No alcanzado",
  "chat.capsule.goal.paused": "En pausa",
  "chat.capsule.goal.verified": "Completado",
  "chat.capsule.goal.verifying": "Verificando",
  "chat.capsule.last-turn": "Turno anterior",
  "chat.capsule.staged": "Preparado",
  "chat.capsule.todo.completed": "Completado",
  "chat.capsule.todo.pending": "Pendiente",
  "chat.capsule.todo.running": "En curso",
  "chat.capsule.unstaged": "Sin preparar",
  "chat.agentSwitch.failed": "No se pudo cambiar de agente",
  "chat.agentSwitch.success": "Cambiado a {provider}",
  "chat.agentSwitch.switchTo": "{provider}",
  "chat.annotation.action": "Anotar",
  "chat.annotation.assignNone": "Sin asignar",
  "chat.annotation.assignTo": "Asignar a",
  "chat.annotation.assigned": "Asignado",
  "chat.annotation.assignedToYou": "Asignado a mí",
  "chat.annotation.empty": "Aún no hay anotaciones.",
  "chat.annotation.mark": "Marcar",
  "chat.annotation.markLabel": "Marcado",
  "chat.annotation.overview.kind.assign": "Asignada",
  "chat.annotation.overview.kind.mark": "Marcada",
  "chat.annotation.overview.remove": "Eliminar nota",
  "chat.annotation.overview.resolve": "Marcar como resuelta",
  "chat.annotation.overview.resolved": "Resuelta",
  "chat.annotation.overview.self": "Yo",
  "chat.annotation.overview.summary": "{open} abiertas / {total} en total",
  "chat.annotation.overview.title": "Notas de colaboración",
  "chat.annotation.overview.unresolve": "Reabrir",
  "chat.annotation.placeholder": "Escribe una anotación…",
  "chat.annotation.resolve": "Marcar como resuelta",
  "chat.annotation.submit": "Añadir anotación",
  "chat.annotation.title": "Anotaciones en este mensaje",
  "chat.annotation.unmark": "Desmarcar",
  "chat.annotation.unresolve": "Desmarcar como resuelta",
  "chat.apiRetryStatus": "Reconectando... {attempt}/{maxRetries}",
  "chat.askQuestion.asked": "Preguntado",
  "chat.askQuestion.asking": "Haciendo preguntas",
  "chat.askQuestion.autoContinued":
    "Sin respuesta; se continuó automáticamente",
  "chat.askQuestion.noAnswerProvided": "No se proporcionó respuesta",
  "chat.askQuestion.questionsCount": "{count} preguntas",
  "chat.attachments.add": "Añadir adjunto",
  "chat.attachments.add.description":
    "Añade archivos adjuntos al mensaje actual. También puedes pegar imágenes directamente.",
  "chat.attachments.clipboardText": "Texto pegado",
  "chat.attachments.clipboardText.description": "{lineCount} líneas",
  "chat.attachments.dragHint": "Suelta para añadir archivos adjuntos",
  "chat.attachments.maxFileSize":
    "Los adjuntos deben ocupar {sizeMb} MB o menos",
  "chat.attachments.maxFiles": "Puedes adjuntar hasta {count} archivos",
  "chat.attachments.missingInlineImageContent":
    "Falta el contenido del archivo de la imagen adjunta {filename}. Vuelve a añadirla.",
  "chat.attachments.missingInlinePdfContent":
    "Falta el contenido del archivo del PDF adjunto {filename}. Vuelve a añadirlo.",
  "chat.attachments.oversizedInlineImage":
    "La imagen adjunta {filename} es demasiado grande ({size}). Comprímela a {maxSize} o menos e inténtalo de nuevo.",
  "chat.attachments.oversizedInlinePdf":
    "El PDF adjunto {filename} es demasiado grande ({size}). Comprímelo a {maxSize} o menos e inténtalo de nuevo.",
  "chat.attachments.oversizedInlineVideo":
    "El vídeo adjunto {filename} es demasiado grande ({size}). Comprímelo a {maxSize} o menos e inténtalo de nuevo.",
  "chat.attachments.preview.attachmentUnavailable":
    "Este adjunto ya no está disponible para vista previa.",
  "chat.attachments.preview.loading": "Cargando vista previa de la imagen…",
  "chat.attachments.preview.open": "Abrir vista previa de la imagen",
  "chat.attachments.preview.openFile": "Abrir vista previa del archivo",
  "chat.attachments.preview.openPdf": "Abrir vista previa del PDF",
  "chat.attachments.preview.openText": "Abrir adjunto de texto",
  "chat.attachments.preview.openVideo": "Abrir vista previa del vídeo",
  "chat.attachments.preview.pdfLoading": "Cargando vista previa del PDF…",
  "chat.attachments.preview.pdfUnavailable":
    "Este PDF ya no está disponible para vista previa.",
  "chat.attachments.preview.title": "Vista previa de la imagen",
  "chat.attachments.preview.unavailable":
    "Esta imagen ya no está disponible para vista previa.",
  "chat.attachments.preview.videoLoading": "Cargando vista previa del vídeo…",
  "chat.attachments.preview.videoUnavailable":
    "Este vídeo ya no está disponible para vista previa.",
  "chat.attachments.preview.videoUnsupported":
    "Este vídeo se puede enviar, pero este dispositivo no puede previsualizar su formato o códec.",
  "chat.attachments.readFailed": "No se pudo leer el adjunto: {message}",
  "chat.attachments.remove": "Quitar adjunto",
  "chat.attachments.restoreDropped":
    "Algunos adjuntos del borrador no se pudieron restaurar tras el reinicio. Vuelve a añadirlos: {filenames}",
  "chat.attachments.topicHistory": "Historial del tema · {count} mensajes",
  "chat.attachments.unreadable.malformedData":
    "El adjunto {filename} contiene datos no válidos. Vuelve a añadirlo.",
  "chat.attachments.unreadable.missingContent":
    "El adjunto {filename} no tiene contenido legible. Vuelve a añadirlo.",
  "chat.attachments.unreadable.readFailed":
    "No se pudo leer el adjunto {filename}. Vuelve a añadirlo.",
  "chat.attachments.upload.committing": "Finalizando la subida",
  "chat.attachments.upload.failed": "Error al subir: {message}",
  "chat.attachments.upload.queued": "Esperando para subir",
  "chat.attachments.upload.ready": "Subida completada",
  "chat.attachments.upload.remoteMaterializationRequired":
    "No se pudo preparar este adjunto remoto, por lo que no se envió su ruta local.",
  "chat.attachments.upload.retry": "Reintentar subida",
  "chat.attachments.upload.runtimeRestarted":
    "El entorno de ejecución se reinició e invalidó este adjunto",
  "chat.attachments.upload.uploading": "Subiendo {progress}%",
  "chat.attachments.upload.waitingSession": "Esperando la sesión",
  "chat.backgroundResult.workflow.answered":
    "Pregunta del subagente respondida",
  "chat.backgroundResult.workflow.artifacts.more": "+{count}",
  "chat.backgroundResult.workflow.asked": "El subagente hizo una pregunta",
  "chat.backgroundResult.workflow.completed": "Flujo de trabajo completado",
  "chat.backgroundResult.workflow.errored": "Error en el flujo de trabajo",
  "chat.backgroundResult.workflow.hole.filled": "Hueco completado",
  "chat.backgroundResult.workflow.hole.left":
    "El flujo de trabajo dejó un hueco",
  "chat.backgroundResult.workflow.hole.waiting":
    "Flujo de trabajo esperando código",
  "chat.backgroundResult.workflow.stall":
    "Flujo de trabajo esperando al modelo",
  "chat.backgroundResult.workflow.stall.body":
    "Ninguna solicitud al modelo de esta ejecución ha tenido éxito en {minutes} min. Sigue en ejecución y reintentando con espera progresiva; detenla desde la tarjeta de ejecución si ya no la necesitas.",
  "chat.backgroundResult.workflow.stall.cap": "Concurrencia máxima",
  "chat.backgroundResult.workflow.stall.reason": "Motivo del reintento",
  "chat.backgroundResult.workflow.stopped": "Flujo de trabajo detenido",
  "chat.backgroundResult.workflow.waiting":
    "El subagente está esperando una respuesta",
  "chat.changeSummary.collapse": "Contraer archivos modificados",
  "chat.changeSummary.diffUnavailable":
    "La vista previa de este diff no está disponible en este momento.",
  "chat.changeSummary.expand": "Expandir archivos modificados",
  "chat.changeSummary.filesChanged.one": "{count} archivo modificado",
  "chat.changeSummary.filesChanged.other": "{count} archivos modificados",
  "chat.changeSummary.openInEditor": "Abrir en el editor",
  "chat.changeSummary.reapply": "Volver a aplicar",
  "chat.changeSummary.reverted": "Deshecho",
  "chat.changeSummary.review": "Revisar",
  "chat.changeSummary.rewind": "Deshacer",
  "chat.changeSummary.rewindDialog.cannotApply":
    "Al menos un archivo no es seguro, así que no se escribió ningún archivo.",
  "chat.changeSummary.rewindDialog.confirm": "Deshacer archivos",
  "chat.changeSummary.rewindDialog.description":
    "Quin vuelve a comprobar el contenido actual de los archivos antes de escribir. Si otro proceso modificó algún archivo, no se escribirá ninguno.",
  "chat.changeSummary.rewindDialog.error":
    "Error en la solicitud para deshacer archivos. Inténtalo de nuevo.",
  "chat.changeSummary.rewindDialog.ignoredTitle": "Ignorados: {count}",
  "chat.changeSummary.rewindDialog.loading":
    "Comprobando archivos reversibles…",
  "chat.changeSummary.rewindDialog.noPreview":
    "Aún no hay vista previa disponible.",
  "chat.changeSummary.rewindDialog.noSafeFiles":
    "No hay archivos que se puedan deshacer de forma segura.",
  "chat.changeSummary.rewindDialog.noUnsafeFiles":
    "No se encontraron archivos no seguros.",
  "chat.changeSummary.rewindDialog.operationCount": "{count} cambio(s)",
  "chat.changeSummary.rewindDialog.reason.bashIgnored":
    "cambio de bash/shell ignorado",
  "chat.changeSummary.rewindDialog.reason.checkpointMissing":
    "falta el punto de control",
  "chat.changeSummary.rewindDialog.reason.checkpointUnreadable":
    "no se puede leer el punto de control",
  "chat.changeSummary.rewindDialog.reason.externalModified":
    "archivo modificado externamente",
  "chat.changeSummary.rewindDialog.reason.fileReadFailed":
    "no se puede leer el archivo actual",
  "chat.changeSummary.rewindDialog.reason.unsupportedCheckpoint":
    "el punto de control antiguo no se puede restaurar de forma segura",
  "chat.changeSummary.rewindDialog.safeTitle":
    "Se pueden deshacer de forma segura: {count}",
  "chat.changeSummary.rewindDialog.title": "Deshacer cambios en archivos",
  "chat.changeSummary.rewindDialog.unsafeTitle":
    "No se pueden deshacer de forma segura: {count}",
  "chat.codeCommentCards.collapseAll": "Contraer comentarios",
  "chat.codeCommentCards.expandAll": "Mostrar {count} comentarios",
  "chat.codeCommentCards.openReview": "Abrir revisión de código de {title}",
  "chat.codeComments.many": "{count} comentarios",
  "chat.codeComments.one": "1 comentario",
  "chat.codeComments.remove": "Quitar comentarios de código",
  "chat.compact.duplicateBlocked":
    "Ya hay una compresión en ejecución o en cola.",
  "chat.compact.queued": "Compresión en cola; se ejecutará en orden.",
  "chat.compact.runningBlocked":
    "Comprime el contexto cuando termine la tarea actual.",
  "chat.composer.actionMenu": "Añadir contexto",
  "chat.composer.addSection": "Añadir",
  "chat.composer.addWorkflow": "Flujo de trabajo",
  "chat.composer.attachment": "Archivos adjuntos",
  "chat.composer.backgroundWorks.ariaLabel":
    "Abrir las tareas en segundo plano activas: {bashCount} Bash, {workflowCount} flujo de trabajo, {subagentCount} subagente, {count} en total",
  "chat.composer.backgroundWorks.tooltipAgent": "Abrir los agentes activos",
  "chat.composer.backgroundWorks.tooltipMixed":
    "Abrir las terminales y los agentes activos",
  "chat.composer.backgroundWorks.tooltipTerminal":
    "Abrir las terminales activas",
  "chat.composer.backgroundWorks.tooltipWorkflow":
    "Abrir los flujos de trabajo activos",
  "chat.composer.backgroundWorks.tooltipWorkflowDetails":
    "Abrir los detalles del flujo de trabajo",
  "chat.composer.capabilityShortcut": "Elegir capacidades",
  "chat.composer.contextSearchHint":
    "Escribe para buscar plugins, archivos y chats",
  "chat.composer.contextShortcut": "Añadir contexto",
  "chat.composer.draftRuntimeRebuilding": "Reconstruyendo la sesión, espera",
  "chat.composer.inputPrediction.acceptHint":
    "Aceptar la predicción de entrada",
  "chat.composer.insertMentionShortcut": "Usa @ para añadir contexto",
  "chat.composer.insertSessionShortcut": "Insertar # sesión",
  "chat.composer.insertSkillShortcut": "Usa $ para ver habilidades",
  "chat.composer.insertSlashShortcut": "Usa / para ver capacidades",
  "chat.composer.skillShortcut": "Elegir habilidades",
  "chat.composer.voice.autoSend.countdown": "Se envía en {seconds} s",
  "chat.composer.voice.autoSend.undo": "Deshacer",
  "chat.composer.voice.autoSend.undoLabel":
    "Cancelar el envío automático (quedan {seconds} s)",
  "chat.composer.voice.autoSend.undoWindow":
    "Transcrito: se enviará automáticamente en {seconds} s. Puedes deshacerlo.",
  "chat.composer.voice.autoSendHeld":
    "No se pudo enviar automáticamente: la transcripción está en el cuadro de entrada.",
  "chat.composer.voice.error.invalidAudio":
    "Los datos de la grabación están incompletos. Graba de nuevo.",
  "chat.composer.voice.error.noAudio":
    "No se grabó audio. Revisa el micrófono e inténtalo de nuevo.",
  "chat.composer.voice.error.noDevice":
    "No se encontró ningún micrófono. Conecta un dispositivo e inténtalo de nuevo.",
  "chat.composer.voice.error.permissionDenied":
    "Se denegó el acceso al micrófono. Permite que Quin Work use el micrófono en los ajustes del sistema e inténtalo de nuevo.",
  "chat.composer.voice.error.tooLarge":
    "La grabación es demasiado grande (hasta {limit} KB por grabación). Grábala en fragmentos más cortos.",
  "chat.composer.voice.error.transcribeFailed":
    "La transcripción falló. Comprueba que algún proveedor de modelos tenga activada la capacidad «voz a texto» en los ajustes.",
  "chat.composer.voice.error.unsupported":
    "La entrada de voz no está disponible: este entorno no puede grabar audio.",
  "chat.composer.voice.error.writeFailed":
    "No se pudo escribir la grabación en el espacio de trabajo (permisos o disco).",
  "chat.composer.voice.hotkeyHint": "(o pulsa {hotkey})",

  "chat.composer.voice.holdHint": "Entrada de voz: mantén Alt derecho",

  "launcher.shortcutAltLeft": "Alt izquierdo",

  "launcher.shortcutAltRight": "Alt derecho",

  "chat.composer.voice.notConfigured": "El reconocimiento de voz no está configurado. Activa la transcripción local en Configuración › Voz o marca “Reconocimiento de voz (ASR)” en las capacidades del modelo en Configuración › Modelos antes de grabar.",

  "chat.composer.voice.goSettings": "Abrir ajustes",
  "chat.composer.voice.privacy.lan":
    "Tu grabación solo va al endpoint de la red privada {host}: nunca sale de tu red",
  "chat.composer.voice.privacy.machine":
    "Tu grabación solo va al endpoint local {host}: nunca sale de este equipo",
  "chat.composer.voice.privacy.providers":
    "Tu grabación se subirá a uno de tus proveedores de transcripción configurados: {labels}",
  "chat.composer.voice.privacy.public": "Tu grabación se subirá a {host}",
  "chat.composer.voice.recording":
    "Grabando {elapsed}: haz clic para detener y transcribir; Alt+clic para cancelar",
  "chat.composer.voice.start": "Entrada de voz (atajo)",
  "chat.composer.voice.transcribing": "Transcribiendo…",
  "chat.composer.workspaceFileDragHint":
    "Suelta para mencionar este archivo o carpeta",
  "chat.composerEdit.applyQueue.cancel": "Solo este mensaje",
  "chat.composerEdit.applyQueue.confirm": "Aplicar a la cola",
  "chat.composerEdit.applyQueue.failed":
    "No se pudo aplicar a los mensajes en cola",
  "chat.composerEdit.applyQueue.mode":
    "Cambiaste el modo de permisos a {mode}. ¿Quieres aplicarlo también a todos los mensajes en cola?",
  "chat.composerEdit.applyQueue.model":
    "Cambiaste el modelo a {model}. ¿Quieres aplicarlo también a todos los mensajes en cola?",
  "chat.composerEdit.applyQueue.modelAndMode":
    "Cambiaste el modo de permisos a {mode} y el modelo a {model}. ¿Quieres aplicarlo también a todos los mensajes en cola?",
  "chat.composerEdit.applyQueue.title": "¿Aplicar a los mensajes en cola?",
  "chat.composerEdit.busy":
    "Espera a que termine el envío o la carga actual antes de editar.",
  "chat.composerEdit.editingQueueItem": "Editando un mensaje en cola",
  "chat.composerEdit.editingUserQuery": "Editando tu último mensaje",
  "chat.composerEdit.inComposerHint": "Editando abajo",
  "chat.composerEdit.invalid.editLockLost":
    "La edición se liberó desde otro dispositivo. Al enviarlo se creará un mensaje nuevo.",
  "chat.composerEdit.invalid.notLatest":
    "Este ya no es el último mensaje. Al enviarlo se creará un mensaje nuevo.",
  "chat.composerEdit.invalid.queueItemRemoved":
    "El mensaje ya no está en la cola. Al enviarlo se creará un mensaje nuevo.",
  "chat.composerEdit.kindMismatch.goal":
    "Un mensaje de objetivo debe conservar el prefijo /goal.",
  "chat.composerEdit.kindMismatch.text":
    "Un mensaje normal no se puede convertir en un comando /goal.",
  "chat.composerEdit.lockFailed.generic":
    "No se pudo editar este mensaje. Inténtalo de nuevo.",
  "chat.composerEdit.lockFailed.locked":
    "Este mensaje se está editando en otra ventana o dispositivo.",
  "chat.composerEdit.lockFailed.reserved":
    "Este mensaje se está enviando y no se puede editar.",
  "chat.composerEdit.saveFailed":
    "No se pudo guardar la edición. Inténtalo de nuevo.",
  "chat.composerEdit.switchConfirm": "Descartar y cambiar",
  "chat.composerEdit.switchDescription":
    "Si cambias a otro mensaje, se descartará tu edición actual.",
  "chat.composerEdit.switchTitle": "¿Descartar la edición actual?",
  "chat.contextCompaction.completed": "Contexto comprimido",
  "chat.contextCompaction.completedAuto": "Contexto comprimido automáticamente",
  "chat.contextCompaction.failed": "No se pudo comprimir el contexto",
  "chat.contextCompaction.interrupted": "Compresión del contexto interrumpida",
  "chat.contextCompaction.retry": "Reintentar",
  "chat.contextCompaction.retrying":
    "Reintentando la compresión del contexto ({attempt}/{maxAttempts})",
  "chat.contextCompaction.skipped":
    "El contexto está actualizado; no es necesario comprimirlo",
  "chat.contextCompaction.started": "Comprimiendo contexto",
  "chat.contextOptimization.completed": "Conversación optimizada",
  "chat.contextOptimization.failed": "No se pudo optimizar la conversación",
  "chat.contextOptimization.interrupted":
    "Optimización de la conversación detenida",
  "chat.contextOptimization.skipped":
    "No es necesario optimizar la conversación",
  "chat.contextOptimization.started": "Optimizando la conversación",
  "chat.contextUsage": "Uso de contexto: {used} de {total}",
  "chat.contextUsage.breakdown": "Fuentes de contexto",
  "chat.contextUsage.breakdown.mcpTools": "Herramientas MCP",
  "chat.contextUsage.breakdown.messages": "Mensajes",
  "chat.contextUsage.breakdown.metaUserContext": "Metacontexto",
  "chat.contextUsage.breakdown.skills": "Habilidades",
  "chat.contextUsage.breakdown.systemPrompt": "Prompt del sistema",
  "chat.contextUsage.breakdown.systemTools": "Herramientas del sistema",
  "chat.contextUsage.breakdown.toolPrompt": "Prompt de herramientas",
  "chat.contextUsage.cacheHitRate": "Tasa media de aciertos de caché",
  "chat.contextUsage.compress": "Comprimir",
  "chat.contextUsage.compressDescription":
    "Envía {command} para comprimir el contexto actual",
  "chat.contextUsage.title": "Ventana de contexto",
  "chat.contextUsageDescription":
    "El texto del prompt, las llamadas a herramientas y las respuestas comparten esta ventana de contexto.",
  "chat.cuaPermission.openAccessibility":
    "Abrir configuración de Accesibilidad",
  "chat.cuaPermission.openFailed":
    "No se pudieron abrir los permisos de CUA: {error}",
  "chat.cuaPermission.openScreenRecording": "Abrir Grabación de pantalla",
  "chat.cuaPermission.opening": "Abriendo...",
  "chat.cuaReadiness.toolsNotLoaded":
    "Quin Computer Use aún se está preparando: sus herramientas todavía no se han cargado ({count} cargadas). Concede los permisos de abajo; las herramientas aparecerán cuando el proceso auxiliar esté listo.",
  "chat.cuaReadiness.toolsPreparing":
    "Quin Computer Use aún se está preparando: sus herramientas todavía no se han cargado. Concede los permisos de abajo; las herramientas aparecerán cuando el proceso auxiliar esté listo.",
  "chat.draft.suggestedPrompt.createPdf": "Crear un PDF",
  "chat.draft.suggestedPrompt.createPdf.prompt":
    "Crea un documento PDF basado en el contenido del espacio de trabajo actual.",
  "chat.draft.suggestedPrompt.plugin.documentSkills":
    "Habilidades de documentos",
  "chat.draft.suggestedPrompt.plugin.github": "Github",
  "chat.draft.suggestedPrompt.pluginFlow.checking":
    "Comprobando el estado del plugin…",
  "chat.draft.suggestedPrompt.pluginFlow.confirm": "Confirmar",
  "chat.draft.suggestedPrompt.pluginFlow.enableConfirmation":
    "Activar el plugin {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.enableFailed":
    "Error al activar el plugin",
  "chat.draft.suggestedPrompt.pluginFlow.enableSucceeded":
    "Plugin activado correctamente",
  "chat.draft.suggestedPrompt.pluginFlow.enabling": "Activando el plugin…",
  "chat.draft.suggestedPrompt.pluginFlow.installConfirmation":
    "Instalar el plugin {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.installFailed":
    "Error al instalar el plugin",
  "chat.draft.suggestedPrompt.pluginFlow.installFailureToast":
    "No se pudo instalar {pluginLabel}: {error}",
  "chat.draft.suggestedPrompt.pluginFlow.installReturnedEmpty":
    "No se devolvió ningún plugin instalado",
  "chat.draft.suggestedPrompt.pluginFlow.installSucceeded":
    "Instalación correcta",
  "chat.draft.suggestedPrompt.pluginFlow.installTimedOut":
    "Se agotó el tiempo de instalación",
  "chat.draft.suggestedPrompt.pluginFlow.installing": "Instalando el plugin…",
  "chat.draft.suggestedPrompt.pluginUnavailable":
    "El plugin {pluginLabel} no está activado o instalado",
  "chat.draft.suggestedPrompt.recentCommits":
    "Revisar los commits de los últimos 7 días",
  "chat.draft.suggestedPrompt.recentCommits.prompt":
    "Revisa los commits de Git de los últimos 7 días en este espacio de trabajo, resume los cambios principales e identifica posibles riesgos.",
  "chat.edit.resetConversationAndFiles": "Restablecer también los archivos",
  "chat.edit.resetConversationAndFiles.available":
    "Restaurar los archivos de este turno, restablecer la conversación y enviar",
  "chat.edit.resetConversationAndFiles.noFiles":
    "Este turno no tiene cambios de archivos reversibles",
  "chat.edit.resetConversationAndFiles.reverted":
    "Los cambios de archivos de este turno ya se deshicieron",
  "chat.edit.resetConversationAndFiles.running":
    "Espera a que se detenga el trabajo actual",
  "chat.edit.resetConversationAndFiles.tooltip":
    "Revertir los cambios de archivos de este turno al enviar",
  "chat.edit.resetConversationAndFiles.unavailable":
    "La sesión está en ejecución o tiene una solicitud pendiente. Podrás deshacer cuando termine.",
  "chat.edit.workspaceConflict.conversationOnly":
    "Restablecer solo el chat y enviar",
  "chat.edit.workspaceConflict.description":
    "No se modificó el historial de conversación. Revisa los archivos en conflicto o ignorados y, después, restablece solo la conversación o cancela.",
  "chat.edit.workspaceConflict.title":
    "No se pudieron restablecer los archivos de forma segura",
  "chat.elicitation.collapseDialog": "Contraer cuadro de diálogo de preguntas",
  "chat.elicitation.collapseQuestion": "Contraer pregunta",
  "chat.elicitation.continue": "Continuar",
  "chat.elicitation.countdownSeconds": "{seconds} s",
  "chat.elicitation.customAnswer": "Respuesta personalizada",
  "chat.elicitation.customAnswer.placeholder": "Escribe tu respuesta...",
  "chat.elicitation.dismiss": "Descartar",
  "chat.elicitation.expandDialog": "Expandir cuadro de diálogo de preguntas",
  "chat.elicitation.expandQuestion": "Expandir pregunta",
  "chat.elicitation.keyboardHint":
    "Usa Tab o las flechas para elegir y pulsa Enter o Espacio para seleccionar",
  "chat.elicitation.nextQuestion": "Pregunta siguiente",
  "chat.elicitation.noAnswerProvided": "No se proporcionó respuesta",
  "chat.elicitation.noQuestions": "No hay preguntas disponibles.",
  "chat.elicitation.planApproval.approve": "Aprobar",
  "chat.elicitation.planApproval.approveDescription":
    "Salir del modo Plan y comenzar la implementación.",
  "chat.elicitation.previousQuestion": "Pregunta anterior",
  "chat.elicitation.review": "Revisar",
  "chat.elicitation.submit": "Enviar",
  "chat.elicitation.title": "Se requiere tu respuesta",
  "chat.empty.cliMenu": "Elegir CLI",
  "chat.empty.createWorkspace.error.createFailed":
    "No se pudo crear el espacio de trabajo.",
  "chat.empty.createWorkspace.error.required":
    "El nombre del espacio de trabajo es obligatorio.",
  "chat.empty.createWorkspace.error.separator":
    "El nombre del espacio de trabajo no puede contener / ni \\.",
  "chat.empty.createWorkspace.locationHint": "Ubicación: {path}",
  "chat.empty.createWorkspace.placeholder": "Nombre del espacio de trabajo",
  "chat.empty.createWorkspace.title": "Crear espacio de trabajo",
  "chat.empty.description": "Inicia una nueva tarea en {workspace}",
  "chat.empty.description.afterWorkspace": "",
  "chat.empty.description.beforeWorkspace": "Inicia una nueva tarea en",
  "chat.empty.detachProject": "Quitar la selección del proyecto actual",
  "chat.empty.greeting.afternoon":
    "¡Buenas tardes! Deja el resto en mis manos.",
  "chat.empty.greeting.evening": "Buenas noches, buen trabajo hoy",
  "chat.empty.greeting.lateNight": "Ya es tarde: no olvides cuidarte.",
  "chat.empty.greeting.morning": "Buenos días, ¿en qué puedo ayudarte?",
  "chat.empty.greeting.morningEarly": "Buenos días, listo cuando tú lo estés",
  "chat.empty.greeting.noon": "¿Un descanso al mediodía?",
  "chat.empty.greeting.office": "¿Qué tienes pendiente hoy? Déjamelo a mí.",
  "chat.empty.home": "Carpeta personal",
  "chat.empty.selectProject": "Seleccionar proyecto",
  "chat.empty.title": "Inicia una conversación",
  "chat.empty.workOutsideProject": "Trabajar fuera de un proyecto",
  "chat.empty.workspaceMenu": "Elegir espacio de trabajo",
  "chat.empty.workspaceSearchEmpty": "No hay proyectos que coincidan",
  "chat.empty.workspaceSearchPlaceholder": "Buscar proyectos o dispositivos",
  "chat.emptyResult.description":
    "Esta tarea finalizó sin contenido en el chat. Puede que se detuviera antes de que el modelo generara una respuesta.",
  "chat.emptyResult.title": "Sin contenido visible",
  "chat.error.action.refreshQuota": "Actualizar cuota",
  "chat.error.action.relogin": "Volver a iniciar sesión",
  "chat.error.action.retryLater": "Inténtalo más tarde",
  "chat.error.action.switchModel": "Cambiar modelo",
  "chat.error.collapseDetails": "Ocultar detalles",
  "chat.error.connectionLost": "Se perdió la conexión con el agente",
  "chat.error.copyFailed":
    "No se pudieron copiar los detalles del error: {error}",
  "chat.error.copyFull": "Copiar",
  "chat.error.copyFull.copied": "Se copiaron todos los detalles del error",
  "chat.error.copyTraceId": "Copiar TraceID",
  "chat.error.dismiss": "Descartar error",
  "chat.error.expandDetails": "Mostrar detalles",
  "chat.error.feedback": "Informar de un problema",
  "chat.error.feedbackOpened":
    "Se abrió el formulario de comentarios con el contexto del error adjunto",
  "chat.error.modelSettings": "Configuración de modelos",
  "chat.error.noAvailableModel":
    "No hay ningún modelo disponible. Mejora tu plan o configura un modelo personalizado.",
  "chat.error.processExited": "El proceso del agente se cerró inesperadamente",
  "chat.error.reloginProvider": "Iniciar sesión en {provider}",
  "chat.error.retry": "Reintentar",
  "chat.error.sendFailed": "No se pudo enviar. Inténtalo más tarde.",
  "chat.error.setModels": "Configurar",
  "chat.followup.addToQueue": "Añadir a la cola",
  "chat.followup.guideCurrent": "Guiar ejecución actual",
  "chat.followup.sendNow": "Enviar ahora",
  "chat.generateImage.action": "Generar imagen",
  "chat.generateImage.cost": "Coste {amount}",
  "chat.generateImage.costUnknown":
    "Coste desconocido (este proveedor no tiene precio configurado)",
  "chat.generateImage.count": "Imágenes",
  "chat.generateImage.downgraded":
    "Se usó el proveedor de reserva «{provider}» (el anterior falló; {tried} probados en total).",
  "chat.generateImage.failed":
    "La generación de imágenes falló. Revisa los registros o activa la capacidad de generación de imágenes en tu proveedor.",
  "chat.generateImage.imageReadFailed": "No se pudo leer la imagen",
  "chat.generateImage.promptLabel": "Indicación",
  "chat.generateImage.promptPlaceholder":
    "Describe la imagen que quieres. P. ej., un gato dormitando sobre un lienzo, acuarela",
  "chat.generateImage.resultLabel": "Resultado",
  "chat.generateImage.submit": "Generar",
  "chat.generateImage.success": "Se generaron {count} imagen(es). {cost}",
  "chat.goal.planModeBlocked":
    "El objetivo no está disponible en el modo Plan. Cambia de modo para continuar.",
  "chat.goal.runningBlocked":
    "Establece un objetivo cuando termine la tarea actual.",
  "chat.goalBanner.label": "Objetivo",
  "chat.goalVerification.cancelled": "Verificación del objetivo interrumpida",
  "chat.goalVerification.checking": "Verificando objetivo",
  "chat.goalVerification.complete": "Objetivo completado, finalizando tarea",
  "chat.goalVerification.incomplete": "Objetivo incompleto, continuando",
  "chat.goalVerification.openSummary": "Expandir resumen",
  "chat.highspeed.cardExpiredFallback":
    "La tarjeta Highspeed ha caducado. El resto de este turno continuará con el modelo original.",
  "chat.highspeed.expiresAt": "La tarjeta Highspeed caduca a las {time}",
  "chat.highspeed.generatedBy": "Generado por Highspeed",
  "chat.highspeed.label": "Highspeed",
  "chat.highspeed.modelLocked":
    "El modelo está bloqueado mientras Highspeed está activo",
  "chat.highspeed.originalModel": "Modelo original: {model}",
  "chat.highspeed.remainingTime": "Tiempo restante: {time}",
  "chat.highspeed.requestFailedFallback":
    "Highspeed no está disponible temporalmente. El resto de este turno continuará con el modelo original.",
  "chat.highspeed.savedDuration": "Ahorro de aprox. {duration}",
  "chat.highspeed.share": "Compartir esta ejecución acelerada",
  "chat.highspeed.shareAction": "Compartir",
  "chat.highspeed.shareFailed":
    "No se pudo compartir. Inténtalo de nuevo más tarde.",
  "chat.highspeed.statusTag": "HighSpeed",
  "chat.highspeed.viewAction": "Ver",
  "chat.history.duration.day": "d",
  "chat.history.duration.hour": "h",
  "chat.history.duration.minute": "min",
  "chat.history.duration.second": "s",
  "chat.history.loadOlderMessages": "Cargar mensajes anteriores",
  "chat.history.loadingOlderMessages": "Cargando mensajes anteriores...",
  "chat.history.stopped": "Detenido",
  "chat.history.topicInterrupted": "Interrumpido por un nuevo mensaje",
  "chat.history.worked": "Procesado",
  "chat.history.workedFor": "Trabajó durante {duration}",
  "chat.history.workingFor": "Trabajando durante {duration}",
  "chat.hooks.label": "Hooks",
  "chat.hooks.source.plugin": "Plugin",
  "chat.hooks.source.project": "Espacio de trabajo",
  "chat.hooks.source.user": "Usuario",
  "chat.hooks.state.blocked": "Bloqueado",
  "chat.hooks.state.cancelled": "Cancelado",
  "chat.hooks.state.completed": "Completado",
  "chat.hooks.state.failed": "Error",
  "chat.hooks.state.running": "En ejecución",
  "chat.hooks.state.timedOut": "Tiempo agotado",
  "chat.interactionOrigin.subagent": "Subagente",
  "chat.interactionOrigin.subagent.named": "Subagente · {description}",
  "chat.interactionOrigin.subagent.title":
    "Solicitud del subagente: {agentType}",
  "chat.interactionOrigin.subagent.titleNamed":
    "Solicitud del subagente: {agentType} · {description}",
  "chat.loading.working": "Trabajando",
  "chat.longRunning.collapse": "Contraer el panel de tareas de larga duración",
  "chat.longRunning.elapsedMinutesSeconds":
    "En ejecución desde hace {minutes} min {seconds} s",
  "chat.longRunning.elapsedSeconds": "En ejecución desde hace {seconds} s",
  "chat.longRunning.expand": "Expandir el panel de tareas de larga duración",
  "chat.mention.back": "Volver a las categorías",
  "chat.mention.category.empty": "No hay categorías de mención disponibles",
  "chat.mention.category.files": "Archivos",
  "chat.mention.category.files.description":
    "Busca archivos del espacio de trabajo e inserta una referencia",
  "chat.mention.category.files.searching":
    "Buscar «{query}» en los archivos del espacio de trabajo",
  "chat.mention.category.loading": "Buscando...",
  "chat.mention.category.results": "{count} coincidencias",
  "chat.mention.emptyResults": "No hay menciones que coincidan",
  "chat.mention.files.empty": "No hay archivos que coincidan",
  "chat.mention.files.title": "Archivos",
  "chat.mention.plugins.conflict":
    "El nombre entra en conflicto con otro plugin activado",
  "chat.mention.plugins.empty": "No hay plugins disponibles para referenciar",
  "chat.mention.plugins.title": "Plugins",
  "chat.mention.searchHint":
    "Escribe para buscar plugins, archivos o conversaciones",
  "chat.mention.searching": "Filtrando: {query}",
  "chat.mention.selectItem": "Elige un elemento para insertarlo en el editor",
  "chat.mention.sessions.empty": "No hay sesiones recientes que coincidan",
  "chat.mention.sessions.searchHint": "Escribe para buscar sesiones recientes",
  "chat.mention.sessions.title": "Sesiones",
  "chat.mention.skills.empty": "No hay habilidades que coincidan",
  "chat.mention.skills.searchHint": "Escribe para buscar habilidades",
  "chat.mention.skills.title": "Habilidades",
  "chat.mention.subagents.empty": "No hay agentes que coincidan",
  "chat.mention.subagents.title": "Agentes",
  "chat.mention.title": "Mención",
  "chat.mention.whiteboards.empty": "No hay pizarras que coincidan",
  "chat.mention.whiteboards.strokeCount": "{count} trazos",
  "chat.mention.whiteboards.title": "Pizarras",
  "chat.message.bodyPreview.loadFull": "Ver mensaje completo",
  "chat.message.bodyPreview.loading": "Cargando...",
  "chat.message.bodyPreview.notice":
    "Esta respuesta es extensa. Solo se muestra una vista previa ({previewBytes} / {fullBytes}).",
  "chat.message.bodyPreview.retry": "Error al cargar, reintentar",
  "chat.message.collapse": "Contraer",
  "chat.message.copy": "Copiar",
  "chat.message.copy.copied": "Copiado",
  "chat.message.copy.requiresFull":
    "Carga el mensaje completo antes de copiarlo",
  "chat.message.dislike": "No me gusta",
  "chat.message.disliked": "No te gusta",
  "chat.message.edit": "Editar",
  "chat.message.expand": "Expandir",
  "chat.message.fork": "Bifurcar",
  "chat.message.fork.derivedFrom": "Bifurcada de una conversación",
  "chat.message.fork.derivedFromMissing":
    "Bifurcada de una conversación anterior (se perdió la información de seguimiento)",
  "chat.message.fork.failed": "No se pudo bifurcar la sesión: {error}",
  "chat.message.fork.here": "Bifurcar en la carpeta actual",
  "chat.message.fork.hereWorktree": "Bifurcar en el worktree actual",
  "chat.message.fork.noCheckpoint":
    "No se encontró el punto de control de la bifurcación",
  "chat.message.fork.parentMissing": "La conversación de origen ya no existe",
  "chat.message.fork.targetMessageMissing":
    "El mensaje de origen ya no existe en la conversación",
  "chat.message.fork.toWorktree": "Bifurcar en un nuevo worktree",
  "chat.message.fork.toWorktreeHint": "Incluye los cambios sin confirmar",
  "chat.message.fork.unavailable": "Podrás bifurcar cuando termine la tarea",
  "chat.message.fork.unsupported":
    "El agente actual aún no admite bifurcaciones",
  "chat.message.fork.worktreeUnsupported":
    "No compatible con esta versión del agente",
  "chat.message.forking": "Bifurcando...",
  "chat.message.like": "Me gusta",
  "chat.message.liked": "Te gusta",
  "chat.message.link.openInQuin": "Abrir en Quin Work",
  "chat.message.mailbox.from": "Nuevo mensaje de {sessionId}",
  "chat.message.restore": "Restaurar",
  "chat.message.retry": "Reintentar",
  "chat.message.sentByScheduledTask": "Enviado por una tarea programada",
  "chat.message.time.yesterday": "Ayer {time}",
  "chat.message.toolSlice.loadMore": "Cargar más llamadas a herramientas",
  "chat.message.toolSlice.loading": "Cargando...",
  "chat.message.toolSlice.notice":
    "Mostrando {shown} / {total} llamadas a herramientas.",
  "chat.message.toolSlice.retry": "Error al cargar, reintentar",
  "chat.message.toolSnapshot.loadAll": "Cargar todos los datos de herramientas",
  "chat.message.toolSnapshot.loading": "Cargando...",
  "chat.message.toolSnapshot.notice":
    "{toolCount} llamadas a herramientas ({fullBytes}) en total; vista previa de {previewBytes}.",
  "chat.message.toolSnapshot.retry": "Error al cargar, reintentar",
  "chat.message.turnSteer.guided": "Conversación guiada",
  "chat.message.turnSteer.pending": "Esperando para guiar la ejecución actual…",
  "chat.modelChange.switched": "Modelo cambiado {from} → {to}",
  "chat.modelChange.using": "Usando {model}",
  "chat.modelChangeNotice.changed": "Se cambió de {fromModel} a {toModel}",
  "chat.modelSwitch.contextWindowGuard.compress": "Comprimir",
  "chat.modelSwitch.contextWindowGuard.description":
    "Esta conversación ha usado {used} tokens, lo que supera el contexto disponible de {modelName}, que es de {target} tokens tras reservar la salida máxima.\nPrimero comprime la conversación actual con el modelo actual. Si el contexto comprimido cabe, Quin continuará con el cambio de modelo.",
  "chat.modelSwitch.contextWindowGuard.runningBlocked":
    "Esta conversación ha usado más contexto del disponible en el modelo de destino tras reservar la salida máxima. Hay que comprimir la conversación antes de cambiar de modelo, pero la tarea actual sigue en ejecución y no se puede comprimir el contexto ahora. Espera a que termine la tarea y vuelve a cambiar de modelo.",
  "chat.modelSwitch.contextWindowGuard.stillTooLarge":
    "Tras la compresión, el contexto usado por esta conversación sigue siendo mayor que el contexto disponible del modelo de destino tras reservar la salida máxima. Se canceló el cambio de modelo.",
  "chat.modelSwitch.contextWindowGuard.title":
    "Comprime el contexto antes de cambiar de modelo",
  "chat.officeSuggestions.closeDescription":
    "Puedes volver a activarlas en Configuración.",
  "chat.officeSuggestions.closeError":
    "No se pudieron desactivar las sugerencias. Vuelve a intentarlo.",
  "chat.officeSuggestions.closeTitle": "¿Desactivar las sugerencias de tareas?",
  "chat.officeSuggestions.refresh": "Ver más",
  "chat.officeSuggestions.saveError":
    "No se pudo guardar la configuración de sugerencias. Vuelve a intentarlo.",
  "chat.officeSuggestions.setting": "Sugerencias proactivas de tareas",
  "chat.officeSuggestions.settingDescription":
    "Disponible solo en el modo oficina.",
  "chat.pendingCommand.discarded":
    "Una entrada enviada antes de que se reiniciara la CLI no llegó a la conversación. Confirma si quieres enviarla de nuevo.",
  "chat.pendingCommand.dismiss": "Más tarde",
  "chat.pendingCommand.resend": "Enviar de nuevo",
  "chat.permission.allowAlways.description.command":
    "No volver a preguntar por el mismo comando",
  "chat.permission.allowAlways.description.file":
    "No volver a preguntar por la misma operación de archivo",
  "chat.permission.allowAlways.description.generic":
    "No volver a preguntar por la misma solicitud de permiso",
  "chat.permission.allowAndSwitch": "Permitir y cambiar a {mode}",
  "chat.permission.allowCommand": "Permitir siempre este comando",
  "chat.permission.allowCommand.description":
    "No volver a preguntar por comandos coincidentes en este proyecto",
  "chat.permission.allowForProject": "Permitir siempre en este proyecto",
  "chat.permission.allowForSession": "Permitir en esta sesión",
  "chat.permission.allowOnce.description": "Permitir solo esta vez",
  "chat.permission.approve": "Permitir",
  "chat.permission.approveAlways": "Permitir siempre",
  "chat.permission.awaitingApproval": "Esperando aprobación",
  "chat.permission.cua.allowForProject":
    "Permitir siempre Computer Use en este proyecto",
  "chat.permission.cua.allowForProject.description":
    "No volver a preguntar por acciones oficiales de Computer Use en este proyecto",
  "chat.permission.deny": "Denegar",
  "chat.permission.denyAlways": "Denegar siempre",
  "chat.permission.denyAlways.description.command":
    "Rechazar siempre el mismo comando en el futuro",
  "chat.permission.denyAlways.description.file":
    "Rechazar siempre la misma operación de archivo en el futuro",
  "chat.permission.denyAlways.description.generic":
    "Rechazar siempre la misma solicitud de permiso en el futuro",
  "chat.permission.denyOnce.description": "Rechazar por ahora",
  "chat.permission.feedback.ariaLabel":
    "Comentario opcional para el modelo al denegar",
  "chat.permission.feedback.placeholder":
    "Dile al modelo qué hacer en su lugar...",
  "chat.permission.fileChange.add": "Crear",
  "chat.permission.fileChange.addMany": "Crea {count} archivos",
  "chat.permission.fileChange.mixedMany": "Actualizar {count} archivos",
  "chat.permission.fileChange.update": "Editar",
  "chat.permission.fileChange.updateMany": "Actualiza {count} archivos",
  "chat.permission.files": "Archivos",
  "chat.permission.fullAccess": "Acceso total",
  "chat.permission.fullAccess.description":
    "Concede al agente acceso total sin más confirmaciones.",
  "chat.permission.keyboardHint":
    "Usa Tab o las flechas para elegir y pulsa Enter para confirmar",
  "chat.permission.responseFailed":
    "La aprobación no se completó. Vuelve a intentarlo.",
  "chat.permission.scope.commandPrefix": "Prefijo del comando",
  "chat.permission.scope.exactCommand": "Solo el comando exacto",
  "chat.permission.switchAction": "Permitir y cambiar a",
  "chat.permission.switchMode.placeholder": "Plan de implementación",
  "chat.permission.switchProjectHint":
    "Las nuevas sesiones de este proyecto también usarán este modo.",
  "chat.permission.title": "Se requiere permiso",
  "chat.permission.workflow.allowForSession": "Permitir siempre en esta sesión",
  "chat.permission.workflow.allowForSession.adjusted":
    "Esta ejecución usa la configuración ajustada; las siguientes no preguntarán y usarán su propia configuración",
  "chat.permission.workflow.allowForSession.description":
    "No volver a preguntar por flujos de trabajo en esta sesión",
  "chat.permission.workflow.allowOnce.adjusted":
    "Ejecutar una vez con la configuración ajustada",
  "chat.permission.workflow.amend.title": "¿Ajustar este flujo de trabajo?",
  "chat.permission.workflow.amends": "Ajusta la ejecución",
  "chat.permission.workflow.amends.running": "aún en ejecución, se detendrá",
  "chat.permission.workflow.amends.scriptUnchanged": "script sin cambios",
  "chat.permission.workflow.hideScript": "Ocultar script completo",
  "chat.permission.workflow.hole.title": "¿Completar este hueco?",
  "chat.permission.workflow.holes.label": "Huecos",
  "chat.permission.workflow.holes.note":
    "La ejecución se pausa en un hueco hasta que el agente lo complete.",
  "chat.permission.workflow.maxConcurrency":
    "Como máximo {count} subagentes a la vez",
  "chat.permission.workflow.refine": "Ajustar",
  "chat.permission.workflow.refine.placeholder":
    "Describe cómo debería cambiar el flujo de trabajo…",
  "chat.permission.workflow.save.args": "Argumentos",
  "chat.permission.workflow.save.args.default": "Predeterminado",
  "chat.permission.workflow.save.args.name": "Nombre",
  "chat.permission.workflow.save.args.required": "Obligatorio",
  "chat.permission.workflow.save.args.requiredNo": "Opcional",
  "chat.permission.workflow.save.args.requiredYes": "Obligatorio",
  "chat.permission.workflow.save.args.type": "Tipo",
  "chat.permission.workflow.save.description": "Descripción",
  "chat.permission.workflow.save.overwriteHint":
    "Ya existe un flujo de trabajo con este nombre en esta ruta. Al guardar se reemplazará el archivo completo.",
  "chat.permission.workflow.save.overwriteTitle":
    "¿Sobrescribir el flujo de trabajo guardado existente?",
  "chat.permission.workflow.save.path": "Ruta",
  "chat.permission.workflow.save.title":
    "¿Guardar este flujo de trabajo en el proyecto?",
  "chat.permission.workflow.save.whenToUse": "Cuándo usarlo",
  "chat.permission.workflow.saved.args": "Argumentos",
  "chat.permission.workflow.saved.badge": "Flujo de trabajo guardado",
  "chat.permission.workflow.saved.scope.project": "proyecto",
  "chat.permission.workflow.settings.limit.lead": "Como máximo",
  "chat.permission.workflow.settings.limit.none": "sin límite propio",
  "chat.permission.workflow.settings.limit.trail": "subagentes a la vez",
  "chat.permission.workflow.settings.model.lead":
    "Los subagentes se ejecutan con",
  "chat.permission.workflow.settings.model.leadDefault":
    "De forma predeterminada, los subagentes se ejecutan con",
  "chat.permission.workflow.settings.model.noCatalog":
    "Los subagentes mantienen el modelo de la sesión",
  "chat.permission.workflow.settings.model.noCatalogDefault":
    "De forma predeterminada, los subagentes mantienen el modelo de la sesión",
  "chat.permission.workflow.settings.model.noCatalogReason":
    "este agente no tiene catálogo de modelos",
  "chat.permission.workflow.settings.reset": "Volver al valor propuesto",
  "chat.permission.workflow.settings.was": "antes: {value}",
  "chat.permission.workflow.showScript": "Mostrar script completo",
  "chat.permission.workflow.subagentModel":
    "Los subagentes se ejecutan con {model}",
  "chat.permission.workflow.subagentModelDefault":
    "De forma predeterminada, los subagentes se ejecutan con {model}",
  "chat.permission.workflow.title": "¿Ejecutar este flujo de trabajo?",
  "chat.placeholder.followUpAsk": "Pide cambios adicionales",
  "chat.placeholder.followUpQueue":
    "Sigue escribiendo para poner en cola cambios adicionales",
  "chat.placeholder.loading": "Inicializando tarea...",
  "chat.placeholder.newTask":
    "Pregunta lo que quieras a Quin, usa @ para añadir contexto y / para comandos o capacidades",
  "chat.placeholder.newTaskMobile": "Pregunta lo que quieras a Quin…",
  "chat.plan.attachmentsBlocked":
    "El atajo /plan solo admite texto por ahora. Quita los adjuntos o el contexto e inténtalo de nuevo.",
  "chat.plan.removeMarker": "Quitar el modo Plan del próximo envío",
  "chat.planUsage.contextDetail": "{used} / {total}",
  "chat.planUsage.contextWindow": "Ventana de contexto actual",
  "chat.planUsage.noPlan":
    "No se encontró ningún Coding Plan activo para esta cuenta. Confirma que la cuenta conectada tiene una suscripción.",
  "chat.planUsage.noQuotaLimits":
    "No se encontró ninguna cuota del Coding Plan. Confirma que la cuenta conectada tenga un Coding Plan activo.",
  "chat.planUsage.open": "Detalles",
  "chat.planUsage.promptPool": "Bolsa de prompts de 5 horas",
  "chat.planUsage.promptReset": "Se restablece {time}",
  "chat.planUsage.providerFallback": "Proveedor actual",
  "chat.planUsage.title": "Uso del plan",
  "chat.planUsage.titleWithPlan": "Uso del plan {plan}",
  "chat.planUsage.toolQuota": "Uso mensual de MCP / herramientas",
  "chat.planUsage.toolRemaining":
    "Quedan {remaining} / {total} · se restablece {time}",
  "chat.planUsage.toolUsed": "{used} / {total} usados · se restablece {time}",
  "chat.planUsage.weeklyQuota": "Cuota semanal",
  "chat.planUsage.weeklyReset": "Se restablece {time}",
  "chat.plugins.browseMarketplace": "Explorar el mercado de plugins",
  "chat.plugins.loadError":
    "No se pudieron cargar los plugins. Vuelve a abrir el menú para intentarlo de nuevo.",
  "chat.pptxElements.many": "{count} elementos de diapositiva",
  "chat.pptxElements.one": "1 elemento de diapositiva",
  "chat.pptxElements.previewFileMissing":
    "La presentación referenciada ya no existe.",
  "chat.pptxElements.previewPageMissing":
    "La diapositiva {pageNumber} ya no existe. Se abrió la presentación en su lugar.",
  "chat.pptxElements.previewScopeUnavailable":
    "Esta referencia a la presentación no está disponible en el espacio de trabajo actual.",
  "chat.pptxElements.previewSourceChanged":
    "La presentación ha cambiado. Se abrió la diapositiva {pageNumber}, pero su contenido puede ser diferente.",
  "chat.pptxElements.remove": "Quitar elemento de diapositiva",
  "chat.preparing": "Preparando...",
  "chat.previewCards.audio": "Audio",
  "chat.previewCards.docx": "Documento · DOCX",
  "chat.previewCards.htmlWebsite": "Sitio web · HTML",
  "chat.previewCards.markdown": "Documento · MD",
  "chat.previewCards.noOpenApps": "No se encontraron apps",
  "chat.previewCards.openCard": "Abrir {title}",
  "chat.previewCards.openDefaultApp": "Abrir con la app predeterminada",
  "chat.previewCards.openExternal": "Abrir en el navegador",
  "chat.previewCards.openExternalFailed":
    "No se pudo abrir este archivo en el navegador",
  "chat.previewCards.pdf": "Documento · PDF",
  "chat.previewCards.pptx": "Presentación · PPTX",
  "chat.previewCards.text": "Texto · TXT",
  "chat.previewCards.video": "Vídeo",
  "chat.previewCards.website": "Sitio web",
  "chat.previewCards.xlsx": "Hoja de cálculo · XLSX",
  "chat.promptEnhance.cancel": "Cancelar mejora",
  "chat.promptEnhance.cancelDescription":
    "Haz clic de nuevo para cancelar la mejora del prompt en curso.",
  "chat.promptEnhance.cancelled": "Mejora del prompt cancelada",
  "chat.promptEnhance.description":
    "Refina el borrador actual con la configuración del modelo seleccionado.",
  "chat.promptEnhance.empty": "Escribe un prompt antes de mejorarlo",
  "chat.promptEnhance.error": "Error al mejorar el prompt. Inténtalo de nuevo.",
  "chat.promptEnhance.errorWithDetail": "Error al mejorar el prompt: {error}",
  "chat.promptEnhance.title": "Mejorar prompt",
  "chat.promptEnhance.unsupported":
    "El modelo seleccionado no ofrece actualmente una configuración de mejora directa.",
  "chat.promptPolish.cancel": "Cancelar",
  "chat.promptPolish.disabled.empty":
    "Escribe una instrucción antes de optimizar el prompt",
  "chat.promptPolish.disabled.structured":
    "El contenido incluye elementos estructurados que aún no se admiten",
  "chat.promptPolish.disabled.template":
    "Las entradas de plantilla no admiten optimización de prompt",
  "chat.promptPolish.failed.detail": "Error al optimizar el prompt: {detail}",
  "chat.promptPolish.failed.generic":
    "Error al optimizar el prompt. Se restauró el texto original. Puedes enviarlo directamente",
  "chat.promptPolish.loading": "Optimizando...",
  "chat.promptPolish.title": "Optimizar prompt",
  "chat.promptPolish.undo": "Deshacer la generación",
  "chat.queue.drag": "Arrastra para reordenar",
  "chat.queue.edit": "Editar",
  "chat.queue.editDraftConflict":
    "Envía o borra el borrador actual antes de editar un mensaje en cola.",
  "chat.queue.editLockedByOther":
    "Se está editando en otra ventana o dispositivo",
  "chat.queue.editRestoreFailed":
    "No se pudo devolver el mensaje en cola al editor. Inténtalo de nuevo.",
  "chat.queue.enqueue": "Poner mensaje en cola",
  "chat.queue.enqueue.description":
    "Pon en cola el borrador actual y envíalo automáticamente cuando termine la respuesta en curso.",
  "chat.queue.paused.error": "La cola se pausó porque la respuesta falló",
  "chat.queue.paused.generic": "La cola está en pausa",
  "chat.queue.paused.stopped":
    "La cola se pausó porque detuviste la respuesta actual",
  "chat.queue.releaseEdit": "Liberar",
  "chat.queue.remove": "Quitar mensaje de la cola",
  "chat.queue.resume": "Continuar",
  "chat.queue.resume.description":
    "Continuar enviando los elementos de la cola en orden",
  "chat.queue.runNow": "Ejecutar ahora",
  "chat.queue.sendConfirm.clear": "Vaciar cola",
  "chat.queue.sendConfirm.description":
    "Vas a enviar un mensaje. ¿Quieres borrar los {count} mensajes que estaban en cola?",
  "chat.queue.sendConfirm.keep": "Enviar mensaje",
  "chat.queue.sendConfirm.title": "¿Enviar mensaje?",
  "chat.queue.sendNow": "Guiar",
  "chat.queue.title": "Mensajes en cola ({count})",
  "chat.queue.turnSteer.steering": "Guiando la conversación",
  "chat.quickTask.bugfix": "Corregir errores",
  "chat.quickTask.bugfix.prompt":
    "Investiga los errores actuales del proyecto y corrígelos.",
  "chat.quickTask.ppt": "Presentación PPT",
  "chat.quickTask.ppt.prompt": "Ayúdame a crear una presentación PPT.",
  "chat.quickTask.scheduled": "Tarea programada",
  "chat.quickTask.scheduled.prompt":
    "Crea una tarea programada que se ejecute automáticamente a la hora que indique.",
  "chat.quickTask.weeklyReport": "Informe semanal",
  "chat.quickTask.weeklyReport.prompt":
    "Resume el avance de esta semana en un informe semanal.",
  "chat.quota.action.refresh": "Actualizar cuota",
  "chat.quota.action.renew": "Renovar",
  "chat.quota.action.switchModel": "Cambiar modelo",
  "chat.quota.action.switchProvider": "Cambiar proveedor",
  "chat.quota.action.upgrade": "Mejorar",
  "chat.quota.mcp.codingPlanRequired":
    "No tienes cuota de Quin MCP «{server}». Inicia sesión o consigue un Coding Plan para usarlo.",
  "chat.quota.mcp.quotaExhausted":
    "Quin MCP «{server}» agotó la cuota de hoy. Se restablecerá mañana.",
  "chat.quota.providerLimited":
    "Se alcanzó el límite de cuota o del plan de la cuenta actual. Mejora o ajusta el plan para continuar.",
  "chat.quota.startPlan.bucketActivityLow":
    "A {model} le queda un {percent} de su cuota promocional ({remaining} tokens).",
  "chat.quota.startPlan.bucketDailyLow":
    "A {model} le queda un {percent} de su cuota diaria ({remaining} tokens).",
  "chat.quota.startPlan.concurrentLimit":
    "El sistema está ocupado. Cambia de modelo, cambia a una suscripción de Coding Plan o inténtalo más tarde.",
  "chat.quota.startPlan.concurrentLimit.retryExhausted":
    "El sistema está ocupado y los reintentos automáticos alcanzaron el número máximo. Inténtalo más tarde o cambia a una suscripción de Coding Plan.",
  "chat.quota.startPlan.concurrentLimit.switchModel":
    "Se alcanzó el límite de solicitudes simultáneas del modelo actual. Cambia de modelo para continuar con la tarea actual.",
  "chat.quota.startPlan.dailyExhausted":
    "Se agotó la cuota de tu Start Plan. Cambia a una suscripción de Coding Plan o espera a que se restablezca la cuota.",
  "chat.quota.startPlan.modelExhausted":
    "Se agotó toda la cuota disponible de {model}. Cambia a otro modelo o a una suscripción de Coding Plan.",
  "chat.quota.startPlan.modelVeryLow":
    "A {model} le queda un {percent} de la cuota de su plan ({remaining} tokens).",
  "chat.readAloud.error.failed":
    "La lectura en voz alta falló. Comprueba que algún proveedor de modelos tenga activada la capacidad «síntesis de voz» en los ajustes.",
  "chat.readAloud.error.playback":
    "La reproducción falló: puede que no haya ningún dispositivo de salida de audio disponible.",
  "chat.readAloud.error.tooLarge":
    "El audio sintetizado es demasiado grande; léelo en fragmentos más cortos.",
  "chat.readAloud.error.tooLong":
    "Esta parte es demasiado larga para leerla de una vez; léela en fragmentos más cortos.",
  "chat.readAloud.progress": "Parte {index}/{count}",
  "chat.readAloud.start": "Leer en voz alta",
  "chat.readAloud.stop": "Detener la lectura",
  "chat.reasoning.durationFewSeconds": "unos segundos",
  "chat.reasoning.durationSeconds": "{seconds} segundos",
  "chat.reasoning.thinking": "Pensando",
  "chat.reasoning.thought": "Pensó",
  "chat.remoteGenerating": "Otro dispositivo está enviando un mensaje...",
  "chat.rewind.conflictConfirm":
    "Estos archivos se modificaron fuera de este turno. Forzar la reversión puede generar conflictos:\n\n{paths}",
  "chat.row.unreadable":
    "Este mensaje viene de una versión más reciente de Quin Work y no se puede mostrar aquí.",
  "chat.runtimeExit.dismiss": "Descartar",
  "chat.runtimeExit.generic":
    "El entorno de ejecución en segundo plano se cerró inesperadamente. Se interrumpieron las tareas y los subagentes en ejecución.",
  "chat.runtimeExit.outOfMemory":
    "El entorno de ejecución en segundo plano se cerró inesperadamente porque el sistema se quedó sin memoria. Es posible que otro programa esté usando mucha memoria. Se interrumpieron las tareas y los subagentes en ejecución.",
  "chat.scrollToBottom": "Desplazarse al final",
  "chat.selections.addToTask": "Añadir al chat",
  "chat.selections.askInSideChat": "Añadir en la conversación lateral",
  "chat.selections.comment": "Anotar",
  "chat.selections.count": "{count} anotaciones",
  "chat.selections.file": "{name} · Selección",
  "chat.selections.limit.single":
    "Una anotación puede citar como máximo 8000 caracteres.",
  "chat.selections.limit.total":
    "Las anotaciones pueden citar como máximo 16 000 caracteres en total.",
  "chat.selections.mixedCount": "{count} selecciones",
  "chat.selections.previewSideBlocked":
    "Resuelve primero las solicitudes pendientes en la tarea principal o en la conversación lateral.",
  "chat.selections.previewSideUnavailable":
    "Usa una tarea principal editable que admita conversaciones laterales.",
  "chat.selections.remove": "Eliminar anotación",
  "chat.selections.sideBlocked":
    "Resuelve la solicitud de la conversación lateral antes de añadir otra selección.",
  "chat.selections.type.assistant": "Mensaje del asistente",
  "chat.selections.type.reasoning": "Razonamiento",
  "chat.selections.type.tool": "Resultado de herramienta",
  "chat.selections.type.user": "Mensaje del usuario",
  "chat.send": "Enviar",
  "chat.send.description": "Envía el texto y los adjuntos actuales.",
  "chat.slash.app.side.description": "Abrir una nueva conversación lateral",
  "chat.slash.builtin.compact.description": "Compacta la conversación actual con instrucciones opcionales.",
  "chat.slash.builtin.dwf.description": "Enumera, cancela o reanuda ejecuciones de flujos de trabajo dinámicos.",
  "chat.slash.builtin.effort.description": "Muestra o cambia el esfuerzo de razonamiento de la sesión actual.",
  "chat.slash.builtin.expert.description": "Ejecuta o gestiona el flujo de trabajo experto.",
  "chat.slash.builtin.fork.description": "Bifurca una nueva sesión desde un punto de control del espacio de trabajo.",
  "chat.slash.builtin.goal.description": "Muestra o establece el objetivo de la sesión actual.",
  "chat.slash.builtin.help.description": "Muestra la ayuda de este comando de barra diagonal.",
  "chat.slash.builtin.init.description": "Crea o actualiza las instrucciones AGENTS.md del espacio de trabajo.",
  "chat.slash.builtin.locale.description": "Muestra o cambia el idioma de la interfaz.",
  "chat.slash.builtin.login.description": "Configura un proveedor de Coding Plan.",
  "chat.slash.builtin.logout.description": "Elimina las credenciales de inicio de sesión compartidas de Z.ai.",
  "chat.slash.builtin.mcp.description": "Muestra o gestiona los servidores MCP configurados.",
  "chat.slash.builtin.mode.description": "Muestra o cambia el modo de permisos actual.",
  "chat.slash.builtin.model.description": "Muestra o cambia el modelo de la sesión actual.",
  "chat.slash.builtin.new.description": "Inicia una sesión nueva en la TUI.",
  "chat.slash.builtin.plan.description": "Cambia al modo Plan y, opcionalmente, envía una tarea.",
  "chat.slash.builtin.plugins.description": "Abre el gestor de complementos.",
  "chat.slash.builtin.resume.description": "Reanuda una sesión guardada.",
  "chat.slash.builtin.rewind.description": "Inspecciona o restaura los puntos de control del espacio de trabajo.",
  "chat.slash.builtin.skill.description": "Enumera las habilidades o fuerza a que el siguiente mensaje cargue una.",
  "chat.slash.builtin.workflow.description": "Diseña y lanza un flujo de trabajo dinámico para una tarea.",
  "chat.slash.commands.title": "Comandos",
  "chat.slash.emptyResults": "No hay comandos de barra que coincidan",
  "chat.slash.emptyUnavailable":
    "No se ha publicado ningún comando de barra para la sesión actual de Quin Agent",
  "chat.slash.searchHint":
    "Escribe para buscar comandos, habilidades o agentes",
  "chat.slash.skills.empty": "No hay habilidades que coincidan",
  "chat.slash.skills.title": "Habilidades",
  "chat.slash.subagents.empty": "No hay agentes que coincidan",
  "chat.slash.subagents.title": "Agentes",
  "chat.slash.title": "Comandos y capacidades",
  "chat.statusPanel.agents": "Agentes",
  "chat.statusPanel.branch": "Rama",
  "chat.statusPanel.changes": "Cambios",
  "chat.statusPanel.clean": "Limpio",
  "chat.statusPanel.commitPush": "Confirmar / Enviar",
  "chat.statusPanel.endedAgents": "Finalizados",
  "chat.statusPanel.endedWorkflows": "Flujos de trabajo finalizados",
  "chat.statusPanel.environment": "Herramientas Git",
  "chat.statusPanel.goal": "Objetivo",
  "chat.statusPanel.openPlan": "Abrir el plan: {title}",
  "chat.statusPanel.planFallback": "Plan",
  "chat.statusPanel.runningAgentsValue": "{count} en ejecución",
  "chat.statusPanel.runningAgentsValuePlural": "{count} en ejecución",
  "chat.statusPanel.runningStatusValue": "{count} en segundo plano",
  "chat.statusPanel.runningStatusValuePlural": "{count} en segundo plano",
  "chat.statusPanel.runningStop": "Detener",
  "chat.statusPanel.sessionPlans": "Planes",
  "chat.statusPanel.terminals": "Terminales",
  "chat.statusPanel.todo": "Progreso",
  "chat.statusPanel.todoCompletedExpanded": "Ocultar {count} completados",
  "chat.statusPanel.todoCompletedFold": "{count} completados",
  "chat.statusPanel.todoEarlierFold": "{count} anteriores",
  "chat.statusPanel.todoLaterFold": "{count} posteriores",
  "chat.statusPanel.todoWaitingExpanded": "Ocultar {count} pendientes",
  "chat.statusPanel.todoWaitingFold": "{count} pendientes",
  "chat.statusPanel.workflows": "Flujos de trabajo",
  "chat.statusPanel.workflowsLive": "{count} en ejecución",
  "chat.stop": "Detener",
  "chat.stop.description":
    "Detiene solo la respuesta actual. Los mensajes en cola se conservan hasta que decidas continuar.",
  "chat.stop.short": "Detener",
  "chat.summaryGroup.change.completed.label": "Modificado",
  "chat.summaryGroup.change.completed.one": "Se modificó {count} archivo",
  "chat.summaryGroup.change.completed.other": "Se modificaron {count} archivos",
  "chat.summaryGroup.change.label": "Cambio",
  "chat.summaryGroup.change.one": "Modificar {count} archivo",
  "chat.summaryGroup.change.other": "Modificar {count} archivos",
  "chat.summaryGroup.explore.completed.one": "Se exploró {count} elemento",
  "chat.summaryGroup.explore.completed.other":
    "Se exploraron {count} elementos",
  "chat.summaryGroup.explore.one": "Explorar {count} elemento",
  "chat.summaryGroup.explore.other": "Explorar {count} elementos",
  "chat.summaryGroup.reasoning": "Razonamiento",
  "chat.summaryGroup.run.completed.one": "Se ejecutó {count} comando",
  "chat.summaryGroup.run.completed.other": "Se ejecutaron {count} comandos",
  "chat.summaryGroup.run.one": "Ejecutar {count} comando",
  "chat.summaryGroup.run.other": "Ejecutar {count} comandos",
  "chat.summaryGroup.separator": ", ",
  "chat.summaryGroup.unresolved.completed.one":
    "Se modificó {count} vez (ruta desconocida)",
  "chat.summaryGroup.unresolved.completed.other":
    "Se modificó {count} veces (ruta desconocida)",
  "chat.summaryGroup.unresolved.one":
    "Modificar {count} vez (ruta desconocida)",
  "chat.summaryGroup.unresolved.other":
    "Modificar {count} veces (ruta desconocida)",
  "chat.summaryPanel.displayMode": "Modo de visualización del panel de estado",
  "chat.summaryPanel.displayModeAuto": "Expandir automáticamente",
  "chat.summaryPanel.displayModeCollapsed": "Siempre contraído",
  "chat.summaryPanel.displayModeExpanded": "Siempre expandido",
  "chat.summaryPanel.duration.hours": "h",
  "chat.summaryPanel.duration.minutes": "min",
  "chat.summaryPanel.duration.seconds": "s",
  "chat.summaryPanel.goalIterationValue": "Iteración {count}",
  "chat.summaryPanel.openRunningSubagentSession": "Abrir sesión del subagente",
  "chat.summaryPanel.runningBackgroundTasks": "Tareas en segundo plano activas",
  "chat.summaryPanel.runningBackgroundTasksMiniValue":
    "{count} en segundo plano",
  "chat.summaryPanel.runningBackgroundTasksMiniValuePlural":
    "{count} en segundo plano",
  "chat.summaryPanel.showMini": "Contraer a cápsula",
  "chat.summaryPanel.showPanel": "Expandir el estado",
  "chat.summaryPanel.stopRunningBackgroundTask":
    "Detener la tarea en segundo plano en ejecución",
  "chat.summaryPanel.title": "Estado",
  "chat.summaryPanel.todoGoalIterationGroup": "Iteración {count}",
  "chat.summaryPanel.todoSessionGroup": "Sesión",
  "chat.target.clear": "Borrar objetivo",
  "chat.target.pause": "Pausar",
  "chat.target.resume": "Reanudar",
  "chat.target.status.active": "Activo",
  "chat.target.status.budget_limited": "Presupuesto limitado",
  "chat.target.status.complete": "Completado",
  "chat.target.status.paused": "En pausa",
  "chat.target.title": "Objetivo",
  "chat.toolCall.agent.backgroundActivity": "Actividad",
  "chat.toolCall.agent.backgroundActivityReceived":
    "Salida del subagente recibida",
  "chat.toolCall.agent.backgroundActivityRunningWaiting":
    "Ejecutándose en segundo plano, esperando salida",
  "chat.toolCall.agent.backgroundActivityStreaming":
    "Ejecutándose en segundo plano, sincronizando salida",
  "chat.toolCall.agent.backgroundActivityWaiting":
    "Esperando la salida del subagente",
  "chat.toolCall.agent.backgroundLaunch": "Iniciar",
  "chat.toolCall.agent.backgroundLaunchFailed": "Error al iniciar",
  "chat.toolCall.agent.backgroundLaunched": "Iniciado",
  "chat.toolCall.agent.backgroundLaunching": "Iniciando",
  "chat.toolCall.agent.backgroundProcess":
    "Proceso del agente en segundo plano",
  "chat.toolCall.agent.fallback": "Subagente",
  "chat.toolCall.agent.label": "Subagente",
  "chat.toolCall.agent.openInSidePane": "Abrir en el panel lateral",
  "chat.toolCall.agent.output": "Salida del subagente",
  "chat.toolCall.agent.output.empty": "Aún no hay salida",
  "chat.toolCall.agent.output.error": "Error de sincronización: {error}",
  "chat.toolCall.agent.output.hiddenRows":
    "Se omitieron {count} filas anteriores; abre la vista dividida para ver la salida completa",
  "chat.toolCall.agent.output.recentRows":
    "Últimas {visible} filas / {total} en total",
  "chat.toolCall.agent.output.syncing": "Sincronizando",
  "chat.toolCall.agent.outputFile": "Archivo de salida",
  "chat.toolCall.agent.prompt": "Prompt",
  "chat.toolCall.agent.thought": "Razonamiento del subagente",
  "chat.toolCall.changesGroup.file.one": "{count} archivo",
  "chat.toolCall.changesGroup.file.other": "{count} archivos",
  "chat.toolCall.changesGroup.label": "Cambios",
  "chat.toolCall.changesGroup.tool.one": "{count} herramienta",
  "chat.toolCall.changesGroup.tool.other": "{count} herramientas",
  "chat.toolCall.childCount": "Subherramientas: {count}",
  "chat.toolCall.collapseDetails": "Contraer los detalles de la herramienta",
  "chat.toolCall.copyError": "Copiar",
  "chat.toolCall.copyError.copied": "Copiado",
  "chat.toolCall.cua.appName": "Computer Use",
  "chat.toolCall.cua.clickElement": "Hacer clic en el elemento #{index}",
  "chat.toolCall.cua.clickElementFailed":
    "No se pudo hacer clic en el elemento #{index}",
  "chat.toolCall.cua.clickTarget": "Hacer clic en {target}",
  "chat.toolCall.cua.clickTargetFailed": "No se pudo hacer clic en {target}",
  "chat.toolCall.cua.default": "Usar Computer Use",
  "chat.toolCall.cua.details.accessIncomplete":
    "Los permisos de Computer Use están incompletos",
  "chat.toolCall.cua.details.accessReady": "Computer Use está listo",
  "chat.toolCall.cua.details.accessibility": "Accesibilidad",
  "chat.toolCall.cua.details.action": "Acción",
  "chat.toolCall.cua.details.active": "Activa",
  "chat.toolCall.cua.details.app": "Aplicación",
  "chat.toolCall.cua.details.appList": "Lista de apps",
  "chat.toolCall.cua.details.appsFound":
    "Se encontraron {count} apps en ejecución",
  "chat.toolCall.cua.details.automation": "Automatización",
  "chat.toolCall.cua.details.backend": "Conexión",
  "chat.toolCall.cua.details.bounds": "Manejo de límites",
  "chat.toolCall.cua.details.changeCounts":
    "{added} añadidos, {removed} eliminados",
  "chat.toolCall.cua.details.changes": "Cambios en la interfaz",
  "chat.toolCall.cua.details.clamped": "Ajustado a los límites de la pantalla",
  "chat.toolCall.cua.details.completed": "Acción completada",
  "chat.toolCall.cua.details.coordinateTarget": "Coordenada {x}, {y}",
  "chat.toolCall.cua.details.denied": "No concedido",
  "chat.toolCall.cua.details.dimensions": "Dimensiones",
  "chat.toolCall.cua.details.duration": "Tiempo de espera",
  "chat.toolCall.cua.details.elementStale": "El elemento ya no es válido",
  "chat.toolCall.cua.details.elementStaleAction":
    "Vuelve a leer la interfaz de la app y selecciona el objetivo a partir del nuevo estado.",
  "chat.toolCall.cua.details.elementStaleReason":
    "La interfaz cambió y el elemento original ya no está disponible.",
  "chat.toolCall.cua.details.elementTarget": "Elemento de la interfaz #{index}",
  "chat.toolCall.cua.details.environment": "Entorno",
  "chat.toolCall.cua.details.failed": "Error en la acción",
  "chat.toolCall.cua.details.failureReason": "Motivo del error",
  "chat.toolCall.cua.details.focus": "Foco",
  "chat.toolCall.cua.details.focused": "Enfocada",
  "chat.toolCall.cua.details.format": "Formato",
  "chat.toolCall.cua.details.fullScreen": "Pantalla completa",
  "chat.toolCall.cua.details.granted": "Concedido",
  "chat.toolCall.cua.details.inputPermission": "Control de entrada",
  "chat.toolCall.cua.details.keyPressed": "Atajo enviado",
  "chat.toolCall.cua.details.mainWindow": "Ventana principal",
  "chat.toolCall.cua.details.noApps": "No se encontraron apps en ejecución",
  "chat.toolCall.cua.details.noWindows": "No se encontraron ventanas",
  "chat.toolCall.cua.details.observed": "Interfaz de la app leída",
  "chat.toolCall.cua.details.openScreenshot":
    "Abrir vista previa de la captura",
  "chat.toolCall.cua.details.opened": "Destino abierto",
  "chat.toolCall.cua.details.operation": "Operación",
  "chat.toolCall.cua.details.permissionOwner": "Titular del permiso",
  "chat.toolCall.cua.details.permissions": "Estado de los permisos",
  "chat.toolCall.cua.details.platform": "Plataforma",
  "chat.toolCall.cua.details.raw": "Ver datos sin procesar",
  "chat.toolCall.cua.details.rawInput": "Entrada sin procesar",
  "chat.toolCall.cua.details.rawOutput": "Salida sin procesar",
  "chat.toolCall.cua.details.region": "Región de origen",
  "chat.toolCall.cua.details.result": "Resultado",
  "chat.toolCall.cua.details.scope": "Ámbito",
  "chat.toolCall.cua.details.screenRecording": "Grabación de pantalla",
  "chat.toolCall.cua.details.screenshot": "Captura de pantalla",
  "chat.toolCall.cua.details.screenshotCaptured": "Pantalla capturada",
  "chat.toolCall.cua.details.screenshotUnavailable":
    "Datos de la captura no disponibles",
  "chat.toolCall.cua.details.state": "Estado de la interfaz devuelto",
  "chat.toolCall.cua.details.stateId": "ID de estado",
  "chat.toolCall.cua.details.suggestedAction": "Acción sugerida",
  "chat.toolCall.cua.details.target": "Destino",
  "chat.toolCall.cua.details.typed": "Se escribieron {count} caracteres",
  "chat.toolCall.cua.details.unknown": "Desconocido",
  "chat.toolCall.cua.details.untitledWindow": "Ventana sin título",
  "chat.toolCall.cua.details.value": "Valor",
  "chat.toolCall.cua.details.waited": "Se esperaron {duration} segundos",
  "chat.toolCall.cua.details.window": "Ventana",
  "chat.toolCall.cua.details.windowList": "Lista de ventanas",
  "chat.toolCall.cua.details.windowsFound": "Se encontraron {count} ventanas",
  "chat.toolCall.cua.details.zoomPreview": "Vista previa ampliada",
  "chat.toolCall.cua.details.zoomUnavailable":
    "Datos de la imagen ampliada no disponibles",
  "chat.toolCall.cua.details.zoomed": "Región de la pantalla ampliada",
  "chat.toolCall.cua.doubleClick": "Doble clic",
  "chat.toolCall.cua.drag": "Arrastrar",
  "chat.toolCall.cua.elementTarget": "Elemento #{index}",
  "chat.toolCall.cua.getAppState": "Leer interfaz de la aplicación",
  "chat.toolCall.cua.group.completedLabel": "Control del equipo",
  "chat.toolCall.cua.group.event.one": "{count} evento",
  "chat.toolCall.cua.group.event.other": "{count} eventos",
  "chat.toolCall.cua.group.message.one": "{count} mensaje",
  "chat.toolCall.cua.group.message.other": "{count} mensajes",
  "chat.toolCall.cua.holdKey": "Mantener tecla",
  "chat.toolCall.cua.key": "Pulsar tecla",
  "chat.toolCall.cua.leftClick": "Hacer clic",
  "chat.toolCall.cua.listApps": "Listar aplicaciones en ejecución",
  "chat.toolCall.cua.listNamedWindows": "Listar ventanas de {app}",
  "chat.toolCall.cua.listWindows": "Listar ventanas de la aplicación",
  "chat.toolCall.cua.listWindowsCount": "{count} ventanas",
  "chat.toolCall.cua.middleClick": "Clic central",
  "chat.toolCall.cua.mouseMove": "Mover puntero",
  "chat.toolCall.cua.openApplication": "Abrir aplicación",
  "chat.toolCall.cua.openNamedApplication": "Abrir {app}",
  "chat.toolCall.cua.openTarget": "Abrir la carpeta «{target}»",
  "chat.toolCall.cua.performAction": "Realizar acción en la interfaz",
  "chat.toolCall.cua.pressKey": "Pulsar {key}",
  "chat.toolCall.cua.pressKeyAction": "Pulsar",
  "chat.toolCall.cua.readClipboard": "Leer portapapeles",
  "chat.toolCall.cua.readNamedApp": "Leer interfaz de {app}",
  "chat.toolCall.cua.requestAccess": "Comprobar el acceso de Computer Use",
  "chat.toolCall.cua.rightClick": "Clic derecho",
  "chat.toolCall.cua.screenshot": "Capturar pantalla completa",
  "chat.toolCall.cua.scroll": "Desplazar",
  "chat.toolCall.cua.seconds": "{duration} segundos",
  "chat.toolCall.cua.selectText": "Seleccionar texto",
  "chat.toolCall.cua.setValue": "Rellenar valor",
  "chat.toolCall.cua.stop": "Detener el control del ordenador",
  "chat.toolCall.cua.tripleClick": "Triple clic",
  "chat.toolCall.cua.type": "Escribir texto",
  "chat.toolCall.cua.typeText": "Escribir «{text}»",
  "chat.toolCall.cua.wait": "Esperar a la interfaz",
  "chat.toolCall.cua.waitDuration": "Esperar {duration} segundos",
  "chat.toolCall.cua.writeClipboard": "Escribir en el portapapeles",
  "chat.toolCall.cua.zoom": "Ampliar región de la pantalla",
  "chat.toolCall.edit.deleted": "Se eliminó",
  "chat.toolCall.edit.deleting": "Eliminando",
  "chat.toolCall.edit.edited": "Se editó",
  "chat.toolCall.edit.editing": "Editando",
  "chat.toolCall.edit.multipleFiles": "{count} archivos",
  "chat.toolCall.edit.updated": "Se actualizó",
  "chat.toolCall.edit.updating": "Actualizando",
  "chat.toolCall.edit.writing": "Escribiendo",
  "chat.toolCall.edit.wrote": "Se escribió",
  "chat.toolCall.execute.collapseCommand": "Contraer",
  "chat.toolCall.execute.conciseCompleted": "Comando ejecutado",
  "chat.toolCall.execute.execute": "Ejecutar",
  "chat.toolCall.execute.expandCommand": "Mostrar el comando completo",
  "chat.toolCall.execute.noOutput": "Sin salida.",
  "chat.toolCall.execute.ran": "Se ejecutó",
  "chat.toolCall.execute.running": "En ejecución",
  "chat.toolCall.execute.terminal": "Terminal",
  "chat.toolCall.executeGroup.command.one": "{count} comando",
  "chat.toolCall.executeGroup.command.other": "{count} comandos",
  "chat.toolCall.executeGroup.failed": "{count} fallidos",
  "chat.toolCall.executeGroup.label": "Terminal",
  "chat.toolCall.executeGroup.stopped": "{count} detenidos",
  "chat.toolCall.expandDetails": "Expandir los detalles de la herramienta",
  "chat.toolCall.explore.bucket.file.one": "archivo",
  "chat.toolCall.explore.bucket.file.other": "archivos",
  "chat.toolCall.explore.bucket.items": "elementos",
  "chat.toolCall.explore.bucket.list.one": "lista",
  "chat.toolCall.explore.bucket.list.other": "listas",
  "chat.toolCall.explore.bucket.search.one": "búsqueda",
  "chat.toolCall.explore.bucket.search.other": "búsquedas",
  "chat.toolCall.explore.emptySummary": "0 archivos",
  "chat.toolCall.explore.label": "Explorar",
  "chat.toolCall.fallback.copyFailed":
    "No se pudo copiar. Vuelve a intentarlo.",
  "chat.toolCall.fallback.noParameters": "Sin parámetros",
  "chat.toolCall.goal.label": "Objetivo",
  "chat.toolCall.kind.delete": "Eliminar",
  "chat.toolCall.kind.edit": "Editar",
  "chat.toolCall.kind.message": "Mensaje",
  "chat.toolCall.kind.nodeRepl": "Node.js",
  "chat.toolCall.kind.read": "Leer",
  "chat.toolCall.kind.response": "Respuesta",
  "chat.toolCall.kind.search": "Buscar",
  "chat.toolCall.kind.sessionContext": "Contexto de la sesión",
  "chat.toolCall.kind.skill": "Habilidad",
  "chat.toolCall.kind.taskOutput": "Salida de la tarea",
  "chat.toolCall.kind.taskStop": "Detener tarea",
  "chat.toolCall.kind.terminal": "Terminal",
  "chat.toolCall.kind.todo": "Tareas pendientes",
  "chat.toolCall.kind.write": "Escribir",
  "chat.toolCall.loading": "Cargando...",
  "chat.toolCall.mcp.callDetails": "Ver los detalles de la llamada",
  "chat.toolCall.mcp.copyResult": "Copiar resultado",
  "chat.toolCall.mcp.description": "Descripción",
  "chat.toolCall.mcp.parameters": "Parámetros",
  "chat.toolCall.mcp.result": "Resultado",
  "chat.toolCall.mcp.wrapLines": "Activar o desactivar el ajuste de línea",
  "chat.toolCall.nodeRepl.completed": "Completada",
  "chat.toolCall.nodeRepl.configureFailed":
    "No se pudo configurar el directorio de trabajo",
  "chat.toolCall.nodeRepl.configured": "Directorio de trabajo configurado",
  "chat.toolCall.nodeRepl.configuring": "Configurando el directorio de trabajo",
  "chat.toolCall.nodeRepl.copyDetails": "Copiar los detalles de ejecución",
  "chat.toolCall.nodeRepl.copyResult": "Copiar resultado",
  "chat.toolCall.nodeRepl.denied": "No se realizó la operación",
  "chat.toolCall.nodeRepl.detailContent": "Detalles de ejecución",
  "chat.toolCall.nodeRepl.details": "Ver los detalles de ejecución",
  "chat.toolCall.nodeRepl.failed": "Error en la operación",
  "chat.toolCall.nodeRepl.finished": "Operación completada",
  "chat.toolCall.nodeRepl.fullResult": "Resultado completo guardado ({size})",
  "chat.toolCall.nodeRepl.noResult": "No hay ningún resultado que mostrar.",
  "chat.toolCall.nodeRepl.openFullResult": "Ver el resultado completo",
  "chat.toolCall.nodeRepl.processing": "Procesando",
  "chat.toolCall.nodeRepl.reset": "Entorno de ejecución restablecido",
  "chat.toolCall.nodeRepl.resetFailed":
    "No se pudo restablecer el entorno de ejecución",
  "chat.toolCall.nodeRepl.resetting": "Restableciendo el entorno de ejecución",
  "chat.toolCall.nodeRepl.result": "Resultado",
  "chat.toolCall.nodeRepl.resultImage": "Imagen del resultado",
  "chat.toolCall.nodeRepl.stopped": "Operación detenida",
  "chat.toolCall.nodeRepl.technicalDetails": "Detalles técnicos",
  "chat.toolCall.nodeRepl.wrapLines": "Activar o desactivar el ajuste de línea",
  "chat.toolCall.planFile": "Archivo del plan",
  "chat.toolCall.read.read": "Leído",
  "chat.toolCall.read.reading": "Leyendo",
  "chat.toolCall.respondToCoordinator.completed": "Completada",
  "chat.toolCall.respondToCoordinator.denied": "Respuesta denegada",
  "chat.toolCall.respondToCoordinator.failed": "No se pudo responder",
  "chat.toolCall.respondToCoordinator.queued": "Respuesta en cola",
  "chat.toolCall.respondToCoordinator.replying": "Respondiendo",
  "chat.toolCall.respondToCoordinator.stopped": "Respuesta detenida",
  "chat.toolCall.result": "Resultado",
  "chat.toolCall.search.find": "Buscar",
  "chat.toolCall.search.findWithQuery": "Buscar {query}",
  "chat.toolCall.search.list": "Listar",
  "chat.toolCall.search.listIn": "Listar en {cwd}",
  "chat.toolCall.search.searched": "Búsqueda realizada",
  "chat.toolCall.search.searching": "Buscando",
  "chat.toolCall.sendMessage.denied": "Envío denegado",
  "chat.toolCall.sendMessage.failed": "No se pudo enviar el mensaje",
  "chat.toolCall.sendMessage.message": "Mensaje",
  "chat.toolCall.sendMessage.sending": "Enviando",
  "chat.toolCall.sendMessage.sent": "Enviado",
  "chat.toolCall.sendMessage.stopped": "Envío detenido",
  "chat.toolCall.sendMessage.summary": "Resumen",
  "chat.toolCall.sendMessage.target": "Subagente de destino",
  "chat.toolCall.sendMessage.to": "a",
  "chat.toolCall.sessionContext.noResult": "No se devolvió ningún contexto.",
  "chat.toolCall.sessionContext.query": "Consulta",
  "chat.toolCall.sessionContext.read": "Contexto leído",
  "chat.toolCall.sessionContext.reading": "Leyendo contexto",
  "chat.toolCall.sessionContext.result": "Resultado",
  "chat.toolCall.sessionContext.title": "Leer contexto de la sesión",
  "chat.toolCall.skill.args": "Argumentos",
  "chat.toolCall.skill.label": "Habilidad",
  "chat.toolCall.skill.noOutput": "Sin salida.",
  "chat.toolCall.skill.ran": "Habilidad ejecutada",
  "chat.toolCall.skill.running": "Ejecutando habilidad",
  "chat.toolCall.skill.unknown": "Habilidad desconocida",
  "chat.toolCall.snapshot.loadFull": "Cargar todos los datos de la herramienta",
  "chat.toolCall.snapshot.loading": "Cargando...",
  "chat.toolCall.snapshot.notice":
    "Campos de la herramienta truncados: {fields}. Vista previa: {previewBytes} / {fullBytes}.",
  "chat.toolCall.snapshot.retry": "Error al cargar. Reintentar",
  "chat.toolCall.source.subAgent": "Subagente",
  "chat.toolCall.status.completed": "Completada",
  "chat.toolCall.status.denied": "Denegada",
  "chat.toolCall.status.failed": "Fallida",
  "chat.toolCall.status.pending": "Pendiente",
  "chat.toolCall.status.running": "En ejecución",
  "chat.toolCall.status.stopped": "Detenida",
  "chat.toolCall.submitResult.rejected": "Envío rechazado",
  "chat.toolCall.submitResult.resultHeading": "Resultado enviado",
  "chat.toolCall.submitResult.stopped": "Envío detenido",
  "chat.toolCall.submitResult.submitted": "Resultado enviado",
  "chat.toolCall.submitResult.submitting": "Enviando resultado",
  "chat.toolCall.taskOutput.completed": "Completado",
  "chat.toolCall.taskOutput.denied": "Obtención denegada",
  "chat.toolCall.taskOutput.failed": "No se pudo obtener la salida",
  "chat.toolCall.taskOutput.fetching": "Obteniendo salida",
  "chat.toolCall.taskOutput.retrieved": "Salida obtenida",
  "chat.toolCall.taskOutput.running": "Tarea en ejecución",
  "chat.toolCall.taskOutput.stopped": "Obtención detenida",
  "chat.toolCall.taskOutput.taskFailed": "La tarea falló",
  "chat.toolCall.taskOutput.taskStopped": "Tarea detenida",
  "chat.toolCall.taskOutput.timeout": "Tiempo de espera agotado",
  "chat.toolCall.taskOutput.truncated": "Se omitió el resto de la salida.",
  "chat.toolCall.taskStop.cancelled": "Detención cancelada",
  "chat.toolCall.taskStop.command": "Comando",
  "chat.toolCall.taskStop.denied": "Detención denegada",
  "chat.toolCall.taskStop.description": "Descripción de la tarea",
  "chat.toolCall.taskStop.failed": "No se pudo detener la tarea",
  "chat.toolCall.taskStop.result": "Resultado",
  "chat.toolCall.taskStop.stopped": "Detenida",
  "chat.toolCall.taskStop.stopping": "Deteniendo",
  "chat.toolCall.taskStop.taskType": "Tipo de tarea",
  "chat.toolCall.taskStop.truncated":
    "Algunos detalles de la tarea se truncaron.",
  "chat.toolCall.todo.updated": "Tarea pendiente actualizada",
  "chat.toolCall.todo.updating": "Actualizando tareas pendientes",
  "chat.toolCall.toolCall": "Llamada a herramienta",
  "chat.toolCall.webFetch.fetching": "Obteniendo página web",
  "chat.toolCall.workflow.amend.amended": "Flujo de trabajo ajustado",
  "chat.toolCall.workflow.amend.amends": "Ajusta la ejecución",
  "chat.toolCall.workflow.amend.awaitingConfirmation":
    "Ajuste pendiente de confirmación",
  "chat.toolCall.workflow.amend.draft": "Borrador del ajuste",
  "chat.toolCall.workflow.amend.ran": "Ajuste del flujo de trabajo",
  "chat.toolCall.workflow.amend.revising": "Revisando ajuste",
  "chat.toolCall.workflow.amend.scriptUnchanged": "script sin cambios",
  "chat.toolCall.workflow.amend.writing": "Ajustando flujo de trabajo",
  "chat.toolCall.workflow.awaitingConfirmation":
    "Flujo de trabajo pendiente de confirmación",
  "chat.toolCall.workflow.card.agent": "{count} subagente",
  "chat.toolCall.workflow.card.agentWorking": "{count} subagente trabajando",
  "chat.toolCall.workflow.card.agents": "{count} subagentes",
  "chat.toolCall.workflow.card.agentsWorking": "{count} subagentes trabajando",
  "chat.toolCall.workflow.card.artifact": "{count} artefacto",
  "chat.toolCall.workflow.card.artifacts": "{count} artefactos",
  "chat.toolCall.workflow.card.completed": "Flujo de trabajo completado",
  "chat.toolCall.workflow.card.ended": "Flujo de trabajo finalizado",
  "chat.toolCall.workflow.card.errored": "Error en el flujo de trabajo",
  "chat.toolCall.workflow.card.hole": "{count} hueco",
  "chat.toolCall.workflow.card.holes": "{count} huecos",
  "chat.toolCall.workflow.card.phase": "{count} fase",
  "chat.toolCall.workflow.card.phases": "{count} fases",
  "chat.toolCall.workflow.card.round": "ronda {count}",
  "chat.toolCall.workflow.card.rounds": "{count} rondas",
  "chat.toolCall.workflow.card.running": "Flujo de trabajo en ejecución",
  "chat.toolCall.workflow.card.started": "Flujo de trabajo iniciado",
  "chat.toolCall.workflow.card.steps": "{done}/{total} pasos",
  "chat.toolCall.workflow.card.stopped": "Flujo de trabajo detenido",
  "chat.toolCall.workflow.card.superseded": "Flujo de trabajo reemplazado",
  "chat.toolCall.workflow.card.tokens": "{count} tokens",
  "chat.toolCall.workflow.compiled": "compilado",
  "chat.toolCall.workflow.completion.moreArtifacts": "{count} más",
  "chat.toolCall.workflow.completion.phases": "fases",
  "chat.toolCall.workflow.completion.subagents": "subagentes",
  "chat.toolCall.workflow.completion.time": "tiempo",
  "chat.toolCall.workflow.completion.tokens": "tokens",
  "chat.toolCall.workflow.completion.unavailable": "No disponible",
  "chat.toolCall.workflow.digest.hideAgents": "Ocultar subagentes",
  "chat.toolCall.workflow.digest.hole": "{count} hueco por completar",
  "chat.toolCall.workflow.digest.holes": "{count} huecos por completar",
  "chat.toolCall.workflow.digest.question": "{count} pregunta",
  "chat.toolCall.workflow.digest.questions": "{count} preguntas",
  "chat.toolCall.workflow.digest.showAgents": "Mostrar subagentes",
  "chat.toolCall.workflow.draft": "Borrador del flujo de trabajo",
  "chat.toolCall.workflow.draftOrdinal": "borrador {ordinal}",
  "chat.toolCall.workflow.escalate.answer": "Respuesta",
  "chat.toolCall.workflow.escalate.asked": "Se preguntó al agente principal",
  "chat.toolCall.workflow.escalate.asking": "Preguntando al agente principal",
  "chat.toolCall.workflow.escalate.context": "Contexto",
  "chat.toolCall.workflow.escalate.fallbackName": "Pregunta",
  "chat.toolCall.workflow.escalate.question": "Pregunta",
  "chat.toolCall.workflow.fallbackName": "Script del flujo de trabajo",
  "chat.toolCall.workflow.feedback": "Comentarios del compilador",
  "chat.toolCall.workflow.feedback.count": "{count} notas",
  "chat.toolCall.workflow.feedback.countOne": "{count} nota",
  "chat.toolCall.workflow.feedback.lede":
    "La comprobación de tipos no se superó, así que no se ejecutó nada. Los comentarios se devolvieron al modelo para que revise y vuelva a enviar.",
  "chat.toolCall.workflow.feedback.lede.saved":
    "El archivo de flujo de trabajo guardado no superó la comprobación de tipos, así que no se ejecutó nada. Los comentarios se devolvieron al modelo para que corrija el archivo o guarde una versión corregida.",
  "chat.toolCall.workflow.feedback.rule": "regla {code}",
  "chat.toolCall.workflow.getRun.age": "hace {age}",
  "chat.toolCall.workflow.getRun.fetched": "Estado del flujo de trabajo",
  "chat.toolCall.workflow.getRun.fetching":
    "Comprobando el estado del flujo de trabajo",
  "chat.toolCall.workflow.getRun.health.cachedSteps": "{count} pasos en caché",
  "chat.toolCall.workflow.getRun.health.cachedStepsOne":
    "{count} paso en caché",
  "chat.toolCall.workflow.getRun.health.concurrency":
    "concurrencia {effective}/{cap}",
  "chat.toolCall.workflow.getRun.health.concurrencySince": "desde hace {age}",
  "chat.toolCall.workflow.getRun.health.failures":
    "{count} fallos consecutivos",
  "chat.toolCall.workflow.getRun.health.failuresOne":
    "{count} fallo consecutivo",
  "chat.toolCall.workflow.getRun.health.lastProgress":
    "último avance hace {age}",
  "chat.toolCall.workflow.getRun.health.leftover":
    "Los {count} pasos marcados como en ejecución a continuación son restos del proceso finalizado, no trabajo activo.",
  "chat.toolCall.workflow.getRun.health.leftoverOne":
    "El paso marcado como en ejecución a continuación es un resto del proceso finalizado, no trabajo activo.",
  "chat.toolCall.workflow.getRun.health.notStalled": "no estancada",
  "chat.toolCall.workflow.getRun.health.stalled": "estancada desde hace {age}",
  "chat.toolCall.workflow.getRun.health.stalledNoClock": "estancada",
  "chat.toolCall.workflow.getRun.interruptedHint":
    "Esta sesión no puede confirmar que esta ejecución siga activa: es posible que se haya interrumpido.",
  "chat.toolCall.workflow.getRun.logEmpty": "Aún no hay registros",
  "chat.toolCall.workflow.getRun.nodesLine":
    "{observed} nodos · {done} completados · {running} en ejecución · {failed} con errores",
  "chat.toolCall.workflow.getRun.phase.rounds": "{count} rondas",
  "chat.toolCall.workflow.getRun.phase.roundsOne": "{count} ronda",
  "chat.toolCall.workflow.getRun.phase.running": "{count} en ejecución",
  "chat.toolCall.workflow.getRun.phase.settled": "{count} resueltos",
  "chat.toolCall.workflow.getRun.phase.soFar": "{duration} hasta ahora",
  "chat.toolCall.workflow.getRun.phase.state.ahead": "pendiente",
  "chat.toolCall.workflow.getRun.phase.state.current": "en curso",
  "chat.toolCall.workflow.getRun.phase.state.done": "completada",
  "chat.toolCall.workflow.getRun.phase.state.unfinished": "sin terminar",
  "chat.toolCall.workflow.getRun.phase.unfinished": "{count} sin terminar",
  "chat.toolCall.workflow.getRun.questionsUnknown":
    "Esta sesión no puede ver las preguntas pendientes de esta ejecución. Al reanudarla, se vuelve a preguntar lo que aún necesite cualquier subagente.",
  "chat.toolCall.workflow.getRun.runningNodes": "{count} nodos en ejecución",
  "chat.toolCall.workflow.getRun.section.actors": "Subagentes",
  "chat.toolCall.workflow.getRun.section.error": "Error",
  "chat.toolCall.workflow.getRun.section.logTail": "Registros",
  "chat.toolCall.workflow.getRun.section.result": "Resultado",
  "chat.toolCall.workflow.getRun.subagent.inFlightAtStop":
    "estaba en curso al detenerse",
  "chat.toolCall.workflow.getRun.subagent.lastTool": "última: {name}",
  "chat.toolCall.workflow.getRun.subagent.onStep": "{age} en este paso",
  "chat.toolCall.workflow.getRun.subagent.parkedOn": "en la pregunta {qid}",
  "chat.toolCall.workflow.getRun.subagent.phase": "fase {name}",
  "chat.toolCall.workflow.getRun.subagent.retryIn": "reintento en {duration}",
  "chat.toolCall.workflow.getRun.subagent.state.done": "completado",
  "chat.toolCall.workflow.getRun.subagent.state.executing": "ejecutando",
  "chat.toolCall.workflow.getRun.subagent.state.failed": "fallido",
  "chat.toolCall.workflow.getRun.subagent.state.idle": "inactivo",
  "chat.toolCall.workflow.getRun.subagent.state.parked": "en pausa",
  "chat.toolCall.workflow.getRun.subagent.state.unfinished": "sin terminar",
  "chat.toolCall.workflow.getRun.subagent.state.waiting": "esperando",
  "chat.toolCall.workflow.getRun.subagent.steps": "{count} pasos",
  "chat.toolCall.workflow.getRun.subagent.stepsFailed": "{count} fallidos",
  "chat.toolCall.workflow.getRun.subagent.stepsOne": "{count} paso",
  "chat.toolCall.workflow.getRun.subagent.task": "tarea: {task}",
  "chat.toolCall.workflow.getRun.subagent.toolCalls":
    "{count} llamadas a herramientas",
  "chat.toolCall.workflow.getRun.subagent.toolCallsOne":
    "{count} llamada a herramienta",
  "chat.toolCall.workflow.getRun.subagent.turn": "turno {count}",
  "chat.toolCall.workflow.getRun.subagent.waitedFor": "desde hace {age}",
  "chat.toolCall.workflow.getRun.subagent.waitingBackoff":
    "en espera de reintento",
  "chat.toolCall.workflow.getRun.subagent.waitingSlot":
    "esperando un espacio libre",
  "chat.toolCall.workflow.getRun.truncated":
    "Se omitieron algunas filas en esta tarjeta.",
  "chat.toolCall.workflow.graph.card.reads": "{count} lecturas",
  "chat.toolCall.workflow.graph.card.tasks": "{count} tareas",
  "chat.toolCall.workflow.graph.lane.anonymous": "Subagente anónimo",
  "chat.toolCall.workflow.graph.lane.anonymousIndexed":
    "Subagente anónimo {index}",
  "chat.toolCall.workflow.graph.lane.script": "Script",
  "chat.toolCall.workflow.graph.lane.unresolved": "Sin resolver",
  "chat.toolCall.workflow.graph.phase.unphased": "Sin agrupar",
  "chat.toolCall.workflow.graph.phase.workflow": "Flujo de trabajo",
  "chat.toolCall.workflow.graph.status.done": "completado",
  "chat.toolCall.workflow.graph.status.failed": "fallido",
  "chat.toolCall.workflow.graph.status.pending": "pendiente",
  "chat.toolCall.workflow.graph.status.running": "en ejecución",
  "chat.toolCall.workflow.graph.truncated":
    "Gráfico demasiado grande: se omitieron algunos participantes.",
  "chat.toolCall.workflow.hole.awaitingConfirmation":
    "Relleno del hueco pendiente de confirmación",
  "chat.toolCall.workflow.hole.draft": "Borrador del hueco",
  "chat.toolCall.workflow.hole.draftPath": "Borrador",
  "chat.toolCall.workflow.hole.filled": "Hueco completado",
  "chat.toolCall.workflow.hole.head.title":
    "Hueco «{name}» · completado por el agente · {time}",
  "chat.toolCall.workflow.hole.head.title.untimed":
    "Hueco «{name}» · completado por el agente",
  "chat.toolCall.workflow.hole.open": "Abrir el relleno de «{name}»",
  "chat.toolCall.workflow.hole.phasesAdded": "{count} fases",
  "chat.toolCall.workflow.hole.ran": "Relleno del hueco",
  "chat.toolCall.workflow.hole.revising": "Revisando relleno del hueco",
  "chat.toolCall.workflow.hole.stands.after":
    "El hueco está después de «{before}»;",
  "chat.toolCall.workflow.hole.stands.before":
    "El hueco está antes de «{after}»;",
  "chat.toolCall.workflow.hole.stands.between":
    "El hueco está después de «{before}» y antes de «{after}»;",
  "chat.toolCall.workflow.hole.waited": "En espera · {time}",
  "chat.toolCall.workflow.hole.waiting": "en espera",
  "chat.toolCall.workflow.hole.writing": "Completando hueco",
  "chat.toolCall.workflow.list.count": "{count} flujos de trabajo",
  "chat.toolCall.workflow.list.countOne": "{count} flujo de trabajo",
  "chat.toolCall.workflow.list.empty":
    "No hay flujos de trabajo guardados en este proyecto",
  "chat.toolCall.workflow.list.invalid": "No se pudieron leer {count} archivos",
  "chat.toolCall.workflow.list.invalidOne": "No se pudo leer {count} archivo",
  "chat.toolCall.workflow.list.listed": "Flujos de trabajo guardados",
  "chat.toolCall.workflow.list.listing": "Listando flujos de trabajo guardados",
  "chat.toolCall.workflow.listRuns.count": "{count} ejecuciones",
  "chat.toolCall.workflow.listRuns.countOne": "{count} ejecución",
  "chat.toolCall.workflow.listRuns.empty":
    "Aún no hay ejecuciones de flujos de trabajo",
  "chat.toolCall.workflow.listRuns.interrupted": "posiblemente interrumpida",
  "chat.toolCall.workflow.listRuns.listed": "Ejecuciones de flujos de trabajo",
  "chat.toolCall.workflow.listRuns.listing":
    "Listando ejecuciones de flujos de trabajo",
  "chat.toolCall.workflow.listRuns.ownSession": "esta sesión",
  "chat.toolCall.workflow.listRuns.truncated":
    "Solo se muestran las ejecuciones más recientes",
  "chat.toolCall.workflow.models.count": "{count} modelos",
  "chat.toolCall.workflow.models.countOne": "{count} modelo",
  "chat.toolCall.workflow.models.current": "actual",
  "chat.toolCall.workflow.models.empty":
    "No hay modelos configurados en este equipo",
  "chat.toolCall.workflow.models.levels":
    "Niveles de razonamiento: {levels} (predeterminado: {default})",
  "chat.toolCall.workflow.models.levelsNoDefault":
    "Niveles de razonamiento: {levels}",
  "chat.toolCall.workflow.models.listed": "Modelos disponibles",
  "chat.toolCall.workflow.models.listing": "Listando modelos",
  "chat.toolCall.workflow.models.noLevels": "Sin niveles de razonamiento",
  "chat.toolCall.workflow.models.provider": "Proveedor",
  "chat.toolCall.workflow.models.truncated": "No se muestran todos los modelos",
  "chat.toolCall.workflow.noScript":
    "No se proporcionó ningún script de flujo de trabajo.",
  "chat.toolCall.workflow.notRun": "no ejecutado",
  "chat.toolCall.workflow.openRunDetails": "Abrir detalles de la ejecución",
  "chat.toolCall.workflow.ran": "Flujo de trabajo",
  "chat.toolCall.workflow.resolveQuestion.answer": "Respuesta",
  "chat.toolCall.workflow.resolveQuestion.answered": "Pregunta respondida",
  "chat.toolCall.workflow.resolveQuestion.answering": "Respondiendo pregunta",
  "chat.toolCall.workflow.resolveQuestion.fallbackName": "Respuesta",
  "chat.toolCall.workflow.resolveQuestion.outcome": "Resultado",
  "chat.toolCall.workflow.resolveQuestion.questionId": "ID de la pregunta",
  "chat.toolCall.workflow.resumeRun.hint":
    "La ejecución continúa con el mismo ID: los pasos terminados se reproducen desde el diario y los no terminados se vuelven a enviar. Recibirás una notificación de finalización con el resultado final.",
  "chat.toolCall.workflow.resumeRun.inBackground":
    "Ejecutándose en segundo plano",
  "chat.toolCall.workflow.resumeRun.label":
    "Ejecución del flujo de trabajo reanudada",
  "chat.toolCall.workflow.resumeRun.resuming":
    "Reanudando ejecución del flujo de trabajo",
  "chat.toolCall.workflow.revising": "Revisando flujo de trabajo",
  "chat.toolCall.workflow.run.actor.notStarted.body":
    "A este subagente aún no se le ha pedido nada. La transcripción aparecerá aquí en cuanto se despache su primer paso.",
  "chat.toolCall.workflow.run.actor.notStarted.title": "Aún no iniciado",
  "chat.toolCall.workflow.run.amends": "Ajusta la ejecución",
  "chat.toolCall.workflow.run.artifacts.addToCanvas": "Añadir al lienzo",
  "chat.toolCall.workflow.run.artifacts.canvasPinEvicted":
    "El lienzo alcanzó su límite de artefactos fijados; se quitó el «{title}» fijado antes.",
  "chat.toolCall.workflow.run.artifacts.collapse": "Ocultar artefactos",
  "chat.toolCall.workflow.run.artifacts.copied": "Copiado",
  "chat.toolCall.workflow.run.artifacts.copy": "Copiar",
  "chat.toolCall.workflow.run.artifacts.expand": "Mostrar artefactos",
  "chat.toolCall.workflow.run.artifacts.kind.board": "Tablero",
  "chat.toolCall.workflow.run.artifacts.kind.chart": "Gráfico",
  "chat.toolCall.workflow.run.artifacts.kind.file": "Archivo",
  "chat.toolCall.workflow.run.artifacts.kind.markdown": "Documento",
  "chat.toolCall.workflow.run.artifacts.kind.metrics": "Métricas",
  "chat.toolCall.workflow.run.artifacts.kind.table": "Tabla",
  "chat.toolCall.workflow.run.artifacts.loadError":
    "No se pudo cargar este artefacto.",
  "chat.toolCall.workflow.run.artifacts.loading": "Cargando artefacto…",
  "chat.toolCall.workflow.run.artifacts.localOnly":
    "La vista previa solo está disponible en un espacio de trabajo local.",
  "chat.toolCall.workflow.run.artifacts.missing":
    "Este artefacto ya no está disponible.",
  "chat.toolCall.workflow.run.artifacts.nextVersion": "Versión siguiente",
  "chat.toolCall.workflow.run.artifacts.open": "Abrir artefacto",
  "chat.toolCall.workflow.run.artifacts.openAsFile": "Abrir como archivo",
  "chat.toolCall.workflow.run.artifacts.openAsFileFailed":
    "No se pudo abrir este artefacto como archivo",
  "chat.toolCall.workflow.run.artifacts.openInBrowser": "Abrir en el navegador",
  "chat.toolCall.workflow.run.artifacts.openInBrowserNote":
    "Abre la copia de tu espacio de trabajo, no los bytes fijados en esta versión.",
  "chat.toolCall.workflow.run.artifacts.preset.empty": "Aún no hay datos",
  "chat.toolCall.workflow.run.artifacts.preset.items": "{count} elementos",
  "chat.toolCall.workflow.run.artifacts.preset.otherColumn": "Otros",
  "chat.toolCall.workflow.run.artifacts.presetInvalid":
    "No se puede renderizar la definición de este panel.",
  "chat.toolCall.workflow.run.artifacts.previousVersion": "Versión anterior",
  "chat.toolCall.workflow.run.artifacts.removeFromCanvas": "Quitar del lienzo",
  "chat.toolCall.workflow.run.artifacts.reveal":
    "Mostrar en el espacio de trabajo",
  "chat.toolCall.workflow.run.artifacts.title": "Artefactos",
  "chat.toolCall.workflow.run.artifacts.unavailable":
    "Los detalles de los artefactos no están disponibles para esta conversación.",
  "chat.toolCall.workflow.run.artifacts.unsupported":
    "No hay vista previa para este tipo de archivo. Sigue disponible en el espacio de trabajo.",
  "chat.toolCall.workflow.run.artifacts.version": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionOf": "v{version} de {total}",
  "chat.toolCall.workflow.run.artifacts.versionTail": "v{version}",
  "chat.toolCall.workflow.run.cancel": "Detener ejecución",
  "chat.toolCall.workflow.run.cancelDisabled":
    "Solo se puede detener un flujo de trabajo en ejecución.",
  "chat.toolCall.workflow.run.cancelling": "Deteniendo…",
  "chat.toolCall.workflow.run.concurrency.cooldown": "en espera hasta {time}",
  "chat.toolCall.workflow.run.concurrency.label": "Concurrencia máx. {cap}",
  "chat.toolCall.workflow.run.configure": "Configurar",
  "chat.toolCall.workflow.run.event.actorCreated": "Subagente creado",
  "chat.toolCall.workflow.run.event.concurrencyChanged":
    "Concurrencia {previous} → {next}",
  "chat.toolCall.workflow.run.event.escalationRaised":
    "Consulta al agente principal",
  "chat.toolCall.workflow.run.event.escalationResolved": "Respondido",
  "chat.toolCall.workflow.run.event.importCacheClosed":
    "Caché cerrada por una escritura en el espacio de trabajo",
  "chat.toolCall.workflow.run.event.log": "Registro",
  "chat.toolCall.workflow.run.event.nodeDispatched": "Despachado",
  "chat.toolCall.workflow.run.event.nodeExecuting": "Solicitud enviada",
  "chat.toolCall.workflow.run.event.nodeNudged": "Recordatorio enviado",
  "chat.toolCall.workflow.run.event.nodeQueued": "En cola",
  "chat.toolCall.workflow.run.event.nodeRepairing":
    "Reparando (intento {attempt})",
  "chat.toolCall.workflow.run.event.nodeSettled": "Finalizado · {outcome}",
  "chat.toolCall.workflow.run.event.nodeSettledCached":
    "Finalizado · {outcome} (en caché)",
  "chat.toolCall.workflow.run.event.nodeWaitingBackoff":
    "Esperando al proveedor ({reason}) · reintento en {seconds} s",
  "chat.toolCall.workflow.run.event.nodeWaitingSlot":
    "Esperando un espacio libre",
  "chat.toolCall.workflow.run.event.phaseEntered": "Fase iniciada",
  "chat.toolCall.workflow.run.event.report": "Informado",
  "chat.toolCall.workflow.run.event.runCapsChanged":
    "Límite de concurrencia {previous} → {next}",
  "chat.toolCall.workflow.run.event.runSettled":
    "Ejecución finalizada · {status}",
  "chat.toolCall.workflow.run.event.runStarted": "Ejecución iniciada",
  "chat.toolCall.workflow.run.event.unknown": "{type}",
  "chat.toolCall.workflow.run.event.usageUpdated": "Uso actualizado",
  "chat.toolCall.workflow.run.graph.unavailable":
    "El gráfico del flujo de trabajo no está en el historial visible de esta conversación.",
  "chat.toolCall.workflow.run.hole.filledAt": "Completado · {time}",
  "chat.toolCall.workflow.run.hole.waitingFor":
    "Esperando a que el agente lo complete",
  "chat.toolCall.workflow.run.outcome.cancelled": "cancelado",
  "chat.toolCall.workflow.run.outcome.failed": "fallido",
  "chat.toolCall.workflow.run.outcome.ok": "correcto",
  "chat.toolCall.workflow.run.phase.collapse": "Ocultar fase {name}",
  "chat.toolCall.workflow.run.phase.expand": "Mostrar fase {name}",
  "chat.toolCall.workflow.run.questions.title": "Esperando una respuesta",
  "chat.toolCall.workflow.run.rejection.cancel.cancel_not_supported":
    "Esta ejecución no se puede detener desde aquí.",
  "chat.toolCall.workflow.run.rejection.cancel.generic":
    "No se pudo detener la ejecución ({code}).",
  "chat.toolCall.workflow.run.rejection.cancel.not_found":
    "Esta ejecución no se está ejecutando en este agente, así que no se detuvo nada.",
  "chat.toolCall.workflow.run.rejection.cancel.not_running":
    "Esta ejecución ya terminó, así que no se detuvo nada.",
  "chat.toolCall.workflow.run.rejection.cancel.unsupported":
    "Este agente no puede detener ejecuciones de flujos de trabajo.",
  "chat.toolCall.workflow.run.rejection.resume.already_running":
    "Esta ejecución ya está en curso.",
  "chat.toolCall.workflow.run.rejection.resume.compile_failed":
    "El script guardado ya no compila con esta versión de la fachada de flujos de trabajo. Pide al agente que ajuste el flujo de trabajo en lugar de reanudarlo.",
  "chat.toolCall.workflow.run.rejection.resume.generic":
    "No se pudo reanudar la ejecución ({code}).",
  "chat.toolCall.workflow.run.rejection.resume.not_found":
    "Esta ejecución no está en el diario de esta sesión.",
  "chat.toolCall.workflow.run.rejection.resume.not_resumable":
    "Solo se puede reanudar una ejecución detenida.",
  "chat.toolCall.workflow.run.rejection.resume.script_mismatch":
    "El script guardado ya no coincide con su hash registrado.",
  "chat.toolCall.workflow.run.rejection.resume.script_missing":
    "Esta ejecución no tiene un script guardado para volver a ejecutar.",
  "chat.toolCall.workflow.run.rejection.resume.superseded":
    "Una ejecución ajustada ha reemplazado a esta; abre la sucesora en su lugar.",
  "chat.toolCall.workflow.run.rejection.resume.unsupported":
    "Este agente no puede reanudar ejecuciones de flujos de trabajo.",
  "chat.toolCall.workflow.run.result.completedHint":
    "Esta ejecución terminó. Su resultado se entregó a la conversación como un mensaje de resultado en segundo plano.",
  "chat.toolCall.workflow.run.result.erroredTitle": "Error en la ejecución",
  "chat.toolCall.workflow.run.result.noError":
    "No se registró ningún detalle del error.",
  "chat.toolCall.workflow.run.result.stoppedTitle": "Ejecución detenida",
  "chat.toolCall.workflow.run.result.title": "Resultado",
  "chat.toolCall.workflow.run.resumable": "reanudable",
  "chat.toolCall.workflow.run.resume": "Reanudar ejecución",
  "chat.toolCall.workflow.run.resumeHint":
    "Continúa desde donde se detuvo: los pasos terminados se reutilizan y los interrumpidos se vuelven a ejecutar.",
  "chat.toolCall.workflow.run.settings.apply": "Aplicar",
  "chat.toolCall.workflow.run.settings.applying": "Aplicando…",
  "chat.toolCall.workflow.run.settings.consequence.concurrencyLive":
    "Se aplica a esta ejecución de inmediato; no se inicia una nueva ejecución.",
  "chat.toolCall.workflow.run.settings.consequence.errored":
    "Reintenta como una nueva ejecución con esta configuración; los pasos terminados se conservan.",
  "chat.toolCall.workflow.run.settings.consequence.pending":
    "Inicia una nueva ejecución con esta configuración; esta aún no ha comenzado ningún paso.",
  "chat.toolCall.workflow.run.settings.consequence.running":
    "Detiene esta ejecución e inicia una nueva con esta configuración; los pasos terminados se conservan.",
  "chat.toolCall.workflow.run.settings.consequence.stopped":
    "Continúa como una nueva ejecución con esta configuración; los pasos terminados se conservan.",
  "chat.toolCall.workflow.run.settings.limit": "Concurrencia máxima",
  "chat.toolCall.workflow.run.settings.limit.atDefault": "= predeterminado",
  "chat.toolCall.workflow.run.settings.limit.decrease":
    "Reducir concurrencia máxima",
  "chat.toolCall.workflow.run.settings.limit.default": "predeterminado: {n}",
  "chat.toolCall.workflow.run.settings.limit.increase":
    "Aumentar concurrencia máxima",
  "chat.toolCall.workflow.run.settings.model": "Modelo de subagentes",
  "chat.toolCall.workflow.run.settings.model.noCatalog":
    "Este agente no tiene catálogo de modelos; los subagentes siguen usando el modelo de la sesión.",
  "chat.toolCall.workflow.run.settings.model.session": "modelo de la sesión",
  "chat.toolCall.workflow.run.settings.model.sessionFallback":
    "Modelo de la sesión",
  "chat.toolCall.workflow.run.settings.model.unavailable": "no disponible",
  "chat.toolCall.workflow.run.settings.rejection.compile_failed":
    "El script guardado ya no compila con esta versión de la fachada de flujos de trabajo. Pide al agente que ajuste el flujo de trabajo.",
  "chat.toolCall.workflow.run.settings.rejection.generic":
    "No se pudo cambiar la configuración ({code}).",
  "chat.toolCall.workflow.run.settings.rejection.missing_boundaries":
    "Los registros de esta ejecución son demasiado antiguos para trasladar el trabajo terminado.",
  "chat.toolCall.workflow.run.settings.rejection.model_unavailable":
    "Ese modelo no está disponible ahora en este agente.",
  "chat.toolCall.workflow.run.settings.rejection.not_configurable":
    "Esta ejecución ya no se puede configurar.",
  "chat.toolCall.workflow.run.settings.rejection.not_found":
    "Esta ejecución no está en los registros de esta conversación.",
  "chat.toolCall.workflow.run.settings.rejection.script_missing":
    "Esta ejecución no tiene un script guardado, así que su configuración no se puede cambiar aquí.",
  "chat.toolCall.workflow.run.settings.rejection.start_failed":
    "No se pudo iniciar la nueva ejecución ({message}).",
  "chat.toolCall.workflow.run.settings.rejection.unchanged":
    "Esta es la configuración actual de la ejecución.",
  "chat.toolCall.workflow.run.settings.rejection.unsupported":
    "Este agente no puede cambiar la configuración del flujo de trabajo desde aquí.",
  "chat.toolCall.workflow.run.settings.title": "Configurar flujo de trabajo",
  "chat.toolCall.workflow.run.status.completed": "Completada",
  "chat.toolCall.workflow.run.status.errored": "Con errores",
  "chat.toolCall.workflow.run.status.pending": "Pendiente",
  "chat.toolCall.workflow.run.status.running": "En ejecución",
  "chat.toolCall.workflow.run.status.stopped": "Detenida",
  "chat.toolCall.workflow.run.stopHint":
    "Puedes reanudarla más tarde; los pasos terminados se conservan.",
  "chat.toolCall.workflow.run.stopReason.interrupted": "el proceso finalizó",
  "chat.toolCall.workflow.run.stopReason.model": "por el agente",
  "chat.toolCall.workflow.run.stopReason.provider": "error del modelo",
  "chat.toolCall.workflow.run.stopReason.superseded": "reemplazada",
  "chat.toolCall.workflow.run.stopReason.user": "por ti",
  "chat.toolCall.workflow.run.subagentModel.label": "Subagentes {model}",
  "chat.toolCall.workflow.run.supersededBy": "Reemplazada por la ejecución",
  "chat.toolCall.workflow.run.throttle.reason.offpeak": "cola de horas valle",
  "chat.toolCall.workflow.run.throttle.reason.overloaded": "sobrecargado",
  "chat.toolCall.workflow.run.throttle.reason.rateLimited":
    "límite de frecuencia",
  "chat.toolCall.workflow.run.throttle.reason.transient": "error transitorio",
  "chat.toolCall.workflow.run.truncated":
    "Detalles mostrados para {shown} de {total} pasos",
  "chat.toolCall.workflow.run.untracked.body":
    "Esta ejecución está fuera de las ejecuciones más recientes que conservan el estado en tiempo real. Su registro sigue completo.",
  "chat.toolCall.workflow.run.untracked.title": "Ya no se sigue en tiempo real",
  "chat.toolCall.workflow.run.usage.label": "Uso",
  "chat.toolCall.workflow.run.usage.tokens": "{tokens} tokens",
  "chat.toolCall.workflow.run.usage.value": "{tokens} tokens · {steps} pasos",
  "chat.toolCall.workflow.running": "Validando flujo de trabajo",
  "chat.toolCall.workflow.save.overwrite": "sobrescribir",
  "chat.toolCall.workflow.save.saved": "Flujo de trabajo guardado",
  "chat.toolCall.workflow.save.saving": "Guardando flujo de trabajo",
  "chat.toolCall.workflow.save.scope.global":
    "Global · visible desde todos los proyectos",
  "chat.toolCall.workflow.save.scope.hiddenByProject":
    "Este proyecto ya tiene un flujo de trabajo con este nombre, que ocultará este aquí",
  "chat.toolCall.workflow.save.scope.hidesGlobal":
    "Este flujo de trabajo ocultará un flujo de trabajo global con el mismo nombre",
  "chat.toolCall.workflow.save.scope.label": "Ámbito",
  "chat.toolCall.workflow.save.scope.project": "Proyecto",
  "chat.toolCall.workflow.saveRun.action": "Guardar",
  "chat.toolCall.workflow.saveRun.announce.global":
    "Guardado como flujo de trabajo global",
  "chat.toolCall.workflow.saveRun.announce.project": "Guardado en el proyecto",
  "chat.toolCall.workflow.saveRun.chip": "Guardado",
  "chat.toolCall.workflow.saveRun.chip.hint":
    "Ver en el centro de flujos de trabajo",
  "chat.toolCall.workflow.saveRun.consequence":
    "Se escribirá {path}; después podrás volver a ejecutarlo por nombre desde Automatizaciones › Flujos de trabajo.",
  "chat.toolCall.workflow.saveRun.description": "Descripción",
  "chat.toolCall.workflow.saveRun.description.helper":
    "El «cuándo usarlo» y los argumentos se pueden añadir más tarde en el centro de flujos de trabajo.",
  "chat.toolCall.workflow.saveRun.error.compile_failed":
    "El script no superó la comprobación de tipos; no se escribió nada.",
  "chat.toolCall.workflow.saveRun.error.generic": "Error al guardar.",
  "chat.toolCall.workflow.saveRun.error.invalid_name":
    "Solo letras, dígitos y - _ .",
  "chat.toolCall.workflow.saveRun.error.run_not_found":
    "Esta ejecución no tiene registro aquí, así que no se puede guardar directamente.",
  "chat.toolCall.workflow.saveRun.error.script_missing":
    "Esta ejecución no conservó su script, así que usa la opción de arriba.",
  "chat.toolCall.workflow.saveRun.error.target_exists":
    "Ya existe un flujo de trabajo con este nombre; confirma la sobrescritura y vuelve a guardar.",
  "chat.toolCall.workflow.saveRun.error.write_error":
    "Error al escribir; no se guardó nada.",
  "chat.toolCall.workflow.saveRun.lead": "Deja que Quin lo refine y lo guarde",
  "chat.toolCall.workflow.saveRun.lead.hint":
    "Quin extrae un flujo de trabajo reutilizable y luego te pide que lo confirmes.",
  "chat.toolCall.workflow.saveRun.lead.sending": "Enviado a Quin…",
  "chat.toolCall.workflow.saveRun.lead.unsupported":
    "Este agente no puede guardar directamente.",
  "chat.toolCall.workflow.saveRun.name": "Nombre",
  "chat.toolCall.workflow.saveRun.name.helper":
    "Letras, dígitos, - _ . ; 64 caracteres como máximo",
  "chat.toolCall.workflow.saveRun.name.invalid": "Solo letras, dígitos y - _ .",
  "chat.toolCall.workflow.saveRun.name.placeholder": "pr-layered-review",
  "chat.toolCall.workflow.saveRun.or": "o guárdalo tal cual",
  "chat.toolCall.workflow.saveRun.overwrite":
    "Este proyecto ya tiene un flujo de trabajo con este nombre; al guardar se sobrescribirá. Sus registros de ejecución se conservan.",
  "chat.toolCall.workflow.saveRun.runAgain": "Ejecutar de nuevo",
  "chat.toolCall.workflow.saveRun.scope.remoteOnly":
    "En un proyecto remoto solo se puede guardar en el proyecto.",
  "chat.toolCall.workflow.saveRun.shadowing": "{text}.",
  "chat.toolCall.workflow.saveRun.starting": "Iniciando…",
  "chat.toolCall.workflow.saveRun.submit": "Guardar tal cual",
  "chat.toolCall.workflow.saveRun.submit.overwrite":
    "Sobrescribir y guardar tal cual",
  "chat.toolCall.workflow.saveRun.submit.saving": "Guardando…",
  "chat.toolCall.workflow.saveRun.title": "Guardar flujo de trabajo",
  "chat.toolCall.workflow.scope.global": "Global",
  "chat.toolCall.workflow.script.args.truncated":
    "Los argumentos se acortaron antes de guardarse en el diario.",
  "chat.toolCall.workflow.script.kind.step": "Paso",
  "chat.toolCall.workflow.script.listTruncated":
    "Solo se muestran los primeros {count} pasos.",
  "chat.toolCall.workflow.script.loadFailed":
    "No se pudieron cargar los pasos del script: {error}",
  "chat.toolCall.workflow.script.notStarted.body":
    "Las lecturas, búsquedas y comandos aparecerán aquí en cuanto el script acceda al proyecto.",
  "chat.toolCall.workflow.script.notStarted.title":
    "El script aún no ha ejecutado nada",
  "chat.toolCall.workflow.script.now": "ahora",
  "chat.toolCall.workflow.script.result.empty": "No hubo coincidencias.",
  "chat.toolCall.workflow.script.result.files": "{count} archivos",
  "chat.toolCall.workflow.script.result.lines": "{count} líneas",
  "chat.toolCall.workflow.script.result.loadFailed":
    "No se pudo cargar el resultado: {error}",
  "chat.toolCall.workflow.script.result.loading": "Cargando…",
  "chat.toolCall.workflow.script.result.matches": "{count} coincidencias",
  "chat.toolCall.workflow.script.result.more": "… {count} más",
  "chat.toolCall.workflow.script.result.stderr": "stderr",
  "chat.toolCall.workflow.script.result.truncated":
    "Se muestran los primeros {shown} de {total}; el resultado completo sigue en el diario.",
  "chat.toolCall.workflow.script.search.in": "en",
  "chat.toolCall.workflow.script.startedAgo": "iniciado hace {ago}",
  "chat.toolCall.workflow.script.status.exit": "salida {code}",
  "chat.toolCall.workflow.script.status.replayed": "reproducido",
  "chat.toolCall.workflow.script.status.replayedHint":
    "Reproducido desde el diario de una ejecución anterior; el comando no se volvió a ejecutar.",
  "chat.toolCall.workflow.script.status.timedOut": "tiempo agotado",
  "chat.toolCall.workflow.script.summary.phases": "{count} fases",
  "chat.toolCall.workflow.script.summary.phases.one": "1 fase",
  "chat.toolCall.workflow.script.summary.steps": "{count} pasos",
  "chat.toolCall.workflow.script.summary.steps.one": "1 paso",
  "chat.toolCall.workflow.script.title": "Script",
  "chat.toolCall.workflow.script.unavailable":
    "Esta sesión no puede mostrar los pasos del script. Actualiza la CLI para verlos.",
  "chat.toolCall.workflow.script.verb.read": "Leído",
  "chat.toolCall.workflow.script.verb.searched": "Buscado",
  "chat.toolCall.workflow.settingsChange.kind": "Configuración cambiada",
  "chat.toolCall.workflow.settingsChange.limit": "como máximo {n} a la vez",
  "chat.toolCall.workflow.settingsChange.limitDefault":
    "límite restablecido al predeterminado",
  "chat.toolCall.workflow.settingsChange.model": "subagentes con {model}",
  "chat.toolCall.workflow.settingsChange.modelSession":
    "subagentes de nuevo con el modelo de la sesión",
  "chat.toolCall.workflow.snippet.logsEmpty": "Sin registros",
  "chat.toolCall.workflow.snippet.passed": "CORRECTO",
  "chat.toolCall.workflow.snippet.ran": "Fragmento de flujo de trabajo",
  "chat.toolCall.workflow.snippet.section.code": "Código",
  "chat.toolCall.workflow.snippet.section.logs": "Registros",
  "chat.toolCall.workflow.snippet.section.response": "Valor devuelto",
  "chat.toolCall.workflow.snippet.validating":
    "Ejecutando fragmento de flujo de trabajo",
  "chat.toolCall.workflow.subagentModel.tooltip":
    "Los subagentes se ejecutan en {model}. El agente principal sigue usando el modelo de la sesión.",
  "chat.toolCall.workflow.subagentModel.withLevel":
    "{model} · razonamiento {level}",
  "chat.toolCall.workflow.timeline.ledge.earlier":
    "{count} fase(s) anterior(es) fuera de la vista",
  "chat.toolCall.workflow.timeline.ledge.later":
    "{count} fase(s) posterior(es) fuera de la vista",
  "chat.toolCall.workflow.timeline.openAgent":
    "Abrir la transcripción de {name}",
  "chat.toolCall.workflow.timeline.openScript":
    "Abrir los pasos del script en {phase}",
  "chat.toolCall.workflow.timeline.roster.done": "{count} completados",
  "chat.toolCall.workflow.timeline.roster.door.fold":
    "{count} subagentes más · contraer",
  "chat.toolCall.workflow.timeline.roster.door.list":
    "{count} subagentes más · mostrarlos aquí",
  "chat.toolCall.workflow.timeline.roster.failed": "{count} fallidos",
  "chat.toolCall.workflow.timeline.roster.more": "{count} más",
  "chat.toolCall.workflow.timeline.roster.moreTitle":
    "{count} subagentes más · ver todos en el panel de ejecución",
  "chat.toolCall.workflow.timeline.roster.pending": "{count} pendientes",
  "chat.toolCall.workflow.timeline.roster.running": "{count} en ejecución",
  "chat.toolCall.workflow.timeline.roster.unlisted.many":
    "{count} subagentes más no mostrados",
  "chat.toolCall.workflow.timeline.roster.unlisted.one":
    "1 subagente más no mostrado",
  "chat.toolCall.workflow.timeline.rounds": "visitado {count} veces",
  "chat.toolCall.workflow.timeline.scrollbar":
    "Posición de desplazamiento de la línea de tiempo",
  "chat.toolCall.workflow.toFix": "{count} por corregir",
  "chat.toolCall.workflow.truncated": "Se omitieron algunos diagnósticos.",
  "chat.toolCall.workflow.writing": "Escribiendo flujo de trabajo",
  "chat.toolbar.combined.effort": "Esfuerzo",
  "chat.toolbar.combined.models": "Modelos",
  "chat.toolbar.combined.provider": "Proveedor",
  "chat.toolbar.combined.selectModel": "Seleccionar modelo",
  "chat.toolbar.computerUse.label": "Computer Use",
  "chat.toolbar.computerUse.tooltip.error":
    "No se pudo activar Computer Use. Reinicia la app Quin y vuelve a intentarlo, o pide a Quin que revise los registros",
  "chat.toolbar.computerUse.tooltip.idle":
    "Computer Use está inactivo: se iniciará automáticamente la primera vez que lo uses",
  "chat.toolbar.computerUse.tooltip.permissionRequired":
    "Faltan permisos de macOS: haz clic para concederlos",
  "chat.toolbar.computerUse.tooltip.ready":
    "Computer Use está listo: describe lo que quieres que haga Quin",
  "chat.toolbar.computerUse.tooltip.sessionBusy":
    "Hay una conversación en curso. No se puede activar o desactivar Computer Use ahora; inténtalo de nuevo cuando termine.",
  "chat.toolbar.computerUse.tooltip.starting":
    "Activando el plugin de Computer Use…",
  "chat.toolbar.draftConfigWriteFailed":
    "No se pudo actualizar la configuración. Inténtalo de nuevo.",
  "chat.toolbar.mode.description":
    "Cambia el modo de permisos y ejecución de la tarea, como predeterminado, plan o aceptar ediciones.",
  "chat.toolbar.mode.label": "Cambiar modo",
  "chat.toolbar.model.description":
    "Elige el modelo que usará esta tarea. El atajo abre el menú de modelos.",
  "chat.toolbar.model.empty": "No se encontraron modelos",
  "chat.toolbar.model.label": "Elegir modelo",
  "chat.toolbar.model.loadFailedRetry":
    "No se pudieron cargar los modelos. Reintentar",
  "chat.toolbar.model.manageModels": "Gestionar modelos",
  "chat.toolbar.model.remoteWaiting": "Esperando modelos remotos",
  "chat.toolbar.model.searchPlaceholder": "Buscar modelos...",
  "chat.toolbar.model.targetMissing": "Sin modelo de destino",
  "chat.toolbar.modelSwitch.lockedByRunningTask":
    "Hay una tarea en ejecución. Termínala antes de cambiar de proveedor de modelos.",
  "chat.toolbar.modelSwitch.lockedByRunningTask.short": "ocupado",
  "chat.toolbar.modelSwitch.stage.applyingCustomProvider":
    "Aplicando proveedor de modelos personalizado...",
  "chat.toolbar.modelSwitch.stage.fallbackConfigOption":
    "Recurriendo a la API de opciones de configuración...",
  "chat.toolbar.modelSwitch.stage.persistingWorkspace":
    "Guardando el modelo predeterminado del espacio de trabajo...",
  "chat.toolbar.modelSwitch.stage.restartingRuntime":
    "Reiniciando el entorno de ejecución del modelo...",
  "chat.toolbar.modelSwitch.stage.settingModel": "Cambiando de modelo...",
  "chat.toolbar.modelSwitch.stage.syncingSession":
    "Sincronizando el modelo de la sesión...",
  "chat.toolbar.thoughtLevel.description":
    "Ajusta cuánto piensa el agente antes de responder. Un esfuerzo mayor suele ser más fiable, pero más lento.",
  "chat.toolbar.thoughtLevel.label": "Esfuerzo de razonamiento",
  "chat.toolbar.thoughtLevel.placeholder": "Seleccionar nivel de razonamiento",
  "chat.toolbar.thoughtLevel.tooltip": "Nivel de razonamiento",
  "chat.toolbar.thoughtLevel.value.high": "Alto",
  "chat.toolbar.thoughtLevel.value.low": "Bajo",
  "chat.toolbar.thoughtLevel.value.max": "Máximo",
  "chat.toolbar.thoughtLevel.value.medium": "Medio",
  "chat.toolbar.thoughtLevel.value.minimal": "Mínimo",
  "chat.toolbar.thoughtLevel.value.off": "Desactivado",
  "chat.toolbar.thoughtLevel.value.on": "Activado",
  "chat.toolbar.thoughtLevel.value.ultra": "Ultra",
  "chat.toolbar.thoughtLevel.value.xhigh": "Muy alto",
  "chat.topicPreparation.failed": "Error al preparar los materiales",
  "chat.topicPreparation.preparing": "Preparando materiales",
  "chat.topicPreparation.retry": "Reintentar",
  "chat.topicPreparation.waitingStop":
    "Esperando a que se detenga la ejecución actual",
  "chat.turnNavigator.emptyAssistant": "Aún no hay texto del asistente",
  "chat.turnNavigator.jumpToQuery": "Ir a la consulta {index}",
  "chat.turnNavigator.label": "Mapa de consultas de la conversación",
  "chat.turnNavigator.runningAssistant": "El asistente sigue trabajando",
  "chat.turnNavigator.userFallback": "Consulta del usuario",
  "chat.userInput.epilogue.label":
    "Instrucciones del motor de flujos de trabajo",
  "chat.webElements.many": "{count} seleccionados",
  "chat.webElements.one": "1 elemento web",
  "chat.webElements.remove": "Quitar contexto de elementos web",
  "chat.workflowLaunch.scope.global": "Global",
  "chat.workflowLaunch.scope.project": "Proyecto",
  "chat.workflowLaunch.settings.defaultLimit": "predeterminado",
  "chat.workflowLaunch.settings.defaultLimitValue": "predeterminado: {n}",
  "chat.workflowLaunch.settings.limit": "Concurrencia máxima",
  "chat.workflowLaunch.settings.model": "Modelo de subagentes",
  "chat.workflowLaunch.settings.sessionModel": "modelo de la sesión",
  "chat.workflowLaunch.settingsChangedByYou": "Configuración modificada por ti",
  "chat.workflowLaunch.startedByYou":
    "Iniciado por ti desde el centro de flujos de trabajo",
  "chat.workspaceHookPending.dismiss": "Descartar",
  "chat.workspaceHookPending.message":
    "{count} hook(s) del espacio de trabajo pendiente(s) de revisión; desactivado(s) en esta sesión",
  "chat.workspaceHookPending.review": "Revisar",
  "codeBlock.copyCode": "Copiar código",
  "codeBlock.mermaid.ariaLabel": "Diagrama Mermaid",
  "codeBlock.mermaid.close": "Cerrar vista previa",
  "codeBlock.mermaid.empty": "El código fuente de Mermaid está vacío.",
  "codeBlock.mermaid.error": "No se pudo renderizar el diagrama Mermaid",
  "codeBlock.mermaid.fit": "Ajustar a la ventana",
  "codeBlock.mermaid.loading": "Renderizando diagrama...",
  "codeBlock.mermaid.openPreview": "Abrir vista previa",
  "codeBlock.mermaid.previewDescription":
    "Vista previa del diagrama Mermaid con zoom y desplazamiento.",
  "codeBlock.mermaid.reset": "Restablecer zoom",
  "codeBlock.mermaid.resetZoom": "Restablecer zoom",
  "codeBlock.mermaid.source": "Código fuente",
  "codeBlock.mermaid.zoomIn": "Acercar",
  "codeBlock.mermaid.zoomLevel": "Nivel de zoom",
  "codeBlock.mermaid.zoomOut": "Alejar",
  "codeBlock.mermaid.zoomToFit": "Ajustar a la ventana",
  "codeBlock.mermaid.zoomToPercent": "Zoom al {percent}%",
  "codeBlock.wrapLines": "Ajustar líneas",
  "codeViewer.binary":
    "Este archivo parece contener datos binarios y aún no se puede previsualizar como código.",
  "codeViewer.close": "Cerrar visor de código",
  "codeViewer.comment.add": "Añadir comentario",
  "codeViewer.comment.addTooltip": "Haz clic o arrastra para comentar",
  "codeViewer.comment.commentLabel": "Comentario",
  "codeViewer.comment.contextLabel": "Contexto del código",
  "codeViewer.comment.delete": "Eliminar comentario",
  "codeViewer.comment.line": "Comentar la línea {line}",
  "codeViewer.comment.placeholder": "Comentario opcional para este código...",
  "codeViewer.comment.range": "Comentar las líneas {startLine} a {endLine}",
  "codeViewer.comment.submit": "Añadir al chat",
  "codeViewer.empty": "El archivo está vacío",
  "codeViewer.excel.sheetTabs": "Hojas del libro",
  "codeViewer.fileMissing":
    "El archivo no existe o este entorno no puede acceder a esa ruta.",
  "codeViewer.fileTooLarge":
    "Este archivo supera el límite de vista previa de 512 KB. Ábrelo en otro editor para ver todo el contenido.",
  "codeViewer.imageUnavailable":
    "La vista previa de esta imagen no está disponible en este momento.",
  "codeViewer.loadingFile": "Cargando archivo...",
  "codeViewer.loadingImage": "Cargando vista previa de la imagen...",
  "codeViewer.loadingMedia": "Cargando vista previa del archivo multimedia...",
  "codeViewer.loadingPdf": "Cargando vista previa del PDF...",
  "codeViewer.loadingPptx": "Cargando vista previa de la presentación...",
  "codeViewer.markdownMode": "Markdown",
  "codeViewer.markdownPreview": "Vista previa",
  "codeViewer.markdownSource": "Código fuente",
  "codeViewer.mediaLoadFailed":
    "No se pudo cargar el archivo multimedia. Inténtalo de nuevo más tarde o ábrelo en una aplicación externa.",
  "codeViewer.mediaUnavailable":
    "La vista previa de este archivo multimedia no está disponible en este momento.",
  "codeViewer.mediaUnsupported":
    "Este entorno no puede reproducir este formato multimedia.",
  "codeViewer.officeTooLarge":
    "Este archivo de Office es demasiado grande para previsualizarlo (máximo 25 MB).",
  "codeViewer.officeUnavailable":
    "No se puede previsualizar este archivo de Office.",
  "codeViewer.openSourcePreview": "Vista previa del código fuente",
  "codeViewer.partialPreview": "Mostrando los primeros 512 KB",
  "codeViewer.partialPreviewBanner":
    "El archivo supera el límite de vista previa. Ábrelo con otra herramienta.",
  "codeViewer.partialPreviewHint":
    "Este archivo es grande, por lo que solo se muestran los primeros 512 KB. Usa Abrir para ver todo el contenido.",
  "codeViewer.pdf.loadError": "No se pudo cargar el PDF",
  "codeViewer.pdf.loading": "Cargando PDF...",
  "codeViewer.pdf.nextPage": "Página siguiente",
  "codeViewer.pdf.noData": "No hay datos del PDF",
  "codeViewer.pdf.pageInput": "Número de página",
  "codeViewer.pdf.previousPage": "Página anterior",
  "codeViewer.pdf.zoomIn": "Acercar",
  "codeViewer.pdf.zoomOut": "Alejar",
  "codeViewer.pdfUnavailable":
    "La vista previa de este PDF no está disponible en este momento.",
  "codeViewer.pptx.addToConversation": "Añadir a la conversación",
  "codeViewer.pptx.aiEdit": "Editar con IA",
  "codeViewer.pptx.cancelAiEdit": "Cancelar",
  "codeViewer.pptx.commentPlaceholder":
    "Añade un comentario para este elemento",
  "codeViewer.pptx.exitElementSelection": "Salir de la selección",
  "codeViewer.pptx.exportPdf": "Exportar como PDF",
  "codeViewer.pptx.exportPdfFailed": "No se pudo exportar el PDF",
  "codeViewer.pptx.exportPdfSuccess": "PDF guardado en {path}",
  "codeViewer.pptx.exportingPdf": "Exportando PDF...",
  "codeViewer.pptx.fileTooLarge":
    "Esta presentación supera el límite de vista previa de 64 MB.",
  "codeViewer.pptx.incomplete":
    "Esta presentación cambió o se truncó mientras se leía, por lo que no se puede previsualizar. Inténtalo de nuevo.",
  "codeViewer.pptx.legacyFileTooLarge":
    "Este entorno remoto puede previsualizar presentaciones de hasta 8 MB.",
  "codeViewer.pptx.loadError": "No se pudo cargar la presentación",
  "codeViewer.pptx.loading": "Cargando presentación...",
  "codeViewer.pptx.nextPage": "Diapositiva siguiente",
  "codeViewer.pptx.noSlides": "Esta presentación no tiene diapositivas",
  "codeViewer.pptx.pageInput": "Número de diapositiva",
  "codeViewer.pptx.previousPage": "Diapositiva anterior",
  "codeViewer.pptx.selectElement": "Seleccionar elemento",
  "codeViewer.pptx.thumbnail": "Diapositiva {pageNumber}",
  "codeViewer.pptx.thumbnails": "Miniaturas de diapositivas",
  "codeViewer.pptx.zoomIn": "Acercar",
  "codeViewer.pptx.zoomOut": "Alejar",
  "codeViewer.pptxUnavailable":
    "La vista previa de esta presentación no está disponible en este momento.",
  "codeViewer.review.targetLineMissing":
    "La línea de destino no existe. El comentario se muestra al principio del archivo.",
  "codeViewer.svgMode": "SVG",
  "codeViewer.svgPreview": "Vista previa",
  "codeViewer.svgSource": "Código",
  "codeViewer.title": "Visor de código",
  "codeViewer.viewCode": "Ver código",
  "codeViewer.viewDiff": "Ver diff",
  "codeViewer.wrapLines": "Ajustar líneas",
  "codingPlan.quotaReset.completed": "Restablecida",
  "codingPlan.quotaReset.completedAt": "Restablecida a las {time}",
  "codingPlan.quotaReset.confirm": "Restablecer",
  "codingPlan.quotaReset.confirmAria":
    "Confirmar restablecimiento de la cuota de 5 horas",
  "codingPlan.quotaReset.confirmAriaWeek":
    "Confirmar restablecimiento de la cuota semanal",
  "codingPlan.quotaReset.confirmTitle": "¿Restablecer tu cuota de 5 horas?",
  "codingPlan.quotaReset.confirmTitleWeek":
    "¿Restablecer la cuota de esta semana?",
  "codingPlan.quotaReset.contextReminder.available":
    "{count} restablecimiento disponible",
  "codingPlan.quotaReset.contextReminder.dismiss": "Descartar recordatorio",
  "codingPlan.quotaReset.contextReminder.expiresIn":
    "El restablecimiento vence en",
  "codingPlan.quotaReset.countdown.daysHours": "{days} d {hours} h",
  "codingPlan.quotaReset.countdown.daysOnly": "{days} d",
  "codingPlan.quotaReset.countdown.hoursMinutes": "{hours} h {minutes} min",
  "codingPlan.quotaReset.countdown.hoursOnly": "{hours} h",
  "codingPlan.quotaReset.countdown.minutesSeconds": "{minutes} min {seconds} s",
  "codingPlan.quotaReset.dialog.back": "Atrás",
  "codingPlan.quotaReset.dialog.confirmHint":
    "Se usará 1 restablecimiento (vence el {date}) y no se puede deshacer.",
  "codingPlan.quotaReset.dialog.expiresIn": "Vence en {time}",
  "codingPlan.quotaReset.dialog.expiresInSoonest": "El primero vence en {time}",
  "codingPlan.quotaReset.dialog.fiveHour":
    "Restablecimiento de la cuota de 5 horas",
  "codingPlan.quotaReset.dialog.itemCount": "×{count}",
  "codingPlan.quotaReset.dialog.remaining": "Cuota restante",
  "codingPlan.quotaReset.dialog.resettable": "Restablecimientos disponibles",
  "codingPlan.quotaReset.dialog.title": "Cuota restablecible",
  "codingPlan.quotaReset.dialog.week": "Restablecimiento de la cuota semanal",
  "codingPlan.quotaReset.done": "Cuota de 5 horas restablecida",
  "codingPlan.quotaReset.doneWeek": "Cuota semanal restablecida",
  "codingPlan.quotaReset.expiresIn": "Vence en {time}",
  "codingPlan.quotaReset.failed": "No se pudo restablecer. Inténtalo de nuevo.",
  "codingPlan.quotaReset.openDialog":
    "Obtener {count} restablecimientos de cuota",
  "codingPlan.quotaReset.opportunity": "{count} restablecimiento disponible",
  "codingPlan.quotaReset.processing": "Restableciendo cuota de 5 horas…",
  "codingPlan.quotaReset.processingWeek": "Restableciendo cuota semanal…",
  "codingPlan.quotaReset.reset": "Restablecer",
  "codingPlan.quotaReset.resetAria": "Restablecer cuota de 5 horas",
  "codingPlan.quotaReset.resetAriaWeek": "Restablecer cuota semanal",
  "codingPlan.quotaReset.success": "Restablecimiento completado",
  "collab.presence.hint":
    "La colaboración está conectada; tus ediciones se sincronizan en tiempo real con los demás miembros.",
  "collab.presence.online": "{count} en línea",
  "collab.presence.onlySelf": "Solo tú",
  "collab.presence.reconnecting": "Reconectando",
  "collab.presence.tooltip": "En línea: {names}",
  "collab.presence.unavailable": "Colaboración desactivada",
  "commandCenter.clearHistory": "Borrar el historial de búsqueda",
  "commandCenter.collapseHistory": "Contraer el historial de búsqueda",
  "commandCenter.empty.recentChanges":
    "No hay cambios recientes en la tarea actual",
  "commandCenter.empty.recentTasks": "No hay tareas recientes",
  "commandCenter.expandHistory": "Expandir el historial de búsqueda",
  "commandCenter.history": "Historial de búsqueda",
  "commandCenter.moreResults": "Mostrar más resultados",
  "commandCenter.noResults": "No hay resultados relacionados",
  "commandCenter.open": "Buscar",
  "commandCenter.placeholder": "Buscar acciones, tareas o archivos",
  "commandCenter.scope.all": "Todo",
  "commandCenter.scope.commands": "Acciones",
  "commandCenter.scope.conversations": "Tareas",
  "commandCenter.scope.files": "Archivos",
  "commandCenter.scopeTabs": "Secciones del centro de comandos",
  "commandCenter.section.commands": "Acciones rápidas",
  "commandCenter.section.conversations": "Tareas",
  "commandCenter.section.files": "Archivos",
  "commandCenter.section.recentChanges": "Cambios recientes",
  "commandCenter.section.recentTasks": "Tareas recientes",
  "common.back": "Atrás",
  "common.cancel": "Cancelar",
  "common.close": "Cerrar",
  "common.confirm": "Confirmar",
  "common.connecting": "Conectando...",
  "common.delete": "Eliminar",
  "common.generating": "Generando...",
  "common.listSeparator": ", ",
  "common.loading": "Cargando...",
  "common.more": "Más",
  "common.next": "Siguiente",
  "common.open": "Abrir",
  "common.refresh": "Actualizar",
  "common.retry": "Reintentar",
  "common.save": "Guardar",
  "common.saving": "Guardando...",
  "confirmDialog.archivedTaskDeleteDescription":
    "Las tareas se eliminarán de la lista de tareas y de Archivados.",
  "confirmDialog.archivedTaskDeleteTitle": "¿Eliminar esta tarea archivada?",
  "confirmDialog.projectRemoveDescription":
    "El proyecto «{projectName}» se quitará de la barra lateral, pero los archivos del disco no se tocarán.",
  "confirmDialog.projectRemoveTitle": "¿Quitar este proyecto?",
  "confirmDialog.taskArchiveDescription":
    "Saldrá de la lista de tareas actual y quedará en Tareas archivadas, en Ajustes, desde donde puedes eliminarla definitivamente más adelante.",
  "confirmDialog.taskArchiveSkipNextTime": "No volver a preguntar",
  "confirmDialog.taskArchiveTitle": "¿Archivar «{taskTitle}»?",
  "confirmDialog.taskDeleteDescription":
    "Esto elimina la tarea de este dispositivo de forma permanente. Después no se podrá recuperar desde Quin Work, así que actúa con cuidado.",
  "confirmDialog.taskDeleteTitle": "¿Eliminar esta tarea?",
  "conversationShare.artifact.dashboardInvalid": "No se puede mostrar el panel",
  "conversationShare.artifact.dashboardUnavailable": "Panel no disponible",
  "conversationShare.artifact.limitExceeded":
    "Se superó el límite de tamaño para compartir",
  "conversationShare.artifact.loading": "Cargando…",
  "conversationShare.artifact.notIncluded": "Este artefacto no se incluyó",
  "conversationShare.artifact.openDownload": "Abrir / descargar",
  "conversationShare.artifact.openFile": "Abrir archivo",
  "conversationShare.artifact.previewFailed":
    "No se pudo cargar la vista previa; prueba a abrir el archivo",
  "conversationShare.artifact.resourceUnavailable": "Recurso no disponible",
  "conversationShare.artifact.sourceUnavailable": "Origen no disponible",
  "conversationShare.artifact.unsupported":
    "No compatible con este enlace compartido",
  "conversationShare.capturedSnapshot": "Instantánea al compartir",
  "conversationShare.copyFailed": "No se pudo copiar el enlace",
  "conversationShare.copyLink": "Copiar enlace",
  "conversationShare.copySucceeded": "Enlace copiado",
  "conversationShare.disclosure.checkbox":
    "Lo he revisado: no hay información confidencial.",
  "conversationShare.disclosure.description": "Sin comprobaciones automáticas.",
  "conversationShare.disclosure.scope.conversation":
    "Contenido de la conversación: mensajes del usuario, respuestas del asistente y títulos de tareas",
  "conversationShare.disclosure.scope.note":
    "El sistema no analiza ni oculta este contenido automáticamente. Revisa cada elemento antes de compartir.",
  "conversationShare.disclosure.scope.reviewLabel": "Revisa estas áreas",
  "conversationShare.disclosure.scope.sensitive":
    "Credenciales, tokens, contraseñas, claves privadas, direcciones internas e información personal",
  "conversationShare.disclosure.scope.sensitiveLabel": "Revisa con atención",
  "conversationShare.disclosure.scope.title": "Alcance de la revisión",
  "conversationShare.disclosure.scope.trigger": "Qué revisar",
  "conversationShare.error.activeSubagent":
    "Una subtarea seleccionada sigue en ejecución. Espera a que termine antes de compartir.",
  "conversationShare.error.activeToolCall":
    "Una llamada a herramienta seleccionada sigue activa. Espera a que termine antes de compartir.",
  "conversationShare.error.artifactChanged":
    "Un archivo de vista previa cambió antes de compartir. Vuelve a generarlo e inténtalo de nuevo.",
  "conversationShare.error.artifactExtensionMissing":
    "Un archivo de vista previa no tiene una extensión válida. Revisa el archivo e inténtalo de nuevo.",
  "conversationShare.error.artifactManifest":
    "El manifiesto de archivos de vista previa está incompleto. Vuelve a generar el archivo y actualiza el panel para compartir.",
  "conversationShare.error.artifactNotAllowed":
    "Un tipo de archivo de vista previa no se puede compartir. Anula la selección de esa conversación e inténtalo de nuevo.",
  "conversationShare.error.artifactOutsideWorkspace":
    "Un archivo de vista previa está fuera del espacio de trabajo actual. Vuelve a generarlo o muévelo e inténtalo de nuevo.",
  "conversationShare.error.artifactReadFailed":
    "No se pudo leer un archivo de vista previa. Comprueba que aún existe y es accesible e inténtalo de nuevo.",
  "conversationShare.error.artifactSizeLimit":
    "Un archivo supera el límite de tamaño por archivo. Anula la selección de ese turno o usa un archivo más pequeño e inténtalo de nuevo.",
  "conversationShare.error.artifactTypeNotAllowed":
    "Un tipo de archivo de vista previa no se puede compartir. Anula la selección de su turno e inténtalo de nuevo.",
  "conversationShare.error.authenticationRequired":
    "Inicia sesión en Quin antes de compartir. Si ya has iniciado sesión, vuelve a iniciarla e inténtalo de nuevo.",
  "conversationShare.error.connectionUnavailable":
    "La conexión de escritorio no está lista. Vuelve a abrir el panel para compartir e inténtalo de nuevo.",
  "conversationShare.error.disclosureRequired":
    "Revisa y confirma el contenido compartido antes de crear el enlace.",
  "conversationShare.error.featureDisabled":
    "La función de compartir no está disponible en este momento. Inténtalo más tarde.",
  "conversationShare.error.inlineToolImage":
    "Un turno seleccionado contiene una imagen de herramienta insertada no compatible. Anula la selección de ese turno e inténtalo de nuevo.",
  "conversationShare.error.inputAttachment":
    "No se pudo compartir un archivo adjunto del usuario. Comprueba que aún existe e inténtalo de nuevo.",
  "conversationShare.error.invalidContract":
    "Quin no pudo leer la respuesta del servicio para compartir, por lo que no se completó la acción. Inténtalo más tarde. Si sigue fallando, copia el ID de solicitud desde Detalles del error y contacta con soporte.",
  "conversationShare.error.invalidContractHttp":
    "El servicio para compartir devolvió HTTP {status}. Inténtalo de nuevo y, si el problema persiste, proporciona los detalles del error.",
  "conversationShare.error.invalidConversation":
    "La conversación seleccionada no se puede publicar. Anula la selección de los turnos más recientes e inténtalo de nuevo. Si sigue fallando, copia el ID de solicitud desde los detalles del error e infórmalo.",
  "conversationShare.error.invalidSelection":
    "La conversación seleccionada cambió. Vuelve a abrir el panel para compartir y selecciónala de nuevo.",
  "conversationShare.error.limitExceeded":
    "La conversación seleccionada o sus archivos superan el límite para compartir. Selecciona menos conversaciones.",
  "conversationShare.error.missingProductTurn":
    "La conversación seleccionada está incompleta. Vuelve a abrir el panel para compartir y selecciona el turno de nuevo.",
  "conversationShare.error.network":
    "La conexión se interrumpió o agotó el tiempo de espera. Comprueba tu red e inténtalo de nuevo.",
  "conversationShare.error.noShareableContent":
    "La selección actual no tiene contenido que se pueda compartir. Selecciona otros turnos.",
  "conversationShare.error.payloadLimit":
    "La conversación o los archivos seleccionados superan el límite para compartir. Selecciona menos contenido e inténtalo de nuevo.",
  "conversationShare.error.rateLimited":
    "Demasiados intentos de compartir. Espera un momento e inténtalo de nuevo.",
  "conversationShare.error.runningTurn":
    "Un turno seleccionado sigue en ejecución. Anula su selección y espera a que termine antes de compartir.",
  "conversationShare.error.safetyCheckTimeout":
    "La comprobación de seguridad tardó demasiado. Inténtalo más tarde.",
  "conversationShare.error.streamingRow":
    "Una respuesta seleccionada aún se está generando. Espera a que termine el turno antes de compartir.",
  "conversationShare.error.summary":
    "No se pudo compartir: se encontraron {count} problema(s). Consulta los detalles en el panel para compartir.",
  "conversationShare.error.unsafeUrl":
    "El contenido seleccionado incluye una URL de archivo local o insertado. Elimínala antes de compartir.",
  "conversationShare.error.unsupportedTimeline":
    "Un turno seleccionado contiene una rama o un registro de restauración no compatible. Anula la selección de ese turno e inténtalo de nuevo.",
  "conversationShare.error.uploadFailed":
    "La subida está incompleta o el estado del enlace compartido cambió. Inténtalo de nuevo.",
  "conversationShare.expiry.genericDays": "{count} días",
  "conversationShare.expiry.label": "Duración",
  "conversationShare.expiry.oneDay": "1 día",
  "conversationShare.expiry.oneHour": "1 hora",
  "conversationShare.expiry.sevenDays": "7 días",
  "conversationShare.expiry.thirtyDays": "30 días",
  "conversationShare.generatingLink": "Generando enlace para compartir",
  "conversationShare.import.committing": "Creando la conversación compartida",
  "conversationShare.import.dividerLabel": "Importado de un enlace compartido",
  "conversationShare.import.downloading":
    "Descargando archivos compartidos: {completed}/{total}",
  "conversationShare.import.expired":
    "El enlace compartido ha caducado. Pide al autor que cree uno nuevo",
  "conversationShare.import.failed":
    "Error al importar el contenido compartido. Inténtalo de nuevo más tarde; si el problema persiste, contacta con el soporte.",
  "conversationShare.import.failedWithArtifact":
    "Error al descargar el archivo compartido {artifactDisplayName}. Comprueba tu conexión de red y vuelve a intentarlo.",
  "conversationShare.import.fallbackDefaultWorkspace":
    "Importado de un enlace compartido: {title}. No había ningún espacio de trabajo de destino disponible, así que la sesión se creó en el espacio de trabajo predeterminado {workspacePath}.",
  "conversationShare.import.fallbackRemoteWorkspace":
    "Importado de un enlace compartido: {title}. El espacio de trabajo actual es remoto, lo que la importación aún no admite, así que la sesión se creó en el espacio de trabajo local {workspacePath}.",
  "conversationShare.import.installing": "Instalando archivos compartidos",
  "conversationShare.import.integrityFailed":
    "Error al verificar el contenido compartido. Pide al autor que cree un enlace nuevo.",
  "conversationShare.import.integrityFailedWithArtifact":
    "Error al verificar el archivo compartido {artifactDisplayName}; se detuvo la importación. Pide al autor que cree un enlace nuevo.",
  "conversationShare.import.loginRequired":
    "Este contenido compartido no se puede importar de forma anónima. Inicia sesión en Quin e inténtalo de nuevo",
  "conversationShare.import.notFound":
    "No se encontró el contenido compartido o no tienes acceso. Comprueba el enlace y tu cuenta.",
  "conversationShare.import.retry": "Reintentar",
  "conversationShare.import.source":
    "Importado de un enlace compartido: {title}",
  "conversationShare.issue.activeSubagent":
    "El turno {turnOrdinal} tiene una subtarea en ejecución. Espera a que termine o anula su selección.",
  "conversationShare.issue.activeToolCall":
    "El turno {turnOrdinal} tiene una llamada a herramienta sin terminar. Anula la selección de este turno.",
  "conversationShare.issue.artifactChanged":
    "Turno {turnOrdinal}: {artifactDisplayName} cambió mientras se leía. Vuelve a generar el archivo e inténtalo de nuevo.",
  "conversationShare.issue.artifactCountLimit":
    "La conversación tiene {actual} artefactos, por encima del límite de {limit}. Reduce los turnos seleccionados.",
  "conversationShare.issue.artifactExtensionMissing":
    "Turno {turnOrdinal}: el archivo de vista previa no tiene una extensión válida. Revisa el nombre del archivo e inténtalo de nuevo.",
  "conversationShare.issue.artifactManifest":
    "El manifiesto de artefactos de vista previa está duplicado o incompleto. Vuelve a generar los archivos y actualiza el panel de compartir.",
  "conversationShare.issue.artifactOutsideWorkspace":
    "Turno {turnOrdinal}: el archivo de vista previa está fuera del espacio de trabajo actual. Muévelo o vuelve a generarlo e inténtalo de nuevo.",
  "conversationShare.issue.artifactReadFailed":
    "Turno {turnOrdinal}: no se pudo leer {artifactDisplayName}. Comprueba que aún existe y es accesible.",
  "conversationShare.issue.artifactSizeLimit":
    "{artifactDisplayName} ocupa {actual}, por encima del límite por archivo de {limit}. Anula la selección del turno o vuelve a generar un archivo más pequeño.",
  "conversationShare.issue.artifactTotalSizeLimit":
    "Los artefactos suman {actual}, por encima del límite de {limit}. Reduce los artefactos o deselecciona los turnos afectados.",
  "conversationShare.issue.artifactTypeNotAllowed":
    "Turno {turnOrdinal}: {artifactDisplayName} ({artifactType}) no se puede compartir y se omitirá. Tipos compatibles: {allowedFormats}.",
  "conversationShare.issue.clientRequestIdLabel": "ID de solicitud del cliente",
  "conversationShare.issue.codeLabel": "Código de error",
  "conversationShare.issue.contentUnavailable":
    "Parte del contenido del flujo de trabajo se comparte como resumen. Consulta las notas de disponibilidad en la página compartida.",
  "conversationShare.issue.copyRequestId": "Copiar ID de solicitud",
  "conversationShare.issue.deselectTurn": "Deseleccionar este turno",
  "conversationShare.issue.details": "Detalles del error",
  "conversationShare.issue.inlineToolImage":
    "El turno {turnOrdinal} contiene una imagen de herramienta insertada que no se puede incluir en un enlace compartido público.",
  "conversationShare.issue.inputAttachment":
    "El turno {turnOrdinal} contiene un archivo adjunto del usuario, que no es compatible en esta versión. Anula la selección de este turno.",
  "conversationShare.issue.inputAttachmentUnavailable":
    "El turno {turnOrdinal} contiene un archivo adjunto del usuario que ya no existe o no se puede leer.",
  "conversationShare.issue.invalidConversation":
    "La conversación seleccionada está incompleta. Anula la selección de los turnos afectados e inténtalo de nuevo.",
  "conversationShare.issue.invalidSelection":
    "Los turnos seleccionados cambiaron. Vuelve a la selección y elígelos de nuevo.",
  "conversationShare.issue.missingProductTurn":
    "A la selección le falta la identidad completa de un turno. Vuelve a seleccionar la conversación.",
  "conversationShare.issue.more": "{count} problema(s) más no se muestran.",
  "conversationShare.issue.noShareableContent":
    "La selección actual no tiene contenido que se pueda compartir. Selecciona otros turnos.",
  "conversationShare.issue.payloadSizeLimit":
    "La solicitud para compartir ocupa {actual}, por encima del límite de {limit}. Reduce los turnos o artefactos seleccionados.",
  "conversationShare.issue.requestIdLabel": "ID de solicitud del servidor",
  "conversationShare.issue.requestIdMissing":
    "No se recibió ningún ID de solicitud del servidor.",
  "conversationShare.issue.retryPreflight": "Volver a comprobar",
  "conversationShare.issue.rowsLimit":
    "La conversación tiene {actual} filas, por encima del límite de {limit}. Reduce los turnos seleccionados.",
  "conversationShare.issue.runningTurn":
    "El turno {turnOrdinal} sigue en ejecución. Espera a que termine o anula su selección.",
  "conversationShare.issue.staleConversation":
    "La conversación cambió mientras se preparaba el enlace compartido. Vuelve a la selección e inténtalo de nuevo.",
  "conversationShare.issue.streamingRow":
    "El turno {turnOrdinal} aún se está generando. Espera a que termine o anula su selección.",
  "conversationShare.issue.unknown":
    "La compartición falló durante {phase}; no se pudo determinar la causa. Vuelve a intentarlo y, si persiste, facilita los detalles del error.",
  "conversationShare.issue.unsafeUrl":
    "El turno {turnOrdinal} contiene una dirección de archivo local o insertado, que no es compatible. Elimínala e inténtalo de nuevo.",
  "conversationShare.issue.unsupportedTimeline":
    "El turno {turnOrdinal} contiene un registro de la línea de tiempo que no se puede incluir en un enlace compartido público.",
  "conversationShare.issue.uploadIncomplete":
    "La confirmación de subida de {artifactDisplayName} no coincide con el archivo. Asegúrate de que no haya cambiado e inténtalo de nuevo.",
  "conversationShare.manage.cancel": "Cancelar",
  "conversationShare.manage.copied": "Copiado",
  "conversationShare.manage.copyLink": "Copiar enlace",
  "conversationShare.manage.createdAt": "Creado {time}",
  "conversationShare.manage.emptyDescription":
    "Las conversaciones que compartas aparecerán aquí. No se muestran los compartidos caducados.",
  "conversationShare.manage.emptyTitle": "No hay elementos compartidos activos",
  "conversationShare.manage.expiresAt": "Caduca {time}",
  "conversationShare.manage.importImportable": "Importar y continuar",
  "conversationShare.manage.importReadonly": "Solo lectura",
  "conversationShare.manage.loadFailed":
    "No se pudieron cargar tus elementos compartidos.",
  "conversationShare.manage.loadMore": "Cargar más",
  "conversationShare.manage.loadMoreFailed":
    "No se pudo cargar más. Inténtalo de nuevo.",
  "conversationShare.manage.loading": "Cargando…",
  "conversationShare.manage.loadingMore": "Cargando…",
  "conversationShare.manage.login": "Iniciar sesión",
  "conversationShare.manage.loginDescription":
    "Inicia sesión con la cuenta que usaste para crear los enlaces compartidos.",
  "conversationShare.manage.loginTitle":
    "Inicia sesión para gestionar lo que has compartido",
  "conversationShare.manage.more": "Más acciones",
  "conversationShare.manage.nav": "Compartidos",
  "conversationShare.manage.open": "Abrir página compartida",
  "conversationShare.manage.remainingDay": "Queda 1 día",
  "conversationShare.manage.remainingDays": "Quedan {count} días",
  "conversationShare.manage.remainingHour": "Queda 1 hora",
  "conversationShare.manage.remainingHours": "Quedan {count} horas",
  "conversationShare.manage.remainingLessThanHour": "Queda menos de 1 hora",
  "conversationShare.manage.remove": "Eliminar",
  "conversationShare.manage.removeDescription":
    "El enlace dejará de funcionar de forma permanente y se eliminará el contenido compartido. Esta acción no se puede deshacer.",
  "conversationShare.manage.removeTitle": "¿Eliminar este elemento compartido?",
  "conversationShare.manage.restore": "Reanudar uso compartido",
  "conversationShare.manage.retry": "Reintentar",
  "conversationShare.manage.revoke": "Dejar de compartir",
  "conversationShare.manage.revokeDescription":
    "El enlace dejará de funcionar de inmediato. Puedes reanudarlo más tarde. Los enlaces de descarga en páginas ya abiertas caducarán en breve; las copias importadas no se ven afectadas.",
  "conversationShare.manage.revokeTitle": "¿Dejar de compartir esto?",
  "conversationShare.manage.rowFailed": "La acción falló. Inténtalo de nuevo.",
  "conversationShare.manage.rowRateLimited":
    "Demasiadas solicitudes. Inténtalo de nuevo más tarde.",
  "conversationShare.manage.rowRemovedNotice":
    "Un elemento compartido ya no está disponible y se ha quitado de la lista.",
  "conversationShare.manage.statusActive": "Activo",
  "conversationShare.manage.statusRevoked": "Detenido",
  "conversationShare.manage.visibilityLink": "Cualquiera con el enlace",
  "conversationShare.manage.visibilityPrivate": "Solo yo",
  "conversationShare.openLink": "Abrir página compartida",
  "conversationShare.partial.cancel": "Cancelar",
  "conversationShare.partial.confirm": "Crear enlace para compartir",
  "conversationShare.partial.empty":
    "No hay conversaciones completadas para compartir",
  "conversationShare.partial.panelLabel":
    "Selecciona las conversaciones que quieres compartir",
  "conversationShare.partial.preflightBlocked":
    "Parte del contenido no se puede compartir. Primero resuelve los problemas de abajo.",
  "conversationShare.partial.preflightChecking":
    "Comprobando el contenido para compartir…",
  "conversationShare.partial.preflightDeferred":
    "Algunos archivos aún no se pueden comprobar. Se volverán a verificar al publicar.",
  "conversationShare.partial.preflightSkipped":
    "{count} archivo(s) no se incluirán en la compartición. Se omitirán si continúas.",
  "conversationShare.partial.publishing": "Generando…",
  "conversationShare.partial.selectAll": "Seleccionar todo",
  "conversationShare.partial.selectionCount": "{selected}/{total}",
  "conversationShare.permission.linkEditor":
    "Con el enlace: importar y continuar",
  "conversationShare.permission.linkEditorSummary":
    "Con el enlace: importar y continuar",
  "conversationShare.permission.linkViewer": "Con el enlace: solo ver",
  "conversationShare.permission.linkViewerSummary": "Con el enlace: solo ver",
  "conversationShare.permission.private": "Solo yo",
  "conversationShare.permission.privateSummary": "Solo yo",
  "conversationShare.permissionLabel": "Acceso",
  "conversationShare.phase.checking": "Confirmar publicación",
  "conversationShare.phase.checkingPending": "Esperando la subida",
  "conversationShare.phase.collecting": "Preparar contenido",
  "conversationShare.phase.collectingComplete":
    "Conversación y artefactos listos",
  "conversationShare.phase.collectingPending": "Esperando para empezar",
  "conversationShare.phase.failed": "Error",
  "conversationShare.phase.uploading": "Subir artefactos",
  "conversationShare.phase.uploadingActive": "Subiendo {completed} / {total}",
  "conversationShare.phase.uploadingComplete": "Artefactos subidos",
  "conversationShare.phase.uploadingPending": "Esperando la preparación",
  "conversationShare.popover.title": "Compartir conversación",
  "conversationShare.preflight.reviewDeferred":
    "Hay archivos por comprobar · Detalles",
  "conversationShare.preflight.reviewIssues": "Revisar problemas al compartir",
  "conversationShare.preflight.reviewSkipped":
    "Parte del contenido estará incompleta · Detalles",
  "conversationShare.progress.checking": "Confirmando la publicación…",
  "conversationShare.progress.checkingFailed":
    "Error al confirmar la publicación",
  "conversationShare.progress.collecting":
    "Recopilando la conversación y los artefactos…",
  "conversationShare.progress.collectingFailed":
    "Error al recopilar la conversación y los artefactos",
  "conversationShare.progress.uploading": "Subiendo artefactos…",
  "conversationShare.progress.uploadingFailed": "Error al subir los artefactos",
  "conversationShare.publicWarning":
    "Revisa las conversaciones, las entradas y salidas de herramientas y los artefactos por si contienen información sensible.",
  "conversationShare.publish.failedDescription":
    "Revisa el motivo del error y los detalles a continuación.",
  "conversationShare.publish.failedFooter":
    "Tu selección se ha conservado. Revisa el error y vuelve a intentarlo.",
  "conversationShare.publish.failedTitle": "Error al publicar lo compartido",
  "conversationShare.publish.footerMeta":
    "Compartir {selected} turno(s) de conversación, {access}",
  "conversationShare.publish.retry": "Reintentar generación",
  "conversationShare.publishFailed":
    "No se pudo generar el enlace para compartir. Inténtalo de nuevo.",
  "conversationShare.publishSucceeded": "Enlace para compartir creado",
  "conversationShare.publishSucceededWithSkips":
    "Enlace para compartir creado; se omitieron {count} archivo(s)",
  "conversationShare.range.adjust": "Ajustar",
  "conversationShare.range.all": "Todos los turnos completados · {count}",
  "conversationShare.range.confirm": "Confirmar",
  "conversationShare.range.exceeded": "{count} filas por encima del límite",
  "conversationShare.range.label": "Contenido compartido",
  "conversationShare.range.locate": "Ir a la conversación",
  "conversationShare.range.selected": "{count} seleccionados",
  "conversationShare.result.dismiss": "Cerrar resultado",
  "conversationShare.result.openInBrowser": "Ver en el navegador",
  "conversationShare.result.title": "Enlace compartido creado",
  "conversationShare.shareTitle": "Título del enlace compartido",
  "conversationShare.trigger": "Compartir",
  "conversationShare.warning.artifactChangedSkipped":
    "Turno {turnOrdinal}: {artifactDisplayName} cambió antes de compartirse y se omitió.",
  "conversationShare.warning.artifactSkipped":
    "Turno {turnOrdinal}: no se pudo leer {artifactDisplayName}, por lo que se omitió. Si debía compartirse, vuelve a generar el archivo y compártelo de nuevo.",
  "conversationShare.warning.artifactTypeSkipped":
    "Turno {turnOrdinal}: {artifactDisplayName} ({artifactType}) no es compatible y se omitió. Tipos compatibles: {allowedFormats}.",
  "conversationShare.warning.inputAttachmentSkipped":
    "Turno {turnOrdinal}: el archivo adjunto de entrada no se incluye en lo compartido; el texto del turno sí se comparte.",
  "conversationShare.warning.inputAttachmentUnavailable":
    "Turno {turnOrdinal}: {artifactDisplayName} ya no existe o no se puede leer, y se omitió.",
  "conversationShare.warning.summary":
    "Compartido correctamente. Se omitieron {count} archivo(s) y no están en el enlace.",
  "conversationShare.workflowPartial":
    "Algunos datos del flujo de trabajo no están disponibles en esta instantánea",
  "conversationShare.workflowSnapshot":
    "Instantánea tomada al ejecutar la herramienta; no se actualiza en tiempo real",
  "conversationShare.workflowUnavailable":
    "Instantánea del flujo de trabajo no disponible",
  "cua.confirmation.allowAlways": "Permitir siempre",
  "cua.confirmation.allowOnce": "Permitir una vez",
  "cua.confirmation.deny": "Denegar",
  "cua.confirmation.hint":
    "Permitir una vez afecta solo a esta acción. Permitir siempre añade la app a la lista de permitidas en Ajustes, donde puedes revocarla cuando quieras.",
  "cua.confirmation.title": "Quin Work quiere controlar tu ordenador",
  "cua.confirmation.unknownAction":
    "(esta acción no se puede describir en una línea)",
  "cuaPermission.grantAlreadySatisfied": "Este permiso ya se ha concedido.",
  "cuaPermission.live.cancel": "Ahora no",
  "cuaPermission.live.confirm": "Autorizar",
  "cuaPermission.live.description":
    "Una tarea de Computer Use en curso necesita permisos de macOS. ¿Abrir la guía de autorización?",
  "cuaPermission.live.title": "Computer Use necesita permisos de macOS",
  "cuaPermission.modal.relaunchAppButton": "Reiniciar Quin",
  "cuaPermission.modal.relaunchAppHint":
    "¿Sigue sin funcionar tras reiniciar Helper? Reinicia Quin para recargar por completo el proceso de Helper.",
  "cuaPermission.modal.restartButton": "Reiniciar Helper",
  "cuaPermission.modal.restartFailed": "No se pudo reiniciar Helper: {error}",
  "cuaPermission.modal.restarting": "Reiniciando Helper…",
  "cuaPermission.modal.unavailable":
    "Aún no se pudo verificar el estado de los permisos de Helper (puede que todavía se esté iniciando). Vuelve a comprobarlo antes de abrir Ajustes del Sistema.",
  "cuaPermission.osFloorDescription":
    "Actualiza macOS antes de usarlo. La configuración de permisos no se puede completar en versiones anteriores.",
  "cuaPermission.osFloorTitle":
    "Computer Use requiere macOS {minimum} o posterior (actualmente, aproximadamente macOS {current})",
  "cuaPermission.perm.accessibility": "Accesibilidad",
  "cuaPermission.perm.accessibility.purpose":
    "Leer/controlar elementos de la UI + simular entrada",
  "cuaPermission.perm.screenRecording": "Grabación de pantalla",
  "cuaPermission.perm.screenRecording.purpose": "Capturar la pantalla",
  "cuaPermission.probeVerifyingHint":
    "El permiso del sistema está presente. Verificando ahora el control real y la captura de pantalla.",
  "cuaPermission.ready": "Permisos listos",
  "cuaPermission.ready.sessionValidationHint":
    "Quin verificará las herramientas de Computer Use con la sesión exacta cuando se inicie tu primera sesión.",
  "cuaPermission.status.granted": "Concedido",
  "cuaPermission.status.missing": "No concedido",
  "cuaPermission.status.stale": "La autorización necesita verificarse",
  "cuaPermission.status.unknown": "Desconocido",
  "cuaPermission.status.verifying": "Concedido, verificando",
  "cuaPermission.tools.agentUpdateRequired":
    "El agente conectado es demasiado antiguo para una comprobación segura de disponibilidad. Actualízalo o reinícialo y vuelve a comprobarlo.",
  "cuaPermission.tools.preparing":
    "Los permisos del sistema y el control local están listos. Esperando a que esta sesión cargue las herramientas de Computer Use.",
  "cuaPermission.tools.untrustedRuntime":
    "Se encontraron herramientas de Computer Use, pero no proceden del plugin verificado de Quin. Revisa la instalación del plugin y vuelve a comprobarlo.",
  "debugInfo.copied": "Copiado",
  "debugInfo.provider": "Proveedor",
  "debugInfo.sessionId": "ID de sesión",
  "debugInfo.taskId": "ID de tarea",
  "debugInfo.traceId": "ID de traza",
  "desktopMenu.help.checkingForUpdates": "Buscando actualizaciones...",
  "desktopMenu.help.downloadingUpdateProgress":
    "Descargando actualización... {progress}",
  "desktopMenu.help.downloadingUpdateVersion":
    "Descargando actualización {version}...",
  "desktopMenu.help.restartToUpdate": "Reiniciar para actualizar ({version})",
  "desktopMenu.help.restartUpdateAction": "Reiniciar para actualizar",
  "desktopMenu.help.updateAvailableVersion":
    "Actualización disponible: {version}",
  "developerTools.loadError":
    "No se pudieron leer los datos de depuración. Reintentando; los registros anteriores pueden estar desactualizados.",
  "developerTools.network.attempt": "Intento",
  "developerTools.network.duration": "Duración",
  "developerTools.network.empty":
    "Aún no hay registros del estado de red del modelo",
  "developerTools.network.http": "HTTP",
  "developerTools.network.model": "Modelo",
  "developerTools.network.noHeaders": "No se registraron encabezados",
  "developerTools.network.provider": "Proveedor",
  "developerTools.network.requestHeaders": "Encabezados de solicitud ({count})",
  "developerTools.network.responseHeaders":
    "Encabezados de respuesta ({count})",
  "developerTools.network.retryDelay": "Retraso de reintento",
  "developerTools.network.status.completed": "Solicitud completada",
  "developerTools.network.status.failed": "La solicitud falló",
  "developerTools.network.status.retry": "Reintento programado",
  "developerTools.network.status.stalled": "Transmisión detenida",
  "developerTools.network.status.started": "Solicitud iniciada",
  "developerTools.networkSection": "Estado de la red",
  "developerTools.title": "Herramientas para desarrolladores",
  "developerTools.tokenSection": "Depuración de tokens",
  "diff.close": "Cerrar panel de diff",
  "diff.error.description":
    "Inténtalo de nuevo más tarde. Error actual: {message}",
  "diff.error.title": "No se pudieron cargar los datos del diff",
  "diff.loading.description":
    "Cargando los datos reales del diff desde el entorno al que pertenece este espacio de trabajo.",
  "diff.placeholder.badge": "Marcador de UI",
  "diff.placeholder.description":
    "En esta fase nos centramos primero en la estructura del panel Diff lateral derecho. Los servicios de Git reales y la ejecución de comandos se conectarán más adelante.",
  "diff.placeholder.toast":
    "Por ahora, el panel Diff sigue en modo de marcador de UI porque el servicio de Git aún no está completamente conectado.",
  "diff.preview.truncatedLines":
    "Vista previa del diff truncada: se omitieron {count} líneas para mantener la interfaz fluida.",
  "diff.title": "Diff",
  "diff.toggle": "Mostrar u ocultar panel de diff",
  "directoryBrowser.errorReadDir": "No se pudo leer el directorio: {error}",
  "directoryBrowser.errorSystem":
    "No se pudo obtener la información del sistema",
  "directoryBrowser.go": "Ir",
  "directoryBrowser.hideHidden": "Ocultar directorios ocultos",
  "directoryBrowser.noSubdirs": "No hay subdirectorios",
  "directoryBrowser.pathPlaceholder": "Introduce una ruta",
  "directoryBrowser.selectDir": "Abrir espacio de trabajo aquí",
  "directoryBrowser.showHidden": "Mostrar directorios ocultos",
  "directoryBrowser.title": "Elegir directorio",
  "docker.container": "Contenedor",
  "docker.containerPlaceholder":
    "Introduce el nombre o ID del contenedor, p. ej., my-container",
  "docker.description":
    "Conéctate a un contenedor local mediante docker exec y docker cp.",
  "docker.inputMode.manual": "Introducir un contenedor manualmente",
  "docker.inputMode.select": "Seleccionar un contenedor en ejecución",
  "docker.loading": "Detectando contenedores en ejecución...",
  "docker.manualContainerHint":
    "Si la lista de contenedores en ejecución está incompleta, introduce manualmente el nombre o ID de un contenedor para conectarte.",
  "docker.noContainers": "No hay contenedores en ejecución",
  "docker.selectContainer": "Elige un contenedor en ejecución",
  "docker.unavailable": "Docker no está disponible",
  "docker.validation.required": "El nombre o ID del contenedor es obligatorio",
  "extensions.activation.allow": "Activar",
  "extensions.activation.allowedToast": "Se activó «{plugin}»",
  "extensions.activation.decline": "Mantener inactivo",
  "extensions.activation.declinedToast":
    "El código de extensión de «{plugin}» no se ejecutará. Para activarlo, desactiva el plugin en Configuración y vuelve a activarlo.",
  "extensions.activation.description":
    "Código de extensión recién instalado, aún sin ejecutar",
  "extensions.activation.dialog.body":
    "Estas extensiones ya tienen permisos de sesión: {holders}.\n\n«{plugin}» se acaba de instalar desde la tienda de plugins. Incluye código de extensión que aún no se está ejecutando. Este código se ejecuta en el mismo proceso que las demás extensiones, sin aislamiento entre ellas. Si activas el plugin, su código también podrá usar estos permisos. Activa solo plugins en los que confíes.\n\nSi lo mantienes inactivo, sus habilidades y MCP seguirán funcionando.",
  "extensions.activation.dialog.bodyUnknown":
    "No se pudo comprobar qué permisos de sesión se han concedido.\n\n«{plugin}» se acaba de instalar desde la tienda de plugins. Incluye código de extensión que aún no se está ejecutando. Este código se ejecuta en el mismo proceso que las demás extensiones, sin aislamiento entre ellas. Si activas el plugin, su código podrá usar cualquier permiso concedido a cualquier extensión. Activa solo plugins en los que confíes.\n\nSi lo mantienes inactivo, sus habilidades y MCP seguirán funcionando.",
  "extensions.activation.dialog.title":
    "¿Activar el código de extensión de «{plugin}»?",
  "extensions.activation.failedToast": "No se pudo actualizar la extensión",
  "extensions.activation.needsConfirmation": "Requiere confirmación",
  "extensions.activation.review": "Revisar",
  "extensions.grants.dialog.body":
    "Todas las extensiones ejecutan su código en el mismo proceso, sin aislamiento entre ellas. Técnicamente, cualquier extensión activada puede usar los permisos que concedas aquí. Activa solo plugins de confianza.\n\nLectura: permite leer los títulos, el estado y las conversaciones completas de todas las sesiones, incluida la salida de las herramientas. Escritura: permite crear, bifurcar, interrumpir, renombrar, abrir, archivar y fijar cualquier sesión de este equipo, así como enviarle mensajes. Si la sesión de destino está en modo de acceso completo, un mensaje del plugin hará que el agente ejecute herramientas directamente.\n\nEn las sesiones del proyecto del plugin, este también puede aprobar o denegar llamadas a herramientas en tu nombre, responder a las preguntas del agente y cambiar el modo de permisos.\n\nLas acciones que inicia un plugin indican su origen y quedan registradas en el registro de auditoría.",
  "extensions.grants.dialog.fullAccessBody":
    "Acceso completo: el plugin puede poner las sesiones de su proyecto en modo de acceso completo. Así, el agente puede leer y escribir archivos, ejecutar comandos y usar la red sin pedirte permiso. Concede este permiso solo a plugins de confianza.",
  "extensions.grants.dialog.notificationsBody":
    "Notificaciones del sistema: el plugin puede mostrar notificaciones del sistema mientras la ventana está en segundo plano. El nombre del plugin aparece antes del título. Como máximo, puede mostrar 1 por minuto y 20 al día. Puedes desactivarlas en la página de detalles del plugin. Si las notificaciones del sistema están desactivadas en Configuración, no se mostrará ninguna.",
  "extensions.grants.dialog.titleNotifications":
    "¿Permitir que «{plugin}» envíe notificaciones del sistema?",
  "extensions.grants.dialog.titleRead":
    "¿Permitir que «{plugin}» lea sesiones?",
  "extensions.grants.dialog.titleWrite":
    "¿Permitir que «{plugin}» lea y modifique sesiones?",
  "extensions.grants.enable.body":
    "Estas extensiones ya tienen permisos de sesión: {holders}.\n\nTodas las extensiones ejecutan su código en el mismo proceso, sin aislamiento entre ellas. Cuando actives «{plugin}», su código también podrá usar estos permisos. Activa solo plugins de confianza.",
  "extensions.grants.enable.bodyUnknown":
    "No se pudieron comprobar los permisos de sesión concedidos.\n\nTodas las extensiones ejecutan su código en el mismo proceso, sin aislamiento entre ellas. Cuando actives «{plugin}», su código podrá usar cualquier permiso concedido a cualquier extensión. Activa solo plugins de confianza.",
  "extensions.grants.enable.confirm": "Activar",
  "extensions.grants.enable.title": "¿Activar «{plugin}»?",
  "extensions.grants.failedToast":
    "No se pudo actualizar el permiso de la extensión",
  "extensions.grants.grant": "Conceder permiso",
  "extensions.grants.grantedToast": "Se concedieron permisos a «{plugin}»",
  "extensions.grants.holder": "«{plugin}» ({tiers})",
  "extensions.grants.needsConsent": "Requiere permiso",
  "extensions.grants.revokedToast": "Se revocaron los permisos de «{plugin}»",
  "extensions.grants.tier.notifications": "Enviar notificaciones del sistema",
  "extensions.grants.tier.sessions.fullAccess":
    "Leer y modificar sesiones con acceso completo",
  "extensions.grants.tier.sessions.read": "Leer sesiones",
  "extensions.grants.tier.sessions.write": "Leer y modificar sesiones",
  "extensions.launcher.reload": "Volver a cargar",
  "extensions.launcher.stopped": "Extensiones detenidas",
  "extensions.launcher.stoppedDescription":
    "Se detuvieron los reinicios automáticos tras varios cierres inesperados o bloqueos.",
  "extensions.launcher.title": "Extensiones",
  "extensions.logs.autoScroll": "Desplazarse automáticamente al final",
  "extensions.logs.clear": "Limpiar la vista",
  "extensions.logs.copied": "Líneas de registro copiadas: {count}",
  "extensions.logs.copy": "Copiar registros",
  "extensions.logs.copyFailed": "No se pudo copiar: {error}",
  "extensions.logs.empty": "Aún no hay registros",
  "extensions.logs.launcherDescription":
    "Consulta en tiempo real los registros de las extensiones y del proceso que las ejecuta.",
  "extensions.logs.level.all": "Todos los niveles",
  "extensions.logs.level.error": "Solo errores",
  "extensions.logs.level.warn": "Advertencias y errores",
  "extensions.logs.levelFilter": "Filtrar por nivel",
  "extensions.logs.loading": "Cargando registros...",
  "extensions.logs.noMatch": "Ningún registro coincide con los filtros",
  "extensions.logs.source.all": "Todos los orígenes",
  "extensions.logs.source.host": "Proceso de extensiones",
  "extensions.logs.sourceFilter": "Filtrar por origen",
  "extensions.logs.title": "Registros de extensiones",
  "extensions.mention.denied":
    "Se denegó la llamada a la herramienta del plugin",
  "extensions.mention.failed": "No se pudieron cargar las sugerencias",
  "extensions.nav.badge.count": "{count} sin leer",
  "extensions.nav.badge.dot": "Nueva actividad",
  "extensions.nav.stopped": "Detenidas",
  "extensions.notifications.title": "{plugin}: {title}",
  "extensions.permissions.action.createSession": "Creó una sesión",
  "extensions.permissions.action.failed": "{action} (falló)",
  "extensions.permissions.action.forkSession": "Bifurcó una sesión",
  "extensions.permissions.action.grant": "Permisos concedidos: {tiers}",
  "extensions.permissions.action.interruptSession": "Interrumpió una sesión",
  "extensions.permissions.action.notificationsOff":
    "Desactivó las notificaciones del sistema",
  "extensions.permissions.action.notificationsOn":
    "Activó las notificaciones del sistema",
  "extensions.permissions.action.openSession": "Abrió una sesión",
  "extensions.permissions.action.other": "{capability}",
  "extensions.permissions.action.renameSession":
    "Cambió el nombre de una sesión",
  "extensions.permissions.action.resolveInteraction":
    "Respondió a una solicitud de aprobación o a una pregunta",
  "extensions.permissions.action.revoke": "Permisos revocados: {tiers}",
  "extensions.permissions.action.sendToSession": "Envió un mensaje",
  "extensions.permissions.action.setPermissionMode":
    "Cambió el modo de permisos",
  "extensions.permissions.action.setSessionArchived":
    "Cambió el estado de archivado de una sesión",
  "extensions.permissions.action.setSessionPinned":
    "Cambió el estado de fijación de una sesión",
  "extensions.permissions.note":
    "Técnicamente, cualquier extensión activada puede usar estos permisos.",
  "extensions.permissions.notifications": "Notificaciones del sistema",
  "extensions.permissions.notificationsNote":
    "Si las notificaciones del sistema están desactivadas en Configuración, no se mostrará ninguna aunque esta opción esté activada.",
  "extensions.permissions.recent": "Acciones recientes",
  "extensions.permissions.recentEmpty": "Aún no hay acciones",
  "extensions.permissions.recentLoading": "Cargando acciones...",
  "extensions.permissions.revoke": "Revocar",
  "extensions.permissions.status.granted": "Concedido",
  "extensions.permissions.status.inactive": "Concedido (plugin desactivado)",
  "extensions.permissions.title": "Permisos",
  "extensions.state.failed": "Falló la activación",
  "extensions.state.incompatible": "Versión incompatible",
  "extensions.state.invalid": "Manifiesto no válido",
  "extensions.state.reasonWithPath": "{path}: {reason}",
  "extensions.view.failed":
    "No se pudo cargar la vista de la extensión: {reason}",
  "extensions.view.hostNotRunning":
    "Las extensiones están detenidas. La vista volverá a abrirse cuando vuelvan a funcionar.",
  "extensions.view.loading": "Cargando la vista de la extensión...",
  "extensions.view.title": "Vista de la extensión",
  "extensions.view.unavailable":
    "La vista de esta extensión no está disponible en este momento.",
  "extensions.view.unsupported":
    "Este entorno no admite vistas de extensiones.",
  "externalImport.category.automations": "Tareas programadas",
  "externalImport.category.automationsFound":
    "Se encontraron {count} tareas programadas nuevas y {runs} registros de ejecución nuevos; las tareas importadas no se ejecutarán automáticamente.",
  "externalImport.category.capabilities": "Habilidades, conectores MCP y plugins",
  "externalImport.category.capabilitiesFound":
    "Se encontraron {skills} habilidades nuevas, {mcp} conectores MCP nuevos, {plugins} plugins nuevos y {commands} comandos nuevos.",
  "externalImport.category.done": "Se importaron {count} elementos esta vez.",
  "externalImport.category.empty": "No se encontraron datos nuevos.",
  "externalImport.category.found": "Se encontraron {count} registros de tareas nuevos.",
  "externalImport.category.memory": "Memoria",
  "externalImport.category.memoryFound": "Se encontraron {count} memorias importables.",
  "externalImport.category.memorySummaryOnly":
    "Se detectaron {count} memorias de sesión; guardan un resumen por sesión, no una conversación, así que no se importan.",
  "externalImport.category.noNew": "No se encontraron datos nuevos.",
  "externalImport.category.projects": "Proyectos",
  "externalImport.category.projectsFound":
    "Se encontraron {count} proyectos importables (solo se registran las entradas de espacio de trabajo; no se copian archivos).",
  "externalImport.category.scanFailed": "El análisis falló. Inténtalo de nuevo.",
  "externalImport.category.scanning": "Analizando…",
  "externalImport.category.sessions": "Historial de tareas",
  "externalImport.category.unsupported":
    "La importación de este tipo de datos no está admitida.",
  "externalImport.committing": "Importando…",
  "externalImport.description":
    "Importa el historial de sesiones de otras herramientas de programación; no hay sincronización automática y los datos de origen nunca se modifican.",
  "externalImport.detectedApps": "Apps detectadas",
  "externalImport.empty": "No se detectaron datos de apps importables.",
  "externalImport.import": "Importar datos",
  "externalImport.notDetected": "No detectada",
  "externalImport.reason.notSupported":
    "Este tipo de datos aún no es compatible con esta fuente.",
  "externalImport.reason.workspacePathUnavailable":
    "Esta fuente no tiene directorios de trabajo registrados, así que no se pueden importar proyectos.",
  "externalImport.redetect": "Volver a detectar",
  "externalImport.report.errors":
    "Algunos elementos no se pudieron importar; consulta los registros.",
  "externalImport.report.failed": "La importación falló. Inténtalo de nuevo.",
  "externalImport.report.importedItems": "Se importaron {count} elementos.",
  "externalImport.report.projectsCreated":
    "Se crearon {created} proyectos y se reutilizaron {reused}.",
  "externalImport.report.sessions": "Se importaron {count} sesiones.",
  "externalImport.report.sessionsFailed":
    "{count} sesiones no se pudieron importar (consulta los registros).",
  "externalImport.report.sessionsSkipped":
    "Se omitieron {count} sesiones (sin proyecto correspondiente, ya no existen en la app de origen o rechazadas al guardar; consulta los registros).",
  "externalImport.report.skippedItems": "Se omitieron {count} elementos.",
  "externalImport.selected": "{count} seleccionadas",
  "externalImport.sessions.allMatched":
    "{total} importables, todas vuelven a sus proyectos originales.",
  "externalImport.sessions.empty":
    "No hay historial de sesiones importable (sesiones vacías o solo con instrucciones del sistema).",
  "externalImport.sessions.noTarget":
    "No hay ningún proyecto local disponible, así que las sesiones sin coincidencia no se pueden importar.",
  "externalImport.sessions.scanFailed":
    "No se pudo analizar el historial de sesiones. Inténtalo de nuevo.",
  "externalImport.sessions.scanning": "Analizando el historial de sesiones…",
  "externalImport.sessions.summary":
    "{total} importables: {matched} vuelven a sus proyectos originales, {unmatched} necesitan un proyecto de destino.",
  "externalImport.sessions.targetLabel":
    "Importar las sesiones sin coincidencia en",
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
  "externalImport.title": "Importar desde apps",
  "feedback.actor.dev": "Desarrollador",
  "feedback.actor.productManager": "Responsable de producto",
  "feedback.actor.user": "Usuario",
  "feedback.background.collapse": "Contraer estado del envío de comentarios",
  "feedback.background.defaultDetail":
    "El envío de comentarios continúa y se detendrá si sales de la aplicación",
  "feedback.background.dismiss": "Ocultar estado del envío de comentarios",
  "feedback.background.expand": "Expandir estado del envío de comentarios",
  "feedback.background.open": "Abrir detalles del envío de comentarios",
  "feedback.background.openDetail": "Abrir detalles",
  "feedback.background.pauseLogs": "Pausar registros",
  "feedback.background.title": "Enviando comentarios",
  "feedback.center.backToSubmit": "Volver a enviar comentarios",
  "feedback.center.description":
    "Describe el problema y consulta su progreso después de enviarlo.",
  "feedback.center.submitTab": "Enviar",
  "feedback.center.submitTitle": "Enviar comentarios",
  "feedback.center.ticketsTab": "Mis comentarios",
  "feedback.center.ticketsTitle": "Mis comentarios",
  "feedback.center.title": "Comentarios",
  "feedback.detail.issueCopied": "ID de incidencia copiado",
  "feedback.detail.issueCopy": "Copiar ID de incidencia",
  "feedback.detail.issueCopyFailed": "No se pudo copiar el ID de incidencia",
  "feedback.detail.noActivity": "Aún no hay actividad",
  "feedback.detail.viewFullProcess": "Ver proceso completo",
  "feedback.detail.yourDescription": "Tu descripción",
  "feedback.duration.days": "{count} día(s)",
  "feedback.duration.hours": "{count} h",
  "feedback.duration.instant": "Inmediato",
  "feedback.duration.lessThanMinute": "Menos de 1 min",
  "feedback.duration.minutes": "{count} min",
  "feedback.featureRequest.contactLabel": "Contacto",
  "feedback.featureRequest.descriptionLabel": "Descripción de la solicitud",
  "feedback.featureRequest.descriptionPlaceholder":
    "Ejemplo: quiero guardar prompts frecuentes mientras se ejecuta una tarea y luego insertarlos con un clic.",
  "feedback.featureRequest.missingRequired":
    "Completa la descripción de la solicitud y la solución esperada",
  "feedback.featureRequest.reset": "Restablecer",
  "feedback.featureRequest.solutionLabel": "Solución esperada",
  "feedback.featureRequest.solutionPlaceholder":
    "Ejemplo: añadir un menú de prompts rápidos junto al editor con acciones para crear, editar e insertar.",
  "feedback.featureRequest.source":
    "Menú de ayuda del encabezado del espacio de trabajo / Solicitar una función",
  "feedback.featureRequest.submit": "Enviar solicitud",
  "feedback.featureRequest.submittedToast":
    "Solicitud enviada. La revisaremos con atención.",
  "feedback.featureRequest.title": "Solicitar una función",
  "feedback.module.agentTaskFailed": "Error en la tarea del agente",
  "feedback.module.crashInternalError": "Cierre inesperado / error interno",
  "feedback.module.docsUsage": "Documentación / consulta de uso",
  "feedback.module.modelCallError": "Error al llamar al modelo",
  "feedback.module.modelConfigApiKey":
    "Configuración del modelo / clave de API",
  "feedback.module.modelSlowQuota": "Respuesta lenta del modelo / cuota",
  "feedback.module.other": "Otro",
  "feedback.module.permissionConfigSave":
    "Permisos / guardado de configuración",
  "feedback.module.pluginMcp": "Plugin / MCP",
  "feedback.module.sshConnectionFailed": "Error de conexión SSH",
  "feedback.module.uiLayoutInteraction": "Diseño / interacción de la interfaz",
  "feedback.module.wslConnectionFailed": "Error de conexión WSL",
  "feedback.process.backToDetail": "Volver a los detalles",
  "feedback.process.currentLatest": "Último:",
  "feedback.process.title": "Proceso",
  "feedback.progress.assignee.dev": "Desarrollador",
  "feedback.progress.assignee.unassigned": "Sin asignar",
  "feedback.progress.currentHandler": "Responsable actual:",
  "feedback.progress.stage.closed": "Cerrado",
  "feedback.progress.stage.done": "Finalizado",
  "feedback.progress.stage.inProgress": "En curso",
  "feedback.progress.stage.reviewing": "En revisión",
  "feedback.progress.stage.submitted": "Enviado",
  "feedback.progress.title": "Progreso",
  "feedback.severity.P1-高.label": "No se puede usar",
  "feedback.severity.P2-中.label": "Afecta al uso",
  "feedback.severity.P3-低.label": "Problema menor/sugerencia",
  "feedback.status.accepted": "Aceptado",
  "feedback.status.closedByReply": "Cerrado tras respuesta",
  "feedback.status.completed": "Completado",
  "feedback.status.inDevelopment": "En desarrollo",
  "feedback.status.needInfo": "Se necesita más información",
  "feedback.status.pendingReview": "Enviado",
  "feedback.status.rejected": "Rechazado",
  "feedback.status.released": "Publicado",
  "feedback.status.resolved": "Resuelto",
  "feedback.statusHint.accepted":
    "Tus comentarios se han aceptado. Programaremos una corrección o mejora.",
  "feedback.statusHint.archived":
    "El equipo de producto respondió y cerró estos comentarios. Envía uno nuevo si el problema persiste.",
  "feedback.statusHint.closedByReply":
    "El equipo de producto respondió y cerró estos comentarios. Envía uno nuevo si el problema persiste.",
  "feedback.statusHint.inDevelopment":
    "Estamos trabajando en ello. Las novedades aparecerán más abajo.",
  "feedback.statusHint.needInfo":
    "Necesitamos un poco más de información. Consulta la respuesta del equipo más abajo.",
  "feedback.statusHint.pendingReview":
    "Lo hemos recibido y lo gestionaremos pronto.",
  "feedback.statusHint.rejected":
    "Por ahora no está previsto gestionar estos comentarios. Puedes consultar la explicación más abajo.",
  "feedback.statusHint.released":
    "La corrección o mejora correspondiente ya está disponible. Gracias por tus comentarios.",
  "feedback.statusHint.resolved":
    "El problema se ha corregido y está pendiente de publicación.",
  "feedback.submission.canceledDetail": "Envío de comentarios cancelado",
  "feedback.submission.canceledLabel": "Envío de comentarios cancelado",
  "feedback.submission.cancelingCreateDetail":
    "Solicitud de cancelación recibida. Deteniendo la creación del ticket.",
  "feedback.submission.cancelingCreateLabel": "Cancelando el envío",
  "feedback.submission.connectingDetail":
    "Las capturas de pantalla y los registros se seguirán subiendo después de crear el ticket",
  "feedback.submission.connectingLabel":
    "Conectando con el servicio de comentarios",
  "feedback.submission.exportingLogDetail":
    "Puede tardar unos segundos según el tamaño de los registros locales",
  "feedback.submission.exportingLogLabel": "Exportando registros completos",
  "feedback.submission.failedLabel": "Error al enviar los comentarios",
  "feedback.submission.logUploadPausedDetail":
    "Los registros son necesarios para la investigación. Continúa la subida.",
  "feedback.submission.logUploadPausedLabel": "Subida de registros en pausa",
  "feedback.submission.logUploadSuccessLabel": "Subida de registros completada",
  "feedback.submission.networkErrorDetail":
    "No se pudo conectar con el servicio de comentarios. Revisa la red, la VPN o la configuración del proxy e inténtalo de nuevo.",
  "feedback.submission.pausingLogDetail":
    "Solicitud de cancelación recibida. Espera un momento.",
  "feedback.submission.pausingLogLabel": "Pausando la subida de registros",
  "feedback.submission.postCreateNetworkErrorDetail":
    "Los comentarios se crearon, pero no se pudieron subir los materiales adicionales. Abre los comentarios existentes para añadir los archivos que faltan; no los vuelvas a enviar.",
  "feedback.submission.preparingUploadDetail": "Preparando la subida",
  "feedback.submission.submittedDetail": "Los revisaremos pronto.",
  "feedback.submission.submittedLabel": "Comentarios enviados",
  "feedback.submission.submittedToast":
    "Comentarios enviados. Los revisaremos pronto.",
  "feedback.submission.uploadingLogLabel": "Subiendo registros completos",
  "feedback.submission.uploadingScreenshotLabel":
    "Subiendo captura de pantalla",
  "feedback.submit.addScreenshot": "Añadir captura de pantalla",
  "feedback.submit.bug.descriptionLabel": "Detalles",
  "feedback.submit.bug.descriptionPlaceholder":
    "Describe el problema: dónde hiciste clic, qué pasó, qué esperabas y si hubo algún error. Conservamos tu descripción original y la analizamos tras el envío.",
  "feedback.submit.bug.helper.1": "Ubicación",
  "feedback.submit.bug.helper.2": "Pasos para reproducir",
  "feedback.submit.bug.helper.3": "Resultado esperado",
  "feedback.submit.bug.helper.4": "Resultado real / error",
  "feedback.submit.bug.missingDescription": "Describe el problema",
  "feedback.submit.bug.missingTitle": "Introduce un título",
  "feedback.submit.bug.screenshotHint":
    "Pega una captura de pantalla o añade una captura local como archivo adjunto.",
  "feedback.submit.bug.sectionTitle": "¿Qué ha pasado?",
  "feedback.submit.bug.supplementalDescription": "",
  "feedback.submit.bug.titleLabel": "Título",
  "feedback.submit.bug.titlePlaceholder": "Ejemplo: Falla la conexión SSH",
  "feedback.submit.contact.hint":
    "Opcional, para hacer seguimiento. También puedes introducir otra cuenta social.",
  "feedback.submit.contact.label": "Contacto",
  "feedback.submit.contact.placeholder": "example@domain.com / cuenta social",
  "feedback.submit.continueUpload": "Continuar la subida",
  "feedback.submit.feature.descriptionLabel": "Sugerencia",
  "feedback.submit.feature.descriptionPlaceholder":
    "Describe qué quieres que se añada o mejore: el escenario, qué resulta incómodo ahora, el comportamiento ideal y qué te ahorraría.",
  "feedback.submit.feature.helper.1": "Escenario",
  "feedback.submit.feature.helper.2": "Inconveniente actual",
  "feedback.submit.feature.helper.3": "Función / interacción esperada",
  "feedback.submit.feature.helper.4": "Valor",
  "feedback.submit.feature.missingDescription": "Describe la sugerencia",
  "feedback.submit.feature.missingTitle":
    "Introduce un título para la sugerencia",
  "feedback.submit.feature.screenshotHint":
    "Puedes adjuntar una captura de referencia, un boceto o la pantalla actual que resulta incómoda.",
  "feedback.submit.feature.sectionTitle": "¿Qué sugieres?",
  "feedback.submit.feature.supplementalDescription":
    "Elige un módulo para que podamos evaluar la prioridad y el impacto.",
  "feedback.submit.feature.titleLabel": "Título de la sugerencia",
  "feedback.submit.feature.titlePlaceholder":
    "Ejemplo: Permitir exportar informes de tareas con un clic",
  "feedback.submit.missingDescription": "Describe primero el problema",
  "feedback.submit.model.label": "Modelo actual",
  "feedback.submit.model.unavailable": "No se detectó ningún modelo",
  "feedback.submit.module.label": "Módulo",
  "feedback.submit.notReported": "Sin reportar",
  "feedback.submit.performance.descriptionLabel": "Dónde va lento",
  "feedback.submit.performance.descriptionPlaceholder":
    "Describe qué operación es lenta, cuánto tarda, si ocurre siempre y el volumen aproximado de datos o el tamaño de la tarea.",
  "feedback.submit.performance.helper.1": "Operación",
  "feedback.submit.performance.helper.2": "Retraso percibido",
  "feedback.submit.performance.helper.3": "Reproducción estable",
  "feedback.submit.performance.helper.4":
    "Escala de la tarea / volumen de datos",
  "feedback.submit.performance.missingDescription":
    "Describe qué funciona lento",
  "feedback.submit.performance.missingTitle":
    "Introduce un título para el problema de rendimiento",
  "feedback.submit.performance.screenshotHint":
    "Puedes adjuntar capturas de pantalla de carga, bloqueos o uso de recursos.",
  "feedback.submit.performance.sectionTitle": "¿Qué va lento?",
  "feedback.submit.performance.supplementalDescription":
    "Los informes de rendimiento adjuntan registros de forma predeterminada. El módulo y el modelo ayudan a localizar la ruta lenta.",
  "feedback.submit.performance.titleLabel":
    "Título del problema de rendimiento",
  "feedback.submit.performance.titlePlaceholder":
    "Ejemplo: La lista de tareas tarda en abrirse",
  "feedback.submit.processing": "Procesando",
  "feedback.submit.removeScreenshot": "Quitar",
  "feedback.submit.screenshotLimit":
    "Puedes añadir hasta {count} capturas de pantalla",
  "feedback.submit.severity.label": "Impacto",
  "feedback.submit.simple.contactTitle": "Contacto",
  "feedback.submit.simple.descriptionLabel": "Descripción",
  "feedback.submit.simple.descriptionPlaceholder":
    "Describe el problema, dónde ocurrió, qué esperabas o qué quieres que se mejore.",
  "feedback.submit.simple.descriptionTitle": "Descripción del problema",
  "feedback.submit.simple.footerHint":
    "Consulta el progreso más tarde en Mis comentarios.",
  "feedback.submit.simple.logsHint":
    "Activado de forma predeterminada; puedes desactivarlo. Sube los registros de diagnóstico de hoy, una proyección segura de la configuración de la CLI y las trayectorias de llamadas al modelo de hoy; no incluye bases de datos. La anonimización automática puede no eliminar toda la información empresarial. Elige con cuidado.",
  "feedback.submit.simple.logsLabel": "Subir registros de diagnóstico",
  "feedback.submit.simple.logsTitle": "Registros",
  "feedback.submit.simple.screenshotHint":
    "Pega o arrastra imágenes aquí, o elige archivos.",
  "feedback.submit.simple.screenshotPrivacyHint":
    "Revisa las imágenes por si contienen información privada antes de subirlas.",
  "feedback.submit.simple.screenshotTitle": "Capturas de pantalla",
  "feedback.submit.submit": "Enviar comentarios",
  "feedback.submit.submitting": "Enviando",
  "feedback.submit.supplemental.title": "Información adicional",
  "feedback.submit.template.bug.actual": "Resultado real / error:",
  "feedback.submit.template.bug.expected": "Resultado esperado:",
  "feedback.submit.template.bug.problem": "Problema:",
  "feedback.submit.template.bug.steps": "Pasos:",
  "feedback.submit.template.feature.currentPain": "Inconveniente actual:",
  "feedback.submit.template.feature.expected":
    "Capacidad / interacción esperada:",
  "feedback.submit.template.feature.scenario": "Escenario:",
  "feedback.submit.template.occurredAt": "Hora: {timestamp}",
  "feedback.submit.template.occurredAtPrefix": "Hora:",
  "feedback.submit.template.performance.action": "Operación:",
  "feedback.submit.template.performance.delay": "Retraso percibido:",
  "feedback.submit.template.performance.reproducible": "Reproducción estable:",
  "feedback.submit.template.proposedAt": "Propuesto el: {timestamp}",
  "feedback.submit.template.proposedAtPrefix": "Propuesto el:",
  "feedback.submit.template.section.copyErrorHeading":
    "Información del error de Quin",
  "feedback.submit.template.section.errorDetail": "Detalles del error",
  "feedback.submit.template.section.errorHeading":
    "Encontré un error durante el uso. Ayúdame a investigarlo.",
  "feedback.submit.template.section.errorSummary": "Resumen del error",
  "feedback.submit.template.section.errorSummaryLine":
    "Resumen del error: {message}",
  "feedback.submit.template.section.errorTraceId": "TraceID: {traceId}",
  "feedback.submit.template.section.expectedResult": "Resultado esperado",
  "feedback.submit.template.section.featureSource": "Origen",
  "feedback.submit.template.section.notProvided": "No proporcionado",
  "feedback.submit.template.section.problem": "Problema",
  "feedback.submit.template.section.remoteConnectFailed":
    "Error en la conexión remota",
  "feedback.submit.template.section.remoteEnvironment":
    "Entorno al que me estaba conectando",
  "feedback.submit.template.section.remoteHeading":
    "Se produjo un error durante la conexión remota. Ayúdame a investigarlo.",
  "feedback.submit.template.section.remoteLog":
    "Registros de conexión (últimos 30)",
  "feedback.submit.template.section.remoteLogEmpty":
    "No se capturaron registros de conexión",
  "feedback.submit.template.section.supplement": "Describe:",
  "feedback.submit.template.section.taskFeedbackTitle":
    "Comentarios sobre la tarea: {title}",
  "feedback.submit.template.section.taskHeading":
    "Encontré un problema con esta tarea. Ayúdame a investigarlo.",
  "feedback.submit.template.section.taskId": "ID de la tarea: {id}",
  "feedback.submit.template.section.taskInfo": "Información de la tarea",
  "feedback.submit.template.section.taskLogPath":
    "Registro de la tarea: {path}",
  "feedback.submit.template.section.taskSessionPath":
    "Sesión de la tarea: {path}",
  "feedback.submit.template.section.taskTitle": "Título de la tarea: {title}",
  "feedback.submit.template.section.taskWorkspace":
    "Espacio de trabajo: {path}",
  "feedback.submit.template.section.whatDoing": "Lo que estaba haciendo",
  "feedback.submit.template.usage.blockedStep": "Paso bloqueado:",
  "feedback.submit.template.usage.help": "Ayuda necesaria:",
  "feedback.submit.template.usage.task": "Tarea actual:",
  "feedback.submit.template.usage.tried": "Lo que has intentado:",
  "feedback.submit.type.hint":
    "Al cambiarlo se actualiza la guía de descripción de abajo",
  "feedback.submit.type.label": "Tipo de comentario",
  "feedback.submit.usage.descriptionLabel": "Paso bloqueado",
  "feedback.submit.usage.descriptionPlaceholder":
    "Describe qué intentas hacer, dónde te atascaste, qué mensaje viste y cómo quieres que te expliquemos o guiemos.",
  "feedback.submit.usage.helper.1": "Tarea actual",
  "feedback.submit.usage.helper.2": "Paso bloqueado",
  "feedback.submit.usage.helper.3": "Qué has probado",
  "feedback.submit.usage.helper.4": "Ayuda necesaria",
  "feedback.submit.usage.missingDescription": "Describe dónde te has atascado",
  "feedback.submit.usage.missingTitle": "Introduce un título para la pregunta",
  "feedback.submit.usage.screenshotHint":
    "Puedes pegar una captura de la pantalla donde te atascaste.",
  "feedback.submit.usage.sectionTitle": "¿Dónde te has atascado?",
  "feedback.submit.usage.supplementalDescription":
    "El módulo y el modelo nos ayudan a localizar problemas de documentación, guía o configuración predeterminada.",
  "feedback.submit.usage.titleLabel": "Título de la pregunta",
  "feedback.submit.usage.titlePlaceholder":
    "Ejemplo: No sé cómo configurar una conexión remota",
  "feedback.supplement.addAttachment": "Añadir archivo adjunto",
  "feedback.supplement.attachment": "Archivo adjunto",
  "feedback.supplement.attachmentHint":
    "Admite capturas pegadas o archivos locales. Cada archivo adjunto debe ocupar menos de 100 MB.",
  "feedback.supplement.attachmentLimit":
    "Puedes añadir hasta {count} archivos adjuntos",
  "feedback.supplement.attachmentTooLarge":
    "{name} supera los 100 MB y aún no se puede subir.",
  "feedback.supplement.continueDescription":
    "Puedes añadir pasos para reproducir, notas sobre capturas, fragmentos de registros o nuevas pistas mientras consultas el proceso.",
  "feedback.supplement.continueTitle": "Añadir más información",
  "feedback.supplement.description":
    "Añade aquí pasos para reproducir, notas sobre capturas, fragmentos de registros u otras pistas.",
  "feedback.supplement.placeholder":
    "Añade más detalles, pega una captura de pantalla o añade un archivo local...",
  "feedback.supplement.removeAttachment": "Quitar {name}",
  "feedback.supplement.send": "Enviar información",
  "feedback.supplement.sending": "Enviando",
  "feedback.supplement.title": "Información adicional",
  "feedback.supplement.uploadedAttachments": "Archivos adjuntos: {names}",
  "feedback.tickets.backToList": "Volver a la lista",
  "feedback.tickets.column.description": "Descripción del problema",
  "feedback.tickets.column.id": "ID",
  "feedback.tickets.column.status": "Estado",
  "feedback.tickets.empty.action": "Enviar comentarios",
  "feedback.tickets.empty.description":
    "Envíanos una nota siempre que encuentres un problema. Aquí verás el progreso.",
  "feedback.tickets.empty.title": "Aún no hay comentarios",
  "feedback.tickets.group.earlier": "Anteriores",
  "feedback.tickets.group.last24h": "Últimas 24 horas",
  "feedback.tickets.group.last7d": "Últimos 7 días",
  "feedback.tickets.issuePrefix": "Incidencia #",
  "feedback.tickets.newFeedback": "Nuevos comentarios",
  "feedback.tickets.placeholder.description":
    "Las respuestas de nuestro equipo aparecerán aquí. También puedes añadir pasos para reproducir, capturas de pantalla o registros en los detalles.",
  "feedback.tickets.placeholder.title":
    "Selecciona un comentario para ver los detalles",
  "feedback.time.daysAgo": "hace {count} día(s)",
  "feedback.time.hoursAgo": "hace {count} h",
  "feedback.time.justNow": "justo ahora",
  "feedback.time.minutesAgo": "hace {count} min",
  "feedback.time.submittedAt": "Enviado {time}",
  "feedback.timeline.assignedToDev": "Asignado a desarrollo",
  "feedback.timeline.duration": "Tardó {time}",
  "feedback.timeline.empty":
    "Aún no hay actividad. Te avisaremos aquí cuando haya progreso.",
  "feedback.timeline.event.agentSubmitted":
    "{name} envió comentarios mediante el agente",
  "feedback.timeline.event.conclusion": "Conclusión añadida",
  "feedback.timeline.event.fullLogUploaded":
    "Registros completos subidos; comentarios enviados",
  "feedback.timeline.event.markedStatus": "Marcado como {status}: {message}",
  "feedback.timeline.event.progressUpdated": "Progreso actualizado",
  "feedback.timeline.event.progressUpdatedWithMessage":
    "Progreso actualizado: {message}",
  "feedback.timeline.event.progressUpdatedWithStatus":
    "Progreso actualizado (estado a {status}): {message}",
  "feedback.timeline.event.statusChanged": "Estado cambiado a {status}",
  "feedback.timeline.event.submitted": "Comentarios enviados",
  "feedback.timeline.latestUpdate": "Actualizado {time}",
  "feedback.timeline.officialReply": "Respuesta del equipo",
  "feedback.timeline.stepCount": "{count} paso(s)",
  "feedback.timeline.syncWhenUpdated": "Las novedades se sincronizarán aquí",
  "feedback.timeline.yourSupplement": "Añadiste información",
  "feedback.title.fallback": "Comentarios del usuario",
  "feedback.type.bug.description":
    "Errores, cierres inesperados o comportamiento inesperado",
  "feedback.type.bug.label": "Error",
  "feedback.type.feature.description":
    "Nuevas funciones o mejoras de experiencia",
  "feedback.type.feature.label": "Sugerencia",
  "feedback.type.performance.description":
    "Retrasos, respuesta lenta o problemas de recursos",
  "feedback.type.performance.label": "Rendimiento lento",
  "feedback.type.usage.description": "Pasos o configuración poco claros",
  "feedback.type.usage.label": "Ayuda de uso",
  "fileActions.copyAbsolutePath": "Copiar ruta absoluta",
  "fileActions.copyRelativePath": "Copiar ruta relativa",
  "fileActions.defaultApp": "Predeterminada",
  "fileActions.downloadStarted": "Descarga iniciada",
  "fileActions.moreOpenWith": "Más aplicaciones",
  "fileActions.openInApplication": "Abrir en {application}",
  "fileActions.saveAs": "Guardar como…",
  "fileActions.saveAsFailed":
    "No se pudo guardar este archivo. Comprueba la conexión con el origen e inténtalo de nuevo.",
  "fileActions.saveAsTooLarge":
    "Aquí no se pueden guardar archivos de más de 50 MiB.",
  "fileActions.saveAsUnavailable": "No es posible guardar archivos aquí",
  "fileActions.saved": "Guardado",
  "fileActions.scrollMoreApps": "Desplázate para ver más aplicaciones",
  "fileManager.empty": "Selecciona un archivo en la navegación",
  "fileManager.title": "Archivos",
  "fileTree.error": "Error al cargar",
  "fileTree.loading": "Cargando...",
  "forceUpdate.action.check": "Buscar y descargar actualización",
  "forceUpdate.action.reload": "Recargar página",
  "forceUpdate.action.restart": "Reiniciar para instalar la actualización",
  "forceUpdate.currentVersion": "Versión actual",
  "forceUpdate.description":
    "Tu versión actual v{currentVersion} es inferior a la versión mínima compatible v{minimalVersion}. Actualiza antes de seguir usando este cliente.",
  "forceUpdate.minimalVersion": "Versión mínima",
  "forceUpdate.title": "Actualiza Quin para continuar",
  "forms.labels.color": "Color",
  "forms.labels.description": "Descripción",
  "forms.labels.name": "Nombre",
  "forms.labels.systemPrompt": "Prompt del sistema",
  "forms.placeholders.agentDescription":
    "Introduce la descripción del subagente",
  "forms.placeholders.agentName": "Introduce el nombre del subagente",
  "forms.placeholders.agentSystemPrompt": "Introduce el prompt del sistema",
  "forms.validation.agentDescriptionHint":
    "Describe brevemente el propósito del subagente",
  "forms.validation.agentNameHint":
    "Solo letras latinas sin tildes, números y guiones (-), de 3 a 50 caracteres",
  "forms.validation.agentSystemPromptHint":
    "Define el comportamiento y las capacidades del subagente",
  "forms.validation.descriptionRequired": "La descripción es obligatoria",
  "forms.validation.fileExists": "El archivo {fileName} ya existe",
  "forms.validation.nameMaxLength":
    "El nombre no puede superar los {max} caracteres",
  "forms.validation.nameMinLength":
    "El nombre debe tener al menos {min} caracteres",
  "forms.validation.namePattern":
    "El nombre solo puede contener letras, números y guiones",
  "forms.validation.nameRequired": "El nombre es obligatorio",
  "forms.validation.systemPromptRequired":
    "El prompt del sistema es obligatorio",
  "genUi.cancel": "Cancelar",
  "genUi.collapse": "Contraer",
  "genUi.confirm": "La vista interactiva quiere enviar un mensaje",
  "genUi.copyImage": "Copiar imagen",
  "genUi.desktopOnly":
    "Abre esta vista interactiva en la aplicación de escritorio",
  "genUi.expand": "Ampliar",
  "genUi.expanded": "Mostrando en vista ampliada",
  "genUi.failed": "No se pudo cargar la vista interactiva",
  "genUi.from": "De la vista interactiva {name}",
  "genUi.incomplete":
    "Esta respuesta no se completó. No se cargó la vista interactiva.",
  "genUi.invalid": "Referencia de vista interactiva no válida",
  "genUi.loading": "Cargando…",
  "genUi.offline":
    "El espacio de trabajo está sin conexión. Vuelve a conectarte e inténtalo de nuevo",
  "genUi.original": "Previsualizar original",
  "genUi.reset": "Restablecer",
  "genUi.retry": "Reintentar",
  "genUi.send": "Enviar",
  "genUi.submit": "Enviar cambios de diseño",
  "genUi.title": "Vista interactiva",
  "genUi.tweak": "Ajustar diseño",
  "genUi.waiting":
    "La vista interactiva aparecerá cuando termine la generación",
  "workspace.context.commitPush": "Confirmar y enviar",
  "git.help.open": "Mostrar detalles",
  "git.branchComparison.truncated":
    "Demasiados archivos modificados. Solo se muestran {shown} archivos.",
  "git.branchComparison.truncatedHelp.title":
    "Por qué solo se muestran algunos archivos",
  "git.branchComparison.truncatedHelp.body":
    "La rama actual y su upstream difieren en demasiados archivos. Para mantener el panel ágil, la salida de Git no se lee después de {limit}, así que no se muestran los demás archivos.",
  "git.branchComparison.truncatedHelp.hint":
    "Si la rama upstream es incorrecta, cambia la rama de seguimiento y actualiza. También puedes ejecutar git diff --stat en una terminal para ver todos los cambios.",
  "git.branchComparison.help.shownLabel": "Mostrados",
  "git.branchComparison.help.shownOfTotal": "{shown} / {total} archivos",
  "git.branchComparison.help.shownOnly": "{shown} archivos",
  "git.branchComparison.help.compareLabel": "Comparado con",
  "git.branchComparison.noCommonHistory.title":
    "No se puede comparar con la rama upstream",
  "git.branchComparison.noCommonHistory.description":
    "La rama actual no tiene historial común de commits con {upstream}.",
  "git.branchComparison.noCommonHistory.helpTitle":
    "Por qué no es posible la comparación",
  "git.branchComparison.noCommonHistory.reasonWrongUpstream":
    "La rama sigue un upstream incorrecto",
  "git.branchComparison.noCommonHistory.reasonForcePush":
    "Se hizo force-push al upstream con otra historia",
  "git.branchComparison.noCommonHistory.reasonShallow":
    "Un clon superficial (--depth) no tiene el commit común",
  "git.branchComparison.noCommonHistory.helpHint":
    "Cambia la rama de seguimiento y actualiza. Los cambios sin preparar y preparados no se ven afectados.",
  "git.action.commit": "Confirmar",
  "git.action.discard": "Descartar",
  "git.action.hideTree": "Ocultar árbol de archivos",
  "git.action.refresh": "Actualizar",
  "git.action.showTree": "Mostrar árbol de archivos",
  "git.action.stage": "Preparar",
  "git.action.unstage": "Quitar de preparados",
  "git.actionMenu.commitDialog.action.commit": "Confirmar",
  "git.actionMenu.commitDialog.action.commitAndPush": "Confirmar y enviar",
  "git.actionMenu.commitDialog.changesLabel": "Cambios",
  "git.actionMenu.commitDialog.changesValue": "{count} archivos",
  "git.actionMenu.commitDialog.confirm": "Confirmar",
  "git.actionMenu.commitDialog.currentBranchLabel": "Rama actual",
  "git.actionMenu.commitDialog.description":
    "Guarda los cambios no confirmados del espacio de trabajo actual como una confirmación.",
  "git.actionMenu.commitDialog.error.generateFailed":
    "No se pudo generar el mensaje de confirmación. Inténtalo de nuevo o escríbelo manualmente.",
  "git.actionMenu.commitDialog.error.messageRequired":
    "Introduce o genera un mensaje de confirmación antes de confirmar.",
  "git.actionMenu.commitDialog.error.noChanges":
    "No hay cambios disponibles para confirmar.",
  "git.actionMenu.commitDialog.error.pushAfterCommitFailed":
    "Se confirmó, pero el envío falló: {error}",
  "git.actionMenu.commitDialog.error.requestFailed":
    "Error al confirmar: {error}",
  "git.actionMenu.commitDialog.generate": "Generar mensaje",
  "git.actionMenu.commitDialog.identityMissing":
    "Aún no hay una identidad de confirmación de Git disponible. Configura primero user.name y user.email.",
  "git.actionMenu.commitDialog.includeUnstaged":
    "Incluir cambios no preparados",
  "git.actionMenu.commitDialog.messageHelper":
    "Generar rellena el mensaje antes de que confirmes.",
  "git.actionMenu.commitDialog.messageLabel": "Mensaje de confirmación",
  "git.actionMenu.commitDialog.messagePlaceholder":
    "Mensaje de confirmación (déjalo vacío para generarlo)",
  "git.actionMenu.commitDialog.regenerate": "Regenerar",
  "git.actionMenu.commitDialog.title": "Confirmar cambios",
  "git.actionMenu.commitDialog.toast.commitAndPushSuccess":
    "Se confirmaron y enviaron los cambios actuales",
  "git.actionMenu.commitDialog.toast.success":
    "Se confirmaron los cambios actuales",
  "git.actionMenu.push": "Enviar",
  "git.actionMenu.pushDialog.aheadBehindLabel": "Estado de sincronización",
  "git.actionMenu.pushDialog.aheadBehindValue":
    "Por delante {ahead} / Por detrás {behind}",
  "git.actionMenu.pushDialog.confirm": "Enviar",
  "git.actionMenu.pushDialog.currentBranchLabel": "Rama",
  "git.actionMenu.pushDialog.description.tracked":
    "Envía las confirmaciones más recientes de la rama actual a la rama remota.",
  "git.actionMenu.pushDialog.description.untracked":
    "El primer envío publicará la rama actual en el remoto y establecerá su rama upstream.",
  "git.actionMenu.pushDialog.error.copy": "Copiar error",
  "git.actionMenu.pushDialog.error.copy.copied": "Copiado",
  "git.actionMenu.pushDialog.error.copyFailed":
    "No se pudieron copiar los detalles del error: {error}",
  "git.actionMenu.pushDialog.error.detailsLabel": "Detalles del error",
  "git.actionMenu.pushDialog.error.requestFailed": "Error al enviar: {error}",
  "git.actionMenu.pushDialog.error.summary":
    "Error al enviar. Revisa los detalles del error a continuación.",
  "git.actionMenu.pushDialog.pushLabel": "Siguiente paso",
  "git.actionMenu.pushDialog.pushValue": "Enviar",
  "git.actionMenu.pushDialog.title": "Enviar cambios",
  "git.actionMenu.pushDialog.toast.success": "Enviado a {target}",
  "git.actionMenu.pushDialog.upToDate":
    "No hay confirmaciones para enviar en la rama actual.",
  "git.actionMenu.pushDialog.upstreamLabel": "Rama remota",
  "git.actionMenu.pushDialog.upstreamPending":
    "El primer envío creará automáticamente la rama upstream para la rama actual.",
  "git.actionMenu.trigger": "Confirmar o enviar",
  "git.actionMenu.trigger.ariaLabel": "Confirmar o enviar",
  "git.branchSwitcher.blockedDialog.description.tracked":
    "Al cambiar de rama se sobrescribirían tus cambios en los siguientes archivos:",
  "git.branchSwitcher.blockedDialog.description.untracked":
    "Al cambiar de rama se sobrescribirían los siguientes archivos sin seguimiento:",
  "git.branchSwitcher.blockedDialog.filesLabel": "Archivos afectados",
  "git.branchSwitcher.blockedDialog.helper":
    "Confirma primero los cambios actuales y luego continúa cambiando de rama.",
  "git.branchSwitcher.blockedDialog.submitAction":
    "Confirmar y cambiar de rama...",
  "git.branchSwitcher.blockedDialog.title":
    "Confirma los cambios para cambiar de rama",
  "git.branchSwitcher.commitDialog.changesLabel": "Cambios",
  "git.branchSwitcher.commitDialog.changesValue": "{count} archivos",
  "git.branchSwitcher.commitDialog.confirm": "Confirmar y cambiar de rama",
  "git.branchSwitcher.commitDialog.currentBranchLabel": "Rama actual",
  "git.branchSwitcher.commitDialog.description":
    "Cuando termine la confirmación, se continuará automáticamente con el cambio a {branchName}.",
  "git.branchSwitcher.commitDialog.error.requestFailed":
    "Error al confirmar: {error}",
  "git.branchSwitcher.commitDialog.identityMissing":
    "Aún no hay una identidad de confirmación de Git disponible. Configura primero user.name y user.email.",
  "git.branchSwitcher.commitDialog.messageHelper":
    "De forma predeterminada, se confirmarán todos los cambios sin confirmar del espacio de trabajo actual.",
  "git.branchSwitcher.commitDialog.messageLabel": "Mensaje de confirmación",
  "git.branchSwitcher.commitDialog.messagePlaceholder":
    "Déjalo vacío para generar un mensaje de confirmación automáticamente",
  "git.branchSwitcher.commitDialog.targetBranchLabel": "Rama de destino",
  "git.branchSwitcher.commitDialog.title": "Confirmar cambios",
  "git.branchSwitcher.createAction": "Crear y cambiar a una nueva rama...",
  "git.branchSwitcher.createDialog.confirm": "Crear y cambiar",
  "git.branchSwitcher.createDialog.description":
    "Crea una nueva rama local a partir del HEAD actual y cambia a ella inmediatamente después de crearla.",
  "git.branchSwitcher.createDialog.helper":
    "Solo se admite crear y cambiar a partir del HEAD actual.",
  "git.branchSwitcher.createDialog.nameLabel": "Nombre de la rama",
  "git.branchSwitcher.createDialog.placeholder":
    "Por ejemplo, feature/git-branch-switcher",
  "git.branchSwitcher.createDialog.title": "Crear y cambiar a una nueva rama",
  "git.branchSwitcher.currentDirty": "Cambios sin confirmar: {count} archivos",
  "git.branchSwitcher.empty": "No hay ramas coincidentes",
  "git.branchSwitcher.error.branchAlreadyExists":
    "Esa rama ya existe. Elige otro nombre.",
  "git.branchSwitcher.error.branchInOtherWorktree":
    "Esa rama ya está activa en otro worktree.",
  "git.branchSwitcher.error.conflictsPresent":
    "El repositorio aún tiene conflictos sin resolver. Resuélvelos antes de cambiar de rama.",
  "git.branchSwitcher.error.invalidBranchName":
    "El nombre de la rama no es válido. Introduce otro nombre.",
  "git.branchSwitcher.error.moreFiles": " y {count} archivos más",
  "git.branchSwitcher.error.operationInProgress":
    "Otra operación de Git sigue en curso. Termínala antes de cambiar de rama.",
  "git.branchSwitcher.error.requestFailed":
    "Error en la operación de rama: {error}",
  "git.branchSwitcher.error.targetBranchNotFound":
    "La rama de destino aún no existe localmente.",
  "git.branchSwitcher.error.trackedOverwrite":
    "Cambio bloqueado porque se sobrescribirían archivos con seguimiento: {paths}{extraPaths}.",
  "git.branchSwitcher.error.unknown":
    "No se pudo cambiar de rama. Inténtalo de nuevo.",
  "git.branchSwitcher.error.untrackedOverwrite":
    "Cambio bloqueado porque se sobrescribirían archivos sin seguimiento: {paths}{extraPaths}.",
  "git.branchSwitcher.label": "Rama",
  "git.branchSwitcher.searchPlaceholder": "Buscar ramas",
  "git.branchSwitcher.section.branches": "Ramas",
  "git.branchSwitcher.toast.createSuccess":
    "Se creó la rama {branchName} y se cambió a ella",
  "git.branchSwitcher.toast.switchSuccess": "Se cambió a la rama {branchName}",
  "git.branchSwitcher.trigger.ariaLabel": "Cambiar rama de Git",
  "git.changeContext.revealInFileManager": "Abrir en el gestor de archivos",
  "git.changeContext.revealInFileTree": "Mostrar en el árbol de archivos",
  "git.close": "Cerrar panel de Git",
  "git.commit.enterMessage": "Introduce un mensaje de confirmación.",
  "git.commit.identityMissing":
    "La carga real de user.name / user.email aún no está conectada, por lo que el botón de confirmar permanece deshabilitado por ahora.",
  "git.commit.identityTitle": "Identidad de confirmación",
  "git.commit.noStagedChanges":
    "Aún no hay cambios preparados. Selecciona archivos a la izquierda y prepáralos primero.",
  "git.commit.placeholder":
    "Introduce un mensaje de confirmación (solo marcador de UI, aún no se ejecutará ningún git commit real)",
  "git.commit.ready":
    "La validación del frontend se ha completado. La confirmación real funcionará cuando se conecte la capa de servicio.",
  "git.diff.binaryTitle": "La vista previa del diff binario no está disponible",
  "git.diff.selectFile": "Selecciona un archivo para previsualizar el diff",
  "git.diff.selectFileDescription":
    "Cambia de origen, expande directorios y elige un archivo a la izquierda para previsualizar aquí su diff.",
  "git.diff.title": "Vista previa del diff",
  "git.diff.truncatedTitle": "El diff se ha truncado",
  "git.diff.unavailableDescription":
    "Los datos de marcador actuales solo conservan la información de resumen. Los resultados completos aparecerán cuando se conecte el servicio real.",
  "git.diff.unavailableTitle": "Este diff no está disponible en este momento",
  "git.empty.description":
    "Cambia a otra fuente o espera a que este espacio de trabajo tenga nuevos cambios de Git para revisar.",
  "git.empty.gitUnavailableDescription":
    "Instala Git primero o asegúrate de que el entorno de ejecución actual pueda ejecutar el comando git.",
  "git.empty.gitUnavailableTitle": "Git no está disponible en este entorno",
  "git.empty.lastTurnDescription":
    "Cuando el agente escriba archivos, esta vista reutilizará la instantánea existente de la tarea como superficie de revisión de solo lectura.",
  "git.empty.lastTurnTitle":
    "La tarea actual aún no tiene cambios de archivos del último turno",
  "git.empty.notRepositoryDescription":
    "Abre un directorio de repositorio Git y este panel mostrará los cambios del espacio de trabajo actual.",
  "git.empty.notRepositoryTitle":
    "Este espacio de trabajo no está dentro de un repositorio Git",
  "git.empty.title": "No hay cambios disponibles en esta fuente",
  "git.error.description": "Git devolvió un error: {message}",
  "git.error.title": "No se pudieron cargar los cambios de Git",
  "git.head.detached": "HEAD desacoplado",
  "git.kind.added": "Añadido",
  "git.kind.conflicted": "En conflicto",
  "git.kind.deleted": "Eliminado",
  "git.kind.modified": "Modificado",
  "git.kind.renamed": "Renombrado",
  "git.loading.description":
    "Leyendo el estado de Git y los archivos modificados del espacio de trabajo actual.",
  "git.managedWorktree.created.title": "Worktree creado",
  "git.managedWorktree.creation.continueLocal": "No usar worktree",
  "git.managedWorktree.creation.creating": "Creando worktree",
  "git.managedWorktree.creation.dismiss": "Descartar",
  "git.managedWorktree.creation.failed": "Falló la configuración del worktree",
  "git.managedWorktree.creation.forkTitle": "Bifurcar en un nuevo worktree",
  "git.managedWorktree.creation.hideOutput": "Ocultar salida",
  "git.managedWorktree.creation.retry": "Reintentar",
  "git.managedWorktree.creation.initialize":
    "Crear un commit vacío y continuar",
  "git.managedWorktree.creation.showOutput": "Mostrar salida",
  "git.managedWorktree.creation.sidebarRow": "Creando worktree…",
  "git.managedWorktree.creation.startingSession": "Iniciando tarea",
  "git.managedWorktree.dialog.archived": "Archivado",
  "git.managedWorktree.dialog.confirm.directory":
    "Esto elimina la carpeta del árbol de trabajo.",
  "git.managedWorktree.dialog.confirm.discardChanges":
    "Este árbol de trabajo tiene cambios sin confirmar. Se descartarán.",
  "git.managedWorktree.dialog.confirm.ignored":
    "También se eliminan los archivos ignorados (dependencias, resultados de compilación).",
  "git.managedWorktree.dialog.confirm.tasks":
    "Las tareas que lo usan se conservan, pero pasan a ser de solo lectura.",
  "git.managedWorktree.dialog.confirm.title":
    "¿Eliminar el árbol de trabajo {name}?",
  "git.managedWorktree.dialog.delete": "Eliminar árbol de trabajo",
  "git.managedWorktree.dialog.description":
    "Árboles de trabajo que Quin Work gestiona para {project}",
  "git.managedWorktree.dialog.detached": "separado · {sha}",
  "git.managedWorktree.dialog.dirty": "Modificado",
  "git.managedWorktree.dialog.empty": "Aún no hay árboles de trabajo",
  "git.managedWorktree.dialog.error.creating":
    "Este árbol de trabajo aún se está creando",
  "git.managedWorktree.dialog.error.dirty":
    "El árbol de trabajo tiene cambios sin confirmar",
  "git.managedWorktree.dialog.error.generic":
    "No se pudo eliminar el árbol de trabajo",
  "git.managedWorktree.dialog.error.removing":
    "Este árbol de trabajo se está eliminando",
  "git.managedWorktree.dialog.error.running": "Hay una tarea en ejecución",
  "git.managedWorktree.dialog.error.sessionClose":
    "No se pudieron descargar las tareas que usan este árbol de trabajo. Se conservó el árbol.",
  "git.managedWorktree.dialog.error.tasks":
    "Una tarea está usando este árbol de trabajo",
  "git.managedWorktree.dialog.error.terminal":
    "Cierra primero las terminales que se ejecutan en esa carpeta",
  "git.managedWorktree.dialog.loadFailed":
    "No se pudieron cargar los árboles de trabajo",
  "git.managedWorktree.dialog.missing": "Falta la carpeta",
  "git.managedWorktree.dialog.noTasks": "Sin tareas",
  "git.managedWorktree.dialog.openInEditorFailed":
    "No se pudo abrir en {editor}",
  "git.managedWorktree.dialog.openTask": "Abrir tarea",
  "git.managedWorktree.dialog.prune": "Quitar el registro",
  "git.managedWorktree.dialog.pruneFailed": "No se pudo quitar el registro",
  "git.managedWorktree.dialog.title": "Árboles de trabajo",
  "git.managedWorktree.dialog.untitledTask": "Tarea sin título",
  "git.managedWorktree.error.bucket-exhausted":
    "No se pudo asignar una carpeta para el worktree",
  "git.managedWorktree.error.carry-failed":
    "No se pudieron trasladar los cambios sin confirmar al nuevo worktree",
  "git.managedWorktree.error.command-unconfirmed":
    "No se pudo confirmar si la tarea se inició. No se eliminó nada. Inténtalo más tarde.",
  "git.managedWorktree.error.copy-failed":
    "No se pudieron copiar los archivos indicados en .worktreeinclude",
  "git.managedWorktree.error.generic": "Falló la operación del worktree",
  "git.managedWorktree.error.git-failed": "Falló la operación de Git",
  "git.managedWorktree.error.invalid-start-ref":
    "El punto de partida seleccionado no existe",
  "git.managedWorktree.error.local-only":
    "Los árboles de trabajo solo están disponibles para proyectos locales",
  "git.managedWorktree.error.not-managed":
    "Esta carpeta no es un worktree gestionado por Quin",
  "git.managedWorktree.error.not-repository":
    "La carpeta del proyecto no es un repositorio Git",
  "git.managedWorktree.error.removing":
    "Este worktree se está eliminando. Inténtalo más tarde.",
  "git.managedWorktree.error.session-close-failed":
    "No se pudieron cerrar las tareas que usan este worktree. Se conservó el worktree.",
  "git.managedWorktree.error.session-failed":
    "Se creó el worktree, pero la tarea no pudo iniciarse",
  "git.managedWorktree.error.slash-unsupported":
    "El primer mensaje de una tarea de worktree no puede ser un comando",
  "git.managedWorktree.error.start-ref-missing-subdir":
    "El punto de partida seleccionado no contiene la carpeta del proyecto",
  "git.managedWorktree.error.task-immovable":
    "Las tareas de worktree no se pueden mover a otro proyecto",
  "git.managedWorktree.error.unsupported-agent":
    "Esta versión del agente no admite worktrees",
  "git.managedWorktree.error.worktree-dirty":
    "El worktree tiene cambios sin confirmar",
  "git.managedWorktree.error.worktree-in-use":
    "Una tarea está usando este worktree",
  "git.managedWorktree.name": "{repo} · {bucket}",
  "git.managedWorktree.manage.unsupportedDevice":
    "La versión de Quin de este dispositivo no puede gestionar worktrees. Actualiza primero el servicio remoto.",
  "git.managedWorktree.manage.summary.one": "{count} worktree · aprox. {size}",
  "git.managedWorktree.manage.summaryCount.one": "{count} worktree",
  "git.managedWorktree.manage.nav": "Worktrees",
  "git.managedWorktree.manage.summary": "{count} worktrees · aprox. {size}",
  "git.managedWorktree.manage.summaryCount": "{count} worktrees",
  "git.managedWorktree.manage.allProjects": "Todos los proyectos",
  "git.managedWorktree.manage.projectFilter": "Filtrar por proyecto",
  "git.managedWorktree.manage.unassigned": "Sin proyecto",
  "git.managedWorktree.manage.refresh": "Actualizar",
  "git.managedWorktree.manage.loadFailed":
    "No se pudieron cargar los worktrees",
  "git.managedWorktree.manage.empty": "Aún no hay worktrees",
  "git.managedWorktree.manage.emptyFiltered":
    "Este proyecto no tiene worktrees",
  "git.managedWorktree.manage.detached": "detached @ {sha}",
  "git.managedWorktree.manage.created": "Creado {time}",
  "git.managedWorktree.manage.modified": "Modificado {time}",
  "git.managedWorktree.manage.measuring": "Calculando…",
  "git.managedWorktree.manage.sizeEstimate":
    "Estimado a partir del tamaño de los archivos. Los enlaces duros y los archivos copy-on-write pueden contarse dos veces.",
  "git.managedWorktree.manage.status.dirty": "Modificado",
  "git.managedWorktree.manage.status.missing": "Falta el directorio",
  "git.managedWorktree.manage.status.sourceMissing":
    "Falta el repositorio de origen",
  "git.managedWorktree.manage.status.removalLeftover": "Eliminación incompleta",
  "git.managedWorktree.manage.status.noTasks": "Sin tareas",
  "git.managedWorktree.manage.status.creating": "Creando",
  "git.managedWorktree.manage.status.removing": "Eliminando",
  "git.managedWorktree.manage.status.removeFailed": "Error al eliminar",
  "git.managedWorktree.manage.openTask": "Abrir tarea",
  "git.managedWorktree.manage.untitledTask": "Tarea sin título",
  "git.managedWorktree.manage.archived": "Archivada",
  "git.managedWorktree.manage.more": "Más acciones",
  "git.managedWorktree.manage.delete": "Eliminar",
  "git.managedWorktree.manage.prune": "Quitar registro",
  "git.managedWorktree.manage.pruneFailed": "No se pudo quitar el registro",
  "git.managedWorktree.manage.openInEditorFailed":
    "No se pudo abrir en {editor}",
  "git.managedWorktree.manage.confirm.title": "¿Eliminar el worktree {name}?",
  "git.managedWorktree.manage.confirm.directory":
    "Se eliminará el directorio del worktree.",
  "git.managedWorktree.manage.confirm.ignored":
    "También se eliminarán los archivos ignorados, como dependencias y resultados de compilación.",
  "git.managedWorktree.manage.confirm.tasks":
    "Las tareas que lo usan se conservan, pero pasan a ser de solo lectura.",
  "git.managedWorktree.manage.confirm.discardChanges":
    "Los cambios sin confirmar y los archivos no rastreados se eliminarán permanentemente. Quin no puede restaurarlos.",
  "git.managedWorktree.manage.confirm.sourceMissing":
    "El repositorio de origen ya no existe, así que no se pueden comprobar los cambios sin confirmar. No se puede deshacer.",
  "git.managedWorktree.manage.confirm.removalLeftover":
    "La eliminación anterior no terminó. Se eliminará la carpeta restante.",
  "git.managedWorktree.manage.confirm.background":
    "La eliminación se ejecuta en segundo plano. Puedes seguir trabajando.",
  "git.managedWorktree.manage.error.dirty":
    "El worktree tiene cambios sin confirmar",
  "git.managedWorktree.manage.error.running": "Hay una tarea en ejecución",
  "git.managedWorktree.manage.error.terminal":
    "Primero cierra los terminales que se ejecutan en este directorio",
  "git.managedWorktree.manage.error.creating":
    "Este worktree aún se está creando",
  "git.managedWorktree.manage.error.generic": "No se pudo eliminar el worktree",
  "git.managedWorktree.manage.error.tasks":
    "Una tarea está usando este worktree",
  "git.managedWorktree.manage.error.removing":
    "Este worktree se está eliminando",
  "git.managedWorktree.manage.error.sessionClose":
    "No se pudieron descargar las tareas que usan este worktree. El worktree se conservó.",
  "git.managedWorktree.ref.currentHead": "HEAD actual ({ref})",
  "git.managedWorktree.ref.detached": "desacoplado · {sha}",
  "git.managedWorktree.ref.localBranches": "Ramas locales",
  "git.managedWorktree.ref.note":
    "El nuevo worktree se crea a partir de la rama seleccionada. Tu rama local no cambia. Los cambios sin confirmar no se incluyen.",
  "git.managedWorktree.ref.remoteBranches": "Ramas remotas",
  "git.managedWorktree.ref.title": "Crear el nuevo worktree a partir de",
  "git.managedWorktree.toggle.label": "worktree",
  "git.managedWorktree.toggle.tooltip":
    "Ejecutar en un nuevo worktree: una copia aislada que trabaja en paralelo con tu copia local",
  "git.readonly": "Solo lectura",
  "git.section.branch": "Comparación de ramas",
  "git.section.conflicted": "En conflicto",
  "git.section.lastTurn": "Último turno",
  "git.section.staged": "Preparados",
  "git.section.unstaged": "Sin preparar",
  "git.section.untracked": "Sin seguimiento",
  "git.selection.count": "{count} seleccionados",
  "git.selection.toggle": "Alternar selección de {file}",
  "git.source.branch": "Todos los cambios de la rama",
  "git.source.lastTurn": "Último turno",
  "git.source.lastTurnTurn":
    "Instantánea de archivos de la tarea del turno {turn}",
  "git.source.staged": "Preparados",
  "git.source.unstaged": "Sin preparar",
  "git.source.workspaceScope":
    "Por defecto, solo se muestra el ámbito del espacio de trabajo actual.",
  "git.summary.aheadBehind": "Por delante {ahead} / Por detrás {behind}",
  "git.summary.scopeWorkspace": "Subárbol del espacio de trabajo actual",
  "git.tree.clearSearch": "Borrar filtro de archivos",
  "git.tree.emptyDescription":
    "Esta fuente no ofrece actualmente ninguna estructura de directorios para navegar.",
  "git.tree.emptyDirectoryDescription":
    "Cambia a otro directorio o vuelve a hacer clic en el directorio actual para volver a la lista completa.",
  "git.tree.emptyDirectoryTitle":
    "No hay archivos modificados en este directorio",
  "git.tree.emptySearchDescription":
    "Ajusta el texto de búsqueda o borra el filtro para ver todos los archivos del árbol actual.",
  "git.tree.emptySearchTitle": "Ningún archivo coincide con este filtro",
  "git.tree.emptyTitle": "No hay directorios disponibles aquí",
  "git.tree.searchPlaceholder": "Filtrar archivos...",
  "git.tree.toggleFolder": "Expandir/contraer carpeta",
  "gitGraph.column.author": "Autor",
  "gitGraph.column.commit": "Confirmación",
  "gitGraph.column.date": "Fecha",
  "gitGraph.column.description": "Descripción",
  "gitGraph.column.graph": "Gráfico",
  "gitGraph.detail.author": "Autor",
  "gitGraph.detail.commit": "Confirmación",
  "gitGraph.detail.date": "Fecha",
  "gitGraph.detail.parents": "Padres",
  "gitGraph.detail.subject": "Asunto",
  "gitGraph.dialogDescription":
    "Consulta el gráfico de confirmaciones del repositorio actual.",
  "gitGraph.empty.description":
    "Este repositorio aún no tiene historial de confirmaciones.",
  "gitGraph.empty.title": "No hay confirmaciones",
  "gitGraph.error.requestFailed":
    "No se pudo cargar el gráfico de Git: {error}",
  "gitGraph.graphAriaLabel": "Gráfico de confirmaciones de Git",
  "gitGraph.inspectAction": "Inspeccionar confirmación",
  "gitGraph.loadMore": "Cargar más confirmaciones",
  "gitGraph.loadMore.loading": "Cargando más...",
  "gitGraph.menuAction": "Gráfico de Git",
  "gitGraph.metric.merges": "{count} fusiones",
  "gitGraph.metric.refs": "{count} referencias",
  "gitGraph.refresh": "Actualizar gráfico de Git",
  "gitGraph.refreshFailed": "No se pudo actualizar el gráfico de Git: {error}",
  "gitGraph.selectedCommit": "Confirmación seleccionada",
  "gitGraph.subtitle": "{count} confirmaciones en {lanes} carriles",
  "gitGraph.subtitle.hasMore":
    "Últimas {count} confirmaciones en {lanes} carriles",
  "gitGraph.title": "Gráfico de Git",
  "globalNotice.highspeed.badge": "Ventajas exclusivas de Quin y Coding Plan",
  "globalNotice.highspeed.close":
    "Cerrar la tarjeta para compartir de Highspeed",
  "globalNotice.highspeed.copyImage": "Copiar imagen",
  "globalNotice.highspeed.copySummary":
    "Usé la tarjeta Highspeed de Quin y ahorré {duration} s. Pruébala tú también. Descarga Quin https://www.quinwork.com",
  "globalNotice.highspeed.imageCopied": "Estadísticas de aceleración copiadas",
  "globalNotice.highspeed.imageCopyFailed":
    "No se pudo copiar la imagen. Inténtalo de nuevo.",
  "globalNotice.highspeed.imageSummary":
    "{tokens} tokens · {duration} s ahorrados",
  "globalNotice.highspeed.lessWaiting": "{percent}% menos de espera",
  "globalNotice.highspeed.relativeTaskDuration":
    "Tiempo de generación relativo",
  "globalNotice.highspeed.share": "Compartir",
  "globalNotice.highspeed.sidebarTagline": "Comparte tu aceleración",
  "globalNotice.highspeed.speedSummary": "HighSpeed · {duration}",
  "globalNotice.highspeed.standardTaskSpeed":
    "Velocidad de generación estándar",
  "globalNotice.highspeed.summary": "{tokens} tokens de salida · {duration} s",
  "globalNotice.highspeed.tagline": "Comparte un momento Highspeed",
  "globalNotice.highspeed.textCopied": "Texto para compartir copiado",
  "globalNotice.highspeed.textCopyFailed":
    "No se pudo copiar el texto para compartir. Inténtalo de nuevo.",
  "globalNotice.highspeed.title": "Ejecución Highspeed completada",
  "globalNotice.highspeed.view": "Ver",
  "imageEditor.addedToChat": "Añadida. Puedes quitarla antes de enviar.",
  "imageEditor.applyText": "Añadir texto",
  "imageEditor.color": "Color de anotación",
  "imageEditor.discard": "Descartar cambios",
  "imageEditor.keepEditing": "Seguir editando",
  "imageEditor.noComposer":
    "No hay ninguna entrada de chat disponible para esta imagen",
  "imageEditor.redo": "Rehacer",
  "imageEditor.saveFailed": "No se pudo guardar la imagen. Inténtalo de nuevo.",
  "imageEditor.textValue": "Texto de anotación",
  "imageEditor.tools": "Herramientas de edición de imagen",
  "imageEditor.undo": "Deshacer",
  "imageEditor.unsavedDescription": "¿Añadir la imagen editada al chat?",
  "imageEditor.unsavedTitle": "Tu dibujo no se ha añadido",
  "library.addLink": "Añadir enlace",
  "library.addLink.cancel": "Cancelar",
  "library.addLink.confirm": "Añadir",
  "library.addLink.title": "Título del enlace (opcional)",
  "library.addLink.titlePlaceholder": "Añade un título al enlace",
  "library.addLink.url": "URL del enlace",
  "library.addToTask": "Añadir a la tarea",
  "library.addToTask.emptyHint":
    "No hay contenido disponible para esta entrada.",
  "library.addToTask.started": "Tarea creada con contenido de la biblioteca",
  "library.allItemsTitle": "Materiales locales",
  "library.author.local": "Este dispositivo",
  "library.autosavedAt": "Guardado automáticamente {time}",
  "library.backToLibrary": "Volver a la biblioteca",
  "library.breadcrumb": "Carpeta actual",
  "library.cancelEdit": "Cancelar",
  "library.cloudUnavailable":
    "Las funciones en la nube aún no están disponibles",
  "library.code.copied": "Copiado",
  "library.code.copy": "Copiar código",
  "library.code.copyFailed": "No se pudo copiar",
  "library.code.lineNumbers": "Números de línea",
  "library.code.wrap": "Ajustar líneas",
  "library.col.author": "Autor",
  "library.col.name": "Nombre",
  "library.col.size": "Tamaño",
  "library.col.type": "Tipo",
  "library.col.updated": "Actualizado",
  "library.copiedLink": "Enlace copiado",
  "library.create.csv": "Nueva hoja (.csv)",
  "library.create.csvDefault": "Hoja sin título",
  "library.create.doc": "Nuevo documento (.md)",
  "library.create.docDefault": "Documento sin título",
  "library.createMenu": "Crear nuevo",
  "library.deleteConfirm.cancel": "Cancelar",
  "library.deleteConfirm.confirm": "Eliminar",
  "library.deleteConfirm.description":
    '"{name}" y su contenido se eliminarán. Esta acción no se puede deshacer.',
  "library.deleteConfirm.title": "¿Eliminar esta entrada?",
  "library.edit": "Editar",
  "library.editor.addBlock": "Añadir bloque",
  "library.editor.aiClose": "Cerrar la edición con IA",
  "library.editor.aiCopied":
    "Texto seleccionado copiado: pégalo en la conversación",
  "library.editor.aiDefaultInstruction":
    "Pule este contenido manteniendo su significado.",
  "library.editor.aiEdit": "Edición con IA",
  "library.editor.aiInstruction": "Instrucción para la IA",
  "library.editor.aiInstructionPlaceholder":
    "Dile a la IA cómo cambiar este contenido…",
  "library.editor.aiSelectText":
    "Selecciona texto antes de usar la edición con IA",
  "library.editor.aiSelection": "Contenido seleccionado",
  "library.editor.aiSend": "Enviar al chat",
  "library.editor.aiShortcutHint":
    "⌘/Ctrl + Intro para enviar, Esc para cancelar",
  "library.editor.aiTaskStarted": "Tarea de edición con IA creada",
  "library.editor.aiTaskUnavailable":
    "La edición con IA aún no está disponible",
  "library.editor.alignCenter": "Centrar",
  "library.editor.alignLeft": "Alinear a la izquierda",
  "library.editor.alignRight": "Alinear a la derecha",
  "library.editor.assetKindMismatch":
    "El archivo seleccionado no coincide con el tipo de inserción.",
  "library.editor.assetPickFailed":
    "No se pudo elegir un archivo. Inténtalo de nuevo.",
  "library.editor.assetReadFailed":
    "No se pudo leer el archivo. Inténtalo de nuevo.",
  "library.editor.assetUnavailable": "Este host no puede elegir archivos.",
  "library.editor.assetWriteFailed":
    "No se pudo escribir el adjunto de la biblioteca. Inténtalo de nuevo.",
  "library.editor.block.callout": "Bloque de aviso",
  "library.editor.block.columns": "Bloque de columnas",
  "library.editor.block.equation": "Bloque de ecuación",
  "library.editor.block.table": "Bloque de tabla",
  "library.editor.block.toggle": "Bloque desplegable",
  "library.editor.blockCopied": "Bloque copiado",
  "library.editor.blockMenu": "Acciones del bloque",
  "library.editor.blockToolbar": "Barra de herramientas del bloque",
  "library.editor.blockType": "Tipo de bloque",
  "library.editor.bold": "Negrita",
  "library.editor.bulletList": "Lista con viñetas",
  "library.editor.callout": "Aviso",
  "library.editor.callout.text": "Texto del aviso",
  "library.editor.callout.variant": "Tipo de aviso",
  "library.editor.code": "Código en línea",
  "library.editor.codeBlock": "Bloque de código",
  "library.editor.codeLanguage": "Lenguaje del código",
  "library.editor.color.accent": "Acento",
  "library.editor.color.blue": "Azul",
  "library.editor.color.cyan": "Cian",
  "library.editor.color.default": "Predeterminado",
  "library.editor.color.green": "Verde",
  "library.editor.color.purple": "Morado",
  "library.editor.color.red": "Rojo",
  "library.editor.color.yellow": "Amarillo",
  "library.editor.columns": "Columnas",
  "library.editor.columns.count": "Número de columnas",
  "library.editor.comment": "Comentario",
  "library.editor.commentUnavailable":
    "Los comentarios aún no están disponibles",
  "library.editor.copy": "Copiar",
  "library.editor.copyBlock": "Copiar bloque",
  "library.editor.cut": "Cortar",
  "library.editor.delete": "Eliminar",
  "library.editor.divider": "Separador",
  "library.editor.draggingBlock": "Arrastrando bloque",
  "library.editor.duplicate": "Duplicar",
  "library.editor.duplicateBlock": "Duplicar",
  "library.editor.emoji": "Emoji",
  "library.editor.emptyHeading": "(Encabezado sin título)",
  "library.editor.equation": "Ecuación",
  "library.editor.equation.edit": "Editar ecuación",
  "library.editor.equation.source": "Código de la ecuación",
  "library.editor.file": "Archivo",
  "library.editor.fileUnavailable":
    "La inserción de vídeo o archivo aún no está disponible",
  "library.editor.group.basic": "Bloques básicos",
  "library.editor.group.media": "Multimedia",
  "library.editor.heading1": "Encabezado 1",
  "library.editor.heading2": "Encabezado 2",
  "library.editor.heading3": "Encabezado 3",
  "library.editor.heading4": "Encabezado 4",
  "library.editor.heading5": "Encabezado 5",
  "library.editor.heading6": "Encabezado 6",
  "library.editor.image": "Imagen",
  "library.editor.imagePasteFailed":
    "No se pudo pegar la imagen. Inténtalo de nuevo.",
  "library.editor.imageUnavailable":
    "La inserción de imágenes aún no está disponible. Pega una imagen en su lugar.",
  "library.editor.indent": "Aumentar sangría",
  "library.editor.indentAlign": "Sangría y alineación",
  "library.editor.indentListOnly":
    "La sangría solo está disponible para elementos de lista (la sangría de párrafos no se puede guardar en Markdown)",
  "library.editor.insertAbove": "Insertar arriba",
  "library.editor.insertBelow": "Insertar abajo",
  "library.editor.italic": "Cursiva",
  "library.editor.link": "Enlace",
  "library.editor.linkApply": "Aplicar",
  "library.editor.linkInvalid": "Solo se admiten enlaces http(s) y mailto",
  "library.editor.linkPlaceholder": "Pega o escribe un enlace",
  "library.editor.linkRemove": "Quitar enlace",
  "library.editor.menuEmpty": "No hay bloques coincidentes",
  "library.editor.menuTitle": "Insertar bloque",
  "library.editor.mermaid": "Diagrama",
  "library.editor.noLanguage": "No se encontraron lenguajes",
  "library.editor.numberList": "Lista numerada",
  "library.editor.outdent": "Reducir sangría",
  "library.editor.outline": "Esquema del documento",
  "library.editor.paragraph": "Texto",
  "library.editor.placeholder":
    "Empieza a escribir o pulsa / para insertar contenido",
  "library.editor.quote": "Cita",
  "library.editor.recentEditor": "Editado por última vez por",
  "library.editor.searchLanguage": "Buscar lenguaje…",
  "library.editor.selectBlock": "Seleccionar el bloque actual",
  "library.editor.strikethrough": "Tachado",
  "library.editor.table": "Tabla",
  "library.editor.table.addColumn": "Añadir columna",
  "library.editor.table.addRow": "Añadir fila",
  "library.editor.table.removeColumn": "Quitar columna",
  "library.editor.table.removeRow": "Quitar fila",
  "library.editor.taskList": "Lista de tareas",
  "library.editor.textColor": "Color del texto",
  "library.editor.textPlaceholder": "texto",
  "library.editor.toggle": "Desplegable",
  "library.editor.toggle.summary": "Título del desplegable",
  "library.editor.toggle.text": "Contenido del desplegable",
  "library.editor.toolbar": "Barra de herramientas Markdown",
  "library.editor.turnInto": "Convertir en",
  "library.editor.underline": "Subrayado",
  "library.editor.video": "Vídeo",
  "library.empty.folders":
    "Aún no hay materiales: importa archivos para empezar.",
  "library.empty.items": "Los materiales locales aparecerán aquí.",
  "library.empty.recent": "Los elementos usados recientemente aparecerán aquí.",
  "library.empty.search": "No hay materiales coincidentes.",
  "library.entryMenu": "Acciones de la entrada",
  "library.favorites": "Mis favoritos",
  "library.fileType.archive": "Comprimidos",
  "library.fileType.audio": "Audio",
  "library.fileType.code": "Código",
  "library.fileType.document": "Documentos",
  "library.fileType.image": "Imágenes",
  "library.fileType.markdown": "Markdown",
  "library.fileType.other": "Otros",
  "library.fileType.pdf": "PDF",
  "library.fileType.presentation": "Presentaciones",
  "library.fileType.spreadsheet": "Hojas de cálculo",
  "library.fileType.video": "Vídeos",
  "library.fileType.website": "Sitios web",
  "library.filter.allTypes": "Todos los tipos",
  "library.folder.collapse": "Contraer carpeta",
  "library.folder.expand": "Expandir carpeta",
  "library.group.count": "{count} archivos",
  "library.importFiles": "Importar archivos",
  "library.info.created": "Creado",
  "library.info.size": "Tamaño",
  "library.info.type": "Tipo",
  "library.info.updated": "Actualizado",
  "library.menu.delete": "Eliminar",
  "library.menu.favorite": "Añadir a favoritos",
  "library.menu.moveTo": "Mover a…",
  "library.menu.newSubfolder": "Nueva subcarpeta",
  "library.menu.openFolder": "Abrir carpeta",
  "library.menu.preview": "Vista previa",
  "library.menu.rename": "Renombrar",
  "library.menu.share": "Compartir",
  "library.menu.shareCopied": "Enlace para compartir copiado",
  "library.menu.shareToFriend": "Compartir con amigos",
  "library.menu.unfavorite": "Quitar de favoritos",
  "library.menu.uploadToCloud": "Subir a la nube",
  "library.nav.collapse": "Contraer barra lateral",
  "library.nav.expand": "Expandir barra lateral",
  "library.nav.localArtifacts": "Materiales locales",
  "library.nav.recent": "Recientes",
  "library.nav.search": "Buscar",
  "library.newFolder": "Nueva carpeta",
  "library.newFolderDefault": "Nueva carpeta",
  "library.preview.back": "Volver",
  "library.preview.binaryUnsupported":
    "Este archivo binario aún no se puede previsualizar aquí.",
  "library.preview.copiedMarkdown": "Markdown copiado",
  "library.preview.copyLink": "Copiar enlace",
  "library.preview.copyMarkdown": "Copiar Markdown",
  "library.preview.csvParseFailed":
    "No se pudo analizar el texto de la tabla. Comprueba la codificación o el delimitador del archivo.",
  "library.preview.docInfo": "Información del documento",
  "library.preview.empty": "Este archivo está vacío",
  "library.preview.export": "Exportar",
  "library.preview.exportFailed": "Error al exportar",
  "library.preview.exportMarkdown": "Exportar paquete Markdown",
  "library.preview.exportMarkdownSuccess":
    "Paquete Markdown guardado en {path}",
  "library.preview.exportPdf": "Exportar PDF",
  "library.preview.exportPdfSuccess": "PDF guardado en {path}",
  "library.preview.exportUnavailable":
    "La exportación no está disponible en este host.",
  "library.preview.externalHint":
    "Este formato se abre en el visor de documentos.",
  "library.preview.flipHorizontal": "Voltear horizontalmente",
  "library.preview.flipVertical": "Voltear verticalmente",
  "library.preview.loadFailed": "No se pudo cargar. Inténtalo de nuevo.",
  "library.preview.loading": "Cargando…",
  "library.preview.notWired":
    "Un visor para este formato llegará en una versión posterior.",
  "library.preview.openExternal": "Abrir en el visor",
  "library.preview.openInBrowser": "Abrir en el navegador",
  "library.preview.oversized":
    "Este archivo supera el límite de vista previa integrada{size}. Descárgalo o ábrelo con una app externa.",
  "library.preview.oversizedSize": " ({megabytes} MB)",
  "library.preview.pin": "Fijar",
  "library.preview.previewMode": "Vista previa",
  "library.preview.rotateLeft": "Girar a la izquierda",
  "library.preview.rotateRight": "Girar a la derecha",
  "library.preview.stableText": "Texto estable",
  "library.preview.truncated": "Texto truncado por el límite de tamaño",
  "library.preview.unpin": "Desfijar",
  "library.preview.unsupported":
    "Este formato aún no se puede previsualizar aquí.",
  "library.preview.videoUnsupported":
    "Este vídeo no se puede reproducir en el entorno actual.",
  "library.preview.visualize": "Visualizar",
  "library.preview.zoom": "Zoom",
  "library.preview.zoomIn": "Acercar",
  "library.preview.zoomOut": "Alejar",
  "library.preview.zoomReset": "Restablecer zoom",
  "library.recent.col.lastAccessed": "Último acceso",
  "library.recent.col.location": "Ubicación",
  "library.recent.col.owner": "Propietario",
  "library.recent.empty.shared": "Compartir en la nube aún no es compatible",
  "library.recent.tab.recentAccess": "Accedidos recientemente",
  "library.recent.tab.sharedByMe": "Compartidos por mí",
  "library.recent.tab.sharedWithMe": "Compartidos conmigo",
  "library.recentTitle": "Recientes",
  "library.rootName": "Mi biblioteca (raíz)",
  "library.save": "Guardar",
  "library.saveFailed": "Error al guardar, inténtalo de nuevo",
  "library.saved": "Guardado",
  "library.saving": "Guardando…",
  "library.search.placeholder": "Buscar en la biblioteca",
  "library.searchDialogClose": "Cerrar",
  "library.searchDialogNavigate": "Navegar",
  "library.searchDialogNoResults": "No hay documentos coincidentes",
  "library.searchDialogOpen": "Abrir",
  "library.searchDialogRecent": "Vistos recientemente",
  "library.searchDocsPlaceholder": "Buscar documentos",
  "library.searchDocsTitle": "Buscar documentos",
  "library.searchInResultsHint":
    "Las coincidencias se listan en el área de contenido.",
  "library.searchResultsTitle": "Resultados de búsqueda",
  "library.section.myFiles": "Mis archivos",
  "library.section.teamSpace": "Espacio de equipo",
  "library.selection.clear": "Quitar selección",
  "library.selection.count": "{count} seleccionados",
  "library.sidebar.collapse": "Contraer barra lateral",
  "library.sidebar.expand": "Expandir barra lateral",
  "library.teamSpace.comingSoon": "Esta función aún no está disponible",
  "library.teamSpace.newMenu": "Nuevo en el espacio de equipo",
  "library.teamSpace.unavailable": "El espacio de equipo llegará pronto.",
  "library.title": "Biblioteca",
  "library.type.doc": "Documento",
  "library.type.file": "Archivo",
  "library.type.sheet": "Hoja",
  "library.type.slides": "Diapositivas",
  "library.unavailable": "Esta conexión no ofrece la biblioteca.",
  "library.ungrouped": "Sin agrupar",
  "library.upload.files": "Subir archivos",
  "library.upload.folder": "Subir carpeta",
  "library.uploadAndImport": "Subir e importar",
  "library.visualize.started": "Tarea de visualización creada",
  "library.visualize.unavailable": "Visualizar aún no está disponible",
  "locale.switchLanguage": "Cambiar idioma",
  "login.apiKey.cancel": "Cancelar",
  "login.apiKey.continue": "Continuar",
  "login.apiKey.emptyError": "Introduce una clave de API.",
  "login.apiKey.getApiKey": "Obtener clave de API",
  "login.apiKey.placeholder": "Introduce la clave de API",
  "login.apiKey.providerLabel": "Proveedor de la clave de API",
  "login.apiKey.providerLoading": "Cargando proveedores…",
  "login.apiKey.providerMissingError":
    "No se encontró la configuración del proveedor integrado para {provider}. Inténtalo de nuevo más tarde.",
  "login.apiKey.saveError": "No se pudo guardar la clave de API: {error}",
  "login.apiKey.skipError":
    "No se pudo omitir la configuración de la clave de API: {error}",
  "login.apiKey.title": "Clave de API",
  "login.description": "Inicia sesión en Z.AI para empezar a usar Quin",
  "login.expired.action": "Volver a iniciar sesión",
  "login.expired.description":
    "Para mantener tu cuenta segura, vuelve a iniciar sesión.",
  "login.expired.restart": "Confirmar y reiniciar",
  "login.expired.title": "Tu sesión ha caducado",
  "login.oauth.activeProviderHint":
    "Proveedor activo actual: {provider}. Si vuelves a iniciar sesión, se reemplazará la identidad actual.",
  "login.oauth.button": "Continuar con {provider}",
  "login.oauth.button.bigmodel": "Conectar con BigModel",
  "login.oauth.button.zai": "Conectar con Z.ai",
  "login.oauth.cancel": "Cancelar",
  "login.oauth.loadingProviders": "Cargando proveedores de cuenta...",
  "login.oauth.loginFailure": "Error al iniciar sesión. Inténtalo de nuevo",
  "login.oauth.regionTag.bigmodel": "CN",
  "login.oauth.regionTag.zai": "Global",
  "login.oauth.retry": "Reintentar inicio de sesión",
  "login.oauth.waiting": "Esperando la autenticación de {provider}...",
  "login.selfHosted.connect": "Conectar una instancia autoalojada",
  "login.selfHosted.waiting":
    "El navegador está abierto: termina el inicio de sesión allí; la credencial de esta instancia se guarda automáticamente.",
  "login.skip": "Omitir por ahora",
  "login.title": "Te damos la bienvenida a Quin",
  "login.useApiKey": "Usar clave de API",
  "logout.confirm.cancel": "Cancelar",
  "logout.confirm.descriptionDefault":
    "La app se reiniciará después de desconectar. Tendrás que volver a conectar tu cuenta.",
  "logout.confirm.descriptionWithRunningSessions":
    "Hay {count} sesión(es) en ejecución. Al desconectar, se interrumpirán y la app se reiniciará.",
  "logout.confirm.ok": "Desconectar y reiniciar",
  "logout.confirm.title": "¿Desconectar y reiniciar Quin?",
  "manualClaimPlan.banner.aria": "Plan de prueba disponible para reclamar",
  "manualClaimPlan.banner.bonus": "bonificación",
  "manualClaimPlan.banner.claim": "Reclamar",
  "manualClaimPlan.banner.close": "Cerrar oferta",
  "manualClaimPlan.banner.dismissConfirm.claim": "Reclamar ahora",
  "manualClaimPlan.banner.dismissConfirm.close": "Cerrar de todos modos",
  "manualClaimPlan.banner.dismissConfirm.description":
    "Las oportunidades para reclamar esta oferta son limitadas. Si la cierras, podrías perder esta oportunidad. ¿Quieres reclamarla ahora?",
  "manualClaimPlan.banner.dismissConfirm.title":
    "Perderás una oportunidad de reclamar",
  "manualClaimPlan.banner.period.daily": "Diaria",
  "manualClaimPlan.banner.period.oneTime": "Única",
  "manualClaimPlan.banner.subtitle.daily": "Bonificación diaria de {model}",
  "manualClaimPlan.banner.subtitle.oneTime": "Bonificación única de {model}",
  "manualClaimPlan.banner.tag": "Oferta por tiempo limitado",
  "manualClaimPlan.banner.unit.tokens": "TOKENS",
  "manualClaimPlan.claim.dialog.acknowledge": "Entendido",
  "manualClaimPlan.claim.dialog.confirm": "Empezar a usar",
  "manualClaimPlan.claim.dialog.endsAt": "Válido hasta",
  "manualClaimPlan.claim.dialog.modelSettings": "Ver plan",
  "manualClaimPlan.claim.dialog.replay":
    "Volver a reproducir la animación del cupón",
  "manualClaimPlan.claim.dialog.startsAt": "Inicio",
  "manualClaimPlan.claim.failure.alreadyClaimed": "Ya has reclamado este plan.",
  "manualClaimPlan.claim.failure.generic":
    "No se pudo reclamar. Vuelve a intentarlo más tarde.",
  "manualClaimPlan.claim.failure.ineligible":
    "Tu cuenta o versión de la aplicación no cumple los requisitos para esta oferta.",
  "manualClaimPlan.claim.failure.invalidRequest":
    "Solicitud de reclamación no válida. Actualiza y vuelve a intentarlo.",
  "manualClaimPlan.claim.failure.loginRequired":
    "Inicia sesión antes de reclamar este plan.",
  "manualClaimPlan.claim.failure.notFound": "Este plan no existe.",
  "manualClaimPlan.claim.failure.quotaExhausted":
    "Se ha agotado el cupo de reclamaciones de hoy.",
  "manualClaimPlan.claim.failure.quotaExhausted.nextTime":
    "Se ha agotado el cupo de reclamaciones de hoy. Vuelve a consultarlo la próxima vez.",
  "manualClaimPlan.claim.failure.quotaExhausted.tomorrow":
    "Se ha agotado el cupo de reclamaciones de hoy. Vuelve a intentarlo mañana.",
  "manualClaimPlan.claim.failure.title": "No se pudo reclamar",
  "manualClaimPlan.claim.failure.unavailable":
    "Esta oferta ha finalizado o no está disponible.",
  "manualClaimPlan.claim.share.actionFailed":
    "No se pudo compartir. Inténtalo de nuevo.",
  "manualClaimPlan.claim.share.close": "Cerrar uso compartido",
  "manualClaimPlan.claim.share.copyImage": "Copiar imagen",
  "manualClaimPlan.claim.share.copyImageSucceeded": "Imagen copiada",
  "manualClaimPlan.claim.share.copyText": "Copiar texto",
  "manualClaimPlan.claim.share.copyTextSucceeded": "Texto copiado",
  "manualClaimPlan.claim.share.getImage": "Obtener imagen",
  "manualClaimPlan.claim.share.label": "Copiar y compartir",
  "manualClaimPlan.claim.share.saveImage": "Guardar imagen",
  "manualClaimPlan.claim.share.twitterText":
    "He reclamado {subtitle} en Quin. Descarga e instala Quin para reclamar el tuyo. https://www.quinwork.com",
  "manualClaimPlan.claim.share.twitterTextLabel":
    "Texto de la publicación en Twitter/X",
  "manualClaimPlan.claim.startUsingUnavailable":
    "Start Plan aún no está listo. No se ha modificado la configuración del modelo; actualiza y vuelve a intentarlo más tarde.",
  "manualClaimPlan.claim.success.description":
    "Start Plan ya está listo para usar.",
  "manualClaimPlan.claim.success.description.prefix": "",
  "manualClaimPlan.claim.success.description.suffix":
    " ya está listo para usar.",
  "manualClaimPlan.claim.success.pending.description.afterTime": ".",
  "manualClaimPlan.claim.success.pending.description.beforeTime":
    " estará disponible el ",
  "manualClaimPlan.claim.success.pending.description.prefix": "",
  "manualClaimPlan.claim.success.title": "Ya tienes acceso a {plan}",
  "manualClaimPlan.claim.ticket.benefit": "{model} {amount} {unit}",
  "manualClaimPlan.claim.ticket.benefit.daily":
    "{model} {amount} {unit} diarios",
  "markdownImage.download": "Descargar imagen",
  "markdownImage.downloadFailed": "No se pudo descargar la imagen",
  "markdownImage.downloadStarted": "Descarga de la imagen iniciada",
  "markdownImage.downloadSucceeded": "Imagen guardada en {path}",
  "markdownImage.next": "Imagen siguiente",
  "markdownImage.previous": "Imagen anterior",
  "markdownImage.zoomIn": "Acercar",
  "markdownImage.zoomOut": "Alejar",
  "markdownTable.collapseScrollMode":
    "Contraer área de desplazamiento de la tabla",
  "markdownTable.copyFailed": "No se pudo copiar la tabla: {error}",
  "markdownTable.copyMarkdown": "Copiar Markdown",
  "markdownTable.copySucceeded": "Tabla Markdown copiada",
  "markdownTable.downloadCsv": "Descargar CSV",
  "markdownTable.downloadFailed": "No se pudo descargar la tabla",
  "markdownTable.expandScrollMode":
    "Expandir área de desplazamiento de la tabla",
  "markdownTable.openPreview": "Vista previa de la tabla",
  "markdownTable.previewDescription":
    "Revisa la tabla en una vista desplazable más grande.",
  "markdownTable.previewTitle": "Vista previa de la tabla",
  "marketingTouch.failed": "La acción falló. Vuelve a intentarlo más tarde.",
  "marketingTouch.idle": "Listo",
  "marketingTouch.preparing": "Operación correcta. Preparando el resultado…",
  "marketingTouch.submitting": "Procesando…",
  "marketingTouch.succeeded": "Acción completada",
  "marketingTouch.uncertain":
    "No se pudo confirmar el resultado. Revisa tus beneficios más tarde. Esta acción no se reintentará en esta sesión para evitar envíos duplicados.",
  "marketingTouch.verifying": "Verificando…",
  "mode.acceptEdits": "Aceptar ediciones",
  "mode.default": "Predeterminado",
  "mode.description.glm.build": "Preguntar antes de modificar archivos.",
  "mode.description.glm.default": "Usar las confirmaciones predeterminadas.",
  "mode.description.glm.edit": "Editar archivos automáticamente.",
  "mode.description.glm.guarded": "Preguntar cuando haya riesgo",
  "mode.description.glm.plan": "Planificar antes de editar.",
  "mode.description.glm.yolo": "Ejecutar con menos confirmaciones.",
  "mode.label.glm.build": "Preguntar antes de cambiar",
  "mode.label.glm.default": "Predeterminado",
  "mode.label.glm.edit": "Editar automáticamente",
  "mode.label.glm.guarded": "Modo autónomo",
  "mode.label.glm.plan": "Modo Plan",
  "mode.label.glm.yolo": "Acceso completo",
  "mode.plan": "Planificar",
  "mode.yoloConfirmation.acknowledgement":
    "Entiendo los riesgos y asumo la responsabilidad de la seguridad de mis datos.",
  "mode.yoloConfirmation.commands": "Comandos de terminal",
  "mode.yoloConfirmation.commands.description":
    "Ejecutar comandos, instalar software o cambiar la configuración del sistema.",
  "mode.yoloConfirmation.confirm": "Confirmar",
  "mode.yoloConfirmation.description":
    "Las tareas podrán realizar las siguientes acciones sin pedir tu aprobación cada vez.",
  "mode.yoloConfirmation.files": "Archivos y carpetas",
  "mode.yoloConfirmation.files.description":
    "Leer, crear, modificar y eliminar archivos accesibles.",
  "mode.yoloConfirmation.network": "Red y aplicaciones",
  "mode.yoloConfirmation.network.description":
    "Acceder a la red, enviar datos y usar aplicaciones conectadas.",
  "mode.yoloConfirmation.risk":
    "Estas acciones pueden causar pérdida o divulgación de datos. Actívalo solo para tareas de confianza. Puedes cambiar a otro modo de permisos en cualquier momento.",
  "mode.yoloConfirmation.title": "¿Activar acceso completo?",
  "model.capability.vision": "Visión",
  "modelSelection.invalidated.fallback":
    "La selección de modelo anterior ya no está disponible. Se cambió al modelo predeterminado actual; revísalo antes de continuar.",
  "modelSelection.invalidated.reselect":
    "La selección de modelo anterior ya no está disponible. Vuelve a elegir un modelo.",
  "modelTrajectory.attempt": "Intento {attempt}",
  "modelTrajectory.close": "Cerrar",
  "modelTrajectory.collapse": "Contraer",
  "modelTrajectory.collapseAll": "Contraer todo",
  "modelTrajectory.collapseContent": "Contraer",
  "modelTrajectory.copyContent": "Copiar contenido",
  "modelTrajectory.customExpansion": "Expansión personalizada",
  "modelTrajectory.empty":
    "No hay llamadas al modelo registradas (solo Quin Agent escribe model-io)",
  "modelTrajectory.error": "No se pudo cargar la trayectoria",
  "modelTrajectory.expand": "Expandir",
  "modelTrajectory.expandAll": "Expandir todo",
  "modelTrajectory.finish.contentFilter": "Contenido filtrado",
  "modelTrajectory.finish.length": "Límite de longitud",
  "modelTrajectory.finish.stop": "Finalizado",
  "modelTrajectory.finish.toolCalls": "Llamada a herramienta",
  "modelTrajectory.inputSection": "Entrada",
  "modelTrajectory.loading": "Cargando trayectoria…",
  "modelTrajectory.message": "Mensaje",
  "modelTrajectory.openSourceDirectory": "Abrir carpeta de origen",
  "modelTrajectory.outputSection": "Salida",
  "modelTrajectory.reasoning": "Razonamiento",
  "modelTrajectory.refresh": "Actualizar",
  "modelTrajectory.role.assistant": "Asistente",
  "modelTrajectory.role.system": "Sistema",
  "modelTrajectory.role.tool": "Resultado de herramienta",
  "modelTrajectory.role.user": "Usuario",
  "modelTrajectory.search": "Buscar en la trayectoria",
  "modelTrajectory.searchClose": "Cerrar búsqueda",
  "modelTrajectory.searchNext": "Coincidencia siguiente",
  "modelTrajectory.searchPlaceholder":
    "Buscar en el contenido de la trayectoria…",
  "modelTrajectory.searchPrevious": "Coincidencia anterior",
  "modelTrajectory.showAll": "Expandir",
  "modelTrajectory.source.compact": "Compresión",
  "modelTrajectory.source.main": "Sesión principal",
  "modelTrajectory.source.promptEnhance": "Mejora del prompt",
  "modelTrajectory.source.sessionTitle": "Generación de título",
  "modelTrajectory.source.sidecar": "Solicitud auxiliar",
  "modelTrajectory.source.subagent": "Subagente",
  "modelTrajectory.source.targetCompletion": "Verificación del objetivo",
  "modelTrajectory.source.unknown": "Origen desconocido",
  "modelTrajectory.summaryCalls": "{count} llamadas",
  "modelTrajectory.summaryTokens": "Uso total de tokens",
  "modelTrajectory.title": "Trayectoria del modelo",
  "modelTrajectory.toolCall": "Llamada a herramienta",
  "modelTrajectory.toolId": "ID",
  "modelTrajectory.toolInput": "Entrada",
  "modelTrajectory.toolOutput": "Salida",
  "modelTrajectory.toolResult": "Resultado de herramienta",
  "modelTrajectory.truncatedNotice":
    "Demasiados registros; se muestran las llamadas más recientes",
  "modelTrajectory.usage.input": "entrada {count}",
  "modelTrajectory.usage.output": "salida {count}",
  "newTab.filesPlaceholder": "Buscar archivos",
  "newTab.loading": "Buscando archivos…",
  "newTab.noRecent": "No hay sitios web abiertos recientemente",
  "newTab.noResults": "No hay resultados",
  "newTab.open": "Abrir",
  "newTab.openWebsite": "Abrir sitio web",
  "newTab.recent": "Abiertos recientemente",
  "newTab.remove": "Quitar de recientes",
  "newTab.results": "Resultados de búsqueda",
  "newTab.retry": "Reintentar",
  "newTab.searchError": "No se pudieron buscar archivos",
  "newTab.searchPlaceholder": "Busca archivos o escribe una URL",
  "newTab.showLess": "Mostrar menos",
  "newTab.showMore": "Mostrar más",
  "newTab.unavailable": "No disponible en este entorno",
  "notification.command": "Comando: {command}",
  "notification.completed": "Tarea completada",
  "notification.completedBody": "Tarea completada",
  "notification.error": "Se produjo un error en la tarea",
  "notification.file": "Archivo: {paths}",
  "notification.inputRequired": "Se necesita tu respuesta",
  "notification.permissionRequired": "Se necesita tu confirmación",
  "notification.planApprovalBody": "Revisa el plan para continuar.",
  "notification.planApprovalRequired": "Plan pendiente de aprobación",
  "notification.taskWaiting": "Tarea en espera de tu confirmación",
  "notification.taskWithTitle": "Tarea: {title}",
  "occupationOnboarding.accounting": "Contabilidad / Auditoría / Impuestos",
  "occupationOnboarding.back": "Atrás",
  "occupationOnboarding.coding": "Modo programación",
  "occupationOnboarding.codingDescription":
    "Quiero ver el código, la salida de los comandos y los detalles de los cambios durante todo el proceso de desarrollo.",
  "occupationOnboarding.continue": "Siguiente",
  "occupationOnboarding.creator": "Medios / Creación de contenido",
  "occupationOnboarding.description":
    "Elige la opción que más se parezca a tu trabajo diario.",
  "occupationOnboarding.design": "UI / UX / Diseño visual",
  "occupationOnboarding.developer": "Software / Datos / IA",
  "occupationOnboarding.error": "No se pudo guardar. Vuelve a intentarlo.",
  "occupationOnboarding.finance": "Finanzas / Contabilidad / Consultoría",
  "occupationOnboarding.heroDescription":
    "Aborda objetivos complejos con varios agentes.\nMantén el control, estés donde estés.",
  "occupationOnboarding.heroTitle": "¡Simple, rápido y listo para el vibe!",
  "occupationOnboarding.independent": "Emprendimiento / Freelance / OPC",
  "occupationOnboarding.infrastructure": "QA / Operaciones / Seguridad",
  "occupationOnboarding.legal": "Legal / Administración / RR. HH.",
  "occupationOnboarding.marketing": "Marketing / Marca / Relaciones públicas",
  "occupationOnboarding.memory": "Activar la memoria del espacio de trabajo",
  "occupationOnboarding.memoryDescription":
    "Permite que Quin recuerde tus preferencias y el contexto de tu trabajo.",
  "occupationOnboarding.migration": "Migrar conversaciones",
  "occupationOnboarding.migrationDescription":
    "Migra el historial de conversaciones desde Claude Code",
  "occupationOnboarding.modeDescription":
    "¿Cómo quieres que Quin muestre su trabajo?",
  "occupationOnboarding.modeTitle": "Elige tu modo de interfaz",
  "occupationOnboarding.office": "Profesional de oficina",
  "occupationOnboarding.officeMode": "Modo oficina",
  "occupationOnboarding.officeModeDescription":
    "Me centro en el progreso y los resultados de las tareas, sin necesidad de ver código, salida de comandos ni otros detalles técnicos.",
  "occupationOnboarding.operations":
    "Operaciones / Comercio / Atención al cliente",
  "occupationOnboarding.other": "Otras profesiones",
  "occupationOnboarding.preferences": "Personaliza tu asistente de trabajo",
  "occupationOnboarding.preferencesDescription": "Elige qué funciones activar.",
  "occupationOnboarding.product": "Producto / Proyectos / Soluciones",
  "occupationOnboarding.saving": "Guardando…",
  "occupationOnboarding.skip": "Omitir",
  "occupationOnboarding.start": "Empezar",
  "occupationOnboarding.stepMode": "Modo de interfaz",
  "occupationOnboarding.stepPreferences": "Preferencias",
  "occupationOnboarding.stepRole": "Tu trabajo",
  "occupationOnboarding.student": "Estudiantes / Docencia / Investigación",
  "occupationOnboarding.suggestions":
    "Activar sugerencias proactivas de tareas",
  "occupationOnboarding.suggestionsDescription":
    "Muestra sugerencias en las conversaciones nuevas. Haz clic para rellenar el cuadro de mensaje.",
  "occupationOnboarding.suggestionsHeading": "Tareas sugeridas",
  "occupationOnboarding.title": "¿A qué te dedicas?",
  "offPeak.action.cancel": "Cancelar tarea",
  "offPeak.action.continue": "Continuar",
  "offPeak.action.continueHint":
    "Si el turno en la cola ha caducado, Continuar vuelve a poner la tarea al final de la cola.",
  "offPeak.action.pause": "Pausar",
  "offPeak.action.pauseHint":
    "Las tareas en pausa que superen el tiempo de espera de la cola se volverán a poner en la cola",
  "offPeak.badge.pausedPosition": "#{position} En pausa",
  "offPeak.badge.queuePosition": "#{position} en la cola",
  "offPeak.boundSession.hint":
    "Se ejecuta en esa sesión; detener la sesión mientras la tarea se ejecuta la cancela.",
  "offPeak.boundSession.label": "Se ejecuta en: {title}",
  "offPeak.cancel.description":
    "«{title}» dejará de ejecutarse. Los archivos que ya modificó se conservan.",
  "offPeak.cancel.title": "¿Cancelar la tarea en tiempo inactivo?",
  "offPeak.chatCreated.boundHint": "Se ejecuta en esta sesión",
  "offPeak.chatCreated.defaultTitle": "Tarea en horas de baja demanda",
  "offPeak.chatCreated.open": "Ir a tareas en horas de baja demanda",
  "offPeak.chatCreated.queued": "En cola para cómputo en horas de baja demanda",
  "offPeak.chatCreated.queuedAt": "N.º {position} en la cola",
  "offPeak.create.availabilityUnavailable":
    "No se pudo verificar la disponibilidad. Actualiza e inténtalo de nuevo.",
  "offPeak.create.codingPlanOnly": "Solo para usuarios del Coding Plan",
  "offPeak.create.codingPlanToast":
    "Las tareas en tiempo inactivo solo están disponibles para suscriptores del Coding Plan.",
  "offPeak.create.defaultTitle": "Sin título",
  "offPeak.create.limitReachedAt":
    "Se alcanzó el límite del nivel gratuito. Podrás crear otra tarea en {time}.",
  "offPeak.create.remaining.hours": "{hours} h",
  "offPeak.create.remaining.hoursMinutes": "{hours} h {minutes} min",
  "offPeak.create.remaining.lessThanMinute": "menos de 1 min",
  "offPeak.create.remaining.minutes": "{minutes} min",
  "offPeak.create.submit": "Crear tarea en tiempo inactivo",
  "offPeak.create.subtitle":
    "Configura las instrucciones y cómo se ejecuta esta tarea en tiempo inactivo.",
  "offPeak.create.title": "Nueva tarea en tiempo inactivo",
  "offPeak.createButton": "Crear tarea en tiempo inactivo",
  "offPeak.delete.confirm": "Eliminar tarea en tiempo inactivo",
  "offPeak.delete.description":
    "Esta acción no se puede deshacer. Si la tarea está en cola o en ejecución, se detendrá inmediatamente.",
  "offPeak.delete.title": "¿Eliminar esta tarea en tiempo inactivo?",
  "offPeak.discard.confirm": "Descartar",
  "offPeak.discard.description":
    "Se perderán los cambios realizados en la tarea en tiempo inactivo actual.",
  "offPeak.discard.title":
    "¿Descartar el borrador de la tarea en tiempo inactivo?",
  "offPeak.edit.peakHoursWarning":
    "Esta tarea se ejecuta en horas punta, lo que puede provocar errores.",
  "offPeak.edit.save": "Guardar",
  "offPeak.edit.subtitle":
    "Actualiza las instrucciones y cómo se ejecuta esta tarea en tiempo inactivo.",
  "offPeak.edit.title": "Editar tarea en tiempo inactivo",
  "offPeak.error.generic":
    "Error en la operación de la tarea en tiempo inactivo.",
  "offPeak.error.quota":
    "Se alcanzó el límite del nivel gratuito. Inténtalo más tarde.",
  "offPeak.error.unavailable":
    "El servicio de tareas en tiempo inactivo no está disponible temporalmente. Inténtalo más tarde.",
  "offPeak.form.fullAccessHint":
    "Cambia los permisos a Acceso completo para reducir los fallos de las tareas",
  "offPeak.form.instructionsLabel": "Instrucciones",
  "offPeak.form.instructionsPlaceholder":
    "Describe una tarea que Quin pueda realizar en segundo plano, incluido el resultado esperado y cualquier restricción…",
  "offPeak.form.keepAwakeHint":
    "Evita la suspensión por inactividad (ajuste global de escritorio; también disponible en Configuración → General).",
  "offPeak.form.keepAwakeLabel": "Mantener el equipo encendido",
  "offPeak.form.modelLabel": "Modelo",
  "offPeak.form.permissionWarning":
    "Las ejecuciones en tiempo inactivo son desatendidas. Las acciones que requieran confirmación pausarán la tarea hasta que respondas.",
  "offPeak.form.soonestAvailable": "Lo antes posible",
  "offPeak.form.titleLabel": "Título de la tarea",
  "offPeak.form.titlePlaceholder": "p. ej., Refactorización nocturna",
  "offPeak.goToSession": "Ir a la sesión",
  "offPeak.history.col.instructions": "Instrucciones",
  "offPeak.history.delete": "Eliminar historial",
  "offPeak.history.durationMinutes": "{count} min",
  "offPeak.history.empty": "Aún no hay historial.",
  "offPeak.keepAwakeBanner":
    "Mantén tu equipo activo mientras Quin ejecuta un chat.",
  "offPeak.list.empty":
    "Aún no hay tareas en tiempo inactivo. Crea una para ejecutarla fuera de las horas punta sin coste adicional.",
  "offPeak.modelSelection.repairRequired":
    "La configuración del modelo debe actualizarse. Vuelve a elegir un modelo y guarda.",
  "offPeak.nav.listUnavailable":
    "No se pudo cargar la lista de tareas en tiempo inactivo. Actualiza e inténtalo de nuevo.",
  "offPeak.newTask.bannerText":
    "Nueva función para suscriptores: crea una «Tarea en tiempo inactivo» y completaremos gratis la tarea que asignes durante los periodos con capacidad de cómputo sobrante.",
  "offPeak.newTask.bannerTipText":
    "Esta función no consume la cuota de tu plan de suscripción y está disponible exclusivamente para suscriptores.",
  "offPeak.newTask.carousel.goToSlide":
    "Ir a la plantilla de tarea en tiempo inactivo {index}",
  "offPeak.newTask.template.customize.description":
    "Omite la plantilla y dile directamente lo que quieres hacer.",
  "offPeak.newTask.template.customize.title": "Personalizar",
  "offPeak.notify.completed.body": "«{title}» se completó correctamente.",
  "offPeak.notify.completed.title": "Tarea en tiempo inactivo finalizada",
  "offPeak.notify.failed.body": "«{title}» se detuvo por un error.",
  "offPeak.notify.failed.title": "Error en la tarea en tiempo inactivo",
  "offPeak.sectionTitle": "Tareas en tiempo inactivo",
  "offPeak.sidebar.groupTitle": "Tareas en tiempo inactivo",
  "offPeak.status.cancelled": "Cancelada",
  "offPeak.status.completed": "Completada",
  "offPeak.status.failed": "Fallida",
  "offPeak.status.paused": "En pausa",
  "offPeak.status.queued": "Esperando capacidad de cómputo libre",
  "offPeak.status.running": "En ejecución",
  "offPeak.tab.history": "Historial",
  "offPeak.tab.settings": "Configuración",
  "offPeak.tabs.idle": "Tarea en tiempo inactivo",
  "offPeak.tabs.scheduled": "Tareas programadas",
  "offPeak.templates.sectionTitle": "Plantilla de tarea en tiempo inactivo",
  "offPeak.thought.enabled": "Activado",
  "offPeak.thought.high": "Alto",
  "offPeak.thought.low": "Bajo",
  "offPeak.thought.max": "Máximo",
  "offPeak.thought.nothink": "Sin razonamiento",
  "offPeak.thought.off": "Desactivado",
  "onboarding.action.beginMigration": "Iniciar migración",
  "onboarding.action.continue": "Continuar",
  "onboarding.agentSettings.categoryToggleAllAria":
    "Seleccionar o deseleccionar {category} de todos los agentes",
  "onboarding.agentSettings.empty":
    "No hay nada que importar por ahora. Vuelve a analizar o continúa sin migrar.",
  "onboarding.agentSettings.providersToggleAllAria":
    "Seleccionar o deseleccionar los proveedores de todos los agentes",
  "onboarding.agentsFile.confirmAction": "Sobrescribir y migrar",
  "onboarding.agentsFile.confirmDescription":
    "Quin copiará {source} a {target}.\nSi el archivo de destino ya existe, se sobrescribirá la configuración de AGENTS predeterminada de Quin.",
  "onboarding.agentsFile.confirmTitle":
    "¿Sobrescribir el AGENTS.md predeterminado?",
  "onboarding.agentsFile.copyTitle": "Copiar CLAUDE.md a AGENTS.md",
  "onboarding.agentsFile.error":
    "No se pudo comprobar el estado de migración de AGENTS.md: {error}",
  "onboarding.agentsFile.loading": "Comprobando...",
  "onboarding.agentsFile.missingSource":
    "No se encontró ~/.claude/CLAUDE.md, por lo que no se puede migrar la memoria de usuario de Claude.",
  "onboarding.agentsFile.sourceLabel": "Origen",
  "onboarding.agentsFile.targetLabel": "Destino",
  "onboarding.dialog.description": "Elige cómo empezar tu primera sesión.",
  "onboarding.dialog.title": "Te damos la bienvenida a Quin Work",
  "onboarding.entry.back": "Atrás",
  "onboarding.entry.baseUrl": "Dirección de empresa",
  "onboarding.entry.baseUrlPlaceholder": "https://team.example.com",
  "onboarding.entry.brandSubtitle":
    "Espacio de trabajo de agentes para empresas",
  "onboarding.entry.credentialHint":
    "Las credenciales solo se usan para esta instancia de empresa; la contraseña no se guarda en este dispositivo.",
  "onboarding.entry.description":
    "El modo personal funciona por completo en este dispositivo. El modo empresa se conecta al servicio de tu compañía y aplica las políticas del administrador.",
  "onboarding.entry.enterprise": "Empresa",
  "onboarding.entry.enterpriseDescription":
    "Conéctate al servicio de tu compañía para cuentas, conocimiento, habilidades y colaboración en equipo.",
  "onboarding.entry.enterpriseFormDescription":
    "Introduce la dirección del servicio y los datos de la cuenta que te dio tu compañía.",
  "onboarding.entry.enterpriseTitle": "Conectar con la empresa",
  "onboarding.entry.eyebrow": "Primer inicio",
  "onboarding.entry.hidePassword": "Ocultar contraseña",
  "onboarding.entry.invalidCredentials":
    "La cuenta o la contraseña son incorrectas.",
  "onboarding.entry.invalidUrl":
    "Introduce una dirección de empresa válida con http:// o https://.",
  "onboarding.entry.loggingIn": "Conectando…",
  "onboarding.entry.login": "Iniciar sesión en el espacio de trabajo",
  "onboarding.entry.password": "Contraseña",
  "onboarding.entry.passwordPlaceholder":
    "Introduce la contraseña de tu compañía",
  "onboarding.entry.personal": "Personal",
  "onboarding.entry.personalDescription":
    "No se necesita cuenta de empresa. Los espacios de trabajo, las sesiones y la configuración de modelos se quedan en este dispositivo.",
  "onboarding.entry.privacyHint":
    "Los archivos y las sesiones personales se quedan en este dispositivo. Solo hay peticiones de red cuando usas una función en la nube.",
  "onboarding.entry.rateLimited": "Demasiados intentos. Inténtalo más tarde.",
  "onboarding.entry.required":
    "Introduce la dirección de empresa, la cuenta y la contraseña.",
  "onboarding.entry.showPassword": "Mostrar contraseña",
  "onboarding.entry.title": "Elige cómo trabajar",
  "onboarding.entry.unreachable":
    "No se pudo contactar con el servicio de empresa. Revisa la dirección y la red.",
  "onboarding.entry.username": "Cuenta",
  "onboarding.entry.usernamePlaceholder": "Correo o usuario",
  "onboarding.finish.currentAgentsFile": "Migrando AGENTS.md",
  "onboarding.finish.currentSettings": "Importando la configuración de agentes",
  "onboarding.finish.currentWorkspace": "Migrando sesiones de {workspace}",
  "onboarding.finish.done": "Migración completada",
  "onboarding.finish.ready": "Revisa lo que se importó antes de continuar.",
  "onboarding.finish.summary.agentsFile": "AGENTS.md",
  "onboarding.finish.summary.label.failed": "Con errores",
  "onboarding.finish.summary.label.imported": "Importados",
  "onboarding.finish.summary.label.skipped": "Omitidos",
  "onboarding.finish.summary.sessions": "Migración de sesiones",
  "onboarding.finish.summary.sessions.detail":
    "Importados: {imported}, omitidos: {skipped}, con errores: {failed}.",
  "onboarding.finish.summary.settings": "Importación de configuración",
  "onboarding.finish.summary.settings.detail":
    "Importados: {imported}, omitidos: {skipped}, con errores: {failed}.",
  "onboarding.footer.helper":
    "Puedes omitirlo en cualquier momento y reanudar la migración más tarde desde Configuración.",
  "onboarding.footer.selection": "{count} elementos seleccionados",
  "onboarding.footer.workspaceSelection":
    "{count} espacios de trabajo seleccionados",
  "onboarding.migration.confirmCloseConfirm": "Cerrar de todos modos",
  "onboarding.migration.confirmCloseDescription":
    "La migración del historial sigue en curso. Si cierras ahora, se interrumpirá el proceso de importación actual. ¿Cerrar de todos modos?",
  "onboarding.migration.confirmCloseTitle": "La migración sigue en curso",
  "onboarding.migration.progress": "Migrando... {progress}%",
  "onboarding.migration.ready": "Preparando el plan de migración...",
  "onboarding.sessions.chooseWorkspace": "Elegir espacio de trabajo",
  "onboarding.sessions.count": "{count} sesiones",
  "onboarding.sessions.empty":
    "Aún no hay espacios de trabajo. Analiza el historial local y luego elige los espacios de trabajo que quieres migrar.",
  "onboarding.sessions.unlimited": "Sin límite",
  "onboarding.step.agentSettings": "Configuración de agentes",
  "onboarding.step.agentsFile": "AGENTS.md",
  "onboarding.step.commandsImport": "Comandos",
  "onboarding.step.legacyImport": "Importar datos antiguos",
  "onboarding.step.mcpImport": "Servidores MCP",
  "onboarding.step.migration": "Migración",
  "onboarding.step.pluginsImport": "Plugins",
  "onboarding.step.session": "Sesiones",
  "onboarding.step.skillsImport": "Habilidades",
  "onboarding.stepDescription.agentSettings":
    "Elige de qué agentes quieres importar los proveedores.",
  "onboarding.stepDescription.commandsImport":
    "Importa los comandos seleccionados de agentes externos antes de la migración final.",
  "onboarding.stepDescription.legacyImport":
    "Antes de la migración final, copia de una vez las sesiones, el índice de tareas, las habilidades, los flujos de trabajo y las memorias del directorio de datos antiguo.",
  "onboarding.stepDescription.mcpImport":
    "Importa las definiciones de servidores MCP seleccionadas de las configuraciones de agentes externos.",
  "onboarding.stepDescription.migration":
    "Inicia la migración y espera mientras Quin importa tu selección.",
  "onboarding.stepDescription.pluginsImport":
    "Importa los plugins seleccionados de agentes externos antes de la migración final.",
  "onboarding.stepDescription.session":
    "Revisa lo que encontramos y elige las sesiones y espacios de trabajo que quieres migrar.",
  "onboarding.stepDescription.skillsImport":
    "Importa las habilidades seleccionadas de agentes externos antes de la migración final.",
  "onboarding.welcome.eyebrow": "Configuración inicial",
  "onboarding.welcome.helper":
    "Importa ahora la configuración de herramientas que ya tengas, o sáltalo y hazlo después desde Ajustes.",
  "onboarding.welcome.migrate": "Guía de migración",
  "onboarding.welcome.start": "Empezar con Quin Work",
  "onboarding.welcome.title": "Te damos la bienvenida a Quin Work",
  "onboarding.wizard.label": "Guía de migración",
  "personalization.customInstructions": "Instrucciones personalizadas",
  "personalization.customInstructions.description":
    "Define unas reglas para Quin Work: se aplican a todas las tareas",
  "personalization.customInstructions.placeholder":
    "p. ej., responde primero con la conclusión…",
  "personalization.customInstructions.placeholderLabel":
    "Instrucciones personalizadas",
  "personalization.greeting": "Cargando saludo",
  "personalization.greeting.placeholder":
    "Una frase amable mientras carga la conversación",
  "personalization.identity": "Nombres e identidad",
  "personalization.identity.description":
    "Cómo te llama Quin Work y cómo se llama él",
  "personalization.longTermMemory": "Memoria a largo plazo de Quin Work",
  "personalization.longTermMemory.placeholder": "Vacío: haz clic para editar",
  "personalization.persona": "Persona de Quin Work",
  "personalization.persona.placeholder":
    "Describe la personalidad y el carácter de Quin Work…",
  "personalization.replyStyle": "Estilo de respuesta",
  "personalization.replyStyle.description":
    "Elige el tono predeterminado de las respuestas de Quin Work",
  "personalization.style.blunt": "Directo",
  "personalization.style.blunt.hint": "Conciso, sin rodeos, al grano",
  "personalization.style.coaching": "Tutor",
  "personalization.style.coaching.hint": "Guía el pensamiento con preguntas",
  "personalization.style.default": "Predeterminado",
  "personalization.style.default.hint": "Sin estilo concreto",
  "personalization.style.efficient": "Eficiente",
  "personalization.style.efficient.hint":
    "Mínimas palabras, máxima información",
  "personalization.style.friendly": "Cercano",
  "personalization.style.friendly.hint": "Cálido, accesible y alentador",
  "personalization.style.imaginative": "Imaginativo",
  "personalization.style.imaginative.hint":
    "Creativo, aficionado a las analogías",
  "personalization.style.professional": "Profesional",
  "personalization.style.professional.hint": "Claro, preciso y fiable",
  "personalization.style.sarcastic": "Irónico",
  "personalization.style.sarcastic.hint": "Ingenio afilado, nunca hiriente",
  "planTool.guidance.enterMode": "Has entrado en modo Plan",
  "planTool.panel.badge": "Panel del plan",
  "planTool.panel.collapse": "Contraer plan",
  "planTool.panel.copied": "Plan copiado",
  "planTool.panel.copy": "Copiar plan",
  "planTool.panel.currentMode": "Modo {mode}",
  "planTool.panel.empty": "Aún no hay pasos estructurados.",
  "planTool.panel.expand": "Expandir plan",
  "planTool.panel.modeActions": "Cambiar modo",
  "planTool.panel.modeSwitchFailed": "No se pudo cambiar de modo: {message}",
  "planTool.panel.open": "Abrir plan en el panel lateral",
  "planTool.panel.planTab": "Plan",
  "planTool.panel.rawTab": "Sin formato",
  "planTool.panel.syncing": "Sincronizando plan…",
  "planTool.panel.viewFull": "Ver plan completo",
  "plugin.discovery.confirmTitle": "Plugin oficial recomendado",
  "plugin.discovery.enable": "Activar",
  "plugin.discovery.enableInWorkspace": "Activar en este espacio de trabajo",
  "plugin.discovery.install": "Instalar",
  "plugin.discovery.installAndEnable":
    "Instalar y activar en este espacio de trabajo",
  "plugin.discovery.official": "Marketplace oficial de Quin",
  "plugin.discovery.responseFailed":
    "No se pudo enviar tu elección. Vuelve a intentarlo.",
  "plugin.discovery.skip": "Omitir",
  "plugin.discovery.userInstall":
    "Los plugins instalados se guardan para este usuario. Es posible que aún se requiera configuración o autorización.",
  "plugin.discovery.workspaceEnable":
    "Activa este plugin en el espacio de trabajo actual.",
  "plugin.discovery.workspaceInstall":
    "Se instalará el plugin y se activará en este espacio de trabajo. La configuración de otros espacios de trabajo no cambia; es posible que aún se requiera configuración o autorización.",
  "pluginCreator.add": "Añadir",
  "pluginCreator.addMarketplace": "Añadir marketplace de plugins",
  "pluginCreator.create": "Crear plugin",
  "pluginCreator.unavailable":
    "Plugin Creator no está disponible. Comprueba la conexión, activa o restaura Plugin Creator en el marketplace y vuelve a intentarlo.",
  "pluginUi.followUp.cancel": "Cancelar",
  "pluginUi.followUp.description":
    "Del plugin {name}. Puedes editarlo antes de enviarlo.",
  "pluginUi.followUp.send": "Enviar",
  "pluginUi.followUp.title": "Un plugin quiere enviar un mensaje en tu nombre",
  "pluginUi.fromPlugin": "Del plugin {name}",
  "pluginUi.loadFailed": "No se pudo cargar la interfaz del plugin.",
  "pluginUi.loading": "Cargando interfaz del plugin...",
  "pluginUi.modelContext.label": "Contexto del plugin",
  "pluginUi.modelContext.remove": "Quitar contexto del plugin",
  "pluginUi.openInSidePane": "Abrir en panel lateral",
  "pluginUi.openedInSidePane": "Abierto en panel lateral",
  "pluginUi.pin": "Mantener expandido",
  "pluginUi.retry": "Recargar",
  "pluginUi.unpin": "Dejar de mantener expandido",
  "plugins.startupTimeout.notice":
    "La carga de plugins agotó el tiempo, así que los plugins quedan desactivados en este inicio. Reinicia Quin Work para volver a intentarlo.",
  "postUpdateReleaseNotes.acknowledge": "Entendido",
  "postUpdateReleaseNotes.title": "Notas de la versión",
  "preinstalledTools.agentEnabled": "El agente usa la versión preinstalada",
  "preinstalledTools.agentEnabledDescription":
    "Desactívalo para que el agente use la instalación de {name} que ya existe en este equipo.",
  "preinstalledTools.autoInstall": "Preinstalación automática",
  "preinstalledTools.autoInstallDescription":
    "Prepara las herramientas en segundo plano al iniciar Quin. Si lo desactivas, no habrá más descargas automáticas. Las herramientas instaladas seguirán disponibles.",
  "preinstalledTools.cancel": "Cancelar descarga",
  "preinstalledTools.commandFailed":
    "No se pudo completar la operación. Inténtalo de nuevo.",
  "preinstalledTools.currentInfo": "Versión actual: {current}.",
  "preinstalledTools.delete": "Eliminar",
  "preinstalledTools.deleteAutoNotice":
    "Con la preinstalación automática activada, Quin volverá a descargarla la próxima vez que se inicie.",
  "preinstalledTools.deleteCancel": "Cancelar",
  "preinstalledTools.deleteDescription":
    "Se liberarán unos {size} GB de espacio en disco.",
  "preinstalledTools.deleteNotice.python":
    "También se eliminarán los paquetes de Python añadidos por el agente.",
  "preinstalledTools.deleteTitle": "¿Eliminar {name}?",
  "preinstalledTools.deletionBlocked":
    "El agente está usando {name}. Inténtalo de nuevo más tarde.",
  "preinstalledTools.description":
    "Estas herramientas están instaladas en este equipo para las tareas con documentos.",
  "preinstalledTools.download": "Descargar",
  "preinstalledTools.downloadInfo": "Descargando {loaded} / {total} MB",
  "preinstalledTools.entryOutOfSync":
    "La configuración se ha guardado, pero aún no se ha aplicado. Inténtalo de nuevo.",
  "preinstalledTools.error.checksum":
    "El archivo descargado está dañado. Inténtalo de nuevo.",
  "preinstalledTools.error.disk-space":
    "No hay suficiente espacio en disco. Se necesitan unos {size} GB libres.",
  "preinstalledTools.error.extract": "Error al extraer. Inténtalo de nuevo.",
  "preinstalledTools.error.interrupted":
    "Descarga interrumpida. Inténtalo de nuevo.",
  "preinstalledTools.error.network":
    "No se puede conectar con el servidor de descarga. Comprueba la red o la configuración del proxy.",
  "preinstalledTools.error.runtime":
    "La herramienta no puede ejecutarse en este equipo. Informa del problema desde Ayuda → Exportar registros.",
  "preinstalledTools.error.unsupported": "Este sistema aún no es compatible.",
  "preinstalledTools.loadFailed":
    "No se pudieron iniciar las herramientas preinstaladas. Reinicia Quin e inténtalo de nuevo. Si el problema continúa, infórmalo desde Ayuda → Exportar registros.",
  "preinstalledTools.loading": "Cargando…",
  "preinstalledTools.phase.checking":
    "Comprobando si la herramienta puede ejecutarse…",
  "preinstalledTools.phase.extracting": "Extrayendo…",
  "preinstalledTools.phase.queued":
    "Esperando a que otras herramientas terminen de prepararse…",
  "preinstalledTools.phase.verifying": "Verificando archivos…",
  "preinstalledTools.purpose.libreoffice":
    "Para convertir documentos a PDF, convertir presentaciones y recalcular fórmulas de hojas de cálculo",
  "preinstalledTools.purpose.pandoc":
    "Lee el contenido de los documentos de Word",
  "preinstalledTools.purpose.poppler":
    "Convierte páginas PDF en imágenes y extrae texto",
  "preinstalledTools.purpose.python":
    "Ejecuta los scripts de los plugins de documentos y proporciona bibliotecas para hojas de cálculo, Word y PDF",
  "preinstalledTools.purpose.qpdf":
    "Divide, combina, cifra y repara archivos PDF",
  "preinstalledTools.readyInfo": "Versión {version} · {size} GB ocupados",
  "preinstalledTools.remoteNotice":
    "Hay un espacio de trabajo remoto abierto. Este cuadro de diálogo gestiona este equipo y no instala herramientas en el dispositivo remoto.",
  "preinstalledTools.retry": "Reintentar",
  "preinstalledTools.sizeInfo":
    "Unos {download} MB de descarga; {installed} GB tras la instalación",
  "preinstalledTools.status.failed": "Error en la preparación",
  "preinstalledTools.status.not-installed": "No instalada",
  "preinstalledTools.status.preparing": "Preparando",
  "preinstalledTools.status.ready": "Lista",
  "preinstalledTools.status.update-available": "Actualización disponible",
  "preinstalledTools.title": "Herramientas preinstaladas",
  "preinstalledTools.unavailable":
    "Esta versión aún no ofrece esta herramienta.",
  "preinstalledTools.update": "Actualizar",
  "preinstalledTools.updateInfo":
    "Versión actual: {current}. La versión {version} requiere descargar unos {download} MB y ocupa {installed} GB una vez instalada.",
  "preview.image.actions": "Acciones de imagen",
  "preview.image.addFailed":
    "No se pudo añadir la imagen. Primero abre un chat editable en este espacio de trabajo.",
  "preview.image.added": "Añadida al chat",
  "preview.image.annotate": "Dibujar",
  "preview.image.copied": "Imagen copiada",
  "preview.image.copy": "Copiar imagen",
  "preview.image.copyFailed":
    "No se pudo copiar la imagen. Comprueba el acceso al portapapeles e inténtalo de nuevo.",
  "preview.image.resetZoom": "Restablecer zoom",
  "project.actions": "Acciones del proyecto",
  "project.add": "Añadir",
  "project.addFolder": "Añadir carpeta al proyecto",
  "project.addHost": "Añadir conexión",
  "project.addRemoteDevice": "Añadir dispositivo remoto…",
  "project.addRemoteProject": "Añadir proyecto remoto",
  "project.addSourceFolder": "Añadir carpeta",
  "project.archived": "Archivados",
  "project.back": "Atrás",
  "project.backToCreate": "Volver a nuevo proyecto",
  "project.browse": "Elegir carpeta",
  "project.browseHint": "Quin puede leer y editar estas carpetas",
  "project.cancel": "Cancelar",
  "project.collapseAll": "Contraer todos los proyectos",
  "project.connect": "Conectar",
  "project.connectAndBrowse": "Conectar y elegir carpeta",
  "project.connectAndBrowseHint":
    "Estado del dispositivo: {status}. Quin se conectará primero.",
  "project.connectionUnavailable":
    "Este dispositivo no está disponible. Vuelve a conectarlo en la configuración.",
  "project.create": "Crear proyecto",
  "project.createTask": "Nueva tarea",
  "project.delete": "Eliminar proyecto",
  "project.description":
    "Agrupa carpetas del mismo host. Las tareas existentes conservan su directorio de trabajo.",
  "project.device": "Dispositivo",
  "project.deviceSettings": "Configuración del dispositivo remoto",
  "project.deviceStatus.connecting": "Conectando",
  "project.deviceStatus.failed": "Error",
  "project.deviceStatus.offline": "Sin conexión",
  "project.deviceStatus.online": "En línea",
  "project.deviceStatus.pending": "Requiere atención",
  "project.edit": "Editar proyecto",
  "project.gitChanges": "Cambios",
  "project.existingOnDeviceAction": "Añadir a la barra lateral",
  "project.existingOnDeviceHint": "¿Ya tienes proyectos en este dispositivo?",
  "project.expandAll": "Expandir todos los proyectos",
  "project.folderPath": "Ruta de la carpeta",
  "project.folders": "Carpetas de origen",
  "project.hasUnread": "El proyecto tiene tareas no leídas",
  "project.hostRemoved":
    "Este dispositivo se quitó de la lista de proyectos. Vuelve a seleccionar un dispositivo.",
  "project.legacySingleRoot": "Carpeta única",
  "project.legacyUpgradeRequired":
    "Actualiza el servidor para crear y editar proyectos",
  "project.local": "Local",
  "project.localDescription": "Edita, ejecuta y prueba archivos en tu equipo",
  "project.manual": "Orden de proyectos",
  "project.name": "Nombre del proyecto",
  "project.new": "Nuevo proyecto",
  "project.next": "Siguiente",
  "project.noExistingProjects":
    "No hay proyectos existentes en este dispositivo",
  "project.noFolders": "Este proyecto no tiene carpetas de origen",
  "project.offline": "Sin conexión",
  "project.pin": "Anclar",
  "project.primary": "Carpeta principal",
  "project.primaryBadge": "Principal",
  "project.primaryRootMissing":
    "La carpeta principal de este proyecto se ha eliminado o movido",
  "project.primaryRootUnavailable":
    "No se puede acceder a la carpeta principal de este proyecto",
  "project.projectOrder": "Orden de proyectos",
  "project.projects": "Proyectos",
  "project.recent": "Actividad reciente",
  "project.remote": "Remoto",
  "project.remoteDescription": "Elige carpetas en un equipo conectado",
  "project.removeEntry": "Quitar de este dispositivo",
  "project.removeFolder": "Quitar carpeta",
  "project.removeHost": "Quitar conexión",
  "project.restore": "Restaurar proyecto",
  "project.restoreDescription":
    "Un proyecto eliminado, {name}, usa las mismas carpetas. ¿Quieres restaurarlo?",
  "project.save": "Guardar",
  "project.selectHost": "Elige una conexión remota",
  "project.setPrimary": "Establecer como principal",
  "project.showMore": "Mostrar más",
  "project.sidebarDataSourceMissing":
    "El plano de datos del proyecto aún no está conectado",
  "project.sort": "Ordenar proyectos",
  "project.switchDevice": "¿Cambiar de dispositivo?",
  "project.switchDeviceDescription":
    "Se borrarán las carpetas seleccionadas. Se conservará el nombre del proyecto.",
  "project.taskOrder": "Orden de tareas",
  "project.tasks": "Tareas",
  "project.thisComputer": "Este equipo",
  "project.timeline": "Cronología",
  "project.trustFolderTitle": "¿Confiar en esta carpeta?",
  "project.trustFoldersAndCreate": "Confiar en las carpetas y crear",
  "project.trustFoldersAndRestore": "Confiar en las carpetas y restaurar",
  "project.trustFoldersDescription":
    "Quin puede leer y editar archivos en estas carpetas y ejecutar comandos dentro de tu configuración de permisos actual. Continúa solo si confías en todas las carpetas de la lista.",
  "project.trustFoldersTitle": "¿Confiar en estas carpetas?",
  "project.type": "Tipo de proyecto",
  "project.unpin": "Desanclar",
  "project.unresolved": "Selecciona un proyecto",
  "project.view": "Filtrar vista",
  "project.viewByProject": "Por proyecto",
  "project.viewRecentlyUpdated": "Actualizados recientemente",
  "project.viewUnread": "No leídos",
  "project.worktrees": "Worktrees",
  "projectManagement.clearSearch": "Borrar búsqueda",
  "projectManagement.clearSelection": "Borrar",
  "projectManagement.column.device": "Dispositivo",
  "projectManagement.column.lastActive": "Última actividad",
  "projectManagement.column.project": "Proyecto",
  "projectManagement.column.sessions": "Sesiones",
  "projectManagement.confirm.cancel": "Cancelar",
  "projectManagement.confirm.data.calculating": "Calculando…",
  "projectManagement.confirm.data.checkpoints": "Puntos de control de archivos",
  "projectManagement.confirm.data.confirm": "Quitar y eliminar {size}",
  "projectManagement.confirm.data.description":
    "Se quitarán de la barra lateral y del selector de proyectos. Las {sessions} de los {count} proyectos de este equipo se eliminarán junto con sus archivos. No se tocan las carpetas del disco.",
  "projectManagement.confirm.data.descriptionOne":
    "Se quitará de la barra lateral y del selector de proyectos. Las {sessions} del proyecto de este equipo se eliminarán junto con sus archivos. No se toca la carpeta del disco.",
  "projectManagement.confirm.data.memory": "Memoria",
  "projectManagement.confirm.data.noRestore":
    "Los {count} proyectos de este equipo no se podrán restaurar después.",
  "projectManagement.confirm.data.noRestoreOne":
    "El proyecto de este equipo no se podrá restaurar después.",
  "projectManagement.confirm.data.notDeleted":
    "No se eliminan: tus carpetas ni los registros de la app.",
  "projectManagement.confirm.data.notDeletedRemote":
    "No se eliminan: tus carpetas, los registros de la app ni los datos en {devices}.",
  "projectManagement.confirm.data.note":
    "Sesiones, archivos de sesión, puntos de control y memoria de los {count} proyectos de este equipo.",
  "projectManagement.confirm.data.noteOne":
    "Sesiones, archivos de sesión, puntos de control y memoria del proyecto de este equipo.",
  "projectManagement.confirm.data.option": "Eliminar también sus datos de Quin",
  "projectManagement.confirm.data.optionOne":
    "Eliminar también sus datos de Quin",
  "projectManagement.confirm.data.sessions": "{count} sesiones y sus archivos",
  "projectManagement.confirm.data.sessionsOne": "1 sesión y sus archivos",
  "projectManagement.confirm.data.title":
    "¿Quitar {count} proyectos y eliminar sus datos?",
  "projectManagement.confirm.data.titleOne":
    "¿Quitar 1 proyecto y eliminar sus datos?",
  "projectManagement.confirm.data.type": "Escribe {word} para confirmar",
  "projectManagement.confirm.data.word": "eliminar",
  "projectManagement.confirm.description":
    "Se quitarán de la barra lateral y del selector de proyectos. Sus sesiones ({sessions}) seguirán en Recientes y en la búsqueda. No se tocan las carpetas del disco.",
  "projectManagement.confirm.descriptionOne":
    "Se quitará de la barra lateral y del selector de proyectos. Sus sesiones ({sessions}) seguirán en Recientes y en la búsqueda. No se toca la carpeta del disco.",
  "projectManagement.confirm.remoteNote":
    "Solo se quitan de este equipo. Se mantienen en {device} para sus otros clientes.",
  "projectManagement.confirm.remoteNoteOne":
    "Solo se quita de este equipo. Se mantiene en {device} para sus otros clientes.",
  "projectManagement.confirm.restoreLocal":
    "Los proyectos de este equipo se pueden restaurar más tarde desde Proyectos quitados en esta página.",
  "projectManagement.confirm.restoreRemote":
    "Para recuperar un proyecto remoto más tarde, vuelve a añadirlo desde su dispositivo.",
  "projectManagement.confirm.title": "¿Quitar {count} proyectos?",
  "projectManagement.confirm.titleOne": "¿Quitar 1 proyecto?",
  "projectManagement.data.deletedToast":
    "Se eliminaron los datos de {count} proyectos · {size} liberados",
  "projectManagement.data.deletedToastOne":
    "Se eliminaron los datos de 1 proyecto · {size} liberados",
  "projectManagement.data.progress": "Eliminando datos de {count} proyectos…",
  "projectManagement.data.progressAmount": "{done} de {total}",
  "projectManagement.data.progressOne": "Eliminando datos de 1 proyecto…",
  "projectManagement.data.removedToast":
    "Se quitaron {count} proyectos · {size} liberados",
  "projectManagement.data.removedToastOne":
    "Se quitó 1 proyecto · {size} liberados",
  "projectManagement.dismiss": "Descartar",
  "projectManagement.empty": "Aún no hay proyectos",
  "projectManagement.failure.purge":
    "No se eliminaron los datos de {count} proyectos: {name} — {reason}",
  "projectManagement.failure.purgeOne":
    "No se eliminaron los datos de 1 proyecto: {name} — {reason}",
  "projectManagement.failure.remove":
    "No se quitaron {count} proyectos: {name} — {reason}",
  "projectManagement.failure.removeOne":
    "No se quitó 1 proyecto: {name} — {reason}",
  "projectManagement.failure.restore": "No se pudo restaurar {name} — {reason}",
  "projectManagement.failure.restoreOne":
    "No se pudo restaurar {name} — {reason}",
  "projectManagement.failure.undo":
    "No se pudieron restaurar {count} proyectos: {name} — {reason}",
  "projectManagement.failure.undoOne":
    "No se pudo restaurar 1 proyecto: {name} — {reason}",
  "projectManagement.filter.all": "Todos los proyectos",
  "projectManagement.filter.unused": "Parecen sin uso · {count}",
  "projectManagement.filterLabel": "Mostrar",
  "projectManagement.intro":
    "Quitar un proyecto lo saca de la barra lateral y del selector de proyectos. Sus sesiones siguen en Recientes y en la búsqueda, y no se toca nada en el disco.",
  "projectManagement.loadFailed": "No se pudieron cargar los proyectos",
  "projectManagement.loading": "Cargando proyectos…",
  "projectManagement.manage": "Gestionar proyectos…",
  "projectManagement.moreRoots": "{count} carpetas más",
  "projectManagement.moreRootsOne": "1 carpeta más",
  "projectManagement.nav": "Gestión de proyectos",
  "projectManagement.never": "Nunca",
  "projectManagement.noResults": "No hay proyectos que coincidan",
  "projectManagement.noUnused": "Ahora mismo no hay nada que parezca sin uso",
  "projectManagement.ofShown": "de {count} mostrados",
  "projectManagement.offline": "Dispositivo sin conexión",
  "projectManagement.pinned": "Fijado",
  "projectManagement.projectsCount": "{count} proyectos",
  "projectManagement.projectsCountOne": "1 proyecto",
  "projectManagement.reason.empty": "Sin sesiones",
  "projectManagement.reason.idle": "Sin uso desde hace {months} meses",
  "projectManagement.reason.missing": "Carpeta ausente",
  "projectManagement.removeOne": "Quitar…",
  "projectManagement.removeSelected": "Quitar {count} proyectos",
  "projectManagement.removeSelectedOne": "Quitar 1 proyecto",
  "projectManagement.removed.title": "Proyectos quitados",
  "projectManagement.removed.when": "Quitado {time}",
  "projectManagement.removedToast": "Se quitaron {count} proyectos",
  "projectManagement.removedToastOne": "Se quitó 1 proyecto",
  "projectManagement.restore": "Restaurar",
  "projectManagement.restoredToast": "Se restauraron {count} proyectos",
  "projectManagement.restoredToastOne": "Se restauró 1 proyecto",
  "projectManagement.retry": "Reintentar",
  "projectManagement.review": "Revisar {count}",
  "projectManagement.rowActions": "Acciones para {name}",
  "projectManagement.search": "Buscar proyectos, carpetas o dispositivos",
  "projectManagement.selectAll": "Seleccionar todo",
  "projectManagement.selectProject": "Seleccionar {name}",
  "projectManagement.selected": "{count} seleccionados",
  "projectManagement.sessionsCount": "{count} sesiones",
  "projectManagement.sessionsCountOne": "1 sesión",
  "projectManagement.showMore": "Mostrar {count} más",
  "projectManagement.sort.lastActive": "Última actividad",
  "projectManagement.sort.name": "Nombre",
  "projectManagement.sort.sessions": "Sesiones",
  "projectManagement.sortLabel": "Ordenar por",
  "projectManagement.suggestion.empty": "{count} no tienen sesiones",
  "projectManagement.suggestion.emptyOne": "1 no tiene sesiones",
  "projectManagement.suggestion.idle":
    "{count} sin uso desde hace más de 90 días",
  "projectManagement.suggestion.idleOne": "1 sin uso desde hace más de 90 días",
  "projectManagement.suggestion.missing": "{count} tienen la carpeta ausente",
  "projectManagement.suggestion.missingOne": "1 tiene la carpeta ausente",
  "projectManagement.suggestion.title": "{count} proyectos parecen sin uso",
  "projectManagement.suggestion.titleOne": "1 proyecto parece sin uso",
  "projectManagement.undo": "Deshacer",
  "projectManagement.unremovable": "Este proyecto no se puede quitar aquí",
  "projectSelector.heroDescription":
    "Elige un espacio de trabajo, retoma donde lo dejaste y mantén la interfaz despejada.",
  "projectSelector.heroTitle": "Abre rápido. Mantén el foco.",
  "purchase.entry.loading": "Cargando planes…",
  "purchase.entry.retry": "No se pudieron cargar los planes. Reintentar",
  "pwa.install.action": "Instalar",
  "pwa.install.description":
    "Instálala como app para abrirla desde tu escritorio y leer lo que ya cargaste cuando estés sin conexión.",
  "pwa.install.dismiss": "Ahora no",
  "pwa.install.iosHint":
    "En Safari, pulsa Compartir → Añadir a pantalla de inicio para instalar.",
  "pwa.install.title": "Instalar Quin Work",
  "pwa.update.action": "Recargar",
  "pwa.update.description":
    "Recarga para aplicarla. Tu sesión actual no se pierde.",
  "pwa.update.dismiss": "Más tarde",
  "pwa.update.title": "Hay una nueva versión disponible",
  "quickPick.command.addBrowserTab": "Añadir pestaña de navegador",
  "quickPick.command.addReviewTab": "Añadir pestaña de revisión",
  "quickPick.command.addTerminalTab": "Añadir pestaña de terminal",
  "quickPick.command.community": "Comunidad",
  "quickPick.command.feedback": "Enviar comentarios",
  "quickPick.command.find": "Buscar tareas",
  "quickPick.command.goBack": "Atrás",
  "quickPick.command.goForward": "Adelante",
  "quickPick.command.login": "Conectar",
  "quickPick.command.logout": "Desconectar",
  "quickPick.command.mcpServers": "Servidores MCP",
  "quickPick.command.myTickets": "Mis comentarios",
  "quickPick.command.newTask": "Nueva tarea",
  "quickPick.command.nextConversation": "Tarea siguiente",
  "quickPick.command.openFile": "Buscar archivos",
  "quickPick.command.openWorkspace": "Abrir espacio de trabajo",
  "quickPick.command.personalization": "Personalización",
  "quickPick.command.previousConversation": "Tarea anterior",
  "quickPick.command.productDocs": "Documentación del producto",
  "quickPick.command.settings": "Configuración",
  "quickPick.command.skills": "Habilidades",
  "quickPick.command.switchThemeToDark": "Cambiar al tema oscuro",
  "quickPick.command.switchThemeToLight": "Cambiar al tema claro",
  "quickPick.command.toggleBrowserPanel":
    "Mostrar u ocultar el panel del navegador",
  "quickPick.command.toggleDiffPanel": "Cambiar al panel de diferencias",
  "quickPick.command.togglePreview": "Mostrar u ocultar la vista previa",
  "quickPick.command.toggleSidePane": "Mostrar u ocultar el panel",
  "quickPick.command.toggleSidebar": "Mostrar u ocultar la barra lateral",
  "quickPick.command.toggleTerminal": "Mostrar u ocultar el terminal",
  "quickPick.commandFailed": "Error del comando: {error}",
  "quickPick.description":
    "Busca y ejecuta los comandos disponibles en este espacio de trabajo.",
  "quickPick.empty": "No hay comandos coincidentes.",
  "quickPick.find.description":
    "Busca mensajes y cambios de archivos en la tarea actual.",
  "quickPick.find.empty.changes": "Escribe para buscar archivos modificados",
  "quickPick.find.empty.conversation": "Escribe para buscar mensajes",
  "quickPick.find.next": "Resultado siguiente",
  "quickPick.find.noResults.changes": "No se encontraron cambios de archivos",
  "quickPick.find.noResults.conversation": "No se encontraron mensajes",
  "quickPick.find.placeholder.changes": "Buscar cambios de archivos...",
  "quickPick.find.placeholder.conversation": "Buscar mensajes...",
  "quickPick.find.previous": "Resultado anterior",
  "quickPick.find.results": "{current} / {total} resultados",
  "quickPick.find.scope.changes": "Buscar cambios de archivos",
  "quickPick.find.scope.conversation": "Buscar mensajes",
  "quickPick.find.scope.tooltip":
    "Cambiar el ámbito de búsqueda entre mensajes y archivos",
  "quickPick.find.title": "Buscar en la tarea",
  "quickPick.placeholder": "Escribe un comando",
  "quickPick.section.app": "Aplicación",
  "quickPick.section.chat": "Chat",
  "quickPick.section.config": "Configuración",
  "quickPick.section.configure": "Configurar",
  "quickPick.section.navigation": "Navegación",
  "quickPick.section.panel": "Paneles",
  "quickPick.section.panels": "Paneles",
  "quickPick.section.recommended": "Recomendados",
  "quickPick.section.suggested": "Sugerencias",
  "quickPick.title": "Paleta de comandos",
  "quin.error.CLAUDE_UNKNOWN_COMMAND":
    "Claude Code no reconoce {command}. Comprueba el nombre del comando o cambia a un agente o skill que lo admita e inténtalo de nuevo.",
  "quin.error.CLAUDE_UNKNOWN_COMMAND_WITH_ARGS":
    "Claude Code no reconoce {command} (args: {args}). Comprueba el nombre del comando o cambia a un agente o skill que lo admita e inténtalo de nuevo.",
  "quin.error.MEDIA_BUDGET_CURRENT_ATTACHMENT_TOO_LARGE":
    "Los adjuntos actuales son demasiado grandes para una sola petición. Quita o comprime adjuntos e inténtalo de nuevo.",
  "quin.error.MEDIA_BUDGET_CURRENT_IMAGE_TOO_LARGE":
    "Las imágenes adjuntas son demasiado grandes. Quita o comprime imágenes e inténtalo de nuevo.",
  "quin.error.MEDIA_BUDGET_CURRENT_VIDEO_TOO_LARGE":
    "Los vídeos adjuntos son demasiado grandes. Quita o comprime vídeos e inténtalo de nuevo.",
  "quin.error.NO_ACTIVE_TASK_OWNER":
    "No hay ningún propietario de tarea activo disponible para esta acción.",
  "quin.error.OWNER_COMMAND_FAILED":
    "El propietario de la tarea no pudo completar esta acción.",
  "quin.error.QUIN_BIGMODEL_TEAM_PLAN_MEMBER_REQUIRED":
    "El modelo actual no está disponible. Comprueba si la cuenta actual se ha añadido a la lista de miembros del proyecto.",
  "quin.error.QUIN_RUNTIME_MODEL_UNAVAILABLE":
    "El modelo actual ya no está disponible. Selecciona un modelo disponible en la lista actual para continuar.",
  "quin.error.STALE_TASK_OWNER_COMMAND":
    "Esta acción pertenece a una ejecución anterior y se ha ignorado.",
  "quin.error.TASK_OWNED_BY_OTHER_HOST":
    "Esta tarea ya se está ejecutando en otra vista conectada.",
  "quin.error.modelSuspiciousEmpty":
    "El modelo no devolvió contenido (a menudo por un token caducado o problemas del plan). Vuelve a enviarlo.",
  "quin.error.providerBusiness.1005":
    "La cuota diaria del plan gratuito se ha agotado. Mejora tu plan para continuar ahora o espera a que se restablezca la cuota.",
  "quin.error.providerBusiness.1006":
    "Tu sesión de inicio ha caducado. Inicia sesión de nuevo.",
  "quin.error.providerBusiness.2007":
    "El servicio ascendente no está disponible temporalmente. Inténtalo más tarde.",
  "quin.error.providerBusiness.3001":
    "Los parámetros de la petición no son válidos. Revisa la entrada e inténtalo de nuevo.",
  "quin.error.providerBusiness.3002":
    "Estás enviando peticiones demasiado rápido. Inténtalo más tarde.",
  "quin.error.providerBusiness.3006":
    "El modelo actual no está incluido en este plan. Cambia a un modelo permitido e inténtalo de nuevo.",
  "quin.error.providerBusiness.3007":
    "La puerta de enlace rechazó la petición en su comprobación de seguridad. Inténtalo más tarde o contacta con soporte.",
  "quin.error.providerBusiness.3008":
    "El sistema está ocupado. Cambia de modelo, mejora tu cuenta o inténtalo más tarde.",
  "quin.error.providerBusiness.3009":
    "El sistema está ocupado. Cambia de modelo, mejora tu cuenta o inténtalo más tarde.",
  "quin.error.providerBusiness.3010":
    "El sistema está ocupado. Cambia de modelo, mejora tu cuenta o inténtalo más tarde.",
  "quin.error.providerBusiness.3102":
    "Esta ejecución superó el tiempo máximo por ejecución. Crea una nueva tarea en horario valle para continuar.",
  "quin.error.providerBusiness.429":
    "Estás enviando peticiones demasiado rápido. Inténtalo más tarde.",
  "quin.initFailed": "No se pudo iniciar el agente de IA",
  "quin.unavailable": "Agente de IA no disponible",
  "remote.action.cancel": "Cancelar conexión",
  "remote.action.confirm-identity": "Usar como nuevo dispositivo",
  "remote.action.connect": "Conectar",
  "remote.action.credentials": "Introducir contraseña",
  "remote.action.details": "Ver detalles",
  "remote.action.disconnect": "Desconectar",
  "remote.action.downgrade-server": "Cambiar el remoto a {version}",
  "remote.action.edit-auth": "Editar contraseña o clave",
  "remote.action.edit-host": "Editar host",
  "remote.action.install": "Instalar y conectar",
  "remote.action.none": "",
  "remote.action.retry": "Reintentar",
  "remote.action.security": "Ver información de seguridad",
  "remote.action.update-desktop": "Actualizar app de escritorio",
  "remote.action.update-server": "Actualizar dispositivo remoto",
  "remote.addAndConnect": "Añadir y conectar",
  "remote.backToConnection": "Volver a la configuración",
  "remote.background.cancel": "Cancelar conexión",
  "remote.background.continue": "Continuar",
  "remote.background.ready": "Conexión completada",
  "remote.background.review": "Ver o resolver",
  "remote.boundaryHint":
    "Las tareas remotas siguen ejecutándose aunque este equipo esté sin conexión.",
  "remote.cancelConnection": "Cancelar conexión",
  "remote.chooseLater": "Elegir más tarde",
  "remote.collapseContinues":
    "Al contraer, la conexión continúa en segundo plano",
  "remote.connect": "Conectar",
  "remote.connectedBanner": "Conectado {device} · {profile} · {version}",
  "remote.connectedConfirmDescription":
    "La conexión remota está lista, pero aún no se ha abierto ningún directorio. Si vuelves atrás o cierras esta ventana ahora, se descartará la sesión remota actual.",
  "remote.connectedConfirmTitle": "¿Salir de esta sesión conectada?",
  "remote.connectedSummary": "Conexión lista: {device}",
  "remote.connecting": "Conectando...",
  "remote.connectingConfirmDescription":
    "La conexión remota todavía está en curso. Si vuelves atrás o cierras esta ventana ahora, se cancelará el intento de conexión actual.",
  "remote.connectingConfirmTitle": "¿Detener la conexión actual?",
  "remote.connectingHint": "Conectando mediante {method}.",
  "remote.connectingStepDescription": "Conectando mediante {method}…",
  "remote.connectingStepTitle": "Establecer conexión",
  "remote.connectingSubtitleConnected":
    "Conectado a {device} · listo para elegir un directorio",
  "remote.connectingSubtitleFailed":
    "Error de conexión · reintenta o ajusta la configuración y vuelve a intentarlo",
  "remote.connectingSubtitleUpdating": "Actualizando el servidor remoto",
  "remote.connectionCancelled": "Cancelada",
  "remote.connectionLog": "Registro de conexión",
  "remote.connectionLogEmpty": "esperando la salida de la conexión...",
  "remote.connectionLogLines": "{count} línea(s)",
  "remote.connectionType": "Tipo de conexión",
  "remote.continueInBackground": "Continuar en segundo plano",
  "remote.conversation.draft": "Borrador sin enviar",
  "remote.conversation.placeholder":
    "Dispositivo desconectado. Vuelve a conectarte para continuar esta conversación.",
  "remote.conversation.reconnect": "Volver a conectar",
  "remote.conversation.sendUnavailable":
    "Dispositivo desconectado. No se pueden enviar mensajes.",
  "remote.conversation.tasksContinue":
    "Las tareas que ya se están ejecutando en el dispositivo continuarán.",
  "remote.conversation.unavailable":
    "Vuelve a conectarte para seguir trabajando.",
  "remote.copyLog": "Copiar registros",
  "remote.description":
    "Conéctate a un espacio de trabajo remoto por SSH, Server, WSL o Docker y luego elige un directorio en la ventana actual.",
  "remote.deviceChat": "Chatear en este dispositivo",
  "remote.deviceConnectChat": "Conectar y chatear",
  "remote.deviceIdentify": "Conectar",
  "remote.deviceReconnect": "Conectar",
  "remote.deviceReinstall": "Reinstalar y conectar",
  "remote.deviceStepDescription":
    "Elige una conexión guardada o añade una nueva.",
  "remote.deviceStepTitle": "Conectar de forma remota",
  "remote.directServer": "Servidor directo",
  "remote.directory.willOpen": "Se abrirá {path}",
  "remote.dismissBoundaryHint": "Descartar sugerencia",
  "remote.downgradeConfirm": "Cambiar",
  "remote.downgradeConfirmDescription":
    "El servicio remoto de Quin cambiará de {current} a {version}, la misma versión que esta app de escritorio. Los dispositivos que aún usen la app de escritorio más reciente deberán volver a actualizar el remoto al conectarse. Es posible que la versión anterior no muestre por completo el contenido escrito por la versión más reciente.",
  "remote.downgradeConfirmTitle": "¿Cambiar el remoto a {version}?",
  "remote.downgradedHint":
    "Una app de escritorio anterior cambió este remoto de {from} a la versión actual. El remoto solo se actualizará cuando lo confirmes.",
  "remote.error.authentication": "Error de autenticación SSH",
  "remote.error.authentication.reason":
    "Comprueba tu nombre de usuario SSH, contraseña o clave privada y vuelve a intentarlo.",
  "remote.error.authenticationUnsupported":
    "El servidor requiere verificación adicional",
  "remote.error.authenticationUnsupported.reason":
    "Después de la contraseña, este servidor solicita una verificación adicional (por ejemplo, un código de un solo uso). Solo se admite el inicio de sesión con contraseña, clave privada y agente SSH. Usa una clave privada en su lugar.",
  "remote.error.bindCanceled":
    "Se canceló la vinculación del espacio de trabajo remoto.",
  "remote.error.bindCanceled.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.bindSessionMissing":
    "La sesión del espacio de trabajo remoto ya no está disponible. Reconecta e inténtalo de nuevo.",
  "remote.error.bindSessionMissing.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.connectionCanceled": "Conexión cancelada",
  "remote.error.connectionCanceled.reason":
    "Se canceló la conexión. Puedes volver a conectarte en cualquier momento.",
  "remote.error.connectionClosed": "Se cerró la conexión remota",
  "remote.error.connectionClosed.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.connectionTimeout": "Se agotó el tiempo de conexión",
  "remote.error.connectionTimeout.docker":
    "Se agotó el tiempo de conexión con el contenedor",
  "remote.error.connectionTimeout.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.connectionTimeout.reason":
    "El dispositivo no respondió a tiempo. Comprueba tu conexión y vuelve a intentarlo.",
  "remote.error.connectionTimeout.wsl":
    "Se agotó el tiempo de conexión con WSL",
  "remote.error.connectionTimeout.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.credentialsRequired":
    "No hay ninguna contraseña SSH ni clave privada utilizable. Vuelve a la configuración para añadir una.",
  "remote.error.credentialsRequired.reason":
    "Introduce la contraseña o la frase de contraseña de la clave para esta conexión.",
  "remote.error.details": "Detalles",
  "remote.error.downloadFailed": "Error en la descarga",
  "remote.error.downloadFailed.reason":
    "No se pudo descargar el paquete de instalación. Comprueba tu conexión y vuelve a intentarlo.",
  "remote.error.hostKeyChanged": "La identidad del host ha cambiado",
  "remote.error.hostKeyChanged.reason":
    "La identidad del dispositivo no coincide con el registro guardado. Verifícala con tu administrador antes de actualizar tus hosts conocidos.",
  "remote.error.hostNotFound": "No se encontró el host",
  "remote.error.hostNotFound.docker": "No se encontró el contenedor",
  "remote.error.hostNotFound.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.hostNotFound.reason":
    "Comprueba el nombre de host o prueba con una dirección IP.",
  "remote.error.hostNotFound.wsl": "No se encontró la distribución",
  "remote.error.hostNotFound.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.hostUnreachable": "No se puede conectar al host",
  "remote.error.hostUnreachable.docker": "No se puede acceder al contenedor",
  "remote.error.hostUnreachable.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.hostUnreachable.reason":
    "Comprueba la dirección y el puerto del dispositivo, y asegúrate de que esté encendido y accesible.",
  "remote.error.hostUnreachable.wsl":
    "No se puede acceder a la distribución de WSL",
  "remote.error.hostUnreachable.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.installFailed": "Falló la instalación remota",
  "remote.error.installFailed.docker": "Error al instalar en el contenedor",
  "remote.error.installFailed.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.installFailed.reason":
    "La instalación no se completó. Consulta los detalles y vuelve a intentarlo.",
  "remote.error.installFailed.wsl": "Error al instalar en la distribución",
  "remote.error.installFailed.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.permissionDenied": "Permiso de escritura remota denegado",
  "remote.error.permissionDenied.docker":
    "Sin permiso de escritura en el contenedor",
  "remote.error.permissionDenied.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.permissionDenied.reason":
    "El usuario actual no puede escribir en el directorio de instalación. Comprueba sus permisos.",
  "remote.error.permissionDenied.wsl":
    "Sin permiso de escritura en la distribución",
  "remote.error.permissionDenied.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.platformUnsupported":
    "El sistema de este dispositivo no es compatible",
  "remote.error.platformUnsupported.reason":
    "Las conexiones remotas son compatibles con Linux y macOS en x64 y arm64. En Windows, conéctate a través de WSL o usa un dispositivo Linux.",
  "remote.error.preflightFailed": "Falló la comprobación del entorno remoto",
  "remote.error.preflightFailed.docker":
    "Error en la comprobación del entorno del contenedor",
  "remote.error.preflightFailed.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.preflightFailed.reason":
    "El dispositivo no cumple los requisitos de instalación. Consulta los detalles.",
  "remote.error.preflightFailed.wsl":
    "Error en la comprobación del entorno de la distribución",
  "remote.error.preflightFailed.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.recoveryBudgetExhausted":
    "La recuperación automática se detuvo tras {attempt}/{limit} intentos. Reconecta manualmente para volver a intentarlo.",
  "remote.error.recoveryBudgetExhausted.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.retryableHint": "Puedes volver a intentarlo más tarde.",
  "remote.error.retryableHint.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.sourceServerControlUnresponsive":
    "El servicio remoto no responde",
  "remote.error.sourceServerControlUnresponsive.reason":
    "El servicio remoto no respondió a la solicitud. Inicia sesión en el dispositivo para revisarlo y vuelve a intentarlo.",
  "remote.error.sourceServerDowngradeUnconfirmed":
    "El dispositivo remoto se actualizó a una versión más reciente. Esta operación no lo revirtió a una versión anterior.",
  "remote.error.sourceServerDowngradeUnconfirmed.reason":
    "Vuelve a conectarte para leer la versión más reciente del dispositivo remoto.",
  "remote.error.sourceServerIdentityChangePending":
    "La identidad del destino de conexión ha cambiado. Confirma si quieres usarlo como un dispositivo nuevo.",
  "remote.error.sourceServerIdentityChangePending.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.sourceServerInstallRequired":
    "Quin Server no está instalado en el dispositivo remoto. Confirma la instalación para continuar.",
  "remote.error.sourceServerInstallRequired.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.sourceServerRunningTasks":
    "El dispositivo remoto aún tiene tareas en ejecución. Espera a que terminen o confirma una actualización forzada.",
  "remote.error.sourceServerRunningTasks.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.sourceServerStopFailed": "El servicio remoto no se detuvo",
  "remote.error.sourceServerStopFailed.reason":
    "El servicio remoto no se cerró correctamente. Vuelve a intentarlo más tarde o inicia sesión en el dispositivo para revisarlo.",
  "remote.error.sourceServerUpgradeRequired":
    "El dispositivo remoto no es compatible con esta versión de Quin Desktop y debe actualizarse.",
  "remote.error.sourceServerUpgradeRequired.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.spaceInsufficient":
    "No hay suficiente espacio en el dispositivo remoto",
  "remote.error.spaceInsufficient.docker":
    "El contenedor no tiene espacio suficiente",
  "remote.error.spaceInsufficient.docker.reason":
    "Asegúrate de que el contenedor exista y esté en ejecución.",
  "remote.error.spaceInsufficient.reason":
    "Libera espacio en el disco del dispositivo y vuelve a intentarlo.",
  "remote.error.spaceInsufficient.wsl":
    "La distribución no tiene espacio suficiente",
  "remote.error.spaceInsufficient.wsl.reason":
    "Asegúrate de que la distribución esté instalada y pueda iniciarse.",
  "remote.error.unknown": "Error de conexión",
  "remote.error.unknown.reason":
    "No se puede conectar. Vuelve a intentarlo o consulta los detalles.",
  "remote.error.uploadFailed": "Error en la subida",
  "remote.error.uploadFailed.reason":
    "No se pudo enviar el paquete de instalación al dispositivo. Comprueba tu conexión y vuelve a intentarlo.",
  "remote.error.workspaceConfigConflict":
    "Este directorio remoto contiene conflictos de configuración que no se pueden fusionar automáticamente.",
  "remote.error.workspaceConfigConflict.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.workspaceDirectoryUnavailable":
    "El directorio del proyecto remoto no existe, no es una carpeta o no se puede acceder a él. Revisa el directorio y los permisos, e inténtalo de nuevo.",
  "remote.error.workspaceDirectoryUnavailable.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.workspaceDirectoryUnresponsive":
    "El dispositivo remoto no respondió durante 30 segundos al leer la carpeta del proyecto",
  "remote.error.workspaceDirectoryUnresponsive.reason":
    "Si el dispositivo remoto es un Mac, comprueba si aparece en él una solicitud de acceso a la carpeta. Si la carpeta está en una unidad de red o externa, asegúrate de que la unidad esté disponible. Después, vuelve a intentarlo.",
  "remote.error.workspaceMigrationPlanDiverged":
    "Apareció una nueva identidad de espacio de trabajo mientras la migración estaba en pausa. Revisa el informe de migración antes de reintentar.",
  "remote.error.workspaceMigrationPlanDiverged.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.workspaceSessionGenerationChanged":
    "La base de datos de sesiones cambió mientras la migración estaba en pausa. Restaura la generación registrada antes de reintentar.",
  "remote.error.workspaceSessionGenerationChanged.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.error.workspaceTaskIdentityConflict":
    "Este directorio remoto contiene conflictos de identidad de tareas que no se pueden fusionar automáticamente.",
  "remote.error.workspaceTaskIdentityConflict.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "remote.errorPanel.uploadFailedHint":
    "Si el servidor de destino tiene acceso a internet, «Descargar en el servidor remoto» suele ser más rápido.",
  "remote.errorPanel.uploadFailedTitle": "Error al subir los recursos",
  "remote.errorRetry": "Reintentar",
  "remote.goToDirectory": "Ir a elegir directorio",
  "remote.history.empty": "No hay conexiones guardadas que coincidan",
  "remote.infoUnavailable": "No disponible",
  "remote.installLocation": "Ubicación de instalación",
  "remote.installSize": "Tamaño del paquete de instalación",
  "remote.installTarget": "Cuenta de destino",
  "remote.installVersion": "Versión a instalar",
  "remote.kind.docker": "Docker",
  "remote.kind.docker.wizardDescription": "Contenedor local",
  "remote.kind.server": "Servidor",
  "remote.kind.server.note":
    "Servidor (conexión directa a un servicio de Quin en ejecución) solo se muestra en compilaciones de desarrollo.",
  "remote.kind.server.wizardDescription": "Servicio de Quin Work en ejecución",
  "remote.kind.ssh": "SSH",
  "remote.kind.ssh.wizardDescription": "Host remoto",
  "remote.kind.wsl": "WSL",
  "remote.kind.wsl.wizardDescription": "Subsistema de Windows para Linux",
  "remote.kindStepDescription":
    "Elige cómo quieres acceder a este espacio de trabajo y sigue con los ajustes de conexión correspondientes.",
  "remote.kindStepTitle": "Elige el método",
  "remote.leaveConnectedSession": "Salir de la sesión",
  "remote.link.deviceHint":
    "Los detalles del dispositivo aparecerán tras conectar",
  "remote.link.devicePending": "Dispositivo remoto",
  "remote.link.local": "Este dispositivo",
  "remote.link.localVersion": "Quin v{version}",
  "remote.log.dockerTarget": "Contenedor Docker de destino: {container}",
  "remote.log.prepare":
    "Parámetros del asistente validados. Preparando la solicitud de conexión.",
  "remote.log.requestingSession":
    "Solicitando al proceso anfitrión que cree una sesión remota...",
  "remote.log.sessionReady":
    "Sesión remota creada correctamente. Ahora puedes elegir un directorio.",
  "remote.log.sshTarget": "Destino SSH: {username}@{host}:{port}",
  "remote.manage": "Gestionar",
  "remote.methods": "Método de conexión",
  "remote.minimize": "Contraer — la conexión continuará",
  "remote.minimized.connecting": "Conectando con {device}…",
  "remote.minimized.device": "Continúa eligiendo un dispositivo",
  "remote.minimized.directory": "Elige un directorio en {device}",
  "remote.minimized.failed": "Error al conectar con {device}",
  "remote.minimized.kind": "Continúa eligiendo un dispositivo",
  "remote.minimized.resume": "Haz clic para reanudar el asistente de conexión",
  "remote.minimized.settings": "Continúa configurando la conexión",
  "remote.minimized.waiting": "Esperando confirmación o información",
  "remote.openWorkspaceHere": "Abrir espacio de trabajo aquí",
  "remote.optionsLoadFailed":
    "No se pudieron cargar las opciones del entorno de ejecución local. Aún puedes introducir los valores manualmente.",
  "remote.phase.channel": "Conectar al dispositivo",
  "remote.phase.channel.docker": "Conectando al contenedor",
  "remote.phase.channel.ssh": "Conectando al host SSH",
  "remote.phase.channel.wsl": "Iniciando y conectando a la distribución",
  "remote.phase.deploy": "Instalar Quin Server",
  "remote.phase.handshake": "Iniciar y comprobar compatibilidad",
  "remote.phase.identify": "Identificar dispositivo",
  "remote.phase.workspace": "Abrir carpeta del proyecto",
  "remote.phaseSub.channelEstablished": "Conectado al dispositivo",
  "remote.phaseSub.channelEstablished.docker": "Conectado al contenedor",
  "remote.phaseSub.channelEstablished.ssh": "Conectado al host SSH",
  "remote.phaseSub.channelEstablished.wsl": "Conectado a la distribución",
  "remote.phaseSub.deploySkipped":
    "El remoto ya está en v{version} · despliegue omitido",
  "remote.phaseSub.deployUploading": "Subiendo {file} · {sent} / {total}",
  "remote.phaseSub.deployWaitingConfirm":
    "Esperando confirmación de instalación…",
  "remote.phaseSub.downloading": "Descargando el paquete de instalación",
  "remote.phaseSub.extracting": "Extrayendo archivos del servidor",
  "remote.phaseSub.handshakeDone": "systemd --user · puerto {port}",
  "remote.phaseSub.identifyExisting": "Conectado al dispositivo {device}",
  "remote.phaseSub.identifyNew": "Dispositivo nuevo · Quin Server no instalado",
  "remote.phaseSub.installed": "Instalado; iniciando la conexión",
  "remote.phaseSub.readyOnline":
    "Dispositivo en línea; historial de espacios de trabajo listo",
  "remote.phaseSub.restarting": "Reiniciando el servidor remoto",
  "remote.phaseSub.uploadFailed": "Error de instalación: {reason}",
  "remote.phaseSub.uploading": "Subiendo el paquete",
  "remote.phaseSub.verifyingArchive": "Verificando el paquete",
  "remote.phaseSub.verifyingFiles": "Verificando archivos del servidor",
  "remote.phaseSub.workspaceReading": "Leyendo {path}",
  "remote.progress.copied": "Copiado",
  "remote.progress.copyError": "Copiar detalles del error",
  "remote.progress.elapsedMinutesSeconds":
    "{minutes} min {seconds} s transcurridos",
  "remote.progress.elapsedSeconds": "{seconds} s transcurridos",
  "remote.progress.step": "Paso {current}/{total}",
  "remote.quickOpen": "Apertura rápida",
  "remote.quickOpenWithHistory":
    "Apertura rápida: espacios de trabajo recientes y remotos conocidos",
  "remote.recentDirectories": "Recientes",
  "remote.recognizedDevice": "Conectado al dispositivo {device}",
  "remote.recognizedDeviceBody":
    "Esta conexión ({profile}) está lista; el historial de tareas y espacios de trabajo no cambia.",
  "remote.remoteRecord": "Registro remoto",
  "remote.renameDevice": "Nombre del dispositivo",
  "remote.renameDeviceHint":
    "Ponle un nombre fácil de recordar en la primera conexión; puedes cambiarlo en cualquier momento en Configuración · Dispositivos remotos",
  "remote.renameFailed": "No se pudo guardar. Vuelve a intentarlo.",
  "remote.renameSaved": "Guardado",
  "remote.retryConnection": "Reintentar conexión",
  "remote.reusedConnection":
    "Este dispositivo ya está conectado a través de {connection}. Se está usando la conexión existente.",
  "remote.runningTasksUnavailable":
    "El dispositivo no proporcionó una lista de tareas. Forzar la actualización interrumpirá las tareas en ejecución.",
  "remote.selectDirectoryDescription":
    "Elige qué directorio abrir en esta ventana cuando la conexión remota esté lista.",
  "remote.selectDirectoryTitle": "Elegir directorio",
  "remote.selectedMethod": "Método seleccionado",
  "remote.selection.aliases": "Hosts de la configuración SSH",
  "remote.selection.back": "Volver a la lista",
  "remote.selection.connect": "Conectar",
  "remote.selection.docker": "Contenedores en ejecución",
  "remote.selection.empty":
    "No hay dispositivos coincidentes. Crea una conexión abajo.",
  "remote.selection.keyboard":
    "Tab / ↑↓ para seleccionar · Enter para conectar · Haz clic en un directorio reciente para abrirlo",
  "remote.selection.new.docker": "Introducir Docker manualmente",
  "remote.selection.new.server": "Servidor de desarrollo",
  "remote.selection.new.ssh": "Nueva conexión SSH",
  "remote.selection.new.wsl": "Introducir WSL manualmente",
  "remote.selection.saved": "Dispositivos guardados",
  "remote.selection.search": "Buscar dispositivos, hosts o contenedores",
  "remote.selection.step": "Seleccionar dispositivo",
  "remote.selection.wsl": "Distribuciones de WSL",
  "remote.settingsStepDescription":
    "Introduce los datos necesarios para tu conexión {method} y así podremos preparar la sesión remota.",
  "remote.settingsStepTitle": "Nueva conexión",
  "remote.sourceServerBoundaryDescription":
    "Las tareas remotas siguen ejecutándose aunque cierres Quin o suspendas tu ordenador.",
  "remote.sourceServerBoundaryEyebrow": "Nueva conexión remota",
  "remote.sourceServerBoundaryLocalDevice": "Este equipo",
  "remote.sourceServerBoundaryLocalStatus": "Suspendido / cerrado",
  "remote.sourceServerBoundaryRemoteStatus": "Siguen en ejecución",
  "remote.sourceServerBoundaryRemoteTask": "Tareas remotas",
  "remote.sourceServerBoundaryTitle":
    "Local sin conexión, las tareas siguen en ejecución",
  "remote.sourceServerInstallCancelled":
    "Instalación cancelada. Puedes reintentarlo cuando quieras.",
  "remote.sourceServerInstallConfirm": "Instalar y continuar",
  "remote.sourceServerInstallDescription":
    "Quin subirá la versión correspondiente, la instalará en ~/.quin/server e iniciará el servicio remoto. Se conservarán los archivos remotos heredados existentes.",
  "remote.sourceServerInstallTitle": "Es necesario instalar Quin Server",
  "remote.startConnection": "Establecer conexión",
  "remote.status.connected": "Conectado",
  "remote.status.connecting": "Conectando",
  "remote.status.failed": "Error de conexión",
  "remote.status.needsCredentials": "Se requiere contraseña",
  "remote.status.needsIdentity": "Confirmar nuevo dispositivo",
  "remote.status.needsInstall": "Requiere instalación",
  "remote.status.needsUpdate": "Requiere actualización",
  "remote.status.offline": "No conectado",
  "remote.status.online": "Conectado",
  "remote.status.pending": "Requiere atención",
  "remote.status.updating": "Actualizando",
  "remote.step.connect": "Conectar",
  "remote.step.connecting": "Conectando",
  "remote.step.directory": "Elegir directorio",
  "remote.step.kind": "Elige el método",
  "remote.step.selectDirectory": "Elige el directorio",
  "remote.step.settings": "Rellena los ajustes",
  "remote.stopConnecting": "Detener conexión",
  "remote.success": "Conectado. Elige un directorio para continuar.",
  "remote.syncAll": "Sincronizar todo",
  "remote.syncMcp": "Sincronizar configuración de MCP",
  "remote.syncPlugins": "Sincronizar plugins",
  "remote.syncSkills": "Sincronizar habilidades con este dispositivo",
  "remote.title": "Conectar un entorno remoto",
  "remote.transferTimeRemaining": "Quedan unos {seconds} s",
  "remote.runningTask.worktreeCreating": "Creando worktree",
  "remote.runningTask.worktreeRemoving": "Eliminando worktree",
  "remote.transferTimeUnknown": "Estimando el tiempo restante",
  "remote.trigger": "Conexión remota",
  "remote.useRemoteDownload": "Descargar directamente en el dispositivo",
  "remote.wizard": "Conexión remota",
  "remoteConnection.feedback": "Comentarios",
  "remoteSync.action.clear": "Borrar selección",
  "remoteSync.action.close": "Cerrar",
  "remoteSync.action.connect": "Conectar",
  "remoteSync.action.connecting": "Conectando…",
  "remoteSync.action.migrate": "Migrar datos",
  "remoteSync.action.open": "Sincronizar configuración",
  "remoteSync.action.pushAll": "Enviar todo",
  "remoteSync.action.pushCategory": "Enviar {category}",
  "remoteSync.action.retry": "Reintentar",
  "remoteSync.action.stop": "Detener",
  "remoteSync.action.transferAgain": "Sincronizar de nuevo",
  "remoteSync.action.transferredAll": "Todo sincronizado",
  "remoteSync.action.transferring": "Sincronizando…",
  "remoteSync.action.transferringAll": "Sincronizando todo…",
  "remoteSync.blocked.compatDirectory":
    "El elemento remoto está en el directorio de compatibilidad ~/.agents y no se puede sobrescribir",
  "remoteSync.blocked.containsSymlink":
    "Contiene un enlace simbólico y no se puede sincronizar",
  "remoteSync.blocked.crossMarketplaceDependency":
    "Depende de un plugin de otro marketplace. La replicación no admite dependencias entre marketplaces",
  "remoteSync.blocked.externalDirectory":
    "El plugin remoto con el mismo nombre está fuera de ~/.quin/plugins (por ejemplo, un checkout de desarrollo) y no se puede actualizar",
  "remoteSync.blocked.remoteLatestMismatch":
    "La versión más reciente del origen remoto difiere de la versión de este dispositivo",
  "remoteSync.blocked.sizeLimit":
    "Supera el límite de tamaño y no se puede sincronizar",
  "remoteSync.blocked.sourceRemoved":
    "El origen se eliminó y no se puede sincronizar",
  "remoteSync.blocked.targetCompatConfig":
    "El dispositivo remoto usa la configuración de compatibilidad ~/.agents; el envío la desactivaría",
  "remoteSync.blocked.targetSymlink":
    "El elemento remoto es un enlace simbólico y no se puede sobrescribir",
  "remoteSync.blocked.unsupportedSource":
    "Este tipo de origen no se puede sincronizar",
  "remoteSync.category.commands": "Comandos",
  "remoteSync.category.empty":
    "No hay elementos en este dispositivo para sincronizar",
  "remoteSync.category.hooks": "Hooks",
  "remoteSync.category.loadFailed": "Error al cargar: {error}",
  "remoteSync.category.mcp": "Servidores MCP",
  "remoteSync.category.overview": "Resumen",
  "remoteSync.category.plugins": "Plugins",
  "remoteSync.category.providers": "Proveedores de modelos",
  "remoteSync.category.providers.warning":
    "La configuración de modelos de este dispositivo es la fuente de referencia y se sincroniza automáticamente con el remoto después de guardar. Las claves de API y el estado de inicio de sesión se sincronizan con ella.",
  "remoteSync.category.skills": "Habilidades",
  "remoteSync.category.subagents": "Subagentes",
  "remoteSync.dependency.groupSeparator": "; ",
  "remoteSync.dependency.missingMcp": "Falta MCP en el remoto: {names}",
  "remoteSync.dependency.missingSkills":
    "Faltan habilidades en el remoto: {names}",
  "remoteSync.dependency.nameSeparator": ", ",
  "remoteSync.description":
    "Sincroniza la configuración local con dispositivos remotos.",
  "remoteSync.device.lastSynced": "Sincronizado {time}",
  "remoteSync.device.lastSynced.today": "Sincronizado hoy a las {time}",
  "remoteSync.device.neverSynced": "Aún no sincronizado",
  "remoteSync.device.status.connecting": "Conectando…",
  "remoteSync.device.status.failed": "La última sincronización falló",
  "remoteSync.device.status.offline": "No conectado",
  "remoteSync.device.status.online": "Conectado",
  "remoteSync.dialog.categories": "Contenido de sincronización",
  "remoteSync.dialog.minimize": "Minimizar; la sincronización continúa",
  "remoteSync.dialog.offline":
    "El dispositivo está sin conexión, por lo que las acciones están desactivadas. La lista se actualizará automáticamente cuando el dispositivo vuelva a estar en línea.",
  "remoteSync.dialog.title": "Sincronización de datos",
  "remoteSync.difference.changes": "{count} cambios",
  "remoteSync.difference.matching": "Idéntico",
  "remoteSync.empty.connect": "Conectar dispositivo remoto",
  "remoteSync.empty.description":
    "Conecta un dispositivo SSH, WSL o Docker para enviar la configuración de este dispositivo a su directorio ~/.quin.",
  "remoteSync.empty.title": "No hay dispositivos conectados",
  "remoteSync.error.offline":
    "El dispositivo se desconectó durante el envío. El envío no se completó.",
  "remoteSync.error.preflightTimeout":
    "Se agotó el tiempo al comprobar el acceso de escritura remoto. No se escribió nada.",
  "remoteSync.error.pushFailed": "Error al enviar: {error}",
  "remoteSync.item.conflict":
    "El elemento remoto cambió. Actualiza e inténtalo de nuevo.",
  "remoteSync.item.failed": "Error de sincronización: {error}",
  "remoteSync.item.stopped": "Detenido",
  "remoteSync.item.unknownError": "Error desconocido",
  "remoteSync.minimized.failed":
    "La sincronización requiere atención. Haz clic para ver",
  "remoteSync.minimized.finished":
    "Sincronización finalizada. Haz clic para ver los resultados",
  "remoteSync.minimized.pushing": "Sincronizando… Haz clic para ver",
  "remoteSync.minimized.restore": "Haz clic para restaurar la sincronización",
  "remoteSync.operation.difference": "Diferencia",
  "remoteSync.operation.push": "Enviar",
  "remoteSync.operation.synced": "Sincronizado",
  "remoteSync.operation.update": "Actualizar",
  "remoteSync.overview.autoSync": "Sincronización automática",
  "remoteSync.overview.column.category": "Categoría",
  "remoteSync.overview.column.local": "Local",
  "remoteSync.overview.column.remote": "Remoto",
  "remoteSync.overview.description":
    "Revisa las diferencias de configuración entre este dispositivo y el destino.",
  "remoteSync.overview.loadFailed": "Error al cargar",
  "remoteSync.overview.loading": "Cargando…",
  "remoteSync.overview.syncFailed": "Error de sincronización",
  "remoteSync.providers.apiKey": "Clave de API {key}",
  "remoteSync.providers.empty":
    "No hay proveedores de modelos personalizados en este dispositivo",
  "remoteSync.providers.error.capabilityUnavailable":
    "La versión remota no admite la sincronización de la configuración de modelos",
  "remoteSync.providers.error.hostExecutionFailed":
    "No se pudo ejecutar la sincronización en este dispositivo",
  "remoteSync.providers.error.sessionUnavailable":
    "La conexión remota ya no está disponible",
  "remoteSync.providers.error.sourceReadFailed":
    "No se pudo leer la configuración de modelos local",
  "remoteSync.providers.error.targetApplyFailed":
    "El dispositivo remoto no pudo aplicar la configuración",
  "remoteSync.providers.error.targetCallFailed":
    "No se pudo acceder al servicio de sincronización remoto",
  "remoteSync.providers.error.targetCommitFailed":
    "El dispositivo remoto no pudo registrar el resultado de la sincronización",
  "remoteSync.providers.error.targetRefreshFailed":
    "El dispositivo remoto no pudo recargar la configuración de modelos",
  "remoteSync.providers.error.targetWriteFailed":
    "El dispositivo remoto no pudo escribir la configuración",
  "remoteSync.providers.error.unknown": "Error desconocido",
  "remoteSync.providers.status.failed":
    "La sincronización automática falló {time}: {reason}",
  "remoteSync.providers.status.loadFailed":
    "No se pudo leer el estado de la sincronización automática",
  "remoteSync.providers.status.never":
    "Aún no se ha sincronizado automáticamente",
  "remoteSync.providers.status.noLane":
    "Se sincroniza automáticamente después de abrir un proyecto en este dispositivo",
  "remoteSync.providers.status.running": "Sincronizando automáticamente…",
  "remoteSync.providers.status.success": "Sincronizado automáticamente {time}",
  "remoteSync.rules.description":
    "Solo añade o actualiza elementos. Se conserva el contenido que solo existe en el remoto.",
  "remoteSync.rules.title": "Reglas de sincronización",
  "remoteSync.selection.empty": "No hay elementos seleccionados",
  "remoteSync.selection.failed": "{count} con errores",
  "remoteSync.selection.selectAll": "Seleccionar todo",
  "remoteSync.selection.summary": "{count} elementos para sincronizar",
  "remoteSync.title": "Sincronización de datos",
  "remoteSync.version.contentDiffers": "El contenido es diferente",
  "remoteSync.version.pushSourceOlder": "La versión local es más antigua",
  "resourceManager.appUsage": "Quin",
  "resourceManager.category.base": "Servicios base",
  "resourceManager.category.builtinPlugin": "Plugins integrados",
  "resourceManager.category.communityPlugin": "Plugins de la comunidad",
  "resourceManager.category.task": "Procesos de tareas",
  "resourceManager.column.pid": "PID",
  "resourceManager.column.process": "Proceso",
  "resourceManager.cpu": "CPU",
  "resourceManager.empty": "No hay procesos",
  "resourceManager.loading": "Leyendo el uso de recursos...",
  "resourceManager.memory": "Memoria",
  "resourceManager.network": "Red",
  "resourceManager.network.clear": "Borrar",
  "resourceManager.network.count":
    "{count} solicitudes · {dropped} descartadas o eliminadas",
  "resourceManager.network.description":
    "Registra las solicitudes de las aplicaciones locales mientras esta ventana está abierta. Conserva las 1000 más recientes.",
  "resourceManager.network.empty": "Esperando nuevas solicitudes de red…",
  "resourceManager.network.filter": "Filtrar por URL, proceso, PID o método",
  "resourceManager.network.method": "Método",
  "resourceManager.network.next": "Siguiente",
  "resourceManager.network.noMatches": "No hay solicitudes coincidentes",
  "resourceManager.network.previous": "Anterior",
  "resourceManager.network.process": "Proceso / PID",
  "resourceManager.network.time": "Hora",
  "resourceManager.network.unavailable":
    "Las solicitudes de red no están disponibles",
  "resourceManager.processCount": "{count} procesos",
  "resourceManager.sampling": "Recopilando métricas",
  "resourceManager.storage": "Almacenamiento",
  "resourceManager.storage.category.backups": "Copias de seguridad",
  "resourceManager.storage.category.config":
    "Configuración, credenciales y espacio de trabajo",
  "resourceManager.storage.category.devTraces": "Trazas de desarrollo",
  "resourceManager.storage.category.exports":
    "Exportaciones y paquetes de comentarios",
  "resourceManager.storage.category.logs": "Registros e informes de fallos",
  "resourceManager.storage.category.modelTrajectory":
    "Trayectorias de llamadas al modelo",
  "resourceManager.storage.category.other": "Otros",
  "resourceManager.storage.category.runtimes":
    "Entornos de ejecución de agentes y plugins",
  "resourceManager.storage.category.sessionStore": "Sesiones y bases de datos",
  "resourceManager.storage.category.subagentTranscripts":
    "Transcripciones de subagentes",
  "resourceManager.storage.category.toolOutputs":
    "Salidas de herramientas y cachés temporales",
  "resourceManager.storage.categoryDescription.backups":
    "Copias de la base de datos y de la configuración creadas antes de actualizaciones o migraciones.",
  "resourceManager.storage.categoryDescription.config":
    "Configuración, credenciales, memorias y archivos del espacio de trabajo predeterminado.",
  "resourceManager.storage.categoryDescription.devTraces":
    "Capturas de protocolo de desarrollo y directorios de diagnóstico retirados.",
  "resourceManager.storage.categoryDescription.exports":
    "Paquetes de registros exportados y archivos adjuntos de comentarios.",
  "resourceManager.storage.categoryDescription.logs":
    "Registros de la aplicación y del agente, e informes de fallos; se conservan los archivos del día actual.",
  "resourceManager.storage.categoryDescription.modelTrajectory":
    "Registros completos de solicitudes y respuestas del modelo usados por el visor de trayectorias.",
  "resourceManager.storage.categoryDescription.other":
    "Archivos sin clasificar y copias obsoletas que quedaron tras cambiar el directorio de datos.",
  "resourceManager.storage.categoryDescription.runtimes":
    "Entornos de ejecución de agentes incluidos, componentes de Computer Use y plugins.",
  "resourceManager.storage.categoryDescription.sessionStore":
    "Índice de tareas, instantáneas de sesiones y puntos de control; se limpian al eliminar o archivar tareas.",
  "resourceManager.storage.categoryDescription.subagentTranscripts":
    "Registros completos de las conversaciones de subagentes (transcript.jsonl), de hasta decenas de MB cada uno; se conservan las sesiones con actividad en las últimas 24 horas.",
  "resourceManager.storage.categoryDescription.toolOutputs":
    "Resultados de herramientas archivados, salidas completas de comandos, cachés de imágenes y archivos temporales; aún no se pueden limpiar.",
  "resourceManager.storage.clean": "Limpiar",
  "resourceManager.storage.cleanFailed": "Error al limpiar",
  "resourceManager.storage.cleanNothing": "No hay nada que limpiar",
  "resourceManager.storage.cleanPartial":
    "Se liberaron {size}; no se pudieron eliminar {count} elementos",
  "resourceManager.storage.cleanSuccess": "Se liberaron {size}",
  "resourceManager.storage.cleaning": "Limpiando…",
  "resourceManager.storage.confirmDescription.backups":
    "Estas copias permiten recuperar los datos si una actualización o migración falla; eliminarlas no se puede deshacer.",
  "resourceManager.storage.confirmSize":
    "Se eliminarán aproximadamente {size}.",
  "resourceManager.storage.confirmTitle": "¿Limpiar «{category}»?",
  "resourceManager.storage.detailBack": "Atrás",
  "resourceManager.storage.disk": "Disco",
  "resourceManager.storage.diskFree": "{free} libres de {total}",
  "resourceManager.storage.diskUnknown": "Capacidad del disco no disponible",
  "resourceManager.storage.diskUsage": "Quin usa {used}",
  "resourceManager.storage.errors":
    "No se pudieron leer {count} directorios; los totales pueden ser inferiores a los reales.",
  "resourceManager.storage.estimate":
    "Los tamaños son estimaciones; los enlaces físicos y los archivos clonados pueden contarse dos veces.",
  "resourceManager.storage.failed": "Error en el cálculo",
  "resourceManager.storage.filesCount": "{count} archivos",
  "resourceManager.storage.idle": "Aún no calculado",
  "resourceManager.storage.lastScanned": "Último cálculo: {time}",
  "resourceManager.storage.legendMore": "{count} categorías más",
  "resourceManager.storage.moreEntries": "{count} elementos más",
  "resourceManager.storage.rescan": "Volver a calcular",
  "resourceManager.storage.reveal": "Mostrar en el gestor de archivos",
  "resourceManager.storage.roots": "Directorios de datos",
  "resourceManager.storage.scanning": "Calculando…",
  "resourceManager.storage.summaryTotal": "Espacio total usado por Quin",
  "resourceManager.systemUsage": "Sistema",
  "resourceManager.title": "Administrador de recursos",
  "resourceManager.unavailable":
    "La interfaz del administrador de recursos no está disponible",
  "rewards.loadFailed": "No se pudo cargar esta página. Vuelve a intentarlo.",
  "rewards.menuBadge": "Recompensas",
  "rewards.menuTitle": "Invita a un amigo",
  "rewards.openWebsite": "Abrir sitio web",
  "rewards.title": "Recompensas",
  "root.modelSelection.loadFailed":
    "No se pudo cargar la configuración del modelo.",
  "scheduledPreview.addSchedule": "Añadir programación",
  "scheduledPreview.keepAwakeDisabled":
    "Mantener el equipo activo: desactivado",
  "scheduledPreview.keepAwakeEnabled": "Mantener el equipo activo: activado",
  "scheduledPreview.toast.running": "Ejecutando «{title}»…",
  "scheduledPreview.toast.view": "Ver",
  "server.description":
    "Conéctate a un servidor de Quin que ya esté en ejecución.",
  "server.name": "Nombre visible",
  "server.namePlaceholder": "p. ej., Studio",
  "server.token": "Token (opcional)",
  "server.tokenPlaceholder": "Introduce el token de conexión",
  "server.url": "URL del servidor",
  "server.urlPlaceholder": "p. ej., https://studio.example.com:3030",
  "server.validation.invalidUrl": "La URL del servidor no es válida",
  "server.validation.urlRequired": "La URL del servidor es obligatoria",
  "server.workspacePath": "Directorio predeterminado (opcional)",
  "server.workspacePathDescription":
    "Déjalo vacío para elegir un directorio en el servidor después de conectarte.",
  "server.workspacePathPlaceholder": "p. ej., /srv/project",
  "settings.agentAlwaysBackground":
    "Ejecutar siempre los subagentes en segundo plano",
  "settings.agentAlwaysBackgroundDescription":
    "Los subagentes siempre se inician en segundo plano y sus resultados llegan en un turno posterior, para que puedas seguir trabajando mientras se ejecutan. Desactívalo para que decida el modelo: los subagentes se ejecutarán en primer plano salvo que pida el segundo plano. Se aplica a sesiones nuevas y a las restauradas tras reiniciar la aplicación; las sesiones activas conservan su configuración actual.",
  "settings.agentBehavior.title": "Comportamiento y herramientas",
  "settings.appearance.codeDescription":
    "Elige los temas, el tamaño de fuente y las opciones de visualización del código, de forma independiente del tamaño de fuente de la interfaz.",
  "settings.appearance.codeTitle": "Configuración del código",
  "settings.appearance.interfaceDescription":
    "Elige el tema de la aplicación y el tamaño del texto de la interfaz.",
  "settings.appearance.interfaceTitle": "Configuración de la interfaz",
  "settings.appearanceTitle": "Apariencia",
  "settings.askUserQuestionAutoResolution":
    "Continuar preguntas automáticamente",
  "settings.askUserQuestionAutoResolutionDescription":
    "Si está activado, las preguntas del agente continúan automáticamente tras 5 minutos sin respuesta. Si está desactivado, las preguntas actuales y futuras esperarán tu respuesta.",
  "settings.autoDownloadAndInstallUpdates":
    "Descargar e instalar actualizaciones automáticamente",
  "settings.autoDownloadAndInstallUpdatesDescription":
    "Si está activado, las actualizaciones empiezan a descargarse en cuanto se detectan. Si hay tareas en ejecución, el reinicio seguirá requiriendo confirmación.",
  "settings.autoLaunchOnStartup": "Iniciar al arrancar el sistema",
  "settings.autoLaunchOnStartupDescription":
    "Inicia Quin Work automáticamente al entrar en tu cuenta. En Windows se queda en la bandeja del sistema sin abrir la ventana principal; haz clic en el icono de la bandeja para abrir la aplicación.",
  "settings.automations.betaBadge": "Beta",
  "settings.automations.title": "Automatizaciones",
  "settings.breadcrumbLabel": "Ruta de configuración",
  "settings.browser.clear.failed":
    "No se pudieron borrar los datos del navegador integrado.",
  "settings.browser.clearAll.action": "Borrar todo",
  "settings.browser.clearAll.confirmAction": "Borrar datos",
  "settings.browser.clearAll.confirmDescription":
    "Se cerrará tu sesión en los sitios del navegador integrado y se eliminarán las cookies, los datos de los sitios, la caché y las visitas recientes. Esta acción no se puede deshacer.",
  "settings.browser.clearAll.confirmTitle":
    "¿Borrar todos los datos del navegador integrado?",
  "settings.browser.clearAll.description":
    "Elimina las cookies, los datos de los sitios, la caché y las visitas recientes del navegador integrado. Esta acción no se puede deshacer.",
  "settings.browser.clearAll.success":
    "Todos los datos del navegador integrado se borraron",
  "settings.browser.clearAll.title": "Borrar todos los datos del navegador",
  "settings.browser.clearCache.action": "Borrar caché",
  "settings.browser.clearCache.description":
    "Borra la caché HTTP, Cache Storage y los service workers, y conserva las cookies, los datos locales de los sitios y las visitas recientes.",
  "settings.browser.clearCache.success":
    "Caché del navegador integrado borrada",
  "settings.browser.clearCache.title":
    "Borrar la caché del navegador integrado",
  "settings.browser.control.description":
    "Activa el plugin oficial Browser Use para que las nuevas sesiones puedan acceder a páginas web y controlarlas mediante un navegador.",
  "settings.browser.control.disabledToast":
    "Control del navegador integrado desactivado",
  "settings.browser.control.enabledToast":
    "Control del navegador integrado activado",
  "settings.browser.control.title": "Activar el control del navegador",
  "settings.browser.data.section": "Datos del navegador",
  "settings.browser.desktopOnly":
    "Los datos del navegador solo se pueden administrar en la aplicación de escritorio de Quin.",
  "settings.browser.htmlClickOpensBrowser":
    "Abrir archivos HTML en el navegador integrado al hacer clic",
  "settings.browser.htmlClickOpensBrowserDescription":
    "Si está activado, al hacer clic en un archivo .html local del árbol de archivos, se abre en el navegador integrado. Si está desactivado, se abre la vista previa del código fuente. La opción Abrir del menú contextual siempre abre la vista previa del código fuente.",
  "settings.browser.htmlClickOpensBrowserSaveError":
    "No se pudo guardar la configuración. Inténtalo de nuevo.",
  "settings.browser.import.accessDenied":
    "Importación cancelada: no se permitió el acceso a Chrome Safe Storage en el llavero de macOS. No se importó ningún dato de Chrome.",
  "settings.browser.import.action": "Importar datos del navegador",
  "settings.browser.import.adminConfirmAction": "Continuar y solicitar acceso",
  "settings.browser.import.adminConfirmDescription":
    "En Windows, Chrome protege las cookies con el cifrado App-Bound. Solo para esta importación, Quin solicitará acceso de administrador, iniciará un servicio temporal del sistema y lo eliminará inmediatamente después. Las contraseñas de Chrome nunca se leen ni se importan.",
  "settings.browser.import.adminConfirmTitle":
    "¿Permitir el acceso de administrador para importar las cookies de Chrome?",
  "settings.browser.import.adminConsent":
    "Confirmo el acceso de administrador solo para esta importación de cookies",
  "settings.browser.import.ambiguous":
    "Se encontraron varios perfiles de Chrome, pero no se pudo determinar el usado más recientemente. Abre el perfil que quieres importar y vuelve a intentarlo.",
  "settings.browser.import.appBoundFailed":
    "Windows no pudo desbloquear las cookies App-Bound de Chrome. No se importó ninguna cookie.",
  "settings.browser.import.cookieProtected":
    "Las cookies de Chrome están protegidas por cifrado vinculado a la aplicación y no se pueden importar de forma segura. No había datos de LocalStorage disponibles para importar.",
  "settings.browser.import.description":
    "Trae una sola vez tu estado de inicio de sesión de Chrome al navegador integrado para que la IA pueda abrir los sitios en los que ya has iniciado sesión y trabajar con más fluidez.",
  "settings.browser.import.elevationCancelled":
    "Se canceló el acceso de administrador de Windows. No se importó ninguna cookie.",
  "settings.browser.import.elevationRequired":
    "Confirma el acceso de administrador antes de importar las cookies de Chrome protegidas con el cifrado App-Bound.",
  "settings.browser.import.executableNotFound":
    "No se encontró Chrome. Instala Chrome y vuelve a intentarlo.",
  "settings.browser.import.failed":
    "Error al importar los datos del navegador Chrome.",
  "settings.browser.import.helperVerificationFailed":
    "Quin no pudo verificar su componente de importación segura de Windows. Reinstala o actualiza Quin antes de importar cookies.",
  "settings.browser.import.localStorageFailed":
    "No se pudo leer la instantánea de LocalStorage de Chrome. Cierra Chrome y vuelve a intentarlo.",
  "settings.browser.import.notFound":
    "No se encontró ningún perfil de Chrome que se pueda importar. Abre Chrome y asegúrate de que el perfil contenga datos de navegación.",
  "settings.browser.import.partialAppBound":
    "Se importaron {entries} entradas de LocalStorage de {origins} sitios, pero no se importaron las cookies App-Bound de Windows.",
  "settings.browser.import.partialCookieProtected":
    "Se importaron {cookies} cookies y {entries} entradas de LocalStorage de {origins} sitios; {skipped} cookies estaban protegidas por Chrome y no se importaron.",
  "settings.browser.import.partialLocalStorage":
    "Se importaron {cookies} cookies, pero algunos datos de LocalStorage no se importaron. Cerrar Chrome antes de volver a intentarlo puede mejorar el resultado.",
  "settings.browser.import.profileLocked":
    "El perfil de Chrome está en uso y no se pudo crear una instantánea coherente. Cierra Chrome y vuelve a intentarlo.",
  "settings.browser.import.success":
    "Se importaron {cookies} cookies y {entries} entradas de LocalStorage de {origins} sitios.",
  "settings.browser.import.successWithSkipped":
    "Se importaron {cookies} cookies y {entries} entradas de LocalStorage de {origins} sitios; {skipped} cookies no se importaron.",
  "settings.browser.import.title":
    "Importar el estado de inicio de sesión de Chrome",
  "settings.browser.open.section": "Apertura de archivos",
  "settings.browser.security.section": "Seguridad",
  "settings.browser.title": "Browser Use",
  "settings.closeToTrayGnomeHint":
    "En GNOME, instala una extensión de AppIndicator y reinicia la app para activarlo.",
  "settings.closeToTrayOnWindows": "Ocultar en la bandeja al cerrar la ventana",
  "settings.closeToTrayOnWindowsDescription":
    "El botón de cerrar y el atajo para cerrar la ventana la ocultan, mientras que Salir desde la bandeja cierra la app por completo. Activado por defecto en Windows; en Linux depende de si el entorno de escritorio ofrece bandeja del sistema.",
  "settings.closeToTrayUnavailable":
    "Tu entorno de escritorio no tiene bandeja del sistema, por lo que no se puede activar la opción de ocultar en la bandeja.",
  "settings.commands.add": "Nuevo",
  "settings.commands.addDescription":
    "Completa el nombre y el prompt del comando y guarda para volver a la lista.",
  "settings.commands.addNew": "Nuevo comando",
  "settings.commands.backToList": "Volver",
  "settings.commands.delete.description":
    "¿Seguro que quieres eliminar el comando «{name}»? Esta acción no se puede deshacer.",
  "settings.commands.delete.title": "Eliminar comando",
  "settings.commands.description":
    "Administra los archivos de comandos .md de Quin Agent. Los comandos se pueden invocar con /command-name en el chat.",
  "settings.commands.edit": "Editar comando",
  "settings.commands.editDescription":
    "Modifica el comando y guarda para volver a la lista.",
  "settings.commands.empty": "No hay comandos de usuario",
  "settings.commands.form.argumentHint.label":
    "Sugerencia de argumentos (opcional)",
  "settings.commands.form.argumentHint.placeholder": "p. ej., <file-path>",
  "settings.commands.form.description.label": "Descripción (opcional)",
  "settings.commands.form.description.placeholder":
    "Descripción breve que se muestra en el selector de comandos",
  "settings.commands.form.name.label": "Nombre",
  "settings.commands.form.name.placeholder": "my-command",
  "settings.commands.form.prompt.label": "Prompt",
  "settings.commands.form.prompt.placeholder":
    "Escribe el prompt que se enviará al invocar este comando...",
  "settings.commands.form.validation.nameCharacters":
    "Solo se permiten letras, números, guiones y guiones bajos",
  "settings.commands.form.validation.nameLength":
    "La longitud debe estar entre {min} y {max}",
  "settings.commands.form.validation.promptRequired":
    "El prompt es obligatorio",
  "settings.commands.group.local": "Comandos de usuario",
  "settings.commands.group.plugin": "Comandos de plugins",
  "settings.commands.import.action": "Importar",
  "settings.commands.import.clearAll": "Deseleccionar todo",
  "settings.commands.import.collapseSource": "Ocultar comandos",
  "settings.commands.import.deselectSource":
    "Deseleccionar todos los comandos de este origen",
  "settings.commands.import.empty":
    "No se encontraron comandos importables. Revisa los directorios de comandos de los agentes externos y vuelve a buscar.",
  "settings.commands.import.expandSource": "Mostrar comandos",
  "settings.commands.import.failed": "Error",
  "settings.commands.import.finish": "Listo",
  "settings.commands.import.imported": "Importado",
  "settings.commands.import.importing": "Importando comandos en Quin",
  "settings.commands.import.itemCount": "{count} comandos",
  "settings.commands.import.mode.copy": "Copiar",
  "settings.commands.import.mode.copy.description":
    "Copia el archivo del comando en Quin. Los cambios posteriores en el archivo del agente externo no se sincronizarán automáticamente.",
  "settings.commands.import.mode.symlink": "Enlace simbólico",
  "settings.commands.import.mode.symlink.description":
    "Crea un enlace al archivo del comando del agente externo. Quin seguirá los cambios posteriores del origen, pero el comando depende de que la ruta de origen siga disponible.",
  "settings.commands.import.modeHelp": "Ayuda sobre el modo de importación",
  "settings.commands.import.modeLabel": "Modo de importación",
  "settings.commands.import.open": "Importar comandos de agentes externos",
  "settings.commands.import.resultEmpty":
    "No se devolvieron resultados de comandos.",
  "settings.commands.import.resultList": "Resultados de comandos",
  "settings.commands.import.scanning": "Buscando comandos importables...",
  "settings.commands.import.scope.global": "Global",
  "settings.commands.import.scope.project": "Proyecto",
  "settings.commands.import.scopeEmpty":
    "No se encontraron comandos en este ámbito.",
  "settings.commands.import.scopeLabel": "Ámbito",
  "settings.commands.import.selectAll": "Seleccionar todo",
  "settings.commands.import.selectSource":
    "Seleccionar todos los comandos de este origen",
  "settings.commands.import.selectionCount": "{selected}/{total} seleccionados",
  "settings.commands.import.skipReason.sameNameExists": "El nombre ya existe",
  "settings.commands.import.skipReason.targetExists": "El archivo ya existe",
  "settings.commands.import.skipped": "Omitido",
  "settings.commands.import.start": "Importar comandos seleccionados",
  "settings.commands.import.summary":
    "Se encontraron {count} comandos importables",
  "settings.commands.import.target.global": "Importar al ámbito global",
  "settings.commands.import.target.project": "Importar al proyecto",
  "settings.commands.import.targetLabel": "Destino de importación",
  "settings.commands.import.title": "Importar comandos de agentes externos",
  "settings.commands.noDescription": "Sin descripción",
  "settings.commands.openUserCommandsFolder":
    "Abrir carpeta de comandos de usuario",
  "settings.commands.searchPlaceholder": "Buscar comandos...",
  "settings.commands.source.quinAgent": "Agente de Quin Work",
  "settings.commands.sourceFilterLabel": "Filtro de origen",
  "settings.commands.title": "Comandos",
  "settings.computerUse.composerEntry.description":
    "Si está desactivado, el botón se oculta en el editor de mensajes.",
  "settings.computerUse.composerEntry.label":
    "Mostrar el botón de Computer Use en el editor de mensajes",
  "settings.computerUse.composerEntry.requiresEnabled":
    "Activa primero Computer Use para mostrar este botón en el editor de mensajes.",
  "settings.computerUse.composerEntry.saveFailed":
    "No se pudo guardar: {error}",
  "settings.computerUse.disabledToast":
    "Computer Use está desactivado. Las conversaciones existentes requieren reiniciar Quin para aplicar el cambio.",
  "settings.computerUse.grants.count": "{count}",
  "settings.computerUse.grants.empty":
    "Todavía no se permite ninguna aplicación. Las acciones de escritura (clic/escribir) se rechazan; las de solo lectura (capturas, lista de ventanas) siguen funcionando.",
  "settings.computerUse.grants.hint":
    "Computer Use puede operar estas aplicaciones (clics, escritura). La revocación se aplica en la siguiente acción, sin reiniciar.",
  "settings.computerUse.grants.revoke": "Revocar",
  "settings.computerUse.grants.title": "Aplicaciones permitidas",
  "settings.computerUse.pluginDisabledHint":
    "El plugin de Computer Use no está activado. Actívalo en Plugins para usar Computer Use.",
  "settings.computerUse.sandboxBlocksProcess":
    "El nivel de sandbox actual es **estricto** (incluye la prohibición de procesos): no se permite lanzar aplicaciones nuevas.",
  "settings.computerUse.sandboxBlocksWrites":
    "El nivel de sandbox actual incluye **solo lectura**: las acciones de escritura de Computer Use (clics, escritura) se rechazan, incluso para las aplicaciones permitidas. El nivel es un límite duro de la sesión y la tabla de permisos no puede saltárselo.",
  "settings.computerUse.title": "Computer Use",
  "settings.computerUse.toggleDescription":
    "Al activarlo se activa Computer Use, junto con su servidor MCP y sus habilidades.",
  "settings.computerUse.toggleLabel": "Activar Computer Use",
  "settings.computerUse.unsupported.badge": "No disponible aquí",
  "settings.computerUse.unsupported.group":
    "Funciones integradas no disponibles",
  "settings.computerUse.unsupported.linuxDescription":
    "Computer Use aún no es compatible con escritorios Linux. Cambia a un espacio de trabajo local de macOS o Windows.",
  "settings.computerUse.unsupported.remoteDescription":
    "Computer Use aún no es compatible con SSH, WSL, Docker ni otros entornos remotos. Cambia a un espacio de trabajo local de macOS o Windows.",
  "settings.computerUse.unsupported.title":
    "Computer Use no está disponible aquí",
  "settings.create.action": "Nuevo",
  "settings.darkTheme": "Tema de código oscuro",
  "settings.darkThemeDescription":
    "Tema de resaltado usado para el código en la interfaz oscura.",
  "settings.dataBaseDir": "Ruta de almacenamiento de datos",
  "settings.dataBaseDirBrowse": "Elegir carpeta",
  "settings.dataBaseDirCopyFailed":
    "Error al copiar los datos. No se cambió la ruta.",
  "settings.dataBaseDirCopying": "Copiando datos, no cierres la app...",
  "settings.dataBaseDirDescription":
    "Directorio raíz de los datos de la app (por defecto, el directorio personal del usuario). Los datos existentes se copiarán a la nueva ubicación. El sufijo .quin/v2 no se puede cambiar.",
  "settings.dataBaseDirForbiddenInstallDir":
    "En Windows, el directorio de datos no puede ser la carpeta de instalación de Quin. Elige una carpeta fuera de la ubicación de instalación de la app.",
  "settings.dataBaseDirMigrationCorrupt":
    "La comprobación de integridad de la base de datos falló. La ruta y los archivos originales no se han modificado.",
  "settings.dataBaseDirMigrationSymlink":
    "El directorio de datos de origen contiene un enlace simbólico. La ruta no se ha modificado. Sustituye los enlaces que quieras migrar por archivos o carpetas reales y vuelve a intentarlo.",
  "settings.dataBaseDirMigrationUnverified":
    "No se pudo verificar la migración. La ruta no se ha modificado. Conserva los archivos originales y vuelve a intentarlo tras comprobarlos, o elige otra carpeta.",
  "settings.dataBaseDirPlaceholder":
    "Predeterminado: directorio personal del usuario",
  "settings.dataBaseDirRestartRequired":
    "Datos guardados. Reinicia la app para aplicar los cambios.",
  "settings.dataBaseDirSave": "Guardar",
  "settings.dataImport.title": "Importación de datos",
  "settings.desktopChromiumHardwareAcceleration":
    "Aceleración por hardware de Chrome",
  "settings.desktopChromiumHardwareAccelerationDescription":
    "Desactívala para evitar ventanas en blanco, cierres inesperados o problemas de renderizado causados por algunas GPU o controladores. Reinicia la app para aplicar los cambios.",
  "settings.desktopChromiumHardwareAccelerationSavedHint":
    "Configuración de aceleración por hardware de Chrome guardada. Reinicia la app para aplicar los cambios.",
  "settings.desktopPet.description":
    "Mantén la mascota en el escritorio para ver el progreso de las tareas y las confirmaciones pendientes.",
  "settings.desktopPet.show": "Mostrar mascota de escritorio",
  "settings.desktopPet.showDescription":
    "Desactívalo para ocultar la ventana de la mascota y los avisos de tareas. Puedes volver a activarlo aquí en cualquier momento.",
  "settings.desktopPet.size": "Tamaño",
  "settings.desktopPet.sizeDescription":
    "Solo ajusta el tamaño de la mascota flotante; la isla dinámica no cambia.",
  "settings.desktopPet.sizeValue": "{value} %",
  "settings.desktopPet.title": "Mascota de escritorio",
  "settings.desktopPet.unavailable":
    "La mascota de escritorio no está disponible en esta sesión. Reinicia la aplicación para volver a intentarlo.",
  "settings.desktopPet.walkEnabled": "Dejar que la mascota se mueva",
  "settings.desktopPet.walkEnabledDescription":
    "Si lo desactivas, la mascota se queda donde está y deja de deambular por su cuenta.",
  "settings.dynamicWorkflow": "Flujos de trabajo dinámicos",
  "settings.dynamicWorkflow.defaultTag": "Predeterminado",
  "settings.dynamicWorkflow.option.alwaysOn": "Siempre activado",
  "settings.dynamicWorkflow.option.alwaysOn.description":
    "Puedes escribir /workflow, y el modelo también puede iniciar un flujo de trabajo por su cuenta cuando tu solicitud lo requiera.",
  "settings.dynamicWorkflow.option.disabled": "Desactivado",
  "settings.dynamicWorkflow.option.disabled.description":
    "Desactiva los flujos de trabajo. El modelo no puede iniciar nuevos y la pestaña Flujos de trabajo desaparece de la página Automatizaciones. Los flujos de trabajo que ya estén en tus conversaciones siguen pudiendo consultarse.",
  "settings.dynamicWorkflow.option.onDemand": "Con comando",
  "settings.dynamicWorkflow.option.onDemand.description":
    "El modelo solo inicia un flujo de trabajo cuando escribes /workflow.",
  "settings.dynamicWorkflow.saveError":
    "No se pudo guardar la configuración de flujos de trabajo dinámicos",
  "settings.dynamicWorkflowDescription":
    "Permite que el modelo orqueste muchos subagentes trabajando en paralelo para abordar tareas complejas y entregar resultados pulidos.",
  "settings.embeddedBrowserAllowInsecureCertificates":
    "Ignorar errores de certificado",
  "settings.embeddedBrowserAllowInsecureCertificatesDescription":
    "Si está activado, el navegador integrado deja de verificar los certificados HTTPS. Solo afecta al navegador integrado. Reinicia para aplicar el cambio.",
  "settings.embeddedBrowserAllowInsecureCertificatesSavedHint":
    "Configuración de certificados guardada. Reinicia la aplicación para aplicar el cambio.",
  "settings.evolution.after": "Tras aplicar",
  "settings.evolution.applicationsTitle": "Cambios aplicados",
  "settings.evolution.applied":
    "Se aplicó {path} (veredicto de reproducción: {verdict})",
  "settings.evolution.apply": "Aplicar",
  "settings.evolution.autoCycleInterval":
    "Intervalo de evolución automática (horas)",
  "settings.evolution.autoCycleIntervalDescription":
    "Cuando toca, ejecuta automáticamente señales → candidatos → generación de propuestas; por defecto semanal (168). Pon 0 para desactivarlo. Las propuestas esperan tu aprobación: la verificación por reproducción ocurre al aplicar y los recursos nunca se modifican solos.",
  "settings.evolution.before": "Contenido actual",
  "settings.evolution.beforeMissing":
    "(el archivo de destino no existe; se creará)",
  "settings.evolution.description":
    "Las propuestas, la evidencia de reproducción y los registros de aplicación viven en el directorio .evolution del espacio de trabajo. Se ejecuta una reproducción antes de cada aplicación; un veredicto degradado o no concluyente se rechaza por defecto.",
  "settings.evolution.empty":
    "Aún no hay propuestas que revisar en este espacio de trabajo.",
  "settings.evolution.forceApply": "Aplicar de todos modos (queda registrado)",
  "settings.evolution.loading": "Cargando…",
  "settings.evolution.proposalsTitle": "Propuestas pendientes de revisión",
  "settings.evolution.refresh": "Actualizar",
  "settings.evolution.refused": "Aplicación rechazada: {reason}",
  "settings.evolution.replayMissing": "reproducción: sin verificar",
  "settings.evolution.replayVerdict": "reproducción: {verdict}",
  "settings.evolution.revert": "Revertir",
  "settings.evolution.reverted": "Se revirtió {path}",
  "settings.evolution.runsTitle": "Ciclos de evolución recientes",
  "settings.evolution.title": "Evolución",
  "settings.evolution.unavailable":
    "Este host no expone el servicio de evolución (se requiere un host de escritorio local).",
  "settings.evolution.workspaceLabel": "Ruta del espacio de trabajo",
  "settings.evolution.workspacePlaceholder":
    "Ruta absoluta del espacio de trabajo a revisar",
  "settings.fontSize": "Tamaño de fuente del código",
  "settings.fontSizeDescription":
    "Ajusta el tamaño de fuente predeterminado de los bloques de código, las vistas previas de archivos y las vistas de diferencias.",
  "settings.fontSmoothing": "Suavizado de fuentes",
  "settings.fontSmoothingDescription":
    "Usa suavizado en escala de grises. El texto puede verse más fino; el resultado varía según la pantalla.",
  "settings.hooks.add": "Nuevo hook",
  "settings.hooks.advanced": "Avanzado",
  "settings.hooks.args": "Argumentos",
  "settings.hooks.argsHint": "Un argumento argv por línea.",
  "settings.hooks.argsPlaceholder": "Un argumento argv por línea",
  "settings.hooks.async": "Ejecutar en segundo plano",
  "settings.hooks.backToList": "Volver",
  "settings.hooks.command": "Comando",
  "settings.hooks.commandPlaceholder": "p. ej., echo 'Hello from hook'",
  "settings.hooks.customJson": "JSON de campos personalizados",
  "settings.hooks.customJsonObjectError":
    "Los campos personalizados deben ser un objeto JSON.",
  "settings.hooks.customJsonParseError":
    "No se pudo analizar el JSON de campos personalizados.",
  "settings.hooks.delete": "Eliminar hook",
  "settings.hooks.deleteDescription": "¿Eliminar el hook {event}?",
  "settings.hooks.description":
    "Gestiona los hooks del ciclo de vida de las tareas para ejecutar comandos automáticamente en eventos específicos.",
  "settings.hooks.disabled": "Desactivado",
  "settings.hooks.edit": "Editar hook",
  "settings.hooks.empty": "No hay hooks configurados",
  "settings.hooks.enabled": "Activado",
  "settings.hooks.event": "Evento",
  "settings.hooks.group.compatibility": "Disponibles para importar",
  "settings.hooks.group.configured": "Hooks configurados",
  "settings.hooks.group.installed": "Instalados",
  "settings.hooks.group.legacy": "Antiguos",
  "settings.hooks.group.plugins": "Hooks de plugins",
  "settings.hooks.import": "Importar",
  "settings.hooks.imported": "Hook importado",
  "settings.hooks.matchAll": "Coincidir con todo",
  "settings.hooks.matcher": "Comparador",
  "settings.hooks.matcherHint":
    "Déjalo en blanco para coincidir con todas las entradas de este evento.",
  "settings.hooks.matcherPlaceholder": "p. ej., Write, Edit, Bash",
  "settings.hooks.plugin.authorize": "Autorizar hooks",
  "settings.hooks.plugin.authorized":
    "Se han autorizado los hooks de este plugin",
  "settings.hooks.plugin.remoteReadOnly":
    "La autorización de hooks de plugins solo puede decidirse en el escritorio",
  "settings.hooks.plugin.revoke": "Revocar autorización",
  "settings.hooks.plugin.revoked":
    "Se ha revocado la autorización de hooks de este plugin (también detiene los plugins oficiales)",
  "settings.hooks.plugin.trustFailed":
    "No se pudo escribir la autorización; comprueba el acceso de escritura al archivo de configuración del usuario",
  "settings.hooks.plugin.trustFailedRemote":
    "La autorización de hooks de plugins solo puede decidirse en el escritorio. Autorízala allí.",
  "settings.hooks.plugin.trustRequired": "Sin autorizar",
  "settings.hooks.plugin.trustRequiredRemote":
    "Esperando autorización del escritorio",
  "settings.hooks.plugin.trustedRemote": "Autorizado",
  "settings.hooks.review.notice":
    "Los hooks pueden ejecutarse fuera del sandbox, por lo que te pedimos que revises los hooks instalados o modificados recientemente",
  "settings.hooks.review.reason.blocked_by_policy": "Bloqueado por la política",
  "settings.hooks.review.reason.bundle_changed":
    "La configuración del hook cambió: se requiere revisión",
  "settings.hooks.review.reason.config_rebuild_failed":
    "No se pudo reconstruir la configuración del hook",
  "settings.hooks.review.reason.config_unreadable":
    "No se pudo leer la configuración del hook",
  "settings.hooks.review.reason.config_write_failed":
    "No se pudo escribir la configuración del hook",
  "settings.hooks.review.reason.host_unavailable":
    "Esta conexión no puede revisar este hook",
  "settings.hooks.review.reason.interaction_timeout":
    "Se agotó el tiempo de revisión",
  "settings.hooks.review.reason.policy_requires_pretrust":
    "La política requiere confianza preestablecida",
  "settings.hooks.review.reason.rejected": "Solicitud rechazada",
  "settings.hooks.review.reason.review_superseded":
    "La revisión se actualizó: vuelve a confirmar",
  "settings.hooks.review.reason.snapshot_mismatch":
    "La configuración del hook cambió: se requiere revisión",
  "settings.hooks.review.reason.trust_store_corrupt":
    "El almacén de confianza está dañado: se requiere revisión",
  "settings.hooks.review.scriptUnavailable": "Script inexistente o ilegible",
  "settings.hooks.review.trust": "Confiar",
  "settings.hooks.review.unavailable":
    "Esta conexión no puede confiar en este hook.",
  "settings.hooks.review.worktreeNotice":
    "La confianza se aplica al repositorio de origen {path} y a sus worktrees",
  "settings.hooks.scopeUnknown": "Ámbito desconocido",
  "settings.hooks.searchEmpty": "Ningún hook coincide con tu búsqueda.",
  "settings.hooks.searchPlaceholder": "Buscar hooks...",
  "settings.hooks.sessionSnapshot":
    "Los cambios en los hooks se aplican a las sesiones nuevas.",
  "settings.hooks.shell": "Shell",
  "settings.hooks.shellPlaceholder": "Predeterminado del sistema",
  "settings.hooks.statusMessage": "Mensaje de estado",
  "settings.hooks.statusMessagePlaceholder":
    "p. ej., Comprobando el espacio de trabajo",
  "settings.hooks.timeout": "Tiempo de espera (segundos)",
  "settings.hooks.timeoutHint": "Tiempo de espera en segundos",
  "settings.hooks.title": "Hooks",
  "settings.hooks.type": "Ejecutor",
  "settings.hooks.type.command": "Comando de shell",
  "settings.hooks.type.process": "Proceso",
  "settings.hostFacts.copies":
    "{count} copias, {humanBytes} en total, {staleCount} obsoletas",
  "settings.hostFacts.copiesEmpty":
    "Aún no hay copias del espacio de trabajo del sandbox (aparecen cuando activas el sandbox del sistema y ejecutas una sesión)",
  "settings.hostFacts.copiesLabel": "Copias del espacio de trabajo del sandbox",
  "settings.hostFacts.description":
    "Son datos de esta máquina (los escribe el agente en el disco). Esta página solo los lee; los espacios de trabajo remotos y el cliente web no pueden verlos.",
  "settings.hostFacts.imageWorkflowLabel": "Plantilla de flujo de imágenes",
  "settings.hostFacts.title": "Esta máquina",
  "settings.hostFacts.videoWorkflowLabel":
    "Plantilla de flujo de vídeo (experimental)",
  "settings.hostFacts.workflowHowTo":
    "La generación local de imágenes necesita un paso más: exporta el flujo desde ComfyUI con «Guardar (formato API)» y colócalo en la ruta anterior (no hace falta reiniciar).",
  "settings.hostFacts.workflowMissing": "Falta: {path}",
  "settings.hostFacts.workflowPresent": "En su sitio: {path}",
  "settings.httpProxy": "Proxy HTTP",
  "settings.httpProxyCaCertPath": "Certificado personalizado",
  "settings.httpProxyCaCertPathDescription":
    "Opcional. Indica la ruta de un certificado raíz PEM para inyectarlo como NODE_EXTRA_CA_CERTS en modelos, MCP, herramientas de comandos y extensiones, y para que se considere de confianza en la verificación de certificados de la capa de renderizado. Reinicia la app para aplicar los cambios.",
  "settings.httpProxyCaCertPathPlaceholder":
    "p. ej., /Users/name/certs/root-ca.pem",
  "settings.httpProxyDescription":
    "El tráfico saliente de modelos, MCP, herramientas de comandos, extensiones y la capa de renderizado de la app pasa por este proxy; no se leen las variables de entorno del sistema. Si lo dejas en blanco, ese tráfico se conecta directamente y el navegador integrado sigue la configuración de proxy del sistema. Reinicia la app para aplicar los cambios; para las extensiones, también puedes ejecutar «Recargar extensiones» desde el centro de comandos.",
  "settings.httpProxyNoProxy": "Sin proxy",
  "settings.httpProxyNoProxyDescription":
    "Las solicitudes que coincidan con estos hosts se conectan directamente sin usar el proxy HTTP. Separa las reglas con comas. Reinicia la app para aplicar los cambios.",
  "settings.httpProxyNoProxyPlaceholder":
    "p. ej., localhost,127.0.0.1,::1,.example.com,*.corp.com",
  "settings.httpProxyPlaceholder":
    "En blanco, el navegador integrado sigue el proxy del sistema; p. ej., http://127.0.0.1:7890",
  "settings.httpProxySavedHint":
    "Configuración del proxy de red guardada. Reinicia la app para aplicar los cambios.",
  "settings.identity.addressStyle": "Estilo de trato",
  "settings.identity.addressStyle.brief": "Breve",
  "settings.identity.addressStyle.casual": "Informal",
  "settings.identity.addressStyle.formal": "Formal",
  "settings.identity.addressStyleHint":
    "Se escribe en USER.md como addressStyle.",
  "settings.identity.addressStyleNone": "Seguir la relación",
  "settings.identity.addressUnset": "sin definir: no se inventa ninguno",
  "settings.identity.assistantName": "Nombre del asistente",
  "settings.identity.assistantNameHint":
    "Se escribe en IDENTITY.md como name. Si está vacío, se usa el nombre integrado Quin.",
  "settings.identity.assistantNamePlaceholder": "p. ej., Quin",
  "settings.identity.behavior.clampedItem": "{knob}: {from} → {to}",
  "settings.identity.behavior.clampedTitle": "Limitado",
  "settings.identity.behavior.description":
    "Se lee del campo behavior de SOUL.md. Primero se listan los ajustes en vigor y después todo lo limitado o descartado: la política de seguridad no se negocia.",
  "settings.identity.behavior.droppedReason.hard_bottom_line":
    "límite infranqueable",
  "settings.identity.behavior.droppedReason.invalid_value": "valor no válido",
  "settings.identity.behavior.droppedReason.unauthorized_tool":
    "herramienta no autorizada",
  "settings.identity.behavior.droppedReason.unknown_knob": "ajuste desconocido",
  "settings.identity.behavior.droppedTitle":
    "Descartado (inseguro o no válido: no está en vigor)",
  "settings.identity.behavior.empty":
    "La persona no declara ningún ajuste de comportamiento.",
  "settings.identity.behavior.knob.askBeforeNonDestructiveEdit":
    "Preguntar antes de ediciones no destructivas",
  "settings.identity.behavior.knob.autoRunTests":
    "Ejecutar pruebas automáticamente",
  "settings.identity.behavior.knob.languageStyle": "Preferencia de redacción",
  "settings.identity.behavior.knob.optionsCount": "Número de opciones",
  "settings.identity.behavior.knob.planFirst": "Planificar primero",
  "settings.identity.behavior.knob.preferredToolOrder": "Orden de herramientas",
  "settings.identity.behavior.knob.proactiveness": "Proactividad",
  "settings.identity.behavior.knob.verbosity": "Nivel de detalle",
  "settings.identity.behavior.title": "Comportamiento que declara la persona",
  "settings.identity.description":
    "Estos son los archivos de identidad (~/.quin/identity/*.md): el nombre del asistente, cómo se dirige a ti, su persona y vuestra relación de trabajo. Edítalos con cualquier editor: los cambios se aplican al instante; los valores definidos explícitamente en la configuración tienen prioridad.",
  "settings.identity.directory": "Directorio de identidad",
  "settings.identity.directoryHint":
    "Los tres archivos están aquí y se pueden editar directamente.",
  "settings.identity.dirtyHint": "Cambios sin guardar",
  "settings.identity.effective": "En vigor ahora",
  "settings.identity.effectiveHint":
    "El nombre y la forma de trato se resuelven campo a campo como configuración > archivos de identidad > valor predeterminado, así que el valor de un archivo no siempre es el efectivo.",
  "settings.identity.effectiveValue":
    "{name} (origen: {source}) · trato: {address}",
  "settings.identity.export": "Exportar",
  "settings.identity.exportDone":
    "Se exportaron {count} archivo(s) a {directory}",
  "settings.identity.externalChanged":
    "Los archivos de identidad han cambiado en el disco. Se mantienen las ediciones sin guardar; recarga cuando quieras.",
  "settings.identity.import": "Importar",
  "settings.identity.importConfirm":
    "Importar desde {directory} sustituye los archivos actuales (los que falten allí se omiten). ¿Continuar?",
  "settings.identity.importDone": "Archivos de identidad importados",
  "settings.identity.loading": "Cargando archivos de identidad…",
  "settings.identity.localOnly":
    "Este host no expone la configuración de identidad",
  "settings.identity.openDirectory": "Abrir carpeta",
  "settings.identity.outputStyle": "Persona del plugin",
  "settings.identity.outputStyle.dangling":
    "El plugin que proporcionaba la persona seleccionada ya no está (desinstalado o renombrado), así que se aplican los archivos de identidad.",
  "settings.identity.outputStyle.followSoul":
    "Seguir los archivos de identidad (SOUL.md)",
  "settings.identity.outputStyleHint":
    "Elegir una persona proporcionada por un plugin pesa más que SOUL.md en los archivos de identidad (un estilo explícito por sesión sigue ganando). {count} disponibles.",
  "settings.identity.relationship": "Relación de trabajo",
  "settings.identity.relationship.client": "Cliente",
  "settings.identity.relationship.colleague": "Colega",
  "settings.identity.relationship.lead": "Línea de reporte",
  "settings.identity.relationship.mentor": "Mentor",
  "settings.identity.relationship.partner": "Socio",
  "settings.identity.relationshipHint":
    "Se escribe en USER.md como relationship; aporta un tono y un estilo de trato predeterminados.",
  "settings.identity.relationshipNone": "Sin especificar",
  "settings.identity.reload": "Recargar",
  "settings.identity.save": "Guardar en los archivos de identidad",
  "settings.identity.saved": "Guardado",
  "settings.identity.saving": "Guardando…",
  "settings.identity.scan.hint":
    "Solo son advertencias y nunca bloquean el guardado: una persona puede moldear el comportamiento, pero la política de seguridad lee campos estructurados y nunca la prosa.",
  "settings.identity.scan.item": "{source} línea {line} · {label}: {excerpt}",
  "settings.identity.scan.title": "Texto de la persona que conviene revisar",
  "settings.identity.settingsOverride":
    "Hay valores explícitos en la configuración",
  "settings.identity.settingsOverrideHint":
    "El nombre o la forma de trato rellenados en la sección anterior anulan el mismo campo de los archivos de identidad. Vacía esa sección para usar solo los archivos.",
  "settings.identity.soulName": "Nombre de la persona",
  "settings.identity.soulNameHint":
    "Se escribe en SOUL.md como name; también es el nombre del estilo de salida.",
  "settings.identity.soulNamePlaceholder": "p. ej., Concentración profunda",
  "settings.identity.soulPrompt": "Texto de la persona",
  "settings.identity.soulPromptHint":
    "Se escribe en el cuerpo de SOUL.md y se inyecta como estilo de salida: tono, estilo y forma de trabajar.",
  "settings.identity.soulPromptPlaceholder":
    "p. ej., Evita las cortesías y empieza por las conclusiones; pregunta en lugar de suponer.",
  "settings.identity.source.default": "predeterminado",
  "settings.identity.source.file": "archivo de identidad",
  "settings.identity.source.setting": "configuración",
  "settings.identity.source.unset": "sin definir",
  "settings.identity.title": "Nombre e identidad",
  "settings.identity.userAddress": "Cómo se dirige a ti",
  "settings.identity.userAddressHint":
    "Se escribe en USER.md como address. Vacío significa que no se usa ninguna forma de trato: no se inventa ninguna.",
  "settings.identity.userAddressPlaceholder": "p. ej., jefe",
  "settings.imageSafety.classifierUrl": "URL del servicio de revisión",
  "settings.imageSafety.classifierUrlHint":
    "Se hace un POST a esta URL con { imageBase64, mimeType } y se espera { blocked, reason?, score? }. Cualquier servicio local puede adaptarse a esta forma en unas veinte líneas.",
  "settings.imageSafety.classifierUrlMissing":
    "Activado sin URL: la generación se rechazará directamente (no se produce nada sin revisar).",
  "settings.imageSafety.description":
    "La generación local de imágenes no pasa por ninguna moderación externa, así que esta es una red de seguridad local. El juicio se delega en el servicio de revisión local que indiques: Quin Work solo decide cuándo llamarlo y se niega a generar cuando no puede. No incluye comprobaciones por listas de palabras.",
  "settings.imageSafety.enabled": "Activar filtro de contenido",
  "settings.imageSafety.enabledHint":
    "Cada imagen generada se envía al servicio de revisión antes de guardarse; si alguna se bloquea, no se guarda nada de esta ejecución.",
  "settings.imageSafety.save": "Guardar",
  "settings.imageSafety.saved": "Guardado",
  "settings.imageSafety.threshold": "Umbral de bloqueo",
  "settings.imageSafety.thresholdHint":
    "0–1, por defecto 0,5. Solo se usa cuando el servicio devuelve una puntuación (un bloqueo explícito tiene prioridad). Déjalo vacío para usar el valor por defecto.",
  "settings.imageSafety.title": "Filtro de contenido generado",
  "settings.integratedTerminalShell": "Shell de la terminal integrada",
  "settings.integratedTerminalShell.auto": "Automático",
  "settings.integratedTerminalShellDescription":
    "Se usa en sesiones nuevas y en las restauradas tras reiniciar la aplicación. Las sesiones activas conservan su shell actual. En Windows, Bash usa este shell; Automático prueba Git Bash y luego cmd.exe.",
  "settings.interfaceMode": "Modo de interfaz",
  "settings.interfaceMode.coding": "Modo programación",
  "settings.interfaceMode.description":
    "El modo oficina se centra en resúmenes y resultados. El modo programación muestra comandos, salida y cambios en el código.",
  "settings.interfaceMode.office": "Modo oficina",
  "settings.keepAwakeWhileRunning": "Mantener el equipo en funcionamiento",
  "settings.keepAwakeWhileRunningDescription":
    "Impide que el sistema entre en reposo por inactividad. Aún puedes suspenderlo manualmente o cerrando la tapa. Solo en escritorio.",
  "settings.legacyImport.conflict.merge":
    "Fusionar: rellenar lo que falta y conservar los datos existentes",
  "settings.legacyImport.conflict.overwrite":
    "Sobrescribir: sustituir los datos existentes por los del origen",
  "settings.legacyImport.conflict.skip": "Omitir e informar (predeterminado)",
  "settings.legacyImport.conflictLabel": "Cuando los mismos datos ya existen",
  "settings.legacyImport.credentialsHint":
    "Se omite por defecto. Las credenciales antiguas pueden estar ya invalidadas, así que probablemente tendrás que iniciar sesión de nuevo.",
  "settings.legacyImport.credentialsLabel": "Importar también las credenciales",
  "settings.legacyImport.description":
    "Copia sesiones, índice de tareas, skills, flujos de trabajo y recuerdos desde el directorio de datos de la versión anterior al actual. El directorio de origen solo se lee, nunca se modifica.",
  "settings.legacyImport.errorTitle": "La importación falló",
  "settings.legacyImport.inspect": "Comprobar",
  "settings.legacyImport.preview": "Vista previa",
  "settings.legacyImport.reportCounts":
    "importados {copied}, omitidos {skipped}, fallidos {failed}",
  "settings.legacyImport.reportSnapshot":
    "Instantánea de reversión: {snapshot}",
  "settings.legacyImport.reportTitle": "Importación completada",
  "settings.legacyImport.reportTitleDryRun":
    "Resultado de la vista previa (no se escribió nada)",
  "settings.legacyImport.rollback": "Revertir hasta antes de importar",
  "settings.legacyImport.rollbackConfirmDescription":
    "Esto sustituye {target} por la instantánea tomada antes de la importación. Todo lo escrito desde entonces se pierde y la acción no se puede deshacer.",
  "settings.legacyImport.rollbackConfirmTitle":
    "¿Sobrescribir los datos actuales con la instantánea?",
  "settings.legacyImport.rollbackDone":
    "Revertido desde la instantánea: {target}",
  "settings.legacyImport.sourceLabel": "Directorio de datos de origen",
  "settings.legacyImport.sourcePlaceholder":
    "Ruta absoluta del directorio de datos antiguo",
  "settings.legacyImport.start": "Iniciar importación",
  "settings.legacyImport.targetHint": "Se importará en: {target}",
  "settings.legacyImport.title": "Importar datos de la versión anterior",
  "settings.legacyImport.unsupportedTitle":
    "Directorio de origen no disponible",
  "settings.lightTheme": "Tema de código claro",
  "settings.lightThemeDescription":
    "Tema de resaltado usado para el código en la interfaz clara.",
  "settings.locale": "Idioma",
  "settings.locale.en-US": "English",
  "settings.locale.system": "Predeterminado del sistema",
  "settings.locale.zh-CN": "中文简体",
  "settings.localeDescription":
    "Elige el idioma de la interfaz de la aplicación.",
  "settings.mcp.create.open": "Añadir servidor MCP",
  "settings.mcp.deleteConfirmAction": "Eliminar servidor",
  "settings.mcp.deleteConfirmDescription":
    "Esta acción no se puede deshacer. La configuración del servidor se eliminará del archivo.",
  "settings.mcp.deleteConfirmTitle": "¿Eliminar el servidor MCP «{name}»?",
  "settings.mcp.description":
    "Gestiona las configuraciones de servidores MCP que usa Quin Agent.",
  "settings.mcp.emptyDescription":
    "Añade un servidor MCP para dar al agente capacidades adicionales.",
  "settings.mcp.emptyTitle": "Aún no hay servidores MCP",
  "settings.mcp.failure.adviceTitle": "Pasos sugeridos",
  "settings.mcp.failure.coding_plan_required":
    "Esta cuenta no tiene un Coding Plan. Compra o configura un Coding Plan para usar este servidor MCP.",
  "settings.mcp.failure.config_invalid":
    "La configuración de MCP no es válida. Revisa la configuración del servidor.",
  "settings.mcp.failure.connection_failed":
    "No se pudo conectar con el servidor MCP. Inténtalo de nuevo más tarde.",
  "settings.mcp.failure.connection_timeout":
    "Se agotó el tiempo de conexión con el servidor MCP. Inténtalo de nuevo más tarde.",
  "settings.mcp.failure.errorDetails": "Detalles del error",
  "settings.mcp.failure.network_unreachable":
    "No se puede conectar con el servidor MCP. Revisa la red, el proxy y la URL del servidor.",
  "settings.mcp.failure.not_authenticated":
    "No has iniciado sesión. Inicia sesión en Quin para usar este servidor MCP.",
  "settings.mcp.failure.oauth_authorization_failed":
    "La autorización de MCP no se completó o se agotó el tiempo. Vuelve a autorizar.",
  "settings.mcp.failure.official_origin_untrusted":
    "La URL del servidor MCP no superó la comprobación de seguridad. Se bloqueó la conexión.",
  "settings.mcp.failure.process_start_failed":
    "No se pudo iniciar el proceso de MCP.",
  "settings.mcp.failure.protocol_error":
    "Falló la solicitud del protocolo MCP. Es posible que el cliente y el servidor no sean compatibles.",
  "settings.mcp.failure.protocol_negotiation_failed":
    "Falló la negociación del protocolo MCP. Es posible que la versión del servidor no sea compatible. Prueba a editar este servidor y cambiar la versión del protocolo a «Compatibilidad con versiones anteriores».",
  "settings.mcp.failure.rate_limited":
    "Demasiadas solicitudes MCP. Inténtalo de nuevo más tarde.",
  "settings.mcp.failure.runtime_unavailable":
    "El entorno de ejecución de MCP no está disponible. Revisa el plugin y las dependencias locales.",
  "settings.mcp.failure.server_internal_error":
    "El servicio MCP encontró un error interno. Inténtalo de nuevo más tarde.",
  "settings.mcp.failure.server_not_found":
    "No se encontró el servidor MCP. Revisa la configuración del plugin o del servidor.",
  "settings.mcp.failure.server_unavailable":
    "El servicio MCP no está disponible temporalmente. Inténtalo de nuevo más tarde.",
  "settings.mcp.failure.status_unavailable":
    "No se puede obtener el estado de MCP. Actualiza o reinicia el agente.",
  "settings.mcp.failure.technicalDetails": "Detalles",
  "settings.mcp.failure.tool_list_failed":
    "Se conectó con el servidor MCP, pero no se pudo obtener su lista de herramientas.",
  "settings.mcp.failure.unexpected_disconnect":
    "La conexión MCP se cerró de forma inesperada.",
  "settings.mcp.failureAdvice.config_invalid":
    "Revisa el comando, los argumentos, la dirección del servidor y las variables de entorno de MCP. Corrige la configuración y luego actualiza el estado.",
  "settings.mcp.failureAdvice.connection_failed":
    "Usa el error que aparece abajo para comprobar que el servidor está en ejecución y que la configuración y la red son correctas. Corrige el problema y luego actualiza el estado.",
  "settings.mcp.failureAdvice.connection_timeout":
    "Confirma que el servidor está en ejecución, revisa la red y el proxy, y consulta los registros del servidor. Si el inicio es lento, revisa el tiempo de espera de conexión configurado.",
  "settings.mcp.failureAdvice.network_unreachable":
    "Comprueba que el dispositivo que ejecuta MCP pueda acceder a la dirección del servidor. Revisa la configuración de proxy, VPN, firewall y puertos.",
  "settings.mcp.failureAdvice.oauth_authorization_failed":
    "Vuelve a abrir el enlace de autorización de este servidor MCP. Completa la autorización en el navegador, vuelve a Quin y actualiza el estado.",
  "settings.mcp.failureAdvice.process_start_failed":
    "En el dispositivo que ejecuta este MCP, revisa el comando de inicio, el directorio de trabajo, las rutas de los scripts y los permisos de ejecución. Instala las dependencias de Python desde el archivo de requisitos del plugin (como requirements.txt) con el intérprete o el entorno virtual de ese comando. Para los MCP de Node, revisa Node.js y las dependencias de paquetes. Actualiza el estado después de corregir el entorno.",
  "settings.mcp.failureAdvice.protocol_error":
    "Comprueba las versiones de MCP del cliente y del servidor, y revisa los errores de protocolo en los registros del servidor. Actualiza el plugin o el servidor si es necesario.",
  "settings.mcp.failureAdvice.protocol_negotiation_failed":
    "Comprueba las versiones de MCP que admite el servidor. Para un servidor antiguo, prueba el modo «Compatibilidad con versiones anteriores» en su configuración. Asegúrate de que los registros normales no se escriban en la salida del protocolo.",
  "settings.mcp.failureAdvice.rate_limited":
    "Deja de reintentar repetidamente. Actualiza el estado cuando se levante el límite de frecuencia y revisa los límites de solicitudes de la cuenta.",
  "settings.mcp.failureAdvice.runtime_unavailable":
    "En el dispositivo que ejecuta este MCP, instala o configura el entorno de ejecución necesario y asegúrate de que Quin pueda encontrar el comando de inicio.",
  "settings.mcp.failureAdvice.server_internal_error":
    "Inténtalo de nuevo más tarde. Si el problema persiste, comparte con el proveedor del servicio el error que aparece abajo y su ID de solicitud, si lo hay.",
  "settings.mcp.failureAdvice.server_not_found":
    "Revisa la dirección del servidor, la ruta y la versión del plugin. Si la dirección procede de un plugin, busca actualizaciones o contacta con el proveedor del plugin.",
  "settings.mcp.failureAdvice.server_unavailable":
    "Actualiza el estado más tarde. Si el problema persiste, comparte con el proveedor del servicio el error que aparece abajo y su ID de solicitud, si lo hay.",
  "settings.mcp.failureAdvice.status_unavailable":
    "Actualiza el estado. Si sigue sin estar disponible, reinicia el agente y revisa los registros en el dispositivo correspondiente.",
  "settings.mcp.failureAdvice.tool_list_failed":
    "Revisa los registros del servidor y confirma que tools/list devuelve una lista de herramientas MCP válida; luego actualiza el estado.",
  "settings.mcp.failureAdvice.unexpected_disconnect":
    "Revisa el error que aparece abajo y los registros del servidor. Comprueba si el proceso terminó, si falta una dependencia o si se interrumpió la conexión; luego actualiza el estado.",
  "settings.mcp.form.add": "Añadir",
  "settings.mcp.form.args": "Argumentos (separados por espacios)",
  "settings.mcp.form.backToList": "Atrás",
  "settings.mcp.form.command": "Comando",
  "settings.mcp.form.createDescription":
    "Rellena la nueva configuración de MCP y guárdala para volver a la lista.",
  "settings.mcp.form.createTitle": "Nuevo servidor MCP",
  "settings.mcp.form.editDescription":
    "Modifica la configuración actual de MCP y guárdala para volver a la lista.",
  "settings.mcp.form.editTitle": "Editar servidor MCP",
  "settings.mcp.form.envOptional": "Variables de entorno (opcional)",
  "settings.mcp.form.fullConfig": "Configuración completa",
  "settings.mcp.form.headersOptional": "Encabezados (opcional)",
  "settings.mcp.form.jsonParseError": "Error al analizar el JSON",
  "settings.mcp.form.mode.form": "Formulario",
  "settings.mcp.form.name": "Nombre",
  "settings.mcp.form.pasteHintMiddle": "o",
  "settings.mcp.form.pasteHintPrefix": "Puedes pegar",
  "settings.mcp.form.pasteHintSuffix": ".",
  "settings.mcp.form.protocolVersion": "Versión del protocolo",
  "settings.mcp.form.protocolVersion.auto": "Automático (recomendado)",
  "settings.mcp.form.protocolVersion.legacy":
    "Compatibilidad con versiones anteriores",
  "settings.mcp.form.protocolVersion.modern": "v2",
  "settings.mcp.form.timeoutMs": "Tiempo de espera (ms)",
  "settings.mcp.form.type": "Tipo",
  "settings.mcp.form.type.sse": "SSE (Server-Sent Events)",
  "settings.mcp.form.type.stdio": "stdio (comando local)",
  "settings.mcp.group.local": "Servidores MCP configurados",
  "settings.mcp.group.plugin": "Servidores MCP de plugins",
  "settings.mcp.host.active": "Integrado en el Host",
  "settings.mcp.host.activeDescription":
    "Quin Work proporciona este servidor MCP para el plugin {pluginName}. El Host gestiona su identidad de ejecución.",
  "settings.mcp.import.action": "Importar",
  "settings.mcp.import.open": "Importar servidores MCP de agentes externos",
  "settings.mcp.oauth.openAuthorization": "Abrir autorización",
  "settings.mcp.plugin.active": "Integrado",
  "settings.mcp.plugin.activeDescription":
    "Este servidor MCP lo proporciona un plugin activado y lo gestiona ese plugin.",
  "settings.mcp.plugin.authorizationRequired": "Autorización necesaria",
  "settings.mcp.plugin.authorizationRequiredDescription":
    "Abre la autorización para terminar de conectar este servidor MCP del plugin.",
  "settings.mcp.plugin.connected": "Conectado",
  "settings.mcp.plugin.connectedDescription":
    "Este servidor MCP del plugin está conectado y disponible.",
  "settings.mcp.plugin.connecting": "Conectando",
  "settings.mcp.plugin.connectingDescription":
    "Este servidor MCP del plugin se está conectando a su entorno de ejecución.",
  "settings.mcp.plugin.disabled": "Plugin desactivado",
  "settings.mcp.plugin.disabledDescription":
    "Este servidor MCP está integrado en un plugin. Activa el plugin para cargarlo.",
  "settings.mcp.plugin.disconnected": "Desconectado",
  "settings.mcp.plugin.disconnectedDescription":
    "Este servidor MCP del plugin está cargado, pero no está conectado en este momento.",
  "settings.mcp.plugin.unavailable": "No cargado",
  "settings.mcp.plugin.unavailableDescription":
    "Este plugin declara el servidor MCP, pero no está cargado en este momento. Revisa los diagnósticos del plugin.",
  "settings.mcp.refreshFailed":
    "No se pudo actualizar el estado de MCP: {error}",
  "settings.mcp.remoteContext": "Espacio de trabajo remoto actual: {target}",
  "settings.mcp.remoteSync.empty":
    "No se encontraron servidores MCP de usuario locales.",
  "settings.mcp.remoteSync.existing": "Ya existe en el remoto",
  "settings.mcp.remoteSync.failed": "Falló",
  "settings.mcp.remoteSync.filteredEmpty":
    "Todos los servidores MCP de usuario locales ya existen en el host remoto.",
  "settings.mcp.remoteSync.loading": "Cargando servidores MCP locales...",
  "settings.mcp.remoteSync.noSelection":
    "Selecciona al menos un servidor MCP que falte.",
  "settings.mcp.remoteSync.open": "Sincronizar MCP",
  "settings.mcp.remoteSync.resultEmpty":
    "No se devolvió ningún resultado de sincronización de MCP.",
  "settings.mcp.remoteSync.selectAll": "Seleccionar todo",
  "settings.mcp.remoteSync.selectionCount": "{selected}/{total} seleccionados",
  "settings.mcp.remoteSync.showExisting":
    "Mostrar servidores MCP remotos existentes",
  "settings.mcp.remoteSync.skipped": "Omitido",
  "settings.mcp.remoteSync.start": "Sincronizar seleccionados",
  "settings.mcp.remoteSync.synced": "Sincronizado",
  "settings.mcp.remoteSync.syncing": "Sincronizando servidores MCP...",
  "settings.mcp.remoteSync.target": "Destino: {target}",
  "settings.mcp.remoteSync.title":
    "Sincronizar servidores MCP con el destino remoto",
  "settings.mcp.remoteSync.warningDescription":
    "La sincronización copia la configuración de los servidores MCP de usuario locales al host remoto. Las URL MCP HTTP se copian y las rutas MCP del sistema de archivos se reescriben para el espacio de trabajo remoto elegido, pero no se puede garantizar que todos los datos dependientes y las capacidades del entorno del sistema estén disponibles. Si un servidor MCP no funciona por el entorno remoto, los permisos o dependencias faltantes, instálalo o añade las dependencias en el servidor remoto.",
  "settings.mcp.remoteSync.warningTitle":
    "Disponibilidad de datos y entorno de MCP",
  "settings.mcp.searchPlaceholder": "Buscar servidores MCP…",
  "settings.mcp.status.connectedReason": "Conectado y disponible.",
  "settings.mcp.status.connectingReason":
    "Conectando con el entorno de ejecución de MCP.",
  "settings.mcp.status.disconnectedReason":
    "El servidor MCP no está conectado.",
  "settings.mcp.status.errorReason": "No se pudo conectar el servidor MCP.",
  "settings.mcp.status.toolCount": "{count} herramientas",
  "settings.mcp.status.unknownReason":
    "El estado del servidor MCP no está disponible.",
  "settings.mcp.statusOnlyUnsupported":
    "Este Quin Agent no puede actualizar el estado de OAuth. Actualiza o reinicia Quin y vuelve a abrir la configuración de MCP para realizar una actualización completa.",
  "settings.mcp.trust.action": "Confiar",
  "settings.mcp.trust.deny": "Denegar",
  "settings.mcp.trust.failed":
    "La declaración cambió o la confianza no está disponible. Actualiza e inténtalo de nuevo.",
  "settings.mcp.trust.pending":
    "La declaración actual está pendiente de confianza",
  "settings.mcp.trust.pendingRemote":
    "La declaración actual espera confianza. Apruébala en la aplicación de escritorio para conectar.",
  "settings.mcp.trust.revoke": "Revocar confianza",
  "settings.mcp.trust.trusted": "Se confía en la declaración actual",
  "settings.mcpServers.import.clearAll": "Deseleccionar todo",
  "settings.mcpServers.import.collapseSource": "Ocultar servidores MCP",
  "settings.mcpServers.import.deselectSource":
    "Deseleccionar todos los servidores MCP de esta fuente",
  "settings.mcpServers.import.empty":
    "No se encontraron servidores MCP importables. Revisa los archivos de configuración de MCP de los agentes externos y vuelve a buscar.",
  "settings.mcpServers.import.expandSource": "Mostrar servidores MCP",
  "settings.mcpServers.import.failed": "Error",
  "settings.mcpServers.import.finish": "Listo",
  "settings.mcpServers.import.imported": "Importado",
  "settings.mcpServers.import.importing": "Importando servidores MCP en Quin",
  "settings.mcpServers.import.itemCount": "{count} servidores MCP",
  "settings.mcpServers.import.open":
    "Importar servidores MCP de agentes externos",
  "settings.mcpServers.import.resultEmpty":
    "No se devolvieron resultados de servidores MCP.",
  "settings.mcpServers.import.resultList": "Resultados de los servidores MCP",
  "settings.mcpServers.import.scanning":
    "Buscando servidores MCP importables...",
  "settings.mcpServers.import.scope.global": "Global",
  "settings.mcpServers.import.scope.project": "Proyecto",
  "settings.mcpServers.import.scopeEmpty":
    "No se encontraron servidores MCP en este ámbito.",
  "settings.mcpServers.import.scopeLabel": "Ámbito",
  "settings.mcpServers.import.selectAll": "Seleccionar todo",
  "settings.mcpServers.import.selectSource":
    "Seleccionar todos los servidores MCP de esta fuente",
  "settings.mcpServers.import.selectionCount":
    "{selected}/{total} seleccionados",
  "settings.mcpServers.import.skipReason.sameNameExists":
    "El servidor ya existe",
  "settings.mcpServers.import.skipped": "Omitido",
  "settings.mcpServers.import.start":
    "Importar los servidores MCP seleccionados",
  "settings.mcpServers.import.summary":
    "Se encontraron {count} servidores MCP importables",
  "settings.mcpServers.import.target.global": "Importar al ámbito global",
  "settings.mcpServers.import.target.project": "Importar al proyecto",
  "settings.mcpServers.import.targetLabel": "Destino de importación",
  "settings.mcpServers.import.title":
    "Importar servidores MCP de agentes externos",
  "settings.mcpTitle": "Servidores MCP",
  "settings.memory": "Memoria",
  "settings.memory.badge.ignored": "Ignorado",
  "settings.memory.badge.pinned": "Fijado",
  "settings.memory.clear": "Borrar recuerdos",
  "settings.memory.clearConfirm":
    "¿Borrar los {count} recuerdos de este espacio de trabajo? Las copias exportadas no se ven afectadas, pero el borrado no se puede deshacer.",
  "settings.memory.editor.back": "Volver a los recuerdos",
  "settings.memory.editor.confidence": "Confianza",
  "settings.memory.editor.confidence.high": "Alta",
  "settings.memory.editor.confidence.low": "Baja",
  "settings.memory.editor.confidence.medium": "Media",
  "settings.memory.editor.confidence.unrated": "Sin valorar",
  "settings.memory.editor.confidenceDescription":
    "Tu seguridad de que este recuerdo seguirá siendo útil. «Sin valorar» no es lo mismo que «baja», así que las entradas sin valorar nunca se retiran por baja confianza.",
  "settings.memory.editor.conflict":
    "El archivo cambió en el disco (puede que la extracción de recuerdos lo haya escrito). Recarga antes de guardar.",
  "settings.memory.editor.content": "Contenido del recuerdo",
  "settings.memory.editor.copySessionId": "Copiar ID de sesión",
  "settings.memory.editor.deleteConfirm":
    "¿Eliminar este recuerdo? No se puede deshacer.",
  "settings.memory.editor.expiresAt": "Caduca el",
  "settings.memory.editor.expiresAtDescription":
    "Deja de inyectarse al final de ese día. Déjalo vacío para que no caduque.",
  "settings.memory.editor.ignore": "Ignorar",
  "settings.memory.editor.ignoreDescription":
    "Mantén este recuerdo fuera de la recuperación. El archivo permanece en el disco y puedes deshacerlo en cualquier momento.",
  "settings.memory.editor.indexReadOnly":
    "Quin Work mantiene MEMORY.md automáticamente, por eso no se puede editar ni eliminar aquí.",
  "settings.memory.editor.invalidated": "Marcar como no válido",
  "settings.memory.editor.invalidatedDescription":
    "Nuevos hechos han invalidado este recuerdo: el archivo permanece en el disco pero ya no se inyecta.",
  "settings.memory.editor.jumpOtherWorkspace":
    "No se puede confirmar que este recuerdo pertenezca al espacio de trabajo actual, así que no se abre aquí (copia el ID de sesión para encontrarlo).",
  "settings.memory.editor.jumpSession": "Volver a la sesión",
  "settings.memory.editor.originSession": "De la sesión",
  "settings.memory.editor.pin": "Fijar",
  "settings.memory.editor.pinDescription":
    "Incluye este recuerdo en cada solicitud, sin competir por la puntuación de recuperación.",
  "settings.memory.editor.reload": "Recargar",
  "settings.memory.editor.revert": "Revertir cambios",
  "settings.memory.editor.saving": "Guardando…",
  "settings.memory.editor.sessionCopied": "Copiado",
  "settings.memory.editor.stale": "Actualizado en el disco",
  "settings.memory.mergeConfirm":
    "¿Fusionar «{source}» en «{target}»? El contenido de {source} se añade a {target} con una marca de origen y después se elimina {source}.",
  "settings.memory.mergeInto": "Fusionar en…",
  "settings.memory.sweep.apply": "Limpiar estas entradas",
  "settings.memory.sweep.dismiss": "Ahora no",
  "settings.memory.sweep.reason.expired": "Caducado ({date})",
  "settings.memory.sweep.reason.invalidated":
    "Sustituido por hechos más recientes",
  "settings.memory.sweep.title": "Se recomienda limpiar {count} recuerdos",
  "settings.memory.sweepInterval": "Intervalo de revisión (horas)",
  "settings.memory.sweepIntervalDescription":
    "Con qué frecuencia se revisan los recuerdos en busca de caducidad, invalidación y duplicados. Solo informa: nada se elimina automáticamente. Usa 0 para desactivar la revisión programada.",
  "settings.memory.viewer.collapse": "Contraer elementos de memoria",
  "settings.memory.viewer.description":
    "Explora las memorias guardadas por espacio de trabajo en este dispositivo.",
  "settings.memory.viewer.disabled":
    "Activa la memoria del espacio de trabajo para ver las memorias guardadas.",
  "settings.memory.viewer.empty":
    "No hay memorias guardadas de espacios de trabajo",
  "settings.memory.viewer.expand": "Expandir elementos de memoria",
  "settings.memory.viewer.fileChanged":
    "Este archivo de memoria se actualizó mientras se leía. Vuelve a abrirlo o actualiza la lista de archivos.",
  "settings.memory.viewer.fileDeleted":
    "Este archivo de memoria se ha eliminado. Actualiza la lista de archivos.",
  "settings.memory.viewer.fileLoading": "Cargando archivo…",
  "settings.memory.viewer.fileTooLarge":
    "Este archivo de memoria supera el límite de vista previa de 5 MiB.",
  "settings.memory.viewer.files": "Archivos",
  "settings.memory.viewer.filesEmpty":
    "Este espacio de trabajo aún no tiene recuerdos.",
  "settings.memory.viewer.indexMissing": "MEMORY.md (no generado)",
  "settings.memory.viewer.itemCount.one": "{count} elemento",
  "settings.memory.viewer.itemCount.other": "{count} elementos",
  "settings.memory.viewer.loading": "Cargando memorias…",
  "settings.memory.viewer.localOnly":
    "Los detalles de memoria solo están disponibles en la aplicación de escritorio local. Abre allí la configuración de Memoria para verlos.",
  "settings.memory.viewer.match.content": "Coincidencia: contenido",
  "settings.memory.viewer.match.description": "Coincidencia: descripción",
  "settings.memory.viewer.match.name": "Coincidencia: nombre",
  "settings.memory.viewer.memoryCount.one": "{count} memoria",
  "settings.memory.viewer.memoryCount.other": "{count} memorias",
  "settings.memory.viewer.noSelection":
    "Selecciona un archivo de memoria para previsualizarlo.",
  "settings.memory.viewer.projectsDescription":
    "Selecciona un proyecto para ver todas sus memorias guardadas.",
  "settings.memory.viewer.refresh": "Actualizar",
  "settings.memory.viewer.searchEmpty":
    "No se encontraron archivos de memoria.",
  "settings.memory.viewer.searchPlaceholder": "Buscar archivos de memoria…",
  "settings.memory.viewer.searchReading":
    "Leyendo el contenido de las entradas para buscar…",
  "settings.memory.viewer.searchSkipped":
    "No se buscaron {count} entradas (no se pudo leer su contenido).",
  "settings.memory.viewer.title":
    "Memorias guardadas de los espacios de trabajo",
  "settings.memory.viewer.tree": "Archivos de memoria",
  "settings.memory.viewer.updated.date": "{date} {time}",
  "settings.memory.viewer.updated.dateMonthDay": "{day}/{month}",
  "settings.memory.viewer.updated.dateYearMonthDay": "{day}/{month}/{year}",
  "settings.memory.viewer.updated.justNow": "Ahora mismo",
  "settings.memory.viewer.updated.minutesAgo": "Hace {count} min",
  "settings.memory.viewer.updated.today": "Hoy {time}",
  "settings.memory.viewer.updated.weekday": "{weekday} {time}",
  "settings.memory.viewer.updated.weekdayZh": "{weekday}",
  "settings.memory.viewer.updated.yesterday": "Ayer {time}",
  "settings.memory.viewer.workspaceSearchEmpty":
    "No se encontraron espacios de trabajo.",
  "settings.memory.viewer.workspaceSearchPlaceholder":
    "Buscar espacios de trabajo…",
  "settings.memory.viewer.workspaces": "Espacios de trabajo",
  "settings.memory.workspaceMemory": "Memoria del espacio de trabajo",
  "settings.memoryDescription":
    "Guarda y reutiliza contexto a largo plazo en los espacios de trabajo. Se aplica a las sesiones nuevas y puede aumentar las solicitudes al modelo y el coste en tokens.",
  "settings.messageStreamShowReasoning": "Mostrar razonamiento",
  "settings.messageStreamShowReasoningDescription":
    "Muestra el razonamiento completo en el flujo de mensajes. Si está desactivado, el primer razonamiento de cada turno sigue visible.",
  "settings.messageStreamShowTodos": "Mostrar pendientes",
  "settings.messageStreamShowTodosDescription":
    "Muestra las tarjetas de la herramienta Todo en el flujo de mensajes. ",
  "settings.migration.badge.localOnly": "Registros locales de Claude",
  "settings.migration.badge.manualOnly": "Solo manual",
  "settings.migration.candidatesCount": "{count} candidatas",
  "settings.migration.candidatesDescription":
    "Selecciona una o más sesiones para importar. Cada sesión importada se añade a la lista de tareas de su propio espacio de trabajo.",
  "settings.migration.candidatesTitle": "Candidatas",
  "settings.migration.clearSelection": "Borrar",
  "settings.migration.currentWorkspace": "Espacio de trabajo actual",
  "settings.migration.currentWorkspaceDescription":
    "Es solo un filtro opcional. Si no eliges el espacio de trabajo actual, el análisis abarca todos los registros de Claude.",
  "settings.migration.emptyDescription":
    "Ajusta los filtros y haz clic en «Analizar sesiones» para cargar los resultados coincidentes.",
  "settings.migration.emptyTitle": "Aún no hay sesiones candidatas",
  "settings.migration.failedTitle": "Errores",
  "settings.migration.filtersDescription":
    "Filtra por espacio de trabajo, actividad reciente y número de resultados, y luego obtén manualmente las sesiones candidatas.",
  "settings.migration.filtersTitle": "Filtros",
  "settings.migration.importFailedDescription":
    "Error en la migración: {error}",
  "settings.migration.importFailedTitle": "Error al importar",
  "settings.migration.importSelected": "Importar seleccionadas",
  "settings.migration.limitHint":
    "Este análisis devolverá hasta {max} sesiones.",
  "settings.migration.limitLabel": "Máximo de resultados",
  "settings.migration.noticeDescription":
    "La migración copia los archivos jsonl nativos y genera instantáneas mínimas de las tareas. Sin filtro de espacio de trabajo, el análisis abarca todos los registros de Claude e importa cada sesión a su propio espacio de trabajo de origen.",
  "settings.migration.noticeTitle": "Cómo funciona la migración",
  "settings.migration.range.30d": "Últimos 30 días",
  "settings.migration.range.7d": "Últimos 7 días",
  "settings.migration.range.90d": "Últimos 90 días",
  "settings.migration.range.all": "Todo el tiempo",
  "settings.migration.rangeLabel": "Actividad reciente",
  "settings.migration.reason.session_not_found_or_workspace_mismatch":
    "No se encontró la sesión de origen o ya no coincide con el filtro de espacio de trabajo actual.",
  "settings.migration.resultSummary":
    "Importadas: {imported}; omitidas: {skipped}; con errores: {failed}.",
  "settings.migration.resultTitle": "Resultado de la última migración",
  "settings.migration.scan": "Analizar sesiones",
  "settings.migration.scanFailedDescription":
    "No se pudo leer el historial nativo de Claude: {error}",
  "settings.migration.scanFailedTitle": "Error en el análisis",
  "settings.migration.sectionDescription":
    "Analiza el historial nativo de Claude Code en este equipo, filtra opcionalmente por espacio de trabajo y período de actividad, y luego importa las sesiones seleccionadas a sus listas de tareas correspondientes en Quin.",
  "settings.migration.sectionTitle": "Migración del historial de Claude",
  "settings.migration.selectAll": "Seleccionar todo",
  "settings.migration.selectedCount": "{count} seleccionadas",
  "settings.migration.skippedTitle": "Omitidas",
  "settings.migration.sourceDirectory": "Directorio de origen",
  "settings.migration.title": "Migración",
  "settings.migration.unsupported.desktopOnly":
    "Por ahora, la migración solo está disponible en escritorio.",
  "settings.migration.unsupported.title":
    "La migración no está disponible aquí",
  "settings.migration.updatedAt": "Última actividad: {time}",
  "settings.migration.workspaceEmpty":
    "No hay ningún espacio de trabajo activo en esta página. Aun así, puedes analizar todos los registros.",
  "settings.migration.workspaceFilter.all": "Todos los espacios de trabajo",
  "settings.migration.workspaceFilter.current":
    "Solo el espacio de trabajo actual",
  "settings.migration.workspaceFilterLabel": "Filtro de espacio de trabajo",
  "settings.migration.workspacePathLabel": "Espacio de trabajo",
  "settings.mobile.title": "Móvil",
  "settings.modelIoFullRetention": "Conservar la E/S completa del modelo",
  "settings.modelIoFullRetentionDescription":
    "Conserva las solicitudes y respuestas completas del modelo sin compresión, límites de tamaño ni eliminación automática.",
  "settings.modelIoPersist": "Escribir E/S del modelo en disco",
  "settings.modelIoPersistDescription":
    "Desactivado por defecto. Si lo activas, las peticiones y respuestas del modelo se conservan en esta máquina para depuración; desactívalo de nuevo para dejar de escribir.",
  "settings.modelProvider.accountProviderConfigMissing":
    "La configuración del proveedor de la cuenta no está disponible. Actualiza e inténtalo de nuevo.",
  "settings.modelProvider.add": "Añadir proveedor",
  "settings.modelProvider.addFromCatalog": "Catálogo de proveedores",
  "settings.modelProvider.addModel": "Añadir modelo",
  "settings.modelProvider.addProviderAction": "Añadir proveedor",
  "settings.modelProvider.addProviderDescription":
    "Configura un endpoint de API personalizado y un modelo inicial.",
  "settings.modelProvider.addProviderModelReminder":
    "Añade al menos un modelo antes de añadir el proveedor.",
  "settings.modelProvider.addProviderTitle": "Añadir proveedor de modelos",
  "settings.modelProvider.addPureCustom": "Endpoint personalizado",
  "settings.modelProvider.advanced": "Configuración avanzada",
  "settings.modelProvider.advancedConfig": "Configuración avanzada",
  "settings.modelProvider.anthropicEndpoint": "Endpoint de Anthropic",
  "settings.modelProvider.anthropicEndpointPlaceholder":
    "p. ej., https://api.anthropic.com",
  "settings.modelProvider.apiFormat": "Formato de API",
  "settings.modelProvider.apiFormat.anthropicMessages":
    "Anthropic messages (/anthropic/v1/messages)",
  "settings.modelProvider.apiFormat.chatCompletions":
    "Chat completions (/v1/chat/completions)",
  "settings.modelProvider.apiFormat.responses": "Responses (/responses)",
  "settings.modelProvider.apiFormat.short.anthropicMessages": "Anthropic",
  "settings.modelProvider.apiFormat.short.chatCompletions": "Chat",
  "settings.modelProvider.apiFormat.short.responses": "Responses",
  "settings.modelProvider.apiFormat.title.anthropicMessages":
    "Anthropic messages",
  "settings.modelProvider.apiFormat.title.chatCompletions": "Chat completions",
  "settings.modelProvider.apiFormat.title.responses": "Responses",
  "settings.modelProvider.apiKey": "Clave de API",
  "settings.modelProvider.apiKeyDisabledHint":
    "Configura una clave de API para activar este proveedor.",
  "settings.modelProvider.apiKeyPlaceholder": "Introduce la clave de API",
  "settings.modelProvider.baseUrl": "URL base",
  "settings.modelProvider.baseUrlPlaceholder": "https://api.example.com/v1",
  "settings.modelProvider.cancel": "Cancelar",
  "settings.modelProvider.capabilities": "Funciones del modelo",
  "settings.modelProvider.capability.embedding": "Embeddings",
  "settings.modelProvider.capability.image": "Generación de imágenes",
  "settings.modelProvider.capability.stt": "Reconocimiento de voz (ASR)",
  "settings.modelProvider.capability.text": "Texto",
  "settings.modelProvider.capability.tts": "Síntesis de voz (TTS)",
  "settings.modelProvider.capability.ocr": "OCR",
  "settings.modelProvider.capability.video": "Generación de vídeo",
  "settings.modelProvider.capabilityHint":
    "Las capacidades sin marcar nunca se enrutan a este proveedor; texto es la predeterminada y no se puede desactivar.",
  "settings.modelProvider.catalogProviderEmpty":
    "No se encontraron proveedores",
  "settings.modelProvider.catalogProviderSearch": "Buscar proveedores",
  "settings.modelProvider.catalogProviderSelect": "Seleccionar proveedor",
  "settings.modelProvider.claudeMapping": "Asignación de modelos de Claude",
  "settings.modelProvider.claudeMappingDescription":
    "Elige un modelo equivalente para cada ranura de modelo de Claude",
  "settings.modelProvider.codingPlan.audience.enterprise": "Empresa",
  "settings.modelProvider.codingPlan.audience.personal": "Particulares",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.summary":
    "Cuota de uso básica",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.summary":
    "20 veces la cuota de uso de Lite + todas las ventajas de Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.summary":
    "5 veces la cuota de uso de Lite + todas las ventajas de Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail0":
    "Cuota de uso básica",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail1":
    "Iteración ligera en repositorios pequeños",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail2":
    "Acceso progresivo a los modelos más recientes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail3":
    "Más de 20 herramientas de programación",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail0":
    "20 veces la cuota de uso de Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail1":
    "Trabajo a fondo en repositorios medianos y grandes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail2":
    "Acceso anticipado a los modelos más recientes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail3":
    "Prioridad de recursos en horas punta",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail0":
    "5 veces la cuota de uso de Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail1":
    "Desarrollo diario en repositorios medianos",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail2":
    "Acceso prioritario a los modelos más recientes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail3":
    "Herramientas MCP seleccionadas",
  "settings.modelProvider.codingPlan.bigmodel.registerAction": "Registrarse",
  "settings.modelProvider.codingPlan.bigmodel.unregisteredHint":
    "Esta cuenta de BigModel aún no está registrada. Regístrate primero.",
  "settings.modelProvider.codingPlan.billingDiscountInfo.open":
    "Ver detalles de la campaña de cuota del 150 %",
  "settings.modelProvider.codingPlan.cancelUpgrade": "Volver",
  "settings.modelProvider.codingPlan.checkingPlans": "Comprobando...",
  "settings.modelProvider.codingPlan.connect": "Conectar con {provider}",
  "settings.modelProvider.codingPlan.currentPlan": "Actual",
  "settings.modelProvider.codingPlan.description.checking":
    "Comprobando las ventajas del Coding Plan con la clave de API del proveedor actual.",
  "settings.modelProvider.codingPlan.description.credentialFailed":
    "No se pudo obtener tu plan. Vuelve a iniciar sesión e inténtalo de nuevo.",
  "settings.modelProvider.codingPlan.description.disconnected":
    "Conéctate para ver las ventajas del Coding Plan.",
  "settings.modelProvider.codingPlan.description.notPurchased":
    "No se encontró ningún Coding Plan activo para la clave de API o la cuenta actual.",
  "settings.modelProvider.codingPlan.description.purchased":
    "El Coding Plan está activo y este proveedor puede usarlo.",
  "settings.modelProvider.codingPlan.description.unavailable":
    "No se pudieron verificar las ventajas del Coding Plan. Vuelve a conectarte e inténtalo de nuevo.",
  "settings.modelProvider.codingPlan.description.unsupported":
    "Este proveedor aún no admite la comprobación del estado del Coding Plan.",
  "settings.modelProvider.codingPlan.disconnect": "Desvincular",
  "settings.modelProvider.codingPlan.dynamicUnsupportedDescription":
    "Por ahora, la suscripción desde la aplicación solo está disponible para el Coding Plan de Z.ai / BigModel.",
  "settings.modelProvider.codingPlan.dynamicUnsupportedTitle":
    "Los planes dinámicos no están disponibles",
  "settings.modelProvider.codingPlan.enterprise.amountDetails":
    "Detalle del importe",
  "settings.modelProvider.codingPlan.enterprise.autoRenewAuthorization":
    "Nos autorizas a activar la renovación automática por ti",
  "settings.modelProvider.codingPlan.enterprise.balanceAvailable":
    "Disponible: {amount}",
  "settings.modelProvider.codingPlan.enterprise.balanceTitle":
    "Deducción del saldo",
  "settings.modelProvider.codingPlan.enterprise.benefitBilling":
    "Facturación y pago centralizados",
  "settings.modelProvider.codingPlan.enterprise.benefitQuota":
    "Cuota de programación del equipo",
  "settings.modelProvider.codingPlan.enterprise.benefitSeats":
    "Acceso de equipo por puestos",
  "settings.modelProvider.codingPlan.enterprise.calculateDescription":
    "El importe a pagar se actualizará cuando el cálculo del pedido esté listo.",
  "settings.modelProvider.codingPlan.enterprise.calculating": "Calculando",
  "settings.modelProvider.codingPlan.enterprise.cancel": "Cancelar",
  "settings.modelProvider.codingPlan.enterprise.cashBalance":
    "Saldo en efectivo",
  "settings.modelProvider.codingPlan.enterprise.cashBalanceDeduction":
    "Deducción del saldo en efectivo",
  "settings.modelProvider.codingPlan.enterprise.choosePurchaseMethod":
    "Modalidad de servicio",
  "settings.modelProvider.codingPlan.enterprise.configTitle":
    "Configuración del plan de equipo",
  "settings.modelProvider.codingPlan.enterprise.confirmPay":
    "Confirmar y pagar",
  "settings.modelProvider.codingPlan.enterprise.confirmTitle":
    "Comprar el plan empresarial de {product}",
  "settings.modelProvider.codingPlan.enterprise.continuousDescription":
    "Se renueva automáticamente según el periodo de facturación seleccionado.",
  "settings.modelProvider.codingPlan.enterprise.currentCashBalance":
    "Saldo actual de la cuenta: {amount}",
  "settings.modelProvider.codingPlan.enterprise.currentGiftBalance":
    "Saldo de regalo actual: {amount}",
  "settings.modelProvider.codingPlan.enterprise.duration": "Duración",
  "settings.modelProvider.codingPlan.enterprise.durationDiscountOption":
    "10 % de descuento",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.month":
    "meses",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.year": "años",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.month": "mes",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.quarter": "trim.",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.year": "año",
  "settings.modelProvider.codingPlan.enterprise.giftBalance": "Saldo de regalo",
  "settings.modelProvider.codingPlan.enterprise.giftBalanceDeduction":
    "Deducción del saldo de regalo",
  "settings.modelProvider.codingPlan.enterprise.oneTimeDescription":
    "Compra única por la duración seleccionada.",
  "settings.modelProvider.codingPlan.enterprise.orderDiscount":
    "Descuento de {discount}",
  "settings.modelProvider.codingPlan.enterprise.orderOriginalAmount":
    "Importe original del pedido",
  "settings.modelProvider.codingPlan.enterprise.packageSeats":
    "Puestos del plan",
  "settings.modelProvider.codingPlan.enterprise.packageType": "Tipo de plan",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipComplete":
    "Una vez completado el pago, los precios empresariales y las ventajas del Coding Plan se actualizarán automáticamente.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipDeduction":
    "Las deducciones del saldo y del saldo de regalo se basan en el cálculo confirmado en la página de confirmación de pago.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipTotal":
    "El importe del QR es el total calculado según los puestos y la duración de la compra.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.title":
    "Pago del plan empresarial de {product}",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesDescription":
    "BigModel calcula las deducciones del saldo y del saldo de regalo. Las suscripciones continuas deben mantener al menos el importe de pago a terceros requerido.",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesTitle":
    "Notas de pago",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderCancel":
    "Cancelar pedido",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderContinue":
    "Continuar con el pago",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderDescription":
    "¿Quieres continuar? Puedes cancelar este pedido y elegir un nuevo plan, o seguir pagando el pedido original.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderProductMissing":
    "No se encontró el plan de este pedido sin pagar. Actualiza los planes y vuelve a intentarlo.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderTitle":
    "Tienes un pedido sin pagar",
  "settings.modelProvider.codingPlan.enterprise.productsEmptyDescription":
    "No hay planes de equipo disponibles en este momento.",
  "settings.modelProvider.codingPlan.enterprise.productsError":
    "No se pudieron cargar los planes de equipo",
  "settings.modelProvider.codingPlan.enterprise.productsLoadingDescription":
    "Cargando los precios del plan de equipo desde BigModel.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethod":
    "Modalidad de servicio",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodDescription":
    "Nos autorizas a activar la renovación automática por ti. Selecciona la modalidad de servicio, los puestos y la duración de la compra única antes de confirmar el pago.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipDescription":
    "1. La compra mensual única solo admite 1, 3, 6 o 12 meses. 12 meses tienen un 10 % de descuento.\n2. Suscripción continua: la renovación automática deduce en este orden: saldo de regalo > saldo > Alipay.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipTitle":
    "Detalles de la modalidad de servicio",
  "settings.modelProvider.codingPlan.enterprise.recharge": "Recargar",
  "settings.modelProvider.codingPlan.enterprise.refresh": "Actualizar",
  "settings.modelProvider.codingPlan.enterprise.seatCountValue":
    "{count} puestos",
  "settings.modelProvider.codingPlan.enterprise.seatInputUnit": "puestos",
  "settings.modelProvider.codingPlan.enterprise.seatMonthlyPrice":
    "{price} / puesto / mes",
  "settings.modelProvider.codingPlan.enterprise.seatQuantity": "Puestos",
  "settings.modelProvider.codingPlan.enterprise.seats": "Puestos",
  "settings.modelProvider.codingPlan.enterprise.seatsUnit": "puestos",
  "settings.modelProvider.codingPlan.enterprise.singleSeatFrom":
    "Precio por puesto",
  "settings.modelProvider.codingPlan.enterprise.singleSeatPrice":
    "precio por puesto",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementLink":
    "Acuerdo de compra del plan de equipo",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementPrefix":
    "Acepto el ",
  "settings.modelProvider.codingPlan.enterprise.tier.lite": "Lite",
  "settings.modelProvider.codingPlan.enterprise.tier.max": "Max",
  "settings.modelProvider.codingPlan.enterprise.tier.pro": "Pro",
  "settings.modelProvider.codingPlan.enterprise.unit.monthly": "/ puesto / mes",
  "settings.modelProvider.codingPlan.enterprise.unit.quarterly":
    "/ puesto / trimestre",
  "settings.modelProvider.codingPlan.enterprise.unit.yearly": "/ puesto / año",
  "settings.modelProvider.codingPlan.enterprise.unitPrice": "Precio por puesto",
  "settings.modelProvider.codingPlan.enterprise.useCashBalance": "Usar saldo",
  "settings.modelProvider.codingPlan.enterprise.useGiftBalance":
    "Usar saldo de regalo",
  "settings.modelProvider.codingPlan.expiresAt": "Caduca el {date}",
  "settings.modelProvider.codingPlan.login": "Iniciar sesión en {provider}",
  "settings.modelProvider.codingPlan.manage": "Gestionar",
  "settings.modelProvider.codingPlan.monthlyEquivalent":
    "Equivale a {price}/mes",
  "settings.modelProvider.codingPlan.monthlyFlexibleBilling":
    "Facturación mensual flexible",
  "settings.modelProvider.codingPlan.nextResetAt":
    "La cuota se restablece el {date}",
  "settings.modelProvider.codingPlan.openApiKeyProvider":
    "Abrir BigModel - Clave de API",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyAfterSupportedProducts":
    ". Queda estrictamente prohibido compartirlo, revenderlo, transferirlo o permitir el acceso a terceros. Cualquier uso indebido, no autorizado o que infrinja las políticas puede dar lugar a la restricción o suspensión inmediata de la cuenta sin reembolso. Cumple con nuestros ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyBetween":
    " y ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyPrefix":
    "El GLM Coding Plan está estrictamente limitado al uso por parte del suscriptor dentro de ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicySuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyTitle":
    "Política de uso de la cuenta",
  "settings.modelProvider.codingPlan.overseasPayment.addCard": "Añadir tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.addCardBeforeConfirm":
    "Añade una tarjeta antes de confirmar.",
  "settings.modelProvider.codingPlan.overseasPayment.addressLine1":
    "Línea de dirección 1",
  "settings.modelProvider.codingPlan.overseasPayment.amount.currentPlanCredit":
    "Crédito del plan actual",
  "settings.modelProvider.codingPlan.overseasPayment.amount.deductions":
    "Deducciones",
  "settings.modelProvider.codingPlan.overseasPayment.amount.discountActivity":
    "Descuento",
  "settings.modelProvider.codingPlan.overseasPayment.amount.originalAmount":
    "Precio original",
  "settings.modelProvider.codingPlan.overseasPayment.amount.payAmount":
    "Importe a pagar",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationPrefix":
    "Aceptas que Z.ai cargue en tu tarjeta el importe anterior ahora y de forma recurrente según tu plan de suscripción hasta que canceles de acuerdo con nuestros ",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationSuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationTermsLink":
    "términos",
  "settings.modelProvider.codingPlan.overseasPayment.billingAddress":
    "Dirección de facturación",
  "settings.modelProvider.codingPlan.overseasPayment.cardElementMissing":
    "El campo de la tarjeta no está listo. Actualiza y vuelve a intentarlo.",
  "settings.modelProvider.codingPlan.overseasPayment.cardExpires":
    "Vence {month}/{year}",
  "settings.modelProvider.codingPlan.overseasPayment.cardInformation":
    "Información de la tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.cardPayment":
    "Tarjeta de crédito / débito",
  "settings.modelProvider.codingPlan.overseasPayment.cardsLoading":
    "Cargando tarjetas guardadas...",
  "settings.modelProvider.codingPlan.overseasPayment.changeCard":
    "Cambiar tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.city": "Ciudad",
  "settings.modelProvider.codingPlan.overseasPayment.close": "Quizás más tarde",
  "settings.modelProvider.codingPlan.overseasPayment.confirm": "Confirmar",
  "settings.modelProvider.codingPlan.overseasPayment.country": "País",
  "settings.modelProvider.codingPlan.overseasPayment.countryRequired":
    "Selecciona un país o región de facturación.",
  "settings.modelProvider.codingPlan.overseasPayment.deleteCard":
    "Eliminar tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.description":
    "Importe a pagar: {price}. Elige PayPal o continúa en la página de pago oficial de Z.ai.",
  "settings.modelProvider.codingPlan.overseasPayment.nameOnCard":
    "Nombre en la tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.noSavedCards":
    "Aún no hay tarjetas guardadas.",
  "settings.modelProvider.codingPlan.overseasPayment.payWithCard":
    "Pagar con tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.paypal": "PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalAuthorize":
    "Continuar a PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalContinue":
    "Ya autoricé PayPal, continuar con el pago",
  "settings.modelProvider.codingPlan.overseasPayment.paypalDescription":
    "Abre la autorización de PayPal y luego vuelve aquí para continuar.",
  "settings.modelProvider.codingPlan.overseasPayment.period.month": "mes",
  "settings.modelProvider.codingPlan.overseasPayment.period.quarter":
    "trimestre",
  "settings.modelProvider.codingPlan.overseasPayment.period.year": "año",
  "settings.modelProvider.codingPlan.overseasPayment.policyLink": "Política",
  "settings.modelProvider.codingPlan.overseasPayment.postalCode":
    "Código postal",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.month":
    "Mensual",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.quarter":
    "Trimestral",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.year":
    "Anual",
  "settings.modelProvider.codingPlan.overseasPayment.refreshCards":
    "Actualizar tarjetas",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelPrefix":
    "Puedes desactivar la renovación automática al menos 1 día antes de la fecha de renovación en tu ",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelSuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCharge":
    "Se cobrará automáticamente {price} por {period}.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalChargeFallback":
    "Las próximas renovaciones seguirán el ciclo de suscripción que hayas seleccionado. El importe real de la renovación será el que figure en tu factura de renovación.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalDeduction":
    "Los pagos se descontarán primero de los créditos de bonificación, luego del saldo de tu cuenta y, por último, de tu tarjeta de crédito.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalMinimum":
    "Ten en cuenta que se aplica un pequeño importe mínimo al cobrar en tu tarjeta de crédito. Si el importe restante es inferior, redondearemos el cargo al alza para alcanzar ese mínimo.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalPolicyTitle":
    "Política de renovación",
  "settings.modelProvider.codingPlan.overseasPayment.renewalRecurring":
    "Los cargos ({period}) continuarán de forma recurrente hasta que canceles de acuerdo con nuestros Términos del servicio.",
  "settings.modelProvider.codingPlan.overseasPayment.saveCard":
    "Guardar tarjeta",
  "settings.modelProvider.codingPlan.overseasPayment.savedCards":
    "Tarjetas guardadas",
  "settings.modelProvider.codingPlan.overseasPayment.selectPaymentMethod":
    "Método de pago",
  "settings.modelProvider.codingPlan.overseasPayment.stripe3dsFailed":
    "La verificación 3DS de Stripe falló.",
  "settings.modelProvider.codingPlan.overseasPayment.stripeNotReady":
    "Stripe todavía se está cargando. Vuelve a intentarlo en un momento.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePaymentMethodFailed":
    "El método de pago de Stripe falló.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePublishableKeyMissing":
    "La introducción de tarjetas con Stripe no está configurada en esta compilación.",
  "settings.modelProvider.codingPlan.overseasPayment.subscriptionSettingLink":
    "configuración de suscripción",
  "settings.modelProvider.codingPlan.overseasPayment.supportedProductsLink":
    "productos con soporte oficial",
  "settings.modelProvider.codingPlan.overseasPayment.termsLink": "Términos",
  "settings.modelProvider.codingPlan.overseasPayment.title":
    "Pago global de {product}",
  "settings.modelProvider.codingPlan.paymentDialog.agreement":
    "Al pagar, aceptas los términos del servicio y de suscripción con renovación automática. Los productos virtuales no son reembolsables una vez pagados.",
  "settings.modelProvider.codingPlan.paymentDialog.agreementBetween": " y el ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementPrefix":
    "Al pagar, aceptas el ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementSuffix":
    ". Los productos virtuales no son reembolsables una vez pagados.",
  "settings.modelProvider.codingPlan.paymentDialog.alipayScan":
    "Escanea con Alipay para pagar",
  "settings.modelProvider.codingPlan.paymentDialog.close":
    "Cerrar diálogo de pago",
  "settings.modelProvider.codingPlan.paymentDialog.currentPlanCredit":
    "Valor restante del plan actual",
  "settings.modelProvider.codingPlan.paymentDialog.deductions": "Deducciones",
  "settings.modelProvider.codingPlan.paymentDialog.discountActivity":
    "Descuento",
  "settings.modelProvider.codingPlan.paymentDialog.originalAmount":
    "Precio del plan",
  "settings.modelProvider.codingPlan.paymentDialog.payAmount":
    "Importe a pagar",
  "settings.modelProvider.codingPlan.paymentDialog.planOverviewLink":
    "resumen de tu plan",
  "settings.modelProvider.codingPlan.paymentDialog.polling":
    "Esperando la confirmación del pago",
  "settings.modelProvider.codingPlan.paymentDialog.qrAlt": "Código QR de pago",
  "settings.modelProvider.codingPlan.paymentDialog.qrError":
    "No se pudo generar el código QR. Vuelve a intentarlo.",
  "settings.modelProvider.codingPlan.paymentDialog.qrExpired":
    "El código QR ha caducado",
  "settings.modelProvider.codingPlan.paymentDialog.qrLoading":
    "Generando código QR",
  "settings.modelProvider.codingPlan.paymentDialog.refreshQr":
    "Actualizar código QR",
  "settings.modelProvider.codingPlan.paymentDialog.ruleDescription":
    "Usa la cuenta suscrita solo dentro del ámbito de productos autorizado oficialmente. No la prestes, transfieras ni proporciones a terceros, y no la utilices para conductas indebidas o que infrinjan las normas. Si se detectan infracciones, la plataforma podrá restringir o bloquear la cuenta sin reembolso.",
  "settings.modelProvider.codingPlan.paymentDialog.ruleTitle":
    "Política de uso de la cuenta",
  "settings.modelProvider.codingPlan.paymentDialog.serviceAgreementLink":
    "Acuerdo de servicio",
  "settings.modelProvider.codingPlan.paymentDialog.subscriptionAgreementLink":
    "Acuerdo de suscripción y renovación automática",
  "settings.modelProvider.codingPlan.paymentDialog.tipAutoRenew":
    "La suscripción se renovará automáticamente a {price}/mes.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancel":
    "Puedes desactivar la renovación automática al menos 3 días antes de la fecha de renovación desde el resumen de tu plan.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelPrefix":
    "Puedes desactivar la renovación automática al menos 3 días antes de la fecha de renovación desde el ",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelSuffix": ".",
  "settings.modelProvider.codingPlan.paymentDialog.tipDeduction":
    "Prioridad de deducción: primero los créditos, luego el saldo y, por último, Alipay.",
  "settings.modelProvider.codingPlan.paymentDialog.tipPeriodic":
    "El plan se renueva mensualmente hasta que lo canceles según los términos del servicio.",
  "settings.modelProvider.codingPlan.paymentDialog.title":
    "Plan de renovación automática de {product}",
  "settings.modelProvider.codingPlan.paymentTimeout":
    "El pago sigue pendiente. Vuelve a comprobar el estado de tu Coding Plan cuando termine la página de pago.",
  "settings.modelProvider.codingPlan.paypalApproveUrlMissing":
    "PayPal no devolvió un enlace de aprobación. Inténtalo de nuevo más tarde.",
  "settings.modelProvider.codingPlan.paypalCancelled":
    "Se canceló la autorización de PayPal. Vuelve a elegir PayPal para reintentarlo.",
  "settings.modelProvider.codingPlan.paypalSetupRequired":
    "Autoriza PayPal antes de continuar con el pago.",
  "settings.modelProvider.codingPlan.paypalSubscribeFailed":
    "No se pudo crear la suscripción de PayPal. Confirma que la autorización de PayPal haya finalizado y vuelve a intentarlo o paga con tarjeta.",
  "settings.modelProvider.codingPlan.paypalUnsupported":
    "PayPal no es compatible con esta cuenta o región.",
  "settings.modelProvider.codingPlan.pendingOrder":
    "Hay un pedido sin completar. Complétalo o cancélalo antes de iniciar otra compra.",
  "settings.modelProvider.codingPlan.period.monthly": "Mensual",
  "settings.modelProvider.codingPlan.period.quarterly": "Trimestral",
  "settings.modelProvider.codingPlan.period.yearly": "Anual",
  "settings.modelProvider.codingPlan.plansTitle": "Coding Plan",
  "settings.modelProvider.codingPlan.priceUnavailable": "Precio no disponible",
  "settings.modelProvider.codingPlan.product.delay":
    "Vigente a partir de {time}",
  "settings.modelProvider.codingPlan.product.firstPromo":
    "Descuento en la primera suscripción",
  "settings.modelProvider.codingPlan.product.forbidden":
    "No disponible para esta cuenta",
  "settings.modelProvider.codingPlan.product.included": "Incluido",
  "settings.modelProvider.codingPlan.product.soldOut": "Agotado",
  "settings.modelProvider.codingPlan.product.subscribeNow": "Suscribirse ahora",
  "settings.modelProvider.codingPlan.product.unavailable": "No disponible",
  "settings.modelProvider.codingPlan.product.unavailableTooltipLink":
    "ver detalles",
  "settings.modelProvider.codingPlan.product.unavailableTooltipPrefix":
    "Este plan no está disponible para su compra. ",
  "settings.modelProvider.codingPlan.productsEmpty":
    "No hay planes disponibles",
  "settings.modelProvider.codingPlan.productsEmptyDescription":
    "{provider} no devolvió ningún producto de Coding Plan disponible para comprar con esta cuenta.",
  "settings.modelProvider.codingPlan.productsError":
    "No se pudieron cargar los planes",
  "settings.modelProvider.codingPlan.productsLoading": "Cargando Coding Plan",
  "settings.modelProvider.codingPlan.productsLoadingDescription":
    "Obteniendo los planes y precios más recientes de {provider}.",
  "settings.modelProvider.codingPlan.productsLoginRequired":
    "Vuelve a conectar tu cuenta de {provider} para actualizar los precios y los productos de Coding Plan disponibles.",
  "settings.modelProvider.codingPlan.productsReconnectTitle":
    "Conéctate para ver los planes",
  "settings.modelProvider.codingPlan.providerFormDescription":
    "Esta configuración la mantiene el Coding Plan. Usa la opción de clave de API para introducir claves manualmente.",
  "settings.modelProvider.codingPlan.purchase.authStateError":
    "No se pudo leer tu estado de inicio de sesión. Inténtalo de nuevo.",
  "settings.modelProvider.codingPlan.purchase.authStateRetry":
    "Reintentar estado de inicio de sesión",
  "settings.modelProvider.codingPlan.purchase.autoRenewPeriod":
    "Se renueva automáticamente cada {period}",
  "settings.modelProvider.codingPlan.purchase.billingCycleDescription":
    "Los precios y descuentos se actualizan antes del pago. El importe final se confirma en el paso de pago.",
  "settings.modelProvider.codingPlan.purchase.billingCycleTitle":
    "Elegir ciclo de facturación",
  "settings.modelProvider.codingPlan.purchase.chooseBillingCycle":
    "Elige el ciclo de facturación para {plan}",
  "settings.modelProvider.codingPlan.purchase.choosePlan": "Elige un plan",
  "settings.modelProvider.codingPlan.purchase.choosePlanDescription":
    "Compara primero la capacidad de los planes. El ciclo de facturación y el pago final se confirman a continuación.",
  "settings.modelProvider.codingPlan.purchase.comingSoon": "Próximamente",
  "settings.modelProvider.codingPlan.purchase.continueToPayment":
    "Continuar al pago",
  "settings.modelProvider.codingPlan.purchase.done": "Listo",
  "settings.modelProvider.codingPlan.purchase.durationValue":
    "{duration} {unit}",
  "settings.modelProvider.codingPlan.purchase.fromPrice": "Desde {price}",
  "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "",
  "settings.modelProvider.codingPlan.purchase.individualsSectionTitle":
    "Para particulares",
  "settings.modelProvider.codingPlan.purchase.manageTeamPlan":
    "Gestionar plan de equipo",
  "settings.modelProvider.codingPlan.purchase.moreInfo": "Más información",
  "settings.modelProvider.codingPlan.purchase.paymentConfirmTitle":
    "Confirmar pago",
  "settings.modelProvider.codingPlan.purchase.paymentInProgress":
    "Pago en curso",
  "settings.modelProvider.codingPlan.purchase.paymentPolling":
    "Esperando la confirmación del pago",
  "settings.modelProvider.codingPlan.purchase.paymentPreparing":
    "Preparando el pago",
  "settings.modelProvider.codingPlan.purchase.paymentStarted":
    "Completa el pago en esta página de pago",
  "settings.modelProvider.codingPlan.purchase.paymentStartedDescription":
    "Mantén este panel abierto mientras finaliza el canal de pago. Puedes volver a la página de confirmación del pago antes de que el pago se complete.",
  "settings.modelProvider.codingPlan.purchase.paymentTitle": "Pago",
  "settings.modelProvider.codingPlan.purchase.personal": "Particulares",
  "settings.modelProvider.codingPlan.purchase.previewLoading":
    "Calculando el importe del pago",
  "settings.modelProvider.codingPlan.purchase.previewLoadingDescription":
    "Espera un momento. La confirmación y el pago usan los mismos datos de pago.",
  "settings.modelProvider.codingPlan.purchase.previewUnavailableDescription":
    "El importe del pago no está disponible. Vuelve atrás y elige de nuevo el ciclo de facturación.",
  "settings.modelProvider.codingPlan.purchase.pricingDescription":
    "Encuentra el plan perfecto para ti y da el primer paso en tu experiencia de programación con IA.",
  "settings.modelProvider.codingPlan.purchase.pricingTitle": "Precios",
  "settings.modelProvider.codingPlan.purchase.refreshNow": "Actualizar ahora",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCancel":
    "Puedes desactivar la renovación automática desde la gestión del plan antes de la próxima renovación.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCharge":
    "Tu suscripción se renueva automáticamente a {price}{unit} salvo que la canceles.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyPreview":
    "Los descuentos, créditos e importe final se confirman en la siguiente vista previa del pago.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyTitle":
    "Política de renovación",
  "settings.modelProvider.codingPlan.purchase.securityChecking":
    "Esperando la verificación de seguridad",
  "settings.modelProvider.codingPlan.purchase.select": "Seleccionar",
  "settings.modelProvider.codingPlan.purchase.selectPlan": "Seleccionar",
  "settings.modelProvider.codingPlan.purchase.selected": "Seleccionado",
  "settings.modelProvider.codingPlan.purchase.servicePeriod":
    "Periodo de servicio",
  "settings.modelProvider.codingPlan.purchase.statusActive": "Activo",
  "settings.modelProvider.codingPlan.purchase.statusSyncing": "Sincronizando",
  "settings.modelProvider.codingPlan.purchase.successDescription":
    "El pago de tu Coding Plan se ha realizado correctamente. El estado del proveedor se actualizará al cerrar este panel.",
  "settings.modelProvider.codingPlan.purchase.successRefreshingDescription":
    "Tu pago se ha realizado correctamente. Estamos actualizando el estado del plan; puedes cerrar este panel y la página del proveedor seguirá actualizándose.",
  "settings.modelProvider.codingPlan.purchase.successTitle": "Pago realizado",
  "settings.modelProvider.codingPlan.purchase.summaryBillingCycle":
    "Ciclo de facturación",
  "settings.modelProvider.codingPlan.purchase.summaryDueToday": "A pagar hoy",
  "settings.modelProvider.codingPlan.purchase.summaryPlan": "Plan",
  "settings.modelProvider.codingPlan.purchase.summaryStatus": "Estado",
  "settings.modelProvider.codingPlan.purchase.team": "Equipos",
  "settings.modelProvider.codingPlan.purchase.teamCardDescription":
    "Cuota compartida, gestión de puestos y facturación centralizada.",
  "settings.modelProvider.codingPlan.purchase.teamDescription":
    "Los puestos, la cuota compartida y la facturación centralizada llegarán más adelante.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeDescription":
    "Añádete a ti mismo o a otros miembros en la página de gestión del plan de equipo de BigModel. Una vez asignados, la cuota del equipo estará disponible en Quin.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeTitle":
    "Asigna miembros a tu plan de equipo",
  "settings.modelProvider.codingPlan.purchase.teamTitle": "Planes de equipo",
  "settings.modelProvider.codingPlan.purchase.teamsSectionTitle":
    "Para equipos",
  "settings.modelProvider.codingPlan.purchase.termsAccepted":
    "Entiendo y acepto la política de renovación y las condiciones de la suscripción.",
  "settings.modelProvider.codingPlan.purchase.title": "Mejorar Coding Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.personalDescription":
    "Para desarrolladores individuales, con cuota de Coding Plan exclusiva.",
  "settings.modelProvider.codingPlan.purchaseBanner.personalTitle":
    "Para particulares",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanDescription":
    "Prueba gratis la cuota del modelo insignia GLM de la plataforma.",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanTitle":
    "Start Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.teamAdvancedDescription":
    "Para equipos de ingeniería de alto rendimiento que necesitan más cuota y puestos flexibles.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamDescription":
    "Para la colaboración en equipo, con puestos y facturación centralizada.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamStandardDescription":
    "Para equipos pequeños que necesitan cuota compartida y gestión de puestos.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamTitle": "Para equipos",
  "settings.modelProvider.codingPlan.purchaseBanner.temporarilySoldOut":
    "Agotado temporalmente",
  "settings.modelProvider.codingPlan.purchaseConnectRequiredShort":
    "Conéctate para comprar",
  "settings.modelProvider.codingPlan.purchaseLoginRequired":
    "Vuelve a conectar tu cuenta e inténtalo de nuevo.",
  "settings.modelProvider.codingPlan.purchaseLoginRequiredShort":
    "Inicia sesión para comprar",
  "settings.modelProvider.codingPlan.purchased": "Comprado",
  "settings.modelProvider.codingPlan.recheck": "Volver a comprobar",
  "settings.modelProvider.codingPlan.reconnectToViewPlans": "Volver a conectar",
  "settings.modelProvider.codingPlan.renew": "Renovar",
  "settings.modelProvider.codingPlan.renewsAt": "Se renueva el {date}",
  "settings.modelProvider.codingPlan.retry": "Reintentar",
  "settings.modelProvider.codingPlan.securityVerificationCancelled":
    "Se canceló la verificación de seguridad.",
  "settings.modelProvider.codingPlan.securityVerificationFailed":
    "La verificación de seguridad falló. Vuelve a intentarlo en un momento.",
  "settings.modelProvider.codingPlan.securityVerificationRequired":
    "Completa la verificación de seguridad antes de continuar con la compra.",
  "settings.modelProvider.codingPlan.start.enabled": "Activado",
  "settings.modelProvider.codingPlan.start.freeBadge": "Gratis",
  "settings.modelProvider.codingPlan.start.freeEquityDetails":
    "La capacidad básica de programación está disponible después de iniciar sesión.",
  "settings.modelProvider.codingPlan.start.freeEquityTitle":
    "Iniciar plan gratuito",
  "settings.modelProvider.codingPlan.start.loginEnable":
    "Conectar para activar",
  "settings.modelProvider.codingPlan.start.loginTrial": "Conectar con Z.ai",
  "settings.modelProvider.codingPlan.startPlan.expiredAction": "Finalizado",
  "settings.modelProvider.codingPlan.startPlan.expiredBadge": "Caducado",
  "settings.modelProvider.codingPlan.status.checking": "Comprobando",
  "settings.modelProvider.codingPlan.status.disconnected": "No conectado",
  "settings.modelProvider.codingPlan.status.loginRequired":
    "Sesión no iniciada",
  "settings.modelProvider.codingPlan.status.notPurchased":
    "Sin suscripción; se activará al suscribirte",
  "settings.modelProvider.codingPlan.status.purchased": "Suscrito",
  "settings.modelProvider.codingPlan.status.teamExpired":
    "El plan de equipo ha caducado. Contacta con el administrador de tu equipo.",
  "settings.modelProvider.codingPlan.status.teamUnavailable":
    "No tienes asignado un plan de equipo. Contacta con el administrador de tu equipo.",
  "settings.modelProvider.codingPlan.status.unavailable": "Error al obtener",
  "settings.modelProvider.codingPlan.status.unsupported": "Aún no compatible",
  "settings.modelProvider.codingPlan.subscribe": "Suscribirse",
  "settings.modelProvider.codingPlan.subscriptionBusy":
    "Servicio de suscripción ocupado",
  "settings.modelProvider.codingPlan.subscriptionBusyButton": "Sistema ocupado",
  "settings.modelProvider.codingPlan.switchAccount": "Cambiar de cuenta",
  "settings.modelProvider.codingPlan.systemBusy":
    "El sistema está ocupado. Inténtalo de nuevo más tarde.",
  "settings.modelProvider.codingPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.codingPlan.unit.cny.month": "/mes",
  "settings.modelProvider.codingPlan.unit.cny.quarter": "/trimestre",
  "settings.modelProvider.codingPlan.unit.cny.year": "/año",
  "settings.modelProvider.codingPlan.unit.usd.month": "/mes",
  "settings.modelProvider.codingPlan.unit.usd.quarter": "/trimestre",
  "settings.modelProvider.codingPlan.unit.usd.year": "/año",
  "settings.modelProvider.codingPlan.upgrade": "Mejorar",
  "settings.modelProvider.codingPlan.useApiKeyProvider": "Usar clave de API",
  "settings.modelProvider.codingPlan.viewPrices": "Ver precios",
  "settings.modelProvider.codingPlan.webview.authInjectFailed":
    "No se pudo iniciar tu sesión en la página del plan. Inténtalo de nuevo.",
  "settings.modelProvider.codingPlan.webview.loadFailed":
    "No se pudo cargar la página del plan.",
  "settings.modelProvider.codingPlan.webview.openWebsite":
    "Comprar en el sitio web oficial",
  "settings.modelProvider.codingPlan.webview.retry": "Reintentar",
  "settings.modelProvider.codingPlan.webview.title": "Mejorar plan",
  "settings.modelProvider.codingPlan.zai.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.zai.plan.lite.summary":
    "Límites de uso básicos",
  "settings.modelProvider.codingPlan.zai.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.zai.plan.max.summary":
    "Todo lo de Pro, más 20 veces el uso de Lite",
  "settings.modelProvider.codingPlan.zai.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.zai.plan.pro.summary":
    "Todo lo de Lite, más 5 veces el uso de Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail0":
    "Uso básico incluido",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail1":
    "Iteración en repositorios pequeños",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail2":
    "Modelos más recientes de forma progresiva",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail3":
    "Más de 20 herramientas de programación",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail0":
    "20 veces el uso de Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail1":
    "Trabajo en repositorios medianos y grandes",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail2":
    "Acceso anticipado a modelos",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail3":
    "Prioridad en horas punta",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail0":
    "5 veces el uso de Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail1":
    "Desarrollo en repositorios medianos",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail2":
    "Acceso prioritario a modelos",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail3":
    "Herramientas MCP seleccionadas",
  "settings.modelProvider.codingPlan.zaiOverseasPaymentRequired":
    "Los planes globales de Z.ai deben pagarse mediante PayPal o la página de pago oficial de Z.ai, no mediante el proceso de firma de contrato de Alipay.",
  "settings.modelProvider.connectionMode": "Modo de conexión",
  "settings.modelProvider.connectionMode.apiKeyBadge": "API",
  "settings.modelProvider.connectionMode.codingPlan": "Plan individual",
  "settings.modelProvider.connectionMode.codingPlanBadge": "Individual",
  "settings.modelProvider.connectionMode.loadFailed":
    "Error al cargar la configuración de conexión",
  "settings.modelProvider.connectionMode.noAvailablePlan":
    "No hay planes disponibles",
  "settings.modelProvider.connectionMode.oauth": "OAuth",
  "settings.modelProvider.connectionMode.startPlan": "Start Plan",
  "settings.modelProvider.connectionMode.startPlanBadge": "Gratis",
  "settings.modelProvider.connectionMode.startPlanCount":
    "Start Plan × {count}",
  "settings.modelProvider.connectionMode.switchToStartPlan":
    "Cambiar a Start Plan",
  "settings.modelProvider.connectionMode.switchToStartPlanPrefix": "Cambiar a",
  "settings.modelProvider.connectionMode.teamPlan": "Plan de equipo",
  "settings.modelProvider.connectionMode.teamPlanBadge": "Equipo",
  "settings.modelProvider.connectionMode.usageBasedApi": "API de pago por uso",
  "settings.modelProvider.connectionSuggestionStale":
    "La disponibilidad del plan ha cambiado. Selecciona una conexión en la configuración del modelo.",
  "settings.modelProvider.connectionSwitchFailed":
    "No se pudo cambiar de plan. La conexión original no se ha modificado. Vuelve a intentarlo.",
  "settings.modelProvider.connectionUnavailable":
    "La conexión seleccionada no está disponible. Elige otra conexión.",
  "settings.modelProvider.connectionUnavailableNotice":
    "El plan actual no está disponible.",
  "settings.modelProvider.contextWindow": "Ventana de contexto",
  "settings.modelProvider.contextWindowBadgeLabel":
    "Ventana de contexto: {value}",
  "settings.modelProvider.createCustomProvider":
    "Crear proveedor personalizado",
  "settings.modelProvider.customTitle": "Proveedores personalizados",
  "settings.modelProvider.delete": "Eliminar",
  "settings.modelProvider.deleteConfirm": "¿Eliminar «{name}»?",
  "settings.modelProvider.deleteConfirmAction": "Eliminar proveedor",
  "settings.modelProvider.deleteConfirmDescription":
    "Se eliminará la configuración del proveedor personalizado. Los cambios relacionados en la página de configuración actual no se restaurarán automáticamente.",
  "settings.modelProvider.deleteConfirmTitle":
    "¿Eliminar el proveedor «{name}»?",
  "settings.modelProvider.disableAction": "Desactivar",
  "settings.modelProvider.disableProvider": "Desactivar proveedor",
  "settings.modelProvider.disabledStatus": "Desactivado",
  "settings.modelProvider.discovery.already": "{model} (ya añadido)",
  "settings.modelProvider.discovery.button": "Obtener lista de modelos",
  "settings.modelProvider.picker.title": "Seleccionar modelos",
  "settings.modelProvider.picker.lead":
    "Marca los modelos que quieras añadir; los que ya están en la lista no se duplican.",
  "settings.modelProvider.picker.search": "Buscar modelos",
  "settings.modelProvider.picker.selectAll": "Seleccionar todo",
  "settings.modelProvider.picker.selectNone": "Deseleccionar todo",
  "settings.modelProvider.picker.selectedCount": "{selected}/{total} seleccionados",
  "settings.modelProvider.picker.onlySelected": "Mostrar solo seleccionados",
  "settings.modelProvider.picker.notInProvider": "No devueltos por el proveedor",
  "settings.modelProvider.picker.fromProvider": "Del proveedor",
  "settings.modelProvider.picker.apply": "Aplicar",
  "settings.modelProvider.picker.refresh": "Actualizar",
  "settings.modelProvider.picker.loading": "Obteniendo modelos…",
  "settings.modelProvider.picker.empty": "No hay modelos coincidentes",
  "settings.modelProvider.discovery.detail.context": "contexto de {tokens}k",
  "settings.modelProvider.discovery.detail.tools": "herramientas",
  "settings.modelProvider.discovery.detail.vision": "visión",
  "settings.modelProvider.discovery.found":
    "El endpoint ofrece {count} modelo(s); haz clic en uno para añadirlo",
  "settings.modelProvider.edit": "Editar",
  "settings.modelProvider.editModel": "Editar configuración del modelo",
  "settings.modelProvider.editModelDescription":
    "Edita la ventana de contexto de este modelo.",
  "settings.modelProvider.empty":
    "Aún no hay proveedores de modelos personalizados",
  "settings.modelProvider.enableAction": "Activar",
  "settings.modelProvider.enableCurrentPlan": "Activar plan actual",
  "settings.modelProvider.enableModel": "Activar",
  "settings.modelProvider.enableProvider": "Activar proveedor",
  "settings.modelProvider.enabledStatus": "Activado",
  "settings.modelProvider.endpointNoMatch": "No hay endpoints coincidentes",
  "settings.modelProvider.endpointPath": "Ruta del endpoint: {format}",
  "settings.modelProvider.fieldHelp": "Acerca de {field}",
  "settings.modelProvider.followRecommendedConfig": "Configuración inteligente",
  "settings.modelProvider.geminiEndpoint": "Endpoint de Gemini",
  "settings.modelProvider.geminiEndpointPlaceholder":
    "p. ej., https://generativelanguage.googleapis.com",
  "settings.modelProvider.getApiKey": "Obtener clave de API",
  "settings.modelProvider.help.advanced":
    "**Esquema de herramientas MFJS**: activa la compatibilidad con Moonshot Flavored JSON Schema, que suele usar la API del modelo Kimi de Moonshot. Actívalo solo cuando la API del modelo requiera este formato.",
  "settings.modelProvider.help.capabilities":
    "- **Salida estructurada**: admite restricciones de JSON Schema sobre los campos, tipos y estructura de la salida.\n- **Búsqueda web nativa**: admite la función de búsqueda web integrada en la API del modelo.\n- **Mensajes de sistema durante la conversación**: admite insertar instrucciones de sistema en mitad de una conversación.\n\nNo actives funciones que el modelo no admita.",
  "settings.modelProvider.help.contextWindow":
    "La capacidad de contexto que el modelo puede procesar de una vez, en tokens. Quin la usa para gestionar el contexto.\nNo superes el límite real del modelo.",
  "settings.modelProvider.help.followRecommendedConfig":
    "Busca la configuración recomendada según el ID del modelo, la URL base y el formato de API. Quin actualiza continuamente las recomendaciones y las sincroniza contigo automáticamente.\nSi cambias un ajuste manualmente, ese ajuste pasa a gestionarse de forma manual y deja de seguir las actualizaciones recomendadas; los demás ajustes siguen gestionados por la configuración inteligente.",
  "settings.modelProvider.help.inputModalities":
    "Configura los tipos de contenido que puede recibir el modelo:\n\n- **Texto**: recibe contenido de texto. Obligatorio.\n- **Imágenes**: recibe contenido de imagen.\n- **Vídeo**: recibe contenido de vídeo.\n- **PDF**: recibe documentos PDF directamente.",
  "settings.modelProvider.help.maxOutputTokens":
    "El número máximo de tokens que puede generar una sola solicitud al modelo.\nNo superes el límite real del modelo.",
  "settings.modelProvider.help.outputModalities":
    "El tipo de contenido de las respuestas del modelo. Actualmente solo se admite texto.",
  "settings.modelProvider.help.pricing":
    "Introduce precios unitarios por capacidad: texto por millón de tokens, imagen por imagen, vídeo por segundo, voz por minuto o por mil caracteres. Dejar un campo vacío significa no configurado: el coste se informa como desconocido, no como 0; un 0 explícito significa gratis.",
  "settings.modelProvider.help.reasoningLevelMapping":
    "Usa una expresión CEL para asignar el nivel de razonamiento actual, `reasoningLevel`, a campos de la solicitud de la API del modelo. El objeto JSON que devuelve la expresión se combina con el cuerpo de la solicitud que se envía.",
  "settings.modelProvider.help.reasoningLevelsOrdered":
    "Configura los niveles de razonamiento disponibles en el chat. **Deben ordenarse de menor a mayor esfuerzo de razonamiento**.\nNo configures niveles de razonamiento que el modelo no admita.",
  "settings.modelProvider.inputModalities": "Tipos de entrada",
  "settings.modelProvider.mappingNotSet": "Sin configurar",
  "settings.modelProvider.maxOutputTokens": "Máximo de tokens de salida",
  "settings.modelProvider.modality.audio": "Audio",
  "settings.modelProvider.modality.image": "Imagen",
  "settings.modelProvider.modality.pdf": "PDF",
  "settings.modelProvider.modality.text": "Texto",
  "settings.modelProvider.modality.video": "Vídeo",
  "settings.modelProvider.modelApiFormat.anthropic": "Anthropic Messages",
  "settings.modelProvider.modelApiFormat.openaiCompatible": "OpenAI Compatible",
  "settings.modelProvider.modelApiFormat.openaiResponses": "OpenAI Responses",
  "settings.modelProvider.modelConfigIncomplete":
    "La configuración del modelo está incompleta",
  "settings.modelProvider.modelDefaultsLoaded":
    "Se encontró una configuración inteligente para este modelo",
  "settings.modelProvider.modelDeleteFailure":
    "No se pudo eliminar {provider} / {model}: {error}",
  "settings.modelProvider.modelDeleteSuccess": "{provider} / {model} eliminado",
  "settings.modelProvider.modelDeleting": "Eliminando {provider} / {model}",
  "settings.modelProvider.modelDisplayName": "Nombre visible",
  "settings.modelProvider.modelId": "ID del modelo",
  "settings.modelProvider.modelMetadata.invalid.contextWindow":
    "La ventana de contexto debe ser un número entero positivo",
  "settings.modelProvider.modelMetadata.invalid.id":
    "El ID del modelo es obligatorio",
  "settings.modelProvider.modelMetadata.invalid.inputModalities":
    "El tipo de entrada de texto es obligatorio",
  "settings.modelProvider.modelMetadata.invalid.kinds":
    "Selecciona al menos un formato de API",
  "settings.modelProvider.modelMetadata.invalid.maxOutputTokens":
    "El máximo de tokens de salida debe ser un número entero positivo",
  "settings.modelProvider.modelMetadata.invalid.pricing":
    "Los precios deben ser números no negativos; el precio de texto necesita tanto el de entrada como el de salida",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelMap":
    "La asignación de parámetros de razonamiento no es válida",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelValues":
    "Los niveles de razonamiento no pueden estar vacíos ni duplicados",
  "settings.modelProvider.modelPricingMissing":
    "Sin precio todavía: el coste de este modelo se registra como desconocido (no 0). Completa un precio en los ajustes del modelo para ver importes aquí.",
  "settings.modelProvider.modelSaveFailure":
    "No se pudo guardar {provider} / {model}: {error}",
  "settings.modelProvider.modelSaveSuccess": "{provider} / {model} guardado",
  "settings.modelProvider.modelSaving": "Guardando {provider} / {model}",
  "settings.modelProvider.models": "Lista de modelos",
  "settings.modelProvider.modelsCount": "{count} modelos",
  "settings.modelProvider.modelsEmpty":
    "No hay modelos configurados. Añade un modelo para usarlo en el chat.",
  "settings.modelProvider.modelsPlaceholder": "Un nombre de modelo por línea",
  "settings.modelProvider.name": "Nombre",
  "settings.modelProvider.namePlaceholder": "p. ej., Z.ai GLM",
  "settings.modelProvider.navigationUnavailable":
    "El proveedor solicitado no está disponible. Elige otro proveedor.",
  "settings.modelProvider.newProviderName": "Nuevo proveedor",
  "settings.modelProvider.openaiEndpoint": "Endpoint de OpenAI",
  "settings.modelProvider.openaiEndpointPlaceholder":
    "p. ej., https://api.openai.com/v1",
  "settings.modelProvider.or": "o",
  "settings.modelProvider.otherSettings": "Otras opciones",
  "settings.modelProvider.outputModalities": "Tipos de salida",
  "settings.modelProvider.planCard.codingPlan": "Coding Plan",
  "settings.modelProvider.planCard.startPlan": "Start Plan",
  "settings.modelProvider.planCard.usage.fiveHour": "Uso en 5 h",
  "settings.modelProvider.planCard.usage.totalTokens": "Tokens totales",
  "settings.modelProvider.planCard.usage.week": "Uso en 1 sem",
  "settings.modelProvider.presetDescription":
    "Proveedores integrados de Z.ai y BigModel con configuración asistida mediante OAuth.",
  "settings.modelProvider.presetEmpty":
    "Aún no se ha sincronizado. Completa primero el inicio de sesión con OAuth.",
  "settings.modelProvider.presetTitle": "Proveedores",
  "settings.modelProvider.pricing": "Precios (contabilidad de costes)",
  "settings.modelProvider.pricing.currency":
    "Solo números; la moneda es la que use tu despliegue para facturar.",
  "settings.modelProvider.pricing.field.embedding.inputPerMillionTokens":
    "Entrada (por millón de tokens)",
  "settings.modelProvider.pricing.field.image.perImage": "Por imagen",
  "settings.modelProvider.pricing.field.stt.perMinute":
    "Por minuto (al menos uno de los dos)",
  "settings.modelProvider.pricing.field.stt.perThousandChars":
    "Por mil caracteres",
  "settings.modelProvider.pricing.field.text.cachedInputPerMillionTokens":
    "Entrada en caché (por millón de tokens, opcional)",
  "settings.modelProvider.pricing.field.text.inputPerMillionTokens":
    "Entrada (por millón de tokens)",
  "settings.modelProvider.pricing.field.text.outputPerMillionTokens":
    "Salida (por millón de tokens)",
  "settings.modelProvider.pricing.field.tts.perMinute":
    "Por minuto (al menos uno de los dos)",
  "settings.modelProvider.pricing.field.tts.perThousandChars":
    "Por mil caracteres",
  "settings.modelProvider.pricing.field.video.perSecond": "Por segundo",
  "settings.modelProvider.pricing.group.embedding": "Embedding",
  "settings.modelProvider.pricing.group.image": "Generación de imágenes",
  "settings.modelProvider.pricing.group.stt": "Voz a texto (STT)",
  "settings.modelProvider.pricing.group.text": "Texto",
  "settings.modelProvider.pricing.group.tts": "Texto a voz (TTS)",
  "settings.modelProvider.pricing.group.video": "Generación de vídeo",
  "settings.modelProvider.pricing.hint":
    "Los precios solo se usan para la contabilidad local de costes y nunca se envían al proveedor. Déjalos vacíos para prescindir de ellos.",
  "settings.modelProvider.providerSaveFailure":
    "No se pudo guardar {provider}: {error}",
  "settings.modelProvider.providerSaveSuccess": "{provider} guardado",
  "settings.modelProvider.providerSaving": "Guardando {provider}",
  "settings.modelProvider.readOnlyField": "{field} (solo lectura)",
  "settings.modelProvider.readyStatus": "Preparado",
  "settings.modelProvider.reasoning": "Configuración de razonamiento",
  "settings.modelProvider.reasoningLevelAdd": "Añadir nivel de razonamiento",
  "settings.modelProvider.reasoningLevelDelete":
    "Eliminar nivel de razonamiento",
  "settings.modelProvider.reasoningLevelMapping":
    "Asignación de parámetros de razonamiento",
  "settings.modelProvider.reasoningLevelOptionSpecJson":
    "JSON de especificación de opciones de nivel de razonamiento",
  "settings.modelProvider.reasoningLevelsOrdered":
    "Niveles de razonamiento (de menor a mayor)",
  "settings.modelProvider.refresh": "Actualizar",
  "settings.modelProvider.renameProvider": "Cambiar nombre",
  "settings.modelProvider.reorderModel": "Arrastra para reordenar el modelo",
  "settings.modelProvider.reorderProvider":
    "Arrastra para reordenar el proveedor",
  "settings.modelProvider.requiresMfjsToolSchema":
    "Esquema de herramientas MFJS",
  "settings.modelProvider.resetForm": "Restablecer formulario",
  "settings.modelProvider.restoreConfig": "Restaurar",
  "settings.modelProvider.restoreDefaultAction":
    "Restablecer valores predeterminados",
  "settings.modelProvider.save": "Guardar",
  "settings.modelProvider.slot.haiku": "Haiku (tareas ligeras)",
  "settings.modelProvider.slot.opus": "Opus (tareas complejas)",
  "settings.modelProvider.slot.reasoning": "Reasoning (tareas de razonamiento)",
  "settings.modelProvider.slot.sonnet": "Sonnet (tareas generales)",
  "settings.modelProvider.startPlan.balance.remaining": "Quedan {value} tokens",
  "settings.modelProvider.startPlan.balance.title": "Saldo de hoy",
  "settings.modelProvider.startPlan.balance.used": "{value} usados",
  "settings.modelProvider.startPlan.compatibility":
    "Compatible con BYOK y BYOA. Quin gestiona automáticamente la URL base, el formato de API y la clave de API.",
  "settings.modelProvider.startPlan.eligibleNewUser": "Nuevo usuario",
  "settings.modelProvider.startPlan.expiresAt": "Caduca el {date}",
  "settings.modelProvider.startPlan.highlight.metering.description":
    "Solo se mide tras usar los modelos insignia GLM de la plataforma.",
  "settings.modelProvider.startPlan.highlight.metering.label": "Medición",
  "settings.modelProvider.startPlan.highlight.metering.value":
    "Tras usar modelos de la plataforma",
  "settings.modelProvider.startPlan.highlight.quota.description":
    "Los modelos insignia GLM de la plataforma comparten una cuota de prueba diaria de 3M tokens.",
  "settings.modelProvider.startPlan.highlight.quota.label": "Cuota diaria",
  "settings.modelProvider.startPlan.highlight.quota.value": "3M tokens al día",
  "settings.modelProvider.startPlan.highlight.trial.description":
    "El tiempo empieza a contar tras iniciar sesión en Quin 3.x.",
  "settings.modelProvider.startPlan.highlight.trial.label": "Periodo de prueba",
  "settings.modelProvider.startPlan.highlight.trial.value": "5 días naturales",
  "settings.modelProvider.startPlan.login": "Iniciar sesión",
  "settings.modelProvider.startPlan.meta.today": "Hoy",
  "settings.modelProvider.startPlan.meta.tomorrow": "Mañana",
  "settings.modelProvider.startPlan.pendingUntil": "Se activa el {date}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.each":
    "{models} {quota} cada uno",
  "settings.modelProvider.startPlan.preview.entitlementGroup.single":
    "{model} {quota}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.daily":
    "Cuota diaria · {details}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.generic":
    "Cuota · {details}",
  "settings.modelProvider.startPlan.preview.period.daily": "{unit} al día",
  "settings.modelProvider.startPlan.preview.unit.tokens": "tokens",
  "settings.modelProvider.startPlan.quotaSectionTitle": "Plan de prueba",
  "settings.modelProvider.startPlan.refreshEntitlement": "Actualizar acceso",
  "settings.modelProvider.startPlan.status.expired":
    "El Start Plan ha caducado",
  "settings.modelProvider.startPlan.status.loginExpired":
    "Tu sesión ha caducado. Vuelve a iniciar sesión.",
  "settings.modelProvider.startPlan.status.loginRequired":
    "Inicia sesión para ver y usar tu Start Plan",
  "settings.modelProvider.startPlan.status.noPlan":
    "No hay ningún Start Plan disponible",
  "settings.modelProvider.startPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.supportsJsonSchemaOutput": "Salida estructurada",
  "settings.modelProvider.supportsMidConversationSystem":
    "Mensajes de sistema durante la conversación",
  "settings.modelProvider.supportsNativeWebSearch": "Búsqueda web nativa",
  "settings.modelProvider.supportsToolCall": "Llamadas a herramientas",
  "settings.modelProvider.switchConnection": "Cambiar a «{connection}»",
  "settings.modelProvider.templateCreateFailed":
    "No se pudo crear el proveedor: configuración de proveedor personal no válida",
  "settings.modelProvider.templateCreateRetry": "Reintentar",
  "settings.modelProvider.templateGroup.other": "Otros",
  "settings.modelProvider.templateGroup.zhipu": "Zhipu",
  "settings.modelProvider.templatePickerBack":
    "Volver a los detalles del proveedor",
  "settings.modelProvider.templatePickerTitle": "Añadir proveedor",
  "settings.modelProvider.testModel": "Probar modelo",
  "settings.modelProvider.testModel.connectingWithIdentity":
    "Probando {provider} / {model}",
  "settings.modelProvider.testModel.enableProviderFirst":
    "Activa primero el proveedor",
  "settings.modelProvider.testModel.error.auth": "Error de autenticación",
  "settings.modelProvider.testModel.error.model_not_found":
    "Modelo no encontrado",
  "settings.modelProvider.testModel.error.network": "Error de red",
  "settings.modelProvider.testModel.error.noEndpoint":
    "No hay ningún endpoint configurado",
  "settings.modelProvider.testModel.error.rate_limit":
    "Límite de solicitudes alcanzado",
  "settings.modelProvider.testModel.error.server": "Error del servidor",
  "settings.modelProvider.testModel.error.unknown": "La prueba falló",
  "settings.modelProvider.testModel.failed": "Error de conexión",
  "settings.modelProvider.testModel.failedWithIdentity":
    "No se pudo conectar con {provider} / {model}: {reason}",
  "settings.modelProvider.testModel.localWorkspaceUnavailable":
    "No hay un espacio de trabajo local disponible para probar la conexión.",
  "settings.modelProvider.testModel.modelUnavailable":
    "Este modelo no está disponible actualmente para probar la conexión.",
  "settings.modelProvider.testModel.providerUnavailable":
    "Este proveedor no está disponible actualmente para probar la conexión.",
  "settings.modelProvider.testModel.successWithIdentity":
    "{provider} / {model} conectado",
  "settings.modelProvider.unavailableStatus": "No preparado",
  "settings.modelProvider.usageQuery.accountOauth":
    "Usar la sesión de la cuenta actual",
  "settings.modelProvider.usageQuery.configured": "Configurado",
  "settings.modelProvider.usageQuery.dedicatedHint":
    "La consulta de cuota necesita credenciales propias, que se guardan cifradas.",
  "settings.modelProvider.usageQuery.description":
    "Muestra la cuota restante de este proveedor en la barra de uso del compositor.",
  "settings.modelProvider.usageQuery.enabled": "Activar consulta de cuota",
  "settings.modelProvider.usageQuery.needAllFields":
    "Completa todos los campos de credenciales",
  "settings.modelProvider.usageQuery.placeholder":
    "Configurado; déjalo vacío para conservarlo",
  "settings.modelProvider.usageQuery.reuseApiKey":
    "Reutilizar automáticamente la clave API actual",
  "settings.modelProvider.usageQuery.save": "Guardar credenciales",
  "settings.modelProvider.usageQuery.saveFailed":
    "No se pudieron guardar las credenciales de consulta: {error}",
  "settings.modelProvider.usageQuery.saved":
    "Credenciales de consulta guardadas",
  "settings.modelProvider.usageQuery.saving": "Guardando credenciales…",
  "settings.modelProvider.usageQuery.test": "Probar consulta",
  "settings.modelProvider.usageQuery.testFailed": "La prueba falló: {error}",
  "settings.modelProvider.usageQuery.testSucceeded": "Consulta correcta",
  "settings.modelProvider.usageQuery.testSuccess":
    "La consulta de cuota se realizó correctamente",
  "settings.modelProvider.usageQuery.testing": "Consultando cuota…",
  "settings.modelProvider.usageQuery.title": "Consulta de cuota de uso",
  "settings.modelProvider.usageQuery.unsupported": "Aún no disponible",
  "settings.modelProvider.usageQuery.unverified":
    "El endpoint de este proveedor es una URL no verificada",
  "settings.modelProvider.useSubscription": "Usar suscripción",
  "settings.modelProvider.viewUsage": "Ver uso",
  "settings.modelProviderDescription":
    "Gestiona proveedores de modelos personalizados. Una vez configurados, podrás seleccionarlos durante el chat.",
  "settings.modelProviderTitle": "Configuración del modelo",
  "settings.nativeSearchEnhancements": "Find y Grep mejorados",
  "settings.nativeSearchEnhancementsDescription":
    "Usa Find y Grep mejorados en sesiones nuevas y en las restauradas tras reiniciar la aplicación. Las sesiones activas conservan su configuración actual; Find no cambia en Windows.",
  "settings.nav.appearanceDescription":
    "Tema, tamaño de fuente de la interfaz y presentación del código",
  "settings.nav.generalDescription":
    "Idioma y experiencia de la ventana actual",
  "settings.navLabel": "Secciones",
  "settings.networkAllowlist": "Hosts permitidos",
  "settings.networkAllowlistDescription":
    "Solo se aplica con el modo sin conexión activado. Cada entrada cubre un host y sus subdominios; sepáralas con comas o espacios.",
  "settings.networkAllowlistPlaceholder":
    "p. ej. api.internal.example, registry.corp.test",
  "settings.notification": "Notificaciones de tareas",
  "settings.notificationDescription":
    "Envía notificaciones de escritorio cuando una tarea se completa, falla o necesita aprobación.",
  "settings.notificationSound": "Sonido de notificación",
  "settings.notificationSoundDescription":
    "Con las notificaciones activadas, puedes silenciar por separado el sonido de las notificaciones de tareas.",
  "settings.offPeakTasks": "Tareas fuera de horas punta",
  "settings.offPeakTasks.saveError":
    "No se pudo guardar la opción de tareas fuera de horas punta",
  "settings.offPeakTasksDescription":
    "Las tareas fuera de horas punta requieren una cuenta de Coding Plan y la pasarela de horas valle; Quin Work no los proporciona, así que la función está retirada.",
  "settings.offlineMode": "Modo sin conexión",
  "settings.offlineModeDescription":
    "Bloquea toda petición saliente salvo las dirigidas a esta máquina (localhost, 127.x, ::1) y a los hosts permitidos. Úsalo para mantener las ejecuciones totalmente locales. Reinicia la aplicación para aplicarlo.",
  "settings.onboarding": "Introducción",
  "settings.onboardingDescription":
    "Vuelve a elegir tu rol, el modo de interfaz y tus preferencias. Para importar datos, usa la configuración de Migración.",
  "settings.onboardingOpen": "Abrir introducción",
  "settings.performanceMode": "Modo de rendimiento",
  "settings.performanceModeDescription":
    "Simplifica la salida renderizada para mejorar el rendimiento.",
  "settings.persona.assistantName": "Nombre del asistente",
  "settings.persona.assistantNameHint":
    "El nombre con el que se presenta. Déjalo vacío para usar el predeterminado, Quin Work.",
  "settings.persona.assistantNamePlaceholder": "p. ej. Quin Work",
  "settings.persona.autonomy": "Estilo de trabajo",
  "settings.persona.autonomy.act-first":
    "Actuar primero: solo se detiene ante acciones destructivas, irreversibles o claramente fuera de alcance",
  "settings.persona.autonomy.ask-first":
    "Preguntar primero: propone un plan y espera confirmación antes de causar efectos",
  "settings.persona.autonomy.balanced":
    "Equilibrado: hace el trabajo rutinario; confirma antes de acciones destructivas o irreversibles",
  "settings.persona.autonomy.unset": "Sin definir",
  "settings.persona.autonomyHint":
    "Decide cuándo te pregunta primero. Es una instrucción escrita en el prompt, no un estado de ánimo.",
  "settings.persona.bottom.destructive":
    "Las herramientas destructivas siempre requieren tu aprobación (la persona no puede saltarse la aprobación)",
  "settings.persona.bottom.planMode":
    "La restricción de solo lectura del modo plan nunca se levanta (la persona no puede hacer que el agente edite archivos directamente)",
  "settings.persona.bottom.sandbox":
    "La ejecución automática de pruebas sigue sujeta al sandbox y a la política de red",
  "settings.persona.description":
    "Cómo se nombra, cómo se dirige a ti y su tono y estilo de trabajo. Se guarda en la configuración del agente y se aplica desde la siguiente sesión.",
  "settings.persona.hardBottomLines":
    "Límites inquebrantables (nunca anulables)",
  "settings.persona.preview":
    "Párrafo que se inyecta en el modelo (palabra por palabra)",
  "settings.persona.previewEmpty":
    "Aún no hay nada que inyectar: define un nombre, un tono o un estilo de trabajo y el texto exacto aparecerá aquí.",
  "settings.persona.saved": "Guardado; se aplica desde la siguiente sesión.",
  "settings.persona.title": "Trato e identidad",
  "settings.persona.tone": "Tono",
  "settings.persona.tone.concise":
    "Conciso: sin fórmulas de cortesía, breve cuando sea posible",
  "settings.persona.tone.formal":
    "Formal: escrito, respetuoso, frases completas",
  "settings.persona.tone.neutral": "Neutral: llano y directo",
  "settings.persona.tone.playful": "Juguetón: distendido, la precisión primero",
  "settings.persona.tone.unset": "Sin definir",
  "settings.persona.tone.warm":
    "Cálido: alentador, pero nunca suaviza un fallo",
  "settings.persona.toneHint":
    "Solo cambia la redacción, nunca los hechos: ningún tono puede suavizar un fallo.",
  "settings.persona.userName": "Cómo se dirige a ti",
  "settings.persona.userNameHint":
    "Cómo te llama en la conversación. Déjalo vacío para omitirlo.",
  "settings.persona.userNamePlaceholder": "p. ej. jefe",
  "settings.personalization.description":
    "Añade instrucciones personalizadas para adaptar las respuestas del agente. Las instrucciones se aplican a las futuras conversaciones del agente local; los dispositivos remotos requieren una configuración aparte.",
  "settings.personalization.editorLabel":
    "Editor de instrucciones personalizadas",
  "settings.personalization.loadFailed":
    "No se pudieron cargar las instrucciones personalizadas. Consulta los registros",
  "settings.personalization.localOnly":
    "Las instrucciones personalizadas solo se pueden editar en el escritorio local. Abre Configuración → Personalización en la aplicación de escritorio.",
  "settings.personalization.placeholder":
    "Añade instrucciones personalizadas...",
  "settings.personalization.saveFailed":
    "No se pudo guardar. Consulta los registros",
  "settings.personalization.saved":
    "Guardado; se aplicará en las conversaciones nuevas",
  "settings.personalization.sizeCount": "{used} / {limit}",
  "settings.personalization.sizeOverLimit":
    "El contenido supera el límite de 100 KB que lee el agente; lo que exceda se ignorará. Redúcelo antes de guardar.",
  "settings.personalization.title": "Personalización",
  "settings.personalization.unsaved": "Cambios sin guardar",
  "settings.plugin.add": "Añadir",
  "settings.plugin.commands.emptyInstalledDescription":
    "Crea un comando o importa uno desde un agente externo.",
  "settings.plugin.commands.emptyInstalledTitle": "No hay comandos instalados",
  "settings.plugin.commands.installed": "Instalados",
  "settings.plugin.commands.searchEmpty":
    "Ningún comando coincide con tu búsqueda",
  "settings.plugin.done": "Listo",
  "settings.plugin.edit": "Editar",
  "settings.plugin.hooks.emptyInstalledDescription":
    "Crea un hook para ejecutar comandos durante los eventos del ciclo de vida de las tareas.",
  "settings.plugin.hooks.emptyInstalledTitle": "No hay hooks instalados",
  "settings.plugin.mcp.emptyInstalledDescription":
    "Añade un servidor manualmente o importa una configuración existente.",
  "settings.plugin.mcp.emptyInstalledTitle": "No hay servidores MCP instalados",
  "settings.plugin.mcp.installed": "Instalados",
  "settings.plugin.mcp.needsAttention": "Requiere atención",
  "settings.plugin.mcp.newServer": "Nuevo servidor MCP",
  "settings.plugin.mcp.plugins": "Plugins",
  "settings.plugin.mcp.pluginsDescription":
    "MCP proporcionados por los plugins instalados",
  "settings.plugin.mcp.searchEmpty":
    "Ningún servidor MCP coincide con tu búsqueda",
  "settings.plugin.new": "Nuevo",
  "settings.plugin.noWorkspace":
    "Abre un espacio de trabajo para gestionar las capacidades.",
  "settings.plugin.plugins.browse": "Explorar plugins",
  "settings.plugin.plugins.builtIn": "Integrados",
  "settings.plugin.plugins.empty": "No hay plugins instalados en este ámbito.",
  "settings.plugin.plugins.emptyInstalledDescription":
    "Descubre e instala plugins para añadir MCP, habilidades y más.",
  "settings.plugin.plugins.emptyInstalledTitle": "No hay plugins instalados",
  "settings.plugin.plugins.installed": "Instalados",
  "settings.plugin.plugins.searchPlaceholder": "Buscar plugins…",
  "settings.plugin.scope.user": "Usuario",
  "settings.plugin.scope.workspaces": "Espacios de trabajo",
  "settings.plugin.scopeUnavailableFallback":
    "Ese espacio de trabajo ya no está disponible. Se muestra la configuración de plugins de Usuario.",
  "settings.plugin.skills.emptyInstalledDescription":
    "Crea una habilidad o importa una desde un agente externo.",
  "settings.plugin.skills.emptyInstalledTitle": "No hay habilidades instaladas",
  "settings.plugin.skills.installed": "Instaladas",
  "settings.plugin.skills.newSkill": "Nueva habilidad",
  "settings.plugin.skills.searchEmpty":
    "Ninguna habilidad coincide con tu búsqueda",
  "settings.plugin.source.plugin": "Plugin",
  "settings.plugin.tab.commands": "Comandos",
  "settings.plugin.tab.mcps": "MCP",
  "settings.plugin.tab.plugins": "Plugins",
  "settings.plugin.tab.skills": "Habilidades",
  "settings.pluginAutoRecommendation": "Recomendaciones automáticas de plugins",
  "settings.pluginAutoRecommendationDescription":
    "Permite que el agente busque y recomiende plugins en las conversaciones. Si está desactivado, puedes seguir instalando plugins desde Configuración. Se aplica a partir de tu próximo mensaje. La instalación requiere confirmación.",
  "settings.pluginAutoRecommendationSaveError":
    "No se pudo guardar. Inténtalo de nuevo.",
  "settings.pluginManaged.badge": "Plugin",
  "settings.pluginManaged.modifyInPlugin":
    "Registrado por un plugin. Edítalo en el plugin.",
  "settings.plugins.capability":
    "{skills} habilidades · {commands} comandos · {hooks} hooks · {mcp} MCP",
  "settings.plugins.checkForUpdates": "Buscar actualizaciones",
  "settings.plugins.checkForUpdates.found":
    "Se encontraron {count} actualizaciones de plugins disponibles",
  "settings.plugins.checkForUpdates.none":
    "Todos los plugins instalados están actualizados",
  "settings.plugins.config.clearSecret": "Borrar secreto guardado",
  "settings.plugins.config.hideSecret": "Ocultar secreto",
  "settings.plugins.config.required": "Obligatorio",
  "settings.plugins.config.restoreOption": "Restaurar valor heredado",
  "settings.plugins.config.save": "Guardar configuración",
  "settings.plugins.config.sensitiveUnavailable":
    "Se requiere almacenamiento seguro para poder configurar este valor.",
  "settings.plugins.config.showSecret": "Mostrar secreto",
  "settings.plugins.config.title": "Configuración",
  "settings.plugins.config.undoClearSecret": "Conservar secreto guardado",
  "settings.plugins.config.undoRestoreOption":
    "Conservar valor del espacio de trabajo",
  "settings.plugins.description":
    "Activa o desactiva los plugins instalados. Los plugins agrupan habilidades, comandos, hooks y servidores MCP.",
  "settings.plugins.detail.component.agent": "Agentes",
  "settings.plugins.detail.component.command": "Comandos",
  "settings.plugins.detail.component.hook": "Hooks",
  "settings.plugins.detail.component.lsp": "Servidores LSP",
  "settings.plugins.detail.component.mcp": "Servidores MCP",
  "settings.plugins.detail.component.outputStyle": "Persona",
  "settings.plugins.detail.component.skill": "Habilidades",
  "settings.plugins.detail.component.unknown": "Componentes no disponibles",
  "settings.plugins.detail.components": "Componentes",
  "settings.plugins.detail.componentsEmpty": "Sin componentes",
  "settings.plugins.detail.componentsWhenEnabled":
    "Activa el plugin para ver sus componentes.",
  "settings.plugins.detail.configuration": "Configuración",
  "settings.plugins.detail.description": "Descripción",
  "settings.plugins.detail.details": "Detalles",
  "settings.plugins.detail.disabled": "Desactivado",
  "settings.plugins.detail.empty":
    "Selecciona un plugin para ver los detalles.",
  "settings.plugins.detail.enabled": "Activado",
  "settings.plugins.detail.hook.async": "Asíncrono",
  "settings.plugins.detail.hook.command": "Comando",
  "settings.plugins.detail.hook.defaultMatcher": "Comparador predeterminado",
  "settings.plugins.detail.hook.diagnosticOnly": "Solo diagnóstico",
  "settings.plugins.detail.hook.runnable": "Ejecutable",
  "settings.plugins.detail.hook.shell": "Shell",
  "settings.plugins.detail.hook.sourcePath": "Origen",
  "settings.plugins.detail.hook.statusMessage": "Estado",
  "settings.plugins.detail.hook.timeout": "Tiempo de espera",
  "settings.plugins.detail.hook.timeoutMs": "Tiempo de espera",
  "settings.plugins.detail.hooks": "Hooks",
  "settings.plugins.detail.hooksUnavailable":
    "El protocolo de plugins actual no expone los detalles de los hooks.",
  "settings.plugins.detail.installForFullDetails":
    "Instala el plugin para ver la lista completa de componentes cuando el entorno de ejecución la exponga.",
  "settings.plugins.detail.installPath": "Ruta de instalación",
  "settings.plugins.detail.installation": "Instalación",
  "settings.plugins.detail.installedAt": "Instalado el",
  "settings.plugins.detail.items": "{count} elementos",
  "settings.plugins.detail.mcpServers": "Servidores MCP",
  "settings.plugins.detail.moreDetails": "Detalles avanzados",
  "settings.plugins.detail.none": "Ninguno",
  "settings.plugins.detail.notInstalled": "No instalado",
  "settings.plugins.detail.rootPath": "Ruta raíz",
  "settings.plugins.detail.source": "Origen",
  "settings.plugins.detail.sourceFrom": "De {source}",
  "settings.plugins.detail.status": "Estado",
  "settings.plugins.detail.uiContributions": "Aportaciones de interfaz",
  "settings.plugins.detail.uiContributions.description":
    "Entradas de solo lectura que el plugin declara en su manifiesto (plugin.json → ui.settingsSections). El host las renderiza con componentes integrados; los plugins no pueden inyectar scripts, estilos ni HTML.",
  "settings.plugins.detail.uninstall": "Desinstalar",
  "settings.plugins.detail.update": "Actualizar",
  "settings.plugins.detail.updateAvailable":
    "Actualización disponible → v{version}",
  "settings.plugins.detail.updateNewSessionsNote":
    "Se aplica en las sesiones nuevas",
  "settings.plugins.detail.versionChanged":
    "Hay una versión diferente disponible",
  "settings.plugins.detail.warnings": "Advertencias",
  "settings.plugins.empty": "No se encontraron plugins",
  "settings.plugins.filter.label": "Filtro de estado",
  "settings.plugins.footerSummary": "{total} plugins · {enabled} activados",
  "settings.plugins.import.clearAll": "Deseleccionar todo",
  "settings.plugins.import.collapseSource": "Ocultar plugins",
  "settings.plugins.import.deselectSource":
    "Deseleccionar todos los plugins de este origen",
  "settings.plugins.import.empty":
    "No se encontraron plugins importables. Revisa los directorios de plugins de los agentes externos y vuelve a buscar.",
  "settings.plugins.import.expandSource": "Mostrar plugins",
  "settings.plugins.import.failed": "Fallidos",
  "settings.plugins.import.finish": "Listo",
  "settings.plugins.import.imported": "Importados",
  "settings.plugins.import.importing": "Importando plugins en Quin",
  "settings.plugins.import.itemCount": "{count} plugins",
  "settings.plugins.import.mode.copy": "Copiar",
  "settings.plugins.import.mode.copy.description":
    "Copia el directorio completo del plugin en Quin y lo registra en plugins.dirs. Los cambios posteriores en el directorio del agente externo no se sincronizarán automáticamente.",
  "settings.plugins.import.mode.symlink": "Enlace simbólico",
  "settings.plugins.import.mode.symlink.description":
    "Crea un enlace de directorio al plugin del agente externo y lo registra en plugins.dirs. Quin seguirá los cambios posteriores del origen, pero el plugin depende de que esa ruta de origen siga disponible.",
  "settings.plugins.import.modeHelp": "Ayuda sobre el modo de importación",
  "settings.plugins.import.modeLabel": "Modo de importación",
  "settings.plugins.import.open": "Importar plugins de agentes externos",
  "settings.plugins.import.resultEmpty":
    "No se devolvieron resultados de plugins.",
  "settings.plugins.import.resultList": "Resultados de plugins",
  "settings.plugins.import.scanning": "Buscando plugins importables...",
  "settings.plugins.import.scope.global": "Global",
  "settings.plugins.import.scope.project": "Proyecto",
  "settings.plugins.import.scopeEmpty":
    "No se encontraron plugins en este ámbito.",
  "settings.plugins.import.scopeLabel": "Ámbito",
  "settings.plugins.import.selectAll": "Seleccionar todo",
  "settings.plugins.import.selectSource":
    "Seleccionar todos los plugins de este origen",
  "settings.plugins.import.selectionCount": "{selected}/{total} seleccionados",
  "settings.plugins.import.skipReason.sameNameExists": "El plugin ya existe",
  "settings.plugins.import.skipReason.targetExists": "El directorio ya existe",
  "settings.plugins.import.skipped": "Omitidos",
  "settings.plugins.import.start": "Importar plugins seleccionados",
  "settings.plugins.import.summary":
    "Se encontraron {count} plugins importables",
  "settings.plugins.import.target.global": "Importar al ámbito global",
  "settings.plugins.import.target.project": "Importar al proyecto",
  "settings.plugins.import.targetLabel": "Destino de importación",
  "settings.plugins.import.title": "Importar plugins de agentes externos",
  "settings.plugins.installed.title": "Instalados",
  "settings.plugins.installedMarketplace.title":
    "Instalados desde marketplaces",
  "settings.plugins.installedMarketplace.uninstall": "Desinstalar plugin",
  "settings.plugins.list.updateAvailable": "Actualizar",
  "settings.plugins.list.versionChanged": "Cambiado",
  "settings.plugins.marketplace.allMarketplaces": "Todos los marketplaces",
  "settings.plugins.marketplace.back": "Atrás",
  "settings.plugins.marketplace.catalogLoading": "Cargando plugins…",
  "settings.plugins.marketplace.claudeCodePlugins": "Plugins de Claude Code",
  "settings.plugins.marketplace.componentsEmpty":
    "Este plugin no declara componentes o no se pudieron leer.",
  "settings.plugins.marketplace.componentsError":
    "No se pudo cargar la lista de componentes. Solo se muestra la información disponible.",
  "settings.plugins.marketplace.componentsLoading": "Cargando componentes…",
  "settings.plugins.marketplace.componentsRetry": "Reintentar",
  "settings.plugins.marketplace.expandGroup": "Mostrar {count} más",
  "settings.plugins.marketplace.get": "Obtener",
  "settings.plugins.marketplace.groupCount": "{count} plugins",
  "settings.plugins.marketplace.hiddenInstalledCount": "+{count} más",
  "settings.plugins.marketplace.installing": "Instalando…",
  "settings.plugins.marketplace.searchPlaceholder":
    "Buscar plugins, habilidades, MCP...",
  "settings.plugins.marketplace.searchResults": "{count} plugins coincidentes",
  "settings.plugins.marketplace.sectionTitle": "Explorar plugins",
  "settings.plugins.marketplace.showMore": "Mostrar {count} más",
  "settings.plugins.marketplace.sourceInfo.description":
    "Asegúrate de que este espacio de trabajo pueda acceder a GitHub. Los catálogos, los detalles y las instalaciones de plugins pueden fallar si GitHub no está disponible.",
  "settings.plugins.marketplace.sourceInfo.label":
    "Información sobre el origen de Descubrir",
  "settings.plugins.marketplace.sourceInfo.title":
    "Descubrir usa marketplaces de GitHub",
  "settings.plugins.marketplacePlugins.empty":
    "No se encontraron plugins en el marketplace",
  "settings.plugins.marketplacePlugins.install": "Instalar",
  "settings.plugins.marketplacePlugins.installed": "Instalado",
  "settings.plugins.marketplacePlugins.title": "Plugins del marketplace",
  "settings.plugins.marketplaces.add": "Añadir marketplace",
  "settings.plugins.marketplaces.chooseDirectory": "Elegir directorio",
  "settings.plugins.marketplaces.count": "{count} marketplaces",
  "settings.plugins.marketplaces.dropHint":
    "Arrastra un archivo o carpeta aquí, o elige un directorio.",
  "settings.plugins.marketplaces.empty": "No se añadió ningún marketplace",
  "settings.plugins.marketplaces.official": "Oficial",
  "settings.plugins.marketplaces.plugins": "{count} plugins",
  "settings.plugins.marketplaces.refreshCatalogHint":
    "Actualiza para cargar el catálogo oficial.",
  "settings.plugins.marketplaces.remove": "Quitar marketplace",
  "settings.plugins.marketplaces.source":
    "Repositorio de GitHub, URL de Git, archivo o directorio",
  "settings.plugins.marketplaces.title": "Marketplaces",
  "settings.plugins.marketplaces.update": "Actualizar marketplace",
  "settings.plugins.marketplaces.validate": "Validar marketplace",
  "settings.plugins.noWorkspace":
    "Abre un espacio de trabajo para gestionar los plugins.",
  "settings.plugins.quinOnly": "Solo para el agente de Quin Work",
  "settings.plugins.refresh": "Actualizar",
  "settings.plugins.refreshing": "Actualizando...",
  "settings.plugins.remoteContext":
    "Espacio de trabajo remoto actual: {target}",
  "settings.plugins.remoteSync.empty":
    "No hay plugins locales disponibles para sincronizar en remoto.",
  "settings.plugins.remoteSync.existing": "Ya existe en el remoto",
  "settings.plugins.remoteSync.failed": "Falló",
  "settings.plugins.remoteSync.filteredEmpty":
    "Todos los plugins locales ya existen en el host remoto.",
  "settings.plugins.remoteSync.loading": "Cargando plugins locales...",
  "settings.plugins.remoteSync.logTooltip": "Registro de sincronización",
  "settings.plugins.remoteSync.noSelection":
    "Selecciona al menos un plugin que falte.",
  "settings.plugins.remoteSync.open": "Sincronizar plugin",
  "settings.plugins.remoteSync.optionsSummary":
    "Opciones: se intentarán {syncable}; {manual} requieren configuración manual en el remoto",
  "settings.plugins.remoteSync.queued": "En cola",
  "settings.plugins.remoteSync.resultEmpty":
    "No se devolvió ningún resultado de sincronización de plugins.",
  "settings.plugins.remoteSync.selectAll": "Seleccionar todo",
  "settings.plugins.remoteSync.selectionCount":
    "{selected}/{total} seleccionados",
  "settings.plugins.remoteSync.showExisting":
    "Mostrar plugins remotos existentes",
  "settings.plugins.remoteSync.skipped": "Omitido",
  "settings.plugins.remoteSync.start": "Sincronizar seleccionados",
  "settings.plugins.remoteSync.stop": "Detener sincronización",
  "settings.plugins.remoteSync.stopped": "Detenido",
  "settings.plugins.remoteSync.synced": "Sincronizado",
  "settings.plugins.remoteSync.syncing": "Sincronizando plugins...",
  "settings.plugins.remoteSync.target": "Destino: {target}",
  "settings.plugins.remoteSync.title":
    "Sincronizar plugins con el destino remoto",
  "settings.plugins.remoteSync.warningDescription":
    "Los plugins sincronizados pueden cargar o ejecutar skills, comandos, hooks y servidores MCP en el entorno remoto. Los plugins del mercado se reinstalan en el destino remoto y necesitan acceso remoto a su origen de mercado.",
  "settings.plugins.remoteSync.warningTitle":
    "Recordatorio de ejecución remota",
  "settings.plugins.restorableBuiltins.title": "Restaurar plugins integrados",
  "settings.plugins.restore": "Restaurar",
  "settings.plugins.scope.inheritedUser": "Hereda el valor de usuario",
  "settings.plugins.scope.restoreUserDefault":
    "Restaurar valor predeterminado de Usuario",
  "settings.plugins.scope.restored":
    "Se restauró {plugin} al valor predeterminado de Usuario",
  "settings.plugins.scope.userDefault": "Valor de usuario",
  "settings.plugins.scope.workspaceHint":
    "Los cambios aquí solo afectan a este espacio de trabajo y anulan el valor predeterminado de Usuario.",
  "settings.plugins.scope.workspaceOverride":
    "Anulación del espacio de trabajo",
  "settings.plugins.searchPlaceholder": "Buscar plugins...",
  "settings.plugins.source.builtin": "Integrado",
  "settings.plugins.source.fromMarketplace": "De {marketplace}",
  "settings.plugins.store.back": "Atrás",
  "settings.plugins.store.category.developerTools":
    "Herramientas para desarrolladores",
  "settings.plugins.store.category.finance": "Finanzas",
  "settings.plugins.store.category.legal": "Legal",
  "settings.plugins.store.category.other": "Otros",
  "settings.plugins.store.category.productivity": "Productividad",
  "settings.plugins.store.category.template": "Plantillas",
  "settings.plugins.store.category.utilities": "Utilidades",
  "settings.plugins.store.communityEmpty": "Aún no hay plugins de la comunidad",
  "settings.plugins.store.create": "Crear",
  "settings.plugins.store.featured": "Destacados",
  "settings.plugins.store.info.category": "Categoría",
  "settings.plugins.store.info.developer": "Desarrollador",
  "settings.plugins.store.info.privacyPolicy": "Política de privacidad",
  "settings.plugins.store.info.termsOfService": "Términos del servicio",
  "settings.plugins.store.info.title": "Información",
  "settings.plugins.store.info.version": "Versión",
  "settings.plugins.store.info.website": "Sitio web",
  "settings.plugins.store.install": "Instalar",
  "settings.plugins.store.installedStrip": "Instalados",
  "settings.plugins.store.manageInstalled": "Gestionar plugins",
  "settings.plugins.store.menu.disable": "Desactivar",
  "settings.plugins.store.menu.enable": "Activar",
  "settings.plugins.store.menu.label": "Más acciones",
  "settings.plugins.store.menu.resetConfig":
    "Restaurar configuración de Usuario",
  "settings.plugins.store.paidPlanBadge": "Coding Plan",
  "settings.plugins.store.personalEmpty":
    "Aún no hay plugins de fuentes personales. Usa Crear para añadir una fuente de marketplace.",
  "settings.plugins.store.requiresPaidPlan":
    "Este plugin funciona mejor con un Coding Plan",
  "settings.plugins.store.searchEmpty":
    "Ningún plugin coincide con tu búsqueda",
  "settings.plugins.store.searchPlaceholder": "Buscar plugins",
  "settings.plugins.store.searchResults": "Resultados de búsqueda ({count})",
  "settings.plugins.store.section.agents": "Subagentes",
  "settings.plugins.store.section.commands": "Comandos",
  "settings.plugins.store.section.hooks": "Hooks",
  "settings.plugins.store.section.mcp": "Servidores MCP",
  "settings.plugins.store.section.skills": "Habilidades",
  "settings.plugins.store.segment.community": "Comunidad",
  "settings.plugins.store.segment.personal": "Personales",
  "settings.plugins.store.segment.public": "Públicos",
  "settings.plugins.store.showLess": "Mostrar menos",
  "settings.plugins.store.sourceMissing":
    "Falta la fuente del marketplace. Este plugin sigue siendo utilizable, pero no hay actualizaciones disponibles.",
  "settings.plugins.store.sources.empty":
    "Aún no hay fuentes de marketplace registradas",
  "settings.plugins.store.sources.lastUpdated": "Actualizado {time}",
  "settings.plugins.store.sources.pluginCount": "{count} plugins",
  "settings.plugins.store.sources.refreshFailed":
    "Error al actualizar a las {time}",
  "settings.plugins.store.sources.remove": "Quitar este marketplace",
  "settings.plugins.store.sources.title": "Fuentes de marketplace",
  "settings.plugins.store.sources.update": "Actualizar este marketplace",
  "settings.plugins.store.subtitle":
    "Amplía Quin Work con skills, comandos y servidores MCP de plugins",
  "settings.plugins.store.tryNow": "Probar ahora",
  "settings.plugins.store.ui.capability":
    "Proporciona interfaces interactivas que se abren en el panel lateral.",
  "settings.plugins.store.ui.chooseSurface": "Elige una interfaz del plugin",
  "settings.plugins.store.ui.needsSession":
    "Abre este plugin en una sesión disponible del proyecto actual.",
  "settings.plugins.store.ui.open": "Abrir",
  "settings.plugins.store.ui.preview": "Ampliar vista previa",
  "settings.plugins.store.ui.title": "Plugins de aplicación",
  "settings.plugins.store.ui.unavailable":
    "No hay ninguna interfaz de plugin disponible en este proyecto. Comprueba si el plugin está activado.",
  "settings.plugins.store.ui.unsupported":
    "La interfaz del plugin solo está disponible en proyectos locales de escritorio.",
  "settings.plugins.store.viewMore": "Ver {names} y {count} más",
  "settings.plugins.store.viewMoreFew": "Ver {names}",
  "settings.plugins.tab.installed": "Instalados",
  "settings.plugins.tab.marketplace": "Descubrir",
  "settings.plugins.title": "Plugins",
  "settings.plugins.toggle.disable": "Desactivar {plugin}",
  "settings.plugins.toggle.disabled": "Se desactivó {plugin}",
  "settings.plugins.toggle.enable": "Activar {plugin}",
  "settings.plugins.toggle.enabled": "Se activó {plugin}",
  "settings.plugins.toggle.failed":
    "No se pudo actualizar {plugin}. Inténtalo de nuevo.",
  "settings.plugins.toggle.pending": "Actualizando {plugin}...",
  "settings.plugins.toggle.workspaceDisabled":
    "Se desactivó {plugin} en este espacio de trabajo (anulando el valor predeterminado de Usuario)",
  "settings.plugins.toggle.workspaceEnabled":
    "Se activó {plugin} en este espacio de trabajo (anulando el valor predeterminado de Usuario)",
  "settings.plugins.uninstall.confirm": "Desinstalar",
  "settings.plugins.uninstall.confirmDescription":
    "Se eliminarán los archivos en caché del plugin, su directorio de datos y toda la configuración guardada. Esta acción no se puede deshacer.",
  "settings.plugins.uninstall.confirmTitle": "¿Desinstalar {name}?",
  "settings.plugins.workspaceTrust.changed":
    "Las declaraciones de {plugin} cambiaron. Revísalas y vuelve a confiar en él.",
  "settings.plugins.workspaceTrust.changedCount": "{count} cambiados",
  "settings.plugins.workspaceTrust.failed": "No se pudo confiar en {plugin}",
  "settings.plugins.workspaceTrust.inventory":
    "{count} plugins de la configuración del proyecto esperan confianza",
  "settings.plugins.workspaceTrust.partialFailed":
    "No se pudo confiar en {failed}",
  "settings.plugins.workspaceTrust.pending": "Confianza pendiente",
  "settings.plugins.workspaceTrust.pendingHint":
    "Este plugin proviene de la configuración del proyecto y no se carga hasta que confíes en él. Después, las sesiones nuevas ejecutarán sus hooks, servidores MCP, habilidades, comandos y agentes.",
  "settings.plugins.workspaceTrust.pendingReason":
    "Plugin de proyecto, aún sin confianza",
  "settings.plugins.workspaceTrust.pendingRemote": "Confiar en el escritorio",
  "settings.plugins.workspaceTrust.remoteReadOnly":
    "La confianza en plugins de proyecto solo puede decidirse en el escritorio",
  "settings.plugins.workspaceTrust.revoke": "Retirar confianza",
  "settings.plugins.workspaceTrust.revokeConfirmDescription":
    "Este plugin no se cargará en sesiones nuevas y sus hooks, servidores MCP, skills, comandos y agentes dejarán de ejecutarse. Puedes volver a confiar en él más adelante.",
  "settings.plugins.workspaceTrust.revokeConfirmTitle":
    "¿Retirar la confianza de {plugin}?",
  "settings.plugins.workspaceTrust.revoked":
    "Se retiró la confianza de {plugin}. Dejará de cargarse en sesiones nuevas.",
  "settings.plugins.workspaceTrust.trust": "Confiar",
  "settings.plugins.workspaceTrust.trustAll": "Confiar en todos",
  "settings.plugins.workspaceTrust.trustAllDone":
    "Se confió en {count} plugins. Se cargarán en sesiones nuevas.",
  "settings.plugins.workspaceTrust.trusted":
    "Ahora confías en {plugin}. Se cargará en las sesiones nuevas.",
  "settings.previewBadge.active": "Activo",
  "settings.previewBadge.dark": "Oscuro",
  "settings.previewBadge.light": "Claro",
  "settings.previewDark": "Vista previa oscura",
  "settings.previewDescription":
    "Previsualiza juntos los temas de código claro y oscuro. El tema que usa la interfaz actual se marca como activo.",
  "settings.previewLight": "Vista previa clara",
  "settings.previewSectionTitle": "Vista previa del código",
  "settings.privacy.blockedCount": "{count} bloqueadas",
  "settings.privacy.clear": "Borrar",
  "settings.privacy.column.count": "Solicitudes",
  "settings.privacy.column.host": "Host",
  "settings.privacy.column.last": "Última",
  "settings.privacy.column.reason": "Motivo",
  "settings.privacy.description":
    "Solicitudes que envió esta máquina. Solo se registra el host de destino; no se guardan rutas, parámetros de consulta, cabeceras ni cargas.",
  "settings.privacy.empty": "Aún no hay registros.",
  "settings.privacy.failed": "No se pudieron leer los registros de salida.",
  "settings.privacy.reason.allowlisted": "En la lista de permitidos",
  "settings.privacy.reason.loopback": "Loopback",
  "settings.privacy.reason.offline_blocked":
    "Bloqueada por el modo sin conexión",
  "settings.privacy.reason.unrestricted": "Sin restricción",
  "settings.privacy.refresh": "Actualizar",
  "settings.privacy.retention":
    "Solo conserva las últimas 200 entradas en memoria: nunca se escriben en disco ni se envían como telemetría.",
  "settings.privacy.summary": "{total} solicitudes, {blocked} bloqueadas.",
  "settings.privacy.title": "Privacidad",
  "settings.privacy.unavailable":
    "Esta conexión no proporciona registros de salida (solo los registra el Host local).",
  "settings.quinInteractionBehavior": "Comportamiento de interacción",
  "settings.quinInteractionBehavior.option.guide": "Guiar",
  "settings.quinInteractionBehavior.option.queue": "En cola",
  "settings.quinInteractionBehaviorDescription":
    "Mientras Quin Work está en marcha, añade acciones de seguimiento a la cola o guíalas para que se ejecuten tras la siguiente llamada a herramientas.",
  "settings.receivePreviewUpdates":
    "Recibir antes las actualizaciones preliminares",
  "settings.receivePreviewUpdatesDescription":
    "Si está activado, tendrás acceso anticipado a nuevas funciones y mejoras. Si está desactivado, recibirás las actualizaciones según el calendario de lanzamientos habitual.",
  "settings.remoteDevicesDescription":
    "Administra tus servidores, distribuciones de WSL y contenedores de Docker.",
  "settings.remoteDevicesTitle": "Dispositivos remotos",
  "settings.remoteSync.open": "Sincronizar",
  "settings.remoteSync.preflightFailed":
    "El destino remoto no admite escritura: {path}. {error}",
  "settings.remoteSync.preflightTimeout":
    "La comprobación de escritura remota agotó {seconds} s. Revisa la conexión remota y vuelve a intentarlo.",
  "settings.remoteSync.preflighting":
    "Comprobando el acceso de escritura remoto...",
  "settings.replyLanguage": "Idioma de respuesta",
  "settings.replyLanguageDescription":
    "El agente responde en este idioma. Déjalo vacío para seguir el idioma de la conversación.",
  "settings.replyLanguageLocalOnly":
    "El idioma de respuesta solo se puede configurar en el escritorio local. Abre Configuración → Comportamiento y herramientas en la aplicación de escritorio.",
  "settings.replyLanguagePlaceholder": "Por ejemplo: Español, English, 日本語",
  "settings.replyLanguageSaveError":
    "No se pudo guardar el idioma de respuesta",
  "settings.resourceActions.export": "Exportar",
  "settings.resourceActions.import": "Importar",
  "settings.resourceActions.more": "Más acciones",
  "settings.resourceFilter.all": "Todos",
  "settings.resourceFilter.disabled": "Desactivados",
  "settings.resourceFilter.enabled": "Activados",
  "settings.resourceFilter.label": "Filtro por estado",
  "settings.resourceGroup.item.one": "{count} elemento",
  "settings.resourceGroup.item.other": "{count} elementos",
  "settings.scope.default": "Predeterminado",
  "settings.scope.label": "Ámbito",
  "settings.scope.user": "Usuario",
  "settings.scope.workspace": "Espacio de trabajo",
  "settings.search.clear": "Borrar búsqueda",
  "settings.search.results": "Resultados de búsqueda",
  "settings.search.section": "Sección de configuración",
  "settings.searchNoResults": "No hay ajustes coincidentes",
  "settings.searchPlaceholder": "Buscar ajustes",
  "settings.selfHostedEntitlement.baseUrl.description":
    "La gestión de equipos y el inicio de sesión autohospedado se conectan desde aquí a la instancia. Déjalo vacío si no hay ningún servicio autohospedado conectado.",
  "settings.selfHostedEntitlement.baseUrl.label":
    "URL del servicio autohospedado",
  "settings.selfHostedEntitlement.configured":
    "Conectado a esta instancia; la credencial está guardada.",
  "settings.selfHostedEntitlement.connect.action": "Conectar",
  "settings.selfHostedEntitlement.connect.description":
    "Inicia sesión en tu instancia autohospedada desde el navegador; al volver, la dirección y la credencial se escriben aquí. Sin copiar y pegar tokens.",
  "settings.selfHostedEntitlement.connect.failed":
    "No se pudo conectar: {reason}",
  "settings.selfHostedEntitlement.connect.label": "Conectar una instancia",
  "settings.selfHostedEntitlement.connect.needsBaseUrl":
    "Rellena primero la dirección autohospedada y luego conecta.",
  "settings.selfHostedEntitlement.connect.success":
    "Conectado: la credencial de esta instancia se ha guardado.",
  "settings.selfHostedEntitlement.connect.waiting":
    "El navegador está abierto; termina de iniciar sesión allí.",
  "settings.selfHostedEntitlement.save": "Guardar",
  "settings.selfHostedEntitlement.status.label": "Estado actual",
  "settings.selfHostedEntitlement.title": "Instancia autohospedada",
  "settings.selfHostedEntitlement.token.description":
    "Opcional para despliegues en loopback; en otros casos usa el token emitido por tu instancia autohospedada.",
  "settings.selfHostedEntitlement.token.label": "Token de acceso",
  "settings.selfHostedEntitlement.unconfigured":
    "Aún no hay servicio autohospedado: define la URL y guarda para que la sección Equipos pueda leer la instancia.",
  "settings.shortcuts.addAria": "Añadir una asignación para «{command}»",
  "settings.shortcuts.clearAria": "Borrar el atajo de «{command}»",
  "settings.shortcuts.clearConflict":
    "La tecla predeterminada ya está en uso por «{command}»; restaurarla crearía un conflicto. Ajusta primero ese comando",
  "settings.shortcuts.columnHeaderActions": "Acciones",
  "settings.shortcuts.columnHeaderBinding": "Asignación de teclas",
  "settings.shortcuts.columnHeaderCommand": "Comando",
  "settings.shortcuts.columnHeaderScope": "Ámbito",
  "settings.shortcuts.command.closeActiveContext": "Cerrar contexto actual",
  "settings.shortcuts.command.composerInsertNewline":
    "Insertar salto de línea en el editor de mensajes",
  "settings.shortcuts.command.composerSend": "Enviar mensaje",
  "settings.shortcuts.command.cycleSessionMode": "Cambiar modo de sesión",
  "settings.shortcuts.command.cycleThoughtLevel":
    "Cambiar nivel de razonamiento",
  "settings.shortcuts.command.findInTask": "Buscar en la tarea",
  "settings.shortcuts.command.navigateBack": "Ir atrás",
  "settings.shortcuts.command.navigateForward": "Ir adelante",
  "settings.shortcuts.command.newTask": "Nueva tarea",
  "settings.shortcuts.command.nextConversation": "Tarea siguiente",
  "settings.shortcuts.command.openCommandCenter": "Abrir centro de comandos",
  "settings.shortcuts.command.openModelMenu": "Abrir menú de modelos",
  "settings.shortcuts.command.openOnboarding":
    "Mostrar/ocultar la introducción",
  "settings.shortcuts.command.openLauncher": "Mostrar / mantener para dictar",
  "settings.shortcuts.command.voiceDictationToggle": "Alternar atajo de dictado",
  "settings.shortcuts.command.openSettings": "Abrir configuración",
  "settings.shortcuts.command.openWorkspace": "Abrir espacio de trabajo",
  "settings.shortcuts.command.previousConversation": "Tarea anterior",
  "settings.shortcuts.command.resetZoom": "Restablecer zoom",
  "settings.shortcuts.command.switchTheme": "Alternar tema claro/oscuro",
  "settings.shortcuts.command.toggleFullScreen": "Alternar pantalla completa",
  "settings.shortcuts.command.toggleInterfaceMode":
    "Alternar modo programación/oficina",
  "settings.shortcuts.command.toggleSidePane": "Mostrar/ocultar panel lateral",
  "settings.shortcuts.command.toggleSidePaneFullView":
    "Entrar o salir de la vista completa",
  "settings.shortcuts.command.toggleSidebar": "Mostrar/ocultar barra lateral",
  "settings.shortcuts.command.toggleTerminal": "Mostrar/ocultar terminal",
  "settings.shortcuts.command.zoomIn": "Acercar",
  "settings.shortcuts.command.zoomOut": "Alejar",
  "settings.shortcuts.conflictOccupied": "Ya está en uso por «{command}»",
  "settings.shortcuts.conflictReserved":
    "Esta combinación está reservada por el sistema",
  "settings.shortcuts.desktopOnly": "Solo escritorio",
  "settings.shortcuts.duplicateBinding": "Ya está asignada a este comando",
  "settings.shortcuts.invalidKey": "Tecla no admitida",
  "settings.shortcuts.invalidNoModifier":
    "Se requiere al menos una tecla modificadora (Ctrl / Cmd / Alt)",
  "settings.shortcuts.keySearchAria": "Buscar por combinación de teclas",
  "settings.shortcuts.keySearchClearAria": "Borrar búsqueda por teclas",
  "settings.shortcuts.keySearchEmpty": "Ningún comando está asignado a {keys}",
  "settings.shortcuts.keySearchPlaceholder":
    "Pulsa una combinación de teclas para buscar…",
  "settings.shortcuts.notSet": "Sin asignar",
  "settings.shortcuts.rebindAria": "Reasignar el atajo de «{command}»",
  "settings.shortcuts.recording": "Pulsa la nueva combinación…",
  "settings.shortcuts.recordingHint":
    "Esc para cancelar · Backspace para restablecer · pulsa una nueva combinación tras un conflicto",
  "settings.shortcuts.removeBindingAria":
    "Quitar esta asignación de «{command}»",
  "settings.shortcuts.resetAll":
    "Restablecer todo a los valores predeterminados",
  "settings.shortcuts.resetAllConfirmDescription":
    "Esto elimina todas las asignaciones de teclas personalizadas y restaura la asignación predeterminada de cada comando.",
  "settings.shortcuts.resetAllConfirmTitle":
    "¿Restablecer todos los atajos a los valores predeterminados?",
  "settings.shortcuts.scopeComposer": "Editor de mensajes",
  "settings.shortcuts.scopeGlobal": "Global",
  "settings.shortcuts.searchEmpty": "No hay comandos coincidentes",
  "settings.shortcuts.searchPlaceholder": "Buscar atajos",
  "settings.shortcuts.stealConfirm":
    "Reasignar de todos modos (el comando actual la perderá)",
  "settings.shortcuts.title": "Atajos de teclado",
  "settings.showLineNumbers": "Mostrar números de línea",
  "settings.showLineNumbersDescription":
    "Muestra los números de línea en el código y en las vistas de diferencias.",
  "settings.sidebar.group.agentCapabilities": "Capacidades del agente",
  "settings.sidebar.group.basics": "Básico",
  "settings.sidebar.group.dataAndStats": "Datos y estadísticas",
  "settings.skills.agent.common": "Comunes",
  "settings.skills.agent.glm": "Quin Agent",
  "settings.skills.agent.unknown": "Origen desconocido",
  "settings.skills.copiedToCommon": "Copiada a las habilidades comunes.",
  "settings.skills.copyFailed": "No se pudo copiar la habilidad.",
  "settings.skills.copyToCommon": "Copiar a comunes",
  "settings.skills.create.open": "Nueva habilidad",
  "settings.skills.create.taskCreateFailed":
    "No se pudo crear una nueva tarea para el agente seleccionado. Comprueba su disponibilidad e inténtalo de nuevo.",
  "settings.skills.delete.description":
    "¿Eliminar «{name}»? Se borrará la carpeta de la habilidad del disco y no se podrá deshacer.",
  "settings.skills.delete.title": "Eliminar habilidad",
  "settings.skills.description":
    "Gestiona las habilidades del espacio de trabajo y del usuario. Las habilidades activadas se pueden mencionar en el chat con $skill-name.",
  "settings.skills.detail.description": "Descripción",
  "settings.skills.detail.disabled": "Desactivada",
  "settings.skills.detail.enabled": "Activada",
  "settings.skills.detail.openPath": "Abrir",
  "settings.skills.detail.ownerId": "ID del propietario",
  "settings.skills.detail.path": "Ruta del archivo",
  "settings.skills.detail.publishedAt": "Publicado el",
  "settings.skills.detail.scope": "Ámbito",
  "settings.skills.detail.slug": "Slug",
  "settings.skills.detail.status": "Estado",
  "settings.skills.detail.version": "Versión",
  "settings.skills.diagnostics.code.skill_description_too_long":
    "`description` supera los 1024 caracteres",
  "settings.skills.diagnostics.code.skill_duplicate_name":
    "Se ignoró una habilidad con nombre duplicado",
  "settings.skills.diagnostics.code.skill_invalid_frontmatter":
    "Formato de frontmatter no válido",
  "settings.skills.diagnostics.code.skill_invalid_name":
    "`name` solo admite minúsculas, dígitos y guiones",
  "settings.skills.diagnostics.code.skill_missing_description":
    "Falta el campo `description` en el frontmatter",
  "settings.skills.diagnostics.code.skill_missing_frontmatter":
    "Falta el frontmatter YAML",
  "settings.skills.diagnostics.code.skill_missing_name":
    "Falta el campo `name` en el frontmatter",
  "settings.skills.diagnostics.code.skill_not_found": "Habilidad no encontrada",
  "settings.skills.diagnostics.code.skill_read_failed":
    "No se pudo leer SKILL.md",
  "settings.skills.diagnostics.code.skill_root_not_found":
    "No se encontró el directorio raíz de habilidades",
  "settings.skills.diagnostics.code.skill_scan_failed":
    "No se pudo escanear el directorio de habilidades",
  "settings.skills.diagnostics.code.skill_too_large":
    "SKILL.md es demasiado grande; contenido truncado",
  "settings.skills.diagnostics.code.skill_unknown_frontmatter":
    "Clave de frontmatter no reconocida",
  "settings.skills.diagnostics.collapse": "Contraer diagnóstico",
  "settings.skills.diagnostics.expand": "Expandir diagnóstico",
  "settings.skills.diagnostics.summary":
    "Diagnóstico de habilidades: {errorCount} error(es), {warningCount} advertencia(s)",
  "settings.skills.empty": "No se encontraron habilidades",
  "settings.skills.filter.all": "Todas",
  "settings.skills.filter.enabled.label": "Filtro por estado",
  "settings.skills.filter.label": "Filtro por origen",
  "settings.skills.footerSummary": "{total} habilidades · {enabled} activadas",
  "settings.skills.group.local":
    "Habilidades del espacio de trabajo y personales",
  "settings.skills.group.plugin": "Habilidades de plugins",
  "settings.skills.import.action": "Importar",
  "settings.skills.import.clearAll": "Deseleccionar todo",
  "settings.skills.import.collapseSource": "Ocultar habilidades",
  "settings.skills.import.completeDescription":
    "Se ha actualizado la lista de habilidades. Se conservaron las habilidades existentes con el mismo nombre.",
  "settings.skills.import.description":
    "Busca habilidades reutilizables en Claude Code, Codex CLI y OpenCode. Solo se importan las habilidades que faltan.",
  "settings.skills.import.deselectSource":
    "Deseleccionar todas las habilidades de este origen",
  "settings.skills.import.empty":
    "No se encontraron habilidades importables. Revisa los directorios de habilidades de los agentes externos y vuelve a buscar.",
  "settings.skills.import.expandSource": "Mostrar habilidades",
  "settings.skills.import.failed": "Fallidas",
  "settings.skills.import.finish": "Listo",
  "settings.skills.import.importable": "Importable",
  "settings.skills.import.imported": "Importadas",
  "settings.skills.import.importing": "Importando habilidades en Quin",
  "settings.skills.import.itemCount": "{count} habilidades",
  "settings.skills.import.mode.copy": "Copiar",
  "settings.skills.import.mode.copy.description":
    "Copia el directorio completo de la habilidad en Quin. Los cambios posteriores en el directorio del agente externo no se sincronizarán automáticamente.",
  "settings.skills.import.mode.symlink": "Enlace simbólico",
  "settings.skills.import.mode.symlink.description":
    "Crea un enlace de directorio a la habilidad del agente externo. Quin seguirá los cambios posteriores en el origen, pero la habilidad depende de que esa ruta de origen siga disponible.",
  "settings.skills.import.modeHelp": "Ayuda sobre el modo de importación",
  "settings.skills.import.modeLabel": "Modo de importación",
  "settings.skills.import.open": "Importar habilidades de agentes externos",
  "settings.skills.import.resultEmpty":
    "No se devolvieron resultados de habilidades.",
  "settings.skills.import.resultList": "Resultados de habilidades",
  "settings.skills.import.scanning": "Buscando habilidades importables...",
  "settings.skills.import.scope.global": "Global",
  "settings.skills.import.scope.project": "Proyecto",
  "settings.skills.import.scopeEmpty":
    "No se encontraron habilidades en este ámbito.",
  "settings.skills.import.scopeLabel": "Ámbito",
  "settings.skills.import.selectAll": "Seleccionar todo",
  "settings.skills.import.selectSource":
    "Seleccionar todas las habilidades de este origen",
  "settings.skills.import.selectionCount": "{selected}/{total} seleccionadas",
  "settings.skills.import.skillCount": "{count} habilidades",
  "settings.skills.import.skillDetailsEmpty":
    "No hay detalles de habilidades disponibles. Vuelve a buscar cuando se actualicen los servicios de la app.",
  "settings.skills.import.skipReason.sameNameExists": "El nombre ya existe",
  "settings.skills.import.skipReason.targetExists": "El directorio ya existe",
  "settings.skills.import.skipped": "Omitidas",
  "settings.skills.import.start": "Importar habilidades seleccionadas",
  "settings.skills.import.summary":
    "Se encontraron {count} habilidades importables",
  "settings.skills.import.target.global": "Importar al ámbito global",
  "settings.skills.import.target.project": "Importar al proyecto",
  "settings.skills.import.targetLabel": "Destino de importación",
  "settings.skills.import.title": "Importar habilidades de agentes externos",
  "settings.skills.noDescription": "Sin descripción",
  "settings.skills.refresh": "Actualizar",
  "settings.skills.refreshing": "Actualizando...",
  "settings.skills.remoteContext": "Espacio de trabajo remoto actual: {target}",
  "settings.skills.remoteSync.clearAll": "Borrar todo",
  "settings.skills.remoteSync.collapseDescription": "Mostrar menos",
  "settings.skills.remoteSync.complete": "Sincronización de skills completada.",
  "settings.skills.remoteSync.empty":
    "No se encontraron skills de usuario locales.",
  "settings.skills.remoteSync.existing": "Ya existe en el remoto",
  "settings.skills.remoteSync.expandDescription": "Mostrar más",
  "settings.skills.remoteSync.failed": "Falló",
  "settings.skills.remoteSync.filteredEmpty":
    "Solo están disponibles las skills que ya existen en el remoto. Activa «Mostrar skills remotas existentes» para verlas.",
  "settings.skills.remoteSync.loading": "Cargando skills locales...",
  "settings.skills.remoteSync.noSelection":
    "Selecciona al menos una skill que falte.",
  "settings.skills.remoteSync.open": "Sincronizar habilidad",
  "settings.skills.remoteSync.selectAll": "Seleccionar todo",
  "settings.skills.remoteSync.selectionCount":
    "{selected}/{total} seleccionadas",
  "settings.skills.remoteSync.showExisting":
    "Mostrar skills remotas existentes",
  "settings.skills.remoteSync.sizeLimit.archive":
    "La sincronización falló: el archivo de sincronización generado ocupa unos {actualSize}, por encima del límite de {maxSize} por sincronización. Deselecciona algunas skills y vuelve a intentarlo. No se escribió nada en el host remoto.",
  "settings.skills.remoteSync.sizeLimit.extractedContent":
    "La sincronización falló: el contenido extraído de las skills ocupa unos {actualSize}, por encima del límite remoto de {maxSize}. Deselecciona algunas skills y vuelve a intentarlo.",
  "settings.skills.remoteSync.sizeLimit.selectedContent":
    "La sincronización falló: las skills seleccionadas contienen unos {actualSize} de contenido, por encima del límite de {maxSize} por sincronización. Deselecciona algunas skills y vuelve a intentarlo. No se escribió nada en el host remoto.",
  "settings.skills.remoteSync.skipped": "Omitido",
  "settings.skills.remoteSync.start": "Sincronizar seleccionadas",
  "settings.skills.remoteSync.synced": "Sincronizado",
  "settings.skills.remoteSync.syncing": "Sincronizando skills...",
  "settings.skills.remoteSync.target": "Destino: {target}",
  "settings.skills.remoteSync.title":
    "Sincronizar skills con el destino remoto",
  "settings.skills.remoteSync.warningDescription":
    "La sincronización traslada las skills de usuario locales al host remoto, pero no se puede garantizar que todos los datos dependientes y las capacidades del entorno del sistema estén disponibles. Si una skill no funciona por el entorno remoto, los permisos o dependencias faltantes, instálala o añade las dependencias en el servidor remoto.",
  "settings.skills.remoteSync.warningTitle":
    "Disponibilidad de datos y entorno de las skills",
  "settings.skills.removeFailed": "No se pudo quitar la habilidad.",
  "settings.skills.removeFromCommon": "Quitar de comunes",
  "settings.skills.removedFromCommon": "Quitada de las habilidades comunes.",
  "settings.skills.scope.personal": "Personal",
  "settings.skills.scope.plugin": "Plugin",
  "settings.skills.scope.workspaceFallback": "Proyecto",
  "settings.skills.searchPlaceholder": "Buscar habilidades...",
  "settings.skills.title": "Habilidades",
  "settings.skills.userScopeDesktopOnly":
    "Por ahora, las habilidades de usuario solo están disponibles en la versión de escritorio.",
  "settings.source.abandonMigration": "Abandonar fusión",
  "settings.source.abandonMigrationDescription":
    "El resto del historial se archivará. Este directorio conserva el historial actual; puedes volver a intentar la fusión más tarde.",
  "settings.source.abandonMigrationTitle":
    "¿Conservar el historial actual y detener la fusión automática?",
  "settings.source.addRoute":
    "Añadir una conexión — usa otro destino SSH para este dispositivo",
  "settings.source.archivedAt": "archivado {time}",
  "settings.source.assetInstallModeMenu": "Método de descarga de recursos",
  "settings.source.assetInstallModeShort.local-download-upload": "Subida local",
  "settings.source.assetInstallModeShort.remote-download": "Descarga remota",
  "settings.source.clearUnfinished": "Borrar todo",
  "settings.source.clearUnfinishedDescription":
    "Elimina todos los registros de conexiones sin completar. Los dispositivos conectados anteriormente se conservan.",
  "settings.source.connect": "Conectar",
  "settings.source.connectAndIdentify": "Conectar",
  "settings.source.connectionAddress": "Dirección",
  "settings.source.connectionHistoryNeedsAttention":
    "El historial de conexiones requiere atención",
  "settings.source.connectionName": "Nombre de la conexión",
  "settings.source.connectionNameHint":
    "Solo se usa para identificar esta conexión en Quin.",
  "settings.source.connectionNameRequired":
    "El nombre de la conexión es obligatorio.",
  "settings.source.controllerUpdateRequired":
    "Primero actualiza este Quin Desktop; Quin Server no se puede actualizar desde aquí.",
  "settings.source.copyDeviceId": "Copiar ID del dispositivo",
  "settings.source.currentProfile": "Actual",
  "settings.source.defaultProfile": "Predeterminada",
  "settings.source.defaultProfileMenuItem": "Conexión predeterminada",
  "settings.source.deleteConnectionRecord": "Eliminar registro de conexión",
  "settings.source.deleteProfileRecord": "Eliminar registro de conexión",
  "settings.source.deviceName": "Nombre del dispositivo",
  "settings.source.deviceNameRequired":
    "El nombre del dispositivo es obligatorio.",
  "settings.source.devicesHeading": "Dispositivos",
  "settings.source.disconnect": "Desconectar",
  "settings.source.disconnectHint":
    "Las tareas remotas seguirán ejecutándose después de desconectarte.",
  "settings.source.editConnection": "Editar",
  "settings.source.editConnectionDescription":
    "Los cambios en la conexión se aplicarán la próxima vez que te conectes. Los proyectos y tareas existentes no cambian.",
  "settings.source.editConnectionTitle": "Editar conexión",
  "settings.source.empty": "Aún no hay conexiones a dispositivos remotos.",
  "settings.source.error.connection-profile-unavailable":
    "Esta conexión ya no está disponible. Actualiza e inténtalo de nuevo.",
  "settings.source.error.credentials-required":
    "No se pudieron obtener automáticamente las credenciales SSH. Conéctate primero una vez a este dispositivo.",
  "settings.source.error.recent-project-unresolved":
    "No se puede identificar el proyecto original. Selecciona un proyecto en la barra lateral.",
  "settings.source.error.source-server-control-unresponsive":
    "El servicio remoto no responde. Inicia sesión en el dispositivo para revisarlo y vuelve a intentarlo.",
  "settings.source.error.source-server-operation-in-progress":
    "Hay otra operación en curso en este dispositivo. Inténtalo de nuevo más tarde.",
  "settings.source.error.source-server-remove-callback-failed":
    "No se puede quitar el dispositivo porque falló la limpieza de conexiones. No se eliminó nada.",
  "settings.source.error.source-server-remove-callback-failed.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "settings.source.error.source-server-remove-callback-missing":
    "No se puede quitar el dispositivo porque la limpieza de conexiones del escritorio no está lista.",
  "settings.source.error.source-server-remove-callback-missing.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "settings.source.error.source-server-remove-persist-failed":
    "El dispositivo está desconectado, pero no se pudieron eliminar por completo los registros locales. Inténtalo de nuevo más tarde.",
  "settings.source.error.source-server-remove-persist-failed.reason":
    "Consulta los detalles, sigue las instrucciones y vuelve a intentarlo.",
  "settings.source.error.source-server-stop-failed":
    "El servicio remoto no se detuvo. Inténtalo de nuevo más tarde o inicia sesión en el dispositivo para revisarlo.",
  "settings.source.exportMigrationJson":
    "Exportar detalles de migración en JSON",
  "settings.source.exportMigrationReport": "Exportar JSON",
  "settings.source.forceUpdate": "Forzar actualización",
  "settings.source.forceUpdateDescription":
    "Una actualización forzada detiene las tareas que aún se están ejecutando en este dispositivo. Confirma que esas tareas pueden interrumpirse.",
  "settings.source.forceUpdateTitle":
    "¿Forzar la actualización de este dispositivo?",
  "settings.source.hideMigrationReport": "Ocultar informe de migración",
  "settings.source.hideProjectDeviceNames":
    "Ocultar nombres de dispositivo en las filas de proyecto",
  "settings.source.hideProjectDeviceNamesDescription":
    "Oculta los nombres de dispositivos remotos en las filas de proyecto de la lista de tareas. Pasa el cursor para verlos.",
  "settings.source.identityChangeConfirm": "Usar como nuevo dispositivo",
  "settings.source.identityChangeDescription":
    "Confirma para crear un nuevo registro de dispositivo y un registro de conexión independiente. El historial de tareas existente permanece en el dispositivo anterior.",
  "settings.source.identityChangeTitle":
    "La identidad del destino de conexión ha cambiado",
  "settings.source.info.deviceId": "ID del dispositivo",
  "settings.source.info.hostname": "Nombre de host",
  "settings.source.info.osUser": "Usuario del sistema",
  "settings.source.info.version": "Versión",
  "settings.source.keepSavedSecret":
    "Déjalo en blanco para conservar la credencial guardada",
  "settings.source.label": "Origen",
  "settings.source.lastConnectError": "Último error: {error}",
  "settings.source.lastConnected": "Última conexión correcta {time}",
  "settings.source.lastOnline": "Última vez en línea {time}",
  "settings.source.lastOnlineNow": "En línea hace un momento",
  "settings.source.linesTitle": "Conexiones",
  "settings.source.loginUnavailable":
    "El inicio de sesión de la cuenta debe completarse en este dispositivo y no está disponible desde Configuración.",
  "settings.source.managementTitle": "Conexiones remotas",
  "settings.source.migrationConflictCount": "{count} conflicto(s)",
  "settings.source.migrationConnectRequired": "Disponible tras conectarse",
  "settings.source.migrationCountsRequireConnection":
    "Conecta este dispositivo para consultar sus recuentos de migración.",
  "settings.source.migrationDetailUnavailable": "Detalles no disponibles",
  "settings.source.migrationMergedHistory":
    "Historial fusionado de {count} conexión(es)",
  "settings.source.migrationPhase.aliasPublished":
    "Alias del espacio de trabajo publicado",
  "settings.source.migrationPhase.backupsCreated":
    "Copias de seguridad creadas",
  "settings.source.migrationPhase.completed": "Migración completada",
  "settings.source.migrationPhase.configDirsMerged":
    "Directorios de configuración fusionados",
  "settings.source.migrationPhase.preflight": "Comprobación previa",
  "settings.source.migrationPhase.sessionDbMerged":
    "Datos de sesión fusionados",
  "settings.source.migrationPhase.taskDbMerged": "Datos de tareas fusionados",
  "settings.source.migrationReport": "Informe de migración",
  "settings.source.migrationStatus.abandoned": "Archivada",
  "settings.source.migrationStatus.abandonedDiverged":
    "Archivada (modificada después)",
  "settings.source.migrationStatus.completed": "Completada",
  "settings.source.migrationStatus.failed": "Fallida",
  "settings.source.migrationStatus.running": "Migrando",
  "settings.source.neverConnected": "No conectado",
  "settings.source.neverOnline": "Nunca en línea",
  "settings.source.newConnection": "Nueva conexión",
  "settings.source.newTask": "Nueva tarea",
  "settings.source.noMigrationIssues": "No hay problemas de migración.",
  "settings.source.noOpenProjects":
    "Este dispositivo no tiene proyectos abiertos.",
  "settings.source.offline": "Sin conexión",
  "settings.source.online": "Conectado",
  "settings.source.operationFailed":
    "La operación ha fallado. Inténtalo de nuevo más tarde.",
  "settings.source.otherSavedConnections": "Otras conexiones guardadas",
  "settings.source.otherSavedConnectionsCount":
    "Otras conexiones guardadas ({count})",
  "settings.source.pending": "No conectado",
  "settings.source.pendingDescription":
    "Los detalles del dispositivo se actualizan automáticamente tras conectar",
  "settings.source.pendingMigrationCount": "{count} pendientes",
  "settings.source.preferences": "Preferencias",
  "settings.source.profileName": "Nombre de la conexión",
  "settings.source.projectCount": "{count} proyecto(s)",
  "settings.source.projectOpened": "Abierto",
  "settings.source.recentLog": "Ver registros recientes",
  "settings.source.recentProjects": "Proyectos recientes",
  "settings.source.reconnect": "Reconectar",
  "settings.source.reinstallAndConnect": "Reinstalar y conectar",
  "settings.source.reinstallRemoteService": "Reinstalar servicio remoto",
  "settings.source.reinstallRemoteServiceConfirm": "Reinstalar",
  "settings.source.reinstallRemoteServiceDescription":
    "Se reinstalará Quin Server {version} en {source}. Se reemplazarán los archivos de programa dañados. Se conservarán los proyectos, las tareas, la configuración y la información de inicio de sesión.",
  "settings.source.reinstallRemoteServiceHint":
    "Usa la versión de este ordenador. Se conservan los proyectos y las tareas.",
  "settings.source.reinstallRemoteServiceTitle":
    "¿Reinstalar el servicio remoto?",
  "settings.source.reinstallRequired":
    "Quin Server se desinstaló en el equipo remoto; los registros de conexión y de tareas se conservan en este dispositivo.",
  "settings.source.remoteServiceInterruptionDescription":
    "Esto interrumpirá todas las tareas en ejecución en este dispositivo. No se reanudarán automáticamente.",
  "settings.source.remoteServiceNoRunningTasks":
    "No hay tareas en ejecución en este dispositivo en este momento.",
  "settings.source.remoteServiceOtherClientsNotice":
    "Si Quin en otro ordenador está conectado a este dispositivo, podría volver a iniciar el servicio remoto.",
  "settings.source.remoteServiceRunningTasksUnavailable":
    "El dispositivo no proporcionó una lista de tareas.",
  "settings.source.remoteServiceUpdateRequired":
    "Disponible tras actualizar el servicio remoto",
  "settings.source.removeAllLines": "Quitar todas las conexiones",
  "settings.source.removeOpenProjects":
    "Se desconectarán estos proyectos abiertos:\n{projects}",
  "settings.source.removeProfile": "Quitar conexión",
  "settings.source.removeProfileDescription":
    "Se quitarán {name} y sus credenciales guardadas de este dispositivo.",
  "settings.source.removeProfileTitle": "¿Quitar esta conexión?",
  "settings.source.removeSourceServer": "Eliminar dispositivo",
  "settings.source.removeSourceServerDescription":
    "Se eliminarán todas las conexiones, credenciales y registros de proyectos locales. Los servicios y datos remotos no se verán afectados.",
  "settings.source.removeSourceServerTitle": "¿Quitar este dispositivo?",
  "settings.source.renameProfile": "Cambiar nombre de la conexión",
  "settings.source.renameSource": "Cambiar nombre",
  "settings.source.restartRemoteService": "Reiniciar servicio remoto",
  "settings.source.restartRemoteServiceTitle": "¿Reiniciar el servicio remoto?",
  "settings.source.retiredEntryNote":
    "El destino de conexión cambió; nueva identidad confirmada",
  "settings.source.retiredNameSuffix": " (antiguo)",
  "settings.source.retiredProfiles": "Conexiones archivadas",
  "settings.source.retiredProfilesDescription":
    "Archivadas tras cambiar la identidad del destino de conexión; se conservan como registro",
  "settings.source.retiredProfilesWithCount": "Conexiones archivadas ({count})",
  "settings.source.retiredReason.reinstalled":
    "Archivado tras cambiar la identidad del destino de conexión; se conserva como registro",
  "settings.source.retry": "Reintentar",
  "settings.source.retryMigration": "Reintentar fusión",
  "settings.source.searchEmpty": "Ningún dispositivo coincide con «{query}»",
  "settings.source.searchPlaceholder":
    "Buscar dispositivos, direcciones o proyectos",
  "settings.source.setDefault": "Establecer como conexión predeterminada",
  "settings.source.showAllProjects": "Mostrar todo ({count})",
  "settings.source.showInSidebar": "Mostrar en la barra lateral",
  "settings.source.showLessProjects": "Mostrar menos",
  "settings.source.showMigrationReport": "Informe de migración",
  "settings.source.startupAutoReconnect":
    "Reconectar automáticamente al iniciar",
  "settings.source.startupAutoReconnectDescription":
    "Al iniciar, reconecta los dispositivos que estuvieron en línea en los últimos 7 días. Los cambios se aplicarán en el próximo inicio.",
  "settings.source.state.absent": "Sin configurar",
  "settings.source.state.bootstrapping": "Iniciando",
  "settings.source.state.failed": "Error de conexión",
  "settings.source.state.identityChangePending":
    "Reemplazo de identidad pendiente",
  "settings.source.state.needsInstall": "Requiere instalación",
  "settings.source.state.needsUpgrade": "Requiere actualización",
  "settings.source.state.offline": "Sin conexión",
  "settings.source.state.online": "En línea",
  "settings.source.state.retrying": "Recuperando",
  "settings.source.state.updating": "Actualizando",
  "settings.source.stopRemoteService": "Detener servicio remoto",
  "settings.source.stopRemoteServiceStartupReconnectNotice":
    "«Reconectar automáticamente al iniciar» está activado, por lo que el servicio remoto se volverá a iniciar la próxima vez que abras Quin.",
  "settings.source.stopRemoteServiceTitle": "¿Detener el servicio remoto?",
  "settings.source.unfinishedConnections": "Conexiones sin completar",
  "settings.source.unidentifiedProfiles": "No conectado",
  "settings.source.unidentifiedProfilesDescription":
    "Registros guardados de versiones anteriores o que aún no se han conectado correctamente. Los detalles del dispositivo se actualizan tras una conexión correcta.",
  "settings.source.uninstalled": "Desinstalado",
  "settings.source.unknownDevice": "Dispositivo remoto",
  "settings.source.update": "Actualizar",
  "settings.source.updateAvailable":
    "Hay una actualización disponible del componente remoto.",
  "settings.source.updateAvailableVersion": "Actualizar a v{version}",
  "settings.source.updateInProgress": "Actualizando el componente remoto…",
  "settings.source.updateLog": "Registro de actualización ({count})",
  "settings.source.updateLogWaiting": "Esperando registros de actualización…",
  "settings.source.updateNow": "Actualizar ahora",
  "settings.source.updatePhase.checking":
    "Comprobando el dispositivo y los archivos de actualización",
  "settings.source.updatePhase.completed": "Actualización completada",
  "settings.source.updatePhase.downloading":
    "Descargando archivos de actualización",
  "settings.source.updatePhase.installing": "Instalando Quin Server",
  "settings.source.updatePhase.preparing": "Preparando la actualización",
  "settings.source.updatePhase.reconnecting":
    "Iniciando el servicio y reconectando",
  "settings.source.updatePhase.uploading": "Subiendo archivos de actualización",
  "settings.source.updateProgress":
    "Progreso de la actualización del componente remoto",
  "settings.source.updateRequired":
    "Actualiza el componente remoto antes de conectarte.",
  "settings.source.versionDetails":
    "Actual v{current} · Mínima compatible v{minimum} · Las tareas remotas se pausan brevemente durante la actualización",
  "settings.sourceServers.empty": "Aún no se han añadido dispositivos.",
  "settings.sourceServers.loading": "Leyendo el estado de los dispositivos…",
  "settings.sourceServers.localOnly":
    "La gestión de dispositivos solo está disponible en el escritorio local.",
  "settings.sourceServers.refresh": "Actualizar",
  "settings.sourceServers.status.absent": "Sin configurar",
  "settings.sourceServers.status.bootstrapping": "Inicializando",
  "settings.sourceServers.status.failed": "Falló",
  "settings.sourceServers.status.identity-change-pending":
    "Cambio de identidad pendiente",
  "settings.sourceServers.status.needs-install": "Requiere instalación",
  "settings.sourceServers.status.needs-upgrade": "Requiere actualización",
  "settings.sourceServers.status.offline": "Sin conexión",
  "settings.sourceServers.status.online": "En línea",
  "settings.sourceServers.status.retrying": "Reintentando",
  "settings.sourceServers.status.updating": "Actualizando",
  "settings.sourceServers.summary": "{count} dispositivos",
  "settings.sourceServers.title": "Dispositivos",
  "settings.sourceServers.workspaceCount": "{count} espacios de trabajo",
  "settings.subagents.addDescription":
    "Completa el nombre, las herramientas y el prompt del sistema del subagente, y guarda para volver a la lista.",
  "settings.subagents.addNew": "Nuevo subagente",
  "settings.subagents.backToList": "Volver",
  "settings.subagents.color.blue": "Azul",
  "settings.subagents.color.cyan": "Cian",
  "settings.subagents.color.green": "Verde",
  "settings.subagents.color.orange": "Naranja",
  "settings.subagents.color.pink": "Rosa",
  "settings.subagents.color.purple": "Morado",
  "settings.subagents.color.red": "Rojo",
  "settings.subagents.color.yellow": "Amarillo",
  "settings.subagents.delete.description":
    "¿Seguro que quieres eliminar el subagente «{name}»? Esta acción no se puede deshacer.",
  "settings.subagents.delete.title": "Eliminar subagente",
  "settings.subagents.description":
    "Administra los archivos Markdown de subagentes de usuario que utiliza Quin Agent.",
  "settings.subagents.edit": "Editar subagente",
  "settings.subagents.editDescription":
    "Modifica la configuración del subagente y guarda para volver a la lista.",
  "settings.subagents.empty": "No se encontraron subagentes",
  "settings.subagents.filter.all": "Todos",
  "settings.subagents.filter.disabled": "Desactivados",
  "settings.subagents.filter.enabled": "Activados",
  "settings.subagents.footerSummary":
    "{total} subagentes · {enabled} activados",
  "settings.subagents.form.background.description":
    "Permite que el subagente se ejecute como tarea en segundo plano cuando lo solicite el modelo.",
  "settings.subagents.form.background.label": "Ejecutar en segundo plano",
  "settings.subagents.form.color.label": "Color",
  "settings.subagents.form.description":
    "Al guardar, se escribe un perfil Markdown de usuario en el mismo directorio de almacenamiento que usa el entorno de ejecución.",
  "settings.subagents.form.description.label": "Descripción",
  "settings.subagents.form.description.placeholder":
    "Descripción breve que se muestra al modelo",
  "settings.subagents.form.disallowedTools.label": "Herramientas no permitidas",
  "settings.subagents.form.injectAgentsMd.label": "Inyectar AGENTS.md",
  "settings.subagents.form.maxTurns.label": "Máximo de turnos",
  "settings.subagents.form.maxTurns.placeholder": "Heredar",
  "settings.subagents.form.model.label": "Modelo",
  "settings.subagents.form.name.label": "Nombre",
  "settings.subagents.form.name.placeholder": "code-reviewer",
  "settings.subagents.form.permissionMode.label": "Modo de permisos",
  "settings.subagents.form.skills.label": "Habilidades",
  "settings.subagents.form.systemPrompt.label": "Prompt del sistema",
  "settings.subagents.form.systemPrompt.placeholder":
    "Describe el rol y las reglas de este subagente...",
  "settings.subagents.form.tools.card.title":
    "Controla qué herramientas puede usar este subagente.",
  "settings.subagents.form.tools.inheritAll": "Heredar todas",
  "settings.subagents.form.tools.label": "Herramientas permitidas",
  "settings.subagents.form.tools.mode.all": "Todos los permisos por defecto",
  "settings.subagents.form.tools.mode.custom":
    "Herramientas permitidas personalizadas",
  "settings.subagents.form.validation.descriptionRequired":
    "La descripción es obligatoria",
  "settings.subagents.form.validation.modelUnavailable":
    "Selecciona un modelo disponible antes de guardar",
  "settings.subagents.form.validation.nameCharacters":
    "Solo se permiten letras latinas sin tildes, números y guiones (-); no se admiten espacios, guiones bajos ni otros caracteres",
  "settings.subagents.form.validation.nameLength":
    "La longitud debe estar entre {min} y {max}",
  "settings.subagents.form.validation.promptRequired":
    "El prompt del sistema es obligatorio",
  "settings.subagents.form.validation.thoughtLevelUnavailable":
    "Selecciona un nivel de razonamiento compatible con este modelo",
  "settings.subagents.group.builtIn": "Subagentes integrados",
  "settings.subagents.group.builtIn.hint":
    "Los perfiles integrados son valores predeterminados del entorno de ejecución y no se pueden editar aquí.",
  "settings.subagents.group.plugin": "Subagentes de plugins",
  "settings.subagents.group.plugin.hint":
    "Los perfiles de plugins se cargan desde los plugins activados; aquí solo se pueden sobrescribir el modelo y el nivel de razonamiento.",
  "settings.subagents.group.user": "Instalados",
  "settings.subagents.model.defaultMain": "Heredar predeterminado",
  "settings.subagents.model.inherit": "Heredar",
  "settings.subagents.model.lite": "Ligero",
  "settings.subagents.model.main": "Principal",
  "settings.subagents.model.select": "Seleccionar modelo",
  "settings.subagents.modelLoadFailed":
    "No se pudo cargar la lista de modelos.",
  "settings.subagents.noDescription": "Sin descripción",
  "settings.subagents.openUserAgentsFolder":
    "Abrir carpeta de subagentes de usuario",
  "settings.subagents.permissionMode.acceptEdits": "Aceptar ediciones",
  "settings.subagents.permissionMode.auto": "Automático",
  "settings.subagents.permissionMode.bypassPermissions": "Omitir permisos",
  "settings.subagents.permissionMode.default": "Predeterminado",
  "settings.subagents.permissionMode.dontAsk": "No preguntar",
  "settings.subagents.permissionMode.plan": "Plan",
  "settings.subagents.reasoningUnavailable":
    "Nivel de razonamiento no disponible",
  "settings.subagents.scope.builtIn": "Integrado",
  "settings.subagents.scope.label": "Ámbito",
  "settings.subagents.scope.plugin": "Plugin",
  "settings.subagents.scope.workspace": "Espacio de trabajo",
  "settings.subagents.searchPlaceholder": "Buscar subagentes...",
  "settings.subagents.table.enabled": "Activado",
  "settings.subagents.table.model": "Modelo",
  "settings.subagents.table.name": "Nombre",
  "settings.subagents.table.scope": "Ámbito",
  "settings.subagents.table.tools": "Herramientas",
  "settings.subagents.title": "Subagentes",
  "settings.subagents.toggleAria": "Alternar {name}",
  "settings.subagents.tools.all": "Todas las herramientas",
  "settings.subagents.tools.inherit": "Heredar herramientas",
  "settings.subagents.toolsCount": "{count} herramientas",
  "settings.subagents.userScopeDesktopOnly":
    "Por ahora, los subagentes de usuario solo están disponibles en la versión de escritorio.",
  "settings.subagents.workspaceScopeUnsupported":
    "No se admite crear ni editar a nivel de espacio de trabajo",
  "settings.subtitle":
    "Cambia de sección principal a la izquierda y edita los detalles en el panel de la derecha.",
  "settings.systemDescription":
    "Estas preferencias afectan a la experiencia de la ventana actual.",
  "settings.systemTitle": "General",
  "settings.taskAutoArchive": "Archivar automáticamente sesiones antiguas",
  "settings.taskAutoArchiveDays": "Período de archivado",
  "settings.taskAutoArchiveDays.option.14": "Archivar tras 14 días",
  "settings.taskAutoArchiveDays.option.3": "Archivar tras 3 días",
  "settings.taskAutoArchiveDays.option.30": "Archivar tras 30 días",
  "settings.taskAutoArchiveDays.option.7": "Archivar tras 7 días",
  "settings.taskAutoArchiveDaysDescription":
    "Una sesión solo puede archivarse automáticamente cuando su última actualización supera este período.",
  "settings.taskAutoArchiveDescription":
    "Archiva periódicamente las sesiones cuya última actividad supere el período de conservación; las sesiones fijadas y en ejecución nunca se ven afectadas.",
  "settings.teams.archive.action": "Archivar",
  "settings.teams.archive.confirmAction": "Archivar",
  "settings.teams.archive.confirmDescription":
    "Un equipo archivado sale de la lista habitual y sus miembros, invitaciones y proyectos se congelan; puedes deshacerlo en cualquier momento.",
  "settings.teams.archive.confirmTitle": "¿Archivar «{team}»?",
  "settings.teams.archived.badge": "Archivado",
  "settings.teams.archived.notice":
    "Un equipo archivado no acepta nuevos miembros, invitaciones ni proyectos. Para seguir gestionándolo, usa primero Restaurar.",
  "settings.teams.archived.noticeTitle": "Este equipo está archivado",
  "settings.teams.create.action": "Crear",
  "settings.teams.create.description":
    "Quien lo crea pasa a ser propietario del equipo; solo una sesión de cuenta puede crear un equipo.",
  "settings.teams.create.label": "Nuevo equipo",
  "settings.teams.create.placeholder": "Nombre del equipo",
  "settings.teams.delete.action": "Eliminar equipo",
  "settings.teams.delete.confirmAction": "Eliminar definitivamente",
  "settings.teams.delete.confirmDescription":
    "Esto no se puede deshacer: las membresías, invitaciones y proyectos del equipo se eliminan con él y no se pueden recuperar. ¿Eliminarlo definitivamente?",
  "settings.teams.delete.confirmTitle": "¿Eliminar definitivamente «{team}»?",
  "settings.teams.description":
    "Crea equipos y gestiona miembros e invitaciones en esta instancia autohospedada. La dirección y el token se comparten con Instancia autohospedada.",
  "settings.teams.inviteStatus.accepted": "Agotada",
  "settings.teams.inviteStatus.expired": "Caducada",
  "settings.teams.inviteStatus.pending": "Pendiente",
  "settings.teams.inviteStatus.revoked": "Revocada",
  "settings.teams.invites.code.copied": "Copiado.",
  "settings.teams.invites.code.copy": "Copiar código",
  "settings.teams.invites.code.copyFailed":
    "No se pudo copiar: este entorno no permite acceder al portapapeles.",
  "settings.teams.invites.code.description":
    "Al cerrar esto solo queda el estado: la instancia guarda un resumen y el enlace lleva el código, así que ambos solo se pueden entregar una vez.",
  "settings.teams.invites.code.dismiss": "Entendido",
  "settings.teams.invites.code.title":
    "El código en claro se muestra una sola vez",
  "settings.teams.invites.create": "Generar código de invitación",
  "settings.teams.invites.createDescription":
    "Deja usos y días vacíos para usar los valores de la instancia.",
  "settings.teams.invites.description":
    "Genera un código de invitación y entrégalo; la otra persona lo canjea en los ajustes tras iniciar sesión.",
  "settings.teams.invites.draftInvalid":
    "Los usos y los días deben ser números enteros positivos: como máximo {maxDays} días y {maxUses} usos.",
  "settings.teams.invites.emailLabel": "Correo vinculado (opcional)",
  "settings.teams.invites.emailPlaceholder": "Solo este correo puede canjearlo",
  "settings.teams.invites.empty": "Aún no hay invitaciones.",
  "settings.teams.invites.error":
    "No se pudieron leer las invitaciones: {reason}",
  "settings.teams.invites.expiresLabel": "Días de validez (opcional)",
  "settings.teams.invites.expiresPlaceholder": "Días",
  "settings.teams.invites.labelLabel": "Nota (opcional)",
  "settings.teams.invites.labelPlaceholder": "Para quién es",
  "settings.teams.invites.link.copy": "Copiar enlace",
  "settings.teams.invites.loading": "Cargando invitaciones…",
  "settings.teams.invites.maxUsesLabel": "Usos (opcional)",
  "settings.teams.invites.maxUsesPlaceholder": "Usos",
  "settings.teams.invites.refresh": "Actualizar",
  "settings.teams.invites.remaining": "Quedan {count} usos",
  "settings.teams.invites.revoke": "Revocar",
  "settings.teams.invites.revoke.confirmAction": "Revocar",
  "settings.teams.invites.revoke.confirmDescription":
    "El código deja de funcionar de inmediato; quien ya se unió no se ve afectado.",
  "settings.teams.invites.revoke.confirmTitle": "¿Revocar esta invitación?",
  "settings.teams.invites.roleLabel": "Rol otorgado",
  "settings.teams.invites.title": "Invitaciones",
  "settings.teams.list.description":
    "Elige un equipo para gestionar abajo sus miembros, invitaciones y proyectos.",
  "settings.teams.list.empty":
    "Todavía no ves ningún equipo en esta instancia.",
  "settings.teams.list.error": "No se pudieron leer los equipos: {reason}",
  "settings.teams.list.label": "Equipos",
  "settings.teams.list.loading": "Cargando equipos…",
  "settings.teams.list.refresh": "Actualizar",
  "settings.teams.list.select": "Seleccionar",
  "settings.teams.list.selectHint": "Selecciona primero un equipo arriba.",
  "settings.teams.list.selected": "Seleccionado",
  "settings.teams.members.add.action": "Añadir",
  "settings.teams.members.add.description":
    "La cuenta debe existir ya en esta instancia; el propietario solo puede llegar mediante una transferencia.",
  "settings.teams.members.add.label": "Añadir miembro",
  "settings.teams.members.add.userIdLabel": "ID de cuenta",
  "settings.teams.members.add.userIdPlaceholder": "Su ID de cuenta",
  "settings.teams.members.description":
    "Añadir un miembro requiere su ID de cuenta en esta instancia, no su correo.",
  "settings.teams.members.empty": "Este equipo aún no tiene miembros.",
  "settings.teams.members.error": "No se pudieron leer los miembros: {reason}",
  "settings.teams.members.loading": "Cargando miembros…",
  "settings.teams.members.ownerHint":
    "La fila del propietario no se puede cambiar ni quitar: el propietario debe transferir la propiedad primero.",
  "settings.teams.members.readOnly":
    "Tu rol ({role}) no puede cambiar miembros; esta página es de solo lectura.",
  "settings.teams.members.refresh": "Actualizar",
  "settings.teams.members.remove": "Quitar",
  "settings.teams.members.remove.confirmAction": "Quitar",
  "settings.teams.members.remove.confirmDescription":
    "{userId} pierde el acceso a este equipo de inmediato. No se puede deshacer.",
  "settings.teams.members.remove.confirmTitle": "¿Quitar a este miembro?",
  "settings.teams.members.roleLabel": "Rol",
  "settings.teams.members.save": "Guardar",
  "settings.teams.members.title": "Miembros",
  "settings.teams.members.transfer": "Transferir propiedad",
  "settings.teams.members.transfer.confirmAction": "Transferir",
  "settings.teams.members.transfer.confirmDescription":
    "Tras la transferencia, tu rol en este equipo baja a administrador y solo {userId} puede devolvértela.",
  "settings.teams.members.transfer.confirmTitle": "¿Transferir la propiedad?",
  "settings.teams.members.usage": "{count} / {limit} miembros",
  "settings.teams.projects.create": "Nuevo proyecto",
  "settings.teams.projects.description":
    "Un proyecto necesita una ruta del lado del servidor antes de aparecer en la lista de espacios de trabajo del cliente.",
  "settings.teams.projects.empty": "Este equipo aún no tiene proyectos.",
  "settings.teams.projects.error":
    "No se pudieron leer los proyectos: {reason}",
  "settings.teams.projects.loading": "Cargando proyectos…",
  "settings.teams.projects.nameLabel": "Nombre del proyecto",
  "settings.teams.projects.namePlaceholder": "Nombre del proyecto",
  "settings.teams.projects.noPath": "Sin ruta del lado del servidor",
  "settings.teams.projects.pathLabel":
    "Ruta del espacio de trabajo en el servidor (opcional)",
  "settings.teams.projects.pathPlaceholder": "/srv/team/site",
  "settings.teams.projects.readOnly":
    "Solo el propietario puede crear proyectos.",
  "settings.teams.projects.refresh": "Actualizar",
  "settings.teams.projects.title": "Proyectos",
  "settings.teams.redeem.action": "Canjear",
  "settings.teams.redeem.description":
    "¿Has recibido una invitación? Pega el código aquí; un canje exitoso te lleva directamente a ese equipo.",
  "settings.teams.redeem.placeholder": "Código de invitación",
  "settings.teams.redeem.title": "Canjear un código de invitación",
  "settings.teams.restore.action": "Restaurar",
  "settings.teams.restore.confirmAction": "Restaurar",
  "settings.teams.restore.confirmDescription":
    "Vuelve a la lista de equipos; miembros, invitaciones y proyectos quedan igual.",
  "settings.teams.restore.confirmTitle": "¿Restaurar «{team}»?",
  "settings.teams.role.admin": "Administrador",
  "settings.teams.role.member": "Miembro",
  "settings.teams.role.owner": "Propietario",
  "settings.teams.role.viewer": "Lector",
  "settings.teams.title": "Equipos",
  "settings.teams.unconfigured.description":
    "La gestión de equipos necesita una instancia: rellena la dirección del servicio y el token en Instancia autohospedada (o usa Conectar para iniciar sesión una vez), vuelve aquí y esta sección la leerá automáticamente.",
  "settings.teams.unconfigured.title":
    "Aún no hay conexión con una instancia autohospedada",
  "settings.terminalFontFamily": "Fuente de la terminal",
  "settings.terminalFontFamilyDescription":
    "Déjalo en blanco para detectar automáticamente la configuración de la terminal del sistema; indica un valor para reemplazar la fuente de la terminal de Quin.",
  "settings.terminalFontFamilyPlaceholder":
    "Déjalo en blanco para heredar, p. ej. MesloLGS NF, monospace",
  "settings.terminalProfile": "Heredar el perfil de terminal del sistema",
  "settings.terminalProfileDescription":
    "Al iniciar la terminal integrada, hereda cuando sea posible el entorno del shell de inicio de sesión, el proxy, las variables de Kubernetes y la fuente de la terminal local.",
  "settings.themeCardDescription":
    "Usa el tema claro, el oscuro o sigue la configuración del sistema",
  "settings.themeCardTitle": "Tema",
  "settings.themeMode": "Tema de la aplicación",
  "settings.themeMode.dark": "Oscuro",
  "settings.themeMode.light": "Claro",
  "settings.themeMode.system": "Sistema",
  "settings.themeMode.zai-dark": "Oscuro",
  "settings.themeMode.zai-light": "Claro",
  "settings.themeModeDescription":
    "Elige el tema claro, el oscuro o sigue el tema del sistema.",
  "settings.title": "Configuración",
  "settings.toolGroupingChanges": "Agrupar cambios de archivos",
  "settings.toolGroupingChangesDescription":
    "Agrupa llamadas consecutivas a Write, Edit y ApplyPatch en una sección Cambios.",
  "settings.toolGroupingExplore": "Agrupar herramientas de exploración",
  "settings.toolGroupingExploreDescription":
    "Agrupa lecturas y búsquedas consecutivas en una sección Explorar.",
  "settings.toolGroupingTerminal": "Agrupar comandos de terminal",
  "settings.toolGroupingTerminalDescription":
    "Agrupa comandos de shell consecutivos que no son de solo lectura en una sección Terminal.",
  "settings.toolSearch": "Búsqueda de herramientas",
  "settings.toolSearch.auto": "Automático",
  "settings.toolSearch.local": "Local",
  "settings.toolSearch.off": "Desactivado",
  "settings.toolSearchDescription":
    "Automático elige la búsqueda nativa o local según el modelo. Local carga las herramientas bajo demanda. Desactivado envía el catálogo completo de herramientas. Se aplica a sesiones nuevas y a las restauradas tras reiniciar la aplicación; las sesiones activas conservan su configuración.",
  "settings.totalTokensReminder": "Recordatorio de presupuesto de tokens",
  "settings.totalTokensReminderDescription":
    "Proporciona al modelo un presupuesto fijo de tokens y la cantidad restante en cada turno, en sesiones nuevas y en las restauradas tras reiniciar la aplicación. Es solo un recordatorio y no limita el uso. Las sesiones activas conservan su configuración actual.",
  "settings.uiFontSize": "Tamaño de fuente de la interfaz",
  "settings.uiFontSizeDescription":
    "Ajusta el texto de la interfaz sin cambiar los iconos ni las dimensiones del diseño.",
  "settings.usage.activeDays": "Días activos",
  "settings.usage.activityTitle": "Actividad",
  "settings.usage.appUsageLoadingDescription":
    "Leyendo el historial local de sesiones de la app; puede tardar un momento.",
  "settings.usage.appUsageRangeTitle": "Intervalo de tiempo",
  "settings.usage.averageDailyCredits": "Media diaria de créditos",
  "settings.usage.billingBanner.apiKeys": "Claves de API",
  "settings.usage.billingBanner.buy": "Comprar Coding Plan",
  "settings.usage.billingBanner.compactDescription":
    "Conecta tu cuenta de {provider} para sincronizar el uso.",
  "settings.usage.billingBanner.description":
    "Conecta tu cuenta de {provider} para consultar los derechos de tu Coding Plan y sigue programando en Quin tras comprarlo o configurarlo.",
  "settings.usage.billingBanner.title": "Coding Plan de {provider}",
  "settings.usage.billingBanner.usageDetails": "Detalles de uso",
  "settings.usage.cacheHitRate": "Tasa de aciertos de caché",
  "settings.usage.calls": "Llamadas",
  "settings.usage.checkApiKey": "Revisar cuenta",
  "settings.usage.creditUnit": "créditos",
  "settings.usage.creditsTotal": "Total de créditos",
  "settings.usage.currentStreak": "Racha actual",
  "settings.usage.dailyChart.max": "Máx.",
  "settings.usage.dailyChart.peak": "Día pico",
  "settings.usage.dailyChartDescription":
    "Tendencia del uso de tokens por día durante {days} días.",
  "settings.usage.dailyChartTitle": "Gráfico de tendencia diaria de tokens",
  "settings.usage.dayLabel.fri": "vie",
  "settings.usage.dayLabel.mon": "lun",
  "settings.usage.dayLabel.wed": "mié",
  "settings.usage.duration.day": "d",
  "settings.usage.duration.hour": "h",
  "settings.usage.duration.minute": "min",
  "settings.usage.duration.second": "s",
  "settings.usage.emptyDescription":
    "El intervalo seleccionado aún no tiene datos de uso.",
  "settings.usage.emptyTitle": "Aún no hay datos de uso",
  "settings.usage.entitlementConcurrency": "Prioridad de concurrencia",
  "settings.usage.entitlementConcurrencyValue": "{value}",
  "settings.usage.entitlementDescription":
    "Sincroniza el nivel exacto del plan, la bolsa de prompts de 5 horas, la cuota semanal y la cuota mensual de herramientas desde la cuenta de Coding Plan conectada.",
  "settings.usage.entitlementError":
    "No se pudieron cargar los derechos del Coding Plan. Inténtalo más tarde o revisa la configuración del proveedor.",
  "settings.usage.entitlementExpires": "Vence el {date}",
  "settings.usage.entitlementFiveHourUsage": "Restante en 5 horas",
  "settings.usage.entitlementHidden":
    "El proveedor marcó este saldo como oculto",
  "settings.usage.entitlementLoginRequired": "Inicio de sesión requerido",
  "settings.usage.entitlementMonthlyMcpUsage": "Llamadas a herramientas",
  "settings.usage.entitlementNoPlan": "No hay ningún Coding Plan activo",
  "settings.usage.entitlementNotConfigured":
    "No hay ninguna cuenta de Coding Plan de Z.ai o BigModel conectada para consultar la cuota. Conecta primero una cuenta de Coding Plan.",
  "settings.usage.entitlementPlan": "Plan activo",
  "settings.usage.entitlementPlanLevel": "Nivel del plan",
  "settings.usage.entitlementPolicyHint":
    "Los valores de cuota siguen la guía de uso actual y pueden cambiar según la política de la plataforma.",
  "settings.usage.entitlementPromptCap": "Bolsa de prompts de 5 horas",
  "settings.usage.entitlementPromptCapValue": "{value} prompts",
  "settings.usage.entitlementRealtime":
    "Sincronizado desde la API de cuotas del proveedor",
  "settings.usage.entitlementRemaining": "Uso de herramientas",
  "settings.usage.entitlementResetAt": "Se restablece {time}",
  "settings.usage.entitlementResetTime": "Próximo restablecimiento",
  "settings.usage.entitlementServerMcpUsage": "Quin MCP",
  "settings.usage.entitlementStatusActive": "Activo",
  "settings.usage.entitlementStatusError": "Error",
  "settings.usage.entitlementStatusLoading": "Cargando",
  "settings.usage.entitlementStatusLoginRequired": "Inicio de sesión requerido",
  "settings.usage.entitlementStatusNoPlan": "Sin suscripción",
  "settings.usage.entitlementStatusNotConfigured": "Sin configurar",
  "settings.usage.entitlementTitle": "Derechos del Coding Plan",
  "settings.usage.entitlementTokenUsage":
    "Bolsa de prompts de 5 horas usada: {percent}",
  "settings.usage.entitlementToolCap": "Cuota mensual de MCP/herramientas",
  "settings.usage.entitlementToolCapValue": "{value}/mes",
  "settings.usage.entitlementUsageDetails": "Detalle de uso de herramientas",
  "settings.usage.entitlementWeeklyUsage": "Restante semanal",
  "settings.usage.error":
    "No se pueden cargar las estadísticas de uso. Inténtalo de nuevo más tarde o revisa la red y la configuración del proveedor.",
  "settings.usage.estimationHint":
    "Estimado a partir del historial local de sesiones",
  "settings.usage.favoriteModel": "Modelo favorito",
  "settings.usage.favoriteModelShare": "{share} del total",
  "settings.usage.heatmap.intensity": "Intensidad máxima",
  "settings.usage.heatmap.less": "Menos",
  "settings.usage.heatmap.more": "Más",
  "settings.usage.heatmap.range.cumulative": "Acumulado",
  "settings.usage.heatmap.range.daily": "Diario",
  "settings.usage.heatmap.range.weekly": "Semanal",
  "settings.usage.heatmapCell": "{date}\n{tokens} tokens · {turns} mensajes",
  "settings.usage.heatmapCumulativeCell":
    "Acumulado hasta la semana del {date}\n{tokens} tokens · {turns} mensajes",
  "settings.usage.heatmapCumulativeToolCell":
    "Acumulado hasta la semana del {date}\n{tokens} tokens · {tools} herramientas",
  "settings.usage.heatmapDescription":
    "El día con más actividad fue {day}, con unos {tokens} tokens.",
  "settings.usage.heatmapTitle": "Actividad de tokens",
  "settings.usage.heatmapToolCell":
    "{date}\n{tokens} tokens · {tools} herramientas",
  "settings.usage.heatmapWeeklyCell":
    "Semana del {date}\n{tokens} tokens · {turns} mensajes",
  "settings.usage.heatmapWeeklyToolCell":
    "Semana del {date}\n{tokens} tokens · {tools} herramientas",
  "settings.usage.lastRefreshTime": "Última actualización: {time}",
  "settings.usage.lifetimePeakTokens": "Pico de tokens",
  "settings.usage.lifetimeTotalTokens": "Tokens totales",
  "settings.usage.loadingTitle": "Calculando el uso",
  "settings.usage.longestSession": "Sesión más larga",
  "settings.usage.longestStreak": "Racha más larga",
  "settings.usage.messages": "Mensajes",
  "settings.usage.modelChart.cachedInput": "En caché",
  "settings.usage.modelChart.input": "Entrada",
  "settings.usage.modelChart.other": "Otros modelos",
  "settings.usage.modelChart.output": "Salida",
  "settings.usage.modelChart.remoteTokens": "Desde la API de uso por modelo",
  "settings.usage.modelChart.uncachedInput": "Sin caché",
  "settings.usage.modelChartDescription":
    "{model} tiene actualmente la mayor proporción, con aproximadamente {share}.",
  "settings.usage.modelChartTitle": "Uso por modelo",
  "settings.usage.modelUsageTitle": "Uso por modelo",
  "settings.usage.peakHour": "Hora punta",
  "settings.usage.peakHourTokens": "{tokens} tokens",
  "settings.usage.quotaTitle": "Cuota restante",
  "settings.usage.range.30d": "Últimos 30 días",
  "settings.usage.range.7d": "Últimos 7 días",
  "settings.usage.range.all": "Todo el tiempo",
  "settings.usage.refresh": "Actualizar",
  "settings.usage.remoteTokenHint":
    "Desde la API de uso de modelos del proveedor seleccionado",
  "settings.usage.sectionDescription":
    "Basado en el historial local de sesiones de la app.",
  "settings.usage.sectionDescriptionRemote":
    "Sincronizado desde la API de monitorización del proveedor seleccionado para mostrar el uso real de tokens y herramientas.",
  "settings.usage.sectionTitle": "Estadísticas de uso",
  "settings.usage.sessions": "Sesiones",
  "settings.usage.sourceProvider": "Fuente: {provider}",
  "settings.usage.timesUnit": " veces",
  "settings.usage.tokenTotal": "Uso total de tokens",
  "settings.usage.tokenUnit": "tokens",
  "settings.usage.toolCallsEmpty":
    "No hay llamadas a herramientas en este periodo",
  "settings.usage.toolCallsTotal": "Llamadas a herramientas",
  "settings.usage.toolCallsUnit": "llamadas",
  "settings.usage.toolChartDescription":
    "Desde la API de uso de herramientas del proveedor seleccionado: número de llamadas a Network Search / Web Reader / Zread.",
  "settings.usage.toolChartTitle": "Desglose de uso de herramientas",
  "settings.usage.toolUsageTitle": "Uso de herramientas",
  "settings.usage.totalTokens": "Uso de tokens",
  "settings.usage.totalUsageDuration": "Tiempo de uso total",
  "settings.usage.trendsTitle": "Tendencias de uso",
  "settings.usage.unknownModel": "Modelo desconocido",
  "settings.usageDataRetention": "Retención de datos de uso",
  "settings.usageDataRetention.option.180": "180 días",
  "settings.usageDataRetention.option.30": "30 días",
  "settings.usageDataRetention.option.365": "365 días",
  "settings.usageDataRetention.option.90": "90 días",
  "settings.usageDataRetention.option.forever": "Conservar siempre",
  "settings.usageDataRetention.saveError":
    "No se pudo guardar la retención de datos de uso.",
  "settings.usageDataRetentionDescription":
    "Cuánto tiempo se conservan los detalles de uso de peticiones al modelo, turnos y llamadas a herramientas. Conservarlo siempre hace crecer el uso de disco con el tiempo; con un periodo limitado, los registros antiguos se eliminan en la siguiente escritura de uso y el cambio se aplica tras el siguiente inicio del agente.",
  "settings.usageDescription":
    "Consulta estadísticas aproximadas de actividad y uso de modelos agregadas a partir de las sesiones locales.",
  "settings.usageTitle": "Estadísticas de uso",
  "settings.voice.autoSend": "Envío automático",
  "settings.voice.autoSendHint.auto":
    "La transcripción se envía en cuanto está lista, como si pulsaras enviar por ti. Si no estás mirando, un mensaje mal oído ya se ha ido.",
  "settings.voice.autoSendHint.autoWithUndo":
    "La transcripción se envía {seconds} segundos después. Hasta entonces aparece una barra de deshacer sobre el cuadro de entrada; pulsa deshacer y no se envía nada (el texto permanece en el cuadro).",
  "settings.voice.autoSendHint.confirm":
    "La transcripción solo se inserta en el cuadro de entrada; tú pulsas enviar. Las palabras mal oídas aún se pueden corregir y siempre decides qué se envía.",
  "settings.voice.autoSendOption.auto": "Enviar automáticamente",
  "settings.voice.autoSendOption.autoWithUndo":
    "Enviar automáticamente con ventana para deshacer",
  "settings.voice.autoSendOption.confirm":
    "Solo insertar y esperar confirmación (predeterminado)",
  "settings.voice.autoSendWarn.auto":
    "Esto envía el contenido directamente al modelo: las palabras mal oídas, o una frase que aún estabas terminando, no se retienen para confirmación.",
  "settings.voice.autoSendWarn.autoWithUndo":
    "Un mensaje enviado no se puede retirar de la conversación: aquí «deshacer» es cambiar de opinión antes del envío, y cuando la ventana se cierra el mensaje ya no está.",
  "settings.voice.description":
    "Qué proveedor transcribe la entrada del micrófono, qué idioma hablas y si una transcripción se envía por ti. Deja los dos campos de transcripción en «Auto» y el enrutado se hace por capacidad y la detección de idioma es automática.",
  "settings.voice.destination": "A dónde va tu grabación",
  "settings.voice.destination.lan":
    "Tu grabación solo va al endpoint de red privada {host}; nunca sale de tu red.",
  "settings.voice.destination.machine":
    "Tu grabación solo va al endpoint local {host}; nunca sale de esta máquina.",
  "settings.voice.destination.providers":
    "Tu grabación se subirá a uno de tus proveedores de transcripción configurados: {labels}.",
  "settings.voice.destination.public": "Tu grabación se subirá a {host}.",
  "settings.voice.destinationFact":
    "Durante la transcripción, la grabación se escribe brevemente en la carpeta .quin/voice/ de tu espacio de trabajo y se elimina en cuanto termina, tanto si funciona como si no. Quin Work no conserva ninguna copia ni retransmite nada.",
  "settings.voice.dictation.hold": "Mantener para dictar",
  "settings.voice.dictation.holdHint":
    "Mantén pulsado dentro de la aplicación para dictar en el cuadro de entrada",
  "settings.voice.dictation.recording": "Pulsa un atajo…",
  "settings.voice.dictation.title": "Dictado",
  "settings.voice.dictation.toggle": "Alternar atajo de dictado",
  "settings.voice.dictation.toggleHint":
    "Pulsa una vez para empezar a dictar y otra vez para parar",
  "settings.voice.dictation.unset": "Sin definir",
  "settings.voice.globalHotkey": "Atajo global",
  "settings.voice.globalHotkey.status.failed":
    "La solicitud de registro falló. Inténtalo de nuevo.",
  "settings.voice.globalHotkey.status.invalid":
    "La combinación guardada no es válida (se requiere al menos un modificador); no se registró nada.",
  "settings.voice.globalHotkey.status.invalidKey":
    "Esta combinación no se acepta, así que no se registró nada.",
  "settings.voice.globalHotkey.status.needKey":
    "Todavía no hay combinación grabada; no se registró nada.",
  "settings.voice.globalHotkey.status.off": "Desactivado",
  "settings.voice.globalHotkey.status.registered": "Registrado {hotkey}",
  "settings.voice.globalHotkey.status.unavailable":
    "Esta combinación está ocupada por el sistema u otra aplicación, así que no se registró. Prueba otra.",
  "settings.voice.globalHotkey.status.unregistered": "Aún no registrado.",
  "settings.voice.globalHotkeyClearAria": "Borrar atajo global",
  "settings.voice.globalHotkeyDisabledHint":
    "Mientras el interruptor está apagado no se registra ningún atajo en todo el sistema.",
  "settings.voice.globalHotkeyHint":
    "Cuando está activo, esta combinación inicia o detiene la entrada de voz aunque la aplicación no tenga el foco (estés en otra ventana). Desactivado por defecto.",
  "settings.voice.globalHotkeyKey": "Combinación de teclas",
  "settings.voice.globalHotkeyKeyHint":
    "Pulsa Grabar y presiona la combinación una vez. Necesita al menos un modificador (Ctrl / Cmd / Alt), por ejemplo Ctrl+Mayús+V.",
  "settings.voice.globalHotkeyPendingSave": "Se aplica tras guardar.",
  "settings.voice.globalHotkeyPrivacy":
    "Con la aplicación sin foco, pulsar esta combinación empieza a grabar; el audio sigue yendo solo al servicio de transcripción que hayas configurado.",
  "settings.voice.globalHotkeyRecord": "Grabar",
  "settings.voice.globalHotkeyRecording": "Pulsa teclas…",
  "settings.voice.globalHotkeyRecordingHint":
    "Esc para cancelar · Retroceso para borrar",
  "settings.voice.language": "Idioma hablado",
  "settings.voice.languageAuto": "Detectar automáticamente",
  "settings.voice.languageHint":
    "La detección automática confunde frases cortas (p. ej. «hazlo en dos columnas»); fijar tu idioma habitual es más fiable.",
  "settings.voice.microphone": "Micrófono",
  "settings.voice.microphoneDefault": "Valor predeterminado del sistema",
  "settings.voice.microphoneHint": "Se usa para el dictado por voz",
  "settings.voice.provider": "Proveedor de transcripción",
  "settings.voice.providerAuto": "Auto (enrutar por capacidad)",
  "settings.voice.providerEmpty":
    "Ningún proveedor tiene activada la capacidad «voz a texto». Actívala en uno en Proveedores de modelos; si no, la entrada de voz no puede funcionar.",
  "settings.voice.providerHint":
    "Solo lista los proveedores con la capacidad «voz a texto» activada en Proveedores de modelos.",
  "settings.voice.saved":
    "Guardado; se aplica a tu próxima grabación o lectura en voz alta.",
  "settings.voice.speed": "Velocidad",
  "settings.voice.speedAuto": "Auto",
  "settings.voice.speedHint":
    "Multiplicador de velocidad de reproducción para la lectura en voz alta; déjalo vacío para usar el valor del proveedor.",
  "settings.voice.synthesisProvider": "Proveedor de voz",
  "settings.voice.synthesisProviderEmpty":
    "Ningún proveedor tiene activada la capacidad «síntesis de voz». Actívala en uno en Proveedores de modelos; si no, la lectura en voz alta no puede funcionar.",
  "settings.voice.synthesisProviderHint":
    "Solo lista los proveedores con la capacidad «síntesis de voz» activada en Proveedores de modelos.",
  "settings.voice.local.title": "Transcripción local",
  "settings.voice.local.remoteProvider": "Proveedor remoto",
  "settings.voice.local.remotePreset.deepseek": "DeepSeek ASR",
  "settings.voice.local.remotePreset.siliconflow": "SiliconFlow (SenseVoice)",
  "settings.voice.local.remotePreset.groq": "Groq (Whisper Turbo)",
  "settings.voice.local.remotePreset.openai": "OpenAI Transcribe",
  "settings.voice.local.remotePreset.custom": "Compatible con OpenAI / autohospedado",
  "settings.voice.local.remoteTest": "Probar conexión",
  "settings.voice.local.remoteSave": "Guardar y aplicar",
  "settings.voice.local.remoteSaved": "Guardado",
  "settings.voice.local.remoteModelCustom": "Personalizado…",
  "settings.voice.local.remoteBaseUrlRequired": "Introduce una dirección de API",
  "settings.voice.local.remoteTestUnavailable":
    "La prueba de conexión no está disponible en esta plataforma",
  "settings.voice.local.remoteProtocol": "Protocolo",
  "settings.voice.local.remoteProtocolOpenai": "Compatible con OpenAI",
  "settings.voice.local.remoteProtocolDeepseek": "DeepSeek",
  "settings.voice.local.remoteBaseUrl": "Dirección de la API",
  "settings.voice.local.remoteBaseUrlHint":
    "Puedes indicar el origen, …/v1 o el endpoint completo. Compatible con OpenAI usa /audio/transcriptions; DeepSeek usa /v1/tools/asr.",
  "settings.voice.local.remoteApiKey": "Clave de API",
  "settings.voice.local.remoteApiKeyHint":
    "Se guarda en las credenciales cifradas de este dispositivo, nunca en el archivo de ajustes.",
  "settings.voice.local.remoteApiKeySaved": "Guardada (introduce un valor nuevo para reemplazarla)",
  "settings.voice.local.remoteModel": "Modelo",
  "settings.voice.local.remoteModelHint":
    "Por ejemplo whisper-1, FunAudioLLM/SenseVoiceSmall; déjalo vacío para que decida el servidor.",
  "settings.voice.local.remoteDirectDescription":
    "El ASR remoto llama directamente al endpoint indicado: la grabación se sube allí, el tiempo de espera es de unos {timeout} s y el texto se inserta en el cuadro de entrada.",
  "settings.voice.local.recommendation":
    "Para reuniones cotidianas en chino, inglés, japonés, coreano o cantonés, usa SenseVoice (puntuación completa, el más rápido). Cambia a Whisper para idiomas menos comunes como ruso, alemán o francés.",
  "settings.voice.local.remoteProviderHint":
    "Muestra solo los proveedores con un endpoint de API configurado. La transcripción remota se envía a su endpoint /audio/transcriptions compatible con OpenAI.",
  "settings.voice.local.tab.local": "Reconocimiento local",
  "settings.voice.local.tab.remote": "ASR remoto",
  "settings.voice.local.whisperBaseDescription":
    "99 idiomas · ligero y rápido · ideal para equipos modestos",
  "settings.voice.local.remoteDescription":
    "El ASR remoto usa el proveedor de transcripción que configuraste en Ajustes de modelos: la grabación se sube a ese proveedor y el texto se inserta en el cuadro de entrada.",
  "settings.voice.local.sensevoiceDescription":
    "Ideal para chino, inglés, japonés, coreano y cantonés · puntuación completa · muy rápido",
  "settings.voice.local.whisperDescription":
    "99 idiomas · mayor precisión · descarga más grande",
  "settings.voice.local.inUse": "En uso",
  "settings.voice.local.use": "Usar",
  "settings.voice.local.description":
    "El audio se procesa solo en este dispositivo y no sale de él. El motor y el modelo (unos 200–300 MB) se descargan en el primer uso; si el reconocimiento local falla, Quin recurre al proveedor de transcripción y muestra el motivo.",
  "settings.voice.local.enabled": "Activar la transcripción local",
  "settings.voice.local.model": "Modelo de reconocimiento",
  "settings.voice.local.ready": "Listo · {size}",
  "settings.voice.local.download": "Descargar y activar",
  "settings.voice.local.remove": "Eliminar (libera {size})",
  "settings.voice.local.enginePath": "Carpeta del motor (vacío = predeterminada)",
  "settings.voice.title": "Voz",

  "settings.meeting.title": "Asistente de reuniones",
  "settings.meeting.detectEnabled": "Avisar cuando se detecte una app de reuniones",
  "settings.meeting.detectEnabledHint": "La detección solo lee el estado de uso del micrófono del sistema; no se captura audio hasta que pulses Iniciar grabación.",
  "settings.meeting.cooldown": "Enfriamiento del aviso",
  "settings.meeting.cooldownHint": "La misma app no vuelve a avisar durante el enfriamiento.",
  "settings.meeting.cooldownOption": "{minutes} min",
  "settings.meeting.systemAudio": "Capturar audio del sistema",
  "settings.meeting.systemAudioHint": "También graba a los participantes remotos; sin permiso de audio del sistema se usa solo el micrófono.",
  "settings.meeting.retention": "Retención del historial",
  "settings.meeting.retentionHint": "Las reuniones finalizadas se eliminan tras el periodo de retención (incluidos subtítulos y resumen).",
  "settings.meeting.retentionForever": "Conservar siempre",
  "settings.meeting.retentionDays": "{days} días",
  "settings.meeting.extraAppsHint": "Opcional: nombres de proceso separados por comas para software de reuniones no listado.",
  "settings.meeting.apps": "Aplicaciones de reunión detectadas",
  "settings.meeting.appsHint": "Se te avisa cuando una app seleccionada usa el micrófono; solo aviso, nunca grabación automática.",
  "settings.meeting.extraAppsAdvanced": "Aplicaciones personalizadas (avanzado)",
  "settings.meeting.engine": "Motor de voz local",

  "settings.meeting.engineHint": "Los subtítulos en vivo siguen tu configuración: con la transcripción local activada se necesita el motor local; si está desactivada se usa un proveedor de modelo con la capacidad «Reconocimiento de voz (ASR)». Puedes grabar aunque no esté listo, pero no se generarán subtítulos.",
  "settings.meeting.engineRecheck": "Volver a comprobar el motor",

  "settings.meeting.engineStatus.ready": "Listo",
  "settings.meeting.engineStatus.missing": "No listo",
  "settings.meeting.engineStatus.checking": "Comprobando",  "settings.meeting.appsAll": "Todas las apps",
  "settings.meeting.appsSelected": "{count} seleccionadas",
  "settings.meeting.appsNone": "Ninguna seleccionada",
  "settings.meeting.appsSelectAll": "Seleccionar todo",
  "settings.meeting.appsClear": "Limpiar",  "settings.meeting.engineChecking": "Comprobando el estado del motor…",
  "settings.meeting.engineReady": "Listo: las reuniones generan subtítulos en vivo.",
  "settings.meeting.engineMissing": "No listo: puedes grabar, pero sin subtítulos. Activa la transcripción local en Voz o marca Reconocimiento de voz (ASR) para un modelo en Modelos.",
  "settings.meeting.privacy": "Privacidad: el audio se procesa localmente y nunca se guarda; los registros quedan en la base de datos local.",
  "settings.meeting.micDevice": "Micrófono de reuniones",
  "settings.meeting.micDeviceHint": "Micrófono para capturar reuniones; déjalo vacío para seguir la configuración de entrada de voz o el valor predeterminado del sistema",
  "settings.meeting.language": "Idioma de reconocimiento",
  "settings.meeting.languageHint": "El reconocimiento local detecta el idioma automáticamente; el ASR remoto utiliza esta sugerencia",
  "settings.meeting.languageAuto": "Automático",
  "settings.meeting.languageOption.zh": "Chino",
  "settings.meeting.languageOption.en": "Inglés",
  "settings.meeting.languageOption.ja": "Japonés",
  "settings.meeting.languageOption.ko": "Coreano",
  "settings.meeting.languageOption.yue": "Cantonés",
  "settings.meeting.speakerGuess": "Adivinar nombres de hablantes con IA",
  "settings.meeting.speakerGuessHint": "Al finalizar la reunión, usa el modelo principal actual para adivinar nombres a partir de autopresentaciones, formas de dirigirse, etc. (solo envía el texto de la transcripción; se puede desactivar en cualquier momento)",
  "settings.meeting.speakerDisplay": "Visualización de hablantes",
  "settings.meeting.speakerDisplayHint": "Cómo aparecen los hablantes en los subtítulos",
  "settings.meeting.speakerModel": "Modelo de reconocimiento de hablantes",
  "settings.meeting.speakerModelMissing": "El modelo de reconocimiento de hablantes (CAM++) no está descargado, así que la agrupación de hablantes no está disponible. Usa el botón de la derecha para descargarlo o vuelve a descargar el motor en Voz › Transcripción local.",
  "settings.meeting.speakerModelDownload": "Descargar modelo de hablantes",
  "settings.meeting.speakerModelDownloading": "Descargando…",
  "settings.meeting.speakerModelFailed": "Error de descarga: {error}",
  "settings.meeting.speakerDisplay.name": "Nombre",
  "settings.meeting.speakerDisplay.nameNumber": "Nombre (Hablante N)",
  "settings.meeting.speakerDisplay.number": "Solo número",
  "settings.meeting.echoDedupe": "Deduplicación de eco",
  "settings.meeting.echoDedupeHint": "Con el altavoz, el micrófono vuelve a captar el audio remoto; se descartan los subtítulos locales duplicados",
  "settings.meeting.autoEnd": "Finalizar al colgar",
  "settings.meeting.autoEndHint": "Finaliza la grabación automáticamente 30 segundos después de que la app de reunión cuelgue (se puede cancelar)",
  "settings.meeting.incrementalSummary": "Resumen incremental en vivo",
  "settings.meeting.incrementalSummaryHint": "Durante la grabación, actualiza el resumen cada minuto con la nueva transcripción (llama al modelo varias veces)",
  "settings.meeting.platformNote": "En Windows, las apps de reunión se detectan con precisión por el uso del micrófono; en macOS/Linux la primera versión avisa según los procesos de apps de reunión conocidas.",  "settings.voice.undoSeconds": "Ventana para deshacer",
  "settings.voice.undoSecondsHint":
    "Cuánto tiempo tienes para cambiar de opinión antes de un envío automático, de 1 a 30 segundos. Solo se aplica a «Enviar automáticamente con ventana para deshacer».",
  "settings.voice.voice": "Voz",
  "settings.voice.voiceHint":
    "Un nombre de voz de tu proveedor (p. ej. alloy). Los nombres varían entre proveedores, así que es texto libre; déjalo vacío para usar la voz predeterminada del proveedor.",
  "settings.voice.voicePlaceholder": "Vacío = voz predeterminada del proveedor",
  "settings.webPush": "Notificaciones del navegador",
  "settings.webPushDenied":
    "El navegador denegó el permiso de notificaciones. Permite las notificaciones en los ajustes del sitio y vuelve a intentarlo.",
  "settings.webPushDescription":
    "Cuando está activado, el progreso de la sesión aparece en las notificaciones del sistema aunque la página esté en segundo plano. Al hacer clic en una notificación vuelves a esa sesión.",
  "settings.webPushFailed":
    "No se pudieron activar las notificaciones. Inténtalo de nuevo.",
  "settings.webPushServerUnavailable":
    "No se pudo contactar con el servidor para obtener la clave de notificaciones. Comprueba que has iniciado sesión en este servidor y vuelve a intentarlo.",
  "settings.webPushUnsupported":
    "Este navegador o entorno no admite notificaciones push.",
  "settings.workspaceFileSearch.description":
    "Edita las reglas de .quinignore (sintaxis de gitignore) que delimitan la búsqueda de archivos del espacio de trabajo. Se aplican en la siguiente búsqueda tras guardar.",
  "settings.workspaceFileSearch.editorLabel":
    "Editor de reglas de exclusión de búsqueda del espacio de trabajo",
  "settings.workspaceFileSearch.loadFailed":
    "No se pudieron cargar las reglas de exclusión; revisa los registros",
  "settings.workspaceFileSearch.noWorkspace":
    "No hay ningún espacio de trabajo abierto, por lo que no se pueden configurar las reglas de exclusión de búsqueda.",
  "settings.workspaceFileSearch.restoreDefaults":
    "Restaurar reglas predeterminadas",
  "settings.workspaceFileSearch.resync": "Sincronizar desde .gitignore",
  "settings.workspaceFileSearch.reveal": "Mostrar ubicación del archivo",
  "settings.workspaceFileSearch.revealHint":
    "Guarda primero; .quinignore se encuentra en la raíz del espacio de trabajo",
  "settings.workspaceFileSearch.save": "Guardar",
  "settings.workspaceFileSearch.saveFailed":
    "Error al guardar; revisa los registros",
  "settings.workspaceFileSearch.saved":
    "Guardado; se aplicará en la siguiente búsqueda",
  "settings.workspaceFileSearch.templateHint":
    ".quinignore aún no existe: el contenido de abajo es la vista previa inicial (copia de .gitignore + exclusiones predeterminadas); solo se escribe en el espacio de trabajo al guardar.",
  "settings.workspaceFileSearch.title":
    "Ámbito de búsqueda del espacio de trabajo",
  "settings.workspaceFileSearch.transformFailed":
    "No se pudo aplicar la operación de sección; revisa los registros",
  "settings.workspaceFileSearch.unsaved": "Cambios sin guardar",
  "settings.wrapLongLines": "Ajustar líneas largas",
  "settings.wrapLongLinesDescription":
    "Ajusta automáticamente las líneas de código largas.",
  "settingsSync.action.finish": "Empezar a usar Quin",
  "settingsSync.action.importSelected": "Importar selección",
  "settingsSync.action.importing": "Importando...",
  "settingsSync.action.rescan": "Volver a buscar",
  "settingsSync.action.rescanning": "Buscando...",
  "settingsSync.action.skip": "Ahora no",
  "settingsSync.agent.agents": ".agents compartido",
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
  "settingsSync.agent.quin": "Agente de Quin Work",
  "settingsSync.agent.qwenCode": "Qwen Code",
  "settingsSync.agent.roo": "Roo Code",
  "settingsSync.agent.trae": "Trae",
  "settingsSync.agent.traeCn": "Trae CN",
  "settingsSync.agent.windsurf": "Windsurf",
  "settingsSync.category.default.description": "Configuración importable.",
  "settingsSync.category.providers": "Proveedores",
  "settingsSync.category.providers.description": "Modelos y credenciales",
  "settingsSync.category.skills": "Habilidades",
  "settingsSync.category.skills.description":
    "Copia flujos de trabajo SKILL.md locales de agentes externos",
  "settingsSync.complete.finished": "El proceso de importación ha terminado.",
  "settingsSync.complete.summary":
    "Importados: {successCount} elementos, omitidos: {skippedCount}, con errores: {failedCount}.",
  "settingsSync.complete.title": "Importación de la configuración completada",
  "settingsSync.dialog.description":
    "Solo se importarán los elementos que falten. La configuración existente se omitirá automáticamente.",
  "settingsSync.dialog.title": "Importar configuración",
  "settingsSync.discovery.agentCount": "Agentes encontrados: {count}",
  "settingsSync.discovery.categoryCount": "Categorías encontradas: {count}",
  "settingsSync.discovery.continue": "Continuar",
  "settingsSync.discovery.description":
    "La configuración importable de agentes ya no se busca automáticamente.",
  "settingsSync.discovery.error": "Error en el análisis: {error}",
  "settingsSync.discovery.helper":
    "Solo se importarán los elementos que falten y no se sobrescribirá tu configuración actual de Quin.",
  "settingsSync.discovery.title": "Se encontró configuración importable",
  "settingsSync.importing.currentTask": "Actual: {agent} / {category}",
  "settingsSync.importing.finalizing":
    "Finalizando resultados de la importación...",
  "settingsSync.importing.progressLabel": "Progreso general",
  "settingsSync.importing.summary.failed": "Con errores: {count}",
  "settingsSync.importing.summary.skipped": "Omitidos: {count}",
  "settingsSync.importing.summary.success": "Completados: {count}",
  "settingsSync.importing.title": "Importando la configuración",
  "settingsSync.selection.clearAll": "Deseleccionar todo",
  "settingsSync.selection.reloading":
    "Actualizando la configuración importable...",
  "settingsSync.selection.selectAll": "Seleccionar todo",
  "settingsSync.selection.selectedCategoryCount": "{count} seleccionadas",
  "settingsSync.status.failed": "Error",
  "settingsSync.status.pending": "Pendiente",
  "settingsSync.status.running": "Importando",
  "settingsSync.status.skipped": "Omitido",
  "settingsSync.status.success": "Completado",
  "settingsSync.unit.categoryCount": "{count} categorías",
  "settingsSync.unit.itemCount": "{count} elementos",
  "sidePane.addTab": "Añadir pestaña",
  "sidePane.attachmentPreview": "Adjunto",
  "sidePane.closeAllTabs": "Cerrar todas las pestañas",
  "sidePane.closeCurrentTab": "Cerrar pestaña",
  "sidePane.closeOtherTabs": "Cerrar las demás pestañas",
  "sidePane.closePanel": "Cerrar el panel derecho",
  "sidePane.closeTab": "Cerrar {title}",
  "sidePane.closedRelativeTime": "Cerrada {time}",
  "sidePane.collapse": "Contraer panel lateral",
  "sidePane.enterFullscreen": "Expandir el panel",
  "sidePane.exitFullscreen": "Restaurar el panel",
  "sidePane.expand": "Expandir panel lateral",
  "sidePane.fileTree": "Archivos",
  "sidePane.fullView.collapseMessages": "Contraer mensajes",
  "sidePane.fullView.enter": "Entrar en vista completa",
  "sidePane.fullView.exit": "Salir de vista completa",
  "sidePane.fullView.expandMessages": "Expandir mensajes",
  "sidePane.fullView.handle":
    "Arrastra para mover · Haz clic para ver opciones",
  "sidePane.fullView.minimize": "Minimizar editor",
  "sidePane.fullView.openAnswer": "Mostrar mensajes",
  "sidePane.fullView.openConversation": "Abrir en vista completa",
  "sidePane.fullView.restore": "Restaurar editor",
  "sidePane.fullView.statusIdle": "Inactivo",
  "sidePane.fullView.statusRunning": "En ejecución",
  "sidePane.launcher.browser": "Navega por sitios web y previsualiza apps.",
  "sidePane.launcher.canvas":
    "Mira los artefactos de la conversación en el lienzo.",
  "sidePane.launcher.developer-tools": "Inspecciona y depura la app.",
  "sidePane.launcher.review": "Revisa cambios de código y diffs.",
  "sidePane.launcher.selection-side-conversation":
    "Continúa una conversación en el panel lateral.",
  "sidePane.launcher.terminal": "Ejecuta comandos y consulta la salida.",
  "sidePane.maximize": "Expandir panel",
  "sidePane.noTabsFound": "No se encontraron pestañas.",
  "sidePane.openFile": "Abrir archivo",
  "sidePane.openFile.category": "Archivos",
  "sidePane.openFile.emptyQuery": "Escribe para buscar archivos",
  "sidePane.openFileDescription":
    "Abre un archivo del espacio de trabajo actual en el panel lateral.",
  "sidePane.openFileEmpty": "No se encontraron archivos.",
  "sidePane.openFileLoading": "Cargando archivos...",
  "sidePane.openFilePlaceholder":
    "Buscar archivos en el espacio de trabajo actual...",
  "sidePane.openPanel": "Abrir el panel derecho",
  "sidePane.launcher.empty": "Aún no hay complementos disponibles",
  "sidePane.launcher.viewAllPlugins": "Ver todos los complementos",
  "sidePane.newTab": "Nueva pestaña",
  "sidePane.openTab": "Nueva pestaña",
  "sidePane.openTabDescription":
    "Elige una pestaña para abrir en el panel lateral.",
  "sidePane.openTabs": "Pestañas abiertas",
  "sidePane.openedRelativeTime": "Abierta {time}",
  "sidePane.pluginUi": "Plugin",
  "sidePane.recentlyClosedTabs": "Pestañas cerradas recientemente",
  "sidePane.restoreSize": "Restaurar ancho del panel",
  "sidePane.review": "Revisión",
  "sidePane.searchTabs": "Buscar pestañas...",
  "sidePane.selectionChat": "Conversación lateral",
  "sidePane.subagent": "Subagente",
  "sidePane.subagentDirectory": "Subagentes",
  "sidePane.tabOverview": "Buscar pestañas",
  "sidePane.time.daysAgo": "hace {count} d",
  "sidePane.time.hoursAgo": "hace {count} h",
  "sidePane.time.justNow": "ahora mismo",
  "sidePane.time.minutesAgo": "hace {count} min",
  "sidePane.workflowActor": "Subagente del flujo de trabajo",
  "sidePane.workflowArtifact": "Artefacto",
  "sidePane.workflowDirectory": "Ejecuciones de flujos de trabajo",
  "sidePane.workflowRun": "Ejecución de flujo de trabajo",
  "sidePane.workflowScript": "Pasos del script",
  "sidebar.exportLogs": "Exportar registros",
  "sidebar.exportLogs.error": "No se pudieron exportar los registros: {error}",
  "sidebar.exportLogs.pending": "Exportando registros...",
  "sidebar.menu.community": "Comunidad",
  "sidebar.newTask": "Nueva tarea",
  "sidebar.profile.accountId": "ID: {id}",
  "sidebar.profile.copyUserId": "Haz clic para copiar el ID de usuario",
  "sidebar.profile.notLoggedIn": "Conectar",
  "sidebar.profile.userIdCopied": "ID de usuario copiado",
  "sidebar.profile.userIdCopyFailed": "No se pudo copiar. Inténtalo de nuevo",
  "sidebar.settings.interfaceZoom": "Zoom de la interfaz",
  "sidebar.settings.locale.en-US": "English",
  "sidebar.settings.locale.zh-CN": "中文简体",
  "sidebar.settings.systemDefault": "Predeterminado del sistema",
  "sidebar.settings.theme.dark": "Tema oscuro",
  "sidebar.settings.theme.light": "Tema claro",
  "sidebar.settings.theme.zai-dark": "Tema oscuro",
  "sidebar.settings.theme.zai-light": "Tema claro",
  "sidebar.usage.plan.audienceIndividual": "Individual",
  "sidebar.usage.plan.audienceTeam": "Equipo",
  "sidebar.usage.plan.codingPlanTitle": "Coding Plan",
  "sidebar.usage.plan.currentPlan": "Nivel del plan",
  "sidebar.usage.plan.expires": "Se restablece",
  "sidebar.usage.plan.fiveHour": "5 horas",
  "sidebar.usage.plan.hidden": "El proveedor marcó este saldo como oculto",
  "sidebar.usage.plan.loading": "Sincronizando...",
  "sidebar.usage.plan.loginRequired": "Inicia sesión para ver el uso del plan.",
  "sidebar.usage.plan.mcp": "Quin MCP",
  "sidebar.usage.plan.modelUsage": "Uso de modelos",
  "sidebar.usage.plan.noLimits": "Detalles de cuota no disponibles.",
  "sidebar.usage.plan.noPlan": "No hay ningún Coding Plan activo",
  "sidebar.usage.plan.noPlanShort": "Sin plan",
  "sidebar.usage.plan.notConfigured":
    "No se encontró ninguna cuenta de Coding Plan conectada.",
  "sidebar.usage.plan.open": "Más",
  "sidebar.usage.plan.openStats": "Estadísticas de uso",
  "sidebar.usage.plan.otherLimit": "Cuota",
  "sidebar.usage.plan.percentUsed": "{percent}% usado",
  "sidebar.usage.plan.planTypeValue": "Plan: {plan}",
  "sidebar.usage.plan.quinMcp": "MCP de Quin Work",
  "sidebar.usage.plan.quinMcpDescription":
    "Cuota agregada diaria de los MCP de plugins integrados de Quin Work",
  "sidebar.usage.plan.realtime": "Sincronizado desde la API de cuotas",
  "sidebar.usage.plan.refresh": "Actualizar cuota",
  "sidebar.usage.plan.refreshing": "Actualizando cuota",
  "sidebar.usage.plan.remaining": "Cuota de herramientas restante",
  "sidebar.usage.plan.remainingShort": "Quedan {value}",
  "sidebar.usage.plan.remainingValue": "Restante",
  "sidebar.usage.plan.resetAt": "Se restablece {time}",
  "sidebar.usage.plan.timeLimit": "Cuota de tiempo",
  "sidebar.usage.plan.title": "Uso restante",
  "sidebar.usage.plan.tokensLimit": "Cuota de tokens",
  "sidebar.usage.plan.toolCalls": "Llamadas a herramientas",
  "sidebar.usage.plan.total": "Total",
  "sidebar.usage.plan.unavailable": "Aún no hay datos de ventajas disponibles.",
  "sidebar.usage.plan.updateFailed": "Posible problema de red",
  "sidebar.usage.plan.updated": "Cuota actualizada",
  "sidebar.usage.plan.weekly": "Semanal",
  "skin.blurPanel": "Cristal esmerilado",
  "skin.browse": "Examinar…",
  "skin.clear": "Borrar",
  "skin.description":
    "Una vez activado, un fondo de pantalla queda detrás de la interfaz con opacidad por zona, cristal esmerilado y efectos dinámicos.",
  "skin.effect": "Efectos dinámicos",
  "skin.effect.aurora": "Aurora",
  "skin.effect.none": "Ninguno",
  "skin.effect.snow": "Nieve",
  "skin.effect.stars": "Campo de estrellas",
  "skin.enabled": "Activar piel",
  "skin.export": "Exportar configuración",
  "skin.glow.brightness": "Brillo",
  "skin.glow.collapse": "Contraer",
  "skin.glow.comet": "Modo cometa",
  "skin.glow.configure": "Configurar…",
  "skin.glow.direction": "Dirección",
  "skin.glow.direction.alt": "Vaivén",
  "skin.glow.direction.ccw": "Sentido antihorario",
  "skin.glow.direction.cw": "Sentido horario",
  "skin.glow.easing": "Suavizado",
  "skin.glow.glowBlur": "Expansión del resplandor",
  "skin.glow.glowOpacity": "Intensidad del resplandor",
  "skin.glow.hotspot": "Punto activo",
  "skin.glow.hueCycle": "Ciclo de tono",
  "skin.glow.idleBack": "Retardo de vuelta en reposo",
  "skin.glow.mode.aurora": "Aurora (tecnológica)",
  "skin.glow.mode.custom": "Personalizado",
  "skin.glow.mode.lounge": "Lounge (suave)",
  "skin.glow.mode.reactive": "Reactivo (según el estado)",
  "skin.glow.night": "Atenuación nocturna",
  "skin.glow.period": "Periodo",
  "skin.glow.presetName": "Nombre del preajuste",
  "skin.glow.presetSave": "Guardar",
  "skin.glow.presets": "Mis preajustes",
  "skin.glow.state.blur": "Atenuar al desenfocar",
  "skin.glow.state.done": "Destello al terminar",
  "skin.glow.state.error": "Pulso de error",
  "skin.glow.state.focus": "Refuerzo de enfoque",
  "skin.glow.state.send": "Barrido al enviar",
  "skin.glow.state.typing": "Aceleración al escribir",
  "skin.glow.state.working": "Flujo y respiración al trabajar",
  "skin.glow.states": "Respuesta al estado",
  "skin.glow.stops": "Paradas de color",
  "skin.glow.title": "Borde ambiental del campo de entrada",
  "skin.glow.trackWidth": "Ancho del trazo",
  "skin.import": "Importar configuración",
  "skin.status.error": "Punto de error",
  "skin.status.failOpacity": "Intensidad del resplandor",
  "skin.status.failPulse": "Resplandor pulsante del punto de error",
  "skin.status.failSize": "Radio del resplandor",
  "skin.status.idle": "Punto en reposo",
  "skin.status.success": "Marca de éxito",
  "skin.status.title": "Colores del indicador de estado",
  "skin.status.unread": "Punto sin leer",
  "skin.tint": "Tinte",
  "skin.tint.hint": "Formato r,g,b (22,22,22 va mejor con fondos oscuros)",
  "skin.title": "Ajustes de la piel",
  "skin.videoPaused": "Pausar",
  "skin.videoSpeed": "Velocidad de reproducción",
  "skin.wallpaper": "Fondo de pantalla",
  "skin.wallpaper.none": "No hay fondo de pantalla",
  "skin.wallpaperBlur": "Desenfoque del fondo",
  "skin.zone.background": "Fondo del contenido",
  "skin.zone.backgroundAlt": "Fondo secundario",
  "skin.zone.backgroundWinAlt": "Área principal",
  "skin.zone.border": "Borde",
  "skin.zone.card": "Tarjeta",
  "skin.zone.header": "Cabecera",
  "skin.zone.input": "Entrada",
  "skin.zone.menu": "Menú",
  "skin.zone.panel": "Panel",
  "skin.zone.sidebar": "Barra lateral",
  "skin.zone.surface": "Superficie",
  "skin.zone.surfaceHover": "Superficie al pasar el cursor",
  "skin.zone.terminal": "Terminal",
  "skin.zone.tooltip": "Información emergente",
  "skin.zones": "Opacidad por zona",
  "sourceServer.controllerUpdateAvailableToast":
    "Quin tiene una actualización para {source}\nEscritorio {current} → {available}; actualiza Quin para que coincida con este dispositivo.",
  "sourceServer.updateAvailableToast":
    "{source} tiene una actualización\nDispositivo {current} → {available}.",
  "sourceServer.updateCompletedToast": "{source} se actualizó y se reconectó.",
  "sourceServer.updateFailedToast":
    "No se pudo actualizar {source}. Revisa el registro en Dispositivos remotos e inténtalo de nuevo.",
  "sourceServer.updateRequiredToast":
    "{source} debe actualizarse antes de poder conectarse\nActual: {current}; requerida: {available}.",
  "sourceServer.updateStartedToast": "Actualizando {source}…",
  "ssh.advancedOptions": "Opciones avanzadas",
  "ssh.assetInstallMode": "Método de descarga de recursos",
  "ssh.assetInstallMode.local-download-upload":
    "Descargar localmente y luego subir",
  "ssh.assetInstallMode.remote-download": "Descargar en el servidor remoto",
  "ssh.assetInstallModeDescription":
    "La descarga en el servidor remoto reduce la espera de subida, pero el servidor debe poder acceder a la CDN de Quin y disponer de herramientas de descarga, extracción y verificación de checksum.",
  "ssh.auth.password": "Contraseña",
  "ssh.auth.privateKey": "Clave privada",
  "ssh.authMethod": "Método de autenticación",
  "ssh.cancel": "Cancelar",
  "ssh.configAlias": "Alias de configuración SSH (opcional)",
  "ssh.configAliasDescription":
    "Host, puerto, nombre de usuario y clave privada rellenados desde ~/.ssh/config; editar cualquier campo desvincula el alias.",
  "ssh.configAliasEmpty":
    "No hay alias de configuración SSH disponibles en este equipo.",
  "ssh.configAliasLinked": "Vinculado al host {alias}",
  "ssh.configAliasLinkedHint": "Editar cualquier campo lo desvincula",
  "ssh.configAliasLoadFailed":
    "No se pudieron cargar los alias de configuración SSH. Aún puedes introducir los datos de conexión manualmente.",
  "ssh.configAliasPlaceholder": "Ningún alias seleccionado",
  "ssh.configAliasSearchPlaceholder": "Buscar alias de configuración SSH",
  "ssh.configAliasUnlink": "Desvincular",
  "ssh.connect": "Conectar",
  "ssh.connecting": "Conectando...",
  "ssh.hidePassword": "Ocultar contraseña",
  "ssh.host": "Host",
  "ssh.hostPlaceholder":
    "Introduce la dirección del host o IP, p. ej., 192.168.1.100",
  "ssh.importEmpty": "No se encontraron hosts en la configuración SSH",
  "ssh.importFromConfig": "Importar desde la configuración SSH",
  "ssh.password": "Contraseña",
  "ssh.passwordPlaceholder": "Introduce tu contraseña SSH",
  "ssh.pasteRecognized": "Se reconoció {target}",
  "ssh.port": "Puerto",
  "ssh.privateKey": "Clave privada",
  "ssh.privateKeyPassphrase":
    "Frase de contraseña de la clave privada (opcional)",
  "ssh.privateKeyPassphrasePlaceholder":
    "Introduce la frase de contraseña de tu clave privada",
  "ssh.privateKeyPlaceholder":
    "Selecciona o introduce la ruta del archivo de clave privada",
  "ssh.privateKeySelect": "Elegir archivo de clave privada",
  "ssh.showPassword": "Mostrar contraseña",
  "ssh.success": "Conectado. Abierto en una nueva ventana.",
  "ssh.title": "Conexión remota SSH",
  "ssh.trigger": "Conexión SSH",
  "ssh.username": "Nombre de usuario",
  "ssh.usernamePlaceholder": "Introduce el nombre de usuario, p. ej., root",
  "ssh.validation.passwordRequired": "La contraseña es obligatoria",
  "ssh.validation.privateKeyRequired":
    "La ruta de la clave privada es obligatoria",
  "ssh.validation.required": "El host y el usuario son obligatorios",
  "startPlan.recommendation.decline": "Ahora no",
  "startPlan.recommendation.description":
    "Tu Start Plan aún tiene cuota para {model}. ¿Quieres usarla?",
  "startPlan.recommendation.dismiss": "No volver a mostrar",
  "startPlan.recommendation.preferenceSaveFailed":
    "No se pudo guardar «No volver a preguntar». Se continuará con tu elección para esta operación.",
  "startPlan.recommendation.subagentDescription":
    "Tu Start Plan tiene cuota disponible para {model}. ¿Quieres cambiar el modelo de este subagente al Start Plan?",
  "startPlan.recommendation.switch": "Cambiar de plan",
  "startPlan.recommendation.title": "Cuota del Start Plan disponible",
  "startup.database.checking": "Comprobando el historial",
  "startup.database.committing": "Guardando la actualización",
  "startup.database.elapsed": "Tiempo transcurrido: {minutes} min {seconds} s",
  "startup.database.failed": "No se pudo preparar el historial",
  "startup.database.failedHelp":
    "Se ha conservado la base de datos original. Revisa los registros de diagnóstico, resuelve el problema y vuelve a intentarlo.",
  "startup.database.help":
    "El espacio de trabajo se abrirá cuando esté listo. Mantén la aplicación en ejecución.",
  "startup.database.longRunning":
    "Los historiales grandes pueden tardar más. La aplicación sigue esperando a que la base de datos termine.",
  "startup.database.migrating": "Actualizando el historial",
  "startup.database.ready": "El historial está listo",
  "startup.database.waiting_for_lock":
    "Esperando a que otra ventana prepare los datos",
  "startup.global.copied": "Copiado",
  "startup.global.copy": "Copiar diagnóstico",
  "startup.global.copyFailed": "No se pudo copiar. Anota el ID de diagnóstico.",
  "startup.global.diagnostic": "ID de diagnóstico",
  "startup.global.error.checksum_mismatch":
    "Los registros de migración no coinciden con esta versión de la aplicación. Conserva tus datos y diagnósticos, y contacta con soporte.",
  "startup.global.error.corrupt":
    "La base de datos parece estar dañada. Conserva tus datos y la información de diagnóstico y contacta con el soporte. No elimines la base de datos.",
  "startup.global.error.io_error":
    "Error de E/S en la base de datos. Revisa el disco o la conexión de almacenamiento y vuelve a intentarlo.",
  "startup.global.error.lock_timeout":
    "Se agotó el tiempo de espera del bloqueo de escritura de la base de datos. Es posible que otro proceso de Quin o de la CLI esté actualizando los datos. Vuelve a intentarlo cuando termine.",
  "startup.global.error.open_failed":
    "No se pudo abrir la base de datos. Comprueba que el directorio de datos exista y sea accesible, y vuelve a intentarlo.",
  "startup.global.error.out_of_memory":
    "Falló una asignación de memoria al preparar los datos. Cierra otras aplicaciones para liberar memoria y vuelve a intentarlo.",
  "startup.global.error.permission_denied":
    "No se puede escribir en la base de datos. Revisa los permisos de los directorios de datos y temporales y vuelve a intentarlo.",
  "startup.global.error.sql_failed":
    "La preparación no finalizó. Copia los diagnósticos y revisa los registros. Resuelve el problema y vuelve a intentarlo manualmente. La aplicación no lo reintentará automáticamente.",
  "startup.global.error.startup_status_timeout":
    "No se recibió el estado de inicio. Sal y vuelve a abrir Quin. Si vuelve a fallar, proporciona los diagnósticos a soporte.",
  "startup.global.error.storage_full":
    "El almacenamiento está lleno o se alcanzó un límite de capacidad. Revisa las unidades que contienen tus datos y los directorios temporales del sistema. Libera espacio o ajusta la cuota y vuelve a intentarlo.",
  "startup.global.error.transport_closed":
    "El proceso de preparación se cerró o se desconectó. Sal y vuelve a abrir Quin para comprobar de nuevo los registros de migración.",
  "startup.global.error.unsupported_runtime":
    "El agente configurado no admite la preparación del almacenamiento. Restaura el agente incluido y vuelve a abrir Quin.",
  "startup.global.exit": "Salir",
  "startup.global.failed": "Error en la preparación del inicio",
  "startup.global.finishing": "Finalizando el inicio",
  "startup.global.help":
    "Quin se abrirá cuando termine la preparación. Si el historial es extenso, puede tardar más. Mantén la aplicación abierta.",
  "startup.global.initializing": "Inicializando los datos locales",
  "startup.global.preparing_host_storage": "Preparando el índice de tareas",
  "startup.global.preparing_session_storage": "Preparando el historial de chat",
  "startup.global.ready": "Los datos locales están listos",
  "startup.global.saving": "Guardando las actualizaciones",
  "startup.global.servicesFailed":
    "Los datos locales están listos, pero no se pudieron iniciar los servicios de la aplicación. Copia la información de diagnóstico, luego cierra y vuelve a abrir Quin.",
  "startup.global.silent": "Iniciando Quin",
  "startup.global.starting": "Preparando los datos locales",
  "startup.global.starting_services": "Iniciando Quin",
  "startup.global.upgrading": "Actualizando los datos locales",
  "startup.global.waiting": "Esperando a que se prepare la base de datos",
  "subagentDirectory.ended": "Finalizados",
  "subagentDirectory.loadFailed": "No se pudieron cargar los subagentes.",
  "subagentDirectory.running": "En ejecución",
  "subagentDirectory.runningEmpty": "No hay subagentes en ejecución",
  "subagentDirectory.showMore": "Mostrar 20 más",
  "subagentDirectory.status.blocked": "Bloqueado",
  "subagentDirectory.status.cancelled": "Cancelado",
  "subagentDirectory.status.failed": "Error",
  "subagentDirectory.status.lost": "Perdido",
  "subagentDirectory.status.running": "En ejecución",
  "subagentDirectory.status.success": "Completado",
  "subagentDirectory.status.waiting": "En espera",
  "subagentDirectory.title": "Subagentes",
  "taskGroup.add": "Nuevo grupo",
  "taskGroup.changeColor": "Cambiar color",
  "taskGroup.collapse": "Contraer grupo",
  "taskGroup.collapseAll": "Contraer todos los grupos",
  "taskGroup.color": "Color del grupo",
  "taskGroup.color.blue": "Azul",
  "taskGroup.color.gray": "Gris",
  "taskGroup.color.green": "Verde",
  "taskGroup.color.orange": "Naranja",
  "taskGroup.color.purple": "Morado",
  "taskGroup.color.red": "Rojo",
  "taskGroup.color.yellow": "Amarillo",
  "taskGroup.colorFailed": "No se pudo actualizar el color del grupo",
  "taskGroup.createFailed": "No se pudo crear el grupo",
  "taskGroup.cron": "Tareas programadas",
  "taskGroup.cronGroupName": "Tareas programadas",
  "taskGroup.defaultTitle": "Nuevo grupo",
  "taskGroup.empty": "Arrastra tareas a este grupo",
  "taskGroup.emptyDropZoneAction": "Crea una tarea o arrastra una aquí.",
  "taskGroup.expand": "Expandir grupo",
  "taskGroup.expandAll": "Expandir todos los grupos",
  "taskGroup.failed": "Falló la acción del grupo. Inténtalo de nuevo.",
  "taskGroup.menu": "Acciones del grupo",
  "taskGroup.move": "Mover al grupo",
  "taskGroup.moveToGroup": "Mover al grupo",
  "taskGroup.moveToTop": "Mover arriba del todo",
  "taskGroup.newGroup": "Nuevo grupo",
  "taskGroup.newTask": "Nueva tarea en el grupo",
  "taskGroup.noGroups": "No hay grupos",
  "taskGroup.offPeak": "Tareas en horas de baja demanda",
  "taskGroup.remove": "Quitar del grupo",
  "taskGroup.removeFromGroup": "Quitar del grupo",
  "taskGroup.rename": "Cambiar nombre del grupo",
  "taskGroup.renameAction": "Cambiar nombre",
  "taskGroup.renameFailed": "No se pudo cambiar el nombre del grupo",
  "taskGroup.reorder": "Arrastra para reordenar",
  "taskGroup.retryPlacement": "Reintentar añadir al grupo",
  "taskGroup.ungroup": "Desagrupar",
  "taskGroup.ungroupFailed": "No se pudieron desagrupar las tareas",
  "taskGroup.updateFailed": "No se pudo actualizar el orden de los grupos",
  "taskGroup.view": "Por grupo",
  "taskList.archive": "Archivar tarea",
  "taskList.archiveFailed": "No se pudo archivar la tarea",
  "taskList.archiveLocal": "Archivar tarea local",
  "taskList.archiveRemote": "Archivar tarea remota",
  "taskList.archivedActions": "Acciones de archivado",
  "taskList.archivedTaskCount": "Tareas archivadas: {count}",
  "taskList.attentionCount": "{label} · {count}",
  "taskList.changeStats": "+{added} -{removed}",
  "taskList.codexConnectivityUnavailable":
    "La comprobación previa no pudo conectar con {host}. Es posible que iniciar una conversación falle hasta que la red esté disponible.",
  "taskList.cronTaskLabel": "Tarea programada",
  "taskList.daysAgo": "{days} d",
  "taskList.delete": "Eliminar tarea",
  "taskList.deleteAllArchived": "Eliminar todas las tareas archivadas",
  "taskList.deleteAllArchivedBusy": "Procesando…",
  "taskList.deleteAllArchivedError":
    "Falló la operación o la actualización de la lista. Actualiza la lista para ver qué tareas quedan.",
  "taskList.deleteAllArchivedMenu": "Eliminar todas las tareas archivadas…",
  "taskList.deleteAllArchivedResult":
    "Eliminadas: {deleted}. Omitidas: {skipped}. Con errores: {failed}.",
  "taskList.deleteAllArchivedTitle":
    "¿Eliminar las tareas archivadas ({count})?",
  "taskList.deleteAllArchivedUnavailable":
    "No se pueden procesar estos proyectos en este momento: {projects}. Vuelve a intentarlo cuando se restablezca la conexión.",
  "taskList.deleteFailed": "No se pudo eliminar la tarea",
  "taskList.deletePermanently": "Eliminar permanentemente",
  "taskList.feedback": "Informar de un problema",
  "taskList.feedbackOpened":
    "Se abrió el formulario de comentarios con el contexto de la tarea actual adjunto",
  "taskList.forkedUntitled": "Nueva tarea",
  "taskList.hoursAgo": "{hours} h",
  "taskList.justNow": "ahora",
  "taskList.loading": "Cargando tareas...",
  "taskList.markAsUnread": "Marcar como no leída",
  "taskList.markAsUnreadFailed": "No se pudo marcar la tarea como no leída",
  "taskList.minutesAgo": "{minutes} min",
  "taskList.mobileActive": "El teléfono está usando esta tarea",
  "taskList.newTask": "Nueva tarea",
  "taskList.newTask.claude": "Claude CLI",
  "taskList.newTask.codex": "Codex CLI",
  "taskList.newTask.gemini": "Gemini CLI",
  "taskList.newTask.opencode": "OpenCode CLI",
  "taskList.newThread": "Nueva tarea",
  "taskList.noArchivedTasks": "No hay tareas archivadas",
  "taskList.noTasks": "Aún no hay tareas",
  "taskList.noUnreadTasks": "No hay tareas sin leer",
  "taskList.offPeakTaskLabel": "Tarea en horario de baja demanda",
  "taskList.openInSplitPane": "Abrir en vista dividida",
  "taskList.openSettings": "Configuración",
  "taskList.permissionTag": "Pendiente de aprobación",
  "taskList.pin": "Fijar tarea",
  "taskList.pinFailed": "No se pudo actualizar el estado de fijación",
  "taskList.pinnedSection": "Fijadas",
  "taskList.recentSection": "Recientes",
  "taskList.rename": "Cambiar nombre de la tarea",
  "taskList.renameFailed": "No se pudo cambiar el nombre de la tarea",
  "taskList.renamePlaceholder": "Nombre de la tarea",
  "taskList.resume": "Reanudar",
  "taskList.selectProvider": "Seleccionar agente",
  "taskList.showLess": "Mostrar menos",
  "taskList.showMore": "Mostrar más",
  "taskList.status.completed": "Hecho",
  "taskList.status.failed": "Fallido",
  "taskList.status.notReady": "No listo",
  "taskList.status.ready": "Listo",
  "taskList.status.restoring": "Restaurando",
  "taskList.status.streaming": "En ejecución",
  "taskList.stopCountdown": "Detener temporizador",
  "taskList.switchBlockedByModelRestart":
    "Cambio de proveedor de modelos en curso. El cambio de tarea está desactivado temporalmente.",
  "taskList.syncingRemoteWorkspaces": "Cargando tareas remotas...",
  "taskList.title": "Lista de tareas",
  "taskList.unarchive": "Desarchivar tarea",
  "taskList.unpin": "Dejar de fijar tarea",
  "taskList.untitled": "Nueva tarea",
  "taskList.userInputTag": "Pendiente de aprobación",
  "taskList.viewModelTrajectory": "Ver trayectoria del modelo",
  "taskList.workflowRun.ariaLabel":
    "Ejecución del flujo de trabajo {name}: {status}",
  "taskList.workflowRun.holeWaiting": "{name} · en espera",
  "taskList.workflowRun.liveCount": "{count} flujos de trabajo en ejecución",
  "taskList.workflowRun.moreRuns": "+{count} más",
  "taskList.workflowRun.moreStations": "+{count}",
  "taskNav.back": "Atrás",
  "taskNav.forward": "Adelante",
  "taskNav.noMoreBack": "No hay tareas anteriores",
  "taskNav.noMoreForward": "No hay tareas siguientes",
  "taskSearch.button": "Buscar",
  "taskSearch.description": "Busca tareas recientes por título o contenido.",
  "taskSearch.expandMoreSnippets": "Mostrar {count} fragmentos más",
  "taskSearch.loading": "Buscando...",
  "taskSearch.noRecent": "No hay tareas recientes",
  "taskSearch.noResults": "No se encontraron tareas",
  "taskSearch.placeholder": "Buscar tareas",
  "taskSearch.recent": "Tareas recientes",
  "taskSearch.title": "Buscar tareas",
  "taskTimeline.daysAgo": "Hace {days} días",
  "taskTimeline.lastMonth": "El mes pasado",
  "taskTimeline.lastWeek": "La semana pasada",
  "taskTimeline.older": "Más antiguas",
  "taskTimeline.thisMonth": "Este mes",
  "taskTimeline.thisWeek": "Esta semana",
  "taskTimeline.today": "Hoy",
  "taskTimeline.yesterday": "Ayer",
  "terminal.close": "Cerrar panel de la terminal",
  "terminal.closeTab": "Cerrar {title}",
  "terminal.contextMenu.copy": "Copiar",
  "terminal.contextMenu.paste": "Pegar",
  "terminal.exited": "[Proceso finalizado]",
  "terminal.hide": "Alternar terminal",
  "terminal.new": "Nueva terminal",
  "terminal.openPanel": "Abrir el panel de terminal",
  "terminal.show": "Alternar terminal",
  "terminal.title": "Terminal",
  "terminal.toggle": "Alternar terminal",
  "titleBar.menu.edit": "Editar",
  "titleBar.menu.file": "Archivo",
  "titleBar.menu.file.closeWindow": "Cerrar ventana",
  "titleBar.menu.file.newTask": "Nueva tarea",
  "titleBar.menu.file.openWorkspace": "Abrir espacio de trabajo",
  "titleBar.menu.help": "Ayuda",
  "titleBar.menu.help.about": "Acerca de Quin",
  "titleBar.menu.help.checkForUpdates": "Buscar actualizaciones",
  "titleBar.menu.help.clearAllData": "Borrar todos los datos",
  "titleBar.menu.help.exportLogs": "Exportar registros",
  "titleBar.menu.help.feedback": "Enviar comentarios",
  "titleBar.menu.help.resourceManager": "Administrador de recursos",
  "titleBar.menu.help.toggleDevTools": "Alternar herramientas de desarrollo",
  "titleBar.menu.help.toggleQuinStdioTap":
    "Capturar el tráfico stdio del agente",
  "titleBar.menu.label": "Menú de la app",
  "titleBar.menu.more": "Menú",
  "titleBar.menu.view": "Ver",
  "titleBar.menu.view.actualSize": "Tamaño real",
  "titleBar.menu.view.toggleFullScreen": "Alternar pantalla completa",
  "titleBar.menu.view.zoomIn": "Acercar",
  "titleBar.menu.view.zoomOut": "Alejar",
  "titleBar.window.minimize": "Minimizar ventana",
  "titleBar.window.toggleMaximize": "Maximizar o restaurar ventana",
  "titleBar.windowMenu": "Menú de ventana",
  "todo.panel.completed": "Pendientes completados",
  "todo.panel.currentTask": "Tarea actual",
  "todo.panel.title": "Pendientes",
  "todo.panel.toggle": "Mostrar u ocultar panel de pendientes",
  "tokenDebug.column.cacheRead": "Lectura de caché",
  "tokenDebug.column.cacheWrite": "Escritura de caché",
  "tokenDebug.column.hitRate": "Tasa de aciertos",
  "tokenDebug.column.input": "Entrada",
  "tokenDebug.column.output": "Salida",
  "tokenDebug.column.reasoning": "Razonamiento",
  "tokenDebug.column.round": "Ronda",
  "tokenDebug.column.total": "Total",
  "tokenDebug.column.tps": "TPS (tokens/s)",
  "tokenDebug.empty": "Aún no hay registros de tokens de la sesión principal",
  "tokenDebug.open": "Abrir depuración de tokens",
  "tokenDebug.summary.average": "Acierto medio",
  "tokenDebug.summary.cacheRead": "Total de lecturas de caché",
  "tokenDebug.summary.input": "Entrada total",
  "tokenDebug.summary.requests": "Solicitudes principales",
  "tokenDebug.title": "Depuración de tokens",
  "tokenDebug.tpsDescription":
    "Tokens de salida ÷ segundos desde el primer token de salida hasta que finaliza la solicitud",
  "treemapping.badge.live": "En vivo",
  "treemapping.badge.snapshot": "Instantánea",
  "treemapping.change.deleted": "Eliminado",
  "treemapping.change.modified": "Modificado",
  "treemapping.change.viewed": "Solo visto",
  "treemapping.change.written": "Escrito",
  "treemapping.detail.directoryFiles": "{count} archivos",
  "treemapping.empty.description":
    "Treemapping aparecerá cuando este turno lea, busque, edite, cree o elimine archivos.",
  "treemapping.empty.running":
    "{count} llamada(s) a herramientas en curso aún sin ruta de archivo.",
  "treemapping.empty.title": "Aún no hay actividad de archivos",
  "treemapping.scope.current": "Actividad de herramientas del turno actual",
  "treemapping.scope.turn": "Actividad de herramientas del turno {turn}",
  "treemapping.summary.diff": "Diff",
  "treemapping.summary.files": "Archivos",
  "treemapping.summary.views": "Vistas",
  "treemapping.title": "Treemapping",
  "update.toast.alreadyDownloading":
    "Descargando la nueva versión ({progress}%)",
  "update.toast.available": "Hay una nueva versión v{version} disponible",
  "update.toast.availableAction": "Ver actualización",
  "update.toast.devSkipped":
    "Las actualizaciones están desactivadas en las compilaciones de desarrollo",
  "update.toast.downloading": "Descargando la nueva versión v{version}",
  "update.toast.error": "Error al buscar actualizaciones: {error}",
  "update.toast.ready": "v{version} descargada; reinicia para instalarla",
  "update.toast.upToDate": "Tienes la versión más reciente (v{version})",
  "updateAvailable.tooltip":
    "Hay una nueva versión v{version} disponible. Haz clic para revisarla.",
  "updateDialog.autoDownloadAndInstall":
    "Descargar e instalar actualizaciones automáticamente la próxima vez",
  "updateDialog.availableTitle": "Nueva versión v{version}",
  "updateDialog.cancelDownload": "Cancelar descarga",
  "updateDialog.downloadAndUpdate": "Descargar actualización",
  "updateDialog.downloadProgress": "Progreso de la descarga",
  "updateDialog.downloadingAction": "Descargando",
  "updateDialog.downloadingTitle": "Descargando v{version}",
  "updateDialog.installerSignatureInvalid":
    "La firma digital del instalador no es válida. Se bloqueó la instalación.",
  "updateDialog.installerVerificationUnavailable":
    "No se puede verificar el instalador en este momento.",
  "updateDialog.keepCurrentVersion": "Mantener la versión actual",
  "updateDialog.later": "Más tarde",
  "updateDialog.readyTitle": "v{version} está lista",
  "updateDialog.releaseDate": "{date}",
  "updateDialog.releaseNotesCollapse": "Ocultar",
  "updateDialog.releaseNotesExpand": "Mostrar",
  "updateDialog.restartToUpdate": "Reiniciar para actualizar",
  "updateDialog.retryVerification": "Reintentar verificación",
  "updateDialog.skipVersion": "Omitir esta versión",
  "updateDialog.verifyingInstaller": "Verificando el instalador…",
  "updateReady.confirm.cancel": "Más tarde",
  "updateReady.confirm.description":
    "La aplicación se cerrará y se reiniciará para actualizarse. Las tareas en curso se interrumpirán.",
  "updateReady.confirm.ok": "Reiniciar y actualizar ahora",
  "updateReady.confirm.title": "¿Actualizar a v{version}?",
  "updateReady.releaseNotesTitle": "Notas de la versión v{version}",
  "updateReady.shortTitle": "Actualizar",
  "updateReady.title": "Actualizar a v{version}",
  "updateReady.tooltip":
    "v{version} lista; haz clic para reiniciar y actualizar",
  "usage.error.chatPlan.credential":
    "No se puede leer la cuota del plan. Vuelve a conectar la cuenta del Coding Plan o confirma que la cuenta tenga un plan activo.",
  "usage.error.chatPlan.generic":
    "No se puede leer la cuota del plan. Inténtalo de nuevo más tarde o revisa la configuración del proveedor.",
  "usage.error.entitlement.credential":
    "No se encontraron derechos de Coding Plan. Vuelve a conectar la cuenta de Coding Plan o confirma que la cuenta tiene un plan activo.",
  "usage.error.entitlement.generic":
    "No se pudieron cargar los derechos del Coding Plan. Inténtalo más tarde o revisa la configuración del proveedor.",
  "usage.error.stats.credential":
    "No se pueden cargar las estadísticas de uso. Vuelve a conectar la cuenta del Coding Plan o confirma que la cuenta tenga un plan activo.",
  "usage.error.stats.generic":
    "No se pueden cargar las estadísticas de uso. Inténtalo de nuevo más tarde o revisa la red y la configuración del proveedor.",
  "usageStatusBar.context": "Contexto",
  "usageStatusBar.count.requests": "{count} pet.",
  "usageStatusBar.count.turns": "{count} turnos",
  "usageStatusBar.detail.balance": "Saldo",
  "usageStatusBar.detail.cacheHit": "Aciertos de caché",
  "usageStatusBar.detail.cacheHitInline": " ({pct} en caché)",
  "usageStatusBar.detail.calls": "Llamadas",
  "usageStatusBar.detail.contextNote":
    "Considera compactar cuando te acerques al umbral.",
  "usageStatusBar.detail.contextTitle": "Ventana de contexto",
  "usageStatusBar.detail.count": "Cantidad",
  "usageStatusBar.detail.errors": "Errores",
  "usageStatusBar.detail.firstTokenLatency": "Primer token",
  "usageStatusBar.detail.input": "Entrada",
  "usageStatusBar.detail.max": "Límite",
  "usageStatusBar.detail.model": "Por modelo",
  "usageStatusBar.detail.output": "Salida",
  "usageStatusBar.detail.outputSpeed": "Velocidad de salida",
  "usageStatusBar.detail.perRequestDuration": "Por solicitud",
  "usageStatusBar.detail.rangeEmpty": "— — —",
  "usageStatusBar.detail.remaining": "Restante",
  "usageStatusBar.detail.requests": "Solicitudes",
  "usageStatusBar.detail.running": "En ejecución",
  "usageStatusBar.detail.runningStatus": "Estado de ejecución",
  "usageStatusBar.detail.sessionNote":
    "Uso acumulado de todas las solicitudes de esta conversación.",
  "usageStatusBar.detail.sessionRange": "Rango de tiempo: {range}",
  "usageStatusBar.detail.sessionScale": "Escala",
  "usageStatusBar.detail.sessionTitle":
    "Total de la sesión · todas las solicitudes",
  "usageStatusBar.detail.sessionTotal": "Total",
  "usageStatusBar.detail.speedAverage": "Media",
  "usageStatusBar.detail.speedCurrent": "Lectura actual",
  "usageStatusBar.detail.speedNote":
    "Los turnos completados usan el tiempo real de generación; en transmisión se estima a partir de los deltas de caracteres.",
  "usageStatusBar.detail.speedRecent": "Último tramo",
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
  "usageStatusBar.detail.speedScale.title": "Escala de velocidad: ",
  "usageStatusBar.detail.speedScope": "Alcance",
  "usageStatusBar.detail.speedScopeText":
    "Todas las solicitudes completadas de esta sesión: Σ salida (incl. razonamiento) ÷ Σ tiempo de generación; las esperas de herramientas y los subagentes no cuentan",
  "usageStatusBar.detail.speedSource": "Origen de la estimación",
  "usageStatusBar.detail.speedSourceCompleted": "Completado",
  "usageStatusBar.detail.speedSourceStream": "Estimación en transmisión",
  "usageStatusBar.detail.speedTier": "Nivel",
  "usageStatusBar.detail.speedTitle":
    "Velocidad de generación · media de la sesión",
  "usageStatusBar.detail.status": "Estado",
  "usageStatusBar.detail.subagentNoneRunning": "No hay subagentes en ejecución",
  "usageStatusBar.detail.subagentNote": "Basado en las filas visibles ahora.",
  "usageStatusBar.detail.subagentPanelTitle": "Subagentes · sesión actual",
  "usageStatusBar.detail.subagentRunningCount": "{count} en ejecución",
  "usageStatusBar.detail.subagentSeparateNote":
    "Se contabilizan aparte; no se incluyen en los totales de la sesión.",
  "usageStatusBar.detail.toCompactThreshold": "Hasta compactar",
  "usageStatusBar.detail.todayInput": "Entrada",
  "usageStatusBar.detail.todayOutput": "Salida",
  "usageStatusBar.detail.todayRequests": "Solicitudes",
  "usageStatusBar.detail.todayTitle": "Hoy · todas las sesiones",
  "usageStatusBar.detail.toolCallCount": "{calls} llamadas",
  "usageStatusBar.detail.toolErrorsSuffix": " · {errors} errores",
  "usageStatusBar.detail.toolTitle":
    "Llamadas a herramientas · {calls} en total",
  "usageStatusBar.detail.toolsEmpty":
    "No hay llamadas a herramientas registradas",
  "usageStatusBar.detail.toolsNote": "Basado en las filas visibles ahora.",
  "usageStatusBar.detail.totalDuration": "Duración del turno",
  "usageStatusBar.detail.turnNote":
    "Velocidad = Σ salida efectiva ÷ Σ tiempo efectivo de generación por tramo; las esperas de herramientas entre tramos no cuentan.",
  "usageStatusBar.detail.turnTitle": "Turno · {requests} solicitudes",
  "usageStatusBar.detail.turns": "Turnos",
  "usageStatusBar.detail.unratedNote":
    "{tokens} tokens excluidos de la medición",
  "usageStatusBar.detail.used": "Usado",
  "usageStatusBar.quota": "Cuota",
  "usageStatusBar.quotaReason.auth_failed":
    "Credenciales no válidas o caducadas",
  "usageStatusBar.quotaReason.network":
    "Error de red: no se pudo consultar la cuota",
  "usageStatusBar.quotaReason.no_plan": "Sin plan suscrito",
  "usageStatusBar.quotaReason.parse_error":
    "No se pudieron analizar los datos de cuota",
  "usageStatusBar.quotaReason.unsupported":
    "La consulta de cuota no es compatible",
  "usageStatusBar.quotaScale.balanceDanger": "Saldo ≤{value} ",
  "usageStatusBar.quotaScale.balanceWarn": " ≤{value} ",
  "usageStatusBar.quotaScale.blue": "azul",
  "usageStatusBar.quotaScale.green": "verde",
  "usageStatusBar.quotaScale.otherwise": "  resto ",
  "usageStatusBar.quotaScale.planDanger": "≥{value} usado ",
  "usageStatusBar.quotaScale.planWarn": " ≥{value} ",
  "usageStatusBar.quotaScale.prefix": "Escala: ",
  "usageStatusBar.quotaScale.red": "rojo",
  "usageStatusBar.quotaStale": "Los datos pueden estar desactualizados",
  "usageStatusBar.session": "Sesión",
  "usageStatusBar.speed": "Velocidad",
  "usageStatusBar.speedTier.0": "Muy lento",
  "usageStatusBar.speedTier.1": "Discreto",
  "usageStatusBar.speedTier.2": "Fluido",
  "usageStatusBar.speedTier.3": "Rápido",
  "usageStatusBar.speedTier.4": "Muy rápido",
  "usageStatusBar.speedTier.5": "Veloz",
  "usageStatusBar.speedTier.6": "Súper rápido",
  "usageStatusBar.speedTier.7": "Máxima velocidad",
  "usageStatusBar.speedTier.8": "Extremo",
  "usageStatusBar.speedTier.9": "Ultra",
  "usageStatusBar.subagent": "Subagentes",
  "usageStatusBar.subagentRunning": "{running} en ejecución",
  "usageStatusBar.today": "Hoy",
  "usageStatusBar.tool": "Herramientas",
  "usageStatusBar.turn": "Turno",
  "v4Pane.closePane": "Cerrar panel",
  "v4Pane.closePaneTitle": "Cerrar panel (la sesión sigue en ejecución)",
  "v4Pane.deleteSession": "Eliminar sesión",
  "v4Pane.remote": "Remoto",
  "v4Pane.renamePlaceholder": "Cambiar nombre de la sesión…",
  "v4Pane.renameSession": "Cambiar nombre de la sesión",
  "v4Pane.splitDown": "Dividir abajo",
  "v4Pane.splitDownTitle": "Dividir un panel nuevo abajo (nueva sesión)",
  "v4Pane.splitRight": "Dividir a la derecha",
  "v4Pane.splitRightTitle":
    "Dividir un panel nuevo a la derecha (nueva sesión)",
  "webRemoteControl.authRequired.description":
    "Inicia sesión para controlar este ordenador desde tu teléfono. Usa la misma cuenta en ambos dispositivos.",
  "webRemoteControl.authRequired.login": "Iniciar sesión",
  "webRemoteControl.authRequired.title": "Inicio de sesión requerido",
  "webRemoteControl.botChannel.configure": "Configurar en canales de bot",
  "webRemoteControl.botChannel.description":
    "Conecta un bot de chat para un acceso móvil más prolongado.",
  "webRemoteControl.botChannel.feishu.description":
    "Abre este espacio de trabajo desde Feishu.",
  "webRemoteControl.botChannel.feishu.title": "Feishu",
  "webRemoteControl.botChannel.lark.description":
    "Abre este espacio de trabajo desde Lark.",
  "webRemoteControl.botChannel.lark.title": "Lark",
  "webRemoteControl.botChannel.manageBots": "Gestionar bots",
  "webRemoteControl.botChannel.telegram.description":
    "Abre este espacio de trabajo desde Telegram.",
  "webRemoteControl.botChannel.telegram.title": "Telegram",
  "webRemoteControl.botChannel.title": "Usar un canal de bot",
  "webRemoteControl.botChannel.weixin.description":
    "Abre este espacio de trabajo desde un chat de Weixin.",
  "webRemoteControl.botChannel.weixin.title": "Weixin",
  "webRemoteControl.collapseNavigation":
    "Contraer tareas y espacios de trabajo",
  "webRemoteControl.copyLink": "Copiar enlace",
  "webRemoteControl.copyLink.copied": "Enlace de control remoto copiado",
  "webRemoteControl.copyLink.description":
    "¿No puedes escanear? Abre el enlace en tu teléfono.",
  "webRemoteControl.copyLinkFailed":
    "No se pudo copiar el enlace de control remoto: {error}",
  "webRemoteControl.description":
    "Escanea el código QR o abre el enlace en tu teléfono para controlar este espacio de trabajo.",
  "webRemoteControl.expandNavigation": "Expandir tareas y espacios de trabajo",
  "webRemoteControl.failure.connectionRecoveryTimeout":
    "La conexión móvil no se recuperó a tiempo, por lo que el control remoto web no puede seguir sincronizando por ahora.",
  "webRemoteControl.failure.desktopBootstrapTimeout":
    "La ventana del escritorio no respondió a tiempo. Asegúrate de que sigue en ejecución y recarga.",
  "webRemoteControl.failure.desktopDisconnected":
    "El escritorio se desconectó, por lo que esta sesión de control remoto web no puede continuar.",
  "webRemoteControl.failure.invalidMobileConnection":
    "La conexión móvil actual ya no es válida. Recarga la página y vuelve a conectar.",
  "webRemoteControl.failure.kicked":
    "El relay expulsó este emparejamiento. Cierra la otra página y genera un nuevo código QR desde el escritorio.",
  "webRemoteControl.failure.relayUnavailable":
    "La conexión con el relay externo no está disponible. Asegúrate de que el escritorio está en línea y vuelve a intentarlo.",
  "webRemoteControl.failure.sessionConflict":
    "Este enlace ya está en uso en otra página. Cierra la otra página y vuelve a escanear.",
  "webRemoteControl.failure.sessionExpired":
    "Esta sesión de control remoto web ya ha finalizado. Genera un nuevo enlace desde el escritorio para continuar.",
  "webRemoteControl.failure.sessionNotFound":
    "Este enlace de control remoto web ya no es válido. Vuelve a iniciarlo desde el escritorio.",
  "webRemoteControl.failure.unexpectedError":
    "No se pudo iniciar el control remoto móvil. Vuelve a intentarlo desde el escritorio.",
  "webRemoteControl.failure.unsupportedAction":
    "El modo de control remoto web solo puede abrir espacios de trabajo que ya estén abiertos en la ventana actual del escritorio.",
  "webRemoteControl.failure.workspaceClosed":
    "Se ha cerrado la ventana compartida del escritorio. Vuelve al escritorio e inicia de nuevo el control remoto web.",
  "webRemoteControl.generating": "Preparando el código QR...",
  "webRemoteControl.linkLabel": "Enlace de control remoto",
  "webRemoteControl.linkPending":
    "El enlace de control remoto aparecerá aquí cuando esté listo.",
  "webRemoteControl.mobileHome.collapseAll":
    "Contraer todos los espacios de trabajo",
  "webRemoteControl.mobileHome.connected":
    "Conectado a esta ventana de escritorio",
  "webRemoteControl.mobileHome.disconnected": "Desconectado",
  "webRemoteControl.mobileHome.notice":
    "Esta conexión puede ver los proyectos, las tareas y las sesiones abiertos ahora mismo en este dispositivo. Si el código QR caduca, vuelve al escritorio y conéctate de nuevo.",
  "webRemoteControl.mobileHome.organize": "Organizar tareas",
  "webRemoteControl.mobileHome.organizeByTimeline": "Cronología",
  "webRemoteControl.mobileHome.organizeByWorkspace": "Por espacio de trabajo",
  "webRemoteControl.mobileHome.reconnect": "Reconectar",
  "webRemoteControl.mobileHome.reconnecting": "Reconectando",
  "webRemoteControl.mobileHome.refresh":
    "Actualizar espacios de trabajo y tareas",
  "webRemoteControl.mobileHome.sectionTitle":
    "Espacios de trabajo y tareas en este dispositivo",
  "webRemoteControl.mobileHome.sortBy": "Ordenar por",
  "webRemoteControl.mobileHome.sortByCreated": "Fecha de creación",
  "webRemoteControl.mobileHome.sortByUpdated": "Fecha de actualización",
  "webRemoteControl.mobileHome.summary":
    "{workspaceCount} espacios de trabajo · {taskCount} tareas",
  "webRemoteControl.mobileHome.taskCount": "{count} tareas",
  "webRemoteControl.mobileHome.title": "Control remoto de Quin Work",
  "webRemoteControl.mobileHome.updatedAt": "Actualizado {time}",
  "webRemoteControl.mobileHome.workspaceEmpty":
    "No hay tareas en este espacio de trabajo",
  "webRemoteControl.mobileHome.workspaceKind.conversation": "Conversación",
  "webRemoteControl.mobileHome.workspaceKind.local": "Local",
  "webRemoteControl.mobileHome.workspaceKind.remote": "Remoto",
  "webRemoteControl.mobileQr.description":
    "Usa la cámara de tu teléfono para abrir este espacio de trabajo de forma remota.",
  "webRemoteControl.mobileQr.title": "Escanear desde el teléfono",
  "webRemoteControl.mobileShell.backHome": "Volver al inicio de tareas",
  "webRemoteControl.mobileShell.chatTitle": "Chat de la tarea",
  "webRemoteControl.mobileShell.reconnecting":
    "Reconectando automáticamente...",
  "webRemoteControl.noSwitchableWorkspaces":
    "No hay espacios de trabajo disponibles para cambiar",
  "webRemoteControl.noTasks":
    "No hay tareas disponibles en la ventana de escritorio actual",
  "webRemoteControl.openTask": "Abrir la tarea {title}",
  "webRemoteControl.pullMobileLogs": "Obtener registros del móvil",
  "webRemoteControl.qr.cancel": "Cancelar",
  "webRemoteControl.qr.closedToast": "El control remoto web está desactivado",
  "webRemoteControl.qr.confirmRefresh.description":
    "Tras actualizar, el enlace de control remoto copiado o escaneado antes dejará de ser válido. Los teléfonos conectados tendrán que escanear otra vez.",
  "webRemoteControl.qr.confirmRefresh.title": "¿Actualizar el código QR?",
  "webRemoteControl.qr.connected": "Teléfono conectado",
  "webRemoteControl.qr.connectedHint":
    "Tu teléfono ya puede controlar este espacio de trabajo.",
  "webRemoteControl.qr.copied": "Copiado",
  "webRemoteControl.qr.copiedToast": "Enlace de control remoto copiado",
  "webRemoteControl.qr.copy": "Copiar enlace",
  "webRemoteControl.qr.description":
    "Escanea con la cámara del teléfono para abrir este espacio de trabajo en el móvil.",
  "webRemoteControl.qr.error":
    "No se pudo iniciar el servicio de emparejamiento. Inténtalo de nuevo.",
  "webRemoteControl.qr.fallback":
    "¿No puedes escanear? Abre el enlace en el teléfono.",
  "webRemoteControl.qr.hint": "Escanea con el teléfono o abre el enlace en él.",
  "webRemoteControl.qr.loopbackOnly":
    "Esta máquina no tiene red local disponible, así que el enlace solo funciona en local. Reconéctate tras unirte a una red.",
  "webRemoteControl.qr.refresh": "Actualizar código QR",
  "webRemoteControl.qr.start": "Iniciar emparejamiento",
  "webRemoteControl.qr.status.idle": "El emparejamiento no ha comenzado",
  "webRemoteControl.qr.status.ready": "Listo",
  "webRemoteControl.qr.status.starting":
    "Iniciando el servicio de emparejamiento…",
  "webRemoteControl.qr.stop": "Detener",
  "webRemoteControl.qr.title": "Escanea para conectar",
  "webRemoteControl.qr.waiting": "Esperando al teléfono",
  "webRemoteControl.qrAlt": "Código QR del control remoto web",
  "webRemoteControl.refreshQr": "Actualizar QR",
  "webRemoteControl.refreshQr.confirmDescription":
    "Al actualizar, dejarán de funcionar los enlaces de control remoto copiados o escaneados anteriormente. Los teléfonos conectados tendrán que escanear el nuevo código QR.",
  "webRemoteControl.refreshQr.confirmTitle": "¿Actualizar el código QR?",
  "webRemoteControl.refreshQr.failed":
    "No se pudo actualizar el QR de control remoto: {error}",
  "webRemoteControl.refreshQr.success": "QR de control remoto actualizado",
  "webRemoteControl.singlePageNote":
    "Este emparejamiento de relay admite una sola página de teléfono a la vez. Si ya está abierta en otro lugar, cierra primero la página anterior.",
  "webRemoteControl.startFailed":
    "No se pudo iniciar el control remoto web: {error}",
  "webRemoteControl.status.active": "Teléfono conectado",
  "webRemoteControl.status.connecting": "Conectando el teléfono",
  "webRemoteControl.status.error": "Error de conexión",
  "webRemoteControl.status.idle": "Inactivo",
  "webRemoteControl.status.running": "Esperando al teléfono",
  "webRemoteControl.status.starting": "Iniciando",
  "webRemoteControl.statusDetail.active":
    "Tu teléfono puede controlar este espacio de trabajo.",
  "webRemoteControl.statusDetail.connecting":
    "El teléfono se está conectando...",
  "webRemoteControl.statusDetail.error":
    "No se pudo iniciar el control remoto móvil.",
  "webRemoteControl.statusDetail.idle": "Listo para conectar.",
  "webRemoteControl.statusDetail.running":
    "Escanea el código QR o abre el enlace en tu teléfono.",
  "webRemoteControl.statusDetail.starting": "Iniciando el control remoto...",
  "webRemoteControl.statusLabel": "Estado de la sesión",
  "webRemoteControl.statusTag.phone": "Teléfono",
  "webRemoteControl.statusTag.ready": "Listo",
  "webRemoteControl.stop": "Detener",
  "webRemoteControl.stopFailed":
    "No se pudo detener el control remoto web: {error}",
  "webRemoteControl.stopSuccess": "Control remoto web detenido",
  "webRemoteControl.switchWorkspace": "Cambiar de espacio de trabajo",
  "webRemoteControl.taskStatus.completed": "Completada",
  "webRemoteControl.taskStatus.error": "Error",
  "webRemoteControl.taskStatus.idle": "Inactiva",
  "webRemoteControl.taskStatus.running": "En ejecución",
  "webRemoteControl.themeMenu.trigger": "Elegir tema",
  "webRemoteControl.title": "Control remoto móvil",
  "webRemoteControl.trigger": "Control remoto móvil",
  "webRemoteControl.triggerStatus.connected": "Teléfono conectado",
  "webRemoteControl.triggerStatus.connecting": "Conectando el teléfono",
  "webRemoteControl.triggerStatus.error": "Error del control remoto",
  "webRemoteControl.triggerStatus.idle": "El control remoto está desactivado",
  "webRemoteControl.triggerStatus.starting":
    "El control remoto se está iniciando",
  "webRemoteControl.triggerStatus.waiting": "Esperando al teléfono",
  "welcome.loggingIn": "Iniciando sesión...",
  "welcome.login": "Iniciar sesión",
  "welcome.loginFailed": "Error al iniciar sesión",
  "welcome.password": "Contraseña",
  "welcome.title": "Te damos la bienvenida a Quin",
  "welcome.username": "Nombre de usuario",
  "whiteboard.addToChat": "Añadir al chat",
  "whiteboard.canvasLabel": "Lienzo de la pizarra",
  "whiteboard.clear": "Borrar todo",
  "whiteboard.color": "Color",
  "whiteboard.defaultName": "Pizarra",
  "whiteboard.exportFailed": "No se pudo exportar la pizarra: {message}",
  "whiteboard.exportMissing": "Esta pizarra ya no está disponible.",
  "whiteboard.missing": "Esta pizarra ya no está disponible.",
  "whiteboard.nameLabel": "Nombre de la pizarra",
  "whiteboard.redo": "Rehacer",
  "whiteboard.strokeWidth": "Grosor del trazo",
  "whiteboard.title": "Pizarra",
  "whiteboard.tool.eraser": "Borrador",
  "whiteboard.tool.pen": "Lápiz",
  "whiteboard.undo": "Deshacer",
  "workflowDirectory.empty":
    "Aún no se ha ejecutado ningún flujo de trabajo en esta conversación",
  "workflowDirectory.ended": "Finalizados",
  "workflowDirectory.endedEmpty":
    "Aún no ha finalizado ningún flujo de trabajo",
  "workflowDirectory.running": "En ejecución",
  "workflowDirectory.runningEmpty": "No hay flujos de trabajo en ejecución",
  "workflowDirectory.title": "Ejecuciones de flujos de trabajo",
  "workflowDirectory.truncated":
    "Solo se muestran las {count} ejecuciones más recientes",
  "workflowDirectory.unavailable":
    "No se pueden listar las ejecuciones de flujos de trabajo de esta conversación",
  "workflows.hub.artifacts.latest": "Artefactos recientes",
  "workflows.hub.card.argsMore": "+{count}",
  "workflows.hub.card.copyPath": "Copiar ruta",
  "workflows.hub.card.delete": "Eliminar flujo de trabajo",
  "workflows.hub.card.menu": "Más acciones",
  "workflows.hub.card.moveToProject": "Mover a proyecto…",
  "workflows.hub.card.open": "Ver detalles",
  "workflows.hub.card.promoteToGlobal": "Convertir en global",
  "workflows.hub.card.revise": "Revisar en el chat",
  "workflows.hub.card.run": "Ejecutar",
  "workflows.hub.copied": "Ruta copiada",
  "workflows.hub.createViaChat": "Crear en el chat",
  "workflows.hub.delete.confirm": "Eliminar",
  "workflows.hub.delete.description":
    "Se eliminará {path} del proyecto. Los registros de ejecución existentes se conservarán.",
  "workflows.hub.delete.title": "¿Eliminar el flujo de trabajo «{name}»?",
  "workflows.hub.deleteFailed": "Error al eliminar: {reason}",
  "workflows.hub.deleted": "Flujo de trabajo «{name}» eliminado",
  "workflows.hub.description":
    "Flujos de trabajo guardados en tus proyectos abiertos. Completa los argumentos y vuelve a ejecutarlos.",
  "workflows.hub.detail.args": "Argumentos",
  "workflows.hub.detail.args.add": "Añadir argumento",
  "workflows.hub.detail.args.default": "Valor predeterminado",
  "workflows.hub.detail.args.description": "Descripción",
  "workflows.hub.detail.args.error.duplicate_name":
    "Nombre de argumento duplicado",
  "workflows.hub.detail.args.error.empty_name":
    "El argumento necesita un nombre",
  "workflows.hub.detail.args.error.invalid_default":
    "El valor predeterminado no coincide con el tipo",
  "workflows.hub.detail.args.name": "Nombre",
  "workflows.hub.detail.args.remove": "Quitar argumento",
  "workflows.hub.detail.args.required": "Obligatorio",
  "workflows.hub.detail.args.type": "Tipo",
  "workflows.hub.detail.basics": "Información básica",
  "workflows.hub.detail.copyPath": "Copiar ruta",
  "workflows.hub.detail.description": "Descripción",
  "workflows.hub.detail.loadError":
    "No se pudo leer este flujo de trabajo: {reason}",
  "workflows.hub.detail.meta.descriptionRequired":
    "La descripción es obligatoria",
  "workflows.hub.detail.meta.discard": "Descartar cambios",
  "workflows.hub.detail.meta.note":
    "Solo cambian los metadatos al principio del archivo; el cuerpo del script no se modifica.",
  "workflows.hub.detail.meta.save": "Guardar metadatos",
  "workflows.hub.detail.meta.saveFailed": "Error al guardar: {reason}",
  "workflows.hub.detail.meta.saved": "Metadatos guardados",
  "workflows.hub.detail.notFound":
    "Este flujo de trabajo ya no está en el proyecto.",
  "workflows.hub.detail.projectColumn": "Proyecto",
  "workflows.hub.detail.run": "Ejecutar",
  "workflows.hub.detail.script": "Script",
  "workflows.hub.detail.script.copy": "Copiar script",
  "workflows.hub.detail.script.note":
    "El script es de solo lectura. Para cambiarlo, revísalo con Quin en el chat y guarda una nueva versión.",
  "workflows.hub.detail.tab.definition": "Definición",
  "workflows.hub.detail.tab.history": "Historial de ejecuciones",
  "workflows.hub.detail.whenToUse": "Cuándo usarlo",
  "workflows.hub.detail.whenToUse.help":
    "Una pista de enrutamiento para Quin: cuándo este flujo de trabajo es la opción adecuada.",
  "workflows.hub.empty.hint":
    "Diseña un flujo de trabajo con Quin en el chat y, cuando funcione, pídele que lo guarde en un proyecto. Los proyectos que no están abiertos no aparecen aquí.",
  "workflows.hub.empty.title":
    "Aún no hay flujos de trabajo guardados en tus proyectos abiertos",
  "workflows.hub.global.empty":
    "Aún no hay flujos de trabajo globales. Son útiles para flujos que no dependen de ningún proyecto concreto, como una investigación a fondo.",
  "workflows.hub.global.hint": "Visible desde todos los proyectos",
  "workflows.hub.global.noLocalRuntime":
    "No se pudo conectar con el agente local; los flujos de trabajo globales no están disponibles.",
  "workflows.hub.global.title": "Global",
  "workflows.hub.global.unsupported":
    "El agente actual no admite flujos de trabajo globales.",
  "workflows.hub.group.current": "Actual",
  "workflows.hub.history.empty": "Aún no hay ejecuciones.",
  "workflows.hub.history.note":
    "Los registros de ejecución provienen del registro de flujos de trabajo de este proyecto y se conservan tras reiniciar. «Abrir ejecución» vuelve al chat que la inició y abre los detalles de la ejecución.",
  "workflows.hub.history.open": "Abrir ejecución",
  "workflows.hub.history.tokens": "{tokens} tokens",
  "workflows.hub.invalid": "No se pudieron leer {count} archivos",
  "workflows.hub.invalidOne": "No se pudo leer {count} archivo",
  "workflows.hub.lastRun.completed": "Completado",
  "workflows.hub.lastRun.errored": "Con errores",
  "workflows.hub.lastRun.never": "Aún no se ha ejecutado",
  "workflows.hub.lastRun.running": "En ejecución",
  "workflows.hub.lastRun.stopped": "Detenido",
  "workflows.hub.launch.cancel": "Cancelar",
  "workflows.hub.launch.error.compile_failed":
    "No se pudo compilar el script del flujo de trabajo",
  "workflows.hub.launch.error.generic":
    "No se pudo iniciar el flujo de trabajo",
  "workflows.hub.launch.error.invalid_args":
    "Algunos argumentos no son válidos",
  "workflows.hub.launch.error.invalid_json": "No es un JSON válido",
  "workflows.hub.launch.error.invalid_name":
    "Nombre de flujo de trabajo no válido",
  "workflows.hub.launch.error.invalid_number": "Debe ser un número",
  "workflows.hub.launch.error.not_found":
    "No se encontró este flujo de trabajo",
  "workflows.hub.launch.error.required": "Obligatorio",
  "workflows.hub.launch.error.session_busy":
    "La sesión está ocupada; inténtalo de nuevo",
  "workflows.hub.launch.error.start_failed":
    "No se pudo iniciar el flujo de trabajo",
  "workflows.hub.launch.error.unsupported":
    "El agente actual no admite ejecutar flujos de trabajo directamente",
  "workflows.hub.launch.noLocalProject":
    "Abre un proyecto local para ejecutar este flujo de trabajo",
  "workflows.hub.launch.note":
    "Se iniciará de inmediato en una nueva sesión en {project}",
  "workflows.hub.launch.required": "Obligatorio",
  "workflows.hub.launch.scope.global": "Global",
  "workflows.hub.launch.scope.project": "Proyecto",
  "workflows.hub.launch.submit": "Ejecutar",
  "workflows.hub.launch.target": "Ejecutar en",
  "workflows.hub.launch.title": "Ejecutar {name}",
  "workflows.hub.loadError":
    "No se pudieron leer los flujos de trabajo: {error}",
  "workflows.hub.move.failed": "Error al mover: {reason}",
  "workflows.hub.move.targetExists":
    "Ya existe un flujo de trabajo con este nombre en el destino",
  "workflows.hub.move.toast.project": "Movido a {project}",
  "workflows.hub.moveDialog.noLocalProject":
    "Abre un proyecto local para mover este flujo de trabajo",
  "workflows.hub.moveDialog.submit": "Mover",
  "workflows.hub.moveDialog.title": "Mover a proyecto",
  "workflows.hub.noWorkspace":
    "Abre un espacio de trabajo para ver sus flujos de trabajo.",
  "workflows.hub.openSettings": "Configuración de flujos de trabajo",
  "workflows.hub.promote.failed": "Error al convertir en global: {reason}",
  "workflows.hub.reason.invalid_name": "Nombre no válido",
  "workflows.hub.reason.not_found": "Archivo no encontrado",
  "workflows.hub.reason.parse_error":
    "No se pudieron analizar los metadatos al principio del archivo",
  "workflows.hub.reason.read_error": "No se pudo leer el archivo",
  "workflows.hub.refresh": "Actualizar",
  "workflows.hub.sectionTitle": "Flujos de trabajo guardados",
  "workflows.hub.time.duration.minutes": "{minutes} min {seconds} s",
  "workflows.hub.time.duration.seconds": "{seconds} s",
  "workspace.addNewWorkspace": "Añadir espacio de trabajo",
  "workspace.backToWorkspace": "Volver al espacio de trabajo",
  "workspace.context.lastActivity": "Última actividad: {time}",
  "workspace.noActiveForNewTask":
    "Aún no hay ningún espacio de trabajo disponible. Abre uno primero.",
  "workspace.openFolder": "Abrir carpeta",
  "workspace.openPluginsSettings": "Marketplace de plugins",
  "workspace.openScheduledSettings": "Automatizaciones",
  "workspace.openWorkspace": "Abrir espacio de trabajo",
  "workspace.startFromScratch": "Empezar desde cero",
  "workspace.wslUncPrompt.continuePath": "Continuar con la ruta",
  "workspace.wslUncPrompt.description":
    "Seleccionaste una ruta de WSL:\n{path}\n\nTe recomendamos abrirla mediante una conexión de WSL, aunque también puedes continuar con la ruta.",
  "workspace.wslUncPrompt.openWsl": "Abrir conexión de WSL",
  "workspace.wslUncPrompt.title": "¿Abrir mediante una conexión remota de WSL?",
  "workspaceFileTree.addToChat": "Añadir al chat",
  "workspaceFileTree.backToTasks": "Volver a tareas",
  "workspaceFileTree.clearSearch": "Borrar búsqueda de archivos",
  "workspaceFileTree.collapseNavigation": "Contraer la navegación de archivos",
  "workspaceFileTree.empty": "Este directorio está vacío.",
  "workspaceFileTree.gitStatus.ignored": "Ignorado",
  "workspaceFileTree.noResults": "No hay archivos coincidentes.",
  "workspaceFileTree.openFailed": "No se pudo abrir este elemento",
  "workspaceFileTree.openInBrowser": "Abrir en el navegador integrado",
  "workspaceFileTree.openWith": "Abrir con",
  "workspaceFileTree.readFailed": "No se pudo leer el directorio",
  "workspaceFileTree.refresh": "Actualizar árbol de archivos",
  "workspaceFileTree.searchLabel": "Buscar archivos",
  "workspaceFileTree.searchPlaceholder": "Buscar archivos...",
  "workspaceFileTree.showAllFiles": "Mostrar todos los archivos",
  "workspaceFileTree.showChangedFiles": "Mostrar solo archivos modificados",
  "workspaceFileTree.title": "Espacio de trabajo",
  "workspaceHeader.help.community": "Comunidad de usuarios",
  "workspaceHeader.help.copyDeviceMid": "Copiar MID del dispositivo",
  "workspaceHeader.help.deviceMidCopied": "MID del dispositivo copiado",
  "workspaceHeader.help.deviceMidCopyFailed":
    "No se pudo copiar el MID del dispositivo. Comprueba el acceso al portapapeles e inténtalo de nuevo.",
  "workspaceHeader.help.docs": "Documentación del producto",
  "workspaceHeader.help.issueReport": "Informar de un problema",
  "workspaceHeader.help.menu": "Ayuda",
  "workspaceHeader.help.productRequest": "Solicitar una función",
  "workspaceHeader.help.productRequestDraft": "Me gustaría sugerir: ",
  "workspaceHeader.help.reportVulnerability": "Informar de una vulnerabilidad",
  "workspaceSidebar.addProject": "Añadir proyecto",
  "workspaceSidebar.archivedTasks": "Archivadas",
  "workspaceSidebar.closeTaskSearch": "Cerrar la búsqueda de tareas",
  "workspaceSidebar.collapseAllGroups": "Contraer todo",
  "workspaceSidebar.connecting": "Conectando",
  "workspaceSidebar.connectionDetails": "Ver detalles de conexión de {device}",
  "workspaceSidebar.projectDevice": "Dispositivo",
  "workspaceSidebar.projectLine": "Tipo de conexión",
  "workspaceSidebar.projectPath": "Ruta del proyecto",
  "workspaceSidebar.conversationsSection": "Tareas",
  "workspaceSidebar.empty":
    "Aún no hay espacios de trabajo. Abre uno para empezar.",
  "workspaceSidebar.expandAllGroups": "Expandir todo",
  "workspaceSidebar.hideSidebar": "Alternar barra lateral",
  "workspaceSidebar.newConversation": "Nueva tarea",
  "workspaceSidebar.newRemoteConnection": "Nueva conexión remota…",
  "workspaceSidebar.noConversations": "Aún no hay tareas",
  "workspaceSidebar.noProjects": "No hay proyectos abiertos",
  "workspaceSidebar.notConnected": "No conectado",
  "workspaceSidebar.openRemoteProject": "Abrir proyecto remoto",
  "workspaceSidebar.organize": "Vista",
  "workspaceSidebar.organizeByProject": "Proyecto",
  "workspaceSidebar.organizeChronologicalList": "Cronología",
  "workspaceSidebar.organizeGrouped": "Agrupar",
  "workspaceSidebar.projectsSection": "Proyectos",
  "workspaceSidebar.reconnect": "Reconectar",
  "workspaceSidebar.recoveringAutomaticShort": "Recuperando {attempt}/{limit}",
  "workspaceSidebar.remoteProject": "Proyecto remoto",
  "workspaceSidebar.remove": "Quitar",
  "workspaceSidebar.removeRunningWorkspace.confirm": "Quitar y detener",
  "workspaceSidebar.removeRunningWorkspace.description":
    "Este proyecto aún tiene un chat o agente en ejecución. Quitarlo detendrá y liberará el estado de ejecución relacionado, pero el historial de tareas no se eliminará.",
  "workspaceSidebar.removeRunningWorkspace.title":
    "¿Quitar un proyecto en ejecución?",
  "workspaceSidebar.reorderSection": "Mover la sección {section}",
  "workspaceSidebar.resizeSidebar": "Cambiar tamaño de la barra lateral",
  "workspaceSidebar.searchArchivedTasksPlaceholder":
    "Buscar tareas archivadas...",
  "workspaceSidebar.searchTasks": "Buscar tareas",
  "workspaceSidebar.searchTasksPlaceholder": "Buscar tareas...",
  "workspaceSidebar.showFileTree": "Mostrar archivos",
  "workspaceSidebar.showSidebar": "Alternar barra lateral",
  "workspaceSidebar.sortBy": "Ordenar por",
  "workspaceSidebar.sortByCreated": "Fecha de creación",
  "workspaceSidebar.sortByUpdated": "Fecha de actualización",
  "workspaceSidebar.sshConnectionAlias": "Alias",
  "workspaceSidebar.sshConnectionHost": "Host",
  "workspaceSidebar.sshConnectionPath": "Ruta",
  "workspaceSidebar.sshConnectionTitle": "Conexión SSH",
  "workspaceSidebar.taskViewOptions": "Filtrar y ordenar",
  "workspaceSidebar.toggleArchivedTasks": "Archivadas",
  "workspaceSidebar.toggleSidebar": "Mostrar u ocultar barra lateral",
  "workspaceSidebar.unavailableLocalDirectory":
    "El directorio del espacio de trabajo no existe o no es accesible. Por ahora solo puedes ver el historial. Restaura el directorio y reinicia Quin para continuar.",
  "workspaceSidebar.unavailableWorktree":
    "El árbol de trabajo de esta tarea se eliminó. Por ahora solo puedes ver el historial. Las tareas nuevas no se ven afectadas.",
  "workspaceSidebar.viewByWorkspace": "Por proyecto",
  "workspaceSidebar.windowsReservedNameRisk":
    "Proyecto eliminado, pero se detectaron {count} archivos con nombres reservados de Windows que podrían afectar al borrado o renombrado posterior de la carpeta: {path}",
  "workspaceSidebar.workspaces": "Tareas",
  "wsl.defaultDistro": "Distribución predeterminada",
  "wsl.defaultUser": "Usuario predeterminado",
  "wsl.description":
    "Conéctate a la distro predeterminada o elige una distro concreta instalada en este dispositivo.",
  "wsl.detectedCount":
    "Distribuciones detectadas en este dispositivo: {count}.",
  "wsl.distro": "Distribución",
  "wsl.loading": "Detectando distribución de WSL...",
  "wsl.noDistros":
    "No se detectó ninguna distribución de WSL. Si WSL está instalado, aún puedes conectarte a la distribución predeterminada.",
  "wsl.rootWarning":
    "El modo root ejecuta el host remoto, el agente y la terminal como root. Los archivos creados durante la sesión pueden pertenecer a root.",
  "wsl.selectDistro": "Selecciona una distribución",
  "wsl.user": "Usuario de Linux",
  "wsl.userDescription":
    "Déjalo vacío para usar el usuario predeterminado de la distribución. Introduce root u otro usuario de Linux existente para ejecutar los comandos de WSL como ese usuario.",
  "wsl.validation.invalidUser":
    "Los nombres de usuario de Linux no pueden contener caracteres de control, dos puntos, barras ni barras invertidas, y deben tener 64 caracteres como máximo.",
  // 会议助手（P1）：入口、录制控制、字幕与降级提示。
  "meeting.title": "Asistente de reuniones",
  "meeting.template.general": "Reunión general",
  "meeting.template.general.description": "Estilo por defecto, estructurado según el contenido.",
  "meeting.template.decision": "Reunión de decisión",
  "meeting.template.decision.description": "Temas, opciones y decisiones finales.",
  "meeting.template.brainstorm": "Lluvia de ideas",
  "meeting.template.brainstorm.description": "Recopila ideas sin forzar conclusiones.",
  "meeting.template.standup": "Reunión diaria",
  "meeting.template.standup.description": "Ayer, hoy y bloqueos.",
  "meeting.template.kickoff": "Inicio de proyecto",
  "meeting.template.kickoff.description": "Objetivos, alcance, roles e hitos.",
  "meeting.template.requirements-review": "Revisión de requisitos",
  "meeting.template.requirements-review.description": "Contexto, alcance y conclusiones.",
  "meeting.template.tech-review": "Revisión técnica",
  "meeting.template.tech-review.description": "Propuesta, riesgos y comentarios.",
  "meeting.template.retrospective": "Retrospectiva",
  "meeting.template.retrospective.description": "Qué fue bien, mejoras y próximos pasos.",
  "meeting.template.customer-visit": "Visita de cliente / ventas",
  "meeting.template.customer-visit.description": "Necesidades, objeciones y seguimiento.",
  "meeting.template.business-review": "Revisión de negocio",
  "meeting.template.business-review.description": "Métricas clave, problemas y decisiones.",
  "meeting.template.training": "Formación / notas",
  "meeting.template.training.description": "Puntos clave, ejemplos y ejercicios.",
  "meeting.template.podcast": "Entrevista / podcast",
  "meeting.template.podcast.description": "Flujo de la conversación, puntos de vista y citas.",
  "meeting.template.weekly.description": "Agenda, avance, decisiones y tareas.",
  "meeting.template.interview.description": "Desempeño del candidato, preguntas y evaluación.",
  "meeting.template.one-on-one.description": "Feedback personal, objetivos y seguimiento.",
  "meeting.template.free.description": "Estructura natural según el contenido.",
  "meeting.filter.unarchived": "Sin archivar",
  "meeting.filter.archived": "Archivadas",
  "meeting.groups.title": "Grupos",
  "meeting.groups.ungrouped": "Sin grupo",
  "meeting.groups.create": "Nuevo grupo",
  "meeting.groups.namePlaceholder": "Nombre del grupo",
  "meeting.groups.confirm": "Crear grupo",
  "meeting.action.more": "Más acciones",
  "meeting.action.moveToGroup": "Mover a grupo",
  "meeting.action.rename": "Renombrar",
  "meeting.action.archive": "Archivar",
  "meeting.action.unarchive": "Desarchivar",
  "meeting.renamePlaceholder": "Nombre de la reunión",
  "meeting.listening": "Escuchando…",
  "meeting.ask.title": "Preguntar a la IA",
  "meeting.ask.placeholder": "Pregunta sobre esta reunión…",
  "meeting.ask.send": "Preguntar",
  "meeting.ask.empty": "Pregunta a la IA sobre esta reunión; las respuestas solo usan la transcripción.",
  "meeting.ask.failed": "Error al preguntar: {error}",
  "meeting.summary.notFoundHint": "El endpoint del modelo devolvió 404: revisa la URL de API y el nombre del modelo en Configuración › Ajustes de modelos (la URL compatible con OpenAI de DeepSeek es https://api.deepseek.com/v1).",
  "meeting.description": "Subtítulos y resumen en vivo · audio nunca guardado",

  "meeting.filter.label": "Estado de la reunión",
  "meeting.filter.all": "Todas",
  "meeting.filter.active": "En curso",
  "meeting.filter.ended": "Finalizadas",
  "meeting.list.today": "Hoy",
  "meeting.list.yesterday": "Ayer",
  "meeting.engine.checking": "Comprobando el motor de voz…",
  "meeting.engine.ready": "Motor de voz listo",
  "meeting.engine.missing": "Reconocimiento de voz no listo: sin subtítulos",
  "meeting.todos.createTask": "Añadir como tarea",
  "meeting.export": "Exportar",
  "meeting.export.markdown": "Markdown (.md)",
  "meeting.export.docx": "Word (.doc)",
  "meeting.export.pdf": "PDF",
  "meeting.export.srt": "Subtítulos SRT (.srt)",
  "meeting.export.vtt": "Subtítulos WebVTT (.vtt)",
  "meeting.export.saved": "Exportado",
  "meeting.export.failed": "Error al exportar: {error}",
  "meeting.summary.title": "Resumen",
  "meeting.summary.todos": "Tareas",
  "meeting.summary.generate": "Generar resumen",
  "meeting.summary.regenerate": "Regenerar",
  "meeting.summary.empty": "Aún no hay resumen. Tras generarlo, haz clic en una marca de tiempo para volver a la transcripción.",
  "meeting.summary.noModel": "No hay modelo configurado. Configúralo en Configuración › Proveedores de modelos.",
  "meeting.summary.failed": "Error al generar: {error}",
  "meeting.summary.templateLabel": "Plantilla de resumen",
  "meeting.summary.recordingHint": "Puedes generar el resumen al terminar la reunión.",
  "meeting.summary.model": "Modelo: {model}",
  "meeting.template.weekly": "Reunión semanal",
  "meeting.template.interview": "Entrevista",
  "meeting.template.one-on-one": "1:1",
  "meeting.template.free": "Notas libres",
  "meeting.todos.empty": "Aún no hay tareas. Se extraen junto con el resumen.",
  "meeting.todos.owner": "Responsable: {owner}",
  "meeting.todos.due": "Fecha límite: {due}",
  "meeting.todos.seek": "Ir a la transcripción",
  "meeting.detect.prompt": "\"{app}\" está usando el micrófono. ¿Iniciar la grabación de esta reunión?",
  "meeting.detect.start": "Iniciar escucha",  "meeting.start": "Iniciar escucha",
  "meeting.search.placeholder": "Buscar reuniones",
  "meeting.list.empty": "Aún no hay reuniones",
  "meeting.list.segmentCount": "{count} fragmentos",
  "meeting.list.hasSummary": "Resumen disponible",
  "meeting.status.recording": "Grabando",
  "meeting.status.paused": "En pausa",
  "meeting.status.ended": "Finalizada",
  "meeting.pause": "Pausar",
  "meeting.resume": "Reanudar",
  "meeting.end": "Detener y guardar",
  "meeting.delete": "Eliminar reunión",
  "meeting.deleteConfirmShort": "Confirmar",
  "meeting.capture.localActive": "Micrófono: capturando",
  "meeting.capture.localIdle": "Micrófono: sin audio",
  "meeting.capture.remoteActive": "Audio del sistema: capturando",
  "meeting.capture.remoteIdle": "Audio del sistema: sin audio",
  "meeting.capture.engineMissing": "El reconocimiento de voz no está listo; no se generarán subtítulos (activa la transcripción local en Configuración › Voz o marca Reconocimiento de voz (ASR) en Configuración › Modelos)",
  "meeting.capture.systemAudioDegraded": "El audio del sistema no se captura (permisos o límite de la plataforma); solo micrófono",
  "meeting.detail.waitingSegments": "Esperando voz…",
  "meeting.detail.noSegments": "Esta reunión aún no tiene subtítulos.",
  "meeting.empty.title": "Aún no hay reuniones",
  "meeting.empty.description": "Haz clic en Iniciar escucha para capturar el micrófono y el audio del sistema. El audio se procesa localmente y nunca se guarda.",
  "meeting.source.local": "Local",
  "meeting.source.remote": "Remoto",
  "meeting.error.unsupported": "El asistente de reuniones no es compatible con esta versión.",
  "meeting.error.micUnavailable": "No se puede acceder al micrófono. Revisa los permisos del sistema.",
  "meeting.error.startFailed": "No se pudo iniciar la grabación.",
  "meeting.speaker.remoteLabel": "Remoto · {name}",
  "meeting.speaker.rename": "Renombrar",
  "meeting.speaker.namePlaceholder": "Introduce el nombre del hablante",
  "meeting.speaker.mergeInto": "Fusionar en…",
  "meeting.speaker.assignSegment": "Reasignar esta línea",
  "meeting.speaker.assignNone": "Sin identificar (mostrar solo remoto)",
  "meeting.speaker.guessBadge": "Sugerencia de IA: {name}",
  "meeting.speaker.guessReject": "No es esa persona",
  "meeting.speaker.guessTitle": "Nombre sugerido por IA",
  "meeting.speaker.guessRunning": "Adivinando nombre…",
  "meeting.speaker.libraryLinked": "Biblioteca de voz: {name}",
  "meeting.speaker.librarySuggestion": "Parece «{name}» de la biblioteca de voz",
  "meeting.speaker.libraryUse": "Es esa persona",
  "meeting.speaker.libraryDismiss": "Ignorar",
  "meeting.speaker.libraryRegister": "Recordar esta voz",
  "meeting.speaker.libraryRegisterTitle": "Recordar esta voz",
  "meeting.speaker.libraryRegisterConfirm": "Solo guarda en este dispositivo el vector de huella de voz de esta grabación (no guarda audio ni se sincroniza con la nube); así podrás reconocer automáticamente a este hablante más adelante.",
  "meeting.speaker.libraryRegisterName": "Guardar como nombre",
  "meeting.speaker.libraryRemove": "Eliminar huella de voz",
  "meeting.speaker.managerTitle": "Hablantes",
  "meeting.speaker.searchPlaceholder": "Buscar hablantes",
  "meeting.speaker.undo": "Deshacer último paso",
  "meeting.speaker.anonymous": "Anónimo en esta reunión",
  "meeting.speaker.anonymousHint": "Mostrar solo «Hablante N», sin nombres",
  "meeting.speaker.empty": "Aún no se han detectado hablantes remotos",
  "meeting.speaker.librarySection": "Voces recordadas",
  "meeting.speaker.libraryEmpty": "Aún no hay voces recordadas",
  "meeting.segment.edit": "Editar texto",
  "meeting.segment.save": "Guardar",
  "meeting.segment.cancel": "Cancelar",
  "meeting.segment.remove": "Eliminar esta línea",
  "meeting.autoEnd.prompt": "La app de reunión se ha colgado; la grabación terminará automáticamente en {seconds} segundos",
  "meeting.autoEnd.keep": "Seguir grabando",
  "launcher.capture.history": "Historial de capturas de pantalla",
  "launcher.capture.historyEmpty": "Aún no hay historial de capturas de pantalla",
  "launcher.capture.historyDelete": "Eliminar registro",
  "launcher.capture.onboardingTitle": "Herramienta de captura de pantalla",
  "launcher.capture.onboardingBody": "Arrastra para seleccionar una región · elige una herramienta de anotación · Esc retrocede paso a paso; ajusta el guardado y la copia en Configuración › Captura de pantalla.",
  "launcher.capture.historyLoadFailed": "Error al cargar el historial de capturas de pantalla",
  "launcher.capture.scrollRunning": "Captura con desplazamiento… {frames} fotogramas capturados",
  "launcher.capture.scrollStop": "Detener",
  "launcher.capture.scrollResult": "Imagen larga lista",
  "launcher.capture.scrollDiscard": "Descartar",
  "settings.recording.format.mp4": "MP4 (H.264 + AAC)",
  "settings.recording.format.gif": "GIF animado",
  "settings.recording.format.apng": "APNG animado",
  "settings.recording.format.webp": "WebP animado",
  "launcher.suggest.projectTitle": "Cambiar de proyecto",
  "launcher.suggest.slashHint": "Los comandos de barra los interpreta el Agente del espacio de trabajo: escribe el comando completo y pulsa Intro (p. ej., /compact)",
  "launcher.capture.foregroundWindow": "Ventana en primer plano",
  "launcher.capture.fullscreen": "Pantalla completa",
  "pinManager.title": "Gestor de fijados",
  "pinManager.selectAll": "Seleccionar todo",
  "pinManager.selectNone": "Deseleccionar todo",
  "pinManager.copySelected": "Copiar seleccionados",
  "pinManager.saveSelected": "Guardar seleccionados",
  "pinManager.closeSelected": "Cerrar seleccionados",
  "pinManager.closeOne": "Cerrar",
  "pinManager.empty": "No hay fijados abiertos",
  "pinManager.savedCount": "Se guardaron {count} fijado(s)",
  "pinManager.copiedCount": "Se copiaron {count} fijado(s)",
  "launcher.capture.color": "Color",
  "launcher.composer.projectSwitchHint": "Seleccionar proyecto · ▲▼ para cambiar",
  "launcher.composer.attachHint": "Agregar archivo {shortcut}",
  "launcher.composer.dictationHint": "Entrada de voz: mantén {shortcut}",
  "launcher.dragCaptureHint": "Arrastra para capturar",
  "chat.placeholder.voiceHotkeyHint": ", o pulsa {hotkey} para dictar",
  "chat.composer.voice.hintLabel": "Entrada de voz",
  "bots.botTokenDescription.discord": "La integración con bots de Discord está planificada.",
  "bots.botTokenDescription.wecom": "La integración con bots de WeCom está planificada.",
  "bots.feishuRegistration.success": "Registro completado",
  "browser.design.edit.appearance": "Apariencia",
  "browser.design.edit.background": "Fondo",
  "browser.design.edit.borderRadius": "Radio del borde",
  "browser.design.edit.color": "Color",
  "browser.design.edit.content": "Contenido",
  "browser.design.edit.fill": "Relleno",
  "browser.design.edit.fontSize": "Tamaño de fuente",
  "browser.design.edit.fontWeight": "Grosor de fuente",
  "browser.design.edit.kind.button": "Botón",
  "browser.design.edit.kind.container": "Contenedor",
  "browser.design.edit.kind.heading": "Encabezado",
  "browser.design.edit.kind.image": "Imagen",
  "browser.design.edit.kind.link": "Enlace",
  "browser.design.edit.kind.text": "Texto",
  "browser.design.edit.opacity": "Opacidad",
  "browser.design.edit.paddingBottom": "Relleno inferior",
  "browser.design.edit.paddingLeft": "Relleno izquierdo",
  "browser.design.edit.paddingRight": "Relleno derecho",
  "browser.design.edit.paddingTop": "Relleno superior",
  "browser.design.edit.parent": "Seleccionar elemento padre",
  "browser.design.edit.typography": "Tipografía",
  "browser.design.edit.weight.300": "Fina (300)",
  "browser.design.edit.weight.400": "Normal (400)",
  "browser.design.edit.weight.500": "Media (500)",
  "browser.design.edit.weight.600": "Seminegrita (600)",
  "browser.design.edit.weight.700": "Negrita (700)",
  "browser.design.edit.weight.800": "Extranegrita (800)",
  "browser.design.inspector.close": "Cerrar inspector de diseño",
  "browser.design.inspector.empty": "Selecciona un elemento en la página para editar sus estilos.",
  "browser.design.inspector.height": "Alto",
  "browser.design.inspector.layout": "Diseño",
  "browser.design.inspector.selectedCount": "{count} elementos seleccionados",
  "browser.design.inspector.title": "Inspector de diseño",
  "browser.design.inspector.width": "Ancho",
  "browser.design.source.notMatched": "No se encontró la ubicación de origen de este elemento.",
  "browser.design.source.pageUnavailable": "Esta página no se puede editar.",
  "browser.design.source.unreadable": "No se pudo leer el archivo de origen.",
  "browser.design.variables": "Variables de la página",
  "browser.design.variables.empty": "No se encontraron variables de la página.",
  "browser.design.edit.align.left": "Alinear a la izquierda",
  "browser.design.edit.align.center": "Centrar",
  "browser.design.edit.align.right": "Alinear a la derecha",
  "browser.design.edit.customColor": "Color personalizado",
  "browser.design.edit.pageColors": "Colores de la página",
  "browser.design.source.changed": "El archivo de origen cambió en otro lugar. Recarga e inténtalo de nuevo.",
  "browser.design.source.notFound": "No se encontró el archivo de origen.",
  "browser.design.source.undoUnavailable": "No hay cambios que deshacer.",
  "browser.design.source.writeFailed": "No se pudo escribir el cambio en el archivo de origen.",
  "chat.contextOptimization.completedAuto": "Conversación optimizada automáticamente",
  "chat.previewCards.copyLink": "Copiar enlace",
  "chat.previewCards.openFileFailed": "No se pudo abrir este archivo",
  "chat.previewCards.openWith": "Abrir con…",
  "chat.previewCards.previewInSidePane": "Vista previa en el panel lateral",
  "chat.remoteFolder.confirm": "Usar esta carpeta",
  "chat.remoteFolder.restored": "Se restauró {project} en {device}",
  "chat.remoteFolder.unresolved": "No se encontró ningún proyecto que coincida con esta carpeta.",
  "chat.selections.commentAddTitle": "Añadir comentario",
  "chat.selections.commentDelete": "Eliminar comentario",
  "chat.selections.commentDeleted": "Comentario eliminado",
  "chat.selections.commentEditHint": "Enter para guardar · Esc para cancelar",
  "chat.selections.commentEditSave": "Guardar",
  "chat.selections.commentEditTitle": "Editar comentario",
  "chat.selections.commentHint": "Enter para guardar · Mayús+Enter para nueva línea",
  "chat.selections.commentPlaceholder": "Escribe un comentario…",
  "chat.selections.commentSave": "Comentar",
  "chat.selections.commentUndo": "Deshacer",
  "chat.statusPanel.viewAllChanges": "Ver todos los cambios",
  "chat.target.elapsed": "Transcurrido {duration}",
  "chat.toolCall.fallback.error": "Error",
  "chat.toolCall.fallback.noResult": "Sin resultado",
  "chat.toolCall.fallback.waiting": "Esperando el resultado…",
  "chat.toolCall.kind.webFetch": "Obtención web",
  "chat.toolCall.session.accepted": "Aceptado",
  "chat.toolCall.session.attention": "Requiere atención",
  "chat.toolCall.session.cancelled": "Cancelado",
  "chat.toolCall.session.completed": "Completado",
  "chat.toolCall.session.count": "{count} sesiones",
  "chat.toolCall.session.empty": "No se encontraron sesiones.",
  "chat.toolCall.session.failed": "Fallido",
  "chat.toolCall.session.found": "{count} sesiones encontradas",
  "chat.toolCall.session.idle": "Inactivo",
  "chat.toolCall.session.message": "Mensaje",
  "chat.toolCall.session.messages": "Mensajes",
  "chat.toolCall.session.more": "Hay más resultados disponibles.",
  "chat.toolCall.session.noMessages": "No hay mensajes.",
  "chat.toolCall.session.noResult": "Sin resultado",
  "chat.toolCall.session.partial": "No se pudieron buscar algunas fuentes.",
  "chat.toolCall.session.pending": "Pendiente",
  "chat.toolCall.session.queued": "En cola",
  "chat.toolCall.session.rejected": "Rechazado",
  "chat.toolCall.session.result": "Resultado",
  "chat.toolCall.session.running": "En ejecución",
  "chat.toolCall.session.scope": "Ámbito de búsqueda",
  "chat.toolCall.session.sessions": "Sesiones",
  "chat.toolCall.session.stopped": "Detenido",
  "chat.toolCall.session.target": "Destino",
  "chat.toolCall.session.textResult": "Resultado de texto",
  "chat.toolCall.session.timedOut": "Tiempo agotado",
  "chat.toolCall.session.unknown": "Desconocido",
  "chat.toolCall.session.unknownSession": "Sesión desconocida",
  "chat.toolCall.session.waitEnded": "Espera finalizada",
  "chat.toolCall.session.waitingResult": "Esperando el resultado…",
  "chat.toolCall.session.ListSessions": "Listar sesiones",
  "chat.toolCall.session.ReadSession": "Leer sesión",
  "chat.toolCall.session.SendToSession": "Enviar a la sesión",
  "chat.toolCall.session.WaitSessions": "Esperar sesiones",
  "chat.toolCall.session.ListSessions.running": "Listando sesiones",
  "chat.toolCall.session.ReadSession.running": "Leyendo sesión",
  "chat.toolCall.session.SendToSession.running": "Enviando a la sesión",
  "chat.toolCall.session.WaitSessions.running": "Esperando sesiones",
  "chat.toolCall.session.role.user": "Usuario",
  "chat.toolCall.session.role.assistant": "Asistente",
  "chat.toolCall.session.role.system": "Sistema",
  "chat.toolCall.session.role.tool": "Herramienta",
  "common.gotIt": "Entendido",
  "common.hoursAgo": "Hace {count} h",
  "common.justNow": "Ahora mismo",
  "common.minutesAgo": "Hace {count} min",
  "common.saveChanges": "Guardar cambios",
  "common.yesterday": "Ayer",
  "composer.inputPrediction.acceptHint": "Pulsa Tab para aceptar",
  "conversationShare.disclosure.scope.generated": "Contenido generado: archivos, imágenes y artefactos creados durante la tarea",
  "conversationShare.disclosure.scope.tools": "Llamadas a herramientas y sus resultados",
  "directoryBrowser.errorUnavailable": "Este directorio no está disponible.",
  "directoryBrowser.opening": "Abriendo…",
  "git.branchComparison.noCommonHistory.helpBody": "La rama actual no tiene un commit base común con {upstream}, por lo que Git no puede calcular una comparación.",
  "imageEditor.arrow": "Flecha",
  "imageEditor.ellipse": "Elipse",
  "imageEditor.pen": "Lápiz",
  "imageEditor.rectangle": "Rectángulo",
  "imageEditor.select": "Seleccionar",
  "imageEditor.text": "Texto",
  "onboarding.stepDescription.agentsFile": "Revisa y elige qué instrucciones de AGENTS.md migrar.",
  "preview.image.actionFailed": "No se pudo completar esta acción. Inténtalo de nuevo.",
  "preview.image.saveAndChooseApp": "Guardar y elegir una aplicación",
  "preview.image.saveAndOpen": "Guardar y abrir",
  "resourceManager.storage.confirmDescription.config": "Incluyen ajustes, credenciales, memorias y archivos del espacio de trabajo; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.devTraces": "Incluyen capturas de protocolo de desarrollo y diagnósticos retirados; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.exports": "Incluyen paquetes de registros exportados y adjuntos de comentarios; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.logs": "Incluyen registros de la aplicación y del agente, además de informes de errores; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.modelTrajectory": "Incluyen registros completos de solicitudes y respuestas del modelo usados por el visor de trayectorias; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.other": "Incluyen archivos sin clasificar y copias antiguas tras cambiar el directorio de datos; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.runtimes": "Incluyen entornos de ejecución del agente, componentes de Computer Use y plugins integrados; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.sessionStore": "Incluyen el índice de tareas, instantáneas de sesión y puntos de control; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.subagentTranscripts": "Incluyen registros completos de conversaciones de subagentes; eliminarlos no se puede deshacer.",
  "resourceManager.storage.confirmDescription.toolOutputs": "Incluyen resultados archivados de herramientas, salidas de comandos, cachés de imágenes y archivos temporales; eliminarlos no se puede deshacer.",
  "settings.evolution.evidence": "Evidencia",
  "settings.machine.unknownRemote": "Dispositivo desconocido",
  "settings.mcp.failureAdvice.coding_plan_required": "Compra o configura un Coding Plan para esta cuenta y luego actualiza el estado.",
  "settings.mcp.failureAdvice.not_authenticated": "Inicia sesión en Quin Work y luego actualiza el estado.",
  "settings.mcp.failureAdvice.official_origin_untrusted": "Comprueba la URL del servidor MCP. Usa una dirección oficial de confianza o actualiza la configuración del servidor y luego actualiza el estado.",
  "settings.mcpServers.import.mode.copy": "Copiar",
  "settings.mcpServers.import.mode.copy.description": "Copia la definición del servidor MCP en Quin Work. Los cambios posteriores en la configuración del agente externo no se sincronizarán automáticamente.",
  "settings.mcpServers.import.mode.symlink": "Enlace simbólico",
  "settings.mcpServers.import.mode.symlink.description": "Crea un enlace de directorio a la configuración del agente externo. Quin Work sigue los cambios posteriores del origen, pero el servidor MCP depende de que esa ruta siga disponible.",
  "settings.mcpServers.import.modeHelp": "Ayuda del modo de importación",
  "settings.mcpServers.import.modeLabel": "Modo de importación",
  "settings.mcpServers.import.skipReason.targetExists": "El destino ya existe",
  "settings.modelProvider.modelMetadata.invalid.inputFormat": "Se requiere entrada de texto",
  "settings.scope.deviceConnecting": "Conectando a {device}…",
  "settings.scope.deviceOffline": "{device} está desconectado",
  "settings.scope.localDevice": "Este ordenador",
  "sourceServer.restartCompletedToast": "{source} se reinició y volvió a conectar.",
  "sourceServer.restartFailedToast": "No se pudo reiniciar {source}. Revisa el registro en Dispositivos remotos e inténtalo de nuevo.",
  "sourceServer.stopCompletedToast": "{source} se detuvo.",
  "sourceServer.stopFailedToast": "No se pudo detener {source}. Revisa el registro en Dispositivos remotos e inténtalo de nuevo.",
  "sourceServer.reinstallCompletedToast": "{source} se reinstaló y volvió a conectar.",
  "sourceServer.reinstallFailedToast": "No se pudo reinstalar {source}. Revisa el registro en Dispositivos remotos e inténtalo de nuevo.",
  "ssh.validation.hostRequired": "El host es obligatorio",
  "ssh.validation.port": "El puerto debe estar entre 1 y 65535",
  "ssh.validation.usernameRequired": "El nombre de usuario es obligatorio",
  "taskList.managedWorktreeLabel": "Árbol de trabajo gestionado",
  "webRemoteControl.switchDevice": "Cambiar dispositivo",
  "webRemoteControl.unnamedDevice": "Dispositivo sin nombre",
  "workspaceSidebar.manageDevice": "Gestionar dispositivo",
  "workspaceSidebar.openProjectHint": "Abre un proyecto para empezar a trabajar en este dispositivo.",
  "workspaceSidebar.reconnectProjectHint": "Vuelve a conectar para abrir proyectos en este dispositivo.",
  "workspaceSidebar.recoveringAutomaticAttempt": "Reconectando automáticamente ({attempt}/{limit})",
};

export default esES;
