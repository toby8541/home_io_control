"""Regression checks for the shipped profiles, not a penetration test."""
import subprocess
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
EXAMPLES = ROOT / "config/examples"

class ProfileSecurityTests(unittest.TestCase):
    def test_profiles(self):
        migration = (EXAMPLES/"heltec-v3-fr.yaml").read_text(encoding="utf-8")
        daily = (EXAMPLES/"heltec-v3-quotidien.yaml").read_text(encoding="utf-8")
        for text, expected in ((migration,"true"),(daily,"false")):
            for field in ("discover_and_pair_button","accept_foreign_pairing","scan_paired_devices_button"):
                self.assertEqual(text.count("  "+field+": "+expected+"\n"),1)
            self.assertIn("key: !secret io_api_key",text)
            self.assertIn("password: !secret io_ota_password",text)
            self.assertIn("system_key: !secret io_system_key",text)
            self.assertNotIn("web_group_verified: true",text)
            self.assertNotIn("web_load_verified: true",text)
            self.assertNotIn("gate_pedestrian_verified: true",text)
        self.assertNotIn("hioc_web:",migration)
        self.assertNotIn("\nweb_server:",migration)
        self.assertIn("hioc_web: !include io-web-dashboard.yaml",daily)
        self.assertIn("level: INFO",daily)
    def test_first_pairing_profile(self):
        text=(EXAMPLES/"heltec-v3-appairage.yaml").read_text(encoding="utf-8")
        for field in ("discover_and_pair_button: true","accept_foreign_pairing: false","scan_paired_devices_button: true","key: !secret io_api_key","password: !secret io_ota_password","system_key: !secret io_system_key"):
            self.assertIn(field,text)
        self.assertNotIn("hioc_web:",text)
        self.assertNotIn("web_server:",text)
    def test_web(self):
        web=(EXAMPLES/"io-web-dashboard.yaml").read_text(encoding="utf-8")
        for s in ('type: digest','username: !secret io_web_user','password: !secret io_web_password','log: false','include_internal: false','enable_private_network_access: false','ota: false','css_url: ""','js_url: ""'):
            self.assertIn(s,web)
        self.assertNotIn("allowed_origins:",web)
    def test_local_metadata_is_internal_and_authenticated(self):
        component=ROOT/"components/home_io_control"
        for filename, marker in (("cover.py","HIOC Cover Kind"),("platform_common.py","HIOC Load Kind")):
            source=(component/filename).read_text(encoding="utf-8")
            self.assertRegex(source, r'name=companion_entity_name\(config, "'+marker+r'"\),\s+overrides=\{CONF_INTERNAL: True, CONF_DISABLED_BY_DEFAULT: True\}')
        source=(component/"platform_companion_sensors.cpp").read_text(encoding="utf-8")
        self.assertIn("defined(USE_WEBSERVER_AUTH)",source)
        self.assertIn("base->add_handler(handler);",source)
        self.assertNotIn("add_handler_without_auth(",source)
        self.assertIn('request->method() == HTTP_GET',source)
    def test_no_tracked_secrets(self):
        names=subprocess.check_output(["git","ls-files","-z"],cwd=ROOT).decode().split("\0")
        # No actual secrets file or generated backup archive may be tracked.
        self.assertFalse(any(Path(p).name.lower()=="secrets.yaml" or p.lower().endswith(".hioc") for p in names if p))

if __name__=="__main__":
    unittest.main()

