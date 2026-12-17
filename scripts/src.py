"""The page's source: template.html with its include lines resolved.
A line that holds only an include marker, in the comment form of the place it sits in
    /*#include src/app.css*/      //#include src/chart.js      <!--#include src/x.html-->
is replaced by that file's text (the file ends with a newline, so the result is the same text as before the split).
`python3 scripts/src.py hash` prints the hash that the browser test approves (assets/approved.txt)."""
import hashlib, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
_INC = re.compile(r"^[ \t]*(?://|/\*|<!--)#include (src/[\w./-]+)[ \t]*(?:\*/|-->)?[ \t]*\n", re.M)

def template():
    t = (root / "template.html").read_text(encoding="utf-8")
    def inc(m):
        s = (root / m.group(1)).read_text(encoding="utf-8")
        assert not _INC.search(s), f"nested include in {m.group(1)}"
        return s if s.endswith("\n") else s + "\n"
    return _INC.sub(inc, t)

def code_hash(t=None):
    return hashlib.sha1((t if t is not None else template()).encode("utf-8")).hexdigest()[:12]

def approved():
    p = root / "assets/approved.txt"
    return p.read_text(encoding="utf-8").strip() if p.exists() else None

if __name__ == "__main__":
    a = sys.argv[1] if len(sys.argv) > 1 else ""
    if a == "hash": print(code_hash())
    elif a == "need-smoke": sys.exit(0 if approved() != code_hash() else 1)      # exit 0 = this code was not browser-tested yet
    else: sys.stdout.write(template())
