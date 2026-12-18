!include nsDialogs.nsh
!include FileFunc.nsh

!ifndef QUIN_INSTALLER_DEFAULT_LOG_PATH
  !define QUIN_INSTALLER_DEFAULT_LOG_PATH "$TEMP\Quin-installer.log"
!endif
!ifndef QUIN_INSTALLER_ELEVATED_LOG_PATH
  !define QUIN_INSTALLER_ELEVATED_LOG_PATH "$WINDIR\Logs\Quin-installer.log"
!endif
!ifndef QUIN_INSTALLER_IS_ELEVATED_INNER
  ; 修复原因：来源只在测试夹具模拟内层，正式默认恒假会让提权进程继续使用调用方 /LOG。
  ; 使用 electron-builder 同一 UAC 判据；隔离夹具仍可显式替换，不改变真正的提权流程。
  !include UAC.nsh
  !define QUIN_INSTALLER_IS_ELEVATED_INNER `${UAC_IsInnerInstance}`
!endif

!ifndef QUIN_INSTALLER_PROCESS_HELPER
  ; CR-01 修复原因：普通 NSIS 只有 APP_64/APP_ARM64（压缩包路径），没有 APP_DIR_*；
  ; 正式构建由 afterPack 落盘按架构的 helper define 文件（见 electron-builder.config.js），
  ; 编译时按目标架构 include；缺失不在此报错，宏内在真正使用处明确失败。
  ; 用 !if /FileExists 而不是 !include /NONFATAL：后者在文件缺失时会报 warning 7000，
  ; 被 `makensis -WX` 的编译门禁（Test/fixtures 冒烟用例）当成 error 挡下。
  !ifdef APP_ARM64
    !if /FileExists "${__FILEDIR__}\generated\quin-process-helper-arm64.nsh"
      !include "${__FILEDIR__}\generated\quin-process-helper-arm64.nsh"
    !endif
  !else
    !if /FileExists "${__FILEDIR__}\generated\quin-process-helper-x64.nsh"
      !include "${__FILEDIR__}\generated\quin-process-helper-x64.nsh"
    !endif
  !endif
!endif

!ifndef QUIN_INSTALL_MANIFEST_NAME
  !define QUIN_INSTALL_MANIFEST_NAME ".quin-install-manifest"
!endif

!ifndef QUIN_UNINSTALLER_LOG_PATH
  !define QUIN_UNINSTALLER_LOG_PATH "$TEMP\Quin-uninstaller.log"
!endif
!ifndef QUIN_UNINSTALLER_FUNCTION_PREFIX
  !define QUIN_UNINSTALLER_FUNCTION_PREFIX "un."
!endif

!ifdef BUILD_UNINSTALLER
  Var QuinUninstallerLogUnavailable

  ; 卸载器只在更新时删除旧文件；单独记录清理阶段，避免外层把权限/空间错误误报成应用仍在运行。
  !macro QuinReportUninstallerStage MESSAGE
    DetailPrint "Quin: ${MESSAGE}"
    Push "${MESSAGE}"
    Call ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinWriteUninstallerLog
  !macroend

  Function ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinWriteUninstallerLog
    Exch $R9
    Push $R0
    Push $R1
    Push $R2

    StrCmp $QuinUninstallerLogUnavailable "1" quinUninstallerLogDone
    ClearErrors
    FileOpen $R1 "${QUIN_UNINSTALLER_LOG_PATH}" a
    IfErrors quinUninstallerLogFailed quinUninstallerLogWrite
    quinUninstallerLogWrite:
      System::Call "kernel32::GetCurrentProcessId() i.R0"
      FileSeek $R1 0 END
      FileWrite $R1 "[pid=$R0] $R9$\r$\n"
      FileClose $R1
      Goto quinUninstallerLogDone
    quinUninstallerLogFailed:
      ; 日志不可写不应改变卸载结果，保留原始清理错误供外层处理。
      StrCpy $QuinUninstallerLogUnavailable "1"
      ClearErrors
    quinUninstallerLogDone:
      Pop $R2
      Pop $R1
      Pop $R0
      Pop $R9
  FunctionEnd

  !macro customRemoveFilesDiagnosticsStart
    !insertmacro QuinReportUninstallerStage "cleanup-started"
  !macroend

  !macro customRemoveFilesDiagnosticsComplete
    !insertmacro QuinReportUninstallerStage "cleanup-completed"
  !macroend
!endif

; 清单清理只在卸载器里执行；安装器构建里把它降级成空宏，保持同一份 include 可两用。
!ifndef BUILD_UNINSTALLER
  !macro QuinReportUninstallerStage MESSAGE
  !macroend
  !macro customRemoveFilesDiagnosticsStart
  !macroend
  !macro customRemoveFilesDiagnosticsComplete
  !macroend
