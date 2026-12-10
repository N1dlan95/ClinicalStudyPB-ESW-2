import { dataHoraBR } from '../visitas/datas'
import { ROTULO_ESTADO } from '../estudos/tipos'
import {
  ROTULO_FUNIL,
  ROTULO_VISITAS,
  type FunilRecrutamento,
  type RelatorioEstudo,
  type VisitasPorStatus,
} from './tipos'

// Exportação do relatório (RF22) em CSV. Usa ";" como separador para abrir direto no Excel em português.
const SEPARADOR = ';'

// Texto que começa com =, +, - ou @ (ou tab e retorno de carro) vira fórmula no Excel e no LibreOffice.
// Nome e motivo da retirada vêm de quem usa o sistema, então o texto ganha um ' na frente e aparece como texto.
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/

export function neutralizarFormula(texto: string): string {
  return INICIO_DE_FORMULA.test(texto) ? `'${texto}` : texto
}

// Põe aspas no valor quando ele tem separador, aspas ou quebra de linha (padrão do CSV).
// Números (as contagens) saem como estão; só o texto passa pela neutralização de fórmulas.
function celula(valor: string | number): string {
  const texto = typeof valor === 'number' ? String(valor) : neutralizarFormula(valor)
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

function linha(...valores: (string | number)[]): string {
  return valores.map(celula).join(SEPARADOR)
}

export function formatarPercentual(taxa: number | null): string {
  if (taxa === null) return '—'
  return `${(taxa * 100).toFixed(1).replace('.', ',')}%`
}

export function gerarCsvRelatorio(relatorio: RelatorioEstudo): string {
  const { estudo, recrutamento, visitas, retiradas } = relatorio
  const linhas: string[] = [
    linha('Relatório do estudo', estudo.titulo),
    linha('Estado', ROTULO_ESTADO[estudo.estado]),
    linha('Limite de participantes', estudo.limiteParticipantes),
    linha('Gerado em', dataHoraBR(relatorio.geradoEm)),
    '',
    linha('Recrutamento', 'Quantidade'),
    ...(Object.keys(ROTULO_FUNIL) as (keyof FunilRecrutamento)[]).map((chave) =>
      linha(ROTULO_FUNIL[chave], recrutamento[chave]),
    ),
    '',
    linha('Visitas', 'Quantidade'),
    ...(Object.keys(ROTULO_VISITAS) as (keyof VisitasPorStatus)[]).map((chave) =>
      linha(ROTULO_VISITAS[chave], visitas[chave]),
    ),
    linha('Taxa de comparecimento', formatarPercentual(relatorio.taxaComparecimento)),
    '',
    linha('Retiradas', 'Data', 'Motivo'),
    ...retiradas.map((r) => linha(r.nome, dataHoraBR(r.registradaEm), r.motivo)),
  ]
  return linhas.join('\r\n')
}

// "relatorio-estudo-3-2026-12-07.csv"
export function nomeArquivoCsv(estudoId: number, hoje: Date = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, '0')
  const data = `${hoje.getFullYear()}-${dois(hoje.getMonth() + 1)}-${dois(hoje.getDate())}`
  return `relatorio-estudo-${estudoId}-${data}.csv`
}

// Baixa o CSV pelo navegador. O BOM no início faz o Excel reconhecer os acentos (UTF-8).
export function baixarCsv(conteudo: string, nomeArquivo: string): void {
  const blob = new Blob(['﻿', conteudo], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
