"use client";
import React, { useCallback, useEffect, useState } from "react";
import DataTable, { Column } from "@/components/shared/DataTable";
import ErrorState from "@/components/shared/ErrorState";
import { bffFetch } from "@/lib/bff";
import { APPLIES_TO, PRODUCT_GROUPS } from "@/lib/promoProducts";

/**
 * Distributor PINs. A PIN lets one distributor company create affiliate codes
 * at partner.aivory.uk; it fixes the discount, the products and how many
 * affiliates there can be.
 */

interface Pin extends Record<string, unknown> {
  id: string;
  company_name: string;
  pin_hint: string;
  discount_type: "percent" | "fixed_usd";
  discount_value: number;
  products: string[] | null;
  max_affiliates: number;
  used_affiliates: number;
  expires_at: string | null;
  revoked_at: string | null;
  created_by_email: string | null;
  created_at: string;
}

interface Partner {
  id: string;
  company: string;
}

const inputClass =
  "w-full rounded-lg border border-white/[0.07] bg-white/5 px-3 py-2 text-sm text-gray-200 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#b7cba6]/50";
const buttonClass =
  "rounded-lg border border-white/[0.1] px-3 py-1 text-xs text-gray-300 transition-colors hover:bg-white/5 disabled:opacity-50";

// End of the chosen day in Jakarta time, the convention the promo form uses.
const endOfDayWib = (day: string) => (day ? `${day}T23:59:59+07:00` : null);
const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" }) : "—";

function statusOf(p: Pin) {
  if (p.revoked_at) return "revoked";
  if (p.expires_at && new Date(p.expires_at).getTime() <= Date.now()) return "expired";
  return p.used_affiliates >= p.max_affiliates ? "quota used" : "active";
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-400">{label}</span>
      {children}
    </label>
  );
}

