export const sources = {
  CN: [
    "https://www.caac.gov.cn/",
    "https://www.travelchina.org.cn/en/channel/get-inspired",
  ],
  JP: [
    "https://www.mlit.go.jp/english/civil_aviation/jmap.html",
    "https://www.japan.travel/en/destinations/",
  ],
  TH: [
    "https://www.airportthai.co.th/en/homeen/",
    "https://www.tourismthailand.org/Destinations",
  ],
  LA: [
    "https://www.immigration.gov.la/en/checkpoint",
    "https://www.tourismlaos.org/before-you-go/",
  ],
  VN: ["https://acv.vn/en", "https://vietnam.travel/place-to-go"],
  KH: ["https://www.techoairport.com.kh/", "https://www.tourismcambodia.org/"],
};
export const airportLinks = {
  KTI: "https://www.techoairport.com.kh/",
  SAI: "https://www.sai-airport.com/",
  KOS: "https://kos.cambodia-airports.aero/",
  BKK: "https://suvarnabhumi.airportthai.co.th/",
  DMK: "https://donmueang.airportthai.co.th/",
  HKT: "https://phuket.airportthai.co.th/",
  CNX: "https://chiangmai.airportthai.co.th/",
  HND: "https://tokyo-haneda.com/en/",
  NRT: "https://www.narita-airport.jp/en/",
  KIX: "https://www.kansai-airport.or.jp/en/",
  PEK: "https://www.bcia.com.cn/",
  PVG: "https://www.shanghaiairport.com/",
  SHA: "https://www.shanghaiairport.com/",
  VTE: "https://www.immigration.gov.la/en/checkpoints/detail/wattay-international-airport",
  PKZ: "https://www.immigration.gov.la/en/checkpoints/detail/pakse-international-airport",
  HAN: "https://noibaiairport.vn/",
  SGN: "https://acv.vn/en/sgn",
  DAD: "https://danangairport.vn/en/airport-guide-terminal-1",
};
export const airportUrl = (port) =>
  airportLinks[port.code] || sources[port.country][0];
const lao = "https://laoevisa.gov.la/port-entry",
  vn =
    "https://en.baochinhphu.vn/viet-nam-expands-list-of-ports-for-e-visa-111251203153134777.htm",
  roads =
    "https://moc.gov.vn/Images/FileVanBan/BXD_22-VBHN-BXD_19122025_Phuluc%281%29.pdf#page=24";
export const borders = [
  [
    "TH",
    "LA",
    [
      "Nong Khai – Vientiane (I)",
      "Mukdahan – Savannakhet (II)",
      "Nakhon Phanom – Thakhek (III)",
      "Chiang Khong – Houayxay (IV)",
      "Bueng Kan – Bolikhamxay (V)",
      "Chong Mek – Vang Tao",
      "Nong Khai – Khamsavath (rail)",
    ],
    [
      lao,
      "https://www.thailand.go.th/useful-information-detail/fifth-thailao-friendship-bridge-opens-boosting-regional-trade-logistics-and-cross-border-tourism",
    ],
  ],
  [
    "LA",
    "VN",
    [
      "Densavan – Lao Bảo",
      "Nam Kan – Nậm Cắn",
      "Phou Keua – Bờ Y",
      "Nam Phao – Cầu Treo",
      "Na Phao – Cha Lo",
      "Pang Hok – Tây Trang",
      "Nam Soy – Na Mèo",
    ],
    [roads, vn, lao],
  ],
  ["CN", "LA", ["Mohan – Boten (road)", "Mohan – Boten (rail)"], [lao]],
  [
    "CN",
    "VN",
    ["Hekou – Lào Cai", "Dongxing – Móng Cái", "Youyi Guan – Hữu Nghị"],
    [vn],
  ],
  [
    "KH",
    "VN",
    [
      "Bavet – Mộc Bài",
      "Prek Chak – Hà Tiên",
      "Phnom Den – Tịnh Biên",
      "Trapeang Phlong – Xa Mát",
      "Trapeang Sre – Hoa Lư",
      "O Yadav – Lệ Thanh",
      "Dak Dam – Bu Prang",
    ],
    [roads, vn],
  ],
  [
    "KH",
    "LA",
    ["Trapeang Kriel – Nong Nok Khiene"],
    [lao, "https://www.immigration.gov.la/en/checkpoint"],
  ],
  [
    "CN",
    "HK",
    ["West Kowloon – Shenzhen (rail)", "Lo Wu – Luohu"],
    ["https://www.immd.gov.hk/eng/services/visas/visit_transit.html"],
  ],
  ["TH", "KH", [], ["https://www.gov.uk/foreign-travel-advice/cambodia"]],
];
