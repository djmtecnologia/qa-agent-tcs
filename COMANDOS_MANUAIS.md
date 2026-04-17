# 🔧 Comandos Manuais - Deploy Passo a Passo

Se preferir executar cada comando manualmente, siga esta sequência:

---

## ✅ PASSO 0: Inicializar Git (OBRIGATÓRIO)

```powershell
# Execute na pasta qa-agent-tcs
git init
git config user.name "QA Agent TCS"
git config user.email "devops@cscompusoftware.com.br"
git branch -M main
git add .
git commit -m "Initial commit: QA Agent TCS"
```

**✅ Resultado esperado:**
```
[main (root-commit) abc1234] Initial commit: QA Agent TCS
 26 files changed, 5000+ insertions(+)
```

---

## ✅ PASSO 1: Criar Repositório GitHub

```powershell
gh repo create qa-agent-tcs --public --source=. --remote=origin --description="Sistema de Automação de Releases"
```

**✅ Resultado esperado:**
```
✓ Created repository cscompusoftware/qa-agent-tcs on GitHub
✓ Added remote https://github.com/cscompusoftware/qa-agent-tcs.git
```

---

## ✅ PASSO 2: Enviar Código para GitHub

```powershell
git push -u origin main
```

**✅ Resultado esperado:**
```
Enumerating objects: 30, done.
Writing objects: 100% (30/30), done.
To https://github.com/cscompusoftware/qa-agent-tcs.git
 * [new branch]      main -> main
```

---

## ✅ PASSO 3: Criar Projeto no Neon

```powershell
neonctl projects create --name qa-agent-tcs
```

**✅ Resultado esperado:**
```
Created project qa-agent-tcs
Project ID: bright-sound-12345678
```

---

## ✅ PASSO 4: Obter e Salvar DATABASE_URL

```powershell
# Obter connection string
neonctl connection-string qa-agent-tcs

# Copie o resultado (algo como):
# postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb
```

**Salve no .env:**
```powershell
# Se .env não existe, copie do exemplo
if (!(Test-Path .env)) { Copy-Item .env.example .env }

# Edite manualmente ou use:
notepad .env
```

No arquivo `.env`, cole a DATABASE_URL:
```
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb
```

---

## ✅ PASSO 5: Executar Schema SQL no Neon

```powershell
# Substitua pela sua DATABASE_URL do passo anterior
psql "postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb" -f database\schema.sql
```

**✅ Resultado esperado:**
```
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE INDEX
CREATE INDEX
INSERT 0 3
...
```

---

## ✅ PASSO 6: Deploy na Vercel

```powershell
# Conectar projeto
vercel link --yes
```

**Responda as perguntas:**
- Set up and deploy "~/qa-agent-tcs"? **Y**
- Which scope? **Sua conta**
- Link to existing project? **N**
- What's your project's name? **qa-agent-tcs**
- In which directory is your code located? **./**

**Depois faça deploy:**
```powershell
vercel deploy --prod --yes
```

**✅ Resultado esperado:**
```
🔗  Production: https://qa-agent-tcs.vercel.app [1m]
📝  Deployed to production. Run `vercel --prod` to overwrite later.
```

---

## ✅ PASSO 7: Verificar Deploy

Acesse:
- **Dashboard:** https://qa-agent-tcs.vercel.app/devops
- **Health Check:** https://qa-agent-tcs.vercel.app/api/health

---

## 📋 Checklist Final

Após executar todos os passos:

- [ ] ✅ Git inicializado (`git init`)
- [ ] ✅ Commit inicial criado
- [ ] ✅ Repositório GitHub criado
- [ ] ✅ Código enviado para GitHub (`git push`)
- [ ] ✅ Projeto Neon criado
- [ ] ✅ DATABASE_URL salva no .env
- [ ] ✅ Schema SQL executado no Neon
- [ ] ✅ Deploy Vercel concluído
- [ ] ✅ Dashboard acessível

---

## 🐛 Troubleshooting

### "git não é reconhecido"
```powershell
winget install Git.Git
# Ou baixe em: https://git-scm.com
```

### "gh não é reconhecido"
```powershell
winget install GitHub.cli
# Ou: scoop install gh
```

### "neonctl não é reconhecido"
```powershell
npm install -g neonctl
```

### "vercel não é reconhecido"
```powershell
npm install -g vercel
```

### "psql não é reconhecido"
Baixe PostgreSQL:
- https://www.postgresql.org/download/windows/
- Ou instale apenas o cliente psql

### Repositório já existe no GitHub
```powershell
# Se o repo já existe, apenas adicione o remote:
git remote add origin https://github.com/seu-usuario/qa-agent-tcs.git
git push -u origin main --force
```

---

## ⚡ Atalho: Use o Script Automático

Se preferir fazer tudo automaticamente:

```powershell
.\deploy-completo.bat
```

Este script faz **todos os passos acima** automaticamente! 🚀

---

## 📞 Ajuda

Se encontrar problemas:
- Consulte `DEPLOY_RAPIDO.md`
- Veja `README.md`
- Ou execute comando por comando seguindo este guia
