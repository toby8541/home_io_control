import contextlib
import io
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import install_io as w

class InstallerTests(unittest.TestCase):
    def setUp(self):
        self.values = w.make_values('WiFi "privé" #2', 'Mot"secret\\test123')

    def test_generated_credentials(self):
        self.assertEqual(w.invalid_fields(self.values, True), [])
        second = w.make_values("WiFi", "test12345")
        for field in ("io_system_key", "io_api_key", "io_ota_password", "io_web_password"):
            self.assertNotEqual(self.values[field], second[field])
        for ssid, pw in [("", "test12345"), ("x"*33, "test12345"), ("WiFi", "short"), ("WiFi", "line\nbreak")]:
            with self.assertRaises(ValueError):
                w.make_values(ssid, pw)

    def test_bundle_profiles_and_secrets(self):
        for oled in (True, False):
            with self.subTest(oled=oled), tempfile.TemporaryDirectory() as td:
                dest = w.prepare(Path(td)/"fresh", self.values, oled)
                migration = (dest/"migration/io-homecontrol.yaml").read_text(encoding="utf-8")
                daily = (dest/"quotidien/io-homecontrol.yaml.example").read_text(encoding="utf-8")
                self.assertIn("accept_foreign_pairing: true", migration)
                self.assertNotIn("hioc_web:", migration)
                self.assertIn("accept_foreign_pairing: false", daily)
                self.assertIn("hioc_web:", daily)
                self.assertIn("level: INFO", daily)
                self.assertEqual("hioc_oled:" in migration, oled)
                self.assertEqual("hioc_oled:" in daily, oled)
                for f in w.OLED_FILES:
                    self.assertEqual((dest/"migration"/f).exists(), oled)
                for f in w.WEB_FILES:
                    self.assertTrue((dest/"quotidien"/f).is_file())
                self.assertFalse((dest/"quotidien/secrets.yaml").exists())
                self.assertFalse((dest/"quotidien/io-homecontrol.yaml").exists())
                secrets_file = dest/"migration/secrets.yaml"
                self.assertEqual(w.yaml.load(secrets_file.read_text(encoding="utf-8"), Loader=w.UniqueLoader), self.values)
                self.assertTrue(w.check_file(secrets_file, daily=True)[0])
                if os.name == "posix":
                    self.assertEqual(secrets_file.stat().st_mode & 0o777, 0o600)
                    self.assertEqual(dest.stat().st_mode & 0o777, 0o700)
                original = secrets_file.read_bytes()
                with self.assertRaises(FileExistsError):
                    w.prepare(dest, w.make_values("Other", "test12345"), oled)
                self.assertEqual(secrets_file.read_bytes(), original)
                with self.assertRaises(FileExistsError):
                    w.private_write(secrets_file, b"overwrite")

    def test_exclude_checkout(self):
        with self.assertRaises(ValueError):
            w.prepare(ROOT/"never-created-wizard-test", self.values)
        self.assertFalse((ROOT/"never-created-wizard-test").exists())

    def test_invalid_secrets_no_disclosure(self):
        with tempfile.TemporaryDirectory() as td:
            path = Path(td)/"secrets.yaml"
            path.write_text('io_node_id: "SECRET_SENTINEL"\nio_node_id: "duplicate"\n')
            ok, messages = w.check_file(path)
            self.assertFalse(ok)
            self.assertNotIn("SECRET_SENTINEL", str(messages))
            path.write_text("invalid: [SECRET_SENTINEL\n")
            self.assertFalse(w.check_file(path)[0])
            self.assertNotIn("SECRET_SENTINEL", str(w.check_file(path)[1]))

    def test_no_partial_on_validation_error(self):
        with tempfile.TemporaryDirectory() as td:
            dest = Path(td)/"fresh"
            with self.assertRaises(ValueError):
                w.prepare(dest, {**self.values, "io_api_key": "invalid"})
            self.assertFalse(dest.exists())

    def test_cancel_and_hidden_prompt(self):
        with tempfile.TemporaryDirectory() as td:
            dest = Path(td)/"fresh"
            out = io.StringIO()
            with patch("builtins.input", return_value="non"), patch.object(w,"prompt_hidden") as hidden, contextlib.redirect_stdout(out):
                self.assertEqual(w.main(["prepare",str(dest)]),1)
            hidden.assert_not_called()
            self.assertFalse(dest.exists())
            with patch("builtins.input", return_value="oui"), patch.object(w,"prompt_hidden", side_effect=["PrivateSSID","SecretPassword123","SecretPassword123"]), contextlib.redirect_stdout(out):
                self.assertEqual(w.main(["prepare",str(dest),"--without-oled"]),0)
            self.assertNotIn("SecretPassword123",out.getvalue())
            self.assertNotIn("PrivateSSID",out.getvalue())
            self.assertTrue((dest/"migration/secrets.yaml").exists())

if __name__ == "__main__":
    unittest.main()
