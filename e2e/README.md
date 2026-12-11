# Teste E2E web (tasks 3574 e T-110)

Fluxo completo da Release 1 com Playwright, todo pela tela e com o perfil certo em cada etapa:

1. **Pesquisador:** cadastra o estudo (limite de 1 vaga), cadastra um critério de inclusão e um de exclusão e inicia o recrutamento.
2. **Coordenador:** cadastra dois candidatos, avalia os dois como elegíveis, registra o consentimento e inclui o primeiro.

Casos de erro cobertos: inclusão bloqueada sem consentimento e inclusão bloqueada com as vagas esgotadas (na tela e na API, `409 VAGAS_ESGOTADAS`).

O mesmo cenário acompanha o participante incluído: confere o diálogo de acesso, agenda uma visita para alguns minutos depois, registra a realização e os resultados, valida o histórico e registra a retirada com liberação da vaga.

**Aprovação de solicitação (RF19, T-132):** o participante pede o reagendamento de uma segunda visita e o coordenador aprova na tela de Solicitações; o teste confere que a visita passou para a data pedida. A visita futura e o pedido são criados pela API, porque o pedido é feito pelo aplicativo móvel.

## Como rodar

Com o Docker em execução, na pasta `e2e`:

```bash
npm install
npm run local
```

O comando sobe banco, backend e frontend com o Docker Compose, espera a aplicação responder, instala o Chromium do Playwright e roda o teste. O ambiente continua no ar; para parar, use `docker compose down` na raiz.

Se a porta 5432 já estiver em uso (PostgreSQL instalado na máquina), escolha outra antes:

```powershell
$env:DB_PORT = '55432'
npm run local
```

Com o ambiente já no ar, `npm test` roda só o teste.

**Sem Docker:** com o backend (porta 8080) e o Vite (`npm run dev`) rodando direto na máquina, defina `$env:E2E_BASE_URL = 'http://localhost:5173'` antes do `npm test`. O backend precisa estar em UTC, o mesmo fuso do navegador do teste: antes de subi-lo, defina `$env:JAVA_TOOL_OPTIONS = '-Duser.timezone=UTC'`.

Para ver o navegador durante o teste, use `npm run test:headed`.

## Evidências

- **Prints de cada etapa:** pasta [`evidencias/`](evidencias/), sobrescritos a cada execução.
- **Relatório HTML, com os prints e o vídeo:** fica em `e2e/playwright-report`. Para abrir, rode `npm run relatorio`.
- **Evidências do acompanhamento:** capturas em `releases/release2/img/e2e-acompanhamento-*.png`; o CI também publica o relatório e os resultados do Playwright como artefato.

| Print | Etapa |
| --- | --- |
| `01-cadastro-estudo` | Formulário do estudo preenchido |
| `02-estudo-na-lista` | Estudo em Planejamento na lista |
| `03-criterios` | Critérios de inclusão e exclusão cadastrados |
| `04-recrutamento-iniciado` | Estado alterado para Recrutamento |
| `05-candidatos-cadastrados` | Dois candidatos com status Cadastrado |
| `06-avaliacao-elegivel` | Avaliação registrada como Elegível |
| `07-erro-inclusao-sem-consentimento` | Inclusão bloqueada sem consentimento |
| `08-consentimento-registrado` | Consentimento registrado |
| `09-candidato-incluido` | Candidato incluído, vaga ocupada (1 de 1) |
| `10-erro-vagas-esgotadas` | Segunda candidata bloqueada por vagas esgotadas |

## Variáveis

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `E2E_BASE_URL` | `http://localhost:3000` | Endereço do frontend. Com o Vite (`npm run dev`), use `http://localhost:5173`. |

Cada execução cria um estudo novo com título único (`Estudo E2E <número>`), então o teste pode rodar várias vezes no mesmo banco.
