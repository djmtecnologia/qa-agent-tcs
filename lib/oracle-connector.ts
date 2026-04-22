/**
 * Oracle JEDI Connector
 * Conecta ao sistema legado Oracle para extrair objetos de release
 */

import oracledb from 'oracledb';
import dotenv from 'dotenv';

dotenv.config();

export interface JediReleaseObject {
  id_releaseobj: number;
  id_releassprint: number;
  nome_objeto: string;
  tipo_objeto: string;
  ordenacao: number;
  owner: string;
  versao: string;
  usuario: string;
  codigo_fonte?: Buffer; // BLOB do código
  data_criacao: Date;
}

export interface JediReleaseSprint {
  id_releassprint: number;
  id_projeto: number;
  numero_release: string;
  descricao: string;
  tipo_branch: string;
  status: string;
  data_geracao: Date;
  status_po?: string;
}

export class OracleJediConnector {
  private connection: oracledb.Connection | null = null;

  async connect(): Promise<void> {
    const config = {
      user: process.env.JEDI_DB_USER || 'TIMECON',
      password: process.env.JEDI_DB_PASS || 'TESTE',
      connectString: `${process.env.JEDI_DB_HOST}:${process.env.JEDI_DB_PORT || 1521}/${process.env.JEDI_DB_NAME}`
    };

    try {
      this.connection = await oracledb.getConnection(config);
      console.log('✅ Conectado ao Oracle JEDI');
    } catch (error) {
      console.error('❌ Erro ao conectar no Oracle JEDI:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
      console.log('🔌 Desconectado do Oracle JEDI');
    }
  }

  /**
   * Busca todos os objetos de uma release/sprint
   */
  async getObjectsByRelease(releaseSprintId: number): Promise<JediReleaseObject[]> {
    if (!this.connection) throw new Error('Não conectado ao Oracle');

    const query = `
      SELECT 
        id_releaseobj,
        id_releassprint,
        nome_objeto,
        tipo_objeto,
        ordenacao,
        owner,
        versao,
        usuario,
        codigo_fonte,
        data_criacao
      FROM cscv.release_objeto
      WHERE id_releassprint = :releaseId
      ORDER BY ordenacao ASC
    `;

    const result = await this.connection.execute<JediReleaseObject>(
      query,
      { releaseId: releaseSprintId },
      { 
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        fetchInfo: { codigo_fonte: { type: oracledb.BUFFER } }
      }
    );

    return result.rows || [];
  }

  /**
   * Busca informações da release/sprint
   */
  async getReleaseInfo(releaseSprintId: number): Promise<JediReleaseSprint | null> {
    if (!this.connection) throw new Error('Não conectado ao Oracle');

    const query = `
      SELECT 
        id_releassprint,
        id_projeto,
        numero_release,
        descricao,
        tipo_branch,
        status,
        data_geracao
      FROM cscv.release_sprint
      WHERE id_releassprint = :releaseId
    `;

    const result = await this.connection.execute<JediReleaseSprint>(
      query,
      { releaseId: releaseSprintId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    return result.rows?.[0] || null;
  }

  /**
   * Busca dependências entre objetos
   * Baseado na tabela cscv.release_objeto_dependencia
   */
  async getObjectDependencies(releaseSprintId: number): Promise<Array<{
    id_releaseobj: number;
    id_releaseobj_dependencia: number;
    nome_objeto: string;
    objeto_dependencia: string;
  }>> {
    if (!this.connection) throw new Error('Não conectado ao Oracle');

    const query = `
      SELECT 
        rod.id_releaseobj,
        rod.id_releaseobj_dependencia,
        ro.nome_objeto,
        dep.nome_objeto as objeto_dependencia
      FROM cscv.release_objeto_dependencia rod
      JOIN cscv.release_objeto ro 
        ON ro.id_releaseobj = rod.id_releaseobj
        AND ro.id_releassprint = rod.id_releassprint
      JOIN cscv.release_objeto dep
        ON dep.id_releaseobj = rod.id_releaseobj_dependencia
        AND dep.id_releassprint = rod.id_releassprint
      WHERE rod.id_releassprint = :releaseId
    `;

    const result = await this.connection.execute(
      query,
      { releaseId: releaseSprintId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    return (result.rows ?? []) as Array<{
      id_releaseobj: number;
      id_releaseobj_dependencia: number;
      nome_objeto: string;
      objeto_dependencia: string;
    }>;
  }

  /**
   * Valida problemas de ordenação
   * Script adaptado do manual (página 6)
   */
  async validateOrdering(releaseSprintId: number): Promise<Array<{
    objeto: string;
    ordenacao: number;
    objeto_dependencia: string;
    ordenacao_dependencia: number;
  }>> {
    if (!this.connection) throw new Error('Não conectado ao Oracle');

    const query = `
      SELECT *
      FROM (
        SELECT 
          ro.ordenacao,
          ro.nome_objeto as objeto,
          ro.tipo_objeto,
          dep.ordenacao as ordenacao_dependencia,
          dep.nome_objeto as objeto_dependencia,
          dep.tipo_objeto as tipo_dependencia
        FROM cscv.release_objeto ro
        JOIN cscv.release_objeto_dependencia rod
          ON rod.id_releaseobj = ro.id_releaseobj
          AND rod.id_releassprint = ro.id_releassprint
        JOIN cscv.release_objeto dep
          ON dep.id_releaseobj = rod.id_releaseobj_dependencia
          AND dep.id_releassprint = ro.id_releassprint
        WHERE ro.id_releassprint = :releaseId
      )
      WHERE ordenacao_dependencia > ordenacao
      ORDER BY ordenacao_dependencia, ordenacao
    `;

    const result = await this.connection.execute(
      query,
      { releaseId: releaseSprintId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    return (result.rows ?? []) as Array<{
      objeto: string;
      ordenacao: number;
      objeto_dependencia: string;
      ordenacao_dependencia: number;
    }>;
  }
}

// Singleton instance
let jediConnector: OracleJediConnector | null = null;

export async function getJediConnector(): Promise<OracleJediConnector> {
  if (!jediConnector) {
    jediConnector = new OracleJediConnector();
    await jediConnector.connect();
  }
  return jediConnector;
}
