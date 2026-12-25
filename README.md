# 香港科技大学（广州）三维校园地图 · HKUST(GZ) 3D Campus Map

这是一个可在浏览器中环绕、平移、缩放和漫游的**南沙校区原创三维示意地图**（非官方）。建筑轮廓、名称、层数、道路、河涌、运动场和校门来自 OpenStreetMap，并对照学校官网和建筑师公开资料；主要建筑的高度与体量按校园 3D 高斯泼溅（3DGS）实景模型测量。所有三维几何体、材质和纹理均由程序生成，不包含校园照片、视频、实景模型数据、标志或地图瓦片。

An unofficial, original interactive 3D map of the HKUST(GZ) Nansha campus. It is a static site with no build step. three.js is vendored locally, so no CDN is needed at runtime.

## 打开方式 · How to open

在线访问：<https://superyuh666.github.io/hkust-gz-campus-map/>（GitHub Pages，由 `main` 分支直接发布；根目录的 `.nojekyll` 让 Pages 原样提供所有文件）。

本地打开：浏览器不允许从 `file://` 加载 ES 模块，所以直接双击 `index.html` 打不开地图。请在仓库目录启动任意静态服务器：

```bash
cd /path/to/this/repo
python3 -m http.server 8000
# 然后在浏览器打开 http://localhost:8000/
```

其他静态服务器也可以，例如 `npx serve .` 或 `php -S localhost:8000`。浏览器需要支持 WebGL 2，较新的 Chrome、Edge、Firefox 或 Safari 均可。场景通常在几秒内生成，之后无需联网；只有“数据来源”中的外部链接需要网络。

## 操作 · Controls

| 操作 | 说明 |
| --- | --- |
| 左键拖动 / 右键拖动 / 滚轮 | 旋转 / 平移 / 缩放（向光标处缩放） |
| 悬停建筑 | 显示名称提示 |
| 单击建筑 | 打开信息面板：中英文名、编号、简介、楼内设施、精度说明和参考来源 |
| 双击建筑、点击地图标签或列表项 | 飞至该建筑 |
| 左侧列表 | 分类图例与建筑列表，可按中文、英文或编号搜索（如 `E1`、`图书馆`、`宿舍 6`） |
| 重置视角 / 俯视 | 回到默认全景 / 切换为正上方俯视 |
| 漫游模式 | 第一人称步行：W A S D 或方向键移动，拖动鼠标环顾，Shift 奔跑，Q / E 转向，Esc 退出（仅桌面端） |
| 标签 / 树木 | 显示或隐藏标注 / 示意树木 |
| 光照（工具栏上的时间） | 光照与时间面板：拖动 24 小时时间轴，或选清晨 / 上午 / 正午 / 午后 / 黄昏 / 夜晚；切换春分 / 夏至 / 秋分 / 冬至 / 今天；▶ 播放一天的光影变化；“现在”跳到北京时间当前时刻；可关闭投射阴影 |
| 信息面板按钮 | 飞到这里、从这里漫游、复制链接（链接带 `#编号`，如 `#LIB`，打开即定位到该建筑） |
| 嗨呗天地（W1 首层） | 在列表或标签中选中后，W1 二层以上的楼层暂时移除，可俯瞰室内（剖切视图）；“从这里漫游”从门口进入，可沿大楼梯走上二层、登上看台，从门口走出室外 |
| 关于 | 校园概况、数据来源、哪些内容准确或近似、快捷键、许可信息 |
| 指北针 / + − | 点击指北针朝向正北；+ − 缩放 |
| Esc | 依次关闭对话框、光照面板、漫游和当前选择 |

键盘快捷键：`/` 或 `Ctrl/⌘ K` 搜索（↑ ↓ 选择，Enter 打开），`R` 重置视角，`T` 俯视，`N` 朝北，`L` 标签，`+ / −` 缩放，`[ / ]` 时间前后 30 分钟。

