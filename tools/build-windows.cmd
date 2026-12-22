@echo off
chcp 65001 >nul
cd /d "%~dp0\.."
where node >nul 2>nul
if errorlevel 1 (
 echo Для сборки установщика нужен Node.js 22 или новее.
 pause
 exit /b 1
)
if not exist "%ProgramFiles(x86)%\NSIS\makensis.exe" if not defined MAKENSIS (
 echo Для сборки установите NSIS 3 с сайта https://nsis.sourceforge.io/
 pause
 exit /b 1
)
call npm ci --no-audit --no-fund
if errorlevel 1 goto failed
call npm run build
if errorlevel 1 goto failed
node tools/build-windows.mjs
if errorlevel 1 goto failed
explorer "%CD%\release"
echo Установщик находится в папке release.
pause
exit /b 0
:failed
echo Сборка не завершена. Проверьте сообщение об ошибке выше.
pause
exit /b 1
