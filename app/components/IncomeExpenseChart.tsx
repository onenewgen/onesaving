"use client"

import React, { useMemo } from "react";

type Tx = {
  id: string;
  type: "income" | "expense";
  amount: number;
  date: string; // YYYY-MM-DD
};

const fmt = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

export default function IncomeExpenseChart({
  transactions,
  mode = "monthly",
  year,
}: {
  transactions: Tx[];
  mode?: "monthly" | "yearly";
  year?: number;
}) {
  const series = useMemo(() => {
    if (mode === "yearly") {
      const map = new Map<number, { income: number; expense: number }>();
      for (const tx of transactions) {
        const y = new Date(tx.date).getFullYear();
        const cur = map.get(y) ?? { income: 0, expense: 0 };
        if (tx.type === "income") cur.income += tx.amount;
        else cur.expense += tx.amount;
        map.set(y, cur);
      }
      const years = Array.from(map.keys()).sort((a, b) => a - b).slice(-6);
      return years.map((y) => ({
        label: String(y),
        income: map.get(y)!.income,
        expense: map.get(y)!.expense,
      }));
    }

    const y = year ?? new Date().getFullYear();
    const months = Array.from({ length: 12 }, () => ({ income: 0, expense: 0 }));
    for (const tx of transactions) {
      const d = new Date(tx.date);
      if (d.getFullYear() !== y) continue;
      const m = d.getMonth();
      if (tx.type === "income") months[m].income += tx.amount;
      else months[m].expense += tx.amount;
    }
    return months.map((m, i) => ({
      label: new Date(y, i, 1).toLocaleString("th-TH", { month: "short" }),
      income: m.income,
      expense: m.expense,
    }));
  }, [transactions, mode, year]);

  const VW = 600;
  const VH = 220;
  const padX = 8;
  const padY = 30;
  const innerW = VW - padX * 2;
  const innerH = VH - padY * 2;

  const max = Math.max(1, ...series.flatMap((s) => [s.income, s.expense]));
  const colW = innerW / series.length;
  const barW = Math.max(4, Math.min(20, colW / 2.6));
  const gap = barW * 0.3;

  const hasAny = series.some((s) => s.income > 0 || s.expense > 0);

  if (!hasAny) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground">
        ยังไม่มีข้อมูล
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="mb-2 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          รายรับ
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
          รายจ่าย
        </span>
      </div>
      <svg
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full"
        aria-label="income expense chart"
      >
        {/* Horizontal grid lines */}
        {[0.25, 0.5, 0.75, 1].map((f) => {
          const y = padY + innerH * (1 - f);
          return (
            <line
              key={f}
              x1={padX}
              y1={y}
              x2={VW - padX}
              y2={y}
              stroke="#e5e7eb"
              strokeWidth={1}
            />
          );
        })}

        <g transform={`translate(${padX}, ${padY})`}>
          {series.map((s, i) => {
            const cx = (i + 0.5) * colW;
            const incH = (s.income / max) * innerH;
            const expH = (s.expense / max) * innerH;
            const incX = cx - barW - gap / 2;
            const expX = cx + gap / 2;

            return (
              <g key={s.label}>
                {/* income bar */}
                {s.income > 0 && (
                  <>
                    <rect
                      x={incX}
                      y={innerH - incH}
                      width={barW}
                      height={incH}
                      rx={3}
                      fill="#10b981"
                    />
                    {incH > 18 && (
                      <text
                        x={incX + barW / 2}
                        y={innerH - incH - 4}
                        fontSize={9}
                        textAnchor="middle"
                        fill="#065f46"
                      >
                        {fmt.format(s.income)}
                      </text>
                    )}
                  </>
                )}

                {/* expense bar */}
                {s.expense > 0 && (
                  <>
                    <rect
                      x={expX}
                      y={innerH - expH}
                      width={barW}
                      height={expH}
                      rx={3}
                      fill="#ef4444"
                    />
                    {expH > 18 && (
                      <text
                        x={expX + barW / 2}
                        y={innerH - expH - 4}
                        fontSize={9}
                        textAnchor="middle"
                        fill="#7f1d1d"
                      >
                        {fmt.format(s.expense)}
                      </text>
                    )}
                  </>
                )}

                {/* x-axis label */}
                <text
                  x={cx}
                  y={innerH + 16}
                  fontSize={10}
                  textAnchor="middle"
                  fill="#6b7280"
                >
                  {s.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
