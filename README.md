# LivroLivre

Aplicativo mobile híbrido para controlar empréstimos de livros em clubes de leitura e bibliotecas comunitárias. Projeto acadêmico do curso técnico de Desenvolvimento de Sistemas.

Esses espaços podem perder o controle de quem pegou cada livro e de quando ele deve ser devolvido. O LivroLivre reúne título, leitor e prazo em uma lista individual. O MVP inclui cadastro e login por e-mail, sessão persistente, cadastro, edição e exclusão de empréstimos, foto opcional da capa e lembrete local de devolução no Android. A interface em português funciona no navegador e no aplicativo Android.

## Tecnologias

React 19, Vite 7, TypeScript, Tailwind CSS 4, Capacitor 7 com Camera e Local Notifications, Supabase com `@supabase/supabase-js`, Git e GitHub Actions. O projeto Android usa JDK 21, Gradle Wrapper 8.11.1, Android Gradle Plugin 8.7.2 e Android SDK 35.

## Fluxo navegável

1. **Login e cadastro.** Selecione **Criar conta** e informe e-mail e senha. Após o cadastro ou login, o aplicativo abre a lista de empréstimos. A opção **Sair** encerra a sessão do dispositivo.
2. **Livros emprestados.** Consulte a capa, o título, o leitor e a data. A cor e o texto indicam **No prazo**, **Devolução hoje** ou **Atrasado**, conforme a data local. Use o ícone de lápis para editar ou a lixeira para excluir após confirmação.
3. **Registrar empréstimo.** Abra pelo botão de registro ou pelo ícone de edição. Preencha os três campos obrigatórios. Fotografe a capa no Android ou selecione um arquivo no navegador. No Android, é possível ativar o lembrete. **Salvar empréstimo** e **Voltar** levam à lista.

## Banco de dados

| Coluna | Tipo | Uso |
| --- | --- | --- |
| `id` | `uuid` | Chave primária, gerada por padrão |
| `user_id` | `uuid` | Usuário proprietário, referência a `auth.users` |
| `titulo_livro` | `text` | Título obrigatório |
| `leitor_nome` | `text` | Nome obrigatório de quem retirou o livro |
| `data_devolucao` | `date` | Prazo de devolução obrigatório |
| `foto_capa` | `text` | Caminho da capa opcional no Storage |

As políticas RLS restringem leitura, inserção, atualização e exclusão ao proprietário autenticado. O bucket privado `capas-livros` segue a mesma divisão por usuário. O caminho de cada JPEG começa com o ID do usuário e o aplicativo usa URLs assinadas para exibir as capas.

## Configurar o Supabase

