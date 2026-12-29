# PetFrameChat · Hướng dẫn cho người dùng và AI

**PixelStudio tạo chuyển động. Trình hiển thị của từng ứng dụng quyết định nhân vật đứng ở đâu và phản ứng khi nào.** Repo này chứa cả hai phần. Nếu bạn chỉ cần nhân vật trên ô chat Paseo, hãy bắt đầu ở mục Paseo bên dưới.

## Chọn đúng phần cần dùng

| Bạn muốn làm gì? | Mở ở đâu? | Kết quả |
| --- | --- | --- |
| Xem thử trước khi cài | [preview.html](preview.html) trên máy | Thử gõ, giữ chiêu và xem chậm trong trình duyệt |
| Làm nhân vật từ ảnh PNG | [PixelStudio.md](PixelStudio.md) và `make.mjs` | Tệp JSON, các ảnh WebP và bản cập nhật cho trình xem |
| Hiện nhân vật trên ô chat Paseo | [players/paseo](players/paseo/) | Plugin giao diện cho Paseo MF |
| Cập nhật mod Antigravity đang có | [players/antigravity](players/antigravity/) | Engine gọn cho mod đã cài |
| Thêm ứng dụng mới | [Quy ước thư mục players](players/README.md) | Một trình hiển thị riêng cho từng ứng dụng |

## 1. Tải về và xem thử

