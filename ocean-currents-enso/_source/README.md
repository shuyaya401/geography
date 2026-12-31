# 全球洋流与厄尔尼诺 · 1.1.0

[在线体验](https://shuyaya401.github.io/geography/ocean-currents-enso/) · [下载离线 HTML](https://github.com/shuyaya401/geography/releases/download/ocean-currents-enso-v1.1.0/Ocean-Currents-ENSO.html) · [使用说明与数据来源](../../README.md)

本版保留原有 25 条主干，增加太平洋和大西洋赤道逆流，以及北印度洋三段随季节变化的主干。入口在地球和展开图的「海域定位」中。洋流名称的默认状态、悬停、点击聚焦和手动开关沿用原版。

## 运行和验证

直接双击成品 HTML 即可离线运行。只有修改源码时才需要以下步骤。

解压后进入 `_source`。安装 Node.js 22.15 或更高版本和 npm，首次安装依赖需要联网或相应的本地缓存。本版构建环境为 Node.js 26.14.0。

```sh
npm ci
npm test
```

`npm test` 会重新生成 `dist/index.html`，依次检查嵌入资源、日均场编解码、投影和箭头几何、海岸边界、日均场取样、逆流与季风洋流。只需打包时运行 `npm run build`。随包的预处理资料足够重建成品。

## 模型与读数

- 浅金色主干表示典型流向，与暖流、寒流和绕极流分开。箭头动画用于识别方向。局部涡旋、岸边回流和个别月份的流向可能与示意不同。
- 在「海域定位」中选择太平洋或大西洋，比较向东的赤道逆流和两侧向西的赤道暖流。太平洋路径在赤道以北，并跨越日期变更线。大西洋赤道逆流有季节变化，1 月图层隐藏横贯该洋盆的整条示意线。参考 [NOAA 技术报告 109](https://spo.nmfs.noaa.gov/Technical%20Report/tr109.pdf#page=6) 和 [大西洋赤道逆流的季节变化研究](https://journals.ametsoc.org/view/journals/phoc/14/7/1520-0485_1984_014_1226_asvota_2_0_co_2.xml)。
- 北印度洋分别绘制斯里兰卡以南的季风洋流、索马里沿岸的支流和赤道附近的水流。三段独立绘制。12 月全景使用冬季示意，选择季风主干后可切到 2013 年 1 月或 7 月的月均场。参考 [印度洋季风洋流综述](https://www.sciencedirect.com/science/article/pii/S0079661102000241)、[索马里沿岸洋流研究](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2018jc013975) 和 [印度洋环流资料](https://web.iitd.ac.in/~adrao/Information/monograph.pdf#page=16)。
- 斯里兰卡以南和赤道以南显示东西分量，索马里沿岸显示南北分量。「同点对照」把选定网格带到北印度洋分屏，展示流向和合流速。5 米月均场、海温和距平同步换月。赤道剖面和日均特写仍使用原来的 3 组 12 月样本。

## 开发入口

| 功能 | 文件 |
| --- | --- |
| 状态、菜单、布局 | `src/main.js`、`src/ui.js`、`src/*.css` |
| 定位和切换投影 | `src/regions.js`、`src/map-nav.js` |
| 逆流、季节主干、取样点、日期选择 | `src/tropics.js`、`check-tropics.mjs` |
| 地球、展开图与箭头 | `src/globe.js`、`src/atlas.js`、`src/arrows.js` |
| 局部特写与流线 | `src/lens.js`、`src/streamline.js` |
| 剖面、对照与北印度洋 | `src/volume.js`、`src/pair.js`、`src/observations.js`、`src/indian.js` |
| 预处理数据、打包 | `data/`、`src/binary.js`、`src/daily-codec.js`、`pack-daily.mjs`、`build.mjs` |

仓库包含已处理好的 `data/seasons.b64`。可选的 `prepare-seasons.py` 记录了如何从 GODAS、ERSSTv5 和气候指数的原始研究资料重制 1 月和 7 月的数据。它依赖 Python、NumPy、netCDF4 和另行整理的研究资料包。常规构建和测试无需下载原始资料。内置的简版位于 `data/fallback.b64`，修改主界面时也应检查关闭 WebGL 后的入口和读数。

## 数据与署名

| 内容 | 来源 |
| --- | --- |
| 全球及北印度洋 5 米月均流场、赤道位温剖面 | [NOAA / NCEP GODAS](https://www.cpc.ncep.noaa.gov/products/GODAS/) |
| 海表温度、降水和气候指数 | [NOAA ERSSTv5](https://psl.noaa.gov/data/gridded/data.noaa.ersst.v5.html) · [GPCP](https://psl.noaa.gov/data/gridded/data.gpcp.html) · [NOAA CPC](https://www.cpc.ncep.noaa.gov/data/indices/) |
| 流场特写，约 0.49 米深的日均资料 | [Copernicus Marine GLORYS12V1](https://doi.org/10.48670/moi-00021) · `GLOBAL_MULTIYEAR_PHY_001_030` |
| 地形与海岸线 | [GMT Earth Relief](https://www.generic-mapping-tools.org/remote-datasets/earth-relief.html) · [Natural Earth](https://www.naturalearthdata.com/) |

Generated using E.U. Copernicus Marine Service Information.

模型制作与发布 · [shuyaya401](https://github.com/shuyaya401)　｜　三维渲染 · [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE)

引用时请保留作品署名和数据来源。第三方数据与程序库沿用各自的使用条款。
