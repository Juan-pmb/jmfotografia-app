@echo off
title JMfotografia ERP

cd /d "%~dp0backend"

start "JMfotografia Server" /min cmd /c "node dist/server.js"

timeout /t 4 /nobreak >nul

start "" "http://localhost:3000"

exit