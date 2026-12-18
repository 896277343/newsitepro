# B2B 多站通用模板 + Windows 桌面发布控站中心

本工作区包含两套完全解耦、零 WordPress、零数据库的工程：

1. **`site-template/`** — 可复用的 Next.js 16 B2B SEO 建站模板（VPS 持久化目录存储文章、翻译与前端配置，提供标准 `/api/cms/*` REST API，兼容 Windows 客户端与 FastGPT 定时 HTTP 节点）。
2. **`desktop-publisher/`** — Windows 桌面端（Electron + React + TipTap 类 WordPress 富文本编辑器），只需填入目标域名与 `CMS_API_KEY` 即可远程发文、上传图片、控制国家/语种与前端参数、运行 AI/FastGPT 定时发文和全站多语言翻译。

---

## 快速启动与联调

### 1. 启动前端站点模板 (`site-template`)
```powershell
cd d:\geminipro\kcindcution\site-template
npm install
npm run dev
```
默认运行在 `http://localhost:3000`（本地测试密钥已在 `.env.local` 中预设为 `dev-local-cms-secret-key-1234567890`）。

### 2. 启动 Windows 桌面端 (`desktop-publisher`)
```powershell
cd d:\geminipro\kcindcution\desktop-publisher
npm install
npm run dev
```
打开后已预置「本地模板测试站 (`http://localhost:3000`)」，可以直接：
- 在「站点管理」点击 **测试连接**；
- 在「文章编辑器」写一篇文章并点 **立即发布到网站**，然后访问 `http://localhost:3000/blog` 查看效果；
- 在「前端站点参数」勾选开启 `de / ko / ar` 等国家语种并保存，刷新前台即可看到语言切换器与 `/sitemap.xml` 自动更新；
- 在「多语言 & 翻译」配置翻译 AI API 并一键推送静态 JSON 词典；
- 在「AI & FastGPT」配置 FastGPT 知识库接口、角色 Prompt 与定时发文任务，或直接复制 FastGPT 云端 HTTP 节点模板。

### 3. 打包 Windows 安装包 / 绿色 `.exe`
```powershell
cd d:\geminipro\kcindcution\desktop-publisher
npm run build:win
```
打包产物位于 `desktop-publisher/release/` 目录。

---

## 新建一个外贸站只需 3 步
1. 复制 `site-template/` 到新仓库，替换图片与品牌初始配置（`config/site.ts`）；
2. 在 VPS 配置 3 行 `.env`（`NEXT_PUBLIC_SITE_URL`、`CMS_API_KEY`、`CMS_DATA_DIR`），执行 `bash deploy.sh /etc/your-site/site.env`；
3. 打开 Windows 桌面端 →「站点管理」输入新域名和 `CMS_API_KEY` → 即可统一管理发文、多语言和前端参数！
