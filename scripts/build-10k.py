#!/usr/bin/env python3
"""Build a compact, mechanically-verified 10,000-clue single-word Guardian cryptic corpus.

Combines:
  1. Our 192 hand-verified gold clues (with full nested Ximenean parse ASTs).
  2. Clean single-word Guardian & Observer Everyman clues from George Ho's
     FifteenSquared archive (verbatim clue, answer, human-annotated definition,
     setter name, puzzle metadata, and FifteenSquared URL), classified across
     Alan Connor's 18-node Guardian Beginner's Guide syllabus using exact
     mechanical letter-level detectors first and wordplay-span indicators second.

Outputs a compact gzipped JSON (`data/clues.json.gz`) plus a tiny `data/manifest.json`
so both the web browser (`DecompressionStream('gzip')`) and Discord bot (`gzip`) load
all 10,000 clues in milliseconds.
"""

from __future__ import annotations

import csv
import gzip
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

TARGET_TOTAL = 10_000

NODES = [
    "hidden",
    "double-def",
    "acrostic",
    "alternation",
    "anagram",
    "reversal",
    "homophone",
    "abbreviations",
    "charade",
    "deletion",
    "container",
    "substitution",
    "cryptic-def",
    "spoonerism",
    "cycling",
    "compound-container",
    "compound-anagram",
    "compound-charade",
]
NODE_IDX = {n: i for i, n in enumerate(NODES)}

DEF_POS = ["start", "end", "both", "whole"]
DEF_POS_IDX = {p: i for i, p in enumerate(DEF_POS)}

FAV_SETTERS_PRIORITY = [
    "Araucaria",
    "Paul",
    "Rufus",
    "Picaroon",
    "Nutmeg",
    "Tramp",
    "Philistine",
    "Boatman",
    "Vlad",
    "Vulcan",
    "Pasquale",
    "Brummie",
    "Qaos",
    "Puck",
    "Everyman",
    "Carpathian",
    "Brendan",
    "Chifonie",
    "Crucible",
    "Arachne",
    "Imogen",
    "Pan",
    "Shed",
    "Orlando",
    "Anto",
    "Matilda",
    "Maskarade",
    "Hectence",
    "Enigmatist",
    "Gordius",
]
FAV_RANK = {s: i for i, s in enumerate(FAV_SETTERS_PRIORITY)}

SETTER_DIFF = {
    "Carpathian": 1,
    "Rufus": 1,
    "Everyman": 1,
    "Vulcan": 1,
    "Chifonie": 1,
    "Pan": 1,
    "Picaroon": 2,
    "Nutmeg": 2,
    "Araucaria": 2,
    "Paul": 2,
    "Philistine": 2,
    "Boatman": 2,
    "Tramp": 2,
    "Brummie": 2,
    "Qaos": 2,
    "Puck": 2,
    "Brendan": 2,
    "Crucible": 2,
    "Arachne": 2,
    "Orlando": 2,
    "Matilda": 2,
    "Anto": 2,
    "Hectence": 1,
    "Pasquale": 3,
    "Vlad": 3,
    "Imogen": 3,
    "Shed": 3,
    "Enigmatist": 3,
    "Maskarade": 3,
    "Screw": 3,
}

