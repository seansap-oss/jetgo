import { directory } from "./directory.mjs";
export const curated = {
  Tianjin: ["Five Great Avenues", "Ancient Culture Street", "Haihe river walk"],
  Shijiazhuang: ["Hebei Museum", "Chang’an Park", "Zhengding historic town"],
  Taiyuan: ["Shanxi Museum", "Jinci Temple", "Fen River Park"],
  Hohhot: ["Inner Mongolia Museum", "Dazhao Temple", "Saishang Old Street"],
  Shenyang: ["Shenyang Imperial Palace", "Zhongjie Street", "Beiling Park"],
  Changchun: [
    "Jingyuetan National Forest Park",
    "South Lake Park",
    "Changchun Sculpture Park",
  ],
  Harbin: ["Central Street", "Saint Sophia Cathedral", "Sun Island"],
  Hefei: ["Lord Bao Park", "Xiaoyaojin Park", "Anhui Museum"],
  Fuzhou: ["Three Lanes and Seven Alleys", "West Lake Park", "Yushan Hill"],
  Nanchang: [
    "Pavilion of Prince Teng",
    "Bayi Square",
    "Jiangxi Provincial Museum",
  ],
  Jinan: ["Baotu Spring", "Daming Lake", "Furong Street"],
  Zhengzhou: ["Henan Museum", "Erqi Square", "People’s Park"],
  Wuhan: ["Yellow Crane Tower", "East Lake", "Hubei Provincial Museum"],
  Changsha: ["Orange Isle", "Yuelu Academy", "Hunan Museum"],
  Nanning: ["Qingxiu Mountain", "Nanhu Park", "Three Streets and Two Lanes"],
  Haikou: ["Qilou Old Street", "Hainan Museum", "Evergreen Park"],
  Guiyang: [
    "Qianling Mountain Park",
    "Jiaxiu Pavilion",
    "Qingyan Ancient Town",
  ],
  Lhasa: ["Barkhor Street", "Potala Palace", "Norbulingka"],
  Lanzhou: [
    "Zhongshan Bridge",
    "Gansu Provincial Museum",
    "White Pagoda Mountain",
  ],
  Xining: ["Qinghai Provincial Museum", "Dongguan Mosque", "People’s Park"],
  Yinchuan: ["Ningxia Museum", "Haibao Pagoda", "Zhongshan Park"],
  Urumqi: [
    "Xinjiang Regional Museum",
    "Hongshan Park",
    "International Grand Bazaar",
  ],
  Xiamen: ["Gulangyu Island", "Shapowei", "Zhongshan Road"],
  Qingdao: ["Zhanqiao Pier", "Badaguan", "May Fourth Square"],
  Sanya: ["Dadonghai Beach", "Luhuitou Park", "Yalong Bay"],
  Lijiang: ["Old Town of Lijiang", "Black Dragon Pool", "Shuhe Ancient Town"],
  Dali: ["Dali Old Town", "Three Pagodas", "Erhai Lake"],
  Zhangjiajie: ["Wulingyuan Scenic Area", "Tianmen Mountain", "Baofeng Lake"],
  Huangshan: ["Tunxi Old Street", "Huangshan Scenic Area", "Hongcun Village"],
  Ningbo: ["Tianyi Pavilion", "Old Bund", "Ningbo Museum"],
  Wuxi: ["Nanchang Street", "Yuantouzhu", "Huishan Ancient Town"],
  Zhuhai: ["Lovers’ Road", "Jingshan Park", "Zhuhai Museum"],
  Foshan: ["Foshan Ancestral Temple", "Lingnan Tiandi", "Liang Garden"],
  Luoyang: ["Longmen Grottoes", "White Horse Temple", "Luoyang Museum"],
  Dalian: ["Xinghai Square", "Binhai Road", "Zhongshan Square"],
  Quanzhou: ["Kaiyuan Temple", "West Street", "Qingjing Mosque"],
  Kaifeng: ["Iron Pagoda", "Dragon Pavilion", "Kaifeng Museum"],
  Datong: ["Yungang Grottoes", "Huayan Temple", "Datong City Wall"],
  Jiuquan: ["Jiuquan Park", "Jiuquan Museum", "Bell and Drum Tower"],
  Kashgar: ["Kashgar Old City", "Id Kah Mosque", "Gaotai Ancient Homes"],
};
export const cityNames = directory.map(([name]) => name);
export const directoryStops = Object.fromEntries(
  directory.map(([city]) => [
    city,
    curated[city] || [
      "Local museum",
      "City park",
      "Historic streets",
      "Local market",
      "Cultural center",
      "Scenic walk",
    ],
  ]),
);
export const districts = ["jingan", "huangpu", "pudong"];
export const cityOf = (area) =>
  districts.includes(area) || area === "shanghai" ? "Shanghai" : area;
export const regions = [...new Set(directory.map((d) => d[2]))].sort();
export const info = Object.fromEntries(
  directory.map(([name, zh, region]) => [name, { zh, region }]),
);
export const areaLabels = {
  jingan: "Jing’an · Shanghai",
  huangpu: "Huangpu · Shanghai",
  pudong: "Pudong · Shanghai",
  ...Object.fromEntries(
    directory.map(([name, zh]) => [name, name + " · " + zh]),
  ),
};
export const hasHighlights = (city) =>
  !!curated[city] ||
  [
    "Beijing",
    "Shanghai",
    "Xi’an",
    "Chengdu",
    "Guangzhou",
    "Hangzhou",
    "Shenzhen",
    "Chongqing",
    "Guilin",
    "Suzhou",
    "Nanjing",
    "Kunming",
  ].includes(city);