## 渲染说明 · Rendering notes

- **按需渲染**：画面静止时不再逐帧绘制（相机移动、悬停、动画或面板操作时才渲染），笔记本更省电；窗口尺寸与帧耗时会自动调节像素比。
- **光影**：太阳直射光配合由天空穹顶实时生成的 IBL 环境光，色调映射为 Khronos PBR Neutral。阴影只覆盖当前视野附近并随缩放细分；只有视点明显移动或太阳位置改变时才重绘阴影贴图。
- **环境光遮蔽**：建筑与树木在地面上的柔和接触阴影在加载时烘焙为一张俯视 AO 贴图；建筑立面底部另有竖向渐暗。
- **教学区细部**：翼楼与行政楼的遮阳板、竖向鳍片，以及宿舍女儿墙和屋顶设备都用实例化网格（InstancedMesh）绘制，近万个构件只占少量绘制调用；中枢屋顶的草坪、环形步道与铺装按平面坐标画在一张画布贴图上。
- **室内（嗨呗天地）**：W1 首层的两层通高展示厅单独建模（`js/highbay.js`），透过玻璃幕墙能看到室内；室内材质自带少量自发光，夜间也保持明亮，幕墙玻璃在夜里会微微透出室内灯光。选中它时，W1 二层以上的楼层连同屋顶设备和大厅自己的天花一起暂时隐藏（剖切视图），拾取会跳过隐藏的物体。漫游时室内有分层地面：楼梯按坡度升高，看台逐级升高，二层平台边缘有栏杆挡住，视线高度平滑跟随。LED 屏与圆柱屏的画面、地面平面图都是程序绘制的 canvas 纹理。
- 参考了同类三维地图的做法：Mapbox Standard 的光照预设（dawn / day / dusk / night）、ArcGIS Daylight 组件的时间轴与季节切换、CesiumJS 的动态环境光与 AO 思路，以及 three.js 社区关于城市与建筑场景布光的讨论。

## 文件结构 · Files