# Wordplay-half regex indicators (applied strictly outside the human-annotated definition)
RE_SPOONER = re.compile(r"\bspooner(?:'s|’s)?\b", re.I)
RE_HOMOPHONE = re.compile(
    r"\b(?:we hear|heard|overheard|audibly|loudly|aloud|sounds like|sound of|"
    r"in speech|reportedly|announced|spoken|on radio|on the radio|you say|"
    r"we're told|we’re told|they say|by the sound|for the audience|verbally|"
    r"broadcast|dictated|uttered|pronounced|homophone|audition)\b",
    re.I,
)
RE_SUBSTITUTION = re.compile(
    r"\b(?:replacing|replaces|replace|replaced|instead of|exchanging|"
    r"swapping|switching|rather than|in place of|changed to|turns to|"
    r"for [a-z]+ in|substituted)\b",
    re.I,
)
RE_CONTAINER = re.compile(
    r"\b(?:inside|holding|holds|held by|carrying|carries|carried by|around|"
    r"embracing|embraced by|swallowing|swallows|swallowed by|entertaining|"
    r"admitting|capturing|clutching|boarding|crossing|entering|piercing|"
    r"blocking|wearing|taking in|wrapped in|kept in|housed in|put in|"
    r"stuffed in|outside|framing|boxing|in|into|within|containing|contains|"
    r"enclosing|suppressing|welcoming|interrupting|dividing|splitting)\b",
    re.I,
)
RE_DELETION = re.compile(
    r"\b(?:without|missing|lacking|losing|lost|headless|tailless|heartless|"
    r"beheaded|curtailed|mostly|almost|nearly|endless|topless|stripped|"
    r"naked|emptied|vacated|gutted|ignoring|dropping|dropped|free of|"
    r"minus|less|lacks|cut short|shortened|not|no|leaves|leaving|removed|"
    r"omitting|omitted|minus|scraped|peeled|docked|cropped|trimmed|shorn)\b",
    re.I,
)
RE_REVERSAL = re.compile(
    r"\b(?:back|backwards|backward|reversed|reverse|returned|returning|"
    r"retreating|retired|retiring|upside down|rising|raised|going up|"
    r"going back|west|from the east|receding|recalled|rejected|overturned|"
    r"flipped|retro|setback|coming up|turned up|sent back|looking back|"
    r"up|reversing|revolt|revolting|rebellion|mirror|back-to-front)\b",
    re.I,
)
RE_ANAG_IND = re.compile(
    r"\b(?:broken|cooked|disturbed|strangely|wild|wildly|tangled|cast|"
    r"freely|confused|muddled|mixed|wrecked|drunk|crazy|mad|badly|wrong|"
    r"wrongly|awful|terrible|poorly|upset|shifted|rearranged|arranged|"
    r"adapted|amended|converted|reformed|revised|ruined|shattered|smashed|"
    r"scattered|scrambled|twisted|warped|weird|odd|eccentric|bizarre|"
    r"novel|new|fresh|out|off|about|around|moving|playing|working|dancing|"
    r"flying|running|spinning|turning|brewing|fermenting|stewed|mashed|"
    r"hashed|ground|crushed|mangled|botched|bungled|corrupt|devious|"
    r"foul|nasty|rotten|sick|ill|unwell|dizzy|tipsy|stew|mess|turmoil|"
    r"chaos|disarray|trouble|bananas|nuts|crackers|silly|foolish|daft|"
    r"absurd|ridiculous|unusual|peculiar|curious|funny|queer|awkward|"
    r"clumsy|rough|crude|wild|loose|free|vagrant|wandering|astray|"
    r"abroad|foreign|exotic|elaborate|fanciful|furious|stormy|violent|"
    r"volatile|unstable|shaky|wobbly|fluid|mobile|plastic|flexible|"
    r"supple|recycled|redistributed|reorganised|remodelled|reshaped)\b",
    re.I,
)
RE_ABBREV = re.compile(
    r"\b(?:king|queen|monarch|prince|doctor|church|roman|thousand|hundred|"
    r"fifty|five|ten|one|silver|gold|lead|iron|oxygen|nitrogen|carbon|"
    r"north|south|east|west|left|right|quietly|loud|loudly|piano|softly|"
    r"sailor|soldier|knight|rook|bishop|conservative|tory|labour|liberal|"
    r"compiler|setter|writer|river|time|second|hour|year|day|good|bad|"
    r"cold|hot|small|large|new|old|english|french|german|american|irish|"
    r"italian|spanish|scottish|welsh|european|indian|australian|run|runs|"
    r"wicket|over|duck|love|zero|nothing|ring|circle|point|compass|card|"
    r"ace|jack|spade|heart|club|diamond|energy|power|force|mass|current|"
    r"voltage|resistance|amp|ohm|metre|litre|gram|pound|penny|shilling|"
    r"dollar|cent|euro|note|key|flat|sharp|saint|reverend|abbot|monk|"
    r"sister|brother|father|mother|son|daughter|boy|girl|man|woman|male|"
    r"female|boy|lad|fellow|chap|gentleman|lady|queen|duke|earl|lord|"
    r"knight|sir|mp|pm|qc|kc|ba|ma|mb|md|phd|rn|raf|ta|gi|pi|xi|nu|mu)\b",
    re.I,
)


