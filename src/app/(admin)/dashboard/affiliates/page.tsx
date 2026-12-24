"use client";
import React, { useCallback, useEffect, useState } from "react";
import DataTable, { Column } from "@/components/shared/DataTable";
import ErrorState from "@/components/shared/ErrorState";
import { bffFetch } from "@/lib/bff";
import { downloadCsv } from "@/lib/csv";

/** Every affiliate, across all distributors. Distributors manage them at partner.aivory.uk. */

interface Affiliate extends Record<string, unknown> {
  id: string;
  name: string;
  company_name: string;
  email: string | null;
  phone: string | null;
  code: string | null;
  active: boolean;
  applied_users: number;
  checkout_users: number;
  paid_users: number;
  revenue_usd: number;
  conversion_rate: number;
  created_at: string;
}

const usd = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD" });

const columns: Column<Affiliate>[] = [
  {
    key: "name",
    header: "Name",
    sortable: true,
    render: (a) => <span className="whitespace-nowrap text-gray-100">{a.name}</span>,
  },
  {
    key: "phone",
    header: "Phone",
    render: (a) =>
      a.phone ? (
        <a href={`tel:${a.phone.replace(/[^+\d]/g, "")}`} className="whitespace-nowrap hover:underline">
          {a.phone}
        </a>
      ) : (
        "—"
      ),
  },
  {
    key: "email",
    header: "Email",
    render: (a) =>
      a.email ? (
        <a href={`mailto:${a.email}`} className="hover:underline">
          {a.email}
        </a>
      ) : (
        "—"
      ),
  },
  { key: "company_name", header: "Distributor", sortable: true },
  {
    key: "code",
    header: "Code",
    render: (a) => <code className="whitespace-nowrap font-mono text-xs">{a.code ?? "—"}</code>,
  },
  {
    key: "paid_users",
    header: "Lead → Checkout → Paid",
    sortable: true,
    render: (a) => (
      <div className="whitespace-nowrap">
        {a.applied_users} → {a.checkout_users} → {a.paid_users}
        <div className="text-[11px] text-gray-500">
          {Math.round(a.conversion_rate * 1000) / 10}% conversion
        </div>
      </div>
    ),
  },
  { key: "revenue_usd", header: "Sales", sortable: true, render: (a) => usd(a.revenue_usd) },
  {
    key: "active",
    header: "Status",
    render: (a) => (
      <span className={a.active ? "text-[#b7cba6]" : "text-gray-400"}>
        {a.active ? "active" : "inactive"}
      </span>
    ),
  },
  {
    key: "created_at",
    header: "Added",
    sortable: true,
    render: (a) => formatDate(a.created_at),
  },
];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" });

function exportCsv(rows: Affiliate[]) {
  downloadCsv(
    "aivory-affiliates",
    ["Name", "Phone", "Email", "Distributor", "Code", "Leads", "Checkouts", "Paid",
      "Conversion (%)", "Sales (USD)", "Status", "Added"],
    rows.map((a) => [
      a.name, a.phone, a.email, a.company_name, a.code, a.applied_users, a.checkout_users,
      a.paid_users, Math.round(a.conversion_rate * 1000) / 10, a.revenue_usd,
      a.active ? "active" : "inactive", formatDate(a.created_at),
    ])
  );
}

export default function AffiliatesPage() {
  const [rows, setRows] = useState<Affiliate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [company, setCompany] = useState("");

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await bffFetch("/api/admin/affiliates");
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || `Failed to load affiliates (${response.status})`);
      }
      setRows(data.affiliates ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load affiliates");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Company names are matched without case everywhere else, so list each once.
  const companies = [...new Map(rows.map((r) => [r.company_name.toLowerCase(), r.company_name]))].sort(
    (a, b) => a[1].localeCompare(b[1])
  );
  const wanted = query.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (!company || r.company_name.toLowerCase() === company) &&
      [r.name, r.phone, r.email, r.code, r.company_name].some((v) => v?.toLowerCase().includes(wanted))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">
          Affiliates <span className="font-normal text-gray-500">({shown.length})</span>
        </h1>
        <p className="mt-1 text-sm text-gray-400">
          Every affiliate from every distributor. Distributors add and edit them at partner.aivory.uk.
        </p>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <DataTable
          columns={columns}
          data={shown}
          isLoading={isLoading}
          searchPlaceholder="Search name, phone, email, code or distributor"
          onSearch={setQuery}
          filterSlot={
            <select
              aria-label="Distributor"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="rounded-lg border border-white/[0.07] bg-white/5 px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-[#b7cba6]/50"
            >
              <option value="" className="bg-[#2a2a27]">All distributors</option>
              {companies.map(([key, name]) => (
                <option key={key} value={key} className="bg-[#2a2a27]">{name}</option>
              ))}
            </select>
          }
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
          emptyMessage={rows.length ? "No affiliate matches" : "No affiliates yet"}
        />
      )}
    </div>
  );
}
