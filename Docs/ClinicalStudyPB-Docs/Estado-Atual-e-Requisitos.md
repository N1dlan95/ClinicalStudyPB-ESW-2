---
tags:
  - clinicalstudypb
  - eng-sw-2
  - estado-atual
  - requisitos
  - sprint-4
  - handoff
atualizado: 2026-12-11
sprint_atual: 4
branch_referencia: develop
---

# Estado Atual do Sistema e Avaliação de Requisitos (até a Sprint 4)

> [!NOTE] Para a nova equipe (troca de grupos)
> Este documento consolida a **fotografia real do ClinicalStudyPB até a Sprint 4** (branch `develop`). Ele foi feito para ser consultado no **Obsidian** como painel central de avaliação: o que já está implementado, onde está no código, o que possui limitações conhecidas e como verificar se tudo está saudável.
>
> Para testar os fluxos passo a passo, consulte [[Fluxos-e-Guia-de-Testes]].

---

## 1. Visão Geral das Camadas (Sprint 4)

| Camada | Pasta no repositório | Stack | Situação atual |
| --- | --- | --- | --- |
| **Backend (API REST)** | `backend/clinicalstudypb-api` | Java 21 + Spring Boot 4 + Flyway + JPA + JWT | **Operacional** — 16 migrações (`V1` a `V16`), Swagger UI em `/api/swagger-ui.html`, cobertura > 80% por pacote |
| **Painel Web** | `frontend/frontend` | React + TypeScript + Vite + Vitest | **Operacional** — Admin, Pesquisador e Coordenador integrados à API real |
| **App Mobile** | `mobile` | React Native + Expo Router + TypeScript + Jest | **Operacional** — Login, Estudos (RF17), Visitas (RF18), Confirmação/Reagendamento + Histórico de Solicitações (RF19) e Retirada com motivo e confirmação (RF20) |
| **Banco de Dados** | Container `database` (`docker-compose.yml`) | PostgreSQL 17 | **Operacional** — schema gerenciado 100% pelo Flyway + seeds de demonstração (`V2`, `V14`, `V16`) |
| **Orquestração** | `docker-compose.yml` | Docker Compose | **Operacional** — sobe banco (`5432`), API (`8080`) e web (`3000`) com CORS liberado para web (`3000`) e Expo Web (`8081`) |

---

## 2. Resumo de Cumprimento dos Requisitos (RF01 a RF22)

> [!IMPORTANT] Placar até a Sprint 4 (11/12/2026)
> - **Total de requisitos previstos (Releases 1 e 2):** **22** (`RF01` a `RF22`)
> - **Concluídos:** **22** (`100%`)
> - **Parciais:** **0**
> - **Não implementados:** **0**

---

## 3. Matriz Detalhada de Avaliação (RF01 a RF22)

### Módulo A — Usuários e Autenticação (Sprint 1)

| RF | Requisito | Interface | Perfis | Situação | Onde verificar no código |
| --- | --- | --- | --- | --- | --- |
| **RF01** | Cadastrar e gerenciar usuários com perfis | Web + API | Administrador | ✅ Concluído | `clinicalstudypb.usuario.*` · `frontend/src/features/usuarios/` |
| **RF02** | Autenticação (JWT) e encerramento de sessão | Web + Mobile + API | Todos | ✅ Concluído | `clinicalstudypb.auth.*` · `frontend/src/features/auth/` · `mobile/src/features/auth/` |
| **RF03** | Restringir funcionalidades conforme perfil | Web + Mobile + API | Todos | ✅ Concluído | `SecurityConfig.java` · `permissoes.ts` · `RotaProtegida.tsx` · `mobile/src/features/auth/authService.ts` |

### Módulo B — Gestão de Estudos e Protocolo (Sprints 1 e 2)

