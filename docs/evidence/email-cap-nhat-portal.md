# Email cập nhật trên Admin Portal

- Nhánh `trang/email-cap-nhat-review` · 30/11/2026
- Phạm vi gồm Admin Portal, trang tài khoản Web và client sinh từ OpenAPI.
- Chủ module theo RULES.md gồm Thành cho Admin và Web. Yêu cầu triển khai do người dùng xác nhận trong chat.

## Kiểm thử

- `pnpm turbo run lint typecheck test --filter=@tripflix/admin --filter=@tripflix/web --filter=@tripflix/api-client --filter=@tripflix/app-core --filter=@tripflix/i18n` hoàn thành 15 tác vụ.
- Playwright kiểm tra đăng ký và hủy đăng ký, màu mẫu, soạn Markdown, chọn tệp, dùng thanh biểu tượng và cả hai cách chèn ảnh. Ảnh thử tải được trong bản xem trước. Mailpit nhận thư gửi thử và thư phát hành cho đúng tài khoản mẫu.
- Playwright kiểm tra viền khung, đường kẻ bảng và viền bộ lọc trên trang Hành vi người dùng.

## Cách kiểm lại

1. Đăng nhập Admin Portal bằng tài khoản superadmin và mở **Hệ thống → Email cập nhật**.
2. Soạn mẫu, xem trước, lưu nháp, gửi thử và kiểm tra Mailpit. Với **Mẫu Markdown**, thử dán hoặc chọn tệp `.md`. Trong phần định dạng, thử chèn ảnh từ máy và từ URL.
3. Đăng ký nhận tin bằng tài khoản mẫu đã xác thực ở **Tài khoản → Email cập nhật**, rồi xác nhận **Phát hành** trong portal.

## Bản nháp, lịch sử và điều hướng Admin

- Tab Bản nháp liệt kê phiên bản đã lưu và chưa phát hành. Mở bản nháp để soạn tiếp. Phát hành thành công cập nhật tab và lịch sử. Gửi thử, hủy và phát hành lỗi đều giữ bản nháp.
- Nút Xem email mở bản xem lịch sử. Slide điều hướng desktop có mũi tên thu gọn, ghi nhớ trạng thái, chân sidebar gọn một hàng khi mở. Tab đang chọn và các bộ lọc OCR có màu theo trạng thái.
- Playwright kiểm tra bản nháp và lịch sử, giữ bản nháp khi gửi thử hoặc gặp lỗi, màu OCR, cuộn giao diện hẹp, thao tác bằng bàn phím, chiều rộng sidebar và mở đóng trên mobile.
