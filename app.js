'use strict';

/* ---------- بيانات ثابتة ---------- */
const SURAHS = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
const BISMILLAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
const NOTIFS = {
  morning: { id: 1, label: "أذكار الصباح", body: "حان وقت أذكار الصباح" },
  evening: { id: 2, label: "أذكار المساء", body: "حان وقت أذكار المساء" },
  sleep:   { id: 3, label: "أذكار النوم", body: "حان وقت أذكار النوم" },
  kahf:    { id: 4, label: "سورة الكهف (يوم الجمعة)", body: "اليوم الجمعة، لا تنسَ قراءة سورة الكهف" }
};
const DEF = {
  riwaya: "hafs", fontSize: 30, theme: "light",
  notif: {
    morning: { on: true, time: "06:00" }, evening: { on: true, time: "17:00" },
    sleep: { on: true, time: "22:00" }, kahf: { on: true, time: "10:00" }
  }
};

/* ---------- أدوات ---------- */
const $ = s => document.querySelector(s);
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const norm = s => s.replace(/[\u064B-\u0652\u0670]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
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

/* ---------- تحميل النصوص ---------- */
const Q = {};
async function loadQ(r) {
  if (Q[r]) return Q[r];
  const res = await fetch(`quran-${r}.json`);
  if (!res.ok) throw new Error("missing " + r);
  Q[r] = await res.json();
  return Q[r];
}
let ADH = null;
async function loadAdhkar() {
  if (!ADH) ADH = await (await fetch("adhkar.json")).json();
  return ADH;
}
let HAS_WARSH = false;

/* ---------- الحالة والتنقل ---------- */
const view = $("#view");
let tab = "quran", reader = null, group = null;

function applyTheme() { document.documentElement.dataset.theme = S.theme; }
function setHeader(title, back) {
  $("#title").textContent = title;
  $("#backBtn").hidden = !back;
  $("#topActions").hidden = !reader;
  document.body.classList.toggle("reading", !!reader);
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
}
function goBack() {
  if (reader) { reader = null; render(); return true; }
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

/* ---------- القرآن: قائمة السور ---------- */
function renderQuran() {
  setHeader("فَتْح", false);
  const pos = load("fath_pos_" + S.riwaya, null);
  let h = "";
  if (pos && SURAHS[pos.s - 1]) {
    h += `<button class="resume" data-s="${pos.s}" data-a="${pos.a}">تابع القراءة<br><b>سورة ${SURAHS[pos.s - 1]} — آية ${AR(pos.a + 1)}</b></button>`;
  }
  h += `<input id="q" class="search" type="search" placeholder="ابحث عن سورة بالاسم أو الرقم">`;
  h += `<ul id="list">` + SURAHS.map((n, i) => `<li data-s="${i + 1}"><span class="no">${AR(i + 1)}</span><span>${n}</span></li>`).join("") + `</ul>`;
  view.innerHTML = h;
  $("#q").addEventListener("input", e => {
    const t = norm(e.target.value).replace(/^سوره\s*/, "");
    document.querySelectorAll("#list li").forEach(li => {
      const i = +li.dataset.s;
      li.hidden = t && !(norm(SURAHS[i - 1]).includes(t) || String(i) === t);
    });
  });
}

/* ---------- القرآن: القراءة بنظام الصفحات ---------- */
let PG = null;   // { startPage:[], total, p, step }
async function renderReader() {
  const { s } = reader;
  setHeader("سورة " + SURAHS[s - 1], true);
  view.innerHTML = `<div class="msg">جارٍ التحميل…</div>`;
  let data;
  try { data = await loadQ(S.riwaya); }
  catch (e) { view.innerHTML = `<div class="msg">تعذّر تحميل نص هذه الرواية.</div>`; return; }
  if (!reader || reader.s !== s) return;
  const ayahs = data[s - 1];
  let h = `<div class="rd"><div class="pager" id="pager"><div class="pages" id="pages">`;
  h += `<div class="sura-head">سورة ${SURAHS[s - 1]}</div>`;
  if (s !== 1 && s !== 9) h += `<div class="bism">${BISMILLAH}</div>`;
  h += `<div id="text" class="quran">` +
       ayahs.map((t, i) => `<span class="ay" data-i="${i}">${t} <span class="num">﴿${AR(i + 1)}﴾</span></span> `).join("") + `</div>`;
  h += `</div></div><div class="foot"><button data-act="prev">→ السابقة</button><span id="pind"></span><button data-act="next">التالية ←</button></div></div>`;
  view.innerHTML = h;
  paginate();
  if (reader.last) showPage(PG.total - 1, true);
  else showPage(PG.startPage[reader.a] || 0, !reader.resume);   // الاستئناف لا يغيّر الموضع المحفوظ
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
    if (!reader || reader.s !== s || !$("#pages")) return;
    relayout();
  });
}
function paginate() {
  const pager = $("#pager"), pages = $("#pages");
  if (!pager || !pages) return;
  const W = Math.floor(pager.clientWidth), H = Math.floor(pager.clientHeight), g = 40;
  pages.style.transform = "none";
  pages.style.width = W + "px";
  pages.style.height = H + "px";
  pages.style.columnWidth = W + "px";
  pages.style.columnGap = g + "px";
  $("#text").style.fontSize = S.fontSize + "px";
  const step = W + g, cr = pages.getBoundingClientRect();
  const pageOf = r => Math.max(0, Math.floor((cr.right - (r.left + r.right) / 2) / step));
  const spans = pages.querySelectorAll(".ay");
  const startPage = [], endPage = [];
  spans.forEach(el => {
    const rs = el.getClientRects();
    startPage.push(pageOf(rs[0])); endPage.push(pageOf(rs[rs.length - 1]));
  });
  const lr = spans[spans.length - 1].getClientRects();
  const total = pageOf(lr[lr.length - 1]) + 1;
  PG = { startPage, endPage, total, p: 0, step };
}
function currentAyah() {
  if (!PG) return 0;
  // أول آية تبدأ في هذه الصفحة، وإن لم توجد فأول آية تظهر فيها
  for (let i = 0; i < PG.startPage.length; i++) if (PG.startPage[i] === PG.p) return i;
  for (let i = 0; i < PG.endPage.length; i++) if (PG.endPage[i] >= PG.p) return i;
  return 0;
}
function showPage(p, userMove) {
  if (!PG) return;
  PG.p = Math.max(0, Math.min(PG.total - 1, p));
  $("#pages").style.transform = `translateX(${PG.p * PG.step}px)`;
  $("#pind").textContent = `صفحة ${AR(PG.p + 1)} من ${AR(PG.total)}`;
  if (userMove) {   // لا نغيّر الموضع المحفوظ عند إعادة ترتيب الصفحات (الخط/الدوران/التحميل)
    reader.a = currentAyah(); reader.last = false;
    save("fath_pos_" + S.riwaya, { s: reader.s, a: reader.a });
  }
}
function relayout() {   // إعادة التقسيم مع البقاء عند نفس الآية
  paginate();
  showPage(PG.startPage[reader.a] || 0, false);
}
function turn(dir) {   // dir = +1 للصفحة التالية، -1 للسابقة
  if (!reader || !PG) return;
  const np = PG.p + dir;
  if (np >= PG.total) { if (reader.s < 114) { reader = { s: reader.s + 1, a: 0 }; render(); } return; }
  if (np < 0) { if (reader.s > 1) { reader = { s: reader.s - 1, a: 0, last: true }; render(); } return; }
  showPage(np, true);
}
function changeFont(d) {
  S.fontSize = Math.max(22, Math.min(52, S.fontSize + d)); saveS();
  relayout();
}
/* سحب الإصبع لتقليب الصفحات */
(() => {
  let x0 = null, y0 = null;
  view.addEventListener("touchstart", e => { if (!reader) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  view.addEventListener("touchend", e => {
    if (!reader || x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx > 0 ? 1 : -1);
  }, { passive: true });
})();
window.addEventListener("resize", () => {
  if (!reader || !$("#pages")) return;
  relayout();
});

/* ---------- الأذكار ---------- */
async function renderAdhkar() {
  setHeader(group ? "" : "الأذكار", !!group);
  let data;
  try { data = await loadAdhkar(); await loadQ("hafs"); }
  catch (e) { view.innerHTML = `<div class="msg">تعذّر تحميل الأذكار.</div>`; return; }
  if (!group) {
    view.innerHTML = Object.keys(data).map(k => `<button class="card" data-g="${k}">${data[k].title}<small>${AR(data[k].items.length)} ذكرًا</small></button>`).join("");
    return;
  }
  $("#title").textContent = data[group].title;
  view.innerHTML = data[group].items.map(it => {
    // آيات القرآن تُعرض دائمًا برقم كل آية كما هي في المصحف
    const text = it.t || it.refs.map(([s, a]) => `${Q.hafs[s - 1][a - 1]} <span class="num">﴿${AR(a)}﴾</span>`).join(" ");
    return `<div class="dhikr" data-left="${it.c}"><p class="quran">${text}</p><div class="meta"><span>${it.note || ""}</span><span class="cnt">${AR(it.c)}</span></div></div>`;
  }).join("");
}

/* ---------- الإعدادات ---------- */
function renderSettings() {
  setHeader("الإعدادات", false);
  let h = `<div class="set-group"><h2>القراءة</h2>
    <div class="row"><span>الرواية</span><select id="riwaya">
      <option value="hafs">حفص عن عاصم</option>
      <option value="warsh" ${HAS_WARSH ? "" : "disabled"}>ورش عن نافع${HAS_WARSH ? "" : " (غير متوفرة بعد)"}</option>
    </select></div>
    <div class="row"><span>حجم الخط</span><input id="fs" type="range" min="22" max="52" step="2" value="${S.fontSize}"></div>
    <div class="row"><span>المظهر</span><select id="theme"><option value="light">فاتح</option><option value="dark">داكن</option><option value="glass">زجاجي فاتح</option><option value="glass-dark">زجاجي داكن</option></select></div>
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
  $("#riwaya").value = S.riwaya;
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
  tab = b.dataset.tab; reader = null; group = null; render();
}));
$("#backBtn").addEventListener("click", goBack);

$("#fontUp").addEventListener("click", () => changeFont(2));
$("#fontDown").addEventListener("click", () => changeFont(-2));
view.addEventListener("click", e => {
  if (e.target.id === "exactBtn") {
    const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (LN) { pendingExact = true; LN.changeExactNotificationSetting().catch(() => {}); }
    return;
  }
  const el = e.target.closest("[data-s],[data-g],[data-act],.dhikr");
  if (!el) return;
  if (el.dataset.act) { turn(el.dataset.act === "next" ? 1 : -1); return; }
  if (el.matches(".dhikr")) {
    let left = +el.dataset.left;
    if (left <= 0) return;
    left--; el.dataset.left = left;
    el.querySelector(".cnt").textContent = AR(left);
    if (left === 0) el.classList.add("done");
  } else if (el.dataset.g) { group = el.dataset.g; render(); }
  else if (el.dataset.s) { reader = { s: +el.dataset.s, a: +(el.dataset.a || 0), resume: el.classList.contains("resume") }; render(); }
});
view.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "riwaya") { S.riwaya = t.value; }
  else if (t.id === "theme") { S.theme = t.value; applyTheme(); }
  else if (t.id === "fs") { S.fontSize = +t.value; }
  else if (t.dataset.n) { S.notif[t.dataset.n].on = t.checked; queueSchedule(); }
  else if (t.dataset.t) { if (!t.value) return; S.notif[t.dataset.t].time = t.value; queueSchedule(); }
  saveS();
});

/* ---------- البدء ---------- */
(async function init() {
  applyTheme();
  try { HAS_WARSH = (await fetch("quran-warsh.json")).ok; } catch (e) { HAS_WARSH = false; }
  if (S.riwaya === "warsh" && !HAS_WARSH) S.riwaya = "hafs";
  render();
  const A = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (A) {
    A.addListener("backButton", () => { if (!goBack()) A.exitApp(); });
    A.addListener("resume", () => { checkExact(); if (pendingExact) { pendingExact = false; scheduleNotifications(); } });
  }
  if (!load("fath_notif_init", false)) { save("fath_notif_init", true); scheduleNotifications(); }
})();
