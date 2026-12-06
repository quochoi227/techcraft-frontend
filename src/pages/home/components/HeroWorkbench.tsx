import { Link } from "react-router-dom"
import { Bot } from "lucide-react"
import { Button } from "@/components/ui/button"

export const HeroWorkbench: React.FC = () => {

  return (
    <section className="relative bg-gradient-to-r from-blue-50 to-indigo-100 border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 space-y-6 text-left">
          {/* Left column: Value proposition & primary actions */}
          <div className="space-y-6 w-full flex flex-col justify-center items-center">

            <h1 className="text-center text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15] max-w-2xl">
              Lắp ráp PC chuẩn xác, tư vấn cấu hình thông minh cùng TechCraft
            </h1>

            <p className="text-base text-center sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Chọn từ kho linh kiện chính hãng hoặc các bộ PC đã được kiểm định
              socket, công suất nguồn và kích thước thùng máy. Trợ lý AI hỗ trợ
              gợi ý theo ngân sách và giải đáp chính sách cửa hàng tức thì.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 shadow-sm"
                asChild
              >
                <Link to="/ai-consultant">
                  <Bot className="w-4 h-4" />
                  Tư vấn cấu hình
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="font-semibold" asChild>
                <Link to="/pc-cases">Xem bộ PC lắp sẵn</Link>
              </Button>
              <Button size="lg" variant="ghost" className="font-semibold text-slate-700" asChild>
                <Link to="/products">Kho linh kiện lẻ</Link>
              </Button>
            </div>
          </div>
        </div>
    </section>
  )
}
