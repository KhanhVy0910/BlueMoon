import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input, Switch, Tooltip } from 'antd'
import {
  ArrowUpOutlined,
  CheckOutlined,
  CloseOutlined,
  CompassOutlined,
  EyeOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { AiSparkIcon } from './BrandIcons'
import { useAuth } from '../context/AuthContext'
import { useAssistant } from '../context/AssistantContext'
import { useLanguage } from '../lib/i18n'
import {
  getAccessibleTabs,
  getSuggestedPrompts,
  type AccessibleTabOption,
} from '../lib/pageContext'

const FULL_PAGE_STAFF_PROMPTS = [
  'Hướng dẫn quy trình tạo và phát hành hóa đơn theo kỳ',
  'Cách ghi nhận thanh toán và phân bổ cho nhiều hóa đơn',
  'Cách nhập Excel danh sách căn hộ, cư dân hoặc chỉ số điện nước',
  'Quy trình duyệt đăng ký xe và cấp thẻ gửi xe cho cư dân',
]

const FULL_PAGE_RESIDENT_PROMPTS = [
  'Làm sao xem chi tiết từng khoản phí trong hóa đơn?',
  'Cách gửi phản ánh sự cố bảo trì tới Ban quản lý',
  'Quy trình đăng ký xe mới và yêu cầu cấp thẻ gửi xe',
  'Xem lịch sử thanh toán và đổi mật khẩu tài khoản ở đâu?',
]

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

function renderInline(text: string, onNavigate: (path: string) => void): ReactNode[] {
  const tokenRegex = /(\[[^\]]+\]\(\/[^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`)/g
  const parts = text.split(tokenRegex)
  return parts.map((part, idx) => {
    if (!part) return null
    const linkMatch = part.match(/^\[([^\]]+)\]\((\/[^)\s]+)\)$/)
    if (linkMatch) {
      const [, label, href] = linkMatch
      return (
        <button
          key={idx}
          type="button"
          className="bm-ai-inline-link"
          onClick={() => onNavigate(href)}
        >
          {label}
        </button>
      )
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx} className="bm-ai-inline-code">{part.slice(1, -1)}</code>
    }
    return <Fragment key={idx}>{part}</Fragment>
  })
}

function RichMessage({ content, onNavigate }: { content: string; onNavigate: (path: string) => void }) {
  const lines = content.split('\n')
  const blocks: ReactNode[] = []
  let listItems: string[] = []

  const flushList = (keyPrefix: string) => {
    if (!listItems.length) return
    blocks.push(
      <ul key={`${keyPrefix}-ul`} className="bm-ai-list">
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item, onNavigate)}</li>
        ))}
      </ul>,
    )
    listItems = []
  }

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      flushList(`l-${idx}`)
      return
    }
    if (/^[-*•]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*•]\s+/, ''))
      return
    }
    flushList(`p-${idx}`)
    blocks.push(
      <p key={`p-${idx}`} className="bm-ai-paragraph">
        {renderInline(trimmed, onNavigate)}
      </p>,
    )
  })
  flushList('end')

  return <div className="bm-ai-rich">{blocks}</div>
}

export function AssistantChatBody({
  compact = false,
  showContextBar = true,
}: {
  compact?: boolean
  showContextBar?: boolean
}) {
  const { user } = useAuth()
  const { t, isEn } = useLanguage()
  const navigate = useNavigate()
  const {
    messages,
    sending,
    sharePageContext,
    setSharePageContext,
    activeContext,
    attachedTabPaths,
    attachedContexts,
    visitedTabPaths,
    attachTab,
    detachTab,
    sendMessage,
  } = useAssistant()

  const [draft, setDraft] = useState('')
  const [mentionOpen, setMentionOpen] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionIndex, setMentionIndex] = useState(0)
  const listRef = useRef<HTMLDivElement | null>(null)

  const accessibleTabs = useMemo(() => getAccessibleTabs(user?.role), [user?.role])

  const filteredMentionTabs = useMemo(() => {
    const q = normalizeSearch(mentionQuery)
    if (!q) return accessibleTabs
    return accessibleTabs.filter((tab) => {
      const hay = normalizeSearch(`${tab.label} ${tab.group} ${tab.path}`)
      return hay.includes(q)
    })
  }, [accessibleTabs, mentionQuery])

  useEffect(() => {
    setMentionIndex(0)
  }, [mentionQuery, mentionOpen])

  const suggestions = useMemo(() => {
    if (!showContextBar) {
      return user?.role === 'RESIDENT' ? FULL_PAGE_RESIDENT_PROMPTS : FULL_PAGE_STAFF_PROMPTS
    }
    return getSuggestedPrompts(activeContext.pathname, user?.role)
  }, [activeContext.pathname, showContextBar, user?.role])

  useEffect(() => {
    const el = listRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages, sending])

  const handleDraftChange = (value: string) => {
    setDraft(value)
    const match = value.match(/(?:^|\s)@([^\s@]*)$/)
    if (match) {
      setMentionOpen(true)
      setMentionQuery(match[1] ?? '')
    } else {
      setMentionOpen(false)
      setMentionQuery('')
    }
  }

  const pickMentionTab = (tab: AccessibleTabOption) => {
    if (attachedTabPaths.includes(tab.path)) {
      detachTab(tab.path)
    } else {
      attachTab(tab.path)
    }
    setDraft((prev) => prev.replace(/(?:^|\s)@[^\s@]*$/, (m) => (m.startsWith(' ') ? ' ' : '')))
    setMentionOpen(false)
    setMentionQuery('')
  }

  const handleSend = () => {
    const text = draft.trim()
    if (!text || sending) return
    setDraft('')
    setMentionOpen(false)
    setMentionQuery('')
    void sendMessage(text)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionOpen && filteredMentionTabs.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setMentionIndex((i) => (i + 1) % filteredMentionTabs.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setMentionIndex((i) => (i - 1 + filteredMentionTabs.length) % filteredMentionTabs.length)
        return
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        pickMentionTab(filteredMentionTabs[mentionIndex] ?? filteredMentionTabs[0])
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        setMentionOpen(false)
        setMentionQuery('')
        return
      }
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  const handleNavigate = (path: string) => {
    navigate(path)
  }

  const placeholder = showContextBar
    ? isEn
      ? `Ask about "${activeContext.pageTitle}" or type @ to add tabs...`
      : `Hỏi về "${activeContext.pageTitle}" hoặc gõ @ để thêm tab...`
    : t('Nhắn tin cho Blue Moon AI (gõ @ để đính kèm nhiều tab)...', 'Message Blue Moon AI (type @ to attach tabs)...')

  return (
    <div className={`bm-ai-body${compact ? ' is-compact' : ' is-fullpage'}`}>
      {showContextBar ? (
        <div className="bm-ai-context-bar">
          <div className="bm-ai-context-info">
            <span className={`bm-ai-context-dot${sharePageContext ? ' is-live' : ''}`} />
            <EyeOutlined className="bm-ai-context-icon" />
            <div className="bm-ai-context-text">
              <span className="bm-ai-context-label">
                {sharePageContext ? 'Đang theo dõi:' : 'Đã tắt theo dõi tab'}
              </span>
              {sharePageContext ? (
                <span className="bm-ai-context-page">
                  {activeContext.pageTitle}
                  {attachedTabPaths.length > 0 ? ` +${attachedTabPaths.length} tab` : ''}
                </span>
              ) : null}
            </div>
          </div>
          <Tooltip title={sharePageContext ? 'Tắt đọc ngữ cảnh trang hiện tại' : 'Bật đọc ngữ cảnh trang hiện tại'}>
            <Switch size="small" checked={sharePageContext} onChange={setSharePageContext} />
          </Tooltip>
        </div>
      ) : null}

      <div ref={listRef} className="bm-ai-messages">
        <div className="bm-ai-messages-inner">
          {messages.length === 0 ? (
            <div className={`bm-ai-empty${compact ? '' : ' is-fullpage'}`}>
              <div className="bm-ai-empty-icon">
                <AiSparkIcon size={26} />
              </div>
              <div className="bm-ai-empty-title">
                {compact
                  ? isEn
                    ? `Hello, ${user?.fullName || 'there'}!`
                    : `Xin chào, ${user?.fullName || 'bạn'}!`
                  : t('Tôi có thể giúp gì cho bạn hôm nay?', 'How can I help you today?')}
              </div>
              <div className="bm-ai-empty-sub">
                {showContextBar ? (
                  isEn ? (
                    <>
                      I&apos;m <strong>Blue Moon AI</strong> — tracking the{' '}
                      <strong>{activeContext.pageTitle}</strong> tab. Type <code>@</code> to attach multiple tabs at once.
                    </>
                  ) : (
                    <>
                      Mình là <strong>Blue Moon AI</strong> — đang theo dõi tab{' '}
                      <strong>{activeContext.pageTitle}</strong>. Gõ <code>@</code> để thêm nhiều tab khác cùng lúc.
                    </>
                  )
                ) : isEn ? (
                  <>
                    Ask anything about the Blue Moon platform. Type <code>@</code> to attach multiple tabs at once.
                  </>
                ) : (
                  <>
                    Hỏi bất kỳ điều gì về hệ thống Blue Moon. Bạn có thể gõ <code>@</code> để đính kèm nhiều tab cùng lúc.
                  </>
                )}
              </div>
              <div className={compact ? 'bm-ai-suggestions' : 'bm-ai-prompt-grid'}>
                {compact ? (
                  <div className="bm-ai-suggestions-label">
                    <ThunderboltOutlined /> Gợi ý cho tab {activeContext.pageTitle}
                  </div>
                ) : null}
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className={compact ? 'bm-ai-suggestion-chip' : 'bm-ai-prompt-card'}
                    onClick={() => void sendMessage(prompt)}
                    disabled={sending}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const tags: string[] = []
                if (showContextBar && msg.pageTitle) tags.push(msg.pageTitle)
                if (msg.attachedTabs?.length) {
                  msg.attachedTabs.forEach((t) => {
                    if (!tags.includes(t)) tags.push(`@${t}`)
                  })
                }
                return (
                  <div
                    key={msg.id}
                    className={`bm-ai-msg bm-ai-msg--${msg.role}`}
                  >
                    {msg.role === 'assistant' ? (
                      <div className="bm-ai-msg-avatar">
                        <AiSparkIcon size={17} />
                      </div>
                    ) : null}
                    <div className="bm-ai-msg-bubble">
                      {msg.role === 'user' && tags.length > 0 ? (
                        <div className="bm-ai-msg-ctx-tag">
                          <CompassOutlined /> {tags.join(' · ')}
                        </div>
                      ) : null}
                      {msg.role === 'assistant' ? (
                        <RichMessage content={msg.content} onNavigate={handleNavigate} />
                      ) : (
                        <div className="bm-ai-user-text">{msg.content}</div>
                      )}
                    </div>
                  </div>
                )
              })}

              {sending ? (
                <div className="bm-ai-msg bm-ai-msg--assistant">
                  <div className="bm-ai-msg-avatar">
                    <AiSparkIcon size={17} />
                  </div>
                  <div className="bm-ai-msg-bubble bm-ai-typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      {compact && messages.length > 0 ? (
        <div className="bm-ai-quick-row">
          {suggestions.slice(0, 2).map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="bm-ai-quick-pill"
              onClick={() => void sendMessage(prompt)}
              disabled={sending}
            >
              {prompt}
            </button>
          ))}
        </div>
      ) : null}

      <div className="bm-ai-composer-wrap">
        <div className="bm-ai-composer-anchor">
          {mentionOpen ? (
            <div className="bm-ai-mention-menu" role="listbox" aria-label="Chọn tab để theo dõi">
              <div className="bm-ai-mention-header">
                <span>Chọn tab để AI theo dõi cùng lúc (tối đa 6)</span>
                <button
                  type="button"
                  className="bm-ai-mention-close"
                  onClick={() => setMentionOpen(false)}
                  aria-label="Đóng danh sách tab"
                >
                  <CloseOutlined />
                </button>
              </div>
              <div className="bm-ai-mention-list">
                {filteredMentionTabs.length === 0 ? (
                  <div className="bm-ai-mention-empty">Không tìm thấy tab phù hợp</div>
                ) : (
                  filteredMentionTabs.map((tab, idx) => {
                    const isSelected = attachedTabPaths.includes(tab.path)
                    const hasLiveData = visitedTabPaths.includes(tab.path)
                    return (
                      <button
                        key={tab.path}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`bm-ai-mention-item${idx === mentionIndex ? ' is-highlighted' : ''}${isSelected ? ' is-selected' : ''}`}
                        onMouseEnter={() => setMentionIndex(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault()
                          pickMentionTab(tab)
                        }}
                      >
                        <div className="bm-ai-mention-item-main">
                          <span className="bm-ai-mention-at">@</span>
                          <span className="bm-ai-mention-label">{tab.label}</span>
                          <span className="bm-ai-mention-group">{tab.group}</span>
                        </div>
                        <div className="bm-ai-mention-item-right">
                          {hasLiveData ? (
                            <span className="bm-ai-mention-live" title="Đã lưu dữ liệu trực tiếp từ tab này" />
                          ) : null}
                          {isSelected ? <CheckOutlined className="bm-ai-mention-check" /> : null}
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          ) : null}

          {attachedContexts.length > 0 ? (
            <div className="bm-ai-attached-row">
              {attachedContexts.map((tab) => (
                <span key={tab.pathname} className="bm-ai-attached-chip">
                  <span className="bm-ai-attached-at">@</span>
                  <span>{tab.pageTitle}</span>
                  <button
                    type="button"
                    className="bm-ai-attached-remove"
                    onClick={() => detachTab(tab.pathname)}
                    aria-label={`Bỏ theo dõi ${tab.pageTitle}`}
                  >
                    <CloseOutlined />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <div className="bm-ai-composer-pill">
            <Input.TextArea
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              autoSize={{ minRows: 1, maxRows: 5 }}
              variant="borderless"
              disabled={sending}
            />
            <button
              type="button"
              className="bm-ai-send-btn"
              onClick={handleSend}
              disabled={sending || !draft.trim()}
              aria-label="Gửi câu hỏi"
            >
              <ArrowUpOutlined />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
