"use client";

import { useActionState, useState } from "react";
import { ArrowLeft, BoxSelect, Crosshair, Ruler } from "./icons";
import { processRectangle, type DimensionField, type RectangleGeometry } from "./actions";
import styles from "./rectangle-lab.module.css";

const shaftFields = [
  { name: "width", label: "عرض چاه", placeholder: "۱۸۰۰" },
  { name: "depth", label: "عمق چاه", placeholder: "۲۲۵۰" },
] as const;

const cabinFields = [
  { name: "jj", label: "عرض بازشو", code: "JJ", placeholder: "۹۰۰" },
  { name: "aa", label: "عرض مفید کابین", code: "AA", placeholder: "۱۱۰۰" },
  { name: "bb", label: "عرض بیرونی کابین", code: "BB", placeholder: "۱۲۰۰" },
] as const;

function outlineWithOpening(left: number, top: number, right: number, bottom: number, doorLeft: number, doorRight: number) {
  return `M ${doorLeft} ${bottom} H ${left} V ${top} H ${right} V ${bottom} H ${doorRight}`;
}

function HorizontalDimension({ left, right, fromY, lineY, label }: {
  left: number;
  right: number;
  fromY: number;
  lineY: number;
  label: string;
}) {
  return (
    <g>
      <path
        className={styles.dimensionLines}
        d={`M ${left} ${fromY + 4} V ${lineY + 4} M ${right} ${fromY + 4} V ${lineY + 4} M ${left} ${lineY} H ${right}
            M ${left - 3} ${lineY + 3} l 6 -6 M ${right - 3} ${lineY + 3} l 6 -6`}
      />
      <text className={styles.dimensionText} textAnchor="middle" x={(left + right) / 2} y={lineY - 5}>{label}</text>
    </g>
  );
}

function RectangleDrawing({ rectangle }: { rectangle: RectangleGeometry }) {
  const { x, y, width, height, widthMm, depthMm, cabin } = rectangle;
  const right = x + width;
  const bottom = y + height;
  const labelX = right + 23;
  const midY = y + height / 2;
  const doorLineY = bottom + 19;
  const description = `پلان چاه با عرض ${widthMm} و عمق ${depthMm} میلی‌متر`;

  return (
    <svg
      className={styles.drawing}
      viewBox="0 0 480 360"
      role="img"
      aria-label={cabin ? `${description}، عرض بازشو ${cabin.jjMm}، عرض مفید کابین ${cabin.aaMm} و عرض بیرونی کابین ${cabin.bbMm} میلی‌متر` : description}
    >
      {cabin ? (
        <>
          <path className={styles.outline} d={outlineWithOpening(x, y, right, bottom, cabin.doorLeft, cabin.doorRight)} />
          <g className={styles.cabinOutline}>
            <path d={outlineWithOpening(cabin.outerLeft, cabin.outerTop, cabin.outerRight, cabin.front, cabin.doorLeft, cabin.doorRight)} />
            <path d={outlineWithOpening(cabin.innerLeft, cabin.innerTop, cabin.innerRight, cabin.front, cabin.doorLeft, cabin.doorRight)} />
            <path d={`M ${cabin.doorLeft} ${cabin.front} V ${bottom} M ${cabin.doorRight} ${cabin.front} V ${bottom}`} />
          </g>
          <path className={styles.door} d={`M ${cabin.doorLeft} ${bottom} H ${cabin.doorRight}`} />
          <HorizontalDimension left={cabin.doorLeft} right={cabin.doorRight} fromY={bottom} lineY={doorLineY} label={`JJ ${cabin.jjMm}`} />
          <HorizontalDimension left={cabin.innerLeft} right={cabin.innerRight} fromY={cabin.front} lineY={doorLineY + 22} label={`AA ${cabin.aaMm}`} />
          <HorizontalDimension left={cabin.outerLeft} right={cabin.outerRight} fromY={cabin.front} lineY={doorLineY + 44} label={`BB ${cabin.bbMm}`} />
        </>
      ) : <rect className={styles.outline} x={x} y={y} width={width} height={height} />}
      <HorizontalDimension left={x} right={right} fromY={bottom} lineY={cabin ? doorLineY + 66 : bottom + 28} label={`${widthMm} mm`} />
      <g className={styles.dimensionLines}>
        <path d={`M ${right + 6} ${y} H ${labelX + 5} M ${right + 6} ${bottom} H ${labelX + 5} M ${labelX} ${y} V ${bottom}`} />
        <path d={`M ${labelX - 3} ${y + 3} l 6 -6 M ${labelX - 3} ${bottom + 3} l 6 -6`} />
      </g>
      <text className={styles.dimensionText} textAnchor="middle" x={labelX + 19} y={midY} transform={`rotate(-90 ${labelX + 19} ${midY})`}>
        {depthMm} mm
      </text>
    </svg>
  );
}

