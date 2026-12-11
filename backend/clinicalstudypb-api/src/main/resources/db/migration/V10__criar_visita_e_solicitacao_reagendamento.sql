-- RF12, RF13, RF18 e RF19: visitas agendadas dos participantes e solicitações de reagendamento (MER-v1, seção 4.3 e 5)
CREATE TABLE visita (
    id                      BIGSERIAL PRIMARY KEY,
    estudo_id               BIGINT       NOT NULL REFERENCES estudo (id),
    candidato_id            BIGINT       NOT NULL REFERENCES candidato (id),
    visita_prevista_id      BIGINT       NOT NULL REFERENCES visita_prevista (id),
    data_hora               TIMESTAMP    NOT NULL,
    local                   VARCHAR(160),
    status                  VARCHAR(20)  NOT NULL DEFAULT 'AGENDADA'
        CHECK (status IN ('AGENDADA', 'REALIZADA', 'AUSENTE', 'CANCELADA')),
    presenca_confirmada     BOOLEAN      NOT NULL DEFAULT FALSE,
    presenca_confirmada_em  TIMESTAMP,
    observacoes             VARCHAR(500),
    motivo_cancelamento     VARCHAR(500),
    criado_em               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_visita_estudo ON visita (estudo_id);
CREATE INDEX idx_visita_candidato ON visita (candidato_id);

CREATE TABLE solicitacao_reagendamento (
    id              BIGSERIAL PRIMARY KEY,
    visita_id       BIGINT      NOT NULL REFERENCES visita (id) ON DELETE CASCADE,
    justificativa   VARCHAR(500),
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDENTE'
        CHECK (status IN ('PENDENTE', 'APROVADA', 'RECUSADA')),
    decidido_por_id BIGINT      REFERENCES usuario (id),
    decidido_em     TIMESTAMP,
    criado_em       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_solicitacao_reagendamento_visita ON solicitacao_reagendamento (visita_id);
