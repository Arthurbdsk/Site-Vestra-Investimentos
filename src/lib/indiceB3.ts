/**
 * Ibovespa do dia (pregao inteiro, de 5 em 5 minutos), pra mostrar no
 * simulador se a bolsa esta subindo ou caindo. Fonte: grafico publico do
 * Yahoo Finance (^BVSP), gratuito e sem chave; a brapi so serve indice no
 * plano pago. Sempre no servidor, com cache curto pra nao repetir a mesma
 * chamada a cada visitante.
 */
export type PontoIndice = { t: number; v: number };

export type IndiceB3 = {
  pontos: PontoIndice[];
  atual: number;
  /** Fechamento do pregao anterior: e contra ele que se diz "em alta" ou "em baixa". */
  anterior: number;
  variacaoPct: number;
  maxima: number;
  minima: number;
  /** Janela do pregao (ms), pra o eixo do grafico ter sempre o dia inteiro. */
  inicioPregao: number;
  fimPregao: number;
  /** Quando o Yahoo registrou o ultimo preco (ms). */
  atualizadoEm: number;
};

export type ResultadoIndice =
  | { ok: true; indice: IndiceB3 }
  | { ok: false; mensagem: string };

const TTL_MS = 45_000;
const TTL_RESERVA_MS = 30 * 60_000;
let cache: { at: number; indice: IndiceB3 } | null = null;

export async function buscarIbovespa(): Promise<ResultadoIndice> {
  if (cache && cache.at > Date.now() - TTL_MS) return { ok: true, indice: cache.indice };

  const reserva = (): ResultadoIndice =>
    cache && cache.at > Date.now() - TTL_RESERVA_MS
      ? { ok: true, indice: cache.indice }
      : { ok: false, mensagem: "Não foi possível carregar o Ibovespa agora." };

  try {
    const resposta = await fetch(
      "https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP?range=1d&interval=5m",
      { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" },
    );
    if (!resposta.ok) return reserva();

    const json = await resposta.json();
    const r = json.chart?.result?.[0];
    const meta = r?.meta;
    const tempos: number[] = r?.timestamp ?? [];
    const fechamentos: (number | null)[] = r?.indicators?.quote?.[0]?.close ?? [];

    const pontos: PontoIndice[] = [];
    tempos.forEach((t, i) => {
      const v = fechamentos[i];
      if (typeof v === "number" && Number.isFinite(v) && v > 0) pontos.push({ t: t * 1000, v });
    });

    const atual = Number(meta?.regularMarketPrice);
    const anterior = Number(meta?.chartPreviousClose ?? meta?.previousClose);
    const regular = meta?.currentTradingPeriod?.regular;
    if (pontos.length < 2 || !Number.isFinite(atual) || !Number.isFinite(anterior) || anterior <= 0) {
      return reserva();
    }

    const valores = pontos.map((p) => p.v);
    const indice: IndiceB3 = {
      pontos,
      atual,
      anterior,
      variacaoPct: ((atual - anterior) / anterior) * 100,
      maxima: Math.max(...valores),
      minima: Math.min(...valores),
      inicioPregao: Number(regular?.start) * 1000 || pontos[0].t,
      fimPregao: Number(regular?.end) * 1000 || pontos[pontos.length - 1].t,
      atualizadoEm: Number(meta?.regularMarketTime) * 1000 || pontos[pontos.length - 1].t,
    };
    cache = { at: Date.now(), indice };
    return { ok: true, indice };
  } catch {
    return reserva();
  }
}
