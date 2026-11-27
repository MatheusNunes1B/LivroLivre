export function dataLocal(data = new Date()) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

const formato = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' })

export function exibirData(data: string) {
  return formato.format(new Date(`${data}T12:00:00`))
}

export function situacao(data: string, hoje: string) {
  if (data < hoje) return { texto: 'Atrasado', classe: 'atrasado' }
  if (data === hoje) return { texto: 'Devolução hoje', classe: 'hoje' }
  return { texto: 'No prazo', classe: 'prazo' }
}
