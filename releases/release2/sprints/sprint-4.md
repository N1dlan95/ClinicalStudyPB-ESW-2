---
tags:
  - sprint
  - clinicalstudypb
  - eng-sw-2
sprint: 4
release: 2
inicio: 2026-11-24
fim: 2026-12-07
lider-da-sprint: Arthur
status: em fechamento
---

# Sprint 4 — ClinicalStudyPB

> [!NOTE]
> **Navegação**
> Release 2 (Sprints 3 e 4) · Entrega em 07/12/2026 · Anterior: [sprint-3](sprint-3.md)

## 1. Contexto geral

- **Projeto:** ClinicalStudyPB, sistema simplificado de gestão do ciclo de vida de estudos clínicos (dados fictícios, sem decisão clínica automatizada).
- **Release 2 — Acompanhamento e mobile:** acompanhamento dos participantes na web e app do participante.
- **Objetivo da Sprint 4:** entregar **RF19 a RF22** (confirmação, reagendamento e retirada pelo app, painel e relatório), integração completa entre web, mobile e backend, testes integrados e fechamento da Release 2.
- **Fora do escopo:** manutenção evolutiva da Release 3 (troca de projetos, requisito surpresa da professora) — fica para as Sprints 5 e 6.
- **Rotação de papéis:** cada integrante assume um papel diferente a cada sprint. Testes, documentação e revisão de código são **compartilhados**.

### Requisitos da sprint

| ID | Requisito | Interface |
| --- | --- | --- |
| RF19 | Confirmar presença prevista ou solicitar reagendamento de visita | Mobile + Web (decisão) |
| RF20 | Solicitar retirada voluntária do estudo | Mobile + Web (decisão) |
| RF21 | Painel com candidatos, incluídos e visitas realizadas ou pendentes | Web |
| RF22 | Relatório simplificado de recrutamento e acompanhamento por estudo | Web |
| — | Decisão do coordenador sobre solicitações (aprovar/recusar) | Web |
| — | Acompanhamento das solicitações pelo participante | Mobile |
| — | Integração completa entre web, mobile e backend | — |
| — | Qualidade: E2E web e mobile, cobertura ≥ 80%, regressão RF01–RF22 | — |
| — | Documentação da Release 2 | — |

### Equipe e papéis nesta sprint

| # | Papel | Responsável | Foco | Horas planejadas |
| --- | --- | --- | --- | --- |
| 1 | Líder técnico / Gerente | Arthur | Planejamento, contrato OpenAPI, painel e relatório (backend), ambiente integrado, teste manual, revisão de PRs e documentação da Release 2 | 27h |
| 2 | Desenvolvedor Backend | Adrielly | Modelo de solicitações (RF19/RF20), endpoints de confirmação, reagendamento e retirada pelo app, decisão do coordenador, testes de integração e diagramas de API | 26h |
| 3 | Desenvolvedor Web 1 | Jasmine | Painel (RF21), testes de componente do painel, testes de resultados/histórico/retirada (pendência da T-108B), correções de integração e README web | 26h |
| 4 | Desenvolvedor Web 2 | Mirelle | Tela de solicitações do coordenador, relatório (RF22), testes de componente e README da Release 2 | 26h |
| 5 | Desenvolvedor Mobile | Nidlan Hendell | Confirmação de presença, reagendamento, retirada voluntária, acompanhamento de solicitações, integração com API real e README do app | 29h |
| 6 | QA / DevOps | Maria Eduarda | E2E web e mobile, CI com todos os níveis de teste, cobertura, regressão RF01–RF22 e README de testes/instalação | 27h |
| | | **Total** | | **161h** |

> Na Sprint 3 os papéis eram: PO/Gerente Adrielly, Backend Jasmine, Web 1 Arthur, Web 2 Nidlan, Mobile Maria Eduarda e QA Mirelle.

## 2. Duração da sprint

- **Início:** 24/11/2026 (segunda)
- **Fim:** 07/12/2026 (domingo — entrega da Release 2)
- **Dias úteis:** 10 (24/11 a 05/12, com 06/12 sábado e 07/12 domingo reservados para entrega)

### Definição de Pronto

- Testes passando no CI (unitários, componente, integração e E2E onde se aplica).
- Endpoint novo documentado no Swagger e no `openapi.yaml`.
- Tela consumindo a API real, sem dados fictícios no fluxo principal.
- Requisito demonstrável por perfil, com mensagens de erro previstas.
- PR revisado e mergeado com CI verde.