!endif

  Function ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinCheckOwnedPath
    StrCpy $R3 "invalid-path"
    StrCpy $R2 0
    StrCpy $0 $R1 1
    StrCmp $0 "" quinCheckPathDone
    StrCmp $0 "\" quinCheckPathDone
    StrCpy $1 0
    StrCpy $3 ""
    quinCheckPathChar:
      StrCpy $0 $R1 1 $1
      StrCmp $0 "" quinCheckPathEndComponent
      StrCmp $0 ":" quinCheckPathDone
      StrCmp $0 "/" quinCheckPathDone
      StrCmp $0 "*" quinCheckPathDone
      StrCmp $0 "?" quinCheckPathDone
      StrCmp $0 '"' quinCheckPathDone
      StrCmp $0 "<" quinCheckPathDone
      StrCmp $0 ">" quinCheckPathDone
      StrCmp $0 "|" quinCheckPathDone
      StrCmp $0 "$\r" quinCheckPathDone
      StrCmp $0 "$\n" quinCheckPathDone
      StrCmp $0 "$\t" quinCheckPathDone
      StrCmp $0 "\" 0 quinCheckPathAdvance
    quinCheckPathEndComponent:
      StrCmp $3 "." quinCheckPathDone
      StrCmp $3 " " quinCheckPathDone
      StrCmp $3 "\" quinCheckPathDone
      StrCmp $0 "" quinCheckPathAbsolute
    quinCheckPathAdvance:
      StrCpy $3 $0
      IntOp $1 $1 + 1
      Goto quinCheckPathChar
    quinCheckPathAbsolute:
      StrCpy $0 "$INSTDIR\$R1"
      StrLen $1 $INSTDIR
      StrLen $3 $R1
      IntOp $1 $1 + $3
      IntOp $1 $1 + 1
      StrLen $3 $0
      StrCmp $1 $3 0 quinCheckPathDone
      ; GetFullPathName 会因已被删除的条目失败；用字面组件约束路径，再检查实际属性。
      ; 逐级检查实际属性，防止词法上在树内、实际却经过 junction 的路径被清理。
      ${GetRoot} $0 $2
      StrCmp $2 "" quinCheckPathDone
      StrCpy $R3 "present"
      StrCpy $4 "file"
    quinCheckPathAttributes:
      System::Call 'kernel32::GetFileAttributesW(w r0) i.r1 ?e'
      Pop $R2
      ${If} $1 == -1
        ${If} $R2 != 2
        ${AndIf} $R2 != 3
          StrCpy $R3 "unsafe-path"
          Goto quinCheckPathDone
        ${EndIf}
        ${If} $4 == "file"
          StrCpy $R3 "missing"
        ${EndIf}
      ${Else}
        IntOp $3 $1 & 0x400
        ${If} $3 != 0
          StrCpy $R3 "reparse-point"
          Goto quinCheckPathDone
        ${EndIf}
        IntOp $3 $1 & 0x10
        ${If} $4 == "file"
        ${AndIf} $3 != 0
          StrCpy $R3 "unsafe-path"
          Goto quinCheckPathDone
        ${EndIf}
      ${EndIf}
      ${GetParent} $0 $1
      StrCmp $1 "" quinCheckPathDone
      StrCmp $1 $0 quinCheckPathDone
      ; 路径根以上没有安装目录；不能把裸盘符当成当前驱动器目录读取。
      StrCmp $1 $2 quinCheckPathDone
      StrCmp $1 "$2\" quinCheckPathDone
      StrCpy $0 $1
      StrCpy $4 "directory"
      Goto quinCheckPathAttributes
    quinCheckPathDone:
  FunctionEnd

  Var QuinOwnedCleanupIsUpdate

  !macro customRemoveFiles
    ; 修复：electron-builder 的 isUpdated 会覆盖 $R9；先保存模式，随后 $R9 专用于清单解码缓冲区。
    StrCpy $QuinOwnedCleanupIsUpdate "0"
    ${if} ${isUpdated}
      StrCpy $QuinOwnedCleanupIsUpdate "1"
    ${endIf}
    ${if} $QuinOwnedCleanupIsUpdate == "0"
      SetOutPath $TEMP
    ${endIf}
    !insertmacro customRemoveFilesDiagnosticsStart
    StrCpy $R0 ""
    StrCpy $R4 "validate"
    StrCpy $R8 0
    StrCpy $R9 0
    StrCpy $R1 "${QUIN_INSTALL_MANIFEST_NAME}"
    StrCpy $R5 0
    ClearErrors
    GetFullPathName $0 "$INSTDIR"
    IfErrors quinOwnedBadManifest
    StrCmp $0 "$INSTDIR" 0 quinOwnedBadManifest
    ${GetRoot} "$INSTDIR" $0
    StrCmp $0 "" quinOwnedBadManifest
    StrCmp $0 "$INSTDIR" quinOwnedBadManifest
    StrCmp "$0\" "$INSTDIR" quinOwnedBadManifest
    StrCpy $0 $INSTDIR 1 -1
    StrCmp $0 "\" quinOwnedBadManifest
    Call ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinCheckOwnedPath
    ${If} $R3 == "missing"
      ${if} $QuinOwnedCleanupIsUpdate == "1"
        ; 仅确实缺少清单时保留历史安装的兼容行为。
        !insertmacro QuinReportUninstallerStage "cleanup-skipped reason=manifest-missing action=preserve"
        Goto quinOwnedCleanupComplete
      ${endIf}
      StrCpy $R3 "manifest-missing"
    ${EndIf}
    StrCmp $R3 "present" 0 quinOwnedCleanupFailed
    ; 两遍共用同一个只读句柄；只共享读访问，防止验证后清单被修改或替换。
    System::Call 'kernel32::CreateFileW(w "$INSTDIR\$R1", i 0x80000000, i 1, p 0, i 3, i 0, p 0) p.r0 ?e'
    Pop $R2
    ${If} $0 == -1
      Goto quinOwnedBadManifestWithError
    ${EndIf}
    StrCpy $R0 $0
    ClearErrors
    FileSeek $R0 0 END $R6
    IfErrors quinOwnedBadManifest
    IntOp $0 ${NSIS_MAX_STRLEN} * 4
    System::Alloc $0
    Pop $R8
    IntOp $0 ${NSIS_MAX_STRLEN} * 2
    System::Alloc $0
    Pop $R9
    ${If} $R8 == 0
    ${OrIf} $R9 == 0
      Goto quinOwnedBadManifest
    ${EndIf}
    StrCpy $R5 ""
    StrCpy $R7 0

    ; 修复：旧更新边读边删并跳过坏条目，可能带着部分清理的旧版本继续安装。
    ; 两种模式都完整校验后才删除；只有普通卸载会再移除空目录和卸载元数据。
    quinOwnedPass:
      ClearErrors
      FileSeek $R0 0 SET
      IfErrors quinOwnedBadManifest
    quinOwnedRead:
      ClearErrors
      FileSeek $R0 0 CUR $5
      IfErrors quinOwnedBadManifest
      FileRead $R0 $R1
      IfErrors quinOwnedEndPass
      FileSeek $R0 0 CUR $6
      IfErrors quinOwnedBadManifest
      ; FileRead 按系统代码页解码，只用它定位行尾，再按打包约定解码原始 UTF-8 字节。
      IntOp $6 $6 - $5
      IntOp $0 ${NSIS_MAX_STRLEN} * 4
      ${If} $6 < 3
      ${OrIf} $6 > $0
        Goto quinOwnedBadManifest
      ${EndIf}
      FileSeek $R0 $5 SET
      IfErrors quinOwnedBadManifest
      System::Call 'kernel32::ReadFile(p R0, p R8, i r6, *i .r5, p 0) i.r0'
      StrCmp $0 0 quinOwnedBadManifest
      StrCmp $5 $6 0 quinOwnedBadManifest
      IntOp $0 ${NSIS_MAX_STRLEN} - 1
      System::Call 'kernel32::MultiByteToWideChar(i 65001, i 8, p R8, i r6, p R9, i r0) i.r5'
      StrCmp $5 0 quinOwnedBadManifest
      IntOp $6 $5 * 2
      IntOp $6 $R9 + $6
      System::Call '*$6(&i2 0)'
      System::Call '*$R9(&w${NSIS_MAX_STRLEN} .R1)'
      StrLen $0 $R1
      StrCmp $0 $5 0 quinOwnedBadManifest
      StrCpy $0 $R1 2 -2
      StrCmp $0 "$\r$\n" 0 quinOwnedBadManifest
      StrCpy $R1 $R1 -2
      Call ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinCheckOwnedPath
      StrCmp $R3 "present" quinOwnedChecked
      StrCmp $R3 "missing" 0 quinOwnedCleanupFailed
    quinOwnedChecked:
      StrCmp $R1 "${APP_EXECUTABLE_FILENAME}" 0 +2
      StrCpy $R5 "1"
      ; 卸载入口和清单留到最后；受管文件失败时用户可以重试。
      StrCmp $R1 "${UNINSTALL_FILENAME}" quinOwnedRead
      StrCmp $R1 "${QUIN_INSTALL_MANIFEST_NAME}" quinOwnedRead
      StrCmp $R4 "validate" quinOwnedRead
      StrCmp $R4 "prune" quinOwnedPrune
      StrCmp $R3 "missing" quinOwnedRead
      !insertmacro QuinReportUninstallerStage "cleanup-file path=$R1"
      ${if} $QuinOwnedCleanupIsUpdate == "1"
        ; 条目已拒绝通配符；保留更新时 NSIS 对只读受管文件的删除行为。
        ClearErrors
        Delete "$INSTDIR\$R1"
        IfErrors 0 quinOwnedRead
        System::Call 'kernel32::GetLastError() i.R2'
        Goto quinOwnedDeleteFailed
      ${endIf}
      System::Call 'kernel32::DeleteFileW(w "$INSTDIR\$R1") i.r0 ?e'
      Pop $R2
      StrCmp $0 0 quinOwnedDeleteFailed
      Goto quinOwnedRead
    quinOwnedPrune:
      StrCpy $0 "$INSTDIR\$R1"
    quinOwnedPruneParent:
      ${GetParent} $0 $1
      StrCmp $1 "" quinOwnedRead
      StrCmp $1 "$INSTDIR" quinOwnedRead
      RMDir "$1"
      StrCpy $0 $1
      Goto quinOwnedPruneParent
    quinOwnedEndPass:
      ClearErrors
      FileSeek $R0 0 CUR $0
      IfErrors quinOwnedBadManifest
      StrCmp $0 $R6 0 quinOwnedBadManifest
      ${If} $R4 == "validate"
        StrCmp $R5 "1" 0 quinOwnedBadManifest
        ${if} $QuinOwnedCleanupIsUpdate == "1"
          StrCpy $R4 "delete"
          Goto quinOwnedPass
        ${endIf}
        Goto quinOwnedArtifact
      ${ElseIf} $R4 == "delete"
        ${if} $QuinOwnedCleanupIsUpdate == "0"
          StrCpy $R4 "prune"
          Goto quinOwnedPass
        ${endIf}
      ${EndIf}
      FileClose $R0
      StrCpy $R0 ""
      System::Free $R8
      System::Free $R9
      StrCpy $R8 0
      StrCpy $R9 0
      StrCpy $R5 0
      ${if} $QuinOwnedCleanupIsUpdate == "1"
        Goto quinOwnedCleanupComplete
      ${endIf}

      ; 这些名称由 NSIS 在打包清单生成后写入安装树，不扫描其余内容。
    quinOwnedArtifact:
      ${Select} $R7
        ${Case} 0
          StrCpy $R1 "uninstallerIcon.ico"
        ${Case} 1
          StrCpy $R1 "resources\elevate.exe"
        ${Case} 2
          StrCpy $R1 "${QUIN_INSTALL_MANIFEST_NAME}"
        ${Case} 3
          StrCpy $R1 "${UNINSTALL_FILENAME}"
        ${Default}
          ${If} $R4 == "validate"
            StrCpy $R7 0
            StrCpy $R4 "delete"
            Goto quinOwnedPass
          ${EndIf}
          Goto quinOwnedCleanupDone
      ${EndSelect}
      Call ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinCheckOwnedPath
      StrCmp $R3 "missing" quinOwnedNextArtifact
      StrCmp $R3 "present" 0 quinOwnedCleanupFailed
      StrCmp $R4 "validate" quinOwnedNextArtifact
      ${If} $R7 == 2
        ; 卸载器自身可能仍被占用；先备份小型清单，失败时保留原卸载入口可重试。
        InitPluginsDir
        System::Call 'kernel32::CopyFileW(w "$INSTDIR\$R1", w "$PLUGINSDIR\$R1", i 1) i.r0 ?e'
        Pop $R2
        ${If} $0 == 0
          StrCpy $R3 "manifest-copy-failed"
          Goto quinOwnedCleanupFailed
        ${EndIf}
      ${EndIf}
      System::Call 'kernel32::DeleteFileW(w "$INSTDIR\$R1") i.r0 ?e'
      Pop $R2
      StrCmp $0 0 quinOwnedDeleteFailed
      ${If} $R7 == 2
        StrCpy $R5 1
      ${EndIf}
    quinOwnedNextArtifact:
      ${If} $R4 != "validate"
      ${AndIf} $R7 == 1
        ; 只有已通过文件/父路径检查才尝试移除该目录；非空属于正常情况。
        RMDir "$INSTDIR\resources"
      ${EndIf}
      IntOp $R7 $R7 + 1
      Goto quinOwnedArtifact
    quinOwnedDeleteFailed:
      StrCpy $R3 "delete-failed"
      Goto quinOwnedCleanupFailed
    quinOwnedBadManifest:
      StrCpy $R2 0
    quinOwnedBadManifestWithError:
      StrCpy $R3 "invalid-manifest"
    quinOwnedCleanupFailed:
      ${if} $QuinOwnedCleanupIsUpdate == "1"
      ${andIf} $R4 == "validate"
        StrCpy $R3 "invalid-manifest"
      ${endIf}
      ${If} $R0 != ""
        FileClose $R0
      ${EndIf}
      ${If} $R8 != 0
        System::Free $R8
      ${EndIf}
      ${If} $R9 != 0
        System::Free $R9
      ${EndIf}
      !insertmacro QuinReportUninstallerStage "cleanup-failed reason=$R3 path=$R1 win32-error=$R2"
      ${If} $R4 == "prune"
      ${AndIf} $R5 == 1
        ; 保留失败路径的诊断；仅在原路径仍安全且缺失时恢复清单。
        Push $R1
        Push $R2
        Push $R3
        StrCpy $R1 "${QUIN_INSTALL_MANIFEST_NAME}"
        Call ${QUIN_UNINSTALLER_FUNCTION_PREFIX}QuinCheckOwnedPath
        ${If} $R3 == "missing"
          System::Call 'kernel32::CopyFileW(w "$PLUGINSDIR\$R1", w "$INSTDIR\$R1", i 1) i.r0 ?e'
          Pop $R2
          ${If} $0 == 0
            !insertmacro QuinReportUninstallerStage "cleanup-manifest-restore-failed win32-error=$R2"
          ${EndIf}
        ${ElseIf} $R3 != "present"
          !insertmacro QuinReportUninstallerStage "cleanup-manifest-restore-failed reason=$R3"
        ${EndIf}
        Pop $R3
        Pop $R2
        Pop $R1
      ${EndIf}
      SetErrorLevel 2
      ${If} $LANGUAGE == 2052
        Abort "无法安全卸载 Quin：$R1（$R3，Win32 错误 $R2）"
      ${Else}
        Abort "Quin could not uninstall safely: $R1 ($R3, Win32 error $R2)"
      ${EndIf}
    quinOwnedCleanupDone:
      RMDir "$INSTDIR"
    quinOwnedCleanupComplete:
      ClearErrors
      !insertmacro customRemoveFilesDiagnosticsComplete
  !macroend