| RF | Requisito | Interface | Perfis | Situação | Onde verificar no código |
| --- | --- | --- | --- | --- | --- |
| **RF04** | Cadastrar e editar estudos (título, objetivo, responsável, datas, limite) | Web + API | Pesquisador (consulta: Admin/Coord) | ✅ Concluído | `clinicalstudypb.estudo.*` · `EstudosListaPage.tsx` · `EstudoFormPage.tsx` |
| **RF05** | Definir critérios de inclusão e exclusão por estudo | Web + API | Pesquisador (consulta: Coord) | ✅ Concluído | `clinicalstudypb.criterio.*` · `CriteriosPage.tsx` |
| **RF06** | Definir visitas previstas e suas atividades | Web + API | Pesquisador | ✅ Concluído | `clinicalstudypb.visitaprevista.*` · `VisitasPrevistasPage.tsx` |
| **RF07** | Gerenciar estados do estudo (`PLANEJAMENTO`, `RECRUTAMENTO`, `EXECUCAO`, `ENCERRADO`) | Web + API | Pesquisador | ✅ Concluído | `EstadoEstudo.java` · `EstudoService.java` · `EstadoEstudoPage.tsx` |

### Módulo C — Recrutamento e Inclusão (Sprint 2)

| RF | Requisito | Interface | Perfis | Situação | Onde verificar no código |
| --- | --- | --- | --- | --- | --- |
| **RF08** | Cadastrar e editar candidatos vinculados a um estudo | Web + API | Coordenador | ✅ Concluído | `clinicalstudypb.candidato.*` · `CandidatosListaPage.tsx` · `CandidatoFormPage.tsx` |
| **RF09** | Registrar avaliação de critérios de elegibilidade | Web + API | Coordenador | ✅ Concluído | `clinicalstudypb.avaliacao.*` · `AvaliacaoElegibilidadePage.tsx` |
| **RF10** | Registrar consentimento simulado do candidato | Web + API | Coordenador | ✅ Concluído | `ConsentimentoController.java` · `CandidatoDetalhePage.tsx` |
| **RF11** | Incluir candidatos elegíveis com consentimento respeitando limite de vagas (+ criação/vínculo da conta participante) | Web + API | Coordenador | ✅ Concluído | `InclusaoService.java` · `clinicalstudypb.conta.*` · `CandidatoDetalhePage.tsx` |

### Módulo D — Acompanhamento Clínico (Sprint 3)

| RF | Requisito | Interface | Perfis | Situação | Onde verificar no código |
| --- | --- | --- | --- | --- | --- |
| **RF12** | Agendar visitas para participantes incluídos (com validação de janela do protocolo) | Web + API | Coordenador | ✅ Concluído | `clinicalstudypb.visita.*` (`VisitaService`, `JanelaVisita`) · `frontend/src/features/visitas/` |
| **RF13** | Registrar realização, ausência ou cancelamento (motivo obrigatório) | Web + API | Coordenador | ✅ Concluído | `VisitaController.java` · `VisitaService.java` · `frontend/src/features/visitas/` |
| **RF14** | Registrar resultados fictícios das avaliações previstas | Web + API | Coordenador (consulta: Pesq/Admin) | ✅ Concluído | `ResultadoController.java` · `ResultadoService.java` · `frontend/src/features/visitas/` |
| **RF15** | Consultar histórico completo de visitas e avaliações de um participante | Web + API | Coordenador / Pesquisador | ✅ Concluído | `HistoricoController` / `VisitaService` · `frontend/src/features/candidatos/` |
| **RF16** | Registrar retirada direta de um participante (cancela visitas futuras e libera vaga) | Web + API | Coordenador | ✅ Concluído | `RetiradaController.java` · `RetiradaService.java` · `CandidatoDetalhePage.tsx` |

### Módulo E — Aplicativo do Participante (Sprints 3 e 4)

