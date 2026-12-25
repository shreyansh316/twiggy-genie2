"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bike, Clock, MapPin, Navigation, Star, Store } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { FoodImage } from "@/components/ui/FoodImage";
import { Api } from "@/lib/api";
import { foodForRestaurant } from "@/lib/food";
import { useSession } from "@/lib/session";
import { CITIES, type RestaurantResult } from "@/lib/types";

const field =
  "h-10 w-full rounded-[6px] border border-line-strong bg-surface px-3 text-sm text-ink transition-[border-color,box-shadow] " +
  "placeholder:text-muted hover:border-muted focus:border-leaf focus:outline-none focus:shadow-[0_0_0_3px_var(--leaf-50)]";

const panel =
  "overflow-hidden rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgba(22,48,31,0.06),0_8px_24px_-12px_rgba(22,48,31,0.18)]";

/** Split "Flat 4B, Lakeview Apts, Koramangala" into the three inputs. */
function split(address: string) {
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) return { flat: "", street: parts[0] ?? "", area: "" };
  if (parts.length === 2) return { flat: parts[0], street: "", area: parts[1] };
  return {
    flat: parts[0],
    street: parts.slice(1, -1).join(", "),
    area: parts[parts.length - 1],
  };
}

/** Decorative street map with a pin. Pure SVG, no map service. */
function MiniMap({ seed }: { seed: string }) {
  // deterministic jitter so each address gets its own little street layout
  const h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const r = (k: number) => ((h >> k) & 15) / 15;
  return (
    <svg
      viewBox="0 0 400 180"
      className="h-full w-full"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="180" fill="#EEF2EA" />
      {/* blocks */}
      <g fill="#E2E9DD">
        <rect x="18" y="16" width="96" height="58" rx="6" />
        <rect x="132" y="16" width="70" height="58" rx="6" />
        <rect x="268" y="16" width="114" height="44" rx="6" />
        <rect x="18" y="98" width="60" height="64" rx="6" />
        <rect x="96" y="98" width="106" height="64" rx="6" />
        <rect x="268" y="80" width="54" height="82" rx="6" />
        <rect x="338" y="80" width="44" height="82" rx="6" />
      </g>
      {/* park + water */}
      <rect x="220" y="104" width="30" height="58" rx="8" fill="#CFE3C9" />
      <path
        d={`M0 ${150 + r(3) * 10}C80 ${138 + r(5) * 12} 140 ${176} 400 ${160 + r(7) * 8}V180H0Z`}
        fill="#D6E6EE"
      />
      {/* roads */}
      <g stroke="#FFFFFF" strokeLinecap="round">
        <path d="M0 86H400" strokeWidth="12" />
        <path d={`M${210 + r(2) * 40} 0V180`} strokeWidth="12" />
        <path d="M124 0V180" strokeWidth="6" />
        <path d="M330 0V180" strokeWidth="6" />
        <path d="M0 40C120 50 180 30 260 70" strokeWidth="5" fill="none" />
      </g>
      {/* route */}
      <path
        d={`M60 130C120 120 150 86 ${200 + r(4) * 40} 86S300 60 ${300 + r(6) * 30} 48`}
        fill="none"
        stroke="var(--leaf)"
        strokeWidth="3"
        strokeDasharray="2 7"
        strokeLinecap="round"
      />
      <circle cx="60" cy="130" r="6" fill="var(--leaf)" />
      <circle cx="60" cy="130" r="2.5" fill="#fff" />
    </svg>
  );
}

