// nina-panels.js: her Google facilities as Google's side panel, in her look (nina-live docs/design/google-panels.md;
// the maintainer, 2026-12-13: "embedded in different cards which already exist": the Agenda card's head opens these).
// Every panel the same: a head (a small capital label, the title, its search, ↗ its Google app in its own window, ×
// close), one quick action first, then one list. Her look, not Google's: her sheet (nina-ui.js), her colours.
//
//   nina-calendar-card   Google's own embed of her calendar (the only Google page that may be framed): the URL her
//                        Google plugin tells her screens (view line plugin:google_calendar_embed, its text); none: a note.
//                        Where the page is no signed-in browser (an app's web view: its bridge NinaApp; Google's embed
//                        says "no permission" there), her own week instead, Google's shape: calendar_read, answered as
//                        {ev: "calendar", from, days, zone, events: [{date, time, all_day, title}]}
//   nina-tasks-card      hers, Google Tasks' shape: her host's panel actions tasks_read {list}, task_add {list, title,
//                        due}, task_done {list, id}, answered as her event {ev: "tasks", list, lists: [{id, title}],
//                        items: [{id, title, due, done}]}
//   nina-keep-card       hers, Keep's shape, over her memory (what she was asked to keep: a note kept is what she
//                        recalls, a note removed is forgotten): notes_read {words}, note_add {text}, note_remove {id},
//                        answered as {ev: "notes", words, items: [{id, text, at}]}
//
// Every write is the person's own touch through her host, judged as their request is; never this page calling Google.
import "./nina-cards.js";
const { Base, api, stream } = window.Nina;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const send = (action, arg) => api("/api/do", { action, arg: JSON.stringify(arg) });

// the panels' own: the quick action's row, ticks, Keep's notes as cards, the embed (the head: nina-ui.js panelHead)
const CSS = `
  .first { display: flex; gap: 8px; align-items: center; margin: 4px 0 10px; }
  .first input.quick { flex: 1; } .first select { flex: 0 1 160px; }
  .item .tick, .item .remove { flex: none; width: 24px; height: 24px; padding: 0; border-radius: 50%; background: transparent;
    border: 2px solid rgba(255,255,255,.6); color: #fff; }
  .item .tick:hover { border-color: #d97757; background: rgba(217,119,87,.25); }
  .item.done .what { text-decoration: line-through; opacity: .6; }
  .item .remove { border: 0; background: rgba(0,0,0,.35); font-size: 13px; }
  .item .when { width: auto; min-width: 46px; }
  .notes { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; }
  .notes .item { flex-direction: column; gap: 6px; border: 1px solid rgba(255,255,255,.16); border-radius: 12px; padding: 10px;
    background: rgba(0,0,0,.3); }
  .notes .item .foot { display: flex; align-items: center; justify-content: space-between; font-size: .78em; opacity: .7; }
  iframe.embed { width: 100%; height: min(66vh, 600px); border: 0; border-radius: 12px; background: #fff; }
  .week { display: flex; flex-direction: column; gap: 10px; max-height: min(66vh, 600px); overflow-y: auto; }
  .week .day h3 { margin: 0 0 4px; font-size: .82em; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; opacity: .75; }
  .week .day.today h3 { opacity: 1; color: #8ab4f8; }
  .week .ev { display: flex; gap: 8px; align-items: baseline; margin: 0 0 4px; padding: 6px 10px; border-radius: 8px;
    background: #039be5; color: #fff; min-height: 32px; box-sizing: border-box; }
  .week .ev.allday { background: #33b679; }
  .week .ev .t { flex: none; min-width: 3.2em; font-weight: 600; font-variant-numeric: tabular-nums; }
  .week .none { opacity: .55; font-size: .9em; margin: 0 0 4px; }`;
const head = (card, o) => window.Nina.ui.panelHead(card, o);

