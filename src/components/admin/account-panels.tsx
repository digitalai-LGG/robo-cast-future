import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { requestAuthEmail } from "@/lib/auth-email.functions";
import {
  getEmailStatus,
  recordPasswordChange,
  sendTestEmailToSelf,
  updateOwnProfile,
} from "@/lib/team.functions";

type TeamRole = "admin" | "editor" | "sales_manager" | "sales";

const ROLE_LABEL: Record<TeamRole, string> = {
  admin: "Super Admin",
  editor: "Content Editor",
  sales_manager: "Sales Manager",
  sales: "Sales Person",
};

const ROLE_SCOPE: Record<TeamRole, string> = {
  admin: "Full access: website, catalogue, publishing, leads, team, email and activity log.",
  editor: "Website content, products, blog, updates, exhibitions and careers.",
  sales_manager: "All enquiries, lead assignment and sales team members.",
  sales: "Enquiries assigned to you.",
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 font-sans text-sm normal-case tracking-normal text-foreground outline-none ring-brand/40 transition focus:border-brand focus:ring-2 disabled:opacity-60";

const labelClass = "block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground";

function friendlyAuthError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "Current password is incorrect.";
  if (lower.includes("expired") || lower.includes("invalid token")) {
    return "This code is invalid or has expired. Request a new code.";
  }
  if (lower.includes("same") && lower.includes("password")) {
    return "Choose a password different from your current one.";
  }
  if (lower.includes("reauthentication")) {
    return "For security, sign out and sign in again, then change your password.";
  }
  return message || "Something went wrong.";
}

