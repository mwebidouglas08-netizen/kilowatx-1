from web3 import AsyncWeb3, AsyncHTTPProvider
from web3.middleware import geth_poa_middleware
from eth_account import Account
from app.config import settings
import json
import logging

logger = logging.getLogger(__name__)

# Minimal ABIs
ENERGY_TOKEN_ABI = json.loads("""[
    {
        "inputs": [{"name": "account", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"name": "to", "type": "address"}, {"name": "amount", "type": "uint256"}],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "stateMutability": "nonpayable",
        "type": "function"
    }
]""")

METER_MANAGER_ABI = json.loads("""[
    {
        "inputs": [{"name": "_meterId", "type": "string"}, {"name": "_kwhAmount", "type": "uint256"}],
        "name": "topUpEnergy",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"name": "_meterId", "type": "string"}, {"name": "_kwhConsumed", "type": "uint256"}],
        "name": "recordConsumption",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"name": "", "type": "string"}],
        "name": "meterOwners",
        "outputs": [{"name": "", "type": "address"}],
        "stateMutability": "view",
        "type": "function"
    }
]""")


class BlockchainService:
    def __init__(self):
        self.w3 = AsyncWeb3(AsyncHTTPProvider(settings.RPC_URL))
        self.w3.middleware_onion.inject(geth_poa_middleware, layer=0)
        
        # Safely initialize the oracle account
        self.account = None
        self.oracle_address = None
        
        pk = settings.ORACLE_PRIVATE_KEY
        # Check if it looks like a valid private key (starts with 0x and is 66 chars long)
        if pk and pk.startswith("0x") and len(pk) == 66:
            try:
                self.account = Account.from_key(pk)
                self.oracle_address = self.account.address
                logger.info(f"✅ Oracle initialized with address: {self.oracle_address}")
            except Exception as e:
                logger.error(f"❌ Failed to parse ORACLE_PRIVATE_KEY: {e}")
        else:
            logger.warning("⚠️ ORACLE_PRIVATE_KEY is missing or invalid. Oracle write operations (Top-ups/Consumption) will be disabled.")

    async def get_energy_balance(self, wallet_address: str) -> float:
        """Get energy token balance in kWh (18 decimals)"""
        try:
            if not settings.ENERGY_TOKEN_ADDRESS:
                return 0.0
            contract = self.w3.eth.contract(
                address=settings.ENERGY_TOKEN_ADDRESS,
                abi=ENERGY_TOKEN_ABI
            )
            balance_wei = await contract.functions.balanceOf(wallet_address).call()
            return balance_wei / 10**18
        except Exception as e:
            logger.error(f"Error getting balance: {e}")
            return 0.0

    async def get_meter_owner(self, meter_id: str) -> str:
        """Get the wallet address that owns a meter"""
        try:
            if not settings.METER_MANAGER_ADDRESS:
                return "0x0000000000000000000000000000000000000000"
            contract = self.w3.eth.contract(
                address=settings.METER_MANAGER_ADDRESS,
                abi=METER_MANAGER_ABI
            )
            return await contract.functions.meterOwners(meter_id).call()
        except Exception as e:
            logger.error(f"Error getting meter owner: {e}")
            return "0x0000000000000000000000000000000000000000"

    async def top_up_energy(self, meter_id: str, kwh_amount: float) -> str:
        """Oracle calls topUpEnergy on the smart contract"""
        if not self.account:
            raise Exception("Oracle account not initialized. Check ORACLE_PRIVATE_KEY in environment variables.")
        try:
            contract = self.w3.eth.contract(
                address=settings.METER_MANAGER_ADDRESS,
                abi=METER_MANAGER_ABI
            )
            amount_wei = int(kwh_amount * 10**18)

            nonce = await self.w3.eth.get_transaction_count(self.oracle_address)
            tx = contract.functions.topUpEnergy(
                meter_id, amount_wei
            ).build_transaction({
                'from': self.oracle_address,
                'nonce': nonce,
                'gas': 200000,
                'maxFeePerGas': self.w3.to_wei('2', 'gwei'),
                'maxPriorityFeePerGas': self.w3.to_wei('1', 'gwei'),
                'chainId': settings.CHAIN_ID,
            })

            signed_tx = self.account.sign_transaction(tx)
            tx_hash = await self.w3.eth.send_raw_transaction(signed_tx.rawTransaction)
            receipt = await self.w3.eth.wait_for_transaction_receipt(tx_hash)

            logger.info(f"Top-up successful: {tx_hash.hex()}")
            return tx_hash.hex()
        except Exception as e:
            logger.error(f"Top-up failed: {e}")
            raise

    async def record_consumption(self, meter_id: str, kwh_consumed: float) -> str:
        """Oracle records consumption on-chain"""
        if not self.account:
            raise Exception("Oracle account not initialized. Check ORACLE_PRIVATE_KEY in environment variables.")
        try:
            contract = self.w3.eth.contract(
                address=settings.METER_MANAGER_ADDRESS,
                abi=METER_MANAGER_ABI
            )
            amount_wei = int(kwh_consumed * 10**18)

            nonce = await self.w3.eth.get_transaction_count(self.oracle_address)
            tx = contract.functions.recordConsumption(
                meter_id, amount_wei
            ).build_transaction({
                'from': self.oracle_address,
                'nonce': nonce,
                'gas': 200000,
                'maxFeePerGas': self.w3.to_wei('2', 'gwei'),
                'maxPriorityFeePerGas': self.w3.to_wei('1', 'gwei'),
                'chainId': settings.CHAIN_ID,
            })

            signed_tx = self.account.sign_transaction(tx)
            tx_hash = await self.w3.eth.send_raw_transaction(signed_tx.rawTransaction)
            receipt = await self.w3.eth.wait_for_transaction_receipt(tx_hash)

            logger.info(f"Consumption recorded: {tx_hash.hex()}")
            return tx_hash.hex()
        except Exception as e:
            logger.error(f"Record consumption failed: {e}")
            raise


blockchain_service = BlockchainService()
