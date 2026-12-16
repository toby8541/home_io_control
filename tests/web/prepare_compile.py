"""Build an isolated CI fixture from the real Heltec starter and web package."""
import base64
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
if profile not in ("migration", "daily"):
    raise SystemExit("Unknown test profile.")
filename = "heltec-v3-fr.yaml" if profile == "migration" else "heltec-v3-quotidien.yaml"
starter = (examples / filename).read_text(encoding="utf-8")
old = """  - source:
      type: git
      url: https://github.com/toby8541/home_io_control
      ref: e303b9ae107dfcb716156aeef9052ec25f8b2cee"""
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
