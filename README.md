# 香港科技大学（广州）三维校园地图 · HKUST(GZ) 3D Campus Map

这是一个可在浏览器中环绕、平移、缩放和漫游的**南沙校区原创三维地图**（非官方）。建筑、道路、场地、水岸和树木按校园的 3D 高斯泼溅（3DGS）实景模型测绘；名称、校门编号和实景范围之外的内容来自 OpenStreetMap、学校官网与建筑师公开资料。所有三维几何体、材质和纹理均由程序生成，不包含校园照片、视频、实景模型本身、标志或地图瓦片。

An unofficial, original interactive 3D map of the HKUST(GZ) Nansha campus. It is a static site with no build step. three.js is vendored locally, so no CDN is needed at runtime.

![沿中轴线飞过校园：礼仪广场、行政楼、中枢平台、图书馆](docs/fly.webp)

<table>
  <tr>
    <td width="50%"><img src="docs/garden.webp" alt="从行政楼上方看中心花园与中枢平台"><br>中心花园与中枢平台</td>
    <td width="50%"><img src="docs/library.webp" alt="从中枢平台上方看图书馆和它的拱门"><br>图书馆</td>
  </tr>
  <tr>
    <td><img src="docs/wings.webp" alt="从西侧看 W1 到 W4 的端部、庭院与连桥"><br>西侧翼楼与庭院</td>
    <td><img src="docs/dorms.webp" alt="从笃学路上方看学生宿舍"><br>学生宿舍与笃学路</td>
  </tr>
  <tr>
    <td><img src="docs/sports.webp" alt="体育馆的草坡屋顶、田径场和看台"><br>体育馆与田径场</td>
    <td><img src="docs/night.webp" alt="夜里亮着灯的图书馆和翼楼"><br>夜晚</td>
  </tr>
  <tr>
    <td><img src="docs/hall.webp" alt="嗨呗天地：蓝色看台、画着图案的柱子和映着字的青绿地坪"><br>嗨呗天地（W1 首层）</td>
    <td><img src="docs/corridor.webp" alt="W1 首层走廊：彩色漩涡墙面和两排灯带"><br>W1 首层走廊</td>
  </tr>
  <tr>
    <td><img src="docs/workshop.webp" alt="智能自动驾驶技术中心的车间：试验车、机器狗、包着铝箔的风管和朝南的大玻璃门"><br>智能自动驾驶技术中心的车间（W1 首层）</td>
    <td><img src="docs/center.webp" alt="移开楼层后俯瞰智能自动驾驶技术中心：右边是办公室，中间是会议室和铺着格子地垫的场地，左边是实验室，前面是车间"><br>移开楼层，俯瞰同一个中心</td>
  </tr>
  <tr>
    <td><img src="docs/laboratory.webp" alt="智能自动驾驶技术中心的实验室：机械臂、绿色台面的工作台、黑色幕布和隔着玻璃的车间"><br>同一个中心的实验室</td>
    <td><img src="docs/office.webp" alt="智能自动驾驶技术中心的办公室：成排的工位、显示器和天花上的灯管"><br>同一个中心的办公室</td>
  </tr>
</table>

本页的图都由地图自己渲染（`tools/media.mjs`），没有照片。地图数据 © OpenStreetMap 贡献者（ODbL）。

## 打开方式 · How to open

在线访问：<https://superyuh666.github.io/hkust-gz-campus-map/>（GitHub Pages，由 `main` 分支直接发布；根目录的 `.nojekyll` 让 Pages 原样提供所有文件）。

本地打开：浏览器不允许从 `file://` 加载 ES 模块，所以直接双击 `index.html` 打不开地图。请在仓库目录启动任意静态服务器：

```bash
cd /path/to/this/repo
python3 -m http.server 8000
# 然后在浏览器打开 http://localhost:8000/
```

其他静态服务器也可以，例如 `npx serve .` 或 `php -S localhost:8000`。浏览器需要支持 WebGL 2，较新的 Chrome、Edge、Firefox 或 Safari 均可。场景通常在几秒到十几秒内生成，之后无需联网；只有“数据来源”中的外部链接需要网络。

## 操作 · Controls

| 操作 | 说明 |
| --- | --- |
| 左键拖动 / 右键拖动 / 滚轮 | 旋转 / 平移 / 缩放（向光标处缩放） |
| 悬停建筑 | 显示名称提示 |
| 单击建筑 | 打开信息面板：中英文名、编号、简介、楼内设施、精度说明和参考来源 |
| 双击建筑、点击地图标签或列表项 | 飞至该建筑 |
| 左侧列表 | 分类图例与建筑列表，可按中文、英文或编号搜索（如 `E1`、`图书馆`、`宿舍 6`） |
| 重置视角 / 俯视 | 回到默认全景 / 切换为正上方俯视 |
| 漫游模式 | 第一人称步行，操作和第一人称游戏一样：点“漫游”后鼠标直接环顾，W A S D 移动，Shift 奔跑，空格跳，C 蹲下，滚轮调视野宽窄，按住右键放大，F 查看眼前的建筑，Q / E 转身，R 还原视野；Esc 先松开鼠标，再按一次退出。触屏上左半边推着走，右半边环顾，双击右侧跳。也可以用手柄 |
| 标签 / 树木 | 显示或隐藏标注 / 树木 |
| 光照（工具栏上的时间） | 光照与时间面板：拖动 24 小时时间轴，或选清晨 / 上午 / 正午 / 午后 / 黄昏 / 夜晚；切换春分 / 夏至 / 秋分 / 冬至 / 今天；▶ 播放一天的光影变化；“现在”跳到北京时间当前时刻；可关闭投射阴影 |
| 信息面板按钮 | 飞到这里、从这里漫游、复制链接（链接带 `#编号`，如 `#LIB`，打开即定位到该建筑） |
| 嗨呗天地（W1 首层） | 在列表或标签中选中后，W1 三层以上的楼层和门厅的屋面暂时移除，可俯瞰大厅与门厅（剖切视图）；“从这里漫游”从大厅里开始，可沿大楼梯走上回廊、登上看台、绕过水池，从南门走到室外，也可穿过门厅上二楼、出正门，经电梯走廊走进 W2，或从西门沿 W1 的首层走廊走到两翼之间的院子和庭院下面的架空层，或从北门进 W2 的休息区，再到 W2 与 W3 之间的院子 |
| 智能自动驾驶技术中心（W1 首层） | 选中后同样移开上面的楼层，可俯瞰办公室、会议室、实验室和车间；“从这里漫游”从车间里开始，可以穿过实验室和办公室走到 W1 的首层走廊，也可以从玻璃门走到 W1 南侧的车道 |
| 关于 | 校园概况、数据来源、哪些内容准确或近似、快捷键、许可信息 |
| 指北针 / + − | 点击指北针朝向正北；+ − 缩放 |
| Esc | 依次关闭对话框、光照面板、漫游（先松开鼠标，再退出）和当前选择 |

