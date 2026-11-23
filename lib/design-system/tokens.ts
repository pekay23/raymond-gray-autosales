/**
 * Design System Tokens - Raymond Gray Auto Sales
 * 
 * A cohesive design language for internal invoice workspace.
 * Based on the existing navy/teal brand with modern, accessible refinements.
 * 
 * Principles:
 * - Single accent color (teal) per view
 * - High contrast for accessibility (WCAG AA)
 * - Consistent spacing scale (4px base)
 * - Meaningful motion (compositor props only, ≤200ms)
 * - Typography hierarchy with text-balance/pretty
 */

export const tokens = {
  // ============================================
  // COLOR PALETTE
  // ============================================
  color: {
    // Brand colors (existing, refined for contrast)
    brand: {
      navy: {
        50: '#eef3f6',
        100: '#dce4ea',
        200: '#bccdd9',
        300: '#90a8c0',
        400: '#6380a3',
        500: '#436080',     // Primary text on light
        600: '#2d4863',
        700: '#1d3042',     // --ink (body text)
        800: '#132a43',     // --navy (headings, primary actions)
        900: '#0d1e2e',
        950: '#071118',
      },
      teal: {
        50: '#e6f7f8',
        100: '#ccefef',
        200: '#99dfdf',
        300: '#66cfcf',
        400: '#33bfbf',
        500: '#137e87',     // --teal (accent, links, focus)
        600: '#0f656c',
        700: '#0c4d53',
        800: '#09353a',
        900: '#061e20',
        950: '#030f10',
      },
    },

    // Semantic colors (WCAG AA compliant)
    semantic: {
      success: {
        light: '#2e7d32',   // 4.5:1 on white
        main: '#247b69',    // --green
        dark: '#1b5e20',
        bg: '#e8f5e9',
        border: '#81c784',
      },
      warning: {
        light: '#f57c00',
        main: '#e65100',    // --orange
        dark: '#bf360c',
        bg: '#fff3e0',
        border: '#ffb74d',
      },
      error: {
        light: '#e53935',
        main: '#c62828',    // 4.5:1 on white
        dark: '#b71c1c',
        bg: '#fff2f0',
        border: '#ef9a9a',
      },
      info: {
        light: '#29b6f6',
        main: '#039be5',
        dark: '#0277bd',
        bg: '#e3f2fd',
        border: '#90caf9',
      },
    },

    // Surface colors
    surface: {
      canvas: '#f2f5f7',    // --canvas (page background)
      white: '#ffffff',     // --white (card background)
      pale: '#eaf4ff',      // --pale (subtle highlights)
      cream: '#fff2d5',     // --cream (warnings)
      hover: '#f8fafb',     // Card hover
      active: '#eef5f7',    // Card active/pressed
      border: '#e3e9ee',    // Default border
      borderStrong: '#dce4ea', // --line (stronger borders)
      divider: '#d9e0e5',   // --divider
    },

    // Text colors (all WCAG AA on canvas/white)
    text: {
      primary: '#1d3042',   // --ink (body)
      secondary: '#4f6573', // Muted body
      tertiary: '#758493',  // --muted (labels, placeholders) - 4.5:1 on canvas
      inverse: '#ffffff',   // On navy/teal
      disabled: '#a0adb8',  // 3:1 on canvas (decoration only)
      link: '#137e87',      // --teal
      linkHover: '#0f656c',
    },

    // Focus ring (accessible)
    focus: {
      ring: '#137e87',      // --teal
      ringOffset: '#ffffff',
      width: '2px',
      offset: '2px',
    },
  },

  // ============================================
  // SPACING SCALE (4px base)
  // ============================================
  spacing: {
    0: '0',
    1: '0.25rem',  // 4px
    2: '0.5rem',   // 8px
    3: '0.75rem',  // 12px
    4: '1rem',     // 16px
    5: '1.25rem',  // 20px
    6: '1.5rem',   // 24px
    7: '1.75rem',  // 28px
    8: '2rem',     // 32px
    10: '2.5rem',  // 40px
    12: '3rem',    // 48px
    16: '4rem',    // 64px
    20: '5rem',    // 80px
    24: '6rem',    // 96px
  },

  // ============================================
  // TYPOGRAPHY
  // ============================================
  typography: {
    fontFamily: {
      sans: ['DM Sans', 'system-ui', 'sans-serif'],
      mono: ['DM Mono', 'ui-monospace', 'monospace'],
      display: ['Manrope', 'system-ui', 'sans-serif'],
    },
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1.5', letterSpacing: '0.02em' }],      // 12px
      sm: ['0.875rem', { lineHeight: '1.5', letterSpacing: '0.01em' }],     // 14px
      base: ['1rem', { lineHeight: '1.5', letterSpacing: '0' }],            // 16px
      lg: ['1.125rem', { lineHeight: '1.5', letterSpacing: '-0.01em' }],    // 18px
      xl: ['1.25rem', { lineHeight: '1.4', letterSpacing: '-0.02em' }],     // 20px
      '2xl': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.03em' }],   // 24px
      '3xl': ['1.875rem', { lineHeight: '1.2', letterSpacing: '-0.04em' }], // 30px
      '4xl': ['2.25rem', { lineHeight: '1.1', letterSpacing: '-0.05em' }],  // 36px
      '5xl': ['3rem', { lineHeight: '1.1', letterSpacing: '-0.06em' }],     // 48px
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },
    lineHeight: {
      tight: 1.1,
      snug: 1.375,
      normal: 1.5,
      relaxed: 1.625,
    },
    // Utility classes
    heading: {
      h1: 'text-4xl font-extrabold text-balance tracking-tight text-navy-800',
      h2: 'text-3xl font-bold text-balance tracking-tight text-navy-800',
      h3: 'text-2xl font-semibold text-balance text-navy-700',
      h4: 'text-xl font-semibold text-balance text-navy-700',
      h5: 'text-lg font-semibold text-balance text-navy-700',
      h6: 'text-base font-semibold text-balance text-navy-700',
    },
    body: {
      large: 'text-lg text-pretty text-navy-700',
      base: 'text-base text-pretty text-navy-700',
      small: 'text-sm text-pretty text-navy-600',
      xs: 'text-xs text-pretty text-navy-500',
    },
    label: {
      base: 'text-sm font-medium text-navy-700',
      small: 'text-xs font-medium text-navy-600 uppercase tracking-wider',
    },
    code: {
      base: 'text-sm font-mono text-navy-700 bg-navy-50 px-1.5 py-0.5 rounded',
      tabular: 'font-mono tabular-nums',
    },
  },

  // ============================================
  // BORDER RADIUS
  // ============================================
  radius: {
    none: '0',
    sm: '0.25rem',   // 4px - small elements (badges, chips)
    base: '0.375rem', // 6px - default (inputs, buttons)
    md: '0.5rem',    // 8px - cards, dropdowns
    lg: '0.75rem',   // 12px - modals, sheets
    xl: '1rem',      // 16px - large containers
    '2xl': '1.5rem', // 24px
    full: '9999px',  // Pills, avatars
  },

  // ============================================
  // SHADOWS (elevation scale)
  // ============================================
  shadow: {
    none: 'none',
    xs: '0 1px 2px 0 rgb(19 42 67 / 0.05)',
    sm: '0 1px 3px 0 rgb(19 42 67 / 0.08), 0 1px 2px -1px rgb(19 42 67 / 0.08)',
    base: '0 4px 6px -1px rgb(19 42 67 / 0.07), 0 2px 4px -2px rgb(19 42 67 / 0.07)',
    md: '0 10px 15px -3px rgb(19 42 67 / 0.08), 0 4px 6px -4px rgb(19 42 67 / 0.08)',
    lg: '0 20px 25px -5px rgb(19 42 67 / 0.08), 0 8px 10px -6px rgb(19 42 67 / 0.08)',
    xl: '0 25px 50px -12px rgb(19 42 67 / 0.12)',
    inner: 'inset 0 2px 4px 0 rgb(19 42 67 / 0.05)',
    // Focus ring shadow
    focus: '0 0 0 2px #fff, 0 0 0 4px #137e87',
  },

  // ============================================
  // TRANSITIONS (motion tokens)
  // ============================================
  transition: {
    // Only compositor props: transform, opacity
    fast: 'opacity 100ms ease-out, transform 100ms ease-out',
    base: 'opacity 150ms ease-out, transform 150ms ease-out',
    slow: 'opacity 200ms ease-out, transform 200ms ease-out',
    // Color transitions (paint props) - only for small local UI
    colorFast: 'color 100ms ease-out, background-color 100ms ease-out, border-color 100ms ease-out',
    colorBase: 'color 150ms ease-out, background-color 150ms ease-out, border-color 150ms ease-out',
  },

  // ============================================
  // Z-INDEX SCALE (fixed)
  // ============================================
  zIndex: {
    base: 0,
    dropdown: 100,
    sticky: 200,
    fixed: 300,
    modalBackdrop: 400,
    modal: 500,
    popover: 600,
    tooltip: 700,
    toast: 800,
    max: 9999,
  },

  // ============================================
  // BREAKPOINTS
  // ============================================
  breakpoint: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1480px', // App max-width
  },

  // ============================================
  // COMPONENT-SPECIFIC TOKENS
  // ============================================
  component: {
    input: {
      height: '2.5rem',        // 40px - comfortable touch target
      heightSm: '2rem',        // 32px - compact
      paddingX: '0.75rem',     // 12px
      paddingY: '0.5rem',      // 8px
      fontSize: '0.875rem',    // 14px
      placeholderColor: '#a0adb8',
      borderColor: '#d5e0e5',
      borderColorHover: '#137e87',
      borderColorFocus: '#137e87',
      borderColorError: '#c62828',
      bgColor: '#ffffff',
      bgColorDisabled: '#f2f5f7',
      radius: '0.375rem',      // 6px
      transition: 'border-color 150ms ease-out, box-shadow 150ms ease-out',
    },
    select: {
      height: '2.5rem',
      paddingX: '0.75rem',
      paddingY: '0.5rem',
      paddingRight: '2.5rem',  // Space for chevron
      fontSize: '0.875rem',
      chevronSize: '1rem',
      chevronColor: '#758493',
    },
    button: {
      height: '2.5rem',        // 40px minimum
      heightSm: '2rem',        // 32px
      paddingX: '1rem',        // 16px
      paddingXSm: '0.75rem',   // 12px
      fontSize: '0.875rem',    // 14px
      fontSizeSm: '0.75rem',   // 12px
      fontWeight: 600,
      radius: '0.375rem',      // 6px
      primary: {
        bg: '#132a43',         // navy-800
        bgHover: '#1d3042',    // navy-700
        bgActive: '#0d1e2e',   // navy-900
        bgDisabled: '#bccdd9', // navy-200
        text: '#ffffff',
      },
      secondary: {
        bg: '#ffffff',
        bgHover: '#f8fafb',
        bgActive: '#eef5f7',
        bgDisabled: '#f2f5f7',
        border: '#cbd7dd',
        borderHover: '#137e87',
        text: '#4f6573',
        textHover: '#132a43',
        textDisabled: '#a0adb8',
      },
      ghost: {
        bg: 'transparent',
        bgHover: '#f2f5f7',
        bgActive: '#eaf4ff',
        text: '#4f6573',
        textHover: '#132a43',
      },
      danger: {
        bg: '#c62828',
        bgHover: '#b71c1c',
        bgActive: '#8e0000',
        text: '#ffffff',
      },
    },
    card: {
      bg: '#ffffff',
      border: '#e3e9ee',
      borderHover: '#d9e2e8',
      radius: '0.5rem',        // 8px
      padding: '1rem',         // 16px
      shadow: '0 1px 3px 0 rgb(19 42 67 / 0.08)',
      shadowHover: '0 4px 12px 0 rgb(19 42 67 / 0.1)',
    },
    table: {
      headerBg: '#f2f5f7',
      headerText: '#4f6573',
      rowHover: '#f8fafb',
      rowStriped: '#fafbfc',
      borderColor: '#e3e9ee',
      cellPadding: '0.75rem 1rem',
    },
    badge: {
      paddingX: '0.5rem',
      paddingY: '0.125rem',
      fontSize: '0.625rem',    // 10px
      fontWeight: 600,
      radius: '9999px',
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
    },
    tooltip: {
      padding: '0.375rem 0.625rem',
      fontSize: '0.75rem',     // 12px
      bg: '#132a43',
      text: '#ffffff',
      radius: '0.25rem',       // 4px
      arrowSize: '0.375rem',
      gap: '0.375rem',
      maxWidth: '16rem',
    },
    modal: {
      overlayBg: 'rgba(19, 42, 67, 0.4)',
      contentBg: '#ffffff',
      radius: '0.75rem',       // 12px
      padding: '1.5rem',       // 24px
      maxWidth: '32rem',       // 512px
      shadow: '0 25px 50px -12px rgb(19 42 67 / 0.25)',
    },
    sidebar: {
      width: '20rem',          // 320px
      bg: '#ffffff',
      border: '#e3e9ee',
    },
    topbar: {
      height: '4.25rem',       // 68px
      bg: '#ffffff',
      border: '#e3e9ee',
    },
  },

  // ============================================
  // STATUS COLORS (for invoice status badges)
  // ============================================
  status: {
    draft: {
      bg: '#fff3e0',
      text: '#e65100',
      border: '#ffcc80',
      dot: '#e65100',
    },
    issued: {
      bg: '#e8f5e9',
      text: '#2e7d32',
      border: '#81c784',
      dot: '#2e7d32',
    },
    paid: {
      bg: '#e3f2fd',
      text: '#1565c0',
      border: '#90caf9',
      dot: '#1565c0',
    },
  },

  // ============================================
  // DOCUMENT KIND COLORS
  // ============================================
  documentKind: {
    consumable: {
      bg: '#eaf4ff',
      text: '#137e87',
      border: '#66cfcf',
    },
    automobile_works: {
      bg: '#fff2d5',
      text: '#e65100',
      border: '#ffb74d',
    },
  },
} as const;

