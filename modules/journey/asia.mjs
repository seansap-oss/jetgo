import destinations from "./destinations.json" with { type: "json" };
import { info } from "./china.mjs";
export const asiaGuides = {
  Japan: {
    code: "JP",
    name: "Japan",
    local: "日本",
    language: "Japanese",
    langCode: "ja-JP",
    currency: "JPY (¥)",
    photo: "/asia-japan.jpg",
    tagline: "Rail passes, temples, street food & seamless city arrivals.",
    entryUrl: "https://services.digital.go.jp/en/visit-japan-web/",
    entryLabel: "Visit Japan Web",
    railUrl: "https://www.japan.travel/en/plan/getting-around/jr/",
    railLabel: "Japan rail guide",
    arrival: [
      {
        name: "Landed",
        tip: "Follow arrivals signs and check the terminal map before leaving baggage claim.",
      },
      {
        name: "Immigration & Customs",
        tip: "Have your passport and Visit Japan Web QR codes ready for both immigration and customs lanes.",
      },
      {
        name: "Collect luggage",
        tip: "Keep your baggage claim tag handy. Takuhaibin luggage forwarding counters can send suitcases straight to your hotel.",
      },
      {
        name: "Get connected",
        tip: "Activate your travel eSIM before stepping out, or pick up a physical SIM/pocket Wi-Fi at the arrivals hall.",
      },
      {
        name: "IC card & cash",
        tip: "Load Suica, PASMO or ICOCA on Apple Wallet or grab a physical Welcome Suica card, plus some JPY notes from a 7-Eleven ATM.",
      },
      {
        name: "Reach your hotel",
        tip: "Check rail or bus departures at the airport. Show your destination in Japanese at the taxi stand.",
      },
    ],
    phrases: [
      {
        situation: "Polite",
        local: "すみません",
        roman: "Sumimasen",
        en: "Excuse me / sorry",
      },
      {
        situation: "Polite",
        local: "ありがとうございます",
        roman: "Arigatō gozaimasu",
        en: "Thank you very much",
      },
      {
        situation: "Arrival",
        local: "入国審査はどこですか？",
        roman: "Nyūkoku shinsa wa doko desu ka?",
        en: "Where is immigration?",
      },
      {
        situation: "Transport",
        local: "駅はどこですか？",
        roman: "Eki wa doko desu ka?",
        en: "Where is the train station?",
      },
      {
        situation: "Transport",
        local: "この住所までお願いします",
        roman: "Kono jūsho made onegai shimasu",
        en: "Please take me to this address",
      },
      {
        situation: "Food",
        local: "英語のメニューはありますか？",
        roman: "Eigo no menyū wa arimasu ka?",
        en: "Do you have an English menu?",
      },
      {
        situation: "Payment",
        local: "カードは使えますか？",
        roman: "Kādo wa tsukaemasu ka?",
        en: "Can I pay by card?",
      },
      {
        situation: "Help",
        local: "英語を話せますか？",
        roman: "Eigo o hanasemasu ka?",
        en: "Do you speak English?",
      },
    ],
  },
  Thailand: {
    code: "TH",
    name: "Thailand",
    local: "ประเทศไทย",
    language: "Thai",
    langCode: "th-TH",
    currency: "THB (฿)",
    photo: "/asia-thailand.jpg",
    tagline: "Temples, night markets, islands & warm hospitality.",
    entryUrl: "https://www.thaievisa.go.th/",
    entryLabel: "Thai e-Visa",
    railUrl: "https://www.dticket.railway.co.th/",
    railLabel: "State Railway",
    arrival: [
      {
        name: "Landed",
        tip: "Follow Immigration signs at Suvarnabhumi (BKK), Don Mueang (DMK), Phuket (HKT) or Chiang Mai (CNX).",
      },
      {
        name: "Immigration",
        tip: "Confirm your passport validity (6+ months), return ticket and hotel address before queuing.",
      },
      {
        name: "Collect luggage",
        tip: "Check the carousel screen; exit through the green lane if you have nothing to declare.",
      },
      {
        name: "Get connected",
        tip: "Activate an eSIM or buy a tourist SIM from AIS, True or dtac in the arrivals hall (bring your passport).",
      },
      {
        name: "THB cash & cards",
        tip: "ATMs are available in arrivals; carry small THB notes for markets, street food and local taxis.",
      },
      {
        name: "Reach your hotel",
        tip: "Check official taxi or shuttle signs. At BKK, compare the Airport Rail Link.",
      },
    ],
    phrases: [
      {
        situation: "Polite",
        local: "สวัสดีครับ / ค่ะ",
        roman: "Sawatdee khrap / kha",
        en: "Hello (polite)",
      },
      {
        situation: "Polite",
        local: "ขอบคุณครับ / ค่ะ",
        roman: "Khop khun khrap / kha",
        en: "Thank you",
      },
      {
        situation: "Food",
        local: "ขอแบบไม่เผ็ดนะครับ / คะ",
        roman: "Kho baep mai phet na khrap / kha",
        en: "Not spicy, please",
      },
      {
        situation: "Payment",
        local: "ชิ้นนี้ราคาเท่าไหร่?",
        roman: "Chin nee raakaa thao rai?",
        en: "How much is this?",
      },
      {
        situation: "Transport",
        local: "ไปที่โรงแรมนี้",
        roman: "Pai tee rong raem nee",
        en: "Please go to this hotel",
      },
      {
        situation: "Transport",
        local: "เปิดมิเตอร์ได้ไหม?",
        roman: "Poet meter dai mai?",
        en: "Can you turn on the meter?",
      },
      {
        situation: "Arrival",
        local: "ห้องน้ำอยู่ที่ไหน?",
        roman: "Hong nam yoo tee nai?",
        en: "Where is the restroom?",
      },
      {
        situation: "Payment",
        local: "เก็บเงินด้วยครับ / ค่ะ",
        roman: "Kep ngoen duay khrap / kha",
        en: "The bill, please",
      },
    ],
  },
  Vietnam: {
    code: "VN",
    name: "Vietnam",
    local: "Việt Nam",
    language: "Vietnamese",
    langCode: "vi-VN",
    currency: "VND (₫)",
    photo: "/asia-vietnam.jpg",
    tagline: "Lantern-lit towns, coffee culture & coastal rail journeys.",
    entryUrl: "https://evisa.gov.vn/",
    entryLabel: "Vietnam e-Visa",
    railUrl: "https://dsvn.vn/",
    railLabel: "Vietnam Railways",
    arrival: [
      {
        name: "Landed",
        tip: "Head straight to Immigration at Noi Bai (HAN), Tan Son Nhat (SGN) or Da Nang (DAD).",
      },
      {
        name: "Immigration & e-Visa",
        tip: "Keep a printed copy of your Vietnam e-Visa letter alongside your passport for fast verification.",
      },
      {
        name: "Collect luggage",
        tip: "Hold onto your checked-bag sticker until you clear the exit door.",
      },
      {
        name: "Get connected",
        tip: "Use a Vietnam eSIM or buy a Viettel/Vinaphone SIM inside the terminal before leaving.",
      },
      {
        name: "VND cash & cards",
        tip: "Small cafés and street stalls prefer VND cash; watch the zeros on 20,000 vs. 500,000 notes.",
      },
      {
        name: "Reach your hotel",
        tip: "Book Grab in-app or use official Mai Linh / Vinasun taxi counters at the curb to avoid unofficial touts.",
      },
    ],
    phrases: [
      {
        situation: "Polite",
        local: "Xin chào",
        roman: "Sin chow",
        en: "Hello",
      },
      {
        situation: "Polite",
        local: "Cảm ơn",
        roman: "Gahm uhn",
        en: "Thank you",
      },
      {
        situation: "Payment",
        local: "Bao nhiêu tiền?",
        roman: "Bow nyew tee-en?",
        en: "How much is this?",
      },
      {
        situation: "Food",
        local: "Không cay, làm ơn",
        roman: "Khong gai, lahm uhn",
        en: "Not spicy, please",
      },
      {
        situation: "Food",
        local: "Cho tôi một cà phê sữa đá",
        roman: "Cho toy moht cah-feh soo-ah dah",
        en: "One iced milk coffee, please",
      },
      {
        situation: "Transport",
        local: "Cho tôi đến địa chỉ này",
        roman: "Cho toy den dee-ah chee nay",
        en: "Take me to this address",
      },
      {
        situation: "Arrival",
        local: "Nhà vệ sinh ở đâu?",
        roman: "Nyah veh sin uh dow?",
        en: "Where is the restroom?",
      },
      {
        situation: "Payment",
        local: "Tính tiền giúp tôi",
        roman: "Tinh tee-en zoop toy",
        en: "The bill, please",
      },
    ],
  },
  Cambodia: {
    code: "KH",
    name: "Cambodia",
    local: "កម្ពុជា",
    language: "Khmer",
    langCode: "km-KH",
    currency: "USD / KHR (៛)",
    photo: "/asia-cambodia.jpg",
    tagline: "Ancient Angkor temples, riverside cities & warm sunsets.",
    entryUrl: "https://www.arrival.gov.kh/",
    entryLabel: "Cambodia e-Arrival",
    railUrl: "https://www.tourismcambodia.com/",
    railLabel: "Tourism Cambodia",
    arrival: [
      {
        name: "Landed",
        tip: "Follow arrival signs at Siem Reap-Angkor (SAI) or Phnom Penh (KTI).",
      },
      {
        name: "e-Arrival & Visa",
        tip: "Submit the official Cambodia e-Arrival card before landing and bring crisp USD bills if getting Visa on Arrival.",
      },
      {
        name: "Collect luggage",
        tip: "Double-check your bag tag and exit into the main arrivals concourse.",
      },
      {
        name: "Get connected",
        tip: "Pick up a Smart, Cellcard or Metfone tourist SIM (passport required) or activate your eSIM.",
      },
      {
        name: "USD & Riel cash",
        tip: "Crisp, untorn USD bills are widely used alongside Cambodian Riel (KHR) for small change.",
      },
      {
        name: "Reach your hotel",
        tip: "Use the official airport shuttle bus (from SAI to Siem Reap town), PassApp, Grab or licensed taxi desk.",
      },
    ],
    phrases: [
      { situation: "Polite", local: "សួស្តី", roman: "Sous-dey", en: "Hello" },
      { situation: "Polite", local: "អរគុណ", roman: "Or-kun", en: "Thank you" },
      {
        situation: "Payment",
        local: "ថ្លៃប៉ុន្មាន?",
        roman: "Thlai pon-man?",
        en: "How much is it?",
      },
      {
        situation: "Food",
        local: "អត់ហឹរទេ",
        roman: "Ot her te",
        en: "Not spicy",
      },
      {
        situation: "Transport",
        local: "ទៅសណ្ឋាគារនេះ",
        roman: "Tov san-tha-kea nih",
        en: "Go to this hotel",
      },
      {
        situation: "Arrival",
        local: "បន្ទប់ទឹកនៅឯណា?",
        roman: "Ban-tob tuk nov e-na?",
        en: "Where is the restroom?",
      },
      {
        situation: "Polite",
        local: "សុំទោស",
        roman: "Som toh",
        en: "Excuse me / sorry",
      },
      {
        situation: "Payment",
        local: "គិតលុយ",
        roman: "Kit luy",
        en: "The bill, please",
      },
    ],
  },
  Laos: {
    code: "LA",
    name: "Laos",
    local: "ລາວ",
    language: "Lao",
    langCode: "lo-LA",
    currency: "LAK (₭)",
    photo: "/asia-laos.jpg",
    tagline: "Misty Mekong peaks, slow travel & cross-border rail links.",
    entryUrl: "https://laoevisa.gov.la/",
    entryLabel: "Laos e-Visa",
    railUrl: "https://www.seat61.com/Laos",
    railLabel: "Laos rail guide · Seat 61",
    arrival: [
      {
        name: "Landed",
        tip: "Arrive at Wattay International (VTE) or Luang Prabang (LPQ), or clear border rail checks via the Laos-China Railway.",
      },
      {
        name: "Visa & Immigration",
        tip: "Carry your e-Visa printout or cash/photo if applying for Visa on Arrival where eligible.",
      },
      {
        name: "Collect luggage",
        tip: "Wait at the baggage belt and confirm your exit slip.",
      },
      {
        name: "Get connected",
        tip: "Activate an eSIM or buy a Unitel / Lao Telecom SIM at the small terminal kiosk.",
      },
      {
        name: "LAK cash",
        tip: "Withdraw Lao Kip (LAK) at an airport ATM—cash is essential for cafés, night markets and local transport.",
      },
      {
        name: "Reach your hotel",
        tip: "Purchase a fixed-price taxi coupon inside the terminal or use the Loca ride-hailing app.",
      },
    ],
    phrases: [
      { situation: "Polite", local: "ສະບາຍດີ", roman: "Sabaidee", en: "Hello" },
      {
        situation: "Polite",
        local: "ຂອບໃຈ",
        roman: "Khop jai",
        en: "Thank you",
      },
      {
        situation: "Payment",
        local: "ອັນນີ້ເທົ່າໃດ?",
        roman: "An nee thao dai?",
        en: "How much is this?",
      },
      { situation: "Food", local: "ບໍ່ເຜັດ", roman: "Baw phet", en: "Not spicy" },
      {
        situation: "Transport",
        local: "ໄປໂຮງແຮມນີ້",
        roman: "Pai hong haam nee",
        en: "Go to this hotel",
      },
      {
        situation: "Arrival",
        local: "ຫ້ອງນ້ຳຢູ່ໃສ?",
        roman: "Hong nam yoo sai?",
        en: "Where is the restroom?",
      },
      {
        situation: "Polite",
        local: "ຂໍໂທດ",
        roman: "Khor thot",
        en: "Excuse me / sorry",
      },
      {
        situation: "Payment",
        local: "ເກັບເງິນແດ່",
        roman: "Kep ngoen dae",
        en: "The bill, please",
      },
    ],
  },
};

