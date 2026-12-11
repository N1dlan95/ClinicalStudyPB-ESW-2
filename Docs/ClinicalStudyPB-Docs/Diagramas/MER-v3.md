---
tags:
  - clinicalstudypb
  - eng-sw-2
  - mer
  - release-2
atualizado: 2026-12-06
status: Revisado (T-82, Azure 3748); solicitações da Sprint 4 (T-142, Azure 4367)
task: T-81 (Azure 3746)
continua: "MER-v2.md"
---

# ClinicalStudyPB: MER/DER da Release 2 (RF12 a RF20)

> [!NOTE]
> Continua o [MER-v2](MER-v2.md) (RF05 a RF11). Cobre a Release 2: conta do participante, agendamento e status das visitas, resultados fictícios, histórico, retirada, o app do participante (Sprint 3) e os pedidos de reagendamento e de retirada feitos pelo app (Sprint 4). Mude este documento antes de criar uma migração diferente.

> [!WARNING]
> **Premissas**
> As dúvidas 3, 4, 5 e 7 do [MER-v1](MER-v1.md) (avaliações, visitas em grupo, conta do participante e vaga na retirada) não tiveram resposta da professora até o prazo de 11/11 (T-79). A equipe seguiu a proposta do planning, e cada premissa está registrada no campo Resposta do MER-v1. As decisões abaixo marcadas como **Premissa** podem mudar se a professora responder diferente.

---

## 1. Decisões da Release 2

| # | Tema | Decisão | Situação |
|---|---|---|---|
| 1 | Conta do participante (RF01/RF11) | A inclusão cria a conta `PARTICIPANTE` com o e-mail do candidato e grava `candidato.usuario_id`. A senha provisória volta uma única vez na resposta da inclusão. Se o e-mail já tem conta de participante (outro estudo), a conta é reaproveitada. E-mail de alguém da equipe bloqueia a inclusão | Implementado (3751). Premissa da dúvida 5 |
| 2 | Quem tem a visita | A `visita` aponta para o **candidato INCLUIDO** (participação em um estudo), não direto para o usuário. A conta chega às visitas por `candidato.usuario_id` | Implementado (3755) |
| 3 | Visitas individuais | Uma visita é de um participante. Visita em grupo (turma) fica fora | Premissa da dúvida 4 |
| 4 | Data da visita | A data precisa ficar entre `data_inclusao + dia_previsto - janela_dias` e `data_inclusao + dia_previsto + janela_dias`. Sem janela, só vale o próprio dia | Implementado (3755) |
| 5 | Status da visita (RF13) | AGENDADA → REALIZADA, AUSENTE ou CANCELADA. Os três são finais. Realizada e ausente só depois do horário marcado. O cancelamento exige o motivo. Uma visita cancelada libera um novo agendamento da mesma visita prevista | Implementado (3758) |
| 6 | Avaliações previstas (RF14) | As "avaliações previstas" são as `atividade` da visita prevista (RF06). O resultado fictício é registrado por atividade, só em visita REALIZADA | Implementado (3763). Premissa da dúvida 3 |
| 7 | Histórico (RF15) | Consulta, sem tabela nova: visitas do participante com os resultados, em ordem de data | Implementado (3765) |
| 8 | Retirada (RF16) | Colunas no `candidato` (quando, por quem e motivo), como foi feito no consentimento. Status vai para RETIRADO. As visitas AGENDADAS daquele participante viram CANCELADA com o motivo "Retirada do participante". A vaga é liberada automaticamente, porque a contagem de vagas usa só INCLUIDO | Implementado (3768). Premissa da dúvida 7 |
| 9 | Conta depois da retirada | A conta continua ativa: o app lista as participações INCLUIDO e RETIRADO (RF17), e o participante segue vendo o próprio histórico. Desativar a conta fica com o administrador (RF01), e uma conta desativada não é reativada sozinha numa nova inclusão (3751) | Implementado (3768) |
| 10 | App do participante (RF17/RF18) | `/participantes/me/estudos` e `/participantes/me/visitas` usam o `sub` do token: participações com `candidato.usuario_id` = usuário logado. O participante nunca informa ids de outra pessoa | Implementado (3773, 3775) |
| 11 | Pedidos pelo app (RF19/RF20) | Reagendamento e retirada pedidos pelo app ficam numa **tabela só**, `solicitacao`, com `tipo` (REAGENDAMENTO ou RETIRADA), porque o fluxo é o mesmo: PENDENTE e depois APROVADA ou RECUSADA pelo coordenador. Substitui o rascunho de duas tabelas do MER-v1 | Implementado (4334) |
| 12 | Dono do pedido | Como a visita (decisão 2), o pedido aponta para a participação (`candidato_id`). O reagendamento também aponta a `visita` e guarda a data pedida; a retirada vale para a participação inteira | Implementado (4334) |
| 13 | Um pedido pendente | No máximo um pedido pendente por visita (reagendamento) e por participação (retirada), garantido por índice único parcial | Implementado (4334) |
| 14 | Efeito da aprovação | Aprovar aplica o pedido com as regras que já existem: o reagendamento de visita (janela da decisão 4), no mesmo horário da visita ou em outra data e hora escolhida pelo coordenador, e a retirada do RF16 (decisão 8). Se a regra recusar, o pedido continua PENDENTE. Cada pedido é decidido uma vez só | Implementado (4341) |
| 15 | Confirmação de presença (RF19) | Coluna `presenca_confirmada_em` na `visita`, sem tabela nova: o participante confirma uma vez, numa visita AGENDADA e futura. Não muda o status da visita | Implementado (4334, 4335) |

