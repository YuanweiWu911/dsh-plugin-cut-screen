# dsh-plugin-cut-screen

给 DSH 输入框工具行加一个「剪刀」按钮，用法和微信聊天框的截图一样：点一下截屏，拖拽框选，松开后点 ✓（或按 Enter）确认，截图会**同时写进系统剪贴板并插入输入框**，接着直接发送即可。

A WeChat‑style screenshot (scissors) button for the DSH composer: capture the screen, drag a region, then copy the crop to the clipboard and attach it to the message.

## 交互

| 操作 | 行为 |
| --- | --- |
| 点工具行的剪刀 | 请求屏幕捕获（浏览器会弹出「选择共享内容」） |
| 在遮罩上按住拖拽 | 框选裁剪区域，四角显示控制点 |
| Enter / ✓ | 裁剪并把图片复制到剪贴板 + 插入输入框 |
| Esc / 右键 / ✗ | 取消 |

## 安装

插件只依赖浏览器端能力，不需要 host 侧服务。

### 从插件市场（Discover）安装

本插件自带一份 format 1 索引源。在 DSH 里打开 **插件 → 发现（Discover）→ 索引源（Index sources）→ 添加**，填入：

```
https://cdn.jsdelivr.net/npm/dsh-plugin-cut-screen@latest/index.json
```

之后即可在发现页找到「截图 / Cut Screen」并安装。

### 从 npm 安装

```powershell
dsh plugin add dsh-plugin-cut-screen
```

### 从源码安装（本地开发）

```powershell
dsh plugin add <本仓库路径>
```

`dsh plugin add` 会读取 `package.json` 的 `dsh.bundle.patch` 并应用 `cordis.patch.yml`。改完源码后刷新页面即可；若客户端代码没有热更新，重启一次桌面 App 让客户端 bundle 重建。

## 权限与数据

- `dsh.client.platform: web`：只在 Web 客户端注入，不涉及 host 服务、root 或系统级权限。
- 屏幕内容仅在这个浏览器页面内处理：裁剪结果写入系统剪贴板并作为附件插入输入框，插件**不会上传**任何图像，也没有任何网络请求。
- 屏幕捕获失败时（例如桌面 App 未授权）会降级为「读取剪贴板」或「选择图片文件」，不静默失败。

## 兼容性

- **浏览器版（http://127.0.0.1:65290）**：可用 `getDisplayMedia`，功能完整。
- **桌面 App**：Electron 主窗口没开屏幕捕获权限（`setDisplayMediaRequestHandler` 返回空源、`setPermissionRequestHandler` 只放行纯音频），一键截屏会被拒绝。此时插件会弹出降级卡片：
  - 「读取剪贴板」——先用 Win+Shift+S 截好图，再读取剪贴板里的图片来框选；
  - 「选择图片文件」——挑一张本地图片来框选。

  两条路径复用同一套框选 + 复制 + 插入流程。
- 需求 DSH `>= 0.2.1`（见 `package.json` 的 `engines.dsh`）。

## 发布与索引

`index.json` 是给 Discover 用的市场索引，由 `tools/build-index.mjs` 依据 `package.json` 与 `locale/*.json` 生成：

```powershell
node tools/build-index.mjs   # 重新生成 index.json
npm publish                  # 发布到 npm
```

注意：`dsh plugin add dsh-plugin-cut-screen` 走 pnpm 的「最小发布时长」规则，**不会**装 24 小时内刚发布的版本；想立刻试自己刚发的版本，请写全版本号：

```powershell
dsh plugin add dsh-plugin-cut-screen@0.1.0
```

## 许可

MIT
