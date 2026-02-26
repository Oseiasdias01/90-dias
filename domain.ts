// src/lib/domain.ts
// Motor de domínio financeiro — processa comandos e calcula métricas

import { prisma } from "./prisma";
import { Decimal } from "@prisma/client/runtime/library";

// ── Tipos ─────────────────────────────────────────────────────────────────

export interface DomainResult {
  phone: string;
  saldoMensal: number;
  progresso: number;         // 0–100
  dividaAtual: number;
  dividaInicial: number;
  diasRestantes: number;
  statusPrograma: "ACTIVE" | "COMPLETED" | "EXPIRED";
  dashboardLink: string;
  mensagem: string;          // resposta formatada para WhatsApp
}

// ── Helpers ───────────────────────────────────────────────────────────────

function toNum(d: Decimal | number): number {
  return typeof d === "number" ? d : Number(d);
}

function brl(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function diasRestantes(startDate: Date): number {
  const end = new Date(startDate);
  end.setDate(end.getDate() + 90);
  const diff = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  return Math.max(0, diff);
}

// ── Upsert do usuário ─────────────────────────────────────────────────────

async function getOrCreateUser(phone: string) {
  return prisma.user.upsert({
    where: { phone },
    update: {},
    create: { phone },
    include: { debts: true, transactions: true },
  });
}

// ── Cálculo de métricas ───────────────────────────────────────────────────

async function calcMetrics(phone: string) {
  const user = await prisma.user.findUnique({
    where: { phone },
    include: {
      debts: { where: { status: "ACTIVE" } },
      transactions: true,
    },
  });

  if (!user) throw new Error("Usuário não encontrado");

  const salary = toNum(user.salary);

  // Obrigações fixas (isAutoRecurring = true)
  const obrigacoes = user.debts
    .filter((d) => d.isAutoRecurring)
    .reduce((acc, d) => acc + toNum(d.installmentValue), 0);

  // Gastos avulsos do mês corrente
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const gastosMes = user.transactions
    .filter(
      (t) =>
        t.type === "expense" && new Date(t.date) >= startOfMonth
    )
    .reduce((acc, t) => acc + toNum(t.amount), 0);

  // Receitas extras do mês
  const receitasExtras = user.transactions
    .filter(
      (t) =>
        t.type === "income" && new Date(t.date) >= startOfMonth
    )
    .reduce((acc, t) => acc + toNum(t.amount), 0);

  const saldoMensal = salary + receitasExtras - obrigacoes - gastosMes;

  // Dívidas amortizáveis
  const dividaAtual = user.debts
    .filter((d) => !d.isAutoRecurring)
    .reduce(
      (acc, d) => acc + toNum(d.installmentValue) * d.remainingInstallments,
      0
    );

  const dividaInicial = toNum(user.initialDebtAmount);
  const progresso =
    dividaInicial > 0
      ? Math.min(100, ((dividaInicial - dividaAtual) / dividaInicial) * 100)
      : 0;

  const dias = diasRestantes(user.programStartDate);
  const statusPrograma: DomainResult["statusPrograma"] =
    progresso >= 100 ? "COMPLETED" : dias <= 0 ? "EXPIRED" : "ACTIVE";

  return {
    user,
    saldoMensal,
    progresso,
    dividaAtual,
    dividaInicial,
    dias,
    statusPrograma,
  };
}

// ── Formatação da resposta WhatsApp ───────────────────────────────────────

function formatResponse(m: Awaited<ReturnType<typeof calcMetrics>>): string {
  const statusEmoji =
    m.statusPrograma === "COMPLETED"
      ? "🏆"
      : m.statusPrograma === "EXPIRED"
      ? "⏰"
      : "🔥";

  const saldoEmoji = m.saldoMensal >= 0 ? "✅" : "⚠️";

  const link = `${process.env.BASE_URL}/user/${m.user.id}`;

  return (
    `📊 *PROGRAMA 90 DIAS*\n\n` +
    `${saldoEmoji} Saldo Mensal: *${brl(m.saldoMensal)}*\n` +
    `📉 Dívida Atual: *${brl(m.dividaAtual)}*\n` +
    `📈 Progresso: *${m.progresso.toFixed(1).replace(".", ",")}%*\n` +
    `⏳ Dias Restantes: *${m.dias}*\n` +
    `${statusEmoji} Status: *${m.statusPrograma}*\n\n` +
    `🔗 Painel completo:\n${link}`
  );
}

// ── Parser de comandos ────────────────────────────────────────────────────

function parseCommand(raw: string): { cmd: string; args: string[] } {
  // Normaliza espaços, aceita vírgula como decimal
  const normalized = raw.trim().replace(/\s+/g, " ").toUpperCase();
  const parts = normalized.split(" ");
  return { cmd: parts[0], args: parts.slice(1) };
}

function parseValue(str: string): number {
  return parseFloat(str.replace(",", ".").replace(/[^0-9.]/g, ""));
}

// ── Handler principal ─────────────────────────────────────────────────────

export async function handleCommand(
  phone: string,
  message: string
): Promise<DomainResult> {
  const { cmd, args } = parseCommand(message);

  // Garante que o usuário existe
  await getOrCreateUser(phone);

  switch (cmd) {
    // ── SALARIO {valor} ─────────────────────────────────────────────────
    case "SALARIO": {
      const valor = parseValue(args[0] ?? "0");
      if (!valor || valor <= 0) throw new Error("Valor inválido. Use: SALARIO 5000");
      await prisma.user.update({
        where: { phone },
        data: { salary: valor },
      });
      break;
    }

    // ── GASTO {valor} {descricao} ───────────────────────────────────────
    case "GASTO": {
      const valor = parseValue(args[0] ?? "0");
      const desc = args.slice(1).join(" ") || "Gasto avulso";
      if (!valor || valor <= 0) throw new Error("Valor inválido. Use: GASTO 50 Almoço");
      const user = await prisma.user.findUnique({ where: { phone } });
      await prisma.transaction.create({
        data: {
          userId: user!.id,
          type: "expense",
          amount: valor,
          description: desc,
        },
      });
      break;
    }

    // ── RECEITA {valor} {descricao} ─────────────────────────────────────
    case "RECEITA": {
      const valor = parseValue(args[0] ?? "0");
      const desc = args.slice(1).join(" ") || "Receita extra";
      if (!valor || valor <= 0) throw new Error("Valor inválido. Use: RECEITA 200 Freelance");
      const user = await prisma.user.findUnique({ where: { phone } });
      await prisma.transaction.create({
        data: {
          userId: user!.id,
          type: "income",
          amount: valor,
          description: desc,
        },
      });
      break;
    }

    // ── DIVIDA {valor} {parcelas} {descricao} ───────────────────────────
    case "DIVIDA": {
      const valor = parseValue(args[0] ?? "0");
      const parcelas = parseInt(args[1] ?? "0", 10);
      const desc = args.slice(2).join(" ") || "Dívida";
      if (!valor || valor <= 0) throw new Error("Use: DIVIDA 500 12 Financiamento");
      if (!parcelas || parcelas <= 0) throw new Error("Número de parcelas inválido.");

      const user = await prisma.user.findUnique({ where: { phone } });
      const debtTotal = valor * parcelas;

      await prisma.$transaction([
        prisma.debt.create({
          data: {
            userId: user!.id,
            description: desc,
            installmentValue: valor,
            remainingInstallments: parcelas,
            isAutoRecurring: false,
          },
        }),
        // Atualiza dívida inicial somando o novo valor total
        prisma.user.update({
          where: { phone },
          data: {
            initialDebtAmount: {
              increment: debtTotal,
            },
          },
        }),
      ]);
      break;
    }

    // ── FIXA {valor} {descricao} ────────────────────────────────────────
    case "FIXA": {
      const valor = parseValue(args[0] ?? "0");
      const desc = args.slice(1).join(" ") || "Despesa fixa";
      if (!valor || valor <= 0) throw new Error("Use: FIXA 150 Internet");
      const user = await prisma.user.findUnique({ where: { phone } });
      await prisma.debt.create({
        data: {
          userId: user!.id,
          description: desc,
          installmentValue: valor,
          remainingInstallments: 0,
          isAutoRecurring: true,
        },
      });
      break;
    }

    // ── PAGAMENTO {id_ou_nome} ──────────────────────────────────────────
    case "PAGAMENTO": {
      const target = args.join(" ").toLowerCase();
      if (!target) throw new Error("Use: PAGAMENTO Financiamento");

      const user = await prisma.user.findUnique({
        where: { phone },
        include: { debts: { where: { status: "ACTIVE", isAutoRecurring: false } } },
      });

      // Busca por ID exato ou por nome (contains)
      const debt = user?.debts.find(
        (d) =>
          d.id === target ||
          d.description.toLowerCase().includes(target)
      );

      if (!debt) throw new Error(`Dívida "${target}" não encontrada.`);

      const novasParcelas = debt.remainingInstallments - 1;
      await prisma.debt.update({
        where: { id: debt.id },
        data: {
          remainingInstallments: novasParcelas,
          status: novasParcelas <= 0 ? "PAID" : "ACTIVE",
        },
      });
      break;
    }

    // ── STATUS ──────────────────────────────────────────────────────────
    case "STATUS":
      break; // Apenas calcula métricas

    default:
      throw new Error(
        `Comando desconhecido: *${cmd}*\n\n` +
          `Comandos disponíveis:\n` +
          `• SALARIO {valor}\n` +
          `• GASTO {valor} {descrição}\n` +
          `• RECEITA {valor} {descrição}\n` +
          `• DIVIDA {valor} {parcelas} {descrição}\n` +
          `• FIXA {valor} {descrição}\n` +
          `• PAGAMENTO {nome}\n` +
          `• STATUS`
      );
  }

  // Recalcula métricas após o comando
  const metrics = await calcMetrics(phone);
  const mensagem = formatResponse(metrics);

  return {
    phone,
    saldoMensal: metrics.saldoMensal,
    progresso: metrics.progresso,
    dividaAtual: metrics.dividaAtual,
    dividaInicial: metrics.dividaInicial,
    diasRestantes: metrics.dias,
    statusPrograma: metrics.statusPrograma,
    dashboardLink: `${process.env.BASE_URL}/user/${metrics.user.id}`,
    mensagem,
  };
}
