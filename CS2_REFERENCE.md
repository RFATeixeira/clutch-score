# Referências e unidades

Dados locais de referência em data/assets-locais. O índice pak01_dir.vpk descreve caminhos, partições e CRC. conferir.cjs lê referências RERL. Source2Viewer-CLI extrai arquivos selecionados. O pacote 3084291314 contém maps/aim_map.vpk. aim/phys.txt contém o bloco PHYS. Conversão usada no projeto de 0,0254 m por unidade, Y vertical no navegador. Colisores amostrados a cada quatro unidades. Não há comprovação de autoria do mapa.

A simulação usa gravidade de 17 m/s², impulso de 6,9 m/s, passo de 60 Hz e AK com 30 tiros e intervalo nominal de 0,1 s. São parâmetros do projeto. Não há medição comparativa contra o motor original. O temporizador exibe tempo decorrido. Não há subtick.
## Dados locais verificados

scripts/weapons.vdata_c em pak01_502.vpk foi convertido por VRF. O importador lê m_iMaxClip1, m_flCycleTime, m_flMaxSpeed, m_nDamage, m_flHeadshotMultiplier, m_flArmorRatio, m_flSpread e coeficientes m_flInaccuracy. Para a AK, 215 unidades/s correspondem a 5,461 m/s. A leitura de parâmetros não recupera o código do motor.
O raio aleatório usa distribuição em disco. Combinação de coeficientes, dissipação do calor, tempo de recarga, recuperação, colete no torso sem capacete e multiplicador das pernas são aproximações. A câmera não reproduz um sistema subtick. A caminhada usa clipes direcionais para frente e pesos interpolados. Sons remotos de disparo usam PannerNode relativo ao ouvinte. As demais fontes conservam a mixagem existente.
## Pistolas após a inclusão das partições 438 e 546

Os modelos e carregadores foram convertidos com materiais. Os arquivos de trabalho permanecem em data/assets-locais/catalog. pack-pistols.cjs na pasta privada empacota GLBs incorporando as texturas e registra SVG, WAV e clipes no manifesto. O parâmetro --extract refaz a extração de carregadores, clipes e mídia. A versão atual usa cópias .web.png com resolução máxima de 1024 px. Os arquivos de origem foram preservados. Para os modelos principais as entradas são weapons/models/glock18/weapon_pist_glock18.vmdl_c e weapons/models/usp_silencer/weapon_pist_usp_silencer.vmdl_c.

A Glock usa magazine e clipes pistol_glock18. A USP-S usa clip e clipes _default_pistol, com draw_silenced_pistol. O modo de disparo da Glock usa o primeiro valor de m_flCycleTime. A cadência, capacidade e parâmetros de dano vêm de weapons.vdata. A recuperação e o impulso visual das duas pistolas são aproximações do projeto.
## Saque e rajada

weapon-import.cjs agora importa m_flDeployDuration, m_nZoomLevels, m_bHasBurstMode, m_flCycleTimeWhenInBurstMode e m_flTimeBetweenBurstShots de scripts/weapons.vdata. O tempo de saque é 1 s para AK, pistolas e faca, 1,133333 s para as duas M4 e 1,266667 s para AWP. A 60 Hz são 60, 68 e 76 passos, respectivamente. A Glock tem intervalo de 0,05 s dentro de uma rajada e 0,5 s entre inícios de rajada. A quantidade de três tiros é regra implementada no simulador. A mira de luneta é separada da mira comum.
