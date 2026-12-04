import React, { useState, useRef, useEffect } from "react"
import { Link } from "react-router-dom"
import {
  Sparkles,
  RotateCcw,
  Zap,
  CheckCircle,
  FileCheck2,
  Plus,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  LogIn,
  History,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ChatConversationSummary, SuggestedPrompt } from "@/types/chat"

interface ChatSidebarProps {
  isAuthenticated: boolean
  conversations: ChatConversationSummary[]
  activeConversationId: string | null
  isLoadingConversations: boolean
  isLoadingMoreConversations: boolean
  hasMoreConversations: boolean
  onSelectConversation: (conversationId: string) => void
  onNewChat: () => void
  onRenameConversation: (conversationId: string, newTitle: string) => Promise<void>
  onDeleteConversation: (conversationId: string) => Promise<void>
  onLoadMoreConversations: () => void
  onClearGuestChat: () => void
  messageCount: number
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: "pc-1",
    title: "PC Gaming 20 - 25 triệu",
    prompt:
      "Tư vấn cho mình cấu hình PC chơi game tầm 20 đến 25 triệu mượt mà các tựa game AAA và Esports.",
    category: "pc_build",
    badge: "Gaming",
  },
  {
    id: "pc-2",
    title: "PC Đồ họa & Render 3D",
    prompt:
      "Mình cần build một bộ máy phục vụ thiết kế đồ họa 3D, dựng video 4K với ngân sách khoảng 35 triệu.",
    category: "pc_build",
    badge: "Đồ họa",
  },
  {
    id: "pc-3",
    title: "PC Văn phòng tiết kiệm",
    prompt:
      "Gợi ý cấu hình PC phục vụ học tập, văn phòng và đa nhiệm mượt mà trong tầm giá dưới 20 triệu.",
    category: "pc_build",
    badge: "Văn phòng",
  },
  {
    id: "policy-1",
    title: "Chính sách đổi trả & bảo hành",
    prompt:
      "Chính sách đổi trả và bảo hành linh kiện máy tính của TechCraft quy định như thế nào?",
    category: "policy",
    badge: "Bảo hành",
  },
  {
    id: "policy-2",
    title: "Vận chuyển & Thanh toán COD",
    prompt:
      "Shop có hỗ trợ giao hàng tận nơi và cho phép kiểm tra, thanh toán COD khi nhận hàng không?",
    category: "policy",
    badge: "Giao hàng",
  },
  {
    id: "compat-1",
    title: "Kiểm tra tương thích linh kiện",
    prompt:
      "Hệ thống kiểm tra tương thích giữa CPU, Mainboard, RAM và nguồn PSU tại TechCraft hoạt động ra sao?",
    category: "compatibility",
    badge: "Kỹ thuật",
  },
]

