# ClinicalStudyPB: web

Painel da equipe do estudo (administrador, pesquisador e coordenador), em React 19 + TypeScript com Vite. O participante usa só o aplicativo em `mobile/`.

As funcionalidades da web, requisito por requisito (RF01 a RF16, RF21 e RF22), com capturas de sucesso e de erro por perfil, estão na seção [Funcionalidades desenvolvidas](../../README.md#funcionalidades-desenvolvidas) do README principal.

## Executar

Pelo Docker Compose, na raiz do repositório (`docker compose up --build`), a web fica em <http://localhost:3000>. Ver [Como executar](../../README.md#como-executar).

Para desenvolver só a web, com a API rodando em `http://localhost:8080`:

```bash
cd frontend/frontend
npm ci
npm run dev        # http://localhost:5173; o Vite repassa /api para a porta 8080
```

As contas de demonstração estão em [Credenciais fictícias](../../README.md#credenciais-fictícias).

## Testes e verificação

```bash
npm test           # Vitest + Testing Library (jsdom), equivalente a npx vitest run
npm run test:coverage
npm run lint       # oxlint
npm run build      # checagem de tipos (tsc -b) e build de produção
```

Os testes de componente simulam a API com `vi.mock` no serviço de cada tela. O fluxo completo com navegador real fica no E2E com Playwright, em `e2e/`.

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/features/<funcionalidade>/` | Telas, serviço da API (`*Service.ts`), tipos do contrato e testes de cada funcionalidade: `auth`, `usuarios`, `estudos`, `candidatos`, `agenda`, `visitas`, `historico`, `solicitacoes` e `painel` |
| `src/features/auth/permissoes.ts` | O que cada perfil pode fazer na web, igual às regras do backend |
| `src/routes/AppRoutes.tsx` | Rotas, cada uma protegida pela permissão do perfil |
| `src/services/api.ts` | Cliente HTTP (axios) com o token da sessão e a volta ao login quando o token expira |
| `src/estilos/` | CSS por área, com as cores do protótipo no Figma |
