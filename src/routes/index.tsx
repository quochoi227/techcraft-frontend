import { createBrowserRouter, Navigate } from "react-router-dom"
import { MainLayout } from "@/components/layout/MainLayout"
import { AdminLayout } from "@/components/layout/AdminLayout"
import { ProtectedRoute, GuestRoute } from "@/routes/ProtectedRoute"
import { RegisterPage } from "@/pages/auth/RegisterPage"
import { LoginPage } from "@/pages/auth/LoginPage"
import { VerifyEmailPage } from "@/pages/auth/VerifyEmailPage"
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage"
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage"
import { HomePage } from "@/pages/home/HomePage"
import { NotFoundPage } from "@/pages/not-found/NotFoundPage"
import { UnauthorizedPage } from "@/pages/unauthorized/UnauthorizedPage"
import { ProductListPage as UserProductListPage } from "@/pages/products/ProductListPage"
import { ProductDetailPage } from "@/pages/products/ProductDetailPage"
import { CartPage } from "@/pages/cart/CartPage"
import { CheckoutPage } from "@/pages/checkout/CheckoutPage"
import { OrderHistoryPage } from "@/pages/orders/OrderHistoryPage"
import { ProfilePage } from "@/pages/profile/ProfilePage"
import { PcCaseListPage as UserPcCaseListPage } from "@/pages/pc-cases/PcCaseListPage"
import { PcCaseDetailPage } from "@/pages/pc-cases/PcCaseDetailPage"
import { AiConsultantPage } from "@/pages/chat/AiConsultantPage"
import { ProductListPage } from "@/pages/admin/products/ProductListPage"
import { DashboardPage } from "@/pages/admin/dashboard/DashboardPage"
import { OrderListPage } from "@/pages/admin/orders/OrderListPage"
import { VoucherListPage } from "@/pages/admin/vouchers/VoucherListPage"
import { PcCaseListPage } from "@/pages/admin/pc-cases/PcCaseListPage"
import { RagAiPage } from "@/pages/admin/rag-ai/RagAiPage"
import { UserListPage } from "@/pages/admin/users/UserListPage"

export const router = createBrowserRouter([
  // Phân hệ Khách hàng (Client Portal)
  {
    path: "/",
    element: <MainLayout />,
    children: [
      // Các trang công khai (Guest, User, Admin đều truy cập được)
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: "verify-email",
        element: <VerifyEmailPage />,
      },
      {
        path: "products",
        element: <UserProductListPage />,
      },
      {
        path: "products/:id",
        element: <ProductDetailPage />,
      },
      {
        path: "pc-cases",
        element: <UserPcCaseListPage />,
      },
      {
        path: "pc-cases/:id",
        element: <PcCaseDetailPage />,
      },
      {
        path: "ai-consultant",
        element: <AiConsultantPage />,
      },
      {
        path: "chat",
        element: <Navigate to="/ai-consultant" replace />,
      },
      {
        path: "cart",
        element: <CartPage />,
      },
      {
        path: "unauthorized",
        element: <UnauthorizedPage />,
      },

      // Các trang chỉ dành cho Guest (đã đăng nhập sẽ tự chuyển hướng)
      {
        element: <GuestRoute />,
        children: [
          {
            path: "register",
            element: <RegisterPage />,
          },
          {
            path: "login",
            element: <LoginPage />,
          },
          {
            path: "forgot-password",
            element: <ForgotPasswordPage />,
          },
          {
            path: "reset-password",
            element: <ResetPasswordPage />,
          },
        ],
      },

      // Các trang yêu cầu đã đăng nhập (USER hoặc ADMIN)
      {
        element: <ProtectedRoute allowedRoles={["USER", "ADMIN"]} />,
        children: [
          {
            path: "checkout",
            element: <CheckoutPage />,
          },
          {
            path: "orders",
            element: <OrderHistoryPage />,
          },
          {
            path: "profile",
            element: <ProfilePage />,
          },
        ],
      },
    ],
  },

  // Phân hệ Quản trị (Admin Portal - chỉ cho phép role ADMIN)
  {
    path: "/admin",
    element: (
      <ProtectedRoute allowedRoles={["ADMIN"]}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/admin/dashboard" replace />,
      },
      {
        path: "products",
        element: <ProductListPage />,
      },
      {
        path: "dashboard",
        element: <DashboardPage />,
      },
      {
        path: "orders",
        element: <OrderListPage />,
      },
      {
        path: "vouchers",
        element: <VoucherListPage />,
      },
      {
        path: "pc-cases",
        element: <PcCaseListPage />,
      },
      {
        path: "rag-ai",
        element: <RagAiPage />,
      },
      {
        path: "users",
        element: <UserListPage />,
      },
    ],
  },

  // 404 Route
  {
    path: "*",
    element: <NotFoundPage />,
  },
])
