# Arquitetura

- main.js coordena entrada, cena Three.js, editor, câmera, HUD e cliente WebSocket. O mundo e o viewmodel usam câmeras separadas com ajuste compartilhado.
- sim.cjs é a fonte comum de regras, movimento, armas, acertos e colisões. Passo de 1/60 s. aim-collision.json é a discretização física do mapa.
- agents.js combina animações dos agentes. local-hands.js liga os rigs às armas. blades.js aplica acabamentos. ragdoll.js usa Cannon.
- impacts.js e tracers.js desenham impactos e rastros. sound.js mistura áudio Web Audio.
- server.cjs é autoritativo nas salas. O cliente local executa a mesma simulação. O Worker publicado autentica Steam e troca o código por Firebase Custom Token; o cliente usa Firebase Auth/Firestore. O servidor valida Firebase ID tokens pelas chaves públicas do Firebase. As salas são efêmeras e exigem um backend Node persistente.
- model-source.js resolve URLs para assets locais, para a seleção pública em `/web-assets/` ou para o pacote offline. `online-assets.cjs` é a allowlist; `sync-online-assets.cjs` copia essa seleção de `data/assets-locais` para `web-assets/`. `build.cjs` publica somente a allowlist em `dist/site/web-assets`; `server.cjs` serve a pasta no modo hospedado. `offline-models.cjs` continua produzindo o pacote privado.
- Os arquivos *-test.cjs executam validações em Node e Edge. Não alterar editor.js manualmente.

Instalação com npm ci. Execute npm run build e npm start. Abra http://127.0.0.1:3080 em dois clientes. Criar uma sala exige login Steam; um visitante pode entrar com o código do amigo. A criação permite 5, 10, 13 ou 16 rounds. A partida permanece no jogo até o limite total de rounds; sair antes encerra por desistência. npm run dev ativa atualização local.

Armas com carregador vazio iniciam recarga automaticamente. Trocar de arma cancela a recarga parcial; com 90% do tempo decorrido, a munição é confirmada como cheia antes da troca.

## Publicação

- Netlify publica somente `dist/site`, incluindo apenas os assets da allowlist `online-assets.cjs`. Defina `CLUTCH_SERVER_URL` como a origem HTTPS do backend persistente.
- Render executa `node dist/server.cjs` como servidor de salas, com `FRONTEND_ORIGIN` e `FIREBASE_PROJECT_ID`. Não usa Firebase Admin nem credenciais privadas.
- A configuração web Firebase é pública e é empacotada no cliente. `firestore.rules` permite somente criar um perfil mínimo próprio; atualizações de perfis, rankings, resultados e estatísticas permanecem negadas ao cliente.
- `data/`, VPKs e o pacote completo `data/assets-locais` ficam excluídos do Git e do site publicado. `web-assets/` é a seleção pública intencional e rastreável, nunca o conteúdo integral do pacote privado. `dist` é gerado e não deve ser commitado.
## Ferramentas locais e módulos novos

- npm run catalog lê os índices VPK v2 da instalação e do Aim Map. O catálogo identifica os arquivos convertidos servidos localmente, incluindo substituições do cache visual. Os hashes se referem aos convertidos e o CRC ao conteúdo da entrada do VPK. As dependências transitivas são limitadas aos dados extraídos por conferir.cjs em inventario.json e dependencias.json.
- node assets-tool.cjs find ak47 vmdl_c busca pelo trecho do caminho e sufixo. node assets-tool.cjs convert scripts/weapons.vdata_c executa conversão seletiva no cache data/assets-locais/catalog. Consulte report.log quando houver erro. O cache usa CRC da entrada principal e hashes dos arquivos gerados. Revalidar dependências se o VPK mudar.
- node weapon-import.cjs gera weapon-stats.cjs a partir da versão local identificada pelo CRC. Na pasta data/assets-locais, node pack-poses.cjs converte clipes ausentes e registra as URLs. Se regenerar agentes pela rotina legada pack-agents.cjs, execute node repair-agents.cjs na raiz antes da catalogação. Faça backup dos convertidos antes de reprocessar.
- npm run lab abre o servidor de inspeção em http://127.0.0.1:3196 e usa 3197 para os modelos. Feche com Ctrl+C antes dos testes de laboratório. O visualizador só aceita URLs do catálogo e não entra em dist.
- Asset mostra modelo, escala, materiais, mapa de cor e dependências. Arraste para girar e use a roda para zoom. Selecione clipes compatíveis. Viewmodel testa as sete armas de fogo e os braços em ciclo. Movement e Weapon executam amostras do sim.cjs. Character inicia com SAS correndo. Map permite sobrepor caixas físicas e spawns. As caixas não incluem o plano de playerclip do teto.
- hud.js desenha o radar com colisores e posição local, placar, munição e equipamento. diagnostics.js soma os passes WebGL do mundo e das mãos. F3 alterna o painel. Tecla M abre os ajustes, incluindo Som, mira e desempenho. V alterna terceira pessoa.
- static-map.js agrupa índices de objetos estáticos compatíveis sem repetir buffers de vértices. Transparentes continuam separados. agents.js faz transições de pose conforme movimento, tipo da arma, postura e contato com o piso.
- O servidor envia snapshots a cada dois passos, limita mensagens e valida movimento. O cliente suaviza a posição remota. A autoridade dos disparos continua no servidor. A latência exibida é o tempo de ida e volta da mensagem de diagnóstico.
## Panorama e modos de disparo

A interface usa os templates convertidos pelo Source2Viewer a partir dos VPKs privados. Na pasta data/assets-locais, a extração foi executada com o seguinte comando.

    ./vrf/Source2Viewer-CLI.exe -i pak01_dir.vpk -o panorama-src -f 'panorama/layout/hud/,panorama/styles/hud/,panorama/styles/csgostyles.vcss_c' -e vcss_c,vxml_c -d -q

Depois execute python pack-hud.py na mesma pasta e npm run build na raiz. O conversor lê XML e métricas CSS de HudHealthAmmoCenter, HudWeaponSelection, HudTeamCounter, HudRadar e HudDeathNotice. Os hashes desses arquivos acompanham o JSON privado em arena/panorama.json. O pacote local deve ser regenerado junto com os modelos. O cliente instancia apenas os controles suportados, sem executar scripts dos VPKs. O JSON é servido somente localmente ou por importação do pacote privado.

A simulação decide o modo da Glock e o tempo até o primeiro tiro. O botão direito é enviado como evento único ao servidor. A fila da rajada é independente do contador de recoil e é cancelada na troca. O modo selecionado aparece no HUD e nos snapshots. A AWP tem dois níveis de zoom sem retículo central comum. Todas as outras armas mantêm o FOV normal.
