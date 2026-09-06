import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging

logger = logging.getLogger(__name__)


class EmailService:
    """Email notification service for KilowattX. Uses SMTP or falls back to logging."""
    last_error: str = ""

    def _get_settings(self):
        # Read env vars at call time so Render env changes take effect without re-import
        smtp_user = os.getenv("SMTP_USER", "").strip()
        from_email_raw = os.getenv("EMAIL_FROM", "").strip()
        # Gmail SMTP requires From to match authenticated user; auto-correct default noreply
        if not from_email_raw or from_email_raw == "noreply@kilowattx.com":
            from_email = smtp_user if smtp_user and "@" in smtp_user else "noreply@kilowattx.com"
        else:
            from_email = from_email_raw
        # App Passwords often pasted with spaces — Gmail expects 16 chars without spaces
        smtp_pass = os.getenv("SMTP_PASS", "").replace(" ", "").strip()
        return {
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
        smtp_host = cfg["smtp_host"]
        smtp_port = cfg["smtp_port"]
        smtp_user = cfg["smtp_user"]
        smtp_pass = cfg["smtp_pass"]
        from_email = cfg["from_email"]
        from_name = cfg["from_name"]

        self.last_error = ""
        try:
            if not smtp_host or not smtp_user or not smtp_pass:
                self.last_error = f"SMTP not configured (host={'set' if smtp_host else 'empty'}, user={'set' if smtp_user else 'empty'}, pass={'set' if smtp_pass else 'empty'})"
                logger.warning(f"Email not configured. Would send to {to_email}: {subject} | SMTP_HOST={smtp_host} SMTP_USER={'set' if smtp_user else 'empty'}")
                print(f"[EMAIL NOT CONFIGURED] To: {to_email} | Subject: {subject} | {self.last_error}")
                return False

            msg = MIMEMultipart('alternative')
            msg['From'] = f"{from_name} <{from_email}>"
            msg['To'] = to_email
            msg['Subject'] = subject

            text_part = MIMEText(html_body, 'plain')
            html_part = MIMEText(html_body, 'html')
            msg.attach(text_part)
            msg.attach(html_part)

            # Port 465 = SSL, 587/25 = STARTTLS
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

            logger.info(f"Email sent to {to_email}: {subject}")
            print(f"[EMAIL SENT] To: {to_email} | Subject: {subject} | From: {from_email}")
            return True
        except Exception as e:
            self.last_error = str(e)
            logger.error(f"Failed to send email to {to_email}: {e}", exc_info=True)
            print(f"[EMAIL FAILED] To: {to_email} | Subject: {subject} | From: {from_email} | Error: {str(e)}")
            return False

    def send_application_received(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "KilowattX - Application Received"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #2563eb, #1e40af); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">KilowattX</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                <h2 style="color: #1e293b; margin-top: 0;">Application Received</h2>
                <p style="color: #475569; line-height: 1.6;">Hi {name},</p>
                <p style="color: #475569; line-height: 1.6;">Thank you for applying to join the KilowattX Care network as a technician.</p>
                <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #475569; margin: 0;"><strong>Status:</strong> <span style="color: #d97706;">Pending Review</span></p>
                    <p style="color: #475569; margin: 10px 0 0 0;"><strong>Expected Review Time:</strong> 24-48 hours</p>
                </div>
                <p style="color: #475569; line-height: 1.6;">Our admin team will review your KYC documents and certifications. You'll receive an email once your application is approved or if we need additional information.</p>
                <p style="color: #475569; line-height: 1.6;">You can check your application status anytime from your dashboard.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{frontend_url}/care/technician/dashboard" style="background: #2563eb; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">View Dashboard</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_application_approved(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "KilowattX - Application Approved!"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #16a34a, #15803d); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">KilowattX</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                <h2 style="color: #16a34a; margin-top: 0;">Application Approved!</h2>
                <p style="color: #475569; line-height: 1.6;">Hi {name},</p>
                <p style="color: #475569; line-height: 1.6;">Congratulations! Your technician application has been approved by our admin team.</p>
                <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #166534; margin: 0; font-weight: bold;">What you can do now:</p>
                    <ul style="color: #166534; margin: 10px 0 0 0; padding-left: 20px;">
                        <li>Access job postings in your area</li>
                        <li>Submit quotes to customers</li>
                        <li>Manage your active jobs</li>
                        <li>Track your earnings</li>
                    </ul>
                </div>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{frontend_url}/care/technician" style="background: #16a34a; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Go to Job Board</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_application_rejected(self, to_email: str, name: str, reason: str) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "KilowattX - Application Update"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #dc2626, #b91c1c); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">KilowattX</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                <h2 style="color: #dc2626; margin-top: 0;">Application Not Approved</h2>
                <p style="color: #475569; line-height: 1.6;">Hi {name},</p>
                <p style="color: #475569; line-height: 1.6;">Thank you for your interest in joining KilowattX Care. After reviewing your application, we are unable to approve it at this time.</p>
                <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #991b1b; margin: 0; font-weight: bold;">Reason for rejection:</p>
                    <p style="color: #991b1b; margin: 10px 0 0 0;">{reason}</p>
                </div>
                <p style="color: #475569; line-height: 1.6;">You can re-apply with updated documents and information. Please ensure all KYC documents are valid and clearly visible.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{frontend_url}/care/technician/signup" style="background: #dc2626; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Re-apply Now</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_job_assigned(self, to_email: str, tech_name: str, job_type: str, customer_name: str) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "KilowattX - New Job Assignment"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #2563eb, #1e40af); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">KilowattX</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                <h2 style="color: #1e293b; margin-top: 0;">New Job Assigned</h2>
                <p style="color: #475569; line-height: 1.6;">Hi {tech_name},</p>
                <p style="color: #475569; line-height: 1.6;">Your quote has been accepted! You have a new job assignment.</p>
                <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #475569; margin: 0;"><strong>Job Type:</strong> {job_type}</p>
                    <p style="color: #475569; margin: 10px 0 0 0;"><strong>Customer:</strong> {customer_name}</p>
                </div>
                <p style="color: #475569; line-height: 1.6;">Please start the job by uploading a before photo from your dashboard.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{frontend_url}/care/technician" style="background: #2563eb; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">View Job Details</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_job_completed(self, to_email: str, customer_name: str, job_type: str, tech_name: str, amount: float) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "KilowattX - Job Completed - Action Required"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #7c3aed, #6d28d9); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">KilowattX</h1>
            </div>
            <div style="background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                <h2 style="color: #1e293b; margin-top: 0;">Job Completed</h2>
                <p style="color: #475569; line-height: 1.6;">Hi {customer_name},</p>
                <p style="color: #475569; line-height: 1.6;">Your service request has been completed by {tech_name}. Please review the work and approve to release payment.</p>
                <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #475569; margin: 0;"><strong>Job Type:</strong> {job_type}</p>
                    <p style="color: #475569; margin: 10px 0 0 0;"><strong>Technician:</strong> {tech_name}</p>
                    <p style="color: #475569; margin: 10px 0 0 0;"><strong>Amount:</strong> ${amount:.2f}</p>
                </div>
                <p style="color: #475569; line-height: 1.6;">Your payment is held in escrow. Once you approve the work, the technician will receive 85% of the quoted amount (15% platform fee applies).</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{frontend_url}/care" style="background: #7c3aed; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Review & Approve</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_household_welcome(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "Welcome to KilowattX — Your Personal Home is Ready!"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #2563eb, #0ea5e9); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">KilowattX</h1>
                <p style="color: #dbeafe; margin: 8px 0 0;">Your Personal Home</p>
            </div>
            <div style="background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; border-top: none;">
                <h2 style="color: #1e293b; margin-top: 0;">Welcome, {name}!</h2>
                <p style="color: #475569; line-height: 1.6;">Your household account is live. Track energy, bills & carbon from your personal dashboard.</p>
                <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
                    <p style="color: #0f172a; font-weight: bold; margin: 0;">What you can do now</p>
                    <ul style="color: #475569; margin: 8px 0 0; padding-left: 18px;">
                        <li>Live usage & meter balance</li>
                        <li>Bill history & spending trends</li>
                        <li>Carbon savings & appliance breakdown</li>
                        <li>Request technician, buy tokens, get help</li>
                    </ul>
                </div>
                <p style="color: #475569; line-height: 1.6;">You’ll receive email updates on low balance, job updates & carbon milestones automatically.</p>
                <div style="text-align: center; margin: 24px 0;">
                    <a href="{frontend_url}/dashboard" style="background: #2563eb; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold;">Open My Home</a>
                </div>
            </div>
            <div style="text-align: center; padding: 16px; color: #94a3b8; font-size: 12px;">KilowattX — Decentralizing energy</div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_household_update(self, to_email: str, name: str) -> bool:
        cfg = self._get_settings()
        frontend_url = cfg["frontend_url"]
        subject = "KilowattX — Your Household Profile Was Updated"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #0f172a; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 20px;">KilowattX</h1>
            </div>
            <div style="background: #f8fafc; padding: 24px; border: 1px solid #e2e8f0; border-top: none;">
                <p style="color: #475569;">Hi {name},</p>
                <p style="color: #475569;">Your household profile was updated successfully. If you didn’t make this change, please contact support.</p>
                <div style="text-align: center; margin: 20px 0;"><a href="{frontend_url}/dashboard" style="background: #0f172a; color: white; padding: 10px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">View Dashboard</a></div>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)


email_service = EmailService()
