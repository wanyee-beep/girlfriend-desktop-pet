# 女朋友桌宠

轻量、离线运行的 Electron 桌面宠物。角色素材与业务代码分离；替换经授权的角色素材、动作配置或台词时，不需要改动桌宠交互核心。

## 当前功能

- 透明、无边框、始终置顶的桌宠窗口，默认位于主屏右下角。
- 拖动与位置恢复，支持窗口缩放、边界保护和多显示器可见性处理。
- PNG 序列帧动画、素材加载回退、动画状态机、点击/双击互动和随机台词气泡。
- 自动待机、困倦/睡眠/唤醒、首次启动时间问候、轻量音效。
- 原生右键菜单、系统托盘、单实例启动、开机启动开关和设置窗口。
- 本地提醒、设置持久化、异常日志轮转与“打开日志目录”入口。
- macOS ARM64 的 DMG、ZIP 打包配置，以及核心纯逻辑单元测试。

## 技术栈

- Electron、Vite、React、TypeScript
- `electron-store`：本地设置与提醒存储
- `electron-builder`：macOS 安装包
- Node 原生测试器与 `tsx`：核心逻辑测试

## 环境要求

- Node.js 22 或更新版本
- npm
- macOS ARM64（当前安装包目标）

## 安装与开发

```bash
npm install
npm run dev
```

开发模式会启动 Vite 与 Electron。渲染进程不直接获得 Node.js API；主进程仅通过受限 preload IPC 提供设置、提醒、窗口拖动与菜单功能。

## 验证命令

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

`npm run test` 当前覆盖状态转换、随机台词、设置默认值恢复、屏幕边界和提醒时间校验。完整的人工验收项见 [tests/MANUAL_CHECKLIST.md](tests/MANUAL_CHECKLIST.md)。

## 打包

```bash
npm run package:dir
npm run package
```

- `package:dir` 生成可检查的 macOS 应用目录。
- `package` 生成 DMG 和 ZIP，输出到 `release/`。

当前打包目标是 macOS ARM64。发布前需要提供经确认的应用图标，并配置 Apple Developer ID 签名与公证；未签名的包仅适用于本地测试。

## 项目结构

```text
electron/                 主进程、preload、受限 IPC、窗口与本地服务
src/                      React 渲染进程、组件、状态与配置
assets/character/         可替换角色素材和占位素材
tests/                    核心单元测试与人工验收清单
electron-builder.yml      打包规则
```

主进程负责窗口、托盘、菜单、提醒、设置与日志；渲染进程负责角色展示、动画、气泡和设置界面。角色配置、台词配置、设置存储与组件分别维护。

## 更换角色素材

1. 先取得角色本人对素材使用的明确授权。
2. 将新的透明 PNG 序列帧放入 `assets/character/v2/<动作>/`,文件名用两位数字(`00.png`、`01.png`……)。可用动作行见 `src/config/characters/defaultCharacter.ts` 顶部注释。
3. 帧由构建自动发现;如需调整顺序、帧时长、循环和结束状态,修改 `defaultCharacter.ts` 中对应动画。

角色素材通过 `import.meta.glob` 从 `assets/character/v2/<动作>/NN.png` 自动发现:

- **本仓库不含 v2 正式素材**(真人形象授权范围待定,见"隐私与素材授权")。全新克隆编译后显示占位 SVG,全部功能可正常运行。
- 放入自己的透明 PNG 序列帧(相同目录与两位数字命名,如 `assets/character/v2/idle/00.png`)即可启用完整角色动画,无需改动代码;缺少的动作行会自动回退到占位素材。
- 保留 `fallbackFrame`,以便素材丢失时安全回退。
- 执行 `npm run build` 检查资源是否能被 Vite 打包。

作者自用的 v2 素材(8×11 图集,73 帧,`spriteVersionNumber: 2`)在通过终审后接入;原始图集、生成记录与 QA 报告保存在仓库外的角色制作目录。气泡与其他视觉素材的定制图片仍需先沟通确认后再应用。

## 添加动画

动画集中定义在 `src/config/characters/defaultCharacter.ts`。每个动画包含：

- `frames`：按播放顺序列出的素材帧
- `frameDurationMs`：每帧时长
- `loop`：是否循环
- `nextAnimation`：播放完成后的下一个动画

如需让状态机使用新动作，同时更新 `stateAnimations`。不要在 React 组件中硬编码图片路径或为单个动作创建新的播放器。

## 添加台词

- 常规台词：`src/config/dialogues/defaultDialogues.ts`
- 时间问候：`src/config/dialogues/timeGreetings.ts`

按既有分类增加字符串即可。模板支持 `{{userNickname}}`、`{{currentTime}}` 和 `{{today}}`。台词应保持温柔、自然，不添加冒犯、色情或令人不适的内容。

## 设置、提醒与日志

设置与提醒保存在 Electron 用户数据目录，文件名分别为 `settings.json` 与 `reminders.json`。在 macOS 上，该目录通常位于 `~/Library/Application Support/<应用运行名>/`；应用运行名会随开发模式或已安装应用而变化。

设置存储损坏时会自动清除无效配置并恢复默认值。错误日志位于 Electron 日志目录，右键桌宠并选择“打开日志目录”即可查看。日志只记录简短技术错误摘要，单个日志文件最多 512 KB，最多保留 3 个备份。

## 常见问题

### 桌宠背后出现白底

正式接入的透明 PNG 素材不会带来白底。若你看到白底，先运行 `npm run build` 确认资源打包完整，再从右键菜单打开日志目录查看素材加载是否回退到了占位素材。

### 应用无法打开或素材不显示

先运行 `npm run typecheck`、`npm run lint`、`npm run build`。若仍有问题，从右键菜单打开日志目录；素材加载失败会自动尝试占位素材。

### 安装包提示开发者无法验证

当前安装包没有 Apple Developer ID 签名或公证。发布版本需要配置签名证书并完成公证流程。

## 隐私与素材授权

- 应用不上传角色图片、台词、设置或提醒内容。
- 用户称呼、提醒与位置只保存于本机的 Electron 用户数据目录。
- 错误日志不记录提醒标题、昵称等用户内容。
- 使用现实人物的形象、照片或声音前，必须取得本人授权；项目不应包含未经授权的原始个人素材。
- 本仓库不包含作者自用的真人形象素材（`assets/character/v2/` 已加入 `.gitignore`)；其使用授权不代表允许公开再分发。若你基于本项目发布自己的角色素材，请同样先取得本人对公开分发的明确授权。
