/* 1618 Markets — trading calculators */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- tabs with #hash support ---------- */
  const tabs = $$(".tnav [role=tab]");
  const show = (id, focus) => {
    const btn = tabs.find(t => t.getAttribute("aria-controls") === id) || tabs[0];
    tabs.forEach(t => {
      const on = t === btn;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      $("#" + t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) btn.focus();
    const strip = btn.parentElement;  // keep the active tab visible in the mobile tab strip
    strip.scrollLeft = btn.offsetLeft - (strip.clientWidth - btn.offsetWidth) / 2;
  };
  const scrollToPanel = id => {
    const panel = $("#" + id), hdr = $(".hdr"), nav = $(".tnav");
    const offset = hdr.offsetHeight + (getComputedStyle(nav).position === "sticky" && matchMedia("(max-width: 900px)").matches ? nav.offsetHeight : 0) + 16;
    scrollTo({ top: panel.getBoundingClientRect().top + scrollY - offset });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { show(t.getAttribute("aria-controls")); history.replaceState(null, "", "#" + t.getAttribute("aria-controls")); });
    t.addEventListener("keydown", e => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!k) return; e.preventDefault();
      const n = tabs[(i + k + tabs.length) % tabs.length]; n.click(); n.focus();
    });
  });
  const fromHash = () => { const h = location.hash.slice(1); if (h && $("#" + CSS.escape(h) + "[role=tabpanel]")) { show(h); requestAnimationFrame(() => scrollToPanel(h)); } };
  addEventListener("hashchange", fromHash);
  fromHash();

  /* ---------- helpers ---------- */
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : NaN; };
  const dp = (...vals) => Math.min(5, Math.max(2, ...vals.map(v => (String(v).split(".")[1] || "").length)));
  const fmt = (n, d = 2) => Number.isFinite(n) ? n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—";
  const money = (n, cur, d = 2) => {
    if (!Number.isFinite(n)) return "—";
    const loc = cur === "INR" ? "en-IN" : "en-US";
    return (n < 0 ? "−" : "") + (cur === "INR" ? "₹" : "$") + Math.abs(n).toLocaleString(loc, { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const stat = (k, v, hl) => `<div class="stat${hl ? " stat--hl" : ""}"><span>${k}</span><b>${v}</b></div>`;
  const msg = (t, warn) => `<p class="msg${warn ? " msg--warn" : ""}">${t}</p>`;
  const values = form => {
    const o = {};
    $$("input, select", form).forEach(i => { o[i.name] = i.value; });
    $$(".seg", form).forEach(s => { o[s.dataset.name] = $("[aria-pressed=true]", s).dataset.v; });
    return o;
  };

  /* ---------- instrument presets for the position-size calculator ----------
     mult = US$ gained or lost per 1.00 price move for one lot / contract / unit */
  const PRESETS = {
    xau:    { mult: 100, step: 0.01,   unit: "lots",      entry: 4120,  stop: 4110 },
    gc:     { mult: 100, step: 1,      unit: "contracts", entry: 4130,  stop: 4118 },
    mgc:    { mult: 10,  step: 1,      unit: "contracts", entry: 4130,  stop: 4118 },
    nas:    { mult: 1,   step: 0.01,   unit: "lots",      entry: 25400, stop: 25340 },
    nq:     { mult: 20,  step: 1,      unit: "contracts", entry: 25420, stop: 25380 },
    mnq:    { mult: 2,   step: 1,      unit: "contracts", entry: 25420, stop: 25380 },
    crypto: { mult: 1,   step: 0.0001, unit: "units",     entry: 92000, stop: 89500 },
    custom: { mult: 1,   step: 0.01,   unit: "lots" }
  };

  /* ---------- calculators ---------- */
  const CALC = {
    position(v) {
      const acc = num(v.acc), risk = num(v.risk), e = num(v.entry), s = num(v.stop), mult = num(v.mult), step = num(v.step) > 0 ? num(v.step) : 1;
      const P = PRESETS[v.inst] || PRESETS.custom, unit = P.unit;
      if (!(acc > 0) || !(risk > 0) || !(e > 0) || !(s > 0) || !(mult > 0)) return msg("Enter account size, risk %, entry, stop and the $ value of a 1.00 move.");
      if (e === s) return msg("Stop-loss must be different from entry.", true);
      const d = dp(v.entry, v.stop), per = Math.abs(e - s), riskAmt = acc * risk / 100, perLot = per * mult;
      const sd = (String(step).split(".")[1] || "").length;
      const size = Math.floor(riskAmt / perLot / step + 1e-9) * step;
      const actual = size * perLot, notional = size * mult * e, long = s < e, lev = notional / acc;
      const sizeTxt = size.toLocaleString("en-US", { minimumFractionDigits: Math.min(sd, 4), maximumFractionDigits: Math.min(sd, 4) });
      let out = `<div class="stats">
        ${stat(unit[0].toUpperCase() + unit.slice(1), sizeTxt, true)}
        ${stat("Direction", long ? '<span class="up">Long</span>' : '<span class="down">Short</span>')}
        ${stat("Planned risk", money(riskAmt, "USD"))}
        ${stat("Actual risk", money(actual, "USD"))}
        ${stat("Stop distance", `${fmt(per, d)} <small class="muted">(${fmt(per / e * 100)}%)</small>`)}
        ${stat("Position value", `${money(notional, "USD", 0)}`)}
      </div>`;
      if (size <= 0) out += msg(`Even the smallest size (${step} ${step === 1 ? unit.replace(/s$/, "") : unit}) would risk ${money(step * perLot, "USD")}, more than your limit of ${money(riskAmt, "USD")}. Use a tighter stop, a micro contract, or skip the trade.`, true);
      else {
        out += msg(`If the stop at ${fmt(s, d)} is hit, you lose about ${money(actual, "USD")}, which is ${fmt(actual / acc * 100)}% of your account.`);
        if (lev > 1) out += msg(`Position value is ${fmt(lev, 1)}× your account, so this trade uses leverage. Check the margin your broker requires.`, true);
      }
      return out;
    },

    riskreward(v) {
      const e = num(v.entry), s = num(v.stop), t = num(v.target), w = num(v.win);
      if (![e, s, t].every(x => x > 0)) return msg("Enter entry, stop and target.");
      const long = s < e;
      if (e === s) return msg("Stop-loss must be different from entry.", true);
      if ((long && t <= e) || (!long && t >= e)) return msg(long ? "For a long trade the target must be above entry." : "For a short trade the target must be below entry.", true);
      const d = dp(v.entry, v.stop, v.target), risk = Math.abs(e - s), rew = Math.abs(t - e), rr = rew / risk, be = 1 / (1 + rr) * 100;
      const p = Math.min(100, Math.max(0, w)) / 100, ev = p * rr - (1 - p);
      return `<div class="stats">
        ${stat("Reward : risk", `1 : ${fmt(rr)}`, true)}
        ${stat("Breakeven win rate", `${fmt(be, 1)}%`)}
        ${stat("Risk", `${fmt(risk, d)} pts`)}
        ${stat("Reward", `${fmt(rew, d)} pts`)}
        ${stat("Direction", long ? '<span class="up">Long</span>' : '<span class="down">Short</span>')}
        ${stat("Expectancy", Number.isFinite(ev) ? `<span class="${ev >= 0 ? "up" : "down"}">${ev >= 0 ? "+" : "−"}${fmt(Math.abs(ev))}R</span>` : "—")}
      </div>` + (Number.isFinite(ev) ? msg(ev >= 0
        ? `At a ${fmt(p * 100, 0)}% win rate this setup earns about ${fmt(ev)}R per trade on average, before costs.`
        : `At a ${fmt(p * 100, 0)}% win rate this setup loses about ${fmt(Math.abs(ev))}R per trade on average. You'd need to win more than ${fmt(be, 1)}% of the time.`, ev < 0) : "");
    },

    fibonacci(v) {
      const H = num(v.high), L = num(v.low), up = v.dir === "up";
      if (!(H > 0) || !(L > 0)) return msg("Enter the swing high and swing low.");
      if (H <= L) return msg("Swing high must be above swing low.", true);
      const d = dp(v.high, v.low), R = H - L;
      const ret = [[0, "0%"], [.236, "23.6%"], [.382, "38.2%"], [.5, "50%"], [.618, "61.8%"], [.65, "65%"], [.786, "78.6%"], [1, "100%"]];
      const ext = [[1.272, "127.2%"], [1.618, "161.8%"], [2, "200%"], [2.618, "261.8%"]];
      const rp = r => up ? H - R * r : L + R * r, xp = x => up ? L + R * x : H - R * x;
      const rows = ret.map(([r, t]) => `<tr class="${r === .618 || r === .65 ? "hl" : ""}"><td>${t}</td><td>${fmt(rp(r), d)}</td><td>${fmt(Math.abs(rp(r) - (up ? H : L)), d)}</td></tr>`).join("");
      const xrows = [...ext].reverse().map(([x, t]) => `<tr class="${x === 1.618 ? "hl" : ""}"><td>${t}</td><td>${fmt(xp(x), d)}</td><td>${fmt(Math.abs(xp(x) - (up ? H : L)), d)}</td></tr>`).join("");
      return `<table class="tbl"><thead><tr><th>Extension</th><th>Price</th><th>From ${up ? "high" : "low"}</th></tr></thead><tbody>${xrows}</tbody></table>
        <table class="tbl"><thead><tr><th>Retracement</th><th>Price</th><th>From ${up ? "high" : "low"}</th></tr></thead><tbody>${rows}</tbody></table>
        ${msg(`Golden pocket (61.8–65%): <strong>${fmt(Math.min(rp(.618), rp(.65)), d)} – ${fmt(Math.max(rp(.618), rp(.65)), d)}</strong>. Range of the move: ${fmt(R, d)}.`)}`;
    },

    pivots(v) {
      const H = num(v.high), L = num(v.low), C = num(v.close);
      if (![H, L, C].every(x => x > 0)) return msg("Enter the previous high, low and close.");
      if (H < L) return msg("High must be above low.", true);
      if (C > H || C < L) return msg("Close should be between the high and the low.", true);
      const d = dp(v.high, v.low, v.close), R = H - L, P = (H + L + C) / 3;
      const cl = { R3: H + 2 * (P - L), R2: P + R, R1: 2 * P - L, P, S1: 2 * P - H, S2: P - R, S3: L - 2 * (H - P) };
      const fb = { R3: P + R, R2: P + .618 * R, R1: P + .382 * R, P, S1: P - .382 * R, S2: P - .618 * R, S3: P - R };
      const cm = { R4: C + R * 1.1 / 2, R3: C + R * 1.1 / 4, R2: C + R * 1.1 / 6, R1: C + R * 1.1 / 12, P: null, S1: C - R * 1.1 / 12, S2: C - R * 1.1 / 6, S3: C - R * 1.1 / 4, S4: C - R * 1.1 / 2 };
      const keys = ["R4", "R3", "R2", "R1", "P", "S1", "S2", "S3", "S4"];
      const cell = x => x == null ? '<span class="muted">—</span>' : fmt(x, d);
      return `<table class="tbl"><thead><tr><th>Level</th><th>Classic</th><th>Fibonacci</th><th>Camarilla</th></tr></thead><tbody>
        ${keys.map(k => `<tr class="${k === "P" ? "hl" : k[0] === "R" ? "r" : "s"}"><td>${k === "P" ? "Pivot" : k}</td><td>${cell(cl[k])}</td><td>${cell(fb[k])}</td><td>${cell(cm[k])}</td></tr>`).join("")}
      </tbody></table>${msg(`Previous range: ${fmt(R, d)} (${fmt(R / C * 100)}% of close). Close was ${C >= P ? "above" : "below"} the pivot, a ${C >= P ? "mildly bullish" : "mildly bearish"} lean for the next session.`)}`;
    },

    compounding(v) {
      const s = num(v.start), a = num(v.add) || 0, r = num(v.rate), n = Math.min(360, Math.floor(num(v.months))), c = v.cur;
      if (!(s >= 0) || !Number.isFinite(r) || !(n >= 1)) return msg("Enter starting capital, monthly return and number of months.");
      if (r <= -100) return msg("Monthly return must be above −100%.", true);
      const bal = [s]; let b = s;
      for (let i = 1; i <= n; i++) { b = b * (1 + r / 100) + a; bal.push(b); }
      const added = s + a * n, gain = b - added, max = Math.max(...bal) || 1;
      const step = Math.max(1, Math.ceil(n / 60));
      const bars = bal.filter((_, i) => i % step === 0 || i === n).map(x => `<i style="height:${Math.max(1.5, x / max * 100).toFixed(1)}%" title="${money(x, c, 0)}"></i>`).join("");
      const years = [];
      for (let m = 12; m <= n; m += 12) years.push(m);
      if (n % 12) years.push(n);
      const tbl = `<table class="tbl"><thead><tr><th>Month</th><th>Balance</th><th>Gain so far</th></tr></thead><tbody>${years.slice(0, 10).map(m => `<tr><td>${m}</td><td>${money(bal[m], c, 0)}</td><td>${money(bal[m] - (s + a * m), c, 0)}</td></tr>`).join("")}</tbody></table>`;
      return `<div class="stats">
        ${stat("Final balance", money(b, c, 0), true)}
        ${stat("Total gain", `<span class="${gain >= 0 ? "up" : "down"}">${money(gain, c, 0)}</span>`)}
        ${stat("You put in", money(added, c, 0))}
        ${stat("Annualised return", `${fmt((Math.pow(1 + r / 100, 12) - 1) * 100, 1)}%`)}
      </div><div class="bars" aria-hidden="true">${bars}</div>${tbl}` +
      (r > 5 ? msg("A monthly return above 5% compounds to more than 79% a year. Very few traders sustain that. Treat results like this with caution.", true) : "");
    },

    drawdown(v) {
      const l = num(v.loss), r = num(v.risk), k = Math.floor(num(v.streak));
      if (!(l >= 0 && l < 100) || !(r > 0 && r < 100) || !(k >= 1)) return msg("Enter a drawdown below 100%, a risk per trade and a number of losses.");
      const need = (1 / (1 - l / 100) - 1) * 100, dd = (1 - Math.pow(1 - r / 100, k)) * 100, back = (1 / (1 - dd / 100) - 1) * 100;
      const steps = [10, 20, 30, 40, 50, 60, 75, 90];
      return `<div class="stats">
        ${stat(`Gain needed after −${fmt(l, 0)}%`, `+${fmt(need, 1)}%`, true)}
        ${stat(`${k} losses at ${fmt(r, 1)}% risk`, `−${fmt(dd, 1)}%`)}
        ${stat("Gain to recover the streak", `+${fmt(back, 1)}%`)}
        ${stat(`Wins at 1:2 to recover`, `${Math.ceil(Math.log(1 / (1 - dd / 100)) / Math.log(1 + 2 * r / 100))}`)}
      </div>
      <table class="tbl"><thead><tr><th>Drawdown</th><th>Gain needed to recover</th></tr></thead><tbody>${steps.map(s => `<tr class="${s === 50 ? "hl" : ""}"><td>−${s}%</td><td>+${fmt((1 / (1 - s / 100) - 1) * 100, 1)}%</td></tr>`).join("")}</tbody></table>`;
    }
  };

  /* ---------- wire up ---------- */
  $$("form[data-calc]").forEach(form => {
    const name = form.dataset.calc, out = $(`[data-out="${name}"]`);
    out.setAttribute("aria-live", "polite");
    const run = () => { out.innerHTML = CALC[name](values(form)); };
    form.addEventListener("input", run);
    // instrument presets: fill contract value and step; replace example prices until the user types their own
    const inst = $("select[name=inst]", form);
    if (inst) {
      let edited = false;
      $$("input[name=entry], input[name=stop]", form).forEach(i => i.addEventListener("input", () => { edited = true; }));
      inst.addEventListener("change", () => {
        const P = PRESETS[inst.value]; if (!P) return;
        form.elements.mult.value = P.mult; form.elements.step.value = P.step;
        if (!edited && P.entry) { form.elements.entry.value = P.entry; form.elements.stop.value = P.stop; }
        run();
      });
    }
    // mark impossible inputs for assistive tech and styling
    form.addEventListener("input", e => { const i = e.target; if (i.matches("input[type=number]")) i.setAttribute("aria-invalid", String(i.value !== "" && !i.checkValidity())); });
    form.addEventListener("submit", e => e.preventDefault());
    $$(".seg", form).forEach(seg => $$("button", seg).forEach(b => b.addEventListener("click", () => {
      $$("button", seg).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      run();
    })));
    run();
  });
})();
