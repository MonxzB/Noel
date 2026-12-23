# 🎄 Website Chúc Mừng Giáng Sinh (3 Cảnh)

Trải nghiệm Giáng sinh lãng mạn gồm 3 cảnh nối tiếp nhau với hiệu ứng crossfade mượt:
1. **Cổng mở đầu (`Connect Heart`)**: bật nhạc nền (tự phát hộp nhạc *Silent Night* nếu chưa có file mp3).
2. **Cảnh 1 — Cây thông & Thiệp 3D**: dải sáng xoắn ốc thắp sáng cây thông từ gốc lên ngọn, sao 8 cánh, 8 hộp quà nảy lên, chữ viết tay neon vàng *"Merry Christmas"*, camera zoom vào thiệp đỏ và lật mở 3D kèm thư viết tay kiểu typewriter.
3. **Cảnh 2 — Tường Polaroid**: vòng lá thông cố định trên cùng, masonry 2 cột gồm ảnh Polaroid (băng keo / kẹp gỗ) và dải Photobooth dọc 3–4 khung, hiện dần & parallax nhẹ khi cuộn.
4. **Cảnh 3 — Thiên hà ảnh + chữ (3D) & Finale**: không gian 3D với thẻ ảnh & lời chúc tiếng Việt bay về phía người xem, kéo để lái góc nhìn, chạm ảnh để phóng to viền neon trắng-hồng; mở overlay lời hẹn Noel kèm pháo hoa trái tim.

## Chạy thử trên máy

```bash
npm install
npm run dev
```

*(Nếu PowerShell chặn script, chạy `npm.cmd run dev` hoặc `npm.cmd run build`.)*

## 1. Sửa nội dung (`src/content.ts`)

Mọi câu chữ, tên người nhận/người gửi, nội dung thư, danh sách ảnh, câu chúc 3D, nhạc nền và link Zalo/Messenger đều tập trung tại [`src/content.ts`](src/content.ts):
- `recipientName` & `senderName`: tên hai bạn
- `scene1`: nội dung thư trong thiệp 3D
- `scene2.items`: danh sách Polaroid & dải Photobooth
- `scene3.phrases`: các dòng chữ bay trong thiên hà 3D
- `finale` & `contacts`: lời hẹn cuối và link Zalo/Messenger thật của bạn

## 2. Thay ảnh & assets

- **Ảnh kỷ niệm (`public/photos/`)**: đặt ảnh định dạng `.webp` (nên ≤ 200KB/ảnh) theo tên `photo-01.webp` → `photo-08.webp` (hoặc đổi đường dẫn trong `src/content.ts`). Thiếu ảnh sẽ tự dùng minh hoạ Giáng sinh thay thế.
- **Assets trang trí (`public/assets/`)**:
  - `tree.png`: ảnh cây thông thật nền trong suốt (nếu chưa có sẽ tự dùng cây thông phủ tuyết SVG)
  - `star.svg`, `corner-branch.svg`, `reindeer.svg`, `garland-top.svg`, `gift-red.svg`, `gift-gold.svg`, `gift-white.svg`: có thể thay bằng file PNG/SVG riêng cùng tên hoặc cập nhật trong `content.assets`
- **Nhạc nền (`public/audio/`)**: bỏ file nhạc vào `public/audio/christmas.mp3`.

## 3. Build & Deploy

```bash
npm run build
```

Deploy thư mục `dist/` lên **Vercel** hoặc kéo thả vào [app.netlify.com/drop](https://app.netlify.com/drop).

## 4. Nhận thông báo qua Telegram Bot (trên Vercel)

Khi người nhận bấm **"Đồng ý ☕"**, web gọi `POST /api/notify` (`api/notify.ts`) để gửi tin nhắn về **Telegram Bot** (miễn phí 100%, không cần Gmail/App Password).

1. Nhắn `/newbot` cho **@BotFather** trên Telegram để tạo bot và lấy `TELEGRAM_BOT_TOKEN`.
2. Mở bot vừa tạo và bấm **Start** (hoặc gửi 1 tin nhắn bất kỳ), rồi mở:
   `https://api.telegram.org/bot<TOKEN>/getUpdates` để lấy `message.chat.id` làm `TELEGRAM_CHAT_ID`.
3. Trên **Vercel → Project Settings → Environment Variables**, xoá các biến Gmail cũ (`GMAIL_USER`, `GMAIL_APP_PASSWORD`, `NOTIFY_EMAIL`) và thêm:
   - `TELEGRAM_BOT_TOKEN`: token từ @BotFather
   - `TELEGRAM_CHAT_ID`: chat ID của bạn
4. **Redeploy** lại dự án trên Vercel để áp dụng biến môi trường.

*(Lưu ý: không đưa token vào code hay commit file `.env` lên GitHub. Xem mẫu tại [`.env.example`](.env.example).)*
