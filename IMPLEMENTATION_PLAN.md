# Plano de implementação

1. Auditar e preservar o estado anterior. Catalogar os VPK antes da conversão.
2. Verificar recursos e rigs em laboratório, começando pela AK. Medir movimento e disparos. Inspecionar agentes e mapa.
3. Integrar efeitos, áudio e regras compartilhadas. Verificar duas instâncias antes da aceitação de rede.
4. Validar HUD, custo de renderização e integridade de dist. Manter pendências no registro de progresso.
## Atualização de execução

Etapas 1 a 4 executadas com limitações de cobertura de dependências. Etapas 5 a 12 possuem laboratórios locais testados no Edge. A Glock-18 e a USP-S foram integradas após a entrega das partições 438 e 546. Etapas 13 a 18 foram integradas ao código anterior preservando Three.js, Cannon e WebSocket. Testes e aceitação discriminados em VALIDATION.md. Os itens em KNOWN_ISSUES.md impedem declarar paridade integral.
Próximas prioridades são os recursos ausentes dos agentes, sincronização de ação de terceira pessoa e validação de movimento remoto com latência artificial. Antes de ampliar o arsenal, validar os novos modelos, poses, carregadores e áudio isoladamente.
