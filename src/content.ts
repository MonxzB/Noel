/**
 * ============================================================
 *  🎄 GIÁNG SINH — TOÀN BỘ NỘI DUNG CỦA TRANG Ở ĐÂY
 * ============================================================
 *  Chỉ cần sửa file này là đủ: tên, ảnh, lời nhắn, link liên hệ, nhạc.
 *  - Ảnh: bản tối ưu trong public/photos/01.jpg … 12.jpg (bản gốc ở public/images/1.png … 12.png).
 *    Mọi nơi dùng ảnh (thiệp Cảnh 1, dây đèn Cảnh 2, thiên hà Cảnh 3) đều lấy từ `photos`.
 *  - Nhạc: bỏ file vào public/audio rồi sửa music.src.
 *    Thiếu nhạc thì trang tự phát giai điệu hộp nhạc nhẹ nhàng.
 * ============================================================
 */

export interface Memory {
  title: string
  date: string
  description?: string
  image?: string
  emoji?: string
}

export interface ContactLink {
  label: string
  url: string
}

export interface PhotoItem {
  src: string
  title: string
  caption: string
}

export type StickerTheme = 'sweet' | 'animals' | 'weather' | 'decor' | 'faces'

export interface StickerItem {
  src: string
  staticSrc: string
  theme: StickerTheme
  alt: string
  message?: string
}

export interface CalcStep {
  keys: string
  caption?: string
  holdMs?: number
}

export type CalcMode = 'default' | 'countdown' | 'glitch'

