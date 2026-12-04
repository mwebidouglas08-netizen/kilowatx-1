"""Pytest path setup that runs before plugin autoload.

web3 6.x ships a broken pytest plugin (eth_typing.ContractName import) that
pytest tries to load via its entry points before repo config is read. Import
web3 first so the plugin is already in sys.modules and skipped cleanly.
"""
import sys
from pathlib import Path

import web3  # noqa: F401  (pre-import: disables web3's legacy pytest plugin)

sys.path.insert(0, str(Path(__file__).resolve().parent))