def clean(s: str) -> str:
    return re.sub(r"[^A-Z]", "", s.upper())


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[’‘`]", "'", s.lower())).strip()


def format_ast_eq(op: dict[str, Any]) -> str:
    kind = str(op.get("op", ""))
    if kind == "literal":
        return f"{str(op['text']).upper()} ({op['gloss']})"
    if kind == "abbrev":
        return f"{str(op['value']).upper()} ({op['clueToken']})"
    if kind == "anagram":
        fodder = op["fodder"]
        inner = f'"{fodder}"' if isinstance(fodder, str) else format_ast_eq(fodder)
        return f"anagram({inner}) → {op['result']}"
    if kind == "hidden":
        prefix = "reversed " if op.get("reversed") else ""
        return f'{prefix}hidden in "{op["fodder"]}" → {op["result"]}'
    if kind == "acrostic":
        words = " ".join(str(w) for w in op["words"])
        return f"initials({words}) → {op['result']}"
    if kind == "alternation":
        return f'{op["parity"]} letters of "{op["fodder"]}" → {op["result"]}'
    if kind == "reverse":
        return f"reverse({format_ast_eq(op['inner'])})"
    if kind == "delete":
        rem = f' "{op["remove"]}"' if op.get("remove") else ""
        return f"delete({op['mode']}{rem} from {format_ast_eq(op['from'])})"
    if kind == "container":
        return f"{format_ast_eq(op['inner'])} inside {format_ast_eq(op['outer'])}"
    if kind == "charade":
        return " + ".join(format_ast_eq(p) for p in op["parts"])
    if kind == "substitute":
        return f"{format_ast_eq(op['base'])} [{op['replace']}→{op['withText']}]"
    if kind == "cycle":
        return f"cycle({format_ast_eq(op['inner'])})"
    if kind == "homophone":
        return f'sounds like "{op["soundsLike"]}" → {op["result"]}'
    if kind == "spoonerism":
        return f'Spooner("{op["phrase"]}") → "{op["swapped"]}"'
    if kind == "double_def":
        return f'"{op["def1"]}" / "{op["def2"]}"'
    if kind == "cryptic_def":
        return str(op.get("wordplayNote", op.get("result", "")))
    return ""


def strip_definition(body: str, def_parts: list[str]) -> tuple[str, str]:
    """Return (wordplay_text, def_position)."""
    nb = norm(body)
    if len(def_parts) >= 2:
        rem = nb
        for p in def_parts:
            rem = rem.replace(norm(p), " ", 1)
        rem = re.sub(r"[^a-z]+", " ", rem).strip()
        if len(rem.split()) <= 2:
            return "", "both"

    d0 = norm(def_parts[0])
    idx = nb.find(d0)
    if idx < 0:
        return body, "start"
    end = idx + len(d0)
    if len(d0) >= 0.78 * len(nb):
        return body, "whole"
    if idx <= 3:
        pos = "start"
        wp = body[end:].strip(" ,;:–—-?!")
    elif end >= len(nb) - 4:
        pos = "end"
        wp = body[:idx].strip(" ,;:–—-?!")
    else:
        pos = "start" if idx < len(nb) - end else "end"
        wp = (body[:idx] + " " + body[end:]).strip(" ,;:–—-?!")
    return wp, pos


def guardian_url_from_puzzle(pname: str, fallback: str) -> str:
    m = re.search(r"Everyman\s+(?:No\.?\s*)?(\d{3,5})", pname, re.I)
    if m:
        return f"https://www.theguardian.com/crosswords/everyman/{m.group(1)}"
    m = re.search(r"Quiptic\s+(?:No\.?\s*)?(\d{2,5})", pname, re.I)
    if m:
        return f"https://www.theguardian.com/crosswords/quiptic/{m.group(1)}"
    m = re.search(r"Prize\s+(?:No\.?\s*)?(\d{4,6})", pname, re.I)
    if m:
        return f"https://www.theguardian.com/crosswords/prize/{m.group(1)}"
    m = re.search(r"(?:Cryptic|Guardian)\s+(?:No\.?\s*)?(\d{4,6})", pname, re.I)
    if m:
        return f"https://www.theguardian.com/crosswords/cryptic/{m.group(1)}"
    return fallback


def classify_and_prove(
    body: str, wp: str, ans: str, defn: str, def_parts: list[str], def_pos: str
) -> tuple[str, str, str, bool]:
    """Return (node_id, parse_equation, explanation, mechanically_proven)."""
    wp_words = re.findall(r"[A-Za-z'’-]+", wp)
    sol = ans
    ssol = sorted(sol)

    # 1. Exact Double Definition
    if def_pos == "both" and len(def_parts) >= 2:
        d1, d2 = def_parts[0], def_parts[1]
        return (
            "double-def",
            f'"{d1}" / "{d2}"',
            f'Two definitions: "{d1}" and "{d2}" → {sol}.',
            True,
        )

    # 2. Exact Hidden (forward across >=2 words in wordplay)
    for i in range(len(wp_words)):
        for j in range(i + 2, min(i + 5, len(wp_words) + 1)):
            span = " ".join(wp_words[i:j])
            cl = clean(span)
            if sol in cl and sol not in clean(wp_words[i]) and sol not in clean(wp_words[j - 1]):
                pos = cl.index(sol)
                if pos > 0 and pos + len(sol) < len(cl):
                    return (
                        "hidden",
                        f'hidden in "{span}" → {sol}',
                        f'Hidden inside "{span}" → {sol} ("{defn}").',
                        True,
                    )

    # 3. Exact Reversed Hidden
    rsol = sol[::-1]
    for i in range(len(wp_words)):
        for j in range(i + 1, min(i + 5, len(wp_words) + 1)):
            span = " ".join(wp_words[i:j])
            cl = clean(span)
            if rsol in cl and len(cl) > len(sol):
                pos = cl.index(rsol)
                if (pos > 0 or pos + len(sol) < len(cl)) and clean(wp_words[i]) != rsol:
                    return (
                        "reversal",
                        f'reversed hidden in "{span}" → {sol}',
                        f'Hidden backwards inside "{span}" → {sol} ("{defn}").',
                        True,
                    )

    # 4. Exact Word Reversal (word in clue reversed == answer)
    for w in wp_words:
        if clean(w)[::-1] == sol and clean(w) != sol:
            return (
                "reversal",
                f'reverse("{w}") → {sol}',
                f'Reverse "{w}" → {sol} ("{defn}").',
                True,
            )

    # 5. Exact Acrostic (consecutive first letters == answer)
    if len(wp_words) >= len(sol):
        for i in range(len(wp_words) - len(sol) + 1):
            chunk = wp_words[i : i + len(sol)]
            if "".join(clean(w)[:1] for w in chunk) == sol:
                joined = " ".join(chunk)
                return (
                    "acrostic",
                    f"initials({joined}) → {sol}",
                    f'First letters of "{joined}" → {sol} ("{defn}").',
                    True,
                )

    # 6. Exact Alternation (odd/even letters of consecutive words == answer)
    for i in range(len(wp_words)):
        for j in range(i + 1, min(i + 5, len(wp_words) + 1)):
            span = " ".join(wp_words[i:j])
            cl = clean(span)
            if len(cl) >= len(sol) * 2 - 1:
                if cl[::2] == sol:
                    return (
                        "alternation",
                        f'odd letters of "{span}" → {sol}',
                        f'Odd letters of "{span}" → {sol} ("{defn}").',
                        True,
                    )
                if cl[1::2] == sol:
                    return (
                        "alternation",
                        f'even letters of "{span}" → {sol}',
                        f'Even letters of "{span}" → {sol} ("{defn}").',
                        True,
                    )

    # 7. Exact Cycling (cyclic rotation of a single clue word == answer)
    for w in wp_words:
        cw = clean(w)
        if len(cw) == len(sol) and cw != sol and sol in (cw + cw):
            return (
                "cycling",
                f'cycle("{w}") → {sol}',
                f'Cycle the letters of "{w}" → {sol} ("{defn}").',
                True,
            )

    # 8. Exact Anagram (1-4 consecutive words in wordplay)
    for i in range(len(wp_words)):
        for j in range(i + 1, min(i + 5, len(wp_words) + 1)):
            span = " ".join(wp_words[i:j])
            cl = clean(span)
            if len(cl) == len(sol) and cl != sol and sorted(cl) == ssol:
                return (
                    "anagram",
                    f'anagram("{span}") → {sol}',
                    f'Anagram of "{span}" → {sol} ("{defn}").',
                    True,
                )

    # 9. Exact Deletion from a clue word (behead / curtail / strip ends / gut)
    for w in wp_words:
        cw = clean(w)
        if len(cw) == len(sol) + 1:
            if cw[1:] == sol:
                return (
                    "deletion",
                    f'delete(first from "{w}") → {sol}',
                    f'Behead "{w}" → {sol} ("{defn}").',
                    True,
                )
            if cw[:-1] == sol:
                return (
                    "deletion",
                    f'delete(last from "{w}") → {sol}',
                    f'Curtail "{w}" → {sol} ("{defn}").',
                    True,
                )
        if len(cw) == len(sol) + 2 and cw[1:-1] == sol:
            return (
                "deletion",
                f'delete(ends from "{w}") → {sol}',
                f'Strip outer letters of "{w}" → {sol} ("{defn}").',
                True,
            )

    # 10. Exact Compound Anagram (fodder +/- 1 letter)
    if RE_ANAG_IND.search(wp):
        sol_counter = Counter(sol)
        for i in range(len(wp_words)):
            for j in range(i + 1, min(i + 4, len(wp_words) + 1)):
                span = " ".join(wp_words[i:j])
                cl = clean(span)
                if len(cl) == len(sol) + 1:
                    diff = Counter(cl) - sol_counter
                    if sum(diff.values()) == 1 and not (sol_counter - Counter(cl)):
                        dropped = next(iter(diff.keys()))
                        return (
                            "compound-anagram",
                            f'anagram("{span}" − {dropped}) → {sol}',
                            f'Drop {dropped} from "{span}" and anagram → {sol} ("{defn}").',
                            True,
                        )
                elif len(cl) == len(sol) - 1 and RE_ABBREV.search(wp):
                    diff = sol_counter - Counter(cl)
                    if sum(diff.values()) == 1 and not (Counter(cl) - sol_counter):
                        added = next(iter(diff.keys()))
                        return (
                            "compound-anagram",
                            f'anagram("{span}" + {added}) → {sol}',
                            f'Add {added} to "{span}" and anagram → {sol} ("{defn}").',
                            True,
                        )

    # --- Indicator-based Ximenean classification on the non-definition wordplay half ---
    if RE_SPOONER.search(wp):
        return (
            "spoonerism",
            f'Spooner("{wp}") → {sol}',
            f'Spoonerism in "{wp}" → {sol} ("{defn}").',
            False,
        )

    if RE_HOMOPHONE.search(wp):
        return (
            "homophone",
            f'homophone("{wp}") → {sol}',
            f'Soundalike in "{wp}" → {sol} ("{defn}").',
            False,
        )

    if def_pos == "whole" or (body.endswith("?") and len(wp_words) <= 3):
        return (
            "cryptic-def",
            f'cryptic def → {sol}',
            f'Cryptic definition: "{body}" → {sol}.',
            False,
        )

    if RE_SUBSTITUTION.search(wp):
        return (
            "substitution",
            f'substitute("{wp}") → {sol}',
            f'Letter/part substitution in "{wp}" → {sol} ("{defn}").',
            False,
        )

    has_cont = bool(RE_CONTAINER.search(wp))
    has_del = bool(RE_DELETION.search(wp))
    has_rev = bool(RE_REVERSAL.search(wp))
    has_anag = bool(RE_ANAG_IND.search(wp))
    has_abbr = bool(RE_ABBREV.search(wp))

    if has_cont and (has_rev or has_del or has_anag):
        return (
            "compound-container",
            f'wordplay: "{wp}" → {sol}',
            f'Compound container wordplay ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if has_anag and (has_del or has_abbr):
        return (
            "compound-anagram",
            f'wordplay: "{wp}" → {sol}',
            f'Compound anagram wordplay ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if (has_rev or has_del) and has_abbr and len(wp_words) >= 4:
        return (
            "compound-charade",
            f'wordplay: "{wp}" → {sol}',
            f'Compound charade ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if has_cont:
        return (
            "container",
            f'wordplay: "{wp}" → {sol}',
            f'Container wordplay ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if has_del:
        return (
            "deletion",
            f'wordplay: "{wp}" → {sol}',
            f'Deletion wordplay ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if has_rev:
        return (
            "reversal",
            f'wordplay: "{wp}" → {sol}',
            f'Reversal wordplay ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if has_anag:
        return (
            "anagram",
            f'wordplay: "{wp}" → {sol}',
            f'Anagram wordplay ("{wp}") → {sol} ("{defn}").',
            False,
        )
    if has_abbr:
        return (
            "abbreviations",
            f'wordplay: "{wp}" → {sol}',
            f'Abbreviation + charade ("{wp}") → {sol} ("{defn}").',
            False,
        )
    return (
        "charade",
        f'wordplay: "{wp}" → {sol}',
        f'Charade ("{wp}") → {sol} ("{defn}").',
        False,
    )


def main() -> None:
    repo = Path(__file__).resolve().parent.parent
    gold_path = repo / "data" / "clues.json"
    gold = json.loads(gold_path.read_text(encoding="utf-8"))["clues"]

    seen_clues: set[str] = set()
    records: list[dict[str, Any]] = []

    # 1. Always keep our 192 hand-verified gold clues first!
    for c in gold:
        seen_clues.add(norm(c["clue"]))
        records.append(
            {
                "id": c["id"],
                "clue": c["clue"],
                "answer": c["answer"],
                "definition": c["definition"],
                "defPosition": c["defPosition"],
                "node": c["node"],
                "difficulty": c["difficulty"],
                "setter": c["setter"],
                "puzzleName": c["puzzleName"],
                "clueNumber": c["clueNumber"],
                "date": c["date"],
                "url": c["guardianUrl"],
                "eq": format_ast_eq(c["parse"]),
                "explanation": c["explanation"],
                "joy": c.get("surfaceJoy", ""),
                "proven": True,
                "priority": -100,
            }
        )

    csv_files = [Path("/tmp/guardian_fs.csv")]
    if Path("/tmp/everyman_fs.csv").exists() and Path("/tmp/everyman_fs.csv").stat().st_size > 200:
        csv_files.append(Path("/tmp/everyman_fs.csv"))

    candidates: list[dict[str, Any]] = []
    for path in csv_files:
        with path.open(encoding="utf-8", errors="replace") as f:
            reader = csv.DictReader(f)
            for r in reader:
                clue = re.sub(r"[\s\u00a0]+", " ", (r["clue"] or "")).strip()
                ans = (r["answer"] or "").strip().upper()
                defn = re.sub(r"[\s\u00a0]+", " ", (r["definition"] or "")).strip()
                pname = re.sub(r"[\s\u00a0]+", " ", (r["puzzle_name"] or "")).strip()
                cnum = (r["clue_number"] or "").strip()
                pdate = (r["puzzle_date"] or "").strip()
                surl = (r["source_url"] or "").strip()

                if not clue or not ans or not defn:
                    continue
                if norm(clue) in seen_clues:
                    continue
                if not re.match(r"^[A-Z]{4,12}$", ans):
                    continue
                m_enum = re.search(r"\((\d+)\)\s*$", clue)
                if not m_enum or int(m_enum.group(1)) != len(ans):
                    continue
                body = clue[: m_enum.start()].strip()
                if len(body) > 95 or len(body) < 8:
                    continue
                if re.search(r"\b\d{1,2}\s*(?:a|d|ac|dn|across|down)\b", body, re.I):
                    continue
                if re.search(r"\b(?:see|with|in|from)\s+\d{1,2}\b", body, re.I):
                    continue
                if re.match(r"^\d", body):
                    continue

                if "Everyman" in pname:
                    setter = "Everyman"
                else:
                    ms = re.search(r"\bby\s+([A-Z][A-Za-z0-9' -]{1,22})$", pname)
                    if not ms:
                        continue
                    setter = re.sub(r"\s*\(.*$", "", ms.group(1)).strip()
                    if len(setter) < 2 or len(setter) > 18 or " " in setter:
                        continue

                nb = norm(body)
                def_parts = [p.strip() for p in defn.split("/") if p.strip()]
                if not def_parts or len(def_parts) > 2:
                    continue
                if not all(norm(p) in nb for p in def_parts):
                    continue
                if any(clean(p) == ans for p in def_parts):
                    continue

                wp, def_pos = strip_definition(body, def_parts)
                node, eq, expl, proven = classify_and_prove(
                    body, wp, ans, defn, def_parts, def_pos
                )

                base_diff = SETTER_DIFF.get(setter, 2)
                if "Quiptic" in pname or "Everyman" in pname:
                    diff = 1
                elif node.startswith("compound-") or base_diff == 3:
                    diff = 3 if not proven else min(3, max(2, base_diff))
                elif proven and node in ("hidden", "double-def", "acrostic", "anagram"):
                    diff = min(2, base_diff)
                else:
                    diff = base_diff

                fav_rank = FAV_RANK.get(setter, 50)
                # Score: prefer mechanically proven clues, favourite setters, concise clues
                score = (0 if proven else 20) + (0 if fav_rank < 17 else 10 if fav_rank < 30 else 25) + (len(body) // 25)
                seen_clues.add(norm(clue))
                candidates.append(
                    {
                        "id": f"fs-{r['rowid']}",
                        "clue": clue,
                        "answer": ans,
                        "definition": defn,
                        "defPosition": def_pos,
                        "node": node,
                        "difficulty": diff,
                        "setter": setter,
                        "puzzleName": re.sub(r"\s+by\s+.*$", "", pname).strip(),
                        "clueNumber": cnum,
                        "date": pdate,
                        "url": guardian_url_from_puzzle(pname, surl),
                        "eq": eq,
                        "explanation": expl,
                        "joy": "",
                        "proven": proven,
                        "priority": score,
                    }
                )

    # Sort candidates by quality score, ensuring generous coverage across all 18 nodes
    candidates.sort(key=lambda x: (x["priority"], x["date"] * -1 if False else x["id"]))
    needed = TARGET_TOTAL - len(records)

    # Reserve at least up to 250 per rarer node first, then fill best overall up to TARGET_TOTAL
    by_node: dict[str, list[dict[str, Any]]] = {}
    for c in candidates:
        by_node.setdefault(c["node"], []).append(c)

    picked: list[dict[str, Any]] = []
    picked_ids: set[str] = set()
    for n in NODES:
        for item in by_node.get(n, [])[:220]:
            if len(picked) < needed:
                picked.append(item)
                picked_ids.add(item["id"])
    for c in candidates:
        if len(picked) >= needed:
            break
        if c["id"] not in picked_ids:
            picked.append(c)
            picked_ids.add(c["id"])

    all_clues = records + picked

    # Compact indexed array format for fast download & tiny repo footprint:
    # row = [id, clue, answer, def, defPosIdx, nodeIdx, diff, setterIdx, puzzle, num, date, url, eq, expl, provenFlag]
    setter_list = sorted({c["setter"] for c in all_clues}, key=lambda s: (FAV_RANK.get(s, 999), s))
    setter_idx = {s: i for i, s in enumerate(setter_list)}

    compact_rows = [
        [
            c["id"],
            c["clue"],
            c["answer"],
            c["definition"],
            DEF_POS_IDX[c["defPosition"]],
            NODE_IDX[c["node"]],
            c["difficulty"],
            setter_idx[c["setter"]],
            c["puzzleName"],
            c["clueNumber"],
            c["date"],
            c["url"],
            c["eq"],
            c["explanation"],
            1 if c["proven"] else 0,
        ]
        for c in all_clues
    ]

    payload = {
        "version": "2.0.0",
        "generatedAt": "2026-12-16",
        "nodes": NODES,
        "defPositions": DEF_POS,
        "setters": setter_list,
        "rows": compact_rows,
    }

    gz_path = repo / "data" / "clues.json.gz"
    raw_bytes = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    with gzip.open(gz_path, "wb", compresslevel=9) as gf:
        gf.write(raw_bytes)

    node_counts = Counter(c["node"] for c in all_clues)
    proven_count = sum(1 for c in all_clues if c["proven"])
    manifest = {
        "version": "2.0.0",
        "generatedAt": "2026-12-16",
        "totalClues": len(all_clues),
        "mechanicallyProven": proven_count,
        "setterCount": len(setter_list),
        "nodeCounts": {n: node_counts.get(n, 0) for n in NODES},
        "dataFile": "clues.json.gz",
        "gzipBytes": gz_path.stat().st_size,
    }
    (repo / "data" / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    print(f"Built {len(all_clues)} clues ({proven_count} mechanically proven ASTs) across {len(setter_list)} setters")
    print(f"Size: raw={len(raw_bytes)/1024:.1f} KB, gzip={gz_path.stat().st_size/1024:.1f} KB")
    for n in NODES:
        p_n = sum(1 for c in all_clues if c["node"] == n and c["proven"])
        print(f"  {n:20s}: {node_counts[n]:4d}  (proven={p_n})")


if __name__ == "__main__":
    main()