export function passwordProblem(password: string, confirm: string) {
  if (password.length < 12) return "Password must be at least 12 characters.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one number.";
  }
  if (password !== confirm) return "Passwords do not match.";
  return null;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function MyProfile({
  demo,
  role,
  user,
}: {
  demo: boolean;
  role: TeamRole;
  user: { id: string; email?: string | null; last_sign_in_at?: string | null };
}) {
  const queryClient = useQueryClient();
  const email = user.email ?? "";

  const { data: profile, isLoading } = useQuery({
    queryKey: ["admin", "my-profile", user.id, demo],
    queryFn: async () => {
      if (demo) return { full_name: "Demo Admin", email, created_at: null as string | null };
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, email, created_at")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [fullName, setFullName] = useState("");
  useEffect(() => {
    if (profile) setFullName(profile.full_name ?? "");
  }, [profile]);

  const saveName = useMutation({
    mutationFn: async () => {
      const next = fullName.trim();
      if (next.length < 2) throw new Error("A name needs at least two characters.");
      if (demo) return;
      await updateOwnProfile({ data: { fullName: next } });
    },
    onSuccess: () => {
      toast.success("Profile updated.");
      queryClient.invalidateQueries({ queryKey: ["admin", "my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "team"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "display-name"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const nameDirty = Boolean(profile) && fullName.trim() !== (profile?.full_name ?? "").trim();

  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">/ your account</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">My profile</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Update the name your team sees, and set or change your password.
      </p>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand/15 font-display text-xl font-bold uppercase text-brand">
              {(fullName || email || "?").slice(0, 1)}
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-lg font-bold">
                {profile?.full_name || "Team member"}
              </div>
              <div className="truncate text-sm text-muted-foreground">{email}</div>
              <span className="mt-1.5 inline-flex rounded-full border border-brand/30 bg-brand/5 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-brand">
                {ROLE_LABEL[role]}
              </span>
            </div>
          </div>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              saveName.mutate();
            }}
          >
            <label className={labelClass}>
              Display name
              <input
                value={fullName}
                disabled={isLoading}
                minLength={2}
                maxLength={120}
                required
                onChange={(event) => setFullName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Work email
              <input value={email} readOnly className={`${inputClass} opacity-70`} />
              <span className="mt-1.5 block font-sans text-[11px] normal-case tracking-normal">
                Ask a super admin to change the email used for sign-in.
              </span>
            </label>
            <button
              type="submit"
              disabled={!nameDirty || saveName.isPending}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-foreground transition disabled:opacity-50"
            >
              {saveName.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save name
            </button>
          </form>

          <dl className="mt-6 grid gap-3 border-t border-border pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className={labelClass}>Access</dt>
              <dd className="mt-1 text-muted-foreground">{ROLE_SCOPE[role]}</dd>
            </div>
            <div>
              <dt className={labelClass}>Last sign-in</dt>
              <dd className="mt-1 text-muted-foreground">{formatDate(user.last_sign_in_at)}</dd>
              <dt className={`${labelClass} mt-3`}>Member since</dt>
              <dd className="mt-1 text-muted-foreground">{formatDate(profile?.created_at)}</dd>
            </div>
          </dl>
        </section>

        <ChangePassword demo={demo} email={email} />
      </div>
    </div>
  );
}

function ChangePassword({ demo, email }: { demo: boolean; email: string }) {
  const [mode, setMode] = useState<"current" | "code">("current");
  const [current, setCurrent] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  function reset() {
    setCurrent("");
    setCode("");
    setCodeSent(false);
    setPassword("");
    setConfirm("");
  }

  async function sendCode() {
    setBusy(true);
    try {
      if (!demo) await requestAuthEmail({ data: { email, flow: "recovery" } });
      setCodeSent(true);
      toast.success(`A 6-digit code has been sent to ${email}.`);
    } catch (error) {
      toast.error(friendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problem = passwordProblem(password, confirm);
    if (problem) {
      toast.error(problem);
      return;
    }
    setBusy(true);
    try {
      if (demo) {
        toast.success("Demo mode: password not changed.");
        reset();
        return;
      }
      if (mode === "current") {
        // Proves the person at the keyboard knows the password before replacing it.
        const { error } = await supabase.auth.signInWithPassword({ email, password: current });
        if (error) throw error;
      } else {
        if (!codeSent) throw new Error("Send a code to your email first.");
        const { error } = await supabase.auth.verifyOtp({
          email,
          token: code.trim(),
          type: "recovery",
        });
        if (error) throw error;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await recordPasswordChange().catch(() => undefined);
      toast.success("Password updated. Use it next time you sign in.");
      reset();
    } catch (error) {
      toast.error(friendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="h-fit rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2 text-brand">
        <KeyRound className="h-4 w-4" />
        <h2 className="font-display text-lg font-bold text-foreground">Password</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Invited by email and never set a password? Choose “Verify by email code”.
      </p>

      <div
        role="tablist"
        aria-label="How to confirm it is you"
        className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-border bg-background p-1"
      >
        {(
          [
            ["current", "Current password", ShieldCheck],
            ["code", "Verify by email code", Mail],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => {
              setMode(value);
              reset();
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-2 font-mono text-[9px] uppercase tracking-wider transition ${mode === value ? "bg-brand text-brand-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      <form className="mt-5 space-y-4" onSubmit={submit}>
        {mode === "current" ? (
          <label className={labelClass}>
            Current password
            <input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              className={inputClass}
            />
          </label>
        ) : (
          <div>
            <span className={labelClass}>Email code</span>
            <div className="mt-1.5 flex gap-2">
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                disabled={!codeSent}
                placeholder={codeSent ? "6-digit code" : "Send a code first"}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                className={`${inputClass} mt-0 text-center font-mono tracking-[0.4em]`}
              />
              <button
                type="button"
                onClick={() => void sendCode()}
                disabled={busy || !email}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> {codeSent ? "Resend" : "Send code"}
              </button>
            </div>
          </div>
        )}

        <label className={labelClass}>
          New password
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={12}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShow((visible) => !visible)}
              aria-label={show ? "Hide passwords" : "Show passwords"}
              className="absolute right-1.5 top-1/2 mt-[3px] grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </label>
        <label className={labelClass}>
          Confirm new password
          <input
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={12}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className={inputClass}
          />
        </label>
        <p className="text-xs text-muted-foreground">
          At least 12 characters, with a letter and a number.
        </p>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-foreground transition disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Update password
        </button>
      </form>
    </section>
  );
}

/** Brevo delivery status with a one-click test email, for super admins. */
export function EmailDeliveryCard({ demo }: { demo: boolean }) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["admin", "email-status", demo],
    enabled: !demo,
    staleTime: 60_000,
    retry: false,
    queryFn: () => getEmailStatus(),
  });

  const test = useMutation({
    mutationFn: () => sendTestEmailToSelf(),
    onSuccess: (result) => toast.success(`Test email sent to ${result.to}. Check the inbox.`),
    onError: (e: Error) => toast.error(e.message),
  });

  const ready = Boolean(data?.configured && data.authenticated && data.senderEmail && !data.error);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-brand" />
          <h2 className="font-display text-lg font-bold">Email delivery (Brevo)</h2>
        </div>
        {!demo && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider ${isLoading ? "border-border text-muted-foreground" : ready ? "border-brand/30 bg-brand/5 text-brand" : "border-destructive/40 bg-destructive/5 text-destructive"}`}
          >
            {isLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : ready ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <XCircle className="h-3 w-3" />
            )}
            {isLoading ? "Checking" : ready ? "Ready" : "Needs setup"}
          </span>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Sign-in codes, password resets, team invitations and lead notifications are sent through
        Brevo.
      </p>

      {demo ? (
        <p className="mt-4 text-sm text-muted-foreground">Demo mode does not send email.</p>
      ) : error ? (
        <p className="mt-4 text-sm text-destructive">{(error as Error).message}</p>
      ) : data ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          {[
            ["API key", data.configured ? (data.authenticated ? "Valid" : "Rejected") : "Missing"],
            ["Sender", data.senderEmail ?? "None verified"],
            ["From name", data.senderName ?? "—"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-border/80 bg-background/50 p-3">
              <dt className={labelClass}>{label}</dt>
              <dd className="mt-1 truncate" title={value}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {data?.error && (
        <div className="mt-4 rounded-xl border border-amber/40 bg-amber/10 p-4 text-sm leading-relaxed text-amber">
          <p>{data.error}</p>
          {!data.configured && (
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs">
              <li>In Brevo, open SMTP & API → API keys and create a key.</li>
              <li>
                Add it as <code className="font-mono">BREVO_API_KEY</code> in the hosting
                provider&apos;s server environment variables (never in a VITE_ variable).
              </li>
              <li>Verify a sender email or domain in Brevo, then redeploy.</li>
            </ol>
          )}
        </div>
      )}

      {!demo && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => test.mutate()}
            disabled={!ready || test.isPending}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-foreground disabled:opacity-50"
          >
            {test.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send test email to me
          </button>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Re-check
          </button>
        </div>
      )}
    </section>
  );
}
