export const codes = ["en", "ru", "zh", "ja", "th", "vi", "lo", "km"];
const rows = (s) =>
  s
    .trim()
    .split("\n")
    .map((line) =>
      Object.fromEntries(
        line
          .trim()
          .split("|")
          .map((v, i) => [codes[i], v]),
      ),
    );
export const topics = [
  "SIM counter",
  "Immigration",
  "Baggage & customs",
  "Hotel",
  "Transport",
  "Food",
  "Exploring",
];
export const phrases = [
  rows(`I need a SIM card.|Мне нужна SIM-карта.|我需要一张手机卡。|SIMカードが必要です。|ขอซื้อซิมการ์ดหน่อย|Tôi cần mua thẻ SIM.|ຂ້ອຍຕ້ອງການຊິມກາດ.|ខ្ញុំត្រូវការស៊ីមកាត។
How much is it?|Сколько это стоит?|多少钱？|いくらですか？|ราคาเท่าไหร่|Bao nhiêu tiền?|ລາຄາເທົ່າໃດ?|តម្លៃប៉ុន្មាន?
Can I pay by card?|Можно оплатить картой?|可以刷卡吗？|カードで払えますか？|จ่ายด้วยบัตรได้ไหม|Tôi có thể trả bằng thẻ không?|ຈ່າຍດ້ວຍບັດໄດ້ບໍ?|តើអាចបង់ប្រាក់ដោយកាតបានទេ?
Where is free Wi-Fi?|Где бесплатный Wi-Fi?|哪里有免费无线网络？|無料Wi-Fiはどこですか？|ที่ไหนมีไวไฟฟรี|Ở đâu có Wi-Fi miễn phí?|ມີ Wi-Fi ຟຣີຢູ່ໃສ?|មាន Wi-Fi ឥតគិតថ្លៃនៅឯណា?`),
  rows(`Where is passport control?|Где паспортный контроль?|请问在哪里办理入境手续？|入国審査はどこですか？|ด่านตรวจคนเข้าเมืองอยู่ที่ไหน|Quầy nhập cảnh ở đâu?|ດ່ານກວດຄົນເຂົ້າເມືອງຢູ່ໃສ?|កន្លែងត្រួតពិនិត្យលិខិតឆ្លងដែននៅឯណា?
Which form do I need?|Какой бланк мне нужен?|我需要填哪张表？|どの用紙に記入しますか？|ต้องกรอกแบบฟอร์มไหน|Tôi cần điền mẫu nào?|ຕ້ອງຕື່ມແບບຟອມໃດ?|តើខ្ញុំត្រូវបំពេញទម្រង់ណា?
Could you repeat that slowly?|Повторите, пожалуйста, помедленнее.|请慢一点再说一遍。|もう一度ゆっくりお願いします。|ช่วยพูดช้า ๆ อีกครั้งได้ไหม|Xin nói lại chậm hơn.|ກະລຸນາເວົ້າຊ້າໆອີກຄັ້ງ.|សូមនិយាយម្តងទៀតយឺតៗ។`),
  rows(`Where is baggage claim for this flight?|Где получить багаж с этого рейса?|这个航班在哪里取行李？|この便の手荷物受取所はどこですか？|รับกระเป๋าเที่ยวบินนี้ที่ไหน|Nhận hành lý chuyến này ở đâu?|ຮັບກະເປົາຖ້ຽວບິນນີ້ຢູ່ໃສ?|តើត្រូវយកឥវ៉ាន់ជើងហោះហើរនេះនៅឯណា?
My bag is missing. Where can I report it?|Мой багаж пропал. Куда обратиться?|我的行李不见了，在哪里报失？|荷物が見つかりません。どこで届け出ますか？|กระเป๋าหาย แจ้งได้ที่ไหน|Tôi bị mất hành lý. Báo ở đâu?|ກະເປົາຂ້ອຍເສຍ ແຈ້ງຢູ່ໃສ?|ខ្ញុំបាត់ឥវ៉ាន់។ ត្រូវរាយការណ៍នៅឯណា?
This is the wrong bag.|Это не мой багаж.|这不是我的行李。|これは私の荷物ではありません。|นี่ไม่ใช่กระเป๋าของฉัน|Đây không phải hành lý của tôi.|ນີ້ບໍ່ແມ່ນກະເປົາຂ້ອຍ.|នេះមិនមែនជាឥវ៉ាន់របស់ខ្ញុំទេ។`),
  rows(`I have a reservation.|У меня забронирован номер.|我订了房间。|予約しています。|จองห้องไว้แล้ว|Tôi đã đặt phòng.|ຂ້ອຍຈອງຫ້ອງແລ້ວ.|ខ្ញុំបានកក់បន្ទប់ហើយ។
Can I leave my bags here?|Можно оставить здесь багаж?|可以在这里寄存行李吗？|荷物を預けられますか？|ฝากกระเป๋าที่นี่ได้ไหม|Tôi gửi hành lý ở đây được không?|ຝາກກະເປົາຢູ່ນີ້ໄດ້ບໍ?|អាចផ្ញើឥវ៉ាន់នៅទីនេះបានទេ?
Do you have a room tonight?|Есть свободный номер на ночь?|今晚有空房吗？|今夜空室はありますか？|คืนนี้มีห้องว่างไหม|Tối nay còn phòng không?|ຄືນນີ້ມີຫ້ອງຫວ່າງບໍ?|យប់នេះមានបន្ទប់ទំនេរទេ?`),
  rows(`Where is the taxi stand?|Где стоянка такси?|出租车候车点在哪里？|タクシー乗り場はどこですか？|จุดขึ้นแท็กซี่อยู่ที่ไหน|Điểm đón taxi ở đâu?|ບ່ອນຂຶ້ນລົດແທັກຊີຢູ່ໃສ?|កន្លែងជិះតាក់ស៊ីនៅឯណា?
Please take me to this address.|Отвезите меня по этому адресу.|请送我到这个地址。|この住所までお願いします。|ช่วยไปตามที่อยู่นี้|Xin đưa tôi đến địa chỉ này.|ກະລຸນາພາຂ້ອຍໄປທີ່ຢູ່ນີ້.|សូមជូនខ្ញុំទៅអាសយដ្ឋាននេះ។
Which platform?|Какая платформа?|几号站台？|何番ホームですか？|ชานชาลาไหน|Sân ga nào?|ຊານຊາລາໃດ?|តើវេទិកាណា?`),
  rows(`Can I see the menu?|Можно меню?|请给我看一下菜单。|メニューをお願いします。|ขอดูเมนูหน่อย|Cho tôi xem thực đơn.|ຂໍເບິ່ງເມນູ.|សូមមើលម៉ឺនុយ។
What ingredients are in this?|Что входит в состав?|这道菜有哪些食材？|何が入っていますか？|มีส่วนผสมอะไรบ้าง|Món này có nguyên liệu gì?|ມີສ່ວນປະກອບຫຍັງແດ່?|មានគ្រឿងផ្សំអ្វីខ្លះ?
Please show this to the chef.|Покажите это повару, пожалуйста.|请给厨师看。|これを料理人に見せてください。|ช่วยให้เชฟดูด้วย|Xin cho đầu bếp xem.|ກະລຸນາໃຫ້ພໍ່ຄົວເບິ່ງ.|សូមបង្ហាញចុងភៅ។`),
  rows(`Where is the entrance?|Где вход?|入口在哪里？|入口はどこですか？|ทางเข้าอยู่ที่ไหน|Lối vào ở đâu?|ທາງເຂົ້າຢູ່ໃສ?|ច្រកចូលនៅឯណា?
Where is the toilet?|Где туалет?|洗手间在哪里？|トイレはどこですか？|ห้องน้ำอยู่ที่ไหน|Nhà vệ sinh ở đâu?|ຫ້ອງນ້ຳຢູ່ໃສ?|បង្គន់នៅឯណា?
Can you help me?|Можете мне помочь?|能帮我一下吗？|手伝っていただけますか？|ช่วยฉันได้ไหม|Bạn giúp tôi được không?|ຊ່ວຍຂ້ອຍໄດ້ບໍ?|អាចជួយខ្ញុំបានទេ?`),
];
for (const pay of ["Google Pay", "WeChat Pay"])
  phrases[0].push(
    rows(
      `Can I pay with ${pay}?|Можно оплатить через ${pay}?|可以用${pay}付款吗？|${pay}で払えますか？|จ่ายด้วย ${pay} ได้ไหม|Trả bằng ${pay} được không?|ຈ່າຍດ້ວຍ ${pay} ໄດ້ບໍ?|អាចបង់តាម ${pay} បានទេ?`,
    )[0],
  );
