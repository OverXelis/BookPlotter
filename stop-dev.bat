@echo off
echo ========================================
echo Stopping BookPlotter Dev Server...
echo ========================================
echo.

REM Kill all Node processes (stops the dev server)
taskkill /F /IM node.exe /T 2>nul

if %errorlevel% equ 0 (
    echo Successfully stopped the dev server.
) else (
    echo No running dev server found.
)

echo.
echo ========================================
echo Server stopped!
echo ========================================
pause

