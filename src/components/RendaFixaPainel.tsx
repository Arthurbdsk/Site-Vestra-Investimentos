"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Landmark, PiggyBank, TrendingUp } from "lucide-react";
import { CDBS, CDB_ATUALIZADO_EM } from "@/lib/rendaFixa";
import { investirRendaFixa, resgatarRendaFixa } from "@/app/simulador/operacoesRendaFixa";
import type { Resultado } from "@/app/simulador/operacoes";
import { brl, numero, data as fmtData } from "@/lib/formato";

export type PosicaoRendaFixa = {
  id: string;
  tipo: "cdb" | "tesouro";
  nome: string;
  valorInvestido: number;
  taxaAnual: number;
  dataAplicacao: string;
};

type TituloTesouro = {
  symbol: string;
  nome: string;
  indexador: string;
  taxaCompra: number;
  precoCompra: number;
  vencimento: string;
};

type Debenture = {
  codigo: string;
  emissor: string;
  vencimento: string;
  spread: number;
};

type EstadoDados =
  | { fase: "carregando" }
  | { fase: "erro"; mensagem: string }
  | { fase: "feito"; cdi: number; tesouro: TituloTesouro[]; debentures: Debenture[]; avisoTesouro: string | null };

function valorAtual(pos: PosicaoRendaFixa): number {
  const dias = Math.max(
    0,
    Math.floor((Date.now() - new Date(pos.dataAplicacao).getTime()) / 86_400_000),
  );
  return pos.valorInvestido * Math.pow(1 + pos.taxaAnual, dias / 365);
}

