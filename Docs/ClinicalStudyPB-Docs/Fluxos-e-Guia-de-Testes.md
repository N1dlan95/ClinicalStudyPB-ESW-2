---
tags:
  - clinicalstudypb
  - eng-sw-2
  - fluxos
  - guia-de-testes
  - onboarding
  - sprint-4
atualizado: 2026-12-11
sprint_atual: 4
---

# Guia de Fluxos e Como Testar o Sistema (ClinicalStudyPB)

> [!NOTE] Objetivo deste guia
> Este documento foi preparado para **qualquer novo integrante ou equipe receptora** conseguir subir o ambiente, entender como **Web, Mobile, Backend e Banco** se comunicam e testar **todos os fluxos ponta a ponta** do sistema no estado atual (Sprint 4).
>
> Para ver o placar de quais requisitos foram cumpridos até agora, consulte [[Estado-Atual-e-Requisitos]].

---

## 1. Arquitetura e Comunicação Entre Camadas

```mermaid
flowchart TB
    W["🖥️ Painel Web (React + Vite)<br/>Admin · Pesquisador · Coordenador<br/>http://localhost:3000"]
    M["📱 App Mobile (React Native + Expo)<br/>Participante<br/>Web: http://localhost:8081 · Expo Go · Emulador"]
    B["⚙️ Backend Spring Boot (Java 21)<br/>API REST + JWT + Flyway (V1–V16)<br/>http://localhost:8080/api"]
    D[("🗄️ PostgreSQL 17<br/>localhost:5432 (ou DB_PORT)")]

    W -- "HTTP REST + Bearer JWT" --> B
    M -- "HTTP REST + Bearer JWT" --> B
    B -- "JPA / Hibernate + Flyway" --> D
```

> [!IMPORTANT] Regra de ouro da arquitetura
> O **Painel Web** e o **App Mobile** nunca conversam diretamente entre si. Toda ação (incluir candidato, agendar visita, confirmar presença, pedir reagendamento ou retirada) é gravada no **PostgreSQL** via **API REST (`/api/...`)** e refletida automaticamente na outra interface ao recarregar.

---

## 2. Passo 0 — Subir o Ambiente para Testes

### 2.1 Banco + Backend + Painel Web (Docker)
Na raiz do repositório:
```powershell
docker compose down -v
docker compose up -d --build
```
Aguarde ~15 segundos e confirme que os 3 containers estão no ar:
```powershell
docker compose ps
```
* **Painel Web:** `http://localhost:3000`
* **API REST:** `http://localhost:8080/api`
* **Swagger UI (testar endpoints direto):** `http://localhost:8080/api/swagger-ui.html`

### 2.2 Aplicativo Mobile (Expo)
Na pasta `mobile/`:
```powershell
cd mobile
npm install
```
Escolha como deseja abrir o app:

* **No navegador (mais rápido para testar):**
  ```powershell
  $env:EXPO_PUBLIC_API_URL="http://localhost:8080"; npx expo start --web
  ```
* **No celular físico (app Expo Go, mesma rede Wi-Fi):**
  *(Substitua pelo IPv4 do seu PC obtido com `ipconfig`)*
  ```powershell
  $env:EXPO_PUBLIC_API_URL="http://192.168.0.10:8080"; npx expo start
  ```
* **No Emulador Android:**
  ```powershell
  npx expo start
  ```
  *(O padrão em `mobile/src/config/env.ts` já é `http://10.0.2.2:8080`).*
* **Modo simulado (sem backend):**
  ```powershell
  $env:EXPO_PUBLIC_USE_MOCK="true"; npx expo start --web
  ```

### 2.3 Contas Fictícias Prontas (Seed `V2` + `V14` + `V16`)
Senha de **todas** as contas no backend real: **`Senha@123`**

| Perfil | E-mail | Onde entra | Cenário pronto no banco |
| --- | --- | --- | --- |
| **Administrador** | `admin@clinicalstudypb.test` | Painel Web | Gerencia usuários e consulta estudos/painel |
| **Pesquisador** | `pesquisador@clinicalstudypb.test` | Painel Web | Cria/edita estudos, critérios, visitas previstas, estados e relatórios |
| **Coordenador** | `coordenador@clinicalstudypb.test` | Painel Web | Gerencia candidatos, agenda, visitas, resultados, solicitações e relatórios |
| **Participante 1** | `participante@clinicalstudypb.test` | App Mobile | Paula — incluída no *Estudo de Qualidade do Sono* com triagem realizada e visitas futuras |
| **Participante 2** | `participante2@clinicalstudypb.test` | App Mobile | Lucas — triagem realizada, ausente no seguimento, visita final agendada |
| **Participante 3** | `participante3@clinicalstudypb.test` | App Mobile | Beatriz — triagem realizada, seguimento cancelado e reagendado |
| **Participante 4** | `participante4@clinicalstudypb.test` | App Mobile | Otávio — já retirado do estudo (testa histórico pós-retirada) |

