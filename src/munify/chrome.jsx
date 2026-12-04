// Ezra360 Munify — the platform's own chrome.
//
// This file is a deliberate departure from the shared Fluent 2 design system
// the other prototypes use. Munify is an existing product with an existing
// look, and a bid screenshot has to be of *that* product: the steel-blue
// application bar, the terracotta module bar beneath it, the black command
// strip, the grey section bands with blue headings, and the two-column
// label-left form grid.
//
// Colours are sampled from the product, not approximated.
//
// The exported names deliberately mirror the design system's — Card, Stat,
// Pill, Btn, Tabs, ViewHeader — so a view can be moved onto the platform look
// by changing its import line and nothing else.
import { useState } from "react";
import {
  Search20Regular, Add20Filled, ChevronDown20Regular, ChevronUp20Regular,
  LineHorizontal320Regular, Dismiss20Regular,
} from "@fluentui/react-icons";
import { I } from "../components/Icon.jsx";
import { MU, FONT } from "./tokens.js";

// ─── Application bar ──────────────────────────────────────────────────────────
export function AppBar({ product = "Munify", user = "Vice Mkansi", initials = "VM", onMenu, customisations = "Customizations" }) {
  return (
    <div style={{
      background: MU.appBar, color: MU.appBarInk, height: 38, flexShrink: 0,
      display: "flex", alignItems: "center", gap: 14, padding: "0 14px", fontFamily: FONT,
    }}>
      {/* Logo lockup — the mark and the wordmark sit in a lighter plate */}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, flexShrink: 0 }}>
        <img src="/logo.svg" alt="Ezra360" style={{ height: 20, filter: "brightness(0) invert(1)" }} />
        <span style={{ width: 1, height: 20, background: "rgba(255,255,255,0.5)", margin: "0 5px" }} />
        <span style={{ fontSize: 15, fontWeight: 400 }}>{product}</span>
      </span>

      <button onClick={onMenu} title="Menu" style={{
        background: "none", border: "none", cursor: "pointer", color: "#fff",
        display: "inline-flex", padding: 2, flexShrink: 0,
      }}>
        <I as={LineHorizontal320Regular} size={18} />
      </button>

      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12.5, flexShrink: 0, cursor: "pointer" }}>
        {customisations} <I as={ChevronDown20Regular} size={13} />
      </span>

      <span style={{ flex: 1 }} />

      <span style={{
        width: 24, height: 24, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.85)",
        display: "grid", placeItems: "center", flexShrink: 0, cursor: "pointer",
      }}>
        <I as={Add20Filled} size={13} color="#fff" />
      </span>

      <span style={{
        display: "inline-flex", alignItems: "center", gap: 8, flexShrink: 0,
        borderBottom: "1px solid rgba(255,255,255,0.75)", padding: "2px 2px 3px", minWidth: 230,
      }}>
        <span style={{ flex: 1, fontSize: 12.5, color: "rgba(255,255,255,0.72)" }}>Search…</span>
        <I as={Search20Regular} size={15} color="#fff" />
      </span>

      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12.5, flexShrink: 0 }}>
        <span style={{ fontSize: 10, opacity: 0.8 }}>▾</span> {user}
      </span>
      <span style={{
        width: 27, height: 27, borderRadius: "50%", background: "#fff", color: MU.appBar,
        display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0,
      }}>{initials}</span>
    </div>
  );
}

