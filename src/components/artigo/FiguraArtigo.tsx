import type { CSSProperties, ReactNode } from "react";

/**
 * Figuras editoriais dos artigos do blog: SVG desenhado no codigo, nao foto
 * de banco de imagens. Cada figura ilustra uma ideia que o texto acabou de
 * explicar e usa so os tokens de cor do site (funcionam nos dois temas).
 * Os numeros sao calculados aqui, nao digitados, entao nao envelhecem.
 *
 * Nome tipado pra um erro no blog.ts virar erro de build, e nao um espaco
 * vazio no meio do artigo.
 */
export type NomeFigura =
  | "juros-simples-composto"
  | "diversificacao"
  | "inflacao-poder-de-compra"
  | "dividendo-antes-depois"
  | "renda-fixa-variavel";

const W = 640;
const H = 300;

const TINTA = "var(--color-ink)";
const SUAVE = "var(--color-ink-muted)";
const REGUA = "var(--rule)";
const AZUL = "var(--color-azul-texto)";
const OURO = "var(--color-gold-texto)";
const CORAL = "var(--color-coral-texto)";

const inteiro = (n: number) => Math.round(n).toLocaleString("pt-BR");

function Texto({
  x,
  y,
  children,
  cor = SUAVE,
  ancora = "start",
  tamanho = 15,
  peso,
}: {
  x: number;
  y: number;
  children: ReactNode;
  cor?: string;
  ancora?: "start" | "middle" | "end";
  tamanho?: number;
  peso?: number;
}) {
  const estilo: CSSProperties = { fill: cor, fontWeight: peso };
  return (
    <text x={x} y={y} textAnchor={ancora} fontSize={tamanho} className="font-mono" style={estilo}>
      {children}
    </text>
  );
}

function Moldura({
  descricao,
  legenda,
  children,
}: {
  descricao: string;
  legenda: string;
  children: ReactNode;
}) {
  return (
    <figure className="my-8 border border-[var(--rule)] bg-paper-alt p-4 sm:p-5">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={descricao} className="h-auto w-full">
        {children}
      </svg>
      <figcaption className="mt-3 font-mono text-[11px] leading-relaxed text-ink-muted">
        {legenda}
      </figcaption>
    </figure>
  );
}

/* ---------------------------- 1. juros ---------------------------- */

function JurosSimplesComposto() {
  const anos = 30;
  const topo = 18000;
  const e = { l: 72, r: 112, t: 16, b: 40 };
  const x = (a: number) => e.l + (a / anos) * (W - e.l - e.r);
  const y = (v: number) => H - e.b - (v / topo) * (H - e.t - e.b);

  const simples = Array.from({ length: anos + 1 }, (_, a) => 1000 + 100 * a);
  const composto = Array.from({ length: anos + 1 }, (_, a) => 1000 * Math.pow(1.1, a));
  const pts = (serie: number[]) => serie.map((v, a) => `${x(a)},${y(v)}`).join(" ");

  return (
    <Moldura
      descricao={`Dois gráficos de linha: juro simples chega a R$ ${inteiro(simples[anos])} em 30 anos, juro composto chega a R$ ${inteiro(composto[anos])}.`}
      legenda="Exemplo: R$ 1.000 a 10% ao ano, sem novos aportes. A diferença entre as linhas é o juro rendendo sobre juro."
    >
      {[0, 5000, 10000, 15000].map((v) => (
        <g key={v}>
          <line x1={e.l} x2={W - e.r} y1={y(v)} y2={y(v)} style={{ stroke: REGUA }} />
          <Texto x={e.l - 8} y={y(v) + 5} ancora="end">{v === 0 ? "0" : `${v / 1000} mil`}</Texto>
        </g>
      ))}
      {[0, 10, 20, 30].map((a) => (
        <Texto key={a} x={x(a)} y={H - 12} ancora="middle">{a === 0 ? "hoje" : `${a} anos`}</Texto>
      ))}
      <polyline points={pts(simples)} fill="none" strokeWidth={2} strokeDasharray="5 4" style={{ stroke: SUAVE }} />
      <polyline points={pts(composto)} fill="none" strokeWidth={2.5} style={{ stroke: OURO }} />
      <Texto x={x(anos) + 8} y={y(composto[anos]) + 4} cor={OURO} peso={700}>R$ {inteiro(composto[anos])}</Texto>
      <Texto x={x(anos) + 8} y={y(composto[anos]) + 20} cor={OURO}>composto</Texto>
      <Texto x={x(anos) + 8} y={y(simples[anos]) + 4} cor={TINTA} peso={700}>R$ {inteiro(simples[anos])}</Texto>
      <Texto x={x(anos) + 8} y={y(simples[anos]) + 20}>simples</Texto>
    </Moldura>
  );
}

