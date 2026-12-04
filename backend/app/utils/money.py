"""Money helpers: all monetary math goes through Decimal, never float."""
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation

CENT = Decimal("0.01")


def to_decimal(value, default: str = "0") -> Decimal:
    if value is None:
        return Decimal(default)
    if isinstance(value, Decimal):
        return value
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return Decimal(default)


def round_money(value) -> Decimal:
    return to_decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def split_with_fee(amount, fee_percent) -> tuple[Decimal, Decimal]:
    """Return (net_to_payee, platform_fee), with the fee rounded first so the
    two halves always sum exactly to the original amount."""
    total = round_money(amount)
    fee = round_money(total * to_decimal(fee_percent) / Decimal("100"))
    return total - fee, fee
