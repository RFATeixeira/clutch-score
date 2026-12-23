# Clutch Score

Arena 3D com Three.js, simulação compartilhada entre cliente e servidor e salas WebSocket. Use Node.js 22 ou superior. A versão testada foi a 24.

## Desenvolvimento

Na primeira execução em uma pasta nova, instale as dependências com `npm ci`. Depois, execute na raiz do projeto

```sh
npm run dev
```

Abra [o jogo local](http://127.0.0.1:3080). Em PowerShell, se a execução de scripts estiver bloqueada, use `npm.cmd run dev`.

O navegador recarrega após mudanças no cliente, no HTML e no CSS. Alterar o servidor ou a simulação reinicia o processo e encerra as salas em memória. Encerre com Ctrl+C. Edite `main.js`, `sim.cjs` e os demais arquivos de origem. O build gera `editor.js`.

Para configurar porta, endereço ou chave de administração, copie `.env.example` para `.env` e reinicie. Sem `ADMIN_KEY`, o modo de desenvolvimento imprime uma chave temporária no terminal. Na rede local, use `Iniciar-LAN.cmd` após o build.

## Testes

- `npm test` testa simulação, interface e multiplayer em duas janelas do Edge. Requer o Microsoft Edge instalado.
- `npm run test:deploy` compila e testa o servidor empacotado sem depender de uma instalação de módulos na pasta de destino.
- `npm run assets:web:sync` atualiza a seleção pública de assets a partir do pacote local autorizado.

## Produção

```sh
npm ci --include=dev
npm run build
node dist/server.cjs
```

O build também atualiza a versão offline na raiz. O comando `npm start` na raiz usa o servidor local e o último cliente compilado. Para conferir o mesmo pacote que irá para produção, rode `node dist/server.cjs` ou execute `npm start` dentro de `dist`.

### GitHub, Netlify, Render, Steam e Firebase

A Netlify publica somente `dist/site` (HTML, CSS, cliente compilado, configuração, licenças e a seleção allowlisted em `web-assets/`); testes, ferramentas, servidor, pacote privado e dados locais ficam fora do site. O WebSocket e a simulação autoritativa precisam de um processo Node persistente, por isso o servidor de salas acompanha o blueprint `render.yaml`. A autenticação Steam continua no Worker já publicado, sem outro backend de autenticação. As salas existem em memória e terminam se o processo reiniciar. Configure uma única instância do servidor de salas.

1. Use o projeto Firebase `clutch-score`, habilite Authentication e Firestore, e publique as regras de `firestore.rules`. Nenhuma chave de conta de serviço é necessária. O login oficial Steam e o endpoint de troca permanecem no Worker `steam-auth.r-teixeira.workers.dev`.
2. No Render, crie/atualize o servidor de salas pelo blueprint. `FRONTEND_ORIGIN` deve corresponder exatamente ao domínio Netlify; `FIREBASE_PROJECT_ID` é `clutch-score`. Não configure `FIREBASE_SERVICE_ACCOUNT`, `SESSION_SECRET` nem um segundo fluxo Steam.
3. Na Netlify, use o `netlify.toml` e defina `CLUTCH_SERVER_URL` como a origem HTTPS do servidor de salas, sem barra final; o build recusa publicar se essa URL estiver ausente.
4. O botão Steam gera PKCE no navegador, encaminha ao Worker e troca `steam_code` por Firebase Custom Token. O UID autenticado precisa corresponder ao SteamID64 em string. O servidor de salas valida o Firebase ID token com certificados públicos. O Firestore cria apenas `players/{SteamID64}` quando ausente, sem sobrescrever dados existentes; o cliente não pode gravar rankings, resultados ou estatísticas.
5. Se mudar o domínio do site, atualize `FRONTEND_ORIGIN` no servidor de salas e a URL de retorno configurada no Worker. Se mudar o domínio do servidor de salas, atualize `CLUTCH_SERVER_URL` na Netlify.

O Node deve ser 22 ou superior (o deploy usa Node 24). O servidor escuta em `PORT`, aceita HTTP e WebSocket na mesma porta e expõe `GET /healthz`. `FRONTEND_ORIGIN` é a origem permitida para o navegador. `ADMIN_KEY` é opcional e habilita o editor de mapas.

O jogo hospedado carrega os modelos, animações, ícones, sons, texturas e efeitos usados a partir de `web-assets/`. Essa pasta contém apenas a allowlist mantida em `online-assets.cjs`, sincronizada de `data/assets-locais` pelo comando acima. Os VPKs e o pacote privado completo continuam fora do Git e de `dist/site`; não inclua arquivos `.env` nem chaves de serviço.

Visitantes podem entrar em uma sala de amigo informando o código, sem login Steam. Somente criar a sala exige uma sessão Steam válida; o servidor continua validando tokens quando o jogador autenticado os envia.

## Recursos locais e controles

Para usar os modelos e sons fornecidos em `data/assets-locais`, execute `npm.cmd run dev` na raiz e entre em http://127.0.0.1:3080. O servidor disponibiliza os arquivos privados somente para o navegador do próprio computador.

O comando `npm.cmd run build` gera `data/assets-locais/offline-models.js` quando as fontes locais estão disponíveis. O HTML aberto diretamente na raiz pode carregá-lo automaticamente. A versão hospedada não pede esse arquivo: usa a seleção pública copiada para `dist/site/web-assets`. O pacote completo e o modo de importação continuam disponíveis apenas para uso local. O servidor Node também serve a seleção por `/web-assets/`.

Pressione **M** na partida para abrir **Ajustes**. Na aba **Facas**, escolha Karambit, Butterfly ou Baioneta e um acabamento. A seleção aparece na prévia e fica salva no navegador. Pressione **3** para sacar a faca durante a partida.

Na aba **Mira e visão**, arraste sobre a arena com o botão esquerdo para testar a sensibilidade normal ou com o direito para testar a mira com zoom. Pressione M de novo ou clique em **Voltar ao jogo** para retomar a câmera anterior. O treino e a partida contra o bot pausam durante os ajustes. O duelo online continua.

O **FOV geral** vai de 50° a 110° e começa em 74°. Ele controla a perspectiva do cenário, das mãos e da arma. Ajuste a distância, a posição lateral e a altura em centímetros. O cano acompanha o ponto da mira enquanto você reposiciona as mãos. Todas as mudanças ficam salvas no navegador. Use `[` e `]` para ajustes rápidos de sensibilidade.

Com a AWP, clique com o botão direito para abrir a luneta. O segundo clique aumenta o zoom e o terceiro fecha a luneta. Um disparo também fecha a luneta. Para as outras armas de fogo, segure o botão direito para aproximar a mira.

Trocar de arma durante uma recarga interrompe a ação e preserva a munição anterior. Pressione R para começar outra recarga. Se o carregador estiver vazio, tentar disparar também inicia uma nova recarga.

Os modelos SAS e Phoenix usam animações de rifle, pistola e faca em repouso e corrida. Na queda, a física movimenta o esqueleto do personagem a partir da última pose animada. Partes sem textura usam cores de apoio. Os sons locais cobrem disparos das cinco armas do CS2, golpe de faca, passos e parte das ações de saque e recarga. Os efeitos sintetizados cobrem as ações restantes e o período de carregamento.


A Desert Eagle e a faca formam o equipamento inicial. Cada lado recebe AK-47, M4A4, M4A1-S, AWP e Desert Eagle no piso. Pressione E para pegar e V para alternar a câmera. No servidor local, os modelos do chão e da terceira pessoa usam a geometria dos arquivos GLB fornecidos.

O renderizador lê as definições locais de rastro VPCF de pistola, fuzil e sniper e usa as texturas spark e sparks (sequência 4). A adaptação cobre o movimento, a cor, as duas camadas de rastro e o desvanecimento. Efeitos secundários específicos da Source 2, como a fumaça da AWP, ficam de fora. Sem os arquivos, os rastros ficam desativados.

Os impactos usam amostras de concreto, madeira, metal ou corpo. O som de acerto na cabeça acompanha o capacete do SAS e a balaclava do Phoenix. Essa escolha é sonora e não altera o dano.

Execute `node local-assets-test.cjs` com os recursos locais para validar os modelos, o áudio e as duas camadas dos rastros em primeira e terceira pessoa. Execute `node view-test.cjs` para verificar os ajustes de câmera e sensibilidade dentro da partida.
