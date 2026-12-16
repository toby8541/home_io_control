import importlib.util
import os
from pathlib import Path
import tempfile
import unittest

from cryptography.exceptions import InvalidTag

SCRIPT = Path(__file__).resolve().parents[2] / "scripts/io_backup.py"
spec = importlib.util.spec_from_file_location("io_backup", SCRIPT)
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

class BackupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.password = "synthetic-only-test-passphrase"
        cls.files = {
            "io-homecontrol.yaml": b"home_io_control:\n  system_key: !secret io_system_key\n",
            "secrets.yaml": b'io_system_key: "AABBCCDDEEFF00112233445566778899"\n',
            "parts/volets.yaml": b"cover: []\n",
        }
        cls.blob = b.pack(cls.files, cls.password)

    def test_roundtrip(self):
        self.assertEqual(b.unpack(self.blob, self.password), self.files)
        self.assertNotIn(self.files["secrets.yaml"], self.blob)
        self.assertNotIn(b"AABBCCDDEEFF00112233445566778899", self.blob)
        self.assertNotIn(b"secrets.yaml", self.blob)
        self.assertNotEqual(b.pack(self.files, self.password), self.blob)

    def test_wrong_password_tamper(self):
        with self.assertRaises(InvalidTag):
            b.unpack(self.blob, "different-test-password")
        with self.assertRaises(InvalidTag):
            b.unpack(self.blob[:-1] + bytes([self.blob[-1] ^ 1]), self.password)
        with self.assertRaises(ValueError):
            b.unpack(b"not an archive", self.password)

    def test_unsafe_paths(self):
        for path in ["../secret.yaml", "/root.yaml", "C:/file.yaml", "dir\\file.yaml", "CON.yaml", ".git/config.yaml", "x.bin", "dir./x.yaml", "dir//x.yaml"]:
            with self.subTest(path=path), self.assertRaises(ValueError):
                b.validate_names(list(b.REQUIRED) + [path])
        for extra in [["SECRETS.yaml"], ["parts.yaml", "parts.yaml/x.yaml"], ["parts/x.yaml", "PARTS/X.yaml"]]:
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                b.validate_names(list(b.REQUIRED) + extra)

    def test_restore_and_refuse_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            archive = root / "backup.hioc"
            archive.write_bytes(self.blob)
            dest = root / "restored"
            self.assertEqual(b.restore_backup(archive, dest, self.password), 3)
            for name, data in self.files.items():
                self.assertEqual((dest / name).read_bytes(), data)
                if os.name == "posix":
                    self.assertEqual((dest / name).stat().st_mode & 0o777, 0o600)
            if os.name == "posix":
                self.assertEqual(dest.stat().st_mode & 0o777, 0o700)
            with self.assertRaises(FileExistsError):
                b.restore_backup(archive, dest, self.password)
            invalid = root / "invalid"
            with self.assertRaises(InvalidTag):
                b.restore_backup(archive, invalid, "incorrect-passphrase")
            self.assertFalse(invalid.exists())

    def test_create_explicit_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = root / "source"
            for name, data in self.files.items():
                f = source / name
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_bytes(data)
            archive = root / "backup.hioc"
            self.assertEqual(b.create_backup(source, list(self.files), archive, self.password), 3)
            self.assertEqual(b.open_backup(archive, self.password), self.files)
            with self.assertRaises(FileExistsError):
                b.create_backup(source, list(self.files), archive, self.password)
            self.assertEqual(b.open_backup(archive, self.password), self.files)
            with self.assertRaises(ValueError):
                b.collect(source, ["io-homecontrol.yaml"])
            if os.name == "posix":
                (source / "linked.yaml").symlink_to(source / "secrets.yaml")
                with self.assertRaises(ValueError):
                    b.collect(source, list(self.files) + ["linked.yaml"])

if __name__ == "__main__":
    unittest.main()
