/**
 * Shadow Sync Engine - CVS to Git
 * Sincroniza objetos do Oracle JEDI (CVS legado) para Git moderno
 * Preserva autoria, datas e histórico
 */

import { getJediConnector, JediReleaseObject, JediReleaseSprint } from '@/lib/oracle-connector';
import { GitOrchestrator, GitCommitInfo } from '@/lib/git-orchestrator';
import { LegacyBranchMapper, LegacyBranchType } from '@/lib/legacy-mapper';
import path from 'path';
import fs from 'fs/promises';

export interface SyncResult {
  success: boolean;
  releaseNumber: string;
  branchName: string;
  objectsSynced: number;
  commitsCreated: number;
  errors: string[];
  timeTaken: number;
}

export interface SyncMetrics {
  totalReleases: number;
  totalObjects: number;
  totalCommits: number;
  failedSyncs: number;
  averageTimePerRelease: number;
  lastSyncDate: Date;
}

export class ShadowSyncEngine {
  private gitOrchestrator: GitOrchestrator;
  private repoBasePath: string;

  constructor(repoBasePath: string) {
    this.repoBasePath = repoBasePath;
    this.gitOrchestrator = new GitOrchestrator(repoBasePath);
  }

  /**
   * Sincroniza uma release específica do Oracle para Git
   */
  async syncRelease(releaseSprintId: number): Promise<SyncResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let objectsSynced = 0;
    let commitsCreated = 0;

