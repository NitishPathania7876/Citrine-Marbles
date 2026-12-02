import { env } from "../_core/env";

type ForbiddenEmailFields = {
  from?: never;
  fromEmail?: never;
  fromName?: never;
  subject?: never;
  html?: never;
  text?: never;
  content?: never;
  toEmail?: never;
};

export type SendEmailInput = {
  email: string;
  code: string;
  expiresInMinutes: number;
  siteName?: string;
  locale?: string;
} & ForbiddenEmailFields;

export type TemplateEmailInput = {
  templateId: string;
  locale?: string;
  senderMode?: "auto" | "public" | "custom_domain";
  data: Record<string, unknown>;
  recipient?: {
    email?: string;
  };
} & ForbiddenEmailFields;

export class MessageServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: number
  ) {
    super(message);
    this.name = "MessageServiceError";
  }
}

// Server-only platform template email bridge. Gateway owns sender identity,
// subject lines, and HTML templates; generated apps pass structured fields only.
function gatewayUrl(path: string) {
  return `${env.SKYWORK_GATEWAY_BASE_URL.replace(/\/+$/, "")}${path}`;
}

async function postMessage(path: string, body: unknown) {
  if (!env.SKYWORK_API_TOKEN) {
    throw new MessageServiceError("SKYWORK_API_TOKEN is not configured", 500);
  }

  const response = await fetch(gatewayUrl(path), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Skywork-Api-Token": env.SKYWORK_API_TOKEN
    },
    body: JSON.stringify(body)
  });

  let responseBody: unknown = null;
  try {
    responseBody = await response.json();
  } catch {
    // Keep the original HTTP status in the thrown error below.
  }

  const envelope = responseBody as { code?: number; message?: string; data?: unknown } | null;
  if (!response.ok || !envelope || envelope.code !== 0) {
    throw new MessageServiceError(
      envelope?.message || "failed to send email",
      response.status,
      envelope?.code
    );
  }

  return envelope.data;
}

export async function sendTemplateEmail(input: TemplateEmailInput) {
  const body = {
    template_id: input.templateId,
    sender_mode: input.senderMode ?? "auto",
    data: input.data,
    recipient: input.recipient ?? {}
  } as {
    template_id: string;
    locale?: string;
    sender_mode: "auto" | "public" | "custom_domain";
    data: Record<string, unknown>;
    recipient: { email?: string };
  };
  if (input.locale) {
    body.locale = input.locale;
  }
  return postMessage("/api/v1/website/message/email/template/send", body);
}

async function sendVerificationCodeViaResend(input: SendEmailInput) {
  const brand = input.siteName && input.siteName !== "Website" ? input.siteName : "Citrine Marbles";
  const subject = `${brand} verification code: ${input.code}`;
  const text = `Your ${brand} verification code is ${input.code}. It expires in ${input.expiresInMinutes} minutes.`;
  const html = [
    `<div style="font-family:Georgia,serif;background:#121212;color:#F8F6F2;padding:32px 24px;max-width:480px;margin:0 auto;border:1px solid rgba(200,164,93,0.35);">`,
    `<p style="font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#C8A45D;margin:0 0 12px;">${escapeHtml(brand)}</p>`,
    `<h1 style="font-size:24px;font-weight:500;margin:0 0 16px;color:#F8F6F2;">Verify your email</h1>`,
    `<p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#D6D0C4;margin:0 0 24px;">Enter this 6-digit verification code to complete your account setup:</p>`,
    `<div style="font-family:monospace;font-size:32px;letter-spacing:0.28em;font-weight:700;color:#C8A45D;background:#1B1A17;padding:16px 20px;text-align:center;border:1px solid rgba(200,164,93,0.3);margin:0 0 24px;">${escapeHtml(input.code)}</div>`,
    `<p style="font-family:Arial,sans-serif;font-size:12px;color:#9E978B;margin:0;">This code expires in ${input.expiresInMinutes} minutes. If you did not request it, you can safely ignore this email.</p>`,
    `</div>`
  ].join("");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.RESEND_API_KEY}`
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [input.email],
      subject,
      html,
      text
    })
  });

  let responseBody: unknown = null;
  try {
    responseBody = await response.json();
  } catch {
    // Keep original status in thrown error below.
  }

  const payload = responseBody as { id?: string; message?: string } | null;
  if (!response.ok) {
    throw new MessageServiceError(payload?.message || "Failed to send email via Resend", response.status);
  }

  return payload;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendEmailVerificationCode(input: SendEmailInput) {
  if (!env.SKYWORK_API_TOKEN && env.RESEND_API_KEY) {
    return sendVerificationCodeViaResend(input);
  }

  return sendTemplateEmail({
    templateId: "email_verification_code",
    locale: input.locale,
    data: {
      code: input.code,
      expires_in_minutes: input.expiresInMinutes,
      site_name: input.siteName ?? "Website"
    },
    recipient: {
      email: input.email
    }
  });
}
