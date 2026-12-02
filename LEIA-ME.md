# Calendário de marketing Pratagy 2027

Calendário interativo do time de marketing: feriados por mercado emissor, prazos de campanha (planejar e divulgar), plano de ação do mês e ocupação do resort, tudo de dezembro de 2026 a dezembro de 2027.

## Como abrir

Dê dois cliques em `index.html`. Funciona sem internet e sem instalar nada.

Para compartilhar com o time, copie a pasta inteira (`index.html`, `css`, `js`, `data`, `assets`) para uma pasta de rede, ou publique esses arquivos em qualquer hospedagem de site estático.

## O que dá para fazer

- **Mês**: grade com as datas de cada camada. A lateral mostra o foco do mês, a ocupação e o orçado, o plano de ação e os prazos de campanha com caixa para marcar como feito.
- **Clique em um dia**: abre os detalhes, com a linha da campanha (planejar → divulgar → data), prazos sugeridos (75 e 45 dias antes), observações da planilha, anotações do time e o botão "Copiar link deste dia".
- **Ano**: os 13 meses de uma vez, com pontos coloridos por camada.
- **Agenda**: lista de tudo o que vem pela frente, respeitando camadas, mercado e busca.
- **Comercial**: orçado e registrado por mês, leitura executiva, mercados emissores e voos da base 2026.
- **Camadas e mercados**: liga e desliga cada tipo de data e filtra por estado (AL, PE, BA, SE, PB, RN, CE, SP, RJ, MG, DF).
- **Exportar agenda**: baixa um `.ics` com as datas filtradas, para importar no Google Agenda ou no Outlook.
- **Modo escuro**: botão de lua/sol ao lado da busca. O site abre no modo escuro; quem trocar para o claro tem a escolha lembrada naquele navegador.
- **Atalhos**: setas movem entre dias na grade, PageUp e PageDown trocam o mês, Esc fecha painéis.

Prazos marcados como feitos e anotações ficam salvos **no navegador de cada pessoa**. Eles não são compartilhados entre o time.

## Atualizar os dados

Quando a planilha mudar, salve a nova versão com o mesmo nome nesta pasta e rode:

```
python scripts/gerar_dados.py
```

Isso regenera `data/dados.js`. As datas do PDF da Reprotel (campanhas, datas comerciais, aniversários de capitais, eventos) estão transcritas no topo desse script: edite as listas `PDF_*` para ajustar.

## Fontes

- `Pratagy_Consolidado_Estrategico_Vendas_2027_com_Localidades_SP.xlsx`, posição de 21/11/2026
- `calendario-marketing-hoteleiro-2027-v2.pdf` (Reprotel)
