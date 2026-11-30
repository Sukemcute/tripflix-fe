# TF123 — Trang Xuất báo cáo chạy nền (FE admin)

- Jira: [SCRUM-195](https://tripflix.atlassian.net/browse/SCRUM-195) · Nhánh: `trang/TF123-xuat-bao-cao-chay-nen` · Người làm: Trang (dùng AI: có) · Ngày: 2026-11-30
- Phụ thuộc PR BE [tripflix-be#364](https://github.com/Sukemcute/tripflix-be/pull/364) (API `/api/analytics/exports`). Merge BE trước.

## Đã làm

- Trang mới `/exports`, mục "Xuất báo cáo" trong menu, chỉ superadmin.
  - Chọn loại báo cáo (phễu đặt chỗ, hành vi người dùng, chi phí AI) và khoảng thời gian (7, 30, 90 ngày, tháng trước).
  - Bấm Xuất thì nhận phản hồi ngay. Trang báo rõ ba trường hợp: dùng chung file với yêu cầu trước; hàng đợi đầy (503); có quá nhiều file chưa xong (429). Hai trường hợp từ chối kèm số giây chờ.
  - Danh sách "File của tôi": trạng thái, số dòng đã ghi, dung lượng, nút Tải (link S3 ký sẵn).
  - Danh sách tự hỏi lại mỗi 2 giây khi còn file đang xuất, hết thì dừng.
- Nút "Xuất file CSV" ở trang Phễu đặt chỗ và trang Hành vi người dùng. Nút xin xuất đúng khoảng đang xem rồi chuyển sang `/exports`; lỗi thì báo ngay tại chỗ.
- Client sinh từ hợp đồng BE (`pnpm gen:api`). Chỉ giữ phần của task; các phần sinh lệch khác của develop giữ nguyên.
- Chữ hiện cho người dùng nằm ở `packages/i18n/src/report-exports.ts`.

## Đối chiếu "Xong khi"

| Tiêu chí (Jira) | Đạt | Bằng chứng |
|---|---|---|
| Nút Xuất, danh sách file, trạng thái và tiến độ, nút tải | Đạt ở mức code và test; chưa chạy trên trình duyệt | `report-exports-format.test.ts` (khoảng ngày giờ Việt Nam, nhãn trạng thái, tiến độ, đọc lỗi 503/429/400), `nav.test.ts` (17 route, có `/exports`) |
| Có evidence FE | Đạt | File này |

## Kết quả kiểm tra

- `pnpm turbo run lint typecheck test --affected`: 23/23 task pass.
  - admin: 124 test pass, gồm 5 test mới.
  - i18n: 2 test pass.
  - Lint: không có cảnh báo ở các file mới.

## Cách kiểm lại

1. Chạy BE nhánh TF123 (`APP_ROLE=all`) và admin.
2. Đăng nhập superadmin, mở "Xuất báo cáo", chọn "Phễu đặt chỗ từ Reels" và "Tháng trước", bấm Xuất file.
3. Dòng mới hiện "Đang chờ", rồi "Đang xuất" (số dòng tăng dần), rồi "Xong". Bấm Tải để nhận file `.csv` mở được bằng Excel.
4. Bấm Xuất lại cùng lựa chọn: trang báo "dùng chung file", không có dòng mới.

## Ảnh / video

- Chưa chụp được: Docker trên máy không chạy nên không dựng được BE local. Sẽ chụp trên staging sau khi PR BE deploy, rồi đính vào PR.

## Ảnh hưởng tới phần của người khác

- `apps/admin` (chủ Thành):
  - Thêm trang `/exports` và mục menu; `nav.test.ts` đổi từ 16 sang 17 route.
  - Thêm icon `exports`.
  - Thêm nút vào hai trang phễu và hành vi (Trang làm ở TF122 và SCRUM-177).
  - **Cần báo Thành trước khi merge.**
