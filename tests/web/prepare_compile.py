"""Build an isolated CI fixture from the real Heltec starter and web package."""
import base64
import json
import secrets
import shutil
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
target = Path(sys.argv[1]).resolve()
target.mkdir(parents=True, exist_ok=True)
if any(target.iterdir()):
    raise SystemExit("Use an empty target directory.")
examples = root / "config/examples"
profile = sys.argv[2] if len(sys.argv) > 2 else "daily"
if profile not in ("migration", "pairing", "daily"):
    raise SystemExit("Unknown test profile.")
filename = {"migration": "heltec-v3-fr.yaml", "pairing": "heltec-v3-appairage.yaml", "daily": "heltec-v3-quotidien.yaml"}[profile]
starter = (examples / filename).read_text(encoding="utf-8")
radio_commit = json.loads((root / "release-info.json").read_text(encoding="utf-8"))["radio_commit"]
old = f"""  - source:
      type: git
      url: https://github.com/toby8541/home_io_control
      ref: {radio_commit}"""
new = """  - source:
      type: local
      path: components"""
if starter.count(old) != 1:
    raise SystemExit("Starter source changed; review the CI fixture.")
starter = starter.replace(old, new)
starter += """
cover:
  - platform: home_io_control
    name: "CI Test Shutter"
    io_device_id: "FEEB1E"
    io_device_type: "roller_shutter"
    io_subtype: 0
    web_group_verified: true

  - platform: home_io_control
    name: "CI Test Gate"
    io_device_id: "FEEB22"
    io_device_type: "gate_opener"
    io_subtype: 58
    optimistic_state: false
    status_refresh_interval: 1min
    gate_auto_close_followup: 60s
    gate_pedestrian_verified: true

light:
  - platform: home_io_control
    name: "CI Test Light"
    io_device_id: "FEEB20"
    io_device_type: "light"
    io_subtype: 0
    web_load_verified: true

switch:
  - platform: home_io_control
    name: "CI Test Switch"
    io_device_id: "FEEB21"
    io_device_type: "on_off_switch"
    io_subtype: 2
    web_load_verified: true
"""
(target / "io-homecontrol.yaml").write_text(starter, encoding="utf-8")
# Each negative fixture differs only in the gate option or one of its eligibility constraints.
for case, before, after in (
    ("short", "gate_auto_close_followup: 60s", "gate_auto_close_followup: 14s"),
    ("long", "gate_auto_close_followup: 60s", "gate_auto_close_followup: 121s"),
    ("optimistic", "optimistic_state: false", "optimistic_state: true"),
    ("subtype", "io_subtype: 58", "io_subtype: 0"),
    ("class", "io_subtype: 58", "io_subtype: 58\n    device_class: shutter"),
    ("type", 'io_device_type: "gate_opener"\n    io_subtype: 58',
     'io_device_type: "roller_shutter"\n    io_subtype: 0'),
):
    if starter.count(before) != 1:
        raise SystemExit(f"Cannot prepare invalid gate fixture: {case}")
    (target / f"invalid-gate-{case}.yaml").write_text(starter.replace(before, after), encoding="utf-8")

# Isolate RC.19 validation from the independent gate-followup restriction.
pedestrian_starter = starter.replace("    gate_auto_close_followup: 60s\n", "")
for case, before, after in (
    ("optimistic", "optimistic_state: false", "optimistic_state: true"),
    ("subtype", "io_subtype: 58", "io_subtype: 0"),
    ("class", "io_subtype: 58", "io_subtype: 58\n    device_class: shutter"),
    ("type", 'io_device_type: "gate_opener"\n    io_subtype: 58',
     'io_device_type: "roller_shutter"\n    io_subtype: 0'),
):
    if pedestrian_starter.count(before) != 1:
        raise SystemExit(f"Cannot prepare invalid pedestrian fixture: {case}")
    (target / f"invalid-pedestrian-{case}.yaml").write_text(
        pedestrian_starter.replace(before, after), encoding="utf-8")

for filename in ("io-web-dashboard.yaml", "io-web-dashboard.mjs", "io-oled-heltec-v3.yaml", "hioc-oled-render.h"):
    shutil.copyfile(examples / filename, target / filename)
shutil.copytree(root / "components", target / "components")
values = {
    "wifi_ssid": "CI-NOT-A-REAL-NETWORK",
    "wifi_password": secrets.token_hex(16),
    "io_node_id": secrets.token_hex(3).upper(),
    "io_system_key": secrets.token_hex(16).upper(),
    "io_api_key": base64.b64encode(secrets.token_bytes(32)).decode(),
    "io_ota_password": secrets.token_hex(24),
    "io_web_user": "ci-test-only",
    "io_web_password": secrets.token_hex(24),
}
(target / "secrets.yaml").write_text(
    "".join(f'{key}: "{value}"\n' for key, value in values.items()), encoding="utf-8"
)
(target / "secrets.yaml").chmod(0o600)
print("Temporary compile fixture ready; do not flash or publish it.")
