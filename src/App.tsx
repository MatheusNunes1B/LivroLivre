import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { LogOut, X } from 'lucide-react'
import { supabase } from './services/supabase'
import { excluir, listar, salvar, urlsCapas, URL_VALIDITY, type Emprestimo, type CamposEmprestimo } from './services/emprestimos'
import { ajustarLembrete, cancelarLembrete } from './services/notifications'
import { Marca } from './components/Marca'
import { Login } from './pages/Login'
import { Emprestimos } from './pages/Emprestimos'
import { RegistrarEmprestimo } from './pages/RegistrarEmprestimo'

function AreaInterna({ userId }: { userId: string }) {
  const [rota, setRota] = useState(() => window.location.hash)
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([])
  const [capas, setCapas] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState(true)
  const [saindo, setSaindo] = useState(false)
  const [versao, setVersao] = useState(0)
  const [erroLista, setErroLista] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)
  const edicao = rota.startsWith('#editar/')
  const formulario = rota === '#novo' || edicao
  const atual = edicao ? emprestimos.find(({ id }) => id === rota.slice(8)) : undefined

  useEffect(() => {
    const navegar = () => {
      setRota(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navegar)
    return () => window.removeEventListener('hashchange', navegar)
  }, [])

  useEffect(() => {
    let ativo = true
    setOcupado(true)
    setErroLista('')
    listar(userId).then(
      (lista) => { if (ativo) setEmprestimos(lista) },
      () => { if (ativo) setErroLista('Não foi possível carregar os empréstimos.') },
    ).finally(() => { if (ativo) setOcupado(false) })
    return () => { ativo = false }
  }, [userId, versao])

  useEffect(() => {
    let ativo = true
    let atualizadoEm = 0

    function renovar() {
      if (Date.now() - atualizadoEm < (URL_VALIDITY - 300) * 1000) return
      atualizadoEm = Date.now()
      urlsCapas(emprestimos).then(
        (urls) => { if (ativo) setCapas(urls) },
        () => { atualizadoEm = 0 },
      )
    }

    renovar()
    const timer = window.setInterval(renovar, 60000)
    document.addEventListener('visibilitychange', renovar)
    return () => {
      ativo = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', renovar)
    }
  }, [emprestimos])

  function voltar() {
    window.history.replaceState(null, '', '#emprestimos')
    setRota('#emprestimos')
    window.scrollTo(0, 0)
  }

  async function sair() {
    setSaindo(true)
    try {
      const { error } = await supabase!.auth.signOut({ scope: 'local' })
      if (error) throw error
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    } catch {
      setAviso('Não foi possível sair da conta. Tente novamente.')
    } finally {
      setSaindo(false)
    }
  }

  async function salvarFormulario(campos: CamposEmprestimo, foto: Blob | null, retirar: boolean, lembrar: boolean) {
    setSalvando(true)
    try {
      const { registro, aviso: avisoCapa } = await salvar(userId, campos, atual, foto, retirar)
      const avisoLembrete = await ajustarLembrete(registro, lembrar).catch(() =>
        'O empréstimo foi salvo, mas não foi possível atualizar o lembrete neste dispositivo.')
      setAviso([avisoCapa, avisoLembrete].filter(Boolean).join(' '))
      setEmprestimos((lista) => [...lista.filter(({ id }) => id !== registro.id), registro]
        .sort((a, b) => a.data_devolucao.localeCompare(b.data_devolucao) || a.titulo_livro.localeCompare(b.titulo_livro, 'pt-BR')))
      voltar()
    } finally {
      setSalvando(false)
    }
  }

  async function excluirRegistro(emprestimo: Emprestimo) {
    try {
      const avisoCapa = await excluir(emprestimo)
      const avisoLembrete = await cancelarLembrete(emprestimo.id).then(() => '', () =>
        'O empréstimo foi excluído, mas não foi possível cancelar seu lembrete neste dispositivo.')
      setEmprestimos((lista) => lista.filter(({ id }) => id !== emprestimo.id))
      setAviso([avisoCapa, avisoLembrete].filter(Boolean).join(' '))
      return true
    } catch {
      setAviso('Não foi possível excluir o empréstimo. Tente novamente.')
      return false
    }
  }

  return (
    <>
      <header className="cabecalho">
        <div className="cabecalho-interno">
          {salvando ? <Marca /> : <a href="#emprestimos" aria-label="LivroLivre, livros emprestados"><Marca /></a>}
          <button className="botao sair" type="button" disabled={saindo || salvando} onClick={sair}>
            <LogOut size={18} aria-hidden="true" /> {saindo ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      </header>
      <main className="conteudo">
        {aviso && <div className="aviso com-botao" role="status">
          <span>{aviso}</span>
          <button className="botao-icone" type="button" onClick={() => setAviso('')} aria-label="Fechar aviso"><X size={17} /></button>
        </div>}
        {!formulario && <Emprestimos emprestimos={emprestimos} capas={capas} ocupado={ocupado} erro={erroLista}
          aoRecarregar={() => setVersao((valor) => valor + 1)} aoExcluir={excluirRegistro} />}
        {formulario && !ocupado && (!edicao || atual) && <RegistrarEmprestimo key={rota} emprestimo={atual}
          capa={atual?.foto_capa ? capas[atual.foto_capa] : undefined} voltar={voltar} aoSalvar={salvarFormulario} />}
        {formulario && ocupado && <p className="estado" role="status">Carregando empréstimos…</p>}
        {edicao && !ocupado && !atual && <div className="estado">
          <p>{erroLista || 'Empréstimo indisponível.'}</p>
          <a className="link" href="#emprestimos">Voltar aos empréstimos</a>
        </div>}
      </main>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [abrindo, setAbrindo] = useState(!!supabase)

  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setSession(sessao)
      setAbrindo(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (abrindo) return <main className="estado" role="status">Abrindo LivroLivre…</main>
  if (!session) return <Login />
  return <AreaInterna key={session.user.id} userId={session.user.id} />
}
