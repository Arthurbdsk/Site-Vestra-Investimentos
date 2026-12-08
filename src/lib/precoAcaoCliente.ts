import type { AcaoB3 } from "./buscaAcoes";

/**
 * Preco de uma acao pro navegador, usado pelos cartoes de "Populares".
 *
 * Cada cartao buscava o proprio preco ao montar, entao abrir o Explorar
 * disparava ~16 chamadas simultaneas e a brapi recusava parte delas por
 * limite de requisicoes; o erro era engolido e o cartao ficava sem preco
 * ("Indisponivel agora"). Aqui as chamadas entram numa fila com poucas em
 * paralelo, repetem com espera quando falham e ficam em cache por um tempo.
 */

const PARALELO_MAX = 4;
const TENTATIVAS = 3;
const TTL_MS = 60_000;

const cache = new Map<string, { at: number; acao: AcaoB3 | null }>();
const emVoo = new Map<string, Promise<AcaoB3 | null>>();
const fila: Array<() => void> = [];
let ativas = 0;

function agendar<T>(tarefa: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const rodar = () => {
      ativas++;
      tarefa()
        .then(resolve, reject)
        .finally(() => {
          ativas--;
          fila.shift()?.();
        });
    };
    if (ativas < PARALELO_MAX) rodar();
    else fila.push(rodar);
  });
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function buscarUmaVez(ticker: string): Promise<AcaoB3 | null> {
  for (let i = 0; i < TENTATIVAS; i++) {
    try {
      const r = await fetch(`/api/acoes?q=${encodeURIComponent(ticker)}`);
      if (r.ok) {
        const json = await r.json();
        const lista: AcaoB3[] = json.acoes ?? [];
        return lista.find((a) => a.ticker === ticker) ?? null;
      }
    } catch {
      // cai na nova tentativa abaixo
    }
    if (i < TENTATIVAS - 1) await esperar(800 * (i + 1));
  }
  throw new Error("falhou");
}

/**
 * Plano B: o historico (o mesmo que desenha o mini-grafico) costuma responder
 * mesmo quando a busca por lista falha. O ultimo fechamento vira o preco e a
 * variacao e contra o fechamento anterior.
 */
async function precoPeloHistorico(ticker: string): Promise<AcaoB3 | null> {
  try {
    const r = await fetch(`/api/historico?ticker=${encodeURIComponent(ticker)}&periodo=1mo`);
    if (!r.ok) return null;
    const json = await r.json();
    const serie: { preco: number }[] = Array.isArray(json.serie) ? json.serie : [];
    if (serie.length === 0) return null;
    const atual = serie[serie.length - 1].preco;
    if (!Number.isFinite(atual) || atual <= 0) return null;
    const anterior = serie.length > 1 ? serie[serie.length - 2].preco : atual;
    return {
      ticker,
      nome: ticker,
      preco: atual,
      variacao: anterior > 0 ? ((atual - anterior) / anterior) * 100 : 0,
      setor: null,
      volume: null,
      valorMercado: null,
      logo: null,
    };
  } catch {
    return null;
  }
}

/** Devolve a acao com preco, ou `null` se nem a busca nem o historico a retornaram. */
export function buscarPrecoAcao(ticker: string): Promise<AcaoB3 | null> {
  const guardado = cache.get(ticker);
  if (guardado && guardado.at > Date.now() - TTL_MS) return Promise.resolve(guardado.acao);

  const andamento = emVoo.get(ticker);
  if (andamento) return andamento;

  const p = agendar(() => buscarUmaVez(ticker).catch(() => null))
    .then(async (acao) => {
      if (acao?.preco == null) acao = await precoPeloHistorico(ticker);
      cache.set(ticker, { at: Date.now(), acao });
      return acao;
    })
    .finally(() => emVoo.delete(ticker));
  emVoo.set(ticker, p);
  return p;
}