Tại [repo PetFrameChat](https://github.com/JackieChan12/PetFrameChat), chọn **Code → Download ZIP** rồi giải nén. Người dùng Git có thể chạy hai lệnh sau.

```powershell
git clone https://github.com/JackieChan12/PetFrameChat.git
cd PetFrameChat
```

Mở `preview.html` bằng Chrome hoặc Edge từ thư mục đã giải nén. Giữ thư mục `engine/` bên cạnh. Chọn nhân vật, gõ thử rồi nhấn Enter. Khung thử không gửi tin ra ngoài. Chỉ xem thử thì không cần Node.js.

**Phân biệt các gói ZIP.** ZIP tải từ GitHub chứa cả dự án. ZIP plugin Paseo phát hành riêng chứa mã plugin. Cả hai đều khác với một gói dữ liệu cho một nhân vật. Phiên bản này chưa có chức năng xuất rồi nhập ZIP nhân vật dùng chung giữa các ứng dụng.

## 2. Hiện nhân vật trong Paseo

1. Mở **Settings → Plugins → Install from source** trong Paseo. Chọn đúng máy chủ cục bộ nếu có nhiều máy chủ.
2. Dán đường dẫn tuyệt đối đến thư mục **`players/paseo`** vừa giải nén. Khi mở thư mục này phải nhìn thấy trực tiếp `paseo-plugin.json` và `index.client.ts`. Nếu dùng bản ZIP plugin riêng thì chọn thư mục `PetFrameChat-Paseo`.
3. Chọn **Install plugin**, bật **PetFrameChat** và mở một cuộc trò chuyện. Nhân vật sẽ bám vào mép trên của ô soạn tin khi có đủ khoảng trống.
4. Để thử mà không gửi tin thật, bấm vào nhân vật hoặc giữ chuột rồi thả. Để tắt, vào **Settings → Plugins** và tắt hoặc gỡ PetFrameChat.

| Thao tác | Phản ứng dự kiến |
| --- | --- |
| Gõ trong ô chat | Tích lực, trở lại trạng thái chờ sau khi ngừng gõ khoảng một giây |
| Enter hoặc bấm nút gửi có nhãn tương thích | Tung chiêu. Paseo vẫn xử lý gửi tin như bình thường |
| Shift + Enter | Plugin không kích hoạt chiêu |
| Chuột phải vào nhân vật | Đổi giữa hai nhân vật có sẵn |
| Shift + bấm hoặc Alt + bấm | Đổi bên hoặc đổi kích thước cho các khung đang mở |

Plugin dựa trên Paseo MF 0.20.2, khai báo hỗ trợ từ 0.20.2 đến trước 0.21.0. Bản thử đã được kiểm tra trên giao diện mô phỏng, chưa xác nhận trực tiếp trong Paseo. Hiệu ứng phản ứng với thao tác, không xác nhận tin đã gửi thành công. Plugin không đọc nội dung tin nhắn hay tự gửi tin.

Nếu chưa thấy nhân vật, kiểm tra plugin có bật trên đúng máy chủ không, mở ô chat thường và chừa khoảng trống phía trên. Nếu dùng máy chủ từ xa, thư mục cài đặt cần tồn tại trên máy chủ đó. Xem [hướng dẫn Paseo](players/paseo/README.md).

## 3. Tạo nhân vật bằng PixelStudio

Ví dụ dưới đây dùng ảnh bạn đã chuẩn bị. Mở PowerShell tại thư mục có `package.json` và `make.mjs`. Dự án đã được thử với Node.js 24 trên Windows x64.

1. Chạy `npm install` một lần để cài thư viện xử lý ảnh.
2. Tạo ảnh `robot_xanh.png` gồm ba ô bằng nhau theo hàng ngang, lần lượt là đứng, tích lực và phóng. Đặt các tư thế cùng tỉ lệ, cùng hướng và không chạm nhau.
3. Sao chép `moo.json` thành `robot_xanh.json`. Giữ các thông số màu. Đặt `"id": "robot_xanh"`, `"name": "Robot Xanh"`, `"grid": [3, 1]` và `"effect": "beam"`. Dùng ID mới để tránh ghi đè nhân vật có sẵn.
4. Chạy lệnh sau rồi mở lại `preview.html` và chọn nhân vật mới.

```powershell
node make.mjs robot_xanh.json robot_xanh.png
```

Tìm kết quả trong `characters/robot_xanh.json` và `assets/robot_xanh/`. Ba tệp `idle.webp`, `charge.webp`, `cast.webp` biểu diễn ba trạng thái. `atlas.webp` chứa nhiều khung hình trên một ảnh. Một số hiệu ứng, chẳng hạn `projectile`, có thêm `fx.webp`. Lệnh tạo nhân vật cũng biên dịch lại `engine/pokemon-overlay.js`.

**Vì sao nhân vật mới có trong preview nhưng chưa có trong Paseo?** Plugin hiện dùng hai nhân vật đóng gói sẵn. `players/paseo/prepare.mjs` lấy dữ liệu của `ash_greninja` và `moo` theo tên cố định. Muốn thêm ID khác phải cập nhật mã đóng gói, chọn nhân vật và trình vẽ tương ứng. Chỉ chạy lại lệnh đóng gói sẽ không tự thêm ID mới.

## 4. Cập nhật Antigravity

Phần này dành cho máy đã cài mod tương thích. Sau khi chạy `npm install`, dùng `npm run stage` để tạo bản thử trong `live-mod/`. Lệnh này không ghi vào mod đang dùng. Muốn cài thật, đóng Antigravity, kiểm tra thư mục đích rồi làm theo [hướng dẫn cài và khôi phục](players/antigravity/README.md). Không chạy lệnh cài Antigravity để cài plugin Paseo.

## 5. Bàn giao cho người phát triển hoặc AI

| Cần sửa | Đọc trước | Kiểm tra sau khi sửa |
| --- | --- | --- |
| Tách tư thế, khớp, độ mượt | `animator.mjs`, `motion.mjs`, `timeline.mjs` | Xem chậm điểm chuyển giữa chờ, tích lực, phóng và thu thế |
| Hình ảnh và hiệu ứng | `vfx.mjs`, `effects.js`, `assets/`, `characters/` | Kiểm tra điểm bám ở tay và thời điểm nhả đạn |
| Vị trí, thao tác, nhiều ô chat Paseo | `players/paseo/client/companion.ts` | Mở hai khung, đổi kích thước, tắt rồi bật lại plugin |
| Cách vẽ trong Paseo | `players/paseo/client/paint.ts`, `players/paseo/prepare.mjs` | Tạo lại dữ liệu nếu thay tài nguyên, thử cả hai nhân vật |
| Tích hợp Antigravity | `players/antigravity/install-mod.mjs`, `base.js` | Chạy bản thử trong `live-mod/` trước khi cài thật |

Chạy các lệnh phù hợp từ thư mục gốc. `npm test` kiểm tra PixelStudio và engine dùng chung. Cần kiểm tra riêng trên ứng dụng đích.

```powershell
npm test
npm run stage
node players/paseo/prepare.mjs
```

Lệnh cuối ghi lại `players/paseo/client/sprites.ts`. Sửa mã nguồn hoặc dữ liệu đầu vào thay vì sửa tay tệp được tạo tự động. Khi thêm ứng dụng, tạo `players/<ten-ung-dung>/` và cập nhật danh sách trong [players/README.md](players/README.md).

### Đoạn có thể gửi cho AI khác

> Hãy đọc HUONG-DAN-PETFRAMECHAT.md và README trong thư mục ứng dụng đích. Xác định yêu cầu liên quan đến tạo nhân vật, hiển thị hay cả hai. Với lỗi bám ô chat Paseo, bắt đầu ở players/paseo/client/companion.ts. Giữ tương thích với lệnh cũ. Nếu đề xuất nhập ZIP nhân vật, hãy mô tả định dạng dữ liệu và cách kiểm tra trước khi viết trình nhập. Báo rõ đã thử trên giao diện mô phỏng hay ứng dụng thật, các tệp đã đổi và cách khôi phục.