/* ------------------------- 2. diversificacao ------------------------ */

function Diversificacao() {
  const nMax = 30;
  const piso = 0.35;
  const e = { l: 24, r: 24, t: 24, b: 52 };
  const x = (n: number) => e.l + ((n - 1) / (nMax - 1)) * (W - e.l - e.r);
  const y = (r: number) => H - e.b - r * (H - e.t - e.b);
  const risco = (n: number) => piso + (1 - piso) / n;
  const curva = Array.from({ length: nMax }, (_, i) => `${x(i + 1)},${y(risco(i + 1))}`).join(" ");
  const area = `${x(1)},${y(piso)} ${curva} ${x(nMax)},${y(piso)}`;

  return (
    <Moldura
      descricao="Gráfico conceitual: o risco da carteira cai rápido ao passar de uma para poucas ações, e depois se aproxima de um piso, o risco de mercado, que a diversificação não elimina."
      legenda="Ilustração conceitual, não são dados reais: poucas ações já tiram boa parte do risco de uma empresa só, mas o risco do mercado inteiro continua."
    >
      <polygon points={area} style={{ fill: AZUL, opacity: 0.14 }} />
      <polyline points={curva} fill="none" strokeWidth={2.5} style={{ stroke: AZUL }} />
      <line x1={e.l} x2={W - e.r} y1={y(piso)} y2={y(piso)} strokeWidth={2} strokeDasharray="6 4" style={{ stroke: CORAL }} />
      <Texto x={W - e.r} y={y(piso) + 22} cor={CORAL} ancora="end" peso={700}>risco de mercado: não some</Texto>
      <Texto x={x(4) + 14} y={y(0.66)} cor={AZUL} peso={700}>risco de uma empresa só</Texto>
      <Texto x={x(4) + 14} y={y(0.66) + 20}>cai quanto mais ações você tem</Texto>
      {[1, 5, 10, 20, 30].map((n) => (
        <Texto key={n} x={x(n)} y={H - 26} ancora="middle">{n}</Texto>
      ))}
      <Texto x={W / 2} y={H - 4} ancora="middle">número de ações (de setores diferentes) na carteira</Texto>
      <Texto x={e.l + 34} y={e.t + 8}>risco</Texto>
    </Moldura>
  );
}

/* -------------------------- 3. inflacao ----------------------------- */

function InflacaoPoderDeCompra() {
  const marcos = [0, 5, 10, 15, 20];
  const valores = marcos.map((a) => 100 / Math.pow(1.05, a));
  const e = { l: 24, r: 24, t: 36, b: 56 };
  const largura = (W - e.l - e.r) / marcos.length;
  const barra = largura * 0.56;
  const alt = (v: number) => (v / 100) * (H - e.t - e.b);

  return (
    <Moldura
      descricao={`Gráfico de barras: R$ 100 parados perdem poder de compra com 5% de inflação ao ano. Equivalem a R$ ${inteiro(valores[1])} em 5 anos, R$ ${inteiro(valores[2])} em 10, R$ ${inteiro(valores[3])} em 15 e R$ ${inteiro(valores[4])} em 20.`}
      legenda="Exemplo: R$ 100 guardados sem render, com inflação de 5% ao ano. O saldo não diminui, mas o que ele compra diminui."
    >
      {marcos.map((a, i) => {
        const cx = e.l + largura * i + largura / 2;
        const h = alt(valores[i]);
        return (
          <g key={a}>
            <rect x={cx - barra / 2} y={H - e.b - h} width={barra} height={h} style={{ fill: AZUL, opacity: 1 - i * 0.16 }} />
            <Texto x={cx} y={H - e.b - h - 8} ancora="middle" cor={TINTA} peso={700}>
              R$ {inteiro(valores[i])}
            </Texto>
            <Texto x={cx} y={H - 32} ancora="middle">{a === 0 ? "hoje" : `${a} anos`}</Texto>
          </g>
        );
      })}
      <line x1={e.l} x2={W - e.r} y1={H - e.b} y2={H - e.b} style={{ stroke: REGUA }} />
      <Texto x={W / 2} y={H - 4} ancora="middle">quanto R$ 100 de hoje compram, em valores de hoje</Texto>
    </Moldura>
  );
}

/* --------------------------- 4. dividendo --------------------------- */

