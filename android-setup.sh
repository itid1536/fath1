#!/usr/bin/env bash
# يُشغَّل تلقائيًا أثناء البناء: يضيف صلاحيات الإشعارات ويضع أيقونة التطبيق.
set -e
R=android/app/src/main/res
M=android/app/src/main/AndroidManifest.xml

# صلاحيات الإشعارات
sed -i 's|</manifest>|    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>\n    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>\n    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>\n    <uses-permission android:name="android.permission.USE_EXACT_ALARM"/>\n</manifest>|' "$M"

# الأيقونة
if command -v convert >/dev/null 2>&1; then
  mkdir -p "$R/drawable-nodpi" "$R/mipmap-anydpi-v26" "$R/values"
  convert icon-fg.png -resize 432x432 "$R/drawable-nodpi/fath_fg.png"
  echo '<?xml version="1.0" encoding="utf-8"?><resources><color name="fath_bg">#0E5A57</color></resources>' > "$R/values/fath_colors.xml"
  for n in ic_launcher ic_launcher_round; do
    echo '<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/fath_bg"/><foreground android:drawable="@drawable/fath_fg"/></adaptive-icon>' > "$R/mipmap-anydpi-v26/$n.xml"
  done
  for d in "mdpi 48" "hdpi 72" "xhdpi 96" "xxhdpi 144" "xxxhdpi 192"; do
    set -- $d
    for n in ic_launcher ic_launcher_round; do
      [ -f "$R/mipmap-$1/$n.png" ] && convert icon.png -resize "${2}x${2}" "$R/mipmap-$1/$n.png"
    done
  done
fi
echo "android-setup done"
