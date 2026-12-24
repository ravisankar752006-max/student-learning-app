"""Branded Magenta-Black HTML Welcome Email service for LUMETRIX."""

from email.message import EmailMessage
import os
from pathlib import Path
import smtplib
import threading

WELCOME_PREVIEW_PATH = (
    Path("/tmp/last_welcome_email.html")
    if os.getenv("VERCEL")
    else Path(__file__).resolve().parent.parent.parent / "data" / "last_welcome_email.html"
)


def build_welcome_email_html(full_name: str, recipient_email: str, app_url: str) -> str:
    """Build the LUMETRIX Midnight-Black & Magenta-Violet branded HTML welcome invitation email."""
    safe_name = (full_name or "Learner").replace("<", "&lt;").replace(">", "&gt;")
    safe_email = (recipient_email or "").replace("<", "&lt;").replace(">", "&gt;")
    safe_url = app_url or "http://localhost:5173"

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to LUMETRIX</title>
</head>
<body style="margin:0;padding:0;background-color:#06050a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#ffffff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#06050a;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:linear-gradient(155deg,#2a0c3c 0%,#0a0612 56%,#1e0a30 100%);background-color:#12081c;border:1px solid rgba(217,70,239,0.45);border-radius:18px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.6);">
          <!-- Top Magenta Accent Bar -->
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#7c3aed 0%,#d946ef 50%,#f0abfc 100%);"></td>
          </tr>

          <!-- Header with LUMETRIX Logo & Brand -->
          <tr>
            <td style="padding:32px 32px 18px;text-align:center;">
              <div style="display:inline-block;padding:12px 18px;border-radius:14px;background:rgba(217,70,239,0.16);border:1px solid rgba(232,121,249,0.4);margin-bottom:14px;">
                <span style="font-size:24px;font-weight:900;letter-spacing:0.18em;color:#ffffff;">LUMETRI<span style="color:#e879f9;">X</span></span>
              </div>
              <div style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#d4cee6;margin-top:4px;">
                &mdash;&mdash;&nbsp;&nbsp;Illuminate Your Potential.&nbsp;&nbsp;&mdash;&mdash;
              </div>
            </td>
          </tr>

          <!-- Main Invitation Body -->
          <tr>
            <td style="padding:12px 32px 24px;">
              <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#ffffff;text-align:center;">
                Welcome to LUMETRIX, {safe_name}!
              </h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#d4cee6;text-align:center;">
                You are officially invited to study with us. Your personal AI-powered learning workspace is ready to turn dense lecture notes into clear understanding, interactive quizzes, and measurable mastery.
              </p>

              <!-- Feature Highlights Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:rgba(255,255,255,0.05);border:1px solid rgba(217,70,239,0.28);border-radius:12px;margin:20px 0;">
                <tr>
                  <td style="padding:18px 20px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#f0abfc;margin-bottom:10px;">
                      WHAT AWAITS IN YOUR WORKSPACE
                    </div>
                    <p style="margin:0 0 8px;font-size:13.5px;color:#ffffff;">
                      <strong style="color:#e879f9;">&#10022; Notes Summarizer:</strong> Upload PDF or TXT notes for instant short &amp; detailed revision sheets.
                    </p>
                    <p style="margin:0 0 8px;font-size:13.5px;color:#ffffff;">
                      <strong style="color:#e879f9;">&#10022; AI Quiz &amp; Studio:</strong> Ask grounded questions and test recall with interactive MCQs.
                    </p>
                    <p style="margin:0;font-size:13.5px;color:#ffffff;">
                      <strong style="color:#e879f9;">&#10022; Concept Explorer &amp; Planner:</strong> Track subject mastery, streaks, and weekly study goals.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <div style="text-align:center;margin:26px 0 8px;">
                <a href="{safe_url}" style="display:inline-block;padding:13px 28px;border-radius:10px;background:linear-gradient(135deg,#c026d3 0%,#7c3aed 100%);background-color:#c026d3;color:#ffffff;text-decoration:none;font-weight:700;font-size:14.5px;letter-spacing:0.03em;border:1px solid rgba(240,171,252,0.5);">
                  Start Studying on LUMETRIX &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 32px 26px;border-top:1px solid rgba(255,255,255,0.1);text-align:center;">
              <p style="margin:0 0 4px;font-size:12px;color:#b8b2c8;">
                Account registered for <strong style="color:#ffffff;">{safe_email}</strong>
              </p>
              <p style="margin:0;font-size:11px;color:#8e85a8;">
                &copy; 2026 LUMETRIX &middot; {safe_url} &middot; Illuminate Your Potential.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_welcome_email(recipient_email: str, full_name: str) -> bool:
    """
    Render and send the branded Magenta-Black LUMETRIX Welcome Email.
    Saves a local preview copy to backend/data/last_welcome_email.html and delivers via SMTP
    in a background thread when SMTP_USER and SMTP_PASS are configured.
    """
    app_url = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").strip() or "http://localhost:5173"
    html_body = build_welcome_email_html(full_name, recipient_email, app_url)

    try:
        WELCOME_PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
        WELCOME_PREVIEW_PATH.write_text(html_body, encoding="utf-8")
    except OSError:
        pass

    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    if not smtp_user or not smtp_pass:
        print(
            f"[LUMETRIX WELCOME EMAIL] Prepared branded Magenta-Black welcome email for {recipient_email} "
            f"(preview saved to {WELCOME_PREVIEW_PATH}; set SMTP_USER & SMTP_PASS to send live).",
            flush=True,
        )
        return False

    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip() or "smtp.gmail.com"
    smtp_port = int(os.getenv("SMTP_PORT", "587").strip() or "587")
    smtp_from = os.getenv("SMTP_FROM", smtp_user).strip() or smtp_user

    msg = EmailMessage()
    msg["Subject"] = "Welcome to LUMETRIX — Your Invitation to Study With Us"
    msg["From"] = f"LUMETRIX <{smtp_from}>"
    msg["To"] = recipient_email
    msg.set_content(
        f"Welcome to LUMETRIX, {full_name}!\n\n"
        f"You are officially invited to study with us on LUMETRIX — Illuminate Your Potential.\n"
        f"Open your workspace: {app_url}\n"
    )
    msg.add_alternative(html_body, subtype="html")

    def _deliver():
        try:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.send_message(msg)
            print(f"[LUMETRIX WELCOME EMAIL] Sent to {recipient_email}", flush=True)
        except Exception as exc:
            print(f"[LUMETRIX WELCOME EMAIL] SMTP send failed for {recipient_email}: {exc}", flush=True)

    threading.Thread(target=_deliver, daemon=True).start()
    return True
