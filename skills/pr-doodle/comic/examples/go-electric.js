// 2 stacked panels on a custom canvas: W=1080 H=1350 render-comic.sh go-electric.js out.png 2
// Same car from the outside, but the engine became a battery in the floor.
title("feat(car): go electric", { y: 72, size: 54 });

const part = (x, y, text) => tag({ x, y, text, scale: 1.35 });

panel({ x: 30, y: 115, w: 1020, h: 590 });
stampLabel({ x: 170, y: 190, text: "BEFORE", scale: 1.3 });
car({ x: 390, y: 640, scale: 1.12, power: "gas" });
part(640, 405, "engine");
developer({ x: 890, y: 610, scale: 1.35, mood: "happy", pose: "point", facing: -1, role: "" });
bubble({ x: 800, y: 265, scale: 1.45, w: 270, text: "engine's in the front.\neveryone knows that" });

panel({ x: 30, y: 730, w: 1020, h: 590 });
stampLabel({ x: 170, y: 805, text: "AFTER", scale: 1.3 });
car({ x: 390, y: 1255, scale: 1.12, power: "electric" });
part(300, 1125, "battery");
arrow({ from: [572, 1118], to: [492, 1160], bend: -38 });
developer({ x: 890, y: 1225, scale: 1.35, mood: "happy", pose: "point", facing: -1, role: "" });
bubble({ x: 800, y: 880, scale: 1.45, w: 270, text: "ah, I see! it's a battery\nin the floor now" });
