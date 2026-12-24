"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import DataTable, { Column } from "@/components/shared/DataTable";
import ErrorState from "@/components/shared/ErrorState";
import { FreeMonthsPicker } from "@/components/admin/ExtendPartnerAccessModal";
import { useAuth } from "@/hooks/useAuth";
import { bffFetch } from "@/lib/bff";
import { DEFAULT_PARTNER_FREE_MONTHS, describePartnerAccess, type PartnerFreeMonths } from "@/lib/partnerAccess";
import { generatePassword } from "@/lib/password";

/** Logins distributors use at partner.aivory.uk. All logins of a company see the same data. */

const PARTNER_URL = "https://partner.aivory.uk";

interface Login extends Record<string, unknown> {
  id: string;
  email: string;
  company_name: string;
  isActive: boolean;
  partner_expires_at: string | null;
  created_at: string;
}

interface Credentials {
  company: string;
  email: string;
  password: string;
  isNew: boolean;
}

type Pending = { login: Login; action: "reset" | "suspend" };

const inputClass =
  "w-full rounded-lg border border-white/[0.07] bg-white/5 px-3 py-2 text-sm text-gray-200 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#b7cba6]/50";
const buttonClass =
  "whitespace-nowrap rounded-lg border border-white/[0.1] px-3 py-1 text-xs text-gray-300 transition-colors hover:bg-white/5 disabled:opacity-50";

async function call(path: string, method: string, body?: unknown) {
  const response = await bffFetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data?.error ?? data?.detail;
    throw new Error(typeof detail === "string" ? detail : `Request failed (${response.status})`);
  }
  return data;
}

