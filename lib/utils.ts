export const money = (n: number) =>
  new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 }).format(n);

export const dateToday = () => new Date().toISOString().slice(0, 10);

export const emptyOr = (v: string | undefined | null) => (v?.trim() ? v : "");

export const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString("en-GH", { dateStyle: "medium" });