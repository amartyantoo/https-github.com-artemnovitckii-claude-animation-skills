"""Provider-independent editorial intake and repository inventory support."""
import hashlib
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path
from urllib.request import Request, urlopen

from production import episode

REPO = Path(__file__).resolve().parents[3]
RECORDS = REPO / "reels/production/records"
BATCH = REPO / "reels/batches/pv_51_60_preproduction"
DIMENSIONS = ("genre", "subgenre", "setting", "period", "profession", "relationship", "stakes",
              "conflict", "scientific_mechanism", "twist_mechanism", "decision_structure")

# Authored narrative kernels form the offline provider. Each has rules, a
# resolution/decision and setups written against that endpoint.
KERNELS = {
    "perilvote": [
        {
            "internal_title":"A Voice From Tomorrow", "genre":"speculative mystery", "subgenre":"evidence ethics",
            "setting":"acoustic archive", "period":"near future", "profession":"sound archivist",
            "relationship":"siblings", "stakes":"a brother's privacy and another person's exoneration",
            "conflict":"authentication depends on preserving identifying evidence",
            "twist_mechanism":"future testimony authenticated by the unbroken archive seal",
            "decision_structure":"original evidence versus witness privacy versus independent authentication",
            "central_premise":"A sealed archive holds tomorrow's confession spoken in your brother's voice.",
            "rules":["An opening permanently records the time and breaks the authentication seal.",
                     "The confession can clear a falsely accused person.",
                     "A copy can conceal identity but loses the original's evidentiary seal.",
                     "An independent examiner can authenticate privately before a deadline, with a risk of delay."],
            "revelations":["the voice is your brother", "the seal records the origin", "verification has a deadline"],
            "narration":"A sealed archive is already playing tomorrow's confession.\nThe voice is your brother's.\nHis words could clear a woman blamed for a crime.\nA disguised copy protects him, but only the original carries the seal.\nA private examiner could verify it. The hearing starts in an hour.",
            "decision":{"question":"What do you do with the recording?","choices":["Submit the authenticated original and expose your brother's identity.","Give the defense an anonymous copy that the court may reject.","Trust an examiner to verify it privately before the hearing."]},
            "environment":"acoustic_archive",
            "characters":[{"id":"archivist","description":"sound archivist — charcoal civilian coat"},{"id":"examiner","description":"examiner — work jacket"}],
        },
        {
            "internal_title":"The Promise in the Margin", "genre":"personal drama", "subgenre":"restoration",
            "setting":"painting conservation studio", "period":"present", "profession":"art conservator",
            "relationship":"mentor and apprentice", "stakes":"the apprentice's future and the original artist's credit",
            "conflict":"an exhibition conservation process can erase a hidden signature",
            "twist_mechanism":"a restored inscription belongs to the mentor's undocumented apprentice",
            "decision_structure":"pause exhibition versus preserve in private versus disclose uncertain attribution",
            "central_premise":"A conservator uncovers a hidden signature hours before a painting's opening.",
            "rules":["The next restoration step is irreversible.","The signature is genuine but authorship is uncertain."],
            "revelations":["The apprentice was barred from exhibiting."],
            "narration":"You clean a painting hours before its unveiling. The hidden signature belongs to your mentor's apprentice. The next step will erase it. There is time to protect the evidence, but none to prove who painted the picture.",
            "decision":{"question":"How do you protect the signature?","choices":["Pause the show and keep the original exposed.","Preserve the signature privately before opening.","Disclose the disputed credit with the evidence."]},
            "environment":"painting_conservation_studio","characters":[],
        },
        {
            "internal_title":"One Empty Chair", "genre":"civic drama", "subgenre":"restorative justice",
            "setting":"municipal mediation chamber", "period":"present", "profession":"mediator",
            "relationship":"estranged friends", "stakes":"public accountability and the survivor's agency",
            "conflict":"a speaker withdraws consent minutes before a hearing",
            "twist_mechanism":"recorded testimony contains a second account with permission for private use",
            "decision_structure":"delay hearing versus restrict testimony versus reserve public judgment",
            "central_premise":"A witness withdraws permission just before a town's public hearing.",
            "rules":["Consent is revocable.","The written record and public testimony have different permissions."],
            "revelations":["The key fact can be shared only in closed review."],
            "narration":"You open a public hearing and see one empty chair. Your closest friend has withdrawn permission to play their testimony. The consent form allows a closed review. People outside have waited years for an answer.",
            "decision":{"question":"How do you conduct the hearing?","choices":["Postpone and ask for fresh consent.","Hold a closed review under the original permission.","Continue publicly with the remaining evidence."]},
            "environment":"municipal_mediation_chamber","characters":[],
        }
    ],
    "whyomaly": [
        {"internal_title":"How a Chain Climbs", "central_premise":"A bead chain rises above a cup while falling down.",
         "narration":"A chain can climb as it falls. You expect gravity to pull every bead straight down. A loose chain leaves the cup in a rising arc. The moving links accelerate upward before falling under gravity. The bend is where the direction changes.",
         "scientific_mechanism":"chain fountain and pickup forces", "genre":"physics", "subgenre":"mechanics",
         "environment":"chain_fountain_lab", "rules":["Use a controlled chain geometry."],
         "revelations":["falling beads rise before descending"], "sources":["https://doi.org/10.1098/rspa.2013.0689"]},
        {"internal_title":"Cloud Behind the Glass", "central_premise":"Expanding air can turn clear water vapor into a cloud.",
         "narration":"Clear air turns cloudy when it expands fast enough. The expanding air cools. If the temperature reaches the dew point, water vapor condenses onto particles. The cloud is made of small droplets.",
         "scientific_mechanism":"adiabatic cooling and condensation","genre":"physics","subgenre":"thermodynamics",
         "environment":"expansion_chamber","rules":["Use initially humid air and particles."],
         "revelations":["vapor turns into suspended liquid droplets"],"sources":["https://www.noaa.gov/jetstream/clouds"]},
    ],
    "clue_after_dark": [
        {"internal_title":"The Lights Under Both Doors","genre":"thriller","subgenre":"workplace mystery","environment":"migration_signal_tower",
         "central_premise":"A forgotten landing light repeats a mechanic's warning.",
         "narration":"The lights go out, but two doors still glow underneath. One stripe is broken in the middle. You follow the clean stripe to a failed emergency relay. The broken stripe came from the mechanic's chipped mirror. He left it to reflect light into the exit while the mains were off. The breaker trips again, and the same two lines return.",
         "rules":["The line from the mechanic's mirror contains a dark notch."],
         "revelations":["the notch points out the reflected beam"],"twist_mechanism":"chipped mirror reveals a deliberate exit signal"},
        {"internal_title":"The Window That Bell Rang","genre":"thriller","subgenre":"domestic mystery","environment":"winter_observatory",
         "central_premise":"The sound of a bell comes from the same frozen window every night.",
         "narration":"A bell rings in the locked observatory. A scratch on the sill has grown longer each night. A brass cord runs under the ice. When the heating cycles off, the window contracts and pulls the cord. The caretaker set it to warn that the heater had failed. As you reach for the thermostat, the bell rings again.",
         "rules":["The cold latch pulls an existing alarm cord."],
         "revelations":["the bell is a thermal warning"],"twist_mechanism":"thermal contraction trips an old caretaker alarm"},
    ],
}
STOP = set("the a an to of and or in with for is are this that from your you was had one on it their its as by could would then".split())