### Decisões de negócio (premissas)

- Aprovar uma solicitação de reagendamento aplica a data sugerida (ou informada pelo coordenador) e reaproveita a regra de reagendamento existente da RF13.
- Aprovar uma retirada reaproveita o serviço da RF16 (cancela visitas agendadas e libera a vaga).
- Recusa exige justificativa; o participante vê a decisão no app.
- Painel e relatório são somente leitura para os três perfis do painel (pesquisador, coordenador, administrador).

## 3. Backlog da sprint (Issue > Task)

### Issue 01 — Confirmar presença ou solicitar reagendamento (RF19)

- [x] **T-110** Backend: migração V11 e modelo de solicitações e presença confirmada · Adrielly · 4h
- [x] **T-111** Backend: confirmar presença e solicitar reagendamento · Adrielly · 6h
- [x] **T-112** Mobile: confirmar presença em visita agendada · Nidlan · 4h
- [x] **T-113** Mobile: solicitar reagendamento de visita · Nidlan · 4h
- [x] **T-114** Mobile: testes de componente de confirmação e reagendamento · Nidlan · 3h

### Issue 02 — Solicitar retirada voluntária (RF20)

- [x] **T-115** Backend: solicitar retirada voluntária · Adrielly · 3h
- [ ] **T-116** Mobile: solicitar retirada voluntária · Nidlan · 4h (parcial: a tela existe, mas está desligada porque não envia o motivo exigido pela API)

### Issue 03 — Solicitações dos participantes: decisão do coordenador

- [x] **T-117** Backend: listar e decidir solicitações · Adrielly · 6h
- [x] **T-118** Backend: testes de integração das solicitações · Adrielly · 4h
- [x] **T-119** Web: tela de solicitações do coordenador · Mirelle · 8h
- [x] **T-120** Web: testes de componente da tela de solicitações · Mirelle · 4h
- [ ] **T-121** Mobile: acompanhar solicitações e decisões · Nidlan · 4h (não entregue)
- [ ] **T-122** Mobile: testes de componente de retirada e solicitações · Nidlan · 3h (parcial: só a retirada)

### Issue 04 — Painel de acompanhamento (RF21)

- [x] **T-123** Backend: endpoint do painel de acompanhamento · Arthur · 4h
- [x] **T-124** Web: painel de acompanhamento · Jasmine · 7h
- [x] **T-125** Web: testes de componente do painel · Jasmine · 3h

### Issue 05 — Relatório simplificado por estudo (RF22)

- [x] **T-126** Backend: endpoint do relatório de recrutamento e acompanhamento · Arthur · 4h
- [x] **T-127** Web: tela do relatório por estudo · Mirelle · 7h
- [x] **T-128** Web: testes de componente do relatório · Mirelle · 3h

### Issue 06 — Integração completa entre web, mobile e backend

- [x] **T-109** Líder: contrato OpenAPI das solicitações, painel e relatório · Arthur · 4h
- [x] **T-129** Líder: ambiente integrado (CORS, variáveis e URLs) · Arthur · 4h
- [x] **T-130** Mobile: trocar o mock pela API real e validar no dispositivo · Nidlan · 4h
- [ ] **T-131** Líder: teste manual integral e roteiro da demonstração · Arthur · 3h (sem registro no repositório)

### Issue 07 — Qualidade: testes, regressão e cobertura

- [x] **T-132** QA: fluxo E2E automatizado no web · Maria Eduarda · 6h
- [ ] **T-133** QA: fluxo E2E automatizado no mobile · Maria Eduarda · 6h (parcial: script Maestro escrito, falta executar e salvar a evidência)
- [x] **T-134** DevOps: CI com todos os níveis de teste e relatório de cobertura · Maria Eduarda · 4h
- [x] **T-135** QA: conferir cobertura de 80% e fechar lacunas · Maria Eduarda · 3h
- [ ] **T-136** QA: regressão de RF01 a RF22 (checklist e execução) · Maria Eduarda · 5h (parcial: checklist escrito, falta executar)
- [x] **T-137** Web: testes de componente das telas de resultados, histórico e retirada · Jasmine · 6h
- [x] **T-138** Líder: revisão de código dos PRs da sprint · Arthur · 3h
- [x] **T-139** Web: correções de integração e acabamento das telas · Jasmine · 5h