export const asiaCities = {
  Tokyo: {
    country: "Japan",
    region: "Kantō",
    zh: "東京",
    photo: "/asia-japan.jpg",
    airport: "HND / NRT · Haneda & Narita",
    point: [35.6762, 139.6503],
    summary:
      "Neon streets, quiet shrines, ramen alleys and direct airport rail.",
    highlights: [
      { name: "Senso-ji Temple & Asakusa", category: "Sights" },
      { name: "Shibuya Crossing", category: "Sights" },
      { name: "Tsukiji Outer Market", category: "Food" },
      { name: "Meiji Jingu & Yoyogi Park", category: "Parks" },
    ],
  },
  Kyoto: {
    country: "Japan",
    region: "Kansai",
    zh: "京都",
    photo: "/asia-japan.jpg",
    airport: "KIX · Kansai International",
    point: [35.0116, 135.7681],
    summary: "Wooden teahouses, bamboo groves and timeless temple gardens.",
    highlights: [
      { name: "Fushimi Inari Taisha", category: "Sights" },
      { name: "Arashiyama Bamboo Grove", category: "Parks" },
      { name: "Nishiki Market", category: "Food" },
      { name: "Gion District", category: "Sights" },
    ],
  },
  Osaka: {
    country: "Japan",
    region: "Kansai",
    zh: "大阪",
    photo: "/asia-japan.jpg",
    airport: "KIX / ITM · Kansai & Itami",
    point: [34.6937, 135.5023],
    summary: "Japan’s kitchen—street food, bright canals and easy Kansai rail.",
    highlights: [
      { name: "Dotonbori Canal", category: "Food" },
      { name: "Osaka Castle Park", category: "Parks" },
      { name: "Kuromon Market", category: "Markets" },
      { name: "Shinsekai", category: "Sights" },
    ],
  },
  Sapporo: {
    country: "Japan",
    region: "Hokkaido",
    zh: "札幌",
    photo: "/asia-japan.jpg",
    airport: "CTS · New Chitose",
    point: [43.0618, 141.3545],
    summary:
      "Snow festivals, miso ramen, wide parks and cool northern summers.",
    highlights: [
      { name: "Odori Park", category: "Parks" },
      { name: "Susukino Ramen Alley", category: "Food" },
      { name: "Nijo Market", category: "Markets" },
      { name: "Mt. Moiwa Viewpoint", category: "Sights" },
    ],
  },
  Bangkok: {
    country: "Thailand",
    region: "Central Thailand",
    zh: "กรุงเทพฯ",
    photo: "/asia-thailand.jpg",
    airport: "BKK / DMK · Suvarnabhumi & Don Mueang",
    point: [13.7563, 100.5018],
    summary:
      "Riverside temples, skytrains, late-night street food and markets.",
    highlights: [
      { name: "Grand Palace & Wat Phra Kaew", category: "Sights" },
      { name: "Wat Arun Riverside", category: "Sights" },
      { name: "Chinatown (Yaowarat)", category: "Food" },
      { name: "Chatuchak Weekend Market", category: "Markets" },
    ],
  },
  "Chiang Mai": {
    country: "Thailand",
    region: "Northern Thailand",
    zh: "เชียงใหม่",
    photo: "/asia-thailand.jpg",
    airport: "CNX · Chiang Mai",
    point: [18.7883, 98.9853],
    summary: "Misty mountain temples, coffee cafés and relaxed night bazaars.",
    highlights: [
      { name: "Wat Phra That Doi Suthep", category: "Sights" },
      { name: "Old City Sunday Market", category: "Markets" },
      { name: "Khao Soi & Nimman Cafés", category: "Food" },
      { name: "Doi Inthanon National Park", category: "Parks" },
    ],
  },
  Phuket: {
    country: "Thailand",
    region: "Southern Thailand",
    zh: "ภูเก็ต",
    photo: "/asia-thailand.jpg",
    airport: "HKT · Phuket",
    point: [7.8804, 98.3923],
    summary: "Turquoise bays, Old Town shophouses and sunset viewpoints.",
    highlights: [
      { name: "Old Phuket Town", category: "Sights" },
      { name: "Kata & Karon Beaches", category: "Parks" },
      { name: "Big Buddha Hill", category: "Sights" },
      { name: "Chillva Night Market", category: "Markets" },
    ],
  },
  Krabi: {
    country: "Thailand",
    region: "Southern Thailand",
    zh: "กระบี่",
    photo: "/asia-thailand.jpg",
    airport: "KBV · Krabi",
    point: [8.0863, 98.9063],
    summary: "Limestone cliffs, longtail boats and emerald island lagoons.",
    highlights: [
      { name: "Railay Beach", category: "Parks" },
      { name: "Tiger Cave Temple", category: "Sights" },
      { name: "Ao Nang Night Market", category: "Food" },
      { name: "Hong Islands Lagoon", category: "Tours" },
    ],
  },
  Hanoi: {
    country: "Vietnam",
    region: "Northern Vietnam",
    zh: "Hà Nội",
    photo: "/asia-vietnam.jpg",
    airport: "HAN · Noi Bai",
    point: [21.0278, 105.8342],
    summary: "Tree-lined lakes, Old Quarter lanes, egg coffee and pho.",
    highlights: [
      { name: "Hoan Kiem Lake", category: "Parks" },
      { name: "Old Quarter Street Food", category: "Food" },
      { name: "Temple of Literature", category: "Sights" },
      { name: "Dong Xuan Market", category: "Markets" },
    ],
  },
  "Ho Chi Minh City": {
    country: "Vietnam",
    region: "Southern Vietnam",
    zh: "TP. Hồ Chí Minh",
    photo: "/asia-vietnam.jpg",
    airport: "SGN · Tan Son Nhat",
    point: [10.8231, 106.6297],
    summary: "Energetic cafés, colonial boulevards and bustling night markets.",
    highlights: [
      { name: "Ben Thanh Market", category: "Markets" },
      { name: "Central Post Office", category: "Sights" },
      { name: "Nguyen Hue Walking Street", category: "Sights" },
      { name: "Saigon Coffee & Banh Mi", category: "Food" },
    ],
  },
  "Da Nang": {
    country: "Vietnam",
    region: "Central Vietnam",
    zh: "Đà Nẵng",
    photo: "/asia-vietnam.jpg",
    airport: "DAD · Da Nang",
    point: [16.0544, 108.2022],
    summary: "Wide sandy beaches, Marble Mountains and Dragon Bridge evenings.",
    highlights: [
      { name: "My Khe Beach", category: "Parks" },
      { name: "Marble Mountains", category: "Sights" },
      { name: "Dragon Bridge", category: "Sights" },
      { name: "Han Market", category: "Markets" },
    ],
  },
  "Hoi An": {
    country: "Vietnam",
    region: "Central Vietnam",
    zh: "Hội An",
    photo: "/asia-vietnam.jpg",
    airport: "DAD · Da Nang (45 min)",
    point: [15.8801, 108.338],
    summary: "Lantern-lit riverside town, tailor shops and bicycle lanes.",
    highlights: [
      { name: "Ancient Town Lantern Walk", category: "Sights" },
      { name: "Japanese Covered Bridge", category: "Sights" },
      { name: "Hoi An Night Market", category: "Markets" },
      { name: "Cao Lau Noodles", category: "Food" },
    ],
  },
  "Siem Reap": {
    country: "Cambodia",
    region: "Northwest Cambodia",
    zh: "សៀមរាប",
    photo: "/asia-cambodia.jpg",
    airport: "SAI · Siem Reap-Angkor",
    point: [13.3633, 103.8564],
    summary: "Sunrise over Angkor Wat, quiet cafés and lotus-pond temples.",
    highlights: [
      { name: "Angkor Wat Sunrise", category: "Sights" },
      { name: "Bayon Temple", category: "Sights" },
      { name: "Ta Prohm Jungle Temple", category: "Sights" },
      { name: "Old Market (Psar Chas)", category: "Markets" },
    ],
  },
  "Phnom Penh": {
    country: "Cambodia",
    region: "Central Cambodia",
    zh: "ភ្នំពេញ",
    photo: "/asia-cambodia.jpg",
    airport: "KTI · Techo International",
    point: [11.5564, 104.9282],
    summary:
      "Mekong riverfront promenades, gilded palaces and vibrant markets.",
    highlights: [
      { name: "Royal Palace", category: "Sights" },
      { name: "Sisowath Quay Riverside", category: "Parks" },
      { name: "Central Market (Psar Thmey)", category: "Markets" },
      { name: "Russian Market", category: "Markets" },
    ],
  },
  "Luang Prabang": {
    country: "Laos",
    region: "Northern Laos",
    zh: "ຫຼວງພະບາງ",
    photo: "/asia-laos.jpg",
    airport: "LPQ · Luang Prabang",
    point: [19.8833, 102.1347],
    summary: "UNESCO riverside town, turquoise waterfalls and golden temples.",
    highlights: [
      { name: "Kuang Si Falls", category: "Parks" },
      { name: "Mount Phousi Sunset", category: "Sights" },
      { name: "Night Market", category: "Markets" },
      { name: "Wat Xieng Thong", category: "Sights" },
    ],
  },
  Vientiane: {
    country: "Laos",
    region: "Central Laos",
    zh: "ວຽງຈັນ",
    photo: "/asia-laos.jpg",
    airport: "VTE · Wattay International",
    point: [17.9757, 102.6331],
    summary: "Laid-back Mekong capital and gateway to the Laos-China Railway.",
    highlights: [
      { name: "Pha That Luang", category: "Sights" },
      { name: "Patuxai Monument", category: "Sights" },
      { name: "Mekong Riverside Night Market", category: "Markets" },
      { name: "COPE Visitor Centre", category: "Sights" },
    ],
  },
};

