# Bản mẫu giao diện web

Bản bấm thử để duyệt thiết kế trước khi xây (gate G-26). Dữ liệu giả, không nối với `qbd_core`,
không lưu gì; tải lại trang là về ban đầu.

Viết bằng React, TypeScript và Mantine, build bằng Vite. Cần Node.

Trong thư mục này: `npm ci`, `npm run build`, rồi
`python -m http.server 8770 --bind 127.0.0.1 --directory dist` và vào `http://127.0.0.1:8770`.

Kiểm tra: `python -m pytest tools/qbd-ui-mockup -q` và `npm run build` (có kiểm kiểu).
Người thử ghi ý kiến vào `duyet.md`.