---

## 2. Diagrama

Só as tabelas novas ou alteradas na Release 2. As demais estão no [MER-v2](MER-v2.md).

```mermaid
erDiagram
    USUARIO |o--o{ CANDIDATO : "conta do participante (usuario_id)"
    ESTUDO ||--o{ CANDIDATO : "recruta"
    ESTUDO ||--o{ VISITA_PREVISTA : "prevê"
    VISITA_PREVISTA ||--o{ ATIVIDADE : "contém (avaliações previstas)"
    CANDIDATO ||--o{ VISITA : "tem (participante INCLUIDO)"
    VISITA_PREVISTA ||--o{ VISITA : "é agendada como"
    VISITA ||--o{ RESULTADO_ATIVIDADE : "registra"
    ATIVIDADE ||--o{ RESULTADO_ATIVIDADE : "é medida em"
    USUARIO ||--o{ VISITA : "agenda / registra status"
    CANDIDATO ||--o{ SOLICITACAO : "pede pelo app"
    VISITA |o--o{ SOLICITACAO : "reagendamento de"
    USUARIO |o--o{ SOLICITACAO : "decide (coordenador)"

    CANDIDATO {
        bigint id PK
        bigint estudo_id FK
        varchar status "... INCLUIDO, RETIRADO"
        bigint usuario_id FK "conta PARTICIPANTE (3751)"
        date data_inclusao
        timestamp retirada_registrada_em "RF16"
        bigint retirada_registrada_por_id FK "RF16"
        varchar motivo_retirada "RF16"
    }
    VISITA {
        bigint id PK
        bigint candidato_id FK
        bigint visita_prevista_id FK
        timestamp data_hora
        varchar local "opcional"
        varchar status "AGENDADA, REALIZADA, AUSENTE, CANCELADA"
        varchar observacao "motivo do cancelamento ou anotação"
        bigint agendada_por_id FK
        timestamp status_registrado_em
        bigint status_registrado_por_id FK
        timestamp presenca_confirmada_em "RF19"
    }
    RESULTADO_ATIVIDADE {
        bigint id PK
        bigint visita_id FK
        bigint atividade_id FK
        varchar resultado "fictício"
        varchar observacao "opcional"
        bigint registrado_por_id FK
        timestamp registrado_em
    }
    SOLICITACAO {
        bigint id PK
        bigint candidato_id FK
        varchar tipo "REAGENDAMENTO, RETIRADA"
        varchar status "PENDENTE, APROVADA, RECUSADA"
        bigint visita_id FK "só no reagendamento"
        date data_sugerida "só no reagendamento"
        varchar motivo
        bigint decidida_por_id FK
        timestamp decidida_em
        varchar justificativa "só na recusa"
    }
```

Todas as tabelas também têm `criado_em` e `atualizado_em` (omitidos no diagrama).