// ─── Module bar ───────────────────────────────────────────────────────────────
// The terracotta strip. Each item carries the small square glyph the platform
// uses; the active one is held in a darker plate.
export function ModuleBar({ items, active, onSelect }) {
  return (
    <div style={{
      background: MU.moduleBar, flexShrink: 0, display: "flex", alignItems: "stretch",
      flexWrap: "wrap", fontFamily: FONT, minHeight: 24,
    }}>
      {items.map((it) => {
        const on = it.id === active;
        return (
          <button
            key={it.id}
            onClick={() => it.id && onSelect?.(it.id)}
            style={{
              background: on ? MU.moduleBarHover : "transparent",
              border: "none", cursor: it.id ? "pointer" : "default",
              color: "#fff", fontFamily: "inherit", fontSize: 11.5,
              padding: "4px 11px", display: "inline-flex", alignItems: "center", gap: 6,
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => { if (it.id && !on) e.currentTarget.style.background = MU.moduleBarHover; }}
            onMouseLeave={(e) => { if (it.id && !on) e.currentTarget.style.background = "transparent"; }}
          >
            <span style={{
              width: 9, height: 9, borderRadius: 2, background: "#fff", opacity: 0.92, flexShrink: 0,
            }} />
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Page title ───────────────────────────────────────────────────────────────
export function PageTitle({ badge, title, subtitle }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 14, padding: "12px 18px 10px",
      background: MU.page, fontFamily: FONT, flexShrink: 0,
    }}>
      <span style={{
        width: 36, height: 36, borderRadius: "50%", background: "#bdbdbd", color: "#fff",
        display: "grid", placeItems: "center", fontSize: 16, fontWeight: 600, flexShrink: 0,
      }}>{badge}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 23, fontWeight: 400, color: MU.ink, lineHeight: 1.2 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 11.5, color: MU.muted, marginTop: 2 }}>{subtitle}</div>}
      </div>
    </div>
  );
}

// ─── Command strip ────────────────────────────────────────────────────────────
// Black square buttons, hairline-separated, with the red close at the far end.
export function CommandBar({ commands = [], onClose, right }) {
  return (
    <div style={{
      display: "flex", alignItems: "stretch", background: MU.page, flexShrink: 0,
      borderBottom: `1px solid ${MU.lineSoft}`, fontFamily: FONT,
    }}>
      {commands.map((c) => (
        <button
          key={c.label}
          onClick={c.disabled ? undefined : c.onClick}
          title={c.title || c.label}
          style={{
            background: MU.command, color: "#fff", border: "none",
            borderRight: "1px solid #3a3a3a", cursor: c.disabled ? "not-allowed" : "pointer",
            fontFamily: "inherit", fontSize: 12, fontWeight: 400,
            padding: "9px 20px", minWidth: 96, opacity: c.disabled ? 0.45 : 1,
            display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
          }}
          onMouseEnter={(e) => { if (!c.disabled) e.currentTarget.style.background = MU.commandHover; }}
          onMouseLeave={(e) => (e.currentTarget.style.background = MU.command)}
        >
          {c.label}
        </button>
      ))}
      <span style={{
        flex: 1, background: MU.page, display: "flex", alignItems: "center",
        justifyContent: "flex-end", gap: 12, padding: "0 14px", minWidth: 0,
      }}>{right}</span>
      <button onClick={onClose} title="Close" style={{
        background: MU.close, color: "#fff", border: "none", cursor: "pointer",
        fontFamily: "inherit", fontSize: 12, padding: "9px 18px", minWidth: 42,
      }}>X</button>
    </div>
  );
}

// ─── Tab strip ────────────────────────────────────────────────────────────────
// Same prop shape as the design system's Tabs, so views move across unchanged.
export function Tabs({ items, active, onChange, right }) {
  const current = items.find((t) => t.id === active) || items[0];
  return (
    <div style={{
      display: "flex", alignItems: "stretch", justifyContent: "space-between",
      background: MU.tabBar, borderBottom: `1px solid ${MU.line}`, flexShrink: 0,
      fontFamily: FONT, flexWrap: "wrap",
    }}>
      <div role="tablist" style={{ display: "flex", alignItems: "stretch", overflowX: "auto" }}>
        {items.map((t) => {
          const on = t.id === current?.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => onChange(t.id)}
              style={{
                background: on ? "#fff" : "transparent", border: "none",
                borderBottom: on ? `3px solid ${MU.heading}` : "3px solid transparent",
                cursor: "pointer", fontFamily: "inherit",
                fontSize: 12.5, fontWeight: on ? 600 : 400,
                color: on ? MU.heading : "#4a4a4a",
                padding: "9px 16px", whiteSpace: "nowrap",
              }}
            >
              {t.label}
              {t.count != null && (
                <span style={{
                  marginLeft: 7, background: on ? MU.heading : "#c6c6c6", color: "#fff",
                  borderRadius: 2, padding: "1px 5px", fontSize: 10, fontWeight: 700,
                }}>{t.count}</span>
              )}
            </button>
          );
        })}
      </div>
      {right && <div style={{ display: "flex", alignItems: "center", padding: "0 12px" }}>{right}</div>}
    </div>
  );
}

