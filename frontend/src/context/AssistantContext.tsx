import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { api, errorMessage } from '../lib/api'
import { getCurrentLang } from '../lib/i18n'
import {
  buildStaticTabContext,
  collectLivePageContext,
  usePageContext,
  type PageContextSnapshot,
} from '../lib/pageContext'

export type AssistantMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  pageTitle?: string
  pathname?: string
  attachedTabs?: string[]
}

export type AssistantConversation = {
  id: string
  title: string
  updatedAt: string
  messages: AssistantMessage[]
}

type AssistantStatus = {
  configured: boolean
  model: string
  loaded: boolean
}

type AssistantContextValue = {
  conversations: AssistantConversation[]
  activeConversationId: string | null
  messages: AssistantMessage[]
  sending: boolean
  popupOpen: boolean
  setPopupOpen: (open: boolean) => void
  sharePageContext: boolean
  setSharePageContext: (enabled: boolean) => void
  status: AssistantStatus
  activeContext: PageContextSnapshot
  attachedTabPaths: string[]
  attachedContexts: PageContextSnapshot[]
  visitedTabPaths: string[]
  isOnAssistantPage: boolean
  attachTab: (path: string) => void
  detachTab: (path: string) => void
  clearAttachedTabs: () => void
  sendMessage: (text: string) => Promise<void>
  createNewConversation: () => void
  selectConversation: (id: string) => void
  deleteConversation: (id: string) => void
  clearConversation: () => void
}

const STORAGE_V2_PREFIX = 'bm_ai_conversations_v2_'
const STORAGE_V1_PREFIX = 'bm_ai_chat_v1_'
const MAX_CONVERSATIONS = 40
const MAX_MESSAGES_PER_CONV = 50

const AssistantContext = createContext<AssistantContextValue | null>(null)