export default function DistributorsPage() {
  const { role, isLoading: roleLoading } = useAuth();
  const [logins, setLogins] = useState<Login[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [months, setMonths] = useState<PartnerFreeMonths>(DEFAULT_PARTNER_FREE_MONTHS);
  // Shown until dismissed: the password cannot be read again afterwards.
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await call("/api/admin/admin-accounts", "GET");
      const rows: (Login & { account_type: string })[] = data.admins ?? [];
      setLogins(rows.filter((r) => r.account_type === "partner"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load distributors");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const show = (next: Credentials) => {
    setCopied(false);
    setCredentials(next);
  };

  // One spelling per company, so a second login joins it instead of standing apart.
  const companies = [
    ...new Map(logins.map((l) => [(l.company_name ?? "").trim().toLowerCase(), (l.company_name ?? "").trim()])),
  ].sort((a, b) => a[1].localeCompare(b[1]));

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const typed = company.trim().replace(/\s+/g, " ");
      const name = companies.find(([key]) => key === typed.toLowerCase())?.[1] ?? typed;
      const address = email.trim().toLowerCase();
      const password = generatePassword();
      await call("/api/admin/create", "POST", {
        email: address,
        password,
        accountType: "partner",
        companyName: name,
        freeMonths: months,
      });
      show({ company: name, email: address, password, isNew: true });
      setCompany("");
      setEmail("");
      await load();
    });
  };

  const confirm = () => {
    if (!pending) return;
    const { login, action } = pending;
    run(async () => {
      if (action === "suspend") {
        await call(`/api/admin/admin-accounts/${login.id}/suspend`, "PATCH");
      } else {
        const data = await call(`/api/admin/users/${login.id}/reset-password`, "POST", { mode: "generate" });
        show({ company: login.company_name, email: login.email, password: data.password, isNew: false });
      }
      setPending(null);
      await load();
    });
  };

  const reactivate = (login: Login) =>
    run(async () => {
      await call(`/api/admin/admin-accounts/${login.id}/reactivate`, "PATCH");
      await load();
    });

  const ask = (login: Login, action: Pending["action"]) => {
    setActionError(null);
    setPending({ login, action });
  };

  const columns: Column<Login>[] = [
    {
      key: "company_name",
      header: "Distributor",
      sortable: true,
      render: (l) => <span className="text-gray-100">{l.company_name}</span>,
    },
    { key: "email", header: "Email", sortable: true },
    {
      key: "partner_expires_at",
      header: "User dashboard access",
      render: (l) => describePartnerAccess(l.partner_expires_at)?.label ?? "—",
    },
    {
      key: "created_at",
      header: "Added",
      sortable: true,
      render: (l) => new Date(l.created_at).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" }),
    },
    {
      key: "isActive",
      header: "Status",
      render: (l) => (
        <span className={l.isActive ? "text-[#b7cba6]" : "text-gray-400"}>
          {l.isActive ? "active" : "suspended"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (l) => (
        <div className="flex justify-end gap-2">
          <button type="button" disabled={busy} className={buttonClass} onClick={() => ask(l, "reset")}>
            New password
          </button>
          <button type="button" disabled={busy} className={buttonClass}
            onClick={() => (l.isActive ? ask(l, "suspend") : reactivate(l))}>
            {l.isActive ? "Suspend" : "Reactivate"}
          </button>
        </div>
      ),
    },
  ];

  if (!roleLoading && role !== "superadmin") {
    return <p className="py-24 text-center text-sm text-gray-400">Only superadmins can manage distributor logins.</p>;
  }

  const wanted = query.trim().toLowerCase();
  const shown = logins.filter((l) =>
    [l.company_name, l.email].some((v) => v?.toLowerCase().includes(wanted))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">Distributors</h1>
        <p className="mt-1 text-sm text-gray-400">
          Logins for partner.aivory.uk. Every login of the same company sees the same affiliates and commission.
        </p>
      </div>

      <form onSubmit={create} className="space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="text-sm font-medium text-gray-100">Create a login</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-xs font-medium text-gray-400">
            Distributor company
            <input required maxLength={120} list="distributor-companies" autoComplete="off"
              placeholder="PT Distributor Nusantara" value={company}
              onChange={(e) => setCompany(e.target.value)} className={`${inputClass} mt-1`} />
          </label>
          <datalist id="distributor-companies">
            {companies.map(([key, name]) => <option key={key} value={name} />)}
          </datalist>
          <label className="block text-xs font-medium text-gray-400">
            Login email
            <input required type="email" maxLength={200} autoComplete="off" value={email}
              onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mt-1`} />
          </label>
        </div>
        <div className="max-w-md">
          <FreeMonthsPicker value={months} onChange={setMonths} />
          <p className="mt-1.5 text-xs text-gray-500">
            The login also opens the Aivory user dashboard at Enterprise level, free for this long. Access to
            partner.aivory.uk does not run out.
          </p>
        </div>
        <button type="submit" disabled={busy}
          className="rounded-lg bg-[#b7cba6] px-4 py-2 text-sm font-medium text-[#1d1d1b] disabled:opacity-50">
          {busy ? "Working…" : "Create login"}
        </button>
      </form>

      {credentials && (
        <div role="status" className="rounded-2xl border border-[#b7cba6]/40 bg-[#b7cba6]/10 p-5">
          <p className="text-sm text-gray-200">
            {credentials.isNew ? "Login" : "New password"} for {credentials.company}. Copy it now and send it to them
            privately. The password is not shown again.
          </p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-gray-400">Address</dt>
            <dd className="text-gray-100">{PARTNER_URL}</dd>
            <dt className="text-gray-400">Email</dt>
            <dd className="break-all text-gray-100">{credentials.email}</dd>
            <dt className="text-gray-400">Password</dt>
            <dd><code className="break-all font-mono text-gray-100">{credentials.password}</code></dd>
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className={buttonClass}
              onClick={async () => {
                await navigator.clipboard.writeText(
                  `${PARTNER_URL}\nEmail: ${credentials.email}\nPassword: ${credentials.password}`
                );
                setCopied(true);
              }}>
              {copied ? "Copied" : "Copy all"}
            </button>
            {credentials.isNew && (
              <Link href="/dashboard/partner-pins" className={buttonClass}>Go to Distributor PINs</Link>
            )}
            <button type="button" className={buttonClass} onClick={() => setCredentials(null)}>Done</button>
          </div>
        </div>
      )}

      {pending && (
        <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-5">
          <p className="text-sm text-gray-200">
            {pending.action === "suspend"
              ? `Suspend ${pending.login.email}? They can no longer use the partner dashboard. Affiliate codes keep working.`
              : `Make a new password for ${pending.login.email}? The current one stops working and they are signed out.`}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} className={buttonClass} onClick={confirm}>
              {pending.action === "suspend" ? "Suspend login" : "Make new password"}
            </button>
            <button type="button" disabled={busy} className={buttonClass} onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {actionError && <p role="alert" className="text-sm text-red-400">{actionError}</p>}

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <DataTable columns={columns} data={shown} isLoading={isLoading}
          searchPlaceholder="Search distributor or email" onSearch={setQuery}
          emptyMessage={logins.length ? "No login matches" : "No distributor logins yet"} />
      )}
    </div>
  );
}
