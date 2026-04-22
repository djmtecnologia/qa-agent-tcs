/**
 * Build Validator
 * Impede geração de .exe Delphi se não atender critérios de qualidade
 * Substitui validações manuais da antiga Tela 9082
 */

import { GitOrchestrator } from '@/lib/git-orchestrator';
import { LegacyBranchMapper, LegacyBranchType } from '@/lib/legacy-mapper';
import { getJediConnector } from '@/lib/oracle-connector';

interface ReleasedObjectFlag {
  flag_liberado?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  blockers: string[];
  metadata: {
    branchName: string;
    branchType: string;
    hasUncommittedChanges: boolean;
    allObjectsReleased: boolean;
    poApproved: boolean;
    timestamp: Date;
  };
}

export interface BuildRequest {
  releaseSprintId: number;
  branchName: string;
  branchType: LegacyBranchType;
  modules: string[]; // Lista de módulos .exe a gerar (ex: ['FATURAMENTO', 'ESTOQUE'])
  targetClients?: string[]; // Para tipo "Cliente Específico"
}

export class BuildValidator {
  private gitOrchestrator: GitOrchestrator;

  constructor(repoPath: string) {
    this.gitOrchestrator = new GitOrchestrator(repoPath);
  }

  /**
   * Valida se pode gerar build
   * Baseado nas regras do manual (páginas 2, 4-5)
   */
  async validate(request: BuildRequest): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const blockers: string[] = [];
    const validationRules = LegacyBranchMapper.getValidationRules(request.branchType);

    console.log(`🔍 Validando build para release ${request.releaseSprintId}...`);

    // 1. Validar tipo de branch
    const branchTypeValid = await this.validateBranchType(request.branchType);
    if (!branchTypeValid.isValid) {
      blockers.push(...branchTypeValid.errors);
    }

    // 2. Validar se pode gerar EXE para este tipo de branch
    const canGenerateExe = LegacyBranchMapper.canGenerateExe(request.branchType);
    if (!canGenerateExe) {
      blockers.push(
        `Tipo de branch "${request.branchType}" não permite geração de executável. ` +
        `Apenas scripts SQL são permitidos.`
      );
    }

    // 3. Validar working directory limpo
    let cleanWorkingDir = { isValid: true, errors: [] as string[] };
    if (validationRules.requiresCleanWorkingDirectory) {
      cleanWorkingDir = await this.validateCleanWorkingDirectory();
      if (!cleanWorkingDir.isValid) {
        blockers.push(...cleanWorkingDir.errors);
      }
    }

    // 4. Validar que todos objetos foram liberados
    let allObjectsReleased = { isValid: true, errors: [] as string[] };
    if (validationRules.requiresAllObjectsReleased) {
      allObjectsReleased = await this.validateAllObjectsReleased(request.releaseSprintId);
      if (!allObjectsReleased.isValid) {
        // Baseado no manual página 2: "Antes de gerar, confirme com o time se todos os objetos já foram liberados"
        blockers.push(...allObjectsReleased.errors);
      }
    }

    // 5. Validar versão correta do EXE
    const versionValid = await this.validateExeVersion();
    if (!versionValid.isValid) {
      warnings.push(...versionValid.errors);
    }

    // 6. Validar aprovação PO (se necessário)
    let poApproved = true;
    
    if (validationRules.requiresPOApproval) {
      const poValidation = await this.validatePOApproval(request.releaseSprintId);
      poApproved = poValidation.isValid;
      
      if (!poApproved) {
        blockers.push(...poValidation.errors);
      }
    }

    // 7. Validar bloqueio de módulos (Tabelas TMP)
    const moduleBlockValid = await this.validateModuleBlocks(request);
    if (!moduleBlockValid.isValid) {
      errors.push(...moduleBlockValid.errors);
    }

    // Resultado final
    const isValid = blockers.length === 0;

