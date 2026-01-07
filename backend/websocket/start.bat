@echo off
REM WebSocket Server Startup Script for Windows
REM Run this script to start the WebSocket notification server

echo Starting WebSocket Notification Server...
echo.

cd /d %~dp0
cd ..

php websocket/run.php

pause


























