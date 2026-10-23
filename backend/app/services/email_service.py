import logging
import os
import smtplib
from email.message import EmailMessage
from typing import Protocol

logger = logging.getLogger("srs.email")


class EmailProvider(Protocol):
    def send_password_reset(self, recipient: str, reset_token: str) -> None: ...
    def send_notification(self, recipient: str, subject: str, body: str) -> None: ...


class LoggingEmailProvider:
    """Development provider; replace with SMTP/provider implementation in production."""

    def send_password_reset(self, recipient: str, reset_token: str) -> None:
        logger.info("Password reset requested for %s; token delivery is disabled in development", recipient)
        if os.getenv("LOG_RESET_TOKEN", "false").lower() == "true":
            logger.warning("Development reset link: /reset-password/%s", reset_token)

    def send_notification(self, recipient: str, subject: str, body: str) -> None:
        logger.info("Notification email queued for %s: %s", recipient, subject)


class SmtpEmailProvider:
    def send_password_reset(self, recipient: str, reset_token: str) -> None:
        host = os.environ["SMTP_HOST"]
        port = int(os.getenv("SMTP_PORT", "587"))
        username = os.getenv("SMTP_USERNAME")
        password = os.getenv("SMTP_PASSWORD")
        sender = os.environ["SMTP_FROM"]
        reset_url = f"{os.getenv('FRONTEND_URL', 'http://localhost:5173')}/reset-password/{reset_token}"

        message = EmailMessage()
        message["Subject"] = "SRS password reset"
        message["From"] = sender
        message["To"] = recipient
        message.set_content(f"Reset your SRS password using this link: {reset_url}")

        with smtplib.SMTP(host, port, timeout=15) as smtp:
            smtp.starttls()
            if username and password:
                smtp.login(username, password)
            smtp.send_message(message)

    def send_notification(self, recipient: str, subject: str, body: str) -> None:
        host = os.environ["SMTP_HOST"]
        port = int(os.getenv("SMTP_PORT", "587"))
        username = os.getenv("SMTP_USERNAME")
        password = os.getenv("SMTP_PASSWORD")
        sender = os.environ["SMTP_FROM"]
        message = EmailMessage()
        message["Subject"] = subject
        message["From"] = sender
        message["To"] = recipient
        message.set_content(body)
        with smtplib.SMTP(host, port, timeout=15) as smtp:
            smtp.starttls()
            if username and password:
                smtp.login(username, password)
            smtp.send_message(message)


def get_email_provider() -> EmailProvider:
    if os.getenv("EMAIL_PROVIDER", "logging").lower() == "smtp":
        return SmtpEmailProvider()
    return LoggingEmailProvider()
