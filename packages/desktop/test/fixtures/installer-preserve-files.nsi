Unicode true
Name "Quin preserve-files smoke"
OutFile "${OUTPUT_FILE}"
InstallDir "$TEMP\quin-preserve-files-smoke"
RequestExecutionLevel user
SilentInstall silent

!addincludedir "${NSIS_INCLUDE_DIR}"
!addincludedir "${ELECTRON_BUILDER_NSIS_INCLUDE_DIR}"
!addplugindir /x86-unicode "${NSIS_PLUGIN_DIR}"
!include "LogicLib.nsh"

!define APP_FILENAME "Quin"
!define APP_EXECUTABLE_FILENAME "Quin.exe"
!define APP_ID "dev.quin.preserve-files-smoke"
!define UNINSTALL_REGISTRY_KEY "Software\\Quin\\InstallerPreserveFilesSmoke"
!define isUpdated `1 == 1`
; This fixture has no electron-builder uninstaller.nsh section; use a normal function for log smoke coverage.
; 清理宏在安装器与卸载器构建里都会展开，因此两种构建都去掉 un. 前缀。
!define QUIN_UNINSTALLER_FUNCTION_PREFIX ""

Var appExe
; 仅恢复场景使用旧安装目录；普通清理夹具在 /WX 下不能留下未引用变量。
!ifndef BUILD_UNINSTALLER
  Var installationDir
!endif

!include "${QUIN_INSTALLER_NSH}"
; 正式构建先加载自定义 include，再由 common.nsh 声明卸载器名称。
!define UNINSTALL_FILENAME "uninstaller.exe"
!ifndef BUILD_UNINSTALLER
  ; customHeader 已包含 QuinDefineCleanupSnapshot 与日志初始化函数；
  ; 单独再展开会导致宏重复定义。
  !insertmacro customHeader

  Function .onInit
    !insertmacro preInit
  FunctionEnd
!endif

Section
  SetOutPath "$INSTDIR"
  File /oname=Quin.exe "${FIXTURE_EXE}"
  StrCpy $appExe "$INSTDIR\Quin.exe"
  !ifndef OMIT_MANIFEST
    FileOpen $0 "$INSTDIR\.quin-install-manifest" w
    FileWrite $0 "Quin.exe$\r$\n"
    FileWrite $0 "owned-by-quin.txt$\r$\n"
    !ifdef SELF_MANIFEST
      FileWrite $0 ".quin-install-manifest$\r$\n"
    !endif
    ; 越界条目现在会让整份清单判为无效（fail-closed）；用户文件靠“不在清单里”得到保留。
    FileClose $0
  !endif
  !ifdef FAIL_DELETE
    ; Keep the file handle open so Windows denies the manifest cleanup delete.
    FileOpen $0 "$INSTDIR\owned-by-quin.txt" w
    FileWrite $0 "old app payload"
  !else
    FileOpen $0 "$INSTDIR\owned-by-quin.txt" w
    FileWrite $0 "old app payload"
    FileClose $0
  !endif
  FileOpen $0 "$INSTDIR\user-data.txt" w
  FileWrite $0 "keep me"
  FileClose $0
  !ifdef RECOVERY_TEST
    FileOpen $0 "$INSTDIR\Quin.exe" w
    FileWrite $0 "old application payload"
    FileClose $0
    InitPluginsDir
    File /oname=$PLUGINSDIR\old-cleanup.exe "${OLD_CLEANUP_EXE}"
    StrCpy $installationDir "$INSTDIR"
    !ifdef BACKUP_FAILURE
      ; 先备份主程序，再用独占句柄阻止下一项复制，验证半份备份不能用于恢复。
      System::Call 'kernel32::CreateFileW(w "$INSTDIR\owned-by-quin.txt", i 0x80000000, i 0, p 0, i 3, i 0, p 0) p.R8'
    !endif
    !insertmacro customOldUninstallPrepare
    !ifdef BACKUP_FAILURE
      ; 仅让备份失败；旧卸载和新文件写入不再受此故障句柄影响。
      System::Call 'kernel32::CloseHandle(p R8)'
    !endif
    FileOpen $8 "$INSTDIR\backup-dir.txt" w
    FileWrite $8 "$QuinCleanupBackup"
    FileClose $8
    OneMoreAttempt:
    ExecWait '"$PLUGINSDIR\old-cleanup.exe" /S /D=$INSTDIR' $R0
    !ifdef RESTORE_FAILURE
      ; 同名目录阻止恢复主程序，必须保留备份，不能误报恢复成功。
      CreateDirectory "$INSTDIR\Quin.exe"
    !endif
    !ifdef BACKUP_DELETE_FAILURE
      ; 句柄保持打开，阻止安装器删除备份目录；关闭会让 RMDir 成功，场景失效。
      CreateDirectory "$QuinCleanupBackup\hold"
      FileOpen $7 "$QuinCleanupBackup\hold\locked.txt" w
      FileWrite $7 "keep backup"
    !endif
    ${If} $R0 != 0
      !insertmacro customOldUninstallRetryFailed
    ${EndIf}
    !insertmacro customUnInstallCheck
  !else
    !insertmacro customRemoveFiles
  !endif
  ; 成功清理后模拟新版本文件落盘；失败路径必须在此前返回。
  SetOutPath "$INSTDIR"
  File /oname=Quin.exe "${FIXTURE_EXE}"
  IfFileExists "$INSTDIR\owned-by-quin.txt" 0 quinOwnedRemoved
    StrCpy $1 "present"
    Goto quinWriteMarker
  quinOwnedRemoved:
    StrCpy $1 "removed"
  quinWriteMarker:
  FileOpen $0 "$INSTDIR\remove-result.txt" w
  FileWrite $0 "$1"
  FileClose $0
SectionEnd
