#!/usr/bin/env python3
"""Compare a declared installed version to a public candidate manifest.
Offline by default. An explicit --online request fetches only fixed public metadata.
Never reads local ESPHome configuration or credentials, downloads firmware, or executes updates.
"""
import argparse
import json
from pathlib import Path
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
URL = "https://raw.githubusercontent.com/toby8541/home_io_control/feature/web-dashboard/release-info.json"
LIMIT = 8192
FIELDS = {"schema", "version", "channel", "radio_commit", "upstream_commit", "esphome", "previous_version", "previous_commit"}

def version_key(value):
    if not isinstance(value, str) or len(value) > 40:
        raise ValueError("Invalid version")
    m = re.fullmatch(r"(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})(?:-rc\.([1-9]\d{0,4}))?", value, re.ASCII)
    if not m:
        raise ValueError("Invalid version")
    return (*map(int, m.groups()[:3]), int(m[4] is None), int(m[4] or 0))

def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate field")
        result[key] = value
    return result

def parse_manifest(blob):
    if not isinstance(blob, bytes) or len(blob) > LIMIT:
        raise ValueError("Invalid size")
    data = json.loads(blob.decode("utf-8"), object_pairs_hook=unique_object)
    if not isinstance(data, dict) or set(data) != FIELDS or type(data["schema"]) is not int or data["schema"] != 1:
        raise ValueError("Invalid schema")
    current, previous = version_key(data["version"]), version_key(data["previous_version"])
    if previous >= current or data["channel"] != "candidate" or current[3] != 0:
        raise ValueError("Invalid candidate")
    for field in ("radio_commit", "upstream_commit", "previous_commit"):
        if not isinstance(data[field], str) or not re.fullmatch(r"[a-f0-9]{40}", data[field]):
            raise ValueError("Invalid revision")
    if not isinstance(data["esphome"], str) or not re.fullmatch(r"20\d{2}\.(?:[1-9]|1[0-2])\.\d{1,3}", data["esphome"]):
        raise ValueError("Invalid ESPHome version")
    return data

def compare_version(installed, manifest):
    a, b = version_key(installed), version_key(manifest["version"])
    return "newer" if a < b else "same" if a == b else "older"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("Unexpected redirect")

def fetch_online():
    # Ignore ambient proxy configuration; no auth, no version or device identifier in request.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    req = urllib.request.Request(URL, headers={"Accept": "application/json", "User-Agent": "Home-IO-Control-update-check/1"})
    with opener.open(req, timeout=10) as response:
        if response.status != 200 or response.geturl() != URL:
            raise ValueError("Unexpected response")
        return parse_manifest(response.read(LIMIT + 1))

def read_local(path):
    with Path(path).open("rb") as f:
        return parse_manifest(f.read(LIMIT + 1))

def main():
    parser = argparse.ArgumentParser(description="Vérification informative des versions candidates Home IO Control.")
    parser.add_argument("--installed", required=True, help="Version déclarée sur la passerelle, par exemple 1.0.0-rc.6.")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--online", action="store_true", help="Interroger le manifeste public GitHub (HTTPS).")
    source.add_argument("--manifest", type=Path, default=ROOT / "release-info.json", help="Manifeste local, hors ligne.")
    args = parser.parse_args()
    try:
        version_key(args.installed)
        data = fetch_online() if args.online else read_local(args.manifest)
        result = compare_version(args.installed, data)
    except Exception:
        print("Vérification impossible : source indisponible ou métadonnées non valides. Aucun état de mise à jour déduit.")
        return 2
    print("Source : GitHub public (branche candidate)" if args.online else "Source : fichier local (pas de vérification Internet)")
    print("Version déclarée installée :", args.installed)
    print("Version candidate du manifeste :", data["version"])
    print({"newer":"Une candidate plus récente est indiquée.", "same":"Même numéro de version.", "older":"Le manifeste indique une version antérieure."}[result])
    print("Révision radio :", data["radio_commit"])
    print("ESPHome cible CI :", data["esphome"])
    print("Métadonnées non signées : vérifier le commit, le changelog et les résultats CI avant toute installation.")
    print("Aucun téléchargement de firmware, aucune installation automatique.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
