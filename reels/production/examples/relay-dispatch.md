---
{
  "episode_id": "relay-dispatch",
  "brand": "perilvote",
  "internal_title": "The last relay",
  "duration": 16,
  "characters": [{"id":"dispatcher","look":"officer"},{"id":"engineer","look":"technician"}],
  "decision": {
    "question": "How do you route the last relay?",
    "choices": ["Route to the ridge", "Route to the valley", "Broadcast a short alert"]
  },
  "story_beats": [
    {"caption": "Two distress calls. One working relay.", "sound":[{"at":0.65,"cue":"relay"}]},
    {"caption": "The engineer traces both signals.", "sound":[{"at":1.1,"cue":"tick"}],
      "camera":{"preset":"interaction","zoom":1.14,"x":-72,"y":-102},
      "actors":[
        {"id":"dispatcher","x":337,"y":1259,"s":709,"flip":1,"action":"react","gaze":[540,625]},
        {"id":"engineer","x":739,"y":1243,"s":675,"flip":-1,"action":"point","hand":"R",
         "ready":[607,1032],"target":[541,815],"gaze":[521,584]}
      ],
      "lighting":{"hazard":0.12},"effects":[{"id":"hazard_pulse"}]},
    {"caption": "The last battery can power one route.", "sound":[{"at":0.48,"cue":"metal"}]}
  ]
}
---
Two distress calls. One from the ridge, one from the valley. The last battery powers one route.
