// Core travel actions stay usable without network translation. Values never become route IDs.
const lines = `en|Explore|Book|Trip|Translate|Community|Thank you
it|Esplora|Prenota|Viaggio|Traduci|Comunità|Grazie
pt|Explorar|Reservar|Viagem|Traduzir|Comunidade|Obrigado
hi|खोजें|बुक करें|यात्रा|अनुवाद|समुदाय|धन्यवाद
bn|অন্বেষণ|বুকিং|ভ্রমণ|অনুবাদ|কমিউনিটি|ধন্যবাদ
ta|தேடு|முன்பதிவு|பயணம்|மொழிபெயர்|சமூகம்|நன்றி
te|అన్వేషణ|బుకింగ్|ప్రయాణం|అనువాదం|సమాజం|ధన్యవాదాలు
ur|تلاش|بکنگ|سفر|ترجمہ|برادری|شکریہ
ar|استكشف|احجز|رحلة|ترجمة|المجتمع|شكرا
fa|کاوش|رزرو|سفر|ترجمه|انجمن|متشکرم
tr|Keşfet|Rezervasyon|Gezi|Çevir|Topluluk|Teşekkürler
ko|탐색|예약|여행|번역|커뮤니티|감사합니다
id|Jelajahi|Pesan|Perjalanan|Terjemah|Komunitas|Terima kasih
ms|Teroka|Tempah|Perjalanan|Terjemah|Komuniti|Terima kasih
tl|Tuklasin|Mag-book|Biyahe|Isalin|Komunidad|Salamat
nl|Ontdek|Boeken|Reis|Vertalen|Community|Dank je
pl|Odkrywaj|Rezerwuj|Podróż|Tłumacz|Społeczność|Dziękuję
uk|Огляд|Бронювання|Подорож|Переклад|Спільнота|Дякую
sv|Utforska|Boka|Resa|Översätt|Gemenskap|Tack
da|Udforsk|Book|Rejse|Oversæt|Fællesskab|Tak
el|Εξερεύνηση|Κράτηση|Ταξίδι|Μετάφραση|Κοινότητα|Ευχαριστώ
ro|Explorează|Rezervă|Călătorie|Tradu|Comunitate|Mulțumesc
he|גילוי|הזמנה|טיול|תרגום|קהילה|תודה
no|Utforsk|Bestill|Reise|Oversett|Fellesskap|Takk
fi|Tutustu|Varaa|Matka|Käännä|Yhteisö|Kiitos
ga|Fiosraigh|Cuir in áirithe|Turas|Aistrigh|Pobal|Go raibh maith agat
pa|ਖੋਜੋ|ਬੁੱਕ ਕਰੋ|ਯਾਤਰਾ|ਅਨੁਵਾਦ|ਭਾਈਚਾਰਾ|ਧੰਨਵਾਦ
gu|શોધો|બુક કરો|પ્રવાસ|અનુવાદ|સમુદાય|આભાર
sw|Gundua|Weka nafasi|Safari|Tafsiri|Jamii|Asante
af|Verken|Bespreek|Reis|Vertaal|Gemeenskap|Dankie
am|ያስሱ|ቦታ ያዙ|ጉዞ|ትርጉም|ማህበረሰብ|አመሰግናለሁ
as|অন্বেষণ|বুকিং|ভ্ৰমণ|অনুবাদ|সমাজ|ধন্যবাদ
az|Kəşf et|Rezerv et|Səfər|Tərcümə|İcma|Təşəkkürlər
ba|Эҙләү|Бронлау|Сәйәхәт|Тәржемә|Берләшмә|Рәхмәт
be|Агляд|Браніраванне|Паездка|Пераклад|Супольнасць|Дзякуй
bg|Разгледай|Резервирай|Пътуване|Превод|Общност|Благодаря
bo|འཚོལ་ཞིབ།|སྔོན་མངགས།|འགྲུལ་བཞུད།|སྐད་སྒྱུར།|སྤྱི་ཚོགས།|ཐུགས་རྗེ་ཆེ།
br|Ergerzhout|Mirout|Beaj|Treiñ|Kumuniezh|Trugarez
bs|Istraži|Rezerviši|Putovanje|Prevedi|Zajednica|Hvala
ca|Explora|Reserva|Viatge|Tradueix|Comunitat|Gràcies
ceb|Suhira|Reserba|Biyahe|Hubara|Komunidad|Salamat
co|Esplora|Riserva|Viaghju|Traduce|Cumunità|Grazie
cs|Objevovat|Rezervovat|Cesta|Přeložit|Komunita|Děkuji
cy|Archwilio|Archebu|Taith|Cyfieithu|Cymuned|Diolch
dv|ހޯދާ|ބުކްކުރޭ|ދަތުރު|ތަރުޖަމާ|މުޖުތަމައު|ޝުކުރިއްޔާ
dz|འཚོལ་ཞིབ།|སྔོན་མངགས།|འགྲུལ་བཞུད།|སྐད་སྒྱུར།|མི་སྡེ།|བཀའ་དྲིན་ཆེ།
eo|Esplori|Rezervi|Vojaĝo|Traduki|Komunumo|Dankon
et|Avasta|Broneeri|Reis|Tõlgi|Kogukond|Aitäh
eu|Arakatu|Erreserbatu|Bidaia|Itzuli|Komunitatea|Eskerrik asko
gd|Rannsaich|Glèidh|Turas|Eadar-theangaich|Coimhearsnachd|Tapadh leat
gl|Explorar|Reservar|Viaxe|Traducir|Comunidade|Grazas
gn|Eheka|Eñongatu|Jeho|Embohasa|Tekoha|Aguyje
ha|Bincika|Yi ajiya|Tafiya|Fassara|Al’umma|Na gode
haw|ʻImi|Hoʻopaʻa|Huakaʻi|Unuhi|Kaiāulu|Mahalo
hmn|Tshawb|Xaj|Ncig|Txhais|Zej zog|Ua tsaug
hr|Istraži|Rezerviraj|Putovanje|Prevedi|Zajednica|Hvala
hu|Felfedezés|Foglalás|Utazás|Fordítás|Közösség|Köszönöm
hy|Բացահայտել|Ամրագրել|Ուղևորություն|Թարգմանել|Համայնք|Շնորհակալություն
ig|Chọpụta|Debe|Njem|Tụgharịa|Obodo|Daalụ
is|Kanna|Bóka|Ferð|Þýða|Samfélag|Takk
jv|Jelajah|Pesen|Lelungan|Terjemah|Komunitas|Matur nuwun
ka|აღმოაჩინე|დაჯავშნა|მოგზაურობა|თარგმნა|თემი|მადლობა
kk|Зерттеу|Брондау|Сапар|Аудару|Қауымдастық|Рақмет
kn|ಹುಡುಕಿ|ಬುಕ್ ಮಾಡಿ|ಪ್ರಯಾಣ|ಅನುವಾದ|ಸಮುದಾಯ|ಧನ್ಯವಾದಗಳು
ku|Bigere|Vehewîne|Rêwîtî|Wergerîne|Civak|Spas
ky|Издөө|Брондоо|Сапар|Которуу|Коомчулук|Рахмат
la|Explora|Reserva|Iter|Verte|Communitas|Gratias tibi ago
lt|Atrask|Rezervuoti|Kelionė|Versti|Bendruomenė|Ačiū
lv|Izpētīt|Rezervēt|Ceļojums|Tulkot|Kopiena|Paldies
mg|Hijery|Hamandrika|Dia|Handika|Fiombonana|Misaotra
mi|Tūhura|Tāpui|Haerenga|Whakamāori|Hapori|Kia ora
mk|Истражи|Резервирај|Патување|Преведи|Заедница|Благодарам
ml|കണ്ടെത്തുക|ബുക്ക് ചെയ്യുക|യാത്ര|പരിഭാഷ|സമൂഹം|നന്ദി
mn|Хайх|Захиалах|Аялал|Орчуулах|Нийгэмлэг|Баярлалаа
mr|शोधा|आरक्षण|प्रवास|भाषांतर|समुदाय|धन्यवाद
mt|Esplora|Ibbukkja|Vjaġġ|Ittraduċi|Komunità|Grazzi
my|ရှာဖွေ|ဘွတ်ကင်|ခရီး|ဘာသာပြန်|အသိုင်းအဝိုင်း|ကျေးဇူးတင်ပါတယ်
ne|खोज्नुहोस्|बुकिङ|यात्रा|अनुवाद|समुदाय|धन्यवाद
ny|Fufuzani|Sungitsani|Ulendo|Masulirani|Gulu|Zikomo
om|Sakatta’i|Qabadhu|Imala|Hiiki|Hawaasa|Galatoomi
or|ଖୋଜନ୍ତୁ|ବୁକିଂ|ଯାତ୍ରା|ଅନୁବାଦ|ସମୁଦାୟ|ଧନ୍ୟବାଦ
ps|ولټوئ|بک کول|سفر|ژباړه|ټولنه|مننه
qu|Maskay|Waqaychay|Puriy|Tikray|Llaqta|Sulpayki
sa|अन्वेषणम्|आरक्षणम्|यात्रा|अनुवादः|समुदायः|धन्यवादः
sd|ڳوليو|بڪنگ|سفر|ترجمو|برادري|مهرباني
si|සොයන්න|වෙන්කරන්න|ගමන|පරිවර්තනය|ප්‍රජාව|ස්තුතියි
sk|Objavovať|Rezervovať|Cesta|Preložiť|Komunita|Ďakujem
sl|Razišči|Rezerviraj|Potovanje|Prevedi|Skupnost|Hvala
sm|Suʻe|Tusi|Malaga|Faaliliu|Nuu|Faafetai
sn|Ongorora|Bhuka|Rwendo|Turikira|Nharaunda|Ndatenda
so|Sahami|Qabso|Safar|Turjun|Bulshada|Mahadsanid
sq|Eksploro|Rezervo|Udhëtim|Përkthe|Komunitet|Faleminderit
sr|Истражи|Резервиши|Путовање|Преведи|Заједница|Хвала
su|Jelajah|Pesen|Lalampahan|Tarjamahkeun|Komunitas|Hatur nuhun
tg|Ҷустуҷӯ|Банд кардан|Сафар|Тарҷума|Ҷомеа|Ташаккур
tk|Gözle|Bronla|Syýahat|Terjime|Jemgyýet|Sag bol
tt|Эзләү|Броньлау|Сәяхәт|Тәрҗемә|Җәмгыять|Рәхмәт
ug|ئىزدەش|زاكاز|سەپەر|تەرجىمە|جامائەت|رەھمەت
uz|Izlash|Band qilish|Sayohat|Tarjima|Hamjamiyat|Rahmat
xh|Hlola|Bhukisha|Uhambo|Guqulela|Uluntu|Enkosi
yi|זוכן|באַשטעלן|רייזע|איבערזעצן|קהילה|אַ דאַנק
yo|Ṣàwárí|Fipamọ́|Ìrìn àjò|Túmọ̀|Àwùjọ|Ẹ ṣé
zu|Hlola|Bhukha|Uhambo|Humusha|Umphakathi|Ngiyabonga
yue|探索|預訂|行程|翻譯|社群|多謝
zh|探索|预订|行程|翻译|社区|谢谢
ja|探索|予約|旅程|翻訳|交流|ありがとうございます
th|สำรวจ|จอง|ทริป|แปล|ชุมชน|ขอบคุณ
vi|Khám phá|Đặt chỗ|Chuyến đi|Dịch|Cộng đồng|Cảm ơn
lo|ສຳຫຼວດ|ຈອງ|ແຜນທ່ຽວ|ແປ|ຊຸມຊົນ|ຂອບໃຈ
km|រុករក|កក់|ដំណើរ|បកប្រែ|សហគមន៍|អរគុណ
es|Explorar|Reservar|Viaje|Traducir|Comunidad|Gracias
de|Entdecken|Buchen|Reise|Übersetzen|Community|Danke
ru|Обзор|Бронь|Поездка|Перевод|Общение|Спасибо
fr|Explorer|Réserver|Voyage|Traduire|Communauté|Merci`;
export const core = Object.fromEntries(
  lines.split("\n").map((s) => {
    const [id, Explore, Book, Trip, Translate, Community, thanks] =
      s.split("|");
    return [
      id,
      { Explore, Book, Trip, Translate, Community, "Thank you": thanks },
    ];
  }),
);

