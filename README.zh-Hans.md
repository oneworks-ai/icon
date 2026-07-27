# @oneworks/icon

[English](./README.md)

One Works 图标运行时包，提供确定性几何、Canvas 渲染、SVG 渲染和浏览器挂载工具。

## 本地调试页面

运行 `pnpm dev` 可打开独立的单图标预览与导出工作区；运行 `pnpm build:site` 可验证 GitHub Pages
静态构建。

## 导出

- `@oneworks/icon/core`
- `@oneworks/icon/canvas`
- `@oneworks/icon/svg`
- `@oneworks/icon/loader`
- `@oneworks/icon/presets`

## 主题

支持 `metal`、`industrial`、`matrix` 与 `linear`。`linear` 会把动态 Möbius 几何渲染为带高对比
外边框、无渐变、无材质纹理的纯色丝带。
