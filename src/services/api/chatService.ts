import axiosClient from "./axiosClient"
import type { ApiResponse, PageData } from "@/types/product"
import type {
  ChatConversationSummary,
  ChatMessageResponse,
  ChatRequest,
  ChatResponse,
  UpdateConversationTitleRequest,
} from "@/types/chat"

export const chatService = {
  /**
   * Gửi tin nhắn hỏi đáp đến AI Chatbot TechCraft
   * Hỗ trợ RAG (tra cứu tài liệu chính sách) và PC Recommendation (gợi ý bộ PC Case chuẩn)
   *
   * Endpoint: POST /chat
   */
  sendMessage: async (payload: ChatRequest): Promise<ApiResponse<ChatResponse>> => {
    return axiosClient.post("/chat", payload)
  },

  /**
   * Lấy danh sách cuộc trò chuyện của người dùng hiện tại (phân trang, mới nhất trước)
   *
   * Endpoint: GET /chat/conversations
   */
  getConversations: async (
    page = 0,
    size = 20
  ): Promise<ApiResponse<PageData<ChatConversationSummary>>> => {
    return axiosClient.get("/chat/conversations", {
      params: { page, size },
    })
  },

  /**
   * Lấy lịch sử tin nhắn trong một cuộc trò chuyện (phân trang, cũ nhất trước)
   *
   * Endpoint: GET /chat/conversations/{id}/messages
   */
  getConversationMessages: async (
    conversationId: string,
    page = 0,
    size = 50
  ): Promise<ApiResponse<PageData<ChatMessageResponse>>> => {
    return axiosClient.get(`/chat/conversations/${conversationId}/messages`, {
      params: { page, size },
    })
  },

  /**
   * Đổi tiêu đề cuộc trò chuyện
   *
   * Endpoint: PATCH /chat/conversations/{id}
   */
  updateConversationTitle: async (
    conversationId: string,
    payload: UpdateConversationTitleRequest
  ): Promise<ApiResponse<ChatConversationSummary>> => {
    return axiosClient.patch(`/chat/conversations/${conversationId}`, payload)
  },

  /**
   * Xoá cuộc trò chuyện và toàn bộ tin nhắn bên trong
   *
   * Endpoint: DELETE /chat/conversations/{id}
   */
  deleteConversation: async (conversationId: string): Promise<ApiResponse<void>> => {
    return axiosClient.delete(`/chat/conversations/${conversationId}`)
  },
}
