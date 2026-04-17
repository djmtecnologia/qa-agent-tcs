-- QA Agent TCS - Neon PostgreSQL Schema
-- Database setup para métricas e tracking
-- Versão 1.0.0

-- ===========================================
-- TABELA: sync_history
-- Histórico de sincronizações CVS→Git
-- ===========================================
CREATE TABLE IF NOT EXISTS sync_history (
    id SERIAL PRIMARY KEY,
    release_sprint_id INTEGER NOT NULL,
    release_number VARCHAR(50) NOT NULL,
    branch_name VARCHAR(200) NOT NULL,
    branch_type VARCHAR(100) NOT NULL,
    objects_synced INTEGER DEFAULT 0,
    commits_created INTEGER DEFAULT 0,
    status VARCHAR(20) NOT NULL, -- 'success', 'failed', 'partial'
    error_message TEXT,
    time_taken_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100)
);

CREATE INDEX idx_sync_history_release ON sync_history(release_sprint_id);
CREATE INDEX idx_sync_history_status ON sync_history(status);
CREATE INDEX idx_sync_history_created ON sync_history(created_at DESC);

-- ===========================================
-- TABELA: build_validations
-- Histórico de validações de build
-- ===========================================
CREATE TABLE IF NOT EXISTS build_validations (
    id SERIAL PRIMARY KEY,
    release_sprint_id INTEGER NOT NULL,
    branch_name VARCHAR(200) NOT NULL,
    branch_type VARCHAR(100) NOT NULL,
    is_valid BOOLEAN NOT NULL,
    blocker_count INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    warning_count INTEGER DEFAULT 0,
    validation_details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100)
);

CREATE INDEX idx_build_validations_release ON build_validations(release_sprint_id);
CREATE INDEX idx_build_validations_valid ON build_validations(is_valid);
CREATE INDEX idx_build_validations_created ON build_validations(created_at DESC);