### Issue 08 — Documentação e acompanhamento da sprint

- [x] **T-140** Líder: gestão da sprint e seção "Processo de desenvolvimento" · Arthur · 4h
- [ ] **T-141** Líder: tag release2 e GitHub Release · Arthur · 1h (pendente)
- [x] **T-142** Backend: diagramas e documentação da API (Swagger) · Adrielly · 3h
- [x] **T-143** Web: README com funcionalidades web e capturas · Jasmine · 5h
- [x] **T-144** Web: README da release (requisitos previstos x concluídos) · Mirelle · 4h
- [x] **T-145** Mobile: README do aplicativo (capturas e execução) · Nidlan · 3h
- [x] **T-146** QA: README de testes, cobertura, instalação e execução · Maria Eduarda · 3h

## 4. Distribuição por membro

| # | Papel | Responsável | Horas | Tasks |
| --- | --- | --- | --- | --- |
| 1 | Líder técnico / Gerente | Arthur | 27h | T-123, T-126, T-109, T-129, T-131, T-138, T-140, T-141 |
| 2 | Desenvolvedor Backend | Adrielly | 26h | T-110, T-111, T-115, T-117, T-118, T-142 |
| 3 | Desenvolvedor Web 1 | Jasmine | 26h | T-124, T-125, T-137, T-139, T-143 |
| 4 | Desenvolvedor Web 2 | Mirelle | 26h | T-119, T-120, T-127, T-128, T-144 |
| 5 | Desenvolvedor Mobile | Nidlan Hendell | 29h | T-112, T-113, T-114, T-116, T-121, T-122, T-130, T-145 |
| 6 | QA / DevOps | Maria Eduarda | 27h | T-132, T-133, T-134, T-135, T-136, T-146 |
| | **Total** | | **161h** | |

## 5. Horas planejadas por dia

| Dia | Data | Marco | Arthur | Adrielly | Jasmine | Mirelle | Nidlan | Maria E. | Total dia | Restante |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 23/11 | Baseline | — | — | — | — | — | — | — | 161 |
| 1 | 24/11 | Planning + contrato OpenAPI (T-109) | 2 | 2 | 1 | 1 | 2 | 2 | 10 | 151 |
| 2 | 25/11 | Modelo de solicitações (T-110) | 2 | 3 | 3 | 3 | 4 | 2 | 17 | 134 |
| 3 | 26/11 | Contrato aprovado (T-109) | 3 | 3 | 3 | 3 | 4 | 2 | 18 | 116 |
| 4 | 27/11 | Backend RF19/RF20 pronto | 3 | 3 | 3 | 3 | 4 | 3 | 19 | 97 |
| 5 | 28/11 | Endpoints do app e decisão | 3 | 3 | 3 | 3 | 4 | 3 | 19 | 78 |
| 6 | 01/12 | Painel e relatório no backend | 3 | 3 | 3 | 3 | 3 | 3 | 18 | 60 |
| 7 | 02/12 | Telas web e mobile novas | 3 | 3 | 3 | 3 | 3 | 3 | 18 | 42 |
| 8 | 03/12 | Integração completa (T-129, T-130) | 3 | 3 | 3 | 3 | 3 | 3 | 18 | 24 |
| 9 | 04/12 | Congelamento + regressão (T-136) | 2 | 2 | 2 | 3 | 2 | 4 | 15 | 9 |
| 10 | 05/12 | Teste manual (T-131) e docs | 3 | 1 | 2 | 1 | 0 | 2 | 9 | 0 |
| | | **Total** | **27** | **26** | **26** | **26** | **29** | **27** | **161** | |

### Dependências críticas

```mermaid
graph LR
    T109[T-109 OpenAPI] --> T110[T-110 migração V11]
    T109 --> T111[T-111 endpoints RF19]
    T109 --> T117[T-117 decisão coordenador]
    T110 --> T111
    T111 --> T112[T-112 mobile confirmar]
    T111 --> T113[T-113 mobile reagendar]
    T111 --> T119[T-119 web solicitações]
    T117 --> T119
    T117 --> T121[T-121 mobile acompanhar]
    T110 --> T123[T-123 painel]
    T109 --> T123
    T123 --> T124[T-124 web painel]
    T123 --> T126[T-126 relatório]
    T126 --> T127[T-127 web relatório]
    T124 --> T132[T-132 E2E web]
    T119 --> T132
    T127 --> T132
    T111 --> T133[T-133 E2E mobile]
    T117 --> T133
    T132 --> T136[T-136 regressão]
    T133 --> T136
    T136 --> T141[T-141 tag release2]
```

