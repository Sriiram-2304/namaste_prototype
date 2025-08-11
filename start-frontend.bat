@echo off
echo Starting Frontend Application...
cd frontend
echo Installing dependencies...
call npm install
echo.
echo ========================================
echo Frontend Application Starting...
echo App will be available at: http://localhost:3000
echo Make sure backend is running at: http://localhost:5000
echo ========================================
echo.
call npm start
pause