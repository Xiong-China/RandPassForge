# 部署到 Cloudflare Pages

本项目是纯静态站点，无需安装依赖、无需构建，也不需要配置环境变量。所有文件都位于仓库根目录：

- `index.html`
- `styles.css`
- `app.js`
- `_headers`

## 方式一：直接上传

1. 登录 Cloudflare Dashboard。
2. 进入 **Workers & Pages** → **Pages** → **Create a project** → **Direct Upload**。
3. 项目名填写 `randpassforge`（可自定义）。
4. 上传仓库根目录中的全部文件，不要只上传 `index.html`。
5. 点击 **Deploy**。
6. 部署完成后，通过分配的 `*.pages.dev` 域名访问。

## 方式二：连接 Git 仓库

1. 进入 **Workers & Pages** → **Create a project** → **Connect to Git**。
2. 选择 GitHub 仓库 `RandPassForge`。
3. 构建配置填写：
   - **Framework preset**：`None`
   - **Build command**：留空
   - **Build output directory**：`/`
   - **Root directory**：`/`（仓库根目录即项目根目录时）
4. 点击 **Save and Deploy**。
5. 之后推送到部署分支（例如 `main`）会自动重新部署。

## 方式三：Wrangler CLI（可选）

```bash
npx wrangler pages deploy . --project-name randpassforge
```

首次执行时按提示登录 Cloudflare。该项目不需要 `wrangler.toml`。

## 安全响应头

根目录的 `_headers` 会在 Cloudflare Pages 上自动生效，包含 CSP、`X-Content-Type-Options`、`Referrer-Policy` 等配置。修改该文件后需要重新部署。

## 自定义域名

1. 进入项目详情页。
2. 选择 **Custom domains** → **Set up a custom domain**。
3. 输入域名并按提示添加 DNS 记录。
4. 等待证书签发完成后即可通过自定义域名访问。

## 本地预览

```bash
python -m http.server 8080
```

浏览器打开 `http://localhost:8080`。`localhost` 属于安全上下文，Web Crypto API 与复制功能可以正常工作。

## 部署后验证

- 页面可以正常打开，两个工具标签可以切换。
- 随机数可以按范围、数量、不重复与排序规则生成。
- 密码可以生成、复制、重新生成，强度提示正常。
- 深色/浅色主题切换正常。
- 浏览器控制台没有错误。

## 常见问题

**复制按钮失败？**  
Cloudflare Pages 默认启用 HTTPS。若在本地非 `localhost` 环境预览，剪贴板 API 可能不可用，页面会回退到传统复制方式。

**修改后没有生效？**  
确认已重新部署。若使用 Git 集成，确认提交已推送到部署分支。
