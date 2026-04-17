@echo off
REM QA Agent TCS - Deploy Automatico
REM Execute este arquivo para fazer deploy completo

echo.
echo ========================================
echo   QA Agent TCS - Deploy Automatico
echo ========================================
echo.

echo [1/5] Criando repositorio no GitHub...
gh repo create qa-agent-tcs --public --source=. --remote=origin --description="Sistema de Automacao de Releases - CS Compusoftware"
if %errorlevel% neq 0 (
    echo ERRO: Falha ao criar repositorio
    pause
    exit /b 1
)
echo OK - Repositorio criado
echo.

echo [2/5] Enviando codigo para GitHub...
git push -u origin main
if %errorlevel% neq 0 (
    echo ERRO: Falha no push
    pause
    exit /b 1
)
echo OK - Codigo enviado
echo.

echo [3/5] Criando projeto no Neon...
neonctl projects create --name qa-agent-tcs
echo OK - Projeto Neon criado/ja existe
echo.

echo [4/5] Obtendo DATABASE_URL...
for /f "delims=" %%i in ('neonctl connection-string qa-agent-tcs') do set DATABASE_URL=%%i
echo OK - DATABASE_URL obtida
echo.

echo [5/5] Fazendo deploy na Vercel...
call vercel link --yes
call vercel deploy --prod --yes
if %errorlevel% neq 0 (
    echo ERRO: Falha no deploy Vercel
    pause
    exit /b 1
)
echo.
echo ========================================
echo   DEPLOY CONCLUIDO COM SUCESSO!
echo ========================================
echo.

echo PROXIMOS PASSOS:
echo.
echo 1. Execute o schema SQL no Neon:
echo    psql "%DATABASE_URL%" -f database\schema.sql
echo.
echo 2. Acesse o dashboard:
for /f "tokens=*" %%i in ('vercel --prod 2^>^&1 ^| findstr "https://"') do (
    echo    %%i/devops
    start %%i/devops
)
echo.
echo 3. Repositorio GitHub:
echo    https://github.com/seu-usuario/qa-agent-tcs
echo.

pause
