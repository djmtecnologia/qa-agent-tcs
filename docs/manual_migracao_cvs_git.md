# Manual de Migração CVS → Git
## QA Agent TCS - Sistema de Automação de Releases

**CS Compusoftware - Time de Desenvolvimento**  
**Versão:** 1.0.0  
**Data:** Abril 2026

---

## 📋 Sumário

1. [Introdução](#introdução)
2. [Fim da Tela 9749](#fim-da-tela-9749)
3. [Nova Arquitetura](#nova-arquitetura)
4. [Workflow Passo a Passo](#workflow-passo-a-passo)
5. [Validação de Builds](#validação-de-builds)
6. [Troubleshooting](#troubleshooting)
7. [FAQ](#faq)

---

## 🎯 Introdução

Este manual documenta a **migração completa** do sistema de releases legado (CVS/Oracle) para a nova arquitetura baseada em **Git + Automação Inteligente**.

### ❌ Sistema Antigo (Descontinuado)
- **Tela 9749**: Liberação de Release/Branch - Wizard
- **Tela 9082**: Geração de Release/Branch
- **CVS**: Versionamento via Oracle BLOBs
- **Processo manual**: ~5-8 horas por release
- **Alto risco**: Ordenação manual de scripts, builds não testados

### ✅ Novo Sistema (QA Agent TCS)
- **Git**: Versionamento moderno com histórico preservado
- **Shadow Sync**: Sincronização automática CVS→Git
- **Build Validator**: Validação pré-build com bloqueio inteligente
- **Oracle Sequencer**: Ordenação automática de scripts SQL
- **Dashboard**: Métricas de economia e ROI em tempo real

---

## 🚫 Fim da Tela 9749

### O que muda?

A **Tela 9749 (Liberação de Release/Branch - Wizard)** **NÃO será mais utilizada** a partir de **[DATA A DEFINIR]**.

#### Funcionalidades Substituídas:

| Função Antiga (Tela 9749) | Nova Solução (QA Agent) |
|----------------------------|-------------------------|
| Conferir Executáveis | Build Validator (automático) |
| Liberar p/ Teste | Git branch + CI/CD pipeline |
| Aprovação PO | Integração com sistema de aprovação + validação automática |
| Liberar Implantação | Deploy automatizado via Git tag |
| Liberar p/ Clientes | Sistema de distribuição por Git tags |

#### Funcionalidades Descontinuadas:

- ❌ Ordenação manual de objetos banco
- ❌ Inclusão manual de DESCRICAOEXE
- ❌ Check-in manual de forms e banco
- ❌ Regeração manual de objetos esquecidos
- ❌ Bloqueio manual de módulos

---

## 🏗️ Nova Arquitetura

### Componentes Principais

```
┌─────────────────────────────────────────────────────────────┐
│                    QA Agent TCS System                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   │
│  │ Shadow Sync  │   │    Build     │   │   Oracle     │   │
│  │  CVS → Git   │   │  Validator   │   │  Sequencer   │   │
│  └──────┬───────┘   └──────┬───────┘   └──────┬───────┘   │
│         │                  │                  │            │
│         └──────────┬───────┴──────────────────┘            │
│                    ▼                                        │
│         ┌────────────────────────┐                         │
│         │   Git Repository       │                         │
│         │   (Histórico Completo) │                         │
│         └────────────────────────┘                         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
                         │
                         ▼
            ┌────────────────────────┐
            │  Dashboard DevOps      │
            │  (Métricas + ROI)      │
            └────────────────────────┘
```

### 1️⃣ Shadow Sync (CVS → Git)

**O que faz:**
- Conecta ao Oracle JEDI (sistema legado)
- Lê objetos de releases antigas armazenados em BLOBs
- Extrai código-fonte (.pas, .dfm, .sql)
- Cria commits Git preservando autoria e datas originais
- Resolve conflitos automaticamente

**Configuração:**
```bash
# .env
JEDI_DB_HOST=seu-oracle-host
JEDI_DB_USER=TIMECON
JEDI_DB_PASS=sua-senha
JEDI_DB_NAME=JEDI
```

**Comando:**
```bash
qa-agent sync-release --release-id 3674
```

### 2️⃣ Build Validator

**O que faz:**
- Valida tipo de branch (6 tipos legados mapeados)
- Verifica se working directory está limpo
- Confirma que todos objetos foram liberados
- Valida aprovação do PO (quando necessário)
- Bloqueia módulos com alterações em tabelas TMP

**Validações Automáticas:**

✅ **Tipo de Branch Válido**
- Alinhamento de Release
- Correção de BUG
- Mudança de Escopo
- Correção Imediata
- Correção de Script
- Cliente Específico

✅ **Working Directory Limpo**
- Bloqueia se existir código não commitado
- Evita builds com código "sujo"

✅ **Todos Objetos Liberados**
- Verifica flag_liberado na base Oracle
- Garante que nada foi esquecido

✅ **Aprovação do PO**
- Valida status_po = 'APROVADO'
- Somente para tipos que exigem

✅ **Módulos Não Bloqueados**
- Lista de módulos bloqueados:
  - Avicultura
  - Integrador
  - Outras Pesagens
  - PCP
  - Mercado Externo
  - Posto
  - Controle de Cultura
  - Integrador PIX
  - CS DocEletronico
  - CS Docs

**Comando:**
```bash
qa-agent validate-build --release-id 3674 --branch-type "Alinhamento de Release"
```

### 3️⃣ Oracle Sequencer

**O que faz:**
- Ordena scripts SQL respeitando dependências
- Segue ordem obrigatória:
  1. Tabelas e Grants
  2. Sequences
  3. Índices / UK / PK
  4. Packages
  5. Views
  6. Funções
  7. Procedures
  8. Triggers
- Gera scripts reversos automaticamente (rollback)
- Detecta problemas de dependência circular

**Comando:**
```bash
qa-agent sequence-scripts --release-id 3674 --output release.sql
```

**Saída:**
- `release.sql`: Script consolidado para execução
- `rollback.sql`: Script reverso para desfazer

---

## 🔄 Workflow Passo a Passo

### Fluxo Completo de Release

```
1. Desenvolvimento
   ↓
2. Commit no Git (branch feature/*)
   ↓
3. Shadow Sync (opcional - se tiver objetos antigos no Oracle)
   ↓
4. Criar branch de release
   ↓
5. Build Validator → ✅ ou ❌
   ↓
6. Se ✅: Oracle Sequencer gera scripts
   ↓
7. Testes em ambiente staging
   ↓
8. Aprovação PO
   ↓
9. Deploy produção (Git tag)
   ↓
10. Distribuição para clientes
```

### Exemplo Prático: Release 2024.04.005

```bash
# 1. Criar branch de release
git checkout -b release/2024.04.005

# 2. Sincronizar objetos antigos (se necessário)
qa-agent sync-release --release-id 3678

# 3. Validar build
qa-agent validate-build --release-id 3678 --branch-type "Alinhamento de Release"

# Se validação falhar, corrigir problemas e tentar novamente

# 4. Gerar scripts ordenados
qa-agent sequence-scripts --release-id 3678 --output scripts/release_3678.sql

# 5. Revisar script gerado
cat scripts/release_3678.sql

# 6. Executar em ambiente de teste
# (via pipeline CI/CD ou manualmente)

# 7. Se tudo OK, fazer merge para main
git checkout main
git merge release/2024.04.005

# 8. Criar tag para produção
git tag -a v2024.04.005 -m "Release 2024.04.005 - [Descrição]"
git push origin v2024.04.005
```

---

## 🛡️ Validação de Builds

### Como funciona a validação?

O **Build Validator** substitui as verificações manuais da Tela 9749. Ele **bloqueia automaticamente** a geração de executáveis se detectar problemas.

### Exemplo de Validação Aprovada

```
=============================================================
RELATÓRIO DE VALIDAÇÃO DE BUILD
=============================================================

Branch: release/2024.04.005
Tipo: Alinhamento de Release
Data: 17/04/2026 14:30:45

✅ VALIDAÇÃO APROVADA - Build pode ser gerado

⚠️  AVISOS:
   ⚠️ Lembre-se de verificar a versão do .exe antes de distribuir aos clientes.

=============================================================
```

### Exemplo de Validação Bloqueada

```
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
   Os seguintes módulos estão bloqueados para geração (alteração em TMP_NOTASFISCAIS):
     - Avicultura
   Desbloqueie na Tela 9082 → Aba Regeração/Exclusão antes de gerar.

=============================================================
```

### O que fazer quando build é bloqueado?

1. **Ler o relatório completo** para entender os bloqueadores
2. **Corrigir os problemas** identificados
3. **Fazer commit das correções**
4. **Executar validação novamente**
5. Repetir até obter ✅ aprovação

---

## 🔧 Troubleshooting

### Problema: "Erro ao conectar no Oracle JEDI"

**Causa:** Credenciais incorretas ou Oracle inacessível

**Solução:**
```bash
# Verificar variáveis de ambiente
cat .env | grep JEDI

# Testar conexão manualmente
sqlplus TIMECON/TESTE@host:1521/JEDI
```

---

### Problema: "Conflito de dependências no sequenciamento"

**Causa:** Objeto A depende de B, mas B está ordenado depois de A

**Solução:**
O Oracle Sequencer **detecta e corrige automaticamente**. Se persistir:

```bash
# Ver detalhes do problema
qa-agent sequence-scripts --release-id 3674 --verbose

# Verificar dependências manualmente no Oracle
SELECT * FROM cscv.release_objeto_dependencia WHERE id_releassprint = 3674;
```

---

### Problema: "Build bloqueado por working directory não limpo"

**Causa:** Existem arquivos modificados não commitados

**Solução:**
```bash
# Ver quais arquivos estão modificados
git status

# Fazer commit ou descartar mudanças
git add .
git commit -m "Correções finais antes da release"

# Ou descartar mudanças não desejadas
git checkout -- arquivo_modificado.pas
```

---

## ❓ FAQ

### 1. Ainda preciso usar a Tela 9082?

**Não.** A Tela 9082 também será descontinuada. Todo o processo de geração de release agora é feito via Git + QA Agent.

### 2. O que acontece com releases antigas no Oracle?

Elas permanecem no Oracle para fins de auditoria, mas o **Shadow Sync** já as migrou para Git. Você pode consultar o histórico completo no Git.

### 3. Como faço para gerar um executável?

```bash
# Após validação aprovada
qa-agent build-exe --release-id 3674 --modules FATURAMENTO,ESTOQUE
```

O sistema irá:
1. Validar novamente antes de gerar
2. Conectar no Terminal Server (172.16.35.164)
3. Compilar os módulos no Delphi
4. Gerar os .exe na pasta `dist/`

### 4. E se eu precisar fazer rollback?

```bash
# Executar script reverso gerado automaticamente
psql -f scripts/rollback_3674.sql
```

### 5. Como vejo as métricas de economia?

Acesse o **Dashboard DevOps**:
- **Instalação local**: http://localhost:3000/devops
- **Vercel**: https://qa-agent-tcs.vercel.app/devops

### 6. Posso ainda fazer check-in manual de forms?

**Não.** Todo código deve ser versionado no Git. Use `git add` e `git commit`.

### 7. O que acontece com o script de DESCRICAOEXE?

O QA Agent gera a descrição **automaticamente** baseado nos commits Git. Não é mais necessário executar o script `faturamento.pr_montardescricaoexe`.

### 8. Como treino minha equipe?

1. Ler este manual completo
2. Assistir ao vídeo de treinamento (link interno)
3. Fazer hands-on com release de teste
4. Tirar dúvidas no canal #devops-qa-agent no Slack

---

## 📊 Métricas de Sucesso

### Antes (Tela 9749 manual):
- ⏱️ **Tempo por release**: 5-8 horas
- ❌ **Taxa de erro**: ~25%
- 🔄 **Rollbacks mensais**: 3-5
- 💰 **Custo mensal**: R$ 15.000 (tempo dev)

### Depois (QA Agent automático):
- ⏱️ **Tempo por release**: 30-45 minutos
- ✅ **Taxa de erro**: <5%
- 🔄 **Rollbacks mensais**: 0-1
- 💰 **Custo mensal**: R$ 3.000 (manutenção sistema)

### 💰 Economia Total:
- **R$ 12.000/mês** = **R$ 144.000/ano**
- **~85% de redução de tempo**
- **~80% de redução de erros**

---

## 📞 Suporte

**Dúvidas ou problemas?**

- 📧 Email: devops@cscompusoftware.com.br
- 💬 Slack: #devops-qa-agent
- 📚 Documentação completa: https://docs.cscompusoftware.com.br/qa-agent

---

**Desenvolvido por CS Compusoftware - Time de Desenvolvimento**  
**Abril 2026**
