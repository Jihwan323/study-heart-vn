@echo off
chcp 65001 > nul
cd /d "%~dp0"
set PORT=8765
set HOST=0.0.0.0
echo ============================================================
echo   STUDY // HEART - Study Romance VN Server
echo ============================================================
echo   PC Browser     : http://127.0.0.1:%PORT%/
for /f "usebackq delims=" %%I in (`python -c "from server import discover_lan_ipv4s; ips=discover_lan_ipv4s(); print(ips[0] if ips else '')"`) do (
    if not "%%I"=="" echo   Mobile (Wi-Fi) : http://%%I:%PORT%/
)
echo ============================================================
start "" "http://127.0.0.1:%PORT%/"
python server.py
pause
