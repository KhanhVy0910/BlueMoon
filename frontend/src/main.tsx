import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App as AntApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import { theme } from './theme'
import { AuthProvider } from './context/AuthContext'
import { OnboardingProvider } from './context/OnboardingContext'
import { UiProvider } from './context/UiContext'
import App from './App'
import './index.css'

dayjs.locale('vi')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider theme={theme} locale={viVN}>
      <AntApp>
        <AuthProvider>
          <OnboardingProvider>
            <UiProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </UiProvider>
          </OnboardingProvider>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
)
