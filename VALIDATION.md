# Registro de validação

Referência anterior à revisão da engine em aim-preview.png. Freeplay entrou no Aim Map em Edge a 960 × 600. npm ls sem dependências ausentes. Dois erros HTTP e um aviso de textura no console exigem diagnóstico. A captura revelou emblema sem contraste. Critérios de aceite incluem dois clientes, testes da simulação, diagnóstico de recursos e desempenho medido em 1080p. Compilar não comprova fidelidade.
## Execução final em 22/12/2026

- npm run build e node deploy-test.cjs passaram. Pacote isolado e sala com origem HTTPS verificados.
- npm test passou após corrigir a inicialização do módulo HUD e isolar a imortalidade da dispersão de disparos contínuos. Inclui timing-test, physics-test, keyboard-test, duel-test, arsenal-test e net-test. Duas páginas reais do Edge validaram entrada, eliminação, troca de rodada e recarga. Separadamente, dois clientes WebSocket terminaram 5 a 0 no Aim Map, receberam o mesmo placar, desconectaram e abriram nova sala.
- A AK disparou dez vezes no primeiro segundo. A simulação produziu resultados equivalentes em agendas sintéticas de 30, 60, 75, 120, 144 e 240 Hz. Isso não mede tempos reais de GPU. O acerto de torso de 36 pontos contra colete inteiro retirou 28 de vida e 8 de colete. Movimento com AK de 5,461 m/s, pulo de 1,343 m, contramovimento até menos de 0,5 m/s em 100 ms no cenário de laboratório. As duas rampas foram percorridas nos dois sentidos. Rodada nova restaura munição.
- node lab-test.cjs passou com as seis telas no Edge. O teste confere visibilidade da área correta e erros do navegador. Character associou 128 trilhas no clipe de corrida. O teste de Asset exibiu três materiais e sete ossos para a AK. Capturas verificadas em lab-Asset.png, lab-Viewmodel.png, lab-Character.png, lab-Map.png, lab-collision.png, lab-Movement.png e lab-Weapon.png.
- node aim-test.cjs --poses verificou a entrada em terceira pessoa com capturas agent-standing.png, agent-duck.png e agent-jump.png. A inspeção visual confirmou a mudança de pose. Não atesta todos os alinhamentos das hitboxes.
- node aim-test.cjs --bench --settings passou sem erro HTTP, JS ou de console no cenário. O teste altera volume, escala de renderização, sombras e tamanho da mira. Conferiu o buffer a 75% após o menu. As imagens hud-ak.png, ak-disparo.png, ak-recarga.png, ak-inspecao.png, hud-debug.png, hud-custom.png e kill.png registram as etapas. Inspeção visual da cena, sem referência externa sincronizada.
- Edge headless com ANGLE D3D11 identificou AMD Radeon RX 6600. Aim Map, Freeplay, AK parada no spawn, 1920 × 1080, sombras padrão. benchmark.json registra 413 quadros em cerca de 5,5 s, média 74,97 FPS, 13,34 ms por quadro e p95 de 13,60 ms. O painel registrou 128 chamadas, 461.018 triângulos, 83 geometrias, 148 texturas e 122 MiB de heap JavaScript. O heap não mede VRAM. benchmark-before.json registrou 932 chamadas, mesmos triângulos e média de 74,97 FPS antes do agrupamento. A medição não cobre batalha, outras GPUs ou estabilidade prolongada.
- npm run catalog registrou 145.466 chaves únicas, 149 convertidos e 148 origens com CRC conferido. A leitura estrutural de GLB não equivale a teste de decodificação de toda imagem ou áudio.
## Glock-18 e USP-S

