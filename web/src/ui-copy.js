// Stable English keys stay separate from routing, form values and stored preferences.
const rows = `Explore|Explorer|探索|สำรวจ|探索|Khám phá|ສຳຫຼວດ|រុករក|Explorar|Entdecken|Исследовать
Book|Réserver|预订|จอง|予約|Đặt chỗ|ຈອງ|កក់|Reservar|Buchen|Бронь
Trip|Voyage|行程|ทริป|旅程|Chuyến đi|ແຜນທ່ຽວ|ដំណើរ|Viaje|Reise|Поездка
Translate|Traduire|翻译|แปล|翻訳|Dịch|ແປ|បកប្រែ|Traducir|Übersetzen|Перевод
Community|Communauté|社区|ชุมชน|交流|Cộng đồng|ຊຸມຊົນ|សហគមន៍|Comunidad|Community|Общение
Menu|Menu|菜单|เมนู|メニュー|Menu|ເມນູ|ម៉ឺនុយ|Menú|Menü|Меню
Account|Compte|账户|บัญชี|アカウント|Tài khoản|ບັນຊີ|គណនី|Cuenta|Konto|Аккаунт
Sign in|Connexion|登录|เข้าสู่ระบบ|ログイン|Đăng nhập|ເຂົ້າລະບົບ|ចូល|Entrar|Anmelden|Войти
Languages|Langues|语言|ภาษา|言語|Ngôn ngữ|ພາສາ|ភាសា|Idiomas|Sprachen|Языки
First choice|Langue principale|首选语言|ภาษาหลัก|第一言語|Ngôn ngữ chính|ພາສາຫຼັກ|ភាសាចម្បង|Idioma principal|Erste Sprache|Основной язык
Second choice|Deuxième langue|第二语言|ภาษาที่สอง|第二言語|Ngôn ngữ thứ hai|ພາສາທີສອງ|ភាសាទីពីរ|Segundo idioma|Zweite Sprache|Второй язык
Third choice|Troisième langue|第三语言|ภาษาที่สาม|第三言語|Ngôn ngữ thứ ba|ພາສາທີສາມ|ភាសាទីបី|Tercer idioma|Dritte Sprache|Третий язык
Save languages|Enregistrer les langues|保存语言|บันทึกภาษา|言語を保存|Lưu ngôn ngữ|ບັນທຶກພາສາ|រក្សាទុកភាសា|Guardar idiomas|Sprachen speichern|Сохранить языки
Location|Destination|位置|ตำแหน่ง|場所|Vị trí|ທີ່ຕັ້ງ|ទីតាំង|Ubicación|Standort|Место
Use my location|Utiliser ma position|使用我的位置|ใช้ตำแหน่งของฉัน|現在地を使う|Dùng vị trí của tôi|ໃຊ້ທີ່ຕັ້ງຂອງຂ້ອຍ|ប្រើទីតាំងខ្ញុំ|Usar mi ubicación|Standort verwenden|Моё местоположение
Country|Pays|国家|ประเทศ|国|Quốc gia|ປະເທດ|ប្រទេស|País|Land|Страна
Province or region|Province ou région|省份或地区|จังหวัดหรือภูมิภาค|都道府県・地域|Tỉnh hoặc vùng|ແຂວງ ຫຼື ພາກ|ខេត្ត ឬតំបន់|Provincia o región|Provinz oder Region|Провинция или регион
All regions|Toutes les régions|所有地区|ทุกภูมิภาค|すべての地域|Tất cả vùng|ທຸກພາກ|គ្រប់តំបន់|Todas las regiones|Alle Regionen|Все регионы
All countries|Tous les pays|所有国家|ทุกประเทศ|すべての国|Tất cả quốc gia|ທຸກປະເທດ|គ្រប់ប្រទេស|Todos los países|Alle Länder|Все страны
Find a destination|Rechercher une destination|搜索目的地|ค้นหาจุดหมาย|目的地を検索|Tìm điểm đến|ຊອກຫາຈຸດໝາຍ|ស្វែងរកគោលដៅ|Buscar destino|Reiseziel suchen|Найти направление
Use|Choisir|选择|เลือก|選択|Chọn|ເລືອກ|ជ្រើស|Elegir|Wählen|Выбрать
Simple|Simple|简洁|ง่าย|簡易|Đơn giản|ງ່າຍ|សាមញ្ញ|Simple|Einfach|Просто
Full|Complet|完整|เต็ม|詳細|Đầy đủ|ເຕັມ|ពេញ|Completo|Voll|Полный
Near you|À proximité|附近|ใกล้คุณ|周辺|Gần bạn|ໃກ້ທ່ານ|នៅជិតអ្នក|Cerca de ti|In der Nähe|Рядом
Map|Carte|地图|แผนที่|地図|Bản đồ|ແຜນທີ່|ផែនទី|Mapa|Karte|Карта
All|Tout|全部|ทั้งหมด|すべて|Tất cả|ທັງໝົດ|ទាំងអស់|Todo|Alle|Все
Food|Cuisine|美食|อาหาร|グルメ|Ẩm thực|ອາຫານ|អាហារ|Comida|Essen|Еда
Stays|Hébergements|住宿|ที่พัก|宿泊|Chỗ ở|ທີ່ພັກ|កន្លែងស្នាក់នៅ|Alojamiento|Unterkünfte|Жильё
Sights|Sites|景点|ที่เที่ยว|名所|Điểm tham quan|ສະຖານທີ່|កន្លែងទេសចរណ៍|Lugares|Sehenswürdigkeiten|Места
Parks|Parcs|公园|สวน|公園|Công viên|ສວນ|សួន|Parques|Parks|Парки
Tours|Visites|游览|ทัวร์|ツアー|Tham quan|ທົວ|ដំណើរកម្សាន្ត|Visitas|Touren|Туры
Arrival guide|Guide d’arrivée|抵达指南|คู่มือขาเข้า|到着ガイド|Hướng dẫn khi đến|ຄູ່ມືຂາເຂົ້າ|មគ្គុទ្ទេសក៍មកដល់|Guía de llegada|Ankunftsführer|По прибытии
Arrival airport|Aéroport d’arrivée|到达机场|สนามบินปลายทาง|到着空港|Sân bay đến|ສະໜາມບິນຂາເຂົ້າ|អាកាសយានដ្ឋានមកដល់|Aeropuerto de llegada|Zielflughafen|Аэропорт прибытия
Local businesses|Commerces locaux|本地商家|ร้านค้าในพื้นที่|地元のお店|Cửa hàng địa phương|ຮ້ານທ້ອງຖິ່ນ|អាជីវកម្មក្នុងស្រុក|Comercios|Lokale Geschäfte|Местный бизнес
Local offers|Offres locales|本地优惠|ข้อเสนอใกล้คุณ|近くの特典|Ưu đãi địa phương|ຂໍ້ສະເໜີ|ការផ្ដល់ជូន|Ofertas locales|Angebote|Предложения
Tap the map or use GPS, then confirm.|Touchez la carte ou utilisez le GPS, puis confirmez.|点击地图或使用定位，然后确认。|แตะแผนที่หรือใช้ GPS แล้วยืนยัน|地図か現在地を選択して確認|Chạm bản đồ hoặc dùng GPS rồi xác nhận.|ແຕະແຜນທີ່ ຫຼື ໃຊ້ GPS ແລ້ວຢືນຢັນ|ចុចផែនទី ឬ GPS រួចបញ្ជាក់|Toca el mapa o usa GPS y confirma.|Karte oder GPS wählen und bestätigen.|Выберите на карте или по GPS.
How to use Jetgo|Mode d’emploi de Jetgo|使用指南|วิธีใช้ Jetgo|使い方|Cách dùng Jetgo|ວິທີໃຊ້ Jetgo|របៀបប្រើ Jetgo|Cómo usar Jetgo|Jetgo verwenden|Как пользоваться
Share a post|Partager une publication|分享帖子|แชร์โพสต์|投稿を共有|Chia sẻ bài viết|ແບ່ງປັນໂພສ|ចែករំលែកប្រកាស|Compartir publicación|Beitrag teilen|Поделиться
Arrivals & borders|Arrivées et frontières|抵达与入境|การมาถึงและชายแดน|到着・入国|Đến và nhập cảnh|ຂາເຂົ້າແລະຊາຍແດນ|ការមកដល់ និងព្រំដែន|Llegadas y fronteras|Ankunft und Grenzen|Прибытие и границы
Jetgo Personal|Espace personnel|个人中心|บัญชีส่วนตัว|個人ページ|Cá nhân|ສ່ວນຕົວ|ផ្ទាល់ខ្លួន|Mi Jetgo|Mein Jetgo|Мой Jetgo
Messages & stays|Messages et séjours|消息与住宿|ข้อความและที่พัก|メッセージ・宿泊|Tin nhắn và chỗ ở|ຂໍ້ຄວາມແລະທີ່ພັກ|សារ និងកន្លែងស្នាក់នៅ|Mensajes y estancias|Nachrichten und Aufenthalte|Сообщения и жильё
Jetgo Business|Espace professionnel|商户中心|ธุรกิจ|事業者向け|Doanh nghiệp|ທຸລະກິດ|អាជីវកម្ម|Negocios|Geschäftskonto|Для бизнеса
Offline Mandarin|Mandarin hors ligne|离线普通话|ภาษาจีนออฟไลน์|オフライン中国語|Tiếng Trung ngoại tuyến|ພາສາຈີນອອບລາຍ|ចិនក្រៅបណ្ដាញ|Mandarín sin conexión|Mandarin offline|Китайский офлайн
Travel search & history|Recherche et historique|旅行搜索与记录|ค้นหาและประวัติ|旅行検索と履歴|Tìm kiếm và lịch sử|ຊອກຫາແລະປະຫວັດ|ស្វែងរក និងប្រវត្តិ|Buscar e historial|Suche und Verlauf|Поиск и история
Saved places & offers|Lieux et offres enregistrés|收藏地点与优惠|สถานที่และข้อเสนอที่บันทึก|保存した場所と特典|Địa điểm và ưu đãi đã lưu|ສະຖານທີ່ທີ່ບັນທຶກ|ទីកន្លែងបានរក្សាទុក|Lugares y ofertas guardados|Orte und Angebote|Избранное
Offer alerts|Alertes de promotions|优惠通知|แจ้งเตือนข้อเสนอ|特典通知|Thông báo ưu đãi|ແຈ້ງເຕືອນ|ជូនដំណឹង|Avisos de ofertas|Angebotsmeldungen|Оповещения
City & location|Ville et position|城市与位置|เมืองและที่ตั้ง|都市・現在地|Thành phố và vị trí|ເມືອງແລະທີ່ຕັ້ງ|ទីក្រុង និងទីតាំង|Ciudad y ubicación|Stadt und Standort|Город и место
List or manage a business|Ajouter ou gérer un commerce|添加或管理商家|เพิ่มหรือจัดการธุรกิจ|店舗登録・管理|Thêm hoặc quản lý cửa hàng|ເພີ່ມຫຼືຈັດການຮ້ານ|បន្ថែម ឬគ្រប់គ្រងហាង|Gestionar un negocio|Geschäft verwalten|Управление бизнесом
Offline trip|Voyage hors ligne|离线行程|ทริปออฟไลน์|オフライン旅程|Chuyến đi ngoại tuyến|ແຜນອອບລາຍ|ដំណើរក្រៅបណ្ដាញ|Viaje sin conexión|Offline-Reise|Поездка офлайн
Install jetgo|Installer jetgo|安装 jetgo|ติดตั้ง jetgo|jetgo をインストール|Cài đặt jetgo|ຕິດຕັ້ງ jetgo|ដំឡើង jetgo|Instalar jetgo|jetgo installieren|Установить jetgo
Close|Fermer|关闭|ปิด|閉じる|Đóng|ປິດ|បិទ|Cerrar|Schließen|Закрыть`;
export const copy = {};
for (const row of rows.split("\n")) {
  const [key, ...translations] = row.split("|");
  "fr zh th ja vi lo km es de ru".split(" ").forEach((lang, index) => {
    (copy[lang] ??= {})[key] = translations[index];
  });
}
Object.assign(
  copy.fr,
  Object.fromEntries(
    `Your first choice sets the app language. Add two more for offers and map labels.|La première langue définit l’interface. Ajoutez deux langues pour les offres et la carte.
None|Aucune
Tap the map or use GPS, then confirm.|Touchez la carte ou utilisez le GPS, puis confirmez.
Finding your location…|Recherche de votre position…
Location unavailable. Choose a destination below.|Position indisponible. Choisissez une destination.
No close match. Choose a destination below.|Aucune destination proche. Choisissez une destination.
No match. Try another region or country.|Aucun résultat. Essayez une autre région ou un autre pays.
Search location|Rechercher un lieu
All cities and GPS|Toutes les villes et GPS
Locate me on map|Me situer sur la carte
Explore China|Explorer la Chine
Cities, sights & travel guides|Villes, sites et guides de voyage
Stays, stations & transfers|Hébergements, gares et transferts
Hotels, cafés & more|Hôtels, cafés et plus
How to use Jetgo|Mode d’emploi de Jetgo
Share a post|Partager une publication
Arrivals & borders|Arrivées et frontières
China arrivals & borders|Chine · Arrivées et frontières
Jetgo Personal|Espace personnel
Messages & stays|Messages et séjours
Jetgo Business|Espace professionnel
Jetgo Admin|Administration
Offline Mandarin|Mandarin hors ligne
Travel search & history|Recherche et historique
Saved places & offers|Lieux et offres enregistrés
Offer alerts|Alertes de promotions
City & location|Ville et position
List or manage a business|Ajouter ou gérer un commerce
Offline trip|Voyage hors ligne
Install jetgo|Installer jetgo
Classes|Ateliers
Markets|Marchés
See all|Tout voir
See less|Voir moins
Airport to|De l’aéroport à
Transport, SIM and money|Transport, carte SIM et argent
SIM, money & phrases|Carte SIM, argent et expressions
Directions ↗|Itinéraire ↗
Travel together|Voyager ensemble
Find local businesses in|Trouver des commerces à
Change city|Changer de ville
Group & direct chat|Discussions de groupe et privées
Travel buddy|Compagnon de voyage
Traveler exchange|Échanges entre voyageurs
Traveler plans|Formules voyageurs
Meet other travelers|Rencontrer d’autres voyageurs
Sign in to continue|Se connecter pour continuer
Six countries · Airport maps · Interface languages|Six pays · Cartes des aéroports · Langues de l’interface
Missing labels use on-device translation or free Groq. English is the fallback.|Les libellés manquants sont traduits sur l’appareil ou par Groq gratuit. À défaut, ils restent en anglais.
CHINA, ASIA & BEYOND|ASIE ET AU-DELÀ
Where|Où
next?|aller ensuite ?
Find a room, a local ride or your next train across Asia.|Trouvez une chambre, un trajet local ou votre prochain train en Asie.
Find a stay|Trouver un hébergement
City or neighborhood|Ville ou quartier
Adults|Adultes
Currency|Devise
Search hotels|Rechercher des hôtels
Search flights|Rechercher des vols
Search by destination|Rechercher par destination
All Asia|Toute l’Asie
India|Inde
Round trip|Aller-retour
One way|Aller simple
Multi-city|Multi-destinations
From|De
To|À
From station|Gare de départ
To station|Gare d’arrivée
Mobile data abroad|Données mobiles à l’étranger
Trip details|Détails du voyage
My trip|Mon voyage
MY TRIP ·|MON VOYAGE ·
days in|jours à
day in|jour à
Rail routes|Lignes ferroviaires
No matching listings in|Aucun résultat à
yet.|pour le moment.
Timeline|Programme
Find hotels|Trouver un hôtel
Save offline|Enregistrer hors ligne
Calendar|Calendrier
Save trip|Enregistrer le voyage
Travel details|Détails du voyage
Draft|Brouillon
Import a booking message|Importer un message de réservation
City|Ville
Starter schedule with general categories. Check local places and travel times before leaving.|Programme indicatif. Vérifiez les lieux et les temps de trajet avant de partir.
Arrival|Arrivée
Local time|Heure locale
Airport or station|Aéroport ou gare
Hotel or address|Hôtel ou adresse
Transfer|Transfert
Pace|Rythme
Back by|Retour avant
What do you enjoy?|Qu’aimez-vous faire ?
Nightlife|Vie nocturne
Arrival checklist|Liste d’arrivée
Check entry documents|Vérifier les documents d’entrée
Collect bags|Récupérer les bagages
Clear customs|Passer la douane
Find hotel transport|Trouver un transport vers l’hôtel
Practice airport phrases|Réviser les phrases de l’aéroport
Entry, transport & luggage|Entrée, transports et bagages
Compare an exchange quote|Comparer un taux de change
Day|Jour
time|heure locale
Check meaning|Vérifier le sens
Edit meaning|Modifier le sens
Edit original|Modifier le texte
Save on device|Enregistrer sur l’appareil
Show large|Agrandir
Slow|Lentement
Share or ask for help|Partager ou demander de l’aide
Phrasebook|Guide de conversation
AI translation|Traduction IA
Meaning|Sens
Speech may be processed by your browser’s provider. Review before sending.|Le fournisseur de votre navigateur peut traiter la voix. Vérifiez le texte avant l’envoi.
Filter|Filtrer
Food & Drinks|Boissons et restauration
Attractions|Attractions
Shops|Boutiques
Services|Services
Deals & reservations|Offres et réservations
Share checklist|Partager la liste
Airport & border guides|Guides des aéroports et frontières
IC card & cash|Carte de transport et espèces
THB cash & cards|Espèces en bahts et cartes
VND cash & cards|Espèces en dôngs et cartes
USD & Riel cash|Dollars et riels en espèces
LAK cash|Kips en espèces
e-Arrival & Visa|Déclaration d’arrivée et visa
Visa & Immigration|Visa et immigration
Immigration & e-Visa|Immigration et visa électronique
Free · 10 city or direct messages daily|Gratuit · 10 messages par jour
Plus · 50 and direct messaging|Plus · 50 et messagerie privée
Premium · 200 and the Insiders group|Premium · 200 et groupe Insiders
Custom · 500 daily|Sur mesure · 500 par jour
No charges. Plans are assigned by a local operator. Daily limits reset at midnight in China. Block unwanted contacts in chat.|Gratuit. Un opérateur local attribue les formules. Les quotas repartent à minuit en Chine. Bloquez les contacts indésirables dans la discussion.
Use a traveler account to join the|Utilisez un compte voyageur pour rejoindre la discussion de
conversation. Keep personal information out of public rooms. Messages are stored for up to 30 days.|. Évitez de partager des données personnelles en public. Les messages sont conservés jusqu’à 30 jours.
Local demo only. Use fictional data. Chat is not encrypted end to end. This is not an emergency monitoring service.|Démo locale. Utilisez des données fictives. Les échanges ne sont pas chiffrés de bout en bout. Ce service ne traite pas les urgences.
Install Jetgo|Installer Jetgo
Install app|Installer l’application
Updates and saved|Actualités et favoris
Updates|Actualités
Saved|Favoris
Full layout|Vue complète
Nearby places|Lieux proches
Travel alerts|Alertes de voyage
Grid|Grille
List|Liste
Layout|Affichage
Customise layout|Personnaliser l’affichage
Save layout|Enregistrer l’affichage
Reset|Réinitialiser
Business map ↗|Carte des commerces ↗
Show more|Voir plus
Show less|Voir moins
Expand|Développer
Collapse|Réduire
More across|Découvrir aussi
Stay in|Séjourner à
Sample|Exemple
Shopping|Achats
People|Personnes
Events|Événements
Offers|Offres
Hotels|Hôtels
Flights|Vols
Trains|Trains
Buses|Bus
Transfers|Transferts
Activities|Activités
Search|Rechercher
Return|Retour
Departure|Départ
Destination|Destination
Check-in|Arrivée
Check-out|Départ
Guests|Voyageurs
Rooms|Chambres
Travel history|Historique des voyages
All booking options|Toutes les réservations
Routes to explore|Itinéraires à découvrir
Personal|Personnel
Business|Professionnel
Inbox|Boîte de réception
Library|Bibliothèque
Sign out|Déconnexion
Email|E-mail
Password|Mot de passe
Create account|Créer un compte
Cancel|Annuler
Save|Enregistrer
Delete|Supprimer
Edit|Modifier
View vertically|Voir verticalement
Share|Partager
Directions|Itinéraire
straight line|à vol d’oiseau
Check your ticket and terminal. Compare public transport and official taxis at arrivals. Confirm the last departure before leaving.|Vérifiez votre billet et votre terminal. Comparez transports publics et taxis officiels à l’arrivée. Vérifiez l’heure du dernier départ.
Landed|Atterrissage
Immigration|Contrôle des passeports
Immigration & Customs|Immigration et douane
Collect luggage|Récupérer les bagages
Get connected|Se connecter
Set up payments|Préparer ses moyens de paiement
Reach your hotel|Rejoindre l’hôtel
Conversation|Conversation
Camera|Caméra
Offline|Hors ligne
Practice|Entraînement
Quiz|Quiz
History|Historique
Speak or type in|Parler ou écrire en
Reference language|Langue de référence
Your words|Votre texte
Tap to speak|Appuyer pour parler
Copy|Copier
Undo|Annuler
Clear|Effacer
Listen|Écouter
Translate ↵|Traduire ↵
Translate again ↵|Retraduire ↵
Talk in|Parler en
Airport phrases ·|Phrases à l’aéroport ·
Speak to a local|Parler à un habitant
Face to face|Face à face
Photo & video|Photo et vidéo
Translate the reply into|Traduire la réponse en
Chinese|Chinois
Mandarin|Mandarin
Japanese|Japonais
Vietnamese|Vietnamien
Thai|Thaï
Lao|Lao
Khmer|Khmer`
      .split("\n")
      .map((row) => row.split("|")),
  ),
);

