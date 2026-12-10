# ClinicalStudyPB

Sistema simplificado de gestão do ciclo de vida de estudos clínicos, desenvolvido na disciplina de Engenharia de Software II (UEPB, 2026.2).


## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Release 1: escopo](#release-1-escopo)
- [Release 2: escopo](#release-2-escopo)
- [Arquitetura](#arquitetura)
- [Funcionalidades desenvolvidas](#funcionalidades-desenvolvidas)
- [Stack](#stack)
- [Como executar](#como-executar)
- [Testes e cobertura](#testes-e-cobertura)
- [API e documentação interativa](#api-e-documentação-interativa)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Fluxo de trabalho](#fluxo-de-trabalho)
- [Equipe e papéis](#equipe-e-papéis)

## Sobre o projeto

O ClinicalStudyPB reproduz, de forma simplificada, o ciclo de vida de um estudo clínico: o pesquisador cadastra o estudo e define os critérios de inclusão e exclusão e as visitas previstas; o coordenador cadastra os candidatos, avalia a elegibilidade, registra o consentimento e inclui participantes respeitando o limite de vagas.

O desenvolvimento segue Scrum, com o board, as sprints e o burndown no Azure DevOps. A cada sprint os papéis da equipe rotacionam; testes, documentação e revisão de código são responsabilidade de todos.

A dinâmica da disciplina e os requisitos do sistema estão no documento [Dinâmica e Requisitos (PDF)](Docs/ClinicalStudyPB-Docs/Contexto-Geral/Din%C3%A2mica-e-Requisitos.pdf).

## Release 1: escopo

A Release 1 (**Estrutura e recrutamento**) reúne as Sprints 1 e 2 e entrega uma aplicação web que permite cadastrar um estudo, avaliar candidatos e incluir participantes. **Entregue em 10/11/2026** (merge da `develop` na `master` pelo PR #50, tag `v1.0.0` e [GitHub Release](https://github.com/N1dlan95/ClinicalStudyPB-ESW-2/releases/tag/v1.0.0)).

| ID | Requisito | Sprint | Situação |
| --- | --- | --- | --- |
| RF01 | Cadastrar e gerenciar usuários (pesquisador, coordenador, administrador, participante) | 1 | Entregue |
| RF02 | Autenticação e encerramento de sessão | 1 | Entregue |
| RF03 | Restringir funcionalidades conforme o perfil | 1 | Entregue |
| RF04 | Cadastrar estudos (título, objetivo, responsável, datas, limite de participantes) | 1 (fechado na 2) | Entregue |
| RF05 | Critérios de inclusão e exclusão | 2 | Entregue |
| RF06 | Visitas previstas e atividades | 2 | Entregue |
| RF07 | Estados do estudo | 2 | Entregue |
| RF08 | Cadastro de candidatos | 2 | Entregue |
| RF09 | Avaliação de elegibilidade | 2 | Entregue |
| RF10 | Consentimento simulado | 2 | Entregue |
| RF11 | Inclusão com limite de vagas | 2 | Entregue |

**App mobile:** o desenvolvimento foi congelado nesta release. Os requisitos RF17 a RF20 (estudos, visitas e retirada) ficam para a Release 2.

A situação de cada requisito, as evidências e as capturas de tela estão no [README da Release 1](releases/release1/README.md). Os testes e a cobertura estão no [relatório de testes](releases/release1/relatorio-testes.md).

## Release 2: escopo

A Release 2 (**Acompanhamento e mobile**) reúne as Sprints 3 e 4, de 10/11 a 07/12/2026. Ela acompanha os participantes incluídos na web e entrega o app do participante. **Em andamento:** a Sprint 3 terminou em 23/11.

| ID | Requisito | Sprint | Situação |
| --- | --- | --- | --- |
| RF12 | Agendar visitas para os participantes incluídos | 3 | Entregue |
| RF13 | Registrar a realização, ausência ou cancelamento de visitas | 3 | Entregue |
| RF14 | Registrar resultados fictícios das avaliações previstas | 3 | Entregue |
| RF15 | Consultar o histórico de visitas e avaliações de um participante | 3 | Entregue |
| RF16 | Registrar a retirada de um participante do estudo | 3 | Entregue |
| RF17 | App: estudos em que o participante está incluído | 3 | Entregue |
| RF18 | App: próximas visitas e histórico de comparecimento | 3 | Entregue |
| RF19 | App: confirmar presença ou pedir reagendamento | 4 | Planejado |
| RF20 | App: pedir retirada voluntária | 4 | Planejado |
| RF21 | Painel com candidatos, incluídos e visitas | 4 | Planejado |
| RF22 | Relatório de recrutamento e acompanhamento | 4 | Planejado |

O login do app com a API real também entrou na Sprint 3. A situação de cada requisito e as evidências estão no [README da Release 2](releases/release2/README.md).

## Arquitetura

```mermaid
flowchart LR
    U[Usuário no navegador] --> F[Frontend web<br/>porta 3000]
    F -->|HTTP + JWT| A[API REST Spring Boot<br/>porta 8080, base /api]
    A -->|JPA| D[(PostgreSQL<br/>porta 5432)]
    A -. migrações .-> M[Flyway]
    M --> D
    O[Contrato OpenAPI] -. documenta .-> A
```

- **Frontend web:** telas por perfil (menus e rotas restritos conforme o perfil do usuário).
- **Backend:** API REST organizada em pacotes por funcionalidade (por exemplo `estudo`, `candidato` e `visitaprevista`, além do pacote `config` com a segurança). A autenticação usa token JWT e o acesso às rotas é controlado por perfil.
- **Banco de dados:** PostgreSQL, com o esquema criado e versionado pelo Flyway na inicialização da API.
- **Contrato da API:** descrito em OpenAPI (`openapi.yaml`) e publicado no Swagger UI, gerado pelo springdoc-openapi.

O modelo de dados está em [`Docs/ClinicalStudyPB-Docs/Diagramas/MER-v3.md`](Docs/ClinicalStudyPB-Docs/Diagramas/MER-v3.md).

## Funcionalidades desenvolvidas

### Web

Painel da equipe em React. Cada perfil vê só o menu, as abas e os botões que pode usar (RF03), e a API recusa com 403 o que o perfil não pode fazer. As capturas abaixo foram tiradas em 09/12/2026 com a `develop`, a API local e os dados de demonstração do seed (migrações até a V14), entrando com as contas fictícias de [Credenciais fictícias](#credenciais-fictícias). Ficam em [`Docs/ClinicalStudyPB-Docs/Capturas/web/`](Docs/ClinicalStudyPB-Docs/Capturas/web/), com o prefixo do requisito no nome do arquivo.

| RF | Tela | Perfis |
| --- | --- | --- |
| RF01 | Usuários (`/usuarios`) | Administrador |
| RF02, RF03 | Login (`/login`) e acesso negado | Todos |
| RF04 | Estudos (`/estudos`, `/estudos/novo`, `/estudos/:id/editar`) | Pesquisador cadastra e edita; administrador e coordenador consultam |
| RF05 | Critérios (`/estudos/:id/criterios`) | Pesquisador altera; os outros consultam |
| RF06 | Visitas previstas (`/estudos/:id/visitas-previstas`) | Pesquisador |
| RF07 | Estado do estudo (`/estudos/:id/estado`) | Pesquisador |
| RF08 a RF11 | Candidatos, avaliação, consentimento e inclusão (`/estudos/:id/candidatos`) | Coordenador |
| RF12, RF13 | Agenda do estudo (`/estudos/:id/agenda`) | Coordenador agenda e registra; pesquisador e administrador consultam |
| RF14 | Resultados da visita (`/estudos/:id/visitas/:visitaId/resultados`) | Coordenador registra; pesquisador e administrador consultam |
| RF15, RF16 | Histórico e retirada (`/estudos/:id/candidatos/:candidatoId/historico`) | Histórico: os três perfis; retirada: coordenador |
| RF21 | Painel de acompanhamento (`/estudos/:id/painel`) | Pesquisador, coordenador e administrador |
| RF22 | Relatório do estudo (`/estudos/:id/relatorio`) | Pesquisador e coordenador |

#### RF01: usuários

O administrador lista os usuários com busca por nome ou e-mail e filtros de perfil e status, cadastra e edita. O formulário pede nome, e-mail, perfil (com a descrição do que cada perfil faz), senha e a situação ativa ou inativa. Erros: campos obrigatórios em branco, com a lista do que falta no topo; e-mail já usado por outro usuário (409 da API), com o atalho para o usuário existente. A API também impede o administrador de desativar o próprio usuário.

| Situação | Captura |
| --- | --- |
| Lista de usuários | ![Lista de usuários](Docs/ClinicalStudyPB-Docs/Capturas/web/rf01-01-usuarios-lista.png) |
| Erro: campos obrigatórios | ![Campos obrigatórios](Docs/ClinicalStudyPB-Docs/Capturas/web/rf01-02-usuario-erro-validacao.png) |
| Erro: e-mail duplicado | ![E-mail duplicado](Docs/ClinicalStudyPB-Docs/Capturas/web/rf01-03-usuario-erro-email-duplicado.png) |

#### RF02 e RF03: login e acesso por perfil

O login valida e-mail e senha na tela e na API (JWT). Com credenciais erradas aparece "E-mail ou senha incorretos"; o participante é recusado na web, porque usa só o aplicativo. Depois do login, o menu e as ações mudam conforme o perfil: o administrador vê Usuários; o coordenador vê Candidatos, Agenda e Solicitações; o pesquisador vê o cadastro e a edição dos estudos. Uma rota fora do perfil mostra "Acesso negado" (código 403). Sair encerra a sessão; um token expirado leva de volta ao login.

| Situação | Captura |
| --- | --- |
| Tela de login | ![Login](Docs/ClinicalStudyPB-Docs/Capturas/web/rf02-01-login.png) |
| Erro: credenciais incorretas | ![Credenciais incorretas](Docs/ClinicalStudyPB-Docs/Capturas/web/rf02-02-login-erro-credenciais.png) |
| Erro: campos em branco | ![Campos em branco](Docs/ClinicalStudyPB-Docs/Capturas/web/rf02-03-login-erro-validacao.png) |
| Estudos vistos pelo administrador | ![Administrador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf03-01-estudos-administrador.png) |
| Estudos vistos pelo coordenador | ![Coordenador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf03-03-estudos-coordenador.png) |
| Coordenador em Usuários: acesso negado | ![Acesso negado](Docs/ClinicalStudyPB-Docs/Capturas/web/rf03-02-acesso-negado-coordenador.png) |

#### RF04: estudos

A lista mostra título, objetivo, responsável, período, vagas e estado, com busca e filtro por estado. O pesquisador cadastra e edita (título, objetivo, pesquisador responsável, datas e limite de participantes); o estudo nasce em Planejamento e não pode ser editado depois de encerrado. Erros: campos obrigatórios, data de término anterior à de início e limite menor que 1.

| Situação | Captura |
| --- | --- |
| Lista de estudos (pesquisador) | ![Estudos](Docs/ClinicalStudyPB-Docs/Capturas/web/rf04-01-estudos-lista.png) |
| Erro: campos obrigatórios | ![Novo estudo com erros](Docs/ClinicalStudyPB-Docs/Capturas/web/rf04-02-estudo-erro-validacao.png) |

#### RF05: critérios de inclusão e exclusão

O pesquisador cadastra, edita, reordena e remove critérios de inclusão e de exclusão, exibidos em duas colunas. As alterações só são aceitas com o estudo em Planejamento; fora dessa fase o formulário fica bloqueado com o aviso. Erro: descrição vazia ou fora de 3 a 500 caracteres.

| Situação | Captura |
| --- | --- |
| Critérios do estudo | ![Critérios](Docs/ClinicalStudyPB-Docs/Capturas/web/rf05-01-criterios.png) |
| Erro: descrição em branco | ![Critério sem descrição](Docs/ClinicalStudyPB-Docs/Capturas/web/rf05-02-criterio-erro-validacao.png) |
| Bloqueio: estudo fora de Planejamento | ![Critérios bloqueados](Docs/ClinicalStudyPB-Docs/Capturas/web/rf05-03-criterios-bloqueados-fora-planejamento.png) |

#### RF06: visitas previstas e atividades

O pesquisador define as visitas do protocolo (nome, dia previsto após a inclusão D0, janela de tolerância e descrição) e as atividades de cada visita. A prévia de calendário mostra as datas a partir de uma data de referência, sem salvar. Erros: nome da visita e descrição das atividades obrigatórios.

| Situação | Captura |
| --- | --- |
| Visitas previstas com atividades | ![Visitas previstas](Docs/ClinicalStudyPB-Docs/Capturas/web/rf06-01-visitas-previstas.png) |
| Erro: nome e atividades em branco | ![Visita sem nome](Docs/ClinicalStudyPB-Docs/Capturas/web/rf06-02-visita-prevista-erro-validacao.png) |

#### RF07: estados do estudo

O estudo passa por Planejamento, Recrutamento, Em execução e Encerrado, só para a frente e com confirmação. Encerrado é terminal: a tela só consulta.

| Situação | Captura |
| --- | --- |
| Fase atual e próximas etapas | ![Estado do estudo](Docs/ClinicalStudyPB-Docs/Capturas/web/rf07-01-estado-do-estudo.png) |
| Confirmação da mudança | ![Confirmação](Docs/ClinicalStudyPB-Docs/Capturas/web/rf07-02-estado-confirmacao.png) |
| Estudo encerrado, sem transição | ![Encerrado](Docs/ClinicalStudyPB-Docs/Capturas/web/rf07-03-estado-encerrado.png) |

#### RF08: candidatos

O coordenador lista os candidatos do estudo com busca e filtro por status, vê o contador de vagas e cadastra candidatos (nome, data de nascimento, e-mail e telefone). O cadastro só é liberado com o estudo em Recrutamento. Erros: campos obrigatórios, e-mail inválido ou já cadastrado no estudo.

| Situação | Captura |
| --- | --- |
| Lista de candidatos | ![Candidatos](Docs/ClinicalStudyPB-Docs/Capturas/web/rf08-01-candidatos-lista.png) |
| Erro: campos obrigatórios | ![Novo candidato com erros](Docs/ClinicalStudyPB-Docs/Capturas/web/rf08-02-candidato-erro-validacao.png) |
| Bloqueio: estudo fora de Recrutamento | ![Fora de recrutamento](Docs/ClinicalStudyPB-Docs/Capturas/web/rf08-03-candidatos-fora-de-recrutamento.png) |

#### RF09: avaliação de elegibilidade

Cada critério do estudo recebe Sim ou Não, com observação opcional. O candidato fica Elegível se atende a todos os critérios de inclusão e a nenhum de exclusão; caso contrário, Inelegível. Erro: registrar sem responder todos os critérios.

| Situação | Captura |
| --- | --- |
| Avaliação critério por critério | ![Avaliação](Docs/ClinicalStudyPB-Docs/Capturas/web/rf09-01-avaliacao.png) |
| Erro: critérios sem resposta | ![Avaliação incompleta](Docs/ClinicalStudyPB-Docs/Capturas/web/rf09-02-avaliacao-erro-validacao.png) |

#### RF10: consentimento simulado

No detalhe do candidato elegível, o coordenador registra o consentimento com confirmação; a data e quem registrou ficam gravados. Sem consentimento, a inclusão fica desabilitada.

| Situação | Captura |
| --- | --- |
| Consentimento pendente (inclusão bloqueada) | ![Consentimento pendente](Docs/ClinicalStudyPB-Docs/Capturas/web/rf10-01-consentimento-pendente.png) |
| Confirmação do registro | ![Confirmar consentimento](Docs/ClinicalStudyPB-Docs/Capturas/web/rf10-02-consentimento-confirmacao.png) |

#### RF11: inclusão com limite de vagas

O candidato elegível e com consentimento é incluído com confirmação; o contador de vagas é atualizado e o participante recebe o acesso ao aplicativo. Com as vagas esgotadas, a inclusão é bloqueada com o aviso.

| Situação | Captura |
| --- | --- |
| Confirmação da inclusão | ![Confirmar inclusão](Docs/ClinicalStudyPB-Docs/Capturas/web/rf11-01-inclusao-confirmacao.png) |
| Bloqueio: vagas esgotadas | ![Vagas esgotadas](Docs/ClinicalStudyPB-Docs/Capturas/web/rf11-02-inclusao-bloqueada-vagas-esgotadas.png) |

#### RF12: agenda e agendamento de visitas

A agenda lista as visitas do estudo com indicadores por status, busca, filtros de período e status. O coordenador agenda uma visita prevista para um participante incluído; a data sugerida e a janela do protocolo são calculadas a partir da inclusão. Erros: participante não incluído, visita já agendada para o participante e data no passado.

| Situação | Captura |
| --- | --- |
| Agenda do estudo (coordenador) | ![Agenda](Docs/ClinicalStudyPB-Docs/Capturas/web/rf12-01-agenda.png) |
| Erro: visita já agendada e data no passado | ![Agendamento com erros](Docs/ClinicalStudyPB-Docs/Capturas/web/rf12-02-agendamento-erro-validacao.png) |

#### RF13: realização, ausência e cancelamento

Na visita agendada, o coordenador registra Realizada, Ausente ou Cancelar, com observações. Erro: cancelar sem informar o motivo.

| Situação | Captura |
| --- | --- |
| Escolha da ação | ![Ações na visita](Docs/ClinicalStudyPB-Docs/Capturas/web/rf13-01-registrar-acao.png) |
| Erro: cancelamento sem motivo | ![Cancelamento sem motivo](Docs/ClinicalStudyPB-Docs/Capturas/web/rf13-02-cancelamento-sem-motivo.png) |

#### RF14: resultados das atividades

Depois de a visita ser marcada como realizada, o coordenador registra o resultado fictício de cada atividade prevista, com observação; pesquisador e administrador consultam. Erros: resultado em branco; visita ainda não realizada.

| Situação | Captura |
| --- | --- |
| Resultados registrados | ![Resultados](Docs/ClinicalStudyPB-Docs/Capturas/web/rf14-01-resultados.png) |
| Erro: resultado em branco | ![Resultado em branco](Docs/ClinicalStudyPB-Docs/Capturas/web/rf14-02-resultados-erro-validacao.png) |
| Bloqueio: visita ainda agendada | ![Visita não realizada](Docs/ClinicalStudyPB-Docs/Capturas/web/rf14-03-resultados-visita-nao-realizada.png) |

#### RF15: histórico do participante

Linha do tempo das visitas do participante, da mais antiga para a mais recente, com status, resultados das atividades e motivos de ausência ou cancelamento. Participante retirado mostra a data, quem registrou e o motivo.

| Situação | Captura |
| --- | --- |
| Histórico do participante | ![Histórico](Docs/ClinicalStudyPB-Docs/Capturas/web/rf15-01-historico.png) |
| Histórico de participante retirado | ![Histórico de retirado](Docs/ClinicalStudyPB-Docs/Capturas/web/rf15-02-historico-retirado.png) |

#### RF16: retirada do participante

O coordenador registra a retirada a partir do histórico, com motivo obrigatório (até 500 caracteres). As visitas agendadas são canceladas e a vaga é liberada.

| Situação | Captura |
| --- | --- |
| Diálogo de retirada | ![Retirada](Docs/ClinicalStudyPB-Docs/Capturas/web/rf16-01-retirada-dialogo.png) |
| Erro: motivo em branco | ![Retirada sem motivo](Docs/ClinicalStudyPB-Docs/Capturas/web/rf16-02-retirada-erro-motivo.png) |

#### RF21: painel de acompanhamento

Aberto pelo link "Painel" na lista de estudos ou pela aba do estudo, para pesquisador, coordenador e administrador (só leitura). Cartões: candidatos por status, vagas ocupadas x limite (com aviso de vagas esgotadas), visitas realizadas x pendentes (com ausentes e canceladas) e solicitações pendentes. Os atalhos "Ver candidatos" e "Decidir solicitações" aparecem só para o coordenador. Estados de carregando, vazio (estudo sem candidatos, visitas nem solicitações) e erro com "Tentar de novo".

A tela consome `GET /estudos/{id}/painel` (task T-123), que ainda não está na `develop`. Por isso, nas capturas de sucesso a resposta desse endpoint foi simulada no navegador com os números contados no banco do seed (candidatos e visitas por status e o limite de vagas de cada estudo). A captura de erro mostra a tela real com a API atual, que ainda não tem a rota.

| Situação | Captura |
| --- | --- |
| Coordenador, estudo em execução | ![Painel do coordenador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf21-01-painel-coordenador.png) |
| Pesquisador, estudo em recrutamento | ![Painel do pesquisador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf21-03-painel-pesquisador.png) |
| Administrador, vagas esgotadas | ![Painel do administrador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf21-04-painel-administrador.png) |
| Estado vazio | ![Painel vazio](Docs/ClinicalStudyPB-Docs/Capturas/web/rf21-02-painel-vazio.png) |
| Erro: endpoint indisponível | ![Painel com erro](Docs/ClinicalStudyPB-Docs/Capturas/web/rf21-05-painel-erro.png) |

#### RF22: relatório do estudo

Relatório simplificado por estudo com o funil de recrutamento (cadastrados, elegíveis, inelegíveis, incluídos e retirados), as visitas por status com a taxa de comparecimento e a lista de retiradas com o motivo, com opções de imprimir e baixar CSV. Pesquisador e coordenador acessam.

A tela (T-127, PR #85) já está na `develop`, mas o endpoint `GET /estudos/{id}/relatorio` (T-126) ainda não existe. As capturas foram tiradas com o código do PR #85 e a resposta do endpoint simulada a partir do banco do seed, como no painel. Sem o endpoint, a tela mostra o erro com "Tentar novamente".

| Situação | Captura |
| --- | --- |
| Coordenador, estudo em execução | ![Relatório do coordenador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf22-01-relatorio-coordenador.png) |
| Pesquisador, estudo em recrutamento | ![Relatório do pesquisador](Docs/ClinicalStudyPB-Docs/Capturas/web/rf22-02-relatorio-pesquisador.png) |
| Erro: endpoint indisponível | ![Relatório com erro](Docs/ClinicalStudyPB-Docs/Capturas/web/rf22-03-relatorio-erro.png) |

## Stack

| Camada | Tecnologia |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Maven (wrapper `mvnw`), Spring Security com JWT, JPA/Hibernate, Flyway |
| Banco de dados | PostgreSQL 17 |
| Frontend web | React 19, TypeScript, Vite, React Router e Axios |
| Mobile | React Native com Expo (app do participante) |
| Documentação da API | Contrato OpenAPI (`openapi.yaml`) e Swagger UI com springdoc-openapi |
| Testes e cobertura | JUnit 5, Mockito e JaCoCo (backend); Vitest e Testing Library (frontend); Playwright (E2E) |
| Infraestrutura | Docker e Docker Compose |
| Integração contínua | GitHub Actions (testes e cobertura a cada pull request) |
| Gestão | Azure DevOps (board, sprints e burndown) |

## Como executar

### Pré-requisitos

| Para | Precisa de |
| --- | --- |
| Subir banco, API e web | Git e Docker Desktop em execução (no Windows, com o WSL 2 habilitado) |
| Rodar o app mobile | Node.js 24 e o app Expo Go no celular, ou o Android Studio com um emulador |
| Rodar os testes fora do Docker | Java 21 e Node.js 24 |

### Baixar o projeto

```bash
git clone https://github.com/N1dlan95/ClinicalStudyPB-ESW-2.git
cd ClinicalStudyPB-ESW-2
```

A Release 2 em desenvolvimento está na branch `develop` (`git switch develop`).

### Subir banco, API e web

Na raiz do repositório:

```bash
docker compose up --build
```

As portas 3000, 8080 e 5432 precisam estar livres. Se houver um PostgreSQL instalado no computador, pare o serviço dele antes, porque ele ocupa a porta 5432.

Depois, acesse:

| Serviço | Endereço |
| --- | --- |
| Frontend | <http://localhost:3000> |
| API | <http://localhost:8080/api> |
| Swagger UI | <http://localhost:8080/api/swagger-ui.html> |
| PostgreSQL | `localhost:5432` |

As migrações do Flyway rodam automaticamente na primeira inicialização. Para executar em segundo plano use `docker compose up --build -d`, e para parar use `docker compose down`.

Os detalhes (logs, volumes, remoção dos dados e configuração de produção com `JWT_SECRET`) estão em [`DOCKER.md`](DOCKER.md).

### Rodar o app mobile

Com o projeto no ar pelo Docker Compose, em outro terminal:

```bash
cd mobile
npm install
```

Depois, escolha onde abrir o app:

| Onde | Comando (na pasta `mobile`) |
| --- | --- |
| Emulador Android | `npx expo start --android` |
| Celular físico (Expo Go), PowerShell | `$env:EXPO_PUBLIC_API_URL="http://<IP do computador>:8080"; npx expo start --clear` |
| Celular físico (Expo Go), macOS ou Linux | `EXPO_PUBLIC_API_URL=http://<IP do computador>:8080 npx expo start --clear` |

No celular, use a mesma rede Wi-Fi do computador e leia o QR code do terminal. Entre com uma conta de participante da tabela abaixo. Os detalhes (simulador iOS, modo demonstração e problemas de conexão) estão no [README do app](mobile/README.md).

### Rodar a web fora do Docker (desenvolvimento)

Com o banco e a API no ar (`docker compose up -d database backend`):

```bash
cd frontend/frontend
npm install
npm run dev
```

A web abre em <http://localhost:5173> e repassa as chamadas `/api` para a porta 8080.

### Credenciais fictícias

A migração V2 cria um usuário de teste para cada perfil, e a V14 cria mais três contas de participante. Os dados são fictícios e valem apenas para o ambiente de desenvolvimento e avaliação.

| Perfil | E-mail | Senha |
| --- | --- | --- |
| ADMINISTRADOR | `admin@clinicalstudypb.test` | `Senha@123` |
| PESQUISADOR | `pesquisador@clinicalstudypb.test` | `Senha@123` |
| COORDENADOR | `coordenador@clinicalstudypb.test` | `Senha@123` |
| PARTICIPANTE | `participante@clinicalstudypb.test` | `Senha@123` |
| PARTICIPANTE | `participante2@clinicalstudypb.test` | `Senha@123` |
| PARTICIPANTE | `participante3@clinicalstudypb.test` | `Senha@123` |
| PARTICIPANTE | `participante4@clinicalstudypb.test` | `Senha@123` |

As contas de participante entram só no app. Todas estão no **Estudo de Qualidade do Sono em Adultos** (V14):

| Conta | Participante | Situação no estudo |
| --- | --- | --- |
| `participante@` | Paula Participante | Incluída: triagem realizada, seguimento e visita final agendados |
| `participante2@` | Lucas Mendes | Incluído: triagem realizada, ausente no seguimento, visita final agendada |
| `participante3@` | Beatriz Santos | Incluída: triagem realizada, seguimento cancelado e reagendado |
| `participante4@` | Otávio Nunes | Retirado do estudo, com motivo e data |



### Dados de demonstração

A migração V10 cria dados fictícios para explorar o sistema sem cadastro manual: cinco estudos, um em cada estado (com critérios e visitas), e candidatos em todos os status. Por exemplo, o estudo de diabetes tem candidatos em todos os status, e o de asma está com as vagas esgotadas.

A migração V14 completa o acompanhamento da Release 2 no estudo de qualidade do sono: participantes com conta no app, visitas em todos os status (agendada, realizada com resultados, ausente e cancelada com motivo) e um participante retirado. As datas são relativas ao dia em que o banco é criado, então as visitas agendadas ficam sempre no futuro.

Para voltar aos dados iniciais, recrie o banco com `docker compose down -v` e depois `docker compose up -d`.

## Testes e cobertura

Backend: os testes de integração usam o PostgreSQL. Suba só o banco, na raiz do repositório:

```bash
docker compose up -d database
```

O banco do Docker usa a senha `clinical`, diferente do padrão da API fora do Docker. Por isso, defina a senha no mesmo terminal dos testes. No PowerShell:

```powershell
cd backend/clinicalstudypb-api
$env:SPRING_DATASOURCE_PASSWORD="clinical"
.\mvnw.cmd clean verify
```

No macOS ou Linux:

```bash
cd backend/clinicalstudypb-api
SPRING_DATASOURCE_PASSWORD=clinical ./mvnw clean verify
```

O relatório do JaCoCo fica em `backend/clinicalstudypb-api/target/site/jacoco/index.html`. A meta da release é **cobertura de pelo menos 80% das linhas de negócio do backend**: o `verify` falha se algum pacote de negócio ficar abaixo disso. No GitHub Actions, o relatório de cada execução fica no artefato `relatorio-jacoco`. A medição parcial da Release 2 está no [README da Release 2](releases/release2/README.md#4-cobertura-do-backend-parcial-22112026).

Frontend (na pasta `frontend/frontend`):

```bash
npm install              # na primeira vez
npm test                 # roda os testes
npm run test:coverage    # roda os testes e gera a cobertura
```

App mobile (na pasta `mobile`):

```bash
npm install              # na primeira vez
npm run typecheck
npm test
```

E2E (na pasta `e2e`, com o Docker em execução). O comando sobe o ambiente e roda o teste. Detalhes no [README do E2E](e2e/README.md):

```bash
npm install
npm run local
```

### Resultado da Release 1

| Item | Resultado |
| --- | --- |
| Testes automatizados | 531 de 531 passaram (328 no backend e 203 no frontend) |
| Cobertura de linhas do backend | 97,9% (meta de 80%) |
| Cobertura de linhas do frontend | 89,3% |
| E2E do fluxo de recrutamento | Passou |
| Regressão manual (RF01 a RF04) | 34 de 34 OK |
| Bug bash (RF05 a RF11) | 23 de 24 OK, sem bug bloqueante |

Os detalhes estão no [relatório de testes](releases/release1/relatorio-testes.md), e a execução manual, com prints, em [`Docs/ClinicalStudyPB-Docs/Testes`](Docs/ClinicalStudyPB-Docs/Testes).

O GitHub Actions roda o build e os testes do backend, do frontend e do app mobile a cada push e pull request. Pela regra do time, um PR só é mesclado com o CI verde e ao menos uma revisão.

Documentação de regressão e Bug Bash: [Roteiro RF01 a RF18](Docs/ClinicalStudyPB-Docs/Testes/roteiro-regressao-rf01-rf18.md) e [Bug Bash 19/11/2026](Docs/ClinicalStudyPB-Docs/Testes/bug-bash-2026-11-19.md).

## API e documentação interativa

- **Base da API:** `http://localhost:8080/api`
- **Swagger UI:** <http://localhost:8080/api/swagger-ui.html>. Para testar as rotas protegidas, faça login em `POST /api/auth/login`, clique em **Authorize** e informe o token.
- **Contrato OpenAPI:** [`Docs/ClinicalStudyPB-Docs/api/openapi.yaml`](Docs/ClinicalStudyPB-Docs/api/openapi.yaml)
- **Autenticação:** faça login para obter o token e envie-o no cabeçalho `Authorization: Bearer <token>`. As rotas são restritas por perfil.

## Estrutura do repositório

```text
.
├── backend/                 # API Spring Boot (clinicalstudypb-api)
├── frontend/                # aplicação web (código e testes em frontend/frontend)
├── mobile/                  # app do participante (React Native com Expo)
├── e2e/                     # teste E2E com Playwright
├── Docs/ClinicalStudyPB-Docs/
│   ├── Contexto-Geral/      # contexto, requisitos e orientações (tutorial do FigCraft)
│   ├── Diagramas/           # MER/DER e diagrama do fluxo de recrutamento
│   ├── PrototiposTela/      # protótipos de interface (.figcraft e .fig)
│   ├── Testes/              # roteiro de regressão, bug bash e resultado da execução
│   └── api/                 # contrato OpenAPI
├── releases/                # uma pasta por release: README, sprints, relatório de testes e capturas
│   ├── release1/            # Sprints 1 e 2
│   └── release2/            # Sprints 3 em diante
├── .github/                 # workflows de CI
├── docker-compose.yml
├── DOCKER.md
└── .env.example
```

> **Protótipos de Interface:** Os arquivos editáveis de tela ficam em [`Docs/ClinicalStudyPB-Docs/PrototiposTela/`](Docs/ClinicalStudyPB-Docs/PrototiposTela). Para instruções de uso da ferramenta e integração com agentes de IA (MCP), consulte o [Tutorial do FigCraft](Docs/ClinicalStudyPB-Docs/Contexto-Geral/Orientacoes/tutorial-figcraft.md).

## Fluxo de trabalho

- **Branches:** `master` guarda as releases e `develop` integra o trabalho. Cada task usa uma branch própria a partir da `develop`, com prefixo por tipo e o ID do Azure DevOps, por exemplo `feat/3552-backend-visitas-atividades` ou `docs/3581-readme-principal`.
- **Commits:** mensagens no padrão `tipo(escopo): descrição AB#ID`, como `feat(visitas): expõe endpoints REST AB#3552`. O `AB#ID` liga o commit à task no Azure Boards.
- **Pull requests:** sempre para a `develop`, com descrição, passos para testar e checklist do autor e do revisor. Exigem revisão cruzada de ao menos uma pessoa e o CI verde.
- **Release:** a `develop` é mesclada na `master`, recebe a tag da release e um GitHub Release com o resumo e o link para a documentação.

## Equipe e papéis

Os papéis rotacionam a cada sprint.

| Papel | Sprint 1 | Sprint 2 | Sprint 3 |
| --- | --- | --- | --- |
| Líder técnico / Gerente | Nidlan Hendell | Mirelle | Adrielly |
| Backend | Maria Eduarda | Maria Eduarda | Jasmine |
| Web 1 (estudos, protocolos, usuários) | Mirelle | Nidlan Hendell | Arthur |
| Web 2 (recrutamento, visitas, relatórios) | Adrielly | Jasmine | Nidlan Hendell |
| Mobile | Jasmine | Arthur | Maria Eduarda |
| QA / DevOps | Arthur | Adrielly | Mirelle |

A documentação de cada sprint fica na pasta da sua release: [Release 1](releases/release1/sprints) (Sprints 1 e 2) e [Release 2](releases/release2/sprints) (Sprint 3 em diante).