node pistols-test.cjs passou no Edge. No Mirante, o teste pegou cada pistola no chão, verificou a baixa de uma bala, aguardou recarga completa e capturou inspeção e terceira pessoa. Capacidades observadas de 20 e 12. Evidências em Glock-18-idle.png, Glock-18-reload.png, Glock-18-inspect.png, Glock-18-world.png e equivalentes USP-S. node lab-test.cjs Viewmodel passou com as duas opções, registradas em lab-Glock-18.png e lab-USP-S.png. As capturas foram inspecionadas. O teste de simulação confere 14 armas e a seleção por ângulo nas quatro arenas. node deploy-test.cjs passou. O manifesto privado foi regenerado. Não há validação de equivalência quadro a quadro.
npm test passou após a atualização do arsenal, incluindo o encerramento da partida em 5 a 0 e a limpeza da sala após desconexão.

## Preparação inicial (autenticação substituída pela integração Worker abaixo)

- Os testes e o fluxo Steam descritos nesta seção pertencem à implementação anterior com HMAC/Firebase Admin e não validam a integração atual; consulte a seção seguinte.
- O build de site isolado e a permanência das salas autenticadas foram validados naquela versão. `dist/site` continua restrito a HTML, CSS, JS, configuração e licenças.
- Build de Netlify com `NETLIFY=true` e URL HTTPS de exemplo injetou corretamente o backend em `config.js`. O build padrão posterior e o teste de deploy isolado também passaram.
- `npm audit` reportou zero vulnerabilidades naquela versão após atualizar Firebase Admin.
- Uma execução inicial de deploy detectou a chamada incompleta do helper CORS; a suíte Edge depois identificou os ajustes necessários para token no teste visual e uma asserção de forfeit mal desestruturada. Os três pontos foram corrigidos antes da execução final aprovada.
- A integração externa real com Steam e Firestore não foi executada naquela versão.
- O pacote local de modelos continuou sendo importado pelo jogador e deliberadamente não foi publicado.

## Login pelo Worker Cloudflare e Firebase Auth

- Node 24.22.1. `npm run build`, `npm test` e `node deploy-test.cjs` passaram após atualizar Firebase Web SDK para 13.5.1. `npm audit` passou sem vulnerabilidades; a auditoria anterior identificou 4 alertas altos na árvore Firebase 12, corrigidos pela atualização.
- Edge executou o teste visual do jogo e validou o botão Steam: verifier de 32 bytes armazenado em sessionStorage, challenge SHA-256 enviado ao `/login`, e retorno de navegação sem simular uma sessão autenticada. O teste unitário também verificou remoção do `steam_code`, preservação dos outros fragmentos e correspondência exata do challenge.
- Testes locais validaram assinaturas RS256 com chave efêmera exclusiva de teste, `aud`, `iss`, SteamID64, expiração e rejeição de assinatura alterada. Testes WebSocket criaram e finalizaram salas com tokens Firebase de teste; esses tokens não são credenciais de produção.
- O servidor só aceita o endpoint de certificados local de teste quando `NODE_ENV=test`; no ambiente normal usa exclusivamente os certificados públicos oficiais do Firebase.
- O teste de deploy confirmou o pacote Netlify enxuto e sala em duas conexões com validação Firebase. VPKs e pacote privado não foram incluídos.
- Uma primeira execução da suíte parou porque `keyboard-test.cjs` clicava no botão de entrada enquanto o carregamento ainda o mantinha desabilitado. O teste passou a aguardar o estado habilitado; a suíte completa passou na reexecução.
- Não houve chamada real ao Worker, login Steam, troca de código ou Firestore remoto. As regras `firestore.rules` precisam ser publicadas no projeto `clutch-score`; validar a conta real após o deploy permanece pendente.
- Aproximações/limites: o perfil mínimo contém apenas SteamID64 e timestamp de criação; nome/avatar Steam não são importados. O servidor consulta certificados públicos Firebase e não mantém sessão de longa duração própria.
- O pacote local de modelos continua sendo importado pelo jogador e deliberadamente não é publicado. As salas continuam em memória e não têm reconexão após queda do processo.
## Testes de modos de disparo e da interface Panorama

