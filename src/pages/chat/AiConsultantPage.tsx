import React, { useState, useEffect, useRef, useCallback } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
  Bot,
  Send,
  Sparkles,
  RotateCcw,
  ChevronRight,
  ShieldCheck,
  Gamepad2,
  Palette,
  Briefcase,
  History,
  Plus,
  X,
  Loader2,
  ChevronUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type {
  UiChatMessage,
  ChatMessage,
  ChatConversationSummary,
  ChatMessageResponse,
} from "@/types/chat"
import { chatService } from "@/services/api/chatService"
import { useAuthStore } from "@/stores/authStore"
import { AiMessageItem } from "./components/AiMessageItem"
import { ChatSidebar, SUGGESTED_PROMPTS } from "./components/ChatSidebar"
import { toast } from "sonner"

const STORAGE_KEY = "techcraft_ai_chat_history"
const CONVERSATIONS_PAGE_SIZE = 20
const MESSAGES_PAGE_SIZE = 50

const loadGuestMessages = (): UiChatMessage[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch {
    // Fallback nếu JSON parse lỗi
  }
  return []
}

const mapServerMessageToUi = (msg: ChatMessageResponse): UiChatMessage => ({
  id: msg.id,
  role: msg.role,
  content: msg.content,
  suggestedPcCases: msg.suggestedPcCases || [],
  policySources: msg.policySources || [],
  detectedIntent: msg.detectedIntent || undefined,
  timestamp: msg.createdAt,
  status: "success",
})

