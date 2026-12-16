@echo off
title Skyline Underground - Edicao Brian R34
cd /d "%~dp0"
echo ==========================================
echo    SKYLINE UNDERGROUND - Edicao Brian R34
echo ==========================================
echo Iniciando servidor local em http://localhost:8765 ...
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    start "" http://localhost:8765
    python -m http.server 8765 --bind 127.0.0.1
    goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
    start "" http://localhost:8765
    py -m http.server 8765 --bind 127.0.0.1
    goto :eof
)

where node >nul 2>nul
if %errorlevel%==0 (
    start "" http://localhost:8765
    node -e "const http=require('http'),fs=require('fs'),path=require('path');const m={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};http.createServer((q,r)=>{let f=path.join(process.cwd(),q.url==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end('404');}else{r.writeHead(200,{'Content-Type':m[path.extname(f)]||'application/octet-stream'});r.end(d);}});}).listen(8765,'127.0.0.1',()=>console.log('Rodando em http://localhost:8765'));"
    goto :eof
)

echo [AVISO] Python ou Node nao encontrado.
echo Instale Python (python.org) ou Node.js para rodar o servidor local do jogo.
pause