!ifndef BUILD_UNINSTALLER
  Var QuinInstallerLogPath
  Var QuinInstallerLogUnavailable
  Var QuinInstallerProcessRole
  Var QuinUninstallerDetailsUnavailable
  Var QuinPreviousUninstallerSupportsManifest

  ; 详情面板和文件日志共用同一条阶段事件，避免静默安装丢失关键上下文。
  !macro QuinReportInstallerStage MESSAGE
    SetDetailsPrint listonly
    DetailPrint "Quin: ${MESSAGE}"
    Push "${MESSAGE}"
    Call QuinWriteInstallerLog
  !macroend

  Function QuinWriteInstallerLog
    Exch $R9
    Push $R0
    Push $R1
    Push $R2

    StrCmp $QuinInstallerLogPath "" quinInstallerLogDone
    StrCmp $QuinInstallerLogUnavailable "1" quinInstallerLogDone
    StrCpy $R2 0
    quinInstallerLogOpen:
      ClearErrors
      FileOpen $R1 $QuinInstallerLogPath a
      IfErrors quinInstallerLogRetry quinInstallerLogWrite
    quinInstallerLogRetry:
      IntOp $R2 $R2 + 1
      IntCmp $R2 3 quinInstallerLogFailed quinInstallerLogWait quinInstallerLogFailed
    quinInstallerLogWait:
      Sleep 50
      Goto quinInstallerLogOpen
    quinInstallerLogWrite:
      System::Call "kernel32::GetCurrentProcessId() i.R0"
      FileSeek $R1 0 END
      FileWrite $R1 "[pid=$R0] $R9$\r$\n"
      FileClose $R1
      Goto quinInstallerLogDone
    quinInstallerLogFailed:
      StrCpy $QuinInstallerLogUnavailable "1"
      ClearErrors
    quinInstallerLogDone:
      Pop $R2
      Pop $R1
      Pop $R0
      Pop $R9
  FunctionEnd

  Function QuinResetUninstallerLog
    StrCpy $QuinUninstallerDetailsUnavailable ""
    ClearErrors
    FileOpen $R0 "${QUIN_UNINSTALLER_LOG_PATH}" w
    IfErrors quinUninstallerDetailsResetFailed quinUninstallerDetailsResetSucceeded
    quinUninstallerDetailsResetSucceeded:
      FileClose $R0
      Goto quinUninstallerDetailsResetDone
    quinUninstallerDetailsResetFailed:
      ; 外层详情不能读取旧卸载器日志时仍继续安装，文件日志和退出码仍是最终依据。
      StrCpy $QuinUninstallerDetailsUnavailable "1"
      ClearErrors
    quinUninstallerDetailsResetDone:
  FunctionEnd

  Function QuinShowUninstallerCleanupDetails
    Push $R0
    Push $R1
    Push $R2

    StrCmp $QuinUninstallerDetailsUnavailable "1" quinShowUninstallerDetailsDone
    ClearErrors
    FileOpen $R0 "${QUIN_UNINSTALLER_LOG_PATH}" r
    IfErrors quinShowUninstallerDetailsDone
    quinShowUninstallerDetailsRead:
      ClearErrors
      FileRead $R0 $R1
      IfErrors quinShowUninstallerDetailsClose
      StrCmp $R1 "" quinShowUninstallerDetailsRead
      SetDetailsPrint listonly
      DetailPrint "Quin: cleanup-log $R1"
      Goto quinShowUninstallerDetailsRead
    quinShowUninstallerDetailsClose:
      FileClose $R0
    quinShowUninstallerDetailsDone:
      Pop $R2
      Pop $R1
      Pop $R0
  FunctionEnd

  !macro preInit
    Call QuinInitializeInstallerLog
  !macroend

  !macro customInit
    IfSilent quinInstallerInitSilent quinInstallerInitInteractive
    quinInstallerInitSilent:
      !insertmacro QuinReportInstallerStage "installer-initialized mode=silent"
      Goto quinInstallerInitDone
    quinInstallerInitInteractive:
      !insertmacro QuinReportInstallerStage "installer-initialized mode=interactive"
    quinInstallerInitDone:
  !macroend

  ; 这些宏由打包时的 electron-builder installSection.nsh 补丁按安装顺序调用。
  ; 只有阶段 marker 写入详情和日志，解压文件明细由 NSIS 的 File 命令在 listonly 模式输出。
  !macro customInstallSectionStarted
    !insertmacro QuinReportInstallerStage "install-started"
  !macroend

  !macro customInstallCleanupStarted
    Call QuinResetUninstallerLog
    !insertmacro QuinReportInstallerStage "cleanup-started"
  !macroend

  !macro customInstallCleanupCompleted
    !insertmacro QuinReportInstallerStage "cleanup-completed"
    Call QuinShowUninstallerCleanupDetails
  !macroend

  !macro customInstallExtractStarted
    !insertmacro QuinReportInstallerStage "extract-started"
  !macroend

  !macro customInstallExtractCompleted
    !insertmacro QuinReportInstallerStage "extract-completed"
  !macroend

  !macro customInstallShortcutsStarted
    !insertmacro QuinReportInstallerStage "shortcuts-started"
  !macroend

  !macro customInstallShortcutsCompleted
    !insertmacro QuinReportInstallerStage "shortcuts-completed"
  !macroend

  Function QuinDetectPreviousUninstallerCapabilities
    StrCpy $QuinPreviousUninstallerSupportsManifest "0"
    ; manifest 是卸载器能力标记：存在即表示旧卸载器会按清单选择性删除。
    IfFileExists "$INSTDIR\${QUIN_INSTALL_MANIFEST_NAME}" 0 quinPreviousUninstallerCapabilityCheckNested
      StrCpy $QuinPreviousUninstallerSupportsManifest "1"
      Return

    quinPreviousUninstallerCapabilityCheckNested:
      ; assisted installer 的目录页会在后续 instfilesPre 才补上 APP_FILENAME 子目录，提前兼容两种形态。
      IfFileExists "$INSTDIR\${APP_FILENAME}\${QUIN_INSTALL_MANIFEST_NAME}" 0 quinPreviousUninstallerCapabilityDone
        StrCpy $QuinPreviousUninstallerSupportsManifest "1"

    quinPreviousUninstallerCapabilityDone:
  FunctionEnd

  !macro QuinCleanupErrorMessage CHINESE ENGLISH
    ${If} $LANGUAGE == 2052
      MessageBox MB_OK|MB_ICONSTOP "${CHINESE}" /SD IDOK
    ${Else}
      MessageBox MB_OK|MB_ICONSTOP "${ENGLISH}" /SD IDOK
    ${EndIf}
  !macroend

  Var QuinCleanupSource
  Var QuinCleanupBackup
  Var QuinCleanupMode
  Var QuinCleanupFailed
  Var QuinCleanupManifest
  Var QuinCleanupManifestHasSelf

  ; 修复原因：PowerShell 或 Add-Type 被禁用时不能阻断已退出应用的更新；随包 helper 按路径验证句柄。
  !macro QuinStopPreviousInstallProcesses
    InitPluginsDir
    SetOutPath "$PLUGINSDIR"
    ; CR-01 修复原因：普通 NSIS 只有 APP_64/APP_ARM64（压缩包路径），没有 APP_DIR_*；
    ; helper 来源由文件顶层的生成 define 提供，缺失在此明确失败，不得回退压缩包宏。
    !ifndef QUIN_INSTALLER_PROCESS_HELPER
      !error "Installer process helper requires QUIN_INSTALLER_PROCESS_HELPER or generated define"
    !endif
    File /oname=quin-installer-process-helper.exe "${QUIN_INSTALLER_PROCESS_HELPER}"
    nsExec::ExecToStack /TIMEOUT=30000 `"$PLUGINSDIR\quin-installer-process-helper.exe" "$installationDir\${APP_EXECUTABLE_FILENAME}"`
    Pop $R1
    Pop $R2
    StrCmp $R1 "0" quinPreviousProcessesStopped
    !insertmacro QuinReportInstallerStage "process-cleanup-failed exit-code=$R1 install-dir=$installationDir details=$R2"
    !insertmacro QuinCleanupErrorMessage "无法验证或关闭旧版本进程，安装已停止。请关闭 Quin 后重试。进程信息：$R2" "Cannot verify or close previous-version processes. Setup stopped. Close Quin and retry. Process details: $R2"
    SetErrorLevel 2
    Quit
    quinPreviousProcessesStopped:
      !insertmacro QuinReportInstallerStage "process-cleanup-completed install-dir=$installationDir details=$R2"
  !macroend

  ; 旧卸载器已删除的文件不会自行恢复。新安装器在调用旧代码前尽力保存受管文件，
  ; 只有完整备份才能用于清理失败后的恢复；备份失败不阻断安装。
  ; 自定义 include 先于 common.nsh；延迟展开，确保卸载器名称已定义，避免正式打包 warning 6000。
  !macro QuinDefineCleanupSnapshot
  Function QuinCleanupSnapshot
    Push $R0
    Push $R1
    Push $R2
    Push $R3
    Push $R4
    Push $R5
    Push $0
    Push $1
    Push $2
    Push $3
    Push $4
    StrCpy $4 0
    StrCpy $R5 ""
    StrCpy $QuinCleanupFailed "0"
    StrCmp $QuinCleanupMode "restore" quinSnapshotRead
    StrCpy $QuinCleanupBackup ""
    StrCpy $QuinCleanupManifestHasSelf "0"
    IfFileExists "$QuinCleanupSource\${QUIN_INSTALL_MANIFEST_NAME}" 0 quinSnapshotDone
    ${GetParent} $QuinCleanupSource $R0
    ClearErrors
    GetTempFileName $QuinCleanupBackup $R0
    IfErrors quinSnapshotFailed
    Delete "$QuinCleanupBackup"
    CreateDirectory "$QuinCleanupBackup"
    IfErrors quinSnapshotFailed
    System::Call 'kernel32::CopyFileW(w "$QuinCleanupSource\${QUIN_INSTALL_MANIFEST_NAME}", w "$QuinCleanupBackup\${QUIN_INSTALL_MANIFEST_NAME}", i 1) i.R3 ?e'
    Pop $R4
    StrCmp $R3 "0" quinSnapshotFailed
    GetTempFileName $QuinCleanupManifest "$QuinCleanupBackup"
    IfErrors quinSnapshotFailed
    FileOpen $R5 "$QuinCleanupManifest" w
    IfErrors quinSnapshotFailed
    IntOp $0 ${NSIS_MAX_STRLEN} * 4
    System::Alloc $0
    Pop $4
    StrCmp $4 0 quinSnapshotFailed

    quinSnapshotRead:
      StrCmp $QuinCleanupBackup "" quinSnapshotDone
      ClearErrors
      FileOpen $R0 "$QuinCleanupBackup\${QUIN_INSTALL_MANIFEST_NAME}" r
      IfErrors quinSnapshotFailed
      FileSeek $R0 0 END $3
      IfErrors quinSnapshotFailedClose
      FileSeek $R0 0 SET
      IfErrors quinSnapshotFailedClose
    quinSnapshotNext:
      ClearErrors
      FileSeek $R0 0 CUR $1
      IfErrors quinSnapshotFailedClose
      FileRead $R0 $R1
      IfErrors quinSnapshotEof
      ; 兼容旧清单时只移除自引用，不能补齐坏行或按系统代码页改写 UTF-8 文件名。
      StrCpy $R2 $R1 2 -2
      StrCmp $R2 "$\r$\n" 0 quinSnapshotFailedClose
      StrCpy $R1 $R1 -2
      StrCmp $R1 "" quinSnapshotFailedClose
      StrCmp $QuinCleanupMode "restore" quinSnapshotValidateEntry
      StrCmp $R1 "${QUIN_INSTALL_MANIFEST_NAME}" quinSnapshotSelfEntry
      FileSeek $R0 0 CUR $2
      IfErrors quinSnapshotFailedClose
      IntOp $2 $2 - $1
      IntOp $0 ${NSIS_MAX_STRLEN} * 4
      ${If} $2 < 3
      ${OrIf} $2 > $0
        Goto quinSnapshotFailedClose
      ${EndIf}
      FileSeek $R0 $1 SET
      IfErrors quinSnapshotFailedClose
      System::Call 'kernel32::ReadFile(p R0, p r4, i r2, *i .r1, p 0) i.r0'
      StrCmp $0 0 quinSnapshotFailedClose
      StrCmp $1 $2 0 quinSnapshotFailedClose
      System::Call 'kernel32::WriteFile(p R5, p r4, i r2, *i .r1, p 0) i.r0'
      StrCmp $0 0 quinSnapshotFailedClose
      StrCmp $1 $2 0 quinSnapshotFailedClose
      Goto quinSnapshotValidateEntry
    quinSnapshotEof:
      ClearErrors
      FileSeek $R0 0 CUR $0
      IfErrors quinSnapshotFailedClose
      StrCmp $0 $3 quinSnapshotClose quinSnapshotFailedClose
    quinSnapshotSelfEntry:
      StrCpy $QuinCleanupManifestHasSelf "1"
      Goto quinSnapshotNext
    quinSnapshotFailedClose:
      StrCpy $QuinCleanupFailed "1"
      Goto quinSnapshotClose
    quinSnapshotValidateEntry:
      ; 只接受清单中规范的相对路径，拒绝越界、通配符和卸载器自身。
      StrCpy $R2 $R1 1
      StrCmp $R2 "\" quinSnapshotNext
      StrCmp $R2 "/" quinSnapshotNext
      StrCpy $R2 $R1 2
      StrCmp $R2 ".." quinSnapshotNext
      StrCmp $R1 "${UNINSTALL_FILENAME}" quinSnapshotNext
      ; 清单已在循环前单独备份；自引用时再次排他复制会因目标存在而中止更新。
      StrCmp $R1 "${QUIN_INSTALL_MANIFEST_NAME}" quinSnapshotNext
      ; Windows NSIS 对已删除的目标返回空路径；恢复时校验仍存在的备份，不能跳过待补回文件。
      StrCpy $R3 "$QuinCleanupSource"
      StrCmp $QuinCleanupMode "restore" 0 +2
        StrCpy $R3 "$QuinCleanupBackup"
      GetFullPathName $R2 "$R3\$R1"
      StrCmp $R2 "$R3\$R1" 0 quinSnapshotNext
      StrCpy $R2 0
    quinSnapshotValidate:
      StrCpy $R3 $R1 1 $R2
      StrCmp $R3 "" quinSnapshotCopy
      StrCmp $R3 "*" quinSnapshotInvalidPath
      StrCmp $R3 "?" quinSnapshotInvalidPath
      StrCmp $R3 ":" quinSnapshotInvalidPath
      IntOp $R2 $R2 + 1
      Goto quinSnapshotValidate
    quinSnapshotInvalidPath:
      StrCpy $QuinCleanupFailed "1"
      Goto quinSnapshotClose
    quinSnapshotCopy:
      StrCmp $QuinCleanupMode "restore" quinSnapshotRestore
      IfFileExists "$QuinCleanupSource\$R1" 0 quinSnapshotNext
      ${GetParent} "$QuinCleanupBackup\$R1" $R2
      CreateDirectory "$R2"
      System::Call 'kernel32::CopyFileW(w "$QuinCleanupSource\$R1", w "$QuinCleanupBackup\$R1", i 1) i.R3 ?e'
      Pop $R4
      Goto quinSnapshotCopyResult
    quinSnapshotRestore:
      IfFileExists "$QuinCleanupBackup\$R1" 0 quinSnapshotNext
      IfFileExists "$QuinCleanupSource\$R1" 0 quinSnapshotRestoreMissing
      ; 同名目录不能充当恢复后的文件，否则会误报已恢复主程序。
      System::Call 'kernel32::GetFileAttributesW(w "$QuinCleanupSource\$R1") i.R3'
      IntOp $R3 $R3 & 0x10
      StrCmp $R3 0 quinSnapshotNext
      StrCpy $QuinCleanupFailed "1"
      Goto quinSnapshotNext
    quinSnapshotRestoreMissing:
      ${GetParent} "$QuinCleanupSource\$R1" $R2
      CreateDirectory "$R2"
      System::Call 'kernel32::CopyFileW(w "$QuinCleanupBackup\$R1", w "$QuinCleanupSource\$R1", i 1) i.R3 ?e'
      Pop $R4
    quinSnapshotCopyResult:
      ; System 的 ?e 在 CopyFileW 返回时保存 Win32 错误，避免插件后续调用覆盖 GetLastError。
      StrCmp $R3 "0" 0 quinSnapshotNext
      !insertmacro QuinReportInstallerStage "cleanup-$QuinCleanupMode-file-failed path=$R1 win32-error=$R4"
      StrCpy $QuinCleanupFailed "1"
      StrCmp $QuinCleanupMode "restore" quinSnapshotNext
    quinSnapshotClose:
      FileClose $R0
      StrCmp $QuinCleanupMode "restore" quinSnapshotRestoreManifest
      FileClose $R5
      StrCpy $R5 ""
      StrCmp $QuinCleanupFailed "1" quinSnapshotDone
      StrCmp $QuinCleanupManifestHasSelf "1" 0 quinSnapshotDone
      ; 旧卸载器也会删除打开中的清单。完整备份后，仅原子移除自引用项供旧代码读取。
      System::Call 'kernel32::MoveFileExW(w "$QuinCleanupManifest", w "$QuinCleanupSource\${QUIN_INSTALL_MANIFEST_NAME}", i 9) i.R3 ?e'
      Pop $R4
      StrCmp $R3 "0" quinSnapshotFailed quinSnapshotDone
    quinSnapshotRestoreManifest:
      ; 旧清单可能仍存在但已去掉自引用；失败回滚须恢复原始字节，而非仅补不存在的文件。
      System::Call 'kernel32::CopyFileW(w "$QuinCleanupBackup\${QUIN_INSTALL_MANIFEST_NAME}", w "$QuinCleanupSource\${QUIN_INSTALL_MANIFEST_NAME}", i 0) i.R3 ?e'
      Pop $R4
      StrCmp $R3 "0" quinSnapshotFailed quinSnapshotDone
    quinSnapshotFailed:
      StrCpy $QuinCleanupFailed "1"
    quinSnapshotDone:
      StrCmp $R5 "" +2
        FileClose $R5
      StrCmp $4 0 +2
        System::Free $4
      !insertmacro QuinReportInstallerStage "cleanup-$QuinCleanupMode-completed failed=$QuinCleanupFailed backup=$QuinCleanupBackup"
      Pop $4
      Pop $3
      Pop $2
      Pop $1
      Pop $0
      Pop $R5
      Pop $R4
      Pop $R3
      Pop $R2
      Pop $R1
      Pop $R0
  FunctionEnd
  !macroend

  !macro customOldUninstallPrepare
    StrCpy $QuinCleanupSource "$installationDir"
    !insertmacro QuinStopPreviousInstallProcesses
    StrCpy $QuinCleanupMode "backup"
    Call QuinCleanupSnapshot
    ${If} $QuinCleanupFailed == "1"
      ; 修复原因：备份是可选保护；失败时弃用半份备份，避免旧卸载失败后误用它恢复。
      !insertmacro QuinReportInstallerStage "cleanup-backup-skipped path=$QuinCleanupBackup"
      StrCmp $QuinCleanupBackup "" quinPreviousBackupCleanupDone
      ClearErrors
      RMDir /r "$QuinCleanupBackup"
      IfErrors quinPreviousBackupCleanupFailed
      Goto quinPreviousBackupCleanupDone
      quinPreviousBackupCleanupFailed:
        !insertmacro QuinReportInstallerStage "cleanup-backup-delete-failed path=$QuinCleanupBackup"
      quinPreviousBackupCleanupDone:
      StrCpy $QuinCleanupBackup ""
    ${EndIf}
  !macroend

  !macro customOldUninstallRetryFailed
    ; 上游把任意卸载非零都显示成应用未关闭；实际进程检查仍由 CHECK_APP_RUNNING 负责。
    ; 备份失败被弃用后没有可恢复的完整备份；提示必须与能否恢复一致，不能在无备份时承诺恢复。
    StrCmp $QuinCleanupBackup "" quinRetryExhaustedNoBackup
    !insertmacro QuinReportInstallerStage "cleanup-retries-exhausted exit-code=$R0 recoverable=1"
    ${If} $LANGUAGE == 2052
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "旧版本清理失败（错误码 $R0）。请排除文件占用或权限问题后重试，或取消以恢复旧版本。日志：$QuinInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${Else}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Previous version cleanup failed (exit code $R0). Resolve file locks or permissions and retry, or cancel to restore the previous version. Log: $QuinInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${EndIf}
    Goto quinRetryExhaustedDone
    quinRetryExhaustedNoBackup:
    !insertmacro QuinReportInstallerStage "cleanup-retries-exhausted exit-code=$R0 recoverable=0"
    ${If} $LANGUAGE == 2052
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "旧版本清理失败（错误码 $R0）。本次更新没有完整备份：排除占用后可重试，取消将退出安装且无法自动恢复旧版本文件。日志：$QuinInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${Else}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Previous version cleanup failed (exit code $R0). No complete backup exists for this update: retry after resolving file locks, or cancel to exit setup without automatic restore. Log: $QuinInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${EndIf}
    quinRetryExhaustedDone:
  !macroend

  Function QuinFinishOldUninstall
    ${If} $R0 != 0
      ; 修复原因：没有完整备份时不能用半份文件恢复，旧卸载失败仍由原流程报告。
      StrCmp $QuinCleanupBackup "" quinFinishOldUninstallDone
      StrCpy $QuinCleanupMode "restore"
      Call QuinCleanupSnapshot
      ${If} $QuinCleanupFailed == "1"
        !insertmacro QuinCleanupErrorMessage "旧版本文件恢复失败，备份已保留：$QuinCleanupBackup。详细日志：$QuinInstallerLogPath" "Cannot restore the previous version. Backup retained: $QuinCleanupBackup. Log: $QuinInstallerLogPath"
        Return
      ${EndIf}
    ${EndIf}
    StrCmp $QuinCleanupBackup "" quinFinishOldUninstallDone
    ClearErrors
    RMDir /r "$QuinCleanupBackup"
    IfErrors quinFinishOldUninstallBackupDeleteFailed
    StrCpy $QuinCleanupBackup ""
    Goto quinFinishOldUninstallDone
    quinFinishOldUninstallBackupDeleteFailed:
      ; 修复原因：备份清理故障不影响旧卸载结果及后续新版本安装，只保留路径供排查。
      !insertmacro QuinReportInstallerStage "cleanup-backup-delete-failed path=$QuinCleanupBackup"
    quinFinishOldUninstallDone:
  FunctionEnd

  !macro customUnInstallCheck
    Call QuinFinishOldUninstall
    ; handleUninstallResult 会把旧卸载器的退出码放在 $R0；失败时显示清理诊断，
    ; 不再复用 appCannotBeClosed（该文案只适用于进程占用）。
    ${if} $R0 != 0
      ; 修复原因：静默自动更新无人值守，未设置 /SD 的模态框会一直等待用户点击，
      ; 使明确的退出码无法返回 electron-updater。静默时自动采用 IDOK，交互时仍显示提示。
      SetDetailsPrint listonly
      DetailPrint "Quin: cleanup-failed exit-code=$R0"
      Call QuinShowUninstallerCleanupDetails
      ; 最终错误也沿用安装器语言，避免英文 Retry/Cancel 之后固定切回中文。
      !insertmacro QuinCleanupErrorMessage "旧版本清理失败（错误码 $R0）。可能是文件被占用、权限不足或磁盘空间不足。详细日志：${QUIN_UNINSTALLER_LOG_PATH}" "Previous version cleanup failed (exit code $R0). Files may be in use, permissions may be insufficient, or disk space may be low. Log: ${QUIN_UNINSTALLER_LOG_PATH}"
      SetErrorLevel 2
      Quit
    ${endif}
  !macroend

  !macro customUnInstallCheckCurrentUser
    ; per-machine 安装切换到 HKCU 旧版本时，electron-builder 会走另一条 hook；
    ; 复用同一诊断，避免同一个清理失败因注册表根键不同又退回默认文案。
    !insertmacro customUnInstallCheck
  !macroend
