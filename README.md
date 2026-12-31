# 地理交互模型集

## 全球洋流与厄尔尼诺

**[打开三维地球](https://shuyaya401.github.io/geography/ocean-currents-enso/)　·　[下载离线版 HTML（28.1 MB）](https://github.com/shuyaya401/geography/releases/download/ocean-currents-enso-v1.1.0/Ocean-Currents-ENSO.html)　·　[版本记录](https://github.com/shuyaya401/geography/releases)**

从地球上追踪一支洋流，沿赤道切开太平洋，或在同一片海域看海水怎样随季风转向。既可以在课堂上投影，也可以把模型带回家离线探索。

### 同一片海，冬夏各往哪边流？

打开「海域定位」，在「北印度洋季风」中选「冬季 · 1 月」。找到斯里兰卡以南的金色圆点，切到「7 月 · 夏季」。视角和位置保持不变，箭头换了方向。

在东经 80°、北纬 4°，2013 年 1 月的东西分量为向西 32.3 cm/s，7 月变为向东 24.0 cm/s。点「同点对照」，拖动分界线比较两个月的流向。7 月的水流还偏向南，合流速为 26.3 cm/s。

### 赤道附近，哪一支逆向而行？

在「海域定位」的「赤道逆流」中选太平洋或大西洋。看浅金色的箭头，再沿南北两侧的暖流各走一遍。「回到单支」可以单独观察逆流，「三支对照」可以把三支洋流一起点亮。

### 沿赤道向西走 30°

沿着赤道下潜到水温为 20 ℃ 的地方。换个年份，得潜得更深，还是更浅？

从[西经 120°](https://shuyaya401.github.io/geography/ocean-currents-enso/#compare/2015/2022/120W)开始，拖动竖线到[西经 150°](https://shuyaya401.github.io/geography/ocean-currents-enso/#compare/2015/2022/150W)。上下两幅剖面共用一把深度尺，先看哪一年的 20 ℃ 等温面更靠近海面，再看这个关系在哪里反转。

| 赤道附近 | 2015 年 12 月 · 厄尔尼诺 | 2022 年 12 月 · 拉尼娜 | 2022 年相对 2015 年 |
| --- | ---: | ---: | ---: |
| 西经 120° | 111.3 米 | 72.6 米 | 浅了 38.7 米 |
| 西经 150° | 134.4 米 | 159.8 米 | 深了 25.4 米 |

读数从海面向下量，数值越大，位置越深。这里用南纬 2° 到北纬 2° 之间的平均位温估算 20 ℃ 等温面的深度，作为观察温跃层位置的参考。两期数据取自同一月份，比较的是同一地点在不同年份的海洋状况。

### 选择一个场景

| 直达模型 | 动手试试 |
| --- | --- |
| [全球洋流 · 展开图](https://shuyaya401.github.io/geography/ocean-currents-enso/#flat) | 用「海域定位」找到北太平洋，沿着寒、暖流的箭头看完整个环流。放大后可拖动地图。 |
| [墨西哥湾暖流 · 流场特写](https://shuyaya401.github.io/geography/ocean-currents-enso/#gulf) | 沿北美东岸向东北看，观察主流两侧弯曲的流线和涡旋。 |
| [赤道太平洋 · 立体剖面](https://shuyaya401.github.io/geography/ocean-currents-enso/#pacific) | 在 2013、2015 和 2022 年的 12 月之间切换，对照海温、20 ℃ 等温面和降水带的位置。 |
| [北印度洋 · 季风洋流](https://shuyaya401.github.io/geography/ocean-currents-enso/#indian) | 选「冬夏对照」，拖动分界线比较 2013 年 1 月与 7 月。点「索马里沿岸取样」查看同一海域的流向。 |

### 课堂与离线使用

- **离线打开**　下载 `Ocean-Currents-ENSO.html`，用支持 WebGL 2 的新版 Chrome 或 Edge 打开。模型和数据都在这一个文件里，可直接复制到教室电脑。
- **投影演示**　按 `F` 全屏，`H` 切换专注模式，空格暂停或继续，`R` 复位，`Esc` 返回。
- **洋流名称**　鼠标悬停可查看，点击或轻触主干可聚焦。需要同时查看多条洋流时，打开「名称」或在「图层」里勾选「洋流名称」。
- **读图提示**　粗箭头概括主要洋流的走向，浅金色标出逆流与季风洋流。细流线呈现局部流场。动画速度经过调整，不能据此推算航程。剖面放大了垂直尺度，单月样本仅供对照。

### 模型源码

[浏览源码与构建说明](https://github.com/shuyaya401/geography/tree/main/ocean-currents-enso/_source) · [查看场景代码](https://github.com/shuyaya401/geography/tree/main/ocean-currents-enso/_source/src)

项目使用 Three.js 和 Vite。源码包含构建所需的预处理数据和自动化测试，可以在本地重新生成单文件离线版。

### 数据与署名

| 内容 | 来源 |
| --- | --- |
| 全球及北印度洋 5 米月均流场、赤道位温剖面 | [NOAA / NCEP GODAS](https://www.cpc.ncep.noaa.gov/products/GODAS/) |
| 海表温度、降水和气候指数 | [NOAA ERSSTv5](https://psl.noaa.gov/data/gridded/data.noaa.ersst.v5.html) · [GPCP](https://psl.noaa.gov/data/gridded/data.gpcp.html) · [NOAA CPC](https://www.cpc.ncep.noaa.gov/data/indices/) |
| 流场特写，约 0.49 米深的日均资料 | [Copernicus Marine GLORYS12V1](https://doi.org/10.48670/moi-00021) · `GLOBAL_MULTIYEAR_PHY_001_030` |
| 地形与海岸线 | [GMT Earth Relief](https://www.generic-mapping-tools.org/remote-datasets/earth-relief.html) · [Natural Earth](https://www.naturalearthdata.com/) |

Generated using E.U. Copernicus Marine Service Information.

模型制作与发布 · [shuyaya401](https://github.com/shuyaya401)　｜　三维渲染 · [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE)

欢迎在课堂上演示和分享本页链接。引用时请保留作品署名和数据来源。第三方数据与程序库沿用各自的使用条款。
