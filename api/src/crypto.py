# At-rest encryption for the cypher blob. Protects a stolen DB dump or a
# compromised Mongo host; not the API server itself (it holds the key too).
from cryptography.fernet import Fernet

from config import settings

_fernet = Fernet(settings.encryption_key.encode())


def encrypt(plaintext: str) -> str:
    return _fernet.encrypt(plaintext.encode()).decode()


def decrypt(token: str) -> str:
    return _fernet.decrypt(token.encode()).decode()
