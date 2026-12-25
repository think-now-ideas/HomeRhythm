/* HomeRhythm – UI v2 (ab 0.10.0). Wird von home-rhythm-card.js bei Bedarf nachgeladen (dynamischer Import).
 * Gliederung nach Raum und Zeit: Haus · Räume · Abläufe · Einrichtung. Bestätigter Entwurf: „UI v2, Entwurf 5“ (28.11.2026).
 * Alle Methoden laufen mit `this` = HomeRhythmCard (gleiche Daten, gleiche Websocket-Befehle wie UI v1).
 * Grundsatz: Raumsymbol zeigt nur den Heizzustand (🔥 heizt · 💤 Leerlauf · ⏻ aus · ❄️ kühlt), nie die Stufe. */
export const V2_VERSION = "0.15.2";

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
  /* 0.11.0: Zeilen richten sich nach der Breite der Liste (HA-Menü und „Heute“ offen) – der Name hat Vorrang */
  .v2{container:v2c/inline-size}.v2 .rows{container-type:inline-size}
  .v2 .rv{grid-template-columns:40px minmax(110px,1.2fr) 58px 46px minmax(180px,1.5fr) 150px}
  .v2 .rv .nm{min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px}
  .v2 .rv .nm b{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .v2 .rv.fl .w{grid-column:span 3}
  @container (max-width:820px){
    .v2 .rv{grid-template-columns:40px minmax(0,1fr) 58px 46px;row-gap:4px}
    .v2 .rv .w,.v2 .rv .mini{grid-column:2/-1}
    .v2 .rv.fl{grid-template-columns:40px minmax(0,1fr) auto}
    .v2 .rv.fl .nm{grid-column:2;grid-row:1}.v2 .rv.fl .fsw0{grid-column:3;grid-row:1}
    .v2 .rv.fl .w{grid-column:2/-1;grid-row:2}.v2 .rv.fl .mini{grid-column:2/-1;grid-row:3}.v2 .rv.fl .mini0{display:none}
  }
  @container v2c (max-width:1100px){.v2 .hgrid{grid-template-columns:minmax(0,1fr) 260px}}
  /* 0.11.0: Aus Automationen übernehmen */
  .v2 .himp{border-style:dashed;border-color:#faaf40;background:rgba(250,175,64,.1)}.v2 .himp.fsw{white-space:nowrap;min-height:30px;padding:3px 10px;font-size:13px;flex:none}
  .v2 .tile .h{flex-wrap:wrap}.v2 .tile .h b{min-width:0}.v2 .himpbox{border:2px dashed #faaf40}
  .v2 .tag.hat{background:transparent;border:1px solid var(--v2line);color:var(--v2sub);font-weight:500}.v2 .tag.v2b{background:#e3eefc;color:#1976d2}
  .v2 .next h3.hh{display:flex;align-items:center;gap:8px}.v2 .next h3.hh .chip2{min-height:26px;padding:1px 8px}
  .v2 .hprog{border:1px solid var(--v2line);border-radius:12px;padding:9px 12px;margin-bottom:10px;display:grid;gap:6px}
  .v2 .haibar{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--v2soft)}.v2 .haibar i{display:block}
  .v2 .hleg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--v2sub)}.v2 .hleg b{color:var(--primary-text-color)}.v2 .hleg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
  .v2 .hmsg{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-radius:10px;padding:8px 12px;margin-bottom:6px;font-size:14px}.v2 .hmsg.ok{background:#e3f3e6}.v2 .hmsg.bad{background:var(--v2errbg)}.v2 .hmsg.warn{background:var(--v2orgbg)}
  .v2 .hmsg .d{flex:1;min-width:180px}.v2 .hmsg small{display:block;color:var(--v2sub)}
  .v2 .hgrid2{grid-template-columns:270px minmax(0,1fr)}.v2 .hlist button{flex-wrap:wrap}.v2 .hlist .rn small{display:block;color:var(--v2sub);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v2 .hlist .rn{white-space:normal}
  .v2 .hfold{border:0;background:none;font:inherit;color:var(--v2sub);font-size:12px;font-weight:600;padding:10px 8px 2px;text-align:left;cursor:pointer;min-height:36px}
  .v2 .hlane{display:flex;gap:4px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--v2sub);margin-bottom:10px}
  .v2 .hlane i{font-style:normal;border:1px solid var(--v2line);border-radius:12px;padding:2px 9px}.v2 .hlane i.on{border-color:var(--primary-color);color:var(--primary-text-color);font-weight:600;background:rgba(3,169,244,.12)}.v2 .hlane i.ok{background:#e3f3e6;color:#2e7d32;border-color:#b9dcbf}
  .v2 .hcol{display:grid;gap:10px}
  .v2 .hq{background:var(--v2orgbg);border-radius:10px;padding:8px 12px;display:grid;gap:4px;font-size:14px}.v2 .hq.g{background:var(--v2soft)}.v2 .hq.warn{border:2px solid var(--v2org)}.v2 .hq.b{background:#e3eefc}
  .v2 .haw{display:grid;gap:4px}.v2 .haw > div{display:flex;gap:8px;align-items:baseline;font-size:13.5px}
  .v2 .hst{font-size:12px;border-radius:6px;padding:1px 7px;white-space:nowrap;flex:none}.v2 .hst.on{background:var(--v2soft);color:var(--v2sub)}.v2 .hst.off{background:#e3f3e6;color:#2e7d32}.v2 .hst.wait{background:var(--v2orgbg);color:var(--v2org)}.v2 .hst.stay{background:var(--v2errbg);color:var(--v2err)}
  .v2 .haitx{border:1px solid var(--v2line);border-radius:10px;padding:4px 10px;font-size:13.5px}.v2 .haitx div{padding:4px 0;border-top:1px solid var(--v2line)}.v2 .haitx div:first-child{border-top:0}
  .v2 .hwk{border:1px solid var(--v2line);border-radius:10px;overflow:hidden}.v2 .hwk div{display:grid;grid-template-columns:74px minmax(0,1fr) minmax(0,1fr) 22px;gap:8px;padding:5px 10px;border-top:1px solid var(--v2line);font-size:13px}
  .v2 .hwk div:first-child{border-top:0;background:var(--v2soft);font-size:12px;color:var(--v2sub);font-weight:600}.v2 .hwk .diff{background:var(--v2errbg)}.v2 .hwk.r div{grid-template-columns:110px minmax(0,1fr) 22px}
  .v2 .hfoot{position:sticky;bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--card-background-color,#fff);border:1px solid var(--v2line);border-radius:12px;padding:8px 10px;margin-top:12px;z-index:2}
  .v2 .hconf{display:grid;gap:6px;width:100%}.v2 .hconf > div{display:flex;gap:8px;align-items:baseline;font-size:13.5px;flex-wrap:wrap}
  .v2 .hmg{border:1px solid var(--v2line);border-radius:12px;padding:10px 12px;display:grid;gap:6px;margin-bottom:10px}.v2 .hmg h4{margin:0;font-size:14.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .v2 .err{color:var(--v2err)}
  .v2.narrow .hgrid2{grid-template-columns:1fr}.v2.narrow .rlist.hlist{display:grid;position:static}.v2.narrow .hwk div{grid-template-columns:52px minmax(0,1fr) minmax(0,1fr) 18px}
  .v2 .next{border:1px solid var(--v2line);border-radius:12px;padding:10px 12px}.v2 .next h3{margin:0 0 6px;font-size:14px}
  .v2 .nx{display:grid;grid-template-columns:48px 1fr;gap:6px;padding:6px 0;border-top:1px solid var(--v2line);font-size:14px}.v2 .nx:first-of-type{border-top:0}.v2 .nx small{display:block;color:var(--v2sub)}
  .v2 .soon{border:1px dashed var(--v2line);border-radius:12px;padding:24px 16px;text-align:center;color:var(--v2sub)}
  :host([narrow]) .v2 .hgrid,.v2.narrow .hgrid{grid-template-columns:1fr}
  .v2 .hgrid.col{grid-template-columns:minmax(0,1fr) 44px}.v2.narrow .hgrid.col{grid-template-columns:1fr}
  .v2 .side{position:relative}.v2 .sidex{position:absolute;top:6px;right:6px;border:1px solid var(--v2line);background:var(--card-background-color,#fff);color:var(--v2sub);border-radius:8px;width:30px;height:30px;cursor:pointer;font-size:16px;z-index:1}
  .v2 .sidec{display:flex;justify-content:center;align-items:flex-start}.v2 .sideb{writing-mode:vertical-rl;padding:12px 6px;min-height:120px}.v2.narrow .sideb{writing-mode:horizontal-tb;min-height:0;width:100%}
  .v2 .tfil2{display:flex;flex-wrap:wrap;gap:4px;margin:2px 36px 6px 0}.v2 .chip2{border:1px solid var(--v2line);background:none;border-radius:14px;padding:3px 9px;font:inherit;font-size:12.5px;color:var(--primary-text-color);cursor:pointer;min-height:30px}
  .v2 .chip2.on{background:rgba(3,169,244,.14);border-color:var(--primary-color);color:var(--primary-color)}.v2 .cdot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:middle}
  .v2 .linkb{border:0;background:none;color:var(--primary-color);font:inherit;font-size:13px;padding:4px 0;cursor:pointer}
  .v2 .next .nx{grid-template-columns:44px 1fr 18px}.v2 .nx.done{opacity:.5}.v2 .nx.run{background:rgba(127,181,99,.12)}.v2 .nx em{font-style:normal;text-align:right}.v2 .nx .ok{color:#2e7d32}.v2 .nx .bad{color:var(--v2err)}
  .v2 .nx[role=button]{cursor:pointer}.v2 .tnow2{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--v2err);margin:4px 0}.v2 .tnow2 i{flex:1;height:2px;background:var(--v2err)}.v2 .tnow2.sel{color:#1976d2}.v2 .tnow2.sel i{background:#1976d2}
  .v2 .next h3{padding-right:36px}
  .v2.narrow .house{grid-template-columns:auto minmax(0,1fr)}.v2.narrow .hbtns{grid-column:1/-1;justify-content:flex-start}.v2.narrow .facts{grid-column:1/-1}
  .v2.narrow .rv{grid-template-columns:36px minmax(0,1fr) 54px 40px}.v2.narrow .rv .w,.v2.narrow .rv .mini{grid-column:2/-1}.v2.narrow .rv.fl{grid-template-columns:36px minmax(0,1fr) auto}
  .v2.narrow .vtabs{margin-left:0;width:100%}
  .v2 .rgrid{display:grid;grid-template-columns:210px minmax(0,1fr);gap:14px;align-items:start}
  .v2 .rlist{border:1px solid var(--v2line);border-radius:12px;padding:6px;display:grid;gap:2px;position:sticky;top:8px}
  .v2 .rlist .fl{font-size:12px;color:var(--v2sub);font-weight:600;letter-spacing:.03em;padding:6px 8px 2px}
  .v2 .rlist button{display:flex;align-items:center;gap:6px;border:0;background:none;font:inherit;font-size:14px;color:var(--primary-text-color);text-align:left;padding:7px 8px;border-radius:8px;cursor:pointer;min-height:38px}
  .v2 .rlist button.on{background:rgba(3,169,244,.12)}.v2 .rlist button .rn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .v2 .rlist button small{color:var(--v2sub);font-variant-numeric:tabular-nums}.v2 .rlist .ic{width:20px;text-align:center;flex:none}
  .v2 .rhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}.v2 .rhead h2{margin:0;font-size:20px;font-weight:600}
  .v2 .vbtn.pri{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color,#fff)}
  .v2 .rnow{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-variant-numeric:tabular-nums}.v2 .rnow .big{font-size:30px}.v2 .rnow .s{color:var(--v2sub);font-size:14px}
  .v2 .band{border:1px solid var(--v2line);border-radius:12px;padding:8px 10px;margin-bottom:10px}
  .v2 .bandh{display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--v2sub);margin-bottom:4px}
  .v2 .bandh .lg{display:inline-flex;align-items:center;gap:4px}.v2 .bandh .lg i{display:inline-block;width:12px;height:8px;border-radius:2px}
  .v2 .band svg{display:block;width:100%;overflow:visible}.v2 .band svg .ev{cursor:pointer}
  .v2 .expl{border-top:1px solid var(--v2line);margin-top:6px;padding-top:6px;font-size:13.5px;color:var(--v2sub)}.v2 .expl b{color:var(--primary-text-color)}
  .v2 .expl.o{color:var(--v2org)}.v2 .expl .bt{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
  .v2 .sumrow{display:flex;gap:18px;flex-wrap:wrap;font-size:13.5px;color:var(--v2sub);margin:0 2px 10px}.v2 .sumrow b{color:var(--primary-text-color);font-variant-numeric:tabular-nums}
  .v2 .rtabs{display:flex;gap:2px;border-bottom:1px solid var(--v2line);margin-bottom:10px;overflow-x:auto}
  .v2 .rtabs button{border:0;background:none;font:inherit;padding:9px 14px;color:var(--v2sub);cursor:pointer;border-bottom:2px solid transparent;min-height:40px;white-space:nowrap}
  .v2 .rtabs button.on{color:var(--primary-color);border-bottom-color:var(--primary-color);font-weight:600}
  .v2 .levels{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
  .v2 .lv{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--v2line);border-radius:18px;padding:3px 4px 3px 10px;font-size:14px}
  .v2 .lv i{width:10px;height:10px;border-radius:50%;display:inline-block}.v2 .lv b{font-variant-numeric:tabular-nums;min-width:44px;text-align:right}
  .v2 .lv button{border:1px solid var(--v2line);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:50%;width:32px;height:32px;font:inherit;font-size:16px;cursor:pointer}
  .v2 .pdt{display:grid;grid-template-columns:110px minmax(0,1fr);gap:8px;align-items:center}
  .v2 .pdt .lab{font-size:14px}.v2 .pdt .lab small{display:block;color:var(--v2sub);font-size:12px}
  .v2 .wb{position:relative;height:36px;border-radius:6px;background:var(--v2soft);overflow:hidden}
  .v2 .wb button{position:absolute;top:0;bottom:0;border:0;color:#fff;font:inherit;font-size:11.5px;cursor:pointer;padding:0 0 0 4px;text-align:left;overflow:hidden;white-space:nowrap}
  .v2 .wb button.gap{background:transparent;color:var(--v2sub)}.v2 .wb button.gap:hover{background:rgba(0,0,0,.05)}
  .v2 .wb button.sel{outline:3px dashed var(--primary-text-color);outline-offset:-3px}
  .v2 .wax{display:flex;justify-content:space-between;font-size:11px;color:var(--v2sub)}
  .v2 .pedit{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border:1px solid var(--v2line);border-radius:10px;padding:8px 10px;margin-top:10px}
  .v2 .vinp{font:inherit;font-size:14px;border:1px solid var(--v2line);border-radius:8px;padding:6px 8px;background:var(--card-background-color,#fff);color:var(--primary-text-color);min-height:36px}
  .v2 .vlike{font:inherit;font-size:12px;border:0;background:none;color:var(--primary-color);padding:0;max-width:100%;cursor:pointer}
  .v2 .vhint{color:var(--v2sub);font-size:13px}
  /* 0.15.0: Heizplan mit Feiertag/Urlaub (hz…), einklappbar */
  .hzgrid{display:grid;grid-template-columns:150px minmax(0,1fr);gap:6px 10px;align-items:center;margin-top:10px}
  .v3 .v3edit .pdt{grid-template-columns:190px minmax(0,1fr)} .v3 .v3edit .vlike{width:100%;min-height:32px;font-size:13px}
  .v3.narrow .v3edit .pdt{grid-template-columns:minmax(0,1fr);gap:4px;margin-bottom:6px} .v3.narrow .v3edit .pdt>span:empty{display:none}
  .v3 .v3exp .hist{margin-top:8px}
  .v3.narrow .hzgrid{grid-template-columns:100px minmax(0,1fr);gap:6px 8px}
  .hzl{font-size:13px;line-height:1.25;color:var(--secondary-text-color)} .hzl small{display:block;font-size:12px;font-weight:400} .hzl.td{color:var(--primary-color);font-weight:700}
  .hzl small.h{color:var(--error-color,#b3261e)} .hzl small.v{color:var(--success-color,#2e7d32)}
  .hzbar{position:relative;height:18px;border-radius:5px;overflow:hidden;background:var(--divider-color)} .hzbar i{position:absolute;top:0;bottom:0}
  .hzbar .hznow{width:3px;margin-left:-1px;background:#e53935;box-shadow:0 0 0 1px #fff}
  .hzsep{grid-column:1/-1;border-top:1px solid var(--divider-color);padding-top:6px;margin-top:4px;font-size:13px;font-weight:600}
  .hzax{display:flex;justify-content:space-between;font-size:11px;color:var(--secondary-text-color)}
  .hzinfo{border:1px solid var(--divider-color);border-radius:10px;background:var(--card-background-color,#fff);padding:8px 12px;margin-top:10px;font-size:13px} .hzinfo .linkbtn{min-height:36px}
  .hzf{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;width:100%;min-height:44px;border:0;border-top:1px solid var(--divider-color);background:none;color:var(--primary-text-color);font:inherit;font-size:14px;text-align:left;padding:6px 0;margin-top:10px;cursor:pointer}
  .hzf small{color:var(--secondary-text-color);font-size:13px} .hzf .hzc{width:14px;color:var(--primary-color)}
  .hzseg{display:flex;gap:6px;flex-wrap:wrap} .hzerr{color:var(--error-color);font-size:13px;margin-top:6px}
  .hzrow{display:flex;justify-content:space-between;align-items:center;gap:8px 16px;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid var(--divider-color)} .hzrow>span:first-child{flex:1 1 220px;min-width:0} .hzrow b{font-weight:500} .hzrow small{display:block;color:var(--secondary-text-color);font-size:13px}
  .v2 .save{position:sticky;bottom:0;display:flex;gap:8px;align-items:center;border:1px solid var(--v2line);border-radius:12px;padding:8px 10px;margin-top:12px;background:var(--card-background-color,#fff);box-shadow:0 -2px 8px rgba(0,0,0,.08)}
  .v2 .save .err{color:var(--v2err);font-size:13.5px}
  .v2 .v2set{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;align-items:start}
  .v2 .v2col{display:flex;flex-direction:column;gap:12px;min-width:0}
  .v2 .winsub{font-weight:600;margin:12px 0 4px}
  .v2 .winrow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0}
  .v2 .winrow select{width:auto}
  .v2 .winopen{color:#d9534f;font-weight:600}
  .v2 .winhint{background:var(--v2soft);border-radius:8px;padding:8px 10px;font-size:13px;margin-top:10px}
  .v2 .winhint.warn{background:#fff4e0;color:#8a5a00}
  .v2 .tag.win{background:#e1effa;color:#1f6fa3}
  .v2 .v2box{border:1px solid var(--v2line);border-radius:12px;padding:10px 12px;min-width:0}.v2 .v2box h3{margin:0 0 8px;font-size:15px}
  .v2 .v2box h3.step{margin:0 0 8px;font-size:15px}.v2 .v2box h3.step b{display:none}.v2 .v2set > .sec{border:1px solid var(--v2line);border-radius:12px;padding:10px 12px;margin:0;grid-column:1/-1}
  .v2 .vbtn.on{background:rgba(3,169,244,.14);border-color:var(--primary-color);color:var(--primary-color)}
  .v2 .house.isprev{outline:2px dashed #1976d2;outline-offset:2px}
  .v2 .pvchg{border-color:#1976d2!important;background:rgba(25,118,210,.05)}.v2 .mini s.pv{background:#1976d2}
  .v2 .hfloor{font-size:12px;color:var(--v2sub);margin:2px 0 4px;letter-spacing:.03em}.v2 .vpill .pn{opacity:.65}
  .v2 .hgrp{display:inline-flex;gap:6px;align-items:center;font-size:13.5px;color:var(--v2sub);cursor:pointer}
  .v2 .hfl .t{align-items:center}.v2 .fst{font-size:18px;font-weight:600;margin-right:6px}.v2 .rv.hfl .fst{font-size:15px}.v2 .tag.v{background:#1976d2;color:#fff}
  .v2 .mini s.pv{background:#1976d2;width:2px;z-index:2}
  .v2 .panel.v2prev .ovtime,.v2 .panel.v2modes .modes{margin:0}
  .v2 .gbars{display:flex;align-items:flex-end;gap:2px;height:60px;margin-top:6px}.v2 .gbars i{flex:1;background:#e8833a;border-radius:2px 2px 0 0;min-height:2px}
  .v2 .gax{display:flex;justify-content:space-between;font-size:11px;color:var(--v2sub);margin:2px 0 4px}.v2 .warnc{color:var(--v2org)}
  .v2 .fmini{display:flex;position:relative;overflow:visible}.v2 .fmini i{display:block;height:100%;position:static;flex:none}
  .v2 .fmini b.fm{position:absolute;top:-1px;font-size:10px;transform:translateX(-50%);color:var(--primary-text-color)}
  .v2 .fsw{display:inline-flex;align-items:center;gap:4px;font-size:12px;color:var(--v2sub);margin-left:6px;cursor:pointer}.v2 .fsw input{margin:0}
  .v2 .tag.ok{background:#e3f3e6;color:#2e7d32}
  .v2 .v2box .acbox{margin:0}.v2 .v2box h3 .modebar{font-weight:400}
  .v2 .erow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0;font-size:14px}.v2 .erow > span:first-child{color:var(--v2sub)}
  .v2 .vinp.n{width:90px;text-align:right}.v2 .verdict{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--v2soft);font-size:13.5px}
  .v2 pre.code{background:var(--v2soft);border-radius:8px;padding:8px 10px;font-size:12.5px;overflow:auto}
  .v2 .rlist .tag{font-size:10px;padding:0 6px;flex:none}.v2 .rlist button{overflow:hidden}.v2 .rlist button .rn{white-space:normal}
  .v2.rc2 .tile{cursor:pointer;border:0;padding:0;box-shadow:none;background:none}.v2 .rc2ctl{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}.v2 .rc2ctl b{min-width:52px;text-align:center;font-size:18px;font-variant-numeric:tabular-nums}
  .v2 .vbtn:disabled{opacity:.45;cursor:default}.v2 .v2hint{margin:0 0 10px}.v2 .v2hint.tip .hintrow{background:var(--v2soft)}.v2 .olp{color:#a15c00;white-space:nowrap}.v2 .bsw{display:inline-flex;gap:4px;margin-left:10px}.v2 .bsw button{font:inherit;font-size:12px;border:1px solid var(--v2line);background:none;color:var(--primary-text-color);border-radius:12px;padding:1px 9px;cursor:pointer}.v2 .bsw button.on{background:var(--primary-color);color:#fff;border-color:var(--primary-color)}.v2 .v2hint .foreign,.v2 .v2hint .warnbox{margin:0}
  /* 0.12.5 Funk (Entwurf „Funk“ 2) */
  .v2 .fk2{display:grid;gap:12px}.v2 .fk2 .v2box{margin:0}.v2 .fk2 h3{font-size:16px;font-weight:500;margin:0 0 8px}
  .v2 .fk2range{gap:6px}.v2 .fk2own{margin-top:8px;gap:10px}.v2 .fk2own input,.v2 .fk2add input{font-size:16px}
  .v2 .fk2verdict{font-size:17px;line-height:1.45;margin:12px 0 4px}.v2 .fk2verdict b{font-weight:600}
  .v2 .fk2figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5em,1fr));gap:10px;margin-top:10px}
  .v2 .fk2fg{border-left:3px solid var(--v2line);padding:2px 0 2px 10px}.v2 .fk2fg b{display:block;font-size:24px;font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums}.v2 .fk2fg small{color:var(--v2sub);font-size:12.5px}
  .v2 .fk2fg.ok{border-color:var(--success-color,#43a047)}.v2 .fk2fg.warn{border-color:var(--warning-color,#ffa600)}.v2 .fk2fg.bad{border-color:var(--error-color,#db4437)}.v2 .fk2fg.off{border-color:var(--disabled-text-color,#9aa0a6)}
  .v2 .fk2 i.ok{background:var(--success-color,#43a047)}.v2 .fk2 i.warn{background:var(--warning-color,#ffa600)}.v2 .fk2 i.bad,.v2 .fk2 i.lost{background:var(--error-color,#db4437)}.v2 .fk2 i.off{background:var(--disabled-text-color,#9aa0a6)}.v2 .fk2 i.none{background:var(--v2soft)}
  .v2 .fk2a{margin-top:10px;display:grid;gap:3px}
  .v2 .fk2ln{display:grid;grid-template-columns:minmax(90px,230px) minmax(0,1fr);gap:8px;align-items:center}
  .v2 .fk2ln.sel .fk2nm .l{color:var(--primary-color);font-weight:600}
  .v2 .fk2nm{border:0;background:none;font:inherit;color:var(--primary-text-color);text-align:left;padding:0;cursor:pointer;min-height:24px;overflow:hidden}.v2 .fk2nm span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v2 .fk2nm .l{font-size:13.5px}.v2 .fk2nm .s{display:none}
  .v2 .fk2cells{display:grid;gap:2px;height:20px}.v2 .fk2cells i{border-radius:2px;cursor:pointer;min-width:1px}.v2 .fk2cells i.off{opacity:.8}
  .v2 .fk2ax{position:relative;height:34px;font-size:12px;color:var(--v2sub)}.v2 .fk2ax > span{position:absolute;top:2px;white-space:nowrap}
  .v2 .fk2mk{position:absolute;top:-6px;bottom:0;width:2px;background:var(--primary-color)}.v2 .fk2mk span{position:absolute;top:20px;left:4px;white-space:nowrap;font-style:normal;color:var(--primary-color);font-size:12px}.v2 .fk2mk.r span{left:auto;right:4px}
  .v2 .fk2a{position:relative}.v2 .fk2ov{position:absolute;inset:-4px 0 0 0;display:grid;grid-template-columns:minmax(90px,230px) minmax(0,1fr);gap:8px;pointer-events:none}.v2 .fk2ov > div{position:relative}
  .v2 .fk2ov .fk2mk{top:0;bottom:0}.v2 .fk2ov .fk2mk span{top:auto;bottom:0}
  .v2 .fk2leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:12.5px;color:var(--v2sub)}.v2 .fk2leg i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:5px}.v2 .fk2leg i.mk{background:var(--primary-color);width:3px}.v2 .fk2leg i.rvl{background:var(--primary-color);height:3px;vertical-align:3px}
  .v2 .fk2b{display:grid;grid-template-columns:34px minmax(0,1fr) 44px;gap:6px;margin-top:10px}.v2 .fk2b.ax{margin-top:0}
  .v2 .fk2y{display:flex;flex-direction:column;justify-content:space-between;font-size:12px;color:var(--v2sub);text-align:right;height:200px}.v2 .fk2y.r{text-align:left}.v2 .fk2y.r span:nth-child(2){margin-bottom:auto;margin-top:26px}
  .v2 .fk2plot{position:relative;height:200px;border-bottom:1px solid var(--v2line)}.v2 .fk2pm{position:absolute;inset:0;pointer-events:none}.v2 .fk2pm .fk2mk{top:0;bottom:-12px}.v2 .fk2pm .fk2mk span{display:none}.v2 .fk2g80{position:absolute;left:0;right:0;top:20%;border-top:1px dashed var(--warning-color,#ffa600)}
  .v2 .fk2bars{position:absolute;inset:0;display:grid;gap:2px}.v2 .fk2col{position:relative}
  .v2 .fk2col .st{position:absolute;left:0;right:0;bottom:0;top:0;display:flex;flex-direction:column;justify-content:flex-end}.v2 .fk2col .st i{display:block}
  .v2 .fk2col s{position:absolute;left:20%;right:20%;height:3px;margin-bottom:-1px;background:var(--primary-color);border-radius:2px}
  .v2 .fk2col u{position:absolute;left:0;right:0;bottom:-10px;height:6px;text-decoration:none}.v2 .fk2col u.on{background:var(--disabled-text-color,#9aa0a6)}
  .v2 .fk2scroll{overflow-x:auto}.v2 .fk2t{width:100%;border-collapse:collapse;font-size:14px}
  .v2 .fk2t th{font-weight:500;font-size:12.5px;color:var(--v2sub);text-align:left;padding:6px 8px;border-bottom:1px solid var(--v2line);vertical-align:bottom}
  .v2 .fk2t td{padding:8px;border-bottom:1px solid var(--v2line);vertical-align:top}.v2 .fk2t .n{text-align:right;white-space:nowrap}.v2 .fk2t small{display:block;color:var(--v2sub);font-size:12.5px}
  .v2 .fk2t tbody tr{cursor:pointer}.v2 .fk2t tbody tr:hover td,.v2 .fk2t tr.sel td{background:rgba(3,169,244,.08)}
  .v2 .fk2p{display:inline-block;border-radius:10px;padding:1px 8px;font-size:12.5px;white-space:nowrap}.v2 .fk2p.ok{background:var(--v2okbg);color:var(--v2ok)}.v2 .fk2p.warn{background:var(--v2orgbg);color:var(--v2org)}.v2 .fk2p.bad{background:var(--v2errbg);color:var(--v2err)}.v2 .fk2p.idle{background:var(--v2soft);color:var(--v2sub)}
  .v2 .fk2help{margin-top:10px}.v2 .fk2help summary{cursor:pointer;color:var(--primary-color);padding:4px 0}.v2 .fk2help dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 14px;margin:8px 0;font-size:14px}.v2 .fk2help dt{font-weight:600}.v2 .fk2help dd{margin:0}
  .v2 .fk2det p{margin:4px 0}.v2 .fk2ev{list-style:none;padding:0;margin:8px 0 0}.v2 .fk2ev li{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:12px;padding:5px 0;border-top:1px solid var(--v2line);font-size:14px}.v2 .fk2ev .t{color:var(--v2sub);white-space:nowrap;font-variant-numeric:tabular-nums}
  .v2 .fk2mkc{display:inline-flex;align-items:center;gap:2px}.v2 .fk2x{border:0;background:none;color:var(--v2sub);cursor:pointer;min-width:32px;min-height:32px;font:inherit}
  .v2 .fk2add{gap:8px}.v2 .fk2err{color:var(--v2err);font-size:13px}
  @container (max-width:620px){
    .v2 .fk2ln,.v2 .fk2ov{grid-template-columns:76px minmax(0,1fr)}.v2 .fk2nm .l{display:none}.v2 .fk2nm .s{display:block;font-size:12.5px}
    .v2 .fk2help dl{grid-template-columns:minmax(0,1fr)}
    .v2 .fk2t thead{display:none}.v2 .fk2t tr{display:grid;padding:8px 0;border-bottom:1px solid var(--v2line)}.v2 .fk2t td{display:flex;justify-content:space-between;gap:12px;border:0;padding:2px 0;text-align:right}
    .v2 .fk2t td::before{content:attr(data-l);color:var(--v2sub);text-align:left}.v2 .fk2t td:first-child{display:block;text-align:left;font-weight:600}.v2 .fk2t td small{display:inline;margin-left:6px}
  }
  .v2.narrow .rgrid{grid-template-columns:1fr}.v2.narrow .rlist{display:none}.v2.narrow .pdt{grid-template-columns:78px minmax(0,1fr)}
`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const num = (v, d = 1) => (v == null || v === "" || isNaN(v) ? "–" : Number(v).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }));
const hm = (iso) => { if (!iso) return ""; const d = new Date(iso); return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); };
/** Schrittnummern aus dem v1-Editor („4 · Bedienteile“) weglassen – in UI v2 stehen die Teile in Reitern. */
const noStep = (h) => h.replace(/<h3 class="step"><b>\d+<\/b>\s*·\s*/g, '<h3 class="step">').replace(/<h3 class="step">\s*·\s*/g, '<h3 class="step">');
/** 0.10.2: „heute 08:09“, „gestern 08:09“, „morgen 07:00“, „Fr 16:39“ */
const when = (iso, nowIso) => {
  if (!iso) return "";
  const t = new Date(iso), n = new Date(nowIso || Date.now()), d0 = new Date(n); d0.setHours(0, 0, 0, 0);
  const dd = Math.floor((new Date(t).setHours(0, 0, 0, 0) - d0.getTime()) / 864e5);
  const day = dd === 0 ? "heute" : dd === -1 ? "gestern" : dd === 1 ? "morgen" : t.toLocaleDateString("de-DE", { weekday: "short" });
  return `${day} ${hm(iso)}`;
};
/** 0.14.0: Uhrzeit, bei anderem Tag mit Tag („morgen 07:00“). */
const hmDay = (iso, nowIso) => { if (!iso) return ""; const t = new Date(iso), n = new Date(nowIso || Date.now()); return t.toDateString() === n.toDateString() ? hm(iso) : when(iso, nowIso); };
const num0 = (v) => v == null || isNaN(v) ? "–" : Number(v).toLocaleString("de-DE", { maximumFractionDigits: 2 });
const minHm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** 0.12.0: UI v3 – nur eigene Klassen (v3…) bzw. unter .v3, damit nichts mit v1/v2 kollidiert. */
const CSS3 = `
  .v3{--v2line:var(--divider-color,#e3e5e8);--v2soft:var(--secondary-background-color,#f3f4f6);--v2sub:var(--secondary-text-color,#6b6f76);
    --v2org:#b45309;--v2orgbg:rgba(232,131,58,.16);--v2err:var(--error-color,#c62828);--v2errbg:rgba(219,68,55,.13);--v2ok:#2e7d32;--v2okbg:rgba(46,125,50,.12)}
  .v3 .v3nm{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;white-space:normal}
  .v3 .v3nm .tag{display:inline-flex;font-size:11.5px;font-weight:600;border-radius:6px;padding:0 6px;white-space:nowrap}
  .v3 .v3nm .tag.o{background:var(--v2orgbg);color:var(--v2org)} .v3 .v3nm .tag.r{background:var(--v2errbg);color:var(--v2err)} .v3 .v3nm .tag.g{background:var(--v2soft);color:var(--v2sub);border:1px solid var(--v2line)} .v3 .v3nm .tag.v{background:#e3eefc;color:#1976d2}
  /* 0.13.2: Ablaufzeile Ist | Soll wie bei Räumen, Symbol mit Ring/✋/🤖/⚠️ */
  .v3 .ovr2.fl.v3f{grid-template-columns:40px minmax(0,1fr) 64px 60px minmax(0,1.6fr) 14px}
  .v3 .ovr2.v3f .num{white-space:nowrap} .v3 .ovr2.v3f .num.v3ist-h{color:#e8772e} .v3 .ovr2.v3f .num.v3ist-a{color:#7b61c9}
  .v3 .v3dv{font-weight:600} .v3 .v3dv.h{color:#e8772e} .v3 .v3dv.a{color:#7b61c9} .v3 .v3dv.er{color:var(--v2err)} .v3 .v3dv.rt{color:var(--v2org)} .v3 .ovr2 .fx2 small:has(.v3why){white-space:normal}
  .v3 .hint.lbad,.v2 .lbad{color:var(--v2err)}
  .v3 .v3fi{position:relative;width:36px;height:36px;font-size:20px;display:grid;place-items:center;padding:0;justify-self:center}
  .v3 .v3fi.isoff .v3em{filter:grayscale(1);opacity:.45}
  .v3 .v3ring{position:absolute;inset:0;border-radius:50%;padding:2.5px;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);pointer-events:none}
  .v3 .v3bdg{position:absolute;right:-5px;bottom:-5px;font-size:12px;line-height:1;background:var(--card-background-color,#fff);border-radius:50%;padding:1.5px;box-shadow:0 0 0 1px var(--v2line);pointer-events:none}
  .v3 .v3devs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
  .v3 .v3dev{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--v2line);border-radius:16px;padding:4px 10px;min-height:32px;background:var(--card-background-color);color:var(--primary-text-color);font:inherit;font-size:13px;cursor:pointer}
  .v3 .v3dev .dot{width:9px;height:9px;border-radius:50%}
  .v3 .v3dvbox{border-left:4px solid #e8772e;background:var(--card-background-color);border-radius:6px;padding:8px 12px;margin:0 0 8px;font-size:13.5px} .v3 .v3dvbox.a{border-color:#7b61c9}
  @media (max-width: 700px){.v3 .ovr2.fl.v3f{grid-template-columns:36px minmax(0,1fr) 58px 52px 10px}.v3 .ovr2.fl.v3f .fx2{grid-column:2/-1}}
  .v3 .ovr2 .why:has(.mbar){flex-wrap:wrap;row-gap:3px}.v3 .ovr2 .why .mbar{flex-basis:100%}  /* 0.14.1: Tagesband bei Räumen */
  .v3 .v3r.open{background:var(--v2soft)}
  .v3 .v3r.v3hl{box-shadow:inset 4px 0 0 var(--primary-color);background:rgba(3,169,244,.10)}
  .v3 .v3bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:2px 0 6px}
  .v3 .v3tog{border:1px solid var(--v2line);background:var(--card-background-color);color:var(--primary-text-color);border-radius:14px;padding:3px 10px;font:inherit;font-size:13px;cursor:pointer;min-height:32px}
  .v3 .v3sum{font-size:12.5px;color:var(--v2sub)} .v3 .sp{flex:1}
  .v3 .v3panel{border:1px solid var(--v2line);border-radius:10px;padding:8px 10px;margin:4px 0 8px;display:flex;flex-direction:column;gap:6px}
  .v3 .v3panel>div{display:flex;gap:6px;flex-wrap:wrap;align-items:center} .v3 .v3l{width:96px;font-size:12.5px;color:var(--v2sub)}
  .v3 .v3panel label{font-size:13px;color:var(--v2sub)} .v3 .v3panel select{font:inherit;font-size:13px;border:1px solid var(--v2line);border-radius:7px;padding:2px 4px;margin-left:3px;background:var(--card-background-color);color:var(--primary-text-color)}
  .v3 .v3l1>.ovgh{padding-left:14px} .v3 .v3l1>.ovgh b{font-size:12.5px} .v3 .v3l2>.ovgh{padding-left:28px} .v3 .v3l2>.ovgh b{font-size:12px;font-weight:600}
  .v3 .v3exp{padding:8px 12px 12px 52px;border-bottom:1px solid var(--v2line);background:var(--v2soft)}
  .v3.narrow .v3exp{padding:8px}
  .v3 .v3exp .actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px}
  /* 0.13.1: Schalter aktiv/pausiert in UI v3 (aufgeklappte Zeile liegt unter .v3, der Editor unter .v2) – große Tippfläche */
  .v3fsw .fsw{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:4px 14px;margin:0;border:1px solid var(--divider-color,#e3e5e8);border-radius:20px;background:var(--card-background-color,#fff);font-size:14px;color:var(--primary-text-color);cursor:pointer;white-space:nowrap}
  .v3fsw .fsw input{width:18px;height:18px;margin:0}
  .v3fsw .himp.fsw{border:1px dashed #faaf40;background:rgba(250,175,64,.1);font:inherit;font-size:14px}
  .v2 .fzst{margin-top:12px;padding-top:10px;border-top:1px dashed var(--v2line)}.v2 .fzst .vhint{margin-top:6px}
  .v3 .v3wk{display:grid;grid-template-columns:28px 1fr;gap:3px 8px;align-items:center;font-size:12px;color:var(--v2sub);max-width:760px}
  .v3 .v3wk .wb{height:12px;border-radius:4px} .v3 .v3wk .td{color:var(--primary-color);font-weight:700}
  .v3 .v3ax{display:flex;justify-content:space-between;font-size:11px;color:var(--v2sub);margin-left:36px;max-width:724px}
  .v3 .v3edit{border:2px solid var(--primary-color);border-radius:12px;margin:6px 6px 10px;overflow:hidden;background:var(--card-background-color)}
  .v3 .v3new{padding:0 10px 10px}
  .v3 .v3ebar{display:flex;gap:10px;align-items:center;background:var(--primary-color);color:var(--text-primary-color,#fff);padding:8px 12px;flex-wrap:wrap}
  .v3 .v3new .v3ebar{margin:0 -10px 8px}
  .v3 .v3ebar b{font-size:15px} .v3 .v3dirty{font-size:13px} .v3 .v3err{font-size:13px;background:rgba(255,255,255,.2);border-radius:6px;padding:1px 6px}
  .v3 .v3eb{border:1px solid #fff;background:transparent;color:inherit;border-radius:16px;padding:5px 14px;font:inherit;font-size:14px;cursor:pointer;min-height:34px}
  .v3 .v3eb.pri{background:#fff;color:var(--primary-color);font-weight:600} .v3 .v3eb[disabled]{opacity:.55;cursor:default}
  .v3 .v3edit .rtabs{padding:0 10px} .v3 .v3ebody{padding:10px}
  .v3 .v3dlgbg{position:fixed;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.35)}
  .v3 .v3dlg{background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:16px;width:min(560px,94vw);max-height:90vh;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.3)}
  .v3 .v3dh{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--v2line)} .v3 .v3dh b{font-size:17px}
  .v3 .v3x{border:0;background:none;font-size:20px;cursor:pointer;color:inherit;min-width:40px;min-height:40px}
  .v3 .v3db{padding:12px 16px 16px} .v3 .v3db h3{font-size:14px;margin:14px 0 4px}
  .v3 .facts2{display:flex;gap:18px;flex-wrap:wrap} .v3 .facts2 small{display:block;color:var(--v2sub);font-size:12px} .v3 .facts2 b{font-size:18px} .v3 .facts2 span{display:block;font-size:12.5px;color:var(--v2sub)}
  .v3 .v3rng{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px} .v3 .v3rng .chip{border:1px solid var(--v2line);background:var(--card-background-color);color:var(--primary-text-color);border-radius:14px;padding:3px 10px;font:inherit;font-size:13px;cursor:pointer;min-height:32px} .v3 .v3rng .chip.on{background:var(--primary-color);color:#fff;border-color:var(--primary-color)}
  .v3 .v3lbars{display:flex;align-items:flex-end;gap:2px;height:90px;margin-top:6px}
  .v3 .v3lb{flex:1;height:100%;display:flex;align-items:flex-end;gap:1px} .v3 .v3lb i{flex:1;background:#e8833a;border-radius:2px 2px 0 0} .v3 .v3lb i.pv{background:#c9ccd1}
  .v3 .v3lax{display:flex;gap:2px;font-size:10.5px;color:var(--v2sub);margin:2px 0 6px} .v3 .v3lax span{flex:1;text-align:center;white-space:nowrap;overflow:visible}
  .v3 .v3gr{display:grid;grid-template-columns:minmax(90px,1fr) 2fr 80px 40px;gap:8px;align-items:center;font-size:13.5px;padding:3px 0}
  .v3 .v3gr small{color:var(--v2sub);text-align:right} .v3 .v3gbar{height:8px;background:var(--v2soft);border-radius:4px;overflow:hidden} .v3 .v3gbar i{display:block;height:100%;background:#e8833a}
  .v3 .v3adds{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px}
  .v3.narrow .ovr2 .chev{display:none}
  /* 0.12.4: rechte Spalte „Heute“ einklappbar (Mechanik aus UI v2, Inhalt bleibt die v3-Spalte) */
  .v3 .ovgrid.col{grid-template-columns:minmax(0,1fr) 44px}
  .v3 .v3side{position:relative}
  .v3 .v3sx{position:absolute;top:2px;right:2px;border:1px solid var(--v2line);background:var(--card-background-color,#fff);color:var(--v2sub);border-radius:8px;width:30px;height:30px;cursor:pointer;font-size:16px;z-index:1}
  .v3 .v3sidec{display:flex;justify-content:center;align-items:flex-start;padding-top:12px}
  .v3 .v3sideb{writing-mode:vertical-rl;border:1px solid var(--v2line);background:var(--card-background-color,#fff);color:var(--primary-color);border-radius:10px;padding:12px 6px;min-height:120px;font:inherit;font-size:14px;cursor:pointer}
  @media (max-width:900px){.v3 .ovgrid.col{grid-template-columns:1fr} .v3 .v3sidec{padding-top:0} .v3 .v3sideb{writing-mode:horizontal-tb;min-height:40px;width:100%}}
`;
/** 0.15.0: Zeilen im Heizplan (Reihenfolge wie engine.DAY_TYPES + SPECIAL_TYPES) */
const HZ_ROWS = [["wd", "Mo–Fr"], ["sa", "Samstag"], ["so", "Sonntag"], ["hol", "Feiertag"], ["vw", "Urlaub Mo–Fr"], ["ve", "Urlaub Sa/So"]];
const HZ_SPEC = ["hol", "vw", "ve"];
const HZ_WIE = { wd: "wie Mo–Fr", sa: "wie Samstag", so: "wie Sonntag", vw: "wie Urlaub Mo–Fr" };
/** 0.14.0: Ablauf-Karte fürs Dashboard – eigene Klassen (fc…), richtet sich nach der Breite der Karte. */
const FCSS = `
  .fc{container-type:inline-size} .fc .fcttl{font-weight:600;font-size:16px;padding:0 0 6px}
  .fc .fcerr{color:var(--v2err);font-size:13px;padding:4px 0}
  .fc .fcoff{opacity:.55}
  .fc .fcrow{display:grid;grid-template-columns:40px minmax(0,1fr) 64px 56px minmax(0,1.5fr);gap:4px 10px;align-items:center;padding:6px 0;cursor:pointer}
  .fc .fcitem+.fcitem{border-top:1px solid var(--v2line);margin-top:4px;padding-top:6px}
  .fc .fcrow+.fcrow,.fc .fcstd+.fcstd,.fc .fctab+.fctab{border-top:1px solid var(--v2line);margin-top:4px;padding-top:8px}
  .fc .fcnm{display:flex;flex-direction:column;min-width:0}.fc .fcnm b{font-weight:500;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fc .fcnm small{font-size:12px;color:var(--v2sub)}
  .fc .fcnum{display:flex;flex-direction:column;align-items:flex-end;font-weight:500;white-space:nowrap}.fc .fcnum small{font-size:11px;color:var(--v2sub);font-weight:400}
  .fc .fcnum.v3ist-h b{color:#e8772e} .fc .fcnum.v3ist-a b{color:#7b61c9}
  .fc .fcfx{display:flex;flex-direction:column;gap:3px;min-width:0}.fc .fcfx small{font-size:12px;color:var(--v2sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fc .fcin{padding:4px 0 6px 50px}
  .fc .fcacts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .fc .fcb{font:inherit;font-size:14px;border:1px solid var(--v2line);background:var(--card-background-color);color:var(--primary-text-color);border-radius:10px;padding:8px 12px;min-height:44px;cursor:pointer}
  .fc .fcb.pri{background:var(--primary-color);border-color:var(--primary-color);color:#fff}.fc .fcb.on{border-color:var(--primary-color);color:var(--primary-color)}
  .fc .fckg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.fc .fckg .fckn{border:1px solid var(--v2line);border-radius:12px;min-height:56px}
  .fc .fckn .v3fi{width:36px;height:36px;font-size:19px}
  .fc .fckn .v3dv{font-weight:600}
  .fc .fctab{display:flex;flex-direction:column;gap:8px}
  .fc .fcth{display:flex;align-items:center;gap:10px}.fc .fcth b{font-size:20px;font-weight:500}.fc .fcth .v3fi{width:52px;height:52px;font-size:28px}
  .fc .fcbig{display:flex;justify-content:center;gap:40px;padding:6px 0}.fc .fcbig .fcnum{align-items:center}.fc .fcbig .fcnum b{font-size:40px;line-height:1.1}.fc .fcbig .fcnum small{font-size:13px}
  .fc .fcline{text-align:center;font-size:14px;color:var(--v2sub)}
  .fc-tablet .fcacts{justify-content:center}.fc-tablet .fcb{font-size:16px;min-height:52px;padding:10px 16px}
  .fc .fcday small{font-size:12px;color:var(--v2sub)} .fc .fcday .mbar{height:12px;margin-top:4px}
  .fc .mbar{position:relative;display:block;height:8px;border-radius:4px}.fc .mbar i{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--error-color,#d93025)}
  .fc .v3ax{display:flex;justify-content:space-between;font-size:11px;color:var(--v2sub);margin-top:2px}
  .fc .fcico{width:40px;height:40px;font-size:22px;display:grid;place-items:center;padding:0;border:0;background:none;cursor:pointer;justify-self:center} .fc span.fcico{cursor:default}
  .fc .fcth .fcico{width:52px;height:52px;font-size:30px}
  .fc .fcwhy{flex-direction:row;align-items:center;gap:4px 8px;flex-wrap:wrap}.fc .fcwhy .mbar{flex-basis:100%}.fc .fclvl{flex:none;color:#fff;font-size:12px;padding:2px 9px;border-radius:11px}
  .fc .fcth .sp{flex:1}
  .fc .fcq{font:inherit;font-size:14px;border:1px solid var(--v2line);background:var(--card-background-color);color:var(--primary-text-color);border-radius:16px;padding:7px 12px;min-height:40px;cursor:pointer}.fc .fcq.on{border-color:var(--primary-color);color:var(--primary-color)}
  .fc .fcpm{width:44px;height:44px;border-radius:50%;border:1px solid var(--v2line);background:var(--card-background-color);color:var(--primary-text-color);font-size:22px;line-height:1;cursor:pointer}.fc .fcpm.big{width:56px;height:56px;font-size:28px}
  .fc .fcrc{align-items:center}.fc .fcv{min-width:64px;text-align:center;font-size:19px;font-variant-numeric:tabular-nums}
  .fc .rcask{margin-top:8px}
  @container (max-width:520px){
    .fc .fcwhy{flex-wrap:wrap}
    .fc .fcrow{grid-template-columns:40px minmax(0,1fr) 58px 50px;grid-template-areas:"i n a b" "i x x x"}
    .fc .fcrow>.v3fi,.fc .fcrow>.fcico{grid-area:i}.fc .fcrow>.fcnm{grid-area:n}.fc .fcrow>.fcnum:nth-of-type(2){grid-area:a}.fc .fcrow>.fcnum:nth-of-type(3){grid-area:b}.fc .fcrow>.fcfx{grid-area:x}
    .fc .fcin{padding-left:0}
  }
`;
/** 0.14.1: Zeitleisten-Karte */
const TLCSS = `
  .tl .tlhd{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.tl .tlhd b{font-size:16px;flex:1}.tl .tlhd small{color:var(--v2sub)}
  .tl .tldone{font:inherit;font-size:13px;color:var(--primary-color);background:none;border:0;cursor:pointer;padding:4px 0 4px 64px;min-height:32px}
  .tl .tlnow{display:flex;align-items:center;gap:8px;color:var(--error-color,#d93025);font-size:13px;font-weight:600;margin:4px 0}.tl .tlnow hr{flex:1;border:0;border-top:2px solid var(--error-color,#d93025);margin:0}
  .tl .tlev{display:grid;grid-template-columns:52px 12px minmax(0,1fr);gap:8px;align-items:center;margin:5px 0}
  .tl .tlev .t{font-weight:600;text-align:right;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;line-height:1.1}.tl .tlev .t small{font-weight:400;font-size:11px;color:var(--v2sub)}
  .tl .tlev .dot{width:10px;height:10px;border-radius:50%;background:#f5a623}.tl .tlev .dot.h{background:#e07b39}
  .tl .tlev .b{display:flex;align-items:center;gap:10px;background:var(--v2soft);border:0;border-radius:10px;padding:7px 10px;text-align:left;font:inherit;color:inherit;cursor:pointer;min-height:44px;width:100%}
  .tl .tlev .b .emo{font-size:20px}.tl .tlev .tx{display:flex;flex-direction:column;min-width:0}.tl .tlev .tx b{font-weight:500;font-size:14.5px}.tl .tlev .tx small{font-size:12.5px;color:var(--v2sub);overflow:hidden;text-overflow:ellipsis}
  .tl .tlev.past{opacity:.55}.tl .tlev.past .dot{background:var(--v2sub)}
  .tl .tlsep{height:1px;background:var(--v2line);margin:10px 0}
  .tl .tlbands{display:grid;grid-template-columns:minmax(80px,140px) minmax(0,1fr);gap:6px 10px;align-items:center}
  .tl .tlbands .n{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tl .tlb{cursor:pointer;display:block}.tl .tlb .mbar{height:14px}
  .tl .tltip{font-size:13px;color:var(--v2sub);margin-top:6px;min-height:18px}
`;

/** Methoden, die auf HomeRhythmCard.prototype gelegt werden (Präfix _v2). */
const M = {
  _v2State() {
    if (!this._v2) this._v2 = { tab: this._pref("v2Start", "house"), lay: this._pref("v2Lay", "tiles"), hf: "all", mel: false, fold: new Set(this._pref("v2Fold", [])), days: {} };
    return this._v2;
  },

  /** Ganzer Inhalt der großen Karte in UI v2. */
  _v2Html(S, shared) {
    const st = this._v2State();
    const narrow = this.clientWidth && this.clientWidth < 620;
    const tabs = [["house", "Haus"], ["rooms", "Räume"], ["flows", "Abläufe"], ["setup", "Einrichtung"]];
    const body = st.tab === "house" ? this._v2House(S) : st.tab === "rooms" ? this._v2Rooms(narrow) : st.tab === "flows" ? this._v2Flows(narrow) : st.tab === "setup" ? this._v2Setup(narrow) : this._v2Soon(tabs.find(([k]) => k === st.tab)[1]);
    return `<style>${CSS}</style><div class="v2 ${narrow ? "narrow" : ""}">
      <div class="vtop"><div class="title">${shared.WORDMARK}${this._admin ? `<button class="gear" data-a="nav" data-v="/config/integrations/integration/home_rhythm" title="HomeRhythm in Home Assistant konfigurieren">⚙️</button>` : ""}</div>
        ${this._v2UiSwitch()}
        <div class="vtabs">${tabs.map(([k, l]) => `<button data-a="v2tab" data-v="${k}" class="${st.tab === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      ${body}</div>`;
  },

  /** Umschalter „UI v1 | UI v2“ – auch in UI v1 oben eingeblendet. */
  _v2UiSwitch() {
    return this._uiSwitchHtml("vseg ui");  // 0.12.0: sichtbare Oberflächen aus Einrichtung → Anzeige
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
    if (this._ownSensor(r).length) return ["r", "misst selbst", this._ownWhy(r)];
    { const wt = this._winText(r); if (wt) return ["win", "🪟 Fenster", wt]; }  // 0.13.0
    if (this._radioYellow(r).length) return ["o", "Funk", this._attentionWhy(r)];
    if ((r.hints || []).length) return ["o", "fremd gesteuert", (r.hints[0] || {}).text || ""];
    if (r.kind_hint) return ["o", "Art passt nicht", "Art passt nicht zu den Thermostaten"];
    const low = (r.devices || []).filter((x) => x.battery_low);
    if (low.length) return ["g", low[0].battery != null ? `Batterie ${num(low[0].battery, 0)} %` : "Batterie", low.map((x) => x.name).join(", ")];
    return null;
  },

  /** 0.12.6: Thermostate, die nach ihrem eigenen Fühler regeln statt nach dem Raumwert. */
  _ownSensor(r) {
    return (r.climates || []).filter((c) => c.own && c.own.active);
  },

  _ownWhy(r) {
    return this._ownSensor(r).map((c) => {
      const o = c.own;
      return `${c.name} regelt nach dem eigenen Fühler am Heizkörper${o.current != null ? ` (${num(o.current)} °)` : ""} statt nach dem Raumwert${o.room != null ? ` (${num(o.room)} °)` : ""} – das Ventil bleibt dann oft zu. HomeRhythm stellt es zurück${o.fixes ? ` (in 24 Std. ${o.fixes}×)` : ""}; bleibt es dabei, Funk und Batterie prüfen.`;
    }).join(" ");
  },

  /** Alle Meldungen, gruppiert: act = jetzt handeln, look = ansehen, tidy = aufräumen. */
  _v2Messages() {
    const d = this._data, out = { act: [], look: [], tidy: [] };
    for (const r of d.rooms) {
      if (this._stuck(r).length) out.act.push({ c: "r", t: "übernimmt nicht", n: r.name, d: this._stuckWhy(r), a: ["v2room", r.id] });
      if (this._ownSensor(r).length) out.act.push({ c: "r", t: "misst selbst", n: r.name, d: this._ownWhy(r), a: ["v2room", r.id] });
      else if (this._radioYellow(r).length) out.look.push({ c: "o", t: "Funk", n: r.name, d: this._attentionWhy(r), a: ["v2room", r.id] });
      for (const h of r.hints || []) out.look.push({ c: "o", t: "fremd", n: r.name, d: h.text, a: ["v2room", r.id] });
      if (r.window_state && r.window_state.long) out.look.push({ c: "o", t: "Fenster", n: r.name, d: `${this._winText(r)} – seit über 30 min offen`, a: ["v2room", r.id] });  // 0.13.0
      if (r.window_state && (r.window_state.unavailable || []).length) out.look.push({ c: "o", t: "Fenster", n: r.name, d: `Kontakt nicht erreichbar: ${r.window_state.unavailable.join(", ")} – solange wird geheizt`, a: ["v2room", r.id] });
      // 0.10.2: lange Hand-Änderung über dem Plan, regelmäßiges Drehen von Hand (nur Tipp)
      const ml = r.manual_long;
      if (ml) out.look.push({ c: "h", t: "Hand", n: r.name, d: `${when(ml.since, d.now)} von Hand auf ${num(ml.temperature)} ° – Plan wäre ${ml.plan_temperature == null ? "aus" : `${ml.plan_level || ""} ${num(ml.plan_temperature)} °`}. Zurück zum Plan?`, a: ["v2room", r.id] });
      for (const tp of r.tips || []) out.look.push({ c: "g", t: "Tipp", n: r.name, d: tp.text, a: ["v2room", r.id] });
      if (r.kind_hint) out.tidy.push({ c: "o", t: "Art", n: r.name, d: "Art passt nicht zu den Thermostaten", a: ["v2room", r.id] });
      for (const c of r.climates || []) {  // 0.10.0: Thermostat auf „auto“ (eigener Wochenplan im Gerät)
        const au = c.auto;
        if (au && au.gave_up_until) out.act.push({ c: "o", t: "auto", n: r.name, d: `${c.name} wird immer wieder auf „auto“ gestellt – HomeRhythm stellt bis ${hm(au.gave_up_until)} nicht mehr zurück. App, Automation oder Wochenplan im Gerät prüfen.`, a: ["v2room", r.id] });
        else if (au && au.resets) out.look.push({ c: "o", t: "auto", n: r.name, d: `${c.name} stand ${au.resets}× auf „auto“ (eigener Wochenplan im Gerät?) – zurück auf Heizen gestellt`, a: ["v2room", r.id] });
        else if (c.state === "auto" && (r.kind || "direct") === "direct" && r.keep_device_mode) out.look.push({ c: "g", t: "auto", n: r.name, d: `${c.name} steht auf „auto“ – vom Gerät gesteuert (so eingestellt)`, a: ["v2room", r.id] });
      }
    }
    const all = d.rooms.flatMap((r) => (r.devices || []).map((x) => ({ ...x, room: r.name }))).concat((d.flow_devices || []).map((x) => ({ ...x, room: "" })));
    const seen = new Set(), devs = all.filter((x) => { const k = x.device_id || x.entity_id; if (seen.has(k)) return false; seen.add(k); return true; });
    const low = devs.filter((x) => x.battery_low);
    if (low.length) out.look.push({ c: "g", t: "Batterie", n: `${low.length} Gerät${low.length > 1 ? "e" : ""}`, d: low.map((x) => `${x.name}${x.battery != null ? ` ${num(x.battery, 0)} %` : ""}`).join(" · "), a: ["v2setup", "devs"] });
    const week = Date.parse(d.now) - 7 * 864e5;
    const off = devs.filter((x) => !x.available), oldOff = off.filter((x) => x.last_changed && Date.parse(x.last_changed) < week), newOff = off.filter((x) => !oldOff.includes(x));
    if (newOff.length) out.look.push({ c: "r", t: "offline", n: `${newOff.length} Gerät${newOff.length > 1 ? "e" : ""} nicht erreichbar`, d: newOff.map((x) => x.name).join(" · "), a: ["v2setup", "devs"] });
    if (oldOff.length) out.tidy.push({ c: "g", t: "offline", n: `${oldOff.length} Gerät${oldOff.length > 1 ? "e" : ""} seit über 7 Tagen weg`, d: oldOff.map((x) => x.name).join(" · "), a: ["v2setup", "devs"] });
    const yest = isoDate(new Date(Date.parse(d.now) - 864e5));
    for (const it of (d.flows && d.flows.items) || []) { const l = (it.log || [])[0]; if (l && l.kind === "bad" && l.at.slice(0, 10) >= yest) out.act.push({ c: "r", t: "Fehler", n: it.name, d: l.text, a: ["v2flow", it.id] }); }
    for (const m of (d.ha_import && d.ha_import.msgs) || []) {  // 0.11.0: nach dem Umschalten aus HA
      if (m.kind === "bad") out.act.push({ c: "r", t: "Umstellung", n: m.name, d: `seit dem Umschalten nicht wie geplant: ${m.text}`, a: ["v2imp", m.pid] });
      else if (m.kind === "warn") out.look.push({ c: "o", t: "HA schaltet mit", n: m.name, d: m.text, a: ["v2imp", m.pid] });
      else out.look.push({ c: "ok", t: "Umstellung", n: m.name, d: `${m.text} – alte HA-Automation ist aus`, a: ["v2imp", m.pid] });
    }
    const req = d.requirements && d.requirements.missing;
    if (req && req.length) out.tidy.push({ c: "g", t: "Einrichtung", n: "Voraussetzungen fehlen", d: req.map((k) => ({ season: "Jahreszeit", vacation: "Urlaub", workday: "Feiertage (Workday)" })[k] || k).join(", "), a: ["v2setup", "modes"] });
    return out;
  },

  // ---------------------------------------------------------------- Haus
  _v2Title() {
    const m = this._data.modes, a = this._v2Prev() ? this._assumeReq() : {};
    // Vorschau mit „angenommen“: Titel nach den angenommenen Modi (Rest wie jetzt)
    if (a.vacation && /unterwegs/i.test(a.vacation)) return ["🧳", `${a.vacation} (angenommen)`];
    if (a.event === "Party") return ["🎉", "Party (angenommen)"];
    const dayTitle = this._v2Shared.dayTitle;  // 0.15.0: nach der hausweiten Einstellung; Feiertag vor Urlaub zu Hause
    if (a.holiday === "1") return ["🎈", `${dayTitle(m, "hol")} (angenommen)`];
    if (a.vacation && /zu Hause/i.test(a.vacation)) return ["🏡", `${dayTitle(m, "vac", this._data.now)} (angenommen)`];
    if (a.season && !/winter/i.test(a.season)) return ["☀️", `${a.season} (angenommen)`];
    if (!m.heating_season && !m.cooling_season) return ["☀️", `Heizung aus (${m.season})`];
    if (m.cooling_season) return m.away ? ["🧳", "Urlaub – Klima aus"] : ["❄️", "Kühlen nach Plan"];
    if (m.away) return ["🧳", m.vacation || "Urlaub unterwegs"];
    if (m.event === "Party") return ["🎉", "Party"];
    if (m.holiday_today) return ["🎈", dayTitle(m, "hol")];
    if (m.home_vacation) return ["🏡", dayTitle(m, "vac", this._data.now)];
    return ['<ha-icon icon="mdi:calendar-week" style="--mdc-icon-size:28px;color:var(--primary-color)"></ha-icon>', `Normaler Wochenplan · ${m.season}`];  // 📅 zeigt auf Apple/Android „17. Juli“
  },

  _v2House() {
    const st = this._v2State(), d = this._data, m = d.modes, e = d.energy || {};
    const [icon, title] = this._v2Title();
    const now = new Date(d.now);
    const msgs = this._v2Messages(), nMsg = msgs.act.length + msgs.look.length + msgs.tidy.length;
    const melCls = msgs.act.length ? "r" : msgs.look.some((x) => x.c !== "g") ? "o" : nMsg ? "g" : "ok";
    const prev = this._v2Prev();
    const heatRooms = d.rooms.filter((r) => (r.climates || []).length), heating = heatRooms.filter((r) => (this._v2V(r) || {}).heat);
    const facts = [`<div><small>${prev ? "heizen voraussichtlich" : "heizen gerade"}</small><b>${heating.length} von ${heatRooms.length} Räumen</b></div>`];
    {  // 0.11.4: Abläufe im Kopf – wie viele Rollläden offen bzw. Lichter/Steckdosen an (jetzt bzw. in der Vorschau)
      const fds = prev ? this._v2PrevDs().ds : this._v2Day(isoDate(now)), its = ((d.flows || {}).items || []).filter((x) => x.type === "plan");
      const on = (k) => its.filter((x) => x.kind === k && this._v2HFV(x, fds, prev).act).length, nk = (k) => its.filter((x) => x.kind === k).length;
      const parts = [nk("cover") ? `🪟 ${on("cover")} von ${nk("cover")} offen` : "", nk("switch") ? `💡 ${on("switch")} von ${nk("switch")} an` : ""].filter(Boolean);
      if (parts.length) facts.push(`<div><small>Abläufe${prev ? " voraussichtlich" : ""}</small><b>${parts.join(" · ")}</b></div>`);
    }
    if (e.outdoor != null) facts.unshift(`<div><small>außen</small><b>${num(e.outdoor)} °C</b></div>`);
    const gas = prev ? null : this._v2Gas();
    if (gas && gas.hasData) {
      const eur = gas.today * gas.f * (e.gas_ct || 0) / 100;
      facts.unshift(`<div><small>Gas heute</small><b>${num(gas.today)} m³ · ≈ ${num(gas.today * gas.f, 0)} kWh · ${num(eur, 2)} €</b></div><div><small>gestern</small><b>${num(gas.yest)} m³</b></div>${e.heat_cost_gas != null ? `<div title="Gaspreis ÷ Wirkungsgrad der Therme"><small>Wärme aus Gas</small><b>≈ ${num(e.heat_cost_gas)} ct/kWh</b></div>` : ""}`);
    } else if (e.gas && e.gas.heating && e.gas.heating.problem) {
      facts.unshift(`<div><small>Gas</small><b class="warnc" title="${esc(e.gas.heating.problem)}">Sensor prüfen ⚠</b></div>`);
    }
    const mrow = (x) => `<div class="mrow" data-a="${x.a[0]}" data-v="${esc(x.a[1])}"><span class="tag ${x.c}">${esc(x.t)}</span><span class="d"><b>${esc(x.n)}</b><small>${esc(x.d)}</small></span><span>›</span></div>`;
    const panel = st.mel ? `<div class="panel"><h4>JETZT HANDELN</h4>${msgs.act.map(mrow).join("") || `<div class="none">nichts – alles übernimmt seine Werte ✓</div>`}
      <h4>ANSEHEN</h4>${msgs.look.map(mrow).join("") || `<div class="none">nichts</div>`}${msgs.tidy.length ? `<h4>AUFRÄUMEN</h4>${msgs.tidy.map(mrow).join("")}` : ""}</div>` : "";
    const pday = new Date(this._tlDay() + "T12:00"), ptime = `${String(Math.floor(this._selMin() / 60)).padStart(2, "0")}:${String(this._selMin() % 60).padStart(2, "0")}`;
    const asTxt = Object.entries(this._assumeReq()).map(([k, v]) => k === "holiday" ? "Feiertag" : k === "christmas" ? (v === "1" ? "Weihnachten" : "nicht Weihnachten") : k === "presence" ? (v === "away" ? "niemand da" : "jemand da") : v).join(" · ");
    const sub = prev ? `<span class="tag v">Vorschau ${esc(pday.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }))} ${ptime}</span>${asTxt ? ` · angenommen: ${esc(asTxt)}` : ""}`
      : `${esc(now.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }))} · ${esc(now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }))}${m.nobody_home ? " · niemand zu Hause" : ""}`;
    const head = `<div class="house ${prev ? "isprev" : ""}"><span style="font-size:26px">${icon}</span><span class="m"><b>${esc(title)}</b><small>${sub}</small></span>
      <span class="hbtns"><button class="vbtn ${st.modes ? "on" : ""}" data-a="v2modes" aria-expanded="${!!st.modes}">Modi ${st.modes ? "▴" : "▾"}</button><button class="vbtn ${st.prev ? "on" : ""}" data-a="v2prev" aria-expanded="${!!st.prev}">🕐 Vorschau</button><button class="mel ${melCls}" data-a="v2mel">${nMsg ? `Meldungen ${nMsg} ${st.mel ? "⌃" : "⌄"}` : "✓ alles in Ordnung"}</button></span>
      <div class="facts">${facts.join("")}</div></div>${panel}
      ${st.modes ? `<div class="panel v2modes">${this._modesHtml()}</div>` : ""}
      ${st.prev ? `<div class="panel v2prev">${this._ovTimeHtml()}<div class="vhint">Räume, Abläufe und die Liste rechts zeigen diesen Tag und Zeitpunkt (blaue Linie) – auch mit „Angenommen“. Nichts wird geschaltet. Zuklappen = zurück auf jetzt.</div></div>` : ""}`;
    return head + this._v2HouseList(prev, now);
  },

  // ---------------------------------------------------------------- 0.11.4: Haus zeigt Räume und Abläufe
  /** Liste im Haus: Räume (Heizung) und Abläufe, nach Art gruppiert (abschaltbar), Filter Art + Zustand. Vorschau gilt für alles. */
  _v2HouseList(prev, now) {
    const st = this._v2State(), d = this._data, F = d.flows;
    const ds = prev ? this._v2PrevDs().ds : this._v2Day(isoDate(now));
    const dsNow = prev ? this._v2Day(isoDate(now)) : ds;
    const arts = this._v2HArts(), sel = new Set(this._pref("v2HArt", []).filter((k) => arts.some((a) => a[0] === k)));
    const grp = this._pref("v2HGroup", true), hf = ["all", "act", "hand", "msg", "nopause"].includes(st.hf) ? st.hf : "all";
    const rooms = d.rooms.filter((r) => (r.climates || []).length);
    const flows = F ? F.items : [];
    const artOf = (it) => it.type === "react" ? "react" : it.kind;
    const fv = (it) => this._v2HFV(it, ds, prev);
    const rOk = (r) => { const v = this._v2V(r) || {}; return hf === "all" || (hf === "act" && v.heat) || (hf === "hand" && v.manual) || (hf === "msg" && this._v2RoomTag(r)) || hf === "nopause"; };
    const fOk = (it) => { const v = fv(it); return hf === "all" || (hf === "act" && v.act) || (hf === "hand" && it.hand) || (hf === "msg" && (this._v2FBad(it) || (this._v2FTag(it) || [])[0] === "r")) || (hf === "nopause" && !v.paused); };
    const showArt = (k) => !sel.size || sel.has(k);
    const lay = `<span class="vseg"><button data-a="v2lay" data-v="tiles" class="${st.lay === "tiles" ? "on" : ""}">▦ Kacheln</button><button data-a="v2lay" data-v="rows" class="${st.lay === "rows" ? "on" : ""}">☰ Zeilen</button></span>`;
    const cnt = (k) => k === "heat" ? rooms.length : flows.filter((x) => artOf(x) === k).length;
    const abar = `<div class="frow hfil"><button class="vpill ${sel.size ? "" : "on"}" data-a="v2hart" data-v="">Alles</button>${arts.map(([k, l]) => `<button class="vpill ${sel.has(k) ? "on" : ""}" data-a="v2hart" data-v="${k}">${esc(l)} <small class="pn">${cnt(k)}</small></button>`).join("")}</div>`;
    const sbar = `<div class="frow hfil">${[["all", "alle"], ["act", prev ? "aktiv dann" : "aktiv jetzt"], ["hand", "von Hand"], ["msg", "mit Meldung"], ["nopause", "ohne pausierte"]].map(([k, l]) => `<button class="vpill ${hf === k ? "on" : ""}" data-a="v2hf" data-v="${k}">${l}</button>`).join("")}<span class="sp"></span>
      <label class="hgrp"><input type="checkbox" data-a="v2hgrp" ${grp ? "checked" : ""}> nach Art gruppieren</label>${lay}</div>`;
    const wrap = (html) => st.lay === "tiles" ? `<div class="tiles">${html}</div>` : `<div class="rows">${html}</div>`;
    const roomHtml = (list) => list.map((r) => st.lay === "tiles" ? this._v2Tile(r, ds) : this._v2Row(r, ds)).join("");
    const flowHtml = (list) => list.map((it) => this._v2HFlow(it, fv(it), prev ? this._v2HFV(it, dsNow, false) : null, ds)).join("");
    const rList = showArt("heat") ? rooms.filter(rOk) : [];
    const floors = (list) => {
      const gs = this._grouped(list);
      if (gs.length < 2) return wrap(roomHtml(list));
      return gs.map((g) => `<div class="hfloor">${esc(g.name || "Räume")}</div>${wrap(roomHtml(g.rooms))}`).join("");
    };
    const fold = (key, title, sum, inner) => {
      const closed = st.fold.has(key);
      return `<button class="fbtn" data-a="v2fold" data-v="${esc(key)}" aria-expanded="${!closed}"><b>${closed ? "▸" : "▾"} ${esc(title.toUpperCase())}</b>${sum}</button>${closed ? "" : inner}`;
    };
    let body = "";
    if (grp) {
      for (const [k, l] of arts) {
        if (!showArt(k)) continue;
        if (k === "heat") {
          if (!rList.length) continue;
          const heat = rList.filter((r) => (this._v2V(r) || {}).heat).length;
          body += fold("art:heat", l, `${rList.length} ${rList.length === 1 ? "Raum" : "Räume"} · ${heat} ${prev ? "heizen voraussichtlich" : "heizen"}`, floors(rList));
        } else {
          const list = flows.filter((x) => artOf(x) === k && fOk(x));
          if (!list.length) continue;
          const on = list.filter((x) => fv(x).act).length;
          body += fold(`art:${k}`, l, `${list.length} · ${k === "react" ? "" : `${on} ${k === "cover" ? "offen" : "an"}${prev ? " (Vorschau)" : ""}`}`.replace(/ · $/, ""), wrap(flowHtml(list)));
        }
      }
    } else {
      const fl = flows.filter((x) => showArt(artOf(x)) && fOk(x)).sort((a, b) => (a.type === "react") - (b.type === "react") || a.name.localeCompare(b.name, "de"));
      if (rList.length || fl.length) body = wrap(roomHtml(this._grouped(rList).flatMap((g) => g.rooms)) + flowHtml(fl));
    }
    return `<div class="hgrid ${this._v2SideOpen("house") ? "" : "col"}"><div>${abar}${sbar}${body || `<div class="none">Nichts für diesen Filter.</div>`}</div>${this._v2Next(ds)}</div>`;
  },
  /** Arten im Haus: Heizung + Arten der Abläufe (wie im Ablauf-Editor) + Reaktionen – nur die vorhandenen. */
  _v2HArts() {
    const d = this._data, F = d.flows, kinds = (F && F.meta && F.meta.kinds) || {}, items = (F && F.items) || [];
    const ico = { cover: "🪟", switch: "💡" }, out = [];
    if (d.rooms.some((r) => (r.climates || []).length)) out.push(["heat", "🔥 Heizung"]);
    for (const [k, n] of Object.entries(kinds)) if (items.some((x) => x.type === "plan" && x.kind === k)) out.push([k, `${ico[k] || "⏱"} ${n}`]);
    if (items.some((x) => x.type === "react")) out.push(["react", "⚡ Reaktionen"]);
    return out;
  },
  /** Zustand eines Ablaufs im Haus: jetzt = gemeldeter Zustand der Geräte, Vorschau = Plan aus day_states. */
  _v2HFV(it, ds, prev) {
    const meta = (this._data.flows || {}).meta || {}, names = meta.state_names || {};
    const ACT = (x) => x === "open" || x === "pos" || x === "on";
    if (it.type === "react") return { react: true, txt: this._v2FWhy(it), act: false, key: "r" };
    if (!it.enabled) return { paused: true, txt: this._v2FWhy(it), act: false, key: "p" };
    const i = ds && ds.flows ? ds.flows.findIndex((x) => x.id === it.id) : -1;
    const q = prev ? Math.floor(this._selMin() / 15) : Math.floor(this._nowMin() / 15);
    const sl = i >= 0 && ds.slots && ds.slots[q] ? ds.slots[q].f[i] : null;
    if (!prev) {
      if (it.wait) return { paused: true, txt: it.wait, act: false, key: "p", i };
      const s = it.state;
      return { st: s, name: s ? names[s] || s : "–", act: ACT(s), key: s || "-", nextTxt: it.next ? `als Nächstes ${hm(it.next.at)} ${it.next.text}` : "kein Schaltpunkt in Sicht", i };
    }
    if (!sl) return ds ? { paused: true, txt: (i >= 0 && ds.flows[i].why) || "ruht", act: false, key: "p", i } : { loading: true, txt: "…", act: false, key: "?", i };
    if (!sl[0]) return { paused: true, txt: `ruht · ${(ds.flows[i] || {}).why || ""}`.replace(/ · $/, ""), act: false, key: "p", i };
    return { st: sl[0], name: names[sl[0]] || sl[0], act: ACT(sl[0]), key: sl[0], nextTxt: sl[1] != null ? `als Nächstes ${minHm(sl[1])} ${sl[2]}` : "an diesem Tag nichts mehr", i };
  },
  /** Tagesband eines Ablaufs aus day_states (Vorschau-Tag) mit Linie „jetzt“ bzw. Vorschau. */
  _v2HFMini(it, ds, v) {
    if (!(ds && ds.slots) || v.i == null || v.i < 0) return it.type === "plan" ? this._v2FMini(it) : "";
    let out = "", start = 0;
    const s = (q) => ds.slots[q].f[v.i][0] || "none";
    for (let q = 1; q <= 96; q++) if (q === 96 || s(q) !== s(start)) { out += `<i style="left:${start / 96 * 100}%;width:${(q - start) / 96 * 100}%;background:${s(start) === "none" ? "transparent" : this._v2SC(s(start))}"></i>`; start = q; }
    const n = new Date(this._data.now), pos = (n.getHours() * 60 + n.getMinutes()) / 14.4, prev = this._v2Prev();
    const nowS = !prev || this._tlDay() === isoDate(n) ? `<s style="left:${pos}%"></s>` : "";
    const pv = prev ? `<s class="pv" style="left:${this._selMin() / 14.4}%"></s>` : "";
    return `<div class="mini" style="opacity:${v.paused ? .45 : 1}">${out}${nowS}${pv}</div>`;
  },
  /** Ablauf im Haus als Kachel oder Zeile: Symbol = von Hand schalten, Zustand, nächster Schritt. */
  _v2HFlow(it, v, vNow, ds) {
    const st = this._v2State(), tag = this._v2FTag(it), chg = vNow && vNow.key !== v.key && !v.loading;
    const chTag = chg ? `<span class="tag v">anders als jetzt</span>` : "";
    const state = v.react || v.paused || v.loading ? "" : `<b class="fst">${esc(v.name)}</b>`;
    const why = v.react || v.paused || v.loading ? v.txt : v.nextTxt;
    const last = this._v2FLast(it);
    const mini = it.type === "plan" ? this._v2HFMini(it, ds, v) : "";
    const ico = `<button class="cico" data-a="v2fctl" data-v="${esc(it.id)}" title="Von Hand schalten" aria-label="${esc(it.name)} von Hand schalten">${esc(it.icon || "⏱")}</button>`;
    const tagH = tag ? `<span class="tag ${tag[0]}">${esc(tag[1])}</span>` : "";
    if (st.lay === "tiles") return `<div class="tile hfl ${chg ? "pvchg" : ""}" role="button" tabindex="0" data-a="v2flow" data-v="${esc(it.id)}" style="${v.paused ? "opacity:.6" : ""}">
      <span class="h">${ico}<b>${esc(it.name)}</b><span class="sp"></span>${tagH}</span>
      <span class="t">${state}${chTag}</span><span class="why">${esc(why)}</span>${mini}
      ${it.type === "react" && last ? `<span class="f"><span>zuletzt ${esc(hm(last.at))} ${last.sym}</span><span></span></span>` : ""}</div>`;
    return `<div class="rv fl hfl ${chg ? "pvchg" : ""}" role="button" tabindex="0" data-a="v2flow" data-v="${esc(it.id)}" style="${v.paused ? "opacity:.6" : ""}">${ico}
      <span class="nm"><b title="${esc(it.name)}">${esc(it.name)}</b>${tagH}</span><span class="w">${state}<span class="why">${esc(why)}</span>${chTag}</span>${mini || `<span class="mini0"></span>`}</div>`;
  },

  /** Vorschau aktiv? (Fenster offen und nicht „jetzt wie immer“) */
  _v2Prev() { return !!(this._v2State().prev && !this._atNow()); },
  /** day_states für den Vorschau-Tag (mit „angenommen“) und Viertelstunde. */
  _v2PrevDs() { return { ds: this._v2Day(this._tlDay(), this._assumeReq()), q: Math.floor(this._selMin() / 15) }; },
  /** Werte eines Raums für Kachel/Zeile: jetzt aus den Raumdaten, in der Vorschau aus day_states. null = Vorschau lädt noch. */
  _v2V(r) {
    const c = r.climate || {}, res = r.result || {}, names = this._data.level_names || {};
    if (!this._v2Prev()) {
      return { ist: c.current_temperature, temp: res.temperature, off: res.hvac_mode === "off", lvl: res.hvac_mode === "off" ? "aus" : r.manual ? "hand" : (res.level || "aus"),
        lvlName: res.hvac_mode === "off" ? "aus" : r.manual ? "Hand" : (res.level_name || res.level), until: res.until, nextName: res.next_level_name,
        heat: (r.climates || []).some((x) => x.hvac_action === "heating"), ico: this._v2Ico(r), manual: r.manual, rule: res.rule, reason: res.reason };
    }
    const { ds, q } = this._v2PrevDs();
    if (!ds || !ds.slots) return null;
    const idx = ds.rooms.filter((x) => !x.paused).findIndex((x) => x.id === r.id), sl = idx >= 0 && ds.slots[q] ? ds.slots[q].r[idx] : null;
    if (!sl) return null;
    const [level, temp, hvac, nextAt, nextLvl, , manual, reason] = sl, off = hvac === "off";
    // voraussichtlich heizen: Soll über Ist (Symbol-Regel: nur Heizzustand)
    const heat = !off && temp != null && c.current_temperature != null && temp > c.current_temperature + 0.2;
    return { ist: c.current_temperature, temp, off, lvl: off ? "aus" : manual ? "hand" : level, lvlName: off ? "aus" : manual ? "Hand" : (names[level] || level),
      until: nextAt, nextName: nextLvl ? (names[nextLvl] || nextLvl) : null, heat, ico: off ? "⏻" : heat ? "🔥" : "💤", manual: manual ? r.manual : null, rule: null, reason, prev: true };
  },

  /** Symbol = Heizzustand (nie Stufe). */
  _v2Ico(r) {
    const c = r.climate || {}, res = r.result || {};
    if ((r.climates || []).some((x) => x.hvac_action === "cooling")) return "❄️";
    if (c.state === "off" || res.hvac_mode === "off") return "⏻";
    if ((r.climates || []).some((x) => x.hvac_action === "heating")) return "🔥";
    return "💤";
  },
  _v2Lvl(r, v) {
    v = v || this._v2V(r) || {};
    const COLORS = this.constructor.__hrColors || {};
    return `<span class="lvl" style="background:${COLORS[v.lvl] || "#888"}">${esc(v.lvlName || "–")}</span>`;
  },
  _v2Why(r, short, v) {
    v = v || this._v2V(r) || {};
    if (v.manual && !v.prev) return `<span class="tag h">✋ von Hand bis ${esc(hm(r.manual.until))}<button class="hx" data-a="clear" data-v="${esc(r.id)}" title="Zurück zum Plan" aria-label="Zurück zum Plan">✕</button></span>`;
    if (v.manual) return `<span class="tag h">✋ von Hand bis ${esc(hm(r.manual.until))}</span>`;
    const plan = v.prev || !v.rule || v.rule === "plan";
    const reason = plan ? "" : `${v.reason || ""} · `;
    if (!v.until) return `<span class="why">${esc(reason.replace(/ · $/, ""))}</span>`;
    return `<span class="why">${esc(reason)}bis ${esc(hm(v.until))}${v.nextName ? `${short ? " →" : ", dann"} ${esc(v.nextName)}` : ""}</span>`;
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
    const pv = this._v2Prev() ? `<s class="pv" style="left:${this._selMin() / 1440 * 100}%"></s>` : "";
    return `<div class="mini">${out}${this._v2Prev() && this._tlDay() !== isoDate(n) ? "" : `<s style="left:${pos}%"></s>`}${pv}</div>`;
  },
  /** 0.14.1: Tagesband eines Raums wie bei Abläufen (Stufenfarben je Viertelstunde aus day_states, Strich bei `min`). */
  _v3RoomStrip(ds, id, min) {
    if (!ds || !ds.slots || !ds.rooms) return "";
    const idx = ds.rooms.filter((x) => !x.paused).findIndex((x) => x.id === id);
    if (idx < 0) return "";
    const COL = (this._v2Shared || {}).COLORS || this.constructor.__hrColors || {}, stops = [];
    const lv = (q) => { const sl = ds.slots[q] && ds.slots[q].r[idx]; return sl ? (sl[2] === "off" ? "aus" : sl[6] ? "hand" : sl[0]) : "aus"; };
    let a = 0;
    for (let q = 1; q <= 96; q++) if (q === 96 || lv(q) !== lv(a)) { stops.push(`${COL[lv(a)] || "#888"} ${(a / 96 * 100).toFixed(2)}% ${(q / 96 * 100).toFixed(2)}%`); a = q; }
    return `<span class="mbar" style="background:linear-gradient(to right, ${stops.join(", ")})"><i style="left:${(min / 1440 * 100).toFixed(2)}%"></i></span>`;
  },
  /** 0.11.4: Vorschau weicht vom jetzigen Stand ab (Stufe oder Soll)? */
  _v2RChg(r, v) {
    if (!v || !v.prev) return false;
    const res = r.result || {}, lvl = res.hvac_mode === "off" ? "aus" : r.manual ? "hand" : (res.level || "aus");
    return lvl !== v.lvl || (v.temp != null && res.temperature != null && Math.abs(v.temp - res.temperature) > 0.05);
  },
  _v2Tile(r, ds) {
    const v = this._v2V(r) || { lvl: "aus", lvlName: "…" }, tag = this._v2RoomTag(r), chg = this._v2RChg(r, v);
    return `<div class="tile ${chg ? "pvchg" : ""}" role="button" tabindex="0" data-a="v2room" data-v="${esc(r.id)}">
      <span class="h"><button class="cico" data-a="ctl" data-v="${esc(r.id)}" title="Bedienen" aria-label="${esc(r.name)} bedienen">${v.ico || "…"}</button><b>${esc(r.name)}</b><span class="sp"></span>${tag ? `<span class="tag ${tag[0]}" title="${esc(tag[2])}">${esc(tag[1])}</span>` : ""}</span>
      <span class="t"><span class="ist">${num(v.ist)} °</span><span class="soll">→ ${v.off ? "aus" : `${num(v.temp)} °`}</span>${this._v2Lvl(r, v)}</span>
      ${this._v2Why(r, false, v)}${chg ? `<span><span class="tag v">anders als jetzt</span></span>` : ""}${this._v2Mini(r, ds)}
      <span class="f"><span>${r.humidity && r.humidity.value != null ? `💧 ${num(r.humidity.value, 0)} %` : ""}</span><span></span></span></div>`;
  },
  _v2Row(r, ds) {
    const v = this._v2V(r) || { lvl: "aus", lvlName: "…" }, tag = this._v2RoomTag(r), chg = this._v2RChg(r, v);
    return `<div class="rv ${chg ? "pvchg" : ""}" role="button" tabindex="0" data-a="v2room" data-v="${esc(r.id)}"><button class="cico" data-a="ctl" data-v="${esc(r.id)}" title="Bedienen" aria-label="${esc(r.name)} bedienen">${v.ico || "…"}</button>
      <span class="nm"><b title="${esc(r.name)}">${esc(r.name)}</b>${tag ? `<span class="tag ${tag[0]}" title="${esc(tag[2])}">${esc(tag[1])}</span>` : ""}</span>
      <span class="v">${num(v.ist)} °</span><span class="v s">${v.off ? "aus" : `${num(v.temp)} °`}</span>
      <span class="w">${this._v2Lvl(r, v)}${this._v2Why(r, true, v)}${chg ? `<span class="tag v">anders als jetzt</span>` : ""}</span>${this._v2Mini(r, ds)}</div>`;
  },
  /** „Als Nächstes“: Wechsel der Räume ab jetzt (aus den Raumdaten), gruppiert nach Uhrzeit. */
  /** 0.10.1: Rechte Spalte, zusammenklappbar (je Ansicht gemerkt). Eingeklappt: schmaler Streifen bzw. auf dem Handy eine Zeile. */
  _v2Side(key, title, inner) {
    const open = this._pref(`v2Side_${key}`, true);
    if (!open) return `<div class="sidec"><button class="vbtn sideb" data-a="v2side" data-v="${key}" aria-expanded="false" title="${esc(title)} einblenden">‹ ${esc(title)}</button></div>`;
    return `<div class="side"><button class="sidex" data-a="v2side" data-v="${key}" aria-expanded="true" title="${esc(title)} ausblenden – mehr Platz für die Räume" aria-label="${esc(title)} ausblenden">›</button>${inner}</div>`;
  },
  _v2SideOpen(key) { return this._pref(`v2Side_${key}`, true); },

  /** 0.10.1: „Heute“ im Haus – alle Schaltungen des Tages (Heizung, Rollläden, Licht, Reaktionen), erledigte abgehakt und ausblendbar. */
  _v2Next() {
    const st = this._v2State(), d = this._data, sh = this._v2Shared || {}, CATCOL = sh.CATCOL || {}, CATNAME = sh.CATNAME || {};
    const key = this._tlKey(), tl = this._tlCache[key], prev = this._v2Prev();
    const dayLbl = this._tlDay() === d.now.slice(0, 10) ? "Heute" : new Date(this._tlDay() + "T12:00").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "numeric" });
    let body;
    if (!tl) { this._loadTimeline(key); body = `<div class="none">Lade …</div>`; }
    else if (tl.error) body = `<div class="none">${esc(tl.error)}</div>`;
    else {
      const haOn = this._pref("v2HA", true), haAll = tl.today ? this._v2HaToday() : [];  // 0.11.0: HA-Schaltungen (noch nicht übernommen)
      const f = this._pref("v2TF", "all"), showDone = this._pref("v2Done", true), events = (tl.events || []).concat(haOn ? haAll : []).sort((a, b) => a.minute - b.minute);
      const cats = Object.keys(CATNAME).filter((c) => events.some((e) => e.cat === c));
      const list = events.filter((e) => f === "all" || e.cat === f);
      const isDone = (e) => tl.today && e.minute <= tl.now && !e.running;
      const done = list.filter(isDone), rest = list.filter((e) => !isDone(e));
      const sel = this._selMin();
      const row = (e) => {
        const dn = isDone(e), room = e.cat === "heat" ? d.rooms.find((r) => r.name === e.title) : null;
        const tgt = e.flow ? `data-a="v2flow" data-v="${esc(e.flow)}"` : room ? `data-a="v2room" data-v="${esc(room.id)}"` : "";
        return `<div class="nx ${dn ? "done" : ""} ${e.running ? "run" : ""}" ${tgt} ${tgt ? 'role="button" tabindex="0"' : ""}><b>${esc(minHm(e.minute))}</b>
          <span><i class="cdot" style="background:${CATCOL[e.cat] || "#999"}"></i>${esc(e.icon || "")} ${esc(e.title)}${e.ha ? ` <span class="tag hat">aus HA</span>` : ""}<small>${esc(e.ha ? e.text.replace(/^aus HA · /, "") : e.text)}${e.skip && !dn ? " · wird übersprungen" : ""}</small></span>
          <em>${e.kind === "bad" ? `<span class="bad" title="Fehler">✗</span>` : dn ? `<span class="ok" title="erledigt">✓</span>` : e.running ? "▶" : ""}</em></div>`;
      };
      const nowLine = tl.today ? `<div class="tnow2"><span>${esc(minHm(tl.now))}</span><i></i><b>jetzt</b></div>` : "";
      const selLine = prev && Math.abs(sel - (tl.now || 0)) > 1 ? `<div class="tnow2 sel"><span>${esc(minHm(sel))}</span><i></i><b>Vorschau</b></div>` : "";
      let restHtml = "", selDone = !selLine, pvBody = null;
      if (prev && selLine) {
        // 0.11.4: Vorschau – ganzer Tag in zeitlicher Folge, Linien „jetzt“ und „Vorschau“ an ihrer Stelle (auch vor jetzt)
        const marks = [[tl.now, nowLine], [sel, selLine]].filter((x) => x[1]).sort((a, b) => a[0] - b[0]);
        for (const e of list) { while (marks.length && marks[0][0] < e.minute) restHtml += marks.shift()[1]; restHtml += row(e); }
        const tail = marks.map((x) => x[1]).join("");
        pvBody = restHtml + tail || `<div class="none">nichts geplant</div>`;
      }
      for (const e of selLine && prev ? [] : rest) { if (!selDone && e.minute > sel) { restHtml += selLine; selDone = true; } restHtml += row(e); }
      if (!selDone) restHtml += selLine;
      body = `<div class="tfil2">${[["all", "Alle"], ...cats.map((c) => [c, CATNAME[c].replace(" & Steckdosen", "")])].map(([k, n]) => `<button class="chip2 ${f === k ? "on" : ""}" data-a="v2tf" data-v="${k}">${k !== "all" ? `<i class="cdot" style="background:${CATCOL[k]}"></i>` : ""}${esc(n)}</button>`).join("")}${haAll.length ? `<button class="chip2 ${haOn ? "on" : ""}" data-a="v2haf" title="Schaltungen, die noch Home Assistant macht, ein-/ausblenden">🏠 HA</button>` : ""}</div>
        ${pvBody != null ? pvBody : `${done.length ? `<button class="linkb" data-a="v2done" aria-expanded="${showDone}">${showDone ? `▾ ${done.length} erledigt – ausblenden` : `▸ ${done.length} heute schon erledigt`}</button>` : ""}
        ${showDone ? done.map(row).join("") : ""}${nowLine}${restHtml || `<div class="none">${tl.today ? "heute nichts mehr geplant" : "nichts geplant"}</div>`}`}`;
    }
    const gas = this._v2Prev() ? null : this._v2Gas();
    let gbox = "";
    if (gas && gas.hasData) {
      const mx = Math.max(0.1, ...gas.bars.map((b) => b.m3)), mid = new Date(d.now); mid.setHours(0, 0, 0, 0);
      gbox = `<div class="next" style="margin-top:12px"><h3>Gas gestern bis jetzt <small class="vhint">je 2 Stunden</small></h3>
        <div class="gbars">${gas.bars.map((b) => `<i title="${esc(hm(new Date(b.t).toISOString()))}: ${num(b.m3, 2)} m³" style="height:${Math.max(2, b.m3 / mx * 100)}%;${b.t >= mid.getTime() ? "" : "opacity:.5"}"></i>`).join("")}</div>
        <div class="gax"><span>gestern 0:00</span><span>heute 0:00</span><span>jetzt</span></div>
        <div class="vhint">heute ${num(gas.today)} m³${gas.wToday != null ? ` · Warmwasser ${num(gas.wToday)} m³` : ""} · gestern ${num(gas.yest)} m³</div></div>`;
    }
    return this._v2Side("house", dayLbl, `<div class="next"><h3>${esc(dayLbl)}${prev ? " (Vorschau)" : ""}</h3>${body}</div>${gbox}`);
  },

  /** day_states eines Tages (Cache); lädt im Hintergrund und zeichnet danach neu. */
  _v2Day(day, assume) {
    const st = this._v2State(), as = assume && Object.keys(assume).length ? assume : null, key = as ? `${day}|${JSON.stringify(as)}` : day;
    if (st.days[key] && Date.now() - st.days[key].at < 300000) return st.days[key].ds;
    if (!st.days[key] || !st.days[key].loading) {
      st.days[key] = { ...(st.days[key] || {}), loading: true };
      this._ws({ type: "home_rhythm/day_states", date: day, ...(as ? { assume: as } : {}) }).then((ds) => { st.days[key] = { ds, at: Date.now() }; this._render(); },
        () => { st.days[key] = { ds: null, at: Date.now() }; });
    }
    return st.days[key].ds || null;
  },

  // ---------------------------------------------------------------- Gas (0.10.0)
  /** Gasverbrauch aus der Langzeit-Statistik von HA (5-Minuten-Werte „change“, gestern 0 Uhr bis jetzt).
   *  Die Statistik rechnet Rücksprünge von Tageszählern (z. B. erst um 1:30 auf 0) richtig heraus. Ergebnis in m³ und kWh. */
  _v2Gas() {
    const g = ((this._data.energy || {}).gas) || {}, h = g.heating;
    if (!h || h.problem) return null;
    const st = this._v2State(), c = st.gas;
    if (c && Date.now() - c.at < 600000) return c.v;
    if (!c || !c.loading) {
      st.gas = { ...(c || {}), loading: true };
      const now = new Date(this._data.now), y0 = new Date(now); y0.setHours(0, 0, 0, 0); y0.setDate(y0.getDate() - 1);
      const ids = [h.entity_id].concat(g.water && !g.water.problem ? [g.water.entity_id] : []);
      this._ws({ type: "recorder/statistics_during_period", start_time: y0.toISOString(), end_time: now.toISOString(), statistic_ids: ids, period: "5minute", types: ["change"] })
        .then((res) => { st.gas = { v: this._v2GasCalc(res, g, y0.getTime(), now.getTime()), at: Date.now() }; this._render(); },
          () => { st.gas = { v: { error: true }, at: Date.now() }; this._render(); });
    }
    return (st.gas && st.gas.v) || null;
  },
  /** Heizstunden heute je Raum (alle Räume, aus dem HA-Verlauf) – für den Gas-Anteil eines Raums. */
  _v2HeatToday() {
    const st = this._v2State(), c = st.heatAll, rooms = this._data.rooms.filter((r) => (r.climates || []).length);
    if (c && Date.now() - c.at < 300000) return c.v;
    if (!c || !c.loading) {
      st.heatAll = { ...(c || {}), loading: true };
      const end = new Date(this._data.now), start = new Date(end); start.setHours(0, 0, 0, 0);
      const ents = rooms.flatMap((r) => r.climates.map((x) => x.entity_id));
      this._ws({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ents,
        minimal_response: false, no_attributes: false, significant_changes_only: false })
        .then((res) => {
          const v = {};
          for (const r of rooms) { const h = this._v2HistParse(res, r.climates.map((x) => x.entity_id), start, end); v[r.id] = h.heat.reduce((a, [x, y]) => a + (y - x), 0) / 3600e3; }
          st.heatAll = { v, at: Date.now() }; this._render();
        }, () => { st.heatAll = { v: null, at: Date.now() }; });
    }
    return (st.heatAll && st.heatAll.v) || null;
  },
  /** Gas-Anteil eines Raums heute ≈ Haus-Gas × Heizzeit des Raums / Heizzeit aller Räume (grobe Schätzung). */
  _v2GasShare(r) {
    const gas = this._v2Gas(), ht = gas && gas.hasData ? this._v2HeatToday() : null;
    if (!ht) return null;
    const total = Object.values(ht).reduce((a, b) => a + b, 0);
    if (!total || !ht[r.id]) return { m3: 0, f: gas.f, pct: 0 };
    return { m3: gas.today * ht[r.id] / total, f: gas.f, pct: ht[r.id] / total * 100 };
  },
  _v2GasCalc(res, g, y0, now) {
    const f = g.kwh_per_m3 || 10, mid = y0 + 864e5;
    const toM3 = (u, v) => u === "m³" ? v : u === "MWh" ? v * 1000 / f : u === "Wh" ? v / 1000 / f : v / f;
    const series = (sens) => ((sens && res[sens.entity_id]) || []).map((x) => [x.start, toM3(sens.unit, x.change || 0)]);
    const heat = series(g.heating), water = series(g.water);
    const sum = (arr, a, b) => arr.reduce((t, [ts, v]) => t + (ts >= a && ts < b ? v : 0), 0);
    const bars = [];
    for (let t = y0; t < now; t += 2 * 3600e3) bars.push({ t, m3: sum(heat, t, t + 2 * 3600e3) });
    return { today: sum(heat, mid, now), yest: sum(heat, y0, mid), wToday: g.water ? sum(water, mid, now) : null, bars, f, hasData: heat.length > 0 };
  },

  // ---------------------------------------------------------------- Raum-Seite
  /** Räume-Reiter: Liste links, gewählter Raum rechts (auf dem Handy nur der Raum). */
  _v2Rooms(narrow) {
    const st = this._v2State(), d = this._data;
    const rooms = d.rooms.filter((r) => (r.climates || []).length || (r.ac_entities || []).length);
    const add = this._admin ? `<button class="vbtn" style="margin-top:8px;width:100%" data-a="add" data-v="">+ Raum</button>` : "";
    if (st.newRoom && this._editor && this._editor.isNew) {  // 0.10.2: neuer Raum als Seite
      const list = rooms.map((q) => `<button data-a="v2room" data-v="${esc(q.id)}"><span class="ic"></span><span class="rn">${esc(q.name)}</span></button>`).join("");
      return narrow ? this._v2NewRoom(narrow) : `<div class="rgrid"><nav class="rlist" aria-label="Räume">${list}<button class="on"><span class="ic">＋</span><span class="rn">Neuer Raum</span></button></nav><div>${this._v2NewRoom(narrow)}</div></div>`;
    }
    st.newRoom = false;
    if (!rooms.length) return `<div class="soon">Noch keine Räume.${add ? ` ${add}` : ""}</div>`;
    if (!rooms.some((r) => r.id === st.room)) st.room = rooms[0].id;
    const r = rooms.find((x) => x.id === st.room);
    const list = this._grouped(rooms).map((g) => `${g.name ? `<div class="fl">${esc(g.name.toUpperCase())}</div>` : ""}${g.rooms.map((q) => {
      const tag = this._v2RoomTag(q), heat = (q.climates || []).some((c) => c.hvac_action === "heating");
      return `<button data-a="v2room" data-v="${esc(q.id)}" class="${q.id === r.id ? "on" : ""}"><span class="ic">${heat ? "🔥" : ""}</span><span class="rn">${esc(q.name)}</span>${tag && tag[0] !== "g" ? `<span class="tag ${tag[0]}" title="${esc(tag[1])}">!</span>` : ""}<small>${num((q.climate || {}).current_temperature)}°</small></button>`;
    }).join("")}`).join("");
    return `<div class="rgrid"><nav class="rlist" aria-label="Räume">${list}${add}</nav><div>${this._v2Room(r, narrow)}</div></div>`;
  },

  /** Einstellungen eines Raums = eingebetteter Editor von UI v1 (gleiche Felder, gleiche Handler, gesammelt speichern). */
  _v2Ed(r) {
    if (this._editor && this._editor.v2 && this._editor.room.id === r.id) return this._editor;
    const room = this._editorRoom(r.id);
    this._editor = { room, error: null, preview: null, v2: true, orig: JSON.stringify(room) };
    return this._editor;
  },
  _v2Dirty() { const ed = this._editor; return !!(ed && ed.v2 && JSON.stringify(ed.room) !== ed.orig); },
  /** Ungespeicherte Änderungen verwerfen? true = weiter. */
  _v2Leave() {
    if (this._v2Dirty() && !confirm("Ungespeicherte Änderungen verwerfen?")) return false;
    if (this._editor && this._editor.v2) this._editor = null;
    const st = this._v2State(); st.sel = null; st.saveErr = ""; st.newRoom = false;
    return true;
  },
  /** Fokus in einem Eingabefeld von UI v2 → Aktualisierung aufschieben. */
  _v2Typing() {
    const a = this.shadowRoot && this.shadowRoot.activeElement;
    return !!(a && this._uiVersion() !== "v1" && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.closest(".v2"));
  },

  _v2Room(r, narrow) {
    const st = this._v2State(), c = r.climate || {}, res = r.result || {}, tag = this._v2RoomTag(r);
    const ac = (r.ac_entities || []).length > 0;
    const tabs = [["plan", "Plan"], ["rules", "Regeln"], ["dev", "Geräte"], ...(ac ? [["ac", "Klima"]] : []), ["more", "Mehr"]];
    if (!tabs.some(([k]) => k === st.rtab)) st.rtab = "plan";
    const heat = (r.climates || []).some((x) => x.hvac_action === "heating");
    const why = r.manual ? `✋ von Hand bis ${hm(r.manual.until)}` : res.until ? `${res.rule && res.rule !== "plan" ? `${res.reason || ""} · ` : "nach Wochenplan "}bis ${hm(res.until)}${res.next_level_name ? `, dann ${res.next_level_name}${res.next_level && r.levels[res.next_level] != null ? ` ${num(r.levels[res.next_level])} °` : ""}` : ""}` : (res.reason || "");
    const h = this._v2Hist(r), sums = h ? this._v2HeatSums(h) : null;
    const draft = this._v2Dirty() && this._editor.room.id === r.id, err = st.saveErr || (draft && this._editor.error) || "";
    return `<div class="rhead">${narrow ? `<button class="vbtn" data-a="v2tab" data-v="house">‹ Haus</button>` : ""}<h2>${esc(r.name)}</h2>${tag ? `<span class="tag ${tag[0]}" title="${esc(tag[2])}">${esc(tag[1])}</span>` : ""}<span class="sp"></span>
        <button class="vbtn pri" data-a="ctl" data-v="${esc(r.id)}">${this._v2Ico(r)} Bedienen</button></div>
      <div class="rnow"><span class="big">${num(c.current_temperature)} °</span><span class="s">Soll</span><b>${res.hvac_mode === "off" ? "aus" : `${num(res.temperature)} °`}</b>${this._v2Lvl(r)}<span class="s">${esc(why)}${heat ? " · heizt gerade" : ""}</span>
        ${r.manual ? `<button class="vbtn" data-a="clear" data-v="${esc(r.id)}">Zurück zum Plan</button>` : ""}</div>
      ${(r.hints || []).length || r.kind_hint ? `<div class="v2hint">${this._foreignHtml(r)}</div>` : ""}${this._stuck(r).length ? `<div class="v2hint">${this._stuckHtml(r)}</div>` : ""}${this._v2TipsHtml(r)}
      ${this._v2BandAny(r, narrow, h)}
      <div class="sumrow">${sums ? `<div>Letzte 24 h geheizt <b>${num(sums.h24)} h</b></div><div>heute <b>${num(sums.today)} h</b></div>` : `<div>Verlauf wird geladen …</div>`}${(() => {
        const sh = this._v2GasShare(r);
        return sh ? `<div title="Haus-Gas heute, verteilt nach der Heizzeit aller Räume – grobe Schätzung">Gas heute <b>≈ ${num(sh.m3)} m³</b> (≈ ${num(sh.m3 * sh.f, 0)} kWh · ${num(sh.pct, 0)} % des Hauses)</div>` : "";
      })()}</div>
      ${this._admin ? `<div class="rtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-a="v2rtab" data-v="${k}" class="${st.rtab === k ? "on" : ""}">${l}</button>`).join("")}</div>
      ${st.rtab === "plan" ? this._v2Plan(r) : this._v2RoomTab(r, st.rtab)}` : `<p class="vhint">Einstellungen ändern nur Administratoren. Bedienen geht über „Bedienen“.</p>`}
      ${draft ? `<div class="save"><b>Geändert</b>${err ? `<span class="err">${esc(err)}</span>` : ""}<span class="sp"></span><button class="vbtn" data-a="v2undo">Verwerfen</button><button class="vbtn pri" data-a="v2save">Speichern</button></div>` : ""}`;
  },

  /** Reiter Regeln · Geräte · Klima · Mehr – Inhalte aus dem Editor von UI v1, eingebettet (gleiche Handler). */
  _v2RoomTab(r, tab) {
    const ed = this._v2Ed(r), room = ed.room, d = this._data, sh = this._v2Shared || {};
    if (tab === "rules") {
      return `<div class="v2set"><div class="v2box" style="grid-column:1/-1"><h3>Heute</h3>${this._todayHtml(r)}</div>${this._rulesHtml(room)}
        <div class="v2box"><h3>Hand-Änderung</h3><div class="grid2"><label>gilt<select class="inp" data-a="field" data-f="manual_mode">
          ${(sh.MANUAL_MODES || []).map(([v, n]) => `<option value="${v}" ${v === String(room.manual_mode) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label></div>
          <label class="hint" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" data-a="field" data-f="party_room" ${room.party_room ? "checked" : ""}> Party-Raum (bei Ereignis „Party“ Komfort bis 1 Uhr)</label></div>
</div>`;
    }
    if (tab === "dev") {
      const kinds = (sh.RT_KINDS || []).map(([k, n]) => `<button class="seg big ${room.kind === k ? "on" : ""}" data-a="rtkind" data-v="${k}">${esc(n)}</button>`).join("");
      return `<div class="v2set"><div class="v2box"><h3>Thermostate</h3>
          ${r.kind_hint && r.kind_hint.kind === room.kind ? this._kindHintHtml(r, true) : ""}
          <div class="pills">${kinds}</div><div class="hint">${(sh.RT_KIND_HINT || {})[room.kind] || ""}</div>
          <div class="ths">${this._thermoHtml(room)}</div>
          ${room.climate_entities.length > 1 ? `<div class="grid2" style="margin-top:8px"><label>Mehrere Thermostate<select class="inp" data-a="field" data-f="linked">
            <option value="1" ${room.linked !== false ? "selected" : ""}>gemeinsam – Hand-Änderung gilt für alle</option>
            <option value="0" ${room.linked === false ? "selected" : ""}>einzeln – jedes eigene Hand-Änderung</option></select></label></div>` : ""}
          ${room.kind === "direct" ? `<label class="hint" style="display:flex;gap:6px;align-items:flex-start;margin-top:8px"><input type="checkbox" data-a="field" data-f="keep_device_mode" ${room.keep_device_mode ? "checked" : ""}> <span>Thermostat-Modus nicht ändern – „auto“ (eigener Wochenplan im Gerät) ist gewollt. Sonst stellt HomeRhythm ein Thermostat auf „auto“ zurück auf Heizen (höchstens 3× in 24 h).</span></label>` : ""}
          <button class="btn" style="margin-top:6px" data-a="allthermo">${ed.all ? "Nur Thermostate dieser Art im Bereich zeigen" : "Alle Thermostate zeigen"}</button></div>
        <div class="v2col"><div class="v2box"><h3>Ventil</h3>${(r.climates || []).filter((c) => !c.gone).map((c) => `<div style="margin-bottom:6px"><b>${esc(c.name)}</b>${this._heatHtml(c.heat) || `<div class="vhint">noch keine Angabe</div>`}</div>`).join("") || `<div class="none">keine Thermostate</div>`}</div>${this._winEditorHtml(r, room)}</div>
        <div class="v2box"><h3>Raumtemperatur jetzt</h3>${this._rtHtml(r)}<hr style="border:0;border-top:1px solid var(--v2line);margin:10px 0">${noStep(this._rtEditorHtml(room))}</div>
        <div class="v2box">${noStep(this._ctlEditorHtml(room))}</div>
        <div class="v2box"><h3>Luftfeuchte</h3>${this._humHtml(room)}</div></div>`;
    }
    if (tab === "ac") return `<div class="v2set">${room.ac_entities.length ? this._acHtml(room) : `<div class="none">Keine Klimaanlage in diesem Raum (Geräte → Rolle „Klimaanlage“).</div>`}</div>`;
    // Mehr: Zustand, Raum, von außen geändert
    const areaOpts = `<option value="">– kein Bereich –</option>` + d.areas.map((a) => `<option value="${esc(a.id)}" ${a.id === room.area_id ? "selected" : ""}>${esc(a.name)}</option>`).join("");
    const radio = (r.climates || []).map((c) => { const rd = c.radio || {}; return `<div class="mrow" data-a="radio" data-v="${esc(c.entity_id)}"><span class="d"><b>${esc(c.name)}</b><small>${esc(`${rd.level === "red" ? "hängt" : rd.level === "yellow" ? "auffällig" : "zuverlässig"} · ${rd.cmd_total ? `${rd.cmd_ok} von ${rd.cmd_total} Befehlen rechtzeitig` : "noch keine Befehle"} (24 h)`)}</small></span><span>📶 ›</span></div>`; }).join("");
    const foreign = (r.foreign || []).map((f) => `<div class="mrow" style="cursor:default"><span style="width:120px;flex:none">${esc(new Date(f.at).toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }))}</span><b style="width:90px;flex:none">${esc(f.value)}</b><span class="d"><small>${esc(f.name || f.entity_id)}${f.ref ? ` · ${esc(f.ref)}` : ""}${f.note ? ` · ${esc(f.note)}` : ""}</small></span></div>`).join("");
    return `<div class="v2set"><div class="v2box"><h3>Funk</h3>${radio || `<div class="none">keine Thermostate</div>`}</div>
      <div class="v2box"><h3>Raum</h3><div class="grid2"><label>Name<input type="text" value="${esc(room.name)}" data-a="field" data-f="name"></label>
        <label>Bereich<select class="inp" data-a="field" data-f="area_id">${areaOpts}</select></label></div>
        <label class="hint" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" data-a="field" data-f="enabled" ${room.enabled ? "checked" : ""}> HomeRhythm steuert diesen Raum</label>
        ${this._admin ? `<div style="margin-top:10px"><button class="btn warn" data-a="delete">Raum entfernen</button></div>` : ""}</div>
      <div class="v2box" style="grid-column:1/-1"><h3>Von außen geändert${(r.foreign || []).length ? ` (${r.foreign.length})` : ""}</h3>${foreign || `<div class="none">nichts in letzter Zeit</div>`}</div></div>`;
  },

  // ---------------------------------------------------------------- 0.13.0: Fenster & Türen
  /** Abschnitt „Fenster & Türen“ im Raum-Editor (Reiter Geräte). */
  _winEditorHtml(r, room) {
    const d = this._data, w = room.window || { contacts: [] }, all = d.contact_sensors || [], ed = this._editor || {};
    const chosen = new Set(w.contacts || []);
    const list = all.filter((c) => chosen.has(c.entity_id) || ed.winAll || !room.area_id || c.area_id === room.area_id);
    const areaName = (id) => ((d.areas || []).find((a) => a.id === id) || {}).name || "";
    const ws = r.window_state || {};
    const st = (c) => c.state === "on" ? `<small class="winopen">offen</small>` : ["unavailable", "unknown"].includes(c.state) ? `<small class="warnt">nicht erreichbar</small>` : `<small>zu</small>`;
    const rows = list.map((c) => `<label class="rtsub"><input type="checkbox" data-a="win" data-f="contact" data-v="${esc(c.entity_id)}" ${chosen.has(c.entity_id) ? "checked" : ""}> ${esc(c.name)}${room.area_id && c.area_id && c.area_id !== room.area_id ? ` <small class="warnt">· ${esc(areaName(c.area_id))}</small>` : ""} ${st(c)}</label>`).join("")
      || `<div class="hint">Im Bereich ist kein Fenster- oder Türkontakt.</div>`;
    const dur = (s) => s === 0 ? "sofort" : s < 60 ? `${s} s` : `${s / 60} min`;
    const sel = (f, vals) => `<select class="inp" data-a="win" data-f="${f}">${vals.map((v) => `<option value="${v}" ${Number(w[f]) === v ? "selected" : ""}>${dur(v)}</option>`).join("")}</select>`;
    const trv = (r.climates || []).some((c) => /sonoff/i.test(c.name || "") || /trv/i.test(c.entity_id));
    const opts = chosen.size ? `
      <div class="winsub">Wann</div>
      <label class="winrow">Heizung aus nach ${sel("off_delay", [0, 30, 60, 120, 300])}</label>
      <div class="hint" style="margin-top:-2px">Kurz Lüften oder Tür auf/zu zählt nicht.</div>
      <label class="winrow">Wieder heizen nach dem Schließen ${sel("on_delay", [0, 30, 60, 120])}</label>
      <div class="winsub">Was passiert</div>
      <label class="rtsub"><input type="radio" name="winact" data-a="win" data-f="action" value="off" ${w.action !== "frost" ? "checked" : ""}> Thermostat aus <small>(Frostschutz des Geräts bleibt aktiv)</small></label>
      <label class="rtsub"><input type="radio" name="winact" data-a="win" data-f="action" value="frost" ${w.action === "frost" ? "checked" : ""}> auf <select class="inp" data-a="win" data-f="frost" style="width:auto">${[5, 7, 10, 12].map((v) => `<option value="${v}" ${Number(w.frost) === v ? "selected" : ""}>${v}</option>`).join("")}</select> °C stellen <small>(für Thermostate ohne „aus“)</small></label>
      <label class="rtsub"><input type="checkbox" data-a="win" data-f="long_warn" ${w.long_warn !== false ? "checked" : ""}> Meldung, wenn länger als 30 min offen</label>
      ${trv ? `<div class="winhint">Thermostate mit eigener Fenstererkennung (Temperatursturz) dürfen sie anlassen – HomeRhythm reagiert auf den Kontakt meist früher.</div>` : ""}
      ${(ws.bt_contacts || []).length ? `<div class="winhint warn">Better Thermostat hat schon eigene Fensterkontakte: <b>${esc(ws.bt_contacts.join(", "))}</b>. Bitte nur an einer Stelle eintragen – sonst schalten beide.</div>` : ""}`
      : `<div class="hint" style="margin-top:6px">Kein Kontakt gewählt – Fenster werden nicht beachtet.</div>`;
    return `<div class="v2box"><h3>Fenster &amp; Türen</h3><div class="hint">Ist eins davon offen, heizt der Raum nicht. Danach geht es mit dem Plan weiter.</div>
      ${rows}<button class="linkbtn" data-a="winall">${ed.winAll ? "Nur Kontakte aus diesem Bereich" : "Kontakte aus anderen Bereichen zeigen"}</button>${opts}</div>`;
  },
  /** Kurztext für Raumzeile/Etikett: offen seit … · Heizung aus / aus in … / heizt wieder in … */
  _winText(r) {
    const ws = r.window_state; if (!ws) return null;
    const t = (iso) => iso ? new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
    if (ws.active && ws.since) return `Fenster offen seit ${t(ws.since)} · Heizung aus`;
    if (ws.active && ws.on_at) return `Fenster zu · heizt wieder ab ${t(ws.on_at)}`;
    if ((ws.open || []).length) return `Fenster offen seit ${t(ws.since)} · aus ab ${t(ws.off_at)}`;
    return null;
  },

  // ---------------------------------------------------------------- 0.10.2: Tipps, lange Hand-Änderung
  /** Kästen auf der Raum-Seite: Hand-Änderung läuft lange über dem Plan · wird regelmäßig von Hand verstellt (nur Tipp). */
  _v2TipsHtml(r) {
    const d = this._data, out = [], ml = r.manual_long;
    if (ml) out.push(`<div class="v2hint"><div class="hintrow"><span>✋ Seit ${esc(when(ml.since, d.now))} von Hand auf <b>${num(ml.temperature)} °</b> – nach Plan wäre jetzt ${ml.plan_temperature == null ? "aus" : `${esc(ml.plan_level || "")} ${num(ml.plan_temperature)} °`}. Die Hand-Änderung gilt noch bis ${esc(when(ml.until, d.now))}.</span>
      <span class="hbtns"><button class="btn sm" data-a="clear" data-v="${esc(r.id)}">Zurück zum Plan</button></span></div></div>`);
    for (const tp of r.tips || []) out.push(`<div class="v2hint tip"><div class="hintrow"><span>💡 ${esc(tp.text)}</span>
      <span class="hbtns">${this._admin ? `<button class="btn sm" data-a="v2rtab" data-v="plan">Plan ansehen</button><button class="btn sm" data-a="dismiss" data-v="${esc(tp.id)}">ausblenden</button>` : ""}</span></div></div>`);
    return out.join("");
  },

  // ---------------------------------------------------------------- 0.10.2: Verlauf 3 / 7 Tage
  /** Zeitband (gestern–morgen) oder Verlauf über 3 / 7 Tage – Wahl je Gerät gemerkt. */
  _v2BandAny(r, narrow, h) {
    const days = [1, 3, 7].includes(this._pref("v2BandDays", 1)) ? this._pref("v2BandDays", 1) : 1;
    const sw = `<span class="bsw" role="group" aria-label="Zeitraum">${[[1, narrow ? "±12 h" : "gestern–morgen"], [3, "3 Tage"], [7, "7 Tage"]].map(([n, l]) => `<button data-a="v2bdays" data-v="${n}" class="${days === n ? "on" : ""}">${l}</button>`).join("")}</span>`;
    if (days === 1) return this._v2Band(r, narrow, h, sw);
    return this._v2LongBand(r, narrow, days, this._v2HistN(r, days), sw);
  },
  /** HA-Verlauf über n Tage (Ist, Soll, heizt), 5 Min. zwischengespeichert. */
  _v2HistN(r, days) {
    const st = this._v2State(), key = `${r.id}|${days}`, cache = (st.histN = st.histN || {});
    const ents = (r.climates || []).map((c) => c.entity_id);
    if (!ents.length) return null;
    if (cache[key] && Date.now() - cache[key].at < 300000) return cache[key].h;
    if (!cache[key] || !cache[key].loading) {
      cache[key] = { ...(cache[key] || {}), loading: true };
      const end = new Date(this._data.now), start = new Date(end.getTime() - days * 864e5);
      this._ws({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ents,
        minimal_response: false, no_attributes: false, significant_changes_only: false })
        .then((res) => { cache[key] = { h: this._v2HistParse(res, ents, start, end), at: Date.now() }; this._render(); },
          () => { cache[key] = { h: { ist: [], heat: [], soll: [], start: start.getTime(), end: end.getTime() }, at: Date.now() }; this._render(); });
    }
    return cache[key].h || null;
  },
  _v2LongBand(r, narrow, days, h, sw) {
    const d = this._data, nowMs = new Date(d.now).getTime(), lo = nowMs - days * 864e5;
    const W = Math.max(300, Math.round((this.clientWidth || 900) - (narrow ? 24 : 260))), L = 32, R = 8, top = 6, chartH = narrow ? 110 : 130;
    const heatY = top + chartH + 8, axY = heatY + 30, H = axY + 8;
    const head = `<div class="bandh"><b style="color:var(--primary-text-color)">Letzte ${days} Tage</b>${sw}<span class="sp"></span>
      <span class="lg"><i style="background:var(--v2sub);height:2px"></i>Soll</span><span class="lg"><i style="background:var(--primary-text-color);height:2px"></i>Ist</span><span class="lg"><i style="background:#e8833a"></i>heizt</span></div>`;
    if (!h) return `<div class="band">${head}<div class="expl">Verlauf wird geladen …</div></div>`;
    if (!h.ist.length && !h.soll.length) return `<div class="band">${head}<div class="expl">Für diesen Zeitraum ist kein Verlauf aufgezeichnet.</div></div>`;
    const x = (ms) => L + (ms - lo) / (nowMs - lo) * (W - L - R);
    const temps = h.ist.map((p) => p[1]).concat(h.soll.map((p) => p[1]).filter((v) => v != null));
    const tMin = Math.floor(Math.min(16, ...temps) - 0.5), tMax = Math.ceil(Math.max(22, ...temps) + 0.5);
    const y = (t) => top + chartH - (t - tMin) / (tMax - tMin) * chartH;
    const g = [];
    for (let t = Math.ceil(tMin / 2) * 2; t <= tMax; t += 2) g.push(`<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--v2line)"/><text x="${L - 4}" y="${y(t) + 4}" font-size="11" text-anchor="end" fill="var(--v2sub)">${t}°</text>`);
    // Tagesgrenzen und Beschriftung
    const d0 = new Date(lo); d0.setHours(0, 0, 0, 0);
    for (let t = d0.getTime(); t < nowMs; t += 864e5) {
      const dt = new Date(t), mid = Math.max(lo, t) + Math.min(864e5, nowMs - Math.max(lo, t)) / 2;
      if (t > lo) g.push(`<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${top}" y2="${heatY + 10}" stroke="var(--v2line)"/>`);
      if (Math.min(t + 864e5, nowMs) - Math.max(lo, t) >= 12 * 3600e3 || t >= new Date(nowMs).setHours(0, 0, 0, 0)) g.push(`<text x="${x(mid).toFixed(1)}" y="${axY}" font-size="11" text-anchor="middle" fill="var(--v2sub)">${esc(dt.toLocaleDateString("de-DE", narrow && days > 3 ? { weekday: "short" } : { weekday: "short", day: "numeric", month: "numeric" }))}</text>`);
    }
    // Soll als Stufenlinie (grau gestrichelt), Ist als Linie
    const step = (pts, last) => { const o = []; pts.forEach(([t, v], i) => { if (v == null) return; if (i && pts[i - 1][1] != null) o.push(`${x(t).toFixed(1)},${y(pts[i - 1][1]).toFixed(1)}`); o.push(`${x(t).toFixed(1)},${y(v).toFixed(1)}`); }); if (last != null && o.length) o.push(`${x(nowMs).toFixed(1)},${y(last).toFixed(1)}`); return o.join(" "); };
    const sl = h.soll.filter((p) => p[1] != null);
    if (sl.length) g.push(`<polyline fill="none" stroke="var(--v2sub)" stroke-width="1.5" stroke-dasharray="4 3" points="${step(h.soll, sl[sl.length - 1][1])}"/>`);
    if (h.ist.length) g.push(`<polyline fill="none" stroke="var(--primary-text-color)" stroke-width="1.6" points="${step(h.ist, h.ist[h.ist.length - 1][1])}"/>`);
    g.push(`<text x="${L - 4}" y="${heatY + 9}" font-size="10" text-anchor="end">🔥</text><rect x="${L}" y="${heatY}" width="${W - L - R}" height="10" fill="var(--v2soft)"/>`);
    let on = 0;
    h.heat.forEach(([a, b]) => { const a1 = Math.max(a, lo); if (b > a1) { on += b - a1; g.push(`<rect x="${x(a1).toFixed(1)}" y="${heatY}" width="${Math.max(1, x(b) - x(a1)).toFixed(1)}" height="10" fill="#e8833a"/>`); } });
    return `<div class="band">${head}<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Verlauf ${esc(r.name)} ${days} Tage">${g.join("")}</svg>
      <div class="expl">In ${days} Tagen ${num(on / 3600e3)} h geheizt (≈ ${num(on / 3600e3 / days)} h am Tag). Soll und Ist aus dem Verlauf von Home Assistant.</div></div>`;
  },

  // ---------------------------------------------------------------- 0.10.2: neuer Raum als Seite
  /** Neuer Raum: Name, Bereich, Thermostate – „Anlegen“ speichert und öffnet die Raum-Seite mit allen Reitern. */
  _v2NewRoom(narrow) {
    const st = this._v2State(), ed = this._editor, room = ed.room, d = this._data, sh = this._v2Shared || {};
    const areaOpts = `<option value="">– kein Bereich –</option>` + d.areas.map((a) => `<option value="${esc(a.id)}" ${a.id === room.area_id ? "selected" : ""}>${esc(a.name)}</option>`).join("");
    const kinds = (sh.RT_KINDS || []).map(([k, n]) => `<button class="seg big ${room.kind === k ? "on" : ""}" data-a="rtkind" data-v="${k}">${esc(n)}</button>`).join("");
    const n = room.climate_entities.length + room.ac_entities.length, err = st.saveErr || ed.error || "";
    const lv = (k) => esc((d.level_names || {})[k] || k);
    return `<div class="rhead">${narrow ? `<button class="vbtn" data-a="v2newcancel">‹ zurück</button>` : ""}<h2>Neuer Raum</h2></div>
      <p class="vhint">Name, Bereich und Thermostate wählen, dann „Anlegen“. Plan, Regeln, Raumtemperatur und alles Weitere stellst du danach in den Reitern des Raums ein.</p>
      <div class="v2set"><div class="v2box"><h3>Raum</h3><div class="grid2"><label>Name<input type="text" value="${esc(room.name)}" data-a="field" data-f="name" placeholder="z. B. Küche"></label>
          <label>Bereich in Home Assistant<select class="inp" data-a="field" data-f="area_id">${areaOpts}</select></label></div>
          <div class="hint">Mit Bereich schlägt HomeRhythm die Thermostate des Bereichs vor.</div></div>
        <div class="v2box"><h3>Thermostate</h3><div class="pills">${kinds}</div><div class="hint">${(sh.RT_KIND_HINT || {})[room.kind] || ""}</div>
          <div class="ths">${this._thermoHtml(room)}</div>
          <button class="btn" style="margin-top:6px" data-a="allthermo">${ed.all ? "Nur Thermostate dieser Art im Bereich zeigen" : "Alle Thermostate zeigen"}</button></div>
        <div class="v2box" style="grid-column:1/-1"><h3>Startplan</h3><div class="vhint">Mo–Fr ${lv("nacht")} bis 5:30, ${lv("komfort")} 6–8 und 17–22 Uhr · Sa/So ${lv("komfort")} 7:30–22:30 · sonst ${lv(room.default_level)}. Ändern nach dem Anlegen im Reiter Plan.</div></div></div>
      <div class="save"><b>Neuer Raum</b>${err ? `<span class="err">${esc(err)}</span>` : n ? "" : `<span class="err">mindestens ein Thermostat wählen</span>`}<span class="sp"></span>
        <button class="vbtn" data-a="v2newcancel">Abbrechen</button><button class="vbtn pri" data-a="v2newsave" ${n ? "" : "disabled"}>Anlegen</button></div>`;
  },
  _v2NewRoomStart(areaId) {
    const st = this._v2State();
    if (!this._v2Leave()) return;
    const room = this._editorRoom(null, areaId || null);
    this._editor = { room, error: null, preview: null, v2: true, isNew: true, orig: "" };
    st.newRoom = true; st.tab = "rooms"; st.mel = false; st.saveErr = "";
    this._render();
  },
  async _v2NewRoomSave() {
    const st = this._v2State(), ed = this._editor;
    if (!ed || !ed.isNew) return;
    const room = JSON.parse(JSON.stringify(ed.room));
    room.levels = Object.fromEntries(Object.entries(room.levels).map(([k, v]) => [k, Number(v)]));
    try {
      const res = await this._ws({ type: "home_rhythm/room/save", room });
      this._editor = null; st.newRoom = false; st.saveErr = ""; st.days = {};
      st.room = res && res.id; st.rtab = "plan";
      await this._fetch();
    } catch (err) {
      st.saveErr = (err && err.message) || "Anlegen fehlgeschlagen";
    }
    this._render();
  },

  // ---------------------------------------------------------------- Verlauf (HA-History) für Ist und „heizt“
  /** Verlauf der Thermostate eines Raums, letzte 24 h, 5 Min. zwischengespeichert. Lädt im Hintergrund. */
  _v2Hist(r) {
    const st = this._v2State(), key = r.id, cache = (st.hist = st.hist || {});
    const ents = (r.climates || []).map((c) => c.entity_id);
    if (!ents.length) return null;
    if (cache[key] && Date.now() - cache[key].at < 300000) return cache[key].h;
    if (!cache[key] || !cache[key].loading) {
      cache[key] = { ...(cache[key] || {}), loading: true };
      const end = new Date(this._data.now), start = new Date(end.getTime() - 24 * 3600e3);
      this._ws({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ents,
        minimal_response: false, no_attributes: false, significant_changes_only: false })
        .then((res) => { cache[key] = { h: this._v2HistParse(res, ents, start, end), at: Date.now() }; this._render(); },
          () => { cache[key] = { h: { ist: [], heat: [], start: start.getTime(), end: end.getTime() }, at: Date.now() }; this._render(); });
    }
    return cache[key].h || null;
  },
  /** Kompakte HA-Antwort → Ist-Punkte des ersten Thermostats und Zeiträume, in denen eines heizt (ms). */
  _v2HistParse(res, ents, start, end) {
    const s0 = start.getTime(), e0 = end.getTime(), ist = [], spans = [], soll = [];
    ents.forEach((eid, i) => {
      const rows = (res && res[eid]) || [];
      let attrs = {}, on = null;
      for (const x of rows) {
        const t = Math.max(s0, Math.round((x.lu || x.last_updated_ts || 0) * 1000) || Date.parse(x.last_updated || 0));
        attrs = x.a || x.attributes || attrs;
        if (i === 0 && attrs.current_temperature != null) ist.push([t, Number(attrs.current_temperature)]);
        if (i === 0) soll.push([t, (x.s || x.state) === "off" || attrs.temperature == null ? null : Number(attrs.temperature)]);  // 0.10.2: für 3/7 Tage
        const heating = (x.s || x.state) !== "off" && attrs.hvac_action === "heating";
        if (heating && on == null) on = t;
        if (!heating && on != null) { spans.push([on, t]); on = null; }
      }
      if (on != null) spans.push([on, e0]);
    });
    spans.sort((a, b) => a[0] - b[0]);
    const heat = [];
    for (const sp of spans) { const l = heat[heat.length - 1]; if (l && sp[0] <= l[1]) l[1] = Math.max(l[1], sp[1]); else heat.push([...sp]); }
    return { ist, heat, soll, start: s0, end: e0 };
  },
  _v2HeatSums(h) {
    const mid = new Date(this._data.now); mid.setHours(0, 0, 0, 0);
    const sum = (from) => h.heat.reduce((a, [x, y]) => a + Math.max(0, y - Math.max(x, from)), 0) / 3600e3;
    return { h24: sum(h.start), today: sum(mid.getTime()) };
  },

  // ---------------------------------------------------------------- Zeitband gestern–morgen
  _v2DayType(dt) { const w = dt.getDay(); return w === 6 ? "sa" : w === 0 ? "so" : "wd"; },
  _v2Band(r, narrow, h, sw = "") {
    const st = this._v2State(), d = this._data, COLORS = this.constructor.__hrColors || {};
    const now = new Date(d.now), nowMs = now.getTime(), span = narrow ? 12 : 24;
    const W = Math.max(300, Math.round((this.clientWidth || 900) - (narrow ? 24 : 260))), L = 32, R = 8;
    const top = 6, chartH = narrow ? 110 : 130, heatY = top + chartH + 8, evY = heatY + 22, axY = evY + 26, H = axY + 8;
    const x = (ms) => L + ((ms - nowMs) / 3600e3 + span) / (2 * span) * (W - L - R);
    const lo = nowMs - span * 3600e3, hi = nowMs + span * 3600e3;
    // Soll aus day_states (gestern, heute, morgen) – je Viertelstunde Stufe und Temperatur
    const segs = [];
    for (const off of [-1, 0, 1]) {
      const day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() + off);
      const ds = this._v2Day(isoDate(day));
      if (!ds || !ds.slots || !ds.rooms) continue;
      const idx = ds.rooms.filter((q) => !q.paused).findIndex((q) => q.id === r.id);
      if (idx < 0) continue;
      for (let q = 0; q < 96; q++) {
        const s = ds.slots[q] && ds.slots[q].r[idx]; if (!s) continue;
        const a = day.getTime() + q * 900e3, b = a + 900e3; if (b <= lo || a >= hi) continue;
        const lvl = s[2] === "off" ? "aus" : s[6] ? "hand" : s[0], temp = s[2] === "off" ? null : s[1];
        const l = segs[segs.length - 1];
        if (l && l.lvl === lvl && l.temp === temp && l.b === a) l.b = b; else segs.push({ a, b, lvl, temp });
      }
    }
    const temps = segs.map((s) => s.temp).filter((t) => t != null).concat((h ? h.ist : []).map((p) => p[1]));
    const tMin = Math.floor(Math.min(16, ...temps) - 0.5), tMax = Math.ceil(Math.max(22, ...temps) + 0.5);
    const y = (t) => top + chartH - (t - tMin) / (tMax - tMin) * chartH;
    const g = [];
    g.push(`<rect x="${x(nowMs)}" y="${top}" width="${x(hi) - x(nowMs)}" height="${chartH}" fill="var(--v2soft)" opacity=".6"/>`);
    for (let t = Math.ceil(tMin / 2) * 2; t <= tMax; t += 2) g.push(`<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--v2line)"/><text x="${L - 4}" y="${y(t) + 4}" font-size="11" text-anchor="end" fill="var(--v2sub)">${t}°</text>`);
    segs.forEach((s, i) => {
      const a = Math.max(s.a, lo), b = Math.min(s.b, hi), t = s.temp == null ? tMin : s.temp;
      g.push(`<rect class="ev" data-a="v2seg" data-v="${i}" x="${x(a).toFixed(1)}" y="${y(t).toFixed(1)}" width="${Math.max(1, x(b) - x(a)).toFixed(1)}" height="${(top + chartH - y(t)).toFixed(1)}" fill="${COLORS[s.lvl] || "#888"}" opacity="${s.a >= nowMs ? 0.28 : 0.45}"><title>${hm(new Date(s.a).toISOString())}–${hm(new Date(s.b).toISOString())} ${esc(d.level_names[s.lvl] || s.lvl)}${s.temp != null ? ` ${num(s.temp)} °` : ""}</title></rect>`);
    });
    // gestrichelt: der im Plan gewählte Abschnitt an jedem Tag dieser Tagesart
    const dr = this._v2Ed(r).room;
    if (st.sel && st.sel.room === r.id) {
      const seg = (dr.schedule[st.sel.dt] || [])[st.sel.i];
      if (seg) for (let off = -2; off <= 2; off++) {
        const day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() + off);
        const dsd = this._v2Day(isoDate(day));  // 0.15.0: Zeile des Tages vom Server (Feiertag, Urlaub …), „wie …“ aufgelöst
        const dtype = this._hzSrc(dr, (dsd && dsd.heat_kind) || this._v2DayType(day), day.getDay());
        if (dtype !== st.sel.dt) continue;
        const [ah, am] = seg[0].split(":").map(Number), [bh, bm] = seg[1].split(":").map(Number);
        const a = Math.max(lo, day.getTime() + (ah * 60 + am) * 60e3), b = Math.min(hi, day.getTime() + (bh * 60 + bm) * 60e3);
        if (b > a) g.push(`<rect x="${x(a)}" y="${top + 1}" width="${x(b) - x(a)}" height="${chartH - 2}" fill="none" stroke="var(--primary-text-color)" stroke-width="2" stroke-dasharray="5 4"/>`);
      }
    }
    // Ist-Linie und „heizt“ aus dem HA-Verlauf
    if (h && h.ist.length) {
      const pts = [];
      h.ist.forEach(([t, v], i) => { if (i) pts.push(`${x(t).toFixed(1)},${y(h.ist[i - 1][1]).toFixed(1)}`); pts.push(`${x(t).toFixed(1)},${y(v).toFixed(1)}`); });
      const cur = (r.climate || {}).current_temperature;
      pts.push(`${x(nowMs).toFixed(1)},${y(cur != null ? cur : h.ist[h.ist.length - 1][1]).toFixed(1)}`);
      g.push(`<polyline fill="none" stroke="var(--primary-text-color)" stroke-width="2" points="${pts.join(" ")}"/>`);
    }
    g.push(`<text x="${L - 4}" y="${heatY + 9}" font-size="10" text-anchor="end">🔥</text><rect x="${L}" y="${heatY}" width="${x(nowMs) - L}" height="10" fill="var(--v2soft)"/>`);
    if (h) h.heat.forEach(([a, b]) => { if (b > lo) g.push(`<rect x="${x(Math.max(a, lo)).toFixed(1)}" y="${heatY}" width="${Math.max(1, x(b) - x(Math.max(a, lo))).toFixed(1)}" height="10" fill="#e8833a"/>`); });
    // Ereignisse: von außen geändert (!) und Hand (H)
    g.push(`<line x1="${L}" x2="${W - R}" y1="${evY + 7}" y2="${evY + 7}" stroke="var(--v2line)"/>`);
    const evs = this._v2Events(r).filter((e) => e.t >= lo && e.t <= hi);
    evs.forEach((e, i) => g.push(`<circle class="ev" data-a="v2ev" data-v="${i}" cx="${x(e.t).toFixed(1)}" cy="${evY + 7}" r="8" fill="${e.k === "h" ? "#a77bd6" : "#d97706"}" stroke="#fff" stroke-width="2"><title>${esc(e.text)}</title></circle><text x="${x(e.t).toFixed(1)}" y="${evY + 11}" font-size="10" text-anchor="middle" fill="#fff" pointer-events="none">${e.k === "h" ? "H" : "!"}</text>`));
    // Achse
    const step = narrow ? 3 : 6;
    const first = new Date(lo); first.setMinutes(0, 0, 0); first.setHours(Math.ceil((first.getHours() + (lo > first.getTime() ? 1 : 0)) / step) * step);
    for (let t = first.getTime(); t < hi; t += step * 3600e3) {
      if (Math.abs(x(t) - x(nowMs)) < 42) continue;  // Platz für „jetzt“
      const dt = new Date(t), dayOff = Math.round((new Date(dt).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
      const lab = `${!narrow && dt.getHours() === 0 ? (dayOff < 0 ? "gestern " : dayOff > 0 ? "morgen " : "") : ""}${String(dt.getHours()).padStart(2, "0")}:00`;
      g.push(`<text x="${x(t).toFixed(1)}" y="${axY}" font-size="11" text-anchor="middle" fill="var(--v2sub)">${lab}</text>`);
    }
    if (this._v2Prev()) {
      const pv = new Date(`${this._tlDay()}T00:00:00`).getTime() + this._selMin() * 60e3;
      if (pv > lo && pv < hi) g.push(`<line x1="${x(pv)}" x2="${x(pv)}" y1="${top}" y2="${axY - 12}" stroke="#1976d2" stroke-width="2" stroke-dasharray="4 3"/><text x="${x(pv) + 4}" y="${top + 10}" font-size="11" fill="#1976d2">Vorschau</text>`);
    }
    g.push(`<line x1="${x(nowMs)}" x2="${x(nowMs)}" y1="${top}" y2="${axY - 12}" stroke="var(--v2err)" stroke-width="2"/><text x="${x(nowMs)}" y="${axY}" font-size="11" font-weight="600" text-anchor="middle" fill="var(--v2err)">jetzt</text>`);
    const e = st.ev && st.ev.room === r.id ? st.ev : null;
    let expl = `<div class="expl">Abschnitt oder Punkt im Band antippen – dann steht hier, was war oder kommt und warum.</div>`;
    if (e && e.seg && segs[e.i]) {
      const s = segs[e.i];
      expl = `<div class="expl"><b>${hm(new Date(s.a).toISOString())}–${hm(new Date(s.b).toISOString())} ${esc(d.level_names[s.lvl] || s.lvl)}${s.temp != null ? ` ${num(s.temp)} °` : ""}</b> – ${s.b <= nowMs ? "war" : s.a > nowMs ? "kommt" : "gilt jetzt"}${s.lvl === "hand" ? " (von Hand)" : ""}.
        <div class="bt"><button class="vbtn" data-a="v2rtab" data-v="plan">Im Plan ändern ›</button></div></div>`;
    } else if (e && !e.seg && evs[e.i]) {
      const ev = evs[e.i];
      expl = `<div class="expl ${ev.k === "h" ? "" : "o"}"><b>${ev.k === "h" ? "Von Hand" : "Von außen geändert"}:</b> ${esc(ev.text)}</div>`;
    }
    return `<div class="band"><div class="bandh"><b style="color:var(--primary-text-color)">${narrow ? "Letzte und nächste 12 Stunden" : "Gestern bis morgen"}</b>${sw}<span class="sp"></span>
        <span class="lg"><i style="background:${COLORS.komfort}"></i>Soll-Stufe</span><span class="lg"><i style="background:var(--primary-text-color);height:2px"></i>Ist</span><span class="lg"><i style="background:#e8833a"></i>heizt</span></div>
      <svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Zeitband ${esc(r.name)}">${g.join("")}</svg>${expl}</div>`;
  },
  /** Punkte im Band: Änderungen außerhalb von HomeRhythm (foreign) und die laufende Hand-Änderung. */
  _v2Events(r) {
    const out = (r.foreign || []).map((f) => ({ t: Date.parse(f.at), k: "f", text: `${hm(f.at)} ${f.name || f.entity_id} auf ${f.value}${f.ref ? ` (${f.ref})` : ""}${f.note ? ` – ${f.note}` : ""}` }));
    if (r.manual && r.manual.since) out.push({ t: Date.parse(r.manual.since), k: "h", text: `seit ${hm(r.manual.since)}, gilt bis ${hm(r.manual.until)}` });
    return out.filter((e) => !isNaN(e.t)).sort((a, b) => a.t - b.t);
  },

  // ---------------------------------------------------------------- Reiter Plan
  _v2Plan(r) {
    const st = this._v2State(), d = this._data, COLORS = this.constructor.__hrColors || {};
    const dr = this._v2Ed(r).room, names = d.level_names || {};
    const lvls = (d.plan_levels || ["komfort", "absenkung", "nacht", "bad"]).filter((k) => dr.levels[k] != null);
    const levels = `<div class="levels">${lvls.map((k) => `<span class="lv"><i style="background:${COLORS[k]}"></i>${esc(names[k] || k)}<b>${num(dr.levels[k])} °</b><button data-a="v2lvl" data-v="${k}:-0.5" aria-label="${esc(names[k] || k)} kälter">−</button><button data-a="v2lvl" data-v="${k}:0.5" aria-label="${esc(names[k] || k)} wärmer">+</button></span>`).join("")}</div>`;
    const toMin = (s) => { const [a, b] = s.split(":").map(Number); return a * 60 + b; };
    const rows = HZ_ROWS.map(([k, n]) => {
      const spec = HZ_SPEC.includes(k), sl = spec ? this._hzLike(dr, k) : "";
      const blocks = (spec ? dr.schedule[this._hzSrc(dr, k, 6)] : dr.schedule[k]) || [];
      const like = spec ? (sl === "own" ? "" : sl) : (dr.schedule_like || {})[k];  // 0.10.0: verknüpft („wie Mo–Fr“/„wie Samstag“)
      let cur = 0, bar = "";
      blocks.forEach((b, i) => {
        const a = toMin(b[0]), e = toMin(b[1]);
        if (a > cur && !like) bar += `<button class="gap" data-a="v2gap" data-v="${k}:${cur}:${a}" style="left:${cur / 14.4}%;width:${(a - cur) / 14.4}%" title="Lücke – antippen für einen neuen Abschnitt">${a - cur >= 150 ? "+" : ""}</button>`;
        const on = st.sel && st.sel.room === r.id && st.sel.dt === k && st.sel.i === i;
        bar += like ? `<button data-a="v2linked" data-v="${k}" style="left:${a / 14.4}%;width:${(e - a) / 14.4}%;background:${COLORS[b[2]] || "#888"};opacity:.6" title="${b[0]}–${b[1]} ${esc(names[b[2]] || b[2])} – verknüpft (${spec ? this._hzHow(dr, k) : like === "wd" ? "wie Mo–Fr" : "wie Samstag"})">${e - a >= 150 ? b[0] : ""}</button>` : `<button data-a="v2sel" data-v="${k}:${i}" class="${on ? "sel" : ""}" style="left:${a / 14.4}%;width:${(e - a) / 14.4}%;background:${COLORS[b[2]] || "#888"}" title="${b[0]}–${b[1]} ${esc(names[b[2]] || b[2])}">${e - a >= 150 ? b[0] : ""}</button>`;
        cur = e;
      });
      if (cur < 1440 && !like) bar += `<button class="gap" data-a="v2gap" data-v="${k}:${cur}:1440" style="left:${cur / 14.4}%;width:${(1440 - cur) / 14.4}%" title="Lücke – antippen für einen neuen Abschnitt">${1440 - cur >= 150 ? "+" : ""}</button>`;
      if (spec) {  // 0.15.0: Feiertag / Urlaub zu Hause
        const opts = k === "ve" ? [["keep", "unverändert (Sa, So)"], ["own", "eigener Plan"], ["sa", "wie Samstag"], ["so", "wie Sonntag"], ["vw", "wie Urlaub Mo–Fr"]]
          : [["house", `Haus-Standard (${HZ_WIE[this._hzHouse(k)]})`], ["own", "eigener Plan"], ["wd", "wie Mo–Fr"], ["sa", "wie Samstag"], ["so", "wie Sonntag"]];
        const sel = `<small><select class="vlike" data-a="v2like" data-v="${k}" aria-label="${n}: Plan">${opts.map(([o, l]) => `<option value="${o}" ${o === sl ? "selected" : ""}>${l}</option>`).join("")}</select></small>`;
        return `${k === "hol" ? `<div class="hzsep">An besonderen Tagen</div>` : ""}<div class="pdt"><span class="lab">${n}${sel}</span>${sl === "keep" ? `<span class="vhint">Samstag wie Samstag, Sonntag wie Sonntag</span>` : `<div class="wb" style="background:${COLORS[dr.default_level]}33">${bar}</div>`}</div>`;
      }
      const copy = k !== "wd" ? `<small><select class="vlike" data-a="v2like" data-v="${k}" aria-label="${n}: Plan">
        <option value="" ${!like ? "selected" : ""}>eigener Plan</option><option value="wd" ${like === "wd" ? "selected" : ""}>wie Mo–Fr</option>${k === "so" ? `<option value="sa" ${like === "sa" ? "selected" : ""}>wie Samstag</option>` : ""}</select></small>` : "";
      return `<div class="pdt"><span class="lab">${n}${copy}</span><div class="wb" style="background:${COLORS[dr.default_level]}33">${bar}</div></div>`;
    }).join("");
    let edit;
    const seg = st.sel && st.sel.room === r.id ? (dr.schedule[st.sel.dt] || [])[st.sel.i] : null;
    if (seg) {
      edit = `<div class="pedit"><b>${Object.fromEntries(HZ_ROWS)[st.sel.dt]}</b>
        <input class="vinp" type="time" step="900" value="${seg[0]}" data-a="v2segf" data-k="0" aria-label="von"> – <input class="vinp" type="time" step="900" value="${seg[1] === "24:00" ? "23:59" : seg[1]}" data-a="v2segf" data-k="1" aria-label="bis">
        <select class="vinp" data-a="v2segf" data-k="2" aria-label="Stufe">${lvls.map((k) => `<option value="${k}" ${k === seg[2] ? "selected" : ""}>${esc(names[k] || k)}</option>`).join("")}</select>
        <span class="sp"></span><button class="vbtn" data-a="v2segdel">Abschnitt löschen</button><button class="vbtn pri" data-a="v2sel" data-v="">Fertig</button></div>`;
    } else {
      edit = `<div class="frow" style="margin-top:10px"><label class="vhint" for="v2deflvl">Außerhalb der Zeiten</label><select id="v2deflvl" class="vinp" data-a="v2deflvl">${lvls.map((k) => `<option value="${k}" ${k === dr.default_level ? "selected" : ""}>${esc(names[k] || k)}</option>`).join("")}</select></div>
        <p class="vhint" style="margin:6px 0 0">${st.planNote ? `<b>${esc(st.planNote)}</b> · ` : ""}Abschnitt antippen zum Ändern · Lücke antippen für einen neuen Abschnitt · verknüpfte (blasse) Tage ziehen mit, „eigener Plan“ macht sie frei. Haus-Standard: Einrichtung → Hausmodi.</p>`;
    }
    return `${levels}<div style="display:grid;gap:6px">${rows}<div class="pdt"><span></span><div class="wax"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div></div>${edit}`;
  },

  // ---------------------------------------------------------------- 0.15.0: Heizplan mit Feiertag und Urlaub zu Hause
  _hzHouse(k) { const m = this._data.modes || {}, as = k === "hol" ? m.holiday_as : m.vacation_as; return ["wd", "sa", "so"].includes(as) ? as : "so"; },
  _hzLike(room, k) { return (room.special_like || {})[k] || (k === "ve" ? "keep" : "house"); },
  /** Zeile → Schlüssel in schedule, dessen Zeiten gelten (wie engine.plan_source). wd = Wochentag 0–6 (So = 0), nur für „unverändert“. */
  _hzSrc(room, k, wd) {
    if (!HZ_SPEC.includes(k)) return k;
    const l = this._hzLike(room, k);
    return l === "own" ? k : l === "keep" ? (wd === 6 ? "sa" : "so") : l === "vw" ? this._hzSrc(room, "vw", wd) : l === "house" ? this._hzHouse(k) : l;
  },
  _hzHow(room, k) { const l = this._hzLike(room, k); return l === "own" ? "eigener Plan" : l === "keep" ? "unverändert" : HZ_WIE[l === "house" ? this._hzHouse(k) : l]; },
  /** Zeiten einer Zeile als lückenlose Abschnitte [von, bis, Stufe] in Minuten. */
  _hzSegs(room, key) {
    const min = (s) => { const [a, b] = s.split(":").map(Number); return a * 60 + b; }, out = [];
    let cur = 0;
    for (const b of (room.schedule || {})[key] || []) { const a = min(b[0]), e = min(b[1]); if (a > cur) out.push([cur, a, room.default_level]); out.push([a, e, b[2]]); cur = e; }
    if (cur < 1440) out.push([cur, 1440, room.default_level]);
    return out;
  },
  _hzBar(segs, now) {
    const COLORS = this.constructor.__hrColors || {}, names = this._data.level_names || {}, t = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const n = new Date(this._data.now), pos = (n.getHours() * 60 + n.getMinutes()) / 14.4;
    const txt = segs.map(([a, b, l]) => `${t(a)}–${t(b)} ${names[l] || l}`).join(", ");
    return `<div class="hzbar" role="img" aria-label="${esc(txt)}" title="${esc(txt)}">${segs.map(([a, b, l]) => `<i style="left:${(a / 14.4).toFixed(2)}%;width:${((b - a) / 14.4).toFixed(2)}%;background:${COLORS[l] || "#888"}"></i>`).join("")}${now ? `<i class="hznow" style="left:${pos.toFixed(2)}%"></i>` : ""}</div>`;
  },
  _hzSlots(slots) { const q = 1440 / slots.length, out = []; slots.forEach((l, i) => { const p = out[out.length - 1]; if (p && p[2] === l) p[1] = (i + 1) * q; else out.push([i * q, (i + 1) * q, l]); }); return out; },
  /** Kurztext zu einem Tag aus der Vorschau: Feiertag, Urlaub oder Grund, warum der Wochenplan nicht gilt. */
  _hzDayTxt(room, d) {
    if (d.why) return [d.why, d.kind === "today" ? "" : "v"];
    if (d.kind === "hol") return [`${d.holiday || "Feiertag"} · ${this._hzHow(room, "hol")}`, "h"];
    if (d.kind === "vw") return [`Urlaub zu Hause · ${this._hzHow(room, "vw")}`, "v"];
    if (d.kind === "ve") return [`Urlaub zu Hause · ${this._hzHow(room, "ve")}`, "v"];
    return d.holiday ? [`${d.holiday}, bleibt ${d.kind === "sa" ? "Samstag" : "Sonntag"}`, ""] : ["", ""];
  },
  /** Inhalt unter „Heizplan“: Wochenplan (Standard) oder die nächsten 7 Tage. */
  _hzBody(room) {
    const view = this._pref("v3HzView", "plan"), next = (this._nexts || {})[room.id], WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    const day = (iso) => { const D = new Date(iso + "T12:00:00"); return `${WD[D.getDay()]} ${D.getDate()}.${D.getMonth() + 1}.`; };
    const axis = `<span></span><div class="hzax"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;
    const lab = (t, sub, on, cls = "") => `<span class="hzl ${on ? "td" : ""}">${esc(t)}${sub ? `<small class="${cls}">${esc(sub)}</small>` : ""}</span>`;
    if (view === "next") {
      if (!next) return `<div class="hint">Vorschau wird geladen …</div>`;
      return `<div class="hzgrid">${next.map((d) => { const [t, c] = this._hzDayTxt(room, d); return lab(day(d.date), t, d.today, c) + this._hzBar(this._hzSlots(d.slots), d.today); }).join("")}${axis}</div>`;
    }
    const today = next && next.find((d) => d.today), kind = today ? today.kind : "", w0 = new Date(this._data.now).getDay();
    let h = [1, 2, 3, 4, 5, 6, 0].map((w) => { const k = w === 6 ? "sa" : w ? "wd" : "so", on = kind === k && w === w0; return lab(WD[w], "", on) + this._hzBar(this._hzSegs(room, k), on); }).join("");
    h += `<div class="hzsep">An besonderen Tagen</div>`;
    for (const k of HZ_SPEC) {
      const on = kind === k;
      h += lab(Object.fromEntries(HZ_ROWS)[k], this._hzHow(room, k), on) + (this._hzLike(room, k) === "keep" && !on ? `<span class="hint">Samstag und Sonntag wie oben</span>` : this._hzBar(this._hzSegs(room, this._hzSrc(room, k, w0)), on));
    }
    // Was in den nächsten 7 Tagen nicht nach Mo–So läuft; gleiche Tage hintereinander zusammengefasst
    const odd = [];
    for (const d of next || []) {
      const t = d.why || (d.kind === "hol" ? this._hzDayTxt(room, d)[0] : ["vw", "ve"].includes(d.kind) ? "Urlaub zu Hause, siehe „Urlaub“ oben" : "");
      const p = odd[odd.length - 1];
      if (p && p.t === t && t) p.b = d.date; else odd.push({ a: d.date, b: d.date, t });
    }
    const lines = odd.filter((o) => o.t).map((o) => `${o.a === o.b ? day(o.a) : `${day(o.a)} – ${day(o.b)}`}: ${o.t}`);
    return `<div class="hzgrid">${h}${axis}</div>${lines.length ? `<div class="hzinfo"><b>In den nächsten 7 Tagen anders</b>${lines.map((x) => `<div>${esc(x)}</div>`).join("")}<button class="linkbtn" data-a="hzview" data-v="next">Nächste 7 Tage zeigen</button></div>` : ""}`;
  },
  /** Einklappbarer Abschnitt; zugeklappt bleibt eine Kurzzeile. Gemerkt je Gerät (Standard offen). */
  _hzFold(key, title, sum, body) {
    const open = this._pref(key, true);
    return `<button class="hzf" data-a="hzfold" data-v="${key}" aria-expanded="${open}"><span class="hzc">${open ? "▾" : "▸"}</span><b>${title}</b>${open ? "" : `<small>${esc(sum)}</small>`}</button>${open ? body : ""}`;
  },
  _hzSum(room) {
    const today = ((this._nexts || {})[room.id] || []).find((d) => d.today);
    if (!today) return "";
    const names = this._data.level_names || {}, t = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const s = this._hzSlots(today.slots), rest = s.filter((x) => x[2] !== room.default_level);
    const txt = s.length === 1 ? `${names[s[0][2]] || s[0][2]} ganztägig` : rest.map(([a, b, l]) => `${names[l] || l} ${t(a)}–${t(b)}`).join(", ");
    return `heute ${today.kind === "hol" ? `${today.holiday || "Feiertag"}: ` : ""}${txt}`;
  },
  /** Einrichtung → Hausmodi: hausweiter Standard. Wirkt sofort (kein Speichern-Knopf). */
  _hzSetupHtml() {
    const m = this._data.modes || {}, st = this._v2State(), sel = (k, cur, l) => `<select class="vinp" data-a="hzset" data-k="${k}" aria-label="${l}">${["wd", "sa", "so"].map((x) => `<option value="${x}" ${x === cur ? "selected" : ""}>${HZ_WIE[x]}</option>`).join("")}</select>`;
    const odd = (k) => { const l = this._data.rooms.filter((r) => this._hzLike(r, k) !== "house"); return l.length ? ` Abweichend: ${l.map((r) => `${r.name} (${this._hzHow(r, k)})`).join(", ")}.` : " Alle Räume folgen."; };
    const tog = (k, on) => `<span class="hzseg">${[["0", "aus"], ["1", "an"]].map(([v, t]) => `<button class="seg big ${(v === "1") === !!on ? "on" : ""}" aria-pressed="${(v === "1") === !!on}" data-a="hzday" data-v="${k}:${v}">${t}</button>`).join("")}</span>`;
    const row = (t, sub, ctl) => `<div class="hzrow"><span><b>${t}</b><small>${esc(sub)}</small></span>${ctl}</div>`;
    return `<div class="v2box" style="grid-column:1/-1"><h3>Heizplan an Feiertagen und im Urlaub</h3>
      ${row("Feiertag heizt", `Standard für alle Räume, nur Mo–Fr.${odd("hol")}`, sel("holiday_as", this._hzHouse("hol"), "Feiertag heizt"))}
      ${row("Urlaub zu Hause, Mo–Fr heizt", `Am Wochenende gelten Samstag und Sonntag.${odd("vw")}`, sel("vacation_as", this._hzHouse("vw"), "Urlaub zu Hause heizt"))}
      ${row("Heiligabend heizt wie ein Feiertag", "Nur wenn der Tag auf Mo–Fr fällt. Nur Heizung, nicht die Abläufe.", tog("christmas_eve_holiday", m.xmas_eve))}
      ${row("Silvester heizt wie ein Feiertag", "Nur wenn der Tag auf Mo–Fr fällt. Nur Heizung, nicht die Abläufe.", tog("new_years_eve_holiday", m.new_years_eve))}
      <div class="vhint">Wirkt sofort. Je Raum anders: Raum bearbeiten → Plan.</div>${st.hzErr ? `<div class="hzerr">${esc(st.hzErr)}</div>` : ""}</div>`;
  },
  async _hzSave(settings) {
    const st = this._v2State();
    try { await this._ws({ type: "home_rhythm/days/save", ...settings }); st.hzErr = ""; st.days = {}; await this._fetch(); }
    catch (err) { st.hzErr = (err && err.message) || "Speichern fehlgeschlagen"; }
    this._render();
  },

  /** Plan-Klicks. true = erledigt. */
  _v2PlanClick(a, v) {
    const st = this._v2State(), r = this._data.rooms.find((q) => q.id === st.room);
    if (!r) return false;
    const toHm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    switch (a) {
      case "v2lvl": { const [k, dlt] = v.split(":"), dr = this._v2Ed(r).room; dr.levels[k] = Math.max(5, Math.min(30, Math.round((Number(dr.levels[k]) + Number(dlt)) * 2) / 2)); break; }
      case "v2sel": if (!v) st.sel = null; else { const [dt, i] = v.split(":"); st.sel = { room: r.id, dt, i: Number(i) }; } break;
      case "v2gap": {
        const [dt, a0, b0] = v.split(":"), s = Number(a0), e = Number(b0), dr = this._v2Ed(r).room;
        // neuer Abschnitt: höchstens 2 Stunden, mitten in der Lücke, auf Viertelstunden gerundet
        const len = Math.min(120, e - s), mid = Math.round(((s + e) / 2 - len / 2) / 15) * 15, a1 = Math.max(s, mid), b1 = Math.min(e, a1 + len);
        const list = dr.schedule[dt] = dr.schedule[dt] || [];
        list.push([toHm(a1), b1 === 1440 ? "24:00" : toHm(b1), "komfort"]);
        list.sort((x, y) => x[0].localeCompare(y[0]));
        st.sel = { room: r.id, dt, i: list.findIndex((x) => x[0] === toHm(a1)) };
        break;
      }
      case "v2segdel": { const dr = this._v2Ed(r).room; (dr.schedule[st.sel.dt] || []).splice(st.sel.i, 1); st.sel = null; break; }
      case "v2linked": st.sel = null; st.saveErr = ""; st.planNote = "Dieser Tag ist verknüpft – zum Ändern „eigener Plan“ wählen."; this._render(); return true;
      case "v2undo": this._editor = null; st.sel = null; st.saveErr = ""; break;
      case "v2save": this._v2SaveRoom(r); return true;
      default: return false;
    }
    this._v2ResolveLike(r);
    st.planNote = "";
    this._render();
    return true;
  },
  /** 0.10.0: verknüpfte Tage („wie Mo–Fr“, „wie Samstag“) als Kopie ihrer Vorlage führen – wie das Backend beim Speichern. */
  _v2ResolveLike(r) {
    const ed = this._editor;
    if (!ed || !ed.v2 || ed.room.id !== r.id) return;
    const sc = ed.room.schedule, like = ed.room.schedule_like || {};
    if (like.sa === "wd") sc.sa = JSON.parse(JSON.stringify(sc.wd || []));
    if (like.so) sc.so = JSON.parse(JSON.stringify(sc[like.so] || []));
  },
  /** Änderungen an Eingabefeldern (Zeit, Stufe, Standard-Stufe). */
  _v2Change(a, t) {
    if (this._uiVersion() === "v3" && this._v3Change(a, t)) return true;  // 0.12.0
    if (String(a).startsWith("fk2")) return this._fk2Change(a, t);  // 0.12.5 Funk
    if (a === "v2hgrp") { this._setPref("v2HGroup", t.checked); this._render(); return true; }  // 0.11.4
    if (a === "v3uishow" || a === "v3uidef") {  // 0.12.0: Oberflächen im Umschalter / Standard (nur Admin, serverseitig)
      const us = this._data.ui_set || { show: ["v1", "v2", "v3"], default: "v2" };
      let show = [...us.show], def = us.default;
      if (a === "v3uishow") show = t.checked ? [...new Set([...show, t.dataset.v])] : show.filter((x) => x !== t.dataset.v);
      else def = t.dataset.v;
      show = ["v1", "v2", "v3"].filter((x) => show.includes(x));
      if (!show.length) { t.checked = true; return true; }
      if (!show.includes(def)) def = show.includes("v3") ? "v3" : show[0];
      this._ws({ type: "home_rhythm/ui/set", show, default: def }).then(() => this._fetch()).catch((e) => alert(e.message || e));
      return true;
    }
    const st = this._v2State(), r = this._data.rooms.find((q) => q.id === st.room);
    // 0.10.2: neuer Raum – Bereich gewählt → Name und Thermostate des Bereichs vorschlagen (Art bleibt, wenn schon gewählt)
    if (a === "field" && t.dataset.f === "area_id" && this._editor && this._editor.isNew) {
      const old = this._editor.room, fresh = this._editorRoom(null, t.value || null);
      if (old.name && old.name !== ((this._data.areas.find((x) => x.id === old.area_id) || {}).name || "")) fresh.name = old.name;  // selbst getippten Namen behalten
      this._editor.room = fresh; this._render(); return true;
    }
    // Einrichtung (unabhängig vom gewählten Raum)
    if (a === "v2eset") {
      const S = (st.edraft = st.edraft || { ...((this._data.energy || {}).settings || {}) });
      S[t.dataset.k] = t.dataset.num ? (t.value === "" ? "" : Number(t.value)) : t.value; st.esaveErr = ""; this._render(); return true;
    }
    if (a === "hzset") { this._hzSave({ [t.dataset.k]: t.value }); return true; }  // 0.15.0: hausweit, wirkt sofort
    if (a === "v2start") { this._setPref("v2Start", t.value); return true; }
    if (a === "v2fhide") { this._setPref("v2FHide", t.checked); this._render(); return true; }
    if (a === "v2stabsel") { st.stab = t.value; this._render(); return true; }
    if (!r) return false;
    if (a === "v2deflvl") { this._v2Ed(r).room.default_level = t.value; this._render(); return true; }
    if (a === "v2like" && HZ_SPEC.includes(t.dataset.v)) {  // 0.15.0: Feiertag / Urlaub zu Hause
      const room = this._v2Ed(r).room, k = t.dataset.v;
      if (t.value === "own") room.schedule[k] = JSON.parse(JSON.stringify(room.schedule[this._hzSrc(room, k, 6)] || []));  // bisherige Zeiten als Ausgangspunkt
      else delete room.schedule[k];
      room.special_like = { ...room.special_like, [k]: t.value }; st.sel = null; st.planNote = "";
      this._render(); return true;
    }
    if (a === "v2like") {
      const room = this._v2Ed(r).room, like = { ...(room.schedule_like || {}) };
      if (t.value) like[t.dataset.v] = t.value; else delete like[t.dataset.v];
      room.schedule_like = like; st.sel = null;
      this._v2ResolveLike(r); this._render(); return true;
    }
    if (a !== "v2segf" || !st.sel) return false;
    const dr = this._v2Ed(r).room, list = dr.schedule[st.sel.dt] || [], seg = list[st.sel.i];
    if (!seg) return true;
    const k = Number(t.dataset.k);
    seg[k] = k === 1 && (t.value === "23:59" || t.value === "00:00") ? "24:00" : t.value;
    list.sort((x, y) => x[0].localeCompare(y[0]));
    st.sel.i = list.indexOf(seg);
    this._v2ResolveLike(r);
    this._render();
    return true;
  },
  async _v2SaveRoom(r) {
    const st = this._v2State(), ed = this._editor;
    if (!ed || !ed.v2 || ed.room.id !== r.id) return;
    const room = JSON.parse(JSON.stringify(ed.room));
    for (const k of ["window_state", "result", "today", "room_temp", "rule_texts", "active_rule", "manual", "climate", "energy", "hints", "kind_hint", "humidity", "devices", "dismissed_count", "foreign", "climates"]) delete room[k];
    room.levels = Object.fromEntries(Object.entries(room.levels).map(([k, v]) => [k, Number(v)]));
    try {
      await this._ws({ type: "home_rhythm/room/save", room });
      this._editor = null; st.sel = null; st.saveErr = "";
      st.days = {};  // Zeitband neu berechnen lassen
      await this._fetch();
    } catch (err) {
      st.saveErr = (err && err.message) || "Speichern fehlgeschlagen";
    }
    this._render();
  },

  // ---------------------------------------------------------------- Abläufe (0.10.0)
  _v2SC(k) { return ((this._v2Shared || {}).SCOL || {})[k] || "#bbb"; },
  _v2ActIco(a) { return ((this._v2Shared || {}).ACT_ICON || {})[a] || "│"; },
  _v2Today() { return (new Date(this._data.now).getDay() + 6) % 7; },  // 0 = Montag (wie week[] vom Server)
  /** letzter Protokolleintrag: ✓ / ✗ */
  _v2FLast(it) { const l = (it.log || [])[0]; return l ? { at: l.at, ok: l.kind !== "bad", sym: this._v2LogSym(l), text: l.text } : null; },
  /** Zeichen eines Protokolleintrags: ✗ Fehler, ↻ wird/wurde wiederholt, ✓ sonst */
  _v2LogSym(l) { return l.kind === "bad" ? "✗" : l.kind === "retry" ? "↻" : "✓"; },
  /** 0.15.2: Wiederholung läuft noch (nächste Prüfung nach 5 Min.; älter = z. B. Neustart dazwischen → nicht mehr behaupten) */
  _v2FRetry(it) { const l = (it.log || [])[0]; return !!(l && l.kind === "retry" && it.enabled && Date.parse(this._data.now) - Date.parse(l.at) < 10 * 60e3); },
  _v2FBad(it) { const l = (it.log || [])[0], yest = Date.parse(this._data.now) - 864e5; return !!(l && l.kind === "bad" && Date.parse(l.at) > yest); },
  _v2FTag(it) {
    if (this._v2FBad(it)) return ["r", "Fehler"];
    if (this._v2FRetry(it)) return ["o", "wird wiederholt"];
    if (!it.enabled) return ((this._data.ha_import || {}).flows || {})[it.id] ? ["g", "HA schaltet noch"] : ["g", "pausiert"];
    if (it.wait) return ["g", "ruht"];
    if (it.hand) return ["h", "✋ von Hand"];
    return null;
  },
  _v2FWhy(it) {
    if (!it.enabled) return ((this._data.ha_import || {}).ruht || []).includes(it.id) ? "aus HA übernommen – ruht, Home Assistant schaltet noch" : "pausiert";
    if (it.wait) return it.wait;
    if (it.type === "react") return (it.trigger_texts || []).join(" · ") || "Reaktion";
    return it.next ? `als Nächstes ${hm(it.next.at)} ${it.next.text}` : "kein Schaltpunkt in Sicht";
  },
  /** Tagesband eines Zeitplans (heute, 96 Viertelstunden) mit Schaltpunkten. */
  _v2FMini(it) {
    const day = this._v2Today(), wk = (it.week || [])[day];
    if (!wk) return `<div class="mini"></div>`;
    const cells = wk.map((sx) => `<i style="width:${100 / 96}%;background:${this._v2SC(sx)}"></i>`).join("");
    const marks = ((it.week_marks || [])[day] || []).map((k) => `<b class="fm" style="left:${k.m / 14.4}%" title="${esc(minHm(k.m))}">${esc(this._v2ActIco(k.a))}</b>`).join("");
    const n = new Date(this._data.now), pos = (n.getHours() * 60 + n.getMinutes()) / 14.4;
    return `<div class="mini fmini" style="opacity:${it.enabled && !it.wait ? 1 : .45}">${cells}${marks}<s style="left:${pos}%"></s></div>`;
  },
  /** 0.10.2: ⧉ – ein Gerät steckt auch in einem anderen Ablauf (gleiche Minute: der obere gewinnt). */
  _v2FOlap(it) {
    const ol = it.overlaps || [];
    return ol.length ? ` · <span class="olp" title="Diese Geräte stecken auch in anderen Abläufen. Fallen zwei Schaltpunkte auf dieselbe Minute, gilt der Ablauf, der weiter oben steht.">⧉ auch in ${esc(ol.map((o) => o.name).join(", "))}</span>` : "";
  },
  _v2FSwitch(it) {
    if (!this._admin) return "";
    // 0.11.2: aus HA übernommen und noch ruhend → kein Kästchen, sondern „Von HA übernehmen …“ (HomeRhythm an + alte Automationen aus)
    const imp = ((this._data.ha_import || {}).flows || {})[it.id];
    if (imp && imp.st === "ruht") return `<button class="vbtn himp fsw" data-a="v2impsw" data-v="${esc(imp.pid)}" title="Von HA übernehmen: HomeRhythm wird aktiv, die alten HA-Automationen werden ausgeschaltet">Übernehmen …</button>`;
    return `<label class="fsw" title="${it.enabled ? "Zeitplan aktiv – Häkchen entfernen zum Pausieren" : "Zeitplan pausiert – Häkchen setzen zum Aktivieren"}"><input type="checkbox" data-a="fenabled" data-v="${esc(it.id)}" ${it.enabled ? "checked" : ""}><span>${it.enabled ? "aktiv" : "pausiert"}</span></label>`;
  },
  _v2FTile(it) {
    const tag = this._v2FTag(it), last = this._v2FLast(it), n = (it.resolved || []).length || (it.steps || []).length;
    return `<div class="tile" role="button" tabindex="0" data-a="v2flow" data-v="${esc(it.id)}" style="${it.enabled ? "" : "opacity:.6"}">
      <span class="h"><button class="cico" data-a="v2fctl" data-v="${esc(it.id)}" title="Von Hand schalten" aria-label="${esc(it.name)} von Hand schalten">${esc(it.icon || "⏱")}</button><b>${esc(it.name)}</b><span class="sp"></span>${tag ? `<span class="tag ${tag[0]}">${esc(tag[1])}</span>` : ""}${this._v2FSwitch(it)}</span>
      <span class="why">${esc(this._v2FWhy(it))}</span>${it.type === "plan" ? this._v2FMini(it) : ""}
      <span class="f"><span>${it.type === "plan" ? `${n} Gerät${n === 1 ? "" : "e"}` : `${(it.steps || []).length} Schritt${(it.steps || []).length === 1 ? "" : "e"}`}${it.cond_text ? ` · nur wenn ${esc(it.cond_text)}` : ""}${this._v2FOlap(it)}</span><span>${last ? `zuletzt ${esc(hm(last.at))} ${last.sym}` : ""}</span></span></div>`;
  },
  _v2FRow(it) {
    const tag = this._v2FTag(it);
    return `<div class="rv fl" role="button" tabindex="0" data-a="v2flow" data-v="${esc(it.id)}" style="${it.enabled ? "" : "opacity:.6"}"><button class="cico" data-a="v2fctl" data-v="${esc(it.id)}" title="Von Hand schalten" aria-label="${esc(it.name)} von Hand schalten">${esc(it.icon || "⏱")}</button>
      <span class="nm"><b title="${esc(it.name)}">${esc(it.name)}</b>${tag ? `<span class="tag ${tag[0]}">${esc(tag[1])}</span>` : ""}${this._v2FOlap(it)}</span><span class="w"><span class="why">${esc(this._v2FWhy(it))}</span></span>
      ${it.type === "plan" ? this._v2FMini(it) : `<span class="mini0"></span>`}<span class="fsw0">${this._v2FSwitch(it)}</span></div>`;
  },
  _v2Flows(narrow) {
    const st = this._v2State(), F = this._data.flows;
    if (!F) return `<div class="soon">Abläufe werden geladen …</div>`;
    if (st.imp && this._admin) return this._v2Imp(narrow);
    if (st.flow && (st.flow === "__new" ? this._fedit && this._fedit.v2 : F.items.some((x) => x.id === st.flow))) return this._v2Flow(narrow);
    st.flow = null;
    const hideIdle = this._pref("v2FHide", false), shown = (x) => !hideIdle || (x.enabled && !x.wait), hai = this._data.ha_import;
    const items = F.items, plans = items.filter((x) => x.type === "plan" && shown(x)), reacts = items.filter((x) => x.type === "react" && shown(x));
    const lay = `<span class="vseg"><button data-a="v2lay" data-v="tiles" class="${st.lay === "tiles" ? "on" : ""}">▦ Kacheln</button><button data-a="v2lay" data-v="rows" class="${st.lay === "rows" ? "on" : ""}">☰ Zeilen</button></span>`;
    const list = (arr) => arr.length ? (st.lay === "tiles" ? `<div class="tiles">${arr.map((x) => this._v2FTile(x)).join("")}</div>` : `<div class="rows">${arr.map((x) => this._v2FRow(x)).join("")}</div>`) : `<div class="none">keine</div>`;
    const order = st.forder ? `<div class="panel"><b>Reihenfolge</b> <span class="vhint">Fallen zwei Schaltpunkte auf dieselbe Minute, gilt der obere Ablauf.</span>
      ${F.items.map((x, i) => `<div class="mrow" style="cursor:default"><span class="d">${esc(x.icon || "")} <b>${esc(x.name)}</b></span><button class="vbtn" data-a="fmove" data-v="${esc(x.id)}" data-d="-1" ${i ? "" : "disabled"} aria-label="nach oben">↑</button><button class="vbtn" data-a="fmove" data-v="${esc(x.id)}" data-d="1" ${i < F.items.length - 1 ? "" : "disabled"} aria-label="nach unten">↓</button></div>`).join("")}</div>` : "";
    // Seitenleiste „Heute“: alle Schaltpunkte von heute, vergangene mit ✓/✗ aus dem Protokoll
    const day = this._v2Today(), nowM = this._nowMin(), mid = new Date(this._data.now); mid.setHours(0, 0, 0, 0);
    const today = plans.filter((x) => x.enabled && !x.wait).flatMap((x) => ((x.week_marks || [])[day] || []).filter((k) => !k.guard).map((k) => {
      const at = mid.getTime() + k.m * 60e3, past = k.m <= nowM;
      const log = past ? (x.log || []).find((l) => Math.abs(Date.parse(l.at) - at) < 20 * 60e3) : null;
      return { m: k.m, x, k, past, ok: log ? log.kind !== "bad" : null };
    })).sort((a, b) => a.m - b.m);
    // 0.11.0: was Home Assistant heute noch selbst schaltet (nicht übernommene Automationen), mit Etikett und ausblendbar
    const haAll = this._v2HaToday(), haOn = this._pref("v2HA", true);
    const rowsT = today.map((t) => ({ m: t.m, html: `<div class="nx" style="${t.past ? "opacity:.55" : ""}"><b>${esc(minHm(t.m))}</b><span>${esc(t.x.icon || "")} ${esc(t.x.name)}<small>${esc(this._v2ActIco(t.k.a))} ${esc((this._data.flows.meta.action_names || {})[t.k.a] || t.k.a)}${t.k.sun ? " · nach Sonne" : ""}${t.past ? (t.ok === false ? " · ✗" : t.ok ? " · ✓" : "") : ""}</small></span></div>` }))
      .concat(haOn ? haAll.map((x) => ({ m: x.minute, html: `<div class="nx ha" style="${x.minute <= nowM ? "opacity:.55" : ""}"><b>${esc(minHm(x.minute))}</b><span>${esc(x.title)} <span class="tag hat">🏠 aus HA</span><small>${esc(x.text.replace(/^aus HA · /, ""))}</small></span></div>` })) : [])
      .sort((a, b) => a.m - b.m);
    const haChip = haAll.length ? `<button class="chip2 ${haOn ? "on" : ""}" data-a="v2haf" title="Schaltungen, die noch Home Assistant macht, ein-/ausblenden">🏠 HA</button>` : "";
    const side = this._v2Side("flows", "Heute", `<div class="next"><h3 class="hh">Heute ${haChip}</h3>${rowsT.map((r) => r.html).join("") || `<div class="none">heute keine Schaltpunkte</div>`}
      ${haAll.length && !haOn ? `<div class="vhint">${haAll.length} Schaltung${haAll.length === 1 ? "" : "en"} aus HA ausgeblendet</div>` : haAll.length ? `<div class="vhint">🏠 = schaltet noch Home Assistant</div>` : ""}</div>`);
    return `<div class="hgrid ${this._v2SideOpen("flows") ? "" : "col"}"><div>
      <div class="hfil">${this._admin ? `<button class="vbtn ${st.forder ? "on" : ""}" data-a="v2forder">↕ Reihenfolge</button><button class="vbtn" data-a="fnew">+ Ablauf</button>${hai && hai.open ? `<button class="vbtn himp" data-a="v2imp" data-v="">📥 Aus HA übernehmen · ${Number(hai.open) || 0} offen</button>` : ""}` : ""}<label class="fsw" style="margin:0 8px"><input type="checkbox" data-a="v2fhide" ${hideIdle ? "checked" : ""}> ruhende ausblenden</label><span class="sp"></span>${lay}</div>${order}
      <div class="floor"><b>Zeitpläne</b> ${plans.length} · ${plans.filter((x) => x.enabled && !x.wait).length} gelten gerade</div>${list(plans)}
      <div class="floor"><b>Reaktionen</b> ${reacts.length}</div>${list(reacts)}
      <p class="vhint">Symbol antippen = von Hand schalten. Von Hand geschaltet gilt bis zum nächsten Schaltpunkt.</p></div>${narrow ? "" : side}</div>`;
  },

  /** Eingebetteter Ablauf-Editor von UI v1 (gleiche Felder und Handler, gesammelt speichern). */
  _v2FEd(it) {
    if (this._fedit && this._fedit.v2 && (this._fedit.isNew || this._fedit.flow.id === it.id)) return this._fedit;
    this._fedit = { ...this._flowEditState(it, false), v2: true };
    this._fedit.orig = JSON.stringify(this._fedit.flow);
    this._flowPreview();
    return this._fedit;
  },
  /** Aufruf aus _openFlowEditor (Vorlage gewählt, Kopieren, Bearbeiten): Seite statt Dialog. */
  _v2EmbedFlow() {
    const st = this._v2State(), ed = this._fedit;
    ed.v2 = true; ed.orig = ed.isNew ? "" : JSON.stringify(ed.flow);
    st.tab = "flows"; st.flow = ed.isNew ? "__new" : ed.flow.id; st.ftab = "when";
    this.shadowRoot.getElementById("dlg").innerHTML = "";
    this._render(); this._flowPreview();
  },
  _v2FDirty() { const ed = this._fedit; return !!(ed && ed.v2 && (ed.isNew || JSON.stringify(ed.flow) !== ed.orig)); },
  _v2FLeave() {
    if (this._v2FDirty() && !confirm("Ungespeicherte Änderungen verwerfen?")) return false;
    if (this._fedit && this._fedit.v2) this._fedit = null;
    return true;
  },
  _v2Flow(narrow) {
    const st = this._v2State(), F = this._data.flows, isNew = st.flow === "__new";
    const it = isNew ? this._fedit.flow : F.items.find((x) => x.id === st.flow);
    const ed = isNew ? this._fedit : this._admin ? this._v2FEd(it) : { flow: it }, f = ed.flow, plan = f.type === "plan";
    const tabs = [["when", plan ? "Wann" : "Auslöser & Schritte"], ...(plan ? [["dev", "Geräte"]] : []), ["more", "Mehr"]];
    if (!tabs.some(([k]) => k === st.ftab)) st.ftab = "when";
    const nav = `<div class="fl">ZEITPLÄNE</div>${F.items.filter((x) => x.type === "plan").map((x) => this._v2FNav(x)).join("")}<div class="fl">REAKTIONEN</div>${F.items.filter((x) => x.type === "react").map((x) => this._v2FNav(x)).join("")}`;
    const tag = isNew ? ["v", "neu"] : this._v2FTag(it) || ["ok", "gilt"];
    const head = `<div class="rhead"><button class="vbtn" data-a="v2flows">‹ Abläufe</button><h2>${esc(f.icon || "")} ${esc(f.name || (plan ? "Neuer Zeitplan" : "Neue Reaktion"))}</h2><span class="tag ${tag[0]}">${esc(tag[1])}</span><span class="sp"></span>
      ${isNew ? "" : `${this._v2FSwitch(it)}<button class="vbtn pri" data-a="v2fctl" data-v="${esc(it.id)}">Bedienen</button>${plan ? `<button class="vbtn" data-a="fapply" data-v="${esc(it.id)}">Jetzt wie geplant</button><button class="vbtn" data-a="fskip" data-v="${esc(it.id)}">${it.skip ? "Überspringen aufheben" : "Nächsten überspringen"}</button>` : this._admin ? `<button class="vbtn" data-a="ftest" data-v="${esc(it.id)}">Jetzt testen</button>${it.run ? `<button class="vbtn" data-a="fstop" data-v="${esc(it.id)}">Abbrechen</button>` : ""}` : ""}`}</div>`;
    const band = !isNew && plan ? this._v2FBand(it, narrow) : "";
    const dirty = this._v2FDirty(), err = st.fsaveErr || ed.error || "";
    return `<div class="rgrid"><nav class="rlist" aria-label="Abläufe">${nav}</nav><div>${head}${band}
      ${this._admin ? `<div class="rtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-a="v2ftab" data-v="${k}" class="${st.ftab === k ? "on" : ""}">${l}</button>`).join("")}</div>
      ${this._datalists()}${this._v2FTab(it, f, st.ftab)}` : `<p class="vhint">Abläufe ändern nur Administratoren. Von Hand schalten geht über „Bedienen“.</p>`}
      ${dirty ? `<div class="save"><b>${isNew ? "Neu – noch nicht gespeichert" : "Geändert"}</b>${err ? `<span class="err">${esc(err)}</span>` : ""}<span class="sp"></span><button class="vbtn" data-a="v2fundo">Verwerfen</button><button class="vbtn pri" data-a="v2fsave">Speichern</button></div>` : ""}</div></div>`;
  },
  _v2FNav(x) {
    const st = this._v2State(), tag = this._v2FTag(x);
    return `<button data-a="v2flow" data-v="${esc(x.id)}" class="${x.id === st.flow ? "on" : ""}" style="${x.enabled && !x.wait ? "" : "opacity:.55"}"><span class="ic">${esc(x.icon || "")}</span><span class="rn">${esc(x.name)}</span>${tag && tag[0] === "r" ? `<span class="tag r">!</span>` : ""}</button>`;
  },
  /** Reiter Wann · Geräte · Mehr – Bausteine aus dem Ablauf-Editor von UI v1. */
  _v2FTab(it, f, tab, v3 = false) {
    const plan = f.type === "plan", meta = this._data.flows.meta, P = this._flowParts();
    if (tab === "dev") return `<div class="v2set"><div class="v2box" style="grid-column:1/-1"><h3>Geräte <small class="vhint">einzeln oder automatisch über Bereich / Etage / Label</small></h3>${P.devTags}</div></div>`;
    if (tab === "more") {
      const log = (it && it.log) || [];
      return `<div class="v2set"><div class="v2box"><h3>Ablauf</h3><div class="grid3">
          <label>Symbol<input class="inp" value="${esc(f.icon || "")}" data-a="ffield" data-f="icon" maxlength="4"></label>
          <label>Name<input class="inp" value="${esc(f.name || "")}" data-a="ffield" data-f="name" maxlength="60"></label>
          ${plan ? `<label>Art<select class="inp" data-a="ffield" data-f="kind">${Object.entries(meta.kinds).map(([k, n]) => `<option value="${k}" ${f.kind === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}</div>
          ${it && this._admin ? `<div class="btnrow" style="margin-top:10px"><button class="vbtn" data-a="fcopy" data-v="${esc(it.id)}">Kopieren</button><button class="vbtn" style="color:var(--v2err)" data-a="fdel">Löschen</button></div>` : ""}
          ${v3 && it && this._admin ? `<div class="fzst"><div class="vhint">Zustand</div><span class="v3fsw">${this._v2FSwitch(it)}</span><div class="vhint">${(((this._data.ha_import || {}).flows || {})[it.id] || {}).st === "ruht" ? "„Übernehmen …“ schaltet HomeRhythm an und die alte HA-Automation aus (nicht gelöscht)." : "Wirkt sofort – ohne Speichern."}</div></div>` : ""}</div>
        ${plan ? `<div class="v2box">${this._buttonHtml(f)}</div>` : ""}<div class="v2box">${P.nativeBox}</div>
        ${it ? `<div class="v2box" style="grid-column:1/-1"><h3>Protokoll</h3>${log.slice(0, 30).map((l) => `<div class="mrow" style="cursor:default"><span style="width:130px;flex:none">${esc(new Date(l.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" }))}</span><span class="d ${l.kind === "bad" ? "lbad" : ""}">${esc(l.text)}</span><b class="${l.kind === "bad" ? "lbad" : ""}">${this._v2LogSym(l)}</b></div>`).join("") || `<div class="none">noch nichts</div>`}</div>` : ""}</div>`;
    }
    // Wann
    if (!plan) return `<div class="v2set"><div class="v2box"><h3>Wenn – eins davon</h3>${f.triggers.map((t, i) => this._triggerHtml(t, i)).join("")}<button class="btn sm" data-a="ftrigadd">+ Auslöser</button></div>
      <div class="v2box"><h3>Und nur wenn</h3>${this._groupHtml(f.conds, "c", 0)}</div>
      <div class="v2box"><h3>Dann – der Reihe nach</h3>${f.steps.map((s, i) => this._stepHtml(s, i)).join("")}<button class="btn sm" data-a="fstepadd">+ Schritt</button>
        <label class="inl" style="margin-top:8px">Erneut ausgelöst, während es läuft: <select class="inp" data-a="ffield" data-f="mode">${Object.entries(meta.react_modes).map(([k, n]) => `<option value="${k}" ${f.mode === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label></div>
      <div class="v2box"><h3>Vorschau</h3><div id="fprev">${this._flowPreviewHtml()}</div></div></div>`;
    const times = f.mode === "simple" ? this._simpleHtml(f) : `<div class="hint" style="margin-bottom:6px">Arbeitstag = Workday-Sensor; Feiertag und „Urlaub zu Hause“ = freier Tag</div>${f.points.map((p, i) => this._pointHtml(p, i, f.kind)).join("")}<button class="btn sm" data-a="fptadd">+ Schaltpunkt</button>`;
    const rnd = f.kind === "switch" ? `<label class="inl" style="margin-top:10px">Zeiten täglich zufällig verschieben um ± <input class="inp" type="number" min="0" max="60" step="5" data-a="ffield" data-f="random" value="${esc(f.random || 0)}"> min (Urlaubssimulation)</label>` : "";
    const gilt = f.mode === "simple" ? this._giltHtml(f) : `<h3>Gilt nur wenn</h3><div class="acbox">${this._groupHtml(f.conds, "c", 0)}</div>`;
    return `<div class="v2set"><div class="v2box" style="grid-column:1/-1"><h3>${f.mode === "simple" ? "Zeiten je Tagesart" : "Schaltpunkte"} ${this._modeBarHtml(f)}</h3>${times}${rnd}</div>
      ${f.mode === "simple" ? `<div class="v2box"><h3>Bestimmte Tage <small class="vhint">jedes Jahr am selben Datum eigene Zeiten</small></h3>${this._specialDaysHtml(f, this._ensureSimple(f))}</div>` : ""}
      <div class="v2box">${gilt}</div><div class="v2box" style="grid-column:1/-1"><h3>Vorschau</h3><div id="fprev">${this._flowPreviewHtml()}</div></div></div>`;
  },

  /** Zeitband je Gerät: Vergangenheit aus dem HA-Verlauf (offen/zu, an/aus), Zukunft aus dem Plan; Schaltpunkte mit ✓/✗. */
  _v2FBand(it, narrow) {
    const st = this._v2State(), now = new Date(this._data.now), nowMs = now.getTime(), span = narrow ? 12 : 24;
    const devs = it.resolved || [], lane = 26, W = Math.max(300, Math.round((this.clientWidth || 900) - (narrow ? 24 : 260))), L = narrow ? 96 : 150, R = 8, top = 6;
    const x = (ms) => L + ((ms - nowMs) / 3600e3 + span) / (2 * span) * (W - L - R);
    const lo = nowMs - span * 3600e3, hi = nowMs + span * 3600e3, g = [];
    const hist = this._v2FHist(it), on = (sx) => ["open", "on", "pos"].includes(sx) || (typeof sx === "string" && sx !== "closed" && sx !== "off" && sx !== "unavailable" && sx !== "unknown" && sx !== "");
    const col = it.kind === "cover" ? this._v2SC("open") : this._v2SC("on");
    g.push(`<rect x="${x(nowMs)}" y="${top}" width="${x(hi) - x(nowMs)}" height="${devs.length * lane + 4}" fill="var(--v2soft)" opacity=".6"/>`);
    // Plan (flow-weit) für die Zukunft: week[] je Viertelstunde
    const planOn = [];
    for (const off of [0, 1]) {
      const d0 = new Date(now); d0.setHours(0, 0, 0, 0); d0.setDate(d0.getDate() + off);
      const wk = (it.week || [])[(this._v2Today() + off) % 7] || [];
      wk.forEach((sx, q) => { const a = d0.getTime() + q * 900e3; if (a + 900e3 > nowMs && a < hi && on(sx)) planOn.push([Math.max(a, nowMs), a + 900e3]); });
    }
    devs.forEach((dv, i) => {
      const y0 = top + i * lane, name = dv.name || dv.entity_id;
      g.push(`<text x="${L - 6}" y="${y0 + 17}" font-size="12" text-anchor="end" fill="var(--primary-text-color)">${esc(narrow && name.length > 13 ? name.slice(0, 12) + "…" : name)}</text>`);
      for (const [a, b] of (hist && hist[dv.entity_id]) || []) if (b > lo) g.push(`<rect x="${x(Math.max(a, lo)).toFixed(1)}" y="${y0 + 5}" width="${Math.max(1, x(b) - x(Math.max(a, lo))).toFixed(1)}" height="16" rx="3" fill="${col}"/>`);
      for (const [a, b] of planOn) g.push(`<rect x="${x(a).toFixed(1)}" y="${y0 + 5}" width="${Math.max(1, x(b) - x(a)).toFixed(1)}" height="16" fill="${col}" opacity=".45"/>`);
      if (dv.state === "unavailable") g.push(`<text x="${x(nowMs) - 4}" y="${y0 + 17}" font-size="11" text-anchor="end" fill="var(--v2err)">nicht erreichbar</text>`);
    });
    // Schaltpunkte gestern–morgen
    const my = top + devs.length * lane + 10, marks = [];
    for (const off of [-1, 0, 1]) {
      const d0 = new Date(now); d0.setHours(0, 0, 0, 0); d0.setDate(d0.getDate() + off);
      for (const k of (it.week_marks || [])[(this._v2Today() + off + 7) % 7] || []) {
        const at = d0.getTime() + k.m * 60e3; if (at < lo || at > hi) continue;
        const log = at <= nowMs ? (it.log || []).find((l) => Math.abs(Date.parse(l.at) - at) < 20 * 60e3) : null;
        marks.push({ at, k, log });
      }
    }
    g.push(`<line x1="${L}" x2="${W - R}" y1="${my + 7}" y2="${my + 7}" stroke="var(--v2line)"/>`);
    marks.forEach(({ at, k, log }) => {
      const past = at <= nowMs, bad = log && log.kind === "bad";
      g.push(`<text x="${x(at).toFixed(1)}" y="${my + 12}" font-size="13" text-anchor="middle" fill="${bad ? "var(--v2err)" : past ? "#2e7d32" : "var(--v2sub)"}"><title>${esc(minHm(k.m))} ${esc((this._data.flows.meta.action_names || {})[k.a] || k.a)}${log ? ` – ${esc(log.text)}` : ""}</title>${bad ? "✗" : past && log ? this._v2LogSym(log) : esc(this._v2ActIco(k.a))}</text>`);
    });
    const axY = my + 34, step = narrow ? 3 : 6;
    const first = new Date(lo); first.setMinutes(0, 0, 0); first.setHours(Math.ceil((first.getHours() + 1) / step) * step);
    for (let t = first.getTime(); t < hi; t += step * 3600e3) {
      if (Math.abs(x(t) - x(nowMs)) < 42) continue;
      const dt = new Date(t);
      g.push(`<text x="${x(t).toFixed(1)}" y="${axY}" font-size="11" text-anchor="middle" fill="var(--v2sub)">${String(dt.getHours()).padStart(2, "0")}:00</text>`);
    }
    if (this._v2Prev()) {  // 0.10.2: blaue Vorschau-Linie wie im Raum-Zeitband
      const pv = new Date(`${this._tlDay()}T00:00:00`).getTime() + this._selMin() * 60e3;
      if (pv > lo && pv < hi) g.push(`<line x1="${x(pv)}" x2="${x(pv)}" y1="${top}" y2="${axY - 12}" stroke="#1976d2" stroke-width="2" stroke-dasharray="4 3"/><text x="${x(pv) + 4}" y="${top + 10}" font-size="11" fill="#1976d2">Vorschau</text>`);
    }
    g.push(`<line x1="${x(nowMs)}" x2="${x(nowMs)}" y1="${top}" y2="${axY - 12}" stroke="var(--v2err)" stroke-width="2"/><text x="${x(nowMs)}" y="${axY}" font-size="11" font-weight="600" text-anchor="middle" fill="var(--v2err)">jetzt</text>`);
    const H = axY + 8;
    return `<div class="band"><div class="bandh"><b style="color:var(--primary-text-color)">${narrow ? "±12 Stunden" : "Gestern bis morgen"}</b><span class="sp"></span><span class="lg"><i style="background:${col}"></i>${it.kind === "cover" ? "offen" : "an"}</span><span class="lg">✓ ausgeführt</span><span class="lg">✗ Fehler</span></div>
      <svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Zeitband ${esc(it.name)}">${g.join("")}</svg>
      <div class="expl">Links: wie die Geräte standen (HA-Verlauf). Rechts: was der Plan vorsieht. Unten die Schaltpunkte.</div></div>`;
  },
  _v2FHist(it) {
    const st = this._v2State(), c = (st.fhist = st.fhist || {}), key = it.id, ents = (it.resolved || []).map((x) => x.entity_id);
    if (!ents.length) return null;
    if (c[key] && Date.now() - c[key].at < 300000) return c[key].v;
    if (!c[key] || !c[key].loading) {
      c[key] = { ...(c[key] || {}), loading: true };
      const end = new Date(this._data.now), start = new Date(end.getTime() - 24 * 3600e3);
      this._ws({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ents, minimal_response: true, no_attributes: true, significant_changes_only: false })
        .then((res) => {
          const v = {};
          for (const e of ents) {
            const rows = (res && res[e]) || [], spans = []; let from = null;
            for (const r of rows) { const t = Math.max(start.getTime(), Math.round((r.lu || r.lc || 0) * 1000)), s = r.s; const isOn = s === "open" || s === "on" || s === "opening";
              if (isOn && from == null) from = t; if (!isOn && from != null) { spans.push([from, t]); from = null; } }
            if (from != null) spans.push([from, end.getTime()]);
            v[e] = spans;
          }
          c[key] = { v, at: Date.now() }; this._render();
        }, () => { c[key] = { v: {}, at: Date.now() }; });
    }
    return (c[key] && c[key].v) || null;
  },
  async _v2SaveFlow() {
    const st = this._v2State(), ed = this._fedit;
    if (!ed || !ed.v2) return;
    try {
      // 0.13.1: aktiv/pausiert wird sofort geschaltet, nicht im Editor – beim Speichern den aktuellen Zustand nehmen,
      // sonst setzt ein offener Editor einen inzwischen geänderten Zustand zurück
      const cur = !ed.isNew && ((this._data.flows || {}).items || []).find((x) => x.id === ed.flow.id);
      const flow = cur ? { ...ed.flow, enabled: cur.enabled } : ed.flow;
      const res = await this._ws({ type: "home_rhythm/flow/save", flow });
      this._fedit = null; st.fsaveErr = ""; st.flow = res.id; st.fhist = {};
      await this._fetch();
      if (res.native_error) alert(`Gespeichert, aber automations.yaml konnte nicht geschrieben werden: ${res.native_error}`);
    } catch (err) { st.fsaveErr = (err && err.message) || "Speichern fehlgeschlagen"; }
    this._render();
  },
  /** Nach dem Zeichnen: Jahresbänder und „heute ≈ …“ im eingebetteten Ablauf-Editor füllen. */
  _v2After() {
    if (!(this._fedit && this._fedit.v2)) return;
    try {
      this._fillYears();
      this.shadowRoot.querySelectorAll("[data-calc]").forEach((el) => { el.textContent = this._sunCalc(this._calcSpec(el.dataset.calc)); });
    } catch (e) { /* Vorschau noch nicht da */ }
  },

  // ---------------------------------------------------------------- Einrichtung (0.10.0)
  _v2Setup(narrow) {
    const st = this._v2State(), d = this._data;
    if (!this._admin) return `<div class="soon">Die Einrichtung ist nur für Administratoren.<br><br>${this._v2SetupView()}</div>`;
    const msgs = this._v2Messages(), devN = msgs.look.concat(msgs.act).filter((m) => ["offline", "Batterie", "Funk"].includes(m.t)).length;
    const req = (d.requirements && d.requirements.missing) || [];
    const secs = [["rooms", "Räume anlegen"], ["modes", "Hausmodi & Voraussetzungen", req.length], ["levels", "Stufen"], ["energy", "Energie & Gas"], ["devs", "Geräte & Funk", devN], ["view", "Anzeige & Raumkarten"], ["save", "Sichern & Aufräumen"]];
    if (!secs.some(([k]) => k === st.stab)) st.stab = "modes";
    const nav = secs.map(([k, l, n]) => `<button data-a="v2stab" data-v="${k}" class="${st.stab === k ? "on" : ""}"><span class="rn">${l}</span>${n ? `<span class="tag ${k === "modes" ? "g" : "r"}">${n}</span>` : ""}</button>`).join("");
    const title = secs.find(([k]) => k === st.stab)[1];
    let body;
    switch (st.stab) {
      case "rooms": body = `<div class="v2box">${this._setupAreasHtml()}</div>`; break;
      case "modes": body = `<div class="v2set"><div class="v2box" style="grid-column:1/-1"><h3>Hausmodi</h3>${this._modesHtml()}</div>${this._hzSetupHtml()}<div class="v2box" style="grid-column:1/-1">${this._reqHtml()}</div></div>`; break;
      case "levels": this._levelsOpen = true; body = `<div class="v2box">${this._levelsHtml()}</div>`; break;
      case "energy": body = this._v2Energy(); break;
      case "devs": body = `<div class="rtabs">${[["dev", "Geräte"], ["radio", "Funk"]].map(([k, l]) => `<button data-a="v2sdev" data-v="${k}" class="${(st.sdev || "dev") === k ? "on" : ""}">${l}</button>`).join("")}</div>
        ${(st.sdev || "dev") === "dev" ? `<div class="v2box">${this._devicesHtml()}</div>` : ""}${(st.sdev || "dev") === "dev" ? "" : this._v2Radio()}`; break;
      case "view": body = this._v2SetupView(); break;
      default: body = this._v2SetupSave();
    }
    return `<div class="rgrid"><nav class="rlist" aria-label="Einrichtung">${nav}</nav><div><div class="rhead">${narrow ? `<button class="vbtn" data-a="v2tab" data-v="house">‹ Haus</button>` : ""}<h2>${esc(title)}</h2></div>
      ${narrow ? `<select class="vinp" data-a="v2stabsel" aria-label="Bereich" style="margin-bottom:10px;width:100%">${secs.map(([k, l]) => `<option value="${k}" ${st.stab === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>` : ""}${body}</div></div>`;
  },
  /** Energie & Gas – Formular mit gesammeltem Speichern (home_rhythm/energy/save, gleiches Schema wie der Optionen-Dialog). */
  _v2Energy() {
    const st = this._v2State(), e = this._data.energy || {}, S = (st.edraft = st.edraft || { ...(e.settings || {}) }), dirty = JSON.stringify(S) !== JSON.stringify(e.settings || {});
    const states = (this._hass && this._hass.states) || {};
    const sensors = (filter) => Object.keys(states).filter((k) => k.startsWith("sensor.") && filter(states[k])).sort();
    const gasCand = sensors((x) => ["m³", "kWh"].includes(x.attributes.unit_of_measurement) && ["total", "total_increasing"].includes(x.attributes.state_class) && (x.attributes.device_class === "gas" || x.attributes.device_class === "energy" || /gas/i.test(x.entity_id)));
    const opt = (list, cur, none) => `<option value="">${esc(none)}</option>${list.map((k) => `<option value="${esc(k)}" ${k === cur ? "selected" : ""}>${esc((states[k] && states[k].attributes.friendly_name) || k)} (${esc(states[k].attributes.unit_of_measurement || "")})</option>`).join("")}${cur && !list.includes(cur) ? `<option value="${esc(cur)}" selected>${esc(cur)}</option>` : ""}`;
    const num = (k, step, unit, lab) => `<label class="erow"><span>${lab}</span><span><input class="vinp n" type="number" step="${step}" value="${esc(S[k] ?? "")}" data-a="v2eset" data-k="${k}" data-num="1"> ${unit}</span></label>`;
    const g = e.gas || {}, prob = (x) => x && x.problem ? `<div class="vhint warnc">⚠ ${esc(x.problem)}</div>` : "";
    return `<div class="v2set">
      <div class="v2box"><h3>Gas <small class="vhint">neu in 0.10.0</small></h3>
        <label class="erow"><span>Gas Heizung</span><select class="vinp" data-a="v2eset" data-k="gas_sensor">${opt(gasCand, S.gas_sensor, "– keiner (Gas ausblenden) –")}</select></label>${prob(g.heating)}
        <label class="erow"><span>Gas Warmwasser</span><select class="vinp" data-a="v2eset" data-k="gas_ww_sensor">${opt(gasCand, S.gas_ww_sensor, "– keiner –")}</select></label>${prob(g.water)}
        ${num("gas_kwh_per_m3", 0.01, "kWh je m³", "Umrechnung")}
        <div class="vhint">Zur Auswahl stehen Zähler in m³ oder kWh mit Zustandsklasse total/total_increasing. Tageszähler sind in Ordnung – auch wenn sie erst nachts um 1:30 auf 0 springen. Umrechnung: Brennwert × Zustandszahl von der Gasrechnung. Ohne Sensor zeigt UI v2 nur Heizstunden.</div></div>
      <div class="v2box"><h3>Preise & Klima-Entscheidung</h3>
        ${num("gas_price", 0.01, "ct/kWh", "Gaspreis")}${num("boiler_efficiency", 1, "%", "Wirkungsgrad Therme")}${num("power_price", 0.01, "ct/kWh", "Strompreis")}${num("hysteresis", 0.5, "K", "Schaltabstand Klima")}
        <div class="vhint">Preis aus einer Entität und Außentemperatur-Sensoren: im Optionen-Dialog der Integration.</div>
        <div class="verdict">Wärme aus Gas ${num0(e.heat_cost_gas)} ct/kWh → Klima lohnt ab COP ${num0(e.break_even_cop)}.</div></div>
      <div class="v2box"><h3>Außentemperatur & Jahreszeit</h3>
        <label class="erow"><span>Mehrere Sensoren</span><select class="vinp" data-a="v2eset" data-k="outdoor_aggregate"><option value="mean" ${S.outdoor_aggregate === "mean" ? "selected" : ""}>Mittelwert</option><option value="min" ${S.outdoor_aggregate === "min" ? "selected" : ""}>kältester</option></select></label>
        ${num("outdoor_minutes", 5, "Min.", "gemittelt über")}${num("winter_below", 0.5, "°C", "Winter unter")}${num("hot_above", 0.5, "°C", "Heißphase über")}
        <div class="vhint">Sensoren: ${esc((S.outdoor_entities || []).join(", ") || "keine")} (ändern im Optionen-Dialog).</div></div>
      </div>
      ${dirty ? `<div class="save"><b>Geändert</b>${st.esaveErr ? `<span class="err">${esc(st.esaveErr)}</span>` : ""}<span class="sp"></span><button class="vbtn" data-a="v2eundo">Verwerfen</button><button class="vbtn pri" data-a="v2esave">Speichern</button></div>` : ""}`;
  },
  async _v2EnergySave() {
    const st = this._v2State(), S = st.edraft;
    try {
      await this._ws({ type: "home_rhythm/energy/save", settings: S });
      st.edraft = null; st.esaveErr = ""; st.gas = null;
      setTimeout(() => this._fetch(), 1500);  // HA lädt die Integration neu
    } catch (err) { st.esaveErr = (err && err.message) || "Speichern fehlgeschlagen"; }
    this._render();
  },
  _v2SetupView() {
    const st = this._v2State(), ui = this._uiVersion();
    const yaml = (lay) => `type: custom:home-rhythm-card\narea: kueche\nlayout: ${lay}\nui: v2`;
    return `<div class="v2set"><div class="v2box"><h3>Diese Karte <small class="vhint">je Gerät/Browser gemerkt</small></h3>
        <label class="erow"><span>Ansicht</span><span class="vseg">${this._uiShow().map((k) => `<button data-a="uiset" data-v="${k}" class="${ui === k ? "on" : ""}">UI ${k}</button>`).join("")}</span></label>
        <label class="erow"><span>Haus/Abläufe als</span><span class="vseg"><button data-a="v2lay" data-v="tiles" class="${st.lay === "tiles" ? "on" : ""}">Kacheln</button><button data-a="v2lay" data-v="rows" class="${st.lay === "rows" ? "on" : ""}">Zeilen</button></span></label>
        <label class="erow"><span>Start-Reiter</span><select class="vinp" data-a="v2start">${[["house", "Haus"], ["rooms", "Räume"], ["flows", "Abläufe"], ["setup", "Einrichtung"]].map(([k, n]) => `<option value="${k}" ${this._pref("v2Start", "house") === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <div class="vhint">Für alle Geräte festlegen: Karten-Option <code>ui: v1</code> oder <code>ui: v2</code> in der Karte.</div></div>
      ${this._admin ? (() => {  // 0.12.0: Oberflächen für alle Geräte
        const us = this._data.ui_set || { show: ["v1", "v2", "v3"], default: "v2" };
        return `<div class="v2box"><h3>Oberfläche für alle <small class="vhint">gilt, wo auf dem Gerät nichts gewählt ist</small></h3>
          <div class="erow"><span>im Umschalter</span><span>${["v1", "v2", "v3"].map((k) => `<label style="margin-right:12px"><input type="checkbox" data-a="v3uishow" data-v="${k}" ${us.show.includes(k) ? "checked" : ""}> UI ${k}</label>`).join("")}</span></div>
          <div class="erow"><span>Standard</span><span>${us.show.map((k) => `<label style="margin-right:12px"><input type="radio" name="v3uidef" data-a="v3uidef" data-v="${k}" ${us.default === k ? "checked" : ""}> UI ${k}</label>`).join("")}</span></div>
          <div class="vhint">Nur eine angehakt → kein Umschalter. Raumkarten zeigen bei UI v3 die Ansicht von UI v2; <code>ui:</code> in einer Karte hat Vorrang.</div></div>`;
      })() : ""}
      <div class="v2box"><h3>Raumkarten im Dashboard</h3><div class="vhint">Eine Raumkarte zeigt einen Raum; <code>layout: knopf</code> ist der kleine Knopf. Mit <code>ui: v2</code> öffnet ein Tippen auf die Fläche den Raum in UI v2.</div>
        <pre class="code">${esc(yaml("knopf"))}</pre></div></div>`;
  },
  _v2SetupSave() {
    const d = this._data, msgs = this._v2Messages();
    const tidy = msgs.tidy.map((m) => `<div class="mrow" data-a="${esc(m.a[0])}" data-v="${esc(m.a[1])}"><span class="tag ${m.c}">${esc(m.t)}</span><span class="d"><b>${esc(m.n)}</b><small>${esc(m.d)}</small></span><span>›</span></div>`).join("");
    const hid = d.rooms.filter((r) => r.dismissed_count).map((r) => `<div class="mrow" style="cursor:default"><span class="d"><b>${esc(r.name)}</b><small>${r.dismissed_count} ausgeblendete${r.dismissed_count > 1 ? "" : "r"} Hinweis${r.dismissed_count > 1 ? "e" : ""} („ist gewollt“)</small></span><button class="vbtn" data-a="resethints" data-v="${esc(r.id)}">wieder zeigen</button></div>`).join("");
    return `<div class="v2set"><div class="v2box"><h3>Sichern</h3><div class="vhint">Räume, Stufen und Abläufe als Datei. Protokolle, Hand-Änderungen und Benutzernamen sind nicht enthalten. HomeRhythm ist auch im HA-Backup enthalten.</div>
        ${this._importMsg ? `<div class="vhint"><b>${esc(this._importMsg)}</b></div>` : ""}
        <div class="btnrow" style="margin-top:8px"><button class="vbtn" data-a="export">Export (JSON)</button><label class="vbtn">Import …<input type="file" accept=".json,application/json" data-a="import" hidden></label></div></div>
      <div class="v2box himpbox"><h3>📥 Aus Automationen übernehmen</h3><div class="vhint">Liest deine Home-Assistant-Automationen (ändert nichts) und schlägt Abläufe vor. Du stellst einzeln um – alte Automationen werden ausgeschaltet, nie gelöscht.</div>
        ${d.ha_import ? `<div class="vhint" style="margin-top:6px">offen: <b>${Number(d.ha_import.open) || 0}</b></div>` : ""}<div class="btnrow" style="margin-top:8px"><button class="vbtn pri" data-a="v2imp" data-v="">Öffnen ›</button></div></div>
      <div class="v2box"><h3>Aufräumen</h3>${tidy || `<div class="none">nichts aufzuräumen</div>`}${hid}</div>
      <div class="v2box"><h3>HomeRhythm ${esc((this._v2Shared || {}).VERSION || "")}</h3><div class="vhint">Läuft komplett lokal in Home Assistant – keine Cloud, keine Daten nach außen.</div>
        <div class="btnrow" style="margin-top:8px"><button class="vbtn" data-a="nav" data-v="/config/integrations/integration/home_rhythm">Integration in HA</button></div></div></div>`;
  },

  // ---------------------------------------------------------------- Raumkarten und Knöpfe im Dashboard (0.10.0)
  /** Raumkarte in UI v2/v3 (seit 0.14.0 im Aussehen von UI v3, wie die Ablauf-Karte):
   *  Kompakt = Raumzeile (Symbol · Name · Ist | Soll · Stufe + „bis …“), Standard = Zeile + −/+ · Schnellwahl · Gilt bis · Zurück zum Plan,
   *  Groß (Tablet) = große Ziffern, große Knöpfe, Tagesband. Knopf bleibt wie bisher (_v2KnopfHtml, Form für HomeCockpit). */
  _v2RoomCardHtml() {
    const id = this._rid, room = this._room(id), c = this._config;
    if (!room) return this._knopf ? `<div class="kmiss">kein Home-Rhythm-Raum</div>` : `<div class="empty">Raum „${esc(id)}“ nicht gefunden – Karte bearbeiten und Raum wählen.</div>`;
    if (this._knopf) return this._v2KnopfHtml(room);
    const layout = ["compact", "tablet"].includes(c.layout) ? c.layout : "standard";
    return `<style>${CSS3}${FCSS}</style><div class="v3 fc fc-${layout}">${this._rc3Body(room, layout, c.title, false)}</div>`;
  },
  /** 0.14.1: Inhalt einer Raumkarte (auch in der Sammelkarte „Mehrere“: `multi` = Knöpfe tragen data-r, Nachfrage nur beim gewählten Raum). */
  _rc3Body(room, layout, title, multi) {
    const id = room.id, c = this._config, dr = multi ? ` data-r="${esc(id)}"` : "";
    const r = room.result || {}, cl = room.climate || {}, COL = (this._v2Shared || {}).COLORS || {};
    const noHeat = !(room.climates || []).length, can = !noHeat && room.enabled;
    const win = room.window_state && room.window_state.active;
    const pend = this._rcPend && this._rcPend.room === id ? this._rcPend.temp : null;
    const off = (r.hvac_mode === "off" || win) && pend == null;
    const ist = room.room_temp && room.room_temp.value != null ? room.room_temp.value : cl.current_temperature;
    const soll = !room.enabled ? "–" : off ? "aus" : `${num(pend != null ? pend : r.temperature)} °`;
    const [ico, icoT] = this._icon(room), m = room.manual;
    const nn = new Date(this._data.now), nowMin = nn.getHours() * 60 + nn.getMinutes();
    const lvl = win ? "fenster" : m ? "hand" : off ? "aus" : (r.level || "aus");
    const lvlName = win ? "🪟 Fenster" : m ? "Hand" : off ? "aus" : (r.level_name || r.level || "");
    const line = !room.enabled ? "pausiert – HomeRhythm steuert nicht" : noHeat ? "keine Heizung" : win ? this._winText(room)
      : m ? `✋ von Hand bis ${hmDay(m.until, this._data.now)}` : `${r.reason || ""}${r.until ? ` · bis ${hmDay(r.until, this._data.now)}` : ""}${r.next_level_name ? `, dann ${r.next_level_name}` : ""}`;
    const chip = room.enabled && !noHeat ? `<span class="fclvl" style="background:${win ? "#1f6fa3" : COL[lvl] || "#888"}">${esc(lvlName)}</span>` : "";
    const icoBtn = noHeat ? `<span class="fcico">${ico}</span>` : `<button class="fcico icob" data-a="qroom" data-v="${esc(id)}" title="${esc(icoT)} – antippen: bedienen">${ico}</button>`;
    const name = title || room.name;
    const row = `<div class="fcrow ${room.enabled ? "" : "fcoff"}" ${multi ? `data-a="qroom" data-v="${esc(id)}"` : `data-a="knav"`} role="button" tabindex="0">${icoBtn}
      <span class="fcnm"><b>${esc(name)}</b><small>${esc(((this._data.areas || []).find((x) => x.id === room.area_id) || {}).name || "Raum")}</small></span>
      <span class="fcnum"><b>${num(ist)} °</b><small>Ist</small></span><span class="fcnum"><b>${esc(soll)}</b><small>Soll</small></span>
      <span class="fcfx fcwhy">${chip}<small>${esc(line)}</small>${c.timeline === true ? this._v3RoomStrip(this._v2Day(isoDate(new Date(this._data.now))), id, nowMin) : ""}</span></div>`;
    const quick = can ? this._rcQuick().map((k) => `<button class="fcq ${this._rcAsk === k && (!multi || this._rcRoom === id) ? "on" : ""}" data-a="rcq" data-v="${k}"${dr}>${esc(this._rcQuickName(k))}</button>`).join("") : "";
    const extra = can ? `<button class="fcq" data-a="qroom" data-v="${esc(id)}">Gilt bis …</button>${m ? `<button class="fcq" data-a="clear" data-v="${esc(id)}">↩ Zurück zum Plan</button>` : ""}` : "";
    const pm = (sign, cls) => `<button class="fcpm ${cls || ""}" data-a="rcstep" data-v="${sign}"${dr} aria-label="${sign > 0 ? "wärmer" : "kälter"}">${sign > 0 ? "+" : "−"}</button>`;
    const ask = this._rcAsk && (!multi || this._rcRoom === id) ? this._rcAskHtml() : "";
    if (layout === "knopf") {  // nur in der Sammelkarte: Raster aus Raumknöpfen
      return `<div class="kn fckn ${room.enabled ? "" : "fcoff"}" data-a="qroom" data-v="${esc(id)}" role="button" tabindex="0">${icoBtn}<div class="ktx"><div class="kname"><span class="kn1">${esc(name)}</span></div><div class="kline">${num(ist)} ° → ${esc(soll)}${m ? ` · ✋ bis ${esc(hmDay(m.until, this._data.now))}` : r.until ? ` · bis ${esc(hmDay(r.until, this._data.now))}` : ""}</div></div></div>`;
    }
    if (layout === "compact") return `${row}${ask}`;
    if (layout === "standard") {
      return `<div class="fcstd">${row}<div class="fcin">${can ? `<div class="fcacts fcrc">${pm(-1)}<b class="fcv">${esc(soll)}</b>${pm(1)}${quick}${extra}</div>` : ""}${ask}</div></div>`;
    }
    const today = ((this._previews || {})[id] || []).find((x) => x.today);
    const n = new Date(this._data.now), pos = ((n.getHours() * 60 + n.getMinutes()) / 1440 * 100).toFixed(2);
    const bar = c.timeline !== false && today && today.slots && today.slots.length ? `<div class="fcday"><small>Heute</small><span class="mbar" style="background:linear-gradient(to right, ${today.slots.map((l, i, a) => `${COL[l] || "#888"} ${(i / a.length * 100).toFixed(2)}% ${((i + 1) / a.length * 100).toFixed(2)}%`).join(", ")})"><i style="left:${pos}%"></i></span><div class="v3ax"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>` : "";
    return `<div class="fctab ${room.enabled ? "" : "fcoff"}"><div class="fcth">${icoBtn}<b>${esc(name)}</b><span class="sp"></span>${chip}</div>
      <div class="fcbig"><div class="fcnum"><b>${num(ist)} °</b><small>Ist</small></div><div class="fcnum"><b>${esc(soll)}</b><small>Soll</small></div></div>
      <div class="fcline">${esc(line)}</div>
      ${can ? `<div class="fcacts">${pm(-1, "big")}${pm(1, "big")}</div><div class="fcacts">${quick}${extra}</div>` : ""}${ask}${bar}</div>`;
  },
  /** Knopf in UI v2: gleiche Form wie bisher (HomeCockpit), aber ein Wort-Etikett statt Zeichen und „bis … → Stufe“. */
  _v2KnopfHtml(room) {
    const c = this._config, id = room.id, st = this._knopfState(room), v = this._v2V(room) || {}, tag = this._v2RoomTag(room);
    const noHeat = !(room.climates || []).length, name = c.name || c.title || room.name;
    const line = !room.enabled ? `${num(v.ist)} ° · pausiert` : noHeat ? `${num(v.ist)} °`
      : `${num(v.ist)} ° → ${v.off ? "aus" : `${num(v.temp)} °`}${room.manual ? ` · ✋ bis ${hm(room.manual.until)}` : v.until ? ` · bis ${hm(v.until)}${v.nextName ? ` → ${v.nextName}` : ""}` : ""}`;
    const icon = c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : `<span class="kemo">${v.ico || st.ico}</span>`;
    const icoEl = noHeat ? `<span class="kico" style="--kc:${st.col}" title="${esc(st.title)}">${icon}</span>`
      : `<button class="kico" style="--kc:${st.col}" data-a="ctl" data-v="${esc(id)}" title="${esc(st.title)} – Raum bedienen" aria-label="${esc(name)}: ${esc(st.title)} – bedienen">${icon}</button>`;
    const flag = tag ? `<span class="k2tag ${tag[0]}" title="${esc(tag[2] || tag[1])}">${esc(tag[1])}</span>` : "";
    return `<style>.k2tag{font-size:11px;border-radius:9px;padding:0 6px;margin-left:6px;white-space:nowrap;background:#fdebd3;color:#a15c00}.k2tag.r{background:#fde2e1;color:#b3261e}.k2tag.g{background:#eceef1;color:#555}.k2tag.h{background:#efe5fa;color:#6a3fa0}</style>
      <div class="kn k-${st.key}" data-a="knav" role="button" tabindex="0" aria-label="${esc(name)}${c.navigation_path ? " – öffnen" : " – bedienen"}">
      ${icoEl}<div class="ktx"><div class="kname"><span class="kn1">${esc(name)}</span>${flag}</div><div class="kline">${esc(line)}</div></div></div>`;
  },

  // ---------------------------------------------------------------- 0.14.0: Ablauf-Karte fürs Dashboard
  /** Ablauf-Karte: `flow:` (ein Ablauf) oder `flows:` (mehrere), `layout:` knopf · compact · standard (Standard) · tablet.
   *  Zeigt wie UI v3 Ist | Soll (echter Zustand, ✋/🤖 bei Abweichung); bedienen dürfen alle (flow/switch, apply, skip, hold). */
  _fcHtml() {
    const c = this._config, items = Object.fromEntries(((this._data.flows || {}).items || []).map((x) => [x.id, x]));
    const ids = this._fcIds, its = ids.map((id) => items[id]).filter(Boolean);
    const rooms = this._fcRoomIds.map((id) => this._room(id)).filter(Boolean);  // 0.14.1: gemischt mit Räumen
    if (rooms.length) {
      const layout = ["knopf", "compact", "tablet"].includes(c.layout) ? c.layout : "standard";
      const rr = rooms.map((r) => this._rc3Body(r, layout, null, true));
      const ff = its.map((it) => layout === "knopf" ? this._fcKnopf(it, false) : layout === "compact" ? this._fcRow(it, null) : layout === "tablet" ? this._fcTablet(it, null) : this._fcStd(it, null));
      const all = [...rr, ...ff];
      const body = layout === "knopf" ? `<div class="fckg">${all.join("")}</div>` : all.map((h) => `<div class="fcitem">${h}</div>`).join("");
      return `<style>${CSS3}${FCSS}</style><div class="v3 fc fc-${layout}">${c.title ? `<div class="fcttl">${esc(c.title)}</div>` : ""}${this._fcErr ? `<div class="fcerr">${esc(this._fcErr)}</div>` : ""}${body}</div>`;
    }
    if (!its.length) return `<div class="kmiss">${ids.length > 1 ? "Abläufe nicht gefunden" : `Ablauf „${esc(ids[0] || "")}“ nicht gefunden`} – Karte bearbeiten und Ablauf wählen.</div>`;
    const layout = ["knopf", "compact", "tablet"].includes(c.layout) ? c.layout : "standard";
    const style = `<style>${CSS3}${FCSS}</style>`;
    if (this._knopf) return style + `<div class="v3 fc">${this._fcKnopf(its[0], true)}</div>`;
    const title = c.title || (its.length > 1 ? "" : "");
    const err = this._fcErr ? `<div class="fcerr">${esc(this._fcErr)}</div>` : "";
    const body = layout === "knopf" ? `<div class="fckg">${its.map((it) => this._fcKnopf(it, false)).join("")}</div>`
      : its.map((it) => layout === "compact" ? this._fcRow(it, c.title && its.length === 1 ? c.title : null)
        : layout === "tablet" ? this._fcTablet(it, its.length === 1 ? c.title : null) : this._fcStd(it, its.length === 1 ? c.title : null)).join("");
    return `${style}<div class="v3 fc fc-${layout}">${title && its.length > 1 ? `<div class="fcttl">${esc(title)}</div>` : ""}${err}${body}</div>`;
  },
  /** Zustand eines Ablaufs für die Karte (immer „jetzt“). */
  _fcZ(it) {
    const plan = it.type === "plan", paused = !it.enabled || (plan && (!it.state || !!it.wait));
    return { z: this._v3FlowIst(it, { state: it.state, enabled: it.enabled }, true, paused), paused, plan };
  },
  _fcWhy(it, z, paused) {
    const plan = it.type === "plan", today = (new Date(this._data.now).getDay() + 6) % 7;
    const err = this._v2FBad(it) || this._v2FRetry(it) ? it.log[0] : null;  // 0.15.2: Grund statt „von Hand“
    if (err) return `<span class="v3dv ${err.kind === "bad" ? "er" : "rt"}" title="${esc(err.text)}">${esc(hm(err.at))} · ${esc(err.text)}</span>`;
    if (z.dev) return `<span class="v3dv ${z.src}">${z.src === "a" ? "🤖 Automation" : "✋ von Hand"}${z.since ? ` seit ${esc(hm(z.since))}` : ""}</span>`;
    if (z.bad) return `<span class="v3dv er">⚠ ${z.bad} nicht erreichbar</span>`;
    if (!plan) return esc(this._v2FWhy(it) || "");
    if (!it.enabled) return "pausiert";
    if (it.wait) return esc(it.wait);
    return esc((it.day_labels || [])[today] || "");
  },
  _fcNext(it) {
    if (it.type !== "plan") { const l = this._v2FLast(it); return l ? `zuletzt ${hm(l.at)} ${l.sym}` : ""; }
    const hold = it.hold ? `✋ gilt bis ${hmDay(it.hold, this._data.now)} · ` : "";
    return it.next && !it.wait ? `${hold}nächster: ${hmDay(it.next.at, this._data.now)} → ${it.next.text}` : hold.replace(/ · $/, "");
  },
  /** Tagesband heute mit Strich „jetzt“ (aus der Wochenvorschau des Ablaufs). */
  _fcStrip(it) {
    if ((this._config || {}).timeline === false) return "";  // 0.14.1: Tagesband abwählbar
    const today = (new Date(this._data.now).getDay() + 6) % 7, strip = (it.week || [])[today];
    if (!strip || !strip.length || !it.enabled) return "";
    const SC = { on: "#f5a623", off: "#d5d9de", open: "#f0c36d", closed: "#2a3a7a", pos: "#7fa7d9" }, stops = [];
    let i = 0;
    while (i < strip.length) { let j = i; while (j < strip.length && strip[j] === strip[i]) j++; stops.push(`${strip[i] ? SC[strip[i]] || "#bbb" : "#eceef1"} ${(i / strip.length * 100).toFixed(2)}% ${(j / strip.length * 100).toFixed(2)}%`); i = j; }
    const n = new Date(this._data.now), pos = ((n.getHours() * 60 + n.getMinutes()) / 1440 * 100).toFixed(2);
    return `<span class="mbar" style="background:linear-gradient(to right, ${stops.join(", ")})"><i style="left:${pos}%"></i></span>`;
  },
  _fcKnopf(it, single) {
    const { z, paused } = this._fcZ(it), c = this._config, name = (single && (c.name || c.title)) || it.name;
    const line = z.dev ? `<span class="v3dv ${z.src}">${esc(z.ist)}</span> · Plan: ${esc(z.soll)}`
      : `${esc(paused ? (it.enabled ? "ruht" : "pausiert") : z.ist)}${!paused && it.next && it.type === "plan" ? ` · ${esc(hmDay(it.next.at, this._data.now))} ${esc(it.next.text)}` : z.bad ? " · ⚠ nicht erreichbar" : ""}`;
    return `<div class="kn fckn ${paused ? "fcoff" : ""}" ${single ? `data-a="knav" role="button" tabindex="0"` : `data-a="qflow" data-v="${esc(it.id)}" role="button" tabindex="0"`} aria-label="${esc(name)} – ${single && c.navigation_path ? "öffnen" : "bedienen"}">
      ${this._v3FlowIco(it, z)}<div class="ktx"><div class="kname"><span class="kn1">${esc(name)}</span></div><div class="kline">${line}</div></div></div>`;
  },
  _fcRow(it, title) {
    const { z, paused } = this._fcZ(it), n = (it.resolved || []).length, plan = it.type === "plan";
    const unit = !plan ? "Reaktion" : it.kind === "cover" ? (n === 1 ? "1 Rollladen" : `${n} Rollläden`) : (n === 1 ? "1 Gerät" : `${n} Geräte`);
    const why = this._fcWhy(it, z, paused), nx = this._fcNext(it);
    return `<div class="fcrow ${paused ? "fcoff" : ""}" data-a="qflow" data-v="${esc(it.id)}">${this._v3FlowIco(it, z)}
      <span class="fcnm"><b>${esc(title || it.name)}</b><small>${esc(unit)}</small></span>
      <span class="fcnum ${z.dev ? "v3ist-" + z.src : ""}"><b>${esc(z.ist)}</b><small>Ist</small></span>
      <span class="fcnum"><b>${esc(z.soll)}</b><small>Soll</small></span>
      <span class="fcfx"><small>${why}${why && nx ? " · " : ""}${esc(nx)}</small>${plan ? this._fcStrip(it) : ""}</span></div>`;
  },
  _fcBtns(it, z) {
    if (it.type !== "plan") return "";
    const cv = it.kind === "cover", id = esc(it.id);
    return `<div class="fcacts"><button class="fcb" data-a="fcall" data-v="${id}|${cv ? "open" : "on"}">${cv ? "▲ Alle öffnen" : "Alle an"}</button><button class="fcb" data-a="fcall" data-v="${id}|${cv ? "close" : "off"}">${cv ? "▼ Alle schließen" : "Alle aus"}</button>
      <button class="fcb pri" data-a="fapply" data-v="${id}">Jetzt wie geplant</button>
      <button class="fcb" data-a="qflow" data-v="${id}">Gilt bis …</button>
      <button class="fcb ${it.skip ? "on" : ""}" data-a="fskip" data-v="${id}">${it.skip ? "Überspringen aufheben" : "Nächsten überspringen"}</button></div>`;
  },
  _fcBox(it, z) {
    return z.dev && !this._v2FBad(it) && !this._v2FRetry(it) ? `<div class="v3dvbox ${z.src}">${z.src === "a" ? "🤖" : "✋"} ${z.since ? `Seit ${esc(hm(z.since))} ` : ""}${z.src === "a" ? "durch eine Automation" : "von Hand"} <b>${esc(z.ist)}</b> – nach Plan wäre jetzt <b>${esc(z.soll)}</b>.${it.next ? ` Beim nächsten Schaltpunkt (${esc(hmDay(it.next.at, this._data.now))}) schaltet der Plan wie gewohnt.` : ""}</div>` : "";
  },
  _fcStd(it, title) {
    const { z } = this._fcZ(it);
    return `<div class="fcstd">${this._fcRow(it, title)}<div class="fcin">${this._fcBox(it, z)}${this._fcBtns(it, z)}</div></div>`;
  },
  _fcTablet(it, title) {
    const { z, paused } = this._fcZ(it), plan = it.type === "plan", why = this._fcWhy(it, z, paused), nx = this._fcNext(it);
    return `<div class="fctab ${paused ? "fcoff" : ""}"><div class="fcth">${this._v3FlowIco(it, z)}<b>${esc(title || it.name)}</b></div>
      <div class="fcbig"><div class="fcnum ${z.dev ? "v3ist-" + z.src : ""}"><b>${esc(z.ist)}</b><small>Ist</small></div><div class="fcnum"><b>${esc(z.soll)}</b><small>Soll</small></div></div>
      <div class="fcline">${why}${why && nx ? " · " : ""}${esc(nx)}</div>${this._fcBox(it, z)}${this._fcBtns(it, z)}
      ${plan && this._fcStrip(it) ? `<div class="fcday"><small>Heute</small>${this._fcStrip(it)}<div class="v3ax"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>` : ""}</div>`;
  },

  // ---------------------------------------------------------------- 0.14.1: Zeitleisten-Karte
  /** Auswahl der Zeitleisten-Karte auflösen. Nichts gewählt = alles. Ein Raum bringt seine Heizung und die Abläufe mit Geräten
   *  in seinem Bereich; `exclude` nimmt einzelnes wieder heraus („room:<id>“ = Heizung, „flow:<id>“, „dev:<flow>|<entity>“).
   *  Rückgabe: rooms (Set der Räume mit Heizung), flows (Map id → {sel: gewählte Geräte, n: alle} oder null = ganz). */
  _tlSel() {
    const c = this._config || {}, ex = new Set(Array.isArray(c.exclude) ? c.exclude.map(String) : []);
    const selR = Array.isArray(c.rooms) ? c.rooms.map(String) : [], selF = Array.isArray(c.flows) ? c.flows.map(String) : [];
    const all = !selR.length && !selF.length, items = ((this._data.flows || {}).items || []);
    const rooms = new Set((this._data.rooms || []).filter((r) => all || (selR.includes(r.id) && !ex.has(`room:${r.id}`))).map((r) => r.id));
    const areas = new Set((this._data.rooms || []).filter((r) => selR.includes(r.id) && r.area_id).map((r) => r.area_id));
    const flows = new Map();
    for (const it of items) {
      if (all || selF.includes(it.id)) { flows.set(it.id, null); continue; }
      if (ex.has(`flow:${it.id}`)) continue;
      const res = it.resolved || [], sel = res.filter((x) => x.area_id && areas.has(x.area_id) && !ex.has(`dev:${it.id}|${x.entity_id}`));
      if (sel.length) flows.set(it.id, sel.length === res.length ? null : { sel, n: res.length });
    }
    return { all, rooms, flows };
  },
  _tlLoad(day) {
    this._tlc = this._tlc || {};
    const c = this._tlc[day];
    if (c && (c.loading || Date.now() - c.at < 120000)) return c.data || null;
    this._tlc[day] = { ...(c || {}), loading: true };
    this._ws({ type: "home_rhythm/timeline", date: day }).then((d) => { this._tlc[day] = { data: d, at: Date.now() }; this._render(); },
      () => { this._tlc[day] = { data: (c && c.data) || null, at: Date.now() }; });
    return (c && c.data) || null;
  },
  _tlHtml() {
    const c = this._config, view = c.timeline_card, S = this._tlSel(), now = new Date(this._data.now), today = isoDate(now);
    const roomName = Object.fromEntries((this._data.rooms || []).map((r) => [r.id, r.name]));
    const head = c.title || (S.all ? "Heute" : `Heute · ${[...((c.rooms || []).map((id) => roomName[id]).filter(Boolean)), ...((c.flows || []).map((id) => (((this._data.flows || {}).items || []).find((x) => x.id === id) || {}).name).filter(Boolean))].join(", ")}`);
    const bands = view !== "list" ? this._tlBands(S) : "";
    const list = view !== "bands" ? this._tlList(S, today, now) : "";
    return `<style>${CSS3}${FCSS}${TLCSS}</style><div class="v3 fc tl"><div class="tlhd"><b>${esc(head)}</b><small>${esc(now.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }))}</small></div>${bands}${bands && list ? `<div class="tlsep"></div>` : ""}${list}</div>`;
  },
  _tlList(S, today, now) {
    const tl = this._tlLoad(today), c = this._config;
    if (!tl) return `<div class="hint">Lade …</div>`;
    const keep = (e) => {
      if (e.guard) return null;
      if (e.cat === "heat" && S.all) return { ...e, _room: (e.rooms || [])[0] };
      if (e.cat === "heat") { const rs = (e.rooms || []).filter((r) => S.rooms.has(r)); return rs.length ? { ...e, title: S.all ? e.title : rs.map((r) => ((this._data.rooms || []).find((x) => x.id === r) || {}).name || r).join(", "), _room: rs[0] } : null; }
      if (S.all) return e;
      if (!e.flow || !S.flows.has(e.flow)) return null;
      const f = S.flows.get(e.flow);
      if (!f) return e;
      return { ...e, text: `${e.text.replace(/ · \d+ Gerät(e)?$/, "")} · nur ${f.sel.map((x) => x.name).join(", ")} · ${f.sel.length} von ${f.n}` };
    };
    let evs = (tl.events || []).map(keep).filter(Boolean);
    if (c.range === "morning") {
      const tm = new Date(now); tm.setDate(tm.getDate() + 1);
      const t2 = this._tlLoad(isoDate(tm));
      if (t2) evs = evs.concat((t2.events || []).filter((e) => e.minute < 720).map(keep).filter(Boolean).map((e) => ({ ...e, minute: e.minute + 1440, _tom: true })));
    }
    const nowMin = tl.now != null ? tl.now : now.getHours() * 60 + now.getMinutes();
    const past = evs.filter((e) => e.minute <= nowMin && !e.running), fut = evs.filter((e) => e.minute > nowMin || e.running);
    const row = (e, p) => {
      const tap = e.cat === "heat" ? `data-a="qroom" data-v="${esc(e._room || "")}"` : e.flow ? `data-a="qflow" data-v="${esc(e.flow)}"` : "";
      return `<div class="tlev ${p ? "past" : ""}"><span class="t">${e._tom ? "<small>morgen</small>" : ""}${minHm(e.minute % 1440)}</span><span class="dot ${e.cat === "heat" ? "h" : ""}"></span>
        <button class="b" ${tap}><span class="emo">${esc(e.icon || "")}</span><span class="tx"><b>${esc(e.title)}</b><small>${esc(e.text)}${e.skip ? " · wird übersprungen" : ""}</small></span></button></div>`;
    };
    const open = !!this._tlOpenDone;
    return `${past.length ? `<button class="tldone" data-a="tldone">${open ? "▾" : "▸"} ${past.length} heute schon erledigt</button>${open ? past.map((e) => row(e, true)).join("") : ""}` : ""}
      <div class="tlnow"><span>${minHm(nowMin)}</span><hr><span>jetzt</span></div>
      ${fut.map((e) => row(e, false)).join("") || `<div class="hint">${c.range === "morning" ? "Bis morgen Mittag" : "Heute"} ist nichts mehr geplant.</div>`}`;
  },
  _tlBands(S) {
    const now = new Date(this._data.now), ds = this._v2Day(isoDate(now)), nowMin = now.getHours() * 60 + now.getMinutes(), out = [];
    for (const r of (this._data.rooms || [])) if (S.rooms.has(r.id)) { const st = this._v3RoomStrip(ds, r.id, nowMin); if (st) out.push([`r:${r.id}`, this._icon(r)[0], r.name, st]); }
    const today = (now.getDay() + 6) % 7;
    for (const it of ((this._data.flows || {}).items || [])) {
      if (!S.flows.has(it.id) || it.type !== "plan" || !it.enabled) continue;
      const strip = (it.week || [])[today]; if (!strip || !strip.length) continue;
      const SC = { on: "#f5a623", off: "#d5d9de", open: "#f0c36d", closed: "#2a3a7a", pos: "#7fa7d9" }, stops = [];
      let i = 0;
      while (i < strip.length) { let j = i; while (j < strip.length && strip[j] === strip[i]) j++; stops.push(`${strip[i] ? SC[strip[i]] || "#bbb" : "#eceef1"} ${(i / strip.length * 100).toFixed(2)}% ${(j / strip.length * 100).toFixed(2)}%`); i = j; }
      out.push([`f:${it.id}`, it.icon || "⏱", it.name, `<span class="mbar" style="background:linear-gradient(to right, ${stops.join(", ")})"><i style="left:${(nowMin / 1440 * 100).toFixed(2)}%"></i></span>`]);
    }
    if (!out.length) return `<div class="hint">Keine Tagesbänder für diese Auswahl.</div>`;
    return `<div class="tlbands">${out.map(([k, ico, n, st]) => `<span class="n">${esc(ico)} ${esc(n)}</span><span class="tlb" data-a="tlband" data-v="${esc(k)}">${st}</span>`).join("")}
      <span></span><div class="v3ax"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div><div class="tltip">${esc(this._tlTip || "Band antippen: was gilt um diese Zeit?")}</div>`;
  },
  /** Was gilt im Band `k` (r:<raum> / f:<ablauf>) beim Anteil `frac` des Tages? */
  _tlTipFor(k, frac) {
    const now = new Date(this._data.now), q = Math.floor(frac * 96), hhmm = (qq) => minHm(qq * 15);
    const [t, id] = [String(k).slice(0, 1), String(k).slice(2)];
    if (t === "r") {
      const ds = this._v2Day(isoDate(now)); if (!ds || !ds.slots) return "";
      const idx = ds.rooms.filter((x) => !x.paused).findIndex((x) => x.id === id); if (idx < 0) return "";
      const lv = (i) => { const sl = ds.slots[i] && ds.slots[i].r[idx]; return sl ? (sl[2] === "off" ? "aus" : sl[6] ? "hand" : sl[0]) + "|" + (sl[2] === "off" ? "" : sl[1]) : "aus|"; };
      let a = q, b = q; while (a > 0 && lv(a - 1) === lv(q)) a--; while (b < 95 && lv(b + 1) === lv(q)) b++;
      const [l, temp] = lv(q).split("|"), nm = ((this._data.level_names || {})[l]) || ({ aus: "aus", hand: "von Hand" })[l] || l;
      const r = (this._data.rooms || []).find((x) => x.id === id) || {};
      return `${r.name || id}: ${hhmm(a)}–${hhmm(b + 1)} ${nm}${temp ? ` ${num(Number(temp))} °` : ""}`;
    }
    const it = ((this._data.flows || {}).items || []).find((x) => x.id === id); if (!it) return "";
    const strip = (it.week || [])[(now.getDay() + 6) % 7] || []; if (!strip.length) return "";
    const n = strip.length, i0 = Math.floor(frac * n), v = strip[i0];
    let a = i0, b = i0; while (a > 0 && strip[a - 1] === v) a--; while (b < n - 1 && strip[b + 1] === v) b++;
    const mm = (i) => minHm(Math.round(i / n * 1440) % 1440 || (i ? 1440 : 0)).replace(/^00:00$/, i ? "24:00" : "00:00");
    return `${it.name}: ${mm(a)}–${mm(b + 1)} ${({ on: "an", off: "aus", open: "offen", closed: "zu", pos: "Position" })[v] || "–"}`;
  },

  // ---------------------------------------------------------------- 0.11.0: Aus Automationen übernehmen
  // Nur Administratoren (die Befehle verlangen es ohnehin). Alle Texte aus HA (Namen, Gründe) laufen durch esc().
  _v2Hai() { const st = this._v2State(); return (st.hai = st.hai || { data: null, sel: null, busy: false, err: "", confirm: null, later: false }); },
  async _v2HaiLoad(refresh) {
    const h = this._v2Hai();
    h.busy = true; this._render();
    try { h.data = await this._ws({ type: "home_rhythm/ha_import/scan", refresh: !!refresh }); h.err = ""; }
    catch (err) { h.err = (err && err.message) || "Lesen fehlgeschlagen"; }
    h.busy = false; this._render();
  },
  async _v2HaiCall(msg) {
    const h = this._v2Hai();
    h.busy = true; h.confirm = null; this._render();
    try { h.data = await this._ws(msg); h.err = ""; await this._fetch(); }
    catch (err) { h.err = (err && err.message) || "Fehlgeschlagen"; }
    h.busy = false; this._render();
  },
  _v2HaiOpen(pid) {
    const st = this._v2State(), h = this._v2Hai();
    if (!this._v2FLeave()) return;
    st.tab = "flows"; st.flow = null; st.imp = true; st.mel = false;
    if (pid) h.sel = pid;
    if (!h.data && !h.busy) this._v2HaiLoad(true); else this._render();
    if (h.confirm) setTimeout(() => { const el = this.shadowRoot && this.shadowRoot.querySelector(".hfoot"); if (el) el.scrollIntoView({ block: "end", behavior: "smooth" }); }, 400);
  },
  _v2HaiTag(p, short) {
    const T = short ? { neu: ["g", "neu"], have: ["v2b", "gibt es"], ruht: ["g", "ruht"], live: ["ok", "✓ live"], later: ["g", "später"], no: ["g", "HA"] }
      : { neu: ["g", "neu"], have: ["v2b", "gibt es schon"], ruht: ["g", "angelegt · ruht"], live: ["ok", "✓ live"], later: ["g", "später"], no: ["g", "bleibt in HA"] };
    const [c, t] = T[p.st] || ["g", p.st];
    const bad = (this._v2Hai().data.msgs || []).some((m) => m.pid === p.pid && m.kind === "bad");
    return `<span class="tag ${c}">${esc(t)}${bad ? " · ✗" : ""}</span>`;
  },
  _v2HaiCounts(d) {
    const c = (s) => d.proposals.filter((p) => s.includes(p.st)).length;
    return { n: d.proposals.length, live: c(["live"]), ruht: c(["ruht"]), later: c(["later", "no"]), open: c(["neu", "have"]) };
  },
  _v2Imp(narrow) {
    const st = this._v2State(), h = this._v2Hai(), d = h.data;
    const head = `<div class="rhead"><button class="vbtn" data-a="v2impclose">‹ Abläufe</button><h2>Aus Automationen übernehmen</h2>${h.busy ? `<span class="vhint">…</span>` : ""}</div>`;
    if (!d) return head + `<div class="none">${h.err ? esc(h.err) : "Lese Automationen …"}</div>`;
    const c = this._v2HaiCounts(d), w = (x) => `${(x / Math.max(1, c.n)) * 100}%`;
    const prog = `<div class="hprog"><div class="frow"><b>${c.n} Vorschläge aus ${d.total} Automationen</b><span class="sp"></span><span class="vhint">${d.read_at ? `zuletzt gelesen ${esc(hm(d.read_at))}` : ""}${d.changed ? ` · ${d.changed} neu/geändert` : ""} · <button class="linkb" data-a="v2hairead">neu lesen</button></span></div>
      <div class="haibar"><i style="width:${w(c.live)};background:#2e7d32"></i><i style="width:${w(c.ruht)};background:#9fd4ef"></i><i style="width:${w(c.later)};background:#c9ccd1"></i></div>
      <div class="hleg"><span><i style="background:#2e7d32"></i>live <b>${c.live}</b></span><span><i style="background:#9fd4ef"></i>angelegt <b>${c.ruht}</b></span><span><i style="background:#c9ccd1"></i>später / bleibt in HA <b>${c.later}</b></span><span>offen <b>${c.open}</b></span><span>in HA noch an <b>${d.on_count}</b> von ${d.total}</span></div>
      <div class="vhint">Nimm dir einen Vorschlag nach dem anderen vor – alles, was du nicht anfasst, läuft unverändert in Home Assistant weiter.</div></div>`;
    const msgs = (d.msgs || []).map((m) => m.kind === "warn" ? `<div class="hmsg warn"><span>!</span><span class="d"><b>${esc(m.name)}: Home Assistant schaltet noch mit</b><small>${esc(m.text)}</small></span><button class="vbtn" data-a="v2haisel" data-v="${esc(m.pid)}">ansehen</button><button class="vbtn" data-a="nav" data-v="${esc(m.edit)}">In HA öffnen ›</button></div>` : `<div class="hmsg ${m.kind}"><span>${m.kind === "bad" ? "✗" : "✓"}</span><span class="d"><b>${esc(m.name)}: ${m.kind === "bad" ? "nicht wie geplant" : esc(m.text)}</b>${m.kind === "bad" ? `<small>${esc(m.text)}</small>` : ""}</span>
      <button class="vbtn" data-a="v2haisel" data-v="${esc(m.pid)}">ansehen</button>${m.kind === "bad" ? `<button class="vbtn" data-a="v2haiact" data-v="${esc(m.pid)}" data-d="back">Zurück zu HA</button>` : `<button class="vbtn" data-a="v2haiact" data-v="${esc(m.pid)}" data-d="ok_seen">ok</button>`}</div>`).join("");
    const err = h.err ? `<div class="hmsg bad"><span>!</span><span class="d"><b>${esc(h.err)}</b></span></div>` : "";
    if (!h.sel && !narrow) h.sel = (d.proposals.find((p) => ["neu", "have"].includes(p.st)) || d.proposals[0] || {}).pid || "keep";
    const list = this._v2HaiList(d), body = this._v2HaiDetail(d);
    if (narrow) return head + prog + err + msgs + (h.sel ? body : `<nav class="rlist hlist" aria-label="Vorschläge">${list}</nav>`);
    return head + prog + err + msgs + `<div class="rgrid hgrid2"><nav class="rlist hlist" aria-label="Vorschläge">${list}</nav><div>${body}</div></div>`;
  },
  _v2HaiList(d) {
    const h = this._v2Hai();
    const btn = (p) => `<button class="${h.sel === p.pid ? "on" : ""}" data-a="v2haisel" data-v="${esc(p.pid)}"><span class="ic">${esc(p.icon || "⏱")}</span><span class="rn">${esc(p.name)}<small>${p.olds.length} Automation${p.olds.length === 1 ? "" : "en"}</small></span>${this._v2HaiTag(p, true)}</button>`;
    const by = (s) => d.proposals.filter((p) => s.includes(p.st));
    const sec = (t, l) => l.length ? `<div class="fl">${t} (${l.length})</div>${l.map(btn).join("")}` : "";
    const hid = by(["later", "no"]);
    const mOpen = d.merge.filter((m) => m.options.length > 1 && m.choice == null).length;
    const x = (k, ic, t, sub, tag) => `<button class="${h.sel === k ? "on" : ""}" data-a="v2haisel" data-v="${k}"><span class="ic">${ic}</span><span class="rn">${t}<small>${sub}</small></span>${tag}</button>`;
    return sec("OFFEN", by(["neu", "have"])) + sec("ANGELEGT · RUHT", by(["ruht"])) + sec("LIVE IN HOMERHYTHM", by(["live"]))
      + (hid.length ? `<button class="hfold" data-a="v2hailater" aria-expanded="${h.later}">${h.later ? "▾" : "▸"} SPÄTER / BLEIBT IN HA (${hid.length})</button>${h.later ? hid.map(btn).join("") : ""}` : "")
      + `<div class="fl">PRÜFEN</div>`
      + (d.merge.length ? x("merge", "🔗", "Zusammenlegen?", `${d.merge.length} Hinweise`, `<span class="tag ${mOpen ? "o" : "ok"}">${mOpen ? `${mOpen} offen` : "✓"}</span>`) : "")
      + (d.heat.length ? x("heat", "🔥", "Abschalten empfohlen", "steuert die Heizung", `<span class="tag ${d.heat.some((a) => a.on) ? "r" : "ok"}">${d.heat.some((a) => a.on) ? "prüfen" : "aus"}</span>`) : "")
      + x("keep", "🏠", "Bleiben in HA", "kann HomeRhythm nicht", `<span class="tag g">${d.keep.length}</span>`)
      + x("dead", "⏸", "In HA schon aus", "werden nicht vorgeschlagen", `<span class="tag g">${d.dead.length}</span>`);
  },
  _v2HaiDetail(d) {
    const h = this._v2Hai(), narrow = this.clientWidth && this.clientWidth < 620;
    const back = narrow ? `<button class="vbtn" data-a="v2haisel" data-v="">‹ Liste</button>` : "";
    const simple = (title, rows) => `<div class="rhead">${back}<h2>${title}</h2></div>${rows}`;
    if (h.sel === "keep") return simple("Bleiben in Home Assistant", `<div class="vhint" style="margin-bottom:6px">Fasst der Assistent nicht an.</div>${d.keep.map((k) => `<div class="mrow" style="cursor:default"><span class="d"><b>${esc(k.alias)}</b><small>${esc(k.reason)}</small></span>${k.edit ? `<button class="vbtn" data-a="nav" data-v="${esc(k.edit)}">In HA öffnen ›</button>` : ""}</div>`).join("") || `<div class="none">keine</div>`}`);
    if (h.sel === "dead") return simple("In HA schon aus", `<div class="vhint" style="margin-bottom:6px">Ausgeschaltete Automationen werden nicht vorgeschlagen. Schaltest du eine in HA wieder ein, erscheint sie nach „neu lesen“.</div>${d.dead.map((k) => `<div class="mrow" style="cursor:default"><span class="d"><b>${esc(k.alias)}</b></span>${k.edit ? `<button class="vbtn" data-a="nav" data-v="${esc(k.edit)}">In HA öffnen ›</button>` : ""}</div>`).join("") || `<div class="none">keine</div>`}`);
    if (h.sel === "heat") return simple("🔥 Abschalten empfohlen", `<div class="hq"><b>Warum?</b><span>HomeRhythm steuert die Heizung selbst. Läuft eine dieser Automationen noch, stellt sie Thermostate selbst – das funkt dazwischen.</span></div>
      ${d.heat.map((a) => `<div class="mrow" style="cursor:default"><span class="d"><b>${esc(a.alias)}</b><small>${esc(a.reason)}</small></span>${a.edit ? `<button class="vbtn" data-a="nav" data-v="${esc(a.edit)}">In HA ›</button>` : ""}${a.on ? `<button class="vbtn pri" data-a="v2haiauto" data-v="${esc(a.aid)}" data-d="0">Abschalten</button>` : `<span class="tag ok">aus</span><button class="vbtn" data-a="v2haiauto" data-v="${esc(a.aid)}" data-d="1">wieder einschalten</button>`}</div>`).join("")}
      <div class="vhint">Ausschalten, nicht löschen – die Automation bleibt in HA erhalten.</div>`);
    if (h.sel === "merge") return simple("🔗 Zusammenlegen?", `<div class="vhint" style="margin-bottom:8px">Gefunden über gleiche Geräte, Auslöser und Zeiten. Nichts wird ohne dich zusammengelegt.</div>
      ${d.merge.map((m) => `<div class="hmg"><h4><span class="tag ${{ same: "r", join: "v2b", sim: "g" }[m.k]}">${{ same: "gleich", join: "zusammen", sim: "ähnlich" }[m.k]}</span>${esc(m.title)}</h4><span class="vhint">${esc(m.text)}</span>
        ${m.options.length ? `<div class="frow">${m.options.map((o, j) => `<button class="chip2 ${m.choice === j ? "on" : ""}" data-a="v2haichoose" data-v="${esc(m.key)}" data-d="${j}">${esc(o)}</button>`).join("")}</div>` : ""}
        ${m.pids.filter((x) => d.proposals.some((p) => p.pid === x)).map((x) => `<button class="linkb" data-a="v2haisel" data-v="${esc(x)}">zum Vorschlag „${esc((d.proposals.find((p) => p.pid === x) || {}).name || "")}“ ›</button>`).join(" ")}</div>`).join("")}`);
    const p = d.proposals.find((x) => x.pid === h.sel);
    if (!p) return `<div class="none">Vorschlag wählen</div>`;
    const lane = (() => { const idx = { ruht: 1, live: 2 }[p.st] || 0; return `<div class="hlane">${["Vorschlag", "angelegt", "live"].map((t, i) => `<i class="${i === idx ? "on" : i < idx ? "ok" : ""}">${t}</i>`).join("→")}</div>`; })();
    const msg = (d.msgs || []).find((m) => m.pid === p.pid);
    // Vorschläge, die sich eine alte Automation mit diesem teilen und noch nicht live sind (ohne „später“/„bleibt in HA“)
    const partners = []; for (const o of p.olds) for (const x of o.others) if (["neu", "ruht", "have"].includes(x.st) && !partners.some((y) => y.pid === x.pid)) partners.push(x);
    const stat = p.st === "live" ? (msg && msg.kind === "bad" ? `<div class="hmsg bad"><span>✗</span><span class="d"><b>Nicht wie geplant</b><small>${esc(msg.text)}</small></span></div>`
        : `<div class="hmsg ok"><span>✓</span><span class="d"><b>Live – HomeRhythm schaltet${p.since ? ` · seit ${esc(when(p.since, this._data.now))}` : ""}</b><small>Zurück zu HA geht jederzeit.</small></span></div>`)
      : p.st === "ruht" ? `<div class="hq g"><b>Angelegt – schaltet noch nicht</b><span class="vhint">Home Assistant macht weiter wie bisher. Prüfe den Vergleich und schalte um, wenn er passt.</span></div>`
      : p.st === "have" ? `<div class="hq b"><b>Gibt es schon in HomeRhythm – kein neuer Ablauf nötig</b><span class="vhint">Ein vorhandener Ablauf schaltet dieselben Geräte. Unterschiede zeigt der Vergleich; „Nur alte abschalten“ übernimmt ihn.</span></div>` : "";
    const notes = (p.conflict || []).map((c) => `<div class="hq warn"><b>Achtung: Home Assistant schaltet noch mit</b><span>„${esc(c.alias)}“ ist noch an und schaltet wie bisher – „${esc(p.name)}“ wurde in HomeRhythm geändert. Die Automation umfasst auch andere Geräte und bleibt deshalb an.</span>
        <div class="frow"><button class="vbtn" data-a="nav" data-v="${esc(c.edit)}">In HA öffnen ›</button>${partners.length ? `<button class="vbtn pri" data-a="v2haiact" data-v="${esc(p.pid)}" data-d="switch_group">${esc(partners.map((x) => x.name).join(" + "))} mit umschalten</button>` : ""}</div></div>`).join("")
      + (p.notes || []).map((n) => `<div class="hq"><b>Hinweis</b><span>${esc(n)}</span></div>`).join("");
    const olds = `<div><div class="vhint" style="margin-bottom:4px">Alte HA-Automationen</div><div class="haw">${p.olds.map((o) => {
      const waiting = o.others.filter((x) => x.st !== "live"), stay = waiting.filter((x) => ["no", "later"].includes(x.st));
      const cls = !o.on ? "off" : stay.length && p.st === "live" ? "stay" : waiting.length && p.st === "live" ? "wait" : "on";
      const lab = { off: "aus", stay: "bleibt an", wait: "wartet", on: "an" }[cls];
      return `<div><span class="hst ${cls}">${lab}</span><span>${o.edit ? `<button class="linkb" data-a="nav" data-v="${esc(o.edit)}" title="In Home Assistant öffnen">${esc(o.alias)} ›</button>` : esc(o.alias)}${o.others.length ? ` <small class="vhint">· schaltet auch: ${o.others.map((x) => esc(x.name) + (["no", "later"].includes(x.st) ? " (bleibt in HA)" : "")).join(", ")}</small>` : ""}
        ${stay.length && p.st === "live" ? `<br><small class="err">Bleibt an, solange ${stay.map((x) => esc(x.name)).join(", ")} in HA bleibt – schaltet hier doppelt (schadet nicht).</small> ${stay.map((x) => `<button class="linkb" data-a="v2haiact" data-v="${esc(x.pid)}" data-d="new">${esc(x.name)} doch übernehmen ›</button>`).join("")}` : ""}</span></div>`; }).join("")}</div></div>`;
    const texts = `<div><div class="vhint" style="margin-bottom:4px">So wird es in HomeRhythm${p.type === "plan" ? ` · ${p.mode === "simple" ? "einfacher Zeitplan" : "Zeitplan „Erweitert“"}` : " · Reaktion"}</div><div class="haitx">${p.texts.map((t) => `<div>${esc(t)}</div>`).join("")}</div></div>`;
    let cmp = "";
    if (p.cmp && p.cmp.week) {
      const nd = p.cmp.week.filter((x) => !x.same).length;
      cmp = `<div><div class="vhint" style="margin-bottom:4px">Nächste 7 Tage: HA ↔ HomeRhythm · <b style="color:#2e7d32">${7 - nd} gleich</b>${nd ? ` · <b class="err">${nd} anders</b>` : ""}</div><div class="hwk"><div><span>Tag</span><span>HA bisher</span><span>HomeRhythm</span><span></span></div>
        ${p.cmp.week.map((x) => `<div class="${x.same ? "" : "diff"}"><span>${esc(new Date(x.date + "T12:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }))}</span><span>${esc(x.ha.join(" · ") || "–")}</span><span>${esc(x.hr.join(" · ") || "–")}</span><span>${x.same ? "✓" : "≠"}</span></div>`).join("")}</div>
        ${nd ? `<div class="vhint">Anders als HA – weil du den Ablauf geändert hast, oder ein Unterschied beim Übernehmen. Im Ablauf prüfen.</div>` : ""}</div>`;
    } else if (p.cmp && p.cmp.react) {
      cmp = `<div><div class="vhint" style="margin-bottom:4px">Vergleich HA ↔ HomeRhythm <small>(Reaktionen lassen sich nicht vorausrechnen – verglichen wird der Aufbau)</small></div><div class="hwk r">${p.cmp.react.map((x) => `<div class="${x.same ? "" : "diff"}"><span>${esc(x.what)}</span><span>${x.same ? "wie übernommen" : "geändert"}</span><span>${x.same ? "✓" : "≠"}</span></div>`).join("")}</div></div>`;
    }
    const edit = p.flow_id && ["ruht", "live"].includes(p.st) ? `<button class="vbtn" data-a="v2flow" data-v="${esc(p.flow_id)}">Im Ablauf bearbeiten ›</button>` : "";
    const act = (doit, label, pri) => `<button class="vbtn ${pri ? "pri" : ""}" data-a="v2haiact" data-v="${esc(p.pid)}" data-d="${doit}" ${h.busy ? "disabled" : ""}>${label}</button>`;
    let foot;
    if (h.confirm === p.pid) {
      const after = (o) => o.others.filter((x) => x.st !== "live");
      foot = `<div class="hconf"><b>${esc(p.name)} umschalten</b>${p.olds.map((o) => `<div><span class="hst ${after(o).length ? "wait" : "off"}">${after(o).length ? "bleibt an" : "wird aus"}</span><span>${esc(o.alias)}${after(o).length ? `<small class="vhint"> – schaltet auch ${after(o).map((x) => esc(x.name)).join(", ")}; geht aus, wenn das auch live ist</small>` : ""}</span></div>`).join("")}
        <p class="vhint" style="margin:0">HomeRhythm-Ablauf geht an. Alte Automationen werden <b>ausgeschaltet, nicht gelöscht</b>. Nach 2 Tagen ohne Fehler kommt eine Meldung, bei einem Fehler sofort.</p>
        ${partners.length ? `<p class="vhint" style="margin:0"><b>Tipp:</b> ${esc(partners.map((x) => x.name).join(", "))} ${partners.length === 1 ? "teilt" : "teilen"} sich alte Automationen mit diesem Vorschlag. Zusammen umgeschaltet gehen alle alten Automationen sofort aus – nichts schaltet doppelt.</p>` : ""}
        <div class="frow"><span class="sp"></span><button class="vbtn" data-a="v2haiconf" data-v="">Abbrechen</button>${partners.length ? act(p.st === "have" ? "adopt" : "switch", "Nur diesen") + act("switch_group", `Zusammen umschalten (${partners.length + 1})`, true) : act(p.st === "have" ? "adopt" : "switch", "Umschalten", true)}</div></div>`;
    } else if (p.st === "neu") foot = act("create", "Anlegen (ruht)", true) + act("later", "Später") + act("no", "Bleibt in HA") + `<span class="sp"></span><span class="vhint">ändert in HA noch nichts</span>`;
    else if (p.st === "have") foot = `<button class="vbtn pri" data-a="v2haiconf" data-v="${esc(p.pid)}">Nur alte abschalten …</button>` + (p.have ? `<button class="vbtn" data-a="v2flow" data-v="${esc(p.have)}">Vorhandenen Ablauf ansehen ›</button>` : "") + act("later", "Später");
    else if (p.st === "ruht") foot = `<button class="vbtn pri" data-a="v2haiconf" data-v="${esc(p.pid)}">Umschalten …</button>${edit}` + act("remove", "Wieder entfernen");
    else if (p.st === "live") foot = act("back", "Zurück zu HA") + edit + (msg && msg.kind === "ok" ? act("ok_seen", "Meldung ok") : "") + `<span class="sp"></span><button class="vbtn" data-a="v2hainext">Nächster offener ›</button>`;
    else foot = act("new", "wieder vorschlagen");
    return `<div class="rhead">${back}<h2>${esc(p.icon || "")} ${esc(p.name)}</h2>${this._v2HaiTag(p)}</div>${lane}
      <div class="hcol">${stat}${notes}${olds}${texts}${cmp}</div><div class="hfoot">${foot}</div>`;
  },
  /** HA-Schaltungen von heute (noch nicht übernommene Vorschläge) als Einträge für „Heute“. */
  _v2HaToday() {
    const t = (this._data.ha_import && this._data.ha_import.today) || [];
    return t.map((x) => ({ minute: x.minute, cat: "ha", icon: "🏠", title: x.name, text: `aus HA · ${x.text}`, ha: true }));
  },

  // ---------------------------------------------------------------- 0.12.5 Funk (Entwurf „Funk“ 2)
  /** Zeitraum des Reiters „Funk“ als [Anfang, Ende] in ms. */
  _fk2Span() {
    const f = this._fk2(), now = this._data && this._data.now ? Date.parse(this._data.now) : Date.now();
    const marks = this._fk2Marks();
    if (f.r === "mark") { const m = marks.find((x) => x.id === f.mark) || marks[marks.length - 1]; if (m) return [Date.parse(m.at), now]; return [now - 24 * 3600e3, now]; }
    if (f.r === "today") { const d = new Date(now); d.setHours(0, 0, 0, 0); return [d.getTime(), now]; }
    if (f.r === "own" && f.from && f.to && f.to > f.from) return [f.from, Math.min(f.to, now)];
    return [now - Number(f.r === "own" ? 48 : f.r) * 3600e3, now];
  },
  _fk2() {
    const st = this._v2State();
    if (!st.fk2) { const m = this._fk2Marks(); st.fk2 = { r: m.length ? "mark" : "24", mark: m.length ? m[m.length - 1].id : null, v: this._pref("fk2View", "A"), sel: null, data: null, key: "", loading: false, err: "", add: false }; }
    return st.fk2;
  },
  _fk2Marks() { return (this._fk2Data() && this._fk2Data().marks) || (this._data && this._data.radio_marks) || []; },
  _fk2Data() { return this._v2 && this._v2.fk2 && this._v2.fk2.data; },
  /** Lädt die Rohdaten für den Zeitraum (home_rhythm/radio/range); neu nach 2 Min. oder bei anderem Zeitraum. */
  _fk2Load(force) {
    const f = this._fk2(), [a, b] = this._fk2Span(), key = `${f.r}|${f.mark}|${f.from}|${f.to}`;
    if (f.loading || (!force && f.data && f.key === key && Date.now() - f.at < 120e3)) return;
    f.loading = true;
    this._ws({ type: "home_rhythm/radio/range", start: new Date(a).toISOString(), end: new Date(b).toISOString() })
      .then((r) => { f.data = r; f.key = key; f.at = Date.now(); f.err = ""; })
      .catch((e) => { f.err = (e && e.message) || "Laden fehlgeschlagen"; f.at = Date.now(); f.key = key; })
      .finally(() => { f.loading = false; this._render(); });
  },
  _fk2Hour(k) { const [d, h] = String(k).split("T"); const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd, Number(h)).getTime(); },
  /** Zahlen eines Thermostats im Zeitraum [a, b) aus Stundenzählern und Ereignissen. */
  _fk2Stats(e, a, b) {
    const s = { ok: 0, late: 0, lost: 0, dmax: 0, off: 0, offs: 0, rv: 0, rvok: 0, hang: false };
    const a0 = new Date(a); a0.setMinutes(0, 0, 0);
    for (const [k, c] of Object.entries(e.b || {})) {
      const t = this._fk2Hour(k);
      if (t < a0.getTime() || t >= b) continue;
      s.ok += c.ok || 0; s.late += c.late || 0; s.lost += c.lost || 0; s.off += c.off || 0; s.offs += c.offs || 0; s.rv += c.rv || 0; s.rvok += c.rvok || 0;
      s.dmax = Math.max(s.dmax, c.dmax || 0);
    }
    const now = Date.parse(this._fk2Data().now);
    for (const ev of e.ev || []) {
      if (ev.e) continue;
      const t = Date.parse(ev.s);
      if (ev.k === "hang" && t < b) { s.lost += 1; s.hang = true; s.dmax = Math.max(s.dmax, Math.round((now - t) / 1000)); }
      if (ev.k === "off" && t < b) { s.off += t >= a0.getTime() ? 1 : 0; s.offs += Math.round((Math.min(b, now) - Math.max(a, t)) / 1000); }
    }
    s.cmd = s.ok + s.late + s.lost;
    s.share = s.rv ? Math.round((s.rvok / s.rv) * 100) : null;
    s.lvl = s.lost ? "bad" : (s.late || s.off >= 3 || (s.rv >= 5 && s.share < 80)) ? "warn" : (s.cmd || s.rv || s.off) ? "ok" : "idle";
    return s;
  },
  /** Zustand eines Kästchens der Grafik A: bad · warn · off · ok · none. */
  _fk2Cell(e, c0, c1) {
    let w = 0;
    const R = ["none", "ok", "off", "warn", "bad"];
    for (const [k, c] of Object.entries(e.b || {})) {
      const t = this._fk2Hour(k);
      if (t < c0 || t >= c1) continue;
      if (c.lost) w = Math.max(w, 4); else if (c.late || c.rv > c.rvok) w = Math.max(w, 3); else if (c.off) w = Math.max(w, 2); else if (c.ok || c.rv) w = Math.max(w, 1);
    }
    const now = Date.parse(this._fk2Data().now);
    for (const ev of e.ev || []) {
      const s = Date.parse(ev.s), en = ev.e ? Date.parse(ev.e) : now;
      if (s >= c1 || en <= c0) continue;
      if (ev.k === "off") w = Math.max(w, 2);
      if (ev.k === "hang") w = 4;
    }
    return R[w];
  },
  _fk2Step(a, b) { const h = (b - a) / 3600e3; return (h <= 30 ? 1 : h <= 80 ? 3 : h <= 8 * 24 ? 6 : 24) * 3600e3; },
  _fk2Fmt(t, day) {
    const d = new Date(t), p = (n) => String(n).padStart(2, "0");
    return `${day ? `${d.toLocaleDateString("de-DE", { weekday: "short" })} ${p(d.getDate())}.${p(d.getMonth() + 1)}. ` : ""}${p(d.getHours())}:${p(d.getMinutes())}`;
  },
  _fk2Min(sec) { return sec < 60 ? "unter 1 Min." : sec < 5400 ? `${Math.round(sec / 60)} Min.` : `${num(sec / 3600, 1)} Std.`; },
  _fk2Ticks(a, n, step) {
    const out = [];
    let last = -1;
    for (let i = 0; i < n; i++) {
      const t = a + i * step, d = new Date(t), day = step > 3600e3;
      if (day && d.getHours() >= step / 3600e3) continue;
      if (i - last < Math.ceil(n / (day ? 7 : 8))) continue;
      last = i;
      out.push(`<span style="left:${((i / n) * 100).toFixed(2)}%">${esc(day ? this._fk2Fmt(t, true).slice(0, 9) : this._fk2Fmt(t))}</span>`);
    }
    return out.join("");
  },
  _fk2MarkLines(a, b) {
    return this._fk2Marks().filter((m) => { const t = Date.parse(m.at); return t >= a && t <= b; })
      .map((m) => { const x = ((Date.parse(m.at) - a) / (b - a)) * 100;  // Name rechts der Linie, im rechten Drittel links davon
        return `<i class="fk2mk${x > 66 ? " r" : ""}" style="left:${x.toFixed(2)}%" title="${esc(m.name)}"><span>${esc(m.name)}</span></i>`; }).join("");
  },
  /** Reiter „Funk“ (Einrichtung → Geräte & Funk) in UI v2 und v3. */
  _v2Radio() {
    const f = this._fk2(), D = this._fk2Data();
    this._fk2Load(false);
    const marks = this._fk2Marks(), cur = marks.find((m) => m.id === f.mark) || marks[marks.length - 1];
    if (f.r === "mark" && !cur) f.r = "24";
    const R = [["mark", cur ? `seit Marke: ${cur.name}` : null], ["today", "heute"], ["24", "24 Std."], ["72", "3 Tage"], ["168", "7 Tage"], ["720", "30 Tage"], ["own", "eigener …"]];
    const p = (n) => String(n).padStart(2, "0"), loc = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
    const [a, b] = this._fk2Span();
    const chips = R.filter(([, l]) => l).map(([k, l]) => `<button class="vpill ${f.r === k ? "on" : ""}" data-a="fk2r" data-v="${k}">${esc(l)}</button>`).join("");
    const own = f.r === "own" ? `<div class="frow fk2own"><label>von <input class="vinp" type="datetime-local" data-a="fk2from" value="${loc(a)}" ${D ? `min="${loc(Date.parse(D.oldest))}"` : ""}></label>
      <label>bis <input class="vinp" type="datetime-local" data-a="fk2to" value="${loc(b)}"></label><span class="hint">höchstens 30 Tage zurück</span></div>` : "";
    const head = `<div class="frow fk2range" role="group" aria-label="Zeitraum">${chips}</div>${own}`;
    if (!D) return `<div class="fk2">${head}<p class="hint">${f.err ? `Funk-Daten konnten nicht geladen werden: ${esc(f.err)}` : "Funk-Daten werden geladen …"}</p></div>`;
    const ents = D.ents || [];
    if (!ents.length) return `<div class="fk2">${head}<p class="hint">Noch keine Thermostate in HomeRhythm.</p></div>`;
    const rows = ents.map((e) => ({ e, s: this._fk2Stats(e, a, b) }));
    const sum = (k) => rows.reduce((n, x) => n + x.s[k], 0);
    const cmd = sum("cmd"), ok = sum("ok"), late = sum("late"), lost = sum("lost"), rv = sum("rv"), rvok = sum("rvok");
    const offs = rows.filter((x) => x.s.off || x.s.offs), offN = sum("off"), offM = Math.round(sum("offs") / 60);
    const rvBad = rows.filter((x) => x.s.rv > x.s.rvok);
    const sameDay = new Date(a).toDateString() === new Date(b).toDateString();
    let txt = `<b>${esc(this._fk2Fmt(a, true))} bis ${esc(this._fk2Fmt(b, !sameDay))}:</b> `;
    txt += cmd ? `${ok} von ${cmd} Sollwerten kamen rechtzeitig an` : "Keine Sollwerte gesendet";
    if (late) txt += `, ${late} verspätet`;
    if (lost) txt += `, <b>${lost} nie</b>`;
    txt += ". ";
    if (rv) txt += rvok === rv ? "Alle Raumtemperaturen kamen an. " : `${rv - rvok} von ${rv} Raumtemperaturen fehlten (${esc(rvBad.map((x) => x.e.room).filter((v, i, l) => l.indexOf(v) === i).join(", "))}). `;
    txt += offs.length ? `Funk weg bei ${offs.length} ${offs.length === 1 ? "Thermostat" : "Thermostaten"}, zusammen ${offM} Min.` : "Kein Gerät war weg.";
    const calm = rows.filter((x) => x.s.lvl === "ok" || x.s.lvl === "idle").length;
    const figs = [
      [cmd ? `${Math.round((100 * ok) / cmd)} %` : "–", "Sollwerte rechtzeitig", lost ? "bad" : late ? "warn" : "ok"],
      [rv ? `${Math.round((100 * rvok) / rv)} %` : "–", "Raumtemperaturen angekommen", rv && rvok / rv < 0.8 ? "warn" : "ok"],
      [`${offN}×`, "Funk weg, alle Geräte", offN ? "off" : "ok"],
      [`${calm} / ${rows.length}`, "Thermostate ohne Auffälligkeit", rows.some((x) => x.s.lvl === "bad") ? "bad" : rows.some((x) => x.s.lvl === "warn") ? "warn" : "ok"],
    ].map(([n, l, c]) => `<div class="fk2fg ${c}"><b>${esc(n)}</b><small>${esc(l)}</small></div>`).join("");
    // Grafik
    const step = this._fk2Step(a, b), a0 = (() => { const d = new Date(a); d.setMinutes(0, 0, 0); if (step > 3600e3) d.setHours(Math.floor(d.getHours() / (step / 3600e3)) * (step / 3600e3)); return d.getTime(); })();
    const n = Math.max(1, Math.ceil((b - a0) / step));
    const LBL = { ok: "alles angekommen", warn: "verspätet oder Raumtemperatur fehlte", bad: "Sollwert nie angekommen", off: "Funk weg (nicht erreichbar)", none: "nichts gesendet" };
    let fig;
    if (f.v === "A") {
      const lines = rows.map(({ e }) => {
        const cells = Array.from({ length: n }, (_, i) => { const c0 = a0 + i * step, st = this._fk2Cell(e, c0, c0 + step);
          return `<i class="${st}" data-a="fk2sel" data-v="${esc(e.entity_id)}" title="${esc(`${e.room} · ${this._fk2Fmt(c0, true)}–${this._fk2Fmt(c0 + step)}: ${LBL[st]}`)}"></i>`; }).join("");
        return `<div class="fk2ln ${f.sel === e.entity_id ? "sel" : ""}"><button class="fk2nm" data-a="fk2sel" data-v="${esc(e.entity_id)}"><span class="l">${esc(e.name)}</span><span class="s">${esc(e.room)}</span></button><div class="fk2cells" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${cells}</div></div>`;
      }).join("");
      fig = `<div class="fk2a">${lines}<div class="fk2ln ax"><span></span><div class="fk2ax">${this._fk2Ticks(a0, n, step)}</div></div><div class="fk2ov" aria-hidden="true"><span></span><div>${this._fk2MarkLines(a0, a0 + n * step)}</div></div></div>
        <div class="fk2leg">${["ok", "warn", "bad", "off", "none"].map((k) => `<span><i class="${k}"></i>${LBL[k]}</span>`).join("")}<span><i class="mk"></i>Marke</span></div>`;
    } else {
      const cols = Array.from({ length: n }, (_, i) => { const c0 = a0 + i * step, c = { ok: 0, late: 0, lost: 0, rv: 0, rvok: 0, offs: 0 };
        rows.forEach(({ e }) => { const s = this._fk2Stats(e, c0, c0 + step); for (const k of Object.keys(c)) c[k] += s[k]; }); return { c0, c }; });
      const max = Math.max(4, ...cols.map(({ c }) => c.ok + c.late + c.lost));
      const bars = cols.map(({ c0, c }) => {
        const h = (v) => `${((v / max) * 100).toFixed(1)}%`;
        const tip = `${this._fk2Fmt(c0, true)}–${this._fk2Fmt(c0 + step)}: ${c.ok} rechtzeitig, ${c.late} verspätet, ${c.lost} nie · Raumtemperatur ${c.rv ? `${Math.round((100 * c.rvok) / c.rv)} %` : "–"}${c.offs ? ` · Funk weg ${Math.round(c.offs / 60)} Min.` : ""}`;
        return `<div class="fk2col" title="${esc(tip)}"><span class="st"><i class="lost" style="height:${h(c.lost)}"></i><i class="warn" style="height:${h(c.late)}"></i><i class="ok" style="height:${h(c.ok)}"></i></span>${c.rv ? `<s style="bottom:${((c.rvok / c.rv) * 100).toFixed(1)}%"></s>` : ""}<u class="${c.offs ? "on" : ""}"></u></div>`;
      }).join("");
      fig = `<div class="fk2b"><div class="fk2y"><span>${max}</span><span>${Math.round(max / 2)}</span><span>0</span></div><div class="fk2plot"><div class="fk2g80"></div><div class="fk2bars" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${bars}</div><div class="fk2pm" aria-hidden="true">${this._fk2MarkLines(a0, a0 + n * step)}</div></div><div class="fk2y r"><span>100 %</span><span>80 %</span><span></span></div></div>
        <div class="fk2b ax"><span></span><div class="fk2ax">${this._fk2Ticks(a0, n, step)}${this._fk2MarkLines(a0, a0 + n * step)}</div><span></span></div>
        <div class="fk2leg"><span><i class="ok"></i>Sollwerte rechtzeitig</span><span><i class="warn"></i>verspätet</span><span><i class="bad"></i>nie angekommen</span><span><i class="off"></i>Funk weg</span><span><i class="rvl"></i>Raumtemperaturen angekommen (rechte Skala)</span><span><i class="mk"></i>Marke</span></div>`;
    }
    const hours = step / 3600e3;
    const gtitle = f.v === "A" ? `Funkstreifen je Thermostat · ein Kästchen = ${hours === 24 ? "1 Tag" : `${hours} Std.`}` : `Haus gesamt · eine Säule = ${hours === 24 ? "1 Tag" : `${hours} Std.`}`;
    // Tabelle
    const rank = { bad: 0, warn: 1, ok: 2, idle: 3 }, V = { bad: "Problem", warn: "auffällig", ok: "gut", idle: "nichts gesendet" };
    const now = Date.parse(D.now);
    const ago = (iso) => { if (!iso) return "–"; const s = (now - Date.parse(iso)) / 1000; return s < 90 ? "gerade eben" : s < 5400 ? `vor ${Math.round(s / 60)} Min.` : esc(this._fk2Fmt(Date.parse(iso), true)); };
    const trs = rows.slice().sort((x, y) => rank[x.s.lvl] - rank[y.s.lvl] || String(x.e.room).localeCompare(String(y.e.room), "de")).map(({ e, s }) => `<tr class="${f.sel === e.entity_id ? "sel" : ""}" data-a="fk2sel" data-v="${esc(e.entity_id)}" tabindex="0">
      <td data-l="">${esc(e.name)}<small>${esc(e.room)}${e.fritz ? " · FRITZ!DECT" : ""}</small></td>
      <td data-l="Urteil"><span class="fk2p ${s.lvl}">${V[s.lvl]}</span></td>
      <td data-l="Sollwerte angekommen" class="n">${s.cmd ? `${s.ok} von ${s.cmd}` : "–"}<small>${s.cmd ? (s.late || s.lost ? [s.late && `${s.late} verspätet`, s.lost && `${s.lost} nie`].filter(Boolean).join(", ") : "alle rechtzeitig") : "nichts gesendet"}</small></td>
      <td data-l="Raumtemperatur übermittelt" class="n">${s.rv ? `${s.share} %` : "–"}<small>${s.rv ? `${s.rvok} von ${s.rv}` : e.room_value ? "nichts gesendet" : "kein Raumsensor"}</small></td>
      <td data-l="Langsamste Übernahme" class="n">${s.cmd ? esc(this._fk2Min(s.dmax)) : "–"}</td>
      <td data-l="Funk weg" class="n">${s.off || s.offs ? `${s.off}× · ${esc(this._fk2Min(s.offs))}` : "nie"}</td>
      <td data-l="Zuletzt gehört" class="n">${ago(e.last_seen)}</td></tr>`).join("");
    // Einzelheiten
    const selE = (rows.find((x) => x.e.entity_id === f.sel) || rows.slice().sort((x, y) => rank[x.s.lvl] - rank[y.s.lvl])[0]);
    const evs = (selE.e.ev || []).filter((ev) => Date.parse(ev.s) < b && (ev.e ? Date.parse(ev.e) : now) >= a).slice().reverse().slice(0, 30).map((ev) => {
      const dur = ev.e ? this._fk2Min((Date.parse(ev.e) - Date.parse(ev.s)) / 1000) : "";
      const w = { late: `${ev.want || "Sollwert"} erst nach ${dur} übernommen`, lost: `${ev.want || "Sollwert"} nie übernommen${ev.why ? ` (${ev.why})` : ""}`, hang: `${ev.want || "Sollwert"} gesendet – noch nicht übernommen`,
        off: ev.e ? `Funk weg, ${dur}` : "Funk weg – dauert an", rv: `${ev.n || 1}× Raumtemperatur nicht bestätigt`, old: `alter Befehl ${ev.want || ""} kam verspätet an` }[ev.k];
      return w ? `<li><span class="t">${esc(this._fk2Fmt(Date.parse(ev.s), true))}</span><span>${esc(w)}</span></li>` : "";
    }).join("");
    const ss = selE.s;
    const sentence = !ss.cmd && !ss.rv ? "Im Zeitraum hat HomeRhythm nichts an dieses Thermostat geschickt." :
      `${ss.cmd ? `Von ${ss.cmd} Sollwerten kamen ${ss.ok} rechtzeitig an` : "Keine Sollwerte"}${ss.rv ? `, von ${ss.rv} Raumtemperaturen ${ss.rvok}` : ""}. ${ss.off || ss.offs ? `Funk ${ss.off}× weg, zusammen ${this._fk2Min(ss.offs)}`.replace(/\.?$/, ".") : "Funk war nie weg."}`;
    const detail = `<div class="v2box fk2det"><h3>${esc(selE.e.name)}</h3><p>${esc(sentence)}</p>
      <p class="hint">Zeile oder Streifen antippen, um ein anderes Thermostat zu sehen. Einzelne Ereignisse gibt es für die letzten 7 Tage.${selE.e.fritz ? " FRITZ!DECT meldet sich nur alle paar Minuten – bis 20 Min. Verzögerung sind dort normal." : ""}</p>
      ${evs ? `<ul class="fk2ev">${evs}</ul>` : `<p class="hint">Keine Aussetzer im Zeitraum.</p>`}
      <div class="frow" style="margin-top:8px"><button class="vbtn" data-a="radio" data-v="${esc(selE.e.entity_id)}">Fenster „Funk“ ›</button><button class="vbtn" data-a="more" data-v="${esc(selE.e.entity_id)}">Thermostat öffnen</button></div></div>`;
    // Marken
    const mk = marks.slice().reverse().map((m) => `<span class="fk2mkc"><button class="vpill ${f.r === "mark" && cur && cur.id === m.id ? "on" : ""}" data-a="fk2mark" data-v="${esc(m.id)}">${esc(this._fk2Fmt(Date.parse(m.at), true))} · ${esc(m.name)}</button>${this._admin ? `<button class="fk2x" data-a="fk2del" data-v="${esc(m.id)}" aria-label="Marke ${esc(m.name)} löschen" title="Marke löschen">✕</button>` : ""}</span>`).join("");
    const addForm = !this._admin ? "" : f.add ? `<div class="frow fk2add"><input class="vinp" data-a="fk2name" maxlength="40" placeholder="z. B. Stick gewechselt" value="${esc(f.name || "")}" aria-label="Name der Marke">
        <label>Zeitpunkt <input class="vinp" type="datetime-local" data-a="fk2at" value="${loc(f.at0 || now)}" max="${loc(now)}"></label>
        <button class="vbtn on" data-a="fk2save">Marke setzen</button><button class="vbtn" data-a="fk2cancel">Abbrechen</button>${f.merr ? `<span class="fk2err">${esc(f.merr)}</span>` : ""}</div>`
      : `<button class="vbtn" data-a="fk2add">Marke setzen …</button>`;
    const legacy = this._data.radio_reset ? `<p class="hint">In UI v1 ist „Zählung neu beginnen“ seit ${esc(this._fk2Fmt(Date.parse(this._data.radio_reset), true))} gesetzt. Das wirkt nur auf das gelbe Zeichen; hier zählt der gewählte Zeitraum.</p>` : "";
    return `<div class="fk2">
      <div class="v2box">${head}<p class="fk2verdict">${txt}</p><div class="fk2figs">${figs}</div>${f.loading ? `<p class="hint">aktualisiert …</p>` : ""}</div>
      <div class="v2box"><div class="frow"><h3 style="margin:0">${esc(gtitle)}</h3><span class="sp"></span><span class="vseg" role="group" aria-label="Darstellung"><button class="${f.v === "A" ? "on" : ""}" data-a="fk2v" data-v="A">Streifen je Thermostat</button><button class="${f.v === "B" ? "on" : ""}" data-a="fk2v" data-v="B">Säulen gesamt</button></span></div>${fig}</div>
      <div class="v2box"><h3>Alle Thermostate im Zeitraum</h3><div class="fk2scroll"><table class="fk2t"><thead><tr><th>Thermostat</th><th>Urteil</th><th class="n">Sollwerte angekommen</th><th class="n">Raumtemperatur übermittelt</th><th class="n">Langsamste Übernahme</th><th class="n">Funk weg</th><th class="n">Zuletzt gehört</th></tr></thead><tbody>${trs}</tbody></table></div>
        <details class="fk2help"><summary>Was bedeuten die Spalten?</summary><dl>
          <dt>Urteil</dt><dd>Gut, auffällig oder Problem. Auffällig: ein Sollwert kam zu spät, das Gerät war 3× oder öfter weg, oder weniger als 80 % der Raumtemperaturen kamen an (ab 5 gesendeten). Problem: ein Sollwert kam nie an oder hängt gerade.</dd>
          <dt>Sollwerte angekommen</dt><dd>HomeRhythm schickt bei jedem Planwechsel eine Solltemperatur oder einen Modus. Gezählt wird, wie viele das Thermostat rechtzeitig übernommen hat (Zigbee 5 Min., FRITZ!DECT 20 Min.).</dd>
          <dt>Raumtemperatur übermittelt</dt><dd>Nur bei Räumen, in denen HomeRhythm die Temperatur des Raumsensors an das Thermostat schickt („Thermostat direkt“). Anteil, den das Thermostat bestätigt hat. Fehlt einmal einer, regelt das Thermostat kurz mit dem eigenen Fühler – meist harmlos.</dd>
          <dt>Langsamste Übernahme</dt><dd>Wie lange der langsamste Sollwert im Zeitraum bis zum Thermostat gebraucht hat.</dd>
          <dt>Funk weg</dt><dd>Wie oft Home Assistant das Gerät als „nicht erreichbar“ führte, und wie lange zusammen. Umbauten im Zeitraum zählen mit.</dd>
          <dt>Zuletzt gehört</dt><dd>Letzte Meldung des Geräts. Batterie-Thermostate melden sich oft nur alle 10–60 Minuten.</dd>
          <dt>nichts gesendet</dt><dd>Im Zeitraum gab es für dieses Thermostat keinen Planwechsel – also nichts zu messen. Kein Fehler.</dd>
        </dl><p class="hint">Gezählt wird nur, was HomeRhythm selbst sendet. Stunden werden 30 Tage aufbewahrt, einzelne Ereignisse 7 Tage.</p></details></div>
      ${detail}
      <div class="v2box"><h3>Marken</h3><p class="hint">Eine Marke ist ein benannter Zeitpunkt, z. B. „Stick gewechselt“. In der Grafik steht dort eine blaue Linie, „seit Marke“ zeigt nur die Zeit danach. Es wird nichts gelöscht. Die neueste Marke setzt auch die 24-h-Wertung für das gelbe Zeichen neu an.</p>
        <div class="frow">${mk || `<span class="hint">Noch keine Marke.</span>`}</div><div style="margin-top:8px">${addForm}</div>${legacy}</div>
    </div>`;
  },
  async _fk2Click(a, v) {
    const f = this._fk2();
    switch (a) {
      case "fk2r": f.r = v; if (v === "own" && !f.from) { const [x, y] = this._fk2Span(); f.from = x; f.to = y; } this._fk2Load(true); this._render(); return true;
      case "fk2v": f.v = v; this._setPref("fk2View", v); this._render(); return true;
      case "fk2sel": f.sel = v; this._render(); return true;
      case "fk2mark": f.r = "mark"; f.mark = v; this._fk2Load(true); this._render(); return true;
      case "fk2add": f.add = true; f.name = ""; f.merr = ""; f.at0 = null; this._render(); return true;
      case "fk2cancel": f.add = false; this._render(); return true;
      case "fk2save": {
        const inp = this.shadowRoot.querySelector('[data-a="fk2name"]'), atI = this.shadowRoot.querySelector('[data-a="fk2at"]');
        if (inp) f.name = inp.value;
        if (atI && !isNaN(Date.parse(atI.value))) f.at0 = Date.parse(atI.value);
        const name = (f.name || "").trim();
        if (!name) { f.merr = "Bitte einen Namen eingeben."; this._render(); return true; }
        try {
          const r = await this._ws({ type: "home_rhythm/radio/mark", do: "add", name, at: f.at0 ? new Date(f.at0).toISOString() : null });
          f.add = false; f.merr = ""; f.r = "mark"; f.mark = r.mark && r.mark.id;
          if (f.data) f.data.marks = r.marks || f.data.marks;
        } catch (e) { f.merr = (e && e.message) || "Speichern fehlgeschlagen"; }
        this._fk2Load(true); this._render(); return true;
      }
      case "fk2del": {
        const m = this._fk2Marks().find((x) => x.id === v);
        if (!m || !confirm(`Marke „${m.name}“ löschen? Die Zählung bleibt erhalten.`)) return true;
        try { const r = await this._ws({ type: "home_rhythm/radio/mark", do: "delete", mark: v }); if (f.data) f.data.marks = r.marks || []; } catch (e) { alert((e && e.message) || e); }
        if (f.mark === v) { f.mark = null; }
        this._fk2Load(true); this._render(); return true;
      }
      default: return false;
    }
  },
  _fk2Change(a, t) {
    const f = this._fk2();
    if (a === "fk2from" || a === "fk2to") {
      const x = Date.parse(t.value);
      if (!isNaN(x)) { f[a === "fk2from" ? "from" : "to"] = x; if (!f.to || !f.from || f.to > f.from) { this._fk2Load(true); this._render(); } }
      return true;
    }
    if (a === "fk2name") { f.name = t.value; return true; }
    if (a === "fk2at") { const x = Date.parse(t.value); f.at0 = isNaN(x) ? null : x; return true; }
    return false;
  },

  // ---------------------------------------------------------------- Klicks
  /** true = erledigt. Wird von _onClick der Karte zuerst gefragt, wenn UI v2 aktiv ist. */
  async _v2Click(a, v, t, e) {
    if (this._uiVersion() === "v3" && await this._v3Click(a, v, t, e)) return true;  // 0.12.0
    const st = this._v2State();
    if (String(a).startsWith("fk2")) return this._fk2Click(a, v);  // 0.12.5 Funk
    switch (a) {
      case "v2tab": if ((v !== "rooms" && !this._v2Leave()) || (v !== "flows" && !this._v2FLeave())) return true; if (v === "flows") st.flow = null; st.tab = v; st.mel = false; this._render(); return true;
      case "v2flow":
        if (e && e.target && e.target.closest("input, label.fsw")) return true;  // Schalter an der Kachel
        st.imp = false;
        if (this._fedit && this._fedit.v2 && st.flow !== v && !this._v2FLeave()) return true;
        st.tab = "flows"; st.flow = v; st.fsaveErr = ""; this._render(); return true;
      case "v2flows": if (!this._v2FLeave()) return true; st.flow = null; this._render(); return true;
      case "v2fctl": if (e) e.stopPropagation(); this._qOpenFlow(v); return true;
      case "v2ftab": st.ftab = v; this._render(); return true;
      case "v2forder": st.forder = !st.forder; this._render(); return true;
      case "v2fundo": this._fedit = null; st.fsaveErr = ""; if (st.flow === "__new") st.flow = null; this._render(); return true;
      case "v2fsave": this._v2SaveFlow(); return true;
      case "v2stab": st.stab = v; this._render(); return true;
      case "hzday": { const [k, on] = v.split(":"); this._hzSave({ [k]: on === "1" }); return true; }  // 0.15.0
      case "hzfold": this._setPref(v, !this._pref(v, true)); this._render(); return true;
      case "hzview": this._setPref("v3HzView", v); this._render(); return true;
      case "v2setup": if (!this._v2Leave() || !this._v2FLeave()) return true; st.tab = "setup"; st.stab = v; st.mel = false; this._render(); return true;
      case "v2sdev": st.sdev = v; this._render(); return true;
      case "v2eundo": st.edraft = null; st.esaveErr = ""; this._render(); return true;
      case "v2esave": this._v2EnergySave(); return true;
      case "edit": if (st.tab !== "setup") return false; st.tab = "rooms"; st.room = v; this._render(); return true;  // Raum aus der Einrichtung → Raum-Seite
      case "v2side": this._setPref(`v2Side_${v}`, !this._v2SideOpen(v)); this._render(); return true;
      case "v2tf": this._setPref("v2TF", v); this._render(); return true;
      case "v2done": this._setPref("v2Done", !this._pref("v2Done", true)); this._render(); return true;
      case "v2modes": st.modes = !st.modes; this._render(); return true;
      case "v2prev":
        st.prev = !st.prev;
        if (!st.prev) { this._tlDate = null; this._tlMin = null; this._assume = {}; }  // zuklappen = zurück auf jetzt
        this._render(); return true;
      case "v2mel": st.mel = !st.mel; this._render(); return true;
      case "v2hf": st.hf = v; this._render(); return true;
      case "v2hart": {  // 0.11.4: Art-Filter im Haus (mehrere wählbar, „Alles“ leert)
        const cur = new Set(this._pref("v2HArt", []));
        if (!v) cur.clear(); else if (cur.has(v)) cur.delete(v); else cur.add(v);
        this._setPref("v2HArt", [...cur]); this._render(); return true;
      }
      case "v2lay": st.lay = v; this._setPref("v2Lay", v); this._render(); return true;
      case "v2fold": if (st.fold.has(v)) st.fold.delete(v); else st.fold.add(v); this._setPref("v2Fold", [...st.fold]); this._render(); return true;
      case "v2room":
        if (this._editor && this._editor.v2 && this._editor.room.id !== v && !this._v2Leave()) return true;
        st.tab = "rooms"; st.room = v; st.mel = false; st.ev = null; this._render(); return true;
      case "v2flow": st.tab = "flows"; st.flow = v; st.mel = false; this._render(); return true;
      case "ctl": e.stopPropagation(); this._qOpenRoom(v); return true;
      case "v2rtab": st.rtab = v; st.ev = null; this._render(); return true;
      case "v2bdays": this._setPref("v2BandDays", Number(v)); this._render(); return true;  // 0.10.2
      case "add": if (!this._admin) return true; this._v2NewRoomStart(v); return true;  // 0.10.2: neuer Raum als Seite statt Fenster
      case "v2newsave": this._v2NewRoomSave(); return true;
      case "v2newcancel": this._editor = null; st.newRoom = false; st.saveErr = ""; this._render(); return true;
      case "v2seg": st.ev = { room: st.room, seg: true, i: Number(v) }; this._render(); return true;
      case "v2ev": st.ev = { room: st.room, seg: false, i: Number(v) }; this._render(); return true;
      case "v2lvl": case "v2sel": case "v2gap": case "v2segdel": case "v2linked": case "v2undo": case "v2save": return this._v2PlanClick(a, v);
      // 0.11.0: Aus Automationen übernehmen
      case "v2imp": this._v2HaiOpen(v); return true;
      case "v2impsw": if (e) e.stopPropagation(); this._v2Hai().confirm = v; this._v2HaiOpen(v); return true;  // 0.11.2: Bestätigung im Assistenten
      case "v2impclose": st.imp = false; this._render(); return true;
      case "v2hairead": this._v2HaiLoad(true); return true;
      case "v2haisel": this._v2Hai().sel = v || null; this._v2Hai().confirm = null; this._render(); return true;
      case "v2hailater": this._v2Hai().later = !this._v2Hai().later; this._render(); return true;
      case "v2haiconf": this._v2Hai().confirm = v || null; this._render(); return true;
      case "v2haiact": { const d = t.dataset.d; if (!["create", "adopt", "switch", "switch_group", "back", "remove", "later", "no", "new", "ok_seen"].includes(d)) return true;
        if (d === "new") this._v2Hai().sel = v;
        this._v2HaiCall({ type: "home_rhythm/ha_import/act", pid: v, do: d }); return true; }
      case "v2haichoose": this._v2HaiCall({ type: "home_rhythm/ha_import/choose", key: v, choice: Number(t.dataset.d) }); return true;
      case "v2haiauto": this._v2HaiCall({ type: "home_rhythm/ha_import/automation", aid: v, on: t.dataset.d === "1" }); return true;
      case "v2hainext": { const h = this._v2Hai(), d = h.data, i = d.proposals.findIndex((p) => p.pid === h.sel);
        h.sel = (d.proposals.slice(i + 1).concat(d.proposals).find((p) => ["neu", "have"].includes(p.st)) || {}).pid || h.sel; this._render(); return true; }
      case "v2haf": this._setPref("v2HA", !this._pref("v2HA", true)); this._render(); return true;
      default: return false;
    }
  },

  // ================================================================ 0.12.0: UI v3 – Liste wie UI v1, Bearbeiten-Modus, Einrichtung wie UI v2
  // Entwurf „Eine Oberfläche (UI v3), Entwurf 4“. Nutzt die Bausteine aus v1 (Kopf, Zeitleiste „Heute“, Woche, Verlauf, Bedien-Fenster)
  // und die Editoren aus v2 (Plan, Regeln, Geräte, Klima, Mehr; Ablauf Wann · Geräte · Mehr) – keine zweite Logik.
  _v3State() {
    if (!this._v3s) this._v3s = { tab: ["house", "setup"].includes((this._config || {}).view) ? this._config.view : "house", open: new Set(), edit: null, vopen: false };  // 0.14.0: Start-Reiter aus der Karte
    return this._v3s;
  },
  _v3Html(shared) {
    const s3 = this._v3State(), st = this._v2State(), narrow = this.clientWidth && this.clientWidth < 620;
    if ((this._editor && this._editor.v2 && this._editor.isNew && st.newRoom) || (this._fedit && this._fedit.v2 && this._fedit.isNew)) s3.tab = "house";
    const tabs = [["house", "Haus"], ...(this._admin ? [["setup", "Einrichtung"]] : [])];
    if (!tabs.some(([k]) => k === s3.tab)) s3.tab = "house";
    const top = `<div class="v2"><div class="vtop"><div class="title">${shared.WORDMARK}${this._admin ? `<button class="gear" data-a="nav" data-v="/config/integrations/integration/home_rhythm" title="HomeRhythm in Home Assistant konfigurieren">⚙️</button>` : ""}</div>
      ${this._uiSwitchHtml("vseg ui")}<div class="vtabs">${tabs.map(([k, l]) => `<button data-a="v3tab" data-v="${k}" class="${s3.tab === k ? "on" : ""}">${l}</button>`).join("")}</div></div></div>`;
    let body;
    if (s3.tab === "setup") body = `<div class="v2 ${narrow ? "narrow" : ""}">${this._v2Setup(narrow)}</div>`;
    else if (st.imp && this._admin) body = `<div class="v2 ${narrow ? "narrow" : ""}">${this._v2Imp(narrow)}</div>`;
    else body = `${this._reqBanner()}${this._headerHtml()}<div class="ovgrid ${this._v3SideOpen() ? "" : "col"}"><div class="ovleft" id="ovleft">${this._v3List()}</div><div class="ovright" id="ovright">${this._v3Right()}</div></div>`;
    return `<style>${CSS}${CSS3}</style><div class="v3 ${narrow ? "narrow" : ""}">${top}${body}</div>`;
  },

  /** 0.12.4: rechte Spalte „Heute“ – zuklappbar wie in UI v2 (je Gerät gemerkt), Inhalt unverändert aus UI v3. */
  _v3SideOpen() { return this._pref("v3Side", true) !== false; },
  _v3Right() {
    const today = this._data.now.slice(0, 10), day = this._tlDay();
    const title = day === today ? "Heute" : new Date(day + "T12:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
    if (this._v3SideOpen()) return `<div class="v3side"><button class="v3sx" data-a="v3side" aria-expanded="true" title="${esc(title)} ausblenden – mehr Platz für die Liste" aria-label="${esc(title)} ausblenden">›</button>${this._timelineHtml()}</div>`;
    // Eingeklappt: schmale Leiste mit der Zahl der noch offenen Schaltungen (wenn die Zeitleiste schon geladen ist)
    const tl = this._tlCache && this._tlCache[this._tlKey()];
    const n = tl && !tl.error ? tl.events.filter((e) => !e.guard && (!tl.today || e.minute > tl.now || e.running)).length : null;
    if (!tl) this._loadTimeline(this._tlKey());
    return `<div class="v3sidec"><button class="v3sideb" data-a="v3side" aria-expanded="false" title="${esc(title)} einblenden">‹ ${esc(title)}${n === null ? "" : ` (${n})`}</button></div>`;
  },

  /** Gas als kleiner Knopf in der Ansicht-Zeile („🔥 Gas 3,4 m³“) – antippen öffnet das Fenster mit allen Werten. Nicht in der Vorschau. */
  _v3GasChip() {
    if (!this._atNow()) return "";
    const e = this._data.energy || {}, gas = this._v2Gas();
    if (!(gas && gas.hasData)) return e.gas && e.gas.heating && e.gas.heating.problem ? `<button class="v3tog" data-a="v3gas" title="${esc(e.gas.heating.problem)}">🔥 Gas ⚠</button>` : "";
    return `<button class="v3tog" data-a="v3gas" title="Gasverbrauch – antippen für Einzelheiten">🔥 Gas ${num(gas.today)} m³</button>`;
  },
  _v3GasDlg() {
    const e = this._data.energy || {}, gas = this._v2Gas();
    let body;
    if (!(gas && gas.hasData)) body = `<div class="vhint">${esc((e.gas && e.gas.heating && e.gas.heating.problem) || "Noch keine Werte. Gas-Sensor unter Einrichtung → Energie & Gas wählen.")}</div>`;
    else {
      const eur = gas.today * gas.f * (e.gas_ct || 0) / 100, mx = Math.max(0.1, ...gas.bars.map((b) => b.m3)), mid = new Date(this._data.now); mid.setHours(0, 0, 0, 0);
      const ht = this._v2HeatToday ? this._v2HeatToday() : null, total = ht ? Object.values(ht).reduce((a, b) => a + b, 0) : 0;
      const share = ht && total ? this._data.rooms.filter((r) => ht[r.id]).sort((a, b) => ht[b.id] - ht[a.id]).map((r) => `<div class="v3gr"><span>${esc(r.name)}</span><span class="v3gbar"><i style="width:${ht[r.id] / total * 100}%"></i></span><b>≈ ${num(gas.today * ht[r.id] / total)} m³</b><small>${num(ht[r.id] / total * 100, 0)} %</small></div>`).join("") : "";
      const rng = this._pref("v3GasR", "2d");
      const chips = `<div class="v3rng">${[["2d", "gestern + heute"], ["7d", "7 Tage"], ["30d", "30 Tage"], ["12m", "12 Monate"]].map(([k, n]) => `<button class="chip ${rng === k ? "on" : ""}" data-a="v3gasr" data-v="${k}">${n}</button>`).join("")}</div>`;
      if (rng !== "2d") body = chips + this._v3GasLongHtml(rng, gas.f, e.gas_ct);
      else body = chips + `<div class="facts2"><div><small>heute</small><b>${num(gas.today)} m³</b><span>≈ ${num(gas.today * gas.f, 0)} kWh${e.gas_ct ? ` · ${num(eur, 2)} €` : ""}</span></div>
          <div><small>gestern</small><b>${num(gas.yest)} m³</b></div>${gas.wToday != null ? `<div><small>Warmwasser heute</small><b>${num(gas.wToday)} m³</b></div>` : ""}
          ${e.heat_cost_gas != null ? `<div title="Gaspreis ÷ Wirkungsgrad der Therme"><small>Wärme aus Gas</small><b>≈ ${num(e.heat_cost_gas)} ct/kWh</b></div>` : ""}</div>
        <h3>Gestern bis jetzt <small class="vhint">je 2 Stunden</small></h3>
        <div class="gbars">${gas.bars.map((b) => `<i title="${esc(hm(new Date(b.t).toISOString()))}: ${num(b.m3, 2)} m³" style="height:${Math.max(2, b.m3 / mx * 100)}%;${b.t >= mid.getTime() ? "" : "opacity:.5"}"></i>`).join("")}</div>
        <div class="gax"><span>gestern 0:00</span><span>heute 0:00</span><span>jetzt</span></div>
        ${share ? `<h3>Anteil je Raum heute <small class="vhint">nach Heizzeit der Ventile – grobe Schätzung</small></h3>${share}` : ""}`;
      void 0;
    }
    return `<div class="v3"><div class="v3dlgbg" data-a="v3gasx"><div class="v2 v3dlg" role="dialog" aria-modal="true" aria-label="Gasverbrauch"><div class="v3dh"><b>🔥 Gasverbrauch</b><span class="sp"></span><button class="v3x" data-a="v3gasx" aria-label="Schließen">✕</button></div><div class="v3db">${body}</div></div></div></div>`;
  },
  /** Längerer Vergleich (7 / 30 Tage je Tag, 12 Monate je Monat) aus der HA-Langzeit-Statistik, mit dem Zeitraum davor bzw. dem Vorjahr. */
  _v3GasLong(rng) {
    const s3 = this._v3State(), g = ((this._data.energy || {}).gas) || {}, h = g.heating;
    if (!h || h.problem) return null;
    const c = (s3.gasL = s3.gasL || {})[rng];
    if (c && (c.loading || Date.now() - c.at < 600000)) return c.v || null;
    s3.gasL[rng] = { ...(c || {}), loading: true };
    const now = new Date(this._data.now), t0 = new Date(now); t0.setHours(0, 0, 0, 0);
    let start, period;
    if (rng === "12m") { start = new Date(t0.getFullYear(), t0.getMonth() - 23, 1); period = "month"; }
    else { const n = rng === "30d" ? 30 : 7; start = new Date(t0); start.setDate(start.getDate() - (2 * n - 1)); period = "day"; }
    this._ws({ type: "recorder/statistics_during_period", start_time: start.toISOString(), end_time: now.toISOString(), statistic_ids: [h.entity_id], period, types: ["change"] })
      .then((res) => {
        const rows = ((res || {})[h.entity_id] || []).map((x) => ({ t: typeof x.start === "number" ? x.start : Date.parse(x.start), m3: Math.max(0, Number(x.change) || 0) }));
        // Lücken (keine Statistik) als 0 auffüllen, damit „davor“ und „jetzt“ gleich lang sind
        const keys = [], d = new Date(start);
        while (d <= now) { keys.push(d.getTime()); if (period === "month") d.setMonth(d.getMonth() + 1); else d.setDate(d.getDate() + 1); }
        const by = new Map(rows.map((r) => [new Date(r.t).setHours(0, 0, 0, 0), r.m3]));
        const vals = keys.map((k) => ({ t: k, m3: by.get(new Date(k).setHours(0, 0, 0, 0)) || 0 }));
        s3.gasL[rng] = { v: { vals, period, half: vals.length / 2 }, at: Date.now() };
        this._v3GasSync();
      }, () => { s3.gasL[rng] = { v: { error: true }, at: Date.now() }; this._v3GasSync(); });
    return null;
  },
  _v3GasLongHtml(rng, f, ct) {
    const L = this._v3GasLong(rng);
    if (!L) return `<div class="vhint" style="margin:10px 0">Lade …</div>`;
    if (L.error) return `<div class="vhint" style="margin:10px 0">Statistik konnte nicht geladen werden.</div>`;
    const n = Math.floor(L.vals.length / 2), cur = L.vals.slice(-n), prev = L.vals.slice(-2 * n, -n);
    const sum = (a) => a.reduce((x, y) => x + y.m3, 0), sc = sum(cur), sp = sum(prev);
    const diff = sp > 0 ? (sc - sp) / sp * 100 : null, mx = Math.max(0.1, ...cur.map((x) => x.m3), ...prev.map((x) => x.m3));
    const lbl = (t) => L.period === "month" ? new Date(t).toLocaleDateString("de-DE", { month: "short" }) : new Date(t).toLocaleDateString("de-DE", n > 7 ? { day: "numeric", month: "numeric" } : { weekday: "short" });
    const what = rng === "12m" ? ["letzte 12 Monate", "12 Monate davor"] : [`letzte ${n} Tage`, `${n} Tage davor`];
    const bars = cur.map((x, i) => `<span class="v3lb" title="${esc(lbl(x.t))}: ${num(x.m3, 1)} m³${prev[i] ? ` · davor ${num(prev[i].m3, 1)} m³` : ""}"><i class="pv" style="height:${prev[i] ? Math.max(1, prev[i].m3 / mx * 100) : 0}%"></i><i style="height:${Math.max(1, x.m3 / mx * 100)}%"></i></span>`).join("");
    const step = Math.max(1, Math.ceil(n / 8));
    return `<div class="facts2"><div><small>${what[0]}</small><b>${num(sc, 0)} m³</b><span>≈ ${num(sc * f, 0)} kWh${ct ? ` · ${num(sc * f * ct / 100, 0)} €` : ""}</span></div>
        <div><small>${what[1]}</small><b>${num(sp, 0)} m³</b></div>
        ${diff != null ? `<div><small>Vergleich</small><b style="color:${diff > 0 ? "var(--v2err)" : "var(--v2ok)"}">${diff > 0 ? "+" : ""}${num(diff, 0)} %</b></div>` : ""}
        <div><small>Ø je ${L.period === "month" ? "Monat" : "Tag"}</small><b>${num(sc / Math.max(1, n), 1)} m³</b></div></div>
      <h3>${L.period === "month" ? "Je Monat" : "Je Tag"} <small class="vhint">orange = jetzt · grau = ${rng === "12m" ? "Vorjahr" : "Zeitraum davor"}</small></h3>
      <div class="v3lbars">${bars}</div>
      <div class="v3lax">${cur.map((x, i) => `<span>${i % step === 0 || i === n - 1 ? esc(lbl(x.t)) : ""}</span>`).join("")}</div>
      <div class="vhint">Aus der Langzeit-Statistik von Home Assistant${L.period === "month" ? "" : " · heute zählt bis jetzt"}.</div>`;
  },
  /** Gas-Fenster als eigenes <dialog> (Top Layer, wie die Bedien-Fenster) – Inhalt da = offen. */
  _v3GasSync() {
    const host = this.shadowRoot && this.shadowRoot.getElementById("gdlg");
    if (!host) return;
    const html = this._v3State().gas ? this._v3GasDlg() : "";
    if (host.innerHTML !== html) host.innerHTML = html;
  },

  /** Arten wie im Haus von UI v2 (Heizung · Arten der Abläufe · Reaktionen). */
  _v3Arts() { return this._v2HArts(); },
  _v3Groups() {
    const g = this._pref("v3G", ["type", "floor", "none"]);
    return [0, 1, 2].map((i) => ["none", "type", "floor", "art"].includes(g[i]) ? g[i] : "none");
  },

  /** Liste links: Räume und Abläufe zum gewählten Zeitpunkt (wie die Übersicht in UI v1), gruppiert in bis zu 3 Ebenen. */
  _v3List() {
    this._dayCache = this._dayCache || {};
    const key = this._dayKey(), ds = this._dayCache[key] || this._dayLast;
    if (!this._dayCache[key]) this._loadDay(key);
    if (!ds) return `<div class="tile"><div class="hint" style="padding:14px">Lade …</div></div>`;
    if (ds.error) return `<div class="tile"><div class="err" style="padding:14px">${esc(ds.error)}</div></div>`;
    if (this._dayCache[key]) this._dayLast = ds;
    const at = this._atFromDay(ds, this._selMin()), stale = !this._dayCache[key];
    const d = this._data, s3 = this._v3State(), st = this._v2State(), atNow = this._atNow(), meta = (d.flows || {}).meta || {};
    const live = Object.fromEntries(d.rooms.map((r) => [r.id, r])), items = Object.fromEntries(((d.flows && d.flows.items) || []).map((x) => [x.id, x]));
    const areaFloor = Object.fromEntries(d.areas.map((a) => [a.id, a.floor_id])), floorName = Object.fromEntries(d.floors.map((f) => [f.id, f.name]));
    const floorOrder = [...d.floors].sort((a, b) => (b.level ?? 0) - (a.level ?? 0)).map((f) => f.name).concat(["mehrere Etagen", "ohne Etage"]);
    const arts = this._v3Arts(), artName = Object.fromEntries(arts), selArt = new Set(this._pref("v3Art", []).filter((k) => artName[k]));
    // 0.12.4: „aktiv“ = läuft nach Plan (nicht pausiert/ruhend), „heizt / an“ = Gerätezustand; alte Werte umdeuten
    const stf = ({ act: "now", nopause: "run" })[this._pref("v3St", "all")] || this._pref("v3St", "all");
    // Einträge
    const list = [];
    for (const r of at.rooms || []) {
      const lr = live[r.id] || {};
      const fl = floorName[areaFloor[r.area_id || lr.area_id]] || "ohne Etage";
      const warm = !r.paused && r.hvac !== "off" && (atNow ? (lr.climate || {}).hvac_action === "heating" : r.level !== "absenkung" && r.level !== "nacht");
      list.push({ k: "r:" + r.id, t: "room", id: r.id, r, lr, art: "heat", floor: fl, act: warm, hand: !!(atNow && lr.manual), msg: !!this._v2RoomTag(lr) && lr.enabled !== false, paused: !!r.paused });
    }
    const atFlows = Object.fromEntries((at.flows || []).map((f) => [f.id, f]));
    for (const it of (d.flows && d.flows.items) || []) {
      const f = atFlows[it.id] || null;
      const fls = [...new Set((it.resolved || []).map((x) => floorName[areaFloor[x.area_id]] || null))];
      const fl = !fls.length || fls.every((x) => !x) ? "ohne Etage" : fls.length === 1 ? fls[0] : "mehrere Etagen";
      const stName = f && f.state, act = !!f && f.enabled && ["open", "on", "pos"].includes(stName);
      const bad = this._v2FBad(it) || (this._v2FTag(it) || [])[0] === "r";
      list.push({ k: "f:" + it.id, t: "flow", id: it.id, f, it, art: it.type === "react" ? "react" : it.kind, floor: fl, act, hand: !!(atNow && it.hand), msg: !!bad, paused: !it.enabled || (f && !f.state && it.type === "plan") });
    }
    const shown = list.filter((x) => (!selArt.size || selArt.has(x.art)) && (stf === "all" || (stf === "run" && !x.paused) || (stf === "now" && x.act) || (stf === "hand" && x.hand) || (stf === "msg" && x.msg)));
    // Gruppen
    const G = this._v3Groups().filter((g, i, a) => g !== "none" && a.indexOf(g) === i);
    const keyOf = (x, g) => g === "type" ? (x.t === "room" ? "Räume" : "Abläufe") : g === "floor" ? x.floor : g === "art" ? (artName[x.art] || x.art) : "";
    const ordOf = (g) => g === "type" ? ["Räume", "Abläufe"] : g === "floor" ? floorOrder : arts.map((a) => a[1]);
    const sumOf = (xs) => {
      const rs = xs.filter((x) => x.t === "room"), fs = xs.filter((x) => x.t === "flow");
      return [rs.length ? `${rs.length} ${rs.length === 1 ? "Raum" : "Räume"} · ${rs.filter((x) => x.act).length} ${atNow ? "heizen" : "warm"}` : "", fs.length ? `${fs.length} ${fs.length === 1 ? "Ablauf" : "Abläufe"}${fs.some((x) => x.act) ? ` · ${fs.filter((x) => x.act).length} offen/an` : ""}` : ""].filter(Boolean).join(" · ");
    };
    const fold = new Set(this._pref("v3Fold", []));
    const rowsHtml = (xs) => `<div class="tile list">${xs.map((x) => this._v3Row(x, at, meta)).join("")}</div>`;
    const walk = (xs, depth, path) => {
      if (depth >= G.length) return rowsHtml(xs);
      const g = G[depth], ord = ordOf(g), m = new Map();
      for (const x of xs) { const k = keyOf(x, g); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
      return [...m.entries()].sort((a, b) => (ord.indexOf(a[0]) + 1 || 99) - (ord.indexOf(b[0]) + 1 || 99)).map(([k, ys]) => {
        const fk = `${path}/${k}`, closed = fold.has(fk);
        return `<div class="ovgrp v3l${depth}"><button class="ovgh" data-a="v3fold" data-v="${esc(fk)}" aria-expanded="${!closed}"><b>${closed ? "▸" : "▾"} ${esc(depth === 0 ? k.toUpperCase() : k)}</b><small>${esc(sumOf(ys))}</small></button>${closed ? "" : walk(ys, depth + 1, fk)}</div>`;
      }).join("");
    };
    // Ansicht ▾ (eingeklappt: Zusammenfassung + Schnellfilter)
    const gName = { none: "keine", type: "Räume / Abläufe", floor: "Etage", art: "Art" }, stName = { all: "alle", run: "aktiv", now: atNow ? "heizt / an jetzt" : "heizt / an dann", hand: "von Hand", msg: "mit Meldung" };
    const artPills = (cls) => `<button class="${cls} ${selArt.size ? "" : "on"}" data-a="v3art" data-v="">Alles</button>` + arts.map(([k, l]) => `<button class="${cls} ${selArt.has(k) ? "on" : ""}" data-a="v3art" data-v="${k}">${esc(l)}</button>`).join("");
    const bar = `<div class="v3bar"><button class="v3tog" data-a="v3view" aria-expanded="${s3.vopen}">⚙ Ansicht ${s3.vopen ? "▴" : "▾"}</button>${this._v3GasChip()}
      <span class="v3sum">Gruppen: <b>${esc(G.map((g) => gName[g]).join(" › ") || "keine")}</b> · <b>${esc(stName[stf] || "alle")}</b></span><span class="sp"></span>${s3.vopen ? "" : artPills("chip")}</div>
      ${s3.vopen ? `<div class="v3panel"><div><span class="v3l">Gruppieren</span>${this._v3Groups().map((g, i) => `<label>${i + 1}. Ebene <select data-a="v3g" data-v="${i}">${Object.entries(gName).map(([k, n]) => `<option value="${k}" ${g === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}</div>
        <div><span class="v3l">Art</span>${artPills("chip")}</div>
        <div><span class="v3l">Zustand</span>${Object.entries(stName).map(([k, n]) => `<button class="chip ${stf === k ? "on" : ""}" data-a="v3st" data-v="${k}">${esc(n)}</button>`).join("")}</div>
        <div><span class="v3l">Tagesband</span><button class="chip ${this._pref("v3BandR", false) ? "on" : ""}" data-a="v3band" data-v="r">bei Räumen</button><button class="chip ${this._pref("v3BandF", true) ? "on" : ""}" data-a="v3band" data-v="f">bei Abläufen</button></div>
        <div class="hint">Wird auf diesem Gerät gemerkt.</div></div>` : ""}`;
    // Neu anlegen (Bearbeiten-Modus oben)
    let fresh = "";
    if (this._editor && this._editor.v2 && this._editor.isNew && st.newRoom) fresh = `<div class="v2 v3edit v3new">${this._v2NewRoom(false)}</div>`;
    else if (this._fedit && this._fedit.v2 && this._fedit.isNew) fresh = this._v3FlowEdit(null);
    const adds = this._admin ? `<div class="v3adds"><button class="btn sm" data-a="add">+ Raum</button><button class="btn sm" data-a="fnew">+ Ablauf</button>${(d.ha_import || {}).open ? `<button class="btn sm" data-a="v2imp" data-v="">📥 Aus HA übernehmen · ${Number(d.ha_import.open) || 0} offen</button>` : ""}</div>` : "";
    this._v3GasSync();
    return `<div class="${stale ? "stale" : ""}">${bar}${fresh}${shown.length ? walk(shown, 0, "") : `<div class="hint" style="padding:12px">Nichts für diesen Filter.</div>`}${adds}</div>`;
  },

  /** Eine Zeile (Raum oder Ablauf) wie in der Übersicht von UI v1 – mit Etikett aus UI v2; darunter aufgeklappt bzw. Bearbeiten. */
  _v3Row(x, at, meta) {
    const s3 = this._v3State(), atNow = this._atNow(), open = s3.open.has(x.k), editing = s3.edit === x.k;
    const d = this._data, ds = (this._dayCache || {})[this._dayKey()] || this._dayLast;  // 0.14.1: Tagesband bei Räumen
    const COLORS = (this._v2Shared || {}).COLORS || {};
    if (x.t === "room") {
      const win = atNow && x.lr && x.lr.window_state && x.lr.window_state.active;  // 0.13.0: Fenster offen → Heizung aus (statt Plan anzeigen)
      const r = win ? { ...x.r, hvac: "off", reason: this._winText(x.lr), next_at: null, level_name: "Fenster" } : x.r, lr = x.lr, off = r.hvac === "off", tag = this._v2RoomTag(lr);
      let ico, icoT;
      if (atNow) [ico, icoT] = this._icon(lr);
      else [ico, icoT] = r.manual ? ["✋", "Hand-Änderung"] : off ? ["⏻", "aus"] : r.level === "nacht" || r.level === "absenkung" ? ["💤", r.level_name || r.level] : ["🔥", "warm"];
      const next = r.next_at ? ` · bis ${r.next_at.slice(0, 10) !== at.date ? "morgen " : ""}${r.next_at.slice(11, 16)}, dann ${r.next_level_name || ""}${r.next_temp != null ? ` ${num(r.next_temp)} °C` : ""}` : "";
      const why = r.paused ? "pausiert – HomeRhythm steuert nicht" : atNow && lr.manual ? `✋ von Hand bis ${hmDay(lr.manual.until, d.now)}` : `${r.reason || ""}${next}`;
      const lvl = off ? "aus" : r.level;
      const hl = s3.hl && s3.hl.has(x.k) ? "v3hl" : "";
    const row = `<div class="ovr2 v3r ${hl} ${r.paused ? "off" : ""} ${open ? "open" : ""}" data-a="v3open" data-v="${esc(x.k)}">
        <button class="ico icob" data-a="qroom" data-v="${esc(r.id)}" title="${esc(icoT)} – antippen: bedienen">${ico}</button>
        <span class="nm"><span class="v3nm">${esc(r.name)}${tag && !(win && tag[0] === "win") ? ` <span class="tag ${tag[0]}" title="${esc(tag[2] || "")}">${esc(tag[1])}</span>` : ""}</span></span>
        <span class="num">${atNow ? num((lr.climate || {}).current_temperature) + " °" : "–"}<small>Ist</small></span>
        <span class="num">${r.paused ? "–" : off ? "aus" : num(r.temperature) + " °"}<small>Soll</small></span>
        <span class="why">${r.paused ? "" : `<span class="lvl" style="background:${win ? "#1f6fa3" : COLORS[lvl] || "#888"}">${esc(win ? "🪟 Fenster" : off ? "aus" : r.level_name || r.level)}</span>`}<span class="txt">${esc(why)}</span>${this._pref("v3BandR", false) ? this._v3RoomStrip(ds, r.id, this._selMin()) : ""}</span>
        <span class="chev">${open ? "⌃" : "›"}</span></div>`;
      return row + (editing ? this._v3RoomEdit(lr) : open ? this._v3RoomExp(lr) : "");
    }
    const it = x.it, f = x.f, n = (it.resolved || []).length, plan = it.type === "plan";
    const unit = it.kind === "cover" ? (n === 1 ? "Rollladen" : "Rollläden") : (n === 1 ? "Gerät" : "Geräte");
    const tag = this._v2FTag(it);
    const hold = atNow && it.hold ? ` · ✋ bis ${hm(it.hold)}` : atNow && it.hand ? ` · ✋ ${it.hand.src || "von Hand"}` : "";
    // 0.13.2: Ist | Soll wie bei der Heizung – Ist = echter Zustand der Geräte, Soll = was der Plan jetzt will
    const z = this._v3FlowIst(it, f, atNow, x.paused);
    const why = !plan ? (this._v2FWhy(it) || "") : !it.enabled ? "pausiert" : (f && f.why) || (x.paused ? "ruht" : "");
    // 0.15.2: Grund direkt in der Zeile, auch zugeklappt (Vorrang vor „von Hand“: das Gerät hat nur nicht reagiert)
    const err = atNow && (this._v2FBad(it) || this._v2FRetry(it)) ? it.log[0] : null;
    const lead = err ? `<span class="v3dv ${err.kind === "bad" ? "er" : "rt"} v3why" title="${esc(err.text)}">${esc(hm(err.at))} · ${esc(err.text)}</span>` : z.dev ? `<span class="v3dv ${z.src}">${z.src === "a" ? "🤖 Automation" : "✋ von Hand"}${z.since ? ` seit ${esc(hm(z.since))}` : ""}</span>`
      : z.bad ? `<span class="v3dv er">⚠ ${z.bad} nicht erreichbar</span>` : esc(why);
    const nxt = plan ? (f && f.next ? `nächster: ${minHm(f.next.minute)} → ${f.next.text}` : x.paused ? "" : "nächster: –") : (() => { const l = this._v2FLast(it); return l ? `zuletzt ${hm(l.at)} ${l.sym}` : ""; })();
    const hl = s3.hl && s3.hl.has(x.k) ? "v3hl" : "";
    const row = `<div class="ovr2 fl v3f v3r ${hl} ${x.paused ? "off" : ""} ${open ? "open" : ""}" data-a="v3open" data-v="${esc(x.k)}">
      ${this._v3FlowIco(it, z)}
      <span class="nm"><span class="v3nm">${esc(it.name)}${tag && tag[0] !== "ok" ? ` <span class="tag ${tag[0]}">${esc(tag[1])}</span>` : ""}</span><small>${plan ? `${n} ${unit}` : "Reaktion"}${esc(hold)}</small></span>
      <span class="num ${z.dev ? "v3ist-" + z.src : ""}">${esc(z.ist)}<small>Ist</small></span>
      <span class="num">${esc(z.soll)}<small>Soll</small></span>
      <span class="fx2"><small>${lead}${lead && nxt ? " · " : ""}${esc(nxt)}</small>${plan && f && f.enabled && this._pref("v3BandF", true) ? this._v3Strip(f.strip) : ""}</span>
      <span class="chev">${open ? "⌃" : "›"}</span></div>`;
    return row + (editing ? this._v3FlowEdit(it) : open ? this._v3FlowExp(it, z) : "");
  },
  /** 0.13.2: echter Zustand eines Ablaufs (nur „jetzt“) und Abweichung vom Plan.
   *  Herkunft der Abweichung aus dem HA-Kontext der letzten Änderung: parent_id = Automation/Skript (🤖), sonst von Hand (✋). */
  _v3FlowIst(it, f, atNow, paused) {
    const plan = it.type === "plan", cover = it.kind === "cover", hs = (this._hass && this._hass.states) || {};
    const SN = { on: "an", off: "aus", open: "offen", closed: "zu", pos: "Position" };
    const want = plan && !paused && f && f.enabled ? f.state : null;
    const soll = want ? SN[want] || want : "–";
    if (!plan) return { ist: it.run ? "läuft" : "wartet", soll, on: 0, n: 0, bad: 0, dev: false, cover };
    if (!atNow) return { ist: "–", soll, on: 0, n: 0, bad: 0, dev: false, cover };
    const norm = (st) => st === "opening" ? "open" : st === "closing" ? "closed" : st;
    const devs = (it.resolved || []).map((x) => {
      const h = hs[x.entity_id];
      const st = norm(h ? h.state : x.state);
      const pos = h ? h.attributes.current_position : x.position;
      const ok = !["unavailable", "unknown", undefined, null].includes(st);
      const on = cover ? ok && st !== "closed" : st === "on";
      return { st, ok, on, pos, ctx: h && h.context, at: h && h.last_changed };
    });
    const ok = devs.filter((d) => d.ok), on = ok.filter((d) => d.on).length, bad = devs.length - ok.length, n = devs.length;
    let ist;
    if (!ok.length) ist = n ? "⚠" : "–";
    else if (cover && on === ok.length && !bad) {
      const ps = [...new Set(ok.map((d) => d.pos))];
      ist = ps.length === 1 && ps[0] != null && ps[0] > 0 && ps[0] < 100 ? `${ps[0]} %` : "offen";
    } else if (!on) ist = cover ? "zu" : "aus";
    else if (on === ok.length && !bad) ist = "an";
    else ist = `${on}/${n} ${cover ? "offen" : "an"}`;
    // Abweichung nur bei eindeutigem Soll (an/aus/offen/zu); „Position“ wird nicht gewertet
    const wantOn = want === "on" || want === "open", wantOff = want === "off" || want === "closed";
    const diff = ok.filter((d) => (wantOn && !d.on) || (wantOff && d.on));
    let src = "h", since = null;
    if (diff.length) {
      const last = diff.reduce((a, b) => (String(b.at || "") > String(a.at || "") ? b : a));
      src = last.ctx && last.ctx.parent_id ? "a" : "h";
      since = last.at || null;
    }
    return { ist, soll, on, n: ok.length, bad, dev: diff.length > 0, src, since, cover, want };
  },
  /** 0.13.2: Symbol vorne – eigenes Symbol bleibt; grau = aus, Ring = an/offen (Anteil), ✋/🤖 = weicht vom Plan ab, ⚠️ = nicht erreichbar. */
  _v3FlowIco(it, z) {
    const frac = z.n ? z.on / z.n : 0, col = z.cover ? "#f0c36d" : "#f5a623";
    const ring = z.on ? `<span class="v3ring" style="background:conic-gradient(${col} ${(frac * 360).toFixed(0)}deg,var(--divider-color,#d5d9de) 0)"></span>` : "";
    const err = (z.n || z.bad) && (this._v2FBad(it) || this._v2FRetry(it)) ? it.log[0] : null;  // 0.15.2: nicht reagiert ≠ von Hand
    const bdg = err ? (err.kind === "bad" ? "⚠️" : "↻") : z.dev ? (z.src === "a" ? "🤖" : "✋") : z.bad ? "⚠️" : "";
    const t = err ? err.text : z.dev ? (z.src === "a" ? "Automation hat abweichend geschaltet" : "von Hand abweichend geschaltet") : z.bad ? `${z.bad} nicht erreichbar` : z.on ? "an / offen" : "aus";
    return `<button class="ico icob v3fi ${z.on || it.type !== "plan" ? "" : "isoff"}" data-a="qflow" data-v="${esc(it.id)}" title="${esc(t)} – antippen: Geräte von Hand schalten">${ring}<span class="v3em">${esc(it.icon || "⏱")}</span>${bdg ? `<span class="v3bdg">${bdg}</span>` : ""}</button>`;
  },
  _v3Strip(strip) {
    if (!strip || !strip.length) return "";
    const SC = { on: "#f5a623", off: "#d5d9de", open: "#f0c36d", closed: "#2a3a7a", pos: "#7fa7d9" }, stops = [];
    let i = 0;
    while (i < strip.length) { let j = i; while (j < strip.length && strip[j] === strip[i]) j++; stops.push(`${strip[i] ? SC[strip[i]] || "#bbb" : "#eceef1"} ${(i / strip.length * 100).toFixed(2)}% ${(j / strip.length * 100).toFixed(2)}%`); i = j; }
    return `<span class="mbar" style="background:linear-gradient(to right, ${stops.join(", ")})"><i style="left:${(this._selMin() / 1440 * 100).toFixed(2)}%"></i></span>`;
  },

  /** Aufgeklappter Raum: Woche, Verlauf, Heute anders, Hinweise, Knöpfe. */
  _v3RoomExp(room) {
    const m = room.manual;
    return `<div class="v3exp">
      ${this._foreignHtml(room)}${this._stuckHtml(room)}${this._v2TipsHtml ? this._v2TipsHtml(room) : ""}
      ${this._todayHtml(room)}
      ${this._hzFold("v3HzPlan", "Heizplan", this._hzSum(room), `<div class="hzseg">${[["plan", "Wochenplan"], ["next", "Nächste 7 Tage"]].map(([k, n]) => `<button class="seg big ${this._pref("v3HzView", "plan") === k ? "on" : ""}" aria-pressed="${this._pref("v3HzView", "plan") === k}" data-a="hzview" data-v="${k}">${n}</button>`).join("")}</div><div id="hz-${esc(room.id)}">${this._hzBody(room)}</div>`)}
      ${this._hzFold("v3HzHist", "Verlauf", `jetzt ${num((room.climate || {}).current_temperature)} °`, `<div class="hzseg">${[[24, "24 h"], [72, "3 Tage"], [168, "7 Tage"]].map(([h, n]) => `<button class="seg big ${this._histHours === h ? "on" : ""}" data-a="histh" data-v="${h}">${n}</button>`).join("")}</div>
      <div class="hist" data-room="${esc(room.id)}"></div>`)}
      ${(() => {  // Gas-Anteil des Raums (wie Raum-Seite UI v2)
        const sh = this._atNow() && this._v2GasShare ? this._v2GasShare(room) : null;
        return sh ? `<div class="hint" style="margin-top:6px" title="Haus-Gas heute, verteilt nach der Heizzeit aller Räume – grobe Schätzung">Gas heute ≈ <b>${num(sh.m3)} m³</b> (≈ ${num(sh.m3 * sh.f, 0)} kWh · ${num(sh.pct, 0)} % des Hauses)</div>` : "";
      })()}
      <div class="actions"><button class="btn" data-a="qroom" data-v="${esc(room.id)}">🎛 Bedienen</button>
        ${m ? `<button class="btn" data-a="clear" data-v="${esc(room.id)}">Zurück zum Plan</button>` : ""}
        ${this._admin ? `<button class="btn pri" data-a="v3edit" data-v="r:${esc(room.id)}">✎ Bearbeiten</button>` : ""}
        <span class="sp"></span>${(room.climates || []).map((t) => `<button class="btn" data-a="more" data-v="${esc(t.entity_id)}">${(room.climates || []).length > 1 ? esc(t.name) : "Thermostat"} ⤴</button>`).join("")}</div></div>`;
  },
  /** Aufgeklappter Ablauf: Woche, letzte Einträge, Knöpfe; seit 0.13.1 auch Schalter aktiv/pausiert bzw. „Übernehmen …“ (nur Admin). */
  _v3FlowExp(it, z) {
    const plan = it.type === "plan", SC = { on: "#f5a623", off: "#d5d9de", open: "#f0c36d", closed: "#2a3a7a", pos: "#7fa7d9" };
    const lbl = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], today = (new Date(this._data.now).getDay() + 6) % 7;  // Woche ab Montag
    const week = plan && (it.week || []).length ? `<div class="v3wk">${it.week.map((strip, i) => {
      const stops = []; let a = 0;
      while (a < strip.length) { let b = a; while (b < strip.length && strip[b] === strip[a]) b++; stops.push(`${strip[a] ? SC[strip[a]] || "#bbb" : "#eceef1"} ${(a / strip.length * 100).toFixed(2)}% ${(b / strip.length * 100).toFixed(2)}%`); a = b; }
      return `<span class="${i === today ? "td" : ""}" title="${esc((it.day_labels || [])[i] || "")}">${esc(lbl[i])}</span><span class="wb" style="background:linear-gradient(to right, ${stops.join(", ")})"></span>`;
    }).join("")}</div><div class="v3ax"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>` : it.wait ? `<div class="hint">${esc(it.wait)}</div>` : "";
    const log = (it.log || []).slice(0, 3).map((l) => `<div class="hint ${l.kind === "bad" ? "lbad" : ""}">${this._v2LogSym(l)} ${esc(new Date(l.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" }))} · ${esc(l.text)}</div>`).join("");
    // 0.13.2: Geräte mit echtem Zustand; Hinweis bei Abweichung (wie bei der Heizung)
    const hs = (this._hass && this._hass.states) || {}, SNM = { on: "an", off: "aus", open: "offen", closed: "zu", opening: "öffnet", closing: "schließt", unavailable: "nicht erreichbar", unknown: "unbekannt" };
    const devs = plan && this._atNow() ? `<div class="v3devs">${(it.resolved || []).map((x) => { const h = hs[x.entity_id], st = h ? h.state : x.state, p = h ? h.attributes.current_position : x.position;
      return `<button class="v3dev" data-a="more" data-v="${esc(x.entity_id)}"><span class="dot" style="background:${SC[st === "opening" ? "open" : st === "closing" ? "closed" : st] || "#c62828"}"></span>${esc(x.name)} · ${esc(SNM[st] || st)}${it.kind === "cover" && p != null && p > 0 && p < 100 ? ` ${esc(p)} %` : ""}</button>`; }).join("")}</div>` : "";
    const dvh = z && z.dev && !this._v2FBad(it) && !this._v2FRetry(it) ? `<div class="v3dvbox ${z.src}">${z.src === "a" ? "🤖" : "✋"} ${z.since ? `Seit ${esc(hm(z.since))} ` : ""}${z.src === "a" ? "durch eine Automation" : "von Hand"} <b>${esc(z.ist)}</b> – nach Plan wäre jetzt <b>${esc(z.soll)}</b>. ${it.next ? `Beim nächsten Schaltpunkt (${esc(hm(it.next.at))}) schaltet der Plan wie gewohnt.` : "Der Plan schaltet erst beim nächsten Schaltpunkt wieder."}</div>` : "";
    return `<div class="v3exp">${devs}${dvh}${plan ? `<div class="hint" style="margin-bottom:6px">${esc(it.cond_text ? `gilt nur wenn ${it.cond_text}` : "")}</div>` : `<div class="hint">${esc((it.trigger_texts || []).join(" · "))}</div>`}${week}${log}
      <div class="actions"><button class="btn" data-a="qflow" data-v="${esc(it.id)}">🎛 Bedienen</button>${plan ? `<button class="btn" data-a="fapply" data-v="${esc(it.id)}">Jetzt wie geplant</button>` : ""}
        ${this._admin ? `<span class="v3fsw">${this._v2FSwitch(it)}</span>` : ""}
        ${this._admin ? `<button class="btn pri" data-a="v3edit" data-v="f:${esc(it.id)}">✎ Bearbeiten</button>` : ""}</div></div>`;
  },

  /** Bearbeiten-Modus Raum: blaue Leiste, Reiter aus UI v2 (Plan · Regeln · Geräte · Klima · Mehr). */
  _v3RoomEdit(r) {
    const st = this._v2State();
    st.room = r.id;
    const ac = (r.ac_entities || []).length > 0, tabs = [["plan", "Plan"], ["rules", "Regeln"], ["dev", "Geräte"], ...(ac ? [["ac", "Klima"]] : []), ["more", "Mehr"]];
    if (!tabs.some(([k]) => k === st.rtab)) st.rtab = "plan";
    this._v2Ed(r);
    const dirty = this._v2Dirty(), err = st.saveErr || (this._editor && this._editor.error) || "";
    return `<div class="v2 v3edit"><div class="v3ebar">✎ <b>Bearbeiten: ${esc(r.name)}</b><span class="sp"></span>${dirty ? `<span class="v3dirty">● geändert</span>` : ""}${err ? `<span class="v3err">${esc(err)}</span>` : ""}
        <button class="v3eb" data-a="v3cancel">Abbrechen</button><button class="v3eb pri" data-a="v3save" ${dirty ? "" : "disabled"}>Speichern</button></div>
      <div class="rtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-a="v2rtab" data-v="${k}" class="${st.rtab === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="v3ebody">${st.rtab === "plan" ? this._v2Plan(r) : this._v2RoomTab(r, st.rtab)}</div></div>`;
  },
  /** Bearbeiten-Modus Ablauf (it = null: neuer Ablauf aus der Vorlage). */
  _v3FlowEdit(it) {
    const st = this._v2State(), isNew = !it;
    const ed = isNew ? this._fedit : this._v2FEd(it), f = ed.flow, plan = f.type === "plan";
    st.flow = isNew ? "__new" : it.id;
    const tabs = [["when", plan ? "Wann" : "Auslöser & Schritte"], ...(plan ? [["dev", "Geräte"]] : []), ["more", "Mehr"]];
    if (!tabs.some(([k]) => k === st.ftab)) st.ftab = "when";
    const dirty = this._v2FDirty(), err = st.fsaveErr || ed.error || "";
    return `<div class="v2 v3edit ${isNew ? "v3new" : ""}"><div class="v3ebar">${isNew ? "＋" : "✎"} <b>${isNew ? `Neu: ${esc(f.name || (plan ? "Zeitplan" : "Reaktion"))}` : `Bearbeiten: ${esc(it.name)}`}</b><span class="sp"></span>${dirty && !isNew ? `<span class="v3dirty">● geändert</span>` : ""}${err ? `<span class="v3err">${esc(err)}</span>` : ""}
        <button class="v3eb" data-a="v3cancel">Abbrechen</button><button class="v3eb pri" data-a="v3save" ${dirty ? "" : "disabled"}>${isNew ? "Anlegen" : "Speichern"}</button></div>
      <div class="rtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-a="v2ftab" data-v="${k}" class="${st.ftab === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="v3ebody">${this._datalists()}${this._v2FTab(it, f, st.ftab, true)}</div></div>`;
  },

  /** Klicks in UI v3 – vor den Klicks von UI v2 und v1. true = erledigt. */
  async _v3Click(a, v, t, e) {
    const s3 = this._v3State(), st = this._v2State();
    const leave = () => this._v2Leave() && this._v2FLeave();
    const startEdit = (k) => {
      if (s3.edit && s3.edit !== k && !leave()) return;
      s3.edit = k; s3.open.add(k); s3.tab = "house"; st.imp = false;
      const [t2, id] = [k.slice(0, 1), k.slice(2)];
      if (t2 === "r") { st.room = id; st.rtab = st.rtab || "plan"; st.sel = null; st.saveErr = ""; }
      else { st.flow = id; st.ftab = "when"; st.fsaveErr = ""; }
      this._render();
    };
    switch (a) {
      case "v3tab": if (v !== "house" && s3.edit && !leave()) return true; if (v !== "house") s3.edit = null; s3.tab = v; st.imp = false; this._render(); return true;
      case "v3open": {
        if (e && e.target && e.target.closest("button, input, select, label") && e.target.closest("button, input, select, label") !== t) return true;
        if (s3.edit === v) return true;
        if (s3.open.has(v)) s3.open.delete(v); else { s3.open.add(v); if (v.startsWith("r:")) this._loadPreview(v.slice(2)); }
        this._render(); return true;
      }
      case "v3edit": startEdit(v); return true;
      case "v3cancel": {
        if (this._fedit && this._fedit.v2 && this._fedit.isNew) { this._fedit = null; st.flow = null; st.fsaveErr = ""; this._render(); return true; }
        if (s3.edit && s3.edit.startsWith("f:")) { this._fedit = null; st.fsaveErr = ""; } else { this._editor = null; st.sel = null; st.saveErr = ""; }
        s3.edit = null; this._render(); return true;
      }
      case "v3save": {
        const isFlow = (this._fedit && this._fedit.v2 && this._fedit.isNew) || (s3.edit && s3.edit.startsWith("f:"));
        if (isFlow) {
          const wasNew = !!(this._fedit && this._fedit.isNew);
          await this._v2SaveFlow();
          if (!st.fsaveErr) { s3.edit = null; if (wasNew && st.flow) s3.open.add("f:" + st.flow); }
        } else {
          const r = this._data.rooms.find((q) => q.id === st.room);
          if (r) await this._v2SaveRoom(r);
          if (!st.saveErr) { s3.edit = null; this._previews = {}; this._nexts = {}; if (r) this._loadPreview(r.id); }
        }
        this._render(); return true;
      }
      case "v2newsave": await this._v2NewRoomSave(); if (!st.saveErr && st.room) { s3.open.add("r:" + st.room); this._loadPreview(st.room); } s3.tab = "house"; this._render(); return true;
      case "add": if (!this._admin) return true; s3.tab = "house"; s3.edit = null; this._v2NewRoomStart(v); return true;
      case "v2room": startEdit("r:" + v); return true;  // aus der Einrichtung: Raum im Haus bearbeiten
      case "v2flow": if (e && e.target && e.target.closest("input, label.fsw")) return true; startEdit("f:" + v); return true;
      case "edit": startEdit("r:" + v); return true;  // v1-Knopf „Zeiten bearbeiten“
      case "v3fold": { const set = new Set(this._pref("v3Fold", [])); if (set.has(v)) set.delete(v); else set.add(v); this._setPref("v3Fold", [...set]); this._render(); return true; }
      case "v3view": s3.vopen = !s3.vopen; this._render(); return true;
      case "v3tlgo": {  // 0.12.1: Eintrag in „Heute“ antippen → Raum/Ablauf in der Liste zeigen (ein Eintrag aufklappen, mehrere markieren)
        const keys = (v || "").split(",").filter(Boolean);
        if (!keys.length) return true;
        s3.tab = "house"; s3.hl = new Set(keys); s3.hlAt = Date.now();
        if (keys.length === 1 && !s3.open.has(keys[0])) { s3.open.add(keys[0]); if (keys[0].startsWith("r:")) this._loadPreview(keys[0].slice(2)); }
        this._render();
        const find = () => this.shadowRoot.querySelector(`.v3r[data-v="${keys[0].replace(/["\\]/g, "")}"]`);
        if (!find()) { this._setPref("v3Fold", []); this._render(); }  // in einer zugeklappten Gruppe → Gruppen aufklappen
        requestAnimationFrame(() => { const el = find(); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); });
        setTimeout(() => { if (s3.hlAt && Date.now() - s3.hlAt >= 2900) { s3.hl = null; this._render(); } }, 3000);
        return true;
      }
      case "v3gas": s3.gas = true; this._v3GasSync(); return true;
      case "v3gasr": this._setPref("v3GasR", v); this._v3GasSync(); return true;
      case "v3gasx": if (e && e.target && e.target.closest(".v3dlg") && !e.target.closest("button[data-a=v3gasx]")) return true; s3.gas = false; this._v3GasSync(); return true;
      case "v3art": { const cur = new Set(this._pref("v3Art", [])); if (!v) cur.clear(); else if (cur.has(v)) cur.delete(v); else cur.add(v); this._setPref("v3Art", [...cur]); this._render(); return true; }
      case "v3st": this._setPref("v3St", v); this._render(); return true;
      case "v3band": if (v === "r") this._setPref("v3BandR", !this._pref("v3BandR", false)); else this._setPref("v3BandF", !this._pref("v3BandF", true)); this._render(); return true;  // 0.14.1
      case "v3side": this._setPref("v3Side", !this._v3SideOpen()); this._render(); return true;
      case "v2impclose": st.imp = false; this._render(); return true;
      default: return false;
    }
  },
  _v3Change(a, t) {
    if (a === "v3g") { const g = this._v3Groups(); g[Number(t.dataset.v)] = t.value; this._setPref("v3G", g); this._render(); return true; }
    return false;
  },
};

/** Von home-rhythm-card.js aufgerufen: Methoden an die Karte hängen. */
export function install(Card, shared) {
  Card.__hrColors = shared.COLORS;
  for (const [k, fn] of Object.entries(M)) Card.prototype[k] = fn;
  Card.prototype._v2Shared = shared;
}
