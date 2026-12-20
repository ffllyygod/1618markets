/* 1618 Markets — shared site script */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SITE = window.SITE || {};

  /* ---------------- Mobile menu ---------------- */
  const btn = $("#menuBtn"), mnav = $("#mnav");
  if (btn && mnav) {
    const set = open => {
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mnav.hidden = !open;
    };
    btn.addEventListener("click", () => set(mnav.hidden));
    $$("a", mnav).forEach(a => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", e => { if (e.key === "Escape" && !mnav.hidden) { set(false); btn.focus(); } });
    matchMedia("(min-width: 901px)").addEventListener("change", e => e.matches && set(false));
  }

  /* ---------------- Reveal on scroll ---------------- */
  const rio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); }
  }), { rootMargin: "0px 0px -6% 0px" });
  $$(".rv").forEach((el, i) => { el.style.transitionDelay = (el.dataset.d || 0) + "ms"; rio.observe(el); });

  /* ================================================================
     Market sessions — exact exchange hours in each exchange's own
     timezone, so daylight-saving shifts are handled automatically.
     Exchange holidays are not included.
     ================================================================ */
  const WEEKDAYS = [1, 2, 3, 4, 5];
  const NY = "America/New_York";
  // type "cme": CME Globex hours, Sunday 18:00 to Friday 17:00 New York time with a daily 17:00-18:00 break
  const MARKETS = [
    { id: "gold",   name: "Gold · XAU/USD",   sub: "Sun–Fri, 23h a day", tz: NY, type: "cme", color: "#D4AA5A", ring: true, list: true },
    { id: "ndx",    name: "Nasdaq 100",       sub: "US cash session",             tz: NY, open: "09:30", close: "16:00", days: WEEKDAYS, color: "#5FB3C9", ring: true, list: true },
    { id: "nq",     name: "Nasdaq futures",   sub: "NQ / MNQ, 23h a day",         tz: NY, type: "cme", color: "#3B7E98" },
    { id: "london", name: "London session",   sub: "Gold liquidity builds",       tz: "Europe/London", open: "08:00", close: "17:00", days: WEEKDAYS, color: "#A889C4", ring: true, list: true },
    { id: "ny",     name: "New York session", sub: "US data and the open",        tz: NY, open: "08:00", close: "17:00", days: WEEKDAYS, color: "#34C27A", ring: true, list: true },
    { id: "tokyo",  name: "Asian session",    sub: "Tokyo",                       tz: "Asia/Tokyo", open: "09:00", close: "18:00", days: WEEKDAYS, color: "#7C93B8" },
    { id: "crypto", name: "Crypto",           sub: "BTC, ETH and more, 24/7",     type: "always", color: "#E58A3C", list: true }
  ];
  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const TZ = userTz;                                   // everything is shown in the visitor's own time
  const tzLabel = (() => {
    if (TZ === "Asia/Kolkata" || TZ === "Asia/Calcutta") return "IST";
    const n = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "short" }).formatToParts(Date.now()).find(p => p.type === "timeZoneName");
    return n ? n.value : "local";
  })();

  const fmtCache = {};
  const partsIn = (ts, tz) => {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", weekday: "short"
    }));
    const o = {};
    f.formatToParts(new Date(ts)).forEach(p => { o[p.type] = p.value; });
    return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second,
             wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday) };
  };
  const offset = (ts, tz) => { const p = partsIn(ts, tz); return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ts / 1000) * 1000; };
  const zoned = (y, mo, d, hm, tz) => {           // wall time in tz -> UTC ms
    const [h, mi] = hm.split(":").map(Number);
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    let ts = guess - offset(guess, tz);
    return guess - offset(ts, tz);
  };
  const intervals = (m, now) => {                 // sessions from 2 days ago to 8 days ahead
    if (m.type === "always") return [[now - 864e5, now + 7 * 864e5]];
    const out = [];
    for (let k = -2; k <= 8; k++) {
      const p = partsIn(now + k * 864e5, m.tz);
      if (m.type === "cme") {
        if (p.wd > 4) continue;                       // sessions start Sunday to Thursday evening
        const n = new Date(Date.UTC(p.y, p.mo - 1, p.d + 1));
        out.push([zoned(p.y, p.mo, p.d, "18:00", m.tz), zoned(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate(), "17:00", m.tz)]);
        continue;
      }
      if (!m.days.includes(p.wd)) continue;
      out.push([zoned(p.y, p.mo, p.d, m.open, m.tz), zoned(p.y, p.mo, p.d, m.close, m.tz)]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  };
  const status = (m, now) => {
    const iv = intervals(m, now);
    const cur = iv.find(([a, b]) => now >= a && now < b);
    if (cur) return { open: true, next: cur[1], iv };
    const nx = iv.find(([a]) => a > now);
    return { open: false, next: nx ? nx[0] : null, iv };
  };
  const dur = ms => {
    const m = Math.max(0, Math.round(ms / 6e4));
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    return d ? `${d}d ${h}h` : h ? `${h}h ${String(mm).padStart(2, "0")}m` : `${mm}m`;
  };
  const hhmm = (ts, tz) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ts);
  const dayStart = now => { const p = partsIn(now, TZ); return zoned(p.y, p.mo, p.d, "00:00", TZ); };
  const todaySpans = (m, now) => {               // today's open spans, clipped to the visitor's day
    const d0 = dayStart(now);
    return status(m, now).iv.map(([a, b]) => [Math.max(a, d0), Math.min(b, d0 + 864e5)]).filter(([a, b]) => b > a);
  };
  const spanText = ([a, b], d0) => `${hhmm(a, TZ)}–${b >= d0 + 864e5 ? "24:00" : hhmm(b, TZ)}`;

  window.Sessions = { MARKETS, status, hhmm, dur, TZ };

  /* Home: ring clock + session list */
  const ring = $("#ring"), list = $("#sessionList"), nowEl = $("#clockNow");
  if (ring && list) {
    const NS = "http://www.w3.org/2000/svg";
    const C = 120, R0 = 86, GAP = 12;
    const ringMs = MARKETS.filter(m => m.ring);
    const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const pt = (r, frac) => { const a = frac * 2 * Math.PI - Math.PI / 2; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
    const arc = (r, f0, f1) => {
      const [x0, y0] = pt(r, f0), [x1, y1] = pt(r, f1);
      return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${f1 - f0 > .5 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    };
    // static: hour ticks + labels
    for (let h = 0; h < 24; h++) {
      const [x0, y0] = pt(R0 + 8, h / 24), [x1, y1] = pt(R0 + (h % 6 ? 11 : 14), h / 24);
      ring.append(el("line", { x1: x0, y1: y0, x2: x1, y2: y1, class: "tick" }));
      if (h % 6 === 0) { const [tx, ty] = pt(R0 + 25, h / 24); const t = el("text", { x: tx, y: ty + 3, "text-anchor": "middle" }); t.textContent = String(h).padStart(2, "0"); ring.append(t); }
    }
    ringMs.forEach((m, i) => ring.append(el("circle", { cx: C, cy: C, r: R0 - i * GAP, class: "track", "stroke-width": 7 })));
    const arcs = el("g", {}), hand = el("line", { class: "hand" }), dot = el("circle", { r: 3.5, fill: "#F2ECE0" });
    const center = el("text", { x: C, y: C + 6, "text-anchor": "middle", style: "font:500 24px var(--f-mono);fill:#F2ECE0" });
    const centerSub = el("text", { x: C, y: C + 24, "text-anchor": "middle" }); centerSub.textContent = tzLabel;
    ring.append(arcs, hand, dot, center, centerSub);

    const rowsHtml = MARKETS.filter(m => m.list).map(m => `
      <li class="ses" data-id="${m.id}">
        <i class="ses__dot" style="background:${m.color}"></i>
        <span class="ses__name">${m.name}<small>${m.sub}</small></span>
        <span class="ses__state"><b></b><small></small></span>
      </li>`).join("");
    list.innerHTML = rowsHtml;

    const tick = () => {
      const now = Date.now(), d0 = dayStart(now);
      arcs.replaceChildren();
      ringMs.forEach((m, i) => {
        const st = status(m, now);
        st.iv.forEach(([a, b]) => {
          const s = Math.max(a, d0), e = Math.min(b, d0 + 864e5);
          if (e <= s) return;
          arcs.append(el("path", { d: arc(R0 - i * GAP, (s - d0) / 864e5, (e - d0) / 864e5 - 1e-4), class: "arc", stroke: m.color, "stroke-width": 7, opacity: st.open ? 1 : .55 }));
        });
      });
      const f = (now - d0) / 864e5, [hx, hy] = pt(R0 + 6, f), [ix, iy] = pt(R0 - ringMs.length * GAP + 4, f);
      hand.setAttribute("x1", ix); hand.setAttribute("y1", iy); hand.setAttribute("x2", hx); hand.setAttribute("y2", hy);
      dot.setAttribute("cx", hx); dot.setAttribute("cy", hy);
      center.textContent = hhmm(now, TZ);
      MARKETS.forEach(m => {
        const row = list.querySelector(`[data-id="${m.id}"]`); if (!row) return;
        const st = status(m, now), b = $("b", row), sm = $("small", row.lastElementChild);
        row.lastElementChild.className = "ses__state " + (st.open ? "is-open" : "is-closed");
        b.textContent = st.open ? "Open" : "Closed";
        sm.textContent = m.type === "always" ? "never closes" : st.next ? (st.open ? "closes in " : "opens in ") + dur(st.next - now) : "";
      });
      if (nowEl) nowEl.innerHTML = `<b>${hhmm(now, TZ)}</b> ${tzLabel} · New York ${hhmm(now, NY)}`;
      const ov = $("#overlap");
      if (ov) {
        const L = todaySpans(MARKETS.find(m => m.id === "london"), now), N = todaySpans(MARKETS.find(m => m.id === "ny"), now);
        const both = L.flatMap(([a, b]) => N.map(([c, e]) => [Math.max(a, c), Math.min(b, e)])).filter(([a, b]) => b > a);
        ov.textContent = both.length ? `London–New York overlap today: ${both.map(x => spanText(x, d0)).join(", ")} ${tzLabel}.` : "No London–New York overlap today (weekend).";
      }
    };
    tick(); setInterval(tick, 15000);
  }

  /* Markets page: full session board */
  const board = $("#sessionBoard");
  if (board) {
    const th = $("#boardTz"); if (th) th.textContent = `Today, your time (${tzLabel})`;
    const tl2 = $("#boardTl"); if (tl2) tl2.textContent = `00:00 – 24:00 ${tzLabel}`;
    board.innerHTML = MARKETS.map(m => `
      <tr data-id="${m.id}">
        <td><span class="mkt-name"><i style="background:${m.color}"></i>${m.name}</span><small class="muted">${m.sub}</small></td>
        <td class="mono hrs"></td>
        <td class="mono loc"></td>
        <td class="st"></td>
        <td><div class="tl"></div></td>
      </tr>`).join("");
    const local = m => m.type === "always" ? "24/7" : m.type === "cme" ? "Sun–Fri\n18:00–17:00 NY" :
      `Mon–Fri\n${m.open}–${m.close} ${m.tz === NY ? "NY" : m.tz.split("/").pop()}`;
    const draw = () => {
      const now = Date.now(), d0 = dayStart(now);
      MARKETS.forEach(m => {
        const row = board.querySelector(`[data-id="${m.id}"]`), st = status(m, now), spans = todaySpans(m, now);
        $(".hrs", row).textContent = local(m);
        $(".loc", row).textContent = m.type === "always" ? "All day" : spans.length ? spans.map(x => spanText(x, d0)).join("\n") : "Closed today";
        $(".st", row).innerHTML = `<span class="pill ${st.open ? "pill--open" : "pill--closed"}">${st.open ? "Open" : "Closed"}</span>` +
          (m.type === "always" ? "" : st.next ? `<div class="mono muted st__next">${st.open ? "closes in" : "opens in"} ${dur(st.next - now)}</div>` : "");
        $(".tl", row).innerHTML = spans.map(([a, b]) =>
          `<span style="left:${((a - d0) / 864e5 * 100).toFixed(2)}%;width:${((b - a) / 864e5 * 100).toFixed(2)}%;background:${m.color}"></span>`
        ).join("") + `<b style="left:${((now - d0) / 864e5 * 100).toFixed(2)}%"></b>`;
      });
      const n = $("#boardNow"); if (n) n.textContent = `${hhmm(now, TZ)} ${tzLabel} · New York ${hhmm(now, NY)}`;
    };
    draw(); setInterval(draw, 15000);
  }

  /* ================================================================
     TradingView widgets (free embeds, live data), loaded when visible
     ================================================================ */
  const TV = "https://s3.tradingview.com/external-embedding/embed-widget-";
  const base = { colorTheme: "dark", isTransparent: true, locale: "en" };
  const WIDGETS = {
    ticker: () => ["ticker-tape", { ...base, displayMode: "adaptive", showSymbolLogo: true, symbols: [
      { proName: "OANDA:XAUUSD", title: "Gold" }, { proName: "FOREXCOM:NSXUSD", title: "Nasdaq 100" }, { proName: "BITSTAMP:BTCUSD", title: "Bitcoin" },
      { proName: "BITSTAMP:ETHUSD", title: "Ethereum" }, { proName: "COINBASE:SOLUSD", title: "Solana" }, { proName: "TVC:DXY", title: "Dollar index" },
      { proName: "TVC:US10Y", title: "US 10Y yield" }, { proName: "OANDA:XAGUSD", title: "Silver" }] }],
    overview: () => ["market-overview", { ...base, dateRange: "1D", showChart: true, width: "100%", height: "100%", showSymbolLogo: true, showFloatingTooltip: true,
      plotLineColorGrowing: "#D4AA5A", plotLineColorFalling: "#EF5B50", gridLineColor: "rgba(242,236,224,0.06)", scaleFontColor: "#A39D90",
      belowLineFillColorGrowing: "rgba(212,170,90,0.12)", belowLineFillColorFalling: "rgba(239,91,80,0.10)",
      belowLineFillColorGrowingBottom: "rgba(212,170,90,0)", belowLineFillColorFallingBottom: "rgba(239,91,80,0)", symbolActiveColor: "rgba(212,170,90,0.12)",
      tabs: [
        { title: "Gold", symbols: [{ s: "OANDA:XAUUSD", d: "Gold spot" }, { s: "TVC:DXY", d: "Dollar index" }, { s: "TVC:US10Y", d: "US 10Y yield" }, { s: "OANDA:XAGUSD", d: "Silver" }] },
        { title: "Nasdaq", symbols: [{ s: "FOREXCOM:NSXUSD", d: "Nasdaq 100" }, { s: "NASDAQ:NVDA", d: "Nvidia" }, { s: "NASDAQ:AAPL", d: "Apple" }, { s: "NASDAQ:MSFT", d: "Microsoft" }, { s: "NASDAQ:AMZN", d: "Amazon" }] },
        { title: "Crypto", symbols: [{ s: "BITSTAMP:BTCUSD", d: "Bitcoin" }, { s: "BITSTAMP:ETHUSD", d: "Ethereum" }, { s: "COINBASE:SOLUSD", d: "Solana" }, { s: "BITSTAMP:XRPUSD", d: "XRP" }] }
      ] }],
    chart: el => ["advanced-chart", { autosize: true, symbol: el.dataset.symbol || "OANDA:XAUUSD", interval: el.dataset.interval || "60", timezone: TZ,
      theme: "dark", style: "1", locale: "en", backgroundColor: "#111110", gridColor: "rgba(242,236,224,0.05)", allow_symbol_change: true,
      hide_side_toolbar: false, withdateranges: true, calendar: false, details: false, support_host: "https://www.tradingview.com" }],
    mini: el => ["mini-symbol-overview", { symbol: el.dataset.symbol, width: "100%", height: "100%", locale: "en", dateRange: "1M", colorTheme: "dark",
      isTransparent: true, autosize: true, largeChartUrl: "", chartOnly: false, noTimeScale: true,
      trendLineColor: "rgba(212,170,90,1)", underLineColor: "rgba(212,170,90,0.16)", underLineBottomColor: "rgba(212,170,90,0)" }],
    calendar: () => ["events", { ...base, width: "100%", height: "100%", importanceFilter: "0,1", countryFilter: "us,eu,gb,cn,jp" }],
    crypto: () => ["crypto-coins-heatmap", { dataSource: "Crypto", blockSize: "market_cap_calc", blockColor: "change", locale: "en", colorTheme: "dark",
      hasTopBar: false, isDataSetEnabled: false, isZoomEnabled: true, hasSymbolTooltip: true, isMonoSize: false, width: "100%", height: "100%" }],
    stocks: () => ["stock-heatmap", { dataSource: "NASDAQ100", blockSize: "market_cap_basic", blockColor: "change", grouping: "sector", locale: "en", colorTheme: "dark",
      hasTopBar: false, isDataSetEnabled: false, isZoomEnabled: true, hasSymbolTooltip: true, isMonoSize: false, width: "100%", height: "100%" }]
  };
  const mount = el => {
    const fn = WIDGETS[el.dataset.tv]; if (!fn) return;
    const [name, cfg] = fn(el);
    el.querySelector(".tradingview-widget-container")?.remove();
    const box = document.createElement("div");
    box.className = "tradingview-widget-container";
    box.style.height = "100%"; box.style.width = "100%";
    const inner = document.createElement("div");
    inner.className = "tradingview-widget-container__widget";
    inner.style.height = "100%";
    const s = document.createElement("script");
    s.src = TV + name + ".js"; s.async = true; s.textContent = JSON.stringify(cfg);
    box.append(inner, s);
    el.append(box);
  };
  window.mountTV = mount;
  const tio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { mount(e.target); tio.unobserve(e.target); }
  }), { rootMargin: "400px 0px" });
  $$("[data-tv]").forEach(el => tio.observe(el));

  /* Generic tabs: [data-tabs] with buttons [data-tab] controlling [data-panel] or a chart symbol */
  $$("[data-tabs]").forEach(group => {
    const btns = $$("button", group);
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.setAttribute("aria-selected", String(x === b)));
      const target = $(group.dataset.tabs);
      if (!target) return;
      if (b.dataset.symbol) { target.dataset.symbol = b.dataset.symbol; mount(target); }
      if (b.dataset.widget) { target.dataset.tv = b.dataset.widget; mount(target); }
    }));
    group.addEventListener("keydown", e => {
      const i = btns.indexOf(document.activeElement); if (i < 0) return;
      const n = e.key === "ArrowRight" ? (i + 1) % btns.length : e.key === "ArrowLeft" ? (i - 1 + btns.length) % btns.length : -1;
      if (n >= 0) { e.preventDefault(); btns[n].focus(); btns[n].click(); }
    });
  });

  /* ================================================================
     Home: illustrative Fibonacci retracement chart
     ================================================================ */
  const cv = $("#fibChart");
  if (cv) {
    const ctx = cv.getContext("2d");
    let seed = 1618;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const LOW = 100, HIGH = 140, RANGE = HIGH - LOW, N = 64, lowI = 9, highI = 34, entI = 50;
    const way = [[0, 112], [lowI, LOW + 1], [20, 121], [25, 117], [highI, HIGH - 1], [42, 128], [entI, 116.2], [56, 124], [63, 133]];
    const at = i => { for (let k = 0; k < way.length - 1; k++) { const [a, pa] = way[k], [b, pb] = way[k + 1]; if (i >= a && i <= b) { const t = (i - a) / (b - a); return pa + (pb - pa) * t * t * (3 - 2 * t); } } return way.at(-1)[1]; };
    const K = []; let prev = way[0][1];
    for (let i = 0; i < N; i++) {
      const c = at(i) + (rnd() - .5) * 2.4, o = prev;
      let h = Math.max(o, c) + rnd() * 1.4 + .2, l = Math.min(o, c) - rnd() * 1.4 - .2;
      if (i === lowI) l = LOW; else l = Math.max(l, LOW + .3);
      if (i === highI) h = HIGH; else h = Math.min(h, HIGH - .3);
      if (i === entI) l = Math.min(l, HIGH - RANGE * .63);
      K.push({ o, h, l, c }); prev = c;
    }
    const LV = [[0, "0"], [.236, "23.6%"], [.382, "38.2%"], [.5, "50%"], [.618, "61.8%"], [.786, "78.6%"], [1, "100%"]];
    let W, H, pad, cw, prog = reduced ? 1 : 0;
    const pMin = 96, pMax = 152;
    const y = p => pad.t + (pMax - p) / (pMax - pMin) * (H - pad.t - pad.b);
    const x = i => pad.l + cw * (i + .5);
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const shown = Math.max(1, Math.floor(N * Math.min(prog / .7, 1)));
      const la = Math.max(0, Math.min(1, (prog - .55) / .35));
      const small = W < 460;
      ctx.font = `500 ${small ? 9.5 : 10.5}px "Geist Mono", monospace`; ctx.textBaseline = "middle";
      // golden zone
      if (la) {
        const y1 = y(HIGH - RANGE * .618), y2 = y(HIGH - RANGE * .65), x0 = x(highI);
        ctx.fillStyle = `rgba(212,170,90,${.16 * la})`; ctx.fillRect(x0, y1, W - pad.r - x0, y2 - y1);
      }
      LV.forEach(([r, t]) => {
        const yy = Math.round(y(HIGH - RANGE * r)) + .5, key = r === .618;
        ctx.globalAlpha = la;
        ctx.strokeStyle = key ? "#D4AA5A" : "rgba(242,236,224,.14)"; ctx.setLineDash(key ? [] : [3, 4]); ctx.lineWidth = key ? 1.3 : 1;
        ctx.beginPath(); ctx.moveTo(x(lowI), yy); ctx.lineTo(W - pad.r, yy); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = key ? "#E8C77F" : "#6F6A60"; ctx.textAlign = "left"; ctx.fillText(t, W - pad.r + 8, yy);
        ctx.globalAlpha = 1;
      });
      if (la) {
        ctx.globalAlpha = la; ctx.strokeStyle = "rgba(212,170,90,.4)"; ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.moveTo(x(lowI), y(LOW)); ctx.lineTo(x(highI), y(HIGH)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      const bw = Math.max(1.6, cw * .56);
      for (let i = 0; i < shown; i++) {
        const k = K[i], col = k.c >= k.o ? "#34C27A" : "#EF5B50", cx = Math.round(x(i)) + .5;
        ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, y(k.h)); ctx.lineTo(cx, y(k.l)); ctx.stroke();
        const t = y(Math.max(k.o, k.c)); ctx.fillRect(cx - bw / 2, t, bw, Math.max(1, y(Math.min(k.o, k.c)) - t));
      }
      if (la) {
        ctx.globalAlpha = la; ctx.fillStyle = "#A39D90"; ctx.textAlign = "center";
        ctx.fillText("Swing low", x(lowI), y(LOW) + 14); ctx.fillText("Swing high", x(highI), y(HIGH) - 12);
        const ex = x(entI), ey = y(K[entI].l) + 12;
        ctx.strokeStyle = "#E8C77F"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.stroke();
        if (!small) { ctx.textAlign = "left"; ctx.fillStyle = "#E8C77F"; ctx.fillText("Reaction at 61.8%", ex + 12, ey); }
        ctx.globalAlpha = 1;
      }
    };
    const size = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pad = { l: 10, r: W < 460 ? 46 : 54, t: 20, b: 18 }; cw = (W - pad.l - pad.r) / N; draw();
    };
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting) return; o.disconnect();
      if (prog >= 1) return;
      const t0 = performance.now();
      const step = t => { prog = Math.min(1, (t - t0) / 2000); prog = 1 - Math.pow(1 - prog, 3); draw(); if (prog < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: .3 }).observe(cv);
    document.fonts?.ready.then(draw);
  }

  /* ================================================================
     Book page: Calendly embed (set calendlyUrl in site.config.json)
     ================================================================ */
  const cal = $("#calendly");
  if (cal && SITE.calendlyUrl) {
    const url = SITE.calendlyUrl + (SITE.calendlyUrl.includes("?") ? "&" : "?") +
      "hide_gdpr_banner=1&background_color=111110&text_color=f2ece0&primary_color=d4aa5a";
    cal.innerHTML = `<div class="calendly-inline-widget" data-url="${url.replace(/"/g, "&quot;")}"></div>`;
    const s = document.createElement("script");
    s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true;
    document.body.append(s);
  }

  /* Learn page: highlight current lesson in the contents */
  const toc = $$(".toc a");
  if (toc.length) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) toc.forEach(a => a.classList.toggle("is-on", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-30% 0px -60% 0px" });
    toc.forEach(a => { const t = $(a.getAttribute("href")); t && io.observe(t); });
  }
})();

const asset = new URLSearchParams(location.search).get('asset')
if (asset !== null) document.querySelectorAll('button[data-symbol]')[[2,0,1][asset]]?.click()
