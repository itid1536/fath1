'use strict';

/* ---------- بيانات ثابتة ---------- */
const SURAHS = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
// رقم الصفحة التي تبدأ فيها كل سورة في مصحف المدينة (604 صفحة)
const SURAH_PAGE = [1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604];
// رقم الصفحة التي يبدأ فيها كل جزء
const JUZ_PAGE = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
const TOTAL_PAGES = 604;
const NOTIFS = {
  morning: { id: 1, label: "أذكار الصباح", body: "حان وقت أذكار الصباح" },
  evening: { id: 2, label: "أذكار المساء", body: "حان وقت أذكار المساء" },
  sleep:   { id: 3, label: "أذكار النوم", body: "حان وقت أذكار النوم" },
  kahf:    { id: 4, label: "سورة الكهف (يوم الجمعة)", body: "اليوم الجمعة، لا تنسَ قراءة سورة الكهف" }
};
const DEF = {
  theme: "light", invert: null,
  notif: {
    morning: { on: true, time: "06:00" }, evening: { on: true, time: "17:00" },
    sleep: { on: true, time: "22:00" }, kahf: { on: true, time: "10:00" }
  }
};

/* ---------- أدوات ---------- */
const $ = s => document.querySelector(s);
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const norm = s => s.replace(/[\u064B-\u0652\u0670]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

let S = (() => {
  const v = load("fath_settings", {});
  const n = Object.assign({}, DEF, v);
  n.notif = {};
  for (const k in DEF.notif) n.notif[k] = Object.assign({}, DEF.notif[k], (v.notif || {})[k]);
  return n;
})();
const saveS = () => save("fath_settings", S);

/* ---------- تحميل البيانات ---------- */
let QH = null;   // نص القرآن (يُستخدم لآيات الأذكار فقط)
async function loadQuranText() {
  if (QH) return QH;
  const res = await fetch("quran-hafs.json");
  if (!res.ok) throw new Error("missing quran text");
  QH = await res.json();
  return QH;
}
let ADH = null;
async function loadAdhkar() {
  if (!ADH) ADH = await (await fetch("adhkar.json")).json();
  return ADH;
}

/* ---------- معلومات الصفحة ---------- */
function surahsOnPage(p) {
  const starts = [];
  SURAH_PAGE.forEach((sp, i) => { if (sp === p) starts.push(i); });
  if (starts.length) return starts;
  let last = 0;
  SURAH_PAGE.forEach((sp, i) => { if (sp < p) last = i; });
  return [last];
}
const pageTitle = p => surahsOnPage(p).map(i => SURAHS[i]).join(" و");
const juzOf = p => { let j = 1; JUZ_PAGE.forEach((jp, i) => { if (jp <= p) j = i + 1; }); return j; };
const pageSrc = p => `pages/${String(p).padStart(3, "0")}.webp`;
const isInvert = () => S.invert == null ? /dark/.test(S.theme) : !!S.invert;

/* ---------- الحالة والتنقل ---------- */
const view = $("#view");
let tab = "quran", reader = null, group = null, myForm = null, qmode = "surah", jumpOpen = false;

function applyTheme() { document.documentElement.dataset.theme = S.theme; }
function setHeader(title, back) {
  $("#title").textContent = title;
  $("#backBtn").hidden = !back;
  $("#topActions").hidden = !reader;
  document.body.classList.toggle("reading", !!reader);
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
}
function goBack() {
  if (jumpOpen) { closeJump(); return true; }
  if (reader) { reader = null; render(); return true; }
  if (myForm) { myForm = null; render(); return true; }
  if (group) { group = null; render(); return true; }
  return false;
}
function render() {
  view.scrollTop = 0;
  if (reader) return renderReader();
  if (tab === "quran") return renderQuran();
  if (tab === "adhkar") return renderAdhkar();
  return renderSettings();
}

/* ---------- القرآن: الفهرس ---------- */
function renderQuran() {
  setHeader("فَتْح", false);
  const last = load("fath_page", null);
  let h = "";
  if (last >= 1 && last <= TOTAL_PAGES) {
    h += `<button class="resume" data-p="${last}">تابع القراءة<br><b>سورة ${pageTitle(last)} — صفحة ${AR(last)}</b></button>`;
  }
  h += `<div class="seg"><button data-m="surah" class="${qmode === "surah" ? "on" : ""}">السور</button><button data-m="juz" class="${qmode === "juz" ? "on" : ""}">الأجزاء</button></div>`;
  if (qmode === "surah") {
    h += `<input id="q" class="search" type="search" placeholder="ابحث عن سورة بالاسم أو الرقم">`;
    h += `<ul id="list">` + SURAHS.map((n, i) =>
      `<li data-p="${SURAH_PAGE[i]}"><span class="no">${AR(i + 1)}</span><span>${n}</span><span class="pgno">صفحة ${AR(SURAH_PAGE[i])}</span></li>`).join("") + `</ul>`;
  } else {
    h += `<ul id="list">` + JUZ_PAGE.map((p, i) =>
      `<li data-p="${p}"><span class="no">${AR(i + 1)}</span><span>الجزء ${AR(i + 1)}</span><span class="pgno">صفحة ${AR(p)}</span></li>`).join("") + `</ul>`;
  }
  h += `<div class="goto"><input id="gp" type="number" inputmode="numeric" min="1" max="${TOTAL_PAGES}" placeholder="رقم الصفحة (١–${AR(TOTAL_PAGES)})"><button id="gpBtn" class="small">اذهب</button></div>`;
  view.innerHTML = h;
  const q = $("#q");
  if (q) q.addEventListener("input", e => {
    const t = norm(e.target.value).replace(/^سوره\s*/, "");
    document.querySelectorAll("#list li").forEach((li, i) => {
      li.hidden = t && !(norm(SURAHS[i]).includes(t) || String(i + 1) === t);
    });
  });
}
function goToPageFromInput() {
  const v = parseInt(($("#gp") || {}).value, 10);
  if (v >= 1 && v <= TOTAL_PAGES) openPage(v);
  else { const el = $("#gp"); if (el) { el.value = ""; el.placeholder = "اكتب رقماً من ١ إلى " + AR(TOTAL_PAGES); } }
}

/* ---------- القرآن: قراءة الصفحات (صور المصحف) ---------- */
function openPage(p) { reader = { p: clamp(p, 1, TOTAL_PAGES) }; render(); }

let Z = { scale: 1, tx: 0, ty: 0 };
function applyZoom() {
  const z = $("#zoom"); if (!z) return;
  z.style.transform = `translate(${Z.tx}px,${Z.ty}px) scale(${Z.scale})`;
}
function resetZoom() { Z = { scale: 1, tx: 0, ty: 0 }; applyZoom(); }
function clampPan() {
  const st = $("#stage"); if (!st) return;
  const mx = (Z.scale - 1) * st.clientWidth / 2, my = (Z.scale - 1) * st.clientHeight / 2;
  Z.tx = clamp(Z.tx, -mx, mx); Z.ty = clamp(Z.ty, -my, my);
}

function renderReader() {
  setHeader("", true);
  view.innerHTML = `<div class="rd"><div class="stage" id="stage"><div class="zoom" id="zoom">
      <img id="pimg" alt="" draggable="false"></div><div class="pmsg" id="pmsg" hidden>تعذّر تحميل هذه الصفحة</div></div>
    <div class="foot"><button data-act="prev">→ السابقة</button><button id="pind" data-act="jump"></button><button data-act="next">التالية ←</button></div>
    <div class="jumpbox" id="jump" hidden><div class="jb"><label for="jp">اذهب إلى صفحة</label>
      <input id="jp" type="number" inputmode="numeric" min="1" max="${TOTAL_PAGES}"><div class="btns"><button class="small" data-act="jgo">اذهب</button><button class="small ghost" data-act="jclose">إلغاء</button></div></div></div></div>`;
  const img = $("#pimg");
  img.addEventListener("load", () => { $("#pmsg").hidden = true; });
  img.addEventListener("error", () => { $("#pmsg").hidden = false; });
  attachGestures();
  setPage(reader.p);
}
function setPage(p) {
  p = clamp(p, 1, TOTAL_PAGES);
  reader.p = p;
  const img = $("#pimg");
  $("#pmsg").hidden = true;
  img.src = pageSrc(p);
  img.alt = "صفحة " + p;
  img.classList.toggle("inv", isInvert());
  $("#title").textContent = "سورة " + pageTitle(p);
  $("#pind").textContent = `صفحة ${AR(p)} · الجزء ${AR(juzOf(p))}`;
  resetZoom();
  save("fath_page", p);
  [p + 1, p - 1, p + 2].forEach(n => { if (n >= 1 && n <= TOTAL_PAGES) { const pre = new Image(); pre.src = pageSrc(n); } });
}
function turn(dir) {   // +1 للصفحة التالية، -1 للسابقة
  if (!reader) return;
  const np = reader.p + dir;
  if (np >= 1 && np <= TOTAL_PAGES) setPage(np);
}
function openJump() { jumpOpen = true; const j = $("#jump"); j.hidden = false; const i = $("#jp"); i.value = ""; i.focus(); }
function closeJump() { jumpOpen = false; const j = $("#jump"); if (j) j.hidden = true; }
function jumpGo() {
  const v = parseInt($("#jp").value, 10);
  if (v >= 1 && v <= TOTAL_PAGES) { closeJump(); setPage(v); }
}

function attachGestures() {
  const st = $("#stage");
  const pts = new Map();
  let start = null, pinch = null, lastTap = 0, moved = false;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  st.addEventListener("pointerdown", e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { st.setPointerCapture(e.pointerId); } catch (_) {}
    if (pts.size === 2) { pinch = { d: dist(), s: Z.scale }; start = null; }
    else if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, tx: Z.tx, ty: Z.ty }; moved = false; }
  });
  st.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) {
      Z.scale = clamp(pinch.s * dist() / pinch.d, 1, 5);
      if (Z.scale === 1) { Z.tx = 0; Z.ty = 0; }
      clampPan(); applyZoom(); moved = true;
    } else if (pts.size === 1 && start) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (Z.scale > 1) { Z.tx = start.tx + dx; Z.ty = start.ty + dy; clampPan(); applyZoom(); }
    }
  });
  const end = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0 && start) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Z.scale === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        turn(dx > 0 ? 1 : -1);   // السحب من اليسار لليمين = الصفحة التالية (كتاب عربي)
      } else if (!moved) {
        const now = Date.now();
        if (now - lastTap < 320) {   // نقر مزدوج: تكبير أو تصغير
          if (Z.scale > 1) resetZoom();
          else {
            const r = st.getBoundingClientRect(); Z.scale = 2.5;
            Z.tx = (r.left + r.width / 2 - e.clientX) * (Z.scale - 1);
            Z.ty = (r.top + r.height / 2 - e.clientY) * (Z.scale - 1);
            clampPan(); applyZoom();
          }
          lastTap = 0;
        } else lastTap = now;
      }
      start = null;
    }
    if (pts.size < 2) pinch = null;
  };
  st.addEventListener("pointerup", end);
  st.addEventListener("pointercancel", e => { pts.delete(e.pointerId); start = null; pinch = null; });
}

