# Caderno da Fazenda

Aplicativo da família para controlar animais, leite, lavoura de soja e milho, adubação, pragas, máquinas, vendas e financeiro.
Instala no celular (Android e iPhone) pelo navegador, funciona sem internet e sincroniza quando o sinal volta.

## O que tem

- **Animais:** rebanho (bovinos, porcos, galinhas, cavalos, cães e outros), com fotos, lotes e quantidade.
- **Reprodução:** cio, inseminação, monta, diagnóstico de prenhez, secagem, parto (com cadastro da cria), previsão de parto e de secagem.
- **Vacinas e remédios:** aplicação em vários animais de uma vez, próxima dose e carência do leite com aviso.
- **Leite:** ordenha vaca por vaca (manhã, tarde e noite) ou só o total do tanque, descarte, gráfico de 30 dias e média por vaca.
- **Laticínio e qualidade:** litros entregues, preço, bonificações, descontos e análises (gordura, proteína, CCS, CBT).
- **Lavoura:** plantios por talhão e safra, adubação e defensivos (com desconto automático do estoque), pragas e doenças com foto, vendas da colheita.
- **Gestão:** financeiro (automático e manual), estoque, máquinas (abastecimento e manutenção), relatórios para imprimir ou baixar em planilha, família e cópia de segurança.

## Como colocar no ar (uma vez só)

### 1. Firebase: o banco de dados da família

1. Entre em https://console.firebase.google.com com a sua conta Google e clique em **Criar projeto**. Dê o nome `caderno-fazenda`. Pode desativar o Google Analytics.
2. No menu, clique em **Criação → Authentication → Vamos começar**. Em **Método de login**, ative **E-mail/senha** e salve.
3. No menu, clique em **Criação → Firestore Database → Criar banco de dados**. Escolha a localização `southamerica-east1 (São Paulo)` e o **modo de produção**.
4. Ainda no Firestore, abra a aba **Regras**, apague o que estiver lá, cole todo o conteúdo do arquivo `firestore.rules` e clique em **Publicar**.
5. Clique na engrenagem ⚙ → **Configurações do projeto**. Em **Seus apps**, clique no ícone **</>** (Web), dê o nome `fazenda` e clique em **Registrar app**.
6. Copie o bloco `const firebaseConfig = { ... }` que aparecer e mande para o Claude. Ele vai colar no arquivo `config.js`. Esses dados não são senha.

### 2. GitHub Pages: o endereço do app

1. No GitHub, crie um repositório **público** chamado `caderno-fazenda`.
2. Depois que o código estiver lá, vá em **Settings → Pages**. Em **Branch**, escolha `main` e a pasta `/ (root)` e clique em **Save**.
3. Em 1 ou 2 minutos, o app fica no ar em `https://SEU-USUARIO.github.io/caderno-fazenda/`.
4. No Firebase, abra **Authentication → Configurações → Domínios autorizados** e adicione `SEU-USUARIO.github.io`.

### 3. Primeiro acesso

1. Abra o endereço do app e toque em **Criar conta**. A primeira pessoa a entrar cria a família.
2. Vá em **Gestão → Família e conta** e adicione o e-mail de cada pessoa da família.
3. Cada pessoa abre o mesmo endereço e cria a conta com o e-mail que foi adicionado.

### Instalar no celular

- **Android:** abra no Chrome e toque em **Instalar app**. Se não aparecer, use o menu ⋮ → **Adicionar à tela inicial**.
- **iPhone:** abra no **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.

## Custos

O plano gratuito do Firebase (Spark) aguenta com folga o uso de uma família: 1 GB de dados, 50 mil leituras e 20 mil gravações por dia.
As fotos são reduzidas e guardadas no próprio banco, então não é preciso ativar o plano pago.
O GitHub Pages é gratuito.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html`, `style.css` | Página e visual |
| `app.js` | Telas, formulários, avisos e relatórios |
| `data.js` | Login, banco de dados, funcionamento sem internet e fotos |
| `config.js` | Configuração do Firebase (sem ela, o app abre em modo demonstração) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalação no celular e funcionamento sem internet |
| `firestore.rules` | Regras de segurança: só os e-mails da família acessam os dados |
