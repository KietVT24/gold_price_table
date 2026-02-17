// app/privacy-policy/page.tsx
export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Chính sách Bảo mật</h1>

        <div className="prose prose-gray max-w-none">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">1. Thu thập Dữ liệu</h2>
          <p className="text-gray-600 mb-4">
            Chúng tôi thu thập thông tin cá nhân khi bạn đăng ký tài khoản hoặc đăng nhập bằng Google,
            bao gồm email, tên và thông tin cửa hàng.
          </p>

          <h2 className="text-2xl font-semibold text-gray-700 mb-4">2. Sử dụng Dữ liệu</h2>
          <p className="text-gray-600 mb-4">
            Dữ liệu được sử dụng để cung cấp dịch vụ quản lý giá vàng, xác thực người dùng,
            và cải thiện trải nghiệm người dùng.
          </p>

          <h2 className="text-2xl font-semibold text-gray-700 mb-4">3. Bảo mật Dữ liệu</h2>
          <p className="text-gray-600 mb-4">
            Chúng tôi sử dụng các biện pháp bảo mật kỹ thuật và tổ chức để bảo vệ dữ liệu cá nhân
            khỏi truy cập trái phép, mất mát hoặc thay đổi.
          </p>

          <h2 className="text-2xl font-semibold text-gray-700 mb-4">4. Chia sẻ Dữ liệu</h2>
          <p className="text-gray-600 mb-4">
            Chúng tôi không bán, trao đổi hoặc cho thuê thông tin cá nhân của bạn cho bên thứ ba
            mà không có sự đồng ý của bạn, trừ khi được yêu cầu bởi pháp luật.
          </p>

          <h2 className="text-2xl font-semibold text-gray-700 mb-4">5. Quyền của Bạn</h2>
          <p className="text-gray-600 mb-4">
            Bạn có quyền yêu cầu truy cập, sửa đổi hoặc xóa dữ liệu cá nhân của mình.
            Liên hệ với chúng tôi để thực hiện các quyền này.
          </p>

          <h2 className="text-2xl font-semibold text-gray-700 mb-4">6. Liên hệ</h2>
          <p className="text-gray-600 mb-4">
            Nếu bạn có câu hỏi về chính sách bảo mật này, vui lòng liên hệ với chúng tôi qua email.
          </p>
        </div>

        <div className="mt-8 text-center">
          <a
            href="/auth/signin"
            className="text-blue-600 hover:underline"
          >
            Quay lại Đăng nhập
          </a>
        </div>
      </div>
    </div>
  );
}