---

## 3. Dicionário de dados

### 3.1 `visita` (RF12/RF13, tasks 3755 e 3758): V11

| Coluna | Tipo | Nulo | Regra |
|---|---|---|---|
| `candidato_id` | BIGINT FK `candidato` | não | Candidato com status INCLUIDO no momento do agendamento |
| `visita_prevista_id` | BIGINT FK `visita_prevista` | não | Do mesmo estudo do candidato |
| `data_hora` | TIMESTAMP | não | Dentro da janela (decisão 4) |
| `local` | VARCHAR(120) | sim | |
| `status` | VARCHAR(20) | não | CHECK nos 4 valores; padrão AGENDADA |
| `observacao` | VARCHAR(500) | sim | Obrigatória no cancelamento (validado na service) |
| `agendada_por_id` | BIGINT FK `usuario` | não | Coordenador que agendou |
| `status_registrado_em` / `status_registrado_por_id` | TIMESTAMP / BIGINT FK | sim | Preenchidos ao sair de AGENDADA |
| `presenca_confirmada_em` | TIMESTAMP | sim | RF19 (V15): quando o participante confirmou pelo app |

Índices: único parcial `(candidato_id, visita_prevista_id) WHERE status <> 'CANCELADA'`; `(candidato_id, data_hora)`; `(visita_prevista_id)`. A V11 também cria `ix_candidato_usuario` em `candidato (usuario_id)` para o app.

Visita prevista com agendamentos não pode ser excluída (409 `VISITA_PREVISTA_COM_AGENDAMENTOS`). Visita prevista com resultados registrados não pode ser editada (409 `VISITA_PREVISTA_COM_RESULTADOS`), porque a edição recria as atividades.

### 3.2 `resultado_atividade` (RF14, task 3763): V12

| Coluna | Tipo | Nulo | Regra |
|---|---|---|---|
| `visita_id` | BIGINT FK `visita` | não | Visita com status REALIZADA |
| `atividade_id` | BIGINT FK `atividade` | não | Atividade da mesma visita prevista da visita |
| `resultado` | VARCHAR(500) | não | Texto livre fictício (ex.: "PA 120x80") |
| `observacao` | VARCHAR(500) | sim | |
| `registrado_por_id` | BIGINT FK `usuario` | não | Quem registrou ou alterou por último |
| `registrado_em` | TIMESTAMP | não | Quando registrou ou alterou por último |

Único: `(visita_id, atividade_id)`. O PUT grava em lote: registrar de novo a mesma atividade substitui o resultado (upsert). A FK de `atividade_id` fica sem `ON DELETE CASCADE`: atividade com resultado não pode ser apagada.

### 3.3 `candidato`: retirada (RF16, task 3768): V13

| Coluna | Tipo | Nulo | Regra |
|---|---|---|---|
| `retirada_registrada_em` | TIMESTAMP | sim | Preenchida quando o status vira RETIRADO |
| `retirada_registrada_por_id` | BIGINT FK `usuario` | sim | Coordenador que registrou (ou que aprovou o pedido do app) |
| `motivo_retirada` | VARCHAR(500) | sim | Obrigatório na retirada (validado na service) |

Os nomes seguem o padrão do consentimento (V8). O CHECK `ck_candidato_status` da V4 já aceita RETIRADO. A V13 preenche os RETIRADO do seed V10 com a data de atualização e um motivo padrão, para o histórico e o app não mostrarem retirada sem data.

### 3.4 `solicitacao` (RF19/RF20, task 4334): V15

| Coluna | Tipo | Nulo | Regra |
|---|---|---|---|
| `candidato_id` | BIGINT FK `candidato` | não | Participação que fez o pedido (decisão 12) |
| `tipo` | VARCHAR(20) | não | CHECK: REAGENDAMENTO ou RETIRADA |
| `status` | VARCHAR(20) | não | CHECK: PENDENTE, APROVADA ou RECUSADA; padrão PENDENTE |
| `visita_id` | BIGINT FK `visita` | sim | Obrigatória no reagendamento e vazia na retirada (CHECK) |
| `data_sugerida` | DATE | sim | Data pedida; obrigatória no reagendamento e vazia na retirada (CHECK) |
| `motivo` | VARCHAR(500) | não | Motivo do participante |
| `decidida_por_id` / `decidida_em` | BIGINT FK `usuario` / TIMESTAMP | sim | Vazios enquanto PENDENTE e obrigatórios depois da decisão (CHECK) |
| `justificativa` | VARCHAR(500) | sim | Obrigatória na recusa (CHECK) |

