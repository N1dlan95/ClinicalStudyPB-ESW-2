# Pendência: fechamento do ciclo Coordenador ↔ Estudo ↔ Participante (Visitas)

**Origem:** implementação das rotas de confirmação de presença, solicitações de reagendamento e instanciação de visitas na branch `feat/ConfirmarPresenca`.
**Situação:** em aberto (parte do ciclo já implementada; faltam as integrações listadas abaixo para o fluxo ponta a ponta sem modo mock).

---

## O que já foi implementado

1. **Banco de dados (Flyway `V10__criar_visita_e_solicitacao_reagendamento.sql`):**
   - Tabela `visita` (instância concreta de `visita_prevista` vinculada a `estudo_id` e `candidato_id`, com `status`, `presenca_confirmada` e `presenca_confirmada_em`).
   - Tabela `solicitacao_reagendamento` (vinculada a `visita_id`, com `justificativa` opcional, `status`, `decidido_por_id` e `decidido_em`).
2. **Backend (`clinicalstudypb.visita` e `InclusaoService`):**
   - Instanciação automática das `visita_prevista` do estudo na tabela `visita` ao incluir um candidato (`D0 + diaPrevisto`, às `09:00`).
   - Rotas do participante (`ROLE_PARTICIPANTE`):
     - `GET /api/participante/visitas`
     - `GET /api/participante/visitas/reagendamentos`
     - `POST /api/participante/visitas/{visitaId}/confirmacao`
     - `POST /api/participante/visitas/{visitaId}/reagendamento`
   - Rotas do coordenador (`ROLE_COORDENADOR`):
     - `GET /api/estudos/{estudoId}/visitas`
     - `PATCH /api/solicitacoes-reagendamento/{solicitacaoId}` (aprovar com nova data/hora ou recusar).
3. **Painel Web:**
   - Tela `VisitasConfirmacoesPage` (`/estudos/:estudoId/visitas`) para o coordenador acompanhar confirmações, ler justificativas de reagendamento e remarcar/recusar.
   - Leitura do bloco `acesso` no detalhe do candidato (`CandidatoDetalhePage`), com diálogo de credenciais iniciais, selo `Conta de acesso vinculada` e tratamento de `CONTA_COM_OUTRO_PERFIL`.
4. **App Mobile:**
   - Confirmação de presença, pop-up de confirmação caso o participante já tenha confirmado presença antes de pedir reagendamento, modal com justificativa opcional e aba **Reagendamentos** dentro de **Visitas**.

---

## O que falta para fechar 100% o ciclo

1. **Criação e vínculo automático da conta `PARTICIPANTE` no `InclusaoService` (Backend):**
   - Ao incluir o candidato (`POST /api/candidatos/{id}/inclusao`), criar o usuário com perfil `PARTICIPANTE` (ou reutilizar se já existir `PARTICIPANTE` com o mesmo e-mail), gerar senha inicial (BCrypt em `usuario.senha_hash`), preencher `candidato.usuario_id` e devolver o bloco `acesso` (`{ email, contaCriada, senhaInicial }`) no `InclusaoResponse`.
   - Retornar erro `409 CONTA_COM_OUTRO_PERFIL` se já existir conta com o mesmo e-mail para outro perfil.
   - *Motivo:* sem `candidato.usuario_id` preenchido, `GET /api/participante/visitas` não consegue localizar as visitas instanciadas para o participante recém-incluído.
2. **Endpoints restantes do participante no Backend (RF17 e RF20):**
   - `GET /api/participante/estudos` (listar estudos em que o participante autenticado está incluído).
   - `POST /api/participante/estudos/{id}/retirada` (registrar solicitação de retirada voluntária).
   - *Motivo:* atualmente o app mobile usa esses endpoints em `participanteService.ts` quando `EXPO_PUBLIC_API_URL` está configurado.
3. **Agendamento manual e registro de execução da visita no Backend (RF12 e RF13):**
   - Endpoints para o coordenador agendar visitas avulsas (`POST /api/estudos/{id}/visitas`) e alterar o status da visita para `REALIZADA`, `AUSENTE` ou `CANCELADA` (com motivo obrigatório no cancelamento), garantindo que visitas concluídas passem automaticamente para a aba **Histórico** no mobile.
4. **Contrato OpenAPI e testes integrados:**
   - Atualizar `Docs/ClinicalStudyPB-Docs/api/openapi.yaml` com todas as rotas novas de `/participante/**`, `/estudos/{id}/visitas` e `/solicitacoes-reagendamento/{id}`.
   - Adicionar testes de integração (`MockMvc` + PostgreSQL/Testcontainers) validando o ciclo completo: inclusão → login mobile → confirmação/reagendamento → decisão do coordenador.

---

## Critério de pronto

- Coordenador inclui candidato na web → recebe senha inicial no diálogo → participante entra no app mobile com esse e-mail e senha → enxerga seus estudos e visitas reais instanciadas → confirma presença ou solicita reagendamento com justificativa → coordenador vê e decide na web → participante vê o status atualizado na aba **Reagendamentos** e a nova data em **Próximas**.
