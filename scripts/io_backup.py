#!/usr/bin/env python3
"""Offline, authenticated configuration backups for the owner's own IO gateway.

No network, no radio, no browser, no printing file contents. Requires cryptography.
Only run on a trusted host and use a private, trusted filesystem directory.
"""
import argparse
import base64
import getpass
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import warnings

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt

MAGIC = b"HIOC-BACKUP\x00\x01"
MAX_FILES = 128
MAX_BYTES = 16 * 1024 * 1024
MAX_ARCHIVE = 24 * 1024 * 1024
REQUIRED = {"io-homecontrol.yaml", "secrets.yaml"}
EXTENSIONS = {".yaml", ".yml", ".mjs", ".js", ".json", ".txt", ".h", ".hpp", ".cpp", ".py", ".md"}
RESERVED = {"CON", "PRN", "AUX", "NUL", *(f"COM{i}" for i in range(1, 10)), *(f"LPT{i}" for i in range(1, 10))}


def safe_path(name):
    if not isinstance(name, str) or not 1 <= len(name) <= 240:
        raise ValueError("Invalid path")
    parts = name.split("/")
    if len(parts) > 12:
        raise ValueError("Path too deep")
    for p in parts:
        if not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}", p) or p.endswith(".") or p.split(".")[0].upper() in RESERVED:
            raise ValueError("Invalid path")
    if Path(name).suffix.lower() not in EXTENSIONS:
        raise ValueError("Unsupported extension")
    return parts


def validate_names(names):
    if not REQUIRED.issubset(names) or not 2 <= len(names) <= MAX_FILES:
        raise ValueError("Missing required files or too many files")
    seen = set()
    prefixes = set()
    for name in names:
        parts = safe_path(name)
        key = name.casefold()
        ancestors = {"/".join(parts[:i]).casefold() for i in range(1, len(parts))}
        if key in seen or key in prefixes or ancestors & seen:
            raise ValueError("Conflicting paths")
        seen.add(key)
        prefixes.update(ancestors)


def read_limited(path, limit):
    # Reject symlinks, directories and special files. Trusted local parent required.
    if path.is_symlink() or not path.is_file():
        raise ValueError("Not a regular file")
    with path.open("rb") as f:
        if not stat.S_ISREG(os.fstat(f.fileno()).st_mode):
            raise ValueError("Not a regular file")
        data = f.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Size limit")
    return data


def collect(root, names):
    root = Path(root).resolve(strict=True)
    if not root.is_dir():
        raise ValueError("Invalid source")
    names = list(names)
    validate_names(names)
    files = {}
    total = 0
    for name in names:
        path = root
        for part in safe_path(name):
            path = path / part
            if path.is_symlink():
                raise ValueError("Symlink")
        data = read_limited(path, MAX_BYTES - total)
        total += len(data)
        files[name] = data
    return files


def derive_key(password, salt):
    if not isinstance(password, str) or not 1 <= len(password) <= 1024:
        raise ValueError("Invalid password")
    return Scrypt(salt=salt, length=32, n=2**17, r=8, p=1).derive(password.encode("utf-8"))


def pack(files, password):
    validate_names(list(files))
    if any(not isinstance(data, bytes) for data in files.values()) or sum(map(len, files.values())) > MAX_BYTES:
        raise ValueError("Size limit")
    if len(password) < 16:
        raise ValueError("Use a strong passphrase")
    payload = json.dumps({"files": [{"path": p, "data": base64.b64encode(files[p]).decode("ascii")} for p in sorted(files)]}, separators=(",", ":")).encode("utf-8")
    salt = secrets.token_bytes(16)
    nonce = secrets.token_bytes(12)
    header = MAGIC + salt + nonce
    return header + AESGCM(derive_key(password, salt)).encrypt(nonce, payload, header)


