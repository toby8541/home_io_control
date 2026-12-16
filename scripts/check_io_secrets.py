"""Check local IO secret formats without printing secret contents.

This is not cryptographic validation and does not encrypt, modify or transmit the file.
Install PyYAML in a trusted local virtual environment before use.
"""
import argparse
import os
import re
import stat
from pathlib import Path
import yaml

class UniqueLoader(yaml.SafeLoader):
    pass

def unique_mapping(loader, node):
    result = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node)
        if not isinstance(key, str) or key in result:
            raise ValueError("Invalid or duplicate key")
        result[key] = loader.construct_object(value_node)
    return result

UniqueLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, unique_mapping)

def validate(path):
    try:
        # Open once and inspect the opened file, not a separate path stat.
        path = Path(path)
        if path.is_symlink() or not path.is_file():
            return False, ["Fichier non ordinaire ou lien symbolique refusé."]
        with path.open("rb") as handle:
            info = os.fstat(handle.fileno())
            if not stat.S_ISREG(info.st_mode):
                return False, ["Fichier non ordinaire."]
            raw = handle.read(65537)
        if len(raw) > 65536:
            return False, ["Fichier trop volumineux."]
        values = yaml.load(raw.decode("utf-8"), Loader=UniqueLoader)
        if not isinstance(values, dict):
            return False, ["Le fichier doit contenir un dictionnaire YAML."]
        messages = []
        ok = True
        for field, size in (("io_node_id", 6), ("io_system_key", 32)):
            value = values.get(field)
            valid = isinstance(value, str) and re.fullmatch(r"[0-9A-Fa-f]{"+str(size)+r"}",value) is not None
            if not valid:
                ok = False
            messages.append(field + (" : format correct." if valid else " : format invalide ou absent."))
        if os.name == "posix" and info.st_mode & 0o077:
            ok = False
            messages.append("Permissions trop larges : protéger le fichier (chmod 600 sur un fichier local compatible).")
        elif os.name != "posix":
            messages.append("Permissions non vérifiées : contrôler les droits d'accès du fichier.")
        messages.append("Format uniquement : un essai sur appareil est nécessaire.")
        return ok, messages
    except Exception:
        # Parser and OS exceptions can contain secret values or filenames. Never display them.
        return False, ["Impossible de lire ou valider le YAML local. Aucun détail sensible affiché."]

def main():
    parser = argparse.ArgumentParser(description="Contrôle local des formats IO (aucun secret affiché).")
    parser.add_argument("file", help="Chemin du secrets.yaml local, jamais les valeurs.")
    args = parser.parse_args()
    ok, messages = validate(args.file)
    for message in messages:
        print(message)
    return 0 if ok else 1

if __name__ == "__main__":
    raise SystemExit(main())
