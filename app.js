// 前端逻辑：加载 offers.json，按排序/筛选渲染卡片
// 会员态：localStorage 标记，解锁「区域活动 + 抢券提醒 + 去广告」
let DATA = { offers: [] };
let activeTags = new Set();
let sortKey = "score";
let keyword = "";
let region = localStorage.getItem("bw_region") || "全国";
let isMember = localStorage.getItem("bw_member") === "1";

// 激活码弹窗逻辑
function setupActivate(){
  const modal = document.getElementById("actmodal");
  const open = () => { modal.hidden = false; };
  const close = () => { modal.hidden = true; document.getElementById("actmsg").textContent = ""; };
  document.getElementById("actclose").onclick = close;
  modal.addEventListener("click", e => { if (e.target === modal) close(); });
  // 会员条点击打开（无论是否已激活，未激活则引导）
  const mb = document.getElementById("memberbar");
  mb.addEventListener("click", e => {
    if (!isMember) open();
  });
  document.getElementById("actbtn").onclick = () => {
    const code = document.getElementById("actcode").value;
    const msg = document.getElementById("actmsg");
    if (window.BW && window.BW.verifyCode(code)){
      localStorage.setItem("bw_member", "1");
      isMember = true;
      msg.style.color = "var(--green)";
      msg.textContent = "✓ 激活成功！已解锁全部会员权益";
      setTimeout(() => { close(); render(); }, 900);
    } else {
      msg.style.color = "var(--acc)";
      msg.textContent = "✗ 激活码无效，请检查或去闲鱼购买";
    }
  };
}

function fmtStars(n){ return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); }

function loadData(){
  // 优先读 GitHub raw 最新数据（每日抓取推回后实时生效），失败回退本地
  const RAW = "https://raw.githubusercontent.com/jo321181/bank-wool/master/offers.json";
  return fetch(RAW + "?t=" + Date.now())
    .then(r => { if (!r.ok) throw new Error("raw fail"); return r.json(); })
    .then(d => { DATA = d; render(); })
    .catch(() => fetch("offers.json?t=" + Date.now()).then(r => r.json()).then(d => { DATA = d; render(); }));
}

function render(){
  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  document.getElementById("updated").textContent = DATA.updated_at ? "更新于 " + DATA.updated_at : "";
  document.getElementById("stat").textContent =
    `共 ${DATA.offer_count || 0} 条 · 覆盖 ${DATA.bank_count || 0} 家银行`;

  document.getElementById("memberbar").innerHTML = isMember
    ? `<span class="mb on">● 会员已解锁（区域活动+抢券提醒）</span>`
    : `<span class="mb">区域活动/抢券提醒为会员专享 · <a href="xianyu.html">9.9元开通 ↗</a></span>`;

  // 标签栏
  const allTags = new Set();
  DATA.offers.forEach(o => (o.tags||[]).forEach(t => allTags.add(t)));
  const tagbar = document.getElementById("tagbar");
  tagbar.innerHTML = "";
  [...allTags].slice(0, 10).forEach(t => {
    const b = document.createElement("button");
    b.className = "t" + (activeTags.has(t) ? " on" : "");
    b.textContent = t;
    b.onclick = () => { activeTags.has(t) ? activeTags.delete(t) : activeTags.add(t); render(); };
    tagbar.appendChild(b);
  });

  // 区域选择
  const regionSel = document.getElementById("region");
  if (regionSel && regionSel.options.length <= 1){
    const regions = ["全国", ...new Set(DATA.offers.map(o => o.region).filter(Boolean))];
    regions.forEach(r => { const op = document.createElement("option"); op.value = r; op.textContent = r; regionSel.appendChild(op); });
    regionSel.value = region;
  }

  // 过滤 + 排序
  let arr = DATA.offers.filter(o => {
    if (activeTags.size && !(o.tags||[]).some(t => activeTags.has(t))) return false;
    if (keyword){
      const hay = (o.bank + o.title + o.content + o.condition + (o.tags||[]).join("")).toLowerCase();
      if (!hay.includes(keyword.toLowerCase())) return false;
    }
    // 区域逻辑：免费用户只看全国/无区域标注；会员可看所有
    if (!isMember && o.region && o.region !== "全国"){
      if (region === "全国" || o.region !== region) return false;
    }
    if (isMember && region !== "全国" && o.region && o.region !== "全国" && o.region !== region) return false;
    return true;
  });
  arr.sort((a,b) => (b[sortKey]||0) - (a[sortKey]||0));

  if (!arr.length){ empty.hidden = false; list.innerHTML = ""; return; }
  empty.hidden = true;

  list.innerHTML = arr.map((o, i) => {
    const top = i < 3;
    const rankCls = i === 0 ? "rank" : i === 1 ? "rank r2" : i === 2 ? "rank r3" : "rank";
    const rankTxt = i === 0 ? "TOP1" : i === 1 ? "TOP2" : i === 2 ? "TOP3" : (i + 1);
    const isReg = o.region && o.region !== "全国";
    const regBadge = isReg ? `<span class="rb">${esc(o.region)}</span>` : "";
    const lock = (!isMember && isReg) ? `<span class="lock">🔒会员</span>` : "";
    const tags = (o.tags||[]).map(t => `<span class="tag">${esc(t)}</span>`).join("");
    const src = o.source ? `<a class="src" href="${esc(o.source)}" target="_blank" rel="noopener">来源 ↗</a>` : "";
    return `<article class="card">
      <span class="${rankCls}">${rankTxt}</span>
      <span class="bank">${esc(o.bank||"")}</span>${regBadge}${lock}
      <h3>${esc(o.title||"")}</h3>
      <div class="content">${esc(o.content||"")}</div>
      ${o.condition ? `<div class="cond">门槛：${esc(o.condition)}</div>` : ""}
      <div class="tags">${tags}</div>
      <div class="meta">
        <span class="badge v">划算 ${fmtStars(o.value||1)}</span>
        <span class="badge c">方便 ${fmtStars(o.convenience||1)}</span>
        ${src}
      </div>
    </article>`;
  }).join("");
}

function esc(s){ return String(s||"").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }

// 事件
document.querySelectorAll(".sort").forEach(b => {
  b.onclick = () => {
    document.querySelectorAll(".sort").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    sortKey = b.dataset.sort;
    render();
  };
});
document.getElementById("search").addEventListener("input", e => { keyword = e.target.value; render(); });
const regionSel = document.getElementById("region");
if (regionSel){
  regionSel.addEventListener("change", e => { region = e.target.value; localStorage.setItem("bw_region", region); render(); });
}
document.getElementById("refresh").onclick = () => {
  const btn = document.getElementById("refresh");
  btn.textContent = "刷新中…";
  setTimeout(() => { btn.textContent = "↻ 刷新今日"; loadData(); }, 500);
};

loadData();
setupActivate();
