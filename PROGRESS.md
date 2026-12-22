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

O cliente estático agora é gerado separadamente em `dist/site`; `netlify.toml` publica somente esse diretório. `render.yaml` mantém o backend Node/WebSocket separado, com Steam OpenID e persistência de contas via Firebase Admin/Firestore. O Firebase Admin foi atualizado e o audit de dependências de produção passou sem alertas.

As salas exigem token Steam, têm pré-sala com 5, 10, 13 ou 16 rounds e ficam numa tela de espera até o segundo jogador entrar. O servidor controla o total de rounds e o fim de partida; Esc não devolve um jogador de uma sala ativa ao lobby, e desconexão durante jogo conta como desistência para o adversário.

Testes locais de build, pacote isolado, simulação e dois clientes Edge passaram. Para publicar: configure `FIREBASE_SERVICE_ACCOUNT` e `PUBLIC_ORIGIN` no Render, então `CLUTCH_SERVER_URL` na Netlify. O pacote web de configuração Firebase recebido não contém a chave privada necessária ao servidor. Nenhum segredo foi adicionado ao código. As contas reais Steam/Firestore ainda aguardam a configuração desses segredos.
