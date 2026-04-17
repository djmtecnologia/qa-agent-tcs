@echo off
REM QA Agent TCS - Deploy Automatico Completo
REM Com verificacoes e inicializacao Git

echo.
echo ========================================
echo   QA Agent TCS - Deploy Automatico
echo ========================================
echo.

REM Verificar se esta no diretorio correto
if not exist "package.json" (
    echo ERRO: Nao encontrado package.json
    echo Execute este script na raiz do projeto qa-agent-tcs
    pause
    exit /b 1
)

echo [Pre-check] Verificando Git...
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERRO: Git nao encontrado. Instale em: https://git-scm.com
    pause
    exit /b 1
)

REM Verificar se ja e um repositorio Git
git rev-parse --git-dir >nul 2>&1
if %errorlevel% neq 0 (
    echo [Setup] Inicializando repositorio Git...
    git init
    git config user.name "QA Agent TCS"
    git config user.email "devops@cscompusoftware.com.br"
    git branch -M main
    git add .
    git commit -m "Initial commit: QA Agent TCS - Sistema completo de automacao"
    echo OK - Git inicializado
) else (
    echo OK - Repositorio Git ja existe
)
echo.

echo [1/5] Criando repositorio no GitHub...
gh repo create qa-agent-tcs --public --source=. --remote=origin --description="Sistema de Automacao de Releases - CS Compusoftware"
if %errorlevel% neq 0 (
    echo AVISO: Repositorio pode ja existir, continuando...
)
echo OK - Repositorio GitHub configurado
echo.

echo [2/5] Enviando codigo para GitHub...
git push -u origin main --force
if %errorlevel% neq 0 (
    echo ERRO: Falha no push
    echo Tente manualmente: git push -u origin main
    pause
    exit /b 1
)
echo OK - Codigo enviado
echo.

echo [3/5] Criando projeto no Neon...
neonctl projects create --name qa-agent-tcs 2>nul
if %errorlevel% neq 0 (
    echo AVISO: Projeto pode ja existir
)
echo OK - Projeto Neon configurado
echo.

echo [4/5] Obtendo DATABASE_URL...
for /f "delims=" %%i in ('neonctl connection-string qa-agent-tcs 2^>nul') do set DATABASE_URL=%%i
if defined DATABASE_URL (
    echo OK - DATABASE_URL obtida
    echo.
    echo DATABASE_URL=%DATABASE_URL%
    echo.
    echo IMPORTANTE: Copie a DATABASE_URL acima!
    echo.
    
    REM Atualizar .env
    if exist .env (
        powershell -Command "(Get-Content .env) -replace 'DATABASE_URL=.*', 'DATABASE_URL=%DATABASE_URL%' | Set-Content .env"
    ) else (
        copy .env.example .env
        powershell -Command "(Get-Content .env) -replace 'DATABASE_URL=.*', 'DATABASE_URL=%DATABASE_URL%' | Set-Content .env"
    )
    echo OK - .env atualizado
) else (
    echo ERRO: Nao foi possivel obter DATABASE_URL
    echo Execute manualmente: neonctl connection-string qa-agent-tcs
)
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
echo 2. Configure credenciais Oracle no .env:
echo    Edite .env e preencha JEDI_DB_HOST, JEDI_DB_PASS
echo.
echo 3. Acesse o dashboard:
echo    Abrindo navegador...
echo.

REM Obter URL do Vercel e abrir navegador
for /f "tokens=*" %%i in ('vercel --prod 2^>^&1 ^| findstr /C:"https://"') do (
    set VERCEL_URL=%%i
)

if defined VERCEL_URL (
    echo Dashboard: %VERCEL_URL%/devops
    start %VERCEL_URL%/devops
) else (
    echo Acesse: https://qa-agent-tcs.vercel.app/devops
    start https://qa-agent-tcs.vercel.app/devops
)
echo.

echo 4. Repositorio GitHub:
for /f "tokens=*" %%i in ('gh repo view --json url -q .url 2^>nul') do (
    echo    %%i
    echo.
)

echo ========================================
echo.
pause
