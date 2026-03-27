@echo off
REM MergeMind AI - Quick Start Script for Windows

setlocal enabledelayedexpansion

echo.
echo ╔════════════════════════════════════════════╗
echo ║      MergeMind AI - System Startup         ║
echo ║ Predict & resolve Git merge conflicts     ║
echo ╚════════════════════════════════════════════╝
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python not found. Please install Python 3.10+ from python.org
    exit /b 1
)
echo ✓ Python found: 
python --version

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js not found. Please install Node.js 18+ from nodejs.org
    exit /b 1
)
echo ✓ Node.js found: 
node --version

REM Check if Git is installed
git --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Git not found. Please install Git from git-scm.com
    exit /b 1
)
echo ✓ Git found: 
git --version

echo.
echo ╔════════════════════════════════════════════╗
echo ║      Installing Dependencies              ║
echo ╚════════════════════════════════════════════╝
echo.

REM Backend dependencies
echo [1/2] Installing backend dependencies...
cd /d "%~dp0backend"
pip install -q -r requirements.txt || (
    echo ❌ Failed to install Python dependencies
    exit /b 1
)
echo ✓ Backend dependencies installed

REM Frontend dependencies
echo [2/2] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install >nul 2>&1 || (
    echo ❌ Failed to install npm dependencies
    exit /b 1
)
echo ✓ Frontend dependencies installed

echo.
echo ╔════════════════════════════════════════════╗
echo ║      Starting MergeMind AI                ║
echo ╚════════════════════════════════════════════╝
echo.

REM Start backend in a new window
echo Starting backend server on port 8000...
cd /d "%~dp0backend"
start cmd /k "python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 3 /nobreak

REM Start frontend in a new window
echo Starting frontend server on port 5173...
cd /d "%~dp0frontend"
start cmd /k "npx vite --port 5173"
timeout /t 2 /nobreak

echo.
echo ✓ System started successfully!
echo.
echo 📍 Access the application:
echo    Frontend: http://localhost:5173
echo    Backend:  http://localhost:8000
echo    API Docs: http://localhost:8000/docs
echo.
echo 💡 Tips:
echo    - Use Ctrl+C in each window to stop services
echo    - Backend has auto-reload enabled for development
echo    - Check browser console and server logs for errors
echo.
echo Close this window to exit.
pause