export default function RectangleLab() {
  const [values, setValues] = useState({ width: "", depth: "", jj: "", aa: "", bb: "" });
  const [state, formAction, pending] = useActionState(processRectangle, { status: "idle" });
  const rectangle = state.status === "drawn" ? state.rectangle : null;
  const errors = state.status === "invalid" ? state.errors : {};
  const cabinRequired = Boolean(values.jj.trim() || values.aa.trim() || values.bb.trim());

  function renderField({ name, label, placeholder, code }: {
    name: DimensionField;
    label: string;
    placeholder: string;
    code?: string;
  }) {
    const error = errors[name];
    const inputId = `rectangle-${name}`;

    return (
      <div className={styles.field} key={name}>
        <label htmlFor={inputId}>{label} {code && <bdi className={styles.fieldCode} dir="ltr">{code}</bdi>}</label>
        <div className={styles.inputGroup}>
          <input
            id={inputId} name={name} inputMode="decimal" dir="ltr"
            placeholder={placeholder} maxLength={16} required={!code || cabinRequired} disabled={pending}
            value={values[name]} onChange={(event) => setValues({ ...values, [name]: event.target.value })}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${name}-unit ${name}-error` : `${name}-unit`}
          />
          <span id={`${name}-unit`}>میلی‌متر</span>
        </div>
        {error && <p className={styles.error} id={`${name}-error`} role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className={styles.workspace}>
      <section className={styles.controls} aria-labelledby="rectangle-title">
        <h1 id="rectangle-title">ترسیم پلان چاه</h1>
        <p>ابعاد داخلی چاه را وارد کنید. برای ترسیم درب و کابین، هر سه اندازهٔ زیر را هم وارد کنید.</p>

        <form action={formAction} className={styles.form} noValidate>
          <div className={styles.shaftFields}>{shaftFields.map(renderField)}</div>
          <fieldset className={styles.cabinFields}>
            <legend>درب و کابین</legend>
            <p>جانمایی و عمق کابین بر اساس پلان L1 ایستگاه ۱۵ تقریبی است.</p>
            {cabinFields.map(renderField)}
          </fieldset>

          <button type="submit" disabled={pending} className={styles.process}>
            {pending ? "در حال پردازش…" : "پردازش"}
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
        </form>
      </section>

      <section className={styles.panel} aria-labelledby="rectangle-preview">
        <div className={styles.panelHeader}>
          <h2 id="rectangle-preview"><Crosshair size={17} aria-hidden="true" /> پیش‌نمایش پلان</h2>
          <span className={styles.mono} dir="ltr">TOP / 2D</span>
        </div>
        <div className={styles.viewport} aria-busy={pending}>
          {rectangle ? (
            <RectangleDrawing rectangle={rectangle} />
          ) : (
            <div className={styles.empty}>
              <BoxSelect size={40} strokeWidth={1.25} aria-hidden="true" />
              <p>ابعاد چاه را وارد و «پردازش» را انتخاب کنید.</p>
            </div>
          )}
          <svg className={styles.axes} viewBox="0 0 56 56" aria-hidden="true">
            <path d="M 12 10 V 44 H 46 M 8 14 L 12 10 L 16 14 M 42 40 L 46 44 L 42 48" />
            <text x="23" y="15">Y</text>
            <text x="47" y="32">X</text>
          </svg>
        </div>
        <div className={styles.panelFooter}>
          <span className={styles.units}><Ruler size={16} aria-hidden="true" /> میلی‌متر</span>
          <span role="status">
            {rectangle ? (
              <>{rectangle.cabin ? "پلان چاه و کابین ترسیم شد" : "پلان چاه ترسیم شد"} <bdi className={styles.mono} dir="ltr">{rectangle.widthMm} × {rectangle.depthMm}</bdi></>
            ) : "در انتظار ابعاد"}
          </span>
        </div>
      </section>
    </div>
  );
}
