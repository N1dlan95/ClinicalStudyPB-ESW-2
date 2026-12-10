// Sobe o ambiente com o Docker Compose, espera a aplicação responder e roda o E2E web (T-132).
// Uso, dentro da pasta e2e: npm run local
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const pasta = dirname(fileURLToPath(import.meta.url))
const URL_WEB = 'http://localhost:3000'

function rodar(comando) {
  console.log(`\n> ${comando}`)
  const { status } = spawnSync(comando, { cwd: pasta, stdio: 'inherit', shell: true })
  if (status !== 0) process.exit(status ?? 1)
}

async function responde(caminho, esperado) {
  try {
    return (await fetch(`${URL_WEB}${caminho}`)).status === esperado
  } catch {
    return false
  }
}

// A tela de login precisa abrir e a API precisa responder 401 sem token
async function aguardarAplicacao() {
  console.log(`\nAguardando a aplicação em ${URL_WEB}...`)
  for (let tentativa = 0; tentativa < 60; tentativa++) {
    if ((await responde('/login', 200)) && (await responde('/api/estudos', 401))) return
    await new Promise((resolver) => setTimeout(resolver, 5000))
  }
  console.error('A aplicação não respondeu em 5 minutos. Veja os logs com: docker compose logs')
  process.exit(1)
}

rodar('docker compose -f ../docker-compose.yml up -d --build')
await aguardarAplicacao()
if (!existsSync(join(pasta, 'node_modules'))) rodar('npm ci')
rodar('npx playwright install chromium')
rodar('npm test')