export const ingredients = rows(`Prawns / shrimp|Креветки|虾|エビ|กุ้ง|Tôm|ກຸ້ງ|បង្គា
Fish|Рыба|鱼|魚|ปลา|Cá|ປາ|ត្រី
Milk / dairy|Молочные продукты|牛奶及乳制品|乳製品|นมและผลิตภัณฑ์นม|Sữa và sản phẩm từ sữa|ນົມ ແລະ ຜະລິດຕະພັນນົມ|ទឹកដោះគោ និងផលិតផលទឹកដោះគោ
Eggs|Яйца|蛋|卵|ไข่|Trứng|ໄຂ່|ស៊ុត
Peanuts|Арахис|花生|ピーナッツ|ถั่วลิสง|Đậu phộng|ຖົ່ວດິນ|សណ្ដែកដី
Wheat|Пшеница|小麦|小麦|ข้าวสาลี|Lúa mì|ເຂົ້າສາລີ|ស្រូវសាលី
Soy|Соя|大豆|大豆|ถั่วเหลือง|Đậu nành|ຖົ່ວເຫຼືອງ|សណ្តែកសៀង
Sesame|Кунжут|芝麻|ごま|งา|Mè|ງາ|ល្ង`);
export const foodWords =
  rows(`Food allergy|Пищевая аллергия|食物过敏|食物アレルギー|แพ้อาหาร|Dị ứng thực phẩm|ແພ້ອາຫານ|អាលែកហ្ស៊ីអាហារ
Please avoid|Без этих продуктов|请不要放|入れないでください|กรุณาไม่ใส่|Xin đừng cho vào|ກະລຸນາບໍ່ໃສ່|សូមកុំដាក់
No spice, please.|Не острое, пожалуйста.|请不要做辣的。|辛くしないでください。|ไม่เผ็ด|Không cay.|ບໍ່ເຜັດ.|សូមកុំដាក់ហឹរ។
Please check ingredients and possible cross-contact with the chef.|Уточните у повара состав и риск перекрёстного контакта с аллергенами.|请与厨师确认食材及过敏原交叉接触的风险。|原材料とアレルゲンの混入の可能性を調理担当者に確認してください。|โปรดตรวจสอบส่วนผสมและความเสี่ยงในการปนเปื้อนสารก่อภูมิแพ้กับเชฟ|Xin hỏi đầu bếp về thành phần và nguy cơ tiếp xúc chéo với chất gây dị ứng.|ກະລຸນາຖາມພໍ່ຄົວກ່ຽວກັບສ່ວນປະກອບ ແລະ ຄວາມສ່ຽງການປົນເປື້ອນສານກໍ່ພູມແພ້.|សូមពិនិត្យគ្រឿងផ្សំ និងហានិភ័យនៃការប៉ះពាល់សារធាតុបង្កអាលែកហ្ស៊ីជាមួយចុងភៅ។`);
export function chefLines(food, code) {
  const lang = codes.includes(code) ? code : "en",
    lines = [];
  for (const mode of ["allergy", "avoid"]) {
    const list = ingredients
      .filter((v) => food[v.en] === mode)
      .map((v) => v[lang]);
    if (list.length)
      lines.push(
        foodWords[mode === "allergy" ? 0 : 1][lang] + " — " + list.join(" • "),
      );
  }
  if (food.mild) lines.push(foodWords[2][lang]);
  if (ingredients.some((v) => food[v.en] === "allergy"))
    lines.push(foodWords[3][lang]);
  return lines;
}