!endif

!define QUIN_INSTALL_DIR_BACK_BUTTON_WIDTH 180

!macro customHeader
  !ifndef BUILD_UNINSTALLER
    !insertmacro QuinDefineCleanupSnapshot
    ; 修复原因：异步生成的 header 可能先 include 本文件，再注册 UAC 插件目录。
    ; 在 customHeader 展开函数，确保插件已注册；preInit 仍调用同一函数和真实 UAC 判据。
    Function QuinInitializeInstallerLog
      Push $R0
      Push $R1
      Push $R2
      StrCpy $QuinInstallerLogUnavailable ""
      ${If} ${QUIN_INSTALLER_IS_ELEVATED_INNER}
        StrCpy $QuinInstallerProcessRole "elevated-inner"
        StrCpy $QuinInstallerLogPath "${QUIN_INSTALLER_ELEVATED_LOG_PATH}"
      ${Else}
        StrCpy $QuinInstallerProcessRole "outer"
        StrCpy $R0 $CMDLINE
        ClearErrors
        ${GetOptions} $R0 "/LOG=" $R1
        IfErrors quinInstallerLogUseDefault
        StrCmp $R1 "" quinInstallerLogUseDefault
        StrCpy $QuinInstallerLogPath $R1
        Goto quinInstallerLogPathReady
        quinInstallerLogUseDefault:
          StrCpy $QuinInstallerLogPath "${QUIN_INSTALLER_DEFAULT_LOG_PATH}"
        quinInstallerLogPathReady:
          ${GetParent} $QuinInstallerLogPath $R2
          StrCmp $R2 "" quinInstallerLogInitialized
          CreateDirectory "$R2"
      ${EndIf}
      quinInstallerLogInitialized:
        !insertmacro QuinReportInstallerStage "installer-process-started role=$QuinInstallerProcessRole"
      Pop $R2
      Pop $R1
      Pop $R0
    FunctionEnd

    ; 修复原因：electron-builder 的 common.nsh 先设置 ShowInstDetails nevershow；
    ; hide 在该模板组合下仍可能留下空白列表且没有可展开入口，因此直接常显阶段详情。
    ShowInstDetails show
    !ifdef allowToChangeInstallationDirectory
      ; 修复原因：electron-builder 已在 assistedInstaller.nsh 中用该开关生成安装目录页面，
      ; 但 installUtil.nsh 随后还会用它禁止无 --updated 的手动覆盖保留快捷方式，导致旧卸载器
      ; 调用 UninstShortcut 注销开始菜单固定项。页面生成后撤掉开关，让自动更新和手动覆盖
      ; 在同一安装目录覆盖时都通过 KeepShortcuts 保留同一个 .lnk。
      !undef allowToChangeInstallationDirectory
    !endif
  !endif
