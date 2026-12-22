(function () {
  "use strict";
  const S = window.SITE, Q = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const won = (n) => n.toLocaleString("ko-KR") + "원";
  const THEMES = ["sea", "citrus", "oreum"];
  const cleanTel = (t) => (t || "").replace(/[^0-9+\-]/g, "").slice(0, 16);
  const A = S.agency;
  let theme = S.theme, proposal = false;

  /* 받침에 맞춰 이/가를 붙입니다 */
  function subject(w) { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 ? "이" : "가"); }

  /* ---- 회사 이름·색 ---- */
  function brand(name, tel, th) {
    if (name) { A.name = name.trim().slice(0, 20); proposal = S.sample; A.tel = cleanTel(tel); }
    if (THEMES.includes(th)) theme = th;
    document.documentElement.dataset.theme = theme;
    $$("[data-an]").forEach((e) => { e.textContent = A.name; });
    document.title = A.name + " | 제주로 오는 길, 제주에서 떠나는 길";
    $("#band").hidden = !S.sample;
    $("#bandText").textContent = proposal ? A.name + " 제안용 시안입니다. 실제 예약은 받지 않습니다." : "홈페이지 제작 샘플입니다. 실제 예약은 받지 않습니다.";
    $("#biz").textContent = `대표 ${A.ceo}, ${A.address}. 전화 ${A.tel || "064-000-0000 (예시)"}. 사업자등록번호 ${A.bizNo}, 관광사업등록 ${A.tourNo}, 통신판매업신고 ${A.mailOrderNo}, ${A.insurance}`;
    $("#terms").textContent = S.sample ? "상품, 가격, 등록 정보는 모두 예시입니다." : "";
    affiliate();
    if (guideOn) phone();
  }
  let tt;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 3200); }
  async function copy(text, ok) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0";
      ($("#set").open ? $("#set") : document.body).append(a); a.select(); const done = document.execCommand("copy"); a.remove();
      if (!done) { toast("복사하지 못했습니다. 내용을 길게 눌러 복사해 주세요."); return false; }
    }
    if (ok) toast(ok);
    return true;
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-call]")) return;
    if (A.tel) location.href = "tel:" + A.tel; else toast("샘플이라 전화는 연결되지 않습니다.");
  });

  /* ---- 지도 ---- */
  const xy = (lat, lng) => [(lng - 126.12) * 1150, (33.60 - lat) * 1150 / 0.83485];
  let course = S.courses[0], day = 0, way = "in";
  (function hills() {
    const [x, y] = xy(33.3617, 126.5292);
    $("#hills").innerHTML = [[150, 62], [98, 40], [48, 19]].map(([a, b]) => `<ellipse class="hill" cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`).join("") + `<text class="hl" x="${x}" y="${y + 7}">한라산</text>`;
  })();
  function curve(p) {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1], [c, e] = p[i], k = i % 2 ? 0.13 : -0.13;
      d += `Q${(a + c) / 2 - (e - b) * k} ${(b + e) / 2 + (c - a) * k} ${c} ${e}`;
    }
    return d;
  }
  function pin(x, y, n, label, cls) {
    const right = x > 690, left = x < 130, small = innerWidth < 821, r = small ? 26 : 19;
    const lx = cls ? 0 : right ? -r - 8 : r + 8;
    const anchor = cls ? (left ? "start" : right ? "end" : "middle") : right ? "end" : "start";
    const ly = cls ? r + 36 : 8;
    return `<g class="pin ${cls || ""}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${r}"/><text class="n" y="${small ? 10 : 7}">${n}</text><text class="l" x="${lx}" y="${ly}" text-anchor="${anchor}">${esc(label)}</text></g>`;
  }
  function drawCourse() {
    const pts = course.days[day].map((s) => xy(s[1], s[2]));
    let h = `<path class="route go" pathLength="1" d="${curve(pts)}"/>`;
    /* 가까운 핀의 이름표가 겹치면 아래 핀을 조금 내립니다 */
    const at = pts.map((p) => [...p]), gap = innerWidth < 821 ? 56 : 42;
    const order = at.map((_, i) => i).sort((a, b) => at[a][1] - at[b][1]);
    order.forEach((i, k) => { for (let m = 0; m < k; m++) { const o = at[order[m]]; if (Math.abs(o[0] - at[i][0]) < 210 && at[i][1] - o[1] < gap) at[i][1] = o[1] + gap; } });
    h += at.map((p, i) => pin(p[0], p[1], i + 1, course.days[day][i][0])).join("");
    return [h, `${course.name} ${day + 1}일차 지도: ` + course.days[day].map((s) => s[0]).join(", ")];
  }
  function drawMap() {
    const [ch, ct] = drawCourse();
    let h = ch;
    $("#cdraw").innerHTML = ch; $("#cmapT").textContent = ct; $("#mapT").textContent = ct;
    $("#big").classList.toggle("far", way === "out");
    if (way === "out") {
      /* 섬을 절반으로 줄여 그리므로 공항 위치도 같이 옮깁니다 */
      const p = xy(33.5070, 126.4928), c = [480 + (p[0] - 480) / 2, 300 + (p[1] - 300) / 2];
      h = S.trips.map((t) => `<path class="route go" pathLength="1" d="${curve([c, t.to])}"/>`).join("") +
        S.trips.map((t, i) => pin(t.to[0], t.to[1], i + 1, t.name, "out")).join("") +
        `<g class="pin"><circle cx="${c[0]}" cy="${c[1]}" r="13"/></g>`;
      $("#mapT").textContent = "제주에서 떠나는 해외여행: " + S.trips.map((t) => t.name).join(", ");
    }
    $("#draw").innerHTML = h;
    $$("[data-way]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.way === way));
  }
  $$("[data-way]").forEach((b) => b.addEventListener("click", () => { way = b.dataset.way; drawMap(); }));
  $("#wayIn").textContent = `코스 ${S.courses.length}개`;
  $("#wayOut").textContent = S.trips.map((t) => t.name.split("·")[0]).join(", ");

  /* ---- 제주 코스 ---- */
  function renderCourse() {
    $("#pick").innerHTML = S.courses.map((c) => `<button type="button" data-c="${c.id}" aria-pressed="${c === course}"><b>${esc(c.name)}</b><em>${esc(c.span)}</em><span>${esc(c.who)}</span></button>`).join("");
    $("#days").innerHTML = course.days.map((_, i) => `<button type="button" data-d="${i}" aria-pressed="${i === day}">${i + 1}일차</button>`).join("");
    $("#stops").innerHTML = course.days[day].map((s, i) => `<li><i>${i + 1}</i><b>${esc(s[0])}</b><a href="https://map.naver.com/p/search/${encodeURIComponent(s[0])}" target="_blank" rel="noopener" aria-label="${esc(s[0])} 네이버 지도에서 보기">지도 보기</a><p>${esc(s[3])}</p></li>`).join("");
    $("#buy").innerHTML = `<div><strong>${won(course.price)}부터</strong><small>1인 예시 가격. ${esc(course.inc)} 포함</small></div><a class="btn" href="#quote" data-ask="${course.id}">이 코스로 문의</a>`;
    way = "in"; drawMap();
  }
  /* 다시 그린 뒤에도 키보드 위치를 지킵니다 */
  $("#pick").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (!b) return; course = S.courses.find((c) => c.id === b.dataset.c); day = 0; renderCourse(); $(`[data-c="${course.id}"]`).focus({ preventScroll: true }); });
  $("#days").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (!b) return; day = +b.dataset.d; renderCourse(); $(`[data-d="${day}"]`).focus({ preventScroll: true }); });

  /* ---- 해외 ---- */
  $("#passes").innerHTML = S.trips.map((t) => `<article class="pass"><div><div class="fly"><span>CJU</span><svg viewBox="0 0 60 20" preserveAspectRatio="none" aria-hidden="true"><path d="M2 17Q30-6 58 17" fill="none" stroke="var(--accent)" stroke-width="4" vector-effect="non-scaling-stroke"/></svg><span>${esc(t.code)}</span></div><p>제주 출발, ${esc(t.via)}</p></div><div><h3>${esc(t.name)} ${esc(t.span)}</h3><ul>${t.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div><div class="end"><strong>${won(t.price)}부터 <small style="font:400 15px Pretendard">예시</small></strong><a class="btn" href="#quote" data-ask="${t.id}">이 여행 문의</a><a data-guide="${t.id}" target="_blank" rel="noopener">현지 가이드 열기</a></div></article>`).join("");
  function guideUrl(t, embed) {
    const u = new URL(t.guide); u.searchParams.set("an", A.name); if (A.tel) u.searchParams.set("at", A.tel); if (embed) u.searchParams.set("embed", "1");
    return u.href;
  }
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-guide]"); if (g) g.href = guideUrl(S.trips.find((t) => t.id === g.dataset.guide));
    const a = e.target.closest("[data-ask]"); if (a) { $("#qc").value = a.dataset.ask; message(); }
  });
  $$("[data-guide]").forEach((g) => { g.href = S.trips.find((t) => t.id === g.dataset.guide).guide; });

  /* ---- 손님 일정표 ---- */
  let plan = { t: "10:00", p: "호텔 1층 로비", m: "" }, changed = false, guideOn = false;
  function phone() {
    const pb = $("#pb");
    $$("[data-pt]").forEach((b) => b.setAttribute("aria-pressed", (b.dataset.pt === "guide") === guideOn));
    pb.classList.toggle("g", guideOn);
    if (guideOn) { const f = document.createElement("iframe"); f.title = "다낭 현지 가이드"; f.src = guideUrl(S.trips[0], true); pb.replaceChildren(f); return; }
    const n = changed ? "new" : "";
    pb.innerHTML = `<p class="st">${changed ? "방금 바뀐 내용이 있습니다" : "오늘도 즐거운 여행 되세요"}</p><ul>${plan.m ? `<li class="${n}"><b>안내</b><span>${esc(plan.m)}</span></li>` : ""}<li class="${n}"><b>${esc(plan.t)}</b><span>${esc(plan.p)} 집합</span><p>전용 차량으로 출발합니다</p></li><li><b>12:00</b><span>점심, 반쎄오</span></li><li><b>14:00</b><span>바구니배 체험</span><p>모자와 선크림을 챙겨 주세요</p></li><li><b>16:00</b><span>호이안 구시가지</span></li><li><b>18:30</b><span>야경과 소원배</span></li><li><b>20:00</b><span>저녁 식사 후 호텔</span></li></ul>`;
    pb.scrollTop = 0;
  }
  $("#desk").addEventListener("submit", (e) => { e.preventDefault(); const f = new FormData(e.target); plan = { t: f.get("t"), p: f.get("p"), m: f.get("m").trim() }; changed = true; guideOn = false; phone(); toast("손님 일정표에 반영했습니다."); if (innerWidth < 821) $(".phone").scrollIntoView({ block: "center" }); });
  $$("[data-pt]").forEach((b) => b.addEventListener("click", () => { guideOn = b.dataset.pt === "guide"; phone(); }));

  /* ---- 견적 ---- */
  $("#qc").innerHTML = `<optgroup label="제주 여행">${S.courses.map((c) => `<option value="${c.id}">${esc(c.name)} ${esc(c.span)}</option>`).join("")}</optgroup><optgroup label="해외여행">${S.trips.map((c) => `<option value="${c.id}">${esc(c.name)} ${esc(c.span)}</option>`).join("")}</optgroup><option value="etc">아직 정하지 않았습니다</option>`;
  function message() {
    const f = new FormData($("#qf")), d = f.get("d"), n = Math.min(200, Math.max(1, parseInt(f.get("n"), 10) || 1));
    const day = d ? new Date(d + "T00:00").toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }) : "아직 정하지 않음";
    $("#msg").textContent = `안녕하세요. 여행 견적을 문의합니다.\n\n상품: ${$("#qc").selectedOptions[0].textContent}\n출발일: ${day}\n인원: ${n}명\n차량: ${f.get("v")}\n중요한 점: ${f.get("w")}`;
  }
  $("#qf").addEventListener("input", message); $("#qf").addEventListener("submit", (e) => e.preventDefault());
  if (A.kakao) { $("#send").textContent = "복사하고 카카오톡 열기"; }
  $("#send").addEventListener("click", async () => { const ok = await copy($("#msg").textContent, "문의 내용을 복사했습니다."); if (ok && A.kakao) window.open(A.kakao, "_blank", "noopener"); });

  /* ---- 제휴 ---- */
  function affiliate() {
    const F = S.affiliate, box = $("#prep");
    if (!box) return;
    if (!F.on || Q.get("aff") === "0") { box.remove(); return; }
    $("#dis").textContent = `제휴 링크입니다. 아래 링크로 예약하거나 구매하면 ${subject(F.owner)} 수수료를 받습니다.`;
    $("#aff").innerHTML = F.items.filter((i) => !(i.own && proposal)).map((i) => {
      const body = `<b>${esc(i.title)}</b><span>${esc(i.note)}</span>`, live = /^https:\/\//.test(i.url);
      return live ? `<a href="${esc(i.url)}" target="_blank" rel="noopener sponsored">${body}<u>${esc(i.brand)}에서 보기</u></a>` : `<button type="button" data-soon="${esc(i.brand)}">${body}<u>${esc(i.brand)} 연결 준비 중</u></button>`;
    }).join("");
  }
  $("#aff").addEventListener("click", (e) => { const b = e.target.closest("[data-soon]"); if (b) toast(b.dataset.soon + " 제휴 링크가 들어갈 자리입니다."); });

  /* ---- 시안 만들기 ---- */
  const dlg = $("#set"), sf = $("#sf");
  $("#openSet").addEventListener("click", () => { sf.an.value = proposal ? A.name : ""; sf.at.value = A.tel; sf.theme.value = theme; dlg.showModal(); });
  $("#ideas").innerHTML = (S.nameIdeas || []).map((n) => `<button type="button">${esc(n)}</button>`).join("");
  $("#ideas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) sf.an.value = b.textContent; });
  $("#closeSet").addEventListener("click", () => dlg.close());
  const link = () => { const u = new URL(location.href.split(/[?#]/)[0]); u.searchParams.set("an", sf.an.value.trim()); const t = cleanTel(sf.at.value); if (t) u.searchParams.set("at", t); u.searchParams.set("theme", sf.theme.value); if (Q.get("aff") === "0") u.searchParams.set("aff", "0"); return u.href; };
  sf.addEventListener("submit", (e) => { e.preventDefault(); if (!sf.an.value.trim()) return; brand(sf.an.value, sf.at.value, sf.theme.value); try { history.replaceState(null, "", link()); } catch (x) { /* 미리보기 창에서는 주소를 바꿀 수 없습니다 */ } dlg.close(); scrollTo(0, 0); });
  $("#copyLink").addEventListener("click", () => { if (sf.an.reportValidity() && sf.an.value.trim()) copy(link(), "시안 링크를 복사했습니다."); });

  brand(Q.get("an"), Q.get("at"), Q.get("theme"));
  renderCourse(); phone(); message();
  let small = innerWidth < 821; addEventListener("resize", () => { const s = innerWidth < 821; if (s !== small) { small = s; drawMap(); } });
})();
