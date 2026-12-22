@echo off
cd /d "%~dp0"
set HOST=0.0.0.0
echo Compartilhe o IP local e a porta 3080 apenas na rede de confianca.
ipconfig | findstr IPv4
node server.cjs --open
pause
