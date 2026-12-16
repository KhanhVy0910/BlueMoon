import { theme as antdTheme, type ThemeConfig } from 'antd'

const PALETTE = {
  primary: '#4F2AE8',
  primaryDark: '#3820B5',
  primaryLight: '#EAE5FF',
  secondary: '#8873ED',
  bg: '#F7F8FC',
  surface: '#FFFFFF',
  text: '#20212B',
  textSecondary: '#777B8B',
  muted: '#A0A3B1',
  border: '#ECEEF4',
  divider: '#F0F1F5',
  success: '#24B47E',
  warning: '#F3B847',
  danger: '#EB6B79',
  info: '#5299E8',
  pending: '#F1A45C',
  white: '#FFFFFF',
}

const FONT_FAMILY = "'Inter', 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"

export function createAppTheme(lightsOn: boolean): ThemeConfig {
  if (lightsOn) {
    return {
      algorithm: antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: PALETTE.primary,
        colorInfo: PALETTE.info,
        colorSuccess: PALETTE.success,
        colorWarning: PALETTE.warning,
        colorError: PALETTE.danger,
        colorLink: PALETTE.primary,
        colorTextBase: PALETTE.text,
        colorText: PALETTE.text,
        colorTextSecondary: PALETTE.textSecondary,
        colorTextTertiary: PALETTE.muted,
        colorTextQuaternary: PALETTE.muted,
        colorTextLightSolid: PALETTE.white,
        colorTextDescription: PALETTE.textSecondary,
        colorBorder: PALETTE.border,
        colorBorderSecondary: PALETTE.divider,
        colorBgLayout: PALETTE.bg,
        colorBgContainer: PALETTE.surface,
        colorBgElevated: PALETTE.surface,
        colorFillSecondary: PALETTE.bg,
        colorFillTertiary: PALETTE.divider,
        borderRadius: 10,
        borderRadiusLG: 14,
        fontSize: 13.5,
        controlHeight: 38,
        fontFamily: FONT_FAMILY,
        boxShadow: '0 8px 24px rgba(32, 33, 43, 0.06)',
      },
      components: {
        Layout: {
          siderBg: PALETTE.surface,
          headerBg: PALETTE.surface,
          bodyBg: PALETTE.bg,
          headerHeight: 64,
          headerPadding: '0 22px',
        },
        Menu: {
          itemBorderRadius: 10,
          itemHeight: 38,
          itemMarginInline: 8,
          itemSelectedBg: PALETTE.primaryLight,
          itemSelectedColor: PALETTE.primary,
          itemHoverBg: PALETTE.bg,
          itemColor: PALETTE.textSecondary,
          subMenuItemBg: 'transparent',
          groupTitleColor: PALETTE.muted,
          iconSize: 16,
        },
        Table: {
          headerBg: PALETTE.bg,
          headerColor: PALETTE.textSecondary,
          borderColor: PALETTE.divider,
          rowHoverBg: PALETTE.bg,
          cellPaddingBlock: 11,
          cellPaddingInline: 14,
          fontSize: 13.5,
        },
        Card: {
          borderRadiusLG: 14,
        },
        Button: {
          fontWeight: 600,
          primaryShadow: '0 4px 12px rgba(79, 42, 232, 0.18)',
        },
        Tag: {
          borderRadiusSM: 99,
          defaultBg: PALETTE.bg,
          defaultColor: PALETTE.textSecondary,
        },
        Tabs: {
          itemColor: PALETTE.textSecondary,
          itemSelectedColor: PALETTE.primary,
          inkBarColor: PALETTE.primary,
          titleFontSize: 13,
        },
        Drawer: {
          paddingLG: 22,
        },
        Modal: {
          borderRadiusLG: 16,
        },
        Statistic: {
          contentFontSize: 28,
        },
        Select: {
          optionSelectedBg: PALETTE.primaryLight,
        },
        Segmented: {
          itemSelectedBg: PALETTE.white,
          itemSelectedColor: PALETTE.primary,
        },
      },
    }
  }

  return {
    algorithm: antdTheme.darkAlgorithm,
    token: {
      colorPrimary: '#8873ED',
      colorInfo: PALETTE.info,
      colorSuccess: PALETTE.success,
      colorWarning: PALETTE.warning,
      colorError: PALETTE.danger,
      colorLink: '#8873ED',
      colorTextBase: '#F4F5FA',
      colorText: '#F4F5FA',
      colorTextSecondary: '#A9ADC0',
      colorTextTertiary: '#8A8FA3',
      colorTextQuaternary: '#6E7388',
      colorTextLightSolid: '#FFFFFF',
      colorTextDescription: '#A9ADC0',
      colorBorder: '#2A2D3D',
      colorBorderSecondary: '#232635',
      colorBgLayout: '#0F1017',
      colorBgContainer: '#171925',
      colorBgElevated: '#1D2030',
      colorFillSecondary: '#202334',
      colorFillTertiary: '#272A3A',
      borderRadius: 10,
      borderRadiusLG: 14,
      fontSize: 13.5,
      controlHeight: 38,
      fontFamily: FONT_FAMILY,
      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
    },
    components: {
      Layout: {
        siderBg: '#151722',
        headerBg: '#12141E',
        bodyBg: '#0F1017',
        headerHeight: 64,
        headerPadding: '0 22px',
      },
      Menu: {
        itemBorderRadius: 10,
        itemHeight: 38,
        itemMarginInline: 8,
        itemSelectedBg: 'rgba(79, 42, 232, 0.28)',
        itemSelectedColor: '#B7A8FF',
        itemHoverBg: 'rgba(255, 255, 255, 0.05)',
        itemColor: '#A9ADC0',
        subMenuItemBg: 'transparent',
        groupTitleColor: '#6E7388',
        iconSize: 16,
      },
      Table: {
        headerBg: '#1B1E2B',
        headerColor: '#A9ADC0',
        borderColor: '#26293A',
        rowHoverBg: '#1D2030',
        cellPaddingBlock: 11,
        cellPaddingInline: 14,
        fontSize: 13.5,
      },
      Card: {
        borderRadiusLG: 14,
      },
      Button: {
        fontWeight: 600,
        primaryShadow: '0 4px 14px rgba(79, 42, 232, 0.3)',
      },
      Tag: {
        borderRadiusSM: 99,
        defaultBg: '#232635',
        defaultColor: '#A9ADC0',
      },
      Tabs: {
        itemColor: '#A9ADC0',
        itemSelectedColor: '#B7A8FF',
        inkBarColor: '#8873ED',
        titleFontSize: 13,
      },
      Drawer: {
        paddingLG: 22,
      },
      Modal: {
        borderRadiusLG: 16,
      },
      Statistic: {
        contentFontSize: 28,
      },
      Select: {
        optionSelectedBg: '#2A2350',
      },
      Segmented: {
        itemSelectedBg: '#2A2350',
        itemSelectedColor: '#F4F5FA',
      },
    },
  }
}

export const theme: ThemeConfig = createAppTheme(true)
