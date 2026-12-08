"use client";

import { useEffect, useState } from "react";
import type { IndiceB3 } from "@/lib/indiceB3";
import { statusMercado } from "@/lib/mercadoStatus";
import { numero } from "@/lib/formato";

const W = 640;
const H = 190;
const PAD = { l: 8, r: 84, t: 14, b: 26 };

const DIA_MS = 24 * 3600_000;
const hhmm = (ms: number) =>
  new Date(ms).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
const diaSp = (ms: number) =>
  new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
const pontos0 = (n: number) => Math.round(n).toLocaleString("pt-BR");

/**
 * Painel do Ibovespa no simulador: a pessoa abre e ja sabe se a bolsa esta
 * em alta ou em baixa hoje. A referencia e o fechamento do pregao anterior
 * (a linha tracejada); acima dela a bolsa esta subindo, abaixo, caindo.
 */
export function MercadoIbovespa() {
  const [dados, setDados] = useState<IndiceB3 | null>(null);
  const [erro, setErro] = useState(false);
  const [aberto, setAberto] = useState(() => statusMercado(new Date(), "br").aberto);
  // Horario guardado em estado (atualizado a cada busca) pra o render ficar puro.
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    let cancelado = false;
    function buscar() {
      fetch("/api/mercado/ibovespa")
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((json: IndiceB3) => {
          if (cancelado) return;
          setDados(json);
          setErro(false);
        })
        .catch(() => {
          if (!cancelado) setErro(true);
        });
      setAberto(statusMercado(new Date(), "br").aberto);
      setAgora(Date.now());
    }
    buscar();
    const id = setInterval(buscar, 60_000);
    return () => {
      cancelado = true;
      clearInterval(id);
    };
  }, []);

  if (!dados) {
    return (
      <div className="mb-6 border border-[var(--rule)] bg-paper-alt px-4 py-3 font-mono text-xs text-ink-muted">
        {erro ? "Não foi possível carregar o Ibovespa agora." : "Carregando o Ibovespa…"}
      </div>
    );
  }

  const var0 = dados.variacaoPct;
  const estavel = Math.abs(var0) < 0.05;
  const subindo = var0 >= 0;
  const rotulo = estavel ? "Estável" : subindo ? "Em alta" : "Em baixa";
  const cor = estavel ? "var(--color-ink-muted)" : subindo ? "var(--color-alta)" : "var(--color-baixa)";
  const seta = estavel ? "■" : subindo ? "▲" : "▼";

  // Eixo X: o pregao inteiro (a linha cresce ao longo do dia). Se o mercado ja
  // fechou, a janela vai do primeiro ao ultimo ponto do que foi negociado.
  const x0 = dados.inicioPregao;
  const x1 = Math.max(dados.fimPregao, dados.pontos[dados.pontos.length - 1].t);
  const vMin = Math.min(dados.minima, dados.anterior);
  const vMax = Math.max(dados.maxima, dados.anterior);
  const folga = (vMax - vMin || 1) * 0.15;
  const yMin = vMin - folga;
  const yMax = vMax + folga;
  const x = (t: number) => PAD.l + ((t - x0) / (x1 - x0 || 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - yMin) / (yMax - yMin)) * (H - PAD.t - PAD.b);
  const linha = dados.pontos.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const ultimo = dados.pontos[dados.pontos.length - 1];

  const horas: number[] = [];
  for (let t = Math.ceil(x0 / 3600_000) * 3600_000; t <= x1; t += 3600_000) {
    const h = Number(hhmm(t).slice(0, 2));
    if (h % 2 === 0) horas.push(t);
  }

  const dataDoDado = diaSp(dados.atualizadoEm);
  const ehHoje = agora - dados.atualizadoEm < DIA_MS && dataDoDado === diaSp(agora);
  const situacao = aberto && ehHoje ? "Pregão em andamento" : `Pregão de ${dataDoDado}, encerrado`;

  return (
    <section
      aria-label="Ibovespa, índice da bolsa brasileira"
      className="mb-6 border border-[var(--rule)] bg-paper"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-[var(--rule)] px-4 py-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
            Ibovespa · a bolsa brasileira hoje
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-3xl tabular text-ink">{pontos0(dados.atual)}</span>
            <span className="font-mono text-xs text-ink-muted">pontos</span>
          </p>
        </div>
        <div className="text-right">
          <p
            className="inline-block border px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: cor, borderColor: cor }}
          >
            {seta} {rotulo}
          </p>
          <p className="mt-1 font-mono text-sm tabular" style={{ color: cor }}>
            {var0 >= 0 ? "+" : "−"}
            {numero(Math.abs(var0), 2)}% · {var0 >= 0 ? "+" : "−"}
            {pontos0(Math.abs(dados.atual - dados.anterior))} pts
          </p>
        </div>
      </div>

      <div className="px-3 pt-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Ibovespa ${rotulo.toLowerCase()}: ${numero(Math.abs(var0), 2)}% ${subindo ? "acima" : "abaixo"} do fechamento anterior, em ${pontos0(dados.atual)} pontos.`}
          className="h-auto w-full"
        >
          {horas.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={PAD.t} y2={H - PAD.b} stroke="var(--rule)" />
              <text x={x(t)} y={H - 8} textAnchor={x(t) < PAD.l + 14 ? "start" : "middle"} fontSize="13" className="font-mono" fill="var(--color-ink-muted)">
                {hhmm(t).slice(0, 2)}h
              </text>
            </g>
          ))}

          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={y(dados.anterior)}
            y2={y(dados.anterior)}
            stroke="var(--color-ink-muted)"
            strokeDasharray="5 4"
          />
          <text x={W - PAD.r + 6} y={y(dados.anterior) + 4} fontSize="13" className="font-mono" fill="var(--color-ink-muted)">
            {pontos0(dados.anterior)}
          </text>
          <text x={W - PAD.r + 6} y={y(dados.anterior) + 18} fontSize="11" className="font-mono" fill="var(--color-ink-muted)">
            fech. ant.
          </text>

          <polyline points={linha} fill="none" strokeWidth={2.5} strokeLinejoin="round" style={{ stroke: cor }} />
          <circle cx={x(ultimo.t)} cy={y(ultimo.v)} r={4.5} style={{ fill: cor }} />
          <text
            x={Math.min(x(ultimo.t) + 8, W - PAD.r + 6)}
            y={y(ultimo.v) + (ultimo.v >= dados.anterior ? -8 : 16)}
            fontSize="13"
            fontWeight={700}
            className="font-mono"
            style={{ fill: cor }}
          >
            {pontos0(ultimo.v)}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[var(--rule)] px-4 py-2 font-mono text-[11px] text-ink-muted">
        <span>
          {situacao} · atualizado às {hhmm(dados.atualizadoEm)}
        </span>
        <span className="tabular">
          mín {pontos0(dados.minima)} · máx {pontos0(dados.maxima)}
        </span>
      </div>
      <p className="px-4 pb-3 text-xs leading-relaxed text-ink-muted">
        Acima da linha tracejada, a bolsa está subindo em relação a ontem; abaixo, caindo. O
        Ibovespa resume o desempenho das ações mais negociadas da B3. Dados com atraso de alguns
        minutos.
      </p>
    </section>
  );
}
