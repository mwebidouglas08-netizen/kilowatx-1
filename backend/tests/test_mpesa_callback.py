"""M-Pesa callback behaviour: auth, idempotency, unknown ids."""
import asyncio

import pytest


def _payload(result_code=0, receipt="QK123ABC"):
    return {
        "Body": {
            "stkCallback": {
                "MerchantRequestID": "m-1",
                "CheckoutRequestID": "ws_CO_123",
                "ResultCode": result_code,
                "ResultDesc": "ok" if result_code == 0 else "cancelled",
                "CallbackMetadata": {"Item": [{"Name": "MpesaReceiptNumber", "Value": receipt}]},
            }
        }
    }


@pytest.fixture()
def seeded(client):
    from app.database import AsyncSessionLocal, Base, engine
    from app.models.transaction import MpesaStatus, MpesaTransaction

    async def _seed():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        async with AsyncSessionLocal() as db:
            db.add(
                MpesaTransaction(
                    user_id=1,
                    phone_number="254712345678",
                    amount_kes=500,
                    account_reference="KilowattX",
                    checkout_request_id="ws_CO_123",
                    status=MpesaStatus.INITIATED,
                )
            )
            await db.commit()

    asyncio.get_event_loop().run_until_complete(_seed())
    yield client
    asyncio.get_event_loop().run_until_complete(_reset())


async def _reset():
    from app.database import Base, engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


def test_callback_rejects_missing_token(seeded):
    response = seeded.post("/api/v1/mpesa/callback", json=_payload())
    assert response.status_code == 403


def test_callback_marks_success_and_is_idempotent(seeded):
    url = "/api/v1/mpesa/callback/test-callback-token"
    first = seeded.post(url, json=_payload())
    assert first.status_code == 200, first.text
    second = seeded.post(url, json=_payload())
    assert second.status_code == 200
    assert second.json()["ResultDesc"] == "Already processed"


def test_callback_unknown_checkout_id_is_acknowledged(seeded):
    payload = _payload()
    payload["Body"]["stkCallback"]["CheckoutRequestID"] = "ws_CO_unknown"
    response = seeded.post("/api/v1/mpesa/callback/test-callback-token", json=payload)
    assert response.status_code == 200
