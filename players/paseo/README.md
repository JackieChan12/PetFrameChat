# PetFrameChat cho Paseo

Plugin phía giao diện cho Paseo MF trên Windows. Bản thử dựa trên mã của Paseo MF 0.20.2. Nhân vật bám mép trên của ô soạn tin, riêng cho từng khung chat.

## Cài trên máy đang chạy Paseo

1. Tải toàn bộ repo và giải nén nếu cần. Mở thư mục `players/paseo`. Nếu dùng ZIP plugin phát hành riêng, thư mục tương ứng là `PetFrameChat-Paseo`.
2. Trong Paseo mở Settings → Plugins. Chọn máy chủ cục bộ của máy này, bật hỗ trợ plugin nếu đang tắt rồi chọn Install from source.
3. Dán đường dẫn đầy đủ của thư mục chứa trực tiếp `paseo-plugin.json`. Chọn Install plugin và bật PetFrameChat. Với máy chủ từ xa, đường dẫn thư mục phải tồn tại trên máy chủ đó.
4. Mở một khung trò chuyện có ô soạn tin. Khi cập nhật, nạp lại plugin bằng thao tác tải lại hoặc tắt rồi bật trong Plugins.

## Điều khiển

- Gõ để tích lực. Sau khoảng một giây ngừng gõ, nhân vật trở lại trạng thái chờ.
- Enter hoặc nút Send/Gửi kích hoạt chiêu. Shift + Enter xuống dòng. Đây là hiệu ứng theo thao tác, không xác nhận tin đã gửi thành công. Nút gửi chỉ được nhận biết nếu Paseo có nhãn tương thích.
- Bấm nhân vật hoặc giữ rồi thả để thử chiêu. Chuột phải đổi giữa hai nhân vật tích hợp. Shift + bấm đổi bên và Alt + bấm đổi cỡ. Lựa chọn áp dụng cho các khung đang mở và đặt lại khi tải lại plugin.
- Plugin không gửi tin, không đọc nội dung ô nhập, không kết nối mạng và không cài chương trình chạy nền. Không nhận ZIP nhân vật bên ngoài.
- Khi ở chế độ toàn màn hình hoặc ô nhập quá sát mép trên, nhân vật ẩn để không che phần gõ. Trình khách cần có giao diện web với data-testid="message-input-root". Bản này chưa được xác nhận trên ứng dụng Paseo đang chạy.

## Tắt và gỡ

Vào Settings → Plugins, tắt PetFrameChat hoặc chọn gỡ plugin. Sau khi gỡ có thể xóa thư mục. Giữ nguyên thư mục khi đang sử dụng.

## Mã nguồn

index.client.ts là điểm vào. Các tệp trong client dùng dữ liệu V5 đóng gói sẵn. Không cần chạy npm install. Chỉ khi muốn xây lại tài nguyên từ kho PixelStudio V5 mới cần Node.js và chạy `node players/paseo/prepare.mjs` từ thư mục gốc repo. Script ghi lại `client/sprites.ts` từ hai nhân vật có sẵn. Xem [hướng dẫn chung](../../HUONG-DAN-PETFRAMECHAT.md).
