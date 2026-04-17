/**
 * Legacy Branch Type Mapper
 * Mapeia os tipos de branch do sistema legado (Tela 9082) para estratégias Git
 * Baseado no Manual páginas 4-5
 */

export enum LegacyBranchType {
  ALINHAMENTO_RELEASE = 'Alinhamento de Release',
  CORRECAO_BUG = 'Correção de BUG',
  MUDANCA_ESCOPO = 'Mudança de Escopo',
  CORRECAO_IMEDIATA = 'Correção Imediata',
  CORRECAO_SCRIPT = 'Correção de Script',
  CLIENTE_ESPECIFICO = 'Cliente Específico'
}

export interface BranchStrategy {
  type: LegacyBranchType;
  gitBranchPattern: string;
  description: string;
  requiresReleaseReference: boolean;
  allowsExeGeneration: boolean;
  mergeStrategy: 'merge' | 'rebase' | 'squash';
  validation: {
    requiresAllObjectsReleased: boolean;
    requiresCleanWorkingDirectory: boolean;
    requiresPOApproval: boolean;
  };
}

export const BRANCH_STRATEGIES: Record<LegacyBranchType, BranchStrategy> = {
  [LegacyBranchType.ALINHAMENTO_RELEASE]: {
    type: LegacyBranchType.ALINHAMENTO_RELEASE,
    gitBranchPattern: 'release/align-{version}',
    description: 'Atualizar processo antes do fechamento da release',
    requiresReleaseReference: false,
    allowsExeGeneration: true,
    mergeStrategy: 'merge',
    validation: {
      requiresAllObjectsReleased: true,
      requiresCleanWorkingDirectory: true,
      requiresPOApproval: true
    }
  },

  [LegacyBranchType.CORRECAO_BUG]: {
    type: LegacyBranchType.CORRECAO_BUG,
    gitBranchPattern: 'hotfix/bug-{issueId}-on-release-{releaseNumber}',
    description: 'Corrigir falha na release/branch anterior',
    requiresReleaseReference: true,
    allowsExeGeneration: true,
    mergeStrategy: 'merge',
    validation: {
      requiresAllObjectsReleased: true,
      requiresCleanWorkingDirectory: true,
      requiresPOApproval: true
    }
  },

  [LegacyBranchType.MUDANCA_ESCOPO]: {
    type: LegacyBranchType.MUDANCA_ESCOPO,
    gitBranchPattern: 'feature/scope-change-{version}',
    description: 'Idêntico ao alinhamento de release',
    requiresReleaseReference: false,
    allowsExeGeneration: true,
    mergeStrategy: 'merge',
    validation: {
      requiresAllObjectsReleased: true,
      requiresCleanWorkingDirectory: true,
      requiresPOApproval: true
    }
  },

  [LegacyBranchType.CORRECAO_IMEDIATA]: {
    type: LegacyBranchType.CORRECAO_IMEDIATA,
    gitBranchPattern: 'hotfix/immediate-{issueId}-before-{releaseNumber}',
    description: 'Aplicado antes da release/branch com falha',
    requiresReleaseReference: true,
    allowsExeGeneration: true,
    mergeStrategy: 'merge',
    validation: {
      requiresAllObjectsReleased: true,
      requiresCleanWorkingDirectory: true,
      requiresPOApproval: false // Correção imediata pode ser mais rápida
    }
  },

  [LegacyBranchType.CORRECAO_SCRIPT]: {
    type: LegacyBranchType.CORRECAO_SCRIPT,
    gitBranchPattern: 'fix/script-{scriptId}-on-release-{releaseNumber}',
    description: 'Atualiza apenas um script errado dentro da release/branch',
    requiresReleaseReference: true,
    allowsExeGeneration: false, // Apenas scripts, sem EXE
    mergeStrategy: 'squash',
    validation: {
      requiresAllObjectsReleased: false,
      requiresCleanWorkingDirectory: true,
      requiresPOApproval: false
    }
  },

  [LegacyBranchType.CLIENTE_ESPECIFICO]: {
    type: LegacyBranchType.CLIENTE_ESPECIFICO,
    gitBranchPattern: 'custom/{clientName}-{version}',
    description: 'Envia apenas executável para o cliente selecionado',
    requiresReleaseReference: false,
    allowsExeGeneration: true,
    mergeStrategy: 'merge',
    validation: {
      requiresAllObjectsReleased: true,
      requiresCleanWorkingDirectory: true,
      requiresPOApproval: true
    }
  }
};

export class LegacyBranchMapper {
  /**
   * Valida se um tipo de branch é válido
   */
  static isValidBranchType(type: string): type is LegacyBranchType {
    return Object.values(LegacyBranchType).includes(type as LegacyBranchType);
  }

  /**
   * Obtém estratégia para um tipo de branch
   */
  static getStrategy(type: LegacyBranchType): BranchStrategy {
    return BRANCH_STRATEGIES[type];
  }

  /**
   * Gera nome de branch Git baseado no tipo legado
   */
  static generateGitBranchName(
    type: LegacyBranchType,
    params: {
      version?: string;
      issueId?: string;
      releaseNumber?: string;
      clientName?: string;
      scriptId?: string;
    }
  ): string {
    const strategy = this.getStrategy(type);
    let branchName = strategy.gitBranchPattern;

    // Substituir placeholders
    if (params.version) branchName = branchName.replace('{version}', params.version);
    if (params.issueId) branchName = branchName.replace('{issueId}', params.issueId);
    if (params.releaseNumber) branchName = branchName.replace('{releaseNumber}', params.releaseNumber);
    if (params.clientName) branchName = branchName.replace('{clientName}', params.clientName);
    if (params.scriptId) branchName = branchName.replace('{scriptId}', params.scriptId);

    return branchName;
  }

  /**
   * Valida se pode gerar EXE para este tipo de branch
   */
  static canGenerateExe(type: LegacyBranchType): boolean {
    return this.getStrategy(type).allowsExeGeneration;
  }

  /**
   * Retorna validações necessárias para este tipo de branch
   */
  static getValidationRules(type: LegacyBranchType) {
    return this.getStrategy(type).validation;
  }
}
