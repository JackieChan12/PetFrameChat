# PetFrameChat cho Antigravity

Thư mục này chứa trình cài engine cho **mod Antigravity đã tồn tại**. Tải toàn bộ repo vì trình cài dùng mã và dữ liệu PixelStudio ở cấp trên. Tệp `install-mod.mjs` ở thư mục gốc chuyển tiếp sang trình cài trong thư mục này để giữ tương thích với các lệnh cũ.

## Tạo bản thử

Mở PowerShell tại thư mục gốc, cài Node.js nếu chưa có rồi chạy các lệnh sau.

```powershell
npm install
npm run stage
```

Kết quả nằm ở `live-mod/engine/pokemon-overlay.js` và `live-mod/assets/`. Muốn thử riêng một nhân vật đã biên dịch, thay ID trong `node players/antigravity/install-mod.mjs ash_greninja --stage`.

## Cài và khôi phục trên Windows

1. Đóng Antigravity. Kiểm tra hai vị trí bên dưới. Trình cài cập nhật **tất cả** vị trí có sẵn tệp `engine/pokemon-overlay.js`.
   - `%USERPROFILE%\.gemini\pokemon-pixel-mod`
   - Thư mục `pokemon-antigravity-mod` nằm cạnh thư mục repo.
2. Mở `Cai-V5.cmd` ở thư mục gốc để cài với nhân vật mặc định. Nếu thấy `No mod directory found`, máy chưa có mod ở vị trí được hỗ trợ. Có thể dùng chế độ tạo bản thử ở trên.
3. Mở lại Antigravity và kiểm tra ô chat. Lần cài đầu, trình cài lưu bản engine trước đó tại `engine/pokemon-overlay.pre-v5.js` trong mỗi mod.
4. Để quay về bản sao lưu đầu tiên, đóng Antigravity, chạy `Khoi-phuc.cmd` ở thư mục gốc rồi mở lại ứng dụng.

[Xem hướng dẫn chung](../../HUONG-DAN-PETFRAMECHAT.md)