// Adapted GeoNames cities5000, admin1CodesASCII and LA (CC BY 4.0).
for (const [code, region, name, local, lat, lon] of destinations) {
  const guide = Object.values(asiaGuides).find((g) => g.code === code);
  const existing = asiaCities[name];
  if (
    existing?.country === guide.name &&
    Math.hypot(existing.point[0] - lat, existing.point[1] - lon) < 0.35
  ) {
    existing.region = region;
    continue;
  }
  const id =
    existing || Object.hasOwn(info, name) ? name + ", " + region : name;
  if (!Object.hasOwn(asiaCities, id) && !Object.hasOwn(info, id))
    asiaCities[id] = {
      country: guide.name,
      region,
      zh: local,
      photo: guide.photo,
      point: [lat, lon],
      highlights: [],
      airport: "Airport finder",
    };
}
export const asiaCityNames = Object.keys(asiaCities);
export const asiaCountryNames = Object.keys(asiaGuides);
export const isAsiaCity = (city) => Object.hasOwn(asiaCities, city);
export const getCountryForCity = (city) =>
  isAsiaCity(city) ? asiaCities[city].country : "China";
export const googleMapsUrl = (city, place) =>
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(
    [place, city, asiaCities[city]?.country || ""].filter(Boolean).join(" "),
  );
