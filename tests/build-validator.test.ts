/**
 * Build Validator Tests
 * Testes unitários com mocks para validação de builds
 */

import { BuildValidator, BuildRequest, ValidationResult } from '../api/devops/build-validator';
import { LegacyBranchType } from '../lib/legacy-mapper';
import { GitOrchestrator } from '../lib/git-orchestrator';
import { getJediConnector } from '../lib/oracle-connector';

// Mock do Git Orchestrator
jest.mock('../lib/git-orchestrator');
jest.mock('../lib/oracle-connector');

describe('BuildValidator', () => {
  let validator: BuildValidator;
  let mockGitOrchestrator: jest.Mocked<GitOrchestrator>;
  let mockJediConnector: any;

  beforeEach(() => {
    // Criar mocks
    mockGitOrchestrator = {
      isWorkingDirectoryClean: jest.fn(),
      getStatus: jest.fn(),
    } as any;

    mockJediConnector = {
      getReleaseInfo: jest.fn(),
      getObjectsByRelease: jest.fn(),
    };

    (GitOrchestrator as any).mockImplementation(() => mockGitOrchestrator);
    (getJediConnector as jest.Mock).mockResolvedValue(mockJediConnector);

    validator = new BuildValidator('/fake/repo/path');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validate()', () => {
    test('deve aprovar build válido com working directory limpo', async () => {
      // Arrange
      const request: BuildRequest = {
        releaseSprintId: 3674,
        branchName: 'release/2024.04.001',
        branchType: LegacyBranchType.ALINHAMENTO_RELEASE,
        modules: ['FATURAMENTO', 'ESTOQUE']
      };

      mockGitOrchestrator.isWorkingDirectoryClean.mockResolvedValue(true);
      mockJediConnector.getObjectsByRelease.mockResolvedValue([
        { flag_liberado: 'S', nome_objeto: 'TABELA1' },
        { flag_liberado: 'S', nome_objeto: 'PROCEDURE1' }
      ]);
      mockJediConnector.getReleaseInfo.mockResolvedValue({
        status_po: 'APROVADO'
      });

      // Act
      const result = await validator.validate(request);

      // Assert
      expect(result.isValid).toBe(true);
      expect(result.blockers).toHaveLength(0);
      expect(result.errors).toHaveLength(0);
    });

    test('deve bloquear build com working directory sujo', async () => {
      // Arrange
      const request: BuildRequest = {
        releaseSprintId: 3675,
        branchName: 'hotfix/bug-fix',
        branchType: LegacyBranchType.CORRECAO_BUG,
        modules: ['FATURAMENTO']
      };

      mockGitOrchestrator.isWorkingDirectoryClean.mockResolvedValue(false);
      mockGitOrchestrator.getStatus.mockResolvedValue({
        modified: ['units/U_Faturamento.pas', 'database/proc.sql'],
        not_added: [],
        created: [],
        deleted: []
      } as any);

      // Act
      const result = await validator.validate(request);

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.blockers.length).toBeGreaterThan(0);
      expect(result.blockers[0]).toContain('Working directory não está limpo');
    });

    test('deve bloquear build sem aprovação PO quando necessário', async () => {
      // Arrange
      const request: BuildRequest = {
        releaseSprintId: 3676,
        branchName: 'release/2024.04.002',
        branchType: LegacyBranchType.ALINHAMENTO_RELEASE,
        modules: ['FATURAMENTO']
      };

      mockGitOrchestrator.isWorkingDirectoryClean.mockResolvedValue(true);
      mockJediConnector.getObjectsByRelease.mockResolvedValue([
        { flag_liberado: 'S', nome_objeto: 'TABELA1' }
      ]);
      mockJediConnector.getReleaseInfo.mockResolvedValue({
        status_po: 'PENDENTE'
      });

      // Act
      const result = await validator.validate(request);

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.blockers).toContainEqual(
        expect.stringContaining('ainda não foi aprovada pelo PO')
      );
    });

    test('deve bloquear módulos com alterações em tabelas TMP', async () => {
      // Arrange
      const request: BuildRequest = {
        releaseSprintId: 3677,
        branchName: 'feature/nova-feature',
        branchType: LegacyBranchType.MUDANCA_ESCOPO,
        modules: ['Avicultura', 'FATURAMENTO'] // Avicultura está bloqueado
      };

      mockGitOrchestrator.isWorkingDirectoryClean.mockResolvedValue(true);
      mockJediConnector.getObjectsByRelease.mockResolvedValue([
        { flag_liberado: 'S', nome_objeto: 'TABELA1' }
      ]);

      // Act
      const result = await validator.validate(request);

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.stringContaining('módulos estão bloqueados')
      );
    });

    test('deve bloquear tipo de branch "Correção de Script" para geração de EXE', async () => {
      // Arrange
      const request: BuildRequest = {
        releaseSprintId: 3678,
        branchName: 'fix/script-123',
        branchType: LegacyBranchType.CORRECAO_SCRIPT,
        modules: ['FATURAMENTO']
      };

      mockGitOrchestrator.isWorkingDirectoryClean.mockResolvedValue(true);

      // Act
      const result = await validator.validate(request);

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.blockers).toContainEqual(
        expect.stringContaining('não permite geração de executável')
      );
    });

    test('deve permitir build para "Correção Imediata" sem aprovação PO', async () => {
      // Arrange
      const request: BuildRequest = {
        releaseSprintId: 3679,
        branchName: 'hotfix/immediate-fix',
        branchType: LegacyBranchType.CORRECAO_IMEDIATA,
        modules: ['FATURAMENTO']
      };

      mockGitOrchestrator.isWorkingDirectoryClean.mockResolvedValue(true);
      mockJediConnector.getObjectsByRelease.mockResolvedValue([
        { flag_liberado: 'S', nome_objeto: 'PROCEDURE1' }
      ]);
      // Não precisa de aprovação PO para correção imediata

      // Act
      const result = await validator.validate(request);

      // Assert
      expect(result.isValid).toBe(true);
    });
  });

  describe('formatValidationReport()', () => {
    test('deve formatar relatório aprovado corretamente', () => {
      // Arrange
      const result: ValidationResult = {
        isValid: true,
        errors: [],
        warnings: ['Aviso de teste'],
        blockers: [],
        metadata: {
          branchName: 'release/test',
          branchType: 'Alinhamento de Release',
          hasUncommittedChanges: false,
          allObjectsReleased: true,
          poApproved: true,
          timestamp: new Date('2024-04-17T10:00:00Z')
        }
      };

      // Act
      const report = validator.formatValidationReport(result);

      // Assert
      expect(report).toContain('VALIDAÇÃO APROVADA');
      expect(report).toContain('release/test');
      expect(report).toContain('Alinhamento de Release');
    });

    test('deve formatar relatório bloqueado com erros', () => {
      // Arrange
      const result: ValidationResult = {
        isValid: false,
        errors: ['Erro 1', 'Erro 2'],
        warnings: [],
        blockers: ['Bloqueador crítico'],
        metadata: {
          branchName: 'hotfix/test',
          branchType: 'Correção de BUG',
          hasUncommittedChanges: true,
          allObjectsReleased: false,
          poApproved: false,
          timestamp: new Date('2024-04-17T10:00:00Z')
        }
      };

      // Act
      const report = validator.formatValidationReport(result);

      // Assert
      expect(report).toContain('VALIDAÇÃO REPROVADA');
      expect(report).toContain('BLOQUEADORES:');
      expect(report).toContain('Bloqueador crítico');
      expect(report).toContain('ERROS:');
      expect(report).toContain('Erro 1');
    });
  });
});

// Helper para executar testes
if (require.main === module) {
  console.log('🧪 Executando testes do Build Validator...');
  // jest.run() seria executado aqui em ambiente real
}
