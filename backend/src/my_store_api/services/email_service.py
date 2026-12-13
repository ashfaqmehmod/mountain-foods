import logging

import resend
from sqlmodel import Session

from ..config import get_settings
from ..models import EmailNotification, EmailStatus

logger = logging.getLogger(__name__)


def send_exchange_email(
    session: Session,
    *,
    recipient_email: str,
    event_type: str,
    subject: str,
    html_body: str,
) -> EmailNotification:
    """Send a transactional email via Resend and record outcome in PostgreSQL."""
    settings = get_settings()
    if not settings.resend_api_key:
        record = EmailNotification(
            recipient_email=recipient_email,
            event_type=event_type,
            subject=subject,
            status=EmailStatus.skipped,
            error_message="RESEND_API_KEY not configured.",
        )
        session.add(record)
        session.commit()
        session.refresh(record)
        return record

    try:
        resend.api_key = settings.resend_api_key
        response = resend.Emails.send(
            {
                "from": settings.email_from,
                "to": [recipient_email],
                "subject": subject,
                "html": html_body,
            }
        )
        provider_id = str(response.get("id")) if isinstance(response, dict) else None
        record = EmailNotification(
            recipient_email=recipient_email,
            event_type=event_type,
            subject=subject,
            provider_message_id=provider_id,
            status=EmailStatus.sent,
        )
    except Exception as exc:
        # WHY fail-open logging: Email delivery issues must never roll back
        # committed peer-to-peer exchange state transitions.
        logger.warning("Resend email delivery failed (%s): %s", event_type, exc)
        record = EmailNotification(
            recipient_email=recipient_email,
            event_type=event_type,
            subject=subject,
            status=EmailStatus.failed,
            error_message=str(exc)[:400],
        )

    session.add(record)
    session.commit()
    session.refresh(record)
    return record
