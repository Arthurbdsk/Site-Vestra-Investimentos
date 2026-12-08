-- Mercados globais no Vestra Challenge.
--
-- Ate aqui o banco so sabia o preco de acoes da B3 (brapi/Yahoo) e dos
-- EUA (finnhub). Tickers de outras bolsas, no formato do Yahoo Finance
-- (7203.T Toyota, 0700.HK Tencent, 600519.SS Moutai, 005930.KS Samsung,
-- AZN.L, SAP.DE, MC.PA, SHOP.TO, BHP.AX, RELIANCE.NS), caiam no "else
-- return null" de garantir_cotacao e a ordem era recusada.
--
-- Mudanca so aditiva: B3 e EUA seguem exatamente pelo mesmo caminho.
-- O preco continua sendo decidido aqui dentro, em reais, nunca pelo
-- navegador.

-- Cambio moeda -> real, guardado INVERTIDO (unidades da moeda por 1 R$,
-- ex: 28,2 ienes) porque cotacao_fx.taxa tem so 4 casas decimais e
-- 0,0355 (iene em R$) perderia precisao.
create or replace function public.garantir_fx_para_brl(p_moeda text)
returns numeric language plpgsql security definer set search_path = public, extensions as $$
declare
  v_par      text := 'BRL-' || upper(p_moeda);
  v_por_real numeric;
  v_idade    interval;
  v_resposta jsonb;
begin
  if upper(p_moeda) = 'BRL' then
    return 1;
  end if;
  if upper(p_moeda) not in ('USD','JPY','HKD','CNY','KRW','GBP','EUR','CAD','AUD','INR','CHF','SEK','NOK','DKK','NZD','SGD','MYR','THB','IDR','MXN','ZAR','ILS','PLN','CZK','TRY') then
    return null;
  end if;

  select taxa, now() - atualizado_em into v_por_real, v_idade
  from public.cotacao_fx where par = v_par;

  if v_por_real is not null and v_idade < interval '30 minutes' then
    return 1 / v_por_real;
  end if;

  begin
    select content::jsonb into v_resposta
    from extensions.http_get(
      'https://api.frankfurter.dev/v1/latest?from=BRL&to=' || upper(p_moeda)
    );
    if (v_resposta -> 'rates' ->> upper(p_moeda))::numeric > 0 then
      v_por_real := (v_resposta -> 'rates' ->> upper(p_moeda))::numeric;
      insert into public.cotacao_fx (par, taxa, atualizado_em)
      values (v_par, v_por_real, now())
      on conflict (par) do update set taxa = excluded.taxa, atualizado_em = excluded.atualizado_em;
    end if;
  exception when others then
    null;
  end;

  -- Se a fonte falhou, usa o ultimo valor guardado (mesmo velho) em vez de
  -- recusar a ordem; sem nenhum valor, devolve null.
  if v_por_real is null or v_por_real <= 0 then
    return null;
  end if;
  return 1 / v_por_real;
end $$;

revoke all on function public.garantir_fx_para_brl(text) from public, anon, authenticated;

create or replace function public.garantir_cotacao_global(p_ticker text)
returns numeric language plpgsql security definer set search_path = public, extensions as $$
declare
  v_cache    numeric;
  v_idade    interval;
  v_resposta jsonb;
  v_meta     jsonb;
  v_moeda    text;
  v_preco    numeric;
  v_prev     numeric;
  v_variacao numeric := 0;
  v_fx       numeric;
