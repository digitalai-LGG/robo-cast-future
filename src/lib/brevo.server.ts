type BrevoSender = {
  active?: boolean;
  email?: string;
  id?: number;
  name?: string;
};

const BREVO_API = "https://api.brevo.com/v3";

/** Turns Brevo's raw API errors into messages an administrator can act on. */
function brevoErrorMessage(status: number, body: { code?: string; message?: string }) {
  if (status === 401) {
    return "Brevo rejected the API key. Create a new key in Brevo (SMTP & API > API keys) and update BREVO_API_KEY on the server.";
  }
  if (status === 403 && /ip/i.test(body.message ?? "")) {
    return "Brevo blocked this server's IP address. In Brevo, open Security > Authorised IPs and allow the hosting provider, or deactivate IP blocking.";
  }
  if (/sender/i.test(body.message ?? "")) {
    return `Brevo refused the sender: ${body.message}. Verify the sender email or domain in Brevo (Senders, Domains & Dedicated IPs).`;
  }
  return body.message || `Brevo request failed with status ${status}.`;
}

async function brevoRequest<T>(apiKey: string, path: string, init: RequestInit = {}) {
  const response = await fetch(`${BREVO_API}${path}`, {
    ...init,
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(brevoErrorMessage(response.status, body));
  return body as T;
}

/**
 * Chooses the verified sender used for every Modtech email. BREVO_SENDER_EMAIL
 * (server env) pins a specific sender; otherwise the first active sender wins.
 */
export async function getBrevoSender(apiKey: string, name = "Modtech Machine") {
  const body = await brevoRequest<{ senders?: BrevoSender[] }>(apiKey, "/senders");
  const active = (body.senders ?? []).filter((item) => item.active && item.id);
  const preferred = (process.env["BREVO_SENDER_EMAIL"] ?? "").trim().toLowerCase();
  const sender =
    (preferred && active.find((item) => item.email?.toLowerCase() === preferred)) || active[0];
  if (!sender?.id) {
    throw new Error(
      "No verified Brevo sender is available. Add and verify a sender in Brevo (Senders, Domains & Dedicated IPs).",
    );
  }
  const senderName = (process.env["BREVO_SENDER_NAME"] ?? "").trim() || name;
  return { id: sender.id, name: senderName, email: sender.email };
}

export async function sendBrevoEmail(apiKey: string, payload: Record<string, unknown>) {
  const sender = payload["sender"] as { id?: number; name?: string } | undefined;
  // Brevo accepts either a sender id or an email; sending both can be rejected.
  const body = {
    ...payload,
    sender: sender?.id ? { id: sender.id, name: sender.name } : sender,
  };
  return brevoRequest<{ messageId?: string }>(apiKey, "/smtp/email", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export type EmailServiceStatus = {
  configured: boolean;
  authenticated: boolean;
  senderEmail: string | null;
  senderName: string | null;
  senderCount: number;
  error: string | null;
};

/** Read-only health check used by the admin dashboard. Never returns the key. */
export async function getEmailServiceStatus(): Promise<EmailServiceStatus> {
  const apiKey = process.env["BREVO_API_KEY"];
  const empty = { senderEmail: null, senderName: null, senderCount: 0 };
  if (!apiKey) {
    return {
      configured: false,
      authenticated: false,
      ...empty,
      error: "BREVO_API_KEY is not set on the server.",
    };
  }
  try {
    await brevoRequest(apiKey, "/account");
  } catch (error) {
    return {
      configured: true,
      authenticated: false,
      ...empty,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  try {
    const body = await brevoRequest<{ senders?: BrevoSender[] }>(apiKey, "/senders");
    const active = (body.senders ?? []).filter((item) => item.active && item.id);
    const sender = await getBrevoSender(apiKey);
    return {
      configured: true,
      authenticated: true,
      senderEmail: sender.email ?? null,
      senderName: sender.name,
      senderCount: active.length,
      error: null,
    };
  } catch (error) {
    return {
      configured: true,
      authenticated: true,
      ...empty,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
