/** pt-BR translations（上游共享键 + Quin 自研键全量译文；待译基线已清空，缺键仍按 en-US 回落） */
const ptBR: Record<string, string> = {
  // 设置页：启动器 / 截图 / OCR / 录屏。
  "settings.launcher.title": "Lançador",
  "settings.launcher.enabled": "Ativar atalho global do lançador",
  "settings.launcher.enabledHint": "Quando desativado, o atalho de invocação deixa de responder; o ditado e a captura dentro da cápsula continuam disponíveis.",
  "settings.launcher.hotkeyUnavailable.accessibility": "Atalho inativo: ative a permissão de Acessibilidade para o Quin Work",
  "settings.launcher.hotkeyUnavailable.other": "Falha ao registrar o atalho; pode estar em uso por outro aplicativo",
  "settings.launcher.hotkeyUnavailable.openSettings": "Abrir Ajustes do Sistema",
  "settings.launcher.hotkeyUnavailable.retry": "Verificar novamente",
  "settings.launcher.hotkeyUnavailable.tapOnly": "Segurar para ditar não está disponível aqui; este atalho só suporta toque para invocar",
  "settings.launcher.shortcut": "Atalho de invocação",
  "settings.launcher.shortcutHint": "Deixe vazio para não registrar um atalho global. Padrão: {default}.",
  "settings.launcher.sound": "Sons de aviso",
  "settings.launcher.soundHint": "Reproduz sons originais ao concluir tarefas, copiar, disparar a captura, ditar e iniciar/parar a gravação.",
  "settings.launcher.captureNote": "Captura por arrastar",
  "settings.launcher.captureNoteHint": "Clique no botão de câmera ou arraste dentro do lançador para capturar e anexar.",
  "settings.launcher.captureNoteValue": "Integrado",
  "settings.screenshot.title": "Captura de tela",
  "settings.screenshot.enabled": "Ativar ferramenta de captura de tela independente",
  "settings.screenshot.enabledHint": "Quando desativado, o atalho independente de captura de tela é liberado; a captura por arrastar no lançador não é afetada.",
  "settings.screenshot.shortcut": "Atalho de captura de tela",
  "settings.screenshot.shortcutHint": "Deixe vazio para não registrar o atalho global de captura de tela; padrão F1.",
  "settings.screenshot.delay": "Atraso da captura (segundos)",
  "settings.screenshot.delayHint": "Contagem regressiva antes de congelar a tela para a captura independente; 0 captura imediatamente.",
  "settings.screenshot.saveDir": "Pasta de salvamento",
  "settings.screenshot.saveDirHint": "Se vazio, salva na pasta Imagens do sistema.",
  "settings.screenshot.saveDirPlaceholder": "Pasta Imagens do sistema",
  "settings.screenshot.template": "Modelo de nome de arquivo",
  "settings.screenshot.templateHint": "Suporta os marcadores YYYY, MM, DD, HH, mm, ss.",
  "settings.screenshot.format": "Formato da imagem",
  "settings.screenshot.formatHint": "O codificador WebP ainda não está disponível; atualmente só PNG e JPEG podem ser salvos.",
  "settings.screenshot.formatWebpUnavailable": "WebP (codificador ainda não disponível)",
  "settings.screenshot.format.png": "PNG",
  "settings.screenshot.format.jpeg": "JPEG",
  "settings.screenshot.quality": "Qualidade da imagem",
  "settings.screenshot.qualityValue": "Qualidade {value}",
  "settings.screenshot.afterCopy": "Ação após copiar",
  "settings.screenshot.afterCopyHint": "Comportamento padrão após copiar uma captura de tela independente.",
  "settings.screenshot.afterCopy.exit": "Copiar e sair",
  "settings.screenshot.afterCopy.pin": "Copiar e fixar",
  "settings.screenshot.afterCopy.save": "Copiar e salvar",
  "settings.screenshot.afterCopy.silent": "Copiar e sair silenciosamente",
  "settings.screenshot.afterCopy.launcher": "Copiar e abrir o lançador",
  "settings.screenshot.scrollInterval": "Intervalo da captura com rolagem (ms)",
  "settings.screenshot.scrollIntervalHint": "Intervalo entre a rolagem e a captura, de 20 a 2000 ms.",
  "settings.screenshot.scrollIncludeToolbar": "Incluir a barra de ferramentas na captura com rolagem",
  "settings.screenshot.scrollIncludeToolbarHint": "Por padrão, a barra de ferramentas da captura não entra na imagem longa.",
  "settings.screenshot.historyMaxItems": "Máximo de itens no histórico",
  "settings.screenshot.historyMaxDays": "Máximo de dias no histórico",
  "settings.screenshot.scrollNote": "Captura com rolagem",
  "settings.screenshot.scrollNoteHint": "A captura com rolagem requer injeção de rolagem da plataforma; a versão atual informa claramente que ainda não é suportada.",
  "settings.screenshot.scrollNoteValue": "Ainda não disponível",
  "settings.ocr.title": "OCR",
  "settings.ocr.mode": "Modo de reconhecimento",
  "settings.ocr.modeHint": "Por padrão, reconhecimento local offline; ao mudar para remoto, apenas o PNG da seleção é enviado ao modelo de visão que você configurar.",
  "settings.ocr.mode.local": "Local offline",
  "settings.ocr.mode.remote": "Modelo remoto",
  "settings.ocr.localNote": "Modo local offline",
  "settings.ocr.localNoteHint": "No Windows usa o OCR do sistema e no macOS o Vision; quando o recurso não está disponível, uma mensagem legível é exibida.",
  "settings.ocr.localNoteValue": "Sem conexão",
  "settings.ocr.remoteBaseUrl": "Endereço da interface remota",
  "settings.ocr.remoteBaseUrlHint": "Informe o endereço raiz de uma interface de modelo de visão compatível com OpenAI (por exemplo, /api/v3 ou /v1 do Doubao / DeepSeek).",
  "settings.ocr.remoteModel": "Nome do modelo remoto",
  "settings.ocr.remoteModelHint": "Escolha um modelo multimodal com suporte a entrada de imagem; consulte a documentação oficial de cada fornecedor.",
  "settings.ocr.remoteModelPlaceholder": "ex.: doubao-1-5-vision-pro ou deepseek-vl",
  "settings.ocr.apiKey": "Chave da API",
  "settings.ocr.apiKeyHint": "A chave é armazenada no serviço de credenciais criptografado do sistema, não é gravada no setting.json.",
  "settings.ocr.apiKeySavedHint": "Chave salva; digite novamente para substituí-la.",
  "settings.ocr.apiKeyPlaceholder": "Digite uma nova chave",
  "settings.ocr.saveApiKey": "Salvar chave",
  "settings.ocr.apiKeySaved": "Chave de OCR remoto salva",
  "settings.ocr.language": "Dica de idioma do reconhecimento",
  "settings.ocr.languageHint": "Opcional, por exemplo zh-Hans / en-US; vazio para detecção automática.",
  "settings.ocr.copyResult": "Copiar texto após o OCR",
  "settings.ocr.copyResultHint": "Copia automaticamente o texto reconhecido para a área de transferência.",
  "settings.recording.title": "Gravação de tela",
  "settings.recording.enabled": "Ativar gravação de tela",
  "settings.recording.enabledHint": "Quando desativado, o atalho e os pontos de entrada da gravação de tela são liberados.",
  "settings.recording.shortcut": "Atalho de gravação de tela",
  "settings.recording.shortcutHint": "Deixe vazio para não registrar um atalho global de gravação de tela.",
  "settings.recording.regionMode": "Área de gravação padrão",
  "settings.recording.regionMode.region": "Região",
  "settings.recording.regionMode.display": "Tela atual",
  "settings.recording.regionMode.window": "Janela",
  "settings.recording.systemAudio": "Áudio do sistema",
  "settings.recording.systemAudioHint": "Grava o som reproduzido pelo sistema (loopback nativo no Windows; no macOS 14.2+ exige permissão de gravação de tela).",
  "settings.recording.microphone": "Microfone",
  "settings.recording.microphoneHint": "Grava também o microfone e o mistura ao áudio do sistema.",
  "settings.recording.frameRate": "Taxa de quadros",
  "settings.recording.resolution": "Resolução",
  "settings.recording.resolution.720p": "720p",
  "settings.recording.resolution.1080p": "1080p",
  "settings.recording.resolution.native": "Resolução original",
  "settings.recording.format": "Formato de exportação",
  "settings.recording.formatHint": "WebM e MP4 são gravados diretamente; GIF/APNG/WebP são transcodificados quadro a quadro após a gravação (até 300 quadros, 12 fps).",
  "settings.recording.format.webm": "WebM (VP9/VP8 + Opus)",
  "settings.recording.formatUnavailable": "{format} (codificador ainda não disponível)",
  "settings.recording.quality": "Qualidade",
  "settings.recording.qualityValue": "Qualidade {value}",
  "settings.recording.countdown": "Contagem regressiva da gravação (segundos)",
  "settings.recording.countdownHint": "Faixa de 0–60; 0 inicia a gravação imediatamente.",
  "settings.recording.saveDir": "Pasta de salvamento",
  "settings.recording.saveDirPlaceholder": "Pasta Vídeos do sistema",
  "settings.recording.template": "Modelo de nome de arquivo",
  "settings.recording.showCursor": "Gravar o cursor do mouse",
  "settings.recording.formatNote": "Codificador de exportação",
  "settings.recording.formatNoteHint": "Todos os formatos estão habilitados; o MP4 depende do suporte H.264 do Chromium e mostra um erro legível se indisponível.",
  "settings.recording.formatNoteValue": "WebM / MP4 / GIF / APNG / WebP",
  // 桌面启动器 / 截图 / 录屏（独立窗口）。
  "launcher.placeholder": "Diga ao Quin Work o que você quer fazer…",
  "launcher.dictating": "Ouvindo…",
  "launcher.send": "Enviar",
  "launcher.attach": "Adicionar anexo",
  "launcher.screenshot": "Captura de tela",
  "launcher.dictationStart": "Iniciar ditado",
  "launcher.dictationStop": "Parar ditado",
  "launcher.selectProject": "Selecionar projeto",
  "launcher.projectPickerTitle": "Escolher projeto",
  "launcher.noProject": "Nenhum projeto disponível",
  "launcher.noProjectHint": "Abra primeiro um projeto na janela principal e depois volte ao lançador para enviar uma tarefa.",
  "launcher.removeAttachment": "Remover anexo",
  "launcher.needContent": "Digite o conteúdo ou adicione anexos",
  "launcher.needPromptText": "Adicione uma descrição para a tarefa",
  "launcher.needProject": "Selecione um projeto primeiro",
  "launcher.pickFileFailed": "Falha ao selecionar o arquivo",
  "launcher.toast.submitFailed": "Falha ao enviar. Tente novamente.",
  "launcher.dictation.failed": "Falha no ditado. Tente novamente.",
  "launcher.dictation.micError": "Não é possível acessar o microfone. Verifique as permissões do sistema.",
  "launcher.mini.title": "O Quin começou a trabalhar",
  "launcher.mini.viewTask": "Ver tarefa →",
  "launcher.onboarding.badge": "Primeira vez",
  "launcher.onboarding.title": "Boas-vindas ao lançador do Quin Work",
  "launcher.onboarding.body": "Escolha um projeto e digite uma tarefa; mantenha o atalho pressionado para falar ou arraste para capturar.",
  "launcher.onboarding.tipSubmit": "Depois de digitar a tarefa, pressione Enter para adicioná-la à lista de tarefas",
  "launcher.onboarding.tipDictation": "Mantenha o atalho pressionado por mais de 0,4 s para iniciar o ditado por voz",
  "launcher.onboarding.tipCapture": "Clique no botão de captura ou arraste nesta janela para selecionar a área",
  "launcher.onboarding.shortcutHint": "Pressione {shortcut} a qualquer momento para invocar",
  "launcher.onboarding.start": "Começar",
  "launcher.capture.freezeFailed": "Não foi possível capturar a tela",
  "launcher.capture.countdownHint": "A captura de tela vai começar",
  "launcher.capture.dragHint": "Arraste para selecionar a área da captura · Esc para sair",
  "launcher.capture.magnifierHint": "Shift alterna RGB/HEX · Ctrl+C copia o valor da cor",
  "launcher.capture.colorCopied": "Valor de cor copiado {color}",
  "launcher.capture.tool.select": "Selecionar / mover",
  "launcher.capture.tool.rect": "Retângulo",
  "launcher.capture.tool.ellipse": "Elipse",
  "launcher.capture.tool.arrow": "Seta",
  "launcher.capture.tool.line": "Linha",
  "launcher.capture.tool.pen": "Caneta",
  "launcher.capture.tool.highlight": "Realçar",
  "launcher.capture.tool.mosaic": "Mosaico",
  "launcher.capture.tool.text": "Texto",
  "launcher.capture.tool.number": "Número",
  "launcher.capture.tool.eraser": "Borracha",
  "launcher.capture.strokeWidth": "Espessura da linha {width}",
  "launcher.capture.undo": "Desfazer",
  "launcher.capture.redo": "Refazer",
  "launcher.capture.copy": "Copiar",
  "launcher.capture.saveAs": "Salvar como",
  "launcher.capture.download": "Baixar",
  "launcher.capture.pin": "Fixar",
  "launcher.capture.ocr": "Extrair texto",
  "launcher.capture.scroll": "Captura com rolagem",
  "launcher.capture.scrollUnsupported": "A captura com rolagem ainda não é suportada nesta plataforma",
  "launcher.capture.textPlaceholder": "Digite o texto, Enter para confirmar",
  "launcher.capture.ocrResult": "Resultado do reconhecimento",
  "launcher.capture.ocrLoading": "Reconhecendo texto…",
  "launcher.capture.ocrRetry": "Tentar novamente",
  "launcher.capture.ocrEmpty": "(Nenhum texto reconhecido)",
  "launcher.capture.ocrFailed": "Falha no reconhecimento de texto",
  "launcher.capture.ocrCopied": "Texto reconhecido copiado",
  "launcher.capture.copyFailed": "Falha ao copiar",
  "launcher.capture.copiedToLauncher": "Copiado e adicionado como anexo",
  "launcher.capture.copied": "Copiado para a área de transferência",
  "launcher.capture.pinFailed": "Falha ao fixar",
  "launcher.capture.saved": "Salvo",
  "launcher.capture.saveFailed": "Falha ao salvar",
  "launcher.capture.pinned": "Fixado na tela",
  "launcher.ocr.modeLocal": "Local",
  "launcher.ocr.modeRemote": "Remoto",
  "recording.countdown": "Contagem regressiva",
  "recording.pause": "Pausar",
  "recording.resume": "Continuar",
  "recording.stop": "Parar",
  "recording.cancel": "Cancelar",
  "recording.exporting": "Exportando vídeo…",
  "recording.saved": "Gravação salva",
  "recording.savedTo": "Salvo em {path}",
  "recording.idle": "Pronto para gravar",
  "recording.startFailed": "Não foi possível iniciar a gravação: {error}",
  "recording.micError": "Não é possível acessar o microfone",
  "recording.emptyRecording": "Nenhum quadro foi gravado",
  "recording.saveFailed": "Falha ao salvar a gravação",
  "app.currentTheme": "Atual: {theme}",
  "app.login": "Conectar",
  "app.logout": "Desconectar",
  "app.selectFile": "Selecione um arquivo para começar",
  "app.workspace": "Espaço de trabalho",
  "appError.description":
    "O erro da página foi capturado, então o app não precisa exibir uma tela em branco. Tente novamente primeiro e recarregue o app se o problema persistir.",
  "appError.details": "Ver pilha de componentes",
  "appError.hint":
    "Os detalhes de diagnóstico foram registrados para ajudar na investigação.",
  "appError.reload": "Recarregar app",
  "appError.restart": "Reiniciar app",
  "appError.restartHint":
    "Reiniciar fecha todas as janelas do app. Alterações não salvas podem ser perdidas.",
  "appError.retry": "Tentar novamente",
  "appError.sectionDescription":
    "O erro está isolado nesta seção, então o restante do app continua funcionando. Tente esta seção novamente primeiro e recarregue o app se o problema persistir.",
  "appError.sectionHint":
    "Os detalhes de diagnóstico foram registrados para ajudar na investigação.",
  "appError.sectionRetry": "Tentar esta seção novamente",
  "appError.sectionTitle": "Esta seção encontrou um problema",
  "appError.title": "O app encontrou um problema",
  "appError.unknown": "Erro desconhecido",
  "appHeader.copyClaudeJsonlPath": "Copiar caminho do JSONL",
  "appHeader.copyLogPath": "Copiar caminho do log",
  "appHeader.copyPath": "Copiar caminho",
  "appHeader.copySessionId": "Copiar ID da sessão",
  "appHeader.copyTaskPath": "Copiar caminho da tarefa",
  "appHeader.editorName.explorer": "Explorador de arquivos",
  "appHeader.goToProviderConfig": "Ir para a configuração",
  "appHeader.goToProviderConfigPrefix": "Ir para",
  "appHeader.goToProviderConfigSuffix": "(configuração)",
  "appHeader.openInEditor": "Abrir no {editor}",
  "appHeader.openInFileExplorer": "Abrir no Explorador de Arquivos",
  "appHeader.openInFileManager": "Abrir no gerenciador de arquivos",
  "appHeader.openInFileManagerFailed":
    "Não foi possível abrir no gerenciador de arquivos do sistema",
  "appHeader.openInFinder": "Abrir no Finder",
  "appHeader.openProviderConfigInEditorFailed":
    "Não foi possível abrir a configuração do provedor no {editor}",
  "appHeader.openProviderConfigWithEditorMiddle": "para abrir",
  "appHeader.openProviderConfigWithEditorPrefix": "Usar",
  "appHeader.openProviderConfigWithEditorSuffix": "(arquivo de configuração)",
  "appHeader.reloadSession": "Recarregar sessão",
  "appHeader.reloadSessionFailed": "Não foi possível recarregar a sessão",
  "appHeader.reloadSessionSuccess": "Sessão recarregada",
  "appHeader.selectOpenApp": "Escolher aplicativo",
  "appHeader.workspaceSessionActionLoading":
    "Aplicando alterações da sessão...",
  "archives.allProjects": "Todos os projetos",
  "archives.cannotDelete": "Não pode ser excluído agora",
  "archives.checking": "Verificando…",
  "archives.checkingDescription":
    "Nada é excluído durante esta verificação. Cancele a qualquer momento para interromper as verificações seguintes.",
  "archives.checkingProgress": "Verificando sessões: {completed}/{total}…",
  "archives.clearSearch": "Limpar pesquisa",
  "archives.count": "{count} sessões",
  "archives.delete": "Excluir permanentemente",
  "archives.deleteAll": "Excluir tudo permanentemente",
  "archives.deleteCount": "Excluir permanentemente {count} sessões",
  "archives.deleteDescription":
    "Os registros das sessões serão removidos permanentemente deste dispositivo ou do host remoto. Não será possível restaurá-los no app. Revise o escopo abaixo.",
  "archives.deleteFiltered": "Excluir permanentemente os resultados filtrados",
  "archives.deleteItem":
    "“{title}”: conversa, {children} sessões filhas vinculadas, histórico de entrada e índices, {files} arquivos privados de anexos ou registros de execução",
  "archives.deleteTask": "Excluir “{title}” permanentemente",
  "archives.deleteTitle": "Excluir permanentemente {count} sessões arquivadas?",
  "archives.deletedResult":
    "“{title}” excluída permanentemente; {count} anexos referenciados foram mantidos.",
  "archives.empty": "Nenhuma sessão arquivada",
  "archives.groupActions": "Ações de arquivo para {name}",
  "archives.incomplete":
    "A conclusão da exclusão não foi confirmada. Tente novamente; o conteúdo removido não pode ser restaurado.",
  "archives.keepAttachment":
    "Anexo {name}: referenciado por {referrers}; o arquivo será mantido",
  "archives.keepExternal":
    "Arquivos do espaço de trabalho, Git/worktrees, memória e checkpoints em nível de diretório, exportações, backups e logs do aplicativo não fazem parte desta exclusão.",
  "archives.keepShares":
    "Os links de compartilhamento publicados e as cópias compartilhadas permanecem inalterados e acessíveis.",
  "archives.loadFailed": "Não foi possível carregar as sessões arquivadas",
  "archives.loading": "Carregando sessões arquivadas…",
  "archives.localDevice": "Este dispositivo",
  "archives.nav": "Gerenciar arquivados",
  "archives.noResults": "Nenhuma sessão arquivada correspondente",
  "archives.none": "Nenhum",
  "archives.previousReference": "conversas confirmadas anteriormente",
  "archives.projectLabel": "Projeto",
  "archives.reason.changed":
    "O escopo da exclusão mudou. Revise e confirme novamente.",
  "archives.reason.in-use":
    "Outro processo está usando esta sessão. Feche-a nele e tente novamente.",
  "archives.reason.not-archived":
    "A sessão não está mais arquivada. Nada foi excluído.",
  "archives.reason.not-found":
    "Os dados originais da sessão não foram encontrados. Nada foi excluído.",
  "archives.reason.running":
    "Há trabalho ou entradas na fila pendentes. Interrompa a tarefa e resolva a fila primeiro.",
  "archives.reason.unavailable":
    "Não é possível inspecionar ou excluir com segurança: o host está indisponível, a versão não é compatível ou a leitura falhou. Resolva o problema e tente novamente.",
  "archives.removed": "Removido",
  "archives.removedProject": "Projeto removido",
  "archives.result":
    "Concluídas: {succeeded}; com falha: {failed}; ignoradas: {skipped}",
  "archives.retry": "Tentar novamente",
  "archives.search": "Pesquisar sessões arquivadas",
  "archives.showMore": "Mostrar mais",
  "archives.sort.created": "Data de criação",
  "archives.sort.updated": "Data de atualização",
  "archives.sortLabel": "Ordenar por",
  "archives.title": "Sessões arquivadas",
  "archives.unarchive": "Desarquivar",
  "archives.unarchiveAll": "Desarquivar tudo",
  "archives.unclassified": "Sem categoria",
  "archives.willDelete": "Será excluído",
  "archives.willKeep": "Será mantido",
  "archives.working": "Processando…",
  "artifact.html.frameTitle": "Prévia do artefato HTML (em sandbox)",
  "artifact.html.showPreview": "Prévia",
  "artifact.html.showSource": "Código",
  "audit.class.bot_approval": "Aprovação de bot",
  "audit.class.bot_turn": "Turno de bot",
  "audit.class.credential": "Credencial",
  "audit.class.destructive_tool": "Ferramenta destrutiva",
  "audit.class.login": "Login",
  "audit.class.member_change": "Mudança de membros",
  "audit.class.permission_grant": "Concessão de permissão",
  "audit.class.sandbox_denial": "Negação do sandbox",
  "audit.class.share": "Compartilhamento",
  "audit.empty":
    "Ainda não há eventos de auditoria. Logins, concessões de permissão, execuções de ferramentas destrutivas, compartilhamentos e mudanças de membros aparecerão aqui.",
  "audit.emptyForFilter": "Ainda não há eventos desta classe.",
  "audit.filter.all": "Todas as classes",
  "audit.filter.class": "Classe do evento",
  "audit.outcome.allowed": "Permitido",
  "audit.outcome.cancelled": "Cancelado",
  "audit.outcome.denied": "Negado",
  "audit.outcome.failed": "Falhou",
  "audit.outcome.succeeded": "Concluído",
  "audit.readFailed":
    "Não foi possível ler o log de auditoria. O arquivo pode estar bloqueado ou corrompido — lacunas em uma trilha de auditoria nunca são ignoradas em silêncio, então verifique o arquivo de auditoria.",
  "audit.refresh": "Atualizar",
  "audit.title": "Auditoria",
  "audit.unsupported":
    "Os registros de auditoria não estão disponíveis nesta conexão. O log é mantido apenas nesta máquina ou em uma instância auto-hospedada.",
  "automations.breadcrumbLabel": "Caminho de automação",
  "automations.chatCreated.defaultTitle": "Tarefa agendada",
  "automations.chatCreated.open": "Ir para tarefas agendadas",
  "automations.chatCreated.scheduleFallback": "Criada",
  "automations.create": "Criar",
  "automations.createManually": "Criar tarefa agendada",
  "automations.createViaChat": "Criar no chat",
  "automations.createViaChat.prompt":
    "Todos os dias úteis, às 9h, resuma as alterações de código e os itens pendentes deste projeto.",
  "automations.createdLabel": "Tarefa criada",
  "automations.customRepeat.byDate": "Por data",
  "automations.customRepeat.byWeekday": "Por dia da semana",
  "automations.customRepeat.compactFrequency": "A cada {interval} {unit}",
  "automations.customRepeat.days": "dias",
  "automations.customRepeat.ends": "Termina",
  "automations.customRepeat.endsOption": "Em uma data",
  "automations.customRepeat.every": "A cada {interval}",
  "automations.customRepeat.frequency": "Frequência de repetição",
  "automations.customRepeat.hours": "horas",
  "automations.customRepeat.minutes": "min",
  "automations.customRepeat.monthLabel": "{month}/{year}",
  "automations.customRepeat.neverEnds": "Nunca termina",
  "automations.customRepeat.nextMonth": "Próximo mês",
  "automations.customRepeat.previousMonth": "Mês anterior",
  "automations.customRepeat.rule": "Regra de repetição",
  "automations.customRepeat.title": "Repetição personalizada",
  "automations.customRepeat.unit.day": "dias",
  "automations.customRepeat.unit.hour": "horas",
  "automations.customRepeat.unit.minute": "minutos",
  "automations.customRepeat.unit.month": "meses",
  "automations.customRepeat.unit.week": "semanas",
  "automations.customRepeat.unit.year": "anos",
  "automations.delete": "Excluir",
  "automations.delete.description":
    "Excluir “{title}”? Esta ação não pode ser desfeita.",
  "automations.delete.title": "Excluir tarefa agendada",
  "automations.description":
    "Agende tarefas recorrentes ou coloque na fila trabalhos em segundo plano que são executados em períodos ociosos.",
  "automations.description.populated":
    "Execute tarefas de forma agendada ou sempre que precisar.",
  "automations.edit": "Editar",
  "automations.edit.createButton": "Criar tarefa agendada",
  "automations.edit.createSubtitle":
    "Configure quando esta tarefa é executada, o que ela faz e como funciona.",
  "automations.edit.editSubtitle":
    "Ajuste quando esta tarefa é executada, o que ela faz e como funciona.",
  "automations.edit.newTask": "Nova tarefa",
  "automations.edit.promptPlaceholder":
    "ex.: Revise os commits das últimas 24 horas e resuma possíveis bugs e correções",
  "automations.edit.tab.history": "Histórico",
  "automations.edit.tab.settings": "Configurações",
  "automations.edit.titlePlaceholder": "Automação sem título",
  "automations.empty.createManually": "Criar manualmente",
  "automations.empty.description":
    "Crie uma tarefa para executar um prompt de forma recorrente.",
  "automations.empty.title": "Ainda não há tarefas agendadas.",
  "automations.error.create":
    "Não foi possível criar a tarefa. Tente novamente.",
  "automations.error.createLimit":
    "Você pode manter até {limit} tarefas agendadas, incluindo tarefas pausadas, concluídas e com falha. Exclua uma antes de criar outra.",
  "automations.error.delete":
    "Não foi possível excluir a tarefa. Tente novamente.",
  "automations.error.restart":
    "Não foi possível reiniciar a tarefa. Tente novamente.",
  "automations.error.targetNotFound":
    "Esta tarefa agendada não foi encontrada. Talvez ela tenha sido excluída.",
  "automations.error.toggle":
    "Não foi possível atualizar o status da tarefa. Tente novamente.",
  "automations.error.update":
    "Não foi possível salvar as alterações. Tente novamente.",
  "automations.form.cancel": "Cancelar",
  "automations.form.createTitle": "Nova tarefa agendada",
  "automations.form.dayOfMonth": "Dia {day}",
  "automations.form.editTitle": "Editar tarefa agendada",
  "automations.form.maxRuns.label": "Máximo de execuções",
  "automations.form.maxRuns.placeholder": "ex.: 5",
  "automations.form.model.label": "Modelo",
  "automations.form.model.previewRetry":
    "Falha ao carregar as informações do modelo. Tentar novamente",
  "automations.form.project.localRequired": "Abra um projeto local primeiro",
  "automations.form.prompt.label": "Instruções",
  "automations.form.prompt.placeholder":
    "O que esta tarefa deve fazer a cada execução?",
  "automations.form.recurring.hint":
    "Desative para parar após um número fixo de execuções.",
  "automations.form.recurring.label": "Repetir indefinidamente",
  "automations.form.save": "Salvar",
  "automations.form.saving": "Salvando…",
  "automations.form.schedule.at": "às",
  "automations.form.schedule.label": "Agendamento",
  "automations.form.schedule.minutePrefix": "no minuto",
  "automations.form.schedule.minuteSuffix": "",
  "automations.form.schedule.monthDayValue": "{day}/{month}",
  "automations.form.schedule.preview": "Execução: {summary}",
  "automations.form.schedule.weekdaysLabel": "Escolha os dias da semana",
  "automations.form.schedule.yearDateLabel": "Selecione o mês e o dia",
  "automations.form.status.label": "Status",
  "automations.form.title.label": "Título da tarefa",
  "automations.form.title.placeholder": "ex.: Resumo da reunião diária",
  "automations.form.workspaceUnavailable":
    "Abra um projeto disponível antes de criar uma tarefa agendada.",
  "automations.form.workspaceUnavailableLabel": "Nenhum projeto disponível",
  "automations.frequency.custom": "Personalizado",
  "automations.frequency.daily": "Todos os dias",
  "automations.frequency.hourly": "A cada hora",
  "automations.frequency.monthly": "Todo mês",
  "automations.frequency.weekdays": "Todos os dias úteis",
  "automations.frequency.weekly": "Toda semana",
  "automations.lifecycle.active": "Ativa",
  "automations.lifecycle.completed": "Concluída",
  "automations.lifecycle.failed": "Falha",
  "automations.lifecycle.paused": "Pausada",
  "automations.list.title": "Tarefas agendadas",
  "automations.moreActions": "Mais ações",
  "automations.moreIdeas": "Modelo de tarefa agendada",
  "automations.nextRun": "Próxima execução {when}",
  "automations.noWorkspace":
    "Abra um espaço de trabalho para gerenciar as tarefas agendadas dele.",
  "automations.pageTab.ariaLabel": "Página de automações",
  "automations.pageTab.automation": "Automações",
  "automations.pageTab.workflow": "Fluxos de trabalho",
  "automations.pause": "Pausar",
  "automations.refresh": "Atualizar",
  "automations.refreshing": "Atualizando…",
  "automations.restart": "Reiniciar",
  "automations.resume": "Continuar",
  "automations.retryQueued": "Nova tentativa nº {attempt} na fila",
  "automations.runCount": "Executada {count} vezes",
  "automations.runCountLimited": "Executada {count}/{max} vezes",
  "automations.runNow": "Executar agora",
  "automations.runNowAlreadyRunning": "Já há uma execução em andamento",
  "automations.runNowFailed": "Não foi possível acionar a execução",
  "automations.runNowHostMismatch":
    "Esta tarefa pertence a outro dispositivo e não pode ser executada aqui",
  "automations.runNowQueued": "Acionada — iniciando em breve",
  "automations.runs.awakeHint":
    "As tarefas agendadas só são executadas enquanto o computador está ativo.",
  "automations.runs.col.duration": "Duração",
  "automations.runs.col.status": "Status",
  "automations.runs.col.trigger": "Origem",
  "automations.runs.col.triggered": "Acionada em",
  "automations.runs.delete": "Excluir execução",
  "automations.runs.empty": "Nenhuma execução ainda.",
  "automations.runs.errorUnavailable": "Nenhum detalhe do erro disponível",
  "automations.runs.nextPage": "Próxima",
  "automations.runs.openSession": "Ir para a sessão",
  "automations.runs.openSessionFailed":
    "O projeto de destino não está conectado, então não é possível abrir esta sessão.",
  "automations.runs.prevPage": "Anterior",
  "automations.runs.status.failed": "Falha",
  "automations.runs.status.running": "Em andamento",
  "automations.runs.status.skipped": "Ignorada",
  "automations.runs.status.stopped": "Interrompida",
  "automations.runs.status.succeeded": "Concluída",
  "automations.runs.title": "Histórico de execuções",
  "automations.schedule.custom": "A cada {interval} {unit} às {time}",
  "automations.schedule.customDaily": "A cada {interval} dias às {time}",
  "automations.schedule.customHourly":
    "A cada {interval} horas, no minuto {time}",
  "automations.schedule.customMinutes": "A cada {interval} minutos",
  "automations.schedule.customMonthlyDates":
    "A cada {interval} meses no dia {days} às {time}",
  "automations.schedule.customMonthlyWeekday":
    "A cada {interval} meses, no(a) primeiro(a) {day}, às {time}",
  "automations.schedule.customWeekly":
    "A cada {interval} semanas em {days} às {time}",
  "automations.schedule.customYearly":
    "A cada {interval} ano(s) em {day}/{month} às {time}",
  "automations.schedule.daily": "Diariamente às {time}",
  "automations.schedule.hourly": "A cada hora, no minuto {minute}",
  "automations.schedule.monthly": "Mensalmente no dia {day} às {time}",
  "automations.schedule.once": "Única vez",
  "automations.schedule.weekdays": "Todo dia útil às {time}",
  "automations.schedule.weekly": "Toda semana em {days} às {time}",
  "automations.statusFilter.all": "Todas",
  "automations.statusFilter.completed": "Concluídas",
  "automations.statusFilter.empty": "Nenhuma tarefa corresponde a este filtro",
  "automations.statusFilter.failed": "Com falha",
  "automations.statusFilter.inProgress": "Em andamento",
  "automations.templates.unavailable": "Nenhum modelo disponível",
  "automations.time.ago": "há {amount}",
  "automations.time.days": "{value} d",
  "automations.time.hours": "{value} h",
  "automations.time.in": "em {amount}",
  "automations.time.justNow": "agora mesmo",
  "automations.time.minutes": "{value} min",
  "automations.time.soon": "em breve",
  "automations.trigger.manual": "Manual",
  "automations.trigger.schedule": "Agendada",
  "automations.unsaved.description":
    "Suas alterações nesta tarefa agendada serão perdidas",
  "automations.unsaved.discard": "Descartar",
  "automations.unsaved.save": "Salvar",
  "automations.unsaved.title": "Descartar o rascunho da tarefa agendada?",
  "automations.viewHistory": "Ver histórico",
  "automations.weekday.0": "Dom",
  "automations.weekday.1": "Seg",
  "automations.weekday.2": "Ter",
  "automations.weekday.3": "Qua",
  "automations.weekday.4": "Qui",
  "automations.weekday.5": "Sex",
  "automations.weekday.6": "Sáb",
  "automations.weekday.separator": ", ",
  "automations.workspace.label": "Projeto",
  "bashOutput.empty": "Nenhuma saída ainda",
  "bashOutput.error.query_failed":
    "Não foi possível conectar ao runtime da tarefa",
  "bashOutput.error.read_failed": "Não foi possível ler o arquivo de saída",
  "bashOutput.error.unavailable": "A tarefa ou sessão não está disponível",
  "bashOutput.error.unsupported":
    "Este runtime não oferece suporte à saída em segundo plano",
  "bashOutput.fullFile": "Arquivo de saída completo",
  "bashOutput.open": "Ver saída de {title}",
  "bashOutput.retry": "Tentar novamente",
  "bashOutput.status.running": "Em execução",
  "bots.add": "Adicionar",
  "bots.addBinding": "Adicionar vínculo",
  "bots.addBot": "Novo bot",
  "bots.allowedCommands": "Comandos permitidos",
  "bots.allowedWorkspaces": "Acesso a projetos",
  "bots.allowedWorkspaces.all": "Todos",
  "bots.allowedWorkspaces.allDescription":
    "Este bot pode usar qualquer projeto configurado.",
  "bots.allowedWorkspaces.mode.all": "Todos os projetos",
  "bots.allowedWorkspaces.mode.selected": "Projetos selecionados",
  "bots.allowedWorkspaces.selectedDescription":
    "Este bot pode usar {count} projetos selecionados.",
  "bots.authorizationQr": "QR code de autorização",
  "bots.bind": "Vincular",
  "bots.bindCode": "Código de vinculação",
  "bots.bindCodeCreated": "Código de vinculação criado",
  "bots.bindCodeExpired":
    "O código de vinculação expirou. Gere um novo código.",
  "bots.bindCodeExpires": "O código de vinculação expira em {time}",
  "bots.bindCodeFailed": "Falha ao criar o código de vinculação: {error}",
  "bots.bindCommand": "Comando de vinculação",
  "bots.bindCommandCopied":
    "Comando de vinculação copiado. Abra o chat privado do bot, depois cole e envie.",
  "bots.bindCommandCopyFailed":
    "Falha ao copiar o comando de vinculação: {error}",
  "bots.bindCommandGuide":
    "Copie o comando de vinculação abaixo e envie-o ao bot em um chat privado.",
  "bots.bindCommandStep.copy": "Copie o comando de vinculação",
  "bots.bindCommandStep.openChat": "Abra o chat privado com o bot",
  "bots.bindCommandStep.send":
    "Cole e envie para vincular o espaço de trabalho atual",
  "bots.bindHint": "Envie {command} em um chat privado com o bot.",
  "bots.bindSuccess": "Vinculado com sucesso",
  "bots.binding": "Vinculação",
  "bots.botMeta":
    "{users} usuários vinculados · espaço de trabalho {workspace}",
  "bots.botSummary":
    "{users} usuários · {workspaces} espaços de trabalho · {workspace}",
  "bots.botToken": "Vincular bot",
  "bots.botTokenDescription.feishu":
    "Escaneie para obter as credenciais do app.",
  "bots.botTokenDescription.lark": "Escaneie para obter as credenciais do app.",
  "bots.botTokenDescription.telegram": "Salve o token do BotFather.",
  "bots.botTokenDescription.webhook":
    "Usado para conectar este bot de webhook.",
  "bots.botTokenDescription.weixin": "As credenciais são salvas após escanear.",
  "bots.boundGroups.botOff":
    "O bot está desativado. Ative-o para alterar as opções dos grupos.",
  "bots.boundGroups.count": "{count} tópicos",
  "bots.boundGroups.countOne": "{count} tópico",
  "bots.boundGroups.empty":
    "Nenhum grupo vinculado. Mencione o bot com /enable em um grupo para adicioná-lo aqui.",
  "bots.boundGroups.loadFailed":
    "Não foi possível carregar os grupos. Atualize para tentar novamente.",
  "bots.boundGroups.loading": "Carregando grupos…",
  "bots.boundGroups.refresh": "Atualizar",
  "bots.boundGroups.saveFailed":
    "Não foi possível confirmar a alteração do grupo. Atualize e tente novamente.",
  "bots.boundGroups.title": "Grupos vinculados",
  "bots.boundGroups.toggle": "Ativar grupo: {name}",
  "bots.callbackSecret": "Segredo de callback",
  "bots.callbackSecretPlaceholder": "Segredo de callback",
  "bots.channel.dingding": "DingTalk",
  "bots.channel.discord": "Discord",
  "bots.channel.feishu": "Feishu",
  "bots.channel.lark": "Lark",
  "bots.channel.telegram": "Telegram",
  "bots.channel.webhook": "Webhook",
  "bots.channel.wecom": "WeCom",
  "bots.channel.weixin": "Weixin",
  "bots.connected": "Conectado",
  "bots.copyBindCommand": "Copiar comando de vinculação",
  "bots.credential": "Credencial",
  "bots.credentialPlaceholder": "Vincular bot",
  "bots.delete": "Excluir bot",
  "bots.delete.description": "Remover este bot.",
  "bots.deleteConfirmDescription":
    "Isso remove a configuração, as credenciais e o estado de vinculação do bot. Esta ação não pode ser desfeita.",
  "bots.deleteConfirmTitle": 'Excluir o bot "{name}"?',
  "bots.deleteFailed": "Falha ao excluir o bot: {error}",
  "bots.description": "Conecte chats externos e webhooks aos bots do Quin.",
  "bots.edit.basicSettings": "Configurações básicas",
  "bots.edit.binding": "Usuários vinculados",
  "bots.edit.emptyUsers":
    "Nenhum usuário vinculado ainda. Gere um código de vinculação e envie o comando de vinculação no chat privado do bot.",
  "bots.edit.userWorkspaces": "{count} espaço(s) de trabalho permitido(s)",
  "bots.editDescription":
    "Revise o estado de execução, o contexto padrão, o nível de detalhe das respostas e os usuários vinculados.",
  "bots.empty": "Nenhum bot configurado.",
  "bots.enabled": "Ativado",
  "bots.enabled.description":
    "Ative ou desative este bot e limpe seu estado de execução.",
  "bots.enabledToggle": "Ativar {name}",
  "bots.feishuAppId": "App ID do Feishu",
  "bots.feishuAppIdPlaceholder": "App ID do Feishu",
  "bots.feishuAppSecret": "App Secret do Feishu",
  "bots.feishuAppSecretPlaceholder": "App Secret do Feishu",
  "bots.feishuRegistration.access_denied": "O registro foi negado.",
  "bots.feishuRegistration.error": "Falha no registro.",
  "bots.feishuRegistration.expired": "O QR code expirou. Comece novamente.",
  "bots.feishuRegistrationButton": "Escanear",
  "bots.feishuRegistrationDescription":
    "Escaneie para criar um app e salvar as credenciais.",
  "bots.feishuRegistrationExpired": "O QR code expirou. Comece novamente.",
  "bots.feishuRegistrationFailed":
    "Falha ao iniciar o registro do Feishu: {error}",
  "bots.feishuRegistrationQrAlt": "QR code de registro do app Feishu",
  "bots.feishuRegistrationScanHint":
    "Escaneie com o Feishu/Lark e confirme a criação do app.",
  "bots.feishuRegistrationScanHint.feishu":
    "Escaneie com o Feishu e confirme a criação do app.",
  "bots.feishuRegistrationScanHint.lark":
    "Escaneie com o Lark e confirme a criação do app.",
  "bots.feishuRegistrationStarted": "Registro do Feishu iniciado",
  "bots.feishuRegistrationSuccess": "Credenciais do app Feishu preenchidas",
  "bots.feishuRegistrationTitle": "Escanear para criar app",
  "bots.generateBindCode": "Gerar código de vinculação",
  "bots.group.confirmNotReceived": "Verificado: não recebido",
  "bots.group.confirmReceived": "Verificado: recebido",
  "bots.group.deliveryFailed": "Falha na entrega no Feishu",
  "bots.group.deliveryUnknown": "Entrega no Feishu não confirmada",
  "bots.group.paused": "Sincronização do grupo pausada",
  "bots.group.provider.feishu": "Feishu",
  "bots.group.resend": "Reenviar resultado",
  "bots.group.sharedWorkspace":
    "Os membros compartilham os arquivos do espaço de trabalho.",
  "bots.group.syncing":
    "As respostas são sincronizadas com o grupo do Feishu/Lark",
  "bots.listTitle": "Bots",
  "bots.loadFailed": "Falha ao carregar os bots: {error}",
  "bots.name": "Nome do bot",
  "bots.namePlaceholder": "Nome do bot",
  "bots.newBot.chooseChannel": "Escolher canal",
  "bots.newBot.comingSoon": "Em breve",
  "bots.newBot.description":
    "Escolha onde este bot receberá mensagens. Depois de selecionar um canal, configure as credenciais, a vinculação, os espaços de trabalho permitidos e os padrões.",
  "bots.newBot.fallbackName": "Novo bot",
  "bots.newBot.providerDescription.dingding":
    "A integração com bots do DingTalk está planejada.",
  "bots.newBot.providerDescription.discord":
    "A integração com bots do Discord está planejada.",
  "bots.newBot.providerDescription.feishu":
    "Escaneie para criar um app e vincule por mensagem.",
  "bots.newBot.providerDescription.lark":
    "Escaneie para criar um app e vincule por mensagem.",
  "bots.newBot.providerDescription.telegram":
    "Crie um bot e vincule por mensagem.",
  "bots.newBot.providerDescription.webhook":
    "Receba callbacks do seu próprio sistema e, opcionalmente, envie respostas de volta.",
  "bots.newBot.providerDescription.wecom":
    "A integração com bots do WeCom está planejada.",
  "bots.newBot.providerDescription.weixin":
    "Escaneie para entrar; a primeira mensagem ativa o chat.",
  "bots.newBot.selectProviderHint":
    "Escolha um canal à direita para criar um bot.",
  "bots.newBot.title": "Novo bot",
  "bots.notConnected": "Não conectado",
  "bots.openBotFather": "Abrir BotFather",
  "bots.privateDelivery.retry": "Reenviar resposta",
  "bots.privateDelivery.retryFailed":
    "Falha no envio. Verifique os detalhes do erro antes de tentar novamente.",
  "bots.privateDelivery.retryHint":
    "Reenvia a resposta completa como texto. O conteúdo já recebido pode ser duplicado.",
  "bots.provider": "Canal",
  "bots.providerSettings": "Configurações do canal",
  "bots.providerSettings.discord":
    "O suporte ao Discord ainda não está disponível.",
  "bots.providerSettings.feishu": "Escaneie para obter as credenciais do app.",
  "bots.providerSettings.lark": "Escaneie para obter as credenciais do app.",
  "bots.providerSettings.telegram": "Salve o token do BotFather.",
  "bots.providerSettings.webhook":
    "O webhook usa um segredo de callback para requisições de entrada e uma URL de saída opcional para respostas.",
  "bots.providerSettings.wecom":
    "O suporte ao WeCom ainda não está disponível.",
  "bots.providerSettings.weixin":
    "As credenciais são salvas após escanear; a primeira mensagem no Weixin ativa a conversa.",
  "bots.refresh": "Atualizar bots",
  "bots.removeSecret": "Remover segredo",
  "bots.removeSecretFailed": "Falha ao remover o segredo: {error}",
  "bots.replyGranularity": "Nível de detalhe das respostas do bot",
  "bots.replyGranularity.assistantChanges": "Resposta padrão",
  "bots.replyGranularity.assistantChanges.description":
    "Envia o texto do assistente e as alterações de arquivos, sem o progresso das chamadas de ferramentas.",
  "bots.replyGranularity.assistantToolcallsChanges": "Resposta completa",
  "bots.replyGranularity.assistantToolcallsChanges.description":
    "Envia o texto do assistente, o progresso das chamadas de ferramentas e as alterações de arquivos.",
  "bots.replyGranularity.description": "Nível de detalhe das mensagens.",
  "bots.replyGranularity.streamingCard": "Cartão em streaming",
  "bots.replyGranularity.streamingCard.description":
    "Feishu/Lark oferecem suporte apenas a cartões em streaming do Card JSON 2.0, com chamadas de ferramentas exibidas apenas como resumos recolhidos.",
  "bots.replyGranularity.summaryChanges": "Resposta resumida",
  "bots.replyGranularity.summaryChanges.description":
    "Envia apenas o resultado final e o resumo das alterações, para notificações mais discretas.",
  "bots.resetState": "Redefinir estado",
  "bots.runtime.botDisabled": "O bot está desativado.",
  "bots.runtime.boundConnectionInterrupted": "Desconectado",
  "bots.runtime.boundConnectionInterruptedDescription":
    "O bot está vinculado, mas sua conexão persistente foi interrompida.",
  "bots.runtime.cannotConnectFeishu": "Não foi possível conectar ao Feishu",
  "bots.runtime.cannotConnectLark": "Não foi possível conectar ao Lark",
  "bots.runtime.connectionBlocksBinding":
    "O bot não consegue receber mensagens, então a vinculação está temporariamente indisponível.",
  "bots.runtime.connectionFailed": "Falha na conexão do bot",
  "bots.runtime.credentialsSavedConnectionFailedDescription":
    "As credenciais do app foram salvas, mas a conexão persistente falhou.",
  "bots.runtime.deliveryFailed": "Falha ao enviar a resposta do bot",
  "bots.runtime.deliveryFailedDescription":
    "Não foi possível entregar a mensagem. Compartilhe os detalhes abaixo para a solução do problema. Este aviso desaparece após o próximo envio bem-sucedido.",
  "bots.runtime.errorCode": "Código de erro",
  "bots.runtime.errorDetail": "Detalhes",
  "bots.runtime.feishuConnectionFailed": "Falha na conexão com o Feishu",
  "bots.runtime.feishuConnectionInterrupted":
    "Conexão com o Feishu interrompida",
  "bots.runtime.feishuConnectionRecoverySuggestion":
    "O limite de conexões persistentes pode ter sido atingido, ou o Feishu pode estar sobrecarregado. Tente novamente mais tarde; se o problema persistir, vincule um novo bot.",
  "bots.runtime.feishuWebSocketConnecting":
    "O WebSocket do Feishu está conectando.",
  "bots.runtime.feishuWebSocketRunning":
    "O WebSocket do Feishu está em execução.",
  "bots.runtime.feishuWebSocketStarting":
    "O WebSocket do Feishu está iniciando.",
  "bots.runtime.feishuWebSocketStopped": "O WebSocket do Feishu está parado.",
  "bots.runtime.larkConnectionFailed": "Falha na conexão com o Lark",
  "bots.runtime.larkConnectionInterrupted": "Conexão com o Lark interrompida",
  "bots.runtime.larkConnectionRecoverySuggestion":
    "O limite de conexões persistentes pode ter sido atingido, ou o Lark pode estar sobrecarregado. Tente novamente mais tarde; se o problema persistir, vincule um novo bot.",
  "bots.runtime.telegramLongPollingHandledElsewhere":
    "O long polling do Telegram está sendo gerenciado por outra janela do Quin.",
  "bots.runtime.telegramLongPollingRunning":
    "O long polling do Telegram está em execução.",
  "bots.runtime.telegramLongPollingStarting":
    "O long polling do Telegram está iniciando.",
  "bots.runtime.telegramLongPollingStopped":
    "O long polling do Telegram está parado.",
  "bots.runtime.telegramPollingFailedRetrying":
    "O polling do Telegram falhou; tentando novamente.",
  "bots.runtime.telegramTokenMissing":
    "A credencial do bot do Telegram está ausente.",
  "bots.runtime.unknownError": "Erro de conexão desconhecido",
  "bots.runtime.weixinLongPollingRunning":
    "O long polling do Weixin está em execução.",
  "bots.runtime.weixinLongPollingStarting":
    "O long polling do Weixin está iniciando.",
  "bots.runtime.weixinLongPollingStopped":
    "O long polling do Weixin está parado.",
  "bots.saveFailed": "Falha ao salvar o bot: {error}",
  "bots.saveSecret": "Salvar",
  "bots.saveSecrets": "Salvar segredos",
  "bots.saveSuccess": "Bot salvo",
  "bots.scanQrCode": "Escanear QR code",
  "bots.setup.allowedAll": "Permitir todos os espaços de trabalho (*)",
  "bots.setup.allowedAllDescription":
    "Este bot pode usar todos os espaços de trabalho configurados.",
  "bots.setup.allowedAllShort": "Todos",
  "bots.setup.allowedSelected":
    "Permitir apenas os espaços de trabalho selecionados",
  "bots.setup.allowedSelectedShort": "Selecionados",
  "bots.setup.allowedWorkspaces": "Espaços de trabalho permitidos",
  "bots.setup.bindAdvanceIn": "Continuando em {seconds}s.",
  "bots.setup.bindBot": "Vincular bot",
  "bots.setup.bindCodeCreating": "Gerando código de vinculação...",
  "bots.setup.bindDescription":
    "Gere um código de vinculação e envie o comando de vinculação no chat privado do bot.",
  "bots.setup.bindExpiresIn": "O código de vinculação expira em {time}",
  "bots.setup.bindRegenerating":
    "O código de vinculação expirou. Gerando um novo...",
  "bots.setup.bound":
    "{count} usuário(s) vinculado(s). Continue para configurar este bot.",
  "bots.setup.callbackUrlDescription.webhook":
    "Seu sistema externo deve enviar os callbacks de mensagens recebidas para este endereço. As respostas assíncronas de saída continuam usando a URL do webhook informada à esquerda.",
  "bots.setup.callbackUrlDescription.webhookBind":
    "A vinculação por webhook usa o mesmo endpoint: envie aqui uma requisição de callback privada com text = /bind <code>.",
  "bots.setup.callbackUrlTitle": "URL de callback",
  "bots.setup.chooseBot": "Escolher bot",
  "bots.setup.createAndTest": "Testar e continuar",
  "bots.setup.createBot": "Criar bot",
  "bots.setup.discardConfirm": "Descartar configuração",
  "bots.setup.discardDescription":
    "Esta configuração não foi concluída. O bot temporário será excluído.",
  "bots.setup.discardTitle": "Descartar este bot?",
  "bots.setup.finish": "Concluir",
  "bots.setup.footer.bind":
    "O código de vinculação permite inicialmente todos os espaços de trabalho; o escopo final é salvo na próxima etapa.",
  "bots.setup.footer.choose": "Escolha um bot compatível para continuar.",
  "bots.setup.footer.create":
    "A conectividade deve ser aprovada antes da vinculação.",
  "bots.setup.footer.set":
    "Ao concluir, o bot é ativado e volta para a lista de adicionados.",
  "bots.setup.guide.bindTitle": "Guia de vinculação",
  "bots.setup.guide.createNote":
    "Prepare primeiro o lado do serviço de terceiros e depois volte e clique em Testar e continuar.",
  "bots.setup.guide.createTitle": "Guia de preparação",
  "bots.setup.guide.feishu.bind.1":
    "Instale o app no seu tenant e abra um chat direto com o bot.",
  "bots.setup.guide.feishu.bind.2": "Envie {command} nesse chat direto.",
  "bots.setup.guide.feishu.bind.3":
    "Volte aqui depois que a vinculação for concluída para definir o espaço de trabalho e a CLI padrão.",
  "bots.setup.guide.feishu.create.1":
    "Crie um app próprio no console de desenvolvedor do Feishu/Lark e ative o recurso de bot.",
  "bots.setup.guide.feishu.create.2":
    "Copie o App ID e o App Secret e ative os eventos de conexão persistente para `im.message.receive_v1` e ações de cartão.",
  "bots.setup.guide.feishu.create.3":
    "Escolha aqui o domínio correspondente (Feishu ou Lark) e cole as credenciais no formulário.",
  "bots.setup.guide.telegram.bind.1":
    "Volte ao Telegram e abra o chat privado com o bot que você criou.",
  "bots.setup.guide.telegram.bind.2":
    "Se a conversa ainda não foi iniciada, toque em Start ou envie qualquer mensagem primeiro e depois envie {command}.",
  "bots.setup.guide.telegram.bind.3":
    "Volte aqui depois que o Telegram confirmar que a vinculação foi concluída.",
  "bots.setup.guide.telegram.create.1":
    "Abra o @BotFather no Telegram e crie um novo bot.",
  "bots.setup.guide.telegram.create.2":
    "Copie o token da HTTP API retornado pelo BotFather e cole-o neste formulário.",
  "bots.setup.guide.telegram.create.3":
    "É útil abrir agora o chat privado do bot, pois o comando de vinculação deve ser enviado lá.",
  "bots.setup.guide.webhook.bind.1":
    "Envie via POST um callback de mensagem privada para o endpoint `/api/bots/webhook` do Quin.",
  "bots.setup.guide.webhook.bind.2":
    'O payload deve incluir pelo menos este botId, um userId estável, `chatType: "private"` e text definido como {command}.',
  "bots.setup.guide.webhook.bind.3":
    "Se o bot usar um segredo, envie também `x-quin-bot-secret`; depois volte aqui quando a vinculação for concluída.",
  "bots.setup.guide.webhook.create.1":
    "O modo webhook não exige um bot nativo no produto de terceiros; sua integração só precisa enviar mensagens via POST para o Quin.",
  "bots.setup.guide.webhook.create.2":
    "Defina primeiro um segredo compartilhado; adicione também uma URL de webhook de saída se quiser receber respostas assíncronas.",
  "bots.setup.guide.webhook.create.3":
    "Mantenha um userId estável para cada usuário externo, para que a vinculação e o contexto futuro correspondam à mesma pessoa.",
  "bots.setup.guide.weixin.bind.1":
    "Abra o chat direto do Weixin que você deseja vincular.",
  "bots.setup.guide.weixin.bind.2": "Envie {command}.",
  "bots.setup.guide.weixin.bind.3":
    "Volte aqui depois que a vinculação for concluída para definir o espaço de trabalho e a CLI padrão.",
  "bots.setup.guide.weixin.create.1":
    "Inicie o login por QR code do Weixin, escaneie o QR code com o Weixin e confirme no seu celular.",
  "bots.setup.guide.weixin.create.2":
    "O Quin salva automaticamente o bot_token retornado pelo iLink; após escanear, envie qualquer mensagem ao bot no Weixin para ativar a conversa.",
  "bots.setup.guide.weixin.create.3":
    "O Quin usa um cliente iLink integrado: `/ilink/bot/getupdates` para long polling e `/ilink/bot/sendmessage` para respostas.",
  "bots.setup.next": "Próximo",
  "bots.setup.refreshBindCode": "Atualizar código",
  "bots.setup.setBot": "Configurar bot",
  "bots.setup.testFailed": "Falha no teste de conectividade",
  "bots.setup.testSuccess": "Teste de conectividade aprovado",
  "bots.setupDescription.bindBot":
    "Gere um código de vinculação e vincule a conta no chat privado do bot.",
  "bots.setupDescription.chooseBot":
    "Escolha o bot de chat de terceiros a ser conectado.",
  "bots.setupDescription.createBot":
    "Insira as credenciais do bot ou do webhook. A próxima etapa testa a conectividade primeiro.",
  "bots.setupDescription.setBot":
    "Defina o contexto padrão, os espaços de trabalho permitidos e o nível de detalhe das respostas de terceiros.",
  "bots.storageRecovery.action": "Fazer backup e restaurar",
  "bots.storageRecovery.backupDescription":
    "Os arquivos danificados são copiados primeiro no diretório original. Se o backup falhar, a recuperação para. Credenciais e histórico de tarefas são mantidos.",
  "bots.storageRecovery.configImpact":
    "O arquivo de configuração está danificado. Os bots existentes precisam ser adicionados de novo após a recuperação.",
  "bots.storageRecovery.confirm": "Confirmar a recuperação",
  "bots.storageRecovery.confirmTitle":
    "Fazer backup e restaurar os dados dos bots?",
  "bots.storageRecovery.description":
    "{files} está danificado. Faça backup e reconstrua para continuar adicionando bots.",
  "bots.storageRecovery.failed":
    "A recuperação não terminou. Verifique as permissões do diretório e o espaço livre em disco e tente de novo. Se os dados mudaram, revise a recuperação outra vez.",
  "bots.storageRecovery.stateImpact":
    "O arquivo de estado está danificado. A configuração dos bots é mantida, mas as associações de tarefas atuais, autorizações de grupos e cursores de mensagens são redefinidos. Inicie sessões novas ou autorize os grupos de novo.",
  "bots.storageRecovery.success":
    "Backup e restauração concluídos. Você já pode adicionar bots. Os backups estão no diretório original dos arquivos.",
  "bots.storageRecovery.title": "Os dados dos bots precisam de recuperação",
  "bots.telegramBotFatherQrAlt": "QR code do BotFather do Telegram",
  "bots.telegramBotFatherScanHint":
    "Escaneie para abrir o BotFather, criar um bot e colar o token.",
  "bots.telegramBotToken": "Vincular bot",
  "bots.test": "Testar",
  "bots.testFailed": "Falha no teste do bot: {error}",
  "bots.title": "Bots",
  "bots.topic.context": "Contexto e resumo do turno",
  "bots.topic.correction":
    "Envie correções como uma nova solicitação. Os registros originais são mantidos.",
  "bots.topic.coverage":
    "{count} mensagens da discussão arquivadas; apenas o intervalo lido está incluído.",
  "bots.topic.details": "Detalhes do tópico",
  "bots.topic.gap":
    "{count} mensagens da discussão arquivadas; parte do histórico não está incluída.",
  "bots.topic.historyOff":
    "O histórico do tópico está desativado; apenas a solicitação atual e as referências explícitas são enviadas.",
  "bots.topic.historyOn":
    "A próxima menção lerá as novas mensagens da discussão do tópico.",
  "bots.topic.loading": "Carregando contexto…",
  "bots.topic.open": "Abrir tópico no Feishu / Lark",
  "bots.topic.unavailable":
    "O contexto não está disponível. Tente novamente mais tarde.",
  "bots.unbind": "Desvincular",
  "bots.unbindFailed": "Falha ao desvincular o bot: {error}",
  "bots.unbindSuccess": "Bot desvinculado",
  "bots.unbound": "Não vinculado",
  "bots.userCount": "{count} usuários",
  "bots.webhookAuthHeaderName": "Nome do header de autenticação",
  "bots.webhookOutboundUrl": "URL do webhook de saída",
  "bots.webhookSecret": "Segredo do webhook",
  "bots.webhookSecretPlaceholder": "Segredo do webhook",
  "bots.webhookUrl": "URL do webhook",
  "bots.webhookUrlPlaceholder": "URL do webhook de saída",
  "bots.weixinActivationHint":
    "Envie qualquer mensagem ao bot no Weixin; a primeira mensagem receberá uma saudação e um guia de comandos.",
  "bots.weixinBotToken": "bot_token do Weixin",
  "bots.weixinBotTokenPlaceholder":
    "Salvo após o login por QR code; você também pode colar o bot_token manualmente",
  "bots.weixinRegistration.error": "Falha no login.",
  "bots.weixinRegistration.expired": "O QR code expirou. Comece novamente.",
  "bots.weixinRegistration.pending": "Aguardando leitura",
  "bots.weixinRegistration.scanned": "Escaneado, aguardando confirmação",
  "bots.weixinRegistration.success": "Login realizado com sucesso",
  "bots.weixinRegistrationButton": "Escanear",
  "bots.weixinRegistrationDescription":
    "Escaneie para entrar e envie qualquer mensagem no Weixin para ativar a conversa.",
  "bots.weixinRegistrationFailed":
    "Falha ao iniciar o login por QR code do Weixin: {error}",
  "bots.weixinRegistrationQrAlt": "QR code de login do Weixin",
  "bots.weixinRegistrationScanHint":
    "Escaneie com o Weixin e confirme o login.",
  "bots.weixinRegistrationStarted": "Login por QR code do Weixin iniciado",
  "bots.weixinRegistrationSuccess":
    "Bot do Weixin vinculado. Envie qualquer mensagem no Weixin para ativá-lo.",
  "bots.weixinRegistrationTitle": "Login por QR code do Weixin",
  "browser.addressPlaceholder": "Insira uma URL e pressione Enter",
  "browser.back": "Voltar",
  "browser.close": "Fechar painel do navegador",
  "browser.design.contextUnavailable":
    "Nenhum campo de mensagem pode receber isso. Abra primeiro uma conversa editável.",
  "browser.design.panel": "Painel de ajustes",
  "browser.design.pluginCheckFailed":
    "Não foi possível carregar o status do plugin Design. Tente novamente.",
  "browser.design.pluginRequired.action": "Abrir página do plugin",
  "browser.design.pluginRequired.description":
    "Para selecionar elementos, o plugin Design precisa estar instalado e ativado. Abra a página do plugin para configurá-lo.",
  "browser.design.pluginRequired.title": "Plugin Design necessário",
  "browser.design.slideNext": "Próximo slide",
  "browser.design.slidePrev": "Slide anterior",
  "browser.design.toolbar": "Ferramentas de design",
  "browser.design.variant": "Versão",
  "browser.design.variant.all": "Todas as versões",
  "browser.desktopOnly":
    "O painel do navegador está disponível apenas no desktop",
  "browser.devtools": "Abrir DevTools",
  "browser.elementPicker.cancel": "Cancelar seleção de elemento",
  "browser.elementPicker.popover.background": "Fundo",
  "browser.elementPicker.popover.color": "Cor",
  "browser.elementPicker.popover.font": "Fonte",
  "browser.elementPicker.start": "Selecionar elemento da página para o chat",
  "browser.elementPickerFailed":
    "Falha ao selecionar elemento da página: {message}",
  "browser.empty": "Cole ou digite uma URL para abrir uma página.",
  "browser.export.failed": "Falha na exportação. Tente novamente.",
  "browser.export.pdf": "Exportar como PDF",
  "browser.export.png": "Exportar como PNG",
  "browser.export.success": "Exportado para {path}",
  "browser.forward": "Avançar",
  "browser.guestFailed.description":
    "O processo do navegador foi encerrado antes de exibir a página. Você pode tentar novamente após verificar o ambiente do sistema.",
  "browser.guestFailed.detail":
    "Renderizador: {reason} (código de saída {exitCode})",
  "browser.guestFailed.retry": "Tentar navegador novamente",
  "browser.guestFailed.title": "Falha ao iniciar o navegador integrado",
  "browser.hide": "Alternar navegador",
  "browser.invalidUrl":
    "Somente URLs http, https, file, about e data são compatíveis",
  "browser.loadError.certHint":
    'Se você confia neste endereço, ative "Ignorar erros de certificado" em Configurações → Navegador → Segurança e reinicie o app para acessá-lo.',
  "browser.loadError.certTitle":
    "O certificado HTTPS deste site não é confiável",
  "browser.loadError.retry": "Recarregar",
  "browser.loadError.title": "Não foi possível abrir esta página",
  "browser.loadFailed": "Falha ao carregar a página: {message}",
  "browser.more": "Mais ações do navegador",
  "browser.openExternal": "Abrir no navegador padrão",
  "browser.permission.allowAlways": "Permitir neste site",
  "browser.permission.allowOnce": "Permitir uma vez",
  "browser.permission.blockAlways": "Bloquear",
  "browser.permission.cancel": "Cancelar",
  "browser.permission.clipboardRead": "leitura da área de transferência",
  "browser.permission.close": "Fechar",
  "browser.permission.connect": "Conectar",
  "browser.permission.denyThisTime": "Não permitir",
  "browser.permission.deviceBluetooth": "dispositivos Bluetooth",
  "browser.permission.deviceHid": "dispositivos HID",
  "browser.permission.deviceSerial": "dispositivos seriais",
  "browser.permission.deviceTitle": "{origin} quer conectar um dispositivo",
  "browser.permission.deviceUsb": "dispositivos USB",
  "browser.permission.fileSystem": "acesso a arquivos",
  "browser.permission.geolocation": "localização",
  "browser.permission.idleDetection": "detecção de inatividade",
  "browser.permission.keyboardLock": "bloqueio do teclado",
  "browser.permission.media": "câmera e microfone",
  "browser.permission.mediaAudio": "microfone",
  "browser.permission.mediaBoth": "câmera e microfone",
  "browser.permission.mediaVideo": "câmera",
  "browser.permission.midi": "dispositivos MIDI",
  "browser.permission.notifications": "notificações",
  "browser.permission.promptAriaLabel": "Solicitação de permissão do site",
  "browser.permission.readError": "Não foi possível carregar as permissões.",
  "browser.permission.reset": "Redefinir permissões do site",
  "browser.permission.resetDone":
    "Permissões redefinidas. Recarregue a página para solicitar acesso novamente.",
  "browser.permission.resetError":
    "Não foi possível concluir a redefinição das permissões.",
  "browser.permission.retry": "Tentar novamente",
  "browser.permission.saveError":
    "Não foi possível salvar as alterações de permissão.",
  "browser.permission.saved":
    "Permissões atualizadas. Recarregue a página para aplicar as alterações aos recursos ativos.",
  "browser.permission.screenGroup.screen": "Tela inteira",
  "browser.permission.screenGroup.window": "Janela",
  "browser.permission.screenShareDescription":
    "Escolha a tela ou janela a ser compartilhada. Essa escolha vale apenas para esta sessão.",
  "browser.permission.screenShareTitle": "{origin} quer compartilhar sua tela",
  "browser.permission.settings": "Permissões do site",
  "browser.permission.share": "Compartilhar",
  "browser.permission.siteInfo": "Ver informações do site",
  "browser.permission.speakerSelection": "seleção de saída de áudio",
  "browser.permission.stateAllow": "Permitir",
  "browser.permission.stateAsk": "Perguntar",
  "browser.permission.stateDeny": "Bloquear",
  "browser.permission.storageAccess": "acesso ao armazenamento",
  "browser.permission.unknownCapability": "um recurso desconhecido",
  "browser.permission.unsupported":
    "As permissões de site estão disponíveis no navegador do app para desktop.",
  "browser.permission.wantsToUse": "quer usar",
  "browser.permission.windowManagement": "gerenciamento de janelas",
  "browser.recentVisits.remove": "Remover das visitas recentes",
  "browser.recentVisits.title": "Visitados recentemente",
  "browser.reload": "Atualizar",
  "browser.resizeDuringOperationWarning":
    "O tamanho do navegador mudou e pode afetar a ação automatizada atual",
  "browser.responsive.dimensionRangeError":
    "Insira um número inteiro entre {min} e {max}",
  "browser.responsive.enter": "Viewport de tamanho livre",
  "browser.responsive.exit": "Sair do viewport de tamanho livre",
  "browser.responsive.fitToWindow": "Ajustar à janela",
  "browser.responsive.height": "Altura do viewport do navegador",
  "browser.responsive.preset": "Predefinição de dispositivo",
  "browser.responsive.preset.custom": "Personalizado",
  "browser.responsive.preset.desktop": "Desktop",
  "browser.responsive.preset.phone": "Celular",
  "browser.responsive.preset.slide": "Slide",
  "browser.responsive.preset.tablet": "Tablet",
  "browser.responsive.resizeHeight":
    "Redimensionar a altura do viewport do navegador",
  "browser.responsive.resizeWidth":
    "Redimensionar a largura do viewport do navegador",
  "browser.responsive.viewport": "Viewport do navegador de tamanho livre",
  "browser.responsive.width": "Largura do viewport do navegador",
  "browser.responsive.zoom": "Zoom da pré-visualização do navegador",
  "browser.show": "Alternar navegador",
  "browser.title": "Navegador",
  "browser.toggle": "Alternar navegador",
  "canvas.addToContext": "Adicionar ao chat",
  "canvas.alignBottom": "Alinhar embaixo",
  "canvas.alignCenterX": "Centralizar na horizontal",
  "canvas.alignCenterY": "Centralizar na vertical",
  "canvas.alignLeft": "Alinhar à esquerda",
  "canvas.alignMenu": "Alinhar e distribuir",
  "canvas.alignRight": "Alinhar à direita",
  "canvas.alignTop": "Alinhar em cima",
  "canvas.batch.hint":
    "As ações aqui valem para todos os itens selecionados; renomeie ou anote um de cada vez.",
  "canvas.batch.title": "{count} selecionados",
  "canvas.board.action.clear": "Limpar o canvas",
  "canvas.board.action.copyFailed":
    "Falha ao copiar: o navegador bloqueou o acesso à área de transferência",
  "canvas.board.action.copyImage": "Copiar como imagem",
  "canvas.board.action.deleteSelection": "Excluir seleção",
  "canvas.board.action.duplicate": "Duplicar",
  "canvas.board.action.filter": "Selecionar por tipo",
  "canvas.board.action.search": "Pesquisar no canvas",
  "canvas.board.action.transparent": "Exportar PNG com fundo transparente",
  "canvas.board.background.crosses": "Cruzes",
  "canvas.board.background.dots": "Pontos",
  "canvas.board.background.iso": "Isométrico",
  "canvas.board.background.label": "Fundo",
  "canvas.board.background.lines": "Linhas",
  "canvas.board.background.none": "Liso",
  "canvas.board.background.ruled": "Pautado",
  "canvas.board.geo.cloud": "Nuvem",
  "canvas.board.geo.diamond": "Losango",
  "canvas.board.geo.ellipse": "Elipse",
  "canvas.board.geo.hexagon": "Hexágono",
  "canvas.board.geo.rectangle": "Retângulo",
  "canvas.board.geo.star": "Estrela",
  "canvas.board.geo.triangle": "Triângulo",
  "canvas.board.menu": "Menu do canvas",
  "canvas.board.more": "Mais ferramentas",
  "canvas.board.record.other": "Outros",
  "canvas.board.style.color": "Cor",
  "canvas.board.style.dash": "Estilo do traço",
  "canvas.board.style.dash.dashed": "Tracejada",
  "canvas.board.style.dash.dotted": "Pontilhada",
  "canvas.board.style.dash.draw": "À mão",
  "canvas.board.style.dash.solid": "Contínua",
  "canvas.board.style.fill": "Preenchimento",
  "canvas.board.style.fill.none": "Nenhum",
  "canvas.board.style.fill.pattern": "Padrão",
  "canvas.board.style.fill.semi": "Semi",
  "canvas.board.style.fill.solid": "Sólido",
  "canvas.board.style.font": "Fonte",
  "canvas.board.style.font.draw": "Manuscrita",
  "canvas.board.style.font.mono": "Monoespaçada",
  "canvas.board.style.font.sans": "Sem serifa",
  "canvas.board.style.font.serif": "Com serifa",
  "canvas.board.style.open": "Estilo",
  "canvas.board.style.size": "Espessura",
  "canvas.board.style.size.l": "Grossa",
  "canvas.board.style.size.m": "Média",
  "canvas.board.style.size.s": "Fina",
  "canvas.board.style.size.xl": "Muito grossa",
  "canvas.board.theme.dark": "Escuro",
  "canvas.board.theme.follow": "Seguir o app",
  "canvas.board.theme.label": "Tema",
  "canvas.board.theme.light": "Claro",
  "canvas.board.tool.arrow": "Seta",
  "canvas.board.tool.draw": "Desenhar",
  "canvas.board.tool.eraser": "Borracha",
  "canvas.board.tool.geo": "Forma",
  "canvas.board.tool.hand": "Mão",
  "canvas.board.tool.highlight": "Marca-texto",
  "canvas.board.tool.image": "Imagem",
  "canvas.board.tool.laser": "Ponteiro laser",
  "canvas.board.tool.line": "Linha",
  "canvas.board.tool.note": "Nota",
  "canvas.board.tool.select": "Selecionar",
  "canvas.board.tool.text": "Texto",
  "canvas.bringToFront": "Trazer para frente",
  "canvas.compare": "Comparar lado a lado",
  "canvas.compareCount": "{count} selecionados",
  "canvas.compareDiff": "Destacar diferenças",
  "canvas.compareDiffExit": "Sair do destaque",
  "canvas.compareDiffFailed":
    "Não foi possível ler os pixels da imagem, então nenhuma diferença foi calculada.",
  "canvas.compareDiffSummary":
    "{ratio} dos pixels diferem (tolerância {tolerance}/255)",
  "canvas.compareDiffUnavailable":
    "Estas duas não podem ser comparadas pixel a pixel — são necessárias duas imagens do mesmo tamanho.",
  "canvas.compareModeSide": "Lado a lado",
  "canvas.compareModeSlider": "Controle deslizante",
  "canvas.compareSliderHint": "Arraste o divisor para comparar",
  "canvas.compareView": "Vista de comparação",
  "canvas.distributeX": "Distribuir na horizontal",
  "canvas.distributeY": "Distribuir na vertical",
  "canvas.documents.cancel": "Cancelar",
  "canvas.documents.create": "Novo canvas",
  "canvas.documents.current": "Canvas atual",
  "canvas.documents.delete": "Excluir",
  "canvas.documents.deleteConfirm": "Confirmar exclusão",
  "canvas.documents.pick": "Trocar de canvas",
  "canvas.documents.rename": "Renomear",
  "canvas.duplicate": "Duplicar",
  "canvas.emptyHint":
    "Os artefatos aparecerão aqui assim que forem conectados; zoom, arrastar, seleção múltipla e alinhamento já funcionam.",
  "canvas.emptyTitle": "O canvas está vazio",
  "canvas.export": "Exportar lista",
  "canvas.export.failed": "Falha ao exportar: {message}",
  "canvas.export.saved": "{count} entradas exportadas para {name}",
  "canvas.export.unsupported":
    "Este host não pode salvar arquivos, então nada foi exportado",
  "canvas.exportImage.empty": "Não há nada no canvas para exportar",
  "canvas.exportImage.saved": "Imagem exportada para {name} ({width}×{height})",
  "canvas.exportPng": "Exportar imagem (PNG)",
  "canvas.exportSvg": "Exportar imagem (SVG)",
  "canvas.fileCard.open": "Abrir no visualizador",
  "canvas.fileCard.openPdf": "Abrir a prévia do PDF",
  "canvas.filter.allKinds": "Todos os tipos",
  "canvas.filter.allSessions": "Todas as fontes",
  "canvas.filter.selectAll": "Selecionar os {count} filtrados",
  "canvas.fit": "Ajustar ao conteúdo",
  "canvas.grid": "Grade",
  "canvas.group.collapse": "Recolher grupo",
  "canvas.group.collapsed": "{count} itens recolhidos",
  "canvas.group.create": "Agrupar",
  "canvas.group.expand": "Expandir",
  "canvas.group.expandAll": "Expandir todos os grupos",
  "canvas.group.ungroup": "Desagrupar",
  "canvas.hide": "Remover do canvas",
  "canvas.inspector.addTag": "Digite e pressione Enter para adicionar",
  "canvas.inspector.close": "Recolher",
  "canvas.inspector.name": "Nome",
  "canvas.inspector.note": "Nota",
  "canvas.inspector.notePlaceholder":
    "Anotações para você (por exemplo, por que guardou este item)",
  "canvas.inspector.tags": "Tags",
  "canvas.inspector.title": "Este item",
  "canvas.inspector.useDerivedName": "Usar o nome original",
  "canvas.lock": "Bloquear posição",
  "canvas.mode.pan": "Modo de deslocamento",
  "canvas.mode.select": "Modo de seleção",
  "canvas.more": "Mais ações",
  "canvas.pinToCanvas": "Fixar no canvas",
  "canvas.restoreHidden": "Restaurar {count} removidos",
  "canvas.scale.reduced":
    "Este canvas tem {count} nós, então a grade e as guias estão desativadas para manter o arraste fluido.",
  "canvas.search.count": "{count} correspondências",
  "canvas.search.empty": "Nenhuma correspondência",
  "canvas.search.idle": "Digite para buscar títulos, tags ou notas",
  "canvas.search.next": "Próxima",
  "canvas.search.placeholder": "Localizar no canvas…",
  "canvas.selectionCount": "{count} de {total} selecionados",
  "canvas.sendToBack": "Enviar para trás",
  "canvas.snap": "Encaixar",
  "canvas.tidy": "Organizar",
  "canvas.title": "Canvas",
  "canvas.toolArtifact.file": "Arquivo",
  "canvas.toolArtifact.image": "Imagem",
  "canvas.toolArtifact.loading": "Carregando artefato…",
  "canvas.toolArtifact.unreadable":
    "Não foi possível ler (ou o arquivo é grande demais)",
  "canvas.toolArtifact.video": "Vídeo",
  "canvas.unlock": "Desbloquear",
  "canvas.unpinFromCanvas": "Desafixar",
  "canvas.video.loading": "Preparando a reprodução…",
  "canvas.video.play": "Reproduzir",
  "canvas.video.unavailable.inline":
    "O vídeo veio como dados embutidos, e o canvas não reproduz assim",
  "canvas.video.unavailable.prepare":
    "Não foi possível preparar o vídeo: o arquivo pode ter sumido ou estar ilegível",
  "canvas.video.unavailable.remote":
    "Vídeos de uma sessão remota não são transmitidos aqui (sem download completo)",
  "canvas.video.unavailable.service":
    "Este host não pode pré-visualizar vídeo (por exemplo, a versão web)",
  "canvas.zoomIn": "Aproximar",
  "canvas.zoomOut": "Afastar",
  "canvas.zoomReset": "100%",
  "carousel.nextSlide": "Próximo slide",
  "carousel.previousSlide": "Slide anterior",
  "chat.capsule.activity.cancelled": "Cancelado",
  "chat.capsule.activity.completed": "Concluído",
  "chat.capsule.activity.failed": "Com falha",
  "chat.capsule.activity.finished": "Finalizado",
  "chat.capsule.activity.history": "Histórico de atividades",
  "chat.capsule.activity.running": "Ativo",
  "chat.capsule.activity.stopped": "Interrompido",
  "chat.capsule.activityLabel": "Atividade",
  "chat.capsule.branch": "Ramificação",
  "chat.capsule.fileChanged": "Alterado",
  "chat.capsule.files": "{count} arquivos alterados",
  "chat.capsule.files.one": "{count} arquivo alterado",
  "chat.capsule.goal.failed": "Com falha",
  "chat.capsule.goal.notSatisfied": "Não atingido",
  "chat.capsule.goal.paused": "Em pausa",
  "chat.capsule.goal.verified": "Concluído",
  "chat.capsule.goal.verifying": "Verificando",
  "chat.capsule.last-turn": "Turno anterior",
  "chat.capsule.staged": "Preparado",
  "chat.capsule.todo.completed": "Concluído",
  "chat.capsule.todo.pending": "Pendente",
  "chat.capsule.todo.running": "Em andamento",
  "chat.capsule.unstaged": "Não preparado",
  "chat.agentSwitch.failed": "Não foi possível trocar o agente",
  "chat.agentSwitch.success": "Alterado para {provider}",
  "chat.agentSwitch.switchTo": "{provider}",
  "chat.annotation.action": "Anotar",
  "chat.annotation.assignNone": "Não atribuída",
  "chat.annotation.assignTo": "Atribuir a",
  "chat.annotation.assigned": "Atribuída",
  "chat.annotation.assignedToYou": "Atribuída a mim",
  "chat.annotation.empty": "Ainda não há anotações.",
  "chat.annotation.mark": "Marcar",
  "chat.annotation.markLabel": "Marcada",
  "chat.annotation.overview.kind.assign": "Atribuída",
  "chat.annotation.overview.kind.mark": "Sinalizada",
  "chat.annotation.overview.remove": "Excluir nota",
  "chat.annotation.overview.resolve": "Marcar como resolvida",
  "chat.annotation.overview.resolved": "Resolvida",
  "chat.annotation.overview.self": "Eu",
  "chat.annotation.overview.summary": "{open} abertas / {total} no total",
  "chat.annotation.overview.title": "Notas de colaboração",
  "chat.annotation.overview.unresolve": "Reabrir",
  "chat.annotation.placeholder": "Escreva uma anotação…",
  "chat.annotation.resolve": "Marcar como resolvida",
  "chat.annotation.submit": "Adicionar anotação",
  "chat.annotation.title": "Anotações nesta mensagem",
  "chat.annotation.unmark": "Desmarcar",
  "chat.annotation.unresolve": "Desmarcar como resolvida",
  "chat.apiRetryStatus": "Reconectando... {attempt}/{maxRetries}",
  "chat.askQuestion.asked": "Perguntado",
  "chat.askQuestion.asking": "Fazendo perguntas",
  "chat.askQuestion.autoContinued": "Sem resposta; continuado automaticamente",
  "chat.askQuestion.noAnswerProvided": "Nenhuma resposta fornecida",
  "chat.askQuestion.questionsCount": "{count} perguntas",
  "chat.attachments.add": "Adicionar anexo",
  "chat.attachments.add.description":
    "Adicione arquivos anexos à mensagem atual. Você também pode colar imagens diretamente.",
  "chat.attachments.clipboardText": "Texto colado",
  "chat.attachments.clipboardText.description": "{lineCount} linhas",
  "chat.attachments.dragHint": "Solte para adicionar anexos",
  "chat.attachments.maxFileSize": "Os anexos devem ter no máximo {sizeMb} MB",
  "chat.attachments.maxFiles": "Você pode adicionar até {count} anexos",
  "chat.attachments.missingInlineImageContent":
    "O conteúdo do anexo de imagem {filename} está ausente. Adicione-o novamente.",
  "chat.attachments.missingInlinePdfContent":
    "O conteúdo do anexo PDF {filename} está ausente. Adicione-o novamente.",
  "chat.attachments.oversizedInlineImage":
    "O anexo de imagem {filename} é muito grande ({size}). Comprima-o para {maxSize} ou menos e tente novamente.",
  "chat.attachments.oversizedInlinePdf":
    "O anexo PDF {filename} é muito grande ({size}). Comprima-o para {maxSize} ou menos e tente novamente.",
  "chat.attachments.oversizedInlineVideo":
    "O anexo de vídeo {filename} é muito grande ({size}). Comprima-o para {maxSize} ou menos e tente novamente.",
  "chat.attachments.preview.attachmentUnavailable":
    "Este anexo não está mais disponível para pré-visualização.",
  "chat.attachments.preview.loading": "Carregando pré-visualização da imagem…",
  "chat.attachments.preview.open": "Abrir pré-visualização da imagem",
  "chat.attachments.preview.openFile": "Abrir pré-visualização do arquivo",
  "chat.attachments.preview.openPdf": "Abrir pré-visualização do PDF",
  "chat.attachments.preview.openText": "Abrir anexo de texto",
  "chat.attachments.preview.openVideo": "Abrir pré-visualização do vídeo",
  "chat.attachments.preview.pdfLoading": "Carregando pré-visualização do PDF…",
  "chat.attachments.preview.pdfUnavailable":
    "Este PDF não está mais disponível para pré-visualização.",
  "chat.attachments.preview.title": "Pré-visualização da imagem",
  "chat.attachments.preview.unavailable":
    "Esta imagem não está mais disponível para pré-visualização.",
  "chat.attachments.preview.videoLoading":
    "Carregando pré-visualização do vídeo…",
  "chat.attachments.preview.videoUnavailable":
    "Este vídeo não está mais disponível para pré-visualização.",
  "chat.attachments.preview.videoUnsupported":
    "Este vídeo ainda pode ser enviado, mas este dispositivo não consegue pré-visualizar o formato ou codec dele.",
  "chat.attachments.readFailed": "Falha ao ler o anexo: {message}",
  "chat.attachments.remove": "Remover anexo",
  "chat.attachments.restoreDropped":
    "Alguns anexos do rascunho não puderam ser restaurados após a reinicialização. Adicione-os novamente: {filenames}",
  "chat.attachments.topicHistory": "Histórico do tópico · {count} mensagens",
  "chat.attachments.unreadable.malformedData":
    "O anexo {filename} contém dados inválidos. Adicione-o novamente.",
  "chat.attachments.unreadable.missingContent":
    "O anexo {filename} não tem conteúdo legível. Adicione-o novamente.",
  "chat.attachments.unreadable.readFailed":
    "Não foi possível ler o anexo {filename}. Adicione-o novamente.",
  "chat.attachments.upload.committing": "Finalizando upload",
  "chat.attachments.upload.failed": "Falha no upload: {message}",
  "chat.attachments.upload.queued": "Aguardando upload",
  "chat.attachments.upload.ready": "Upload concluído",
  "chat.attachments.upload.remoteMaterializationRequired":
    "Não foi possível preparar este anexo remoto, então o caminho local dele não foi enviado.",
  "chat.attachments.upload.retry": "Tentar upload novamente",
  "chat.attachments.upload.runtimeRestarted":
    "O runtime foi reiniciado e invalidou este anexo",
  "chat.attachments.upload.uploading": "Enviando {progress}%",
  "chat.attachments.upload.waitingSession": "Aguardando sessão",
  "chat.backgroundResult.workflow.answered": "Pergunta do subagente respondida",
  "chat.backgroundResult.workflow.artifacts.more": "+{count}",
  "chat.backgroundResult.workflow.asked": "Subagente fez uma pergunta",
  "chat.backgroundResult.workflow.completed": "Fluxo de trabalho concluído",
  "chat.backgroundResult.workflow.errored": "Erro no fluxo de trabalho",
  "chat.backgroundResult.workflow.hole.filled": "Lacuna preenchida",
  "chat.backgroundResult.workflow.hole.left":
    "O fluxo de trabalho deixou uma lacuna",
  "chat.backgroundResult.workflow.hole.waiting":
    "Fluxo de trabalho aguardando código",
  "chat.backgroundResult.workflow.stall":
    "Fluxo de trabalho aguardando o modelo",
  "chat.backgroundResult.workflow.stall.body":
    "Nenhuma solicitação ao modelo nesta execução teve sucesso nos últimos {minutes} min. Ela continua em execução e tentando novamente com backoff; interrompa-a pelo cartão da execução se não precisar mais dela.",
  "chat.backgroundResult.workflow.stall.cap": "Concorrência máxima",
  "chat.backgroundResult.workflow.stall.reason": "Motivo da nova tentativa",
  "chat.backgroundResult.workflow.stopped": "Fluxo de trabalho interrompido",
  "chat.backgroundResult.workflow.waiting": "Subagente aguardando uma resposta",
  "chat.changeSummary.collapse": "Recolher arquivos alterados",
  "chat.changeSummary.diffUnavailable":
    "A pré-visualização deste diff não está disponível no momento.",
  "chat.changeSummary.expand": "Expandir arquivos alterados",
  "chat.changeSummary.filesChanged.one": "{count} arquivo alterado",
  "chat.changeSummary.filesChanged.other": "{count} arquivos alterados",
  "chat.changeSummary.openInEditor": "Abrir no editor",
  "chat.changeSummary.reapply": "Reaplicar",
  "chat.changeSummary.reverted": "Desfeito",
  "chat.changeSummary.review": "Revisar",
  "chat.changeSummary.rewind": "Desfazer",
  "chat.changeSummary.rewindDialog.cannotApply":
    "Pelo menos um arquivo não é seguro, então nenhum arquivo foi gravado.",
  "chat.changeSummary.rewindDialog.confirm": "Desfazer arquivos",
  "chat.changeSummary.rewindDialog.description":
    "O Quin verifica novamente o conteúdo atual dos arquivos antes de gravar. Se outro processo tiver alterado algum arquivo, nenhum arquivo será gravado.",
  "chat.changeSummary.rewindDialog.error":
    "A solicitação para desfazer arquivos falhou. Tente novamente.",
  "chat.changeSummary.rewindDialog.ignoredTitle": "Ignorados: {count}",
  "chat.changeSummary.rewindDialog.loading":
    "Verificando arquivos reversíveis…",
  "chat.changeSummary.rewindDialog.noPreview":
    "Nenhuma pré-visualização disponível ainda.",
  "chat.changeSummary.rewindDialog.noSafeFiles":
    "Nenhum arquivo pode ser desfeito com segurança.",
  "chat.changeSummary.rewindDialog.noUnsafeFiles":
    "Nenhum arquivo inseguro encontrado.",
  "chat.changeSummary.rewindDialog.operationCount": "{count} alteração(ões)",
  "chat.changeSummary.rewindDialog.reason.bashIgnored":
    "alteração via bash/shell ignorada",
  "chat.changeSummary.rewindDialog.reason.checkpointMissing":
    "checkpoint ausente",
  "chat.changeSummary.rewindDialog.reason.checkpointUnreadable":
    "checkpoint ilegível",
  "chat.changeSummary.rewindDialog.reason.externalModified":
    "arquivo alterado externamente",
  "chat.changeSummary.rewindDialog.reason.fileReadFailed":
    "arquivo atual ilegível",
  "chat.changeSummary.rewindDialog.reason.unsupportedCheckpoint":
    "checkpoint antigo não pode ser restaurado com segurança",
  "chat.changeSummary.rewindDialog.safeTitle": "Seguros para desfazer: {count}",
  "chat.changeSummary.rewindDialog.title": "Desfazer alterações de arquivos",
  "chat.changeSummary.rewindDialog.unsafeTitle":
    "Não seguros para desfazer: {count}",
  "chat.codeCommentCards.collapseAll": "Recolher comentários",
  "chat.codeCommentCards.expandAll": "Mostrar {count} comentários",
  "chat.codeCommentCards.openReview": "Abrir revisão de código de {title}",
  "chat.codeComments.many": "{count} comentários",
  "chat.codeComments.one": "1 comentário",
  "chat.codeComments.remove": "Remover comentários de código",
  "chat.compact.duplicateBlocked":
    "Já existe uma compactação em execução ou na fila.",
  "chat.compact.queued":
    "Compactação adicionada à fila e será executada em ordem.",
  "chat.compact.runningBlocked":
    "Compacte o contexto após a conclusão da tarefa atual.",
  "chat.composer.actionMenu": "Adicionar contexto",
  "chat.composer.addSection": "Adicionar",
  "chat.composer.addWorkflow": "Fluxo de trabalho",
  "chat.composer.attachment": "Anexos",
  "chat.composer.backgroundWorks.ariaLabel":
    "Abrir as tarefas em segundo plano em execução: {bashCount} Bash, {workflowCount} fluxo de trabalho, {subagentCount} subagente, {count} no total",
  "chat.composer.backgroundWorks.tooltipAgent": "Abrir os agentes em execução",
  "chat.composer.backgroundWorks.tooltipMixed":
    "Abrir os terminais e agentes em execução",
  "chat.composer.backgroundWorks.tooltipTerminal":
    "Abrir os terminais em execução",
  "chat.composer.backgroundWorks.tooltipWorkflow":
    "Abrir os fluxos de trabalho em execução",
  "chat.composer.backgroundWorks.tooltipWorkflowDetails":
    "Abrir os detalhes do fluxo de trabalho",
  "chat.composer.capabilityShortcut": "Escolher recursos",
  "chat.composer.contextSearchHint":
    "Digite para pesquisar plugins, arquivos e chats",
  "chat.composer.contextShortcut": "Adicionar contexto",
  "chat.composer.draftRuntimeRebuilding": "Recriando a sessão, aguarde",
  "chat.composer.inputPrediction.acceptHint": "Aceitar a previsão de entrada",
  "chat.composer.insertMentionShortcut": "Use @ para adicionar contexto",
  "chat.composer.insertSessionShortcut": "Inserir # sessão",
  "chat.composer.insertSkillShortcut": "Use $ para skills",
  "chat.composer.insertSlashShortcut": "Use / para recursos",
  "chat.composer.skillShortcut": "Escolher skills",
  "chat.composer.voice.autoSend.countdown": "Enviando em {seconds}s",
  "chat.composer.voice.autoSend.undo": "Desfazer",
  "chat.composer.voice.autoSend.undoLabel":
    "Cancelar o envio automático (faltam {seconds}s)",
  "chat.composer.voice.autoSend.undoWindow":
    "Transcrito: enviando automaticamente em {seconds}s. Você pode desfazer.",
  "chat.composer.voice.autoSendHeld":
    "Não foi possível enviar automaticamente — a transcrição está no campo de entrada.",
  "chat.composer.voice.error.invalidAudio":
    "Os dados da gravação estão incompletos. Grave novamente.",
  "chat.composer.voice.error.noAudio":
    "Nenhum áudio foi gravado. Verifique o microfone e tente novamente.",
  "chat.composer.voice.error.noDevice":
    "Nenhum microfone encontrado. Conecte um dispositivo e tente novamente.",
  "chat.composer.voice.error.permissionDenied":
    "O acesso ao microfone foi negado. Permita que o Quin Work use o microfone nas configurações do sistema e tente novamente.",
  "chat.composer.voice.error.tooLarge":
    "A gravação é grande demais (até {limit} KB por gravação). Grave em partes menores.",
  "chat.composer.voice.error.transcribeFailed":
    "A transcrição falhou. Verifique se algum provedor de modelos tem a capacidade “fala para texto” ativada nas configurações.",
  "chat.composer.voice.error.unsupported":
    "A entrada de voz não está disponível: este ambiente não consegue gravar áudio.",
  "chat.composer.voice.error.writeFailed":
    "Não foi possível gravar a gravação no espaço de trabalho (permissões ou disco).",
  "chat.composer.voice.hotkeyHint": "(ou pressione {hotkey})",

  "chat.composer.voice.holdHint": "Entrada de voz — segure Alt direito",

  "launcher.shortcutAltLeft": "Alt esquerdo",

  "launcher.shortcutAltRight": "Alt direito",

  "chat.composer.voice.notConfigured": "O reconhecimento de voz não está configurado. Ative a transcrição local em Configurações › Voz ou marque “Reconhecimento de voz (ASR)” nas capacidades do modelo em Configurações › Modelos antes de gravar.",

  "chat.composer.voice.goSettings": "Abrir configurações",
  "chat.composer.voice.privacy.lan":
    "Sua gravação vai apenas para o endpoint da rede privada {host} — nunca sai da sua rede",
  "chat.composer.voice.privacy.machine":
    "Sua gravação vai apenas para o endpoint local {host} — nunca sai desta máquina",
  "chat.composer.voice.privacy.providers":
    "Sua gravação será enviada a um dos seus provedores de transcrição configurados: {labels}",
  "chat.composer.voice.privacy.public": "Sua gravação será enviada para {host}",
  "chat.composer.voice.recording":
    "Gravando {elapsed} — clique para parar e transcrever; Alt+clique para cancelar",
  "chat.composer.voice.start": "Entrada de voz (atalho)",
  "chat.composer.voice.transcribing": "Transcrevendo…",
  "chat.composer.workspaceFileDragHint":
    "Solte para mencionar este arquivo ou pasta",
  "chat.composerEdit.applyQueue.cancel": "Somente esta mensagem",
  "chat.composerEdit.applyQueue.confirm": "Aplicar à fila",
  "chat.composerEdit.applyQueue.failed":
    "Não foi possível aplicar às mensagens na fila",
  "chat.composerEdit.applyQueue.mode":
    "Você alterou a permissão para {mode}. Aplicar isso também a todas as mensagens na fila?",
  "chat.composerEdit.applyQueue.model":
    "Você alterou o modelo para {model}. Aplicar isso também a todas as mensagens na fila?",
  "chat.composerEdit.applyQueue.modelAndMode":
    "Você alterou a permissão para {mode} e o modelo para {model}. Aplicar isso também a todas as mensagens na fila?",
  "chat.composerEdit.applyQueue.title": "Aplicar às mensagens na fila?",
  "chat.composerEdit.busy":
    "Aguarde o envio ou upload atual terminar antes de editar.",
  "chat.composerEdit.editingQueueItem": "Editando uma mensagem na fila",
  "chat.composerEdit.editingUserQuery": "Editando sua última mensagem",
  "chat.composerEdit.inComposerHint": "Editando abaixo",
  "chat.composerEdit.invalid.editLockLost":
    "A edição foi liberada em outro dispositivo. Ao enviar, uma nova mensagem será criada.",
  "chat.composerEdit.invalid.notLatest":
    "Esta não é mais a última mensagem. Ao enviar, uma nova mensagem será criada.",
  "chat.composerEdit.invalid.queueItemRemoved":
    "A mensagem não está mais na fila. Ao enviar, uma nova mensagem será criada.",
  "chat.composerEdit.kindMismatch.goal":
    "Uma mensagem de objetivo deve manter o prefixo /goal.",
  "chat.composerEdit.kindMismatch.text":
    "Uma mensagem comum não pode ser transformada em um comando /goal.",
  "chat.composerEdit.lockFailed.generic":
    "Não foi possível editar esta mensagem. Tente novamente.",
  "chat.composerEdit.lockFailed.locked":
    "Esta mensagem está sendo editada em outra janela ou dispositivo.",
  "chat.composerEdit.lockFailed.reserved":
    "Esta mensagem está sendo enviada e não pode ser editada.",
  "chat.composerEdit.saveFailed":
    "Não foi possível salvar a edição. Tente novamente.",
  "chat.composerEdit.switchConfirm": "Descartar e mudar",
  "chat.composerEdit.switchDescription":
    "Mudar para outra mensagem descarta suas edições atuais.",
  "chat.composerEdit.switchTitle": "Descartar edições atuais?",
  "chat.contextCompaction.completed": "Contexto comprimido",
  "chat.contextCompaction.completedAuto": "Contexto comprimido automaticamente",
  "chat.contextCompaction.failed": "Falha ao comprimir o contexto",
  "chat.contextCompaction.interrupted": "Compressão de contexto interrompida",
  "chat.contextCompaction.retry": "Tentar novamente",
  "chat.contextCompaction.retrying":
    "Tentando comprimir o contexto novamente ({attempt}/{maxAttempts})",
  "chat.contextCompaction.skipped":
    "O contexto está atualizado; não é necessário comprimir",
  "chat.contextCompaction.started": "Comprimindo contexto",
  "chat.contextOptimization.completed": "Conversa otimizada",
  "chat.contextOptimization.failed": "Falha na otimização da conversa",
  "chat.contextOptimization.interrupted": "Otimização da conversa interrompida",
  "chat.contextOptimization.skipped":
    "Nenhuma otimização da conversa necessária",
  "chat.contextOptimization.started": "Otimizando a conversa",
  "chat.contextUsage": "Uso de contexto: {used} de {total}",
  "chat.contextUsage.breakdown": "Fontes de contexto",
  "chat.contextUsage.breakdown.mcpTools": "Ferramentas MCP",
  "chat.contextUsage.breakdown.messages": "Mensagens",
  "chat.contextUsage.breakdown.metaUserContext": "Metacontexto",
  "chat.contextUsage.breakdown.skills": "Skills",
  "chat.contextUsage.breakdown.systemPrompt": "Prompt do sistema",
  "chat.contextUsage.breakdown.systemTools": "Ferramentas do sistema",
  "chat.contextUsage.breakdown.toolPrompt": "Prompt de ferramentas",
  "chat.contextUsage.cacheHitRate": "Taxa média de acerto do cache",
  "chat.contextUsage.compress": "Comprimir",
  "chat.contextUsage.compressDescription":
    "Envie {command} para comprimir o contexto atual",
  "chat.contextUsage.title": "Janela de contexto",
  "chat.contextUsageDescription":
    "Texto do prompt, chamadas de ferramentas e respostas compartilham esta janela de contexto.",
  "chat.cuaPermission.openAccessibility":
    "Abrir configurações de Acessibilidade",
  "chat.cuaPermission.openFailed":
    "Não foi possível abrir as permissões de CUA: {error}",
  "chat.cuaPermission.openScreenRecording": "Abrir Gravação de Tela",
  "chat.cuaPermission.opening": "Abrindo...",
  "chat.cuaReadiness.toolsNotLoaded":
    "O Quin Computer Use ainda está sendo preparado — as ferramentas ainda não foram carregadas ({count} carregadas). Conceda as permissões abaixo; as ferramentas aparecerão quando o helper estiver pronto.",
  "chat.cuaReadiness.toolsPreparing":
    "O Quin Computer Use ainda está sendo preparado — as ferramentas ainda não foram carregadas. Conceda as permissões abaixo; as ferramentas aparecerão quando o helper estiver pronto.",
  "chat.draft.suggestedPrompt.createPdf": "Criar um PDF",
  "chat.draft.suggestedPrompt.createPdf.prompt":
    "Crie um documento PDF com base no conteúdo do espaço de trabalho atual.",
  "chat.draft.suggestedPrompt.plugin.documentSkills": "Skills de documentos",
  "chat.draft.suggestedPrompt.plugin.github": "Github",
  "chat.draft.suggestedPrompt.pluginFlow.checking":
    "Verificando o status do plugin…",
  "chat.draft.suggestedPrompt.pluginFlow.confirm": "Confirmar",
  "chat.draft.suggestedPrompt.pluginFlow.enableConfirmation":
    "Ativar plugin {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.enableFailed":
    "Falha ao ativar o plugin",
  "chat.draft.suggestedPrompt.pluginFlow.enableSucceeded":
    "Plugin ativado com sucesso",
  "chat.draft.suggestedPrompt.pluginFlow.enabling": "Ativando o plugin…",
  "chat.draft.suggestedPrompt.pluginFlow.installConfirmation":
    "Instalar plugin {pluginLabel}",
  "chat.draft.suggestedPrompt.pluginFlow.installFailed":
    "Falha na instalação do plugin",
  "chat.draft.suggestedPrompt.pluginFlow.installFailureToast":
    "Não foi possível instalar {pluginLabel}: {error}",
  "chat.draft.suggestedPrompt.pluginFlow.installReturnedEmpty":
    "Nenhum plugin instalado foi retornado",
  "chat.draft.suggestedPrompt.pluginFlow.installSucceeded":
    "Instalação concluída",
  "chat.draft.suggestedPrompt.pluginFlow.installTimedOut":
    "Tempo de instalação esgotado",
  "chat.draft.suggestedPrompt.pluginFlow.installing": "Instalando o plugin…",
  "chat.draft.suggestedPrompt.pluginUnavailable":
    "O plugin {pluginLabel} não está ativado ou instalado",
  "chat.draft.suggestedPrompt.recentCommits":
    "Revisar commits dos últimos 7 dias",
  "chat.draft.suggestedPrompt.recentCommits.prompt":
    "Revise os commits Git dos últimos 7 dias neste espaço de trabalho, resuma as principais alterações e identifique possíveis riscos.",
  "chat.edit.resetConversationAndFiles": "Também redefinir arquivos",
  "chat.edit.resetConversationAndFiles.available":
    "Restaurar os arquivos deste turno, redefinir a conversa e enviar",
  "chat.edit.resetConversationAndFiles.noFiles":
    "Este turno não tem alterações de arquivos reversíveis",
  "chat.edit.resetConversationAndFiles.reverted":
    "As alterações de arquivos deste turno já foram desfeitas",
  "chat.edit.resetConversationAndFiles.running":
    "Aguarde o trabalho atual ser interrompido",
  "chat.edit.resetConversationAndFiles.tooltip":
    "Reverter as alterações de arquivos deste turno ao enviar",
  "chat.edit.resetConversationAndFiles.unavailable":
    "A sessão está em execução ou tem uma solicitação pendente. Você poderá desfazer quando ela terminar.",
  "chat.edit.workspaceConflict.conversationOnly":
    "Redefinir só a conversa e enviar",
  "chat.edit.workspaceConflict.description":
    "Nenhum histórico da conversa foi alterado. Revise os arquivos em conflito ou ignorados e, em seguida, redefina apenas a conversa ou cancele.",
  "chat.edit.workspaceConflict.title":
    "Não foi possível redefinir os arquivos com segurança",
  "chat.elicitation.collapseDialog": "Recolher caixa de diálogo da pergunta",
  "chat.elicitation.collapseQuestion": "Recolher pergunta",
  "chat.elicitation.continue": "Continuar",
  "chat.elicitation.countdownSeconds": "{seconds}s",
  "chat.elicitation.customAnswer": "Resposta personalizada",
  "chat.elicitation.customAnswer.placeholder": "Digite sua resposta...",
  "chat.elicitation.dismiss": "Dispensar",
  "chat.elicitation.expandDialog": "Expandir caixa de diálogo da pergunta",
  "chat.elicitation.expandQuestion": "Expandir pergunta",
  "chat.elicitation.keyboardHint":
    "Use Tab / teclas de seta para escolher e Enter ou Espaço para selecionar",
  "chat.elicitation.nextQuestion": "Próxima pergunta",
  "chat.elicitation.noAnswerProvided": "Nenhuma resposta fornecida",
  "chat.elicitation.noQuestions": "Nenhuma pergunta disponível.",
  "chat.elicitation.planApproval.approve": "Aprovar",
  "chat.elicitation.planApproval.approveDescription":
    "Sair do modo Plano e iniciar a implementação.",
  "chat.elicitation.previousQuestion": "Pergunta anterior",
  "chat.elicitation.review": "Revisar",
  "chat.elicitation.submit": "Enviar",
  "chat.elicitation.title": "Resposta necessária",
  "chat.empty.cliMenu": "Escolher CLI",
  "chat.empty.createWorkspace.error.createFailed":
    "Não foi possível criar o espaço de trabalho.",
  "chat.empty.createWorkspace.error.required":
    "O nome do espaço de trabalho é obrigatório.",
  "chat.empty.createWorkspace.error.separator":
    "O nome do espaço de trabalho não pode conter / ou \\.",
  "chat.empty.createWorkspace.locationHint": "Local: {path}",
  "chat.empty.createWorkspace.placeholder": "Nome do espaço de trabalho",
  "chat.empty.createWorkspace.title": "Criar espaço de trabalho",
  "chat.empty.description": "Inicie uma nova tarefa em {workspace}",
  "chat.empty.description.afterWorkspace": "",
  "chat.empty.description.beforeWorkspace": "Inicie uma nova tarefa em",
  "chat.empty.detachProject": "Remover seleção do projeto atual",
  "chat.empty.greeting.afternoon": "Boa tarde! Deixe o resto comigo.",
  "chat.empty.greeting.evening": "Boa noite, bom trabalho hoje",
  "chat.empty.greeting.lateNight": "Já é tarde — lembre-se de se cuidar.",
  "chat.empty.greeting.morning": "Bom dia, como posso ajudar?",
  "chat.empty.greeting.morningEarly": "Bom dia, pronto quando você estiver",
  "chat.empty.greeting.noon": "Hora do almoço?",
  "chat.empty.greeting.office": "O que você tem para hoje? Deixe comigo.",
  "chat.empty.home": "Pasta pessoal",
  "chat.empty.selectProject": "Selecionar projeto",
  "chat.empty.title": "Iniciar uma conversa",
  "chat.empty.workOutsideProject": "Trabalhar fora de um projeto",
  "chat.empty.workspaceMenu": "Escolher espaço de trabalho",
  "chat.empty.workspaceSearchEmpty": "Nenhum projeto correspondente",
  "chat.empty.workspaceSearchPlaceholder": "Pesquisar projetos ou dispositivos",
  "chat.emptyResult.description":
    "Esta tarefa terminou sem nenhum conteúdo de chat. Ela pode ter sido interrompida antes de o modelo produzir uma resposta.",
  "chat.emptyResult.title": "Nenhuma saída visível",
  "chat.error.action.refreshQuota": "Atualizar cota",
  "chat.error.action.relogin": "Entrar novamente",
  "chat.error.action.retryLater": "Tente novamente mais tarde",
  "chat.error.action.switchModel": "Trocar modelo",
  "chat.error.collapseDetails": "Ocultar detalhes",
  "chat.error.connectionLost": "Conexão com o agente perdida",
  "chat.error.copyFailed": "Falha ao copiar os detalhes do erro: {error}",
  "chat.error.copyFull": "Copiar",
  "chat.error.copyFull.copied": "Detalhes completos do erro copiados",
  "chat.error.copyTraceId": "Copiar TraceID",
  "chat.error.dismiss": "Dispensar erro",
  "chat.error.expandDetails": "Mostrar detalhes",
  "chat.error.feedback": "Relatar problema",
  "chat.error.feedbackOpened": "Feedback aberto com o contexto do erro anexado",
  "chat.error.modelSettings": "Configurações do modelo",
  "chat.error.noAvailableModel":
    "Nenhum modelo disponível. Faça upgrade ou configure um modelo personalizado.",
  "chat.error.processExited":
    "O processo do agente foi encerrado inesperadamente",
  "chat.error.reloginProvider": "Entrar em {provider}",
  "chat.error.retry": "Tentar novamente",
  "chat.error.sendFailed": "Falha ao enviar. Tente novamente mais tarde.",
  "chat.error.setModels": "Configurar",
  "chat.followup.addToQueue": "Adicionar à fila",
  "chat.followup.guideCurrent": "Direcionar execução atual",
  "chat.followup.sendNow": "Enviar agora",
  "chat.generateImage.action": "Gerar imagem",
  "chat.generateImage.cost": "Custo {amount}",
  "chat.generateImage.costUnknown":
    "Custo desconhecido (este provedor não tem preço configurado)",
  "chat.generateImage.count": "Imagens",
  "chat.generateImage.downgraded":
    'Usou o provedor reserva "{provider}" (o anterior falhou; {tried} testados no total).',
  "chat.generateImage.failed":
    "A geração de imagens falhou. Verifique os registros, ou ative a capacidade de geração de imagens no seu provedor.",
  "chat.generateImage.imageReadFailed": "Não foi possível ler a imagem",
  "chat.generateImage.promptLabel": "Prompt",
  "chat.generateImage.promptPlaceholder":
    "Descreva a imagem que você quer. Ex.: um gato cochilando sobre um canvas, aquarela",
  "chat.generateImage.resultLabel": "Resultado",
  "chat.generateImage.submit": "Gerar",
  "chat.generateImage.success": "{count} imagem(ns) gerada(s). {cost}",
  "chat.goal.planModeBlocked":
    "O objetivo não está disponível no modo Plano. Troque de modo para continuar.",
  "chat.goal.runningBlocked":
    "Defina um objetivo após a conclusão da tarefa atual.",
  "chat.goalBanner.label": "Objetivo",
  "chat.goalVerification.cancelled": "Verificação do objetivo interrompida",
  "chat.goalVerification.checking": "Verificando objetivo",
  "chat.goalVerification.complete": "Objetivo concluído, encerrando tarefa",
  "chat.goalVerification.incomplete": "Objetivo incompleto, continuando",
  "chat.goalVerification.openSummary": "Expandir resumo",
  "chat.highspeed.cardExpiredFallback":
    "O cartão Highspeed expirou. O restante deste turno continuará com o modelo original.",
  "chat.highspeed.expiresAt": "O cartão Highspeed expira às {time}",
  "chat.highspeed.generatedBy": "Gerado pelo Highspeed",
  "chat.highspeed.label": "Highspeed",
  "chat.highspeed.modelLocked":
    "O modelo fica bloqueado enquanto o Highspeed estiver ativo",
  "chat.highspeed.originalModel": "Modelo original: {model}",
  "chat.highspeed.remainingTime": "Tempo restante: {time}",
  "chat.highspeed.requestFailedFallback":
    "O Highspeed está temporariamente indisponível. O restante deste turno continuará com o modelo original.",
  "chat.highspeed.savedDuration": "Cerca de {duration} economizados",
  "chat.highspeed.share": "Compartilhar esta execução acelerada",
  "chat.highspeed.shareAction": "Compartilhar",
  "chat.highspeed.shareFailed":
    "Não foi possível compartilhar. Tente novamente mais tarde.",
  "chat.highspeed.statusTag": "HighSpeed",
  "chat.highspeed.viewAction": "Ver",
  "chat.history.duration.day": "d",
  "chat.history.duration.hour": "h",
  "chat.history.duration.minute": "min",
  "chat.history.duration.second": "s",
  "chat.history.loadOlderMessages": "Carregar mensagens anteriores",
  "chat.history.loadingOlderMessages": "Carregando mensagens anteriores...",
  "chat.history.stopped": "Interrompido",
  "chat.history.topicInterrupted": "Interrompido por uma nova mensagem",
  "chat.history.worked": "Concluído",
  "chat.history.workedFor": "Trabalhou por {duration}",
  "chat.history.workingFor": "Trabalhando há {duration}",
  "chat.hooks.label": "Hooks",
  "chat.hooks.source.plugin": "Plugin",
  "chat.hooks.source.project": "Espaço de trabalho",
  "chat.hooks.source.user": "Usuário",
  "chat.hooks.state.blocked": "Bloqueado",
  "chat.hooks.state.cancelled": "Cancelado",
  "chat.hooks.state.completed": "Concluído",
  "chat.hooks.state.failed": "Falhou",
  "chat.hooks.state.running": "Em execução",
  "chat.hooks.state.timedOut": "Tempo esgotado",
  "chat.interactionOrigin.subagent": "Subagente",
  "chat.interactionOrigin.subagent.named": "Subagente · {description}",
  "chat.interactionOrigin.subagent.title":
    "Solicitação do subagente: {agentType}",
  "chat.interactionOrigin.subagent.titleNamed":
    "Solicitação do subagente: {agentType} · {description}",
  "chat.loading.working": "Trabalhando",
  "chat.longRunning.collapse": "Recolher painel de execução longa",
  "chat.longRunning.elapsedMinutesSeconds":
    "Em execução há {minutes}min {seconds}s",
  "chat.longRunning.elapsedSeconds": "Em execução há {seconds}s",
  "chat.longRunning.expand": "Expandir painel de execução longa",
  "chat.mention.back": "Voltar às categorias",
  "chat.mention.category.empty": "Nenhuma categoria de menção disponível",
  "chat.mention.category.files": "Arquivos",
  "chat.mention.category.files.description":
    "Pesquise arquivos do espaço de trabalho e insira uma referência",
  "chat.mention.category.files.searching":
    "Pesquisar “{query}” nos arquivos do espaço de trabalho",
  "chat.mention.category.loading": "Pesquisando...",
  "chat.mention.category.results": "{count} correspondências",
  "chat.mention.emptyResults": "Nenhum resultado de menção correspondente",
  "chat.mention.files.empty": "Nenhum arquivo correspondente",
  "chat.mention.files.title": "Arquivos",
  "chat.mention.plugins.conflict":
    "O nome entra em conflito com outro plugin ativado",
  "chat.mention.plugins.empty": "Nenhum plugin disponível para referência",
  "chat.mention.plugins.title": "Plugins",
  "chat.mention.searchHint":
    "Digite para pesquisar plugins, arquivos ou conversas",
  "chat.mention.searching": "Filtrando: {query}",
  "chat.mention.selectItem": "Escolha um item para inserir no editor",
  "chat.mention.sessions.empty": "Nenhuma sessão recente corresponde",
  "chat.mention.sessions.searchHint": "Digite para pesquisar sessões recentes",
  "chat.mention.sessions.title": "Sessões",
  "chat.mention.skills.empty": "Nenhuma skill correspondente",
  "chat.mention.skills.searchHint": "Digite para pesquisar skills",
  "chat.mention.skills.title": "Skills",
  "chat.mention.subagents.empty": "Nenhum agente correspondente",
  "chat.mention.subagents.title": "Agentes",
  "chat.mention.title": "Mencionar",
  "chat.mention.whiteboards.empty": "Nenhum quadro branco correspondente",
  "chat.mention.whiteboards.strokeCount": "{count} traços",
  "chat.mention.whiteboards.title": "Quadros brancos",
  "chat.message.bodyPreview.loadFull": "Ver mensagem completa",
  "chat.message.bodyPreview.loading": "Carregando...",
  "chat.message.bodyPreview.notice":
    "Esta resposta é grande. Mostrando apenas uma pré-visualização ({previewBytes} / {fullBytes}).",
  "chat.message.bodyPreview.retry": "Falha ao carregar, tentar novamente",
  "chat.message.collapse": "Recolher",
  "chat.message.copy": "Copiar",
  "chat.message.copy.copied": "Copiado",
  "chat.message.copy.requiresFull":
    "Carregue a mensagem completa antes de copiar",
  "chat.message.dislike": "Não curtir",
  "chat.message.disliked": "Não curtido",
  "chat.message.edit": "Editar",
  "chat.message.expand": "Expandir",
  "chat.message.fork": "Bifurcar",
  "chat.message.fork.derivedFrom": "Bifurcada de uma conversa",
  "chat.message.fork.derivedFromMissing":
    "Bifurcada de uma conversa antiga (informações de rastreamento perdidas)",
  "chat.message.fork.failed": "Não foi possível bifurcar a sessão: {error}",
  "chat.message.fork.here": "Bifurcar na pasta atual",
  "chat.message.fork.hereWorktree": "Bifurcar na worktree atual",
  "chat.message.fork.noCheckpoint": "Checkpoint de bifurcação não encontrado",
  "chat.message.fork.parentMissing": "A conversa de origem não existe mais",
  "chat.message.fork.targetMessageMissing":
    "A mensagem de origem não existe mais na conversa",
  "chat.message.fork.toWorktree": "Bifurcar em uma nova worktree",
  "chat.message.fork.toWorktreeHint": "Inclui alterações não confirmadas",
  "chat.message.fork.unavailable": "Bifurque após a tarefa terminar",
  "chat.message.fork.unsupported":
    "O agente atual ainda não oferece suporte à bifurcação",
  "chat.message.fork.worktreeUnsupported":
    "Não compatível com esta versão do agente",
  "chat.message.forking": "Bifurcando...",
  "chat.message.like": "Curtir",
  "chat.message.liked": "Curtido",
  "chat.message.link.openInQuin": "Abrir no Quin Work",
  "chat.message.mailbox.from": "Nova mensagem de {sessionId}",
  "chat.message.restore": "Restaurar",
  "chat.message.retry": "Tentar novamente",
  "chat.message.sentByScheduledTask": "Enviada por tarefa agendada",
  "chat.message.time.yesterday": "Ontem {time}",
  "chat.message.toolSlice.loadMore": "Carregar mais chamadas de ferramenta",
  "chat.message.toolSlice.loading": "Carregando...",
  "chat.message.toolSlice.notice":
    "Mostrando {shown} / {total} chamadas de ferramenta.",
  "chat.message.toolSlice.retry": "Falha ao carregar, tentar novamente",
  "chat.message.toolSnapshot.loadAll":
    "Carregar todos os dados das ferramentas",
  "chat.message.toolSnapshot.loading": "Carregando...",
  "chat.message.toolSnapshot.notice":
    "{toolCount} chamadas de ferramenta ({fullBytes}) no total, pré-visualização de {previewBytes}.",
  "chat.message.toolSnapshot.retry": "Falha ao carregar, tentar novamente",
  "chat.message.turnSteer.guided": "Conversa direcionada",
  "chat.message.turnSteer.pending":
    "Aguardando para direcionar a execução atual…",
  "chat.modelChange.switched": "Modelo alterado {from} → {to}",
  "chat.modelChange.using": "Usando {model}",
  "chat.modelChangeNotice.changed": "Alterado de {fromModel} para {toModel}",
  "chat.modelSwitch.contextWindowGuard.compress": "Comprimir",
  "chat.modelSwitch.contextWindowGuard.description":
    "Esta conversa usou {used} tokens, o que excede o contexto disponível de {target} tokens do {modelName} após reservar a saída máxima.\nComprima primeiro a conversa atual com o modelo atual. Se o contexto comprimido couber, o Quin continuará a troca de modelo.",
  "chat.modelSwitch.contextWindowGuard.runningBlocked":
    "Esta conversa usou mais contexto do que o disponível no modelo de destino após reservar a saída máxima. A conversa precisa ser comprimida antes de trocar de modelo, mas a tarefa atual ainda está em execução e a compressão de contexto não pode ser feita agora. Aguarde a conclusão da tarefa e tente trocar de modelo novamente.",
  "chat.modelSwitch.contextWindowGuard.stillTooLarge":
    "Após a compressão, o contexto usado por esta conversa ainda é maior do que o contexto disponível no modelo de destino após reservar a saída máxima. A troca de modelo foi cancelada.",
  "chat.modelSwitch.contextWindowGuard.title":
    "Comprima o contexto antes de trocar de modelo",
  "chat.officeSuggestions.closeDescription":
    "Você pode reativá-las nas Configurações.",
  "chat.officeSuggestions.closeError":
    "Não foi possível desativar as sugestões. Tente novamente.",
  "chat.officeSuggestions.closeTitle": "Desativar sugestões de tarefas?",
  "chat.officeSuggestions.refresh": "Mostrar mais",
  "chat.officeSuggestions.saveError":
    "Não foi possível salvar as configurações de sugestões. Tente novamente.",
  "chat.officeSuggestions.setting": "Sugestões proativas de tarefas",
  "chat.officeSuggestions.settingDescription":
    "Disponível apenas no modo escritório.",
  "chat.pendingCommand.discarded":
    "Uma entrada enviada antes da reinicialização da CLI não chegou à conversa. Confirme se deseja enviá-la novamente.",
  "chat.pendingCommand.dismiss": "Mais tarde",
  "chat.pendingCommand.resend": "Enviar novamente",
  "chat.permission.allowAlways.description.command":
    "Não perguntar novamente para o mesmo comando",
  "chat.permission.allowAlways.description.file":
    "Não perguntar novamente para a mesma operação de arquivo",
  "chat.permission.allowAlways.description.generic":
    "Não perguntar novamente para a mesma solicitação de permissão",
  "chat.permission.allowAndSwitch": "Permitir e mudar para {mode}",
  "chat.permission.allowCommand": "Sempre permitir este comando",
  "chat.permission.allowCommand.description":
    "Não perguntar novamente para comandos correspondentes neste projeto",
  "chat.permission.allowForProject": "Sempre permitir neste projeto",
  "chat.permission.allowForSession": "Permitir nesta sessão",
  "chat.permission.allowOnce.description": "Permitir somente desta vez",
  "chat.permission.approve": "Permitir",
  "chat.permission.approveAlways": "Sempre permitir",
  "chat.permission.awaitingApproval": "Aguardando aprovação",
  "chat.permission.cua.allowForProject":
    "Sempre permitir o Computer Use neste projeto",
  "chat.permission.cua.allowForProject.description":
    "Não perguntar novamente para ações oficiais do Computer Use neste projeto",
  "chat.permission.deny": "Negar",
  "chat.permission.denyAlways": "Sempre negar",
  "chat.permission.denyAlways.description.command":
    "Sempre rejeitar o mesmo comando no futuro",
  "chat.permission.denyAlways.description.file":
    "Sempre rejeitar a mesma operação de arquivo no futuro",
  "chat.permission.denyAlways.description.generic":
    "Sempre rejeitar a mesma solicitação de permissão no futuro",
  "chat.permission.denyOnce.description": "Rejeitar por enquanto",
  "chat.permission.feedback.ariaLabel":
    "Feedback opcional para o modelo ao negar",
  "chat.permission.feedback.placeholder":
    "Diga ao modelo o que fazer em vez disso...",
  "chat.permission.fileChange.add": "Criar",
  "chat.permission.fileChange.addMany": "Cria {count} arquivos",
  "chat.permission.fileChange.mixedMany": "Atualizar {count} arquivos",
  "chat.permission.fileChange.update": "Editar",
  "chat.permission.fileChange.updateMany": "Atualiza {count} arquivos",
  "chat.permission.files": "Arquivos",
  "chat.permission.fullAccess": "Acesso total",
  "chat.permission.fullAccess.description":
    "Conceder acesso total ao agente sem novas confirmações.",
  "chat.permission.keyboardHint":
    "Use Tab / teclas de seta para escolher e pressione Enter para confirmar",
  "chat.permission.responseFailed":
    "A aprovação não foi concluída. Tente novamente.",
  "chat.permission.scope.commandPrefix": "Prefixo do comando",
  "chat.permission.scope.exactCommand": "Somente este comando exato",
  "chat.permission.switchAction": "Permitir e mudar para",
  "chat.permission.switchMode.placeholder": "Plano de implementação",
  "chat.permission.switchProjectHint":
    "Novas sessões neste projeto também usarão este modo.",
  "chat.permission.title": "Permissão necessária",
  "chat.permission.workflow.allowForSession": "Sempre permitir nesta sessão",
  "chat.permission.workflow.allowForSession.adjusted":
    "Esta execução usa as configurações ajustadas; as próximas não pedirão confirmação e usarão as próprias configurações",
  "chat.permission.workflow.allowForSession.description":
    "Não perguntar novamente sobre fluxos de trabalho nesta sessão",
  "chat.permission.workflow.allowOnce.adjusted":
    "Executar uma vez com as configurações ajustadas",
  "chat.permission.workflow.amend.title": "Ajustar este fluxo de trabalho?",
  "chat.permission.workflow.amends": "Ajusta a execução",
  "chat.permission.workflow.amends.running":
    "ainda em execução, será interrompida",
  "chat.permission.workflow.amends.scriptUnchanged": "script inalterado",
  "chat.permission.workflow.hideScript": "Ocultar script completo",
  "chat.permission.workflow.hole.title": "Preencher esta lacuna?",
  "chat.permission.workflow.holes.label": "Lacunas",
  "chat.permission.workflow.holes.note":
    "A execução pausa em uma lacuna até que o agente a preencha.",
  "chat.permission.workflow.maxConcurrency":
    "No máximo {count} subagentes ao mesmo tempo",
  "chat.permission.workflow.refine": "Refinar",
  "chat.permission.workflow.refine.placeholder":
    "Descreva como o fluxo de trabalho deve mudar…",
  "chat.permission.workflow.save.args": "Argumentos",
  "chat.permission.workflow.save.args.default": "Padrão",
  "chat.permission.workflow.save.args.name": "Nome",
  "chat.permission.workflow.save.args.required": "Obrigatório",
  "chat.permission.workflow.save.args.requiredNo": "Opcional",
  "chat.permission.workflow.save.args.requiredYes": "Obrigatório",
  "chat.permission.workflow.save.args.type": "Tipo",
  "chat.permission.workflow.save.description": "Descrição",
  "chat.permission.workflow.save.overwriteHint":
    "Já existe um fluxo de trabalho com este nome neste caminho. Salvar substituirá o arquivo inteiro.",
  "chat.permission.workflow.save.overwriteTitle":
    "Substituir o fluxo de trabalho salvo existente?",
  "chat.permission.workflow.save.path": "Caminho",
  "chat.permission.workflow.save.title":
    "Salvar este fluxo de trabalho no projeto?",
  "chat.permission.workflow.save.whenToUse": "Quando usar",
  "chat.permission.workflow.saved.args": "Argumentos",
  "chat.permission.workflow.saved.badge": "Fluxo de trabalho salvo",
  "chat.permission.workflow.saved.scope.project": "projeto",
  "chat.permission.workflow.settings.limit.lead": "No máximo",
  "chat.permission.workflow.settings.limit.none": "sem limite próprio",
  "chat.permission.workflow.settings.limit.trail": "subagentes ao mesmo tempo",
  "chat.permission.workflow.settings.model.lead": "Subagentes executam em",
  "chat.permission.workflow.settings.model.leadDefault":
    "Por padrão, subagentes executam em",
  "chat.permission.workflow.settings.model.noCatalog":
    "Subagentes permanecem no modelo da sessão",
  "chat.permission.workflow.settings.model.noCatalogDefault":
    "Por padrão, subagentes permanecem no modelo da sessão",
  "chat.permission.workflow.settings.model.noCatalogReason":
    "este agente não tem catálogo de modelos",
  "chat.permission.workflow.settings.reset": "Voltar ao valor proposto",
  "chat.permission.workflow.settings.was": "era {value}",
  "chat.permission.workflow.showScript": "Mostrar script completo",
  "chat.permission.workflow.subagentModel": "Subagentes executam em {model}",
  "chat.permission.workflow.subagentModelDefault":
    "Por padrão, subagentes executam em {model}",
  "chat.permission.workflow.title": "Executar este fluxo de trabalho?",
  "chat.placeholder.followUpAsk": "Peça alterações adicionais",
  "chat.placeholder.followUpQueue":
    "Continue digitando para enfileirar alterações adicionais",
  "chat.placeholder.loading": "Inicializando tarefa...",
  "chat.placeholder.newTask":
    "Pergunte qualquer coisa ao Quin, @ para adicionar contexto, / para comandos ou recursos",
  "chat.placeholder.newTaskMobile": "Pergunte qualquer coisa ao Quin…",
  "chat.plan.attachmentsBlocked":
    "O atalho /plan só aceita texto por enquanto. Remova os anexos ou o contexto e tente novamente.",
  "chat.plan.removeMarker": "Remover o Plano do próximo envio",
  "chat.planUsage.contextDetail": "{used} / {total}",
  "chat.planUsage.contextWindow": "Janela de contexto atual",
  "chat.planUsage.noPlan":
    "Nenhum Coding Plan ativo foi encontrado para esta conta. Confirme se a conta conectada tem uma assinatura.",
  "chat.planUsage.noQuotaLimits":
    "Nenhuma cota do Coding Plan foi encontrada. Confirme se a conta conectada tem um Coding Plan ativo.",
  "chat.planUsage.open": "Detalhes",
  "chat.planUsage.promptPool": "Pool de prompts de 5 horas",
  "chat.planUsage.promptReset": "Redefine {time}",
  "chat.planUsage.providerFallback": "Provedor atual",
  "chat.planUsage.title": "Uso do plano",
  "chat.planUsage.titleWithPlan": "Uso do plano {plan}",
  "chat.planUsage.toolQuota": "Uso mensal de MCP / ferramentas",
  "chat.planUsage.toolRemaining":
    "{remaining} / {total} restantes · redefine {time}",
  "chat.planUsage.toolUsed": "{used} / {total} usados · redefine {time}",
  "chat.planUsage.weeklyQuota": "Cota semanal",
  "chat.planUsage.weeklyReset": "Redefine {time}",
  "chat.plugins.browseMarketplace": "Explorar marketplace de plugins",
  "chat.plugins.loadError":
    "Não foi possível carregar os plugins. Reabra o menu para tentar novamente.",
  "chat.pptxElements.many": "{count} elementos de slide",
  "chat.pptxElements.one": "1 elemento de slide",
  "chat.pptxElements.previewFileMissing":
    "A apresentação referenciada não existe mais.",
  "chat.pptxElements.previewPageMissing":
    "O slide {pageNumber} não existe mais. A apresentação foi aberta no lugar dele.",
  "chat.pptxElements.previewScopeUnavailable":
    "Esta referência de apresentação não está disponível no espaço de trabalho atual.",
  "chat.pptxElements.previewSourceChanged":
    "A apresentação foi alterada. O slide {pageNumber} foi aberto, mas o conteúdo pode estar diferente.",
  "chat.pptxElements.remove": "Remover elemento de slide",
  "chat.preparing": "Preparando...",
  "chat.previewCards.audio": "Áudio",
  "chat.previewCards.docx": "Documento · DOCX",
  "chat.previewCards.htmlWebsite": "Site · HTML",
  "chat.previewCards.markdown": "Documento · MD",
  "chat.previewCards.noOpenApps": "Nenhum app encontrado",
  "chat.previewCards.openCard": "Abrir {title}",
  "chat.previewCards.openDefaultApp": "Abrir com o app padrão",
  "chat.previewCards.openExternal": "Abrir no navegador",
  "chat.previewCards.openExternalFailed":
    "Não foi possível abrir este arquivo no navegador",
  "chat.previewCards.pdf": "Documento · PDF",
  "chat.previewCards.pptx": "Apresentação · PPTX",
  "chat.previewCards.text": "Texto · TXT",
  "chat.previewCards.video": "Vídeo",
  "chat.previewCards.website": "Site",
  "chat.previewCards.xlsx": "Planilha · XLSX",
  "chat.promptEnhance.cancel": "Cancelar aprimoramento",
  "chat.promptEnhance.cancelDescription":
    "Clique novamente para cancelar o aprimoramento de prompt atual.",
  "chat.promptEnhance.cancelled": "Aprimoramento de prompt cancelado",
  "chat.promptEnhance.description":
    "Refine o rascunho atual com a configuração de modelo selecionada.",
  "chat.promptEnhance.empty": "Digite um prompt antes de aprimorá-lo",
  "chat.promptEnhance.error": "Falha ao aprimorar o prompt. Tente novamente.",
  "chat.promptEnhance.errorWithDetail": "Falha ao aprimorar o prompt: {error}",
  "chat.promptEnhance.title": "Aprimorar prompt",
  "chat.promptEnhance.unsupported":
    "O modelo selecionado não oferece no momento uma configuração de aprimoramento direta.",
  "chat.promptPolish.cancel": "Cancelar",
  "chat.promptPolish.disabled.empty":
    "Digite uma instrução antes de otimizar o prompt",
  "chat.promptPolish.disabled.structured":
    "O conteúdo inclui elementos estruturados que ainda não são aceitos",
  "chat.promptPolish.disabled.template":
    "Entradas de modelo não aceitam otimização de prompt",
  "chat.promptPolish.failed.detail": "Falha ao otimizar o prompt: {detail}",
  "chat.promptPolish.failed.generic":
    "Falha ao otimizar o prompt. O texto original foi restaurado. Você pode enviá-lo diretamente",
  "chat.promptPolish.loading": "Otimizando...",
  "chat.promptPolish.title": "Otimizar prompt",
  "chat.promptPolish.undo": "Desfazer a geração",
  "chat.queue.drag": "Arraste para reordenar",
  "chat.queue.edit": "Editar",
  "chat.queue.editDraftConflict":
    "Envie ou limpe o rascunho atual antes de editar uma mensagem na fila.",
  "chat.queue.editLockedByOther":
    "Sendo editada em outra janela ou dispositivo",
  "chat.queue.editRestoreFailed":
    "Não foi possível devolver a mensagem da fila ao editor. Tente novamente.",
  "chat.queue.enqueue": "Enfileirar mensagem",
  "chat.queue.enqueue.description":
    "Coloque o rascunho atual na fila e envie-o automaticamente quando a resposta atual terminar.",
  "chat.queue.paused.error": "A fila foi pausada porque a resposta falhou",
  "chat.queue.paused.generic": "A fila está pausada",
  "chat.queue.paused.stopped":
    "A fila foi pausada porque você interrompeu a resposta atual",
  "chat.queue.releaseEdit": "Liberar",
  "chat.queue.remove": "Remover mensagem da fila",
  "chat.queue.resume": "Continuar",
  "chat.queue.resume.description":
    "Continuar enviando os itens da fila em ordem",
  "chat.queue.runNow": "Executar agora",
  "chat.queue.sendConfirm.clear": "Limpar fila",
  "chat.queue.sendConfirm.description":
    "Você está prestes a enviar uma mensagem. Limpar as {count} mensagens enfileiradas anteriormente?",
  "chat.queue.sendConfirm.keep": "Enviar mensagem",
  "chat.queue.sendConfirm.title": "Enviar mensagem?",
  "chat.queue.sendNow": "Direcionar",
  "chat.queue.title": "Mensagens na fila ({count})",
  "chat.queue.turnSteer.steering": "Direcionando a conversa",
  "chat.quickTask.bugfix": "Corrigir erros",
  "chat.quickTask.bugfix.prompt":
    "Investigue os erros atuais do projeto e corrija-os.",
  "chat.quickTask.ppt": "Apresentação em PPT",
  "chat.quickTask.ppt.prompt": "Ajude-me a criar uma apresentação em PPT.",
  "chat.quickTask.scheduled": "Tarefa agendada",
  "chat.quickTask.scheduled.prompt":
    "Crie uma tarefa agendada que roda automaticamente no horário que eu definir.",
  "chat.quickTask.weeklyReport": "Relatório semanal",
  "chat.quickTask.weeklyReport.prompt":
    "Resuma o progresso desta semana em um relatório semanal.",
  "chat.quota.action.refresh": "Atualizar cota",
  "chat.quota.action.renew": "Renovar",
  "chat.quota.action.switchModel": "Trocar modelo",
  "chat.quota.action.switchProvider": "Trocar provedor",
  "chat.quota.action.upgrade": "Fazer upgrade",
  "chat.quota.mcp.codingPlanRequired":
    'Sem cota do Quin MCP "{server}". Entre ou assine um Coding Plan para usá-lo.',
  "chat.quota.mcp.quotaExhausted":
    'O Quin MCP "{server}" usou toda a cota de hoje. Ela será redefinida amanhã.',
  "chat.quota.providerLimited":
    "A cota da conta atual ou o limite do plano foi atingido. Faça upgrade ou ajuste o plano para continuar.",
  "chat.quota.startPlan.bucketActivityLow":
    "{model} tem {percent} da cota promocional restante ({remaining} tokens).",
  "chat.quota.startPlan.bucketDailyLow":
    "{model} tem {percent} da cota diária restante ({remaining} tokens).",
  "chat.quota.startPlan.concurrentLimit":
    "O sistema está ocupado. Troque de modelo, mude para uma assinatura do Coding Plan ou tente novamente mais tarde.",
  "chat.quota.startPlan.concurrentLimit.retryExhausted":
    "O sistema está ocupado e as novas tentativas automáticas atingiram o limite máximo. Tente novamente mais tarde ou mude para uma assinatura do Coding Plan.",
  "chat.quota.startPlan.concurrentLimit.switchModel":
    "O limite de solicitações simultâneas do modelo atual foi atingido. Troque de modelo para continuar a tarefa atual.",
  "chat.quota.startPlan.dailyExhausted":
    "Sua cota do Plano Start foi usada. Mude para uma assinatura do Coding Plan ou aguarde a cota ser redefinida.",
  "chat.quota.startPlan.modelExhausted":
    "Toda a cota disponível para {model} foi usada. Troque para outro modelo ou para uma assinatura do Coding Plan.",
  "chat.quota.startPlan.modelVeryLow":
    "{model} tem {percent} da cota do plano restante ({remaining} tokens).",
  "chat.readAloud.error.failed":
    "A leitura em voz alta falhou. Verifique se algum provedor de modelos tem a capacidade “síntese de fala” ativada nas configurações.",
  "chat.readAloud.error.playback":
    "A reprodução falhou — pode não haver nenhum dispositivo de saída de áudio disponível.",
  "chat.readAloud.error.tooLarge":
    "O áudio sintetizado é grande demais; leia em partes menores.",
  "chat.readAloud.error.tooLong":
    "Esta parte é longa demais para ler de uma vez; leia em partes menores.",
  "chat.readAloud.progress": "Parte {index}/{count}",
  "chat.readAloud.start": "Ler em voz alta",
  "chat.readAloud.stop": "Parar a leitura",
  "chat.reasoning.durationFewSeconds": "alguns segundos",
  "chat.reasoning.durationSeconds": "{seconds} segundos",
  "chat.reasoning.thinking": "Pensando",
  "chat.reasoning.thought": "Pensou",
  "chat.remoteGenerating": "Outro dispositivo está enviando uma mensagem...",
  "chat.rewind.conflictConfirm":
    "Estes arquivos foram alterados fora deste turno. Forçar a reversão pode gerar conflitos:\n\n{paths}",
  "chat.row.unreadable":
    "Esta mensagem vem de uma versão mais recente do Quin Work e não pode ser exibida aqui.",
  "chat.runtimeExit.dismiss": "Dispensar",
  "chat.runtimeExit.generic":
    "O runtime em segundo plano foi encerrado inesperadamente. As tarefas e os subagentes em execução foram interrompidos.",
  "chat.runtimeExit.outOfMemory":
    "O runtime em segundo plano foi encerrado inesperadamente porque o sistema ficou sem memória. Outro programa pode estar usando muita memória. As tarefas e os subagentes em execução foram interrompidos.",
  "chat.scrollToBottom": "Rolar até o final",
  "chat.selections.addToTask": "Adicionar ao chat",
  "chat.selections.askInSideChat": "Adicionar na conversa paralela",
  "chat.selections.comment": "Anotar",
  "chat.selections.count": "{count} anotações",
  "chat.selections.file": "{name} · Seleção",
  "chat.selections.limit.single":
    "Uma anotação pode citar no máximo 8.000 caracteres.",
  "chat.selections.limit.total":
    "As anotações podem citar no máximo 16.000 caracteres no total.",
  "chat.selections.mixedCount": "{count} seleções",
  "chat.selections.previewSideBlocked":
    "Resolva primeiro as solicitações pendentes na tarefa principal ou na conversa paralela.",
  "chat.selections.previewSideUnavailable":
    "Use uma tarefa principal editável que ofereça suporte a conversas paralelas.",
  "chat.selections.remove": "Excluir anotação",
  "chat.selections.sideBlocked":
    "Resolva a solicitação da conversa paralela antes de adicionar outra seleção.",
  "chat.selections.type.assistant": "Mensagem do assistente",
  "chat.selections.type.reasoning": "Raciocínio",
  "chat.selections.type.tool": "Resultado da ferramenta",
  "chat.selections.type.user": "Mensagem do usuário",
  "chat.send": "Enviar",
  "chat.send.description": "Enviar o texto e os anexos atuais.",
  "chat.slash.app.side.description": "Abrir uma nova conversa paralela",
  "chat.slash.builtin.compact.description": "Compacta a conversa atual com instruções opcionais.",
  "chat.slash.builtin.dwf.description": "Lista, cancela ou retoma execuções de fluxos de trabalho dinâmicos.",
  "chat.slash.builtin.effort.description": "Mostra ou alterna o esforço de raciocínio da sessão atual.",
  "chat.slash.builtin.expert.description": "Executa ou gerencia o fluxo de trabalho especialista.",
  "chat.slash.builtin.fork.description": "Cria uma nova sessão a partir de um checkpoint do espaço de trabalho.",
  "chat.slash.builtin.goal.description": "Mostra ou define a meta da sessão atual.",
  "chat.slash.builtin.help.description": "Mostra a ajuda deste comando de barra.",
  "chat.slash.builtin.init.description": "Cria ou atualiza as instruções AGENTS.md do espaço de trabalho.",
  "chat.slash.builtin.locale.description": "Mostra ou alterna o idioma da interface.",
  "chat.slash.builtin.login.description": "Configura um provedor Coding Plan.",
  "chat.slash.builtin.logout.description": "Remove as credenciais de login compartilhadas do Z.ai.",
  "chat.slash.builtin.mcp.description": "Mostra ou gerencia os servidores MCP configurados.",
  "chat.slash.builtin.mode.description": "Mostra ou alterna o modo de permissão atual.",
  "chat.slash.builtin.model.description": "Mostra ou alterna o modelo da sessão atual.",
  "chat.slash.builtin.new.description": "Inicia uma nova sessão na TUI.",
  "chat.slash.builtin.plan.description": "Muda para o modo Plan e, opcionalmente, envia uma tarefa.",
  "chat.slash.builtin.plugins.description": "Abre o gerenciador de plugins.",
  "chat.slash.builtin.resume.description": "Retoma uma sessão salva.",
  "chat.slash.builtin.rewind.description": "Inspeciona ou restaura checkpoints do espaço de trabalho.",
  "chat.slash.builtin.skill.description": "Lista habilidades ou força o próximo prompt a carregar uma.",
  "chat.slash.builtin.workflow.description": "Projeta e inicia um fluxo de trabalho dinâmico para uma tarefa.",
  "chat.slash.commands.title": "Comandos",
  "chat.slash.emptyResults": "Nenhum comando de barra correspondente",
  "chat.slash.emptyUnavailable":
    "Nenhum comando de barra foi disponibilizado para a sessão atual do Quin Agent",
  "chat.slash.searchHint": "Digite para pesquisar comandos, skills ou agentes",
  "chat.slash.skills.empty": "Nenhuma skill correspondente",
  "chat.slash.skills.title": "Skills",
  "chat.slash.subagents.empty": "Nenhum agente correspondente",
  "chat.slash.subagents.title": "Agentes",
  "chat.slash.title": "Comandos e recursos",
  "chat.statusPanel.agents": "Agentes",
  "chat.statusPanel.branch": "Branch",
  "chat.statusPanel.changes": "Alterações",
  "chat.statusPanel.clean": "Limpo",
  "chat.statusPanel.commitPush": "Commit / Push",
  "chat.statusPanel.endedAgents": "Encerrados",
  "chat.statusPanel.endedWorkflows": "Fluxos de trabalho encerrados",
  "chat.statusPanel.environment": "Ferramentas Git",
  "chat.statusPanel.goal": "Objetivo",
  "chat.statusPanel.openPlan": "Abrir o plano: {title}",
  "chat.statusPanel.planFallback": "Plano",
  "chat.statusPanel.runningAgentsValue": "{count} em execução",
  "chat.statusPanel.runningAgentsValuePlural": "{count} em execução",
  "chat.statusPanel.runningStatusValue": "{count} em segundo plano",
  "chat.statusPanel.runningStatusValuePlural": "{count} em segundo plano",
  "chat.statusPanel.runningStop": "Parar",
  "chat.statusPanel.sessionPlans": "Planos",
  "chat.statusPanel.terminals": "Terminais",
  "chat.statusPanel.todo": "Progresso",
  "chat.statusPanel.todoCompletedExpanded": "Ocultar {count} concluídos",
  "chat.statusPanel.todoCompletedFold": "{count} concluídos",
  "chat.statusPanel.todoEarlierFold": "{count} anteriores",
  "chat.statusPanel.todoLaterFold": "{count} seguintes",
  "chat.statusPanel.todoWaitingExpanded": "Ocultar {count} pendentes",
  "chat.statusPanel.todoWaitingFold": "{count} pendentes",
  "chat.statusPanel.workflows": "Fluxos de trabalho",
  "chat.statusPanel.workflowsLive": "{count} em execução",
  "chat.stop": "Parar",
  "chat.stop.description":
    "Interrompe apenas a resposta atual. As mensagens na fila ficam retidas até você continuá-las.",
  "chat.stop.short": "Parar",
  "chat.summaryGroup.change.completed.label": "Alterado",
  "chat.summaryGroup.change.completed.one": "{count} arquivo alterado",
  "chat.summaryGroup.change.completed.other": "{count} arquivos alterados",
  "chat.summaryGroup.change.label": "Alterar",
  "chat.summaryGroup.change.one": "Alterar {count} arquivo",
  "chat.summaryGroup.change.other": "Alterar {count} arquivos",
  "chat.summaryGroup.explore.completed.one": "{count} item explorado",
  "chat.summaryGroup.explore.completed.other": "{count} itens explorados",
  "chat.summaryGroup.explore.one": "Explorar {count} item",
  "chat.summaryGroup.explore.other": "Explorar {count} itens",
  "chat.summaryGroup.reasoning": "Raciocínio",
  "chat.summaryGroup.run.completed.one": "{count} comando executado",
  "chat.summaryGroup.run.completed.other": "{count} comandos executados",
  "chat.summaryGroup.run.one": "Executar {count} comando",
  "chat.summaryGroup.run.other": "Executar {count} comandos",
  "chat.summaryGroup.separator": ", ",
  "chat.summaryGroup.unresolved.completed.one":
    "Alterado {count} vez (caminho desconhecido)",
  "chat.summaryGroup.unresolved.completed.other":
    "Alterado {count} vezes (caminho desconhecido)",
  "chat.summaryGroup.unresolved.one":
    "Alterar {count} vez (caminho desconhecido)",
  "chat.summaryGroup.unresolved.other":
    "Alterar {count} vezes (caminho desconhecido)",
  "chat.summaryPanel.displayMode": "Modo de exibição do painel de status",
  "chat.summaryPanel.displayModeAuto": "Expandir automaticamente",
  "chat.summaryPanel.displayModeCollapsed": "Sempre recolhido",
  "chat.summaryPanel.displayModeExpanded": "Sempre expandido",
  "chat.summaryPanel.duration.hours": "h",
  "chat.summaryPanel.duration.minutes": "min",
  "chat.summaryPanel.duration.seconds": "s",
  "chat.summaryPanel.goalIterationValue": "Iteração {count}",
  "chat.summaryPanel.openRunningSubagentSession": "Abrir sessão do subagente",
  "chat.summaryPanel.runningBackgroundTasks":
    "Tarefas em segundo plano em execução",
  "chat.summaryPanel.runningBackgroundTasksMiniValue":
    "{count} em segundo plano",
  "chat.summaryPanel.runningBackgroundTasksMiniValuePlural":
    "{count} em segundo plano",
  "chat.summaryPanel.showMini": "Recolher para cápsula",
  "chat.summaryPanel.showPanel": "Expandir o status",
  "chat.summaryPanel.stopRunningBackgroundTask":
    "Parar tarefa em segundo plano em execução",
  "chat.summaryPanel.title": "Status",
  "chat.summaryPanel.todoGoalIterationGroup": "Iteração {count}",
  "chat.summaryPanel.todoSessionGroup": "Sessão",
  "chat.target.clear": "Limpar objetivo",
  "chat.target.pause": "Pausar",
  "chat.target.resume": "Retomar",
  "chat.target.status.active": "Ativo",
  "chat.target.status.budget_limited": "Orçamento limitado",
  "chat.target.status.complete": "Concluído",
  "chat.target.status.paused": "Pausado",
  "chat.target.title": "Objetivo",
  "chat.toolCall.agent.backgroundActivity": "Atividade",
  "chat.toolCall.agent.backgroundActivityReceived":
    "Saída do subagente recebida",
  "chat.toolCall.agent.backgroundActivityRunningWaiting":
    "Executando em segundo plano, aguardando saída",
  "chat.toolCall.agent.backgroundActivityStreaming":
    "Executando em segundo plano, sincronizando saída",
  "chat.toolCall.agent.backgroundActivityWaiting":
    "Aguardando saída do subagente",
  "chat.toolCall.agent.backgroundLaunch": "Iniciar",
  "chat.toolCall.agent.backgroundLaunchFailed": "Falha ao iniciar",
  "chat.toolCall.agent.backgroundLaunched": "Iniciado",
  "chat.toolCall.agent.backgroundLaunching": "Iniciando",
  "chat.toolCall.agent.backgroundProcess":
    "Processo do agente em segundo plano",
  "chat.toolCall.agent.fallback": "Subagente",
  "chat.toolCall.agent.label": "Subagente",
  "chat.toolCall.agent.openInSidePane": "Abrir no painel lateral",
  "chat.toolCall.agent.output": "Saída do subagente",
  "chat.toolCall.agent.output.empty": "Nenhuma saída ainda",
  "chat.toolCall.agent.output.error": "Falha na sincronização: {error}",
  "chat.toolCall.agent.output.hiddenRows":
    "{count} linhas anteriores omitidas; abra a visualização dividida para ver a saída completa",
  "chat.toolCall.agent.output.recentRows":
    "Últimas {visible} linhas / {total} no total",
  "chat.toolCall.agent.output.syncing": "Sincronizando",
  "chat.toolCall.agent.outputFile": "Arquivo de saída",
  "chat.toolCall.agent.prompt": "Prompt",
  "chat.toolCall.agent.thought": "Raciocínio do subagente",
  "chat.toolCall.changesGroup.file.one": "{count} arquivo",
  "chat.toolCall.changesGroup.file.other": "{count} arquivos",
  "chat.toolCall.changesGroup.label": "Alterações",
  "chat.toolCall.changesGroup.tool.one": "{count} ferramenta",
  "chat.toolCall.changesGroup.tool.other": "{count} ferramentas",
  "chat.toolCall.childCount": "{count} ferramentas filhas",
  "chat.toolCall.collapseDetails": "Recolher detalhes da ferramenta",
  "chat.toolCall.copyError": "Copiar",
  "chat.toolCall.copyError.copied": "Copiado",
  "chat.toolCall.cua.appName": "Computer Use",
  "chat.toolCall.cua.clickElement": "Clicar no elemento #{index}",
  "chat.toolCall.cua.clickElementFailed":
    "Falha ao clicar no elemento #{index}",
  "chat.toolCall.cua.clickTarget": "Clicar em {target}",
  "chat.toolCall.cua.clickTargetFailed": "Falha ao clicar em {target}",
  "chat.toolCall.cua.default": "Usar Computer Use",
  "chat.toolCall.cua.details.accessIncomplete":
    "As permissões do Computer Use estão incompletas",
  "chat.toolCall.cua.details.accessReady": "O Computer Use está pronto",
  "chat.toolCall.cua.details.accessibility": "Acessibilidade",
  "chat.toolCall.cua.details.action": "Ação",
  "chat.toolCall.cua.details.active": "Ativo",
  "chat.toolCall.cua.details.app": "App",
  "chat.toolCall.cua.details.appList": "Lista de apps",
  "chat.toolCall.cua.details.appsFound": "{count} apps em execução encontrados",
  "chat.toolCall.cua.details.automation": "Automação",
  "chat.toolCall.cua.details.backend": "Conexão",
  "chat.toolCall.cua.details.bounds": "Tratamento de limites",
  "chat.toolCall.cua.details.changeCounts":
    "{added} adicionados, {removed} removidos",
  "chat.toolCall.cua.details.changes": "Alterações na interface",
  "chat.toolCall.cua.details.clamped": "Ajustado aos limites da tela",
  "chat.toolCall.cua.details.completed": "Ação concluída",
  "chat.toolCall.cua.details.coordinateTarget": "Coordenada {x}, {y}",
  "chat.toolCall.cua.details.denied": "Não concedida",
  "chat.toolCall.cua.details.dimensions": "Dimensões",
  "chat.toolCall.cua.details.duration": "Tempo de espera",
  "chat.toolCall.cua.details.elementStale": "O elemento está desatualizado",
  "chat.toolCall.cua.details.elementStaleAction":
    "Leia a interface do app novamente e selecione o alvo a partir do novo estado.",
  "chat.toolCall.cua.details.elementStaleReason":
    "A interface mudou e o elemento original não está mais disponível.",
  "chat.toolCall.cua.details.elementTarget": "Elemento da interface #{index}",
  "chat.toolCall.cua.details.environment": "Ambiente",
  "chat.toolCall.cua.details.failed": "Falha na ação",
  "chat.toolCall.cua.details.failureReason": "Motivo da falha",
  "chat.toolCall.cua.details.focus": "Foco",
  "chat.toolCall.cua.details.focused": "Em foco",
  "chat.toolCall.cua.details.format": "Formato",
  "chat.toolCall.cua.details.fullScreen": "Tela cheia",
  "chat.toolCall.cua.details.granted": "Concedida",
  "chat.toolCall.cua.details.inputPermission": "Controle de entrada",
  "chat.toolCall.cua.details.keyPressed": "Atalho enviado",
  "chat.toolCall.cua.details.mainWindow": "Janela principal",
  "chat.toolCall.cua.details.noApps": "Nenhum app em execução encontrado",
  "chat.toolCall.cua.details.noWindows": "Nenhuma janela encontrada",
  "chat.toolCall.cua.details.observed": "Interface do app lida",
  "chat.toolCall.cua.details.openScreenshot":
    "Abrir pré-visualização da captura de tela",
  "chat.toolCall.cua.details.opened": "Destino aberto",
  "chat.toolCall.cua.details.operation": "Operação",
  "chat.toolCall.cua.details.permissionOwner": "Detentor da permissão",
  "chat.toolCall.cua.details.permissions": "Status das permissões",
  "chat.toolCall.cua.details.platform": "Plataforma",
  "chat.toolCall.cua.details.raw": "Ver dados brutos",
  "chat.toolCall.cua.details.rawInput": "Entrada bruta",
  "chat.toolCall.cua.details.rawOutput": "Saída bruta",
  "chat.toolCall.cua.details.region": "Região de origem",
  "chat.toolCall.cua.details.result": "Resultado",
  "chat.toolCall.cua.details.scope": "Escopo",
  "chat.toolCall.cua.details.screenRecording": "Gravação de Tela",
  "chat.toolCall.cua.details.screenshot": "Captura de tela",
  "chat.toolCall.cua.details.screenshotCaptured": "Tela capturada",
  "chat.toolCall.cua.details.screenshotUnavailable":
    "Dados da captura de tela indisponíveis",
  "chat.toolCall.cua.details.state": "Estado da interface retornado",
  "chat.toolCall.cua.details.stateId": "ID do estado",
  "chat.toolCall.cua.details.suggestedAction": "Ação sugerida",
  "chat.toolCall.cua.details.target": "Destino",
  "chat.toolCall.cua.details.typed": "{count} caracteres digitados",
  "chat.toolCall.cua.details.unknown": "Desconhecido",
  "chat.toolCall.cua.details.untitledWindow": "Janela sem título",
  "chat.toolCall.cua.details.value": "Valor",
  "chat.toolCall.cua.details.waited": "Aguardou {duration} segundos",
  "chat.toolCall.cua.details.window": "Janela",
  "chat.toolCall.cua.details.windowList": "Lista de janelas",
  "chat.toolCall.cua.details.windowsFound": "{count} janelas encontradas",
  "chat.toolCall.cua.details.zoomPreview": "Pré-visualização ampliada",
  "chat.toolCall.cua.details.zoomUnavailable":
    "Dados da imagem ampliada indisponíveis",
  "chat.toolCall.cua.details.zoomed": "Região da tela ampliada",
  "chat.toolCall.cua.doubleClick": "Clique duplo",
  "chat.toolCall.cua.drag": "Arrastar",
  "chat.toolCall.cua.elementTarget": "Elemento #{index}",
  "chat.toolCall.cua.getAppState": "Ler interface do app",
  "chat.toolCall.cua.group.completedLabel": "Controle do computador",
  "chat.toolCall.cua.group.event.one": "{count} evento",
  "chat.toolCall.cua.group.event.other": "{count} eventos",
  "chat.toolCall.cua.group.message.one": "{count} mensagem",
  "chat.toolCall.cua.group.message.other": "{count} mensagens",
  "chat.toolCall.cua.holdKey": "Manter tecla pressionada",
  "chat.toolCall.cua.key": "Pressionar tecla",
  "chat.toolCall.cua.leftClick": "Clicar",
  "chat.toolCall.cua.listApps": "Listar apps em execução",
  "chat.toolCall.cua.listNamedWindows": "Listar janelas do {app}",
  "chat.toolCall.cua.listWindows": "Listar janelas do app",
  "chat.toolCall.cua.listWindowsCount": "{count} janelas",
  "chat.toolCall.cua.middleClick": "Clique com o botão do meio",
  "chat.toolCall.cua.mouseMove": "Mover ponteiro",
  "chat.toolCall.cua.openApplication": "Abrir aplicativo",
  "chat.toolCall.cua.openNamedApplication": "Abrir {app}",
  "chat.toolCall.cua.openTarget": "Abrir pasta “{target}”",
  "chat.toolCall.cua.performAction": "Executar ação na interface",
  "chat.toolCall.cua.pressKey": "Pressionar {key}",
  "chat.toolCall.cua.pressKeyAction": "Pressionar",
  "chat.toolCall.cua.readClipboard": "Ler área de transferência",
  "chat.toolCall.cua.readNamedApp": "Ler interface do {app}",
  "chat.toolCall.cua.requestAccess": "Verificar acesso ao Computer Use",
  "chat.toolCall.cua.rightClick": "Clique com o botão direito",
  "chat.toolCall.cua.screenshot": "Capturar tela inteira",
  "chat.toolCall.cua.scroll": "Rolar",
  "chat.toolCall.cua.seconds": "{duration} segundos",
  "chat.toolCall.cua.selectText": "Selecionar texto",
  "chat.toolCall.cua.setValue": "Preencher valor",
  "chat.toolCall.cua.stop": "Parar controle do computador",
  "chat.toolCall.cua.tripleClick": "Clique triplo",
  "chat.toolCall.cua.type": "Digitar texto",
  "chat.toolCall.cua.typeText": "Digitar “{text}”",
  "chat.toolCall.cua.wait": "Aguardar a interface",
  "chat.toolCall.cua.waitDuration": "Aguardar {duration} segundos",
  "chat.toolCall.cua.writeClipboard": "Gravar na área de transferência",
  "chat.toolCall.cua.zoom": "Ampliar região da tela",
  "chat.toolCall.edit.deleted": "Excluído",
  "chat.toolCall.edit.deleting": "Excluindo",
  "chat.toolCall.edit.edited": "Editado",
  "chat.toolCall.edit.editing": "Editando",
  "chat.toolCall.edit.multipleFiles": "{count} arquivos",
  "chat.toolCall.edit.updated": "Atualizado",
  "chat.toolCall.edit.updating": "Atualizando",
  "chat.toolCall.edit.writing": "Gravando",
  "chat.toolCall.edit.wrote": "Gravado",
  "chat.toolCall.execute.collapseCommand": "Recolher",
  "chat.toolCall.execute.conciseCompleted": "Executou um comando",
  "chat.toolCall.execute.execute": "Executar",
  "chat.toolCall.execute.expandCommand": "Mostrar comando completo",
  "chat.toolCall.execute.noOutput": "Sem saída.",
  "chat.toolCall.execute.ran": "Executado",
  "chat.toolCall.execute.running": "Executando",
  "chat.toolCall.execute.terminal": "Terminal",
  "chat.toolCall.executeGroup.command.one": "{count} comando",
  "chat.toolCall.executeGroup.command.other": "{count} comandos",
  "chat.toolCall.executeGroup.failed": "{count} com falha",
  "chat.toolCall.executeGroup.label": "Terminal",
  "chat.toolCall.executeGroup.stopped": "{count} interrompidos",
  "chat.toolCall.expandDetails": "Expandir detalhes da ferramenta",
  "chat.toolCall.explore.bucket.file.one": "arquivo",
  "chat.toolCall.explore.bucket.file.other": "arquivos",
  "chat.toolCall.explore.bucket.items": "itens",
  "chat.toolCall.explore.bucket.list.one": "lista",
  "chat.toolCall.explore.bucket.list.other": "listas",
  "chat.toolCall.explore.bucket.search.one": "pesquisa",
  "chat.toolCall.explore.bucket.search.other": "pesquisas",
  "chat.toolCall.explore.emptySummary": "0 arquivos",
  "chat.toolCall.explore.label": "Explorar",
  "chat.toolCall.fallback.copyFailed": "Falha ao copiar. Tente novamente.",
  "chat.toolCall.fallback.noParameters": "Sem parâmetros",
  "chat.toolCall.goal.label": "Objetivo",
  "chat.toolCall.kind.delete": "Excluir",
  "chat.toolCall.kind.edit": "Editar",
  "chat.toolCall.kind.message": "Mensagem",
  "chat.toolCall.kind.nodeRepl": "Node.js",
  "chat.toolCall.kind.read": "Ler",
  "chat.toolCall.kind.response": "Resposta",
  "chat.toolCall.kind.search": "Pesquisar",
  "chat.toolCall.kind.sessionContext": "Contexto da sessão",
  "chat.toolCall.kind.skill": "Skill",
  "chat.toolCall.kind.taskOutput": "Saída da tarefa",
  "chat.toolCall.kind.taskStop": "Interromper tarefa",
  "chat.toolCall.kind.terminal": "Terminal",
  "chat.toolCall.kind.todo": "Lista de tarefas",
  "chat.toolCall.kind.write": "Gravar",
  "chat.toolCall.loading": "Carregando...",
  "chat.toolCall.mcp.callDetails": "Ver detalhes da chamada",
  "chat.toolCall.mcp.copyResult": "Copiar resultado",
  "chat.toolCall.mcp.description": "Descrição",
  "chat.toolCall.mcp.parameters": "Parâmetros",
  "chat.toolCall.mcp.result": "Resultado",
  "chat.toolCall.mcp.wrapLines": "Alternar quebra de linha",
  "chat.toolCall.nodeRepl.completed": "Concluído",
  "chat.toolCall.nodeRepl.configureFailed":
    "Falha ao configurar o diretório de trabalho",
  "chat.toolCall.nodeRepl.configured": "Diretório de trabalho configurado",
  "chat.toolCall.nodeRepl.configuring": "Configurando o diretório de trabalho",
  "chat.toolCall.nodeRepl.copyDetails": "Copiar detalhes da execução",
  "chat.toolCall.nodeRepl.copyResult": "Copiar resultado",
  "chat.toolCall.nodeRepl.denied": "Operação não realizada",
  "chat.toolCall.nodeRepl.detailContent": "Detalhes da execução",
  "chat.toolCall.nodeRepl.details": "Ver detalhes da execução",
  "chat.toolCall.nodeRepl.failed": "Falha na operação",
  "chat.toolCall.nodeRepl.finished": "Operação concluída",
  "chat.toolCall.nodeRepl.fullResult": "Resultado completo salvo ({size})",
  "chat.toolCall.nodeRepl.noResult": "Nenhum resultado para exibir.",
  "chat.toolCall.nodeRepl.openFullResult": "Ver resultado completo",
  "chat.toolCall.nodeRepl.processing": "Trabalhando",
  "chat.toolCall.nodeRepl.reset": "Ambiente de operação redefinido",
  "chat.toolCall.nodeRepl.resetFailed":
    "Falha ao redefinir o ambiente de operação",
  "chat.toolCall.nodeRepl.resetting": "Redefinindo o ambiente de operação",
  "chat.toolCall.nodeRepl.result": "Resultado",
  "chat.toolCall.nodeRepl.resultImage": "Imagem do resultado",
  "chat.toolCall.nodeRepl.stopped": "Operação interrompida",
  "chat.toolCall.nodeRepl.technicalDetails": "Detalhes técnicos",
  "chat.toolCall.nodeRepl.wrapLines": "Alternar quebra de linha",
  "chat.toolCall.planFile": "Arquivo de plano",
  "chat.toolCall.read.read": "Lido",
  "chat.toolCall.read.reading": "Lendo",
  "chat.toolCall.respondToCoordinator.completed": "Concluído",
  "chat.toolCall.respondToCoordinator.denied": "Resposta negada",
  "chat.toolCall.respondToCoordinator.failed": "Falha ao responder",
  "chat.toolCall.respondToCoordinator.queued": "Resposta na fila",
  "chat.toolCall.respondToCoordinator.replying": "Respondendo",
  "chat.toolCall.respondToCoordinator.stopped": "Resposta interrompida",
  "chat.toolCall.result": "Resultado",
  "chat.toolCall.search.find": "Localizar",
  "chat.toolCall.search.findWithQuery": "Localizar {query}",
  "chat.toolCall.search.list": "Listar",
  "chat.toolCall.search.listIn": "Listar em {cwd}",
  "chat.toolCall.search.searched": "Pesquisado",
  "chat.toolCall.search.searching": "Pesquisando",
  "chat.toolCall.sendMessage.denied": "Envio negado",
  "chat.toolCall.sendMessage.failed": "Falha ao enviar mensagem",
  "chat.toolCall.sendMessage.message": "Mensagem",
  "chat.toolCall.sendMessage.sending": "Enviando",
  "chat.toolCall.sendMessage.sent": "Enviada",
  "chat.toolCall.sendMessage.stopped": "Envio interrompido",
  "chat.toolCall.sendMessage.summary": "Resumo",
  "chat.toolCall.sendMessage.target": "Subagente de destino",
  "chat.toolCall.sendMessage.to": "para",
  "chat.toolCall.sessionContext.noResult": "Nenhum contexto retornado.",
  "chat.toolCall.sessionContext.query": "Consulta",
  "chat.toolCall.sessionContext.read": "Contexto lido",
  "chat.toolCall.sessionContext.reading": "Lendo contexto",
  "chat.toolCall.sessionContext.result": "Resultado",
  "chat.toolCall.sessionContext.title": "Ler contexto da sessão",
  "chat.toolCall.skill.args": "Argumentos",
  "chat.toolCall.skill.label": "Skill",
  "chat.toolCall.skill.noOutput": "Sem saída.",
  "chat.toolCall.skill.ran": "Skill executada",
  "chat.toolCall.skill.running": "Executando skill",
  "chat.toolCall.skill.unknown": "Skill desconhecida",
  "chat.toolCall.snapshot.loadFull": "Carregar dados completos da ferramenta",
  "chat.toolCall.snapshot.loading": "Carregando...",
  "chat.toolCall.snapshot.notice":
    "{fields} campo(s) da ferramenta foram truncados. Exibindo pré-visualização {previewBytes} / {fullBytes}.",
  "chat.toolCall.snapshot.retry": "Falha ao carregar, tentar novamente",
  "chat.toolCall.source.subAgent": "Subagente",
  "chat.toolCall.status.completed": "Concluído",
  "chat.toolCall.status.denied": "Negado",
  "chat.toolCall.status.failed": "Falhou",
  "chat.toolCall.status.pending": "Pendente",
  "chat.toolCall.status.running": "Em execução",
  "chat.toolCall.status.stopped": "Interrompido",
  "chat.toolCall.submitResult.rejected": "Envio rejeitado",
  "chat.toolCall.submitResult.resultHeading": "Resultado enviado",
  "chat.toolCall.submitResult.stopped": "Envio interrompido",
  "chat.toolCall.submitResult.submitted": "Resultado enviado",
  "chat.toolCall.submitResult.submitting": "Enviando resultado",
  "chat.toolCall.taskOutput.completed": "Concluído",
  "chat.toolCall.taskOutput.denied": "Obtenção negada",
  "chat.toolCall.taskOutput.failed": "Falha ao obter a saída",
  "chat.toolCall.taskOutput.fetching": "Obtendo saída",
  "chat.toolCall.taskOutput.retrieved": "Saída obtida",
  "chat.toolCall.taskOutput.running": "Tarefa em execução",
  "chat.toolCall.taskOutput.stopped": "Obtenção interrompida",
  "chat.toolCall.taskOutput.taskFailed": "Falha na tarefa",
  "chat.toolCall.taskOutput.taskStopped": "Tarefa interrompida",
  "chat.toolCall.taskOutput.timeout": "Tempo de espera esgotado",
  "chat.toolCall.taskOutput.truncated": "O restante da saída foi omitido.",
  "chat.toolCall.taskStop.cancelled": "Interrupção cancelada",
  "chat.toolCall.taskStop.command": "Comando",
  "chat.toolCall.taskStop.denied": "Interrupção negada",
  "chat.toolCall.taskStop.description": "Descrição da tarefa",
  "chat.toolCall.taskStop.failed": "Falha ao interromper a tarefa",
  "chat.toolCall.taskStop.result": "Resultado",
  "chat.toolCall.taskStop.stopped": "Interrompida",
  "chat.toolCall.taskStop.stopping": "Interrompendo",
  "chat.toolCall.taskStop.taskType": "Tipo de tarefa",
  "chat.toolCall.taskStop.truncated":
    "Alguns detalhes da tarefa foram truncados.",
  "chat.toolCall.todo.updated": "Lista de tarefas atualizada",
  "chat.toolCall.todo.updating": "Atualizando lista de tarefas",
  "chat.toolCall.toolCall": "Chamada de ferramenta",
  "chat.toolCall.webFetch.fetching": "Buscando",
  "chat.toolCall.workflow.amend.amended": "Fluxo de trabalho ajustado",
  "chat.toolCall.workflow.amend.amends": "Ajusta a execução",
  "chat.toolCall.workflow.amend.awaitingConfirmation":
    "Aguardando confirmação do ajuste",
  "chat.toolCall.workflow.amend.draft": "Rascunho do ajuste",
  "chat.toolCall.workflow.amend.ran": "Ajuste do fluxo de trabalho",
  "chat.toolCall.workflow.amend.revising": "Revisando ajuste",
  "chat.toolCall.workflow.amend.scriptUnchanged": "script inalterado",
  "chat.toolCall.workflow.amend.writing": "Ajustando fluxo de trabalho",
  "chat.toolCall.workflow.awaitingConfirmation":
    "Aguardando confirmação do fluxo de trabalho",
  "chat.toolCall.workflow.card.agent": "{count} subagente",
  "chat.toolCall.workflow.card.agentWorking": "{count} subagente trabalhando",
  "chat.toolCall.workflow.card.agents": "{count} subagentes",
  "chat.toolCall.workflow.card.agentsWorking": "{count} subagentes trabalhando",
  "chat.toolCall.workflow.card.artifact": "{count} artefato",
  "chat.toolCall.workflow.card.artifacts": "{count} artefatos",
  "chat.toolCall.workflow.card.completed": "Fluxo de trabalho concluído",
  "chat.toolCall.workflow.card.ended": "Fluxo de trabalho encerrado",
  "chat.toolCall.workflow.card.errored": "Erro no fluxo de trabalho",
  "chat.toolCall.workflow.card.hole": "{count} lacuna",
  "chat.toolCall.workflow.card.holes": "{count} lacunas",
  "chat.toolCall.workflow.card.phase": "{count} fase",
  "chat.toolCall.workflow.card.phases": "{count} fases",
  "chat.toolCall.workflow.card.round": "rodada {count}",
  "chat.toolCall.workflow.card.rounds": "{count} rodadas",
  "chat.toolCall.workflow.card.running": "Fluxo de trabalho em execução",
  "chat.toolCall.workflow.card.started": "Fluxo de trabalho iniciado",
  "chat.toolCall.workflow.card.steps": "{done}/{total} etapas",
  "chat.toolCall.workflow.card.stopped": "Fluxo de trabalho interrompido",
  "chat.toolCall.workflow.card.superseded": "Fluxo de trabalho substituído",
  "chat.toolCall.workflow.card.tokens": "{count} tokens",
  "chat.toolCall.workflow.compiled": "compilado",
  "chat.toolCall.workflow.completion.moreArtifacts": "mais {count}",
  "chat.toolCall.workflow.completion.phases": "fases",
  "chat.toolCall.workflow.completion.subagents": "subagentes",
  "chat.toolCall.workflow.completion.time": "tempo",
  "chat.toolCall.workflow.completion.tokens": "tokens",
  "chat.toolCall.workflow.completion.unavailable": "Indisponível",
  "chat.toolCall.workflow.digest.hideAgents": "Ocultar subagentes",
  "chat.toolCall.workflow.digest.hole": "{count} lacuna a preencher",
  "chat.toolCall.workflow.digest.holes": "{count} lacunas a preencher",
  "chat.toolCall.workflow.digest.question": "{count} pergunta",
  "chat.toolCall.workflow.digest.questions": "{count} perguntas",
  "chat.toolCall.workflow.digest.showAgents": "Mostrar subagentes",
  "chat.toolCall.workflow.draft": "Rascunho do fluxo de trabalho",
  "chat.toolCall.workflow.draftOrdinal": "rascunho {ordinal}",
  "chat.toolCall.workflow.escalate.answer": "Resposta",
  "chat.toolCall.workflow.escalate.asked": "Perguntou ao agente principal",
  "chat.toolCall.workflow.escalate.asking": "Perguntando ao agente principal",
  "chat.toolCall.workflow.escalate.context": "Contexto",
  "chat.toolCall.workflow.escalate.fallbackName": "Pergunta",
  "chat.toolCall.workflow.escalate.question": "Pergunta",
  "chat.toolCall.workflow.fallbackName": "Script do fluxo de trabalho",
  "chat.toolCall.workflow.feedback": "Feedback do compilador",
  "chat.toolCall.workflow.feedback.count": "{count} observações",
  "chat.toolCall.workflow.feedback.countOne": "{count} observação",
  "chat.toolCall.workflow.feedback.lede":
    "A verificação de tipos não passou, então nada foi executado. O feedback foi devolvido ao modelo para revisar e reenviar.",
  "chat.toolCall.workflow.feedback.lede.saved":
    "O arquivo de fluxo de trabalho salvo não passou na verificação de tipos, então nada foi executado. O feedback foi devolvido ao modelo para corrigir o arquivo ou salvar uma versão corrigida.",
  "chat.toolCall.workflow.feedback.rule": "regra {code}",
  "chat.toolCall.workflow.getRun.age": "há {age}",
  "chat.toolCall.workflow.getRun.fetched": "Status do fluxo de trabalho",
  "chat.toolCall.workflow.getRun.fetching":
    "Verificando status do fluxo de trabalho",
  "chat.toolCall.workflow.getRun.health.cachedSteps": "{count} etapas em cache",
  "chat.toolCall.workflow.getRun.health.cachedStepsOne":
    "{count} etapa em cache",
  "chat.toolCall.workflow.getRun.health.concurrency":
    "concorrência {effective}/{cap}",
  "chat.toolCall.workflow.getRun.health.concurrencySince": "há {age}",
  "chat.toolCall.workflow.getRun.health.failures":
    "{count} falhas consecutivas",
  "chat.toolCall.workflow.getRun.health.failuresOne":
    "{count} falha consecutiva",
  "chat.toolCall.workflow.getRun.health.lastProgress":
    "último progresso há {age}",
  "chat.toolCall.workflow.getRun.health.leftover":
    "As {count} etapas abaixo marcadas como em execução são resquícios do processo encerrado, não trabalho ativo.",
  "chat.toolCall.workflow.getRun.health.leftoverOne":
    "A etapa abaixo marcada como em execução é um resquício do processo encerrado, não trabalho ativo.",
  "chat.toolCall.workflow.getRun.health.notStalled": "não travada",
  "chat.toolCall.workflow.getRun.health.stalled": "travada há {age}",
  "chat.toolCall.workflow.getRun.health.stalledNoClock": "travada",
  "chat.toolCall.workflow.getRun.interruptedHint":
    "Esta sessão não consegue confirmar se esta execução ainda está ativa: ela pode ter sido interrompida.",
  "chat.toolCall.workflow.getRun.logEmpty": "Ainda não há logs",
  "chat.toolCall.workflow.getRun.nodesLine":
    "{observed} nós · {done} concluídos · {running} em execução · {failed} com falha",
  "chat.toolCall.workflow.getRun.phase.rounds": "{count} rodadas",
  "chat.toolCall.workflow.getRun.phase.roundsOne": "{count} rodada",
  "chat.toolCall.workflow.getRun.phase.running": "{count} em execução",
  "chat.toolCall.workflow.getRun.phase.settled": "{count} resolvidas",
  "chat.toolCall.workflow.getRun.phase.soFar": "{duration} até agora",
  "chat.toolCall.workflow.getRun.phase.state.ahead": "a seguir",
  "chat.toolCall.workflow.getRun.phase.state.current": "atual",
  "chat.toolCall.workflow.getRun.phase.state.done": "concluída",
  "chat.toolCall.workflow.getRun.phase.state.unfinished": "inacabada",
  "chat.toolCall.workflow.getRun.phase.unfinished": "{count} inacabadas",
  "chat.toolCall.workflow.getRun.questionsUnknown":
    "Esta sessão não consegue ver as perguntas pendentes desta execução. Retomar a execução refaz as perguntas de que um subagente ainda precisa.",
  "chat.toolCall.workflow.getRun.runningNodes": "{count} nós em execução",
  "chat.toolCall.workflow.getRun.section.actors": "Subagentes",
  "chat.toolCall.workflow.getRun.section.error": "Erro",
  "chat.toolCall.workflow.getRun.section.logTail": "Logs",
  "chat.toolCall.workflow.getRun.section.result": "Resultado",
  "chat.toolCall.workflow.getRun.subagent.inFlightAtStop":
    "estava em andamento na parada",
  "chat.toolCall.workflow.getRun.subagent.lastTool": "última: {name}",
  "chat.toolCall.workflow.getRun.subagent.onStep": "{age} nesta etapa",
  "chat.toolCall.workflow.getRun.subagent.parkedOn": "na pergunta {qid}",
  "chat.toolCall.workflow.getRun.subagent.phase": "fase {name}",
  "chat.toolCall.workflow.getRun.subagent.retryIn":
    "nova tentativa em {duration}",
  "chat.toolCall.workflow.getRun.subagent.state.done": "concluído",
  "chat.toolCall.workflow.getRun.subagent.state.executing": "executando",
  "chat.toolCall.workflow.getRun.subagent.state.failed": "com falha",
  "chat.toolCall.workflow.getRun.subagent.state.idle": "ocioso",
  "chat.toolCall.workflow.getRun.subagent.state.parked": "estacionado",
  "chat.toolCall.workflow.getRun.subagent.state.unfinished": "inacabado",
  "chat.toolCall.workflow.getRun.subagent.state.waiting": "aguardando",
  "chat.toolCall.workflow.getRun.subagent.steps": "{count} etapas",
  "chat.toolCall.workflow.getRun.subagent.stepsFailed": "{count} com falha",
  "chat.toolCall.workflow.getRun.subagent.stepsOne": "{count} etapa",
  "chat.toolCall.workflow.getRun.subagent.task": "tarefa: {task}",
  "chat.toolCall.workflow.getRun.subagent.toolCalls":
    "{count} chamadas de ferramenta",
  "chat.toolCall.workflow.getRun.subagent.toolCallsOne":
    "{count} chamada de ferramenta",
  "chat.toolCall.workflow.getRun.subagent.turn": "turno {count}",
  "chat.toolCall.workflow.getRun.subagent.waitedFor": "há {age}",
  "chat.toolCall.workflow.getRun.subagent.waitingBackoff": "em backoff",
  "chat.toolCall.workflow.getRun.subagent.waitingSlot": "aguardando uma vaga",
  "chat.toolCall.workflow.getRun.truncated":
    "Algumas linhas foram omitidas deste cartão.",
  "chat.toolCall.workflow.graph.card.reads": "{count} leituras",
  "chat.toolCall.workflow.graph.card.tasks": "{count} tarefas",
  "chat.toolCall.workflow.graph.lane.anonymous": "Subagente anônimo",
  "chat.toolCall.workflow.graph.lane.anonymousIndexed":
    "Subagente anônimo {index}",
  "chat.toolCall.workflow.graph.lane.script": "Script",
  "chat.toolCall.workflow.graph.lane.unresolved": "Não resolvido",
  "chat.toolCall.workflow.graph.phase.unphased": "Sem grupo",
  "chat.toolCall.workflow.graph.phase.workflow": "Fluxo de trabalho",
  "chat.toolCall.workflow.graph.status.done": "concluído",
  "chat.toolCall.workflow.graph.status.failed": "com falha",
  "chat.toolCall.workflow.graph.status.pending": "pendente",
  "chat.toolCall.workflow.graph.status.running": "em execução",
  "chat.toolCall.workflow.graph.truncated":
    "Grafo muito grande — alguns participantes foram omitidos.",
  "chat.toolCall.workflow.hole.awaitingConfirmation":
    "Preenchimento da lacuna aguardando confirmação",
  "chat.toolCall.workflow.hole.draft": "Rascunho da lacuna",
  "chat.toolCall.workflow.hole.draftPath": "Rascunho",
  "chat.toolCall.workflow.hole.filled": "Lacuna preenchida",
  "chat.toolCall.workflow.hole.head.title":
    "Lacuna “{name}” · preenchida pelo agente · {time}",
  "chat.toolCall.workflow.hole.head.title.untimed":
    "Lacuna “{name}” · preenchida pelo agente",
  "chat.toolCall.workflow.hole.open": "Abrir o preenchimento de “{name}”",
  "chat.toolCall.workflow.hole.phasesAdded": "{count} fases",
  "chat.toolCall.workflow.hole.ran": "Preenchimento da lacuna",
  "chat.toolCall.workflow.hole.revising": "Revisando preenchimento da lacuna",
  "chat.toolCall.workflow.hole.stands.after":
    "A lacuna fica depois de “{before}”;",
  "chat.toolCall.workflow.hole.stands.before":
    "A lacuna fica antes de “{after}”;",
  "chat.toolCall.workflow.hole.stands.between":
    "A lacuna fica depois de “{before}” e antes de “{after}”;",
  "chat.toolCall.workflow.hole.waited": "Aguardando · {time}",
  "chat.toolCall.workflow.hole.waiting": "aguardando",
  "chat.toolCall.workflow.hole.writing": "Preenchendo lacuna",
  "chat.toolCall.workflow.list.count": "{count} fluxos de trabalho",
  "chat.toolCall.workflow.list.countOne": "{count} fluxo de trabalho",
  "chat.toolCall.workflow.list.empty":
    "Nenhum fluxo de trabalho salvo neste projeto",
  "chat.toolCall.workflow.list.invalid":
    "Não foi possível ler {count} arquivos",
  "chat.toolCall.workflow.list.invalidOne":
    "Não foi possível ler {count} arquivo",
  "chat.toolCall.workflow.list.listed": "Fluxos de trabalho salvos",
  "chat.toolCall.workflow.list.listing": "Listando fluxos de trabalho salvos",
  "chat.toolCall.workflow.listRuns.count": "{count} execuções",
  "chat.toolCall.workflow.listRuns.countOne": "{count} execução",
  "chat.toolCall.workflow.listRuns.empty":
    "Ainda não há execuções de fluxos de trabalho",
  "chat.toolCall.workflow.listRuns.interrupted": "possivelmente interrompida",
  "chat.toolCall.workflow.listRuns.listed": "Execuções de fluxos de trabalho",
  "chat.toolCall.workflow.listRuns.listing":
    "Listando execuções de fluxos de trabalho",
  "chat.toolCall.workflow.listRuns.ownSession": "esta sessão",
  "chat.toolCall.workflow.listRuns.truncated":
    "Mostrando apenas as execuções mais recentes",
  "chat.toolCall.workflow.models.count": "{count} modelos",
  "chat.toolCall.workflow.models.countOne": "{count} modelo",
  "chat.toolCall.workflow.models.current": "atual",
  "chat.toolCall.workflow.models.empty": "Nenhum modelo configurado neste host",
  "chat.toolCall.workflow.models.levels":
    "Níveis de raciocínio: {levels} (padrão {default})",
  "chat.toolCall.workflow.models.levelsNoDefault":
    "Níveis de raciocínio: {levels}",
  "chat.toolCall.workflow.models.listed": "Modelos disponíveis",
  "chat.toolCall.workflow.models.listing": "Listando modelos",
  "chat.toolCall.workflow.models.noLevels": "Sem níveis de raciocínio",
  "chat.toolCall.workflow.models.provider": "Provedor",
  "chat.toolCall.workflow.models.truncated":
    "Nem todos os modelos são exibidos",
  "chat.toolCall.workflow.noScript":
    "Nenhum script de fluxo de trabalho fornecido.",
  "chat.toolCall.workflow.notRun": "não executado",
  "chat.toolCall.workflow.openRunDetails": "Abrir detalhes da execução",
  "chat.toolCall.workflow.ran": "Fluxo de trabalho",
  "chat.toolCall.workflow.resolveQuestion.answer": "Resposta",
  "chat.toolCall.workflow.resolveQuestion.answered": "Pergunta respondida",
  "chat.toolCall.workflow.resolveQuestion.answering": "Respondendo à pergunta",
  "chat.toolCall.workflow.resolveQuestion.fallbackName": "Resposta",
  "chat.toolCall.workflow.resolveQuestion.outcome": "Resultado",
  "chat.toolCall.workflow.resolveQuestion.questionId": "ID da pergunta",
  "chat.toolCall.workflow.resumeRun.hint":
    "A execução continua com o mesmo ID: as etapas concluídas são reproduzidas a partir do journal e as inacabadas são despachadas novamente. Você receberá uma notificação de conclusão com o resultado final.",
  "chat.toolCall.workflow.resumeRun.inBackground":
    "Executando em segundo plano",
  "chat.toolCall.workflow.resumeRun.label":
    "Execução do fluxo de trabalho retomada",
  "chat.toolCall.workflow.resumeRun.resuming":
    "Retomando execução do fluxo de trabalho",
  "chat.toolCall.workflow.revising": "Revisando fluxo de trabalho",
  "chat.toolCall.workflow.run.actor.notStarted.body":
    "Ainda não foi pedido nada a este subagente. A transcrição aparece aqui assim que a primeira etapa dele for despachada.",
  "chat.toolCall.workflow.run.actor.notStarted.title": "Ainda não iniciado",
  "chat.toolCall.workflow.run.amends": "Ajusta a execução",
  "chat.toolCall.workflow.run.artifacts.addToCanvas": "Adicionar ao canvas",
  "chat.toolCall.workflow.run.artifacts.canvasPinEvicted":
    'O canvas atingiu o limite de artefatos fixados; o "{title}" fixado primeiro foi removido.',
  "chat.toolCall.workflow.run.artifacts.collapse": "Ocultar artefatos",
  "chat.toolCall.workflow.run.artifacts.copied": "Copiado",
  "chat.toolCall.workflow.run.artifacts.copy": "Copiar",
  "chat.toolCall.workflow.run.artifacts.expand": "Mostrar artefatos",
  "chat.toolCall.workflow.run.artifacts.kind.board": "Quadro",
  "chat.toolCall.workflow.run.artifacts.kind.chart": "Gráfico",
  "chat.toolCall.workflow.run.artifacts.kind.file": "Arquivo",
  "chat.toolCall.workflow.run.artifacts.kind.markdown": "Documento",
  "chat.toolCall.workflow.run.artifacts.kind.metrics": "Métricas",
  "chat.toolCall.workflow.run.artifacts.kind.table": "Tabela",
  "chat.toolCall.workflow.run.artifacts.loadError":
    "Falha ao carregar este artefato.",
  "chat.toolCall.workflow.run.artifacts.loading": "Carregando artefato…",
  "chat.toolCall.workflow.run.artifacts.localOnly":
    "A pré-visualização só está disponível em um espaço de trabalho local.",
  "chat.toolCall.workflow.run.artifacts.missing":
    "Este artefato não está mais disponível.",
  "chat.toolCall.workflow.run.artifacts.nextVersion": "Próxima versão",
  "chat.toolCall.workflow.run.artifacts.open": "Abrir artefato",
  "chat.toolCall.workflow.run.artifacts.openAsFile": "Abrir como arquivo",
  "chat.toolCall.workflow.run.artifacts.openAsFileFailed":
    "Não foi possível abrir este artefato como arquivo",
  "chat.toolCall.workflow.run.artifacts.openInBrowser": "Abrir no navegador",
  "chat.toolCall.workflow.run.artifacts.openInBrowserNote":
    "Abre a cópia do seu espaço de trabalho, não o conteúdo fixado nesta versão.",
  "chat.toolCall.workflow.run.artifacts.preset.empty": "Ainda não há dados",
  "chat.toolCall.workflow.run.artifacts.preset.items": "{count} itens",
  "chat.toolCall.workflow.run.artifacts.preset.otherColumn": "Outros",
  "chat.toolCall.workflow.run.artifacts.presetInvalid":
    "A definição deste painel não pode ser renderizada.",
  "chat.toolCall.workflow.run.artifacts.previousVersion": "Versão anterior",
  "chat.toolCall.workflow.run.artifacts.removeFromCanvas": "Remover do canvas",
  "chat.toolCall.workflow.run.artifacts.reveal":
    "Mostrar no espaço de trabalho",
  "chat.toolCall.workflow.run.artifacts.title": "Artefatos",
  "chat.toolCall.workflow.run.artifacts.unavailable":
    "Os detalhes dos artefatos não estão disponíveis para esta conversa.",
  "chat.toolCall.workflow.run.artifacts.unsupported":
    "Não há pré-visualização para este tipo de arquivo. Ele continua disponível no espaço de trabalho.",
  "chat.toolCall.workflow.run.artifacts.version": "v{version}",
  "chat.toolCall.workflow.run.artifacts.versionOf": "v{version} de {total}",
  "chat.toolCall.workflow.run.artifacts.versionTail": "v{version}",
  "chat.toolCall.workflow.run.cancel": "Interromper execução",
  "chat.toolCall.workflow.run.cancelDisabled":
    "Só é possível interromper um fluxo de trabalho em execução.",
  "chat.toolCall.workflow.run.cancelling": "Interrompendo…",
  "chat.toolCall.workflow.run.concurrency.cooldown": "em espera até {time}",
  "chat.toolCall.workflow.run.concurrency.label": "Concorrência máxima {cap}",
  "chat.toolCall.workflow.run.configure": "Configurar",
  "chat.toolCall.workflow.run.event.actorCreated": "Subagente criado",
  "chat.toolCall.workflow.run.event.concurrencyChanged":
    "Concorrência {previous} → {next}",
  "chat.toolCall.workflow.run.event.escalationRaised":
    "Perguntou ao agente principal",
  "chat.toolCall.workflow.run.event.escalationResolved": "Respondido",
  "chat.toolCall.workflow.run.event.importCacheClosed":
    "Cache fechado por uma gravação no espaço de trabalho",
  "chat.toolCall.workflow.run.event.log": "Log",
  "chat.toolCall.workflow.run.event.nodeDispatched": "Despachado",
  "chat.toolCall.workflow.run.event.nodeExecuting": "Solicitação enviada",
  "chat.toolCall.workflow.run.event.nodeNudged": "Cutucado",
  "chat.toolCall.workflow.run.event.nodeQueued": "Na fila",
  "chat.toolCall.workflow.run.event.nodeRepairing":
    "Reparando (tentativa {attempt})",
  "chat.toolCall.workflow.run.event.nodeSettled": "Concluído · {outcome}",
  "chat.toolCall.workflow.run.event.nodeSettledCached":
    "Concluído · {outcome} (em cache)",
  "chat.toolCall.workflow.run.event.nodeWaitingBackoff":
    "Aguardando o provedor ({reason}) · nova tentativa em {seconds}s",
  "chat.toolCall.workflow.run.event.nodeWaitingSlot": "Aguardando uma vaga",
  "chat.toolCall.workflow.run.event.phaseEntered": "Entrou na fase",
  "chat.toolCall.workflow.run.event.report": "Relatado",
  "chat.toolCall.workflow.run.event.runCapsChanged":
    "Limite de concorrência {previous} → {next}",
  "chat.toolCall.workflow.run.event.runSettled":
    "Execução concluída · {status}",
  "chat.toolCall.workflow.run.event.runStarted": "Execução iniciada",
  "chat.toolCall.workflow.run.event.unknown": "{type}",
  "chat.toolCall.workflow.run.event.usageUpdated": "Uso atualizado",
  "chat.toolCall.workflow.run.graph.unavailable":
    "O grafo do fluxo de trabalho não está no histórico visível desta conversa.",
  "chat.toolCall.workflow.run.hole.filledAt": "Preenchida · {time}",
  "chat.toolCall.workflow.run.hole.waitingFor":
    "Aguardando o agente preenchê-la",
  "chat.toolCall.workflow.run.outcome.cancelled": "cancelada",
  "chat.toolCall.workflow.run.outcome.failed": "falhou",
  "chat.toolCall.workflow.run.outcome.ok": "ok",
  "chat.toolCall.workflow.run.phase.collapse": "Ocultar fase {name}",
  "chat.toolCall.workflow.run.phase.expand": "Mostrar fase {name}",
  "chat.toolCall.workflow.run.questions.title": "Aguardando uma resposta",
  "chat.toolCall.workflow.run.rejection.cancel.cancel_not_supported":
    "Esta execução não pode ser interrompida daqui.",
  "chat.toolCall.workflow.run.rejection.cancel.generic":
    "Não foi possível interromper a execução ({code}).",
  "chat.toolCall.workflow.run.rejection.cancel.not_found":
    "Esta execução não está rodando neste agente, então nada foi interrompido.",
  "chat.toolCall.workflow.run.rejection.cancel.not_running":
    "Esta execução já terminou, então nada foi interrompido.",
  "chat.toolCall.workflow.run.rejection.cancel.unsupported":
    "Este agente não pode interromper execuções de fluxos de trabalho.",
  "chat.toolCall.workflow.run.rejection.resume.already_running":
    "Esta execução já está em andamento.",
  "chat.toolCall.workflow.run.rejection.resume.compile_failed":
    "O script salvo não compila mais com esta versão da facade de fluxos de trabalho. Peça ao agente para ajustar o fluxo de trabalho em vez de retomá-lo.",
  "chat.toolCall.workflow.run.rejection.resume.generic":
    "Não foi possível retomar a execução ({code}).",
  "chat.toolCall.workflow.run.rejection.resume.not_found":
    "Esta execução não está no journal desta sessão.",
  "chat.toolCall.workflow.run.rejection.resume.not_resumable":
    "Só é possível retomar uma execução interrompida.",
  "chat.toolCall.workflow.run.rejection.resume.script_mismatch":
    "O script salvo não corresponde mais ao hash registrado.",
  "chat.toolCall.workflow.run.rejection.resume.script_missing":
    "Esta execução não tem um script salvo para executar novamente.",
  "chat.toolCall.workflow.run.rejection.resume.superseded":
    "Uma execução ajustada substituiu esta; abra a sucessora.",
  "chat.toolCall.workflow.run.rejection.resume.unsupported":
    "Este agente não pode retomar execuções de fluxos de trabalho.",
  "chat.toolCall.workflow.run.result.completedHint":
    "Esta execução foi concluída. O resultado foi entregue à conversa como uma mensagem de resultado em segundo plano.",
  "chat.toolCall.workflow.run.result.erroredTitle": "Execução com erro",
  "chat.toolCall.workflow.run.result.noError":
    "Nenhum detalhe do erro foi registrado.",
  "chat.toolCall.workflow.run.result.stoppedTitle": "Execução interrompida",
  "chat.toolCall.workflow.run.result.title": "Resultado",
  "chat.toolCall.workflow.run.resumable": "retomável",
  "chat.toolCall.workflow.run.resume": "Retomar execução",
  "chat.toolCall.workflow.run.resumeHint":
    "Continue de onde parou: as etapas concluídas são reaproveitadas e as interrompidas são executadas novamente.",
  "chat.toolCall.workflow.run.settings.apply": "Aplicar",
  "chat.toolCall.workflow.run.settings.applying": "Aplicando…",
  "chat.toolCall.workflow.run.settings.consequence.concurrencyLive":
    "Aplica-se a esta execução imediatamente; nenhuma nova execução é iniciada.",
  "chat.toolCall.workflow.run.settings.consequence.errored":
    "Tenta novamente como uma nova execução com estas configurações; as etapas concluídas são mantidas.",
  "chat.toolCall.workflow.run.settings.consequence.pending":
    "Inicia uma nova execução com estas configurações; esta ainda não começou nenhuma etapa.",
  "chat.toolCall.workflow.run.settings.consequence.running":
    "Interrompe esta execução e inicia uma nova com estas configurações; as etapas concluídas são mantidas.",
  "chat.toolCall.workflow.run.settings.consequence.stopped":
    "Continua como uma nova execução com estas configurações; as etapas concluídas são mantidas.",
  "chat.toolCall.workflow.run.settings.limit": "Concorrência máxima",
  "chat.toolCall.workflow.run.settings.limit.atDefault": "= padrão",
  "chat.toolCall.workflow.run.settings.limit.decrease":
    "Diminuir concorrência máxima",
  "chat.toolCall.workflow.run.settings.limit.default": "padrão {n}",
  "chat.toolCall.workflow.run.settings.limit.increase":
    "Aumentar concorrência máxima",
  "chat.toolCall.workflow.run.settings.model": "Modelo dos subagentes",
  "chat.toolCall.workflow.run.settings.model.noCatalog":
    "Este agente não tem catálogo de modelos; os subagentes continuam no modelo da sessão.",
  "chat.toolCall.workflow.run.settings.model.session": "modelo da sessão",
  "chat.toolCall.workflow.run.settings.model.sessionFallback":
    "Modelo da sessão",
  "chat.toolCall.workflow.run.settings.model.unavailable": "indisponível",
  "chat.toolCall.workflow.run.settings.rejection.compile_failed":
    "O script armazenado não compila mais com esta versão da interface de fluxos de trabalho. Peça ao agente para ajustar o fluxo de trabalho.",
  "chat.toolCall.workflow.run.settings.rejection.generic":
    "Não foi possível alterar as configurações ({code}).",
  "chat.toolCall.workflow.run.settings.rejection.missing_boundaries":
    "Os registros desta execução são antigos demais para aproveitar o trabalho já concluído.",
  "chat.toolCall.workflow.run.settings.rejection.model_unavailable":
    "Esse modelo não está disponível neste agente no momento.",
  "chat.toolCall.workflow.run.settings.rejection.not_configurable":
    "Esta execução não pode mais ser configurada.",
  "chat.toolCall.workflow.run.settings.rejection.not_found":
    "Esta execução não está nos registros desta conversa.",
  "chat.toolCall.workflow.run.settings.rejection.script_missing":
    "Esta execução não tem script armazenado, então as configurações dela não podem ser alteradas aqui.",
  "chat.toolCall.workflow.run.settings.rejection.start_failed":
    "Não foi possível iniciar a nova execução ({message}).",
  "chat.toolCall.workflow.run.settings.rejection.unchanged":
    "Estas já são as configurações atuais da execução.",
  "chat.toolCall.workflow.run.settings.rejection.unsupported":
    "Este agente não pode alterar as configurações do fluxo de trabalho por aqui.",
  "chat.toolCall.workflow.run.settings.title": "Configurar fluxo de trabalho",
  "chat.toolCall.workflow.run.status.completed": "Concluída",
  "chat.toolCall.workflow.run.status.errored": "Com erro",
  "chat.toolCall.workflow.run.status.pending": "Pendente",
  "chat.toolCall.workflow.run.status.running": "Em execução",
  "chat.toolCall.workflow.run.status.stopped": "Interrompida",
  "chat.toolCall.workflow.run.stopHint":
    "Você pode retomar depois; as etapas concluídas são mantidas.",
  "chat.toolCall.workflow.run.stopReason.interrupted": "processo encerrado",
  "chat.toolCall.workflow.run.stopReason.model": "pelo agente",
  "chat.toolCall.workflow.run.stopReason.provider": "erro do modelo",
  "chat.toolCall.workflow.run.stopReason.superseded": "substituída",
  "chat.toolCall.workflow.run.stopReason.user": "por você",
  "chat.toolCall.workflow.run.subagentModel.label": "Subagentes {model}",
  "chat.toolCall.workflow.run.supersededBy": "Substituída pela execução",
  "chat.toolCall.workflow.run.throttle.reason.offpeak":
    "fila fora do horário de pico",
  "chat.toolCall.workflow.run.throttle.reason.overloaded": "sobrecarregado",
  "chat.toolCall.workflow.run.throttle.reason.rateLimited":
    "limite de taxa atingido",
  "chat.toolCall.workflow.run.throttle.reason.transient": "erro transitório",
  "chat.toolCall.workflow.run.truncated":
    "Detalhes exibidos para {shown} de {total} etapas",
  "chat.toolCall.workflow.run.untracked.body":
    "Esta execução está fora das execuções mais recentes mantidas com status em tempo real. O registro dela continua completo.",
  "chat.toolCall.workflow.run.untracked.title":
    "Não é mais acompanhada em tempo real",
  "chat.toolCall.workflow.run.usage.label": "Uso",
  "chat.toolCall.workflow.run.usage.tokens": "{tokens} tokens",
  "chat.toolCall.workflow.run.usage.value": "{tokens} tokens · {steps} etapas",
  "chat.toolCall.workflow.running": "Validando fluxo de trabalho",
  "chat.toolCall.workflow.save.overwrite": "substituir",
  "chat.toolCall.workflow.save.saved": "Fluxo de trabalho salvo",
  "chat.toolCall.workflow.save.saving": "Salvando fluxo de trabalho",
  "chat.toolCall.workflow.save.scope.global":
    "Global · visível em todos os projetos",
  "chat.toolCall.workflow.save.scope.hiddenByProject":
    "Este projeto já tem um fluxo de trabalho com este nome, que ocultará este aqui",
  "chat.toolCall.workflow.save.scope.hidesGlobal":
    "Um fluxo de trabalho global com este nome será ocultado por este",
  "chat.toolCall.workflow.save.scope.label": "Escopo",
  "chat.toolCall.workflow.save.scope.project": "Projeto",
  "chat.toolCall.workflow.saveRun.action": "Salvar",
  "chat.toolCall.workflow.saveRun.announce.global":
    "Salvo como fluxo de trabalho global",
  "chat.toolCall.workflow.saveRun.announce.project": "Salvo no projeto",
  "chat.toolCall.workflow.saveRun.chip": "Salvo",
  "chat.toolCall.workflow.saveRun.chip.hint":
    "Ver na central de fluxos de trabalho",
  "chat.toolCall.workflow.saveRun.consequence":
    "Grava {path}; depois, ele pode ser executado novamente pelo nome em Automações › Fluxos de trabalho.",
  "chat.toolCall.workflow.saveRun.description": "Descrição",
  "chat.toolCall.workflow.saveRun.description.helper":
    "Quando usar e os argumentos podem ser adicionados depois na central de fluxos de trabalho.",
  "chat.toolCall.workflow.saveRun.error.compile_failed":
    "O script não passou na verificação de tipos; nada foi gravado.",
  "chat.toolCall.workflow.saveRun.error.generic": "Falha ao salvar.",
  "chat.toolCall.workflow.saveRun.error.invalid_name":
    "Apenas letras, dígitos e - _ .",
  "chat.toolCall.workflow.saveRun.error.run_not_found":
    "Esta execução não tem registro aqui, então não pode ser salva diretamente.",
  "chat.toolCall.workflow.saveRun.error.script_missing":
    "Esta execução não manteve o script, então use o caminho acima.",
  "chat.toolCall.workflow.saveRun.error.target_exists":
    "Já existe um fluxo de trabalho com este nome; confirme a substituição e salve novamente.",
  "chat.toolCall.workflow.saveRun.error.write_error":
    "Falha ao gravar; nada foi salvo.",
  "chat.toolCall.workflow.saveRun.lead": "Deixar o Quin refinar e salvar",
  "chat.toolCall.workflow.saveRun.lead.hint":
    "O Quin extrai um fluxo de trabalho reutilizável para você e depois pede sua confirmação.",
  "chat.toolCall.workflow.saveRun.lead.sending": "Enviado ao Quin…",
  "chat.toolCall.workflow.saveRun.lead.unsupported":
    "Este agente não pode salvar diretamente.",
  "chat.toolCall.workflow.saveRun.name": "Nome",
  "chat.toolCall.workflow.saveRun.name.helper":
    "Letras, dígitos, - _ . ; no máximo 64 caracteres",
  "chat.toolCall.workflow.saveRun.name.invalid":
    "Apenas letras, dígitos e - _ .",
  "chat.toolCall.workflow.saveRun.name.placeholder": "pr-layered-review",
  "chat.toolCall.workflow.saveRun.or": "ou salve como está",
  "chat.toolCall.workflow.saveRun.overwrite":
    "Este projeto já tem um fluxo de trabalho com este nome; salvar vai substituí-lo. Os registros de execução dele são mantidos.",
  "chat.toolCall.workflow.saveRun.runAgain": "Executar novamente",
  "chat.toolCall.workflow.saveRun.scope.remoteOnly":
    "Um projeto remoto só pode salvar dentro do projeto.",
  "chat.toolCall.workflow.saveRun.shadowing": "{text}.",
  "chat.toolCall.workflow.saveRun.starting": "Iniciando…",
  "chat.toolCall.workflow.saveRun.submit": "Salvar como está",
  "chat.toolCall.workflow.saveRun.submit.overwrite":
    "Substituir e salvar como está",
  "chat.toolCall.workflow.saveRun.submit.saving": "Salvando…",
  "chat.toolCall.workflow.saveRun.title": "Salvar fluxo de trabalho",
  "chat.toolCall.workflow.scope.global": "Global",
  "chat.toolCall.workflow.script.args.truncated":
    "Os argumentos foram encurtados antes de serem registrados no journal.",
  "chat.toolCall.workflow.script.kind.step": "Etapa",
  "chat.toolCall.workflow.script.listTruncated":
    "Apenas as primeiras {count} etapas são exibidas.",
  "chat.toolCall.workflow.script.loadFailed":
    "Não foi possível carregar as etapas do script: {error}",
  "chat.toolCall.workflow.script.notStarted.body":
    "Leituras, pesquisas e comandos aparecem aqui assim que o script interage com o projeto.",
  "chat.toolCall.workflow.script.notStarted.title":
    "O script ainda não executou nada",
  "chat.toolCall.workflow.script.now": "agora",
  "chat.toolCall.workflow.script.result.empty": "Nenhuma correspondência.",
  "chat.toolCall.workflow.script.result.files": "{count} arquivos",
  "chat.toolCall.workflow.script.result.lines": "{count} linhas",
  "chat.toolCall.workflow.script.result.loadFailed":
    "Não foi possível carregar o resultado: {error}",
  "chat.toolCall.workflow.script.result.loading": "Carregando…",
  "chat.toolCall.workflow.script.result.matches": "{count} correspondências",
  "chat.toolCall.workflow.script.result.more": "… mais {count}",
  "chat.toolCall.workflow.script.result.stderr": "stderr",
  "chat.toolCall.workflow.script.result.truncated":
    "Mostrando os primeiros {shown} de {total}; o resultado completo permanece no journal.",
  "chat.toolCall.workflow.script.search.in": "em",
  "chat.toolCall.workflow.script.startedAgo": "iniciado há {ago}",
  "chat.toolCall.workflow.script.status.exit": "saída {code}",
  "chat.toolCall.workflow.script.status.replayed": "reproduzido",
  "chat.toolCall.workflow.script.status.replayedHint":
    "Reproduzido a partir do journal de uma execução anterior; o comando não foi executado novamente.",
  "chat.toolCall.workflow.script.status.timedOut": "tempo esgotado",
  "chat.toolCall.workflow.script.summary.phases": "{count} fases",
  "chat.toolCall.workflow.script.summary.phases.one": "1 fase",
  "chat.toolCall.workflow.script.summary.steps": "{count} etapas",
  "chat.toolCall.workflow.script.summary.steps.one": "1 etapa",
  "chat.toolCall.workflow.script.title": "Script",
  "chat.toolCall.workflow.script.unavailable":
    "Esta sessão não consegue mostrar as etapas do script. Atualize a CLI para lê-las.",
  "chat.toolCall.workflow.script.verb.read": "Leu",
  "chat.toolCall.workflow.script.verb.searched": "Pesquisou",
  "chat.toolCall.workflow.settingsChange.kind": "Configurações alteradas",
  "chat.toolCall.workflow.settingsChange.limit": "no máximo {n} ao mesmo tempo",
  "chat.toolCall.workflow.settingsChange.limitDefault":
    "limite de volta ao padrão",
  "chat.toolCall.workflow.settingsChange.model": "subagentes no {model}",
  "chat.toolCall.workflow.settingsChange.modelSession":
    "subagentes de volta ao modelo da sessão",
  "chat.toolCall.workflow.snippet.logsEmpty": "Sem logs",
  "chat.toolCall.workflow.snippet.passed": "OK",
  "chat.toolCall.workflow.snippet.ran": "Trecho de fluxo de trabalho",
  "chat.toolCall.workflow.snippet.section.code": "Código",
  "chat.toolCall.workflow.snippet.section.logs": "Logs",
  "chat.toolCall.workflow.snippet.section.response": "Valor de retorno",
  "chat.toolCall.workflow.snippet.validating":
    "Executando trecho de fluxo de trabalho",
  "chat.toolCall.workflow.subagentModel.tooltip":
    "Os subagentes são executados em {model}. O agente principal continua usando o modelo da sessão.",
  "chat.toolCall.workflow.subagentModel.withLevel":
    "{model} · raciocínio {level}",
  "chat.toolCall.workflow.timeline.ledge.earlier":
    "{count} fase(s) anterior(es) fora da área visível",
  "chat.toolCall.workflow.timeline.ledge.later":
    "{count} fase(s) posterior(es) fora da área visível",
  "chat.toolCall.workflow.timeline.openAgent": "Abrir a transcrição de {name}",
  "chat.toolCall.workflow.timeline.openScript":
    "Abrir as etapas do script em {phase}",
  "chat.toolCall.workflow.timeline.roster.done": "{count} concluídos",
  "chat.toolCall.workflow.timeline.roster.door.fold":
    "mais {count} subagentes · recolher",
  "chat.toolCall.workflow.timeline.roster.door.list":
    "mais {count} subagentes · listar aqui",
  "chat.toolCall.workflow.timeline.roster.failed": "{count} com falha",
  "chat.toolCall.workflow.timeline.roster.more": "mais {count}",
  "chat.toolCall.workflow.timeline.roster.moreTitle":
    "mais {count} subagentes · listar todos no painel de execução",
  "chat.toolCall.workflow.timeline.roster.pending": "{count} pendentes",
  "chat.toolCall.workflow.timeline.roster.running": "{count} em execução",
  "chat.toolCall.workflow.timeline.roster.unlisted.many":
    "Mais {count} subagentes não listados",
  "chat.toolCall.workflow.timeline.roster.unlisted.one":
    "Mais 1 subagente não listado",
  "chat.toolCall.workflow.timeline.rounds": "visitado {count} vezes",
  "chat.toolCall.workflow.timeline.scrollbar":
    "Posição de rolagem da linha do tempo",
  "chat.toolCall.workflow.toFix": "{count} a corrigir",
  "chat.toolCall.workflow.truncated": "Alguns diagnósticos foram omitidos.",
  "chat.toolCall.workflow.writing": "Escrevendo fluxo de trabalho",
  "chat.toolbar.combined.effort": "Esforço",
  "chat.toolbar.combined.models": "Modelos",
  "chat.toolbar.combined.provider": "Provedor",
  "chat.toolbar.combined.selectModel": "Selecionar modelo",
  "chat.toolbar.computerUse.label": "Computer Use",
  "chat.toolbar.computerUse.tooltip.error":
    "Falha ao ativar o Computer Use. Reinicie o app Quin e tente novamente, ou peça ao Quin para investigar os logs",
  "chat.toolbar.computerUse.tooltip.idle":
    "Computer Use inativo — ele será iniciado automaticamente no primeiro uso",
  "chat.toolbar.computerUse.tooltip.permissionRequired":
    "Permissões do macOS ausentes — clique para conceder",
  "chat.toolbar.computerUse.tooltip.ready":
    "Computer Use pronto — basta descrever o que você quer que o Quin faça",
  "chat.toolbar.computerUse.tooltip.sessionBusy":
    "Há uma conversa em andamento. Não é possível alternar o Computer Use agora — tente novamente quando ela terminar.",
  "chat.toolbar.computerUse.tooltip.starting":
    "Ativando o plugin Computer Use…",
  "chat.toolbar.draftConfigWriteFailed":
    "Falha ao atualizar a configuração. Tente novamente.",
  "chat.toolbar.mode.description":
    "Troque o modo de permissão e execução da tarefa, como padrão, plano ou aceitar edições.",
  "chat.toolbar.mode.label": "Trocar modo",
  "chat.toolbar.model.description":
    "Escolha o modelo usado nesta tarefa. O atalho abre o menu de modelos.",
  "chat.toolbar.model.empty": "Nenhum modelo encontrado",
  "chat.toolbar.model.label": "Escolher modelo",
  "chat.toolbar.model.loadFailedRetry":
    "Falha ao carregar os modelos. Tentar novamente",
  "chat.toolbar.model.manageModels": "Gerenciar modelos",
  "chat.toolbar.model.remoteWaiting": "Aguardando modelos remotos",
  "chat.toolbar.model.searchPlaceholder": "Pesquisar modelos...",
  "chat.toolbar.model.targetMissing": "Nenhum destino de modelo",
  "chat.toolbar.modelSwitch.lockedByRunningTask":
    "Há uma tarefa em execução. Conclua-a antes de trocar de provedor de modelo.",
  "chat.toolbar.modelSwitch.lockedByRunningTask.short": "ocupado",
  "chat.toolbar.modelSwitch.stage.applyingCustomProvider":
    "Aplicando provedor de modelo personalizado...",
  "chat.toolbar.modelSwitch.stage.fallbackConfigOption":
    "Recorrendo à API de opções de configuração...",
  "chat.toolbar.modelSwitch.stage.persistingWorkspace":
    "Salvando modelo padrão do espaço de trabalho...",
  "chat.toolbar.modelSwitch.stage.restartingRuntime":
    "Reiniciando o runtime do modelo...",
  "chat.toolbar.modelSwitch.stage.settingModel": "Trocando modelo...",
  "chat.toolbar.modelSwitch.stage.syncingSession":
    "Sincronizando modelo da sessão...",
  "chat.toolbar.thoughtLevel.description":
    "Ajuste quanto o agente pensa antes de responder. Um esforço maior costuma ser mais estável, porém mais lento.",
  "chat.toolbar.thoughtLevel.label": "Esforço de raciocínio",
  "chat.toolbar.thoughtLevel.placeholder": "Selecionar nível de raciocínio",
  "chat.toolbar.thoughtLevel.tooltip": "Nível de raciocínio",
  "chat.toolbar.thoughtLevel.value.high": "Alto",
  "chat.toolbar.thoughtLevel.value.low": "Baixo",
  "chat.toolbar.thoughtLevel.value.max": "Máximo",
  "chat.toolbar.thoughtLevel.value.medium": "Médio",
  "chat.toolbar.thoughtLevel.value.minimal": "Mínimo",
  "chat.toolbar.thoughtLevel.value.off": "Desativado",
  "chat.toolbar.thoughtLevel.value.on": "Ativado",
  "chat.toolbar.thoughtLevel.value.ultra": "Ultra",
  "chat.toolbar.thoughtLevel.value.xhigh": "Muito alto",
  "chat.topicPreparation.failed": "Falha ao preparar materiais",
  "chat.topicPreparation.preparing": "Preparando materiais",
  "chat.topicPreparation.retry": "Tentar novamente",
  "chat.topicPreparation.waitingStop": "Aguardando a execução atual parar",
  "chat.turnNavigator.emptyAssistant": "Ainda não há texto do assistente",
  "chat.turnNavigator.jumpToQuery": "Ir para a pergunta {index}",
  "chat.turnNavigator.label": "Mapa de perguntas da conversa",
  "chat.turnNavigator.runningAssistant": "O assistente ainda está trabalhando",
  "chat.turnNavigator.userFallback": "Pergunta do usuário",
  "chat.userInput.epilogue.label":
    "Instruções do mecanismo de fluxo de trabalho",
  "chat.webElements.many": "{count} selecionados",
  "chat.webElements.one": "1 elemento web",
  "chat.webElements.remove": "Remover contexto do elemento web",
  "chat.workflowLaunch.scope.global": "Global",
  "chat.workflowLaunch.scope.project": "Projeto",
  "chat.workflowLaunch.settings.defaultLimit": "padrão",
  "chat.workflowLaunch.settings.defaultLimitValue": "padrão {n}",
  "chat.workflowLaunch.settings.limit": "Concorrência máxima",
  "chat.workflowLaunch.settings.model": "Modelo do subagente",
  "chat.workflowLaunch.settings.sessionModel": "modelo da sessão",
  "chat.workflowLaunch.settingsChangedByYou":
    "Configurações alteradas por você",
  "chat.workflowLaunch.startedByYou":
    "Iniciado por você na central de fluxos de trabalho",
  "chat.workspaceHookPending.dismiss": "Dispensar",
  "chat.workspaceHookPending.message":
    "{count} hook(s) do espaço de trabalho aguardando revisão; desativado(s) nesta sessão",
  "chat.workspaceHookPending.review": "Revisar",
  "codeBlock.copyCode": "Copiar código",
  "codeBlock.mermaid.ariaLabel": "Diagrama Mermaid",
  "codeBlock.mermaid.close": "Fechar pré-visualização",
  "codeBlock.mermaid.empty": "O código-fonte Mermaid está vazio.",
  "codeBlock.mermaid.error": "Falha ao renderizar o diagrama Mermaid",
  "codeBlock.mermaid.fit": "Ajustar à janela",
  "codeBlock.mermaid.loading": "Renderizando diagrama...",
  "codeBlock.mermaid.openPreview": "Abrir pré-visualização",
  "codeBlock.mermaid.previewDescription":
    "Pré-visualização do diagrama Mermaid com zoom e movimentação.",
  "codeBlock.mermaid.reset": "Redefinir zoom",
  "codeBlock.mermaid.resetZoom": "Redefinir zoom",
  "codeBlock.mermaid.source": "Código-fonte",
  "codeBlock.mermaid.zoomIn": "Aumentar zoom",
  "codeBlock.mermaid.zoomLevel": "Nível de zoom",
  "codeBlock.mermaid.zoomOut": "Diminuir zoom",
  "codeBlock.mermaid.zoomToFit": "Ajustar à tela",
  "codeBlock.mermaid.zoomToPercent": "Zoom em {percent}%",
  "codeBlock.wrapLines": "Quebrar linhas",
  "codeViewer.binary":
    "Este arquivo parece conter dados binários e ainda não pode ser pré-visualizado como código.",
  "codeViewer.close": "Fechar visualizador de código",
  "codeViewer.comment.add": "Adicionar comentário",
  "codeViewer.comment.addTooltip": "Clique ou arraste para comentar",
  "codeViewer.comment.commentLabel": "Comentário",
  "codeViewer.comment.contextLabel": "Contexto do código",
  "codeViewer.comment.delete": "Excluir comentário",
  "codeViewer.comment.line": "Comentar na linha {line}",
  "codeViewer.comment.placeholder": "Comentário opcional para este código...",
  "codeViewer.comment.range": "Comentar nas linhas {startLine} a {endLine}",
  "codeViewer.comment.submit": "Adicionar ao chat",
  "codeViewer.empty": "O arquivo está vazio",
  "codeViewer.excel.sheetTabs": "Planilhas da pasta de trabalho",
  "codeViewer.fileMissing":
    "O arquivo não existe ou este ambiente não pode acessar esse caminho.",
  "codeViewer.fileTooLarge":
    "Este arquivo excede o limite de pré-visualização de 512 KB. Abra-o em outro editor para ver o conteúdo completo.",
  "codeViewer.imageUnavailable":
    "A pré-visualização desta imagem não está disponível no momento.",
  "codeViewer.loadingFile": "Carregando arquivo...",
  "codeViewer.loadingImage": "Carregando pré-visualização da imagem...",
  "codeViewer.loadingMedia": "Carregando pré-visualização da mídia...",
  "codeViewer.loadingPdf": "Carregando pré-visualização do PDF...",
  "codeViewer.loadingPptx": "Carregando pré-visualização da apresentação...",
  "codeViewer.markdownMode": "Markdown",
  "codeViewer.markdownPreview": "Pré-visualização",
  "codeViewer.markdownSource": "Código-fonte",
  "codeViewer.mediaLoadFailed":
    "Falha ao carregar a mídia. Tente novamente mais tarde ou abra-a em um aplicativo externo.",
  "codeViewer.mediaUnavailable":
    "A pré-visualização desta mídia não está disponível no momento.",
  "codeViewer.mediaUnsupported":
    "Este ambiente não consegue reproduzir este formato de mídia.",
  "codeViewer.officeTooLarge":
    "Este arquivo do Office é grande demais para pré-visualizar (máximo de 25 MB).",
  "codeViewer.officeUnavailable":
    "Não é possível pré-visualizar este arquivo do Office.",
  "codeViewer.openSourcePreview": "Ver código-fonte",
  "codeViewer.partialPreview": "Mostrando os primeiros 512 KB",
  "codeViewer.partialPreviewBanner":
    "O arquivo excede o limite de pré-visualização. Abra-o com outra ferramenta.",
  "codeViewer.partialPreviewHint":
    "Este arquivo é grande, por isso apenas os primeiros 512 KB são exibidos. Use Abrir para ver o conteúdo completo.",
  "codeViewer.pdf.loadError": "Falha ao carregar o PDF",
  "codeViewer.pdf.loading": "Carregando PDF...",
  "codeViewer.pdf.nextPage": "Próxima página",
  "codeViewer.pdf.noData": "Sem dados de PDF",
  "codeViewer.pdf.pageInput": "Número da página",
  "codeViewer.pdf.previousPage": "Página anterior",
  "codeViewer.pdf.zoomIn": "Aumentar zoom",
  "codeViewer.pdf.zoomOut": "Diminuir zoom",
  "codeViewer.pdfUnavailable":
    "A pré-visualização deste PDF não está disponível no momento.",
  "codeViewer.pptx.addToConversation": "Adicionar à conversa",
  "codeViewer.pptx.aiEdit": "Edição com IA",
  "codeViewer.pptx.cancelAiEdit": "Cancelar",
  "codeViewer.pptx.commentPlaceholder":
    "Adicione um comentário para este elemento",
  "codeViewer.pptx.exitElementSelection": "Sair da seleção",
  "codeViewer.pptx.exportPdf": "Exportar como PDF",
  "codeViewer.pptx.exportPdfFailed": "Falha ao exportar o PDF",
  "codeViewer.pptx.exportPdfSuccess": "PDF salvo em {path}",
  "codeViewer.pptx.exportingPdf": "Exportando PDF...",
  "codeViewer.pptx.fileTooLarge":
    "Esta apresentação excede o limite de pré-visualização de 64 MB.",
  "codeViewer.pptx.incomplete":
    "Esta apresentação foi alterada ou truncada durante a leitura, por isso não pode ser pré-visualizada. Tente novamente.",
  "codeViewer.pptx.legacyFileTooLarge":
    "Este ambiente remoto pode pré-visualizar apresentações de até 8 MB.",
  "codeViewer.pptx.loadError": "Falha ao carregar a apresentação",
  "codeViewer.pptx.loading": "Carregando apresentação...",
  "codeViewer.pptx.nextPage": "Próximo slide",
  "codeViewer.pptx.noSlides": "Esta apresentação não tem slides",
  "codeViewer.pptx.pageInput": "Número do slide",
  "codeViewer.pptx.previousPage": "Slide anterior",
  "codeViewer.pptx.selectElement": "Selecionar elemento",
  "codeViewer.pptx.thumbnail": "Slide {pageNumber}",
  "codeViewer.pptx.thumbnails": "Miniaturas dos slides",
  "codeViewer.pptx.zoomIn": "Aumentar zoom",
  "codeViewer.pptx.zoomOut": "Diminuir zoom",
  "codeViewer.pptxUnavailable":
    "A pré-visualização desta apresentação não está disponível no momento.",
  "codeViewer.review.targetLineMissing":
    "A linha de destino não existe. O comentário é exibido no topo do arquivo.",
  "codeViewer.svgMode": "SVG",
  "codeViewer.svgPreview": "Pré-visualização",
  "codeViewer.svgSource": "Código",
  "codeViewer.title": "Visualizador de código",
  "codeViewer.viewCode": "Ver código",
  "codeViewer.viewDiff": "Ver diff",
  "codeViewer.wrapLines": "Quebrar linhas",
  "codingPlan.quotaReset.completed": "Redefinida",
  "codingPlan.quotaReset.completedAt": "Redefinida às {time}",
  "codingPlan.quotaReset.confirm": "Redefinir",
  "codingPlan.quotaReset.confirmAria":
    "Confirmar redefinição da cota de 5 horas",
  "codingPlan.quotaReset.confirmAriaWeek":
    "Confirmar redefinição da cota semanal",
  "codingPlan.quotaReset.confirmTitle": "Redefinir sua cota de 5 horas?",
  "codingPlan.quotaReset.confirmTitleWeek": "Redefinir a cota desta semana?",
  "codingPlan.quotaReset.contextReminder.available":
    "{count} redefinição disponível",
  "codingPlan.quotaReset.contextReminder.dismiss": "Dispensar lembrete",
  "codingPlan.quotaReset.contextReminder.expiresIn": "A redefinição expira em",
  "codingPlan.quotaReset.countdown.daysHours": "{days}d {hours}h",
  "codingPlan.quotaReset.countdown.daysOnly": "{days}d",
  "codingPlan.quotaReset.countdown.hoursMinutes": "{hours}h {minutes}min",
  "codingPlan.quotaReset.countdown.hoursOnly": "{hours}h",
  "codingPlan.quotaReset.countdown.minutesSeconds": "{minutes}min {seconds}s",
  "codingPlan.quotaReset.dialog.back": "Voltar",
  "codingPlan.quotaReset.dialog.confirmHint":
    "Isso usará 1 redefinição (expira em {date}) e não pode ser desfeito.",
  "codingPlan.quotaReset.dialog.expiresIn": "Expira em {time}",
  "codingPlan.quotaReset.dialog.expiresInSoonest":
    "A mais próxima expira em {time}",
  "codingPlan.quotaReset.dialog.fiveHour": "Redefinição da cota de 5 horas",
  "codingPlan.quotaReset.dialog.itemCount": "×{count}",
  "codingPlan.quotaReset.dialog.remaining": "Cota restante",
  "codingPlan.quotaReset.dialog.resettable": "Redefinições disponíveis",
  "codingPlan.quotaReset.dialog.title": "Cota redefinível",
  "codingPlan.quotaReset.dialog.week": "Redefinição da cota semanal",
  "codingPlan.quotaReset.done": "Cota de 5 horas redefinida",
  "codingPlan.quotaReset.doneWeek": "Cota semanal redefinida",
  "codingPlan.quotaReset.expiresIn": "Expira em {time}",
  "codingPlan.quotaReset.failed": "Falha na redefinição. Tente novamente.",
  "codingPlan.quotaReset.openDialog": "Obter {count} redefinições de cota",
  "codingPlan.quotaReset.opportunity": "{count} redefinição disponível",
  "codingPlan.quotaReset.processing": "Redefinindo cota de 5 horas…",
  "codingPlan.quotaReset.processingWeek": "Redefinindo cota semanal…",
  "codingPlan.quotaReset.reset": "Redefinir",
  "codingPlan.quotaReset.resetAria": "Redefinir cota de 5 horas",
  "codingPlan.quotaReset.resetAriaWeek": "Redefinir cota semanal",
  "codingPlan.quotaReset.success": "Redefinição concluída",
  "collab.presence.hint":
    "A colaboração está conectada; suas edições sincronizam em tempo real com os outros membros.",
  "collab.presence.online": "{count} online",
  "collab.presence.onlySelf": "Só você",
  "collab.presence.reconnecting": "Reconectando",
  "collab.presence.tooltip": "Online: {names}",
  "collab.presence.unavailable": "Colaboração desativada",
  "commandCenter.clearHistory": "Limpar histórico de pesquisa",
  "commandCenter.collapseHistory": "Recolher histórico de pesquisa",
  "commandCenter.empty.recentChanges":
    "Nenhuma alteração recente na tarefa atual",
  "commandCenter.empty.recentTasks": "Nenhuma tarefa recente",
  "commandCenter.expandHistory": "Expandir histórico de pesquisa",
  "commandCenter.history": "Histórico de pesquisa",
  "commandCenter.moreResults": "Mostrar mais resultados",
  "commandCenter.noResults": "Nenhum resultado relacionado",
  "commandCenter.open": "Pesquisar",
  "commandCenter.placeholder": "Pesquisar ações, tarefas ou arquivos",
  "commandCenter.scope.all": "Tudo",
  "commandCenter.scope.commands": "Ações",
  "commandCenter.scope.conversations": "Tarefas",
  "commandCenter.scope.files": "Arquivos",
  "commandCenter.scopeTabs": "Seções da central de comandos",
  "commandCenter.section.commands": "Ações rápidas",
  "commandCenter.section.conversations": "Tarefas",
  "commandCenter.section.files": "Arquivos",
  "commandCenter.section.recentChanges": "Alterações recentes",
  "commandCenter.section.recentTasks": "Tarefas recentes",
  "common.back": "Voltar",
  "common.cancel": "Cancelar",
  "common.close": "Fechar",
  "common.confirm": "Confirmar",
  "common.connecting": "Conectando...",
  "common.delete": "Excluir",
  "common.generating": "Gerando...",
  "common.listSeparator": ", ",
  "common.loading": "Carregando...",
  "common.more": "Mais",
  "common.next": "Avançar",
  "common.open": "Abrir",
  "common.refresh": "Atualizar",
  "common.retry": "Tentar novamente",
  "common.save": "Salvar",
  "common.saving": "Salvando...",
  "confirmDialog.archivedTaskDeleteDescription":
    "As tarefas serão removidas da lista de tarefas e do Arquivo.",
  "confirmDialog.archivedTaskDeleteTitle": "Excluir esta tarefa arquivada?",
  "confirmDialog.projectRemoveDescription":
    "O projeto “{projectName}” será removido da barra lateral, mas os arquivos no disco permanecem intactos.",
  "confirmDialog.projectRemoveTitle": "Remover este projeto?",
  "confirmDialog.taskArchiveDescription":
    "Ele sai da lista de tarefas atual e fica em Tarefas arquivadas, nas Configurações, onde você pode excluí-la definitivamente depois.",
  "confirmDialog.taskArchiveSkipNextTime": "Não perguntar de novo",
  "confirmDialog.taskArchiveTitle": "Arquivar “{taskTitle}”?",
  "confirmDialog.taskDeleteDescription":
    "Isso exclui a tarefa deste dispositivo permanentemente. Depois não será possível recuperá-la pelo Quin Work, então prossiga com cuidado.",
  "confirmDialog.taskDeleteTitle": "Excluir esta tarefa?",
  "conversationShare.artifact.dashboardInvalid":
    "Não foi possível exibir o painel",
  "conversationShare.artifact.dashboardUnavailable": "Painel indisponível",
  "conversationShare.artifact.limitExceeded":
    "Limite de tamanho do compartilhamento excedido",
  "conversationShare.artifact.loading": "Carregando…",
  "conversationShare.artifact.notIncluded": "Este artefato não foi incluído",
  "conversationShare.artifact.openDownload": "Abrir / baixar",
  "conversationShare.artifact.openFile": "Abrir arquivo",
  "conversationShare.artifact.previewFailed":
    "Falha na pré-visualização; tente abrir o arquivo",
  "conversationShare.artifact.resourceUnavailable": "Recurso indisponível",
  "conversationShare.artifact.sourceUnavailable": "Origem indisponível",
  "conversationShare.artifact.unsupported":
    "Não compatível com este compartilhamento",
  "conversationShare.capturedSnapshot":
    "Snapshot no momento do compartilhamento",
  "conversationShare.copyFailed":
    "Não foi possível copiar o link de compartilhamento",
  "conversationShare.copyLink": "Copiar link",
  "conversationShare.copySucceeded": "Link de compartilhamento copiado",
  "conversationShare.disclosure.checkbox":
    "Verifiquei: não há informações sensíveis.",
  "conversationShare.disclosure.description": "Sem verificações automáticas.",
  "conversationShare.disclosure.scope.conversation":
    "Conteúdo da conversa: mensagens do usuário, respostas do assistente e títulos de tarefas",
  "conversationShare.disclosure.scope.note":
    "O sistema não verifica nem oculta esse conteúdo automaticamente. Revise cada item antes de compartilhar.",
  "conversationShare.disclosure.scope.reviewLabel": "Revise estas áreas",
  "conversationShare.disclosure.scope.sensitive":
    "Credenciais, tokens, senhas, chaves privadas, endereços internos e informações pessoais",
  "conversationShare.disclosure.scope.sensitiveLabel": "Verifique com atenção",
  "conversationShare.disclosure.scope.title": "Escopo da revisão",
  "conversationShare.disclosure.scope.trigger": "O que verificar",
  "conversationShare.error.activeSubagent":
    "Uma subtarefa selecionada ainda está em execução. Aguarde sua conclusão antes de compartilhar.",
  "conversationShare.error.activeToolCall":
    "Uma chamada de ferramenta selecionada ainda está ativa. Aguarde sua conclusão antes de compartilhar.",
  "conversationShare.error.artifactChanged":
    "Um arquivo pré-visualizado foi alterado antes do compartilhamento. Gere novamente o arquivo de pré-visualização e tente outra vez.",
  "conversationShare.error.artifactExtensionMissing":
    "Um arquivo pré-visualizado não tem uma extensão válida. Verifique o arquivo e tente novamente.",
  "conversationShare.error.artifactManifest":
    "O manifesto dos arquivos de pré-visualização está incompleto. Gere o arquivo novamente e atualize o painel de compartilhamento.",
  "conversationShare.error.artifactNotAllowed":
    "Um tipo de arquivo pré-visualizado não é compatível com o compartilhamento. Desmarque essa conversa e tente novamente.",
  "conversationShare.error.artifactOutsideWorkspace":
    "Um arquivo pré-visualizado está fora do espaço de trabalho atual. Gere-o novamente ou mova-o e tente outra vez.",
  "conversationShare.error.artifactReadFailed":
    "Não foi possível ler um arquivo pré-visualizado. Verifique se ele ainda existe e está acessível e tente novamente.",
  "conversationShare.error.artifactSizeLimit":
    "Um arquivo excede o limite de tamanho por arquivo. Desmarque esse turno ou use um arquivo menor e tente novamente.",
  "conversationShare.error.artifactTypeNotAllowed":
    "Um tipo de arquivo pré-visualizado não é permitido para compartilhamento. Desmarque o turno correspondente e tente novamente.",
  "conversationShare.error.authenticationRequired":
    "Entre no Quin antes de compartilhar. Se você já entrou, entre novamente e tente outra vez.",
  "conversationShare.error.connectionUnavailable":
    "A conexão com o desktop não está pronta. Reabra o painel de compartilhamento e tente novamente.",
  "conversationShare.error.disclosureRequired":
    "Revise e confirme o conteúdo compartilhado antes de criar o link.",
  "conversationShare.error.featureDisabled":
    "O compartilhamento está indisponível no momento. Tente novamente mais tarde.",
  "conversationShare.error.inlineToolImage":
    "Um turno selecionado contém uma imagem de ferramenta incorporada não compatível. Desmarque esse turno e tente novamente.",
  "conversationShare.error.inputAttachment":
    "Não foi possível compartilhar um anexo de entrada do usuário. Verifique se ele ainda existe e tente novamente.",
  "conversationShare.error.invalidContract":
    "O Quin não conseguiu ler a resposta do serviço de compartilhamento, então o compartilhamento não foi concluído. Tente novamente mais tarde. Se o erro persistir, copie o ID da solicitação em Detalhes do erro e entre em contato com o suporte.",
  "conversationShare.error.invalidContractHttp":
    "O serviço de compartilhamento retornou HTTP {status}. Tente novamente e, se o problema persistir, forneça os detalhes do erro.",
  "conversationShare.error.invalidConversation":
    "A conversa selecionada não pode ser publicada. Desmarque os turnos mais recentes e tente novamente. Se o erro persistir, copie o ID da solicitação nos detalhes do erro e informe o problema.",
  "conversationShare.error.invalidSelection":
    "A conversa selecionada foi alterada. Reabra o painel de compartilhamento e selecione-a novamente.",
  "conversationShare.error.limitExceeded":
    "A conversa selecionada ou seus arquivos excedem o limite de compartilhamento. Selecione menos conversas.",
  "conversationShare.error.missingProductTurn":
    "A conversa selecionada está incompleta. Reabra o painel de compartilhamento e selecione o turno novamente.",
  "conversationShare.error.network":
    "A conexão de compartilhamento foi interrompida ou expirou. Verifique sua rede e tente novamente.",
  "conversationShare.error.noShareableContent":
    "A seleção atual não tem conteúdo compartilhável. Selecione outros turnos.",
  "conversationShare.error.payloadLimit":
    "A conversa ou os arquivos selecionados excedem o limite de compartilhamento. Selecione menos itens e tente novamente.",
  "conversationShare.error.rateLimited":
    "Muitas tentativas de compartilhamento. Aguarde um momento e tente novamente.",
  "conversationShare.error.runningTurn":
    "Um turno selecionado ainda está em execução. Desmarque-o e aguarde sua conclusão antes de compartilhar.",
  "conversationShare.error.safetyCheckTimeout":
    "A verificação de segurança do compartilhamento demorou demais. Tente novamente mais tarde.",
  "conversationShare.error.streamingRow":
    "Uma resposta selecionada ainda está sendo gerada. Aguarde a conclusão do turno antes de compartilhar.",
  "conversationShare.error.summary":
    "Falha no compartilhamento: {count} problema(s) encontrado(s). Veja os detalhes no painel de compartilhamento.",
  "conversationShare.error.unsafeUrl":
    "O conteúdo selecionado contém uma URL de arquivo local ou incorporada. Remova-a antes de compartilhar.",
  "conversationShare.error.unsupportedTimeline":
    "Um turno selecionado contém um registro de ramificação ou restauração não compatível. Desmarque esse turno e tente novamente.",
  "conversationShare.error.uploadFailed":
    "O upload está incompleto ou o estado do compartilhamento mudou. Tente novamente.",
  "conversationShare.expiry.genericDays": "{count} dias",
  "conversationShare.expiry.label": "Duração",
  "conversationShare.expiry.oneDay": "1 dia",
  "conversationShare.expiry.oneHour": "1 hora",
  "conversationShare.expiry.sevenDays": "7 dias",
  "conversationShare.expiry.thirtyDays": "30 dias",
  "conversationShare.generatingLink": "Gerando link de compartilhamento",
  "conversationShare.import.committing": "Criando a conversa compartilhada",
  "conversationShare.import.dividerLabel": "Importado do compartilhamento",
  "conversationShare.import.downloading":
    "Baixando arquivos compartilhados: {completed}/{total}",
  "conversationShare.import.expired":
    "O compartilhamento expirou. Peça ao autor para criar um novo",
  "conversationShare.import.failed":
    "Falha ao importar o compartilhamento. Tente novamente mais tarde; se o problema persistir, entre em contato com o suporte.",
  "conversationShare.import.failedWithArtifact":
    "Falha ao baixar o arquivo compartilhado {artifactDisplayName}. Verifique sua conexão e tente novamente.",
  "conversationShare.import.fallbackDefaultWorkspace":
    "Importado do compartilhamento: {title}. Nenhum espaço de trabalho de destino estava disponível, então a sessão foi criada no espaço de trabalho padrão {workspacePath}.",
  "conversationShare.import.fallbackRemoteWorkspace":
    "Importado do compartilhamento: {title}. O espaço de trabalho atual é remoto, o que ainda não é suportado pela importação, então a sessão foi criada no espaço de trabalho local {workspacePath}.",
  "conversationShare.import.installing": "Instalando arquivos compartilhados",
  "conversationShare.import.integrityFailed":
    "Falha na verificação do compartilhamento. Peça ao autor para criar um novo link.",
  "conversationShare.import.integrityFailedWithArtifact":
    "Falha na verificação do arquivo compartilhado {artifactDisplayName}; a importação foi interrompida. Peça ao autor para criar um novo link.",
  "conversationShare.import.loginRequired":
    "Este compartilhamento não pode ser importado anonimamente. Entre no Quin e tente novamente",
  "conversationShare.import.notFound":
    "Compartilhamento não encontrado ou acesso negado. Verifique o link e sua conta.",
  "conversationShare.import.retry": "Tentar novamente",
  "conversationShare.import.source": "Importado do compartilhamento: {title}",
  "conversationShare.issue.activeSubagent":
    "O turno {turnOrdinal} tem uma subtarefa em execução. Aguarde sua conclusão ou desmarque-o.",
  "conversationShare.issue.activeToolCall":
    "O turno {turnOrdinal} tem uma chamada de ferramenta não concluída. Desmarque este turno.",
  "conversationShare.issue.artifactChanged":
    "Turno {turnOrdinal}: {artifactDisplayName} foi alterado durante a leitura. Gere o arquivo novamente e tente outra vez.",
  "conversationShare.issue.artifactCountLimit":
    "A conversa tem {actual} artefatos, acima do limite de {limit}. Reduza os turnos selecionados.",
  "conversationShare.issue.artifactExtensionMissing":
    "Turno {turnOrdinal}: o arquivo de pré-visualização não tem uma extensão válida. Verifique o nome do arquivo e tente novamente.",
  "conversationShare.issue.artifactManifest":
    "O manifesto de artefatos de pré-visualização está duplicado ou incompleto. Gere os arquivos novamente e atualize o painel de compartilhamento.",
  "conversationShare.issue.artifactOutsideWorkspace":
    "Turno {turnOrdinal}: o arquivo de pré-visualização está fora do espaço de trabalho atual. Mova-o ou gere-o novamente e tente outra vez.",
  "conversationShare.issue.artifactReadFailed":
    "Turno {turnOrdinal}: não foi possível ler {artifactDisplayName}. Verifique se ele ainda existe e está acessível.",
  "conversationShare.issue.artifactSizeLimit":
    "{artifactDisplayName} tem {actual}, acima do limite por arquivo de {limit}. Desmarque o turno ou gere novamente um arquivo menor.",
  "conversationShare.issue.artifactTotalSizeLimit":
    "Os artefatos somam {actual}, acima do limite de {limit}. Reduza os artefatos ou desmarque o(s) turno(s) afetado(s).",
  "conversationShare.issue.artifactTypeNotAllowed":
    "Turno {turnOrdinal}: {artifactDisplayName} ({artifactType}) não pode ser compartilhado e será ignorado. Tipos compatíveis: {allowedFormats}.",
  "conversationShare.issue.clientRequestIdLabel":
    "ID da solicitação do cliente",
  "conversationShare.issue.codeLabel": "Código do erro",
  "conversationShare.issue.contentUnavailable":
    "Parte do conteúdo do fluxo de trabalho é compartilhada como resumo. Veja as observações de disponibilidade no compartilhamento.",
  "conversationShare.issue.copyRequestId": "Copiar ID da solicitação",
  "conversationShare.issue.deselectTurn": "Desmarcar este turno",
  "conversationShare.issue.details": "Detalhes do erro",
  "conversationShare.issue.inlineToolImage":
    "O turno {turnOrdinal} contém uma imagem de ferramenta incorporada que não pode ser incluída em um compartilhamento público.",
  "conversationShare.issue.inputAttachment":
    "O turno {turnOrdinal} contém um anexo de entrada do usuário, que não é compatível com esta versão. Desmarque este turno.",
  "conversationShare.issue.inputAttachmentUnavailable":
    "O turno {turnOrdinal} contém um anexo de entrada do usuário que não existe mais ou não pode ser lido.",
  "conversationShare.issue.invalidConversation":
    "A conversa selecionada está incompleta. Desmarque o(s) turno(s) afetado(s) e tente novamente.",
  "conversationShare.issue.invalidSelection":
    "Os turnos selecionados foram alterados. Volte à seleção e escolha-os novamente.",
  "conversationShare.issue.missingProductTurn":
    "Falta a identificação completa de um turno na seleção. Selecione a conversa novamente.",
  "conversationShare.issue.more": "Mais {count} problema(s) não exibido(s).",
  "conversationShare.issue.noShareableContent":
    "A seleção atual não tem conteúdo compartilhável. Selecione outros turnos.",
  "conversationShare.issue.payloadSizeLimit":
    "A solicitação de compartilhamento tem {actual}, acima do limite de {limit}. Reduza os turnos ou artefatos selecionados.",
  "conversationShare.issue.requestIdLabel": "ID da solicitação no servidor",
  "conversationShare.issue.requestIdMissing":
    "Nenhum ID de solicitação foi recebido do servidor.",
  "conversationShare.issue.retryPreflight": "Verificar novamente",
  "conversationShare.issue.rowsLimit":
    "A conversa tem {actual} linhas, acima do limite de {limit}. Reduza os turnos selecionados.",
  "conversationShare.issue.runningTurn":
    "O turno {turnOrdinal} ainda está em execução. Aguarde sua conclusão ou desmarque-o.",
  "conversationShare.issue.staleConversation":
    "A conversa foi alterada durante a preparação do compartilhamento. Volte à seleção e tente novamente.",
  "conversationShare.issue.streamingRow":
    "O turno {turnOrdinal} ainda está sendo gerado. Aguarde sua conclusão ou desmarque-o.",
  "conversationShare.issue.unknown":
    "O compartilhamento falhou em {phase}; não foi possível determinar a causa. Tente de novo e, se persistir, forneça os detalhes do erro.",
  "conversationShare.issue.unsafeUrl":
    "O turno {turnOrdinal} contém um endereço de arquivo local ou incorporado, o que não é compatível. Remova-o e tente novamente.",
  "conversationShare.issue.unsupportedTimeline":
    "O turno {turnOrdinal} contém um registro da linha do tempo que não pode ser incluído em um compartilhamento público.",
  "conversationShare.issue.uploadIncomplete":
    "A confirmação de upload de {artifactDisplayName} não corresponde ao arquivo. Verifique se ele não foi alterado e tente novamente.",
  "conversationShare.manage.cancel": "Cancelar",
  "conversationShare.manage.copied": "Copiado",
  "conversationShare.manage.copyLink": "Copiar link",
  "conversationShare.manage.createdAt": "Criado em {time}",
  "conversationShare.manage.emptyDescription":
    "As conversas que você compartilhar aparecerão aqui. Compartilhamentos expirados não são exibidos.",
  "conversationShare.manage.emptyTitle": "Nenhum compartilhamento ativo",
  "conversationShare.manage.expiresAt": "Expira em {time}",
  "conversationShare.manage.importImportable": "Importar e continuar",
  "conversationShare.manage.importReadonly": "Somente visualização",
  "conversationShare.manage.loadFailed":
    "Não foi possível carregar seus compartilhamentos.",
  "conversationShare.manage.loadMore": "Carregar mais",
  "conversationShare.manage.loadMoreFailed":
    "Não foi possível carregar mais. Tente novamente.",
  "conversationShare.manage.loading": "Carregando…",
  "conversationShare.manage.loadingMore": "Carregando…",
  "conversationShare.manage.login": "Entrar",
  "conversationShare.manage.loginDescription":
    "Entre com a conta que você usou para criar os compartilhamentos.",
  "conversationShare.manage.loginTitle":
    "Entre para gerenciar seus compartilhamentos",
  "conversationShare.manage.more": "Mais ações",
  "conversationShare.manage.nav": "Compartilhamentos",
  "conversationShare.manage.open": "Abrir página do compartilhamento",
  "conversationShare.manage.remainingDay": "Resta 1 dia",
  "conversationShare.manage.remainingDays": "Restam {count} dias",
  "conversationShare.manage.remainingHour": "Resta 1 hora",
  "conversationShare.manage.remainingHours": "Restam {count} horas",
  "conversationShare.manage.remainingLessThanHour": "Resta menos de 1 hora",
  "conversationShare.manage.remove": "Excluir",
  "conversationShare.manage.removeDescription":
    "O link deixa de funcionar permanentemente e o conteúdo compartilhado é removido. Não é possível desfazer.",
  "conversationShare.manage.removeTitle": "Excluir este compartilhamento?",
  "conversationShare.manage.restore": "Retomar compartilhamento",
  "conversationShare.manage.retry": "Tentar novamente",
  "conversationShare.manage.revoke": "Parar de compartilhar",
  "conversationShare.manage.revokeDescription":
    "O link deixa de funcionar imediatamente. Você pode retomá-lo depois. Links de download em páginas já abertas expiram em pouco tempo; cópias importadas não são afetadas.",
  "conversationShare.manage.revokeTitle": "Interromper este compartilhamento?",
  "conversationShare.manage.rowFailed": "A ação falhou. Tente novamente.",
  "conversationShare.manage.rowRateLimited":
    "Muitas solicitações. Tente novamente mais tarde.",
  "conversationShare.manage.rowRemovedNotice":
    "Um compartilhamento não está mais disponível e foi removido da lista.",
  "conversationShare.manage.statusActive": "Ativo",
  "conversationShare.manage.statusRevoked": "Interrompido",
  "conversationShare.manage.visibilityLink": "Qualquer pessoa com o link",
  "conversationShare.manage.visibilityPrivate": "Somente eu",
  "conversationShare.openLink": "Abrir página de compartilhamento",
  "conversationShare.partial.cancel": "Cancelar",
  "conversationShare.partial.confirm": "Criar link de compartilhamento",
  "conversationShare.partial.empty":
    "Não há conversas concluídas para compartilhar",
  "conversationShare.partial.panelLabel":
    "Selecione as conversas para compartilhar",
  "conversationShare.partial.preflightBlocked":
    "Parte do conteúdo não pode ser compartilhada. Corrija primeiro os problemas abaixo.",
  "conversationShare.partial.preflightChecking":
    "Verificando o conteúdo do compartilhamento…",
  "conversationShare.partial.preflightDeferred":
    "Alguns arquivos ainda não podem ser verificados. Eles serão verificados novamente na publicação.",
  "conversationShare.partial.preflightSkipped":
    "{count} arquivo(s) não serão incluídos no compartilhamento. Serão ignorados se você continuar.",
  "conversationShare.partial.publishing": "Gerando…",
  "conversationShare.partial.selectAll": "Selecionar tudo",
  "conversationShare.partial.selectionCount": "{selected}/{total}",
  "conversationShare.permission.linkEditor": "Link: importar e continuar",
  "conversationShare.permission.linkEditorSummary":
    "Link: importar e continuar",
  "conversationShare.permission.linkViewer": "Link: somente visualização",
  "conversationShare.permission.linkViewerSummary":
    "Link: somente visualização",
  "conversationShare.permission.private": "Somente eu",
  "conversationShare.permission.privateSummary": "Somente eu",
  "conversationShare.permissionLabel": "Acesso",
  "conversationShare.phase.checking": "Confirmar publicação",
  "conversationShare.phase.checkingPending": "Aguardando upload",
  "conversationShare.phase.collecting": "Preparar conteúdo",
  "conversationShare.phase.collectingComplete": "Conversa e artefatos prontos",
  "conversationShare.phase.collectingPending": "Aguardando início",
  "conversationShare.phase.failed": "Falhou",
  "conversationShare.phase.uploading": "Fazer upload dos artefatos",
  "conversationShare.phase.uploadingActive": "Enviando {completed} / {total}",
  "conversationShare.phase.uploadingComplete": "Upload dos artefatos concluído",
  "conversationShare.phase.uploadingPending": "Aguardando preparação",
  "conversationShare.popover.title": "Compartilhar conversa",
  "conversationShare.preflight.reviewDeferred":
    "Alguns arquivos precisam de verificação · Detalhes",
  "conversationShare.preflight.reviewIssues":
    "Revisar problemas de compartilhamento",
  "conversationShare.preflight.reviewSkipped":
    "Parte do conteúdo ficará incompleta · Detalhes",
  "conversationShare.progress.checking": "Confirmando a publicação…",
  "conversationShare.progress.checkingFailed":
    "Falha ao confirmar a publicação",
  "conversationShare.progress.collecting": "Coletando conversa e artefatos…",
  "conversationShare.progress.collectingFailed":
    "Falha ao coletar a conversa e os artefatos",
  "conversationShare.progress.uploading": "Fazendo upload dos artefatos…",
  "conversationShare.progress.uploadingFailed": "Falha no upload dos artefatos",
  "conversationShare.publicWarning":
    "Verifique conversas, entradas e saídas de ferramentas e artefatos em busca de informações sensíveis.",
  "conversationShare.publish.failedDescription":
    "Revise o motivo da falha e os detalhes do erro abaixo.",
  "conversationShare.publish.failedFooter":
    "Sua seleção foi mantida. Revise o erro e tente novamente.",
  "conversationShare.publish.failedTitle":
    "Falha ao publicar o compartilhamento",
  "conversationShare.publish.footerMeta":
    "Compartilhar {selected} turno(s) da conversa, {access}",
  "conversationShare.publish.retry": "Tentar gerar novamente",
  "conversationShare.publishFailed":
    "Não foi possível gerar o link de compartilhamento. Tente novamente.",
  "conversationShare.publishSucceeded": "Link de compartilhamento criado",
  "conversationShare.publishSucceededWithSkips":
    "Link de compartilhamento criado; {count} arquivo(s) foram ignorados",
  "conversationShare.range.adjust": "Ajustar",
  "conversationShare.range.all": "Todos os turnos concluídos · {count}",
  "conversationShare.range.confirm": "Confirmar",
  "conversationShare.range.exceeded": "{count} linhas acima do limite",
  "conversationShare.range.label": "Conteúdo compartilhado",
  "conversationShare.range.locate": "Localizar conversa",
  "conversationShare.range.selected": "{count} selecionados",
  "conversationShare.result.dismiss": "Fechar resultado do compartilhamento",
  "conversationShare.result.openInBrowser": "Ver no navegador",
  "conversationShare.result.title": "Compartilhamento criado",
  "conversationShare.shareTitle": "Título do compartilhamento",
  "conversationShare.trigger": "Compartilhar",
  "conversationShare.warning.artifactChangedSkipped":
    "Turno {turnOrdinal}: {artifactDisplayName} foi alterado antes do compartilhamento e foi ignorado.",
  "conversationShare.warning.artifactSkipped":
    "Turno {turnOrdinal}: não foi possível ler {artifactDisplayName}, então ele foi ignorado. Se ele deveria ter sido compartilhado, gere o arquivo novamente e compartilhe outra vez.",
  "conversationShare.warning.artifactTypeSkipped":
    "Turno {turnOrdinal}: {artifactDisplayName} ({artifactType}) não é suportado e foi ignorado. Tipos suportados: {allowedFormats}.",
  "conversationShare.warning.inputAttachmentSkipped":
    "Turno {turnOrdinal}: o anexo de entrada não está incluído no compartilhamento; o texto do turno continua sendo compartilhado.",
  "conversationShare.warning.inputAttachmentUnavailable":
    "Turno {turnOrdinal}: {artifactDisplayName} não existe mais ou não pode ser lido e foi ignorado.",
  "conversationShare.warning.summary":
    "Compartilhado com sucesso. {count} arquivo(s) foram ignorados e não estão no link.",
  "conversationShare.workflowPartial":
    "Alguns dados do fluxo de trabalho não estão disponíveis neste snapshot",
  "conversationShare.workflowSnapshot":
    "Snapshot no momento da execução da ferramenta; não é atualizado em tempo real",
  "conversationShare.workflowUnavailable":
    "Snapshot do fluxo de trabalho indisponível",
  "cua.confirmation.allowAlways": "Permitir sempre",
  "cua.confirmation.allowOnce": "Permitir uma vez",
  "cua.confirmation.deny": "Negar",
  "cua.confirmation.hint":
    "Permitir uma vez afeta apenas esta ação. Permitir sempre adiciona o app à lista de permitidos nas Configurações, onde você pode revogar a qualquer momento.",
  "cua.confirmation.title": "O Quin Work quer controlar seu computador",
  "cua.confirmation.unknownAction":
    "(esta ação não pode ser descrita em uma linha)",
  "cuaPermission.grantAlreadySatisfied": "Esta permissão já foi concedida.",
  "cuaPermission.live.cancel": "Agora não",
  "cuaPermission.live.confirm": "Autorizar",
  "cuaPermission.live.description":
    "Uma tarefa do Computer Use em execução precisa de permissões do macOS. Abrir o guia de autorização?",
  "cuaPermission.live.title": "O Computer Use precisa de permissões do macOS",
  "cuaPermission.modal.relaunchAppButton": "Reiniciar Quin",
  "cuaPermission.modal.relaunchAppHint":
    "Ainda não funciona após reiniciar o Helper? Reinicie o Quin para recarregar completamente o processo do Helper.",
  "cuaPermission.modal.restartButton": "Reiniciar Helper",
  "cuaPermission.modal.restartFailed":
    "Não foi possível reiniciar o Helper: {error}",
  "cuaPermission.modal.restarting": "Reiniciando o Helper…",
  "cuaPermission.modal.unavailable":
    "Ainda não foi possível verificar o status de permissão do Helper (ele ainda pode estar iniciando). Verifique novamente antes de abrir os Ajustes do Sistema.",
  "cuaPermission.osFloorDescription":
    "Atualize o macOS antes de usar. A configuração de permissões não pode ser concluída em versões mais antigas.",
  "cuaPermission.osFloorTitle":
    "O Computer Use requer o macOS {minimum} ou posterior (atualmente cerca de macOS {current})",
  "cuaPermission.perm.accessibility": "Acessibilidade",
  "cuaPermission.perm.accessibility.purpose":
    "Ler/controlar elementos da interface + simular entrada",
  "cuaPermission.perm.screenRecording": "Gravação de Tela",
  "cuaPermission.perm.screenRecording.purpose": "Capturar a tela",
  "cuaPermission.probeVerifyingHint":
    "A permissão do sistema está presente. Verificando agora o controle real e a captura de tela.",
  "cuaPermission.ready": "Permissões prontas",
  "cuaPermission.ready.sessionValidationHint":
    "O Quin verificará as ferramentas do Computer Use na sessão exata quando sua primeira sessão for iniciada.",
  "cuaPermission.status.granted": "Concedida",
  "cuaPermission.status.missing": "Não concedida",
  "cuaPermission.status.stale": "A autorização precisa ser verificada",
  "cuaPermission.status.unknown": "Desconhecido",
  "cuaPermission.status.verifying": "Concedida, verificando",
  "cuaPermission.tools.agentUpdateRequired":
    "O Agent conectado é muito antigo para uma verificação de prontidão segura. Atualize-o ou reinicie-o e verifique novamente.",
  "cuaPermission.tools.preparing":
    "As permissões do sistema e o controle local estão prontos. Aguardando esta sessão carregar as ferramentas do Computer Use.",
  "cuaPermission.tools.untrustedRuntime":
    "Foram encontradas ferramentas do Computer Use, mas elas não vieram do plugin verificado do Quin. Revise a instalação do plugin e verifique novamente.",
  "debugInfo.copied": "Copiado",
  "debugInfo.provider": "Provedor",
  "debugInfo.sessionId": "ID da sessão",
  "debugInfo.taskId": "ID da tarefa",
  "debugInfo.traceId": "ID de rastreamento",
  "desktopMenu.help.checkingForUpdates": "Verificando atualizações...",
  "desktopMenu.help.downloadingUpdateProgress":
    "Baixando atualização... {progress}",
  "desktopMenu.help.downloadingUpdateVersion":
    "Baixando atualização {version}...",
  "desktopMenu.help.restartToUpdate": "Reiniciar para atualizar ({version})",
  "desktopMenu.help.restartUpdateAction": "Reiniciar para atualizar",
  "desktopMenu.help.updateAvailableVersion": "Atualização disponível {version}",
  "developerTools.loadError":
    "Não foi possível ler os dados de depuração. Tentando novamente; os registros anteriores podem estar desatualizados.",
  "developerTools.network.attempt": "Tentativa",
  "developerTools.network.duration": "Duração",
  "developerTools.network.empty":
    "Ainda não há registros de status de rede do modelo",
  "developerTools.network.http": "HTTP",
  "developerTools.network.model": "Modelo",
  "developerTools.network.noHeaders": "Nenhum cabeçalho registrado",
  "developerTools.network.provider": "Provedor",
  "developerTools.network.requestHeaders": "Cabeçalhos da requisição ({count})",
  "developerTools.network.responseHeaders": "Cabeçalhos da resposta ({count})",
  "developerTools.network.retryDelay": "Atraso para nova tentativa",
  "developerTools.network.status.completed": "Requisição concluída",
  "developerTools.network.status.failed": "Falha na requisição",
  "developerTools.network.status.retry": "Nova tentativa agendada",
  "developerTools.network.status.stalled": "Stream travado",
  "developerTools.network.status.started": "Requisição iniciada",
  "developerTools.networkSection": "Status da rede",
  "developerTools.title": "Ferramentas de desenvolvedor",
  "developerTools.tokenSection": "Depuração de tokens",
  "diff.close": "Fechar painel de diff",
  "diff.error.description": "Tente novamente mais tarde. Erro atual: {message}",
  "diff.error.title": "Falha ao carregar os dados do diff",
  "diff.loading.description":
    "Carregando os dados reais do diff a partir do ambiente onde este espaço de trabalho está.",
  "diff.placeholder.badge": "Placeholder de UI",
  "diff.placeholder.description":
    "Esta fase se concentra primeiro na estrutura do painel Diff à direita. Os serviços reais de Git e a execução de comandos serão conectados depois.",
  "diff.placeholder.toast":
    "Por enquanto, o painel Diff ainda está no modo de placeholder de UI porque o serviço de Git ainda não foi totalmente conectado.",
  "diff.preview.truncatedLines":
    "Pré-visualização do diff truncada: {count} linhas omitidas para manter a interface responsiva.",
  "diff.title": "Diff",
  "diff.toggle": "Alternar painel de diff",
  "directoryBrowser.errorReadDir": "Falha ao ler o diretório: {error}",
  "directoryBrowser.errorSystem": "Falha ao obter informações do sistema",
  "directoryBrowser.go": "Ir",
  "directoryBrowser.hideHidden": "Ocultar diretórios ocultos",
  "directoryBrowser.noSubdirs": "Nenhum subdiretório",
  "directoryBrowser.pathPlaceholder": "Digite o caminho",
  "directoryBrowser.selectDir": "Abrir espaço de trabalho aqui",
  "directoryBrowser.showHidden": "Mostrar diretórios ocultos",
  "directoryBrowser.title": "Escolher diretório",
  "docker.container": "Contêiner",
  "docker.containerPlaceholder":
    "Insira o nome ou ID do contêiner, ex.: my-container",
  "docker.description":
    "Conecte-se a um contêiner local usando docker exec e docker cp.",
  "docker.inputMode.manual": "Inserir um contêiner manualmente",
  "docker.inputMode.select": "Selecionar um contêiner em execução",
  "docker.loading": "Detectando contêineres em execução...",
  "docker.manualContainerHint":
    "Se a lista de contêineres em execução estiver incompleta, insira manualmente o nome ou ID de um contêiner para conectar.",
  "docker.noContainers": "Nenhum contêiner em execução",
  "docker.selectContainer": "Escolha um contêiner em execução",
  "docker.unavailable": "Docker indisponível",
  "docker.validation.required": "O nome ou ID do contêiner é obrigatório",
  "extensions.activation.allow": "Ativar",
  "extensions.activation.allowedToast": "“{plugin}” ativado",
  "extensions.activation.decline": "Manter inativo",
  "extensions.activation.declinedToast":
    "O código de extensão de “{plugin}” não será executado. Para ativá-lo, desative e depois ative o plugin nas Configurações.",
  "extensions.activation.description":
    "Código de extensão recém-instalado, ainda não executado",
  "extensions.activation.dialog.body":
    "Algumas extensões já têm permissões de sessão: {holders}.\n\n“{plugin}” acabou de ser instalado pela loja de plugins. Ele contém código de extensão, que ainda não está em execução. O código de extensões é executado no mesmo processo que outras extensões, sem isolamento entre elas. Depois de ativado, o código dele também poderá usar essas permissões. Ative apenas plugins em que você confia.\n\nSe você o mantiver inativo, as skills e o MCP do plugin continuarão funcionando.",
  "extensions.activation.dialog.bodyUnknown":
    "Não foi possível verificar as permissões de sessão concedidas.\n\n“{plugin}” acabou de ser instalado pela loja de plugins. Ele contém código de extensão, que ainda não está em execução. O código de extensões é executado no mesmo processo que outras extensões, sem isolamento entre elas. Depois de ativado, o código dele poderá usar qualquer permissão concedida a qualquer extensão. Ative apenas plugins em que você confia.\n\nSe você o mantiver inativo, as skills e o MCP do plugin continuarão funcionando.",
  "extensions.activation.dialog.title":
    "Ativar o código de extensão de “{plugin}”?",
  "extensions.activation.failedToast": "Não foi possível atualizar a extensão",
  "extensions.activation.needsConfirmation": "Requer confirmação",
  "extensions.activation.review": "Revisar",
  "extensions.grants.dialog.body":
    "O código de extensões é executado no mesmo processo que outras extensões, sem isolamento entre elas. Tecnicamente, qualquer extensão ativada pode usar as permissões concedidas aqui. Ative apenas plugins em que você confia.\n\nLeitura: os títulos, o status e as conversas completas de todas as sessões, incluindo a saída das ferramentas. Escrita: criar, fazer fork, enviar mensagens, interromper, renomear, abrir, arquivar e fixar qualquer sessão neste computador. Se a sessão de destino for executada no modo de acesso total, uma mensagem do plugin faz o Agent executar ferramentas diretamente.\n\nSessões no projeto do plugin: o plugin também pode aprovar ou negar chamadas de ferramentas por você, responder às perguntas do Agent e alternar o modo de permissão.\n\nAs ações iniciadas por um plugin mostram sua origem e são registradas no log de auditoria.",
  "extensions.grants.dialog.fullAccessBody":
    "Acesso total: o plugin pode mudar as sessões do projeto dele para acesso total, de modo que o Agent leia e grave arquivos, execute comandos e use a rede sem pedir confirmação. Conceda isso apenas a plugins em que você confia.",
  "extensions.grants.dialog.notificationsBody":
    "Notificações do sistema: o plugin pode exibir notificações do sistema enquanto a janela está em segundo plano, com o nome do plugin antes do título. No máximo 1 por minuto e 20 por dia. Você pode desativá-las na página de detalhes do plugin; nada é exibido enquanto as notificações do sistema estiverem desativadas nas Configurações.",
  "extensions.grants.dialog.titleNotifications":
    "Permitir que “{plugin}” envie notificações do sistema?",
  "extensions.grants.dialog.titleRead": "Permitir que “{plugin}” leia sessões?",
  "extensions.grants.dialog.titleWrite":
    "Permitir que “{plugin}” leia e altere sessões?",
  "extensions.grants.enable.body":
    "Algumas extensões já têm permissões de sessão: {holders}.\n\nO código de extensões é executado no mesmo processo que outras extensões, sem isolamento entre elas. Depois que “{plugin}” for ativado, o código dele também poderá usar essas permissões. Ative apenas plugins em que você confia.",
  "extensions.grants.enable.bodyUnknown":
    "Não foi possível verificar as permissões de sessão concedidas.\n\nO código de extensões é executado no mesmo processo que outras extensões, sem isolamento entre elas. Depois que “{plugin}” for ativado, o código dele poderá usar qualquer permissão concedida a qualquer extensão. Ative apenas plugins em que você confia.",
  "extensions.grants.enable.confirm": "Ativar",
  "extensions.grants.enable.title": "Ativar “{plugin}”?",
  "extensions.grants.failedToast":
    "Não foi possível atualizar a permissão da extensão",
  "extensions.grants.grant": "Conceder",
  "extensions.grants.grantedToast": "Permissões concedidas a “{plugin}”",
  "extensions.grants.holder": "“{plugin}” ({tiers})",
  "extensions.grants.needsConsent": "Requer permissão",
  "extensions.grants.revokedToast":
    "As permissões de “{plugin}” foram revogadas",
  "extensions.grants.tier.notifications": "Enviar notificações do sistema",
  "extensions.grants.tier.sessions.fullAccess":
    "Ler e alterar sessões, com acesso total",
  "extensions.grants.tier.sessions.read": "Ler sessões",
  "extensions.grants.tier.sessions.write": "Ler e alterar sessões",
  "extensions.launcher.reload": "Recarregar",
  "extensions.launcher.stopped": "Extensões interrompidas",
  "extensions.launcher.stoppedDescription":
    "O reinício automático foi interrompido após falhas ou travamentos repetidos.",
  "extensions.launcher.title": "Extensões",
  "extensions.logs.autoScroll": "Rolar automaticamente até o fim",
  "extensions.logs.clear": "Limpar visualização",
  "extensions.logs.copied": "Linhas de log copiadas: {count}",
  "extensions.logs.copy": "Copiar logs",
  "extensions.logs.copyFailed": "Falha ao copiar: {error}",
  "extensions.logs.empty": "Ainda não há logs",
  "extensions.logs.launcherDescription":
    "Veja os logs em tempo real das extensões e do host de extensões.",
  "extensions.logs.level.all": "Todos os níveis",
  "extensions.logs.level.error": "Somente erros",
  "extensions.logs.level.warn": "Avisos e erros",
  "extensions.logs.levelFilter": "Filtrar por nível",
  "extensions.logs.loading": "Carregando logs…",
  "extensions.logs.noMatch": "Nenhum log corresponde aos filtros",
  "extensions.logs.source.all": "Todas as origens",
  "extensions.logs.source.host": "Host de extensões",
  "extensions.logs.sourceFilter": "Filtrar por origem",
  "extensions.logs.title": "Logs de extensões",
  "extensions.mention.denied": "A chamada à ferramenta do plugin foi negada",
  "extensions.mention.failed": "Não foi possível carregar as sugestões",
  "extensions.nav.badge.count": "{count} não lidas",
  "extensions.nav.badge.dot": "Nova atividade",
  "extensions.nav.stopped": "Interrompidas",
  "extensions.notifications.title": "{plugin}: {title}",
  "extensions.permissions.action.createSession": "Criou uma sessão",
  "extensions.permissions.action.failed": "{action} (falhou)",
  "extensions.permissions.action.forkSession": "Fez fork de uma sessão",
  "extensions.permissions.action.grant": "Concedido: {tiers}",
  "extensions.permissions.action.interruptSession": "Interrompeu uma sessão",
  "extensions.permissions.action.notificationsOff":
    "Notificações do sistema desativadas",
  "extensions.permissions.action.notificationsOn":
    "Notificações do sistema ativadas",
  "extensions.permissions.action.openSession": "Abriu uma sessão",
  "extensions.permissions.action.other": "{capability}",
  "extensions.permissions.action.renameSession": "Renomeou uma sessão",
  "extensions.permissions.action.resolveInteraction":
    "Respondeu a uma aprovação ou pergunta",
  "extensions.permissions.action.revoke": "Revogado: {tiers}",
  "extensions.permissions.action.sendToSession": "Enviou uma mensagem",
  "extensions.permissions.action.setPermissionMode":
    "Alterou o modo de permissão",
  "extensions.permissions.action.setSessionArchived":
    "Alterou o arquivamento da sessão",
  "extensions.permissions.action.setSessionPinned":
    "Alterou a fixação da sessão",
  "extensions.permissions.note":
    "Tecnicamente, qualquer extensão ativada pode usar essas permissões.",
  "extensions.permissions.notifications": "Notificações do sistema",
  "extensions.permissions.notificationsNote":
    "Quando as notificações do sistema estão desativadas nas Configurações, nada é exibido mesmo que esta opção esteja ativada.",
  "extensions.permissions.recent": "Ações recentes",
  "extensions.permissions.recentEmpty": "Ainda não há ações",
  "extensions.permissions.recentLoading": "Carregando ações…",
  "extensions.permissions.revoke": "Revogar",
  "extensions.permissions.status.granted": "Concedida",
  "extensions.permissions.status.inactive": "Concedida (plugin desativado)",
  "extensions.permissions.title": "Permissões",
  "extensions.state.failed": "Falha na ativação",
  "extensions.state.incompatible": "Versão incompatível",
  "extensions.state.invalid": "Manifesto inválido",
  "extensions.state.reasonWithPath": "{path}: {reason}",
  "extensions.view.failed":
    "Falha ao carregar a visualização da extensão: {reason}",
  "extensions.view.hostNotRunning":
    "As extensões não estão em execução. A visualização será reaberta quando elas se recuperarem.",
  "extensions.view.loading": "Carregando a visualização da extensão…",
  "extensions.view.title": "Visualização da extensão",
  "extensions.view.unavailable":
    "Esta visualização de extensão não está disponível no momento.",
  "extensions.view.unsupported":
    "Visualizações de extensão não são compatíveis aqui.",
  "externalImport.category.automations": "Tarefas agendadas",
  "externalImport.category.automationsFound":
    "{count} novas tarefas agendadas e {runs} novos registros de execução encontrados; tarefas importadas não serão executadas automaticamente.",
  "externalImport.category.capabilities": "Habilidades, conectores MCP e plugins",
  "externalImport.category.capabilitiesFound":
    "{skills} novas habilidades, {mcp} novos conectores MCP, {plugins} novos plugins e {commands} novos comandos encontrados.",
  "externalImport.category.done": "{count} itens importados desta vez.",
  "externalImport.category.empty": "Nenhum dado novo encontrado.",
  "externalImport.category.found": "{count} novos registros de tarefas encontrados.",
  "externalImport.category.memory": "Memória",
  "externalImport.category.memoryFound": "{count} memórias importáveis encontradas.",
  "externalImport.category.memorySummaryOnly":
    "{count} memórias de sessão detectadas; elas guardam um resumo por sessão, não uma conversa, então não são importadas.",
  "externalImport.category.noNew": "Nenhum dado novo encontrado.",
  "externalImport.category.projects": "Projetos",
  "externalImport.category.projectsFound":
    "{count} projetos importáveis encontrados (apenas entradas de workspace são registradas; arquivos não são copiados).",
  "externalImport.category.scanFailed": "Falha na verificação. Tente novamente.",
  "externalImport.category.scanning": "Verificando…",
  "externalImport.category.sessions": "Histórico de tarefas",
  "externalImport.category.unsupported":
    "A importação deste tipo de dado não é compatível no momento.",
  "externalImport.committing": "Importando…",
  "externalImport.description":
    "Importe o histórico de sessões de outras ferramentas de programação; sem sincronização automática, e os dados de origem nunca são modificados.",
  "externalImport.detectedApps": "Apps detectados",
  "externalImport.empty": "Nenhum dado de app importável detectado.",
  "externalImport.import": "Importar dados",
  "externalImport.notDetected": "Não detectado",
  "externalImport.reason.notSupported":
    "Este tipo de dado ainda não é compatível com esta origem.",
  "externalImport.reason.workspacePathUnavailable":
    "Esta origem não tem diretórios de trabalho registrados, então projetos não podem ser importados.",
  "externalImport.redetect": "Detectar de novo",
  "externalImport.report.errors":
    "Alguns itens falharam ao importar; veja os logs.",
  "externalImport.report.failed": "A importação falhou. Tente novamente.",
  "externalImport.report.importedItems": "{count} itens importados.",
  "externalImport.report.projectsCreated":
    "{created} projetos criados e {reused} reutilizados.",
  "externalImport.report.sessions": "{count} sessões importadas.",
  "externalImport.report.sessionsFailed":
    "{count} sessões falharam ao importar (veja os logs).",
  "externalImport.report.sessionsSkipped":
    "{count} sessões ignoradas (sem projeto correspondente, sumiram do app de origem ou rejeitadas ao salvar; veja os logs).",
  "externalImport.report.skippedItems": "{count} itens ignorados.",
  "externalImport.selected": "{count} selecionadas",
  "externalImport.sessions.allMatched":
    "{total} importáveis, todas voltando aos seus projetos originais.",
  "externalImport.sessions.empty":
    "Nenhum histórico de sessões importável (sessões vazias ou apenas com instruções do sistema).",
  "externalImport.sessions.noTarget":
    "Não há projeto local disponível, então sessões sem correspondência não podem ser importadas.",
  "externalImport.sessions.scanFailed":
    "Falha ao escanear o histórico de sessões. Tente novamente.",
  "externalImport.sessions.scanning": "Escaneando o histórico de sessões…",
  "externalImport.sessions.summary":
    "{total} importáveis: {matched} voltam aos seus projetos originais, {unmatched} precisam de um projeto de destino.",
  "externalImport.sessions.targetLabel":
    "Importar as sessões sem correspondência em",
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
  "externalImport.title": "Importar de apps",
  "feedback.actor.dev": "Desenvolvedor",
  "feedback.actor.productManager": "Gerente de produto",
  "feedback.actor.user": "Usuário",
  "feedback.background.collapse": "Recolher status do envio de feedback",
  "feedback.background.defaultDetail":
    "O envio do feedback continua e será interrompido se você sair do aplicativo",
  "feedback.background.dismiss": "Ocultar status do envio de feedback",
  "feedback.background.expand": "Expandir status do envio de feedback",
  "feedback.background.open": "Abrir detalhes do envio de feedback",
  "feedback.background.openDetail": "Abrir detalhes",
  "feedback.background.pauseLogs": "Pausar logs",
  "feedback.background.title": "Enviando feedback",
  "feedback.center.backToSubmit": "Voltar para enviar feedback",
  "feedback.center.description":
    "Descreva o problema e acompanhe o andamento após o envio.",
  "feedback.center.submitTab": "Enviar",
  "feedback.center.submitTitle": "Enviar feedback",
  "feedback.center.ticketsTab": "Meus feedbacks",
  "feedback.center.ticketsTitle": "Meus feedbacks",
  "feedback.center.title": "Feedback",
  "feedback.detail.issueCopied": "ID do problema copiado",
  "feedback.detail.issueCopy": "Copiar ID do problema",
  "feedback.detail.issueCopyFailed": "Falha ao copiar o ID do problema",
  "feedback.detail.noActivity": "Nenhuma atividade ainda",
  "feedback.detail.viewFullProcess": "Ver processo completo",
  "feedback.detail.yourDescription": "Sua descrição",
  "feedback.duration.days": "{count} dia(s)",
  "feedback.duration.hours": "{count} h",
  "feedback.duration.instant": "Instantâneo",
  "feedback.duration.lessThanMinute": "Menos de 1 min",
  "feedback.duration.minutes": "{count} min",
  "feedback.featureRequest.contactLabel": "Contato",
  "feedback.featureRequest.descriptionLabel": "Descrição da solicitação",
  "feedback.featureRequest.descriptionPlaceholder":
    "Exemplo: quero salvar prompts frequentes enquanto uma tarefa está em execução e depois inseri-los com um clique.",
  "feedback.featureRequest.missingRequired":
    "Preencha a descrição da solicitação e a solução esperada",
  "feedback.featureRequest.reset": "Redefinir",
  "feedback.featureRequest.solutionLabel": "Solução esperada",
  "feedback.featureRequest.solutionPlaceholder":
    "Exemplo: adicionar um menu de prompts rápidos ao lado da caixa de mensagem, com ações de criar, editar e inserir.",
  "feedback.featureRequest.source":
    "Menu de ajuda do cabeçalho do espaço de trabalho / Solicitar um recurso",
  "feedback.featureRequest.submit": "Enviar solicitação",
  "feedback.featureRequest.submittedToast":
    "Solicitação enviada. Vamos analisá-la com atenção.",
  "feedback.featureRequest.title": "Solicitar um recurso",
  "feedback.module.agentTaskFailed": "Falha na tarefa do agente",
  "feedback.module.crashInternalError": "Falha / erro interno",
  "feedback.module.docsUsage": "Documentação / dúvida de uso",
  "feedback.module.modelCallError": "Erro na chamada do modelo",
  "feedback.module.modelConfigApiKey": "Configuração de modelo / chave de API",
  "feedback.module.modelSlowQuota": "Resposta lenta do modelo / cota",
  "feedback.module.other": "Outro",
  "feedback.module.permissionConfigSave":
    "Permissões / salvamento de configurações",
  "feedback.module.pluginMcp": "Plugin / MCP",
  "feedback.module.sshConnectionFailed": "Falha na conexão SSH",
  "feedback.module.uiLayoutInteraction": "Layout / interação da interface",
  "feedback.module.wslConnectionFailed": "Falha na conexão WSL",
  "feedback.process.backToDetail": "Voltar aos detalhes",
  "feedback.process.currentLatest": "Mais recente:",
  "feedback.process.title": "Processo",
  "feedback.progress.assignee.dev": "Desenvolvedor",
  "feedback.progress.assignee.unassigned": "Não atribuído",
  "feedback.progress.currentHandler": "Responsável atual:",
  "feedback.progress.stage.closed": "Fechado",
  "feedback.progress.stage.done": "Concluído",
  "feedback.progress.stage.inProgress": "Em andamento",
  "feedback.progress.stage.reviewing": "Em análise",
  "feedback.progress.stage.submitted": "Enviado",
  "feedback.progress.title": "Andamento",
  "feedback.severity.P1-高.label": "Não consigo usar",
  "feedback.severity.P2-中.label": "Afeta o uso",
  "feedback.severity.P3-低.label": "Problema menor/sugestão",
  "feedback.status.accepted": "Aceito",
  "feedback.status.closedByReply": "Fechado após resposta",
  "feedback.status.completed": "Concluído",
  "feedback.status.inDevelopment": "Em desenvolvimento",
  "feedback.status.needInfo": "Mais informações necessárias",
  "feedback.status.pendingReview": "Enviado",
  "feedback.status.rejected": "Recusado",
  "feedback.status.released": "Lançado",
  "feedback.status.resolved": "Resolvido",
  "feedback.statusHint.accepted":
    "Seu feedback foi aceito. Vamos programar uma correção ou melhoria.",
  "feedback.statusHint.archived":
    "A equipe de produto respondeu e fechou este feedback. Envie um novo se o problema persistir.",
  "feedback.statusHint.closedByReply":
    "A equipe de produto respondeu e fechou este feedback. Envie um novo se o problema persistir.",
  "feedback.statusHint.inDevelopment":
    "Estamos trabalhando nisso. As atualizações aparecerão abaixo.",
  "feedback.statusHint.needInfo":
    "Precisamos de um pouco mais de informação. Veja a resposta da equipe abaixo.",
  "feedback.statusHint.pendingReview":
    "Recebemos seu feedback e vamos tratá-lo em breve.",
  "feedback.statusHint.rejected":
    "Este feedback não está planejado no momento. Você pode ver a explicação abaixo.",
  "feedback.statusHint.released":
    "A correção ou melhoria relacionada já está disponível. Obrigado pelo feedback.",
  "feedback.statusHint.resolved":
    "O problema foi corrigido e está aguardando lançamento.",
  "feedback.submission.canceledDetail": "Envio do feedback cancelado",
  "feedback.submission.canceledLabel": "Envio do feedback cancelado",
  "feedback.submission.cancelingCreateDetail":
    "Solicitação de cancelamento recebida. Interrompendo a criação do ticket.",
  "feedback.submission.cancelingCreateLabel": "Cancelando envio",
  "feedback.submission.connectingDetail":
    "As capturas de tela e os logs continuarão sendo enviados após a criação do ticket",
  "feedback.submission.connectingLabel": "Conectando ao serviço de feedback",
  "feedback.submission.exportingLogDetail":
    "Isso pode levar alguns segundos, dependendo do tamanho dos logs locais",
  "feedback.submission.exportingLogLabel": "Exportando logs completos",
  "feedback.submission.failedLabel": "Falha ao enviar o feedback",
  "feedback.submission.logUploadPausedDetail":
    "Os logs são necessários para a investigação. Continue o envio.",
  "feedback.submission.logUploadPausedLabel": "Envio de logs pausado",
  "feedback.submission.logUploadSuccessLabel": "Envio de logs concluído",
  "feedback.submission.networkErrorDetail":
    "Não foi possível conectar ao serviço de feedback. Verifique sua rede, VPN ou configurações de proxy e tente novamente.",
  "feedback.submission.pausingLogDetail":
    "Solicitação de cancelamento recebida. Aguarde.",
  "feedback.submission.pausingLogLabel": "Pausando envio de logs",
  "feedback.submission.postCreateNetworkErrorDetail":
    "O feedback foi criado, mas houve falha no envio dos materiais adicionais. Abra o feedback existente para adicionar os arquivos que faltam; não o envie novamente.",
  "feedback.submission.preparingUploadDetail": "Preparando envio",
  "feedback.submission.submittedDetail": "Vamos analisá-lo em breve.",
  "feedback.submission.submittedLabel": "Feedback enviado",
  "feedback.submission.submittedToast":
    "Feedback enviado. Vamos analisá-lo em breve.",
  "feedback.submission.uploadingLogLabel": "Enviando logs completos",
  "feedback.submission.uploadingScreenshotLabel": "Enviando captura de tela",
  "feedback.submit.addScreenshot": "Adicionar captura de tela",
  "feedback.submit.bug.descriptionLabel": "Detalhes",
  "feedback.submit.bug.descriptionPlaceholder":
    "Descreva o que aconteceu: onde você clicou, o que ocorreu, o que você esperava e se houve algum erro. Mantemos sua descrição original e a analisamos após o envio.",
  "feedback.submit.bug.helper.1": "Local",
  "feedback.submit.bug.helper.2": "Passos para reproduzir",
  "feedback.submit.bug.helper.3": "Resultado esperado",
  "feedback.submit.bug.helper.4": "Resultado real / erro",
  "feedback.submit.bug.missingDescription": "Descreva o problema",
  "feedback.submit.bug.missingTitle": "Insira um título",
  "feedback.submit.bug.screenshotHint":
    "Cole uma captura de tela ou adicione uma captura de tela local como anexo.",
  "feedback.submit.bug.sectionTitle": "O que aconteceu?",
  "feedback.submit.bug.supplementalDescription": "",
  "feedback.submit.bug.titleLabel": "Título",
  "feedback.submit.bug.titlePlaceholder": "Exemplo: falha na conexão SSH",
  "feedback.submit.contact.hint":
    "Opcional, para acompanhamento. Você também pode informar outra conta de rede social.",
  "feedback.submit.contact.label": "Contato",
  "feedback.submit.contact.placeholder":
    "exemplo@dominio.com / conta de rede social",
  "feedback.submit.continueUpload": "Continuar envio",
  "feedback.submit.feature.descriptionLabel": "Sugestão",
  "feedback.submit.feature.descriptionPlaceholder":
    "Descreva o que você quer que seja adicionado ou melhorado: o cenário, o que é inconveniente hoje, o comportamento ideal e o que isso economizaria para você.",
  "feedback.submit.feature.helper.1": "Cenário",
  "feedback.submit.feature.helper.2": "Dificuldade atual",
  "feedback.submit.feature.helper.3": "Recurso / interação esperada",
  "feedback.submit.feature.helper.4": "Valor",
  "feedback.submit.feature.missingDescription": "Descreva a sugestão",
  "feedback.submit.feature.missingTitle": "Insira um título para a sugestão",
  "feedback.submit.feature.screenshotHint":
    "Você pode anexar uma captura de tela de referência, um esboço ou a tela atual que está difícil de usar.",
  "feedback.submit.feature.sectionTitle": "O que você sugere?",
  "feedback.submit.feature.supplementalDescription":
    "Escolha um módulo para que possamos avaliar a prioridade e o impacto.",
  "feedback.submit.feature.titleLabel": "Título da sugestão",
  "feedback.submit.feature.titlePlaceholder":
    "Exemplo: permitir exportar relatório de tarefas com um clique",
  "feedback.submit.missingDescription": "Descreva o problema primeiro",
  "feedback.submit.model.label": "Modelo atual",
  "feedback.submit.model.unavailable": "Modelo não detectado",
  "feedback.submit.module.label": "Módulo",
  "feedback.submit.notReported": "Não reportado",
  "feedback.submit.performance.descriptionLabel": "Onde está lento",
  "feedback.submit.performance.descriptionPlaceholder":
    "Descreva qual operação está lenta, o quanto ela está lenta, se acontece sempre e o volume aproximado de dados ou o tamanho da tarefa.",
  "feedback.submit.performance.helper.1": "Operação",
  "feedback.submit.performance.helper.2": "Atraso percebido",
  "feedback.submit.performance.helper.3": "Reprodução consistente",
  "feedback.submit.performance.helper.4": "Escala da tarefa / volume de dados",
  "feedback.submit.performance.missingDescription": "Descreva o que está lento",
  "feedback.submit.performance.missingTitle":
    "Insira um título para o problema de desempenho",
  "feedback.submit.performance.screenshotHint":
    "Você pode anexar capturas de tela de carregamento, travamento ou uso de recursos.",
  "feedback.submit.performance.sectionTitle": "O que está lento?",
  "feedback.submit.performance.supplementalDescription":
    "Relatos de desempenho incluem logs por padrão. O módulo e o modelo ajudam a localizar o trecho lento.",
  "feedback.submit.performance.titleLabel": "Título do problema de desempenho",
  "feedback.submit.performance.titlePlaceholder":
    "Exemplo: a lista de tarefas demora para abrir",
  "feedback.submit.processing": "Processando",
  "feedback.submit.removeScreenshot": "Remover",
  "feedback.submit.screenshotLimit":
    "Você pode adicionar até {count} capturas de tela",
  "feedback.submit.severity.label": "Impacto",
  "feedback.submit.simple.contactTitle": "Contato",
  "feedback.submit.simple.descriptionLabel": "Descrição",
  "feedback.submit.simple.descriptionPlaceholder":
    "Descreva o problema, onde ocorreu, o que você esperava ou o que gostaria de melhorar.",
  "feedback.submit.simple.descriptionTitle": "Descrição do problema",
  "feedback.submit.simple.footerHint":
    "Acompanhe o andamento depois em Meus feedbacks.",
  "feedback.submit.simple.logsHint":
    "Ativado por padrão; você pode desativá-lo. Envia os logs de diagnóstico de hoje, uma projeção segura da configuração da CLI e os rastros de chamadas ao modelo de hoje; bancos de dados não são incluídos. A anonimização automática pode não remover todas as informações de negócio. Escolha com cuidado.",
  "feedback.submit.simple.logsLabel": "Enviar logs de diagnóstico",
  "feedback.submit.simple.logsTitle": "Logs",
  "feedback.submit.simple.screenshotHint":
    "Cole, arraste imagens para cá ou escolha arquivos.",
  "feedback.submit.simple.screenshotPrivacyHint":
    "Verifique se as imagens contêm informações privadas antes de enviar.",
  "feedback.submit.simple.screenshotTitle": "Capturas de tela",
  "feedback.submit.submit": "Enviar feedback",
  "feedback.submit.submitting": "Enviando",
  "feedback.submit.supplemental.title": "Informações adicionais",
  "feedback.submit.template.bug.actual": "Resultado real / erro:",
  "feedback.submit.template.bug.expected": "Resultado esperado:",
  "feedback.submit.template.bug.problem": "Problema:",
  "feedback.submit.template.bug.steps": "Passos:",
  "feedback.submit.template.feature.currentPain": "Dificuldade atual:",
  "feedback.submit.template.feature.expected": "Recurso / interação esperada:",
  "feedback.submit.template.feature.scenario": "Cenário:",
  "feedback.submit.template.occurredAt": "Horário: {timestamp}",
  "feedback.submit.template.occurredAtPrefix": "Horário:",
  "feedback.submit.template.performance.action": "Operação:",
  "feedback.submit.template.performance.delay": "Atraso percebido:",
  "feedback.submit.template.performance.reproducible":
    "Reprodução consistente:",
  "feedback.submit.template.proposedAt": "Proposto em: {timestamp}",
  "feedback.submit.template.proposedAtPrefix": "Proposto em:",
  "feedback.submit.template.section.copyErrorHeading":
    "Informações de erro do Quin",
  "feedback.submit.template.section.errorDetail": "Detalhes do erro",
  "feedback.submit.template.section.errorHeading":
    "Encontrei um erro durante o uso. Por favor, ajudem a investigar.",
  "feedback.submit.template.section.errorSummary": "Resumo do erro",
  "feedback.submit.template.section.errorSummaryLine":
    "Resumo do erro: {message}",
  "feedback.submit.template.section.errorTraceId": "TraceID: {traceId}",
  "feedback.submit.template.section.expectedResult": "Resultado esperado",
  "feedback.submit.template.section.featureSource": "Origem",
  "feedback.submit.template.section.notProvided": "Não informado",
  "feedback.submit.template.section.problem": "Problema",
  "feedback.submit.template.section.remoteConnectFailed":
    "Falha na conexão remota",
  "feedback.submit.template.section.remoteEnvironment":
    "Ambiente ao qual eu estava me conectando",
  "feedback.submit.template.section.remoteHeading":
    "Ocorreu um erro durante a conexão remota. Por favor, ajudem a investigar.",
  "feedback.submit.template.section.remoteLog": "Logs de conexão (últimos 30)",
  "feedback.submit.template.section.remoteLogEmpty":
    "Nenhum log de conexão capturado",
  "feedback.submit.template.section.supplement": "Descreva:",
  "feedback.submit.template.section.taskFeedbackTitle":
    "Feedback sobre a tarefa: {title}",
  "feedback.submit.template.section.taskHeading":
    "Encontrei um problema nesta tarefa. Por favor, ajudem a investigar.",
  "feedback.submit.template.section.taskId": "ID da tarefa: {id}",
  "feedback.submit.template.section.taskInfo": "Informações da tarefa",
  "feedback.submit.template.section.taskLogPath": "Log da tarefa: {path}",
  "feedback.submit.template.section.taskSessionPath":
    "Sessão da tarefa: {path}",
  "feedback.submit.template.section.taskTitle": "Título da tarefa: {title}",
  "feedback.submit.template.section.taskWorkspace":
    "Espaço de trabalho: {path}",
  "feedback.submit.template.section.whatDoing": "O que eu estava fazendo",
  "feedback.submit.template.usage.blockedStep": "Etapa bloqueada:",
  "feedback.submit.template.usage.help": "Ajuda necessária:",
  "feedback.submit.template.usage.task": "Tarefa atual:",
  "feedback.submit.template.usage.tried": "O que você já tentou:",
  "feedback.submit.type.hint":
    "Ao alterar, o guia de descrição abaixo é atualizado",
  "feedback.submit.type.label": "Tipo de feedback",
  "feedback.submit.usage.descriptionLabel": "Etapa bloqueada",
  "feedback.submit.usage.descriptionPlaceholder":
    "Descreva o que você está tentando fazer, onde travou, qual mensagem apareceu e como você gostaria que explicássemos ou orientássemos.",
  "feedback.submit.usage.helper.1": "Tarefa atual",
  "feedback.submit.usage.helper.2": "Etapa bloqueada",
  "feedback.submit.usage.helper.3": "O que você já tentou",
  "feedback.submit.usage.helper.4": "Ajuda necessária",
  "feedback.submit.usage.missingDescription": "Descreva onde você travou",
  "feedback.submit.usage.missingTitle": "Insira um título para a dúvida",
  "feedback.submit.usage.screenshotHint":
    "Você pode colar uma captura de tela da tela em que travou.",
  "feedback.submit.usage.sectionTitle": "Onde você travou?",
  "feedback.submit.usage.supplementalDescription":
    "O módulo e o modelo nos ajudam a identificar problemas de documentação, orientação ou configuração padrão.",
  "feedback.submit.usage.titleLabel": "Título da dúvida",
  "feedback.submit.usage.titlePlaceholder":
    "Exemplo: não sei como configurar uma conexão remota",
  "feedback.supplement.addAttachment": "Adicionar anexo",
  "feedback.supplement.attachment": "Anexo",
  "feedback.supplement.attachmentHint":
    "Aceita capturas de tela coladas ou arquivos locais. Cada anexo deve ter menos de 100 MB.",
  "feedback.supplement.attachmentLimit":
    "Você pode adicionar até {count} anexos",
  "feedback.supplement.attachmentTooLarge":
    "{name} tem mais de 100 MB e ainda não pode ser enviado.",
  "feedback.supplement.continueDescription":
    "Você pode adicionar passos para reproduzir, observações sobre capturas de tela, trechos de log ou novas pistas enquanto visualiza o processo.",
  "feedback.supplement.continueTitle": "Adicionar mais informações",
  "feedback.supplement.description":
    "Adicione aqui passos para reproduzir, observações sobre capturas de tela, trechos de log ou outras pistas.",
  "feedback.supplement.placeholder":
    "Adicione mais detalhes, cole uma captura de tela ou adicione um arquivo local...",
  "feedback.supplement.removeAttachment": "Remover {name}",
  "feedback.supplement.send": "Enviar atualização",
  "feedback.supplement.sending": "Enviando",
  "feedback.supplement.title": "Informações adicionais",
  "feedback.supplement.uploadedAttachments": "Anexos: {names}",
  "feedback.tickets.backToList": "Voltar à lista",
  "feedback.tickets.column.description": "Descrição do problema",
  "feedback.tickets.column.id": "ID",
  "feedback.tickets.column.status": "Status",
  "feedback.tickets.empty.action": "Enviar feedback",
  "feedback.tickets.empty.description":
    "Envie uma mensagem sempre que encontrar um problema. Vamos sincronizar o andamento aqui.",
  "feedback.tickets.empty.title": "Nenhum feedback ainda",
  "feedback.tickets.group.earlier": "Anteriores",
  "feedback.tickets.group.last24h": "Últimas 24 horas",
  "feedback.tickets.group.last7d": "Últimos 7 dias",
  "feedback.tickets.issuePrefix": "Problema nº",
  "feedback.tickets.newFeedback": "Novo feedback",
  "feedback.tickets.placeholder.description":
    "As respostas da nossa equipe aparecerão aqui. Você também pode adicionar passos para reproduzir, capturas de tela ou logs nos detalhes.",
  "feedback.tickets.placeholder.title":
    "Selecione um feedback para ver os detalhes",
  "feedback.time.daysAgo": "há {count} dia(s)",
  "feedback.time.hoursAgo": "há {count} h",
  "feedback.time.justNow": "agora mesmo",
  "feedback.time.minutesAgo": "há {count} min",
  "feedback.time.submittedAt": "Enviado {time}",
  "feedback.timeline.assignedToDev": "Atribuído ao desenvolvimento",
  "feedback.timeline.duration": "Levou {time}",
  "feedback.timeline.empty":
    "Nenhuma atividade ainda. Vamos avisar você aqui quando houver andamento.",
  "feedback.timeline.event.agentSubmitted": "{name} enviou feedback pelo Agent",
  "feedback.timeline.event.conclusion": "Conclusão adicionada",
  "feedback.timeline.event.fullLogUploaded":
    "Logs completos enviados; feedback enviado",
  "feedback.timeline.event.markedStatus": "Marcado como {status}: {message}",
  "feedback.timeline.event.progressUpdated": "Andamento atualizado",
  "feedback.timeline.event.progressUpdatedWithMessage":
    "Andamento atualizado: {message}",
  "feedback.timeline.event.progressUpdatedWithStatus":
    "Andamento atualizado (status para {status}): {message}",
  "feedback.timeline.event.statusChanged": "Status alterado para {status}",
  "feedback.timeline.event.submitted": "Feedback enviado",
  "feedback.timeline.latestUpdate": "Atualizado {time}",
  "feedback.timeline.officialReply": "Resposta da equipe",
  "feedback.timeline.stepCount": "{count} etapa(s)",
  "feedback.timeline.syncWhenUpdated":
    "As atualizações serão sincronizadas aqui",
  "feedback.timeline.yourSupplement": "Você adicionou informações",
  "feedback.title.fallback": "Feedback do usuário",
  "feedback.type.bug.description": "Erros, falhas ou comportamento inesperado",
  "feedback.type.bug.label": "Bug",
  "feedback.type.feature.description":
    "Novos recursos ou melhorias de experiência",
  "feedback.type.feature.label": "Sugestão",
  "feedback.type.performance.description":
    "Travamentos, resposta lenta ou problemas de recursos",
  "feedback.type.performance.label": "Desempenho lento",
  "feedback.type.usage.description": "Passos ou configuração pouco claros",
  "feedback.type.usage.label": "Ajuda de uso",
  "fileActions.copyAbsolutePath": "Copiar caminho absoluto",
  "fileActions.copyRelativePath": "Copiar caminho relativo",
  "fileActions.defaultApp": "Padrão",
  "fileActions.downloadStarted": "Download iniciado",
  "fileActions.moreOpenWith": "Mais apps",
  "fileActions.openInApplication": "Abrir no {application}",
  "fileActions.saveAs": "Salvar como…",
  "fileActions.saveAsFailed":
    "Não foi possível salvar este arquivo. Verifique a conexão com a origem e tente novamente.",
  "fileActions.saveAsTooLarge":
    "Arquivos maiores que 50 MiB não podem ser salvos aqui.",
  "fileActions.saveAsUnavailable": "Não é possível salvar arquivos aqui",
  "fileActions.saved": "Salvo",
  "fileActions.scrollMoreApps": "Role para ver mais apps",
  "fileManager.empty": "Selecione um arquivo na navegação",
  "fileManager.title": "Arquivos",
  "fileTree.error": "Falha ao carregar",
  "fileTree.loading": "Carregando...",
  "forceUpdate.action.check": "Verificar e baixar atualização",
  "forceUpdate.action.reload": "Recarregar página",
  "forceUpdate.action.restart": "Reiniciar para instalar a atualização",
  "forceUpdate.currentVersion": "Versão atual",
  "forceUpdate.description":
    "Sua versão atual v{currentVersion} é anterior à versão mínima compatível v{minimalVersion}. Atualize antes de continuar usando este cliente.",
  "forceUpdate.minimalVersion": "Versão mínima",
  "forceUpdate.title": "Atualize o Quin para continuar",
  "forms.labels.color": "Cor",
  "forms.labels.description": "Descrição",
  "forms.labels.name": "Nome",
  "forms.labels.systemPrompt": "Prompt de sistema",
  "forms.placeholders.agentDescription": "Insira a descrição do subagente",
  "forms.placeholders.agentName": "Insira o nome do subagente",
  "forms.placeholders.agentSystemPrompt": "Insira o prompt de sistema",
  "forms.validation.agentDescriptionHint":
    "Descreva brevemente a finalidade do subagente",
  "forms.validation.agentNameHint":
    "Apenas letras latinas sem acento, números e hifens (-), de 3 a 50 caracteres",
  "forms.validation.agentSystemPromptHint":
    "Defina o comportamento e as capacidades do subagente",
  "forms.validation.descriptionRequired": "A descrição é obrigatória",
  "forms.validation.fileExists": "O arquivo {fileName} já existe",
  "forms.validation.nameMaxLength": "O nome não pode exceder {max} caracteres",
  "forms.validation.nameMinLength":
    "O nome deve ter pelo menos {min} caracteres",
  "forms.validation.namePattern":
    "O nome só pode conter letras, números e hifens",
  "forms.validation.nameRequired": "O nome é obrigatório",
  "forms.validation.systemPromptRequired": "O prompt do sistema é obrigatório",
  "genUi.cancel": "Cancelar",
  "genUi.collapse": "Recolher",
  "genUi.confirm": "A visualização interativa quer enviar uma mensagem",
  "genUi.copyImage": "Copiar imagem",
  "genUi.desktopOnly": "Abra esta visualização interativa no app para desktop",
  "genUi.expand": "Expandir",
  "genUi.expanded": "Exibindo na visualização expandida",
  "genUi.failed": "Não foi possível carregar a visualização interativa",
  "genUi.from": "Da visualização interativa {name}",
  "genUi.incomplete":
    "Esta resposta não foi concluída. A visualização interativa não foi carregada.",
  "genUi.invalid": "Referência de visualização interativa inválida",
  "genUi.loading": "Carregando…",
  "genUi.offline":
    "O espaço de trabalho está offline. Reconecte e tente novamente",
  "genUi.original": "Visualizar original",
  "genUi.reset": "Redefinir",
  "genUi.retry": "Tentar novamente",
  "genUi.send": "Enviar",
  "genUi.submit": "Enviar alterações de design",
  "genUi.title": "Visualização interativa",
  "genUi.tweak": "Ajustar design",
  "genUi.waiting":
    "A visualização interativa aparecerá quando a geração for concluída",
  "workspace.context.commitPush": "Commit e push",
  "git.help.open": "Mostrar detalhes",
  "git.branchComparison.truncated":
    "Arquivos alterados demais. Apenas {shown} arquivos são exibidos.",
  "git.branchComparison.truncatedHelp.title":
    "Por que apenas alguns arquivos são exibidos",
  "git.branchComparison.truncatedHelp.body":
    "A rama atual e o upstream diferem em arquivos demais. Para manter o painel ágil, a saída do Git não é lida após {limit}, então os demais arquivos não são exibidos.",
  "git.branchComparison.truncatedHelp.hint":
    "Se a rama upstream estiver errada, altere a rama de rastreamento e atualize. Você também pode executar git diff --stat no terminal para ver todas as alterações.",
  "git.branchComparison.help.shownLabel": "Exibidos",
  "git.branchComparison.help.shownOfTotal": "{shown} / {total} arquivos",
  "git.branchComparison.help.shownOnly": "{shown} arquivos",
  "git.branchComparison.help.compareLabel": "Comparado com",
  "git.branchComparison.noCommonHistory.title":
    "Não é possível comparar com a rama upstream",
  "git.branchComparison.noCommonHistory.description":
    "A rama atual não tem histórico de commits em comum com {upstream}.",
  "git.branchComparison.noCommonHistory.helpTitle":
    "Por que a comparação não é possível",
  "git.branchComparison.noCommonHistory.reasonWrongUpstream":
    "A rama rastreia um upstream errado",
  "git.branchComparison.noCommonHistory.reasonForcePush":
    "Foi feito force-push no upstream com outro histórico",
  "git.branchComparison.noCommonHistory.reasonShallow":
    "Um clone raso (--depth) não tem o commit em comum",
  "git.branchComparison.noCommonHistory.helpHint":
    "Altere a rama de rastreamento e atualize. Alterações não preparadas e preparadas não são afetadas.",
  "git.action.commit": "Commit",
  "git.action.discard": "Descartar",
  "git.action.hideTree": "Ocultar árvore de arquivos",
  "git.action.refresh": "Atualizar",
  "git.action.showTree": "Mostrar árvore de arquivos",
  "git.action.stage": "Preparar",
  "git.action.unstage": "Remover da preparação",
  "git.actionMenu.commitDialog.action.commit": "Commit",
  "git.actionMenu.commitDialog.action.commitAndPush": "Commit e push",
  "git.actionMenu.commitDialog.changesLabel": "Alterações",
  "git.actionMenu.commitDialog.changesValue": "{count} arquivos",
  "git.actionMenu.commitDialog.confirm": "Commit",
  "git.actionMenu.commitDialog.currentBranchLabel": "Branch atual",
  "git.actionMenu.commitDialog.description":
    "Salve as alterações atuais não confirmadas do espaço de trabalho como um commit.",
  "git.actionMenu.commitDialog.error.generateFailed":
    "Falha ao gerar a mensagem de commit. Tente novamente ou digite uma manualmente.",
  "git.actionMenu.commitDialog.error.messageRequired":
    "Digite ou gere uma mensagem de commit antes de fazer o commit.",
  "git.actionMenu.commitDialog.error.noChanges":
    "Não há alterações disponíveis para commit.",
  "git.actionMenu.commitDialog.error.pushAfterCommitFailed":
    "Commit feito, mas o push falhou: {error}",
  "git.actionMenu.commitDialog.error.requestFailed": "Falha no commit: {error}",
  "git.actionMenu.commitDialog.generate": "Gerar mensagem",
  "git.actionMenu.commitDialog.identityMissing":
    "Ainda não há uma identidade de commit do Git disponível. Configure user.name e user.email primeiro.",
  "git.actionMenu.commitDialog.includeUnstaged":
    "Incluir alterações não preparadas",
  "git.actionMenu.commitDialog.messageHelper":
    "Gerar preenche a mensagem antes de você fazer o commit.",
  "git.actionMenu.commitDialog.messageLabel": "Mensagem de commit",
  "git.actionMenu.commitDialog.messagePlaceholder":
    "Mensagem de commit (deixe em branco para gerar)",
  "git.actionMenu.commitDialog.regenerate": "Gerar novamente",
  "git.actionMenu.commitDialog.title": "Fazer commit das alterações",
  "git.actionMenu.commitDialog.toast.commitAndPushSuccess":
    "Commit e push das alterações atuais feitos",
  "git.actionMenu.commitDialog.toast.success":
    "Commit das alterações atuais feito",
  "git.actionMenu.push": "Push",
  "git.actionMenu.pushDialog.aheadBehindLabel": "Status de sincronização",
  "git.actionMenu.pushDialog.aheadBehindValue":
    "À frente {ahead} / Atrás {behind}",
  "git.actionMenu.pushDialog.confirm": "Push",
  "git.actionMenu.pushDialog.currentBranchLabel": "Branch",
  "git.actionMenu.pushDialog.description.tracked":
    "Envie os commits mais recentes da branch atual para a branch remota.",
  "git.actionMenu.pushDialog.description.untracked":
    "O primeiro push publicará a branch atual no remoto e definirá seu upstream.",
  "git.actionMenu.pushDialog.error.copy": "Copiar erro",
  "git.actionMenu.pushDialog.error.copy.copied": "Copiado",
  "git.actionMenu.pushDialog.error.copyFailed":
    "Falha ao copiar os detalhes do erro: {error}",
  "git.actionMenu.pushDialog.error.detailsLabel": "Detalhes do erro",
  "git.actionMenu.pushDialog.error.requestFailed": "Falha no push: {error}",
  "git.actionMenu.pushDialog.error.summary":
    "Falha no push. Verifique os detalhes do erro abaixo.",
  "git.actionMenu.pushDialog.pushLabel": "Próxima etapa",
  "git.actionMenu.pushDialog.pushValue": "Push",
  "git.actionMenu.pushDialog.title": "Fazer push das alterações",
  "git.actionMenu.pushDialog.toast.success": "Push feito para {target}",
  "git.actionMenu.pushDialog.upToDate":
    "Não há commits para enviar na branch atual.",
  "git.actionMenu.pushDialog.upstreamLabel": "Branch remota",
  "git.actionMenu.pushDialog.upstreamPending":
    "O primeiro push criará automaticamente a branch upstream para a branch atual.",
  "git.actionMenu.trigger": "Commit ou push",
  "git.actionMenu.trigger.ariaLabel": "Commit ou push",
  "git.branchSwitcher.blockedDialog.description.tracked":
    "Suas alterações nos seguintes arquivos seriam sobrescritas pelo checkout:",
  "git.branchSwitcher.blockedDialog.description.untracked":
    "Os seguintes arquivos não rastreados seriam sobrescritos pelo checkout:",
  "git.branchSwitcher.blockedDialog.filesLabel": "Arquivos afetados",
  "git.branchSwitcher.blockedDialog.helper":
    "Faça commit das alterações atuais primeiro e depois continue a troca de branch.",
  "git.branchSwitcher.blockedDialog.submitAction":
    "Fazer commit e trocar de branch...",
  "git.branchSwitcher.blockedDialog.title":
    "Faça commit das alterações para trocar de branch",
  "git.branchSwitcher.commitDialog.changesLabel": "Alterações",
  "git.branchSwitcher.commitDialog.changesValue": "{count} arquivos",
  "git.branchSwitcher.commitDialog.confirm": "Fazer commit e trocar de branch",
  "git.branchSwitcher.commitDialog.currentBranchLabel": "Branch atual",
  "git.branchSwitcher.commitDialog.description":
    "Após a conclusão do commit, a troca para {branchName} continuará automaticamente.",
  "git.branchSwitcher.commitDialog.error.requestFailed":
    "Falha no commit: {error}",
  "git.branchSwitcher.commitDialog.identityMissing":
    "Ainda não há uma identidade de commit do Git disponível. Configure user.name e user.email primeiro.",
  "git.branchSwitcher.commitDialog.messageHelper":
    "Por padrão, isso fará commit de todas as alterações não confirmadas do espaço de trabalho atual.",
  "git.branchSwitcher.commitDialog.messageLabel": "Mensagem de commit",
  "git.branchSwitcher.commitDialog.messagePlaceholder":
    "Deixe em branco para gerar uma mensagem de commit automaticamente",
  "git.branchSwitcher.commitDialog.targetBranchLabel": "Branch de destino",
  "git.branchSwitcher.commitDialog.title": "Fazer commit das alterações",
  "git.branchSwitcher.createAction": "Criar e mudar para nova branch...",
  "git.branchSwitcher.createDialog.confirm": "Criar e mudar",
  "git.branchSwitcher.createDialog.description":
    "Crie uma nova branch local a partir do HEAD atual e mude para ela imediatamente após a criação.",
  "git.branchSwitcher.createDialog.helper":
    "Só é possível criar e mudar a partir do HEAD atual.",
  "git.branchSwitcher.createDialog.nameLabel": "Nome da branch",
  "git.branchSwitcher.createDialog.placeholder":
    "Por exemplo, feature/git-branch-switcher",
  "git.branchSwitcher.createDialog.title": "Criar e mudar para uma nova branch",
  "git.branchSwitcher.currentDirty":
    "Alterações não confirmadas: {count} arquivos",
  "git.branchSwitcher.empty": "Nenhuma branch correspondente",
  "git.branchSwitcher.error.branchAlreadyExists":
    "Essa branch já existe. Escolha outro nome.",
  "git.branchSwitcher.error.branchInOtherWorktree":
    "Essa branch já está em checkout em outra worktree.",
  "git.branchSwitcher.error.conflictsPresent":
    "O repositório ainda tem conflitos não resolvidos. Resolva-os antes de trocar de branch.",
  "git.branchSwitcher.error.invalidBranchName":
    "O nome da branch é inválido. Digite outro nome.",
  "git.branchSwitcher.error.moreFiles": " e mais {count} arquivos",
  "git.branchSwitcher.error.operationInProgress":
    "Outra operação do Git ainda está em andamento. Conclua-a antes de trocar de branch.",
  "git.branchSwitcher.error.requestFailed":
    "Falha na operação de branch: {error}",
  "git.branchSwitcher.error.targetBranchNotFound":
    "A branch de destino ainda não existe localmente.",
  "git.branchSwitcher.error.trackedOverwrite":
    "Troca bloqueada porque arquivos rastreados seriam sobrescritos: {paths}{extraPaths}.",
  "git.branchSwitcher.error.unknown":
    "Falha ao trocar de branch. Tente novamente.",
  "git.branchSwitcher.error.untrackedOverwrite":
    "Troca bloqueada porque arquivos não rastreados seriam sobrescritos: {paths}{extraPaths}.",
  "git.branchSwitcher.label": "Branch",
  "git.branchSwitcher.searchPlaceholder": "Pesquisar branches",
  "git.branchSwitcher.section.branches": "Branches",
  "git.branchSwitcher.toast.createSuccess":
    "Branch {branchName} criada e selecionada",
  "git.branchSwitcher.toast.switchSuccess": "Agora na branch {branchName}",
  "git.branchSwitcher.trigger.ariaLabel": "Trocar branch do Git",
  "git.changeContext.revealInFileManager": "Abrir no gerenciador de arquivos",
  "git.changeContext.revealInFileTree": "Mostrar na árvore de arquivos",
  "git.close": "Fechar painel do Git",
  "git.commit.enterMessage": "Digite uma mensagem de commit.",
  "git.commit.identityMissing":
    "A leitura real de user.name / user.email ainda não está conectada, então o botão de commit permanece desativado por enquanto.",
  "git.commit.identityTitle": "Identidade do commit",
  "git.commit.noStagedChanges":
    "Ainda não há alterações preparadas. Selecione arquivos à esquerda e prepare-os primeiro.",
  "git.commit.placeholder":
    "Digite uma mensagem de commit (apenas espaço reservado da interface, nenhum git commit real será executado ainda)",
  "git.commit.ready":
    "A validação do frontend foi atendida. O commit real funcionará assim que a camada de serviço estiver conectada.",
  "git.diff.binaryTitle":
    "Não é possível visualizar o diff de arquivos binários",
  "git.diff.selectFile": "Selecione um arquivo para visualizar o diff",
  "git.diff.selectFileDescription":
    "Alterne as origens, expanda diretórios e escolha um arquivo à esquerda para visualizar o diff aqui.",
  "git.diff.title": "Pré-visualização do diff",
  "git.diff.truncatedTitle": "O diff foi truncado",
  "git.diff.unavailableDescription":
    "Os dados de placeholder mantêm apenas informações de resumo no momento. Os resultados completos aparecerão depois que o serviço real for conectado.",
  "git.diff.unavailableTitle": "Este diff não está disponível no momento",
  "git.empty.description":
    "Mude para outra origem ou aguarde até que este espaço de trabalho tenha novas alterações do Git para inspecionar.",
  "git.empty.gitUnavailableDescription":
    "Instale o Git primeiro ou verifique se o ambiente de execução atual consegue executar o comando git.",
  "git.empty.gitUnavailableTitle": "O Git não está disponível neste ambiente",
  "git.empty.lastTurnDescription":
    "Assim que o agente gravar arquivos, esta visualização reutilizará o snapshot existente da tarefa como uma área de revisão somente leitura.",
  "git.empty.lastTurnTitle":
    "A tarefa atual ainda não tem alterações de arquivos do último turno",
  "git.empty.notRepositoryDescription":
    "Abra um diretório de repositório Git e este painel mostrará as alterações no escopo do espaço de trabalho atual.",
  "git.empty.notRepositoryTitle":
    "Este espaço de trabalho não está dentro de um repositório Git",
  "git.empty.title": "Nenhuma alteração disponível nesta origem",
  "git.error.description": "O Git retornou um erro: {message}",
  "git.error.title": "Não foi possível carregar as alterações do Git",
  "git.head.detached": "HEAD desanexado",
  "git.kind.added": "Adicionado",
  "git.kind.conflicted": "Em conflito",
  "git.kind.deleted": "Excluído",
  "git.kind.modified": "Modificado",
  "git.kind.renamed": "Renomeado",
  "git.loading.description":
    "Lendo o status do Git e os arquivos alterados do espaço de trabalho atual.",
  "git.managedWorktree.created.title": "Worktree criada",
  "git.managedWorktree.creation.continueLocal": "Não usar worktree",
  "git.managedWorktree.creation.creating": "Criando worktree",
  "git.managedWorktree.creation.dismiss": "Dispensar",
  "git.managedWorktree.creation.failed": "Falha ao configurar a worktree",
  "git.managedWorktree.creation.forkTitle": "Fazer fork em uma nova worktree",
  "git.managedWorktree.creation.hideOutput": "Ocultar saída",
  "git.managedWorktree.creation.retry": "Tentar novamente",
  "git.managedWorktree.creation.initialize":
    "Criar um commit vazio e continuar",
  "git.managedWorktree.creation.showOutput": "Mostrar saída",
  "git.managedWorktree.creation.sidebarRow": "Criando worktree…",
  "git.managedWorktree.creation.startingSession": "Iniciando tarefa",
  "git.managedWorktree.dialog.archived": "Arquivado",
  "git.managedWorktree.dialog.confirm.directory":
    "Isso exclui a pasta da árvore de trabalho.",
  "git.managedWorktree.dialog.confirm.discardChanges":
    "Esta árvore de trabalho tem alterações não commitadas. Elas serão descartadas.",
  "git.managedWorktree.dialog.confirm.ignored":
    "Arquivos ignorados (dependências, saída de build) também são excluídos.",
  "git.managedWorktree.dialog.confirm.tasks":
    "As tarefas que a usam são mantidas, mas ficam somente leitura.",
  "git.managedWorktree.dialog.confirm.title":
    "Excluir a árvore de trabalho {name}?",
  "git.managedWorktree.dialog.delete": "Excluir árvore de trabalho",
  "git.managedWorktree.dialog.description":
    "Árvores de trabalho que o Quin Work gerencia para {project}",
  "git.managedWorktree.dialog.detached": "desanexada · {sha}",
  "git.managedWorktree.dialog.dirty": "Modificada",
  "git.managedWorktree.dialog.empty": "Ainda não há árvores de trabalho",
  "git.managedWorktree.dialog.error.creating":
    "Esta árvore de trabalho ainda está sendo criada",
  "git.managedWorktree.dialog.error.dirty":
    "A árvore de trabalho tem alterações não commitadas",
  "git.managedWorktree.dialog.error.generic":
    "Não foi possível excluir a árvore de trabalho",
  "git.managedWorktree.dialog.error.removing":
    "Esta árvore de trabalho está sendo excluída",
  "git.managedWorktree.dialog.error.running": "Há uma tarefa em execução",
  "git.managedWorktree.dialog.error.sessionClose":
    "Não foi possível descarregar as tarefas que usam esta árvore de trabalho. A árvore foi mantida.",
  "git.managedWorktree.dialog.error.tasks":
    "Uma tarefa está usando esta árvore de trabalho",
  "git.managedWorktree.dialog.error.terminal":
    "Feche primeiro os terminais em execução nessa pasta",
  "git.managedWorktree.dialog.loadFailed":
    "Não foi possível carregar as árvores de trabalho",
  "git.managedWorktree.dialog.missing": "Pasta ausente",
  "git.managedWorktree.dialog.noTasks": "Sem tarefas",
  "git.managedWorktree.dialog.openInEditorFailed":
    "Não foi possível abrir no {editor}",
  "git.managedWorktree.dialog.openTask": "Abrir tarefa",
  "git.managedWorktree.dialog.prune": "Remover o registro",
  "git.managedWorktree.dialog.pruneFailed":
    "Não foi possível remover o registro",
  "git.managedWorktree.dialog.title": "Árvores de trabalho",
  "git.managedWorktree.dialog.untitledTask": "Tarefa sem título",
  "git.managedWorktree.error.bucket-exhausted":
    "Não foi possível alocar uma pasta de worktree",
  "git.managedWorktree.error.carry-failed":
    "Não foi possível levar as alterações não confirmadas para a nova worktree",
  "git.managedWorktree.error.command-unconfirmed":
    "Não foi possível confirmar se a tarefa foi iniciada. Nada foi excluído. Tente novamente mais tarde.",
  "git.managedWorktree.error.copy-failed":
    "Não foi possível copiar os arquivos listados em .worktreeinclude",
  "git.managedWorktree.error.generic": "A operação de worktree falhou",
  "git.managedWorktree.error.git-failed": "A operação do Git falhou",
  "git.managedWorktree.error.invalid-start-ref":
    "O ponto de partida selecionado não existe",
  "git.managedWorktree.error.local-only":
    "Árvores de trabalho estão disponíveis apenas para projetos locais",
  "git.managedWorktree.error.not-managed":
    "Esta pasta não é uma worktree gerenciada pelo Quin",
  "git.managedWorktree.error.not-repository":
    "A pasta do projeto não é um repositório Git",
  "git.managedWorktree.error.removing":
    "Esta worktree está sendo excluída. Tente novamente mais tarde.",
  "git.managedWorktree.error.session-close-failed":
    "Não foi possível descarregar as tarefas que usam esta worktree. A worktree foi mantida.",
  "git.managedWorktree.error.session-failed":
    "A worktree foi criada, mas a tarefa não foi iniciada",
  "git.managedWorktree.error.slash-unsupported":
    "A primeira mensagem de uma tarefa de worktree não pode ser um comando",
  "git.managedWorktree.error.start-ref-missing-subdir":
    "O ponto de partida selecionado não contém a pasta do projeto",
  "git.managedWorktree.error.task-immovable":
    "Tarefas de worktree não podem ser movidas para outro projeto",
  "git.managedWorktree.error.unsupported-agent":
    "Esta versão do Agent não oferece suporte a worktrees",
  "git.managedWorktree.error.worktree-dirty":
    "A worktree tem alterações não confirmadas",
  "git.managedWorktree.error.worktree-in-use":
    "Uma tarefa está usando esta worktree",
  "git.managedWorktree.name": "{repo} · {bucket}",
  "git.managedWorktree.manage.unsupportedDevice":
    "A versão do Quin deste dispositivo não gerencia worktrees. Atualize primeiro o serviço remoto.",
  "git.managedWorktree.manage.summary.one":
    "{count} worktree · cerca de {size}",
  "git.managedWorktree.manage.summaryCount.one": "{count} worktree",
  "git.managedWorktree.manage.nav": "Worktrees",
  "git.managedWorktree.manage.summary": "{count} worktrees · cerca de {size}",
  "git.managedWorktree.manage.summaryCount": "{count} worktrees",
  "git.managedWorktree.manage.allProjects": "Todos os projetos",
  "git.managedWorktree.manage.projectFilter": "Filtrar por projeto",
  "git.managedWorktree.manage.unassigned": "Sem projeto",
  "git.managedWorktree.manage.refresh": "Atualizar",
  "git.managedWorktree.manage.loadFailed":
    "Não foi possível carregar os worktrees",
  "git.managedWorktree.manage.empty": "Ainda não há worktrees",
  "git.managedWorktree.manage.emptyFiltered": "Este projeto não tem worktrees",
  "git.managedWorktree.manage.detached": "detached @ {sha}",
  "git.managedWorktree.manage.created": "Criado {time}",
  "git.managedWorktree.manage.modified": "Modificado {time}",
  "git.managedWorktree.manage.measuring": "Calculando…",
  "git.managedWorktree.manage.sizeEstimate":
    "Estimado pelo tamanho dos arquivos. Links físicos e arquivos copy-on-write podem ser contados duas vezes.",
  "git.managedWorktree.manage.status.dirty": "Modificado",
  "git.managedWorktree.manage.status.missing": "Diretório ausente",
  "git.managedWorktree.manage.status.sourceMissing":
    "Repositório de origem ausente",
  "git.managedWorktree.manage.status.removalLeftover": "Exclusão incompleta",
  "git.managedWorktree.manage.status.noTasks": "Sem tarefas",
  "git.managedWorktree.manage.status.creating": "Criando",
  "git.managedWorktree.manage.status.removing": "Excluindo",
  "git.managedWorktree.manage.status.removeFailed": "Falha ao excluir",
  "git.managedWorktree.manage.openTask": "Abrir tarefa",
  "git.managedWorktree.manage.untitledTask": "Tarefa sem título",
  "git.managedWorktree.manage.archived": "Arquivada",
  "git.managedWorktree.manage.more": "Mais ações",
  "git.managedWorktree.manage.delete": "Excluir",
  "git.managedWorktree.manage.prune": "Remover registro",
  "git.managedWorktree.manage.pruneFailed":
    "Não foi possível remover o registro",
  "git.managedWorktree.manage.openInEditorFailed":
    "Não foi possível abrir em {editor}",
  "git.managedWorktree.manage.confirm.title": "Excluir o worktree {name}?",
  "git.managedWorktree.manage.confirm.directory":
    "O diretório do worktree será excluído.",
  "git.managedWorktree.manage.confirm.ignored":
    "Arquivos ignorados, como dependências e saída de build, também serão excluídos.",
  "git.managedWorktree.manage.confirm.tasks":
    "As tarefas que o usam são mantidas, mas ficam somente leitura.",
  "git.managedWorktree.manage.confirm.discardChanges":
    "Alterações não commitadas e arquivos não rastreados serão excluídos permanentemente. O Quin não pode restaurá-los.",
  "git.managedWorktree.manage.confirm.sourceMissing":
    "O repositório de origem não existe mais, então não é possível verificar alterações não commitadas. Isso não pode ser desfeito.",
  "git.managedWorktree.manage.confirm.removalLeftover":
    "A exclusão anterior não terminou. A pasta restante será excluída.",
  "git.managedWorktree.manage.confirm.background":
    "A exclusão ocorre em segundo plano. Você pode continuar trabalhando.",
  "git.managedWorktree.manage.error.dirty":
    "O worktree tem alterações não commitadas",
  "git.managedWorktree.manage.error.running": "Há uma tarefa em execução",
  "git.managedWorktree.manage.error.terminal":
    "Feche primeiro os terminais em execução neste diretório",
  "git.managedWorktree.manage.error.creating":
    "Este worktree ainda está sendo criado",
  "git.managedWorktree.manage.error.generic":
    "Não foi possível excluir o worktree",
  "git.managedWorktree.manage.error.tasks":
    "Uma tarefa está usando este worktree",
  "git.managedWorktree.manage.error.removing":
    "Este worktree está sendo excluído",
  "git.managedWorktree.manage.error.sessionClose":
    "Não foi possível descarregar as tarefas que usam este worktree. O worktree foi mantido.",
  "git.managedWorktree.ref.currentHead": "HEAD atual ({ref})",
  "git.managedWorktree.ref.detached": "desanexado · {sha}",
  "git.managedWorktree.ref.localBranches": "Branches locais",
  "git.managedWorktree.ref.note":
    "A nova worktree é criada a partir da branch selecionada. Sua branch local não muda. Alterações não confirmadas não são incluídas.",
  "git.managedWorktree.ref.remoteBranches": "Branches remotas",
  "git.managedWorktree.ref.title": "Criar a nova worktree a partir de",
  "git.managedWorktree.toggle.label": "worktree",
  "git.managedWorktree.toggle.tooltip":
    "Executar em uma nova worktree: uma cópia isolada que funciona em paralelo com seu checkout local",
  "git.readonly": "Somente leitura",
  "git.section.branch": "Comparação de branches",
  "git.section.conflicted": "Em conflito",
  "git.section.lastTurn": "Último turno",
  "git.section.staged": "Preparadas",
  "git.section.unstaged": "Não preparadas",
  "git.section.untracked": "Não rastreadas",
  "git.selection.count": "{count} selecionado(s)",
  "git.selection.toggle": "Alternar seleção de {file}",
  "git.source.branch": "Todas as alterações da branch",
  "git.source.lastTurn": "Último turno",
  "git.source.lastTurnTurn": "Snapshot de arquivos da tarefa no turno {turn}",
  "git.source.staged": "Preparadas",
  "git.source.unstaged": "Não preparadas",
  "git.source.workspaceScope":
    "Por padrão, somente o escopo do espaço de trabalho atual é exibido.",
  "git.summary.aheadBehind": "À frente {ahead} / Atrás {behind}",
  "git.summary.scopeWorkspace": "Subárvore do espaço de trabalho atual",
  "git.tree.clearSearch": "Limpar filtro de arquivos",
  "git.tree.emptyDescription":
    "Esta origem não expõe, no momento, nenhuma estrutura de diretórios para navegação.",
  "git.tree.emptyDirectoryDescription":
    "Mude para outro diretório ou clique novamente no diretório atual para voltar à lista completa.",
  "git.tree.emptyDirectoryTitle": "Nenhum arquivo alterado neste diretório",
  "git.tree.emptySearchDescription":
    "Ajuste o texto da pesquisa ou limpe o filtro para ver todos os arquivos da árvore atual.",
  "git.tree.emptySearchTitle": "Nenhum arquivo corresponde a este filtro",
  "git.tree.emptyTitle": "Nenhum diretório disponível aqui",
  "git.tree.searchPlaceholder": "Filtrar arquivos...",
  "git.tree.toggleFolder": "Expandir/recolher pasta",
  "gitGraph.column.author": "Autor",
  "gitGraph.column.commit": "Commit",
  "gitGraph.column.date": "Data",
  "gitGraph.column.description": "Descrição",
  "gitGraph.column.graph": "Grafo",
  "gitGraph.detail.author": "Autor",
  "gitGraph.detail.commit": "Commit",
  "gitGraph.detail.date": "Data",
  "gitGraph.detail.parents": "Commits pais",
  "gitGraph.detail.subject": "Assunto",
  "gitGraph.dialogDescription": "Veja o grafo de commits do repositório atual.",
  "gitGraph.empty.description":
    "Este repositório ainda não tem histórico de commits.",
  "gitGraph.empty.title": "Nenhum commit",
  "gitGraph.error.requestFailed": "Falha ao carregar o Git Graph: {error}",
  "gitGraph.graphAriaLabel": "Grafo de commits do Git",
  "gitGraph.inspectAction": "Inspecionar commit",
  "gitGraph.loadMore": "Carregar mais commits",
  "gitGraph.loadMore.loading": "Carregando mais...",
  "gitGraph.menuAction": "Git Graph",
  "gitGraph.metric.merges": "{count} merges",
  "gitGraph.metric.refs": "{count} refs",
  "gitGraph.refresh": "Atualizar Git Graph",
  "gitGraph.refreshFailed": "Falha ao atualizar o Git Graph: {error}",
  "gitGraph.selectedCommit": "Commit selecionado",
  "gitGraph.subtitle": "{count} commits em {lanes} faixas",
  "gitGraph.subtitle.hasMore": "Últimos {count} commits em {lanes} faixas",
  "gitGraph.title": "Git Graph",
  "globalNotice.highspeed.badge": "Benefícios exclusivos Quin & Coding Plan",
  "globalNotice.highspeed.close":
    "Fechar cartão de compartilhamento do Highspeed",
  "globalNotice.highspeed.copyImage": "Copiar imagem",
  "globalNotice.highspeed.copySummary":
    "Usei o cartão Highspeed do Quin e economizei {duration}s. Experimente também. Baixe o Quin https://www.quinwork.com",
  "globalNotice.highspeed.imageCopied": "Estatísticas de aceleração copiadas",
  "globalNotice.highspeed.imageCopyFailed":
    "Não foi possível copiar a imagem. Tente novamente.",
  "globalNotice.highspeed.imageSummary":
    "{tokens} tokens · {duration}s economizados",
  "globalNotice.highspeed.lessWaiting": "{percent}% menos espera",
  "globalNotice.highspeed.relativeTaskDuration": "Tempo de geração relativo",
  "globalNotice.highspeed.share": "Compartilhar",
  "globalNotice.highspeed.sidebarTagline": "Compartilhe sua aceleração",
  "globalNotice.highspeed.speedSummary": "HighSpeed · {duration}",
  "globalNotice.highspeed.standardTaskSpeed": "Velocidade de geração padrão",
  "globalNotice.highspeed.summary": "{tokens} tokens de saída · {duration}s",
  "globalNotice.highspeed.tagline": "Compartilhe um momento Highspeed",
  "globalNotice.highspeed.textCopied": "Texto de compartilhamento copiado",
  "globalNotice.highspeed.textCopyFailed":
    "Não foi possível copiar o texto de compartilhamento. Tente novamente.",
  "globalNotice.highspeed.title": "Execução Highspeed concluída",
  "globalNotice.highspeed.view": "Ver",
  "imageEditor.addedToChat": "Adicionado. Você pode removê-lo antes de enviar.",
  "imageEditor.applyText": "Adicionar texto",
  "imageEditor.color": "Cor da anotação",
  "imageEditor.discard": "Descartar alterações",
  "imageEditor.keepEditing": "Continuar editando",
  "imageEditor.noComposer":
    "Nenhuma entrada de chat disponível para esta imagem",
  "imageEditor.redo": "Refazer",
  "imageEditor.saveFailed":
    "Não foi possível salvar a imagem. Tente novamente.",
  "imageEditor.textValue": "Texto da anotação",
  "imageEditor.tools": "Ferramentas de edição de imagem",
  "imageEditor.undo": "Desfazer",
  "imageEditor.unsavedDescription": "Adicionar a imagem editada ao chat?",
  "imageEditor.unsavedTitle": "Seu desenho não foi adicionado",
  "library.addLink": "Adicionar link",
  "library.addLink.cancel": "Cancelar",
  "library.addLink.confirm": "Adicionar",
  "library.addLink.title": "Título do link (opcional)",
  "library.addLink.titlePlaceholder": "Adicione um título ao link",
  "library.addLink.url": "URL do link",
  "library.addToTask": "Adicionar à tarefa",
  "library.addToTask.emptyHint":
    "Não há conteúdo disponível para esta entrada.",
  "library.addToTask.started": "Tarefa criada com conteúdo da biblioteca",
  "library.allItemsTitle": "Materiais locais",
  "library.author.local": "Este dispositivo",
  "library.autosavedAt": "Salvo automaticamente {time}",
  "library.backToLibrary": "Voltar à biblioteca",
  "library.breadcrumb": "Pasta atual",
  "library.cancelEdit": "Cancelar",
  "library.cloudUnavailable":
    "Os recursos na nuvem ainda não estão disponíveis",
  "library.code.copied": "Copiado",
  "library.code.copy": "Copiar código",
  "library.code.copyFailed": "Falha ao copiar",
  "library.code.lineNumbers": "Números de linha",
  "library.code.wrap": "Quebrar linhas",
  "library.col.author": "Autor",
  "library.col.name": "Nome",
  "library.col.size": "Tamanho",
  "library.col.type": "Tipo",
  "library.col.updated": "Atualizado",
  "library.copiedLink": "Link copiado",
  "library.create.csv": "Nova planilha (.csv)",
  "library.create.csvDefault": "Planilha sem título",
  "library.create.doc": "Novo documento (.md)",
  "library.create.docDefault": "Documento sem título",
  "library.createMenu": "Criar novo",
  "library.deleteConfirm.cancel": "Cancelar",
  "library.deleteConfirm.confirm": "Excluir",
  "library.deleteConfirm.description":
    '"{name}" e seu conteúdo serão removidos. Isso não pode ser desfeito.',
  "library.deleteConfirm.title": "Excluir esta entrada?",
  "library.edit": "Editar",
  "library.editor.addBlock": "Adicionar bloco",
  "library.editor.aiClose": "Fechar a edição com IA",
  "library.editor.aiCopied": "Texto selecionado copiado — cole na conversa",
  "library.editor.aiDefaultInstruction":
    "Aprimore este conteúdo mantendo o significado.",
  "library.editor.aiEdit": "Edição com IA",
  "library.editor.aiInstruction": "Instrução para a IA",
  "library.editor.aiInstructionPlaceholder":
    "Diga à IA como alterar este conteúdo…",
  "library.editor.aiSelectText":
    "Selecione o texto antes de usar a edição com IA",
  "library.editor.aiSelection": "Conteúdo selecionado",
  "library.editor.aiSend": "Enviar para o chat",
  "library.editor.aiShortcutHint":
    "⌘/Ctrl + Enter para enviar, Esc para cancelar",
  "library.editor.aiTaskStarted": "Tarefa de edição com IA criada",
  "library.editor.aiTaskUnavailable":
    "A edição com IA ainda não está disponível",
  "library.editor.alignCenter": "Centralizar",
  "library.editor.alignLeft": "Alinhar à esquerda",
  "library.editor.alignRight": "Alinhar à direita",
  "library.editor.assetKindMismatch":
    "O arquivo selecionado não corresponde ao tipo de inserção.",
  "library.editor.assetPickFailed":
    "Falha ao escolher um arquivo. Tente novamente.",
  "library.editor.assetReadFailed": "Falha ao ler o arquivo. Tente novamente.",
  "library.editor.assetUnavailable": "Este host não pode escolher arquivos.",
  "library.editor.assetWriteFailed":
    "Falha ao gravar o anexo da biblioteca. Tente novamente.",
  "library.editor.block.callout": "Bloco de destaque",
  "library.editor.block.columns": "Bloco de colunas",
  "library.editor.block.equation": "Bloco de equação",
  "library.editor.block.table": "Bloco de tabela",
  "library.editor.block.toggle": "Bloco expansível",
  "library.editor.blockCopied": "Bloco copiado",
  "library.editor.blockMenu": "Ações do bloco",
  "library.editor.blockToolbar": "Barra de ferramentas do bloco",
  "library.editor.blockType": "Tipo de bloco",
  "library.editor.bold": "Negrito",
  "library.editor.bulletList": "Lista com marcadores",
  "library.editor.callout": "Destaque",
  "library.editor.callout.text": "Texto do destaque",
  "library.editor.callout.variant": "Tipo de destaque",
  "library.editor.code": "Código embutido",
  "library.editor.codeBlock": "Bloco de código",
  "library.editor.codeLanguage": "Linguagem do código",
  "library.editor.color.accent": "Destaque",
  "library.editor.color.blue": "Azul",
  "library.editor.color.cyan": "Ciano",
  "library.editor.color.default": "Padrão",
  "library.editor.color.green": "Verde",
  "library.editor.color.purple": "Roxo",
  "library.editor.color.red": "Vermelho",
  "library.editor.color.yellow": "Amarelo",
  "library.editor.columns": "Colunas",
  "library.editor.columns.count": "Número de colunas",
  "library.editor.comment": "Comentário",
  "library.editor.commentUnavailable":
    "Os comentários ainda não estão disponíveis",
  "library.editor.copy": "Copiar",
  "library.editor.copyBlock": "Copiar bloco",
  "library.editor.cut": "Recortar",
  "library.editor.delete": "Excluir",
  "library.editor.divider": "Divisor",
  "library.editor.draggingBlock": "Arrastando bloco",
  "library.editor.duplicate": "Duplicar",
  "library.editor.duplicateBlock": "Duplicar",
  "library.editor.emoji": "Emoji",
  "library.editor.emptyHeading": "(Título sem nome)",
  "library.editor.equation": "Equação",
  "library.editor.equation.edit": "Editar equação",
  "library.editor.equation.source": "Código da equação",
  "library.editor.file": "Arquivo",
  "library.editor.fileUnavailable":
    "A inserção de vídeo ou arquivo ainda não está disponível",
  "library.editor.group.basic": "Blocos básicos",
  "library.editor.group.media": "Mídia",
  "library.editor.heading1": "Título 1",
  "library.editor.heading2": "Título 2",
  "library.editor.heading3": "Título 3",
  "library.editor.heading4": "Título 4",
  "library.editor.heading5": "Título 5",
  "library.editor.heading6": "Título 6",
  "library.editor.image": "Imagem",
  "library.editor.imagePasteFailed":
    "Falha ao colar a imagem. Tente novamente.",
  "library.editor.imageUnavailable":
    "A inserção de imagens ainda não está disponível. Cole uma imagem em vez disso.",
  "library.editor.indent": "Aumentar recuo",
  "library.editor.indentAlign": "Recuo e alinhamento",
  "library.editor.indentListOnly":
    "O recuo só está disponível para itens de lista (o recuo de parágrafo não pode ser salvo em Markdown)",
  "library.editor.insertAbove": "Inserir acima",
  "library.editor.insertBelow": "Inserir abaixo",
  "library.editor.italic": "Itálico",
  "library.editor.link": "Link",
  "library.editor.linkApply": "Aplicar",
  "library.editor.linkInvalid": "Só há suporte a links http(s) e mailto",
  "library.editor.linkPlaceholder": "Cole ou digite um link",
  "library.editor.linkRemove": "Remover link",
  "library.editor.menuEmpty": "Nenhum bloco correspondente",
  "library.editor.menuTitle": "Inserir bloco",
  "library.editor.mermaid": "Diagrama",
  "library.editor.noLanguage": "Nenhum idioma encontrado",
  "library.editor.numberList": "Lista numerada",
  "library.editor.outdent": "Diminuir recuo",
  "library.editor.outline": "Estrutura do documento",
  "library.editor.paragraph": "Texto",
  "library.editor.placeholder":
    "Comece a digitar, ou digite / para inserir conteúdo",
  "library.editor.quote": "Citação",
  "library.editor.recentEditor": "Editado por último por",
  "library.editor.searchLanguage": "Pesquisar idioma…",
  "library.editor.selectBlock": "Selecionar o bloco atual",
  "library.editor.strikethrough": "Tachado",
  "library.editor.table": "Tabela",
  "library.editor.table.addColumn": "Adicionar coluna",
  "library.editor.table.addRow": "Adicionar linha",
  "library.editor.table.removeColumn": "Remover coluna",
  "library.editor.table.removeRow": "Remover linha",
  "library.editor.taskList": "Lista de tarefas",
  "library.editor.textColor": "Cor do texto",
  "library.editor.textPlaceholder": "texto",
  "library.editor.toggle": "Expansível",
  "library.editor.toggle.summary": "Título do expansível",
  "library.editor.toggle.text": "Conteúdo do expansível",
  "library.editor.toolbar": "Barra de ferramentas Markdown",
  "library.editor.turnInto": "Converter em",
  "library.editor.underline": "Sublinhado",
  "library.editor.video": "Vídeo",
  "library.empty.folders":
    "Ainda não há materiais — importe arquivos para começar.",
  "library.empty.items": "Os materiais locais aparecem aqui.",
  "library.empty.recent": "Os itens usados recentemente aparecem aqui.",
  "library.empty.search": "Nenhum material correspondente.",
  "library.entryMenu": "Ações da entrada",
  "library.favorites": "Meus favoritos",
  "library.fileType.archive": "Compactados",
  "library.fileType.audio": "Áudio",
  "library.fileType.code": "Código",
  "library.fileType.document": "Documentos",
  "library.fileType.image": "Imagens",
  "library.fileType.markdown": "Markdown",
  "library.fileType.other": "Outros",
  "library.fileType.pdf": "PDF",
  "library.fileType.presentation": "Apresentações",
  "library.fileType.spreadsheet": "Planilhas",
  "library.fileType.video": "Vídeos",
  "library.fileType.website": "Sites",
  "library.filter.allTypes": "Todos os tipos",
  "library.folder.collapse": "Recolher pasta",
  "library.folder.expand": "Expandir pasta",
  "library.group.count": "{count} arquivos",
  "library.importFiles": "Importar arquivos",
  "library.info.created": "Criado",
  "library.info.size": "Tamanho",
  "library.info.type": "Tipo",
  "library.info.updated": "Atualizado",
  "library.menu.delete": "Excluir",
  "library.menu.favorite": "Favoritar",
  "library.menu.moveTo": "Mover para…",
  "library.menu.newSubfolder": "Nova subpasta",
  "library.menu.openFolder": "Abrir pasta",
  "library.menu.preview": "Prévia",
  "library.menu.rename": "Renomear",
  "library.menu.share": "Compartilhar",
  "library.menu.shareCopied": "Link de compartilhamento copiado",
  "library.menu.shareToFriend": "Compartilhar com amigos",
  "library.menu.unfavorite": "Desfavoritar",
  "library.menu.uploadToCloud": "Enviar para a nuvem",
  "library.nav.collapse": "Recolher barra lateral",
  "library.nav.expand": "Expandir barra lateral",
  "library.nav.localArtifacts": "Materiais locais",
  "library.nav.recent": "Recentes",
  "library.nav.search": "Pesquisar",
  "library.newFolder": "Nova pasta",
  "library.newFolderDefault": "Nova pasta",
  "library.preview.back": "Voltar",
  "library.preview.binaryUnsupported":
    "Este arquivo binário ainda não pode ser pré-visualizado aqui.",
  "library.preview.copiedMarkdown": "Markdown copiado",
  "library.preview.copyLink": "Copiar link",
  "library.preview.copyMarkdown": "Copiar Markdown",
  "library.preview.csvParseFailed":
    "Falha ao interpretar o texto da tabela. Verifique a codificação ou o delimitador do arquivo.",
  "library.preview.docInfo": "Informações do documento",
  "library.preview.empty": "Este arquivo está vazio",
  "library.preview.export": "Exportar",
  "library.preview.exportFailed": "Falha ao exportar",
  "library.preview.exportMarkdown": "Exportar pacote Markdown",
  "library.preview.exportMarkdownSuccess": "Pacote Markdown salvo em {path}",
  "library.preview.exportPdf": "Exportar PDF",
  "library.preview.exportPdfSuccess": "PDF salvo em {path}",
  "library.preview.exportUnavailable":
    "A exportação não está disponível neste host.",
  "library.preview.externalHint":
    "Este formato abre no visualizador de documentos.",
  "library.preview.flipHorizontal": "Inverter na horizontal",
  "library.preview.flipVertical": "Inverter na vertical",
  "library.preview.loadFailed": "Falha ao carregar. Tente novamente.",
  "library.preview.loading": "Carregando…",
  "library.preview.notWired":
    "Um visualizador para este formato chegará em uma versão futura.",
  "library.preview.openExternal": "Abrir no visualizador",
  "library.preview.openInBrowser": "Abrir no navegador",
  "library.preview.oversized":
    "Este arquivo excede o limite de prévia integrada{size}. Baixe-o ou abra-o com um app externo.",
  "library.preview.oversizedSize": " ({megabytes} MB)",
  "library.preview.pin": "Fixar",
  "library.preview.previewMode": "Prévia",
  "library.preview.rotateLeft": "Girar para a esquerda",
  "library.preview.rotateRight": "Girar para a direita",
  "library.preview.stableText": "Texto estável",
  "library.preview.truncated": "Texto truncado no limite de tamanho",
  "library.preview.unpin": "Desafixar",
  "library.preview.unsupported":
    "Este formato ainda não pode ser pré-visualizado aqui.",
  "library.preview.videoUnsupported":
    "Este vídeo não pode ser reproduzido no ambiente atual.",
  "library.preview.visualize": "Visualizar",
  "library.preview.zoom": "Zoom",
  "library.preview.zoomIn": "Aproximar",
  "library.preview.zoomOut": "Afastar",
  "library.preview.zoomReset": "Redefinir zoom",
  "library.recent.col.lastAccessed": "Último acesso",
  "library.recent.col.location": "Local",
  "library.recent.col.owner": "Proprietário",
  "library.recent.empty.shared":
    "O compartilhamento na nuvem ainda não é compatível",
  "library.recent.tab.recentAccess": "Acessados recentemente",
  "library.recent.tab.sharedByMe": "Compartilhados por mim",
  "library.recent.tab.sharedWithMe": "Compartilhados comigo",
  "library.recentTitle": "Recentes",
  "library.rootName": "Minha biblioteca (raiz)",
  "library.save": "Salvar",
  "library.saveFailed": "Falha ao salvar, tente novamente",
  "library.saved": "Salvo",
  "library.saving": "Salvando…",
  "library.search.placeholder": "Pesquisar na biblioteca",
  "library.searchDialogClose": "Fechar",
  "library.searchDialogNavigate": "Navegar",
  "library.searchDialogNoResults": "Nenhum documento correspondente",
  "library.searchDialogOpen": "Abrir",
  "library.searchDialogRecent": "Vistos recentemente",
  "library.searchDocsPlaceholder": "Pesquisar documentos",
  "library.searchDocsTitle": "Pesquisar documentos",
  "library.searchInResultsHint":
    "As correspondências são listadas na área de conteúdo.",
  "library.searchResultsTitle": "Resultados da pesquisa",
  "library.section.myFiles": "Meus arquivos",
  "library.section.teamSpace": "Espaço da equipe",
  "library.selection.clear": "Limpar seleção",
  "library.selection.count": "{count} selecionados",
  "library.sidebar.collapse": "Recolher barra lateral",
  "library.sidebar.expand": "Expandir barra lateral",
  "library.teamSpace.comingSoon": "Este recurso ainda não está disponível",
  "library.teamSpace.newMenu": "Novo no espaço da equipe",
  "library.teamSpace.unavailable": "O espaço da equipe chegará em breve.",
  "library.title": "Biblioteca",
  "library.type.doc": "Documento",
  "library.type.file": "Arquivo",
  "library.type.sheet": "Planilha",
  "library.type.slides": "Slides",
  "library.unavailable": "Esta conexão não oferece a biblioteca.",
  "library.ungrouped": "Sem grupo",
  "library.upload.files": "Enviar arquivos",
  "library.upload.folder": "Enviar pasta",
  "library.uploadAndImport": "Enviar e importar",
  "library.visualize.started": "Tarefa de visualização criada",
  "library.visualize.unavailable": "Visualizar ainda não está disponível",
  "locale.switchLanguage": "Alterar idioma",
  "login.apiKey.cancel": "Cancelar",
  "login.apiKey.continue": "Continuar",
  "login.apiKey.emptyError": "Insira uma chave de API.",
  "login.apiKey.getApiKey": "Obter chave de API",
  "login.apiKey.placeholder": "Insira a chave de API",
  "login.apiKey.providerLabel": "Provedor da chave de API",
  "login.apiKey.providerLoading": "Carregando provedores…",
  "login.apiKey.providerMissingError":
    "A configuração integrada do provedor {provider} não foi encontrada. Tente novamente mais tarde.",
  "login.apiKey.saveError": "Falha ao salvar a chave de API: {error}",
  "login.apiKey.skipError":
    "Falha ao pular a configuração da chave de API: {error}",
  "login.apiKey.title": "Chave de API",
  "login.description": "Entre no Z.AI para começar a usar o Quin",
  "login.expired.action": "Entrar novamente",
  "login.expired.description": "Para manter sua conta segura, entre novamente.",
  "login.expired.restart": "Confirmar e reiniciar",
  "login.expired.title": "Sua sessão expirou",
  "login.oauth.activeProviderHint":
    "Provedor ativo atual: {provider}. Entrar novamente substituirá a identidade atual.",
  "login.oauth.button": "Continuar com {provider}",
  "login.oauth.button.bigmodel": "Conectar ao BigModel",
  "login.oauth.button.zai": "Conectar ao Z.ai",
  "login.oauth.cancel": "Cancelar",
  "login.oauth.loadingProviders": "Carregando provedores de conta...",
  "login.oauth.loginFailure": "Falha no login. Tente novamente",
  "login.oauth.regionTag.bigmodel": "CN",
  "login.oauth.regionTag.zai": "Global",
  "login.oauth.retry": "Tentar entrar novamente",
  "login.oauth.waiting": "Aguardando autenticação do {provider}...",
  "login.selfHosted.connect": "Conectar uma instância auto-hospedada",
  "login.selfHosted.waiting":
    "O navegador está aberto — conclua o login lá; a credencial desta instância é salva automaticamente.",
  "login.skip": "Pular por enquanto",
  "login.title": "Boas-vindas ao Quin",
  "login.useApiKey": "Usar chave de API",
  "logout.confirm.cancel": "Cancelar",
  "logout.confirm.descriptionDefault":
    "O app será reiniciado após a desconexão. Você precisará conectar sua conta novamente.",
  "logout.confirm.descriptionWithRunningSessions":
    "{count} sessão(ões) em execução no momento. Desconectar vai interrompê-las e reiniciar o app.",
  "logout.confirm.ok": "Desconectar e reiniciar",
  "logout.confirm.title": "Desconectar e reiniciar o Quin?",
  "manualClaimPlan.banner.aria": "Plano de avaliação disponível para resgate",
  "manualClaimPlan.banner.bonus": "bônus",
  "manualClaimPlan.banner.claim": "Resgatar",
  "manualClaimPlan.banner.close": "Fechar oferta",
  "manualClaimPlan.banner.dismissConfirm.claim": "Resgatar agora",
  "manualClaimPlan.banner.dismissConfirm.close": "Fechar mesmo assim",
  "manualClaimPlan.banner.dismissConfirm.description":
    "As oportunidades de resgate desta oferta são limitadas. Se você fechá-la, poderá perder esta oportunidade. Deseja resgatá-la agora?",
  "manualClaimPlan.banner.dismissConfirm.title":
    "Você perderá uma oportunidade de resgate",
  "manualClaimPlan.banner.period.daily": "Diário",
  "manualClaimPlan.banner.period.oneTime": "Único",
  "manualClaimPlan.banner.subtitle.daily": "Bônus diário de {model}",
  "manualClaimPlan.banner.subtitle.oneTime": "Bônus único de {model}",
  "manualClaimPlan.banner.tag": "Oferta por tempo limitado",
  "manualClaimPlan.banner.unit.tokens": "TOKENS",
  "manualClaimPlan.claim.dialog.acknowledge": "Entendi",
  "manualClaimPlan.claim.dialog.confirm": "Começar a usar",
  "manualClaimPlan.claim.dialog.endsAt": "Válido até",
  "manualClaimPlan.claim.dialog.modelSettings": "Ver plano",
  "manualClaimPlan.claim.dialog.replay": "Repetir animação do cupom",
  "manualClaimPlan.claim.dialog.startsAt": "Início",
  "manualClaimPlan.claim.failure.alreadyClaimed":
    "Você já resgatou este plano.",
  "manualClaimPlan.claim.failure.generic":
    "Falha no resgate. Tente novamente mais tarde.",
  "manualClaimPlan.claim.failure.ineligible":
    "Sua conta ou versão do app não está qualificada para esta oferta.",
  "manualClaimPlan.claim.failure.invalidRequest":
    "Solicitação de resgate inválida. Atualize e tente novamente.",
  "manualClaimPlan.claim.failure.loginRequired":
    "Entre antes de resgatar este plano.",
  "manualClaimPlan.claim.failure.notFound": "Este plano não existe.",
  "manualClaimPlan.claim.failure.quotaExhausted":
    "A cota de resgates de hoje se esgotou.",
  "manualClaimPlan.claim.failure.quotaExhausted.nextTime":
    "A cota de resgates de hoje se esgotou. Volte na próxima oportunidade.",
  "manualClaimPlan.claim.failure.quotaExhausted.tomorrow":
    "A cota de resgates de hoje se esgotou. Tente novamente amanhã.",
  "manualClaimPlan.claim.failure.title": "Falha no resgate",
  "manualClaimPlan.claim.failure.unavailable":
    "Esta oferta foi encerrada ou não está disponível.",
  "manualClaimPlan.claim.share.actionFailed":
    "Falha ao compartilhar. Tente novamente.",
  "manualClaimPlan.claim.share.close": "Fechar compartilhamento",
  "manualClaimPlan.claim.share.copyImage": "Copiar imagem",
  "manualClaimPlan.claim.share.copyImageSucceeded": "Imagem copiada",
  "manualClaimPlan.claim.share.copyText": "Copiar texto",
  "manualClaimPlan.claim.share.copyTextSucceeded": "Texto copiado",
  "manualClaimPlan.claim.share.getImage": "Obter imagem",
  "manualClaimPlan.claim.share.label": "Copiar e compartilhar",
  "manualClaimPlan.claim.share.saveImage": "Salvar imagem",
  "manualClaimPlan.claim.share.twitterText":
    "Resgatei {subtitle} no Quin. Baixe e instale o Quin para resgatar o seu. https://www.quinwork.com",
  "manualClaimPlan.claim.share.twitterTextLabel":
    "Texto da publicação no Twitter/X",
  "manualClaimPlan.claim.startUsingUnavailable":
    "O Plano Start ainda não está pronto. Suas configurações de modelo não foram alteradas; atualize e tente novamente mais tarde.",
  "manualClaimPlan.claim.success.description":
    "O Plano Start está pronto para uso.",
  "manualClaimPlan.claim.success.description.prefix": "",
  "manualClaimPlan.claim.success.description.suffix": " está pronto para uso.",
  "manualClaimPlan.claim.success.pending.description.afterTime": ".",
  "manualClaimPlan.claim.success.pending.description.beforeTime":
    " estará disponível em ",
  "manualClaimPlan.claim.success.pending.description.prefix": "",
  "manualClaimPlan.claim.success.title": "Agora você tem acesso ao {plan}",
  "manualClaimPlan.claim.ticket.benefit": "{model} {amount} {unit}",
  "manualClaimPlan.claim.ticket.benefit.daily":
    "{model} {amount} {unit} por dia",
  "markdownImage.download": "Baixar imagem",
  "markdownImage.downloadFailed": "Falha ao baixar a imagem",
  "markdownImage.downloadStarted": "Download da imagem iniciado",
  "markdownImage.downloadSucceeded": "Imagem salva em {path}",
  "markdownImage.next": "Próxima imagem",
  "markdownImage.previous": "Imagem anterior",
  "markdownImage.zoomIn": "Ampliar",
  "markdownImage.zoomOut": "Reduzir",
  "markdownTable.collapseScrollMode": "Recolher área de rolagem da tabela",
  "markdownTable.copyFailed": "Falha ao copiar a tabela: {error}",
  "markdownTable.copyMarkdown": "Copiar Markdown",
  "markdownTable.copySucceeded": "Tabela Markdown copiada",
  "markdownTable.downloadCsv": "Baixar CSV",
  "markdownTable.downloadFailed": "Falha ao baixar a tabela",
  "markdownTable.expandScrollMode": "Expandir área de rolagem da tabela",
  "markdownTable.openPreview": "Pré-visualizar tabela",
  "markdownTable.previewDescription":
    "Veja a tabela em uma visualização maior com rolagem.",
  "markdownTable.previewTitle": "Pré-visualização da tabela",
  "marketingTouch.failed": "A ação falhou. Tente novamente mais tarde.",
  "marketingTouch.idle": "Pronto",
  "marketingTouch.preparing": "Concluído. Preparando o resultado…",
  "marketingTouch.submitting": "Processando…",
  "marketingTouch.succeeded": "Ação concluída",
  "marketingTouch.uncertain":
    "Não foi possível confirmar o resultado. Verifique seus benefícios mais tarde. Esta ação não será repetida nesta sessão para evitar envios duplicados.",
  "marketingTouch.verifying": "Verificando…",
  "mode.acceptEdits": "Aceitar edições",
  "mode.default": "Padrão",
  "mode.description.glm.build": "Perguntar antes de alterar arquivos.",
  "mode.description.glm.default": "Usar confirmações padrão.",
  "mode.description.glm.edit": "Editar arquivos automaticamente.",
  "mode.description.glm.guarded": "Perguntar quando houver risco",
  "mode.description.glm.plan": "Planejar antes de editar.",
  "mode.description.glm.yolo": "Executar com menos confirmações.",
  "mode.label.glm.build": "Perguntar antes de alterar",
  "mode.label.glm.default": "Padrão",
  "mode.label.glm.edit": "Editar automaticamente",
  "mode.label.glm.guarded": "Modo autônomo",
  "mode.label.glm.plan": "Modo Plano",
  "mode.label.glm.yolo": "Acesso total",
  "mode.plan": "Planejar",
  "mode.yoloConfirmation.acknowledgement":
    "Entendo os riscos e assumo a responsabilidade pela segurança dos meus dados.",
  "mode.yoloConfirmation.commands": "Comandos de terminal",
  "mode.yoloConfirmation.commands.description":
    "Executar comandos, instalar software ou alterar configurações do sistema.",
  "mode.yoloConfirmation.confirm": "Confirmar",
  "mode.yoloConfirmation.description":
    "As tarefas podem executar as ações a seguir sem pedir sua aprovação a cada vez.",
  "mode.yoloConfirmation.files": "Arquivos e pastas",
  "mode.yoloConfirmation.files.description":
    "Ler, criar, alterar e excluir arquivos acessíveis.",
  "mode.yoloConfirmation.network": "Rede e aplicativos",
  "mode.yoloConfirmation.network.description":
    "Acessar a rede, enviar dados e usar aplicativos conectados.",
  "mode.yoloConfirmation.risk":
    "Essas ações podem causar perda ou vazamento de dados. Ative somente para tarefas em que você confia. Você pode mudar para outro modo de permissão a qualquer momento.",
  "mode.yoloConfirmation.title": "Ativar acesso total?",
  "model.capability.vision": "Visão",
  "modelSelection.invalidated.fallback":
    "A seleção de modelo anterior não está mais disponível. Alteramos para o padrão atual; revise antes de continuar.",
  "modelSelection.invalidated.reselect":
    "A seleção de modelo anterior não está mais disponível. Escolha um modelo novamente.",
  "modelTrajectory.attempt": "Tentativa {attempt}",
  "modelTrajectory.close": "Fechar",
  "modelTrajectory.collapse": "Recolher",
  "modelTrajectory.collapseAll": "Recolher tudo",
  "modelTrajectory.collapseContent": "Recolher",
  "modelTrajectory.copyContent": "Copiar conteúdo",
  "modelTrajectory.customExpansion": "Expansão personalizada",
  "modelTrajectory.empty":
    "Nenhuma chamada de modelo registrada (somente o Quin Agent grava model-io)",
  "modelTrajectory.error": "Falha ao carregar a trajetória",
  "modelTrajectory.expand": "Expandir",
  "modelTrajectory.expandAll": "Expandir tudo",
  "modelTrajectory.finish.contentFilter": "Conteúdo filtrado",
  "modelTrajectory.finish.length": "Limite de tamanho",
  "modelTrajectory.finish.stop": "Concluído",
  "modelTrajectory.finish.toolCalls": "Chamada de ferramenta",
  "modelTrajectory.inputSection": "Entrada",
  "modelTrajectory.loading": "Carregando trajetória…",
  "modelTrajectory.message": "Mensagem",
  "modelTrajectory.openSourceDirectory": "Abrir pasta de origem",
  "modelTrajectory.outputSection": "Saída",
  "modelTrajectory.reasoning": "Raciocínio",
  "modelTrajectory.refresh": "Atualizar",
  "modelTrajectory.role.assistant": "Assistente",
  "modelTrajectory.role.system": "Sistema",
  "modelTrajectory.role.tool": "Resultado da ferramenta",
  "modelTrajectory.role.user": "Usuário",
  "modelTrajectory.search": "Pesquisar trajetória",
  "modelTrajectory.searchClose": "Fechar pesquisa",
  "modelTrajectory.searchNext": "Próxima correspondência",
  "modelTrajectory.searchPlaceholder": "Pesquisar conteúdo da trajetória…",
  "modelTrajectory.searchPrevious": "Correspondência anterior",
  "modelTrajectory.showAll": "Expandir",
  "modelTrajectory.source.compact": "Compactação",
  "modelTrajectory.source.main": "Sessão principal",
  "modelTrajectory.source.promptEnhance": "Aprimoramento de prompt",
  "modelTrajectory.source.sessionTitle": "Geração de título",
  "modelTrajectory.source.sidecar": "Sidecar",
  "modelTrajectory.source.subagent": "Subagente",
  "modelTrajectory.source.targetCompletion": "Verificação de objetivo",
  "modelTrajectory.source.unknown": "Origem desconhecida",
  "modelTrajectory.summaryCalls": "{count} chamadas",
  "modelTrajectory.summaryTokens": "Uso total de tokens",
  "modelTrajectory.title": "Trajetória do modelo",
  "modelTrajectory.toolCall": "Chamada de ferramenta",
  "modelTrajectory.toolId": "ID",
  "modelTrajectory.toolInput": "Entrada",
  "modelTrajectory.toolOutput": "Saída",
  "modelTrajectory.toolResult": "Resultado da ferramenta",
  "modelTrajectory.truncatedNotice":
    "Registros demais; exibindo as chamadas mais recentes",
  "modelTrajectory.usage.input": "entrada {count}",
  "modelTrajectory.usage.output": "saída {count}",
  "newTab.filesPlaceholder": "Pesquisar arquivos",
  "newTab.loading": "Pesquisando arquivos…",
  "newTab.noRecent": "Nenhum site aberto recentemente",
  "newTab.noResults": "Nenhum resultado",
  "newTab.open": "Abrir",
  "newTab.openWebsite": "Abrir site",
  "newTab.recent": "Abertos recentemente",
  "newTab.remove": "Remover dos recentes",
  "newTab.results": "Resultados da pesquisa",
  "newTab.retry": "Tentar de novo",
  "newTab.searchError": "Não foi possível pesquisar arquivos",
  "newTab.searchPlaceholder": "Pesquise arquivos ou digite uma URL",
  "newTab.showLess": "Mostrar menos",
  "newTab.showMore": "Mostrar mais",
  "newTab.unavailable": "Indisponível neste ambiente",
  "notification.command": "Comando: {command}",
  "notification.completed": "Tarefa concluída",
  "notification.completedBody": "Tarefa concluída",
  "notification.error": "Ocorreu um erro na tarefa",
  "notification.file": "Arquivo: {paths}",
  "notification.inputRequired": "Sua resposta é necessária",
  "notification.permissionRequired": "Sua confirmação é necessária",
  "notification.planApprovalBody": "Revise o plano para continuar.",
  "notification.planApprovalRequired": "Plano aguardando aprovação",
  "notification.taskWaiting": "Tarefa aguardando sua confirmação",
  "notification.taskWithTitle": "Tarefa: {title}",
  "occupationOnboarding.accounting": "Contabilidade / Auditoria / Impostos",
  "occupationOnboarding.back": "Voltar",
  "occupationOnboarding.coding": "Modo programação",
  "occupationOnboarding.codingDescription":
    "Quero ver o código, a saída dos comandos e os detalhes das alterações durante todo o processo de desenvolvimento.",
  "occupationOnboarding.continue": "Avançar",
  "occupationOnboarding.creator": "Mídia / Criação de conteúdo",
  "occupationOnboarding.description":
    "Escolha a opção mais próxima do seu trabalho diário.",
  "occupationOnboarding.design": "UI / UX / Design visual",
  "occupationOnboarding.developer": "Software / Dados / IA",
  "occupationOnboarding.error": "Falha ao salvar. Tente novamente.",
  "occupationOnboarding.finance": "Finanças / Contabilidade / Consultoria",
  "occupationOnboarding.heroDescription":
    "Alcance objetivos complexos com vários agentes.\nMantenha o controle, onde quer que você esteja.",
  "occupationOnboarding.heroTitle": "Simples, rápido e pronto para a vibe!",
  "occupationOnboarding.independent": "Empreendedorismo / Freelancer / OPC",
  "occupationOnboarding.infrastructure": "QA / Operações / Segurança",
  "occupationOnboarding.legal": "Jurídico / Administrativo / RH",
  "occupationOnboarding.marketing": "Marketing / Marca / RP",
  "occupationOnboarding.memory": "Ativar memória do espaço de trabalho",
  "occupationOnboarding.memoryDescription":
    "Permita que o Quin lembre suas preferências e o contexto do seu trabalho.",
  "occupationOnboarding.migration": "Migrar conversas",
  "occupationOnboarding.migrationDescription":
    "Migrar o histórico de conversas do Claude Code",
  "occupationOnboarding.modeDescription":
    "Como você gostaria que o Quin mostrasse o trabalho?",
  "occupationOnboarding.modeTitle": "Escolha seu modo de interface",
  "occupationOnboarding.office": "Profissional de escritório",
  "occupationOnboarding.officeMode": "Modo escritório",
  "occupationOnboarding.officeModeDescription":
    "Foco no progresso e nos resultados das tarefas, sem precisar ver código, saída de comandos ou outros detalhes técnicos.",
  "occupationOnboarding.operations":
    "Operações / Comércio / Atendimento ao cliente",
  "occupationOnboarding.other": "Outras profissões",
  "occupationOnboarding.preferences": "Personalize seu assistente de trabalho",
  "occupationOnboarding.preferencesDescription":
    "Escolha quais recursos ativar.",
  "occupationOnboarding.product": "Produto / Projetos / Soluções",
  "occupationOnboarding.saving": "Salvando…",
  "occupationOnboarding.skip": "Pular",
  "occupationOnboarding.start": "Começar",
  "occupationOnboarding.stepMode": "Modo de interface",
  "occupationOnboarding.stepPreferences": "Preferências",
  "occupationOnboarding.stepRole": "Seu trabalho",
  "occupationOnboarding.student": "Estudantes / Ensino / Pesquisa",
  "occupationOnboarding.suggestions": "Ativar sugestões proativas de tarefas",
  "occupationOnboarding.suggestionsDescription":
    "Mostrar sugestões em novas conversas. Clique para preencher o campo de mensagem.",
  "occupationOnboarding.suggestionsHeading": "Tarefas sugeridas",
  "occupationOnboarding.title": "O que você faz?",
  "offPeak.action.cancel": "Cancelar tarefa",
  "offPeak.action.continue": "Continuar",
  "offPeak.action.continueHint":
    "Se a senha da fila tiver expirado, Continuar recoloca a tarefa no fim da fila.",
  "offPeak.action.pause": "Pausar",
  "offPeak.action.pauseHint":
    "Tarefas pausadas por mais tempo que o limite de espera da fila serão colocadas de volta na fila",
  "offPeak.badge.pausedPosition": "#{position} Pausada",
  "offPeak.badge.queuePosition": "#{position} na fila",
  "offPeak.boundSession.hint":
    "Executa nessa sessão; interromper a sessão durante a execução cancela a tarefa.",
  "offPeak.boundSession.label": "Executa em: {title}",
  "offPeak.cancel.description":
    '"{title}" deixará de ser executada. Os arquivos já alterados serão mantidos.',
  "offPeak.cancel.title": "Cancelar tarefa de horário ocioso?",
  "offPeak.chatCreated.boundHint": "Executa nesta sessão",
  "offPeak.chatCreated.defaultTitle": "Tarefa em horário ocioso",
  "offPeak.chatCreated.open": "Ir para tarefas em horário ocioso",
  "offPeak.chatCreated.queued": "Na fila para processamento em horário ocioso",
  "offPeak.chatCreated.queuedAt": "#{position} na fila",
  "offPeak.create.availabilityUnavailable":
    "Não foi possível verificar a disponibilidade. Atualize e tente novamente.",
  "offPeak.create.codingPlanOnly": "Somente para usuários do Coding Plan",
  "offPeak.create.codingPlanToast":
    "As tarefas de horário ocioso estão disponíveis apenas para assinantes do Coding Plan.",
  "offPeak.create.defaultTitle": "Sem título",
  "offPeak.create.limitReachedAt":
    "Limite gratuito atingido. Você poderá criar outra tarefa em {time}.",
  "offPeak.create.remaining.hours": "{hours} h",
  "offPeak.create.remaining.hoursMinutes": "{hours} h {minutes} min",
  "offPeak.create.remaining.lessThanMinute": "menos de 1 min",
  "offPeak.create.remaining.minutes": "{minutes} min",
  "offPeak.create.submit": "Criar tarefa de horário ocioso",
  "offPeak.create.subtitle":
    "Configure as instruções e como esta tarefa é executada no horário ocioso.",
  "offPeak.create.title": "Nova tarefa de horário ocioso",
  "offPeak.createButton": "Criar tarefa de horário ocioso",
  "offPeak.delete.confirm": "Excluir tarefa de horário ocioso",
  "offPeak.delete.description":
    "Esta ação não pode ser desfeita. Se a tarefa estiver na fila ou em execução, ela será interrompida imediatamente.",
  "offPeak.delete.title": "Excluir esta tarefa de horário ocioso?",
  "offPeak.discard.confirm": "Descartar",
  "offPeak.discard.description":
    "Suas alterações na tarefa de horário ocioso atual serão perdidas.",
  "offPeak.discard.title": "Descartar rascunho da tarefa de horário ocioso?",
  "offPeak.edit.peakHoursWarning":
    "Esta tarefa é executada em horário de pico, o que pode causar erros.",
  "offPeak.edit.save": "Salvar",
  "offPeak.edit.subtitle":
    "Atualize as instruções e como esta tarefa é executada no horário ocioso.",
  "offPeak.edit.title": "Editar tarefa de horário ocioso",
  "offPeak.error.generic": "Falha na operação da tarefa de horário ocioso.",
  "offPeak.error.quota":
    "Limite gratuito atingido. Tente novamente mais tarde.",
  "offPeak.error.unavailable":
    "O serviço de tarefas de horário ocioso está temporariamente indisponível. Tente novamente mais tarde.",
  "offPeak.form.fullAccessHint":
    "Altere as permissões para Acesso total para reduzir falhas na tarefa",
  "offPeak.form.instructionsLabel": "Instruções",
  "offPeak.form.instructionsPlaceholder":
    "Descreva uma tarefa que o Quin possa realizar em segundo plano, incluindo o resultado esperado e quaisquer restrições…",
  "offPeak.form.keepAwakeHint":
    "Impede a suspensão por inatividade (opção global do desktop; também disponível em Configurações → Geral).",
  "offPeak.form.keepAwakeLabel": "Manter o computador em funcionamento",
  "offPeak.form.modelLabel": "Modelo",
  "offPeak.form.permissionWarning":
    "As execuções em horário ocioso não são supervisionadas. Ações que exigem confirmação pausarão a tarefa até você responder.",
  "offPeak.form.soonestAvailable": "Primeiro horário disponível",
  "offPeak.form.titleLabel": "Título da tarefa",
  "offPeak.form.titlePlaceholder": "ex.: Refatoração noturna",
  "offPeak.goToSession": "Ir para a sessão",
  "offPeak.history.col.instructions": "Instruções",
  "offPeak.history.delete": "Excluir histórico",
  "offPeak.history.durationMinutes": "{count} min",
  "offPeak.history.empty": "Ainda não há histórico.",
  "offPeak.keepAwakeBanner":
    "Mantenha o computador ativo enquanto o Quin executa uma conversa.",
  "offPeak.list.empty":
    "Ainda não há tarefas de horário ocioso. Crie uma para executá-la fora do horário de pico sem custo adicional.",
  "offPeak.modelSelection.repairRequired":
    "A configuração do modelo precisa ser atualizada. Escolha um modelo novamente e salve.",
  "offPeak.nav.listUnavailable":
    "Falha ao carregar a lista de tarefas de horário ocioso. Atualize e tente novamente.",
  "offPeak.newTask.bannerText":
    'Novo recurso para assinantes: crie uma "Tarefa de horário ocioso" e concluiremos gratuitamente a tarefa atribuída nos períodos de capacidade computacional excedente.',
  "offPeak.newTask.bannerTipText":
    "Este recurso não consome a cota do seu plano de assinatura e está disponível exclusivamente para assinantes.",
  "offPeak.newTask.carousel.goToSlide":
    "Ir para o modelo de tarefa de horário ocioso {index}",
  "offPeak.newTask.template.customize.description":
    "Ignore o modelo e diga diretamente o que você quer fazer.",
  "offPeak.newTask.template.customize.title": "Personalizar",
  "offPeak.notify.completed.body": '"{title}" foi concluída com sucesso.',
  "offPeak.notify.completed.title": "Tarefa de horário ocioso concluída",
  "offPeak.notify.failed.body": '"{title}" foi interrompida por um erro.',
  "offPeak.notify.failed.title": "Falha na tarefa de horário ocioso",
  "offPeak.sectionTitle": "Tarefas de horário ocioso",
  "offPeak.sidebar.groupTitle": "Tarefas de horário ocioso",
  "offPeak.status.cancelled": "Cancelada",
  "offPeak.status.completed": "Concluída",
  "offPeak.status.failed": "Com falha",
  "offPeak.status.paused": "Pausada",
  "offPeak.status.queued": "Aguardando capacidade ociosa",
  "offPeak.status.running": "Em execução",
  "offPeak.tab.history": "Histórico",
  "offPeak.tab.settings": "Configurações",
  "offPeak.tabs.idle": "Tarefa de horário ocioso",
  "offPeak.tabs.scheduled": "Tarefas agendadas",
  "offPeak.templates.sectionTitle": "Modelo de tarefa de horário ocioso",
  "offPeak.thought.enabled": "Ativado",
  "offPeak.thought.high": "Alto",
  "offPeak.thought.low": "Baixo",
  "offPeak.thought.max": "Máximo",
  "offPeak.thought.nothink": "Sem raciocínio",
  "offPeak.thought.off": "Desativado",
  "onboarding.action.beginMigration": "Iniciar migração",
  "onboarding.action.continue": "Continuar",
  "onboarding.agentSettings.categoryToggleAllAria":
    "Selecionar ou limpar {category} de todos os agentes",
  "onboarding.agentSettings.empty":
    "Nada para importar no momento. Verifique novamente ou continue sem migrar.",
  "onboarding.agentSettings.providersToggleAllAria":
    "Selecionar ou limpar provedores de todos os agentes",
  "onboarding.agentsFile.confirmAction": "Substituir e migrar",
  "onboarding.agentsFile.confirmDescription":
    "O Quin copiará {source} para {target}.\nSe o arquivo de destino já existir, a configuração AGENTS padrão do Quin será substituída.",
  "onboarding.agentsFile.confirmTitle": "Substituir o AGENTS.md padrão?",
  "onboarding.agentsFile.copyTitle": "Copiar CLAUDE.md para AGENTS.md",
  "onboarding.agentsFile.error":
    "Não foi possível verificar o status de migração do AGENTS.md: {error}",
  "onboarding.agentsFile.loading": "Verificando...",
  "onboarding.agentsFile.missingSource":
    "Não foi possível encontrar ~/.claude/CLAUDE.md, portanto a memória de usuário do Claude não pode ser migrada.",
  "onboarding.agentsFile.sourceLabel": "Origem",
  "onboarding.agentsFile.targetLabel": "Destino",
  "onboarding.dialog.description": "Escolha como começar sua primeira sessão.",
  "onboarding.dialog.title": "Boas-vindas ao Quin Work",
  "onboarding.entry.back": "Voltar",
  "onboarding.entry.baseUrl": "Endereço da empresa",
  "onboarding.entry.baseUrlPlaceholder": "https://team.example.com",
  "onboarding.entry.brandSubtitle":
    "Espaço de trabalho de agentes para empresas",
  "onboarding.entry.credentialHint":
    "As credenciais são usadas apenas para esta instância da empresa; a senha não é armazenada neste dispositivo.",
  "onboarding.entry.description":
    "O modo pessoal funciona inteiramente neste dispositivo. O modo empresa se conecta ao serviço da sua companhia e segue as políticas do administrador.",
  "onboarding.entry.enterprise": "Empresa",
  "onboarding.entry.enterpriseDescription":
    "Conecte-se ao serviço da sua companhia para contas, conhecimento, habilidades e colaboração em equipe.",
  "onboarding.entry.enterpriseFormDescription":
    "Informe o endereço do serviço e os dados da conta fornecidos pela sua companhia.",
  "onboarding.entry.enterpriseTitle": "Conectar à empresa",
  "onboarding.entry.eyebrow": "Primeira execução",
  "onboarding.entry.hidePassword": "Ocultar senha",
  "onboarding.entry.invalidCredentials": "A conta ou a senha estão incorretas.",
  "onboarding.entry.invalidUrl":
    "Informe um endereço de empresa válido com http:// ou https://.",
  "onboarding.entry.loggingIn": "Conectando…",
  "onboarding.entry.login": "Entrar no espaço de trabalho",
  "onboarding.entry.password": "Senha",
  "onboarding.entry.passwordPlaceholder": "Informe a senha da sua companhia",
  "onboarding.entry.personal": "Pessoal",
  "onboarding.entry.personalDescription":
    "Não precisa de conta da empresa. Espaços de trabalho, sessões e configurações de modelo ficam neste dispositivo.",
  "onboarding.entry.privacyHint":
    "Arquivos e sessões pessoais ficam neste dispositivo. Só há requisições de rede quando você usa um recurso na nuvem.",
  "onboarding.entry.rateLimited": "Tentativas demais. Tente mais tarde.",
  "onboarding.entry.required":
    "Informe o endereço da empresa, a conta e a senha.",
  "onboarding.entry.showPassword": "Mostrar senha",
  "onboarding.entry.title": "Escolha como trabalhar",
  "onboarding.entry.unreachable":
    "Não foi possível alcançar o serviço da empresa. Verifique o endereço e a rede.",
  "onboarding.entry.username": "Conta",
  "onboarding.entry.usernamePlaceholder": "E-mail ou nome de usuário",
  "onboarding.finish.currentAgentsFile": "Migrando AGENTS.md",
  "onboarding.finish.currentSettings": "Importando configurações de agentes",
  "onboarding.finish.currentWorkspace": "Migrando sessões de {workspace}",
  "onboarding.finish.done": "Migração concluída",
  "onboarding.finish.ready": "Revise o que foi importado antes de continuar.",
  "onboarding.finish.summary.agentsFile": "AGENTS.md",
  "onboarding.finish.summary.label.failed": "Com falha",
  "onboarding.finish.summary.label.imported": "Importados",
  "onboarding.finish.summary.label.skipped": "Ignorados",
  "onboarding.finish.summary.sessions": "Migração de sessões",
  "onboarding.finish.summary.sessions.detail":
    "Importados: {imported}, ignorados: {skipped}, com falha: {failed}.",
  "onboarding.finish.summary.settings": "Importação de configurações",
  "onboarding.finish.summary.settings.detail":
    "Importados: {imported}, ignorados: {skipped}, com falha: {failed}.",
  "onboarding.footer.helper":
    "Pule a qualquer momento e retome a migração mais tarde em Configurações.",
  "onboarding.footer.selection": "{count} itens selecionados",
  "onboarding.footer.workspaceSelection":
    "{count} espaços de trabalho selecionados",
  "onboarding.migration.confirmCloseConfirm": "Fechar mesmo assim",
  "onboarding.migration.confirmCloseDescription":
    "A migração do histórico ainda está em andamento. Fechar agora interromperá o fluxo de importação atual. Fechar mesmo assim?",
  "onboarding.migration.confirmCloseTitle": "Migração ainda em andamento",
  "onboarding.migration.progress": "Migrando... {progress}%",
  "onboarding.migration.ready": "Preparando plano de migração...",
  "onboarding.sessions.chooseWorkspace": "Escolher espaço de trabalho",
  "onboarding.sessions.count": "{count} sessões",
  "onboarding.sessions.empty":
    "Nenhum espaço de trabalho ainda. Verifique o histórico local e escolha os espaços de trabalho a migrar.",
  "onboarding.sessions.unlimited": "Ilimitado",
  "onboarding.step.agentSettings": "Configurações de agentes",
  "onboarding.step.agentsFile": "AGENTS.md",
  "onboarding.step.commandsImport": "Comandos",
  "onboarding.step.legacyImport": "Importar dados antigos",
  "onboarding.step.mcpImport": "Servidores MCP",
  "onboarding.step.migration": "Migração",
  "onboarding.step.pluginsImport": "Plugins",
  "onboarding.step.session": "Sessões",
  "onboarding.step.skillsImport": "Skills",
  "onboarding.stepDescription.agentSettings":
    "Escolha de quais agentes trazer os provedores.",
  "onboarding.stepDescription.commandsImport":
    "Importe os comandos selecionados de agentes externos antes da migração final.",
  "onboarding.stepDescription.legacyImport":
    "Antes da migração final, copie de uma vez as sessões, o índice de tarefas, as habilidades, os fluxos de trabalho e as memórias do diretório de dados antigo.",
  "onboarding.stepDescription.mcpImport":
    "Importe as definições de servidores MCP selecionadas das configurações de agentes externos.",
  "onboarding.stepDescription.migration":
    "Inicie a migração e aguarde enquanto o Quin importa suas seleções.",
  "onboarding.stepDescription.pluginsImport":
    "Importe os plugins selecionados de agentes externos antes da migração final.",
  "onboarding.stepDescription.session":
    "Revise o que encontramos e escolha as sessões e os espaços de trabalho a migrar.",
  "onboarding.stepDescription.skillsImport":
    "Importe as skills selecionadas de agentes externos antes da migração final.",
  "onboarding.welcome.eyebrow": "Configuração inicial",
  "onboarding.welcome.helper":
    "Importe agora as configurações de ferramentas que você já tem, ou pule e faça isso depois em Configurações.",
  "onboarding.welcome.migrate": "Guia de migração",
  "onboarding.welcome.start": "Começar com o Quin Work",
  "onboarding.welcome.title": "Boas-vindas ao Quin Work",
  "onboarding.wizard.label": "Guia de migração",
  "personalization.customInstructions": "Instruções personalizadas",
  "personalization.customInstructions.description":
    "Defina algumas regras para o Quin Work — aplicadas a todas as tarefas",
  "personalization.customInstructions.placeholder":
    "ex.: comece pela conclusão…",
  "personalization.customInstructions.placeholderLabel":
    "Instruções personalizadas",
  "personalization.greeting": "Carregando saudação",
  "personalization.greeting.placeholder":
    "Uma frase amigável enquanto a conversa carrega",
  "personalization.identity": "Nome e identidade",
  "personalization.identity.description":
    "Como o Quin Work se dirige a você e qual é o nome dele",
  "personalization.longTermMemory": "Memória de longo prazo do Quin Work",
  "personalization.longTermMemory.placeholder": "Vazio — clique para editar",
  "personalization.persona": "Persona do Quin Work",
  "personalization.persona.placeholder":
    "Descreva a personalidade e o caráter do Quin Work…",
  "personalization.replyStyle": "Estilo de resposta",
  "personalization.replyStyle.description":
    "Escolha o tom padrão das respostas do Quin Work",
  "personalization.style.blunt": "Direto",
  "personalization.style.blunt.hint": "Conciso, sem enrolação, direto ao ponto",
  "personalization.style.coaching": "Orientador",
  "personalization.style.coaching.hint": "Guia o raciocínio com perguntas",
  "personalization.style.default": "Padrão",
  "personalization.style.default.hint": "Sem estilo específico",
  "personalization.style.efficient": "Eficiente",
  "personalization.style.efficient.hint": "Menos palavras, mais informação",
  "personalization.style.friendly": "Amigável",
  "personalization.style.friendly.hint": "Caloroso, acessível e encorajador",
  "personalization.style.imaginative": "Imaginativo",
  "personalization.style.imaginative.hint": "Criativo, gosta de analogias",
  "personalization.style.professional": "Profissional",
  "personalization.style.professional.hint": "Claro, preciso e confiável",
  "personalization.style.sarcastic": "Sarcástico",
  "personalization.style.sarcastic.hint": "Humor afiado, nunca ofensivo",
  "planTool.guidance.enterMode": "Modo Plano ativado",
  "planTool.panel.badge": "Painel do plano",
  "planTool.panel.collapse": "Recolher plano",
  "planTool.panel.copied": "Plano copiado",
  "planTool.panel.copy": "Copiar plano",
  "planTool.panel.currentMode": "Modo {mode}",
  "planTool.panel.empty": "Ainda não há etapas estruturadas.",
  "planTool.panel.expand": "Expandir plano",
  "planTool.panel.modeActions": "Alternar modo",
  "planTool.panel.modeSwitchFailed": "Falha ao alternar o modo: {message}",
  "planTool.panel.open": "Abrir plano no painel lateral",
  "planTool.panel.planTab": "Plano",
  "planTool.panel.rawTab": "Bruto",
  "planTool.panel.syncing": "Sincronizando plano…",
  "planTool.panel.viewFull": "Ver plano completo",
  "plugin.discovery.confirmTitle": "Recomendação de plugin oficial",
  "plugin.discovery.enable": "Ativar",
  "plugin.discovery.enableInWorkspace": "Ativar neste espaço de trabalho",
  "plugin.discovery.install": "Instalar",
  "plugin.discovery.installAndEnable":
    "Instalar e ativar neste espaço de trabalho",
  "plugin.discovery.official": "Marketplace oficial do Quin",
  "plugin.discovery.responseFailed":
    "Não foi possível enviar sua escolha. Tente novamente.",
  "plugin.discovery.skip": "Pular",
  "plugin.discovery.userInstall":
    "Os plugins instalados são salvos para este usuário. Ainda pode ser necessário configurá-los ou autorizá-los.",
  "plugin.discovery.workspaceEnable":
    "Ativar este plugin no espaço de trabalho atual.",
  "plugin.discovery.workspaceInstall":
    "Instala o plugin e o ativa neste espaço de trabalho. As configurações de outros espaços de trabalho não são alteradas; ainda pode ser necessário configurar ou autorizar.",
  "pluginCreator.add": "Adicionar",
  "pluginCreator.addMarketplace": "Adicionar marketplace de plugins",
  "pluginCreator.create": "Criar plugin",
  "pluginCreator.unavailable":
    "O Criador de plugins está indisponível. Verifique a conexão, depois ative ou restaure o Criador de plugins no marketplace e tente novamente.",
  "pluginUi.followUp.cancel": "Cancelar",
  "pluginUi.followUp.description":
    "Do plugin {name}. Você pode editá-la antes de enviar.",
  "pluginUi.followUp.send": "Enviar",
  "pluginUi.followUp.title": "Um plugin quer enviar uma mensagem em seu nome",
  "pluginUi.fromPlugin": "Do plugin {name}",
  "pluginUi.loadFailed": "Falha ao carregar a interface do plugin.",
  "pluginUi.loading": "Carregando interface do plugin...",
  "pluginUi.modelContext.label": "Contexto do plugin",
  "pluginUi.modelContext.remove": "Remover contexto do plugin",
  "pluginUi.openInSidePane": "Abrir no painel lateral",
  "pluginUi.openedInSidePane": "Aberto no painel lateral",
  "pluginUi.pin": "Manter expandido",
  "pluginUi.retry": "Recarregar",
  "pluginUi.unpin": "Parar de manter expandido",
  "plugins.startupTimeout.notice":
    "O carregamento de plugins expirou, então os plugins ficam desativados nesta inicialização. Reinicie o Quin Work para tentar de novo.",
  "postUpdateReleaseNotes.acknowledge": "Entendi",
  "postUpdateReleaseNotes.title": "Notas da versão",
  "preinstalledTools.agentEnabled": "Agent usa a versão pré-instalada",
  "preinstalledTools.agentEnabledDescription":
    "Desative para que o Agent use o {name} já instalado neste computador.",
  "preinstalledTools.autoInstall": "Pré-instalação automática",
  "preinstalledTools.autoInstallDescription":
    "Prepara as ferramentas em segundo plano quando o Quin é iniciado. Desativar interrompe os downloads automáticos futuros. As ferramentas já instaladas continuam disponíveis.",
  "preinstalledTools.cancel": "Cancelar download",
  "preinstalledTools.commandFailed":
    "Não foi possível concluir a operação. Tente novamente.",
  "preinstalledTools.currentInfo": "Usando a versão {current}.",
  "preinstalledTools.delete": "Excluir",
  "preinstalledTools.deleteAutoNotice":
    "Com a pré-instalação automática ativada, o Quin fará o download novamente na próxima vez que for iniciado.",
  "preinstalledTools.deleteCancel": "Cancelar",
  "preinstalledTools.deleteDescription":
    "Isso liberará cerca de {size} GB de espaço em disco.",
  "preinstalledTools.deleteNotice.python":
    "Os pacotes Python adicionados pelo Agent também serão excluídos.",
  "preinstalledTools.deleteTitle": "Excluir {name}?",
  "preinstalledTools.deletionBlocked":
    "{name} está sendo usado pelo Agent. Tente novamente mais tarde.",
  "preinstalledTools.description":
    "Estas ferramentas estão instaladas neste computador para tarefas com documentos.",
  "preinstalledTools.download": "Baixar",
  "preinstalledTools.downloadInfo": "Baixando {loaded} / {total} MB",
  "preinstalledTools.entryOutOfSync":
    "Sua configuração foi salva, mas ainda não entrou em vigor. Tente novamente.",
  "preinstalledTools.error.checksum":
    "O arquivo baixado está corrompido. Tente novamente.",
  "preinstalledTools.error.disk-space":
    "Espaço em disco insuficiente. São necessários cerca de {size} GB livres.",
  "preinstalledTools.error.extract": "Falha na extração. Tente novamente.",
  "preinstalledTools.error.interrupted":
    "Download interrompido. Tente novamente.",
  "preinstalledTools.error.network":
    "Não foi possível conectar ao servidor de download. Verifique sua rede ou as configurações de proxy.",
  "preinstalledTools.error.runtime":
    "A ferramenta não pode ser executada neste computador. Relate o problema em Ajuda → Exportar logs.",
  "preinstalledTools.error.unsupported": "Este sistema ainda não é compatível.",
  "preinstalledTools.loadFailed":
    "Não foi possível iniciar as ferramentas pré-instaladas. Reinicie o Quin e tente novamente. Se o problema persistir, relate-o em Ajuda → Exportar logs.",
  "preinstalledTools.loading": "Carregando…",
  "preinstalledTools.phase.checking":
    "Verificando se a ferramenta pode ser executada…",
  "preinstalledTools.phase.extracting": "Extraindo…",
  "preinstalledTools.phase.queued":
    "Aguardando a preparação de outras ferramentas…",
  "preinstalledTools.phase.verifying": "Verificando arquivos…",
  "preinstalledTools.purpose.libreoffice":
    "Para conversão de documentos em PDF, conversão de apresentações e recálculo de fórmulas de planilhas",
  "preinstalledTools.purpose.pandoc": "Lê o conteúdo de documentos do Word",
  "preinstalledTools.purpose.poppler":
    "Converte páginas de PDF em imagens e extrai texto",
  "preinstalledTools.purpose.python":
    "Executa scripts de plugins de documentos e fornece bibliotecas para planilhas, Word e PDF",
  "preinstalledTools.purpose.qpdf":
    "Divide, mescla, criptografa e repara arquivos PDF",
  "preinstalledTools.readyInfo": "Versão {version} · {size} GB em uso",
  "preinstalledTools.remoteNotice":
    "Um espaço de trabalho remoto está aberto. Esta caixa de diálogo gerencia este computador e não instala ferramentas no dispositivo remoto.",
  "preinstalledTools.retry": "Tentar novamente",
  "preinstalledTools.sizeInfo":
    "Cerca de {download} MB para download; {installed} GB após a instalação",
  "preinstalledTools.status.failed": "Falha na preparação",
  "preinstalledTools.status.not-installed": "Não instalado",
  "preinstalledTools.status.preparing": "Preparando",
  "preinstalledTools.status.ready": "Pronto",
  "preinstalledTools.status.update-available": "Atualização disponível",
  "preinstalledTools.title": "Ferramentas pré-instaladas",
  "preinstalledTools.unavailable":
    "Esta versão ainda não oferece esta ferramenta.",
  "preinstalledTools.update": "Atualizar",
  "preinstalledTools.updateInfo":
    "Usando a versão {current}. A versão {version} requer cerca de {download} MB para download e {installed} GB após a instalação.",
  "preview.image.actions": "Ações da imagem",
  "preview.image.addFailed":
    "Não foi possível adicionar a imagem. Abra primeiro um chat editável neste espaço de trabalho.",
  "preview.image.added": "Adicionada ao chat",
  "preview.image.annotate": "Desenhar",
  "preview.image.copied": "Imagem copiada",
  "preview.image.copy": "Copiar imagem",
  "preview.image.copyFailed":
    "Não foi possível copiar a imagem. Verifique o acesso à área de transferência e tente novamente.",
  "preview.image.resetZoom": "Redefinir zoom",
  "project.actions": "Ações do projeto",
  "project.add": "Adicionar",
  "project.addFolder": "Adicionar pasta ao projeto",
  "project.addHost": "Adicionar conexão",
  "project.addRemoteDevice": "Adicionar dispositivo remoto…",
  "project.addRemoteProject": "Adicionar projeto remoto",
  "project.addSourceFolder": "Adicionar pasta",
  "project.archived": "Arquivados",
  "project.back": "Voltar",
  "project.backToCreate": "Voltar para novo projeto",
  "project.browse": "Escolher pasta",
  "project.browseHint": "O Quin pode ler e editar estas pastas",
  "project.cancel": "Cancelar",
  "project.collapseAll": "Recolher todos os projetos",
  "project.connect": "Conectar",
  "project.connectAndBrowse": "Conectar e escolher pasta",
  "project.connectAndBrowseHint":
    "Status do dispositivo: {status}. O Quin se conecta primeiro.",
  "project.connectionUnavailable":
    "Este dispositivo está indisponível. Reconecte-o nas configurações.",
  "project.create": "Criar projeto",
  "project.createTask": "Nova tarefa",
  "project.delete": "Excluir projeto",
  "project.description":
    "Agrupe pastas no mesmo host. As tarefas existentes mantêm seu diretório de trabalho.",
  "project.device": "Dispositivo",
  "project.deviceSettings": "Configurações do dispositivo remoto",
  "project.deviceStatus.connecting": "Conectando",
  "project.deviceStatus.failed": "Falhou",
  "project.deviceStatus.offline": "Offline",
  "project.deviceStatus.online": "Online",
  "project.deviceStatus.pending": "Requer atenção",
  "project.edit": "Editar projeto",
  "project.gitChanges": "Alterações",
  "project.existingOnDeviceAction": "Adicionar à barra lateral",
  "project.existingOnDeviceHint": "Já tem projetos neste dispositivo?",
  "project.expandAll": "Expandir todos os projetos",
  "project.folderPath": "Caminho da pasta",
  "project.folders": "Pastas de origem",
  "project.hasUnread": "O projeto tem tarefas não lidas",
  "project.hostRemoved":
    "Este dispositivo foi removido da lista de projetos. Selecione um dispositivo novamente.",
  "project.legacySingleRoot": "Pasta única",
  "project.legacyUpgradeRequired":
    "Atualize o servidor para criar e editar projetos",
  "project.local": "Local",
  "project.localDescription":
    "Edite, execute e teste arquivos no seu computador",
  "project.manual": "Ordem dos projetos",
  "project.name": "Nome do projeto",
  "project.new": "Novo projeto",
  "project.next": "Avançar",
  "project.noExistingProjects": "Nenhum projeto existente neste dispositivo",
  "project.noFolders": "Nenhuma pasta de origem neste projeto",
  "project.offline": "Offline",
  "project.pin": "Fixar",
  "project.primary": "Pasta principal",
  "project.primaryBadge": "Principal",
  "project.primaryRootMissing":
    "A pasta principal deste projeto foi excluída ou movida",
  "project.primaryRootUnavailable":
    "Não é possível acessar a pasta principal deste projeto",
  "project.projectOrder": "Ordem dos projetos",
  "project.projects": "Projetos",
  "project.recent": "Atividade recente",
  "project.remote": "Remoto",
  "project.remoteDescription": "Escolha pastas em um computador conectado",
  "project.removeEntry": "Remover deste dispositivo",
  "project.removeFolder": "Remover pasta",
  "project.removeHost": "Remover conexão",
  "project.restore": "Restaurar projeto",
  "project.restoreDescription":
    "Um projeto excluído, {name}, usa as mesmas pastas. Restaurá-lo?",
  "project.save": "Salvar",
  "project.selectHost": "Escolha uma conexão remota",
  "project.setPrimary": "Definir como principal",
  "project.showMore": "Mostrar mais",
  "project.sidebarDataSourceMissing":
    "O plano de dados do projeto ainda não está conectado",
  "project.sort": "Ordenar projetos",
  "project.switchDevice": "Trocar de dispositivo?",
  "project.switchDeviceDescription":
    "As pastas selecionadas serão limpas. O nome do projeto será mantido.",
  "project.taskOrder": "Ordem das tarefas",
  "project.tasks": "Tarefas",
  "project.thisComputer": "Este computador",
  "project.timeline": "Linha do tempo",
  "project.trustFolderTitle": "Confiar nesta pasta?",
  "project.trustFoldersAndCreate": "Confiar nas pastas e criar",
  "project.trustFoldersAndRestore": "Confiar nas pastas e restaurar",
  "project.trustFoldersDescription":
    "O Quin pode ler e editar arquivos nestas pastas e executar comandos dentro das suas configurações de permissão atuais. Continue somente se você confiar em todas as pastas listadas.",
  "project.trustFoldersTitle": "Confiar nestas pastas?",
  "project.type": "Tipo de projeto",
  "project.unpin": "Desafixar",
  "project.unresolved": "Selecione um projeto",
  "project.view": "Filtrar visualização",
  "project.viewByProject": "Por projeto",
  "project.viewRecentlyUpdated": "Atualizados recentemente",
  "project.viewUnread": "Não lidas",
  "project.worktrees": "Worktrees",
  "projectManagement.clearSearch": "Limpar pesquisa",
  "projectManagement.clearSelection": "Limpar",
  "projectManagement.column.device": "Dispositivo",
  "projectManagement.column.lastActive": "Última atividade",
  "projectManagement.column.project": "Projeto",
  "projectManagement.column.sessions": "Sessões",
  "projectManagement.confirm.cancel": "Cancelar",
  "projectManagement.confirm.data.calculating": "Calculando…",
  "projectManagement.confirm.data.checkpoints": "Checkpoints de arquivos",
  "projectManagement.confirm.data.confirm": "Remover e excluir {size}",
  "projectManagement.confirm.data.description":
    "Eles saem da barra lateral e do seletor de projetos. As {sessions} dos {count} projetos neste computador são excluídas com seus arquivos. As pastas no disco não são alteradas.",
  "projectManagement.confirm.data.descriptionOne":
    "Ele sai da barra lateral e do seletor de projetos. As {sessions} do projeto neste computador são excluídas com seus arquivos. A pasta no disco não é alterada.",
  "projectManagement.confirm.data.memory": "Memória",
  "projectManagement.confirm.data.noRestore":
    "Os {count} projetos neste computador não poderão ser restaurados depois.",
  "projectManagement.confirm.data.noRestoreOne":
    "O projeto neste computador não poderá ser restaurado depois.",
  "projectManagement.confirm.data.notDeleted":
    "Não serão excluídos: suas pastas e os logs do app.",
  "projectManagement.confirm.data.notDeletedRemote":
    "Não serão excluídos: suas pastas, os logs do app e os dados em {devices}.",
  "projectManagement.confirm.data.note":
    "Sessões, arquivos de sessão, checkpoints e memória dos {count} projetos neste computador.",
  "projectManagement.confirm.data.noteOne":
    "Sessões, arquivos de sessão, checkpoints e memória do projeto neste computador.",
  "projectManagement.confirm.data.option":
    "Excluir também os dados do Quin deles",
  "projectManagement.confirm.data.optionOne":
    "Excluir também os dados do Quin dele",
  "projectManagement.confirm.data.sessions": "{count} sessões e seus arquivos",
  "projectManagement.confirm.data.sessionsOne": "1 sessão e seus arquivos",
  "projectManagement.confirm.data.title":
    "Remover {count} projetos e excluir os dados deles?",
  "projectManagement.confirm.data.titleOne":
    "Remover 1 projeto e excluir os dados dele?",
  "projectManagement.confirm.data.type": "Digite {word} para confirmar",
  "projectManagement.confirm.data.word": "excluir",
  "projectManagement.confirm.description":
    "Eles saem da barra lateral e do seletor de projetos. As sessões deles ({sessions}) continuam em Recentes e na pesquisa. As pastas no disco não são alteradas.",
  "projectManagement.confirm.descriptionOne":
    "Ele sai da barra lateral e do seletor de projetos. As sessões dele ({sessions}) continuam em Recentes e na pesquisa. A pasta no disco não é alterada.",
  "projectManagement.confirm.remoteNote":
    "Removidos apenas deste computador. Eles continuam em {device} para os outros clientes.",
  "projectManagement.confirm.remoteNoteOne":
    "Removido apenas deste computador. Ele continua em {device} para os outros clientes.",
  "projectManagement.confirm.restoreLocal":
    "Os projetos deste computador podem ser restaurados depois em Projetos removidos, nesta página.",
  "projectManagement.confirm.restoreRemote":
    "Para recuperar um projeto remoto depois, adicione-o novamente a partir do dispositivo dele.",
  "projectManagement.confirm.title": "Remover {count} projetos?",
  "projectManagement.confirm.titleOne": "Remover 1 projeto?",
  "projectManagement.data.deletedToast":
    "Dados de {count} projetos excluídos · {size} liberados",
  "projectManagement.data.deletedToastOne":
    "Dados de 1 projeto excluídos · {size} liberados",
  "projectManagement.data.progress": "Excluindo dados de {count} projetos…",
  "projectManagement.data.progressAmount": "{done} de {total}",
  "projectManagement.data.progressOne": "Excluindo dados de 1 projeto…",
  "projectManagement.data.removedToast":
    "{count} projetos removidos · {size} liberados",
  "projectManagement.data.removedToastOne":
    "1 projeto removido · {size} liberados",
  "projectManagement.dismiss": "Dispensar",
  "projectManagement.empty": "Nenhum projeto ainda",
  "projectManagement.failure.purge":
    "Os dados de {count} projetos não foram excluídos: {name} — {reason}",
  "projectManagement.failure.purgeOne":
    "Os dados de 1 projeto não foram excluídos: {name} — {reason}",
  "projectManagement.failure.remove":
    "{count} projetos não foram removidos: {name} — {reason}",
  "projectManagement.failure.removeOne":
    "1 projeto não foi removido: {name} — {reason}",
  "projectManagement.failure.restore":
    "Não foi possível restaurar {name} — {reason}",
  "projectManagement.failure.restoreOne":
    "Não foi possível restaurar {name} — {reason}",
  "projectManagement.failure.undo":
    "{count} projetos não puderam ser restaurados: {name} — {reason}",
  "projectManagement.failure.undoOne":
    "1 projeto não pôde ser restaurado: {name} — {reason}",
  "projectManagement.filter.all": "Todos os projetos",
  "projectManagement.filter.unused": "Parecem não estar em uso · {count}",
  "projectManagement.filterLabel": "Mostrar",
  "projectManagement.intro":
    "Remover um projeto o tira da barra lateral e do seletor de projetos. As sessões dele continuam em Recentes e na pesquisa, e nada no disco é alterado.",
  "projectManagement.loadFailed": "Não foi possível carregar os projetos",
  "projectManagement.loading": "Carregando projetos…",
  "projectManagement.manage": "Gerenciar projetos…",
  "projectManagement.moreRoots": "Mais {count} pastas",
  "projectManagement.moreRootsOne": "Mais 1 pasta",
  "projectManagement.nav": "Gerenciamento de projetos",
  "projectManagement.never": "Nunca",
  "projectManagement.noResults": "Nenhum projeto correspondente",
  "projectManagement.noUnused":
    "Nenhum projeto parece estar fora de uso no momento",
  "projectManagement.ofShown": "de {count} exibidos",
  "projectManagement.offline": "Dispositivo offline",
  "projectManagement.pinned": "Fixado",
  "projectManagement.projectsCount": "{count} projetos",
  "projectManagement.projectsCountOne": "1 projeto",
  "projectManagement.reason.empty": "Sem sessões",
  "projectManagement.reason.idle": "Inativo há {months} meses",
  "projectManagement.reason.missing": "Pasta ausente",
  "projectManagement.removeOne": "Remover…",
  "projectManagement.removeSelected": "Remover {count} projetos",
  "projectManagement.removeSelectedOne": "Remover 1 projeto",
  "projectManagement.removed.title": "Projetos removidos",
  "projectManagement.removed.when": "Removido {time}",
  "projectManagement.removedToast": "{count} projetos removidos",
  "projectManagement.removedToastOne": "1 projeto removido",
  "projectManagement.restore": "Restaurar",
  "projectManagement.restoredToast": "{count} projetos restaurados",
  "projectManagement.restoredToastOne": "1 projeto restaurado",
  "projectManagement.retry": "Tentar novamente",
  "projectManagement.review": "Revisar {count}",
  "projectManagement.rowActions": "Ações para {name}",
  "projectManagement.search": "Pesquisar projetos, pastas ou dispositivos",
  "projectManagement.selectAll": "Selecionar tudo",
  "projectManagement.selectProject": "Selecionar {name}",
  "projectManagement.selected": "{count} selecionados",
  "projectManagement.sessionsCount": "{count} sessões",
  "projectManagement.sessionsCountOne": "1 sessão",
  "projectManagement.showMore": "Mostrar mais {count}",
  "projectManagement.sort.lastActive": "Última atividade",
  "projectManagement.sort.name": "Nome",
  "projectManagement.sort.sessions": "Sessões",
  "projectManagement.sortLabel": "Ordenar por",
  "projectManagement.suggestion.empty": "{count} sem sessões",
  "projectManagement.suggestion.emptyOne": "1 sem sessões",
  "projectManagement.suggestion.idle": "{count} inativos há mais de 90 dias",
  "projectManagement.suggestion.idleOne": "1 inativo há mais de 90 dias",
  "projectManagement.suggestion.missing": "{count} com pasta ausente",
  "projectManagement.suggestion.missingOne": "1 com pasta ausente",
  "projectManagement.suggestion.title":
    "{count} projetos parecem não estar em uso",
  "projectManagement.suggestion.titleOne": "1 projeto parece não estar em uso",
  "projectManagement.undo": "Desfazer",
  "projectManagement.unremovable": "Este projeto não pode ser removido aqui",
  "projectSelector.heroDescription":
    "Escolha um espaço de trabalho, retome de onde parou e mantenha a interface limpa.",
  "projectSelector.heroTitle": "Abra rápido. Mantenha o foco.",
  "purchase.entry.loading": "Carregando planos…",
  "purchase.entry.retry":
    "Não foi possível carregar os planos. Tentar novamente",
  "pwa.install.action": "Instalar",
  "pwa.install.description":
    "Instale como app para abri-lo pela área de trabalho e ler o que já carregou quando estiver offline.",
  "pwa.install.dismiss": "Agora não",
  "pwa.install.iosHint":
    "No Safari, toque em Compartilhar → Adicionar à Tela de Início para instalar.",
  "pwa.install.title": "Instalar o Quin Work",
  "pwa.update.action": "Recarregar",
  "pwa.update.description":
    "Recarregue para aplicar. Sua sessão atual não é perdida.",
  "pwa.update.dismiss": "Depois",
  "pwa.update.title": "Uma nova versão está disponível",
  "quickPick.command.addBrowserTab": "Adicionar aba de navegador",
  "quickPick.command.addReviewTab": "Adicionar aba de revisão",
  "quickPick.command.addTerminalTab": "Adicionar aba de terminal",
  "quickPick.command.community": "Comunidade",
  "quickPick.command.feedback": "Feedback",
  "quickPick.command.find": "Localizar tarefas",
  "quickPick.command.goBack": "Voltar",
  "quickPick.command.goForward": "Avançar",
  "quickPick.command.login": "Conectar",
  "quickPick.command.logout": "Desconectar",
  "quickPick.command.mcpServers": "Servidores MCP",
  "quickPick.command.myTickets": "Meu feedback",
  "quickPick.command.newTask": "Nova tarefa",
  "quickPick.command.nextConversation": "Próxima tarefa",
  "quickPick.command.openFile": "Pesquisar arquivos",
  "quickPick.command.openWorkspace": "Abrir espaço de trabalho",
  "quickPick.command.personalization": "Personalização",
  "quickPick.command.previousConversation": "Tarefa anterior",
  "quickPick.command.productDocs": "Documentação do produto",
  "quickPick.command.settings": "Configurações",
  "quickPick.command.skills": "Skills",
  "quickPick.command.switchThemeToDark": "Mudar para o tema escuro",
  "quickPick.command.switchThemeToLight": "Mudar para o tema claro",
  "quickPick.command.toggleBrowserPanel": "Mostrar/ocultar painel do navegador",
  "quickPick.command.toggleDiffPanel": "Mudar para o painel de diferenças",
  "quickPick.command.togglePreview": "Alternar pré-visualização",
  "quickPick.command.toggleSidePane": "Alternar painel",
  "quickPick.command.toggleSidebar": "Alternar barra lateral",
  "quickPick.command.toggleTerminal": "Alternar terminal",
  "quickPick.commandFailed": "Falha no comando: {error}",
  "quickPick.description":
    "Pesquise e execute os comandos disponíveis neste espaço de trabalho.",
  "quickPick.empty": "Nenhum comando correspondente.",
  "quickPick.find.description":
    "Pesquise mensagens e alterações de arquivos na tarefa atual.",
  "quickPick.find.empty.changes": "Digite para pesquisar arquivos alterados",
  "quickPick.find.empty.conversation": "Digite para pesquisar mensagens",
  "quickPick.find.next": "Próximo resultado",
  "quickPick.find.noResults.changes": "Nenhuma alteração de arquivo encontrada",
  "quickPick.find.noResults.conversation": "Nenhuma mensagem encontrada",
  "quickPick.find.placeholder.changes": "Pesquisar alterações de arquivos...",
  "quickPick.find.placeholder.conversation": "Pesquisar mensagens...",
  "quickPick.find.previous": "Resultado anterior",
  "quickPick.find.results": "{current} / {total} resultados",
  "quickPick.find.scope.changes": "Pesquisar alterações de arquivos",
  "quickPick.find.scope.conversation": "Pesquisar mensagens",
  "quickPick.find.scope.tooltip":
    "Alternar escopo da pesquisa entre mensagens/arquivos",
  "quickPick.find.title": "Localizar na tarefa",
  "quickPick.placeholder": "Digite um comando",
  "quickPick.section.app": "Aplicativo",
  "quickPick.section.chat": "Chat",
  "quickPick.section.config": "Configuração",
  "quickPick.section.configure": "Configurar",
  "quickPick.section.navigation": "Navegação",
  "quickPick.section.panel": "Painéis",
  "quickPick.section.panels": "Painéis",
  "quickPick.section.recommended": "Recomendados",
  "quickPick.section.suggested": "Sugeridos",
  "quickPick.title": "Paleta de comandos",
  "quin.error.CLAUDE_UNKNOWN_COMMAND":
    "O Claude Code não reconhece {command}. Verifique o nome do comando ou mude para um agente/skill compatível e tente de novo.",
  "quin.error.CLAUDE_UNKNOWN_COMMAND_WITH_ARGS":
    "O Claude Code não reconhece {command} (args: {args}). Verifique o nome do comando ou mude para um agente/skill compatível e tente de novo.",
  "quin.error.MEDIA_BUDGET_CURRENT_ATTACHMENT_TOO_LARGE":
    "Os anexos atuais são grandes demais para uma solicitação. Remova ou comprima anexos e tente de novo.",
  "quin.error.MEDIA_BUDGET_CURRENT_IMAGE_TOO_LARGE":
    "As imagens anexadas são grandes demais. Remova ou comprima imagens e tente de novo.",
  "quin.error.MEDIA_BUDGET_CURRENT_VIDEO_TOO_LARGE":
    "Os vídeos anexados são grandes demais. Remova ou comprima vídeos e tente de novo.",
  "quin.error.NO_ACTIVE_TASK_OWNER":
    "Não há um proprietário de tarefa ativo disponível para esta ação.",
  "quin.error.OWNER_COMMAND_FAILED":
    "O proprietário da tarefa não conseguiu concluir esta ação.",
  "quin.error.QUIN_BIGMODEL_TEAM_PLAN_MEMBER_REQUIRED":
    "O modelo atual não está disponível. Verifique se a conta atual foi adicionada à lista de membros do projeto.",
  "quin.error.QUIN_RUNTIME_MODEL_UNAVAILABLE":
    "O modelo atual não está mais disponível. Selecione um modelo disponível na lista atual para continuar.",
  "quin.error.STALE_TASK_OWNER_COMMAND":
    "Esta ação pertence a uma execução anterior e foi ignorada.",
  "quin.error.TASK_OWNED_BY_OTHER_HOST":
    "Esta tarefa já está em execução em outra visualização conectada.",
  "quin.error.modelSuspiciousEmpty":
    "O modelo não retornou conteúdo (muitas vezes por token expirado ou problemas no plano). Envie de novo.",
  "quin.error.providerBusiness.1005":
    "A cota diária do plano gratuito acabou. Faça upgrade para continuar agora ou aguarde a cota ser redefinida.",
  "quin.error.providerBusiness.1006":
    "Sua sessão de login expirou. Faça login de novo.",
  "quin.error.providerBusiness.2007":
    "O serviço upstream está temporariamente indisponível. Tente mais tarde.",
  "quin.error.providerBusiness.3001":
    "Os parâmetros da solicitação são inválidos. Verifique a entrada e tente de novo.",
  "quin.error.providerBusiness.3002":
    "Você está enviando solicitações rápido demais. Tente mais tarde.",
  "quin.error.providerBusiness.3006":
    "O modelo atual não está incluído neste plano. Mude para um modelo permitido e tente de novo.",
  "quin.error.providerBusiness.3007":
    "O gateway rejeitou a solicitação na verificação de segurança. Tente mais tarde ou fale com o suporte.",
  "quin.error.providerBusiness.3008":
    "O sistema está ocupado. Troque de modelo, faça upgrade da conta ou tente mais tarde.",
  "quin.error.providerBusiness.3009":
    "O sistema está ocupado. Troque de modelo, faça upgrade da conta ou tente mais tarde.",
  "quin.error.providerBusiness.3010":
    "O sistema está ocupado. Troque de modelo, faça upgrade da conta ou tente mais tarde.",
  "quin.error.providerBusiness.3102":
    "Esta execução ultrapassou o tempo máximo por execução. Crie uma nova tarefa em horário de menor uso para continuar.",
  "quin.error.providerBusiness.429":
    "Você está enviando solicitações rápido demais. Tente mais tarde.",
  "quin.initFailed": "Falha ao iniciar o agente de IA",
  "quin.unavailable": "Agente de IA indisponível",
  "remote.action.cancel": "Cancelar conexão",
  "remote.action.confirm-identity": "Usar como novo dispositivo",
  "remote.action.connect": "Conectar",
  "remote.action.credentials": "Inserir senha",
  "remote.action.details": "Ver detalhes",
  "remote.action.disconnect": "Desconectar",
  "remote.action.downgrade-server": "Mudar o remoto para {version}",
  "remote.action.edit-auth": "Editar senha ou chave",
  "remote.action.edit-host": "Editar host",
  "remote.action.install": "Instalar e conectar",
  "remote.action.none": "",
  "remote.action.retry": "Tentar novamente",
  "remote.action.security": "Ver informações de segurança",
  "remote.action.update-desktop": "Atualizar app para desktop",
  "remote.action.update-server": "Atualizar dispositivo remoto",
  "remote.addAndConnect": "Adicionar e conectar",
  "remote.backToConnection": "Voltar à configuração",
  "remote.background.cancel": "Cancelar conexão",
  "remote.background.continue": "Continuar",
  "remote.background.ready": "Conexão concluída",
  "remote.background.review": "Ver ou resolver",
  "remote.boundaryHint":
    "As tarefas remotas continuam em execução quando este computador está offline.",
  "remote.cancelConnection": "Cancelar conexão",
  "remote.chooseLater": "Escolher depois",
  "remote.collapseContinues":
    "A conexão continua em segundo plano quando recolhida",
  "remote.connect": "Conectar",
  "remote.connectedBanner": "Conectado a {device} · {profile} · {version}",
  "remote.connectedConfirmDescription":
    "A conexão remota está pronta, mas nenhum diretório foi aberto ainda. Se você voltar ou fechar esta janela agora, a sessão remota atual será descartada.",
  "remote.connectedConfirmTitle": "Sair desta sessão conectada?",
  "remote.connectedSummary": "Conexão pronta: {device}",
  "remote.connecting": "Conectando...",
  "remote.connectingConfirmDescription":
    "A conexão remota ainda está em andamento. Se você voltar ou fechar esta janela agora, a tentativa de conexão atual será cancelada.",
  "remote.connectingConfirmTitle": "Interromper a conexão atual?",
  "remote.connectingHint": "Conectando via {method}.",
  "remote.connectingStepDescription": "Conectando via {method}…",
  "remote.connectingStepTitle": "Estabelecer conexão",
  "remote.connectingSubtitleConnected":
    "Conectado a {device} · pronto para escolher um diretório",
  "remote.connectingSubtitleFailed":
    "Falha na conexão · tente novamente ou ajuste a configuração e tente outra vez",
  "remote.connectingSubtitleUpdating": "Atualizando o servidor remoto",
  "remote.connectionCancelled": "Cancelado",
  "remote.connectionLog": "Log de conexão",
  "remote.connectionLogEmpty": "aguardando saída da conexão...",
  "remote.connectionLogLines": "{count} linha(s)",
  "remote.connectionType": "Tipo de conexão",
  "remote.continueInBackground": "Continuar em segundo plano",
  "remote.conversation.draft": "Rascunho não enviado",
  "remote.conversation.placeholder":
    "Dispositivo desconectado. Reconecte para continuar esta conversa.",
  "remote.conversation.reconnect": "Reconectar",
  "remote.conversation.sendUnavailable":
    "Dispositivo desconectado. O envio não está disponível.",
  "remote.conversation.tasksContinue":
    "As tarefas já em execução no dispositivo continuarão.",
  "remote.conversation.unavailable": "Reconecte para continuar trabalhando.",
  "remote.copyLog": "Copiar logs",
  "remote.description":
    "Conecte-se a um espaço de trabalho remoto via SSH, Server, WSL ou Docker e escolha um diretório na janela atual.",
  "remote.deviceChat": "Conversar neste dispositivo",
  "remote.deviceConnectChat": "Conectar e conversar",
  "remote.deviceIdentify": "Conectar",
  "remote.deviceReconnect": "Conectar",
  "remote.deviceReinstall": "Reinstalar e conectar",
  "remote.deviceStepDescription":
    "Escolha uma conexão salva ou adicione uma nova.",
  "remote.deviceStepTitle": "Conectar remotamente",
  "remote.directServer": "Servidor direto",
  "remote.directory.willOpen": "{path} será aberto",
  "remote.dismissBoundaryHint": "Dispensar dica",
  "remote.downgradeConfirm": "Mudar",
  "remote.downgradeConfirmDescription":
    "O serviço remoto do Quin mudará de {current} para {version}, a mesma versão deste app para desktop. Dispositivos que ainda usam o app para desktop mais recente precisarão atualizar o remoto novamente ao se conectar. A versão mais antiga pode não exibir por completo o conteúdo gravado pela versão mais recente.",
  "remote.downgradeConfirmTitle": "Mudar o remoto para {version}?",
  "remote.downgradedHint":
    "Um app para desktop mais antigo mudou este remoto de {from} para a versão atual. O remoto só será atualizado após sua confirmação.",
  "remote.error.authentication": "Falha na autenticação SSH",
  "remote.error.authentication.reason":
    "Verifique seu nome de usuário SSH, senha ou chave privada e tente novamente.",
  "remote.error.authenticationUnsupported":
    "O servidor exige verificação adicional",
  "remote.error.authenticationUnsupported.reason":
    "Após a senha, este servidor solicita verificação adicional (por exemplo, um código de uso único). Só há suporte para login com senha, chave privada e agente SSH. Use uma chave privada.",
  "remote.error.bindCanceled":
    "A vinculação do espaço de trabalho remoto foi cancelada.",
  "remote.error.bindCanceled.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.bindSessionMissing":
    "A sessão do espaço de trabalho remoto não está mais disponível. Reconecte e tente novamente.",
  "remote.error.bindSessionMissing.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.connectionCanceled": "Conexão cancelada",
  "remote.error.connectionCanceled.reason":
    "A conexão foi cancelada. Você pode reconectar a qualquer momento.",
  "remote.error.connectionClosed": "A conexão remota foi encerrada",
  "remote.error.connectionClosed.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.connectionTimeout": "A conexão expirou",
  "remote.error.connectionTimeout.docker":
    "Tempo limite da conexão com o contêiner esgotado",
  "remote.error.connectionTimeout.docker.reason":
    "Certifique-se de que o contêiner existe e está em execução.",
  "remote.error.connectionTimeout.reason":
    "O dispositivo não respondeu a tempo. Verifique sua conexão e tente novamente.",
  "remote.error.connectionTimeout.wsl": "Tempo limite da conexão WSL esgotado",
  "remote.error.connectionTimeout.wsl.reason":
    "Certifique-se de que a distribuição está instalada e pode ser iniciada.",
  "remote.error.credentialsRequired":
    "Nenhuma credencial de senha SSH ou chave privada utilizável está disponível. Volte às configurações para adicionar uma.",
  "remote.error.credentialsRequired.reason":
    "Insira a senha ou a frase secreta da chave para esta conexão.",
  "remote.error.details": "Detalhes",
  "remote.error.downloadFailed": "Falha no download",
  "remote.error.downloadFailed.reason":
    "Não foi possível baixar o pacote de instalação. Verifique sua conexão e tente novamente.",
  "remote.error.hostKeyChanged": "A identidade do host mudou",
  "remote.error.hostKeyChanged.reason":
    "A identidade do dispositivo difere do registro salvo. Confirme com o administrador antes de atualizar seus hosts conhecidos.",
  "remote.error.hostNotFound": "Host não encontrado",
  "remote.error.hostNotFound.docker": "Contêiner não encontrado",
  "remote.error.hostNotFound.docker.reason":
    "Certifique-se de que o contêiner existe e está em execução.",
  "remote.error.hostNotFound.reason":
    "Verifique o nome do host ou tente um endereço IP.",
  "remote.error.hostNotFound.wsl": "Distribuição não encontrada",
  "remote.error.hostNotFound.wsl.reason":
    "Certifique-se de que a distribuição está instalada e pode ser iniciada.",
  "remote.error.hostUnreachable": "Não foi possível conectar ao host",
  "remote.error.hostUnreachable.docker": "Não é possível acessar o contêiner",
  "remote.error.hostUnreachable.docker.reason":
    "Certifique-se de que o contêiner existe e está em execução.",
  "remote.error.hostUnreachable.reason":
    "Verifique o endereço e a porta do dispositivo e certifique-se de que ele está em execução e acessível.",
  "remote.error.hostUnreachable.wsl":
    "Não é possível acessar a distribuição WSL",
  "remote.error.hostUnreachable.wsl.reason":
    "Certifique-se de que a distribuição está instalada e pode ser iniciada.",
  "remote.error.installFailed": "Falha na instalação remota",
  "remote.error.installFailed.docker": "Falha na instalação do contêiner",
  "remote.error.installFailed.docker.reason":
    "Verifique se o contêiner existe e está em execução.",
  "remote.error.installFailed.reason":
    "A instalação não foi concluída. Veja os detalhes e tente novamente.",
  "remote.error.installFailed.wsl": "Falha na instalação da distribuição",
  "remote.error.installFailed.wsl.reason":
    "Verifique se a distribuição está instalada e pode ser iniciada.",
  "remote.error.permissionDenied": "Permissão de gravação remota negada",
  "remote.error.permissionDenied.docker":
    "Sem permissão de gravação no contêiner",
  "remote.error.permissionDenied.docker.reason":
    "Verifique se o contêiner existe e está em execução.",
  "remote.error.permissionDenied.reason":
    "O usuário atual não pode gravar no diretório de instalação. Verifique as permissões do diretório.",
  "remote.error.permissionDenied.wsl":
    "Sem permissão de gravação na distribuição",
  "remote.error.permissionDenied.wsl.reason":
    "Verifique se a distribuição está instalada e pode ser iniciada.",
  "remote.error.platformUnsupported":
    "O sistema deste dispositivo não é compatível",
  "remote.error.platformUnsupported.reason":
    "Conexões remotas são compatíveis com Linux e macOS em x64 e arm64. No Windows, conecte-se pelo WSL ou use um dispositivo Linux.",
  "remote.error.preflightFailed": "Falha na verificação do ambiente remoto",
  "remote.error.preflightFailed.docker":
    "Falha na verificação do ambiente do contêiner",
  "remote.error.preflightFailed.docker.reason":
    "Certifique-se de que o contêiner existe e está em execução.",
  "remote.error.preflightFailed.reason":
    "O dispositivo não atende aos requisitos de instalação. Veja os detalhes.",
  "remote.error.preflightFailed.wsl":
    "Falha na verificação do ambiente da distribuição",
  "remote.error.preflightFailed.wsl.reason":
    "Certifique-se de que a distribuição está instalada e pode ser iniciada.",
  "remote.error.recoveryBudgetExhausted":
    "A recuperação automática parou após {attempt}/{limit} tentativas. Reconecte manualmente para tentar novamente.",
  "remote.error.recoveryBudgetExhausted.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.retryableHint": "Você pode tentar novamente mais tarde.",
  "remote.error.retryableHint.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.sourceServerControlUnresponsive":
    "O serviço remoto não está respondendo",
  "remote.error.sourceServerControlUnresponsive.reason":
    "O serviço remoto não respondeu à solicitação. Acesse o dispositivo para verificá-lo e tente novamente.",
  "remote.error.sourceServerDowngradeUnconfirmed":
    "O dispositivo remoto foi atualizado para uma versão mais recente. Esta operação não fez o downgrade dele.",
  "remote.error.sourceServerDowngradeUnconfirmed.reason":
    "Reconecte para ler a versão mais recente do dispositivo remoto.",
  "remote.error.sourceServerIdentityChangePending":
    "A identidade do destino da conexão mudou. Confirme se deseja usá-lo como um novo dispositivo.",
  "remote.error.sourceServerIdentityChangePending.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.sourceServerInstallRequired":
    "O dispositivo remoto não está instalado. Confirme a instalação para continuar.",
  "remote.error.sourceServerInstallRequired.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.sourceServerRunningTasks":
    "O dispositivo remoto ainda tem tarefas em execução. Aguarde a conclusão ou confirme uma atualização forçada.",
  "remote.error.sourceServerRunningTasks.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.sourceServerStopFailed": "O serviço remoto não parou",
  "remote.error.sourceServerStopFailed.reason":
    "O serviço remoto não foi encerrado corretamente. Tente novamente mais tarde ou acesse o dispositivo para verificá-lo.",
  "remote.error.sourceServerUpgradeRequired":
    "O dispositivo remoto não é compatível com esta versão do Quin Desktop e precisa ser atualizado.",
  "remote.error.sourceServerUpgradeRequired.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.spaceInsufficient": "Espaço insuficiente no dispositivo remoto",
  "remote.error.spaceInsufficient.docker": "O contêiner está sem espaço",
  "remote.error.spaceInsufficient.docker.reason":
    "Verifique se o contêiner existe e está em execução.",
  "remote.error.spaceInsufficient.reason":
    "Libere espaço em disco no dispositivo e tente novamente.",
  "remote.error.spaceInsufficient.wsl": "A distribuição está sem espaço",
  "remote.error.spaceInsufficient.wsl.reason":
    "Verifique se a distribuição está instalada e pode ser iniciada.",
  "remote.error.unknown": "Falha na conexão",
  "remote.error.unknown.reason":
    "Não foi possível conectar. Tente novamente ou veja os detalhes.",
  "remote.error.uploadFailed": "Falha no upload",
  "remote.error.uploadFailed.reason":
    "Não foi possível enviar o pacote de instalação ao dispositivo. Verifique sua conexão e tente novamente.",
  "remote.error.workspaceConfigConflict":
    "Este diretório remoto contém conflitos de configuração que não podem ser mesclados automaticamente.",
  "remote.error.workspaceConfigConflict.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.workspaceDirectoryUnavailable":
    "O diretório do projeto remoto não existe, não é uma pasta ou não pode ser acessado. Verifique o diretório e as permissões e tente novamente.",
  "remote.error.workspaceDirectoryUnavailable.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.workspaceDirectoryUnresponsive":
    "O dispositivo remoto não respondeu por 30 segundos ao ler a pasta do projeto",
  "remote.error.workspaceDirectoryUnresponsive.reason":
    "Se o dispositivo remoto for um Mac, verifique se há uma solicitação de acesso à pasta no Mac. Se a pasta estiver em uma unidade de rede ou externa, verifique se a unidade está disponível. Depois, tente novamente.",
  "remote.error.workspaceMigrationPlanDiverged":
    "Uma nova identidade de espaço de trabalho surgiu enquanto a migração estava pausada. Revise o relatório de migração antes de tentar novamente.",
  "remote.error.workspaceMigrationPlanDiverged.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.workspaceSessionGenerationChanged":
    "O banco de dados de sessões mudou enquanto a migração estava pausada. Restaure a geração registrada antes de tentar novamente.",
  "remote.error.workspaceSessionGenerationChanged.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.error.workspaceTaskIdentityConflict":
    "Este diretório remoto contém conflitos de identidade de tarefas que não podem ser mesclados automaticamente.",
  "remote.error.workspaceTaskIdentityConflict.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "remote.errorPanel.uploadFailedHint":
    'Se o servidor de destino tiver acesso à internet, "Baixar no servidor remoto" costuma ser mais rápido.',
  "remote.errorPanel.uploadFailedTitle": "Falha no envio de recursos",
  "remote.errorRetry": "Tentar novamente",
  "remote.goToDirectory": "Ir para a escolha de diretório",
  "remote.history.empty": "Nenhuma conexão salva correspondente",
  "remote.infoUnavailable": "Indisponível",
  "remote.installLocation": "Local de instalação",
  "remote.installSize": "Tamanho do pacote de instalação",
  "remote.installTarget": "Conta de destino",
  "remote.installVersion": "Versão a instalar",
  "remote.kind.docker": "Docker",
  "remote.kind.docker.wizardDescription": "Contêiner local",
  "remote.kind.server": "Servidor",
  "remote.kind.server.note":
    "Servidor (conexão direta a um serviço Quin em execução) é exibido apenas em builds de desenvolvimento.",
  "remote.kind.server.wizardDescription": "Serviço do Quin Work em execução",
  "remote.kind.ssh": "SSH",
  "remote.kind.ssh.wizardDescription": "Host remoto",
  "remote.kind.wsl": "WSL",
  "remote.kind.wsl.wizardDescription": "Subsistema Windows para Linux",
  "remote.kindStepDescription":
    "Escolha como acessar este espaço de trabalho e continue com as configurações de conexão correspondentes.",
  "remote.kindStepTitle": "Escolha o método",
  "remote.leaveConnectedSession": "Sair da sessão",
  "remote.link.deviceHint":
    "Os detalhes do dispositivo aparecem após a conexão",
  "remote.link.devicePending": "Dispositivo remoto",
  "remote.link.local": "Este dispositivo",
  "remote.link.localVersion": "Quin v{version}",
  "remote.log.dockerTarget": "Contêiner Docker de destino: {container}",
  "remote.log.prepare":
    "Parâmetros do assistente validados. Preparando a solicitação de conexão.",
  "remote.log.requestingSession":
    "Solicitando ao processo host a criação de uma sessão remota...",
  "remote.log.sessionReady":
    "Sessão remota criada com sucesso. Agora você pode escolher um diretório.",
  "remote.log.sshTarget": "Destino SSH: {username}@{host}:{port}",
  "remote.manage": "Gerenciar",
  "remote.methods": "Método de conexão",
  "remote.minimize": "Recolher — a conexão continuará",
  "remote.minimized.connecting": "Conectando a {device}…",
  "remote.minimized.device": "Continuar escolhendo um dispositivo",
  "remote.minimized.directory": "Escolha um diretório em {device}",
  "remote.minimized.failed": "Falha na conexão com {device}",
  "remote.minimized.kind": "Continuar escolhendo um dispositivo",
  "remote.minimized.resume": "Clique para retomar o assistente de conexão",
  "remote.minimized.settings": "Continuar configurando a conexão",
  "remote.minimized.waiting": "Aguardando confirmação ou informações",
  "remote.openWorkspaceHere": "Abrir espaço de trabalho aqui",
  "remote.optionsLoadFailed":
    "Falha ao carregar as opções de ambiente de execução local. Você ainda pode inserir os valores manualmente.",
  "remote.phase.channel": "Conectar ao dispositivo",
  "remote.phase.channel.docker": "Conectando ao contêiner",
  "remote.phase.channel.ssh": "Conectando ao host SSH",
  "remote.phase.channel.wsl": "Iniciando e conectando à distribuição",
  "remote.phase.deploy": "Instalar Quin Server",
  "remote.phase.handshake": "Iniciar e verificar compatibilidade",
  "remote.phase.identify": "Identificar dispositivo",
  "remote.phase.workspace": "Abrir pasta do projeto",
  "remote.phaseSub.channelEstablished": "Conectado ao dispositivo",
  "remote.phaseSub.channelEstablished.docker": "Conectado ao contêiner",
  "remote.phaseSub.channelEstablished.ssh": "Conectado ao host SSH",
  "remote.phaseSub.channelEstablished.wsl": "Conectado à distribuição",
  "remote.phaseSub.deploySkipped":
    "O remoto já está na v{version} · implantação ignorada",
  "remote.phaseSub.deployUploading": "Enviando {file} · {sent} / {total}",
  "remote.phaseSub.deployWaitingConfirm":
    "Aguardando confirmação da instalação…",
  "remote.phaseSub.downloading": "Baixando pacote de instalação",
  "remote.phaseSub.extracting": "Extraindo os arquivos do servidor",
  "remote.phaseSub.handshakeDone": "systemd --user · porta {port}",
  "remote.phaseSub.identifyExisting": "Conectado ao dispositivo {device}",
  "remote.phaseSub.identifyNew": "Novo dispositivo · Quin Server não instalado",
  "remote.phaseSub.installed": "Instalado; iniciando a conexão",
  "remote.phaseSub.readyOnline":
    "Dispositivo online; histórico de espaços de trabalho pronto",
  "remote.phaseSub.restarting": "Reiniciando o servidor remoto",
  "remote.phaseSub.uploadFailed": "Falha na instalação: {reason}",
  "remote.phaseSub.uploading": "Enviando o pacote",
  "remote.phaseSub.verifyingArchive": "Verificando o pacote",
  "remote.phaseSub.verifyingFiles": "Verificando os arquivos do servidor",
  "remote.phaseSub.workspaceReading": "Lendo {path}",
  "remote.progress.copied": "Copiado",
  "remote.progress.copyError": "Copiar detalhes do erro",
  "remote.progress.elapsedMinutesSeconds": "{minutes}min {seconds}s decorridos",
  "remote.progress.elapsedSeconds": "{seconds}s decorridos",
  "remote.progress.step": "Etapa {current}/{total}",
  "remote.quickOpen": "Abertura rápida",
  "remote.quickOpenWithHistory":
    "Abertura rápida — espaços de trabalho remotos recentes e conhecidos",
  "remote.recentDirectories": "Recentes",
  "remote.recognizedDevice": "Conectado ao dispositivo {device}",
  "remote.recognizedDeviceBody":
    "Esta conexão ({profile}) está pronta; o histórico de tarefas e espaços de trabalho permanece inalterado.",
  "remote.remoteRecord": "Registro remoto",
  "remote.renameDevice": "Nome do dispositivo",
  "remote.renameDeviceHint":
    "Dê um nome fácil de lembrar na primeira conexão; altere-o a qualquer momento em Configurações · Dispositivos remotos",
  "remote.renameFailed": "Não foi possível salvar. Tente novamente.",
  "remote.renameSaved": "Salvo",
  "remote.retryConnection": "Tentar conectar novamente",
  "remote.reusedConnection":
    "Este dispositivo já está conectado por meio de {connection}. A conexão existente está sendo usada agora.",
  "remote.runningTasksUnavailable":
    "O dispositivo não forneceu uma lista de tarefas. Forçar a atualização interromperá as tarefas em execução.",
  "remote.selectDirectoryDescription":
    "Escolha qual diretório abrir nesta janela quando a conexão remota estiver pronta.",
  "remote.selectDirectoryTitle": "Escolher diretório",
  "remote.selectedMethod": "Método selecionado",
  "remote.selection.aliases": "Hosts do SSH config",
  "remote.selection.back": "Voltar à lista",
  "remote.selection.connect": "Conectar",
  "remote.selection.docker": "Contêineres em execução",
  "remote.selection.empty":
    "Nenhum dispositivo correspondente. Crie uma conexão abaixo.",
  "remote.selection.keyboard":
    "Tab / ↑↓ para selecionar · Enter para conectar · Clique em um diretório recente para abrir",
  "remote.selection.new.docker": "Inserir Docker manualmente",
  "remote.selection.new.server": "Servidor de desenvolvimento",
  "remote.selection.new.ssh": "Nova conexão SSH",
  "remote.selection.new.wsl": "Inserir WSL manualmente",
  "remote.selection.saved": "Dispositivos salvos",
  "remote.selection.search": "Pesquisar dispositivos, Hosts ou contêineres",
  "remote.selection.step": "Selecionar dispositivo",
  "remote.selection.wsl": "Distribuições WSL",
  "remote.settingsStepDescription":
    "Informe os dados necessários para sua conexão {method} para prepararmos a sessão remota.",
  "remote.settingsStepTitle": "Nova conexão",
  "remote.sourceServerBoundaryDescription":
    "As tarefas remotas continuam em execução, mesmo quando você fecha o Quin ou coloca o computador em repouso.",
  "remote.sourceServerBoundaryEyebrow": "Nova conexão remota",
  "remote.sourceServerBoundaryLocalDevice": "Este computador",
  "remote.sourceServerBoundaryLocalStatus": "Em repouso / fechado",
  "remote.sourceServerBoundaryRemoteStatus": "Ainda em execução",
  "remote.sourceServerBoundaryRemoteTask": "Tarefas remotas",
  "remote.sourceServerBoundaryTitle":
    "Local offline, tarefas continuam em execução",
  "remote.sourceServerInstallCancelled":
    "Instalação cancelada. Você pode tentar novamente quando estiver pronto.",
  "remote.sourceServerInstallConfirm": "Instalar e continuar",
  "remote.sourceServerInstallDescription":
    "O Quin enviará a versão correspondente, fará a instalação em ~/.quin/server e iniciará o serviço remoto. Os arquivos remotos legados existentes serão preservados.",
  "remote.sourceServerInstallTitle": "É necessário instalar o Quin Server",
  "remote.startConnection": "Estabelecer conexão",
  "remote.status.connected": "Conectado",
  "remote.status.connecting": "Conectando",
  "remote.status.failed": "Falha na conexão",
  "remote.status.needsCredentials": "Senha necessária",
  "remote.status.needsIdentity": "Confirme o novo dispositivo",
  "remote.status.needsInstall": "Instalação necessária",
  "remote.status.needsUpdate": "Atualização necessária",
  "remote.status.offline": "Não conectado",
  "remote.status.online": "Conectado",
  "remote.status.pending": "Requer atenção",
  "remote.status.updating": "Atualizando",
  "remote.step.connect": "Conectar",
  "remote.step.connecting": "Conectando",
  "remote.step.directory": "Escolher diretório",
  "remote.step.kind": "Escolha o método",
  "remote.step.selectDirectory": "Escolha o diretório",
  "remote.step.settings": "Preencha as configurações",
  "remote.stopConnecting": "Parar conexão",
  "remote.success": "Conectado. Escolha um diretório para continuar.",
  "remote.syncAll": "Sincronizar tudo",
  "remote.syncMcp": "Sincronizar configuração MCP",
  "remote.syncPlugins": "Sincronizar plugins",
  "remote.syncSkills": "Sincronizar skills com este dispositivo",
  "remote.title": "Conectar ambiente remoto",
  "remote.transferTimeRemaining": "Cerca de {seconds} s restantes",
  "remote.runningTask.worktreeCreating": "Criando worktree",
  "remote.runningTask.worktreeRemoving": "Excluindo worktree",
  "remote.transferTimeUnknown": "Estimando tempo restante",
  "remote.trigger": "Conexão remota",
  "remote.useRemoteDownload": "Baixar diretamente no dispositivo",
  "remote.wizard": "Conexão remota",
  "remoteConnection.feedback": "Feedback",
  "remoteSync.action.clear": "Limpar seleção",
  "remoteSync.action.close": "Fechar",
  "remoteSync.action.connect": "Conectar",
  "remoteSync.action.connecting": "Conectando…",
  "remoteSync.action.migrate": "Migrar dados",
  "remoteSync.action.open": "Sincronizar configuração",
  "remoteSync.action.pushAll": "Enviar tudo",
  "remoteSync.action.pushCategory": "Enviar {category}",
  "remoteSync.action.retry": "Tentar novamente",
  "remoteSync.action.stop": "Parar",
  "remoteSync.action.transferAgain": "Sincronizar novamente",
  "remoteSync.action.transferredAll": "Tudo sincronizado",
  "remoteSync.action.transferring": "Sincronizando…",
  "remoteSync.action.transferringAll": "Sincronizando tudo…",
  "remoteSync.blocked.compatDirectory":
    "O item remoto está no diretório de compatibilidade ~/.agents e não pode ser substituído",
  "remoteSync.blocked.containsSymlink":
    "Contém um link simbólico e não pode ser sincronizado",
  "remoteSync.blocked.crossMarketplaceDependency":
    "Depende de um plugin de outro marketplace. O espelhamento não oferece suporte a dependências entre marketplaces",
  "remoteSync.blocked.externalDirectory":
    "O plugin remoto com o mesmo nome está fora de ~/.quin/plugins (por exemplo, um checkout de desenvolvimento) e não pode ser atualizado",
  "remoteSync.blocked.remoteLatestMismatch":
    "A versão mais recente da origem remota é diferente da versão neste dispositivo",
  "remoteSync.blocked.sizeLimit":
    "Excede o limite de tamanho e não pode ser sincronizado",
  "remoteSync.blocked.sourceRemoved":
    "A origem foi removida e não pode ser sincronizada",
  "remoteSync.blocked.targetCompatConfig":
    "O dispositivo remoto usa a configuração de compatibilidade ~/.agents; enviar a desativaria",
  "remoteSync.blocked.targetSymlink":
    "O item remoto é um link simbólico e não pode ser substituído",
  "remoteSync.blocked.unsupportedSource":
    "Este tipo de origem não pode ser sincronizado",
  "remoteSync.category.commands": "Comandos",
  "remoteSync.category.empty": "Nenhum item neste dispositivo para sincronizar",
  "remoteSync.category.hooks": "Hooks",
  "remoteSync.category.loadFailed": "Falha ao carregar: {error}",
  "remoteSync.category.mcp": "Servidores MCP",
  "remoteSync.category.overview": "Visão geral",
  "remoteSync.category.plugins": "Plugins",
  "remoteSync.category.providers": "Provedores de modelos",
  "remoteSync.category.providers.warning":
    "A configuração de modelos deste dispositivo é a referência e é sincronizada automaticamente com o remoto depois que você salva. As chaves de API e o estado de login são sincronizados junto com ela.",
  "remoteSync.category.skills": "Skills",
  "remoteSync.category.subagents": "Subagentes",
  "remoteSync.dependency.groupSeparator": "; ",
  "remoteSync.dependency.missingMcp": "MCP ausente no remoto: {names}",
  "remoteSync.dependency.missingSkills": "Skills ausentes no remoto: {names}",
  "remoteSync.dependency.nameSeparator": ", ",
  "remoteSync.description":
    "Sincronize a configuração local com dispositivos remotos.",
  "remoteSync.device.lastSynced": "Sincronizado {time}",
  "remoteSync.device.lastSynced.today": "Sincronizado hoje às {time}",
  "remoteSync.device.neverSynced": "Ainda não sincronizado",
  "remoteSync.device.status.connecting": "Conectando…",
  "remoteSync.device.status.failed": "A última sincronização falhou",
  "remoteSync.device.status.offline": "Não conectado",
  "remoteSync.device.status.online": "Conectado",
  "remoteSync.dialog.categories": "Conteúdo da sincronização",
  "remoteSync.dialog.minimize": "Minimizar; a sincronização continua",
  "remoteSync.dialog.offline":
    "O dispositivo está offline, então as ações estão desativadas. A lista será atualizada automaticamente quando o dispositivo voltar a ficar online.",
  "remoteSync.dialog.title": "Sincronização de dados",
  "remoteSync.difference.changes": "{count} alterações",
  "remoteSync.difference.matching": "Idêntico",
  "remoteSync.empty.connect": "Conectar dispositivo remoto",
  "remoteSync.empty.description":
    "Conecte um dispositivo SSH, WSL ou Docker para enviar a configuração deste dispositivo para o diretório ~/.quin dele.",
  "remoteSync.empty.title": "Nenhum dispositivo conectado",
  "remoteSync.error.offline":
    "O dispositivo se desconectou durante o envio. O envio não foi concluído.",
  "remoteSync.error.preflightTimeout":
    "A verificação do acesso de gravação remoto expirou. Nada foi gravado.",
  "remoteSync.error.pushFailed": "Falha no envio: {error}",
  "remoteSync.item.conflict":
    "O item remoto foi alterado. Atualize e tente novamente.",
  "remoteSync.item.failed": "Falha na sincronização: {error}",
  "remoteSync.item.stopped": "Parado",
  "remoteSync.item.unknownError": "Erro desconhecido",
  "remoteSync.minimized.failed":
    "A sincronização precisa de atenção. Clique para ver",
  "remoteSync.minimized.finished":
    "Sincronização concluída. Clique para ver os resultados",
  "remoteSync.minimized.pushing": "Sincronizando… Clique para ver",
  "remoteSync.minimized.restore": "Clique para restaurar a sincronização",
  "remoteSync.operation.difference": "Diferença",
  "remoteSync.operation.push": "Enviar",
  "remoteSync.operation.synced": "Sincronizado",
  "remoteSync.operation.update": "Atualizar",
  "remoteSync.overview.autoSync": "Sincronização automática",
  "remoteSync.overview.column.category": "Categoria",
  "remoteSync.overview.column.local": "Local",
  "remoteSync.overview.column.remote": "Remoto",
  "remoteSync.overview.description":
    "Revise as diferenças de configuração entre este dispositivo e o destino.",
  "remoteSync.overview.loadFailed": "Falha ao carregar",
  "remoteSync.overview.loading": "Carregando…",
  "remoteSync.overview.syncFailed": "Falha na sincronização",
  "remoteSync.providers.apiKey": "Chave de API {key}",
  "remoteSync.providers.empty":
    "Nenhum provedor de modelos personalizado neste dispositivo",
  "remoteSync.providers.error.capabilityUnavailable":
    "A versão remota não oferece suporte à sincronização da configuração de modelos",
  "remoteSync.providers.error.hostExecutionFailed":
    "Não foi possível executar a sincronização neste dispositivo",
  "remoteSync.providers.error.sessionUnavailable":
    "A conexão remota não está mais disponível",
  "remoteSync.providers.error.sourceReadFailed":
    "Não foi possível ler a configuração de modelos local",
  "remoteSync.providers.error.targetApplyFailed":
    "O dispositivo remoto não conseguiu aplicar a configuração",
  "remoteSync.providers.error.targetCallFailed":
    "Não foi possível acessar o serviço de sincronização remoto",
  "remoteSync.providers.error.targetCommitFailed":
    "O dispositivo remoto não conseguiu registrar o resultado da sincronização",
  "remoteSync.providers.error.targetRefreshFailed":
    "O dispositivo remoto não conseguiu recarregar a configuração de modelos",
  "remoteSync.providers.error.targetWriteFailed":
    "O dispositivo remoto não conseguiu gravar a configuração",
  "remoteSync.providers.error.unknown": "Erro desconhecido",
  "remoteSync.providers.status.failed":
    "Falha na sincronização automática {time}: {reason}",
  "remoteSync.providers.status.loadFailed":
    "Não foi possível ler o status da sincronização automática",
  "remoteSync.providers.status.never": "Ainda não sincronizado automaticamente",
  "remoteSync.providers.status.noLane":
    "Sincroniza automaticamente depois que você abre um projeto neste dispositivo",
  "remoteSync.providers.status.running": "Sincronizando automaticamente…",
  "remoteSync.providers.status.success": "Sincronizado automaticamente {time}",
  "remoteSync.rules.description":
    "Apenas adiciona ou atualiza itens. O conteúdo exclusivo do remoto é preservado.",
  "remoteSync.rules.title": "Regras de sincronização",
  "remoteSync.selection.empty": "Nenhum item selecionado",
  "remoteSync.selection.failed": "{count} com falha",
  "remoteSync.selection.selectAll": "Selecionar tudo",
  "remoteSync.selection.summary": "{count} itens para sincronizar",
  "remoteSync.title": "Sincronização de dados",
  "remoteSync.version.contentDiffers": "O conteúdo é diferente",
  "remoteSync.version.pushSourceOlder": "A versão local é mais antiga",
  "resourceManager.appUsage": "Quin",
  "resourceManager.category.base": "Serviços básicos",
  "resourceManager.category.builtinPlugin": "Plugins integrados",
  "resourceManager.category.communityPlugin": "Plugins da comunidade",
  "resourceManager.category.task": "Processos de tarefas",
  "resourceManager.column.pid": "PID",
  "resourceManager.column.process": "Processo",
  "resourceManager.cpu": "CPU",
  "resourceManager.empty": "Nenhum processo",
  "resourceManager.loading": "Lendo uso de recursos...",
  "resourceManager.memory": "Memória",
  "resourceManager.network": "Rede",
  "resourceManager.network.clear": "Limpar",
  "resourceManager.network.count":
    "{count} solicitações · {dropped} removidas ou descartadas",
  "resourceManager.network.description":
    "Registra as solicitações do app local enquanto esta janela estiver aberta. Mantém as 1.000 mais recentes.",
  "resourceManager.network.empty": "Aguardando novas solicitações de rede…",
  "resourceManager.network.filter": "Filtrar por URL, processo, PID ou método",
  "resourceManager.network.method": "Método",
  "resourceManager.network.next": "Próxima",
  "resourceManager.network.noMatches": "Nenhuma solicitação correspondente",
  "resourceManager.network.previous": "Anterior",
  "resourceManager.network.process": "Processo / PID",
  "resourceManager.network.time": "Hora",
  "resourceManager.network.unavailable":
    "As solicitações de rede estão indisponíveis",
  "resourceManager.processCount": "{count} processos",
  "resourceManager.sampling": "Coletando métricas",
  "resourceManager.storage": "Armazenamento",
  "resourceManager.storage.category.backups": "Backups",
  "resourceManager.storage.category.config":
    "Configurações, credenciais e espaço de trabalho",
  "resourceManager.storage.category.devTraces":
    "Rastreamentos de desenvolvimento",
  "resourceManager.storage.category.exports":
    "Exportações e pacotes de feedback",
  "resourceManager.storage.category.logs": "Logs e relatórios de falhas",
  "resourceManager.storage.category.modelTrajectory":
    "Trajetórias de chamadas de modelo",
  "resourceManager.storage.category.other": "Outros",
  "resourceManager.storage.category.runtimes": "Runtimes de agente e plugins",
  "resourceManager.storage.category.sessionStore": "Sessões e bancos de dados",
  "resourceManager.storage.category.subagentTranscripts":
    "Transcrições de subagentes",
  "resourceManager.storage.category.toolOutputs":
    "Saídas de ferramentas e caches temporários",
  "resourceManager.storage.categoryDescription.backups":
    "Cópias do banco de dados e das configurações feitas antes de atualizações ou migrações.",
  "resourceManager.storage.categoryDescription.config":
    "Configurações, credenciais, memórias e arquivos do espaço de trabalho padrão.",
  "resourceManager.storage.categoryDescription.devTraces":
    "Capturas de protocolo de desenvolvimento e diretórios de diagnóstico desativados.",
  "resourceManager.storage.categoryDescription.exports":
    "Pacotes de logs exportados e anexos de feedback.",
  "resourceManager.storage.categoryDescription.logs":
    "Logs do aplicativo e do agente, além de relatórios de falhas; os arquivos de hoje são mantidos.",
  "resourceManager.storage.categoryDescription.modelTrajectory":
    "Registros completos de solicitações e respostas do modelo usados pelo visualizador de trajetórias.",
  "resourceManager.storage.categoryDescription.other":
    "Arquivos não classificados e cópias antigas deixadas após a alteração do diretório de dados.",
  "resourceManager.storage.categoryDescription.runtimes":
    "Runtimes de agente incluídos, componentes do Computer Use e plugins.",
  "resourceManager.storage.categoryDescription.sessionStore":
    "Índice de tarefas, snapshots de sessões e checkpoints; limpos ao excluir ou arquivar tarefas.",
  "resourceManager.storage.categoryDescription.subagentTranscripts":
    "Registros completos de conversas de execuções de subagentes (transcript.jsonl), com até dezenas de MB cada; sessões ativas nas últimas 24 horas são mantidas.",
  "resourceManager.storage.categoryDescription.toolOutputs":
    "Resultados de ferramentas arquivados, saídas completas de comandos, caches de imagens e arquivos temporários; ainda não é possível limpar.",
  "resourceManager.storage.clean": "Limpar",
  "resourceManager.storage.cleanFailed": "Falha na limpeza",
  "resourceManager.storage.cleanNothing": "Nada para limpar",
  "resourceManager.storage.cleanPartial":
    "{size} liberados; {count} itens não puderam ser excluídos",
  "resourceManager.storage.cleanSuccess": "{size} liberados",
  "resourceManager.storage.cleaning": "Limpando…",
  "resourceManager.storage.confirmDescription.backups":
    "Essas cópias permitem a recuperação caso uma atualização ou migração dê errado; excluí-las não pode ser desfeito.",
  "resourceManager.storage.confirmSize": "Cerca de {size} serão excluídos.",
  "resourceManager.storage.confirmTitle": 'Limpar "{category}"?',
  "resourceManager.storage.detailBack": "Voltar",
  "resourceManager.storage.disk": "Disco",
  "resourceManager.storage.diskFree": "{free} livres de {total}",
  "resourceManager.storage.diskUnknown": "Capacidade do disco indisponível",
  "resourceManager.storage.diskUsage": "O Quin usa {used}",
  "resourceManager.storage.errors":
    "{count} diretórios não puderam ser lidos; os totais podem estar abaixo do real.",
  "resourceManager.storage.estimate":
    "Os tamanhos são estimativas; links físicos e arquivos clonados podem ser contados duas vezes.",
  "resourceManager.storage.failed": "Falha no cálculo",
  "resourceManager.storage.filesCount": "{count} arquivos",
  "resourceManager.storage.idle": "Ainda não calculado",
  "resourceManager.storage.lastScanned": "Último cálculo: {time}",
  "resourceManager.storage.legendMore": "{count} outras categorias",
  "resourceManager.storage.moreEntries": "Mais {count} itens",
  "resourceManager.storage.rescan": "Recalcular",
  "resourceManager.storage.reveal": "Mostrar no gerenciador de arquivos",
  "resourceManager.storage.roots": "Diretórios de dados",
  "resourceManager.storage.scanning": "Calculando…",
  "resourceManager.storage.summaryTotal": "Total usado pelo Quin",
  "resourceManager.systemUsage": "Sistema",
  "resourceManager.title": "Gerenciador de recursos",
  "resourceManager.unavailable":
    "A ponte do gerenciador de recursos está indisponível",
  "rewards.loadFailed":
    "Não foi possível carregar esta página. Tente novamente.",
  "rewards.menuBadge": "Recompensas",
  "rewards.menuTitle": "Indique um amigo",
  "rewards.openWebsite": "Abrir site",
  "rewards.title": "Recompensas",
  "root.modelSelection.loadFailed":
    "Falha ao carregar a configuração do modelo.",
  "scheduledPreview.addSchedule": "Adicionar agendamento",
  "scheduledPreview.keepAwakeDisabled": "Manter ativo desabilitado",
  "scheduledPreview.keepAwakeEnabled": "Manter ativo habilitado",
  "scheduledPreview.toast.running": "Executando “{title}”…",
  "scheduledPreview.toast.view": "Ver",
  "server.description": "Conecte-se a um servidor Quin já em execução.",
  "server.name": "Nome de exibição",
  "server.namePlaceholder": "ex.: Studio",
  "server.token": "Token (opcional)",
  "server.tokenPlaceholder": "Insira o token de conexão",
  "server.url": "URL do servidor",
  "server.urlPlaceholder": "ex.: https://studio.example.com:3030",
  "server.validation.invalidUrl": "A URL do servidor é inválida",
  "server.validation.urlRequired": "A URL do servidor é obrigatória",
  "server.workspacePath": "Diretório padrão (opcional)",
  "server.workspacePathDescription":
    "Deixe em branco para escolher um diretório no servidor após conectar.",
  "server.workspacePathPlaceholder": "ex.: /srv/project",
  "settings.agentAlwaysBackground":
    "Sempre executar subagentes em segundo plano",
  "settings.agentAlwaysBackgroundDescription":
    "Os subagentes sempre iniciam em segundo plano e seus resultados chegam em um turno posterior, para que você continue trabalhando enquanto eles são executados. Desative para deixar o modelo escolher: os subagentes passam a ser executados em primeiro plano, a menos que ele peça o segundo plano. Aplica-se a novas sessões e a sessões restauradas após reiniciar o app; sessões ativas mantêm a configuração atual.",
  "settings.agentBehavior.title": "Comportamento e ferramentas",
  "settings.appearance.codeDescription":
    "Escolha temas de código, tamanho da fonte e opções de exibição, independentemente do tamanho da fonte da interface.",
  "settings.appearance.codeTitle": "Configurações de código",
  "settings.appearance.interfaceDescription":
    "Escolha o tema do app e o tamanho do texto da interface.",
  "settings.appearance.interfaceTitle": "Configurações da interface",
  "settings.appearanceTitle": "Aparência",
  "settings.askUserQuestionAutoResolution":
    "Continuar perguntas automaticamente",
  "settings.askUserQuestionAutoResolutionDescription":
    "Quando ativado, as perguntas do agente continuam automaticamente após 5 minutos sem resposta. Quando desativado, as perguntas atuais e futuras aguardam sua resposta.",
  "settings.autoDownloadAndInstallUpdates":
    "Baixar e instalar atualizações automaticamente",
  "settings.autoDownloadAndInstallUpdatesDescription":
    "Quando ativado, as atualizações começam a ser baixadas assim que são encontradas. A reinicialização ainda exige confirmação quando há tarefas em execução.",
  "settings.autoLaunchOnStartup": "Iniciar com o sistema",
  "settings.autoLaunchOnStartupDescription":
    "Inicia o Quin Work automaticamente ao entrar na sua conta. No Windows, ele fica na bandeja do sistema sem abrir a janela principal; clique no ícone da bandeja para abrir o aplicativo.",
  "settings.automations.betaBadge": "Beta",
  "settings.automations.title": "Automações",
  "settings.breadcrumbLabel": "Caminho das configurações",
  "settings.browser.clear.failed":
    "Falha ao limpar os dados do navegador integrado.",
  "settings.browser.clearAll.action": "Limpar tudo",
  "settings.browser.clearAll.confirmAction": "Limpar dados",
  "settings.browser.clearAll.confirmDescription":
    "Isso desconecta você dos sites no navegador integrado e exclui cookies, dados de sites, cache e visitas recentes. Esta ação não pode ser desfeita.",
  "settings.browser.clearAll.confirmTitle":
    "Limpar todos os dados do navegador integrado?",
  "settings.browser.clearAll.description":
    "Exclua cookies, dados de sites, cache e visitas recentes do navegador integrado. Esta ação não pode ser desfeita.",
  "settings.browser.clearAll.success":
    "Todos os dados do navegador integrado foram limpos",
  "settings.browser.clearAll.title": "Limpar todos os dados do navegador",
  "settings.browser.clearCache.action": "Limpar cache",
  "settings.browser.clearCache.description":
    "Limpe o cache HTTP, o Cache Storage e os service workers, mantendo cookies, dados locais de sites e visitas recentes.",
  "settings.browser.clearCache.success": "Cache do navegador integrado limpo",
  "settings.browser.clearCache.title": "Limpar cache do navegador integrado",
  "settings.browser.control.description":
    "Ative o plugin oficial Browser Use para que novas sessões possam acessar e controlar páginas da web por meio de um navegador.",
  "settings.browser.control.disabledToast":
    "Controle do navegador integrado desativado",
  "settings.browser.control.enabledToast":
    "Controle do navegador integrado ativado",
  "settings.browser.control.title": "Ativar controle do navegador",
  "settings.browser.data.section": "Dados do navegador",
  "settings.browser.desktopOnly":
    "Os dados do navegador só podem ser gerenciados no aplicativo Quin para desktop.",
  "settings.browser.htmlClickOpensBrowser":
    "Abrir arquivos HTML no navegador integrado ao clicar",
  "settings.browser.htmlClickOpensBrowserDescription":
    "Quando ativado, clicar em um arquivo .html local na árvore de arquivos o abre no navegador integrado. Quando desativado, abre a pré-visualização do código-fonte. A opção Abrir do menu de contexto sempre abre a pré-visualização do código-fonte.",
  "settings.browser.htmlClickOpensBrowserSaveError":
    "Não foi possível salvar a configuração. Tente novamente.",
  "settings.browser.import.accessDenied":
    "Importação cancelada: o acesso ao Chrome Safe Storage nas Chaves do macOS não foi permitido. Nenhum dado do Chrome foi importado.",
  "settings.browser.import.action": "Importar dados do navegador",
  "settings.browser.import.adminConfirmAction": "Continuar e solicitar acesso",
  "settings.browser.import.adminConfirmDescription":
    "No Windows, o Chrome protege os cookies com criptografia App-Bound. Somente para esta importação, o Quin solicitará acesso de administrador, iniciará um serviço de sistema temporário e o excluirá logo em seguida. As senhas do Chrome nunca são lidas nem importadas.",
  "settings.browser.import.adminConfirmTitle":
    "Permitir acesso de administrador para importar cookies do Chrome?",
  "settings.browser.import.adminConsent":
    "Confirmo o acesso de administrador somente para esta importação de cookies",
  "settings.browser.import.ambiguous":
    "Vários perfis do Chrome foram encontrados, mas não foi possível determinar o usado mais recentemente. Abra o perfil que deseja importar e tente novamente.",
  "settings.browser.import.appBoundFailed":
    "O Windows não conseguiu desbloquear os cookies App-Bound do Chrome. Nenhum cookie foi importado.",
  "settings.browser.import.cookieProtected":
    "Os cookies do Chrome estão protegidos por criptografia vinculada ao aplicativo e não podem ser importados com segurança. Não havia dados de LocalStorage disponíveis para importar.",
  "settings.browser.import.description":
    "Traga seu estado de login do Chrome para o navegador integrado uma única vez, para que a IA possa abrir sites em que você já está conectado e trabalhar com mais fluidez.",
  "settings.browser.import.elevationCancelled":
    "O acesso de administrador do Windows foi cancelado. Nenhum cookie foi importado.",
  "settings.browser.import.elevationRequired":
    "Confirme o acesso de administrador antes de importar cookies do Chrome protegidos por criptografia App-Bound.",
  "settings.browser.import.executableNotFound":
    "O Chrome não foi encontrado. Instale o Chrome e tente novamente.",
  "settings.browser.import.failed":
    "Falha ao importar os dados do navegador Chrome.",
  "settings.browser.import.helperVerificationFailed":
    "O Quin não conseguiu verificar seu componente de importação segura do Windows. Reinstale ou atualize o Quin antes de importar cookies.",
  "settings.browser.import.localStorageFailed":
    "Não foi possível ler o snapshot de LocalStorage do Chrome. Feche o Chrome e tente novamente.",
  "settings.browser.import.notFound":
    "Nenhum perfil do Chrome importável foi encontrado. Abra o Chrome e verifique se o perfil contém dados de navegação.",
  "settings.browser.import.partialAppBound":
    "{entries} entradas de LocalStorage de {origins} sites importadas, mas os cookies App-Bound do Windows não foram importados.",
  "settings.browser.import.partialCookieProtected":
    "{cookies} cookies e {entries} entradas de LocalStorage de {origins} sites importados; {skipped} cookies estavam protegidos pelo Chrome e não foram importados.",
  "settings.browser.import.partialLocalStorage":
    "{cookies} cookies importados, mas alguns dados de LocalStorage não foram importados. Fechar o Chrome antes de tentar novamente pode melhorar o resultado.",
  "settings.browser.import.profileLocked":
    "O perfil do Chrome está em uso e não foi possível criar um snapshot consistente. Feche o Chrome e tente novamente.",
  "settings.browser.import.success":
    "{cookies} cookies e {entries} entradas de LocalStorage de {origins} sites importados.",
  "settings.browser.import.successWithSkipped":
    "{cookies} cookies e {entries} entradas de LocalStorage de {origins} sites importados; {skipped} cookies não foram importados.",
  "settings.browser.import.title": "Importar estado de login do Chrome",
  "settings.browser.open.section": "Abertura de arquivos",
  "settings.browser.security.section": "Segurança",
  "settings.browser.title": "Browser Use",
  "settings.closeToTrayGnomeHint":
    "No GNOME, instale uma extensão AppIndicator e reinicie o app para ativar esta opção.",
  "settings.closeToTrayOnWindows": "Ocultar na bandeja ao fechar a janela",
  "settings.closeToTrayOnWindowsDescription":
    "O botão de fechar e o atalho de fechar janela ocultam a janela, enquanto Sair na bandeja ainda encerra o app. Ativado por padrão no Windows; no Linux, depende de o ambiente de desktop oferecer uma bandeja do sistema.",
  "settings.closeToTrayUnavailable":
    "Seu ambiente de desktop não tem bandeja do sistema, então não é possível ativar a ocultação na bandeja.",
  "settings.commands.add": "Novo",
  "settings.commands.addDescription":
    "Preencha o nome e o prompt do comando e salve para voltar à lista.",
  "settings.commands.addNew": "Novo comando",
  "settings.commands.backToList": "Voltar",
  "settings.commands.delete.description":
    'Tem certeza de que deseja excluir o comando "{name}"? Esta ação não pode ser desfeita.',
  "settings.commands.delete.title": "Excluir comando",
  "settings.commands.description":
    "Gerencie os arquivos de comando .md do Quin Agent. Os comandos podem ser invocados com /command-name no chat.",
  "settings.commands.edit": "Editar comando",
  "settings.commands.editDescription":
    "Modifique o comando e salve para voltar à lista.",
  "settings.commands.empty": "Nenhum comando do usuário",
  "settings.commands.form.argumentHint.label": "Dica de argumento (opcional)",
  "settings.commands.form.argumentHint.placeholder": "ex.: <file-path>",
  "settings.commands.form.description.label": "Descrição (opcional)",
  "settings.commands.form.description.placeholder":
    "Descrição curta exibida no seletor de comandos",
  "settings.commands.form.name.label": "Nome",
  "settings.commands.form.name.placeholder": "my-command",
  "settings.commands.form.prompt.label": "Prompt",
  "settings.commands.form.prompt.placeholder":
    "Escreva o prompt que será enviado quando este comando for invocado...",
  "settings.commands.form.validation.nameCharacters":
    "Somente letras, números, hifens e sublinhados são permitidos",
  "settings.commands.form.validation.nameLength":
    "O comprimento deve estar entre {min} e {max}",
  "settings.commands.form.validation.promptRequired": "O prompt é obrigatório",
  "settings.commands.group.local": "Comandos do usuário",
  "settings.commands.group.plugin": "Comandos de plugins",
  "settings.commands.import.action": "Importar",
  "settings.commands.import.clearAll": "Limpar seleção",
  "settings.commands.import.collapseSource": "Ocultar comandos",
  "settings.commands.import.deselectSource":
    "Desmarcar todos os comandos desta origem",
  "settings.commands.import.empty":
    "Nenhum comando importável encontrado. Verifique os diretórios de comandos dos agentes externos e procure novamente.",
  "settings.commands.import.expandSource": "Mostrar comandos",
  "settings.commands.import.failed": "Falharam",
  "settings.commands.import.finish": "Concluído",
  "settings.commands.import.imported": "Importados",
  "settings.commands.import.importing": "Importando comandos para o Quin",
  "settings.commands.import.itemCount": "{count} comandos",
  "settings.commands.import.mode.copy": "Copiar",
  "settings.commands.import.mode.copy.description":
    "Copia o arquivo do comando para o Quin. Alterações posteriores no arquivo do agente externo não serão sincronizadas automaticamente.",
  "settings.commands.import.mode.symlink": "Link simbólico",
  "settings.commands.import.mode.symlink.description":
    "Cria um link para o arquivo de comando do agente externo. O Quin acompanha as alterações posteriores na origem, mas o comando depende de que esse caminho de origem continue disponível.",
  "settings.commands.import.modeHelp": "Ajuda sobre o modo de importação",
  "settings.commands.import.modeLabel": "Modo de importação",
  "settings.commands.import.open": "Importar comandos de agentes externos",
  "settings.commands.import.resultEmpty":
    "Nenhum resultado de comando foi retornado.",
  "settings.commands.import.resultList": "Resultados dos comandos",
  "settings.commands.import.scanning": "Procurando comandos importáveis...",
  "settings.commands.import.scope.global": "Global",
  "settings.commands.import.scope.project": "Projeto",
  "settings.commands.import.scopeEmpty":
    "Nenhum comando encontrado neste escopo.",
  "settings.commands.import.scopeLabel": "Escopo",
  "settings.commands.import.selectAll": "Selecionar tudo",
  "settings.commands.import.selectSource":
    "Selecionar todos os comandos desta origem",
  "settings.commands.import.selectionCount": "{selected}/{total} selecionados",
  "settings.commands.import.skipReason.sameNameExists": "O nome já existe",
  "settings.commands.import.skipReason.targetExists": "O arquivo já existe",
  "settings.commands.import.skipped": "Ignorados",
  "settings.commands.import.start": "Importar comandos selecionados",
  "settings.commands.import.summary":
    "{count} comandos importáveis encontrados",
  "settings.commands.import.target.global": "Importar para Global",
  "settings.commands.import.target.project": "Importar para Projeto",
  "settings.commands.import.targetLabel": "Destino da importação",
  "settings.commands.import.title": "Importar comandos de agentes externos",
  "settings.commands.noDescription": "Sem descrição",
  "settings.commands.openUserCommandsFolder":
    "Abrir pasta de comandos do usuário",
  "settings.commands.searchPlaceholder": "Pesquisar comandos...",
  "settings.commands.source.quinAgent": "Agente do Quin Work",
  "settings.commands.sourceFilterLabel": "Filtro de origem",
  "settings.commands.title": "Comandos",
  "settings.computerUse.composerEntry.description":
    "Quando desativado, o botão fica oculto no campo de entrada.",
  "settings.computerUse.composerEntry.label":
    "Mostrar botão do Computer Use no campo de entrada",
  "settings.computerUse.composerEntry.requiresEnabled":
    "Ative o Computer Use primeiro para mostrar este botão no campo de entrada.",
  "settings.computerUse.composerEntry.saveFailed": "Falha ao salvar: {error}",
  "settings.computerUse.disabledToast":
    "O Computer Use foi desativado. Conversas existentes exigem reiniciar o Quin para que a alteração tenha efeito.",
  "settings.computerUse.grants.count": "{count}",
  "settings.computerUse.grants.empty":
    "Nenhum aplicativo permitido ainda. Ações de escrita (clique/digitação) são recusadas; as somente leitura (captura de tela, lista de janelas) continuam funcionando.",
  "settings.computerUse.grants.hint":
    "O Computer Use pode operar estes aplicativos (cliques, digitação). A revogação vale já na próxima ação, sem reiniciar.",
  "settings.computerUse.grants.revoke": "Revogar",
  "settings.computerUse.grants.title": "Aplicativos permitidos",
  "settings.computerUse.pluginDisabledHint":
    "O plugin Computer Use não está ativado. Ative-o em Plugins para usar o Computer Use.",
  "settings.computerUse.sandboxBlocksProcess":
    "O nível de sandbox atual é **estrito** (inclui nenhum processo): abrir novos aplicativos é recusado de imediato.",
  "settings.computerUse.sandboxBlocksWrites":
    "O nível de sandbox atual inclui **somente leitura**: ações de escrita do Computer Use (cliques, digitação) são recusadas de imediato, mesmo para aplicativos permitidos. O nível é um limite rígido da sessão e a tabela de permissões não pode sobrepô-lo.",
  "settings.computerUse.title": "Computer Use",
  "settings.computerUse.toggleDescription":
    "Ativar esta opção habilita o Computer Use — seu servidor MCP e suas skills.",
  "settings.computerUse.toggleLabel": "Ativar Computer Use",
  "settings.computerUse.unsupported.badge": "Indisponível aqui",
  "settings.computerUse.unsupported.group": "Recursos integrados indisponíveis",
  "settings.computerUse.unsupported.linuxDescription":
    "O Computer Use ainda não é compatível com desktops Linux. Mude para um espaço de trabalho local de macOS ou Windows.",
  "settings.computerUse.unsupported.remoteDescription":
    "O Computer Use ainda não é compatível com SSH, WSL, Docker ou outros ambientes remotos. Mude para um espaço de trabalho local de macOS ou Windows.",
  "settings.computerUse.unsupported.title":
    "O Computer Use não está disponível aqui",
  "settings.create.action": "Novo",
  "settings.darkTheme": "Tema de código escuro",
  "settings.darkThemeDescription":
    "Tema de destaque usado no conteúdo de código na interface escura.",
  "settings.dataBaseDir": "Caminho de armazenamento de dados",
  "settings.dataBaseDirBrowse": "Escolher pasta",
  "settings.dataBaseDirCopyFailed":
    "Falha ao copiar os dados. O caminho não foi alterado.",
  "settings.dataBaseDirCopying": "Copiando dados, não feche o app...",
  "settings.dataBaseDirDescription":
    "Diretório raiz dos dados do app (o padrão é o diretório pessoal do usuário). Os dados existentes serão copiados para o novo local. O sufixo .quin/v2 não pode ser alterado.",
  "settings.dataBaseDirForbiddenInstallDir":
    "O diretório de dados não pode ser a pasta de instalação do Quin no Windows. Escolha uma pasta fora do local de instalação do app.",
  "settings.dataBaseDirMigrationCorrupt":
    "A verificação de integridade do banco de dados falhou. O caminho e os arquivos originais não foram alterados.",
  "settings.dataBaseDirMigrationSymlink":
    "O diretório de dados de origem contém um link simbólico. O caminho não foi alterado. Substitua os links que deseja migrar por arquivos ou pastas reais e tente novamente.",
  "settings.dataBaseDirMigrationUnverified":
    "Não foi possível verificar a migração. O caminho não foi alterado. Mantenha os arquivos originais e tente novamente após verificá-los, ou escolha outra pasta.",
  "settings.dataBaseDirPlaceholder": "Padrão: diretório pessoal do usuário",
  "settings.dataBaseDirRestartRequired":
    "Dados salvos. Reinicie o app para aplicar.",
  "settings.dataBaseDirSave": "Salvar",
  "settings.dataImport.title": "Importação de dados",
  "settings.desktopChromiumHardwareAcceleration":
    "Aceleração de hardware do Chrome",
  "settings.desktopChromiumHardwareAccelerationDescription":
    "Desative para contornar janelas em branco, travamentos ou problemas de renderização causados por algumas GPUs ou drivers. Reinicie o app para aplicar.",
  "settings.desktopChromiumHardwareAccelerationSavedHint":
    "Configuração de aceleração de hardware do Chrome salva. Reinicie o app para aplicar.",
  "settings.desktopPet.description":
    "Mantenha o mascote na área de trabalho para ver o progresso das tarefas e as confirmações pendentes.",
  "settings.desktopPet.show": "Mostrar mascote da área de trabalho",
  "settings.desktopPet.showDescription":
    "Desative para ocultar a janela do mascote e os avisos de tarefas. Você pode reativar aqui a qualquer momento.",
  "settings.desktopPet.size": "Tamanho",
  "settings.desktopPet.sizeDescription":
    "Ajusta apenas o tamanho do mascote flutuante; a ilha dinâmica não é afetada.",
  "settings.desktopPet.sizeValue": "{value}%",
  "settings.desktopPet.title": "Mascote da área de trabalho",
  "settings.desktopPet.unavailable":
    "O mascote da área de trabalho não está disponível nesta sessão. Reinicie o aplicativo para tentar novamente.",
  "settings.desktopPet.walkEnabled": "Deixar o mascote andar",
  "settings.desktopPet.walkEnabledDescription":
    "Quando desativado, o mascote fica onde está e deixa de vagar sozinho.",
  "settings.dynamicWorkflow": "Fluxos de trabalho dinâmicos",
  "settings.dynamicWorkflow.defaultTag": "Padrão",
  "settings.dynamicWorkflow.option.alwaysOn": "Sempre ativado",
  "settings.dynamicWorkflow.option.alwaysOn.description":
    "Você pode digitar /workflow, e o modelo também pode iniciar um fluxo de trabalho por conta própria quando sua solicitação exigir.",
  "settings.dynamicWorkflow.option.disabled": "Desativado",
  "settings.dynamicWorkflow.option.disabled.description":
    "Desativa os fluxos de trabalho. O modelo não pode iniciar novos e a aba Fluxos de trabalho sai da página Automações. Os fluxos de trabalho já presentes nas suas conversas continuam legíveis.",
  "settings.dynamicWorkflow.option.onDemand": "Por comando",
  "settings.dynamicWorkflow.option.onDemand.description":
    "O modelo só inicia um fluxo de trabalho quando você digita /workflow.",
  "settings.dynamicWorkflow.saveError":
    "Não foi possível salvar a configuração de fluxo de trabalho dinâmico",
  "settings.dynamicWorkflowDescription":
    "Permite que o modelo orquestre vários subagentes trabalhando em paralelo, para assumir tarefas complexas e entregar resultados refinados.",
  "settings.embeddedBrowserAllowInsecureCertificates":
    "Ignorar erros de certificado",
  "settings.embeddedBrowserAllowInsecureCertificatesDescription":
    "Quando ativado, o navegador integrado deixa de verificar certificados HTTPS. Afeta apenas o navegador integrado. Reinicie para aplicar.",
  "settings.embeddedBrowserAllowInsecureCertificatesSavedHint":
    "Configuração de certificado salva. Reinicie o aplicativo para aplicar.",
  "settings.evolution.after": "Depois de aplicar",
  "settings.evolution.applicationsTitle": "Alterações aplicadas",
  "settings.evolution.applied":
    "Aplicado {path} (veredito da reprodução: {verdict})",
  "settings.evolution.apply": "Aplicar",
  "settings.evolution.autoCycleInterval":
    "Intervalo de evolução automática (horas)",
  "settings.evolution.autoCycleIntervalDescription":
    "Quando chega a hora, executa automaticamente sinais → candidatos → geração de propostas; semanal (168) por padrão. Use 0 para desativar. As propostas aguardam sua aprovação — a verificação por reprodução acontece na aplicação, e os recursos nunca são alterados automaticamente.",
  "settings.evolution.before": "Conteúdo atual",
  "settings.evolution.beforeMissing":
    "(o arquivo de destino não existe; ele será criado)",
  "settings.evolution.description":
    "As propostas, as evidências de reprodução e os registros de aplicação ficam no diretório .evolution do espaço de trabalho. Uma reprodução roda antes de cada aplicação; um veredito degradado ou inconclusivo é recusado por padrão.",
  "settings.evolution.empty":
    "Ainda não há propostas para revisar neste espaço de trabalho.",
  "settings.evolution.forceApply": "Aplicar mesmo assim (fica registrado)",
  "settings.evolution.loading": "Carregando…",
  "settings.evolution.proposalsTitle": "Propostas aguardando revisão",
  "settings.evolution.refresh": "Atualizar",
  "settings.evolution.refused": "Aplicação recusada: {reason}",
  "settings.evolution.replayMissing": "reprodução: não verificada",
  "settings.evolution.replayVerdict": "reprodução: {verdict}",
  "settings.evolution.revert": "Reverter",
  "settings.evolution.reverted": "Revertido {path}",
  "settings.evolution.runsTitle": "Ciclos de evolução recentes",
  "settings.evolution.title": "Evolução",
  "settings.evolution.unavailable":
    "Este host não expõe o serviço de evolução (é necessário um host de desktop local).",
  "settings.evolution.workspaceLabel": "Caminho do espaço de trabalho",
  "settings.evolution.workspacePlaceholder":
    "Caminho absoluto do espaço de trabalho a revisar",
  "settings.fontSize": "Tamanho da fonte do código",
  "settings.fontSizeDescription":
    "Ajuste o tamanho de fonte padrão para blocos de código, pré-visualizações de arquivos e visualizações de diff.",
  "settings.fontSmoothing": "Suavização de fonte",
  "settings.fontSmoothingDescription":
    "Usa suavização em tons de cinza. O texto pode parecer mais fino; o resultado varia conforme a tela.",
  "settings.hooks.add": "Novo hook",
  "settings.hooks.advanced": "Avançado",
  "settings.hooks.args": "Argumentos",
  "settings.hooks.argsHint": "Um argumento argv por linha.",
  "settings.hooks.argsPlaceholder": "Um argumento argv por linha",
  "settings.hooks.async": "Executar em segundo plano",
  "settings.hooks.backToList": "Voltar",
  "settings.hooks.command": "Comando",
  "settings.hooks.commandPlaceholder": "ex.: echo 'Hello from hook'",
  "settings.hooks.customJson": "JSON de campos personalizados",
  "settings.hooks.customJsonObjectError":
    "Os campos personalizados devem ser um objeto JSON.",
  "settings.hooks.customJsonParseError":
    "Falha ao analisar o JSON de campos personalizados.",
  "settings.hooks.delete": "Excluir hook",
  "settings.hooks.deleteDescription": "Excluir o hook {event}?",
  "settings.hooks.description":
    "Gerencie hooks do ciclo de vida das tarefas para executar comandos automaticamente em eventos específicos.",
  "settings.hooks.disabled": "Desativado",
  "settings.hooks.edit": "Editar hook",
  "settings.hooks.empty": "Nenhum hook configurado",
  "settings.hooks.enabled": "Ativado",
  "settings.hooks.event": "Evento",
  "settings.hooks.group.compatibility": "Disponíveis para importar",
  "settings.hooks.group.configured": "Hooks configurados",
  "settings.hooks.group.installed": "Instalados",
  "settings.hooks.group.legacy": "Legado",
  "settings.hooks.group.plugins": "Hooks de plugins",
  "settings.hooks.import": "Importar",
  "settings.hooks.imported": "Hook importado",
  "settings.hooks.matchAll": "Corresponder a tudo",
  "settings.hooks.matcher": "Matcher",
  "settings.hooks.matcherHint":
    "Deixe em branco para corresponder a todas as entradas deste evento.",
  "settings.hooks.matcherPlaceholder": "ex.: Write, Edit, Bash",
  "settings.hooks.plugin.authorize": "Autorizar hooks",
  "settings.hooks.plugin.authorized":
    "Hooks deste plugin autorizados a executar",
  "settings.hooks.plugin.remoteReadOnly":
    "A autorização de hooks de plugin só pode ser decidida no desktop",
  "settings.hooks.plugin.revoke": "Revogar autorização",
  "settings.hooks.plugin.revoked":
    "Autorização de hooks deste plugin revogada (isso também interrompe plugins oficiais)",
  "settings.hooks.plugin.trustFailed":
    "Não foi possível gravar a autorização; verifique o acesso de escrita ao arquivo de configuração do usuário",
  "settings.hooks.plugin.trustFailedRemote":
    "A autorização de hooks de plugin só pode ser decidida no desktop. Autorize por lá.",
  "settings.hooks.plugin.trustRequired": "Não autorizado",
  "settings.hooks.plugin.trustRequiredRemote":
    "Aguardando autorização do desktop",
  "settings.hooks.plugin.trustedRemote": "Autorizado",
  "settings.hooks.review.notice":
    "Hooks podem ser executados fora do sandbox, por isso pedimos que você revise todos os hooks instalados ou modificados recentemente",
  "settings.hooks.review.reason.blocked_by_policy": "Bloqueado pela política",
  "settings.hooks.review.reason.bundle_changed":
    "A configuração do hook mudou — revisão necessária",
  "settings.hooks.review.reason.config_rebuild_failed":
    "Falha ao reconstruir a configuração do hook",
  "settings.hooks.review.reason.config_unreadable":
    "Não foi possível ler a configuração do hook",
  "settings.hooks.review.reason.config_write_failed":
    "Falha ao gravar a configuração do hook",
  "settings.hooks.review.reason.host_unavailable":
    "Esta conexão não pode revisar este hook",
  "settings.hooks.review.reason.interaction_timeout":
    "O tempo da revisão esgotou",
  "settings.hooks.review.reason.policy_requires_pretrust":
    "A política exige confiança previamente estabelecida",
  "settings.hooks.review.reason.rejected": "Solicitação rejeitada",
  "settings.hooks.review.reason.review_superseded":
    "A revisão foi atualizada — confirme novamente",
  "settings.hooks.review.reason.snapshot_mismatch":
    "A configuração do hook mudou — revisão necessária",
  "settings.hooks.review.reason.trust_store_corrupt":
    "O armazenamento de confiança está corrompido — revisão necessária",
  "settings.hooks.review.scriptUnavailable": "Script ausente ou ilegível",
  "settings.hooks.review.trust": "Confiar",
  "settings.hooks.review.unavailable":
    "Esta conexão não pode confiar neste hook.",
  "settings.hooks.review.worktreeNotice":
    "A confiança se aplica ao repositório de origem {path} e às suas worktrees",
  "settings.hooks.scopeUnknown": "Escopo desconhecido",
  "settings.hooks.searchEmpty": "Nenhum hook corresponde à sua pesquisa.",
  "settings.hooks.searchPlaceholder": "Pesquisar hooks...",
  "settings.hooks.sessionSnapshot":
    "As alterações nos hooks se aplicam a novas sessões.",
  "settings.hooks.shell": "Shell",
  "settings.hooks.shellPlaceholder": "Padrão do sistema",
  "settings.hooks.statusMessage": "Mensagem de status",
  "settings.hooks.statusMessagePlaceholder":
    "ex.: Verificando o espaço de trabalho",
  "settings.hooks.timeout": "Tempo limite (segundos)",
  "settings.hooks.timeoutHint": "Tempo limite em segundos",
  "settings.hooks.title": "Hooks",
  "settings.hooks.type": "Executor",
  "settings.hooks.type.command": "Comando de shell",
  "settings.hooks.type.process": "Processo",
  "settings.hostFacts.copies":
    "{count} cópias, {humanBytes} no total, {staleCount} obsoletas",
  "settings.hostFacts.copiesEmpty":
    "Ainda não há cópias da área de trabalho do sandbox (elas aparecem quando você ativa o sandbox do sistema e executa uma sessão)",
  "settings.hostFacts.copiesLabel": "Cópias da área de trabalho do sandbox",
  "settings.hostFacts.description":
    "São dados desta máquina (gravados em disco pelo agente). Esta página apenas os lê; áreas de trabalho remotas e o cliente web não conseguem vê-los.",
  "settings.hostFacts.imageWorkflowLabel": "Modelo de fluxo de imagens",
  "settings.hostFacts.title": "Esta máquina",
  "settings.hostFacts.videoWorkflowLabel":
    "Modelo de fluxo de vídeo (experimental)",
  "settings.hostFacts.workflowHowTo":
    "A geração local de imagens precisa de mais um passo: exporte o fluxo do ComfyUI com «Salvar (formato de API)» e coloque-o no caminho acima (não é preciso reiniciar).",
  "settings.hostFacts.workflowMissing": "Ausente: {path}",
  "settings.hostFacts.workflowPresent": "No lugar: {path}",
  "settings.httpProxy": "Proxy HTTP",
  "settings.httpProxyCaCertPath": "Certificado personalizado",
  "settings.httpProxyCaCertPathDescription":
    "Opcional. Defina o caminho de um certificado raiz PEM para injetá-lo como NODE_EXTRA_CA_CERTS em modelos, MCP, ferramentas de comando e extensões, e para confiar nele na verificação de certificados da camada de renderização. Reinicie o app para aplicar.",
  "settings.httpProxyCaCertPathPlaceholder":
    "ex.: /Users/name/certs/root-ca.pem",
  "settings.httpProxyDescription":
    'Encaminha por este proxy o tráfego de saída do modelo, MCP, ferramentas de comando, extensões e da camada de renderização do app; as variáveis de ambiente do sistema não são lidas. Se deixado em branco, esse tráfego se conecta diretamente, enquanto o navegador integrado segue as configurações de proxy do sistema. Reinicie o app para aplicar; para extensões, você também pode executar "Recarregar extensões" na central de comandos.',
  "settings.httpProxyNoProxy": "Sem proxy",
  "settings.httpProxyNoProxyDescription":
    "Solicitações para estes hosts se conectam diretamente, sem usar o proxy HTTP. Separe as regras com vírgulas. Reinicie o app para aplicar.",
  "settings.httpProxyNoProxyPlaceholder":
    "ex.: localhost,127.0.0.1,::1,.example.com,*.corp.com",
  "settings.httpProxyPlaceholder":
    "Em branco, o navegador integrado segue o proxy do sistema; ex.: http://127.0.0.1:7890",
  "settings.httpProxySavedHint":
    "Configurações de proxy de rede salvas. Reinicie o app para aplicar.",
  "settings.identity.addressStyle": "Estilo de tratamento",
  "settings.identity.addressStyle.brief": "Breve",
  "settings.identity.addressStyle.casual": "Casual",
  "settings.identity.addressStyle.formal": "Formal",
  "settings.identity.addressStyleHint": "Gravado em USER.md como addressStyle.",
  "settings.identity.addressStyleNone": "Seguir a relação",
  "settings.identity.addressUnset": "não definido — nenhum é inventado",
  "settings.identity.assistantName": "Nome do assistente",
  "settings.identity.assistantNameHint":
    "Gravado em IDENTITY.md como name. Se ficar vazio, usa o nome integrado Quin.",
  "settings.identity.assistantNamePlaceholder": "ex.: Quin",
  "settings.identity.behavior.clampedItem": "{knob}: {from} → {to}",
  "settings.identity.behavior.clampedTitle": "Limitado",
  "settings.identity.behavior.description":
    "Lido do campo behavior do SOUL.md. Primeiro vêm os ajustes em vigor e depois tudo o que foi limitado ou descartado — a política de segurança não está em negociação.",
  "settings.identity.behavior.droppedReason.hard_bottom_line":
    "limite intransponível",
  "settings.identity.behavior.droppedReason.invalid_value": "valor inválido",
  "settings.identity.behavior.droppedReason.unauthorized_tool":
    "ferramenta não autorizada",
  "settings.identity.behavior.droppedReason.unknown_knob":
    "ajuste desconhecido",
  "settings.identity.behavior.droppedTitle":
    "Descartado (inseguro ou inválido — não está em vigor)",
  "settings.identity.behavior.empty":
    "A persona não declara nenhum ajuste de comportamento.",
  "settings.identity.behavior.knob.askBeforeNonDestructiveEdit":
    "Perguntar antes de edições não destrutivas",
  "settings.identity.behavior.knob.autoRunTests":
    "Executar testes automaticamente",
  "settings.identity.behavior.knob.languageStyle": "Preferência de redação",
  "settings.identity.behavior.knob.optionsCount": "Número de opções",
  "settings.identity.behavior.knob.planFirst": "Planejar primeiro",
  "settings.identity.behavior.knob.preferredToolOrder": "Ordem das ferramentas",
  "settings.identity.behavior.knob.proactiveness": "Proatividade",
  "settings.identity.behavior.knob.verbosity": "Nível de detalhe",
  "settings.identity.behavior.title": "Comportamento declarado pela persona",
  "settings.identity.description":
    "Estes são os arquivos de identidade (~/.quin/identity/*.md): o nome do assistente, como ele se dirige a você, sua persona e a relação de trabalho de vocês. Edite-os em qualquer editor — as mudanças valem na hora; valores definidos explicitamente nas configurações têm prioridade.",
  "settings.identity.directory": "Diretório de identidade",
  "settings.identity.directoryHint":
    "Os três arquivos ficam aqui e podem ser editados diretamente.",
  "settings.identity.dirtyHint": "Alterações não salvas",
  "settings.identity.effective": "Em vigor agora",
  "settings.identity.effectiveHint":
    "O nome e a forma de tratamento são resolvidos campo a campo como configurações > arquivos de identidade > padrão, então o valor de um arquivo nem sempre é o que está em vigor.",
  "settings.identity.effectiveValue":
    "{name} (origem: {source}) · tratamento: {address}",
  "settings.identity.export": "Exportar",
  "settings.identity.exportDone":
    "{count} arquivo(s) exportado(s) para {directory}",
  "settings.identity.externalChanged":
    "Os arquivos de identidade mudaram no disco. As edições não salvas são mantidas — recarregue quando quiser.",
  "settings.identity.import": "Importar",
  "settings.identity.importConfirm":
    "Importar de {directory} substitui os arquivos atuais (os que faltarem lá são ignorados). Continuar?",
  "settings.identity.importDone": "Arquivos de identidade importados",
  "settings.identity.loading": "Carregando arquivos de identidade…",
  "settings.identity.localOnly":
    "Este host não expõe as configurações de identidade",
  "settings.identity.openDirectory": "Abrir pasta",
  "settings.identity.outputStyle": "Persona do plugin",
  "settings.identity.outputStyle.dangling":
    "O plugin que fornecia a persona selecionada não existe mais (desinstalado ou renomeado), então os arquivos de identidade passam a valer.",
  "settings.identity.outputStyle.followSoul":
    "Seguir os arquivos de identidade (SOUL.md)",
  "settings.identity.outputStyleHint":
    "Escolher uma persona fornecida por um plugin vale mais que o SOUL.md dos arquivos de identidade (um estilo explícito por sessão ainda vence). {count} disponíveis.",
  "settings.identity.relationship": "Relação de trabalho",
  "settings.identity.relationship.client": "Cliente",
  "settings.identity.relationship.colleague": "Colega",
  "settings.identity.relationship.lead": "Linha de reporte",
  "settings.identity.relationship.mentor": "Mentor",
  "settings.identity.relationship.partner": "Sócio",
  "settings.identity.relationshipHint":
    "Gravado em USER.md como relationship; define um tom e um estilo de tratamento padrão.",
  "settings.identity.relationshipNone": "Não especificada",
  "settings.identity.reload": "Recarregar",
  "settings.identity.save": "Salvar nos arquivos de identidade",
  "settings.identity.saved": "Salvo",
  "settings.identity.saving": "Salvando…",
  "settings.identity.scan.hint":
    "São apenas avisos e nunca bloqueiam o salvamento: uma persona pode moldar o comportamento, mas a política de segurança lê campos estruturados e nunca a prosa.",
  "settings.identity.scan.item": "{source} linha {line} · {label}: {excerpt}",
  "settings.identity.scan.title": "Texto da persona que vale conferir",
  "settings.identity.settingsOverride":
    "Há valores explícitos nas configurações",
  "settings.identity.settingsOverrideHint":
    "Um nome ou forma de tratamento preenchido na seção acima anula o mesmo campo nos arquivos de identidade. Limpe essa seção para usar apenas os arquivos.",
  "settings.identity.soulName": "Nome da persona",
  "settings.identity.soulNameHint":
    "Gravado em SOUL.md como name; também é o nome do estilo de saída.",
  "settings.identity.soulNamePlaceholder": "ex.: Foco profundo",
  "settings.identity.soulPrompt": "Texto da persona",
  "settings.identity.soulPromptHint":
    "Gravado no corpo do SOUL.md e injetado como estilo de saída: tom, estilo e jeito de trabalhar.",
  "settings.identity.soulPromptPlaceholder":
    "ex.: Sem rodeios, comece pelas conclusões; pergunte em vez de supor.",
  "settings.identity.source.default": "padrão",
  "settings.identity.source.file": "arquivo de identidade",
  "settings.identity.source.setting": "configurações",
  "settings.identity.source.unset": "não definido",
  "settings.identity.title": "Nome e identidade",
  "settings.identity.userAddress": "Como ele se dirige a você",
  "settings.identity.userAddressHint":
    "Gravado em USER.md como address. Vazio significa que nenhuma forma de tratamento é usada — nenhuma é inventada.",
  "settings.identity.userAddressPlaceholder": "ex.: chefe",
  "settings.imageSafety.classifierUrl": "URL do serviço de revisão",
  "settings.imageSafety.classifierUrlHint":
    "Faça um POST para esta URL com { imageBase64, mimeType } e responda { blocked, reason?, score? }. Qualquer serviço local pode se adaptar a esse formato em cerca de vinte linhas.",
  "settings.imageSafety.classifierUrlMissing":
    "Ativado sem URL: a geração será recusada de imediato (nada é produzido sem revisão).",
  "settings.imageSafety.description":
    "A geração local de imagens não passa por moderação externa, então esta é uma proteção local da máquina. O julgamento é delegado ao serviço de revisão local que você indicar — o Quin Work só decide quando chamá-lo e se recusa a gerar quando não consegue. Não há verificações por listas de palavras.",
  "settings.imageSafety.enabled": "Ativar filtro de conteúdo",
  "settings.imageSafety.enabledHint":
    "Toda imagem gerada é enviada ao serviço de revisão antes de ser salva; se alguma for bloqueada, nada desta execução é salvo.",
  "settings.imageSafety.save": "Salvar",
  "settings.imageSafety.saved": "Salvo",
  "settings.imageSafety.threshold": "Limite de bloqueio",
  "settings.imageSafety.thresholdHint":
    "0–1, padrão 0,5. Usado apenas quando o serviço retorna uma pontuação (um bloqueio explícito tem prioridade). Deixe vazio para usar o padrão.",
  "settings.imageSafety.title": "Filtro de conteúdo gerado",
  "settings.integratedTerminalShell": "Shell do terminal integrado",
  "settings.integratedTerminalShell.auto": "Automático",
  "settings.integratedTerminalShellDescription":
    "Usado em novas sessões e em sessões restauradas após reiniciar o app. Sessões ativas mantêm o shell atual. No Windows, o Bash usa este shell; o modo Automático tenta o Git Bash e depois o cmd.exe.",
  "settings.interfaceMode": "Modo da interface",
  "settings.interfaceMode.coding": "Modo programação",
  "settings.interfaceMode.description":
    "O modo escritório foca em resumos e resultados. O modo programação mostra comandos, saídas e alterações de código.",
  "settings.interfaceMode.office": "Modo escritório",
  "settings.keepAwakeWhileRunning": "Manter o computador ativo",
  "settings.keepAwakeWhileRunningDescription":
    "Impede que o sistema entre em suspensão por inatividade. Você ainda pode suspendê-lo manualmente ou fechando a tampa. Somente desktop.",
  "settings.legacyImport.conflict.merge":
    "Mesclar: preencher o que falta e manter os dados existentes",
  "settings.legacyImport.conflict.overwrite":
    "Sobrescrever: substituir os dados existentes pelos da origem",
  "settings.legacyImport.conflict.skip": "Ignorar e informar (padrão)",
  "settings.legacyImport.conflictLabel": "Quando os mesmos dados já existem",
  "settings.legacyImport.credentialsHint":
    "Ignorado por padrão. Credenciais antigas podem já estar inválidas, então provavelmente será preciso entrar novamente.",
  "settings.legacyImport.credentialsLabel": "Importar também as credenciais",
  "settings.legacyImport.description":
    "Copia sessões, índice de tarefas, skills, fluxos de trabalho e memórias do diretório de dados da versão anterior para o atual. O diretório de origem é apenas lido, nunca alterado.",
  "settings.legacyImport.errorTitle": "Falha na importação",
  "settings.legacyImport.inspect": "Verificar",
  "settings.legacyImport.preview": "Pré-visualizar",
  "settings.legacyImport.reportCounts":
    "importados {copied}, ignorados {skipped}, falharam {failed}",
  "settings.legacyImport.reportSnapshot": "Instantâneo de reversão: {snapshot}",
  "settings.legacyImport.reportTitle": "Importação concluída",
  "settings.legacyImport.reportTitleDryRun":
    "Resultado da pré-visualização (nada foi gravado)",
  "settings.legacyImport.rollback": "Reverter para antes da importação",
  "settings.legacyImport.rollbackConfirmDescription":
    "Isso substitui {target} pelo instantâneo tirado antes da importação. Tudo o que foi gravado depois se perde, e a ação não pode ser desfeita.",
  "settings.legacyImport.rollbackConfirmTitle":
    "Sobrescrever os dados atuais com o instantâneo?",
  "settings.legacyImport.rollbackDone":
    "Revertido a partir do instantâneo: {target}",
  "settings.legacyImport.sourceLabel": "Diretório de dados de origem",
  "settings.legacyImport.sourcePlaceholder":
    "Caminho absoluto do diretório de dados antigo",
  "settings.legacyImport.start": "Iniciar importação",
  "settings.legacyImport.targetHint": "Será importado para: {target}",
  "settings.legacyImport.title": "Importar dados da versão anterior",
  "settings.legacyImport.unsupportedTitle": "Diretório de origem indisponível",
  "settings.lightTheme": "Tema de código claro",
  "settings.lightThemeDescription":
    "Tema de destaque usado no conteúdo de código na interface clara.",
  "settings.locale": "Idioma",
  "settings.locale.en-US": "English",
  "settings.locale.system": "Padrão do sistema",
  "settings.locale.zh-CN": "中文简体",
  "settings.localeDescription":
    "Escolha o idioma de exibição da interface do aplicativo.",
  "settings.mcp.create.open": "Adicionar servidor MCP",
  "settings.mcp.deleteConfirmAction": "Excluir servidor",
  "settings.mcp.deleteConfirmDescription":
    "Esta ação não pode ser desfeita. A configuração do servidor será removida do arquivo.",
  "settings.mcp.deleteConfirmTitle": 'Excluir o servidor MCP "{name}"?',
  "settings.mcp.description":
    "Gerencie as configurações de servidores MCP usadas pelo Quin Agent.",
  "settings.mcp.emptyDescription":
    "Adicione um servidor MCP para dar recursos extras ao agente.",
  "settings.mcp.emptyTitle": "Nenhum servidor MCP ainda",
  "settings.mcp.failure.adviceTitle": "Etapas sugeridas",
  "settings.mcp.failure.coding_plan_required":
    "Esta conta não tem um Coding Plan. Compre ou configure um Coding Plan para usar este servidor MCP.",
  "settings.mcp.failure.config_invalid":
    "A configuração do MCP é inválida. Verifique as configurações do servidor.",
  "settings.mcp.failure.connection_failed":
    "Falha ao conectar ao servidor MCP. Tente novamente mais tarde.",
  "settings.mcp.failure.connection_timeout":
    "A conexão com o servidor MCP expirou. Tente novamente mais tarde.",
  "settings.mcp.failure.errorDetails": "Detalhes do erro",
  "settings.mcp.failure.network_unreachable":
    "Não foi possível conectar ao servidor MCP. Verifique a rede, o proxy e a URL do servidor.",
  "settings.mcp.failure.not_authenticated":
    "Você não está conectado. Entre no Quin para usar este servidor MCP.",
  "settings.mcp.failure.oauth_authorization_failed":
    "A autorização do MCP não foi concluída ou expirou. Autorize novamente.",
  "settings.mcp.failure.official_origin_untrusted":
    "A URL do servidor MCP não passou na verificação de segurança. A conexão foi bloqueada.",
  "settings.mcp.failure.process_start_failed":
    "O processo do MCP não conseguiu iniciar.",
  "settings.mcp.failure.protocol_error":
    "A solicitação do protocolo MCP falhou. O cliente e o servidor podem ser incompatíveis.",
  "settings.mcp.failure.protocol_negotiation_failed":
    "A negociação do protocolo MCP falhou. A versão do servidor pode ser incompatível. Tente editar este servidor e mudar a versão do protocolo para Compatibilidade legada.",
  "settings.mcp.failure.rate_limited":
    "Muitas solicitações MCP. Tente novamente mais tarde.",
  "settings.mcp.failure.runtime_unavailable":
    "O runtime do MCP não está disponível. Verifique o plugin e as dependências locais.",
  "settings.mcp.failure.server_internal_error":
    "O serviço MCP encontrou um erro interno. Tente novamente mais tarde.",
  "settings.mcp.failure.server_not_found":
    "O servidor MCP não foi encontrado. Verifique a configuração do plugin ou do servidor.",
  "settings.mcp.failure.server_unavailable":
    "O serviço MCP está temporariamente indisponível. Tente novamente mais tarde.",
  "settings.mcp.failure.status_unavailable":
    "Não foi possível obter o status do MCP. Atualize ou reinicie o agente.",
  "settings.mcp.failure.technicalDetails": "Detalhes",
  "settings.mcp.failure.tool_list_failed":
    "Conectado ao servidor MCP, mas não foi possível obter a lista de ferramentas.",
  "settings.mcp.failure.unexpected_disconnect":
    "A conexão MCP foi encerrada inesperadamente.",
  "settings.mcp.failureAdvice.config_invalid":
    "Verifique o comando, os argumentos, o endereço do servidor e as variáveis de ambiente do MCP. Corrija a configuração e atualize o status.",
  "settings.mcp.failureAdvice.connection_failed":
    "Use o erro abaixo para verificar se o servidor está em execução e se a configuração e a rede estão corretas. Corrija o problema e atualize o status.",
  "settings.mcp.failureAdvice.connection_timeout":
    "Confirme se o servidor está em execução, verifique a rede e o proxy e revise os logs do servidor. Se a inicialização for lenta, verifique o tempo limite de conexão configurado.",
  "settings.mcp.failureAdvice.network_unreachable":
    "Verifique se o dispositivo que executa o MCP consegue acessar o endereço do servidor. Revise as configurações de proxy, VPN, firewall e porta.",
  "settings.mcp.failureAdvice.oauth_authorization_failed":
    "Abra novamente o link de autorização deste servidor MCP. Conclua a autorização no navegador, volte ao Quin e atualize o status.",
  "settings.mcp.failureAdvice.process_start_failed":
    "No dispositivo que executa este MCP, verifique o comando de inicialização, o diretório de trabalho, os caminhos dos scripts e as permissões de execução. Instale as dependências Python a partir do arquivo de requisitos do plugin (como requirements.txt), usando o interpretador ou ambiente virtual desse comando. Para MCPs em Node, verifique o Node.js e as dependências do pacote. Atualize após corrigir o ambiente.",
  "settings.mcp.failureAdvice.protocol_error":
    "Verifique as versões do MCP do cliente e do servidor e revise os erros de protocolo nos logs do servidor. Atualize o plugin ou o servidor, se necessário.",
  "settings.mcp.failureAdvice.protocol_negotiation_failed":
    "Verifique as versões do MCP compatíveis com o servidor. Para um servidor mais antigo, experimente o modo Compatibilidade legada na configuração. Certifique-se de que logs comuns não sejam gravados na saída do protocolo.",
  "settings.mcp.failureAdvice.rate_limited":
    "Interrompa as tentativas repetidas. Atualize depois que o limite de taxa for liberado e verifique os limites de solicitações da conta.",
  "settings.mcp.failureAdvice.runtime_unavailable":
    "No dispositivo que executa este MCP, instale ou configure o runtime necessário e verifique se o Quin consegue encontrar o comando de inicialização.",
  "settings.mcp.failureAdvice.server_internal_error":
    "Tente novamente mais tarde. Se o problema persistir, compartilhe o erro abaixo e o ID da solicitação, se houver, com o provedor do serviço.",
  "settings.mcp.failureAdvice.server_not_found":
    "Verifique o endereço do servidor, o caminho e a versão do plugin. Se o endereço vier de um plugin, procure atualizações ou entre em contato com o fornecedor do plugin.",
  "settings.mcp.failureAdvice.server_unavailable":
    "Atualize o status mais tarde. Se o problema persistir, compartilhe o erro abaixo e o ID da solicitação, se houver, com o provedor do serviço.",
  "settings.mcp.failureAdvice.status_unavailable":
    "Atualize o status. Se continuar indisponível, reinicie o agente e verifique os logs no dispositivo correspondente.",
  "settings.mcp.failureAdvice.tool_list_failed":
    "Revise os logs do servidor e confirme que tools/list retorna uma lista de ferramentas MCP válida; em seguida, atualize o status.",
  "settings.mcp.failureAdvice.unexpected_disconnect":
    "Revise o erro abaixo e os logs do servidor. Verifique se o processo foi encerrado, se falta alguma dependência ou se a conexão foi interrompida; em seguida, atualize o status.",
  "settings.mcp.form.add": "Adicionar",
  "settings.mcp.form.args": "Argumentos (separados por espaço)",
  "settings.mcp.form.backToList": "Voltar",
  "settings.mcp.form.command": "Comando",
  "settings.mcp.form.createDescription":
    "Preencha a nova configuração do MCP e salve para voltar à lista.",
  "settings.mcp.form.createTitle": "Novo servidor MCP",
  "settings.mcp.form.editDescription":
    "Modifique a configuração atual do MCP e salve para voltar à lista.",
  "settings.mcp.form.editTitle": "Editar servidor MCP",
  "settings.mcp.form.envOptional": "Variáveis de ambiente (opcional)",
  "settings.mcp.form.fullConfig": "Configuração completa",
  "settings.mcp.form.headersOptional": "Cabeçalhos (opcional)",
  "settings.mcp.form.jsonParseError": "Falha ao analisar o JSON",
  "settings.mcp.form.mode.form": "Formulário",
  "settings.mcp.form.name": "Nome",
  "settings.mcp.form.pasteHintMiddle": "ou",
  "settings.mcp.form.pasteHintPrefix": "Você pode colar",
  "settings.mcp.form.pasteHintSuffix": ".",
  "settings.mcp.form.protocolVersion": "Versão do protocolo",
  "settings.mcp.form.protocolVersion.auto": "Automático (recomendado)",
  "settings.mcp.form.protocolVersion.legacy": "Compatibilidade legada",
  "settings.mcp.form.protocolVersion.modern": "v2",
  "settings.mcp.form.timeoutMs": "Tempo limite (ms)",
  "settings.mcp.form.type": "Tipo",
  "settings.mcp.form.type.sse": "SSE (Server-Sent Events)",
  "settings.mcp.form.type.stdio": "stdio (comando local)",
  "settings.mcp.group.local": "Servidores MCP configurados",
  "settings.mcp.group.plugin": "Servidores MCP de plugins",
  "settings.mcp.host.active": "Integrado ao Host",
  "settings.mcp.host.activeDescription":
    "O Quin Work fornece este servidor MCP para o plugin {pluginName}. Sua identidade de execução é gerenciada pelo Host.",
  "settings.mcp.import.action": "Importar",
  "settings.mcp.import.open": "Importar servidores MCP de agentes externos",
  "settings.mcp.oauth.openAuthorization": "Abrir autorização",
  "settings.mcp.plugin.active": "Integrado",
  "settings.mcp.plugin.activeDescription":
    "Este servidor MCP é fornecido por um plugin ativado e é gerenciado por esse plugin.",
  "settings.mcp.plugin.authorizationRequired": "Autorização necessária",
  "settings.mcp.plugin.authorizationRequiredDescription":
    "Abra a autorização para concluir a conexão deste servidor MCP do plugin.",
  "settings.mcp.plugin.connected": "Conectado",
  "settings.mcp.plugin.connectedDescription":
    "Este servidor MCP do plugin está conectado e disponível.",
  "settings.mcp.plugin.connecting": "Conectando",
  "settings.mcp.plugin.connectingDescription":
    "Este servidor MCP do plugin está se conectando ao runtime.",
  "settings.mcp.plugin.disabled": "Plugin desativado",
  "settings.mcp.plugin.disabledDescription":
    "Este servidor MCP está integrado a um plugin. Ative o plugin para carregá-lo.",
  "settings.mcp.plugin.disconnected": "Desconectado",
  "settings.mcp.plugin.disconnectedDescription":
    "Este servidor MCP do plugin está carregado, mas não está conectado no momento.",
  "settings.mcp.plugin.unavailable": "Não carregado",
  "settings.mcp.plugin.unavailableDescription":
    "Este plugin declara o servidor MCP, mas ele não está carregado no momento. Verifique o diagnóstico do plugin.",
  "settings.mcp.refreshFailed": "Falha ao atualizar o status do MCP: {error}",
  "settings.mcp.remoteContext": "Espaço de trabalho remoto atual: {target}",
  "settings.mcp.remoteSync.empty":
    "Nenhum servidor MCP de usuário local encontrado.",
  "settings.mcp.remoteSync.existing": "Já existe no remoto",
  "settings.mcp.remoteSync.failed": "Falhou",
  "settings.mcp.remoteSync.filteredEmpty":
    "Todos os servidores MCP de usuário locais já existem no host remoto.",
  "settings.mcp.remoteSync.loading": "Carregando servidores MCP locais...",
  "settings.mcp.remoteSync.noSelection":
    "Selecione pelo menos um servidor MCP ausente.",
  "settings.mcp.remoteSync.open": "Sincronizar MCP",
  "settings.mcp.remoteSync.resultEmpty":
    "Nenhum resultado de sincronização de MCP foi retornado.",
  "settings.mcp.remoteSync.selectAll": "Selecionar tudo",
  "settings.mcp.remoteSync.selectionCount": "{selected}/{total} selecionados",
  "settings.mcp.remoteSync.showExisting":
    "Mostrar servidores MCP remotos existentes",
  "settings.mcp.remoteSync.skipped": "Ignorado",
  "settings.mcp.remoteSync.start": "Sincronizar selecionados",
  "settings.mcp.remoteSync.synced": "Sincronizado",
  "settings.mcp.remoteSync.syncing": "Sincronizando servidores MCP...",
  "settings.mcp.remoteSync.target": "Destino: {target}",
  "settings.mcp.remoteSync.title":
    "Sincronizar servidores MCP com o destino remoto",
  "settings.mcp.remoteSync.warningDescription":
    "A sincronização copia a configuração dos servidores MCP de usuário locais para o host remoto. URLs MCP HTTP são copiadas e caminhos MCP do sistema de arquivos são reescritos para o espaço de trabalho remoto escolhido, mas não é possível garantir todos os dados dependentes e capacidades do ambiente do sistema. Se um servidor MCP ficar indisponível por causa do ambiente remoto, de permissões ou de dependências ausentes, instale-o ou adicione as dependências no servidor remoto.",
  "settings.mcp.remoteSync.warningTitle":
    "Disponibilidade de dados e ambiente do MCP",
  "settings.mcp.searchPlaceholder": "Pesquisar servidores MCP…",
  "settings.mcp.status.connectedReason": "Conectado e disponível.",
  "settings.mcp.status.connectingReason": "Conectando ao runtime do MCP.",
  "settings.mcp.status.disconnectedReason":
    "O servidor MCP não está conectado.",
  "settings.mcp.status.errorReason":
    "O servidor MCP não conseguiu se conectar.",
  "settings.mcp.status.toolCount": "{count} ferramentas",
  "settings.mcp.status.unknownReason":
    "O status do servidor MCP não está disponível.",
  "settings.mcp.statusOnlyUnsupported":
    "Este Quin Agent não consegue atualizar o status do OAuth. Atualize ou reinicie o Quin e, em seguida, reabra as configurações de MCP para fazer uma atualização completa.",
  "settings.mcp.trust.action": "Confiar",
  "settings.mcp.trust.deny": "Negar",
  "settings.mcp.trust.failed":
    "A declaração mudou ou a confiança não está disponível. Atualize e tente novamente.",
  "settings.mcp.trust.pending": "A declaração atual aguarda confiança",
  "settings.mcp.trust.pendingRemote":
    "A declaração atual aguarda confiança. Aprove-a no aplicativo de desktop para conectar.",
  "settings.mcp.trust.revoke": "Revogar confiança",
  "settings.mcp.trust.trusted": "Declaração atual confiável",
  "settings.mcpServers.import.clearAll": "Limpar tudo",
  "settings.mcpServers.import.collapseSource": "Ocultar servidores MCP",
  "settings.mcpServers.import.deselectSource":
    "Desmarcar todos os servidores MCP desta origem",
  "settings.mcpServers.import.empty":
    "Nenhum servidor MCP importável encontrado. Verifique os arquivos de configuração MCP do agente externo e procure novamente.",
  "settings.mcpServers.import.expandSource": "Mostrar servidores MCP",
  "settings.mcpServers.import.failed": "Falhou",
  "settings.mcpServers.import.finish": "Concluído",
  "settings.mcpServers.import.imported": "Importado",
  "settings.mcpServers.import.importing":
    "Importando servidores MCP para o Quin",
  "settings.mcpServers.import.itemCount": "{count} servidores MCP",
  "settings.mcpServers.import.open":
    "Importar servidores MCP de agentes externos",
  "settings.mcpServers.import.resultEmpty":
    "Nenhum resultado de servidor MCP foi retornado.",
  "settings.mcpServers.import.resultList": "Resultados dos servidores MCP",
  "settings.mcpServers.import.scanning":
    "Procurando servidores MCP importáveis...",
  "settings.mcpServers.import.scope.global": "Global",
  "settings.mcpServers.import.scope.project": "Projeto",
  "settings.mcpServers.import.scopeEmpty":
    "Nenhum servidor MCP encontrado neste escopo.",
  "settings.mcpServers.import.scopeLabel": "Escopo",
  "settings.mcpServers.import.selectAll": "Selecionar tudo",
  "settings.mcpServers.import.selectSource":
    "Selecionar todos os servidores MCP desta origem",
  "settings.mcpServers.import.selectionCount":
    "{selected}/{total} selecionados",
  "settings.mcpServers.import.skipReason.sameNameExists":
    "O servidor já existe",
  "settings.mcpServers.import.skipped": "Ignorado",
  "settings.mcpServers.import.start": "Importar servidores MCP selecionados",
  "settings.mcpServers.import.summary":
    "{count} servidores MCP importáveis encontrados",
  "settings.mcpServers.import.target.global": "Importar para Global",
  "settings.mcpServers.import.target.project": "Importar para Projeto",
  "settings.mcpServers.import.targetLabel": "Destino da importação",
  "settings.mcpServers.import.title":
    "Importar servidores MCP de agentes externos",
  "settings.mcpTitle": "Servidores MCP",
  "settings.memory": "Memória",
  "settings.memory.badge.ignored": "Ignorado",
  "settings.memory.badge.pinned": "Fixado",
  "settings.memory.clear": "Limpar memórias",
  "settings.memory.clearConfirm":
    "Limpar as {count} memórias deste espaço de trabalho? As cópias exportadas não são afetadas, mas a limpeza não pode ser desfeita.",
  "settings.memory.editor.back": "Voltar às memórias",
  "settings.memory.editor.confidence": "Confiança",
  "settings.memory.editor.confidence.high": "Alta",
  "settings.memory.editor.confidence.low": "Baixa",
  "settings.memory.editor.confidence.medium": "Média",
  "settings.memory.editor.confidence.unrated": "Não avaliada",
  "settings.memory.editor.confidenceDescription":
    "Sua certeza de que esta memória continuará útil. “Não avaliada” não é o mesmo que “baixa”, então entradas não avaliadas nunca são retiradas por baixa confiança.",
  "settings.memory.editor.conflict":
    "O arquivo mudou no disco (a extração de memórias pode tê-lo gravado). Recarregue antes de salvar.",
  "settings.memory.editor.content": "Conteúdo da memória",
  "settings.memory.editor.copySessionId": "Copiar ID da sessão",
  "settings.memory.editor.deleteConfirm":
    "Excluir esta memória? Isso não pode ser desfeito.",
  "settings.memory.editor.expiresAt": "Expira em",
  "settings.memory.editor.expiresAtDescription":
    "Deixa de ser injetada ao fim desse dia. Deixe vazio para não expirar.",
  "settings.memory.editor.ignore": "Ignorar",
  "settings.memory.editor.ignoreDescription":
    "Mantenha esta memória fora da recuperação. O arquivo permanece no disco e você pode desfazer a qualquer momento.",
  "settings.memory.editor.indexReadOnly":
    "O Quin Work mantém o MEMORY.md automaticamente, por isso ele não pode ser editado nem excluído aqui.",
  "settings.memory.editor.invalidated": "Marcar como inválida",
  "settings.memory.editor.invalidatedDescription":
    "Fatos novos invalidaram esta memória: o arquivo permanece no disco, mas não é mais injetado.",
  "settings.memory.editor.jumpOtherWorkspace":
    "Não é possível confirmar que esta memória pertence ao espaço de trabalho atual, então ela não é aberta aqui (copie o ID da sessão para encontrá-la).",
  "settings.memory.editor.jumpSession": "Voltar para a sessão",
  "settings.memory.editor.originSession": "Da sessão",
  "settings.memory.editor.pin": "Fixar",
  "settings.memory.editor.pinDescription":
    "Inclua esta memória em toda solicitação, sem competir pela pontuação de recuperação.",
  "settings.memory.editor.reload": "Recarregar",
  "settings.memory.editor.revert": "Reverter alterações",
  "settings.memory.editor.saving": "Salvando…",
  "settings.memory.editor.sessionCopied": "Copiado",
  "settings.memory.editor.stale": "Atualizado no disco",
  "settings.memory.mergeConfirm":
    "Mesclar 「{source}」 em 「{target}」? O conteúdo de {source} é anexado a {target} com uma marca de origem, e então {source} é excluído.",
  "settings.memory.mergeInto": "Mesclar em…",
  "settings.memory.sweep.apply": "Limpar estas entradas",
  "settings.memory.sweep.dismiss": "Agora não",
  "settings.memory.sweep.reason.expired": "Expirada ({date})",
  "settings.memory.sweep.reason.invalidated":
    "Substituída por fatos mais recentes",
  "settings.memory.sweep.title": "Recomenda-se limpar {count} memórias",
  "settings.memory.sweepInterval": "Intervalo de verificação (horas)",
  "settings.memory.sweepIntervalDescription":
    "Com que frequência as memórias são verificadas quanto a expiração, invalidação e duplicatas. Apenas relata — nada é excluído automaticamente. Use 0 para desativar a verificação agendada.",
  "settings.memory.viewer.collapse": "Recolher itens de memória",
  "settings.memory.viewer.description":
    "Navegue pelas memórias salvas por espaço de trabalho neste dispositivo.",
  "settings.memory.viewer.disabled":
    "Ative a Memória do espaço de trabalho para ver as memórias salvas.",
  "settings.memory.viewer.empty": "Nenhuma memória do espaço de trabalho salva",
  "settings.memory.viewer.expand": "Expandir itens de memória",
  "settings.memory.viewer.fileChanged":
    "Este arquivo de memória foi atualizado durante a leitura. Abra-o novamente ou atualize a lista de arquivos.",
  "settings.memory.viewer.fileDeleted":
    "Este arquivo de memória foi excluído. Atualize a lista de arquivos.",
  "settings.memory.viewer.fileLoading": "Carregando arquivo…",
  "settings.memory.viewer.fileTooLarge":
    "Este arquivo de memória excede o limite de pré-visualização de 5 MiB.",
  "settings.memory.viewer.files": "Arquivos",
  "settings.memory.viewer.filesEmpty":
    "Este espaço de trabalho ainda não tem memórias.",
  "settings.memory.viewer.indexMissing": "MEMORY.md (não gerado)",
  "settings.memory.viewer.itemCount.one": "{count} item",
  "settings.memory.viewer.itemCount.other": "{count} itens",
  "settings.memory.viewer.loading": "Carregando memórias…",
  "settings.memory.viewer.localOnly":
    "Os detalhes da memória estão disponíveis apenas no app desktop local. Abra as configurações de Memória nele para visualizá-los.",
  "settings.memory.viewer.match.content": "Correspondência: conteúdo",
  "settings.memory.viewer.match.description": "Correspondência: descrição",
  "settings.memory.viewer.match.name": "Correspondência: nome",
  "settings.memory.viewer.memoryCount.one": "{count} memória",
  "settings.memory.viewer.memoryCount.other": "{count} memórias",
  "settings.memory.viewer.noSelection":
    "Selecione um arquivo de memória para pré-visualizá-lo.",
  "settings.memory.viewer.projectsDescription":
    "Selecione um projeto para ver todas as memórias salvas dele.",
  "settings.memory.viewer.refresh": "Atualizar",
  "settings.memory.viewer.searchEmpty": "Nenhum arquivo de memória encontrado.",
  "settings.memory.viewer.searchPlaceholder": "Pesquisar arquivos de memória…",
  "settings.memory.viewer.searchReading":
    "Lendo o conteúdo das entradas para pesquisar…",
  "settings.memory.viewer.searchSkipped":
    "{count} entradas não foram pesquisadas (não foi possível ler o conteúdo).",
  "settings.memory.viewer.title": "Memórias salvas do espaço de trabalho",
  "settings.memory.viewer.tree": "Arquivos de memória",
  "settings.memory.viewer.updated.date": "{date} {time}",
  "settings.memory.viewer.updated.dateMonthDay": "{day}/{month}",
  "settings.memory.viewer.updated.dateYearMonthDay": "{day}/{month}/{year}",
  "settings.memory.viewer.updated.justNow": "Agora mesmo",
  "settings.memory.viewer.updated.minutesAgo": "Há {count} min",
  "settings.memory.viewer.updated.today": "Hoje {time}",
  "settings.memory.viewer.updated.weekday": "{weekday} {time}",
  "settings.memory.viewer.updated.weekdayZh": "周{weekday}",
  "settings.memory.viewer.updated.yesterday": "Ontem {time}",
  "settings.memory.viewer.workspaceSearchEmpty":
    "Nenhum espaço de trabalho encontrado.",
  "settings.memory.viewer.workspaceSearchPlaceholder":
    "Pesquisar espaços de trabalho…",
  "settings.memory.viewer.workspaces": "Espaços de trabalho",
  "settings.memory.workspaceMemory": "Memória do espaço de trabalho",
  "settings.memoryDescription":
    "Salve e reutilize contexto de longo prazo nos espaços de trabalho. Aplica-se a novas sessões e pode aumentar as solicitações ao modelo e os custos de tokens.",
  "settings.messageStreamShowReasoning": "Mostrar raciocínio",
  "settings.messageStreamShowReasoningDescription":
    "Mostra o raciocínio completo no fluxo de mensagens. Quando desativado, o primeiro item de raciocínio de cada turno continua visível.",
  "settings.messageStreamShowTodos": "Mostrar lista de tarefas",
  "settings.messageStreamShowTodosDescription":
    "Mostra os cartões da ferramenta Todo no fluxo de mensagens. ",
  "settings.migration.badge.localOnly": "Registros locais do Claude",
  "settings.migration.badge.manualOnly": "Somente manual",
  "settings.migration.candidatesCount": "{count} candidatas",
  "settings.migration.candidatesDescription":
    "Selecione uma ou mais sessões para importar. Cada sessão importada é gravada na lista de tarefas do seu próprio espaço de trabalho.",
  "settings.migration.candidatesTitle": "Candidatas",
  "settings.migration.clearSelection": "Limpar",
  "settings.migration.currentWorkspace": "Espaço de trabalho atual",
  "settings.migration.currentWorkspaceDescription":
    "Este é apenas um filtro opcional. Se você não escolher o espaço de trabalho atual, a verificação abrangerá todos os registros do Claude.",
  "settings.migration.emptyDescription":
    'Ajuste os filtros e clique em "Verificar sessões" para carregar os resultados correspondentes.',
  "settings.migration.emptyTitle": "Nenhuma sessão candidata ainda",
  "settings.migration.failedTitle": "Falhas",
  "settings.migration.filtersDescription":
    "Filtre por espaço de trabalho, atividade recente e quantidade de resultados e, em seguida, busque manualmente as sessões candidatas.",
  "settings.migration.filtersTitle": "Filtros",
  "settings.migration.importFailedDescription": "Falha na migração: {error}",
  "settings.migration.importFailedTitle": "Falha na importação",
  "settings.migration.importSelected": "Importar selecionadas",
  "settings.migration.limitHint":
    "Esta verificação retornará até {max} sessões.",
  "settings.migration.limitLabel": "Máximo de resultados",
  "settings.migration.noticeDescription":
    "A migração copia os arquivos jsonl nativos e gera snapshots mínimos das tarefas. Sem filtro de espaço de trabalho, a verificação abrange todos os registros do Claude e importa cada sessão de volta para o seu próprio espaço de trabalho de origem.",
  "settings.migration.noticeTitle": "Como a migração funciona",
  "settings.migration.range.30d": "Últimos 30 dias",
  "settings.migration.range.7d": "Últimos 7 dias",
  "settings.migration.range.90d": "Últimos 90 dias",
  "settings.migration.range.all": "Todo o período",
  "settings.migration.rangeLabel": "Atividade recente",
  "settings.migration.reason.session_not_found_or_workspace_mismatch":
    "A sessão de origem não foi encontrada ou não corresponde mais ao filtro de espaço de trabalho atual.",
  "settings.migration.resultSummary":
    "Importadas: {imported}, ignoradas: {skipped}, com falha: {failed}.",
  "settings.migration.resultTitle": "Resultado da última migração",
  "settings.migration.scan": "Verificar sessões",
  "settings.migration.scanFailedDescription":
    "Falha ao ler o histórico nativo do Claude: {error}",
  "settings.migration.scanFailedTitle": "Falha na verificação",
  "settings.migration.sectionDescription":
    "Verifique o histórico nativo do Claude Code nesta máquina, filtre opcionalmente por espaço de trabalho e período de atividade e importe as sessões selecionadas para as listas de tarefas correspondentes do Quin.",
  "settings.migration.sectionTitle": "Migração do histórico do Claude",
  "settings.migration.selectAll": "Selecionar tudo",
  "settings.migration.selectedCount": "{count} selecionadas",
  "settings.migration.skippedTitle": "Ignoradas",
  "settings.migration.sourceDirectory": "Diretório de origem",
  "settings.migration.title": "Migração",
  "settings.migration.unsupported.desktopOnly":
    "No momento, a migração está disponível apenas no desktop.",
  "settings.migration.unsupported.title": "A migração não está disponível aqui",
  "settings.migration.updatedAt": "Última atividade: {time}",
  "settings.migration.workspaceEmpty":
    "Nenhum espaço de trabalho ativo nesta página. Você ainda pode verificar todos os registros.",
  "settings.migration.workspaceFilter.all": "Todos os espaços de trabalho",
  "settings.migration.workspaceFilter.current":
    "Somente o espaço de trabalho atual",
  "settings.migration.workspaceFilterLabel": "Filtro de espaço de trabalho",
  "settings.migration.workspacePathLabel": "Espaço de trabalho",
  "settings.mobile.title": "Celular",
  "settings.modelIoFullRetention": "Manter E/S completa do modelo",
  "settings.modelIoFullRetentionDescription":
    "Mantém as solicitações e respostas completas do modelo, sem compressão, limites de tamanho ou exclusão automática.",
  "settings.modelIoPersist": "Gravar E/S do modelo em disco",
  "settings.modelIoPersistDescription":
    "Desativado por padrão. Quando ativado, as requisições e respostas do modelo ficam nesta máquina para depuração; desative novamente para parar de gravar.",
  "settings.modelProvider.accountProviderConfigMissing":
    "A configuração do provedor da conta não está disponível. Atualize e tente novamente.",
  "settings.modelProvider.add": "Adicionar provedor",
  "settings.modelProvider.addFromCatalog": "Catálogo de provedores",
  "settings.modelProvider.addModel": "Adicionar modelo",
  "settings.modelProvider.addProviderAction": "Adicionar provedor",
  "settings.modelProvider.addProviderDescription":
    "Configure um endpoint de API personalizado e um modelo inicial.",
  "settings.modelProvider.addProviderModelReminder":
    "Adicione pelo menos um modelo antes de adicionar o provedor.",
  "settings.modelProvider.addProviderTitle": "Adicionar provedor de modelos",
  "settings.modelProvider.addPureCustom": "Endpoint personalizado",
  "settings.modelProvider.advanced": "Configurações avançadas",
  "settings.modelProvider.advancedConfig": "Configurações avançadas",
  "settings.modelProvider.anthropicEndpoint": "Endpoint da Anthropic",
  "settings.modelProvider.anthropicEndpointPlaceholder":
    "ex.: https://api.anthropic.com",
  "settings.modelProvider.apiFormat": "Formato da API",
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
  "settings.modelProvider.apiKey": "Chave de API",
  "settings.modelProvider.apiKeyDisabledHint":
    "Defina uma chave de API para ativar este provedor.",
  "settings.modelProvider.apiKeyPlaceholder": "Insira a chave de API",
  "settings.modelProvider.baseUrl": "URL base",
  "settings.modelProvider.baseUrlPlaceholder": "https://api.example.com/v1",
  "settings.modelProvider.cancel": "Cancelar",
  "settings.modelProvider.capabilities": "Recursos do modelo",
  "settings.modelProvider.capability.embedding": "Embeddings",
  "settings.modelProvider.capability.image": "Geração de imagens",
  "settings.modelProvider.capability.stt": "Reconhecimento de voz (ASR)",
  "settings.modelProvider.capability.text": "Texto",
  "settings.modelProvider.capability.tts": "Síntese de voz (TTS)",
  "settings.modelProvider.capability.ocr": "OCR",
  "settings.modelProvider.capability.video": "Geração de vídeo",
  "settings.modelProvider.capabilityHint":
    "Capacidades não marcadas nunca são roteadas para este provedor; texto é o padrão e não pode ser desativado.",
  "settings.modelProvider.catalogProviderEmpty": "Nenhum provedor encontrado",
  "settings.modelProvider.catalogProviderSearch": "Pesquisar provedores",
  "settings.modelProvider.catalogProviderSelect": "Selecionar provedor",
  "settings.modelProvider.claudeMapping": "Mapeamento de modelos Claude",
  "settings.modelProvider.claudeMappingDescription":
    "Escolha um modelo correspondente para cada slot de modelo do Claude",
  "settings.modelProvider.codingPlan.audience.enterprise": "Empresarial",
  "settings.modelProvider.codingPlan.audience.personal": "Individual",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.bigmodel.plan.lite.summary":
    "Cota de uso básica",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.bigmodel.plan.max.summary":
    "20x a cota de uso do Lite + todos os benefícios do Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.bigmodel.plan.pro.summary":
    "5x a cota de uso do Lite + todos os benefícios do Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail0":
    "Cota de uso básica",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail1":
    "Iteração leve para repositórios pequenos",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail2":
    "Modelos mais recentes liberados gradualmente",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.lite.detail3":
    "Mais de 20 ferramentas de programação",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail0":
    "20x a cota de uso do Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail1":
    "Trabalho aprofundado em repositórios médios e grandes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail2":
    "Acesso antecipado aos modelos mais recentes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.max.detail3":
    "Prioridade de recursos em horários de pico",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail0":
    "5x a cota de uso do Lite",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail1":
    "Desenvolvimento diário para repositórios médios",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail2":
    "Acesso prioritário aos modelos mais recentes",
  "settings.modelProvider.codingPlan.bigmodel.purchase.plan.pro.detail3":
    "Ferramentas MCP selecionadas",
  "settings.modelProvider.codingPlan.bigmodel.registerAction": "Registrar",
  "settings.modelProvider.codingPlan.bigmodel.unregisteredHint":
    "Esta conta BigModel ainda não está registrada. Registre-se primeiro.",
  "settings.modelProvider.codingPlan.billingDiscountInfo.open":
    "Ver detalhes da campanha de cota de 150%",
  "settings.modelProvider.codingPlan.cancelUpgrade": "Voltar",
  "settings.modelProvider.codingPlan.checkingPlans": "Verificando...",
  "settings.modelProvider.codingPlan.connect": "Conectar ao {provider}",
  "settings.modelProvider.codingPlan.currentPlan": "Atual",
  "settings.modelProvider.codingPlan.description.checking":
    "Verificando os benefícios do Coding Plan com a chave de API do provedor atual.",
  "settings.modelProvider.codingPlan.description.credentialFailed":
    "Falha ao obter seu plano. Entre novamente e tente outra vez.",
  "settings.modelProvider.codingPlan.description.disconnected":
    "Conecte-se para ver os benefícios do Coding Plan.",
  "settings.modelProvider.codingPlan.description.notPurchased":
    "Nenhum Coding Plan ativo foi encontrado para a chave de API ou conta atual.",
  "settings.modelProvider.codingPlan.description.purchased":
    "O Coding Plan está ativo e pode ser usado por este provedor.",
  "settings.modelProvider.codingPlan.description.unavailable":
    "Não foi possível verificar os benefícios do Coding Plan. Conecte-se novamente e tente outra vez.",
  "settings.modelProvider.codingPlan.description.unsupported":
    "Este provedor ainda não é compatível com a verificação de status do Coding Plan.",
  "settings.modelProvider.codingPlan.disconnect": "Desvincular",
  "settings.modelProvider.codingPlan.dynamicUnsupportedDescription":
    "No momento, a assinatura no app está disponível apenas para o Coding Plan da Z.ai / BigModel.",
  "settings.modelProvider.codingPlan.dynamicUnsupportedTitle":
    "Planos dinâmicos não disponíveis",
  "settings.modelProvider.codingPlan.enterprise.amountDetails":
    "Detalhes do valor",
  "settings.modelProvider.codingPlan.enterprise.autoRenewAuthorization":
    "Você nos autoriza a ativar a renovação automática para você",
  "settings.modelProvider.codingPlan.enterprise.balanceAvailable":
    "Disponível {amount}",
  "settings.modelProvider.codingPlan.enterprise.balanceTitle":
    "Dedução do saldo",
  "settings.modelProvider.codingPlan.enterprise.benefitBilling":
    "Cobrança e pagamento centralizados",
  "settings.modelProvider.codingPlan.enterprise.benefitQuota":
    "Cota de programação da equipe",
  "settings.modelProvider.codingPlan.enterprise.benefitSeats":
    "Acesso de equipe por licença",
  "settings.modelProvider.codingPlan.enterprise.calculateDescription":
    "O valor do pagamento será atualizado quando a estimativa do pedido estiver pronta.",
  "settings.modelProvider.codingPlan.enterprise.calculating": "Calculando",
  "settings.modelProvider.codingPlan.enterprise.cancel": "Cancelar",
  "settings.modelProvider.codingPlan.enterprise.cashBalance":
    "Saldo em dinheiro",
  "settings.modelProvider.codingPlan.enterprise.cashBalanceDeduction":
    "Dedução do saldo em dinheiro",
  "settings.modelProvider.codingPlan.enterprise.choosePurchaseMethod":
    "Forma de serviço",
  "settings.modelProvider.codingPlan.enterprise.configTitle":
    "Configuração do plano de equipe",
  "settings.modelProvider.codingPlan.enterprise.confirmPay":
    "Confirmar e pagar",
  "settings.modelProvider.codingPlan.enterprise.confirmTitle":
    "Comprar plano empresarial {product}",
  "settings.modelProvider.codingPlan.enterprise.continuousDescription":
    "Renovação automática no período de cobrança selecionado.",
  "settings.modelProvider.codingPlan.enterprise.currentCashBalance":
    "Saldo atual da conta {amount}",
  "settings.modelProvider.codingPlan.enterprise.currentGiftBalance":
    "Saldo de bônus atual {amount}",
  "settings.modelProvider.codingPlan.enterprise.duration": "Duração",
  "settings.modelProvider.codingPlan.enterprise.durationDiscountOption":
    "10% de desconto",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.month":
    "meses",
  "settings.modelProvider.codingPlan.enterprise.durationInputUnit.year": "anos",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.month": "mês(es)",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.quarter": "trim.",
  "settings.modelProvider.codingPlan.enterprise.durationUnit.year": "ano(s)",
  "settings.modelProvider.codingPlan.enterprise.giftBalance": "Saldo de bônus",
  "settings.modelProvider.codingPlan.enterprise.giftBalanceDeduction":
    "Dedução do saldo de bônus",
  "settings.modelProvider.codingPlan.enterprise.oneTimeDescription":
    "Compra avulsa para a duração selecionada.",
  "settings.modelProvider.codingPlan.enterprise.orderDiscount":
    "Desconto de {discount}",
  "settings.modelProvider.codingPlan.enterprise.orderOriginalAmount":
    "Valor original do pedido",
  "settings.modelProvider.codingPlan.enterprise.packageSeats":
    "Licenças do plano",
  "settings.modelProvider.codingPlan.enterprise.packageType": "Tipo de plano",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipComplete":
    "Após a confirmação do pagamento, os preços empresariais e os benefícios do Coding Plan serão atualizados automaticamente.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipDeduction":
    "As deduções de saldo e de bônus seguem a estimativa confirmada na página de confirmação do pagamento.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.tipTotal":
    "O valor do QR code é o total calculado para as licenças e a duração da compra.",
  "settings.modelProvider.codingPlan.enterprise.paymentDialog.title":
    "Pagamento do plano empresarial {product}",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesDescription":
    "As deduções de saldo e de bônus são estimadas pelo BigModel. Assinaturas contínuas devem manter pelo menos o valor de pagamento a terceiros exigido.",
  "settings.modelProvider.codingPlan.enterprise.paymentNotesTitle":
    "Observações sobre o pagamento",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderCancel":
    "Cancelar pedido",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderContinue":
    "Continuar pagamento",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderDescription":
    "Deseja continuar? Você pode cancelar este pedido e escolher um novo plano, ou continuar pagando o pedido original.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderProductMissing":
    "O plano deste pedido não pago não foi encontrado. Atualize os planos e tente novamente.",
  "settings.modelProvider.codingPlan.enterprise.pendingOrderTitle":
    "Você tem um pedido não pago",
  "settings.modelProvider.codingPlan.enterprise.productsEmptyDescription":
    "Nenhum plano de equipe disponível no momento.",
  "settings.modelProvider.codingPlan.enterprise.productsError":
    "Não foi possível carregar os planos de equipe",
  "settings.modelProvider.codingPlan.enterprise.productsLoadingDescription":
    "Carregando preços dos planos de equipe do BigModel.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethod":
    "Forma de serviço",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodDescription":
    "Você nos autoriza a ativar a renovação automática para você. Selecione a forma de serviço, as licenças e a duração da compra avulsa antes de confirmar o pagamento.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipDescription":
    "1. A compra mensal avulsa só aceita 1, 3, 6 ou 12 meses. 12 meses têm 10% de desconto.\n2. Assinatura contínua: a renovação automática deduz nesta ordem: saldo de bônus > saldo > Alipay.",
  "settings.modelProvider.codingPlan.enterprise.purchaseMethodTooltipTitle":
    "Detalhes da forma de serviço",
  "settings.modelProvider.codingPlan.enterprise.recharge": "Recarregar",
  "settings.modelProvider.codingPlan.enterprise.refresh": "Atualizar",
  "settings.modelProvider.codingPlan.enterprise.seatCountValue":
    "{count} licenças",
  "settings.modelProvider.codingPlan.enterprise.seatInputUnit": "licenças",
  "settings.modelProvider.codingPlan.enterprise.seatMonthlyPrice":
    "{price} / licença / mês",
  "settings.modelProvider.codingPlan.enterprise.seatQuantity": "Licenças",
  "settings.modelProvider.codingPlan.enterprise.seats": "Licenças",
  "settings.modelProvider.codingPlan.enterprise.seatsUnit": "licenças",
  "settings.modelProvider.codingPlan.enterprise.singleSeatFrom":
    "Preço por licença",
  "settings.modelProvider.codingPlan.enterprise.singleSeatPrice":
    "preço por licença",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementLink":
    "Contrato de compra do plano de equipe",
  "settings.modelProvider.codingPlan.enterprise.teamAgreementPrefix":
    "Eu concordo com o ",
  "settings.modelProvider.codingPlan.enterprise.tier.lite": "Lite",
  "settings.modelProvider.codingPlan.enterprise.tier.max": "Max",
  "settings.modelProvider.codingPlan.enterprise.tier.pro": "Pro",
  "settings.modelProvider.codingPlan.enterprise.unit.monthly":
    "/ licença / mês",
  "settings.modelProvider.codingPlan.enterprise.unit.quarterly":
    "/ licença / trimestre",
  "settings.modelProvider.codingPlan.enterprise.unit.yearly": "/ licença / ano",
  "settings.modelProvider.codingPlan.enterprise.unitPrice": "Preço por licença",
  "settings.modelProvider.codingPlan.enterprise.useCashBalance": "Usar saldo",
  "settings.modelProvider.codingPlan.enterprise.useGiftBalance":
    "Usar saldo de bônus",
  "settings.modelProvider.codingPlan.expiresAt": "Expira em {date}",
  "settings.modelProvider.codingPlan.login": "Entrar no {provider}",
  "settings.modelProvider.codingPlan.manage": "Gerenciar",
  "settings.modelProvider.codingPlan.monthlyEquivalent":
    "Equivalente a {price}/mês",
  "settings.modelProvider.codingPlan.monthlyFlexibleBilling":
    "Cobrança mensal flexível",
  "settings.modelProvider.codingPlan.nextResetAt":
    "A cota será redefinida em {date}",
  "settings.modelProvider.codingPlan.openApiKeyProvider":
    "Abrir BigModel - chave de API",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyAfterSupportedProducts":
    ". Qualquer compartilhamento, revenda, transferência ou acesso por terceiros é estritamente proibido. Qualquer uso indevido, não autorizado ou que viole as políticas pode resultar em restrição ou suspensão imediata da conta, sem reembolso. Respeite nossos ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyBetween":
    " e nossa ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyPrefix":
    "O GLM Coding Plan é estritamente limitado ao uso pelo assinante em ",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicySuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.accountPolicyTitle":
    "Política de uso da conta",
  "settings.modelProvider.codingPlan.overseasPayment.addCard":
    "Adicionar cartão",
  "settings.modelProvider.codingPlan.overseasPayment.addCardBeforeConfirm":
    "Adicione um cartão antes de confirmar.",
  "settings.modelProvider.codingPlan.overseasPayment.addressLine1":
    "Endereço (linha 1)",
  "settings.modelProvider.codingPlan.overseasPayment.amount.currentPlanCredit":
    "Crédito do plano atual",
  "settings.modelProvider.codingPlan.overseasPayment.amount.deductions":
    "Deduções",
  "settings.modelProvider.codingPlan.overseasPayment.amount.discountActivity":
    "Desconto",
  "settings.modelProvider.codingPlan.overseasPayment.amount.originalAmount":
    "Preço original",
  "settings.modelProvider.codingPlan.overseasPayment.amount.payAmount":
    "Valor a pagar",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationPrefix":
    "Você concorda que a Z.ai cobrará o valor acima no seu cartão agora e de forma recorrente, de acordo com seu plano de assinatura, até que você cancele conforme nossos ",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationSuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.authorizationTermsLink":
    "termos",
  "settings.modelProvider.codingPlan.overseasPayment.billingAddress":
    "Endereço de cobrança",
  "settings.modelProvider.codingPlan.overseasPayment.cardElementMissing":
    "O campo do cartão não está pronto. Atualize e tente novamente.",
  "settings.modelProvider.codingPlan.overseasPayment.cardExpires":
    "Válido até {month}/{year}",
  "settings.modelProvider.codingPlan.overseasPayment.cardInformation":
    "Dados do cartão",
  "settings.modelProvider.codingPlan.overseasPayment.cardPayment":
    "Cartão de crédito / débito",
  "settings.modelProvider.codingPlan.overseasPayment.cardsLoading":
    "Carregando cartões salvos...",
  "settings.modelProvider.codingPlan.overseasPayment.changeCard":
    "Trocar cartão",
  "settings.modelProvider.codingPlan.overseasPayment.city": "Cidade",
  "settings.modelProvider.codingPlan.overseasPayment.close":
    "Talvez mais tarde",
  "settings.modelProvider.codingPlan.overseasPayment.confirm": "Confirmar",
  "settings.modelProvider.codingPlan.overseasPayment.country": "País",
  "settings.modelProvider.codingPlan.overseasPayment.countryRequired":
    "Selecione um país ou região de cobrança.",
  "settings.modelProvider.codingPlan.overseasPayment.deleteCard":
    "Excluir cartão",
  "settings.modelProvider.codingPlan.overseasPayment.description":
    "Valor a pagar: {price}. Escolha PayPal ou continue na página de pagamento oficial da Z.ai.",
  "settings.modelProvider.codingPlan.overseasPayment.nameOnCard":
    "Nome no cartão",
  "settings.modelProvider.codingPlan.overseasPayment.noSavedCards":
    "Nenhum cartão salvo ainda.",
  "settings.modelProvider.codingPlan.overseasPayment.payWithCard":
    "Pagar com cartão",
  "settings.modelProvider.codingPlan.overseasPayment.paypal": "PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalAuthorize":
    "Continuar para o PayPal",
  "settings.modelProvider.codingPlan.overseasPayment.paypalContinue":
    "Autorizei o PayPal, continuar pagamento",
  "settings.modelProvider.codingPlan.overseasPayment.paypalDescription":
    "Abra a autorização do PayPal e depois volte aqui para continuar.",
  "settings.modelProvider.codingPlan.overseasPayment.period.month": "mês",
  "settings.modelProvider.codingPlan.overseasPayment.period.quarter":
    "trimestre",
  "settings.modelProvider.codingPlan.overseasPayment.period.year": "ano",
  "settings.modelProvider.codingPlan.overseasPayment.policyLink": "Política",
  "settings.modelProvider.codingPlan.overseasPayment.postalCode": "CEP",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.month":
    "Mensal",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.quarter":
    "Trimestral",
  "settings.modelProvider.codingPlan.overseasPayment.recurringPeriod.year":
    "Anual",
  "settings.modelProvider.codingPlan.overseasPayment.refreshCards":
    "Atualizar cartões",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelPrefix":
    "Você pode desativar a renovação automática com pelo menos 1 dia de antecedência da data de renovação nas suas ",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCancelSuffix": ".",
  "settings.modelProvider.codingPlan.overseasPayment.renewalCharge":
    "{price} será cobrado automaticamente a cada {period}.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalChargeFallback":
    "As renovações futuras seguirão o ciclo de assinatura selecionado. O valor real da renovação está sujeito à sua fatura de renovação.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalDeduction":
    "Os pagamentos serão deduzidos primeiro dos créditos de bônus, depois do saldo da sua conta e, por fim, do cartão de crédito.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalMinimum":
    "Observe que um pequeno valor mínimo se aplica às cobranças no cartão de crédito. Se o valor restante for menor, arredondaremos a dedução para atingir esse mínimo.",
  "settings.modelProvider.codingPlan.overseasPayment.renewalPolicyTitle":
    "Política de renovação",
  "settings.modelProvider.codingPlan.overseasPayment.renewalRecurring":
    "As cobranças do ciclo {period} continuarão de forma recorrente até que você cancele, conforme nossos Termos de Serviço.",
  "settings.modelProvider.codingPlan.overseasPayment.saveCard": "Salvar cartão",
  "settings.modelProvider.codingPlan.overseasPayment.savedCards":
    "Cartões salvos",
  "settings.modelProvider.codingPlan.overseasPayment.selectPaymentMethod":
    "Forma de pagamento",
  "settings.modelProvider.codingPlan.overseasPayment.stripe3dsFailed":
    "Falha na verificação 3DS do Stripe.",
  "settings.modelProvider.codingPlan.overseasPayment.stripeNotReady":
    "O Stripe ainda está carregando. Tente novamente em instantes.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePaymentMethodFailed":
    "Falha na forma de pagamento do Stripe.",
  "settings.modelProvider.codingPlan.overseasPayment.stripePublishableKeyMissing":
    "A inserção de cartão via Stripe não está configurada nesta versão.",
  "settings.modelProvider.codingPlan.overseasPayment.subscriptionSettingLink":
    "configurações de assinatura",
  "settings.modelProvider.codingPlan.overseasPayment.supportedProductsLink":
    "produtos oficialmente suportados",
  "settings.modelProvider.codingPlan.overseasPayment.termsLink": "Termos",
  "settings.modelProvider.codingPlan.overseasPayment.title":
    "Pagamento global {product}",
  "settings.modelProvider.codingPlan.paymentDialog.agreement":
    "Ao pagar, você concorda com os termos de serviço e de renovação automática da assinatura. Produtos virtuais não são reembolsáveis após o pagamento.",
  "settings.modelProvider.codingPlan.paymentDialog.agreementBetween": " e o ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementPrefix":
    "Ao pagar, você concorda com o ",
  "settings.modelProvider.codingPlan.paymentDialog.agreementSuffix":
    ". Produtos virtuais não são reembolsáveis após o pagamento.",
  "settings.modelProvider.codingPlan.paymentDialog.alipayScan":
    "Escaneie com o Alipay para pagar",
  "settings.modelProvider.codingPlan.paymentDialog.close":
    "Fechar janela de pagamento",
  "settings.modelProvider.codingPlan.paymentDialog.currentPlanCredit":
    "Valor restante do plano atual",
  "settings.modelProvider.codingPlan.paymentDialog.deductions": "Deduções",
  "settings.modelProvider.codingPlan.paymentDialog.discountActivity":
    "Desconto",
  "settings.modelProvider.codingPlan.paymentDialog.originalAmount":
    "Preço do plano",
  "settings.modelProvider.codingPlan.paymentDialog.payAmount": "Valor a pagar",
  "settings.modelProvider.codingPlan.paymentDialog.planOverviewLink":
    "visão geral do plano",
  "settings.modelProvider.codingPlan.paymentDialog.polling":
    "Aguardando confirmação do pagamento",
  "settings.modelProvider.codingPlan.paymentDialog.qrAlt":
    "QR code de pagamento",
  "settings.modelProvider.codingPlan.paymentDialog.qrError":
    "Não foi possível gerar o QR code. Tente novamente.",
  "settings.modelProvider.codingPlan.paymentDialog.qrExpired":
    "QR code expirado",
  "settings.modelProvider.codingPlan.paymentDialog.qrLoading":
    "Gerando QR code",
  "settings.modelProvider.codingPlan.paymentDialog.refreshQr":
    "Atualizar QR code",
  "settings.modelProvider.codingPlan.paymentDialog.ruleDescription":
    "Use a conta assinada apenas dentro dos escopos de produto oficialmente permitidos. Não empreste, transfira nem forneça a conta a terceiros, e não a utilize para condutas impróprias ou que violem as regras. Caso sejam encontradas violações, a plataforma poderá restringir ou banir a conta sem reembolso.",
  "settings.modelProvider.codingPlan.paymentDialog.ruleTitle":
    "Política de uso da conta",
  "settings.modelProvider.codingPlan.paymentDialog.serviceAgreementLink":
    "Contrato de serviço",
  "settings.modelProvider.codingPlan.paymentDialog.subscriptionAgreementLink":
    "Contrato de assinatura e renovação automática",
  "settings.modelProvider.codingPlan.paymentDialog.tipAutoRenew":
    "A assinatura será renovada automaticamente por {price}/mês.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancel":
    "Você pode desativar a renovação automática com pelo menos 3 dias de antecedência da data de renovação na visão geral do seu plano.",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelPrefix":
    "Você pode desativar a renovação automática com pelo menos 3 dias de antecedência da data de renovação na ",
  "settings.modelProvider.codingPlan.paymentDialog.tipCancelSuffix": ".",
  "settings.modelProvider.codingPlan.paymentDialog.tipDeduction":
    "Prioridade de dedução: primeiro os créditos, depois o saldo e, por fim, o Alipay.",
  "settings.modelProvider.codingPlan.paymentDialog.tipPeriodic":
    "O plano é renovado mensalmente até que você o cancele, conforme os termos de serviço.",
  "settings.modelProvider.codingPlan.paymentDialog.title":
    "Plano de renovação automática {product}",
  "settings.modelProvider.codingPlan.paymentTimeout":
    "O pagamento ainda está pendente. Verifique novamente o status do seu Coding Plan depois que a página de pagamento for concluída.",
  "settings.modelProvider.codingPlan.paypalApproveUrlMissing":
    "O PayPal não retornou um link de aprovação. Tente novamente mais tarde.",
  "settings.modelProvider.codingPlan.paypalCancelled":
    "A autorização do PayPal foi cancelada. Escolha PayPal novamente para tentar de novo.",
  "settings.modelProvider.codingPlan.paypalSetupRequired":
    "Autorize o PayPal antes de continuar o pagamento.",
  "settings.modelProvider.codingPlan.paypalSubscribeFailed":
    "Não foi possível criar a assinatura do PayPal. Confirme que a autorização do PayPal foi concluída e tente novamente ou pague com cartão.",
  "settings.modelProvider.codingPlan.paypalUnsupported":
    "O PayPal não é compatível com esta conta ou região.",
  "settings.modelProvider.codingPlan.pendingOrder":
    "Há um pedido não concluído. Conclua ou cancele esse pedido antes de iniciar outra compra.",
  "settings.modelProvider.codingPlan.period.monthly": "Mensal",
  "settings.modelProvider.codingPlan.period.quarterly": "Trimestral",
  "settings.modelProvider.codingPlan.period.yearly": "Anual",
  "settings.modelProvider.codingPlan.plansTitle": "Coding Plan",
  "settings.modelProvider.codingPlan.priceUnavailable": "Preço indisponível",
  "settings.modelProvider.codingPlan.product.delay":
    "Em vigor a partir de {time}",
  "settings.modelProvider.codingPlan.product.firstPromo":
    "Desconto na primeira assinatura",
  "settings.modelProvider.codingPlan.product.forbidden":
    "Indisponível para esta conta",
  "settings.modelProvider.codingPlan.product.included": "Incluído",
  "settings.modelProvider.codingPlan.product.soldOut": "Esgotado",
  "settings.modelProvider.codingPlan.product.subscribeNow": "Assinar agora",
  "settings.modelProvider.codingPlan.product.unavailable": "Indisponível",
  "settings.modelProvider.codingPlan.product.unavailableTooltipLink":
    "ver detalhes",
  "settings.modelProvider.codingPlan.product.unavailableTooltipPrefix":
    "Este plano não está disponível para compra. ",
  "settings.modelProvider.codingPlan.productsEmpty": "Nenhum plano disponível",
  "settings.modelProvider.codingPlan.productsEmptyDescription":
    "{provider} não retornou nenhum produto Coding Plan disponível para compra nesta conta.",
  "settings.modelProvider.codingPlan.productsError":
    "Não foi possível carregar os planos",
  "settings.modelProvider.codingPlan.productsLoading":
    "Carregando o Coding Plan",
  "settings.modelProvider.codingPlan.productsLoadingDescription":
    "Obtendo os planos e preços mais recentes de {provider}.",
  "settings.modelProvider.codingPlan.productsLoginRequired":
    "Reconecte sua conta {provider} para atualizar os preços e os produtos Coding Plan disponíveis.",
  "settings.modelProvider.codingPlan.productsReconnectTitle":
    "Conecte-se para ver os planos",
  "settings.modelProvider.codingPlan.providerFormDescription":
    "Estas configurações são mantidas pelo Coding Plan. Use a opção de chave de API para inserir chaves manualmente.",
  "settings.modelProvider.codingPlan.purchase.authStateError":
    "Falha ao ler seu status de login. Tente novamente.",
  "settings.modelProvider.codingPlan.purchase.authStateRetry":
    "Verificar status de login novamente",
  "settings.modelProvider.codingPlan.purchase.autoRenewPeriod":
    "Renova automaticamente a cada {period}",
  "settings.modelProvider.codingPlan.purchase.billingCycleDescription":
    "Os preços e descontos são atualizados antes do pagamento. O valor final é confirmado na etapa de pagamento.",
  "settings.modelProvider.codingPlan.purchase.billingCycleTitle":
    "Escolha o ciclo de cobrança",
  "settings.modelProvider.codingPlan.purchase.chooseBillingCycle":
    "Escolha o ciclo de cobrança para {plan}",
  "settings.modelProvider.codingPlan.purchase.choosePlan": "Escolha um plano",
  "settings.modelProvider.codingPlan.purchase.choosePlanDescription":
    "Compare primeiro a capacidade dos planos. O ciclo de cobrança e o pagamento final são confirmados a seguir.",
  "settings.modelProvider.codingPlan.purchase.comingSoon": "Em breve",
  "settings.modelProvider.codingPlan.purchase.continueToPayment":
    "Continuar para o pagamento",
  "settings.modelProvider.codingPlan.purchase.done": "Concluído",
  "settings.modelProvider.codingPlan.purchase.durationValue":
    "{duration} {unit}",
  "settings.modelProvider.codingPlan.purchase.fromPrice": "{price}+",
  "settings.modelProvider.codingPlan.purchase.fromPriceSuffix": "",
  "settings.modelProvider.codingPlan.purchase.individualsSectionTitle":
    "Para uso individual",
  "settings.modelProvider.codingPlan.purchase.manageTeamPlan":
    "Gerenciar plano de equipe",
  "settings.modelProvider.codingPlan.purchase.moreInfo": "Mais informações",
  "settings.modelProvider.codingPlan.purchase.paymentConfirmTitle":
    "Confirmar pagamento",
  "settings.modelProvider.codingPlan.purchase.paymentInProgress":
    "Pagamento em andamento",
  "settings.modelProvider.codingPlan.purchase.paymentPolling":
    "Aguardando a confirmação do pagamento",
  "settings.modelProvider.codingPlan.purchase.paymentPreparing":
    "Preparando o pagamento",
  "settings.modelProvider.codingPlan.purchase.paymentStarted":
    "Conclua o pagamento nesta página de pagamento",
  "settings.modelProvider.codingPlan.purchase.paymentStartedDescription":
    "Mantenha este painel aberto até que o canal de pagamento conclua o processo. Você pode voltar à página de confirmação de pagamento antes que o pagamento seja concluído.",
  "settings.modelProvider.codingPlan.purchase.paymentTitle": "Pagamento",
  "settings.modelProvider.codingPlan.purchase.personal": "Individual",
  "settings.modelProvider.codingPlan.purchase.previewLoading":
    "Calculando o valor do pagamento",
  "settings.modelProvider.codingPlan.purchase.previewLoadingDescription":
    "Aguarde. A confirmação e o pagamento usam os mesmos detalhes de pagamento.",
  "settings.modelProvider.codingPlan.purchase.previewUnavailableDescription":
    "O valor do pagamento não está disponível. Volte e escolha o ciclo de cobrança novamente.",
  "settings.modelProvider.codingPlan.purchase.pricingDescription":
    "Encontre o plano ideal para você e comece sua jornada de programação com IA.",
  "settings.modelProvider.codingPlan.purchase.pricingTitle": "Preços",
  "settings.modelProvider.codingPlan.purchase.refreshNow": "Atualizar agora",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCancel":
    "Você pode desativar a renovação automática no gerenciamento do plano antes da próxima renovação.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyCharge":
    "Sua assinatura será renovada automaticamente por {price}{unit}, a menos que seja cancelada.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyPreview":
    "Os descontos finais, créditos e o valor do pagamento são confirmados na próxima pré-visualização do pagamento.",
  "settings.modelProvider.codingPlan.purchase.renewalPolicyTitle":
    "Política de renovação",
  "settings.modelProvider.codingPlan.purchase.securityChecking":
    "Aguardando a verificação de segurança",
  "settings.modelProvider.codingPlan.purchase.select": "Selecionar",
  "settings.modelProvider.codingPlan.purchase.selectPlan": "Selecionar",
  "settings.modelProvider.codingPlan.purchase.selected": "Selecionado",
  "settings.modelProvider.codingPlan.purchase.servicePeriod":
    "Período de serviço",
  "settings.modelProvider.codingPlan.purchase.statusActive": "Ativo",
  "settings.modelProvider.codingPlan.purchase.statusSyncing": "Sincronizando",
  "settings.modelProvider.codingPlan.purchase.successDescription":
    "O pagamento do seu Coding Plan foi concluído. O status do provedor será atualizado depois que você fechar este painel.",
  "settings.modelProvider.codingPlan.purchase.successRefreshingDescription":
    "Seu pagamento foi concluído. Estamos atualizando o status do plano; você pode fechar este painel e a página do provedor continuará sendo atualizada.",
  "settings.modelProvider.codingPlan.purchase.successTitle":
    "Pagamento concluído",
  "settings.modelProvider.codingPlan.purchase.summaryBillingCycle":
    "Ciclo de cobrança",
  "settings.modelProvider.codingPlan.purchase.summaryDueToday":
    "Valor a pagar hoje",
  "settings.modelProvider.codingPlan.purchase.summaryPlan": "Plano",
  "settings.modelProvider.codingPlan.purchase.summaryStatus": "Status",
  "settings.modelProvider.codingPlan.purchase.team": "Equipes",
  "settings.modelProvider.codingPlan.purchase.teamCardDescription":
    "Cota compartilhada, gerenciamento de licenças e cobrança centralizada.",
  "settings.modelProvider.codingPlan.purchase.teamDescription":
    "Licenças, cota compartilhada e cobrança centralizada estarão disponíveis em breve.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeDescription":
    "Adicione você ou outros membros na página de gerenciamento do plano de equipe do BigModel. Após a atribuição, a cota da equipe ficará disponível no Quin.",
  "settings.modelProvider.codingPlan.purchase.teamMemberNoticeTitle":
    "Atribua membros ao seu plano de equipe",
  "settings.modelProvider.codingPlan.purchase.teamTitle": "Planos para equipes",
  "settings.modelProvider.codingPlan.purchase.teamsSectionTitle":
    "Para equipes",
  "settings.modelProvider.codingPlan.purchase.termsAccepted":
    "Entendo e concordo com a política de renovação e os termos de assinatura.",
  "settings.modelProvider.codingPlan.purchase.title":
    "Fazer upgrade do Coding Plan",
  "settings.modelProvider.codingPlan.purchaseBanner.personalDescription":
    "Para desenvolvedores individuais, com cota exclusiva do Coding Plan.",
  "settings.modelProvider.codingPlan.purchaseBanner.personalTitle":
    "Para uso individual",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanDescription":
    "Experimente gratuitamente a cota do modelo principal GLM da plataforma.",
  "settings.modelProvider.codingPlan.purchaseBanner.startPlanTitle":
    "Plano Start",
  "settings.modelProvider.codingPlan.purchaseBanner.teamAdvancedDescription":
    "Para equipes de engenharia de alto volume que precisam de mais cota e licenças flexíveis.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamDescription":
    "Para colaboração em equipe, com licenças e cobrança centralizada.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamStandardDescription":
    "Para equipes pequenas que precisam de cota compartilhada e gerenciamento de licenças.",
  "settings.modelProvider.codingPlan.purchaseBanner.teamTitle": "Para equipes",
  "settings.modelProvider.codingPlan.purchaseBanner.temporarilySoldOut":
    "Temporariamente esgotado",
  "settings.modelProvider.codingPlan.purchaseConnectRequiredShort":
    "Conecte-se para comprar",
  "settings.modelProvider.codingPlan.purchaseLoginRequired":
    "Reconecte sua conta e tente novamente.",
  "settings.modelProvider.codingPlan.purchaseLoginRequiredShort":
    "Entre para comprar",
  "settings.modelProvider.codingPlan.purchased": "Comprado",
  "settings.modelProvider.codingPlan.recheck": "Verificar novamente",
  "settings.modelProvider.codingPlan.reconnectToViewPlans": "Reconectar",
  "settings.modelProvider.codingPlan.renew": "Renovar",
  "settings.modelProvider.codingPlan.renewsAt": "Renova em {date}",
  "settings.modelProvider.codingPlan.retry": "Tentar novamente",
  "settings.modelProvider.codingPlan.securityVerificationCancelled":
    "A verificação de segurança foi cancelada.",
  "settings.modelProvider.codingPlan.securityVerificationFailed":
    "Falha na verificação de segurança. Tente novamente em instantes.",
  "settings.modelProvider.codingPlan.securityVerificationRequired":
    "Conclua a verificação de segurança antes de continuar a compra.",
  "settings.modelProvider.codingPlan.start.enabled": "Ativado",
  "settings.modelProvider.codingPlan.start.freeBadge": "Grátis",
  "settings.modelProvider.codingPlan.start.freeEquityDetails":
    "Recursos básicos de programação ficam disponíveis após o login.",
  "settings.modelProvider.codingPlan.start.freeEquityTitle":
    "Plano Start gratuito",
  "settings.modelProvider.codingPlan.start.loginEnable": "Conectar para ativar",
  "settings.modelProvider.codingPlan.start.loginTrial": "Conectar ao Z.ai",
  "settings.modelProvider.codingPlan.startPlan.expiredAction": "Encerrado",
  "settings.modelProvider.codingPlan.startPlan.expiredBadge": "Expirado",
  "settings.modelProvider.codingPlan.status.checking": "Verificando",
  "settings.modelProvider.codingPlan.status.disconnected": "Não conectado",
  "settings.modelProvider.codingPlan.status.loginRequired": "Sem login",
  "settings.modelProvider.codingPlan.status.notPurchased":
    "Sem assinatura; ativado após assinar",
  "settings.modelProvider.codingPlan.status.purchased": "Assinado",
  "settings.modelProvider.codingPlan.status.teamExpired":
    "O plano da equipe expirou. Entre em contato com o administrador da sua equipe.",
  "settings.modelProvider.codingPlan.status.teamUnavailable":
    "Plano da equipe não atribuído. Entre em contato com o administrador da sua equipe.",
  "settings.modelProvider.codingPlan.status.unavailable": "Falha ao obter",
  "settings.modelProvider.codingPlan.status.unsupported":
    "Ainda não compatível",
  "settings.modelProvider.codingPlan.subscribe": "Assinar",
  "settings.modelProvider.codingPlan.subscriptionBusy": "Assinatura ocupada",
  "settings.modelProvider.codingPlan.subscriptionBusyButton": "Sistema ocupado",
  "settings.modelProvider.codingPlan.switchAccount": "Trocar de conta",
  "settings.modelProvider.codingPlan.systemBusy":
    "O sistema está ocupado. Tente novamente mais tarde.",
  "settings.modelProvider.codingPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.codingPlan.unit.cny.month": "/mês",
  "settings.modelProvider.codingPlan.unit.cny.quarter": "/trimestre",
  "settings.modelProvider.codingPlan.unit.cny.year": "/ano",
  "settings.modelProvider.codingPlan.unit.usd.month": "/mês",
  "settings.modelProvider.codingPlan.unit.usd.quarter": "/trimestre",
  "settings.modelProvider.codingPlan.unit.usd.year": "/ano",
  "settings.modelProvider.codingPlan.upgrade": "Fazer upgrade",
  "settings.modelProvider.codingPlan.useApiKeyProvider": "Usar chave de API",
  "settings.modelProvider.codingPlan.viewPrices": "Ver preços",
  "settings.modelProvider.codingPlan.webview.authInjectFailed":
    "Não foi possível entrar na página do plano. Tente novamente.",
  "settings.modelProvider.codingPlan.webview.loadFailed":
    "Falha ao carregar a página do plano.",
  "settings.modelProvider.codingPlan.webview.openWebsite":
    "Comprar no site oficial",
  "settings.modelProvider.codingPlan.webview.retry": "Tentar novamente",
  "settings.modelProvider.codingPlan.webview.title": "Fazer upgrade do plano",
  "settings.modelProvider.codingPlan.zai.plan.lite.name": "Lite",
  "settings.modelProvider.codingPlan.zai.plan.lite.summary":
    "Limites de uso básicos",
  "settings.modelProvider.codingPlan.zai.plan.max.name": "Max",
  "settings.modelProvider.codingPlan.zai.plan.max.summary":
    "Tudo do Pro, mais 20x o uso do Lite",
  "settings.modelProvider.codingPlan.zai.plan.pro.name": "Pro",
  "settings.modelProvider.codingPlan.zai.plan.pro.summary":
    "Tudo do Lite, mais 5x o uso do Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail0":
    "Uso básico incluído",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail1":
    "Iteração em repositórios pequenos",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail2":
    "Modelos mais recentes ao longo do tempo",
  "settings.modelProvider.codingPlan.zai.purchase.plan.lite.detail3":
    "Mais de 20 ferramentas de programação",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail0":
    "20x o uso do Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail1":
    "Trabalho em repositórios médios e grandes",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail2":
    "Acesso antecipado a modelos",
  "settings.modelProvider.codingPlan.zai.purchase.plan.max.detail3":
    "Prioridade em horários de pico",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail0":
    "5x o uso do Lite",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail1":
    "Desenvolvimento em repositórios médios",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail2":
    "Acesso prioritário a modelos",
  "settings.modelProvider.codingPlan.zai.purchase.plan.pro.detail3":
    "Ferramentas MCP selecionadas",
  "settings.modelProvider.codingPlan.zaiOverseasPaymentRequired":
    "Os planos globais da Z.ai devem ser pagos pelo PayPal ou pela página de pagamento oficial da Z.ai, e não pelo fluxo de contratação do Alipay.",
  "settings.modelProvider.connectionMode": "Modo de conexão",
  "settings.modelProvider.connectionMode.apiKeyBadge": "API",
  "settings.modelProvider.connectionMode.codingPlan": "Plano Individual",
  "settings.modelProvider.connectionMode.codingPlanBadge": "Individual",
  "settings.modelProvider.connectionMode.loadFailed":
    "Falha ao carregar as configurações de conexão",
  "settings.modelProvider.connectionMode.noAvailablePlan":
    "Nenhum plano disponível",
  "settings.modelProvider.connectionMode.oauth": "OAuth",
  "settings.modelProvider.connectionMode.startPlan": "Plano Start",
  "settings.modelProvider.connectionMode.startPlanBadge": "Grátis",
  "settings.modelProvider.connectionMode.startPlanCount":
    "Plano Start × {count}",
  "settings.modelProvider.connectionMode.switchToStartPlan":
    "Mudar para o Plano Start",
  "settings.modelProvider.connectionMode.switchToStartPlanPrefix": "Mudar para",
  "settings.modelProvider.connectionMode.teamPlan": "Plano Equipe",
  "settings.modelProvider.connectionMode.teamPlanBadge": "Equipe",
  "settings.modelProvider.connectionMode.usageBasedApi": "API por uso",
  "settings.modelProvider.connectionSuggestionStale":
    "A disponibilidade do plano mudou. Selecione uma conexão nas configurações do modelo.",
  "settings.modelProvider.connectionSwitchFailed":
    "Não foi possível mudar de plano. A conexão original não foi alterada. Tente novamente.",
  "settings.modelProvider.connectionUnavailable":
    "A conexão selecionada não está disponível. Escolha outra conexão.",
  "settings.modelProvider.connectionUnavailableNotice":
    "O plano atual não está disponível.",
  "settings.modelProvider.contextWindow": "Janela de contexto",
  "settings.modelProvider.contextWindowBadgeLabel":
    "Janela de contexto: {value}",
  "settings.modelProvider.createCustomProvider": "Criar provedor personalizado",
  "settings.modelProvider.customTitle": "Provedores personalizados",
  "settings.modelProvider.delete": "Excluir",
  "settings.modelProvider.deleteConfirm": 'Excluir "{name}"?',
  "settings.modelProvider.deleteConfirmAction": "Excluir provedor",
  "settings.modelProvider.deleteConfirmDescription":
    "Isso remove a configuração do provedor personalizado. As alterações relacionadas na página de configurações atual não serão restauradas automaticamente.",
  "settings.modelProvider.deleteConfirmTitle": 'Excluir o provedor "{name}"?',
  "settings.modelProvider.disableAction": "Desativar",
  "settings.modelProvider.disableProvider": "Desativar provedor",
  "settings.modelProvider.disabledStatus": "Desativado",
  "settings.modelProvider.discovery.already": "{model} (já adicionado)",
  "settings.modelProvider.discovery.button": "Obter lista de modelos",
  "settings.modelProvider.picker.title": "Selecionar modelos",
  "settings.modelProvider.picker.lead":
    "Marque os modelos que deseja adicionar; os que já estão na lista não são duplicados.",
  "settings.modelProvider.picker.search": "Buscar modelos",
  "settings.modelProvider.picker.selectAll": "Selecionar tudo",
  "settings.modelProvider.picker.selectNone": "Desmarcar tudo",
  "settings.modelProvider.picker.selectedCount": "{selected}/{total} selecionados",
  "settings.modelProvider.picker.onlySelected": "Mostrar apenas selecionados",
  "settings.modelProvider.picker.notInProvider": "Não retornados pelo provedor",
  "settings.modelProvider.picker.fromProvider": "Do provedor",
  "settings.modelProvider.picker.apply": "Aplicar",
  "settings.modelProvider.picker.refresh": "Atualizar",
  "settings.modelProvider.picker.loading": "Obtendo modelos…",
  "settings.modelProvider.picker.empty": "Nenhum modelo correspondente",
  "settings.modelProvider.discovery.detail.context": "contexto de {tokens}k",
  "settings.modelProvider.discovery.detail.tools": "ferramentas",
  "settings.modelProvider.discovery.detail.vision": "visão",
  "settings.modelProvider.discovery.found":
    "O endpoint oferece {count} modelo(s); clique em um para adicioná-lo",
  "settings.modelProvider.edit": "Editar",
  "settings.modelProvider.editModel": "Editar configurações do modelo",
  "settings.modelProvider.editModelDescription":
    "Edite a janela de contexto deste modelo.",
  "settings.modelProvider.empty":
    "Ainda não há provedores de modelo personalizados",
  "settings.modelProvider.enableAction": "Ativar",
  "settings.modelProvider.enableCurrentPlan": "Ativar plano atual",
  "settings.modelProvider.enableModel": "Ativar",
  "settings.modelProvider.enableProvider": "Ativar provedor",
  "settings.modelProvider.enabledStatus": "Ativado",
  "settings.modelProvider.endpointNoMatch": "Nenhum endpoint correspondente",
  "settings.modelProvider.endpointPath": "Caminho do endpoint: {format}",
  "settings.modelProvider.fieldHelp": "Sobre {field}",
  "settings.modelProvider.followRecommendedConfig": "Configuração inteligente",
  "settings.modelProvider.geminiEndpoint": "Endpoint do Gemini",
  "settings.modelProvider.geminiEndpointPlaceholder":
    "ex.: https://generativelanguage.googleapis.com",
  "settings.modelProvider.getApiKey": "Obter chave de API",
  "settings.modelProvider.help.advanced":
    "**Schema de ferramentas MFJS**: ativa a compatibilidade com o Moonshot Flavored JSON Schema, comumente usado pela API do modelo Kimi da Moonshot. Ative somente quando a API do modelo exigir esse formato.",
  "settings.modelProvider.help.capabilities":
    "- **Saída estruturada**: suporta restrições de JSON Schema para campos, tipos e estrutura da saída.\n- **Pesquisa na web nativa**: suporta o recurso de pesquisa na web integrado à API do modelo.\n- **Mensagens de sistema no meio da conversa**: suporta a inserção de instruções de sistema durante uma conversa.\n\nNão ative recursos que o modelo não suporta.",
  "settings.modelProvider.help.contextWindow":
    "A capacidade de contexto que o modelo pode processar de uma vez, em tokens. O Quin usa esse valor para gerenciar o contexto.\nNão exceda o limite real do modelo.",
  "settings.modelProvider.help.followRecommendedConfig":
    "Encontra a configuração recomendada com base no ID do modelo, na URL base e no formato da API. O Quin atualiza as recomendações continuamente e as sincroniza automaticamente para você.\nQuando você altera uma configuração manualmente, ela passa a ser gerenciada manualmente e deixa de seguir as atualizações recomendadas; as demais configurações continuam gerenciadas pela configuração inteligente.",
  "settings.modelProvider.help.inputModalities":
    "Defina os tipos de conteúdo que o modelo pode receber:\n\n- **Texto**: recebe conteúdo de texto. Obrigatório.\n- **Imagens**: recebe conteúdo de imagem.\n- **Vídeo**: recebe conteúdo de vídeo.\n- **PDF**: recebe documentos PDF diretamente.",
  "settings.modelProvider.help.maxOutputTokens":
    "O número máximo de tokens que uma única solicitação ao modelo pode gerar.\nNão exceda o limite real do modelo.",
  "settings.modelProvider.help.outputModalities":
    "O tipo de conteúdo das respostas do modelo. No momento, apenas texto é suportado.",
  "settings.modelProvider.help.pricing":
    "Insira preços unitários por capacidade: texto por milhão de tokens, imagem por imagem, vídeo por segundo, fala por minuto ou por mil caracteres. Deixar um campo vazio significa não configurado — o custo é informado como desconhecido, não como 0; um 0 explícito significa grátis.",
  "settings.modelProvider.help.reasoningLevelMapping":
    "Use uma expressão CEL para mapear o nível de raciocínio atual, `reasoningLevel`, para campos de solicitação da API do modelo. O objeto JSON retornado pela expressão é mesclado ao corpo da solicitação enviada.",
  "settings.modelProvider.help.reasoningLevelsOrdered":
    "Defina os níveis de raciocínio disponíveis no chat. **Eles devem estar ordenados do menor para o maior esforço de raciocínio**.\nNão configure níveis de raciocínio que o modelo não suporta.",
  "settings.modelProvider.inputModalities": "Tipos de entrada",
  "settings.modelProvider.mappingNotSet": "Não definido",
  "settings.modelProvider.maxOutputTokens": "Máximo de tokens de saída",
  "settings.modelProvider.modality.audio": "Áudio",
  "settings.modelProvider.modality.image": "Imagem",
  "settings.modelProvider.modality.pdf": "PDF",
  "settings.modelProvider.modality.text": "Texto",
  "settings.modelProvider.modality.video": "Vídeo",
  "settings.modelProvider.modelApiFormat.anthropic": "Anthropic Messages",
  "settings.modelProvider.modelApiFormat.openaiCompatible":
    "Compatível com OpenAI",
  "settings.modelProvider.modelApiFormat.openaiResponses": "OpenAI Responses",
  "settings.modelProvider.modelConfigIncomplete":
    "A configuração do modelo está incompleta",
  "settings.modelProvider.modelDefaultsLoaded":
    "Configuração inteligente encontrada para este modelo",
  "settings.modelProvider.modelDeleteFailure":
    "Falha ao excluir {provider} / {model}: {error}",
  "settings.modelProvider.modelDeleteSuccess": "{provider} / {model} excluído",
  "settings.modelProvider.modelDeleting": "Excluindo {provider} / {model}",
  "settings.modelProvider.modelDisplayName": "Nome de exibição",
  "settings.modelProvider.modelId": "ID do modelo",
  "settings.modelProvider.modelMetadata.invalid.contextWindow":
    "A janela de contexto deve ser um número inteiro positivo",
  "settings.modelProvider.modelMetadata.invalid.id":
    "O ID do modelo é obrigatório",
  "settings.modelProvider.modelMetadata.invalid.inputModalities":
    "O tipo de entrada de texto é obrigatório",
  "settings.modelProvider.modelMetadata.invalid.kinds":
    "Selecione pelo menos um formato de API",
  "settings.modelProvider.modelMetadata.invalid.maxOutputTokens":
    "O máximo de tokens de saída deve ser um número inteiro positivo",
  "settings.modelProvider.modelMetadata.invalid.pricing":
    "Os preços devem ser números não negativos; o preço de texto precisa tanto do de entrada quanto do de saída",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelMap":
    "O mapeamento de parâmetros de raciocínio é inválido",
  "settings.modelProvider.modelMetadata.invalid.reasoningLevelValues":
    "Os níveis de raciocínio não podem estar vazios nem duplicados",
  "settings.modelProvider.modelPricingMissing":
    "Ainda sem preço: o custo deste modelo é registrado como desconhecido (não 0). Preencha um preço nas configurações do modelo para ver valores aqui.",
  "settings.modelProvider.modelSaveFailure":
    "Falha ao salvar {provider} / {model}: {error}",
  "settings.modelProvider.modelSaveSuccess": "{provider} / {model} salvo",
  "settings.modelProvider.modelSaving": "Salvando {provider} / {model}",
  "settings.modelProvider.models": "Lista de modelos",
  "settings.modelProvider.modelsCount": "{count} modelos",
  "settings.modelProvider.modelsEmpty":
    "Nenhum modelo configurado. Adicione um modelo para usá-lo no chat.",
  "settings.modelProvider.modelsPlaceholder": "Um nome de modelo por linha",
  "settings.modelProvider.name": "Nome",
  "settings.modelProvider.namePlaceholder": "ex.: Z.ai GLM",
  "settings.modelProvider.navigationUnavailable":
    "O provedor solicitado não está disponível. Escolha outro provedor.",
  "settings.modelProvider.newProviderName": "Novo provedor",
  "settings.modelProvider.openaiEndpoint": "Endpoint da OpenAI",
  "settings.modelProvider.openaiEndpointPlaceholder":
    "ex.: https://api.openai.com/v1",
  "settings.modelProvider.or": "ou",
  "settings.modelProvider.otherSettings": "Outras configurações",
  "settings.modelProvider.outputModalities": "Tipos de saída",
  "settings.modelProvider.planCard.codingPlan": "Coding Plan",
  "settings.modelProvider.planCard.startPlan": "Plano Start",
  "settings.modelProvider.planCard.usage.fiveHour": "Uso em 5h",
  "settings.modelProvider.planCard.usage.totalTokens": "Total de tokens",
  "settings.modelProvider.planCard.usage.week": "Uso em 1 sem.",
  "settings.modelProvider.presetDescription":
    "Provedores Z.ai e BigModel integrados, com configuração assistida por OAuth.",
  "settings.modelProvider.presetEmpty":
    "Ainda não sincronizado. Conclua o login OAuth primeiro.",
  "settings.modelProvider.presetTitle": "Provedores",
  "settings.modelProvider.pricing": "Preços (contabilização de custos)",
  "settings.modelProvider.pricing.currency":
    "Somente números; a moeda é a que sua implantação usa para faturar.",
  "settings.modelProvider.pricing.field.embedding.inputPerMillionTokens":
    "Entrada (por milhão de tokens)",
  "settings.modelProvider.pricing.field.image.perImage": "Por imagem",
  "settings.modelProvider.pricing.field.stt.perMinute":
    "Por minuto (pelo menos um destes dois)",
  "settings.modelProvider.pricing.field.stt.perThousandChars":
    "Por mil caracteres",
  "settings.modelProvider.pricing.field.text.cachedInputPerMillionTokens":
    "Entrada em cache (por milhão de tokens, opcional)",
  "settings.modelProvider.pricing.field.text.inputPerMillionTokens":
    "Entrada (por milhão de tokens)",
  "settings.modelProvider.pricing.field.text.outputPerMillionTokens":
    "Saída (por milhão de tokens)",
  "settings.modelProvider.pricing.field.tts.perMinute":
    "Por minuto (pelo menos um destes dois)",
  "settings.modelProvider.pricing.field.tts.perThousandChars":
    "Por mil caracteres",
  "settings.modelProvider.pricing.field.video.perSecond": "Por segundo",
  "settings.modelProvider.pricing.group.embedding": "Embedding",
  "settings.modelProvider.pricing.group.image": "Geração de imagens",
  "settings.modelProvider.pricing.group.stt": "Fala para texto (STT)",
  "settings.modelProvider.pricing.group.text": "Texto",
  "settings.modelProvider.pricing.group.tts": "Texto para fala (TTS)",
  "settings.modelProvider.pricing.group.video": "Geração de vídeo",
  "settings.modelProvider.pricing.hint":
    "Os preços são usados apenas para contabilização local de custos e nunca são enviados ao provedor. Deixe-os vazios para não usar.",
  "settings.modelProvider.providerSaveFailure":
    "Falha ao salvar {provider}: {error}",
  "settings.modelProvider.providerSaveSuccess": "{provider} salvo",
  "settings.modelProvider.providerSaving": "Salvando {provider}",
  "settings.modelProvider.readOnlyField": "{field} (somente leitura)",
  "settings.modelProvider.readyStatus": "Pronto",
  "settings.modelProvider.reasoning": "Configurações de raciocínio",
  "settings.modelProvider.reasoningLevelAdd": "Adicionar nível de raciocínio",
  "settings.modelProvider.reasoningLevelDelete": "Excluir nível de raciocínio",
  "settings.modelProvider.reasoningLevelMapping":
    "Mapeamento de parâmetros de raciocínio",
  "settings.modelProvider.reasoningLevelOptionSpecJson":
    "JSON de especificação das opções de nível de raciocínio",
  "settings.modelProvider.reasoningLevelsOrdered":
    "Níveis de raciocínio (do menor para o maior)",
  "settings.modelProvider.refresh": "Atualizar",
  "settings.modelProvider.renameProvider": "Renomear",
  "settings.modelProvider.reorderModel": "Arraste para reordenar o modelo",
  "settings.modelProvider.reorderProvider": "Arraste para reordenar o provedor",
  "settings.modelProvider.requiresMfjsToolSchema": "Schema de ferramentas MFJS",
  "settings.modelProvider.resetForm": "Redefinir formulário",
  "settings.modelProvider.restoreConfig": "Restaurar",
  "settings.modelProvider.restoreDefaultAction": "Restaurar padrão",
  "settings.modelProvider.save": "Salvar",
  "settings.modelProvider.slot.haiku": "Haiku (tarefas leves)",
  "settings.modelProvider.slot.opus": "Opus (tarefas complexas)",
  "settings.modelProvider.slot.reasoning": "Reasoning (tarefas de raciocínio)",
  "settings.modelProvider.slot.sonnet": "Sonnet (tarefas gerais)",
  "settings.modelProvider.startPlan.balance.remaining":
    "{value} tokens restantes",
  "settings.modelProvider.startPlan.balance.title": "Saldo de hoje",
  "settings.modelProvider.startPlan.balance.used": "{value} usados",
  "settings.modelProvider.startPlan.compatibility":
    "Compatível com BYOK e BYOA. A URL base, o formato da API e a chave de API são mantidos automaticamente pelo Quin.",
  "settings.modelProvider.startPlan.eligibleNewUser": "Novo usuário",
  "settings.modelProvider.startPlan.expiresAt": "Expira em {date}",
  "settings.modelProvider.startPlan.highlight.metering.description":
    "A medição ocorre somente após o uso dos modelos GLM principais da plataforma.",
  "settings.modelProvider.startPlan.highlight.metering.label": "Medição",
  "settings.modelProvider.startPlan.highlight.metering.value":
    "Após usar modelos da plataforma",
  "settings.modelProvider.startPlan.highlight.quota.description":
    "Os modelos GLM principais da plataforma compartilham uma cota diária de avaliação de 3M tokens.",
  "settings.modelProvider.startPlan.highlight.quota.label": "Cota diária",
  "settings.modelProvider.startPlan.highlight.quota.value": "3M tokens por dia",
  "settings.modelProvider.startPlan.highlight.trial.description":
    "A contagem começa depois de entrar no Quin 3.x.",
  "settings.modelProvider.startPlan.highlight.trial.label":
    "Período de avaliação",
  "settings.modelProvider.startPlan.highlight.trial.value": "5 dias corridos",
  "settings.modelProvider.startPlan.login": "Entrar",
  "settings.modelProvider.startPlan.meta.today": "Hoje",
  "settings.modelProvider.startPlan.meta.tomorrow": "Amanhã",
  "settings.modelProvider.startPlan.pendingUntil": "Pendente até {date}",
  "settings.modelProvider.startPlan.preview.entitlementGroup.each":
    "{models} {quota} cada",
  "settings.modelProvider.startPlan.preview.entitlementGroup.single":
    "{model} {quota}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.daily":
    "Cota diária · {details}",
  "settings.modelProvider.startPlan.preview.entitlementSummary.generic":
    "Cota · {details}",
  "settings.modelProvider.startPlan.preview.period.daily": "{unit} por dia",
  "settings.modelProvider.startPlan.preview.unit.tokens": "tokens",
  "settings.modelProvider.startPlan.quotaSectionTitle": "Plano de avaliação",
  "settings.modelProvider.startPlan.refreshEntitlement": "Atualizar acesso",
  "settings.modelProvider.startPlan.status.expired": "Plano Start expirado",
  "settings.modelProvider.startPlan.status.loginExpired":
    "Sua sessão expirou. Entre novamente.",
  "settings.modelProvider.startPlan.status.loginRequired":
    "Entre para ver e usar seu Plano Start",
  "settings.modelProvider.startPlan.status.noPlan":
    "Nenhum Plano Start disponível",
  "settings.modelProvider.startPlan.title": "{provider} - Coding Plan",
  "settings.modelProvider.supportsJsonSchemaOutput": "Saída estruturada",
  "settings.modelProvider.supportsMidConversationSystem":
    "Mensagens de sistema no meio da conversa",
  "settings.modelProvider.supportsNativeWebSearch": "Pesquisa na web nativa",
  "settings.modelProvider.supportsToolCall": "Chamadas de ferramentas",
  "settings.modelProvider.switchConnection": "Mudar para “{connection}”",
  "settings.modelProvider.templateCreateFailed":
    "Falha ao criar o provedor: configuração de provedor pessoal inválida",
  "settings.modelProvider.templateCreateRetry": "Tentar novamente",
  "settings.modelProvider.templateGroup.other": "Outros",
  "settings.modelProvider.templateGroup.zhipu": "Zhipu",
  "settings.modelProvider.templatePickerBack":
    "Voltar aos detalhes do provedor",
  "settings.modelProvider.templatePickerTitle": "Adicionar provedor",
  "settings.modelProvider.testModel": "Testar modelo",
  "settings.modelProvider.testModel.connectingWithIdentity":
    "Testando {provider} / {model}",
  "settings.modelProvider.testModel.enableProviderFirst":
    "Ative o provedor primeiro",
  "settings.modelProvider.testModel.error.auth": "Falha na autenticação",
  "settings.modelProvider.testModel.error.model_not_found":
    "Modelo não encontrado",
  "settings.modelProvider.testModel.error.network": "Erro de rede",
  "settings.modelProvider.testModel.error.noEndpoint":
    "Nenhum endpoint configurado",
  "settings.modelProvider.testModel.error.rate_limit":
    "Limite de requisições atingido",
  "settings.modelProvider.testModel.error.server": "Erro do servidor",
  "settings.modelProvider.testModel.error.unknown": "Falha no teste",
  "settings.modelProvider.testModel.failed": "Falha na conexão",
  "settings.modelProvider.testModel.failedWithIdentity":
    "Falha ao conectar {provider} / {model}: {reason}",
  "settings.modelProvider.testModel.localWorkspaceUnavailable":
    "Nenhum espaço de trabalho local disponível para o teste de conectividade.",
  "settings.modelProvider.testModel.modelUnavailable":
    "Este modelo está indisponível para teste de conectividade no momento.",
  "settings.modelProvider.testModel.providerUnavailable":
    "Este provedor está indisponível para teste de conectividade no momento.",
  "settings.modelProvider.testModel.successWithIdentity":
    "{provider} / {model} conectado",
  "settings.modelProvider.unavailableStatus": "Não está pronto",
  "settings.modelProvider.usageQuery.accountOauth":
    "Usar a sessão da conta atual",
  "settings.modelProvider.usageQuery.configured": "Configurado",
  "settings.modelProvider.usageQuery.dedicatedHint":
    "A consulta de cota precisa de credenciais próprias, armazenadas de forma criptografada.",
  "settings.modelProvider.usageQuery.description":
    "Mostra a cota restante deste provedor na barra de uso do compositor.",
  "settings.modelProvider.usageQuery.enabled": "Ativar consulta de cota",
  "settings.modelProvider.usageQuery.needAllFields":
    "Preencha todos os campos de credenciais",
  "settings.modelProvider.usageQuery.placeholder":
    "Configurado; deixe em branco para manter",
  "settings.modelProvider.usageQuery.reuseApiKey":
    "Reutilizar automaticamente a chave de API atual",
  "settings.modelProvider.usageQuery.save": "Salvar credenciais",
  "settings.modelProvider.usageQuery.saveFailed":
    "Falha ao salvar as credenciais de consulta: {error}",
  "settings.modelProvider.usageQuery.saved": "Credenciais de consulta salvas",
  "settings.modelProvider.usageQuery.saving": "Salvando credenciais…",
  "settings.modelProvider.usageQuery.test": "Testar consulta",
  "settings.modelProvider.usageQuery.testFailed": "O teste falhou: {error}",
  "settings.modelProvider.usageQuery.testSucceeded": "Consulta bem-sucedida",
  "settings.modelProvider.usageQuery.testSuccess":
    "A consulta de cota foi bem-sucedida",
  "settings.modelProvider.usageQuery.testing": "Consultando cota…",
  "settings.modelProvider.usageQuery.title": "Consulta de cota de uso",
  "settings.modelProvider.usageQuery.unsupported": "Ainda indisponível",
  "settings.modelProvider.usageQuery.unverified":
    "O endpoint deste provedor é um endereço não verificado",
  "settings.modelProvider.useSubscription": "Usar assinatura",
  "settings.modelProvider.viewUsage": "Ver uso",
  "settings.modelProviderDescription":
    "Gerencie provedores de modelos personalizados. Depois de configurados, eles podem ser selecionados durante o chat.",
  "settings.modelProviderTitle": "Configurações de modelo",
  "settings.nativeSearchEnhancements": "Find e Grep aprimorados",
  "settings.nativeSearchEnhancementsDescription":
    "Usa Find e Grep aprimorados em novas sessões e em sessões restauradas após reiniciar o app. Sessões ativas mantêm a configuração atual; o Find permanece inalterado no Windows.",
  "settings.nav.appearanceDescription":
    "Tema, tamanho da fonte da interface e exibição de código",
  "settings.nav.generalDescription": "Idioma e experiência da janela atual",
  "settings.navLabel": "Seções",
  "settings.networkAllowlist": "Hosts permitidos",
  "settings.networkAllowlistDescription":
    "Só tem efeito com o modo offline ativado. Cada entrada vale para um host e seus subdomínios; separe com vírgulas ou espaços.",
  "settings.networkAllowlistPlaceholder":
    "ex.: api.internal.example, registry.corp.test",
  "settings.notification": "Notificações de tarefas",
  "settings.notificationDescription":
    "Envia notificações na área de trabalho quando uma tarefa é concluída, falha ou precisa de aprovação.",
  "settings.notificationSound": "Som de notificação",
  "settings.notificationSoundDescription":
    "Com as notificações ativadas, você pode silenciar separadamente o som das notificações de tarefas.",
  "settings.offPeakTasks": "Tarefas fora de pico",
  "settings.offPeakTasks.saveError":
    "Não foi possível salvar a opção de tarefas fora de pico",
  "settings.offPeakTasksDescription":
    "Tarefas fora de pico exigem uma conta Coding Plan e o gateway de horários alternativos; o Quin Work não os fornece, então o recurso foi descontinuado.",
  "settings.offlineMode": "Modo offline",
  "settings.offlineModeDescription":
    "Bloqueia toda requisição de saída, exceto para esta máquina (localhost, 127.x, ::1) e os hosts permitidos. Use para manter as execuções totalmente locais. Reinicie o aplicativo para aplicar.",
  "settings.onboarding": "Introdução",
  "settings.onboardingDescription":
    "Escolha novamente sua função, o modo de interface e suas preferências. Use as configurações de Migração para importar dados.",
  "settings.onboardingOpen": "Abrir introdução",
  "settings.performanceMode": "Modo de desempenho",
  "settings.performanceModeDescription":
    "Simplifica a saída renderizada para melhorar o desempenho.",
  "settings.persona.assistantName": "Nome do assistente",
  "settings.persona.assistantNameHint":
    "O nome que ele usa para se apresentar. Deixe vazio para usar o padrão, Quin Work.",
  "settings.persona.assistantNamePlaceholder": "ex.: Quin Work",
  "settings.persona.autonomy": "Estilo de trabalho",
  "settings.persona.autonomy.act-first":
    "Agir primeiro: só para diante de ações destrutivas, irreversíveis ou claramente fora do escopo",
  "settings.persona.autonomy.ask-first":
    "Perguntar primeiro: propõe um plano e espera confirmação antes de efeitos colaterais",
  "settings.persona.autonomy.balanced":
    "Equilibrado: faz o trabalho de rotina; confirma antes de ações destrutivas ou irreversíveis",
  "settings.persona.autonomy.unset": "Não definido",
  "settings.persona.autonomyHint":
    "Define quando ele pergunta primeiro. É uma instrução escrita no prompt, não um estado de espírito.",
  "settings.persona.bottom.destructive":
    "Ferramentas destrutivas sempre exigem sua aprovação (a persona não pode ignorar a aprovação)",
  "settings.persona.bottom.planMode":
    "A restrição de somente leitura do modo plano nunca é levantada (a persona não pode fazer o agente editar arquivos diretamente)",
  "settings.persona.bottom.sandbox":
    "A execução automática de testes continua sujeita ao sandbox e à política de rede",
  "settings.persona.description":
    "Como ele se nomeia e como fala com você, além de tom e estilo de trabalho. Salvo na configuração do agente e aplicado a partir da próxima sessão.",
  "settings.persona.hardBottomLines":
    "Limites invioláveis (nunca substituíveis)",
  "settings.persona.preview":
    "Parágrafo injetado no modelo (palavra por palavra)",
  "settings.persona.previewEmpty":
    "Ainda não há nada a injetar — defina um nome, tom ou estilo de trabalho e o texto exato aparecerá aqui.",
  "settings.persona.saved": "Salvo; vale a partir da próxima sessão.",
  "settings.persona.title": "Tratamento e identidade",
  "settings.persona.tone": "Tom",
  "settings.persona.tone.concise":
    "Conciso: sem fórmulas de cortesia, curto quando possível",
  "settings.persona.tone.formal":
    "Formal: escrito, respeitoso, frases completas",
  "settings.persona.tone.neutral": "Neutro: simples e direto",
  "settings.persona.tone.playful":
    "Descontraído: leve, precisão em primeiro lugar",
  "settings.persona.tone.unset": "Não definido",
  "settings.persona.tone.warm":
    "Acolhedor: encorajador, mas nunca suaviza uma falha",
  "settings.persona.toneHint":
    "Muda só a redação — nunca os fatos: nenhum tom pode suavizar uma falha.",
  "settings.persona.userName": "Como ele fala com você",
  "settings.persona.userNameHint":
    "Como ele te chama na conversa. Deixe vazio para omitir.",
  "settings.persona.userNamePlaceholder": "ex.: chefe",
  "settings.personalization.description":
    "Adicione instruções personalizadas para personalizar as respostas do Agent. As instruções se aplicam às próximas conversas do Agent local; dispositivos remotos precisam de configuração separada.",
  "settings.personalization.editorLabel": "Editor de instruções personalizadas",
  "settings.personalization.loadFailed":
    "Falha ao carregar as instruções personalizadas. Verifique os logs",
  "settings.personalization.localOnly":
    "As instruções personalizadas só podem ser editadas no desktop local. Abra Configurações → Personalização no app desktop.",
  "settings.personalization.placeholder":
    "Adicionar instruções personalizadas...",
  "settings.personalization.saveFailed": "Falha ao salvar. Verifique os logs",
  "settings.personalization.saved": "Salvo; válido para novas conversas",
  "settings.personalization.sizeCount": "{used} / {limit}",
  "settings.personalization.sizeOverLimit":
    "O conteúdo excede o limite de 100 KB que o Agent lê; o que passar disso será ignorado. Reduza o texto antes de salvar.",
  "settings.personalization.title": "Personalização",
  "settings.personalization.unsaved": "Alterações não salvas",
  "settings.plugin.add": "Adicionar",
  "settings.plugin.commands.emptyInstalledDescription":
    "Crie um comando ou importe um de um agente externo.",
  "settings.plugin.commands.emptyInstalledTitle": "Nenhum comando instalado",
  "settings.plugin.commands.installed": "Instalados",
  "settings.plugin.commands.searchEmpty":
    "Nenhum comando corresponde à sua pesquisa",
  "settings.plugin.done": "Concluído",
  "settings.plugin.edit": "Editar",
  "settings.plugin.hooks.emptyInstalledDescription":
    "Crie um hook para executar comandos durante eventos do ciclo de vida da tarefa.",
  "settings.plugin.hooks.emptyInstalledTitle": "Nenhum hook instalado",
  "settings.plugin.mcp.emptyInstalledDescription":
    "Adicione um servidor manualmente ou importe uma configuração existente.",
  "settings.plugin.mcp.emptyInstalledTitle": "Nenhum servidor MCP instalado",
  "settings.plugin.mcp.installed": "Instalados",
  "settings.plugin.mcp.needsAttention": "Requer atenção",
  "settings.plugin.mcp.newServer": "Novo servidor MCP",
  "settings.plugin.mcp.plugins": "Plugins",
  "settings.plugin.mcp.pluginsDescription":
    "MCPs fornecidos pelos plugins instalados",
  "settings.plugin.mcp.searchEmpty":
    "Nenhum servidor MCP corresponde à sua pesquisa",
  "settings.plugin.new": "Novo",
  "settings.plugin.noWorkspace":
    "Abra um espaço de trabalho para gerenciar recursos.",
  "settings.plugin.plugins.browse": "Explorar plugins",
  "settings.plugin.plugins.builtIn": "Integrados",
  "settings.plugin.plugins.empty": "Nenhum plugin instalado neste escopo.",
  "settings.plugin.plugins.emptyInstalledDescription":
    "Descubra e instale plugins para adicionar MCPs, skills e muito mais.",
  "settings.plugin.plugins.emptyInstalledTitle": "Nenhum plugin instalado",
  "settings.plugin.plugins.installed": "Instalados",
  "settings.plugin.plugins.searchPlaceholder": "Pesquisar plugins…",
  "settings.plugin.scope.user": "Usuário",
  "settings.plugin.scope.workspaces": "Espaços de trabalho",
  "settings.plugin.scopeUnavailableFallback":
    "Esse espaço de trabalho não está mais disponível. Mostrando as configurações de plugins do Usuário.",
  "settings.plugin.skills.emptyInstalledDescription":
    "Crie uma skill ou importe uma de um agente externo.",
  "settings.plugin.skills.emptyInstalledTitle": "Nenhuma skill instalada",
  "settings.plugin.skills.installed": "Instaladas",
  "settings.plugin.skills.newSkill": "Nova skill",
  "settings.plugin.skills.searchEmpty":
    "Nenhuma skill corresponde à sua pesquisa",
  "settings.plugin.source.plugin": "Plugin",
  "settings.plugin.tab.commands": "Comandos",
  "settings.plugin.tab.mcps": "MCP",
  "settings.plugin.tab.plugins": "Plugins",
  "settings.plugin.tab.skills": "Skills",
  "settings.pluginAutoRecommendation": "Recomendações automáticas de plugins",
  "settings.pluginAutoRecommendationDescription":
    "Permite que o agente encontre e recomende plugins nas conversas. Quando desativado, você ainda pode instalar plugins nas Configurações. Aplica-se a partir da sua próxima mensagem. A instalação exige confirmação.",
  "settings.pluginAutoRecommendationSaveError":
    "Não foi possível salvar. Tente novamente.",
  "settings.pluginManaged.badge": "Plugin",
  "settings.pluginManaged.modifyInPlugin":
    "Registrado por um plugin. Edite-o no plugin.",
  "settings.plugins.capability":
    "{skills} skills · {commands} comandos · {hooks} hooks · {mcp} MCP",
  "settings.plugins.checkForUpdates": "Verificar atualizações",
  "settings.plugins.checkForUpdates.found":
    "{count} atualização(ões) de plugin disponível(is)",
  "settings.plugins.checkForUpdates.none":
    "Todos os plugins instalados estão atualizados",
  "settings.plugins.config.clearSecret": "Limpar segredo salvo",
  "settings.plugins.config.hideSecret": "Ocultar segredo",
  "settings.plugins.config.required": "Obrigatório",
  "settings.plugins.config.restoreOption": "Restaurar valor herdado",
  "settings.plugins.config.save": "Salvar configuração",
  "settings.plugins.config.sensitiveUnavailable":
    "É necessário um armazenamento seguro antes que este valor possa ser configurado.",
  "settings.plugins.config.showSecret": "Mostrar segredo",
  "settings.plugins.config.title": "Configuração",
  "settings.plugins.config.undoClearSecret": "Manter segredo salvo",
  "settings.plugins.config.undoRestoreOption":
    "Manter substituição do espaço de trabalho",
  "settings.plugins.description":
    "Ative ou desative os plugins instalados. Plugins agrupam skills, comandos, hooks e servidores MCP.",
  "settings.plugins.detail.component.agent": "Agentes",
  "settings.plugins.detail.component.command": "Comandos",
  "settings.plugins.detail.component.hook": "Hooks",
  "settings.plugins.detail.component.lsp": "Servidores LSP",
  "settings.plugins.detail.component.mcp": "Servidores MCP",
  "settings.plugins.detail.component.outputStyle": "Persona",
  "settings.plugins.detail.component.skill": "Skills",
  "settings.plugins.detail.component.unknown": "Componentes indisponíveis",
  "settings.plugins.detail.components": "Componentes",
  "settings.plugins.detail.componentsEmpty": "Nenhum componente",
  "settings.plugins.detail.componentsWhenEnabled":
    "Ative o plugin para ver seus componentes.",
  "settings.plugins.detail.configuration": "Configuração",
  "settings.plugins.detail.description": "Descrição",
  "settings.plugins.detail.details": "Detalhes",
  "settings.plugins.detail.disabled": "Desativado",
  "settings.plugins.detail.empty": "Selecione um plugin para ver os detalhes.",
  "settings.plugins.detail.enabled": "Ativado",
  "settings.plugins.detail.hook.async": "Assíncrono",
  "settings.plugins.detail.hook.command": "Comando",
  "settings.plugins.detail.hook.defaultMatcher": "Matcher padrão",
  "settings.plugins.detail.hook.diagnosticOnly": "Somente diagnóstico",
  "settings.plugins.detail.hook.runnable": "Executável",
  "settings.plugins.detail.hook.shell": "Shell",
  "settings.plugins.detail.hook.sourcePath": "Origem",
  "settings.plugins.detail.hook.statusMessage": "Status",
  "settings.plugins.detail.hook.timeout": "Tempo limite",
  "settings.plugins.detail.hook.timeoutMs": "Tempo limite",
  "settings.plugins.detail.hooks": "Hooks",
  "settings.plugins.detail.hooksUnavailable":
    "Os detalhes de hooks não são expostos pelo protocolo de plugins atual.",
  "settings.plugins.detail.installForFullDetails":
    "Instale o plugin para ver a lista completa de componentes quando o runtime a expuser.",
  "settings.plugins.detail.installPath": "Caminho de instalação",
  "settings.plugins.detail.installation": "Instalação",
  "settings.plugins.detail.installedAt": "Instalado em",
  "settings.plugins.detail.items": "{count} itens",
  "settings.plugins.detail.mcpServers": "Servidores MCP",
  "settings.plugins.detail.moreDetails": "Detalhes avançados",
  "settings.plugins.detail.none": "Nenhum",
  "settings.plugins.detail.notInstalled": "Não instalado",
  "settings.plugins.detail.rootPath": "Caminho raiz",
  "settings.plugins.detail.source": "Origem",
  "settings.plugins.detail.sourceFrom": "De {source}",
  "settings.plugins.detail.status": "Status",
  "settings.plugins.detail.uiContributions": "Contribuições de interface",
  "settings.plugins.detail.uiContributions.description":
    "Entradas somente leitura que o plugin declara no manifesto (plugin.json → ui.settingsSections). O host as renderiza com componentes nativos; plugins não podem injetar scripts, estilos nem HTML.",
  "settings.plugins.detail.uninstall": "Desinstalar",
  "settings.plugins.detail.update": "Atualizar",
  "settings.plugins.detail.updateAvailable":
    "Atualização disponível → v{version}",
  "settings.plugins.detail.updateNewSessionsNote":
    "Entra em vigor em novas sessões",
  "settings.plugins.detail.versionChanged":
    "Uma versão diferente está disponível",
  "settings.plugins.detail.warnings": "Avisos",
  "settings.plugins.empty": "Nenhum plugin encontrado",
  "settings.plugins.filter.label": "Filtro de status",
  "settings.plugins.footerSummary": "{total} plugins · {enabled} ativados",
  "settings.plugins.import.clearAll": "Limpar tudo",
  "settings.plugins.import.collapseSource": "Ocultar plugins",
  "settings.plugins.import.deselectSource":
    "Desmarcar todos os plugins desta origem",
  "settings.plugins.import.empty":
    "Nenhum plugin importável encontrado. Confira os diretórios de plugins dos agentes externos e verifique novamente.",
  "settings.plugins.import.expandSource": "Mostrar plugins",
  "settings.plugins.import.failed": "Falhou",
  "settings.plugins.import.finish": "Concluído",
  "settings.plugins.import.imported": "Importado",
  "settings.plugins.import.importing": "Importando plugins para o Quin",
  "settings.plugins.import.itemCount": "{count} plugins",
  "settings.plugins.import.mode.copy": "Copiar",
  "settings.plugins.import.mode.copy.description":
    "Copia o diretório completo do plugin para o Quin e o registra em plugins.dirs. Alterações posteriores no diretório do agente externo não serão sincronizadas automaticamente.",
  "settings.plugins.import.mode.symlink": "Link simbólico",
  "settings.plugins.import.mode.symlink.description":
    "Cria um link de diretório para o plugin do agente externo e o registra em plugins.dirs. O Quin acompanha as alterações posteriores na origem, mas o plugin depende de que esse caminho de origem continue disponível.",
  "settings.plugins.import.modeHelp": "Ajuda sobre o modo de importação",
  "settings.plugins.import.modeLabel": "Modo de importação",
  "settings.plugins.import.open": "Importar plugins de agentes externos",
  "settings.plugins.import.resultEmpty":
    "Nenhum resultado de plugin foi retornado.",
  "settings.plugins.import.resultList": "Resultados dos plugins",
  "settings.plugins.import.scanning": "Verificando plugins importáveis...",
  "settings.plugins.import.scope.global": "Global",
  "settings.plugins.import.scope.project": "Projeto",
  "settings.plugins.import.scopeEmpty":
    "Nenhum plugin encontrado neste escopo.",
  "settings.plugins.import.scopeLabel": "Escopo",
  "settings.plugins.import.selectAll": "Selecionar tudo",
  "settings.plugins.import.selectSource":
    "Selecionar todos os plugins desta origem",
  "settings.plugins.import.selectionCount": "{selected}/{total} selecionados",
  "settings.plugins.import.skipReason.sameNameExists": "O plugin já existe",
  "settings.plugins.import.skipReason.targetExists": "O diretório já existe",
  "settings.plugins.import.skipped": "Ignorado",
  "settings.plugins.import.start": "Importar plugins selecionados",
  "settings.plugins.import.summary": "{count} plugins importáveis encontrados",
  "settings.plugins.import.target.global": "Importar para Global",
  "settings.plugins.import.target.project": "Importar para Projeto",
  "settings.plugins.import.targetLabel": "Destino da importação",
  "settings.plugins.import.title": "Importar plugins de agentes externos",
  "settings.plugins.installed.title": "Instalados",
  "settings.plugins.installedMarketplace.title": "Instalados de marketplaces",
  "settings.plugins.installedMarketplace.uninstall": "Desinstalar plugin",
  "settings.plugins.list.updateAvailable": "Atualizar",
  "settings.plugins.list.versionChanged": "Alterado",
  "settings.plugins.marketplace.allMarketplaces": "Todos os marketplaces",
  "settings.plugins.marketplace.back": "Voltar",
  "settings.plugins.marketplace.catalogLoading": "Carregando plugins…",
  "settings.plugins.marketplace.claudeCodePlugins": "Plugins do Claude Code",
  "settings.plugins.marketplace.componentsEmpty":
    "Este plugin não declara componentes, ou eles não puderam ser lidos.",
  "settings.plugins.marketplace.componentsError":
    "Não foi possível carregar a lista de componentes. Mostrando apenas as informações disponíveis.",
  "settings.plugins.marketplace.componentsLoading": "Carregando componentes…",
  "settings.plugins.marketplace.componentsRetry": "Tentar novamente",
  "settings.plugins.marketplace.expandGroup": "Mostrar mais {count}",
  "settings.plugins.marketplace.get": "Obter",
  "settings.plugins.marketplace.groupCount": "{count} plugins",
  "settings.plugins.marketplace.hiddenInstalledCount": "+{count}",
  "settings.plugins.marketplace.installing": "Instalando…",
  "settings.plugins.marketplace.searchPlaceholder":
    "Pesquisar plugins, skills, MCPs...",
  "settings.plugins.marketplace.searchResults":
    "{count} plugins correspondentes",
  "settings.plugins.marketplace.sectionTitle": "Explorar plugins",
  "settings.plugins.marketplace.showMore": "Mostrar mais {count}",
  "settings.plugins.marketplace.sourceInfo.description":
    "Verifique se este espaço de trabalho consegue acessar o GitHub. Catálogos, detalhes e instalações de plugins podem falhar quando o GitHub estiver indisponível.",
  "settings.plugins.marketplace.sourceInfo.label":
    "Informações sobre as fontes da aba Descobrir",
  "settings.plugins.marketplace.sourceInfo.title":
    "A aba Descobrir usa marketplaces do GitHub",
  "settings.plugins.marketplacePlugins.empty":
    "Nenhum plugin do marketplace encontrado",
  "settings.plugins.marketplacePlugins.install": "Instalar",
  "settings.plugins.marketplacePlugins.installed": "Instalado",
  "settings.plugins.marketplacePlugins.title": "Plugins do marketplace",
  "settings.plugins.marketplaces.add": "Adicionar marketplace",
  "settings.plugins.marketplaces.chooseDirectory": "Escolher diretório",
  "settings.plugins.marketplaces.count": "{count} marketplaces",
  "settings.plugins.marketplaces.dropHint":
    "Arraste um arquivo ou pasta para cá, ou escolha um diretório.",
  "settings.plugins.marketplaces.empty": "Nenhum marketplace adicionado",
  "settings.plugins.marketplaces.official": "Oficial",
  "settings.plugins.marketplaces.plugins": "{count} plugins",
  "settings.plugins.marketplaces.refreshCatalogHint":
    "Atualize para carregar o catálogo oficial.",
  "settings.plugins.marketplaces.remove": "Remover marketplace",
  "settings.plugins.marketplaces.source":
    "Repositório do GitHub, URL Git, arquivo ou diretório",
  "settings.plugins.marketplaces.title": "Marketplaces",
  "settings.plugins.marketplaces.update": "Atualizar marketplace",
  "settings.plugins.marketplaces.validate": "Validar marketplace",
  "settings.plugins.noWorkspace":
    "Abra um espaço de trabalho para gerenciar plugins.",
  "settings.plugins.quinOnly": "Somente para o agente do Quin Work",
  "settings.plugins.refresh": "Atualizar",
  "settings.plugins.refreshing": "Atualizando...",
  "settings.plugins.remoteContext": "Espaço de trabalho remoto atual: {target}",
  "settings.plugins.remoteSync.empty":
    "Nenhum plugin local disponível para sincronizar no remoto.",
  "settings.plugins.remoteSync.existing": "Já existe no remoto",
  "settings.plugins.remoteSync.failed": "Falhou",
  "settings.plugins.remoteSync.filteredEmpty":
    "Todos os plugins locais já existem no host remoto.",
  "settings.plugins.remoteSync.loading": "Carregando plugins locais...",
  "settings.plugins.remoteSync.logTooltip": "Registro de sincronização",
  "settings.plugins.remoteSync.noSelection":
    "Selecione pelo menos um plugin ausente.",
  "settings.plugins.remoteSync.open": "Sincronizar plugin",
  "settings.plugins.remoteSync.optionsSummary":
    "Opções: {syncable} serão tentados; {manual} exigem configuração manual no remoto",
  "settings.plugins.remoteSync.queued": "Na fila",
  "settings.plugins.remoteSync.resultEmpty":
    "Nenhum resultado de sincronização de plugins foi retornado.",
  "settings.plugins.remoteSync.selectAll": "Selecionar tudo",
  "settings.plugins.remoteSync.selectionCount":
    "{selected}/{total} selecionados",
  "settings.plugins.remoteSync.showExisting":
    "Mostrar plugins remotos existentes",
  "settings.plugins.remoteSync.skipped": "Ignorado",
  "settings.plugins.remoteSync.start": "Sincronizar selecionados",
  "settings.plugins.remoteSync.stop": "Parar sincronização",
  "settings.plugins.remoteSync.stopped": "Parado",
  "settings.plugins.remoteSync.synced": "Sincronizado",
  "settings.plugins.remoteSync.syncing": "Sincronizando plugins...",
  "settings.plugins.remoteSync.target": "Destino: {target}",
  "settings.plugins.remoteSync.title":
    "Sincronizar plugins com o destino remoto",
  "settings.plugins.remoteSync.warningDescription":
    "Plugins sincronizados podem carregar ou executar skills, comandos, hooks e servidores MCP no ambiente remoto. Plugins do marketplace são reinstalados no destino remoto e exigem acesso remoto à origem do marketplace.",
  "settings.plugins.remoteSync.warningTitle": "Lembrete de execução remota",
  "settings.plugins.restorableBuiltins.title": "Restaurar plugins integrados",
  "settings.plugins.restore": "Restaurar",
  "settings.plugins.scope.inheritedUser": "Herda o padrão do usuário",
  "settings.plugins.scope.restoreUserDefault": "Restaurar padrão de Usuário",
  "settings.plugins.scope.restored":
    "{plugin} restaurado para o padrão de Usuário",
  "settings.plugins.scope.userDefault": "Padrão do usuário",
  "settings.plugins.scope.workspaceHint":
    "As alterações feitas aqui afetam apenas este espaço de trabalho e substituem o padrão de Usuário.",
  "settings.plugins.scope.workspaceOverride":
    "Substituição do espaço de trabalho",
  "settings.plugins.searchPlaceholder": "Pesquisar plugins...",
  "settings.plugins.source.builtin": "Integrado",
  "settings.plugins.source.fromMarketplace": "De {marketplace}",
  "settings.plugins.store.back": "Voltar",
  "settings.plugins.store.category.developerTools":
    "Ferramentas de desenvolvimento",
  "settings.plugins.store.category.finance": "Finanças",
  "settings.plugins.store.category.legal": "Jurídico",
  "settings.plugins.store.category.other": "Outros",
  "settings.plugins.store.category.productivity": "Produtividade",
  "settings.plugins.store.category.template": "Modelos",
  "settings.plugins.store.category.utilities": "Utilitários",
  "settings.plugins.store.communityEmpty": "Ainda não há plugins da comunidade",
  "settings.plugins.store.create": "Criar",
  "settings.plugins.store.featured": "Destaques",
  "settings.plugins.store.info.category": "Categoria",
  "settings.plugins.store.info.developer": "Desenvolvedor",
  "settings.plugins.store.info.privacyPolicy": "Política de privacidade",
  "settings.plugins.store.info.termsOfService": "Termos de serviço",
  "settings.plugins.store.info.title": "Informações",
  "settings.plugins.store.info.version": "Versão",
  "settings.plugins.store.info.website": "Site",
  "settings.plugins.store.install": "Instalar",
  "settings.plugins.store.installedStrip": "Instalados",
  "settings.plugins.store.manageInstalled": "Gerenciar plugins",
  "settings.plugins.store.menu.disable": "Desativar",
  "settings.plugins.store.menu.enable": "Ativar",
  "settings.plugins.store.menu.label": "Mais ações",
  "settings.plugins.store.menu.resetConfig":
    "Restaurar configuração do Usuário",
  "settings.plugins.store.paidPlanBadge": "Coding Plan",
  "settings.plugins.store.personalEmpty":
    "Ainda não há plugins de fontes pessoais. Use Criar para adicionar uma fonte de marketplace.",
  "settings.plugins.store.requiresPaidPlan":
    "Este plugin funciona melhor com um Coding Plan",
  "settings.plugins.store.searchEmpty":
    "Nenhum plugin corresponde à sua pesquisa",
  "settings.plugins.store.searchPlaceholder": "Pesquisar plugins",
  "settings.plugins.store.searchResults": "Resultados da pesquisa ({count})",
  "settings.plugins.store.section.agents": "Subagentes",
  "settings.plugins.store.section.commands": "Comandos",
  "settings.plugins.store.section.hooks": "Hooks",
  "settings.plugins.store.section.mcp": "Servidores MCP",
  "settings.plugins.store.section.skills": "Skills",
  "settings.plugins.store.segment.community": "Comunidade",
  "settings.plugins.store.segment.personal": "Pessoais",
  "settings.plugins.store.segment.public": "Públicos",
  "settings.plugins.store.showLess": "Mostrar menos",
  "settings.plugins.store.sourceMissing":
    "A fonte do marketplace está ausente. Este plugin continua utilizável, mas as atualizações não estão disponíveis.",
  "settings.plugins.store.sources.empty":
    "Nenhuma fonte de marketplace registrada ainda",
  "settings.plugins.store.sources.lastUpdated": "Atualizado {time}",
  "settings.plugins.store.sources.pluginCount": "{count} plugins",
  "settings.plugins.store.sources.refreshFailed":
    "Falha ao atualizar em {time}",
  "settings.plugins.store.sources.remove": "Remover este marketplace",
  "settings.plugins.store.sources.title": "Fontes de marketplace",
  "settings.plugins.store.sources.update": "Atualizar este marketplace",
  "settings.plugins.store.subtitle":
    "Amplie o Quin Work com skills, comandos e servidores MCP de plugins",
  "settings.plugins.store.tryNow": "Experimentar agora",
  "settings.plugins.store.ui.capability":
    "Fornece interfaces interativas que abrem no painel lateral.",
  "settings.plugins.store.ui.chooseSurface": "Escolha uma interface do plugin",
  "settings.plugins.store.ui.needsSession":
    "Abra este plugin em uma sessão disponível do projeto atual.",
  "settings.plugins.store.ui.open": "Abrir",
  "settings.plugins.store.ui.preview": "Ampliar pré-visualização",
  "settings.plugins.store.ui.title": "Plugins de aplicativo",
  "settings.plugins.store.ui.unavailable":
    "Nenhuma interface de plugin disponível neste projeto. Verifique se o plugin está ativado.",
  "settings.plugins.store.ui.unsupported":
    "A interface do plugin está disponível apenas em projetos locais no desktop.",
  "settings.plugins.store.viewMore": "Ver {names} e mais {count}",
  "settings.plugins.store.viewMoreFew": "Ver {names}",
  "settings.plugins.tab.installed": "Instalados",
  "settings.plugins.tab.marketplace": "Descobrir",
  "settings.plugins.title": "Plugins",
  "settings.plugins.toggle.disable": "Desativar {plugin}",
  "settings.plugins.toggle.disabled": "{plugin} desativado",
  "settings.plugins.toggle.enable": "Ativar {plugin}",
  "settings.plugins.toggle.enabled": "{plugin} ativado",
  "settings.plugins.toggle.failed":
    "Não foi possível atualizar {plugin}. Tente novamente.",
  "settings.plugins.toggle.pending": "Atualizando {plugin}...",
  "settings.plugins.toggle.workspaceDisabled":
    "{plugin} desativado neste espaço de trabalho (substituindo o padrão de Usuário)",
  "settings.plugins.toggle.workspaceEnabled":
    "{plugin} ativado neste espaço de trabalho (substituindo o padrão de Usuário)",
  "settings.plugins.uninstall.confirm": "Desinstalar",
  "settings.plugins.uninstall.confirmDescription":
    "Isso remove os arquivos em cache do plugin, seu diretório de dados e qualquer configuração salva. Essa ação não pode ser desfeita.",
  "settings.plugins.uninstall.confirmTitle": "Desinstalar {name}?",
  "settings.plugins.workspaceTrust.changed":
    "As declarações de {plugin} mudaram. Revise-as e confie nele novamente.",
  "settings.plugins.workspaceTrust.changedCount": "{count} alterados",
  "settings.plugins.workspaceTrust.failed":
    "Não foi possível confiar em {plugin}",
  "settings.plugins.workspaceTrust.inventory":
    "{count} plugins da configuração do projeto aguardam confiança",
  "settings.plugins.workspaceTrust.partialFailed":
    "{failed} não puderam receber confiança",
  "settings.plugins.workspaceTrust.pending": "Confiança pendente",
  "settings.plugins.workspaceTrust.pendingHint":
    "Este plugin vem da configuração do projeto e só é carregado depois que você confiar nele. A partir daí, novas sessões executam seus hooks, servidores MCP, skills, comandos e agentes.",
  "settings.plugins.workspaceTrust.pendingReason":
    "Plugin do projeto, ainda sem confiança",
  "settings.plugins.workspaceTrust.pendingRemote": "Confiar no desktop",
  "settings.plugins.workspaceTrust.remoteReadOnly":
    "A confiança em plugins do projeto só pode ser decidida no desktop",
  "settings.plugins.workspaceTrust.revoke": "Retirar confiança",
  "settings.plugins.workspaceTrust.revokeConfirmDescription":
    "Este plugin não será carregado em novas sessões e seus hooks, servidores MCP, skills, comandos e agentes param de executar. Você pode confiar nele novamente depois.",
  "settings.plugins.workspaceTrust.revokeConfirmTitle":
    "Retirar a confiança de {plugin}?",
  "settings.plugins.workspaceTrust.revoked":
    "Confiança retirada de {plugin}. Ele deixa de carregar em novas sessões.",
  "settings.plugins.workspaceTrust.trust": "Confiar",
  "settings.plugins.workspaceTrust.trustAll": "Confiar em todos",
  "settings.plugins.workspaceTrust.trustAllDone":
    "Confiança dada a {count} plugins. Eles carregam em novas sessões.",
  "settings.plugins.workspaceTrust.trusted":
    "{plugin} marcado como confiável. Ele será carregado em novas sessões.",
  "settings.previewBadge.active": "Ativo",
  "settings.previewBadge.dark": "Escuro",
  "settings.previewBadge.light": "Claro",
  "settings.previewDark": "Pré-visualização escura",
  "settings.previewDescription":
    "Pré-visualize juntos os temas de código claro e escuro. O tema usado pela interface atual é marcado como ativo.",
  "settings.previewLight": "Pré-visualização clara",
  "settings.previewSectionTitle": "Pré-visualização de código",
  "settings.privacy.blockedCount": "{count} bloqueadas",
  "settings.privacy.clear": "Limpar",
  "settings.privacy.column.count": "Requisições",
  "settings.privacy.column.host": "Host",
  "settings.privacy.column.last": "Última",
  "settings.privacy.column.reason": "Motivo",
  "settings.privacy.description":
    "Requisições que esta máquina enviou. Só o host de destino é registrado — caminhos, parâmetros de consulta, cabeçalhos e cargas não são.",
  "settings.privacy.empty": "Nada registrado ainda.",
  "settings.privacy.failed": "Não foi possível ler os registros de saída.",
  "settings.privacy.reason.allowlisted": "Na lista de permitidos",
  "settings.privacy.reason.loopback": "Loopback",
  "settings.privacy.reason.offline_blocked": "Bloqueada pelo modo offline",
  "settings.privacy.reason.unrestricted": "Sem restrição",
  "settings.privacy.refresh": "Atualizar",
  "settings.privacy.retention":
    "Mantém apenas as últimas 200 entradas na memória: nunca são gravadas em disco nem enviadas como telemetria.",
  "settings.privacy.summary": "{total} requisições, {blocked} bloqueadas.",
  "settings.privacy.title": "Privacidade",
  "settings.privacy.unavailable":
    "Esta conexão não fornece registros de saída (somente o Host local os registra).",
  "settings.quinInteractionBehavior": "Comportamento de interação",
  "settings.quinInteractionBehavior.option.guide": "Guiar",
  "settings.quinInteractionBehavior.option.queue": "Na fila",
  "settings.quinInteractionBehaviorDescription":
    "Enquanto o Quin Work está em execução, adicione ações de acompanhamento à fila ou guie-as para rodar após a próxima chamada de ferramenta.",
  "settings.receivePreviewUpdates":
    "Receber antecipadamente as atualizações de pré-visualização",
  "settings.receivePreviewUpdatesDescription":
    "Quando ativado, você terá acesso antecipado a novos recursos e melhorias. Quando desativado, você receberá atualizações de acordo com o cronograma regular de lançamentos.",
  "settings.remoteDevicesDescription":
    "Gerencie seus servidores, distribuições WSL e contêineres Docker.",
  "settings.remoteDevicesTitle": "Dispositivos remotos",
  "settings.remoteSync.open": "Sincronizar",
  "settings.remoteSync.preflightFailed":
    "O destino remoto não permite escrita: {path}. {error}",
  "settings.remoteSync.preflightTimeout":
    "A verificação de escrita remota expirou após {seconds}s. Verifique a conexão remota e tente novamente.",
  "settings.remoteSync.preflighting":
    "Verificando o acesso de escrita remoto...",
  "settings.replyLanguage": "Idioma das respostas",
  "settings.replyLanguageDescription":
    "O agente responde neste idioma. Deixe em branco para seguir o idioma da conversa.",
  "settings.replyLanguageLocalOnly":
    "O idioma das respostas só pode ser definido no desktop local. Abra Configurações → Comportamento e ferramentas no app desktop.",
  "settings.replyLanguagePlaceholder": "Por exemplo: English, 简体中文, 日本語",
  "settings.replyLanguageSaveError":
    "Não foi possível salvar o idioma das respostas",
  "settings.resourceActions.export": "Exportar",
  "settings.resourceActions.import": "Importar",
  "settings.resourceActions.more": "Mais ações",
  "settings.resourceFilter.all": "Todos",
  "settings.resourceFilter.disabled": "Desativado",
  "settings.resourceFilter.enabled": "Ativado",
  "settings.resourceFilter.label": "Filtro de status",
  "settings.resourceGroup.item.one": "{count} item",
  "settings.resourceGroup.item.other": "{count} itens",
  "settings.scope.default": "Padrão",
  "settings.scope.label": "Escopo",
  "settings.scope.user": "Usuário",
  "settings.scope.workspace": "Espaço de trabalho",
  "settings.search.clear": "Limpar pesquisa",
  "settings.search.results": "Resultados da pesquisa",
  "settings.search.section": "Seção de configurações",
  "settings.searchNoResults": "Nenhum ajuste correspondente",
  "settings.searchPlaceholder": "Pesquisar ajustes",
  "settings.selfHostedEntitlement.baseUrl.description":
    "A gestão de equipes e o login autohospedado se conectam à instância a partir daqui. Deixe vazio se nenhum serviço autohospedado estiver conectado.",
  "settings.selfHostedEntitlement.baseUrl.label":
    "URL do serviço autohospedado",
  "settings.selfHostedEntitlement.configured":
    "Conectado a esta instância; a credencial está salva.",
  "settings.selfHostedEntitlement.connect.action": "Conectar",
  "settings.selfHostedEntitlement.connect.description":
    "Entre na sua instância autohospedada no navegador; ao voltar, o endereço e a credencial são gravados aqui. Sem copiar e colar token.",
  "settings.selfHostedEntitlement.connect.failed":
    "Não foi possível conectar: {reason}",
  "settings.selfHostedEntitlement.connect.label": "Conectar uma instância",
  "settings.selfHostedEntitlement.connect.needsBaseUrl":
    "Preencha primeiro o endereço autohospedado e depois conecte.",
  "settings.selfHostedEntitlement.connect.success":
    "Conectado: a credencial desta instância foi salva.",
  "settings.selfHostedEntitlement.connect.waiting":
    "O navegador está aberto — conclua o login por lá.",
  "settings.selfHostedEntitlement.save": "Salvar",
  "settings.selfHostedEntitlement.status.label": "Estado atual",
  "settings.selfHostedEntitlement.title": "Instância autohospedada",
  "settings.selfHostedEntitlement.token.description":
    "Opcional para implantações em loopback; caso contrário, use o token emitido pela sua instância autohospedada.",
  "settings.selfHostedEntitlement.token.label": "Token de acesso",
  "settings.selfHostedEntitlement.unconfigured":
    "Ainda não há serviço autohospedado: defina a URL e salve para que a seção Equipes possa ler a instância.",
  "settings.shortcuts.addAria": "Adicionar um atalho para “{command}”",
  "settings.shortcuts.clearAria": "Limpar atalho de “{command}”",
  "settings.shortcuts.clearConflict":
    "A tecla padrão já é usada por “{command}”; restaurá-la criaria um conflito. Ajuste esse comando primeiro",
  "settings.shortcuts.columnHeaderActions": "Ações",
  "settings.shortcuts.columnHeaderBinding": "Atalho",
  "settings.shortcuts.columnHeaderCommand": "Comando",
  "settings.shortcuts.columnHeaderScope": "Escopo",
  "settings.shortcuts.command.closeActiveContext": "Fechar contexto atual",
  "settings.shortcuts.command.composerInsertNewline":
    "Inserir nova linha no campo de entrada",
  "settings.shortcuts.command.composerSend": "Enviar mensagem",
  "settings.shortcuts.command.cycleSessionMode": "Alternar modo da sessão",
  "settings.shortcuts.command.cycleThoughtLevel":
    "Alternar nível de raciocínio",
  "settings.shortcuts.command.findInTask": "Localizar na tarefa",
  "settings.shortcuts.command.navigateBack": "Voltar",
  "settings.shortcuts.command.navigateForward": "Avançar",
  "settings.shortcuts.command.newTask": "Nova tarefa",
  "settings.shortcuts.command.nextConversation": "Próxima tarefa",
  "settings.shortcuts.command.openCommandCenter": "Abrir central de comandos",
  "settings.shortcuts.command.openModelMenu": "Abrir menu de modelos",
  "settings.shortcuts.command.openOnboarding": "Mostrar/ocultar introdução",
  "settings.shortcuts.command.openLauncher": "Invocar / segurar para ditar",
  "settings.shortcuts.command.voiceDictationToggle": "Alternar atalho de ditado",
  "settings.shortcuts.command.openSettings": "Abrir configurações",
  "settings.shortcuts.command.openWorkspace": "Abrir espaço de trabalho",
  "settings.shortcuts.command.previousConversation": "Tarefa anterior",
  "settings.shortcuts.command.resetZoom": "Redefinir zoom",
  "settings.shortcuts.command.switchTheme": "Alternar tema claro/escuro",
  "settings.shortcuts.command.toggleFullScreen": "Alternar tela cheia",
  "settings.shortcuts.command.toggleInterfaceMode":
    "Alternar modo programação/escritório",
  "settings.shortcuts.command.toggleSidePane": "Alternar painel lateral",
  "settings.shortcuts.command.toggleSidePaneFullView":
    "Entrar ou sair da visualização completa",
  "settings.shortcuts.command.toggleSidebar": "Alternar barra lateral",
  "settings.shortcuts.command.toggleTerminal": "Alternar terminal",
  "settings.shortcuts.command.zoomIn": "Aumentar zoom",
  "settings.shortcuts.command.zoomOut": "Diminuir zoom",
  "settings.shortcuts.conflictOccupied": "Já usada por “{command}”",
  "settings.shortcuts.conflictReserved":
    "Esta combinação é reservada pelo sistema",
  "settings.shortcuts.desktopOnly": "Somente desktop",
  "settings.shortcuts.duplicateBinding": "Já vinculada a este comando",
  "settings.shortcuts.invalidKey": "Tecla não suportada",
  "settings.shortcuts.invalidNoModifier":
    "É necessária pelo menos uma tecla modificadora (Ctrl / Cmd / Alt)",
  "settings.shortcuts.keySearchAria": "Pesquisar por combinação de teclas",
  "settings.shortcuts.keySearchClearAria": "Limpar pesquisa por teclas",
  "settings.shortcuts.keySearchEmpty": "Nenhum comando está vinculado a {keys}",
  "settings.shortcuts.keySearchPlaceholder":
    "Pressione uma combinação de teclas para pesquisar…",
  "settings.shortcuts.notSet": "Não atribuído",
  "settings.shortcuts.rebindAria": "Alterar atalho de “{command}”",
  "settings.shortcuts.recording": "Pressione a nova combinação…",
  "settings.shortcuts.recordingHint":
    "Esc para cancelar · Backspace para redefinir · pressione uma nova combinação após um conflito",
  "settings.shortcuts.removeBindingAria": "Remover este atalho de “{command}”",
  "settings.shortcuts.resetAll": "Redefinir tudo para o padrão",
  "settings.shortcuts.resetAllConfirmDescription":
    "Isso remove todas as personalizações de atalhos e restaura o atalho padrão de cada comando.",
  "settings.shortcuts.resetAllConfirmTitle":
    "Redefinir todos os atalhos para o padrão?",
  "settings.shortcuts.scopeComposer": "Campo de entrada",
  "settings.shortcuts.scopeGlobal": "Global",
  "settings.shortcuts.searchEmpty": "Nenhum comando correspondente",
  "settings.shortcuts.searchPlaceholder": "Pesquisar atalhos",
  "settings.shortcuts.stealConfirm":
    "Vincular mesmo assim (o comando atual perderá o atalho)",
  "settings.shortcuts.title": "Atalhos de teclado",
  "settings.showLineNumbers": "Mostrar números de linha",
  "settings.showLineNumbersDescription":
    "Exibir números de linha no código e nas visualizações de diff.",
  "settings.sidebar.group.agentCapabilities": "Recursos do agente",
  "settings.sidebar.group.basics": "Básico",
  "settings.sidebar.group.dataAndStats": "Dados e estatísticas",
  "settings.skills.agent.common": "Comum",
  "settings.skills.agent.glm": "Quin Agent",
  "settings.skills.agent.unknown": "Origem desconhecida",
  "settings.skills.copiedToCommon": "Copiada para as skills comuns.",
  "settings.skills.copyFailed": "Falha ao copiar a skill.",
  "settings.skills.copyToCommon": "Copiar para comum",
  "settings.skills.create.open": "Nova skill",
  "settings.skills.create.taskCreateFailed":
    "Não foi possível criar uma nova tarefa para o agente selecionado. Verifique a disponibilidade e tente novamente.",
  "settings.skills.delete.description":
    'Excluir "{name}"? Isso remove a pasta da skill do disco e não pode ser desfeito.',
  "settings.skills.delete.title": "Excluir skill",
  "settings.skills.description":
    "Gerencie as skills do espaço de trabalho e do usuário. As skills ativadas podem ser referenciadas no chat com $skill-name.",
  "settings.skills.detail.description": "Descrição",
  "settings.skills.detail.disabled": "Desativada",
  "settings.skills.detail.enabled": "Ativada",
  "settings.skills.detail.openPath": "Abrir",
  "settings.skills.detail.ownerId": "ID do proprietário",
  "settings.skills.detail.path": "Caminho do arquivo",
  "settings.skills.detail.publishedAt": "Publicada em",
  "settings.skills.detail.scope": "Escopo",
  "settings.skills.detail.slug": "Slug",
  "settings.skills.detail.status": "Status",
  "settings.skills.detail.version": "Versão",
  "settings.skills.diagnostics.code.skill_description_too_long":
    "`description` excede 1024 caracteres",
  "settings.skills.diagnostics.code.skill_duplicate_name":
    "Nome de skill duplicado ignorado",
  "settings.skills.diagnostics.code.skill_invalid_frontmatter":
    "Formato de frontmatter inválido",
  "settings.skills.diagnostics.code.skill_invalid_name":
    "`name` deve conter apenas letras minúsculas / dígitos / hífens",
  "settings.skills.diagnostics.code.skill_missing_description":
    "Campo `description` ausente no frontmatter",
  "settings.skills.diagnostics.code.skill_missing_frontmatter":
    "Frontmatter YAML ausente",
  "settings.skills.diagnostics.code.skill_missing_name":
    "Campo `name` ausente no frontmatter",
  "settings.skills.diagnostics.code.skill_not_found": "Skill não encontrada",
  "settings.skills.diagnostics.code.skill_read_failed": "Falha ao ler SKILL.md",
  "settings.skills.diagnostics.code.skill_root_not_found":
    "Diretório raiz da skill não encontrado",
  "settings.skills.diagnostics.code.skill_scan_failed":
    "Falha ao verificar o diretório da skill",
  "settings.skills.diagnostics.code.skill_too_large":
    "SKILL.md muito grande; conteúdo truncado",
  "settings.skills.diagnostics.code.skill_unknown_frontmatter":
    "Chave de frontmatter não reconhecida",
  "settings.skills.diagnostics.collapse": "Recolher diagnóstico",
  "settings.skills.diagnostics.expand": "Expandir diagnóstico",
  "settings.skills.diagnostics.summary":
    "Diagnóstico de skills: {errorCount} erro(s), {warningCount} aviso(s)",
  "settings.skills.empty": "Nenhuma skill encontrada",
  "settings.skills.filter.all": "Todas",
  "settings.skills.filter.enabled.label": "Filtro de status",
  "settings.skills.filter.label": "Filtro de origem",
  "settings.skills.footerSummary": "{total} skills · {enabled} ativadas",
  "settings.skills.group.local": "Skills do espaço de trabalho e pessoais",
  "settings.skills.group.plugin": "Skills de plugins",
  "settings.skills.import.action": "Importar",
  "settings.skills.import.clearAll": "Limpar tudo",
  "settings.skills.import.collapseSource": "Ocultar skills",
  "settings.skills.import.completeDescription":
    "A lista de skills foi atualizada. As skills existentes com o mesmo nome foram mantidas.",
  "settings.skills.import.description":
    "Verifique skills reutilizáveis do Claude Code, Codex CLI e OpenCode. Apenas as skills ausentes são importadas.",
  "settings.skills.import.deselectSource":
    "Desmarcar todas as skills desta origem",
  "settings.skills.import.empty":
    "Nenhuma skill importável encontrada. Confira os diretórios de skills dos agentes externos e verifique novamente.",
  "settings.skills.import.expandSource": "Mostrar skills",
  "settings.skills.import.failed": "Com falha",
  "settings.skills.import.finish": "Concluir",
  "settings.skills.import.importable": "Importável",
  "settings.skills.import.imported": "Importadas",
  "settings.skills.import.importing": "Importando skills para o Quin",
  "settings.skills.import.itemCount": "{count} skills",
  "settings.skills.import.mode.copy": "Copiar",
  "settings.skills.import.mode.copy.description":
    "Copia o diretório completo da skill para o Quin. Alterações posteriores no diretório do agente externo não serão sincronizadas automaticamente.",
  "settings.skills.import.mode.symlink": "Link simbólico",
  "settings.skills.import.mode.symlink.description":
    "Cria um link de diretório para a skill do agente externo. O Quin acompanha as alterações posteriores na origem, mas a skill depende de que esse caminho de origem continue disponível.",
  "settings.skills.import.modeHelp": "Ajuda sobre o modo de importação",
  "settings.skills.import.modeLabel": "Modo de importação",
  "settings.skills.import.open": "Importar skills de agentes externos",
  "settings.skills.import.resultEmpty":
    "Nenhum resultado de skill foi retornado.",
  "settings.skills.import.resultList": "Resultados das skills",
  "settings.skills.import.scanning": "Verificando skills importáveis...",
  "settings.skills.import.scope.global": "Global",
  "settings.skills.import.scope.project": "Projeto",
  "settings.skills.import.scopeEmpty": "Nenhuma skill encontrada neste escopo.",
  "settings.skills.import.scopeLabel": "Escopo",
  "settings.skills.import.selectAll": "Selecionar tudo",
  "settings.skills.import.selectSource":
    "Selecionar todas as skills desta origem",
  "settings.skills.import.selectionCount": "{selected}/{total} selecionadas",
  "settings.skills.import.skillCount": "{count} skills",
  "settings.skills.import.skillDetailsEmpty":
    "Nenhum detalhe de skill disponível. Verifique novamente após a atualização dos serviços do app.",
  "settings.skills.import.skipReason.sameNameExists": "O nome já existe",
  "settings.skills.import.skipReason.targetExists": "O diretório já existe",
  "settings.skills.import.skipped": "Ignoradas",
  "settings.skills.import.start": "Importar skills selecionadas",
  "settings.skills.import.summary": "{count} skills importáveis encontradas",
  "settings.skills.import.target.global": "Importar para Global",
  "settings.skills.import.target.project": "Importar para Projeto",
  "settings.skills.import.targetLabel": "Destino da importação",
  "settings.skills.import.title": "Importar skills de agentes externos",
  "settings.skills.noDescription": "Sem descrição",
  "settings.skills.refresh": "Atualizar",
  "settings.skills.refreshing": "Atualizando...",
  "settings.skills.remoteContext": "Espaço de trabalho remoto atual: {target}",
  "settings.skills.remoteSync.clearAll": "Limpar tudo",
  "settings.skills.remoteSync.collapseDescription": "Mostrar menos",
  "settings.skills.remoteSync.complete": "Sincronização de skills concluída.",
  "settings.skills.remoteSync.empty":
    "Nenhuma skill de usuário local encontrada.",
  "settings.skills.remoteSync.existing": "Já existe no remoto",
  "settings.skills.remoteSync.expandDescription": "Mostrar mais",
  "settings.skills.remoteSync.failed": "Falhou",
  "settings.skills.remoteSync.filteredEmpty":
    "Só estão disponíveis as skills que já existem no remoto. Ative “Mostrar skills remotas existentes” para vê-las.",
  "settings.skills.remoteSync.loading": "Carregando skills locais...",
  "settings.skills.remoteSync.noSelection":
    "Selecione pelo menos uma skill ausente.",
  "settings.skills.remoteSync.open": "Sincronizar skill",
  "settings.skills.remoteSync.selectAll": "Selecionar tudo",
  "settings.skills.remoteSync.selectionCount":
    "{selected}/{total} selecionadas",
  "settings.skills.remoteSync.showExisting":
    "Mostrar skills remotas existentes",
  "settings.skills.remoteSync.sizeLimit.archive":
    "A sincronização falhou: o arquivo de sincronização gerado tem cerca de {actualSize}, acima do limite de {maxSize} por sincronização. Desmarque algumas skills e tente novamente. Nada foi gravado no host remoto.",
  "settings.skills.remoteSync.sizeLimit.extractedContent":
    "A sincronização falhou: o conteúdo extraído das skills tem cerca de {actualSize}, acima do limite remoto de {maxSize}. Desmarque algumas skills e tente novamente.",
  "settings.skills.remoteSync.sizeLimit.selectedContent":
    "A sincronização falhou: as skills selecionadas somam cerca de {actualSize} de conteúdo, acima do limite de {maxSize} por sincronização. Desmarque algumas skills e tente novamente. Nada foi gravado no host remoto.",
  "settings.skills.remoteSync.skipped": "Ignorado",
  "settings.skills.remoteSync.start": "Sincronizar selecionadas",
  "settings.skills.remoteSync.synced": "Sincronizado",
  "settings.skills.remoteSync.syncing": "Sincronizando skills...",
  "settings.skills.remoteSync.target": "Destino: {target}",
  "settings.skills.remoteSync.title": "Sincronizar skills com o destino remoto",
  "settings.skills.remoteSync.warningDescription":
    "A sincronização leva as skills de usuário locais para o host remoto, mas não é possível garantir todos os dados dependentes e capacidades do ambiente do sistema. Se uma skill ficar indisponível por causa do ambiente remoto, de permissões ou de dependências ausentes, instale-a ou adicione as dependências no servidor remoto.",
  "settings.skills.remoteSync.warningTitle":
    "Disponibilidade de dados e ambiente das skills",
  "settings.skills.removeFailed": "Falha ao remover a skill.",
  "settings.skills.removeFromCommon": "Remover de comum",
  "settings.skills.removedFromCommon": "Removida das skills comuns.",
  "settings.skills.scope.personal": "Pessoal",
  "settings.skills.scope.plugin": "Plugin",
  "settings.skills.scope.workspaceFallback": "Projeto",
  "settings.skills.searchPlaceholder": "Pesquisar skills...",
  "settings.skills.title": "Skills",
  "settings.skills.userScopeDesktopOnly":
    "Nesta fase, as skills de nível de usuário estão disponíveis apenas no desktop.",
  "settings.source.abandonMigration": "Abandonar mesclagem",
  "settings.source.abandonMigrationDescription":
    "Os demais históricos serão arquivados. Este diretório mantém o histórico atual; você pode tentar mesclar novamente mais tarde.",
  "settings.source.abandonMigrationTitle":
    "Manter o histórico atual e interromper a mesclagem automática?",
  "settings.source.addRoute":
    "Adicionar uma conexão — use outro destino SSH para este dispositivo",
  "settings.source.archivedAt": "arquivado {time}",
  "settings.source.assetInstallModeMenu": "Método de download de recursos",
  "settings.source.assetInstallModeShort.local-download-upload": "Upload local",
  "settings.source.assetInstallModeShort.remote-download": "Download remoto",
  "settings.source.clearUnfinished": "Limpar tudo",
  "settings.source.clearUnfinishedDescription":
    "Excluir todos os registros de conexões não concluídas. Os dispositivos já conectados anteriormente são mantidos.",
  "settings.source.connect": "Conectar",
  "settings.source.connectAndIdentify": "Conectar",
  "settings.source.connectionAddress": "Endereço",
  "settings.source.connectionHistoryNeedsAttention":
    "O histórico de conexões requer atenção",
  "settings.source.connectionName": "Nome da conexão",
  "settings.source.connectionNameHint":
    "Usado apenas para identificar esta conexão no Quin.",
  "settings.source.connectionNameRequired": "O nome da conexão é obrigatório.",
  "settings.source.controllerUpdateRequired":
    "Atualize primeiro este Quin Desktop; o Server não pode ser atualizado a partir daqui.",
  "settings.source.copyDeviceId": "Copiar ID do dispositivo",
  "settings.source.currentProfile": "Atual",
  "settings.source.defaultProfile": "Padrão",
  "settings.source.defaultProfileMenuItem": "Conexão padrão",
  "settings.source.deleteConnectionRecord": "Excluir registro de conexão",
  "settings.source.deleteProfileRecord": "Excluir registro de conexão",
  "settings.source.deviceName": "Nome do dispositivo",
  "settings.source.deviceNameRequired": "O nome do dispositivo é obrigatório.",
  "settings.source.devicesHeading": "Dispositivos",
  "settings.source.disconnect": "Desconectar",
  "settings.source.disconnectHint":
    "As tarefas remotas continuarão em execução após você se desconectar.",
  "settings.source.editConnection": "Editar",
  "settings.source.editConnectionDescription":
    "As alterações na conexão entram em vigor na próxima vez que você se conectar. Os projetos e tarefas existentes não são alterados.",
  "settings.source.editConnectionTitle": "Editar conexão",
  "settings.source.empty": "Ainda não há conexões com dispositivos remotos.",
  "settings.source.error.connection-profile-unavailable":
    "Esta conexão não está mais disponível. Atualize e tente novamente.",
  "settings.source.error.credentials-required":
    "Não foi possível obter as credenciais SSH automaticamente. Conecte-se a este dispositivo uma vez primeiro.",
  "settings.source.error.recent-project-unresolved":
    "Não foi possível identificar o projeto original. Selecione um projeto na barra lateral.",
  "settings.source.error.source-server-control-unresponsive":
    "O serviço remoto não está respondendo. Acesse o dispositivo para verificá-lo e tente novamente.",
  "settings.source.error.source-server-operation-in-progress":
    "Outra operação está em andamento neste dispositivo. Tente novamente mais tarde.",
  "settings.source.error.source-server-remove-callback-failed":
    "Não é possível remover o dispositivo porque a limpeza de conexões falhou. Nada foi excluído.",
  "settings.source.error.source-server-remove-callback-failed.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "settings.source.error.source-server-remove-callback-missing":
    "Não é possível remover o dispositivo porque a limpeza de conexões do desktop não está pronta.",
  "settings.source.error.source-server-remove-callback-missing.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "settings.source.error.source-server-remove-persist-failed":
    "O dispositivo foi desconectado, mas os registros locais não puderam ser totalmente excluídos. Tente novamente mais tarde.",
  "settings.source.error.source-server-remove-persist-failed.reason":
    "Veja os detalhes, siga as instruções e tente novamente.",
  "settings.source.error.source-server-stop-failed":
    "O serviço remoto não parou. Tente novamente mais tarde ou acesse o dispositivo para verificá-lo.",
  "settings.source.exportMigrationJson":
    "Exportar JSON com detalhes da migração",
  "settings.source.exportMigrationReport": "Exportar JSON",
  "settings.source.forceUpdate": "Forçar atualização",
  "settings.source.forceUpdateDescription":
    "Uma atualização forçada interrompe as tarefas que ainda estão em execução neste dispositivo. Confirme que essas tarefas podem ser interrompidas.",
  "settings.source.forceUpdateTitle": "Forçar a atualização deste dispositivo?",
  "settings.source.hideMigrationReport": "Ocultar relatório de migração",
  "settings.source.hideProjectDeviceNames":
    "Ocultar nomes de dispositivos nas linhas de projeto",
  "settings.source.hideProjectDeviceNamesDescription":
    "Oculta os nomes de dispositivos remotos nas linhas de projeto da lista de tarefas. Passe o cursor para vê-los.",
  "settings.source.identityChangeConfirm": "Usar como novo dispositivo",
  "settings.source.identityChangeDescription":
    "Confirme para criar um novo registro de dispositivo e um registro de conexão independente. O histórico de tarefas existente permanece no dispositivo anterior.",
  "settings.source.identityChangeTitle":
    "A identidade do destino da conexão mudou",
  "settings.source.info.deviceId": "ID do dispositivo",
  "settings.source.info.hostname": "Nome do host",
  "settings.source.info.osUser": "Usuário do sistema",
  "settings.source.info.version": "Versão",
  "settings.source.keepSavedSecret":
    "Deixe em branco para manter a credencial salva",
  "settings.source.label": "Origem",
  "settings.source.lastConnectError": "Última falha: {error}",
  "settings.source.lastConnected": "Último sucesso {time}",
  "settings.source.lastOnline": "Online pela última vez {time}",
  "settings.source.lastOnlineNow": "Online agora mesmo",
  "settings.source.linesTitle": "Conexões",
  "settings.source.loginUnavailable":
    "É preciso entrar na conta neste dispositivo; isso não está disponível nas Configurações.",
  "settings.source.managementTitle": "Conexões remotas",
  "settings.source.migrationConflictCount": "{count} conflito(s)",
  "settings.source.migrationConnectRequired": "Disponível após conectar",
  "settings.source.migrationCountsRequireConnection":
    "Conecte este dispositivo para ver as contagens de migração.",
  "settings.source.migrationDetailUnavailable": "Detalhes indisponíveis",
  "settings.source.migrationMergedHistory":
    "Histórico de {count} conexão(ões) mesclado",
  "settings.source.migrationPhase.aliasPublished":
    "Alias do espaço de trabalho publicado",
  "settings.source.migrationPhase.backupsCreated": "Backups criados",
  "settings.source.migrationPhase.completed": "Migração concluída",
  "settings.source.migrationPhase.configDirsMerged":
    "Diretórios de configuração mesclados",
  "settings.source.migrationPhase.preflight": "Verificação prévia",
  "settings.source.migrationPhase.sessionDbMerged": "Dados de sessão mesclados",
  "settings.source.migrationPhase.taskDbMerged": "Dados de tarefas mesclados",
  "settings.source.migrationReport": "Relatório de migração",
  "settings.source.migrationStatus.abandoned": "Arquivada",
  "settings.source.migrationStatus.abandonedDiverged":
    "Arquivada (alterada depois)",
  "settings.source.migrationStatus.completed": "Concluída",
  "settings.source.migrationStatus.failed": "Falhou",
  "settings.source.migrationStatus.running": "Migrando",
  "settings.source.neverConnected": "Não conectado",
  "settings.source.neverOnline": "Nunca esteve online",
  "settings.source.newConnection": "Nova conexão",
  "settings.source.newTask": "Nova tarefa",
  "settings.source.noMigrationIssues": "Nenhum problema de migração.",
  "settings.source.noOpenProjects":
    "Este dispositivo não tem projetos abertos.",
  "settings.source.offline": "Não conectado",
  "settings.source.online": "Conectado",
  "settings.source.operationFailed":
    "A operação falhou. Tente novamente mais tarde.",
  "settings.source.otherSavedConnections": "Outras conexões salvas",
  "settings.source.otherSavedConnectionsCount":
    "Outras conexões salvas ({count})",
  "settings.source.pending": "Não conectado",
  "settings.source.pendingDescription":
    "Os detalhes do dispositivo são atualizados automaticamente após a conexão",
  "settings.source.pendingMigrationCount": "{count} pendente(s)",
  "settings.source.preferences": "Preferências",
  "settings.source.profileName": "Nome da conexão",
  "settings.source.projectCount": "{count} projeto(s)",
  "settings.source.projectOpened": "Aberto",
  "settings.source.recentLog": "Ver logs recentes",
  "settings.source.recentProjects": "Projetos recentes",
  "settings.source.reconnect": "Reconectar",
  "settings.source.reinstallAndConnect": "Reinstalar e conectar",
  "settings.source.reinstallRemoteService": "Reinstalar serviço remoto",
  "settings.source.reinstallRemoteServiceConfirm": "Reinstalar",
  "settings.source.reinstallRemoteServiceDescription":
    "O Quin Server {version} será reinstalado em {source}. Arquivos de programa danificados serão substituídos. Projetos, tarefas, configurações e informações de login serão mantidos.",
  "settings.source.reinstallRemoteServiceHint":
    "Usa a versão deste computador. Projetos e tarefas são mantidos.",
  "settings.source.reinstallRemoteServiceTitle": "Reinstalar o serviço remoto?",
  "settings.source.reinstallRequired":
    "O Quin Server foi desinstalado remotamente; os registros de conexão e de tarefas permanecem neste dispositivo.",
  "settings.source.remoteServiceInterruptionDescription":
    "Isso interrompe todas as tarefas em execução neste dispositivo. Elas não serão retomadas automaticamente.",
  "settings.source.remoteServiceNoRunningTasks":
    "Nenhuma tarefa está em execução neste dispositivo no momento.",
  "settings.source.remoteServiceOtherClientsNotice":
    "Se o Quin em outro computador estiver conectado a este dispositivo, ele poderá iniciar o serviço remoto novamente.",
  "settings.source.remoteServiceRunningTasksUnavailable":
    "O dispositivo não forneceu uma lista de tarefas.",
  "settings.source.remoteServiceUpdateRequired":
    "Disponível após atualizar o serviço remoto",
  "settings.source.removeAllLines": "Remover todas as conexões",
  "settings.source.removeOpenProjects":
    "Estes projetos abertos serão desconectados:\n{projects}",
  "settings.source.removeProfile": "Remover conexão",
  "settings.source.removeProfileDescription":
    "{name} e suas credenciais salvas serão removidos deste dispositivo.",
  "settings.source.removeProfileTitle": "Remover esta conexão?",
  "settings.source.removeSourceServer": "Remover dispositivo",
  "settings.source.removeSourceServerDescription":
    "Isso remove todas as conexões, credenciais e registros de projetos locais. Os serviços e dados remotos não são afetados.",
  "settings.source.removeSourceServerTitle": "Remover este dispositivo?",
  "settings.source.renameProfile": "Renomear conexão",
  "settings.source.renameSource": "Renomear",
  "settings.source.restartRemoteService": "Reiniciar serviço remoto",
  "settings.source.restartRemoteServiceTitle": "Reiniciar o serviço remoto?",
  "settings.source.retiredEntryNote":
    "O destino da conexão mudou; nova identidade confirmada",
  "settings.source.retiredNameSuffix": " (antigo)",
  "settings.source.retiredProfiles": "Conexões arquivadas",
  "settings.source.retiredProfilesDescription":
    "Arquivadas após a mudança de identidade do destino da conexão; mantidas para registro",
  "settings.source.retiredProfilesWithCount": "Conexões arquivadas ({count})",
  "settings.source.retiredReason.reinstalled":
    "Arquivado após a mudança de identidade do destino da conexão; mantido para registro",
  "settings.source.retry": "Tentar novamente",
  "settings.source.retryMigration": "Tentar mesclar novamente",
  "settings.source.searchEmpty": "Nenhum dispositivo corresponde a “{query}”",
  "settings.source.searchPlaceholder":
    "Pesquisar dispositivos, endereços ou projetos",
  "settings.source.setDefault": "Definir como conexão padrão",
  "settings.source.showAllProjects": "Mostrar todos ({count})",
  "settings.source.showInSidebar": "Mostrar na barra lateral",
  "settings.source.showLessProjects": "Mostrar menos",
  "settings.source.showMigrationReport": "Relatório de migração",
  "settings.source.startupAutoReconnect":
    "Reconectar automaticamente ao iniciar",
  "settings.source.startupAutoReconnectDescription":
    "Reconecta ao iniciar os dispositivos que estiveram online nos últimos 7 dias. As alterações entram em vigor na próxima inicialização.",
  "settings.source.state.absent": "Não configurado",
  "settings.source.state.bootstrapping": "Iniciando",
  "settings.source.state.failed": "Falha na conexão",
  "settings.source.state.identityChangePending":
    "Substituição de identidade pendente",
  "settings.source.state.needsInstall": "Instalação necessária",
  "settings.source.state.needsUpgrade": "Atualização necessária",
  "settings.source.state.offline": "Offline",
  "settings.source.state.online": "Online",
  "settings.source.state.retrying": "Recuperando",
  "settings.source.state.updating": "Atualizando",
  "settings.source.stopRemoteService": "Parar serviço remoto",
  "settings.source.stopRemoteServiceStartupReconnectNotice":
    "“Reconectar automaticamente ao iniciar” está ativado, então o serviço remoto será iniciado novamente na próxima vez que você abrir o Quin.",
  "settings.source.stopRemoteServiceTitle": "Parar o serviço remoto?",
  "settings.source.unfinishedConnections": "Conexões não concluídas",
  "settings.source.unidentifiedProfiles": "Não conectado",
  "settings.source.unidentifiedProfilesDescription":
    "Registros salvos de versões anteriores ou ainda não conectados com sucesso. Os detalhes do dispositivo são atualizados após uma conexão bem-sucedida.",
  "settings.source.uninstalled": "Desinstalado",
  "settings.source.unknownDevice": "Dispositivo remoto",
  "settings.source.update": "Atualizar",
  "settings.source.updateAvailable":
    "Há uma atualização disponível para o componente remoto.",
  "settings.source.updateAvailableVersion": "Atualizar para v{version}",
  "settings.source.updateInProgress": "Atualizando o componente remoto…",
  "settings.source.updateLog": "Log de atualização ({count})",
  "settings.source.updateLogWaiting": "Aguardando logs de atualização…",
  "settings.source.updateNow": "Atualizar agora",
  "settings.source.updatePhase.checking":
    "Verificando o dispositivo e os arquivos de atualização",
  "settings.source.updatePhase.completed": "Atualização concluída",
  "settings.source.updatePhase.downloading":
    "Baixando os arquivos de atualização",
  "settings.source.updatePhase.installing": "Instalando o Quin Server",
  "settings.source.updatePhase.preparing": "Preparando a atualização",
  "settings.source.updatePhase.reconnecting":
    "Iniciando o serviço e reconectando",
  "settings.source.updatePhase.uploading":
    "Enviando os arquivos de atualização",
  "settings.source.updateProgress":
    "Progresso da atualização do componente remoto",
  "settings.source.updateRequired":
    "Atualize o componente remoto antes de conectar.",
  "settings.source.versionDetails":
    "Atual v{current} · Mínima compatível v{minimum} · As tarefas remotas são pausadas brevemente durante a atualização",
  "settings.sourceServers.empty": "Nenhum dispositivo adicionado ainda.",
  "settings.sourceServers.loading": "Lendo o status dos dispositivos…",
  "settings.sourceServers.localOnly":
    "O gerenciamento de dispositivos está disponível apenas no desktop local.",
  "settings.sourceServers.refresh": "Atualizar",
  "settings.sourceServers.status.absent": "Não configurado",
  "settings.sourceServers.status.bootstrapping": "Inicializando",
  "settings.sourceServers.status.failed": "Falhou",
  "settings.sourceServers.status.identity-change-pending":
    "Mudança de identidade pendente",
  "settings.sourceServers.status.needs-install": "Precisa de instalação",
  "settings.sourceServers.status.needs-upgrade": "Precisa de atualização",
  "settings.sourceServers.status.offline": "Offline",
  "settings.sourceServers.status.online": "Online",
  "settings.sourceServers.status.retrying": "Tentando novamente",
  "settings.sourceServers.status.updating": "Atualizando",
  "settings.sourceServers.summary": "{count} dispositivos",
  "settings.sourceServers.title": "Dispositivos",
  "settings.sourceServers.workspaceCount": "{count} espaços de trabalho",
  "settings.subagents.addDescription":
    "Preencha o nome, as ferramentas e o prompt de sistema do subagente e salve para voltar à lista.",
  "settings.subagents.addNew": "Novo subagente",
  "settings.subagents.backToList": "Voltar",
  "settings.subagents.color.blue": "Azul",
  "settings.subagents.color.cyan": "Ciano",
  "settings.subagents.color.green": "Verde",
  "settings.subagents.color.orange": "Laranja",
  "settings.subagents.color.pink": "Rosa",
  "settings.subagents.color.purple": "Roxo",
  "settings.subagents.color.red": "Vermelho",
  "settings.subagents.color.yellow": "Amarelo",
  "settings.subagents.delete.description":
    'Tem certeza de que deseja excluir o subagente "{name}"? Esta ação não pode ser desfeita.',
  "settings.subagents.delete.title": "Excluir subagente",
  "settings.subagents.description":
    "Gerencie os arquivos Markdown de subagentes de nível de usuário consumidos pelo Quin Agent.",
  "settings.subagents.edit": "Editar subagente",
  "settings.subagents.editDescription":
    "Modifique a configuração do subagente e salve para voltar à lista.",
  "settings.subagents.empty": "Nenhum subagente encontrado",
  "settings.subagents.filter.all": "Todos",
  "settings.subagents.filter.disabled": "Desativados",
  "settings.subagents.filter.enabled": "Ativados",
  "settings.subagents.footerSummary": "{total} subagentes · {enabled} ativados",
  "settings.subagents.form.background.description":
    "Permite que o subagente seja executado como tarefa em segundo plano quando solicitado pelo modelo.",
  "settings.subagents.form.background.label": "Executar em segundo plano",
  "settings.subagents.form.color.label": "Cor",
  "settings.subagents.form.description":
    "Ao salvar, um perfil Markdown de nível de usuário é gravado no mesmo diretório de armazenamento usado pelo runtime.",
  "settings.subagents.form.description.label": "Descrição",
  "settings.subagents.form.description.placeholder":
    "Descrição curta exibida ao modelo",
  "settings.subagents.form.disallowedTools.label": "Ferramentas não permitidas",
  "settings.subagents.form.injectAgentsMd.label": "Injetar AGENTS.md",
  "settings.subagents.form.maxTurns.label": "Máximo de turnos",
  "settings.subagents.form.maxTurns.placeholder": "Herdar",
  "settings.subagents.form.model.label": "Modelo",
  "settings.subagents.form.name.label": "Nome",
  "settings.subagents.form.name.placeholder": "code-reviewer",
  "settings.subagents.form.permissionMode.label": "Modo de permissão",
  "settings.subagents.form.skills.label": "Skills",
  "settings.subagents.form.systemPrompt.label": "Prompt de sistema",
  "settings.subagents.form.systemPrompt.placeholder":
    "Descreva a função e as regras deste subagente...",
  "settings.subagents.form.tools.card.title":
    "Controle quais ferramentas este subagente pode usar.",
  "settings.subagents.form.tools.inheritAll": "Herdar todas",
  "settings.subagents.form.tools.label": "Ferramentas permitidas",
  "settings.subagents.form.tools.mode.all": "Todas as permissões por padrão",
  "settings.subagents.form.tools.mode.custom":
    "Ferramentas permitidas personalizadas",
  "settings.subagents.form.validation.descriptionRequired":
    "A descrição é obrigatória",
  "settings.subagents.form.validation.modelUnavailable":
    "Selecione um modelo disponível antes de salvar",
  "settings.subagents.form.validation.nameCharacters":
    "Apenas letras latinas sem acento, números e hifens (-) são permitidos; espaços, sublinhados e outros caracteres não são aceitos",
  "settings.subagents.form.validation.nameLength":
    "O comprimento deve estar entre {min} e {max}",
  "settings.subagents.form.validation.promptRequired":
    "O prompt de sistema é obrigatório",
  "settings.subagents.form.validation.thoughtLevelUnavailable":
    "Selecione um nível de raciocínio compatível com este modelo",
  "settings.subagents.group.builtIn": "Subagentes integrados",
  "settings.subagents.group.builtIn.hint":
    "Os perfis integrados são padrões do runtime e não podem ser editados aqui.",
  "settings.subagents.group.plugin": "Subagentes de plugins",
  "settings.subagents.group.plugin.hint":
    "Os perfis de plugins são carregados dos plugins ativados; apenas o modelo e o nível de raciocínio podem ser substituídos aqui.",
  "settings.subagents.group.user": "Instalados",
  "settings.subagents.model.defaultMain": "Herdar padrão",
  "settings.subagents.model.inherit": "Herdar",
  "settings.subagents.model.lite": "Lite",
  "settings.subagents.model.main": "Principal",
  "settings.subagents.model.select": "Selecionar modelo",
  "settings.subagents.modelLoadFailed": "Falha ao carregar a lista de modelos.",
  "settings.subagents.noDescription": "Sem descrição",
  "settings.subagents.openUserAgentsFolder":
    "Abrir pasta de subagentes do usuário",
  "settings.subagents.permissionMode.acceptEdits": "Aceitar edições",
  "settings.subagents.permissionMode.auto": "Automático",
  "settings.subagents.permissionMode.bypassPermissions": "Ignorar permissões",
  "settings.subagents.permissionMode.default": "Padrão",
  "settings.subagents.permissionMode.dontAsk": "Não perguntar",
  "settings.subagents.permissionMode.plan": "Plano",
  "settings.subagents.reasoningUnavailable": "Nível de raciocínio indisponível",
  "settings.subagents.scope.builtIn": "Integrado",
  "settings.subagents.scope.label": "Escopo",
  "settings.subagents.scope.plugin": "Plugin",
  "settings.subagents.scope.workspace": "Espaço de trabalho",
  "settings.subagents.searchPlaceholder": "Pesquisar subagentes...",
  "settings.subagents.table.enabled": "Ativado",
  "settings.subagents.table.model": "Modelo",
  "settings.subagents.table.name": "Nome",
  "settings.subagents.table.scope": "Escopo",
  "settings.subagents.table.tools": "Ferramentas",
  "settings.subagents.title": "Subagentes",
  "settings.subagents.toggleAria": "Alternar {name}",
  "settings.subagents.tools.all": "Todas as ferramentas",
  "settings.subagents.tools.inherit": "Herdar ferramentas",
  "settings.subagents.toolsCount": "{count} ferramentas",
  "settings.subagents.userScopeDesktopOnly":
    "No momento, os subagentes de nível de usuário estão disponíveis apenas no desktop.",
  "settings.subagents.workspaceScopeUnsupported":
    "Não é possível criar ou editar no nível do espaço de trabalho",
  "settings.subtitle":
    "Alterne entre as principais configurações à esquerda e edite os detalhes no painel à direita.",
  "settings.systemDescription":
    "Estas preferências afetam a experiência da janela atual.",
  "settings.systemTitle": "Geral",
  "settings.taskAutoArchive": "Arquivar sessões antigas automaticamente",
  "settings.taskAutoArchiveDays": "Retenção para arquivamento",
  "settings.taskAutoArchiveDays.option.14": "Arquivar após 14 dias",
  "settings.taskAutoArchiveDays.option.3": "Arquivar após 3 dias",
  "settings.taskAutoArchiveDays.option.30": "Arquivar após 30 dias",
  "settings.taskAutoArchiveDays.option.7": "Arquivar após 7 dias",
  "settings.taskAutoArchiveDaysDescription":
    "Uma sessão só se torna elegível para arquivamento automático depois que sua última atualização ultrapassa este período.",
  "settings.taskAutoArchiveDescription":
    "Arquiva periodicamente as sessões cuja última atividade é anterior ao período de retenção; sessões fixadas e em execução nunca são afetadas.",
  "settings.teams.archive.action": "Arquivar",
  "settings.teams.archive.confirmAction": "Arquivar",
  "settings.teams.archive.confirmDescription":
    "Uma equipe arquivada sai da lista normal e seus membros, convites e projetos ficam congelados; você pode desfazer isso a qualquer momento.",
  "settings.teams.archive.confirmTitle": "Arquivar “{team}”?",
  "settings.teams.archived.badge": "Arquivada",
  "settings.teams.archived.notice":
    "Uma equipe arquivada não aceita novos membros, convites nem projetos. Para continuar gerenciando-a, use Restaurar primeiro.",
  "settings.teams.archived.noticeTitle": "Esta equipe está arquivada",
  "settings.teams.create.action": "Criar",
  "settings.teams.create.description":
    "Quem cria se torna proprietário da equipe; apenas uma sessão de conta pode criar uma equipe.",
  "settings.teams.create.label": "Nova equipe",
  "settings.teams.create.placeholder": "Nome da equipe",
  "settings.teams.delete.action": "Excluir equipe",
  "settings.teams.delete.confirmAction": "Excluir permanentemente",
  "settings.teams.delete.confirmDescription":
    "Isso não pode ser desfeito: as associações, convites e projetos da equipe são excluídos junto com ela e não podem ser recuperados. Excluir permanentemente?",
  "settings.teams.delete.confirmTitle": "Excluir permanentemente “{team}”?",
  "settings.teams.description":
    "Crie equipes e gerencie membros e convites nesta instância autohospedada. O endereço e o token são compartilhados com Instância autohospedada.",
  "settings.teams.inviteStatus.accepted": "Esgotado",
  "settings.teams.inviteStatus.expired": "Expirado",
  "settings.teams.inviteStatus.pending": "Pendente",
  "settings.teams.inviteStatus.revoked": "Revogado",
  "settings.teams.invites.code.copied": "Copiado.",
  "settings.teams.invites.code.copy": "Copiar código",
  "settings.teams.invites.code.copyFailed":
    "Falha ao copiar: este ambiente não permite acesso à área de transferência.",
  "settings.teams.invites.code.description":
    "Ao fechar isto, só resta o status: a instância guarda um resumo e o link carrega o código, então ambos só podem ser entregues uma vez.",
  "settings.teams.invites.code.dismiss": "Entendi",
  "settings.teams.invites.code.title":
    "O código em texto puro é mostrado apenas uma vez",
  "settings.teams.invites.create": "Gerar código de convite",
  "settings.teams.invites.createDescription":
    "Deixe usos e dias vazios para usar os padrões da instância.",
  "settings.teams.invites.description":
    "Gere um código de convite e entregue-o; a outra pessoa o resgata nas configurações após entrar.",
  "settings.teams.invites.draftInvalid":
    "Usos e dias devem ser números inteiros positivos: no máximo {maxDays} dias e {maxUses} usos.",
  "settings.teams.invites.emailLabel": "E-mail vinculado (opcional)",
  "settings.teams.invites.emailPlaceholder":
    "Somente este e-mail pode resgatar",
  "settings.teams.invites.empty": "Ainda não há convites.",
  "settings.teams.invites.error": "Não foi possível ler os convites: {reason}",
  "settings.teams.invites.expiresLabel": "Dias de validade (opcional)",
  "settings.teams.invites.expiresPlaceholder": "Dias",
  "settings.teams.invites.labelLabel": "Nota (opcional)",
  "settings.teams.invites.labelPlaceholder": "Para quem é",
  "settings.teams.invites.link.copy": "Copiar link",
  "settings.teams.invites.loading": "Carregando convites…",
  "settings.teams.invites.maxUsesLabel": "Usos (opcional)",
  "settings.teams.invites.maxUsesPlaceholder": "Usos",
  "settings.teams.invites.refresh": "Atualizar",
  "settings.teams.invites.remaining": "Restam {count} usos",
  "settings.teams.invites.revoke": "Revogar",
  "settings.teams.invites.revoke.confirmAction": "Revogar",
  "settings.teams.invites.revoke.confirmDescription":
    "O código deixa de funcionar imediatamente; quem já entrou não é afetado.",
  "settings.teams.invites.revoke.confirmTitle": "Revogar este convite?",
  "settings.teams.invites.roleLabel": "Cargo concedido",
  "settings.teams.invites.title": "Convites",
  "settings.teams.list.description":
    "Escolha uma equipe para gerenciar abaixo seus membros, convites e projetos.",
  "settings.teams.list.empty":
    "Nenhuma equipe desta instância está visível para você ainda.",
  "settings.teams.list.error": "Não foi possível ler as equipes: {reason}",
  "settings.teams.list.label": "Equipes",
  "settings.teams.list.loading": "Carregando equipes…",
  "settings.teams.list.refresh": "Atualizar",
  "settings.teams.list.select": "Selecionar",
  "settings.teams.list.selectHint": "Selecione uma equipe acima primeiro.",
  "settings.teams.list.selected": "Selecionada",
  "settings.teams.members.add.action": "Adicionar",
  "settings.teams.members.add.description":
    "A conta já deve existir nesta instância; o proprietário só pode ser definido por transferência.",
  "settings.teams.members.add.label": "Adicionar membro",
  "settings.teams.members.add.userIdLabel": "ID da conta",
  "settings.teams.members.add.userIdPlaceholder": "O ID da conta deles",
  "settings.teams.members.description":
    "Adicionar um membro usa o ID da conta dele nesta instância, não o e-mail.",
  "settings.teams.members.empty": "Esta equipe ainda não tem membros.",
  "settings.teams.members.error": "Não foi possível ler os membros: {reason}",
  "settings.teams.members.loading": "Carregando membros…",
  "settings.teams.members.ownerHint":
    "A linha do proprietário não pode ser alterada nem removida: o proprietário precisa transferir a propriedade primeiro.",
  "settings.teams.members.readOnly":
    "Seu cargo ({role}) não pode alterar membros; esta página é somente leitura.",
  "settings.teams.members.refresh": "Atualizar",
  "settings.teams.members.remove": "Remover",
  "settings.teams.members.remove.confirmAction": "Remover",
  "settings.teams.members.remove.confirmDescription":
    "{userId} perde o acesso a esta equipe imediatamente. Isso não pode ser desfeito.",
  "settings.teams.members.remove.confirmTitle": "Remover este membro?",
  "settings.teams.members.roleLabel": "Cargo",
  "settings.teams.members.save": "Salvar",
  "settings.teams.members.title": "Membros",
  "settings.teams.members.transfer": "Transferir propriedade",
  "settings.teams.members.transfer.confirmAction": "Transferir",
  "settings.teams.members.transfer.confirmDescription":
    "Após a transferência, seu cargo nesta equipe cai para administrador e só {userId} pode devolvê-la.",
  "settings.teams.members.transfer.confirmTitle": "Transferir a propriedade?",
  "settings.teams.members.usage": "{count} / {limit} membros",
  "settings.teams.projects.create": "Novo projeto",
  "settings.teams.projects.description":
    "Um projeto precisa de um caminho no lado do servidor antes de aparecer na lista de espaços de trabalho do cliente.",
  "settings.teams.projects.empty": "Esta equipe ainda não tem projetos.",
  "settings.teams.projects.error": "Não foi possível ler os projetos: {reason}",
  "settings.teams.projects.loading": "Carregando projetos…",
  "settings.teams.projects.nameLabel": "Nome do projeto",
  "settings.teams.projects.namePlaceholder": "Nome do projeto",
  "settings.teams.projects.noPath": "Sem caminho no lado do servidor",
  "settings.teams.projects.pathLabel":
    "Caminho do espaço de trabalho no servidor (opcional)",
  "settings.teams.projects.pathPlaceholder": "/srv/team/site",
  "settings.teams.projects.readOnly":
    "Apenas o proprietário pode criar projetos.",
  "settings.teams.projects.refresh": "Atualizar",
  "settings.teams.projects.title": "Projetos",
  "settings.teams.redeem.action": "Resgatar",
  "settings.teams.redeem.description":
    "Recebeu um convite? Cole o código aqui; um resgate bem-sucedido leva você direto para essa equipe.",
  "settings.teams.redeem.placeholder": "Código de convite",
  "settings.teams.redeem.title": "Resgatar um código de convite",
  "settings.teams.restore.action": "Restaurar",
  "settings.teams.restore.confirmAction": "Restaurar",
  "settings.teams.restore.confirmDescription":
    "Ela volta para a lista de equipes; membros, convites e projetos ficam como estão.",
  "settings.teams.restore.confirmTitle": "Restaurar “{team}”?",
  "settings.teams.role.admin": "Administrador",
  "settings.teams.role.member": "Membro",
  "settings.teams.role.owner": "Proprietário",
  "settings.teams.role.viewer": "Leitor",
  "settings.teams.title": "Equipes",
  "settings.teams.unconfigured.description":
    "A gestão de equipes precisa de uma instância: preencha o endereço do serviço e o token em Instância autohospedada (ou use Conectar para entrar uma vez), volte aqui e esta seção a lê automaticamente.",
  "settings.teams.unconfigured.title":
    "Ainda não conectado a uma instância autohospedada",
  "settings.terminalFontFamily": "Fonte do terminal",
  "settings.terminalFontFamilyDescription":
    "Deixe em branco para detectar automaticamente as configurações do terminal do sistema; defina um valor para substituir a fonte do terminal do Quin.",
  "settings.terminalFontFamilyPlaceholder":
    "Deixe em branco para herdar, ex.: MesloLGS NF, monospace",
  "settings.terminalProfile": "Herdar perfil do terminal do sistema",
  "settings.terminalProfileDescription":
    "Ao iniciar o terminal integrado, herda, quando possível, o ambiente do shell de login, proxy, variáveis do Kubernetes e a fonte do terminal local.",
  "settings.themeCardDescription":
    "Use claro, escuro ou siga a configuração do sistema",
  "settings.themeCardTitle": "Tema",
  "settings.themeMode": "Tema do app",
  "settings.themeMode.dark": "Escuro",
  "settings.themeMode.light": "Claro",
  "settings.themeMode.system": "Sistema",
  "settings.themeMode.zai-dark": "Escuro",
  "settings.themeMode.zai-light": "Claro",
  "settings.themeModeDescription":
    "Escolha claro, escuro ou siga o tema do sistema.",
  "settings.title": "Configurações",
  "settings.toolGroupingChanges": "Agrupar alterações de arquivos",
  "settings.toolGroupingChangesDescription":
    "Agrupa chamadas consecutivas de Write, Edit e ApplyPatch em uma seção Alterações.",
  "settings.toolGroupingExplore": "Agrupar ferramentas de exploração",
  "settings.toolGroupingExploreDescription":
    "Agrupa leituras e buscas consecutivas em uma seção Explorar.",
  "settings.toolGroupingTerminal": "Agrupar comandos de terminal",
  "settings.toolGroupingTerminalDescription":
    "Agrupa comandos de shell consecutivos que não são somente leitura em uma seção Terminal.",
  "settings.toolSearch": "Pesquisa de ferramentas",
  "settings.toolSearch.auto": "Automático",
  "settings.toolSearch.local": "Local",
  "settings.toolSearch.off": "Desativado",
  "settings.toolSearchDescription":
    "Automático seleciona a pesquisa nativa ou local conforme o modelo. Local carrega ferramentas sob demanda. Desativado envia o catálogo completo de ferramentas. Aplica-se a novas sessões e a sessões restauradas após reiniciar o app; sessões ativas mantêm suas configurações.",
  "settings.totalTokensReminder": "Lembrete de orçamento de tokens",
  "settings.totalTokensReminderDescription":
    "Informa ao modelo um orçamento fixo de tokens e quanto resta a cada turno, em novas sessões e em sessões restauradas após reiniciar o app. É apenas um lembrete e não limita o uso. Sessões ativas mantêm a configuração atual.",
  "settings.uiFontSize": "Tamanho da fonte da interface",
  "settings.uiFontSizeDescription":
    "Ajusta o texto da interface sem alterar ícones ou dimensões do layout.",
  "settings.usage.activeDays": "Dias ativos",
  "settings.usage.activityTitle": "Atividade",
  "settings.usage.appUsageLoadingDescription":
    "Lendo o histórico local de sessões do app; isso pode levar um momento.",
  "settings.usage.appUsageRangeTitle": "Período",
  "settings.usage.averageDailyCredits": "Média diária de créditos",
  "settings.usage.billingBanner.apiKeys": "Chaves de API",
  "settings.usage.billingBanner.buy": "Comprar Coding Plan",
  "settings.usage.billingBanner.compactDescription":
    "Conecte sua conta {provider} para sincronizar o uso.",
  "settings.usage.billingBanner.description":
    "Conecte sua conta {provider} para consultar os benefícios do Coding Plan e continue programando no Quin após a compra ou configuração.",
  "settings.usage.billingBanner.title": "Coding Plan {provider}",
  "settings.usage.billingBanner.usageDetails": "Detalhes de uso",
  "settings.usage.cacheHitRate": "Taxa de acerto do cache",
  "settings.usage.calls": "Chamadas",
  "settings.usage.checkApiKey": "Verificar conta",
  "settings.usage.creditUnit": "créditos",
  "settings.usage.creditsTotal": "Total de créditos",
  "settings.usage.currentStreak": "Sequência atual",
  "settings.usage.dailyChart.max": "Máximo",
  "settings.usage.dailyChart.peak": "Dia de pico",
  "settings.usage.dailyChartDescription":
    "Tendência de uso de tokens por dia ao longo de {days} dias.",
  "settings.usage.dailyChartTitle": "Gráfico de tendência diária de tokens",
  "settings.usage.dayLabel.fri": "Sex",
  "settings.usage.dayLabel.mon": "Seg",
  "settings.usage.dayLabel.wed": "Qua",
  "settings.usage.duration.day": "d",
  "settings.usage.duration.hour": "h",
  "settings.usage.duration.minute": "min",
  "settings.usage.duration.second": "s",
  "settings.usage.emptyDescription":
    "O período selecionado ainda não tem dados de uso.",
  "settings.usage.emptyTitle": "Ainda não há dados de uso",
  "settings.usage.entitlementConcurrency": "Prioridade de concorrência",
  "settings.usage.entitlementConcurrencyValue": "{value}",
  "settings.usage.entitlementDescription":
    "Sincronize o nível exato do plano, o pool de prompts de 5 horas, a cota semanal e a cota mensal de ferramentas a partir da conta do Coding Plan conectada.",
  "settings.usage.entitlementError":
    "Não foi possível carregar os benefícios do Coding Plan. Tente novamente mais tarde ou verifique a configuração do provedor.",
  "settings.usage.entitlementExpires": "Expira em {date}",
  "settings.usage.entitlementFiveHourUsage": "Restante (5 horas)",
  "settings.usage.entitlementHidden":
    "O provedor marcou este saldo como oculto",
  "settings.usage.entitlementLoginRequired": "É necessário entrar",
  "settings.usage.entitlementMonthlyMcpUsage": "Chamadas de ferramentas",
  "settings.usage.entitlementNoPlan": "Nenhum Coding Plan ativo",
  "settings.usage.entitlementNotConfigured":
    "Nenhuma conta do Coding Plan Z.ai ou BigModel conectada está disponível para consulta de cota. Conecte primeiro uma conta do Coding Plan.",
  "settings.usage.entitlementPlan": "Plano ativo",
  "settings.usage.entitlementPlanLevel": "Nível do plano",
  "settings.usage.entitlementPolicyHint":
    "Os valores de cota seguem o guia de uso atual e podem mudar conforme a política da plataforma.",
  "settings.usage.entitlementPromptCap": "Pool de prompts de 5 horas",
  "settings.usage.entitlementPromptCapValue": "{value} prompts",
  "settings.usage.entitlementRealtime":
    "Sincronizado com a API de cotas do provedor",
  "settings.usage.entitlementRemaining": "Uso de ferramentas",
  "settings.usage.entitlementResetAt": "Redefinição: {time}",
  "settings.usage.entitlementResetTime": "Próxima redefinição",
  "settings.usage.entitlementServerMcpUsage": "Quin MCP",
  "settings.usage.entitlementStatusActive": "Ativo",
  "settings.usage.entitlementStatusError": "Erro",
  "settings.usage.entitlementStatusLoading": "Carregando",
  "settings.usage.entitlementStatusLoginRequired": "É necessário entrar",
  "settings.usage.entitlementStatusNoPlan": "Sem assinatura",
  "settings.usage.entitlementStatusNotConfigured": "Não configurado",
  "settings.usage.entitlementTitle": "Benefícios do Coding Plan",
  "settings.usage.entitlementTokenUsage":
    "{percent} do pool de prompts de 5 horas usado",
  "settings.usage.entitlementToolCap": "Cota mensal de MCP/ferramentas",
  "settings.usage.entitlementToolCapValue": "{value}/mês",
  "settings.usage.entitlementUsageDetails": "Detalhes do uso de ferramentas",
  "settings.usage.entitlementWeeklyUsage": "Restante na semana",
  "settings.usage.error":
    "Não foi possível carregar as estatísticas de uso. Tente novamente mais tarde ou verifique a rede e a configuração do provedor.",
  "settings.usage.estimationHint":
    "Estimado a partir do histórico local de sessões",
  "settings.usage.favoriteModel": "Modelo favorito",
  "settings.usage.favoriteModelShare": "{share} do total",
  "settings.usage.heatmap.intensity": "Intensidade de pico",
  "settings.usage.heatmap.less": "Menos",
  "settings.usage.heatmap.more": "Mais",
  "settings.usage.heatmap.range.cumulative": "Acumulado",
  "settings.usage.heatmap.range.daily": "Diário",
  "settings.usage.heatmap.range.weekly": "Semanal",
  "settings.usage.heatmapCell": "{date}\n{tokens} tokens · {turns} mensagens",
  "settings.usage.heatmapCumulativeCell":
    "Acumulado até a semana de {date}\n{tokens} tokens · {turns} mensagens",
  "settings.usage.heatmapCumulativeToolCell":
    "Acumulado até a semana de {date}\n{tokens} tokens · {tools} ferramentas",
  "settings.usage.heatmapDescription":
    "O dia mais movimentado foi {day}, com cerca de {tokens} tokens.",
  "settings.usage.heatmapTitle": "Atividade de tokens",
  "settings.usage.heatmapToolCell":
    "{date}\n{tokens} tokens · {tools} ferramentas",
  "settings.usage.heatmapWeeklyCell":
    "Semana de {date}\n{tokens} tokens · {turns} mensagens",
  "settings.usage.heatmapWeeklyToolCell":
    "Semana de {date}\n{tokens} tokens · {tools} ferramentas",
  "settings.usage.lastRefreshTime": "Última atualização: {time}",
  "settings.usage.lifetimePeakTokens": "Pico de tokens",
  "settings.usage.lifetimeTotalTokens": "Total de tokens",
  "settings.usage.loadingTitle": "Calculando uso",
  "settings.usage.longestSession": "Sessão mais longa",
  "settings.usage.longestStreak": "Maior sequência",
  "settings.usage.messages": "Mensagens",
  "settings.usage.modelChart.cachedInput": "Em cache",
  "settings.usage.modelChart.input": "Entrada",
  "settings.usage.modelChart.other": "Outros modelos",
  "settings.usage.modelChart.output": "Saída",
  "settings.usage.modelChart.remoteTokens": "Da API de uso por modelo",
  "settings.usage.modelChart.uncachedInput": "Sem cache",
  "settings.usage.modelChartDescription":
    "{model} tem atualmente a maior participação, com cerca de {share}.",
  "settings.usage.modelChartTitle": "Uso por modelo",
  "settings.usage.modelUsageTitle": "Uso por modelo",
  "settings.usage.peakHour": "Horário de pico",
  "settings.usage.peakHourTokens": "{tokens} tokens",
  "settings.usage.quotaTitle": "Cota restante",
  "settings.usage.range.30d": "Últimos 30 dias",
  "settings.usage.range.7d": "Últimos 7 dias",
  "settings.usage.range.all": "Todo o período",
  "settings.usage.refresh": "Atualizar",
  "settings.usage.remoteTokenHint":
    "Da API de uso de modelos do provedor selecionado",
  "settings.usage.sectionDescription":
    "Gerado a partir do histórico de sessões local do app.",
  "settings.usage.sectionDescriptionRemote":
    "Sincronizado com a API de monitoramento do provedor selecionado para obter o uso real de tokens e ferramentas.",
  "settings.usage.sectionTitle": "Estatísticas de uso",
  "settings.usage.sessions": "Sessões",
  "settings.usage.sourceProvider": "Fonte: {provider}",
  "settings.usage.timesUnit": " vezes",
  "settings.usage.tokenTotal": "Uso total de tokens",
  "settings.usage.tokenUnit": "tokens",
  "settings.usage.toolCallsEmpty":
    "Nenhuma chamada de ferramenta neste período",
  "settings.usage.toolCallsTotal": "Chamadas de ferramentas",
  "settings.usage.toolCallsUnit": "chamadas",
  "settings.usage.toolChartDescription":
    "Da API de uso de ferramentas do provedor selecionado: contagem de chamadas de Network Search / Web Reader / Zread.",
  "settings.usage.toolChartTitle": "Distribuição do uso de ferramentas",
  "settings.usage.toolUsageTitle": "Uso de ferramentas",
  "settings.usage.totalTokens": "Uso de tokens",
  "settings.usage.totalUsageDuration": "Tempo total de uso",
  "settings.usage.trendsTitle": "Tendências de uso",
  "settings.usage.unknownModel": "Modelo desconhecido",
  "settings.usageDataRetention": "Retenção de dados de uso",
  "settings.usageDataRetention.option.180": "180 dias",
  "settings.usageDataRetention.option.30": "30 dias",
  "settings.usageDataRetention.option.365": "365 dias",
  "settings.usageDataRetention.option.90": "90 dias",
  "settings.usageDataRetention.option.forever": "Manter para sempre",
  "settings.usageDataRetention.saveError":
    "Falha ao salvar a retenção de dados de uso.",
  "settings.usageDataRetentionDescription":
    "Por quanto tempo são mantidos os detalhes de uso de requisições ao modelo, turnos e chamadas de ferramentas. Manter para sempre aumenta o uso de disco com o tempo; com um período limitado, os registros antigos são removidos na próxima gravação de uso e a mudança vale após a próxima inicialização do agente.",
  "settings.usageDescription":
    "Veja uma estimativa da atividade e do uso de modelos agregados a partir das sessões locais.",
  "settings.usageTitle": "Estatísticas de uso",
  "settings.voice.autoSend": "Envio automático",
  "settings.voice.autoSendHint.auto":
    "A transcrição é enviada assim que fica pronta — como se você apertasse enviar. Se não estiver olhando, uma mensagem mal ouvida já foi.",
  "settings.voice.autoSendHint.autoWithUndo":
    "A transcrição é enviada {seconds} segundos depois. Até lá aparece uma barra de desfazer acima da caixa de entrada; pressione desfazer e nada é enviado (o texto fica na caixa).",
  "settings.voice.autoSendHint.confirm":
    "A transcrição só é inserida na caixa de entrada; você pressiona enviar. Palavras mal ouvidas ainda podem ser corrigidas, e você sempre decide o que é enviado.",
  "settings.voice.autoSendOption.auto": "Enviar automaticamente",
  "settings.voice.autoSendOption.autoWithUndo":
    "Enviar automaticamente com janela para desfazer",
  "settings.voice.autoSendOption.confirm":
    "Apenas inserir e aguardar confirmação (padrão)",
  "settings.voice.autoSendWarn.auto":
    "Isso envia o conteúdo direto ao modelo: palavras mal ouvidas, ou uma frase que você ainda estava terminando, não ficam retidas para confirmação.",
  "settings.voice.autoSendWarn.autoWithUndo":
    "Uma mensagem enviada não pode ser retirada da conversa — “desfazer” aqui é mudar de ideia antes do envio, e quando a janela fecha a mensagem já foi.",
  "settings.voice.description":
    "Qual provedor transcreve a entrada do microfone, qual idioma você fala e se uma transcrição é enviada por você. Deixe os dois campos de transcrição em “Auto” e o roteamento é por capacidade, com detecção automática do idioma.",
  "settings.voice.destination": "Para onde vai sua gravação",
  "settings.voice.destination.lan":
    "Sua gravação só vai para o endpoint de rede privada {host}; ela nunca sai da sua rede.",
  "settings.voice.destination.machine":
    "Sua gravação só vai para o endpoint local {host}; ela nunca sai desta máquina.",
  "settings.voice.destination.providers":
    "Sua gravação será enviada a um dos seus provedores de transcrição configurados: {labels}.",
  "settings.voice.destination.public": "Sua gravação será enviada para {host}.",
  "settings.voice.destinationFact":
    "Durante a transcrição, a gravação é gravada brevemente na pasta .quin/voice/ dentro do seu espaço de trabalho e apagada assim que a transcrição termina, com sucesso ou não. O Quin Work não guarda cópia nem retransmite nada.",
  "settings.voice.dictation.hold": "Segure para ditar",
  "settings.voice.dictation.holdHint":
    "Segure dentro do app para ditar na caixa de entrada",
  "settings.voice.dictation.recording": "Pressione um atalho…",
  "settings.voice.dictation.title": "Ditado",
  "settings.voice.dictation.toggle": "Alternar atalho de ditado",
  "settings.voice.dictation.toggleHint":
    "Pressione uma vez para começar a ditar e de novo para parar",
  "settings.voice.dictation.unset": "Não definido",
  "settings.voice.globalHotkey": "Atalho global",
  "settings.voice.globalHotkey.status.failed":
    "A solicitação de registro falhou. Tente novamente.",
  "settings.voice.globalHotkey.status.invalid":
    "A combinação armazenada é inválida (é necessário pelo menos um modificador); nada foi registrado.",
  "settings.voice.globalHotkey.status.invalidKey":
    "Esta combinação não é aceita, então nada foi registrado.",
  "settings.voice.globalHotkey.status.needKey":
    "Nenhuma combinação gravada ainda; nada foi registrado.",
  "settings.voice.globalHotkey.status.off": "Desativado",
  "settings.voice.globalHotkey.status.registered": "Registrado {hotkey}",
  "settings.voice.globalHotkey.status.unavailable":
    "Esta combinação está em uso pelo sistema ou por outro app, por isso não foi registrada. Tente outra.",
  "settings.voice.globalHotkey.status.unregistered": "Ainda não registrado.",
  "settings.voice.globalHotkeyClearAria": "Limpar atalho global",
  "settings.voice.globalHotkeyDisabledHint":
    "Enquanto o interruptor está desligado, nenhum atalho do sistema é registrado.",
  "settings.voice.globalHotkeyHint":
    "Quando ativado, esta combinação inicia ou para a entrada de voz mesmo com o app sem foco (você em outra janela). Desativado por padrão.",
  "settings.voice.globalHotkeyKey": "Combinação de teclas",
  "settings.voice.globalHotkeyKeyHint":
    "Clique em Gravar e pressione a combinação uma vez. Ela precisa de pelo menos um modificador (Ctrl / Cmd / Alt), por exemplo Ctrl+Shift+V.",
  "settings.voice.globalHotkeyPendingSave": "Vale após salvar.",
  "settings.voice.globalHotkeyPrivacy":
    "Com o app sem foco, pressionar esta combinação começa a gravar; o áudio continua indo só para o serviço de transcrição que você configurou.",
  "settings.voice.globalHotkeyRecord": "Gravar",
  "settings.voice.globalHotkeyRecording": "Pressione teclas…",
  "settings.voice.globalHotkeyRecordingHint":
    "Esc para cancelar · Backspace para limpar",
  "settings.voice.language": "Idioma falado",
  "settings.voice.languageAuto": "Detectar automaticamente",
  "settings.voice.languageHint":
    "A detecção automática erra frases curtas (por exemplo, “faça em duas colunas”); fixar seu idioma habitual é mais confiável.",
  "settings.voice.microphone": "Microfone",
  "settings.voice.microphoneDefault": "Padrão do sistema",
  "settings.voice.microphoneHint": "Usado para o ditado por voz",
  "settings.voice.provider": "Provedor de transcrição",
  "settings.voice.providerAuto": "Auto (rotear por capacidade)",
  "settings.voice.providerEmpty":
    "Nenhum provedor tem a capacidade “fala para texto” ativada ainda. Ative-a em um deles em Provedores de modelos; caso contrário, a entrada de voz não funciona.",
  "settings.voice.providerHint":
    "Lista apenas os provedores com a capacidade “fala para texto” ativada em Provedores de modelos.",
  "settings.voice.saved":
    "Salvo — vale para sua próxima gravação ou leitura em voz alta.",
  "settings.voice.speed": "Velocidade",
  "settings.voice.speedAuto": "Auto",
  "settings.voice.speedHint":
    "Multiplicador de velocidade de reprodução para a leitura em voz alta; deixe vazio para o padrão do provedor.",
  "settings.voice.synthesisProvider": "Provedor de voz",
  "settings.voice.synthesisProviderEmpty":
    "Nenhum provedor tem a capacidade “síntese de fala” ativada ainda. Ative-a em um deles em Provedores de modelos; caso contrário, a leitura em voz alta não funciona.",
  "settings.voice.synthesisProviderHint":
    "Lista apenas os provedores com a capacidade “síntese de fala” ativada em Provedores de modelos.",
  "settings.voice.local.title": "Transcrição local",
  "settings.voice.local.remoteProvider": "Provedor remoto",
  "settings.voice.local.remotePreset.deepseek": "DeepSeek ASR",
  "settings.voice.local.remotePreset.siliconflow": "SiliconFlow (SenseVoice)",
  "settings.voice.local.remotePreset.groq": "Groq (Whisper Turbo)",
  "settings.voice.local.remotePreset.openai": "OpenAI Transcribe",
  "settings.voice.local.remotePreset.custom": "Compatível com OpenAI / auto-hospedado",
  "settings.voice.local.remoteTest": "Testar conexão",
  "settings.voice.local.remoteSave": "Salvar e aplicar",
  "settings.voice.local.remoteSaved": "Salvo",
  "settings.voice.local.remoteModelCustom": "Personalizado…",
  "settings.voice.local.remoteBaseUrlRequired": "Informe um endereço de API",
  "settings.voice.local.remoteTestUnavailable":
    "O teste de conexão não está disponível nesta plataforma",
  "settings.voice.local.remoteProtocol": "Protocolo",
  "settings.voice.local.remoteProtocolOpenai": "Compatível com OpenAI",
  "settings.voice.local.remoteProtocolDeepseek": "DeepSeek",
  "settings.voice.local.remoteBaseUrl": "Endereço da API",
  "settings.voice.local.remoteBaseUrlHint":
    "Informe a origem, …/v1 ou o endpoint completo. Compatível com OpenAI usa /audio/transcriptions; DeepSeek usa /v1/tools/asr.",
  "settings.voice.local.remoteApiKey": "Chave de API",
  "settings.voice.local.remoteApiKeyHint":
    "Salva nas credenciais criptografadas deste dispositivo, nunca no arquivo de configurações.",
  "settings.voice.local.remoteApiKeySaved": "Salva (digite um novo valor para substituir)",
  "settings.voice.local.remoteModel": "Modelo",
  "settings.voice.local.remoteModelHint":
    "Ex.: whisper-1, FunAudioLLM/SenseVoiceSmall; deixe vazio para o servidor decidir.",
  "settings.voice.local.remoteDirectDescription":
    "O ASR remoto chama diretamente o endpoint informado: a gravação é enviada para lá, o tempo limite é de cerca de {timeout} s e o texto é inserido na caixa de entrada.",
  "settings.voice.local.recommendation":
    "Para reuniões diárias em chinês, inglês, japonês, coreano ou cantonês, prefira o SenseVoice (pontuação completa, o mais rápido). Mude para o Whisper em idiomas menos comuns, como russo, alemão ou francês.",
  "settings.voice.local.remoteProviderHint":
    "Lista apenas provedores com endpoint de API configurado. A transcrição remota é enviada ao endpoint /audio/transcriptions compatível com OpenAI.",
  "settings.voice.local.tab.local": "Reconhecimento local",
  "settings.voice.local.tab.remote": "ASR remoto",
  "settings.voice.local.whisperBaseDescription":
    "99 idiomas · leve e rápido · ideal para dispositivos modestos",
  "settings.voice.local.remoteDescription":
    "O ASR remoto usa o provedor de transcrição configurado em Configurações de modelos: a gravação é enviada a esse provedor e o texto é inserido na caixa de entrada.",
  "settings.voice.local.sensevoiceDescription":
    "Ideal para chinês, inglês, japonês, coreano e cantonês · pontuação completa · muito rápido",
  "settings.voice.local.whisperDescription":
    "99 idiomas · maior precisão · download maior",
  "settings.voice.local.inUse": "Em uso",
  "settings.voice.local.use": "Usar",
  "settings.voice.local.description":
    "O áudio é processado apenas neste dispositivo e não sai dele. O mecanismo e o modelo (cerca de 200–300 MB) são baixados no primeiro uso; se o reconhecimento local falhar, o Quin recorre ao provedor de transcrição e mostra o motivo.",
  "settings.voice.local.enabled": "Ativar transcrição local",
  "settings.voice.local.model": "Modelo de reconhecimento",
  "settings.voice.local.ready": "Pronto · {size}",
  "settings.voice.local.download": "Baixar e ativar",
  "settings.voice.local.remove": "Excluir (libera {size})",
  "settings.voice.local.enginePath": "Pasta do mecanismo (vazio = padrão)",
  "settings.voice.title": "Voz",

  "settings.meeting.title": "Assistente de reuniões",
  "settings.meeting.detectEnabled": "Avisar quando um app de reunião for detectado",
  "settings.meeting.detectEnabledHint": "A detecção só lê o estado de uso do microfone do sistema; nenhum áudio é capturado até você clicar em Iniciar gravação.",
  "settings.meeting.cooldown": "Espera do aviso",
  "settings.meeting.cooldownHint": "O mesmo app não é avisado novamente durante a espera.",
  "settings.meeting.cooldownOption": "{minutes} min",
  "settings.meeting.systemAudio": "Capturar áudio do sistema",
  "settings.meeting.systemAudioHint": "Também grava os participantes remotos; sem permissão de áudio do sistema, apenas microfone.",
  "settings.meeting.retention": "Retenção do histórico",
  "settings.meeting.retentionHint": "Reuniões encerradas são limpas após o período de retenção (incluindo legendas e resumo).",
  "settings.meeting.retentionForever": "Manter para sempre",
  "settings.meeting.retentionDays": "{days} dias",
  "settings.meeting.extraAppsHint": "Opcional: nomes de processo separados por vírgula para softwares de reunião não listados.",
  "settings.meeting.apps": "Aplicativos de reunião detectados",
  "settings.meeting.appsHint": "Você é avisado quando um app selecionado usa o microfone; apenas aviso, nunca gravação automática.",
  "settings.meeting.extraAppsAdvanced": "Aplicativos personalizados (avançado)",
  "settings.meeting.engine": "Mecanismo de voz local",

  "settings.meeting.engineHint": "As legendas ao vivo seguem a configuração: com a transcrição local ativada o mecanismo local precisa estar pronto; caso contrário usa-se um provedor de modelo com a capacidade “Reconhecimento de voz (ASR)”. Você ainda pode gravar quando não estiver pronto, mas nenhuma legenda é gerada.",
  "settings.meeting.engineRecheck": "Verificar o mecanismo novamente",

  "settings.meeting.engineStatus.ready": "Pronto",
  "settings.meeting.engineStatus.missing": "Não pronto",
  "settings.meeting.engineStatus.checking": "Verificando",  "settings.meeting.appsAll": "Todos os apps",
  "settings.meeting.appsSelected": "{count} selecionados",
  "settings.meeting.appsNone": "Nenhum selecionado",
  "settings.meeting.appsSelectAll": "Selecionar tudo",
  "settings.meeting.appsClear": "Limpar",  "settings.meeting.engineChecking": "Verificando o estado do mecanismo…",
  "settings.meeting.engineReady": "Pronto: as reuniões geram legendas ao vivo.",
  "settings.meeting.engineMissing": "Não pronto: você pode gravar, mas sem legendas. Ative a transcrição local em Voz ou marque Reconhecimento de voz (ASR) para um modelo em Modelos.",
  "settings.meeting.privacy": "Privacidade: o áudio é processado localmente e nunca é salvo; os registros ficam no banco de dados local.",
  "settings.meeting.micDevice": "Microfone de reuniões",
  "settings.meeting.micDeviceHint": "Microfone usado na captura de reuniões; deixe vazio para seguir as configurações de entrada de voz ou o padrão do sistema",
  "settings.meeting.language": "Idioma de reconhecimento",
  "settings.meeting.languageHint": "O reconhecimento local detecta o idioma automaticamente; o ASR remoto usa esta dica",
  "settings.meeting.languageAuto": "Automático",
  "settings.meeting.languageOption.zh": "Chinês",
  "settings.meeting.languageOption.en": "Inglês",
  "settings.meeting.languageOption.ja": "Japonês",
  "settings.meeting.languageOption.ko": "Coreano",
  "settings.meeting.languageOption.yue": "Cantonês",
  "settings.meeting.speakerGuess": "Adivinhar nomes de falantes com IA",
  "settings.meeting.speakerGuessHint": "Ao final da reunião, usa o modelo principal atual para adivinhar nomes a partir de apresentações, formas de tratamento e outras pistas (envia apenas o texto transcrito; pode desativar a qualquer momento)",
  "settings.meeting.speakerDisplay": "Exibição dos falantes",
  "settings.meeting.speakerDisplayHint": "Como os falantes aparecem nas legendas",
  "settings.meeting.speakerModel": "Modelo de reconhecimento de falantes",
  "settings.meeting.speakerModelMissing": "O modelo de reconhecimento de falantes (CAM++) não foi baixado, então o agrupamento de falantes não está disponível. Use o botão à direita para baixá-lo ou baixe o mecanismo novamente em Voz › Transcrição local.",
  "settings.meeting.speakerModelDownload": "Baixar modelo de falantes",
  "settings.meeting.speakerModelDownloading": "Baixando…",
  "settings.meeting.speakerModelFailed": "Falha no download: {error}",
  "settings.meeting.speakerDisplay.name": "Nome",
  "settings.meeting.speakerDisplay.nameNumber": "Nome (Falante N)",
  "settings.meeting.speakerDisplay.number": "Somente número",
  "settings.meeting.echoDedupe": "Deduplicação de eco",
  "settings.meeting.echoDedupeHint": "No alto-falante o microfone capta novamente o áudio remoto; descarta as legendas locais duplicadas",
  "settings.meeting.autoEnd": "Terminar ao encerrar",
  "settings.meeting.autoEndHint": "Termina a gravação automaticamente 30 segundos após o app de reunião encerrar (pode ser cancelado)",
  "settings.meeting.incrementalSummary": "Resumo incremental ao vivo",
  "settings.meeting.incrementalSummaryHint": "Durante a gravação, atualiza o resumo a cada minuto com a nova transcrição (chama o modelo várias vezes)",
  "settings.meeting.platformNote": "No Windows, apps de reunião são detectados com precisão pelo uso do microfone; no macOS/Linux a primeira versão avisa com base em processos de apps de reunião conhecidos.",  "settings.voice.undoSeconds": "Janela para desfazer",
  "settings.voice.undoSecondsHint":
    "Quanto tempo você tem para mudar de ideia antes de um envio automático, de 1 a 30 segundos. Vale apenas para “Enviar automaticamente com janela para desfazer”.",
  "settings.voice.voice": "Voz",
  "settings.voice.voiceHint":
    "Um nome de voz do seu provedor (por exemplo, alloy). Os nomes variam entre provedores, então é texto livre; deixe vazio para a voz padrão do provedor.",
  "settings.voice.voicePlaceholder": "Vazio = voz padrão do provedor",
  "settings.webPush": "Notificações do navegador",
  "settings.webPushDenied":
    "O navegador negou a permissão de notificações. Permita notificações nas configurações do site e tente novamente.",
  "settings.webPushDescription":
    "Quando ativado, o progresso da sessão aparece nas notificações do sistema mesmo com a página em segundo plano. Clicar em uma notificação volta para aquela sessão.",
  "settings.webPushFailed":
    "Não foi possível ativar as notificações. Tente novamente.",
  "settings.webPushServerUnavailable":
    "Não foi possível acessar o servidor para obter a chave de notificações. Confirme que você entrou neste servidor e tente novamente.",
  "settings.webPushUnsupported":
    "Este navegador ou ambiente não oferece suporte a notificações push.",
  "settings.workspaceFileSearch.description":
    "Edite as regras do .quinignore (sintaxe do gitignore) que definem o escopo da pesquisa de arquivos do espaço de trabalho. Entra em vigor na próxima pesquisa após salvar.",
  "settings.workspaceFileSearch.editorLabel":
    "Editor de regras de exclusão da pesquisa do espaço de trabalho",
  "settings.workspaceFileSearch.loadFailed":
    "Falha ao carregar as regras de exclusão; verifique os logs",
  "settings.workspaceFileSearch.noWorkspace":
    "Nenhum espaço de trabalho está aberto, portanto não é possível configurar as regras de exclusão da pesquisa.",
  "settings.workspaceFileSearch.restoreDefaults": "Restaurar regras padrão",
  "settings.workspaceFileSearch.resync": "Sincronizar com o .gitignore",
  "settings.workspaceFileSearch.reveal": "Mostrar local do arquivo",
  "settings.workspaceFileSearch.revealHint":
    "Salve primeiro; o .quinignore fica na raiz do espaço de trabalho",
  "settings.workspaceFileSearch.save": "Salvar",
  "settings.workspaceFileSearch.saveFailed":
    "Falha ao salvar; verifique os logs",
  "settings.workspaceFileSearch.saved":
    "Salvo; entra em vigor na próxima pesquisa",
  "settings.workspaceFileSearch.templateHint":
    "O .quinignore ainda não existe: o conteúdo abaixo é a pré-visualização inicial (cópia do .gitignore + exclusões padrão); ele só é gravado no espaço de trabalho após salvar.",
  "settings.workspaceFileSearch.title":
    "Escopo de pesquisa do espaço de trabalho",
  "settings.workspaceFileSearch.transformFailed":
    "Falha ao aplicar a operação na seção; verifique os logs",
  "settings.workspaceFileSearch.unsaved": "Alterações não salvas",
  "settings.wrapLongLines": "Quebrar linhas longas",
  "settings.wrapLongLinesDescription":
    "Quebrar automaticamente linhas de código longas.",
  "settingsSync.action.finish": "Começar a usar o Quin",
  "settingsSync.action.importSelected": "Importar selecionados",
  "settingsSync.action.importing": "Importando...",
  "settingsSync.action.rescan": "Procurar novamente",
  "settingsSync.action.rescanning": "Procurando...",
  "settingsSync.action.skip": "Agora não",
  "settingsSync.agent.agents": ".agents compartilhado",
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
  "settingsSync.agent.quin": "Agente do Quin Work",
  "settingsSync.agent.qwenCode": "Qwen Code",
  "settingsSync.agent.roo": "Roo Code",
  "settingsSync.agent.trae": "Trae",
  "settingsSync.agent.traeCn": "Trae CN",
  "settingsSync.agent.windsurf": "Windsurf",
  "settingsSync.category.default.description": "Configurações importáveis.",
  "settingsSync.category.providers": "Provedores",
  "settingsSync.category.providers.description": "Modelos e credenciais",
  "settingsSync.category.skills": "Skills",
  "settingsSync.category.skills.description":
    "Copiar fluxos de trabalho SKILL.md locais de agentes externos",
  "settingsSync.complete.finished": "O fluxo de importação foi concluído.",
  "settingsSync.complete.summary":
    "{successCount} itens importados, {skippedCount} ignorados, {failedCount} com falha.",
  "settingsSync.complete.title": "Importação de configurações concluída",
  "settingsSync.dialog.description":
    "Somente os itens ausentes serão importados. As configurações existentes serão ignoradas automaticamente.",
  "settingsSync.dialog.title": "Importar configurações",
  "settingsSync.discovery.agentCount": "Agentes encontrados: {count}",
  "settingsSync.discovery.categoryCount": "Categorias encontradas: {count}",
  "settingsSync.discovery.continue": "Continuar",
  "settingsSync.discovery.description":
    "As configurações de agentes importáveis não são mais verificadas automaticamente.",
  "settingsSync.discovery.error": "Falha na verificação: {error}",
  "settingsSync.discovery.helper":
    "Somente os itens ausentes serão importados, e suas configurações atuais do Quin não serão substituídas.",
  "settingsSync.discovery.title": "Configurações importáveis encontradas",
  "settingsSync.importing.currentTask": "Atual: {agent} / {category}",
  "settingsSync.importing.finalizing":
    "Finalizando resultados da importação...",
  "settingsSync.importing.progressLabel": "Progresso geral",
  "settingsSync.importing.summary.failed": "Com falha: {count}",
  "settingsSync.importing.summary.skipped": "Ignorados: {count}",
  "settingsSync.importing.summary.success": "Concluídos: {count}",
  "settingsSync.importing.title": "Importando configurações",
  "settingsSync.selection.clearAll": "Limpar tudo",
  "settingsSync.selection.reloading":
    "Atualizando configurações importáveis...",
  "settingsSync.selection.selectAll": "Selecionar tudo",
  "settingsSync.selection.selectedCategoryCount": "{count} selecionadas",
  "settingsSync.status.failed": "Falhou",
  "settingsSync.status.pending": "Pendente",
  "settingsSync.status.running": "Importando",
  "settingsSync.status.skipped": "Ignorado",
  "settingsSync.status.success": "Concluído",
  "settingsSync.unit.categoryCount": "{count} categorias",
  "settingsSync.unit.itemCount": "{count} itens",
  "sidePane.addTab": "Adicionar aba",
  "sidePane.attachmentPreview": "Anexo",
  "sidePane.closeAllTabs": "Fechar todas as abas",
  "sidePane.closeCurrentTab": "Fechar aba",
  "sidePane.closeOtherTabs": "Fechar outras abas",
  "sidePane.closePanel": "Fechar painel direito",
  "sidePane.closeTab": "Fechar {title}",
  "sidePane.closedRelativeTime": "Fechada {time}",
  "sidePane.collapse": "Recolher painel lateral",
  "sidePane.enterFullscreen": "Expandir painel",
  "sidePane.exitFullscreen": "Restaurar painel",
  "sidePane.expand": "Expandir painel lateral",
  "sidePane.fileTree": "Arquivos",
  "sidePane.fullView.collapseMessages": "Recolher mensagens",
  "sidePane.fullView.enter": "Entrar na visualização completa",
  "sidePane.fullView.exit": "Sair da visualização completa",
  "sidePane.fullView.expandMessages": "Expandir mensagens",
  "sidePane.fullView.handle": "Arraste para mover · Clique para ver opções",
  "sidePane.fullView.minimize": "Minimizar editor",
  "sidePane.fullView.openAnswer": "Mostrar mensagens",
  "sidePane.fullView.openConversation": "Abrir na visualização completa",
  "sidePane.fullView.restore": "Restaurar editor",
  "sidePane.fullView.statusIdle": "Ocioso",
  "sidePane.fullView.statusRunning": "Em execução",
  "sidePane.launcher.browser": "Navegue em sites e visualize apps.",
  "sidePane.launcher.canvas": "Veja os artefatos da conversa no canvas.",
  "sidePane.launcher.developer-tools": "Inspecione e depure o app.",
  "sidePane.launcher.review": "Revise alterações de código e diffs.",
  "sidePane.launcher.selection-side-conversation":
    "Continue uma conversa no painel lateral.",
  "sidePane.launcher.terminal": "Execute comandos e veja a saída.",
  "sidePane.maximize": "Expandir painel",
  "sidePane.noTabsFound": "Nenhuma aba encontrada.",
  "sidePane.openFile": "Abrir arquivo",
  "sidePane.openFile.category": "Arquivos",
  "sidePane.openFile.emptyQuery": "Digite para pesquisar arquivos",
  "sidePane.openFileDescription":
    "Abra um arquivo do espaço de trabalho atual no painel lateral.",
  "sidePane.openFileEmpty": "Nenhum arquivo encontrado.",
  "sidePane.openFileLoading": "Carregando arquivos...",
  "sidePane.openFilePlaceholder":
    "Pesquisar arquivos no espaço de trabalho atual...",
  "sidePane.openPanel": "Abrir painel direito",
  "sidePane.launcher.empty": "Ainda não há plugins disponíveis",
  "sidePane.launcher.viewAllPlugins": "Ver todos os plugins",
  "sidePane.newTab": "Nova aba",
  "sidePane.openTab": "Nova aba",
  "sidePane.openTabDescription":
    "Escolha uma aba para abrir no painel lateral.",
  "sidePane.openTabs": "Abas abertas",
  "sidePane.openedRelativeTime": "Aberta {time}",
  "sidePane.pluginUi": "Plugin",
  "sidePane.recentlyClosedTabs": "Abas fechadas recentemente",
  "sidePane.restoreSize": "Restaurar largura do painel",
  "sidePane.review": "Revisão",
  "sidePane.searchTabs": "Pesquisar abas...",
  "sidePane.selectionChat": "Conversa paralela",
  "sidePane.subagent": "Subagente",
  "sidePane.subagentDirectory": "Subagentes",
  "sidePane.tabOverview": "Pesquisar abas",
  "sidePane.time.daysAgo": "há {count} d",
  "sidePane.time.hoursAgo": "há {count} h",
  "sidePane.time.justNow": "agora mesmo",
  "sidePane.time.minutesAgo": "há {count} min",
  "sidePane.workflowActor": "Subagente de workflow",
  "sidePane.workflowArtifact": "Artefato",
  "sidePane.workflowDirectory": "Execuções de workflow",
  "sidePane.workflowRun": "Execução de workflow",
  "sidePane.workflowScript": "Etapas do script",
  "sidebar.exportLogs": "Exportar logs",
  "sidebar.exportLogs.error": "Falha ao exportar logs: {error}",
  "sidebar.exportLogs.pending": "Exportando logs...",
  "sidebar.menu.community": "Comunidade",
  "sidebar.newTask": "Nova tarefa",
  "sidebar.profile.accountId": "ID: {id}",
  "sidebar.profile.copyUserId": "Clique para copiar o ID do usuário",
  "sidebar.profile.notLoggedIn": "Conectar",
  "sidebar.profile.userIdCopied": "ID do usuário copiado",
  "sidebar.profile.userIdCopyFailed": "Falha ao copiar. Tente novamente",
  "sidebar.settings.interfaceZoom": "Zoom da interface",
  "sidebar.settings.locale.en-US": "English",
  "sidebar.settings.locale.zh-CN": "中文简体",
  "sidebar.settings.systemDefault": "Padrão do sistema",
  "sidebar.settings.theme.dark": "Tema escuro",
  "sidebar.settings.theme.light": "Tema claro",
  "sidebar.settings.theme.zai-dark": "Tema escuro",
  "sidebar.settings.theme.zai-light": "Tema claro",
  "sidebar.usage.plan.audienceIndividual": "Individual",
  "sidebar.usage.plan.audienceTeam": "Equipe",
  "sidebar.usage.plan.codingPlanTitle": "Coding Plan",
  "sidebar.usage.plan.currentPlan": "Nível do plano",
  "sidebar.usage.plan.expires": "Redefinição",
  "sidebar.usage.plan.fiveHour": "5 horas",
  "sidebar.usage.plan.hidden": "O provedor marcou este saldo como oculto",
  "sidebar.usage.plan.loading": "Sincronizando...",
  "sidebar.usage.plan.loginRequired": "Entre para ver o uso do plano.",
  "sidebar.usage.plan.mcp": "Quin MCP",
  "sidebar.usage.plan.modelUsage": "Uso de modelos",
  "sidebar.usage.plan.noLimits": "Detalhes da cota indisponíveis.",
  "sidebar.usage.plan.noPlan": "Nenhum Coding Plan ativo",
  "sidebar.usage.plan.noPlanShort": "Sem plano",
  "sidebar.usage.plan.notConfigured":
    "Nenhuma conta do Coding Plan conectada encontrada.",
  "sidebar.usage.plan.open": "Mais",
  "sidebar.usage.plan.openStats": "Estatísticas de uso",
  "sidebar.usage.plan.otherLimit": "Cota",
  "sidebar.usage.plan.percentUsed": "{percent}% usado",
  "sidebar.usage.plan.planTypeValue": "Plano: {plan}",
  "sidebar.usage.plan.quinMcp": "MCP do Quin Work",
  "sidebar.usage.plan.quinMcpDescription":
    "Cota agregada diária dos MCPs de plugins integrados do Quin Work",
  "sidebar.usage.plan.realtime": "Sincronizado com a API de cotas",
  "sidebar.usage.plan.refresh": "Atualizar cota",
  "sidebar.usage.plan.refreshing": "Atualizando cota",
  "sidebar.usage.plan.remaining": "Cota de ferramentas restante",
  "sidebar.usage.plan.remainingShort": "{value} restante",
  "sidebar.usage.plan.remainingValue": "Restante",
  "sidebar.usage.plan.resetAt": "Redefinição: {time}",
  "sidebar.usage.plan.timeLimit": "Cota de tempo",
  "sidebar.usage.plan.title": "Uso restante",
  "sidebar.usage.plan.tokensLimit": "Cota de tokens",
  "sidebar.usage.plan.toolCalls": "Chamadas de ferramentas",
  "sidebar.usage.plan.total": "Total",
  "sidebar.usage.plan.unavailable":
    "Ainda não há dados de benefícios disponíveis.",
  "sidebar.usage.plan.updateFailed": "Possível problema de rede",
  "sidebar.usage.plan.updated": "Cota atualizada",
  "sidebar.usage.plan.weekly": "Semanal",
  "skin.blurPanel": "Vidro fosco",
  "skin.browse": "Procurar…",
  "skin.clear": "Limpar",
  "skin.description":
    "Quando ativado, um papel de parede fica atrás da interface com opacidade por zona, vidro fosco e efeitos dinâmicos.",
  "skin.effect": "Efeitos dinâmicos",
  "skin.effect.aurora": "Aurora",
  "skin.effect.none": "Nenhum",
  "skin.effect.snow": "Neve",
  "skin.effect.stars": "Campo de estrelas",
  "skin.enabled": "Ativar skin",
  "skin.export": "Exportar configuração",
  "skin.glow.brightness": "Brilho",
  "skin.glow.collapse": "Recolher",
  "skin.glow.comet": "Modo cometa",
  "skin.glow.configure": "Configurar…",
  "skin.glow.direction": "Direção",
  "skin.glow.direction.alt": "Vai e vem",
  "skin.glow.direction.ccw": "Sentido anti-horário",
  "skin.glow.direction.cw": "Sentido horário",
  "skin.glow.easing": "Suavização",
  "skin.glow.glowBlur": "Expansão do brilho",
  "skin.glow.glowOpacity": "Intensidade do brilho",
  "skin.glow.hotspot": "Ponto ativo",
  "skin.glow.hueCycle": "Ciclo de matiz",
  "skin.glow.idleBack": "Atraso para voltar ao repouso",
  "skin.glow.mode.aurora": "Aurora (tecnológica)",
  "skin.glow.mode.custom": "Personalizado",
  "skin.glow.mode.lounge": "Lounge (suave)",
  "skin.glow.mode.reactive": "Reativo (conforme o estado)",
  "skin.glow.night": "Escurecimento noturno",
  "skin.glow.period": "Período",
  "skin.glow.presetName": "Nome da predefinição",
  "skin.glow.presetSave": "Salvar",
  "skin.glow.presets": "Minhas predefinições",
  "skin.glow.state.blur": "Escurecer ao desfocar",
  "skin.glow.state.done": "Clarão ao concluir",
  "skin.glow.state.error": "Pulso de erro",
  "skin.glow.state.focus": "Reforço de foco",
  "skin.glow.state.send": "Varredura ao enviar",
  "skin.glow.state.typing": "Aceleração ao digitar",
  "skin.glow.state.working": "Fluxo e respiração ao trabalhar",
  "skin.glow.states": "Resposta ao estado",
  "skin.glow.stops": "Paradas de cor",
  "skin.glow.title": "Borda ambiente do campo de entrada",
  "skin.glow.trackWidth": "Largura do traço",
  "skin.import": "Importar configuração",
  "skin.status.error": "Ponto de erro",
  "skin.status.failOpacity": "Intensidade do brilho",
  "skin.status.failPulse": "Brilho pulsante do ponto de erro",
  "skin.status.failSize": "Raio do brilho",
  "skin.status.idle": "Ponto em repouso",
  "skin.status.success": "Marca de sucesso",
  "skin.status.title": "Cores do indicador de status",
  "skin.status.unread": "Ponto de não lido",
  "skin.tint": "Tonalidade",
  "skin.tint.hint":
    "Formato r,g,b (22,22,22 funciona melhor com papéis escuros)",
  "skin.title": "Configurações da skin",
  "skin.videoPaused": "Pausar",
  "skin.videoSpeed": "Velocidade de reprodução",
  "skin.wallpaper": "Papel de parede",
  "skin.wallpaper.none": "Nenhum papel de parede definido",
  "skin.wallpaperBlur": "Desfoque do papel de parede",
  "skin.zone.background": "Fundo do conteúdo",
  "skin.zone.backgroundAlt": "Fundo secundário",
  "skin.zone.backgroundWinAlt": "Área principal",
  "skin.zone.border": "Borda",
  "skin.zone.card": "Cartão",
  "skin.zone.header": "Cabeçalho",
  "skin.zone.input": "Entrada",
  "skin.zone.menu": "Menu",
  "skin.zone.panel": "Painel",
  "skin.zone.sidebar": "Barra lateral",
  "skin.zone.surface": "Superfície",
  "skin.zone.surfaceHover": "Superfície com o cursor em cima",
  "skin.zone.terminal": "Terminal",
  "skin.zone.tooltip": "Dica",
  "skin.zones": "Opacidade por zona",
  "sourceServer.controllerUpdateAvailableToast":
    "O Quin tem uma atualização para {source}\nDesktop {current} → {available}; atualize o Quin para corresponder a esta origem.",
  "sourceServer.updateAvailableToast":
    "{source} tem uma atualização\nDispositivo {current} → {available}.",
  "sourceServer.updateCompletedToast": "{source} foi atualizado e reconectado.",
  "sourceServer.updateFailedToast":
    "Não foi possível atualizar {source}. Verifique o log em Dispositivos remotos e tente novamente.",
  "sourceServer.updateRequiredToast":
    "{source} precisa ser atualizado antes de conectar\nAtual {current}; necessária {available}.",
  "sourceServer.updateStartedToast": "Atualizando {source}…",
  "ssh.advancedOptions": "Opções avançadas",
  "ssh.assetInstallMode": "Método de download de recursos",
  "ssh.assetInstallMode.local-download-upload":
    "Baixar localmente e depois enviar",
  "ssh.assetInstallMode.remote-download": "Baixar no servidor remoto",
  "ssh.assetInstallModeDescription":
    "O download no servidor remoto reduz a espera do upload, mas o servidor precisa acessar a CDN do Quin e ter ferramentas de download, extração e verificação de checksum.",
  "ssh.auth.password": "Senha",
  "ssh.auth.privateKey": "Chave privada",
  "ssh.authMethod": "Método de autenticação",
  "ssh.cancel": "Cancelar",
  "ssh.configAlias": "Alias do SSH config (opcional)",
  "ssh.configAliasDescription":
    "Host, porta, nome de usuário e chave privada preenchidos a partir de ~/.ssh/config; editar qualquer campo desvincula o alias.",
  "ssh.configAliasEmpty":
    "Nenhum alias do SSH config disponível nesta máquina.",
  "ssh.configAliasLinked": "Vinculado ao Host {alias}",
  "ssh.configAliasLinkedHint": "Editar qualquer campo desfaz o vínculo",
  "ssh.configAliasLoadFailed":
    "Falha ao carregar os aliases do SSH config. Você ainda pode inserir os dados de conexão manualmente.",
  "ssh.configAliasPlaceholder": "Nenhum alias selecionado",
  "ssh.configAliasSearchPlaceholder": "Pesquisar alias do SSH config",
  "ssh.configAliasUnlink": "Desvincular",
  "ssh.connect": "Conectar",
  "ssh.connecting": "Conectando...",
  "ssh.hidePassword": "Ocultar senha",
  "ssh.host": "Host",
  "ssh.hostPlaceholder": "Digite o endereço ou IP do host, ex.: 192.168.1.100",
  "ssh.importEmpty": "Nenhum host encontrado no SSH config",
  "ssh.importFromConfig": "Importar do SSH config",
  "ssh.password": "Senha",
  "ssh.passwordPlaceholder": "Digite sua senha SSH",
  "ssh.pasteRecognized": "{target} reconhecido",
  "ssh.port": "Porta",
  "ssh.privateKey": "Chave privada",
  "ssh.privateKeyPassphrase": "Frase secreta da chave privada (opcional)",
  "ssh.privateKeyPassphrasePlaceholder":
    "Digite a frase secreta da sua chave privada",
  "ssh.privateKeyPlaceholder":
    "Selecione ou digite o caminho do arquivo de chave privada",
  "ssh.privateKeySelect": "Escolher arquivo de chave privada",
  "ssh.showPassword": "Mostrar senha",
  "ssh.success": "Conectado. Aberto em uma nova janela.",
  "ssh.title": "Conexão remota SSH",
  "ssh.trigger": "Conexão SSH",
  "ssh.username": "Nome de usuário",
  "ssh.usernamePlaceholder": "Digite o nome de usuário, ex.: root",
  "ssh.validation.passwordRequired": "A senha é obrigatória",
  "ssh.validation.privateKeyRequired":
    "O caminho da chave privada é obrigatório",
  "ssh.validation.required": "Host e nome de usuário são obrigatórios",
  "startPlan.recommendation.decline": "Agora não",
  "startPlan.recommendation.description":
    "Seu Plano Start ainda tem cota para {model}. Deseja usá-la?",
  "startPlan.recommendation.dismiss": "Não mostrar novamente",
  "startPlan.recommendation.preferenceSaveFailed":
    "Não foi possível salvar “Não mostrar novamente”. Continuando com sua escolha para esta operação.",
  "startPlan.recommendation.subagentDescription":
    "Seu Plano Start tem cota disponível para {model}. Mudar o modelo deste subagente para o Plano Start?",
  "startPlan.recommendation.switch": "Mudar de plano",
  "startPlan.recommendation.title": "Cota do Plano Start disponível",
  "startup.database.checking": "Verificando histórico",
  "startup.database.committing": "Salvando a atualização",
  "startup.database.elapsed": "Tempo decorrido: {minutes} min {seconds} s",
  "startup.database.failed": "Não foi possível preparar o histórico",
  "startup.database.failedHelp":
    "O banco de dados original foi preservado. Verifique os logs de diagnóstico, resolva o problema e tente novamente.",
  "startup.database.help":
    "O espaço de trabalho será aberto quando estiver pronto. Mantenha o app em execução.",
  "startup.database.longRunning":
    "Históricos grandes podem levar mais tempo. O app ainda está aguardando o banco de dados terminar.",
  "startup.database.migrating": "Atualizando histórico",
  "startup.database.ready": "Histórico pronto",
  "startup.database.waiting_for_lock":
    "Aguardando outra janela preparar os dados",
  "startup.global.copied": "Copiado",
  "startup.global.copy": "Copiar diagnóstico",
  "startup.global.copyFailed": "Falha ao copiar. Anote o ID de diagnóstico.",
  "startup.global.diagnostic": "ID de diagnóstico",
  "startup.global.error.checksum_mismatch":
    "Os registros de migração não correspondem a esta versão do app. Preserve seus dados e o diagnóstico e entre em contato com o suporte.",
  "startup.global.error.corrupt":
    "O banco de dados parece estar danificado. Preserve seus dados e o diagnóstico e entre em contato com o suporte. Não exclua o banco de dados.",
  "startup.global.error.io_error":
    "Falha de E/S no banco de dados. Verifique o disco ou a conexão de armazenamento e tente novamente.",
  "startup.global.error.lock_timeout":
    "O tempo de espera pelo bloqueio de gravação do banco de dados esgotou. Outro processo do Quin ou da CLI pode estar atualizando os dados. Tente novamente quando ele terminar.",
  "startup.global.error.open_failed":
    "Não foi possível abrir o banco de dados. Verifique se o diretório de dados existe e está acessível e tente novamente.",
  "startup.global.error.out_of_memory":
    "Falha na alocação de memória durante a preparação dos dados. Feche outros apps para liberar memória e tente novamente.",
  "startup.global.error.permission_denied":
    "O banco de dados não permite gravação. Verifique as permissões dos diretórios de dados e temporários e tente novamente.",
  "startup.global.error.sql_failed":
    "A preparação não foi concluída. Copie o diagnóstico e verifique os logs. Resolva o problema e tente novamente manualmente. O app não tentará novamente de forma automática.",
  "startup.global.error.startup_status_timeout":
    "Nenhum status de inicialização foi recebido. Feche e reabra o Quin. Se falhar novamente, envie o diagnóstico ao suporte.",
  "startup.global.error.storage_full":
    "O armazenamento está cheio ou um limite de capacidade foi atingido. Verifique as unidades que contêm seus dados e os diretórios temporários do sistema. Libere espaço ou ajuste a cota e tente novamente.",
  "startup.global.error.transport_closed":
    "O processo de preparação foi encerrado ou desconectado. Feche e reabra o Quin para verificar os registros de migração novamente.",
  "startup.global.error.unsupported_runtime":
    "O Agent configurado não oferece suporte à preparação do armazenamento. Restaure o Agent incluído e reabra o Quin.",
  "startup.global.exit": "Sair",
  "startup.global.failed": "Falha na preparação da inicialização",
  "startup.global.finishing": "Concluindo a inicialização",
  "startup.global.help":
    "O Quin será aberto quando a preparação terminar. Históricos grandes podem levar mais tempo. Mantenha o app em execução.",
  "startup.global.initializing": "Inicializando dados locais",
  "startup.global.preparing_host_storage": "Preparando índice de tarefas",
  "startup.global.preparing_session_storage":
    "Preparando histórico de conversas",
  "startup.global.ready": "Os dados locais estão prontos",
  "startup.global.saving": "Salvando atualizações",
  "startup.global.servicesFailed":
    "Os dados locais estão prontos, mas os serviços do app não foram iniciados. Copie o diagnóstico, saia e abra o Quin novamente.",
  "startup.global.silent": "Iniciando o Quin",
  "startup.global.starting": "Preparando dados locais",
  "startup.global.starting_services": "Iniciando o Quin",
  "startup.global.upgrading": "Atualizando dados locais",
  "startup.global.waiting": "Aguardando a preparação do banco de dados",
  "subagentDirectory.ended": "Encerrados",
  "subagentDirectory.loadFailed": "Não foi possível carregar os subagentes.",
  "subagentDirectory.running": "Em execução",
  "subagentDirectory.runningEmpty": "Nenhum subagente em execução",
  "subagentDirectory.showMore": "Mostrar mais 20",
  "subagentDirectory.status.blocked": "Bloqueado",
  "subagentDirectory.status.cancelled": "Cancelado",
  "subagentDirectory.status.failed": "Falhou",
  "subagentDirectory.status.lost": "Perdido",
  "subagentDirectory.status.running": "Em execução",
  "subagentDirectory.status.success": "Concluído",
  "subagentDirectory.status.waiting": "Aguardando",
  "subagentDirectory.title": "Subagentes",
  "taskGroup.add": "Novo grupo",
  "taskGroup.changeColor": "Alterar cor",
  "taskGroup.collapse": "Recolher grupo",
  "taskGroup.collapseAll": "Recolher todos os grupos",
  "taskGroup.color": "Cor do grupo",
  "taskGroup.color.blue": "Azul",
  "taskGroup.color.gray": "Cinza",
  "taskGroup.color.green": "Verde",
  "taskGroup.color.orange": "Laranja",
  "taskGroup.color.purple": "Roxo",
  "taskGroup.color.red": "Vermelho",
  "taskGroup.color.yellow": "Amarelo",
  "taskGroup.colorFailed": "Não foi possível atualizar a cor do grupo",
  "taskGroup.createFailed": "Não foi possível criar o grupo",
  "taskGroup.cron": "Tarefas agendadas",
  "taskGroup.cronGroupName": "Tarefas agendadas",
  "taskGroup.defaultTitle": "Novo grupo",
  "taskGroup.empty": "Arraste tarefas para este grupo",
  "taskGroup.emptyDropZoneAction": "Nova tarefa, ou arraste para cá.",
  "taskGroup.expand": "Expandir grupo",
  "taskGroup.expandAll": "Expandir todos os grupos",
  "taskGroup.failed": "A ação no grupo falhou. Tente novamente.",
  "taskGroup.menu": "Ações do grupo",
  "taskGroup.move": "Mover para grupo",
  "taskGroup.moveToGroup": "Mover para grupo",
  "taskGroup.moveToTop": "Mover para o topo",
  "taskGroup.newGroup": "Novo grupo",
  "taskGroup.newTask": "Nova tarefa no grupo",
  "taskGroup.noGroups": "Nenhum grupo",
  "taskGroup.offPeak": "Tarefas fora do horário de pico",
  "taskGroup.remove": "Remover do grupo",
  "taskGroup.removeFromGroup": "Remover do grupo",
  "taskGroup.rename": "Renomear grupo",
  "taskGroup.renameAction": "Renomear",
  "taskGroup.renameFailed": "Não foi possível renomear o grupo",
  "taskGroup.reorder": "Arraste para reordenar",
  "taskGroup.retryPlacement": "Tentar adicionar ao grupo novamente",
  "taskGroup.ungroup": "Desagrupar",
  "taskGroup.ungroupFailed": "Não foi possível desagrupar as tarefas",
  "taskGroup.updateFailed": "Não foi possível atualizar a ordem dos grupos",
  "taskGroup.view": "Por grupo",
  "taskList.archive": "Arquivar tarefa",
  "taskList.archiveFailed": "Não foi possível arquivar a tarefa",
  "taskList.archiveLocal": "Arquivar tarefa local",
  "taskList.archiveRemote": "Arquivar tarefa remota",
  "taskList.archivedActions": "Ações de tarefas arquivadas",
  "taskList.archivedTaskCount": "{count} tarefas arquivadas",
  "taskList.attentionCount": "{label} · {count}",
  "taskList.changeStats": "+{added} -{removed}",
  "taskList.codexConnectivityUnavailable":
    "O aquecimento não conseguiu acessar {host}. Iniciar uma conversa pode falhar até que a rede esteja disponível.",
  "taskList.cronTaskLabel": "Tarefa agendada",
  "taskList.daysAgo": "{days} d",
  "taskList.delete": "Excluir tarefa",
  "taskList.deleteAllArchived": "Excluir todas as tarefas arquivadas",
  "taskList.deleteAllArchivedBusy": "Processando…",
  "taskList.deleteAllArchivedError":
    "A operação ou a atualização da lista falhou. Atualize para verificar as tarefas restantes.",
  "taskList.deleteAllArchivedMenu": "Excluir todas as tarefas arquivadas…",
  "taskList.deleteAllArchivedResult":
    "{deleted} excluídas, {skipped} ignoradas, {failed} com falha.",
  "taskList.deleteAllArchivedTitle": "Excluir {count} tarefas arquivadas?",
  "taskList.deleteAllArchivedUnavailable":
    "Estes projetos não podem ser processados no momento: {projects}. Tente novamente após reconectar.",
  "taskList.deleteFailed": "Não foi possível excluir a tarefa",
  "taskList.deletePermanently": "Excluir permanentemente",
  "taskList.feedback": "Relatar problema",
  "taskList.feedbackOpened":
    "Feedback aberto com o contexto da tarefa atual anexado",
  "taskList.forkedUntitled": "Nova tarefa",
  "taskList.hoursAgo": "{hours} h",
  "taskList.justNow": "agora",
  "taskList.loading": "Carregando tarefas...",
  "taskList.markAsUnread": "Marcar como não lida",
  "taskList.markAsUnreadFailed":
    "Não foi possível marcar a tarefa como não lida",
  "taskList.minutesAgo": "{minutes} min",
  "taskList.mobileActive": "O celular está usando esta tarefa",
  "taskList.newTask": "Nova tarefa",
  "taskList.newTask.claude": "Claude CLI",
  "taskList.newTask.codex": "Codex CLI",
  "taskList.newTask.gemini": "Gemini CLI",
  "taskList.newTask.opencode": "OpenCode CLI",
  "taskList.newThread": "Nova tarefa",
  "taskList.noArchivedTasks": "Nenhuma tarefa arquivada",
  "taskList.noTasks": "Nenhuma tarefa ainda",
  "taskList.noUnreadTasks": "Nenhuma tarefa não lida",
  "taskList.offPeakTaskLabel": "Tarefa em horário ocioso",
  "taskList.openInSplitPane": "Abrir em visualização dividida",
  "taskList.openSettings": "Configurações",
  "taskList.permissionTag": "Aguardando aprovação",
  "taskList.pin": "Fixar tarefa",
  "taskList.pinFailed": "Não foi possível atualizar o estado de fixação",
  "taskList.pinnedSection": "Fixadas",
  "taskList.recentSection": "Recentes",
  "taskList.rename": "Renomear tarefa",
  "taskList.renameFailed": "Não foi possível renomear a tarefa",
  "taskList.renamePlaceholder": "Nome da tarefa",
  "taskList.resume": "Retomar",
  "taskList.selectProvider": "Selecionar agente",
  "taskList.showLess": "Mostrar menos",
  "taskList.showMore": "Mostrar mais",
  "taskList.status.completed": "Concluído",
  "taskList.status.failed": "Falhou",
  "taskList.status.notReady": "Não pronto",
  "taskList.status.ready": "Pronto",
  "taskList.status.restoring": "Restaurando",
  "taskList.status.streaming": "Em execução",
  "taskList.stopCountdown": "Parar cronômetro",
  "taskList.switchBlockedByModelRestart":
    "Troca de provedor de modelo em andamento. A troca de tarefas está temporariamente desativada.",
  "taskList.syncingRemoteWorkspaces": "Carregando tarefas remotas...",
  "taskList.title": "Lista de tarefas",
  "taskList.unarchive": "Desarquivar tarefa",
  "taskList.unpin": "Desafixar tarefa",
  "taskList.untitled": "Nova tarefa",
  "taskList.userInputTag": "Aguardando aprovação",
  "taskList.viewModelTrajectory": "Ver trajetória do modelo",
  "taskList.workflowRun.ariaLabel":
    "Execução do fluxo de trabalho {name}: {status}",
  "taskList.workflowRun.holeWaiting": "{name} · aguardando",
  "taskList.workflowRun.liveCount": "{count} fluxos de trabalho em execução",
  "taskList.workflowRun.moreRuns": "+{count} mais",
  "taskList.workflowRun.moreStations": "+{count}",
  "taskNav.back": "Voltar",
  "taskNav.forward": "Avançar",
  "taskNav.noMoreBack": "Não há tarefas anteriores",
  "taskNav.noMoreForward": "Não há próximas tarefas",
  "taskSearch.button": "Pesquisar",
  "taskSearch.description": "Pesquise tarefas recentes por título ou conteúdo.",
  "taskSearch.expandMoreSnippets": "Mostrar mais {count} trechos",
  "taskSearch.loading": "Pesquisando...",
  "taskSearch.noRecent": "Nenhuma tarefa recente",
  "taskSearch.noResults": "Nenhuma tarefa encontrada",
  "taskSearch.placeholder": "Pesquisar tarefas",
  "taskSearch.recent": "Tarefas recentes",
  "taskSearch.title": "Pesquisar tarefas",
  "taskTimeline.daysAgo": "{days} dias atrás",
  "taskTimeline.lastMonth": "Mês passado",
  "taskTimeline.lastWeek": "Semana passada",
  "taskTimeline.older": "Mais antigas",
  "taskTimeline.thisMonth": "Este mês",
  "taskTimeline.thisWeek": "Esta semana",
  "taskTimeline.today": "Hoje",
  "taskTimeline.yesterday": "Ontem",
  "terminal.close": "Fechar painel do terminal",
  "terminal.closeTab": "Fechar {title}",
  "terminal.contextMenu.copy": "Copiar",
  "terminal.contextMenu.paste": "Colar",
  "terminal.exited": "[Processo encerrado]",
  "terminal.hide": "Alternar terminal",
  "terminal.new": "Novo terminal",
  "terminal.openPanel": "Abrir painel do terminal",
  "terminal.show": "Alternar terminal",
  "terminal.title": "Terminal",
  "terminal.toggle": "Alternar terminal",
  "titleBar.menu.edit": "Editar",
  "titleBar.menu.file": "Arquivo",
  "titleBar.menu.file.closeWindow": "Fechar janela",
  "titleBar.menu.file.newTask": "Nova tarefa",
  "titleBar.menu.file.openWorkspace": "Abrir espaço de trabalho",
  "titleBar.menu.help": "Ajuda",
  "titleBar.menu.help.about": "Sobre o Quin",
  "titleBar.menu.help.checkForUpdates": "Verificar atualizações",
  "titleBar.menu.help.clearAllData": "Limpar todos os dados",
  "titleBar.menu.help.exportLogs": "Exportar logs",
  "titleBar.menu.help.feedback": "Feedback",
  "titleBar.menu.help.resourceManager": "Gerenciador de recursos",
  "titleBar.menu.help.toggleDevTools": "Alternar ferramentas do desenvolvedor",
  "titleBar.menu.help.toggleQuinStdioTap": "Capturar o tráfego stdio do agente",
  "titleBar.menu.label": "Menu do app",
  "titleBar.menu.more": "Menu",
  "titleBar.menu.view": "Exibir",
  "titleBar.menu.view.actualSize": "Tamanho real",
  "titleBar.menu.view.toggleFullScreen": "Alternar tela cheia",
  "titleBar.menu.view.zoomIn": "Ampliar",
  "titleBar.menu.view.zoomOut": "Reduzir",
  "titleBar.window.minimize": "Minimizar janela",
  "titleBar.window.toggleMaximize": "Maximizar ou restaurar janela",
  "titleBar.windowMenu": "Menu da janela",
  "todo.panel.completed": "Lista de tarefas concluída",
  "todo.panel.currentTask": "Tarefa atual",
  "todo.panel.title": "Lista de tarefas",
  "todo.panel.toggle": "Alternar painel da lista de tarefas",
  "tokenDebug.column.cacheRead": "Leitura de cache",
  "tokenDebug.column.cacheWrite": "Gravação de cache",
  "tokenDebug.column.hitRate": "Taxa de acerto",
  "tokenDebug.column.input": "Entrada",
  "tokenDebug.column.output": "Saída",
  "tokenDebug.column.reasoning": "Raciocínio",
  "tokenDebug.column.round": "Rodada",
  "tokenDebug.column.total": "Total",
  "tokenDebug.column.tps": "TPS (tokens/s)",
  "tokenDebug.empty": "Ainda não há registros de tokens da sessão principal",
  "tokenDebug.open": "Abrir depuração de tokens",
  "tokenDebug.summary.average": "Acerto médio",
  "tokenDebug.summary.cacheRead": "Leitura de cache total",
  "tokenDebug.summary.input": "Entrada total",
  "tokenDebug.summary.requests": "Requisições principais",
  "tokenDebug.title": "Depuração de tokens",
  "tokenDebug.tpsDescription":
    "Tokens de saída ÷ segundos desde o primeiro token de saída até a conclusão da requisição",
  "treemapping.badge.live": "Ao vivo",
  "treemapping.badge.snapshot": "Snapshot",
  "treemapping.change.deleted": "Excluído",
  "treemapping.change.modified": "Modificado",
  "treemapping.change.viewed": "Apenas visualizado",
  "treemapping.change.written": "Gravado",
  "treemapping.detail.directoryFiles": "{count} arquivos",
  "treemapping.empty.description":
    "O Treemapping aparece depois que este turno lê, pesquisa, edita, cria ou exclui arquivos.",
  "treemapping.empty.running":
    "{count} chamada(s) de ferramenta em execução ainda sem caminho de arquivo.",
  "treemapping.empty.title": "Nenhuma atividade de arquivos ainda",
  "treemapping.scope.current": "Atividade de ferramentas do turno atual",
  "treemapping.scope.turn": "Atividade de ferramentas do turno {turn}",
  "treemapping.summary.diff": "Diff",
  "treemapping.summary.files": "Arquivos",
  "treemapping.summary.views": "Visualizações",
  "treemapping.title": "Treemapping",
  "update.toast.alreadyDownloading": "Baixando a nova versão ({progress}%)",
  "update.toast.available": "Nova versão v{version} disponível",
  "update.toast.availableAction": "Ver atualização",
  "update.toast.devSkipped":
    "Atualizações desativadas em builds de desenvolvimento",
  "update.toast.downloading": "Baixando a nova versão v{version}",
  "update.toast.error": "Falha ao verificar atualizações: {error}",
  "update.toast.ready": "v{version} baixada, reinicie para instalar",
  "update.toast.upToDate": "Você está na versão mais recente (v{version})",
  "updateAvailable.tooltip":
    "Nova versão v{version} disponível. Clique para ver.",
  "updateDialog.autoDownloadAndInstall":
    "Baixar e instalar atualizações automaticamente da próxima vez",
  "updateDialog.availableTitle": "Nova versão v{version}",
  "updateDialog.cancelDownload": "Cancelar download",
  "updateDialog.downloadAndUpdate": "Baixar atualização",
  "updateDialog.downloadProgress": "Progresso do download",
  "updateDialog.downloadingAction": "Baixando",
  "updateDialog.downloadingTitle": "Baixando v{version}",
  "updateDialog.installerSignatureInvalid":
    "A assinatura digital do instalador é inválida. A instalação foi bloqueada.",
  "updateDialog.installerVerificationUnavailable":
    "Não é possível verificar o instalador agora.",
  "updateDialog.keepCurrentVersion": "Manter versão atual",
  "updateDialog.later": "Mais tarde",
  "updateDialog.readyTitle": "v{version} está pronta",
  "updateDialog.releaseDate": "{date}",
  "updateDialog.releaseNotesCollapse": "Ocultar",
  "updateDialog.releaseNotesExpand": "Mostrar",
  "updateDialog.restartToUpdate": "Reiniciar para atualizar",
  "updateDialog.retryVerification": "Tentar verificar novamente",
  "updateDialog.skipVersion": "Pular esta versão",
  "updateDialog.verifyingInstaller": "Verificando o instalador…",
  "updateReady.confirm.cancel": "Mais tarde",
  "updateReady.confirm.description":
    "O app será fechado e reiniciado para atualizar. As tarefas em andamento serão interrompidas.",
  "updateReady.confirm.ok": "Reiniciar e atualizar agora",
  "updateReady.confirm.title": "Atualizar para a v{version}?",
  "updateReady.releaseNotesTitle": "Notas da versão v{version}",
  "updateReady.shortTitle": "Atualizar",
  "updateReady.title": "Atualizar v{version}",
  "updateReady.tooltip": "v{version} pronta, clique para reiniciar e atualizar",
  "usage.error.chatPlan.credential":
    "Não foi possível ler a cota do plano. Reconecte a conta do Coding Plan ou confirme se a conta tem um plano ativo.",
  "usage.error.chatPlan.generic":
    "Não foi possível ler a cota do plano. Tente novamente mais tarde ou verifique a configuração do provedor.",
  "usage.error.entitlement.credential":
    "Nenhum benefício do Coding Plan foi encontrado. Reconecte a conta do Coding Plan ou confirme se a conta tem um plano ativo.",
  "usage.error.entitlement.generic":
    "Não foi possível carregar os benefícios do Coding Plan. Tente novamente mais tarde ou verifique a configuração do provedor.",
  "usage.error.stats.credential":
    "Não foi possível carregar as estatísticas de uso. Reconecte a conta do Coding Plan ou confirme se a conta tem um plano ativo.",
  "usage.error.stats.generic":
    "Não foi possível carregar as estatísticas de uso. Tente novamente mais tarde ou verifique a rede e a configuração do provedor.",
  "usageStatusBar.context": "Contexto",
  "usageStatusBar.count.requests": "{count} req",
  "usageStatusBar.count.turns": "{count} turnos",
  "usageStatusBar.detail.balance": "Saldo",
  "usageStatusBar.detail.cacheHit": "Acertos de cache",
  "usageStatusBar.detail.cacheHitInline": " ({pct} em cache)",
  "usageStatusBar.detail.calls": "Chamadas",
  "usageStatusBar.detail.contextNote":
    "Considere compactar ao se aproximar do limite.",
  "usageStatusBar.detail.contextTitle": "Janela de contexto",
  "usageStatusBar.detail.count": "Quantidade",
  "usageStatusBar.detail.errors": "Erros",
  "usageStatusBar.detail.firstTokenLatency": "Primeiro token",
  "usageStatusBar.detail.input": "Entrada",
  "usageStatusBar.detail.max": "Limite",
  "usageStatusBar.detail.model": "Por modelo",
  "usageStatusBar.detail.output": "Saída",
  "usageStatusBar.detail.outputSpeed": "Velocidade de saída",
  "usageStatusBar.detail.perRequestDuration": "Por solicitação",
  "usageStatusBar.detail.rangeEmpty": "— — —",
  "usageStatusBar.detail.remaining": "Restante",
  "usageStatusBar.detail.requests": "Solicitações",
  "usageStatusBar.detail.running": "Em execução",
  "usageStatusBar.detail.runningStatus": "Status de execução",
  "usageStatusBar.detail.sessionNote":
    "Uso acumulado de todas as solicitações desta conversa.",
  "usageStatusBar.detail.sessionRange": "Intervalo de tempo: {range}",
  "usageStatusBar.detail.sessionScale": "Escala",
  "usageStatusBar.detail.sessionTitle":
    "Total da sessão · todas as solicitações",
  "usageStatusBar.detail.sessionTotal": "Total",
  "usageStatusBar.detail.speedAverage": "Média",
  "usageStatusBar.detail.speedCurrent": "Leitura atual",
  "usageStatusBar.detail.speedNote":
    "Turnos concluídos usam o tempo real de geração; turnos em streaming estimam pelos deltas de caracteres.",
  "usageStatusBar.detail.speedRecent": "Último trecho",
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
  "usageStatusBar.detail.speedScale.title": "Escala de velocidade: ",
  "usageStatusBar.detail.speedScope": "Escopo",
  "usageStatusBar.detail.speedScopeText":
    "Todas as solicitações concluídas desta sessão: Σ saída (incl. raciocínio) ÷ Σ tempo de geração; esperas de ferramentas e subagentes não entram",
  "usageStatusBar.detail.speedSource": "Origem da estimativa",
  "usageStatusBar.detail.speedSourceCompleted": "Concluído",
  "usageStatusBar.detail.speedSourceStream": "Estimativa em streaming",
  "usageStatusBar.detail.speedTier": "Nível",
  "usageStatusBar.detail.speedTitle": "Velocidade de geração · média da sessão",
  "usageStatusBar.detail.status": "Status",
  "usageStatusBar.detail.subagentNoneRunning": "Nenhum subagente em execução",
  "usageStatusBar.detail.subagentNote": "Com base nas linhas visíveis agora.",
  "usageStatusBar.detail.subagentPanelTitle": "Subagentes · sessão atual",
  "usageStatusBar.detail.subagentRunningCount": "{count} em execução",
  "usageStatusBar.detail.subagentSeparateNote":
    "Contabilizados à parte; não entram nos totais da sessão.",
  "usageStatusBar.detail.toCompactThreshold": "Até compactar",
  "usageStatusBar.detail.todayInput": "Entrada",
  "usageStatusBar.detail.todayOutput": "Saída",
  "usageStatusBar.detail.todayRequests": "Solicitações",
  "usageStatusBar.detail.todayTitle": "Hoje · todas as sessões",
  "usageStatusBar.detail.toolCallCount": "{calls} chamadas",
  "usageStatusBar.detail.toolErrorsSuffix": " · {errors} erros",
  "usageStatusBar.detail.toolTitle":
    "Chamadas de ferramentas · {calls} no total",
  "usageStatusBar.detail.toolsEmpty":
    "Nenhuma chamada de ferramenta registrada",
  "usageStatusBar.detail.toolsNote": "Com base nas linhas visíveis agora.",
  "usageStatusBar.detail.totalDuration": "Duração do turno",
  "usageStatusBar.detail.turnNote":
    "Velocidade = Σ saída efetiva ÷ Σ tempo efetivo de geração por trecho; esperas de ferramentas entre trechos não entram.",
  "usageStatusBar.detail.turnTitle": "Turno · {requests} solicitações",
  "usageStatusBar.detail.turns": "Turnos",
  "usageStatusBar.detail.unratedNote": "{tokens} tokens fora da medição",
  "usageStatusBar.detail.used": "Usado",
  "usageStatusBar.quota": "Cota",
  "usageStatusBar.quotaReason.auth_failed":
    "Credenciais inválidas ou expiradas",
  "usageStatusBar.quotaReason.network":
    "Erro de rede: não foi possível consultar a cota",
  "usageStatusBar.quotaReason.no_plan": "Nenhum plano assinado",
  "usageStatusBar.quotaReason.parse_error":
    "Não foi possível interpretar os dados de cota",
  "usageStatusBar.quotaReason.unsupported":
    "A consulta de cota não é suportada",
  "usageStatusBar.quotaScale.balanceDanger": "Saldo ≤{value} ",
  "usageStatusBar.quotaScale.balanceWarn": " ≤{value} ",
  "usageStatusBar.quotaScale.blue": "azul",
  "usageStatusBar.quotaScale.green": "verde",
  "usageStatusBar.quotaScale.otherwise": "  demais ",
  "usageStatusBar.quotaScale.planDanger": "≥{value} usado ",
  "usageStatusBar.quotaScale.planWarn": " ≥{value} ",
  "usageStatusBar.quotaScale.prefix": "Escala: ",
  "usageStatusBar.quotaScale.red": "vermelho",
  "usageStatusBar.quotaStale": "Os dados podem estar desatualizados",
  "usageStatusBar.session": "Sessão",
  "usageStatusBar.speed": "Velocidade",
  "usageStatusBar.speedTier.0": "Muito lento",
  "usageStatusBar.speedTier.1": "Modesto",
  "usageStatusBar.speedTier.2": "Fluido",
  "usageStatusBar.speedTier.3": "Rápido",
  "usageStatusBar.speedTier.4": "Muito rápido",
  "usageStatusBar.speedTier.5": "Veloz",
  "usageStatusBar.speedTier.6": "Super rápido",
  "usageStatusBar.speedTier.7": "Velocidade máxima",
  "usageStatusBar.speedTier.8": "Extremo",
  "usageStatusBar.speedTier.9": "Ultra",
  "usageStatusBar.subagent": "Subagentes",
  "usageStatusBar.subagentRunning": "{running} em execução",
  "usageStatusBar.today": "Hoje",
  "usageStatusBar.tool": "Ferramentas",
  "usageStatusBar.turn": "Turno",
  "v4Pane.closePane": "Fechar painel",
  "v4Pane.closePaneTitle": "Fechar painel (a sessão continua em execução)",
  "v4Pane.deleteSession": "Excluir sessão",
  "v4Pane.remote": "Remoto",
  "v4Pane.renamePlaceholder": "Renomear sessão…",
  "v4Pane.renameSession": "Renomear sessão",
  "v4Pane.splitDown": "Dividir abaixo",
  "v4Pane.splitDownTitle": "Dividir um novo painel abaixo (nova sessão)",
  "v4Pane.splitRight": "Dividir à direita",
  "v4Pane.splitRightTitle": "Dividir um novo painel à direita (nova sessão)",
  "webRemoteControl.authRequired.description":
    "Entre para controlar este computador pelo celular. Use a mesma conta nos dois dispositivos.",
  "webRemoteControl.authRequired.login": "Entrar",
  "webRemoteControl.authRequired.title": "É necessário entrar",
  "webRemoteControl.botChannel.configure": "Configurar em canais de bot",
  "webRemoteControl.botChannel.description":
    "Conecte um bot de chat para acesso móvel por mais tempo.",
  "webRemoteControl.botChannel.feishu.description":
    "Abra este espaço de trabalho pelo Feishu.",
  "webRemoteControl.botChannel.feishu.title": "Feishu",
  "webRemoteControl.botChannel.lark.description":
    "Abra este espaço de trabalho pelo Lark.",
  "webRemoteControl.botChannel.lark.title": "Lark",
  "webRemoteControl.botChannel.manageBots": "Gerenciar bots",
  "webRemoteControl.botChannel.telegram.description":
    "Abra este espaço de trabalho pelo Telegram.",
  "webRemoteControl.botChannel.telegram.title": "Telegram",
  "webRemoteControl.botChannel.title": "Usar um canal de bot",
  "webRemoteControl.botChannel.weixin.description":
    "Abra este espaço de trabalho pelo chat do Weixin.",
  "webRemoteControl.botChannel.weixin.title": "Weixin",
  "webRemoteControl.collapseNavigation":
    "Recolher tarefas e espaços de trabalho",
  "webRemoteControl.copyLink": "Copiar link",
  "webRemoteControl.copyLink.copied": "Link de controle remoto copiado",
  "webRemoteControl.copyLink.description":
    "Não consegue escanear? Abra o link no celular.",
  "webRemoteControl.copyLinkFailed":
    "Não foi possível copiar o link de controle remoto: {error}",
  "webRemoteControl.description":
    "Escaneie o QR code ou abra o link no celular para controlar este espaço de trabalho.",
  "webRemoteControl.expandNavigation": "Expandir tarefas e espaços de trabalho",
  "webRemoteControl.failure.connectionRecoveryTimeout":
    "A conexão do celular não foi restabelecida a tempo, então o controle remoto via Web ainda não pode continuar sincronizando.",
  "webRemoteControl.failure.desktopBootstrapTimeout":
    "A janela do desktop não respondeu a tempo. Verifique se ela ainda está em execução e recarregue.",
  "webRemoteControl.failure.desktopDisconnected":
    "O desktop foi desconectado, então esta sessão de controle remoto via Web não pode continuar.",
  "webRemoteControl.failure.invalidMobileConnection":
    "A conexão atual do celular não é mais válida. Recarregue a página e conecte-se novamente.",
  "webRemoteControl.failure.kicked":
    "O relay encerrou este pareamento. Feche a outra página e gere um novo QR code pelo desktop.",
  "webRemoteControl.failure.relayUnavailable":
    "A conexão com o relay externo está indisponível. Verifique se o desktop está online e tente novamente.",
  "webRemoteControl.failure.sessionConflict":
    "Este link já está sendo usado por outra página. Feche a outra página e escaneie novamente.",
  "webRemoteControl.failure.sessionExpired":
    "Esta sessão de controle remoto via Web já foi encerrada. Gere um novo link pelo desktop para continuar.",
  "webRemoteControl.failure.sessionNotFound":
    "Este link de controle remoto via Web não é mais válido. Inicie-o novamente pelo desktop.",
  "webRemoteControl.failure.unexpectedError":
    "Não foi possível iniciar o controle remoto pelo celular. Tente novamente pelo desktop.",
  "webRemoteControl.failure.unsupportedAction":
    "O modo de controle remoto via Web só pode abrir espaços de trabalho que já estejam abertos na janela atual do desktop.",
  "webRemoteControl.failure.workspaceClosed":
    "A janela compartilhada do desktop foi fechada. Volte ao desktop e inicie o controle remoto via Web novamente.",
  "webRemoteControl.generating": "Preparando o QR code...",
  "webRemoteControl.linkLabel": "Link de controle remoto",
  "webRemoteControl.linkPending":
    "O link de controle remoto aparecerá aqui quando estiver pronto.",
  "webRemoteControl.mobileHome.collapseAll":
    "Recolher todos os espaços de trabalho",
  "webRemoteControl.mobileHome.connected": "Conectado a esta janela do desktop",
  "webRemoteControl.mobileHome.disconnected": "Desconectado",
  "webRemoteControl.mobileHome.notice":
    "Esta conexão pode ver os projetos, as tarefas e as sessões abertos agora neste dispositivo. Se o QR code expirar, volte ao desktop e conecte de novo.",
  "webRemoteControl.mobileHome.organize": "Organizar tarefas",
  "webRemoteControl.mobileHome.organizeByTimeline": "Linha do tempo",
  "webRemoteControl.mobileHome.organizeByWorkspace": "Por espaço de trabalho",
  "webRemoteControl.mobileHome.reconnect": "Reconectar",
  "webRemoteControl.mobileHome.reconnecting": "Reconectando",
  "webRemoteControl.mobileHome.refresh":
    "Atualizar espaços de trabalho e tarefas",
  "webRemoteControl.mobileHome.sectionTitle":
    "Espaços de trabalho e tarefas neste dispositivo",
  "webRemoteControl.mobileHome.sortBy": "Ordenar por",
  "webRemoteControl.mobileHome.sortByCreated": "Data de criação",
  "webRemoteControl.mobileHome.sortByUpdated": "Data de atualização",
  "webRemoteControl.mobileHome.summary":
    "{workspaceCount} espaços de trabalho · {taskCount} tarefas",
  "webRemoteControl.mobileHome.taskCount": "{count} tarefas",
  "webRemoteControl.mobileHome.title": "Controle remoto do Quin Work",
  "webRemoteControl.mobileHome.updatedAt": "Atualizado {time}",
  "webRemoteControl.mobileHome.workspaceEmpty":
    "Nenhuma tarefa neste espaço de trabalho",
  "webRemoteControl.mobileHome.workspaceKind.conversation": "Conversa",
  "webRemoteControl.mobileHome.workspaceKind.local": "Local",
  "webRemoteControl.mobileHome.workspaceKind.remote": "Remoto",
  "webRemoteControl.mobileQr.description":
    "Use a câmera do celular para abrir este espaço de trabalho remotamente.",
  "webRemoteControl.mobileQr.title": "Escanear pelo celular",
  "webRemoteControl.mobileShell.backHome": "Voltar ao início das tarefas",
  "webRemoteControl.mobileShell.chatTitle": "Chat da tarefa",
  "webRemoteControl.mobileShell.reconnecting":
    "Reconectando automaticamente...",
  "webRemoteControl.noSwitchableWorkspaces":
    "Nenhum espaço de trabalho disponível para troca",
  "webRemoteControl.noTasks":
    "Nenhuma tarefa disponível na janela atual do desktop",
  "webRemoteControl.openTask": "Abrir tarefa {title}",
  "webRemoteControl.pullMobileLogs": "Obter logs do celular",
  "webRemoteControl.qr.cancel": "Cancelar",
  "webRemoteControl.qr.closedToast": "O controle remoto web está desligado",
  "webRemoteControl.qr.confirmRefresh.description":
    "Depois de atualizar, o link de controle remoto copiado ou escaneado antes deixa de valer. Os celulares conectados precisam escanear novamente.",
  "webRemoteControl.qr.confirmRefresh.title": "Atualizar o QR code?",
  "webRemoteControl.qr.connected": "Celular conectado",
  "webRemoteControl.qr.connectedHint":
    "Seu celular já pode controlar este espaço de trabalho.",
  "webRemoteControl.qr.copied": "Copiado",
  "webRemoteControl.qr.copiedToast": "Link de controle remoto copiado",
  "webRemoteControl.qr.copy": "Copiar link",
  "webRemoteControl.qr.description":
    "Escaneie com a câmera do celular para abrir este espaço de trabalho no mobile.",
  "webRemoteControl.qr.error":
    "Falha ao iniciar o serviço de emparelhamento. Tente novamente.",
  "webRemoteControl.qr.fallback":
    "Não consegue escanear? Abra o link no celular.",
  "webRemoteControl.qr.hint": "Escaneie com o celular, ou abra o link nele.",
  "webRemoteControl.qr.loopbackOnly":
    "Esta máquina não tem rede local disponível, então o link funciona só localmente. Reconecte depois de entrar em uma rede.",
  "webRemoteControl.qr.refresh": "Atualizar QR code",
  "webRemoteControl.qr.start": "Iniciar emparelhamento",
  "webRemoteControl.qr.status.idle": "O emparelhamento não começou",
  "webRemoteControl.qr.status.ready": "Pronto",
  "webRemoteControl.qr.status.starting":
    "Iniciando o serviço de emparelhamento…",
  "webRemoteControl.qr.stop": "Parar",
  "webRemoteControl.qr.title": "Escaneie para conectar",
  "webRemoteControl.qr.waiting": "Aguardando o celular",
  "webRemoteControl.qrAlt": "QR code do controle remoto via Web",
  "webRemoteControl.refreshQr": "Atualizar QR",
  "webRemoteControl.refreshQr.confirmDescription":
    "A atualização invalidará todos os links de controle remoto copiados ou escaneados anteriormente. Os celulares conectados precisarão escanear o novo QR code.",
  "webRemoteControl.refreshQr.confirmTitle": "Atualizar o QR code?",
  "webRemoteControl.refreshQr.failed":
    "Não foi possível atualizar o QR de controle remoto: {error}",
  "webRemoteControl.refreshQr.success": "QR de controle remoto atualizado",
  "webRemoteControl.singlePageNote":
    "Este pareamento via relay suporta uma página no celular por vez. Se ela já estiver aberta em outro lugar, feche a página antiga primeiro.",
  "webRemoteControl.startFailed":
    "Falha ao iniciar o controle remoto via Web: {error}",
  "webRemoteControl.status.active": "Celular conectado",
  "webRemoteControl.status.connecting": "Conectando o celular",
  "webRemoteControl.status.error": "Falha na conexão",
  "webRemoteControl.status.idle": "Inativo",
  "webRemoteControl.status.running": "Aguardando o celular",
  "webRemoteControl.status.starting": "Iniciando",
  "webRemoteControl.statusDetail.active":
    "Seu celular pode controlar este espaço de trabalho.",
  "webRemoteControl.statusDetail.connecting": "O celular está se conectando...",
  "webRemoteControl.statusDetail.error":
    "Não foi possível iniciar o controle remoto pelo celular.",
  "webRemoteControl.statusDetail.idle": "Pronto para conectar.",
  "webRemoteControl.statusDetail.running":
    "Escaneie o QR code ou abra o link no celular.",
  "webRemoteControl.statusDetail.starting": "Iniciando o controle remoto...",
  "webRemoteControl.statusLabel": "Status da sessão",
  "webRemoteControl.statusTag.phone": "Celular",
  "webRemoteControl.statusTag.ready": "Pronto",
  "webRemoteControl.stop": "Parar",
  "webRemoteControl.stopFailed":
    "Falha ao interromper o controle remoto via Web: {error}",
  "webRemoteControl.stopSuccess": "Controle remoto via Web interrompido",
  "webRemoteControl.switchWorkspace": "Trocar espaço de trabalho",
  "webRemoteControl.taskStatus.completed": "Concluída",
  "webRemoteControl.taskStatus.error": "Erro",
  "webRemoteControl.taskStatus.idle": "Ociosa",
  "webRemoteControl.taskStatus.running": "Em execução",
  "webRemoteControl.themeMenu.trigger": "Escolher tema",
  "webRemoteControl.title": "Controle remoto pelo celular",
  "webRemoteControl.trigger": "Controle remoto pelo celular",
  "webRemoteControl.triggerStatus.connected": "Celular conectado",
  "webRemoteControl.triggerStatus.connecting": "Conectando o celular",
  "webRemoteControl.triggerStatus.error": "Falha no controle remoto",
  "webRemoteControl.triggerStatus.idle": "O controle remoto está desativado",
  "webRemoteControl.triggerStatus.starting": "O controle remoto está iniciando",
  "webRemoteControl.triggerStatus.waiting": "Aguardando o celular",
  "welcome.loggingIn": "Entrando...",
  "welcome.login": "Entrar",
  "welcome.loginFailed": "Falha no login",
  "welcome.password": "Senha",
  "welcome.title": "Boas-vindas ao Quin",
  "welcome.username": "Nome de usuário",
  "whiteboard.addToChat": "Adicionar ao chat",
  "whiteboard.canvasLabel": "Tela do quadro branco",
  "whiteboard.clear": "Limpar",
  "whiteboard.color": "Cor",
  "whiteboard.defaultName": "Quadro branco",
  "whiteboard.exportFailed": "Falha ao exportar o quadro branco: {message}",
  "whiteboard.exportMissing": "Este quadro branco não está mais disponível.",
  "whiteboard.missing": "Este quadro branco não está mais disponível.",
  "whiteboard.nameLabel": "Nome do quadro branco",
  "whiteboard.redo": "Refazer",
  "whiteboard.strokeWidth": "Espessura do traço",
  "whiteboard.title": "Quadro branco",
  "whiteboard.tool.eraser": "Borracha",
  "whiteboard.tool.pen": "Caneta",
  "whiteboard.undo": "Desfazer",
  "workflowDirectory.empty":
    "Nenhum workflow foi executado nesta conversa ainda",
  "workflowDirectory.ended": "Encerrados",
  "workflowDirectory.endedEmpty": "Nenhum workflow foi encerrado ainda",
  "workflowDirectory.running": "Em execução",
  "workflowDirectory.runningEmpty": "Nenhum workflow em execução",
  "workflowDirectory.title": "Execuções de workflow",
  "workflowDirectory.truncated":
    "Mostrando apenas as {count} execuções mais recentes",
  "workflowDirectory.unavailable":
    "Não é possível listar as execuções de workflow desta conversa",
  "workflows.hub.artifacts.latest": "Artefatos mais recentes",
  "workflows.hub.card.argsMore": "+{count}",
  "workflows.hub.card.copyPath": "Copiar caminho",
  "workflows.hub.card.delete": "Excluir fluxo de trabalho",
  "workflows.hub.card.menu": "Mais ações",
  "workflows.hub.card.moveToProject": "Mover para projeto…",
  "workflows.hub.card.open": "Ver detalhes",
  "workflows.hub.card.promoteToGlobal": "Promover a global",
  "workflows.hub.card.revise": "Revisar no chat",
  "workflows.hub.card.run": "Executar",
  "workflows.hub.copied": "Caminho copiado",
  "workflows.hub.createViaChat": "Criar no chat",
  "workflows.hub.delete.confirm": "Excluir",
  "workflows.hub.delete.description":
    "Isso remove {path} do projeto. Os registros de execução existentes são mantidos.",
  "workflows.hub.delete.title": 'Excluir o fluxo de trabalho "{name}"?',
  "workflows.hub.deleteFailed": "Falha ao excluir: {reason}",
  "workflows.hub.deleted": 'Fluxo de trabalho "{name}" excluído',
  "workflows.hub.description":
    "Fluxos de trabalho salvos nos seus projetos abertos. Preencha os argumentos e execute-os novamente.",
  "workflows.hub.detail.args": "Argumentos",
  "workflows.hub.detail.args.add": "Adicionar argumento",
  "workflows.hub.detail.args.default": "Padrão",
  "workflows.hub.detail.args.description": "Descrição",
  "workflows.hub.detail.args.error.duplicate_name":
    "Nome de argumento duplicado",
  "workflows.hub.detail.args.error.empty_name":
    "O argumento precisa de um nome",
  "workflows.hub.detail.args.error.invalid_default":
    "O valor padrão não corresponde ao tipo",
  "workflows.hub.detail.args.name": "Nome",
  "workflows.hub.detail.args.remove": "Remover argumento",
  "workflows.hub.detail.args.required": "Obrigatório",
  "workflows.hub.detail.args.type": "Tipo",
  "workflows.hub.detail.basics": "Informações básicas",
  "workflows.hub.detail.copyPath": "Copiar caminho",
  "workflows.hub.detail.description": "Descrição",
  "workflows.hub.detail.loadError":
    "Não foi possível ler este fluxo de trabalho: {reason}",
  "workflows.hub.detail.meta.descriptionRequired": "A descrição é obrigatória",
  "workflows.hub.detail.meta.discard": "Descartar alterações",
  "workflows.hub.detail.meta.note":
    "Somente os metadados no topo do arquivo são alterados; o corpo do script permanece como está.",
  "workflows.hub.detail.meta.save": "Salvar metadados",
  "workflows.hub.detail.meta.saveFailed": "Falha ao salvar: {reason}",
  "workflows.hub.detail.meta.saved": "Metadados salvos",
  "workflows.hub.detail.notFound":
    "Este fluxo de trabalho não está mais no projeto.",
  "workflows.hub.detail.projectColumn": "Projeto",
  "workflows.hub.detail.run": "Executar",
  "workflows.hub.detail.script": "Script",
  "workflows.hub.detail.script.copy": "Copiar script",
  "workflows.hub.detail.script.note":
    "O script é somente leitura. Para alterá-lo, revise-o com o Quin no chat e salve uma nova versão.",
  "workflows.hub.detail.tab.definition": "Definição",
  "workflows.hub.detail.tab.history": "Histórico de execuções",
  "workflows.hub.detail.whenToUse": "Quando usar",
  "workflows.hub.detail.whenToUse.help":
    "Uma dica de roteamento para o Quin: quando este fluxo de trabalho é a escolha certa.",
  "workflows.hub.empty.hint":
    "Crie um fluxo de trabalho com o Quin no chat e, quando ele funcionar, peça para salvá-lo em um projeto. Projetos que não estão abertos não aparecem aqui.",
  "workflows.hub.empty.title":
    "Ainda não há fluxos de trabalho salvos nos seus projetos abertos",
  "workflows.hub.global.empty":
    "Ainda não há fluxos de trabalho globais. Ideal para fluxos que não dependem de um projeto específico, como pesquisa aprofundada.",
  "workflows.hub.global.hint": "Visível em todos os projetos",
  "workflows.hub.global.noLocalRuntime":
    "Não foi possível conectar ao agente local; os fluxos de trabalho globais estão indisponíveis.",
  "workflows.hub.global.title": "Global",
  "workflows.hub.global.unsupported":
    "O agente atual não oferece suporte a fluxos de trabalho globais.",
  "workflows.hub.group.current": "Atual",
  "workflows.hub.history.empty": "Nenhuma execução ainda.",
  "workflows.hub.history.note":
    'Os registros de execução vêm do log de fluxos de trabalho deste projeto e são mantidos após reinicializações. "Abrir execução" volta ao chat que a iniciou e abre os detalhes da execução.',
  "workflows.hub.history.open": "Abrir execução",
  "workflows.hub.history.tokens": "{tokens} tokens",
  "workflows.hub.invalid": "Não foi possível ler {count} arquivos",
  "workflows.hub.invalidOne": "Não foi possível ler {count} arquivo",
  "workflows.hub.lastRun.completed": "Concluído",
  "workflows.hub.lastRun.errored": "Com erro",
  "workflows.hub.lastRun.never": "Ainda não executado",
  "workflows.hub.lastRun.running": "Em execução",
  "workflows.hub.lastRun.stopped": "Interrompido",
  "workflows.hub.launch.cancel": "Cancelar",
  "workflows.hub.launch.error.compile_failed":
    "Falha ao compilar o script do fluxo de trabalho",
  "workflows.hub.launch.error.generic":
    "Não foi possível iniciar o fluxo de trabalho",
  "workflows.hub.launch.error.invalid_args": "Alguns argumentos são inválidos",
  "workflows.hub.launch.error.invalid_json": "JSON inválido",
  "workflows.hub.launch.error.invalid_name":
    "Nome de fluxo de trabalho inválido",
  "workflows.hub.launch.error.invalid_number": "Deve ser um número",
  "workflows.hub.launch.error.not_found":
    "Não foi possível encontrar este fluxo de trabalho",
  "workflows.hub.launch.error.required": "Obrigatório",
  "workflows.hub.launch.error.session_busy":
    "A sessão está ocupada; tente novamente",
  "workflows.hub.launch.error.start_failed":
    "Não foi possível iniciar o fluxo de trabalho",
  "workflows.hub.launch.error.unsupported":
    "O agente atual não oferece suporte à execução direta de fluxos de trabalho",
  "workflows.hub.launch.noLocalProject":
    "Abra um projeto local para executar este fluxo de trabalho",
  "workflows.hub.launch.note":
    "Inicia imediatamente em uma nova sessão em {project}",
  "workflows.hub.launch.required": "Obrigatório",
  "workflows.hub.launch.scope.global": "Global",
  "workflows.hub.launch.scope.project": "Projeto",
  "workflows.hub.launch.submit": "Executar",
  "workflows.hub.launch.target": "Executar em",
  "workflows.hub.launch.title": "Executar {name}",
  "workflows.hub.loadError":
    "Não foi possível ler os fluxos de trabalho: {error}",
  "workflows.hub.move.failed": "Falha ao mover: {reason}",
  "workflows.hub.move.targetExists":
    "Já existe um fluxo de trabalho com este nome no destino",
  "workflows.hub.move.toast.project": "Movido para {project}",
  "workflows.hub.moveDialog.noLocalProject":
    "Abra um projeto local para mover este fluxo de trabalho",
  "workflows.hub.moveDialog.submit": "Mover",
  "workflows.hub.moveDialog.title": "Mover para projeto",
  "workflows.hub.noWorkspace":
    "Abra um espaço de trabalho para ver os fluxos de trabalho dele.",
  "workflows.hub.openSettings": "Configurações de fluxos de trabalho",
  "workflows.hub.promote.failed": "Falha ao promover: {reason}",
  "workflows.hub.reason.invalid_name": "Nome inválido",
  "workflows.hub.reason.not_found": "Arquivo não encontrado",
  "workflows.hub.reason.parse_error":
    "Não foi possível analisar os metadados no topo do arquivo",
  "workflows.hub.reason.read_error": "Não foi possível ler o arquivo",
  "workflows.hub.refresh": "Atualizar",
  "workflows.hub.sectionTitle": "Fluxos de trabalho salvos",
  "workflows.hub.time.duration.minutes": "{minutes}min {seconds}s",
  "workflows.hub.time.duration.seconds": "{seconds}s",
  "workspace.addNewWorkspace": "Adicionar novo espaço de trabalho",
  "workspace.backToWorkspace": "Voltar ao espaço de trabalho",
  "workspace.context.lastActivity": "Última atividade {time}",
  "workspace.noActiveForNewTask":
    "Ainda não há espaço de trabalho disponível. Abra um primeiro.",
  "workspace.openFolder": "Abrir pasta",
  "workspace.openPluginsSettings": "Marketplace de plugins",
  "workspace.openScheduledSettings": "Automações",
  "workspace.openWorkspace": "Abrir espaço de trabalho",
  "workspace.startFromScratch": "Começar do zero",
  "workspace.wslUncPrompt.continuePath": "Continuar com o caminho",
  "workspace.wslUncPrompt.description":
    "Você selecionou um caminho WSL:\n{path}\n\nRecomendamos abri-lo pela conexão WSL, mas você ainda pode continuar com o caminho.",
  "workspace.wslUncPrompt.openWsl": "Abrir conexão WSL",
  "workspace.wslUncPrompt.title": "Abrir pela conexão remota WSL?",
  "workspaceFileTree.addToChat": "Adicionar ao chat",
  "workspaceFileTree.backToTasks": "Voltar às tarefas",
  "workspaceFileTree.clearSearch": "Limpar pesquisa de arquivos",
  "workspaceFileTree.collapseNavigation": "Recolher a navegação de arquivos",
  "workspaceFileTree.empty": "Este diretório está vazio.",
  "workspaceFileTree.gitStatus.ignored": "Ignorado",
  "workspaceFileTree.noResults": "Nenhum arquivo correspondente.",
  "workspaceFileTree.openFailed": "Não foi possível abrir este item",
  "workspaceFileTree.openInBrowser": "Abrir no navegador integrado",
  "workspaceFileTree.openWith": "Abrir com",
  "workspaceFileTree.readFailed": "Falha ao ler o diretório",
  "workspaceFileTree.refresh": "Atualizar árvore de arquivos",
  "workspaceFileTree.searchLabel": "Pesquisar arquivos",
  "workspaceFileTree.searchPlaceholder": "Pesquisar arquivos...",
  "workspaceFileTree.showAllFiles": "Mostrar todos os arquivos",
  "workspaceFileTree.showChangedFiles": "Mostrar apenas arquivos alterados",
  "workspaceFileTree.title": "Espaço de trabalho",
  "workspaceHeader.help.community": "Comunidade de usuários",
  "workspaceHeader.help.copyDeviceMid": "Copiar MID do dispositivo",
  "workspaceHeader.help.deviceMidCopied": "MID do dispositivo copiado",
  "workspaceHeader.help.deviceMidCopyFailed":
    "Não foi possível copiar o MID do dispositivo. Verifique o acesso à área de transferência e tente novamente.",
  "workspaceHeader.help.docs": "Documentação do produto",
  "workspaceHeader.help.issueReport": "Relatar um problema",
  "workspaceHeader.help.menu": "Ajuda",
  "workspaceHeader.help.productRequest": "Solicitar um recurso",
  "workspaceHeader.help.productRequestDraft": "Gostaria de sugerir: ",
  "workspaceHeader.help.reportVulnerability": "Relatar uma vulnerabilidade",
  "workspaceSidebar.addProject": "Adicionar projeto",
  "workspaceSidebar.archivedTasks": "Arquivadas",
  "workspaceSidebar.closeTaskSearch": "Fechar a busca de tarefas",
  "workspaceSidebar.collapseAllGroups": "Recolher tudo",
  "workspaceSidebar.connecting": "Conectando",
  "workspaceSidebar.connectionDetails": "Ver detalhes da conexão de {device}",
  "workspaceSidebar.projectDevice": "Dispositivo",
  "workspaceSidebar.projectLine": "Tipo de conexão",
  "workspaceSidebar.projectPath": "Caminho do projeto",
  "workspaceSidebar.conversationsSection": "Tarefas",
  "workspaceSidebar.empty":
    "Ainda não há espaços de trabalho. Abra um para começar.",
  "workspaceSidebar.expandAllGroups": "Expandir tudo",
  "workspaceSidebar.hideSidebar": "Alternar barra lateral",
  "workspaceSidebar.newConversation": "Nova tarefa",
  "workspaceSidebar.newRemoteConnection": "Nova conexão remota…",
  "workspaceSidebar.noConversations": "Ainda não há tarefas",
  "workspaceSidebar.noProjects": "Nenhum projeto aberto",
  "workspaceSidebar.notConnected": "Não conectado",
  "workspaceSidebar.openRemoteProject": "Abrir projeto remoto",
  "workspaceSidebar.organize": "Visualização",
  "workspaceSidebar.organizeByProject": "Projeto",
  "workspaceSidebar.organizeChronologicalList": "Linha do tempo",
  "workspaceSidebar.organizeGrouped": "Agrupar",
  "workspaceSidebar.projectsSection": "Projetos",
  "workspaceSidebar.reconnect": "Reconectar",
  "workspaceSidebar.recoveringAutomaticShort": "Recuperando {attempt}/{limit}",
  "workspaceSidebar.remoteProject": "Projeto remoto",
  "workspaceSidebar.remove": "Remover",
  "workspaceSidebar.removeRunningWorkspace.confirm": "Remover e parar",
  "workspaceSidebar.removeRunningWorkspace.description":
    "Este projeto ainda tem um chat ou agente em execução. Removê-lo vai parar e liberar o estado de execução relacionado, mas o histórico de tarefas não será excluído.",
  "workspaceSidebar.removeRunningWorkspace.title":
    "Remover um projeto em execução?",
  "workspaceSidebar.reorderSection": "Mover seção {section}",
  "workspaceSidebar.resizeSidebar": "Redimensionar barra lateral",
  "workspaceSidebar.searchArchivedTasksPlaceholder":
    "Pesquisar tarefas arquivadas...",
  "workspaceSidebar.searchTasks": "Pesquisar tarefas",
  "workspaceSidebar.searchTasksPlaceholder": "Pesquisar tarefas...",
  "workspaceSidebar.showFileTree": "Mostrar arquivos",
  "workspaceSidebar.showSidebar": "Alternar barra lateral",
  "workspaceSidebar.sortBy": "Ordenar por",
  "workspaceSidebar.sortByCreated": "Data de criação",
  "workspaceSidebar.sortByUpdated": "Data de atualização",
  "workspaceSidebar.sshConnectionAlias": "Alias",
  "workspaceSidebar.sshConnectionHost": "Host",
  "workspaceSidebar.sshConnectionPath": "Caminho",
  "workspaceSidebar.sshConnectionTitle": "Conexão SSH",
  "workspaceSidebar.taskViewOptions": "Filtrar e ordenar",
  "workspaceSidebar.toggleArchivedTasks": "Arquivadas",
  "workspaceSidebar.toggleSidebar": "Alternar barra lateral",
  "workspaceSidebar.unavailableLocalDirectory":
    "O diretório do espaço de trabalho não existe ou não pode ser acessado. Por enquanto, você só pode ver o histórico. Restaure o diretório e reinicie o Quin para continuar.",
  "workspaceSidebar.unavailableWorktree":
    "A árvore de trabalho desta tarefa foi excluída. Por enquanto só é possível ver o histórico. Tarefas novas não são afetadas.",
  "workspaceSidebar.viewByWorkspace": "Por projeto",
  "workspaceSidebar.windowsReservedNameRisk":
    "Projeto removido, mas {count} arquivo(s) com nomes reservados do Windows foram detectados e podem afetar a exclusão ou renomeação da pasta depois: {path}",
  "workspaceSidebar.workspaces": "Tarefas",
  "wsl.defaultDistro": "Distribuição padrão",
  "wsl.defaultUser": "Usuário padrão",
  "wsl.description":
    "Conecte-se à distro padrão ou escolha uma distro específica instalada neste dispositivo.",
  "wsl.detectedCount":
    "{count} distribuição(ões) detectada(s) neste dispositivo.",
  "wsl.distro": "Distribuição",
  "wsl.loading": "Detectando distribuição WSL...",
  "wsl.noDistros":
    "Nenhuma distribuição WSL foi detectada. Você ainda pode se conectar à distribuição padrão se o WSL estiver instalado.",
  "wsl.rootWarning":
    "O modo root executa o host remoto, o agente e o terminal como root. Os arquivos criados durante a sessão podem pertencer ao root.",
  "wsl.selectDistro": "Selecione uma distribuição",
  "wsl.user": "Usuário Linux",
  "wsl.userDescription":
    "Deixe em branco para usar o usuário padrão da distribuição. Insira root ou outro usuário Linux existente para executar os comandos do WSL como esse usuário.",
  "wsl.validation.invalidUser":
    "Nomes de usuário Linux não podem conter caracteres de controle, dois-pontos, barras ou barras invertidas, e devem ter no máximo 64 caracteres.",
  // 会议助手（P1）：入口、录制控制、字幕与降级提示。
  "meeting.title": "Assistente de reuniões",
  "meeting.template.general": "Reunião geral",
  "meeting.template.general.description": "Estilo padrão, estruturado pelo conteúdo.",
  "meeting.template.decision": "Reunião de decisão",
  "meeting.template.decision.description": "Temas, opções e decisões finais.",
  "meeting.template.brainstorm": "Brainstorm",
  "meeting.template.brainstorm.description": "Reúna ideias sem forçar conclusões.",
  "meeting.template.standup": "Standup diário",
  "meeting.template.standup.description": "Ontem, hoje e impedimentos.",
  "meeting.template.kickoff": "Kickoff do projeto",
  "meeting.template.kickoff.description": "Metas, escopo, papéis e marcos.",
  "meeting.template.requirements-review": "Revisão de requisitos",
  "meeting.template.requirements-review.description": "Contexto, escopo e conclusões.",
  "meeting.template.tech-review": "Revisão técnica",
  "meeting.template.tech-review.description": "Proposta, riscos e comentários.",
  "meeting.template.retrospective": "Retrospectiva",
  "meeting.template.retrospective.description": "O que foi bem, melhorias e próximos passos.",
  "meeting.template.customer-visit": "Visita a cliente / vendas",
  "meeting.template.customer-visit.description": "Necessidades, objeções e follow-up.",
  "meeting.template.business-review": "Revisão de negócios",
  "meeting.template.business-review.description": "Métricas-chave, problemas e decisões.",
  "meeting.template.training": "Treinamento / notas de curso",
  "meeting.template.training.description": "Pontos-chave, exemplos e exercícios.",
  "meeting.template.podcast": "Entrevista / podcast",
  "meeting.template.podcast.description": "Fluxo da conversa, visões e citações.",
  "meeting.template.weekly.description": "Pauta, progresso, decisões e tarefas.",
  "meeting.template.interview.description": "Desempenho do candidato, perguntas e avaliação.",
  "meeting.template.one-on-one.description": "Feedback pessoal, metas e follow-up.",
  "meeting.template.free.description": "Estrutura natural conforme o conteúdo.",
  "meeting.filter.unarchived": "Não arquivadas",
  "meeting.filter.archived": "Arquivadas",
  "meeting.groups.title": "Grupos",
  "meeting.groups.ungrouped": "Sem grupo",
  "meeting.groups.create": "Novo grupo",
  "meeting.groups.namePlaceholder": "Nome do grupo",
  "meeting.groups.confirm": "Criar grupo",
  "meeting.action.more": "Mais ações",
  "meeting.action.moveToGroup": "Mover para grupo",
  "meeting.action.rename": "Renomear",
  "meeting.action.archive": "Arquivar",
  "meeting.action.unarchive": "Desarquivar",
  "meeting.renamePlaceholder": "Nome da reunião",
  "meeting.listening": "Ouvindo…",
  "meeting.ask.title": "Perguntar à IA",
  "meeting.ask.placeholder": "Pergunte sobre esta reunião…",
  "meeting.ask.send": "Perguntar",
  "meeting.ask.empty": "Pergunte à IA sobre esta reunião — as respostas usam apenas a transcrição.",
  "meeting.ask.failed": "Falha ao perguntar: {error}",
  "meeting.summary.notFoundHint": "O endpoint do modelo retornou 404: verifique a URL da API e o nome do modelo em Configurações › Configurações de modelos (a URL compatível com OpenAI da DeepSeek é https://api.deepseek.com/v1).",
  "meeting.description": "Legendas e resumo ao vivo · áudio nunca salvo",

  "meeting.filter.label": "Status da reunião",
  "meeting.filter.all": "Todas",
  "meeting.filter.active": "Em andamento",
  "meeting.filter.ended": "Encerradas",
  "meeting.list.today": "Hoje",
  "meeting.list.yesterday": "Ontem",
  "meeting.engine.checking": "Verificando o mecanismo de voz…",
  "meeting.engine.ready": "Mecanismo de voz pronto",
  "meeting.engine.missing": "Reconhecimento de voz não pronto — sem legendas",
  "meeting.todos.createTask": "Adicionar como tarefa",
  "meeting.export": "Exportar",
  "meeting.export.markdown": "Markdown (.md)",
  "meeting.export.docx": "Word (.doc)",
  "meeting.export.pdf": "PDF",
  "meeting.export.srt": "Legendas SRT (.srt)",
  "meeting.export.vtt": "Legendas WebVTT (.vtt)",
  "meeting.export.saved": "Exportado",
  "meeting.export.failed": "Falha ao exportar: {error}",
  "meeting.summary.title": "Resumo",
  "meeting.summary.todos": "Tarefas",
  "meeting.summary.generate": "Gerar resumo",
  "meeting.summary.regenerate": "Gerar novamente",
  "meeting.summary.empty": "Ainda não há resumo. Após gerar, clique em um marcador de tempo para voltar à transcrição.",
  "meeting.summary.noModel": "Nenhum modelo configurado. Configure em Configurações › Provedores de modelo.",
  "meeting.summary.failed": "Falha ao gerar: {error}",
  "meeting.summary.templateLabel": "Modelo de resumo",
  "meeting.summary.recordingHint": "Você pode gerar o resumo após o fim da reunião.",
  "meeting.summary.model": "Modelo: {model}",
  "meeting.template.weekly": "Reunião semanal",
  "meeting.template.interview": "Notas de entrevista",
  "meeting.template.one-on-one": "1:1",
  "meeting.template.free": "Notas livres",
  "meeting.todos.empty": "Ainda não há tarefas. Elas são extraídas junto com o resumo.",
  "meeting.todos.owner": "Responsável: {owner}",
  "meeting.todos.due": "Prazo: {due}",
  "meeting.todos.seek": "Ir para a transcrição",
  "meeting.detect.prompt": "\"{app}\" está usando o microfone. Iniciar a gravação desta reunião?",
  "meeting.detect.start": "Iniciar escuta",  "meeting.start": "Iniciar escuta",
  "meeting.search.placeholder": "Pesquisar reuniões",
  "meeting.list.empty": "Nenhuma reunião ainda",
  "meeting.list.segmentCount": "{count} trechos",
  "meeting.list.hasSummary": "Resumo disponível",
  "meeting.status.recording": "Gravando",
  "meeting.status.paused": "Pausado",
  "meeting.status.ended": "Encerrada",
  "meeting.pause": "Pausar",
  "meeting.resume": "Retomar",
  "meeting.end": "Parar e salvar",
  "meeting.delete": "Excluir reunião",
  "meeting.deleteConfirmShort": "Confirmar",
  "meeting.capture.localActive": "Microfone: capturando",
  "meeting.capture.localIdle": "Microfone: sem áudio",
  "meeting.capture.remoteActive": "Áudio do sistema: capturando",
  "meeting.capture.remoteIdle": "Áudio do sistema: sem áudio",
  "meeting.capture.engineMissing": "O reconhecimento de voz não está pronto; as legendas não serão geradas (ative a transcrição local em Configurações › Voz ou marque Reconhecimento de voz (ASR) em Configurações › Modelos)",
  "meeting.capture.systemAudioDegraded": "O áudio do sistema não está sendo capturado (permissão ou limite da plataforma); apenas microfone",
  "meeting.detail.waitingSegments": "Aguardando fala…",
  "meeting.detail.noSegments": "Esta reunião ainda não tem legendas.",
  "meeting.empty.title": "Nenhuma reunião ainda",
  "meeting.empty.description": "Clique em Iniciar escuta para capturar o microfone e o áudio do sistema. O áudio é processado localmente e nunca é salvo.",
  "meeting.source.local": "Local",
  "meeting.source.remote": "Remoto",
  "meeting.error.unsupported": "O assistente de reuniões não é compatível com esta versão.",
  "meeting.error.micUnavailable": "Não é possível acessar o microfone. Verifique as permissões do sistema.",
  "meeting.error.startFailed": "Falha ao iniciar a gravação.",
  "meeting.speaker.remoteLabel": "Remoto · {name}",
  "meeting.speaker.rename": "Renomear",
  "meeting.speaker.namePlaceholder": "Digite o nome do falante",
  "meeting.speaker.mergeInto": "Mesclar em…",
  "meeting.speaker.assignSegment": "Reatribuir esta linha",
  "meeting.speaker.assignNone": "Não identificado (mostrar apenas remoto)",
  "meeting.speaker.guessBadge": "Sugestão da IA: {name}",
  "meeting.speaker.guessReject": "Não é essa pessoa",
  "meeting.speaker.guessTitle": "Palpite de nome da IA",
  "meeting.speaker.guessRunning": "Adivinhando nome…",
  "meeting.speaker.libraryLinked": "Biblioteca de voz: {name}",
  "meeting.speaker.librarySuggestion": "Parece «{name}» da biblioteca de voz",
  "meeting.speaker.libraryUse": "É essa pessoa",
  "meeting.speaker.libraryDismiss": "Ignorar",
  "meeting.speaker.libraryRegister": "Lembrar esta voz",
  "meeting.speaker.libraryRegisterTitle": "Lembrar esta voz",
  "meeting.speaker.libraryRegisterConfirm": "Salva apenas neste dispositivo o vetor de impressão vocal desta voz (sem guardar áudio nem sincronizar com a nuvem), para reconhecer automaticamente este falante depois.",
  "meeting.speaker.libraryRegisterName": "Salvar como nome",
  "meeting.speaker.libraryRemove": "Excluir impressão vocal",
  "meeting.speaker.managerTitle": "Falantes",
  "meeting.speaker.searchPlaceholder": "Buscar falantes",
  "meeting.speaker.undo": "Desfazer última etapa",
  "meeting.speaker.anonymous": "Anônimo nesta reunião",
  "meeting.speaker.anonymousHint": "Mostrar apenas «Falante N», sem nomes",
  "meeting.speaker.empty": "Nenhum falante remoto detectado ainda",
  "meeting.speaker.librarySection": "Vozes lembradas",
  "meeting.speaker.libraryEmpty": "Nenhuma voz lembrada ainda",
  "meeting.segment.edit": "Editar texto",
  "meeting.segment.save": "Salvar",
  "meeting.segment.cancel": "Cancelar",
  "meeting.segment.remove": "Excluir esta linha",
  "meeting.autoEnd.prompt": "O app de reunião foi encerrado; a gravação terminará automaticamente em {seconds} segundos",
  "meeting.autoEnd.keep": "Continuar gravando",
  "launcher.capture.history": "Histórico de capturas de tela",
  "launcher.capture.historyEmpty": "Ainda não há histórico de capturas de tela",
  "launcher.capture.historyDelete": "Excluir registro",
  "launcher.capture.onboardingTitle": "Ferramenta de captura de tela independente",
  "launcher.capture.onboardingBody": "Arraste para selecionar a região · escolha uma ferramenta de anotação · Esc volta passo a passo; ajuste o salvamento e a cópia em Configurações › Captura de tela.",
  "launcher.capture.historyLoadFailed": "Falha ao carregar o histórico de capturas de tela",
  "launcher.capture.scrollRunning": "Captura com rolagem em andamento… {frames} quadros capturados",
  "launcher.capture.scrollStop": "Parar",
  "launcher.capture.scrollResult": "Imagem longa gerada",
  "launcher.capture.scrollDiscard": "Descartar",
  "settings.recording.format.mp4": "MP4 (H.264 + AAC)",
  "settings.recording.format.gif": "GIF animado",
  "settings.recording.format.apng": "APNG animado",
  "settings.recording.format.webp": "WebP animado",
  "launcher.suggest.projectTitle": "Trocar de projeto",
  "launcher.suggest.slashHint": "Comandos com barra são interpretados pelo Agente do espaço de trabalho: digite o comando completo e pressione Enter (ex.: /compact)",
  "launcher.capture.foregroundWindow": "Janela em primeiro plano",
  "launcher.capture.fullscreen": "Tela inteira",
  "pinManager.title": "Gerenciador de pins",
  "pinManager.selectAll": "Selecionar tudo",
  "pinManager.selectNone": "Desmarcar tudo",
  "pinManager.copySelected": "Copiar selecionados",
  "pinManager.saveSelected": "Salvar selecionados",
  "pinManager.closeSelected": "Fechar selecionados",
  "pinManager.closeOne": "Fechar",
  "pinManager.empty": "Nenhum pin aberto",
  "pinManager.savedCount": "{count} pin(s) salvos",
  "pinManager.copiedCount": "{count} pin(s) copiados",
  "launcher.capture.color": "Cor",
  "launcher.composer.projectSwitchHint": "Selecionar projeto · ▲▼ para alternar",
  "launcher.composer.attachHint": "Adicionar anexo {shortcut}",
  "launcher.composer.dictationHint": "Entrada de voz — segure {shortcut}",
  "launcher.dragCaptureHint": "Arraste para capturar",
  "chat.placeholder.voiceHotkeyHint": ", ou pressione {hotkey} para entrada de voz",
  "chat.composer.voice.hintLabel": "Entrada de voz",
  "bots.botTokenDescription.discord": "A integração com bots do Discord está planejada.",
  "bots.botTokenDescription.wecom": "A integração com bots do WeCom está planejada.",
  "bots.feishuRegistration.success": "Registro concluído",
  "browser.design.edit.appearance": "Aparência",
  "browser.design.edit.background": "Fundo",
  "browser.design.edit.borderRadius": "Raio da borda",
  "browser.design.edit.color": "Cor",
  "browser.design.edit.content": "Conteúdo",
  "browser.design.edit.fill": "Preenchimento",
  "browser.design.edit.fontSize": "Tamanho da fonte",
  "browser.design.edit.fontWeight": "Peso da fonte",
  "browser.design.edit.kind.button": "Botão",
  "browser.design.edit.kind.container": "Contêiner",
  "browser.design.edit.kind.heading": "Título",
  "browser.design.edit.kind.image": "Imagem",
  "browser.design.edit.kind.link": "Link",
  "browser.design.edit.kind.text": "Texto",
  "browser.design.edit.opacity": "Opacidade",
  "browser.design.edit.paddingBottom": "Preenchimento inferior",
  "browser.design.edit.paddingLeft": "Preenchimento esquerdo",
  "browser.design.edit.paddingRight": "Preenchimento direito",
  "browser.design.edit.paddingTop": "Preenchimento superior",
  "browser.design.edit.parent": "Selecionar elemento pai",
  "browser.design.edit.typography": "Tipografia",
  "browser.design.edit.weight.300": "Leve (300)",
  "browser.design.edit.weight.400": "Normal (400)",
  "browser.design.edit.weight.500": "Médio (500)",
  "browser.design.edit.weight.600": "Seminegrito (600)",
  "browser.design.edit.weight.700": "Negrito (700)",
  "browser.design.edit.weight.800": "Extra negrito (800)",
  "browser.design.inspector.close": "Fechar inspetor de design",
  "browser.design.inspector.empty": "Selecione um elemento na página para editar seus estilos.",
  "browser.design.inspector.height": "Altura",
  "browser.design.inspector.layout": "Layout",
  "browser.design.inspector.selectedCount": "{count} elementos selecionados",
  "browser.design.inspector.title": "Inspetor de design",
  "browser.design.inspector.width": "Largura",
  "browser.design.source.notMatched": "Não foi possível localizar a origem deste elemento.",
  "browser.design.source.pageUnavailable": "Esta página não pode ser editada.",
  "browser.design.source.unreadable": "Não foi possível ler o arquivo de origem.",
  "browser.design.variables": "Variáveis da página",
  "browser.design.variables.empty": "Nenhuma variável da página encontrada.",
  "browser.design.edit.align.left": "Alinhar à esquerda",
  "browser.design.edit.align.center": "Centralizar",
  "browser.design.edit.align.right": "Alinhar à direita",
  "browser.design.edit.customColor": "Cor personalizada",
  "browser.design.edit.pageColors": "Cores da página",
  "browser.design.source.changed": "O arquivo de origem foi alterado em outro lugar. Recarregue e tente novamente.",
  "browser.design.source.notFound": "Arquivo de origem não encontrado.",
  "browser.design.source.undoUnavailable": "Não há alterações para desfazer.",
  "browser.design.source.writeFailed": "Não foi possível gravar a alteração no arquivo de origem.",
  "chat.contextOptimization.completedAuto": "Conversa otimizada automaticamente",
  "chat.previewCards.copyLink": "Copiar link",
  "chat.previewCards.openFileFailed": "Não foi possível abrir este arquivo",
  "chat.previewCards.openWith": "Abrir com…",
  "chat.previewCards.previewInSidePane": "Visualizar no painel lateral",
  "chat.remoteFolder.confirm": "Usar esta pasta",
  "chat.remoteFolder.restored": "{project} restaurado em {device}",
  "chat.remoteFolder.unresolved": "Nenhum projeto correspondente foi encontrado para esta pasta.",
  "chat.selections.commentAddTitle": "Adicionar comentário",
  "chat.selections.commentDelete": "Excluir comentário",
  "chat.selections.commentDeleted": "Comentário excluído",
  "chat.selections.commentEditHint": "Enter para salvar · Esc para cancelar",
  "chat.selections.commentEditSave": "Salvar",
  "chat.selections.commentEditTitle": "Editar comentário",
  "chat.selections.commentHint": "Enter para salvar · Shift+Enter para nova linha",
  "chat.selections.commentPlaceholder": "Escreva um comentário…",
  "chat.selections.commentSave": "Comentar",
  "chat.selections.commentUndo": "Desfazer",
  "chat.statusPanel.viewAllChanges": "Ver todas as alterações",
  "chat.target.elapsed": "Decorrido {duration}",
  "chat.toolCall.fallback.error": "Erro",
  "chat.toolCall.fallback.noResult": "Sem resultado",
  "chat.toolCall.fallback.waiting": "Aguardando resultado…",
  "chat.toolCall.kind.webFetch": "Busca na web",
  "chat.toolCall.session.accepted": "Aceito",
  "chat.toolCall.session.attention": "Precisa de atenção",
  "chat.toolCall.session.cancelled": "Cancelado",
  "chat.toolCall.session.completed": "Concluído",
  "chat.toolCall.session.count": "{count} sessões",
  "chat.toolCall.session.empty": "Nenhuma sessão encontrada.",
  "chat.toolCall.session.failed": "Falhou",
  "chat.toolCall.session.found": "{count} sessões encontradas",
  "chat.toolCall.session.idle": "Ocioso",
  "chat.toolCall.session.message": "Mensagem",
  "chat.toolCall.session.messages": "Mensagens",
  "chat.toolCall.session.more": "Há mais resultados disponíveis.",
  "chat.toolCall.session.noMessages": "Nenhuma mensagem.",
  "chat.toolCall.session.noResult": "Sem resultado",
  "chat.toolCall.session.partial": "Não foi possível pesquisar algumas fontes.",
  "chat.toolCall.session.pending": "Pendente",
  "chat.toolCall.session.queued": "Na fila",
  "chat.toolCall.session.rejected": "Rejeitado",
  "chat.toolCall.session.result": "Resultado",
  "chat.toolCall.session.running": "Em execução",
  "chat.toolCall.session.scope": "Escopo da pesquisa",
  "chat.toolCall.session.sessions": "Sessões",
  "chat.toolCall.session.stopped": "Parado",
  "chat.toolCall.session.target": "Destino",
  "chat.toolCall.session.textResult": "Resultado em texto",
  "chat.toolCall.session.timedOut": "Tempo esgotado",
  "chat.toolCall.session.unknown": "Desconhecido",
  "chat.toolCall.session.unknownSession": "Sessão desconhecida",
  "chat.toolCall.session.waitEnded": "Espera encerrada",
  "chat.toolCall.session.waitingResult": "Aguardando resultado…",
  "chat.toolCall.session.ListSessions": "Listar sessões",
  "chat.toolCall.session.ReadSession": "Ler sessão",
  "chat.toolCall.session.SendToSession": "Enviar para a sessão",
  "chat.toolCall.session.WaitSessions": "Aguardar sessões",
  "chat.toolCall.session.ListSessions.running": "Listando sessões",
  "chat.toolCall.session.ReadSession.running": "Lendo sessão",
  "chat.toolCall.session.SendToSession.running": "Enviando para a sessão",
  "chat.toolCall.session.WaitSessions.running": "Aguardando sessões",
  "chat.toolCall.session.role.user": "Usuário",
  "chat.toolCall.session.role.assistant": "Assistente",
  "chat.toolCall.session.role.system": "Sistema",
  "chat.toolCall.session.role.tool": "Ferramenta",
  "common.gotIt": "Entendi",
  "common.hoursAgo": "Há {count} h",
  "common.justNow": "Agora mesmo",
  "common.minutesAgo": "Há {count} min",
  "common.saveChanges": "Salvar alterações",
  "common.yesterday": "Ontem",
  "composer.inputPrediction.acceptHint": "Pressione Tab para aceitar",
  "conversationShare.disclosure.scope.generated": "Conteúdo gerado: arquivos, imagens e artefatos criados durante a tarefa",
  "conversationShare.disclosure.scope.tools": "Chamadas de ferramentas e seus resultados",
  "directoryBrowser.errorUnavailable": "Este diretório não está disponível.",
  "directoryBrowser.opening": "Abrindo…",
  "git.branchComparison.noCommonHistory.helpBody": "A rama atual não tem um commit base comum com {upstream}, então o Git não pode calcular uma comparação.",
  "imageEditor.arrow": "Seta",
  "imageEditor.ellipse": "Elipse",
  "imageEditor.pen": "Caneta",
  "imageEditor.rectangle": "Retângulo",
  "imageEditor.select": "Selecionar",
  "imageEditor.text": "Texto",
  "onboarding.stepDescription.agentsFile": "Revise e escolha quais instruções do AGENTS.md migrar.",
  "preview.image.actionFailed": "Não foi possível concluir esta ação. Tente novamente.",
  "preview.image.saveAndChooseApp": "Salvar e escolher um aplicativo",
  "preview.image.saveAndOpen": "Salvar e abrir",
  "resourceManager.storage.confirmDescription.config": "Incluem configurações, credenciais, memórias e arquivos do espaço de trabalho; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.devTraces": "Incluem capturas de protocolo de desenvolvimento e diagnósticos descontinuados; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.exports": "Incluem pacotes de logs exportados e anexos de feedback; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.logs": "Incluem logs do aplicativo e do agente, além de relatórios de falhas; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.modelTrajectory": "Incluem registros completos de solicitações e respostas do modelo usados pelo visualizador de trajetória; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.other": "Incluem arquivos não classificados e cópias antigas deixadas após alterar o diretório de dados; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.runtimes": "Incluem runtimes de agente, componentes do Computer Use e plugins incluídos; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.sessionStore": "Incluem o índice de tarefas, instantâneos de sessão e checkpoints; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.subagentTranscripts": "Incluem registros completos de conversas de subagentes; excluí-los não pode ser desfeito.",
  "resourceManager.storage.confirmDescription.toolOutputs": "Incluem resultados arquivados de ferramentas, saídas de comandos, caches de imagens e arquivos temporários; excluí-los não pode ser desfeito.",
  "settings.evolution.evidence": "Evidência",
  "settings.machine.unknownRemote": "Dispositivo desconhecido",
  "settings.mcp.failureAdvice.coding_plan_required": "Compre ou configure um Coding Plan para esta conta e atualize o status.",
  "settings.mcp.failureAdvice.not_authenticated": "Faça login no Quin Work e atualize o status.",
  "settings.mcp.failureAdvice.official_origin_untrusted": "Verifique a URL do servidor MCP. Use um endereço oficial confiável ou atualize a configuração do servidor e atualize o status.",
  "settings.mcpServers.import.mode.copy": "Copiar",
  "settings.mcpServers.import.mode.copy.description": "Copie a definição do servidor MCP para o Quin Work. Alterações posteriores na configuração do agente externo não serão sincronizadas automaticamente.",
  "settings.mcpServers.import.mode.symlink": "Link simbólico",
  "settings.mcpServers.import.mode.symlink.description": "Crie um link de diretório para a configuração do agente externo. O Quin Work acompanha alterações posteriores na origem, mas o servidor MCP depende de que esse caminho continue disponível.",
  "settings.mcpServers.import.modeHelp": "Ajuda do modo de importação",
  "settings.mcpServers.import.modeLabel": "Modo de importação",
  "settings.mcpServers.import.skipReason.targetExists": "Destino já existe",
  "settings.modelProvider.modelMetadata.invalid.inputFormat": "A entrada de texto é obrigatória",
  "settings.scope.deviceConnecting": "Conectando a {device}…",
  "settings.scope.deviceOffline": "{device} está offline",
  "settings.scope.localDevice": "Este computador",
  "sourceServer.restartCompletedToast": "{source} foi reiniciado e reconectado.",
  "sourceServer.restartFailedToast": "Não foi possível reiniciar {source}. Verifique o log em Dispositivos remotos e tente novamente.",
  "sourceServer.stopCompletedToast": "{source} foi parado.",
  "sourceServer.stopFailedToast": "Não foi possível parar {source}. Verifique o log em Dispositivos remotos e tente novamente.",
  "sourceServer.reinstallCompletedToast": "{source} foi reinstalado e reconectado.",
  "sourceServer.reinstallFailedToast": "Não foi possível reinstalar {source}. Verifique o log em Dispositivos remotos e tente novamente.",
  "ssh.validation.hostRequired": "O host é obrigatório",
  "ssh.validation.port": "A porta deve estar entre 1 e 65535",
  "ssh.validation.usernameRequired": "O nome de usuário é obrigatório",
  "taskList.managedWorktreeLabel": "Worktree gerenciado",
  "webRemoteControl.switchDevice": "Trocar de dispositivo",
  "webRemoteControl.unnamedDevice": "Dispositivo sem nome",
  "workspaceSidebar.manageDevice": "Gerenciar dispositivo",
  "workspaceSidebar.openProjectHint": "Abra um projeto para começar a trabalhar neste dispositivo.",
  "workspaceSidebar.reconnectProjectHint": "Reconecte para abrir projetos neste dispositivo.",
  "workspaceSidebar.recoveringAutomaticAttempt": "Reconectando automaticamente ({attempt}/{limit})",
};

export default ptBR;
