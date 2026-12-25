"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { foodSrc } from "@/lib/food";
import { PublicHeader } from "@/components/landing/PublicHeader";
import { Wordmark } from "@/components/ui/Wordmark";
import { Button } from "@/components/ui/Button";
import { Banner, TextField } from "@/components/ui/Field";
import { FlashToast } from "@/components/ui/Toast";
import { Api, ApiError, profileComplete, tokenStore } from "@/lib/api";

type Mode = "signup" | "login";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(mode: Mode, f: { name: string; email: string; password: string }) {
  const e: Record<string, string> = {};
  if (mode === "signup" && !f.name.trim()) e.name = "Tell us what to call you";
  if (!f.email.trim()) e.email = "Enter your email";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "That doesn't look like an email";
  if (!f.password) e.password = "Enter your password";
  else if (mode === "signup" && f.password.length < 6) e.password = "At least 6 characters";
  return e;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<{ msg: string; conflict?: boolean } | null>(null);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (tokenStore.get()) {
      Api.me()
        .then((u) => router.replace(profileComplete(u) ? "/chat" : "/onboarding"))
        .catch(() => {});
    }
  }, [router]);

  const errors = validate(mode, form);
  const show = (k: string) => (submitted || touched[k] ? errors[k] : undefined);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setApiError(null);
    if (Object.keys(errors).length) return;
    setLoading(true);
    try {
      const res =
        mode === "signup"
          ? await Api.signup({ name: form.name.trim(), email: form.email.trim(), password: form.password })
          : await Api.login({ email: form.email.trim(), password: form.password });
      tokenStore.set(res.token);
      router.replace(mode === "signup" ? "/onboarding" : profileComplete(res.user) ? "/chat" : "/onboarding");
    } catch (err) {
      setLoading(false);
      if (err instanceof ApiError && err.status === 409) setApiError({ msg: "", conflict: true });
      else if (err instanceof ApiError && err.status === 401) setApiError({ msg: "That email and password don't match." });
      else setApiError({ msg: (err as Error).message });
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-12">
      {/* Left brand panel */}
      <aside className="leaf-wash on-dark relative hidden flex-col justify-between gap-8 overflow-hidden p-10 text-rice lg:col-span-5 lg:flex xl:p-12">
        {foodSrc("spread") && (
          <Image src={foodSrc("spread")!} alt="" fill priority sizes="42vw" className="wash-img object-cover" />
        )}
        <Wordmark tone="dark" size="panel" href="/" />
        <div>
          <h2 className="t-display max-w-[11ch] !text-[56px] text-rice [line-height:1]">
            Dinner, sorted in <span className="font-voice font-medium text-chilli-300">one</span> sentence.
          </h2>
          <p className="t-lead mt-4 max-w-[40ch] text-rice/85">
            Tell Genie what you feel like. It searches Twiggy, fills your cart and orders when you say yes.
          </p>
        </div>
        <span aria-hidden="true" />
      </aside>

      {/* Form */}
      <div className="bg-g1 flex min-h-dvh flex-col lg:col-span-7">
        <div className="lg:hidden">
          <PublicHeader minimal />
        </div>
        <main className="flex flex-1 items-center justify-center px-4 py-10 md:px-8">
          <form onSubmit={onSubmit} noValidate className="w-full max-w-[400px]">
            <h1 className="t-h1 text-ink">
              {mode === "signup" ? (
                <>
                  Create your <span className="font-voice font-medium text-chilli">account.</span>
                </>
              ) : (
                <>
                  Welcome <span className="font-voice font-medium text-chilli">back.</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-muted">
              {mode === "signup"
                ? "Two minutes to set up, then just tell Genie what you want."
                : "Genie remembers your diet and allergies."}
            </p>
            <fieldset disabled={loading} className="mt-6 space-y-4">
              {mode === "signup" && (
                <TextField
                  label="Name"
                  autoComplete="name"
                  value={form.name}
                  onChange={set("name")}
                  onBlur={blur("name")}
                  error={show("name")}
                />
              )}
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={form.email}
                onChange={set("email")}
                onBlur={blur("email")}
                error={show("email")}
              />
              <TextField
                label="Password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={form.password}
                onChange={set("password")}
                onBlur={blur("password")}
                help={mode === "signup" ? "At least 6 characters" : undefined}
                error={show("password")}
              />
            </fieldset>
            <div className="mt-6 space-y-3">
              {apiError && (
                <Banner>
                  {apiError.conflict ? (
                    <>
                      That email already has an account.{" "}
                      <Link href="/login" className="font-medium underline underline-offset-[3px]">
                        Log in instead?
                      </Link>
                    </>
                  ) : (
                    apiError.msg
                  )}
                </Banner>
              )}
              <Button type="submit" variant="primary" size="md" loading={loading} className="w-full">
                {mode === "signup" ? "Create account" : "Log in"}
              </Button>
              <p className="text-center text-xs text-muted">
                First load can take up to a minute while our free server wakes — it&apos;s not stuck.
              </p>
            </div>
            <p className="mt-6 text-sm text-muted">
              {mode === "signup" ? "Already have an account? " : "New to Genie? "}
              <Link
                href={mode === "signup" ? "/login" : "/signup"}
                className="font-medium text-leaf underline underline-offset-[3px] hover:text-chilli"
              >
                {mode === "signup" ? "Log in" : "Create an account"}
              </Link>
            </p>
          </form>
        </main>
      </div>
      <FlashToast />
    </div>
  );
}
