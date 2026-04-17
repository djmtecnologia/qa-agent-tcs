# QA Agent TCS - Script de Deploy
# Execute estes comandos no PowerShell do Windows (onde você tem gh, vercel e neonctl autenticados)

Write-Host "🚀 QA Agent TCS - Deploy Automático" -ForegroundColor Cyan
Write-Host "==================================`n" -ForegroundColor Cyan

# Passo 1: Criar repositório no GitHub
Write-Host "📦 Criando repositório no GitHub..." -ForegroundColor Yellow
gh repo create qa-agent-tcs --public --source=. --remote=origin --description="Sistema de Automação de Releases - CS Compusoftware"

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Repositório criado com sucesso`n" -ForegroundColor Green
} else {
    Write-Host "❌ Erro ao criar repositório`n" -ForegroundColor Red
    exit 1
}

# Passo 2: Push inicial
Write-Host "📤 Enviando código para GitHub..." -ForegroundColor Yellow
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Código enviado com sucesso`n" -ForegroundColor Green
} else {
    Write-Host "❌ Erro no push`n" -ForegroundColor Red
    exit 1
}

# Passo 3: Criar projeto no Neon
Write-Host "🗄️ Criando banco de dados no Neon..." -ForegroundColor Yellow
$neonOutput = neonctl projects create --name qa-agent-tcs 2>&1

if ($LASTEXITCODE -eq 0 -or $neonOutput -like "*already exists*") {
    Write-Host "✅ Projeto Neon criado/já existe`n" -ForegroundColor Green
    
    # Obter connection string
    Write-Host "🔗 Obtendo DATABASE_URL..." -ForegroundColor Yellow
    $databaseUrl = neonctl connection-string qa-agent-tcs
    
    # Atualizar .env
    if (Test-Path .env) {
        (Get-Content .env) -replace 'DATABASE_URL=.*', "DATABASE_URL=$databaseUrl" | Set-Content .env
    } else {
        Copy-Item .env.example .env
        (Get-Content .env) -replace 'DATABASE_URL=.*', "DATABASE_URL=$databaseUrl" | Set-Content .env
    }
    
    Write-Host "✅ .env atualizado com DATABASE_URL`n" -ForegroundColor Green
} else {
    Write-Host "❌ Erro ao criar projeto Neon`n" -ForegroundColor Red
    exit 1
}

# Passo 4: Executar migrations (schema SQL)
Write-Host "📊 Executando schema no Neon..." -ForegroundColor Yellow
Write-Host "⚠️ Execute manualmente:" -ForegroundColor Magenta
Write-Host "   psql `"$databaseUrl`" -f database/schema.sql`n" -ForegroundColor White

# Passo 5: Deploy na Vercel
Write-Host "☁️ Fazendo deploy na Vercel..." -ForegroundColor Yellow
vercel link --yes
vercel deploy --prod --yes

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ Deploy concluído com sucesso!`n" -ForegroundColor Green
} else {
    Write-Host "`n❌ Erro no deploy Vercel`n" -ForegroundColor Red
    exit 1
}

# Resumo final
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ DEPLOY CONCLUÍDO COM SUCESSO!" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "📝 Próximos passos:`n" -ForegroundColor Yellow
Write-Host "1. Execute o schema SQL no Neon:" -ForegroundColor White
Write-Host "   psql `"$databaseUrl`" -f database/schema.sql`n" -ForegroundColor Gray

Write-Host "2. Acesse o dashboard:" -ForegroundColor White
$vercelUrl = vercel --prod 2>&1 | Select-String -Pattern "https://.*\.vercel\.app" | ForEach-Object { $_.Matches.Value }
if ($vercelUrl) {
    Write-Host "   $vercelUrl/devops`n" -ForegroundColor Cyan
    Start-Process $vercelUrl/devops
}

Write-Host "3. Repositório GitHub:" -ForegroundColor White
Write-Host "   https://github.com/$(git config user.name)/qa-agent-tcs`n" -ForegroundColor Cyan

Write-Host "========================================" -ForegroundColor Cyan