/* ---------- الأذكار ---------- */
async function renderAdhkar() {
  setHeader(group ? "" : "الأذكار", !!group);
  let data;
  try { data = await loadAdhkar(); await loadQuranText(); }
  catch (e) { view.innerHTML = `<div class="msg">تعذّر تحميل الأذكار.</div>`; return; }
  if (!group) {
    const mine = myList().length;
    view.innerHTML = Object.keys(data).map(k => `<button class="card" data-g="${k}">${data[k].title}<small>${AR(data[k].items.length)} ذكرًا</small></button>`).join("") +
      `<button class="card" data-g="mine">أذكاري<small>${mine ? AR(mine) + " ذكرًا" : "أضف أذكارك الخاصة"}</small></button>`;
    return;
  }
  if (group === "mine") return renderMine();
  $("#title").textContent = data[group].title;
  view.innerHTML = `<button class="small ghost reset" data-act="reset">إعادة العدّ</button>` + data[group].items.map(it => {
    // آيات القرآن تُعرض دائمًا برقم كل آية كما هي في المصحف
    const text = it.t || it.refs.map(([s, a]) => `${QH[s - 1][a - 1]} <span class="num">﴿${AR(a)}﴾</span>`).join(" ");
    return `<div class="dhikr" data-left="${it.c}" data-total="${it.c}"><p class="quran">${text}</p><div class="meta"><span>${it.note || ""}</span><span class="cnt">${AR(it.c)}</span></div></div>`;
  }).join("");
}

