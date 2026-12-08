-- Vestra: ordens limitadas, stop gain e stop loss executam no PRECO-ALVO.
--
-- Antes: quando o alvo era atingido, a ordem executava ao preco de
-- mercado do momento (stop gain em 40,90, acao a 41: vendia a 41).
-- Agora: o banco confere que o mercado alcancou o alvo e executa
-- exatamente no preco-alvo (vende a 40,90). O preco continua sendo
-- decidido so dentro do banco, o cliente nunca informa preco.
--
-- Tambem corrige o stop loss: a ordem agora guarda o sentido do gatilho
-- (gatilho), inferido no momento da criacao, senao um stop loss (venda
-- abaixo do preco) disparava na hora.
--
-- Ainda NAO aplicado no projeto. Rodar no SQL Editor do Supabase.

alter table public.ordens_pendentes add column if not exists gatilho text
  check (gatilho in ('maior_igual','menor_igual'));

create or replace function public.comprar(p_ticker text, p_qtd integer, p_nota text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_usuario uuid := auth.uid();
  v_preco   numeric(14,2);
  v_custo   numeric(14,2);
  v_saldo   numeric(14,2);
  v_pos     public.posicoes%rowtype;
  v_nota    text := left(trim(p_nota), 280);
begin
  if v_usuario is null then
    raise exception 'Voce precisa estar logado.';
  end if;
  if p_qtd is null or p_qtd <= 0 then
    raise exception 'A quantidade precisa ser maior que zero.';
  end if;
  if v_nota = '' then
    v_nota := null;
  end if;

  v_preco := public.garantir_cotacao(upper(trim(p_ticker)));
  if v_preco is null or v_preco <= 0 then
    raise exception 'Nao consegui confirmar o preco de %. Tente de novo em instantes.', p_ticker;
  end if;

  -- Ordem limitada: executar_ordem_pendente (e so ela) define este valor
  -- local da transacao depois de confirmar, aqui dentro do banco, que o
  -- mercado alcancou o alvo. Fora disso fica vazio e vale o mercado.
  if nullif(current_setting('vestra.preco_execucao', true), '') is not null then
    v_preco := round(current_setting('vestra.preco_execucao', true)::numeric, 2);
  end if;

  v_custo := round(p_qtd * v_preco, 2);

  select saldo into v_saldo from public.perfis where id = v_usuario for update;
  if v_saldo is null then
    raise exception 'Perfil nao encontrado.';
  end if;
  if v_saldo < v_custo then
    raise exception 'Saldo insuficiente. Voce tem R$ % e precisa de R$ %.', v_saldo, v_custo;
  end if;

  update public.perfis set saldo = saldo - v_custo where id = v_usuario;

  select * into v_pos from public.posicoes
    where usuario_id = v_usuario and ticker = upper(trim(p_ticker)) for update;

  if found then
    update public.posicoes set
      quantidade  = v_pos.quantidade + p_qtd,
      preco_medio = round(
        ((v_pos.quantidade * v_pos.preco_medio) + v_custo) / (v_pos.quantidade + p_qtd), 2),
      atualizado_em = now()
    where id = v_pos.id;
  else
    insert into public.posicoes (usuario_id, ticker, quantidade, preco_medio)
    values (v_usuario, upper(trim(p_ticker)), p_qtd, v_preco);
  end if;

  insert into public.transacoes (usuario_id, ticker, tipo, quantidade, preco, total, nota)
  values (v_usuario, upper(trim(p_ticker)), 'compra', p_qtd, v_preco, v_custo, v_nota);

  return json_build_object('ok', true, 'preco', v_preco, 'custo', v_custo, 'saldo', v_saldo - v_custo);
end $$;

create or replace function public.vender(p_ticker text, p_qtd integer, p_nota text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_usuario     uuid := auth.uid();
  v_preco       numeric(14,2);
  v_valor       numeric(14,2);
  v_lucro       numeric(14,2);
  v_vendido_mes numeric(14,2);
  v_imposto     numeric(14,2) := 0;
  v_liquido     numeric(14,2);
  v_pos         public.posicoes%rowtype;
  v_nota        text := left(trim(p_nota), 280);
begin
  if v_usuario is null then
    raise exception 'Voce precisa estar logado.';
  end if;
  if p_qtd is null or p_qtd <= 0 then
    raise exception 'A quantidade precisa ser maior que zero.';
  end if;
  if v_nota = '' then
    v_nota := null;
  end if;

  v_preco := public.garantir_cotacao(upper(trim(p_ticker)));
  if v_preco is null or v_preco <= 0 then
    raise exception 'Nao consegui confirmar o preco de %. Tente de novo em instantes.', p_ticker;
  end if;

  -- Ordem limitada: executar_ordem_pendente (e so ela) define este valor
  -- local da transacao depois de confirmar, aqui dentro do banco, que o
  -- mercado alcancou o alvo. Fora disso fica vazio e vale o mercado.
  if nullif(current_setting('vestra.preco_execucao', true), '') is not null then
    v_preco := round(current_setting('vestra.preco_execucao', true)::numeric, 2);
  end if;

  select * into v_pos from public.posicoes
    where usuario_id = v_usuario and ticker = upper(trim(p_ticker)) for update;

  if not found then
    raise exception 'Voce nao tem % na carteira.', p_ticker;
  end if;
  if v_pos.quantidade < p_qtd then
    raise exception 'Voce tem apenas % cotas de %.', v_pos.quantidade, p_ticker;
  end if;

  v_valor := round(p_qtd * v_preco, 2);
  v_lucro := v_valor - round(p_qtd * v_pos.preco_medio, 2);

  select coalesce(sum(total), 0) into v_vendido_mes
    from public.transacoes
    where usuario_id = v_usuario and tipo = 'venda'
      and date_trunc('month', criado_em) = date_trunc('month', now());

  if v_lucro > 0 and (v_vendido_mes + v_valor) > 20000 then
    v_imposto := round(v_lucro * 0.15, 2);
  end if;

  v_liquido := v_valor - v_imposto;

  if v_pos.quantidade = p_qtd then
    delete from public.posicoes where id = v_pos.id;
  else
    update public.posicoes
      set quantidade = v_pos.quantidade - p_qtd, atualizado_em = now()
      where id = v_pos.id;
  end if;

  update public.perfis set saldo = saldo + v_liquido where id = v_usuario;

  insert into public.transacoes (usuario_id, ticker, tipo, quantidade, preco, total, imposto, nota)
  values (v_usuario, upper(trim(p_ticker)), 'venda', p_qtd, v_preco, v_valor, v_imposto, v_nota);

  return json_build_object('ok', true, 'preco', v_preco, 'valor', v_valor, 'imposto', v_imposto, 'liquido', v_liquido);
end $$;

create or replace function public.criar_ordem_limitada(
  p_ticker text, p_tipo text, p_qtd integer, p_preco_alvo numeric,
  p_ordem_irma_id uuid default null
)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_usuario uuid := auth.uid();
  v_id      uuid;
  v_atual   numeric;
  v_gatilho text;
begin
  if v_usuario is null then
    raise exception 'Voce precisa estar logado.';
  end if;
  if p_tipo not in ('comprar', 'vender') then
    raise exception 'Tipo de ordem invalido.';
  end if;
  if p_qtd is null or p_qtd <= 0 then
    raise exception 'A quantidade precisa ser maior que zero.';
  end if;
  if p_preco_alvo is null or p_preco_alvo <= 0 then
    raise exception 'Preco alvo invalido.';
  end if;

  -- Sentido do gatilho pelo preco de agora: venda acima do preco = stop
  -- gain (dispara ao subir), venda abaixo = stop loss (dispara ao cair).
  -- Compra abaixo do preco = limitada (dispara ao cair), acima = dispara
  -- ao subir. Sem cotacao agora, vale o padrao de cada tipo.
  begin
    v_atual := public.garantir_cotacao(upper(trim(p_ticker)));
  exception when others then
    v_atual := null;
  end;
  if v_atual is null or v_atual <= 0 then
    v_gatilho := case when p_tipo = 'vender' then 'maior_igual' else 'menor_igual' end;
  elsif p_tipo = 'vender' then
    v_gatilho := case when p_preco_alvo >= v_atual then 'maior_igual' else 'menor_igual' end;
  else
    v_gatilho := case when p_preco_alvo <= v_atual then 'menor_igual' else 'maior_igual' end;
  end if;

  insert into public.ordens_pendentes (usuario_id, ticker, tipo, quantidade, preco_alvo, ordem_irma_id, gatilho)
  values (v_usuario, p_ticker, p_tipo, p_qtd, p_preco_alvo, p_ordem_irma_id, v_gatilho)
  returning id into v_id;

  -- Liga de volta: a primeira ordem do par (stop loss ou stop gain,
  -- qual foi criada primeiro) so sabe o id da segunda depois que ela
  -- existe, entao o link mutuo e completado aqui.
  if p_ordem_irma_id is not null then
    update public.ordens_pendentes
      set ordem_irma_id = v_id
      where id = p_ordem_irma_id and usuario_id = v_usuario and ordem_irma_id is null;
  end if;

  return json_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.executar_ordem_pendente(p_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_usuario   uuid := auth.uid();
  v_ordem     public.ordens_pendentes%rowtype;
  v_resultado json;
  v_mercado   numeric;
  v_gatilho   text;
begin
  if v_usuario is null then
    raise exception 'Voce precisa estar logado.';
  end if;

  select * into v_ordem from public.ordens_pendentes
    where id = p_id and usuario_id = v_usuario and status = 'pendente'
    for update;

  if not found then
    return json_build_object('ok', false, 'motivo', 'ja_processada');
  end if;

  -- Ordem com preco-alvo: confere AQUI se o mercado alcancou o alvo e
  -- executa exatamente no preco-alvo (ex: stop gain em 40,90 e a acao
  -- bate 41: vende a 40,90). O cliente nunca informa preco.
  if not v_ordem.executar_na_abertura and v_ordem.preco_alvo is not null then
    v_mercado := public.garantir_cotacao(v_ordem.ticker);
    v_gatilho := coalesce(v_ordem.gatilho,
      case when v_ordem.tipo = 'vender' then 'maior_igual' else 'menor_igual' end);
    if v_mercado is null or v_mercado <= 0 then
      return json_build_object('ok', false, 'motivo', 'sem_cotacao');
    end if;
    if (v_gatilho = 'maior_igual' and v_mercado < v_ordem.preco_alvo)
       or (v_gatilho = 'menor_igual' and v_mercado > v_ordem.preco_alvo) then
      return json_build_object('ok', false, 'motivo', 'nao_atingiu');
    end if;
    perform set_config('vestra.preco_execucao', v_ordem.preco_alvo::text, true);
  end if;

  if v_ordem.tipo = 'comprar' then
    v_resultado := public.comprar(v_ordem.ticker, v_ordem.quantidade);
  else
    v_resultado := public.vender(v_ordem.ticker, v_ordem.quantidade);
  end if;
  perform set_config('vestra.preco_execucao', '', true);

  update public.ordens_pendentes
    set status = 'executada', executada_em = now()
    where id = p_id;

  -- Ordem irma (par stop loss/stop gain): quando uma executa, a outra
  -- perde sentido, ja nao ha mais cotas pra vender de novo.
  if v_ordem.ordem_irma_id is not null then
    update public.ordens_pendentes
      set status = 'cancelada'
      where id = v_ordem.ordem_irma_id and status = 'pendente';
  end if;

  return json_build_object('ok', true, 'resultado', v_resultado);
exception
  when others then
    -- Preco ainda nao confirma o alvo dentro do banco, saldo ou cotas
    -- insuficientes agora, etc: deixa 'pendente' pra tentar de novo na
    -- proxima visita, igual o comportamento anterior.
    return json_build_object('ok', false, 'motivo', 'falha_execucao', 'mensagem', sqlerrm);
end $$;

revoke all on function public.executar_ordem_pendente(uuid) from public;
grant execute on function public.executar_ordem_pendente(uuid) to authenticated;