## 6. Registro da sprint

### Review

#### O que foi entregue

- **RF19 no backend e no app:** endpoints `POST /me/visitas/{id}/confirmacao` e `POST /me/visitas/{id}/reagendamento`, com regras de status, pertencimento ao participante e não duplicação de pedido pendente. Telas mobile de confirmar presença e reagendar, ligadas à API (PR #95).
- **RF20 no backend:** endpoint `POST /me/estudos/{estudoId}/retirada`. No app a tela existe, mas continua desligada.
- **Decisão do coordenador:** endpoints `GET /estudos/{id}/solicitacoes`, `POST /solicitacoes/{id}/aprovar` e `POST /solicitacoes/{id}/recusar` (com justificativa). Tela web de solicitações com filtros e diálogos de decisão.
- **RF21 (painel):** `GET /estudos/{id}/painel` com contagens por status, vagas ocupadas × limite, visitas e solicitações pendentes; tela web de painel por perfil.
- **RF22 (relatório):** `GET /estudos/{id}/relatorio` com funil de recrutamento e acompanhamento; tela web com download CSV.
- **Integração:** contrato OpenAPI; ambiente alinhado (CORS, `.env`, senha do banco); app consumindo a API real, exceto na retirada.
- **Qualidade:** E2E web com evidência, CI com backend, web e mobile, cobertura mínima de 80% e checklist de regressão RF01–RF22 (ainda não executado).
- **Documentação:** README da Release 2, README principal com instalação e testes, capturas web e processo de desenvolvimento com burndown das Sprints 3 e 4.

#### O que falta

- **Bug #1 (herdado da Sprint 3):** resolvido na Sprint 4 (PR #82 — API responde 409).
- **RF20 no app:** pedir o motivo na tela e ligar a retirada (T-116).
- **Minhas solicitações:** tela do app ainda não existe (T-121 e parte da T-122).
- **E2E mobile:** executar o fluxo Maestro e salvar vídeo ou log (T-133).
- **Regressão:** executar o checklist RF01–RF22 e registrar os defeitos (T-136).
- **Fechamento:** registrar o teste manual e o roteiro da demonstração (T-131) e criar a tag `release2` (T-141).

#### O que melhorar

- **Merges tardios:** evitar concentrar merges nos últimos 2 dias. A Sprint 3 já tinha essa observação; a Sprint 4 reduziu, mas ainda houve concentração entre 03/12 e 05/12.
- **Tasks feitas por outra pessoa:** no Azure, o responsável precisa ser trocado quando uma task muda de mãos — a Sprint 4 teve poucos casos, mas o registro precisa ser automático.
- **Commits sem `AB#`:** manter o padrão `AB#<task>` para amarrar commit e board automaticamente.

#### Impedimentos encontrados

- **Docker no Windows com PostgreSQL nativo na 5432:** testes de integração falharam por conflito de porta e senha entre container e Postgres nativo. Resolvido com `${DB_PORT:-5433}:5432` e `${POSTGRES_PASSWORD:-clinical_dev}` no compose, além de alinhar `application.properties`.
- **Variável de ambiente `SPRING_DATASOURCE_PASSWORD` presa no shell:** o Spring prioriza env var sobre `application.properties`, mascarando o problema. Aviso documentado no README: limpar `SPRING_*` antes de testar.

#### Ações de melhoria para a Sprint 5

- Na troca de projetos, ler o README de instalação **antes** de tentar rodar o sistema localmente.
- Manter o padrão de aviso de ambiente (limpar `SPRING_*`, conferir `docker compose ps` antes de testar).
- Aplicar o mesmo ritual de revisão de PRs da Sprint 4 (revisão em até 1 dia útil, CI verde obrigatório).
- Registrar cada requisito surpresa da professora como issue no Azure antes de implementar.

### Burndown

![Burndown da Sprint 4](img/burndown_sprint4.png)

- **Planejado:** 161h (24/11 a 07/12).
- **Realizado:** o gráfico chega a 0h em 10/12, mas ainda há tasks parciais ou pendentes (ver "O que falta").
- **Análise:** o gráfico mostra que o trabalho real (linha azul) ficou acima da linha ideal (cinza) durante quase toda a sprint. Houve uma queima acentuada entre 27/11 e 30/11 (entrega do backend/mobile inicial), estabilização entre 01/12 e 04/12 (fase de integração) e a queima final entre 07/12 e 10/12. O desvio da linha ideal reflete o tempo gasto na resolução de conflitos de ambiente (Docker/PostgreSQL) e na integração final de web + mobile + backend.

### Contribuição por integrante

| # | Papel | Responsável | Contribuição na sprint |
| --- | --- | --- | --- |
| 1 | Líder técnico / Gerente | Arthur | Planejamento da sprint, contrato OpenAPI (T-109), endpoint do relatório (T-126), ambiente integrado com CORS, variáveis e senha (T-129), revisão de código dos PRs (T-138), gestão da sprint e seção "Processo de desenvolvimento" (T-140). Diagnóstico do conflito entre Docker e PostgreSQL nativo. |
| 2 | Desenvolvedor Backend | Adrielly | Migração V11 e modelo de solicitações (T-110), endpoints de confirmação e reagendamento (T-111), retirada voluntária (T-115), listagem e decisão de solicitações com aprovação aplicando o efeito certo (T-117), testes de integração (T-118) e diagramas/documentação da API (T-142). |
| 3 | Desenvolvedor Web 1 | Jasmine | Painel web por perfil (T-124) e testes de componente do painel (T-125). Completou os testes de componente das telas de resultados, histórico e retirada que ficaram pendentes na Sprint 3 (T-137). Correções de integração e acabamento (T-139) e README web com capturas por requisito (T-143). |
| 4 | Desenvolvedor Web 2 | Mirelle | Tela de solicitações do coordenador com filtros, aprovação e recusa com justificativa (T-119) e testes de componente (T-120). Tela do relatório por estudo com impressão e download CSV (T-127) e testes de componente (T-128). README da Release 2 com requisitos previstos × concluídos (T-144). |
| 5 | Desenvolvedor Mobile | Nidlan Hendell | Telas mobile de confirmar presença (T-112), reagendar (T-113) e retirada voluntária (T-116, ainda desligada), com testes de componente (T-114 e parte da T-122). Integração dos fluxos principais com a API real (T-130) e README do app (T-145). |
| 6 | QA / DevOps | Maria Eduarda | E2E web com Playwright (T-132), script do E2E mobile com Maestro (T-133), CI com backend, web e mobile e cobertura (T-134), meta de 80% (T-135), checklist de regressão (T-136) e README (T-146). Também fez o endpoint do painel (T-123, PR #89) e ligou o RF19 do app à API (PR #95). |

### Requisitos da sprint — situação final

| ID | Concluído | Parcial | Não implementado | Observações |
| --- | --- | --- | --- | --- |
| RF19 | ☒ | ☐ | ☐ | `POST /me/visitas/{id}/confirmacao` e `POST /me/visitas/{id}/reagendamento`. Participante só confirma visita agendada e sua; não pode haver pedido pendente duplicado. Tela mobile com estados de carregando, sucesso e erro. |
| RF20 | ☐ | ☒ | ☐ | API pronta (`POST /me/estudos/{estudoId}/retirada`, motivo obrigatório) e decisão na web. A tela do app está desligada porque não envia o motivo. |
| Decisão do coordenador | ☒ | ☐ | ☐ | `GET /estudos/{id}/solicitacoes`, `POST /solicitacoes/{id}/aprovar` e `POST /solicitacoes/{id}/recusar`. Aprovar aplica o efeito (reagenda ou retira), recusa exige justificativa. Tela web com filtros e diálogos. |
| RF21 | ☒ | ☐ | ☐ | `GET /estudos/{id}/painel` com candidatos por status, vagas ocupadas × limite, visitas por status e solicitações pendentes. Painel web por perfil. |
| RF22 | ☒ | ☐ | ☐ | `GET /estudos/{id}/relatorio` com funil de recrutamento, taxa de comparecimento, visitas por status e retiradas com motivo (PR #96). Tela web com impressão e CSV. |
| Integração | ☐ | ☒ | ☐ | Web e app com a API real; falta a retirada pelo app. |
| Qualidade | ☐ | ☒ | ☐ | E2E web, CI e cobertura prontos; faltam a execução do E2E mobile e da regressão. |
| Documentação | ☐ | ☒ | ☐ | Falta o roteiro da demonstração. |