function buildTitleFromText(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Cuộc trò chuyện mới'
  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}…` : cleaned
}

function readConversations(userId: number | undefined): AssistantConversation[] {
  if (!userId || typeof window === 'undefined') return []
  try {
    const rawV2 = window.localStorage.getItem(`${STORAGE_V2_PREFIX}${userId}`)
    if (rawV2) {
      const parsed = JSON.parse(rawV2)
      if (Array.isArray(parsed)) return parsed
    }
    // Migrate from v1 single-conversation storage if present
    const rawV1 = window.localStorage.getItem(`${STORAGE_V1_PREFIX}${userId}`)
    if (rawV1) {
      const legacy = JSON.parse(rawV1)
      if (Array.isArray(legacy) && legacy.length > 0) {
        const firstUser = legacy.find((m: AssistantMessage) => m.role === 'user')
        const migrated: AssistantConversation = {
          id: `conv-${Date.now()}`,
          title: buildTitleFromText(firstUser?.content || 'Cuộc trò chuyện trước'),
          updatedAt: legacy[legacy.length - 1]?.createdAt || new Date().toISOString(),
          messages: legacy,
        }
        return [migrated]
      }
    }
    return []
  } catch {
    return []
  }
}

function writeConversations(userId: number | undefined, conversations: AssistantConversation[]) {
  if (!userId || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      `${STORAGE_V2_PREFIX}${userId}`,
      JSON.stringify(conversations.slice(0, MAX_CONVERSATIONS)),
    )
  } catch {
    // ignore storage quota errors
  }
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  const { context: liveContext } = usePageContext(user?.role)

  const isOnAssistantPage =
    location.pathname === '/admin/assistant' || location.pathname === '/resident/assistant'

  const lastWorkContextRef = useRef<PageContextSnapshot>(liveContext)
  const tabCacheRef = useRef<Record<string, PageContextSnapshot>>({})
  const [visitedTabPaths, setVisitedTabPaths] = useState<string[]>([])
  const [attachedTabPaths, setAttachedTabPaths] = useState<string[]>([])

  useEffect(() => {
    if (!isOnAssistantPage) {
      lastWorkContextRef.current = liveContext
      tabCacheRef.current[liveContext.pathname] = liveContext
      setVisitedTabPaths((prev) =>
        prev.includes(liveContext.pathname) ? prev : [...prev, liveContext.pathname],
      )
    }
  }, [isOnAssistantPage, liveContext])

  const activeContext = isOnAssistantPage ? lastWorkContextRef.current : liveContext

  const attachTab = useCallback((path: string) => {
    setAttachedTabPaths((prev) => {
      if (prev.includes(path)) return prev
      return [...prev, path].slice(0, 6)
    })
  }, [])

  const detachTab = useCallback((path: string) => {
    setAttachedTabPaths((prev) => prev.filter((item) => item !== path))
  }, [])

  const clearAttachedTabs = useCallback(() => {
    setAttachedTabPaths([])
  }, [])

  const attachedContexts = useMemo(
    () =>
      attachedTabPaths.map(
        (path) => tabCacheRef.current[path] ?? buildStaticTabContext(path, user?.role),
      ),
    [attachedTabPaths, user?.role, visitedTabPaths],
  )

  const [conversations, setConversations] = useState<AssistantConversation[]>(() =>
    readConversations(user?.id),
  )
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const initial = readConversations(user?.id)
    return initial[0]?.id ?? null
  })
  const [sending, setSending] = useState(false)
  const [popupOpen, setPopupOpen] = useState(false)
  const [sharePageContext, setSharePageContext] = useState(true)
  const [status, setStatus] = useState<AssistantStatus>({
    configured: true,
    model: 'gpt-4o-mini',
    loaded: false,
  })

  useEffect(() => {
    const loaded = readConversations(user?.id)
    setConversations(loaded)
    setActiveConversationId(loaded[0]?.id ?? null)
  }, [user?.id])

  useEffect(() => {
    if (isOnAssistantPage && popupOpen) {
      setPopupOpen(false)
    }
  }, [isOnAssistantPage, popupOpen])

  useEffect(() => {
    if (typeof document === 'undefined') return
    const docked = Boolean(user && popupOpen && !isOnAssistantPage)
    document.documentElement.classList.toggle('bm-ai-dock-open', docked)
    return () => {
      document.documentElement.classList.remove('bm-ai-dock-open')
    }
  }, [isOnAssistantPage, popupOpen, user])

  useEffect(() => {
    if (!user) return
    let active = true
    api
      .get<{ configured: boolean; model: string }>('/assistant/status')
      .then((res) => {
        if (!active) return
        setStatus({
          configured: Boolean(res.data?.configured),
          model: res.data?.model || 'gpt-4o-mini',
          loaded: true,
        })
      })
      .catch(() => {
        if (!active) return
        setStatus((prev) => ({ ...prev, loaded: true }))
      })
    return () => {
      active = false
    }
  }, [user])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [activeConversationId, conversations],
  )

  const messages = useMemo(() => activeConversation?.messages ?? [], [activeConversation])

  const persist = useCallback(
    (next: AssistantConversation[]) => {
      setConversations(next)
      writeConversations(user?.id, next)
    },
    [user?.id],
  )

  const createNewConversation = useCallback(() => {
    setActiveConversationId(null)
  }, [])

  const selectConversation = useCallback((id: string) => {
    setActiveConversationId(id)
  }, [])

  const deleteConversation = useCallback(
    (id: string) => {
      const next = conversations.filter((c) => c.id !== id)
      persist(next)
      if (activeConversationId === id) {
        setActiveConversationId(next[0]?.id ?? null)
      }
    },
    [activeConversationId, conversations, persist],
  )

  const sendMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim()
      if (!content || sending || !user) return

      const shouldAttachContext = !isOnAssistantPage && sharePageContext
      const freshContext = shouldAttachContext
        ? collectLivePageContext(location.pathname, user.role)
        : null

      if (freshContext) {
        tabCacheRef.current[freshContext.pathname] = freshContext
      }

      const extraContexts = attachedTabPaths
        .filter((path) => !freshContext || path !== freshContext.pathname)
        .map((path) => tabCacheRef.current[path] ?? buildStaticTabContext(path, user.role))

      const nowIso = new Date().toISOString()
      const userMsg: AssistantMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content,
        createdAt: nowIso,
        pageTitle: freshContext?.pageTitle,
        pathname: freshContext?.pathname,
        attachedTabs: extraContexts.map((c) => c.pageTitle),
      }

      const targetConvId = activeConversation?.id ?? `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const existingMessages = activeConversation?.messages ?? []
      const nextHistory = [...existingMessages, userMsg].slice(-MAX_MESSAGES_PER_CONV)

      const updatedConv: AssistantConversation = {
        id: targetConvId,
        title: activeConversation ? activeConversation.title : buildTitleFromText(content),
        updatedAt: nowIso,
        messages: nextHistory,
      }

      const nextConversations = [
        updatedConv,
        ...conversations.filter((c) => c.id !== targetConvId),
      ]
      setActiveConversationId(targetConvId)
      persist(nextConversations)
      setSending(true)

      try {
        const res = await api.post<{ reply: string; model: string; configured: boolean }>(
          '/assistant/chat',
          {
            messages: nextHistory.slice(-12).map((m) => ({ role: m.role, content: m.content })),
            pageContext: freshContext,
            additionalContexts: extraContexts,
            lang: getCurrentLang(),
          },
          { timeout: 60000 },
        )

        const aiMsg: AssistantMessage = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          content: res.data?.reply || 'Xin lỗi, mình chưa nhận được phản hồi.',
          createdAt: new Date().toISOString(),
        }

        const finalMessages = [...nextHistory, aiMsg].slice(-MAX_MESSAGES_PER_CONV)
        const finalConv: AssistantConversation = {
          ...updatedConv,
          updatedAt: aiMsg.createdAt,
          messages: finalMessages,
        }
        persist([finalConv, ...nextConversations.filter((c) => c.id !== targetConvId)])
        setStatus({
          configured: Boolean(res.data?.configured),
          model: res.data?.model || status.model,
          loaded: true,
        })
      } catch (err) {
        const errMsg: AssistantMessage = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: `Không thể kết nối tới trợ lý AI: ${errorMessage(err)}`,
          createdAt: new Date().toISOString(),
        }
        const finalMessages = [...nextHistory, errMsg].slice(-MAX_MESSAGES_PER_CONV)
        const finalConv: AssistantConversation = {
          ...updatedConv,
          updatedAt: errMsg.createdAt,
          messages: finalMessages,
        }
        persist([finalConv, ...nextConversations.filter((c) => c.id !== targetConvId)])
      } finally {
        setSending(false)
      }
    },
    [
      activeConversation,
      attachedTabPaths,
      conversations,
      isOnAssistantPage,
      location.pathname,
      persist,
      sending,
      sharePageContext,
      status.model,
      user,
    ],
  )

  const value = useMemo<AssistantContextValue>(
    () => ({
      conversations,
      activeConversationId,
      messages,
      sending,
      popupOpen,
      setPopupOpen,
      sharePageContext,
      setSharePageContext,
      status,
      activeContext,
      attachedTabPaths,
      attachedContexts,
      visitedTabPaths,
      isOnAssistantPage,
      attachTab,
      detachTab,
      clearAttachedTabs,
      sendMessage,
      createNewConversation,
      selectConversation,
      deleteConversation,
      clearConversation: createNewConversation,
    }),
    [
      activeContext,
      activeConversationId,
      attachTab,
      attachedContexts,
      attachedTabPaths,
      clearAttachedTabs,
      conversations,
      createNewConversation,
      deleteConversation,
      detachTab,
      isOnAssistantPage,
      messages,
      popupOpen,
      selectConversation,
      sendMessage,
      sending,
      sharePageContext,
      status,
      visitedTabPaths,
    ],
  )

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
}

export function useAssistant() {
  const ctx = useContext(AssistantContext)
  if (!ctx) throw new Error('useAssistant must be used within AssistantProvider')
  return ctx
}
