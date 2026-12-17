@echo off
setlocal EnableExtensions
title Skyline Underground - Edicao Brian R34
cd /d "%~dp0"

echo ==================================================
echo    SKYLINE UNDERGROUND - Edicao Brian R34
echo ==================================================
echo.

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

set "PORT=8765"
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "for($p=8765;$p -le 8785;$p++){try{$l=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,$p);$l.Start();$l.Stop();$p;break}catch{}}" 2^>nul`) do set "PORT=%%P"

set "APP_URL=http://127.0.0.1:%PORT%/"
set "SRV_TITLE=SkylineServer_%PORT%"

set "SRV_TYPE=powershell"
python -c "import http.server" >nul 2>nul
if %errorlevel%==0 set "SRV_TYPE=python"
if not "%SRV_TYPE%"=="python" goto :check_py
goto :start_server

:check_py
py -c "import http.server" >nul 2>nul
if %errorlevel%==0 set "SRV_TYPE=py"
if not "%SRV_TYPE%"=="py" goto :check_node
goto :start_server

:check_node
node -v >nul 2>nul
if %errorlevel%==0 set "SRV_TYPE=node"

:start_server
echo Iniciando motor HTTP [%SRV_TYPE%] na porta %PORT% ...
if "%SRV_TYPE%"=="python" start "%SRV_TITLE%" /MIN python "%ROOT_DIR%\tools\serve.py" %PORT% "%ROOT_DIR%"
if "%SRV_TYPE%"=="py" start "%SRV_TITLE%" /MIN py "%ROOT_DIR%\tools\serve.py" %PORT% "%ROOT_DIR%"
if "%SRV_TYPE%"=="node" start "%SRV_TITLE%" /MIN node "%ROOT_DIR%\tools\serve.cjs" %PORT% "%ROOT_DIR%"
if "%SRV_TYPE%"=="powershell" start "%SRV_TITLE%" /MIN powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tools\serve.ps1" -Port %PORT% -Root "%ROOT_DIR%"

powershell -NoProfile -Command "$ok=$false;for($i=0;$i -lt 30;$i++){try{$c=New-Object System.Net.Sockets.TcpClient('127.0.0.1',%PORT%);$c.Close();$ok=$true;break}catch{Start-Sleep -Milliseconds 200}};if(-not $ok){exit 1}"
if errorlevel 1 goto :server_failed

set "APP_BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "APP_BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined APP_BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "APP_BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined APP_BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "APP_BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined APP_BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "APP_BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined APP_BROWSER if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "APP_BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if not defined APP_BROWSER goto :fallback_browser

echo Abrindo Skyline Underground em janela dedicada...
echo (Feche a janela do jogo para encerrar o servidor automaticamente)
echo.
start "" /WAIT "%APP_BROWSER%" --app=%APP_URL% --user-data-dir="%LocalAppData%\SkylineUndergroundApp" --new-window --start-maximized
goto :cleanup

:fallback_browser
echo Edge/Chrome nao encontrado no caminho padrao. Abrindo no navegador...
start "" "%APP_URL%"
echo Pressione qualquer tecla quando terminar de jogar para encerrar o servidor.
pause >nul
goto :cleanup

:server_failed
echo.
echo [ERRO] Nao foi possivel iniciar o servidor local na porta %PORT%.
echo Verifique se o firewall/antivirus bloqueou PowerShell, Python ou Node.
pause

:cleanup
taskkill /FI "WINDOWTITLE eq %SRV_TITLE%*" /T /F >nul 2>nul
endlocal
