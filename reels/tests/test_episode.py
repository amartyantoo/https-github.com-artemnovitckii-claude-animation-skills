import json
import sys
import tempfile
import unittest
from pathlib import Path

REELS = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(REELS))
from production import episode, voice


class ExternalEpisode(unittest.TestCase):
    def test_examples_all_three_formats(self):
        for name, brand, duration in (("pendulum.txt","whyomaly",8), ("drill-wing.json","clue_after_dark",12),
                                      ("relay-dispatch.md","perilvote",16)):
            source=REELS/"production/examples"/name
            script=episode.load(source,brand=brand)
            plan=episode.storyboard(script,duration)
            episode.validate_scene(plan,script)
            self.assertEqual(brand,plan["brand"])
            self.assertEqual(duration,plan["shots"][-1]["end"])
            if brand=="perilvote":
                self.assertEqual(script["decision"],plan["decision"])
                self.assertEqual(7,plan["shots"][-1]["end"]-plan["shots"][-1]["start"])

    def test_plain_narration_preserved_verbatim(self):
        raw=b'The exact words.\r\n\r\n  And their spacing.\r\n'
        with tempfile.TemporaryDirectory() as directory:
            script=Path(directory)/'external.txt'
            script.write_bytes(raw)
            self.assertEqual(episode.load(script,brand="whyomaly")["narration"].encode(),raw)

    def test_missing_choices_and_errors_fail_without_rewriting(self):
        with tempfile.TemporaryDirectory() as directory:
            source=Path(directory)/"example.json"
            base={"narration":"The door closed.", "brand":"perilvote","decision":{"question":"What now?","choices":["Wait","Leave"]}}
            for data, error in [
                (base,"exactly three"),
                ({"brand":"whyomaly","narration":"A pendulum is fastest at the top."},"maximum speed"),
                ({"brand":"clue_after_dark","narration":"Follow for Part 2."},"Part 2"),
                ({"brand":"clue_after_dark","narration":"A key opened the door.","story_beats":[
                    {"facts":{"key_found":True}},{"facts":{"key_found":False}}]},"Conflicting story fact"),
            ]:
                source.write_text(json.dumps(data))
                with self.assertRaisesRegex(ValueError,error):
                    episode.load(source)

    def test_timing_uses_measured_audio_or_reports_missing_words(self):
        self.assertEqual(voice.matched("Hello, world!",[["hello",.1],["world",.5]],.9),
                         [{"w":"Hello,","s":.1,"e":.5},{"w":"world!","s":.5,"e":.9}])
        with self.assertRaisesRegex(ValueError,"could not verify"):
            voice.matched("Hello, missing world!",[["hello",.1],["world",.5]],.9)


if __name__=="__main__":
    unittest.main()
