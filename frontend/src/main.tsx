import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App as AntApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import enUS from 'antd/locale/en_US'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import 'dayjs/locale/en'
import { createAppTheme } from './theme'
import { useLightTheme } from './lib/lightTheme'
import { I18nAutoTranslator, useLanguage } from './lib/i18n'
import { AuthProvider } from './context/AuthContext'
import { UiProvider } from './context/UiContext'
import App from './App'
import './index.css'

dayjs.locale('vi')

function RootProviders() {
  const { lightsOn } = useLightTheme()
  const { lang } = useLanguage()

  useEffect(() => {
    dayjs.locale(lang === 'en' ? 'en' : 'vi')
  }, [lang])

  return (
    <ConfigProvider theme={createAppTheme(lightsOn)} locale={lang === 'en' ? enUS : viVN}>
      <AntApp>
        <AuthProvider>
          <UiProvider>
            <BrowserRouter>
              <I18nAutoTranslator />
              <App />
            </BrowserRouter>
          </UiProvider>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootProviders />
  </React.StrictMode>,
)
