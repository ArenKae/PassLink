# Shared limiter instance, imported by main.py (wiring) and cyphers.py
# (per-route thresholds) — avoids a circular import between the two.
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address, headers_enabled=True)