Índices: únicos parciais `(visita_id) WHERE tipo = 'REAGENDAMENTO' AND status = 'PENDENTE'` e `(candidato_id) WHERE tipo = 'RETIRADA' AND status = 'PENDENTE'` (decisão 13); `(candidato_id)`.

---

## 4. Regras de negócio por requisito

| RF | Regra | Onde fica | Situação |
|---|---|---|---|
| RF11 | A inclusão cria ou reaproveita a conta do participante na mesma transação. Se a conta falhar, nada é gravado | `InclusaoService` + `ContaParticipanteService` | Implementado |
| RF12 | Só participante INCLUIDO, estudo não encerrado, visita prevista do mesmo estudo, data na janela e sem outro agendamento ativo da mesma visita prevista | `VisitaService` | Implementado |
| RF12 | O reagendamento só vale para visita AGENDADA, com a mesma janela | `VisitaService` | Implementado |
| RF13 | Transições e regras da decisão 5. Estudo encerrado bloqueia | `VisitaService` | Implementado |
| RF14 | Resultado só em visita REALIZADA (`VISITA_NAO_REALIZADA`), para atividades da visita prevista correspondente (`ATIVIDADE_FORA_DA_VISITA`). Resultado obrigatório, até 500 caracteres. Estudo encerrado bloqueia (`ESTUDO_ENCERRADO`) | `ResultadoService` | Implementado |
| RF15 | Histórico = visitas (todas as situações) + resultados, por data; consulta do coordenador, do pesquisador e do administrador | `HistoricoService` | Implementado |
| RF16 | Retirada só de participante INCLUIDO (`PARTICIPANTE_NAO_INCLUIDO`; se já retirado, `PARTICIPANTE_JA_RETIRADO`); motivo obrigatório, até 500 caracteres; na mesma transação, cancela as visitas AGENDADAS; a vaga é liberada porque a contagem usa só INCLUIDO | `RetiradaService` | Implementado |
| RF17 | O app lista as participações do usuário logado (INCLUIDO e RETIRADO) com o estudo | `ParticipanteService` | Implementado |
| RF18 | O app lista as visitas das participações do usuário logado: próximas (AGENDADA) e histórico de comparecimento (REALIZADA, AUSENTE) | `ParticipanteService` | Implementado |
| RF19 | Confirmar presença e pedir reagendamento só nas visitas do usuário logado (de outra pessoa: 404), com participação INCLUIDO, estudo aberto e visita AGENDADA e futura (`VISITA_NAO_AGENDADA`, `VISITA_JA_PASSOU`). Uma confirmação por visita (`PRESENCA_JA_CONFIRMADA`) e um pedido pendente por visita (`SOLICITACAO_PENDENTE`); a data pedida é futura e diferente da atual | `AcoesDoParticipanteService` | Implementado |
| RF20 | Pedido de retirada da participação do usuário logado no estudo (sem participação: 404), INCLUIDO e com estudo aberto; um pedido pendente por participação; o participante continua INCLUIDO até a aprovação | `AcoesDoParticipanteService` | Implementado |
| RF19/RF20 | O coordenador lista, aprova e recusa (justificativa obrigatória); aprovar aplica a decisão 14; pedido já decidido: `SOLICITACAO_JA_DECIDIDA` | `SolicitacaoService` | Implementado |

Os erros de negócio respondem 409, no formato do `RegraNegocioException`. A lista completa de códigos está na descrição do [`openapi.yaml`](../api/openapi.yaml).

### Estados da visita

```mermaid
stateDiagram-v2
    [*] --> AGENDADA : agendamento (RF12)
    AGENDADA --> AGENDADA : reagendamento na janela (RF12 ou pedido aprovado, RF19)
    AGENDADA --> REALIZADA : depois do horário (RF13)
    AGENDADA --> AUSENTE : depois do horário (RF13)
    AGENDADA --> CANCELADA : com motivo (RF13) ou retirada (RF16, RF20)
    REALIZADA --> [*]
    AUSENTE --> [*]
    CANCELADA --> [*]
```

