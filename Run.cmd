@echo off
cd /d "%~dp0"
echo FinSight - Open http://127.0.0.1:4311 in your browser once the server starts.
echo Keep this window open while using the app. Press Ctrl+C to stop.
call npm.cmd start
if errorlevel 1 pause