/* ---------- أذكاري ---------- */
const myList = () => { const v = load("fath_my_adhkar", []); return Array.isArray(v) ? v : []; };
function renderMine() {
  setHeader("أذكاري", true);
  const list = myList();
  let h = "";
  if (myForm) {
    const cur = list.find(x => x.id === myForm.id) || { t: "", c: 1 };
    h = `<div class="form"><label for="mt">نص الذكر</label>
      <textarea id="mt" rows="6" maxlength="1000" dir="auto" placeholder="اكتب الذكر أو الدعاء هنا">${esc(cur.t)}</textarea>
      <label for="mc">عدد التكرار</label>
      <input id="mc" type="number" inputmode="numeric" min="1" max="9999" value="${cur.c}">
      <div class="err" id="merr" hidden></div>
      <div class="btns"><button class="small" data-my="save">حفظ</button><button class="small ghost" data-my="cancel">إلغاء</button></div></div>`;
    view.innerHTML = h; return;
  }
  h += `<button class="addbtn" data-my="add">＋ إضافة ذكر</button>`;
  if (!list.length) {
    h += `<div class="msg">لم تضف أي ذكر بعد. اضغط «إضافة ذكر»، واكتب النص وعدد التكرار الذي تريده.</div>`;
  } else {
    h += `<button class="small ghost reset" data-act="reset">إعادة العدّ</button>`;
    h += list.map(it => `<div class="dhikr" data-left="${it.c}" data-total="${it.c}"><p class="quran" dir="auto">${esc(it.t)}</p>
      <div class="meta"><span class="acts"><button class="lnk" data-my="edit" data-id="${esc(it.id)}">تعديل</button><button class="lnk del" data-my="del" data-id="${esc(it.id)}">حذف</button></span><span class="cnt">${AR(it.c)}</span></div></div>`).join("");
  }
  view.innerHTML = h;
}
function mineAction(btn) {
  const act = btn.dataset.my, id = btn.dataset.id;
  if (act === "add") { myForm = { id: null }; return renderMine(); }
  if (act === "edit") { myForm = { id }; return renderMine(); }
  if (act === "cancel") { myForm = null; return renderMine(); }
  if (act === "del") {
    if (!btn.dataset.armed) {   // ضغطة أولى للتأكيد
      btn.dataset.armed = "1"; btn.textContent = "تأكيد الحذف"; btn.classList.add("armed");
      setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = "حذف"; btn.classList.remove("armed"); } }, 3000);
      return;
    }
    save("fath_my_adhkar", myList().filter(x => x.id !== id)); return renderMine();
  }
  if (act === "save") {
    const t = $("#mt").value.trim(), c = parseInt($("#mc").value, 10), err = $("#merr");
    const fail = m => { err.textContent = m; err.hidden = false; };
    if (!t) return fail("اكتب نص الذكر أولاً.");
    if (!(c >= 1 && c <= 9999)) return fail("عدد التكرار يجب أن يكون من ١ إلى ٩٩٩٩.");
    const list = myList();
    if (myForm && myForm.id) { const it = list.find(x => x.id === myForm.id); if (it) { it.t = t; it.c = c; } }
    else {
      if (list.length >= 200) return fail("وصلتَ إلى الحد الأقصى (٢٠٠ ذكر).");
      list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t, c });
    }
    save("fath_my_adhkar", list); myForm = null; return renderMine();
  }
}

