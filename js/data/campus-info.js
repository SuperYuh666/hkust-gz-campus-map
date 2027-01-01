// Hand-curated metadata for the HKUST(GZ) 3D campus map.
// Every description cites the sources it relies on (keys of SOURCES below).
// Geometry (footprints, roads, water) lives in campus-geo.js (generated from OpenStreetMap).

export const SOURCES = {
  osm: {
    title: 'OpenStreetMap：香港科技大学（广州）校园范围及校内要素',
    url: 'https://www.openstreetmap.org/way/894157108',
    note: '建筑名称（W1–W4、E1–E4、行政大楼、C2 活动中心、图书馆 C7、宿舍楼等）、层数、校门编号，以及实景模型范围之外的道路、河涌、用地与建筑轮廓；也是全图配准的底图。数据 © OpenStreetMap 贡献者，ODbL 1.0；快照 2026-12-21。',
  },
  hkgz_design: {
    title: '港科大（广州）官网 · Campus Design',
    url: 'https://www.hkust-gz.edu.cn/?p=34',
    note: 'KPF 设计；主入口、大学活动中心、行政楼、学术与科研中枢、图书馆、高街、北区住宅、体育与能源中心等分区。',
  },
  hkgz_topping: {
    title: '港科大（广州）官网 · HKUST(GZ) Campus Buildings Topping Out（2021-10-19）',
    url: 'https://www.hkust-gz.edu.cn/2021/10/19/hkustgz-campus-buildings-topping-out',
    note: '一期分中央、东、西、北、东南、东北六个片区；图书馆横跨中央水道连接东西片区；入口庭院半圆形建筑环绕红色日晷雕塑。',
  },
  hkgz_sports: {
    title: '港科大（广州）官网 · Sports Facilities',
    url: 'https://www.hkust-gz.edu.cn/?p=264',
    note: '室内场馆 14,953.67 m²、高 15.85 m；游泳馆 50 m × 21 m；400 m 田径场、105 m × 68 m 足球场；看台 768 座；看台西侧 3 片网球场。',
  },
  hkgz_about: {
    title: '港科大（广州）官网 · About',
    url: 'https://www.hkust-gz.edu.cn/?p=16',
    note: '约 1.1 平方公里校园；2022-09-01 正式开学；地址：南沙区笃学路1号。',
  },
  lib: {
    title: '港科大（广州）学生指南 · Library Services',
    url: 'https://studyathkustgz.hkust-gz.edu.cn/detail-816',
    note: '开放空间 1F–4F；1F 西侧主入口；2F 东、西连廊入口；E4、W4 二层设自助储物柜；开放时间。',
  },
  facilities: {
    title: '港科大（广州）学生指南 · Facilities Support',
    url: 'https://studyathkustgz.hkust-gz.edu.cn/detail-818',
    note: '体育馆开放时间；C2 音乐室；宿舍楼首层超市、商店、快递、理发、银行等。',
  },
  campusmap: {
    title: '港科大（广州）学生指南 · Campus Map',
    url: 'https://studyathkustgz.hkust-gz.edu.cn/detail-819',
    note: '公交站“香港科技大学(广州)”、地铁东涌站；活动中心 C2。',
  },
  labs: {
    title: '港科大（广州）实验室名录（lsd.hkust-gz.edu.cn）',
    url: 'https://lsd.hkust-gz.edu.cn/?p=367',
    note: 'E1–E4、W2–W4 各楼层实验室位置，如 “E1/L5 大数据研究院”。',
  },
  amat: {
    title: '先进材料学域 · Contact & Directions',
    url: 'https://amat.hkust-gz.edu.cn/about/contact-directions/',
    note: 'W3-222 办公室、W3-4F、W3-6F；访客公寓 5C、6C。',
  },
  itd: {
    title: '港科大（广州）信息技术部 · 智慧教室通知',
    url: 'https://itdid.hkust-gz.edu.cn/en/detail-766',
    note: 'E1–E4、W1–W4 教室编号；Lecture Hall A/B/C。',
  },
  kpf: {
    title: 'KPF 项目页 · HKUST(GZ)（含学术与科研中枢、行政楼、图书馆、活动中心、高街、体育村子页面）',
    url: 'https://www.kpf.com/project/hkustgz',
    note: '八座科研翼楼、椭圆展馆与两条学术连廊；图书馆底部拱形跨越水道；行政楼弧形、竹意象立面；活动中心绿化屋顶；高街 5–17 层住宅；三条既有河涌；分期规划。',
  },
  kpf_uac: {
    title: 'KPF 项目页 · University Activity Center',
    url: 'https://www.kpf.com/project/hkust-university-activity-center',
    note: '连接中央校区与高街；流线形体、绿化屋顶、中庭“室内街道”。',
  },
  kpf_admin: {
    title: 'KPF 项目页 · Administration Building',
    url: 'https://www.kpf.com/project/hkust-administration-building',
    note: '立面是以竹子为意象、带纹理的板材与玻璃窗。',
  },
  gdn_uac: {
    title: 'Global Design News · HKUST(GZ) University Activity Center / KPF',
    url: 'https://globaldesignnews.com/kohn-pedersen-fox-associates-have-completed-a-structure-incorporates-sweeping-organic-forms-that-harmonize-with-the-natural-terrain-of-the-campus',
    note: '活动中心外墙的金属型材用专为项目研发的喷涂工艺，一层层叠出细微的色差。',
  },
  aalborg: {
    title: 'Aalborg White · HKUST(GZ) GRC façade',
    url: 'https://aalborgwhite.com/projects/hong-kong-university-science-and-technology-guangzhou-campuskpfgrc-facade',
    note: '校园约 8,000 m² 的玻璃纤维增强混凝土（GRC）外墙板，自然米色、石材质感，部分为曲面；页面没有写明用在哪几栋楼。',
  },
  arup: {
    title: 'Arup 项目页 · HKUST Guangzhou',
    url: 'https://www.arup.com/projects/hkust-guangzhou/',
    note: '外墙有异形玻璃纤维增强混凝土板、玻璃、铝和钢；中央片区的八翼实验楼；24 小时图书馆；能源中心区域供冷与余热回收；三条河涌环绕。',
  },
  bdc: {
    title: 'Building Design+Construction（2022-10-18）',
    url: 'https://bdcnetwork.com/carbon-neutral-ready-university-campus-opens-hong-kong',
    note: '八座科研实验楼以遮阳连廊相连；设计团队（KPF、华南理工大学建筑设计研究院、Arup、James Corner Field Operations）。',
  },
  chinanews: {
    title: '中国新闻网 · 香港科技大学（广州）第一栋核心建筑主体结构封顶（2021-06-30）',
    url: 'https://www.chinanews.com.cn/gn/2021/06-30/9510540.shtml',
    note: '教科研楼共4栋、建筑面积 97,750 m²、6层、单体最高约 31.5 m；一期总建筑面积约 63.6 万 m²。',
  },
  chinadaily: {
    title: '中国日报网 · 奥雅纳赋能香港科技大学（广州）（2022-09-15）',
    url: 'https://cn.chinadaily.com.cn/a/202209/15/WS6322ec2ba310817f312ee37e.html',
    note: '校园逾 1.1 平方公里，三条河涌形成水循环系统。',
  },
  wiki_zh: {
    title: '维基百科 · 香港科技大学（广州）',
    url: 'https://zh.wikipedia.org/wiki/%E9%A6%99%E6%B8%AF%E7%A7%91%E6%8A%80%E5%A4%A7%E5%AD%A6%EF%BC%88%E5%B9%BF%E5%B7%9E%EF%BC%89',
    note: '“C-1 行政大楼”图片说明；占地 111.27 公顷，一期 47.73 公顷；毗邻地铁东涌站、南沙北站与沙湾水道；二期 2025 年 6 月动工。',
  },
  archdaily: {
    title: 'ArchDaily · Hong Kong University of Science and Technology / KPF（2023-01-18）',
    url: 'https://www.archdaily.com/995079/hong-kong-university-of-science-and-technology-guangzhou-kpf',
    note: '项目简介与实景照片（照片仅作翼楼、中枢、图书馆、行政楼与活动中心的造型参考，未在本应用中使用或分发）。',
  },
  kpf_photos: {
    title: 'KPF 项目照片与分期总图（仅作造型参考，未在本应用中使用或分发）',
    url: 'https://www.kpf.com/project/hkustgz',
    note: '用来辨认翼楼遮阳板、中枢屋顶花园与鼓楼、图书馆立面等造型特征，以及外墙、吊顶、栏杆的材料与色调。',
  },
  rbms_openday: {
    title: '中国教育在线（广东）· “红鸟拍档”未来技术学院冬季校园开放日通知（2024-12-17）',
    url: 'https://guangdong.eol.cn/gdgd/202412/t20241217_2646752.shtml',
    note: '签到地点：“W1-1楼-嗨呗天地（Highbay）”。',
  },
  rbms_remix: {
    title: 'reMIX 临界工作室 · HKUST(GZ) Red Bird Maker Space',
    url: 'https://remix-studio.com/M12_HKUST',
    note: '2022 年，约 9,000 m²，分布于新校园多栋建筑：设计工作室（W1 Labs，三层共 7,400 m²）、制作实验室 800 m²、High Bay 展示厅 950 m²；High Bay 是围绕一个通高大空间的两层空间。',
  },
  rbms_gooood: {
    title: 'gooood · 香港科技大学（广州）红鸟创客空间 / reMIX 临界工作室',
    url: 'https://www.gooood.cn/red-bird-maker-space-by-remixstudio.htm',
    note: '两层通高的 High bay 是“最开放、最突出的场所”；原空间过长、相对狭窄，一二层间只有狭长平台相连；大楼梯兼作公开演讲与讨论场所；长弧形墙前的铝制展柜；玻璃水池、无人机网与无人驾驶车道；室内屏幕系统；二层两个工作区与俯瞰首层中庭的休息走廊。功能轴测图与照片（© 张超）仅作造型参考，未在本应用中使用或分发。',
  },
  rbms_cft: {
    title: '港科大（广州）未来技术学院 · 红鸟学创空间（Red Bird Maker Space）',
    url: 'https://cft.hkust-gz.edu.cn/facilities-and-labs/red-bird-maker-space/',
    note: '三个大教室与五个工坊，总面积逾 9,200 m²；红鸟学创大教室位于 W1 4–6F。页面所附《红鸟学创空间分布地图》标出各工坊：W2 102、W2 221、W3 101、E2 101、E3 101、W1-6F 621C/G/H。',
  },
  esri: {
    title: 'Esri World Imagery 卫星影像（仅作造型参考，未在本应用中使用或分发）',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
    note: '较早的版本用它与 OSM 轮廓叠合，核对翼楼屋顶机房、中枢屋顶花园与图书馆屋面的布局；现在的模型以 3DGS 实景模型为准。影像 © Esri 及其数据提供方。',
  },
  gs_tour: {
    title: '港科大（广州）校园 3D 高斯泼溅（3DGS）实景漫游（仅作测量与造型参考，未在本应用中使用或分发）',
    url: 'https://hkustgz-tour.dreamscrf.com/',
    note: '整个校园的 3D 高斯泼溅实景模型，是本地图里位置、形状、高度与颜色的主要依据。做法：把它投影成 0.5 m 一格的俯视高度图与颜色图，先做相似变换，再按 31 栋建筑的偏移做一次平滑校正，配准到 OSM 平面；然后在配准后的俯视图、水平剖切图与正立面视图上逐项描绘轮廓、层高、立面分格、屋顶设备、道路边线与标线、水岸、铺装、树木和路灯，写成 js/data/ 下的各个 *-plan.js 与 landscape.js（每个文件开头写明方法与精度，多数为 0.3–0.5 m）。草地、裸土与沥青的色调只保留每 3 m 一格的平均值。应用里只有这些量出来的数值，没有实景模型的图像或点云。拍摄时间未知；工地、停放的车辆等是拍摄当天的样子。',
  },
  site_photos: {
    title: 'W1 与 W2 室内、两楼之间的院子、W1 南侧的车道、门前广场与花园水池边的实地照片与视频（2026 年 12 月，未公开；仅作测量与造型参考，未在本应用中使用或分发）',
    note: '十六张照片和十段视频，拍到从花园到正门的路、中枢连廊下的正门、门厅、嗨呗天地、W1 的走廊、智能自动驾驶技术中心和 W2 墙上的楼层平面图；最后三段拍于 2026-12-31：一段从 W1 的走廊穿过一条过道进到 W2 的走廊，再经两楼之间的院子和庭院下面的大厅绕回来；一段走遍智能自动驾驶技术中心的车间和会议室，再从玻璃门出来，沿 W1 南侧的车道走到停自行车的车棚；还有一段沿嗨呗天地西侧的连廊走到 W2 的休息区，再走 W2 的实验室走廊，从中段的过道回到 W1。从视频重建出行走路线与墙面，再按平面图、reMIX 的轴测图和实景模型的水平剖切图对齐；十三张照片反求了相机位置，用来量高度、走廊的细部，其中七张重新量了智能自动驾驶技术中心的实验室和里面的家具。',
  },
  xinhua_iadc: {
    title: '新华社 · 活力中国调研行丨全自动收椅机器狗来了（中国日报网转载，2026-07-02）',
    url: 'https://cn.chinadaily.com.cn/a/202607/02/WS6a460b79a310d709c2fbb873.html',
    note: '智能自动驾驶技术中心：感知、决策、规划、控制、多机协同全链条的研发体系；获批广州市自动驾驶重点实验室；牵头参与多项粤港协同科研项目；自主识别、自动归位的收椅机器狗。',
  },
};

