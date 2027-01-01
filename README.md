# 光与材质 · 数字媒体作品集（Light & Material）

王嘉毅（Wang Jiayi）的数字媒体作品集：一个不依赖任何图片文件、用代码实时生成画面的单页站点，加上两件主作品与四件课程练习的完整源码与素材包。当前版本 **v2.6.1**。

- **在线访问（GitHub Pages）**：https://wx2282970.github.io/portfolio-light-and-material/
- **入口文件**：`index.html`（站点入口，内容与 `作品集-光与材质.html` 一致）
- **主源文件**：`作品集-光与材质.html`

---

## 一、这个作品集做了什么

整页只有一个 HTML 文件，CSS 与 JavaScript 全部内联，**没有外部 JS 库，也没有任何位图背景**。

| 模块 | 作用 | 实现 |
| --- | --- | --- |
| 首屏「光弦」 | 一百多根竖线被一束光撩动，波向两侧传播、回弹、衰减 | 自写 canvas，一维波动方程，每 ~16ms 解一次；指针位置即光源 |
| 作品带（2 块大板块） | PARRY 偏折协议、Unequaled Almanac 的图组浏览 | 大图 + 缩略图切换，说明文字与要点分栏 |
| 课程网格（4 格） | 几何构成、粒子响应场、动态海报、PARRY 入口 | 每格一条独立的 canvas 绘制循环，画面实时生成，不是截图 |
| 索引表 | 6 条作品记录，悬停出预览浮层 | 鼠标位置跟随的预览卡片，画面取自缓存或外链缩略图 |
| 材质说明 | 解释「这一页没有一张图片」的技术依据 | 可拖动的光弦小示意（第二块实时 canvas） |

交互细节：自定义光标、卷轴淡入（失败开放，内容默认可见）、板块进入时的轻微视差、缩略图与索引的浮层预览。

## 二、目录结构

```
.
├── index.html                       # GitHub Pages 入口（作品集副本）
├── 作品集-光与材质.html              # 主源文件（改内容改这里）
├── assets/
│   ├── parry/PARRY偏折协议_资产包_v1.2/
│   │   ├── 00_游戏程序/              # PARRY偏折协议_v4.0.0.html（可玩单文件）+ legacy 旧版
│   │   ├── 01_三维资源/              # .glb 低模（角色/敌人/BOSS/场景）+ .blend 汇总 + 预览图
│   │   ├── 02_设定资源/              # 世界观、技能、敌人图鉴、升级卡、数值 JSON
│   │   └── 03_视听资源/              # 概念图 png、实机截图、BGM 与音效 wav
│   ├── almanac/unequaled-almanac/    # 生成式印刷构成作品（p5.js）
│   ├── course/
│   │   ├── static/index.html         # 课程练习 · 几何构成（静态）
│   │   ├── dynamic/index.html        # 课程练习 · 粒子响应场（动态）
│   │   ├── poster/                   # 课程练习 · 动态海报（p5.js + sketch.js）
│   │   └── three/index.html          # 课程练习 · 3D 折返（早期练习，未在主页挂入口）
│   └── gallery/                      # 作品集用的展示截图（jpg）
├── .gitattributes
└── .gitignore
```

## 三、技术框架

- **纯前端静态站点**：HTML5 + CSS3 + 原生 JavaScript（ES5 语法风格，无构建步骤、无包管理器）
- **图形**：Canvas 2D（首屏光弦、四格课程卡、光标、预览浮层）
- **字体**：`miaoda.feishu.cn/fonts/css2` 自托管镜像（Noto Serif SC / Noto Sans SC / JetBrains Mono），并保留系统字体兜底
- **作品截图**：走 CDN 外链（`media.doubao.com`），因此仓库体积小、页面加载快
- **子项目**：p5.js 1.x（Almanac、动态海报）、原生 Canvas 2D + WebAudio（PARRY，单文件、无外部依赖）
- **部署**：GitHub Pages 静态托管（无服务端）

## 四、本地运行

### 1. 作品集主页

直接双击 `index.html` 即可在浏览器打开（页面无 `fetch` 依赖，`file://` 协议正常）。

若想用本地服务器（推荐，避免个别浏览器对本地文件的限制）：

```bash
# 在仓库根目录
python -m http.server 8000
# 打开 http://localhost:8000
```

### 2. PARRY 偏折协议（可玩）

```bash
# 直接双击，或
start "" "assets/parry/PARRY偏折协议_资产包_v1.2/00_游戏程序/PARRY偏折协议_v4.0.0.html"
```

单文件游戏，Canvas 2D 绘制 + WebAudio 程序化合成音效，双击即玩，无需安装任何东西。键位：`WASD` 移动，`SPACE` 展开护盾（0.18 秒内格挡为完美格挡），`SHIFT` 穿刺冲刺，`C` 时滞减速，`E` 过载爆发；波次奖励卡片可按 `1/2/3` 选择。

### 3. Unequaled Almanac / 动态海报

这两个作品用 p5.js，`p5.js` 与 `p5.sound.min.js` 已随仓库提供在同目录，直接打开各自的 `index.html` 即可，不依赖网络。

## 五、部署到 GitHub Pages

本仓库已按 GitHub Pages 的默认约定组织：根目录含 `index.html`，无需构建。

- 站点地址：https://wx2282970.github.io/portfolio-light-and-material/
- 若需重新部署：仓库 **Settings → Pages → Source** 选择 `Deploy from a branch`，分支 `main`、目录 `/ (root)`，保存后等待构建完成即可。
- 仓库内 `.nojekyll` 为空标记文件，用于跳过 Jekyll 处理、保证中文文件名与目录被原样发布。

修改作品集内容后，请同步入口副本：

```powershell
Copy-Item -LiteralPath '.\作品集-光与材质.html' -Destination '.\index.html' -Force
```

## 六、素材与许可

- 页面代码、PARRY 偏折协议（程序、三维、概念图、音频、设定文档）、Unequaled Almanac 与四件课程练习：**作者 王嘉毅**，课程作业与个人项目。
- 第三方库：p5.js 与 p5.sound（LGPL-2.1），文件随仓库提供，版权归 p5.js 社区。
- 作品集页面中的展示截图存放在 `assets/gallery/`，与页面内的 CDN 外链同源同图。

## 七、已知限制

1. 页脚联系区当前指向 GitHub 主页（`github.com/wx2282970`），未填邮箱与 Behance；如需补充，改 `作品集-光与材质.html` 后同步 `index.html`。
2. 主页的作品截图走 `media.doubao.com` 外链，若该 CDN 不可达，页面本身的 canvas 画面仍正常，仅大图缺失；仓库内 `assets/gallery/` 留有同款截图可替换为相对路径。
3. `assets/course/three/` 为早期练习，主页未挂入口，仅作存档。
4. PARRY 资产包含 `.wav` 原始音频与 `.blend` 工程，仓库约 50 MB；克隆时请预留空间。
