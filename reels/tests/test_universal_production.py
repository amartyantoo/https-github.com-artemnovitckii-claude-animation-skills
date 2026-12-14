import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

REELS=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(REELS))
from production import episode
from production.master_guard import exact_append
from production.universal import plans, stories
from produce import digest, render


class UniversalProduction(unittest.TestCase):
    def test_explicit_native_scene_invalidates_old_render_authorization(self):
        source={"episode_id":"scene-check"}
        early=digest(source,None,"estimate",{"shots":[{"start":0}]})
        late=digest(source,None,"estimate",{"shots":[{"start":2}]})
        self.assertNotEqual(early,late)
        self.assertNotEqual(early,digest(source,None,"estimate"))

    def test_exact_append_uses_original_bytes(self):
        old=b"# authoritative\r\n\r\n\xc3\xa9\n"
        new=old+b"\n## Dated addition\nNew material\n"
        self.assertEqual(len(old),exact_append(old,new)["original"]["bytes"])
        for revision in (old,old.replace(b"\r\n",b"\n")+b"addition",b"# approximate original"):
            with self.assertRaises(ValueError):exact_append(old,revision)
        with self.assertRaises(ValueError):exact_append(b"",new)

    def test_staged_batch_compiles_with_exact_narration_and_decisions(self):
        folders=sorted(stories.BATCH.glob("PV_*"))
        self.assertEqual(10,len(folders))
        for folder in folders:
            raw=episode.load(folder/"episode.json")
            brief=json.loads((folder/"storyboard.preproduction.json").read_text())
            plan=plans.compile_plan(raw,brief)
            self.assertEqual(len(brief["shots"]),len(plan["shots"]))
            self.assertEqual(raw["narration"],"\n".join(s["caption"]["text"] for s in plan["shots"][:-1]))
            self.assertEqual(raw["decision"],plan["decision"])
            self.assertEqual(7,plan["duration"]-plan["shots"][-1]["start"])

    def test_asset_needs_and_originality(self):
        source=episode.load(next(stories.BATCH.glob("PV_52*/episode.json")))
        brief=json.loads(next(stories.BATCH.glob("PV_52*/storyboard.preproduction.json")).read_text())
        plan=plans.compile_plan(source,brief)
        plan["shots"][0]["environment"]="unlisted_native_asset"
        self.assertEqual("unlisted_native_asset",plans.requirements(plan)[0]["asset_id"])
        with self.assertRaisesRegex(ValueError,"Missing or incompatible"):
            plans.validate(plan,source)
        with tempfile.TemporaryDirectory() as root:
            scene=Path(root)/"scene.json"
            scene.write_text(json.dumps(plan))
            out=Path(root)/"out"
            state=render(out,source,None,SimpleNamespace(scene=scene,timing="estimate"))
            self.assertEqual("blocked_missing_native_assets",state["stage"])
            needs=json.loads((out/"asset-creation-requests.json").read_text())
            self.assertEqual("unlisted_native_asset",needs[0]["asset_id"])
        self.assertTrue(stories.collisions({**source,"episode_id":"renamed"},stories.inventory()))

    def test_autonomous_provider_reviews_multiple_candidates_and_creates_native_plan(self):
        source,audit=stories.generate("perilvote",stories.inventory())
        self.assertGreaterEqual(len(audit["candidates_reviewed"]),2)
        self.assertEqual("acoustic_archive",source["environment"])
        brief=plans.autonomous_briefs(source)
        plan=plans.compile_plan(source,brief)
        self.assertIn("spool",[s["visual"]["asset"] for s in plan["shots"]])
        self.assertTrue(all(len(c)>38 for c in source["decision"]["choices"]))

if __name__=="__main__":
    unittest.main()