export const CATEGORIES = {
  academic: { zh: '学术与科研中枢', en: 'Academic & Research Hub', color: '#4a78b5' },
  admin: { zh: '行政与学生活动', en: 'Administration & Student Life', color: '#c27b35' },
  residence: { zh: '学生宿舍 · 高街', en: 'Residences · High Street', color: '#d9a441' },
  faculty: { zh: '教职工住宅 · 北区', en: 'Faculty Housing · North', color: '#9a77b5' },
  sports: { zh: '体育设施', en: 'Sports & Recreation', color: '#3a9a68' },
  utility: { zh: '能源与后勤', en: 'Energy & Utilities', color: '#7b8590' },
  landmark: { zh: '地标 · 水系 · 广场', en: 'Landmarks & Water', color: '#cf3f36' },
  gate: { zh: '校门（OSM 编号）', en: 'Gates', color: '#a8344a' },
  transport: { zh: '周边交通', en: 'Transport', color: '#2b8c99' },
};

// `approx` texts shared by several entries.
const WING_APPROX = '按 3DGS 实景模型测绘（轮廓约 ±0.3 m，标高约 ±0.2 m）：首层裙楼上有约 5.4 m 高的平台，约 11 m 处是白色大挑板，其上每层 5 m，屋面约 31 m（中新网：单体最高约 31.5 m），女儿墙约 32.6 m，外端的楼梯塔高约 40 m；屋面以上还有机房、冷却塔与风管，所以“建模高度”比屋面高。“6 层”来自 OSM，与实景一致；OSM 的轮廓比实景偏东约 6.5 m，这里按实景放置。相邻翼楼之间（W1–W2、W2–W3、E1–E2、E2–E3）的露天白色连桥在四层楼面高度（约 16 m）。屋顶的大件设备按实景摆放；小件设备、窗后的房间与夜间灯光为示意。长立面的开间（宽窄相间的白墙与窗带、中间的青绿色玻璃、竖墙和遮阳板、朝相邻院子一面的小窗）按 E1 的实景立面切面与水平切片量出，窗带和竖肋的间距再用反求了相机的 KPF 照片核对（约 ±0.15 m），其余几栋抽查后照此推断；外端的卷帘门、通向室外楼梯的门洞和各面裙楼首层的开口也读自正对墙面的立面切面（外端、E1 朝学生活动中心一侧和 E4 北侧约 ±0.3 m），窄院子里实景较模糊，W2 靠中枢的一段、W3、E1 北侧、E2、E3 只能认出深色的开口，里面是玻璃还是门为推断；W1、W2 外端隔着院子相对的两面裙楼和它们之间抬高的庭院外沿，按 2026 年 12 月 31 日在现场走一圈拍的视频重建（白墙上的细竖肋、门和雨棚彼此约 ±0.1 m，院子宽约 26 m，约 ±0.2–0.3 m；W1 开门的那段墙往里收了约 0.35 m，好和墙后走廊里量到的位置接上），视频没有拍到的几扇窗仍按实景；E1、W4、E4 的连廊在悬挑盒子下面与楼相接处的门也是推断。材料依 KPF 照片：白色烤漆金属与板材、银灰色铝窗棂、悬挑玻璃盒底面的方格板、扁钢栏杆、白色遮阳格栅，通高玻璃隔间里有青绿色的背漆玻璃；色调从照片估计。花园端玻璃盒的长度（约 6.9 m）、窗棂（间距正面约 0.81 m、侧面约 0.87 m，宽 7 cm，深 13 cm）和水平遮阳百叶量自 KPF 的一张 W1 照片（用窗棂和盒角上的 85 个点反求相机，误差约 0.8 像素），其余几栋照此推断。大挑板下面两层玻璃退进的深度、靠连廊一角的缺口和白色挑台取自实景的水平切片（那里较模糊，约 ±0.4 m），W1 另用这张照片核对；W4 的缺口照 W1 推断，窗棂间距和横缝高度各栋都照 W1。天黑后东翼裙房檐口下的灯带、外端楼梯里的灯光见于 KPF 的傍晚照片（灯带只拍到 E1、E2，E3、E4 照样推断；西翼的楼梯灯光也是推断），亮度为示意。';
const W2_APPROX = `${WING_APPROX}首层外端的走廊和从 W1 通过来的过道，按 2026 年 12 月 31 日的步行视频重建：四百多张画面分四段反求相机，把墙、地面和天花展开成正视图来读，尺度取自天花板的板块（1.2×0.6 m），两头分别接上 W1 的走廊和朝院子的门，接缝在 0.2 m 以内；相邻的东西彼此约 ±0.1 m，整段约 ±0.2 m。最后一道玻璃门以西只隔着玻璃拍到，约 ±0.5 m。过道两处凹进去的地方有没有门、实验室的进深和里面的陈设是推断；纸箱、柜子、推车照拍摄当天的位置摆，是通用的模型；世界地图用常见的点阵画法，海报和屏幕的画面是为本地图画的。从嗨呗天地西侧的连廊到卷帘门的一段走廊，和中段通往 W1 的过道，按同一天的另一段步行视频重建：把全部画面分别展开到南墙、北墙、地面和天花上，每样东西在它自己所在的平面上读，彼此约 ±0.05–0.1 m。玻璃隔断像盒子一样比墙凸出约 9 cm，屏幕嵌在中间一块玻璃里；凹门没有门套，墙板直接转进去；过道在靠 W1 的一头转一个小弯，西侧依次是钢门、渐变的蓝色玻璃、铜色的入口和蓝色的牌子。走廊最靠里 4 m 的天花、卷帘门以外天花上的东西没有拍清，按前后同样的间距接着排；卷帘门到世界地图之间只从远处拍到，墙垛、小门和地面盖板约 ±0.1–0.2 m，本地图比量到的短约 2 m；现场的天花比本地图高约 0.1 m。凹门、磨砂玻璃和窗后的房间，还有门面里面的样子是推断。从连廊、从 W1 走廊北侧的两条过道都可以漫游进来。`;
const LINK_APPROX = '按 3DGS 实景模型测绘（约 ±0.3 m）：玻璃体，屋面与女儿墙和翼楼同高（约 32 m），两侧平台与庭院也按实景描绘（天桥下和贴墙处实景较糊，那里的步道、绿地和树约 ±1 m，种的是什么为示意）；OSM 的轮廓比实景偏东约 6.5 m。玻璃分格的细部与室内为示意。';
const STAIR_APPROX = `${LINK_APPROX}外侧的院子是平地：平台、两道楼梯、栏板、草地和铺装读自实景的水平剖切、立面与俯视（约 ±0.4 m），W2 与 W3 之间有一条深色铺装和草地的一条边取自 2026 年 12 月的实地照片。平台下的柱子、楼梯脚砌实的部分和玻璃后面是推断。朝花园一侧，中枢连廊尽头的两根圆柱由三四张实景视图的视线相交定位（约 ±0.1–0.2 m），它们后面能不能穿过楼去看不清，按玻璃处理。`;
const FRONT_APPROX = `${LINK_APPROX}朝花园的门厅正面、玻璃里的圆柱和门前的立牌，由提亮后的多张 3DGS 实景视图各读一次、视线相交定位（约 ±0.1–0.3 m）；样子照拍到过的 W1–W2 正门做。连廊下面在实景里很暗，看不清的是类推：E1–E2 两楼之间门扇的位置、E3–E4 两楼之间门的样式、玻璃的分格和蓝色防撞条，以及立牌上的字（能看出是同一式样的立牌，字按 W1–W2 那块的写法推）。`;
const LOBBY_APPROX = `${LINK_APPROX}首层门厅是例外：正面玻璃和门的位置、高度量自实景的水平剖切图与薄切立面，楼梯、墙、吊顶、电梯和走廊按实地视频重建（约 ±0.4 m）。视频里从正门到嗨呗天地的开口比地图上短约三米，这里照实景的外墙和平面图放，多出来的留在门厅里；楼梯的位置按它上方玻璃体里继续往上的梯段定。二楼只有楼梯周围有依据，其余和关着的门后面是推断；家具、绿植墙和海报为示意。门前的广场按从花园走到正门的一段视频重建：143 张画面反求相机，再用铺装的模数和两座楼的墙角定位，铺装、盲道、排水沟盖板、绿篱、灯柱和标着“1 & 2”的立柱约 ±0.1–0.3 m；绿篱的背面、室外楼梯的宽度是估计，自行车照当时停放的位置摆，是没有品牌的通用样式。`;
const DORM_APPROX = '轮廓、各段屋面高度、屋顶设备与立面上每根墙垛、每组阳台的位置，都按 3DGS 实景模型测绘（轮廓约 ±0.3 m，高度约 ±0.5 m，立面约 ±0.2 m）；层数按实景立面上的楼层线数出；名称来自 OSM。窗框、窗台外的深色挑板、棕色竖格栅与各部分的颜色依 KPF 照片（近处拍到 1A 栋，远处拍到东面几栋），其余各栋照此推断。阳台门、空调外机、屋顶阀门与小风管为示意，首层店铺的招牌留空。“建模高度”算到屋顶楼梯塔或设备间的顶面。';
const DORM_BLURRED = `${DORM_APPROX}南端在实景中较模糊，那里的立面节奏把握较小。`;
const FAC_APPROX = '轮廓、楼层线、白色外框与立面分格按 3DGS 实景模型测绘（约 ±0.3 m），被树木或邻楼挡住的墙面按相邻墙面的节奏补全；层数按实景的楼层线数出，不含屋顶露台外围的空框架。OSM 给七栋楼都写了 13 层，与实景不符。实景中这一带地面比校园低约 1 m，地图按平地表示，首层因此略高。';

