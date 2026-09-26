#!/usr/bin/env python3
"""
Standalone SMTP email sender for KilowattX — uses the same config as the backend.
Usage:
  python send_email.py --to test@example.com --subject "Hello" --html "<p>Hi</p>"
  python send_email.py --to test@example.com --name "John" --type household_welcome
Requires: SMTP_HOST, SMTP_USER, SMTP_PASS (or RESEND_API_KEY) in env or backend/.env
"""
import os, sys, argparse

# Load backend/.env if present
try:
    from dotenv import load_dotenv
    for p in ["backend/.env", ".env"]:
        if os.path.exists(p):
            load_dotenv(p)
except ImportError:
    pass

# Also try loading from backend/app/config
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

from app.services.email import email_service


TYPES = ["household_welcome", "household_update", "application_received", "application_approved", "application_rejected", "job_assigned", "job_completed"]


def main():
    parser = argparse.ArgumentParser(description="Send KilowattX email via SMTP/Resend")
    parser.add_argument("--to", required=True, help="Recipient email")
    parser.add_argument("--name", default="there", help="Recipient name")
    parser.add_argument("--type", choices=TYPES, help="Templated email type")
    parser.add_argument("--subject", help="Custom subject (for --type admin_contact)")
    parser.add_argument("--html", help="Custom HTML body")
    parser.add_argument("--reason", help="Rejection reason")
    parser.add_argument("--job-type", help="Job type for job_assigned/job_completed")
    parser.add_argument("--customer-name", help="Customer name for job_assigned")
    parser.add_argument("--tech-name", help="Tech name for job_completed")
    parser.add_argument("--amount", help="Amount for job_completed")
    args = parser.parse_args()

    if args.type:
        mapping = {
            "household_welcome": lambda: email_service.send_household_welcome(args.to, args.name),
            "household_update": lambda: email_service.send_household_update(args.to, args.name),
            "application_received": lambda: email_service.send_application_received(args.to, args.name),
            "application_approved": lambda: email_service.send_application_approved(args.to, args.name),
            "application_rejected": lambda: email_service.send_application_rejected(args.to, args.name, args.reason or "Not specified"),
            "job_assigned": lambda: email_service.send_job_assigned(args.to, args.name, args.job_type or "Service", args.customer_name or "Customer"),
            "job_completed": lambda: email_service.send_job_completed(args.to, args.name, args.job_type or "Service", args.tech_name or "Technician", args.amount or "0"),
        }
        ok = mapping[args.type]()
        print(f"{'SENT' if ok else 'FAILED'}: type={args.type} to={args.to}")
        if not ok:
            print(f"  Last error: {email_service.last_error}")
            print("  Hint: set SMTP_HOST/SMTP_USER/SMTP_PASS or RESEND_API_KEY in environment")
        sys.exit(0 if ok else 1)
    elif args.html and args.subject:
        ok = email_service._send_email(args.to, args.subject, args.html)
        print(f"{'SENT' if ok else 'FAILED'}: custom to={args.to}")
        if not ok:
            print(f"  Last error: {email_service.last_error}")
        sys.exit(0 if ok else 1)
    else:
        parser.error("Provide --type or both --subject and --html")


if __name__ == "__main__":
    main()
