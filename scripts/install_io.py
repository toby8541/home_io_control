#!/usr/bin/env python3
"""Prepare a fresh, private Home IO Control installation directory, offline.

No flashing, network calls, radio commands or edits to an existing ESPHome
configuration. Never accept passwords on the command line or print secrets.
"""
import argparse
import base64
import getpass
import json
import os
from pathlib import Path
import re
import secrets
import stat
import warnings

import yaml
from check_io_secrets import UniqueLoader
from check_io_updates import read_local

ROOT = Path(__file__).resolve().parents[1]
OLED_FILES = ("io-oled-heltec-v3.yaml", "hioc-oled-render.h")
WEB_FILES = ("io-web-dashboard.yaml", "io-web-dashboard.mjs")
OLED_LINE = "  hioc_oled: !include io-oled-heltec-v3.yaml\n"

def valid_text(value, minimum, maximum):
    if not isinstance(value, str) or any(ord(c) < 32 or ord(c) == 127 for c in value):
        return False
    return minimum <= len(value.encode("utf-8")) <= maximum

def valid_wifi_password(value):
    return valid_text(value, 8, 63) or (
        isinstance(value, str) and re.fullmatch(r"[0-9a-fA-F]{64}", value) is not None
    )

def valid_api_key(value):
    if not isinstance(value, str):
        return False
    try:
        decoded = base64.b64decode(value, validate=True)
        return len(decoded) == 32 and base64.b64encode(decoded).decode("ascii") == value
    except (ValueError, TypeError):
        return False

def invalid_fields(values, daily=False):
    """Return field names only, never raw values or parser details."""
    if not isinstance(values, dict):
        return ["YAML"]
    checks = {
        "wifi_ssid": lambda x: valid_text(x, 1, 32),
        "wifi_password": valid_wifi_password,
        "io_node_id": lambda x: isinstance(x, str) and re.fullmatch(r"[0-9a-fA-F]{6}", x) is not None
            and x.upper() not in ("000000", "FFFFFF"),
        "io_system_key": lambda x: isinstance(x, str) and re.fullmatch(r"[0-9a-fA-F]{32}", x) is not None
            and x.lower() != "0" * 32,
        "io_api_key": valid_api_key,
        "io_ota_password": lambda x: valid_text(x, 16, 128),
    }
    if daily:
        checks.update({
            "io_web_user": lambda x: isinstance(x, str) and re.fullmatch(r"[A-Za-z0-9_.-]{1,48}", x) is not None,
            "io_web_password": lambda x: valid_text(x, 16, 128),
        })
    return [k for k, check in checks.items() if not check(values.get(k))]

def make_values(ssid, password):
    if not valid_text(ssid, 1, 32) or not valid_wifi_password(password):
        raise ValueError("Invalid Wi-Fi credentials")
    node = secrets.token_hex(3).upper()
    while node in ("000000", "FFFFFF"):
        node = secrets.token_hex(3).upper()
    key = secrets.token_hex(16).upper()
    while key == "0" * 32:
        key = secrets.token_hex(16).upper()
    return {
        "wifi_ssid": ssid,
        "wifi_password": password,
        "io_node_id": node,
        "io_system_key": key,
        "io_api_key": base64.b64encode(secrets.token_bytes(32)).decode("ascii"),
        "io_ota_password": secrets.token_hex(24),
        "io_web_user": "hioc_admin",
        "io_web_password": secrets.token_hex(24),
    }

def render_profile(text, profile, oled, manifest):
    if profile not in ("migration", "daily"):
        raise ValueError("Unknown profile")
    if ('hioc_release: "' + manifest["version"] + '"') not in text or (
        "ref: " + manifest["radio_commit"]) not in text:
        raise ValueError("Profile/manifest mismatch")
    if text.count(OLED_LINE) != 1:
        raise ValueError("Unexpected OLED package")
    expected = "true" if profile == "migration" else "false"
    for flag in ("discover_and_pair_button", "accept_foreign_pairing", "scan_paired_devices_button"):
        if text.count("  " + flag + ": " + expected + "\n") != 1:
            raise ValueError("Unexpected profile flag")
    web = "  hioc_web: !include io-web-dashboard.yaml\n"
    if text.count(web) != (0 if profile == "migration" else 1):
        raise ValueError("Unexpected web package")
    if not oled:
        anchor = "packages:\n" + OLED_LINE if profile == "migration" else OLED_LINE
        if text.count(anchor) != 1:
            raise ValueError("Unexpected package structure")
        text = text.replace(anchor, "")
    return text

