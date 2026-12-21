# 香港科技大学（广州）三维校园地图 · HKUST(GZ) 3D Campus Map

这是一个可在浏览器中环绕、平移、缩放和漫游的**南沙校区原创三维示意地图**（非官方）。建筑轮廓、名称、层数、道路、河涌、运动场和校门来自 OpenStreetMap，并对照学校官网和建筑师公开资料。所有三维几何体、材质和纹理均由程序生成，不包含校园照片、视频、标志或地图瓦片。

An unofficial, original interactive 3D map of the HKUST(GZ) Nansha campus. It is a static site with no build step. three.js is vendored locally, so no CDN is needed at runtime.

## 打开方式 · How to open

浏览器不允许从 `file://` 加载 ES 模块，所以直接双击 `index.html` 打不开地图。请在仓库目录启动任意静态服务器：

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
| 数据来源 | 校园概况、数据来源、哪些内容准确或近似、许可信息 |
| 指北针 | 点击朝向正北 |
| Esc | 取消选择或退出漫游 |

## 文件结构 · Files

```
index.html                 页面骨架、import map、关于与数据来源对话框
css/style.css              界面样式（含窄屏布局）
js/main.js                 应用入口：渲染器、相机、OrbitControls、拾取、飞行动画、漫游切换
js/builders.js             从数据生成全部三维对象：地面、水系、道路、地铁高架、建筑、运动场、地标、树木
js/textures.js             程序化 canvas 纹理（立面、球场划线、水面法线等）
js/labels.js               CSS2D 建筑标签：按距离分级显示并避免重叠
js/ui.js                   侧栏列表与搜索、信息面板、工具栏、提示、指北针、比例尺
js/walk.js                 第一人称漫游控制与简单碰撞
js/geo-utils.js            平面几何工具（投影、多边形、偏移、OBB、空间索引）
js/data/campus-geo.js      由 OSM 导出生成的几何数据（ODbL 派生数据库，勿手改）
js/data/campus-info.js     人工整理的建筑信息、分类与参考来源（每条信息注明出处）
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

应用内“数据来源”对话框列出同一份清单。每栋建筑的信息面板会写明它的具体出处。

## 准确与近似 · What is accurate vs approximate

**较准确（来自 OSM 或官方资料）**
- 建筑平面位置与轮廓：W1–W4、E1–E4 八座科研翼楼、中枢演讲厅、图书馆（C7）、行政大楼（C1）、大学活动中心（C2）、13 栋学生宿舍、7 栋教职工宿舍、体育馆、看台、能源中心、数据中心、消防中心等。
- 建筑名称与编号，以及楼内实验室和教室信息（各条注明出处）。
- 宿舍、行政楼等的层数（OSM），体育馆高度 15.85 m 和运动设施规模（官网）。
- 道路网、四龙涌、占田涌、沙湾水道、运动场地、校门 1–7 的编号与位置，以及地铁 4 号线高架与东涌站位置（OSM）。

**近似或推断**
- **建筑高度**：多数按“层数 × 约 3.1 m”估算。翼楼依据“6 层、最高约 31.5 m”的描述统一取 30 m。图书馆、活动中心、中枢平台、连廊、能源、数据和消防中心的高度为估计值。
- **立面与屋顶**：翼楼水平遮阳与屋顶光伏、行政楼竹意象板材、图书馆和活动中心的绿化屋顶等，均按文字描述做风格化表达，并非精确复原。
- **中央水道**：OSM 只测绘了北段。它穿过图书馆拱门、经过中枢平台的走向与宽度，是根据 OSM 片段与中枢对称轴推断的，并参考了 KPF 照片。
- **示意造型**：图书馆拱门、体育馆屋顶跑道、看台遮阳棚、红鸟日晷雕塑。
- **树木**：沿道路、河涌和绿地程序化布置，仅为示意。
- **室外球场群**：依据 OSM 较新的标注，未逐一核实。
- **周边城市建筑**：只少量示意。

## 已知不足 · Known gaps

- 没有室内布局与地下空间。二期及远期建筑（二期据维基百科于 2025 年 6 月动工）以及北部预留用地上的未来建筑未建模。
- OSM 中未命名的少数建筑仍显示为“名称未知”。小天鹅幼儿园只表现为地块，没有建筑与说明。
- 校园外较远的交通设施（如高铁站）未建模，只表现了地铁 4 号线高架、东涌站和校门外的公交站。
- 漫游模式只支持键盘和鼠标，移动端只提供环绕浏览。从建筑飞入后再进入漫游时，视点会退到建筑外的空地上，并朝向刚才查看的位置。

## 许可 · Licensing

- 地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 授权。`js/data/campus-geo.js` 是其派生数据库，同样适用 ODbL。
- three.js © three.js authors，MIT 许可（见 `vendor/three/LICENSE`）。
- 本项目与香港科技大学（广州）、KPF、Arup 等机构无关联。
