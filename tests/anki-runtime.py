"""Validate TEST TSV with installed Anki libraries, never the GUI/user profile."""

import csv
import hashlib
import html
import json
import os
import re
import sys
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path

from anki.buildinfo import buildhash, version
from anki.collection import Collection, CsvMetadata, Delimiter, ImportCsvRequest
from anki.scheduler.v3 import CardAnswer


class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("style", "script"):
            self.hidden += 1

    def handle_endtag(self, tag):
        if tag in ("style", "script"):
            self.hidden -= 1

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def visible_text(value):
    parser = VisibleText()
    parser.feed(value)
    return "".join(parser.parts).strip()


def main():
    root = Path(os.environ["TOEIC_ANKI_TEST_ROOT"]).resolve()
    assert re.fullmatch(r"/tmp/toeic-anki\.[a-zA-Z0-9]{8}", str(root))
    assert root.stat().st_mode & 0o077 == 0
    for name, directory in (("XDG_CONFIG_HOME", "config"), ("XDG_DATA_HOME", "data"), ("XDG_CACHE_HOME", "cache")):
        assert Path(os.environ[name]).resolve() == root / directory
    assert not os.environ.get("DISPLAY") and not os.environ.get("WAYLAND_DISPLAY")
    release_path, tsv_path = (Path(arg).resolve() for arg in sys.argv[1:])
    assert release_path.is_relative_to(root) and tsv_path.is_relative_to(root)
    release = json.loads(release_path.read_text(encoding="utf-8"))
    assert len(release["lessons"]) == 10
    assert all(lesson["title"] == "TEST " + lesson["id"] for lesson in release["lessons"])
    assert all(row["author"] == "TEST author" and row["reviewer"] == "TEST reviewer" for row in release["approvals"])
    with tsv_path.open(encoding="utf-8", newline="") as file:
        rows = list(csv.reader(file, delimiter="\t"))
    assert len(rows) == 100 and all(len(row) == 9 for row in rows)
    assert len({row[0] for row in rows}) == 100
    assert all(re.fullmatch(r"tsl12-\d{4}", row[0]) for row in rows)
    expected = {row[0]: row for row in rows}
    fields = ["ID", "Từ", "Từ loại", "Nghĩa Việt", "Cụm từ", "Ví dụ", "Dịch ví dụ", "Nguồn", "Phiên bản"]
    checks = ["private TEST collection and 100 unique nine-column UTF-8 rows"]
    imports = []
    profile = root / "profile" / "TEST"
    profile.mkdir(parents=True, mode=0o700)
    collection_path = profile / "collection.anki2"
    collection = Collection(str(collection_path))
    try:
        assert collection.note_count() == 0 and collection.card_count() == 0
        model = collection.models.new("Chạm Từ Part 5 TEST")
        for field in fields:
            collection.models.add_field(model, collection.models.new_field(field))
        template = collection.models.new_template("TEST")
        template["qfmt"] = "{{Từ}}"
        template["afmt"] = "{{FrontSide}}<hr id=answer>{{Từ loại}} · {{Nghĩa Việt}}<br>{{Cụm từ}}<br>{{Ví dụ}}<br>{{Dịch ví dụ}}<br><small>{{Nguồn}} · {{Phiên bản}}</small>"
        collection.models.add_template(model, template)
        model_id = collection.models.add_dict(model).id
        deck_id = collection.decks.id("Chạm Từ TEST")

        def import_file(path, label, counts):
            metadata = collection.get_csv_metadata(str(path), delimiter=Delimiter.TAB)
            # These are optional/oneof fields: setting zero would select column zero.
            for field in ("guid_column", "tags_column", "deck_column", "notetype_column"):
                metadata.ClearField(field)
            metadata.global_notetype.id = model_id
            metadata.global_notetype.field_columns[:] = range(1, 10)
            metadata.deck_id = deck_id
            metadata.is_html = False
            metadata.force_is_html = True
            metadata.dupe_resolution = CsvMetadata.UPDATE
            metadata.match_scope = CsvMetadata.NOTETYPE
            result = collection.import_csv(ImportCsvRequest(path=str(path), metadata=metadata))
            log = result.log
            # Anki logs CSV updates by first-field match separately from GUID updates.
            summary = {"stage": label, "new": len(log.new), "updated": len(log.updated) + len(log.first_field_match), "first_field_match": len(log.first_field_match), "duplicate": len(log.duplicate), "found": log.found_notes}
            assert (summary["new"], summary["updated"], summary["duplicate"]) == counts, summary
            assert log.found_notes == 100
            assert not any(len(getattr(log, name)) for name in ("conflicting", "missing_notetype", "missing_deck", "empty_first_field"))
            imports.append(summary)

        def snapshot_notes():
            return {nid: [html.unescape(value) for value in collection.get_note(nid).fields] for nid in collection.find_notes("")}

        def snapshot_cards():
            return collection.db.all("SELECT * FROM cards ORDER BY id")

        def snapshot_history():
            return collection.db.all("SELECT * FROM revlog ORDER BY id")

        import_file(tsv_path, "first", (100, 0, 0))
        assert collection.note_count() == 100 and collection.card_count() == 100
        before_notes = snapshot_notes()
        assert {values[0]: values for values in before_notes.values()} == expected
        checks.append("100 notes / 100 cards; all nine fields round-trip through native importer")
        assert "résumé" in [values[1] for values in before_notes.values()]
        assert all("Thử nghiệm" in values[3] and "Ví dụ kiểm thử." == values[6] for values in before_notes.values())
        checks.append("résumé and Vietnamese accents preserved")
        source = release["source"]
        adapted = 0
        for lesson in release["lessons"]:
            for card in lesson["cards"]:
                credits = [source["tsl12"]]
                if "scenewords" in card["sourceIds"]:
                    credits.append(source["scenewords"])
                    adapted += 1
                credits.extend([source["changes"], source["license"]])
                assert expected[card["id"]][7] == " • ".join(credits)
                assert expected[card["id"]][8] == str(lesson["version"])
        assert adapted == 80
        checks.append("100 attribution/version fields; 80 Scenewords attributions")
        for cid in collection.find_cards(""):
            card = collection.get_card(cid)
            values = before_notes[card.nid]
            front, back = card.question(), card.answer()
            assert visible_text(front) == values[1] and values[0] not in front
            assert values[3] in visible_text(back) and values[7] in visible_text(back)
        checks.append("Anki backend renders all 100 fronts/backs; word on front and credit on back")

        collection.decks.select(deck_id)
        queued = collection.sched.get_queued_cards().cards[0]
        card = collection.get_card(queued.card.id)
        card.start_timer()
        collection.sched.answer_card(collection.sched.build_answer(card=card, states=queued.states, rating=CardAnswer.EASY))
        card = collection.get_card(card.id)
        assert card.reps == 1 and card.type == 2 and card.ivl > 0
        scheduled_nid, scheduled_id = card.nid, before_notes[card.nid][0]
        cards_after_review = snapshot_cards()
        history_after_review = snapshot_history()
        assert len(history_after_review) == 1 and history_after_review[0][1] == card.id
        checks.append("native scheduler EASY answer creates review state and one real revlog row")
        schedule = {"card_id": card.id, "note_id": card.nid, "stable_id": scheduled_id, "reps": card.reps, "type": card.type, "queue": card.queue, "interval_days": card.ivl, "due": card.due}

        import_file(tsv_path, "unchanged", (0, 0, 100))
        assert collection.note_count() == 100 and collection.card_count() == 100
        assert snapshot_notes() == before_notes
        checks.append("same TSV reimport: zero new/updated, 100 duplicates, stable IDs/fields")
        assert snapshot_cards() == cards_after_review and snapshot_history() == history_after_review
        checks.append("all card state and exact review history unchanged after duplicate import")

        updated_rows = [row.copy() for row in reversed(rows)]
        new_meaning = "TEST đã cập nhật: nghĩa Việt của " + scheduled_id + " — résumé & <kiểm thử>"
        for row in updated_rows:
            if row[0] == scheduled_id:
                row[3] = new_meaning
        updated_path = root / "test-one-meaning-updated.tsv"
        with updated_path.open("w", encoding="utf-8", newline="") as file:
            csv.writer(file, delimiter="\t", lineterminator="\n").writerows(updated_rows)
        import_file(updated_path, "one-meaning-updated-and-row-order-reversed", (0, 1, 99))
        after_notes = snapshot_notes()
        assert after_notes.keys() == before_notes.keys()
        changed = [nid for nid in after_notes if after_notes[nid] != before_notes[nid]]
        assert changed == [scheduled_nid]
        expected_updated = before_notes[scheduled_nid].copy()
        expected_updated[3] = new_meaning
        assert after_notes[scheduled_nid] == expected_updated
        checks.append("reversed-row import matches first-field ID and updates only one meaning on one note")
        assert collection.note_count() == 100 and collection.card_count() == 100
        assert snapshot_cards() == cards_after_review and snapshot_history() == history_after_review
        checks.append("100 notes/cards and exact schedule/revlog preserved after meaning update")
        assert new_meaning in visible_text(collection.get_card(card.id).answer())
        checks.append("updated Vietnamese/HTML-special text renders as plain field text")
    finally:
        collection.close()

    collection = Collection(str(collection_path))
    try:
        assert collection.note_count() == 100 and collection.card_count() == 100
        assert snapshot_notes() == after_notes
        assert snapshot_cards() == cards_after_review and snapshot_history() == history_after_review
        checks.append("close/reopen preserves note IDs, updated meaning, schedule and review history")
    finally:
        collection.close()
    report = {
        "scope": "native installed Anki libraries; synthetic TEST content; no GUI, user profile, sync or release approval",
        "completed_at": datetime.now().astimezone().isoformat(),
        "anki_version": version, "anki_build": buildhash, "python": sys.version.split()[0],
        "release_sha256": release["sha256"],
        "tsv_sha256": hashlib.sha256(tsv_path.read_bytes()).hexdigest(),
        "notes": 100, "cards": 100, "review_rows": len(history_after_review),
        "scheduled_card": schedule, "imports": imports, "checks": checks,
    }
    (root / "result.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