def private_write(path, data):
    # Exclusive creation; never replace any file, even inside the new directory.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as handle:
        handle.write(data)

def bundle_files(root, values, oled):
    root = Path(root)
    manifest = read_local(root / "release-info.json")
    examples = root / "config/examples"
    if invalid_fields(values, daily=True):
        raise ValueError("Invalid secrets")
    migration = render_profile((examples / "heltec-v3-fr.yaml").read_text(encoding="utf-8"), "migration", oled, manifest)
    daily = render_profile((examples / "heltec-v3-quotidien.yaml").read_text(encoding="utf-8"), "daily", oled, manifest)
    # Quoted JSON string literals are also valid YAML double-quoted scalars.
    # No comments or input strings are interpolated as YAML source.
    secret_yaml = "# PRIVE - ne jamais publier ni copier dans un chat.\n" + "".join(
        k + ": " + json.dumps(v, ensure_ascii=False) + "\n" for k, v in values.items()
    )
    files = {
        "migration/io-homecontrol.yaml": migration.encode("utf-8"),
        "migration/secrets.yaml": secret_yaml.encode("utf-8"),
        "quotidien/io-homecontrol.yaml.example": daily.encode("utf-8"),
        "release-info.json": (root / "release-info.json").read_bytes(),
    }
    for name in WEB_FILES:
        files["quotidien/" + name] = (examples / name).read_bytes()
    if oled:
        for name in OLED_FILES:
            files["migration/" + name] = (examples / name).read_bytes()
    guide = (
        "HOME IO CONTROL - " + manifest["version"] + "\n"
        "Cible ESPHome CI : " + manifest["esphome"] + "\n"
        "Dossier de preparation prive, non destine a GitHub.\n\n"
        "1. Brancher l'antenne 868 MHz avant alimentation. Conserver TaHoma, les telecommandes et une sauvegarde HA.\n"
        "2. Dans ESPHome Device Builder, creer io-homecontrol et copier le YAML du dossier migration.\n"
        "   Copier aussi ses fichiers OLED si presents. Fusionner seulement les entrees necessaires dans le secrets.yaml local.\n"
        "   Ne jamais remplacer le fichier de secrets partage avec d'autres appareils. Verifier les noms en double.\n"
        "   Conserver les identifiants IO provisoires jusqu'a la migration de votre propre TaHoma.\n"
        "3. Valider et compiler dans ESPHome, premier flash USB avec cable de donnees. Ajouter l'API chiffree dans HA.\n"
        "4. Suivre docs/fr/migration-tahoma.md dans le depot : recuperation privee, remplacer les deux valeurs IO locales,\n"
        "   puis reflasher, detecter les appareils et completer le YAML. Tester chaque appareil sous surveillance.\n"
        "5. Le dossier quotidien contient un MODELE NON ACTIF, sans secrets. Apres validation et sauvegarde seulement,\n"
        "   reporter les changements du modele dans votre YAML reel, conserver toutes vos entites et valeurs recuperees.\n"
        "   Copier les deux fichiers web, desactiver les trois options de migration, passer en INFO, verifier et compiler.\n"
        "   Ne jamais remplacer votre YAML personnalise par le modele vide ni remettre les secrets provisoires.\n"
        "6. Suivre docs/fr/portails.md pour Axovia et docs/fr/sauvegarde-restauration.md. Aucun portail dans un groupe de volets.\n"
        "   Tester sans Internet puis sans TaHoma avant de modifier les automatismes et conserver un retour arriere.\n\n"
        "Aucune installation ni communication radio n'a ete effectuee par cet outil. Les secrets ne sont pas chiffres.\n"
    )
    files["LISEZ-MOI.txt"] = guide.encode("utf-8")
    return files

