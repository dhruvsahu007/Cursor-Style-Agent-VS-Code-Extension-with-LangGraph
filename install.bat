@echo off
echo Installing Cursor-Style Agent VS Code Extension...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if npm is available
npm --version >nul 2>&1
if errorlevel 1 (
    echo Error: npm is not available
    pause
    exit /b 1
)

echo Installing dependencies...
npm install
if errorlevel 1 (
    echo Error: Failed to install dependencies
    pause
    exit /b 1
)

echo Compiling TypeScript...
npm run compile
if errorlevel 1 (
    echo Error: Failed to compile TypeScript
    pause
    exit /b 1
)

echo.
echo =====================================
echo Installation completed successfully!
echo =====================================
echo.
echo To use the extension:
echo 1. Open VS Code
echo 2. Press F5 to launch Extension Development Host
echo 3. Or package with: npm install -g vsce && vsce package
echo.
echo Test files are available in the examples/ directory
echo See README.md for detailed usage instructions
echo.
pause
