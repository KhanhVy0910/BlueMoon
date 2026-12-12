import { theme as antdTheme, type ThemeConfig } from 'antd'

export function createAppTheme(lightsOn: boolean): ThemeConfig {
  if (lightsOn) {
    return {
      algorithm: antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: '#F46B35',
        colorInfo: '#0EA5B7',
        colorSuccess: '#16A36A',
        colorWarning: '#F3A62D',
        colorError: '#E45151',
        colorTextBase: '#182230',
        colorText: '#182230',
        colorTextSecondary: '#64748B',
        colorBorder: '#E2E8F0',
        colorBorderSecondary: '#EDF1F6',
        colorBgLayout: '#F2F5F9',
        colorBgContainer: '#FFFFFF',
        borderRadius: 10,
        borderRadiusLG: 14,
        fontSize: 13,
        controlHeight: 38,
        fontFamily: "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        boxShadow: '0 8px 24px rgba(8, 28, 38, 0.06)',
      },
      components: {
        Layout: {
          siderBg: '#CF3F14',
          headerBg: '#DE4B1A',
          bodyBg: '#F2F5F9',
          headerHeight: 64,
          headerPadding: '0 22px',
        },
        Menu: {
          itemBorderRadius: 10,
          itemHeight: 38,
          itemMarginInline: 8,
          itemSelectedBg: 'rgba(8, 18, 26, 0.86)',
          itemSelectedColor: '#FFFFFF',
          itemHoverBg: 'rgba(8, 18, 26, 0.16)',
          itemColor: '#FFF5EE',
          subMenuItemBg: 'transparent',
          groupTitleColor: 'rgba(255, 245, 238, 0.78)',
          iconSize: 16,
        },
        Table: {
          headerBg: '#F8FAFC',
          headerColor: '#475569',
          borderColor: '#EDF1F6',
          rowHoverBg: '#F8FBFF',
          cellPaddingBlock: 11,
          cellPaddingInline: 14,
          fontSize: 12.5,
        },
        Card: {
          borderRadiusLG: 14,
        },
        Button: {
          fontWeight: 600,
          primaryShadow: '0 6px 16px rgba(244, 107, 53, 0.25)',
        },
        Tag: {
          borderRadiusSM: 99,
          defaultBg: '#F1F5F9',
          defaultColor: '#475569',
        },
        Tabs: {
          itemColor: '#64748B',
          itemSelectedColor: '#0F5964',
          inkBarColor: '#0EA5B7',
          titleFontSize: 13,
        },
        Drawer: {
          paddingLG: 22,
        },
        Modal: {
          borderRadiusLG: 16,
        },
        Statistic: {
          contentFontSize: 26,
        },
        Select: {
          optionSelectedBg: '#EEF8FA',
        },
        Segmented: {
          itemSelectedBg: '#FFFFFF',
          itemSelectedColor: '#0F5964',
        },
      },
    }
  }

  return {
    algorithm: antdTheme.darkAlgorithm,
    token: {
      colorPrimary: '#F46B35',
      colorInfo: '#0EA5B7',
      colorSuccess: '#16A36A',
      colorWarning: '#F3A62D',
      colorError: '#E45151',
      colorTextBase: '#E6F2F8',
      colorText: '#E6F2F8',
      colorTextSecondary: '#93B3C4',
      colorBorder: '#1B3A4B',
      colorBorderSecondary: '#152E3D',
      colorBgLayout: '#06151E',
      colorBgContainer: '#0B1E29',
      colorBgElevated: '#0F2735',
      borderRadius: 10,
      borderRadiusLG: 14,
      fontSize: 13,
      controlHeight: 38,
      fontFamily: "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      boxShadow: '0 10px 28px rgba(2, 10, 16, 0.42)',
    },
    components: {
      Layout: {
        siderBg: '#081C26',
        headerBg: '#0B2431',
        bodyBg: '#06151E',
        headerHeight: 64,
        headerPadding: '0 22px',
      },
      Menu: {
        itemBorderRadius: 10,
        itemHeight: 38,
        itemMarginInline: 8,
        itemSelectedBg: 'rgba(244, 107, 53, 0.2)',
        itemSelectedColor: '#FFFFFF',
        itemHoverBg: 'rgba(255, 255, 255, 0.06)',
        itemColor: '#CBD5E1',
        subMenuItemBg: 'transparent',
        groupTitleColor: '#94A3B8',
        iconSize: 16,
      },
      Table: {
        headerBg: '#0E2532',
        headerColor: '#CBD5E1',
        borderColor: '#183444',
        rowHoverBg: '#123040',
        cellPaddingBlock: 11,
        cellPaddingInline: 14,
        fontSize: 12.5,
      },
      Card: {
        borderRadiusLG: 14,
      },
      Button: {
        fontWeight: 600,
        primaryShadow: '0 6px 16px rgba(244, 107, 53, 0.28)',
      },
      Tag: {
        borderRadiusSM: 99,
      },
      Tabs: {
        itemColor: '#93B3C4',
        itemSelectedColor: '#67E8F9',
        inkBarColor: '#22D3EE',
        titleFontSize: 13,
      },
      Drawer: {
        paddingLG: 22,
      },
      Modal: {
        borderRadiusLG: 16,
      },
      Statistic: {
        contentFontSize: 26,
      },
      Select: {
        optionSelectedBg: '#143647',
      },
      Segmented: {
        itemSelectedBg: '#133242',
        itemSelectedColor: '#FFFFFF',
      },
    },
  }
}

export const theme: ThemeConfig = createAppTheme(false)
