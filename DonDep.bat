@echo off
chcp 65001 >nul
echo === Don dep cache (EvaPhim) ===
echo Dang xoa cache pip...
rd /s /q "%LOCALAPPDATA%\pip\cache" 2>nul
echo Dang xoa cache npm...
rd /s /q "%LOCALAPPDATA%\npm-cache\_cacache" 2>nul
rd /s /q "%LOCALAPPDATA%\npm-cache\_npx" 2>nul
echo Dang xoa ho so Chrome tam va ban dong goi Remotion trong Temp...
for /d %%d in ("%TEMP%\puppeteer_dev_chrome_profile-*") do rd /s /q "%%d"
for /d %%d in ("%TEMP%\remotion-*") do rd /s /q "%%d"
echo Dang xoa YuE2 Studio (MusicBackgroundnew)...
rd /s /q "D:\TestTaoVideo\Newproj\MusicBackgroundnew" 2>nul
echo.
echo Xong! Co the dong cua so nay.
pause
