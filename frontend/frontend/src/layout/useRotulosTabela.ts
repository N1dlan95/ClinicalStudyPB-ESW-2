import { useEffect, type RefObject } from 'react'

// No celular cada linha de tabela vira uma ficha (estilos/tema.css). Aqui cada célula recebe o título da
// sua coluna em data-label, para a ficha continuar legível sem o cabeçalho.
export function useRotulosTabela(area: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const raiz = area.current
    if (!raiz) return

    function rotular() {
      raiz!.querySelectorAll('table').forEach((tabela) => {
        const titulos = [...tabela.querySelectorAll('tr:first-child th')].map((th) => th.textContent?.trim() ?? '')
        tabela.querySelector('tr:first-child th')?.parentElement?.classList.add('tabela__cabecalho')
        tabela.querySelectorAll('tbody tr').forEach((linha) => {
          ;[...linha.children].forEach((celula, i) => {
            if (celula.tagName === 'TD' && titulos[i]) celula.setAttribute('data-label', titulos[i])
          })
        })
      })
    }

    rotular()
    // Os dados chegam depois da tela montar, então as linhas novas também são rotuladas
    const observador = new MutationObserver(rotular)
    observador.observe(raiz, { childList: true, subtree: true })
    return () => observador.disconnect()
  }, [area])
}