| RF | Requisito | Interface | Perfis | Situação | Onde verificar no código |
| --- | --- | --- | --- | --- | --- |
| **RF17** | Consultar estudos em que o participante está incluído (e retirados) | Mobile + API | Participante | ✅ Concluído | `clinicalstudypb.participante.*` · `mobile/src/features/participante/EstudosView.tsx` |
| **RF18** | Exibir próximas visitas e histórico de comparecimento | Mobile + API | Participante | ✅ Concluído | `ParticipanteController` · `mobile/src/features/participante/VisitasView.tsx` |
| **RF19** | Confirmar presença prevista, pedir reagendamento (com pop-up de confirmação se já confirmada) e acompanhar histórico de solicitações | Mobile + Web + API | Participante (pede) · Coordenador (decide) | ✅ Concluído | `AcoesDoParticipanteController.java` · `SolicitacaoController.java` · `VisitasView.tsx` |
| **RF20** | Solicitar retirada voluntária do estudo (com aviso de consequências, motivo obrigatório, diálogo de confirmação e tratamento de erros) | Mobile + Web + API | Participante (pede) · Coordenador (decide) | ✅ Concluído | `AcoesDoParticipanteController.java` · `EstudosView.tsx` · `PerfilView.tsx` · `funcionalidades.ts` |

### Módulo F — Monitoramento e Relatórios (Sprint 4)

| RF | Requisito | Interface | Perfis | Situação | Onde verificar no código |
| --- | --- | --- | --- | --- | --- |
| **RF21** | Painel com quantidade de candidatos, participantes incluídos, visitas e pendências | Web + API | Coordenador / Pesquisador / Admin | ✅ Concluído | `clinicalstudypb.painel.*` · `frontend/src/features/estudos/` |
| **RF22** | Relatório simplificado de recrutamento e acompanhamento (com impressão e CSV) | Web + API | Coordenador / Pesquisador | ✅ Concluído | `clinicalstudypb.relatorio.*` · `frontend/src/features/estudos/` |

---

## 4. Pontos de Atenção e Limitações Conhecidas (para a equipe receptora)

> [!WARNING] O que funciona, mas merece atenção técnica
> 1. **Aprovação de reagendamento na Web:** a API (`POST /api/solicitacoes/{id}/aprovacao`) aceita que o coordenador escolha outra data/hora diferente da sugerida pelo participante, mas a interface web atualmente aprova diretamente com a data sugerida pelo participante.
> 2. **Timeout intermitente em testes paralelos:**
>    - No **Frontend**, `VisitasPrevistasPage.test.tsx` pode estourar timeout quando todos os arquivos rodam simultaneamente em máquinas com menos CPU (passa normalmente ao rodar isolado).
>    - No **Mobile**, rodar com `--maxWorkers=2` evita disputa de CPU entre as 15 suítes do Jest (`89/89` testes passando).
> 3. **Java local vs Docker:** o projeto compila com **Java 21** (`release 21`). Se a máquina local tiver JDK 25+, o plugin JaCoCo `0.8.12` falha ao instrumentar bytecode versão 69 — nesse caso, use JDK 21 (ou `-Djacoco.skip=true` para testes locais rápidos) ou rode os testes no Docker/CI.
> 4. **Volume antigo do PostgreSQL:** se o backend falhar ao subir com `FATAL: password authentication failed for user "clinical"`, execute `docker compose down -v` para recriar o volume limpo.

---

## 5. Como Conferir o Estado Atual do Sistema em 5 Minutos

1. **Verifique os containers:**
   ```powershell
   docker compose ps
   ```
   Os 3 serviços (`database` healthy na `5432`, `backend` na `8080` e `frontend` na `3000`) devem estar `Up`.
2. **Verifique o contrato vivo da API (Swagger):**
   Acesse `http://localhost:8080/api/swagger-ui.html`.
3. **Rode a checagem automatizada rápida:**
   - **Mobile:** `cd mobile; npm test -- --watchAll=false --maxWorkers=2; npm run typecheck`
   - **Frontend:** `cd frontend/frontend; npm test -- --run; npm run build`
   - **Backend:** `cd backend/clinicalstudypb-api; ./mvnw test`

---

## Documentos Relacionados no Vault
- [[Fluxos-e-Guia-de-Testes]] — passo a passo completo para testar cada fluxo ponta a ponta
- [[MER-v3]] — modelo de dados atualizado até a Release 2 (`V1` a `V16`)
- [[checklist-regressao-rf01-rf22]] — checklist detalhado de casos de teste (`R-01` a `R-60+`)
- [[como-acessar-contrato-api]] — como consultar e validar o `openapi.yaml`
- [[ClinicalStudyPB]] — documento original de contexto e escopo da disciplina
