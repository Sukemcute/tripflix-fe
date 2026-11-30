# Phân quyền module Admin

Nhánh `trang/phan-quyen-module-admin` · 2026-11-30

## Thay đổi

- Thêm cấu hình module theo vai trò và quyền bổ sung theo tài khoản trong Phân quyền & Nhân sự.
- Menu, nội dung Tổng quan và trang mở bằng URL dùng quyền hiệu lực do Core API trả về.

## Kiểm tra

- Playwright xác nhận cấp quyền cho cả vai trò, cấp riêng, cập nhật menu và thu hồi với phản hồi API mô phỏng.
- Trên stack local với PostgreSQL và Core API, đăng nhập Superadmin để mở hai hộp thoại và đăng nhập Kiểm duyệt viên để kiểm quyền hiệu lực.
- Bộ kiểm thử Admin đạt 111 bài.

## Cách kiểm lại

1. Vào **Phân quyền & Nhân sự → Vai trò** và mở **Chọn module cho Kiểm duyệt viên**.
2. Quay lại danh sách tài khoản và chọn **Module bổ sung** ở dòng Kiểm duyệt viên.
3. Đăng nhập tài khoản vừa cấu hình trong cửa sổ riêng để kiểm tra menu và truy cập trực tiếp bằng URL.

Triển khai Admin Portal sau khi Core API đã hỗ trợ API mới.
