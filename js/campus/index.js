// Build order of the campus. Every stage is a function that receives the Campus object (campus.js).
import { buildGround } from './ground.js';
import { buildWater } from './water.js';
import { buildSite } from './site.js';
import { buildWorks } from './works.js';
import { buildYards } from './yards.js';
import { buildWings } from './wings.js';
import { buildHighBay } from './highbay.js';
import { buildLobby } from './lobby.js';
import { buildCorridor } from './corridor.js';
import { buildIADC } from './iadc.js';
import { buildLink } from './link.js';
import { buildFoyer } from './foyer.js';
import { buildWestway } from './westway.js';
import { buildLabs } from './labs.js';
import { buildHub } from './hub.js';
import { buildInside } from './inside.js';
import { buildGarden } from './garden.js';
import { buildLibrary } from './library.js';
import { buildBridges } from './bridges.js';
import { buildAdmin } from './admin.js';
import { buildUAC } from './uac.js';
import { buildPlaza } from './plaza.js';
import { buildDorms } from './dorms.js';
import { buildStreet } from './street.js';
import { buildBoulevard } from './boulevard.js';
import { buildEast } from './east.js';
import { buildBend } from './bend.js';
import { buildWest } from './west.js';
import { buildPlay } from './play.js';
import { buildSports } from './sports.js';
import { buildFaculty } from './faculty.js';
import { buildServices } from './services.js';
import { buildSurroundings } from './surroundings.js';
import { buildProps } from './props.js';
import { buildTrees } from './trees.js';

export const STAGES = [
  ['铺装、草地与道路…', buildGround],
  ['河道与桥…', buildWater],
  ['园路与小品…', buildSite],
  ['周边工地…', buildWorks],
  ['教学科研楼…', buildWings],
  ['院子与车库坡道…', buildYards],
  ['嗨呗天地…', buildHighBay],
  ['门厅…', buildLobby],
  ['W1 走廊…', buildCorridor],
  ['智能自动驾驶技术中心…', buildIADC],
  ['W1 到 W2 的过道与材料实验室…', buildLink],
  ['W2 走廊与休息厅…', buildFoyer],
  ['嗨呗天地西侧的走廊…', buildWestway],
  ['W2 实验室走廊…', buildLabs],
  ['中心平台…', buildHub],
  ['室内…', buildInside],
  ['花园与水道…', buildGarden],
  ['图书馆…', buildLibrary],
  ['连廊…', buildBridges],
  ['行政楼…', buildAdmin],
  ['大学活动中心…', buildUAC],
  ['红鸟广场…', buildPlaza],
  ['学生宿舍…', buildDorms],
  ['内八路…', buildStreet],
  ['笃学路与校门…', buildBoulevard],
  ['内七路与内二路…', buildEast],
  ['滨河公园…', buildBend],
  ['西侧河岸…', buildWest],
  ['儿童活动场…', buildPlay],
  ['体育馆与运动场…', buildSports],
  ['教师公寓…', buildFaculty],
  ['配套楼…', buildServices],
  ['周边环境…', buildSurroundings],
  ['路灯、车辆与校门…', buildProps],
  ['树木与灌木…', buildTrees],
];
