import axios from 'axios'

export const TOKEN_KEY = 'bluemoon_token'
export const USER_KEY = 'bluemoon_user'

export const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = error?.config?.url ?? ''
    if (status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login?expired=1')
      }
    }
    return Promise.reject(error)
  },
)

export const uploadFile = async (url: string, file: File) => {
  const formData = new FormData()
  formData.append('file', file)
  const response = await api.post(url, formData)
  return response.data
}

export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { message?: string } | undefined)?.message ||
      (error.code === 'ECONNABORTED' ? 'Yêu cầu quá thời gian, vui lòng thử lại.' : error.message) ||
      'Không thể kết nối máy chủ.'
    )
  }
  if (error instanceof Error) return error.message
  return 'Đã xảy ra lỗi không xác định.'
}
