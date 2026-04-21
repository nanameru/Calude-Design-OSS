"use client";

import * as React from "react";
import { X } from "lucide-react";

interface StyleState {
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  color: string;
  backgroundColor: string;
  textAlign: string;
  lineHeight: string;
  letterSpacing: string;
  width: string;
  height: string;
  opacity: string;
  padding: string;
  margin: string;
  borderStyle: string;
  borderWidth: string;
  borderColor: string;
  borderRadius: string;
}

const KEYS: (keyof StyleState)[] = [
  "fontFamily",
  "fontSize",
  "fontWeight",
  "color",
  "backgroundColor",
  "textAlign",
  "lineHeight",
  "letterSpacing",
  "width",
  "height",
  "opacity",
  "padding",
  "margin",
  "borderStyle",
  "borderWidth",
  "borderColor",
  "borderRadius",
];

function readStyles(el: HTMLElement): StyleState {
  const cs = el.ownerDocument.defaultView?.getComputedStyle(el);
  const get = (prop: string): string => {
    if (!cs) return "";
    const v = cs.getPropertyValue(prop);
    return v?.trim() ?? "";
  };
  return {
    fontFamily: get("font-family"),
    fontSize: get("font-size"),
    fontWeight: get("font-weight"),
    color: toHex(get("color")),
    backgroundColor: toHex(get("background-color")),
    textAlign: get("text-align"),
    lineHeight: get("line-height"),
    letterSpacing: get("letter-spacing"),
    width: get("width"),
    height: get("height"),
    opacity: get("opacity"),
    padding: get("padding"),
    margin: get("margin"),
    borderStyle: get("border-top-style"),
    borderWidth: get("border-top-width"),
    borderColor: toHex(get("border-top-color")),
    borderRadius: get("border-top-left-radius"),
  };
}

