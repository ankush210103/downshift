-- Downshift database schema (Supabase / any Postgres 14+).
-- Run once in the Supabase SQL editor. The app talks to these tables only
-- with the service-role key from the server; RLS is on with no policies, so the
-- public anon key can read nothing.

create table if not exists reports (
  id          text primary key,
  workload    jsonb not null,          -- inputs only: models, volumes, shares. No personal data.
  created_at  timestamptz not null default now()
);

create table if not exists leads (
  id                   bigint generated always as identity primary key,
  report_id            text not null,
  email                text not null,
  company              text,
  role                 text,
  spend_band           text,
  kind                 text not null check (kind in ('report', 'price-alert', 'call')),
  monthly_savings_usd  integer not null,
  current_monthly_usd  integer not null,
  ip_hash              text,
  created_at           timestamptz not null default now()
);
create index if not exists leads_savings_idx on leads (monthly_savings_usd desc);

-- Fixed-window rate limiter: one row per (bucket, hashed IP).
create table if not exists rate_limits (
  key        text primary key,
  count      integer not null,
  reset_at   timestamptz not null
);

-- Daily LLM spend ledger, in micro-dollars.
create table if not exists llm_spend (
  day        date primary key,
  micro_usd  bigint not null default 0
);

alter table reports     enable row level security;
alter table leads       enable row level security;
alter table rate_limits enable row level security;
alter table llm_spend   enable row level security;

-- Returns true if this hit is within the limit. Atomic under concurrency.
create or replace function hit_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql as $$
declare v_count int;
begin
  insert into rate_limits as r (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set count    = case when r.reset_at < now() then 1 else r.count + 1 end,
        reset_at = case when r.reset_at < now() then now() + make_interval(secs => p_window_seconds) else r.reset_at end
  returning count into v_count;
  return v_count <= p_max;
end $$;

-- Reserve budget before an LLM call. Refuses (returns false) if it would cross the cap.
create or replace function reserve_llm_spend(p_day date, p_micro_usd bigint, p_cap_micro_usd bigint)
returns boolean language plpgsql as $$
declare v_total bigint;
begin
  insert into llm_spend (day, micro_usd) values (p_day, 0) on conflict (day) do nothing;
  update llm_spend set micro_usd = micro_usd + p_micro_usd
   where day = p_day and micro_usd + p_micro_usd <= p_cap_micro_usd
  returning micro_usd into v_total;
  return v_total is not null;
end $$;

-- Return the unused part of a reservation once real usage is known.
create or replace function refund_llm_spend(p_day date, p_micro_usd bigint)
returns void language sql as $$
  update llm_spend set micro_usd = greatest(0, micro_usd - p_micro_usd) where day = p_day;
$$;

-- Access: only the server's service_role may touch these tables and functions.
-- Grants are explicit because newer Supabase projects don't auto-expose new
-- tables to the API roles, and functions are executable by PUBLIC by default.
grant usage on schema public to service_role;
grant select, insert, update, delete on reports, leads, rate_limits, llm_spend to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke execute on function hit_rate_limit(text, int, int), reserve_llm_spend(date, bigint, bigint), refund_llm_spend(date, bigint)
  from public, anon, authenticated;
grant execute on function hit_rate_limit(text, int, int), reserve_llm_spend(date, bigint, bigint), refund_llm_spend(date, bigint)
  to service_role;
