import time

from datetime import timedelta

import pytest
from fastapi import HTTPException

from app.config import settings
from app.utils.hmac_auth import compute_hmac_signature, verify_hmac_signature
from app.utils.money import round_money, split_with_fee
from app.utils.security import create_access_token, decode_access_token, get_password_hash, verify_password


def test_password_hash_roundtrip():
    hashed = get_password_hash("correct horse battery")
    assert verify_password("correct horse battery", hashed)
    assert not verify_password("wrong", hashed)


def test_jwt_roundtrip_and_expiry():
    token = create_access_token({"sub": "42"})
    payload = decode_access_token(token)
    assert payload and payload["sub"] == "42"

    expired = create_access_token({"sub": "42"}, expires_delta=timedelta(seconds=-5))
    assert decode_access_token(expired) is None


def test_jwt_rejects_tampering():
    token = create_access_token({"sub": "42"})
    header, payload, signature = token.split(".")
    tampered = f"{header}.{payload}.{'0' * len(signature)}"
    assert decode_access_token(tampered) is None


@pytest.mark.asyncio
async def test_protected_endpoint_requires_token(client):
    response = client.get("/api/v1/dashboard/meters/1")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_oracle_topup_requires_service_key(client):
    response = client.post("/api/v1/oracle/topup", json={"meter_id": "MTR-1", "kwh_amount": 1})
    assert response.status_code in (403, 503)


def test_hmac_signature_window():
    body = b'{"meter_id":"MTR-1","consumption_kwh":1.5}'
    fresh = str(int(time.time()))
    sig = compute_hmac_signature(fresh, body, "secret")
    assert verify_hmac_signature(fresh, body, sig, "secret")
    assert not verify_hmac_signature(fresh, body, "bad", "secret")
    # Stale timestamp is rejected (replay protection).
    stale = str(int(time.time()) - 3600)
    assert not verify_hmac_signature(stale, body, compute_hmac_signature(stale, body, "secret"), "secret")


def test_money_helpers_are_exact():
    net, fee = split_with_fee(1000, 15)
    assert (net, fee) == (850, 150)
    assert net + fee == round_money(1000)

    net, fee = split_with_fee("99.99", "15")
    assert net + fee == round_money("99.99")
    assert str(fee) == "15.00"


def test_production_requires_secret_key():
    original = settings.SECRET_KEY
    try:
        settings.SECRET_KEY = ""
        from app.utils.security import _secret_key

        with pytest.raises(HTTPException):
            _secret_key()
    finally:
        settings.SECRET_KEY = original
