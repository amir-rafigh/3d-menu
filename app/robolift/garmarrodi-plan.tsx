"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { Crosshair, RotateCcw, Ruler } from "./icons";
import {
  buildGarmarrodi, DEFAULT_GARMARRODI, polylinePath, validateGarmarrodi,
  type Dimension, type Entity, type EntranceMode, type GarmarrodiParameters, type Point,
} from "./garmarrodi-geometry";
import { suggestGarmarrodi, type GarmarrodiSuggestion } from "./garmarrodi-suggestions";
import styles from "./rectangle-lab.module.css";

type ParameterKey = keyof GarmarrodiParameters;
type Field = { key: ParameterKey; label: string; code: string; unit?: string };
const mainFields: Field[] = [
  { key: "AH", label: "عرض داخلی چاه", code: "AH" },
  { key: "BH", label: "عمق داخلی چاه", code: "BH" },
  { key: "AA", label: "عرض مفید کابین", code: "AA" },
  { key: "BB", label: "عمق مفید کابین", code: "BB" },
  { key: "JJ", label: "عرض بازشوی درب جلو", code: "JJ" },
  { key: "CL", label: "فاصلهٔ چپ کابین از چاه", code: "CL" },
  { key: "CB", label: "فاصلهٔ پشت کابین از چاه", code: "CB" },
];
const detailFields: Field[] = [
  { key: "shaftWall", label: "ضخامت دیوارهٔ چاه", code: "WALL" },
  { key: "cabinWall", label: "ضخامت دیوارهٔ کابین", code: "CAB.W" },
  { key: "doorLeftClearance", label: "فاصلهٔ چپ بازشو", code: "D.S" },
  { key: "cabinThresholdDepth", label: "فاصلهٔ جلوی کابین تا آستانه", code: "C.D.T" },
  { key: "thresholdGap", label: "فاصلهٔ آستانه‌ها", code: "GAP" },
  { key: "cwRailSpan", label: "فاصلهٔ ریل‌های وزنه", code: "CW.D.B.G" },
  { key: "cwRailFromWall", label: "فاصلهٔ محور وزنه از دیواره", code: "C" },
  { key: "cwOffsetY", label: "اختلاف محور کابین و وزنه", code: "ΔY" },
  { key: "cwPulleyDiameter", label: "قطر فلکهٔ وزنه", code: "ØCW" },
  { key: "cwPulleySpacing", label: "فاصلهٔ محور فلکه‌های وزنه", code: "M" },
  { key: "carPulleyDiameter", label: "قطر فلکهٔ کابین", code: "ØCAR" },
  { key: "carPulleyWidth", label: "عرض فلکهٔ کابین", code: "CAR.W" },
  { key: "carPulleyOffset", label: "فاصلهٔ فلکه از مرکز کابین", code: "K / L" },
  { key: "carPulleyAngle", label: "زاویهٔ محور فلکه‌های کابین", code: "θ", unit: "درجه" },
];
const rearFields: Field[] = [
  { key: "rearJJ", label: "عرض بازشوی درب عقب", code: "JJ-R" },
  { key: "rearDoorLeftClearance", label: "فاصلهٔ چپ بازشوی عقب", code: "D.S-R" },
  { key: "rearCabinThresholdDepth", label: "فاصلهٔ کابین تا آستانهٔ عقب", code: "C.D.T-R" },
  { key: "rearThresholdGap", label: "فاصلهٔ آستانه‌های عقب", code: "GAP-R" },
];
const allFields = [...mainFields, ...detailFields, ...rearFields];
const parameterLabel = (key: string) => allFields.find((entry) => entry.key === key)?.label ?? key;
const toDraft = (p: GarmarrodiParameters) => Object.fromEntries(
  Object.entries(p).map(([key, value]) => [key, String(value)]),
) as Record<ParameterKey, string>;
const normalizeNumber = (value: string) => Number(value.trim()
  .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
  .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
  .replace(/٫/g, "."));
const format = (value: number) => String(Math.round(value));

function ModelEntity({ entity }: { entity: Entity }) {
  const common = { stroke: entity.layer === "center" ? "#ff00ff" : "#00ff00",
    strokeWidth: 1, vectorEffect: "non-scaling-stroke",
    strokeDasharray: entity.layer === "center" ? "12 3 2 3" : undefined,
    "data-entity-id": entity.id };
  if (entity.kind === "line") return <line {...common} x1={entity.from.x} y1={entity.from.y} x2={entity.to.x} y2={entity.to.y} />;
  if (entity.kind === "circle") return <circle {...common} cx={entity.center.x} cy={entity.center.y} r={entity.radius} strokeDasharray={undefined} />;
  return <path {...common} d={polylinePath(entity.vertices, entity.closed)} />;
}