export default function PartnerPinsPage() {
  const [pins, setPins] = useState<Pin[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<{ pin: string; company: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState<Pin | null>(null);

  const [partnerId, setPartnerId] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed_usd">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [maxAffiliates, setMaxAffiliates] = useState("10");
  const [maxCustomers, setMaxCustomers] = useState("");
  const [pinExpires, setPinExpires] = useState("");
  const [codeExpires, setCodeExpires] = useState("");
  const [products, setProducts] = useState<string[]>([]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await bffFetch("/api/admin/partner-pins");
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || `Failed to load PINs (${response.status})`);
      setPins(data.pins ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load PINs");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    (async () => {
      const response = await bffFetch("/api/admin/distributors");
      if (!response.ok) return;
      const data = await response.json();
      const rows: { id: string; company_name: string }[] = data.distributors ?? [];
      setPartners(rows.map((r) => ({ id: r.id, company: r.company_name })));
    })();
  }, [load]);

  const selected = partners.find((p) => p.id === partnerId);
  const livePin = pins.find(
    (p) => !p.revoked_at && p.company_name.toLowerCase() === selected?.company.toLowerCase()
  );

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIssued(null);
    setBusy(true);
    try {
      const response = await bffFetch("/api/admin/partner-pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partner_id: partnerId,
          discount_type: discountType,
          discount_value: Number(discountValue),
          products: products.length ? products : null,
          max_affiliates: Number(maxAffiliates),
          max_customers: maxCustomers ? Number(maxCustomers) : null,
          expires_at: endOfDayWib(pinExpires),
          code_expires_at: endOfDayWib(codeExpires),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || "Could not generate a PIN");
      setIssued({ pin: data.pin.pin, company: data.pin.company_name });
      setCopied(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not generate a PIN");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (deactivateCodes: boolean) => {
    if (!revoking) return;
    setBusy(true);
    setFormError(null);
    try {
      const response = await bffFetch(`/api/admin/partner-pins/${revoking.id}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deactivate_codes: deactivateCodes }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || "Could not revoke this PIN");
      setRevoking(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not revoke this PIN");
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Pin>[] = [
    {
      key: "company_name",
      header: "Distributor",
      render: (p) => (
        <div>
          <div className="text-gray-100">{p.company_name}</div>
          <div className="text-[11px] text-gray-500">PIN ····{p.pin_hint}</div>
        </div>
      ),
    },
    {
      key: "discount_value",
      header: "Discount",
      render: (p) =>
        p.discount_type === "percent" ? `${p.discount_value}%` : `$${p.discount_value.toFixed(2)}`,
    },
    {
      key: "products",
      header: "Applies to",
      render: (p) => (
        <span className="text-gray-400">
          {p.products?.length
            ? p.products.map((v) => APPLIES_TO.find((o) => o.value === v)?.label ?? v).join(", ")
            : "All products"}
        </span>
      ),
    },
    {
      key: "used_affiliates",
      header: "Affiliates",
      render: (p) => `${p.used_affiliates} / ${p.max_affiliates}`,
    },
    { key: "expires_at", header: "Expires", render: (p) => formatDate(p.expires_at) },
    { key: "created_at", header: "Created", render: (p) => formatDate(p.created_at) },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <span className={statusOf(p) === "active" ? "text-[#b7cba6]" : "text-gray-400"}>
          {statusOf(p)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (p) =>
        p.revoked_at ? null : (
          <button type="button" className={buttonClass} onClick={() => setRevoking(p)}>
            Revoke
          </button>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">Distributor PINs</h1>
        <p className="mt-1 text-sm text-gray-400">
          A PIN lets a distributor create affiliate codes at partner.aivory.uk, within the
          discount and limit you set here.
        </p>
      </div>

      <form
        onSubmit={generate}
        className="space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Distributor">
            <select
              required
              value={partnerId}
              onChange={(e) => setPartnerId(e.target.value)}
              className={inputClass}
            >
              <option value="" className="bg-[#2a2a27]">
                {partners.length ? "Choose a distributor" : "No distributors yet"}
              </option>
              {partners.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#2a2a27]">
                  {p.company}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Discount type">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as "percent" | "fixed_usd")}
              className={inputClass}
            >
              <option value="percent" className="bg-[#2a2a27]">Percent off</option>
              <option value="fixed_usd" className="bg-[#2a2a27]">Fixed USD off</option>
            </select>
          </Field>
          <Field label={discountType === "percent" ? "Discount (%)" : "Discount (USD)"}>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              max={discountType === "percent" ? 100 : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Max affiliates">
            <input
              required
              type="number"
              min="1"
              max="1000"
              value={maxAffiliates}
              onChange={(e) => setMaxAffiliates(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Customers per code (blank = unlimited)">
            <input
              type="number"
              min="1"
              value={maxCustomers}
              onChange={(e) => setMaxCustomers(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="PIN valid until (optional)">
            <input
              type="date"
              value={pinExpires}
              onChange={(e) => setPinExpires(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Codes expire on (optional)">
            <input
              type="date"
              value={codeExpires}
              onChange={(e) => setCodeExpires(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-medium text-gray-400">
            Applies to (none selected = all products)
          </legend>
          <div className="grid gap-3 md:grid-cols-2">
            {PRODUCT_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="mb-1 text-[11px] uppercase tracking-wide text-gray-500">
                  {group.label}
                </div>
                {group.options.map((o) => (
                  <label key={o.value} className="flex items-center gap-2 py-0.5 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={products.includes(o.value)}
                      onChange={(e) =>
                        setProducts((current) =>
                          e.target.checked
                            ? [...current, o.value]
                            : current.filter((v) => v !== o.value)
                        )
                      }
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            ))}
          </div>
        </fieldset>

        {livePin && (
          <p className="text-sm text-yellow-400">
            {livePin.company_name} already has a PIN. A new one replaces it and resets the affiliate
            count; existing codes keep working.
          </p>
        )}
        {formError && <p role="alert" className="text-sm text-red-400">{formError}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#b7cba6] px-4 py-2 text-sm font-medium text-[#1d1d1b] disabled:opacity-50"
          >
            {busy ? "Working…" : "Generate PIN"}
          </button>
          {livePin && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setRevoking(livePin)}
              className="rounded-lg border border-red-400/50 bg-red-400/10 px-4 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-50"
            >
              Revoke PIN
            </button>
          )}
        </div>
      </form>

      {issued && (
        <div className="rounded-2xl border border-[#b7cba6]/40 bg-[#b7cba6]/10 p-5">
          <p className="text-sm text-gray-200">
            PIN for {issued.company}. Copy it now and send it to them privately — it is not shown again.
          </p>
          <div className="mt-2 flex items-center gap-3">
            <code className="font-mono text-3xl tracking-[0.3em] text-gray-100">{issued.pin}</code>
            <button
              type="button"
              className={buttonClass}
              onClick={async () => {
                await navigator.clipboard.writeText(issued.pin);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" className={buttonClass} onClick={() => setIssued(null)}>
              Done
            </button>
          </div>
        </div>
      )}

      {revoking && (
        <div className="rounded-2xl border border-red-400/40 bg-red-400/10 p-5">
          <p className="text-sm text-gray-200">
            Revoke the PIN for {revoking.company_name}? They can no longer create affiliates with it.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} className={buttonClass} onClick={() => revoke(false)}>
              Revoke PIN, keep codes working
            </button>
            <button type="button" disabled={busy} className={buttonClass} onClick={() => revoke(true)}>
              Revoke PIN and switch off its codes
            </button>
            <button type="button" className={buttonClass} onClick={() => setRevoking(null)}>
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
          data={pins}
          isLoading={isLoading}
          emptyMessage="No PINs issued yet"
        />
      )}
    </div>
  );
}