!macroend

!ifndef BUILD_UNINSTALLER
  ; 修复原因：electron-builder 会先编译卸载器，但快捷方式目标读取只在安装更新流程中调用。
  ; 若把函数带入卸载器，NSIS 会产生 6010 未引用告警，并在 /WX 下直接中断 Windows CI。
  Function QuinReadShortcutTarget
    Exch $R9
    Push $R1
    Push $R2

    StrCpy $R2 ""
    System::Call 'Kernel32::SetEnvironmentVariableW(w "QUIN_SHORTCUT_PATH", w "$R9") i.R1'
    StrCmp $R1 "0" quinReadShortcutTargetDone 0

    nsExec::ExecToStack /TIMEOUT=5000 `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "[Console]::Out.Write(([Activator]::CreateInstance([type]::GetTypeFromProgID('WScript.Shell'))).CreateShortcut([Environment]::GetEnvironmentVariable('QUIN_SHORTCUT_PATH')).TargetPath)"`
    Pop $R1
    Pop $R2
    StrCmp $R1 "0" quinReadShortcutTargetDone 0
    StrCpy $R2 ""

    quinReadShortcutTargetDone:
      System::Call 'Kernel32::SetEnvironmentVariableW(w "QUIN_SHORTCUT_PATH", p 0) i.R1'
      StrCpy $R9 "$R2"
      Pop $R2
      Pop $R1
      Exch $R9
  FunctionEnd