function DimensionView({ dimension }: { dimension: Dimension }) {
  const { from, to, start, end, label, angle, displaced } = dimension;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const text = `${dimension.code ? `${dimension.code} = ` : ""}${format(dimension.value)}`;
  if (length < 0.0001) return <g className={styles.cadDimension} data-dimension={dimension.id}>
    <text x={label.x} y={-label.y} textAnchor="middle" dominantBaseline="central"
      transform={`rotate(${-angle} ${label.x} ${-label.y})`} className={styles.cadDimensionLabel}>{text}</text>
  </g>;
  const unit = { x: (end.x - start.x) / length, y: (end.y - start.y) / length };
  const normal = { x: -unit.y, y: unit.x };
  const at = (distance: number) => ({ x: start.x + unit.x * distance, y: start.y + unit.y * distance });
  const textWidth = text.length * 31 + 24;
  const witness = (a: Point, b: Point) => {
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const extension = distance > 0 ? 18 / distance : 0;
    return <line x1={a.x} y1={-a.y} x2={b.x + (b.x - a.x) * extension} y2={-(b.y + (b.y - a.y) * extension)} />;
  };
  const segment = (a: Point, b: Point) => <line x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} />;
  const tick = (point: Point) => segment(
    { x: point.x - 22 * (unit.x + normal.x), y: point.y - 22 * (unit.y + normal.y) },
    { x: point.x + 22 * (unit.x + normal.x), y: point.y + 22 * (unit.y + normal.y) },
  );
  const midpoint = at(length / 2);
  return (
    <g className={styles.cadDimension} data-dimension={dimension.id}>
      {witness(from, start)}{witness(to, end)}
      {!displaced && length > textWidth + 70 ? <>
        {segment(start, at((length - textWidth) / 2))}
        {segment(at((length + textWidth) / 2), end)}
      </> : segment(start, end)}
      {tick(start)}{tick(end)}
      {displaced && Math.hypot(label.x - midpoint.x, label.y - midpoint.y) > 60 &&
        segment(Math.hypot(label.x - start.x, label.y - start.y) < Math.hypot(label.x - end.x, label.y - end.y) ? start : end, label)}
      <text x={label.x} y={-label.y} textAnchor="middle" dominantBaseline="central"
        transform={`rotate(${-angle} ${label.x} ${-label.y})`} className={styles.cadDimensionLabel}>{text}</text>
    </g>
  );
}