键盘快捷键：`/` 或 `Ctrl/⌘ K` 搜索（↑ ↓ 选择，Enter 打开），`R` 重置视角，`T` 俯视，`N` 朝北，`L` 标签，`+ / −` 缩放，`[ / ]` 时间前后 30 分钟。漫游时 `T`、`N` 不起作用，`R` 还原视野。

<table>
  <tr>
    <td width="50%"><img src="docs/ui.webp" alt="选中图书馆：左侧列表、标签和右侧的信息面板"><br>选中图书馆，右侧是信息面板</td>
    <td width="50%"><img src="docs/cutaway.webp" alt="选中嗨呗天地：上面的楼层移开，俯瞰大厅、门厅和走廊"><br>选中嗨呗天地，上面的楼层移开</td>
  </tr>
</table>

漫游：从正门穿过门厅和嗨呗天地，走进 W1 的首层走廊。

![第一人称漫游：正门、门厅、嗨呗天地、W1 首层走廊](docs/walk.webp)

再从走廊走进智能自动驾驶技术中心，穿过办公室、实验室和车间，从玻璃门出来。

![第一人称漫游：智能自动驾驶技术中心的办公室、实验室、车间和门外的坡道](docs/rooms.webp)

## 渲染说明 · Rendering notes

![九月的一天，从清晨到入夜的光](docs/day.webp)

