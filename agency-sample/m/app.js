(function () {
  "use strict";
  const S = window.SITE, T = window.TRIPS, E = window.ENTRY, A = S.agency, Q = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const cleanTel = (t) => (t || "").replace(/[^0-9+\-]/g, "").slice(0, 16);
  const subject = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 ? "이" : "가"); };
  const store = { get(k) { try { return localStorage.getItem("note-" + k) || ""; } catch (e) { return ""; } }, set(k, v) { try { localStorage.setItem("note-" + k, v); } catch (e) { /* 저장이 막힌 브라우저 */ } } };
  let trip = T.find((t) => t.id === Q.get("trip")) || T.find((t) => t.id === "jeju") || T[0], day = 0, tab = "home", scope = "", stop = 0, proposal = false;
  const changes = {}; // 담당자 화면 체험에서 바꾼 일정. 새로 고치면 사라집니다.

  const wide = matchMedia("(min-width:900px)");
  /* 동아시아 지도 좌표 (index.html 의 #sea 와 같은 투영) */
  const merc = (y) => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * 180 / Math.PI;
  const sea = ([x, y]) => [(x - 104) * 20, (merc(40.5) - merc(y)) * 20];
  const isle = (lat, lng) => [(lng - 126.12) * 1150, (33.60 - lat) * 1150 / 0.83485];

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
  const changeOf = (i) => changes[trip.id + day + "-" + i];
  function plan() {
    const any = trip.days[day].some((_, i) => changeOf(i));
    const rows = trip.days[day].map((s, i) => ({ s, i, c: changeOf(i), at: changeOf(i) ? changeOf(i).t : s[0] }));
    if (any) rows.sort((a, b) => a.at.localeCompare(b.at));
    screen("plan", head(trip.name, `${trip.span} 일정`) +
      `<div class="days" role="group" aria-label="일차">${trip.days.map((_, i) => `<button type="button" data-day="${i}" aria-pressed="${i === day}">${i + 1}일차</button>`).join("")}</div>
      <div class="change"><span>${any ? "방금 바뀐 일정이 있습니다" : "담당자가 고치면 손님 화면도 바로 바뀝니다"}</span><button type="button" data-edit>바꿔 보기</button></div>
      <ol class="line">${rows.map(({ s, c, at }) => `<li class="${c ? "new" : ""}"><time>${esc(at)}</time>${c ? " <em>변경됨</em>" : ""}<b>${esc(s[1])}</b><p>${esc(s[2])}</p>${c && c.m ? `<p class="note">${esc(c.m)}</p>` : ""}${s[3] ? `<img src="photos/${s[3]}.jpg" alt="${esc(s[1])}" loading="lazy">` : ""}</li>`).join("")}</ol>
      <div class="end">${trip.guide ? `<a class="btn" href="${esc(guideUrl(trip))}" target="_blank" rel="noopener">${esc(trip.name)} 현지 가이드 열기</a>` : `<button class="btn" type="button" data-tab="map">지도에서 코스 보기</button>`}</div>`);
  }
  function map() {
    const view = scope || (trip.id === "jeju" ? "jeju" : "sea"), J = T.find((t) => t.id === "jeju");
    let body, card;
    if (view === "sea") {
      const from = sea(J.at), sel = sea(trip.at);
      const order = [...T.filter((t) => t !== trip), trip]; // 고른 여행이 맨 위로
      body = `<svg class="map" viewBox="58 40 520 666" role="group" aria-label="여행지 지도"><defs>${T.map((t) => `<clipPath id="c-${t.id}"><circle r="30"/></clipPath>`).join("")}</defs><use href="#sea"/>${trip !== J ? `<path class="way" d="M${from[0]} ${from[1]}Q${(from[0] + sel[0]) / 2 + 20} ${(from[1] + sel[1]) / 2 - 40} ${sel[0]} ${sel[1]}"/>` : ""}${order.map((t) => { const [x, y] = sea(t.at); return `<g class="pin ${t === trip ? "on" : ""}" data-pin="${t.id}" role="button" tabindex="0" aria-label="${esc(t.name)}" aria-pressed="${t === trip}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="ring" r="32"/>${t.photo ? `<image href="photos/${t.photo}.jpg" x="-45" y="-30" width="90" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#c-${t.id})"/>` : ""}<text y="55">${esc(t.name.split("·")[0])}</text></g>`; }).join("")}</svg>`;
      card = `<div class="card"><span class="pic">${pic(trip)}</span><div><b>${esc(trip.name)}</b><p>${esc(trip.line)}</p>${trip.guide ? `<a href="${esc(guideUrl(trip))}" target="_blank" rel="noopener">현지 가이드와 상세 지도</a>` : ""}</div></div>`;
    } else {
      const d = Math.min(day, J.days.length - 1), pts = J.days[d].map((s) => isle(s[4], s[5])), sel = J.days[d][Math.min(stop, pts.length - 1)];
      const vb = [Math.min(...pts.map((p) => p[0])) - 110, Math.min(...pts.map((p) => p[1])) - 150, 0, 0];
      vb[2] = Math.max(...pts.map((p) => p[0])) + 110 - vb[0]; vb[3] = Math.max(...pts.map((p) => p[1])) + 230 - vb[1];
      const k = Math.max(vb[2] / 390, vb[3] / 500); // 확대 정도와 상관없이 핀 크기를 같게
      body = `<svg class="map" viewBox="${vb.map((n) => n.toFixed(0)).join(" ")}" role="group" aria-label="제주 ${d + 1}일차 코스 지도"><use href="#isle"/><path class="way" style="stroke-width:${(2.5 * k).toFixed(1)};stroke-dasharray:${(6 * k).toFixed(1)}" d="M${pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}"/>${pts.map((p, i) => `<g class="pin ${J.days[d][i] === sel ? "on" : ""}" data-stop="${i}" role="button" tabindex="0" aria-label="${esc(J.days[d][i][1])}" aria-pressed="${J.days[d][i] === sel}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${k.toFixed(3)})"><circle class="ring" r="16"/><text class="n" y="5.5">${i + 1}</text></g>`).join("")}</svg>`;
      card = `<div class="card">${sel[3] ? `<span class="pic"><img src="photos/${sel[3]}.jpg" alt=""></span>` : ""}<div><b>${esc(sel[1])}</b><p>${esc(sel[0])}, ${esc(sel[2])}</p><a href="https://map.naver.com/p/search/${encodeURIComponent(sel[1])}" target="_blank" rel="noopener">네이버 지도에서 보기</a></div></div>`;
    }
    screen("map", head("지도", view === "sea" ? "사진을 누르면 여행이 바뀝니다" : `제주 동쪽 ${Math.min(day, J.days.length - 1) + 1}일차`) +
      `<div class="seg" role="group" aria-label="지도 종류"><button type="button" data-scope="sea" aria-pressed="${view === "sea"}">여행지</button><button type="button" data-scope="jeju" aria-pressed="${view === "jeju"}">제주 코스</button></div>${body}${card}`);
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
  function all() { home(); plan(); map(); gate(); tabs(); pass(); }
  /* 넓은 화면에서 누른 휴대폰을 정면으로 세웁니다 */
  function front(s) { const d = s && (s.closest(".fold") || s); $$(".phones>*").forEach((x) => x.classList.toggle("front", x === d)); }
  function go(n) {
    $("#toast").classList.remove("on");
    tab = n; $$(".screen").forEach((s) => s.classList.toggle("on", s.id === "s-" + n));
    if (wide.matches) { const s = $("#s-" + n); front(s); s.querySelector("[aria-current]").focus({ preventScroll: true }); }
    else scrollTo(0, 0);
  }
  /* 화면을 다시 그린 뒤에도 키보드와 스크롤 위치를 지킵니다 */
  function keep(draw, sel) { draw(); const e = $(sel); if (e) e.focus({ preventScroll: true }); }
  function choose(id) { trip = T.find((t) => t.id === id); day = 0; stop = 0; scope = ""; }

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
  const setTime = () => { const s = trip.days[day][+editF.i.value]; editF.t.value = /^\d\d:\d\d$/.test(s[0]) ? s[0] : "06:00"; };
  editF.i.addEventListener("change", setTime);
  editF.addEventListener("submit", (e) => { e.preventDefault(); changes[trip.id + day + "-" + editF.i.value] = { t: editF.t.value, m: editF.m.value.trim() }; $("#edit").close(); plan(); $("#s-plan .new").scrollIntoView({ block: "center" }); toast("손님 일정표에 반영했습니다."); });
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
    else if (d.day) { day = +d.day; stop = 0; keep(() => { plan(); map(); }, `[data-day="${day}"]`); }
    else if (d.scope) { scope = d.scope; keep(map, `[data-scope="${scope}"]`); }
    else if (d.pin) { choose(d.pin); scope = "sea"; keep(all, `[data-pin="${d.pin}"]`); }
    else if (d.stop) { stop = +d.stop; keep(map, `[data-stop="${stop}"]`); }
    else if ("ask" in d) { askF.t.value = trip.id; if (!askF.d.value) askF.d.value = store.get("date"); message(); $("#ask").showModal(); }
    else if ("edit" in d) { editF.i.innerHTML = trip.days[day].map((s, i) => `<option value="${i}">${esc(s[0])} ${esc(s[1])}</option>`).join(""); setTime(); $("#edit").showModal(); }
    else if ("close" in d) b.closest("dialog").close();
    else if ("call" in d) { if (A.tel) location.href = "tel:" + A.tel; else toast("샘플이라 전화는 연결되지 않습니다."); }
    else if (d.soon) toast(d.soon + " 제휴 링크가 들어갈 자리입니다.");
  }
  document.addEventListener("click", press);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-pin],[data-stop]")) { e.preventDefault(); press(e); } });
  document.addEventListener("change", (e) => {
    if (e.target.id === "date") { store.set("date", e.target.value); $("#dday").innerHTML = dday(E[trip.entry], e.target.value); }
    if (e.target.dataset.todo) store.set("todo-" + trip.entry, $$("[data-todo]:checked").map((c) => c.dataset.todo).join(","));
  });
  brand(Q.get("an"), Q.get("at"));
})();
