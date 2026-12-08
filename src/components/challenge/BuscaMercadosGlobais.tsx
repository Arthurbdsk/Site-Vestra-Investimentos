"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { PAISES_GLOBAIS, type AtivoBuscado } from "@/lib/mercadosGlobais";
import { useBuscaAtivos } from "@/lib/useBuscaAtivos";

const rotulo = "mb-1 block font-mono text-[11px] uppercase tracking-widest text-ink-muted";

/**
 * Busca em todas as bolsas de fora aceitas pelo Challenge. O filtro de pais
 * so restringe a busca; sem texto, mostra alguns nomes conhecidos do pais.
 */
export function BuscaMercadosGlobais({ aoEscolher }: { aoEscolher: (ticker: string) => void }) {
  const [texto, setTexto] = useState("");
  const [paisId, setPaisId] = useState<string | null>(null);

  const { resultados, carregando, erro } = useBuscaAtivos<AtivoBuscado>({
    busca: texto,
    atrasoMs: 350,
    minLength: 2,
    chave: paisId ?? "",
    url: (termo) => `/api/acoes-globais?q=${termo}${paisId ? `&pais=${paisId}` : ""}`,
    interpretarResposta: (json) =>
      json.acoes
        ? { resultados: json.acoes, erro: null }
        : { erro: json.mensagem ?? "Não foi possível buscar agora." },
    mensagemErroFetch: "Não foi possível buscar agora. Tente de novo.",
  });

  const pais = PAISES_GLOBAIS.find((p) => p.id === paisId);
  const termoCurto = texto.trim().length < 2;

  return (
    <div>
      <label htmlFor="busca-global" className={rotulo}>Mercados globais</label>
      <div className="relative">
        <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          id="busca-global"
          value={texto}
          onChange={(e) => setTexto(e.target.value.slice(0, 60))}
          placeholder="Buscar por nome ou código: Toyota, Tencent, Samsung..."
          className="w-full border border-[var(--rule)] bg-paper py-2 pl-8 pr-8 text-sm text-ink outline-none focus:border-blue"
        />
        {carregando && (
          <Loader2 size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 animate-spin text-ink-muted" />
        )}
      </div>

      <div className="mt-1.5 flex max-h-20 flex-wrap gap-1 overflow-y-auto">
        <button
          type="button"
          onClick={() => setPaisId(null)}
          aria-pressed={paisId === null}
          className={`border px-2 py-0.5 font-mono text-[11px] transition-colors ${
            paisId === null ? "border-blue bg-blue text-onblue" : "border-[var(--rule)] text-ink-muted hover:border-blue"
          }`}
        >
          Todos
        </button>
        {PAISES_GLOBAIS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPaisId(paisId === p.id ? null : p.id)}
            aria-pressed={paisId === p.id}
            className={`border px-2 py-0.5 font-mono text-[11px] transition-colors ${
              paisId === p.id ? "border-blue bg-blue text-onblue" : "border-[var(--rule)] text-ink-muted hover:border-blue hover:text-ink"
            }`}
          >
            {p.pais}
          </button>
        ))}
      </div>

      {erro && <p className="mt-2 text-xs text-ink-muted">{erro}</p>}

      {!termoCurto && !erro && !carregando && resultados.length === 0 && (
        <p className="mt-2 text-xs text-ink-muted">Nenhuma ação encontrada nessas bolsas.</p>
      )}

      {(resultados.length > 0 || (termoCurto && pais && pais.destaques.length > 0)) && (
        <div className="mt-2 border border-[var(--rule)]">
          {termoCurto && pais && (
            <p className="border-b border-[var(--rule)] bg-paper-alt px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              {pais.bolsa} · preços em {pais.moeda}, convertidos pra R$
            </p>
          )}
          <ul className="max-h-56 overflow-y-auto">
            {(termoCurto && pais
              ? pais.destaques.map((a) => ({ ticker: a.ticker, nome: a.nome, bolsa: pais.bolsa }))
              : resultados.map((a) => ({ ticker: a.ticker, nome: a.nome, bolsa: `${a.pais} · ${a.moeda}` }))
            ).map((a) => (
              <li key={a.ticker} className="border-b border-[var(--rule)] last:border-b-0">
                <button
                  type="button"
                  onClick={() => aoEscolher(a.ticker)}
                  className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 px-2 py-1.5 text-left transition-colors hover:bg-paper-alt"
                >
                  <span className="truncate text-sm text-ink">{a.nome}</span>
                  <span className="font-mono text-xs tabular text-ink">{a.ticker}</span>
                  <span className="col-span-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">{a.bolsa}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-1 text-xs text-ink-muted">
        Todas as ações dessas bolsas valem, não só as da lista. O código segue
        o Yahoo Finance (ex: 7203.T, 0700.HK).
      </p>
    </div>
  );
}
