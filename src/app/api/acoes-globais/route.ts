import { NextRequest, NextResponse } from "next/server";
import { PAISES_GLOBAIS, paisDoSufixo, type AtivoBuscado } from "@/lib/mercadosGlobais";


/**
 * Busca acoes por nome ou codigo em todas as bolsas aceitas pelo Challenge
 * (Japao, China, Hong Kong, Europa etc.), usando a busca publica do Yahoo
 * Finance. Fica no servidor pra a gente controlar o filtro: so entram
 * acoes (nao ETF, ADR ou balcao) cujo sufixo o banco sabe precificar.
 * ?pais=jp restringe a um pais (id de PAISES_GLOBAIS).
 */
const CACHE = new Map<string, { at: number; dados: AtivoBuscado[] }>();
const TTL_MS = 60_000;

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 60);
  const paisId = req.nextUrl.searchParams.get("pais") ?? "";
  if (q.length < 2) return NextResponse.json({ acoes: [] });

  const pais = PAISES_GLOBAIS.find((p) => p.id === paisId);
  const chave = `${q.toLowerCase()}|${pais?.id ?? ""}`;
  const guardado = CACHE.get(chave);
  if (guardado && guardado.at > Date.now() - TTL_MS) {
    return NextResponse.json({ acoes: guardado.dados });
  }

  try {
    const resposta = await fetch(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=40&newsCount=0&listsCount=0`,
      { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" },
    );
    if (!resposta.ok) throw new Error("falhou");
    const json = await resposta.json();
    const quotes: Record<string, unknown>[] = Array.isArray(json.quotes) ? json.quotes : [];

    const dados: AtivoBuscado[] = [];
    for (const x of quotes) {
      const simbolo = String(x.symbol ?? "").toUpperCase();
      if (x.quoteType !== "EQUITY") continue;
      const ponto = simbolo.lastIndexOf(".");
      if (ponto < 1) continue;
      const p = paisDoSufixo(simbolo.slice(ponto + 1));
      if (!p || (pais && p.id !== pais.id)) continue;
      dados.push({
        ticker: simbolo,
        nome: String(x.longname ?? x.shortname ?? simbolo),
        bolsa: String(x.exchDisp ?? p.bolsa),
        pais: p.pais,
        moeda: p.moeda,
      });
    }

    const unicos = dados.slice(0, 15);
    CACHE.set(chave, { at: Date.now(), dados: unicos });
    return NextResponse.json({ acoes: unicos });
  } catch {
    return NextResponse.json(
      { erro: "erro", mensagem: "Não foi possível buscar nessas bolsas agora. Tente de novo." },
      { status: 502 },
    );
  }
}
