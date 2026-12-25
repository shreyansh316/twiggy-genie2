"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Field";
import { VegMark } from "@/components/ui/Marks";
import { Toast } from "@/components/ui/Toast";
import { Api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { ALLERGENS, CITIES, type Diet } from "@/lib/types";

/*
 * Account page laid out like real food/SaaS account screens (Swiggy account, Stripe/Linear settings):
 * a solid identity band, then one panel with a side menu and dense label | control rows split by hairlines.
 */

const DIETS: { value: Diet; label: string; mark: string }[] = [
  { value: "veg", label: "Veg", mark: "veg" },
  { value: "jain", label: "Jain", mark: "veg" },
  { value: "eggetarian", label: "Egg", mark: "egg" },
  { value: "nonveg", label: "Non-veg", mark: "nonveg" },
];
const BUDGETS = [300, 500, 800, 1200];
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const control =
  "h-9 rounded-[6px] border border-line-strong bg-surface px-3 text-sm text-ink transition-[border-color,box-shadow] " +
  "hover:border-muted focus:border-leaf focus:outline-none focus:shadow-[0_0_0_3px_var(--leaf-50)]";

function Row({ label, help, children }: { label: string; help: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-line px-5 py-5 first:border-t-0 md:grid-cols-[minmax(220px,1fr)_2fr] md:gap-10 md:px-6">
      <div>
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-muted">{help}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Joined segmented control, like a real settings toggle group. */
function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[7px] border border-line-strong bg-surface p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[5px] px-3 text-sm transition-colors ${
              on ? "bg-leaf font-semibold text-rice" : "font-medium text-ink hover:bg-ink/5"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ProfileForm({ mode }: { mode: "onboarding" | "profile" }) {
  const router = useRouter();
  const { user, setUser } = useSession();
  const initial = useMemo(
    () => ({
      city: user?.city ?? "",
      address: user?.address ?? "",
      diet: (user?.diet ?? null) as Diet | null,
      allergens: user?.allergens ?? [],
      budget: user?.budget ?? null,
    }),
    [user],
  );
  const [city, setCity] = useState(initial.city);
  const [address, setAddress] = useState(initial.address);
  const [diet, setDiet] = useState<Diet | null>(initial.diet);
  const [allergens, setAllergens] = useState<string[]>(initial.allergens);
  const [budget, setBudget] = useState<number | null>(initial.budget);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canSave = !!city && !!address.trim();
  const dirty =
    city !== initial.city ||
    address !== initial.address ||
    diet !== initial.diet ||
    budget !== initial.budget ||
    [...allergens].sort().join() !== [...initial.allergens].sort().join();

  const toggle = (v: string) => setAllergens((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]));
  const reset = () => {
    setCity(initial.city);
    setAddress(initial.address);
    setDiet(initial.diet);
    setAllergens(initial.allergens);
    setBudget(initial.budget);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const u = await Api.updateMe({
        city,
        address: address.trim(),
        diet: diet ?? undefined,
        allergens,
        // Clamp to the server's accepted range so a large custom entry saves instead of erroring.
        ...(budget ? { budget: Math.min(100000, Math.max(50, budget)) } : {}),
      });
      setUser(u);
      if (mode === "onboarding") router.replace("/chat");
      else {
        setSaving(false);
        setToast("Saved");
      }
    } catch (err) {
      setSaving(false);
      setError((err as Error).message);
    }
  };

  const rows = (
    <>
      {mode === "onboarding" && (
      <Row label="Delivery address" help="Genie only searches restaurants that deliver here.">
        <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
          <div className="relative">
            <select
              aria-label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
              className={`${control} w-full appearance-none pr-8`}
            >
              <option value="" disabled>
                City
              </option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-2.5 top-2.5 text-muted" />
          </div>
          <input
            aria-label="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Flat, building, street, area"
            required
            className={`${control} w-full`}
          />
        </div>
      </Row>
      )}

      <Row label="Diet" help="Dishes that don't fit never show up.">
        <Segmented
          label="Diet"
          value={diet}
          onChange={setDiet}
          options={DIETS.map((d) => ({
            value: d.value,
            label: (
              <>
                <VegMark type={d.mark} className={diet === d.value ? "bg-surface" : ""} />
                {d.label}
              </>
            ),
          }))}
        />
      </Row>

      <Row label="Allergies" help="Genie will never add a dish containing these.">
        <div className="flex flex-wrap gap-1.5">
          {ALLERGENS.map((a) => {
            const on = allergens.includes(a.value);
            return (
              <button
                key={a.value}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(a.value)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] border px-2.5 text-sm transition-colors ${
                  on ? "border-leaf bg-leaf-50 font-semibold text-leaf" : "border-line-strong bg-surface font-medium text-ink hover:border-muted"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-3.5 place-items-center rounded-[3px] border ${on ? "border-leaf bg-leaf text-rice" : "border-line-strong"}`}
                >
                  {on && <Check size={10} strokeWidth={3.5} />}
                </span>
                {a.label}
              </button>
            );
          })}
        </div>
      </Row>

      <Row label="Budget per order" help="Genie checks with you before going over.">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Budget per order"
            value={budget && BUDGETS.includes(budget) ? budget : null}
            onChange={setBudget}
            options={BUDGETS.map((b) => ({ value: b, label: <span className="tnum">{inr(b)}</span> }))}
          />
          <label className="flex items-center gap-2 text-[13px] text-muted">
            or
            <span className="relative">
              <span className="pointer-events-none absolute left-2.5 top-2 text-sm text-muted">₹</span>
              <input
                type="number"
                inputMode="numeric"
                min={50}
                max={100000}
                step={50}
                aria-label="Custom budget in rupees"
                value={budget && !BUDGETS.includes(budget) ? budget : ""}
                onChange={(e) => {
                  const n = Math.round(Number(e.target.value));
                  setBudget(e.target.value && n > 0 ? n : null);
                }}
                placeholder="Custom"
                className={`${control} tnum w-28 pl-6`}
              />
            </span>
          </label>
        </div>
      </Row>
    </>
  );

  const footer = (
    <div className="flex items-center justify-end gap-2 border-t border-line bg-rice/60 px-5 py-3 md:px-6">
      {mode === "profile" && (
        <p className="mr-auto text-[13px] text-muted">{dirty ? "You have unsaved changes" : "All changes saved"}</p>
      )}
      {mode === "profile" && dirty && (
        <button type="button" onClick={reset} className="h-9 rounded-[6px] px-3 text-sm font-semibold text-ink hover:bg-ink/5">
          Discard
        </button>
      )}
      <Button
        type="submit"
        variant="primary"
        size="sm"
        disabled={!canSave || (mode === "profile" && !dirty)}
        loading={saving}
      >
        {mode === "onboarding" ? "Save and start ordering" : "Save changes"}
      </Button>
    </div>
  );

  /* ── Onboarding: just the panel ── */
  if (mode === "onboarding") {
    return (
      <form onSubmit={save} className="mx-auto w-full max-w-[880px] px-4 pb-16 pt-8 md:px-6 md:pt-12">
        <h1 className="font-display text-[28px] font-bold leading-tight text-ink">
          Hi{user?.name ? ` ${user.name.trim().split(/\s+/)[0]}` : ""}, how do you eat?
        </h1>
        <p className="mt-1 text-sm text-muted">Half a minute. Genie uses this on every order and you can change it later.</p>
        {error && (
          <div className="mt-5">
            <Banner>{error}</Banner>
          </div>
        )}
        <div className="mt-6 overflow-hidden rounded-[10px] border border-line bg-surface">
          {rows}
          {footer}
        </div>
      </form>
    );
  }

  /* ── Account page ── */
  return (
    <form onSubmit={save}>
      <div className="bg-leaf text-rice">
        <div className="band-enter mx-auto flex max-w-[1200px] items-center gap-4 px-4 pb-16 pt-8 md:px-8 md:pt-10">
          <span className="font-display grid size-14 place-items-center rounded-full bg-rice text-2xl font-bold text-leaf">
            {(user?.name || user?.email || "?").trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[26px] font-bold leading-tight">{user?.name}</h1>
            <p className="truncate text-sm text-rice/75">
              {user?.email}
              {initial.city ? ` · ${initial.city}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-10 max-w-[1200px] px-4 pb-16 md:px-8">
        <div className="rise-enter overflow-hidden rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgba(22,48,31,0.06),0_8px_24px_-12px_rgba(22,48,31,0.18)]">
          <div className="border-b border-line px-5 py-4 md:px-6">
            <h2 className="text-base font-semibold text-ink">Food preferences</h2>
            <p className="mt-0.5 text-[13px] text-muted">Genie applies these to every search and every order.</p>
          </div>
          {error && (
            <div className="px-5 pt-4 md:px-6">
              <Banner>{error}</Banner>
            </div>
          )}
          {rows}
          {footer}
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </form>
  );
}

export function ProfileSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading profile">
      <div className="h-36 bg-leaf" />
      <div className="mx-auto -mt-10 max-w-[1200px] px-4 md:px-8">
        <div className="skeleton h-[420px] rounded-[10px] bg-disabled-bg" />
      </div>
    </div>
  );
}
