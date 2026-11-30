# TF122 — Trang phễu đặt chỗ và tab dây chuyền sự kiện (Admin)

- Jira: [SCRUM-194](https://tripflix.atlassian.net/browse/SCRUM-194) · Nhánh: `trang/TF122-phieu-dat-va-do-day-chuyen` · Người làm: Trang (dùng AI: có) · Ngày: 2026-11-30
- BE đi kèm: nhánh cùng tên ở `tripflix-be` (API `/api/analytics/booking-funnel`, `/api/analytics/observability/pipeline`). Merge PR BE trước.

## Đã làm

- **Trang mới "Phễu đặt chỗ"** (`/booking-funnel`, nhóm Thương mại, chỉ superadmin):
  - ba bước xem đủ điều kiện → bấm Đặt → đơn đã thanh toán, mỗi bước có số người, số lượt và tỉ lệ chuyển sang bước sau;
  - tỉ lệ xem → đơn, doanh thu từ Reels, số bài có người bấm Đặt;
  - biểu đồ bấm Đặt và đơn theo ngày. Lượt xem lớn hơn nhiều nên chỉ hiện ở phễu;
  - top 10 bài;
  - chọn khoảng 7, 30 hoặc 90 ngày.
- **Tab "Dây chuyền sự kiện"** ở trang Số liệu & Giám sát:
  - trạng thái chung, số nhóm đang đứng, sự kiện chưa đọc, độ dài dead-letter;
  - bảng từng nhóm consumer trên từng stream (trạng thái, chưa đọc, đang xử lý, consumer chạy, nhận gần nhất, đã xử lý, lỗi thử lại, p95);
  - dead-letter gần nhất.
- **Báo động ở mọi tab** khi có nhóm đứng: "API vẫn trả về bình thường nhưng số liệu của các nhóm này đang thiếu dần".
- BFF cho chuyển hai đường GET mới. Chỉ đọc; POST trả 404.
- Client API sinh lại bằng Orval, chỉ lấy phần TF122. Phần sinh lệch có sẵn trên develop (ai-service, auth, feed) không thuộc task nên để nguyên.

## Đối chiếu "Xong khi"

| Tiêu chí (Jira) | Đạt | Bằng chứng |
|---|---|---|
| Trang quản trị hiện phễu Reels → bấm Đặt → đơn | Đạt | Ảnh `booking-funnel-desktop.png`, `booking-funnel-mobile.png`; test `booking-funnel-format.test.ts` |
| Trang Hệ thống báo group `core-analytics` không có consumer chạy khi consumer chết | Đạt (giao diện) | Ảnh `pipeline-desktop.png`, `pipeline-mobile.png`; test `pipeline-health-format.test.ts` |
| BFF chỉ cho đọc hai API mới | Đạt | `analytics-bff.test.ts` ("forwards the booking funnel and pipeline health read-only") |
| Menu có trang mới cho superadmin, moderator không thấy | Đạt | `nav.test.ts` (15 route cho superadmin, danh sách của moderator không đổi) |

## Kết quả kiểm tra

- `pnpm turbo run lint typecheck test --affected`: 23/23 task pass.
  - admin: 28 file, 119 test pass. web: 582 test pass. api-client: 333 test pass.
- Chạy riêng các test mới và test sửa: 4 file, 17 test pass.

## Cách kiểm lại

1. Chạy BE nhánh TF122 (có migration mới) và admin. Đăng nhập superadmin.
2. Mở "Phễu đặt chỗ": số liệu khớp `GET /api/analytics/booking-funnel`.
3. Mở Số liệu & Giám sát → tab "Dây chuyền sự kiện". Dừng worker core-api khoảng một phút: nhóm `core-analytics` chuyển "Đứng" và báo động hiện ở cả tab Tổng quan.

## Ảnh / video

Ảnh chụp từ admin chạy thật (`next dev`), BFF thật, với core-api giả trả **dữ liệu mẫu**, không phải số thật trên staging. Lý do: Docker trên máy lỗi engine nên không dựng được core-api. Phiên đăng nhập được tạo bằng đúng cách mã hoá cookie của BFF. Playwright kiểm tra: không lỗi trang, không tràn ngang ở 1440 px và 390 px.

- `booking-funnel-desktop.png`, `booking-funnel-mobile.png`, `pipeline-desktop.png`, `pipeline-mobile.png`: đính kèm trong PR, không commit vào repo.

## Ảnh hưởng tới phần của người khác

- Có: `apps/admin` (chủ Thành). Chỉ thêm, không sửa phần đang chạy:
  - trang và feature mới;
  - một mục menu và một icon;
  - một tab trong `analytics-workspace.tsx`;
  - hai đường GET trong danh sách cho phép của BFF.

  Trang đã báo Thành và được đồng ý.
