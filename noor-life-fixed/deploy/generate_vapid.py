#!/usr/bin/env python
"""Generate a new VAPID key pair and update frontend/config.js.

Usage: python deploy/generate_vapid.py [--private-out /srv/noorlife/secrets/vapid_private.pem]
"""
import argparse
import base64
import re
from pathlib import Path
from cryptography.hazmat.primitives import serialization
from py_vapid import Vapid


def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


parser = argparse.ArgumentParser()
parser.add_argument("--private-out", default=str(Path(__file__).parent / "vapid_private.pem"))
args = parser.parse_args()

v = Vapid()
v.generate_keys()
private_pem = v.private_pem().decode()
public_raw = v.public_key.public_bytes(
    serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
)
public_key = b64url(public_raw)

private_path = Path(args.private_out)
private_path.parent.mkdir(parents=True, exist_ok=True)
private_path.write_text(private_pem)
private_path.chmod(0o600)

config = Path(__file__).resolve().parent.parent / "frontend" / "config.js"
text = config.read_text()
text = re.sub(r'VAPID_PUBLIC_KEY: "[^"]*"', f'VAPID_PUBLIC_KEY: "{public_key}"', text)
config.write_text(text)
print(f"Private key: {private_path} (keep secret; back it up)")
print(f"Public key:  {public_key}")
print("Updated frontend/config.js")
