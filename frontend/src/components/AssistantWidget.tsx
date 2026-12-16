import { useMemo, useState } from 'react'
import { Input, Tooltip } from 'antd'
import {
  CloseOutlined,
  DeleteOutlined,
  MessageOutlined,
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import { AiSparkIcon } from './BrandIcons'
import { useAuth } from '../context/AuthContext'
import { useAssistant } from '../context/AssistantContext'
import { AssistantChatBody } from './AssistantChatBody'

function formatShortTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
}

export function AssistantWidget() {
  const { user } = useAuth()
  const {
    popupOpen,
    setPopupOpen,
    activeContext,
    conversations,
    activeConversationId,
    createNewConversation,
    selectConversation,
    deleteConversation,
  } = useAssistant()

  const [historyOpen, setHistoryOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((conv) => {
      if (conv.title.toLowerCase().includes(q)) return true
      return conv.messages.some((m) => m.content.toLowerCase().includes(q))
    })
  }, [conversations, search])

  if (!user) return null

  const handleNewChat = () => {
    createNewConversation()
    setHistoryOpen(false)
  }

  const handleSelectConv = (id: string) => {
    selectConversation(id)
    setHistoryOpen(false)
  }

  const handleClose = () => {
    setHistoryOpen(false)
    setPopupOpen(false)
  }

  if (popupOpen) {
    return (
      <aside
        className="bm-ai-widget bm-ai-sidepanel"
        role="complementary"
        aria-label="Trợ lý AI Blue Moon"
      >
        <header className="bm-ai-popup-header">
          <div className="bm-ai-popup-brand">
            <span className="bm-ai-popup-badge">
              <AiSparkIcon size={20} />
            </span>
            <div>
              <div className="bm-ai-popup-title">Blue Moon AI</div>
              <div className="bm-ai-popup-sub">
                {historyOpen ? 'Lịch sử trò chuyện' : 'Trợ lý hỗ trợ trực tuyến'}
              </div>
            </div>
          </div>
          <div className="bm-ai-popup-actions">
            <Tooltip title="Cuộc trò chuyện mới">
              <button
                type="button"
                className="bm-ai-header-btn"
                onClick={handleNewChat}
                aria-label="Cuộc trò chuyện mới"
              >
                <PlusOutlined />
              </button>
            </Tooltip>
            <Tooltip title={historyOpen ? 'Quay lại đoạn chat' : 'Xem lịch sử chat'}>
              <button
                type="button"
                className={`bm-ai-header-btn${historyOpen ? ' is-active' : ''}`}
                onClick={() => setHistoryOpen((v) => !v)}
                aria-label="Lịch sử chat"
              >
                <MoreOutlined />
              </button>
            </Tooltip>
            <Tooltip title="Đóng">
              <button
                type="button"
                className="bm-ai-header-btn"
                onClick={handleClose}
                aria-label="Đóng trợ lý AI"
              >
                <CloseOutlined />
              </button>
            </Tooltip>
          </div>
        </header>

        {historyOpen ? (
          <div className="bm-ai-popup-history">
            <div className="bm-ai-history-top">
              <button
                type="button"
                className="bm-ai-new-chat-btn"
                onClick={handleNewChat}
              >
                <PlusOutlined />
                <span>Cuộc trò chuyện mới</span>
              </button>
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Tìm kiếm lịch sử chat..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bm-ai-history-search"
              />
            </div>

            <div className="bm-ai-history-list">
              {filteredConversations.length === 0 ? (
                <div className="bm-ai-history-empty">
                  {search.trim()
                    ? 'Không tìm thấy cuộc trò chuyện phù hợp.'
                    : 'Chưa có lịch sử trò chuyện nào.'}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = conv.id === activeConversationId
                  return (
                    <div
                      key={conv.id}
                      className={`bm-ai-history-item${isActive ? ' is-active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectConv(conv.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleSelectConv(conv.id)
                        }
                      }}
                    >
                      <MessageOutlined className="bm-ai-history-item-icon" />
                      <div className="bm-ai-history-item-body">
                        <div className="bm-ai-history-item-title">{conv.title}</div>
                        <div className="bm-ai-history-item-meta">
                          {formatShortTime(conv.updatedAt)} · {conv.messages.length} tin nhắn
                        </div>
                      </div>
                      <Tooltip title="Xóa cuộc trò chuyện">
                        <button
                          type="button"
                          className="bm-ai-history-del-btn"
                          aria-label="Xóa cuộc trò chuyện"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteConversation(conv.id)
                          }}
                        >
                          <DeleteOutlined />
                        </button>
                      </Tooltip>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        ) : (
          <AssistantChatBody compact showContextBar />
        )}
      </aside>
    )
  }

  return (
    <div className="bm-ai-widget bm-ai-fab-wrap">
      <Tooltip
        title={`Hỏi Blue Moon AI về "${activeContext.pageTitle}"`}
        placement="left"
      >
        <button
          type="button"
          className="bm-ai-fab"
          id="tour-ai-assistant"
          onClick={() => setPopupOpen(true)}
          aria-label="Mở trợ lý AI"
        >
          <AiSparkIcon size={24} />
          <span className="bm-ai-fab-dot" />
        </button>
      </Tooltip>
    </div>
  )
}