/* ---------- الإعدادات ---------- */
function renderSettings() {
  setHeader("الإعدادات", false);
  let h = `<div class="set-group"><h2>المظهر</h2>
    <div class="row"><span>المظهر</span><select id="theme"><option value="light">فاتح</option><option value="dark">داكن</option><option value="glass">زجاجي فاتح</option><option value="glass-dark">زجاجي داكن</option></select></div>
    <div class="row"><span>عكس ألوان صفحات المصحف (للقراءة الليلية)</span><input id="inv" type="checkbox" ${isInvert() ? "checked" : ""}></div>
  </div>`;
  h += `<div class="set-group"><h2>التذكيرات</h2>`;
  for (const k in NOTIFS) {
    h += `<div class="row"><label><input type="checkbox" data-n="${k}" ${S.notif[k].on ? "checked" : ""}> ${NOTIFS[k].label}</label>
          <input type="time" data-t="${k}" value="${S.notif[k].time}"></div>`;
  }
  h += `<div class="row" id="exactRow" hidden><span>التنبيه في الوقت الدقيق غير مسموح به</span><button id="exactBtn" class="small">السماح</button></div>`;
  h += `</div><div class="hint" id="nstatus"></div>
    <div class="hint">إن تأخّرت التذكيرات: افتح إعدادات الهاتف ← التطبيقات ← فتح ← البطارية، واختر «غير مقيّد» (أو أوقف تحسين البطارية لهذا التطبيق).</div>`;
  view.innerHTML = h;
  $("#theme").value = S.theme;
  checkExact();
}

