# Vercel 免费部署步骤（傻瓜版，零成本）

目标：把银行羊毛 App 部署到 Vercel，拿到 `https://你的项目.vercel.app` 永久稳定链接，
从此不再依赖会休眠的沙箱预览。

---

## 第 1 步：注册 GitHub（2 分钟）
1. 打开 https://github.com
2. 点 Sign up，用邮箱注册（推荐和下面 Vercel 用同一邮箱）
3. 验证邮箱

## 第 2 步：把代码上传到 GitHub（3 分钟）
> 你有两种方式，选简单的「网页拖拽」：
1. GitHub 右上角 「+」→ New repository
2. Repository name 填 `bank-wool`，选 **Public**（私有也行，但公开最简单），点 Create
3. 创建后页面选「uploading an existing file」或直接把 `/workspace/bank-wool/` 里**所有文件**拖进网页上传框
4. 需要上传的文件（全选）：
   - index.html, app.js, activate.js, styles.css, offers.json
   - xianyu.html, app_qr.png, vercel.json, README.md
   - （codes.txt / 各类 .md 运营文档可不传，纯前端用不到；但建议一起传备份）
5. 拉到最下点 Commit changes

## 第 3 步：注册 Vercel 并导入（3 分钟）
1. 打开 https://vercel.com
2. 点 Sign Up → 选 **Continue with GitHub** → 授权登录
3. 登录后点 **Add New → Project**
4. 在列表里找到 `bank-wool` 仓库 → 点 **Import**
5. Framework Preset 选 **Other**（纯静态）
6. 直接点 **Deploy**
7. 等 1 分钟，出现 「Congratulations」→ 点 **Visit** 或复制地址

🎉 你就拿到了稳定的 `https://bank-wool-xxx.vercel.app`

## 第 4 步：把链接换成新的
- 把这个 Vercel 地址发给买家（替代已失效的沙箱链接）
- 更新：闲鱼商品描述、凡科落地页二维码指向、朋友圈/公众号文案里的链接
- `app_qr.png` 里的二维码是旧沙箱链接，**需要重新生成**（见下）

## 第 5 步：让数据每天自动更新（关键）
当前 `offers.json` 由 WorkBuddy 定时任务（每天08:00）抓取。
Vercel 是静态托管，自己不会跑 Python，两种接法：

**方案A（推荐，零成本）**：让定时任务抓完直接推回 GitHub
- 我（WorkBuddy）改一下定时任务，抓取后自动 `git push` 回你的仓库
- Vercel 检测到仓库更新会自动重新部署，数据就更新了
- 你需要：把 GitHub 仓库地址告诉我，并给 WorkBuddy 推送权限（或你授权）

**方案B**：Vercel 上也配一个每天触发的函数做抓取（免费但配置稍复杂）

> 你先完成 1-4 步拿到链接，第 5 步我们单独处理（告诉我 GitHub 仓库地址即可）。

## 重新生成二维码（替换 app_qr.png）
部署成功后，用新的 Vercel 地址重新生成二维码：
```bash
cd /workspace/bank-wool
python3 - <<'PY'
import qrcode
url="https://你的项目.vercel.app"   # 换成你的真实地址
qr=qrcode.QRCode(box_size=10,border=2); qr.add_data(url); qr.make(fit=True)
qr.make_image(fill_color="#ff5a3c",back_color="white").save("app_qr.png")
print("done")
PY
```
然后把新 app_qr.png 重新上传到 GitHub 仓库（覆盖旧的）。

## 成本
- Vercel 免费版：¥0
- 域名（可选）：¥10-60/年，不买也能用 `.vercel.app` 地址
- 合计：零成本拥有永久稳定链接

## 常见问题
- **Q：Vercel 免费版够用吗？** 够。纯静态、访问量小，免费额度绰绰有余。
- **Q：每天更新要钱吗？** 不用，GitHub 推送触发重新部署免费。
- **Q：激活码还有效吗？** 有效，激活逻辑在前端，与托管无关，换成 Vercel 地址照样用。
