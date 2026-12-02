# يحوّل ملفات نص القرآن (صيغة: رقم_السورة|رقم_الآية|النص) إلى ملفات JSON يقرؤها التطبيق.
import json, os, sys

SOURCES = {"hafs": "quran-uthmani.txt", "warsh": "quran-warsh.txt"}

def convert(src):
    rows = {}
    for line in open(src, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        p = line.split("|", 2)
        if len(p) != 3 or not (p[0].isdigit() and p[1].isdigit()):
            continue
        rows.setdefault(int(p[0]), {})[int(p[1])] = p[2].strip()
    if sorted(rows) != list(range(1, 115)):
        sys.exit(f"خطأ: الملف {src} لا يحتوي 114 سورة")
    bis = rows[1][1] if rows[1][1].startswith("بِسْمِ") else None
    out = []
    for s in range(1, 115):
        verses = [rows[s][a] for a in sorted(rows[s])]
        if bis and s not in (1, 9) and verses[0].startswith(bis + " "):
            verses[0] = verses[0][len(bis):].strip()   # البسملة تُعرض كعنوان منفصل
        out.append(verses)
    return out

os.makedirs("www", exist_ok=True)
for name, src in SOURCES.items():
    if os.path.exists(src):
        data = convert(src)
        with open(f"www/quran-{name}.json", "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        print(name, "OK:", sum(len(x) for x in data), "آية")
    else:
        print(name, "غير موجود - تم التخطي")
