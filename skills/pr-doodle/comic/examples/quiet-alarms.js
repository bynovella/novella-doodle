// 4 panels (render with panels 4): an expected form skip stops ringing the error alarm.
const P = strip("fix(alarms): fewer false fire alarms");

// 1 · setup: a user skips a field
const a = P(0, "A user skips a field");
user({ ...a.at(130, 315), scale: 0.8, pose: "shrug" });
bubble({ ...a.at(155, 100), w: 190, text: "eh, later" });
doc({ ...a.at(400, 215), scale: 0.8, title: "FORM", lines: 3 });
mark({ ...a.at(400, 215), kind: "x", size: 26 });
stampLabel({ ...a.at(450, 65), text: "BEFORE", tilt: -8 });

// 2 · consequence: it lands as an app error and the alarm rings
const b = P(1, "…and the error alarm rings");
bell({ ...b.at(180, 215), scale: 1.1, ringing: 1 });
badge({ ...b.at(235, 150), n: "99" });
sfx({ ...b.at(85, 120), text: "RIIING!", size: 40, rot: -14 });
tag({ ...b.at(180, 325), text: "\"app error\"", color: "#d32f2f" });
developer({ ...b.at(450, 315), scale: 0.8, pose: "stop", mood: "shock", facing: -1 });
bubble({ ...b.at(430, 90), w: 200, text: "not again!" });

// 3 · action: the skip becomes a quiet analytics note
const c = P(2, "Now: a quiet note");
user({ ...c.at(100, 315), scale: 0.8, pose: "shrug" });
envelope({ ...c.at(280, 185), scale: 0.75, label: "step skipped" });
arrow({ from: c.pt(340, 195), to: c.pt(420, 245), bend: -30 });
inbox({ ...c.at(470, 315), scale: 0.8, label: "ANALYTICS" });
bell({ ...c.at(450, 105), scale: 0.6 });
text({ ...c.at(500, 70), text: "zz", size: 24, weight: 700, color: "#666" });

// 4 · payoff: only real fires ring
const d = P(3, "Only real fires ring");
bell({ ...d.at(170, 205), scale: 1.1, ringing: 1 });
badge({ ...d.at(225, 140), n: "1" });
burst({ ...d.at(310, 265), text: "POW!", size: 54 });
tag({ ...d.at(170, 320), text: "real error", color: "#d32f2f" });
developer({ ...d.at(450, 315), scale: 0.8, pose: "point", mood: "happy", facing: -1 });
bubble({ ...d.at(430, 120), w: 160, text: "on it!" });
stampLabel({ ...d.at(490, 53), text: "AFTER", tilt: 6 });