export const greetings = {
  en: "Hello",
  it: "Ciao",
  pt: "Olá",
  hi: "नमस्ते",
  bn: "নমস্কার",
  ta: "வணக்கம்",
  te: "నమస్కారం",
  ur: "السلام علیکم",
  ar: "مرحبًا",
  fa: "سلام",
  tr: "Merhaba",
  ko: "안녕하세요",
  id: "Halo",
  ms: "Helo",
  tl: "Kumusta",
  nl: "Hallo",
  pl: "Dzień dobry",
  uk: "Привіт",
  sv: "Hej",
  da: "Hej",
  el: "Γεια σας",
  ro: "Bună",
  he: "שלום",
  no: "Hei",
  fi: "Hei",
  ga: "Dia duit",
  pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ",
  gu: "નમસ્તે",
  sw: "Habari",
  af: "Hallo",
  am: "ሰላም",
  as: "নমস্কাৰ",
  az: "Salam",
  ba: "Һаумыһығыҙ",
  be: "Вітаю",
  bg: "Здравейте",
  bo: "བཀྲ་ཤིས་བདེ་ལེགས",
  br: "Demat",
  bs: "Zdravo",
  ca: "Hola",
  ceb: "Kumusta",
  co: "Salute",
  cs: "Dobrý den",
  cy: "Helo",
  dv: "އައްސަލާމުޢަލައިކުމް",
  dz: "ཀུ་ཟུ་བཟང་པོ",
  eo: "Saluton",
  et: "Tere",
  eu: "Kaixo",
  gd: "Halò",
  gl: "Ola",
  gn: "Mba’éichapa",
  ha: "Sannu",
  haw: "Aloha",
  hmn: "Nyob zoo",
  hr: "Bok",
  hu: "Szia",
  hy: "Բարև",
  ig: "Ndewo",
  is: "Halló",
  jv: "Sugeng enjing",
  ka: "გამარჯობა",
  kk: "Сәлеметсіз бе",
  kn: "ನಮಸ್ಕಾರ",
  ku: "Silav",
  ky: "Саламатсызбы",
  la: "Salve",
  lt: "Sveiki",
  lv: "Sveiki",
  mg: "Manao ahoana",
  mi: "Tēnā koe",
  mk: "Здраво",
  ml: "നമസ്കാരം",
  mn: "Сайн байна уу",
  mr: "नमस्कार",
  mt: "Bonġu",
  my: "မင်္ဂလာပါ",
  ne: "नमस्ते",
  ny: "Moni",
  om: "Akkam",
  or: "ନମସ୍କାର",
  ps: "سلام",
  qu: "Rimaykullayki",
  sa: "नमस्ते",
  sd: "سلام",
  si: "ආයුබෝවන්",
  sk: "Dobrý deň",
  sl: "Pozdravljeni",
  sm: "Talofa",
  sn: "Mhoro",
  so: "Salaan",
  sq: "Përshëndetje",
  sr: "Здраво",
  su: "Sampurasun",
  tg: "Салом",
  tk: "Salam",
  tt: "Исәнмесез",
  ug: "ياخشىمۇسىز",
  uz: "Salom",
  xh: "Molo",
  yi: "העלא",
  yo: "Ẹ n lẹ",
  zu: "Sawubona",
  yue: "你好",
  zh: "你好",
  ja: "こんにちは",
  th: "สวัสดี",
  vi: "Xin chào",
  lo: "ສະບາຍດີ",
  km: "សួស្តី",
  es: "Hola",
  de: "Hallo",
  ru: "Здравствуйте",
  fr: "Bonjour",
};
