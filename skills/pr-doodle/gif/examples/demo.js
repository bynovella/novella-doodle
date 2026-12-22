// Story: an email sneaks in with an invisible character → the bouncer bot rejects it →
// a broom sweeps the stowaway out → the clean email lands in the inbox and the user cheers.
length(17);
title("fix(inbound-email): sweep out hidden characters");
const mail = envelope({ x: -120, y: 370, label: "re: invoice" });
const stow = ghost({ x: -120, y: 250, label: "U+200B" });
const bot = robot({ x: 540, y: 480, badge: "BOUNCER", arms: "stop" });
const nope = mark({ x: 360, y: 370, kind: "x", size: 46 });
const say = bubble({ x: 600, y: 190, w: 270, text: "nope. something's\nhiding in there" });
const sweep = broom({ x: 140, y: 900 });
const swoosh = sfx({ x: 190, y: 190, text: "SWOOSH!", size: 54, rot: -12 });
const ok = mark({ x: 540, y: 200, kind: "check", size: 40 });
const box = inbox({ x: 830, y: 500 });
const count = badge({ x: 925, y: 430, n: "1" });
const me = user({ x: 1320, y: 470 });
const after = stampLabel({ x: 1000, y: 120, text: "AFTER" });

// Pacing: one change at a time, ~1.2 s of stillness after each beat, text up long enough to read.
// Start blank: each piece enters at the beat where it first acts.
// setup: the email walks up with a ghost riding on top, then a pause
at(0, moveTo(mail, 360, 370, 1.4, ease.out), moveTo(stow, 360, 250, 1.4, ease.out));
// action: the bouncer pops in, frowns, then the X, then the shake, then the bubble
at(2.4, popIn(bot));
at(3.0, mood(bot, "grumpy"));
at(3.5, draw(nope, 0.4));
at(4.0, shake(mail, 0.5));
at(4.6, popIn(say));
// consequence: a broom sweeps the stowaway out
at(7.6, fadeOut(say, 0.3), fadeOut(nope, 0.3), moveTo(sweep, 330, 380, 0.5, ease.out));
at(8.3, wiggle(sweep, 0.6, 18), sweepOut(stow, -1, 0.7), popIn(swoosh));
at(9.2, moveTo(sweep, 100, 900, 0.5, ease.in));
at(10.0, fadeOut(swoosh, 0.3));
// payoff: the bot approves, the inbox appears, the email lands, the user walks in and cheers
at(10.9, mood(bot, "happy"), set(bot, { arms: "up" }));
at(11.3, draw(ok, 0.4));
at(11.8, popIn(box));
at(12.4, slideInto(mail, box.slot(), 0.8), set(mail, { label: "" }));
at(13.4, popIn(count));
at(14.0, walkTo(me, 1070, 470, 0.9));
at(15.0, pose(me, "cheer"), mood(me, "happy"), wiggle(me, 0.5, 6));
at(15.5, stamp(after));
