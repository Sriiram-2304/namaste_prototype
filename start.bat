@echo off
echo 🚀 Starting Inventory Management System...
echo.

REM Get current IP address
echo 🌐 Detecting network IP address...
node get-ip.js
echo.

REM Update frontend configuration
echo 🔧 Updating frontend configuration...
node scripts/update-frontend-ip.js
echo.

REM Start backend server
echo 📡 Starting backend server...
start "Backend Server" cmd /k "cd backend && npm start"

REM Wait a moment for backend to start
timeout /t 3 /nobreak > nul

REM Start frontend server
echo 🎨 Starting frontend server...
start "Frontend Server" cmd /k "cd frontend && npm start"

echo.
echo ✅ Both servers are starting...
echo 📱 Check the backend console for mobile access URL
echo 🌐 Frontend will be available at http://localhost:3000
echo.
pause