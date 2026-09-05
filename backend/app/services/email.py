import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings
import logging

logger = logging.getLogger(__name__)


class EmailService:
    """Email notification service for KilowattX. Uses SMTP or falls back to logging."""

    def __init__(self):
        self.smtp_host = settings.SMTP_HOST
        self.smtp_port = settings.SMTP_PORT
        self.smtp_user = settings.SMTP_USER
        self.smtp_pass = settings.SMTP_PASS
        self.from_email = settings.EMAIL_FROM
        self.from_name = settings.EMAIL_FROM_NAME
        self.frontend_url = settings.FRONTEND_URL

    def _send_email(self, to_email: str, subject: str, html_body: str) -> bool:
        try:
            if not self.smtp_host or not self.smtp_user:
                logger.warning(f"Email not configured. Would send to {to_email}: {subject}")
                print(f"[EMAIL NOT CONFIGURED] To: {to_email} | Subject: {subject}")
                return False

            msg = MIMEMultipart('alternative')
            msg['From'] = f"{self.from_name} <{self.from_email}>"
            msg['To'] = to_email
            msg['Subject'] = subject

            text_part = MIMEText(html_body, 'plain')
            html_part = MIMEText(html_body, 'html')
            msg.attach(text_part)
            msg.attach(html_part)

            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_user, self.smtp_pass)
                server.send_message(msg)

            logger.info(f"Email sent to {to_email}: {subject}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email to {to_email}")
            print(f"[EMAIL FAILED] To: {to_email} | Subject: {subject} | Error: {str(e)}")
            return False

    def send_application_received(self, to_email: str, name: str) -> bool:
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
                    <a href="{self.frontend_url}/care/technician/dashboard" style="background: #2563eb; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">View Dashboard</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_application_approved(self, to_email: str, name: str) -> bool:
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
                    <a href="{self.frontend_url}/care/technician" style="background: #16a34a; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Go to Job Board</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_application_rejected(self, to_email: str, name: str, reason: str) -> bool:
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
                    <a href="{self.frontend_url}/care/technician/signup" style="background: #dc2626; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Re-apply Now</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_job_assigned(self, to_email: str, tech_name: str, job_type: str, customer_name: str) -> bool:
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
                    <a href="{self.frontend_url}/care/technician" style="background: #2563eb; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">View Job Details</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)

    def send_job_completed(self, to_email: str, customer_name: str, job_type: str, tech_name: str, amount: float) -> bool:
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
                    <a href="{self.frontend_url}/care" style="background: #7c3aed; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Review & Approve</a>
                </div>
            </div>
            <div style="text-align: center; padding: 20px; color: #94a3b8; font-size: 12px;">
                <p>KilowattX - Decentralized Energy Platform</p>
            </div>
        </div>
        """
        return self._send_email(to_email, subject, html)


email_service = EmailService()
