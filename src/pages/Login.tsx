import { useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Marca } from '../components/Marca'

const mensagens: Record<string, string> = {
  invalid_credentials: 'Confira o e-mail e a senha e tente novamente.',
  email_not_confirmed: 'O projeto ainda exige confirmação de e-mail.',
  user_already_exists: 'Já existe uma conta com esse e-mail.',
  weak_password: 'Escolha uma senha mais forte.',
  over_request_rate_limit: 'Aguarde um pouco antes de tentar novamente.',
  signup_disabled: 'O cadastro está desativado no projeto Supabase.',
}

export function Login() {
  const [cadastro, setCadastro] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || ocupado) return
    const dados = new FormData(event.currentTarget)
    const credenciais = {
      email: String(dados.get('email')).trim(),
      password: String(dados.get('senha')),
    }
    setOcupado(true)
    setErro('')

    try {
      const { data, error } = cadastro
        ? await supabase.auth.signUp(credenciais)
        : await supabase.auth.signInWithPassword(credenciais)

      if (error) {
        setErro(mensagens[error.code ?? ''] ?? 'Não foi possível acessar a conta. Tente novamente.')
      } else if (!data.session) {
        setErro('Não foi possível iniciar a sessão. Confira se a confirmação de e-mail está desativada no Supabase.')
      }
    } catch {
      setErro('Não foi possível conectar ao Supabase. Verifique a conexão e tente novamente.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <main className="login">
      <div className="login-cartao">
        <div className="login-identidade">
          <Marca />
          <BookOpen className="livro-marca-dagua" aria-hidden="true" strokeWidth={0.7} />
          <p>Organize os empréstimos da sua biblioteca.</p>
        </div>
        <form className="login-form" onSubmit={entrar}>
          <div>
            <h1>{cadastro ? 'Criar conta' : 'Entre na sua conta'}</h1>
            <p className="secundario">{cadastro ? 'Preencha seu e-mail e escolha uma senha.' : 'Acesse seus empréstimos.'}</p>
          </div>
          <label className="campo">
            <span>E-mail</span>
            <input name="email" type="email" autoComplete="email" placeholder="nome@exemplo.com" required />
          </label>
          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <span className="senha">
              <input id="senha" name="senha" type={mostrarSenha ? 'text' : 'password'} autoComplete={cadastro ? 'new-password' : 'current-password'}
                minLength={cadastro ? 6 : undefined} placeholder={cadastro ? 'Pelo menos 6 caracteres' : 'Sua senha'} required />
              <button className="botao-icone" type="button" onClick={() => setMostrarSenha(!mostrarSenha)}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}>
                {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </div>
          {!supabase && <p className="aviso" role="status">Configure a URL e a chave pública do Supabase para acessar o aplicativo.</p>}
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="botao principal justify-between" disabled={ocupado || !supabase} type="submit">
            {ocupado ? 'Aguarde…' : cadastro ? 'Criar conta' : 'Entrar'}
            {ocupado ? <span className="carregando" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          <p className="login-alternar">
            {cadastro ? 'Já tem uma conta?' : 'Ainda não tem conta?'}{' '}
            <button type="button" disabled={ocupado} onClick={() => { setCadastro(!cadastro); setErro('') }}>
              {cadastro ? 'Entrar' : 'Criar conta'}
            </button>
          </p>
        </form>
      </div>
    </main>
  )
}
