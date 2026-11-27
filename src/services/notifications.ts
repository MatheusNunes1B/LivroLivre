import { LocalNotifications } from '@capacitor/local-notifications'
import { noAndroid } from './camera'
import type { Emprestimo } from './emprestimos'

export function horarioLembrete(data: string) {
  return new Date(`${data}T09:00:00`)
}

async function pendentes() {
  return (await LocalNotifications.getPending()).notifications
}

export async function temLembrete(id: string) {
  return noAndroid && (await pendentes()).some(({ extra }) => extra?.emprestimoId === id)
}

export async function cancelarLembrete(id: string) {
  if (!noAndroid) return
  const encontrados = (await pendentes()).filter(({ extra }) => extra?.emprestimoId === id)
  if (encontrados.length) {
    await LocalNotifications.cancel({ notifications: encontrados.map(({ id }) => ({ id })) })
  }
}

export async function ajustarLembrete(emprestimo: Emprestimo, ativar: boolean) {
  if (!noAndroid) return ''
  const at = horarioLembrete(emprestimo.data_devolucao)
  if (!ativar || !(at.getTime() > Date.now())) {
    await cancelarLembrete(emprestimo.id)
    return ativar ? 'As 9h da data de devolução já passaram. O lembrete não foi agendado.' : ''
  }

  let { display } = await LocalNotifications.checkPermissions()
  if (display === 'prompt' || display === 'prompt-with-rationale') {
    display = (await LocalNotifications.requestPermissions()).display
  }
  if (display !== 'granted') {
    await cancelarLembrete(emprestimo.id)
    return 'Ative as notificações do LivroLivre nos ajustes do Android para agendar lembretes.'
  }

  const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting()
  const notificacoes = await pendentes()
  const existente = notificacoes.find(({ extra }) => extra?.emprestimoId === emprestimo.id)
  let id = existente?.id ?? 0
  if (!id) {
    do {
      id = (crypto.getRandomValues(new Uint32Array(1))[0] % 2147483647) + 1
    } while (notificacoes.some((notificacao) => notificacao.id === id))
  }

  if (at.getTime() <= Date.now()) {
    await cancelarLembrete(emprestimo.id)
    return 'As 9h da data de devolução já passaram. O lembrete não foi agendado.'
  }

  await LocalNotifications.schedule({
    notifications: [{
      id,
      title: 'Devolução de livro',
      body: `O livro "${emprestimo.titulo_livro}", emprestado para ${emprestimo.leitor_nome}, deve ser devolvido hoje.`,
      schedule: { at, allowWhileIdle: true },
      extra: { emprestimoId: emprestimo.id },
    }],
  })

  return exact_alarm === 'granted'
    ? ''
    : 'Lembrete agendado. O Android pode atrasar a entrega. Para maior precisão, permita alarmes exatos nos ajustes do dispositivo.'
}
