/**
 * Mercados de fora disponiveis no Vestra Challenge. O ticker segue o
 * formato do Yahoo Finance (codigo + ponto + sufixo da bolsa). O preco e
 * convertido pra reais dentro do banco (garantir_cotacao_global), na
 * cotacao do dia, entao o ranking compara tudo na mesma moeda.
 */
export type AtivoGlobal = { ticker: string; nome: string };

export type MercadoGlobal = {
  id: string;
  pais: string;
  bolsa: string;
  moeda: string;
  ativos: AtivoGlobal[];
};

export const MERCADOS_GLOBAIS: MercadoGlobal[] = [
  {
    id: "jp",
    pais: "Japão",
    bolsa: "Tóquio",
    moeda: "JPY",
    ativos: [
      { ticker: "7203.T", nome: "Toyota" },
      { ticker: "6758.T", nome: "Sony" },
      { ticker: "7974.T", nome: "Nintendo" },
      { ticker: "9984.T", nome: "SoftBank Group" },
    ],
  },
  {
    id: "cn",
    pais: "China",
    bolsa: "Xangai e Shenzhen",
    moeda: "CNY",
    ativos: [
      { ticker: "600519.SS", nome: "Kweichow Moutai" },
      { ticker: "601318.SS", nome: "Ping An Seguros" },
      { ticker: "300750.SZ", nome: "CATL (baterias)" },
      { ticker: "000858.SZ", nome: "Wuliangye" },
    ],
  },
  {
    id: "hk",
    pais: "Hong Kong",
    bolsa: "Hong Kong",
    moeda: "HKD",
    ativos: [
      { ticker: "0700.HK", nome: "Tencent" },
      { ticker: "9988.HK", nome: "Alibaba" },
      { ticker: "1211.HK", nome: "BYD" },
      { ticker: "1810.HK", nome: "Xiaomi" },
    ],
  },
  {
    id: "kr",
    pais: "Coreia do Sul",
    bolsa: "Seul",
    moeda: "KRW",
    ativos: [
      { ticker: "005930.KS", nome: "Samsung Electronics" },
      { ticker: "000660.KS", nome: "SK Hynix" },
    ],
  },
  {
    id: "in",
    pais: "Índia",
    bolsa: "NSE",
    moeda: "INR",
    ativos: [
      { ticker: "RELIANCE.NS", nome: "Reliance Industries" },
      { ticker: "TCS.NS", nome: "Tata Consultancy" },
      { ticker: "INFY.NS", nome: "Infosys" },
    ],
  },
  {
    id: "gb",
    pais: "Reino Unido",
    bolsa: "Londres",
    moeda: "GBP",
    ativos: [
      { ticker: "AZN.L", nome: "AstraZeneca" },
      { ticker: "SHEL.L", nome: "Shell" },
      { ticker: "HSBA.L", nome: "HSBC" },
    ],
  },
  {
    id: "de",
    pais: "Alemanha",
    bolsa: "Frankfurt",
    moeda: "EUR",
    ativos: [
      { ticker: "SAP.DE", nome: "SAP" },
      { ticker: "SIE.DE", nome: "Siemens" },
      { ticker: "VOW3.DE", nome: "Volkswagen" },
    ],
  },
  {
    id: "fr",
    pais: "França",
    bolsa: "Paris",
    moeda: "EUR",
    ativos: [
      { ticker: "MC.PA", nome: "LVMH" },
      { ticker: "OR.PA", nome: "L'Oréal" },
      { ticker: "AIR.PA", nome: "Airbus" },
    ],
  },
  {
    id: "ca",
    pais: "Canadá",
    bolsa: "Toronto",
    moeda: "CAD",
    ativos: [
      { ticker: "SHOP.TO", nome: "Shopify" },
      { ticker: "RY.TO", nome: "Royal Bank of Canada" },
    ],
  },
  {
    id: "au",
    pais: "Austrália",
    bolsa: "Sydney",
    moeda: "AUD",
    ativos: [
      { ticker: "BHP.AX", nome: "BHP" },
      { ticker: "CBA.AX", nome: "Commonwealth Bank" },
    ],
  },
];

/** Sufixos de bolsa aceitos, os mesmos que o banco reconhece. */
export const SUFIXOS_GLOBAIS = "T|HK|SS|SZ|KS|L|DE|PA|TO|AX|NS";
