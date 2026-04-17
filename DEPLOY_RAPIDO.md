# 🚀 Guia Rápido de Deploy - QA Agent TCS

## ❌ Erro: Script PowerShell Bloqueado

Se você viu este erro:
```
O arquivo não está assinado digitalmente. Não é possível executar este script...
```

**Existem 3 soluções:**

---

## ✅ SOLUÇÃO 1: Use o arquivo .BAT (RECOMENDADO - MAIS FÁCIL)

```cmd
deploy.bat
```

✅ **Não requer permissões especiais**  
✅ **Funciona imediatamente**  
✅ **Faz exatamente a mesma coisa que o .ps1**

---

## ✅ SOLUÇÃO 2: Desbloquear Execução do PowerShell

Execute **como Administrador**:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Depois execute:
```powershell
.\deploy.ps1
```

---

## ✅ SOLUÇÃO 3: Executar Comandos Manualmente

Se preferir controle total, execute um por um:

### 3.1 Criar Repositório GitHub
```powershell
gh repo create qa-agent-tcs --public --source=. --remote=origin --description="Sistema de Automação de Releases"
```

### 3.2 Push para GitHub
```powershell
git push -u origin main
```

### 3.3 Criar Projeto Neon
```powershell
neonctl projects create --name qa-agent-tcs
```

### 3.4 Obter Connection String
```powershell
$env:DATABASE_URL = $(neonctl connection-string qa-agent-tcs)
echo $env:DATABASE_URL
```

### 3.5 Executar Schema SQL
```powershell
# Copie a DATABASE_URL do comando anterior
psql "postgresql://..." -f database/schema.sql
```

### 3.6 Deploy Vercel
```powershell
vercel link --yes
vercel deploy --prod --yes
```

---

## 🎯 Opção Mais Rápida

**Execute apenas:**
```cmd
deploy.bat
```

Depois:
```powershell
# Pegue a DATABASE_URL que aparece no console
psql "sua-database-url-aqui" -f database\schema.sql
```

---

## 📝 Checklist Pós-Deploy

- [ ] ✅ Repositório criado no GitHub
- [ ] ✅ Código enviado (git push)
- [ ] ✅ Projeto Neon criado
- [ ] ✅ Schema SQL executado no Neon
- [ ] ✅ Deploy Vercel concluído
- [ ] ✅ Dashboard acessível
- [ ] ✅ .env configurado com credenciais Oracle

---

## 🌐 URLs Importantes

Após o deploy, você terá:

- **Dashboard:** https://qa-agent-tcs.vercel.app/devops
- **GitHub:** https://github.com/seu-usuario/qa-agent-tcs
- **API Health:** https://qa-agent-tcs.vercel.app/api/health

---

## ⚠️ Troubleshooting

### "gh não é reconhecido"
```powershell
winget install GitHub.cli
# ou
scoop install gh
```

### "vercel não é reconhecido"
```powershell
npm install -g vercel
```

### "neonctl não é reconhecido"
```powershell
npm install -g neonctl
```

### "psql não é reconhecido"
Baixe PostgreSQL Client:
https://www.postgresql.org/download/windows/

---

## 💡 Dica Importante

**Use o `deploy.bat`** - é a forma mais simples e não requer permissões especiais!

```cmd
deploy.bat
```

Pronto! 🚀
