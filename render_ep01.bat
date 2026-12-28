@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Xuat tap 1: ban ngang 16:9, ban doc 9:16 va 2 anh bia. KHONG dung co --gl.
rem Cach dung: render_ep01.bat          (xuat ca hai)
rem            render_ep01.bat full     (chi ban ngang)
rem            render_ep01.bat short    (chi ban doc)
rem Doi so luong: set LUONG=8 truoc khi chay. May yeu thi giam xuong 4.
if "%LUONG%"=="" set LUONG=6
if not exist out mkdir out
echo [1] Dong goi du an...
call npx remotion bundle src/index.ts --out-dir build || goto loi
if /i "%~1"=="full" goto full
echo [2] Ban doc 9:16...
call npx remotion render build Ep01DontLookUpShort out\Ep01_DontLookUp_Short.mp4 --codec=h264 --crf=18 --concurrency=%LUONG% --timeout=180000 || goto loi
if /i "%~1"=="short" goto anh
:full
echo [3] Ban ngang 16:9...
call npx remotion render build Ep01DontLookUp out\Ep01_DontLookUp.mp4 --codec=h264 --crf=18 --concurrency=%LUONG% --timeout=180000 || goto loi
:anh
echo [4] Hai anh bia...
call npx remotion still build Ep01ThumbA out\Ep01_ThumbA.png --frame=0 || goto loi
call npx remotion still build Ep01ThumbB out\Ep01_ThumbB.png --frame=0 || goto loi
echo Xong. Tep nam trong thu muc out.
pause
exit /b 0
:loi
echo Co loi, xem dong bao loi phia tren.
pause
exit /b 1
