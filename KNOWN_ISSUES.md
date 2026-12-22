# Auditoria e limites

- Funcional e validado antes do novo HUD — treino, movimento básico, rodadas, armas atuais e sala com dois clientes nos testes anteriores.
- Funcional com aproximações — colisões de rampas, altura, dispersão, recoil, hitboxes por zona, penetração, luz direta, materiais, áudio e ragdoll.
- Parcial — animações de personagem, tradução de materiais, cache, HUD, separação de módulos em main.js e sim.cjs. O carregamento inicial inclui o mapa e o pacote offline usa base64. Alto custo potencial de memória. As sombras e os muitos objetos do mapa exigem medição.
- Incorreto na referência inicial — filtro do emblema e espaçamento dos números de munição.
- Ausentes na referência — laboratórios independentes, reconexão de sala, compensação de latência, colete e instrumentação detalhada.
- Dependência incompleta — faltam partições como pak01_471, 463 e 491. Não presumir disponibilidade de todos os SVG, scripts, texturas ou animações. Existem cópias de partições com sufixo copy. Nenhuma deve ser apagada automaticamente.
## Situação após a integração

Foram corrigidos o emblema, a transição de recarga, a compressão vertical artificial do agente agachado e o erro de decodificação PNG. Oito referências de textura ausentes dos agentes estão discriminadas em missingTextures. O empacotador antigo usava PNG inválido para essas ausências. A reparação elimina referências de material sem mapa disponível e preserva o registro. Não há recuperação de pixels ausentes.
As partições 438 e 546 foram adicionadas. Glock-18 e USP-S estão habilitadas. A Glock usa tiro individual ou rajada de três disparos selecionada com o botão direito. A USP-S usa as animações compartilhadas de pistola e saque com silenciador fixo. Não há origem exata confirmada para sparks_seq4.png. O catálogo correto descreve validação de estrutura ou hash, sem atestar fidelidade visual de cada item. Os dois caminhos ausentes da AK são um mapa normal padrão e um recurso vgcxdata.
A iluminação não reproduz lightmaps nem céu da Source 2. O chão de areia é nivelado e as rampas são discretizadas. Não há reconstrução integral das partículas. Os materiais preservados não têm todos os mapas originais. Agentes ainda não usam todos os clipes de ação e direção. Os acertos por zona não são hitboxes por osso. O radar indica apenas o jogador local.
Continuam pendentes reconexão com retomada, predição e reconciliação de movimento, compensação histórica de latência, LOD e carregamento sob demanda do mapa. A sala encerra quando alguém desconecta; se a partida estava ativa, o servidor registra desistência e mostra o resultado ao jogador restante. O treino mantém relógio crescente. O duelo online usa total fixo de 5, 10, 13 ou 16 rounds, sem limite de tempo por round. O áudio do pacote offline pode usar síntese. Os novos clipes exigem o pacote privado atualizado.
Os gráficos dos laboratórios têm cenários predefinidos. O teste com a câmera parada não constitui medição de partida completa. Ainda não há comparação lado a lado com referência visual do CS2, ensaio prolongado de memória nem comprovação de 120 FPS.

## Publicação Netlify e autenticação

- O cliente implementa o contrato do Worker publicado e a validação local cobre PKCE, limpeza do fragmento e Firebase ID tokens assinados por chave efêmera de teste. A troca real Steam/Worker/Firebase ainda precisa ser verificada após o deploy; nenhuma chamada foi feita ao Worker neste ambiente.
- Publique `firestore.rules` no projeto `clutch-score`. Até as regras serem publicadas, o login Firebase pode funcionar, mas o perfil Firestore pode falhar. As regras deixam leituras/escritas sensíveis negadas por padrão e nunca permitem gravações do cliente em rankings, resultados ou estatísticas.
- O servidor de partidas busca certificados públicos do Firebase. Se o endpoint de certificados estiver indisponível e não houver chave válida em cache, a validação de novas conexões falha explicitamente até o serviço voltar.
- O site publicado contém somente os arquivos selecionados na allowlist `online-assets.cjs`; o pacote completo, VPKs e `data/assets-locais` permanecem privados. A primeira sessão pode transferir aproximadamente 186 MB de assets, pois o carregamento sob demanda ainda não foi implementado. O tempo e o tráfego variam conforme dispositivo e conexão.
- O servidor de salas é uma instância com salas em memória. Reinício ou suspensão encerra partidas, e não há retomada/reconexão. Um plano de hospedagem gratuito pode suspender o processo quando ocioso.
## HUD após as partições 541 e 514

A estrutura dos cinco painéis e medidas foram extraídas dos arquivos do Panorama. Não há execução do runtime Panorama no navegador. Tipografia, gradientes, animações, efeitos e disposição responsiva são adaptações. A arena usa radar de colisões, placar X1 e tempo crescente. O valor secundário é capacidade do carregador, pois o jogo não limita as reservas. Os recursos ammo_burst, ammo_fullauto e alguns ícones de reserva não estão presentes nas partes 471, 491 e 463 ausentes. Os ícones bullet_burst_on, bullet_burst_off e bullet_auto disponíveis no pacote são usados para os modos.