// type: kind of thing (labels, info panel; the CS2 model in cs2/js/model picks its builder by it); label: 1 = always, 2 = medium
// zoom, 3 = close zoom. levels and height are those of OpenStreetMap and of the first survey and feed the CS2 model; the web map
// takes its heights from js/data/*-plan.js. floors: storeys counted in the capture, shown instead of levels.
// alias: other names the search should find.
export const FEATURES = [
  // ---------------------------------------------------------------- academic hub
  {
    key: 'W1', osm: [1096048403], code: 'W1', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'W1 教学科研楼', en: 'Academic Building W1 (West Wing)',
    desc: '学术与科研中枢西侧四座翼楼中最南的一座。中枢由八座科研翼楼、椭圆形展馆与两条学术连廊组成（KPF），翼楼之间以遮阳连廊相连（BD+C）。楼内有未来技术学院的红鸟学创空间：首层是展示厅“嗨呗天地（High Bay）”（另见单独条目），4–6 层是红鸟学创大教室。首层走廊的南侧是智能自动驾驶技术中心（W1-129，另见单独条目）；走廊北侧有两条过道通到 W2，外面的一条在一道玻璃门后，再往外是两楼之间的院子和抬高的庭院下面的大厅。首层靠花园一端和 W2 共用一个门厅，正门在中枢连廊下面（实地照片与视频）。',
    facts: ['智慧教室：W1-101、W1-102、W1-201、W1-202、W1-222 等（信息技术部通知）', '红鸟学创大教室：W1 4–6F（学院页面）；多媒体工坊：W1-6F 621C/G/H（分布地图）', '层数：6 层（OSM）'],
    src: ['osm', 'kpf', 'bdc', 'itd', 'rbms_cft', 'rbms_openday', 'chinanews', 'archdaily', 'esri', 'gs_tour', 'kpf_photos', 'site_photos'], approx: WING_APPROX,
  },
  {
    key: 'HIGHBAY', host: 'W1', cutaway: true, cat: 'academic', type: 'interior', label: 3, labelText: '嗨呗天地',
    zh: '嗨呗天地 · High Bay', en: 'High Bay · Red Bird Maker Space (W1, 1F)',
    desc: '未来技术学院红鸟学创空间（Red Bird Maker Space）的展示厅，位于 W1 首层（开放日通知的签到地点为“W1-1楼-嗨呗天地（Highbay）”）。reMIX 临界工作室 2022 年完成改造，面积约 950 m²。原来的两层通高空间过长、相对狭窄，一二层之间只有狭长的平台相连；改造后成为整个创客空间最开放、最突出的场所：从二层平台落下的大楼梯兼作公开演讲与讨论的看台，打破了原有的对称；长弧形墙前的铝制展柜集展示架、储物、座椅与工作台于一体；地面上布置无人驾驶车道、无人机网和供潜艇机器人使用的玻璃水池；室内屏幕系统可播放影音；二层有两个工作区，中间的走廊是俯瞰首层中庭的休息区。大厅的东侧敞开，和 W1、W2 的门厅连成一片；西墙有两道门，门外是一条贴着大厅的连廊：往南经铜色的“W1”门套通往 W1 的首层走廊，往北经一道玻璃门到 W2 的休息区，第二道门则正对 W2 实验室走廊的门套；大厅横穿 W1，北端的水池一侧已经在 W2 楼下，那里的门和玻璃墙也朝向 W2 的走廊和休息区（实地照片与视频）。',
    facts: ['面积：约 950 m²（reMIX）；红鸟学创空间合计约 9,000 m²（reMIX），学院页面称逾 9,200 m²', '三类测试场地：UGV 车道与装配线、UAV 无人机网、UUV 玻璃水池（reMIX 功能轴测图）', '其余部分：W1 4–6F 大教室，W2、W3、E2、E3 首层与 W1-6F 的工坊（分布地图）'],
    src: ['rbms_openday', 'rbms_remix', 'rbms_gooood', 'rbms_cft', 'site_photos', 'osm', 'gs_tour'],
    approx: '“位于 W1 首层”来自开放日通知；大厅在楼里的位置、大小和朝向按 2026 年 12 月的实地照片与视频、W2 墙上的楼层平面图和 reMIX 的功能轴测图确定。这样量出来的首层约 920 m²，与 reMIX 给出的约 950 m² 接近；3DGS 实景漫游把“HighBay”热点标在 W2 靠中枢一端附近，大厅北半段正在 W2 楼下，两种说法并不矛盾。墙、楼梯、看台、回廊、圆柱、水池、无人机网、车道线、屏幕和字牌的位置由四张照片和一段视频的相机联合求解：横向约 ±0.15 m，沿大厅方向约 ±0.3 m，高度约 ±0.05 m；大楼梯和它上方的青绿色洞口沿大厅方向可能差到 0.7 m，因为站在楼梯上拍的那张和从水池边拍的两张在这里对不拢。只求整体布局准确：桌椅、柜里的东西、盆栽和器材是示意，屏幕、网和墙上的画面是为本地图画的，不是原作。关着的门后面、二层最北端、南门外雨棚下的铺装是推断。大厅西门外、门套后面是 W1 的首层走廊，长约 80 m，通到 W1 外端和两翼之间的院子：断面、门、玻璃隔断、灯带和标牌来自一段走完全程的超广角视频的三维重建与三张反求了相机的照片（宽度约 ±3 cm，沿走廊彼此的距离约 ±0.2 m，以天花板的板块作尺子）；按板块数，从门套到通往院子的门有 65 m，本地图里这两处只隔 62.6 m，少的约 3 m 从中段一面没有门窗的墙里扣掉；外端和那里往南的通道按另外两段视频量出（卷帘门、吊牌、标识和靠墙的板子彼此约 ±0.05 m）；通往院子的两扇玻璃门从院子里和从走廊里各量了一次，两边相差约 0.35 m，这里取中间；往北通到 W2 的过道见“W2 教学科研楼”条目，其余岔路的深度、关着的门后面是推断，壁画、屏幕和平面图牌的画面是示意。大厅北门外是 W2 的走廊和休息区：走廊的墙、门和字牌从视频的三维重建里读出（约 ±0.1 m）。休息区按 12 月 31 日的步行视频重新量过：一百多张画面联合反求相机，地面、天花、门面和端墙各在自己的平面上读（约 ±0.05 m），尺度取自 1.2 × 0.6 m 的石板。按石板数它长 11.4 m，本地图里大厅和连廊的位置固定，只有 10.55 m，横向的东西均匀收短。朝院子的一面是八扇叠着推开的自动玻璃门、一根金属柱和一道退后的双扇玻璃门；自动门东半边没有拍到，按西半边对称补出。走廊正对大厅北门也有一道双扇门通到院子。这两道双扇门在视频里一道关着、一道虚掩，这里各开着一扇；北门外的角落只从门缝里看到，围墙和铺装是推断，卫生间凹室的深度也是推断。贴着大厅西墙的连廊按 2026 年 12 月 31 日的另一段步行视频重建：画面反求相机，地面、天花和墙展开成正视图来读，尺度取自 0.6 m 的地砖；按地砖数连廊长 38.6 m，本地图里两座楼的位置是固定的，这里均匀拉长到 40.4 m，弯折跟着大厅的墙走（最多差 0.5 m），相邻的东西彼此约 ±0.1 m。南段宽约 2.2 m；往北过了 W2 的门套和大厅的第二道门，两边的墙板各厚出 0.11–0.14 m，只剩 2.0 m，端头用浅色板封住。西墙的两处八角形展示和东墙的展柜是嵌进墙里的凹龛：从南面和从北面看同一条边的视线正好在墙面上相交（约 0.05 m）。现场的天花比本地图高约 0.15 m，受楼层高度限制没有改；展板和海报只画版面，不抄内容，窗后的房间是推断。水池边深色墙上的灯带也按这段视频重量过：它往北画一道弧线落到水池后面，从池子那头出来时已经贴着地面走平（上半段七张画面相差不到 0.05 m，被水池挡住的下半段按上半段对称补出）。挂在大厅上空的白色网架也重量过：南端和两条长边取自从楼梯上和从水池边拍的两张照片，北端照片里看不到，按这段视频定在回廊和深色墙的转角前（约 ±0.3 m），整个网架长约 19 m、宽约 8 m；吊点的位置是推断。大厅的北端按同一段视频重做：北墙是一道从矮台一直到发光天花的玻璃墙，中间立着七根扁钢柱，旁边是通往 W2 走廊的双开门；水池的北沿、立柱、底边和水面在四张画面里相差约 0.02 m，没拍到的南侧和东侧立柱按同样的间距排；西墙北段是一排金属柜门，最后一扇虚掩着（约 ±0.1 m）；天花的金属条约 ±0.1 m。西墙上两块大屏幕的位置、下面的开放层架、矮柜和带操作台的凹位，按从旁边走过的十二张画面量出（第一块约 ±0.1 m，第二块约 ±0.2 m，它的起点约 ±0.5 m）。按这些画面，从西门到北面的玻璃墙约 39.4 m，本地图里约 41.9 m：楼的外形按实景固定，多出来的部分留在两块屏幕之间的灰色墙板上。墙前的白板、屏幕、工作台、机器人框架和展架，北端的纸箱、椅子和地上的警示线，水池边的折叠桌、纸箱和木制的机器人，都照拍摄当天的位置摆，是通用的模型。W1 走廊外段北侧、抬高的庭院下面是敞向院子的大厅，净高约 5 m：墙、柱子、门窗、梁和红色的消防管按两段视频重建（约 ±0.15 m，靠 W2 的一头约 ±0.5 m），窗后的房间是推断，存放的东西照拍摄当天的位置摆，是通用的模型。室内亮度由模型里的灯具、屏幕和窗户算出，不是实测照度。选中本条目时会暂时移除门厅的屋面和 W1 三层以上的楼层（剖切视图）；点“从这里漫游”从大厅里开始，可以沿大楼梯走上回廊、登上看台、绕过水池，从南门走到室外，也可以穿过门厅上二楼、出正门，经电梯走廊走进 W2，或从西墙的两道门走进连廊：往南进 W1 的走廊，往北到 W2 的休息区，往西进 W2 的实验室走廊。两条走廊之间有两条过道相通，外端都能走到两楼之间的院子和庭院下面的大厅，可以绕好几种圈子；从休息区和走廊的北门还能走到 W2 与 W3 之间的院子。',
  },
  {
    key: 'IADC', host: 'W1', cutaway: true, cat: 'academic', type: 'interior', label: 3, labelText: 'IADC',
    zh: '智能自动驾驶技术中心 · IADC', en: 'Intelligent Autonomous Driving Center (W1-129, 1F)',
    desc: '在 W1 首层走廊的南侧，门牌 W1-129。走廊边的玻璃门里是摆着成排工位的办公室，北头一条过道往西通到会议室和实验室，中间一条横过道正对着通车间的双开门；最南面的车间停着两排无人配送车和试验车，有举升机、吊架，和一块罩着防护网、铺着格子地垫的场地。车间和办公室只隔一道墙，墙上有窗和一扇双开门；会议室隔着一排长窗看得到车间，也有门相通。车间朝南是四道大玻璃门，两头各有一扇小玻璃门，门外的坡道接着 W1 南侧的车道；沿车道往东是停自行车的车棚，棚里的门经过一间小门厅通到办公室的南端（以上见实地视频）。据新华社 2026 年 7 月的报道，中心搭建起涵盖感知、决策、规划、控制、多机协同全链条的研发体系，获批广州市自动驾驶重点实验室，并牵头参与多项粤港协同科研项目。',
    facts: ['门牌：W1-129（实地视频）', '报道里展示的项目：自主识别椅子、把它推回原位的“全自动收椅机器狗”（新华社，2026-07-02）'],
    src: ['xinhua_iadc', 'site_photos', 'gs_tour'],
    approx: '房间的位置、大小、门窗、柱子和大的布局，按 2026 年 12 月在现场拍的三段视频和八张照片重建：视频分段反求相机，再用它们和走廊、外端通道、南面玻璃门共有的部分对到一起。由三面以上的墙互相核对过的地方约 ±0.1 m，其余约 ±0.2–0.4 m，高度约 ±0.1 m。办公室用两段视频里的 26 张画面重新量过：相机和柱子、灯管、消火栓箱、桌子、墙一起求解，以天花的板块作尺子，再把成排的桌子、柜子、展板和过道画回画面里对准，约 ±0.05–0.1 m；从柱子到第一排桌子的一段，现场比本地图长约 0.45 m。实验室用其中七张照片重新量过，相机和墙、门窗、柜子、吊灯、风管一起求解，约 ±0.05 m；它的西头照片没有拍到，仍按视频估。车间、会议室、南面的玻璃门面、门前的车道和车棚按 12 月 31 日的视频重新量过：这段视频分四段反求相机，靠地垫、玻璃门面和车道上的黄色网格线接成一条，长度以天花的板块和一块尺寸已知的屏幕作尺子；墙、门、柱子和地垫约 ±0.1 m，车辆约 ±0.2 m，车间东北角的管井、第二道大门和车棚约 ±0.3 m，门外的地面和绿地约 ±0.5 m，车间西半边的机器仍按前一段视频摆。实验室和车间里的桌椅、柜子、机器和车辆按现场的位置摆：同一件东西的底脚或边角在两张以上的画面里各读一次，视线相交得到位置（实验室约 ±0.1 m，车间约 ±0.1–0.2 m），再和现场从同一角度对照；实验室的西头、车辆的背面和被挡住的角落只有一面看得到，约 ±0.3 m。视频拍于中午，照片多数拍于傍晚，中间挪动过的东西取其中一个时刻的位置。现场从实验室的墙到南面的玻璃门比本地图深约 0.4 m，从玻璃门到车道边的水沟宽约 0.6 m：外立面和车道按实景模型定位，没有跟着挪。车棚后面的小门厅只隔着门上的玻璃看到一部分，西面和南面是推断；会议室旁边关着的房间、关着的门后面、车间里楼板和风管的底面也是推断。车间通办公室的双开门照视频开着一扇；小门厅的两道门视频里关着，本地图里画成开着，好让人走通。办公室里各排桌子的南端、最东一排的背面和第一排在展板后面的一段是推断，每排几个座位、桌上放了什么不能逐一确定；家具、器材、车辆和机器狗是通用的模型，屏幕、海报和告示的画面是为本地图画的。现场车间的地面比门外的车道高约 0.45 m，本地图各楼首层统一高 0.1 m，所以坡道比实际平缓。室内亮度由模型里的灯具、屏幕和窗户算出，不是实测照度。选中本条目时会暂时移除首层以上的楼层和天花（剖切视图）；点“从这里漫游”从车间里开始，可以穿过实验室和办公室走到 W1 的首层走廊，也可以绕一圈：从双开门进办公室，经南端的小门厅和车棚走到车道上，再从南面的玻璃门回到车间。',
  },
  {
    key: 'W2', osm: [1096048404], code: 'W2', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'W2 教学科研楼', en: 'Academic Building W2 (West Wing)',
    desc: '西侧翼楼。据实验室名录：2 层为教学空间（Teaching & Learning），3 层为智能服务机器人研究院（IISR）与先进增材制造实验室（AAM Lab），4 层为 Air Lab，6 层为 BEST Lab（与 W3 共用）。首层靠南有一条实验室走廊，从嗨呗天地西侧的连廊一直通到外端。走廊中段有一条过道通往 W1，过道西侧是材料表征与制备中央实验室（MCPF）的玻璃门面；外端有“AI Material Lab”，一道长玻璃窗正对走廊，窗下到墙的尽头是一幅蓝底的世界地图，那里另有一条过道通往 W1，尽头的玻璃门通往两楼之间的院子（实地视频）。',
    facts: ['智慧教室：W2-101、W2-201、W2-202', '红鸟学创空间工坊：W2 102 精密测量与电气电子工坊，W2 221 计算机工坊（分布地图）', '首层和 W1 共用门厅，三部电梯在门厅通往北侧的走廊里（实地视频）', '首层走廊尽头有一间休息区，隔着玻璃墙对着嗨呗天地，朝 W2 与 W3 之间的院子是一整面自动玻璃门（实地视频）', '首层外端：AI Material Lab，与 W1 的走廊有过道相通（实地视频，2026-12-31）', '首层中段：材料表征与制备中央实验室 MCPF，门面在 W1 与 W2 之间的过道里（现场标牌，2026-12-31）', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd', 'rbms_cft', 'chinanews', 'archdaily', 'esri', 'gs_tour', 'kpf_photos', 'site_photos'], approx: W2_APPROX,
  },
  {
    key: 'W3', osm: [1098450398], code: 'W3', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'W3 教学科研楼', en: 'Academic Building W3 (West Wing)',
    desc: '西侧翼楼。先进材料学域办公室位于 W3-222；4 层有绿色电子材料实验室（GeM）与微系统异构集成与封装中心（CHIP）；6 层有量子科学与技术中心；W3 与 W4 之间设有首层高大空间实验室（High Bay）。',
    facts: ['W3-222：先进材料学域办公室（AMAT 页面）', 'W3–W4 首层 High Bay：跨海工程、先进混合制造实验室（实验室名录）', '红鸟学创空间工坊：W3 101 材料制备工坊（分布地图）'],
    src: ['osm', 'amat', 'labs', 'rbms_cft', 'chinanews', 'archdaily', 'esri', 'gs_tour', 'kpf_photos'], approx: WING_APPROX,
  },
  {
    key: 'W4', osm: [1098450397], code: 'W4', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'W4 教学科研楼', en: 'Academic Building W4 (West Wing)',
    desc: '西侧最北的翼楼，紧邻图书馆。图书馆 2 层设有东、西连廊入口；W4（及 E4）二层靠近连廊入口处设有图书馆自助储物柜。与 W3 共用首层高大空间实验室。',
    facts: ['智慧教室：W4-101、W4-102、W4-201、W4-202', '层数：6 层（OSM）'],
    src: ['osm', 'lib', 'labs', 'itd', 'archdaily', 'esri', 'gs_tour', 'chinanews', 'kpf_photos'], approx: WING_APPROX,
  },
  {
    key: 'E1', osm: [1098450389], code: 'E1', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'E1 教学科研楼', en: 'Academic Building E1 (East Wing)',
    desc: '学术与科研中枢东侧最南的翼楼，靠近大学活动中心。据实验室名录：3 层 AI+ Lab，4 层 DOIT，5 层大数据研究院（广州）（BDI）。首、二层有多间智慧教室。',
    facts: ['智慧教室：E1-101、E1-102、E1-122、E1-134、E1-147、E1-149、E1-150、E1-201、E1-202 等', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd', 'chinanews', 'archdaily', 'esri', 'gs_tour', 'kpf_photos'], approx: WING_APPROX,
  },
  {
    key: 'E2', osm: [1096049211], code: 'E2', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'E2 教学科研楼', en: 'Academic Building E2 (East Wing)',
    desc: '东侧翼楼。据实验室名录：3 层为计算媒体与艺术实验室（CMA），5 层有 IIDA Lab、Triple i Institute、MC2，6 层为 ICAC-IoT。',
    facts: ['智慧教室：E2-228', '红鸟学创空间工坊：E2 101 大型机械加工工坊（分布地图）', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd', 'rbms_cft', 'archdaily', 'esri', 'gs_tour', 'chinanews', 'kpf_photos'], approx: WING_APPROX,
  },
  {
    key: 'E3', osm: [1096049213], code: 'E3', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'E3 教学科研楼', en: 'Academic Building E3 (East Wing)',
    desc: '东侧翼楼。据实验室名录：1 层为地球与环境系统研究设施（EESRF）及高大空间实验室（High Bay），2 层为教学空间，3–4 层为生物研究实验室。',
    facts: ['智慧教室：E3-105、E3-201、E3-202', '红鸟学创空间工坊：E3 101 木工模型与 3D 打印工坊（分布地图）', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd', 'rbms_cft', 'archdaily', 'esri', 'gs_tour', 'chinanews', 'kpf_photos'], approx: WING_APPROX,
  },
  {
    key: 'E4', osm: [1096049212], code: 'E4', cat: 'academic', type: 'wing', levels: 6, height: 31.5, label: 1,
    zh: 'E4 教学科研楼', en: 'Academic Building E4 (East Wing)',
    desc: '东侧最北的翼楼，紧邻图书馆与中枢食堂。据实验室名录：1 层交通行为与安全实验室，2–3 层脑与智能研究院（BIRI），实验动物设施位于 1/4/5 层。二层靠近图书馆连廊入口处设有图书馆自助储物柜。',
    facts: ['智慧教室：E4-101、E4-102、E4-201、E4-202', '层数：6 层（OSM；OSM 的 20 m 高度值与层数不符，未采用）'],
    src: ['osm', 'labs', 'lib', 'itd', 'archdaily', 'esri', 'gs_tour', 'chinanews', 'kpf_photos'], approx: WING_APPROX,
  },
  { key: 'LW1', osm: [1098450395], cat: 'academic', type: 'link', height: 31.5, label: 0, list: false,
    zh: '西侧学术连廊（W1–W2 之间）', en: 'West concourse link', desc: 'W1、W2 两座翼楼内端之间的连接体（OSM 无名称）。3DGS 实景模型显示它与翼楼同高，和两侧翼楼的内端连成一条通高的学术连廊（KPF 称中枢由椭圆形展馆、两条学术连廊与八座科研翼楼组成）。二层与中枢平台伸过来的连廊相接（3DGS 实景模型）。首层是两座楼共用的门厅：玻璃正门在中枢连廊下面，三跑楼梯通到二楼，往里敞开着连到嗨呗天地，往北是经过三部电梯、穿到 W2 北侧的走廊（实地照片与视频）。外侧是架在裙楼高度的庭院，它的外沿斜着连接两座楼，下面是敞向院子的大厅（实地视频）。', src: ['osm', 'kpf', 'gs_tour', 'site_photos'], approx: LOBBY_APPROX },
  { key: 'LW2', osm: [1098450396], cat: 'academic', type: 'link', height: 31.5, label: 0, list: false,
    zh: '西侧学术连廊（W2–W3 之间）', en: 'West concourse link', desc: 'W2、W3 两座翼楼内端之间的连接体（OSM 无名称）。3DGS 实景模型显示它与翼楼同高，和两侧翼楼的内端连成一条通高的学术连廊（KPF 称中枢由椭圆形展馆、两条学术连廊与八座科研翼楼组成）。二层与中枢平台伸过来的连廊相接；外侧架着一块与裙楼顶同高的平台，下面空着，可以走过去，两道带休息平台的楼梯沿两翼下到院子（3DGS 实景模型）。', src: ['osm', 'kpf', 'gs_tour', 'site_photos'], approx: STAIR_APPROX },
  { key: 'LW3', osm: [1098450399], cat: 'academic', type: 'link', height: 31.5, label: 0, list: false,
    zh: '西侧学术连廊（W3–W4 之间）', en: 'West concourse link', desc: 'W3、W4 两座翼楼内端之间的连接体（OSM 无名称）。3DGS 实景模型显示它与翼楼同高，和两侧翼楼的内端连成一条通高的学术连廊（KPF 称中枢由椭圆形展馆、两条学术连廊与八座科研翼楼组成）。朝花园的门厅正面是两层高的玻璃，中段是入口，两旁是高窗；门前花坛里立着和 W1、W2 门前同一式样的立牌（3DGS 实景模型）。', src: ['osm', 'kpf', 'gs_tour'], approx: FRONT_APPROX },
  { key: 'LE1', osm: [1098450390], cat: 'academic', type: 'link', height: 31.5, label: 0, list: false,
    zh: '东侧学术连廊（E1–E2 之间）', en: 'East concourse link', desc: 'E1、E2 两座翼楼内端之间的连接体（OSM 无名称）。3DGS 实景模型显示它与翼楼同高，和两侧翼楼的内端连成一条通高的学术连廊（KPF 称中枢由椭圆形展馆、两条学术连廊与八座科研翼楼组成）。二层与中枢平台伸过来的连廊相接（3DGS 实景模型）。连廊下面退进去的地方是首层门厅的玻璃正面，门前花坛里立着和 W1、W2 门前同一式样的立牌（3DGS 实景模型）。', src: ['osm', 'kpf', 'gs_tour'], approx: FRONT_APPROX },
  { key: 'LE2', osm: [1098450391], cat: 'academic', type: 'link', height: 31.5, label: 0, list: false,
    zh: '东侧学术连廊（E2–E3 之间）', en: 'East concourse link', desc: 'E2、E3 两座翼楼内端之间的连接体（OSM 无名称）。3DGS 实景模型显示它与翼楼同高，和两侧翼楼的内端连成一条通高的学术连廊（KPF 称中枢由椭圆形展馆、两条学术连廊与八座科研翼楼组成）。二层与中枢平台伸过来的连廊相接；外侧架着一块与裙楼顶同高的平台，下面空着，可以走过去，两道带休息平台的楼梯沿两翼下到院子（3DGS 实景模型）。', src: ['osm', 'kpf', 'gs_tour'], approx: STAIR_APPROX },
  { key: 'LE3', osm: [1098450392], cat: 'academic', type: 'link', height: 31.5, label: 0, list: false,
    zh: '东侧学术连廊（E3–E4 之间）', en: 'East concourse link', desc: 'E3、E4 两座翼楼内端之间的连接体（OSM 无名称）。3DGS 实景模型显示它与翼楼同高，和两侧翼楼的内端连成一条通高的学术连廊（KPF 称中枢由椭圆形展馆、两条学术连廊与八座科研翼楼组成）。二层与中枢平台伸过来的连廊相接（3DGS 实景模型）。连廊下面退进去的地方是首层门厅的玻璃正面，门在 E3 一侧，玻璃前面是草坪和一条浅色石板路，路口立着和 W1、W2 门前同一式样的立牌（3DGS 实景模型）。', src: ['osm', 'kpf', 'gs_tour'], approx: FRONT_APPROX },
  {
    key: 'HUB', osm: [14632285], code: '', cat: 'academic', type: 'podium', height: 12, label: 1,
    zh: '中枢演讲厅与公共平台', en: 'Central Hub · Lecture Halls',
    desc: 'OSM 将此建筑标注为“演讲厅 Lecture Halls”。KPF 介绍学术与科研中枢“位于校园中心”，由椭圆形展馆、两条学术连廊与八座科研翼楼组成，设有演讲厅（含 600 人报告厅）、创客空间、咖啡厅等；校内通知提及 Lecture Hall A、B、C。OSM 标注中枢食堂（香港科技大学（广州）食堂）与逸林港式茶餐厅位于此。屋面是屋顶花园（KPF 照片、3DGS 实景模型）。二层有五条连廊从平台伸向东西两侧的学术连廊：西侧两条，东侧三条；连廊首层架空，屋面延续平台的屋顶花园与步道，一直通到翼楼。',
    facts: ['建筑面积（学术与科研中枢整体）：约 20.7 万 m²（KPF）', '中央水道从平台下方穿过（3DGS 实景模型）', '二层连廊：5 条，靠翼楼一端放宽成平台，屋面约 11.1 m，与屋顶花园连成一片（3DGS 实景模型、实地视频）'],
    src: ['osm', 'kpf', 'arup', 'aalborg', 'itd', 'kpf_photos', 'archdaily', 'esri', 'gs_tour', 'site_photos'], approx: '按 3DGS 实景模型测绘（约 ±0.5 m）：屋顶花园约 11.1 m，鼓楼约 17 m，中央的白色鳍片圆筒约 21.4 m，张拉膜约 18.6 m，二层楼面约 5.6 m；屋顶的草坪、步道、铺装、圆形看台、天井与树木逐块描绘。五条连廊中，通往 W2–W3 之间和 E2–E3 之间的两条在二层是玻璃廊，其余为开敞的平台。两层楼板外沿的断面量自一段实地视频里 W1 与 W2 之间的连廊（约 ±0.05 m），其余各段照此类推：外沿是约 1.65 m 一块、中间微凹的米白色板（Arup 与 Aalborg White 都提到校园用了 GRC 板，但没有写明部位，这里按 GRC 表达），栏杆是约 11 cm 一根的扁钢，沿边的种植槽里是三角梅，板底的平吊顶上每 2.9 m 一盏射灯，再往里是约 19 cm 一条的白色格栅。朝水池的西南角按同一段视频重测，和实景模型相差约 0.3 m：白色竖梃约 0.88 m 一根、贯通两层的玻璃，两樘双扇门，还有沿弧形栏板绕上二层的室外楼梯（32 级）。水道穿过的通道顶上也是格栅，天井洞口下挂着一圈宽边；两侧的首层墙面是约 0.88 m 一块的米色折板、深色玻璃和白色门框（约 0.3–0.5 m）。临水的两瓣按 KPF 的两张照片重做：先反推两台相机的位置（和照片相差 1–3 像素），再量出楼板外沿的断面（上缘是约 0.25 m 宽的平台，板面中间内凹约 0.15 m）、约 0.88 m 一根的白色扁竖梃和玻璃门的位置（约 ±0.1–0.3 m）。水边露台上的圆桌按 3DGS 实景逐张定位（约 ±0.1–0.3 m），椅子的摆法是估计。照片和视频都没有拍到的几面照这几段类推。花色按视频取：屋顶一层偏玫红，二层以绿叶为主，花少而偏大红。首层玻璃后的房间为示意，演讲厅、食堂等室内没有表达。',
  },
  {
    key: 'LIB', osm: [1098450394], code: 'C7', cat: 'academic', type: 'library', height: 28, label: 1,
    zh: '图书馆', en: 'Library',
    desc: '横跨中央水道、连接东西片区（官网封顶新闻）。KPF：建筑底部融入拱形，跨越水道，是中枢的视觉焦点；内有大型螺旋楼梯、中庭与天窗，建筑面积约 1 万 m²。官网称其为玻璃幕墙、绿化屋面。学生指南：开放空间位于 1F–4F，1F 西侧为主入口，2F 设东、西连廊入口，3F–4F 有 38 间研讨室；开放时间每日 08:00–23:00。',
    facts: ['OSM 编号 ref = C7', 'Arup 称其为 24 小时图书馆（以学校最新公布为准）', '2F 东、西连廊入口与 E4、W4 方向相通'],
    src: ['osm', 'hkgz_topping', 'kpf', 'lib', 'arup', 'archdaily', 'esri', 'gs_tour'], approx: '按 3DGS 实景模型测绘（约 ±0.5 m）：女儿墙约 27.9 m，屋顶两端的圆角体量约 32–32.4 m，中央椭圆平台与玻璃天窗约 28.8 m；抛物线拱门、穿过它的水道、大格窗与两侧场地也描自实景。拍摄时屋面还没有完工（裸露的找平层与成排预埋件），模型照此表达；官网称其为绿化屋面。立面按 KPF 发布的照片描绘：每层上半是玻璃，下半是深色百叶板，外面的白色竖鳍逐层错位；夜里发光的轮廓线也来自照片，亮度为示意。通往 W4、E4 的两条二层连廊宽约 4 m，屋面约 10.2 m，靠图书馆一端的屋顶是方格框架。室内没有表达。',
  },

  // ---------------------------------------------------------------- admin & student life
  {
    key: 'ADMIN', osm: [1154868988], code: 'C1', cat: 'admin', type: 'admin', levels: 7, height: 36.3, label: 1,
    zh: '行政大楼', en: 'Administration Building',
    desc: '位于主入口礼仪广场（红鸟广场）东北侧的弧形建筑，环抱广场中央的红鸟日晷雕塑（官网：“半圆形建筑环绕中央的红色日晷雕塑”）。KPF：建筑面积约 1.66 万 m²，弧形设计，首层南段为访客中心，另一端为咖啡厅，顶部为校董会会议厅；立面采用竹子意象的纹理板材与玻璃窗。维基百科图片说明称其为“C-1 行政大楼”。西北端有一条二层有顶连廊向北通往 W1，东端另有一条短连廊通往大学活动中心（3DGS 实景模型）。',
    facts: ['层数：7 层（OSM，与实景一致）', '屋面约 35 m，屋顶设备间最高约 41 m（3DGS 实景模型）；OSM 记为约 25 m，与实景不符', '二层连廊：通往 W1 的一条在翼楼挑出的盒子以外长约 52 m、宽约 5 m，顶面约 10.7 m；通往活动中心的一条长约 15 m（3DGS 实景模型）'],
    src: ['osm', 'hkgz_topping', 'kpf', 'kpf_admin', 'kpf_photos', 'wiki_zh', 'archdaily', 'gs_tour'], approx: '按 3DGS 实景模型测绘（约 ±0.5 m）：楼面依次在 0、6.2、10.7、15.1、19.6、24.1、28.55 m，屋面约 35 m，女儿墙顶约 35.9 m，栏杆到约 37.1 m（量自实景的立面切片，并用 KPF 从花园水池边拍的一张照片反求相机后校过）；顶层挑出的一段屋面比两端放设备间的浅槽高出约半米，这个高差是从航拍照片里的影子估的；正对礼仪广场中轴的门洞贯通下面五层，朝广场一侧宽约 19 m，朝花园一侧放宽到约 31 m；顶层玻璃体向两侧挑出，屋檐再比玻璃挑出约 2.5 m；门洞两旁朝广场各有一片弧形玻璃雨棚（长约 47 m 和 17 m，檐口顶约 6.0 m），雨棚下的门按墙垛之间最宽的开口推断；门洞里的长水池（约 20 m，水面低于铺装约 0.4 m）、五块花坛和六株棕榈描自离地 0.45 m 的水平切片，水深和水草的种类为示意；西端逐层退台并有种植，东南端接低层体量；两端和门洞的边不完全沿半径，按每层楼板上方 0.6 m 的水平切片描。墙垛与窗的位置逐层描自实景模型里展开成平面的两面弧墙（25 张视图，约 0.3 m；被雨棚、树和活动中心挡住的几段按上面楼层补齐），每块玻璃宽约 0.83 m；朝广场一侧二至六层各有一处凹进的种植阳台，首层有两处门廊，较宽的一处正对车道边两条花池之间的缺口，门本身是推断；凹进的深度为估计。材料依 KPF 照片：米白色墙垛带竖向凹槽（KPF 所述竹意象的板材），楼板外沿米白，上下两道尖唇，挑檐底面是古铜色板，窗前有深色横条（顶层三道，其余一道），屋顶和露台的栏杆是白色竖片，花池为灰色；凹槽的宽度从照片估计。天黑后各层檐口下的灯带见于 KPF 的傍晚照片（只拍到东南一端），亮度为示意。露台花池里的植物种类依 KPF 照片，每株的位置为示意。通往 W1 的连廊最后约 7 m 在悬挑盒子下面，从上方看不到，按 KPF 从花园拍的照片接到玻璃墙。花园一侧门洞两旁的二层外廊、门上的雨棚、通到二层平台的室外扶梯（坡度取 30°）依同一张照片和实景的切片；平台下两根柱子的准确位置是推断。楼旁的地面实际有 0.4–0.9 m 的缓坡，模型里做平。',
  },
  {
    key: 'UAC', osm: [1098450388], code: 'C2', cat: 'admin', type: 'uac', levels: 3, height: 17, label: 1,
    zh: '大学活动中心（C2）', en: 'University Activity Center (UAC)',
    desc: 'KPF：连接中央校区与住宿区“高街”，以绿化屋顶和流线形体为特征；中庭形成“室内街道”，包含校园公共空间、多功能礼堂和学生服务；立面瓷砖与细长玻璃窗模仿竹子的色彩与形态；建筑面积约 9,000 m²。学生指南：C2-206~211 为音乐室（24 小时开放）。',
    facts: ['OSM 名称：C2 活动中心，3 层', '证件照自助机位于 C2 一层（学生指南）', '外墙：金属型材，喷涂工艺为项目专门研发，层层叠出细微的色差（Global Design News）', '二层连廊：东北侧通往 E1，长约 13 m；西侧通往行政大楼，长约 15 m（3DGS 实景模型）'],
    src: ['osm', 'kpf_uac', 'gdn_uac', 'kpf_photos', 'facilities', 'campusmap', 'archdaily', 'gs_tour'], approx: '按 3DGS 实景模型测绘，在俯视切面和正对墙面的立面切面上量（多数约 ±0.3 m，南端尖角约 ±0.6 m）：叶片状的屋顶一半是草坪，向南缓降到地面；另一半是铺装，从北端约 12.3 m 升到南端约 16.2 m，两者之间是一道玻璃墙；白色檐边比墙面挑出约 1–2 m；北端圆头下是玻璃门厅，外面围着白色竖肋，肋距约 0.54 m、肋间的短撑和靠近下端的一道细环是从 KPF 照片上数出来的，肋后四根圆柱由几张视图的视线交会定位（约 ±0.3 m），再往东的柱子被挡住，没有加。层数来自 OSM。外墙依 KPF 照片：一根根竖向金属型材，竹黄到橄榄褐，每根在不同高度变色；颜色取两张 KPF 照片的中间值（俯拍偏卡其色，傍晚从街上看偏香槟色），日间的 3DGS 实景更灰一些；型材宽约 0.19 m 从照片估计，变色的位置是随机的，长玻璃墙的分格照片只拍到南段。东南墙和西墙上高低错落的小窗，位置由反算过机位的 KPF 照片和实景立面里的暗点对出来（约 ±0.4 m）；东墙的小窗只有实景里的暗点可依，准确度低一些。天黑后屋檐下的灯带和照亮外墙的灯光见于 KPF 的傍晚照片（只拍到朝东的一侧，朝花园的一侧没有加），亮度为示意。室内为示意。',
  },
  {
    key: 'CLINIC', osm: [1526136009], code: '', cat: 'admin', type: 'small', height: 8, label: 2,
    zh: '门诊部', en: 'Clinic',
    desc: 'OSM 在此建筑内标注“门诊部”。KPF 介绍高街配有医疗诊所（medical clinic）。',
    src: ['osm', 'kpf', 'gs_tour'], approx: '按 3DGS 实景模型测绘（约 ±0.3 m）：单层平屋顶，屋面约 4.2 m，女儿墙约 4.6 m，三面沿街有吊杆拉住的雨棚；旁边草地上的白色小屋也一并表达。名称依据 OSM 点位；外墙的招牌在实景中认不清，没有写上。',
  },

  // ---------------------------------------------------------------- residences (High Street)
  { key: 'D1A', osm: [1098450403], code: '1A', cat: 'residence', type: 'dorm', levels: 8, floors: 8, label: 2,
    zh: '宿舍 1A 栋', en: 'Residence Block 1A',
    desc: '东南片区“高街”宿舍区最西北的一栋，靠近门诊部。学生指南：1 层设银行网点（ATM 24 小时）；OSM 亦在此标注工商银行 ATM。',
    facts: ['主楼 8 层，屋面约 28 m；东南端翼段 6 层（3DGS 实景模型，与 OSM 的 8 层一致）'], src: ['osm', 'facilities', 'kpf', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D1B', osm: [1526136018], code: '1B', cat: 'residence', type: 'dorm', levels: 13, floors: 13, label: 2,
    zh: '宿舍 1B 栋', en: 'Residence Block 1B',
    desc: '由 13 层塔楼与 6 层翼段组成。KPF：高街住宅为 5–17 层，各楼围合庭院、底层架空有顶。',
    facts: ['塔楼 13 层，屋面约 45 m；南侧翼段 6 层（3DGS 实景模型）', 'OSM 记为塔楼 14 层、裙楼 6 层'], src: ['osm', 'kpf', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D2A', osm: [1098450437], code: '2A', cat: 'residence', type: 'dorm', levels: 8, floors: 7, label: 2,
    zh: '宿舍 2A 栋', en: 'Residence Block 2A',
    desc: '高街宿舍区西端，临近笃学路 2 号门。', facts: ['主楼 7 层，屋面约 25 m；翼段 6 层（3DGS 实景模型）', 'OSM 记为 8 层'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D2B', osm: [1098450438], code: '2B', cat: 'residence', type: 'dorm', levels: 15, floors: 15, label: 2,
    zh: '宿舍 2B 栋', en: 'Residence Block 2B',
    desc: '中段 15 层，墙上有竖排的校名大字。学生指南：1 层有“校园优选”商店。',
    facts: ['中段 15 层，屋面约 52 m；两侧 13 层，约 45 m；楼梯塔约 58 m（3DGS 实景模型，与 OSM 的 15 层、约 58 m 一致）'], src: ['osm', 'facilities', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D3', osm: [1526136017], code: '3', cat: 'residence', type: 'dorm', levels: 13, floors: 15, label: 2,
    zh: '宿舍 3 栋', en: 'Residence Block 3',
    desc: '由 15 层塔楼与 6 层翼段等部分组成，位于体育馆西南侧。',
    facts: ['塔楼 15 层，屋面约 52 m；翼段 6 层（3DGS 实景模型）', 'OSM 记为塔楼 14 层、裙楼 6 层'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D4A', osm: [1098450439], code: '4A', cat: 'residence', type: 'dorm', levels: 13, floors: 13, label: 2,
    zh: '宿舍 4A 栋', en: 'Residence Block 4A',
    desc: '学生指南：1 层有理发店。', facts: ['主楼 13 层，屋面约 45 m；两段翼楼 8 层与 6 层（3DGS 实景模型，主楼与 OSM 一致）'], src: ['osm', 'facilities', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D4B', osm: [1098450440], code: '4B', cat: 'residence', type: 'dorm', levels: 13, floors: 9, label: 2,
    zh: '宿舍 4B 栋', en: 'Residence Block 4B', desc: '高街宿舍区南排。', facts: ['9 层，屋面约 32 m（3DGS 实景模型）', 'OSM 记为 13 层，与实景不符'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_BLURRED },
  { key: 'D5A', osm: [1098450434], code: '5A', cat: 'residence', type: 'dorm', levels: 6, floors: 6, label: 2,
    zh: '宿舍 5A 栋', en: 'Residence Block 5A', desc: '高街宿舍区东部的低层宿舍，东侧是儿童游乐场。',
    facts: ['6 层，屋面约 22 m（3DGS 实景模型）；OSM 未提供层数'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D5B', osm: [1098450435], code: '5B', cat: 'residence', type: 'dorm', levels: 13, floors: 17, label: 2,
    zh: '宿舍 5B 栋', en: 'Residence Block 5B', desc: '高街宿舍区东北部，邻近体育馆。', facts: ['17 层，屋面约 59 m（3DGS 实景模型）', 'OSM 记为 13 层，与实景不符'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D5C', osm: [1098450436], code: '5C', cat: 'residence', type: 'dorm', levels: 13, floors: 13, label: 2,
    zh: '宿舍 5C 栋', en: 'Residence Block 5C',
    desc: '先进材料学域页面将 5C、6C 列为访客公寓（guest houses）。', facts: ['主楼 13 层，屋面约 46 m；翼段 9 层，约 33 m（3DGS 实景模型，主楼与 OSM 一致）'], src: ['osm', 'amat', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D6A', osm: [1098450441], code: '6A', cat: 'residence', type: 'dorm', levels: 13, floors: 10, label: 2,
    zh: '宿舍 6A 栋', en: 'Residence Block 6A',
    desc: '学生指南：1 层有屈臣氏水店与菜鸟驿站。', facts: ['10 层，屋面约 36 m（3DGS 实景模型）', 'OSM 记为 13 层，与实景不符'], src: ['osm', 'facilities', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'D6B', osm: [1098450442], code: '6B', cat: 'residence', type: 'dorm', levels: 13, floors: 12, label: 2,
    zh: '宿舍 6B 栋', en: 'Residence Block 6B', desc: '高街宿舍区南端。', facts: ['主楼 12 层，屋面约 43 m；翼段 6 层（3DGS 实景模型）', 'OSM 记为 13 层，也没有画出这段翼楼'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_BLURRED },
  { key: 'D6C', osm: [1098450443], code: '6C', cat: 'residence', type: 'dorm', levels: 13, floors: 18, label: 2,
    zh: '宿舍 6C 栋', en: 'Residence Block 6C',
    desc: '学生指南：1 层有华润万家超市。先进材料学域页面将 5C、6C 列为访客公寓。', facts: ['塔楼 18 层，屋面约 63 m，是校内最高的建筑；翼段 11 层，约 39 m（3DGS 实景模型）', 'OSM 记为 13 层，与实景不符'], src: ['osm', 'facilities', 'amat', 'gs_tour', 'kpf_photos'], approx: DORM_BLURRED },
  { key: 'DX1', osm: [1098450407], code: '', cat: 'residence', type: 'dorm', levels: 13, floors: 8, label: 3,
    zh: '宿舍区建筑（名称未知）', en: 'Residential building (unnamed)', desc: '在宿舍 3 栋南面、5A 栋西面；OSM 没有给出名称。', facts: ['8 层，屋面约 29 m（3DGS 实景模型）', 'OSM 记为 13 层，与实景不符'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },
  { key: 'DX2', osm: [1526136008], code: '', cat: 'residence', type: 'small', height: 6, label: 0,
    zh: '宿舍区配套用房（名称未知）', en: 'Amenity building (unnamed)', desc: 'OSM 中无名称与层数的低层建筑。', src: ['osm', 'gs_tour'], approx: '轮廓与高度（约 5.9 m）按 3DGS 实景模型测绘。' },
  { key: 'DX3', osm: [1526136016], code: '', cat: 'residence', type: 'small', floors: 6, height: 23, label: 0,
    zh: '宿舍区建筑（名称未知）', en: 'Residential-area building (unnamed)', desc: 'OSM 中无名称与层数的建筑。', facts: ['6 层，屋面约 22 m（3DGS 实景模型）'], src: ['osm', 'gs_tour', 'kpf_photos'], approx: DORM_APPROX },

  // ---------------------------------------------------------------- faculty housing (north)
  ...[1098450450, 1098450451, 1098450456, 1098450452, 1098450455, 1098450454, 1098450453].map((id, i) => ({
    key: `FAC${i + 1}`, osm: [id], code: '', cat: 'faculty', type: 'faculty', levels: 13, floors: [9, 6, 9, 9, 6, 9, 11][i], label: i === 0 ? 2 : 3,
    zh: `教职工宿舍（${i + 1}）`, en: `Faculty Housing (${i + 1})`,
    desc: '北片区教职工住宅（官网“North Residential Area”；KPF“North Faculty Housing”，其有机布局呼应弯曲的河涌）。OSM 名称为“教职工宿舍”。',
    facts: [`最高处 ${[9, 6, 9, 9, 6, 9, 11][i]} 层，屋顶露台约 ${[29, 20, 27, 29, 20, 29, 36][i]} m（3DGS 实景模型）`, 'OSM 记为 13 层，与实景不符'],
    src: ['osm', 'hkgz_design', 'hkgz_topping', 'kpf', 'gs_tour'], approx: FAC_APPROX,
  })),
  { key: 'FACA1', osm: [1098450458], code: '', cat: 'faculty', type: 'small', height: 8, label: 3,
    zh: '北区联排小楼（1）', en: 'North row of houses (1)', desc: 'OSM 标注为 2 层建筑，无名称。3DGS 实景模型显示这里是四栋一排、带前院和花园的两层小楼。',
    src: ['osm', 'hkgz_design', 'gs_tour'], approx: '房屋、花园、围墙与停车位按 3DGS 实景模型描绘（约 ±0.2 m），女儿墙顶高出花园地面约 9.3 m（正立面图量得，那一带地面比教学区低约 1.3 m）；花园里的陈设简化，用途为推测。' },
  { key: 'FACA2', osm: [1098450457], code: '', cat: 'faculty', type: 'small', height: 8, label: 3,
    zh: '北区联排小楼（2）', en: 'North row of houses (2)', desc: 'OSM 标注为 2 层建筑，无名称。3DGS 实景模型显示这里是四栋一排、带前院和花园的两层小楼。',
    src: ['osm', 'hkgz_design', 'gs_tour'], approx: '房屋、花园、围墙与停车位按 3DGS 实景模型描绘（约 ±0.2 m），女儿墙顶高出花园地面约 9.3 m（正立面图量得，那一带地面比教学区低约 1.3 m）；花园里的陈设简化，用途为推测。' },

  // ---------------------------------------------------------------- sports
  {
    key: 'GYM', osm: [1098450410], code: '', cat: 'sports', type: 'gym', height: 15.85, label: 1,
    zh: '体育馆', en: 'Gymnasium · Sports Hall',
    desc: '官网：室内场馆建筑面积 14,953.67 m²，地上 1 层（局部夹层），建筑高度 15.85 m；包括恒温游泳馆（50 m × 21 m、8 泳道、南侧 328 座）、综合馆（篮球/羽毛球/排球，360 座电动伸缩看台，可改为约 1,400 座会场）、乒乓球室、4 片壁球场、健身房与多功能厅、攀岩墙。KPF：体育馆绿化屋顶设座位、活动草坪与跑道。',
    facts: ['开放时间：07:00–22:00（学生指南）', '泳池水深 1.4–2 m，西浅东深'],
    src: ['osm', 'hkgz_sports', 'kpf', 'facilities', 'gs_tour'], approx: '按 3DGS 实景模型测绘（约 ±0.5 m）：南端从地面坡起的绿化屋面升到约 11.5 m，漫游时可以走上去；北端椭圆形大厅的檐口约 15 m、屋脊约 16.2 m（官网给出的建筑高度为 15.85 m）；外墙是带锈色竖肋的弧形带状墙，墙脚有雨棚。屋顶的步道、两段台阶、砾石带、矮墙与木平台也按实景描绘；台阶的级数、铺石的方向和高草的范围取自 KPF 发布的 2022 年傍晚照片，草的高矮与灌木的位置为示意。五个圆形玻璃天窗、三个出风口，以及天黑后照亮墙面的灯，也按这张照片描绘，亮度为示意。雨棚下的玻璃分格与室内为示意。',
  },
  {
    key: 'STAND', osm: [1098450459], code: '', cat: 'sports', type: 'grandstand', height: 10.5, label: 2,
    zh: '田径场看台', en: 'Stadium Grandstand',
    desc: '位于田径场西侧。官网：室外看台 768 座，看台下设急救室、储藏室、卫生间与淋浴间；西直道下方设 10 条 110 m 室内直道。KPF：带遮阳的约 800 座看台，可眺望河涌。',
    src: ['osm', 'hkgz_sports', 'kpf', 'gs_tour'], approx: '轮廓与白色遮阳棚（后缘约 6 m，前缘约 11 m）按 3DGS 实景模型测绘；座席的排数与支承结构为示意。',
  },
  {
    key: 'TRACK', area: 19105528, areas: [1384828045], cat: 'sports', type: 'area', label: 1,
    zh: '田径场与足球场', en: 'Athletics Track & Football Pitch',
    desc: '官网：标准 400 m 田径场（弯道半径 36.5 m、直道 84.39 m），内设 105 m × 68 m 国际标准人造草足球场；跳高区位于南侧半圆。',
    src: ['osm', 'hkgz_sports', 'gs_tour'], approx: '按 3DGS 实景模型测绘（约 ±0.5 m）：8 条跑道、起跑线、跳远与撑杆跳场地、障碍水池、草坪条纹、球门和四根灯杆（约 37 m）；弯道半径取官网的 36.5 m，足球场划线按标准尺寸。跑道外的校徽图案没有画。',
  },
  {
    key: 'TENNIS', areas: [1154868975, 1154868976, 1154868977], cat: 'sports', type: 'area', label: 2,
    zh: '网球场（看台西侧）', en: 'Tennis Courts',
    desc: '官网：看台西侧有 3 片标准网球场。', src: ['osm', 'hkgz_sports', 'gs_tour'], approx: '位置、颜色、围网与灯杆按 3DGS 实景模型；划线按标准尺寸。',
  },
  {
    key: 'COURTS', areaSport: true, cat: 'sports', type: 'area', label: 2,
    zh: '室外球场群', en: 'Outdoor Courts',
    desc: 'OSM 在体育馆西北侧绿地中标注了多片网球、篮球与羽毛球场（较新标注）。官网（2022 年资料）仅列出看台西侧 3 片网球场及北区 1 片篮球场；学生指南列出网球、篮球、匹克球等场地可在“科大GO”预约。',
    src: ['osm', 'hkgz_sports', 'facilities', 'gs_tour'], approx: '位置、方向、颜色与围网按 3DGS 实景模型，和 OSM 的标注相符；划线按各项目的标准尺寸。拍摄时东北侧几片场地有一部分被工地围挡占用，地图照此表达。',
  },
  {
    key: 'BBALL_N', areas: [1384828044], cat: 'sports', type: 'area', label: 3,
    zh: '北区篮球场', en: 'North Basketball Court',
    desc: '官网：北区有 1 片标准室外篮球场。', src: ['osm', 'hkgz_sports', 'gs_tour'], approx: '位置与颜色按 3DGS 实景模型；划线按标准尺寸。',
  },

  // ---------------------------------------------------------------- utilities
  { key: 'ENERGY', osm: [1098962789], code: '', cat: 'utility', type: 'utility', height: 14, label: 2,
    zh: '能源中心', en: 'Energy Center',
    desc: 'Arup：能源中心包括区域供冷系统与分散式热水系统，并回收数据中心余热；KPF：能源站抬高建造，可抵御 200 年一遇洪水。官网图库亦有“Energy Center and Utilities Buildings”。',
    src: ['osm', 'gs_tour', 'arup', 'kpf', 'hkgz_design'], approx: '轮廓、各段高度（最高约 20.4 m）、门窗与屋顶设备按 3DGS 实景模型测绘（约 ±0.3 m）；小件设备为示意。名称来自 OSM。' },
  { key: 'DATA', osm: [1098962787], code: '', cat: 'utility', type: 'utility', height: 19, label: 2,
    zh: '数据中心 · 智算中心', en: 'Data Center · Intelligent Computing Center',
    desc: 'OSM 名称“数据中心 智算中心”。Arup 提及校园的能源与数据中心，数据中心余热回收用于热水系统。',
    src: ['osm', 'gs_tour', 'arup'], approx: '轮廓、各段高度（最高约 26 m）、门窗与屋顶设备按 3DGS 实景模型测绘（约 ±0.3 m）；小件设备为示意。名称来自 OSM。' },
  { key: 'FIRE', osm: [1098962788], code: '', cat: 'utility', type: 'utility', height: 19, label: 2,
    zh: '可持续大气环境中央实验室', alias: '消防中心 Fire Service Center', en: 'Sustainable Atmospheric Environment Research Facility (SAERF)', desc: '3DGS 实景模型中，外墙上的大字是“可持续大气环境中央实验室 / Sustainable Atmospheric Environment Research Facility / SAERF”。OSM 把这栋楼标为“消防中心”。', src: ['osm', 'gs_tour'], approx: '轮廓、各段高度（屋面约 7.7、14、18.9 与 22.6 m，桅杆约 30 m）、门窗、外墙文字与屋顶设备按 3DGS 实景模型测绘（约 ±0.3 m）。名称取自外墙文字，与 OSM 不同。' },

  // ---------------------------------------------------------------- landmarks & water
  {
    key: 'REDBIRD', poi: 10062712727, cat: 'landmark', type: 'redbird', label: 1,
    zh: '红鸟广场 · 红鸟日晷雕塑', en: 'Red Bird Plaza · Red Bird Sundial',
    desc: '主入口礼仪广场（OSM：红鸟广场），中央为红色日晷雕塑（官网：“半圆形建筑环绕中央的红色日晷雕塑”；KPF 称之为 firebird sculpture；OSM 标注“红鸟 Red Bird”）。广场东北侧为弧形的行政大楼，西南方向通往 1 号门（主入口）。广场中间高、朝主入口的一侧低：雕塑立在几圈环形台阶上，前面是一块下沉的扇形空地，外面环绕草坪和一圈步道（3DGS 实景模型）。',
    src: ['osm', 'hkgz_topping', 'kpf', 'kpf_photos', 'gs_tour'], approx: '平面和每棵树按 3DGS 实景模型测绘（约 ±0.3–0.5 m），环形台阶和草坪的分缝又和 KPF 一张从正上方拍的照片（2022 年）对过。高低从实景模型的一百来条竖切面量出（约 ±0.1 m）：雕塑所在的圆台比四周的车道高约 0.6 m，朝主入口的扇形空地、那一侧的草坪和步道低约 0.8 m，步道往东北慢慢升回车道附近。四周几处台阶的级数、花池草坡的坡度是推断；那张照片里草坪环还是一圈水，草坪上的几道矮墙是当时的跌水。雕塑连同圆台离车道约 9.2 m，两片月牙的轮廓、厚度和倾斜按切面和剪影量出（约 ±0.1–0.2 m），曲面只是近似。',
  },
  {
    key: 'CANAL', custom: 'centralCanal', cat: 'landmark', type: 'water', label: 1,
    zh: '中央水道', en: 'Central Canal',
    desc: '官网：图书馆横跨中央水道，连接东、西片区；KPF：校园由三条既有河涌贯穿。水道从中枢平台南面的水池开始，穿过平台下方，沿鼓楼一侧流经花园，再过图书馆拱门，到北侧的水池为止（3DGS 实景模型）。',
    src: ['hkgz_topping', 'kpf', 'osm', 'kpf_photos', 'gs_tour', 'site_photos'], approx: '走向、宽度、石砌压顶、种植的步行桥与两端水池按 3DGS 实景模型描绘（约 ±0.5 m）；水面约比地面低 0.6 m。水深与池底为示意。平台与图书馆之间的两岸按 3DGS 实景模型上的 24 个剖面和 KPF 照片重做：花池斜向水面，压顶石比路面低约 0.36 m，花池之间是下到水面的木台阶（约 ±0.1 m）；2022 年的照片里台阶还是石材，本地图按后来的实景做成木色。西岸小路的中段实际低约 0.3–0.4 m，本地图按平地处理。中枢南面水池的岸边按一段实地视频细化：花园小路旁的草坪、条石、斜着伸进水里的石板岸、带缝的排水盖板和水生植物约 ±0.1–0.3 m；对岸的木台阶离镜头较远，约 ±0.5 m，那里的地面实际高出约 0.3–0.4 m，本地图按平地处理。小木屋、花盆、椭圆雨棚和雨棚下通往地下的楼梯出自同一段视频；楼梯有多深、通到哪里没有拍到，是推断。另外八座白色雨棚（花园里七座，活动中心西南侧一座）下也是这样的楼梯口：在 3DGS 实景模型贴近地面的平切面和沿楼梯中线的竖切面里，柱子、护栏、扶手和铺装的位置与拍到的这一座对得上（约 ±0.3 m），朝向按柱子和扶手判断，看不清的细部照这一座做；最大的一座两端都有口，做成两跑并排、方向相反的楼梯，是推断。西侧花池里和活动中心旁的两座的位置取自 KPF 一张从正上方拍的照片：由照片里的竖线定出垂足，再用五百多处自动匹配的边缘反求相机，和模型相差约 0.3 m；高度、朝向和柱子仍按切面定。五只白色圆筒按切面和这张照片量出（高约 2.1 m）。北面雨棚旁的弯钩形屋檐、灌木丛和中间离地约 1.1 m 的白色圆盖按实景模型做；2022 年的照片里那里还是一只白色圆筒，圆盖下面是什么看不到。中枢南缘下面的两岸（到南边那座步行桥为止）按 KPF 从南面空中拍的一张照片重描：用 23 个楼角和 6 个圆形物反推出相机，把照片铺成平面图，和实景模型的切面在花池、草坪、小路上相差约 0.3 m；伸进中枢下面、照片看不到的那段岸线是估计。东岸花池后面的平台在 2022 年的照片里还是石板，实景模型里是一片平整的浅棕色地面，上面有四件约 0.6 m 高的红色物件，看不清是什么：本地图按木平台和坐凳做，是推断。',
  },
  { key: 'SILONG', waterway: '四龙涌', cat: 'landmark', type: 'water', label: 2,
    zh: '四龙涌', en: 'Silong Chong (east canal)',
    desc: '沿校园东侧与北侧蜿蜒的河涌（OSM 名称）。KPF：沿河设有步行、骑行与跑步环线，北区住宅布局呼应弯曲的河涌。',
    src: ['osm', 'kpf', 'gs_tour'], approx: '校园东侧一段的水边线按 3DGS 实景模型描绘（OSM 在这里最多偏 5 m），其余来自 OSM；河岸剖面与水深为典型断面。' },
  { key: 'ZHANTIAN', waterway: '占田涌', cat: 'landmark', type: 'water', label: 2,
    zh: '占田涌', en: 'Zhantian Chong (west canal)', desc: '沿校园西侧的河涌（OSM 名称）。', src: ['osm', 'gs_tour'], approx: '校园西侧一段的水边线按 3DGS 实景模型描绘（OSM 偏西约 6 m），其余来自 OSM；河岸剖面与水深为典型断面。' },
  { key: 'SHAWAN', waterway: '沙湾水道', cat: 'landmark', type: 'water', label: 2,
    zh: '沙湾水道', en: 'Shawan Waterway',
    desc: '校园北侧的珠江三角洲航道（维基百科：校园毗邻沙湾水道）。', src: ['osm', 'wiki_zh'], approx: '水面轮廓来自 OSM（已裁剪）。' },

  // ---------------------------------------------------------------- gates (OSM entrance refs)
  { key: 'G1', gate: '1', cat: 'gate', type: 'gate', label: 2, zh: '1 号门（主入口）', en: 'Gate 1 · Main Entrance',
    desc: 'OSM 标注为主入口（entrance=main），位于校园西南侧，通往红鸟广场与行政大楼。官网图库有“Main Entrance”。', src: ['osm', 'hkgz_design', 'gs_tour'], approx: '位置与编号来自 OSM；岗亭、三根旗杆、矮墙与景石按 3DGS 实景模型描绘，旗面留空。' },
  { key: 'G2', gate: '2', cat: 'gate', type: 'gate', label: 2, zh: '2 号门', en: 'Gate 2',
    desc: '位于笃学路一侧、宿舍 2A 栋附近，OSM 标注为 entrance=main。', src: ['osm', 'gs_tour'], approx: '位置与编号来自 OSM；岗亭、道闸、车道与两侧绿化按 3DGS 实景模型描绘。' },
  { key: 'G3', gate: '3', cat: 'gate', type: 'gate', label: 2, zh: '3 号门', en: 'Gate 3',
    desc: '位于笃学路一侧，邻近“香港科技大学(广州)”公交站。', src: ['osm', 'campusmap', 'gs_tour'], approx: '位置与编号来自 OSM；岗亭与道闸按 3DGS 实景模型描绘。' },
  { key: 'G4', gate: '4', cat: 'gate', type: 'gate', label: 3, zh: '4 号门（车辆道闸）', en: 'Gate 4 (vehicle barrier)',
    desc: 'OSM 标注为道闸（lift_gate），附近有地下停车场入口。', src: ['osm', 'gs_tour'], approx: '位置与编号来自 OSM；门房、道闸与通往地下车库的坡道按 3DGS 实景模型描绘，坡道下段看不到，为推断。' },
  { key: 'G5', gate: '5', cat: 'gate', type: 'gate', label: 3, zh: '5 号门', en: 'Gate 5',
    desc: '位于校园东侧，经桥梁跨越四龙涌，通往庆盛大道方向。', src: ['osm'], approx: '位置与编号来自 OSM；岗亭与道闸的造型为示意。' },
  { key: 'G6', gate: '6', cat: 'gate', type: 'gate', label: 3, zh: '6 号门（车辆道闸）', en: 'Gate 6 (vehicle barrier)',
    desc: '位于校园东北侧，OSM 标注为道闸（lift_gate）。', src: ['osm'], approx: '位置与编号来自 OSM；岗亭与道闸的造型为示意。' },
  { key: 'G7', gate: '7', cat: 'gate', type: 'gate', label: 3, zh: '7 号门', en: 'Gate 7',
    desc: '位于校园西北侧内一路西端，跨越占田涌。', src: ['osm'], approx: '位置与编号来自 OSM；岗亭与道闸的造型为示意。' },

  // ---------------------------------------------------------------- transport
  { key: 'METRO', poi: 5596100444, cat: 'transport', type: 'metro', label: 1,
    zh: '地铁 4 号线 · 东涌站', en: 'Dongchong Station · Metro Line 4',
    desc: '位于校园西南侧的高架地铁站（OSM：4 号线为高架，layer 2）。学生指南与维基百科均提及校园毗邻地铁东涌站。',
    src: ['osm', 'campusmap', 'wiki_zh'], approx: '车站与线路位置来自 OSM；在实景模型范围之外，高架结构与站房的造型为示意。' },
  { key: 'BUS', poi: 10775863234, cat: 'transport', type: 'bus', label: 2,
    zh: '公交站 · 香港科技大学(广州)', en: 'Bus Stop · HKUST(GZ)',
    desc: '位于笃学路（校园南侧）的公交站，OSM 记录南沙 22 路等线路经停。', src: ['osm', 'campusmap', 'gs_tour'], approx: '站台、候车亭与路面标线按 3DGS 实景模型描绘（约 ±0.3 m）；站牌文字留空。' },
];

export const CAMPUS_FACTS = [
  ['校园面积', '约 1.1 km²（官网 About、Arup）；维基百科：111.27 公顷，其中一期 47.73 公顷'],
  ['一期建筑面积', '约 63.6 万 m²（中新网，2021 年估算）；维基百科：63.36 万 m²'],
  ['开学', '2022 年 9 月 1 日正式开学（官网）'],
  ['规划设计', 'KPF（总体规划与建筑设计）；华南理工大学建筑设计研究院；Arup（工程设计）；James Corner Field Operations（景观）（BD+C）'],
  ['片区', '中央、东、西、北、东南、东北六个片区（官网封顶新闻）'],
  ['地址', '广州市南沙区笃学路 1 号（官网 / OSM）'],
];
