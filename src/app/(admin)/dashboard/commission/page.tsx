"use client";
import React, { useCallback, useEffect, useState } from "react";
import DataTable, { Column } from "@/components/shared/DataTable";
import ErrorState from "@/components/shared/ErrorState";
import { bffFetch } from "@/lib/bff";
import { downloadCsv } from "@/lib/csv";

/** What each distributor has earned per month, and which months have been paid. */

interface Payout {
  amount_usd: number;
  amount_idr: number;
  note: string | null;
  paid_by_email: string | null;
  paid_at: string;
}

interface Month {
  month: string;
  closed: boolean;
  tier: string;
  new_customers: number;
  sales_usd: number;
  commission_usd: number;
  commission_idr: number;
  payout: Payout | null;
}

interface Row extends Month, Record<string, unknown> {
  id: string;
  company_name: string;
}

const usd = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD" });
const idr = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;
const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" });
const formatMonth = (value: string) =>
  new Date(`${value}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const isDue = (r: Row) => r.closed && !r.payout && r.commission_usd > 0;
const statusOf = (r: Row) =>
  r.payout ? "Paid" : !r.closed ? "In progress" : isDue(r) ? "To pay" : "Nothing due";

const buttonClass =
  "rounded-lg border border-white/[0.07] bg-white/5 px-3 py-1.5 text-xs text-gray-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

function exportCsv(rows: Row[]) {
  downloadCsv(
    "aivory-commission",
    ["Month", "Distributor", "Tier", "New customers", "Eligible sales (USD)", "Commission (USD)",
      "Commission (IDR)", "Status", "Paid (USD)", "Paid (IDR)", "Paid on", "Note"],
    rows.map((r) => [
      r.month, r.company_name, r.tier, r.new_customers, r.sales_usd, r.commission_usd,
      r.commission_idr, statusOf(r), r.payout?.amount_usd ?? "", r.payout?.amount_idr ?? "",
      r.payout ? formatDate(r.payout.paid_at) : "", r.payout?.note ?? "",
    ])
  );
}

export default function CommissionPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // The month being marked as paid, or having that mark removed.
  const [asking, setAsking] = useState<{ row: Row; undo: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await bffFetch("/api/admin/commission");
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || `Failed to load commission (${response.status})`);
      }
      const distributors: { company_name: string; months: Month[] }[] = data.distributors ?? [];
      setRows(
        distributors
          .flatMap((d) =>
            d.months.map((m) => ({
              ...m,
              company_name: d.company_name,
              id: `${d.company_name}-${m.month}`,
            }))
          )
          .sort((a, b) => b.month.localeCompare(a.month) || a.company_name.localeCompare(b.company_name))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load commission");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const ask = (row: Row, undo: boolean) => {
    setNote("");
    setActionError(null);
    setAsking({ row, undo });
  };

  const confirm = async () => {
    if (!asking) return;
    const { row, undo } = asking;
    setBusy(true);
    setActionError(null);
    try {
      const response = await bffFetch("/api/admin/commission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: row.company_name,
          month: row.month,
          ...(undo ? { undo: true } : { amount_usd: row.commission_usd, note: note.trim() || null }),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
      setAsking(null);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Row>[] = [
    {
      key: "month",
      header: "Month",
      sortable: true,
      render: (r) => <span className="whitespace-nowrap text-gray-100">{formatMonth(r.month)}</span>,
    },
    { key: "company_name", header: "Distributor", sortable: true },
    { key: "tier", header: "Tier" },
    { key: "new_customers", header: "New customers", sortable: true },
    { key: "sales_usd", header: "Eligible sales", sortable: true, render: (r) => usd(r.sales_usd) },
    {
      key: "commission_usd",
      header: "Commission",
      sortable: true,
      render: (r) => (
        <div className="whitespace-nowrap">
          {usd(r.commission_usd)}
          <div className="text-[11px] text-gray-500">{idr(r.commission_idr)}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <div>
          <span className={r.payout ? "text-[#b7cba6]" : isDue(r) ? "text-yellow-400" : "text-gray-400"}>
            {statusOf(r)}
          </span>
          {r.payout && (
            <div className="text-[11px] text-gray-500">
              {formatDate(r.payout.paid_at)}
              {r.payout.note ? `, ${r.payout.note}` : ""}
            </div>
          )}
          {r.payout && r.payout.amount_usd !== r.commission_usd && (
            <div className="text-[11px] text-yellow-400">{usd(r.payout.amount_usd)} was paid</div>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (r) =>
        r.payout ? (
          <button type="button" className={buttonClass} onClick={() => ask(r, true)}>
            Undo
          </button>
        ) : isDue(r) ? (
          <button type="button" className={`${buttonClass} whitespace-nowrap`} onClick={() => ask(r, false)}>
            Mark as paid
          </button>
        ) : null,
    },
  ];

  const wanted = query.trim().toLowerCase();
  const shown = rows.filter((r) => r.company_name.toLowerCase().includes(wanted));
  const due = rows.filter(isDue);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">Commission</h1>
        <p className="mt-1 text-sm text-gray-400">
          {due.length
            ? `${usd(due.reduce((sum, r) => sum + r.commission_usd, 0))} to pay (${idr(
                due.reduce((sum, r) => sum + r.commission_idr, 0)
              )}).`
            : "Nothing to pay right now."}{" "}
          Worked out from what customers paid, after discounts and refunds. Enterprise deals are not included.
        </p>
      </div>

      {asking && (
        <div className="rounded-2xl border border-white/[0.07] bg-white/5 p-5">
          <p className="text-sm text-gray-200">
            {asking.undo
              ? `Remove the paid mark from ${asking.row.company_name}, ${formatMonth(asking.row.month)}?`
              : `Mark ${usd(asking.row.commission_usd)} (${idr(asking.row.commission_idr)}) as paid to ${
                  asking.row.company_name
                } for ${formatMonth(asking.row.month)}? This only records it. Make the transfer yourself.`}
          </p>
          {!asking.undo && (
            <input
              aria-label="Note"
              placeholder="Transfer reference (optional)"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-3 w-full max-w-md rounded-lg border border-white/[0.07] bg-white/5 px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-[#b7cba6]/50"
            />
          )}
          {actionError && <p role="alert" className="mt-3 text-sm text-red-400">{actionError}</p>}
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} className={buttonClass} onClick={confirm}>
              {busy ? "Working…" : asking.undo ? "Remove mark" : "Mark as paid"}
            </button>
            <button type="button" disabled={busy} className={buttonClass} onClick={() => setAsking(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <DataTable
          columns={columns}
          data={shown}
          isLoading={isLoading}
          searchPlaceholder="Search distributor"
          onSearch={setQuery}
          actionSlot={
            <button
              type="button"
              onClick={() => exportCsv(shown)}
              disabled={shown.length === 0}
              className="rounded-lg border border-white/[0.07] bg-white/5 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Export CSV
            </button>
          }
          emptyMessage={rows.length ? "No distributor matches" : "No distributor has affiliates yet"}
        />
      )}
    </div>
  );
}
