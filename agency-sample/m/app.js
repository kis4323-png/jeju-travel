(function () {
  "use strict";
  const S = window.SITE, T = window.TRIPS, E = window.ENTRY, A = S.agency, Q = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const cleanTel = (t) => (t || "").replace(/[^0-9+\-]/g, "").slice(0, 16);
  const subject = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 ? "이" : "가"); };
  const store = { get(k) { try { return localStorage.getItem("note-" + k) || ""; } catch (e) { return ""; } }, set(k, v) { try { localStorage.setItem("note-" + k, v); } catch (e) { /* 저장이 막힌 브라우저 */ } } };
  let trip = T.find((t) => t.id === Q.get("trip")) || T.find((t) => t.id === "jeju") || T[0], day = 0, tab = "home", scope = "", stop = -1, proposal = false, zoom = { k: 1, x: 0, y: 0 };
  const changes = {}; // 담당자 화면 체험에서 바꾼 일정. 새로 고치면 사라집니다.

  const wide = matchMedia("(min-width:900px)");
  /* 동아시아 지도 좌표 (index.html 의 #sea 와 같은 투영) */
  const merc = (y) => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * 180 / Math.PI;
  const sea = ([x, y]) => [(x - 104) * 20, (merc(40.5) - merc(y)) * 20];

  function pic(t, alt) {
    if (t.photo) return `<img src="photos/${t.photo}.jpg" alt="${esc(alt || "")}">`;
    const [x, y] = sea(t.at);
    return `<svg viewBox="${x - 45} ${y - 60} 110 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#sea"/><circle cx="${x}" cy="${y}" r="5" fill="#e8761c" stroke="#fff" stroke-width="2"/></svg>`;
  }
  const head = (title, sub, h) => `<div class="top"><${h || "h2"}>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ""}</${h || "h2"}><button class="call" type="button" data-call aria-label="전화 상담">${icon("call")}</button></div>`;
  function guideUrl(t) { const u = new URL(t.guide); u.searchParams.set("an", A.name); if (A.tel) u.searchParams.set("at", A.tel); return u.href; }
  const TAGS = { pick: "추천\n상품", hot: "HOT" };
  const tag = (t) => (window.TAGS[t.id] || []).map((k) => `<span class="tag ${k}">${TAGS[k]}</span>`).join("");
  const short = (t) => t.name.split("·")[0];
  const screen = (n, html) => { $(`#s-${n} .in`).innerHTML = html; };

  function home() {
    const c = trip.credit;
    screen("home", head(A.name, "", "h1") +
      `<div class="cover">${pic(trip, trip.name)}${c ? `<a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c[2])}" target="_blank" rel="noopener">사진 ${esc(c[0])}, ${esc(c[1])}</a>` : ""}<div class="t">${tag(trip)}<h2>${esc(trip.name)}</h2><p>${esc(trip.line)}</p></div></div>
      <div class="nums"><button type="button" data-tab="plan">${icon("plan")}<b>${esc(trip.span)}</b>일정 보기</button><button type="button" data-tab="map">${icon("map")}<b>가는 길</b>지도 보기</button><button type="button" data-tab="gate">${icon("gate")}<b>${E[trip.entry].todo.length}가지</b>떠날 준비</button></div>
      <div class="price"><div><b>${trip.price.toLocaleString("ko-KR")}원부터</b><small>1인 예시 가격</small></div><button class="btn" type="button" data-ask>이 여행 문의</button></div>
      <h3>다른 여행</h3><div class="row">${T.filter((t) => t !== trip).map((t) => `<button type="button" data-trip="${t.id}"><span class="pic">${pic(t)}</span>${tag(t)}<b>${esc(t.name)}</b><small>${esc(t.span)}</small></button>`).join("")}</div>${affiliate()}
      <p class="fine">대표 ${esc(A.ceo)}, ${esc(A.address)}. 전화 ${esc(A.tel || "064-000-0000 (예시)")}. 사업자등록번호 ${esc(A.bizNo)}, 관광사업등록 ${esc(A.tourNo)}, 통신판매업신고 ${esc(A.mailOrderNo)}, ${esc(A.insurance)}</p>
      ${S.sample ? '<p class="fine">상품, 추천 표시, 일정, 가격, 등록 정보는 모두 예시입니다.</p>' : ""}
      <p class="fine">사진: ${T.filter((t) => t.credit).map((t) => `${esc(t.name)} ${esc(t.credit[0])} (${esc(t.credit[1])}, 위키미디어 공용)`).join(", ")}</p>`);
  }
  function affiliate() {
    const F = S.affiliate; if (!F.on || Q.get("aff") === "0") return "";
    return `<h3>함께 준비하면 좋은 것</h3><p class="dis">제휴 링크입니다. 예약하거나 구매하면 ${esc(subject(F.owner))} 수수료를 받습니다.</p><div class="aff">` + F.items.filter((i) => !(i.own && proposal)).map((i) => {
      const b = `<span><b>${esc(i.title)}</b><small>${esc(i.note)}</small></span>`;
      return /^https:\/\//.test(i.url) ? `<a href="${esc(i.url)}" target="_blank" rel="noopener sponsored">${b}<u>${esc(i.brand)}</u></a>` : `<button type="button" data-soon="${esc(i.brand)}">${b}<u>${esc(i.brand)} 준비 중</u></button>`;
    }).join("") + "</div>";
  }
  /* ---- 일정: 장소, 이동, 그림 지도 ---- */
  const KIND = { spot: "관광지", food: "식사", rest: "휴식" };
  const changeOf = (i) => changes[trip.id + day + "-" + i];
  const clock = (t) => { const m = /^(\d\d):(\d\d)$/.exec(t); return m ? m[1] * 60 + +m[2] : -1; };
  const span = (m) => m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
  /* 직선거리에 길이 굽는 만큼(1.3배)을 더한 어림값 */
  function leg(a, b, by) {
    if (!a || !b) return null;
    const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2;
    const km = 12742 * Math.asin(Math.sqrt(h)) * 1.3, walk = !by && km < 1.1;
    return { km, by: walk ? "걸어서" : by || "전용 차량", min: Math.max(5, Math.round(km * (walk ? 15 : km < 20 ? 2.2 : 1.2) / 5) * 5) };
  }
  /* 그날의 장소를 시각 순으로 세우고 번호와 이동 구간을 붙입니다 */
  function route() {
    const rows = trip.days[day].map((s, i) => ({ s, i, c: changeOf(i), at: changeOf(i) ? changeOf(i).t : s.t }));
    if (rows.some((r) => r.c)) rows.sort((a, b) => a.at.localeCompare(b.at));
    let n = 0; rows.forEach((r, j) => { if (r.s.k !== "hub") r.n = ++n; r.leg = j ? leg(rows[j - 1].s.g, r.s.g, r.s.by) : null; });
    return rows;
  }
  const picked = (rows) => rows.find((r) => r.i === stop && r.n) || rows.find((r) => r.n) || rows[0];
  const placeLink = (s) => {
    const q = s.q === undefined ? s.n : s.q; if (!q || s.k === "food" || s.k === "rest") return "";
    return trip.entry === "kr" ? `<a href="https://map.naver.com/p/search/${encodeURIComponent(q)}" target="_blank" rel="noopener">네이버 지도에서 보기</a>`
      : `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q + " " + short(trip))}" target="_blank" rel="noopener">구글 지도에서 보기</a>`;
  };
  const dayTabs = () => `<div class="days" role="group" aria-label="일차">${trip.days.map((_, i) => `<button type="button" data-day="${i}" aria-pressed="${i === day}">${i + 1}일차</button>`).join("")}</div>`;
  function stats(rows) {
    const n = rows.filter((r) => r.n).length, km = Math.round(rows.reduce((s, r) => s + (r.leg ? r.leg.km : 0), 0));
    if (!n) return ""; return `<dl class="stats"><div><dt>들르는 곳</dt><dd>${n}곳</dd></div><div><dt>이동(대략)</dt><dd>${km}km</dd></div><div><dt>마지막 일정</dt><dd>${esc(rows[rows.length - 1].at)}</dd></div></dl>`;
  }
  function cards(rows) {
    const on = picked(rows);
    return `<ol class="stops">${rows.map((r) => {
      const { s, c, at } = r, em = c ? " <em>변경됨</em>" : "", note = c && c.m ? `<p class="note">${esc(c.m)}</p>` : "";
      const move = r.leg && !s.leave ? `<p class="move">${esc(r.leg.by)} 약 ${span(r.leg.min)}, ${r.leg.km < 1 ? "1km 안쪽" : Math.round(r.leg.km) + "km"}</p>` : "";
      if (!r.n) return `<li class="hub ${c ? "new" : ""}">${move}<div><time>${esc(at)}</time>${em}<b>${esc(s.n)}</b><p>${esc(s.d)}${s.leave && r.leg ? `, 공항까지 약 ${span(r.leg.min)}` : ""}</p>${note}</div></li>`;
      return `<li class="${c ? "new" : ""}">${move}<div class="stop ${r === on ? "on" : ""}" data-card="${r.i}"><button type="button" class="hd" data-stop="${r.i}" aria-pressed="${r === on}"><i>${r.n}</i><time>${esc(at)}</time><span class="k ${s.k}">${KIND[s.k]}</span>${em}<b>${esc(s.n)}</b></button>
        <p>${s.stay ? `머무는 시간 ${span(s.stay)}. ` : ""}${esc(s.d)}</p>${note}${s.p ? `<img src="photos/${s.p}.jpg" alt="${esc(s.n)}" loading="lazy">` : ""}
        <div class="duo"><p><b>좋은 점</b>${esc(s.good)}</p><p><b>미리 알아 두세요</b>${esc(s.tip)}</p></div>${placeLink(s)}</div></li>`;
    }).join("")}</ol>`;
  }
  /* 그림 지도. 크기 w×h(px)에 맞춰 그날의 장소가 모두 보이게 그립니다.
     pad 는 [위, 옆, 아래] 여백, avoid 는 이름을 놓지 않을 자리(확대 단추) */
  function course(w, h, pad, avoid) {
    const M = window.PLACES[trip.id], rows = route(), on = picked(rows), C = M.use ? 0.83485 : Math.cos(M.o[1] * Math.PI / 180);
    const geo = (lng, lat) => [(lng - M.o[0]) * 1150, (M.o[1] - lat) * 1150 / C], num = rows.filter((r) => r.n), hub = rows.filter((r) => !r.n && r.s.g);
    let fit = num.length > 1 ? num : [...num, ...hub]; if (!fit.length) fit = trip.days.flat().filter((s) => s.g && s.k !== "hub").map((s) => ({ s }));
    const P = fit.map((r) => geo(r.s.g[1], r.s.g[0])), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const z = Math.min(P.length > 1 ? 7 : 1.5, (w - 2 * pad[1]) / Math.max(x1 - x0, 1), (h - pad[0] - pad[2]) / Math.max(y1 - y0, 1)) * zoom.k;
    const cx = zoom.k > 1 && on.s.g ? geo(on.s.g[1], on.s.g[0]) : [(x0 + x1) / 2, (y0 + y1) / 2], ox = w / 2 - cx[0] * z + zoom.x, oy = (pad[0] + h - pad[2]) / 2 - cx[1] * z + zoom.y;
    const xy = (lng, lat) => { const p = geo(lng, lat); return [p[0] * z + ox, p[1] * z + oy]; }, f = (v) => v.toFixed(1);
    const line = (a) => a.map((p) => xy(p[0], p[1]).map(f).join(" ")).join("L"), near = (x, y) => x > -60 && y > -60 && x < w + 60 && y < h + 90;
    /* 번호가 겹치면 조금씩 밀어냅니다 */
    const pins = num.map((r) => ({ r, p: xy(r.s.g[1], r.s.g[0]) }));
    for (let t = 0; t < 30; t++) pins.forEach((a, i) => pins.slice(i + 1).forEach((b) => { const dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], d = Math.hypot(dx, dy) || 1; if (d < 40) { const m = (40 - d) / 2 / d; a.p[0] -= dx * m || 1; a.p[1] -= dy * m; b.p[0] += dx * m || -1; b.p[1] += dy * m; } }));
    const box = pins.map(({ p }) => [p[0] - 17, p[1] - 17, 34, 34]).concat(avoid ? [avoid] : []), hits = (b) => box.reduce((s, o) => s + Math.max(0, Math.min(b[0] + b[2], o[0] + o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[1] + b[3], o[1] + o[3]) - Math.max(b[1], o[1])), 0);
    const wide = (t, s) => [...t].reduce((n, c) => n + (/[가-힣]/.test(c) ? s * 0.95 : s * 0.55), 0);
    const names = [...pins.map(({ r, p }) => [r.s.n.replace(/^(점심|저녁), /, ""), p, 20]), ...hub.map((r) => [r.s.n.replace(/(으로 이동| 도착)$/, ""), xy(r.s.g[1], r.s.g[0]), 11])].filter(([, p]) => near(...p)).map(([t, p, g]) => {
      const W = wide(t, 13) + 18, H = 26;
      const b = [[p[0] + g, p[1] - 13, W, H], [p[0] - g - W, p[1] - 13, W, H], [p[0] - W / 2, p[1] + g, W, H], [p[0] - W / 2, p[1] - g - H, W, H]].map((b) => [b, hits(b) + 40 * (Math.max(0, 4 - b[0]) + Math.max(0, b[0] + W - w + 4) + Math.max(0, 4 - b[1]) + Math.max(0, b[1] + H - h + pad[2] - 24))]).sort((a, c) => a[1] - c[1])[0][0];
      box.push(b); return `<g class="nm"><rect x="${f(b[0])}" y="${f(b[1])}" width="${f(W)}" height="${H}" rx="13"/><text x="${f(b[0] + W / 2)}" y="${f(b[1] + 17.5)}">${esc(t)}</text></g>`;
    }).join("");
    const free = (x, y, r, up = r) => near(x, y) && !hits([x - r, y - up, 2 * r, up + 0.4 * r]);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const group = (list, draw, sx, sy, up) => (list || []).map(([a, b, n]) => { const c = xy(a, b); return Array.from({ length: n }, () => [c[0] + (rnd() - 0.5) * sx * Math.sqrt(n), c[1] + (rnd() - 0.5) * sy * Math.sqrt(n)]).sort((p, q) => p[1] - q[1]).map(([x, y]) => { const s = rnd(); return free(x, y, 9, up) ? draw(x, y, s) : ""; }).join(""); }).join("");
    const area = (M.labels || []).map(([a, b, t]) => { const [x, y] = xy(a, b), W = wide(t, 16); if (!near(x, y) || hits([x - W / 2, y - 16, W, 20])) return ""; box.push([x - W / 2, y - 16, W, 20]); return `<text class="area" x="${f(x)}" y="${f(y)}">${esc(t)}</text>`; }).join("");
    const hills = (M.hills || []).map(([a, b, r, t]) => { const [x, y] = xy(a, b); if (!free(x, y - r / 2, r * 0.7)) return ""; const n = t && !hits([x - 30, y + 2, 60, 16]); return `<path d="M${f(x - r * 1.2)} ${f(y)}Q${f(x - r * 0.5)} ${f(y - r * 1.15)} ${f(x)} ${f(y - r * 1.1)}Q${f(x + r * 0.6)} ${f(y - r * 1.05)} ${f(x + r * 1.2)} ${f(y)}Z" fill="url(#hill)"/><path d="M${f(x)} ${f(y - r * 1.1)}Q${f(x + r * 0.6)} ${f(y - r * 1.05)} ${f(x + r * 1.2)} ${f(y)}L${f(x + r * 0.5)} ${f(y)}Q${f(x + r * 0.35)} ${f(y - r * 0.6)} ${f(x)} ${f(y - r * 1.1)}Z" fill="#1f463f" opacity=".12"/>${n ? `<text class="hill" x="${f(x)}" y="${f(y + 14)}">${esc(t)}</text>` : ""}`; }).join("");
    const deco = hills + group(M.rocks, (x, y, s) => { const H = 24 + s * 26; return `<path d="M${f(x - 6)} ${f(y)}l1 ${f(-H)}q5 -7 10 0l1 ${f(H)}z" fill="#b8ab8c"/><path d="M${f(x + 2)} ${f(y)}l0 ${f(-H - 3)}q3 0 4 3l1 ${f(H)}z" fill="#93876b"/><path d="M${f(x - 7)} ${f(y - H + 3)}q6 -12 13 0z" fill="#6f9a63"/>`; }, 34, 22, 54)
      + group(M.trees, (x, y) => `<circle cx="${f(x)}" cy="${f(y - 8)}" r="7" fill="#7fa86f"/><path d="M${f(x)} ${f(y - 6)}v8" stroke="#7a6243" stroke-width="2"/>`, 22, 16, 16)
      + group(M.houses, (x, y) => `<path d="M${f(x - 6)} ${f(y)}h13v-8h-13z" fill="#fffaf0" stroke="#d8cdb2" stroke-width=".7"/><path d="M${f(x - 8)} ${f(y - 7)}l8.5 -8 8.5 8z" fill="#d0683a"/>`, 30, 24, 17)
      + group(M.towers, (x, y, s) => { const H = 24 + s * 34; return `<path d="M${f(x - 5)} ${f(y)}h11v${f(-H)}h-11z" fill="#a9bcc0"/><path d="M${f(x + 2)} ${f(y)}h4v${f(-H)}h-4z" fill="#8ba1a6"/>`; }, 24, 12, 60);
    const roads = (M.roads || []).map((r) => `M${line(r)}`).join(""), rivers = (M.rivers || []).map((r) => `M${line(r)}`).join(""), lake = M.lake && xy(...M.lake), pier = M.pier && `M${line(M.pier)}`;
    const way = (num.length > 1 ? pins.map((q) => q.p) : fit.map((r) => { const q = pins.find((v) => v.r === r); return q ? q.p : xy(r.s.g[1], r.s.g[0]); }));
    const bend = way.slice(1).map((q, i) => { const a = way[i], dx = q[0] - a[0], dy = q[1] - a[1]; return `Q${f((a[0] + q[0]) / 2 + dy * 0.12)} ${f((a[1] + q[1]) / 2 - dx * 0.12)} ${f(q[0])} ${f(q[1])}`; }).join("");
    return `<svg class="map pic-map" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(trip.name)} ${day + 1}일차 동선 지도"><rect x="-900" y="-900" width="${w + 1800}" height="${h + 1800}" fill="${M.inland ? "#eef0df" : "url(#wave)"}"/>
      ${M.use ? `<g transform="translate(${f(ox)} ${f(oy)}) scale(${z.toFixed(4)})"><use href="#${M.use}" style="stroke-width:${(2 / z).toFixed(3)}"/></g>` : `<path class="land" d="${(M.land || []).map((a) => `M${line(a)}Z`).join("")}"/>`}
      <path class="river" d="${rivers}"/>${lake ? `<ellipse cx="${f(lake[0])}" cy="${f(lake[1])}" rx="${f(Math.max(9, z * 6))}" ry="${f(Math.max(12, z * 9))}" fill="#a9d2cd" stroke="#fff" stroke-width="2"/>` : ""}<path class="road b" d="${roads}"/><path class="road" d="${roads}"/>${pier ? `<path class="road b" d="${pier}"/><path class="road" d="${pier}"/>` : ""}${deco}${area}
      ${way.length > 1 && (num.length || hub.length) ? `<path class="way go" d="M${way[0].map(f).join(" ")}${bend}"/>` : ""}${hub.map((r) => { const [x, y] = xy(r.s.g[1], r.s.g[0]); return near(x, y) ? `<rect class="hubpt" x="${f(x - 7)}" y="${f(y - 7)}" width="14" height="14" rx="4"/>` : ""; }).join("")}${names}
      ${pins.map(({ r, p }) => `<g class="pin ${r === on ? "on" : ""}" data-stop="${r.i}" role="button" tabindex="0" aria-label="${r.n}번 ${esc(r.s.n)}" aria-pressed="${r === on}" transform="translate(${p.map(f).join(" ")})"><circle class="ring" r="16"/><text class="n" y="5.5">${r.n}</text></g>`).join("")}</svg>`;
  }
  const zoomer = '<div class="zoom" role="group" aria-label="지도 크기"><button type="button" data-zoom="1" aria-label="지도 확대">+</button><button type="button" data-zoom="-1" aria-label="지도 축소">−</button><button type="button" data-zoom="0">맞춤</button></div>';
  const changeBar = (rows) => `<div class="change"><span>${rows.some((r) => r.c) ? "방금 바뀐 일정이 있습니다" : "담당자가 고치면 손님 화면도 바로 바뀝니다"}</span><button type="button" data-edit>바꿔 보기</button></div>`;
  const rough = '<p class="fine">그림 지도의 위치와 이동 거리, 시간은 대략값입니다.</p>';
  function plan() {
    const rows = route();
    screen("plan", head(trip.name, `${trip.span} 일정`) + dayTabs() +
      `${wide.matches ? "" : `<div class="pmap">${course(Math.min(innerWidth, 899), 250, [44, 52, 40])}</div>`}${stats(rows)}${changeBar(rows)}${cards(rows)}
      <div class="end">${wide.matches ? '<button class="btn o" type="button" data-big>지도와 함께 크게 보기</button>' : ""}${trip.guide ? `<a class="btn" href="${esc(guideUrl(trip))}" target="_blank" rel="noopener">${esc(trip.name)} 현지 가이드 열기</a>` : ""}${rough}</div>`);
  }
  /* PC에서 지도와 일정을 나란히 크게 보는 창 */
  function big() {
    if (!$("#big").open) return;
    const rows = route(), list = $("#big .list"), y = list ? list.scrollTop : 0;
    $("#big .body").innerHTML = `<div class="bar"><div><h2>${esc(trip.name)} ${esc(trip.span)}</h2><p>${esc(A.name)}</p></div>${dayTabs()}<button class="btn o" type="button" data-close>닫기</button></div><div class="fig"></div><div class="list">${stats(rows)}${changeBar(rows)}${cards(rows)}${rough}</div>`;
    const g = $("#big .fig"); g.innerHTML = course(g.clientWidth || 640, g.clientHeight || 600, [70, 90, 60], [g.clientWidth - 64, 0, 64, 164]) + zoomer; $("#big .list").scrollTop = y;
  }
  function map() {
    const view = scope || "course"; let body, card;
    if (view === "sea") {
      const J = T.find((t) => t.id === "jeju"), from = sea(J.at), sel = sea(trip.at);
      const order = [...T.filter((t) => t !== trip), trip]; // 고른 여행이 맨 위로
      body = `<svg class="map" viewBox="58 40 520 666" role="group" aria-label="여행지 지도"><defs>${T.map((t) => `<clipPath id="c-${t.id}"><circle r="30"/></clipPath>`).join("")}</defs><use href="#sea"/>${trip !== J ? `<path class="way" d="M${from[0]} ${from[1]}Q${(from[0] + sel[0]) / 2 + 20} ${(from[1] + sel[1]) / 2 - 40} ${sel[0]} ${sel[1]}"/>` : ""}${order.map((t) => { const [x, y] = sea(t.at); return `<g class="pin ${t === trip ? "on" : ""}" data-pin="${t.id}" role="button" tabindex="0" aria-label="${esc(t.name)}" aria-pressed="${t === trip}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="ring" r="32"/>${t.photo ? `<image href="photos/${t.photo}.jpg" x="-45" y="-30" width="90" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#c-${t.id})"/>` : ""}<text y="55">${esc(t.name.split("·")[0])}</text></g>`; }).join("")}</svg>`;
      card = `<div class="card"><span class="pic">${pic(trip)}</span><div><b>${esc(trip.name)}</b><p>${esc(trip.line)}</p>${trip.guide ? `<a href="${esc(guideUrl(trip))}" target="_blank" rel="noopener">현지 가이드와 상세 지도</a>` : ""}</div></div>`;
    } else {
      const s = picked(route()).s, m = !wide.matches;
      body = `<div class="mapbox">${course(m ? Math.min(innerWidth, 899) : 304, m ? Math.max(320, Math.min(520, Math.round(innerHeight * 0.48))) : 372, [92, 52, 90], [(m ? Math.min(innerWidth, 899) : 304) - 170, 0, 170, 64])}${zoomer}</div>`;
      card = `<div class="card">${s.p ? `<span class="pic"><img src="photos/${s.p}.jpg" alt=""></span>` : ""}<div><b>${esc(s.n)}</b><p>${esc((changeOf(trip.days[day].indexOf(s)) || s).t)}, ${esc(s.d)}</p>${placeLink(s)}</div></div>`;
    }
    screen("map", head("지도", view === "sea" ? "사진을 누르면 여행이 바뀝니다" : `${trip.name} ${day + 1}일차 동선`) +
      `<div class="seg" role="group" aria-label="지도 종류"><button type="button" data-scope="course" aria-pressed="${view === "course"}">일정 동선</button><button type="button" data-scope="sea" aria-pressed="${view === "sea"}">여행지</button></div>${view === "course" && !wide.matches ? dayTabs() : ""}${body}${card}`);
  }
  function gate() {
    const g = E[trip.entry], date = store.get("date"), done = store.get("todo-" + trip.entry).split(",");
    screen("gate", '<div class="half">' + head(trip.entry === "kr" ? "떠날 준비" : "출입국 준비", trip.name) +
      `<div class="gate"><h3>${esc(g.title)}</h3><p class="must">${esc(g.must)}</p><dl>${g.facts.map((f) => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join("")}</dl>${g.url ? `<a class="btn" href="${esc(g.url)}" target="_blank" rel="noopener">공식 사이트에서 작성</a>` : ""}</div></div><div class="half">
      <div class="when"><label for="date">출발일</label><input type="date" id="date" value="${esc(date)}"><p id="dday">${dday(g, date)}</p></div>
      <h3>챙길 것</h3><ul class="todo">${g.todo.map((t, i) => `<li><label><input type="checkbox" data-todo="${i}" ${done.includes(String(i)) ? "checked" : ""}><span>${esc(t)}</span></label></li>`).join("")}</ul>
      <p class="fine">출발일과 체크는 이 휴대폰에만 저장됩니다.${g.url ? ` 여권 정보는 ${esc(g.site)} 공식 사이트에만 입력하세요. 규정은 바뀔 수 있으니 출발 전에 다시 확인해 주세요. (확인일 ${esc(E.checked)})` : ""}</p></div>`);
  }
  function dday(g, v) {
    const d = v && new Date(v + "T00:00"); if (!d || isNaN(d)) return "날짜를 넣으면 남은 날을 알려 드립니다.";
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const left = Math.round((d - now) / 864e5), f = (x) => x.toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });
    if (left < 0) return "이미 지난 날짜입니다.";
    const main = left ? `<b>${left}일 남았습니다.</b>` : "<b>오늘 출발입니다.</b>";
    if (!g.open) return main;
    const o = new Date(d); o.setDate(o.getDate() - g.open);
    return `${main} ${o > now ? `신고서는 ${f(o)}부터 작성하세요.` : "지금 신고서를 작성할 수 있습니다."}`;
  }
  function tabs() {
    const M = [["home", "여행"], ["plan", "일정"], ["ask", "문의"], ["map", "지도"], ["gate", trip.entry === "kr" ? "준비" : "출입국"]];
    ["home", "plan", "map", "gate"].forEach((n) => {
      let bar = $(`#s-${n} .tabs`); if (!bar) { bar = document.createElement("nav"); bar.className = "tabs"; bar.setAttribute("aria-label", "메뉴"); $("#s-" + n).append(bar); }
      bar.innerHTML = M.map(([id, l]) => id === "ask" ? `<button type="button" class="ask" data-ask><i>${icon("ask")}</i>${l}</button>` : `<button type="button" data-tab="${id}" ${id === n ? 'aria-current="page"' : ""}>${icon(id)}${l}</button>`).join("");
    });
  }
  function pass() { const e = $("#passTo"), n = trip.id === "jeju" ? "성산" : short(trip); e.textContent = n; e.setAttribute("font-size", Math.min(27, 81 / n.length)); }
  function all() { home(); draw(); gate(); tabs(); pass(); }
  function draw() { plan(); map(); big(); }
  function fitMap() { zoom = { k: 1, x: 0, y: 0 }; }
  /* 넓은 화면에서 누른 휴대폰을 정면으로 세웁니다 */
  function front(s) { const d = s && (s.closest(".fold") || s); $$(".phones>*").forEach((x) => x.classList.toggle("front", x === d)); }
  function go(n) {
    $("#toast").classList.remove("on");
    tab = n; $$(".screen").forEach((s) => s.classList.toggle("on", s.id === "s-" + n));
    if (wide.matches) { const s = $("#s-" + n); front(s); s.querySelector("[aria-current]").focus({ preventScroll: true }); }
    else scrollTo(0, 0);
  }
  /* 화면을 다시 그린 뒤에도 키보드와 스크롤 위치를 지킵니다 */
  function keep(redraw, sel, from) {
    const root = from && (from.closest("#big") ? "#big" : "#" + (from.closest(".screen") || {}).id), pin = from && from.closest("svg") ? "svg " : "";
    redraw(); const e = (root && $(`${root} ${pin}${sel}`)) || $(sel); if (e) e.focus({ preventScroll: true });
  }
  /* 지도의 번호를 누르면 옆이나 아래 목록에서 그 장소를 보여 줍니다 */
  function reveal(from) {
    const inBig = from.closest("#big"), card = $(`${inBig ? "#big" : "#s-plan"} [data-card="${stop}"]`), still = matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth"; if (!card) return;
    if (inBig || wide.matches) { const box = card.closest(".list,.in"); box.scrollTo({ top: card.offsetTop - (inBig ? box.offsetTop : 0) - 14, behavior: still }); }
    else if (tab === "plan") { const m = $(".pmap"), top = getComputedStyle(m).position === "sticky" ? m.offsetHeight : 0; scrollTo({ top: card.getBoundingClientRect().top + scrollY - top - 12, behavior: still }); }
  }
  function choose(id) { trip = T.find((t) => t.id === id); day = 0; stop = -1; scope = ""; fitMap(); }

  /* ---- 회사 이름 ---- */
  function brand(name, tel) {
    if (name && name.trim()) { A.name = name.trim().slice(0, 20); A.tel = cleanTel(tel); proposal = S.sample; }
    document.title = A.name; $$("[data-an]").forEach((e) => { e.textContent = A.name; });
    $("#band").hidden = !S.sample; $("#band").style.display = S.sample ? "" : "none";
    $("#bandText").textContent = proposal ? "제안용 시안입니다" : "제작 샘플입니다. 예약은 받지 않습니다";
    all();
  }
  let tt; function toast(m) { const t = $("#toast"), d = $("dialog[open]"); (d || document.body).append(t); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 3000); }
  async function copy(text, ok) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; ($("dialog[open]") || document.body).append(a); a.select(); const done = document.execCommand("copy"); a.remove(); if (!done) { toast("복사하지 못했습니다. 길게 눌러 복사해 주세요."); return false; } }
    toast(ok); return true;
  }
  /* ---- 문의 ---- */
  const askF = $("#askF"), editF = $("#editF"), nameF = $("#nameF");
  askF.t.innerHTML = T.map((t) => `<option value="${t.id}">${esc(t.name)} ${esc(t.span)}</option>`).join("");
  function message() {
    const d = askF.d.value, n = Math.min(200, Math.max(1, parseInt(askF.n.value, 10) || 1));
    $("#msg").textContent = `안녕하세요. 여행을 문의합니다.\n여행: ${askF.t.selectedOptions[0].textContent}\n출발일: ${d ? new Date(d + "T00:00").toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }) : "아직 정하지 않음"}\n인원: ${n}명`;
  }
  askF.addEventListener("input", message);
  askF.addEventListener("submit", async (e) => { e.preventDefault(); if (await copy($("#msg").textContent, "복사했습니다. 카카오톡 상담창에 붙여 넣어 주세요.") && A.kakao) window.open(A.kakao, "_blank", "noopener"); });
  /* ---- 일정 변경 체험 ---- */
  const setTime = () => { const s = trip.days[day][+editF.i.value]; editF.t.value = /^\d\d:\d\d$/.test(s.t) ? s.t : "06:00"; };
  editF.i.addEventListener("change", setTime);
  editF.addEventListener("submit", (e) => { e.preventDefault(); changes[trip.id + day + "-" + editF.i.value] = { t: editF.t.value, m: editF.m.value.trim() }; stop = +editF.i.value; $("#edit").close(); draw(); $(`${$("#big").open ? "#big" : "#s-plan"} .new`).scrollIntoView({ block: "center" }); toast("손님 일정표에 반영했습니다."); });
  /* ---- 시안 이름 ---- */
  $("#ideas").innerHTML = (S.nameIdeas || []).map((n) => `<button type="button">${esc(n)}</button>`).join("");
  $("#ideas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) nameF.an.value = b.textContent; });
  $("#openName").addEventListener("click", () => { nameF.an.value = proposal ? A.name : ""; nameF.at.value = A.tel; $("#name").showModal(); });
  const link = () => { const u = new URL(location.href.split(/[?#]/)[0]), t = cleanTel(nameF.at.value); u.searchParams.set("an", nameF.an.value.trim()); if (t) u.searchParams.set("at", t); if (Q.get("aff") === "0") u.searchParams.set("aff", "0"); return u.href; };
  nameF.addEventListener("submit", (e) => { e.preventDefault(); if (!nameF.an.value.trim()) return; brand(nameF.an.value, nameF.at.value); try { history.replaceState(history.state, "", link()); } catch (x) { /* 미리보기 창에서는 주소를 바꿀 수 없습니다 */ } $("#name").close(); });
  $("#copyLink").addEventListener("click", () => { if (nameF.reportValidity() && nameF.an.value.trim()) copy(link(), "시안 링크를 복사했습니다."); });

  /* ---- 휴대폰 첫 화면 ---- */
  function enter() {
    if (!document.body.classList.contains("hello")) return;
    try { history.pushState({ app: 1 }, ""); } catch (e) { /* 미리보기 창에서는 기록을 남길 수 없습니다 */ }
    document.body.classList.remove("hello"); scrollTo(0, 0); $("#s-home h1").tabIndex = -1; $("#s-home h1").focus({ preventScroll: true });
  }
  $("#picks").innerHTML = window.PICKS.map((id) => T.find((t) => t.id === id)).map((t) => `<button type="button" data-trip="${t.id}"><span class="pic">${pic(t)}</span>${tag(t)}<b>${esc(short(t))}</b></button>`).join("");
  $("#start").addEventListener("click", enter);
  addEventListener("popstate", () => { document.body.classList.toggle("hello", !(history.state && history.state.app) && !/[?&]trip=/.test(location.search)); scrollTo(0, 0); });

  /* ---- 누르기 ---- */
  function press(e) {
    const b = e.target.closest("button,[data-pin],[data-stop]"), at = e.target.closest(".screen");
    if (at || (!b && !e.target.closest("dialog,a"))) front(at);
    if (!b) return; const d = b.dataset;
    if (d.tab) go(d.tab);
    else if (d.trip) { enter(); choose(d.trip); all(); $("#s-home .in").scrollTop = 0; go("home"); }
    else if (d.day) { day = +d.day; stop = -1; fitMap(); keep(draw, `[data-day="${day}"]`, b); $$("#s-plan .in,#big .list").forEach((x) => { x.scrollTop = 0; }); }
    else if (d.scope) { scope = d.scope; keep(map, `[data-scope="${scope}"]`); }
    else if (d.pin) { choose(d.pin); scope = "sea"; keep(all, `[data-pin="${d.pin}"]`); }
    else if (d.stop) { const pin = b.closest("svg"), side = b.closest("#big") ? "#big" : "#s-plan"; stop = +d.stop; if (scope === "sea" && wide.matches) scope = ""; keep(draw, `[data-stop="${stop}"]`, b); if (pin) reveal($(side)); }
    else if (d.zoom) { const v = +d.zoom, k = v ? Math.min(6, Math.max(1, zoom.k * (v > 0 ? 1.6 : 1 / 1.6))) : 1, s = k / zoom.k; zoom = k === 1 ? { k: 1, x: 0, y: 0 } : { k, x: zoom.x * s, y: zoom.y * s }; keep(() => { map(); big(); }, `[data-zoom="${d.zoom}"]`, b); }
    else if ("big" in d) { $("#big").showModal(); big(); $("#big [data-close]").focus({ preventScroll: true }); }
    else if ("ask" in d) { askF.t.value = trip.id; if (!askF.d.value) askF.d.value = store.get("date"); message(); $("#ask").showModal(); }
    else if ("edit" in d) { editF.i.innerHTML = trip.days[day].map((s, i) => `<option value="${i}">${esc(s.t)} ${esc(s.n)}</option>`).join(""); setTime(); $("#edit").showModal(); }
    else if ("close" in d) b.closest("dialog").close();
    else if ("call" in d) { if (A.tel) location.href = "tel:" + A.tel; else toast("샘플이라 전화는 연결되지 않습니다."); }
    else if (d.soon) toast(d.soon + " 제휴 링크가 들어갈 자리입니다.");
  }
  document.addEventListener("click", press);
  /* 마우스로 끌어 지도를 옮깁니다. 손가락으로는 화면이 그대로 넘어가고, 단추로 키웁니다 */
  let drag = null;
  document.addEventListener("pointerdown", (e) => { const m = e.target.closest(".mapbox .map,#big .map"); if (m && e.pointerType === "mouse" && !e.target.closest("[data-stop]")) drag = { x: e.clientX, y: e.clientY, k: m.viewBox.baseVal.width / m.getBoundingClientRect().width, zx: zoom.x, zy: zoom.y }; });
  document.addEventListener("pointermove", (e) => { if (!drag) return; zoom.x = drag.zx + (e.clientX - drag.x) * drag.k; zoom.y = drag.zy + (e.clientY - drag.y) * drag.k; map(); big(); });
  document.addEventListener("pointerup", () => { drag = null; });
  let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(draw, 150); });
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-pin],[data-stop]")) { e.preventDefault(); press(e); } });
  document.addEventListener("change", (e) => {
    if (e.target.id === "date") { store.set("date", e.target.value); $("#dday").innerHTML = dday(E[trip.entry], e.target.value); }
    if (e.target.dataset.todo) store.set("todo-" + trip.entry, $$("[data-todo]:checked").map((c) => c.dataset.todo).join(","));
  });
  brand(Q.get("an"), Q.get("at"));
})();
