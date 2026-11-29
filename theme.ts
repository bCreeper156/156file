import type { GlobalThemeOverrides } from 'naive-ui'
import type { AccentColor } from '@/types'

/* ============================================================
   naive-ui 会把 common.primaryColor / infoColor 等解析成 rgba，
   无法接收 CSS 变量（var() 会抛 Invalid color value）。
   因此 naive 需要解析的颜色一律用真实 hex，并按当前强调色+明暗
   重新生成 overrides；其余表面色仍走 CSS 变量（seemly 不解析）。
   ============================================================ */

type AccentPalette = { light: { primary: string; onPrimary: string }; dark: { primary: string; onPrimary: string } }

/** 各强调色在浅/深色下的主色与反色（需与 styles/accent.css 保持一致） */
export const accentPalettes: Record<AccentColor, AccentPalette> = {
  purple: {
    light: { primary: '#6750a4', onPrimary: '#ffffff' },
    dark: { primary: '#d0bcff', onPrimary: '#381e72' },
  },
  blue: {
    light: { primary: '#0061a4', onPrimary: '#ffffff' },
    dark: { primary: '#a6cdff', onPrimary: '#003258' },
  },
  red: {
    light: { primary: '#ba1a1a', onPrimary: '#ffffff' },
    dark: { primary: '#ffb4ab', onPrimary: '#690005' },
  },
  pink: {
    light: { primary: '#b0138c', onPrimary: '#ffffff' },
    dark: { primary: '#ffa8e0', onPrimary: '#580042' },
  },
  green: {
    light: { primary: '#2e7d32', onPrimary: '#ffffff' },
    dark: { primary: '#67d07c', onPrimary: '#003911' },
  },
  yellow: {
    light: { primary: '#8a5a00', onPrimary: '#ffffff' },
    dark: { primary: '#ffd666', onPrimary: '#443100' },
  },
}

/** 混色：向 white(0) 或 black(1) 偏移 ratio，返回 #rrggbb */
function blend(hex: string, towardBlack: boolean, ratio: number): string {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  const target = towardBlack ? 0 : 255
  const mix = (c: number) => Math.round(c + (target - c) * ratio)
  const to = (c: number) => c.toString(16).padStart(2, '0')
  return `#${to(mix(r))}${to(mix(g))}${to(mix(b))}`
}

/**
 * 依据当前强调色与明暗生成 naive-ui 主题覆盖。
 * @param dark      是否深色
 * @param accent    强调色（色系）
 */
export function createM3Overrides(dark: boolean, accent: AccentColor): GlobalThemeOverrides {
  const { primary, onPrimary } = accentPalettes[accent][dark ? 'dark' : 'light']

  return {
    common: {
      primaryColor: primary,
      primaryColorHover: blend(primary, false, 0.08),
      primaryColorPressed: blend(primary, true, 0.12),
      primaryColorSuppl: primary,
      infoColor: primary,
      infoColorHover: blend(primary, false, 0.08),
      infoColorPressed: blend(primary, true, 0.12),
      successColor: '#3B8054',
      warningColor: '#8A6D1F',
      errorColor: '#B3261E',
      errorColorHover: '#C73A33',
      errorColorPressed: '#8C1D18',
      bodyColor: 'transparent',
      cardColor: 'var(--md-sys-color-surface-container-low)',
      modalColor: 'var(--md-sys-color-surface-container-high)',
      popoverColor: 'var(--md-sys-color-surface-container-high)',
      tableColor: 'transparent',
      borderRadius: '20px',
      borderRadiusSmall: '12px',
      fontFamily:
        "'Segoe UI', 'PingFang SC', 'Microsoft YaHei', system-ui, -apple-system, sans-serif",
      fontSize: '14px',
      textColorBase: 'var(--md-sys-color-on-surface)',
      textColor1: 'var(--md-sys-color-on-surface)',
      textColor2: 'var(--md-sys-color-on-surface-variant)',
      textColor3: 'var(--md-sys-color-outline)',
      dividerColor: 'var(--md-sys-color-outline-variant)',
      borderColor: 'var(--md-sys-color-outline-variant)',
      hoverColor: 'var(--md-sys-color-surface-container)',
      inputColor: 'var(--md-sys-color-surface-container-low)',
      inputColorDisabled: 'var(--md-sys-color-surface-container)',
    },
    Button: {
      heightMedium: '40px',
      borderRadiusMedium: '20px',
      fontWeight: '600',
      colorHoverPrimary: blend(primary, false, 0.08),
      colorPressedPrimary: blend(primary, true, 0.12),
      textColorPrimary: onPrimary,
    },
    Input: {
      borderRadius: '12px',
      heightMedium: '40px',
      color: 'var(--md-sys-color-surface-container-low)',
      colorFocus: 'var(--md-sys-color-surface-container-low)',
      border: '1px solid var(--md-sys-color-outline)',
      borderHover: '1px solid var(--md-sys-color-on-surface)',
      borderFocus: `2px solid ${primary}`,
      boxShadowFocus: 'none',
    },
    Dialog: {
      borderRadius: '28px',
      padding: '24px',
    },
    Drawer: {
      borderRadius: '24px',
    },
    Dropdown: {
      borderRadius: '12px',
      color: 'var(--md-sys-color-surface-container-high)',
    },
    Select: {
      peers: {
        InternalSelection: {
          heightMedium: '40px',
          borderRadius: '12px',
        },
      },
    },
    Progress: {
      railColor: 'var(--md-sys-color-surface-container-highest)',
    },
    Slider: {
      railColor: 'var(--md-sys-color-outline-variant)',
      fillColor: primary,
    },
    Tag: {
      borderRadius: '16px',
    },
  }
}