// ─── Section ──────────────────────────────────────────────────────────────────
// The platform's collapsible panel: a grey band with a blue heading and a
// chevron, then white content. Takes the design system's Card props so views
// need no restructuring.
export function Card({ title, subtitle, right, children, pad = 16, style = {}, collapsible = true }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ background: MU.page, border: `1px solid ${MU.lineSoft}`, fontFamily: FONT, minWidth: 0, ...style }}>
      {(title || right) && (
        <div style={{
          background: MU.band, borderBottom: open ? `1px solid ${MU.lineSoft}` : "none",
          padding: "8px 14px", display: "flex", alignItems: "center", gap: 12,
        }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: MU.heading }}>{title}</div>
            {subtitle && <div style={{ fontSize: 11, color: MU.muted, marginTop: 2 }}>{subtitle}</div>}
          </div>
          {right}
          {collapsible && (
            <button onClick={() => setOpen((o) => !o)} style={{
              background: "none", border: "none", cursor: "pointer", color: MU.heading,
              display: "inline-flex", padding: 2, flexShrink: 0,
            }}>
              <I as={open ? ChevronUp20Regular : ChevronDown20Regular} size={16} />
            </button>
          )}
        </div>
      )}
      {open && <div style={{ padding: pad, minWidth: 0 }}>{children}</div>}
    </div>
  );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────
// Flat and bordered — the platform has no card shadows.
export function Stat({ label, value, sub, tone = MU.ink, icon, share, basis = 170 }) {
  return (
    <div style={{
      background: MU.page, border: `1px solid ${MU.line}`, borderTop: `3px solid ${MU.appBar}`,
      padding: "11px 14px", minWidth: 0, flex: `1 1 ${basis}px`, fontFamily: FONT,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
        {icon}
        <div style={{
          fontSize: 10.5, fontWeight: 600, color: MU.muted,
          textTransform: "uppercase", letterSpacing: "0.4px",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{label}</div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 22, fontWeight: 600, color: tone, lineHeight: 1.1 }}>{value}</span>
        {share != null && <span style={{ fontSize: 12, fontWeight: 600, color: MU.muted }}>{share}</span>}
      </div>
      {sub && <div style={{ fontSize: 10.5, color: MU.faint, marginTop: 3, lineHeight: 1.45 }}>{sub}</div>}
    </div>
  );
}

// ─── Status chip ──────────────────────────────────────────────────────────────
// Square-cornered, as the platform draws them.
export function Pill({ children, fg = MU.ink, bg = "#f0f0f0", outline = false, uppercase = true, style = {} }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 2,
      background: outline ? "transparent" : bg,
      border: `1px solid ${outline ? `${fg}66` : "transparent"}`,
      color: fg, textTransform: uppercase ? "uppercase" : "none",
      letterSpacing: uppercase ? "0.4px" : "normal", whiteSpace: "nowrap",
      fontFamily: FONT, ...style,
    }}>{children}</span>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────
export function Btn({ children, variant = "primary", size = "md", onClick, disabled, style = {}, title }) {
  const sz = {
    sm: { fontSize: 11, padding: "4px 11px" },
    md: { fontSize: 12, padding: "7px 16px" },
    lg: { fontSize: 13, padding: "8px 18px" },
  }[size];
  const v = {
    primary: { background: MU.command, color: "#fff", border: `1px solid ${MU.command}` },
    secondary: { background: "#f0f0f0", color: MU.ink, border: `1px solid ${MU.fieldLine}` },
    danger: { background: MU.close, color: "#fff", border: `1px solid ${MU.close}` },
    success: { background: MU.ok, color: "#fff", border: `1px solid ${MU.ok}` },
    ghost: { background: "transparent", color: MU.heading, border: `1px solid ${MU.heading}` },
  }[variant];
  return (
    <button
      type="button"
      title={title}
      onClick={disabled ? undefined : onClick}
      style={{
        borderRadius: 2, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 500,
        fontFamily: FONT, opacity: disabled ? 0.45 : 1, whiteSpace: "nowrap",
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
        flexShrink: 0, ...sz, ...v, ...style,
      }}
    >{children}</button>
  );
}

// ─── View header ──────────────────────────────────────────────────────────────
// Page title plus the black command strip, which is where the platform puts
// what the design system calls a header action.
export function ViewHeader({ title, subtitle, action, badge, commands = [], onClose }) {
  return (
    <>
      <PageTitle badge={badge || String(title || "?").charAt(0).toUpperCase()} title={title} subtitle={subtitle} />
      <CommandBar commands={commands} onClose={onClose} right={action} />
    </>
  );
}

// ─── Form grid ────────────────────────────────────────────────────────────────
export function FormGrid({ children, columns = 2 }) {
  return (
    <div style={{
      display: "grid", gap: "14px 48px",
      gridTemplateColumns: `repeat(${columns}, minmax(300px, 1fr))`,
      fontFamily: FONT,
    }}>{children}</div>
  );
}

export function Field({ label, required, hint, children, labelWidth = 170 }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, minWidth: 0 }}>
      <label style={{
        width: labelWidth, flexShrink: 0, paddingTop: 7,
        fontSize: 12, color: MU.label, fontWeight: 600, lineHeight: 1.3,
      }}>
        {label}{required && <span style={{ color: MU.required, marginLeft: 3 }}>*</span>}
      </label>
      <div style={{ flex: 1, minWidth: 0 }}>
        {children}
        {hint && <div style={{ fontSize: 10.5, color: MU.faint, marginTop: 4, lineHeight: 1.45 }}>{hint}</div>}
      </div>
    </div>
  );
}

