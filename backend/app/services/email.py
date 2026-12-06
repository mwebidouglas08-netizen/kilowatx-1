import os
import json
import smtplib
import ssl
import socket
import urllib.request
import urllib.error
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

logger = logging.getLogger(__name__)

RESEND_API_URL = "https://api.resend.com/emails"


def _force_ipv4_connection(host: str, port: int, timeout: int = 10):
    """Create a plain TCP connection forced to IPv4, avoiding 'address family not supported' on Render."""
    try:
        infos = socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)
        if not infos:
            raise OSError(f"Could not resolve {host} via IPv4")
        # Try each resolved address until one connects
        last_err = None
        for info in infos:
            try:
                addr = info[4]
                raw = socket.create_connection(addr, timeout=timeout)
                return raw
            except Exception as e:
                last_err = e
                continue
        raise last_err or OSError(f"Could not connect to {host}:{port} via IPv4")
    except Exception:
        raise


class EmailService:
    """Email notification service for KilowattX.

    Transport priority:
      1. SMTP (smtplib) — primary, uses SMTP_HOST/PORT/USER/PASS env vars
      2. Resend REST API — fallback, uses RESEND_API_KEY env var
    """

    last_error: str = ""

    def _get_smtp_config(self):
        return {
            "host": os.getenv("SMTP_HOST", "").strip(),
            "port": int(os.getenv("SMTP_PORT", "587")),
            "user": os.getenv("SMTP_USER", "").strip(),
            "password": os.getenv("SMTP_PASS", "").strip(),
            "from_email": os.getenv("EMAIL_FROM", "noreply@kilowattx.com").strip(),
            "from_name": os.getenv("EMAIL_FROM_NAME", "KilowattX").strip(),
        }

    def _get_resend_config(self):
        from_email = os.getenv("EMAIL_FROM", "").strip()
        if not from_email or from_email == "noreply@kilowattx.com":
            from_email = "onboarding@resend.dev"
        return {
            "api_key": os.getenv("RESEND_API_KEY", "").strip(),
            "from_email": from_email,
            "from_name": os.getenv("EMAIL_FROM_NAME", "KilowattX").strip(),
            "frontend_url": os.getenv("FRONTEND_URL", "https://kilowatx-1-nine.vercel.app"),
        }

    def _send_via_smtp(self, to_email: str, subject: str, html_body: str) -> bool:
        """Send email via SMTP (smtplib). Returns True on success."""
        cfg = self._get_smtp_config()
        host = cfg["host"]
        port = cfg["port"]
        user = cfg["user"]
        password = cfg["password"]
        from_email = cfg["from_email"]
        from_name = cfg["from_name"]

        if not host:
            return False

        msg = MIMEMultipart("alternative")
        msg["From"] = f"{from_name} <{from_email}>"
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.attach(MIMEText(html_body, "html"))

        server = None
        try:
            if port == 465:
                # SMTP_SSL: direct SSL connection (e.g. Gmail smtp.gmail.com:465)
                ctx = ssl.create_default_context()
                server = smtplib.SMTP_SSL(host, port, context=ctx, timeout=10)
                # Force IPv4 socket under the SSL layer
                try:
                    raw = _force_ipv4_connection(host, port, timeout=10)
                    server.sock = ctx.wrap_socket(raw, server_hostname=host)
                except Exception:
                    pass  # already connected via SMTP_SSL default path
            else:
                # STARTTLS: plain TCP then upgrade (e.g. port 587)
                # Try IPv4 forced connection; fall back to default if it fails
                try:
                    raw = _force_ipv4_connection(host, port, timeout=10)
                    server = smtplib.SMTP(host, port, timeout=10)
                    server.sock = raw
                except Exception:
                    server = smtplib.SMTP(host, port, timeout=10)
                server.ehlo()
                try:
                    server.starttls(context=ssl.create_default_context())
                    server.ehlo()
                except Exception as e:
                    # If STARTTLS fails, try without TLS for debug
                    logger.warning(f"[SMTP] STARTTLS failed for {to_email}: {e}, trying plain")
                    pass

            if user and password:
                server.login(user, password)
            server.sendmail(from_email, [to_email], msg.as_string())
            try: server.quit()
            except: pass
            logger.info(f"[SMTP] Email sent to {to_email}: {subject}")
            print(f"[SMTP SENT] To: {to_email} | Subject: {subject} | From: {from_email}")
            return True
        except Exception as e:
            self.last_error = f"SMTP error: {e}"
            logger.warning(f"[SMTP] Failed for {to_email}: {e}")
            print(f"[SMTP FAILED] To: {to_email} | Subject: {subject} | Error: {e}")
            if server:
                try: server.quit()
                except: pass
            return False

    def _send_via_resend(self, to_email: str, subject: str, html_body: str) -> bool:
        """Send email via Resend REST API (HTTPS/443). Returns True on success."""
        cfg = self._get_resend_config()
        api_key = cfg["api_key"]
        from_email = cfg["from_email"]
        from_name = cfg["from_name"]

        if not api_key:
            return False

        sender = f"{from_name} <{from_email}>"
        payload = json.dumps({
            "from": sender,
            "to": [to_email],
            "subject": subject,
            "html": html_body,
        }).encode("utf-8")

        req = urllib.request.Request(
            RESEND_API_URL,
            data=payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                status = resp.status
                if status in (200, 201, 202):
                    logger.info(f"[RESEND] Email sent to {to_email}: {subject}")
                    print(f"[RESEND SENT] To: {to_email} | Subject: {subject} | Status: {status}")
                    return True
                else:
                    body = resp.read().decode("utf-8", errors="replace")[:300]
                    self.last_error = f"Resend returned {status}: {body}"
                    logger.error(f"[RESEND] Status {status} for {to_email}: {body}")
                    return False
        except urllib.error.HTTPError as e:
            error_body = e.read().decode("utf-8", errors="replace")[:500]
            self.last_error = f"Resend HTTP {e.code}: {error_body}"
            logger.error(f"[RESEND] HTTP {e.code} for {to_email}: {error_body}")
            return False
        except Exception as e:
            self.last_error = f"Resend error: {e}"
            logger.error(f"[RESEND] Failed for {to_email}: {e}")
            return False

    def _send_email(self, to_email: str, subject: str, html_body: str) -> bool:
        """Send email using SMTP first, then Resend fallback."""
        self.last_error = ""

        # 1) Try SMTP
        if self._send_via_smtp(to_email, subject, html_body):
            return True

        # 2) Try Resend API
        if self._send_via_resend(to_email, subject, html_body):
            return True

        # 3) Both failed
        if not self.last_error:
            self.last_error = "No email transport configured. Set SMTP_HOST/SMTP_USER/SMTP_PASS or RESEND_API_KEY on Render."
        logger.warning(f"[EMAIL] All transports failed for {to_email}: {self.last_error}")
        print(f"[EMAIL FAILED] To: {to_email} | Subject: {subject} | {self.last_error}")
        return False

    # ---------------------------------------------------------------------------
    # Public helpers
    # ---------------------------------------------------------------------------

    def send_application_received(self, to_email: str, name: str) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            heading="Application Received",
            heading_color="#d97706",
            greeting=f"Hi {name},",
            body="<p>Thank you for applying to join the KilowattX Care network as a technician.</p>",
            card=f"""
                <p style="color:#475569;margin:0"><strong>Status:</strong> <span style="color:#d97706">Pending Review</span></p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Expected Review Time:</strong> 24-48 hours</p>
            """,
            extra="<p style='color:#475569;line-height:1.6'>Our admin team will review your KYC documents and certifications. You will receive an email once your application is approved.</p>",
            cta_label="View Dashboard",
            cta_url=f"{url}/care/technician/dashboard",
            cta_color="#d97706",
        )
        return self._send_email(to_email, "KilowattX — Application Received", html)

    def send_application_approved(self, to_email: str, name: str) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            heading="Application Approved!",
            heading_color="#16a34a",
            greeting=f"Hi {name},",
            body="<p>Congratulations! Your technician application has been approved by our admin team.</p>",
            card="""
                <p style="color:#166534;margin:0;font-weight:bold">What you can do now:</p>
                <ul style="color:#166534;margin:10px 0 0;padding-left:20px">
                    <li>Access job postings in your area</li>
                    <li>Submit quotes to customers</li>
                    <li>Manage your active jobs</li>
                    <li>Track your earnings</li>
                </ul>
            """,
            card_bg="#f0fdf4",
            card_border="#bbf7d0",
            cta_label="Go to Job Board",
            cta_url=f"{url}/care/technician",
            cta_color="#16a34a",
        )
        return self._send_email(to_email, "KilowattX — Application Approved!", html)

    def send_application_rejected(self, to_email: str, name: str, reason: str) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            heading="Application Not Approved",
            heading_color="#dc2626",
            greeting=f"Hi {name},",
            body="<p>Thank you for your interest in joining KilowattX Care. After reviewing your application, we are unable to approve it at this time.</p>",
            card=f"""
                <p style="color:#991b1b;margin:0;font-weight:bold">Reason for rejection:</p>
                <p style="color:#991b1b;margin:10px 0 0 0">{reason}</p>
            """,
            card_bg="#fef2f2",
            card_border="#fecaca",
            extra="<p style='color:#475569;line-height:1.6'>You can re-apply with updated documents. Please ensure all KYC documents are valid and clearly visible.</p>",
            cta_label="Re-apply Now",
            cta_url=f"{url}/care/technician/signup",
            cta_color="#dc2626",
        )
        return self._send_email(to_email, "KilowattX — Application Update", html)

    def send_job_assigned(self, to_email: str, tech_name: str, job_type: str, customer_name: str) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            heading="New Job Assignment",
            greeting=f"Hi {tech_name},",
            body="<p>Your quote has been accepted! You have a new job assignment.</p>",
            card=f"""
                <p style="color:#475569;margin:0"><strong>Job Type:</strong> {job_type}</p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Customer:</strong> {customer_name}</p>
            """,
            extra="<p style='color:#475569;line-height:1.6'>Please start the job by uploading a before photo from your dashboard.</p>",
            cta_label="View Job Details",
            cta_url=f"{url}/care/technician",
            cta_color="#2563eb",
        )
        return self._send_email(to_email, "KilowattX — New Job Assignment", html)

    def send_job_completed(self, to_email: str, customer_name: str, job_type: str, tech_name: str, amount: float) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            heading="Job Completed",
            greeting=f"Hi {customer_name},",
            body=f"<p>Your service request has been completed by <strong>{tech_name}</strong>. Please review the work and approve to release payment.</p>",
            card=f"""
                <p style="color:#475569;margin:0"><strong>Job Type:</strong> {job_type}</p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Technician:</strong> {tech_name}</p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Amount:</strong> KES {amount:,.2f}</p>
            """,
            extra="<p style='color:#475569;line-height:1.6'>Your payment is held in escrow. Once you approve the work, the technician receives 85% (15% platform fee).</p>",
            cta_label="Review & Approve",
            cta_url=f"{url}/care",
            cta_color="#7c3aed",
        )
        return self._send_email(to_email, "KilowattX — Job Completed — Action Required", html)

    def send_household_welcome(self, to_email: str, name: str) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"].rstrip("/")
        safe_name = (name or "there").strip()
        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to KilowattX</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1b1b1b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f6f1;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e5e9df;box-shadow:0 8px 28px rgba(27,27,27,0.06);">
          <!-- Hero Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#3d4b2e 0%,#6b8253 100%);padding:40px 32px;text-align:center;">
              <div style="display:inline-block;background-color:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);padding:7px 16px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#ffffff;margin-bottom:14px;">
                &#10003; Email Verified &middot; Account Active
              </div>
              <h1 style="margin:0;font-size:30px;line-height:1.2;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">
                Welcome to KilowattX, {safe_name}!
              </h1>
              <p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:rgba(255,255,255,0.92);">
                Powering sustainable futures through clean, verifiable energy.
              </p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:36px 32px;">
              <p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#1b1b1b;font-weight:600;">
                Hi {safe_name},
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.75;color:#404040;">
                Your email is verified and your <strong>KilowattX</strong> account is officially live! You now have full access to your personal clean-energy dashboard, verified solar technicians with escrow protection, live smart-meter tracking, and carbon credit rewards.
              </p>

              <!-- Primary CTA -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0 30px;">
                <tr>
                  <td align="center">
                    <a href="{url}/dashboard"
                       style="display:inline-block;background-color:#6b8253;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:16px 38px;border-radius:999px;box-shadow:0 6px 18px rgba(107,130,83,0.32);">
                      Open My KilowattX Dashboard &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Interactive Quick-Start Cards -->
              <p style="margin:0 0 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:#6b8253;">
                Quick-Start Actions
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0 10px;">
                <tr>
                  <td style="background-color:#f8faf5;border:1px solid #e6ebe0;border-radius:14px;padding:16px 18px;">
                    <a href="{url}/care/enhanced" style="text-decoration:none;color:#1b1b1b;display:block;">
                      <strong style="font-size:15px;color:#3d4b2e;">&#128295; Find a Verified Solar Technician &rarr;</strong>
                      <p style="margin:4px 0 0;font-size:13px;line-height:1.55;color:#525252;">Book GIS-matched, KYC-verified fundis with escrow-protected payments.</p>
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="background-color:#f8faf5;border:1px solid #e6ebe0;border-radius:14px;padding:16px 18px;">
                    <a href="{url}/bulkbuy" style="text-decoration:none;color:#1b1b1b;display:block;">
                      <strong style="font-size:15px;color:#3d4b2e;">&#128230; Join Community Bulk Buying &rarr;</strong>
                      <p style="margin:4px 0 0;font-size:13px;line-height:1.55;color:#525252;">Pool demand with other households for wholesale solar panels, batteries &amp; inverters.</p>
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="background-color:#f8faf5;border:1px solid #e6ebe0;border-radius:14px;padding:16px 18px;">
                    <a href="{url}/carbon" style="text-decoration:none;color:#1b1b1b;display:block;">
                      <strong style="font-size:15px;color:#3d4b2e;">&#127807; Track Your Carbon Vault &rarr;</strong>
                      <p style="margin:4px 0 0;font-size:13px;line-height:1.55;color:#525252;">Turn your clean energy generation into verifiable carbon credits and savings.</p>
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:24px 0 0;font-size:13px;line-height:1.65;color:#525252;">
                Need help getting started? Reply to this email or reach our Nairobi support team anytime at <a href="mailto:info@kilowattx.com" style="color:#6b8253;font-weight:600;text-decoration:none;">info@kilowattx.com</a>.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#151515;padding:26px 32px;text-align:center;">
              <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#ffffff;">
                &#9889; KilowattX &middot; Nairobi, Kenya
              </p>
              <p style="margin:0;font-size:12px;color:#9ca3af;">
                Decentralizing clean energy access across Africa &mdash; &copy; 2026 KilowattX.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""
        return self._send_email(to_email, f"Welcome to KilowattX, {safe_name}! Your Account is Ready", html)

    def send_household_update(self, to_email: str, name: str) -> bool:
        cfg = self._get_resend_config()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            heading="Profile Updated",
            greeting=f"Hi {name},",
            body="<p>Your household profile was updated successfully. If you did not make this change, please contact support immediately.</p>",
            cta_label="View Dashboard",
            cta_url=f"{url}/dashboard",
            cta_color="#0f172a",
        )
        return self._send_email(to_email, "KilowattX — Your Household Profile Was Updated", html)

    # ---------------------------------------------------------------------------
    # HTML template engine
    # ---------------------------------------------------------------------------

    def _wrap_email(
        self,
        heading: str,
        greeting: str,
        body: str,
        heading_color: str = "#1e293b",
        gradient_start: str = "#1e40af",
        gradient_end: str = "#2563eb",
        subtitle: str = "",
        card: str = "",
        card_bg: str = "#ffffff",
        card_border: str = "#e2e8f0",
        extra: str = "",
        cta_label: str = "",
        cta_url: str = "",
        cta_color: str = "#2563eb",
    ) -> str:
        subtitle_html = f'<p style="color:#dbeafe;margin:8px 0 0">{subtitle}</p>' if subtitle else ""
        card_html = (
            f'<div style="background:{card_bg};border:1px solid {card_border};border-radius:8px;padding:20px;margin:20px 0">{card}</div>'
            if card else ""
        )
        cta_html = (
            f'<div style="text-align:center;margin:30px 0"><a href="{cta_url}" style="background:{cta_color};color:#fff;padding:12px 30px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">{cta_label}</a></div>'
            if cta_label and cta_url else ""
        )

        return f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:30px 10px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
  <tr><td style="background:linear-gradient(135deg,{gradient_start},{gradient_end});padding:30px;border-radius:12px 12px 0 0;text-align:center">
    <h1 style="color:#fff;margin:0;font-size:26px;letter-spacing:0.5px">KilowattX</h1>
    {subtitle_html}
  </td></tr>
  <tr><td style="background:#fff;padding:30px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px">
    <h2 style="color:{heading_color};margin-top:0;font-size:20px">{heading}</h2>
    <p style="color:#475569;line-height:1.7;margin:0 0 16px">{greeting}</p>
    {body}
    {card_html}
    {extra}
    {cta_html}
  </td></tr>
  <tr><td style="padding:16px;text-align:center">
    <p style="color:#94a3b8;font-size:11px;margin:0">You are receiving this because you have a KilowattX account.</p>
    <p style="color:#cbd5e1;font-size:11px;margin:6px 0 0">&copy; 2026 KilowattX. All rights reserved.</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>"""


email_service = EmailService()
