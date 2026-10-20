# At-rest encryption for the cypher blob. Protects a stolen DB dump or a
# compromised Mongo host; not the API server itself (it holds the key too).
import base64

from cryptography.fernet import Fernet

from config import settings

_fernet = Fernet(settings.encryption_key.encode())


def encrypt(plaintext: str) -> str:
    return _fernet.encrypt(plaintext.encode()).decode()


def decrypt(token: str) -> str:
    return _fernet.decrypt(token.encode()).decode()


def encrypt_to_bytes(plaintext: str) -> bytes:
    return base64.urlsafe_b64decode(_fernet.encrypt(plaintext.encode()))


def decrypt_from_bytes(token: bytes) -> str:
    return _fernet.decrypt(base64.urlsafe_b64encode(token)).decode()