Object.assign(copy.fr, {
  "Follow arrivals signs and check the terminal map before leaving baggage claim.":
    "Suivez les panneaux des arrivées et consultez le plan avant de quitter la salle des bagages.",
  "Have your passport and Visit Japan Web QR codes ready for both immigration and customs lanes.":
    "Préparez votre passeport et, si vous avez utilisé Visit Japan Web, vos codes QR.",
  "Keep your baggage claim tag handy. Takuhaibin luggage forwarding counters can send suitcases straight to your hotel.":
    "Gardez votre reçu bagages. Demandez au comptoir de livraison si vous pouvez envoyer vos valises à l’hôtel.",
  "Activate your travel eSIM before stepping out, or pick up a physical SIM/pocket Wi-Fi at the arrivals hall.":
    "Activez votre eSIM ou cherchez une carte SIM ou un routeur Wi-Fi aux arrivées.",
  "Load Suica, PASMO or ICOCA on Apple Wallet or grab a physical Welcome Suica card, plus some JPY notes from a 7-Eleven ATM.":
    "Renseignez-vous sur les cartes Suica, PASMO ou ICOCA et gardez quelques yens en espèces.",
  "Check rail or bus departures at the airport. Show your destination in Japanese at the taxi stand.":
    "Vérifiez les horaires des trains et bus. Montrez votre adresse en japonais au chauffeur.",
  "Follow Immigration signs at Suvarnabhumi (BKK), Don Mueang (DMK), Phuket (HKT) or Chiang Mai (CNX).":
    "Suivez les panneaux de contrôle des passeports à votre arrivée en Thaïlande.",
  "Confirm your passport validity (6+ months), return ticket and hotel address before queuing.":
    "Vérifiez les conditions d’entrée auprès des autorités. Préparez votre billet retour et l’adresse de votre hôtel.",
  "Check the carousel screen; exit through the green lane if you have nothing to declare.":
    "Consultez les écrans pour le tapis à bagages et suivez les consignes de la douane.",
  "Activate an eSIM or buy a tourist SIM from AIS, True or dtac in the arrivals hall (bring your passport).":
    "Activez une eSIM ou présentez votre passeport au comptoir d’un opérateur local.",
  "ATMs are available in arrivals; carry small THB notes for markets, street food and local taxis.":
    "Prévoyez de petites coupures en bahts pour les marchés et les taxis.",
  "Check official taxi or shuttle signs. At BKK, compare the Airport Rail Link.":
    "Suivez les panneaux des taxis et navettes officiels. À BKK, comparez le train Airport Rail Link.",
  "Head straight to Immigration at Noi Bai (HAN), Tan Son Nhat (SGN) or Da Nang (DAD).":
    "Suivez les panneaux de contrôle des passeports à votre arrivée au Vietnam.",
  "Keep a printed copy of your Vietnam e-Visa letter alongside your passport for fast verification.":
    "Si vous avez un visa électronique, gardez une copie imprimée avec votre passeport.",
  "Hold onto your checked-bag sticker until you clear the exit door.":
    "Gardez le reçu bagages jusqu’à la sortie.",
  "Use a Vietnam eSIM or buy a Viettel/Vinaphone SIM inside the terminal before leaving.":
    "Activez votre eSIM ou cherchez un comptoir Viettel ou Vinaphone dans le terminal.",
  "Small cafés and street stalls prefer VND cash; watch the zeros on 20,000 vs. 500,000 notes.":
    "Prévoyez des dôngs pour les petites dépenses. Vérifiez les zéros sur les billets.",
  "Book Grab in-app or use official Mai Linh / Vinasun taxi counters at the curb to avoid unofficial touts.":
    "Cherchez le point de prise en charge de votre application ou un comptoir de taxis officiel.",
  "Follow arrival signs at Siem Reap-Angkor (SAI) or Phnom Penh (KTI).":
    "Suivez les panneaux des arrivées à Siem Reap (SAI) ou Phnom Penh (KTI).",
  "Submit the official Cambodia e-Arrival card before landing and bring crisp USD bills if getting Visa on Arrival.":
    "Consultez le portail officiel Cambodia e-Arrival pour les formalités correspondant à votre voyage.",
  "Double-check your bag tag and exit into the main arrivals concourse.":
    "Vérifiez l’étiquette de vos bagages avant de rejoindre le hall des arrivées.",
  "Pick up a Smart, Cellcard or Metfone tourist SIM (passport required) or activate your eSIM.":
    "Présentez votre passeport chez Smart, Cellcard ou Metfone, ou activez votre eSIM.",
  "Crisp, untorn USD bills are widely used alongside Cambodian Riel (KHR) for small change.":
    "Prévoyez des riels et vérifiez la devise avant de payer.",
  "Use the official airport shuttle bus (from SAI to Siem Reap town), PassApp, Grab or licensed taxi desk.":
    "Vérifiez la navette de Siem Reap à SAI, les applications locales ou le comptoir officiel des taxis.",
  "Arrive at Wattay International (VTE) or Luang Prabang (LPQ), or clear border rail checks via the Laos-China Railway.":
    "À Wattay (VTE) ou Luang Prabang (LPQ), suivez les panneaux des arrivées.",
  "Carry your e-Visa printout or cash/photo if applying for Visa on Arrival where eligible.":
    "Consultez les conditions d’entrée officielles et préparez vos documents de visa si nécessaire.",
  "Wait at the baggage belt and confirm your exit slip.":
    "Repérez le tapis à bagages de votre vol et vérifiez les formalités de sortie.",
  "Activate an eSIM or buy a Unitel / Lao Telecom SIM at the small terminal kiosk.":
    "Activez une eSIM ou cherchez les comptoirs Unitel ou Lao Telecom.",
  "Withdraw Lao Kip (LAK) at an airport ATM—cash is essential for cafés, night markets and local transport.":
    "Prévoyez des kips pour les cafés, les marchés de nuit et les transports locaux.",
  "Purchase a fixed-price taxi coupon inside the terminal or use the Loca ride-hailing app.":
    "Demandez le tarif au comptoir des taxis du terminal ou comparez avec l’application Loca.",
});

