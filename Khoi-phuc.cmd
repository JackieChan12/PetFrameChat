@echo off
setlocal
pushd "%~dp0"
node install-mod.mjs ash_greninja --restore
if errorlevel 1 (echo Khong the hoan tat. Xem thong bao o tren.) else (echo Da xong. Mo lai Antigravity de ap dung.)
popd
pause