function DividendoAntesDepois() {
  const base = H - 60;
  const escala = 15; // px por real
  const bw = 150;
  const antesX = 60;
  const depoisX = 290;

  return (
    <Moldura
      descricao="Dois blocos: antes do pagamento a ação vale R$ 10,00. Depois, a ação vale R$ 9,50 e R$ 0,50 vira dinheiro na sua conta. O total continua R$ 10,00."
      legenda="Exemplo: ação de R$ 10,00 que paga R$ 0,50 por ação. No dia do pagamento o preço cai o valor do dividendo, e seu patrimônio só muda de forma."
    >
      <line x1={60} x2={W - 60} y1={base} y2={base} style={{ stroke: REGUA }} />

      <rect x={antesX} y={base - 10 * escala} width={bw} height={10 * escala} style={{ fill: AZUL }} />
      <Texto x={antesX + bw / 2} y={base - 5 * escala + 4} ancora="middle" cor="var(--color-paper)" peso={700}>ação R$ 10,00</Texto>
      <Texto x={antesX + bw / 2} y={base + 22} ancora="middle" cor={TINTA} peso={700}>antes do pagamento</Texto>

      <rect x={depoisX} y={base - 9.5 * escala} width={bw} height={9.5 * escala} style={{ fill: AZUL }} />
      <rect x={depoisX} y={base - 10 * escala} width={bw} height={0.5 * escala} style={{ fill: OURO }} />
      <Texto x={depoisX + bw / 2} y={base - 4.75 * escala + 4} ancora="middle" cor="var(--color-paper)" peso={700}>ação R$ 9,50</Texto>
      <Texto x={depoisX + bw + 12} y={base - 10 * escala + 8} cor={OURO} peso={700}>R$ 0,50 na conta</Texto>
      <Texto x={depoisX + bw / 2} y={base + 22} ancora="middle" cor={TINTA} peso={700}>depois do pagamento</Texto>

      <Texto x={(antesX + bw + depoisX) / 2} y={base - 5 * escala + 8} ancora="middle" tamanho={28} cor={SUAVE}>=</Texto>
      <Texto x={W / 2} y={H - 6} ancora="middle">total: R$ 10,00 nos dois casos</Texto>
    </Moldura>
  );
}

/* ------------------------ 5. renda fixa x variavel ------------------- */

function RendaFixaVariavel() {
  const n = 36;
  const e = { l: 24, r: 150, t: 20, b: 56 };
  const fixa = Array.from({ length: n + 1 }, (_, k) => Math.pow(1.01, k));
  // Oscilacao deterministica (nao aleatoria): a figura e igual a cada visita.
  const variavel = Array.from({ length: n + 1 }, (_, k) => {
    const onda = 0.07 * Math.sin(k * 1.25) + 0.06 * Math.sin(k * 0.5 + 0.8) - 0.06 * Math.sin(0.8);
    return Math.pow(1.014, k) * (1 + onda);
  });
  const min = Math.min(...fixa, ...variavel);
  const max = Math.max(...fixa, ...variavel);
  const x = (k: number) => e.l + (k / n) * (W - e.l - e.r);
  const y = (v: number) => H - e.b - ((v - min) / (max - min)) * (H - e.t - e.b);
  const pts = (s: number[]) => s.map((v, k) => `${x(k)},${y(v)}`).join(" ");

  return (
    <Moldura
      descricao="Dois gráficos de linha sobre o mesmo período: renda fixa sobe numa trajetória previsível e suave, renda variável sobe e desce mais pelo caminho."
      legenda="Ilustração conceitual, não são dados reais: o caminho da renda fixa é mais previsível; o da renda variável oscila e pode terminar acima ou abaixo."
    >
      <polyline points={pts(fixa)} fill="none" strokeWidth={2.5} style={{ stroke: AZUL }} />
      <polyline points={pts(variavel)} fill="none" strokeWidth={2} style={{ stroke: OURO }} />
      <Texto x={x(n) + 8} y={y(fixa[n]) + 4} cor={AZUL} peso={700}>renda fixa</Texto>
      <Texto x={x(n) + 8} y={y(variavel[n]) + 4} cor={OURO} peso={700}>renda variável</Texto>
      <line x1={e.l} x2={W - e.r} y1={H - e.b} y2={H - e.b} style={{ stroke: REGUA }} />
      <Texto x={e.l} y={H - 30}>início</Texto>
      <Texto x={W - e.r} y={H - 30} ancora="end">anos depois</Texto>
      <Texto x={(e.l + W - e.r) / 2} y={H - 4} ancora="middle">tempo</Texto>
    </Moldura>
  );
}

export function FiguraArtigo({ nome }: { nome: NomeFigura }) {
  switch (nome) {
    case "juros-simples-composto":
      return <JurosSimplesComposto />;
    case "diversificacao":
      return <Diversificacao />;
    case "inflacao-poder-de-compra":
      return <InflacaoPoderDeCompra />;
    case "dividendo-antes-depois":
      return <DividendoAntesDepois />;
    case "renda-fixa-variavel":
      return <RendaFixaVariavel />;
  }
}