export const content = {
  // ---------- Thông tin chính ----------
  recipientName: 'Dương Chang',
  senderName: 'Vũ Bảo',
  targetDate: '2026-12-25T00:00:00',

  // ---------- SEO / ảnh xem trước khi gửi link qua Zalo/Messenger ----------
  meta: {
    title: '🎄 Có một món quà Giáng sinh đang chờ em',
    description: 'Một trang web nhỏ anh làm như lời chúc Giáng sinh gửi em. Bấm vào để mở nhé ✨',
    /** Điền domain sau khi deploy (vd "https://noel-cua-anh.vercel.app") để ảnh OG hiện chuẩn trên Facebook/Zalo. */
    siteUrl: '',
    ogImage: '/og-image.jpg',
  },

  // ---------- Nhạc nền ----------
  music: {
    /** Link hoặc ID video YouTube/YouTube Music (để trống '' nếu muốn phát file local bên dưới). */
    youtubeId: 's2eFSQUJ1-M',
    src: '/audio/christmas.mp3',
    volume: 0.22,
    fallbackMusicBox: false,
  },

  // ---------- Intro: Máy tính tự bấm ("Glass & Ice") ----------
  calc: {
    /** Chọn kịch bản chạy mở đầu: 'default' | 'countdown' | 'glitch' */
    mode: 'default' as CalcMode,
    skipLabel: 'Bỏ qua',
    calcScript: [
      {
        keys: '2026=',
        caption: 'Món quà Noel 2026 anh muốn dành tặng cho người quan trọng nhất đối với anh ạ!!!!❤️❤️❤️❤️',
        holdMs: 3400,
      },
    ] as CalcStep[],
    countdownScript: [
      { keys: '25−{{today}}=', caption: 'ngày nữa là Giáng sinh', holdMs: 1800 },
    ] as CalcStep[],
    glitchScript: [
      { keys: '2026÷0=', caption: 'Error', holdMs: 1500 },
    ] as CalcStep[],
  },

  // ---------- Cổng mở đầu ----------
  gate: {
    line: 'Có một món quà đang chờ',
    hint: 'Em nhấn zô để mở nhé ✨',
    button: 'Nhận quà 🎁',
  },

  // ---------- Assets trang trí (public/assets & public/images) ----------
  assets: {
    tree: '/images/cay_thong.png',
    star: '/assets/star.svg',
    cornerBranch: '/assets/corner-branch.svg',
    reindeer: '/assets/reindeer.svg',
    garlandTop: '/assets/garland-top.svg',
    gifts: ['/assets/gift-red.svg', '/assets/gift-gold.svg', '/assets/gift-white.svg'],
  },

  // ---------- Danh sách 12 ảnh dùng chung cho cả 3 cảnh (tỷ lệ 4:5, đã tối ưu <200KB/ảnh) ----------
  photos: [
    {
      src: '/photos/01.jpg',
      title: 'Một ly cà phê',
      caption: 'Cà phê hay trà sữa? Hôm nào em rảnh, anh mời nhé.',
    },
    {
      src: '/photos/02.jpg',
      title: 'Quán đèn vàng',
      caption: 'Quán này lên đèn Noel đẹp lắm, hôm nào ghé thử không em?',
    },
    {
      src: '/photos/03.jpg',
      title: 'Phố đêm Noel',
      caption: 'Tối Noel phố đông lắm, nhưng đi dạo một vòng cũng vui.',
    },
    {
      src: '/photos/04.jpg',
      title: 'Cây thông lớn',
      caption: 'Cây thông to nhất anh thấy năm nay, chụp ảnh ở đây được đó.',
    },
    {
      src: '/photos/05.jpg',
      title: 'Chia nhau bánh',
      caption: 'Bánh này nghe nói ngon, để anh thử trước rồi mách em.',
    },
    {
      src: '/photos/06.jpg',
      title: 'Món quà nhỏ',
      caption: 'Chỉ là món quà nhỏ thôi, mong em không chê.',
    },
    {
      src: '/photos/07.jpg',
      title: 'Tối se lạnh',
      caption: 'Trời se lạnh rồi, em nhớ giữ ấm nha.',
    },
    {
      src: '/photos/08.jpg',
      title: 'Ban công đêm',
      caption: 'Cuối năm rồi, hy vọng em có vài buổi tối thật thảnh thơi.',
    },
    {
      src: '/photos/09.jpg',
      title: 'Hộp bánh nhỏ',
      caption: 'Anh gói hơi vụng, em thông cảm nhé 😅',
    },
    {
      src: '/photos/10.jpg',
      title: 'Thiệp viết tay',
      caption: 'Anh nói không giỏi, nên viết ra cho chắc.',
    },
    {
      src: '/photos/11.jpg',
      title: 'Hiệu sách cuối năm',
      caption: 'Cuối năm ghé hiệu sách chọn một cuốn, em có gợi ý không?',
    },
    {
      src: '/photos/12.jpg',
      title: 'Dạo công viên',
      caption: 'Đi dạo công viên buổi tối cũng là một kế hoạch hay đó.',
    },
  ] as PhotoItem[],

  // ---------- Cảnh 1: Cây thông & Thiệp mở 3D ----------
  scene1: {
    scriptTop: 'Merry',
    scriptBottom: 'Christmas',
    cardCoverTop: 'WE WISH YOU A',
    cardCoverScript: 'Merry Christmas',
    cardLeftPhotos: ['/images/avt.jpg', '/images/avt2.jpg'] as [string, string],
    cardLeftCaptions: ['Merry', 'Christmas'] as [string, string],
    letterTitlePrefix: 'Gửi',
    letterParagraphs: [
      'Cảm ơn em vì thời gian qua đã trò chuyện và làm những ngày của anh vui hơn.',
      'Anh không giỏi nói lời hoa mỹ nên làm trang web nhỏ này như một lời chúc Giáng sinh.',
      'Mong em có một mùa Noel nhẹ nhàng, nhiều niềm vui và ấm áp bên gia đình và người thương nha ạ😊😍',
    ],
    letterSignOffPrefix: 'Merry Christmas! 🎄 —',
    cardTapCloseHint: 'Chạm vào thiệp để đóng lại',
    cardTapOpenHint: 'Chạm vào thiệp trên cây để đọc lại thư',
    nextAriaLabel: 'Sang dây đèn ảnh kỷ niệm',
  },

  // ---------- Cảnh 2: Dây đèn treo ảnh Polaroid (bản cũ, giữ lại) ----------
  scene2: {
    hint: 'Chạm vào từng tấm ảnh để đọc mặt sau • Vuốt nhẹ để tạo gió ✨',
    polaroidCaption: 'Merry Christmas',
    nextAriaLabel: 'Sang thiên hà ảnh 3D',
    interludes: [
      'Vài khung hình mùa Đông... anh muốn được ở bên em',
      'Trời cuối năm se lạnh rồi, mong em có vài buổi tối thật thảnh thơi ✨',
      'Cảm ơn em vì thời gian qua đã trò chuyện cùng anh 🎄',
    ],
  },

  // ---------- Cảnh 2 (mới): 6 Hộp Quà Tự Động Mở ----------
  scene2Timing: {
    introMs: 2000,
    shakeMs: 450,
    lidMs: 450,
    riseMs: 650,
    holdBaseMs: 1800,
    holdPerCharMs: 55,
    holdMinMs: 3500,
    holdMaxMs: 7500,
    giftHoldMs: 4500,
    returnMs: 450,
    gapMs: 350,
    outroMs: 4000,
  },

  scene2Boxes: {
    title: '6 món quà nhỏ gửi em',
    subtitle: 'Từng hộp sẽ tự mở, em cứ xem nhé 🎁',
    teaser: 'Còn một chút bất ngờ nữa phía sau ✨',
    allowSkip: true,
    skipLabel: 'Bỏ qua ›',
    continueLabel: 'Tiếp tục →',
    holdLabel: 'Đang giữ — chạm để tiếp tục',
    nextAriaLabel: 'Sang thiên hà sticker 3D',
    items: [
      {
        kind: 'wish' as const,
        label: 'Lời chúc nhỏ',
        text: 'Cảm ơn em vì thời gian qua đã trò chuyện và làm những ngày cuối năm của anh vui hơn nhiều.',
      },
      {
        kind: 'gift' as const,
        label: 'Một chút ấm áp',
        image: '/photos/01.jpg',
        text: 'Cà phê hay trà sữa? Hôm nào em rảnh, anh mời nhé ☕',
      },
      {
        kind: 'wish' as const,
        label: 'Mùa đông nhẹ nhàng',
        text: 'Trời se lạnh rồi, em nhớ mặc ấm và ngủ đủ giấc nha.',
      },
      {
        kind: 'gift' as const,
        label: 'Kỷ niệm nho nhỏ',
        image: '/ghibli/03.webp',
        text: 'Một tấm hình hoàng hôn anh thích nhất trong bộ tranh của em ✨',
      },
      {
        kind: 'wish' as const,
        label: 'Điều anh muốn nói',
        text: 'Anh không giỏi nói lời hoa mỹ, nên gói gọn vài điều chân thành vào từng hộp quà nhỏ này.',
      },
      {
        kind: 'wish' as const,
        label: 'Chúc em Giáng sinh',
        text: 'Mong em có một mùa Noel thật bình yên, nhiều niềm vui và luôn giữ nụ cười dễ thương đó 🎄',
      },
    ],
  },

  // ---------- Cảnh 3: Thiên hà sticker động + chữ + sự kiện bay ngang (3D) ----------
  stickers: [
    // --- weather (5) ---
    {
      src: '/stickers/26c4.webp',
      staticSrc: '/stickers/26c4.static.webp',
      theme: 'weather',
      alt: 'Người tuyết',
      message: 'Trời lạnh nhớ mặc ấm nha em',
    },
    {
      src: '/stickers/2603.webp',
      staticSrc: '/stickers/2603.static.webp',
      theme: 'weather',
      alt: 'Người tuyết dưới tuyết rơi',
      message: 'Tuyết rơi rồi, cẩn thận kẻo lạnh nha em',
    },
    {
      src: '/stickers/2744.webp',
      staticSrc: '/stickers/2744.static.webp',
      theme: 'weather',
      alt: 'Bông tuyết',
      message: 'Chúc em một mùa đông thật nhẹ nhàng',
    },
    {
      src: '/stickers/1f525.webp',
      staticSrc: '/stickers/1f525.static.webp',
      theme: 'weather',
      alt: 'Ngọn lửa ấm',
      message: 'Chút lửa ấm cho tối đông bớt lạnh nha',
    },
    {
      src: '/stickers/1f332.webp',
      staticSrc: '/stickers/1f332.static.webp',
      theme: 'weather',
      alt: 'Cây thông xanh',
    },

    // --- decor (9) ---
    {
      src: '/stickers/1f381.webp',
      staticSrc: '/stickers/1f381.static.webp',
      theme: 'decor',
      alt: 'Hộp quà',
      message: 'Quà nhỏ thôi, em đừng chê nha',
    },
    {
      src: '/stickers/2b50.webp',
      staticSrc: '/stickers/2b50.static.webp',
      theme: 'decor',
      alt: 'Ngôi sao',
      message: 'Chúc em mọi điều ước thành sự thật',
    },
    {
      src: '/stickers/1f514.webp',
      staticSrc: '/stickers/1f514.static.webp',
      theme: 'decor',
      alt: 'Chuông Giáng sinh',
      message: 'Ting ting! Giáng sinh an lành',
    },
    {
      src: '/stickers/1f9e6.webp',
      staticSrc: '/stickers/1f9e6.static.webp',
      theme: 'decor',
      alt: 'Tất Giáng sinh',
      message: 'Chúc em nhận được thật nhiều quà',
    },
    {
      src: '/stickers/1f389.webp',
      staticSrc: '/stickers/1f389.static.webp',
      theme: 'decor',
      alt: 'Pháo giấy lễ hội',
      message: 'Cuối năm rồi, chúc em nhiều niềm vui nha',
    },
    {
      src: '/stickers/1f31f.webp',
      staticSrc: '/stickers/1f31f.static.webp',
      theme: 'decor',
      alt: 'Sao lấp lánh',
    },
    {
      src: '/stickers/2728.webp',
      staticSrc: '/stickers/2728.static.webp',
      theme: 'decor',
      alt: 'Ánh sao nhỏ',
    },
    {
      src: '/stickers/1f3b6.webp',
      staticSrc: '/stickers/1f3b6.static.webp',
      theme: 'decor',
      alt: 'Nốt nhạc Noel',
    },
    {
      src: '/stickers/1f388.webp',
      staticSrc: '/stickers/1f388.static.webp',
      theme: 'decor',
      alt: 'Bóng bay đỏ',
    },

    // --- sweet (7) ---
    {
      src: '/stickers/1f36a.webp',
      staticSrc: '/stickers/1f36a.static.webp',
      theme: 'sweet',
      alt: 'Bánh quy',
      message: 'Bánh quy này giòn tan luôn',
    },
    {
      src: '/stickers/2615.webp',
      staticSrc: '/stickers/2615.static.webp',
      theme: 'sweet',
      alt: 'Ly cà phê nóng',
      message: 'Một ly cà phê cho buổi tối se lạnh',
    },
    {
      src: '/stickers/1f369.webp',
      staticSrc: '/stickers/1f369.static.webp',
      theme: 'sweet',
      alt: 'Bánh donut',
      message: 'Hôm nào ghé tiệm bánh ngọt thử không em?',
    },
    {
      src: '/stickers/1f9cb.webp',
      staticSrc: '/stickers/1f9cb.static.webp',
      theme: 'sweet',
      alt: 'Ly trà sữa',
      message: 'Cà phê hay trà sữa, em chọn đi anh mời',
    },
    {
      src: '/stickers/1f375.webp',
      staticSrc: '/stickers/1f375.static.webp',
      theme: 'sweet',
      alt: 'Tách trà ấm',
    },
    {
      src: '/stickers/1f353.webp',
      staticSrc: '/stickers/1f353.static.webp',
      theme: 'sweet',
      alt: 'Quả dâu tây',
    },
    {
      src: '/stickers/1f37f.webp',
      staticSrc: '/stickers/1f37f.static.webp',
      theme: 'sweet',
      alt: 'Bắp rang bơ',
    },

    // --- animals (5) ---
    {
      src: '/stickers/1f427.webp',
      staticSrc: '/stickers/1f427.static.webp',
      theme: 'animals',
      alt: 'Chim cánh cụt',
      message: 'Chú chim cánh cụt gửi em chút vui vẻ',
    },
    {
      src: '/stickers/1f98a.webp',
      staticSrc: '/stickers/1f98a.static.webp',
      theme: 'animals',
      alt: 'Chú cáo nhỏ',
      message: 'Cáo nhỏ cũng ra phố đón Noel nè',
    },
    {
      src: '/stickers/1f43c.webp',
      staticSrc: '/stickers/1f43c.static.webp',
      theme: 'animals',
      alt: 'Gấu trúc',
      message: 'Gấu trúc chúc em ngủ ngon mỗi tối nha',
    },
    {
      src: '/stickers/1f43f.webp',
      staticSrc: '/stickers/1f43f.static.webp',
      theme: 'animals',
      alt: 'Chú sóc nhỏ',
    },
    {
      src: '/stickers/1f989.webp',
      staticSrc: '/stickers/1f989.static.webp',
      theme: 'animals',
      alt: 'Cú mèo mùa đông',
    },

    // --- faces (5) ---
    {
      src: '/stickers/1f973.webp',
      staticSrc: '/stickers/1f973.static.webp',
      theme: 'faces',
      alt: 'Mặt tiệc tùng',
      message: 'Noel vui vẻ nha em ơi!',
    },
    {
      src: '/stickers/1f976.webp',
      staticSrc: '/stickers/1f976.static.webp',
      theme: 'faces',
      alt: 'Mặt lạnh cóng',
      message: 'Lạnh quá rồi, em nhớ quàng khăn vào nhé',
    },
    {
      src: '/stickers/1f60a.webp',
      staticSrc: '/stickers/1f60a.static.webp',
      theme: 'faces',
      alt: 'Mặt mỉm cười',
      message: 'Chúc em lúc nào cũng giữ nụ cười này',
    },
    {
      src: '/stickers/1f60b.webp',
      staticSrc: '/stickers/1f60b.static.webp',
      theme: 'faces',
      alt: 'Mặt thích thú',
    },
    {
      src: '/stickers/1f92d.webp',
      staticSrc: '/stickers/1f92d.static.webp',
      theme: 'faces',
      alt: 'Mặt cười khúc khích',
    },
  ] as StickerItem[],

  giftMessages: [
    'Quà nhỏ cho em nè',
    'Chúc em Noel vui nha',
    'Ông già Noel nhờ gửi quà đó',
  ],

  // ---------- Bộ 10 tranh Ghibli / hoạt họa (public/ghibli/01.webp … 10.webp) ----------
  ghibli: {
    chibiAvatar: '/ghibli/01.webp',
    modalBackdrop: '/ghibli/07.webp', // Rừng đom đóm xanh đêm (hợp tông Winter Night Blue)
    acceptedCard: '/ghibli/03.webp',  // Hoàng hôn sân thượng (thẻ kỷ niệm khi bấm Đồng ý)
    gallery: [
      {
        src: '/ghibli/01.webp',
        title: 'Chibi Noel',
        message: 'Phiên bản Noel nhỏ xinh ôm quà gửi em nè 🎁',
      },
      {
        src: '/ghibli/02.webp',
        title: 'Phòng đèn ấm',
        message: 'Một buổi tối ấm áp dưới dây đèn vàng nhé',
      },
      {
        src: '/ghibli/03.webp',
        title: 'Hoàng hôn phố',
        message: 'Ngắm hoàng hôn trên cao cũngchill lắm đó',
      },
      {
        src: '/ghibli/04.webp',
        title: 'Chuyến tàu chiều',
        message: 'Hôm nào làm một chuyến đi xa ngắm biển không em?',
      },
      {
        src: '/ghibli/05.webp',
        title: 'Trạm xe mưa',
        message: 'Trời có mưa thì nhớ mang ô, đừng để ướt nha em',
      },
      {
        src: '/ghibli/06.webp',
        title: 'Quán quen nắng nhẹ',
        message: 'Ngồi cạnh cửa sổ nhâm nhi ly cà phê là hết sảy',
      },
      {
        src: '/ghibli/07.webp',
        title: 'Rừng đom đóm',
        message: 'Khung cảnh xanh đêm lấp lánh như đêm nay vậy ✨',
      },
      {
        src: '/ghibli/08.webp',
        title: 'Đồng cỏ xanh',
        message: 'Chúc em lúc nào cũng nhẹ nhàng như gió ngoài đồng cỏ',
      },
      {
        src: '/ghibli/09.webp',
        title: 'Tiệm bánh nhỏ',
        message: 'Mùi bánh mới nướng lúc nào cũng làm người ta vui',
      },
      {
        src: '/ghibli/10.webp',
        title: 'Bó hoa màu nước',
        message: 'Dù ở nét vẽ nào thì em cũng thật dễ thương 🌸',
      },
    ],
  },

  scene3: {
    hint: 'Kéo xoay góc nhìn • Chạm sticker • Chạm đôi nền gọi mưa sticker',
    phrases: [
      'Giáng sinh an lành',
      'Chúc em một Noel thật ấm',
      'Cảm ơn em vì thời gian qua',
      'Chúc em luôn vui',
      'Hẹn em một ly cà phê nhé ☕',
      'Chúc em một cuối năm thật nhẹ nhàng',
    ],
    heroes: {
      sleigh: '/stickers/hero-01.webp',
      penguin: '/stickers/hero-02.webp',
      bear: '/stickers/hero-03.webp',
      balloon: '/stickers/hero-04.webp',
      gingerbread: '/stickers/hero-05.webp',
      elf: '/stickers/hero-06.webp',
    },
    events: {
      sleighIntervalMs: [12000, 18000] as [number, number],
      shootingStarIntervalMs: [8000, 12000] as [number, number],
      paradeIntervalMs: [10000, 15000] as [number, number],
      balloonIntervalMs: [23000, 27000] as [number, number],
    },
    /** Tự động mở modal "Một điều nữa" sau khoảng thời gian này (ms) ở Cảnh 3. */
    autoOpenFinaleMs: 16000,
  },

  // ---------- Finale Overlay ----------
  finale: {
    badge: 'Một lời mời nhỏ',
    triggerButton: 'Một điều nữa 💌',
    question: 'Anh có kế hoạch đón năm mới, còn thiếu mỗi em thôi - 31/12 này em đi chơi với anh nhaaaa ạ!!!!',
    yesButton: 'Đồng ý ☕',
    thinkButton: 'Để em suy nghĩ thêm',
    yesMessage: 'Hẹn em nhé! Nhắn cho anh nha',
    thinkMessage: 'Không sao, lúc nào rảnh thì nhắn anh nhé. Chúc em Giáng sinh vui vẻ 🎄',
    contactButton: 'Nhắn cho anh',
    /**
     * Điền email của bạn vào đây (vd: 'vubao@gmail.com') để tự động nhận thông báo
     * khi bạn ấy bấm "Đồng ý ☕" (dùng FormSubmit miễn phí, không cần backend).
     * Lưu ý: bấm test "Đồng ý ☕" 1 lần rồi mở hộp thư bấm nút Activate của FormSubmit để kích hoạt.
     */
    notifyEmail: 'vbao1511@gmail.com',
  },

  /** Nút "Nhắn cho anh" mở link đầu tiên. Các link sau hiện nhỏ bên dưới. */
  contacts: [
    { label: 'Zalo', url: 'https://zalo.me/0900000000' },
    { label: 'Messenger', url: 'https://m.me/your.username' },
  ] as ContactLink[],

  footer: 'Gửi từ',
  stickerCredit: '',

  // ---------- Dữ liệu giữ lại cho các component cũ (đang ẩn khỏi flow) ----------
  hero: {
    eyebrow: 'Giáng sinh 2026 • Gửi em',
    brand: 'Giáng sinh 2026',
    loveBadge: '25/12 • Ấm áp',
    greeting: 'Giáng sinh an lành,',
    chainBadge: 'Lời chúc Giáng sinh • 25/12/2026',
    countdownLabel: 'Còn lại tới đêm Giáng sinh',
    christmasToday: 'Hôm nay là Giáng sinh! 🎄',
    scrollHint: 'Cuộn xuống để mở quà',
  },
  treeSection: {
    badge: 'Cây thông điều ước',
    title: 'Cây thông của em',
    subtitle: 'Mỗi quả châu giữ một lời chúc. Chạm vào để mở nhé.',
    unlockedText: 'Tất cả lời chúc đã được mở ✨',
    lockedText: 'Mở hết các quả châu để xem tiếp nhé',
  },
  wishes: [
    'Cảm ơn em vì thời gian qua đã trò chuyện cùng anh.',
    'Trời se lạnh rồi, em nhớ giữ ấm nha.',
    'Cuối năm rồi, hy vọng em có vài buổi tối thật thảnh thơi.',
    'Anh nói không giỏi, nên viết ra trang web này cho chắc.',
    'Chúc em một mùa Noel nhẹ nhàng và nhiều niềm vui.',
    'Cà phê hay trà sữa? Hôm nào em rảnh, anh mời nhé.',
    'Chỉ là món quà nhỏ thôi, mong em không chê.',
    'Chúc em một cuối năm thật bình yên 🎄',
  ],
  timeline: {
    badge: 'Góc nhỏ mùa Noel',
    title: 'Vài khoảnh khắc cuối năm',
    subtitle: 'Những điều giản dị anh muốn chia sẻ cùng em',
  },
  memories: [
    {
      title: 'Cà phê hay trà sữa?',
      date: '12/2026',
      description: 'Hôm nào em rảnh, anh mời nhé.',
      image: '/photos/01.jpg',
      emoji: '☕',
    },
    {
      title: 'Phố lên đèn Noel',
      date: '12/2026',
      description: 'Tối Noel phố đông lắm, nhưng đi dạo một vòng cũng vui.',
      image: '/photos/03.jpg',
      emoji: '✨',
    },
    {
      title: 'Ghé hiệu sách cuối năm',
      date: '12/2026',
      description: 'Cuối năm ghé hiệu sách chọn một cuốn, em có gợi ý không?',
      image: '/photos/11.jpg',
      emoji: '📚',
    },
    {
      title: 'Giáng sinh an lành',
      date: '25/12/2026',
      description: 'Chúc em một mùa Noel nhẹ nhàng và đủ ấm.',
      emoji: '🎄',
    },
  ] as Memory[],
  nft: {
    badge: 'Thẻ kỷ niệm Giáng sinh',
    name: 'Giáng sinh 2026',
    image: '/photos/04.jpg',
    artTitle: 'Mùa đông 2026',
    artSub: 'Một lời chúc nhỏ gửi em',
    rarity: 'Phiên bản mùa đông',
    vibe: 'Nhẹ nhàng',
    season: 'Mùa đông 2026',
    claimButton: 'Lưu thẻ kỷ niệm',
    mintingText: 'Đang lưu…',
    mintedText: 'Đã lưu thành công',
    ownedBadge: 'Đã lưu ✓',
  },
  wish: {
    badge: 'Điều ước Giáng sinh',
    title: 'Điều ước Giáng sinh',
    subtitle: 'Viết một điều ước cuối năm nhé.',
    placeholder: 'Em ước…',
    button: 'Gửi lên trời ✨',
  },
}

export type Content = typeof content
