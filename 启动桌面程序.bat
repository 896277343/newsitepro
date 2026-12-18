@echo off
set "PATH=C:\Program Files\nodejs;%PATH%"
set "ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/"
cd /d "D:\geminipro\kcindcution\desktop-publisher"
if not exist "dist\index.html" (
  echo Building UI...
  call npm.cmd run build:web
)
echo Starting Site Publisher Studio...
start "" "D:\geminipro\kcindcution\desktop-publisher\node_modules\electron\dist\electron.exe" "D:\geminipro\kcindcution\desktop-publisher"
