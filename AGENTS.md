# 前端验收

- 从[页面路由](src/AppRouter.tsx)和 [API 层](src/api.ts)核对服务端授权范围。按影响覆盖会话恢复、比赛限制、加载、空态和错误。实时订阅还要验证切换账号、重连及过期数据。
- 沿用现有组件、样式和本地化模式。用户可见文案覆盖 `zh-CN`、`en-US`、`ja-JP`。
- 客户端生成和 [Build](.github/workflows/build.yml) 入口见[工程与验证](../docs/global/engineering.md)。懒加载、旧浏览器、Excalidraw 或 Vite 转换改动运行 `yarn test:legacy`。
