import React from "react"
import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom"
import { useAuthStore } from "@/stores/authStore"
import type { UserRole } from "@/types/auth"

interface ProtectedRouteProps {
  /**
   * Danh sách vai trò được phép truy cập.
   * Nếu bỏ trống, chỉ cần người dùng đã đăng nhập.
   */
  allowedRoles?: UserRole[]
  /** Đường dẫn chuyển hướng khi chưa đăng nhập (mặc định: /login) */
  redirectTo?: string
  /** Đường dẫn chuyển hướng khi không đủ quyền (mặc định: /unauthorized) */
  unauthorizedTo?: string
  children?: React.ReactNode
}

interface GuestRouteProps {
  children?: React.ReactNode
}

const isSafeRedirectPath = (path: string | null): path is string => {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//"))
}

/**
 * Bảo vệ các route yêu cầu đăng nhập và/hoặc phân quyền theo role (USER, ADMIN).
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  redirectTo = "/login",
  unauthorizedTo = "/unauthorized",
  children,
}) => {
  const { isAuthenticated, accessToken, user } = useAuthStore()
  const location = useLocation()

  const isLoggedIn = Boolean(isAuthenticated && accessToken && user)

  if (!isLoggedIn || !user) {
    const currentPath = `${location.pathname}${location.search}`
    const loginUrl = `${redirectTo}?redirect=${encodeURIComponent(currentPath)}`
    return <Navigate to={loginUrl} state={{ from: location }} replace />
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={unauthorizedTo} state={{ from: location }} replace />
  }

  return children ? <>{children}</> : <Outlet />
}

/**
 * Dành cho các route chỉ mở khi chưa đăng nhập (login, register, forgot-password...).
 * Nếu đã đăng nhập, tự động điều hướng về trang đích phù hợp.
 */
export const GuestRoute: React.FC<GuestRouteProps> = ({ children }) => {
  const { isAuthenticated, accessToken, user } = useAuthStore()
  const [searchParams] = useSearchParams()

  const isLoggedIn = Boolean(isAuthenticated && accessToken && user)

  if (isLoggedIn && user) {
    const redirectParam = searchParams.get("redirect")
    if (isSafeRedirectPath(redirectParam)) {
      return <Navigate to={redirectParam} replace />
    }
    const defaultTarget = user.role === "ADMIN" ? "/admin/dashboard" : "/"
    return <Navigate to={defaultTarget} replace />
  }

  return children ? <>{children}</> : <Outlet />
}
