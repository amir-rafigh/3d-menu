/** Millimetres in model space: shaft's inside lower-left corner is (0, 0), Y up. */
export type Point = { x: number; y: number };
export type Vertex = Point & { bulge?: number };
export type Layer = "outline" | "center";
export type EntranceMode = "single" | "tunnel";
export type Entity =
  | { kind: "line"; id: string; layer: Layer; from: Point; to: Point }
  | { kind: "polyline"; id: string; layer: Layer; vertices: Vertex[]; closed: boolean }
  | { kind: "circle"; id: string; layer: Layer; center: Point; radius: number };

export type GarmarrodiParameters = {
  AH: number; BH: number; AA: number; BB: number; JJ: number; CL: number; CB: number;
  shaftWall: number; cabinWall: number; doorLeftClearance: number;
  cabinThresholdDepth: number; thresholdGap: number;
  cwRailSpan: number; cwRailFromWall: number; cwOffsetY: number;
  cwPulleyDiameter: number; cwPulleySpacing: number;
  carPulleyDiameter: number; carPulleyWidth: number;
  carPulleyOffset: number; carPulleyAngle: number;
  rearJJ: number; rearDoorLeftClearance: number;
  rearCabinThresholdDepth: number; rearThresholdGap: number;
};

export const DEFAULT_GARMARRODI: Readonly<GarmarrodiParameters> = {
  AH: 2000, BH: 2500, AA: 1310, BB: 2060, JJ: 1100, CL: 140, CB: 60,
  shaftWall: 200, cabinWall: 50, doorLeftClearance: 30,
  cabinThresholdDepth: 150, thresholdGap: 30,
  cwRailSpan: 1340, cwRailFromWall: 130, cwOffsetY: 100,
  cwPulleyDiameter: 400, cwPulleySpacing: 680,
  carPulleyDiameter: 400, carPulleyWidth: 100,
  carPulleyOffset: 694.5529609798686, carPulleyAngle: 45.67936475546525,
  rearJJ: 1100, rearDoorLeftClearance: 30, rearCabinThresholdDepth: 150, rearThresholdGap: 30,
};

export type Dimension = {
  id: string; code: string | null; value: number;
  from: Point; to: Point; start: Point; end: Point;
  label: Point; angle: number; displaced: boolean;
};

export const pt = (x: number, y: number): Point => ({ x, y });
const add = (a: Point, b: Point, scale = 1): Point => pt(a.x + b.x * scale, a.y + b.y * scale);

export function deriveGarmarrodi(p: GarmarrodiParameters, mode: EntranceMode = "single") {
  const innerLeft = p.CL + p.cabinWall;
  const innerRight = innerLeft + p.AA;
  const outerRight = innerRight + p.cabinWall;
  const outerBack = p.BH - p.CB;
  const innerBack = outerBack - p.cabinWall;
  const front = innerBack - p.BB;
  const cabinSillBottom = front - p.cabinThresholdDepth;
  const landingTop = cabinSillBottom - p.thresholdGap;
  const doorLeft = innerLeft + p.doorLeftClearance;
  const doorRight = doorLeft + p.JJ;
  const doorCenter = (doorLeft + doorRight) / 2;
  const carX = (innerLeft + innerRight) / 2;
  const carY = front + p.BB / 2 - 70;
  const cwX = p.AH - p.cwRailFromWall;
  const cwY = carY + p.cwOffsetY;
  const radians = p.carPulleyAngle * Math.PI / 180;
  const unit = pt(Math.cos(radians), Math.sin(radians));
  const normal = pt(-unit.y, unit.x);
  const carCenter = pt(carX, carY);
  const rearDoorLeft = innerLeft + p.rearDoorLeftClearance;
  const rearDoorRight = rearDoorLeft + p.rearJJ;
  const rearAvailableDepth = p.BH - innerBack;
  const rearRequiredDepth = p.rearCabinThresholdDepth + p.rearThresholdGap + 89.994;
  return {
    innerLeft, innerRight, outerRight, outerBack, innerBack, front,
    cabinSillBottom, landingTop, doorLeft, doorRight, doorCenter,
    carX, carY, cwX, cwY, unit, normal, carCenter,
    rearDoorLeft, rearDoorRight, rearDoorCenter: (rearDoorLeft + rearDoorRight) / 2,
    rearAvailableDepth, rearRequiredDepth,
    carRailLeft: p.CL - 45, carRailRight: outerRight + 45,
    AS: p.AA + p.cabinWall * 2,
    BS: p.BB + p.cabinThresholdDepth + (mode === "tunnel" ? p.rearCabinThresholdDepth : p.cabinWall),
    CR: p.AH - outerRight,
    DB: innerRight - doorRight,
    DZ: Math.abs(carX - doorCenter),
    carUpperPulley: add(carCenter, unit, p.carPulleyOffset),
    carLowerPulley: add(carCenter, unit, -p.carPulleyOffset),
    cwUpperPulley: pt(cwX, cwY + p.cwPulleySpacing / 2),
    cwLowerPulley: pt(cwX, cwY - p.cwPulleySpacing / 2),
  };
}

