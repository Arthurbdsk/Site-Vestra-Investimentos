# Plano de melhorias

Status: só planejamento, nada implementado. Antes de codar, ler `node_modules/next/dist/docs/` (AGENTS.md avisa que esta versão do Next muda APIs) e as diretrizes de design do AGENTS.md. Nunca usar travessão em texto ou comentário.

Pendência de marca: o nome "Vestra" vai mudar (candidato: InVestra, ainda sem checagem de INPI/domínio). Todo texto novo deste plano deve nascer sem o nome hardcoded, ou entrar na troca geral depois.

Ordem sugerida: 1 (ordens e carteira), 2 (educação), 3 (planejador), 4 (challenge e ranking), 5 (opções, rebalancear, watchlist).

## 1. Ordens e carteira (simulador)

Arquivos: `src/components/ModalOrdem.tsx`, `PainelSimulador.tsx`, `src/app/simulador/operacoes.ts`, `supabase/migracoes/012_ordens_preco_alvo.sql`.

- [ ] **Preço da cota na hora da compra e autocomplete.** Mostrar a cotação atual no topo do `ModalOrdem` e recalcular o custo ao digitar a quantidade. No campo de nome da ação, listar todas as opções que batem com o texto (ticker e nome). Reaproveitar `src/lib/buscaAcoes.ts` e `acoes.ts`; mostrar ticker, nome, preço e variação do dia em linha compacta (estética de terminal, tabela, sem cards).
- [ ] **Quantidade exata de cotas na venda.** Na aba de vender, mostrar quantas cotas a pessoa tem (já chega como prop no modal), com atalhos "25%, 50%, tudo" e limite máximo validado no cliente e no servidor. Considerar cotas já reservadas em ordens pendentes de venda para não permitir vender além do disponível.
- [ ] **Stop loss com explicação.** O banco já executa stop gain e stop loss no preço-alvo (migração 012, gatilho inferido pelo preço de agora). Falta a camada de produto: no `ModalOrdem`, expor "Stop loss" e "Stop gain" com nome claro, um texto de 2 linhas explicando o que é, e mostrar a perda máxima em R$ e % se o gatilho disparar. Link para o termo no glossário (`glossario.ts`, `TermoGlossario.tsx`).
- [ ] **Montante e perda já visíveis na carteira.** Na tabela de posições, colunas de valor investido, valor atual e resultado em R$ e %, números tabulares alinhados à direita, vermelho/verde só com contraste mínimo de 4,5:1 nos dois temas. Linha de total no rodapé da tabela. Usar `ComposicaoCarteira.tsx` e `GraficoQuantoRendeu.tsx` como referência do que já existe.

## 2. Educação contextual

Arquivos: `src/components/GraficoAvancado.tsx`, `CandleChart.tsx`, `TermoGlossario.tsx`, `src/lib/glossario.ts`.

- [ ] **Pop-ups que ensinam conceitos específicos.** Criar um componente único de "dica ensinável" (popover com título, 2 a 4 linhas, ilustração opcional) alimentado por dados em `src/lib/dicas.ts`. Primeira dica: gráfico de velas vs gráfico de linha (ligada ao seletor `candle | linha` do `GraficoAvancado`), explicando corpo, pavio, vela de alta e de baixa.
- [ ] Dicas seguintes: stop loss, ordem limitada vs a mercado, preço médio, dividendos.
- [ ] Mostrar cada dica uma única vez por pessoa (guardar no perfil, como `operacoesOnboarding.ts`) e deixar um botão "?" para rever quando quiser.

## 3. Planejador de investimentos

Arquivos: `src/components/PlanejadorPainel.tsx`, `src/lib/perfilInvestidor.ts`, `RendaFixaPainel.tsx`.

- [ ] **Aporte mensal com diversificação em ações.** Hoje o planejador sugere só alocação entre renda fixa e ações. Adicionar: valor do aporte por mês, prazo, e uma sugestão de divisão do aporte entre 3 a 6 ações de setores diferentes (usar `coresSetor.ts` para mostrar o setor, que é informação que carrega cor). Projeção mês a mês com aportes, em tabela.
- [ ] Regra de diversificação explícita e explicada: limite por ativo e por setor, ajustado ao perfil de investidor.
- [ ] **Trocar a frase de aviso do começo da página.** Hoje o texto em `PlanejadorPainel.tsx` (linhas 52 e 187, "Sugestão educativa, não recomendação de investimento") fica no início. Reescrever em tom mais leve e curto e mover para o fim, perto do resultado, mantendo o aviso legal de simulação via `AvisoSimulacao.tsx` (componente único, não duplicar texto).

## 4. Challenge e ranking

Arquivos: `src/lib/challenge.ts`, `src/app/competicoes/*`, `src/app/challenge/page.tsx`, `RankingPainel.tsx`, `supabase/schema.sql` (nova migração em `supabase/migracoes/`).

- [ ] **Prazo de inscrição.** Novo campo `inscricoes_ate` na competição (hoje há só início e fim, com status `agendada | aberta | encerrada`). Bloquear entrada depois do prazo, validar no banco (não só na tela) e mostrar contagem regressiva com `descreverPrazo`.
- [ ] **Ranking fechado.** Para participantes, mostrar só a própria posição (e, se fizer sentido, a de quem está imediatamente acima e abaixo, sem nomes). Decisão a tomar: o ranking completo abre quando a competição encerra? Aplicar a regra no servidor, não esconder só no cliente.
- [ ] **Moderador limitado para o dono do challenge.** Papel "dono" com permissão de leitura de teses e do ranking completo da própria competição, sem poder de editar carteiras de outros. Exige políticas RLS novas no Supabase e checagem nas rotas de `competicoes/[codigo]`. Definir antes quais teses o dono vê (todas ou só as públicas).

## 5. Opções, Rebalancear e Watchlist

Arquivos: `OpcoesPainel.tsx` (+ `operacoesOpcoes.ts`, migração 008), `RebalanceamentoPainel.tsx`, `BotaoFavorito.tsx` (+ `operacoesFavoritos.ts`), `AlertasPreco.tsx`.

Esses três painéis já existem. Os itens abaixo são o que falta definir com o time antes de codar:

- [ ] **Opções:** o que muda? Simplificar a explicação, adicionar mais estratégias ou limitar para o nível do investidor (`desbloqueios.ts`)?
- [ ] **Rebalancear:** conectar à diversificação do planejador (item 3) para propor ordens prontas de compra e venda que levam a carteira à alocação alvo.
- [ ] **Watchlist:** hoje são "favoritos". Transformar em lista com tabela (preço, variação, alerta de preço) e atalho direto para comprar, integrando com `AlertasPreco.tsx`.

## Perguntas em aberto

1. Ranking: o completo aparece depois do fim da competição?
2. Dono do challenge: vê todas as teses ou só as publicadas?
3. O que exatamente falta em Opções, Rebalancear e Watchlist (seção 5)?
