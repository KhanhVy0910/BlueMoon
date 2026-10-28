import type { ThemeConfig } from 'antd'

export const theme: ThemeConfig = {
  token: {
    colorPrimary: '#F46B35',
    colorInfo: '#3986E8',
    colorSuccess: '#18A66A',
    colorWarning: '#F3A62D',
    colorError: '#E45151',
    colorTextBase: '#202631',
    colorText: '#202631',
    colorTextSecondary: '#7C8492',
    colorBorder: '#E6E8EC',
    colorBorderSecondary: '#EDEFF3',
    colorBgLayout: '#F5F6F8',
    colorBgContainer: '#FFFFFF',
    borderRadius: 8,
    borderRadiusLG: 10,
    fontSize: 13,
    controlHeight: 36,
    fontFamily: "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    boxShadow: '0 6px 20px rgba(32, 38, 49, 0.06)',
  },
  components: {
    Layout: {
      siderBg: '#FFFFFF',
      headerBg: '#FFFFFF',
      bodyBg: '#F5F6F8',
      headerHeight: 64,
      headerPadding: '0 20px',
    },
    Menu: {
      itemBorderRadius: 8,
      itemHeight: 36,
      itemMarginInline: 8,
      itemSelectedBg: '#FFF0E9',
      itemSelectedColor: '#E85D2A',
      itemHoverBg: '#F7F8FA',
      itemColor: '#5D6573',
      subMenuItemBg: 'transparent',
      groupTitleColor: '#9AA1AE',
      iconSize: 16,
    },
    Table: {
      headerBg: '#F8F9FB',
      headerColor: '#697180',
      borderColor: '#EDEFF3',
      rowHoverBg: '#FFF9F5',
      cellPaddingBlock: 10,
      cellPaddingInline: 12,
      fontSize: 12.5,
    },
    Card: {
      borderRadiusLG: 10,
    },
    Button: {
      fontWeight: 600,
      primaryShadow: '0 4px 10px rgba(244, 107, 53, 0.22)',
    },
    Tag: {
      borderRadiusSM: 99,
      defaultBg: '#F3F4F6',
      defaultColor: '#616A78',
    },
    Tabs: {
      itemColor: '#7C8492',
      itemSelectedColor: '#E85D2A',
      inkBarColor: '#F46B35',
      titleFontSize: 13,
    },
    Drawer: {
      paddingLG: 20,
    },
    Modal: {
      borderRadiusLG: 12,
    },
    Statistic: {
      contentFontSize: 26,
    },
    Select: {
      optionSelectedBg: '#FFF0E9',
    },
    Segmented: {
      itemSelectedBg: '#FFFFFF',
      itemSelectedColor: '#E85D2A',
    },
  },
}