export function validateGarmarrodi(p: GarmarrodiParameters, mode: EntranceMode = "single") {
  const errors: Partial<Record<keyof GarmarrodiParameters, string>> = {};
  for (const [key, value] of Object.entries(p)) {
    if (mode === "single" && key.startsWith("rear")) continue;
    if (!Number.isFinite(value) || value <= 0 || value > 20000) {
      errors[key as keyof GarmarrodiParameters] = "عددی بزرگ‌تر از صفر و حداکثر ۲۰۰۰۰ وارد کنید.";
    }
  }
  if (Object.keys(errors).length) return errors;
  if (p.carPulleyAngle >= 90) errors.carPulleyAngle = "زاویه باید بین صفر و ۹۰ درجه باشد.";
  const d = deriveGarmarrodi(p, mode);
  if (d.DB < 0) errors.JJ = "بازشو و فاصلهٔ چپ آن باید در عرض مفید کابین جا بگیرند.";
  if (d.carRailLeft - 62 < 0) errors.CL = "فضای سمت چپ برای مقطع ریل کافی نیست؛ حداقل ۱۰۷ میلی‌متر لازم است.";
  if (d.outerRight >= p.AH || d.carRailRight + 62 > d.cwX - 180) {
    errors.AH = "عرض چاه برای کابین، مقطع ریل و مجموعهٔ وزنه کافی نیست.";
  }
  if (d.landingTop < 89.994) errors.BB = "عمق کابین فضای لازم برای آستانهٔ درب و فاصلهٔ پشت را باقی نمی‌گذارد.";
  if (p.cabinThresholdDepth < 89.994) errors.cabinThresholdDepth = "فاصلهٔ جلوی کابین تا آستانه برای ضخامت آستانهٔ این مدل کافی نیست.";
  if (d.doorRight + p.JJ / 2 + 25 > p.AH - 80) errors.JJ = "فضای سمت راست برای جمع‌شدن کامل لته‌های درب جلو کافی نیست.";
  if (mode === "tunnel") {
    if (p.rearCabinThresholdDepth < 89.994) errors.rearCabinThresholdDepth = "فاصلهٔ کابین تا آستانهٔ عقب برای ضخامت آستانهٔ این مدل کافی نیست.";
    if (d.rearDoorRight > d.innerRight) errors.rearJJ = "بازشو و فاصلهٔ چپ درب عقب باید در عرض مفید کابین جا بگیرند.";
    if (d.rearDoorRight + p.rearJJ / 2 + 25 > p.AH - 80) errors.rearJJ = "فضای سمت راست برای جمع‌شدن کامل لته‌های درب عقب کافی نیست.";
    if (d.rearAvailableDepth < d.rearRequiredDepth) {
      const missing = Math.ceil(d.rearRequiredDepth - d.rearAvailableDepth);
      errors.CB = `فضای درب عقب ${Math.round(d.rearAvailableDepth)} میلی‌متر است؛ این مدل درب به حداقل ${Math.ceil(d.rearRequiredDepth)} میلی‌متر نیاز دارد (${missing} میلی‌متر کمبود). فاصلهٔ عقب و عمق چاه/کابین را بازبینی کنید.`;
    }
  }
  if (d.cwY - p.cwRailSpan / 2 - 115 < 0 || d.cwY + p.cwRailSpan / 2 + 115 > p.BH) {
    errors.cwRailSpan = "مجموعهٔ وزنه و ریل‌های آن باید در عمق چاه قرار بگیرند.";
  }
  if (p.cwPulleySpacing + p.cwPulleyDiameter > p.cwRailSpan - 40) {
    errors.cwPulleySpacing = "فاصله و قطر فلکه‌های وزنه از فضای داخل قاب بیشتر است.";
  }
  if (p.cwRailFromWall < 80) errors.cwRailFromWall = "فاصلهٔ محور وزنه از دیواره باید حداقل ۸۰ میلی‌متر باشد.";
  const pulleyCorners = [d.carUpperPulley, d.carLowerPulley].flatMap((center) =>
    [-1, 1].flatMap((along) => [-1, 1].map((across) =>
      add(add(center, d.unit, along * p.carPulleyDiameter / 2), d.normal, across * p.carPulleyWidth / 2))));
  if (pulleyCorners.some((corner) => corner.x < p.CL || corner.x > d.outerRight || corner.y < d.front || corner.y > (mode === "tunnel" ? d.innerBack : d.outerBack))) {
    errors.carPulleyOffset = "فلکه‌های کابین از محدودهٔ کابین خارج می‌شوند؛ فاصله، قطر یا زاویه را اصلاح کنید.";
  }
  const cwBottom = d.cwY - p.cwRailSpan / 2 - 115;
  const cwTop = d.cwY + p.cwRailSpan / 2 + 115;
  const overlaps = (bottom: number, top: number) => bottom < cwTop && top > cwBottom;
  if (overlaps(d.landingTop - 89.994, d.cabinSillBottom + 89.994)) {
    errors.cwRailSpan = "قاب وزنه با آستانهٔ درب جلو تداخل دارد.";
  }
  if (mode === "tunnel" && overlaps(d.innerBack + p.rearCabinThresholdDepth - 89.994,
    d.innerBack + p.rearCabinThresholdDepth + p.rearThresholdGap + 89.994)) {
    errors.cwRailSpan = "قاب وزنه با آستانهٔ درب عقب تداخل دارد.";
  }
  return errors;
}

