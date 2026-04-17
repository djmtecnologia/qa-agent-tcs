/**
 * Git Orchestrator
 * Automatiza operações Git preservando autoria e histórico do CVS legado
 */

import simpleGit, { SimpleGit, SimpleGitOptions } from 'simple-git';
import { LegacyBranchMapper, LegacyBranchType } from './legacy-mapper';
import path from 'path';
import fs from 'fs/promises';

export interface GitAuthor {
  name: string;
  email: string;
  date?: Date;
}

export interface GitCommitInfo {
  message: string;
  author: GitAuthor;
  files: Array<{
    path: string;
    content: string | Buffer;
  }>;
}

export class GitOrchestrator {
  private git: SimpleGit;
  private repoPath: string;

  constructor(repoPath: string) {
    this.repoPath = repoPath;
    
    const options: Partial<SimpleGitOptions> = {
      baseDir: repoPath,
      binary: 'git',
      maxConcurrentProcesses: 6,
      trimmed: false
    };

    this.git = simpleGit(options);
  }

  /**
   * Inicializa repositório Git se não existir
   */
  async init(): Promise<void> {
    const isRepo = await this.git.checkIsRepo();
    if (!isRepo) {
      await this.git.init();
      console.log('✅ Repositório Git inicializado');
    }
  }

  /**
   * Cria branch baseado em tipo legado
   */
  async createLegacyBranch(
    type: LegacyBranchType,
    params: {
      version?: string;
      issueId?: string;
      releaseNumber?: string;
      clientName?: string;
      scriptId?: string;
    },
    fromBranch: string = 'main'
  ): Promise<string> {
    const branchName = LegacyBranchMapper.generateGitBranchName(type, params);
    
    // Verificar se branch já existe
    const branches = await this.git.branchLocal();
    if (branches.all.includes(branchName)) {
      console.log(`⚠️ Branch ${branchName} já existe`);
      return branchName;
    }

    // Criar branch
    await this.git.checkoutBranch(branchName, fromBranch);
    console.log(`✅ Branch criado: ${branchName}`);
    
    return branchName;
  }

  /**
   * Commit com autoria preservada do sistema legado
   * Mantém nome de usuário e data originais do Oracle
   */
  async commitWithLegacyAuthor(commitInfo: GitCommitInfo): Promise<void> {
    // Escrever arquivos
    for (const file of commitInfo.files) {
      const filePath = path.join(this.repoPath, file.path);
      const dirPath = path.dirname(filePath);
      
      // Criar diretório se não existir
      await fs.mkdir(dirPath, { recursive: true });
      
      // Escrever conteúdo
      await fs.writeFile(filePath, file.content);
    }

    // Adicionar ao staging
    const filePaths = commitInfo.files.map(f => f.path);
    await this.git.add(filePaths);

    // Commit com autor customizado
    const authorDate = commitInfo.author.date 
      ? commitInfo.author.date.toISOString() 
      : new Date().toISOString();

    await this.git.env({
      GIT_AUTHOR_NAME: commitInfo.author.name,
      GIT_AUTHOR_EMAIL: commitInfo.author.email,
      GIT_AUTHOR_DATE: authorDate,
      GIT_COMMITTER_NAME: commitInfo.author.name,
      GIT_COMMITTER_EMAIL: commitInfo.author.email,
      GIT_COMMITTER_DATE: authorDate
    }).commit(commitInfo.message);

    console.log(`✅ Commit criado: ${commitInfo.message} (autor: ${commitInfo.author.name})`);
  }

  /**
   * Auto-resolve de conflitos simples
   * Estratégia: aceitar versão mais recente (theirs)
   */
  async autoResolveMergeConflicts(): Promise<boolean> {
    try {
      const status = await this.git.status();
      
      if (status.conflicted.length === 0) {
        return true; // Sem conflitos
      }

      console.log(`⚠️ Conflitos detectados em ${status.conflicted.length} arquivo(s)`);
      
      // Para cada arquivo em conflito, aceitar versão "theirs"
      for (const file of status.conflicted) {
        await this.git.raw(['checkout', '--theirs', file]);
        await this.git.add(file);
        console.log(`✅ Conflito resolvido (theirs): ${file}`);
      }

      return true;
    } catch (error) {
      console.error('❌ Erro ao resolver conflitos automaticamente:', error);
      return false;
    }
  }

  /**
   * Merge com auto-resolução de conflitos
   */
  async mergeWithAutoResolve(
    sourceBranch: string,
    targetBranch: string,
    strategy: 'merge' | 'rebase' | 'squash' = 'merge'
  ): Promise<boolean> {
    try {
      // Checkout na branch alvo
      await this.git.checkout(targetBranch);

      if (strategy === 'merge') {
        await this.git.merge([sourceBranch]);
      } else if (strategy === 'rebase') {
        await this.git.rebase([sourceBranch]);
      } else if (strategy === 'squash') {
        await this.git.merge(['--squash', sourceBranch]);
      }

      // Tentar resolver conflitos automaticamente
      const resolved = await this.autoResolveMergeConflicts();
      
      if (resolved) {
        // Se houver conflitos resolvidos, fazer commit
        const status = await this.git.status();
        if (status.staged.length > 0) {
          await this.git.commit(`Merge ${sourceBranch} into ${targetBranch} (auto-resolved)`);
        }
        console.log(`✅ Merge concluído: ${sourceBranch} → ${targetBranch}`);
        return true;
      }

      return false;
    } catch (error) {
      console.error(`❌ Erro no merge: ${error}`);
      return false;
    }
  }

  /**
   * Verifica se working directory está limpo
   */
  async isWorkingDirectoryClean(): Promise<boolean> {
    const status = await this.git.status();
    return status.isClean();
  }

  /**
   * Obtém status do repositório
   */
  async getStatus() {
    return await this.git.status();
  }

  /**
   * Lista branches
   */
  async listBranches() {
    return await this.git.branchLocal();
  }

  /**
   * Obtém histórico de commits
   */
  async getLog(maxCount: number = 50) {
    return await this.git.log({ maxCount });
  }
}
