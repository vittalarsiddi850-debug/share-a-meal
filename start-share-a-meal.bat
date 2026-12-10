@echo off
cd /d "%~dp0"
set PATH=%LOCALAPPDATA%\nodejs;%PATH%
echo Starting Share a Meal on http://localhost:3000 ...
call "%LOCALAPPDATA%\nodejs\npm.cmd" run start
pause
