/**
 * ============================================================
 *  🎄 CHRISTMAS CHAIN — TOÀN BỘ NỘI DUNG CỦA TRANG Ở ĐÂY
 * ============================================================
 *  Chỉ cần sửa file này là đủ: tên, lời chúc, kỷ niệm, link, nhạc, ảnh.
 *  - Muốn đổi xưng hô "mình/bạn" sang "anh/em": tìm & thay trong file này.
 *  - Ảnh: bỏ file vào public/images rồi ghi đường dẫn "/images/ten-file.jpg".
 *    Thiếu ảnh cũng không sao, trang tự dùng placeholder.
 *  - Nhạc: bỏ file vào public/audio rồi sửa music.src.
 *    Thiếu nhạc thì trang tự phát giai điệu hộp nhạc nhẹ nhàng.
 * ============================================================
 */

export interface Memory {
  title: string
  date: string // hiển thị nguyên văn, ví dụ "12/03/2026"
  description?: string
  image?: string // "/images/memory-1.jpg" (tuỳ chọn)
  emoji?: string // dùng làm placeholder khi không có ảnh
}

export interface ContactLink {
  label: string
  url: string
}

export const content = {
  // ---------- Thông tin chính ----------
  recipientName: 'Dương Chang',
  senderName: 'Vũ Bảo',
  /** Giờ địa phương của người xem. Đếm ngược tới mốc này. */
  targetDate: '2026-12-25T00:00:00',

  // ---------- SEO / ảnh xem trước khi gửi link qua Zalo/Messenger ----------
  meta: {
    title: '🎄 Có một món quà Giáng sinh đang chờ bạn',
    description: 'Một món quà nhỏ dành riêng cho bạn mùa Giáng sinh này. Bấm vào để mở nhé ✨',
    /** Điền domain sau khi deploy (vd "https://noel-cua-minh.vercel.app") để ảnh OG hiện chuẩn trên Facebook/Zalo. */
    siteUrl: '',
    ogImage: '/og-image.jpg',
  },

  // ---------- Nhạc nền ----------
  music: {
    src: '/audio/christmas.mp3',
    volume: 0.45,
    /** Khi không có file nhạc, phát giai điệu hộp nhạc "Silent Night" tự tổng hợp. */
    fallbackMusicBox: true,
  },

  // ---------- Cổng mở đầu ----------
  gate: {
    line: 'Có một món quà đang chờ',
    hint: 'Bật âm thanh lên một chút nhé 🔊',
    button: 'Mở món quà',
  },

  // ---------- Hero ----------
  hero: {
    eyebrow: 'Giáng sinh 2026 • Gửi riêng cho bạn',
    brand: 'Giáng sinh 2026',
    loveBadge: '25/12 • Ấm áp',
    greeting: 'Giáng sinh an lành,',
    chainBadge: 'Món quà dành riêng cho bạn • 25/12/2026',
    countdownLabel: 'Còn lại tới đêm Giáng sinh',
    christmasToday: 'Hôm nay là Giáng sinh! 🎄',
    scrollHint: 'Cuộn xuống để mở quà',
  },

  // ---------- Cây thông tương tác (6–8 lời chúc) ----------
  treeSection: {
    badge: 'Cây thông điều ước',
    title: 'Cây thông của bạn',
    subtitle: 'Mỗi quả châu giữ một lời chúc. Chạm vào để mở nhé.',
    unlockedText: 'Tất cả lời chúc đã được mở. Phần tiếp theo đã sẵn sàng rồi ✨',
    lockedText: 'Mở hết các quả châu để mở khoá phần tiếp theo nhé',
  },
  wishes: [
    'Cảm ơn bạn vì đã xuất hiện trong năm nay của mình.',
    'Chúc bạn một mùa đông luôn ấm, dù ngoài kia có lạnh thế nào.',
    'Mong mọi điều bạn ước, Noel này đều gửi tới.',
    'Nụ cười của bạn là thứ sáng nhất trên cây thông này.',
    'Mình không giỏi nói, nên mình làm hẳn một trang web.',
    'Nếu được chọn, mình muốn ở cạnh bạn đêm Noel.',
    'Chúc bạn ăn nhiều bánh mà không lo tăng cân. Còn nếu có tăng, thì cũng vẫn rất đáng yêu.',
    'Năm sau, mình mong được cùng bạn trang trí một cây thông thật.',
  ],

  // ---------- Dòng thời gian kỷ niệm ----------
  timeline: {
    badge: 'Ký ức của tụi mình',
    title: 'Chuyện tụi mình',
    subtitle: 'Từng khoảnh khắc nhỏ mà mình luôn giữ kỹ trong lòng',
  },
  memories: [
    {
      title: 'Lần đầu nói chuyện',
      date: '12/03/2026',
      description: 'Một tin nhắn rất bình thường, nhưng mình đã đọc lại mấy lần.',
      image: '/images/memory-1.jpg',
      emoji: '💬',
    },
    {
      title: 'Ly cà phê đầu tiên',
      date: '04/05/2026',
      description: 'Bạn gọi trà đào, mình nhớ luôn tới bây giờ.',
      image: '/images/memory-2.jpg',
      emoji: '☕',
    },
    {
      title: 'Đi dạo dưới mưa',
      date: '21/08/2026',
      description: 'Quên mang ô, nhưng hôm đó lại là ngày vui nhất tháng.',
      image: '/images/memory-3.jpg',
      emoji: '🌧️',
    },
    {
      title: 'Hôm nay — Giáng sinh',
      date: '25/12/2026',
      description: 'Điều ngọt ngào đang chờ bạn xác nhận…',
      emoji: '🎁',
    },
  ] as Memory[],

  // ---------- Thẻ kỷ niệm ----------
  nft: {
    badge: 'Thẻ kỷ niệm đặc biệt • Duy nhất 1 bản',
    name: 'Kỷ niệm Giáng sinh 2026',
    image: '/images/nft.jpg', // thiếu ảnh -> hình minh hoạ tự vẽ
    artTitle: 'Mùa đông 2026',
    artSub: 'Duy nhất 1 bản • Dành riêng cho bạn',
    rarity: 'Phiên bản giới hạn',
    vibe: 'Ấm áp',
    season: 'Mùa đông 2026',
    claimButton: 'Nhận thẻ kỷ niệm',
    mintingText: 'Đang lưu giữ…',
    mintedText: 'Đã nhận thành công',
    ownedBadge: 'Đã sở hữu ✓',
  },

  // ---------- Điều ước Giáng sinh ----------
  wish: {
    badge: 'Gửi điều ước lên trời đêm',
    title: 'Điều ước Giáng sinh',
    subtitle: 'Viết một điều ước, mình sẽ gửi nó lên trời đêm.',
    placeholder: 'Mình ước…',
    button: 'Gửi lên trời ✨',
  },

  // ---------- Lời nhắn cuối ----------
  finale: {
    badge: 'Lời nhắn cuối cùng',
    question: 'Noel này, mình đi dạo với bạn nhé?',
    yesButton: 'Đồng ý 💖',
    thinkButton: 'Không muốn 🎄',
    yesMessage: 'Cảm ơn bạn nhiều lắm! Mình sẽ chuẩn bị thật chu đáo. Hẹn bạn đêm Noel nhé 💖',
    thinkMessage: 'Không sao, mình đợi bạn. Chúc bạn Giáng sinh thật ấm áp 🎄',
    contactButton: 'Nhắn cho mình',
  },

  /** Nút "Nhắn cho mình" mở link đầu tiên. Các link sau hiện nhỏ bên dưới. */
  contacts: [
    { label: 'Zalo', url: 'https://zalo.me/0900000000' },
    { label: 'Messenger', url: 'https://m.me/your.username' },
  ] as ContactLink[],

  footer: 'Làm với thật nhiều ❤ bởi',
}

export type Content = typeof content