def tokens(text):
    return frozenset(re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", text).casefold())) - STOP


def normalized(text):
    return " ".join(re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", text).casefold()))


def fingerprint(story):
    return hashlib.sha256(normalized(story["narration"]).encode()).hexdigest()


def story_record(story, status="registered"):
    return {
        "story_id":story["episode_id"], "brand":story["brand"], "title":story["internal_title"],
        "narration":story["narration"], "central_premise":story.get("central_premise"),
        **{k:story.get(k) for k in DIMENSIONS},
        "characters":story.get("characters",[]), "revelations":story.get("revelations",[]),
        "choices":(story.get("decision") or {}).get("choices",[]),
        "semantic_fingerprint":fingerprint(story), "production_status":status, "video_ids":[],
    }


def collisions(story, records):
    result=[]
    exact=fingerprint(story)
    words=tokens(story["narration"])
    for row in records:
        if row["story_id"]==story["episode_id"] and row["semantic_fingerprint"]==exact:
            continue
        if row["semantic_fingerprint"]==exact or row["story_id"]==story["episode_id"]:
            result.append(f"Exact duplicate or reused episode ID matches {row['story_id']}")
            continue
        shared=words & tokens(row["narration"])
        all_words=words | tokens(row["narration"])
        if len(shared)>=5 and len(shared)/max(1,len(all_words))>.56:
            result.append(f"Close narration match to {row['story_id']}")
        for key in ("central_premise","twist_mechanism","decision_structure","scientific_mechanism"):
            a,b=story.get(key),row.get(key)
            if a and b and (normalized(a)==normalized(b) or len(tokens(a)&tokens(b))>=3 and
                            len(tokens(a)&tokens(b))/max(1,len(tokens(a)|tokens(b)))>=.72):
                result.append(f"Repeated {key} matches {row['story_id']}")
    return sorted(set(result))


def inventory(path=RECORDS/"stories.json"):
    return json.loads(path.read_text(encoding="utf-8"))["stories"] if path.is_file() else []


def ollama_candidates(brand, index, endpoint, model, records):
    history=[{k:r.get(k) for k in ("title",*DIMENSIONS,"central_premise")} for r in records[-35:]]
    prompt=(f"Propose three original {brand} script JSON objects. Fields are internal_title, central_premise, "
            "genre, subgenre, setting, period, profession, relationship, stakes, rules, conflict, revelations, "
            "twist_mechanism, decision_structure, scientific_mechanism, narration, environment and characters. "
            "Work backward from the ending, make it self-contained and use recognizable visual actions. "
            "Include exactly three viable choices and a question under decision for perilvote. "
            f"Vary the mechanisms and settings against this recent inventory: {json.dumps(history)}. "
            f"Batch position {index}. Return an object with a candidates array.")
    data=json.dumps({"model":model,"prompt":prompt,"format":"json","stream":False}).encode()
    with urlopen(Request(endpoint.rstrip("/")+"/api/generate",data,{"Content-Type":"application/json"}),timeout=120) as res:
        candidates=json.loads(json.load(res)["response"])["candidates"]
    if len(candidates)<2: raise ValueError("Provider must supply at least two candidates")
    return candidates


def editorial(story, records):
    issues=collisions(story,records)
    if not story.get("rules") or not story.get("revelations"):
        issues.append("The causal rules and revelation must be explicit")
    if len(story["narration"].split())<24:
        issues.append("The setup needs enough narration to establish the consequences")
    if story["brand"]=="whyomaly" and not story.get("sources"):
        issues.append("Scientific claim needs a reliable source and factual review")
    if story["brand"]=="perilvote" and not story.get("decision_structure"):
        issues.append("Three options need materially different consequences")
    try:
        episode.validate(story)
    except ValueError as error:
        issues.append(str(error))
    return issues


def generate(brand, records, index=1, *, endpoint=None, model=None):
    raw=ollama_candidates(brand,index,endpoint,model,records) if endpoint else KERNELS[brand]
    reviewed=[]
    labels=Counter((k,r.get(k)) for r in records for k in DIMENSIONS if isinstance(r.get(k),str))
    for kernel in raw:
        sid="AUTO-"+brand+"-"+re.sub(r"[^a-z0-9]+","-",kernel["internal_title"].lower()).strip("-")
        story={**kernel,"episode_id":sid,"brand":brand,"story_beats":[],"dialogue":[],
               "characters":kernel.get("characters",[]),"visual_instructions":"",
               "duration":kernel.get("duration",28 if brand=="perilvote" else 24)}
        issues=editorial(story,records)
        variety=sum(1/(1+labels[(k,story[k])]) for k in DIMENSIONS if isinstance(story.get(k),str))
        strength=2*len(story.get("rules",[]))+len(story.get("revelations",[]))+variety
        reviewed.append((strength,story,issues))
    accepted=[(score,story) for score,story,issues in reviewed if not issues]
    audit=[{"title":s["internal_title"],"editorial_score":round(score,2),"issues":issues} for score,s,issues in reviewed]
    if not accepted: raise ValueError("No candidate passed editorial checks: "+json.dumps(audit,ensure_ascii=False))
    chosen=max(accepted,key=lambda item:item[0])[1]
    return chosen,{"candidates_reviewed":audit,"provider":"ollama" if endpoint else "authored-offline",
                   "history_scope":"available repository and batch inventory only",
                   "editorial_pass":"deterministic separate validation pass with authored case review",
                   "selected":chosen["internal_title"]}