-- ===========================================
-- TABELA: sequencing_results
-- Resultados de ordenação de scripts SQL
-- ===========================================
CREATE TABLE IF NOT EXISTS sequencing_results (
    id SERIAL PRIMARY KEY,
    release_sprint_id INTEGER NOT NULL,
    total_objects INTEGER DEFAULT 0,
    dependency_issues_found INTEGER DEFAULT 0,
    dependency_issues_fixed INTEGER DEFAULT 0,
    objects_reordered INTEGER DEFAULT 0,
    execution_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sequencing_release ON sequencing_results(release_sprint_id);

-- ===========================================
-- TABELA: automation_metrics
-- Métricas agregadas de economia e ROI
-- ===========================================
CREATE TABLE IF NOT EXISTS automation_metrics (
    id SERIAL PRIMARY KEY,
    metric_date DATE NOT NULL DEFAULT CURRENT_DATE,
    releases_automated INTEGER DEFAULT 0,
    manual_hours_saved DECIMAL(10,2) DEFAULT 0,
    cost_savings_brl DECIMAL(12,2) DEFAULT 0,
    error_reduction_percent DECIMAL(5,2) DEFAULT 0,
    builds_blocked INTEGER DEFAULT 0,
    critical_errors_prevented INTEGER DEFAULT 0,
    rollbacks_prevented INTEGER DEFAULT 0,
    UNIQUE(metric_date)
);

CREATE INDEX idx_metrics_date ON automation_metrics(metric_date DESC);

-- ===========================================
-- TABELA: object_dependencies
-- Cache de dependências entre objetos Oracle
-- ===========================================
CREATE TABLE IF NOT EXISTS object_dependencies (
    id SERIAL PRIMARY KEY,
    release_sprint_id INTEGER NOT NULL,
    object_name VARCHAR(200) NOT NULL,
    object_type VARCHAR(100) NOT NULL,
    depends_on_object VARCHAR(200) NOT NULL,
    depends_on_type VARCHAR(100) NOT NULL,
    ordenacao_original INTEGER,
    ordenacao_ajustada INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_deps_release ON object_dependencies(release_sprint_id);
CREATE INDEX idx_deps_object ON object_dependencies(object_name);

-- ===========================================
-- VIEW: dashboard_metrics
-- View consolidada para o dashboard
-- ===========================================
CREATE OR REPLACE VIEW dashboard_metrics AS
SELECT 
    -- Métricas de Automação (último mês)
    COALESCE(SUM(am.releases_automated), 0) AS total_releases_automated,
    COALESCE(SUM(am.manual_hours_saved), 0) AS total_hours_saved,
    COALESCE(SUM(am.cost_savings_brl), 0) AS total_cost_savings,
    COALESCE(AVG(am.error_reduction_percent), 0) AS avg_error_reduction,
    
    -- Métricas de Sync (total)
    (SELECT COUNT(*) FROM sync_history WHERE status = 'success') AS successful_syncs,
    (SELECT SUM(objects_synced) FROM sync_history WHERE status = 'success') AS total_objects_synced,
    (SELECT SUM(commits_created) FROM sync_history WHERE status = 'success') AS total_commits_created,
    (SELECT MAX(created_at) FROM sync_history) AS last_sync_date,
    
    -- Métricas de Validação (total)
    (SELECT COUNT(*) FROM build_validations WHERE is_valid = FALSE) AS builds_blocked,
    (SELECT SUM(blocker_count) FROM build_validations) AS total_blockers_found,
    
    -- Métricas de Qualidade (total)
    (SELECT SUM(dependency_issues_fixed) FROM sequencing_results) AS dependency_issues_fixed,
    (SELECT SUM(objects_reordered) FROM sequencing_results) AS objects_reordered
FROM automation_metrics am
WHERE am.metric_date >= CURRENT_DATE - INTERVAL '30 days';

-- ===========================================
-- FUNÇÃO: update_daily_metrics
-- Atualiza métricas diárias agregadas
-- ===========================================
CREATE OR REPLACE FUNCTION update_daily_metrics()
RETURNS void AS $$
BEGIN
    INSERT INTO automation_metrics (
        metric_date,
        releases_automated,
        manual_hours_saved,
        cost_savings_brl,
        builds_blocked,
        critical_errors_prevented,
        rollbacks_prevented
    )
    SELECT 
        CURRENT_DATE,
        COUNT(DISTINCT sh.release_sprint_id),
        -- Assumindo 5h de trabalho manual por release
        COUNT(DISTINCT sh.release_sprint_id) * 5.0,
        -- Assumindo R$ 150/h de custo desenvolvedor
        COUNT(DISTINCT sh.release_sprint_id) * 5.0 * 150.0,
        COUNT(DISTINCT bv.id) FILTER (WHERE bv.is_valid = FALSE),
        COUNT(DISTINCT bv.id) FILTER (WHERE bv.blocker_count > 0),
        -- Estimativa: 50% dos builds bloqueados teriam causado rollback
        COUNT(DISTINCT bv.id) FILTER (WHERE bv.is_valid = FALSE) / 2
    FROM sync_history sh
    LEFT JOIN build_validations bv ON bv.release_sprint_id = sh.release_sprint_id
    WHERE DATE(sh.created_at) = CURRENT_DATE
    ON CONFLICT (metric_date) DO UPDATE SET
        releases_automated = EXCLUDED.releases_automated,
        manual_hours_saved = EXCLUDED.manual_hours_saved,
        cost_savings_brl = EXCLUDED.cost_savings_brl,
        builds_blocked = EXCLUDED.builds_blocked,
        critical_errors_prevented = EXCLUDED.critical_errors_prevented,
        rollbacks_prevented = EXCLUDED.rollbacks_prevented;
END;
$$ LANGUAGE plpgsql;

-- ===========================================
-- DADOS DE EXEMPLO (para prova de conceito)
-- ===========================================

-- Inserir histórico de syncs de exemplo
INSERT INTO sync_history (release_sprint_id, release_number, branch_name, branch_type, objects_synced, commits_created, status, time_taken_ms, created_at, created_by) VALUES
(3674, '2024.04.001', 'release/align-2024.04.001', 'Alinhamento de Release', 45, 8, 'success', 12340, CURRENT_TIMESTAMP - INTERVAL '5 days', 'victor.freire'),
(3675, '2024.04.002', 'hotfix/bug-1234-on-release-2024.03.015', 'Correção de BUG', 12, 3, 'success', 5678, CURRENT_TIMESTAMP - INTERVAL '4 days', 'joao.silva'),
(3676, '2024.04.003', 'feature/scope-change-2024.04.003', 'Mudança de Escopo', 67, 12, 'success', 18920, CURRENT_TIMESTAMP - INTERVAL '3 days', 'maria.santos');

-- Inserir validações de exemplo
INSERT INTO build_validations (release_sprint_id, branch_name, branch_type, is_valid, blocker_count, error_count, warning_count, created_at, created_by) VALUES
(3674, 'release/align-2024.04.001', 'Alinhamento de Release', TRUE, 0, 0, 2, CURRENT_TIMESTAMP - INTERVAL '5 days', 'victor.freire'),
(3675, 'hotfix/bug-1234-on-release-2024.03.015', 'Correção de BUG', FALSE, 2, 3, 1, CURRENT_TIMESTAMP - INTERVAL '4 days', 'joao.silva'),
(3676, 'feature/scope-change-2024.04.003', 'Mudança de Escopo', TRUE, 0, 1, 3, CURRENT_TIMESTAMP - INTERVAL '3 days', 'maria.santos');

-- Inserir resultados de sequenciamento
INSERT INTO sequencing_results (release_sprint_id, total_objects, dependency_issues_found, dependency_issues_fixed, objects_reordered, execution_time_ms) VALUES
(3674, 45, 5, 5, 12, 3450),
(3675, 12, 2, 2, 4, 1230),
(3676, 67, 8, 8, 23, 5670);

-- Atualizar métricas diárias
SELECT update_daily_metrics();

-- ===========================================
-- GRANTS para usuário da aplicação
-- ===========================================
-- Nota: Ajustar para o usuário específico do Neon
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO qa_agent_user;
-- GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO qa_agent_user;

COMMENT ON DATABASE qa_agent_tcs IS 'QA Agent TCS - Sistema de automação de releases e sincronização CVS→Git';
