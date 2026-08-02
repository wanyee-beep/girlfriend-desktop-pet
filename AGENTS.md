# Project instructions

- 按任务书顺序逐项开发；每轮只完成当前任务。
- 主进程、preload 与渲染进程保持分离。
- Electron 必须保持 `contextIsolation: true`、`nodeIntegration: false`，仅通过受限 preload/IPC 暴露能力。
- 角色素材、台词、动画状态、设置存储与界面逻辑分别管理。
- 缺少正式素材时使用占位素材，不阻塞功能开发。
- 新生成或重新设计的角色、气泡及其他视觉素材，必须先与用户沟通并迭代到用户明确满意后，才能应用到项目。
- 不扫描或提交 `node_modules`、`dist`、`dist-electron`、`release`、`build`、`coverage` 与缓存目录。
- 完成变更后运行现有的 typecheck、lint、test、build 脚本；不存在的脚本如实说明。