function GarmarrodiDrawing({ parameters, mode }: { parameters: GarmarrodiParameters; mode: EntranceMode }) {
  const scene = useMemo(() => buildGarmarrodi(parameters, mode), [parameters, mode]);
  const id = useId().replace(/:/g, "");
  const { left, bottom, right, top } = scene.bounds;
  const width = right - left;
  const height = top - bottom;
  return (
    <svg viewBox={`${left} ${-top} ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="img" direction="ltr"
      aria-labelledby={`${id}-title ${id}-description`} data-testid="garmarrodi-drawing">
      <title id={`${id}-title`}>{`پلان garmarrodi؛ ${mode === "tunnel" ? "دو ورودی تونلی" : "تک‌ورودی"}`}</title>
      <desc id={`${id}-description`}>
        مختصات بر حسب میلی‌متر؛ مبدأ گوشهٔ داخلی پایین چاه، محور X به راست و Y به بالا.
        {scene.dimensions.map((entry) => `${entry.code ?? "اندازه"} = ${format(entry.value)}`).join("؛ ")}
      </desc>
      <defs>
        <pattern id={`${id}-minor-grid`} width="100" height="100" patternUnits="userSpaceOnUse">
          <path d="M 100 0 H 0 V 100" fill="none" stroke="#2c3540" strokeWidth="2" />
        </pattern>
        <pattern id={`${id}-grid`} width="500" height="500" patternUnits="userSpaceOnUse">
          <rect width="500" height="500" fill={`url(#${id}-minor-grid)`} />
          <path d="M 500 0 H 0 V 500" fill="none" stroke="#37424e" strokeWidth="3" />
        </pattern>
      </defs>
      <rect x={left} y={-top} width={width} height={height} fill={`url(#${id}-grid)`} opacity="0.4" />
      <g transform="scale(1,-1)" fill="none" data-testid="garmarrodi-model">
        {scene.entities.map((entity) => <ModelEntity entity={entity} key={entity.id} />)}
      </g>
      {scene.dimensions.map((dimension) => <DimensionView dimension={dimension} key={dimension.id} />)}
      <g className={styles.coordinateMarker} transform={`translate(${left + 110} ${-bottom - 90})`}>
        <path d="M 0 -180 V 0 H 180 M -15 -165 L 0 -180 L 15 -165 M 165 -15 L 180 0 L 165 15" />
        <text x="190" y="10" textAnchor="start">X</text><text x="-10" y="-205" textAnchor="start">Y</text>
        <text x="0" y="70" textAnchor="start" direction="ltr" unicodeBidi="bidi-override">0,0</text>
      </g>
    </svg>
  );
}

export default function GarmarrodiPlan() {
  const [mode, setMode] = useState<EntranceMode>("single");
  const [draftMode, setDraftMode] = useState<EntranceMode>("single");
  const [parameters, setParameters] = useState<GarmarrodiParameters>({ ...DEFAULT_GARMARRODI });
  const [draft, setDraft] = useState(() => toDraft(DEFAULT_GARMARRODI));
  const [errors, setErrors] = useState<Partial<Record<ParameterKey, string>>>({});
  const [suggestion, setSuggestion] = useState<GarmarrodiSuggestion | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [status, setStatus] = useState("نقشه با ابعاد مرجع ترسیم شده است.");
  const derived = useMemo(() => buildGarmarrodi(parameters).derived, [parameters]);
  const draftRearSpace = normalizeNumber(draft.CB) + normalizeNumber(draft.cabinWall);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, normalizeNumber(value)])) as GarmarrodiParameters;
    const nextErrors = validateGarmarrodi(next, draftMode);
    setErrors(nextErrors);
    setSuggestion(Object.keys(nextErrors).length ? suggestGarmarrodi(next, draftMode) : null);
    if (Object.keys(nextErrors).length) {
      if (detailFields.some((field) => nextErrors[field.key])) setDetailsOpen(true);
      setStatus("ابعاد را اصلاح کنید؛ نقشهٔ نمایش‌داده‌شده مربوط به آخرین ابعاد معتبر است.");
      return;
    }
    setParameters(next);
    setMode(draftMode);
    setStatus("نقشه و تمام اندازه‌گذاری‌ها با ابعاد جدید ترسیم شدند.");
  }

  function reset() {
    setMode("single"); setDraftMode("single");
    setParameters({ ...DEFAULT_GARMARRODI }); setDraft(toDraft(DEFAULT_GARMARRODI)); setErrors({});
    setSuggestion(null);
    setStatus("نقشه به ابعاد مرجع بازگشت.");
  }

  function field({ key, label, code, unit = "میلی‌متر" }: Field) {
    const displayedCode = key === "JJ" && draftMode === "tunnel" ? "JJ-F" : code;
    return <div className={styles.field} key={key}>
      <label htmlFor={`garmarrodi-${key}`}>{label} <bdi className={styles.fieldCode} dir="ltr">{displayedCode}</bdi></label>
      <div className={styles.inputGroup}>
        <input id={`garmarrodi-${key}`} name={key} value={draft[key]} inputMode="decimal" dir="ltr" maxLength={24}
          onChange={(event) => { setDraft({ ...draft, [key]: event.target.value }); setSuggestion(null); }}
          aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `garmarrodi-error-${key}` : undefined} />
        <span>{unit}</span>
      </div>
      {errors[key] && <p className={styles.error} id={`garmarrodi-error-${key}`} role="alert">{errors[key]}</p>}
      {errors[key] && suggestion && <p className={styles.fieldSuggestion}>مقدار این فیلد در مجموعهٔ پیشنهادی: <bdi dir="ltr">{suggestion.values[key]}</bdi> {unit}</p>}
    </div>;
  }

  return (
    <section className={styles.garmarrodi} aria-labelledby="garmarrodi-title">
      <div className={styles.planHeading}>
        <div><h1 id="garmarrodi-title" dir="ltr">garmarrodi</h1><p>پلان چاه، کابین و وزنهٔ تعادل</p></div>
        <span className={styles.badge}>ترسیم بر اساس ابعاد</span>
      </div>
      <form onSubmit={submit} className={styles.parametricControls} noValidate>
        <fieldset className={styles.entranceChoices}>
          <legend>تعداد ورودی کابین</legend>
          <label><input type="radio" name="entrance-mode" value="single" checked={draftMode === "single"}
            onChange={() => { setDraftMode("single"); setErrors({}); setSuggestion(null); }} /> تک‌ورودی</label>
          <label><input type="radio" name="entrance-mode" value="tunnel" checked={draftMode === "tunnel"}
            onChange={() => { setDraftMode("tunnel"); setErrors({}); setSuggestion(null); }} /> دو ورودی تونلی (روبه‌رو)</label>
        </fieldset>
        <fieldset className={styles.parameterFields}>
          <legend>ابعاد چاه و کابین</legend><div className={styles.parameterGrid}>{mainFields.map(field)}</div>
        </fieldset>
        {draftMode === "tunnel" && <fieldset className={styles.parameterFields}>
          <legend>درب عقب · مقابل درب جلو</legend>
          <div className={styles.parameterGrid}>{rearFields.map(field)}</div>
          <p className={styles.entranceNote}>عرض دو بازشو مستقل است. فضای لازم بر اساس ابعاد همین مدل درب محاسبه می‌شود؛ ابعاد چاه و کابین خودکار تغییر نمی‌کنند.
            {Number.isFinite(draftRearSpace) && <> فضای فعلی پشت کابین: <bdi dir="ltr">{format(draftRearSpace)} mm</bdi>.</>}</p>
        </fieldset>}
        <details className={styles.mechanicalDetails} open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
          <summary>دیواره‌ها، درب، ریل و فلکه‌ها</summary><div className={styles.parameterGrid}>{detailFields.map(field)}</div>
        </details>
        <div className={styles.parameterActions}>
          <button type="submit" className={styles.process}>به‌روزرسانی نقشه</button>
          <button type="button" className={styles.referenceReset} onClick={reset}><RotateCcw size={16} aria-hidden="true" /> ابعاد مرجع</button>
          <p role="status">{status}</p>
        </div>
        {Object.keys(errors).length > 0 && <section className={styles.validationSummary} aria-labelledby="garmarrodi-errors-title">
          <h2 id="garmarrodi-errors-title">نتیجهٔ بررسی ابعاد</h2>
          <ul>{Object.entries(errors).map(([key, message]) => <li key={key}><strong>{parameterLabel(key)}:</strong> {message}</li>)}</ul>
          {suggestion && <>
            <p>{suggestion.reference ? "این مجموعهٔ مرجع، یک نمونهٔ قابل ترسیم است؛ برای ورودی‌های فعلی پیشنهاد نزدیک پیدا نشد." : "مقادیر زیر با هم بررسی شده‌اند و در مدل هندسی فعلی قابل ترسیم هستند. تغییرات وابسته را با هم وارد کنید."}</p>
            <dl className={styles.suggestionValues}>{suggestion.changes.map(({ key, value }) => <div key={key}>
              <dt>{parameterLabel(key)}</dt><dd dir="ltr" data-suggestion={key}>{value}</dd>
            </div>)}</dl>
            <button type="button" className={styles.referenceReset} onClick={() => {
              setDraft(toDraft(suggestion.values)); setSuggestion(null); setErrors({});
              setStatus("پیشنهادها فقط در فرم وارد شدند؛ برای بررسی و رسم، «به‌روزرسانی نقشه» را بزنید.");
            }}>وارد کردن پیشنهادها در فرم</button>
            <p>این پیشنهادها برای جاگیری در همین مدل هستند و خودکار روی نقشه اعمال نمی‌شوند.</p>
          </>}
        </section>}
      </form>
      <div className={styles.planSheet}>
        <div className={styles.panelHeader}>
          <h2><Crosshair size={17} aria-hidden="true" /> پلان و جزئیات</h2><span className={styles.mono} dir="ltr">TOP / XY</span>
        </div>
        <figure className={styles.cadFigure}>
          <div className={styles.cadViewport}>
            <div className={styles.cadDrawing}><GarmarrodiDrawing parameters={parameters} mode={mode} /></div>
          </div>
          <figcaption className={styles.panelFooter}>
            <span className={styles.units}><Ruler size={16} aria-hidden="true" /> تمام اندازه‌ها به میلی‌متر</span>
            <span>مبدأ: گوشهٔ داخلی پایین چاه</span>
            <span data-testid="applied-entrance-mode">{mode === "tunnel" ? "دو ورودی تونلی" : "تک‌ورودی"}</span>
          </figcaption>
        </figure>
      </div>
      <dl className={styles.planDimensions} aria-label="اندازه‌های اصلی نقشه">
        {[["AH", "عرض چاه", parameters.AH], ["BH", "عمق چاه", parameters.BH],
          ["AA", "عرض مفید کابین", parameters.AA], ["AS", "عرض بیرونی کابین", derived.AS],
          ["BB", "عمق مفید کابین", parameters.BB], ["JJ", "عرض بازشو", parameters.JJ],
        ].map(([code, label, value]) => <div key={code}>
          <dt>{label}</dt><dd dir="ltr">{code === "JJ" && mode === "tunnel" ? "JJ-F" : code} = {format(Number(value))}</dd>
        </div>)}
      </dl>
      {mode === "tunnel" && <p className={styles.entranceNote} dir="ltr">JJ-F = {format(parameters.JJ)} mm · JJ-R = {format(parameters.rearJJ)} mm</p>}
    </section>
  );
}