- node firemode-test.cjs verificou o bloqueio de disparos antes do fim do saque em todas as armas de fogo, a troca, o cancelamento de rajada e o limite da munição em carregadores com 1, 2, 3 e 20 balas.
- node net-fire-test.cjs conferiu a Glock no servidor e nos snapshots. A munição mudou de 20 para 17 e de 17 para 16 após voltar ao modo individual.
- node pistols-test.cjs confirmou a seleção com o botão direito e capturou glock-burst.png. node view-test.cjs verificou no Edge que o zoom da AK é zero durante a partida e os ajustes, além do ciclo de luneta da AWP e da ausência de mira comum com ela fechada. Capturas inspecionadas em awp-sem-mira.png, awp-scope.png e awp-zoom2.png.
- A interface usa nós de cinco layouts e métricas de cinco arquivos CSS da extração local. Inspeção de duel.png, freeplay.png e kill.png. O teste de visão espera a liberação do ponteiro e encerra a tela cheia pelo navegador se ele ainda estiver nesse modo depois do Esc. Esse teste não comprova saída automática da tela cheia em todos os navegadores.
- O primeiro teste de sala completa excedeu 20 s. O servidor passou a acumular o tempo transcorrido em passos de 60 Hz, com no máximo seis passos por atualização. A tolerância do teste de partida completa foi ampliada para 40 s.
Após a correção do temporizador, npm test passou, incluindo o duelo até 5 a 0, desconexão e abertura de nova sala. O build isolado também passou em node deploy-test.cjs.

## Assets públicos selecionados

Allowlist: 159 arquivos, 216.619.463 bytes copiados para `web-assets/`; a comparação recursiva encontrou correspondência exata com `online-assets.cjs`, sem itens extras ou ausentes. A sincronização remove espaços em branco no fim das linhas de SVG/VPCF, sem mudar o conteúdo renderizado ou interpretado. O maior arquivo é `ctm_sas.glb`, com 34.296.204 bytes. `npm run build`, `npm test` e `node deploy-test.cjs` passaram; o teste de deploy confirmou a listagem exata dos assets e uma resposta HTTP 200 para SVG com 404 para item ausente. Em Edge, o site compilado rodou sob um host HTTPS simulado até o estado de armas carregadas: 112 URLs públicas únicas, zero caminhos privados, seletor de pacote oculto e nenhum erro JavaScript. No domínio Netlify, Edge confirmou o novo editor e seletor offline oculto, e `GET /web-assets/local/ak47.svg` respondeu 200. Imediatamente após o push, o deploy ainda estava propagando (página antiga e 404); a verificação posterior confirmou a publicação. O teste live bloqueou downloads do restante dos assets para evitar transferir o pacote completo durante a checagem.

## Acesso visitante e recarga

`npm run build`, `npm test` e `node deploy-test.cjs` passaram após liberar entrada de convidados e adicionar recarga automática. `net-test.cjs` confirma que criar sem token falha e entrar em sala com código sem token inicia o duelo; a UI mantém “Criar sala” desabilitado e “Entrar” habilitado para visitante. Os testes de simulação confirmam recarga automática ao esvaziar, cancelamento abaixo de 90% do tempo e carregador cheio quando a troca ocorre após esse limite. A suíte também detectou e ajustou a expectativa anterior para uma arma vazia: ao voltar para ela, a recarga automática agora é esperada.

`node arsenal-test.cjs` passou no Edge: os dez GLBs selecionados (cinco armas e cinco carregadores) têm mapas de cor base PBR incorporados em WebP, sem dependências de imagem externa. O carregador Three.js renderizou AK-47, M4A4, M4A1-S, AWP e Desert Eagle no viewmodel, sem erros JavaScript; as capturas também mostram os modelos no chão. As texturas são reduzidas a no máximo 2048 px e qualidade WebP 90. Os dez modelos somam 51.408.232 bytes e a allowlist completa 216.619.463 bytes. Os VPKs originais não foram alterados nem incluídos em `dist`. O jogo ainda não oferece skins alternativas selecionáveis para armas de fogo.