    try {
      // Conectar ao Oracle
      const jedi = await getJediConnector();

      // Buscar informações da release
      const releaseInfo = await jedi.getReleaseInfo(releaseSprintId);
      if (!releaseInfo) {
        throw new Error(`Release ${releaseSprintId} não encontrada no JEDI`);
      }

      console.log(`🔄 Iniciando sync da release: ${releaseInfo.numero_release}`);

      // Validar tipo de branch
      if (!LegacyBranchMapper.isValidBranchType(releaseInfo.tipo_branch)) {
        throw new Error(`Tipo de branch inválido: ${releaseInfo.tipo_branch}`);
      }

      // Criar branch Git baseado no tipo legado
      const branchName = await this.gitOrchestrator.createLegacyBranch(
        releaseInfo.tipo_branch as LegacyBranchType,
        { version: releaseInfo.numero_release },
        'main'
      );

      // Buscar objetos da release
      const objects = await jedi.getObjectsByRelease(releaseSprintId);
      console.log(`📦 ${objects.length} objetos encontrados`);

      // Agrupar objetos por tipo para fazer commits organizados
      const objectsByType = this.groupObjectsByType(objects);

      // Criar commits para cada tipo de objeto
      for (const [tipo, objs] of Object.entries(objectsByType)) {
        const commitInfo = await this.createCommitFromObjects(
          tipo,
          objs,
          releaseInfo
        );

        await this.gitOrchestrator.commitWithLegacyAuthor(commitInfo);
        commitsCreated++;
        objectsSynced += objs.length;
      }

      // Calcular tempo decorrido
      const timeTaken = Date.now() - startTime;

      console.log(`✅ Sync concluído: ${objectsSynced} objetos, ${commitsCreated} commits`);

      return {
        success: true,
        releaseNumber: releaseInfo.numero_release,
        branchName,
        objectsSynced,
        commitsCreated,
        errors,
        timeTaken
      };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      errors.push(errorMsg);
      console.error(`❌ Erro no sync: ${errorMsg}`);

      return {
        success: false,
        releaseNumber: 'unknown',
        branchName: 'unknown',
        objectsSynced,
        commitsCreated,
        errors,
        timeTaken: Date.now() - startTime
      };
    }
  }

  /**
   * Agrupa objetos por tipo para commits organizados
   */
  private groupObjectsByType(objects: JediReleaseObject[]): Record<string, JediReleaseObject[]> {
    const grouped: Record<string, JediReleaseObject[]> = {};

    for (const obj of objects) {
      if (!grouped[obj.tipo_objeto]) {
        grouped[obj.tipo_objeto] = [];
      }
      grouped[obj.tipo_objeto].push(obj);
    }

    return grouped;
  }

  /**
   * Cria estrutura de commit a partir de objetos
   */
  private async createCommitFromObjects(
    tipoObjeto: string,
    objects: JediReleaseObject[],
    releaseInfo: JediReleaseSprint
  ): Promise<GitCommitInfo> {
    const files: Array<{ path: string; content: string | Buffer }> = [];

    for (const obj of objects) {
      const filePath = this.getFilePathForObject(obj);
      const content = obj.codigo_fonte || Buffer.from('-- Sem código fonte disponível');
      
      files.push({ path: filePath, content });
    }

    // Determinar autor (pegar do primeiro objeto ou usar padrão)
    const author = {
      name: objects[0]?.usuario || 'Sistema CVS',
      email: `${objects[0]?.usuario || 'sistema'}@cscompusoftware.com.br`,
      date: objects[0]?.data_criacao || new Date()
    };

    const message = `${tipoObjeto}: ${objects.length} objeto(s) - Release ${releaseInfo.numero_release}\n\n` +
                   objects.map(o => `- ${o.nome_objeto} (v${o.versao})`).join('\n');

    return {
      message,
      author,
      files
    };
  }

  /**
   * Determina caminho do arquivo baseado no tipo e nome do objeto
   */
  private getFilePathForObject(obj: JediReleaseObject): string {
    const extension = this.getExtensionForType(obj.tipo_objeto);
    const baseDir = this.getDirectoryForType(obj.tipo_objeto);
    
    return path.join(baseDir, obj.owner.toLowerCase(), `${obj.nome_objeto}${extension}`);
  }

  /**
   * Retorna extensão de arquivo baseado no tipo de objeto Oracle
   */
  private getExtensionForType(tipo: string): string {
    const mapping: Record<string, string> = {
      'TABLE': '.sql',
      'SEQUENCE': '.sql',
      'INDEX': '.sql',
      'PACKAGE': '.pks',
      'PACKAGE BODY': '.pkb',
      'VIEW': '.sql',
      'FUNCTION': '.sql',
      'PROCEDURE': '.sql',
      'TRIGGER': '.sql',
      'FORM': '.dfm',
      'UNIT': '.pas'
    };

    return mapping[tipo.toUpperCase()] || '.sql';
  }

  /**
   * Retorna diretório baseado no tipo de objeto
   */
  private getDirectoryForType(tipo: string): string {
    const mapping: Record<string, string> = {
      'TABLE': 'database/tables',
      'SEQUENCE': 'database/sequences',
      'INDEX': 'database/indexes',
      'PACKAGE': 'database/packages',
      'PACKAGE BODY': 'database/packages',
      'VIEW': 'database/views',
      'FUNCTION': 'database/functions',
      'PROCEDURE': 'database/procedures',
      'TRIGGER': 'database/triggers',
      'FORM': 'forms',
      'UNIT': 'units'
    };

    return mapping[tipo.toUpperCase()] || 'database/misc';
  }

  /**
   * Sincroniza múltiplas releases em lote
   */
  async syncMultipleReleases(releaseIds: number[]): Promise<SyncResult[]> {
    const results: SyncResult[] = [];

    for (const releaseId of releaseIds) {
      const result = await this.syncRelease(releaseId);
      results.push(result);
      
      // Pequena pausa entre syncs para não sobrecarregar Oracle
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return results;
  }

  /**
   * Gera métricas de sincronização
   */
  async generateMetrics(results: SyncResult[]): Promise<SyncMetrics> {
    const totalReleases = results.length;
    const successfulSyncs = results.filter(r => r.success);
    const totalObjects = successfulSyncs.reduce((sum, r) => sum + r.objectsSynced, 0);
    const totalCommits = successfulSyncs.reduce((sum, r) => sum + r.commitsCreated, 0);
    const failedSyncs = results.length - successfulSyncs.length;
    const averageTime = successfulSyncs.reduce((sum, r) => sum + r.timeTaken, 0) / successfulSyncs.length;

    return {
      totalReleases,
      totalObjects,
      totalCommits,
      failedSyncs,
      averageTimePerRelease: averageTime,
      lastSyncDate: new Date()
    };
  }
}
