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
starter = (examples / "heltec-v3-fr.yaml").read_text(encoding="utf-8")
old = """  - source:
      type: git
      url: https://github.com/toby8541/home_io_control
      ref: dev"""
new = """  - source:
      type: local
      path: components"""
if starter.count(old) != 1:
    raise SystemExit("Starter source changed; review the CI fixture.")
starter = starter.replace(old, new)
starter += """
packages:
  hioc_web: !include io-web-dashboard.yaml

cover:
  - platform: home_io_control
    name: "CI Test Shutter"
    io_device_id: "FEEB1E"
    io_device_type: "roller_shutter"
    io_subtype: 0
"""
(target / "io-homecontrol.yaml").write_text(starter, encoding="utf-8")
for filename in ("io-web-dashboard.yaml", "io-web-dashboard.mjs"):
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
print("Temporary compile fixture ready; do not flash or publish it.")