export const AiConsultantPage: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const userId = useAuthStore((s) => s.user?.id ?? null)

  const [searchParams, setSearchParams] = useSearchParams()

  // Chat messages state
  const [messages, setMessages] = useState<UiChatMessage[]>(() =>
    isAuthenticated ? [] : loadGuestMessages()
  )
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)

  // Authenticated conversation history state
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [conversationsPage, setConversationsPage] = useState(0)
  const [hasMoreConversations, setHasMoreConversations] = useState(false)
  const [isLoadingConversations, setIsLoadingConversations] = useState(false)
  const [isLoadingMoreConversations, setIsLoadingMoreConversations] = useState(false)

  // Messages loading & older messages pagination state
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false)
  const [earliestLoadedPage, setEarliestLoadedPage] = useState(0)

  const messagesContainerRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const prevMessagesLength = useRef(messages.length)
  const scrollModeRef = useRef<"smart" | "bottom-instant" | "preserve-top">("bottom-instant")
  const prevScrollHeightRef = useRef(0)
  const loadMessagesRequestIdRef = useRef(0)

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || null

  // Đồng bộ URL ?c=<conversationId>
  const syncConversationQueryParam = useCallback(
    (conversationId: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (conversationId) {
            next.set("c", conversationId)
          } else {
            next.delete("c")
          }
          return next
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  // Tải tin nhắn của một cuộc trò chuyện từ Backend
  const loadConversationMessages = useCallback(
    async (conversationId: string) => {
      const requestId = ++loadMessagesRequestIdRef.current
      setActiveConversationId(conversationId)
      syncConversationQueryParam(conversationId)
      setIsLoadingMessages(true)
      setEarliestLoadedPage(0)

      try {
        const firstRes = await chatService.getConversationMessages(
          conversationId,
          0,
          MESSAGES_PAGE_SIZE
        )
        if (requestId !== loadMessagesRequestIdRef.current) return

        const pageData = firstRes.data
        if (!pageData) {
          setMessages([])
          return
        }

        // Backend trả tin nhắn theo createdAt ASC (page 0 là cũ nhất)
        // Nếu có nhiều trang, tải trang cuối cùng trước để user thấy ngay tin nhắn mới nhất
        if (pageData.totalPages > 1) {
          const lastPageIndex = pageData.totalPages - 1
          const latestRes = await chatService.getConversationMessages(
            conversationId,
            lastPageIndex,
            MESSAGES_PAGE_SIZE
          )
          if (requestId !== loadMessagesRequestIdRef.current) return

          const latestMessages = (latestRes.data?.content || []).map(mapServerMessageToUi)
          scrollModeRef.current = "bottom-instant"
          setMessages(latestMessages)
          setEarliestLoadedPage(lastPageIndex)
        } else {
          const mapped = (pageData.content || []).map(mapServerMessageToUi)
          scrollModeRef.current = "bottom-instant"
          setMessages(mapped)
          setEarliestLoadedPage(0)
        }
      } catch (err: any) {
        if (requestId !== loadMessagesRequestIdRef.current) return
        if (err?.response?.status === 404) {
          toast.error("Cuộc trò chuyện không tồn tại hoặc đã bị xoá.")
          setActiveConversationId(null)
          syncConversationQueryParam(null)
          setMessages([])
        } else {
          toast.error("Không thể tải lịch sử tin nhắn. Vui lòng thử lại!")
        }
      } finally {
        if (requestId === loadMessagesRequestIdRef.current) {
          setIsLoadingMessages(false)
        }
      }
    },
    [syncConversationQueryParam]
  )

  // Tải thêm tin nhắn cũ hơn (trang trước đó)
  const handleLoadOlderMessages = async () => {
    if (!activeConversationId || earliestLoadedPage <= 0 || isLoadingOlderMessages) return

    const targetPage = earliestLoadedPage - 1
    setIsLoadingOlderMessages(true)
    if (messagesContainerRef.current) {
      prevScrollHeightRef.current = messagesContainerRef.current.scrollHeight
    }

    try {
      const res = await chatService.getConversationMessages(
        activeConversationId,
        targetPage,
        MESSAGES_PAGE_SIZE
      )
      const olderMessages = (res.data?.content || []).map(mapServerMessageToUi)
      scrollModeRef.current = "preserve-top"
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id))
        const deduped = olderMessages.filter((m) => !existingIds.has(m.id))
        return [...deduped, ...prev]
      })
      setEarliestLoadedPage(targetPage)
    } catch {
      toast.error("Không thể tải thêm tin nhắn cũ hơn.")
    } finally {
      setIsLoadingOlderMessages(false)
    }
  }

  // Khởi tạo / đồng bộ trạng thái khi đăng nhập, đăng xuất hoặc đổi tài khoản
  useEffect(() => {
    if (!isAuthenticated) {
      // Guest mode: dùng localStorage, xoá state lịch sử DB
      setConversations([])
      setActiveConversationId(null)
      setHasMoreConversations(false)
      setConversationsPage(0)
      setEarliestLoadedPage(0)
      scrollModeRef.current = "bottom-instant"
      setMessages(loadGuestMessages())
      if (searchParams.has("c")) {
        syncConversationQueryParam(null)
      }
      return
    }

    // Authenticated mode: tải danh sách cuộc trò chuyện từ Backend
    let cancelled = false
    const initAuthenticatedChat = async () => {
      setIsLoadingConversations(true)
      try {
        const res = await chatService.getConversations(0, CONVERSATIONS_PAGE_SIZE)
        if (cancelled) return
        const pageData = res.data
        setConversations(pageData?.content || [])
        setConversationsPage(0)
        setHasMoreConversations(pageData ? !pageData.last : false)
      } catch {
        if (!cancelled) {
          setConversations([])
          setHasMoreConversations(false)
        }
      } finally {
        if (!cancelled) {
          setIsLoadingConversations(false)
        }
      }

      const initialConvId = searchParams.get("c")
      if (initialConvId && !cancelled) {
        await loadConversationMessages(initialConvId)
      } else if (!cancelled) {
        setActiveConversationId(null)
        setMessages([])
      }
    }

    initAuthenticatedChat()

    return () => {
      cancelled = true
    }
    // Chỉ chạy lại khi trạng thái đăng nhập hoặc userId thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, userId])

  // Lưu lịch sử chat vào localStorage CHỈ dành cho Guest
  useEffect(() => {
    if (isAuthenticated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      // Bỏ qua nếu localStorage đầy
    }
  }, [messages, isAuthenticated])

  // Quản lý cuộn thông minh nội bộ khung chat (KHÔNG cuộn toàn bộ trang/window)
  useEffect(() => {
    const container = messagesContainerRef.current
    if (!container) return

    const mode = scrollModeRef.current
    const currentLen = messages.length
    const prevLen = prevMessagesLength.current
    prevMessagesLength.current = currentLen

    if (mode === "bottom-instant") {
      scrollModeRef.current = "smart"
      if (currentLen > 0) {
        requestAnimationFrame(() => {
          container.scrollTop = container.scrollHeight
        })
      }
      return
    }

    if (mode === "preserve-top") {
      scrollModeRef.current = "smart"
      requestAnimationFrame(() => {
        const newScrollHeight = container.scrollHeight
        container.scrollTop = Math.max(0, newScrollHeight - prevScrollHeightRef.current)
      })
      return
    }

    if (currentLen === 0 || currentLen === prevLen) return

    const lastMsg = messages[currentLen - 1]

    if (lastMsg.role === "user") {
      setTimeout(() => {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth",
        })
      }, 50)
    } else if (lastMsg.role === "assistant") {
      setTimeout(() => {
        const userMsg = currentLen >= 2 ? messages[currentLen - 2] : null
        const targetElem =
          (userMsg && document.getElementById(userMsg.id)) ||
          document.getElementById(lastMsg.id)

        if (targetElem) {
          const targetOffset = targetElem.offsetTop - container.offsetTop
          container.scrollTo({
            top: Math.max(0, targetOffset - 16),
            behavior: "smooth",
          })
        } else {
          container.scrollTo({
            top: container.scrollHeight,
            behavior: "smooth",
          })
        }
      }, 100)
    }
  }, [messages])

  // Cuộn nhẹ khi trạng thái isLoading kích hoạt
  useEffect(() => {
    if (isLoading && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: "smooth",
      })
    }
  }, [isLoading])

  // Tự động căn chỉnh chiều cao của ô nhập liệu textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        110
      )}px`
    }
  }, [inputMessage])

  /**
   * Tải thêm danh sách cuộc trò chuyện (phân trang sidebar)
   */
  const handleLoadMoreConversations = async () => {
    if (!isAuthenticated || !hasMoreConversations || isLoadingMoreConversations) return
    const nextPage = conversationsPage + 1
    setIsLoadingMoreConversations(true)
    try {
      const res = await chatService.getConversations(nextPage, CONVERSATIONS_PAGE_SIZE)
      const pageData = res.data
      if (pageData) {
        setConversations((prev) => {
          const existingIds = new Set(prev.map((c) => c.id))
          const appended = pageData.content.filter((c) => !existingIds.has(c.id))
          return [...prev, ...appended]
        })
        setConversationsPage(nextPage)
        setHasMoreConversations(!pageData.last)
      }
    } catch {
      toast.error("Không thể tải thêm danh sách cuộc trò chuyện.")
    } finally {
      setIsLoadingMoreConversations(false)
    }
  }

  /**
   * Bắt đầu cuộc trò chuyện mới
   */
  const handleNewChat = () => {
    if (isLoading) return
    loadMessagesRequestIdRef.current++
    setActiveConversationId(null)
    syncConversationQueryParam(null)
    setMessages([])
    setEarliestLoadedPage(0)
    setIsLoadingMessages(false)
    setShowMobileSidebar(false)
    if (!isAuthenticated) {
      localStorage.removeItem(STORAGE_KEY)
    }
    setTimeout(() => {
      textareaRef.current?.focus()
    }, 50)
  }

  /**
   * Chọn một cuộc trò chuyện từ lịch sử
   */
  const handleSelectConversation = (conversationId: string) => {
    if (conversationId === activeConversationId && !isLoadingMessages) {
      setShowMobileSidebar(false)
      return
    }
    setShowMobileSidebar(false)
    loadConversationMessages(conversationId)
  }

  /**
   * Đổi tiêu đề cuộc trò chuyện
   */
  const handleRenameConversation = async (conversationId: string, newTitle: string) => {
    try {
      const res = await chatService.updateConversationTitle(conversationId, {
        title: newTitle,
      })
      const updated = res.data
      if (updated) {
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? updated : c))
        )
        toast.success("Đã cập nhật tiêu đề cuộc trò chuyện!")
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || "Không thể cập nhật tiêu đề cuộc trò chuyện."
      toast.error(msg)
      throw err
    }
  }

  /**
   * Xoá cuộc trò chuyện
   */
  const handleDeleteConversation = async (conversationId: string) => {
    try {
      await chatService.deleteConversation(conversationId)
      setConversations((prev) => prev.filter((c) => c.id !== conversationId))
      if (activeConversationId === conversationId) {
        loadMessagesRequestIdRef.current++
        setActiveConversationId(null)
        syncConversationQueryParam(null)
        setMessages([])
        setEarliestLoadedPage(0)
      }
      toast.success("Đã xoá cuộc trò chuyện!")
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Không thể xoá cuộc trò chuyện."
      toast.error(msg)
      throw err
    }
  }

  /**
   * Gửi tin nhắn đến API
   */
  const handleSendMessage = async (textToSend?: string) => {
    const rawText = (textToSend || inputMessage).trim()
    if (!rawText || isLoading || isLoadingMessages) return

    const userMsgId = `user_${Date.now()}`
    const userMessage: UiChatMessage = {
      id: userMsgId,
      role: "user",
      content: rawText,
      timestamp: new Date().toISOString(),
      status: "success",
    }

    // Chuẩn bị history cho Guest (User đã đăng nhập sẽ được Backend tự nạp ngữ cảnh từ DB)
    const guestHistory: ChatMessage[] = !isAuthenticated
      ? messages
          .filter((m) => m.status !== "error")
          .slice(-6)
          .map((m) => ({
            role: m.role,
            content: m.content,
          }))
      : []

    scrollModeRef.current = "smart"
    setMessages((prev) => [...prev, userMessage])
    setInputMessage("")
    setIsLoading(true)
    setShowMobileSidebar(false)

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
    }

    try {
      const payload = isAuthenticated
        ? {
            message: rawText,
            ...(activeConversationId ? { conversationId: activeConversationId } : {}),
          }
        : {
            message: rawText,
            history: guestHistory,
          }

      const response = await chatService.sendMessage(payload)

      if (response && response.data) {
        const aiResponse = response.data
        const nowIso = aiResponse.timestamp || new Date().toISOString()

        const aiMsg: UiChatMessage = {
          id: aiResponse.messageId || `ai_${Date.now()}`,
          role: "assistant",
          content: aiResponse.reply,
          suggestedPcCases: aiResponse.suggestedPcCases || [],
          policySources: aiResponse.policySources || [],
          detectedIntent: aiResponse.detectedIntent,
          timestamp: nowIso,
          status: "success",
        }

        scrollModeRef.current = "smart"
        setMessages((prev) => [...prev, aiMsg])

        // Nếu user đã đăng nhập, đồng bộ conversationId & danh sách hội thoại ở Sidebar
        if (isAuthenticated && aiResponse.conversationId) {
          const convId = aiResponse.conversationId
          if (activeConversationId !== convId) {
            setActiveConversationId(convId)
            syncConversationQueryParam(convId)
          }

          setConversations((prev) => {
            const existing = prev.find((c) => c.id === convId)
            const updatedSummary: ChatConversationSummary = existing
              ? {
                  ...existing,
                  title: aiResponse.conversationTitle || existing.title,
                  updatedAt: nowIso,
                }
              : {
                  id: convId,
                  title:
                    aiResponse.conversationTitle ||
                    (rawText.length > 80 ? `${rawText.slice(0, 77)}...` : rawText),
                  createdAt: nowIso,
                  updatedAt: nowIso,
                }
            return [updatedSummary, ...prev.filter((c) => c.id !== convId)]
          })
        }
      } else {
        throw new Error("Phản hồi từ AI không đúng định dạng mong đợi")
      }
    } catch (err: any) {
      const errorText =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể kết nối đến máy chủ AI. Vui lòng thử lại sau ít phút!"

      const errorMsg: UiChatMessage = {
        id: `ai_err_${Date.now()}`,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
        status: "error",
        errorMessage: errorText,
      }
      scrollModeRef.current = "smart"
      setMessages((prev) => [...prev, errorMsg])
      toast.error(errorText)
    } finally {
      setIsLoading(false)
      setTimeout(() => {
        textareaRef.current?.focus()
      }, 100)
    }
  }

  /**
   * Xử lý phím Enter để gửi, Shift + Enter để xuống hàng
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  /**
   * Thử lại một tin nhắn thất bại
   */
  const handleRetry = (failedMessage: UiChatMessage) => {
    const failedIndex = messages.findIndex((m) => m.id === failedMessage.id)
    if (failedIndex > 0) {
      const priorUserMsg = messages[failedIndex - 1]
      if (priorUserMsg && priorUserMsg.role === "user") {
        setMessages((prev) =>
          prev.filter((m) => m.id !== failedMessage.id && m.id !== priorUserMsg.id)
        )
        handleSendMessage(priorUserMsg.content)
      }
    }
  }

  /**
   * Làm mới / xóa đoạn chat tạm (dành cho Guest)
   */
  const handleClearGuestChat = () => {
    if (messages.length === 0) return
    if (
      window.confirm(
        "Bạn có chắc chắn muốn làm mới và xóa toàn bộ đoạn trò chuyện hiện tại?"
      )
    ) {
      setMessages([])
      localStorage.removeItem(STORAGE_KEY)
      toast.success("Đã làm mới đoạn trò chuyện!")
    }
  }

  const sidebarProps = {
    isAuthenticated,
    conversations,
    activeConversationId,
    isLoadingConversations,
    isLoadingMoreConversations,
    hasMoreConversations,
    onSelectConversation: handleSelectConversation,
    onNewChat: handleNewChat,
    onRenameConversation: handleRenameConversation,
    onDeleteConversation: handleDeleteConversation,
    onLoadMoreConversations: handleLoadMoreConversations,
    onClearGuestChat: handleClearGuestChat,
    messageCount: messages.length,
  }

  return (
    <div className="flex-1 min-h-0 h-full flex flex-col p-2.5 sm:p-3 lg:p-4 max-w-7xl mx-auto w-full overflow-hidden">
      {/* Compact Top Navigation Bar */}
      <div className="shrink-0 mb-2 sm:mb-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate flex items-center gap-1.5">
              TechCraft AI Consultant
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            </h1>
            <nav className="flex items-center gap-1 text-[11px] text-slate-500 truncate -mt-0.5">
              <Link to="/" className="hover:text-blue-600 transition-colors">
                Trang chủ
              </Link>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="font-semibold text-slate-700 truncate">
                Tư vấn cấu hình PC & chính sách shop
              </span>
            </nav>
          </div>
        </div>

        {/* Right Actions & Mobile Sidebar Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowMobileSidebar(true)}
            className="lg:hidden h-7 px-2 text-xs font-semibold border-slate-200 text-slate-700 gap-1 rounded-lg"
          >
            <History className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden sm:inline">
              {isAuthenticated ? "Lịch sử" : "Hỗ trợ"}
            </span>
          </Button>

          {isAuthenticated ? (
            (activeConversationId || messages.length > 0) && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleNewChat}
                disabled={isLoading}
                className="h-7 px-2.5 text-xs font-semibold border-blue-200 text-blue-700 hover:bg-blue-50 gap-1 rounded-lg transition-colors"
                title="Bắt đầu cuộc trò chuyện mới"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chat mới</span>
              </Button>
            )
          ) : (
            messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearGuestChat}
                className="h-7 px-2 text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 gap-1 rounded-lg transition-colors"
                title="Làm mới đoạn chat"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Làm mới</span>
              </Button>
            )
          )}
        </div>
      </div>

      {/* Main Workspace: Sidebar + Chat Box */}
      <div className="flex-1 min-h-0 flex gap-4 overflow-hidden">
        {/* Desktop Sidebar (Left) */}
        <div className="hidden lg:flex w-72 xl:w-80 shrink-0 h-full overflow-hidden">
          <ChatSidebar {...sidebarProps} />
        </div>

        {/* Central Chat Panel */}
        <div className="flex-1 min-h-0 h-full bg-white rounded-2xl border border-slate-200/90 shadow-sm flex flex-col overflow-hidden">
          {/* Top Chat Bar */}
          <div className="shrink-0 px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse shrink-0" />
              <span
                className="font-bold text-xs sm:text-sm text-slate-800 truncate"
                title={activeConversation?.title}
              >
                {activeConversation
                  ? activeConversation.title
                  : "Hỏi đáp & Gợi ý cấu hình PC trực tiếp"}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline shrink-0">
              {isAuthenticated
                ? "Lịch sử tự động lưu vào tài khoản"
                : "Chế độ khách (lưu tạm trên trình duyệt)"}
            </span>
          </div>

          {/* Messages Feed Area */}
          <div
            ref={messagesContainerRef}
            className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-4 bg-slate-50/30 scroll-smooth"
          >
            {isLoadingMessages ? (
              <div className="h-full flex flex-col items-center justify-center gap-2.5 text-slate-500">
                <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                <span className="text-xs font-semibold">
                  Đang tải lịch sử cuộc trò chuyện...
                </span>
              </div>
            ) : messages.length === 0 ? (
              /* Compact Welcome Screen */
              <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-2 px-2 space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>

                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Xin chào! Tôi có thể giúp gì cho dàn PC của bạn?
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
                    Chọn một gợi ý dưới đây hoặc nhập ngân sách, nhu cầu để được tư vấn bộ máy tối ưu nhất.
                  </p>
                </div>

                {/* 4 Compact Starter Cards */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                  <button
                    onClick={() =>
                      handleSendMessage(
                        "Tư vấn cho mình cấu hình PC chơi game tầm 20 - 25 triệu mượt mà các game hot hiện nay"
                      )
                    }
                    className="p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all group flex items-start gap-2.5 cursor-pointer text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                      <Gamepad2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 truncate">
                        PC Gaming 20 - 25 Triệu
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        Tối ưu FPS cho Black Myth, GTA V, CS2
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() =>
                      handleSendMessage(
                        "Mình cần build một bộ máy phục vụ thiết kế đồ họa 3D, dựng video 4K với ngân sách khoảng 35 triệu"
                      )
                    }
                    className="p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all group flex items-start gap-2.5 cursor-pointer text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                      <Palette className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 truncate">
                        PC Đồ Họa 3D & Render 4K
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        Premiere, Blender, AutoCAD, 3Ds Max
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() =>
                      handleSendMessage(
                        "Gợi ý cấu hình PC học tập, làm việc văn phòng giá rẻ khoảng 8 đến 12 triệu"
                      )
                    }
                    className="p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all group flex items-start gap-2.5 cursor-pointer text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                      <Briefcase className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 truncate">
                        PC Học Tập & Văn Phòng
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        Chạy êm ái, bền bỉ, tiết kiệm điện năng
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() =>
                      handleSendMessage(
                        "Chính sách bảo hành, đổi trả và giao hàng COD của TechCraft như thế nào?"
                      )
                    }
                    className="p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all group flex items-start gap-2.5 cursor-pointer text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 truncate">
                        Chính Sách Cửa Hàng
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        Bảo hành, đổi trả và ship COD tận nơi
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              /* Message List */
              <>
                {/* Load Older Messages Button (for long saved conversations) */}
                {isAuthenticated && earliestLoadedPage > 0 && (
                  <div className="flex justify-center pb-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isLoadingOlderMessages}
                      onClick={handleLoadOlderMessages}
                      className="h-7 px-3 text-xs font-semibold text-slate-600 border-slate-200 bg-white hover:bg-slate-50 rounded-full gap-1.5 shadow-2xs"
                    >
                      {isLoadingOlderMessages ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Đang tải tin nhắn cũ hơn...
                        </>
                      ) : (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          Tải tin nhắn cũ hơn
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {messages.map((message) => (
                  <div id={message.id} key={message.id}>
                    <AiMessageItem message={message} onRetry={handleRetry} />
                  </div>
                ))}

                {/* Loading indicator */}
                {isLoading && (
                  <div className="flex items-start gap-3 max-w-2xl mr-auto">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 mt-1 shadow-md shadow-blue-500/20">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-white border border-slate-200/90 rounded-2xl rounded-tl-xs px-3.5 py-2.5 shadow-sm flex items-center gap-2.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" />
                      </div>
                      <span className="font-semibold text-slate-700">
                        TechCraft AI đang phân tích dữ liệu & cấu hình...
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Quick Prompts Carousel Bar (above input) */}
          {messages.length > 0 && !isLoadingMessages && (
            <div className="shrink-0 px-3.5 py-1.5 border-t border-slate-100 bg-slate-50/70 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
              <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-blue-600" />
                Gợi ý nhanh:
              </span>
              {SUGGESTED_PROMPTS.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  disabled={isLoading}
                  onClick={() => handleSendMessage(p.prompt)}
                  className="whitespace-nowrap px-2.5 py-0.5 rounded-full bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}

          {/* Input Box Area */}
          <div className="shrink-0 p-2.5 sm:p-3 border-t border-slate-200 bg-white">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage()
              }}
              className="relative flex items-end gap-2"
            >
              <textarea
                ref={textareaRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập yêu cầu tư vấn cấu hình PC hoặc câu hỏi chính sách... (Enter để gửi, Shift+Enter xuống dòng)"
                rows={1}
                disabled={isLoading || isLoadingMessages}
                className="flex-1 max-h-28 min-h-[40px] py-2 px-3 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white resize-none transition-all placeholder:text-slate-400"
              />

              <Button
                type="submit"
                disabled={!inputMessage.trim() || isLoading || isLoadingMessages}
                className="h-10 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shrink-0 shadow-sm transition-all"
              >
                {isLoading ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline ml-1 text-xs">Gửi</span>
                  </>
                )}
              </Button>
            </form>

            <div className="mt-1 text-center">
              <span className="text-[10px] text-slate-400">
                TechCraft AI tư vấn tự động dựa trên danh mục PC Case có sẵn và tài liệu chính sách của cửa hàng.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Drawer */}
      {showMobileSidebar && (
        <div
          className="fixed inset-0 z-50 !mt-0 bg-slate-900/40 backdrop-blur-xs flex justify-end lg:hidden"
          onClick={() => setShowMobileSidebar(false)}
        >
          <div
            className="w-80 max-w-full h-full bg-slate-50 shadow-2xl p-3 flex flex-col gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200">
              <span className="font-bold text-sm text-slate-900">
                {isAuthenticated ? "Lịch sử hội thoại" : "Trợ lý AI TechCraft"}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMobileSidebar(false)}
                className="h-7 w-7 p-0 rounded-full"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <ChatSidebar {...sidebarProps} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
