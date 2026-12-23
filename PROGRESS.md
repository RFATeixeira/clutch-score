# Progresso

Checkpoint em data/checkpoints/pre-engine. Para recuperar, copie os fontes desse diretório à raiz e assets.json para data/assets-locais após preservar as mudanças recentes. Refaça o build. Nenhum VPK foi alterado.

Auditoria inicial concluída. Próxima etapa de trabalho em indexação, dependências e diagnóstico local.
## Entrega local de 22/12/2026

O índice e a catalogação foram executados. O cache de conversão está em data/assets-locais/catalog. Os seis laboratórios foram implementados. A integração atual inclui HUD modular, radar, colete, parâmetros de armamento extraídos, 12 clipes adicionais de agentes, correção de mapas de textura inválidos, atenuação de disparos, ajustes audiovisuais, telemetria F3, limite de entrada de rede e agrupamento de geometria do Aim Map. Nenhuma publicação foi feita.
A validação principal passou. Consultar VALIDATION.md para evidências, ARCHITECTURE.md para comandos e KNOWN_ISSUES.md para pendências. Checkpoint de fontes em data/checkpoints/engine-tested. O checkpoint anterior inclui os dois GLBs de agentes antes da reparação. Ao restaurar, usar o manifesto correspondente em data/assets-locais/assets.json e os scripts de conversão no diretório privado, preservando os originais. Forçar nova geração do pacote privado atualizando o horário de modificação de offline-models.cjs antes do build.

Para o multiplayer, medir a defasagem de pose em simulação de latência e implementar reconciliação antes de alegar prontidão competitiva.
## Integração das pistolas

Os dois bloqueios de conversão foram resolvidos. Os modelos, carregadores, ícones, clipes e amostras de áudio da Glock-18 e da USP-S fazem parte do pacote local. Os sete tipos de arma de fogo estão no chão para cada jogador e no seletor do laboratório Viewmodel. A Desert Eagle continua equipada no início. O catálogo passou a 173 registros, com 172 origens verificadas por CRC. Checkpoint anterior em data/checkpoints/pre-pistols. A suíte específica é node pistols-test.cjs. Para jogar em outra máquina, renovar o pacote privado local de modelos.
## Saque, rajada e Panorama

A extração encontrou os VPKs 541 e 514 e gerou 79 arquivos XML e CSS. A versão do HUD é a adaptação de cinco painéis documentada em ARCHITECTURE.md. Use o pacote local de modelos regenerado. O carregamento exige panorama.json. O catálogo agora registra 184 arquivos, dos quais 182 estão associados diretamente a entradas VPK. O JSON do Panorama agrega dez arquivos com hashes próprios. O checkpoint anterior está em data/checkpoints/pre-firemode.
Os dados importados governam o tempo de saque e as capacidades de zoom e rajada. O botão direito alterna o modo da Glock e a luneta da AWP. O servidor aceita um evento de troca de modo por clique e mantém a contagem de balas. As diferenças de renderização do Panorama e as partes ainda ausentes estão em KNOWN_ISSUES.md.

## Publicação web e contas

O cliente estático fica em `dist/site`; `netlify.toml` publica somente esse diretório. O Worker Cloudflare já existente é o único backend de autenticação. O cliente usa PKCE, Firebase Auth e Firestore; o servidor de salas valida Firebase ID tokens por certificados públicos, sem Firebase Admin ou segredo de serviço.

Criar uma sala exige Steam/Firebase ID token; visitante pode entrar em uma sala existente pelo código sem token. As salas têm pré-sala com 5, 10, 13 ou 16 rounds e ficam numa tela de espera até o segundo jogador entrar. O servidor controla o total de rounds e o fim de partida; Esc não devolve um jogador de uma sala ativa ao lobby, e desconexão durante jogo conta como desistência para o adversário.

Integração implementada nos fontes. Antes de declarar o deploy real validado, publicar `firestore.rules`, atualizar o servidor de salas com `FRONTEND_ORIGIN` e `FIREBASE_PROJECT_ID`, configurar `CLUTCH_SERVER_URL` na Netlify e testar o fluxo com uma conta Steam real. Não foi feita chamada ao Worker nem login real neste ambiente.

Verificação local em Node 24.22.1: `npm run build`, `npm test` e `node deploy-test.cjs` passaram. A auditoria inicial sinalizou quatro vulnerabilidades altas na árvore do Firebase SDK 12; atualizado para Firebase 13.5.1 e nova auditoria passou sem vulnerabilidades. A primeira suíte teve um timeout transitório de carregamento em `keyboard-test.cjs`; o teste agora aguarda a habilitação do botão e a reexecução passou. Ver [VALIDATION.md](./VALIDATION.md).

## Assets públicos selecionados

`online-assets.cjs` define a seleção necessária ao jogo hospedado. `sync-online-assets.cjs` copia somente esses caminhos de `data/assets-locais` para `web-assets/`; o build inclui a allowlist em `dist/site/web-assets` sem publicar o pacote completo. O cliente resolve modelos, sons, partículas e texturas para a pasta pública, e o servidor Node a serve em `/web-assets/`. A seleção medida contém 159 arquivos (216.619.463 bytes). `npm run build`, `npm test` e `node deploy-test.cjs` passaram; Edge carregou o jogo compilado em host HTTPS simulado, com 112 assets públicos únicos, nenhum caminho privado e nenhum erro JavaScript. Após o push, Edge confirmou no domínio Netlify o editor atualizado e o seletor offline oculto; o SVG público respondeu com sucesso.

## Visitantes e recarga

Visitantes agora entram em salas existentes somente com o código; o servidor exige identidade Steam para criá-las. Armas com carregador vazio iniciam recarga automática. Trocar interrompe uma recarga parcial, mas, após 90% do tempo, confirma o carregador cheio. `firemode-test.cjs`, `keyboard-test.cjs`, `net-test.cjs` e `duel-test.cjs` cobrem essas regras.

A falha das skins-base foi reproduzida na origem dos assets: os GLBs exportados apontavam para PNGs externos que não faziam parte da allowlist pública. `assets-tool.cjs` agora incorpora mapas PBR em WebP (até 2048 px, qualidade 90) e declara `EXT_texture_webp`. Foram atualizados os modelos e carregadores de AK-47, AWP, Desert Eagle, M4A1-S e M4A4; os VPKs originais permanecem intactos. `arsenal-test.cjs` valida os dez GLBs e o Edge renderizou os materiais no jogo sem erros JavaScript. Isso corrige as skins padrão; o jogo ainda não oferece skins alternativas selecionáveis para armas de fogo.
