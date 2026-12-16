import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import patch, MagicMock

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("check_io_updates", ROOT / "scripts/check_io_updates.py")
u = importlib.util.module_from_spec(spec)
spec.loader.exec_module(u)

class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.data = u.read_local(ROOT / "release-info.json")
    def test_order(self):
        for a,b in [("1.0.0-rc.2","1.0.0-rc.10"),("1.0.0-rc.99","1.0.0"),("1.0.0","1.0.1-rc.1")]:
            self.assertLess(u.version_key(a),u.version_key(b))
        for bad in ["v1.0.0", "1.0.0-rc.0", "01.0.0", "1.0.0-dev", "1.0.0\n", "a"*100]:
            with self.assertRaises(ValueError):
                u.version_key(bad)
        self.assertEqual(u.compare_version(self.data["previous_version"],self.data),"newer")
        self.assertEqual(u.compare_version(self.data["version"],self.data),"same")
        self.assertEqual(u.compare_version("99.0.0",self.data),"older")
    def test_manifest(self):
        for key,val in [("schema",True),("channel","stable"),("radio_commit","main"),("previous_version","99.0.0"),("esphome","latest"),("version","1.0.0")]:
            with self.subTest(key=key),self.assertRaises(ValueError):
                u.parse_manifest(json.dumps({**self.data,key:val}).encode())
        for data in [b"{}",b"[]" , b"x"*(u.LIMIT+1),b'{"schema":1,"schema":1}']:
            with self.assertRaises(ValueError):
                u.parse_manifest(data)
    def test_profiles_match_manifest(self):
        for file in ("heltec-v3-fr.yaml","heltec-v3-quotidien.yaml"):
            config=(ROOT/"config/examples"/file).read_text()
            self.assertIn('hioc_release: "'+self.data["version"]+'"',config)
            self.assertIn("ref: "+self.data["radio_commit"],config)
            self.assertIn('version: "\${hioc_release}"'.replace("\\$","$"),config)
            self.assertIn("Passerelle version HIOC",config)
        ui=(ROOT/"config/examples/io-web-dashboard.mjs").read_text()
        self.assertIn("Module web "+self.data["version"],ui)
        workflow=(ROOT/".github/workflows/heltec-v3-ci.yml").read_text()
        self.assertIn("ghcr.io/esphome/esphome:"+self.data["esphome"],workflow)
    def test_online_fixed_metadata_url(self):
        response=MagicMock()
        response.status=200
        response.geturl.return_value=u.URL
        response.read.return_value=json.dumps(self.data).encode()
        response.__enter__.return_value=response
        with patch.object(u.urllib.request,"build_opener") as build:
            build.return_value.open.return_value=response
            self.assertEqual(u.fetch_online(),self.data)
            req=build.return_value.open.call_args.args[0]
            self.assertEqual(req.full_url,u.URL)
            self.assertNotIn("Authorization",req.headers)
            self.assertEqual(build.return_value.open.call_args.kwargs["timeout"],10)
            response.geturl.return_value="https://example.org/"
            with self.assertRaises(ValueError):
                u.fetch_online()

if __name__ == "__main__":
    unittest.main()
