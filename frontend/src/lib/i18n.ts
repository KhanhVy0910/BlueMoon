import { useCallback, useEffect, useState } from 'react'
import { VI_TO_EN_DICT } from './i18nDict'

export type Lang = 'vi' | 'en'

const STORAGE_KEY = 'bm_lang'
const CHANGE_EVENT = 'bm-lang-change'

function readStoredLang(): Lang {
  if (typeof window === 'undefined') return 'vi'
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'vi'
  } catch {
    return 'vi'
  }
}

export function getCurrentLang(): Lang {
  return readStoredLang()
}

export function applyLangAttribute(lang: Lang): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang
    document.documentElement.dataset.bmLang = lang
    document.title =
      lang === 'en' ? 'Blue Moon · Apartment Management' : 'Blue Moon · Quản lý chung cư'
  }
}

applyLangAttribute(readStoredLang())

export function useLanguage(): {
  lang: Lang
  isEn: boolean
  setLang: (next: Lang) => void
  toggleLang: () => void
  t: (vi: string, en: string) => string
} {
  const [lang, setLangState] = useState<Lang>(() => readStoredLang())

  useEffect(() => {
    applyLangAttribute(lang)
  }, [lang])

  useEffect(() => {
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<Lang>).detail
      if (detail === 'vi' || detail === 'en') {
        setLangState(detail)
        applyLangAttribute(detail)
      }
    }
    window.addEventListener(CHANGE_EVENT, handleSync)
    return () => window.removeEventListener(CHANGE_EVENT, handleSync)
  }, [])

  const setLang = useCallback((next: Lang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
    applyLangAttribute(next)
    setLangState(next)
    window.dispatchEvent(new CustomEvent<Lang>(CHANGE_EVENT, { detail: next }))
  }, [])

  const toggleLang = useCallback(() => {
    setLang(readStoredLang() === 'en' ? 'vi' : 'en')
  }, [setLang])

  const t = useCallback((vi: string, en: string) => (lang === 'en' ? en : vi), [lang])

  return { lang, isEn: lang === 'en', setLang, toggleLang, t }
}