const formatRelativeTime = (isoDate: string): string => {
  try {
    const date = new Date(isoDate)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return "Vừa xong"
    if (diffMins < 60) return `${diffMins} phút trước`

    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours} giờ trước`

    const diffDays = Math.floor(diffHours / 24)
    if (diffDays === 1) return "Hôm qua"
    if (diffDays < 7) return `${diffDays} ngày trước`

    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    })
  } catch {
    return ""
  }
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  isAuthenticated,
  conversations,
  activeConversationId,
  isLoadingConversations,
  isLoadingMoreConversations,
  hasMoreConversations,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onLoadMoreConversations,
  onClearGuestChat,
  messageCount,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const editInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus()
      editInputRef.current.select()
    }
  }, [editingId])

  const startEditing = (conv: ChatConversationSummary, e: React.MouseEvent) => {
    e.stopPropagation()
    setDeletingId(null)
    setEditingId(conv.id)
    setEditingTitle(conv.title)
  }

  const cancelEditing = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setEditingId(null)
    setEditingTitle("")
  }

  const submitRename = async (conversationId: string, e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()
    const trimmed = editingTitle.trim()
    if (!trimmed) return

    const existing = conversations.find((c) => c.id === conversationId)
    if (existing && existing.title === trimmed) {
      setEditingId(null)
      return
    }

    setBusyId(conversationId)
    try {
      await onRenameConversation(conversationId, trimmed)
      setEditingId(null)
      setEditingTitle("")
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setBusyId(conversationId)
    try {
      await onDeleteConversation(conversationId)
      setDeletingId(null)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <aside className="w-full h-full flex flex-col gap-3 overflow-hidden text-slate-800">
      {/* Top Action: New Conversation */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-xs space-y-2.5 shrink-0">
        <Button
          onClick={onNewChat}
          className="w-full h-9 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs gap-1.5 shadow-sm shadow-blue-500/20"
        >
          <Plus className="w-4 h-4" />
          Cuộc trò chuyện mới
        </Button>

        {!isAuthenticated && messageCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearGuestChat}
            className="w-full h-8 text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 gap-1.5 rounded-xl transition-colors"
            title="Xóa lịch sử hội thoại tạm thời"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Xóa lịch sử tạm
          </Button>
        )}
      </div>

      {/* Middle Panel: Conversation History (Authenticated) OR Login Prompt (Guest) */}
      {isAuthenticated ? (
        <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/60">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 text-xs">
              <History className="w-3.5 h-3.5 text-blue-600" />
              <span>Lịch sử hội thoại</span>
            </div>
            {conversations.length > 0 && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                {conversations.length}
              </span>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
            {isLoadingConversations ? (
              <div className="space-y-2 p-1">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-12 rounded-xl bg-slate-100 animate-pulse"
                  />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8 text-slate-400">
                <MessageSquare className="w-7 h-7 mb-2 text-slate-300" />
                <p className="text-xs font-semibold text-slate-500">
                  Chưa có cuộc trò chuyện nào
                </p>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Hãy gửi câu hỏi đầu tiên để AI tự động lưu lịch sử hội thoại cho bạn.
                </p>
              </div>
            ) : (
              <>
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId
                  const isEditing = editingId === conv.id
                  const isDeleting = deletingId === conv.id
                  const isBusy = busyId === conv.id

                  return (
                    <div
                      key={conv.id}
                      onClick={() => {
                        if (!isEditing && !isDeleting && !isBusy) {
                          onSelectConversation(conv.id)
                        }
                      }}
                      className={`group relative rounded-xl px-2.5 py-2 transition-all border ${
                        isActive
                          ? "bg-blue-50/80 border-blue-200 text-blue-900 shadow-2xs"
                          : "bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-200/70 text-slate-700 cursor-pointer"
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => submitRename(conv.id, e)}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1"
                        >
                          <input
                            ref={editInputRef}
                            type="text"
                            value={editingTitle}
                            maxLength={255}
                            disabled={isBusy}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                cancelEditing()
                              }
                            }}
                            className="flex-1 min-w-0 h-7 px-2 text-xs font-medium bg-white border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-slate-900"
                            placeholder="Nhập tiêu đề..."
                          />
                          <button
                            type="submit"
                            disabled={!editingTitle.trim() || isBusy}
                            className="w-6 h-6 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center shrink-0 cursor-pointer"
                            title="Lưu tiêu đề"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={cancelEditing}
                            className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
                            title="Hủy"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : isDeleting ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-between gap-2 py-0.5"
                        >
                          <span className="text-[11px] font-semibold text-rose-700 truncate">
                            Xoá hội thoại này?
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => confirmDelete(conv.id, e)}
                              className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                "Xoá"
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                e.stopPropagation()
                                setDeletingId(null)
                              }}
                              className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium cursor-pointer"
                            >
                              Huỷ
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2">
                          <MessageSquare
                            className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                              isActive ? "text-blue-600" : "text-slate-400"
                            }`}
                          />
                          <div className="flex-1 min-w-0 pr-10">
                            <p
                              className={`text-xs leading-snug truncate ${
                                isActive
                                  ? "font-bold text-blue-900"
                                  : "font-semibold text-slate-800"
                              }`}
                              title={conv.title}
                            >
                              {conv.title}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {formatRelativeTime(conv.updatedAt)}
                            </p>
                          </div>

                          {/* Hover / Active Actions */}
                          <div
                            className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 transition-opacity ${
                              isActive
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => startEditing(conv, e)}
                              className="w-6 h-6 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-100/70 flex items-center justify-center transition-colors cursor-pointer"
                              title="Đổi tên cuộc trò chuyện"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setEditingId(null)
                                setDeletingId(conv.id)
                              }}
                              className="w-6 h-6 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-100/70 flex items-center justify-center transition-colors cursor-pointer"
                              title="Xoá cuộc trò chuyện"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}

                {hasMoreConversations && (
                  <div className="pt-1.5 pb-1 px-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isLoadingMoreConversations}
                      onClick={onLoadMoreConversations}
                      className="w-full h-8 text-xs font-semibold text-slate-600 border-slate-200 hover:bg-slate-50 rounded-xl"
                    >
                      {isLoadingMoreConversations ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Đang tải...
                        </>
                      ) : (
                        "Tải thêm hội thoại"
                      )}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50/70 rounded-2xl border border-blue-200/80 p-3.5 shadow-xs space-y-2.5 shrink-0">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
            <History className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Lưu lịch sử hội thoại</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Đăng nhập tài khoản TechCraft để lưu trữ vĩnh viễn các cuộc tư vấn cấu hình PC và tiếp tục trò chuyện bất cứ lúc nào.
          </p>
          <Link to="/login?redirect=/ai-consultant" className="block">
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-xs font-bold border-blue-300 bg-white text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 rounded-xl gap-1.5 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Đăng nhập ngay
            </Button>
          </Link>
        </div>
      )}

      {/* Bottom Info Card: Compact AI Capabilities */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-xs space-y-2 shrink-0">
        <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>Trợ lý AI TechCraft</span>
        </div>

        <div className="space-y-1 text-[11px] text-slate-600">
          <div className="flex items-center gap-2 py-1 px-2 rounded-lg bg-blue-50/70 text-blue-800">
            <CheckCircle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">Cấu hình sẵn có, tương thích 100%</span>
          </div>
          <div className="flex items-center gap-2 py-1 px-2 rounded-lg bg-emerald-50/70 text-emerald-800">
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">Tra cứu chính sách chuẩn (RAG)</span>
          </div>
          <div className="flex items-center gap-2 py-1 px-2 rounded-lg bg-indigo-50/70 text-indigo-800">
            <Zap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="truncate">Thêm dàn PC vào giỏ với 1 click</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
