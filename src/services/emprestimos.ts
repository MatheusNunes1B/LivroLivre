import { supabase } from './supabase'

export type Emprestimo = {
  id: string
  user_id: string
  titulo_livro: string
  leitor_nome: string
  data_devolucao: string
  foto_capa: string | null
}

export type CamposEmprestimo = Pick<Emprestimo, 'titulo_livro' | 'leitor_nome' | 'data_devolucao'>
export const URL_VALIDITY = 3600

export async function listar(userId: string) {
  const { data, error } = await supabase!.from('emprestimos_livros')
    .select('*').eq('user_id', userId).order('data_devolucao').order('titulo_livro').returns<Emprestimo[]>()
  if (error) throw error
  return data
}

export async function urlsCapas(emprestimos: Emprestimo[]) {
  const paths = emprestimos.flatMap(({ foto_capa }) => foto_capa ? [foto_capa] : [])
  if (!paths.length) return {}
  const { data, error } = await supabase!.storage.from('capas-livros').createSignedUrls(paths, URL_VALIDITY)
  if (error) throw error
  return Object.fromEntries(data.flatMap(({ path, signedUrl, error }) =>
    path && signedUrl && !error ? [[path, signedUrl]] : [],
  )) as Record<string, string>
}

async function removerCapa(path: string) {
  const { error } = await supabase!.storage.from('capas-livros').remove([path])
  if (error) throw error
}

export async function salvar(
  userId: string,
  campos: CamposEmprestimo,
  anterior: Emprestimo | undefined,
  foto: Blob | null,
  retirarFoto: boolean,
) {
  const id = anterior?.id ?? crypto.randomUUID()
  let caminho = retirarFoto ? null : anterior?.foto_capa ?? null
  let novaCapa: string | undefined

  if (foto) {
    novaCapa = `${userId}/${id}/${crypto.randomUUID()}.jpg`
    const { error } = await supabase!.storage.from('capas-livros')
      .upload(novaCapa, foto, { contentType: 'image/jpeg' })
    if (error) throw error
    caminho = novaCapa
  }

  const registro = { ...campos, id, user_id: userId, foto_capa: caminho }
  const tabela = supabase!.from('emprestimos_livros')
  let consulta = anterior
    ? tabela.update(registro).eq('id', id).eq('user_id', userId)
      .eq('titulo_livro', anterior.titulo_livro).eq('leitor_nome', anterior.leitor_nome)
      .eq('data_devolucao', anterior.data_devolucao)
    : tabela.insert(registro)
  if (anterior) {
    consulta = anterior.foto_capa === null
      ? consulta.is('foto_capa', null)
      : consulta.eq('foto_capa', anterior.foto_capa)
  }

  const { data, error, status } = await consulta.select().maybeSingle()
  if (error || !data) {
    // Em uma falha de transporte o banco pode ter aplicado a gravação.
    if (novaCapa && (!error || (status >= 400 && status < 500))) {
      await removerCapa(novaCapa).catch(() => undefined)
    }
    throw error ?? new Error('O empréstimo mudou em outro dispositivo. Volte à lista e tente novamente.')
  }

  const antiga = anterior?.foto_capa
  const aviso = antiga && antiga !== caminho
    ? await removerCapa(antiga).then(() => '', () => 'O empréstimo foi salvo, mas a capa anterior não pôde ser removida.')
    : ''
  return { registro, aviso }
}

export async function excluir(emprestimo: Emprestimo) {
  const { data, error } = await supabase!.from('emprestimos_livros').delete()
    .eq('id', emprestimo.id).eq('user_id', emprestimo.user_id).select('foto_capa').maybeSingle()
  if (error) throw error

  return data?.foto_capa
    ? removerCapa(data.foto_capa).then(() => '', () => 'O empréstimo foi excluído, mas a capa não pôde ser removida.')
    : ''
}
