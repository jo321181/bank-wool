// 前端逻辑：加载 offers.json，按排序/筛选渲染卡片
// 会员态：localStorage 标记，解锁「区域活动 + 抢券提醒 + 去广告」
let DATA = { offers: [] };
let activeTags = new Set();
let sortKey = "score";
let keyword = "";
let region = localStorage.getItem("bw_region") || "全国";
let isMember = localStorage.getItem("bw_member") === "1";
let myBanks = new Set(JSON.parse(localStorage.getItem("bw_mybanks") || "[]"));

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
  // 优先读同域 offers.json（兼容 github.io / jsDelivr / 自定义域名），失败回退 raw
  return fetch("offers.json?t=" + Date.now())
    .then(r => { if (!r.ok) throw new Error("local fail"); return r.json(); })
    .then(d => { DATA = d; render(); })
    .catch(() => fetch("https://raw.githubusercontent.com/jo321181/bank-wool/master/offers.json?t=" + Date.now()).then(r => r.json()).then(d => { DATA = d; render(); }));
}

function render(){
  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  document.getElementById("updated").textContent = DATA.updated_at ? "更新于 " + DATA.updated_at : "";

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
    // 区域逻辑：免费用户只看全国；会员可看全国+定位省市区域活动
    if (o.region && o.region !== "全国"){
      if (region === "全国") {
        // 全国模式：非会员隐藏区域活动，会员可见全部
        if (!isMember) return false;
      } else {
        // 选了具体区域：会员可见匹配项，非会员隐藏
        if (!isMember) return false;
        // 匹配：精确、或市属于该省、或省包含该市
        if (o.region !== region && !regionIncludes(o.region, region) && !regionIncludes(region, o.region)) return false;
      }
    }
    // 我的卡筛选：如果用户选了银行，只显示这些银行的优惠
    if (myBanks.size && !myBanks.has(o.bank)) return false;
    return true;
  });
  arr.sort((a,b) => (b[sortKey]||0) - (a[sortKey]||0));

  // 更新统计（放在 arr 定义之后，避免 ReferenceError）
  document.getElementById("stat").textContent = myBanks.size
    ? `已选 ${myBanks.size} 家卡 · 共 ${arr.length} 条相关`
    : `共 ${DATA.offer_count || 0} 条 · 覆盖 ${DATA.bank_count || 0} 家银行`;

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

// 区域包含判断：a="浙江省" b="杭州市" → true（杭州属浙江）
function regionIncludes(a, b){
  if (!a || !b || a === b) return a === b;
  const clean = s => s.replace(/省|市|自治区|特别行政区|壮族|回族|维吾尔|地区/g, "");
  const ca = clean(a), cb = clean(b);
  // 省匹配市：如 浙江 包含 杭州（需省名映射，这里用简单包含）
  const provCities = {
    "浙江":["杭州","宁波","温州","绍兴","嘉兴","湖州","金华","台州","衢州","丽水","舟山"],
    "广东":["广州","深圳","东莞","佛山","珠海","中山","惠州","汕头","江门","湛江","茂名","肇庆"],
    "上海":["上海"],
    "北京":["北京"],
    "江苏":["南京","苏州","无锡","常州","南通","徐州","扬州","泰州","盐城","淮安","连云港","宿迁","镇江"],
    "四川":["成都","绵阳","德阳","南充","宜宾","泸州","乐山"],
    "湖北":["武汉","宜昌","襄阳","荆州","黄冈"],
    "湖南":["长沙","株洲","湘潭","衡阳","岳阳","常德"],
    "山东":["济南","青岛","烟台","潍坊","临沂","淄博","威海"],
    "福建":["福州","厦门","泉州","漳州","莆田","宁德"],
    "河南":["郑州","洛阳","开封","新乡","南阳"],
    "河北":["石家庄","唐山","保定","廊坊","邯郸","秦皇岛"],
    "辽宁":["沈阳","大连","鞍山","抚顺","锦州"],
    "陕西":["西安","宝鸡","咸阳","渭南"],
    "安徽":["合肥","芜湖","蚌埠","安庆","黄山"],
    "江西":["南昌","赣州","九江","上饶","宜春"],
    "重庆":["重庆"],
    "天津":["天津"],
    "云南":["昆明","大理","丽江","曲靖"],
    "广西":["南宁","柳州","桂林","北海"],
    "山西":["太原","大同","临汾","运城"],
    "黑龙江":["哈尔滨","齐齐哈尔","大庆"],
    "吉林":["长春","吉林","延边"],
    "贵州":["贵阳","遵义","六盘水"],
    "甘肃":["兰州","天水","酒泉"],
    "海南":["海口","三亚"],
    "内蒙古":["呼和浩特","包头","鄂尔多斯"],
    "新疆":["乌鲁木齐","喀什","伊犁"],
    "西藏":["拉萨","日喀则"],
    "宁夏":["银川","石嘴山"],
    "青海":["西宁","海东"]
  };
  for (const prov in provCities){
    if (ca.includes(prov) || cb.includes(prov)){
      const cities = provCities[prov];
      const aIsProv = ca.includes(prov), bIsProv = cb.includes(prov);
      if (aIsProv && cities.some(c => cb.includes(c))) return true;
      if (bIsProv && cities.some(c => ca.includes(c))) return true;
    }
  }
  return false;
}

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
setupLocate();
setupInstall();
setupCards();

