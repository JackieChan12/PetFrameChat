# PixelStudio V5 • Biên dịch nhân vật

Dùng một tệp PNG có các tư thế cùng tỉ lệ, cùng hướng nhìn sang phải, cách nhau rõ. Đặt grid theo số cột và hàng khi ô không vuông. Nếu không khai báo grid, trình biên dịch ước lượng qua tỉ lệ ảnh. Với nhân vật có chi tiết xanh lá, dùng PNG trong suốt và preserveGreen bằng true.

| Bố cục | Tư thế từ trái sang phải, từ trên xuống |
| --- | --- |
| 3×1 | Đứng, tích lực, phóng |
| 4×1 | Đứng, nâng tay, tích lực, phóng |
| 3×2 | Đứng, mở tay, kết ấn, tích lực, lấy đà, phóng |
| 4×2 | Đứng A, đứng B, nâng tay, tích lực, lấy đà, phóng, vung theo đà, thu thế |

Sao chép moo.json sang tên mới, đặt id và name riêng. id bắt đầu bằng chữ thường ASCII, tối đa 25 ký tự chữ thường, số và dấu gạch dưới. Dùng effect là beam hoặc projectile. Chạy node make.mjs ten.json ten.png. Nếu không truyền ảnh, make.mjs dùng dịch vụ tạo ảnh local có sẵn ở cổng 7860 với bố cục 3×2. Tên trùng một nhân vật tự tạo sẽ biên dịch lại dữ liệu của nhân vật đó.

## Điểm bám và chuyển động

- animator.mjs chuẩn hóa ô 160×128, gốc bàn chân (76,122). motion.mjs xử lý khớp, nhịp thở, chuyển trọng tâm và quán tính. Chỉ số khung trong mã bắt đầu từ 0.
- grips là mảng tùy chọn theo thứ tự ô gốc. Một mục [dx,dy] đo từ gốc bàn chân, y âm hướng lên. Dùng null cho khớp tự dò. Tọa độ khớp được tính sau khi biến đổi và lưu tại atlasMeta.handTrack.
- rearArm là tùy chọn cho tư thế lấy đà riêng. outline là đa giác tách cánh tay. shoulder, elbow, hand là các điểm xoay cùng hệ tọa độ. angles chứa 8 cặp góc tuyệt đối tính bằng radian so với tư thế gốc của cánh tay và cẳng tay cho khung 60–67. Không dùng lại thông số của nhân vật khác khi hình dáng khác.
- timeline.mjs dùng chung cho WebP, preview và mod. Pha phóng từ 60 đến hết 95 kéo dài 850 ms. Khung 71 nhả đạn sau 242 ms. Từ trạng thái đứng có thêm 230 ms chuẩn bị. Bản xem chậm trải phần phóng trên 80 bước cuối của 192 bước.
- Atlas có 96 ô. WebP đứng và tích lực lặp 24 khung mỗi tệp. WebP phóng chạy một lần qua 36 khung, gồm cả thu thế. Đạn bay, va chạm và tia sáng được trình phát vẽ riêng. Gói projectile có thêm fx.webp gồm 48 ô. Các gói cũ giữ định dạng riêng.
- Muốn thay lựa chọn ban đầu, sửa mod.setTheme trong preview.html rồi chạy node portable.mjs. Xem README.md để thử, cài hoặc khôi phục.

