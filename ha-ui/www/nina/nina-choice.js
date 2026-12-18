// Her choice cards in her chat (choice-cards s-eeceac6b, step 2): every card her host opens (a held call's question, a
// plan's ways, a tool's which-one, her director's remedy choices) drawn in the conversation from its view (her panel's
// event "card": nina-live core/cardview.go), on every screen: the question and the options in plain words, the detail
// on a second line, never an id. A tap is the person's answer (choice_answer); a card of several ticks and unticks
// (choice_tick), then its Done. Closed, the card stays in the conversation with its state in words: answered (which,
// and how: tapped, said, by message), no longer asked, replaced by a newer one, withdrawn. No words are read here: the
// view is drawn as told, a tap names the card, its generation and the option touched.

const SHOWN = 4; // options shown before "Show N more"

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// keyOf: a card's view's key: its card and generation (a view told again replaces the one drawn)
export const keyOf = (v) => `${v.card}\u0000${v.generation}`;

// closedWords: a closed card's state, in words
export function closedWords(v) {
  const how = { tapped: "tapped", said: "said", message: "by message" }[v.by] || "";
  switch (v.state) {
    case "answered": {
      const ids = v.multiple && v.chosen === "done" ? (v.chosen_set || []) : [v.chosen];
      const names = ids.map((id) => id === "none" ? (v.none || "None of these") : (v.options || []).find((o) => o.id === id)?.label).filter(Boolean);
      return `${names.length ? "Chosen: " + names.join(", ") : "Answered"}${how ? ` (${how})` : ""}`;
    }
    case "lapsed": return "No longer asked: nobody answered";
    case "replaced": return "Replaced by a newer question";
    case "withdrawn": return "No longer asked";
  }
  return "";
}

// cardHTML: a card as drawn in the chat (more: its options past the first four shown). Each button carries what a
// tap sends: data-act answer | tick | done | more, and the option.
export function cardHTML(v, more = false) {
  const open = v.state === "open", opts = v.options || [];
  const chosen = new Set(v.state === "answered" ? (v.multiple && v.chosen === "done" ? v.chosen_set || [] : [v.chosen]) : []);
  const shown = more || opts.length <= SHOWN ? opts : opts.slice(0, SHOWN);
  const opt = (o) => {
    const on = v.multiple ? (open ? !!o.ticked : chosen.has(o.id)) : chosen.has(o.id);
    const act = v.multiple ? "tick" : "answer";
    const mark = !on ? (v.multiple && open ? `<span class="box" aria-hidden="true"></span>` : "")
      : open ? `<span class="mark" aria-hidden="true">✓</span><span class="vh">Ticked</span>` // a tick, not yet an answer
      : `<span class="mark">✓ Chosen</span>`; // the answer: the mark and the word
    return `<button type="button" class="opt${on ? " on" : ""}" data-act="${act}" data-opt="${esc(o.id)}"` +
      `${v.multiple ? ` role="checkbox" aria-checked="${on}"` : ` aria-pressed="${on}"`}${open ? "" : " disabled"}>${mark}` +
      `<span class="l">${esc(o.label)}</span>${o.detail ? `<span class="d">${esc(o.detail)}</span>` : ""}</button>`;
  };
  let h = `<div class="choice${open ? "" : " closed"}" role="group" aria-label="${esc(v.question)}" data-card="${esc(v.card)}" data-gen="${esc(v.generation)}">` +
    `<p class="q">${esc(v.question)}</p>` + shown.map(opt).join("");
  if (shown.length < opts.length) h += `<button type="button" class="more" data-act="more">Show ${opts.length - shown.length} more</button>`;
  if (open && v.multiple) {
    const any = opts.some((o) => o.ticked);
    h += `<button type="button" class="opt done" data-act="done" data-opt="done"${any ? "" : " disabled"}>${esc(v.done || "Done")}</button>`;
  }
  if (open && v.none) h += `<button type="button" class="opt none" data-act="answer" data-opt="none">${esc(v.none)}</button>`;
  if (!open) h += `<p class="state">${esc(closedWords(v))}</p>`;
  return h + `</div>`;
}

// tapOf: what a tap on a card's button asks her panel: {action, arg} (null: nothing to ask, or only to show more)
export function tapOf(v, act, option) {
  if (!v || v.state !== "open") return null;
  const at = { card: v.card, generation: v.generation };
  switch (act) {
    case "answer": return { action: "choice_answer", arg: { ...at, option } };
    case "done": return { action: "choice_answer", arg: { ...at, option: "done" } };
    case "tick": {
      const o = (v.options || []).find((x) => x.id === option);
      return o ? { action: "choice_tick", arg: { ...at, option, on: !o.ticked } } : null;
    }
  }
  return null;
}

// upsert: a card's view into the chat's messages: the one drawn for its card and generation updated in place, else a
// new entry (msgs: the chat's messages; returns the entry)
export function upsert(msgs, v, t = Date.now()) {
  const k = keyOf(v), m = msgs.find((x) => x.card && keyOf(x.card) === k);
  if (m) { m.card = v; return m; }
  const n = { cls: "card", card: v, text: "", t: (v.opened || 0) * 1000 || t };
  msgs.push(n);
  return n;
}

// CHOICE_CSS: the card in her chat: full-width outlined boxes, 48 px targets
export const CHOICE_CSS = `
  .b.card { align-self: stretch; max-width: 100%; background: rgba(20,16,14,.72); color: #fff; white-space: normal; }
  .choice .q { margin: 2px 0 8px; font-weight: 600; }
  .choice .opt, .choice .more { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; width: 100%; min-height: 48px;
    margin: 0 0 6px; padding: 8px 12px; box-sizing: border-box; text-align: left; font: inherit; color: inherit; cursor: pointer;
    background: transparent; border: 1.5px solid rgba(255,255,255,.55); border-radius: 12px; }
  .choice .opt .l { flex: 1 1 auto; }
  .choice .opt .d { flex: 1 0 100%; font-size: .85em; opacity: .75; overflow-wrap: anywhere; }
  .choice .opt.on { border-color: #d97757; background: rgba(217,119,87,.28); }
  .choice .opt .mark { font-weight: 700; color: #f0a585; }
  .choice .opt .box { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,.7); border-radius: 4px; flex: none; }
  .choice .opt.done { justify-content: center; font-weight: 600; background: rgba(217,119,87,.5); border-color: #d97757; }
  .choice .opt.none, .choice .more { justify-content: center; opacity: .85; }
  .choice .opt:disabled { cursor: default; opacity: .55; }
  .choice .opt.on:disabled { opacity: .9; }
  .choice .opt.busy { opacity: .6; }
  .choice .state { margin: 4px 0 0; font-size: .88em; opacity: .8; }
  .choice .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }`;
