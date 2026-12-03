"""Stories, one file per reviewed year (reviewed/YEAR.json on the site): what a star of the Telescope or a row of a
thread opens (work/story.js).

The file is the year's reviewed data as the site build makes it (the same shape as one year of data.json), with two
things added from the reviews:
  - on each printing, the scan check's grade of its transcription ('check': faithful, minor_errors or major_problem;
    absent where no grade is on record, as for the first two readings of 1797) and, where the grade is not faithful,
    the misreadings the check listed ('errors');
  - on each piece that a thread tells, the day its text is dated ('origin': the date and the words for it), from the
    threads' ledger (work/stories.json).
Used by work/build_pulse_explorer.py."""
import glob
import json
from pathlib import Path

GRADES = ('faithful', 'minor_errors', 'major_problem')


def checks(year, root):
    """legacy id -> the scan verdict of a reviewed year. Batches, hand boxes, later rounds and rechecks are read in
    the order of their paths, and a later file's fields win, exactly as work/archive_errata.py reads them, so the site
    and the errata say the same of every printing."""
    base = Path(root) / f'outputs/story_discovery_{year}'
    v = {}
    for f in sorted(glob.glob(str(base / 'scan_verdicts/*.json')) + glob.glob(str(base / '*/scan_verdicts/*.json'))):
        d = json.loads(Path(f).read_text(encoding='utf8'))
        for r in (d if isinstance(d, list) else d.get('verdicts', d.get('items', []))):
            if isinstance(r, dict) and 'id' in r:
                v[r['id']] = {**v.get(r['id'], {}), **r}
    return v


def year_file(data, verdicts, origins=None):
    """One reviewed year for the story view: its data, each printing with its check, each told piece with its origin."""
    origins = origins or {}
    observations = []
    for o in data['observations']:
        v = verdicts.get(o['legacy_id'], {})
        extra = {}
        if v.get('transcription') in GRADES:
            extra['check'] = v['transcription']
            if v['transcription'] != 'faithful' and v.get('transcription_errors'):
                extra['errors'] = v['transcription_errors']
        observations.append({**o, **extra})
    groups = [{**g, **({'origin': origins[g['id']]} if g['id'] in origins else {})} for g in data['groups']]
    return {**data, 'groups': groups, 'observations': observations}
