import type { Role } from '../types'

export type TourStep = {
  target?: string | string[]
  title: string
  body: string
  roles?: Role[]
}

export type TabTourConfig = {
  key: string
  title: string
  match: (pathname: string) => boolean
  steps: TourStep[]
}

export const staffGlobalSteps: TourStep[] = [
  {
    target: '#tour-nav',
    title: 'Menu điều hướng',
    body: 'Nơi di chuyển giữa các phân hệ Quản lý mặt bằng, Cư dân, Tài chính, Vận hành và Báo cáo. Khi bấm vào mỗi tab lần đầu, hệ thống sẽ tự động hiện hướng dẫn chi tiết cho tab đó.',
  },
  {
    target: '#tour-notifications',
    title: 'Trung tâm thông báo',
    body: 'Tổng hợp các thông báo mới nhất. Bấm vào biểu tượng chuông để xem nhanh hoặc mở trang quản lý thông báo.',
  },
  {
    target: '#tour-lights',
    title: 'Chế độ sáng / tối',
    body: 'Bấm biểu tượng bóng đèn để chuyển đổi nhanh giữa giao diện sáng và giao diện tối theo sở thích.',
  },
  {
    target: '#tour-profile',
    title: 'Tài khoản của bạn',
    body: 'Xem hồ sơ cá nhân, đổi mật khẩu hoặc đăng xuất khỏi hệ thống.',
  },
  {
    target: '#tour-help',
    title: 'Trợ giúp & xem lại hướng dẫn',
    body: 'Bấm nút dấu hỏi (?) ở góc phải dưới để xem lại hướng dẫn tổng quan, hướng dẫn riêng của trang đang mở, hoặc đặt lại hướng dẫn cho tất cả các tab.',
  },
]

export const residentGlobalSteps: TourStep[] = [
  {
    target: '#tour-resident-nav',
    title: 'Menu cư dân',
    body: 'Truy cập nhanh Trang chủ, Căn hộ, Hóa đơn, Thanh toán, Phản ánh, Thông báo, Phương tiện và Thẻ. Mỗi tab khi mở lần đầu sẽ có hướng dẫn chi tiết từng nút bấm.',
  },
  {
    target: '#tour-resident-apt',
    title: 'Căn hộ của bạn',
    body: 'Hiển thị căn hộ đang liên kết với tài khoản. Nếu thông tin chưa đúng, hãy gửi phản ánh cho Ban quản lý.',
  },
  {
    target: '#tour-notifications',
    title: 'Thông báo từ Ban quản lý',
    body: 'Các thông báo chung và thông báo cá nhân chưa đọc được đánh dấu số lượng tại đây. Bấm để xem chi tiết.',
  },
  {
    target: '#tour-lights',
    title: 'Chế độ sáng / tối',
    body: 'Bấm biểu tượng bóng đèn để bật hoặc tắt chế độ tối của giao diện.',
  },
  {
    target: '#tour-profile',
    title: 'Hồ sơ cá nhân',
    body: 'Bấm vào tên tài khoản để mở trang Hồ sơ cá nhân hoặc đăng xuất.',
  },
  {
    target: '#tour-help',
    title: 'Trợ giúp & xem lại hướng dẫn',
    body: 'Bấm nút dấu hỏi (?) ở góc phải dưới để xem lại hướng dẫn tổng quan, hướng dẫn trang hiện tại, hoặc đặt lại hướng dẫn các tab.',
  },
]

