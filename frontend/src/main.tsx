import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App as AntApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import { createAppTheme } from './theme'
import { useLightTheme } from './lib/lightTheme'
import { AuthProvider } from './context/AuthContext'
import { UiProvider } from './context/UiContext'
import App from './App'
import './index.css'

dayjs.locale('vi')

function RootProviders() {
  const { lightsOn } = useLightTheme()

  return (
    <ConfigProvider theme={createAppTheme(lightsOn)} locale={viVN}>
      <AntApp>
        <AuthProvider>
          <UiProvider>
            <BrowserRouter>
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
