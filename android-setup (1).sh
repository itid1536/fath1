#!/usr/bin/env bash
# يُشغَّل تلقائيًا أثناء البناء: يضيف صلاحيات الإشعارات ويضع أيقونة التطبيق.
set -e
R=android/app/src/main/res
M=android/app/src/main/AndroidManifest.xml

echo "== الصلاحيات =="
sed -i 's|</manifest>|    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>\n    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>\n    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>\n    <uses-permission android:name="android.permission.USE_EXACT_ALARM"/>\n</manifest>|' "$M"

echo "== الأيقونة =="
test -f icon.png || { echo "ERROR: icon.png غير موجود في المستودع"; exit 1; }
test -f icon-fg.png || { echo "ERROR: icon-fg.png غير موجود في المستودع"; exit 1; }
python3 -c "import PIL" 2>/dev/null || python3 -m pip install --quiet --break-system-packages pillow || python3 -m pip install --quiet --user pillow
python3 - <<'PY'
import glob, os
from PIL import Image

R = "android/app/src/main/res"
full = Image.open("icon.png").convert("RGBA")
fg = Image.open("icon-fg.png").convert("RGBA")
done = 0

# 1) استبدال كل أيقونات المشغّل الموجودة (png أو webp) بنفس أحجامها
for path in sorted(glob.glob(f"{R}/mipmap-*/ic_launcher*.*")):
    name = os.path.basename(path)
    stem, ext = name.rsplit(".", 1)
    ext = ext.lower()
    if ext not in ("png", "webp") or "background" in stem:
        continue
    size = Image.open(path).size
    src = fg if "foreground" in stem else full
    src.resize(size, Image.LANCZOS).save(path, "WEBP" if ext == "webp" else "PNG")
    done += 1
    print("  استُبدلت:", path)

# 2) أيقونة تكيّفية جديدة بمواردَ باسم خاص بنا (لا تتعارض مع القالب)
os.makedirs(f"{R}/drawable-nodpi", exist_ok=True)
os.makedirs(f"{R}/mipmap-anydpi-v26", exist_ok=True)
os.makedirs(f"{R}/values", exist_ok=True)
fg.resize((432, 432), Image.LANCZOS).save(f"{R}/drawable-nodpi/fath_fg.png")
open(f"{R}/values/fath_colors.xml", "w").write(
    '<?xml version="1.0" encoding="utf-8"?><resources><color name="fath_bg">#0C332B</color></resources>')
xml = ('<?xml version="1.0" encoding="utf-8"?>'
       '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">'
       '<background android:drawable="@color/fath_bg"/>'
       '<foreground android:drawable="@drawable/fath_fg"/></adaptive-icon>')
for n in ("ic_launcher", "ic_launcher_round"):
    open(f"{R}/mipmap-anydpi-v26/{n}.xml", "w").write(xml)
print(f"تم: استُبدل {done} ملف أيقونة + أُنشئت الأيقونة التكيّفية")
PY
echo "android-setup done"