> [!TIP] Modo simulado do Mobile (`EXPO_PUBLIC_USE_MOCK=true`)
> Sem backend, use `participante@clinicalstudy.pb` / `senha123` (ou `pesquisador@clinicalstudy.pb` / `senha123` para testar o bloqueio do RF03).

---

## 3. Fluxos Ponta a Ponta — Como Testar Cada Parte do Sistema

### Fluxo 1 — Administração e Controle de Acesso (RF01–RF03)
1. **Login Web (`admin@clinicalstudypb.test`):** acesse `Usuários` → crie um novo usuário → tente cadastrar o mesmo e-mail novamente (deve bloquear com aviso de e-mail duplicado) → desative o usuário criado → tente desativar o próprio administrador (deve bloquear).
2. **Bloqueio de perfil (RF03):**
   - Tente entrar no **Painel Web** com `participante@clinicalstudypb.test` → deve bloquear.
   - Tente entrar no **App Mobile** com `pesquisador@clinicalstudypb.test` → deve bloquear (*"Este aplicativo é exclusivo para participantes"*).
   - Logado como **Pesquisador**, digite `/usuarios` na URL → deve exibir **Acesso negado**.

---

### Fluxo 2 — Protocolo e Ciclo de Vida do Estudo (RF04–RF07)

```mermaid
stateDiagram-v2
    [*] --> PLANEJAMENTO : RF04 Cadastro do estudo
    PLANEJAMENTO --> RECRUTAMENTO : RF07 Iniciar recrutamento
    RECRUTAMENTO --> PLANEJAMENTO : RF07 Retornar ao planejamento
    RECRUTAMENTO --> EXECUCAO : RF07 Iniciar execução
    EXECUCAO --> ENCERRADO : RF07 Encerrar estudo
    ENCERRADO --> [*]
```

1. Entre na Web como **Pesquisador** (`pesquisador@clinicalstudypb.test`).
2. Clique em **`+ Novo estudo`** (RF04) e preencha título, objetivo, datas e limite de participantes (teste enviar vazio e com data fim anterior ao início para validar os erros).
3. Abra o estudo criado e navegue pelas abas:
   - **Critérios de elegibilidade (RF05):** cadastre ao menos 1 critério de *Inclusão* e 1 de *Exclusão*.
   - **Visitas previstas (RF06):** cadastre visitas com `diaPrevisto` (ex.: `D0`, `D15`), janela de tolerância e atividades previstas.
   - **Estado do estudo (RF07):** mude o estudo de `Planejamento` → `Recrutamento` (confirme no diálogo).

---

### Fluxo 3 — Recrutamento, Inclusão e Conta Automática do Participante (RF08–RF11)

> [!TIP] Veja também o diagrama detalhado em [[fluxo-recrutamento]]

1. Entre na Web como **Coordenador** (`coordenador@clinicalstudypb.test`).
2. No estudo em `Recrutamento`, clique em **Candidatos** → **`+ Novo candidato`** (RF08) usando um e-mail novo (ex.: `novo.participante@teste.com`).
3. Clique em **Avaliar** (RF09): responda todos os critérios (atendendo todos de inclusão e nenhum de exclusão) → o status muda para **`Elegível`**.
4. Abra **Ver detalhes** do candidato → clique em **Registrar consentimento** (RF10) e confirme.
5. Clique em **Incluir no estudo** (RF11) e confirme:
   - O sistema cria automaticamente a conta `PARTICIPANTE` no banco;
   - Abre o diálogo **Acesso do participante criado** com **e-mail**, **senha inicial** (exibida uma única vez) e botão **Copiar**;
   - O selo **`Conta de acesso vinculada`** aparece no card de inclusão.
6. **Teste a ponte Web → Mobile:** use esse e-mail e a senha inicial copiada para fazer login no **App Mobile**!

---

### Fluxo 4 — Acompanhamento Clínico pelo Coordenador (RF12–RF16)
1. Ainda como **Coordenador**, abra a **Agenda / Visitas** do estudo (ou use o *Estudo de Qualidade do Sono* do seed):
   - **Agendar visita (RF12):** escolha um participante incluído e uma visita prevista → verifique o cálculo da janela do protocolo e tente agendar fora da janela ou no passado para ver as validações.
   - **Registrar execução (RF13):** marque uma visita como `Realizada`, `Ausente` ou `Cancelada` (teste cancelar sem motivo para validar o bloqueio).
   - **Resultados fictícios (RF14):** em uma visita `Realizada`, registre os resultados das atividades previstas.
   - **Histórico (RF15):** abra o histórico do participante e confirme a linha do tempo com visitas e resultados.
   - **Retirada direta (RF16):** retire um participante com motivo obrigatório → verifique que as visitas futuras são canceladas e a vaga é liberada no contador.

