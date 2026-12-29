# PetFrameChat · PixelStudio V5

## Bắt đầu tại đây

**[Hướng dẫn cho người dùng và AI](HUONG-DAN-PETFRAMECHAT.md)** · [Danh sách trình hiển thị theo ứng dụng](players/README.md)

| Mục tiêu | Thư mục hoặc tệp cần mở |
| --- | --- |
| Tạo nhân vật và chuyển động | [PixelStudio V5](PixelStudio.md) ở thư mục gốc |
| Hiển thị trên Paseo MF | [players/paseo](players/paseo/) · plugin cài từ thư mục nguồn |
| Cập nhật mod Antigravity | [players/antigravity](players/antigravity/) · cần mod tương thích có sẵn |

ZIP của repo chứa mã nguồn. Phiên bản hiện tại chưa có chức năng nhập ZIP nhân vật dùng chung cho mọi ứng dụng.

## Xem thử trên Windows

Tải hoặc clone toàn bộ repo rồi mở **preview.html** bằng Chrome hoặc Edge. Bản xem thử có sẵn engine, chạy trực tiếp mà không cần máy chủ hay Node.js. Xem [hướng dẫn tạo nhân vật](PixelStudio.md) để chuẩn bị sprite.

- Gõ vài chữ trong khung thử rồi nhấn Enter, bấm Gửi hoặc chạm vào nhân vật. Khung thử không gửi tin nhắn ra ngoài.
- Để xem chậm, chọn 0,25× hoặc 0,5×. Tạm dừng rồi dùng ← → hoặc kéo thanh thời gian. Giữ chiêu lặp đoạn tích năng lượng.
- Chọn nhân vật ở góc dưới phải. Với gói cũ chỉ có WebP, màn hình lớn xem từng tư thế. Khung thử bên dưới chạy hiệu ứng tương tác. Tua chính xác từng khung áp dụng cho nhân vật có atlas.

## Cài vào mod nếu muốn

Đóng Antigravity trước khi thay đổi. Dùng Node.js trên Windows x64 và chạy **npm install** trong thư mục gốc của repo trước lần cài đầu tiên. Chạy **Cai-V5.cmd** để tạo và chép bản engine gọn vào mod đã tồn tại tại %USERPROFILE%\.gemini\pokemon-pixel-mod và thư mục pokemon-antigravity-mod bên cạnh thư mục PixelStudio nếu có. Mỗi thư mục phải có engine\pokemon-overlay.js. Mở lại Antigravity để nhận thay đổi.

Engine gọn có nhân vật đang chọn, Moo và ba nhân vật mặc định. Bản đầy đủ trong preview giữ các gói cũ. Tài nguyên dùng ở khung chat đã nằm trong engine. Khi cài lần đầu, bản cũ được lưu vào engine\pokemon-overlay.pre-v5.js. Chạy **Khoi-phuc.cmd** để khôi phục bản đó rồi mở lại Antigravity. Các tệp ảnh nguồn của mod trên máy được giữ nguyên.

## Biên dịch lại

Mở PowerShell ngay trong thư mục chứa preview.html. Chạy **npm install** để cài sharp. Đã thử bằng Node.js 24 trên Windows x64. Dùng **npm test** để chạy toàn bộ kiểm thử, **npm run portable** để xuất PixelStudio-V5.html và **npm run stage** để tạo bản mod trong thư mục live-mod.

```
node make.mjs ash_greninja.json ash_greninja.png
node install-mod.mjs --stage
node portable.mjs
node --check engine/pokemon-overlay.js
node test-studio.mjs
node test-ashgreninja.mjs
node test.mjs
node test-ash.mjs
node test-mega.mjs
```

Nếu chỉ sửa trình phát, chạy node build.mjs rồi tạo lại bản gọn và HTML. Tham số --stage chỉ ghi vào live-mod trong dự án. Bản nguồn V4 không nằm trong các đường dẫn ghi của trình biên dịch.