def unpack(blob, password):
    length = len(MAGIC)
    if not isinstance(blob, bytes) or len(blob) > MAX_ARCHIVE or len(blob) < length + 28 + 16 or not blob.startswith(MAGIC):
        raise ValueError("Unknown format or size")
    header = blob[:length + 28]
    salt = header[length:length + 16]
    nonce = header[length + 16:]
    plaintext = AESGCM(derive_key(password, salt)).decrypt(nonce, blob[len(header):], header)
    payload = json.loads(plaintext)
    if not isinstance(payload, dict) or set(payload) != {"files"} or not isinstance(payload["files"], list):
        raise ValueError("Invalid manifest")
    entries = payload["files"]
    if not 2 <= len(entries) <= MAX_FILES:
        raise ValueError("Invalid count")
    if any(not isinstance(e, dict) or set(e) != {"path", "data"} or not isinstance(e["path"], str) or not isinstance(e["data"], str) for e in entries):
        raise ValueError("Invalid entry")
    validate_names([e["path"] for e in entries])
    files = {}
    total = 0
    for e in entries:
        data = base64.b64decode(e["data"], validate=True)
        total += len(data)
        if total > MAX_BYTES:
            raise ValueError("Size limit")
        files[e["path"]] = data
    return files


def exclusive_write(path, data):
    # No overwrite; output initially private on POSIX.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
    except BaseException:
        path.unlink(missing_ok=True)
        raise


def create_backup(root, names, output, password):
    output = Path(output)
    if output.suffix != ".hioc":
        raise ValueError("Use a .hioc archive")
    if output.exists() or output.is_symlink():
        raise FileExistsError("Output exists")
    files = collect(root, names)
    blob = pack(files, password)
    exclusive_write(output, blob)
    return len(files)


def open_backup(archive, password):
    return unpack(read_limited(Path(archive), MAX_ARCHIVE), password)


def restore_backup(archive, destination, password):
    files = open_backup(archive, password)
    destination = Path(destination)
    # A new directory only. Never merge with or overwrite an existing installation.
    destination.mkdir(mode=0o700, parents=False, exist_ok=False)
    try:
        for name, data in files.items():
            path = destination.joinpath(*safe_path(name))
            path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            exclusive_write(path, data)
    except BaseException:
        shutil.rmtree(destination)
        raise
    return len(files)


def ask_password(confirm=False):
    # Fail instead of falling back to echoed input.
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        password = getpass.getpass("Phrase secrète de sauvegarde : ")
        if confirm and (len(password) < 16 or password != getpass.getpass("Confirmer la phrase secrète : ")):
            raise ValueError("Passphrase mismatch or too short")
    return password


def main():
    parser = argparse.ArgumentParser(description="Sauvegarde IO chiffrée locale. Ne jamais fournir la phrase secrète en argument.")
    sub = parser.add_subparsers(dest="command", required=True)
    create = sub.add_parser("create")
    create.add_argument("source")
    create.add_argument("archive")
    create.add_argument("--file", action="append", default=[], help="Fichier supplémentaire relatif au dossier source (répéter).")
    verify = sub.add_parser("verify")
    verify.add_argument("archive")
    restore = sub.add_parser("restore")
    restore.add_argument("archive")
    restore.add_argument("destination")
    args = parser.parse_args()
    try:
        password = ask_password(args.command == "create")
        if args.command == "create":
            count = create_backup(args.source, sorted(REQUIRED) + args.file, args.archive, password)
            print(f"Sauvegarde chiffrée créée : {count} fichier(s). Vérifiez-la et gardez la phrase secrète séparément.")
        elif args.command == "verify":
            count = len(open_backup(args.archive, password))
            print(f"Archive authentifiée : {count} fichier(s). Ne prouve pas la compatibilité radio.")
        else:
            count = restore_backup(args.archive, args.destination, password)
            print(f"Restauration : {count} fichier(s) dans un nouveau dossier. Vérifier avant installation.")
        if os.name != "posix":
            print("Contrôler manuellement les droits d'accès du dossier et des fichiers.")
        return 0
    except (Exception, KeyboardInterrupt):
        print("Opération refusée ou interrompue : vérifier la phrase secrète, le format, les fichiers et les droits. Aucun contenu sensible affiché.")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
