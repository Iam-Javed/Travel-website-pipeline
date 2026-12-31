export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
