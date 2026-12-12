import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./auth";
import {
  DEMO_APORTES,
  DEMO_BILLS,
  DEMO_CARDS,
  DEMO_NOMES,
  DEMO_PAID,
  DEMO_RESERVA_META,
  DEMO_TRANSACTIONS,
} from "./data";
import { currentMonth } from "./format";
import { supabase } from "./supabase";
import type { Aporte, Bill, BillView, Card, Category, Despesa, Transaction, Who } from "./types";

export interface CardResumo {
  card: Card;
  total: number;
  count: number;
}

export interface Reserva {
  meta: number;
  /** mês em que querem atingir a meta (AAAA-MM), ou null */
  metaMes: string | null;
  /** meses até o prazo, contando o atual (null sem prazo) */
  mesesAtePrazo: number | null;
  /** quanto guardar por mês para chegar no prazo (null sem prazo ou meta já atingida) */
  porMes: number | null;
  saldo: number;
  progresso: number;
  /** quantos meses de gastos o saldo cobre */
  meses: number;
  aportes: Aporte[];
  porPessoa: Record<Who, number>;
}

/** Filtro de pessoa usado em várias telas. */
export type Pessoa = "casal" | Who;

interface Store {
  /** dados carregados */
  ready: boolean;
  /** logado mas ainda sem casal (precisa criar ou entrar com código) */
  needsCouple: boolean;
  inviteCode: string | null;
  createCouple: () => Promise<string | null>;
  joinCouple: (code: string) => Promise<string | null>;
  /** recarrega tudo do banco */
  refresh: () => Promise<void>;
  /** quem é o usuário logado dentro do casal */
  me: Who;
  nomes: Record<Who, string>;
  /** o parceiro já entrou no casal? */
  parceiroAtivo: boolean;

  month: string;
  setMonth: (m: string) => void;

  cards: Card[];
  cardById: (id: string) => Card | undefined;
  /** todos os lançamentos (todos os meses) */
  all: Transaction[];
  /** lançamentos de cartão do mês, mais recentes primeiro */
  items: Transaction[];
  bills: BillView[];
  totalCartoes: number;
  totalContas: number;
  contasPendentes: number;
  total: number;
  porCartao: CardResumo[];
  porPessoa: Record<Who, number>;
  acerto: { de: Who; para: Who; valor: number } | null;
  /** cartões + contas fixas de um mês, para os gráficos */
  despesas: (month: string) => Despesa[];
  reserva: Reserva;

