import AIControl from "./AIControl";
import { Arrival } from "./Discover";
import { guideFor } from "../../modules/journey/markets.mjs";
import React, { useState, useEffect } from "react";
import { api, languages } from "./shared";
import { ProfileEditor, ProfileReviews } from "./Profiles";
import { PartnerDesk } from "./China";
import PartnerMail from "./PartnerMail";
import Earnings from "./Earnings";
import { Inbox, Contact } from "./Stay";
import { cityNames, info } from "../../modules/journey/china.mjs";
import { directions } from "../../modules/journey/atlas.mjs";
import {
  Bed,
  MapPin,
  Train,
  Car,
  Ticket,
  SimCard,
  Buildings,
  ChatCircleDots,
  Translate,
  Storefront,
} from "@phosphor-icons/react";
const Library = React.lazy(() => import("./Library"));
const hubs = {
  Shanghai: [
    "Pudong · PVG",
    "上海浦东国际机场",
    "Hongqiao railway",
    "上海虹桥站",
    "Check which airport your ticket names. Hongqiao rail and Pudong airport are separate stops.",
  ],
  Beijing: [
    "Capital · PEK",
    "北京首都国际机场",
    "Daxing · PKX",
    "北京大兴国际机场",
    "Match PEK or PKX before arranging a pickup. Confirm the terminal with the driver.",
  ],
  Shenzhen: [
    "Bao’an · SZX",
    "深圳宝安国际机场",
    "Futian railway",
    "福田站",
    "Futian station and Futian Port are distinct. Show the Chinese name before boarding a taxi.",
  ],
  Guangzhou: [
    "Baiyun · CAN",
    "广州白云国际机场",
    "Guangzhou South",
    "广州南站",
    "For a trade fair, confirm the entrance and exhibition hall before leaving the station.",
  ],
  Chengdu: [
    "Tianfu · TFU",
    "成都天府国际机场",
    "Shuangliu · CTU",
    "成都双流国际机场",
    "Confirm the airport code first. Ask the hotel which pickup point serves your terminal.",
  ],
  Chongqing: [
    "Jiangbei · CKG",
    "重庆江北国际机场",
    "Chongqing North",
    "重庆北站",
    "Ask for the street-level hotel entrance. Different exits can be on different levels.",
  ],
  Kunming: [
    "Changshui · KMG",
    "昆明长水国际机场",
    "Kunming South",
    "昆明南站",
    "For Laos connections, check the exact departure station and international boarding instructions.",
  ],
  "Xi’an": [
    "Xianyang · XIY",
    "西安咸阳国际机场",
    "Xi’an North",
    "西安北站",
    "Confirm whether your train uses Xi’an North or the central station.",
  ],
  Hangzhou: [
    "Xiaoshan · HGH",
    "杭州萧山国际机场",
    "Hangzhou East",
    "杭州东站",
    "Ask your accommodation for its nearest metro exit before transferring.",
  ],
  Guilin: [
    "Liangjiang · KWL",
    "桂林两江国际机场",
    "Guilin North",
    "桂林北站",
    "Confirm your onward transfer for Yangshuo before buying a rail ticket.",
  ],
  Zhuhai: [
    "Jinwan · ZUH",
    "珠海金湾机场",
    "Gongbei Port",
    "拱北口岸",
    "Check the exact crossing and opening hours before setting out for Macau.",
  ],
  Nanjing: [
    "Lukou · NKG",
    "南京禄口国际机场",
    "Nanjing South",
    "南京南站",
    "Check whether your hotel pickup is at Nanjing or Nanjing South.",
  ],
};
const borders = [
  [
    "Hong Kong → Shenzhen",
    "West Kowloon → Futian or Shenzhen North",
    "Shenzhen",
    "香港西九龙站",
    "Check your departure gate and both clearance procedures at West Kowloon. Keep your travel document handy. Match the destination station with your pickup.",
    "https://www.highspeed.mtr.com.hk/en/guide/destination.html",
    "Hong Kong",
  ],
  [
    "China → Laos",
    "Kunming → Mohan → Boten → Vientiane",
    "Mohan",
    "磨憨站",
    "Check the international service with China Railway. Follow staff instructions at Mohan and Boten. Verify Lao entry eligibility separately and keep onward details offline.",
    "https://www.12306.cn/en/index.html",
    "Kunming",
  ],
  [
    "Hong Kong → Zhuhai",
    "Hong Kong Port → bridge → Zhuhai Port",
    "Zhuhai",
    "港珠澳大桥珠海公路口岸",
    "Check the shuttle service and the correct arrival port. Verify clearance hours before booking a late pickup.",
    "https://www.hzmb.gov.hk/en/",
    "Hong Kong",
  ],
  [
    "Zhuhai → Macau",
    "Gongbei → Border Gate",
    "Zhuhai",
    "拱北口岸",
    "Confirm eligibility, crossing hours and the onward bus or taxi pickup with the Macau authorities.",
    "https://www.gov.mo/en/",
    "Macau",
  ],
];
const leads = [
  [
    "Shenzhen",
    "Sheraton Shenzhen Futian",
    "English mentioned in guest feedback",
    "https://www.booking.com/hotel/cn/sheraton-shenzhen-futian.html",
  ],
  [
    "Shenzhen",
    "IntercityHotel Futian Huanggang",
    "Front desk lists English",
    "https://intercityhotelshenzhen.com/faqs/",
  ],
  [
    "Kunming",
    "Upland International Youth Hostel",
    "English mentioned in guest feedback",
    "https://www.booking.com/hotel/cn/kunming-upland-international-youth.html",
  ],
  [
    "Mohan",
    "Yilong International Hotel",
    "Station area · language unconfirmed",
    "https://www.trip.com/hotels/mengla-hotel-detail-136060656/yilong-international-hotel/",
  ],
];
const external = (url, title) => (
  <a href={url} target="_blank" rel="noreferrer">
    {title} ↗
  </a>
);
function Nearby({ city }) {
  return (
    <div className="cnTools">
      {[
        ["Food", "美食"],
        ["Buses", "汽车站"],
        ["Taxi", "出租车候车点"],
        ["Luggage storage", "行李寄存"],
        ["SIM shops", "中国移动营业厅"],
        ["Pharmacies", "药店"],
        ["Hospitals", "医院"],
        ["ATMs", "自动取款机"],
      ].map(([en, zh]) => (
        <React.Fragment key={en}>
          {external(directions(city, zh).AMap, en)}
        </React.Fragment>
      ))}
    </div>
  );
}
function China({
  city,
  open,
  chooseArea,
  bookChina,
  profiles,
  user,
  onThread,
}) {
  const h = hubs[city];
  const [filter, narrow] = useState(""),
    [language, choose] = useState("");
  const stays = profiles.filter(
    (p) =>
      ["bnb", "hotel", "hostel"].includes(p.type) &&
      (!filter || filter === p.type) &&
      (!language ||
        p.languages?.toLowerCase().includes(language.toLowerCase())),
  );
  return (
    <>
      <div className="cnBanner">
        <small>CHINA / {info[city]?.region}</small>
        <h1>
          {city} · {info[city]?.zh}
        </h1>
        <button onClick={() => open("Location")}>
          <MapPin /> Change destination · {cityNames.length} places
        </button>
      </div>
      <div className="cnScroll">
        {Object.keys(hubs).map((c) => (
          <button
            key={c}
            aria-pressed={city === c}
            onClick={() => chooseArea(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="cnTiles">
        {[
          ["Hotels", Bed],
          ["Trains", Train],
          ["Transfers", Car],
          ["Activities", Ticket],
          ["eSIM", SimCard],
          ["Buses", Buildings],
        ].map(([x, I]) => (
          <button key={x} onClick={() => bookChina(city, x)}>
            <I weight="duotone" />
            {x}
          </button>
        ))}
      </div>
      <div className="cnGrid">
        <section>
          <h2>Arrival guide</h2>
          <p>
            {h
              ? h[4]
              : "Confirm the station or terminal on your ticket and ask for your hotel address in Chinese."}
          </p>
          {h &&
            [0, 2].map((i) => (
              <div className="cnStop" key={i}>
                <b>
                  {h[i]} · {h[i + 1]}
                </b>
                <div>
                  {external(directions(city, h[i + 1]).AMap, "AMap")} ·{" "}
                  {external(directions(city, h[i + 1]).Baidu, "Baidu")}
                </div>
              </div>
            ))}
          <ol>
            <li>
              {external("https://en.nia.gov.cn/", "Verify entry rules")} for
              your passport and route. Save booking details before departure.
            </li>
            <li>
              Follow arrivals signs for clearance, baggage and customs. Ask at
              the airport information counter for SIM and transport desks.
            </li>
            <li>
              Confirm the pickup point and fare. Show your driver the Chinese
              address and check the hotel’s arrival hours.
            </li>
          </ol>
          <button className="primary" onClick={() => open("Library")}>
            Download Mandarin phrases
          </button>
        </section>
        <section>
          <h2>Find nearby on AMap</h2>
          <Nearby city={city} />
          <h3>Local stays</h3>
          <div className="cnPair">
            <select
              aria-label="Stay type"
              value={filter}
              onChange={(e) => narrow(e.target.value)}
            >
              <option value="">All stays</option>
              <option value="hotel">Hotels</option>
              <option value="hostel">Hostels</option>
              <option value="bnb">Homestays</option>
            </select>
            <input
              aria-label="Staff language"
              placeholder="Staff language"
              value={language}
              onChange={(e) => choose(e.target.value)}
            />
          </div>
          {stays.map((p) => (
            <article className="cnRoom" key={p.id}>
              <b>{p.name}</b>
              <p>{p.address}</p>
              <Contact {...{ p, user, open, onThread }} />
            </article>
          ))}
          {!stays.length && (
            <p>
              No matching published Jetgo stays here yet. Check provider
              listings for more options.
            </p>
          )}
          <div className="cnTools">
            <button onClick={() => bookChina(city)}>Search hotels →</button>
            <button onClick={() => open("Businesses")}>Business map</button>
          </div>
        </section>
      </div>
      <h2>Border connections</h2>
      <p>
        Planning notes only. Confirm documents, crossing hours and departures
        with both jurisdictions before travel.
      </p>
      <div className="cnGrid">
        {borders.map(([title, route, place, zh, tip, url, from]) => (
          <section key={title}>
            <small>{zh}</small>
            <h3>{title}</h3>
            <b>{route}</b>
            <p>{tip}</p>
            {external(url, "Official information")}
            <div className="cnTools">
              <button onClick={() => bookChina(place)}>
                Hotels in {place}
              </button>
              <button
                onClick={() =>
                  bookChina(
                    place === "Mohan"
                      ? "Vientiane"
                      : place === "Zhuhai" && from === "Macau"
                        ? "Macau"
                        : place,
                    place === "Zhuhai" ? "Buses" : "Trains",
                    from === "Macau" ? "Zhuhai" : from,
                  )
                }
              >
                Plan connection
              </button>
            </div>
          </section>
        ))}
      </div>
      <h2>Stays along these routes</h2>
      <p>
        Independent leads. Confirm current prices, staff language and arrival
        times directly. No partnership is implied.
      </p>
      <div className="cnGrid">
        {leads.map(([c, n, note, url]) => (
          <section key={n}>
            <small>{c}</small>
            <h3>{external(url, n)}</h3>
            <p>{note}</p>
          </section>
        ))}
      </div>
    </>
  );
}

import { CampaignEditor } from "./Campaigns";
function Admin(props) {
  const [tab, select] = useState("Overview"),
    [status, show] = useState(null),
    [err, say] = useState("");
  useEffect(() => {
    api("mail", { action: "status" })
      .then(show)
      .catch((e) => say(e.message));
  }, [tab]);
  const nav = [
    "Overview",
    "AI Control Centre",
    "Campaigns",
    "Partners",
    "Partner mail",
    "Listings",
    "Stay requests",
    "Support inbox",
    "Earnings",
    "Mail accounts",
  ];
  return (
    <div className="cnAdmin">
      <aside>
        <h2>
          jetgo <small>ADMIN</small>
        </h2>
        {nav.map((n) => (
          <button key={n} aria-pressed={tab === n} onClick={() => select(n)}>
            {n}
          </button>
        ))}
      </aside>
      <section>
        <p role="status">{err}</p>
        {tab === "AI Control Centre" && <AIControl />}
        {tab === "Campaigns" && <CampaignEditor />}
        {tab === "Overview" && status && (
          <>
            <small>CHINA / OPERATIONS</small>
            <h1>Partner workspace</h1>
            <div className="cnTiles">
              {[
                [status.published, "Published", "Listings"],
                [status.pending, "For review", "Listings"],
                [
                  status.stays.find((x) => x.status === "Pending")?.n || 0,
                  "Stay requests",
                  "Stay requests",
                ],
              ].map(([n, t, to]) => (
                <button key={t} onClick={() => select(to)}>
                  <strong>{n}</strong>
                  {t}
                </button>
              ))}
            </div>
            <h3>Start here</h3>
            <ol>
              <li>
                Review submitted facilities and their room terms under Listings.
              </li>
              <li>Record partner permissions and manage plans in Partners.</li>
              <li>
                Prepare Chinese invitations in Partner mail. Verify opt-outs
                before sending.
              </li>
              <li>
                Handle traveler questions and reconcile supplier statements.
              </li>
            </ol>
            <button className="primary" onClick={() => select("Partner mail")}>
              Open partner mail →
            </button>
          </>
        )}
        {tab === "Partners" && <PartnerDesk />}
        {tab === "Partner mail" && status && (
          <PartnerMail status={status} manage={() => select("Partners")} />
        )}
        {tab === "Listings" && (
          <>
            <h2>Listings</h2>
            <p>
              Verify operator, address, room rates, staff claims and media
              rights before approving.
            </p>
            <ProfileReviews />
          </>
        )}
        {tab === "Stay requests" && (
          <>
            <h2>Stay requests</h2>
            <p>
              Only the guest and host can read their messages. Hosts confirm
              inventory from Jetgo Business.
            </p>
            {status?.stays.map((r) => (
              <p className="cnRoom" key={r.status}>
                {r.status} · {r.n}
              </p>
            ))}
            {!status?.stays.length && <p>No stay requests yet.</p>}
          </>
        )}
        {tab === "Support inbox" && <Inbox {...props} initial={null} />}
        {tab === "Earnings" && <Earnings />}
        {tab === "Mail accounts" && (
          <>
            <h2>Mail accounts</h2>
            <p>
              {status?.ready
                ? "Sender configured · " +
                  status.from +
                  " · Replies to " +
                  status.reply
                : "Delivery disabled"}
            </p>
            <ol>
              <li>
                Verify your sender domain with Resend. Set up a monitored inbox
                for replies.
              </li>
              <li>
                Set RESEND_API_KEY, JETGO_MAIL_FROM and JETGO_MAIL_REPLY as
                server environment variables and redeploy.
              </li>
              <li>
                Use a consenting test contact. Check arrival and reply routing
                before approving invitations.
              </li>
              <li>
                Record opt-outs immediately in Partners. Paste redacted replies
                there for AI classification.
              </li>
            </ol>
            <p>
              20 attempts per day, one per address each week. Accepted means the
              provider accepted the request. Delivery and incoming replies must
              be checked separately.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
export default function Portal(props) {
  const { page, user, open, langs } = props,
    admin = user?.user.role === "reviewer";
  return (
    <main className="cnPortal">
      <div className="cnSwitch">
        {[
          "China",
          "Personal",
          "Business",
          "Inbox",
          "Library",
          ...(admin ? ["Admin"] : []),
        ].map((n) => (
          <button key={n} aria-pressed={page === n} onClick={() => open(n)}>
            {n === "China" ? guideFor(props.city)?.name || n : n}
          </button>
        ))}
      </div>
      {page === "China" &&
        (guideFor(props.city) ? (
          <Arrival
            onAirport={props.onAirport}
            key={props.city}
            city={props.city}
            open={open}
            owner={user?.user?.id || "guest"}
            initial
          />
        ) : (
          <China {...props} />
        ))}
      {page === "Admin" &&
        (admin ? (
          <Admin {...props} />
        ) : (
          <section>
            <h2>Staff access required</h2>
            {!user && <button onClick={() => open("Sign in")}>Sign in</button>}
          </section>
        ))}
      {page === "Inbox" && (
        <section>
          <Inbox {...props} />
        </section>
      )}
      {page === "Business" && (
        <>
          <div className="cnBanner">
            <small>JETGO BUSINESS / 商家入驻</small>
            <h1>Welcome guests in their language.</h1>
            <button onClick={() => open("Business profile")}>
              <Storefront />
              {user ? "Edit your listing" : "Create a business profile"}
            </button>
          </div>
          <div className="cnGrid">
            <section>
              <small>01 · LIST</small>
              <h2>Build a storefront</h2>
              <p>
                Add your public address, opening hours, photos, videos, social
                accounts and available languages. Submit for review before
                appearing on the map.
              </p>
              <button onClick={() => open("Business profile")}>
                Manage profile →
              </button>
            </section>
            <section>
              <small>02 · HOST</small>
              <h2>Rooms & guest chat</h2>
              <p>
                Set rates in yuan, stock per night and cancellation terms. A
                request becomes a stay only after your confirmation.
              </p>
              <button onClick={() => open("Inbox")}>Guest requests →</button>
            </section>
            <section>
              <small>03 · GROW</small>
              <h2>Partner benefits</h2>
              <p>
                Answer questions in Mandarin and reach visitors who choose your
                area. Approved merchants can offer coupons. Traveler locations
                and contact lists stay private.
              </p>
              <button onClick={() => open(user ? "Account" : "Sign in")}>
                Account & offers →
              </button>
            </section>
            <section>
              <small>04 · SUPPORT</small>
              <h2>商家合作</h2>
              <p>
                免费创建商家主页，展示房型、服务和营业时间。审核通过后，您可以接收咨询并确认住宿申请。优惠推广需另行开通。
              </p>
              <button onClick={() => open("Inbox")}>Contact support →</button>
            </section>
          </div>
          {user && (
            <details>
              <summary>Listing & views</summary>
              <ProfileEditor {...props} />
            </details>
          )}
        </>
      )}
      {page === "Personal" && (
        <>
          <div className="cnBanner">
            <small>JETGO PERSONAL</small>
            <h1>{user ? user.user.handle : "Your travel space"}</h1>
            <button onClick={() => open(user ? "Account" : "Sign in")}>
              {user ? "Manage account" : "Sign in or register"}
            </button>
          </div>
          <div className="cnGrid">
            {[
              [
                "Inbox",
                "Messages & stays",
                "Track room requests, ask a host or contact support.",
              ],
              ["Trip", "Travel plans", "Plan stops, maps and return journeys."],
              [
                "Saved",
                "Saved places",
                "Find bookmarked businesses and offers.",
              ],
              [
                "Library",
                "Offline Mandarin",
                "Manage downloads, favorites and learned phrases.",
              ],
              [
                "Languages",
                "Language preferences",
                langs.map((k) => languages[k]).join(" · "),
              ],
              ["Offer alerts", "Nearby offers", "Control location and alerts."],
              ["Book", "Booking history", "Open your saved provider searches."],
              [
                "Offline trip",
                "Offline trip",
                "View or remove the itinerary on this device.",
              ],
            ].map(([k, title, copy]) => (
              <section key={k}>
                <button onClick={() => open(k)}>{title} →</button>
                <p>{copy}</p>
              </section>
            ))}
          </div>
        </>
      )}
      {page === "Library" && <Library />}
    </main>
  );
}
