"""Conservative mapping checks; no audio or saved review data is written."""
import copy
import sys

sys.dont_write_bytecode = True
from lib.phonetic_word_groups import pronunciation_job, original_groups


def rejects(function, *args):
    try:
        function(*args)
    except ValueError:
        return
    raise AssertionError("Incomplete text must be rejected")


units = [{"text": "山", "reading": "やま"}, {"text": "a", "reading": "a"}]
untouched = copy.deepcopy(units)
pronunciation, mapped = pronunciation_job("山 a", units)
assert pronunciation == "やま a"
tokens = [{"text": "や", "start": 1, "end": 1.2, "score": .8},
          {"text": "ま", "start": 1.2, "end": 1.8, "score": .6},
          {"text": "a", "start": 2, "end": 2.4, "score": .9}]
original_tokens = copy.deepcopy(tokens)
groups = original_groups("山 a", pronunciation, mapped, tokens)
assert groups == [{"text": "山", "start": 1, "end": 1.8, "score": .7},
                  {"text": "a", "start": 2, "end": 2.4, "score": .9}]
assert units == untouched and tokens == original_tokens
pronunciation, mapped = pronunciation_job("AB", [{"text": "A", "reading": "xy"}, {"text": "B", "reading": "z"}])
groups = original_groups("AB", pronunciation, mapped, [{"text": "xyz", "start": 4, "end": 5, "score": .8}])
assert groups == [{"text": "AB", "start": 4, "end": 5, "score": .8}], "Never subdivide an unmeasured model token"
rejects(pronunciation_job, "AB", [{"text": "A", "reading": "a"}])
rejects(pronunciation_job, "AB", [{"text": "B", "reading": "b"}])
rejects(pronunciation_job, "A", [{"text": "A", "reading": ""}])
rejects(original_groups, "AB", pronunciation, mapped, [{"text": "x", "start": 4, "end": 5, "score": .8}])
pronunciation, mapped = pronunciation_job("山山", [{"text": "山", "reading": "やま"}, {"text": "山", "reading": "さん"}])
groups = original_groups("山山", pronunciation, mapped, [{"text": "やま", "start": 1, "end": 2, "score": .9}, {"text": "さん", "start": 2, "end": 3, "score": .9}])
assert len(groups) == 2 and groups[1]["start"] == 2, "Repeated text keeps occurrence order"
pronunciation, mapped = pronunciation_job("A", [{"text": "A", "reading": "x"}])
for start, end in [(7, 7), (0, 20)]:
    group = original_groups("A", pronunciation, mapped, [{"text": "x", "start": start, "end": end, "score": .9}])[0]
    assert (group["start"], group["end"]) == (start, end), "Zero/outside times are not repaired; downstream validation must reject them"
print("PASS pronunciation mapping: source gaps, measured groups, shared boundaries, repeated text, incomplete input rejection, immutability, no interpolation or clamping")
