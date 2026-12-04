import React from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowLeft, Home, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-4 shadow-xs">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <span className="text-6xl font-extrabold text-rose-600 mb-2">403</span>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">
        Không có quyền truy cập
      </h1>
      <p className="text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
        Tài khoản hiện tại của bạn không có quyền truy cập vào trang này. Vui lòng quay lại trang trước hoặc trở về trang chủ TechCraft PC.
      </p>
      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Quay lại
        </Button>
        <Button asChild>
          <Link to="/" className="gap-2">
            <Home className="w-4 h-4" /> Về trang chủ
          </Link>
        </Button>
      </div>
    </div>
  )
}