!endif

!macro QuinRepairShortcutIfNeeded SHORTCUT_PATH LABEL_PREFIX
  ${if} ${FileExists} "${SHORTCUT_PATH}"
    Push "${SHORTCUT_PATH}"
    Call QuinReadShortcutTarget
    Pop $R0
    StrCmp $R0 "$appExe" ${LABEL_PREFIX}Done 0

    ; 修复原因：历史版本可能留下指向已移动 exe 的 .lnk，但无条件覆盖正确快捷方式会让
    ; 部分 Windows 11 丢失“所有应用”索引或用户固定关系，因此只修复目标不一致的项。
    ClearErrors
    CreateShortCut "${SHORTCUT_PATH}" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
    IfErrors ${LABEL_PREFIX}Failed ${LABEL_PREFIX}Succeeded
    ${LABEL_PREFIX}Failed:
      DetailPrint "Unable to repair shortcut: ${SHORTCUT_PATH}"
      ClearErrors
      Goto ${LABEL_PREFIX}Done
    ${LABEL_PREFIX}Succeeded:
      WinShell::SetLnkAUMI "${SHORTCUT_PATH}" "${APP_ID}"
      ; 修复后的 .lnk 必须在最后一次写入后通知 Shell，避免开始菜单继续使用旧索引。
      System::Call 'Shell32::SHChangeNotify(i 0x00002000, i 0x0005, w "${SHORTCUT_PATH}", p 0)'
    ${LABEL_PREFIX}Done:
  ${endIf}
