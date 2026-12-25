// Empty selection means "every discountable product". Grouped and named as the
// marketing site sells them: "Step 2 — Operating Plan" checks out the
// `operational` / `business` products. Enterprise is absent because it is
// sales-assisted: there is no self-serve checkout for a code to discount.
export const PRODUCT_GROUPS: {
  label: string;
  hint?: string;
  options: { value: string; label: string }[];
}[] = [
  {
    label: "Operating Plan",
    hint: "subscriptions — discounts the charge it's used on, renewals are full price",
    options: [
      { value: "operational", label: "Operational monthly ($15)" },
      { value: "business", label: "Business monthly ($75)" },
      { value: "operational_annual", label: "Operational annual ($162)" },
      { value: "business_annual", label: "Business annual ($810)" },
    ],
  },
  {
    label: "Aivory Mail",
    hint: "discounts the charge it's used on, renewals are full price",
    options: [
      { value: "mail_annual", label: "Mail plan, 15 mailboxes ($15/year)" },
      { value: "mail_extra_1", label: "+1 mailbox ($1/year)" },
      { value: "mail_extra_5", label: "+5 mailboxes ($5/year)" },
      { value: "mail_extra_10", label: "+10 mailboxes ($10/year)" },
      { value: "mail_assistant", label: "Mail Assistant ($5/month)" },
    ],
  },
  {
    label: "One-time",
    options: [
      { value: "ai_starter", label: "Starter Transformation Package ($79)" },
      { value: "ai_fullstack", label: "Complete Transformation Package ($99)" },
    ],
  },
  {
    label: "Credits",
    options: [{ value: "credits_", label: "Intelligence Credit packs (all)" }],
  },
];
// No longer sold, so not offered above; older codes still name them.
const RETIRED_PRODUCTS = [
  { value: "ai_snapshot", label: "Business Operations Assessment" },
  { value: "ai_blueprint", label: "Transformation Blueprint" },
];
export const APPLIES_TO = [...PRODUCT_GROUPS.flatMap((g) => g.options), ...RETIRED_PRODUCTS];
