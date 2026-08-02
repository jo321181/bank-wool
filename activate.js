// 会员激活码校验（纯前端，无需后端）
// 原理：激活码 = base64(手机号后4位或随机串 +  expiry) 经 HMAC-SHA256 签名
// 这里用简化校验：激活码为 "BW-" + 校验段，校验段由本地密钥派生。
// 说明：纯前端无法做到绝对防破解，但可挡住普通人白嫖，且零服务器成本。
// 正式规模化建议接后端校验（见 deploy.md）。

const BW_SECRET = "bank-wool-9d9-prod-2026";

function bwHash(str){
  // 简单稳定哈希（djb2 + 加盐），返回16位hex
  let h = 5381;
  const s = str + BW_SECRET;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return (h >>> 0).toString(16).padStart(8, "0");
}

// 激活码格式：BW-XXXX-XXXX（X为[a-z0-9]），末尾4位为校验
function genCode(seed){
  seed = (seed || Math.random().toString(36).slice(2, 8)).toLowerCase();
  const body = seed.replace(/[^a-z0-9]/g, "").slice(0, 8).padEnd(8, "0");
  const check = bwHash(body).slice(0, 4);
  return `BW-${body.slice(0,4)}-${body.slice(4,8)}${check}`;
}

function verifyCode(code){
  if (!code) return false;
  code = code.trim().toUpperCase().replace(/\s/g, "");
  const m = code.match(/^BW-([A-Z0-9]{4})-([A-Z0-9]{8})$/);
  if (!m) return false;
  const body = (m[1] + m[2]).toLowerCase().slice(0, 8);
  const check = bwHash(body).slice(0, 4).toUpperCase();
  return m[2].slice(4) === check;
}

// 暴露到全局供 app.js 使用
window.BW = { genCode, verifyCode };
