@echo off
echo ========================================
echo Starting BookPlotter Dev Server...
echo ========================================
echo.

REM Start the dev server in a new command window
start cmd /k npm run dev

REM Wait 2 seconds for the server to start
echo Waiting for server to start...
timeout /t 2 /nobreak

REM Open the browser
echo Opening browser at http://localhost:5174...
start http://localhost:5174

echo.
echo ========================================
echo Dev server started! Check the cmd window for logs.
echo Press Ctrl+C in the cmd window to stop the server.
echo ========================================

