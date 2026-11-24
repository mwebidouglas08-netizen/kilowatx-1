import pytest

from app.services.mpesa import normalize_phone


@pytest.mark.parametrize(
    "raw,expected",
    [
        ("+254712345678", "254712345678"),
        ("254712345678", "254712345678"),
        ("0712345678", "254712345678"),
        ("712345678", "254712345678"),
        ("0110123456", "254110123456"),
    ],
)
def test_normalize_phone_accepts_valid(raw, expected):
    assert normalize_phone(raw) == expected


@pytest.mark.parametrize("raw", ["", "abc", "071234567", "07123456789", "0000000000"])
def test_normalize_phone_rejects_invalid(raw):
    with pytest.raises(ValueError):
        normalize_phone(raw)