// ============================================
// TYPE EXPORTS
// ============================================
export type Tokens = typeof tokens;
export type ColorScale = keyof typeof tokens.color.brand.navy;
export type Spacing = keyof typeof tokens.spacing;
export type Radius = keyof typeof tokens.radius;
export type Shadow = keyof typeof tokens.shadow;
export type FontSize = keyof typeof tokens.typography.fontSize;
export type FontWeight = keyof typeof tokens.typography.fontWeight;
export type ZIndex = keyof typeof tokens.zIndex;

// ============================================
// UTILITY FUNCTIONS
// ============================================

/** Get a color value by path (e.g., 'brand.navy.800') */
export function getColor(path: string): string {
  const keys = path.split('.');
  let value: unknown = tokens.color;
  for (const key of keys) {
    value = (value as Record<string, unknown>)?.[key];
    if (value === undefined) return '';
  }
  return typeof value === 'string' ? value : '';
}

/** Get spacing value */
export function getSpacing(key: Spacing): string {
  return tokens.spacing[key];
}

/** Get shadow value */
export function getShadow(key: Shadow): string {
  return tokens.shadow[key];
}

/** Get radius value */
export function getRadius(key: Radius): string {
  return tokens.radius[key];
}

/** Create a CSS custom property string for a token */
export function cssVar(path: string, fallback?: string): string {
  const varName = `--${path.replace(/\./g, '-')}`;
  return fallback ? `var(${varName}, ${fallback})` : `var(${varName})`;
}

