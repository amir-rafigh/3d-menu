"use server";

export type RectangleGeometry = {
  widthMm: number;
  depthMm: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cabin: {
    jjMm: number;
    aaMm: number;
    bbMm: number;
    doorLeft: number;
    doorRight: number;
    outerLeft: number;
    outerRight: number;
    innerLeft: number;
    innerRight: number;
    outerTop: number;
    innerTop: number;
    front: number;
  } | null;
};

export type DimensionField = "width" | "depth" | "jj" | "aa" | "bb";

export type RectangleState =
  | { status: "idle" }
  | { status: "invalid"; errors: Partial<Record<DimensionField, string>> }
  | { status: "drawn"; rectangle: RectangleGeometry };

function readDimension(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.length > 16) return null;

  const normalized = value.trim()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/٫/g, ".");

  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return null;
  const dimension = Number(normalized);
  return Number.isFinite(dimension) && dimension > 0 ? dimension : null;
}

export async function processRectangle(
  _previous: RectangleState,
  formData: FormData,
): Promise<RectangleState> {
  const widthMm = readDimension(formData.get("width"));
  const depthMm = readDimension(formData.get("depth"));
  const jj = formData.get("jj");
  const aa = formData.get("aa");
  const bb = formData.get("bb");
  const hasCabin = [jj, aa, bb].some((value) => value !== null && String(value).trim() !== "");
  const jjMm = readDimension(jj);
  const aaMm = readDimension(aa);
  const bbMm = readDimension(bb);
  const errors: Partial<Record<DimensionField, string>> = {};

  if (widthMm === null) errors.width = "عرض چاه را با عددی بزرگ‌تر از صفر وارد کنید.";
  if (depthMm === null) errors.depth = "عمق چاه را با عددی بزرگ‌تر از صفر وارد کنید.";
  if (hasCabin) {
    if (jjMm === null) errors.jj = "عرض بازشو را با عددی بزرگ‌تر از صفر وارد کنید.";
    if (aaMm === null) errors.aa = "عرض مفید کابین را با عددی بزرگ‌تر از صفر وارد کنید.";
    if (bbMm === null) errors.bb = "عرض بیرونی کابین را با عددی بزرگ‌تر از صفر وارد کنید.";
    if (jjMm !== null && aaMm !== null && jjMm > aaMm) {
      errors.jj = "عرض بازشو باید در عرض مفید کابین جا بگیرد.";
    }
    if (aaMm !== null && bbMm !== null && aaMm > bbMm) {
      errors.aa = "عرض مفید باید در عرض بیرونی کابین جا بگیرد.";
    }
    if (bbMm !== null && widthMm !== null && bbMm > widthMm) {
      errors.bb = "عرض بیرونی کابین باید در عرض چاه جا بگیرد.";
    }
  }

  if (widthMm === null || depthMm === null || Object.keys(errors).length > 0) {
    return { status: "invalid", errors };
  }

  // Use one scale for both axes and leave room below the cabin for its dimensions.
  const scale = Math.min(280 / widthMm, 212 / depthMm);
  const width = widthMm * scale;
  const height = depthMm * scale;
  const x = (480 - width) / 2;
  const y = ((hasCabin ? 272 : 360) - height) / 2;
  let cabin: RectangleGeometry["cabin"] = null;

  if (jjMm !== null && aaMm !== null && bbMm !== null) {
    // L1 has 445 of its 600 mm shaft clearance on the left, and
    // 150 of its 200 mm door clearance on the left inside the cabin.
    const outerLeft = x + (widthMm - bbMm) * (445 / 600) * scale;
    const innerLeft = outerLeft + (bbMm - aaMm) * 0.5 * scale;
    const doorLeft = innerLeft + (aaMm - jjMm) * (150 / 200) * scale;
    // Depths are schematic, scaled from the L1 plan because this form takes widths.
    cabin = {
      jjMm,
      aaMm,
      bbMm,
      doorLeft,
      doorRight: doorLeft + jjMm * scale,
      outerLeft,
      outerRight: outerLeft + bbMm * scale,
      innerLeft,
      innerRight: innerLeft + aaMm * scale,
      outerTop: y + height * (70 / 2250),
      innerTop: y + height * (120 / 2250),
      front: y + height * (2020 / 2250),
    };
  }

  return {
    status: "drawn",
    rectangle: { widthMm, depthMm, x, y, width, height, cabin },
  };
}
