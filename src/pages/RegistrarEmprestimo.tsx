import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Bell, Camera, ImagePlus, X } from 'lucide-react'
import { compactarFoto, fotografar, noAndroid } from '../services/camera'
import type { CamposEmprestimo, Emprestimo } from '../services/emprestimos'
import { horarioLembrete, temLembrete } from '../services/notifications'

type Props = {
  emprestimo?: Emprestimo
  capa?: string
  voltar: () => void
  aoSalvar: (campos: CamposEmprestimo, foto: Blob | null, retirar: boolean, lembrar: boolean) => Promise<void>
}

export function RegistrarEmprestimo({ emprestimo, capa, voltar, aoSalvar }: Props) {
  const [data, setData] = useState(emprestimo?.data_devolucao ?? '')
  const [foto, setFoto] = useState<Blob | null>(null)
  const [previa, setPrevia] = useState('')
  const [retirar, setRetirar] = useState(false)
  const [lembrar, setLembrar] = useState(false)
  const [lendoLembrete, setLendoLembrete] = useState(noAndroid && !!emprestimo)
  const [capturando, setCapturando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [erroLembrete, setErroLembrete] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)
  const horarioPassou = !!data && horarioLembrete(data).getTime() <= Date.now()
  const imagem = previa || (!retirar && capa) || ''
  const possuiFoto = !!foto || (!!emprestimo?.foto_capa && !retirar)
  const ocupado = salvando || capturando || lendoLembrete

  useEffect(() => {
    if (!foto) { setPrevia(''); return }
    const url = URL.createObjectURL(foto)
    setPrevia(url)
    return () => URL.revokeObjectURL(url)
  }, [foto])

  useEffect(() => {
    if (!noAndroid || !emprestimo) return
    let ativo = true
    temLembrete(emprestimo.id).then(
      (resultado) => { if (ativo) setLembrar(resultado) },
      () => { if (ativo) setErroLembrete('Não foi possível consultar os lembretes do dispositivo.') },
    ).finally(() => { if (ativo) setLendoLembrete(false) })
    return () => { ativo = false }
  }, [emprestimo])

  async function obterFoto(selecionada?: File) {
    setErro('')
    setCapturando(true)
    try {
      const resultado = selecionada ? await compactarFoto(selecionada) : await fotografar()
      if (resultado) {
        setFoto(resultado)
        setRetirar(false)
      }
    } catch {
      setErro('Não foi possível obter a foto da capa. Tente novamente.')
    } finally {
      setCapturando(false)
    }
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (ocupado) return
    const dados = new FormData(evento.currentTarget)
    const campos = {
      titulo_livro: String(dados.get('titulo')).trim(),
      leitor_nome: String(dados.get('leitor')).trim(),
      data_devolucao: data,
    }
    if (!campos.titulo_livro || !campos.leitor_nome || !/^\d{4}-\d{2}-\d{2}$/.test(data) ||
      !Number.isFinite(horarioLembrete(data).getTime())) {
      setErro('Preencha o título, o nome do leitor e uma data válida.')
      return
    }

    setSalvando(true)
    setErro('')
    try {
      await aoSalvar(campos, foto, retirar, lembrar && !horarioPassou)
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível salvar. Confira a conexão e tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="registro">
      <button className="voltar" type="button" disabled={salvando} onClick={voltar}><ArrowLeft size={18} aria-hidden="true" /> Voltar</button>
      <div className="titulo-pagina">
        <div>
          <h1>{emprestimo ? 'Editar empréstimo' : 'Registrar empréstimo'}</h1>
          <p className="secundario">Informe quem está com o livro e quando deve devolvê-lo.</p>
        </div>
      </div>
      <form className="registro-form" onSubmit={enviar}>
        <fieldset className="campos-registro" disabled={salvando}>
          <label className="campo">
            <span>Título do livro</span>
            <input name="titulo" defaultValue={emprestimo?.titulo_livro} maxLength={200} placeholder="Ex. O Pequeno Príncipe" required />
          </label>
          <label className="campo">
            <span>Nome do leitor</span>
            <input name="leitor" defaultValue={emprestimo?.leitor_nome} maxLength={140} placeholder="Nome de quem pegou o livro" required />
          </label>
          <label className="campo">
            <span>Data de devolução</span>
            <input name="devolucao" type="date" max="9999-12-31" value={data} onChange={(evento) => setData(evento.target.value)} required />
          </label>
          <div className="bloco-capa">
            <div className="flex items-center gap-2"><strong>Foto da capa</strong><span className="secundario text-sm">Opcional</span></div>
            <div className="foto-campo">
              {imagem && <img className="previa" src={imagem} alt="Prévia da capa do livro" />}
              <div className="flex flex-wrap gap-2">
                <input hidden ref={arquivo} type="file" accept="image/*" onChange={(evento) => {
                  const escolhida = evento.currentTarget.files?.[0]
                  evento.currentTarget.value = ''
                  if (escolhida) void obterFoto(escolhida)
                }} />
                <button className="botao discreto" type="button" disabled={capturando} onClick={() => {
                  if (noAndroid) void obterFoto()
                  else arquivo.current?.click()
                }}>
                  {noAndroid ? <Camera size={17} aria-hidden="true" /> : <ImagePlus size={17} aria-hidden="true" />}
                  {capturando ? 'Lendo imagem…' : noAndroid ? 'Fotografar capa' : 'Selecionar imagem'}
                </button>
                {possuiFoto && <button className="botao botao-remover" type="button" disabled={capturando}
                  onClick={() => { setFoto(null); setRetirar(true) }}><X size={17} aria-hidden="true" /> Remover foto</button>}
              </div>
            </div>
          </div>
          <div className="lembrete">
            <Bell size={20} aria-hidden="true" />
            <label htmlFor="lembrar">
              <strong>Lembrete de devolução</strong>
              <span>{!noAndroid ? 'Disponível no aplicativo Android.' :
                horarioPassou ? 'As 9h da data escolhida já passaram.' : 'Notificação às 9h do dia da devolução.'}</span>
            </label>
            <input id="lembrar" type="checkbox" checked={lembrar && !horarioPassou} disabled={!noAndroid || lendoLembrete || horarioPassou}
              onChange={(evento) => setLembrar(evento.target.checked)} />
          </div>
          {erroLembrete && <p className="aviso" role="status">{erroLembrete}</p>}
        </fieldset>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="botao principal" type="submit" disabled={ocupado}>
          {salvando && <span className="carregando" aria-hidden="true" />}
          {salvando ? 'Salvando…' : 'Salvar empréstimo'}
        </button>
      </form>
    </div>
  )
}
