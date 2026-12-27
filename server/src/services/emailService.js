/**
 * UNCOVER - Resend Email Delivery Service
 * Sends transactional password reset emails via Resend REST API.
 * Fails gracefully when RESEND_API_KEY or RESEND_FROM_EMAIL are not configured.
 */

const { getEmailConfig } = require("../config/env");
const ApiError = require("../utils/ApiError");

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function ensureEmailConfigured() {
  const cfg = getEmailConfig();
  if (!cfg.configured) {
    throw new ApiError(
      503,
      "Password reset email delivery is not configured on the server.",
      "EMAIL_NOT_CONFIGURED"
    );
  }
  return cfg;
}

function buildResetEmailHtml({ name, resetUrl }) {
  const safeName = String(name || "Researcher").replace(/[<>&"]/g, "");
  return `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; background:#06080F; color:#F4F6FB; padding:32px; border-radius:12px; max-width:560px; margin:0 auto;">
      <div style="font-size:12px; letter-spacing:0.14em; color:#D7FF3C; text-transform:uppercase; margin-bottom:10px;">UNCOVER SECURITY</div>
      <h1 style="font-size:22px; margin:0 0 14px; color:#F4F6FB;">Reset your password</h1>
      <p style="font-size:14px; line-height:1.6; color:#C5CEE0; margin:0 0 20px;">
        Hello ${safeName}, we received a request to reset your UNCOVER account password. This link expires in <strong>15 minutes</strong> and can only be used once.
      </p>
      <a href="${resetUrl}" style="display:inline-block; background:#D7FF3C; color:#06080F; font-weight:700; text-decoration:none; padding:12px 22px; border-radius:9999px; font-size:14px;">
        Reset Password
      </a>
      <p style="font-size:12px; line-height:1.5; color:#8492B0; margin:24px 0 0;">
        If you did not request this change, you can safely ignore this email. Your password will remain unchanged.
      </p>
    </div>
  `.trim();
}

async function sendPasswordResetEmail({ to, name, resetUrl }, deps = {}) {
  const cfg = ensureEmailConfigured();
  const fetchImpl = deps.fetchImpl || globalThis.fetch;

  if (typeof fetchImpl !== "function") {
    throw new ApiError(500, "HTTP client is unavailable for email delivery.", "EMAIL_DELIVERY_FAILED");
  }

  let response;
  try {
    response = await fetchImpl(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: cfg.fromEmail,
        to: [to],
        subject: "Reset your UNCOVER password",
        html: buildResetEmailHtml({ name, resetUrl }),
        text: `Reset your UNCOVER password (expires in 15 minutes): ${resetUrl}`
      })
    });
  } catch {
    throw new ApiError(
      502,
      "Unable to reach email delivery provider. Please try again shortly.",
      "EMAIL_DELIVERY_FAILED"
    );
  }

  if (!response.ok) {
    throw new ApiError(
      502,
      "Email delivery provider rejected the reset request.",
      "EMAIL_DELIVERY_FAILED"
    );
  }

  return { sent: true };
}

module.exports = {
  ensureEmailConfigured,
  sendPasswordResetEmail
};
