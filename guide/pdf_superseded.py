"""
F.O.C.U.S.(c) - keep only the newest PDF of each kind in the project folder | Jachbit 2026

After a generator writes a new timestamped PDF (e.g. FOCUS_Reversal_CheatSheet_20261127_131241.pdf),
retire_older(out) moves every OLDER PDF with the same name (only the timestamp differs) into the
"superceded PDF" folder next to it. Nothing is deleted or overwritten; a file already in that
folder under the same name gets a numbered copy instead. A copy that is open in a PDF viewer (Windows locks
it) is left in place with a note and moved on the next run - never copied half-way.
"""
import os
import re

FOLDER = "superceded PDF"
_TS = re.compile(r"^(?P<base>.+)_\d{8}_\d{6}\.pdf$", re.IGNORECASE)


def retire_older(out_path):
    """Move the older timestamped copies of out_path's PDF into 'superceded PDF'. Returns the moved names."""
    here, name = os.path.split(os.path.abspath(out_path))
    m = _TS.match(name)
    if not m:
        return []
    base = m.group("base")
    dest = os.path.join(here, FOLDER)
    moved, locked = [], []
    for f in os.listdir(here):
        fm = _TS.match(f)
        if not fm or fm.group("base") != base or f == name:
            continue
        os.makedirs(dest, exist_ok=True)
        target = os.path.join(dest, f)
        n = 1
        while os.path.exists(target):
            stem, ext = os.path.splitext(f)
            target = os.path.join(dest, f"{stem}_{n}{ext}")
            n += 1
        src = os.path.join(here, f)
        try:
            os.replace(src, target)          # same folder tree = a rename: all or nothing, never a half-made copy
        except PermissionError:
            # open in a PDF viewer (Windows locks it): leave it where it is - the next run moves it
            locked.append(f)
            continue
        moved.append(f)
    if moved:
        print(f"  moved {len(moved)} older copy(ies) to '{FOLDER}': " + ", ".join(sorted(moved)))
    if locked:
        print(f"  left {len(locked)} older copy(ies) in place - open in a PDF viewer, moved next time: " + ", ".join(sorted(locked)))
    return moved