const tabTours: TabTourConfig[] = [
  // ===== ADMIN / STAFF TABS =====
  {
    key: 'admin-dashboard',
    title: 'Tổng quan',
    match: (p) => p === '/admin/dashboard',
    steps: [
      {
        target: '.bm-kpi-grid',
        title: 'Các thẻ chỉ số nhanh (KPI)',
        body: 'Hiển thị số lượng Căn hộ, Cư dân, Công nợ, Việc chờ xử lý, Hóa đơn quá hạn và Chỉ số chờ duyệt. Bạn có thể bấm trực tiếp vào từng thẻ có liên kết để đi tới trang xử lý tương ứng.',
      },
      {
        target: '.bm-table',
        title: 'Bảng hóa đơn gần đây',
        body: 'Theo dõi nhanh các hóa đơn mới phát hành gần nhất, tổng tiền và trạng thái thanh toán.',
      },
    ],
  },
  {
    key: 'admin-buildings',
    title: 'Quản lý mặt bằng',
    match: (p) => p.startsWith('/admin/buildings') || p.startsWith('/admin/apartments'),
    steps: [
      {
        target: ['btn:Thêm tòa nhà', 'btn:Thêm', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Thêm mới',
        body: 'Dùng nút này để tạo tòa nhà, tầng hoặc căn hộ mới ngay trong cấp đang xem.',
      },
      {
        target: 'btn:Nhập Excel',
        title: 'Nút Nhập Excel',
        body: 'Cho phép tải file mẫu Excel và nhập hàng loạt danh sách tòa nhà, tầng, căn hộ nhanh chóng.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại dữ liệu mới nhất của mặt bằng từ máy chủ.',
      },
      {
        target: '.bm-kpi-grid',
        title: 'Thống kê mặt bằng',
        body: 'Hiển thị tổng số tòa nhà, tổng căn hộ đang ở và số căn còn trống.',
      },
      {
        target: ['.bm-building-grid', '.bm-table', '.bm-panel'],
        title: 'Danh sách & thao tác chi tiết',
        body: 'Bấm vào từng tòa nhà/tầng/căn hộ để đi sâu vào chi tiết. Ở mỗi mục có nút Sửa hoặc Ngưng/Kích hoạt trạng thái.',
      },
    ],
  },
  {
    key: 'admin-residents',
    title: 'Hộ & Cư dân',
    match: (p) => p.startsWith('/admin/residents'),
    steps: [
      {
        target: ['btn:Tạo hộ', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Tạo hộ',
        body: 'Tạo một hộ gia đình mới và gắn với căn hộ tương ứng.',
      },
      {
        target: 'btn:Nhập Excel cư dân',
        title: 'Nút Nhập Excel cư dân',
        body: 'Tải file mẫu Excel để nhập hàng loạt thông tin hộ gia đình và thành viên cư trú.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật lại danh sách hộ và cư dân mới nhất.',
      },
      {
        target: '.bm-kpi-grid',
        title: 'Chỉ số cư dân',
        body: 'Theo dõi nhanh số hộ đang hoạt động, tổng cư dân đang cư trú và số căn hộ đã có hộ.',
      },
      {
        target: ['.bm-table', '.bm-panel'],
        title: 'Xem chi tiết hộ & thành viên',
        body: 'Bấm vào từng hộ hoặc cư dân để mở hồ sơ chi tiết, thêm thành viên mới hoặc thực hiện chuyển đi.',
      },
    ],
  },
  {
    key: 'admin-resident-records',
    title: 'Hồ sơ cư trú',
    match: (p) => p === '/admin/resident-records',
    steps: [
      {
        target: ['btn:Thêm', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Thêm mới',
        body: 'Tạo bản ghi quan hệ cư trú mới giữa cư dân và căn hộ.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại danh sách hồ sơ cư trú.',
      },
      {
        target: '.bm-table',
        title: 'Bảng hồ sơ cư trú',
        body: 'Bấm vào một dòng để xem chi tiết hồ sơ. Ở cột thao tác cuối dòng có nút Sửa và nút Kết thúc quan hệ cư trú.',
      },
    ],
  },
  {
    key: 'admin-finance',
    title: 'Tổng quan tài chính',
    match: (p) => p === '/admin/finance',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc vị trí',
        body: 'Chọn Tòa nhà, Tầng hoặc Căn hộ để thu hẹp toàn bộ số liệu tài chính theo phạm vi bạn muốn xem.',
      },
      {
        target: 'btn:Tạo hóa đơn',
        title: 'Nút Tạo hóa đơn',
        body: 'Chuyển nhanh sang trang Hóa đơn để lập hóa đơn mới theo kỳ.',
      },
      {
        target: 'btn:Ghi nhận thanh toán',
        title: 'Nút Ghi nhận thanh toán',
        body: 'Mở trang Thanh toán để lập phiếu thu và phân bổ tiền cho hóa đơn.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật lại số liệu doanh thu, công nợ và hóa đơn quá hạn.',
      },
      {
        target: '.bm-kpi-grid',
        title: 'Thẻ chỉ số tài chính',
        body: 'Tổng hợp nhanh tổng phải thu, đã thu, công nợ tồn đọng và hóa đơn quá hạn.',
      },
    ],
  },
  {
    key: 'admin-fee-types',
    title: 'Danh mục phí',
    match: (p) => p === '/admin/finance/fee-types',
    steps: [
      {
        target: ['btn:Thêm', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Thêm mới',
        body: 'Khai báo loại phí dịch vụ mới (phí quản lý, gửi xe, điện, nước, vệ sinh...) cùng đơn giá và đơn vị tính.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại danh sách các loại phí hiện có.',
      },
      {
        target: '.bm-table',
        title: 'Bảng danh mục phí',
        body: 'Bấm vào dòng để xem chi tiết. Dùng nút Sửa để chỉnh đơn giá hoặc nút Bật/Tắt để kích hoạt hay tạm ngưng loại phí.',
      },
    ],
  },
  {
    key: 'admin-billing-periods',
    title: 'Kỳ thanh toán',
    match: (p) => p === '/admin/finance/billing-periods',
    steps: [
      {
        target: ['btn:Thêm', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Thêm mới',
        body: 'Tạo kỳ thanh toán mới (theo tháng/năm) và thiết lập ngày bắt đầu, hạn thanh toán.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật danh sách kỳ thanh toán.',
      },
      {
        target: '.bm-table',
        title: 'Bảng kỳ thanh toán',
        body: 'Bấm vào từng kỳ để xem chi tiết hoặc dùng nút Sửa để điều chỉnh thông tin kỳ.',
      },
    ],
  },
  {
    key: 'admin-meters',
    title: 'Công tơ điện nước',
    match: (p) => p === '/admin/meters',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc Tòa nhà / Tầng / Căn hộ',
        body: 'Lọc nhanh danh sách công tơ điện, nước theo từng tòa nhà hoặc căn hộ cụ thể.',
      },
      {
        target: 'btn:Thêm công tơ',
        title: 'Nút Thêm công tơ',
        body: 'Khai báo công tơ điện hoặc nước mới gắn cho căn hộ (dành cho Quản trị viên).',
        roles: ['ADMIN'],
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại danh sách công tơ và chỉ số gần nhất.',
      },
      {
        target: '.bm-table',
        title: 'Bảng công tơ',
        body: 'Bấm vào một dòng để mở ngăn chi tiết và xem lịch sử các lần chốt chỉ số. Quản trị viên có thể bấm nút Sửa ở cuối dòng.',
      },
    ],
  },
  {
    key: 'admin-meter-readings',
    title: 'Chỉ số điện nước',
    match: (p) => p === '/admin/meter-readings',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc vị trí',
        body: 'Lọc chỉ số điện nước theo Tòa nhà, Tầng, Căn hộ.',
      },
      {
        target: 'btn:Ghi chỉ số',
        title: 'Nút Ghi chỉ số',
        body: 'Nhập chỉ số điện/nước mới cho từng công tơ theo kỳ thanh toán.',
      },
      {
        target: 'btn:Nhập Excel chỉ số',
        title: 'Nút Nhập Excel chỉ số',
        body: 'Tải file mẫu và nhập hàng loạt chỉ số điện nước từ Excel, có bước xem trước trước khi lưu.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại danh sách chỉ số mới nhất.',
      },
      {
        target: '.bm-table',
        title: 'Duyệt & chỉnh sửa chỉ số',
        body: 'Ở từng dòng có nút Duyệt, Từ chối, Sửa hoặc Nhập lại (nếu bị từ chối). Bấm vào dòng để xem chi tiết chỉ số cũ/mới và sản lượng tiêu thụ.',
      },
    ],
  },
  {
    key: 'admin-invoices',
    title: 'Hóa đơn',
    match: (p) => p === '/admin/finance/invoices',
    steps: [
      {
        target: '.bm-page-actions .ant-select',
        title: 'Chọn kỳ thanh toán',
        body: 'Chọn kỳ thanh toán (tháng/năm) trước khi bấm tạo hóa đơn cho các căn hộ trong kỳ đó.',
      },
      {
        target: 'btn:Tạo hóa đơn',
        title: 'Nút Tạo hóa đơn',
        body: 'Sinh tự động các hóa đơn ở trạng thái Nháp cho kỳ thanh toán đang chọn (tính từ phí quản lý, điện, nước, xe...).',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại danh sách hóa đơn mới nhất từ hệ thống.',
      },
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc vị trí',
        body: 'Lọc danh sách hóa đơn theo Tòa nhà, Tầng hoặc Căn hộ cụ thể.',
      },
      {
        target: '.ant-segmented',
        title: 'Lọc theo trạng thái hóa đơn',
        body: 'Chuyển nhanh giữa Tất cả, Nháp, Đã phát hành, Một phần, Đã thu và Đã hủy.',
      },
      {
        target: '.bm-toolbar-right .ant-input-affix-wrapper',
        title: 'Tìm kiếm hóa đơn',
        body: 'Nhập số hóa đơn hoặc mã căn hộ để tìm nhanh bản ghi cần kiểm tra.',
      },
      {
        target: 'btn:Phát hành đã chọn',
        title: 'Nút Phát hành đã chọn',
        body: 'Sau khi kiểm tra các hóa đơn Nháp, tích chọn các dòng trong bảng rồi bấm nút này để phát hành hàng loạt tới cư dân.',
      },
      {
        target: '.bm-table',
        title: 'Bảng danh sách & thao tác từng dòng',
        body: 'Ở cuối mỗi dòng có nút Xem chi tiết, Phát hành (cho hóa đơn Nháp) và Hủy. Bạn cũng có thể bấm trực tiếp vào dòng để mở bảng kê các khoản phí.',
      },
    ],
  },
  {
    key: 'admin-payments',
    title: 'Thanh toán',
    match: (p) => p === '/admin/finance/payments',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc giao dịch',
        body: 'Lọc các phiếu thu/giao dịch thanh toán theo Tòa nhà, Tầng, Căn hộ.',
      },
      {
        target: 'btn:Ghi nhận thanh toán',
        title: 'Nút Ghi nhận thanh toán',
        body: 'Tạo phiếu thu mới, chọn phương thức thanh toán và phân bổ số tiền cho một hoặc nhiều hóa đơn chưa thu đủ.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật lại danh sách giao dịch.',
      },
      {
        target: '.bm-table',
        title: 'Xác nhận & xem phân bổ',
        body: 'Với giao dịch chờ duyệt, dùng nút Xác nhận hoặc Thất bại ở cuối dòng. Bấm vào dòng để xem chi tiết số tiền đã phân bổ vào từng hóa đơn.',
      },
    ],
  },
  {
    key: 'admin-debts',
    title: 'Công nợ',
    match: (p) => p === '/admin/finance/debts',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc công nợ',
        body: 'Lọc công nợ tồn đọng theo Tòa nhà, Tầng, Căn hộ.',
      },
      {
        target: 'btn:Ghi nhận thanh toán',
        title: 'Nút Ghi nhận thanh toán',
        body: 'Chuyển nhanh sang trang Thanh toán để lập phiếu thu.',
      },
      {
        target: 'btn:Xuất CSV',
        title: 'Nút Xuất CSV',
        body: 'Tải danh sách công nợ hiện tại về máy dưới dạng file CSV để đối chiếu hoặc báo cáo.',
      },
      {
        target: '.bm-table',
        title: 'Thu nợ nhanh theo căn hộ',
        body: 'Bấm nút Thu nợ ở cuối mỗi dòng để xem nhanh các hóa đơn đang nợ của căn hộ đó và thực hiện thu tiền.',
      },
    ],
  },
  {
    key: 'admin-reconciliation',
    title: 'Đối soát tài chính',
    match: (p) => p === '/admin/finance/reconciliation',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Phạm vi đối soát',
        body: 'Chọn Tòa nhà, Tầng hoặc Căn hộ cần kiểm tra đối soát.',
      },
      {
        target: 'btn:Chạy lại',
        title: 'Nút Chạy lại',
        body: 'Hệ thống sẽ rà soát lại toàn bộ dữ liệu giữa hóa đơn, phiếu thanh toán và công nợ để phát hiện sai lệch (nếu có).',
      },
      {
        target: 'btn:Xuất CSV',
        title: 'Nút Xuất CSV',
        body: 'Xuất danh sách các bản ghi có sai lệch ra file CSV để kiểm tra thủ công.',
      },
    ],
  },
  {
    key: 'admin-operations',
    title: 'Tổng quan vận hành',
    match: (p) => p === '/admin/operations',
    steps: [
      {
        target: '.bm-kpi-grid',
        title: 'Chỉ số vận hành',
        body: 'Theo dõi nhanh số lượng phương tiện, thẻ ra vào và các yêu cầu bảo trì đang chờ xử lý.',
      },
      {
        target: ['.bm-table', '.bm-panel'],
        title: 'Danh sách công việc vận hành',
        body: 'Xem các yêu cầu mới nhất và chuyển nhanh tới phân hệ xử lý tương ứng.',
      },
    ],
  },
  {
    key: 'admin-vehicles',
    title: 'Phương tiện',
    match: (p) => p === '/admin/vehicles',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc phương tiện',
        body: 'Lọc danh sách xe theo Tòa nhà, Tầng, Căn hộ.',
      },
      {
        target: 'btn:Thêm phương tiện',
        title: 'Nút Thêm phương tiện',
        body: 'Đăng ký mới phương tiện (xe máy, ô tô, xe đạp...) cho căn hộ.',
      },
      {
        target: 'btn:Nhập Excel',
        title: 'Nút Nhập Excel',
        body: 'Tải file mẫu và nhập hàng loạt danh sách phương tiện.',
      },
      {
        target: '.ant-tabs-nav',
        title: 'Chuyển tab Danh sách & Yêu cầu duyệt',
        body: 'Chuyển qua lại giữa danh sách phương tiện đang quản lý và tab yêu cầu đăng ký xe từ cư dân (có nút Duyệt / Từ chối).',
      },
      {
        target: '.bm-table',
        title: 'Xem chi tiết & chỉnh sửa',
        body: 'Bấm vào một dòng để xem thông tin chi tiết xe, hoặc bấm nút Sửa ở cuối dòng để cập nhật biển số/trạng thái.',
      },
    ],
  },
  {
    key: 'admin-access-cards',
    title: 'Thẻ ra vào / Gửi xe',
    match: (p) => p === '/admin/access-cards',
    steps: [
      {
        target: '.bm-location-filter',
        title: 'Bộ lọc thẻ',
        body: 'Lọc thẻ theo Tòa nhà, Tầng, Căn hộ.',
      },
      {
        target: 'btn:Thêm thẻ',
        title: 'Nút Thêm thẻ',
        body: 'Tạo mã thẻ mới vào kho thẻ của chung cư.',
      },
      {
        target: 'btn:Nhập Excel',
        title: 'Nút Nhập Excel',
        body: 'Nhập hàng loạt thẻ mới từ file Excel mẫu.',
      },
      {
        target: '.ant-tabs-nav',
        title: 'Quản lý yêu cầu cấp thẻ',
        body: 'Ở tab Yêu cầu cấp thẻ, bạn có thể bấm Duyệt, Từ chối, Xác nhận thẻ vật lý hoàn thành và Xác nhận đã giao thẻ cho cư dân.',
      },
      {
        target: '.bm-table',
        title: 'Phân thẻ, Sửa & Thu hồi',
        body: 'Trên bảng danh sách thẻ, dùng nút Phân thẻ để gán thẻ cho căn hộ/xe, nút Sửa để đổi thông tin, hoặc nút Thu hồi khi không còn sử dụng.',
      },
    ],
  },
  {
    key: 'admin-maintenance',
    title: 'Bảo trì & Phản ánh',
    match: (p) => p === '/admin/maintenance',
    steps: [
      {
        target: ['btn:Thêm', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Thêm mới',
        body: 'Tạo yêu cầu bảo trì hoặc sửa chữa mới cho căn hộ hay khu vực chung.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật lại các phản ánh mới gửi từ cư dân.',
      },
      {
        target: '.bm-table',
        title: 'Xử lý yêu cầu bảo trì',
        body: 'Dùng nút Nhận, Xong hoặc Hủy ở cột thao tác cuối dòng để cập nhật tiến độ. Bấm vào dòng để xem mô tả chi tiết sự cố.',
      },
    ],
  },
  {
    key: 'admin-announcements',
    title: 'Thông báo',
    match: (p) => p === '/admin/announcements',
    steps: [
      {
        target: ['btn:Thêm', '.bm-page-actions button.ant-btn-primary'],
        title: 'Nút Thêm mới',
        body: 'Soạn thông báo mới gửi tới toàn bộ cư dân hoặc nhóm đối tượng cụ thể.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Tải lại danh sách thông báo.',
      },
      {
        target: '.bm-table',
        title: 'Phát hành & chỉnh sửa thông báo',
        body: 'Bấm nút Phát hành ở cột thao tác để gửi thông báo bản nháp tới cư dân, hoặc bấm Sửa / Xóa để điều chỉnh nội dung.',
      },
    ],
  },
  {
    key: 'admin-reports',
    title: 'Báo cáo',
    match: (p) => p === '/admin/reports',
    steps: [
      {
        target: 'btn:Xuất CSV',
        title: 'Nút Xuất CSV',
        body: 'Tải xuống báo cáo tổng hợp theo kỳ dưới dạng file CSV để lưu trữ hoặc trình ký.',
      },
      {
        target: ['.bm-panel', '.bm-table'],
        title: 'Biểu đồ & bảng số liệu',
        body: 'Xem tổng hợp doanh thu, tỷ lệ thu phí và công nợ theo từng kỳ thanh toán.',
      },
    ],
  },
  {
    key: 'admin-users',
    title: 'Tài khoản',
    match: (p) => p === '/admin/users',
    steps: [
      {
        target: 'btn:Thêm tài khoản',
        title: 'Nút Thêm tài khoản',
        body: 'Tạo tài khoản mới cho Ban quản lý, Kế toán hoặc Cư dân và phân quyền truy cập.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật lại danh sách tài khoản và các yêu cầu đăng ký mới.',
      },
      {
        target: '.bm-table',
        title: 'Duyệt, Sửa & Khóa tài khoản',
        body: 'Dùng nút Duyệt / Từ chối với tài khoản chờ kích hoạt, nút Sửa để đổi vai trò/thông tin, và nút Khóa / Mở khóa để kiểm soát đăng nhập.',
      },
    ],
  },
  {
    key: 'admin-audit-logs',
    title: 'Nhật ký hệ thống',
    match: (p) => p === '/admin/audit-logs',
    steps: [
      {
        target: ['.bm-filter-bar', '.bm-page-header'],
        title: 'Theo dõi lịch sử thao tác',
        body: 'Ghi nhận lại mọi hành động quan trọng trong hệ thống (tạo, sửa, xóa, duyệt, thanh toán...) để phục vụ kiểm tra và đối chiếu.',
      },
      {
        target: '.bm-table',
        title: 'Bảng nhật ký chi tiết',
        body: 'Hiển thị thời gian, người thực hiện, loại hành động và đối tượng bị tác động.',
      },
    ],
  },
  {
    key: 'staff-profile',
    title: 'Hồ sơ cá nhân',
    match: (p) => p === '/profile',
    steps: [
      {
        target: 'btn:Lưu thông tin',
        title: 'Nút Lưu thông tin',
        body: 'Chỉnh sửa họ tên, số điện thoại hoặc email liên hệ rồi bấm Lưu thông tin để cập nhật.',
      },
      {
        target: 'btn:Đổi mật khẩu',
        title: 'Nút Đổi mật khẩu',
        body: 'Nhập mật khẩu hiện tại và mật khẩu mới rồi bấm Đổi mật khẩu để bảo mật tài khoản.',
      },
    ],
  },

  // ===== RESIDENT TABS =====
  {
    key: 'resident-home',
    title: 'Trang chủ cư dân',
    match: (p) => p === '/resident/home',
    steps: [
      {
        target: ['.bm-kpi-grid', '.bm-panel'],
        title: 'Tổng quan căn hộ & tài chính',
        body: 'Xem nhanh tình trạng căn hộ, số tiền cần thanh toán, hóa đơn chưa đóng và các thông báo mới nhất từ Ban quản lý.',
      },
    ],
  },
  {
    key: 'resident-apartments',
    title: 'Căn hộ của tôi',
    match: (p) => p === '/resident/apartments',
    steps: [
      {
        target: ['.bm-panel', '.bm-table'],
        title: 'Thông tin căn hộ & thành viên',
        body: 'Xem chi tiết diện tích, mã căn hộ, tình trạng cư trú và danh sách thành viên trong hộ gia đình.',
      },
    ],
  },
  {
    key: 'resident-invoices',
    title: 'Hóa đơn',
    match: (p) => p.startsWith('/resident/invoices'),
    steps: [
      {
        target: ['.bm-location-filter', '.bm-resident-apt-filter'],
        title: 'Chọn căn hộ cần xem',
        body: 'Nếu tài khoản của bạn liên kết nhiều căn hộ, hãy chọn căn hộ tại đây để lọc hóa đơn tương ứng.',
      },
      {
        target: '.bm-table',
        title: 'Xem chi tiết từng hóa đơn',
        body: 'Theo dõi kỳ thanh toán, số tiền phải đóng và trạng thái. Bấm nút Chi tiết ở mỗi dòng để xem bảng kê từng khoản phí.',
      },
    ],
  },
  {
    key: 'resident-payments',
    title: 'Lịch sử thanh toán',
    match: (p) => p === '/resident/payments',
    steps: [
      {
        target: ['.bm-location-filter', '.bm-resident-apt-filter'],
        title: 'Lọc theo căn hộ',
        body: 'Chọn căn hộ để xem lịch sử các giao dịch thanh toán của riêng căn hộ đó.',
      },
      {
        target: '.bm-table',
        title: 'Bảng lịch sử giao dịch',
        body: 'Hiển thị ngày thanh toán, số tiền, phương thức và trạng thái xác nhận từ Ban quản lý.',
      },
    ],
  },
  {
    key: 'resident-maintenance',
    title: 'Phản ánh & Yêu cầu',
    match: (p) => p === '/resident/maintenance',
    steps: [
      {
        target: 'btn:Gửi yêu cầu',
        title: 'Nút Gửi yêu cầu',
        body: 'Bấm để tạo phản ánh sự cố hoặc yêu cầu sửa chữa, bảo trì gửi trực tiếp tới Ban quản lý.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật lại tiến độ xử lý các yêu cầu bạn đã gửi.',
      },
      {
        target: '.bm-table',
        title: 'Theo dõi tiến độ phản ánh',
        body: 'Bấm vào từng dòng để xem chi tiết nội dung phản ánh và ghi chú xử lý từ kỹ thuật viên.',
      },
    ],
  },
  {
    key: 'resident-announcements',
    title: 'Thông báo',
    match: (p) => p === '/resident/announcements',
    steps: [
      {
        target: 'btn:Đánh dấu tất cả đã đọc',
        title: 'Nút Đánh dấu tất cả đã đọc',
        body: 'Bấm để đánh dấu toàn bộ thông báo chưa đọc thành đã đọc.',
      },
      {
        target: ['.ant-tabs-nav', '.bm-panel'],
        title: 'Thông báo chung & cá nhân',
        body: 'Xem các thông báo từ Ban quản lý; bạn có thể bấm nút Đánh dấu đã đọc trên từng thông báo riêng lẻ.',
      },
    ],
  },
  {
    key: 'resident-vehicles',
    title: 'Phương tiện',
    match: (p) => p === '/resident/vehicles',
    steps: [
      {
        target: 'btn:Đăng ký xe',
        title: 'Nút Đăng ký xe',
        body: 'Bấm để gửi yêu cầu đăng ký phương tiện mới (nhập loại xe, biển số, mẫu xe) cho căn hộ của bạn.',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Kiểm tra trạng thái duyệt đăng ký xe từ Ban quản lý.',
      },
      {
        target: '.bm-table',
        title: 'Danh sách xe & yêu cầu đã gửi',
        body: 'Theo dõi các phương tiện đang hoạt động và các yêu cầu đang chờ duyệt.',
      },
    ],
  },
  {
    key: 'resident-cards',
    title: 'Thẻ của tôi',
    match: (p) => p === '/resident/cards',
    steps: [
      {
        target: 'btn:Yêu cầu thẻ gửi xe',
        title: 'Nút Yêu cầu thẻ gửi xe',
        body: 'Gửi đề nghị cấp thẻ gửi xe mới cho phương tiện đã được duyệt (nút sẽ bật khi bạn có xe đủ điều kiện).',
      },
      {
        target: 'btn:Làm mới',
        title: 'Nút Làm mới',
        body: 'Cập nhật tiến độ làm thẻ vật lý và trạng thái giao thẻ.',
      },
      {
        target: '.bm-table',
        title: 'Danh sách thẻ & yêu cầu cấp thẻ',
        body: 'Xem mã thẻ đang sử dụng, loại thẻ và trạng thái từng yêu cầu cấp thẻ.',
      },
    ],
  },
  {
    key: 'resident-profile',
    title: 'Hồ sơ cá nhân',
    match: (p) => p === '/resident/profile',
    steps: [
      {
        target: 'btn:Lưu thông tin',
        title: 'Nút Lưu thông tin',
        body: 'Cập nhật họ tên, số điện thoại hoặc email cá nhân của bạn.',
      },
      {
        target: 'btn:Đổi mật khẩu',
        title: 'Nút Đổi mật khẩu',
        body: 'Thay đổi mật khẩu đăng nhập để bảo vệ tài khoản.',
      },
    ],
  },
]

export function findTabTour(pathname: string, role: Role | undefined): TabTourConfig | null {
  const matched = tabTours.find((tab) => tab.match(pathname))
  if (!matched) return null
  const filteredSteps = matched.steps.filter((step) => !step.roles || (role && step.roles.includes(role)))
  if (!filteredSteps.length) return null
  return { ...matched, steps: filteredSteps }
}