export const preparedReplies = [
  {
    zh: "您来中国的目的是什么？",
    ru: "Какова цель вашей поездки?",
    en: "What is the purpose of your trip?",
  },
  {
    zh: "您打算停留多久？",
    ru: "Как долго вы планируете остаться?",
    en: "How long do you plan to stay?",
  },
  {
    zh: "您住在哪里？",
    ru: "Где вы остановились?",
    en: "Where are you staying?",
  },
  {
    zh: "可以刷卡。",
    ru: "Можно оплатить картой.",
    en: "You can pay by card.",
  },
  {
    zh: "不能刷卡。",
    ru: "Нельзя оплатить картой.",
    en: "You cannot pay by card.",
  },
  {
    zh: "请出示您的登机牌。",
    ru: "Покажите посадочный талон, пожалуйста.",
    en: "Please show your boarding pass.",
  },
  {
    zh: "请去行李查询处。",
    ru: "Обратитесь в службу розыска багажа.",
    en: "Please go to the baggage service desk.",
  },
];
export function lookup(text, from, to) {
  const normalize = (s) => s.trim().replace(/[。？！?!.,]+$/u, "");
  return [...phrases.flat(), ...preparedReplies].find(
    (r) => r[from] && normalize(r[from]) === normalize(text),
  )?.[to];
}
