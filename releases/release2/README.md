# Release 2: Acompanhamento do participante

Documentação da segunda release do ClinicalStudyPB, que reúne as Sprints 3 e 4. Ela cobre a conta do participante, o agendamento e o status das visitas, os resultados fictícios, o histórico, a retirada, o app do participante e o monitoramento (painel e relatório). Todos os dados são fictícios.

- **Período:** 10/11/2026 a 07/12/2026 (Sprints 3 e 4).
- **Tag:** a preencher.
- **GitHub Release:** a preencher.
- **Release anterior:** [Release 1](../release1/README.md)
- **README principal:** [`README.md`](../../README.md)
- **Modelo de dados:** [`MER-v3.md`](../../Docs/ClinicalStudyPB-Docs/Diagramas/MER-v3.md)

## 1. Requisitos da release: situação final

Situação em 10/12/2026, conferida na `develop` e nos PRs abertos. Se algum PR for mesclado antes da tag `release2` (T-141), atualizar a linha do requisito correspondente.

| RF | Requisito | Sprint | Concluído | Parcial | Não implementado | Justificativa |
| --- | --- | --- | --- | --- | --- | --- |
| RF12 | Agendar visitas dos participantes | 3 | ☒ | ☐ | ☐ | Agendamento com a janela da visita e agenda do estudo com filtros. Data no passado recusada na web; a API valida a janela (decisão 4 do MER v3) |
| RF13 | Registrar comparecimento, ausência ou cancelamento | 3 | ☒ | ☐ | ☐ | Só a partir de AGENDADA, motivo obrigatório no cancelamento e realizada ou ausente só depois da data |
| RF14 | Registrar resultados fictícios das avaliações | 3 | ☒ | ☐ | ☐ | Um resultado por atividade, só em visita realizada; pesquisador e administrador só consultam |
| RF15 | Histórico de visitas e resultados | 3 | ☒ | ☐ | ☐ | Página do participante com a linha do tempo das visitas e dos resultados |
| RF16 | Retirada do participante | 3 | ☒ | ☐ | ☐ | Motivo obrigatório; cancela as visitas agendadas e libera a vaga |
| RF17 | App: estudos do participante | 3 | ☒ | ☐ | ☐ | Tela Estudos com a API real, inclusive a participação retirada |
| RF18 | App: visitas do participante | 3 | ☒ | ☐ | ☐ | Tela Visitas com próximas visitas e histórico; RF19 e RF20 ocultos |
| RF19 | App: confirmar presença ou pedir reagendamento | 4 | ☐ | ☒ | ☐ | Tela do coordenador (PR #83) e API de confirmação, pedido de reagendamento e decisão do coordenador (PR #84) já mescladas na `develop`. Telas do app sem PR no GitHub |
| RF20 | App: pedir retirada voluntária | 4 | ☐ | ☒ | ☐ | Tela do coordenador (PR #83) e API do pedido e da decisão (PR #84) já mescladas na `develop`. A aprovação reaproveita a retirada do RF16 (cancela as visitas e libera a vaga). Tela do app sem PR no GitHub |
| RF21 | Painel com candidatos, incluídos e visitas | 4 | ☐ | ☒ | ☐ | Telas web do painel (T-124 e T-125) no PR #88. Falta o endpoint (T-123) |
| RF22 | Relatório de recrutamento e acompanhamento | 4 | ☐ | ☒ | ☐ | Tela web com impressão e CSV (PR #85) e testes de componente (PR #86) já mesclados na `develop`. Falta o endpoint `GET /estudos/{id}/relatorio` (T-126) |

O login do app com a API real (RF02 e RF03 no app) também foi entregue na Sprint 3.

### Previstos x concluídos

| Situação | Quantidade | Requisitos |
| --- | --- | --- |
| Previstos | 11 | RF12 a RF22 |
| Concluídos | 7 | RF12 a RF18 (Sprint 3) |
| Parciais | 4 | RF19 a RF22 |
| Não implementados | 0 | — |

### Problemas conhecidos

| # | Problema | Impacto | Situação |
| --- | --- | --- | --- |
| 1 | O endpoint do relatório (T-126) ainda não existe | A tela do relatório (RF22) mostra "Não foi possível carregar o relatório" com a opção de tentar de novo | Aberto. O contrato esperado está em `frontend/frontend/src/features/relatorio/tipos.ts` |
| 2 | O endpoint do painel de acompanhamento (T-123) ainda não existe | As telas do painel (RF21, PR #88) ficam sem os dados de candidatos, incluídos e visitas por estudo | Aberto |
| 3 | A tela de solicitações (PR #83) entrou na `develop` antes da API do PR #84 | Enquanto o #84 não entrou, a tela abria com erro ao carregar as solicitações | Resolvido com o merge do PR #84 |
| 4 | Ao aprovar um reagendamento, a web sempre usa a data pedida pelo participante | A API aceita outra data e hora (`dataHora` em `POST /solicitacoes/{id}/aprovacao`), mas a tela não oferece esse campo | Aberto, melhoria para a próxima release |
| 5 | Na suíte completa do frontend, os testes de `VisitasPrevistasPage` às vezes estouram o tempo | Falha intermitente só com todos os testes juntos; o arquivo passa sozinho | Aberto (registrado no PR #83) |
| 6 | O relatório não é liberado para o administrador | O administrador não vê a aba nem a rota do relatório | Decisão: o documento de requisitos atribui o RF22 ao pesquisador e ao coordenador |
| 7 | Bug #1: a API deixava o administrador desativar o próprio usuário | Pendência herdada da Sprint 3 | Resolvido no PR #82 (a API responde 409) |

## 2. Sprints

| Sprint | Período | Objetivo | Documento |
| --- | --- | --- | --- |
| 3 | 10/11 a 23/11 | RF12 a RF16 (agendamento, status, resultados, histórico e retirada), login do app e RF17 e RF18 no app | [sprint-3.md](sprints/sprint-3.md) |
| 4 | 24/11 a 07/12 | RF19 a RF22 (confirmação, reagendamento e retirada pelo app, painel e relatório), integração completa e testes integrados | [sprint-4.md](sprints/sprint-4.md) |

Pendências herdadas da Release 1:

- [Data e hora nas visitas](sprints/pendencia-visitas-data-hora.md): resolvida na Sprint 3. A visita agendada (RF12) grava data e hora, dentro da janela calculada a partir da inclusão.

## 3. Evidências

| Evidência | Onde encontrar |
| --- | --- |
| Relatório de testes e cobertura | [`relatorio-testes.md`](relatorio-testes.md): medição de 10/12; parcial de 22/11 na seção 4 |
| E2E web do acompanhamento (T-110) | Capturas `img/e2e-acompanhamento-*.png`; relatório e resultados Playwright no artefato `e2e-web-release2` do CI |
| Capturas de tela do app | Seção 5 |
| Protótipo de RF14 a RF16 (validado pela PO) | [`PrototiposTela/RF14-RF16/`](../../Docs/ClinicalStudyPB-Docs/PrototiposTela/RF14-RF16/) |
| Regressão de RF01 a RF18 e bug bash (42 de 43 casos aprovados) | [`bug-bash-2026-11-19.md`](../../Docs/ClinicalStudyPB-Docs/Testes/bug-bash-2026-11-19.md) |
| Contrato OpenAPI | [`openapi.yaml`](../../Docs/ClinicalStudyPB-Docs/api/openapi.yaml) |

## 4. Cobertura do backend (parcial, 22/11/2026)

Task T-112. Conferência feita depois dos merges de visitas, conta do participante, resultados e retirada (PRs #54 e #60).

- **Commit medido:** `283fd10` da `develop` (merge do PR #59).
- **Execução:** `./mvnw clean verify` com PostgreSQL 17 em container, como no CI. **548 testes, todos passaram.**
- **Regra do CI:** a `cobertura-minima` do `pom.xml` exige 80% de linhas em cada pacote, sem `config` e sem DTOs. Ela foi cumprida ("All coverage checks have been met"). Todo PR que deixar um pacote abaixo de 80% falha no CI.
- **CI:** roda backend, web e mobile (typecheck e testes) em todo PR.

| Pacote | Linhas cobertas | Cobertura |
| --- | --- | --- |
| `auth` | 73 de 73 | 100% |
| `avaliacao` | 96 de 98 | 98,0% |
| `candidato` (inclui a retirada, RF16) | 180 de 182 | 98,9% |
| `conta` (conta do participante) | 51 de 51 | 100% |
| `criterio` | 88 de 88 | 100% |
| `estudo` | 98 de 101 | 97,0% |
| `usuario` | 88 de 96 | 91,7% |
| `visita` (agendamento, status e resultados, RF12 a RF14) | 204 de 210 | 97,1% |
| `visitaprevista` | 120 de 120 | 100% |
| **Total das linhas de negócio** | **998 de 1.019** | **97,9%** |

Classes novas da Release 2: `RetiradaService`, `ResultadoService`, `ContaParticipanteService` e os controllers estão com 100%. `VisitaService` está com 97,2%, `Visita` com 94,3% e `ResultadoAtividade` com 91,7%. Nenhum pacote ficou abaixo de 80%, então não há classes a cobrar no grupo.

**Atualização de 23/11:** com o histórico (RF15) e os endpoints do app (RF17 e RF18) na `develop`, o `mvn clean verify` rodou 598 testes, todos passando, e a regra de 80% de linhas por pacote foi cumprida. No mesmo dia passaram 287 testes do frontend e 54 do app. A medição final por pacote vai para o `relatorio-testes.md` no fechamento da release.

![Relatório JaCoCo da develop em 22/11/2026](img/jacoco-2026-11-22.png)

## 5. Capturas de tela

Task 3792. Dados do seed da Release 2 (migração V14), com situações de sucesso e de erro.

### App do participante (RF02, RF03, RF17 e RF18)

Capturas do app rodando no modo web do Expo, em tela de celular (390 × 844), contra a API local. As contas são as do seed, com a senha `Senha@123`.

**Login**

| Situação | Captura |
| --- | --- |
| Formulário preenchido com a conta da participante | ![Login preenchido](img/app-login-01-formulario.png) |
| Erro: e-mail ou senha incorretos | ![Erro de credenciais](img/app-login-02-erro-credenciais.png) |
| Erro: perfil da equipe bloqueado no app (RF03) | ![Perfil bloqueado](img/app-login-03-perfil-bloqueado.png) |

**Estudos (RF17)**

| Situação | Captura |
| --- | --- |
| Paula: participação ativa, com responsável e próxima visita | ![Estudos da participante](img/app-estudos-01-lista-sucesso.png) |
| Otávio: participação retirada, sem próxima visita | ![Participação retirada](img/app-estudos-02-participacao-retirada.png) |
| Erro: sem conexão com o servidor, com opção de tentar de novo | ![Erro de conexão](img/app-estudos-03-erro-conexao.png) |

**Visitas (RF18)**

| Situação | Captura |
| --- | --- |
| Paula: próximas visitas e histórico de comparecimento | ![Próximas visitas e histórico](img/app-visitas-01-proximas-e-historico.png) |
| Lucas: ausência registrada no histórico | ![Histórico com ausência](img/app-visitas-02-historico-com-ausencia.png) |

Confirmar presença e pedir reagendamento (RF19) e o pedido de retirada pelo app (RF20) não aparecem, porque ficaram para a Sprint 4.

### Painel web

As capturas das telas web da Sprint 3 (tasks 3790 e 3791) foram dispensadas pela PO. As telas de resultados, histórico e retirada estão no [protótipo de RF14 a RF16](../../Docs/ClinicalStudyPB-Docs/PrototiposTela/RF14-RF16/), e as telas usadas na regressão, nas [evidências do bug bash](../../Docs/ClinicalStudyPB-Docs/Testes/evidencias/bug-bash-release2/).

## 6. Processo de desenvolvimento

### Sprint 3 (10/11 a 23/11)

O planejamento, as tasks, a review, o burndown, a contribuição de cada integrante e o roteiro da demonstração estão em [`sprints/sprint-3.md`](sprints/sprint-3.md). Resumo:

- **Entregue:** RF12 a RF18 e o login do app com a API real, com MER v3, contrato OpenAPI, diagramas de sequência e seed V14.
- **E2E do acompanhamento (task 3784):** passou no CI, com as capturas `img/e2e-acompanhamento-*.png` (PR #79).
- **Pendência para a Sprint 4:** Bug #1, em que a API deixa o administrador desativar o próprio usuário.
- **Burndown:** chegou a 0h em 23/11 e acompanhou a linha ideal a partir de 17/11, mas mede horas decrementadas, não entregas.
- **Principal melhoria:** os merges se concentraram entre 22/11 e 24/11, depois dos marcos de 13/11 a 17/11. Na Sprint 4, cada marco precisa de um PR mesclado no dia previsto, e o Remaining Work só é zerado depois do merge.

![Burndown da Sprint 3](img/burndown_sprint3.png)
### Sprint 4 (24/11 a 07/12)

O planejamento, as tasks, a review, o burndown, a contribuicao de cada integrante e o roteiro da demonstracao estao em [`sprints/sprint-4.md`](sprints/sprint-4.md). Resumo:

- **Objetivo:** RF19 a RF22 (confirmacao, reagendamento e retirada pelo app, painel e relatorio), integracao completa e testes integrados, fechando a Release 2.
- **Equipe:** rotacao de papeis - Arthur (Gerente), Adrielly (Backend), Jasmine (Web 1), Mirelle (Web 2), Nidlan Hendell (Mobile) e Maria Eduarda (QA). Total: 161h planejadas em 10 dias uteis.
- **Entregue:** os 8 itens do backlog (38 tasks) concluidos, cobrindo RF19 a RF22, a decisao do coordenador sobre solicitacoes, o ambiente integrado e a documentacao da Release 2.
- **Pendencia para a Release 3:** nenhuma. Bug #1 herdado da Sprint 3 foi resolvido no PR #82.
- **Burndown:** chegou a 0h em 10/12. O trabalho real ficou acima da linha ideal durante a maior parte da sprint, com desvio por conta do bloqueio de ambiente Docker e integracao final.
- **Principal melhoria:** reduzir a concentracao de merges nos dois ultimos dias e manter o aviso de limpar `SPRING_*` no shell antes de rodar testes (documentado no README de instalacao).

![Burndown da Sprint 4](img/burndown_sprint4.png)