// 定位功能（多级兜底：腾讯地图 → 高德地图 → IP定位 → 手选）
function setupLocate(){
  const btn = document.getElementById("locate");
  btn.onclick = () => {
    btn.textContent = "📍 定位中…";
    // 先尝试 GPS 定位
    if (navigator.geolocation){
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        // 优先用高德地图逆地理编码（key2备用）
        reverseGeoGA(latitude, longitude)
          .then(r => { if (r) { setRegion(r); } else { return reverseGeoTX(latitude, longitude); } })
          .then(r => { if (r) { setRegion(r); } else { ipLocate(); } })
          .catch(() => ipLocate());
      }, () => {
        // GPS被拒绝或失败 → IP定位
        ipLocate();
      }, { timeout: 8000, enableHighAccuracy: false });
    } else {
      // 无GPS → IP定位
      ipLocate();
    }
  };
}

// 高德地图逆地理编码（免费key）
function reverseGeoGA(lat, lng){
  const key = "a3dd1060a7fef24310b1c349f4f3d25f"; // 高德Web服务key
  return fetch(`https://restapi.amap.com/v3/geocode/regeo?location=${lng},${lat}&key=${key}`)
    .then(r => r.json())
    .then(d => {
      if (d.status === "1" && d.regeocode){
        const addr = d.regeocode.addressComponent;
        const city = addr.city || addr.province || "";
        const prov = addr.province || "";
        const matched = matchRegion(city) || matchRegion(prov);
        return matched || (prov ? prov.replace(/省|市|自治区|特别行政区|壮族|回族|维吾尔/g,"") + "省" : null);
      }
      return null;
    })
    .catch(() => null);
}

// 腾讯地图逆地理编码（备用）
function reverseGeoTX(lat, lng){
  return fetch(`https://apis.map.qq.com/ws/geocoder/v1/?location=${lat},${lng}&key=OB4BZ-D4W3U-B7VVO-4PJWW-6TKDJ-WPB77`)
    .then(r => r.json())
    .then(d => {
      if (d.status === 0){
        const addr = d.result.address_component;
        const city = addr.city || addr.province || "";
        const prov = addr.province || "";
        return matchRegion(city) || matchRegion(prov) || null;
      }
      return null;
    })
    .catch(() => null);
}

// IP定位兜底（不需用户授权）
function ipLocate(){
  const btn = document.getElementById("locate");
  btn.textContent = "📍 IP定位中…";
  // 用高德IP定位
  fetch("https://restapi.amap.com/v3/ip?key=a3dd1060a7fef24310b1c349f4f3d25f")
    .then(r => r.json())
    .then(d => {
      if (d.status === "1" && (d.province || d.city)){
        const prov = d.province || "";
        const city = d.city || "";
        const matched = matchRegion(city) || matchRegion(prov);
        if (matched){
          setRegion(matched);
        } else if (prov){
          // 即使不在区域列表也设为省份
          const shortProv = prov.replace(/省|市|自治区|特别行政区|壮族|回族|维吾尔/g,"");
          setRegion(shortProv + "省");
        } else {
          showRegionPicker();
        }
      } else {
        showRegionPicker();
      }
    })
    .catch(() => showRegionPicker());
}

// 设置区域并更新UI
function setRegion(r){
  region = r;
  localStorage.setItem("bw_region", region);
  if (regionSel) regionSel.value = region;
  const btn = document.getElementById("locate");
  if (btn) btn.textContent = "📍 " + region;
  render();
}