for (const line of "Arrival checklist|Liste d’arrivée|到达清单|รายการเมื่อมาถึง|到着チェックリスト|Danh sách khi đến|ລາຍການຂາເຂົ້າ|បញ្ជីពេលមកដល់\nChange|Modifier|更改|เปลี่ยน|変更|Thay đổi|ປ່ຽນ|ផ្លាស់ប្តូរ\nGet connected|Se connecter|连接网络|เชื่อมต่ออินเทอร์เน็ต|ネット接続|Kết nối mạng|ເຊື່ອມຕໍ່|ភ្ជាប់អ៊ីនធឺណិត\nDo you have internet?|Avez-vous accès à Internet ?|您能上网吗？|มีอินเทอร์เน็ตไหม|ネットに接続済みですか？|Bạn có mạng không?|ມີອິນເຕີເນັດບໍ?|មានអ៊ីនធឺណិតទេ?\nI’m connected|Je suis en ligne|已连接|เชื่อมต่อแล้ว|接続済み|Đã kết nối|ເຊື່ອມຕໍ່ແລ້ວ|បានភ្ជាប់\nFind an eSIM|Trouver une eSIM|查找 eSIM|หา eSIM|eSIMを探す|Tìm eSIM|ຊອກຫາ eSIM|រក eSIM\nImmigration|Immigration|入境检查|ตรวจคนเข้าเมือง|入国審査|Nhập cảnh|ກວດຄົນເຂົ້າເມືອງ|អន្តោប្រវេសន៍\nBags & customs|Bagages et douane|行李与海关|สัมภาระและศุลกากร|荷物と税関|Hành lý và hải quan|ກະເປົາແລະພາສີ|អីវ៉ាន់ និងគយ\nYour hotel|Votre hôtel|您的酒店|โรงแรมของคุณ|宿泊先|Khách sạn|ໂຮງແຮມ|សណ្ឋាគារ\nGetting there|Trajet|交通|การเดินทาง|移動手段|Di chuyển|ການເດີນທາງ|ការធ្វើដំណើរ\nFind food|Où manger|寻找美食|หาร้านอาหาร|食事を探す|Tìm quán ăn|ຊອກຫາອາຫານ|រកអាហារ\nPlan your stay|Organiser votre séjour|规划行程|วางแผนการพัก|滞在計画|Lên lịch trình|ວາງແຜນ|រៀបគម្រោង\nPhrases|Phrases|常用语|วลี|会話|Mẫu câu|ປະໂຫຍກ|ឃ្លា\nShare|Partager|分享|แชร์|共有|Chia sẻ|ແບ່ງປັນ|ចែករំលែក\nPlan trip|Planifier|规划|วางแผน|旅程|Lên kế hoạch|ວາງແຜນ|រៀបផែនការ\nDone|Terminé|完成|เสร็จ|完了|Xong|ສຳເລັດ|រួចរាល់\nSkip for now →|Passer →|跳过 →|ข้าม →|スキップ →|Bỏ qua →|ຂ້າມ →|រំលង →".split(
  "\n",
)) {
  const [key, ...words] = line.split("|");
  "fr zh th ja vi lo km".split(" ").forEach((lang, i) => {
    copy[lang][key] = words[i];
  });
}
Object.assign(copy.fr, {
  "Open Wi-Fi settings and look for AOT Airport Free Wi-Fi by NT. Confirm the name on airport signs, then follow the sign-in page.":
    "Ouvrez les réglages Wi-Fi et cherchez AOT Airport Free Wi-Fi by NT. Vérifiez le nom sur les panneaux, puis suivez la page de connexion.",
  "Check the Wi-Fi name on airport signs. Join in phone settings and open the sign-in page, or ask at the SIM counter.":
    "Vérifiez le nom du Wi-Fi sur les panneaux. Connectez-vous dans les réglages ou demandez au comptoir des cartes SIM.",
  "Ask for Wi-Fi in": "Demander le Wi-Fi en",
  "Passport country or region": "Pays ou région du passeport",
  "Flying from": "Pays de départ",
  "Choose a country or region": "Choisir un pays ou une région",
  "Arrival form": "Formulaire d’arrivée",
  "Visa & stay rules": "Visa et durée du séjour",
  "Next stop": "Prochaine étape",
  "Arrival date": "Date d’arrivée",
  Days: "Jours",
  "Build my trip": "Créer mon voyage",
  Beaches: "Plages",
  Hills: "Collines",
  Hello: "Bonjour",
  "Where can I use Wi-Fi?": "Où puis-je utiliser le Wi-Fi ?",
  "Please take me to this address.": "Veuillez me conduire à cette adresse.",
  "Thank you": "Merci",
  "Mark incomplete": "Marquer comme à faire",
  Checklist: "Liste",
  "Open Translate": "Ouvrir le traducteur",
  "Reset progress": "Réinitialiser",
  "Ask jetgo AI": "Demander à l’IA jetgo",
});

import { core } from "../../modules/translation/core.mjs";
import { italian } from "./italian.js";
for (const [lang, labels] of Object.entries(core))
  copy[lang] = { ...labels, ...copy[lang] };
Object.assign(copy.it, italian);
