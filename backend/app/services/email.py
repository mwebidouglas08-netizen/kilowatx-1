import os
import json
import smtplib
import urllib.request
import urllib.error
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging

logger = logging.getLogger(__name__)

SENDGRID_API_URL = "https://api.sendgrid.com/v3/mail/send"


class EmailService:
    """Email notification service for KilowattX.

    Supports two providers:
      - sendgrid  (default, recommended for Render) — REST API over HTTPS/443
      - smtp      (fallback, blocked on Render free tier)
    """

    last_error: str = ""
    last_provider: str = ""

    def _get_settings(self):
        smtp_user = os.getenv("SMTP_USER", "").strip()
        from_email_raw = os.getenv("EMAIL_FROM", "").strip()
        if not from_email_raw or from_email_raw == "noreply@kilowattx.com":
            from_email = smtp_user if smtp_user and "@" in smtp_user else "noreply@kilowattx.com"
        else:
            from_email = from_email_raw
        smtp_pass = os.getenv("SMTP_PASS", "").replace(" ", "").strip()
        return {
            "provider": os.getenv("EMAIL_PROVIDER", "sendgrid").strip().lower(),
            "sendgrid_api_key": os.getenv("SENDGRID_API_KEY", "").strip(),
            "smtp_host": os.getenv("SMTP_HOST", "").strip(),
            "smtp_port": int(os.getenv("SMTP_PORT", "587") or "587"),
            "smtp_user": smtp_user,
            "smtp_pass": smtp_pass,
            "from_email": from_email,
            "from_name": os.getenv("EMAIL_FROM_NAME", "KilowattX"),
            "frontend_url": os.getenv("FRONTEND_URL", "https://kilowattx-user-frontend-rouge.vercel.app"),
        }

    def _send_email(self, to_email: str, subject: str, html_body: str) -> bool:
        cfg = self._get_settings()
        provider = cfg["provider"]
        self.last_error = ""

        if provider == "sendgrid" and cfg["sendgrid_api_key"]:
            return self._send_via_sendgrid(cfg, to_email, subject, html_body)
        elif cfg["smtp_host"] and cfg["smtp_user"] and cfg["smtp_pass"]:
            return self._send_via_smtp(cfg, to_email, subject, html_body)
        else:
            self.last_error = (
                f"No email provider configured. "
                f"Set SENDGRID_API_KEY (recommended) or SMTP_HOST/USER/PASS on Render. "
                f"provider={provider}, sendgrid_key={'set' if cfg['sendgrid_api_key'] else 'empty'}, "
                f"smtp_host={'set' if cfg['smtp_host'] else 'empty'}, "
                f"smtp_user={'set' if cfg['smtp_user'] else 'empty'}, "
                f"smtp_pass={'set' if cfg['smtp_pass'] else 'empty'}"
            )
            logger.warning(f"Email not configured. Would send to {to_email}: {subject}")
            print(f"[EMAIL NOT CONFIGURED] To: {to_email} | Subject: {subject} | {self.last_error}")
            return False

    def _send_via_sendgrid(self, cfg, to_email, subject, html_body):
        api_key = cfg["sendgrid_api_key"]
        from_email = cfg["from_email"]
        from_name = cfg["from_name"]
        self.last_provider = "sendgrid"

        payload = {
            "personalizations": [
                {
                    "to": [{"email": to_email}],
                    "subject": subject,
                }
            ],
            "from": {"email": from_email, "name": from_name},
            "content": [
                {"type": "text/html", "value": html_body}
            ],
        }

        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            SENDGRID_API_URL,
            data=data,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                status = resp.status
                body = resp.read().decode("utf-8", errors="replace")
                if status in (200, 201, 202):
                    logger.info(f"[SENDGRID] Email sent to {to_email}: {subject} (status={status})")
                    print(f"[EMAIL SENT via SendGrid] To: {to_email} | Subject: {subject} | From: {from_email} | Status: {status}")
                    return True
                else:
                    self.last_error = f"SendGrid returned status {status}: {body[:200]}"
                    logger.error(f"[SENDGRID] Unexpected status {status} for {to_email}: {body[:200]}")
                    print(f"[EMAIL FAILED via SendGrid] To: {to_email} | Subject: {subject} | Status: {status} | {body[:200]}")
                    return False
        except urllib.error.HTTPError as e:
            error_body = e.read().decode("utf-8", errors="replace")[:500]
            self.last_error = f"SendGrid HTTP {e.code}: {error_body}"
            logger.error(f"[SENDGRID] HTTP {e.code} sending to {to_email}: {error_body}", exc_info=True)
            print(f"[EMAIL FAILED via SendGrid] To: {to_email} | Subject: {subject} | HTTP {e.code} | {error_body}")
            return False
        except Exception as e:
            self.last_error = f"SendGrid error: {str(e)}"
            logger.error(f"[SENDGRID] Failed to send to {to_email}: {e}", exc_info=True)
            print(f"[EMAIL FAILED via SendGrid] To: {to_email} | Subject: {subject} | Error: {str(e)}")
            return False

    def _send_via_smtp(self, cfg, to_email, subject, html_body):
        smtp_host = cfg["smtp_host"]
        smtp_port = cfg["smtp_port"]
        smtp_user = cfg["smtp_user"]
        smtp_pass = cfg["smtp_pass"]
        from_email = cfg["from_email"]
        from_name = cfg["from_name"]
        self.last_provider = "smtp"

        try:
            msg = MIMEMultipart("alternative")
            msg["From"] = f"{from_name} <{from_email}>"
            msg["To"] = to_email
            msg["Subject"] = subject
            msg.attach(MIMEText(html_body, "plain"))
            msg.attach(MIMEText(html_body, "html"))

            if smtp_port == 465:
                with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                    server.ehlo()
                    try:
                        server.starttls()
                        server.ehlo()
                    except Exception:
                        pass
                    if smtp_user and smtp_pass:
                        server.login(smtp_user, smtp_pass)
                    server.send_message(msg)

            logger.info(f"[SMTP] Email sent to {to_email}: {subject}")
            print(f"[EMAIL SENT via SMTP] To: {to_email} | Subject: {subject} | From: {from_email}")
            return True
        except Exception as e:
            self.last_error = f"SMTP error: {str(e)}"
            logger.error(f"[SMTP] Failed to send to {to_email}: {e}", exc_info=True)
            print(f"[EMAIL FAILED via SMTP] To: {to_email} | Subject: {subject} | From: {from_email} | Error: {str(e)}")
            return False

    # ---------------------------------------------------------------------------
    # Public helpers — each returns True on success
    # ---------------------------------------------------------------------------

    def send_application_received(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="Application Received",
            heading="Application Received",
            heading_color="#d97706",
            greeting=f"Hi {name},",
            body="<p>Thank you for applying to join the KilowattX Care network as a technician.</p>",
            card=f"""
                <p style="color:#475569;margin:0"><strong>Status:</strong> <span style="color:#d97706">Pending Review</span></p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Expected Review Time:</strong> 24-48 hours</p>
            """,
            extra="<p style='color:#475569;line-height:1.6'>Our admin team will review your KYC documents and certifications. You will receive an email once your application is approved or if we need additional information.</p><p style='color:#475569;line-height:1.6'>You can check your application status anytime from your dashboard.</p>",
            cta_label="View Dashboard",
            cta_url=f"{url}/care/technician/dashboard",
            cta_color="#2563eb",
        )
        return self._send_email(to_email, "KilowattX — Application Received", html)

    def send_application_approved(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="Application Approved!",
            heading="Application Approved!",
            heading_color="#16a34a",
            greeting=f"Hi {name},",
            body="<p>Congratulations! Your technician application has been approved by our admin team.</p>",
            card=f"""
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
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="Application Update",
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
            extra="<p style='color:#475569;line-height:1.6'>You can re-apply with updated documents and information. Please ensure all KYC documents are valid and clearly visible.</p>",
            cta_label="Re-apply Now",
            cta_url=f"{url}/care/technician/signup",
            cta_color="#dc2626",
        )
        return self._send_email(to_email, "KilowattX — Application Update", html)

    def send_job_assigned(self, to_email: str, tech_name: str, job_type: str, customer_name: str) -> bool:
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="New Job Assignment",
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
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="Job Completed",
            heading="Job Completed",
            greeting=f"Hi {customer_name},",
            body=f"<p>Your service request has been completed by <strong>{tech_name}</strong>. Please review the work and approve to release payment.</p>",
            card=f"""
                <p style="color:#475569;margin:0"><strong>Job Type:</strong> {job_type}</p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Technician:</strong> {tech_name}</p>
                <p style="color:#475569;margin:10px 0 0 0"><strong>Amount:</strong> KES {amount:,.2f}</p>
            """,
            extra="<p style='color:#475569;line-height:1.6'>Your payment is held in escrow. Once you approve the work, the technician will receive 85% of the quoted amount (15% platform fee applies).</p>",
            cta_label="Review & Approve",
            cta_url=f"{url}/care",
            cta_color="#7c3aed",
        )
        return self._send_email(to_email, "KilowattX — Job Completed — Action Required", html)

    def send_household_welcome(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="Welcome to KilowattX",
            heading="Welcome, " + name + "!",
            gradient_start="#2563eb",
            gradient_end="#0ea5e9",
            subtitle="Your Personal Home",
            greeting=f"Hi {name},",
            body="<p>Your household account is live. Track energy, bills &amp; carbon from your personal dashboard.</p>",
            card=f"""
                <p style="color:#0f172a;font-weight:bold;margin:0">What you can do now</p>
                <ul style="color:#475569;margin:8px 0 0;padding-left:18px">
                    <li>Live usage &amp; meter balance</li>
                    <li>Bill history &amp; spending trends</li>
                    <li>Carbon savings &amp; appliance breakdown</li>
                    <li>Request technician, buy tokens, get help</li>
                </ul>
            """,
            extra="<p style='color:#475569;line-height:1.6'>You will receive email updates on low balance, job updates &amp; carbon milestones automatically.</p>",
            cta_label="Open My Home",
            cta_url=f"{url}/dashboard",
            cta_color="#2563eb",
            footer_override=True,
        )
        return self._send_email(to_email, "Welcome to KilowattX — Your Personal Home is Ready!", html)

    def send_household_update(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        url = cfg["frontend_url"]
        html = self._wrap_email(
            title="Profile Updated",
            heading="Profile Updated",
            greeting=f"Hi {name},",
            body="<p>Your household profile was updated successfully. If you did not make this change, please contact support immediately.</p>",
            cta_label="View Dashboard",
            cta_url=f"{url}/dashboard",
            cta_color="#0f172a",
        )
        return self._send_email(to_email, "KilowattX — Your Household Profile Was Updated", html)

    # ---------------------------------------------------------------------------
    # Template engine — consistent, professional branded emails
    # ---------------------------------------------------------------------------

    def _wrap_email(
        self,
        title: str,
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
        footer_override: bool = False,
    ) -> str:
        subtitle_html = f'<p style="color:#dbeafe;margin:8px 0 0">{subtitle}</p>' if subtitle else ""
        card_html = (
            f'<div style="background:{card_bg};border:1px solid {card_border};border-radius:8px;padding:20px;margin:20px 0">{card}</div>'
            if card
            else ""
        )
        cta_html = (
            f'<div style="text-align:center;margin:30px 0"><a href="{cta_url}" style="background:{cta_color};color:#fff;padding:12px 30px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">{cta_label}</a></div>'
            if cta_label and cta_url
            else ""
        )
        footer = (
            '<div style="text-align:center;padding:16px;color:#94a3b8;font-size:12px">KilowattX — Decentralizing energy across Kenya</div>'
            if not footer_override
            else '<div style="text-align:center;padding:16px;color:#94a3b8;font-size:12px">KilowattX — Decentralizing energy across Kenya</div>'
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
    <p style="color:#94a3b8;font-size:11px;margin:0">You are receiving this because you have a KilowattX account. <a href="{cta_url}" style="color:#94a3b8">Unsubscribe</a></p>
    <p style="color:#cbd5e1;font-size:11px;margin:6px 0 0">&copy; 2026 KilowattX. All rights reserved.</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>"""


email_service = EmailService()