    return {
      isValid,
      errors,
      warnings,
      blockers,
      metadata: {
        branchName: request.branchName,
        branchType: request.branchType,
        hasUncommittedChanges: !cleanWorkingDir.isValid,
        allObjectsReleased: allObjectsReleased.isValid,
        poApproved,
        timestamp: new Date()
      }
    };
  }

  /**
   * Valida tipo de branch
   */
  private async validateBranchType(type: LegacyBranchType): Promise<{ isValid: boolean; errors: string[] }> {
    if (!LegacyBranchMapper.isValidBranchType(type)) {
      return {
        isValid: false,
        errors: [
          `Tipo de branch inválido: "${type}". Tipos válidos: ${Object.values(LegacyBranchType).join(', ')}`
        ]
      };
    }

    return { isValid: true, errors: [] };
  }

  /**
   * Valida working directory limpo (sem código "sujo")
   * Baseado no manual: "verificar a versão correta do .exe para evitar a criação de versões não testadas"
   */
  private async validateCleanWorkingDirectory(): Promise<{ isValid: boolean; errors: string[] }> {
    const isClean = await this.gitOrchestrator.isWorkingDirectoryClean();
    
    if (!isClean) {
      const status = await this.gitOrchestrator.getStatus();
      const filesChanged = [
        ...status.modified,
        ...status.not_added,
        ...status.created,
        ...status.deleted
      ];

      return {
        isValid: false,
        errors: [
          `Working directory não está limpo. ${filesChanged.length} arquivo(s) modificado(s):`,
          ...filesChanged.slice(0, 5).map(f => `  - ${f}`),
          filesChanged.length > 5 ? `  ... e mais ${filesChanged.length - 5} arquivo(s)` : ''
        ].filter(Boolean)
      };
    }

    return { isValid: true, errors: [] };
  }

  /**
   * Valida que todos os objetos da release foram liberados
   */
  private async validateAllObjectsReleased(releaseSprintId: number): Promise<{ isValid: boolean; errors: string[] }> {
    try {
      const jedi = await getJediConnector();
      const objects = await jedi.getObjectsByRelease(releaseSprintId);
      
      // Verificar se existem objetos não liberados (flag_liberado = 'N')
      // Nota: assumindo que existe uma coluna flag_liberado na tabela
      const notReleasedCount = (objects as ReleasedObjectFlag[]).filter(
        (obj) => obj.flag_liberado === 'N'
      ).length;
      
      if (notReleasedCount > 0) {
        return {
          isValid: false,
          errors: [
            `Existem ${notReleasedCount} objeto(s) ainda não liberado(s). `,
            `Verifique a Tela 9082 e libere todos os objetos antes de gerar o executável.`
          ]
        };
      }

      return { isValid: true, errors: [] };
    } catch (error) {
      return {
        isValid: false,
        errors: [`Erro ao validar objetos liberados: ${error}`]
      };
    }
  }

  /**
   * Valida versão do executável
   */
  private async validateExeVersion(): Promise<{ isValid: boolean; errors: string[] }> {
    // Lógica para validar que a versão do .exe é compatível
    // Por enquanto, apenas warning
    return {
      isValid: true,
      errors: [
        `⚠️ Lembre-se de verificar a versão do .exe antes de distribuir aos clientes.`
      ]
    };
  }

  /**
   * Valida aprovação do PO
   */
  private async validatePOApproval(releaseSprintId: number): Promise<{ isValid: boolean; errors: string[] }> {
    try {
      const jedi = await getJediConnector();
      const releaseInfo = await jedi.getReleaseInfo(releaseSprintId);
      
      // Assumindo que existe um campo status_po na release
      if (releaseInfo?.status_po !== 'APROVADO') {
        return {
          isValid: false,
          errors: [
            `Release ${releaseSprintId} ainda não foi aprovada pelo PO.`,
            `Execute o fluxo "Aprovação PO" na Tela 9749 antes de gerar executável.`
          ]
        };
      }

      return { isValid: true, errors: [] };
    } catch (error) {
      return {
        isValid: false,
        errors: [`Erro ao validar aprovação PO: ${error}`]
      };
    }
  }

  /**
   * Valida bloqueio de módulos
   * Baseado no manual página 8: "Bloqueio de Módulos e Tabelas TMP"
   */
  private async validateModuleBlocks(request: BuildRequest): Promise<{ isValid: boolean; errors: string[] }> {
    const blockedModules = [
      'Avicultura',
      'Integrador',
      'Outras Pesagens',
      'PCP',
      'Mercado Externo',
      'Posto',
      'Controle de Cultura',
      'Integrador PIX',
      'CS DocEletronico',
      'CS Docs'
    ];

    const requestedBlockedModules = request.modules.filter(m => 
      blockedModules.some(blocked => m.toUpperCase().includes(blocked.toUpperCase()))
    );

    if (requestedBlockedModules.length > 0) {
      return {
        isValid: false,
        errors: [
          `Os seguintes módulos estão bloqueados para geração (alteração em TMP_NOTASFISCAIS):`,
          ...requestedBlockedModules.map(m => `  - ${m}`),
          `Desbloqueie na Tela 9082 → Aba Regeração/Exclusão antes de gerar.`
        ]
      };
    }

    return { isValid: true, errors: [] };
  }

  /**
   * Gera relatório de validação em formato legível
   */
  formatValidationReport(result: ValidationResult): string {
    const lines: string[] = [];
    
    lines.push('='.repeat(60));
    lines.push('RELATÓRIO DE VALIDAÇÃO DE BUILD');
    lines.push('='.repeat(60));
    lines.push('');
    lines.push(`Branch: ${result.metadata.branchName}`);
    lines.push(`Tipo: ${result.metadata.branchType}`);
    lines.push(`Data: ${result.metadata.timestamp.toLocaleString('pt-BR')}`);
    lines.push('');
    
    if (result.isValid) {
      lines.push('✅ VALIDAÇÃO APROVADA - Build pode ser gerado');
    } else {
      lines.push('❌ VALIDAÇÃO REPROVADA - Build bloqueado');
    }
    
    lines.push('');
    
    if (result.blockers.length > 0) {
      lines.push('🚫 BLOQUEADORES:');
      result.blockers.forEach(b => lines.push(`   ${b}`));
      lines.push('');
    }
    
    if (result.errors.length > 0) {
      lines.push('❌ ERROS:');
      result.errors.forEach(e => lines.push(`   ${e}`));
      lines.push('');
    }
    
    if (result.warnings.length > 0) {
      lines.push('⚠️  AVISOS:');
      result.warnings.forEach(w => lines.push(`   ${w}`));
      lines.push('');
    }
    
    lines.push('='.repeat(60));
    
    return lines.join('\n');
  }
}