1. Abra seu projeto Supabase. Entre em **SQL Editor → New query**, cole todo o conteúdo de [supabase/schema.sql](supabase/schema.sql) e clique em **Run**. Execute a migração uma vez em um projeto que ainda não tenha a tabela.
2. Abra **Authentication → Sign In / Providers → Email**. Mantenha **Enable Email provider** ativo, desative **Confirm email** e clique em **Save**. Na página **Sign In / Providers**, mantenha **Allow new users to sign up** ativo. Com isso, novos cadastros recebem uma sessão imediatamente. [Documentação do Supabase](https://supabase.com/docs/guides/auth/general-configuration)
3. Obtenha a **Project URL** na caixa **Connect** e a chave pública **anon** em **Settings → API Keys → Legacy anon, service_role API keys**. A chave pública `sb_publishable_…` também é aceita no mesmo campo. [Chaves de API do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
4. Copie `.env.example` para `.env` e preencha os valores. O arquivo `.env` é ignorado pelo Git. Use somente uma chave pública no frontend.

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

## Executar no navegador

Use Node.js 22.12 ou superior e um navegador atualizado. No Android, mantenha o Android System WebView atualizado. O Tailwind CSS 4 requer suporte equivalente ao Chromium 111 ou posterior. [Compatibilidade do Tailwind CSS](https://tailwindcss.com/docs/compatibility)

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite, normalmente `http://localhost:5173`. O navegador permite selecionar uma imagem e informa que notificações locais estão disponíveis no aplicativo Android.

## Compilar o APK localmente

Instale Android Studio, JDK 21 e o SDK Android 35 com Build Tools 35.0.1. Aponte `JAVA_HOME` para o JDK 21 e configure o SDK por `ANDROID_HOME` ou pelo Android Studio. Após preencher o `.env`, execute na raiz do projeto:

```sh
npm ci
npm run build
npx cap sync android
```

Na pasta `android`, rode `./gradlew assembleDebug` no Linux/macOS ou `.\gradlew.bat assembleDebug` no PowerShell. O APK debug fica em `android/app/build/outputs/apk/debug/app-debug.apk`.

No Android 13 ou superior, conceda a permissão de notificações ao ativar o primeiro lembrete. Para maior precisão no Android 12 ou superior, habilite o LivroLivre em **Configurações → Apps → Acesso especial → Alarmes e lembretes**. Os nomes podem variar por fabricante. Sem esse acesso, o Android pode entregar o lembrete depois das 9h. O lembrete é agendado apenas neste dispositivo, no horário local, e pode precisar ser reativado após a revogação da permissão de alarmes exatos. O modo de economia de bateria também pode interferir nos horários. [Notificações locais no Capacitor](https://capacitorjs.com/docs/v7/apis/local-notifications)

## Gerar e baixar o APK pelo GitHub Actions

1. No repositório do GitHub, abra **Settings → Secrets and variables → Actions → New repository secret**.
2. Crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os mesmos valores públicos usados no `.env`.
3. Um push para `main` aciona **Gerar APK do LivroLivre**. Depois de configurar os secrets, abra **Actions → Gerar APK do LivroLivre → Run workflow**, selecione `main` e execute. A compilação exige os dois secrets.
4. Abra a execução concluída e baixe **LivroLivre** na seção **Artifacts**. Extraia o ZIP para obter `LivroLivre.apk`, um APK debug instalável no Android.

## Roteiro de validação com o projeto Supabase configurado

1. Crie duas contas. Em cada conta, cadastre empréstimos com datas de ontem, hoje e amanhã e confira o indicador de situação. Recarregue a página e confira a sessão.
2. Com uma conta, crie um empréstimo com capa. Edite o registro, substitua a capa, remova a capa e exclua o empréstimo. Confira a lista e o Storage a cada operação. Com a outra conta, confira que os registros e as capas da primeira conta estão inacessíveis.
3. Em um Android, instale o APK, tire ou cancele uma foto e teste a permissão de notificações. Ative um lembrete para uma data futura, altere a data de devolução e depois exclua o empréstimo. Confira o disparo, o reagendamento e o cancelamento no dispositivo.

## Briefing acadêmico original

<details>
<summary>Ler a especificação fornecida na atividade</summary>

# Desenvolvimento do MVP — LivroLivre

Desenvolva um aplicativo mobile híbrido chamado **LivroLivre**, destinado ao gerenciamento de empréstimos de livros em clubes de leitura e bibliotecas comunitárias.

O projeto é uma atividade acadêmica do curso técnico de Desenvolvimento de Sistemas. Quero um aplicativo **o mais simples possível, mas completamente funcional**, atendendo a todos os requisitos obrigatórios.

Não adicione funcionalidades desnecessárias, não utilize arquiteturas excessivamente complexas e evite códigos redundantes.

## 1. Ambiente e tecnologias

Utilize obrigatoriamente:

- React;
- Vite;
- TypeScript;
- Tailwind CSS;
- Capacitor;
- Supabase;
- @supabase/supabase-js;
- @capacitor/camera;
- @capacitor/local-notifications;
- Git;
- GitHub Actions.

O repositório remoto já foi criado e clonado no workspace atual:

https://github.com/MatheusNunes1B/LivroLivre.git

Desenvolva diretamente no diretório atual. Não crie outro repositório ou uma pasta desnecessária dentro dele.

**Utilize exclusivamente comandos Git para versionamento e envio do código. Não utilize GitHub CLI (gh).**

## 2. Situação-problema

Clubes de leitura e bibliotecas comunitárias perdem o controle de quem pegou cada livro emprestado e da respectiva data de devolução.

O aplicativo deverá permitir que o usuário registre, visualize, edite e exclua empréstimos de livros, fotografe suas capas e receba notificações locais sobre os prazos de devolução.

## 3. Identidade visual

Crie uma interface mobile-first simples, elegante e intuitiva.

Utilize:

- Fundo branco ou bege claro;
- Verde-escuro como cor principal;
- Bordas discretas;
- Tipografia legível;
- Botões simples;
- Ícones minimalistas;
- Espaçamentos consistentes;
- Textos em português brasileiro.

Evite gradientes exagerados, animações desnecessárias, excesso de informações, sombras fortes e aparência genérica de interfaces produzidas por IA.

A interface deverá funcionar corretamente tanto no navegador quanto em dispositivos Android, respeitando as áreas seguras da tela.

## 4. Telas obrigatórias

O aplicativo deverá possuir apenas três telas principais.

### Tela 01 — Login e cadastro

Implementar:

- Nome do aplicativo;
- Campo de e-mail;
- Campo de senha;
- Botão "Entrar";
- Opção "Criar conta";
- Alternância entre login e cadastro;
- Mensagens simples de erro;
- Indicador de carregamento durante a autenticação.

Utilize o Supabase Auth para autenticação por e-mail e senha.

O cadastro deverá funcionar **sem confirmação de e-mail**, permitindo que o usuário acesse o aplicativo imediatamente após criar sua conta.

Caso seja necessário desabilitar a confirmação de e-mail manualmente no painel do Supabase, documente exatamente como realizar essa configuração.

Mantenha a sessão do usuário autenticado e proteja as telas internas contra acessos não autorizados.

Não implemente autenticação social.

### Tela 02 — Livros emprestados

Esta será a tela principal após o login.

Apresente:

- Cabeçalho com o nome LivroLivre;
- Botão de sair da conta;
- Lista de empréstimos cadastrados;
- Foto da capa, quando disponível;
- Título do livro;
- Nome do leitor;
- Data de devolução;
- Indicador de situação do empréstimo;
- Botão para registrar empréstimo;
- Opções de editar e excluir empréstimos.

Calcule automaticamente a situação do empréstimo:

- No prazo;
- Devolução hoje;
- Atrasado.

Utilize cores discretas para diferenciar essas situações.

Caso não existam empréstimos, exiba uma mensagem simples informando que nenhum livro foi registrado.

Implemente um CRUD completo conectado ao Supabase.

### Tela 03 — Registrar empréstimo

Crie um formulário simples contendo:

- Título do livro;
- Nome do leitor;
- Data de devolução;
- Botão para fotografar a capa;
- Prévia da fotografia;
- Opção de ativar um lembrete de devolução;
- Botão "Salvar empréstimo";
- Botão para voltar.

Utilize essa mesma tela para editar empréstimos existentes, evitando duplicação de código.

Valide os campos obrigatórios antes de salvar.

## 5. Integração com Supabase

Utilize o Supabase para:

- Cadastro de usuários;
- Login;
- Persistência de sessões;
- Armazenamento dos empréstimos;
- Armazenamento das fotografias;
- Controle de acesso aos registros.

Respeite exatamente a modelagem mínima fornecida pela atividade:

```sql
create table emprestimos_livros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  titulo_livro text not null,
  leitor_nome text not null,
  data_devolucao date not null,
  foto_capa text
);
```

Crie um arquivo `supabase/schema.sql` contendo a criação da tabela e todas as políticas necessárias de Row Level Security (RLS).

As políticas deverão garantir que:

- Usuários visualizem apenas seus próprios empréstimos;
- Usuários cadastrem registros apenas com seu próprio ID;
- Usuários editem apenas seus próprios registros;
- Usuários excluam apenas seus próprios registros;
- Usuários não autenticados não tenham acesso aos dados.

Crie também um bucket privado chamado `capas-livros` no Supabase Storage.

Configure políticas de armazenamento para que cada usuário consiga acessar e gerenciar apenas suas próprias fotografias.

Utilize o ID do usuário como parte do caminho dos arquivos e URLs assinadas para exibir as imagens privadas.

Utilize variáveis de ambiente:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Crie um arquivo `.env.example` e configure o `.gitignore` corretamente.

Nunca envie o arquivo `.env` ao GitHub. Nunca utilize a chave `service_role` no frontend.

Caso as credenciais do Supabase não estejam disponíveis no workspace, deixe a integração completamente implementada e explique quais informações ainda preciso fornecer.

Não substitua o Supabase por dados simulados ou localStorage.

## 6. Integração nativa — Câmera

Instale e configure o plugin:

```bash
npm install @capacitor/camera
```

Implemente:

- Solicitação de permissões quando necessário;
- Abertura da câmera nativa do Android;
- Captura da fotografia da capa;
- Pré-visualização da imagem;
- Compactação adequada da fotografia;
- Upload para o Supabase Storage;
- Registro do caminho do arquivo na coluna `foto_capa`;
- Tratamento de cancelamento e erros.

A fotografia deverá ser opcional.

Ao substituir ou excluir a fotografia de um empréstimo, remova o arquivo antigo do Storage quando apropriado.

Para testes no navegador, disponibilize uma alternativa simples de seleção de imagem.

## 7. Integração nativa — Notificações

Instale e configure:

```bash
npm install @capacitor/local-notifications
```

Implemente:

- Verificação de permissões;
- Solicitação de permissões de notificações no Android;
- Agendamento de notificações locais;
- Cancelamento de notificações;
- Reagendamento quando a data de devolução for alterada.

Quando o usuário ativar o lembrete, agende uma notificação para as 9h da data de devolução, utilizando o horário local do dispositivo.

Exemplo:

**Título:** Devolução de livro

**Mensagem:** O livro "O Pequeno Príncipe", emprestado para João, deve ser devolvido hoje.

Utilize identificadores persistentes para associar as notificações aos empréstimos.

Ao excluir um empréstimo, cancele sua notificação correspondente.

Não agende notificações para datas ou horários que já passaram.

Trate corretamente as permissões do Android 13 ou superior e as limitações de agendamento das versões recentes do Android.

As notificações devem ser locais, sem Firebase ou serviços externos.

Não simule o funcionamento das notificações nativas no navegador. Informe quando o recurso estiver disponível apenas no aplicativo Android.

## 8. Configuração do Capacitor

Configure o Capacitor para Android.

Utilize:

- Nome do aplicativo: LivroLivre;
- App ID: `com.livrolivre.app`;
- Diretório web: `dist`.

Adicione a plataforma Android e realize a sincronização dos plugins.

Execute os comandos necessários, incluindo:

```bash
npm run build
npx cap sync android
```

Garanta que o projeto Android esteja configurado corretamente e incluído no repositório.

Utilize versões estáveis e compatíveis entre React, Vite, Capacitor, plugins nativos, Java e Gradle.

## 9. GitHub Actions — Geração automática do APK

Crie o workflow:

`.github/workflows/build-apk.yml`

O workflow deverá executar automaticamente quando houver um push na branch principal e também permitir execução manual por `workflow_dispatch`.

Configure todas as etapas necessárias:

1. Clonar o repositório.
2. Configurar o Node.js.
3. Configurar o Java compatível com o Gradle e o Capacitor.
4. Configurar o ambiente Android.
5. Instalar as dependências utilizando `npm ci`.
6. Carregar as variáveis do Supabase através dos GitHub Actions Secrets.
7. Compilar o projeto React.
8. Sincronizar o Capacitor.
9. Compilar o APK Android utilizando Gradle.
10. Disponibilizar o APK como artefato do GitHub Actions.

Utilize os seguintes secrets:

- `VITE_SUPABASE_URL`;
- `VITE_SUPABASE_ANON_KEY`.

Gere um APK debug instalável no Android, sem necessidade de configurar assinatura de produção ou publicação na Play Store.

Renomeie o arquivo final para `LivroLivre.apk`.

Utilize `actions/upload-artifact` para disponibilizar o APK na página de execução do GitHub Actions.

Não envie arquivos APK diretamente para o histórico do Git.

Documente como configurar os secrets e baixar o APK gerado.

Não utilize GitHub CLI em nenhuma etapa.

## 10. Estrutura do projeto

Mantenha uma estrutura pequena e organizada, semelhante a:

```text
LivroLivre/
├── .github/
│   └── workflows/
│       └── build-apk.yml
├── android/
├── src/
│   ├── components/
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Emprestimos.tsx
│   │   └── RegistrarEmprestimo.tsx
│   ├── services/
│   │   ├── supabase.ts
│   │   ├── camera.ts
│   │   └── notifications.ts
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   └── schema.sql
├── .env.example
├── .gitignore
├── capacitor.config.ts
├── package.json
├── package-lock.json
└── README.md
```

Adapte a estrutura apenas quando necessário.

Evite criar componentes, serviços ou abstrações que não sejam utilizados.

## 11. Documentação

Crie um README.md em português contendo:

- Nome e descrição do projeto;
- Situação-problema;
- Objetivo do aplicativo;
- Escopo do MVP;
- Tecnologias utilizadas;
- Funcionalidades implementadas;
- Modelagem do banco de dados;
- Jornada das três telas;
- Configuração do Supabase;
- Instruções para desabilitar a confirmação de e-mail;
- Configuração das variáveis de ambiente;
- Configuração dos GitHub Actions Secrets;
- Instruções para executar no navegador;
- Instruções para gerar e baixar o APK.

Inclua o briefing acadêmico original no README e documente o fluxo navegável das telas.

O próprio aplicativo funcional deverá servir como protótipo navegável de média fidelidade.

## 12. Validação

Antes de finalizar:

- Verifique todos os imports;
- Corrija erros de TypeScript;
- Verifique as dependências;
- Teste a compilação;
- Verifique a configuração do Supabase;
- Revise as políticas RLS;
- Verifique a navegação;
- Revise o CRUD;
- Verifique a integração dos plugins nativos;
- Verifique o workflow do GitHub Actions;
- Garanta que informações sensíveis não estejam sendo versionadas.

Não declare como testadas funcionalidades nativas que não puderem ser verificadas no ambiente atual.

Não deixe botões decorativos, funcionalidades incompletas, dados fictícios ou TODOs desnecessários.

## 13. Versionamento e envio ao GitHub

Após desenvolver e validar o projeto, verifique o repositório atual:

```bash
git status
git remote -v
```

Confirme que o remoto corresponde a:

```text
https://github.com/MatheusNunes1B/LivroLivre.git
```

Realize o primeiro commit:

```bash
git add .
git commit -m "feat: implementa MVP LivroLivre com Supabase e Capacitor"
git branch -M main
git push -u origin main
```

Não utilize GitHub CLI, não utilize force push e não altere a visibilidade ou o nome do repositório remotamente.

Caso exista alguma limitação de autenticação ou permissão, informe claramente.

## 14. Requisitos finais

O aplicativo deverá possuir:

- Login e cadastro pelo Supabase sem confirmação de e-mail;
- CRUD de empréstimos;
- Banco de dados com RLS;
- Captura de fotografias pela câmera;
- Armazenamento de imagens no Supabase;
- Notificações locais de devolução;
- Interface responsiva e minimalista;
- APK gerado automaticamente pelo GitHub Actions;
- Código versionado e enviado ao repositório;
- README completo.

Não implemente painel administrativo, sistema de multas, pagamentos, chat, cadastro separado de leitores, reconhecimento de livros por IA ou qualquer funcionalidade fora do escopo.

Execute efetivamente o desenvolvimento no workspace. Não responda apenas com exemplos de código ou um planejamento.

Ao finalizar, apresente um resumo objetivo do que foi implementado, dos testes realizados e das configurações manuais que ainda preciso executar.

**Prioridade absoluta: simplicidade, funcionalidade, segurança básica e cumprimento dos requisitos acadêmicos.**

</details>
