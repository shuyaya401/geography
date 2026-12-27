# 全球洋流与厄尔尼诺 · 模型源码

[在线体验](https://shuyaya401.github.io/geography/ocean-currents-enso/) · [离线下载](https://github.com/shuyaya401/geography/releases/download/ocean-currents-enso-v1.0.0/Ocean-Currents-ENSO.html) · [数据来源与署名](../../README.md#数据与署名)

上一级的 `index.html` 是可直接打开的成品。本目录的 `index.html` 是 Vite 的构建模板。编译时，程序把三维场景、样式、海洋数据和地形一起打包成单个 HTML。

## 从源码运行

需要 Node.js 和 npm。建议使用 Node.js 24 或 26，已在 Windows 和 Node.js 26.14.0 上验证。克隆仓库后执行以下命令。

```sh
git clone https://github.com/shuyaya401/geography.git
cd geography/ocean-currents-enso/_source
npm ci
npm run build
```

用支持 WebGL 2 的浏览器打开 `dist/index.html`。构建过程不会改动已发布的文件。首次安装依赖需要网络，海洋数据随仓库提供。

## 从哪里开始读

| 内容 | 文件 |
| --- | --- |
| 入口、交互、样式 | `src/main.js`、`src/ui.js`、`src/*.css` |
| 地球、展开图与洋流箭头 | `src/globe.js`、`src/atlas.js`、`src/arrows.js` |
| 流场特写与流线 | `src/lens.js`、`src/streamline.js` |
| 赤道水体与海气对照 | `src/volume.js`、`src/pair.js`、`src/observations.js` |
| 北印度洋季风洋流 | `src/indian.js` |
| 数据编解码与打包 | `data/`、`src/binary.js`、`src/daily-codec.js`、`pack-daily.mjs`、`build.mjs` |

`data/` 下的 12 个文件是用于渲染和取样的预处理数据。全球细流线使用 5 米深的月均场，局部特写使用约 0.49 米深的日均场。比较读数时请留意时间和深度。完整的原始再分析资料可从[数据提供方](../../README.md#数据与署名)获取。

## 验证修改

运行 `npm test` 会先重建离线版，再检查嵌入数据、逐日数据编解码、投影与箭头几何、海岸边界、局部流场取样。测试不依赖已发布的 HTML。

当前发布版的 SHA-256 为 `05f0895d768d8e6e9e68c590b3315a53602354d6832f6af50a8a20e4a06831df`。运行环境或压缩工具的版本变化可能影响生成文件的字节。

Generated using E.U. Copernicus Marine Service Information. [GLORYS12V1](https://doi.org/10.48670/moi-00021)

模型制作与发布 · [shuyaya401](https://github.com/shuyaya401)。第三方数据和程序库沿用各自的使用条款。