begin
  if p_ticker !~ '^[A-Z0-9&-]{1,14}\.(T|HK|SS|SZ|KS|KQ|NS|BO|SI|KL|BK|JK|L|DE|PA|MC|MI|AS|BR|LS|VI|HE|IR|SW|ST|OL|CO|WA|PR|IS|TO|V|AX|NZ|MX|JO|TA)$' then
    return null;
  end if;

  select preco, now() - atualizado_em into v_cache, v_idade
  from public.cotacoes where ticker = p_ticker;

  if v_cache is not null and v_idade < interval '2 minutes' then
    return v_cache;
  end if;

  begin
    select content::jsonb into v_resposta
    from extensions.http_get(
      'https://query1.finance.yahoo.com/v8/finance/chart/' || p_ticker || '?range=1d&interval=1d'
    );
    v_meta  := v_resposta -> 'chart' -> 'result' -> 0 -> 'meta';
    v_moeda := v_meta ->> 'currency';
    v_preco := (v_meta ->> 'regularMarketPrice')::numeric;
    v_prev  := (v_meta ->> 'chartPreviousClose')::numeric;
  exception when others then
    return v_cache;
  end;

  if v_preco is null or v_preco <= 0 or v_moeda is null then
    return v_cache;
  end if;
  if v_prev is not null and v_prev > 0 then
    v_variacao := round(((v_preco - v_prev) / v_prev) * 100, 2);
  end if;

  -- Londres, Joanesburgo e Tel Aviv cotam na subunidade (centavos de
  -- libra "GBp", de rand "ZAc", agorot "ILA").
  if v_moeda in ('GBp', 'ZAc', 'ILA') then
    v_preco := v_preco / 100;
    v_moeda := case v_moeda when 'GBp' then 'GBP' when 'ZAc' then 'ZAR' else 'ILS' end;
  end if;

  v_fx := public.garantir_fx_para_brl(v_moeda);
  -- Sem cambio, nao grava um preco na moeda errada: mantem o anterior.
  if v_fx is null or v_fx <= 0 then
    return v_cache;
  end if;

  v_preco := v_preco * v_fx;
  if v_preco <= 0 then
    return v_cache;
  end if;

  insert into public.cotacoes (ticker, preco, variacao, atualizado_em)
  values (p_ticker, round(v_preco, 2), v_variacao, now())
  on conflict (ticker) do update
    set preco = excluded.preco, variacao = excluded.variacao,
        atualizado_em = excluded.atualizado_em;
  return round(v_preco, 2);
end $$;

revoke all on function public.garantir_cotacao_global(text) from public, anon, authenticated;

-- garantir_cotacao: so passa a desviar os tickers com sufixo de bolsa.
create or replace function public.garantir_cotacao(p_ticker text)
returns numeric language plpgsql security definer set search_path = public, extensions as $$
declare
  v_mercado     text;
  v_token       text;
  v_preco       numeric;
  v_preco_cache numeric;
  v_idade       interval;
  v_resposta    jsonb;
  v_variacao    numeric;
  v_fx          numeric;
  v_logo        text;
  v_prev        numeric;
