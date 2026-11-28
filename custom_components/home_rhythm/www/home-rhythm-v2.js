/* HomeRhythm – UI v2 (ab 0.10.0). Wird von home-rhythm-card.js bei Bedarf nachgeladen (dynamischer Import).
 * Gliederung nach Raum und Zeit: Haus · Räume · Abläufe · Einrichtung. Bestätigter Entwurf: „UI v2, Entwurf 5“ (28.11.2026).
 * Alle Methoden laufen mit `this` = HomeRhythmCard (gleiche Daten, gleiche Websocket-Befehle wie UI v1).
 * Grundsatz: Raumsymbol zeigt nur den Heizzustand (🔥 heizt · 💤 Leerlauf · ⏻ aus · ❄️ kühlt), nie die Stufe. */
export const V2_VERSION = "0.10.0";

const CSS = `
  .v2{--v2line:var(--divider-color,#e3e5e8);--v2soft:var(--secondary-background-color,#f3f4f6);--v2sub:var(--secondary-text-color,#6b6f76);
    --v2org:#b45309;--v2orgbg:rgba(232,131,58,.16);--v2err:var(--error-color,#c62828);--v2errbg:rgba(219,68,55,.13);--v2ok:#2e7d32;--v2okbg:rgba(46,125,50,.12);--v2hand:#a77bd6}
  .v2 .vtop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
  .v2 .vtabs{margin-left:auto;display:flex;background:var(--v2soft);border-radius:12px;padding:3px;overflow-x:auto;max-width:100%}
  .v2 .vtabs button,.v2 .vseg button{border:0;background:none;font:inherit;padding:7px 14px;border-radius:9px;color:var(--v2sub);white-space:nowrap;cursor:pointer;min-height:38px}
  .v2 .vtabs button.on,.v2 .vseg button.on{background:var(--card-background-color,#fff);color:var(--primary-text-color);box-shadow:0 1px 2px rgba(0,0,0,.12)}
  .v2 .vseg{display:inline-flex;background:var(--v2soft);border-radius:10px;padding:3px}.v2 .vseg button{min-height:32px;padding:4px 10px;font-size:13px}
  .v2 .vseg.ui button.on{background:rgba(3,169,244,.16);color:var(--primary-color)}
  .v2 .vbtn{border:1px solid var(--v2line);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:18px;padding:6px 13px;font:inherit;font-size:14px;cursor:pointer;min-height:38px}
  .v2 .vbtn.on{background:rgba(3,169,244,.12);border-color:rgba(3,169,244,.4)}
  .v2 .vpill{border:1px solid var(--v2line);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:16px;padding:5px 12px;font:inherit;font-size:13.5px;cursor:pointer;min-height:36px}
  .v2 .vpill.on{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color,#fff)}
  .v2 .tag{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:600;border-radius:6px;padding:1px 7px;white-space:nowrap}
  .v2 .tag.o{background:var(--v2orgbg);color:var(--v2org)}.v2 .tag.r{background:var(--v2errbg);color:var(--v2err)}.v2 .tag.g{background:var(--v2soft);color:var(--v2sub)}.v2 .tag.h{background:rgba(167,123,214,.18);color:#6b3fa0}
  .v2 .tag .hx{border:0;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:0 0 0 4px;min-width:24px;min-height:24px}
  .v2 .house{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px 16px;align-items:center;border:1px solid var(--v2line);border-radius:12px;padding:10px 12px;margin-bottom:12px}
  .v2 .house .m b{display:block;font-size:16px}.v2 .house .m small{color:var(--v2sub)}
  .v2 .hbtns{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  .v2 .mel{border:0;border-radius:18px;padding:7px 14px;font:inherit;font-weight:600;cursor:pointer;min-height:38px;white-space:nowrap}
  .v2 .mel.r{background:var(--v2errbg);color:var(--v2err)}.v2 .mel.o{background:var(--v2orgbg);color:var(--v2org)}.v2 .mel.g{background:var(--v2soft);color:var(--v2sub)}.v2 .mel.ok{background:var(--v2okbg);color:var(--v2ok)}
  .v2 .facts{grid-column:2/3;display:flex;gap:16px;flex-wrap:wrap}.v2 .facts small{display:block;color:var(--v2sub);font-size:12px}.v2 .facts b{font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .v2 .panel{border:1px solid var(--v2line);border-radius:12px;padding:8px 12px;margin:-4px 0 12px}
  .v2 .panel h4{margin:8px 0 2px;font-size:12.5px;color:var(--v2sub);letter-spacing:.03em}.v2 .panel h4:first-child{margin-top:2px}
  .v2 .mrow{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--v2line);cursor:pointer}.v2 .mrow small{display:block;color:var(--v2sub)}.v2 .mrow .d{flex:1;min-width:0}
  .v2 .none{color:var(--v2sub);font-size:14px;padding:4px 0}
  .v2 .frow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.v2 .hfil{margin-bottom:8px}.v2 .sp{flex:1}
  .v2 .hgrid{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px}
  .v2 .fbtn{border:0;background:none;font:inherit;font-size:13px;color:var(--v2sub);cursor:pointer;padding:4px 0;margin:2px 0 6px;text-align:left;display:block;width:100%}.v2 .fbtn b{color:var(--primary-text-color);margin-right:6px}
  .v2 .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-bottom:14px}
  .v2 .tile{border:1px solid var(--v2line);border-radius:12px;padding:10px 12px 8px;cursor:pointer;display:grid;gap:4px;min-width:0}
  .v2 .tile:hover{border-color:var(--secondary-text-color)}
  .v2 .tile .h{display:flex;align-items:center;gap:6px;min-width:0}.v2 .tile .h b{font-weight:600;overflow:hidden;text-overflow:ellipsis}
  .v2 .tile .t{display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums}.v2 .tile .ist{font-size:22px}.v2 .tile .soll{color:var(--v2sub)}
  .v2 .cico{border:0;background:var(--v2soft);border-radius:10px;width:36px;height:36px;font-size:18px;cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center}
  .v2 .lvl{flex:none;border-radius:12px;padding:2px 9px;color:#fff;font-size:12.5px;white-space:nowrap}
  .v2 .why{color:var(--v2sub);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .v2 .mini{height:22px;position:relative;border-radius:4px;overflow:hidden;background:var(--v2soft)}
  .v2 .mini i{position:absolute;top:0;bottom:8px}.v2 .mini s{position:absolute;top:0;bottom:0;width:2px;background:var(--v2err)}
  .v2 .tile .f{display:flex;justify-content:space-between;color:var(--v2sub);font-size:12.5px}
  .v2 .rows{border:1px solid var(--v2line);border-radius:12px;overflow:hidden;margin-bottom:14px}
  .v2 .rv{display:grid;grid-template-columns:40px minmax(0,1.2fr) 58px 46px minmax(180px,1.5fr) 150px;gap:8px;align-items:center;border-top:1px solid var(--v2line);padding:8px 10px;cursor:pointer;min-height:48px}
  .v2 .rv:first-child{border-top:0}.v2 .rv .v{font-size:18px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.v2 .rv .v.s{font-size:14px;color:var(--v2sub)}
  .v2 .rv .w{display:flex;gap:6px;align-items:center;min-width:0}.v2 .rv .mini{height:16px}.v2 .rv .mini i{bottom:0}
  .v2 .next{border:1px solid var(--v2line);border-radius:12px;padding:10px 12px}.v2 .next h3{margin:0 0 6px;font-size:14px}
  .v2 .nx{display:grid;grid-template-columns:48px 1fr;gap:6px;padding:6px 0;border-top:1px solid var(--v2line);font-size:14px}.v2 .nx:first-of-type{border-top:0}.v2 .nx small{display:block;color:var(--v2sub)}
  .v2 .soon{border:1px dashed var(--v2line);border-radius:12px;padding:24px 16px;text-align:center;color:var(--v2sub)}
  :host([narrow]) .v2 .hgrid,.v2.narrow .hgrid{grid-template-columns:1fr}
  .v2.narrow .house{grid-template-columns:auto minmax(0,1fr)}.v2.narrow .hbtns{grid-column:1/-1;justify-content:flex-start}.v2.narrow .facts{grid-column:1/-1}
  .v2.narrow .rv{grid-template-columns:36px minmax(0,1fr) 54px 40px}.v2.narrow .rv .w,.v2.narrow .rv .mini{grid-column:2/-1}
  .v2.narrow .vtabs{margin-left:0;width:100%}
`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const num = (v, d = 1) => (v == null || v === "" || isNaN(v) ? "–" : Number(v).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }));
const hm = (iso) => { if (!iso) return ""; const d = new Date(iso); return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); };
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Methoden, die auf HomeRhythmCard.prototype gelegt werden (Präfix _v2). */
const M = {
  _v2State() {
    if (!this._v2) this._v2 = { tab: "house", lay: this._pref("v2Lay", "tiles"), hf: "all", mel: false, fold: new Set(this._pref("v2Fold", [])), days: {} };
    return this._v2;
  },

  /** Ganzer Inhalt der großen Karte in UI v2. */
  _v2Html(S, shared) {
    const st = this._v2State();
    const narrow = this.clientWidth && this.clientWidth < 620;
    const tabs = [["house", "Haus"], ["rooms", "Räume"], ["flows", "Abläufe"], ["setup", "Einrichtung"]];
    const body = st.tab === "house" ? this._v2House(S) : this._v2Soon(tabs.find(([k]) => k === st.tab)[1]);
    return `<style>${CSS}</style><div class="v2 ${narrow ? "narrow" : ""}">
      <div class="vtop"><div class="title">${shared.WORDMARK}${this._admin ? `<button class="gear" data-a="nav" data-v="/config/integrations/integration/home_rhythm" title="HomeRhythm in Home Assistant konfigurieren">⚙️</button>` : ""}</div>
        ${this._v2UiSwitch()}
        <div class="vtabs">${tabs.map(([k, l]) => `<button data-a="v2tab" data-v="${k}" class="${st.tab === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      ${body}</div>`;
  },

  /** Umschalter „UI v1 | UI v2“ – auch in UI v1 oben eingeblendet. */
  _v2UiSwitch() {
    const v = this._uiVersion();
    return `<span class="vseg ui" role="group" aria-label="Ansicht"><button data-a="uiset" data-v="v1" class="${v === "v1" ? "on" : ""}">UI v1</button><button data-a="uiset" data-v="v2" class="${v === "v2" ? "on" : ""}">UI v2</button></span>`;
  },

  _v2Soon(name) {
    return `<div class="soon"><b>${esc(name)}</b> in UI v2 ist noch im Bau (Zweig ui-v2).<br><br><button class="vbtn" data-a="uiset" data-v="v1">In UI v1 öffnen</button></div>`;
  },

  // ---------------------------------------------------------------- Meldungen (eine Logik für alle Stellen)
  /** Höchstens ein Etikett je Raum: [Klasse, Text, Erklärung] oder null. */
  _v2RoomTag(r) {
    const c = r.climate || {};
    if (!r.enabled) return ["g", "pausiert", "HomeRhythm steuert diesen Raum nicht"];
    if (this._stuck(r).length) return ["r", "übernimmt nicht", this._stuckWhy(r)];
    if (c.state === "unavailable" || c.some_unavailable) return ["r", "nicht erreichbar", "Thermostat nicht erreichbar"];
    if (this._radioYellow(r).length) return ["o", "Funk", this._attentionWhy(r)];
    if ((r.hints || []).length) return ["o", "fremd gesteuert", (r.hints[0] || {}).text || ""];
    if (r.kind_hint) return ["o", "Art passt nicht", "Art passt nicht zu den Thermostaten"];
    const low = (r.devices || []).filter((x) => x.battery_low);
    if (low.length) return ["g", low[0].battery != null ? `Batterie ${num(low[0].battery, 0)} %` : "Batterie", low.map((x) => x.name).join(", ")];
    return null;
  },

  /** Alle Meldungen, gruppiert: act = jetzt handeln, look = ansehen, tidy = aufräumen. */
  _v2Messages() {
    const d = this._data, out = { act: [], look: [], tidy: [] };
    for (const r of d.rooms) {
      if (this._stuck(r).length) out.act.push({ c: "r", t: "übernimmt nicht", n: r.name, d: this._stuckWhy(r), a: ["v2room", r.id] });
      else if (this._radioYellow(r).length) out.look.push({ c: "o", t: "Funk", n: r.name, d: this._attentionWhy(r), a: ["v2room", r.id] });
      for (const h of r.hints || []) out.look.push({ c: "o", t: "fremd", n: r.name, d: h.text, a: ["v2room", r.id] });
      if (r.kind_hint) out.tidy.push({ c: "o", t: "Art", n: r.name, d: "Art passt nicht zu den Thermostaten", a: ["v2room", r.id] });
    }
    const all = d.rooms.flatMap((r) => (r.devices || []).map((x) => ({ ...x, room: r.name }))).concat((d.flow_devices || []).map((x) => ({ ...x, room: "" })));
    const seen = new Set(), devs = all.filter((x) => { const k = x.device_id || x.entity_id; if (seen.has(k)) return false; seen.add(k); return true; });
    const low = devs.filter((x) => x.battery_low);
    if (low.length) out.look.push({ c: "g", t: "Batterie", n: `${low.length} Gerät${low.length > 1 ? "e" : ""}`, d: low.map((x) => `${x.name}${x.battery != null ? ` ${num(x.battery, 0)} %` : ""}`).join(" · "), a: ["v2tab", "setup"] });
    const week = Date.parse(d.now) - 7 * 864e5;
    const off = devs.filter((x) => !x.available), oldOff = off.filter((x) => x.last_changed && Date.parse(x.last_changed) < week), newOff = off.filter((x) => !oldOff.includes(x));
    if (newOff.length) out.look.push({ c: "r", t: "offline", n: `${newOff.length} Gerät${newOff.length > 1 ? "e" : ""} nicht erreichbar`, d: newOff.map((x) => x.name).join(" · "), a: ["v2tab", "setup"] });
    if (oldOff.length) out.tidy.push({ c: "g", t: "offline", n: `${oldOff.length} Gerät${oldOff.length > 1 ? "e" : ""} seit über 7 Tagen weg`, d: oldOff.map((x) => x.name).join(" · "), a: ["v2tab", "setup"] });
    const yest = isoDate(new Date(Date.parse(d.now) - 864e5));
    for (const it of (d.flows && d.flows.items) || []) { const l = (it.log || [])[0]; if (l && l.kind === "bad" && l.at.slice(0, 10) >= yest) out.act.push({ c: "r", t: "Fehler", n: it.name, d: l.text, a: ["v2flow", it.id] }); }
    const req = d.requirements && d.requirements.missing;
    if (req && req.length) out.tidy.push({ c: "g", t: "Einrichtung", n: "Voraussetzungen fehlen", d: req.join(", "), a: ["v2tab", "setup"] });
    return out;
  },

  // ---------------------------------------------------------------- Haus
  _v2Title() {
    const m = this._data.modes;
    if (!m.heating_season && !m.cooling_season) return ["☀️", `Heizung aus (${m.season})`];
    if (m.cooling_season) return m.away ? ["🧳", "Urlaub – Klima aus"] : ["❄️", "Kühlen nach Plan"];
    if (m.away) return ["🧳", m.vacation || "Urlaub unterwegs"];
    if (m.event === "Party") return ["🎉", "Party"];
    if (m.home_vacation) return ["🏡", "Urlaub zu Hause – Sonntagsplan"];
    if (m.holiday_today) return ["🎈", "Feiertag – Sonntagsplan"];
    return ["📅", `Normaler Wochenplan · ${m.season}`];
  },

  _v2House() {
    const st = this._v2State(), d = this._data, m = d.modes, e = d.energy || {};
    const [icon, title] = this._v2Title();
    const now = new Date(d.now);
    const msgs = this._v2Messages(), nMsg = msgs.act.length + msgs.look.length + msgs.tidy.length;
    const melCls = msgs.act.length ? "r" : msgs.look.some((x) => x.c !== "g") ? "o" : nMsg ? "g" : "ok";
    const heatRooms = d.rooms.filter((r) => (r.climates || []).length), heating = heatRooms.filter((r) => (r.climates || []).some((c) => c.hvac_action === "heating"));
    const facts = [`<div><small>heizen gerade</small><b>${heating.length} von ${heatRooms.length} Räumen</b></div>`];
    if (e.outdoor != null) facts.unshift(`<div><small>außen</small><b>${num(e.outdoor)} °C</b></div>`);
    const mrow = (x) => `<div class="mrow" data-a="${x.a[0]}" data-v="${esc(x.a[1])}"><span class="tag ${x.c}">${esc(x.t)}</span><span class="d"><b>${esc(x.n)}</b><small>${esc(x.d)}</small></span><span>›</span></div>`;
    const panel = st.mel ? `<div class="panel"><h4>JETZT HANDELN</h4>${msgs.act.map(mrow).join("") || `<div class="none">nichts – alles übernimmt seine Werte ✓</div>`}
      <h4>ANSEHEN</h4>${msgs.look.map(mrow).join("") || `<div class="none">nichts</div>`}${msgs.tidy.length ? `<h4>AUFRÄUMEN</h4>${msgs.tidy.map(mrow).join("")}` : ""}</div>` : "";
    const head = `<div class="house"><span style="font-size:26px">${icon}</span><span class="m"><b>${esc(title)}</b><small>${esc(now.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }))} · ${esc(now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }))}${m.nobody_home ? " · niemand zu Hause" : ""}</small></span>
      <span class="hbtns"><button class="mel ${melCls}" data-a="v2mel">${nMsg ? `Meldungen ${nMsg} ${st.mel ? "⌃" : "⌄"}` : "✓ alles in Ordnung"}</button></span>
      <div class="facts">${facts.join("")}</div></div>${panel}`;
    const rooms = d.rooms.filter((r) => (r.climates || []).length);
    const fil = (r) => st.hf === "all" || (st.hf === "heat" && (r.climates || []).some((c) => c.hvac_action === "heating")) || (st.hf === "hand" && r.manual) || (st.hf === "msg" && this._v2RoomTag(r));
    const lay = `<span class="vseg"><button data-a="v2lay" data-v="tiles" class="${st.lay === "tiles" ? "on" : ""}">▦ Kacheln</button><button data-a="v2lay" data-v="rows" class="${st.lay === "rows" ? "on" : ""}">☰ Zeilen</button></span>`;
    const fbar = `<div class="frow hfil">${[["all", "Alle"], ["heat", "heizen"], ["hand", "von Hand"], ["msg", "mit Meldung"]].map(([k, l]) => `<button class="vpill ${st.hf === k ? "on" : ""}" data-a="v2hf" data-v="${k}">${l}</button>`).join("")}<span class="sp"></span>${lay}</div>`;
    const ds = this._v2Day(isoDate(now));
    const groups = this._grouped(rooms.filter(fil)).map((g) => {
      const k = g.name || "Räume", closed = st.fold.has(k), heat = g.rooms.filter((r) => (r.climates || []).some((c) => c.hvac_action === "heating")).length;
      const items = g.rooms.map((r) => st.lay === "tiles" ? this._v2Tile(r, ds) : this._v2Row(r, ds)).join("");
      return `<button class="fbtn" data-a="v2fold" data-v="${esc(k)}" aria-expanded="${!closed}"><b>${closed ? "▸" : "▾"} ${esc(k.toUpperCase())}</b>${g.rooms.length} ${g.rooms.length === 1 ? "Raum" : "Räume"} · ${heat} heizen</button>
        ${closed ? "" : st.lay === "tiles" ? `<div class="tiles">${items}</div>` : `<div class="rows">${items}</div>`}`;
    }).join("") || `<div class="none">Keine Räume für diesen Filter.</div>`;
    return head + `<div class="hgrid"><div>${fbar}${groups}</div>${this._v2Next(ds)}</div>`;
  },

  /** Symbol = Heizzustand (nie Stufe). */
  _v2Ico(r) {
    const c = r.climate || {}, res = r.result || {};
    if ((r.climates || []).some((x) => x.hvac_action === "cooling")) return "❄️";
    if (c.state === "off" || res.hvac_mode === "off") return "⏻";
    if ((r.climates || []).some((x) => x.hvac_action === "heating")) return "🔥";
    return "💤";
  },
  _v2Lvl(r) {
    const res = r.result || {}, lvl = res.hvac_mode === "off" ? "aus" : r.manual ? "hand" : (res.level || "aus");
    const COLORS = this.constructor.__hrColors || {};
    return `<span class="lvl" style="background:${COLORS[lvl] || "#888"}">${esc(res.hvac_mode === "off" ? "aus" : r.manual ? "Hand" : (res.level_name || lvl))}</span>`;
  },
  _v2Why(r, short) {
    const res = r.result || {};
    if (r.manual) return `<span class="tag h">✋ von Hand bis ${esc(hm(r.manual.until))}<button class="hx" data-a="clear" data-v="${esc(r.id)}" title="Zurück zum Plan" aria-label="Zurück zum Plan">✕</button></span>`;
    const plan = !res.rule || res.rule === "plan";
    const reason = plan ? "" : `${res.reason || ""} · `;
    if (!res.until) return `<span class="why">${esc(reason.replace(/ · $/, ""))}</span>`;
    return `<span class="why">${esc(reason)}bis ${esc(hm(res.until))}${res.next_level_name ? `${short ? " →" : ", dann"} ${esc(res.next_level_name)}` : ""}</span>`;
  },
  /** Tagesband 0–24 Uhr aus day_states (Stufe je Viertelstunde) + Strich „jetzt“. */
  _v2Mini(r, ds) {
    const COLORS = this.constructor.__hrColors || {};
    let out = "";
    if (ds && ds.slots && ds.rooms) {
      const idx = ds.rooms.filter((x) => !x.paused).findIndex((x) => x.id === r.id);
      if (idx >= 0) {
        let start = 0;
        const lv = (q) => { const s = ds.slots[q].r[idx]; return s ? (s[2] === "off" ? "aus" : s[6] ? "hand" : s[0]) : "aus"; };
        for (let q = 1; q <= 96; q++) if (q === 96 || lv(q) !== lv(start)) { out += `<i style="left:${start / 96 * 100}%;width:${(q - start) / 96 * 100}%;background:${COLORS[lv(start)] || "#888"}"></i>`; start = q; }
      }
    }
    const n = new Date(this._data.now), pos = (n.getHours() * 60 + n.getMinutes()) / 1440 * 100;
    return `<div class="mini">${out}<s style="left:${pos}%"></s></div>`;
  },
  _v2Tile(r, ds) {
    const c = r.climate || {}, res = r.result || {}, tag = this._v2RoomTag(r);
    return `<div class="tile" role="button" tabindex="0" data-a="v2room" data-v="${esc(r.id)}">
      <span class="h"><button class="cico" data-a="ctl" data-v="${esc(r.id)}" title="Bedienen" aria-label="${esc(r.name)} bedienen">${this._v2Ico(r)}</button><b>${esc(r.name)}</b><span class="sp"></span>${tag ? `<span class="tag ${tag[0]}" title="${esc(tag[2])}">${esc(tag[1])}</span>` : ""}</span>
      <span class="t"><span class="ist">${num(c.current_temperature)} °</span><span class="soll">→ ${res.hvac_mode === "off" ? "aus" : `${num(res.temperature)} °`}</span>${this._v2Lvl(r)}</span>
      ${this._v2Why(r, false)}${this._v2Mini(r, ds)}
      <span class="f"><span>${r.humidity && r.humidity.value != null ? `💧 ${num(r.humidity.value, 0)} %` : ""}</span><span></span></span></div>`;
  },
  _v2Row(r, ds) {
    const c = r.climate || {}, res = r.result || {}, tag = this._v2RoomTag(r);
    return `<div class="rv" role="button" tabindex="0" data-a="v2room" data-v="${esc(r.id)}"><button class="cico" data-a="ctl" data-v="${esc(r.id)}" title="Bedienen" aria-label="${esc(r.name)} bedienen">${this._v2Ico(r)}</button>
      <span><b>${esc(r.name)}</b>${tag ? ` <span class="tag ${tag[0]}" title="${esc(tag[2])}">${esc(tag[1])}</span>` : ""}</span>
      <span class="v">${num(c.current_temperature)} °</span><span class="v s">${res.hvac_mode === "off" ? "aus" : `${num(res.temperature)} °`}</span>
      <span class="w">${this._v2Lvl(r)}${this._v2Why(r, true)}</span>${this._v2Mini(r, ds)}</div>`;
  },
  /** „Als Nächstes“: Wechsel der Räume ab jetzt (aus den Raumdaten), gruppiert nach Uhrzeit. */
  _v2Next() {
    const d = this._data, grp = {};
    for (const r of d.rooms) {
      const res = r.result || {};
      if (!res.until || !res.next_level_name || res.hvac_mode === "off") continue;
      const k = `${res.until}|${res.next_level_name}`;
      (grp[k] = grp[k] || { at: res.until, lvl: res.next_level_name, n: [] }).n.push(r.name);
    }
    const items = Object.values(grp).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(0, 6);
    return `<div><div class="next"><h3>Als Nächstes</h3>${items.map((x) => `<div class="nx"><b>${esc(hm(x.at))}</b><span>${esc(x.n.join(", "))}<small>→ ${esc(x.lvl)}</small></span></div>`).join("") || `<div class="none">heute keine Wechsel mehr</div>`}</div></div>`;
  },

  /** day_states eines Tages (Cache); lädt im Hintergrund und zeichnet danach neu. */
  _v2Day(day) {
    const st = this._v2State(), key = day;
    if (st.days[key] && Date.now() - st.days[key].at < 300000) return st.days[key].ds;
    if (!st.days[key] || !st.days[key].loading) {
      st.days[key] = { ...(st.days[key] || {}), loading: true };
      this._ws({ type: "home_rhythm/day_states", date: day }).then((ds) => { st.days[key] = { ds, at: Date.now() }; this._render(); },
        () => { st.days[key] = { ds: null, at: Date.now() }; });
    }
    return st.days[key].ds || null;
  },

  // ---------------------------------------------------------------- Klicks
  /** true = erledigt. Wird von _onClick der Karte zuerst gefragt, wenn UI v2 aktiv ist. */
  async _v2Click(a, v, t, e) {
    const st = this._v2State();
    switch (a) {
      case "v2tab": st.tab = v; st.mel = false; this._render(); return true;
      case "v2mel": st.mel = !st.mel; this._render(); return true;
      case "v2hf": st.hf = v; this._render(); return true;
      case "v2lay": st.lay = v; this._setPref("v2Lay", v); this._render(); return true;
      case "v2fold": if (st.fold.has(v)) st.fold.delete(v); else st.fold.add(v); this._setPref("v2Fold", [...st.fold]); this._render(); return true;
      case "v2room": st.tab = "rooms"; st.room = v; st.mel = false; this._render(); return true;
      case "v2flow": st.tab = "flows"; st.flow = v; st.mel = false; this._render(); return true;
      case "ctl": e.stopPropagation(); this._qOpenRoom(v); return true;
      default: return false;
    }
  },
};

/** Von home-rhythm-card.js aufgerufen: Methoden an die Karte hängen. */
export function install(Card, shared) {
  Card.__hrColors = shared.COLORS;
  for (const [k, fn] of Object.entries(M)) Card.prototype[k] = fn;
  Card.prototype._v2Shared = shared;
}
