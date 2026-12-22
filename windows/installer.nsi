Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!ifndef STAGE
 !error "Укажите STAGE"
!endif
!ifndef OUTPUT
 !define OUTPUT "AuthorCabinet-Setup-x64.exe"
!endif
Name "Кабинет автора"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\AuthorCabinet"
InstallDirRegKey HKCU "Software\AuthorCabinet" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "0.1.0.0"
VIAddVersionKey /LANG=1049 "ProductName" "Кабинет автора"
VIAddVersionKey /LANG=1049 "FileDescription" "Установка Кабинета автора"
VIAddVersionKey /LANG=1049 "FileVersion" "0.1.0"
VIAddVersionKey /LANG=1049 "LegalCopyright" "AuthorCabinet contributors"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Открыть Кабинет автора"
!define MUI_FINISHPAGE_RUN_FUNCTION "LaunchCabinet"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
Function .onInit
 ${IfNot} ${RunningX64}
  MessageBox MB_ICONSTOP "Нужна 64-разрядная версия Windows 10 или Windows 11."
  Abort
 ${EndIf}
 ${IfNot} ${AtLeastWin10}
  MessageBox MB_ICONSTOP "Нужна Windows 10 или Windows 11."
  Abort
 ${EndIf}
 SetShellVarContext current
FunctionEnd
Function LaunchCabinet
 Exec '"$SYSDIR\wscript.exe" "$INSTDIR\app\windows\Launch.vbs"'
FunctionEnd
Section "Кабинет автора"
 IfFileExists "$INSTDIR\app\windows\desktop.mjs" 0 fresh
  nsExec::ExecToStack '"$INSTDIR\app\runtime\node.exe" "$INSTDIR\app\windows\desktop.mjs" --check'
  Pop $0
  Pop $1
  StrCmp $0 "0" fresh
  MessageBox MB_ICONEXCLAMATION "Сохраните текст и остановите установленный кабинет через меню Пуск — Остановить кабинет. Затем повторите установку.$\r$\n$1"
  Abort
 fresh:
 SetOutPath "$INSTDIR\app"
 File /r "${STAGE}/*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateDirectory "$SMPROGRAMS\Кабинет автора"
 CreateShortcut "$SMPROGRAMS\Кабинет автора\Кабинет автора.lnk" "$SYSDIR\wscript.exe" '"$INSTDIR\app\windows\Launch.vbs"' "$INSTDIR\app\runtime\node.exe" 0
 CreateShortcut "$SMPROGRAMS\Кабинет автора\Остановить кабинет.lnk" "$SYSDIR\wscript.exe" '"$INSTDIR\app\windows\Launch.vbs" --stop' "$INSTDIR\app\runtime\node.exe" 0
 CreateShortcut "$SMPROGRAMS\Кабинет автора\Папка с данными.lnk" "$LOCALAPPDATA\AuthorCabinet"
 CreateShortcut "$SMPROGRAMS\Кабинет автора\Удалить программу.lnk" "$INSTDIR\Uninstall.exe"
 CreateShortcut "$DESKTOP\Кабинет автора.lnk" "$SYSDIR\wscript.exe" '"$INSTDIR\app\windows\Launch.vbs"' "$INSTDIR\app\runtime\node.exe" 0
 WriteRegStr HKCU "Software\AuthorCabinet" "InstallDir" "$INSTDIR"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AuthorCabinet" "DisplayName" "Кабинет автора"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AuthorCabinet" "DisplayVersion" "0.1.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AuthorCabinet" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AuthorCabinet" "NoModify" 1
 WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AuthorCabinet" "NoRepair" 1
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 nsExec::ExecToStack '"$INSTDIR\app\runtime\node.exe" "$INSTDIR\app\windows\desktop.mjs" --check'
 Pop $0
 Pop $1
 StrCmp $0 "0" stopped
 MessageBox MB_ICONEXCLAMATION "Сначала сохраните текст и остановите кабинет через меню Пуск — Остановить кабинет. Книги останутся на компьютере."
 Abort
 stopped:
 RMDir /r "$INSTDIR\app"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 Delete "$DESKTOP\Кабинет автора.lnk"
 RMDir /r "$SMPROGRAMS\Кабинет автора"
 DeleteRegKey HKCU "Software\AuthorCabinet"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AuthorCabinet"
 MessageBox MB_ICONINFORMATION "Программа удалена. Книги и резервные копии сохранены в $LOCALAPPDATA\AuthorCabinet\data."
SectionEnd