!macroend

!macro customInstall
  !ifndef BUILD_UNINSTALLER
    !insertmacro QuinReportInstallerStage "install-finalization-started"
  !endif
  ${if} ${isUpdated}
  ${orIf} $keepShortcuts == "true"
    !ifndef DO_NOT_CREATE_START_MENU_SHORTCUT
      !insertmacro QuinRepairShortcutIfNeeded "$newStartMenuLink" quinStartMenuShortcutRepair
    !endif

    !ifndef DO_NOT_CREATE_DESKTOP_SHORTCUT
      !insertmacro QuinRepairShortcutIfNeeded "$newDesktopLink" quinDesktopShortcutRepair
    !endif
  ${endIf}

  ; 修复原因：手动覆盖没有 --updated，继承旧快捷方式时仍需检查目标；首次安装没有旧项，
  ; 不应额外启动 PowerShell。用户已删除的快捷方式也不会重建。
  ; assisted installer 完成页始终直接运行本次安装落盘的 exe。
  ; 修复原因：安装信息键的 InstallLocation 用于旧卸载器路径解析；卸载注册表键也写入相同值，
  ; 避免 Windows 应用列表中的卸载项长期为空，并为后续迁移提供确定目录。
  WriteRegStr SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" InstallLocation "$INSTDIR"
  !ifdef UNINSTALL_REGISTRY_KEY_2
    WriteRegStr SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY_2}" InstallLocation "$INSTDIR"
  !endif
  StrCpy $launchLink "$appExe"
  !ifndef BUILD_UNINSTALLER
    !insertmacro QuinReportInstallerStage "install-completed"
  !endif
