@echo off
echo Starting Backend Server...
cd backend
echo Installing dependencies...
call npm install
echo.
echo ========================================
echo Backend Server Starting...
echo API will be available at: http://localhost:5000
echo Health check: http://localhost:5000/api/health
echo ========================================
echo.
node server.js
pause