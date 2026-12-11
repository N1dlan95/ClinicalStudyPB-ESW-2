---
tags:
  - testes
  - regressao
  - qa
release: 2
task: T-136
responsavel: Maria Eduarda
---

# Checklist de regressão: RF01 a RF22

Checklist da task T-136 (AB#4361): confere se o que foi entregue nas releases anteriores continua funcionando e cobre os requisitos da Sprint 4. Os casos R-01 a R-41 e R-43 vêm do [roteiro RF01 a RF18](./roteiro-regressao-rf01-rf18.md), que guarda a execução de 23/11/2026. Aqui todos começam como **Não executado**, porque a regressão precisa ser refeita depois do congelamento do código (04/12/2026). O R-42 foi substituído pelos casos de RF19.

## 1. Como executar

- Ambiente integrado: `docker compose up -d --build` na branch `develop`, com o banco recriado (`docker compose down -v` antes).
- Web em <http://localhost:3000>, API em <http://localhost:8080/api>, Swagger em <http://localhost:8080/api/swagger-ui.html>.
- Contas fictícias do [README](../../../README.md#credenciais-fictícias).
- Anote o commit testado: `________` e quem executou: `________`.

**Status:** Não executado, Aprovado, Reprovado ou Bloqueado.

**Evidências:** salve em `evidencias/regressao-release2/`, com o ID do caso no nome.

**Defeitos:** todo caso reprovado vira um Bug no Azure DevOps, com o número na coluna Defeito. Depois da correção, execute o caso de novo e registre a nova data.

## 2. Bloqueios conhecidos (conferir antes de executar)

> [!NOTE] Atualizado em 11/12/2026
> Todos os bloqueios listados anteriormente foram resolvidos na `develop`: RF19 e RF20 estão ligados no app (`mobile/src/config/funcionalidades.ts`), o endpoint do painel (RF21, PR #89) e o endpoint do relatório (RF22, PR #96) foram mesclados.

| Casos | Motivo | Situação |
| --- | --- | --- |
| RF19 e RF20 pelo app | Chaves de funcionalidade em `mobile/src/config/funcionalidades.ts` | **Liberado** — ambas as chaves ligadas na `develop` (`e015c0e`) |
| RF21 | Endpoint `GET /estudos/{id}/painel` | **Liberado** — PR #89 mesclado na `develop` |
| RF22 com dados | Endpoint `GET /estudos/{id}/relatorio` | **Liberado** — PR #96 mesclado na `develop` |

## 3. RF01 a RF04: usuários, acesso e estudos

| ID | Requisito | Fluxo testado | Perfil | Pré-condições | Dados | Resultado esperado | Obtido | Status | Defeito (AB#) | Evidência | Data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | RF01 | Listagem de usuários e filtros | ADMINISTRADOR | Usuário autenticado | Usuários de demonstração | Lista, filtros por perfil e status funcionando |  | Não executado |  |  |  |
| R-02 | RF01 | Cadastro de usuário com dados válidos | ADMINISTRADOR | Usuário autenticado | E-mail ainda não cadastrado | Usuário criado e listado |  | Não executado |  |  |  |
| R-03 | RF01 | Cadastro com e-mail duplicado | ADMINISTRADOR | Usuário autenticado | E-mail já existente | Mensagem de erro específica e link ao usuário existente |  | Não executado |  |  |  |
| R-04 | RF01 | Edição de usuário e desativação | ADMINISTRADOR | Usuário autenticado | Usuário em ativo | Status atualizado para inativo |  | Não executado |  |  |  |
| R-05 | RF01 | Bloqueio do próprio usuário | ADMINISTRADOR | Usuário autenticado | Usuário logado em edição própria | Mensagem de bloqueio e ação rejeitada |  | Não executado |  |  |  |
| R-06 | RF01 | Validação do formulário vazio | ADMINISTRADOR | Usuário autenticado | Formulário vazio | Erros por campo e bloqueio do cadastro |  | Não executado |  |  |  |
| R-07 | RF02 | Login com credenciais válidas | ADMINISTRADOR / PESQUISADOR / COORDENADOR | Usuários existentes | E-mail e senha corretos | Redirecionamento para tela correta |  | Não executado |  |  |  |
| R-08 | RF02 | Login de participante no painel web | PARTICIPANTE | Conta participante ativa | Credenciais do participante | Acesso bloqueado com mensagem específica |  | Não executado |  |  |  |
| R-09 | RF02 | Login com senha incorreta | QUALQUER | Sistema disponível | E-mail correto, senha errada | Mensagem de credenciais inválidas |  | Não executado |  |  |  |
| R-10 | RF02 | Campos vazios e e-mail inválido | QUALQUER | Tela de login aberta | Dados incompletos | Mensagens de validação sem chamar a API |  | Não executado |  |  |  |
| R-11 | RF02 | Usuário inativo bloqueado | QUALQUER | Usuário com status inativo | Credenciais válidas | Acesso negado e mensagem de conta desativada |  | Não executado |  |  |  |
| R-12 | RF02 | Sessão persistente e logout | QUALQUER | Usuário autenticado | Sessão ativa | Recarregamento mantém login; logout retorna ao login |  | Não executado |  |  |  |
| R-13 | RF03 | Menu e acessos por perfil | ADMINISTRADOR / PESQUISADOR / COORDENADOR | Usuários autenticados | Perfis diferentes | Menus e rotas compatíveis com permissão |  | Não executado |  |  |  |
| R-14 | RF03 | Bloqueio de rota `/usuarios` | PESQUISADOR / COORDENADOR | Usuário logado | URL manual | Tela "Acesso negado" na própria rota, sem redirecionar |  | Não executado |  |  |  |
| R-15 | RF03 | Bloqueio de rota `/estudos/novo` | COORDENADOR / ADMINISTRADOR | Usuário logado | URL manual | Tela "Acesso negado" na própria rota, sem redirecionar |  | Não executado |  |  |  |
| R-16 | RF03 | Acesso sem autenticação | QUALQUER | Sessão inexistente | URL protegida | Redirecionamento para login |  | Não executado |  |  |  |
| R-17 | RF04 | Listagem de estudos por perfil | PESQUISADOR / COORDENADOR / ADMINISTRADOR | Usuários autenticados | Estudos existentes | Ações visíveis conforme perfil |  | Não executado |  |  |  |
| R-18 | RF04 | Cadastro de estudo com dados válidos | PESQUISADOR | Usuário autenticado | Título, objetivo, datas, limite | Estudo salvo e exibido em lista |  | Não executado |  |  |  |
| R-19 | RF04 | Formulário com data inválida e prazo inconsistente | PESQUISADOR | Usuário autenticado | Data de término anterior à inicial | Validação específica da regra de negócio |  | Não executado |  |  |  |
| R-20 | RF04 | Limite de participantes inválido | PESQUISADOR | Usuário autenticado | Número zero ou negativo | Mensagem de erro correta |  | Não executado |  |  |  |
| R-21 | RF04 | Edição de estudo e bloqueio de estudo encerrado | PESQUISADOR | Estudo existente | Estado do estudo | Edição permitida quando aberto; bloqueada quando encerrado |  | Não executado |  |  |  |
| R-22 | RF04 | Busca e filtro por estado | QUALQUER | Lista de estudos | Filtros ativos | Atualização correta da contagem e da listagem |  | Não executado |  |  |  |

## 4. RF05 a RF11: recrutamento

| ID | Requisito | Fluxo testado | Perfil | Pré-condições | Dados | Resultado esperado | Obtido | Status | Defeito (AB#) | Evidência | Data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-23 | RF05 | Cadastrar critério de inclusão/exclusão | PESQUISADOR | Estudo em planejamento | Descrição e tipo | Critério salvo na ficha do estudo |  | Não executado |  |  |  |
| R-24 | RF06 | Cadastrar visita prevista | PESQUISADOR | Estudo ativo | Ordem e atividades do protocolo | Visitas criadas com ordem serial |  | Não executado |  |  |  |
| R-25 | RF07 | Transição de estado do estudo | PESQUISADOR | Estudo em planejamento | Estado alvo | Transições válidas aceitas (PLANEJAMENTO → RECRUTAMENTO → EXECUCAO → ENCERRADO; RECRUTAMENTO → PLANEJAMENTO); transição inválida ou para o mesmo estado rejeitada com mensagem |  | Não executado |  |  |  |
| R-26 | RF08 | Cadastro de candidatos | COORDENADOR | Estudo ativo | Dados do candidato e e-mail | Cadastro em estudo e estado inicial correto |  | Não executado |  |  |  |
| R-27 | RF09 | Avaliação de elegibilidade | COORDENADOR | Candidato cadastrado em estudo com critérios | Sim/Não para cada critério, com observação opcional | Sistema calcula o resultado: ELEGIVEL se atende todos os critérios de inclusão e nenhum de exclusão, senão INELEGIVEL. Todos os critérios precisam ser respondidos |  | Não executado |  |  |  |
| R-28 | RF10 | Consentimento simulado | COORDENADOR | Candidato elegível | Registro do consentimento (não existe recusa) | Consentimento salvo com data e responsável; segunda tentativa, candidato não elegível ou estudo encerrado são bloqueados com mensagem |  | Não executado |  |  |  |
| R-29 | RF11 | Inclusão com limite de vagas | COORDENADOR | Candidato elegível com consentimento | Vagas disponíveis | Inclusão válida; limite respeitado |  | Não executado |  |  |  |
| R-30 | RF11 | Inclusão com vagas esgotadas | COORDENADOR | Estudo sem vagas | Candidato elegível | Bloqueio com mensagem específica |  | Não executado |  |  |  |

## 5. RF12 a RF18: acompanhamento e app

| ID | Requisito | Fluxo testado | Perfil | Pré-condições | Dados | Resultado esperado | Obtido | Status | Defeito (AB#) | Evidência | Data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-31 | RF12 | Agendamento de visita para participante incluído | COORDENADOR | Estudo ativo e participante incluído | Participante, data e visita prevista | Visita agendada e visível para o participante |  | Não executado |  |  |  |
| R-32 | RF12 | Agendamento de visita para participante não incluído | COORDENADOR | Estudo ativo | Participante fora do estudo | Bloqueio do agendamento |  | Não executado |  |  |  |
| R-33 | RF13 | Registro de presença/ausência/cancelamento | COORDENADOR | Visita agendada | Resultado da visita | Estado da visita atualizado corretamente |  | Não executado |  |  |  |
| R-34 | RF13 | Reagendamento e duplicidade de registros | COORDENADOR | Visita agendada | Nova data e motivo | Sistema rejeita operações inválidas |  | Não executado |  |  |  |
| R-35 | RF14 | Registro de resultado fictício da avaliação | COORDENADOR | Participante com visita e avaliação prevista | Dados da avaliação | Resultado anexado e persistente |  | Não executado |  |  |  |
| R-36 | RF14 | Tentativa de avaliação fora do contexto válido | COORDENADOR | Visita sem participante ou sem estudo | Dados inconsistentes | Rejeição da operação |  | Não executado |  |  |  |
| R-43 | RF15 | Consulta do histórico do participante | COORDENADOR / PESQUISADOR | Participante com visitas em situações diferentes e resultados registrados | Participante incluído | Visitas (agendada, realizada, ausente, cancelada) e resultados listados por data |  | Não executado |  |  |  |
| R-37 | RF16 | Retirada direta do participante | COORDENADOR | Participante incluído | Motivo e confirmação | Estado do participante atualizado para retirado |  | Não executado |  |  |  |
| R-38 | RF16 | Retirada sem autorização ou com participante inexistente | COORDENADOR | Dados inválidos | ID ou status inconsistentes | Validação e bloqueio |  | Não executado |  |  |  |
| R-39 | RF17 | Visualização dos estudos do participante no app | PARTICIPANTE | Participante autenticado | Conta de participante | Lista de estudos incluídos com status/visita |  | Não executado |  |  |  |
| R-40 | RF17 | Acesso do participante fora do app | PESQUISADOR / COORDENADOR | Credenciais não de participante | Frontend web | Bloqueio de acesso conforme perfil |  | Não executado |  |  |  |
| R-41 | RF18 | Visualização das próximas visitas no app | PARTICIPANTE | Participante autenticado | Visitas agendadas | Lista correta das próximas visitas e do histórico |  | Não executado |  |  |  |

## 6. RF19 e RF20: pedidos do participante

| ID | Requisito | Fluxo testado | Perfil | Pré-condições | Dados | Resultado esperado | Obtido | Status | Defeito (AB#) | Evidência | Data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-44 | RF19 | Confirmar presença | PARTICIPANTE | Visita própria AGENDADA e futura | Conta participante@ | Presença registrada com data e hora |  | Não executado |  |  |  |
| R-45 | RF19 | Confirmar presença duas vezes | PARTICIPANTE | Presença já confirmada | Mesma visita | 409 PRESENCA_JA_CONFIRMADA |  | Não executado |  |  |  |
| R-46 | RF19 | Pedir reagendamento | PARTICIPANTE | Visita própria AGENDADA e futura | Data futura diferente e motivo | Pedido criado como PENDENTE |  | Não executado |  |  |  |
| R-47 | RF19 | Pedido de reagendamento inválido | PARTICIPANTE | Visita agendada | Sem motivo; data de hoje; data atual da visita | 400 VALIDACAO, sem criar pedido |  | Não executado |  |  |  |
| R-48 | RF19 | Segundo pedido da mesma visita | PARTICIPANTE | Pedido pendente | Outra data | 409 SOLICITACAO_PENDENTE |  | Não executado |  |  |  |
| R-49 | RF19 | Visita de outro participante | PARTICIPANTE | Id de visita de outra conta | Confirmação e reagendamento | 404 nas duas ações |  | Não executado |  |  |  |
| R-50 | RF19 | Aprovar reagendamento | COORDENADOR | Pedido pendente com data dentro da janela | Tela Solicitações | Pedido APROVADO, visita na nova data e presença a confirmar de novo |  | Não executado |  |  |  |
| R-51 | RF19 | Aprovar data fora da janela do protocolo | COORDENADOR | Pedido pendente | Data fora da janela | 400; o pedido continua PENDENTE |  | Não executado |  |  |  |
| R-52 | RF19 | Recusar pedido | COORDENADOR | Pedido pendente | Com e sem justificativa | Sem justificativa é bloqueado; com justificativa fica RECUSADO e a visita não muda |  | Não executado |  |  |  |
| R-53 | RF20 | Pedir retirada | PARTICIPANTE | Participação ativa em estudo não encerrado | Motivo | Pedido PENDENTE; a participação continua ativa |  | Não executado |  |  |  |
| R-54 | RF20 | Segundo pedido de retirada | PARTICIPANTE | Pedido pendente | Motivo | 409 SOLICITACAO_PENDENTE |  | Não executado |  |  |  |
| R-55 | RF20 | Aprovar retirada | COORDENADOR | Pedido de retirada pendente | Tela Solicitações | Participante RETIRADO, visitas agendadas canceladas e vaga liberada |  | Não executado |  |  |  |
| R-56 | RF19, RF20 | Decidir pedido já decidido | COORDENADOR | Pedido APROVADO ou RECUSADO | Nova decisão pela API | 409 SOLICITACAO_JA_DECIDIDA |  | Não executado |  |  |  |
| R-57 | RF19, RF20 | Acesso às solicitações por perfil | PESQUISADOR, ADMINISTRADOR | Usuário autenticado | Rota e API das solicitações | Acesso negado (403) |  | Não executado |  |  |  |

## 7. RF21: painel de acompanhamento

| ID | Requisito | Fluxo testado | Perfil | Pré-condições | Dados | Resultado esperado | Obtido | Status | Defeito (AB#) | Evidência | Data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-58 | RF21 | Números do painel | COORDENADOR | Estudo de qualidade do sono (V14) | Aba Painel | Candidatos por status, vagas, visitas e solicitações iguais aos das telas de origem |  | Não executado |  |  |  |
| R-59 | RF21 | Estudo sem movimento | PESQUISADOR | Estudo novo | Aba Painel | Estado vazio, sem erro |  | Não executado |  |  |  |
| R-60 | RF21 | Acesso por perfil e atalhos | PESQUISADOR, ADMINISTRADOR, PARTICIPANTE | Usuário autenticado | Rota e API do painel | Pesquisador e administrador consultam sem atalhos de decisão; participante recebe 403 |  | Não executado |  |  |  |

## 8. RF22: relatório do estudo

| ID | Requisito | Fluxo testado | Perfil | Pré-condições | Dados | Resultado esperado | Obtido | Status | Defeito (AB#) | Evidência | Data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-61 | RF22 | Relatório com dados | PESQUISADOR, COORDENADOR | Estudo com candidatos e visitas | Aba Relatório | Funil, visitas, comparecimento e retiradas corretos |  | Não executado |  |  |  |
| R-62 | RF22 | Baixar CSV e imprimir | COORDENADOR | Relatório carregado; motivo de retirada começando com = | Botões Baixar CSV e Imprimir | CSV abre com acentos e o motivo aparece como texto; impressão sem menus |  | Não executado |  |  |  |
| R-63 | RF22 | Servidor sem o relatório | COORDENADOR | Endpoint indisponível | Aba Relatório | Mensagem de erro com opção de tentar de novo |  | Não executado |  |  |  |
| R-64 | RF22 | Acesso por perfil | ADMINISTRADOR | Usuário autenticado | Rota do relatório | Acesso negado |  | Não executado |  |  |  |

## 9. Resumo da execução

| Total de casos | Aprovados | Reprovados | Bloqueados | Não executados |
| --- | --- | --- | --- | --- |
| 63 |  |  |  |  |