async function checkExact() {
  const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  const row = $("#exactRow");
  if (!LN || !row) return;
  try { const r = await LN.checkExactNotificationSetting(); row.hidden = r.exact_alarm === "granted"; } catch (e) {}
}
let pendingExact = false;
let schedTimer = null;
function queueSchedule() { clearTimeout(schedTimer); schedTimer = setTimeout(scheduleNotifications, 600); }
async function scheduleNotifications() {
  const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  const st = $("#nstatus");
  const say = t => { const el = $("#nstatus"); if (el) el.textContent = t; };
  if (!LN) { say("التذكيرات تعمل داخل تطبيق الأندرويد فقط."); return; }
  try {
    const p = await LN.requestPermissions();
    if (p.display !== "granted") { say("لم يتم السماح بالإشعارات. فعّلها من إعدادات الهاتف ← التطبيقات ← فتح ← الإشعارات."); return; }
    const pend = await LN.getPending();
    if (pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications });
    const list = [];
    for (const k in NOTIFS) {
      const c = S.notif[k]; if (!c.on) continue;
      const [hour, minute] = c.time.split(":").map(Number);
      const on = k === "kahf" ? { weekday: 6, hour, minute } : { hour, minute };
      list.push({ id: NOTIFS[k].id, title: NOTIFS[k].label.replace(" (يوم الجمعة)", ""), body: NOTIFS[k].body, schedule: { on, allowWhileIdle: true } });
    }
    if (list.length) await LN.schedule({ notifications: list });
    say(list.length ? "تم حفظ التذكيرات." : "جميع التذكيرات متوقفة.");
    checkExact();
  } catch (e) { say("تعذّر ضبط التذكيرات: " + e.message); }
}


/* ---------- الأحداث ---------- */
document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => {
  tab = b.dataset.tab; reader = null; group = null; myForm = null; render();
}));
$("#backBtn").addEventListener("click", goBack);
$("#invBtn").addEventListener("click", () => {
  S.invert = !isInvert(); saveS();
  const img = $("#pimg"); if (img) img.classList.toggle("inv", isInvert());
});

view.addEventListener("click", e => {
  if (e.target.id === "exactBtn") {
    const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (LN) { pendingExact = true; LN.changeExactNotificationSetting().catch(() => {}); }
    return;
  }
  if (e.target.id === "gpBtn") return goToPageFromInput();
  const my = e.target.closest("[data-my]");
  if (my) return mineAction(my);
  const el = e.target.closest("[data-m],[data-p],[data-g],[data-act],.dhikr");
  if (!el) return;
  if (el.dataset.act) {
    const a = el.dataset.act;
    if (a === "next") turn(1);
    else if (a === "prev") turn(-1);
    else if (a === "jump") openJump();
    else if (a === "jgo") jumpGo();
    else if (a === "jclose") closeJump();
    else if (a === "reset") {
      document.querySelectorAll(".dhikr").forEach(d => {
        d.dataset.left = d.dataset.total; d.classList.remove("done");
        d.querySelector(".cnt").textContent = AR(d.dataset.total);
      });
    }
    return;
  }
  if (el.dataset.m) { qmode = el.dataset.m; return renderQuran(); }
  if (el.dataset.p) return openPage(+el.dataset.p);
  if (el.dataset.g) { group = el.dataset.g; return render(); }
  if (el.matches(".dhikr")) {
    let left = +el.dataset.left;
    if (left <= 0) return;
    left--; el.dataset.left = left;
    el.querySelector(".cnt").textContent = AR(left);
    if (left === 0) el.classList.add("done");
  }
});
view.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  if (e.target.id === "gp") goToPageFromInput();
  else if (e.target.id === "jp") jumpGo();
});
view.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "theme") { S.theme = t.value; applyTheme(); }
  else if (t.id === "inv") { S.invert = t.checked; }
  else if (t.dataset.n) { S.notif[t.dataset.n].on = t.checked; queueSchedule(); }
  else if (t.dataset.t) { if (!t.value) return; S.notif[t.dataset.t].time = t.value; queueSchedule(); }
  saveS();
});

/* ---------- البدء ---------- */
(function init() {
  applyTheme();
  render();
  const A = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (A) {
    A.addListener("backButton", () => { if (!goBack()) A.exitApp(); });
    A.addListener("resume", () => { checkExact(); if (pendingExact) { pendingExact = false; scheduleNotifications(); } });
  }
  if (!load("fath_notif_init", false)) { save("fath_notif_init", true); scheduleNotifications(); }
})();