const PARAM_PATTERNS: [RegExp, (...args: string[]) => string][] = [
  [/^Tất cả \((\d+)\)$/, (_, n) => `All (${n})`],
  [/^Nháp \((\d+)\)$/, (_, n) => `Draft (${n})`],
  [/^Đã phát hành \((\d+)\)$/, (_, n) => `Issued (${n})`],
  [/^Một phần \((\d+)\)$/, (_, n) => `Partial (${n})`],
  [/^Đã thu \((\d+)\)$/, (_, n) => `Paid (${n})`],
  [/^Đã hủy \((\d+)\)$/, (_, n) => `Cancelled (${n})`],
  [/^Chờ duyệt \((\d+)\)$/, (_, n) => `Pending (${n})`],
  [/^Đã duyệt \((\d+)\)$/, (_, n) => `Approved (${n})`],
  [/^Từ chối \((\d+)\)$/, (_, n) => `Rejected (${n})`],
  [/^Chờ xác nhận \((\d+)\)$/, (_, n) => `Pending (${n})`],
  [/^Đã xác nhận \((\d+)\)$/, (_, n) => `Confirmed (${n})`],
  [/^Thất bại \((\d+)\)$/, (_, n) => `Failed (${n})`],
  [/^Phát hành đã chọn \((\d+)\)$/, (_, n) => `Publish Selected (${n})`],
  [/^(\d+) bản ghi$/, (_, n) => `${n} records`],
  [/^(\d+) căn hộ$/, (_, n) => `${n} apartments`],
  [/^(\d+) tòa nhà$/, (_, n) => `${n} buildings`],
  [/^(\d+) tầng$/, (_, n) => `${n} floors`],
  [/^(\d+) hộ$/, (_, n) => `${n} households`],
  [/^(\d+) cư dân$/, (_, n) => `${n} residents`],
  [/^(\d+) thành viên$/, (_, n) => `${n} members`],
  [/^(\d+) hóa đơn$/, (_, n) => `${n} invoices`],
  [/^(\d+) tin nhắn$/, (_, n) => `${n} messages`],
  [/^(\d+) xe$/, (_, n) => `${n} vehicles`],
  [/^(\d+) thẻ$/, (_, n) => `${n} cards`],
  [/^(\d+) yêu cầu$/, (_, n) => `${n} requests`],
  [/^(\d+) ngày$/, (_, n) => `${n} days`],
  [/^(\d+) đang sử dụng$/, (_, n) => `${n} occupied`],
  [/^(\d+) trống$/, (_, n) => `${n} vacant`],
  [/^(\d+) thanh toán$/, (_, n) => `${n} payments`],
  [/^(\d+) bảo trì$/, (_, n) => `${n} maintenance`],
  [/^(\d+) hóa đơn chưa thu đủ$/, (_, n) => `${n} unpaid invoices`],
  [/^(\d+) hóa đơn quá hạn$/, (_, n) => `${n} overdue invoices`],
  [/^(\d+) chưa đọc$/, (_, n) => `${n} unread`],
  [/^(\d+) vấn đề cần kiểm tra$/, (_, n) => `${n} issues to review`],
  [/^(\d+) hóa đơn đã phát hành$/, (_, n) => `${n} issued invoices`],
  [/^(\d+) căn hộ còn nợ$/, (_, n) => `${n} apartments with debt`],
  [/^(\d+) kỳ thanh toán$/, (_, n) => `${n} billing periods`],
  [/^(\d+)% tổng phát hành$/, (_, n) => `${n}% of total billed`],
  [/^Hiển thị (\d+) kỳ gần nhất$/, (_, n) => `Showing last ${n} periods`],
  [/^Yêu cầu thẻ gửi xe chờ duyệt \((\d+)\)$/, (_, n) => `Pending Parking Card Requests (${n})`],
  [/^Yêu cầu đăng ký xe chờ duyệt \((\d+)\)$/, (_, n) => `Pending Vehicle Requests (${n})`],
  [/^Thẻ xe \((\d+)\)$/, (_, n) => `Parking Cards (${n})`],
  [/^Thẻ thang máy \((\d+)\)$/, (_, n) => `Elevator Cards (${n})`],
  [/^Chủ hộ:\s*(.+)$/, (_, name) => `Head: ${name}`],
  [/^Chủ hộ\s+(.+)$/, (_, name) => `Head ${name}`],
  [/^Đã thu xác nhận (.+)$/, (_, v) => `Confirmed receipts ${translateSegment(v)}`],
  [/^Dòng phí (.+)$/, (_, v) => `Line items ${translateSegment(v)}`],
  [/^([\d.,]+)\s*tỷ\s*đ$/, (_, v) => `${v.replace(',', '.')}B VND`],
  [/^([\d.,]+)\s*triệu\s*đ$/, (_, v) => `${v.replace(',', '.')}M VND`],
  [/^([\d.,]+)\s*nghìn\s*đ$/, (_, v) => `${v.replace(',', '.')}K VND`],
  [/^([\d.,]+)\s*tỷ$/, (_, v) => `${v.replace(',', '.')}B`],
  [/^([\d.,]+)\s*triệu$/, (_, v) => `${v.replace(',', '.')}M`],
  [/^([\d.,]+)\s*nghìn$/, (_, v) => `${v.replace(',', '.')}K`],
  [/^([\d.,]+)\s*đ$/, (_, v) => `${v} VND`],
  [/^Tòa nhà (.+)$/, (_, name) => `Building ${name}`],
  [/^Tòa (.+)$/, (_, code) => `Building ${code}`],
  [/^Tầng (.+)$/, (_, num) => `Floor ${num}`],
  [/^Căn hộ (.+)$/, (_, code) => `Apartment ${code}`],
  [/^Hộ (.+)$/, (_, code) => `Household ${code}`],
  [/^Hóa đơn (.+)$/, (_, num) => `Invoice ${translateSegment(num)}`],
  [/^Thanh toán (.+)$/, (_, num) => `Payment ${translateSegment(num)}`],
  [/^Tháng (\d+)\/(\d+)$/, (_, m, y) => `Month ${m}/${y}`],
  [/^Kỳ (\d+)\/(\d+)$/, (_, m, y) => `Period ${m}/${y}`],
  [/^Blue Moon \/ (.+)$/, (_, title) => `Blue Moon / ${translateSegment(title)}`],
  [/^Blue Moon · Cổng cư dân \/ (.+)$/, (_, title) => `Blue Moon · Resident Portal / ${translateSegment(title)}`],
  [/^Chào mừng trở lại, (.+)$/, (_, name) => `Welcome back, ${name}`],
  [/^Xin chào, (.+)!$/, (_, name) => `Hello, ${name}!`],
  [/^Gợi ý cho tab (.+)$/, (_, title) => `Suggestions for ${translateSegment(title)}`],
  [/^Chi tiết nút bấm tab (.+)$/, (_, title) => `Button guide for ${translateSegment(title)}`],
  [/^Tổng quan · Bước (\d+\/\d+)$/, (_, step) => `Overview · Step ${step}`],
  [/^Tab (.+) · Bước (\d+\/\d+)$/, (_, title, step) => `${translateSegment(title)} · Step ${step}`],
  [/^Tổng phát hành (.+)$/, (_, v) => `Total billed ${translateSegment(v)}`],
  [/^Hỏi về "(.+)" hoặc gõ @ để thêm tab\.\.\.$/, (_, title) => `Ask about "${translateSegment(title)}" or type @ to add tabs...`],
  [/^Hỏi Blue Moon AI về "(.+)"$/, (_, title) => `Ask Blue Moon AI about "${translateSegment(title)}"`],
  [/^Bỏ theo dõi (.+)$/, (_, title) => `Remove ${translateSegment(title)}`],
  [/^(.+) \+(\d+) tab$/, (_, title, n) => `${translateSegment(title)} +${n} tabs`],
  [/^Nút (.+)$/, (_, btn) => `${translateSegment(btn)} Button`],
]