export function buildGarmarrodi(p: GarmarrodiParameters, mode: EntranceMode = "single") {
  const d = deriveGarmarrodi(p, mode);
  const entities: Entity[] = [];
  const line = (id: string, x1: number, y1: number, x2: number, y2: number, layer: Layer = "outline") =>
    entities.push({ kind: "line", id, layer, from: pt(x1, y1), to: pt(x2, y2) });
  const poly = (id: string, vertices: Vertex[], closed = false) =>
    entities.push({ kind: "polyline", id, layer: "outline", vertices, closed });
  const circle = (id: string, x: number, y: number, radius: number) =>
    entities.push({ kind: "circle", id, layer: "center", center: pt(x, y), radius });
  const rectangle = (id: string, left: number, bottom: number, right: number, top: number) =>
    poly(id, [pt(right, top), pt(left, top), pt(left, bottom), pt(right, bottom)], true);

  // Shaft walls and the opening returns. Wall thickness is a real model dimension.
  const openingLeft = d.doorLeft - 65;
  const openingRight = d.doorRight + 65;
  line("shaft-outer-bottom-right", openingRight, -p.shaftWall, p.AH + p.shaftWall, -p.shaftWall);
  line("shaft-outer-right", p.AH + p.shaftWall, -p.shaftWall, p.AH + p.shaftWall, p.BH + p.shaftWall);
  if (mode === "single") {
    line("shaft-outer-back", p.AH + p.shaftWall, p.BH + p.shaftWall, -p.shaftWall, p.BH + p.shaftWall);
  } else {
    const left = d.rearDoorLeft - 65, right = d.rearDoorRight + 65;
    line("shaft-outer-back-left", -p.shaftWall, p.BH + p.shaftWall, left, p.BH + p.shaftWall);
    line("shaft-outer-back-right", right, p.BH + p.shaftWall, p.AH + p.shaftWall, p.BH + p.shaftWall);
    line("shaft-inner-back-left", 0, p.BH, left, p.BH);
    line("shaft-inner-back-right", right, p.BH, p.AH, p.BH);
    line("shaft-rear-return-left", left, p.BH, left, p.BH + p.shaftWall);
    line("shaft-rear-return-right", right, p.BH, right, p.BH + p.shaftWall);
  }
  line("shaft-outer-left", -p.shaftWall, p.BH + p.shaftWall, -p.shaftWall, -p.shaftWall);
  line("shaft-outer-bottom-left", -p.shaftWall, -p.shaftWall, openingLeft, -p.shaftWall);
  line("shaft-inner-left", 0, 0, 0, p.BH);
  line("shaft-inner-right", p.AH, p.BH, p.AH, 0);
  if (mode === "single") line("shaft-inner-back", 0, p.BH, p.AH, p.BH);
  line("shaft-inner-bottom-left", openingLeft, 0, 0, 0);
  line("shaft-inner-bottom-right", p.AH, 0, openingRight, 0);
  line("shaft-opening-return-right", openingRight, 0, openingRight, -p.shaftWall);
  line("shaft-opening-return-left", openingLeft, 0, openingLeft, -p.shaftWall);

  // Three cabinet wall traces, including the interruptions and lips at the guides.
  const slotBottom = d.carY - 200;
  const slotTop = d.carY + 150;
  for (const [side, outer, inner, sign] of [
    ["left", p.CL, d.innerLeft, 1], ["right", d.outerRight, d.innerRight, -1],
  ] as const) {
    line(`cabin-${side}-inside`, inner, d.innerBack, inner, d.front);
    line(`cabin-${side}-middle`, outer + sign * p.cabinWall * 0.6, mode === "tunnel" ? d.innerBack : d.outerBack - p.cabinWall * 0.6, outer + sign * p.cabinWall * 0.6, d.front);
    line(`cabin-${side}-outer-back`, outer, mode === "tunnel" ? d.innerBack : d.outerBack, outer, slotTop);
    line(`cabin-${side}-outer-front`, outer, slotBottom, outer, d.front);
    line(`cabin-${side}-guide-lip-front`, outer, slotBottom, inner, slotBottom);
    line(`cabin-${side}-guide-lip-back`, outer, slotTop, inner, slotTop);
  }
  if (mode === "single") {
    line("cabin-back-inside", d.innerLeft, d.innerBack, d.innerRight, d.innerBack);
    line("cabin-back-middle", p.CL + p.cabinWall * 0.6, d.outerBack - p.cabinWall * 0.6, d.outerRight - p.cabinWall * 0.6, d.outerBack - p.cabinWall * 0.6);
    line("cabin-back-outside", p.CL, d.outerBack, d.outerRight, d.outerBack);
  } else {
    line("cabin-rear-jamb-left", p.CL, d.innerBack, d.rearDoorLeft, d.innerBack);
    line("cabin-rear-jamb-right", d.rearDoorRight, d.innerBack, d.outerRight, d.innerBack);
  }
  line("cabin-front-right", d.outerRight, d.front, d.doorRight, d.front);
  line("cabin-front-left", d.doorLeft, d.front, p.CL, d.front);

  // Guide profiles retain their manufactured cross-section as the cabin moves.
  for (const [name, x, sign] of [["left", d.carRailLeft, -1], ["right", d.carRailRight, 1]] as const) {
    const local = (dx: number, dy: number) => pt(x + sign * dx, d.carY + dy);
    const localLine = (name: string, a: Point, b: Point) => line(name, a.x, a.y, b.x, b.y);
    poly(`car-guide-${name}-nose`, [local(31, -8), local(0, -8), local(0, 8), local(31, 8)]);
    localLine(`car-guide-${name}-tip-upper`, local(31, 8), local(31, 4));
    localLine(`car-guide-${name}-tip-lower`, local(31, -8), local(31, -4));
    localLine(`car-guide-${name}-web-upper`, local(31, 4), local(47, 4));
    localLine(`car-guide-${name}-web-lower`, local(31, -4), local(47, -4));
    localLine(`car-guide-${name}-shoulder-upper`, local(47, 4), local(51, 44.5));
    localLine(`car-guide-${name}-shoulder-lower`, local(47, -4), local(51, -44.5));
    poly(`car-guide-${name}-base`, [local(51, -44.5), local(62, -44.5), local(62, 44.5), local(51, 44.5)]);
  }
  line("car-axis-horizontal", -186.254, d.carY, p.AH + 400, d.carY, "center");
  line("car-axis-vertical", d.carX, p.BH + p.shaftWall, d.carX, d.landingTop, "center");
  circle("car-axis-center", d.carX, d.carY, 50);

  // Counterweight frame, its rounded T guides, and its two projected pulleys.
  const cwBottomGuide = d.cwY - p.cwRailSpan / 2;
  const cwTopGuide = d.cwY + p.cwRailSpan / 2;
  line("cw-frame-outside", d.cwX - 180, cwTopGuide + 115, d.cwX - 180, cwBottomGuide - 115);
  line("cw-frame-inside", d.cwX - 130, cwTopGuide + 65, d.cwX - 130, cwBottomGuide - 65);
  line("cw-frame-bottom-outside", d.cwX - 180, cwBottomGuide - 115, p.AH, cwBottomGuide - 115);
  line("cw-frame-bottom-inside", d.cwX - 180, cwBottomGuide - 65, p.AH, cwBottomGuide - 65);
  line("cw-frame-top-outside", d.cwX - 180, cwTopGuide + 115, p.AH, cwTopGuide + 115);
  line("cw-frame-top-inside", d.cwX - 180, cwTopGuide + 65, p.AH, cwTopGuide + 65);
  rectangle("cw-body", d.cwX - 80, cwBottomGuide + 20, d.cwX + 80, cwTopGuide - 20);
  for (const [name, y, sign] of [["upper", cwTopGuide, 1], ["lower", cwBottomGuide, -1]] as const) {
    const local = (x: number, dy: number, bulge?: number): Vertex => ({ x: d.cwX + x, y: y + sign * dy, bulge });
    poly(`cw-guide-${name}`, [local(7.5, 45), local(25, 45), local(25, 50), local(-25, 50),
      local(-25, 45), local(-7.5, 45, -sign * Math.tan(Math.PI / 8)), local(-2.5, 40),
      local(-2.5, 0), local(2.5, 0), local(2.5, 40, -sign * Math.tan(Math.PI / 8))], true);
  }
  line("cw-axis-vertical", d.cwX, p.BH + p.shaftWall, d.cwX, cwBottomGuide, "center");
  circle("cw-axis-center", d.cwX, d.cwY, 50);
  line("cw-axis-cross", d.cwX + 100, d.cwY, d.cwX - 100, d.cwY, "center");
  for (const [name, center] of [["upper", d.cwUpperPulley], ["lower", d.cwLowerPulley]] as const) {
    rectangle(`cw-pulley-${name}`, center.x - 50, center.y - p.cwPulleyDiameter / 2, center.x + 50, center.y + p.cwPulleyDiameter / 2);
    line(`cw-pulley-${name}-axis`, center.x + 100, center.y, center.x - 100, center.y, "center");
  }

  // Two guide reference pins and their center marks.
  circle("car-pin-upper", d.carRailLeft, d.carY + 450, 10);
  circle("car-pin-lower", d.carRailLeft, d.carY + 150, 10);
  line("car-pins-axis", d.carRailLeft, d.carY + 500, d.carRailLeft, d.carY + 110, "center");
  line("car-pin-upper-cross", d.carRailLeft - 40, d.carY + 450, d.carRailLeft + 40, d.carY + 450, "center");
  line("car-pin-lower-cross", d.carRailLeft - 40, d.carY + 150, d.carRailLeft + 40, d.carY + 150, "center");

  // Pulley projections are actual rectangles rotated about calculated centers.
  for (const [name, center, sign] of [["upper", d.carUpperPulley, 1], ["lower", d.carLowerPulley, -1]] as const) {
    const corner = (along: number, across: number) => add(add(center, d.unit, along), d.normal, across);
    poly(`car-pulley-${name}`, [corner(-sign * p.carPulleyDiameter / 2, -sign * p.carPulleyWidth / 2),
      corner(sign * p.carPulleyDiameter / 2, -sign * p.carPulleyWidth / 2),
      corner(sign * p.carPulleyDiameter / 2, sign * p.carPulleyWidth / 2),
      corner(-sign * p.carPulleyDiameter / 2, sign * p.carPulleyWidth / 2)], true);
    const crossA = add(center, d.normal, 100);
    const crossB = add(center, d.normal, -100);
    line(`car-pulley-${name}-axis`, crossA.x, crossA.y, crossB.x, crossB.y, "center");
  }
  const axisEnd = p.carPulleyOffset + p.carPulleyDiameter / 2;
  const diagonalStart = add(d.carCenter, d.unit, axisEnd);
  const diagonalEnd = add(d.carCenter, d.unit, -axisEnd);
  line("car-pulley-diagonal", diagonalStart.x, diagonalStart.y, diagonalEnd.x, diagonalEnd.y, "center");

  // Both entrances use the same local door assembly; rear Y points outward.
  function entrance(prefix: string, left: number, right: number, face: number, shaft: number,
    sign: number, thresholdDepth: number, gap: number, doorWidth: number) {
    const faceDepth = sign * (face - shaft);
    const door = { doorLeft: left, doorRight: right, doorCenter: (left + right) / 2,
      front: faceDepth, cabinSillBottom: faceDepth - thresholdDepth,
      landingTop: faceDepth - thresholdDepth - gap };
    const map = (point: Vertex): Vertex => ({ ...point, y: shaft + sign * point.y,
      bulge: point.bulge === undefined ? undefined : sign * point.bulge });
    const doorLine = (id: string, x1: number, y1: number, x2: number, y2: number, layer: Layer = "outline") =>
      line(prefix + id, x1, shaft + sign * y1, x2, shaft + sign * y2, layer);
    const doorPoly = (id: string, points: Vertex[], closed = false) => poly(prefix + id, points.map(map), closed);
    const doorRectangle = (id: string, x1: number, y1: number, x2: number, y2: number) =>
      doorPoly(id, [pt(x2, y2), pt(x1, y2), pt(x1, y1), pt(x2, y1)], true);
    const sillDepth = 89.994;
    const leafDepth = 38.997;
    const sillRight = p.AH - 80;
    const leafWidth = doorWidth / 2 + 25;
    const cabinSillTop = door.cabinSillBottom + sillDepth;
    const landingBottom = door.landingTop - sillDepth;
    doorLine("door-cabin-left-jamb", door.doorLeft, door.cabinSillBottom, door.doorLeft, door.front);
    doorLine("door-cabin-sill-right", sillRight, door.cabinSillBottom, sillRight, cabinSillTop);
    doorLine("door-cabin-sill-bottom", door.doorLeft, door.cabinSillBottom, sillRight, door.cabinSillBottom);
    doorLine("door-cabin-sill-top", sillRight, cabinSillTop, door.doorLeft, cabinSillTop);
    doorLine("door-cabin-right-jamb", door.doorRight, cabinSillTop, door.doorRight, door.front);
    doorRectangle("door-cabin-leaf-right", door.doorCenter, door.cabinSillBottom + leafDepth + 6, door.doorCenter + leafWidth, cabinSillTop - 6);
    doorRectangle("door-cabin-leaf-left", door.doorLeft, door.cabinSillBottom, door.doorLeft + leafWidth, door.cabinSillBottom + leafDepth);
    doorLine("door-landing-left-return", door.doorLeft, door.landingTop, door.doorLeft, 0);
    doorLine("door-landing-right-end", sillRight, door.landingTop, sillRight, landingBottom);
    doorLine("door-landing-left-base", door.doorLeft, 0, door.doorLeft - 130, 0);
    doorLine("door-landing-left-lip", door.doorLeft - 130, 0, door.doorLeft - 130, landingBottom * 48.394 / 60.006);
    doorLine("door-landing-sill-top", door.doorLeft, door.landingTop, sillRight, door.landingTop);
    doorPoly("door-landing-right-return", [pt(door.doorRight + 130, landingBottom), pt(door.doorRight + 130, 0), pt(door.doorRight, 0), pt(door.doorRight, landingBottom)]);
    doorLine("door-landing-sill-bottom", sillRight, landingBottom, door.doorLeft, landingBottom);
    doorRectangle("door-landing-leaf-right", door.doorCenter, landingBottom + 6, door.doorCenter + leafWidth, landingBottom + 6 + leafDepth);
    doorRectangle("door-landing-leaf-left", door.doorLeft, door.landingTop - leafDepth, door.doorLeft + leafWidth, door.landingTop);
    doorLine("door-centerline", door.doorCenter, door.cabinSillBottom + 60, door.doorCenter, door.front + 81.383, "center");

  }
  entrance("", d.doorLeft, d.doorRight, d.front, 0, 1, p.cabinThresholdDepth, p.thresholdGap, p.JJ);
  if (mode === "tunnel") entrance("rear-", d.rearDoorLeft, d.rearDoorRight, d.innerBack, p.BH, -1,
    p.rearCabinThresholdDepth, p.rearThresholdGap, p.rearJJ);

  const dimensions: Dimension[] = [];
  const dimension = (id: string, code: string | null, from: Point, to: Point, start: Point, end: Point, label?: Point, angle?: number) => {
    const direction = pt(end.x - start.x, end.y - start.y);
    dimensions.push({ id, code, value: Math.hypot(to.x - from.x, to.y - from.y), from, to, start, end,
      label: label ?? pt((start.x + end.x) / 2, (start.y + end.y) / 2),
      angle: angle ?? Math.atan2(direction.y, direction.x) * 180 / Math.PI,
      displaced: label !== undefined });
  };
  const h = (id: string, code: string | null, x1: number, x2: number, refY: number, y: number, label?: Point) =>
    dimension(id, code, pt(x1, refY), pt(x2, refY), pt(x1, y), pt(x2, y), label);
  const v = (id: string, code: string | null, y1: number, y2: number, refX: number, x: number, label?: Point) =>
    dimension(id, code, pt(refX, y1), pt(refX, y2), pt(x, y1), pt(x, y2), label, 90);

  h("AA", "AA", d.innerLeft, d.innerRight, d.front, -400);
  h("wall-left", null, p.CL, d.innerLeft, d.front, -400, pt(p.CL - 65, -400));
  h("wall-right", null, d.innerRight, d.outerRight, d.front, -400, pt(d.outerRight + 100, -400));
  h("CL", "CL", 0, p.CL, 0, -600, pt(-220, -660));
  h("AS", "AS", p.CL, d.outerRight, 0, -600);
  h("CR", "CR", d.outerRight, p.AH, 0, -600);
  h("AH", "AH", 0, p.AH, 0, -800);
  h("JJ", mode === "tunnel" ? "JJ-F" : "JJ", d.doorLeft, d.doorRight, 0, -150);
  if (mode === "tunnel") {
    h("rear-JJ", "JJ-R", d.rearDoorLeft, d.rearDoorRight, p.BH, p.BH + 150);
    h("rear-DS", "D.S-R", d.innerLeft, d.rearDoorLeft, d.innerBack, d.innerBack - 90, pt(d.rearDoorLeft + 180, d.innerBack - 90));
    h("rear-DB", "D.B-R", d.rearDoorRight, d.innerRight, d.innerBack, d.innerBack - 90, pt(d.innerRight + 220, d.innerBack - 90));
    v("rear-space", "REAR.SPACE", d.innerBack, p.BH, p.CL, -600, pt(-600, p.BH + 400));
  }
  h("A", "A", 0, d.carX, p.BH + p.shaftWall, p.BH + 400);
  h("B", "B", d.carX, d.cwX, p.BH + p.shaftWall, p.BH + 400);
  h("C", "C", d.cwX, p.AH, p.BH + p.shaftWall, p.BH + 400, pt(p.AH + 230, p.BH + 650));
  v("BH", "BH", 0, p.BH, 0, -800);
  v("BS", "BS", d.cabinSillBottom, mode === "tunnel" ? d.innerBack + p.rearCabinThresholdDepth : d.outerBack, 0, -600);
  if (mode === "single") v("CB", "CB", d.outerBack, p.BH, 0, -600, pt(-600, p.BH + 450));
  v("BB", "BB", d.front, d.innerBack, p.CL, -400);
  if (mode === "single") v("cabin-back-wall", null, d.innerBack, d.outerBack, p.CL, -400, pt(-400, d.innerBack - 160));
  v("CDT", "C.D.T", d.cabinSillBottom, d.front, p.CL, -400, pt(-400, -230));
  v("LDT-left", "L.D.T", 0, d.landingTop, 0, -600, pt(-600, -550));
  v("threshold-gap", null, d.landingTop, d.cabinSillBottom, 0, -600, pt(-650, d.cabinSillBottom + 80));
  v("D", "D", d.carY, p.BH, p.AH, p.AH + 1000);
  v("DBLDCG", "D.B.LD.CG", d.landingTop, d.carY, p.AH, p.AH + 1000);
  v("LDT-right", "L.D.T", 0, d.landingTop, p.AH, p.AH + 1000, pt(p.AH + 1000, -300));
  v("CWDBG", "CW.D.B.G", cwBottomGuide, cwTopGuide, d.cwX, p.AH + 650);
  h("CARDBG", "CAR.D.B.G", d.carRailLeft, d.carRailRight, d.carY, d.carY - 180);
  v("car-guide-gap", null, d.carY, slotTop, d.carRailLeft, p.CL - 220);
  v("car-guide-pins", "Ø.g.Ca", slotTop, d.carY + 450, d.carRailLeft, p.CL - 220, pt(p.CL - 220, d.carY + 370));
  h("DS", "D.S", d.innerLeft, d.doorLeft, d.front, d.front + 90, pt(d.doorLeft + 160, d.front + 90));
  h("DZ", "DZ", d.doorCenter, d.carX, d.front, d.front + 90, pt(d.carX + 170, d.front + 90));
  h("DB", "D.B", d.doorRight, d.innerRight, d.front, d.front + 90, pt(d.innerRight + 230, d.front + 90));
  v("cw-axis-offset", null, d.carY, d.cwY, d.cwX, d.cwX + 280, pt(d.cwX + 360, (d.carY + d.cwY) / 2));
  for (const [name, center] of [["upper", d.cwUpperPulley], ["lower", d.cwLowerPulley]] as const) {
    v(`cw-diameter-${name}`, "ØCW", center.y - p.cwPulleyDiameter / 2, center.y + p.cwPulleyDiameter / 2, center.x + 50, center.x + 170);
  }
  for (const [name, center] of [["upper", d.carUpperPulley], ["lower", d.carLowerPulley]] as const) {
    const from = add(add(center, d.unit, -p.carPulleyDiameter / 2), d.normal, p.carPulleyWidth / 2);
    const to = add(from, d.unit, p.carPulleyDiameter);
    dimension(`car-diameter-${name}`, "ØCAR", from, to, add(from, d.normal, 160), add(to, d.normal, 160));
  }
  return { entities, dimensions, derived: d,
    bounds: { left: -1050, bottom: -1100, right: p.AH + 1250, top: p.BH + Math.max(900, p.shaftWall + 500) } };
}

/** Bulges are local circular arcs, generated from the profile's current vertices. */
export function polylinePath(vertices: Vertex[], closed: boolean) {
  if (!vertices.length) return "";
  let result = `M ${vertices[0].x} ${vertices[0].y}`;
  const count = closed ? vertices.length : vertices.length - 1;
  for (let index = 0; index < count; index++) {
    const from = vertices[index];
    const to = vertices[(index + 1) % vertices.length];
    if (from.bulge) {
      const radius = Math.hypot(to.x - from.x, to.y - from.y) * (1 + from.bulge ** 2) / (4 * Math.abs(from.bulge));
      result += ` A ${radius} ${radius} 0 ${Math.abs(from.bulge) > 1 ? 1 : 0} ${from.bulge > 0 ? 1 : 0} ${to.x} ${to.y}`;
    } else result += ` L ${to.x} ${to.y}`;
  }
  return result + (closed ? " Z" : "");
}
