# BE-11 — Giao diện kiểm duyệt tài khoản và chính sách cộng đồng

- Nhánh `trang/BE-11-kiem-duyet-tai-khoan`
- Ngày kiểm tra 30/11/2026

## Đã làm

- Thêm trình chỉnh và xem trước mẫu email khóa tài khoản cho `superadmin` trong **Email cập nhật → Email khóa tài khoản**.
- Thêm nội dung xác nhận khi gỡ bài hoặc bình luận trong hồ sơ kiểm duyệt để giải thích việc tính strike và khả năng khóa tài khoản.
- Thêm **Quy tắc cộng đồng** và **Kiểm duyệt và khiếu nại**. Footer và trang Điều khoản dẫn tới hai trang. Mục kiểm duyệt của người dùng hiển thị mã quyết định để đối chiếu khi khiếu nại.

## Kiểm tra

- `pnpm exec turbo run lint typecheck test --filter=@tripflix/web --filter=@tripflix/admin --filter=@tripflix/api-client --filter=@tripflix/i18n`. Hoàn thành 12 tác vụ, 1.036 test đạt.
- `pnpm --filter @tripflix/web build`. Bản build tạo hai trang chính sách tĩnh.
- Mở trang chủ trên web dev ở cổng 3100. Bấm hai mục mới ở footer và xác nhận tiêu đề cùng nội dung tương ứng đã tải. Xác nhận bản build có liên kết sang mục kiểm duyệt và địa chỉ hỗ trợ.

## Cách kiểm lại

1. Trên trang chủ, cuộn đến footer và mở **Quy tắc cộng đồng** tại `/quy-tac-cong-dong` và **Kiểm duyệt và khiếu nại** tại `/chinh-sach-kiem-duyet`.
2. Mở Admin với tài khoản `superadmin`. Vào **Email cập nhật → Email khóa tài khoản**, chọn một lý do, sửa nội dung và chọn **Xem trước**. Sau khi lưu, tải lại trang để kiểm tra mẫu tương ứng.
3. Mở **Tài khoản → Kiểm duyệt** bằng tài khoản có quyết định gỡ bài hoặc bình luận. Đối chiếu mã quyết định với email và kiểm tra nút khiếu nại ở hồ sơ đủ điều kiện.

## Phụ thuộc

Admin gọi API mẫu email mới từ Backend. Triển khai Backend và migration trước khi đưa giao diện Admin lên môi trường dùng chung.
