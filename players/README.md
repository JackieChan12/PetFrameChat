# Trình hiển thị theo ứng dụng

Chọn thư mục theo ứng dụng bạn sử dụng. Phần tạo nhân vật bằng PixelStudio nằm ở thư mục gốc của repo.

| Ứng dụng | Thư mục | Cách dùng |
| --- | --- | --- |
| Paseo MF | [paseo](paseo/) | Cài plugin từ thư mục có `paseo-plugin.json`. Đã kiểm tra trên giao diện mô phỏng |
| Antigravity | [antigravity](antigravity/) | Cập nhật mod tương thích đã có. Có chế độ tạo bản thử và khôi phục |

## Khi thêm ứng dụng mới

- Tạo một thư mục `players/<ten-ung-dung>/` với tên viết thường, dùng dấu gạch ngang giữa các từ.
- Đặt mã nối với ứng dụng, cấu hình và hướng dẫn cài, tắt, gỡ, kiểm tra trong cùng thư mục đó.
- Tái sử dụng dữ liệu trong `assets/`, `characters/` và thời gian chuyển động từ `timeline.mjs` khi phù hợp. Nếu cần nhúng dữ liệu để chạy độc lập, cung cấp lệnh tạo lại.
- Ghi rõ phiên bản ứng dụng đã thử và phân biệt kiểm thử mô phỏng với kiểm thử thực tế. Cập nhật bảng ở trên cùng [hướng dẫn chung](../HUONG-DAN-PETFRAMECHAT.md).

Chưa có trình hiển thị ChatGPT hoặc Codex trong thư mục này.
