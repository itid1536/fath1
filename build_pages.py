# يحوّل ملف PDF لمصحف المدينة (مجمع الملك فهد) إلى 604 صورة WebP يقرؤها التطبيق.
import glob, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont

cfg = json.load(open("mushaf-config.json", encoding="utf-8"))
URL, FIRST = cfg["pdf_url"], int(cfg["first_page_index"])
W, Q, CONFIRMED = int(cfg["width"]), int(cfg["quality"]), bool(cfg.get("confirmed"))
OUT, WORK, CHECK = "www/pages", "work", "out"
for d in (OUT, WORK, CHECK):
    os.makedirs(d, exist_ok=True)

if len(glob.glob(f"{OUT}/*.webp")) == 604:
    print("صفحات المصحف جاهزة من الذاكرة المؤقتة، لا حاجة لإعادة التحويل.")
    sys.exit(0)

pdf = os.path.join(WORK, "mushaf.pdf")
if not (os.path.exists(pdf) and os.path.getsize(pdf) > 1_000_000):
    print("تنزيل ملف المصحف…")
    if URL.startswith("file://") or os.path.exists(URL):
        shutil.copy(URL.replace("file://", ""), pdf)
    else:
        subprocess.run(["curl", "-fL", "--retry", "5", "--retry-delay", "5", "-o", pdf, URL], check=True)
info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True, check=True).stdout
n = int([l for l in info.splitlines() if l.startswith("Pages:")][0].split()[1])
print(f"عدد صفحات الملف: {n}")

# ---------- ورقة فحص: أوائل الصفحات وأواخرها مع أرقامها داخل الملف ----------
def render(a, b, width, prefix):
    subprocess.run(["pdftoppm", "-f", str(a), "-l", str(b), "-scale-to-x", str(width), "-scale-to-y", "-1",
                    "-png", pdf, prefix], check=True)

first_idx = list(range(1, min(16, n) + 1))
last_idx = list(range(max(17, n - 11), n + 1))
for tag, idx in (("a", first_idx), ("b", last_idx)):
    if idx:
        render(idx[0], idx[-1], 240, os.path.join(WORK, "chk" + tag))
thumbs = {}
for f in glob.glob(os.path.join(WORK, "chk[ab]-*.png")):
    thumbs[int(f.rsplit("-", 1)[1].split(".")[0])] = Image.open(f).convert("RGB")
try:
    font = ImageFont.load_default(size=30)
except TypeError:
    font = ImageFont.load_default()
idxs = sorted(thumbs)
cols, cw = 8, 240
ch = max(t.size[1] for t in thumbs.values())
rows = (len(idxs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (cw + 8), rows * (ch + 8)), (60, 60, 60))
d = ImageDraw.Draw(sheet)
for k, i in enumerate(idxs):
    x, y = (k % cols) * (cw + 8), (k // cols) * (ch + 8)
    sheet.paste(thumbs[i], (x, y))
    d.rectangle([x, y, x + 78, y + 40], fill=(200, 30, 30))
    d.text((x + 6, y + 4), str(i), fill=(255, 255, 255), font=font)
sheet.save(os.path.join(CHECK, "mushaf-check.png"))
print("تم إنشاء ورقة الفحص: out/mushaf-check.png")

if not CONFIRMED:
    print("\n=== توقّف مقصود ===")
    print("افتح ملف Mushaf-Check (من قسم Artifacts أسفل صفحة هذه العملية) وابحث عن صفحة سورة الفاتحة،")
    print("ثم غيّر first_page_index في mushaf-config.json إلى رقمها، وغيّر confirmed إلى true.")
    sys.exit(2)

if FIRST + 603 > n:
    print(f"خطأ: first_page_index={FIRST} يتجاوز عدد صفحات الملف ({n}).")
    sys.exit(1)

# ---------- التحويل ----------
def conv(p):
    idx = FIRST + p - 1
    root = os.path.join(WORK, f"p{p:03d}")
    subprocess.run(["pdftoppm", "-f", str(idx), "-l", str(idx), "-scale-to-x", str(W), "-scale-to-y", "-1",
                    "-png", "-singlefile", pdf, root], check=True)
    Image.open(root + ".png").convert("RGB").save(f"{OUT}/{p:03d}.webp", "WEBP", quality=Q, method=6)
    os.remove(root + ".png")

with ThreadPoolExecutor(max_workers=os.cpu_count() or 2) as ex:
    list(ex.map(conv, range(1, 605)))
total = sum(os.path.getsize(f) for f in glob.glob(f"{OUT}/*.webp"))
print(f"تم تحويل 604 صفحة. الحجم الإجمالي: {total / 1e6:.1f} ميغابايت")
