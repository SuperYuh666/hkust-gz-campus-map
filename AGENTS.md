# 给 agent 的工作说明 · 港科广三维校园地图

这份说明给在这个仓库里工作的编程 agent 看（Claude Code 通过 `CLAUDE.md` 读到它，其他 agent 直接读）。用户在 macOS 和 Windows 两台电脑上开发；Windows 那台装了 CS2 和地图编辑器 Hammer，CS2 的导入、测试和发布只能在那边做。

## 项目

- 港科广（南沙）校园的静态 three.js 三维地图：`index.html` + `js/`，中文界面，没有构建步骤。各目录的作用见 `README.md` 的“文件结构”。
- 网站在 GitHub Pages 上，由 `main` 分支直接发布：<https://superyuh666.github.io/hkust-gz-campus-map/>。推到 `main` 一两分钟后就上线。仓库是 <https://github.com/SuperYuh666/hkust-gz-campus-map>。
- `cs2/` 是教学区的 CS2 白模：生成、浏览器预览、导出 Hammer 能导入的 FBX/OBJ。给人看的说明在 `cs2/README.md`。
- `tools/cs2/` 是无头浏览器里跑的导出和检查脚本。
- `docs/` 是 README 里的截图和动图，全部由 `node tools/media.mjs` 从地图渲染，不放照片。外观改动明显时才重出：一套约 15 MB，会一直留在仓库历史里；只出某几张就写上名字，例如 `node tools/media.mjs hall walk`。
- 两台电脑共用 GitHub 上的 `main`。

## 规矩

- **只有用户要求时才 commit 或 push。** 开工前先 `git pull`，免得和另一台电脑的改动冲突。push 到 `main` 就等于更新公开网站。
- 跟用户用中文说话。代码注释用英文，沿用现有风格。提交信息用英文：祈使句标题，下面列要点，参考 `git log`。
- **数据要诚实。**
  - 事实写进 `js/data/campus-info.js`，每条注明出处；建模上的推断写进该条的 `approx` 说明。
  - CS2 里为游戏设计的部分（没有平面图的室内、加的门、调过的高度），写进 `cs2/README.md` 的“哪些是实测，哪些是为游戏设计的”。
- **不要嵌入照片、卫星图或 3DGS 实景截图。** 几何和纹理全部程序生成。保留 OpenStreetMap 的 ODbL 署名。
- `js/data/campus-geo.js` 由 `tools/extract_osm.py` 生成，不要手改。
- 在 `js/` 里加、删或移动模块后，运行 `node tools/preload.mjs`，更新 `index.html` 里的预加载清单（漏了也能打开，只是慢一些）。
- 网页地图的形状和位置以 3DGS 实景模型为准，数据在 `js/data/*-plan.js`、`landscape.js` 等文件里，开头写着方法、单位和精度；可以直接改。改完要和实景从同一角度对照着看。
- `js/data/campus-info.js` 里的 `levels`、`height`、`type`、`osm` 会进入 CS2 白模，改了要重新导出；实景数出的层数写在 `floors`。
- **查资料时：**
  - archiposition.com、archello.com 和 Valve 开发者 Wiki（developer.valvesoftware.com）会拒绝自动抓取（403）。
  - 改用搜索结果摘要、Steam 社区指南、source2.wiki、gooood、reMIX 和学校官网。
- 不要打印或使用 git 远程地址里嵌的任何令牌。

## Windows 上的环境

- **Git for Windows**：Claude Code 用它的 Git Bash 跑命令。仓库里的 `.gitattributes` 已经让所有文本文件保持 LF。
- **Node.js（LTS）**：给 `tools/cs2` 用。第一次在 `tools/cs2` 里运行：
  - `npm install`
  - `npx playwright install chromium`
- **本地预览**：在仓库根目录运行 `py -m http.server 8000`，然后打开：
  - 地图：<http://localhost:8000/>
  - CS2 预览：<http://localhost:8000/cs2/>
