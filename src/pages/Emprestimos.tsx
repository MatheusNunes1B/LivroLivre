import { useEffect, useState } from 'react'
import { BookOpen, CalendarDays, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { dataLocal, exibirData, situacao } from '../services/datas'
import type { Emprestimo } from '../services/emprestimos'

type Props = {
  emprestimos: Emprestimo[]
  capas: Record<string, string>
  ocupado: boolean
  erro: string
  aoRecarregar: () => void
  aoExcluir: (emprestimo: Emprestimo) => Promise<boolean>
}

export function Emprestimos({ emprestimos, capas, ocupado, erro, aoRecarregar, aoExcluir }: Props) {
  const [hoje, setHoje] = useState(() => dataLocal())
  const [selecionado, setSelecionado] = useState<Emprestimo>()
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    const atualizar = () => setHoje(dataLocal())
    const timer = window.setInterval(atualizar, 30000)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', atualizar)
    }
  }, [])

  async function confirmarExclusao() {
    if (!selecionado || excluindo) return
    setExcluindo(true)
    if (await aoExcluir(selecionado)) setSelecionado(undefined)
    setExcluindo(false)
  }

  return (
    <>
      <div className="titulo-pagina">
        <div>
          <h1>Livros emprestados</h1>
          <p className="secundario">Acompanhe os livros que estão com seus leitores.</p>
        </div>
        <a className="botao principal" href="#novo"><Plus size={19} aria-hidden="true" /> Registrar empréstimo</a>
      </div>
      {erro && <p className="erro" role="alert">
        {erro}{' '}<button className="link" onClick={aoRecarregar}>Tentar novamente</button>
      </p>}
      {ocupado && <p className="estado" role="status">Carregando empréstimos…</p>}
      {!ocupado && !erro && emprestimos.length === 0 && (
        <div className="vazio">
          <span className="vazio-icone"><BookOpen size={25} aria-hidden="true" /></span>
          <h2>Nenhum livro registrado</h2>
          <p className="secundario">Use o botão acima para registrar o primeiro empréstimo.</p>
        </div>
      )}
      <ul className="lista">
        {emprestimos.map((item) => {
          const status = situacao(item.data_devolucao, hoje)
          const capa = item.foto_capa ? capas[item.foto_capa] : undefined
          return (
            <li className="emprestimo" key={item.id}>
              <div className="capa">
                <BookOpen size={21} aria-hidden="true" />
                {capa && <img src={capa} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true }}
                  onLoad={(event) => { event.currentTarget.hidden = false }} />}
              </div>
              <div className="resumo">
                <h2>{item.titulo_livro}</h2>
                <p><UserRound size={15} aria-hidden="true" /> {item.leitor_nome}</p>
                <p><CalendarDays size={15} aria-hidden="true" /> {exibirData(item.data_devolucao)}</p>
              </div>
              <span className={`situacao ${status.classe}`}>{status.texto}</span>
              <div className="acoes">
                <a className="botao-icone" href={`#editar/${item.id}`} aria-label={`Editar ${item.titulo_livro}`} title="Editar">
                  <Pencil size={17} aria-hidden="true" />
                </a>
                <button className="botao-icone perigo" type="button" onClick={() => setSelecionado(item)}
                  aria-label={`Excluir ${item.titulo_livro}`} title="Excluir">
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
              {selecionado?.id === item.id && (
                <div className="confirmacao">
                  <p>Excluir este empréstimo?</p>
                  <div className="flex flex-wrap gap-2">
                    <button className="botao discreto" type="button" disabled={excluindo} onClick={() => setSelecionado(undefined)}>Cancelar</button>
                    <button className="botao destrutivo" type="button" disabled={excluindo} onClick={confirmarExclusao}>
                      {excluindo ? 'Excluindo…' : 'Excluir'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
