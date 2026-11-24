# Backend tests

```bash
cd backend
pip install -r requirements.txt
pytest
```

Note: web3 6.x ships a stale pytest plugin that fails to import against newer
`eth-typing`. `backend/conftest.py` pre-imports web3 so pytest skips it
cleanly. If you run pytest from elsewhere, set
`PYTEST_DISABLE_PLUGIN_AUTOLOAD=1` and pass `-p pytest_asyncio.plugin`.
