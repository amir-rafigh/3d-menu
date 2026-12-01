import { DEFAULT_GARMARRODI, validateGarmarrodi, type EntranceMode, type GarmarrodiParameters } from "./garmarrodi-geometry";

export type ParameterChange = { key: keyof GarmarrodiParameters; value: number };
export type GarmarrodiSuggestion = {
  values: GarmarrodiParameters;
  changes: ParameterChange[];
  reference: boolean;
};

/** A proposal is never applied to the drawing automatically. All proposed values
 * are checked together against this model's geometry, not regulatory minima. */
export function suggestGarmarrodi(input: GarmarrodiParameters, mode: EntranceMode): GarmarrodiSuggestion | null {
  if (!Object.keys(validateGarmarrodi(input, mode)).length) return null;
  let values = { ...input };
  const keys = Object.keys(DEFAULT_GARMARRODI) as (keyof GarmarrodiParameters)[];
  const active = (key: string) => mode === "tunnel" || !key.startsWith("rear");
  for (const key of keys) {
    if (active(key) && (!Number.isFinite(values[key]) || values[key] <= 0 || values[key] > 20000)) {
      values[key] = DEFAULT_GARMARRODI[key];
    }
  }
  values.carPulleyAngle = values.carPulleyAngle >= 90 ? DEFAULT_GARMARRODI.carPulleyAngle : values.carPulleyAngle;
  values.CL = Math.max(values.CL, 107);
  values.cwRailFromWall = Math.max(values.cwRailFromWall, 80);
  values.cabinThresholdDepth = Math.max(values.cabinThresholdDepth, 90);
  if (mode === "tunnel") values.rearCabinThresholdDepth = Math.max(values.rearCabinThresholdDepth, 90);
  values.cwRailSpan = Math.max(values.cwRailSpan, values.cwPulleySpacing + values.cwPulleyDiameter + 40);

  const angle = values.carPulleyAngle * Math.PI / 180;
  const halfX = Math.cos(angle) * (values.carPulleyOffset + values.carPulleyDiameter / 2) + Math.sin(angle) * values.carPulleyWidth / 2;
  const halfY = Math.sin(angle) * (values.carPulleyOffset + values.carPulleyDiameter / 2) + Math.cos(angle) * values.carPulleyWidth / 2;
  values.AA = Math.max(values.AA, Math.ceil(2 * (halfX - values.cabinWall)) + 1);
  // Keep the useful cabin width when a requested opening is wider than it.
  values.doorLeftClearance = Math.min(values.doorLeftClearance, values.AA / 4);
  values.JJ = Math.min(values.JJ, values.AA - values.doorLeftClearance);
  if (mode === "tunnel") {
    values.rearDoorLeftClearance = Math.min(values.rearDoorLeftClearance, values.AA / 4);
    values.rearJJ = Math.min(values.rearJJ, values.AA - values.rearDoorLeftClearance);
    values.CB = Math.max(values.CB, Math.ceil(values.rearCabinThresholdDepth + values.rearThresholdGap + 89.994 - values.cabinWall));
  }

  const span = values.cwRailSpan / 2;
  const frontFrameDepth = span + 185 - values.cwOffsetY - values.cabinThresholdDepth + 89.994;
  const rearFrameDepth = mode === "tunnel"
    ? values.cwOffsetY + span + 45 - values.rearCabinThresholdDepth + 89.994
    : values.cwOffsetY + span + 45 - values.CB - values.cabinWall;
  values.BB = Math.max(values.BB, Math.ceil(2 * Math.max(halfY + 70, frontFrameDepth, rearFrameDepth)) + 1);
  const insideLeft = values.CL + values.cabinWall;
  const outsideRight = insideLeft + values.AA + values.cabinWall;
  values.AH = Math.max(values.AH,
    Math.ceil(outsideRight + values.cwRailFromWall + 287),
    Math.ceil(insideLeft + values.doorLeftClearance + values.JJ * 1.5 + 105),
    mode === "tunnel" ? Math.ceil(insideLeft + values.rearDoorLeftClearance + values.rearJJ * 1.5 + 105) : 0);
  values.BH = Math.max(values.BH, Math.ceil(values.CB + values.cabinWall + values.BB + values.cabinThresholdDepth + values.thresholdGap + 89.994));

  let reference = false;
  if (Object.keys(validateGarmarrodi(values, mode)).length) {
    // Extreme or coupled inputs may have no repair within the supported range.
    // Offer a known drawable example and label it explicitly as a reference.
    reference = true;
    values = { ...DEFAULT_GARMARRODI, ...(mode === "tunnel" ? { BH: 2800, CB: 300 } : {}) };
  }
  if (Object.keys(validateGarmarrodi(values, mode)).length) return null;
  const changes = keys.filter((key) => active(key) && (!Number.isFinite(input[key]) || values[key] !== input[key]))
    .map((key) => ({ key, value: values[key] }));
  return { values, changes, reference };
}
