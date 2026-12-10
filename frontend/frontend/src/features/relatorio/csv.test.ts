import { afterEach, describe, expect, it, vi } from 'vitest'
import { baixarCsv, formatarPercentual, gerarCsvRelatorio, neutralizarFormula, nomeArquivoCsv } from './csv'
import type { RelatorioEstudo } from './tipos'

const RELATORIO: RelatorioEstudo = {
  estudo: { id: 1, titulo: 'Estudo da vacina A', estado: 'EXECUCAO', limiteParticipantes: 30 },
  geradoEm: '2026-12-07T10:30:00',
  recrutamento: { cadastrados: 12, elegiveis: 3, inelegiveis: 2, incluidos: 5, retirados: 2 },
  visitas: { agendadas: 4, realizadas: 6, ausentes: 2, canceladas: 1 },
  taxaComparecimento: 0.75,
  retiradas: [
    { candidatoId: 10, nome: 'Maria Souza', registradaEm: '2026-11-30T14:00:00', motivo: 'Mudou de cidade' },
    { candidatoId: 11, nome: 'João Lima', registradaEm: '2026-11-28T09:15:00', motivo: 'Disse "não volto"; sem retorno' },
  ],
}

describe('formatarPercentual', () => {
  it('formata com uma casa decimal e vírgula', () => {
    expect(formatarPercentual(0.75)).toBe('75,0%')
    expect(formatarPercentual(1 / 3)).toBe('33,3%')
    expect(formatarPercentual(1)).toBe('100,0%')
  })

  it('mostra travessão quando não há taxa', () => {
    expect(formatarPercentual(null)).toBe('—')
  })
})

describe('gerarCsvRelatorio', () => {
  it('monta as seções de cabeçalho, recrutamento, visitas e retiradas', () => {
    const linhas = gerarCsvRelatorio(RELATORIO).split('\r\n')

    expect(linhas).toEqual([
      'Relatório do estudo;Estudo da vacina A',
      'Estado;Em execução',
      'Limite de participantes;30',
      'Gerado em;07/12/2026 10:30',
      '',
      'Recrutamento;Quantidade',
      'Cadastrados;12',
      'Elegíveis;3',
      'Inelegíveis;2',
      'Incluídos;5',
      'Retirados;2',
      '',
      'Visitas;Quantidade',
      'Agendadas;4',
      'Realizadas;6',
      'Ausentes;2',
      'Canceladas;1',
      'Taxa de comparecimento;75,0%',
      '',
      'Retiradas;Data;Motivo',
      'Maria Souza;30/11/2026 14:00;Mudou de cidade',
      'João Lima;28/11/2026 09:15;"Disse ""não volto""; sem retorno"',
    ])
  })

  it('termina na linha de título das retiradas quando não há retiradas', () => {
    const linhas = gerarCsvRelatorio({ ...RELATORIO, retiradas: [], taxaComparecimento: null }).split('\r\n')

    expect(linhas).toContain('Taxa de comparecimento;—')
    expect(linhas.at(-1)).toBe('Retiradas;Data;Motivo')
  })
})

// Injeção de fórmulas: texto que começa com =, +, - ou @ seria executado pelo Excel ou pelo LibreOffice
describe('neutralizarFormula', () => {
  it.each(['=SOMA(1;2)', '+5511999999999', '-2+3', '@SUM(A1)', '\tTAB', '\rCR'])(
    'põe um apóstrofo antes de "%s"',
    (texto) => {
      expect(neutralizarFormula(texto)).toBe(`'${texto}`)
    },
  )

  it.each(['Maria Souza', 'Mudou de cidade', '75,0%', '—', '', 'a=b', 'e-mail'])(
    'não altera o texto comum "%s"',
    (texto) => {
      expect(neutralizarFormula(texto)).toBe(texto)
    },
  )
})

describe('gerarCsvRelatorio com fórmulas no texto', () => {
  it('neutraliza nome e motivo da retirada que começam com =, +, - ou @', () => {
    const linhas = gerarCsvRelatorio({
      ...RELATORIO,
      retiradas: [
        { candidatoId: 20, nome: '=HYPERLINK("http://exemplo.test")', registradaEm: '2026-11-30T14:00:00', motivo: '+motivo' },
        { candidatoId: 21, nome: '@Ana', registradaEm: '2026-11-29T08:00:00', motivo: '-cmd|calc' },
      ],
    }).split('\r\n')

    expect(linhas).toContain(`"'=HYPERLINK(""http://exemplo.test"")";30/11/2026 14:00;'+motivo`)
    expect(linhas).toContain("'@Ana;29/11/2026 08:00;'-cmd|calc")
  })

  it('neutraliza o título do estudo e mantém as contagens como números', () => {
    const linhas = gerarCsvRelatorio({
      ...RELATORIO,
      estudo: { ...RELATORIO.estudo, titulo: '=1+1' },
    }).split('\r\n')

    expect(linhas[0]).toBe("Relatório do estudo;'=1+1")
    expect(linhas).toContain('Cadastrados;12')
  })
})

describe('nomeArquivoCsv', () => {
  it('usa o id do estudo e a data do dia com zeros à esquerda', () => {
    expect(nomeArquivoCsv(3, new Date(2026, 11, 7))).toBe('relatorio-estudo-3-2026-12-07.csv')
    expect(nomeArquivoCsv(12, new Date(2027, 0, 5))).toBe('relatorio-estudo-12-2027-01-05.csv')
  })
})

describe('baixarCsv', () => {
  const criarUrlOriginal = URL.createObjectURL
  const revogarUrlOriginal = URL.revokeObjectURL

  afterEach(() => {
    URL.createObjectURL = criarUrlOriginal
    URL.revokeObjectURL = revogarUrlOriginal
    vi.restoreAllMocks()
  })

  it('cria um link de download com o nome do arquivo e libera a URL depois', () => {
    // O jsdom não implementa as URLs de Blob
    URL.createObjectURL = vi.fn(() => 'blob:relatorio')
    URL.revokeObjectURL = vi.fn()
    const clique = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    baixarCsv('a;b', 'relatorio-estudo-1-2026-12-07.csv')

    expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(clique).toHaveBeenCalledTimes(1)
    const link = clique.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toBe('relatorio-estudo-1-2026-12-07.csv')
    expect(link.href).toBe('blob:relatorio')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:relatorio')
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
