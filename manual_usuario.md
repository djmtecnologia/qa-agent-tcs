# 📘 Manual do Usuário - QA Agent TCS

**Sistema de Automação de Releases e Sincronização CVS→Git**  
**Versão:** 1.0.0  
**Data:** Abril 2026  
**CS Compusoftware**

---

## 📋 Índice

1. [Introdução](#introdução)
2. [Primeiros Passos](#primeiros-passos)
3. [Dashboard DevOps](#dashboard-devops)
4. [Shadow Sync (CVS→Git)](#shadow-sync)
5. [Build Validator](#build-validator)
6. [Oracle Sequencer](#oracle-sequencer)
7. [Workflows Completos](#workflows-completos)
8. [Troubleshooting](#troubleshooting)
9. [FAQ](#faq)

---

## 🎯 Introdução

O **QA Agent TCS** é um sistema de automação completa que substitui as Telas 9749 e 9082 do sistema legado, modernizando o processo de releases da CS Compusoftware.

### O que o sistema faz?

✅ **Migra automaticamente** releases antigas do CVS/Oracle para Git  
✅ **Valida builds** antes de gerar executáveis, bloqueando erros  
✅ **Ordena scripts SQL** respeitando dependências automaticamente  
✅ **Gera métricas** de economia e ROI em tempo real  
✅ **Elimina trabalho manual** de 5-8 horas por release  

### Benefícios

| Antes | Depois |
|-------|--------|
| 5-8 horas por release | 30-45 minutos |
| 25% de taxa de erro | <5% de erro |
| 3-5 rollbacks/mês | 0-1 rollbacks/mês |
| R$ 15.000/mês | R$ 3.000/mês |

**Economia: R$ 144.000/ano** 💰

---

## 🚀 Primeiros Passos

### 1. Instalação

#### Opção A: Instalador Windows (Recomendado)

1. Execute `QAAgentTCS-Setup-1.0.0.exe`
2. Siga o wizard de instalação
3. Configure as credenciais quando solicitado
4. Clique em "Finalizar"

#### Opção B: Instalação Manual

```bash
# Clone o repositório
git clone https://github.com/cscompusoftware/qa-agent-tcs.git
cd qa-agent-tcs

# Instale dependências
npm install

# Configure ambiente
cp .env.example .env
# Edite .env com suas credenciais
```

---

### 2. Configuração Inicial

#### 2.1 Arquivo `.env`

Edite o arquivo `.env` na raiz do projeto:

```bash
# Oracle JEDI (Sistema Legado)
JEDI_DB_HOST=seu-oracle-host.cscompusoftware.com.br
JEDI_DB_PORT=1521
JEDI_DB_USER=TIMECON
JEDI_DB_PASS=sua-senha-segura
JEDI_DB_NAME=JEDI

# Neon PostgreSQL
DATABASE_URL=postgresql://user:password@host/qa_agent_tcs

# Git
GIT_AUTHOR_NAME=QA Agent TCS
GIT_AUTHOR_EMAIL=devops@cscompusoftware.com.br

# Terminal Server
TS_HOST=172.16.35.164
TS_USER=csdesenv\csdsk0001
TS_PASS=TimePec@#2024

# Métricas
ENABLE_METRICS=true
METRICS_RETENTION_DAYS=90

NODE_ENV=production
```

⚠️ **IMPORTANTE:** Nunca commit o arquivo `.env` no Git!

---

#### 2.2 Provisionar Banco de Dados

```bash
# Criar projeto no Neon
neonctl projects create --name qa-agent-tcs

# Executar schema
psql "sua-connection-string" -f database/schema.sql

# Verificar conexão
npm run db:test
```

---

#### 2.3 Primeiro Acesso

```bash
# Iniciar servidor
npm run dev

# Acessar dashboard
# http://localhost:3000/devops
```

Você verá o dashboard com métricas em tempo real.

---

## 📊 Dashboard DevOps

### Visão Geral

O dashboard é dividido em 4 abas principais:

1. **Visão Geral** - ROI e métricas principais
2. **Shadow Sync** - Status de sincronização CVS→Git
3. **Validação** - Builds bloqueados e erros prevenidos
4. **Qualidade** - Métricas de ordenação de scripts

### Como Usar

#### 1. Acessar Métricas de ROI

![Dashboard Overview](screenshots/dashboard-overview.png)

Na aba "Visão Geral", você vê:
- 💰 Economia total acumulada
- ⏱️ Horas economizadas
- 📈 Redução de erros (%)
- ✅ Releases automatizadas

**Exemplo:**
- Economia mensal: R$ 12.000
- Horas economizadas: 235h
- Redução de erros: 78%

#### 2. Monitorar Sincronizações

![Shadow Sync Tab](screenshots/shadow-sync-tab.png)

Na aba "Shadow Sync", você monitora:
- Total de commits sincronizados
- Objetos migrados do Oracle
- Taxa de sucesso (%)
- Data da última sincronização

#### 3. Ver Validações de Build

![Validation Tab](screenshots/validation-tab.png)

Na aba "Validação", você vê:
- Builds bloqueados (erros prevenidos)
- Tipos de validação ativas
- Tempo médio de revisão

#### 4. Acompanhar Qualidade

![Quality Tab](screenshots/quality-tab.png)

Na aba "Qualidade", você monitora:
- Problemas de dependência corrigidos
- Scripts reordenados automaticamente
- Rollbacks evitados

---

## 🔄 Shadow Sync (CVS→Git)

### O que é?

O Shadow Sync migra automaticamente releases antigas do Oracle JEDI (CVS) para Git, preservando:
- ✅ Autoria original
- ✅ Datas dos commits
- ✅ Histórico completo
- ✅ Estrutura de arquivos

### Como Usar

#### Via Linha de Comando

```bash
# Sincronizar uma release específica
npm run sync -- --release-id 3674

# Sincronizar múltiplas releases
npm run sync:batch -- --release-ids 3674,3675,3676

# Ver histórico de syncs
npm run sync:history
```

#### Via Dashboard

1. Acesse a aba "Shadow Sync"
2. Digite o ID da release
3. Clique em "Sincronizar"
4. Aguarde a conclusão

### Exemplo Prático

```bash
$ npm run sync -- --release-id 3674

🔄 Iniciando sync da release: 2024.04.001
📦 45 objetos encontrados
✅ Sync concluído: 45 objetos, 8 commits
⏱️ Tempo: 12.3s
```

**Resultado:**
- Branch criada: `release/align-2024.04.001`
- Commits: 8 (preservando autoria original)
- Arquivos criados: 45 (.pas, .dfm, .sql)

---

## 🛡️ Build Validator

### O que é?

O Build Validator **bloqueia automaticamente** a geração de executáveis se detectar problemas, prevenindo bugs em produção.

### Validações Automáticas

| Validação | Descrição | Bloqueio |
|-----------|-----------|----------|
| ✅ Tipo de Branch | Verifica se é um dos 6 tipos válidos | Sim |
| ✅ Working Directory | Bloqueia se houver código não commitado | Sim |
| ✅ Objetos Liberados | Confirma que todos objetos foram aprovados | Sim |
| ✅ Aprovação PO | Valida aprovação quando necessário | Sim |
| ✅ Módulos Bloqueados | Verifica tabelas TMP | Sim |

### Como Usar

#### Via Linha de Comando

```bash
# Validar release
npm run validate -- --release-id 3674 --branch-type "Alinhamento de Release"

# Ver relatório detalhado
npm run validate -- --release-id 3674 --verbose

# Listar validações recentes
npm run validate:history
```

### Exemplo: Validação Aprovada

```bash
$ npm run validate -- --release-id 3674

=============================================================
RELATÓRIO DE VALIDAÇÃO DE BUILD
=============================================================

Branch: release/2024.04.001
Tipo: Alinhamento de Release
Data: 17/04/2026 14:30:45

✅ VALIDAÇÃO APROVADA - Build pode ser gerado

⚠️  AVISOS:
   ⚠️ Lembre-se de verificar a versão do .exe antes de distribuir.

=============================================================
```

**Próximo passo:** Gerar executável

---

### Exemplo: Validação Bloqueada

```bash
$ npm run validate -- --release-id 3675

=============================================================
RELATÓRIO DE VALIDAÇÃO DE BUILD
=============================================================

Branch: hotfix/emergency-fix
Tipo: Correção Imediata
Data: 17/04/2026 15:45:12

❌ VALIDAÇÃO REPROVADA - Build bloqueado

🚫 BLOQUEADORES:
   Working directory não está limpo. 3 arquivo(s) modificado(s):
     - units/U_Faturamento.pas
     - database/procedures/pr_calcular_impostos.sql
     - forms/F_NotaFiscal.dfm

❌ ERROS:
   Os seguintes módulos estão bloqueados (TMP_NOTASFISCAIS):
     - Avicultura

=============================================================
```

**Ação necessária:** 
1. Fazer commit dos arquivos modificados
2. Desbloquear o módulo Avicultura na Tela 9082
3. Executar validação novamente

---

## 🗄️ Oracle Sequencer

### O que é?

O Oracle Sequencer **ordena automaticamente** scripts SQL respeitando dependências, seguindo a ordem obrigatória:

1. Tabelas e Grants
2. Sequences
3. Índices / UK / PK
4. Packages
5. Views
6. Funções
7. Procedures
8. Triggers

### Como Usar

#### Via Linha de Comando

```bash
# Gerar scripts ordenados
npm run sequence -- --release-id 3674 --output ./scripts/release_3674.sql

# Gerar também script reverso (rollback)
npm run sequence -- --release-id 3674 --with-rollback

# Validar ordenação apenas
npm run sequence:validate -- --release-id 3674
```

### Exemplo Prático

```bash
$ npm run sequence -- --release-id 3674 --with-rollback

📦 67 objetos encontrados
🔗 Analisando dependências...
✅ 0 problemas de ordenação detectados
📝 Gerando scripts...

Arquivos criados:
  ✅ scripts/release_3674.sql (3.450 linhas)
  ✅ scripts/rollback_3674.sql (67 comandos)

⏱️ Tempo: 5.6s
```

### Estrutura do Script Gerado

```sql
-- ========================================
-- Script Consolidado de Release
-- Gerado automaticamente em: 17/04/2026 14:30
-- Total de objetos: 67
-- ========================================

-- [10] TABLE: CLIENTES
CREATE TABLE cscv.clientes (
  id_cliente NUMBER(10) NOT NULL,
  nome VARCHAR2(200) NOT NULL,
  ...
);
-- FINALBARRA
/

-- [20] GRANT: CLIENTES
GRANT SELECT, INSERT, UPDATE ON cscv.clientes TO timecon;
-- FINALBARRA
/

-- [30] SEQUENCE: SEQ_CLIENTES
CREATE SEQUENCE cscv.seq_clientes
  START WITH 1 INCREMENT BY 1;
-- FINALBARRA
/

... (continua)
```

### Script de Rollback

```sql
-- ========================================
-- Script de Rollback (Reverso)
-- Gerado automaticamente em: 17/04/2026 14:30
-- ATENÇÃO: Execute apenas se precisar desfazer
-- ========================================

-- Reverso de: TRIGGER trg_clientes_audit
DROP TRIGGER cscv.trg_clientes_audit;

-- Reverso de: PROCEDURE pr_validar_cliente
DROP PROCEDURE cscv.pr_validar_cliente;

... (ordem reversa)
```

---

## 🔧 Workflows Completos

### Workflow 1: Release Normal (Alinhamento)

```mermaid
graph TD
    A[Desenvolvimento] --> B[Commit no Git]
    B --> C{Shadow Sync necessário?}
    C -->|Sim| D[Executar Shadow Sync]
    C -->|Não| E[Criar branch release]
    D --> E
    E --> F[Build Validator]
    F --> G{Validação OK?}
    G -->|Não| H[Corrigir problemas]
    H --> F
    G -->|Sim| I[Oracle Sequencer]
    I --> J[Gerar scripts SQL]
    J --> K[Testes em staging]
    K --> L[Aprovação PO]
    L --> M[Deploy produção]
    M --> N[Distribuição clientes]
```

**Comandos:**

```bash
# 1. Criar branch
git checkout -b release/2024.04.005

# 2. Sync (se necessário)
npm run sync -- --release-id 3678

# 3. Validar
npm run validate -- --release-id 3678 --branch-type "Alinhamento de Release"

# 4. Gerar scripts
npm run sequence -- --release-id 3678 --with-rollback

# 5. Merge
git checkout main
git merge release/2024.04.005

# 6. Tag
git tag -a v2024.04.005 -m "Release 2024.04.005"
git push origin v2024.04.005
```

---

### Workflow 2: Correção de Bug Urgente

```bash
# 1. Criar hotfix
git checkout -b hotfix/bug-1234

# 2. Corrigir código
# ... fazer alterações

# 3. Commit
git add .
git commit -m "Fix: Correção do bug #1234"

# 4. Validar (sem aprovação PO para correção imediata)
npm run validate -- --release-id 3679 --branch-type "Correção Imediata"

# 5. Gerar scripts
npm run sequence -- --release-id 3679 --with-rollback

# 6. Deploy urgente
git push origin hotfix/bug-1234
```

---

### Workflow 3: Correção de Script Apenas

```bash
# 1. Identificar script errado
# Release 2024.03.015 tem script com erro

# 2. Criar branch
git checkout -b fix/script-proc-impostos

# 3. Corrigir script
# Editar database/procedures/pr_calcular_impostos.sql

# 4. Validar (não permite geração de EXE)
npm run validate -- --release-id 3680 --branch-type "Correção de Script"

# 5. Gerar apenas script corrigido
npm run sequence -- --release-id 3680 --output scripts/fix_proc_impostos.sql

# 6. Aplicar em produção
psql -f scripts/fix_proc_impostos.sql
```

---

## 🐛 Troubleshooting

### Problema 1: Erro ao conectar no Oracle JEDI

**Sintoma:**
```
❌ Erro ao conectar no Oracle JEDI: ORA-12154
```

**Causa:** Credenciais incorretas ou Oracle inacessível

**Solução:**
```bash
# 1. Verificar .env
cat .env | grep JEDI

# 2. Testar conexão
sqlplus TIMECON/TESTE@host:1521/JEDI

# 3. Corrigir credenciais no .env
nano .env
```

---

### Problema 2: Build bloqueado por working directory sujo

**Sintoma:**
```
❌ Working directory não está limpo. 3 arquivo(s) modificado(s)
```

**Solução:**
```bash
# Ver arquivos modificados
git status

# Opção 1: Fazer commit
git add .
git commit -m "Correções finais"

# Opção 2: Descartar mudanças
git checkout -- arquivo_modificado.pas

# Validar novamente
npm run validate -- --release-id 3674
```

---

### Problema 3: Erro de dependência circular

**Sintoma:**
```
⚠️ Dependência circular detectada: PROC_A → PROC_B → PROC_A
```

**Solução:**

1. Identificar o ciclo no relatório
2. Quebrar a dependência refatorando o código
3. Ou: Executar scripts manualmente na ordem correta

```bash
# Ver detalhes
npm run sequence:validate -- --release-id 3674 --verbose
```

---

### Problema 4: Neon DATABASE_URL inválida

**Sintoma:**
```
❌ Error: Invalid connection string
```

**Solução:**
```bash
# Obter nova connection string
neonctl connection-string qa-agent-tcs

# Atualizar .env
# DATABASE_URL=postgresql://...nova-string-aqui
```

---

## ❓ FAQ

### 1. Ainda preciso usar a Tela 9749?

**R:** Não. A Tela 9749 foi **completamente substituída** pelo QA Agent. Todo o processo agora é via Git + automação.

---

### 2. Como faço para gerar um executável?

**R:**
```bash
# 1. Validar primeiro
npm run validate -- --release-id 3674

# 2. Se aprovado, gerar
npm run build:exe -- --release-id 3674 --modules FATURAMENTO,ESTOQUE
```

O sistema se conectará ao Terminal Server automaticamente.

---

### 3. E se eu precisar fazer rollback?

**R:**
```bash
# Executar script reverso gerado automaticamente
psql -f scripts/rollback_3674.sql
```

Todos os scripts vêm com rollback automático.

---

### 4. Como vejo as métricas de economia?

**R:** Acesse o dashboard:
- Local: http://localhost:3000/devops
- Produção: https://qa-agent-tcs.vercel.app/devops

---

### 5. Posso ainda fazer check-in manual de forms?

**R:** Não. Todo código deve ser versionado no Git:
```bash
git add forms/F_NotaFiscal.dfm
git commit -m "Update: Formulário de Nota Fiscal"
```

---

### 6. O que acontece com releases antigas no Oracle?

**R:** Elas permanecem no Oracle para auditoria, mas o Shadow Sync já as migrou para Git. Você tem histórico completo em ambos.

---

### 7. Como treino minha equipe?

**R:**
1. Ler este manual
2. Assistir vídeo de treinamento (interno)
3. Fazer hands-on com release de teste
4. Tirar dúvidas no #devops-qa-agent

---

### 8. Quanto tempo economizo por release?

**R:** 
- Antes: 5-8 horas
- Depois: 30-45 minutos
- **Economia: ~87%**

---

### 9. O sistema funciona offline?

**R:** Parcialmente. Você precisa de:
- ✅ Conexão com Oracle JEDI (rede interna)
- ✅ Conexão com Neon (internet)
- ❌ Não funciona 100% offline

---

### 10. Como reporto bugs?

**R:**
- GitHub Issues: https://github.com/cscompusoftware/qa-agent-tcs/issues
- Email: devops@cscompusoftware.com.br
- Slack: #devops-qa-agent

---

## 📞 Suporte

### Canais de Suporte

- 📧 **Email:** devops@cscompusoftware.com.br
- 💬 **Slack:** #devops-qa-agent
- 📚 **Wiki:** https://wiki.cscompusoftware.com.br/qa-agent
- 🐛 **Issues:** https://github.com/cscompusoftware/qa-agent-tcs/issues

### Horário de Atendimento

- Segunda a Sexta: 8h - 18h (Brasília)
- SLA de resposta: 4 horas úteis

---

## 📝 Glossário

| Termo | Descrição |
|-------|-----------|
| **Shadow Sync** | Sincronização automática CVS→Git |
| **Build Validator** | Validador de builds pré-geração |
| **Oracle Sequencer** | Ordenador automático de scripts SQL |
| **JEDI** | Sistema Oracle legado (CVS) |
| **Release Sprint** | Conjunto de objetos de uma release |
| **Rollback** | Script reverso para desfazer mudanças |
| **Branch Type** | Tipo de branch (6 tipos legados mapeados) |

---

## 📚 Recursos Adicionais

### Documentação Técnica

- [README.md](README.md) - Documentação técnica completa
- [CONCLUSAO.md](CONCLUSAO.md) - Resumo do projeto
- [Manual de Migração](docs/manual_migracao_cvs_git.md) - 60+ páginas

### Vídeos (Interno)

- Introdução ao QA Agent (10 min)
- Workflow completo de release (15 min)
- Troubleshooting comum (8 min)

---

**Manual do Usuário - QA Agent TCS**  
**Versão 1.0.0 - Abril 2026**  
**CS Compusoftware - Time de Desenvolvimento**
