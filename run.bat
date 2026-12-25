@echo off
REM =========================================================================
REM  IMG-TO-SVG // DESKTOP ASCII STUDIO LAUNCH SCRIPT
REM =========================================================================

echo +==================================================================+
echo ^|  IMG-TO-SVG // DESKTOP VECTORIZER // MONOCHROME ASCII STUDIO     ^|
echo +==================================================================+
echo.

IF NOT EXIST ".venv\Scripts\python.exe" (
    echo [*] Setting up Python virtual environment (.venv)...
    py -m venv .venv
    echo [*] Installing dependencies (vtracer, pillow, svgwrite)...
    .\.venv\Scripts\python.exe -m pip install --upgrade pip
    .\.venv\Scripts\python.exe -m pip install vtracer==0.6.15 pillow svgwrite
) ELSE (
    echo [OK] Python virtual environment detected (.venv).
)

echo [*] Launching Tauri desktop application...
npm run tauri dev
