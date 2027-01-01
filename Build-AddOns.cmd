@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PATH=%~dp0node-v24.24.0-win-x64;%PATH%"
node build-addons.js %*
exit /b %errorlevel%
