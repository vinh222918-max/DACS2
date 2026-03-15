@echo off
REM DACS2 Project Startup & Verification Script for Windows

echo.
echo ========================================================
echo   DACS2 Sports Facility Booking System
echo   Verification and Startup Guide
echo ========================================================
echo.

REM Check directories
echo [1/5] Checking directories...
if exist backend (
    if exist frontend (
        echo [OK] Backend and Frontend directories found
    ) else (
        echo [ERROR] Frontend directory not found
        exit /b 1
    )
) else (
    echo [ERROR] Backend directory not found
    exit /b 1
)

echo.
echo [2/5] Checking key files...
set files=backend\server.js backend\package.json backend\.env frontend\package.json frontend\src\App.jsx database.sql

for %%F in (%files%) do (
    if exist %%F (
        echo [OK] %%F
    ) else (
        echo [MISSING] %%F
    )
)

echo.
echo [3/5] Listing project structure...
echo.
echo   DACS2\
echo   ├── backend\
echo   │   ├── server.js
echo   │   ├── package.json
echo   │   ├── .env
echo   │   ├── config\
echo   │   ├── controllers\ (6 files)
echo   │   ├── routes\ (4 files)
echo   │   ├── middleware\
echo   │   ├── services\
echo   │   └── utils\
echo.
echo   ├── frontend\
echo   │   ├── package.json
echo   │   ├── vite.config.js
echo   │   ├── index.html
echo   │   └── src\
echo   │       ├── App.jsx
echo   │       ├── pages\ (10+ pages)
echo   │       ├── components\
echo   │       ├── services\
echo   │       └── hooks\
echo.
echo   ├── database.sql (333 lines)
echo   ├── README.md
echo   ├── QUICKSTART.md
echo   ├── FINAL_GUIDE.md
echo   └── NEW_FEATURES.md
echo.

echo [4/5] Database Setup Instructions:
echo.
echo   1. Open SQL Server Management Studio
echo   2. Create database: CREATE DATABASE QLSanTap;
echo   3. Open file: DACS2\database.sql
echo   4. Execute script (Ctrl+E or F5)
echo.

echo [5/5] Startup Instructions:
echo.
echo   === Terminal 1: BACKEND ===
echo.
echo   cd DACS2\backend
echo   npm install
echo   npm run dev
echo.
echo   Wait for: "Server running on http://localhost:5000"
echo.
echo   === Terminal 2: FRONTEND (NEW) ===
echo.
echo   cd DACS2\frontend
echo   npm install
echo   npm run dev
echo.
echo   Wait for: "Local: http://localhost:3000"
echo.
echo   === Browser ===
echo.
echo   Open: http://localhost:3000
echo.

echo ========================================================
echo   PROJECT READY! Follow steps above to start.
echo ========================================================
echo.
echo Press any key to exit...
pause >nul
