(function () {
  "use strict";
  const T = window.TRIPS, E = window.ENTRY, Q = new URLSearchParams(location.search), TITLE = "제주소셜농부의 여행수첩";
  const REGIONS = [["all", "전체"], ["kr", "제주"], ["cn", "중국"], ["jp", "일본"], ["vn", "베트남"], ["etc", "대만·홍콩·싱가포르"]];
  const APPS = [
    ["../planner/", "여행 플래너", "지도에서 일정을 짜고 가족에게 링크로 공유"],
    ["../east-planner/", "제주 동쪽 플래너", "구좌, 성산, 표선 2박 3일"],
    ["../../china-travel/", "중국 가이드", "10개 도시, 필수 앱과 회화"],
    ["../../japan-travel/", "일본 가이드", "10개 도시, 맛집과 교통"],
    ["../../china-travel/vietnam/", "베트남 가이드", "다낭, 나트랑 등 6개 도시"],
    ["../", "제주 출발 해외여행 가이드", "타이베이, 홍콩, 싱가포르 등"]
  ];
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const store = { get(k) { try { return localStorage.getItem("mynote-" + k) || ""; } catch (e) { return ""; } }, set(k, v) { try { localStorage.setItem("mynote-" + k, v); } catch (e) { /* 저장이 막힌 브라우저 */ } } };
  let trip = T.find((t) => t.id === Q.get("trip")) || T.find((t) => t.id === "jeju"), day = 0, region = "all", stop = 0;
  const wide = matchMedia("(min-width:900px)");

  /* 동아시아 지도 좌표 (index.html 의 #sea 와 같은 투영) */
  const merc = (y) => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * 180 / Math.PI, K = 600 / 54;
  const sea = ([x, y]) => [(x - 96) * K, (merc(48) - merc(y)) * K];
  const isle = (lat, lng) => [(lng - 126.12) * 1150, (33.60 - lat) * 1150 / 0.83485];
  const J = T.find((t) => t.id === "jeju");

  function pic(t, alt) {
    if (t.photo) return `<img src="photos/${t.photo}.jpg" alt="${esc(alt || "")}" loading="lazy">`;
    const [x, y] = sea(t.at);
    return `<svg viewBox="${x - 24} ${y - 32} 58 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#sea"/><circle cx="${x}" cy="${y}" r="2.6" fill="#e8761c" stroke="#fff"/></svg>`;
  }
  const head = (title, sub, h) => `<div class="top"><${h || "h2"}>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ""}</${h || "h2"}><button class="call" type="button" data-share aria-label="${esc(trip.name)} 링크 공유">${icon("share")}</button></div>`;
  const screen = (n, html) => { $(`#s-${n} .in`).innerHTML = html; };
  const out = 'target="_blank" rel="noopener"';
  const credit = (t) => t.mine ? '<span class="credit">직접 찍은 사진</span>' : t.credit ? `<a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(t.credit[2])}" ${out}>사진 ${esc(t.credit[0])}, ${esc(t.credit[1])}</a>` : "";
  /* 좁은 자리에는 괄호 앞 이름만 씁니다: 연태(옌타이) → 연태 */
  const short = (t) => t.name.split("(")[0];
  const TAGS = { pick: "농부\n추천", hot: "HOT", been: "직접 다녀옴", home: "우리 동네" };
  const tag = (t) => (window.TAGS[t.id] || []).map((k) => `<span class="tag ${k}">${TAGS[k]}</span>`).join("");
  const chips = () => `<div class="chips" role="group" aria-label="지역">${REGIONS.map(([id, l]) => `<button type="button" data-region="${id}" aria-pressed="${id === region}">${l}</button>`).join("")}</div>`;
  const appRows = () => APPS.map(([u, n, d]) => `<li><a href="${u}" ${out}><span><b>${n}</b><small>${d}</small></span><u>열기</u></a></li>`).join("");

  function home() {
    const n = (t) => (window.TAGS[t.id] || []).length, list = T.filter((t) => t !== trip && (region === "all" || t.region === region)).sort((a, b) => n(b) - n(a));
    screen("home", head(TITLE, "", "h1") +
      `<div class="cover">${pic(trip, trip.name)}${credit(trip)}<div class="t">${tag(trip)}<h2>${esc(trip.name)}</h2><p>${esc(trip.line)}</p></div></div>
      <div class="nums"><button type="button" data-tab="plan">${icon("plan")}<b>${esc(trip.span)}</b>일정 보기</button><button type="button" data-tab="map">${icon("map")}<b>가는 길</b>지도 보기</button><button type="button" data-tab="gate">${icon("gate")}<b>${E[trip.entry].todo.length}가지</b>떠날 준비</button></div>
      <div class="lead"><a class="btn" href="${esc(trip.guide)}" ${out}>${trip === J ? "지도 플래너" : "현지 가이드"}</a><button class="btn o" type="button" data-tab="plan">추천 일정</button></div>
      <h3>어디로 떠날까요?</h3>${chips()}<div class="row">${list.map((t) => `<button type="button" data-trip="${t.id}"><span class="pic">${pic(t)}</span>${tag(t)}<b>${esc(t.name)}</b><small>${esc(t.span)}</small></button>`).join("")}</div>
      ${book()}
      <h3>직접 만든 여행 앱</h3><ul class="apps">${appRows()}</ul>
      <div class="biz"><h3>여행사 대표님께</h3><p>이 화면을 여행사 이름과 상품으로 만들어 드립니다.</p><button class="btn" type="button" data-open="agency">우리 회사 이름으로 보기</button></div>
      <p class="fine">여행 정보를 모은 개인 사이트입니다. 여행상품을 팔거나 예약을 받지 않습니다. 일정은 추천 일정이니 영업시간과 요금은 출발 전에 확인해 주세요.</p>
      <p class="fine">제주와 칭다오, 연태 사진은 직접 찍었습니다. 다른 도시 사진은 위키미디어 공용 사진이며 출처는 각 표지에 있습니다.</p>
      <p class="fine copy"><b>© 2026 제주소셜농부. 무단 복제 금지</b><br>직접 쓴 글과 직접 찍은 사진, 화면 디자인을 허락 없이 복사하거나 다른 곳에 올리지 말아 주세요. 위키미디어 사진은 각 사진의 라이선스를 따릅니다.</p>`);
  }
  function book() {
    if (!trip.book) return "";
    return `<h3>${esc(trip.name)} 여행 상품</h3><p class="dis">제휴 링크입니다. 예약하면 제주소셜농부가 수수료를 받습니다. 판매와 예약은 네이버 여행에서 이루어집니다.</p><div class="aff">${trip.book.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener sponsored"><span><b>${esc(n)}</b></span><u>네이버 여행</u></a>`).join("")}</div>`;
  }
  function plan() {
    const d = trip.days[day];
    screen("plan", head(trip.name, `${trip.span} 추천 일정`) +
      `<div class="days" role="group" aria-label="일차">${trip.days.map((_, i) => `<button type="button" data-day="${i}" aria-pressed="${i === day}">${i + 1}일차</button>`).join("")}</div>
      <h3 class="day">${esc(d.title)}</h3>${d.photo ? `<figure><img class="wide" src="photos/${d.photo[0]}.jpg" alt=""><figcaption>${esc(d.photo[1])}${trip.mine ? ", 직접 찍은 사진" : ""}</figcaption></figure>` : ""}
      <ol class="line">${d.stops.map((s) => `<li>${s[0] ? `<time>${esc(s[0])}</time>` : ""}<b>${esc(s[1])}</b>${s[2] ? `<p>${esc(s[2])}</p>` : ""}</li>`).join("")}</ol>
      <div class="end"><a class="btn" href="${esc(trip.guide)}" ${out}>${esc(trip.name)} ${trip === J ? "지도 플래너" : "현지 가이드"} 열기</a><a class="btn o" href="../planner/" ${out}>내 일정으로 짜 보기</a></div><p class="fine copy">© 2026 제주소셜농부. 무단 복제 금지</p>`);
  }
  /* 지역마다 보이는 범위. 핀과 이름표가 화면 비율에 맞게 들어가도록 여유를 둡니다 */
  function frame(list) {
    const p = list.map((t) => sea(t.at)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const pad = Math.max(Math.max(...xs) - Math.min(...xs), 60) * 0.2, x = Math.min(...xs) - pad, w = Math.max(...xs) + pad - x;
    const y0 = Math.min(...ys), h0 = Math.max(...ys) - y0, h = Math.max(h0 * 1.5, w * 1.2);
    return [x, y0 - (h - h0) * 0.38, w, h];
  }
  function map() {
    let body, card;
    if (region === "kr") {
      const d = Math.min(day, J.days.length - 1), S = J.days[d].stops, pts = S.map((s) => isle(s[3], s[4])), n = Math.min(stop, pts.length - 1), sel = S[n];
      const x = Math.min(...pts.map((p) => p[0])) - 110, y = Math.min(...pts.map((p) => p[1])) - 150;
      const vb = [x, y, Math.max(...pts.map((p) => p[0])) + 110 - x, Math.max(...pts.map((p) => p[1])) + 230 - y], k = Math.max(vb[2] / 390, vb[3] / 500);
      const order = pts.map((_, i) => i).filter((i) => i !== n).concat(n);
      body = `<svg class="map" viewBox="${vb.map((v) => v.toFixed(0)).join(" ")}" role="group" aria-label="제주 동쪽 ${d + 1}일차 지도"><use href="#isle"/><path class="way" style="stroke-width:${(2.5 * k).toFixed(1)};stroke-dasharray:${(6 * k).toFixed(1)}" d="M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}"/>${order.map((i) => `<g class="pin ${i === n ? "on" : ""}" data-stop="${i}" role="button" tabindex="0" aria-label="${esc(S[i][1])}" aria-pressed="${i === n}" transform="translate(${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}) scale(${k.toFixed(3)})"><circle class="ring" r="16"/><text class="n" y="5.5">${i + 1}</text></g>`).join("")}</svg>`;
      card = `<div class="card"><div><b>${esc(sel[1])}</b><p>${esc(sel[2])}</p><a href="https://map.naver.com/p/search/${encodeURIComponent(sel[1])}" ${out}>네이버 지도에서 보기</a></div></div>`;
    } else {
      const list = T.filter((t) => region === "all" || t.region === region), on = list.includes(trip) ? trip : null;
      const vb = frame(region === "all" ? list : [J, ...list]), k = Math.max(vb[2] / 390, vb[3] / 500), a = sea(J.at);
      const lab = { l: [-10, 5, "end"], r: [10, 5, "start"], t: [0, -12, "middle"], b: [0, 22, "middle"], d: [6, 34, "start"], e: [5, 21, "start"] };
      const line = (t) => { const b = sea(t.at); return `<path class="way" style="stroke-width:${(2 * k).toFixed(2)};stroke-dasharray:${(5 * k).toFixed(2)}" d="M${a.map((v) => v.toFixed(1)).join(" ")}Q${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 - 25 * k).toFixed(1)} ${b.map((v) => v.toFixed(1)).join(" ")}"/>`; };
      const pin = (t) => {
        const [x, y] = sea(t.at), at = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})"`;
        /* 바로 아래에 다른 도시가 있으면 이름을 사진 위에 적습니다 */
        const under = list.some((o) => { const [ox, oy] = sea(o.at); return o !== t && Math.abs(ox - x) < 45 * k && oy > y && oy - y < 60 * k; });
        if (t === on) return `<g class="pin on" ${at}><circle class="ring" r="23"/>${t.photo ? `<image href="photos/${t.photo}.jpg" x="-32" y="-21" width="64" height="42" preserveAspectRatio="xMidYMid slice" clip-path="url(#cut)"/>` : ""}<text y="${under && region !== "all" ? -31 : 41}">${esc(short(t))}</text></g>`;
        const [lx, ly, an] = lab[t.label];
        return `<g class="pin" data-pin="${t.id}" role="button" tabindex="0" aria-label="${esc(t.name)}" ${at}><circle class="hit" r="15"/><circle class="dot ring" r="6"/>${region === "all" ? "" : `<text x="${lx}" y="${ly}" style="text-anchor:${an};font-size:14px">${esc(short(t))}</text>`}</g>`;
      };
      const base = region === "all" ? "" : `<g class="pin" transform="translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) scale(${k.toFixed(3)})"><circle r="5" style="fill:var(--citrus);stroke-width:2"/><text y="20" style="font-size:14px">제주</text></g>`;
      body = `<svg class="map" viewBox="${vb.map((v) => v.toFixed(1)).join(" ")}" role="group" aria-label="여행지 지도"><defs><clipPath id="cut"><circle r="21"/></clipPath></defs><use href="#sea"/>${on && on !== J ? line(on) : ""}${base}${list.filter((t) => t !== on).map(pin).join("")}${on ? pin(on) : ""}</svg>`;
      card = on ? `<div class="card"><span class="pic">${pic(on)}</span><div><b>${esc(on.name)}</b><p>${esc(on.line)}</p><a href="${esc(on.guide)}" ${out}>${on === J ? "지도 플래너 열기" : "현지 가이드 열기"}</a></div></div>` : '<div class="card"><p>지도에서 도시를 골라 보세요.</p></div>';
    }
    screen("map", head("지도", region === "kr" ? `제주 동쪽 ${Math.min(day, J.days.length - 1) + 1}일차` : "점을 누르면 여행지가 바뀝니다") + `<div class="mapchips">${chips()}</div>${body}${card}`);
  }
  function gate() {
    const g = E[trip.entry], date = store.get("date"), done = store.get("todo-" + trip.entry).split(",");
    /* 두 묶음으로 나누어 두면 넓은 화면에서 플립형 휴대폰의 위아래 화면이 됩니다 */
    screen("gate", '<div class="half">' + head(trip.entry === "kr" ? "떠날 준비" : "출입국 준비", trip.name) +
      `<div class="gate"><h3>${esc(g.title)}</h3><p class="must">${esc(g.must)}</p><dl>${g.facts.map((f) => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join("")}</dl>${g.url ? `<a class="btn" href="${esc(g.url)}" ${out}>${esc(g.link || "공식 사이트에서 작성")}</a>` : ""}</div></div><div class="half">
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
    const M = [["home", "여행"], ["plan", "일정"], ["guide", trip === J ? "플래너" : "가이드"], ["map", "지도"], ["gate", trip.entry === "kr" ? "준비" : "출입국"]];
    ["home", "plan", "map", "gate"].forEach((n) => {
      let bar = $(`#s-${n} .tabs`); if (!bar) { bar = document.createElement("nav"); bar.className = "tabs"; bar.setAttribute("aria-label", "메뉴"); $("#s-" + n).append(bar); }
      bar.innerHTML = M.map(([id, l]) => id === "guide" ? `<a class="ask" href="${esc(trip.guide)}" ${out}><i>${icon("guide")}</i>${l}</a>` : `<button type="button" data-tab="${id}" ${id === n ? 'aria-current="page"' : ""}>${icon(id)}${l}</button>`).join("");
    });
  }
  /* 모래 위 탑승권에 고른 여행지를 적습니다 */
  function pass() { const e = $("#passTo"), n = trip === J ? "성산" : short(trip); e.textContent = n; e.setAttribute("font-size", Math.min(27, 84 / n.length)); }
  function all() { home(); plan(); map(); gate(); tabs(); pass(); }
  /* 넓은 화면에서 누른 휴대폰을 정면으로 세웁니다 */
  function front(s) { const d = s && (s.closest(".fold") || s); $$(".phones>*").forEach((x) => x.classList.toggle("front", x === d)); }
  function go(n) {
    $$(".screen").forEach((s) => s.classList.toggle("on", s.id === "s-" + n));
    if (wide.matches) { const s = $("#s-" + n); front(s); s.querySelector("[aria-current]").focus({ preventScroll: true }); }
    else scrollTo(0, 0);
  }
  /* 다시 그린 뒤에도 키보드와 가로 스크롤 위치를 지킵니다 */
  function keep(draw, scr, sel) {
    const x = $$(`${scr} .chips, ${scr} .days`).map((e) => e.scrollLeft); draw();
    $$(`${scr} .chips, ${scr} .days`).forEach((e, i) => { e.scrollLeft = x[i] || 0; });
    const e = $(`${scr} ${sel}`); if (e) e.focus({ preventScroll: true });
  }
  function choose(id) {
    trip = T.find((t) => t.id === id); day = 0; stop = 0;
    try { history.replaceState(history.state, "", "?trip=" + id); } catch (e) { /* 미리보기 창에서는 주소를 바꿀 수 없습니다 */ }
    document.title = `${trip.name} | ${TITLE}`;
  }
  let tt; function toast(m) { const t = $("#toast"); ($("dialog[open]") || document.body).append(t); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2600); }
  async function share() {
    const url = location.href.split(/[?#]/)[0] + "?trip=" + trip.id;
    if (navigator.share && !wide.matches) { try { await navigator.share({ title: `${trip.name} | ${TITLE}`, url }); } catch (e) { /* 공유 창을 닫음 */ } return; }
    try { await navigator.clipboard.writeText(url); toast(trip.name + " 링크를 복사했습니다."); } catch (e) { toast("복사하지 못했습니다. 주소창의 링크를 복사해 주세요."); }
  }
  function press(e) {
    const b = e.target.closest("button,[data-pin],[data-stop]"), at = e.target.closest(".screen");
    if (at || (!b && !e.target.closest("dialog,a"))) front(at);
    if (!b) return;
    const d = b.dataset;
    if (d.tab) go(d.tab);
    else if (d.trip) { enter(); choose(d.trip); if (region !== "all") region = trip.region; all(); $("#s-home .in").scrollTop = 0; go("home"); }
    else if (d.day) { day = +d.day; stop = 0; keep(() => { plan(); map(); }, "#s-plan", `[data-day="${day}"]`); }
    else if (d.region) { region = d.region; const s = "#" + at.id; keep(() => { home(); map(); }, s, `[data-region="${region}"]`); }
    else if (d.pin) { choose(d.pin); keep(all, "#s-map", ".card a"); }
    else if (d.stop) { stop = +d.stop; keep(map, "#s-map", `[data-stop="${stop}"]`); }
    else if (d.open) $("#" + d.open).showModal();
    else if ("close" in d) b.closest("dialog").close();
    else if ("share" in d) share();
  }
  /* 휴대폰 표지에서 시작하면 앱 화면으로, 뒤로 가기를 누르면 다시 표지로 */
  function enter() {
    if (!document.body.classList.contains("hello")) return;
    try { history.pushState({ app: 1 }, ""); } catch (e) { /* 미리보기 창에서는 기록을 남길 수 없습니다 */ }
    document.body.classList.remove("hello"); scrollTo(0, 0); $("#s-home h1").tabIndex = -1; $("#s-home h1").focus({ preventScroll: true });
  }
  $("#start").addEventListener("click", enter);
  addEventListener("popstate", () => { document.body.classList.toggle("hello", !(history.state && history.state.app) && !/[?&]trip=/.test(location.search)); scrollTo(0, 0); });
  document.addEventListener("click", press);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-pin],[data-stop]")) { e.preventDefault(); press(e); } });
  document.addEventListener("change", (e) => {
    if (e.target.id === "date") { store.set("date", e.target.value); $("#dday").innerHTML = dday(E[trip.entry], e.target.value); }
    if (e.target.dataset.todo) store.set("todo-" + trip.entry, $$("[data-todo]:checked").map((c) => c.dataset.todo).join(","));
  });
  $("#agencyF").addEventListener("submit", (e) => { e.preventDefault(); const n = e.target.an.value.trim(); if (n) window.open("../agency-sample/m/?an=" + encodeURIComponent(n), "_blank", "noopener"); });
  $("#picks").innerHTML = window.PICKS.map((id) => T.find((t) => t.id === id)).filter(Boolean).map((t) => `<button type="button" data-trip="${t.id}"><span class="pic">${pic(t)}</span>${tag(t)}<b>${esc(short(t))}</b></button>`).join("");
  $("#appList").innerHTML = appRows(); $("#count").textContent = T.length;
  all();
})();
