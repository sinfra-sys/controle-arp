# Controle de ARPs e Demandas

Aplicativo web (PWA) para controlar **Atas de Registro de Preços**, **notas de empenho**, **ordens de fornecimento** e **demandas** do setor.

- Página inicial com resumo, alertas de prazo e caixa de entrada do Gmail (opcional)
- **Modo TV**: slides automáticos com dados do setor, para deixar em uma tela
- Cadastro de ARP e NE **a partir do PDF** do SEI (com OCR para páginas escaneadas)
- Busca de itens nos formulários de NE e OF
- Demandas com responsável, checklist, quadro, lista e **Gantt semanal**
- Exporta/importa Excel (`Controle.xlsx`) e backup JSON
- Instalável no computador/celular (PWA) e dados na nuvem (Google Firestore)

Sem a configuração da nuvem, o sistema roda em **modo local** (dados só no navegador).

---

## 1. Banco de dados na nuvem (Firebase / Google Cloud) — uma vez

1. Acesse <https://console.firebase.google.com> → **Adicionar projeto** (ex.: `controle-arp-subinf`). Pode desativar o Google Analytics.
2. **Authentication** → *Vamos começar* → *Sign-in method* → **Google** → Ativar → Salvar.
3. **Firestore Database** → *Criar banco de dados* → local `southamerica-east1 (São Paulo)` → *modo de produção*.
4. Firestore → aba **Regras** → apague tudo, cole o conteúdo de [`firestore.rules`](firestore.rules) → **Publicar**.
5. ⚙️ *Configurações do projeto* → *Seus apps* → ícone **`</>`** (Web) → apelido `web` → *Registrar*.
   Copie os valores de `firebaseConfig` para o arquivo [`firebase-config.js`](firebase-config.js) (substitua `COLE_AQUI` etc.).
6. Authentication → *Settings* → **Domínios autorizados** → *Adicionar domínio* → `SEU-USUARIO.github.io`.

**Primeiro acesso:** entre com a sua conta Google e clique em **“Sou o primeiro administrador”**. Depois, em **Usuários**, cadastre os e-mails da equipe. Só quem estiver na lista consegue entrar.

**Migrar os dados atuais:** antes de configurar, no modo local, use *Atas → Backup de todas* (ou importe o `Controle.xlsx` depois, já na nuvem).

## 2. Publicar no GitHub Pages — uma vez

1. Crie uma conta em <https://github.com> (se não tiver) → **New repository** → nome `controle-arp` → **Public** → *Create*.
2. *uploading an existing file* → arraste **todo o conteúdo** da pasta `sistema-web` (não a pasta em si) → *Commit changes*.
3. *Settings* → *Pages* → *Source: Deploy from a branch* → `main` / `(root)` → *Save*.
4. Em ~1 minuto o endereço fica pronto: `https://SEU-USUARIO.github.io/controle-arp/`.

> O repositório público expõe só o código. Os **dados** ficam no Firestore, protegidos pelas regras (só e-mails autorizados).
> As chaves do `firebase-config.js` não são senhas — o Google exige que fiquem no site.

**Atualizar o sistema:** envie os arquivos alterados do mesmo jeito e aumente `VERSAO` em `sw.js` (ex.: `v2`) para os navegadores pegarem a versão nova.

**Instalar como aplicativo:** no Chrome/Edge, ícone de instalar na barra de endereço (ou botão *Instalar aplicativo* no menu lateral).

## 3. Gmail na página inicial e no modo TV (opcional)

1. <https://console.cloud.google.com> → selecione o **mesmo projeto** do Firebase.
2. *APIs e serviços* → *Biblioteca* → **Gmail API** → Ativar.
3. *Tela de permissão OAuth* → tipo **Externo** → preencha nome/e-mail → em *Usuários de teste* adicione as contas que vão usar.
4. *Credenciais* → *Criar credenciais* → **ID do cliente OAuth** → *Aplicativo da Web* →
   *Origens JavaScript autorizadas*: `https://SEU-USUARIO.github.io` (e `http://localhost:8765` para testes).
5. Copie o **ID do cliente** para `GMAIL_CLIENT_ID` em `firebase-config.js`.
6. Na página inicial, clique em **Conectar Gmail**.

Acesso é **somente leitura**, fica só naquele navegador e não grava e-mails na nuvem. No modo TV dá para **ocultar os assuntos** (ícone de olho na página inicial).
Se o login expirar (o Google renova por ~1 h sem perguntar), o cartão pede para reconectar.

## Atalhos

| Tecla | Ação |
|---|---|
| `Alt+N` | Nova ata |
| `Alt+E` / `Alt+O` | Nova nota de empenho / OF (com ata aberta) |
| `Alt+D` | Nova demanda |
| `Ctrl+Z` / `Ctrl+Y` | Desfazer / refazer |
| `/` | Buscar |
| Modo TV: `←` `→` espaço `F` `Esc` | Navegar, pausar, tela cheia, sair |

Arrastar um `.pdf`, `.xlsx` ou `.json` para a janela também importa.