def prepare(output, values, oled=True, root=ROOT):
    # Work outside the source checkout. Reject an existing directory, including an empty one.
    given = Path(output).expanduser()
    if given.is_symlink() or given.exists():
        raise FileExistsError("Destination exists")
    dest = given.resolve()
    if dest.is_relative_to(Path(root).resolve()) or not dest.parent.is_dir():
        raise ValueError("Choose a new directory outside the checkout, with an existing parent")
    files = bundle_files(root, values, oled)
    dest.mkdir(mode=0o700, exist_ok=False)
    for sub in ("migration", "quotidien"):
        (dest / sub).mkdir(mode=0o700, exist_ok=False)
    for name, data in files.items():
        private_write(dest / name, data)
    return dest

def check_file(path, daily=False):
    try:
        path = Path(path)
        if path.is_symlink() or not path.is_file():
            return False, ["Fichier non ordinaire ou lien symbolique refuse."]
        with path.open("rb") as f:
            info = os.fstat(f.fileno())
            if not stat.S_ISREG(info.st_mode):
                return False, ["Fichier non ordinaire."]
            raw = f.read(65537)
        if len(raw) > 65536:
            return False, ["Fichier trop volumineux."]
        values = yaml.load(raw.decode("utf-8"), Loader=UniqueLoader)
        errors = invalid_fields(values, daily)
        messages = ["Format invalide ou absent : " + k for k in errors]
        if os.name == "posix" and info.st_mode & 0o077:
            errors.append("permissions")
            messages.append("Permissions trop larges : fichier prive requis (0600).")
        if os.name != "posix":
            messages.append("Windows : verifier manuellement les droits ACL.")
        messages.append("Controle de formats uniquement, pas de validation radio ni ESPHome.")
        return not errors, messages
    except Exception:
        return False, ["Lecture ou YAML invalide (doublon possible). Aucun contenu affiche."]

def prompt_hidden(prompt):
    # If getpass cannot disable echo, refuse rather than fall back to visible input.
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        return getpass.getpass(prompt)

def main(argv=None):
    parser = argparse.ArgumentParser(description="Assistant local Home IO Control (aucune connexion ni flash).")
    sub = parser.add_subparsers(dest="action", required=True)
    create = sub.add_parser("prepare", help="Preparer un dossier neuf.")
    create.add_argument("destination", type=Path)
    create.add_argument("--without-oled", action="store_true", help="Ne pas inclure le module OLED.")
    check = sub.add_parser("check-secrets", help="Verifier les formats du secrets.yaml local.")
    check.add_argument("file", type=Path)
    check.add_argument("--daily", action="store_true", help="Verifier aussi les deux identifiants web.")
    args = parser.parse_args(argv)
    if args.action == "check-secrets":
        ok, messages = check_file(args.file, args.daily)
        print("Formats corrects." if ok else "Verification en echec.")
        for message in messages:
            print(message)
        return 0 if ok else 1
    try:
        # Validate destination before requesting Wi-Fi credentials.
        candidate = args.destination.expanduser()
        if candidate.exists() or candidate.is_symlink():
            raise FileExistsError()
        if candidate.resolve().is_relative_to(ROOT.resolve()) or not candidate.resolve().parent.is_dir():
            raise ValueError()
        print("Heltec V3/V3.2/V3.4 SX1262 EU868 uniquement. Antenne avant alimentation.")
        print("Migration privee sans serveur web ; modele quotidien separe.")
        if input("Confirmer cette preparation locale (oui/non) : ").strip().lower() != "oui":
            print("Annule. Aucun fichier cree.")
            return 1
        ssid = prompt_hidden("SSID Wi-Fi 2,4 GHz : ")
        password = prompt_hidden("Mot de passe Wi-Fi : ")
        again = prompt_hidden("Confirmer le mot de passe Wi-Fi : ")
        if password != again:
            raise ValueError()
        values = make_values(ssid, password)
        prepare(candidate, values, not args.without_oled)
    except (Exception, KeyboardInterrupt):
        print("Preparation interrompue : verifier destination neuve, fichiers sources et saisie privee.")
        print("Si un nouveau dossier partiel a ete cree, le proteger et le supprimer manuellement avant de recommencer.")
        return 1
    print("Dossier cree. Ouvrir LISEZ-MOI.txt dans la destination choisie.")
    print("Secrets generes localement, jamais affiches. Verifier les permissions, surtout sous Windows.")
    print("Aucun flash ni changement de l'installation existante.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
