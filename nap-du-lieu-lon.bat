@echo off
setlocal
cd /d "%~dp0"

rem Nap them du lieu mau mo rong (tren 100 hang moi bang nghiep vu).
rem Chi THEM du lieu, khong xoa du lieu dang co. Chay hai lan se bi chan.
call "%~dp0scripts\node22.bat"
if not defined NODE22_OK (
  pause
  exit /b 1
)

if not exist "server\node_modules\exceljs\package.json" (
  echo Chua cai du thu vien may chu. Hay chay start.bat mot lan truoc.
  pause
  exit /b 1
)
if not exist "server\.env" (
  echo Chua co cau hinh. Hay chay start.bat mot lan truoc.
  pause
  exit /b 1
)

pushd server
node src\seed-mo-rong.js
set "KQ=%errorlevel%"
popd
if not "%KQ%"=="0" (
  echo Khong nap duoc du lieu mo rong. Xem thong bao o tren.
  pause
  exit /b 1
)
echo Xong. Chay start.bat de mo ung dung, dang nhap lanhdao / 123456 de xem Ky quy 1 nam 2026.
pause
exit /b 0