- **CS2 和 Hammer**：
  - Steam 库里右键 CS2，打开“属性”→“DLC”，勾选 Counter-Strike 2 Workshop Tools。
  - 游戏装在 `…\steamapps\common\Counter-Strike Global Offensive\`。
  - addon 的源文件在 `content\csgo_addons\<addon>\`，编译结果在 `game\csgo_addons\<addon>\`。

## CS2 白模怎么生成

**代码**

| 文件 | 内容 |
|---|---|
| `cs2/js/teaching.js` | 布局和生成：实心翼楼、W1 和 LW1 的室内、游戏版嗨呗天地、连廊、地面和水道、地图边界、建议出生点 |
| `cs2/js/capture.js` | 从 `cs2/js/model/` 的 `CampusBuilder` 里取中心平台、图书馆、行政楼 |
| `cs2/js/model/` | 网页地图较早、较简单的一版校园模型，只给白模用；网页地图自己的模型在 `js/campus/` |
| `cs2/js/mesh.js` | 几何基础件：封闭实体，面朝外；`wall()` 是带门洞的墙 |
| `cs2/js/writers.js` | FBX 和 OBJ 写出；`HU` 是每米多少 Hammer 单位 |
| `cs2/js/app.js`、`cs2/index.html` | 预览、下载，以及给 `tools/cs2` 用的 `window.__cs2` 接口 |

**坐标**

- 地图坐标：米，x 朝东、y 朝北、z 朝上。
- W1 一带用嗨呗天地的局部坐标 (a, b)，见 `hallFrame()`：
  - a 横穿 W1，由北往南，北侧玻璃在 a ≈ -22；
  - b 沿 W1，b = 0 是嗨呗天地的后墙，往西为负；
  - `P(a, b)` 把局部坐标换成地图坐标，`H([x, y])` 反过来。
- 布局常量：
  - W1：`A`、`BAYS`、`CORE`、`W1_DOORS`、`LOBBY_W`、`WEST_LOBBY`
  - 嗨呗天地：`VOID`、`STAIR`、`BLEACH`、`HALL_DOORS` 等，和 `cs2/js/model/highbay.js` 一致（网页地图的 `js/campus/highbay.js` 是新的布局，两边不同）

**导出格式**

- 1 米 = 52.49 单位（1 英尺 = 16 单位，Valve 文档的建筑比例）。
- ASCII FBX 7.4，Y 轴朝上（和 Blender 默认导出一致），`UnitScaleFactor` 为 2.54。
- 每个网格一种材质，名字是 `部位__材质槽`。
- 输出是确定的：同一份代码导出的文件逐字节相同。

**改了生成代码以后**，在 `tools/cs2` 里依次运行：

1. `npm run export`：重新写出 `cs2/export/`。
2. `npm run walk`：沿玩家路线检查，必须显示 “all N routes walkable”。新开放的空间要在 `walktest.mjs` 里加路线。
3. `npm run fbx`：用 three.js 自带的 FBX 读取器读回导出文件，和 OBJ 对比。
4. `npm run shots -- hall plan1`：截图看效果，图存在 `tools/cs2/shots/`。

导出的文件跟代码一起提交（在用户要求提交的时候）。

**游戏几何的约定**

- 玩家 32 × 72 单位，约 0.61 × 1.37 米。能跨上的台阶最高 18 单位（0.34 米）。
- 楼梯是 28 级，每级 0.171 米。
- 门至少 1.6 米宽、2.7 米高。
- 家具别挡门，走廊别放东西。走路测试会查出这类问题。

## Hammer 里的进度和下一步

1. **比例测试还没做，这是第一件事。** 用 File → Import 导入 `cs2/export/scale_test.fbx`，检查：
   - `cube_64u` 是 64 × 64 × 64；
   - `pillar_72u_east` 高 72，竖着立在 +X（东）；
   - `arrow_north` 指向 +Y（北）；
   - `bar_256u_east` 沿 +X，长 256。

   不对就改 `cs2/js/writers.js`：
   - 大小差 2.54 倍：改 `UnitScaleFactor`（或 `HU`）；
   - 躺倒或转了方向：改坐标轴写法，`out3()` 和 GlobalSettings 里的 `UpAxis` / `FrontAxis`。

   改完重新导出、再测一次，然后把结果告诉用户。
2. 导入 `w1_highbay_area.fbx` 试走，再导入 `hkust_gz_teaching_area.fbx`。
3. 社区教程说导入时材质不会带过去。按网格名字里的材质槽整批换成 CS2 材质，对照表在 `cs2/README.md`。
   - `Boundary__playerclip` 换成 player clip 工具材质；
   - `Canal_water__water` 设成不挡人。
4. 摆实体：出生点（坐标表在 `cs2/README.md`）、`light_environment`、`env_sky`。然后编译、带 bot 试玩。
5. 上传创意工坊是公开发布，只在用户要求时做。说明里写明这是非官方还原、室内为设计，并署名“地图数据 © OpenStreetMap contributors（ODbL）”。

Hammer 的地图文件（`.vmap`）放在 addon 的 content 目录里，不在仓库中。要不要把它纳入版本管理（例如复制到 `cs2/hammer/`），先问用户。

**目前只做到白模。** 其余楼是实心的；中心平台、图书馆、行政楼进不去；屋顶花园上不去；还没有导航网格、雷达图和报点区域。玩法（休闲还是竞技）和下一步开放哪些空间，由用户决定，先问再做。

## 已知的坑

- 没有显卡的无头 Chromium 可能没有 WebGL。这时预览页会退回只生成模型，导出和走路测试照常能跑，截图不行。
- 网页地图的截图：把相机放到目标点下方后再调用 `controls.update()`，相机会被极角限制抬高。人视角的截图改用漫游：先 `walkAt`，再设 `walk.pos` / `yaw` / `pitch`，然后调用 `apply()`。
- Mac 那边的克隆里，GitHub 的远程名叫 `github`，它从自己的分支 `git push github HEAD:main`。Windows 上直接克隆的话，`origin` 就是 GitHub，用 `main` 分支即可。