```
index.html                 页面骨架、import map、关于与数据来源对话框
css/style.css              界面样式（含窄屏布局）
js/main.js                 应用入口：渲染器、相机、按需渲染循环、拾取与高亮、飞行动画、阴影视锥、漫游切换、链接定位
js/builders.js             从数据生成全部三维对象：地面、水系、道路、地铁高架、建筑、运动场、地标、树木、路灯、轮廓线、地面 AO 烘焙、剖切视图
js/geometry.js             几何体工具：挤出棱柱、平面、带状体、沿边的盒子与鳍片、合并分组
js/highbay.js              嗨呗天地（W1 首层 High Bay）室内模型、剖切部件与漫游用的分层地面
js/lighting.js             太阳位置（NOAA 简化公式）、天空穹顶与星空、按太阳高度插值的光照参数、IBL 环境图
js/materials.js            着色器补丁：地面环境光遮蔽、建筑底部暗角、夜间窗灯、选中高亮
js/effects.js              选中 / 悬停时地面上的光环
js/textures.js             程序化 canvas 纹理（立面、夜间窗灯、球场划线、水面法线、光晕等）
js/labels.js               CSS2D 建筑标签：按距离分级显示并避免重叠
js/ui.js                   侧栏列表与搜索、信息面板、工具栏、光照面板、快捷键、提示、指北针、比例尺
js/walk.js                 第一人称漫游控制与简单碰撞
js/geo-utils.js            平面几何工具（投影、多边形、偏移、OBB、空间索引）
js/data/campus-geo.js      由 OSM 导出生成的几何数据（ODbL 派生数据库，勿手改）
js/data/campus-info.js     人工整理的建筑信息、分类与参考来源（每条信息注明出处）
js/data/massing.js         按 3DGS 实景模型量得的建筑分段高度（用半平面把 OSM 轮廓切成高度不同的几段）
js/data/bridges.js         按 3DGS 实景模型量得的架空连廊（中枢二层连廊、图书馆与行政楼的连廊、翼楼之间的连桥）
cs2/                       教学区的 CS2（Hammer）白模：生成、预览与 FBX / OBJ 导出，说明见 cs2/README.md
tools/cs2/                 CS2 白模的无头导出与检查脚本（npm run export / walk / fbx / shots）
AGENTS.md, CLAUDE.md       给编程 agent 的工作说明（CLAUDE.md 只是引用 AGENTS.md）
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

1. OpenStreetMap，校园范围（way 894157108）及校内要素：<https://www.openstreetmap.org/way/894157108>。用于建筑轮廓、名称、层数、道路、河涌、运动场和校门。数据 © OpenStreetMap 贡献者，ODbL 1.0。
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
21. Esri World Imagery 卫星影像：<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer>。与 OSM 轮廓叠合，用来核对翼楼屋顶、中枢屋顶花园、图书馆屋面的布局；仅作参考，未在应用中使用或分发。
22. 中国教育在线（广东）·“红鸟拍档”未来技术学院冬季校园开放日通知（2024-12-17）：<https://guangdong.eol.cn/gdgd/202412/t20241217_2646752.shtml>。签到地点为“W1-1楼-嗨呗天地（Highbay）”。
23. reMIX 临界工作室 · HKUST(GZ) Red Bird Maker Space：<https://remix-studio.com/M12_HKUST>。面积（High Bay 950 m²，全部约 9,000 m²）与功能轴测图。
24. gooood · 香港科技大学（广州）红鸟创客空间 / reMIX 临界工作室：<https://www.gooood.cn/red-bird-maker-space-by-remixstudio.htm>。设计说明与照片（© 张超）；照片仅作造型参考，未在应用中使用或分发。
25. 港科大（广州）未来技术学院 · 红鸟学创空间：<https://cft.hkust-gz.edu.cn/facilities-and-labs/red-bird-maker-space/>。大教室与工坊的位置、总面积及《红鸟学创空间分布地图》。
26. 港科大（广州）校园 3D 高斯泼溅（3DGS）实景漫游：<https://hkustgz-tour.dreamscrf.com/>。整个校园的实景模型，用来测量建筑高度、体量分段与架空连廊，并对照立面与细部（见下文“实景对照”）；仅作测量与造型参考，未在应用中使用或分发。

应用内“数据来源”对话框列出同一份清单。每栋建筑的信息面板会写明它的具体出处。

## 实景对照 · 3DGS comparison

校园的 3D 高斯泼溅实景漫游（来源 26）是这一版高度与体量的主要依据。做法如下：

1. **配准**：取数据中心与足球场中心两个控制点，求实景模型坐标到 OSM 平面坐标的相似变换（旋转约 −117.3°，1 个单位约合 1103.5 m），再用全校高度图与 OSM 轮廓叠图核对。逐栋比较后，独立建筑与 OSM 轮廓仍有约 1–4 m 的局部偏差（宿舍区与教职工住宅区各约 3 m，方向不同），说明 OSM 轮廓或实景模型各有局部误差。模型的水平位置以 OSM 为准，楼内分段线和行政楼的分区角度都按各自楼栋的偏移换算到了 OSM 轮廓上（教学区楼栋挨得太近，无法可靠估计偏移，但它们没有分段）。
2. **高度图**：在浏览器中用正交相机从地面以下向上看，把相机按 0.5 m 一级逐级抬高；高于相机的高斯点才会被画出，于是每个像素被遮挡的最高一级就是该处的屋面高度。整个校园得到约 0.5 m 一个像素的高度图。
3. **分段**：先把每栋楼的 OSM 轮廓按它与高度图的局部偏移移到实景中的位置再取样，然后用回归树切分（切线方向取轮廓边的方向及其垂直方向），每段取高度中位数并取整到 0.5 m；切线再换算回 OSM 坐标，结果写入 `js/data/massing.js`。
4. **连廊**：OSM 没有这些连廊的数据。在 OSM 轮廓之外按高度提取架空构件（二层连廊取 8.5–13.5 m，翼楼之间的连桥取 13.5–21 m），沿长度每 2 m 切一片，片中心连成中线，片宽为宽度，像素高度中位数为顶面高度；中线按中枢的偏移换算到 OSM 坐标后简化为直线（W1 至行政楼一条保留弯度），两端伸入所连建筑的 OSM 轮廓 1.5 m，结果写入 `js/data/bridges.js`。东侧几座连接体和 W1 的 OSM 轮廓与实景相差几米到十余米，模型中这几条连廊比实景长约 5–13 m。
5. **对照**：再从实景模型渲染正射立面和与应用相近的透视视角（实景查看器的相机受其控制器约束，视角只能近似一致），与模型并排做定性比较，用来核对行政楼的门洞与退台、翼楼全长通高、翼楼内端之间的连接体同样通高、体育馆穹顶与坡屋面、看台遮阳棚、田径场灯杆、红鸟雕塑等。

高度的测量误差约 1–2 m。实景模型的拍摄时间未知，与 OSM 不一致之处（行政楼高度、门诊部、嗨呗天地热点位置）都在条目中注明。实景模型本身没有被下载进仓库，应用中也不包含它的任何数据或截图。

## 准确与近似 · What is accurate vs approximate

**较准确（来自 OSM 或官方资料）**
- 建筑平面位置与轮廓：W1–W4、E1–E4 八座科研翼楼、中枢演讲厅、图书馆（C7）、行政大楼（C1）、大学活动中心（C2）、13 栋学生宿舍、7 栋教职工宿舍、体育馆、看台、能源中心、数据中心、消防中心等。
- 建筑名称与编号，以及楼内实验室和教室信息（各条注明出处）。
- 宿舍、行政楼等的层数（OSM），体育馆高度 15.85 m 和运动设施规模（官网）。
- 主要建筑的屋面高度与体量分段：翼楼、13 栋学生宿舍、教职工住宅、行政楼、图书馆、中枢、活动中心、体育馆、看台，以及能源、数据和消防中心，按 3DGS 实景模型测量，误差约 1–2 m。
- 架空连廊的走向、宽度与顶面高度（3DGS 实景模型）：中枢平台伸向东西两侧学术连廊的五条二层连廊（宽约 7 m，顶面与平台屋面同高，约 12 m）；图书馆二层通往 W4、E4 的连廊（学生指南：2F 设东、西连廊入口）；W1 至行政楼的二层连廊；W1–W2、W2–W3、E1–E2、E2–E3 之间约三层高处的连桥。翼楼内端之间的六座连接体与翼楼同高（屋面约 32 m）。
- 道路网、四龙涌、占田涌、沙湾水道、运动场地、校门 1–7 的编号与位置，以及地铁 4 号线高架与东涌站位置（OSM）。

**近似或推断**
- **建筑高度**：主要建筑按实景模型测量（见上文）；翼楼屋面取中新网“6 层、单体最高约 31.5 m”，与实景模型量得的 32–33 m 相符。门诊部等少数小型建筑的高度仍为估计值。各层层高是按总高分配的，并非实测；连廊的楼面高度按翼楼的楼层估计。
- **立面与屋顶**：依据 ArchDaily / KPF 实景照片、卫星影像与 3DGS 实景模型建模：翼楼每层出挑的白色遮阳板与竖向鳍片、屋顶深灰色机房与外端楼梯间（实景模型显示翼楼全长通高，没有向中枢逐层退台）；中枢平台的白色弧形腰带、屋顶草坪与环形步道、中央天井、鼓楼与白色鳍片圆筒、圆形看台和张拉膜；图书馆的白色竖向鳍片、椭圆窗洞、拱门与屋顶两端体量；行政楼正对礼仪广场的门洞与木色顶棚、西端绿化退台、白色楼板带与竖向鳍片；宿舍的白色框架与棕色窗间墙；体育馆的浅灰色膜结构穹顶、绿化坡屋面与圆形风帽；看台的叶片状遮阳棚；田径场四根灯杆；活动中心的米金色竖向鳍片。体量与高度对照了实景模型，鳍片间距、层高分配、构件尺寸与颜色仍是风格化表达，并非精确复原。
- **中央水道**：OSM 只测绘了北段。它穿过图书馆拱门、经过中枢平台的走向与宽度，是根据 OSM 片段与中枢对称轴推断的，并参考了 KPF 照片。
- **示意造型**：图书馆拱门、体育馆屋顶跑道、看台遮阳棚与红鸟日晷雕塑的细部（整体形状、位置与高度已对照实景模型）。
- **连廊造型**：中枢的二层连廊按 ArchDaily 照片表达为首层架空、二层有顶的开敞步行廊，屋面是延续平台屋顶花园的种植与步道；柱距、栏板、楼板厚度为估计，连廊与平台屋面在交接处仍隔着平台的白色女儿墙（实景中屋顶花园是连通的）。图书馆的连廊与翼楼之间的连桥表达为封闭的玻璃廊。连廊两端按 OSM 轮廓接入，东侧与 W1 处比实景长（见上文）。
- **树木、路灯与夜间窗灯**：沿道路、河涌和绿地程序化布置，仅为示意；夜景中亮灯的窗户是随机的，路灯位置不是实测。
- **太阳与阴影**：太阳方位与高度按校园经纬度（约 22.89°N、113.48°E）和北京时间，用 NOAA 简化公式计算，误差在零点几度量级；阴影方向与长度随日期和时刻变化。天空颜色、曝光与夜景是风格化表达，不考虑天气与地形遮挡。
- **嗨呗天地（High Bay）**：“位于 W1 首层”来自开放日通知，面积约 950 m² 来自 reMIX；3DGS 实景漫游把“HighBay”热点标在 W2 靠中枢一端附近，与通知不一致，模型按官方通知放在 W1。它在 W1 内的具体位置没有公开平面图，模型按面积放在 W1 靠中枢一端的加宽体块（OSM 轮廓约 924 m²），入口朝向中枢，看台一端朝南，这些都是推断。室内依据 reMIX 功能轴测图与 gooood 的设计说明和照片示意：通高中庭与二层环廊、青绿色大楼梯与看台、LED 圆柱、长墙展柜与 LED 屏、无人车车道、无人机网与玻璃水池。尺寸、家具与屏幕画面均为估计或原创示意。
- **室外球场群**：依据 OSM 较新的标注，未逐一核实。
- **周边城市建筑**：只少量示意。

## 已知不足 · Known gaps

- 除嗨呗天地外没有室内布局，也没有地下空间。二期及远期建筑（二期据维基百科于 2025 年 6 月动工）以及北部预留用地上的未来建筑未建模。
- 门诊部在 3DGS 实景模型中未见建筑（可能拍摄时尚未建成，或 OSM 轮廓有误），模型按 OSM 保留。
- OSM 中未命名的少数建筑仍显示为“名称未知”。小天鹅幼儿园只表现为地块，没有建筑与说明。
- 校园外较远的交通设施（如高铁站）未建模，只表现了地铁 4 号线高架、东涌站和校门外的公交站。
- 漫游模式只支持键盘和鼠标，移动端只提供环绕浏览。从建筑飞入后再进入漫游时，视点会退到建筑外的空地上，并朝向刚才查看的位置；嗨呗天地除外，会从门口进入室内。

## 许可 · Licensing

- 地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 授权。`js/data/campus-geo.js` 是其派生数据库，同样适用 ODbL。
- three.js © three.js authors，MIT 许可（见 `vendor/three/LICENSE`）。
- 本项目与香港科技大学（广州）、KPF、Arup 等机构无关联。
