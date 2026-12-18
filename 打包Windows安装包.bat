@echo off
set "PATH=C:\Program Files\nodejs;%PATH%"
set "ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/"
set "ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/"
cd /d "D:\geminipro\kcindcution\desktop-publisher"
echo Packaging Windows .exe installer and portable build...
call npm.cmd run build:win
echo Done! Output folder: D:\geminipro\kcindcution\desktop-publisher\release
pause