export function TextField({ value, onChange, placeholder, readOnly, disabled, type = "text" }) {
  const ro = readOnly || disabled;
  return (
    <input
      type={type}
      value={value}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      style={{
        width: "100%", minHeight: 30, padding: "6px 9px", boxSizing: "border-box",
        border: `1px solid ${MU.fieldLine}`, borderRadius: 2, fontSize: 12.5,
        background: ro ? MU.readOnly : MU.field, color: MU.ink, fontFamily: FONT,
      }}
    />
  );
}

export function Select({ value, onChange, options, size = "md", disabled, style = {} }) {
  return (
    <span style={{ position: "relative", display: "block", ...style }}>
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        style={{
          width: "100%", minHeight: size === "sm" ? 26 : 30,
          padding: size === "sm" ? "3px 24px 3px 8px" : "6px 24px 6px 9px",
          boxSizing: "border-box", border: `1px solid ${MU.fieldLine}`, borderRadius: 2,
          fontSize: size === "sm" ? 11.5 : 12.5, background: MU.field, color: MU.ink,
          fontFamily: FONT, appearance: "none",
        }}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <span style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: MU.muted, fontSize: 10 }}>▾</span>
    </span>
  );
}

// The design system's FluentSelect hands back an event; keep that contract.
export const FluentSelect = Select;

export function Check({ checked, onChange, label }) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: onChange ? "pointer" : "default", fontFamily: FONT }}>
      <span style={{
        width: 18, height: 18, border: `1px solid ${MU.fieldLine}`, borderRadius: 2,
        background: "#fff", display: "grid", placeItems: "center", flexShrink: 0,
      }}>
        {checked && (
          <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M1.5 6.5 L4.5 9.5 L10.5 2.5" fill="none" stroke={MU.heading} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {label && <span style={{ fontSize: 12, color: MU.ink }}>{label}</span>}
    </label>
  );
}

// ─── Grid header / rows ───────────────────────────────────────────────────────
// The platform's list style: a grey header band, hairline rows, no shadows.
export function GridHead({ children }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10, padding: "6px 14px",
      background: MU.band, borderBottom: `1px solid ${MU.line}`,
      fontSize: 10, fontWeight: 700, color: MU.muted,
      textTransform: "uppercase", letterSpacing: "0.4px", fontFamily: FONT,
    }}>{children}</div>
  );
}

export function GridRow({ children, onClick, tone, style = {} }) {
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 10, padding: "7px 14px",
        borderBottom: `1px solid ${MU.lineSoft}`, cursor: onClick ? "pointer" : "default",
        background: tone || "transparent", fontFamily: FONT, ...style,
      }}
      onMouseEnter={(e) => { if (onClick) e.currentTarget.style.background = MU.infoBg; }}
      onMouseLeave={(e) => { if (onClick) e.currentTarget.style.background = tone || "transparent"; }}
    >{children}</div>
  );
}

// ─── Status bar ───────────────────────────────────────────────────────────────
export function StatusBar({ left, right }) {
  return (
    <div style={{
      background: MU.status, borderTop: `1px solid #b8b7b5`, flexShrink: 0,
      padding: "3px 12px", display: "flex", alignItems: "center", justifyContent: "space-between",
      fontSize: 10.5, color: "#3a3a3a", fontFamily: FONT,
    }}>
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}

// ─── Close glyph, for drawers rendered inside the platform chrome ─────────────
export function CloseBtn({ onClick }) {
  return (
    <button onClick={onClick} style={{
      background: MU.close, color: "#fff", border: "none", cursor: "pointer",
      padding: "5px 9px", display: "inline-flex", alignItems: "center", fontFamily: FONT,
    }}><I as={Dismiss20Regular} size={15} /></button>
  );
}