function translateSegment(segment: string): string {
  const trimmed = segment.trim()
  if (!trimmed) return segment

  const exact = VI_TO_EN_DICT[trimmed]
  if (exact) return segment.replace(trimmed, exact)

  for (const [regex, formatter] of PARAM_PATTERNS) {
    const match = trimmed.match(regex)
    if (match) {
      return segment.replace(trimmed, formatter(...match))
    }
  }
  return segment
}

export function translateViToEn(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const exact = VI_TO_EN_DICT[trimmed]
  if (exact) return raw.replace(trimmed, exact)

  for (const [regex, formatter] of PARAM_PATTERNS) {
    const match = trimmed.match(regex)
    if (match) {
      return raw.replace(trimmed, formatter(...match))
    }
  }

  // Handle compound strings joined by " · " (e.g. "12 đang sử dụng · 4 trống" or "Căn hộ A101 · Tòa A")
  if (trimmed.includes(' · ')) {
    const parts = trimmed.split(' · ')
    let changed = false
    const translatedParts = parts.map((p) => {
      const next = translateSegment(p)
      if (next !== p) changed = true
      return next
    })
    if (changed) {
      return raw.replace(trimmed, translatedParts.join(' · '))
    }
  }

  return null
}

const originalTextMap = new WeakMap<Text, string>()
const originalAttrMap = new WeakMap<Element, Record<string, string>>()
const ATTRS_TO_TRANSLATE = ['placeholder', 'title', 'aria-label'] as const

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true
  const tag = el.tagName
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE') return true
  if (el.closest('.bm-ai-msg-bubble, [data-no-i18n="true"]')) return true
  return false
}

function translateNodeTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const textNode = root as Text
    if (shouldSkipElement(textNode.parentElement)) return
    const current = textNode.nodeValue ?? ''
    const original = originalTextMap.get(textNode) ?? current
    const translated = translateViToEn(original)
    if (translated && translated !== current) {
      if (!originalTextMap.has(textNode)) originalTextMap.set(textNode, original)
      textNode.nodeValue = translated
    }
    return
  }

  if (root.nodeType !== Node.ELEMENT_NODE) return
  const el = root as Element
  if (shouldSkipElement(el)) return

  for (const attr of ATTRS_TO_TRANSLATE) {
    const val = el.getAttribute(attr)
    if (!val) continue
    const saved = originalAttrMap.get(el) ?? {}
    const original = saved[attr] ?? val
    const translated = translateViToEn(original)
    if (translated && translated !== val) {
      saved[attr] = original
      originalAttrMap.set(el, saved)
      el.setAttribute(attr, translated)
    }
  }

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let node: Node | null = walker.nextNode()
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const textNode = node as Text
      if (!shouldSkipElement(textNode.parentElement)) {
        const current = textNode.nodeValue ?? ''
        const original = originalTextMap.get(textNode) ?? current
        const translated = translateViToEn(original)
        if (translated && translated !== current) {
          if (!originalTextMap.has(textNode)) originalTextMap.set(textNode, original)
          textNode.nodeValue = translated
        }
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const childEl = node as Element
      if (!shouldSkipElement(childEl)) {
        for (const attr of ATTRS_TO_TRANSLATE) {
          const val = childEl.getAttribute(attr)
          if (!val) continue
          const saved = originalAttrMap.get(childEl) ?? {}
          const original = saved[attr] ?? val
          const translated = translateViToEn(original)
          if (translated && translated !== val) {
            saved[attr] = original
            originalAttrMap.set(childEl, saved)
            childEl.setAttribute(attr, translated)
          }
        }
      }
    }
    node = walker.nextNode()
  }
}

function restoreNodeTree(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let node: Node | null = walker.nextNode()
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const textNode = node as Text
      const orig = originalTextMap.get(textNode)
      if (orig !== undefined && textNode.nodeValue !== orig) {
        textNode.nodeValue = orig
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element
      const saved = originalAttrMap.get(el)
      if (saved) {
        for (const [attr, orig] of Object.entries(saved)) {
          if (el.getAttribute(attr) !== orig) el.setAttribute(attr, orig)
        }
      }
    }
    node = walker.nextNode()
  }
}

export function I18nAutoTranslator() {
  const { lang } = useLanguage()

  useEffect(() => {
    if (typeof document === 'undefined') return
    if (lang !== 'en') {
      restoreNodeTree(document.body)
      return
    }

    let rafId: number | null = null
    const pendingNodes = new Set<Node>()
    let isTranslating = false

    const flush = () => {
      rafId = null
      if (pendingNodes.size === 0) return
      isTranslating = true
      try {
        const batch = Array.from(pendingNodes)
        pendingNodes.clear()
        for (const node of batch) {
          if (node.isConnected) {
            translateNodeTree(node)
          }
        }
      } finally {
        isTranslating = false
      }
    }

    const scheduleNode = (node: Node) => {
      pendingNodes.add(node)
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush)
      }
    }

    // Initial full pass once when switching to EN
    isTranslating = true
    try {
      translateNodeTree(document.body)
    } finally {
      isTranslating = false
    }

    const observer = new MutationObserver((records) => {
      if (isTranslating) return
      for (const record of records) {
        if (record.type === 'childList') {
          record.addedNodes.forEach((node) => scheduleNode(node))
        } else if (record.type === 'characterData') {
          scheduleNode(record.target)
        }
      }
    })
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    })

    return () => {
      observer.disconnect()
      pendingNodes.clear()
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [lang])

  return null
}
