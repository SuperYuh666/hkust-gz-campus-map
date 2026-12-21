// Hand-curated metadata for the HKUST(GZ) 3D campus map.
// Every description cites the sources it relies on (keys of SOURCES below).
// Geometry (footprints, roads, water) lives in campus-geo.js (generated from OpenStreetMap).

export const SOURCES = {
  osm: {
    title: 'OpenStreetMap：香港科技大学（广州）校园范围及校内要素',
    url: 'https://www.openstreetmap.org/way/894157108',
    note: '建筑平面轮廓、名称（W1–W4、E1–E4、行政大楼、C2 活动中心、图书馆 C7、宿舍楼等）、层数、道路、河涌、运动场地、校门编号。数据 © OpenStreetMap 贡献者，ODbL 1.0；快照 2026-12-21。',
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
  arup: {
    title: 'Arup 项目页 · HKUST Guangzhou',
    url: 'https://www.arup.com/projects/hkust-guangzhou/',
    note: '中央片区的八翼实验楼；24 小时图书馆；能源中心区域供冷与余热回收；三条河涌环绕。',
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
    note: '项目简介。',
  },
  kpf_photos: {
    title: 'KPF 项目照片与分期总图（仅作造型参考，未在本应用中使用或分发）',
    url: 'https://www.kpf.com/project/hkustgz',
    note: '用于判断中央水道走向、翼楼遮阳百叶与屋顶光伏等造型特征。',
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

const WING_APPROX = '平面轮廓与“6层”来自 OSM；高度按中新网“6层、单体最高约 31.5 m”估为 30 m；外立面白色水平遮阳百叶与屋顶光伏为依据照片的风格化表达。';
const DORM_APPROX = '平面轮廓、名称与层数来自 OSM；高度按层数×约 3.1 m 估算（OSM 中部分“30 m”高度值与层数矛盾，已忽略）；立面为风格化表达。';
const FAC_APPROX = '平面轮廓、名称与层数来自 OSM；高度按层数估算；立面为风格化表达。';

// type -> geometry builder in builders.js; label: 1 = always, 2 = medium zoom, 3 = close zoom
export const FEATURES = [
  // ---------------------------------------------------------------- academic hub
  {
    key: 'W1', osm: [1096048403], code: 'W1', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'W1 教学科研楼', en: 'Academic Building W1 (West Wing)',
    desc: '学术与科研中枢西侧四座翼楼中最南的一座。中枢由八座科研翼楼、椭圆形展馆与两条学术连廊组成（KPF），翼楼之间以遮阳连廊相连（BD+C）。',
    facts: ['智慧教室：W1-101、W1-102、W1-201、W1-202、W1-222 等（信息技术部通知）', '层数：6 层（OSM）'],
    src: ['osm', 'kpf', 'bdc', 'itd', 'chinanews'], approx: WING_APPROX,
  },
  {
    key: 'W2', osm: [1096048404], code: 'W2', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'W2 教学科研楼', en: 'Academic Building W2 (West Wing)',
    desc: '西侧翼楼。据实验室名录：2 层为教学空间（Teaching & Learning），3 层为智能服务机器人研究院（IISR）与先进增材制造实验室（AAM Lab），4 层为 Air Lab，6 层为 BEST Lab（与 W3 共用）。',
    facts: ['智慧教室：W2-101、W2-201、W2-202', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd', 'chinanews'], approx: WING_APPROX,
  },
  {
    key: 'W3', osm: [1098450398], code: 'W3', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'W3 教学科研楼', en: 'Academic Building W3 (West Wing)',
    desc: '西侧翼楼。先进材料学域办公室位于 W3-222；4 层有绿色电子材料实验室（GeM）与微系统异构集成与封装中心（CHIP）；6 层有量子科学与技术中心；W3 与 W4 之间设有首层高大空间实验室（High Bay）。',
    facts: ['W3-222：先进材料学域办公室（AMAT 页面）', 'W3–W4 首层 High Bay：跨海工程、先进混合制造实验室（实验室名录）'],
    src: ['osm', 'amat', 'labs', 'chinanews'], approx: WING_APPROX,
  },
  {
    key: 'W4', osm: [1098450397], code: 'W4', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'W4 教学科研楼', en: 'Academic Building W4 (West Wing)',
    desc: '西侧最北的翼楼，紧邻图书馆。图书馆 2 层设有东、西连廊入口；W4（及 E4）二层靠近连廊入口处设有图书馆自助储物柜。与 W3 共用首层高大空间实验室。',
    facts: ['智慧教室：W4-101、W4-102、W4-201、W4-202', '层数：6 层（OSM）'],
    src: ['osm', 'lib', 'labs', 'itd'], approx: WING_APPROX,
  },
  {
    key: 'E1', osm: [1098450389], code: 'E1', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'E1 教学科研楼', en: 'Academic Building E1 (East Wing)',
    desc: '学术与科研中枢东侧最南的翼楼，靠近大学活动中心。据实验室名录：3 层 AI+ Lab，4 层 DOIT，5 层大数据研究院（广州）（BDI）。首、二层有多间智慧教室。',
    facts: ['智慧教室：E1-101、E1-102、E1-122、E1-134、E1-147、E1-149、E1-150、E1-201、E1-202 等', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd', 'chinanews'], approx: WING_APPROX,
  },
  {
    key: 'E2', osm: [1096049211], code: 'E2', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'E2 教学科研楼', en: 'Academic Building E2 (East Wing)',
    desc: '东侧翼楼。据实验室名录：3 层为计算媒体与艺术实验室（CMA），5 层有 IIDA Lab、Triple i Institute、MC2，6 层为 ICAC-IoT。',
    facts: ['智慧教室：E2-228', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd'], approx: WING_APPROX,
  },
  {
    key: 'E3', osm: [1096049213], code: 'E3', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'E3 教学科研楼', en: 'Academic Building E3 (East Wing)',
    desc: '东侧翼楼。据实验室名录：1 层为地球与环境系统研究设施（EESRF）及高大空间实验室（High Bay），2 层为教学空间，3–4 层为生物研究实验室。',
    facts: ['智慧教室：E3-105、E3-201、E3-202', '层数：6 层（OSM）'],
    src: ['osm', 'labs', 'itd'], approx: WING_APPROX,
  },
  {
    key: 'E4', osm: [1096049212], code: 'E4', cat: 'academic', type: 'wing', levels: 6, height: 30, label: 1,
    zh: 'E4 教学科研楼', en: 'Academic Building E4 (East Wing)',
    desc: '东侧最北的翼楼，紧邻图书馆与中枢食堂。据实验室名录：1 层交通行为与安全实验室，2–3 层脑与智能研究院（BIRI），实验动物设施位于 1/4/5 层。二层靠近图书馆连廊入口处设有图书馆自助储物柜。',
    facts: ['智慧教室：E4-101、E4-102、E4-201、E4-202', '层数：6 层（OSM；OSM 的 20 m 高度值与层数不符，未采用）'],
    src: ['osm', 'labs', 'lib', 'itd'], approx: WING_APPROX,
  },
  { key: 'LW1', osm: [1098450395], cat: 'academic', type: 'link', height: 10, label: 0, list: false,
    zh: '西侧翼楼连廊（W1–W2）', en: 'West concourse link', desc: '翼楼内端之间的连接体（OSM 无名称）。KPF 称中枢有两条学术连廊（academic concourses）。', src: ['osm', 'kpf', 'bdc'], approx: '平面来自 OSM；高度（约 2 层）为估计。' },
  { key: 'LW2', osm: [1098450396], cat: 'academic', type: 'link', height: 10, label: 0, list: false,
    zh: '西侧翼楼连廊（W2–W3）', en: 'West concourse link', desc: '翼楼内端之间的连接体（OSM 无名称）。', src: ['osm', 'kpf'], approx: '平面来自 OSM；高度为估计。' },
  { key: 'LW3', osm: [1098450399], cat: 'academic', type: 'link', height: 10, label: 0, list: false,
    zh: '西侧翼楼连廊（W3–W4）', en: 'West concourse link', desc: '翼楼内端之间的连接体（OSM 无名称）。', src: ['osm', 'kpf'], approx: '平面来自 OSM；高度为估计。' },
  { key: 'LE1', osm: [1098450390], cat: 'academic', type: 'link', height: 10, label: 0, list: false,
    zh: '东侧翼楼连廊（E1–E2）', en: 'East concourse link', desc: '翼楼内端之间的连接体（OSM 无名称）。', src: ['osm', 'kpf'], approx: '平面来自 OSM；高度为估计。' },
  { key: 'LE2', osm: [1098450391], cat: 'academic', type: 'link', height: 10, label: 0, list: false,
    zh: '东侧翼楼连廊（E2–E3）', en: 'East concourse link', desc: '翼楼内端之间的连接体（OSM 无名称）。', src: ['osm', 'kpf'], approx: '平面来自 OSM；高度为估计。' },
  { key: 'LE3', osm: [1098450392], cat: 'academic', type: 'link', height: 10, label: 0, list: false,
    zh: '东侧翼楼连廊（E3–E4）', en: 'East concourse link', desc: '翼楼内端之间的连接体（OSM 无名称）。', src: ['osm', 'kpf'], approx: '平面来自 OSM；高度为估计。' },
  {
    key: 'HUB', osm: [14632285], code: '', cat: 'academic', type: 'podium', height: 9.5, label: 1,
    zh: '中枢演讲厅与公共平台', en: 'Central Hub · Lecture Halls',
    desc: 'OSM 将此建筑标注为“演讲厅 Lecture Halls”。KPF 介绍学术与科研中枢“位于校园中心”，由椭圆形展馆、两条学术连廊与八座科研翼楼组成，设有演讲厅（含 600 人报告厅）、创客空间、咖啡厅等；校内通知提及 Lecture Hall A、B、C。OSM 标注中枢食堂（香港科技大学（广州）食堂）与逸林港式茶餐厅位于此。屋面为绿化平台（参考 KPF 照片）。',
    facts: ['建筑面积（学术与科研中枢整体）：约 20.7 万 m²（KPF）', '中央水道从平台下方穿过（据 KPF 照片推断）'],
    src: ['osm', 'kpf', 'itd', 'kpf_photos'], approx: '平面轮廓（含两处内院）来自 OSM；高度约 2 层为估计；未表达室内与屋顶细部。',
  },
  {
    key: 'LIB', osm: [1098450394], code: 'C7', cat: 'academic', type: 'library', height: 26, label: 1,
    zh: '图书馆', en: 'Library',
    desc: '横跨中央水道、连接东西片区（官网封顶新闻）。KPF：建筑底部融入拱形，跨越水道，是中枢的视觉焦点；内有大型螺旋楼梯、中庭与天窗，建筑面积约 1 万 m²。官网称其为玻璃幕墙、绿化屋面。学生指南：开放空间位于 1F–4F，1F 西侧为主入口，2F 设东、西连廊入口，3F–4F 有 38 间研讨室；开放时间每日 08:00–23:00。',
    facts: ['OSM 编号 ref = C7', 'Arup 称其为 24 小时图书馆（以学校最新公布为准）', '2F 东、西连廊入口与 E4、W4 方向相通'],
    src: ['osm', 'hkgz_topping', 'kpf', 'lib', 'arup'], approx: '平面轮廓来自 OSM；高度约 26 m、拱门尺寸与位置为估计；中央水道穿过的位置为推断。',
  },

  // ---------------------------------------------------------------- admin & student life
  {
    key: 'ADMIN', osm: [1154868988], code: 'C1', cat: 'admin', type: 'admin', levels: 7, height: 25, label: 1,
    zh: '行政大楼', en: 'Administration Building',
    desc: '位于主入口礼仪广场（红鸟广场）东北侧的弧形建筑，环抱广场中央的红鸟日晷雕塑（官网：“半圆形建筑环绕中央的红色日晷雕塑”）。KPF：建筑面积约 1.66 万 m²，弧形设计，首层南段为访客中心，另一端为咖啡厅，顶部为校董会会议厅；立面采用竹子意象的纹理板材与玻璃窗。维基百科图片说明称其为“C-1 行政大楼”。',
    facts: ['层数 / 高度：7 层、约 25 m（OSM）'],
    src: ['osm', 'hkgz_topping', 'kpf', 'wiki_zh'], approx: '平面轮廓、层数与高度来自 OSM；立面竹意象板材为风格化表达。',
  },
  {
    key: 'UAC', osm: [1098450388], code: 'C2', cat: 'admin', type: 'uac', levels: 3, height: 15, label: 1,
    zh: '大学活动中心（C2）', en: 'University Activity Center (UAC)',
    desc: 'KPF：连接中央校区与住宿区“高街”，以绿化屋顶和流线形体为特征；中庭形成“室内街道”，包含校园公共空间、多功能礼堂和学生服务；立面瓷砖与细长玻璃窗模仿竹子的色彩与形态；建筑面积约 9,000 m²。学生指南：C2-206~211 为音乐室（24 小时开放）。',
    facts: ['OSM 名称：C2 活动中心，3 层', '证件照自助机位于 C2 一层（学生指南）'],
    src: ['osm', 'kpf_uac', 'facilities', 'campusmap'], approx: '平面轮廓与层数来自 OSM；坡形绿化屋顶与高度为依据 KPF 描述的示意。',
  },
  {
    key: 'CLINIC', osm: [1526136009], code: '', cat: 'admin', type: 'small', height: 8, label: 2,
    zh: '门诊部', en: 'Clinic',
    desc: 'OSM 在此建筑内标注“门诊部”。KPF 介绍高街配有医疗诊所（medical clinic）。',
    src: ['osm', 'kpf'], approx: '平面来自 OSM；名称依据 OSM 点位；高度（约 2 层）为估计。',
  },

  // ---------------------------------------------------------------- residences (High Street)
  { key: 'D1A', osm: [1098450403], code: '1A', cat: 'residence', type: 'dorm', levels: 8, label: 2,
    zh: '宿舍 1A 栋', en: 'Residence Block 1A',
    desc: '东南片区“高街”宿舍区最西北的一栋，靠近门诊部。学生指南：1 层设银行网点（ATM 24 小时）；OSM 亦在此标注工商银行 ATM。',
    facts: ['层数：8 层（OSM）'], src: ['osm', 'facilities', 'kpf'], approx: DORM_APPROX },
  { key: 'D1B', osm: [1526136018], code: '1B', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 1B 栋', en: 'Residence Block 1B',
    desc: '由 14 层塔楼与 6 层裙楼组成（OSM building:part）。KPF：高街住宅为 5–17 层，各楼围合庭院、底层架空有顶。',
    facts: ['塔楼 14 层、裙楼 6 层（OSM）'], src: ['osm', 'kpf'], approx: DORM_APPROX },
  { key: 'D2A', osm: [1098450437], code: '2A', cat: 'residence', type: 'dorm', levels: 8, label: 2,
    zh: '宿舍 2A 栋', en: 'Residence Block 2A',
    desc: '高街宿舍区西端，临近笃学路 2 号门。', facts: ['层数：8 层（OSM）'], src: ['osm'], approx: DORM_APPROX },
  { key: 'D2B', osm: [1098450438], code: '2B', cat: 'residence', type: 'dorm', levels: 15, label: 2,
    zh: '宿舍 2B 栋', en: 'Residence Block 2B',
    desc: '15 层，是校内较高的建筑之一。学生指南：1 层有“校园优选”商店。',
    facts: ['层数：15 层；OSM 高度约 58 m'], src: ['osm', 'facilities'], approx: DORM_APPROX },
  { key: 'D3', osm: [1526136017], code: '3', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 3 栋', en: 'Residence Block 3',
    desc: '由 14 层塔楼与 6 层裙楼等部分组成（OSM building:part），位于体育馆西南侧。',
    facts: ['塔楼 14 层、裙楼 6 层（OSM）'], src: ['osm'], approx: DORM_APPROX },
  { key: 'D4A', osm: [1098450439], code: '4A', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 4A 栋', en: 'Residence Block 4A',
    desc: '学生指南：1 层有理发店。', facts: ['层数：13 层（OSM）'], src: ['osm', 'facilities'], approx: DORM_APPROX },
  { key: 'D4B', osm: [1098450440], code: '4B', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 4B 栋', en: 'Residence Block 4B', desc: '高街宿舍区南排。', facts: ['层数：13 层（OSM）'], src: ['osm'], approx: DORM_APPROX },
  { key: 'D5A', osm: [1098450434], code: '5A', cat: 'residence', type: 'dorm', levels: 6, label: 2,
    zh: '宿舍 5A 栋', en: 'Residence Block 5A', desc: 'OSM 未提供层数。',
    facts: ['层数未知，模型暂按 6 层表示'], src: ['osm'], approx: '平面轮廓与名称来自 OSM；层数与高度为估计。' },
  { key: 'D5B', osm: [1098450435], code: '5B', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 5B 栋', en: 'Residence Block 5B', desc: '高街宿舍区东北部，邻近体育馆。', facts: ['层数：13 层（OSM）'], src: ['osm'], approx: DORM_APPROX },
  { key: 'D5C', osm: [1098450436], code: '5C', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 5C 栋', en: 'Residence Block 5C',
    desc: '先进材料学域页面将 5C、6C 列为访客公寓（guest houses）。', facts: ['层数：13 层（OSM）'], src: ['osm', 'amat'], approx: DORM_APPROX },
  { key: 'D6A', osm: [1098450441], code: '6A', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 6A 栋', en: 'Residence Block 6A',
    desc: '学生指南：1 层有屈臣氏水店与菜鸟驿站。', facts: ['层数：13 层（OSM）'], src: ['osm', 'facilities'], approx: DORM_APPROX },
  { key: 'D6B', osm: [1098450442], code: '6B', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 6B 栋', en: 'Residence Block 6B', desc: '高街宿舍区南端。', facts: ['层数：13 层（OSM）'], src: ['osm'], approx: DORM_APPROX },
  { key: 'D6C', osm: [1098450443], code: '6C', cat: 'residence', type: 'dorm', levels: 13, label: 2,
    zh: '宿舍 6C 栋', en: 'Residence Block 6C',
    desc: '学生指南：1 层有华润万家超市。先进材料学域页面将 5C、6C 列为访客公寓。', facts: ['层数：13 层（OSM）'], src: ['osm', 'facilities', 'amat'], approx: DORM_APPROX },
  { key: 'DX1', osm: [1098450407], code: '', cat: 'residence', type: 'dorm', levels: 13, label: 3,
    zh: '宿舍区建筑（名称未知）', en: 'Residential building (unnamed)', desc: 'OSM 标注为 13 层建筑，但未提供名称。', src: ['osm'], approx: DORM_APPROX },
  { key: 'DX2', osm: [1526136008], code: '', cat: 'residence', type: 'small', height: 8, label: 0,
    zh: '宿舍区配套用房（名称未知）', en: 'Amenity building (unnamed)', desc: 'OSM 中无名称与层数的低层建筑。', src: ['osm'], approx: '平面来自 OSM；高度为估计。' },
  { key: 'DX3', osm: [1526136016], code: '', cat: 'residence', type: 'small', height: 8, label: 0,
    zh: '宿舍区配套用房（名称未知）', en: 'Amenity building (unnamed)', desc: 'OSM 中无名称与层数的低层建筑。', src: ['osm'], approx: '平面来自 OSM；高度为估计。' },

  // ---------------------------------------------------------------- faculty housing (north)
  ...[1098450450, 1098450451, 1098450456, 1098450452, 1098450455, 1098450454, 1098450453].map((id, i) => ({
    key: `FAC${i + 1}`, osm: [id], code: '', cat: 'faculty', type: 'faculty', levels: 13, label: i === 0 ? 2 : 3,
    zh: `教职工宿舍（${i + 1}）`, en: `Faculty Housing (${i + 1})`,
    desc: '北片区教职工住宅（官网“North Residential Area”；KPF“North Faculty Housing”，其有机布局呼应弯曲的河涌）。OSM 名称为“教职工宿舍”，13 层。',
    src: ['osm', 'hkgz_design', 'hkgz_topping', 'kpf'], approx: FAC_APPROX,
  })),
  { key: 'FACA1', osm: [1098450458], code: '', cat: 'faculty', type: 'small', height: 9, label: 3,
    zh: '北区配套用房（1）', en: 'North housing amenity (1)', desc: 'OSM 标注为 2 层建筑，无名称。官网图库提及“North Housing Amenities”（北区住宅配套），对应关系为推测。',
    src: ['osm', 'hkgz_design'], approx: '平面与层数来自 OSM；功能为推测。' },
  { key: 'FACA2', osm: [1098450457], code: '', cat: 'faculty', type: 'small', height: 9, label: 3,
    zh: '北区配套用房（2）', en: 'North housing amenity (2)', desc: 'OSM 标注为 2 层建筑，无名称。功能为推测。',
    src: ['osm', 'hkgz_design'], approx: '平面与层数来自 OSM；功能为推测。' },

  // ---------------------------------------------------------------- sports
  {
    key: 'GYM', osm: [1098450410], code: '', cat: 'sports', type: 'gym', height: 15.85, label: 1,
    zh: '体育馆', en: 'Gymnasium · Sports Hall',
    desc: '官网：室内场馆建筑面积 14,953.67 m²，地上 1 层（局部夹层），建筑高度 15.85 m；包括恒温游泳馆（50 m × 21 m、8 泳道、南侧 328 座）、综合馆（篮球/羽毛球/排球，360 座电动伸缩看台，可改为约 1,400 座会场）、乒乓球室、4 片壁球场、健身房与多功能厅、攀岩墙。KPF：体育馆绿化屋顶设座位、活动草坪与跑道。',
    facts: ['开放时间：07:00–22:00（学生指南）', '泳池水深 1.4–2 m，西浅东深'],
    src: ['osm', 'hkgz_sports', 'kpf', 'facilities'], approx: '平面轮廓来自 OSM；高度来自官网；屋面绿化与跑道为依据 KPF 描述的示意。',
  },
  {
    key: 'STAND', osm: [1098450459], code: '', cat: 'sports', type: 'grandstand', height: 9, label: 2,
    zh: '田径场看台', en: 'Stadium Grandstand',
    desc: '位于田径场西侧。官网：室外看台 768 座，看台下设急救室、储藏室、卫生间与淋浴间；西直道下方设 10 条 110 m 室内直道。KPF：带遮阳的约 800 座看台，可眺望河涌。',
    src: ['osm', 'hkgz_sports', 'kpf'], approx: '平面来自 OSM；阶梯座席与遮阳棚造型为示意。',
  },
  {
    key: 'TRACK', area: 19105528, areas: [1384828045], cat: 'sports', type: 'area', label: 1,
    zh: '田径场与足球场', en: 'Athletics Track & Football Pitch',
    desc: '官网：标准 400 m 田径场（弯道半径 36.5 m、直道 84.39 m），内设 105 m × 68 m 国际标准人造草足球场；跳高区位于南侧半圆。',
    src: ['osm', 'hkgz_sports'], approx: '位置与轮廓来自 OSM；跑道分道线为示意。',
  },
  {
    key: 'TENNIS', areas: [1154868975, 1154868976, 1154868977], cat: 'sports', type: 'area', label: 2,
    zh: '网球场（看台西侧）', en: 'Tennis Courts',
    desc: '官网：看台西侧有 3 片标准网球场。', src: ['osm', 'hkgz_sports'], approx: '位置来自 OSM。',
  },
  {
    key: 'COURTS', areaSport: true, cat: 'sports', type: 'area', label: 2,
    zh: '室外球场群', en: 'Outdoor Courts',
    desc: 'OSM 在体育馆西北侧绿地中标注了多片网球、篮球与羽毛球场（较新标注）。官网（2022 年资料）仅列出看台西侧 3 片网球场及北区 1 片篮球场；学生指南列出网球、篮球、匹克球等场地可在“科大GO”预约。',
    src: ['osm', 'hkgz_sports', 'facilities'], approx: '依据 OSM 较新标注，未经官方资料逐一核实。',
  },
  {
    key: 'BBALL_N', areas: [1384828044], cat: 'sports', type: 'area', label: 3,
    zh: '北区篮球场', en: 'North Basketball Court',
    desc: '官网：北区有 1 片标准室外篮球场。', src: ['osm', 'hkgz_sports'], approx: '位置来自 OSM。',
  },

  // ---------------------------------------------------------------- utilities
  { key: 'ENERGY', osm: [1098962789], code: '', cat: 'utility', type: 'utility', height: 16, label: 2,
    zh: '能源中心', en: 'Energy Center',
    desc: 'Arup：能源中心包括区域供冷系统与分散式热水系统，并回收数据中心余热；KPF：能源站抬高建造，可抵御 200 年一遇洪水。官网图库亦有“Energy Center and Utilities Buildings”。',
    src: ['osm', 'arup', 'kpf', 'hkgz_design'], approx: '平面与名称来自 OSM；高度为估计。' },
  { key: 'DATA', osm: [1098962787], code: '', cat: 'utility', type: 'utility', height: 18, label: 2,
    zh: '数据中心 · 智算中心', en: 'Data Center · Intelligent Computing Center',
    desc: 'OSM 名称“数据中心 智算中心”。Arup 提及校园的能源与数据中心，数据中心余热回收用于热水系统。',
    src: ['osm', 'arup'], approx: '平面与名称来自 OSM；高度为估计。' },
  { key: 'FIRE', osm: [1098962788], code: '', cat: 'utility', type: 'utility', height: 12, label: 2,
    zh: '消防中心', en: 'Fire Service Center', desc: 'OSM 名称“消防中心”。', src: ['osm'], approx: '平面与名称来自 OSM；高度为估计。' },

  // ---------------------------------------------------------------- landmarks & water
  {
    key: 'REDBIRD', poi: 10062712727, cat: 'landmark', type: 'redbird', label: 1,
    zh: '红鸟广场 · 红鸟日晷雕塑', en: 'Red Bird Plaza · Red Bird Sundial',
    desc: '主入口礼仪广场（OSM：红鸟广场），中央为红色日晷雕塑（官网：“半圆形建筑环绕中央的红色日晷雕塑”；KPF 称之为 firebird sculpture；OSM 标注“红鸟 Red Bird”）。广场东北侧为弧形的行政大楼，西南方向通往 1 号门（主入口）。',
    src: ['osm', 'hkgz_topping', 'kpf'], approx: '广场与雕塑位置来自 OSM；雕塑模型为抽象示意，并非原作造型。',
  },
  {
    key: 'CANAL', custom: 'centralCanal', cat: 'landmark', type: 'water', label: 1,
    zh: '中央水道', en: 'Central Canal',
    desc: '官网：图书馆横跨中央水道，连接东、西片区；KPF：校园由三条既有河涌贯穿。北段水道见于 OSM；穿过图书馆与中枢平台的南段依据 KPF 照片与总图推断。',
    src: ['hkgz_topping', 'kpf', 'osm', 'kpf_photos'], approx: '走向、宽度与南端水池形状均为推断/示意（OSM 未完整测绘）。',
  },
  { key: 'SILONG', waterway: '四龙涌', cat: 'landmark', type: 'water', label: 2,
    zh: '四龙涌', en: 'Silong Chong (east canal)',
    desc: '沿校园东侧与北侧蜿蜒的河涌（OSM 名称）。KPF：沿河设有步行、骑行与跑步环线，北区住宅布局呼应弯曲的河涌。',
    src: ['osm', 'kpf'], approx: '走向与水面轮廓来自 OSM。' },
  { key: 'ZHANTIAN', waterway: '占田涌', cat: 'landmark', type: 'water', label: 2,
    zh: '占田涌', en: 'Zhantian Chong (west canal)', desc: '沿校园西侧的河涌（OSM 名称）。', src: ['osm'], approx: '走向与水面轮廓来自 OSM。' },
  { key: 'SHAWAN', waterway: '沙湾水道', cat: 'landmark', type: 'water', label: 2,
    zh: '沙湾水道', en: 'Shawan Waterway',
    desc: '校园北侧的珠江三角洲航道（维基百科：校园毗邻沙湾水道）。', src: ['osm', 'wiki_zh'], approx: '水面轮廓来自 OSM（已裁剪）。' },

  // ---------------------------------------------------------------- gates (OSM entrance refs)
  { key: 'G1', gate: '1', cat: 'gate', type: 'gate', label: 2, zh: '1 号门（主入口）', en: 'Gate 1 · Main Entrance',
    desc: 'OSM 标注为主入口（entrance=main），位于校园西南侧，通往红鸟广场与行政大楼。官网图库有“Main Entrance”。', src: ['osm', 'hkgz_design'], approx: '位置与编号来自 OSM。' },
  { key: 'G2', gate: '2', cat: 'gate', type: 'gate', label: 2, zh: '2 号门', en: 'Gate 2',
    desc: '位于笃学路一侧、宿舍 2A 栋附近，OSM 标注为 entrance=main。', src: ['osm'], approx: '位置与编号来自 OSM。' },
  { key: 'G3', gate: '3', cat: 'gate', type: 'gate', label: 2, zh: '3 号门', en: 'Gate 3',
    desc: '位于笃学路一侧，邻近“香港科技大学(广州)”公交站。', src: ['osm', 'campusmap'], approx: '位置与编号来自 OSM。' },
  { key: 'G4', gate: '4', cat: 'gate', type: 'gate', label: 3, zh: '4 号门（车辆道闸）', en: 'Gate 4 (vehicle barrier)',
    desc: 'OSM 标注为道闸（lift_gate），附近有地下停车场入口。', src: ['osm'], approx: '位置与编号来自 OSM。' },
  { key: 'G5', gate: '5', cat: 'gate', type: 'gate', label: 3, zh: '5 号门', en: 'Gate 5',
    desc: '位于校园东侧，经桥梁跨越四龙涌，通往庆盛大道方向。', src: ['osm'], approx: '位置与编号来自 OSM。' },
  { key: 'G6', gate: '6', cat: 'gate', type: 'gate', label: 3, zh: '6 号门（车辆道闸）', en: 'Gate 6 (vehicle barrier)',
    desc: '位于校园东北侧，OSM 标注为道闸（lift_gate）。', src: ['osm'], approx: '位置与编号来自 OSM。' },
  { key: 'G7', gate: '7', cat: 'gate', type: 'gate', label: 3, zh: '7 号门', en: 'Gate 7',
    desc: '位于校园西北侧内一路西端，跨越占田涌。', src: ['osm'], approx: '位置与编号来自 OSM。' },

  // ---------------------------------------------------------------- transport
  { key: 'METRO', poi: 5596100444, cat: 'transport', type: 'metro', label: 1,
    zh: '地铁 4 号线 · 东涌站', en: 'Dongchong Station · Metro Line 4',
    desc: '位于校园西南侧的高架地铁站（OSM：4 号线为高架，layer 2）。学生指南与维基百科均提及校园毗邻地铁东涌站。',
    src: ['osm', 'campusmap', 'wiki_zh'], approx: '车站与线路位置来自 OSM；高架结构造型为示意。' },
  { key: 'BUS', poi: 10775863234, cat: 'transport', type: 'bus', label: 2,
    zh: '公交站 · 香港科技大学(广州)', en: 'Bus Stop · HKUST(GZ)',
    desc: '位于笃学路（校园南侧）的公交站，OSM 记录南沙 22 路等线路经停。', src: ['osm', 'campusmap'], approx: '位置来自 OSM。' },
];

export const CAMPUS_FACTS = [
  ['校园面积', '约 1.1 km²（官网 About、Arup）；维基百科：111.27 公顷，其中一期 47.73 公顷'],
  ['一期建筑面积', '约 63.6 万 m²（中新网，2021 年估算）；维基百科：63.36 万 m²'],
  ['开学', '2022 年 9 月 1 日正式开学（官网）'],
  ['规划设计', 'KPF（总体规划与建筑设计）；华南理工大学建筑设计研究院；Arup（工程设计）；James Corner Field Operations（景观）（BD+C）'],
  ['片区', '中央、东、西、北、东南、东北六个片区（官网封顶新闻）'],
  ['地址', '广州市南沙区笃学路 1 号（官网 / OSM）'],
];
