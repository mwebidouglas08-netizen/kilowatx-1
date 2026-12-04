import hashlib
import hmac
import time

MAX_CLOCK_SKEW_SECONDS = 300


def compute_hmac_signature(timestamp: str, body: bytes, secret: str) -> str:
    return hmac.new(secret.encode(), timestamp.encode() + body, hashlib.sha256).hexdigest()


def verify_hmac_signature(timestamp: str, body: bytes, signature: str, secret: str) -> bool:
    """Constant-time verification with replay protection via timestamp window."""
    if not timestamp or not signature or not secret:
        return False
    try:
        ts = int(timestamp)
    except ValueError:
        return False
    if abs(time.time() - ts) > MAX_CLOCK_SKEW_SECONDS:
        return False
    expected = compute_hmac_signature(timestamp, body, secret)
    return hmac.compare_digest(expected, signature)