---

### Fluxo 5 — Ciclo Integrado Mobile ↔ Web (RF17–RF20)

```mermaid
sequenceDiagram
    actor P as Participante (Mobile)
    participant API as Backend (/api)
    actor C as Coordenador (Web)

    P->>API: GET /participantes/me/estudos (RF17)
    P->>API: GET /participantes/me/visitas (RF18)
    P->>API: POST /participantes/me/visitas/{id}/confirmacao (RF19)
    Note over P: Se tentar reagendar após confirmar,<br/>app exibe pop-up de confirmação
    P->>API: POST /participantes/me/visitas/{id}/reagendamento (RF19)
    C->>API: GET /estudos/{id}/solicitacoes
    C->>API: POST /solicitacoes/{id}/aprovacao ou /recusa
    P->>API: GET /participantes/me/solicitacoes
    Note over P: Seção "Solicitações de reagendamento"<br/>mostra Em análise / Aprovada / Recusada
    P->>API: POST /participantes/me/estudos/{id}/retirada (RF20)
    C->>API: POST /solicitacoes/{id}/aprovacao (aplica retirada RF16)
```

1. **No App Mobile** (login `participante@clinicalstudypb.test` / `Senha@123`):
   - **Aba Estudos (RF17):** confira o estudo, status `Participando` e próxima visita.
   - **Aba Visitas (RF18–RF19):**
     1. Clique em **Confirmar presença** em uma visita agendada → deve exibir **`Presença confirmada`**.
     2. Clique em **Solicitar reagendamento** nessa mesma visita → deve abrir o **pop-up de confirmação** (*"Você já confirmou presença nesta visita, tem certeza que deseja solicitar reagendamento?"*).
     3. Clique em **Sim, continuar**, informe uma **Nova data** válida e o **Motivo do pedido**, e clique em **Enviar pedido**.
     4. Confira a seção **Solicitações de reagendamento** na própria tela de Visitas → o pedido aparece com o selo **`Em análise`**.
   - **Solicitar retirada (RF20):**
     1. Na aba **Estudos** (ou **Perfil**), clique em **Solicitar retirada**.
     2. Leia o aviso de consequências, tente avançar sem motivo (deve bloquear), preencha o motivo e confirme no diálogo.
     3. O card passa a exibir **`Solicitação de retirada enviada à coordenação.`**.
2. **No Painel Web (Coordenador):**
   - Abra a aba **Solicitações** do estudo → aprove ou recuse o reagendamento / retirada.
3. **De volta ao App Mobile:**
   - Puxe para atualizar (ou recarregue) → o status da solicitação muda para **`Aprovada`** ou **`Recusada`** (com a resposta da coordenação) e, no caso de retirada aprovada, o estudo passa para **`Retirado`**.

---

### Fluxo 6 — Monitoramento e Relatórios (RF21–RF22)
1. Como **Coordenador** ou **Pesquisador**, abra um estudo e acesse:
   - **Painel (RF21):** confira se os totais de candidatos por status, vagas ocupadas, visitas e solicitações pendentes batem com as telas individuais.
   - **Relatório (RF22):** visualize o relatório consolidado, teste a exportação **CSV** e a visualização de impressão.

---

## 4. Fluxo de Testes Automatizados (CI / Local)

Para validar rapidamente se uma alteração não quebrou nada antes de abrir PR:

| Camada | Comando | O que valida |
| --- | --- | --- |
| **Backend** | `cd backend/clinicalstudypb-api; ./mvnw clean verify` | Testes unitários + integração + cobertura JaCoCo ≥ 80% por pacote |
| **Frontend Web** | `cd frontend/frontend; npm test -- --run; npm run build` | Testes de componentes/serviços (Vitest) + checagem TypeScript e bundle Vite |
| **App Mobile** | `cd mobile; npm test -- --watchAll=false --maxWorkers=2; npm run typecheck` | Testes Jest + React Native Testing Library (15 suítes, 89 testes) + TypeScript |

---

## Documentos Relacionados no Vault
- [[Estado-Atual-e-Requisitos]] — matriz completa RF01–RF22 até a Sprint 4
- [[checklist-regressao-rf01-rf22]] — planilha de casos de regressão para execução formal
- [[sequenciasrelease2]] — diagramas de sequência detalhados da Release 2
- [[MER-v3]] — dicionário de dados e regras de negócio do banco
