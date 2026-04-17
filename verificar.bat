@echo off
REM Script de Verificacao - QA Agent TCS
REM Verifica se todos os arquivos necessarios estao presentes

echo.
echo ========================================
echo   Verificacao de Arquivos - QA Agent
echo ========================================
echo.

set ERRO=0

echo Verificando arquivos obrigatorios...
echo.

REM Arquivos principais
if exist "package.json" (
    echo [OK] package.json
) else (
    echo [FALTA] package.json *** OBRIGATORIO ***
    set ERRO=1
)

if exist "tsconfig.json" (
    echo [OK] tsconfig.json
) else (
    echo [FALTA] tsconfig.json *** OBRIGATORIO ***
    set ERRO=1
)

if exist "next.config.js" (
    echo [OK] next.config.js
) else (
    echo [FALTA] next.config.js *** OBRIGATORIO ***
    set ERRO=1
)

if exist ".env.example" (
    echo [OK] .env.example
) else (
    echo [FALTA] .env.example
    set ERRO=1
)

echo.
echo Verificando pastas...
echo.

if exist "api\devops\" (
    echo [OK] api\devops\
) else (
    echo [FALTA] api\devops\ *** OBRIGATORIO ***
    set ERRO=1
)

if exist "lib\" (
    echo [OK] lib\
) else (
    echo [FALTA] lib\ *** OBRIGATORIO ***
    set ERRO=1
)

if exist "pages\" (
    echo [OK] pages\
) else (
    echo [FALTA] pages\ *** OBRIGATORIO ***
    set ERRO=1
)

if exist "database\" (
    echo [OK] database\
) else (
    echo [FALTA] database\ *** OBRIGATORIO ***
    set ERRO=1
)

if exist "tests\" (
    echo [OK] tests\
) else (
    echo [FALTA] tests\
)

if exist "docs\" (
    echo [OK] docs\
) else (
    echo [FALTA] docs\
)

echo.
echo Verificando scripts de deploy...
echo.

if exist "deploy-completo.bat" (
    echo [OK] deploy-completo.bat
) else (
    echo [FALTA] deploy-completo.bat
)

if exist "deploy.bat" (
    echo [OK] deploy.bat
) else (
    echo [FALTA] deploy.bat
)

echo.
echo ========================================

if %ERRO% EQU 0 (
    echo.
    echo ✓ TUDO OK! Todos os arquivos necessarios estao presentes.
    echo.
    echo Voce pode executar o deploy agora:
    echo   .\deploy-completo.bat
    echo.
) else (
    echo.
    echo ✗ ATENCAO! Arquivos faltando!
    echo.
    echo Voce precisa copiar TODOS os arquivos do projeto para esta pasta.
    echo.
    echo Consulte: VERIFICAR_ARQUIVOS.md
    echo.
)

echo ========================================
echo.
pause