!macroend

!macro customPageAfterChangeDir
  Function QuinResizeInstallDirBackButton
    GetDlgItem $1 $HWNDPARENT 3
    StrCmp $1 0 quinResizeInstallDirBackButtonDone 0

    System::Call "*(i 0, i 0, i 0, i 0) p.r2"
    StrCmp $2 0 quinResizeInstallDirBackButtonDone 0
    System::Call "user32::GetWindowRect(p r1, p r2)"
    System::Call "user32::MapWindowPoints(p 0, p $HWNDPARENT, p r2, i 2)"
    System::Call "*$2(i.r3,i.r4,i.r5,i.r6)"
    System::Free $2

    IntOp $7 $5 - $3
    IntOp $8 $6 - $4
    IntCmp $7 ${QUIN_INSTALL_DIR_BACK_BUTTON_WIDTH} quinResizeInstallDirBackButtonDone quinResizeInstallDirBackButtonResize quinResizeInstallDirBackButtonDone

    quinResizeInstallDirBackButtonResize:
      ; 修复原因：阻断页把“上一步”改成中文动作文案，NSIS 默认按钮宽度可能裁掉文字。
      ; 保持右边缘不动向左扩宽，避免和右侧“安装/取消”按钮重叠。
      IntOp $3 $5 - ${QUIN_INSTALL_DIR_BACK_BUTTON_WIDTH}
      System::Call "user32::MoveWindow(p r1, i r3, i r4, i ${QUIN_INSTALL_DIR_BACK_BUTTON_WIDTH}, i r8, i 1)"

    quinResizeInstallDirBackButtonDone:
  FunctionEnd

  Function QuinFindNestedDataDir
    Exch $R9
    Push $0
    Push $1

    StrCpy $R2 ""

    IfFileExists "$R9\.quin\*.*" 0 +2
      StrCpy $R2 "$R9\.quin"
    StrCmp $R2 "" 0 quinFindNestedDataDirDone
    IfFileExists "$R9\.quin" 0 quinFindNestedDataDirListChildren
      StrCpy $R2 "$R9\.quin"
    StrCmp $R2 "" 0 quinFindNestedDataDirDone

    quinFindNestedDataDirListChildren:
      FindFirst $0 $1 "$R9\*"
      IfErrors quinFindNestedDataDirDone

    quinFindNestedDataDirNext:
      StrCmp $1 "" quinFindNestedDataDirClose
      StrCmp $1 "." quinFindNestedDataDirContinue
      StrCmp $1 ".." quinFindNestedDataDirContinue
      IfFileExists "$R9\$1\*.*" 0 quinFindNestedDataDirContinue
        Push "$R9\$1"
        Call QuinFindNestedDataDir
        StrCmp $R2 "" quinFindNestedDataDirContinue quinFindNestedDataDirClose

    quinFindNestedDataDirContinue:
      FindNext $0 $1
      IfErrors quinFindNestedDataDirClose
      Goto quinFindNestedDataDirNext

    quinFindNestedDataDirClose:
      FindClose $0

    quinFindNestedDataDirDone:
      Pop $1
      Pop $0
      Pop $R9
  FunctionEnd

  Function QuinBlockInstallDirContainsData
    Call QuinDetectPreviousUninstallerCapabilities
    StrCmp $QuinPreviousUninstallerSupportsManifest "1" quinInstallDirDataBlockSkip

    ; Bugfix: 用户可能把数据存储目录放进安装目录，Windows 更新覆盖安装目录时会清掉 .quin。
    ; assisted installer 会把不含应用名的选择目录补成 "$INSTDIR\${APP_FILENAME}"，所以这里按相同规则计算最终安装目录。
    ${StrContains} $R1 "${APP_FILENAME}" "$INSTDIR"
    StrCmp $R1 "" 0 quinInstallDirDataBlockUseSelectedDir
    StrCpy $R0 "$INSTDIR\${APP_FILENAME}"
    Goto quinInstallDirDataBlockCheckDir

    quinInstallDirDataBlockUseSelectedDir:
      StrCpy $R0 "$INSTDIR"

    quinInstallDirDataBlockCheckDir:
      ; 修复原因：旧阻断只检查最终安装目录直属的 .quin，漏掉 data\.quin 等子目录数据。
      ; 安装器覆盖安装时会管理整个安装目录树，递归命中任意 .quin 都必须阻断。
      Push "$R0"
      Call QuinFindNestedDataDir
      StrCmp $R2 "" quinInstallDirDataBlockSkip quinInstallDirDataBlockFound

    quinInstallDirDataBlockFound:
      IfSilent quinInstallDirDataBlockSilent

      !insertmacro MUI_HEADER_TEXT "需要修改安装目录" "当前安装目录或其子目录包含 Quin 数据目录"
      nsDialogs::Create 1018
      Pop $0
      StrCmp $0 error quinInstallDirDataBlockDialogFailed 0

      ${NSD_CreateLabel} 0u 0u 300u 44u "检测到该安装目录或其子目录中存在 .quin 数据目录：$\r$\n$R2"
      Pop $1
      ${NSD_CreateLabel} 0u 54u 300u 70u "为避免历史会话和配置被安装器清理，请返回上一步选择其他安装目录。$\r$\n$\r$\n当前目录不能继续安装。"
      Pop $1

      GetDlgItem $1 $HWNDPARENT 1
      EnableWindow $1 0
      GetDlgItem $1 $HWNDPARENT 3
      EnableWindow $1 1
      SendMessage $1 ${WM_SETTEXT} 0 "STR:重选目录"
      Call QuinResizeInstallDirBackButton

      nsDialogs::Show
      Return

    quinInstallDirDataBlockDialogFailed:
      MessageBox MB_OK|MB_ICONSTOP "检测到安装目录或其子目录中存在 .quin 数据目录，安装已停止。请重新运行安装器并选择其他安装目录。"
      SetErrorLevel 1
      Quit

    quinInstallDirDataBlockSilent:
      SetErrorLevel 1
      Quit

    quinInstallDirDataBlockSkip:
      Abort
  FunctionEnd

  Function QuinBlockInstallDirContainsDataLeave
    ; 修复原因：阻断页的下一步按钮已禁用，但自动化或系统快捷键仍可能触发下一页。
    ; leave 回调只处理继续前进的路径，这里强制留在当前页，确保用户只能返回修改安装目录。
    Abort
  FunctionEnd

  Page custom QuinBlockInstallDirContainsData QuinBlockInstallDirContainsDataLeave
!macroend
