import importlib.util
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "scripts/check_io_secrets.py"
spec = importlib.util.spec_from_file_location("check_io_secrets", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class SecretFormatTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.file = Path(self.temp.name) / "secrets.yaml"
        self.key = "aB" * 16
        self.node = "aB12Cd"
    def write(self, text):
        self.file.write_text(text, encoding="utf-8")
        if os.name == "posix":
            self.file.chmod(0o600)
    def valid(self):
        return f'io_node_id: "{self.node}"\nio_system_key: "{self.key}"\n'
    def result(self):
        ok, messages = module.validate(self.file)
        text = "\n".join(messages)
        self.assertNotIn(self.key, text)
        self.assertNotIn(self.node, text)
        return ok
    def test_valid(self):
        self.write(self.valid())
        self.assertTrue(self.result())
    def test_missing_and_invalid(self):
        self.write('io_node_id: "ZZZZZZ"\nio_system_key: "invalid"\n')
        self.assertFalse(self.result())
    def test_numeric_is_not_string(self):
        self.write('io_node_id: 123456\nio_system_key: 12345678901234567890123456789012\n')
        self.assertFalse(self.result())
    def test_duplicate(self):
        self.write(self.valid() + 'io_system_key: "duplicate"\n')
        self.assertFalse(self.result())
    def test_malformed_no_leak(self):
        self.write(self.valid() + 'broken: ["' + self.key + '"\n')
        self.assertFalse(self.result())
    @unittest.skipUnless(os.name == "posix", "POSIX permissions only")
    def test_permissions(self):
        self.write(self.valid())
        self.file.chmod(0o644)
        self.assertFalse(self.result())
    def test_missing_file(self):
        self.assertFalse(self.result())
    def test_cli_no_leak(self):
        self.write(self.valid())
        r = subprocess.run([sys.executable, str(SCRIPT), str(self.file)], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0)
        self.assertNotIn(self.key, r.stdout + r.stderr)
        self.assertNotIn(self.node, r.stdout + r.stderr)

if __name__ == "__main__":
    unittest.main()
