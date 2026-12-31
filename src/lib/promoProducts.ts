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
      { value: "mail_annual_5", label: "Mail plan, 5 mailboxes ($15/year)" },
      { value: "mail_annual_10", label: "Mail plan, 10 mailboxes ($25/year)" },
      { value: "mail_annual", label: "Mail plan, 15 mailboxes ($35/year)" },
      { value: "mail_extra_1", label: "+1 mailbox ($1/year)" },
      { value: "mail_extra_5", label: "+5 mailboxes ($5/year)" },
      { value: "mail_extra_10", label: "+10 mailboxes ($9/year)" },
      { value: "mail_storage_50", label: "+50 GB mail storage ($12/year)" },
      { value: "mail_assistant", label: "Mail Assistant ($5/month)" },
    ],
  },
  {
    label: "Aivory Suite",
    hint: "discounts the charge it's used on, renewals are full price",
    options: [
      { value: "suite_5", label: "Suite 5, 5 people · 100 GB ($10/month)" },
      { value: "suite_10", label: "Suite 10, 10 people · 200 GB ($19/month)" },
      { value: "suite_15", label: "Suite 15, 15 people · 300 GB ($29/month)" },
      { value: "drive_storage_200", label: "Drive +200 GB ($3/month)" },
      { value: "drive_storage_500", label: "Drive +500 GB ($6/month)" },
      { value: "drive_storage_1000", label: "Drive +1 TB ($10/month)" },
      { value: "drive_storage_2000", label: "Drive +2 TB ($18/month)" },
    ],
  },
  {
    label: "Aivory Compass",
    hint: "discounts the charge it's used on, renewals are full price",
    options: [
      { value: "compass_starter", label: "Compass Starter ($19/month)" },
      { value: "compass_growth", label: "Compass Growth ($39/month)" },
      { value: "compass_team", label: "Compass Team ($69/month)" },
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