export function RendaFixaPainel({ posicoes }: { posicoes: PosicaoRendaFixa[] }) {
  const [estado, setEstado] = useState<EstadoDados>({ fase: "carregando" });

  useEffect(() => {
    let cancelado = false;
    fetch("/api/renda-fixa")
      .then((r) => r.json())
      .then((json) => {
        if (cancelado) return;
        if (json.cdi) {
          setEstado({
            fase: "feito",
            cdi: json.cdi.taxaAnual,
            tesouro: json.tesouro ?? [],
            debentures: json.debentures ?? [],
            avisoTesouro: json.avisoTesouro,
          });
        } else {
          setEstado({ fase: "erro", mensagem: json.mensagem ?? "Não foi possível buscar as taxas." });
        }
      })
      .catch(() => setEstado({ fase: "erro", mensagem: "Não foi possível buscar as taxas." }));
    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <div>
      <h2 className="font-display text-2xl text-ink">Renda fixa</h2>
      <p className="mt-2 max-w-xl leading-relaxed text-ink-muted">
        CDB e Tesouro Direto: você combina uma taxa no momento da aplicação
        e o dinheiro rende sozinho, sem oscilar como uma ação.
      </p>

      {estado.fase === "carregando" && (
        <div className="mt-10 flex items-center gap-2 text-ink-muted">
          <Loader2 size={16} className="animate-spin" />
          Carregando taxas…
        </div>
      )}

      {estado.fase === "erro" && (
        <p className="mt-8 text-ink-muted">{estado.mensagem}</p>
      )}

      {estado.fase === "feito" && (
        <>
          <div className="mt-6 flex items-center gap-3 border border-[var(--rule)] bg-paper-alt px-5 py-4">
            <TrendingUp size={20} className="text-blue" />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                CDI
              </p>
              <p className="font-mono text-xl tabular text-ink">
                {numero(estado.cdi * 100, 2)}% ao ano
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Taxa do Banco Central, atualizada todo dia útil.
              </p>
            </div>
          </div>

          {posicoes.length > 0 && (
            <div className="mt-10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                Seus investimentos
              </p>
              <ul className="mt-3 grid gap-px bg-[var(--rule)] sm:grid-cols-2">
                {posicoes.map((p, i) => (
                  <PosicaoCartao key={p.id} pos={p} delay={i * 0.05} />
                ))}
              </ul>
            </div>
          )}

          <div className="mt-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              CDB (renda fixa privada)
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Taxas de referência de bancos reais, conferidas em{" "}
              {fmtData(CDB_ATUALIZADO_EM)} e revisadas toda semana. Variam por
              cliente e mudam o tempo todo, então confira no app do banco antes
              de aplicar dinheiro de verdade. Têm garantia do FGC até R$ 250 mil
              por instituição.
            </p>
            <ul className="mt-3 grid gap-px bg-[var(--rule)] sm:grid-cols-2">
              {CDBS.map((c, i) => (
                <CdbCartao key={c.id} cdb={c} cdi={estado.cdi} delay={i * 0.05} />
              ))}
            </ul>
          </div>

          <div className="mt-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              Tesouro Direto
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Taxas de compra do dia, publicadas pelo Tesouro Nacional (Selic,
              Prefixado, IPCA+).
            </p>
            <ul className="mt-3 grid gap-px bg-[var(--rule)] sm:grid-cols-2">
              {estado.tesouro.slice(0, 8).map((t, i) => (
                <TesouroCartao key={t.symbol} titulo={t} delay={i * 0.05} />
              ))}
            </ul>
          </div>

          {estado.debentures.length > 0 && (
            <div className="mt-10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                Debêntures (empresas reais, CDI + taxa)
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Títulos de dívida de empresas, com taxa indicativa do dia
                publicada pela ANBIMA. Têm risco de crédito, não têm garantia do
                FGC e pagam IR regressivo.
              </p>
              <ul className="mt-3 grid gap-px bg-[var(--rule)] sm:grid-cols-2">
                {estado.debentures.map((d, i) => (
                  <DebentureCartao key={d.codigo} deb={d} cdi={estado.cdi} delay={i * 0.05} />
                ))}
              </ul>
            </div>
          )}

        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function FormularioInvestir({
  onConfirmar,
}: {
  onConfirmar: (valor: number) => Promise<Resultado>;
}) {
  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState(1000);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!aberto) {
    return (
      <button
        onClick={() => setAberto(true)}
        className="mt-4 w-full bg-blue px-5 py-2.5 text-sm font-semibold text-onblue transition-colors hover:bg-blue-deep"
      >
        Investir
      </button>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <input
        type="number"
        min={1}
        value={valor}
        onChange={(e) => setValor(Math.max(1, Number(e.target.value) || 1))}
        className="w-full border border-[var(--rule)] bg-paper px-4 py-2.5 text-center font-mono tabular text-ink outline-none focus:border-blue"
      />
      <button
        onClick={async () => {
          setEnviando(true);
          setErro(null);
          try {
            const r = await onConfirmar(valor);
            // Só fecha se deu certo. Antes fechava sempre, então saldo
            // insuficiente parecia investimento feito: o formulário sumia
            // e a aplicação simplesmente não existia.
            if (r.ok) setAberto(false);
            else setErro(r.mensagem);
          } catch {
            setErro("Não consegui investir agora. Tente de novo.");
          } finally {
            setEnviando(false);
          }
        }}
        disabled={enviando}
        className="flex w-full items-center justify-center gap-2 bg-blue px-5 py-2.5 text-sm font-semibold text-onblue transition-colors hover:bg-blue-deep disabled:opacity-50"
      >
        {enviando ? <Loader2 size={15} className="animate-spin" /> : `Confirmar ${brl(valor)}`}
      </button>
      {erro && <p className="text-sm leading-relaxed text-rose-600">{erro}</p>}
    </div>
  );
}

function CdbCartao({
  cdb,
  cdi,
  delay,
}: {
  cdb: (typeof CDBS)[number];
  cdi: number;
  delay: number;
}) {
  const router = useRouter();
  const taxaAnual = cdi * (cdb.percentualCdi / 100);

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-paper p-5"
    >
      <div className="flex items-start gap-3">
        <Landmark size={18} className="mt-0.5 shrink-0 text-teal" />
        <div>
          <p className="font-semibold text-ink">{cdb.banco}</p>
          <p className="text-sm text-ink-muted">
            {numero(cdb.percentualCdi, 2)}% do CDI · liquidez {cdb.liquidez}
            {cdb.prazoMeses > 0 ? ` · ${cdb.prazoMeses} meses` : ""}
          </p>
        </div>
      </div>
      <p className="mt-3 font-mono text-lg tabular text-teal">
        {numero(taxaAnual * 100, 2)}% ao ano
      </p>
      <FormularioInvestir
        onConfirmar={async (valor) => {
          const r = await investirRendaFixa(
            "cdb",
            `CDB ${cdb.banco} (${numero(cdb.percentualCdi, 2)}% do CDI)`,
            valor,
            taxaAnual,
          );
          if (r.ok) router.refresh();
          return r;
        }}
      />
    </motion.li>
  );
}

function DebentureCartao({ deb, cdi, delay }: { deb: Debenture; cdi: number; delay: number }) {
  const router = useRouter();
  // CDI + spread, compostos (o spread e uma taxa ao ano sobre o DI).
  const taxaAnual = (1 + cdi) * (1 + deb.spread / 100) - 1;

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-paper p-5"
    >
      <div>
        <p className="font-semibold text-ink">{deb.emissor}</p>
        <p className="text-sm text-ink-muted">
          <span className="font-mono">{deb.codigo}</span> · vencimento {fmtData(deb.vencimento)}
        </p>
      </div>
      <p className="mt-3 font-mono text-lg tabular text-teal">
        CDI + {numero(deb.spread, 2)}%
      </p>
      <p className="font-mono text-xs tabular text-ink-muted">
        ≈ {numero(taxaAnual * 100, 2)}% ao ano hoje
      </p>
      <FormularioInvestir
        onConfirmar={async (valor) => {
          const r = await investirRendaFixa(
            "cdb",
            `Debênture ${deb.codigo} (${deb.emissor}, CDI + ${numero(deb.spread, 2)}%)`,
            valor,
            taxaAnual,
          );
          if (r.ok) router.refresh();
          return r;
        }}
      />
    </motion.li>
  );
}

function TesouroCartao({ titulo, delay }: { titulo: TituloTesouro; delay: number }) {
  const router = useRouter();
  // Tesouro IPCA+ divulga a taxa REAL, acima da inflação, pra render
  // igual na simulação (sem modelar IPCA à parte), somamos uma inflação
  // assumida só pra virar uma taxa nominal equivalente.
  const inflacaoAssumida = 4.5;
  const taxaNominal =
    titulo.indexador === "IPCA+" ? titulo.taxaCompra + inflacaoAssumida : titulo.taxaCompra;
  const taxaAnual = taxaNominal / 100;

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-paper p-5"
    >
      <div className="flex items-start gap-3">
        <PiggyBank size={18} className="mt-0.5 shrink-0 text-gold" />
        <div>
          <p className="font-semibold text-ink">{titulo.nome}</p>
          <p className="text-sm text-ink-muted">
            {titulo.indexador} · vencimento {titulo.vencimento ? fmtData(titulo.vencimento) : "-"}
          </p>
        </div>
      </div>
      <p className="mt-3 font-mono text-lg tabular text-gold">
        {numero(titulo.taxaCompra, 2)}% ao ano
        {titulo.indexador === "IPCA+" && " + IPCA"}
      </p>
      <FormularioInvestir
        onConfirmar={async (valor) => {
          const r = await investirRendaFixa("tesouro", titulo.nome, valor, taxaAnual);
          if (r.ok) router.refresh();
          return r;
        }}
      />
    </motion.li>
  );
}

function PosicaoCartao({ pos, delay }: { pos: PosicaoRendaFixa; delay: number }) {
  const router = useRouter();
  const [resgatando, setResgatando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const atual = valorAtual(pos);
  const ganho = atual - pos.valorInvestido;

  async function resgatar() {
    setResgatando(true);
    setErro(null);
    try {
      // Sem olhar o resultado, um resgate recusado deixava o botao voltar
      // de "Resgatando..." e a posicao na tela, sem dizer o motivo.
      const r = await resgatarRendaFixa(pos.id);
      if (r.ok) router.refresh();
      else setErro(r.mensagem);
    } catch {
      setErro("Não consegui resgatar agora. Tente de novo.");
    } finally {
      setResgatando(false);
    }
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-paper p-5"
    >
      <p className="font-semibold text-ink">{pos.nome}</p>
      <p className="text-xs text-ink-muted">
        Aplicado em {fmtData(pos.dataAplicacao)} · {brl(pos.valorInvestido)}
      </p>
      <p className="mt-3 font-mono text-xl tabular text-blue">{brl(atual)}</p>
      <p className="font-mono text-xs tabular text-emerald-600">+{brl(ganho)}</p>
      <button
        onClick={resgatar}
        disabled={resgatando}
        className="mt-4 w-full border border-blue px-5 py-2.5 text-sm font-semibold text-blue transition-colors hover:bg-blue hover:text-onblue disabled:opacity-50"
      >
        {resgatando ? "Resgatando…" : "Resgatar"}
      </button>
      {erro && <p className="mt-2 text-sm leading-relaxed text-rose-600">{erro}</p>}
    </motion.li>
  );
}
