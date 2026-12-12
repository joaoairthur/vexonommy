-- vexonommy: schema do Supabase
-- Rode este arquivo inteiro em: Supabase > SQL Editor > New query > Run.
-- Cada espaço (casal) só enxerga os próprios dados (Row Level Security).
-- As duas pessoas do espaço são identificadas pelo papel: 'eu' (quem criou) e 'esposa' (quem entrou pelo convite).
-- Os nomes exibidos vêm da conta Google de cada um.

create extension if not exists pgcrypto;

create table couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  reserve_goal numeric(12,2) not null default 30000,
  created_at timestamptz not null default now()
);

create table members (
  user_id uuid primary key references auth.users on delete cascade,
  couple_id uuid not null references couples on delete cascade,
  display_name text not null,
  role text not null check (role in ('eu', 'esposa')),
  unique (couple_id, role)
);

create table cards (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  name text not null,
  last4 text not null,
  owner text not null check (owner in ('eu', 'esposa')),
  created_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  card_id uuid references cards on delete set null,
  payer text not null check (payer in ('eu', 'esposa')),
  title text not null,
  amount numeric(12,2) not null check (amount >= 0),
  category text not null,
  occurred_on date not null,
  created_at timestamptz not null default now()
);
create index on transactions (couple_id, occurred_on);

-- Contas fixas: aluguel, luz, financiamento do carro...
create table bills (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  name text not null,
  category text not null,
  amount numeric(12,2) not null,
  due_day int not null check (due_day between 1 and 31),
  payer text not null check (payer in ('eu', 'esposa')),
  active boolean not null default true
);

-- Uma linha por conta paga em cada mês ('YYYY-MM').
create table bill_payments (
  bill_id uuid not null references bills on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  paid_at timestamptz not null default now(),
  primary key (bill_id, month)
);

create table reserve_contributions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  who text not null check (who in ('eu', 'esposa')),
  amount numeric(12,2) not null check (amount > 0),
  contributed_on date not null default current_date
);

-- ---------- Funções ----------
create or replace function my_couple() returns uuid
language sql stable security definer set search_path = public as $$
  select couple_id from members where user_id = auth.uid()
$$;

-- Cria o casal e coloca quem chamou como 'eu'.
create or replace function create_couple(p_display_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Você já participa de um casal';
  end if;
  insert into couples default values returning id into cid;
  insert into members (user_id, couple_id, display_name, role)
  values (auth.uid(), cid, p_display_name, 'eu');
  return cid;
end $$;

-- Entra no casal pelo código de convite, como 'esposa'.
create or replace function join_couple(p_code text, p_display_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Você já participa de um casal';
  end if;
  select id into cid from couples where invite_code = upper(p_code);
  if cid is null then raise exception 'Código de convite não encontrado'; end if;
  if (select count(*) from members where couple_id = cid) >= 2 then
    raise exception 'Este casal já está completo';
  end if;
  insert into members (user_id, couple_id, display_name, role)
  values (auth.uid(), cid, p_display_name, 'esposa');
  return cid;
end $$;

-- ---------- Row Level Security ----------
alter table couples enable row level security;
alter table members enable row level security;
alter table cards enable row level security;
alter table transactions enable row level security;
alter table bills enable row level security;
alter table bill_payments enable row level security;
alter table reserve_contributions enable row level security;

create policy "ver o próprio casal" on couples for select using (id = my_couple());
create policy "editar o próprio casal" on couples for update using (id = my_couple()) with check (id = my_couple());
create policy "membros do casal" on members for select using (couple_id = my_couple() or user_id = auth.uid());
create policy "cartões do casal" on cards for all using (couple_id = my_couple()) with check (couple_id = my_couple());
create policy "lançamentos do casal" on transactions for all using (couple_id = my_couple()) with check (couple_id = my_couple());
create policy "contas do casal" on bills for all using (couple_id = my_couple()) with check (couple_id = my_couple());
create policy "pagamentos do casal" on bill_payments for all
  using (bill_id in (select id from bills where couple_id = my_couple()))
  with check (bill_id in (select id from bills where couple_id = my_couple()));
create policy "reserva do casal" on reserve_contributions for all using (couple_id = my_couple()) with check (couple_id = my_couple());

-- ---------- Tempo real (o que um muda, o outro vê na hora) ----------
alter publication supabase_realtime add table couples, members, cards, transactions, bills, bill_payments, reserve_contributions;

-- ---------- Só usuários logados podem chamar as funções ----------
revoke execute on function public.create_couple(text) from public, anon;
revoke execute on function public.join_couple(text, text) from public, anon;
revoke execute on function public.my_couple() from public, anon;
grant execute on function public.create_couple(text) to authenticated;
grant execute on function public.join_couple(text, text) to authenticated;
grant execute on function public.my_couple() to authenticated;

-- ---------- Permissões das tabelas ----------
-- Projetos novos do Supabase não liberam as tabelas sozinhos para a API.
-- Visitantes sem login não usam nada; usuários logados só o que o app usa
-- (as políticas de RLS acima limitam cada um ao próprio espaço).
revoke all on public.couples, public.members, public.cards, public.transactions,
  public.bills, public.bill_payments, public.reserve_contributions from anon;
revoke truncate, references, trigger on public.couples, public.members, public.cards, public.transactions,
  public.bills, public.bill_payments, public.reserve_contributions from authenticated;
grant select, update on public.couples to authenticated;
grant select on public.members to authenticated;
grant select, insert, update, delete on public.cards, public.transactions, public.bills,
  public.bill_payments, public.reserve_contributions to authenticated;

-- ---------- Banco e imagem do cartão ----------
alter table public.cards add column if not exists bank text;
alter table public.cards add column if not exists logo text check (logo is null or length(logo) <= 200000);
alter table public.cards alter column last4 set default '';

-- ---------- Divisão por compra e ajustes da reserva ----------
alter table public.transactions add column if not exists split_eu numeric(5,2) not null default 50
  check (split_eu >= 0 and split_eu <= 100);
alter table public.reserve_contributions drop constraint if exists reserve_contributions_amount_check;
alter table public.reserve_contributions add constraint reserve_contributions_amount_check check (amount <> 0);
alter table public.reserve_contributions add column if not exists kind text not null default 'aporte'
  check (kind in ('aporte', 'ajuste'));
alter table public.reserve_contributions add column if not exists note text;

-- ---------- Segurança (dez/2026) ----------
-- join_attempts + limite de 10 tentativas de convite por hora (join_couple devolve null p/ código errado),
-- nomes limitados a 60 caracteres, limites de tamanho em textos/valores,
-- bucket antigo "attachments" privado e sem regras abertas. Ver migrations hardening_security
-- e join_couple_count_failed_attempts no Supabase.

-- ---------- Prazo da meta da reserva ----------
alter table public.couples add column if not exists reserve_goal_month text
  check (reserve_goal_month is null or reserve_goal_month ~ '^\d{4}-(0[1-9]|1[0-2])$');

-- ---------- Divisão das contas fixas ----------
alter table public.bills add column if not exists split_eu numeric(5,2) not null default 50
  check (split_eu >= 0 and split_eu <= 100);

-- ---------- Juntar espaços (dez/2026) ----------
-- join_couple: se quem entra já tem um espaço SOZINHO, leva cartões, lançamentos, contas e reserva junto
-- (o que era dela vira "esposa", a divisão acompanha) e apaga o espaço vazio. Ver migration join_couple_merge_solo_space.
