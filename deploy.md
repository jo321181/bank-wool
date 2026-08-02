# 部署指南（银行羊毛 App）

## 方案 A：Vercel（免费、最简单，推荐起步）
1. 注册 vercel.com（用 GitHub 登录）
2. 把本目录所有文件上传为一个 GitHub 仓库（或直接拖拽部署）
3. 部署后获得 `https://xxx.vercel.app` 永久地址
4. 注意：纯静态托管**无法跑 Python 定时抓取**，需把定时任务保留在 WorkBuddy 调度系统（已建：每日08:00），抓取结果 `offers.json` 由调度系统写回仓库并触发 Vercel 重新部署，或用 Vercel Cron + 一个 Serverless 函数做抓取。
   - 最简：调度系统每天抓完直接覆盖 `offers.json` 并 push，Vercel 自动重新部署。

## 方案 B：腾讯云/阿里云轻量服务器（¥30–60/月，最稳，可跑全套）
1. 买一台轻量服务器（1核1G 足够），系统 Ubuntu 22.04
2. 把本目录 `scp` 到服务器 `/var/www/bank-wool`
3. 服务器上运行：
   ```bash
   cd /var/www/bank-wool
   nohup python3 -m http.server 80 --bind 0.0.0.0 &
   ```
4. 域名（可选）：解析 A 记录到服务器 IP，Nginx 反代 80 端口
5. 定时抓取：服务器用 `crontab -e` 加一行（或继续用 WorkBuddy 调度系统推送）：
   ```cron
   0 8 * * * cd /var/www/bank-wool && python3 fetch_offers.py
   ```

## 方案 C：继续用当前沙箱预览（零成本，但有休眠失效风险）
- 适合测试期。正式卖货前务必选 A 或 B。

## 会员激活码
- 卖货前运行 `python3 gen_codes.py 50` 批量生成，存入 `codes.csv`
- 买家闲鱼下单后，私聊发一个码，他在 App 点「激活」输入即解锁
- 激活码前端校验，伪造无效；规模化后建议接后端校验（见 activate.js 注释）

## 成本回收测算
- 服务器 ¥50/月 ÷ 9.9 ≈ 每月卖 6 份即收支平衡
- 公众号引流 + 闲鱼擦亮，轻松超此数