  togglePaid: (billId: string) => Promise<void>;
  addMany: (list: Transaction[]) => Promise<void>;
  /** cria o cartão e devolve o id */
  addCard: (c: Omit<Card, "id">) => Promise<string | null>;
  updateCard: (id: string, mudanca: Partial<Omit<Card, "id">>) => Promise<void>;
  /** muda campos de lançamentos (cartão, finalidade...) */
  updateTransactions: (
    ids: string[],
    mudanca: Partial<Pick<Transaction, "card" | "category" | "payer" | "split" | "title" | "amount" | "date">>,
  ) => Promise<void>;
  deleteTransactions: (ids: string[]) => Promise<void>;
  /** lançamentos do mês sem cartão (ex.: importados antes de cadastrar cartões) */
  semCartao: Transaction[];
  removeCard: (id: string) => Promise<void>;
  addBill: (b: Omit<Bill, "id">) => Promise<void>;
  removeBill: (id: string) => Promise<void>;
  /** muda a divisão (% de "eu") de uma conta fixa */
  setBillSplit: (id: string, split: number) => Promise<void>;
  /** edita uma conta fixa já lançada (valor, dia, quem paga, divisão, nome) */
  updateBill: (id: string, m: Partial<Pick<Bill, "nome" | "amount" | "dueDay" | "payer" | "split" | "category">>) => Promise<void>;
  addAporte: (amount: number, who: Who) => Promise<void>;
  /** atualiza o saldo guardado por uma pessoa para o valor informado (lança um ajuste com a diferença) */
  ajustarReserva: (who: Who, novoSaldo: number, nota?: string) => Promise<void>;
  setMeta: (meta: number) => Promise<void>;
  setMetaMes: (mes: string | null) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

const hoje = () => new Date().toISOString().slice(0, 10);
const uid = () => `l-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const { mode, user, demoWho, status } = useAuth();
  const demo = mode === "demo";

  const [ready, setReady] = useState(demo);
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(demo ? "DEMO42" : null);
  const [me, setMe] = useState<Who>("eu");
  const [nomes, setNomes] = useState<Record<Who, string>>(DEMO_NOMES);
  const [parceiroAtivo, setParceiroAtivo] = useState(demo);

  const [month, setMonth] = useState(demo ? "2026-12" : currentMonth());
  const [cards, setCards] = useState<Card[]>(demo ? DEMO_CARDS : []);
  const [all, setAll] = useState<Transaction[]>(demo ? DEMO_TRANSACTIONS : []);
  const [billList, setBillList] = useState<Bill[]>(demo ? DEMO_BILLS : []);
  const [paid, setPaid] = useState<string[]>(demo ? DEMO_PAID : []);
  const [aportes, setAportes] = useState<Aporte[]>(demo ? DEMO_APORTES : []);
  const [meta, setMetaState] = useState(demo ? DEMO_RESERVA_META : 30000);
  const [metaMes, setMetaMesState] = useState<string | null>(null);

  // entra ou sai do modo demonstração
  useEffect(() => {
    if (demo) {
      setCards(DEMO_CARDS);
      setAll(DEMO_TRANSACTIONS);
      setBillList(DEMO_BILLS);
      setPaid(DEMO_PAID);
      setAportes(DEMO_APORTES);
      setMetaState(DEMO_RESERVA_META);
      setNomes(DEMO_NOMES);
      setInviteCode("DEMO42");
      setParceiroAtivo(true);
      setCoupleId(null);
      setMonth("2026-12");
      setReady(true);
    } else {
      setCards([]);
      setAll([]);
      setBillList([]);
      setPaid([]);
      setAportes([]);
      setInviteCode(null);
      setParceiroAtivo(false);
      setMonth(currentMonth());
    }
  }, [demo]);

  useEffect(() => {
    if (demo) setMe(demoWho);
  }, [demo, demoWho]);

  // ---------- carga do Supabase ----------
  const reload = useCallback(async () => {
    if (!supabase || !user) return;
    const { data: meRow } = await supabase
      .from("members")
      .select("couple_id, role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!meRow) {
      setCoupleId(null);
      setReady(true);
      return;
    }
    const cid = meRow.couple_id as string;
    setCoupleId(cid);
    setMe(meRow.role as Who);

    const [couple, members, cardsR, tx, billsR, pays, contrib] = await Promise.all([
      supabase.from("couples").select("invite_code, reserve_goal, reserve_goal_month").eq("id", cid).single(),
      supabase.from("members").select("role, display_name").eq("couple_id", cid),
      supabase.from("cards").select("*").eq("couple_id", cid).order("created_at"),
      supabase.from("transactions").select("*").eq("couple_id", cid),
      supabase.from("bills").select("*").eq("couple_id", cid).eq("active", true),
      supabase.from("bill_payments").select("bill_id, month"),
      supabase.from("reserve_contributions").select("*").eq("couple_id", cid),
    ]);

    setInviteCode(couple.data?.invite_code ?? null);
    setMetaState(Number(couple.data?.reserve_goal ?? 30000));
    setMetaMesState(couple.data?.reserve_goal_month ?? null);
    const n: Record<Who, string> = { eu: "Pessoa 1", esposa: "Pessoa 2" };
    for (const m of members.data ?? []) n[m.role as Who] = m.display_name;
    setNomes(n);
    setParceiroAtivo((members.data ?? []).length >= 2);
    setCards(
      (cardsR.data ?? []).map((c) => ({
        id: c.id,
        nome: c.name,
        final: c.last4 ?? "",
        owner: c.owner as Who,
        banco: c.bank,
        logo: c.logo,
      })),
    );
    setAll(
      (tx.data ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        date: t.occurred_on,
        amount: Number(t.amount),
        category: t.category as Category,
        payer: t.payer as Who,
        card: t.card_id ?? "",
        split: t.split_eu == null ? 50 : Number(t.split_eu),
      })),
    );
    setBillList(
      (billsR.data ?? []).map((b) => ({
        id: b.id,
        nome: b.name,
        category: b.category as Category,
        amount: Number(b.amount),
        dueDay: b.due_day,
        split: b.split_eu == null ? 50 : Number(b.split_eu),
        payer: b.payer as Who,
      })),
    );
    setPaid((pays.data ?? []).map((p) => `${p.bill_id}:${p.month}`));
    setAportes(
      (contrib.data ?? []).map((a) => ({
        id: a.id,
        date: a.contributed_on,
        amount: Number(a.amount),
        who: a.who as Who,
        tipo: (a.kind ?? "aporte") as Aporte["tipo"],
        nota: a.note,
      })),
    );
    setReady(true);
  }, [user]);

  useEffect(() => {
    if (demo || status !== "signedIn") return;
    setReady(false);
    reload();
  }, [demo, status, reload]);

  // tempo real: quando o parceiro muda algo, recarrega
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!supabase || !coupleId) return;
    const sb = supabase;
    const agendar = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(reload, 400);
    };
    const ch = sb.channel(`casal-${coupleId}`);
    for (const table of ["transactions", "bills", "cards", "reserve_contributions", "members", "couples"]) {
      const filter = table === "couples" ? `id=eq.${coupleId}` : `couple_id=eq.${coupleId}`;
      ch.on("postgres_changes", { event: "*", schema: "public", table, filter }, agendar);
    }
    ch.on("postgres_changes", { event: "*", schema: "public", table: "bill_payments" }, agendar);
    ch.subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [coupleId, reload]);

  // ---------- valores calculados ----------
  const value = useMemo<Store>(() => {
    const cardById = (id: string) => cards.find((c) => c.id === id);
    const items = all
      .filter((t) => t.date.startsWith(month))
      .sort((a, b) => b.date.localeCompare(a.date));

    const bills: BillView[] = billList
      .map((b) => ({
        ...b,
        paid: paid.includes(`${b.id}:${month}`),
        dueDate: `${month}-${String(b.dueDay).padStart(2, "0")}`,
      }))
      .sort((a, b) => a.dueDay - b.dueDay);

    const porCartao: CardResumo[] = cards.map((card) => {
      const doCartao = items.filter((t) => t.card === card.id);
      return { card, total: doCartao.reduce((s, t) => s + t.amount, 0), count: doCartao.length };
    });

    const porPessoa: Record<Who, number> = { eu: 0, esposa: 0 };
    for (const t of items) porPessoa[t.payer] += t.amount;
    for (const b of bills) porPessoa[b.payer] += b.amount;

    const totalCartoes = items.reduce((s, t) => s + t.amount, 0);
    const totalContas = bills.reduce((s, b) => s + b.amount, 0);
    const contasPendentes = bills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);
    const total = totalCartoes + totalContas;

    // acerto: quanto cada um pagou menos quanto cabe a cada um (compras e contas fixas, cada uma pela divisão escolhida)
    let devidoEu = 0;
    for (const t of items) devidoEu += (t.amount * (t.split ?? 50)) / 100;
    for (const b of bills) devidoEu += (b.amount * (b.split ?? 50)) / 100;
    const diff = porPessoa.eu - devidoEu;
    const acerto =
      Math.abs(diff) < 0.005
        ? null
        : diff > 0
          ? { de: "esposa" as Who, para: "eu" as Who, valor: diff }
          : { de: "eu" as Who, para: "esposa" as Who, valor: -diff };

    const despesas = (m: string): Despesa[] => [
      ...all
        .filter((t) => t.date.startsWith(m))
        .map((t) => ({ category: t.category, amount: t.amount, payer: t.payer })),
      ...billList.map((b) => ({ category: b.category, amount: b.amount, payer: b.payer })),
    ];

    const saldo = aportes.reduce((s, a) => s + a.amount, 0);
    const aportesPessoa: Record<Who, number> = { eu: 0, esposa: 0 };
    for (const a of aportes) aportesPessoa[a.who] += a.amount;
    // prazo: meses de hoje até o mês escolhido (inclusive). Ex.: dez/26 -> dez/27 = 13
    const hojeMes = currentMonth();
    const mesesAtePrazo = metaMes
      ? Math.max(
          0,
          (Number(metaMes.slice(0, 4)) - Number(hojeMes.slice(0, 4))) * 12 +
            (Number(metaMes.slice(5, 7)) - Number(hojeMes.slice(5, 7))) +
            1,
        )
      : null;
    const faltaMeta = Math.max(0, meta - saldo);
    const reserva: Reserva = {
      meta,
      metaMes,
      mesesAtePrazo,
      porMes: mesesAtePrazo && faltaMeta > 0 ? faltaMeta / mesesAtePrazo : null,
      saldo,
      progresso: meta > 0 ? Math.min(1, saldo / meta) : 0,
      meses: total > 0 ? saldo / total : 0,
      aportes: [...aportes].sort((a, b) => b.date.localeCompare(a.date)),
      porPessoa: aportesPessoa,
    };

    const sb = demo ? null : supabase;

    return {
      ready,
      needsCouple: !demo && ready && !coupleId,
      inviteCode,
      me,
      nomes,
      parceiroAtivo,
      month,
      setMonth,
      cards,
      cardById,
      all,
      items,
      bills,
      totalCartoes,
      totalContas,
      contasPendentes,
      total,
      porCartao,
      semCartao: items.filter((t) => !t.card || !cards.some((c) => c.id === t.card)),
      porPessoa,
      acerto,
      despesas,
      reserva,

      refresh: async () => {
        await reload();
      },
      createCouple: async () => {
        if (!sb || !user) return "Login necessário";
        const { error } = await sb.rpc("create_couple", { p_display_name: user.nome });
        if (error) return error.message;
        await reload();
        return null;
      },
      joinCouple: async (code) => {
        if (!sb || !user) return "Login necessário";
        const { data, error } = await sb.rpc("join_couple", {
          p_code: code.trim().toUpperCase(),
          p_display_name: user.nome,
        });
        if (error) return error.message;
        if (!data) return "Código de convite não encontrado";
        await reload();
        return null;
      },

      togglePaid: async (billId) => {
        const key = `${billId}:${month}`;
        const pago = paid.includes(key);
        setPaid((p) => (pago ? p.filter((k) => k !== key) : [...p, key]));
        if (!sb) return;
        if (pago) await sb.from("bill_payments").delete().eq("bill_id", billId).eq("month", month);
        else await sb.from("bill_payments").insert({ bill_id: billId, month });
      },
      addMany: async (list) => {
        if (!sb) {
          setAll((prev) => [...list.map((t) => ({ ...t, id: uid() })), ...prev]);
          return;
        }
        await sb.from("transactions").insert(
          list.map((t) => ({
            couple_id: coupleId,
            card_id: t.card || null,
            payer: t.payer,
            title: t.title,
            amount: t.amount,
            category: t.category,
            occurred_on: t.date,
            split_eu: t.split ?? 50,
          })),
        );
        await reload();
      },
      addCard: async (c) => {
        if (!sb) {
          const id = uid();
          setCards((p) => [...p, { ...c, id }]);
          return id;
        }
        const { data } = await sb
          .from("cards")
          .insert({ couple_id: coupleId, name: c.nome, last4: c.final, owner: c.owner, bank: c.banco ?? null, logo: c.logo ?? null })
          .select("id")
          .single();
        await reload();
        return (data?.id as string) ?? null;
      },
      updateCard: async (id, m) => {
        setCards((p) => p.map((c) => (c.id === id ? { ...c, ...m } : c)));
        if (!sb) return;
        const row: Record<string, unknown> = {};
        if (m.nome !== undefined) row.name = m.nome;
        if (m.final !== undefined) row.last4 = m.final;
        if (m.owner !== undefined) row.owner = m.owner;
        if (m.banco !== undefined) row.bank = m.banco;
        if (m.logo !== undefined) row.logo = m.logo;
        await sb.from("cards").update(row).eq("id", id);
      },
      updateTransactions: async (ids, m) => {
        setAll((p) => p.map((t) => (ids.includes(t.id) ? { ...t, ...m } : t)));
        if (!sb || !ids.length) return;
        const row: Record<string, unknown> = {};
        if (m.card !== undefined) row.card_id = m.card || null;
        if (m.category !== undefined) row.category = m.category;
        if (m.payer !== undefined) row.payer = m.payer;
        if (m.split !== undefined) row.split_eu = m.split;
        if (m.title !== undefined) row.title = m.title;
        if (m.amount !== undefined) row.amount = m.amount;
        if (m.date !== undefined) row.occurred_on = m.date;
        await sb.from("transactions").update(row).in("id", ids);
      },
      deleteTransactions: async (ids) => {
        setAll((p) => p.filter((t) => !ids.includes(t.id)));
        if (sb && ids.length) await sb.from("transactions").delete().in("id", ids);
      },
      removeCard: async (id) => {
        setCards((p) => p.filter((c) => c.id !== id));
        if (sb) await sb.from("cards").delete().eq("id", id);
      },
      addBill: async (b) => {
        if (!sb) {
          setBillList((p) => [...p, { ...b, id: uid() }]);
          return;
        }
        await sb.from("bills").insert({
          couple_id: coupleId,
          name: b.nome,
          category: b.category,
          amount: b.amount,
          due_day: b.dueDay,
          payer: b.payer,
          split_eu: b.split ?? 50,
        });
        await reload();
      },
      setBillSplit: async (id, split) => {
        setBillList((p) => p.map((b) => (b.id === id ? { ...b, split } : b)));
        if (sb) await sb.from("bills").update({ split_eu: split }).eq("id", id);
      },
      updateBill: async (id, m) => {
        setBillList((p) => p.map((b) => (b.id === id ? { ...b, ...m } : b)));
        if (!sb) return;
        const row: Record<string, unknown> = {};
        if (m.nome !== undefined) row.name = m.nome;
        if (m.amount !== undefined) row.amount = m.amount;
        if (m.dueDay !== undefined) row.due_day = m.dueDay;
        if (m.payer !== undefined) row.payer = m.payer;
        if (m.split !== undefined) row.split_eu = m.split;
        if (m.category !== undefined) row.category = m.category;
        await sb.from("bills").update(row).eq("id", id);
      },
      removeBill: async (id) => {
        setBillList((p) => p.filter((b) => b.id !== id));
        if (sb) await sb.from("bills").update({ active: false }).eq("id", id);
      },
      addAporte: async (amount, who) => {
        if (!sb) {
          setAportes((p) => [{ id: uid(), date: hoje(), amount, who }, ...p]);
          return;
        }
        await sb.from("reserve_contributions").insert({ couple_id: coupleId, who, amount });
        await reload();
      },
      ajustarReserva: async (who, novoSaldo, nota) => {
        const atual = aportes.filter((a) => a.who === who).reduce((x, a) => x + a.amount, 0);
        const diferenca = Math.round((novoSaldo - atual) * 100) / 100;
        if (Math.abs(diferenca) < 0.005) return;
        if (!sb) {
          setAportes((p) => [{ id: uid(), date: hoje(), amount: diferenca, who, tipo: "ajuste", nota: nota ?? null }, ...p]);
          return;
        }
        await sb
          .from("reserve_contributions")
          .insert({ couple_id: coupleId, who, amount: diferenca, kind: "ajuste", note: nota ?? null });
        await reload();
      },
      setMeta: async (m) => {
        setMetaState(m);
        if (sb && coupleId) await sb.from("couples").update({ reserve_goal: m }).eq("id", coupleId);
      },
      setMetaMes: async (mes) => {
        setMetaMesState(mes);
        if (sb && coupleId) await sb.from("couples").update({ reserve_goal_month: mes }).eq("id", coupleId);
      },
    };
  }, [
    ready,
    demo,
    coupleId,
    inviteCode,
    me,
    nomes,
    parceiroAtivo,
    month,
    cards,
    all,
    billList,
    paid,
    aportes,
    meta,
    metaMes,
    user,
    reload,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore fora do StoreProvider");
  return v;
}