/** Generate all CSS custom properties from tokens */
export function generateCssVariables(): Record<string, string> {
  const vars: Record<string, string> = {};
  
  // Colors
  Object.entries(tokens.color.brand).forEach(([scale, values]) => {
    Object.entries(values).forEach(([shade, value]) => {
      vars[`--color-brand-${scale}-${shade}`] = value;
    });
  });
  
  Object.entries(tokens.color.semantic).forEach(([category, values]) => {
    Object.entries(values).forEach(([shade, value]) => {
      vars[`--color-semantic-${category}-${shade}`] = value;
    });
  });
  
  Object.entries(tokens.color.surface).forEach(([key, value]) => {
    vars[`--color-surface-${key}`] = value;
  });
  
  Object.entries(tokens.color.text).forEach(([key, value]) => {
    vars[`--color-text-${key}`] = value;
  });
  
  Object.entries(tokens.color.focus).forEach(([key, value]) => {
    vars[`--color-focus-${key}`] = value;
  });
  
  // Spacing
  Object.entries(tokens.spacing).forEach(([key, value]) => {
    vars[`--spacing-${key}`] = value;
  });
  
  // Radius
  Object.entries(tokens.radius).forEach(([key, value]) => {
    vars[`--radius-${key}`] = value;
  });
  
  // Shadows
  Object.entries(tokens.shadow).forEach(([key, value]) => {
    vars[`--shadow-${key}`] = value;
  });
  
  // Z-index
  Object.entries(tokens.zIndex).forEach(([key, value]) => {
    vars[`--z-${key}`] = String(value);
  });
  
  // Component tokens
  Object.entries(tokens.component).forEach(([component, values]) => {
    if (typeof values === 'object' && values !== null) {
      Object.entries(values).forEach(([key, value]) => {
        if (typeof value === 'string' || typeof value === 'number') {
          vars[`--component-${component}-${key}`] = String(value);
        }
      });
    }
  });
  
  return vars;
}

export default tokens;