- **按需渲染，静止时逐帧精修**：相机移动、悬停、动画或面板操作时才绘制。画面停下后，相机位置、太阳圆面与遮蔽采样每帧错开一点，约半秒内把 32 帧平均成一张，得到干净的边缘与随距离变软的阴影。
- **移动时每个像素只画一次**：不用多重采样，靠时间抗锯齿——每帧错开不到一个像素，按深度把上一张图挪到现在的位置再混合。一帧最多画 200 万像素（低画质 90 万），高分屏上由前几帧补足；窄于四分之一像素的构件移动时先不画，停下再画全。
- **少切换、少重叠**：整个校园只用三套材质（墙地、窗、透明玻璃），悬停或选中的建筑临时换上会发光的一份。绘制时先建筑，再植物，然后地面，天空最后，被挡住的地面和天空不用再算。路缘、标线和车辙里几乎共线的点生成时就合并。
- **一帧的流程**：场景一次画进两张 HDR 图（直射光、环境光）→ 半分辨率 GTAO，只压暗环境光（深度按像素中心读取，斜看的墙面不起条纹）→ 水面与室内抛光地面的倒影 → 泛光 → 明暗适应与局部曝光 → 胶片式色调映射 → 时间抗锯齿 → 锐化。
- **光**：太阳按 NOAA 公式定位，三张由密到疏的阴影图只贴合相机看得到的那部分校园，移动时一直留用，视野出界才重画，一帧最多一张；天空颜色随太阳高度变化，并生成环境光；每个位置能看到多少天空、朝哪个方向，加载时算成一张体积图，庭院、檐下和树下因此更暗。夜间的路灯光预先算成一张地面光照图；墙面的泛光、轮廓灯和水边的灯带是贴在表面前的光片，天黑后才绘制。
- **反弹光**：背阴处是被向阳处照亮的——架空层底面映着门前的广场，墙脚映着草地，窄院子里两面墙互相照亮。校园里每隔 4 米放一个点，分八层高度，各向约三十个方向看出去；看到的东西取玻璃倒影那两张图里的颜色，收到的光存成一张体积图，所有材质都读它。光线穿行靠一张 2 米一格的地图，每格用 64 个二进制位记下哪些高度是实的，桥下、檐下、架空层都能穿过。光线变化后每帧算一份，17 帧更新完。方法源自 Greger 等人的辐照度体（The Irradiance Volume，1998）和 Majercik 等人的动态漫反射全局光照（DDGI，JCGT 2019）。只在高画质下有。
- **天空和远处**：天空由三种颜色叠成：头顶的蓝、低处的浅蓝、贴着地平线的白色薄雾，各自的亮度按五张校园照片里不同仰角的天空量出来，其中三张求出了相机位置；太阳四周约四十度以内被散射光照得发白，背着太阳的一侧是深蓝。远处的东西按距离融进同一层雾，校园上空几乎没有，2.7 公里处约七分之一，6 公里处四成；模型边缘以外的平原在天空的着色器里接着画下去，地平线因此没有一条硬边。
- **曝光**：像照相一样，曝光随画面的明暗略微调整；白天的天空不跟着变（照片里无论前景明暗，天空都差不多亮）；再把大片的亮处收回一些，天空和向阳的白墙不会发白，暗处和材料的纹理保持原样。“大片”是按亮度相近的邻域算的（双边网格，Chen、Paris、Durand 2007），所以屋檐和天空的交界处没有光晕。亮度分布对照建筑师的照片调过。
- **材质**：没有任何贴图文件。烤漆金属、阳极氧化铝、镀锌铁皮、GRC 板、真石漆、石材铺装、沥青、路面标线、包风管的铝箔、草地等 51 种表面在启动时由 GPU 算成纹理数组，所有不透明表面共用一个着色器，换材料不增加绘制次数。各栋楼用什么材料、什么色调，对照建筑师公开的照片和资料。窗后的房间用室内映射（interior mapping）逐像素推算，有真实的视差，但没有几何体。
- **材质细节**：草地、沥青、砾石这类没有接缝的表面按六边形随机铺贴，看不出重复；铺装和金属板每一块的色调和倾斜都略有不同；走近到十几米以内，会叠加一层更细的颗粒（花岗岩斑点、水泥气孔、漆面橘皮纹等）。远处的肋板和接缝小于一个像素时，它们的起伏转成粗糙度，不会闪烁；凹槽里另有随太阳高度变化的微阴影。
- **栏杆与格栅**：成排的细扁钢、遮阳格栅和遮阳百叶不建几何体，每段只有一张面片，由着色器算出每个像素被杆件挡住多少：斜着看会露出杆件的宽面，远看平均成均匀的灰，既省又不闪。
- **玻璃倒影**：光线变化时，从正上方给校园拍两张图（一张带高度，一张是向外摊平的墙面）；每块玻璃沿反射方向在高度图上找到映出的东西，再到图里取颜色。所以窗里映着对面的树、草地和楼，位置和光线都对，又不必把场景再画一遍。高度图缩小时每格留下最高的一点（做法见 Tevs、Ihrke、Seidel 2008 年的 Maximum Mipmaps 论文）；光线先一大格一大格地走，碰到可能挡住它的格子才换小格，到最细一格再求出交点，所以远处的楼和树冠都不会漏掉，轮廓也是平滑的。从上方只看得见树顶，所以遇到树时改为和一个边缘参差的椭球、一根树干求交，树冠底下照样映得出后面的草地。每块玻璃和框差一点点角度，钢化玻璃表面还有细小的波纹，倒影因此在窗框处错开、线条微微弯曲。窗洞上沿和两侧直接按几何算：抬头看时，玻璃上半截映着楼板的底面。这些只在高画质下有（窗洞的部分低画质也有）。
- **植物**：树叶图集也是启动时画的：树冠由枝条撑起，枝条上带着画好的小枝，阳光和天光照进树冠会逐渐减弱；贴近看时，每片叶子各有朝向，受光有深有浅，侧对着眼睛的叶片会淡出，不会拉成一条条直线，树皮有裂纹；棕榈的羽叶由几列小叶组成，上下两面受光不同，树干上留着老叶柄的菱形疤痕；四千多棵树按实例绘制，随距离切换四级细节。高画质下，视点附近的草地会长出一根根草叶：近处密，远处少而宽，每小块地只画它需要的那一部分。
- **画质与速度**：移动时如果一帧仍超过 24 毫秒，依次去掉面板的毛玻璃、减少草叶、降低移动时的分辨率。触屏设备默认用低画质；网址后加 `?q=high` 或 `?q=low` 可以指定。
- **漫游**：走路的人是一根半径 26 厘米的圆柱。碰到东西时先贴上去，再沿着它滑过去，遇到墙角绕开；46 厘米以下的路缘、台阶和长凳直接迈上去；万一被卡住会自动退开。速度在十分之一秒内起落，和帧率无关；上下楼梯时视线平滑升降，奔跑时视野略微放宽。室外凡是高 0.5 到 1.55 米的东西（汽车、立柱、栏杆、花箱……）都按画出来的三角形挡人（`js/bodies.js`），不用逐件登记；草和灌木可以穿过。
- **远处不闪**：深度缓冲用浮点数、近大远小地存（reversed-Z），几百米外相距一指宽的两个面也分得清先后。比一个像素还细的栏杆和百叶，这一帧画到、下一帧又画不到；每个像素记住自己最近的明暗起伏，时间抗锯齿据此放宽取舍，它们就不再眨。树在两级细节之间有一段过渡，两级各画一部分像素；贴着眼睛的叶子逐渐让开。人停停走走时，画出来的构件不增不减。
- **标签**：每个标签是独立的合成层，移动时浏览器只挪动画好的图，不重画整页文字；停下后对齐到整像素，字迹清楚。
- **室内（嗨呗天地、门厅、W1 与 W2 的走廊、智能自动驾驶技术中心）**：W1 首层的两层通高展示厅（`js/campus/highbay.js`）、它前面 W1、W2 共用的门厅（`js/campus/lobby.js`）、它西门外约 80 m 长的首层走廊（`js/campus/corridor.js`，连同走廊外段旁边、庭院下面的架空层）、它北门外 W2 的走廊与休息区（`js/campus/foyer.js`），以及走廊南侧智能自动驾驶技术中心的办公室、会议室、实验室和车间（`js/campus/iadc.js`）是真正的几何体：门厅、三跑楼梯、二楼、穿过 W2 的电梯走廊、大厅和两座楼的走廊连成一片，可以从正门一路走到 W1 外端的院子，穿过车间走到 W1 南侧的车道，或穿过大厅走到 W2 与 W3 之间的院子。人在室内、站在门口往里看，或打开剖切视图时才画它们，其余时候窗后是着色器推算的房间，所以远看不多花时间。选中嗨呗天地或智能自动驾驶技术中心时，上面的楼层、门厅的屋面和室内的天花一起暂时隐藏（剖切视图），拾取会跳过隐藏的物体。漫游时室内有分层地面：楼梯按坡度升高，看台逐级升高，回廊边缘有栏杆挡住。屏幕、网和海报的画面是程序绘制的画布纹理。
- **室内的光**：每间屋子有自己的光照，第一次走近时分几十帧算好。先把屋子切成 20 厘米的体素，从发光天花、射灯、屏幕和窗户出发追踪光线，再算几次反弹，得到两张体积图：一张告诉每个位置各方向来多少光（所以白墙挨着青绿楼梯会泛青，平台下面被发光天花照亮），另一张让地坪、不锈钢和玻璃映出周围。一个方向的光特别强时，按 Geomerics 的公式从球谐系数还原（Reconstructing Diffuse Lighting from Spherical Harmonic Data，CEDEC 2015），背光的一侧不会算成负数。抛光的地坪再在画面里沿反射方向逐步找一遍（McGuire、Mara，Efficient GPU Screen-Space Ray Tracing，JCGT 2014），椅腿、门框和楼梯的倒影因此是清楚的，画面以外的部分由体积图补上。白天从里往外看，窗外会比室内亮。
- 参考了同类三维地图的做法：Mapbox Standard 的光照预设（dawn / day / dusk / night）、ArcGIS Daylight 组件的时间轴与季节切换、CesiumJS 的动态环境光，以及 three.js 社区关于城市与建筑场景布光的讨论。
- 材质参考的开源项目：[mmikk/hextile-demo](https://github.com/mmikk/hextile-demo)（六边形铺贴）和 [google/filament](https://github.com/google/filament)（法线起伏转粗糙度、微阴影、四次采样的阴影滤波、时间抗锯齿）；室内光照参考了 [Godot](https://github.com/godotengine/godot) 的 VoxelGI（体素锥形追踪）和 LightmapGI（球谐系数的还原），环境光遮蔽参考了 [XeGTAO](https://github.com/GameTechDev/XeGTAO)（按像素中心读深度）；树的生长方式（主干、逐级分枝、枝头挂叶片）参考了 [ez-tree](https://github.com/dgreenheck/ez-tree)。着色器都为本项目重写，没有使用它们的贴图。
- 漫游参考的开源项目：[Quake III Arena](https://github.com/id-Software/Quake-III-Arena)（贴着墙滑行、跨上台阶、加速与刹停）、[Rapier](https://github.com/dimforge/rapier)（和墙留一道缝、把卡住的人推出来）、[Source SDK 2013](https://github.com/ValveSoftware/source-sdk-2013)（上下楼梯时视线平滑）、[three.js](https://github.com/mrdoob/three.js) 的第一人称射击示例（一帧分几小步走）、[Quality Godot First Person Controller](https://github.com/ColormaticStudios/quality-godot-first-person-2)（奔跑时放宽视野、滤掉浏览器误报的鼠标跳动）和 [PlayCanvas](https://github.com/playcanvas/engine)（双拇指触控、手柄死区）；防闪参考了 [Unity HDRP](https://github.com/Unity-Technologies/Graphics) 和 [FSR 2](https://github.com/GPUOpen-Effects/FidelityFX-FSR2) 的时间抗锯齿。只取做法和数值，没有使用它们的代码。

## 文件结构 · Files

```
index.html                 页面骨架、import map、关于与数据来源对话框
css/style.css              界面样式（含窄屏布局）
js/main.js                 应用入口：渲染器、相机、按需渲染循环、拾取与高亮、飞行动画、漫游切换、链接定位
js/ui.js                   侧栏列表与搜索、信息面板、工具栏、光照面板、快捷键、提示、指北针、比例尺
js/labels.js               建筑标签：按距离分级显示并避免重叠
js/walk.js                 第一人称漫游：鼠标、键盘、触屏与手柄，走、跑、跳、蹲，贴着障碍滑行
js/bodies.js               漫游时挡人的东西：从室外画出来的三角形里读出半人高处有什么
js/walk-spot.js            给“从这里漫游”找起点：校园以内、脚下是路或草地、看得见整栋楼、最好在向阳的一侧
js/effects.js              选中 / 悬停时地面上的光环
js/geo-utils.js            平面几何工具（投影、多边形、偏移、空间索引）

js/campus/                 校园的几何，每个地方一个模块；index.js 是建造顺序，campus.js 管理场景、拾取、碰撞与信息登记
  ground.js                地面、铺装、草地、道路与标线（asphalt、tones 管色调）；yards / street / avenues / boulevard / east / west / bend / site 是各处道路、院子与公园的细部（bend 是联排小楼北面河湾里的公园，terrace 是那里的临水木平台与台阶在地形里的切口）
  wings.js                 八座翼楼与连接体（wing-ends 两端、wing-bays 立面、wing-roofs 屋顶、plant 设备、courts 庭院、stair-court 平台下带楼梯的院子）
  hub / lobe / library / admin / uac / garden / plaza / bridges   中枢（lobe 是它的首层和西南角）、图书馆、行政楼、活动中心、花园、礼仪广场、连廊
  highbay / lobby / corridor / foyer / iadc / inside
                           嗨呗天地；W1 与 W2 的门厅、楼梯和电梯走廊；W1 的首层走廊与庭院下的架空层；W2 的走廊与休息区；智能自动驾驶技术中心；把几间屋子连成一片供漫游与剖切
  dorms / faculty / villas / play   宿舍、教职工住宅、联排小楼、游乐场（dorm-fronts、faculty-fronts 立面，dorm-roofs 屋顶）
  gym / sports             体育馆；看台、田径场与球场
  services / garage / ramps   数据中心、能源中心、实验室与门诊部；车库坡道
  works.js                 工地：裸土、积水、围挡、机械与堆料
  water / trees / turf / props / vehicles / surroundings   河涌与水岸、植物、草地色调、路灯等街道设施、汽车与电动车、校外环境

js/build/                  几何工具：mesher（写网格）、divide（大网格按区域与构件粗细分块）、shape（曲线与轮廓）、facade（立面构件）、indoor（室内的墙、门、栏杆、家具，以及一间屋子的登记）、office（办公桌椅、电脑、柜子与实验台）、gear（车间和实验室里的器材、机器狗与车辆）、pictures（屏幕与海报的画面）、letters（文字）、tree（树形）
js/materials/              材质：surfaces（所有不透明表面）、glass（玻璃与窗后的房间）、water、foliage（树叶）、shine（夜里照亮墙面与地面的灯光）
js/render/                 渲染：pipeline（一帧的流程、时间抗锯齿）、sun（阴影图）、sky（天空与环境光）、skyvis（天空可见度）、relief（玻璃倒影）、bounce（反弹光）、room（室内光照）、lamps、blades（草叶）、bake（纹样计算）、chunks（共用着色器）、warm（一边生成校园一边编译着色器，缩短等待）、context（显卡资源被收回后恢复原来的画面）

js/data/campus-info.js     人工整理的建筑信息、分类与参考来源（每条信息注明出处）
js/data/campus-geo.js      由 OSM 导出生成的几何数据（ODbL 派生数据库，勿手改）
js/data/landscape.js       地面分类、道路轮廓、树木与车辆（从实景模型的高度图和颜色图得到）
js/data/*-plan.js          各处的测绘数据：wing、core（中枢与花园）、south（行政楼、广场、活动中心）、dorm、court、play、faculty、villa、
                           sports、boulevard（笃学路）、street、east、west、river、bend（河湾公园）、yard、site、park、walk（连廊）、highbay（嗨呗天地、门厅与 W1、W2 的走廊）、iadc（智能自动驾驶技术中心）、lamp、works（工地）
js/data/grass-map.js、road-tones.js、soil-map.js、track-map.js   草地、沥青、裸土的平均色调与车辙方向（3–5 m 网格）

cs2/                       教学区的 CS2（Hammer）白模：生成、预览与 FBX / OBJ 导出，说明见 cs2/README.md
tools/cs2/                 CS2 白模的无头导出与检查脚本（npm run export / walk / fbx / shots）
AGENTS.md, CLAUDE.md       给编程 agent 的工作说明（CLAUDE.md 只是引用 AGENTS.md）
docs/                      本页的图片，由 tools/media.mjs 生成
tools/media.mjs            用地图渲染 docs/ 里的截图与动图（node tools/media.mjs [名字…]，用 tools/cs2 里装的 Playwright）
tools/preload.mjs          把所有模块写进 index.html 的预加载清单（加、删或移动模块后运行一次）
tools/overpass_query.overpassql   获取 OSM 数据所用的 Overpass 查询
tools/extract_osm.py       将 Overpass JSON 转换为 js/data/campus-geo.js
vendor/three/              three.js r188（MIT，未修改，含 VERSION.txt 校验信息）
```

### 重新生成 OSM 数据 · Regenerating the geometry

```bash
curl -s --data-urlencode "data@tools/overpass_query.overpassql" \
     https://overpass-api.de/api/interpreter -o /tmp/hkustgz_osm.json
python3 -I tools/extract_osm.py /tmp/hkustgz_osm.json js/data/campus-geo.js
```

当前数据快照为 `osm_base 2026-12-21T07:30:51Z`。用同一份导出重新运行提取脚本，输出与仓库中的文件逐字节一致。OSM 数据更新后，若 ID 有变化，可能需要同步调整 `js/data/campus-info.js` 中引用的 OSM ID。

## 数据来源 · Sources used（访问于 2026 年 12 月）

1. OpenStreetMap，校园范围（way 894157108）及校内要素：<https://www.openstreetmap.org/way/894157108>。用于名称、层数、校门、实景范围之外的道路与河涌，也是全图配准的底图。数据 © OpenStreetMap 贡献者，ODbL 1.0。
2. 港科大（广州）官网 · Campus Design：<https://www.hkust-gz.edu.cn/?p=34>
3. 港科大（广州）官网 · Campus Buildings Topping Out（2021-10-19）：<https://www.hkust-gz.edu.cn/2021/10/19/hkustgz-campus-buildings-topping-out>
4. 港科大（广州）官网 · Sports Facilities：<https://www.hkust-gz.edu.cn/?p=264>
5. 港科大（广州）官网 · About：<https://www.hkust-gz.edu.cn/?p=16>
6. 学生指南 · Library Services：<https://studyathkustgz.hkust-gz.edu.cn/detail-816>
7. 学生指南 · Facilities Support：<https://studyathkustgz.hkust-gz.edu.cn/detail-818>
8. 学生指南 · Campus Map：<https://studyathkustgz.hkust-gz.edu.cn/detail-819>
9. 实验室名录（各楼实验室）：<https://lsd.hkust-gz.edu.cn/?p=367>
10. 先进材料学域 · Contact & Directions：<https://amat.hkust-gz.edu.cn/about/contact-directions/>
11. 信息技术部 · 智慧教室通知：<https://itdid.hkust-gz.edu.cn/en/detail-766>
12. KPF 项目页 · HKUST(GZ)：<https://www.kpf.com/project/hkustgz>
13. KPF 项目页 · University Activity Center：<https://www.kpf.com/project/hkust-university-activity-center>
14. Arup 项目页 · HKUST Guangzhou：<https://www.arup.com/projects/hkust-guangzhou/>
15. Building Design+Construction（2022-10-18）：<https://bdcnetwork.com/carbon-neutral-ready-university-campus-opens-hong-kong>
16. 中国新闻网（2021-06-30）：<https://www.chinanews.com.cn/gn/2021/06-30/9510540.shtml>
17. 中国日报网（2022-09-15）：<https://cn.chinadaily.com.cn/a/202209/15/WS6322ec2ba310817f312ee37e.html>
18. 维基百科 · 香港科技大学（广州）：<https://zh.wikipedia.org/wiki/%E9%A6%99%E6%B8%AF%E7%A7%91%E6%8A%80%E5%A4%A7%E5%AD%A6%EF%BC%88%E5%B9%BF%E5%B7%9E%EF%BC%89>
19. ArchDaily · HKUST(GZ) / KPF（2023-01-18）：<https://www.archdaily.com/995079/hong-kong-university-of-science-and-technology-guangzhou-kpf>
20. KPF 项目照片与分期总图：仅用于参考造型，未在应用中使用或分发。
21. Esri World Imagery 卫星影像：<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer>。较早的版本用它与 OSM 轮廓叠合核对屋顶布局；仅作参考，未在应用中使用或分发。
22. 中国教育在线（广东）·“红鸟拍档”未来技术学院冬季校园开放日通知（2024-12-17）：<https://guangdong.eol.cn/gdgd/202412/t20241217_2646752.shtml>。签到地点为“W1-1楼-嗨呗天地（Highbay）”。
23. reMIX 临界工作室 · HKUST(GZ) Red Bird Maker Space：<https://remix-studio.com/M12_HKUST>。面积（High Bay 950 m²，全部约 9,000 m²）与功能轴测图。
24. gooood · 香港科技大学（广州）红鸟创客空间 / reMIX 临界工作室：<https://www.gooood.cn/red-bird-maker-space-by-remixstudio.htm>。设计说明与照片（© 张超）；照片仅作造型参考，未在应用中使用或分发。
25. 港科大（广州）未来技术学院 · 红鸟学创空间：<https://cft.hkust-gz.edu.cn/facilities-and-labs/red-bird-maker-space/>。大教室与工坊的位置、总面积及《红鸟学创空间分布地图》。
26. 港科大（广州）校园 3D 高斯泼溅（3DGS）实景漫游：<https://hkustgz-tour.dreamscrf.com/>。整个校园的实景模型，是本地图位置、形状、高度与颜色的主要依据（见下文“实景测绘”）；仅作测量与造型参考，未在应用中使用或分发。
27. W1 室内、门前广场与花园水池边的实地照片与视频（2026 年 12 月，未公开）：十六张照片和七段视频，拍到从花园到正门的路、中枢连廊下的正门、门厅、嗨呗天地、W1 的走廊、智能自动驾驶技术中心、W2 的走廊与休息区和 W2 墙上的楼层平面图。仅作测量与造型参考，未在应用中使用或分发。
28. 新华社 · 活力中国调研行丨全自动收椅机器狗来了（中国日报网转载，2026-07-02）：<https://cn.chinadaily.com.cn/a/202607/02/WS6a460b79a310d709c2fbb873.html>。智能自动驾驶技术中心的研究方向与项目。
29. KPF 项目页 · Administration Building：<https://www.kpf.com/project/hkust-administration-building>。行政楼立面的意象与材料。
30. Global Design News · University Activity Center / KPF：<https://globaldesignnews.com/kohn-pedersen-fox-associates-have-completed-a-structure-incorporates-sweeping-organic-forms-that-harmonize-with-the-natural-terrain-of-the-campus>。活动中心外墙金属型材的喷涂工艺。
31. Aalborg White · HKUST(GZ) GRC façade：<https://aalborgwhite.com/projects/hong-kong-university-science-and-technology-guangzhou-campuskpfgrc-facade>。校园的 GRC 外墙板。

应用内“数据来源”对话框列出同一份清单。每栋建筑的信息面板会写明它的具体出处。

## 实景测绘 · How the campus was measured

校园的 3D 高斯泼溅实景漫游（来源 26）是这张地图的主要依据。做法如下：

1. **高度图与颜色图**：在浏览器里把实景模型的全部高斯点从正上方投影到 0.5 m 一格的网格，每格记下最高点、最低点与颜色。
2. **配准**：先取数据中心与足球场中心求相似变换（旋转约 −117.3°，1 个单位约合 1103.5 m），再按 31 栋建筑与 OSM 轮廓的偏移拟合一个平滑的二次校正（最大 4 m）。校正后独立建筑与 OSM 轮廓仍有约 1–2 m 的差别。八座翼楼的 OSM 轮廓描自倾斜航拍，比地面和中枢偏东约 6.5 m，这里按实景放置。
3. **描图**：在配准后的俯视图、各层高度的水平剖切图上描轮廓、铺装、路缘、标线、水岸和屋顶设备；在正立面视图上量层高、墙垛、阳台与洞口；高度取自高度图。结果写进 `js/data/` 下的各个 `*-plan.js`，文件开头写明方法、单位与精度（多数为 0.3–0.5 m）。
4. **自动部分**：地面按颜色与高度分类成草地、铺装、裸土与灌木；树木取植被高度的峰值（位置约 0.5 m，冠幅约 10%，树高约 1 m）；草地、沥青与裸土的色调只保留每 3 m 一格的平均值，车辙只保留每 5 m 一格的方向。
5. **对照**：把实景与模型从同一位置、同一角度渲染成并排的图，逐块比较、修改。

实景模型的拍摄时间未知，工地、车辆等是拍摄当天的样子。它本身没有被下载进仓库；应用里只有量出来的轮廓、尺寸与平均色调，没有它的图像或点云。与 OSM 不一致的地方（宿舍与教职工住宅的层数、行政楼高度、消防中心的名称等）都在条目中注明。

## 准确与近似 · What is accurate vs approximate

**较准确（量自实景模型，或来自 OSM 与官方资料）**
- **位置、形状与高度**：校园范围内的建筑、道路、广场、水道、球场与绿地。多数轮廓误差约 0.3–0.5 m，建筑标高约 0.2–0.5 m；树下和被遮挡的地方约 1–2 m。
- **立面与屋顶**：翼楼、行政楼、图书馆、中枢、13 栋学生宿舍、7 栋教职工住宅、体育馆、数据中心、能源中心等的层高、墙垛、阳台、门洞、女儿墙与屋顶大件设备。宿舍与教职工住宅的层数按实景立面数出，不少与 OSM 不同。
- **翼楼之间的庭院**：架在裙楼上的花园，以及 W2–W3、E2–E3 之间的平地院子——连接体前有一块架空平台，两道楼梯下到草地，漫游时可以从下面穿过，也可以走上去。平台下的柱子和玻璃后面是推断。
- **连廊**：中枢伸向学术连廊的五条，图书馆通往 W4、E4 的两条，W1—行政楼、行政楼—活动中心、活动中心—E1 三条，以及翼楼之间四座露天连桥（OSM 没有这些数据）。连廊在 W1、E1、W4、E4 悬挑盒子下面的几米从上方看不到，按 KPF 从花园拍的照片一直接到墙上，桥头的门是推断。
- **道路与标线**：笃学路与校内各条道路的车道、路缘、绿化带、骑行道、斑马线、箭头与停车位，约 0.1–0.3 m。
- **树木与路灯**：校园内约 4,500 棵树，以及逐盏读出的路灯与庭院灯。
- **中央水道与河岸**：水道的走向、压顶与两端水池；四龙涌、占田涌在校园旁边的水边线（OSM 在这里偏 5–6 m）。
- **名称、编号与楼内信息**：各条注明出处。体育馆高度 15.85 m 和运动设施规模来自官网。
- **太阳与阴影**：太阳方位与高度按校园经纬度（约 22.89°N、113.48°E）和北京时间，用 NOAA 简化公式计算，误差在零点几度量级。

**近似或推断**
- **看不到的部分**：树下与檐下的墙面，W2、W3、E1–E3 裙楼的部分门窗，车库坡道下段，桥底，都按相邻部分推断；D4B、D6B、D6C 南端在实景中较模糊，立面节奏把握较小。
- **细小构件**：阳台门、空调外机、屋顶阀门与小风管、座椅、灯具、车辆的外形为示意（位置和颜色按实景读出，车型不指任何品牌，车牌留白）；球场划线按标准尺寸。
- **材料**：行政楼、活动中心、中枢和翼楼的外墙、吊顶、栏杆按 KPF 的照片辨认；其余建筑按实景模型的颜色推断是金属、涂料还是石材。纹样的尺寸、新旧和标线的磨损为示意。
- **室内与夜景**：窗后的房间、亮着的窗户与灯光颜色是随机或示意的；体育馆墙面、图书馆轮廓和中央水道边的灯按建筑师发布的傍晚照片布置，亮度为示意。白天的天空、远处的雾、阴影深浅和曝光参照建筑师的照片调整，按能见度约 40 公里的晴天表现，不考虑当天天气；云的形状是随机的。
- **植物、水与玻璃的颜色**：草地、树叶、河水和蓝色步道的色相与深浅按 KPF 的航拍和人视照片校正，偏橄榄色；实景模型里的河水带着天空的反光，不能直接用。翼楼与行政楼的玻璃正面约反射七分之一的光，斜看时更多，也是对照照片估的；宿舍的玻璃反光弱一些。季节变化没有表现。
- **植物**：树种按树形与颜色挑选；草叶、灌木与花为示意。
- **地形**：全图按平地表示。实景中笃学路向东侧的桥升高约 3.5 m，教职工住宅区低约 1 m，两条河边的绿带低 1–2 m；河床与水深为典型断面。
- **实景范围之外**：地铁高架与东涌站、外围道路、河涌远段、农田、远处的树和路灯依据 OSM，造型为示意；5、6、7 号门的岗亭也是示意。
- **临时物**：工地的机械、土堆、积水与围挡，未完工的图书馆屋面，都是拍摄当天的样子；横在内二路与内五路路口的一段临时围挡没有画。
- **嗨呗天地、W1 与 W2 的门厅、两座楼的首层走廊**：“位于 W1 首层”来自开放日通知；大厅与门厅的位置、大小和大的布局按实地照片与视频（来源 27）、W2 墙上的楼层平面图、reMIX 的功能轴测图和实景模型的水平剖切图测绘。大厅由四张照片和一段视频的相机联合求解：横向约 0.15 m，沿大厅方向约 0.3 m，高度约 0.05 m；大楼梯沿大厅方向可能差到 0.7 m，因为站在楼梯上拍的照片和从水池边拍的在这里对不拢。量出来的首层约 920 m²，与 reMIX 给出的约 950 m² 接近，北半段在 W2 楼下。门厅比视频里长约三米，三跑楼梯的位置按它上方玻璃体里的梯段定，二楼只有楼梯周围有依据；关着的门后面、大厅二层的最北端是推断。走廊的断面、门、玻璃隔断、灯带和标牌来自一段走完全程的超广角视频的三维重建与三张反求了相机的照片（宽度约 3 cm，沿走廊彼此的距离约 0.2 m，以天花板的板块作尺子）。按板块数，从铜色门套到通往院子的门有 65 m，本地图里这两处只隔 62.6 m（大厅很可能放得偏西了两米多），少的约 3 m 从中段一面没有门窗的墙里扣掉。外端往南的通道按另一段视频量出，其余岔路的深度是推断。家具、器材与盆栽为示意，屏幕和墙上的画面是为本地图画的。
- **W1、W2 门前的广场与上方的连廊**：由从花园走到正门的一段视频（来源 27）重建：143 张画面反求相机，再用铺装的模数（三行石板共 1.05 m）和两座楼的墙角定尺寸与位置。铺装、盲道、排水沟盖板、绿篱、灯柱、立柱约 0.1–0.3 m，连廊两层楼板外沿的断面约 0.05 m；中枢其余各段照同一断面做。绿篱的背面和室外楼梯的宽度是估计；树、自行车是通用的模型。石板、树叶和花的颜色按同一时刻的画面对过。
- **中枢南面的水池与花园小路**：由同一段视频的前 25 秒细化。地面各处的高度用平面扫掠求出（约 0.02 m），石板岸因此能看出是斜着伸进水里的；近岸的草坪、条石、排水盖板、雨棚与楼梯的护栏约 0.1–0.3 m，对岸的木台阶约 0.5 m。对岸的地面实际高出约 0.3–0.4 m，本地图按平地处理。雨棚下的楼梯通到哪里没有拍到；花园里另外几座雨棚的柱子照这一座类推。
- **中枢的西南角和水道穿过的通道**：同一段视频从 35–100 m 外拍到。玻璃竖梃在四张画面里逐根读出，按等距的一排拟合成一条平滑的弧线（约 0.05–0.25 m）；室外楼梯的栏板、踏步和扶手由视线与这条弧线相交得到（约 0.1–0.2 m）；两层楼板的外沿又在实景模型里从正上方和水平剖面量了一遍，两者相差约 0.3 m。通道顶上格栅的方向、天井下的宽边、两侧墙面的材料也从这几张画面读出（约 0.3–0.5 m）。
- **智能自动驾驶技术中心**：房间、门窗、柱子和大的布局由两段实地视频和八张照片（来源 27）重建：视频分八段反求相机，再按和走廊、外端通道、南面玻璃门共有的部分对到一起：由三面以上的墙核对过的地方约 0.1 m，其余约 0.2–0.4 m，高度约 0.1 m。办公室按第一段视频重新量过：把地面和天花的边线、柱子、灯管、成排的桌沿按每张画面的相机位置画回画面里对准，柜子、展板、圆桌再用两到四张画面的视线相交定位，入口、过道和圆桌一带约 0.1–0.2 m，往南逐渐差到 0.4 m；走廊到办公室后面过道的距离，现场比本地图长约 0.45 m。实验室用七张照片重新量过，相机和墙、门窗、柜子、吊灯一起求解，约 0.05 m，照片没有拍到的西头仍按视频估。实验室和车间里的桌椅、柜子、机器和车辆按现场的位置摆：同一件东西在两张以上的画面里各读一次，视线相交得到位置（实验室约 0.1 m，车间约 0.1–0.2 m），再用 [Depth Anything 3](https://github.com/ByteDance-Seed/Depth-Anything-3) 估出的深度拼成俯视图核对；只有一面看得到的地方约 0.3 m。按这些照片，南面的四道大门还要再往东约 0.8 m：门按实景模型里的外立面定位，室内一路量过来长了这么多。办公室的南端只从远处拍到，它和车间之间约 2.2 m 宽的一条没有拍到，会议室旁边关着的房间和关着的门后面是推断。办公室的工位按现场的排和过道摆，每排几个座位、桌上放了什么不逐一对应；家具、器材和车辆是通用的模型。现场车间的地面比门外车道高约 0.3 m，本地图各楼首层统一高 0.1 m，坡道因此比实际平缓。
- **有意留白**：校徽与其他标志没有画；看不清的招牌、路牌、站牌和围挡广告留空。

## 已知不足 · Known gaps

- 除嗨呗天地、门厅、W1 与 W2 的首层走廊和智能自动驾驶技术中心外没有室内布局，也没有地下空间。拍摄之后新建的建筑（二期据维基百科于 2025 年 6 月动工）未建模，北侧工地停留在拍摄当天的状态。
- OSM 中未命名的少数建筑仍显示为“名称未知”。小天鹅幼儿园只表现为地块，没有建筑与说明。
- 校园外较远的交通设施（如高铁站）未建模，只表现了地铁 4 号线高架、东涌站和校门外的公交站。
- 漫游时室外地面当作平的：草坡和土丘的起伏不影响脚下的高度，水面走不过去。从建筑飞入后再进入漫游时，视点会落在建筑外看得见它的空地上，并朝向它；嗨呗天地和智能自动驾驶技术中心除外，会直接站在室内。
- 几何与纹理都在浏览器里现场生成，加载约需几秒到十几秒，显存占用也高于普通网页；较旧的设备可以在网址后加 `?q=low`。

## 许可 · Licensing

- 地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 授权。`js/data/campus-geo.js` 是其派生数据库，同样适用 ODbL。
- three.js © three.js authors，MIT 许可（见 `vendor/three/LICENSE`）。
- `js/materials/surfaces.js` 里的六边形铺贴改写自 hextile-demo，Copyright (c) 2022 mmikk，[MIT 许可](https://github.com/mmikk/hextile-demo/blob/main/LICENSE)；微阴影公式和阴影滤波（`js/render/chunks.js`）取自 Filament，时间抗锯齿（`js/render/pipeline.js`）的步骤参照它的 `taa.mat`，© Google，[Apache 2.0 许可](https://github.com/google/filament/blob/main/LICENSE)；沿锥形采样体素的走法（`roomGlow`，同一文件）改写自 Godot 的 VoxelGI，Copyright (c) 2014-present Godot Engine contributors，[MIT 许可](https://github.com/godotengine/godot/blob/master/LICENSE.txt)。
- 本项目与香港科技大学（广州）、KPF、Arup 等机构无关联。
