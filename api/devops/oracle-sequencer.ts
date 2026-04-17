/**
 * Oracle Sequencer
 * Ordena scripts SQL respeitando dependências entre objetos
 * Gera scripts reversos automaticamente
 * Baseado no manual páginas 6-7
 */

import { getJediConnector, JediReleaseObject } from '@/lib/oracle-connector';

export interface SequencedObject {
  id: number;
  name: string;
  type: string;
  owner: string;
  ordenacao: number;
  dependencies: string[];
  sqlScript: string;
  reverseScript?: string;
}

export interface SequenceResult {
  objects: SequencedObject[];
  dependencyGraph: Map<string, string[]>;
  errors: string[];
  warnings: string[];
  stats: {
    totalObjects: number;
    tabelas: number;
    sequences: number;
    indices: number;
    packages: number;
    views: number;
    funcoes: number;
    procedures: number;
    triggers: number;
  };
}

/**
 * Ordem obrigatória conforme manual página 6
 */
const MANDATORY_ORDER = {
  'TABLE': 10,
  'GRANT': 20,
  'SEQUENCE': 30,
  'INDEX': 40,
  'UNIQUE': 50,
  'PRIMARY KEY': 60,
  'PACKAGE': 70,
  'VIEW': 80,
  'FUNCTION': 90,
  'PROCEDURE': 100,
  'TRIGGER': 110
};

export class OracleSequencer {
  /**
   * Ordena objetos de uma release respeitando dependências
   */
  async sequence(releaseSprintId: number): Promise<SequenceResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const jedi = await getJediConnector();
      
      // 1. Buscar objetos
      const rawObjects = await jedi.getObjectsByRelease(releaseSprintId);
      console.log(`📦 ${rawObjects.length} objetos encontrados`);

      // 2. Buscar dependências
      const dependencies = await jedi.getObjectDependencies(releaseSprintId);
      console.log(`🔗 ${dependencies.length} dependências encontradas`);

      // 3. Criar grafo de dependências
      const dependencyGraph = this.buildDependencyGraph(rawObjects, dependencies);

      // 4. Aplicar ordenação base (tipo de objeto)
      let objects = this.applyBaseOrdering(rawObjects);

      // 5. Resolver dependências dentro de cada tipo
      objects = this.resolveDependencies(objects, dependencyGraph);

      // 6. Validar ordenação (Script da página 6)
      const validationErrors = await this.validateOrdering(releaseSprintId);
      if (validationErrors.length > 0) {
        warnings.push(
          `Problemas de ordenação detectados (${validationErrors.length} conflitos):`,
          ...validationErrors.slice(0, 5).map(e => 
            `  - ${e.objeto} (ordem ${e.ordenacao}) depende de ${e.objeto_dependencia} (ordem ${e.ordenacao_dependencia})`
          )
        );
      }

      // 7. Gerar scripts reversos
      const sequencedObjects = objects.map(obj => this.generateReverseScript(obj));

      // 8. Estatísticas
      const stats = this.calculateStats(sequencedObjects);

