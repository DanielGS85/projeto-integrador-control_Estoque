# Como abrir o app no celular com o Expo Go

O projeto **roda no computador**. O celular só **abre o app** pelo Expo Go, lendo um QR code. Não se instala nada do projeto no celular.

```
[ PC: roda o projeto ]  --- mesma rede Wi-Fi --->  [ Celular: Expo Go abre o app ]
```

## 1. No celular: instalar o Expo Go

O projeto usa o **Expo SDK 54**, e o Expo Go precisa ser compatível com ele.

- **Android:** instale o **Expo Go** pela Play Store. Se, ao abrir o app, aparecer um aviso de versão incompatível, desinstale e baixe o Expo Go do **SDK 54** em https://expo.dev/go.
- **iPhone:** instale o **Expo Go** pela App Store.

## 2. No PC: ligar o projeto

No VS Code, abra o terminal (**Terminal → New Terminal**) e digite:

```
cd mobile
npx expo start
```

Espere aparecer um **QR code** no terminal. Deixe o terminal aberto: se fechar, o app para no celular.

> Primeira vez no PC? Antes, rode `npm install` dentro da pasta `mobile` (só uma vez).

## 3. No celular: abrir o app

1. Ligue o celular **no mesmo Wi-Fi do PC**.
2. **Android:** abra o Expo Go e toque em **Scan QR code**. **iPhone:** aponte a **câmera** para o QR code e toque no link que aparecer.
3. Espere carregar (a primeira vez demora um pouco).
4. Quando o app pedir a câmera, toque em **Permitir**.

Pronto: o Kemia Estoque abre no celular.

## Se não abrir

| Problema | O que fazer |
|---|---|
| Fica carregando e não abre | O celular e o PC não estão no mesmo Wi-Fi, ou a rede bloqueia. Ligue o PC no **roteador do celular** e leia o QR code de novo |
| A rede da escola não deixa conectar | Rode `npx expo start --tunnel` (na primeira vez, se pedir para instalar um complemento, responda **Y**) |
| `ngrok tunnel took too long to connect` | O ngrok não conseguiu estabelecer o túnel. Pare com **Ctrl+C**, desligue temporariamente a VPN e tente novamente. Se persistir, teste outra conexão à internet, como um hotspot; a rede atual pode estar bloqueando o ngrok. |
| "Incompatible with this version of Expo Go" | O Expo Go não é do SDK 54. Veja o passo 1 |
| `npm error could not determine executable to run` após `npm exec eas login` | Esse comando tenta executar o pacote `eas`, que não é o EAS CLI. Para abrir no Expo Go, entre em `mobile` e rode `npm run start` (no PowerShell, use `npm.cmd run start`); não precisa fazer login no EAS. |
| Mudou o código e o celular não atualizou | No Expo Go, sacuda o celular e toque em **Reload** |

## Para testar

- Os 20 produtos já vêm cadastrados. Imprima as etiquetas em `docs/etiquetas-produtos.html` ou aponte a câmera para a tela do PC.
- Para voltar os dados ao início, use **Suporte → Resetar sistema**.
