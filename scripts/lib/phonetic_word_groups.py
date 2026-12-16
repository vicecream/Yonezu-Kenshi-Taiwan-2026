"""Map measured pronunciation tokens to existing original-text reading units.

Only shared token/unit boundaries are kept. No token is split and no timestamp
is interpolated, clamped or assigned to an unmeasured sub-word.
"""
import unicodedata


def plain(text):
    return "".join(char for char in unicodedata.normalize("NFKC", text)
                   if not char.isspace() and unicodedata.category(char)[0] not in "PZ")


def pronunciation_job(text, units):
    parts, mapped = [], []
    source_cursor = reading_cursor = 0
    for unit in units:
        start = text.find(unit["text"], source_cursor)
        reading = unit["reading"]
        if start < 0 or not plain(reading):
            raise ValueError("Original reading units are incomplete")
        gap = text[source_cursor:start]
        if plain(gap):
            raise ValueError("Reading units omit original text")
        parts.extend([gap, reading])
        end = reading_cursor + len(plain(reading))
        mapped.append({"text": unit["text"], "reading": reading,
                       "from": reading_cursor, "to": end,
                       "source_start": start, "source_end": start + len(unit["text"])})
        source_cursor = start + len(unit["text"])
        reading_cursor = end
    if not mapped or plain(text[source_cursor:]):
        raise ValueError("Reading units omit original suffix")
    parts.append(text[source_cursor:])
    return "".join(parts), mapped


def original_groups(text, pronunciation, units, words):
    if plain("".join(word["text"] for word in words)) != plain(pronunciation):
        raise ValueError("Model did not cover the complete pronunciation text")
    tokens, cursor = [], 0
    for word in words:
        length = len(plain(word["text"]))
        if length:
            tokens.append({**word, "from": cursor, "to": cursor + length})
            cursor += length
    boundaries = {token["to"] for token in tokens}
    ends = [unit["to"] for unit in units if unit["to"] in boundaries]
    if not ends or ends[-1] != units[-1]["to"]:
        raise ValueError("No complete shared reading/token boundary")
    groups, begin = [], 0
    for end in ends:
        members = [unit for unit in units if unit["from"] >= begin and unit["to"] <= end]
        hits = [token for token in tokens if token["from"] >= begin and token["to"] <= end]
        if not members or not hits:
            raise ValueError("Unmeasured original-text group")
        groups.append({"text": text[members[0]["source_start"]:members[-1]["source_end"]],
                       "start": min(token["start"] for token in hits),
                       "end": max(token["end"] for token in hits),
                       "score": round(sum(token["score"] for token in hits) / len(hits), 4)})
        begin = end
    return groups
