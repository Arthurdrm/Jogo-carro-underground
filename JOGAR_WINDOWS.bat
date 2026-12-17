@echo off
title Skyline Underground - Edicao Brian R34
cd /d "%~dp0"
echo ==========================================
echo    SKYLINE UNDERGROUND - Edicao Brian R34
echo ==========================================
echo Iniciando motor local em http://127.0.0.1:8765 ...
echo (Feche esta janela para encerrar o jogo)
echo.

set "APP_URL=http://127.0.0.1:8765/"
set "LAUNCH_CMD=start "" %APP_URL%"

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    set "LAUNCH_CMD=start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=%APP_URL% --start-maximized"
) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    set "LAUNCH_CMD=start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app=%APP_URL% --start-maximized"
) else if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    set "LAUNCH_CMD=start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=%APP_URL% --start-maximized"
)

where python >nul 2>nul
if %errorlevel%==0 (
    %LAUNCH_CMD%
    python -m http.server 8765 --bind 127.0.0.1
    goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
    %LAUNCH_CMD%
    py -m http.server 8765 --bind 127.0.0.1
    goto :eof
)

where node >nul 2>nul
if %errorlevel%==0 (
    %LAUNCH_CMD%
    node -e "const http=require('http'),fs=require('fs'),path=require('path');const m={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.glb':'model/gltf-binary','.wasm':'application/wasm','.png':'image/png'};http.createServer((q,r)=>{let f=path.join(process.cwd(),q.url==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end('404');}else{r.writeHead(200,{'Content-Type':m[path.extname(f)]||'application/octet-stream'});r.end(d);}});}).listen(8765,'127.0.0.1',()=>console.log('Rodando em http://127.0.0.1:8765'));"
    goto :eof
)

echo [AVISO] Python ou Node nao encontrado.
echo Instale Python (python.org) ou Node.js para rodar o jogo.
pause
