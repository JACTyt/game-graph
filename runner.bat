@echo off
rem ---------------------------------------------------------------------------
rem GameGraph launcher
rem Opens the FastAPI backend (port 8000) and the Vite frontend (port 5173) as
rem two tabs in Windows Terminal. Falls back to separate windows if Windows
rem Terminal (wt.exe) is not installed. Close a tab/window to stop that server.
rem ---------------------------------------------------------------------------
setlocal
set "ROOT=%~dp0"

echo.
echo   GameGraph launcher
echo   ------------------

rem --- sanity checks --------------------------------------------------------
if not exist "%ROOT%backend\.venv\Scripts\python.exe" (
    echo   [ERROR] Backend virtualenv not found at backend\.venv
    echo           Run once:  cd backend ^&^& python -m venv .venv ^&^& .venv\Scripts\activate ^&^& pip install -e ".[dev]"
    echo.
    pause
    exit /b 1
)
if not exist "%ROOT%frontend\node_modules" (
    echo   [ERROR] Frontend dependencies not found at frontend\node_modules
    echo           Run once:  cd frontend ^&^& npm install
    echo.
    pause
    exit /b 1
)

echo   Backend  -^> http://localhost:8000/docs
echo   Frontend -^> http://localhost:5173
echo.

rem --- prefer Windows Terminal (two tabs in one window) ---------------------
where wt >nul 2>&1
if %errorlevel%==0 (
    echo   Opening two tabs in Windows Terminal...
    wt new-tab --title "GameGraph Backend" -d "%ROOT%backend" cmd /k .venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000 ; new-tab --title "GameGraph Frontend" -d "%ROOT%frontend" cmd /k npm run dev
    goto :done
)

rem --- fallback: two classic console windows --------------------------------
echo   Windows Terminal not found - opening two console windows instead...
start "GameGraph Backend" cmd /k "cd /d "%ROOT%backend" && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"
start "GameGraph Frontend" cmd /k "cd /d "%ROOT%frontend" && npm run dev"

:done
echo.
echo   Done. Close the backend/frontend tab to stop that server.
echo.
endlocal
