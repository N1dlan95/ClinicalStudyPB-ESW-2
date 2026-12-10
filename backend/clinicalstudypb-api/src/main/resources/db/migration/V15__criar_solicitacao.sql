-- RF19/RF20 (task 4334): pedidos que o participante faz pelo app e que o coordenador aprova ou recusa na web.
-- Uma tabela só para os dois tipos, porque o fluxo é o mesmo (PENDENTE e depois APROVADA ou RECUSADA):
--   * REAGENDAMENTO (RF19): aponta a visita AGENDADA e a data pedida;
--   * RETIRADA (RF20): vale para a participação inteira (candidato), sem visita.
-- O pedido pertence à participação (candidato_id), como a visita (V11): a mesma pessoa pode estar em vários estudos.
CREATE TABLE solicitacao (
    id              BIGSERIAL    PRIMARY KEY,
    candidato_id    BIGINT       NOT NULL REFERENCES candidato (id),
    tipo            VARCHAR(20)  NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'PENDENTE',
    visita_id       BIGINT       REFERENCES visita (id),
    data_sugerida   DATE,
    motivo          VARCHAR(500) NOT NULL,
    decidida_por_id BIGINT       REFERENCES usuario (id),
    decidida_em     TIMESTAMP,
    justificativa   VARCHAR(500),
    criado_em       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_solicitacao_tipo CHECK (tipo IN ('REAGENDAMENTO', 'RETIRADA')),
    CONSTRAINT ck_solicitacao_status CHECK (status IN ('PENDENTE', 'APROVADA', 'RECUSADA')),
    -- Reagendamento tem visita e data pedida; retirada não tem nenhum dos dois
    CONSTRAINT ck_solicitacao_dados_do_tipo CHECK (
        (tipo = 'REAGENDAMENTO' AND visita_id IS NOT NULL AND data_sugerida IS NOT NULL)
        OR (tipo = 'RETIRADA' AND visita_id IS NULL AND data_sugerida IS NULL)),
    -- Pendente ainda não tem decisão; decidida guarda quem e quando; a recusa exige justificativa
    CONSTRAINT ck_solicitacao_decisao CHECK (
        (status = 'PENDENTE' AND decidida_em IS NULL AND decidida_por_id IS NULL)
        OR (status <> 'PENDENTE' AND decidida_em IS NOT NULL AND decidida_por_id IS NOT NULL)),
    CONSTRAINT ck_solicitacao_justificativa CHECK (status <> 'RECUSADA' OR justificativa IS NOT NULL)
);

-- No máximo um pedido pendente por visita (reagendamento) e por participação (retirada)
CREATE UNIQUE INDEX uk_solicitacao_reagendamento_pendente ON solicitacao (visita_id)
    WHERE tipo = 'REAGENDAMENTO' AND status = 'PENDENTE';
CREATE UNIQUE INDEX uk_solicitacao_retirada_pendente ON solicitacao (candidato_id)
    WHERE tipo = 'RETIRADA' AND status = 'PENDENTE';
CREATE INDEX ix_solicitacao_candidato ON solicitacao (candidato_id);

-- RF19: o participante confirma pelo app que vai à visita agendada
ALTER TABLE visita ADD COLUMN presenca_confirmada_em TIMESTAMP;
