# 每日银行羊毛 · 项目说明

一个聚合各大银行信用卡真实优惠、按「划算+方便」排序的极简 Web App。
数据每日 08:00 自动检索刷新（由 WorkBuddy 定时任务驱动，写入 `offers.json`）。

## 文件结构
```
index.html          主App（优惠列表+排序+筛选+区域+会员）
app.js              前端逻辑
activate.js         会员激活码校验
styles.css          极简深色样式（移动端优先）
offers.json         每日抓取结果（自动更新）
xianyu.html         闲鱼9.9元变现落地页
app_qr.png          App访问二维码
fetch_offers.py     抓取脚本（指令型，定义银行与关键词）
gen_codes.py        激活码生成器
codes.txt           激活码备货（100个，卖出即取）
deploy.md           托管方案总览
deploy-vercel.md    Vercel免费部署步骤（推荐）
闲鱼运营手册.md     日常运营
买家交付话术.md     成交话术+取码规则
第一周冲单计划.md   首周落地
公众号引流文.md     生物魔盒推文草稿
凡科落地页内容包.md 凡科填充内容（若用）
```

## 本地预览
```bash
cd /workspace/bank-wool
python3 -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000
```

## 部署（推荐 Vercel 免费）
见 `deploy-vercel.md`，5 分钟上手，零成本拿到永久稳定链接。

## 变现
- 闲鱼挂「每日银行羊毛 9.9元永久」→ 买家下单发链接+激活码
- 激活码：`python3 gen_codes.py 100 > codes.txt` 备货
- 区域活动/抢券提醒为会员专享（激活码解锁）
