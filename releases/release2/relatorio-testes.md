# Release 2: relatório de testes e cobertura

Medição de 10/12/2026 sobre a `develop` (commit `8f5191b`) mais os testes da task T-135 (AB#4360). A meta é de 80% de linhas no código de negócio.

## Resultado

| Parte | Testes | Linhas cobertas | Antes da T-135 | Meta de 80% |
| --- | --- | --- | --- | --- |
| Backend (JUnit e JaCoCo) | 675 | 99,1% (1524 de 1538) | 98,7% | Atingida |
| Web (Vitest) | 404 | 93,2% (1899 de 2037) | 91,1% | Atingida |
| Mobile (Jest) | 78 | 97,4% (298 de 306) | 68,7% | Atingida |

Todos os testes passaram. Evidências em [`evidencias/cobertura/`](evidencias/cobertura/): `jacoco-backend.csv`, `vitest-web.json` e `jest-mobile.json`.

## O que estava abaixo de 80%

| Onde | Antes | Como foi fechado |
| --- | --- | --- |
| Backend: `UsuarioFiltros` | 4 de 10 linhas | Teste de integração dos filtros de usuários |
| Web: `api.ts`, `AuthProvider`, `historicoService`, `candidatosService`, `estudosService` | 11% a 67% | Testes de unidade |
| Mobile: telas das rotas, `sessionStorage`, `participanteService`, ações do RF19 e RF20 | app inteiro em 68,7% | Testes de unidade e de componente |

## O que continua abaixo de 80%

O total de cada parte atinge a meta; estes arquivos ficam abaixo individualmente:

| Arquivo | Linhas | Observação |
| --- | --- | --- |
| `ClinicalstudypbApiApplication` (backend) | 1 de 3 | Classe de inicialização, sem regra de negócio |
| `AcoesVisitaPage.tsx` (web) | 77,2% | Tela |
| `VisitasPrevistasPage.tsx` (web) | 78,1% | Tela |
| `AcessoNegadoPage.tsx` (web) | 50% | Tela |
| `LayoutPrincipal.tsx` (web) | 8,3% | Menu e moldura das telas |

## Como a meta é conferida

| Parte | Comando | Quando falha |
| --- | --- | --- |
| Backend | `./mvnw verify` | Algum pacote de negócio abaixo de 80% (sem `config` e DTOs) |
| Web | `npm run test:coverage` | Total abaixo de 80% |
| Mobile | `npm run test:coverage` | Total abaixo de 80% |

O CI roda os três em todo pull request.

## Limites desta medição

- Foi feita antes do PR #89 (endpoint do painel) entrar na `develop`. Repetir no fechamento da release.
- As ações do RF19 e do RF20 no app são testadas com as chaves ligadas no teste; no app elas continuam desligadas.
- O backend rodou com um PostgreSQL 19 local; o CI usa o PostgreSQL 17.
