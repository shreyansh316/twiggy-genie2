import { ALLERGENS, type Diet, type User } from "./types";

export const rupees = (n: number | null | undefined) =>
  `₹${Math.round(Number(n ?? 0)).toLocaleString("en-IN")}`;

export const DIET_LABEL: Record<Diet, string> = {
  veg: "Veg",
  jain: "Jain",
  eggetarian: "Egg",
  nonveg: "Non-veg",
};

export function allergenLabel(v: string) {
  const hit = ALLERGENS.find((a) => a.value === v);
  return hit ? hit.label : v.replace(/_/g, " ");
}

/** Short allergen nouns for sentences: "peanut", "tree nut". */
export function allergenWord(v: string) {
  return v.replace(/_/g, " ").toLowerCase();
}

/** "Veg · No peanut, dairy +1" */
export function shieldSummary(diet: Diet | null | undefined, allergens: string[] = [], max = 2) {
  const parts: string[] = [];
  if (diet) parts.push(DIET_LABEL[diet] ?? diet);
  if (allergens.length) {
    const shown = allergens.slice(0, max).map(allergenWord).join(", ");
    const more = allergens.length > max ? ` +${allergens.length - max}` : "";
    parts.push(`No ${shown}${more}`);
  }
  return parts.join(" · ");
}

export function hasSafetyProfile(u: User | null | undefined) {
  return !!(u && (u.diet || (u.allergens && u.allergens.length)));
}

export function capitalise(s: string | null | undefined) {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function containsLine(allergens: string[] = []) {
  if (!allergens.length) return "";
  return `Contains ${allergens.map(allergenWord).join(", ")}`;
}

/** "Today, 8:42 PM" / "Yesterday, 1:05 PM" / "12 Dec, 7:30 PM" */
export function friendlyDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
  const now = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diffDays === 0) return `Today, ${time}`;
  if (diffDays === 1) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${time}`;
}

export function vegKind(v: string | null | undefined): "veg" | "nonveg" | "egg" {
  const s = String(v || "").toLowerCase();
  if (s.includes("non")) return "nonveg";
  if (s.includes("egg")) return "egg";
  return "veg";
}