export function AddressForm() {
  const { user, setUser } = useSession();
  const saved = useMemo(
    () => ({ city: user?.city ?? "", ...split(user?.address ?? "") }),
    [user],
  );
  const [city, setCity] = useState(saved.city);
  const [flat, setFlat] = useState(saved.flat);
  const [street, setStreet] = useState(saved.street);
  const [area, setArea] = useState(saved.area);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [near, setNear] = useState<RestaurantResult[] | null>(null);
  const [nearErr, setNearErr] = useState(false);
  const [loading, setLoading] = useState(true);
  const [gen, setGen] = useState(0); // bumps on every new result set, so rows re-animate
  const [retry, setRetry] = useState(0);

  const address = [flat, street, area]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
  const dirty =
    city !== saved.city ||
    flat !== saved.flat ||
    street !== saved.street ||
    area !== saved.area;
  const canSave = !!city && !!area.trim() && (!!flat.trim() || !!street.trim());

  // Follow the city picked in the form, saved or not: old rows fade, new ones drop in.
  useEffect(() => {
    if (!city) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      setNearErr(false);
      Api.restaurants(30, city, ctl.signal).then(
        (r) => {
          // let the fade-out play before swapping rows
          setTimeout(() => {
            if (ctl.signal.aborted) return;
            setNear(r.results ?? []);
            setGen((g) => g + 1);
            setLoading(false);
          }, 180);
        },
        (e) => {
          if ((e as Error).name === "AbortError") return;
          setNearErr(true);
          setLoading(false);
        },
      );
    }, 120);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [city, retry]);
  const loadNear = useCallback(() => setRetry((n) => n + 1), []);

  const reset = () => {
    setCity(saved.city);
    setFlat(saved.flat);
    setStreet(saved.street);
    setArea(saved.area);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const u = await Api.updateMe({ city, address });
      setUser(u);
      setToast("Address saved");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(() => {
    if (!near?.length) return null;
    return {
      count: near.length,
      fastest: Math.min(...near.map((r) => r.eta_minutes)),
      nearest: Math.min(...near.map((r) => Number(r.distance_km))),
    };
  }, [near]);
  const closest = useMemo(
    () =>
      near
        ? [...near]
            .sort((a, b) => Number(a.distance_km) - Number(b.distance_km))
            .slice(0, 5)
        : [],
    [near],
  );

  const savedLine = user?.address
    ? `${user.address}${user.city ? `, ${user.city}` : ""}`
    : "No address yet";

  return (
    <form onSubmit={save}>
      <div className="bg-leaf text-rice">
        <div className="band-enter mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-8 md:pt-10">
          <h1 className="font-display text-[26px] font-bold leading-tight">
            Delivery address
          </h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-rice/75">
            <MapPin
              size={14}
              strokeWidth={2}
              aria-hidden="true"
              className="shrink-0"
            />
            <span className="truncate">{savedLine}</span>
          </p>
        </div>
      </div>

      <div className="mx-auto -mt-10 grid max-w-[1200px] items-start gap-5 px-4 pb-16 md:px-8 lg:grid-cols-[1.05fr_1fr]">
        {/* ── Editor ── */}
        <section className={`${panel} rise-enter`}>
          <div className="border-b border-line px-5 py-4 md:px-6">
            <h2 className="text-base font-semibold text-ink">
              Where should Genie deliver?
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              Genie only searches kitchens that deliver to this address.
            </p>
          </div>

          {error && (
            <div className="px-5 pt-4 md:px-6">
              <Banner>{error}</Banner>
            </div>
          )}

          <div className="space-y-5 px-5 py-5 md:px-6">
            <fieldset>
              <legend className="text-sm font-semibold text-ink">City</legend>
              <div
                role="radiogroup"
                aria-label="City"
                className="mt-2 grid grid-cols-3 gap-1.5 xl:grid-cols-6"
              >
                {CITIES.map((c) => {
                  const on = city === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setCity(c)}
                      className={`h-9 rounded-[6px] border text-[13px] transition-colors ${
                        on
                          ? "border-leaf bg-leaf font-semibold text-rice"
                          : "border-line-strong bg-surface font-medium text-ink hover:border-muted"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
              <label className="block">
                <span className="text-sm font-semibold text-ink">
                  Flat / house no.
                </span>
                <input
                  className={`${field} mt-2`}
                  value={flat}
                  onChange={(e) => setFlat(e.target.value)}
                  placeholder="Flat 4B"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-ink">
                  Building &amp; street
                </span>
                <input
                  className={`${field} mt-2`}
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Lakeview Apartments, 80 Feet Road"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-sm font-semibold text-ink">
                Area / landmark
              </span>
              <input
                className={`${field} mt-2`}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Koramangala, near Forum Mall"
                required
              />
              <span className="mt-1.5 block text-[12px] text-muted">
                The rider sees this first, so a landmark helps.
              </span>
            </label>
          </div>

          {/* How it'll read on the order */}
          <div className="mx-5 mb-5 flex items-start gap-3 rounded-[8px] border border-dashed border-line-strong bg-rice/60 px-4 py-3 md:mx-6">
            <Bike
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-chilli"
            />
            <div className="min-w-0 text-sm">
              <p className="text-[12px] font-semibold text-muted">
                The rider will see
              </p>
              <p className="mt-0.5 break-words font-medium text-ink">
                {address || "Fill in the address above"}
                {city ? `, ${city}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line bg-rice/60 px-5 py-3 md:px-6">
            <p className="mr-auto text-[13px] text-muted">
              {dirty ? "You have unsaved changes" : "Saved"}
            </p>
            {dirty && (
              <button
                type="button"
                onClick={reset}
                className="h-9 rounded-[6px] px-3 text-sm font-semibold text-ink hover:bg-ink/5"
              >
                Discard
              </button>
            )}
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!canSave || !dirty}
              loading={saving}
            >
              Save address
            </Button>
          </div>
        </section>

        {/* ── Around this address ── */}
        <section
          className={`${panel} rise-enter`}
          style={{ ["--i" as string]: 1 }}
        >
          <div className="relative h-44">
            <MiniMap seed={`${city}${address}`} />
            <span className="absolute left-[56%] top-[42%] -translate-x-1/2 -translate-y-full">
              <span className="ring-pulse absolute left-1/2 top-full size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chilli/30" />
              <span className="relative grid size-9 place-items-center rounded-full rounded-br-none bg-chilli text-white shadow-[0_4px_12px_rgba(199,62,29,0.4)] [transform:rotate(45deg)]">
                <MapPin
                  size={16}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="[transform:rotate(-45deg)]"
                />
              </span>
            </span>
            <span className="absolute bottom-3 left-3 max-w-[70%] truncate rounded-[6px] bg-surface/95 px-2.5 py-1 text-[12px] font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]">
              {(flat || street || area).trim() || "Your address"} ·{" "}
              {city || "—"}
            </span>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-line border-y border-line">
            {[
              {
                Icon: Store,
                k: "Open nearby",
                v: stats ? `${stats.count >= 30 ? "30+" : stats.count}` : "—",
              },
              {
                Icon: Clock,
                k: "Fastest",
                v: stats ? `${stats.fastest} min` : "—",
              },
              {
                Icon: Navigation,
                k: "Nearest",
                v: stats ? `${stats.nearest.toFixed(1)} km` : "—",
              },
            ].map(({ Icon, k, v }) => (
              <div key={k} className="px-4 py-3">
                <dt className="flex items-center gap-1.5 text-[12px] text-muted">
                  <Icon size={13} strokeWidth={2} aria-hidden="true" />
                  {k}
                </dt>
                <dd
                  className={`tnum mt-0.5 font-display text-xl font-bold text-ink transition-opacity duration-200 ${loading ? "opacity-30" : ""}`}
                >
                  {near ? (
                    <span
                      key={`${gen}-${v}`}
                      className="drop-enter inline-block"
                    >
                      {v}
                    </span>
                  ) : (
                    <Skeleton className="mt-1 h-5 w-12" />
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <div className="px-5 pb-2 pt-4 md:px-6">
            <h2 className="text-sm font-semibold text-ink">Closest kitchens</h2>
            <p className="text-[12px] text-muted">
              Open now in {city || "your city"}
              {city !== saved.city ? " (not saved yet)" : ""}
            </p>
          </div>
          {nearErr ? (
            <p className="px-5 pb-5 text-sm text-muted md:px-6">
              Couldn&apos;t load kitchens.{" "}
              <button
                type="button"
                onClick={loadNear}
                className="font-semibold text-leaf underline underline-offset-2"
              >
                Try again
              </button>
            </p>
          ) : !near ? (
            <div className="space-y-3 px-5 pb-5 md:px-6">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-11 w-full rounded-[8px]" />
              ))}
            </div>
          ) : closest.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted md:px-6">
              No kitchens are open near this address right now.
            </p>
          ) : (
            <ul
              key={gen}
              className={`divide-y divide-line pb-1 transition-opacity duration-200 ${loading ? "opacity-30" : "opacity-100"}`}
            >
              {closest.map((r, i) => (
                <li
                  key={r.id}
                  className="drop-enter flex items-center gap-3 px-5 py-2.5 md:px-6"
                  style={{ ["--i" as string]: i }}
                >
                  <FoodImage
                    food={foodForRestaurant(r.name, r.cuisine)}
                    sizes="40px"
                    icon={16}
                    decorative
                    className="h-10 w-10 shrink-0 rounded-[8px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {r.name}
                    </p>
                    <p className="tnum flex items-center gap-1.5 text-[12px] text-muted">
                      {r.cuisine}
                      <span aria-hidden="true">·</span>
                      <Star
                        size={11}
                        strokeWidth={2}
                        aria-hidden="true"
                        className="fill-current"
                      />
                      {Number(r.rating).toFixed(1)}
                    </p>
                  </div>
                  <div className="tnum text-right">
                    <p className="text-sm font-semibold text-ink">
                      {r.eta_minutes} min
                    </p>
                    <p className="text-[12px] text-muted">
                      {Number(r.distance_km).toFixed(1)} km
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </form>
  );
}