begin
  select preco, now() - atualizado_em into v_preco, v_idade
  from public.cotacoes where ticker = p_ticker;
  v_preco_cache := v_preco;

  -- 2 min, alinhado ao cron (que roda de 2 em 2 minutos no pregao).
  if v_preco is not null and v_idade < interval '2 minutes' then
    return v_preco;
  end if;

  -- O miolo aceita digito porque existe ticker da B3 com numero no meio:
  -- B3SA3 nao casava com [A-Z]{4} nem com [A-Z]{1,5}, caia no else e a
  -- funcao retornava null, o que fazia comprar/vender abortarem com
  -- "Nao consegui confirmar o preco" sempre que o cache passava de 5 min.
  if p_ticker ~ '^[A-Z][A-Z0-9]{3}[0-9]{1,2}$' then
    v_mercado := 'br';
  elsif p_ticker ~ '^[A-Z]{1,5}$' then
    v_mercado := 'us';
  elsif p_ticker ~ '^[A-Z0-9&-]{1,14}\.(T|HK|SS|SZ|KS|KQ|NS|BO|SI|KL|BK|JK|L|DE|PA|MC|MI|AS|BR|LS|VI|HE|IR|SW|ST|OL|CO|WA|PR|IS|TO|V|AX|NZ|MX|JO|TA)$' then
    -- Bolsas de fora (Toquio, Hong Kong, Xangai, Shenzhen, Seul, Londres,
    -- Frankfurt, Paris, Toronto, Sydney, India): sufixo do Yahoo Finance.
    return public.garantir_cotacao_global(p_ticker);
  else
    return null;
  end if;

  if v_mercado = 'br' then
    v_preco := null;
    select valor into v_token from public.segredos where chave = 'brapi_token';
    if v_token is not null then
      begin
        select content::jsonb into v_resposta
        from extensions.http_get(
          'https://brapi.dev/api/v2/stocks/quote?symbols=' || p_ticker || '&token=' || v_token
        );
        if not coalesce((v_resposta ->> 'error')::boolean, false) then
          v_preco := (v_resposta -> 'results' -> 0 -> 'data' ->> 'regularMarketPrice')::numeric;
          v_variacao := coalesce(
            (v_resposta -> 'results' -> 0 -> 'data' ->> 'regularMarketChangePercent')::numeric, 0);
          v_logo := v_resposta -> 'results' -> 0 -> 'data' ->> 'logourl';
        end if;
      exception when others then
        v_preco := null;
      end;
    end if;

    -- Fallback: Yahoo Finance (gratuito, sem chave, sem limite de cota
    -- conhecido), usado quando a brapi falha ou a cota mensal dela
    -- estoura (ja aconteceu: plano gratuito da brapi e de 15 mil
    -- requisicoes/mes).
    if v_preco is null or v_preco <= 0 then
      begin
        select content::jsonb into v_resposta
        from extensions.http_get(
          'https://query1.finance.yahoo.com/v8/finance/chart/' || p_ticker || '.SA?range=1d&interval=1d'
        );
        v_preco := (v_resposta -> 'chart' -> 'result' -> 0 -> 'meta' ->> 'regularMarketPrice')::numeric;
        v_prev := (v_resposta -> 'chart' -> 'result' -> 0 -> 'meta' ->> 'chartPreviousClose')::numeric;
        v_variacao := case when v_prev is not null and v_prev > 0
          then round(((v_preco - v_prev) / v_prev) * 100, 2)
          else 0
        end;
      exception when others then
        v_preco := null;
      end;
    end if;

    if v_preco is null or v_preco <= 0 then
      return v_preco_cache;
    end if;
  else
    select valor into v_token from public.segredos where chave = 'finnhub_token';
    if v_token is null then
      return v_preco;
    end if;

    begin
      select content::jsonb into v_resposta
      from extensions.http_get(
        'https://finnhub.io/api/v1/quote?symbol=' || p_ticker || '&token=' || v_token
      );
      v_preco := (v_resposta ->> 'c')::numeric;
      v_variacao := coalesce((v_resposta ->> 'dp')::numeric, 0);

      if v_preco is not null and v_preco > 0 then
        v_fx := public.garantir_fx_usd_brl();
        if v_fx is not null then
          v_preco := v_preco * v_fx;
        end if;
      end if;

      begin
        select content::jsonb ->> 'logo' into v_logo
        from extensions.http_get('https://finnhub.io/api/v1/stock/profile2?symbol=' || p_ticker || '&token=' || v_token);
      exception when others then
        v_logo := null;
      end;
    exception when others then
      return v_preco;
    end;
  end if;

  if v_preco is not null and v_preco > 0 then
    insert into public.cotacoes (ticker, preco, variacao, logo, atualizado_em)
    values (p_ticker, round(v_preco, 2), round(v_variacao, 2), v_logo, now())
    on conflict (ticker) do update
      set preco = excluded.preco, variacao = excluded.variacao,
          logo = coalesce(excluded.logo, public.cotacoes.logo),
          atualizado_em = excluded.atualizado_em;
    return round(v_preco, 2);
  end if;

  return v_preco_cache;
end $$;