// when: a due date as the panel shows it (today, tomorrow, or its day)
export function when(due, now = new Date()) {
  if (!due) return "";
  const d = new Date(String(due).slice(0, 10) + "T00:00:00");
  if (isNaN(d)) return String(due);
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const n = Math.round((day(d) - day(now)) / 864e5);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

// ownCalendar: her own week instead of Google's embed: the page runs in an app's web view (its bridge app), signed in
// to no Google account, where the embed shows a private calendar to nobody
export function ownCalendar(app) { return !!app; }

// weekHTML: her week as Google's schedule shows it: each day from the first (Today, Tomorrow, then its weekday and
// date), its all-day events first, then each event's start and words; a day with none says so (e: the calendar event)
export function weekHTML(e, esc, now = new Date()) {
  if (e.error) return `<div class="empty">${esc(e.error)}</div>`;
  const [y, m, d] = String(e.from || "").split("-").map(Number);
  if (!y) return `<div class="empty">…</div>`;
  const key = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const todayKey = key(now), out = [];
  for (let i = 0; i < (e.days || 7); i++) {
    const day = new Date(y, m - 1, d + i), k = key(day), n = Math.round((new Date(y, m - 1, d + i) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    const name = n === 0 ? "Today" : n === 1 ? "Tomorrow" : day.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
    const evs = (e.events || []).filter((x) => x.date === k)
      .sort((a, b) => (b.all_day ? 1 : 0) - (a.all_day ? 1 : 0) || String(a.time || "").localeCompare(String(b.time || "")));
    const rows = evs.map((x) => `<div class="ev${x.all_day ? " allday" : ""}"><span class="t">${x.all_day ? "All day" : esc(x.time)}</span><span class="what">${esc(x.title)}</span></div>`);
    out.push(`<section class="day${k === todayKey ? " today" : ""}" aria-label="${esc(name)}"><h3>${esc(name)}</h3>${rows.join("") || `<div class="none">No events</div>`}</section>`);
  }
  return `<div class="week">${out.join("")}</div>`;
}

class NinaCalendarCard extends Base {
  get css() { return CSS; }
  setConfig(c) {
    this.c = c || {};
    if (this.root) return;
    this.box = this.frame("agenda", 2, "mdi:calendar-month", "", "");
    head(this, { label: "Calendar", title: this.c.title || "Her calendar", open: "https://calendar.google.com/" });
    this.box.innerHTML = `<div class="empty">…</div>`;
  }
  getCardSize() { return 8; }
  connectedCallback() {
    if (this.listening) return;
    this.listening = true;
    if (ownCalendar(window.NinaApp)) { // her own week: no Google page in an app's web view
      stream().addEventListener("ev", (m) => { const e = JSON.parse(m.data); if (e.ev === "calendar") this.box.innerHTML = weekHTML(e, esc); });
      send("calendar_read", {}).catch(() => { this.box.innerHTML = `<div class="empty">Her panel is not reachable.</div>`; });
      return;
    }
    stream().addEventListener("ev", (m) => { const e = JSON.parse(m.data); if (e.ev === "view") this.show(e.lines); });
    const b = window.__ninaDomainBus;
    if (b?.view) this.show(b.view);
    else fetch("/api/state").then((r) => r.json()).then((s) => this.show(s.facts?.view?.lines)).catch(() => this.show([]));
  }
  // show: the embed her plugin told, in its frame (the same URL: the frame kept, not reloaded)
  show(lines) {
    const url = (lines || []).find((l) => l.key === "plugin:google_calendar_embed")?.text || "";
    if (!/^https:\/\/calendar\.google\.com\/calendar\/embed\?/.test(url)) {
      this.box.innerHTML = `<div class="empty">Her calendar is not told to her screens yet: her Google plugin tells it once it reads it.</div>`;
      return;
    }
    const f = this.box.querySelector("iframe.embed");
    if (f && f.getAttribute("src") === url) return;
    this.box.innerHTML = `<iframe class="embed" title="Her calendar" referrerpolicy="no-referrer" loading="lazy"></iframe>`;
    this.box.querySelector("iframe").setAttribute("src", url);
  }
}

class NinaTasksCard extends Base {
  get css() { return CSS; }
  setConfig(c) {
    this.c = c || {};
    if (this.root) return;
    const el = this.frame("agenda", 2, "mdi:checkbox-marked-circle-outline", "", "");
    const find = head(this, { label: "Tasks", title: this.c.title || "Tasks", search: "Find a task", open: "https://tasks.google.com/" });
    el.innerHTML = `<div class="first"><select class="lists" aria-label="The list"></select>
      <input class="quick" placeholder="+ Add a task" aria-label="Add a task"></div><div class="list"><div class="empty">…</div></div>`;
    const q = (s) => this.root.querySelector(s);
    this.list = ""; this.items = []; this.words = "";
    find.addEventListener("input", (e) => { this.words = e.target.value.trim().toLowerCase(); this.draw(); });
    q("select.lists").addEventListener("change", (e) => this.read(e.target.value));
    q("input.quick").addEventListener("keydown", (e) => {
      const title = e.target.value.trim();
      if (e.key !== "Enter" || !title) return;
      e.target.value = "";
      send("task_add", { list: this.list, title }).catch(() => this.say("the task could not be added"));
    });
    q(".list").addEventListener("click", (e) => {
      const b = e.target.closest?.(".tick"), it = b?.closest(".item");
      if (!it) return;
      it.classList.add("done");
      send("task_done", { list: this.list, id: it.dataset.id }).catch(() => this.say("the task could not be ticked"));
    });
  }
  getCardSize() { return 8; }
  connectedCallback() {
    if (this.listening) return;
    this.listening = true;
    stream().addEventListener("ev", (m) => { const e = JSON.parse(m.data); if (e.ev === "tasks") this.take(e); });
    this.read("");
  }
  read(list) {
    this.list = list;
    send("tasks_read", { list }).catch(() => this.say("her tasks could not be read"));
  }
  say(text) { this.root.querySelector(".list").innerHTML = `<div class="empty">${esc(text)}</div>`; }
  // take: her host's answer: its lists (the one read chosen), its open tasks
  take(e) {
    if (e.list !== undefined) this.list = e.list;
    const sel = this.root.querySelector("select.lists");
    sel.innerHTML = (e.lists || []).map((l) => `<option value="${esc(l.id)}">${esc(l.title)}</option>`).join("");
    sel.value = this.list; sel.hidden = (e.lists || []).length < 2;
    const cur = (e.lists || []).find((l) => l.id === this.list);
    this.root.querySelector(".title").textContent = cur?.title || this.c.title || "Tasks";
    if (e.error) { this.say(e.error); return; }
    this.items = e.items || [];
    this.draw();
  }
  draw() {
    const its = this.items.filter((t) => !this.words || String(t.title).toLowerCase().includes(this.words));
    if (!its.length) { this.say(this.words ? `No task with “${this.words}”.` : "Nothing to do."); return; }
    this.root.querySelector(".list").innerHTML = its.map((t) => `<div class="item${t.done ? " done" : ""}" data-id="${esc(t.id)}">` +
      `<button class="tick" type="button" title="Done" aria-label="Done: ${esc(t.title)}"></button>` +
      `<div class="what">${esc(t.title)}</div><div class="when">${esc(when(t.due))}</div></div>`).join("");
  }
}

class NinaKeepCard extends Base {
  get css() { return CSS; }
  setConfig(c) {
    this.c = c || {};
    if (this.root) return;
    const el = this.frame("agenda", 2, "mdi:lightbulb-outline", "", "");
    const find = head(this, { label: "Keep", title: this.c.title || "Her notes", search: "Search her notes" });
    el.innerHTML = `<div class="first"><input class="quick" placeholder="Take a note…" aria-label="Take a note"></div>
      <div class="note">What she keeps is what she recalls; a note removed here is forgotten.</div>
      <div class="list notes"><div class="empty">…</div></div>`;
    const q = (s) => this.root.querySelector(s);
    this.words = "";
    let t = 0;
    find.addEventListener("input", (e) => { const w = e.target.value.trim(); clearTimeout(t); t = setTimeout(() => this.read(w), 250); });
    q("input.quick").addEventListener("keydown", (e) => {
      const text = e.target.value.trim();
      if (e.key !== "Enter" || !text) return;
      e.target.value = ""; this.all(); // her host answers with all of them
      send("note_add", { text }).catch(() => this.say("the note could not be kept"));
    });
    q(".list").addEventListener("click", (e) => {
      const b = e.target.closest?.(".remove"), it = b?.closest(".item");
      if (!it) return;
      it.remove(); this.all();
      send("note_remove", { id: it.dataset.id }).catch(() => this.say("the note could not be removed"));
    });
  }
  getCardSize() { return 8; }
  connectedCallback() {
    if (this.listening) return;
    this.listening = true;
    stream().addEventListener("ev", (m) => { const e = JSON.parse(m.data); if (e.ev === "notes" && (e.words || "") === this.words) this.take(e); });
    this.read("");
  }
  read(words) {
    this.words = words;
    send("notes_read", { words }).catch(() => this.say("her notes could not be read"));
  }
  say(text) { this.root.querySelector(".list").innerHTML = `<div class="empty">${esc(text)}</div>`; }
  all() { this.words = ""; const f = this.root.querySelector(".head input[type=search]"); if (f) f.value = ""; }
  take(e) {
    if (e.error) { this.say(e.error); return; }
    const its = e.items || [];
    if (!its.length) { this.say(this.words ? `No note with “${this.words}”.` : "No notes yet: tell her to keep something, or take a note here."); return; }
    this.root.querySelector(".list").innerHTML = its.map((n) => `<div class="item" data-id="${esc(n.id)}"><div class="what">${esc(n.text)}</div>` +
      `<div class="foot"><span>${esc(when(n.at))}</span><button class="remove" type="button" title="Remove: she forgets it" aria-label="Remove">✕</button></div></div>`).join("");
  }
}

for (const [tag, cls] of [["nina-calendar-card", NinaCalendarCard], ["nina-tasks-card", NinaTasksCard], ["nina-keep-card", NinaKeepCard]])
  if (!customElements.get(tag)) customElements.define(tag, cls);
