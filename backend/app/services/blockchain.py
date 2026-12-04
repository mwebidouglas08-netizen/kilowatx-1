import asyncio
import json
import logging
from typing import Optional

from eth_account import Account
from web3 import AsyncHTTPProvider, AsyncWeb3
from web3.middleware import async_geth_poa_middleware

from app.config import settings

logger = logging.getLogger(__name__)

ENERGY_TOKEN_ABI = json.loads(
    """[
    {"inputs":[{"name":"account","type":"address"}],"name":"balanceOf","outputs":[{"name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
    {"inputs":[{"name":"to","type":"address"},{"name":"amount","type":"uint256"}],"name":"transfer","outputs":[{"name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"}
]"""
)

METER_MANAGER_ABI = json.loads(
    """[
    {"inputs":[{"name":"_meterId","type":"string"},{"name":"_kwhAmount","type":"uint256"}],"name":"topUpEnergy","outputs":[],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"_meterId","type":"string"},{"name":"_kwhConsumed","type":"uint256"}],"name":"recordConsumption","outputs":[],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"","type":"string"}],"name":"meterOwners","outputs":[{"name":"","type":"address"}],"stateMutability":"view","type":"function"}
]"""
)

# Single source of truth for token decimals: 1 kWh == 1e18 base units.
KWH_DECIMALS = 18
ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"


def kwh_to_units(kwh: float) -> int:
    if kwh < 0:
        raise ValueError("kwh must be non-negative")
    return int(round(kwh * 10**KWH_DECIMALS))


def units_to_kwh(units: int) -> float:
    return units / 10**KWH_DECIMALS


class BlockchainService:
    def __init__(self) -> None:
        self.w3 = AsyncWeb3(AsyncHTTPProvider(settings.RPC_URL, request_kwargs={"timeout": 20}))
        self.w3.middleware_onion.inject(async_geth_poa_middleware, layer=0)

        self.account = None
        self.oracle_address: Optional[str] = None
        self._nonce_lock = asyncio.Lock()

        pk = settings.ORACLE_PRIVATE_KEY
        if pk and pk.startswith("0x") and len(pk) == 66:
            try:
                self.account = Account.from_key(pk)
                self.oracle_address = self.account.address
                logger.info("Oracle account initialized")
            except Exception:
                logger.exception("Failed to parse ORACLE_PRIVATE_KEY")
        else:
            logger.warning("ORACLE_PRIVATE_KEY missing or invalid; oracle writes are disabled")

    async def get_energy_balance(self, wallet_address: str) -> float:
        if not settings.ENERGY_TOKEN_ADDRESS:
            return 0.0
        try:
            contract = self.w3.eth.contract(
                address=AsyncWeb3.to_checksum_address(settings.ENERGY_TOKEN_ADDRESS),
                abi=ENERGY_TOKEN_ABI,
            )
            balance = await contract.functions.balanceOf(
                AsyncWeb3.to_checksum_address(wallet_address)
            ).call()
            return units_to_kwh(balance)
        except Exception:
            logger.exception("Error reading energy balance")
            return 0.0

    async def get_meter_owner(self, meter_id: str) -> str:
        if not settings.METER_MANAGER_ADDRESS:
            return ZERO_ADDRESS
        try:
            contract = self.w3.eth.contract(
                address=AsyncWeb3.to_checksum_address(settings.METER_MANAGER_ADDRESS),
                abi=METER_MANAGER_ABI,
            )
            return await contract.functions.meterOwners(meter_id).call()
        except Exception:
            logger.exception("Error reading meter owner")
            return ZERO_ADDRESS

    async def _submit(self, function_name: str, *fn_args, kwh_amount: float) -> str:
        if not self.account:
            raise RuntimeError("Oracle account not initialized (ORACLE_PRIVATE_KEY).")
        if not settings.METER_MANAGER_ADDRESS:
            raise RuntimeError("METER_MANAGER_ADDRESS is not configured.")

        contract = self.w3.eth.contract(
            address=AsyncWeb3.to_checksum_address(settings.METER_MANAGER_ADDRESS),
            abi=METER_MANAGER_ABI,
        )
        call = contract.functions[function_name](*fn_args, kwh_to_units(kwh_amount))

        async with self._nonce_lock:
            nonce = await self.w3.eth.get_transaction_count(self.oracle_address, "pending")
            try:
                priority_fee = await self.w3.eth.max_priority_fee
            except Exception:
                priority_fee = self.w3.to_wei("0.001", "gwei")
            latest = await self.w3.eth.get_block("latest")
            base_fee = latest.get("baseFeePerGas") or self.w3.to_wei("0.01", "gwei")
            max_fee = int(base_fee * 2 + priority_fee)

            tx = await call.build_transaction(
                {
                    "from": self.oracle_address,
                    "nonce": nonce,
                    "chainId": settings.CHAIN_ID,
                    "maxFeePerGas": max_fee,
                    "maxPriorityFeePerGas": priority_fee,
                }
            )
            # Let the node estimate gas; fall back to a safe default.
            try:
                tx["gas"] = int((await self.w3.eth.estimate_gas(tx)) * 1.2)
            except Exception:
                tx["gas"] = 250_000

            signed = self.account.sign_transaction(tx)
            tx_hash = await self.w3.eth.send_raw_transaction(signed.rawTransaction)

        receipt = await self.w3.eth.wait_for_transaction_receipt(tx_hash, timeout=120)
        if receipt.get("status") != 1:
            raise RuntimeError(f"Transaction reverted: {tx_hash.hex()}")
        logger.info("%s confirmed: %s", function_name, tx_hash.hex())
        return tx_hash.hex()

    async def top_up_energy(self, meter_id: str, kwh_amount: float) -> str:
        return await self._submit("topUpEnergy", meter_id, kwh_amount=kwh_amount)

    async def record_consumption(self, meter_id: str, kwh_consumed: float) -> str:
        return await self._submit("recordConsumption", meter_id, kwh_amount=kwh_consumed)


blockchain_service = BlockchainService()
