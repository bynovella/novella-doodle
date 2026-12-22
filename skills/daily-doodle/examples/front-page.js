// A made-up day at a made-up shop app. Render with W=1400 H=800. Four theme panels each play a beat in turn.
length(9.6);
title("What changed on main · today", { y: 54, size: 38 });

const P = (i, headline, foot) => panel({ x: i % 2 ? 710 : 20, y: i < 2 ? 85 : 390, w: 670, h: 290, headline, foot });
const at0 = (i) => 0.8 + i * 1.9;
const spot = (p, i) => { at(at0(i), tween(p, { lit: 1 }, 0.25)); at(at0(i) + 1.65, tween(p, { lit: 0 }, 0.25)); };

// 1 · receipts are sent by a background job, not the checkout page
const p1 = P(0, "feat(checkout): receipts get a robot", "#101 #104 · Sam");
const buyer = user({ x: 120, y: 300, scale: 0.65 });
const mail = envelope({ x: 250, y: 240, scale: 0.65, label: "receipt" });
const bot = robot({ x: 510, y: 330, scale: 0.75, badge: "MAILER" });
const zip = sfx({ x: 380, y: 170, text: "ZIP!", size: 34 });
spot(p1, 0);
at(at0(0) + 0.2, moveTo(mail, 420, 240, 0.6, ease.in), popIn(zip));
at(at0(0) + 0.9, mood(bot, "happy"), set(bot, { arms: "up" }), pose(buyer, "cheer"), mood(buyer, "happy"));

// 2 · search answers faster
const p2 = P(1, "perf(search): no more coffee breaks", "#98 #103 · Priya");
const dev2 = developer({ x: 830, y: 300, scale: 0.65 });
const wait = tag({ x: 1140, y: 220, text: "4 s", color: "#d32f2f", scale: 1.8 });
const pow = burst({ x: 1305, y: 215, text: "POW!", size: 52 });
spot(p2, 1);
at(at0(1) + 0.2, shake(wait, 0.4, 6));
at(at0(1) + 0.6, swapText(wait, "0.2 s", 0.35), set(wait, { color: "#2e7d32" }));
at(at0(1) + 1.0, popIn(pow), pose(dev2, "cheer"), mood(dev2, "happy"));

// 3 · prices live in one table instead of two
const p3 = P(2, "refactor(prices): one table, not two", "#99 #100 #105 · Leo");
const old = doc({ x: 170, y: 545, scale: 0.75, title: "OLD", lines: 3 });
const keep = doc({ x: 480, y: 545, scale: 0.75, title: "PRICES", lines: 3 });
const ok = mark({ x: 610, y: 545, kind: "check", size: 26 });
spot(p3, 2);
at(at0(2) + 0.2, moveTo(old, 480, 545, 0.6, ease.in));
at(at0(2) + 0.8, hide(old), wiggle(keep, 0.4, 6));
at(at0(2) + 1.1, draw(ok, 0.3));

// 4 · the alarm only rings for real errors
const p4 = P(3, "fix(alerts): fewer false alarms", "#102 · Mia");
const alarm = bell({ x: 850, y: 535, scale: 1.1 });
const count = badge({ x: 915, y: 470, n: "99" });
const dev4 = developer({ x: 1200, y: 605, scale: 0.65, facing: -1, mood: "shock" });
spot(p4, 3);
at(at0(3) + 0.2, ring(alarm, 0.6));
at(at0(3) + 0.8, swapText(count, "1", 0.35, "n"));
at(at0(3) + 1.1, mood(dev4, "happy"), pose(dev4, "cheer"));

const also = panel({ x: 20, y: 695, w: 1360, h: 85 });
text({ x: 700, y: 746, size: 21, text: "ALSO: dark mode remembers you (#97) · the footer finally says the right year (#106)" });
at(8.5, tween(also, { lit: 1 }, 0.25));
at(9.3, tween(also, { lit: 0 }, 0.25));
