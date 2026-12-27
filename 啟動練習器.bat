@echo off
chcp 65001 >nul
title JLPT 卡拉OK口說特訓機
cd /d "%~dp0"

where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo 正在啟動本地伺服器 http://localhost:8765 （讓瀏覽器記住麥克風權限）...
    start "" "http://localhost:8765"
    python -m http.server 8765
) else (
    echo 直接以瀏覽器開啟 index.html...
    start "" "%~dp0index.html"
)
