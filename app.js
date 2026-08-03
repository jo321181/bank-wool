// 前端逻辑：加载 offers.json，按排序/筛选渲染卡片
// 会员态：localStorage 标记，解锁「区域活动 + 抢券提醒 + 去广告」
const APP_VERSION = "v8-20260803";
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
  // 页脚显示版本号（确认是否更新成功）
  const verEl = document.getElementById("appver");
  if (verEl) verEl.textContent = APP_VERSION;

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

  // 区域选择（全国省份 + 主要地级市，按省分组）
  const regionSel = document.getElementById("region");
  const PROVINCE_CITIES = {
    "北京": ["北京"],
    "天津": ["天津"],
    "上海": ["上海"],
    "重庆": ["重庆"],
    "广东": ["广州","深圳","东莞","佛山","珠海","中山","惠州","汕头","江门","湛江","茂名","肇庆"],
    "浙江": ["杭州","宁波","温州","绍兴","嘉兴","湖州","金华","台州","衢州","丽水","舟山"],
    "江苏": ["南京","苏州","无锡","常州","南通","徐州","扬州","泰州","盐城","淮安","连云港","宿迁","镇江"],
    "山东": ["济南","青岛","烟台","潍坊","临沂","淄博","威海","济宁","泰安","日照","聊城","德州"],
    "河南": ["郑州","洛阳","开封","新乡","南阳","信阳","许昌","平顶山","安阳","焦作","商丘","周口"],
    "四川": ["成都","绵阳","德阳","南充","宜宾","泸州","乐山","自贡","内江","遂宁"],
    "湖北": ["武汉","宜昌","襄阳","荆州","黄冈","十堰","孝感","荆门","鄂州","黄石"],
    "湖南": ["长沙","株洲","湘潭","衡阳","岳阳","常德","郴州","益阳","永州","怀化"],
    "河北": ["石家庄","唐山","保定","廊坊","邯郸","秦皇岛","张家口","承德","沧州","衡水","邢台"],
    "福建": ["福州","厦门","泉州","漳州","莆田","宁德","龙岩","三明","南平"],
    "安徽": ["合肥","芜湖","蚌埠","安庆","黄山","马鞍山","阜阳","宿州","滁州","六安"],
    "江西": ["南昌","赣州","九江","上饶","宜春","吉安","抚州","萍乡","新余","鹰潭"],
    "辽宁": ["沈阳","大连","鞍山","抚顺","锦州","营口","丹东","盘锦","本溪","铁岭"],
    "陕西": ["西安","宝鸡","咸阳","渭南","汉中","延安","榆林","安康","商洛"],
    "山西": ["太原","大同","临汾","运城","长治","晋城","忻州","吕梁","阳泉","朔州"],
    "云南": ["昆明","大理","丽江","曲靖","红河","玉溪","楚雄","文山","普洱","保山"],
    "广西": ["南宁","柳州","桂林","北海","玉林","梧州","钦州","贵港","百色","河池"],
    "贵州": ["贵阳","遵义","六盘水","安顺","毕节","铜仁","凯里","都匀","兴义"],
    "黑龙江": ["哈尔滨","齐齐哈尔","大庆","牡丹江","佳木斯","绥化","黑河","鸡西","鹤岗"],
    "吉林": ["长春","吉林","延边","四平","通化","白山","松原","白城","辽源"],
    "甘肃": ["兰州","天水","酒泉","庆阳","武威","张掖","定西","平凉","陇南"],
    "海南": ["海口","三亚","三沙","儋州"],
    "内蒙古": ["呼和浩特","包头","鄂尔多斯","赤峰","通辽","呼伦贝尔","巴彦淖尔","乌兰察布"],
    "新疆": ["乌鲁木齐","喀什","伊犁","昌吉","阿克苏","和田","哈密","石河子"],
    "西藏": ["拉萨","日喀则","昌都","林芝","山南","那曲"],
    "宁夏": ["银川","石嘴山","吴忠","固原","中卫"],
    "青海": ["西宁","海东","海西","玉树","果洛"]
  };
  if (regionSel && regionSel.options.length <= 1){
    // 数据中已有的区域（如"上海市""广东省"）
    const dataRegions = new Set(DATA.offers.map(o => o.region).filter(Boolean).filter(r => r !== "全国"));
    const merged = ["全国"];
    const seen = new Set(["全国"]);
    // 先放数据中的区域
    [...dataRegions].sort().forEach(r => { if (!seen.has(r)){ merged.push(r); seen.add(r); } });
    // 用optgroup按省分组，放入省份和城市
    Object.keys(PROVINCE_CITIES).forEach(prov => {
      const group = document.createElement("optgroup");
      group.label = prov;
      // 省份本身
      if (!seen.has(prov)){ const op = document.createElement("option"); op.value = prov; op.textContent = prov; group.appendChild(op); seen.add(prov); }
      // 省下辖城市
      PROVINCE_CITIES[prov].forEach(city => {
        if (!seen.has(city)){ const op = document.createElement("option"); op.value = city; op.textContent = city; group.appendChild(op); seen.add(city); }
      });
      regionSel.appendChild(group);
    });
    // 如果数据中的区域还没加入（可能不在PROVINCE_CITIES里），追加到末尾
    [...dataRegions].sort().forEach(r => { if (!seen.has(r)){ const op = document.createElement("option"); op.value = r; op.textContent = r; regionSel.appendChild(op); seen.add(r); } });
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
// 也处理 a="河南省" b="郑州" → true
function regionIncludes(a, b){
  if (!a || !b || a === b) return a === b;
  const clean = s => s.replace(/省|市|自治区|特别行政区|壮族|回族|维吾尔|地区/g, "");
  const ca = clean(a), cb = clean(b);
  // 直接包含关系（如"广东"包含"广州"？不是，用映射表更准确）
  // 用 CITY_TO_PROVINCE 查表：如果城市b属于省份a
  if (CITY_TO_PROVINCE[cb] && CITY_TO_PROVINCE[cb] === ca) return true;
  if (CITY_TO_PROVINCE[ca] && CITY_TO_PROVINCE[ca] === cb) return true;
  // 反向：a是城市，b是省份
  // 省份名直接包含城市名（不太可能，跳过）
  // 兼容旧逻辑：省名包含
  const provCities = {
    "浙江":["杭州","宁波","温州","绍兴","嘉兴","湖州","金华","台州","衢州","丽水","舟山"],
    "广东":["广州","深圳","东莞","佛山","珠海","中山","惠州","汕头","江门","湛江","茂名","肇庆"],
    "上海":["上海"],"北京":["北京"],"重庆":["重庆"],"天津":["天津"],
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

// 定位功能（以IP定位为主，定位到地级市级别）
function setupLocate(){
  const btn = document.getElementById("locate");
  btn.onclick = () => {
    btn.textContent = "📍 定位中…";
    // 直接用IP定位（最可靠，不弹授权框，手机端体验最好）
    ipLocate();
    // 同时尝试GPS（如果有权限，结果更精确，会覆盖IP结果）
    if (navigator.geolocation){
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        reverseGeo({ lat: latitude, lng: longitude })
          .then(r => { if (r) setRegion(r); })
          .catch(() => {});
      }, () => {}, { timeout: 6000, enableHighAccuracy: false });
    }
  };
}

// 城市→省份映射表（用于城市定位后匹配省级数据）
const CITY_TO_PROVINCE = {
  "广州":"广东","深圳":"广东","东莞":"广东","佛山":"广东","珠海":"广东","中山":"广东","惠州":"广东","汕头":"广东","江门":"广东","湛江":"广东","茂名":"广东","肇庆":"广东",
  "杭州":"浙江","宁波":"浙江","温州":"浙江","绍兴":"浙江","嘉兴":"浙江","湖州":"浙江","金华":"浙江","台州":"浙江","衢州":"浙江","丽水":"浙江","舟山":"浙江",
  "南京":"江苏","苏州":"江苏","无锡":"江苏","常州":"江苏","南通":"江苏","徐州":"江苏","扬州":"江苏","泰州":"江苏","盐城":"江苏","淮安":"江苏","连云港":"江苏","宿迁":"江苏","镇江":"江苏",
  "济南":"山东","青岛":"山东","烟台":"山东","潍坊":"山东","临沂":"山东","淄博":"山东","威海":"山东","济宁":"山东","泰安":"山东","日照":"山东","聊城":"山东","德州":"山东",
  "郑州":"河南","洛阳":"河南","开封":"河南","新乡":"河南","南阳":"河南","信阳":"河南","许昌":"河南","平顶山":"河南","安阳":"河南","焦作":"河南","商丘":"河南","周口":"河南",
  "成都":"四川","绵阳":"四川","德阳":"四川","南充":"四川","宜宾":"四川","泸州":"四川","乐山":"四川","自贡":"四川","内江":"四川","遂宁":"四川",
  "武汉":"湖北","宜昌":"湖北","襄阳":"湖北","荆州":"湖北","黄冈":"湖北","十堰":"湖北","孝感":"湖北","荆门":"湖北","鄂州":"湖北","黄石":"湖北",
  "长沙":"湖南","株洲":"湖南","湘潭":"湖南","衡阳":"湖南","岳阳":"湖南","常德":"湖南","郴州":"湖南","益阳":"湖南","永州":"湖南","怀化":"湖南",
  "石家庄":"河北","唐山":"河北","保定":"河北","廊坊":"河北","邯郸":"河北","秦皇岛":"河北","张家口":"河北","承德":"河北","沧州":"河北","衡水":"河北","邢台":"河北",
  "福州":"福建","厦门":"福建","泉州":"福建","漳州":"福建","莆田":"福建","宁德":"福建","龙岩":"福建","三明":"福建","南平":"福建",
  "合肥":"安徽","芜湖":"安徽","蚌埠":"安徽","安庆":"安徽","黄山":"安徽","马鞍山":"安徽","阜阳":"安徽","宿州":"安徽","滁州":"安徽","六安":"安徽",
  "南昌":"江西","赣州":"江西","九江":"江西","上饶":"江西","宜春":"江西","吉安":"江西","抚州":"江西","萍乡":"江西","新余":"江西","鹰潭":"江西",
  "沈阳":"辽宁","大连":"辽宁","鞍山":"辽宁","抚顺":"辽宁","锦州":"辽宁","营口":"辽宁","丹东":"辽宁","盘锦":"辽宁","本溪":"辽宁","铁岭":"辽宁",
  "西安":"陕西","宝鸡":"陕西","咸阳":"陕西","渭南":"陕西","汉中":"陕西","延安":"陕西","榆林":"陕西","安康":"陕西","商洛":"陕西",
  "太原":"山西","大同":"山西","临汾":"山西","运城":"山西","长治":"山西","晋城":"山西","忻州":"山西","吕梁":"山西","阳泉":"山西","朔州":"山西",
  "昆明":"云南","大理":"云南","丽江":"云南","曲靖":"云南","红河":"云南","玉溪":"云南","楚雄":"云南","文山":"云南","普洱":"云南","保山":"云南",
  "南宁":"广西","柳州":"广西","桂林":"广西","北海":"广西","玉林":"广西","梧州":"广西","钦州":"广西","贵港":"广西","百色":"广西","河池":"广西",
  "贵阳":"贵州","遵义":"贵州","六盘水":"贵州","安顺":"贵州","毕节":"贵州","铜仁":"贵州","凯里":"贵州","都匀":"贵州","兴义":"贵州",
  "哈尔滨":"黑龙江","齐齐哈尔":"黑龙江","大庆":"黑龙江","牡丹江":"黑龙江","佳木斯":"黑龙江","绥化":"黑龙江","黑河":"黑龙江","鸡西":"黑龙江","鹤岗":"黑龙江",
  "长春":"吉林","吉林":"吉林","延边":"吉林","四平":"吉林","通化":"吉林","白山":"吉林","松原":"吉林","白城":"吉林","辽源":"吉林",
  "兰州":"甘肃","天水":"甘肃","酒泉":"甘肃","庆阳":"甘肃","武威":"甘肃","张掖":"甘肃","定西":"甘肃","平凉":"甘肃","陇南":"甘肃",
  "海口":"海南","三亚":"海南","三沙":"海南","儋州":"海南",
  "呼和浩特":"内蒙古","包头":"内蒙古","鄂尔多斯":"内蒙古","赤峰":"内蒙古","通辽":"内蒙古","呼伦贝尔":"内蒙古","巴彦淖尔":"内蒙古","乌兰察布":"内蒙古",
  "乌鲁木齐":"新疆","喀什":"新疆","伊犁":"新疆","昌吉":"新疆","阿克苏":"新疆","和田":"新疆","哈密":"新疆","石河子":"新疆",
  "拉萨":"西藏","日喀则":"西藏","昌都":"西藏","林芝":"西藏","山南":"西藏","那曲":"西藏",
  "银川":"宁夏","石嘴山":"宁夏","吴忠":"宁夏","固原":"宁夏","中卫":"宁夏",
  "西宁":"青海","海东":"青海","海西":"青海","玉树":"青海","果洛":"青海"
};

// 逆地理编码（OpenStreetMap，免费无需key，支持中文返回）
function reverseGeo({lat, lng}){
  return fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=zh`)
    .then(r => r.json())
    .then(d => {
      const addr = d.address || {};
      const city = addr.city || addr.town || addr.county || "";
      const prov = addr.state || addr.province || "";
      // 优先返回城市（去掉"市"字后匹配下拉框）
      if (city){
        const shortCity = city.replace(/市$/,"");
        if (cityInList(shortCity)) return shortCity;
      }
      if (prov){
        const shortProv = prov.replace(/省|市|自治区|特别行政区|壮族|回族|维吾尔/g,"");
        if (cityInList(shortProv)) return shortProv;
      }
      return null;
    })
    .catch(() => null);
}

// 检查城市是否在下拉框列表中
function cityInList(name){
  if (!regionSel) return false;
  return [...regionSel.options].some(o => o.value === name);
}

// IP定位（ipinfo.io 为主，支持CORS；pconline 为辅）
function ipLocate(){
  const btn = document.getElementById("locate");
  if (btn) btn.textContent = "📍 IP定位中…";
  // 主力：ipinfo.io（支持CORS，HTTPS，返回英文城市+省份）
  fetch("https://ipinfo.io/json")
    .then(r => r.json())
    .then(d => {
      if (d && (d.city || d.region)){
        const cnCity = EN_TO_CN_CITY[d.city] || "";
        const cnRegion = EN_TO_CN_PROV[d.region] || "";
        // 优先城市（地级市级别）
        if (cnCity && (cityInList(cnCity) || CITY_TO_PROVINCE[cnCity])){
          setRegion(cnCity);
          return;
        }
        // 其次省份
        if (cnRegion){
          setRegion(cnRegion);
          return;
        }
        // 有城市但没翻译到 → 直接用loc坐标做逆地理
        if (d.loc){
          const [lat, lng] = d.loc.split(",");
          reverseGeo({ lat, lng }).then(r => {
            if (r) setRegion(r);
            else showRegionPicker();
          });
          return;
        }
        showRegionPicker();
      } else {
        // ipinfo失败 → 尝试 pconline（no-cors模式，无法读响应但能触发）
        ipLocatePconline();
      }
    })
    .catch(() => ipLocatePconline());
}

// pconline备用（不支持CORS，用no-cors模式，无法直接读取但可能写入第三方cookie）
// 实际作为最后兜底：如果ipinfo完全失败，直接让用户选
function ipLocatePconline(){
  fetch("https://whois.pconline.com.cn/ipJson.jsp?json=true", { mode: "no-cors" })
    .then(() => showRegionPicker())
    .catch(() => showRegionPicker());
}

// 英文城市→中文映射表（覆盖全国主要城市）
const EN_TO_CN_CITY = {
  "Beijing":"北京","Shanghai":"上海","Tianjin":"天津","Chongqing":"重庆",
  "Guangzhou":"广州","Shenzhen":"深圳","Dongguan":"东莞","Foshan":"佛山","Zhuhai":"珠海","Zhongshan":"中山","Huizhou":"惠州","Shantou":"汕头","Jiangmen":"江门","Zhanjiang":"湛江","Maoming":"茂名","Zhaoqing":"肇庆",
  "Hangzhou":"杭州","Ningbo":"宁波","Wenzhou":"温州","Shaoxing":"绍兴","Jiaxing":"嘉兴","Huzhou":"湖州","Jinhua":"金华","Taizhou":"台州","Quzhou":"衢州","Lishui":"丽水","Zhoushan":"舟山",
  "Nanjing":"南京","Suzhou":"苏州","Wuxi":"无锡","Changzhou":"常州","Nantong":"南通","Xuzhou":"徐州","Yangzhou":"扬州","Taizhou":"泰州","Yancheng":"盐城","Huai'an":"淮安","Huaian":"淮安","Lianyungang":"连云港","Suqian":"宿迁","Zhenjiang":"镇江",
  "Jinan":"济南","Qingdao":"青岛","Yantai":"烟台","Weifang":"潍坊","Linyi":"临沂","Zibo":"淄博","Weihai":"威海","Jining":"济宁","Tai'an":"泰安","Taian":"泰安","Rizhao":"日照","Liaocheng":"聊城","Dezhou":"德州",
  "Zhengzhou":"郑州","Luoyang":"洛阳","Kaifeng":"开封","Xinxiang":"新乡","Nanyang":"南阳","Xinyang":"信阳","Xuchang":"许昌","Pingdingshan":"平顶山","Anyang":"安阳","Jiaozuo":"焦作","Shangqiu":"商丘","Zhoukou":"周口",
  "Chengdu":"成都","Mianyang":"绵阳","Deyang":"德阳","Nanchong":"南充","Yibin":"宜宾","Luzhou":"泸州","Leshan":"乐山","Zigong":"自贡","Neijiang":"内江","Suining":"遂宁",
  "Wuhan":"武汉","Yichang":"宜昌","Xiangyang":"襄阳","Jingzhou":"荆州","Huanggang":"黄冈","Shiyan":"十堰","Xiaogan":"孝感","Jingmen":"荆门","Ezhou":"鄂州","Huangshi":"黄石",
  "Changsha":"长沙","Zhuzhou":"株洲","Xiangtan":"湘潭","Hengyang":"衡阳","Yueyang":"岳阳","Changde":"常德","Chenzhou":"郴州","Yiyang":"益阳","Yongzhou":"永州","Huaihua":"怀化",
  "Shijiazhuang":"石家庄","Tangshan":"唐山","Baoding":"保定","Langfang":"廊坊","Handan":"邯郸","Qinhuangdao":"秦皇岛","Zhangjiakou":"张家口","Chengde":"承德","Cangzhou":"沧州","Hengshui":"衡水","Xingtai":"邢台",
  "Fuzhou":"福州","Xiamen":"厦门","Quanzhou":"泉州","Zhangzhou":"漳州","Putian":"莆田","Ningde":"宁德","Longyan":"龙岩","Sanming":"三明","Nanping":"南平",
  "Hefei":"合肥","Wuhu":"芜湖","Bengbu":"蚌埠","Anqing":"安庆","Huangshan":"黄山","Ma'anshan":"马鞍山","Maanshan":"马鞍山","Fuyang":"阜阳","Suzhou":"宿州","Chuzhou":"滁州","Lu'an":"六安","Luan":"六安",
  "Nanchang":"南昌","Ganzhou":"赣州","Jiujiang":"九江","Shangrao":"上饶","Yichun":"宜春","Ji'an":"吉安","Jian":"吉安","Fuzhou":"抚州","Pingxiang":"萍乡","Xinyu":"新余","Yingtan":"鹰潭",
  "Shenyang":"沈阳","Dalian":"大连","Anshan":"鞍山","Fushun":"抚顺","Jinzhou":"锦州","Yingkou":"营口","Dandong":"丹东","Panjin":"盘锦","Benxi":"本溪","Tieling":"铁岭",
  "Xi'an":"西安","Xian":"西安","Baoji":"宝鸡","Xianyang":"咸阳","Weinan":"渭南","Hanzhong":"汉中","Yan'an":"延安","Yanan":"延安","Yulin":"榆林","Ankang":"安康","Shangluo":"商洛",
  "Taiyuan":"太原","Datong":"大同","Linfen":"临汾","Yuncheng":"运城","Changzhi":"长治","Jincheng":"晋城","Xinzhou":"忻州","Luliang":"吕梁","Yangquan":"阳泉","Shuozhou":"朔州",
  "Kunming":"昆明","Dali":"大理","Lijiang":"丽江","Qujing":"曲靖","Honghe":"红河","Yuxi":"玉溪","Chuxiong":"楚雄","Wenshan":"文山","Pu'er":"普洱","Puer":"普洱","Baoshan":"保山",
  "Nanning":"南宁","Liuzhou":"柳州","Guilin":"桂林","Beihai":"北海","Yulin":"玉林","Wuzhou":"梧州","Qinzhou":"钦州","Guigang":"贵港","Baise":"百色","Hechi":"河池",
  "Guiyang":"贵阳","Zunyi":"遵义","Liupanshui":"六盘水","Anshun":"安顺","Bijie":"毕节","Tongren":"铜仁","Kaili":"凯里","Duyun":"都匀","Xingyi":"兴义",
  "Harbin":"哈尔滨","Qiqihar":"齐齐哈尔","Daqing":"大庆","Mudanjiang":"牡丹江","Jiamusi":"佳木斯","Suihua":"绥化","Heihe":"黑河","Jixi":"鸡西","Hegang":"鹤岗",
  "Changchun":"长春","Jilin":"吉林","Yanbian":"延边","Siping":"四平","Tonghua":"通化","Baishan":"白山","Songyuan":"松原","Baicheng":"白城","Liaoyuan":"辽源",
  "Lanzhou":"兰州","Tianshui":"天水","Jiuquan":"酒泉","Qingyang":"庆阳","Wuwei":"武威","Zhangye":"张掖","Dingxi":"定西","Pingliang":"平凉","Longnan":"陇南",
  "Haikou":"海口","Sanya":"三亚","Sansha":"三沙","Danzhou":"儋州",
  "Hohhot":"呼和浩特","Baotou":"包头","Ordos":"鄂尔多斯","Chifeng":"赤峰","Tongliao":"通辽","Hulunbuir":"呼伦贝尔","Bayannur":"巴彦淖尔","Ulanqab":"乌兰察布",
  "Urumqi":"乌鲁木齐","Kashgar":"喀什","Ili":"伊犁","Changji":"昌吉","Aksu":"阿克苏","Hotan":"和田","Hami":"哈密","Shihezi":"石河子",
  "Lhasa":"拉萨","Shigatse":"日喀则","Qamdo":"昌都","Nyingchi":"林芝","Lhoka":"山南","Nagqu":"那曲",
  "Yinchuan":"银川","Shizuishan":"石嘴山","Wuzhong":"吴忠","Guyuan":"固原","Zhongwei":"中卫",
  "Xining":"西宁","Haidong":"海东","Haixi":"海西","Yushu":"玉树","Golog":"果洛"
};

// 英文省份→中文映射
const EN_TO_CN_PROV = {
  "Beijing":"北京","Shanghai":"上海","Tianjin":"天津","Chongqing":"重庆",
  "Guangdong":"广东","Zhejiang":"浙江","Jiangsu":"江苏","Shandong":"山东",
  "Sichuan":"四川","Hubei":"湖北","Hunan":"湖南","Henan":"河南","Hebei":"河北",
  "Fujian":"福建","Anhui":"安徽","Jiangxi":"江西","Liaoning":"辽宁","Jilin":"吉林",
  "Heilongjiang":"黑龙江","Shanxi":"山西","Shaanxi":"陕西","Yunnan":"云南",
  "Guizhou":"贵州","Gansu":"甘肃","Hainan":"海南","Qinghai":"青海",
  "Guangxi":"广西","Inner Mongolia":"内蒙古","Ningxia":"宁夏","Xinjiang":"新疆","Tibet":"西藏"
};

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

// 添加到桌面引导（一键安装 + 浏览器专属提示 + 复制链接兜底）
let deferredPrompt = null;
let bipTimer = null;
const BIP_TIMEOUT = 15000; // 等15秒beforeinstallprompt

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById("install");
  if (btn) btn.textContent = "📱 一键装桌面";
});

function setupInstall(){
  const modal = document.getElementById("installmodal");
  const steps = document.getElementById("installsteps");
  const copyBtn = document.getElementById("copylink");
  const safariBtn = document.getElementById("opensafari");
  const ua = navigator.userAgent;

  // 检测已安装
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (isStandalone){
    const btn = document.getElementById("install");
    if (btn) btn.hidden = true;
    return;
  }

  // 复制链接功能
  if (copyBtn){
    copyBtn.onclick = () => {
      const url = location.href;
      if (navigator.clipboard){
        navigator.clipboard.writeText(url).then(() => {
          copyBtn.textContent = "✅ 已复制";
          setTimeout(() => copyBtn.textContent = "📋 复制网址", 2000);
        });
      } else {
        // 兜底
        const ta = document.createElement("textarea");
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        copyBtn.textContent = "✅ 已复制";
        setTimeout(() => copyBtn.textContent = "📋 复制网址", 2000);
      }
    };
  }

  // iOS 非Safari时显示"用Safari打开"
  if (safariBtn){
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|OPiOS|mercury|QQBrowser/i.test(ua);
    if (isIOS && !isSafari){
      safariBtn.style.display = "block";
      safariBtn.onclick = () => { location.href = location.href.replace(/^https?:\/\//, "x-web-search://?"); };
    }
  }

  document.getElementById("install").onclick = () => {
    const brand = getBrowserBrand(ua);

    // 情况1：浏览器支持PWA一键安装（按钮文字已变）
    if (deferredPrompt){
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(choice => {
        deferredPrompt = null;
        const btn = document.getElementById("install");
        if (btn) btn.textContent = choice.outcome === "accepted" ? "✅ 已安装" : "📱 加桌面";
      });
      return;
    }

    // 情况2：Chrome/Edge，直接提示手动菜单方式（最可靠）
    if (brand === "chrome" || brand === "edge"){
      steps.innerHTML = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">⋮</span><br>
        <b>点浏览器菜单</b>（右上角三点）<br>
        选择 <b>添加到主屏幕</b> 或 <b>安装应用</b><br>
        <span style="color:var(--sub);font-size:13px">部分手机需先点「⋮」→「安装应用」</span>
      </div>`;
      modal.hidden = false;
      return;
    }

    // 情况3：按浏览器给精确提示
    let html = "";
    if (/iPhone|iPad|iPod/i.test(ua)){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">⬆️</span><br>
        点底部 <b>分享</b> 按钮 → <b>添加到主屏幕</b><br>
        <span style="color:var(--sub);font-size:13px">必须用 Safari 浏览器才能添加</span>
      </div>`;
    } else if (brand === "qq"){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">☰</span><br>
        点底部 <b>菜单</b>（三条横线）→ <b>添加书签/桌面</b><br>
        <span style="color:var(--sub);font-size:13px">QQ浏览器部分版本不支持添加到主屏幕，可改用Chrome</span>
      </div>`;
    } else if (brand === "uc"){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">☰</span><br>
        点底部 <b>菜单</b> → <b>工具箱</b> → <b>添加到主屏</b><br>
        <span style="color:var(--sub);font-size:13px">找不到就用 Chrome/Edge</span>
      </div>`;
    } else if (brand === "quark"){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">☰</span><br>
        点底部 <b>菜单</b>（三条横线）→ <b>添加到主屏幕</b>
      </div>`;
    } else if (brand === "miui"){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">☰</span><br>
        点底部 <b>菜单</b> → <b>添加到主屏幕</b>
      </div>`;
    } else if (brand === "huawei"){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">⋮</span><br>
        点底部或右上角 <b>菜单</b>（三点/三横线）→ <b>添加到主屏幕</b>
      </div>`;
    } else if (brand === "vivo" || brand === "oppo"){
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">⋮</span><br>
        点底部 <b>菜单</b>（三条横线）→ <b>添加到桌面</b>
      </div>`;
    } else {
      html = `<div class="step" style="text-align:center;line-height:2">
        <span style="font-size:32px">⋮</span><br>
        点浏览器菜单 <b>⋮</b> 或 <b>☰</b> → <b>添加到主屏幕</b><br>
        <span style="color:var(--sub);font-size:13px">推荐用 Chrome/Edge 浏览器打开</span>
      </div>`;
    }
    steps.innerHTML = html;
    modal.hidden = false;
  };

  document.getElementById("installclose").onclick = () => { modal.hidden = true; };
  modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });

  window.addEventListener("appinstalled", () => {
    const btn = document.getElementById("install");
    if (btn) btn.textContent = "✅ 已安装";
    deferredPrompt = null;
  });
}

// 识别浏览器品牌（注意顺序，Chrome要最后判断，否则国产浏览器会被误判）
function getBrowserBrand(ua){
  if (/QQ\/|QQBrowser/i.test(ua)) return "qq";
  if (/UCBrowser|UCWEB/i.test(ua)) return "uc";
  if (/Quark/i.test(ua)) return "quark";
  if (/MiuiBrowser/i.test(ua)) return "miui";
  if (/HuaweiBrowser|HBPC/i.test(ua)) return "huawei";
  if (/VivoBrowser/i.test(ua)) return "vivo";
  if (/HeyTapBrowser|OppoBrowser/i.test(ua)) return "oppo";
  if (/Baidu/i.test(ua) && /PaddlePaddle|search/i.test(ua)) return "baidu";
  if (/Sogou/i.test(ua)) return "sogou";
  if (/Edg/i.test(ua)) return "edge";
  if (/Chrome/i.test(ua)) return "chrome";
  if (/Safari/i.test(ua) && !/Chrome|CriOS/i.test(ua)) return "safari";
  return "other";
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
