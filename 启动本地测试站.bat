@echo off
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "D:\geminipro\kcindcution\site-template"
echo Starting local test site at http://localhost:3000 ...
call npm.cmd run dev
pause