      return {
        objects: sequencedObjects,
        dependencyGraph,
        errors,
        warnings,
        stats
      };

    } catch (error) {
      errors.push(`Erro ao sequenciar objetos: ${error}`);
      return {
        objects: [],
        dependencyGraph: new Map(),
        errors,
        warnings,
        stats: this.emptyStats()
      };
    }
  }

  /**
   * Constrói grafo de dependências
   */
  private buildDependencyGraph(
    objects: JediReleaseObject[],
    dependencies: Array<{ nome_objeto: string; objeto_dependencia: string }>
  ): Map<string, string[]> {
    const graph = new Map<string, string[]>();

    // Inicializar todos os objetos no grafo
    for (const obj of objects) {
      if (!graph.has(obj.nome_objeto)) {
        graph.set(obj.nome_objeto, []);
      }
    }

    // Adicionar dependências
    for (const dep of dependencies) {
      const deps = graph.get(dep.nome_objeto) || [];
      deps.push(dep.objeto_dependencia);
      graph.set(dep.nome_objeto, deps);
    }

    return graph;
  }

  /**
   * Aplica ordenação base por tipo de objeto
   * Baseado na ordem obrigatória do manual
   */
  private applyBaseOrdering(objects: JediReleaseObject[]): SequencedObject[] {
    return objects.map((obj, index) => {
      const baseOrder = MANDATORY_ORDER[obj.tipo_objeto.toUpperCase() as keyof typeof MANDATORY_ORDER] || 999;
      const ordenacao = baseOrder * 1000 + index; // Criar folga conforme script página 6

      return {
        id: obj.id_releaseobj,
        name: obj.nome_objeto,
        type: obj.tipo_objeto,
        owner: obj.owner,
        ordenacao,
        dependencies: [],
        sqlScript: obj.codigo_fonte ? obj.codigo_fonte.toString('utf-8') : '-- Sem código'
      };
    }).sort((a, b) => a.ordenacao - b.ordenacao);
  }

  /**
   * Resolve dependências entre objetos do mesmo tipo
   */
  private resolveDependencies(
    objects: SequencedObject[],
    dependencyGraph: Map<string, string[]>
  ): SequencedObject[] {
    // Criar mapa de objetos por nome para busca rápida
    const objectMap = new Map(objects.map(obj => [obj.name, obj]));

    // Para cada objeto, adicionar suas dependências
    for (const obj of objects) {
      const deps = dependencyGraph.get(obj.name) || [];
      obj.dependencies = deps;

      // Se o objeto depende de outro do mesmo tipo, ajustar ordenação
      for (const depName of deps) {
        const depObj = objectMap.get(depName);
        if (depObj && depObj.type === obj.type && depObj.ordenacao >= obj.ordenacao) {
          // Mover dependência para antes
          depObj.ordenacao = obj.ordenacao - 10;
        }
      }
    }

    // Reordenar
    return objects.sort((a, b) => a.ordenacao - b.ordenacao);
  }

  /**
   * Valida ordenação (Script da página 6)
   */
  private async validateOrdering(releaseSprintId: number): Promise<Array<{
    objeto: string;
    ordenacao: number;
    objeto_dependencia: string;
    ordenacao_dependencia: number;
  }>> {
    try {
      const jedi = await getJediConnector();
      return await jedi.validateOrdering(releaseSprintId);
    } catch (error) {
      console.error('Erro ao validar ordenação:', error);
      return [];
    }
  }

  /**
   * Gera script reverso para rollback
   * Substitui o antigo Script_Reverso.txt manual
   */
  private generateReverseScript(obj: SequencedObject): SequencedObject {
    let reverseScript = '';

    switch (obj.type.toUpperCase()) {
      case 'TABLE':
        reverseScript = `DROP TABLE ${obj.owner}.${obj.name} CASCADE CONSTRAINTS;`;
        break;

      case 'SEQUENCE':
        reverseScript = `DROP SEQUENCE ${obj.owner}.${obj.name};`;
        break;

      case 'INDEX':
        reverseScript = `DROP INDEX ${obj.owner}.${obj.name};`;
        break;

      case 'VIEW':
        reverseScript = `DROP VIEW ${obj.owner}.${obj.name};`;
        break;

      case 'PACKAGE':
        reverseScript = `DROP PACKAGE ${obj.owner}.${obj.name};`;
        break;

      case 'FUNCTION':
        reverseScript = `DROP FUNCTION ${obj.owner}.${obj.name};`;
        break;

      case 'PROCEDURE':
        reverseScript = `DROP PROCEDURE ${obj.owner}.${obj.name};`;
        break;

      case 'TRIGGER':
        reverseScript = `DROP TRIGGER ${obj.owner}.${obj.name};`;
        break;

      default:
        reverseScript = `-- Script reverso não disponível para tipo ${obj.type}`;
    }

    return {
      ...obj,
      reverseScript
    };
  }

  /**
   * Calcula estatísticas
   */
  private calculateStats(objects: SequencedObject[]) {
    return {
      totalObjects: objects.length,
      tabelas: objects.filter(o => o.type === 'TABLE').length,
      sequences: objects.filter(o => o.type === 'SEQUENCE').length,
      indices: objects.filter(o => o.type === 'INDEX').length,
      packages: objects.filter(o => o.type === 'PACKAGE').length,
      views: objects.filter(o => o.type === 'VIEW').length,
      funcoes: objects.filter(o => o.type === 'FUNCTION').length,
      procedures: objects.filter(o => o.type === 'PROCEDURE').length,
      triggers: objects.filter(o => o.type === 'TRIGGER').length
    };
  }

  private emptyStats() {
    return {
      totalObjects: 0,
      tabelas: 0,
      sequences: 0,
      indices: 0,
      packages: 0,
      views: 0,
      funcoes: 0,
      procedures: 0,
      triggers: 0
    };
  }

  /**
   * Gera arquivo SQL consolidado
   */
  generateConsolidatedScript(result: SequenceResult): string {
    const lines: string[] = [];

    lines.push('-- ========================================');
    lines.push('-- Script Consolidado de Release');
    lines.push(`-- Gerado automaticamente em: ${new Date().toLocaleString('pt-BR')}`);
    lines.push(`-- Total de objetos: ${result.stats.totalObjects}`);
    lines.push('-- ========================================');
    lines.push('');

    // Adicionar objetos em ordem
    for (const obj of result.objects) {
      lines.push(`-- [${obj.ordenacao}] ${obj.type}: ${obj.name}`);
      if (obj.dependencies.length > 0) {
        lines.push(`-- Dependências: ${obj.dependencies.join(', ')}`);
      }
      lines.push('');
      lines.push(obj.sqlScript);
      lines.push('');
      lines.push('-- FINALBARRA'); // Regra crítica página 7
      lines.push('/');
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Gera arquivo de rollback
   */
  generateRollbackScript(result: SequenceResult): string {
    const lines: string[] = [];

    lines.push('-- ========================================');
    lines.push('-- Script de Rollback (Reverso)');
    lines.push(`-- Gerado automaticamente em: ${new Date().toLocaleString('pt-BR')}`);
    lines.push('-- ATENÇÃO: Execute este script se precisar desfazer a release');
    lines.push('-- ========================================');
    lines.push('');

    // Reverso é na ordem INVERSA
    const reversed = [...result.objects].reverse();

    for (const obj of reversed) {
      if (obj.reverseScript) {
        lines.push(`-- Reverso de: ${obj.type} ${obj.name}`);
        lines.push(obj.reverseScript);
        lines.push('');
      }
    }

    return lines.join('\n');
  }
}