function toHex(color: string): string {
  if (!color) return "";
  if (color.startsWith("#")) return color;
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
  if (!m) return color;
  const [, r, g, b] = m;
  const hex = (n: string) => Number(n).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function cssPropName(jsName: keyof StyleState): string {
  return jsName.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
}

export function EditPropertyPanel({
  selector,
  element,
  onClose,
}: {
  selector: string;
  element: HTMLElement;
  onClose: () => void;
}) {
  const [state, setState] = React.useState<StyleState>(() => readStyles(element));

  React.useEffect(() => {
    setState(readStyles(element));
  }, [element]);

  const apply = (key: keyof StyleState, value: string) => {
    setState((prev) => ({ ...prev, [key]: value }));
    const cssName = cssPropName(key);
    if (key === "borderStyle" || key === "borderWidth" || key === "borderColor") {
      element.style.setProperty(
        cssName.replace(/^border-/, "border-") as string,
        value
      );
      // Apply to all 4 sides
      element.style.borderStyle = state.borderStyle || "none";
      element.style.borderWidth = state.borderWidth || "0";
      element.style.borderColor = state.borderColor || "currentColor";
      // Overwrite with the new value after
      if (key === "borderStyle") element.style.borderStyle = value;
      if (key === "borderWidth") element.style.borderWidth = value;
      if (key === "borderColor") element.style.borderColor = value;
    } else if (key === "borderRadius") {
      element.style.borderRadius = value;
    } else {
      (element.style as unknown as Record<string, string>)[key] = value;
    }
  };

  return (
    <aside className="flex-shrink-0 w-[300px] border-l border-[var(--color-border)] bg-white overflow-auto scrollbar-thin">
      <div className="sticky top-0 flex items-center gap-2 px-4 py-3 border-b border-[var(--color-border)] bg-white z-10">
        <span className="chip chip-accent">Edit</span>
        <span className="mono text-[10px] text-[var(--color-ink-muted)] flex-1 truncate">
          {selector || element.tagName.toLowerCase()}
        </span>
        <button
          onClick={onClose}
          className="p-1 rounded-[var(--radius-xs)] hover:bg-black/5 text-[var(--color-ink-muted)]"
          aria-label="Close edit panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <Section title="Typography">
        <Row label="Font">
          <input
            type="text"
            value={state.fontFamily}
            onChange={(e) => apply("fontFamily", e.target.value)}
            className={fieldCls}
          />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          <Row label="Size">
            <input
              type="text"
              value={state.fontSize}
              onChange={(e) => apply("fontSize", e.target.value)}
              className={fieldCls}
              placeholder="16px"
            />
          </Row>
          <Row label="Weight">
            <select
              value={state.fontWeight}
              onChange={(e) => apply("fontWeight", e.target.value)}
              className={fieldCls}
            >
              {["100", "200", "300", "400", "500", "600", "700", "800", "900"].map(
                (w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                )
              )}
            </select>
          </Row>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Row label="Color">
            <ColorInput
              value={state.color}
              onChange={(v) => apply("color", v)}
            />
          </Row>
          <Row label="Align">
            <select
              value={state.textAlign}
              onChange={(e) => apply("textAlign", e.target.value)}
              className={fieldCls}
            >
              {["start", "left", "center", "right", "justify"].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Row>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Row label="Line-height">
            <input
              type="text"
              value={state.lineHeight}
              onChange={(e) => apply("lineHeight", e.target.value)}
              className={fieldCls}
              placeholder="1.5"
            />
          </Row>
          <Row label="Tracking">
            <input
              type="text"
              value={state.letterSpacing}
              onChange={(e) => apply("letterSpacing", e.target.value)}
              className={fieldCls}
              placeholder="0"
            />
          </Row>
        </div>
      </Section>

      <Section title="Box">
        <div className="grid grid-cols-2 gap-2">
          <Row label="Width">
            <input
              type="text"
              value={state.width}
              onChange={(e) => apply("width", e.target.value)}
              className={fieldCls}
            />
          </Row>
          <Row label="Height">
            <input
              type="text"
              value={state.height}
              onChange={(e) => apply("height", e.target.value)}
              className={fieldCls}
            />
          </Row>
        </div>
        <Row label="Background">
          <ColorInput
            value={state.backgroundColor}
            onChange={(v) => apply("backgroundColor", v)}
          />
        </Row>
        <Row label="Opacity">
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={state.opacity || "1"}
            onChange={(e) => apply("opacity", e.target.value)}
            className="w-full"
          />
        </Row>
      </Section>

      <Section title="Spacing">
        <Row label="Padding">
          <input
            type="text"
            value={state.padding}
            onChange={(e) => apply("padding", e.target.value)}
            className={fieldCls}
            placeholder="0"
          />
        </Row>
        <Row label="Margin">
          <input
            type="text"
            value={state.margin}
            onChange={(e) => apply("margin", e.target.value)}
            className={fieldCls}
            placeholder="0"
          />
        </Row>
      </Section>

      <Section title="Border">
        <div className="grid grid-cols-2 gap-2">
          <Row label="Style">
            <select
              value={state.borderStyle}
              onChange={(e) => apply("borderStyle", e.target.value)}
              className={fieldCls}
            >
              {["none", "solid", "dashed", "dotted"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Width">
            <input
              type="text"
              value={state.borderWidth}
              onChange={(e) => apply("borderWidth", e.target.value)}
              className={fieldCls}
            />
          </Row>
        </div>
        <Row label="Color">
          <ColorInput
            value={state.borderColor}
            onChange={(v) => apply("borderColor", v)}
          />
        </Row>
        <Row label="Radius">
          <input
            type="text"
            value={state.borderRadius}
            onChange={(e) => apply("borderRadius", e.target.value)}
            className={fieldCls}
          />
        </Row>
      </Section>

      <div className="text-[10px] text-[var(--color-ink-muted)] px-4 py-3 border-t border-[var(--color-border)]">
        Edits apply as inline styles and save back to the deck HTML.
      </div>
    </aside>
  );
}

const fieldCls =
  "w-full h-7 px-2 text-[12px] rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] bg-white focus:outline-none focus:border-[var(--color-accent)] focus:shadow-[0_0_0_2px_var(--color-accent-soft)]";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3 border-b border-[var(--color-border)]">
      <div className="mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-muted)] mb-2">
        {title}
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-[10px] text-[var(--color-ink-muted)] mb-0.5 inline-block">
        {label}
      </span>
      {children}
    </label>
  );
}

function ColorInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-1">
      <input
        type="color"
        value={value || "#000000"}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-9 rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] bg-white p-0 cursor-pointer"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={fieldCls + " mono text-[11px]"}
      />
    </div>
  );
}