### Estados do pedido (RF19/RF20)

```mermaid
stateDiagram-v2
    [*] --> PENDENTE : participante pede pelo app
    PENDENTE --> APROVADA : coordenador aprova e o pedido é aplicado
    PENDENTE --> RECUSADA : coordenador recusa com justificativa
    APROVADA --> [*]
    RECUSADA --> [*]
```

---

## 5. Endpoints

Prefixo `/api`. O contrato completo, com exemplos, está no [`openapi.yaml`](../api/openapi.yaml).

| Método e rota | RF | Perfil | Task |
|---|---|---|---|
| `POST /candidatos/{id}/inclusao` → `{vagasOcupadas, limiteParticipantes, conta}` | RF11 | COORDENADOR | 3751 |
| `GET /candidatos/{id}/conta`, `POST /candidatos/{id}/conta/senha-provisoria` | RF01 | COORDENADOR | 3751 |
| `GET/POST /candidatos/{id}/visitas` | RF12 | COORDENADOR | 3755 |
| `GET /estudos/{id}/visitas?status&de&ate` | RF12 | PESQUISADOR, COORDENADOR, ADMINISTRADOR | 3755 |
| `GET/PUT /visitas/{id}` | RF12 | COORDENADOR | 3755 |
| `PATCH /visitas/{id}/status` | RF13 | COORDENADOR | 3758 |
| `GET/PUT /visitas/{id}/resultados` | RF14 | GET: PESQUISADOR, COORDENADOR, ADMINISTRADOR; PUT: COORDENADOR | 3763 |
| `GET /candidatos/{id}/historico` | RF15 | PESQUISADOR, COORDENADOR, ADMINISTRADOR | 3765 |
| `POST /candidatos/{id}/retirada` (`{motivo}`) | RF16 | COORDENADOR | 3768 |
| `GET /participantes/me/estudos` | RF17 | PARTICIPANTE | 3773 |
| `GET /participantes/me/visitas` | RF18 | PARTICIPANTE | 3775 |
| `POST /participantes/me/visitas/{id}/confirmacao` | RF19 | PARTICIPANTE | 4335 |
| `POST /participantes/me/visitas/{id}/reagendamento` (`{dataSugerida, motivo}`) | RF19 | PARTICIPANTE | 4335 |
| `POST /participantes/me/estudos/{estudoId}/retirada` (`{motivo}`) | RF20 | PARTICIPANTE | 4339 |
| `GET /participantes/me/solicitacoes` | RF19, RF20 | PARTICIPANTE | 4341 |
| `GET /estudos/{id}/solicitacoes?status&tipo` | RF19, RF20 | COORDENADOR | 4341 |
| `POST /solicitacoes/{id}/aprovacao` (`{dataHora}` opcional) e `POST /solicitacoes/{id}/recusa` (`{justificativa}`) | RF19, RF20 | COORDENADOR | 4341 |

---

## 6. Migrações

Continua a tabela do [MER-v2](MER-v2.md) (seção 6). Cada task usa o número reservado. Se precisar de outro, atualize esta tabela no mesmo PR.

| Versão | Conteúdo | Task | Situação |
|---|---|---|---|
| V10 | seed de demonstração | 3542 | Na develop |
| V11 | `visita` + índice `candidato.usuario_id` | 3755 / 3758 | Na develop |
| V12 | `resultado_atividade` | 3763 | Na develop |
| V13 | retirada no `candidato` (`retirada_registrada_em`, `retirada_registrada_por_id`, `motivo_retirada`) | 3768 | Na develop |
| V14 | seed da Release 2 (participantes com conta, visitas em todos os status, resultados e retirada) | 3750 | Na develop |
| V15 | `solicitacao` + `visita.presenca_confirmada_em` | 4334 | Sprint 4 |
| V16 | seed das solicitações (2 pendentes e 1 recusada, no estudo do sono) | 4334 | Sprint 4 |

A conta do participante (3751) não precisou de migração: `candidato.usuario_id` já existia desde a V4.