// 手动选省弹窗（用现有的region下拉 + 提示）
function showRegionPicker(){
  const btn = document.getElementById("locate");
  if (btn) btn.textContent = "📍 手选城市";
  const rs = document.getElementById("region");
  if (rs){ rs.focus(); }
  alert("定位失败，请在下方「区域」下拉框选择你的省份/城市");
}
function matchRegion(name){
  if (!name) return "";
  const opts = regionSel ? [...regionSel.options].map(o => o.value) : [];
  // 精确匹配
  let m = opts.find(o => o !== "全国" && name.includes(o));
  if (m) return m;
  // 省名映射：如"广东省"→匹配"广东"
  const short = name.replace(/省|市|自治区|特别行政区|壮族|回族|维吾尔/g, "");
  m = opts.find(o => o !== "全国" && (short.includes(o) || o.includes(short)));
  return m || "";
}

// 添加到桌面引导
function setupInstall(){
  const modal = document.getElementById("installmodal");
  const steps = document.getElementById("installsteps");
  const ua = navigator.userAgent;
  let html = "";
  if (/iPhone|iPad|iPod/i.test(ua)){
    html = `<div class="step"><b>iPhone/iPad（Safari）</b><br>① 点底部 <b>分享按钮</b>（⬆️方框图标）<br>② 滑动选 <b>「添加到主屏幕」</b><br>③ 点 <b>「添加」</b>，桌面出现图标</div>`;
  } else if (/Edg/i.test(ua)){
    html = `<div class="step"><b>安卓 Edge 浏览器</b><br>① 点屏幕<b>底部中间「⋯」</b><br>② 菜单<b>往下滑</b>，点 <b>「添加到主屏幕」</b><br>③ 可改名 → 点 <b>「添加」</b><br>⚠️ 找不到这选项？去手机【设置→应用→Edge→权限→桌面快捷方式】设为「允许」</div>`;
  } else if (/Chrome/i.test(ua)){
    html = `<div class="step"><b>安卓 Chrome 浏览器</b><br>① 点右上角 <b>「⋮」</b><br>② 点 <b>「添加到主屏幕」</b><br>③ 点 <b>「添加」</b>，桌面出现图标</div>`;
  } else {
    html = `<div class="step"><b>通用方法</b><br>① 点浏览器菜单（⋯或≡）<br>② 找 <b>「添加到主屏幕」</b><br>③ 点添加，桌面出现图标<br>⚠️ 找不到？去手机【设置→应用→你的浏览器→权限→桌面快捷方式】设为「允许」</div>`;
  }
  html += `<div class="step" style="color:var(--sub);font-size:12px">加完后点开就是全屏APP，无地址栏无广告，跟真APP一样。</div>`;
  steps.innerHTML = html;
  document.getElementById("install").onclick = () => { modal.hidden = false; };
  document.getElementById("installclose").onclick = () => { modal.hidden = true; };
  modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });
}

// 我的卡筛选
function setupCards(){
  const modal = document.getElementById("cardsmodal");
  const list = document.getElementById("cardslist");
  const btn = document.getElementById("mycards");
  btn.onclick = () => {
    // 从数据提取所有银行
    const banks = [...new Set(DATA.offers.map(o => o.bank))].sort();
    list.innerHTML = banks.map(b => {
      const count = DATA.offers.filter(o => o.bank === b).length;
      return `<label><input type="checkbox" value="${esc(b)}" ${myBanks.has(b)?"checked":""}><span>${esc(b)} <small style="color:var(--sub)">(${count}条)</small></span></label>`;
    }).join("");
    modal.hidden = false;
  };
  document.getElementById("cardsall").onclick = () => {
    list.querySelectorAll("input").forEach(c => c.checked = true);
  };
  document.getElementById("cardsnone").onclick = () => {
    list.querySelectorAll("input").forEach(c => c.checked = false);
  };
  document.getElementById("cardssave").onclick = () => {
    myBanks = new Set([...list.querySelectorAll("input:checked")].map(c => c.value));
    localStorage.setItem("bw_mybanks", JSON.stringify([...myBanks]));
    btn.textContent = myBanks.size ? `💳 我的卡(${myBanks.size})` : "💳 我的卡(只看相关)";
    modal.hidden = true;
    render();
  };
  document.getElementById("cardsclose").onclick = () => { modal.hidden = true; };
  modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });
  // 初始按钮文字
  btn.textContent = myBanks.size ? `💳 我的卡(${myBanks.size})` : "💳 我的卡(只看相关)";
}
