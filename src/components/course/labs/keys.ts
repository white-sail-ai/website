// The interactive labs a module's lab.json can name in "interactive". Each key maps to a component
// in registry.tsx. Kept separate so the build-time content checks can read it without React.
export const LAB_KEYS = [
  "money-flow-map",
  "order-book",
  "break-the-ledger",
  "dcf-explorer",
  "frontier-explorer",
  "rate-slider",
  "option-payoff",
  "five-investors",
  "memo-template",
] as const;

export type LabKey = (typeof LAB_KEYS)[number];
