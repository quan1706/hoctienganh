export type IpaGroupKey = 'marks' | 'monophthongs' | 'diphthongs' | 'consonants';

export interface IpaExampleWord {
  word: string;
  ipa: string;
  meaning: string;
}

export interface IpaSymbolEntry {
  id: string;
  symbol: string;
  name: string;
  group: IpaGroupKey;
  isUnfamiliar?: boolean;
  viApprox: string;
  mouthTip: string;
  examples: [IpaExampleWord, IpaExampleWord];
}

export interface ConfusingIpaPair {
  id: string;
  title: string;
  tip: string;
  left: {
    symbol: string;
    word: string;
    ipa: string;
    meaning: string;
    cue: string;
  };
  right: {
    symbol: string;
    word: string;
    ipa: string;
    meaning: string;
    cue: string;
  };
}

export interface SyllablePart {
  text: string;
  ipa: string;
  onset: string;
  vowel: string;
  coda: string;
  viHint: string;
  speakChunk: string;
  stressed?: boolean;
}

export interface SyllableWordGuide {
  id: string;
  word: string;
  ipa: string;
  meaning: string;
  stressPattern: string;
  ruleTip: string;
  parts: SyllablePart[];
}

export interface ConnectedSpeechExample {
  id: string;
  displayParts: [string, string];
  connectorLabel: string;
  hiddenChar?: string;
  speakText: string;
  ipaHint: string;
  viSound: string;
  meaning: string;
}

export interface MiniIpaQuizItem {
  id: string;
  kind: 'listen' | 'read-ipa' | 'stress';
  prompt: string;
  audioWord?: string;
  ipaPrompt?: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export const IPA_SYMBOLS: IpaSymbolEntry[] = [
  // 1. Rhythm & Stress Marks
  {
    id: 'mark-stress',
    symbol: 'ˈ',
    name: 'Trọng âm chính (Primary Stress)',
    group: 'marks',
    isUnfamiliar: true,
    viApprox: 'Nhấn TO & CAO như dấu sắc',
    mouthTip:
      'Đứng TRƯỚC âm tiết nào thì đọc âm đó to hơn, cao giọng hơn và rõ hơn hẳn các âm còn lại.',
    examples: [
      { word: 'hotel', ipa: '/həʊˈtel/', meaning: 'khách sạn (nhấn TEL)' },
      { word: 'office', ipa: '/ˈɒfɪs/', meaning: 'văn phòng (nhấn OF)' },
    ],
  },
  {
    id: 'mark-long',
    symbol: 'ː',
    name: 'Dấu ngân dài âm (Long Vowel Mark)',
    group: 'marks',
    isUnfamiliar: true,
    viApprox: 'Ngân dài hơi gấp đôi',
    mouthTip:
      'Giữ nguyên khẩu hình và ngân hơi dài khoảng gấp đôi âm ngắn để không bị nghe nhầm từ (VD: ship ≠ sheep).',
    examples: [
      { word: 'meeting', ipa: '/ˈmiːtɪŋ/', meaning: 'cuộc họp (/iː/ ngân dài)' },
      { word: 'department', ipa: '/dɪˈpɑːtmənt/', meaning: 'phòng ban (/ɑː/ mở sâu dài)' },
    ],
  },

  // 2. Monophthongs (12) — highlighting the 5 unfamiliar ones
  {
    id: 'v-schwa',
    symbol: '/ə/',
    name: 'Nguyên âm đơn trung tâm (Schwa – phổ biến số 1)',
    group: 'monophthongs',
    isUnfamiliar: true,
    viApprox: 'Đọc "ờ" cực nhẹ & lướt',
    mouthTip:
      'Thả lỏng hoàn toàn môi, hàm và lưỡi, bật nhẹ hơi ngắn như chữ "ờ" lướt qua (không bao giờ mang trọng âm).',
    examples: [
      { word: 'about', ipa: '/əˈbaʊt/', meaning: 'khoảng, về (ờ-BAUt)' },
      { word: 'customer', ipa: '/ˈkʌstəmə/', meaning: 'khách hàng (CỚS-tờ-mờ)' },
    ],
  },
  {
    id: 'v-er-long',
    symbol: '/ɜː/',
    name: 'Nguyên âm "ơ" dài',
    group: 'monophthongs',
    isUnfamiliar: true,
    viApprox: 'Đọc "ơ..." ngân dài',
    mouthTip:
      'Miệng mở vừa, môi thả tự nhiên, lưng lưỡi nâng nhẹ ở giữa miệng và ngân dài âm "ơ..." (Anh–Mỹ cong thêm đầu lưỡi).',
    examples: [
      { word: 'work', ipa: '/wɜːk/', meaning: 'làm việc' },
      { word: 'service', ipa: '/ˈsɜːvɪs/', meaning: 'dịch vụ' },
    ],
  },
  {
    id: 'v-ash',
    symbol: '/æ/',
    name: 'Nguyên âm "e bẹt"',
    group: 'monophthongs',
    isUnfamiliar: true,
    viApprox: 'Miệng chữ A nhưng đọc chữ E',
    mouthTip:
      'Há rộng miệng xuống dưới như sắp nói "a", hai khóe môi căng sang ngang nhưng phát ra âm "e" (nửa a nửa e).',
    examples: [
      { word: 'manager', ipa: '/ˈmænɪdʒə/', meaning: 'người quản lý' },
      { word: 'catalog', ipa: '/ˈkætəlɒɡ/', meaning: 'danh mục sản phẩm' },
    ],
  },
  {
    id: 'v-wedge',
    symbol: '/ʌ/',
    name: 'Nguyên âm "ă" ngắn',
    group: 'monophthongs',
    isUnfamiliar: true,
    viApprox: 'Gần giống "ă / ất" ngắn gọn',
    mouthTip:
      'Miệng mở hơi rộng tự nhiên, lưỡi hạ thấp ở giữa, bật hơi ngắn và dứt khoát giống chữ "ă" trong tiếng Việt.',
    examples: [
      { word: 'company', ipa: '/ˈkʌmpəni/', meaning: 'công ty' },
      { word: 'budget', ipa: '/ˈbʌdʒɪt/', meaning: 'ngân sách' },
    ],
  },
  {
    id: 'v-lot',
    symbol: '/ɒ/',
    name: 'Nguyên âm "o" ngắn',
    group: 'monophthongs',
    isUnfamiliar: true,
    viApprox: 'Đọc "o" tròn miệng ngắn',
    mouthTip:
      'Hạ hàm dưới xuống, môi hơi tròn nhẹ và bật ngắn âm "o" (trong giọng Mỹ âm này thường mở rộng gần sang "a").',
    examples: [
      { word: 'office', ipa: '/ˈɒfɪs/', meaning: 'văn phòng' },
      { word: 'contract', ipa: '/ˈkɒntrækt/', meaning: 'hợp đồng' },
    ],
  },
  {
    id: 'v-i-long',
    symbol: '/iː/',
    name: 'Nguyên âm "i" dài',
    group: 'monophthongs',
    viApprox: 'Đọc "iii" căng khóe môi',
    mouthTip:
      'Căng hai khóe miệng sang ngang như đang mỉm cười, đầu lưỡi nâng cao và ngân dài âm "iii".',
    examples: [
      { word: 'receipt', ipa: '/rɪˈsiːt/', meaning: 'biên lai (âm p câm)' },
      { word: 'employee', ipa: '/ɪmˈplɔɪiː/', meaning: 'nhân viên' },
    ],
  },
  {
    id: 'v-i-short',
    symbol: '/ɪ/',
    name: 'Nguyên âm "i" ngắn thả lỏng',
    group: 'monophthongs',
    viApprox: 'Giữa "i" và "ê", đọc thật ngắn',
    mouthTip:
      'KHÔNG cười căng môi! Thả lỏng môi, mở miệng hờ và bật cực ngắn âm pha giữa "i" và "ê".',
    examples: [
      { word: 'shipment', ipa: '/ˈʃɪpmənt/', meaning: 'lô hàng' },
      { word: 'ticket', ipa: '/ˈtɪkɪt/', meaning: 'vé' },
    ],
  },
  {
    id: 'v-e',
    symbol: '/e/',
    name: 'Nguyên âm "e" thường',
    group: 'monophthongs',
    viApprox: 'Giống "e" tiếng Việt',
    mouthTip:
      'Miệng mở vừa phải (hẹp hơn âm /æ/), lưỡi nâng vừa và phát âm gọn giống chữ "e" tiếng Việt.',
    examples: [
      { word: 'desk', ipa: '/desk/', meaning: 'bàn làm việc' },
      { word: 'request', ipa: '/rɪˈkwest/', meaning: 'yêu cầu' },
    ],
  },
  {
    id: 'v-a-long',
    symbol: '/ɑː/',
    name: 'Nguyên âm "a" dài mở sâu',
    group: 'monophthongs',
    viApprox: 'Đọc "aaa" trầm sâu trong họng',
    mouthTip:
      'Hạ thấp hàm và lưỡi như khi bác sĩ bảo há miệng khám họng ("aaa..."), ngân dài hơi từ sâu trong cổ.',
    examples: [
      { word: 'market', ipa: '/ˈmɑːkɪt/', meaning: 'thị trường' },
      { word: 'branch', ipa: '/brɑːntʃ/', meaning: 'chi nhánh' },
    ],
  },
  {
    id: 'v-o-long',
    symbol: '/ɔː/',
    name: 'Nguyên âm "o" dài tròn môi',
    group: 'monophthongs',
    viApprox: 'Đọc "ooo" tròn môi ngân dài',
    mouthTip:
      'Chu tròn môi rõ về phía trước, lưỡi lùi về sau và ngân dài âm "ooo".',
    examples: [
      { word: 'order', ipa: '/ˈɔːdə/', meaning: 'đơn đặt hàng' },
      { word: 'report', ipa: '/rɪˈpɔːt/', meaning: 'báo cáo' },
    ],
  },
  {
    id: 'v-u-short',
    symbol: '/ʊ/',
    name: 'Nguyên âm "u" ngắn',
    group: 'monophthongs',
    viApprox: 'Giữa "u" và "ư", đọc ngắn',
    mouthTip:
      'Môi chỉ hơi tròn nhẹ (không chu nhọn), bật hơi ngắn gọn gần giống giữa "u" và "ư".',
    examples: [
      { word: 'book', ipa: '/bʊk/', meaning: 'đặt chỗ; quyển sách' },
      { word: 'good', ipa: '/ɡʊd/', meaning: 'tốt' },
    ],
  },
  {
    id: 'v-u-long',
    symbol: '/uː/',
    name: 'Nguyên âm "u" dài',
    group: 'monophthongs',
    viApprox: 'Chu tròn môi đọc "uuu"',
    mouthTip:
      'Chu tròn nhỏ hai môi ra trước như thổi nến và ngân dài âm "uuu".',
    examples: [
      { word: 'route', ipa: '/ruːt/', meaning: 'tuyến đường' },
      { word: 'approve', ipa: '/əˈpruːv/', meaning: 'phê duyệt' },
    ],
  },

  // 3. Diphthongs (7)
  {
    id: 'd-ei',
    symbol: '/eɪ/',
    name: 'Nguyên âm đôi /e/ trượt sang /ɪ/',
    group: 'diphthongs',
    viApprox: 'Đọc "ây" kéo mượt (e → i)',
    mouthTip: 'Bắt đầu ở âm /e/ rồi khép nhẹ hàm lướt mượt lên âm /ɪ/ ("ây").',
    examples: [
      { word: 'payment', ipa: '/ˈpeɪmənt/', meaning: 'việc thanh toán' },
      { word: 'available', ipa: '/əˈveɪləbəl/', meaning: 'có sẵn' },
    ],
  },
  {
    id: 'd-ai',
    symbol: '/aɪ/',
    name: 'Nguyên âm đôi /a/ trượt sang /ɪ/',
    group: 'diphthongs',
    viApprox: 'Đọc "ai" rõ 2 nửa',
    mouthTip: 'Mở miệng rộng ở âm "a" rồi trượt nhanh lên âm /ɪ/ ("ai").',
    examples: [
      { word: 'client', ipa: '/ˈklaɪənt/', meaning: 'khách hàng' },
      { word: 'deadline', ipa: '/ˈdedlaɪn/', meaning: 'hạn chót' },
    ],
  },
  {
    id: 'd-oi',
    symbol: '/ɔɪ/',
    name: 'Nguyên âm đôi /ɔ/ trượt sang /ɪ/',
    group: 'diphthongs',
    viApprox: 'Đọc "oi" tròn sang dẹt',
    mouthTip: 'Tròn môi ở âm "o" rồi kéo khóe môi sang âm /ɪ/ ("oi").',
    examples: [
      { word: 'appointment', ipa: '/əˈpɔɪntmənt/', meaning: 'cuộc hẹn' },
      { word: 'invoice', ipa: '/ˈɪnvɔɪs/', meaning: 'hóa đơn' },
    ],
  },
  {
    id: 'd-ou',
    symbol: '/əʊ/',
    name: 'Nguyên âm đôi /ə/ trượt sang /ʊ/',
    group: 'diphthongs',
    viApprox: 'Đọc "âu" tròn môi cuối',
    mouthTip: 'Mở hờ phát âm "ơ" rồi khép tròn môi lại thành "u" ("âu").',
    examples: [
      { word: 'hotel', ipa: '/həʊˈtel/', meaning: 'khách sạn' },
      { word: 'notice', ipa: '/ˈnəʊtɪs/', meaning: 'thông báo' },
    ],
  },
  {
    id: 'd-au',
    symbol: '/aʊ/',
    name: 'Nguyên âm đôi /a/ trượt sang /ʊ/',
    group: 'diphthongs',
    viApprox: 'Đọc "au / ao" tròn môi cuối',
    mouthTip: 'Há rộng âm "a" rồi thu tròn môi về âm "u" ("au").',
    examples: [
      { word: 'account', ipa: '/əˈkaʊnt/', meaning: 'tài khoản' },
      { word: 'discount', ipa: '/ˈdɪskaʊnt/', meaning: 'khoản giảm giá' },
    ],
  },
  {
    id: 'd-ia',
    symbol: '/ɪə/',
    name: 'Nguyên âm đôi /ɪ/ trượt về /ə/',
    group: 'diphthongs',
    viApprox: 'Đọc "ia / i-ờ"',
    mouthTip: 'Bắt đầu từ âm /ɪ/ ngắn rồi thả lỏng về âm /ə/ ở giữa ("i-ờ").',
    examples: [
      { word: 'experienced', ipa: '/ɪkˈspɪəriənst/', meaning: 'có kinh nghiệm' },
      { word: 'cashier', ipa: '/kæˈʃɪə/', meaning: 'thu ngân' },
    ],
  },
  {
    id: 'd-ea',
    symbol: '/eə/',
    name: 'Nguyên âm đôi /e/ trượt về /ə/',
    group: 'diphthongs',
    viApprox: 'Đọc "e-ờ"',
    mouthTip: 'Phát âm /e/ rồi lướt nhẹ vào âm /ə/ ("e-ờ").',
    examples: [
      { word: 'warehouse', ipa: '/ˈweəhaʊs/', meaning: 'nhà kho' },
      { word: 'repair', ipa: '/rɪˈpeə/', meaning: 'sửa chữa' },
    ],
  },

  // 4. The 6 Unfamiliar Consonants from Handout 1
  {
    id: 'c-sh',
    symbol: '/ʃ/',
    name: 'Phụ âm xát vô thanh "sh"',
    group: 'consonants',
    isUnfamiliar: true,
    viApprox: 'Chu nhẹ môi thổi "s" (như shhh!)',
    mouthTip:
      'Hơi chu tròn hai môi ra trước như khi ra hiệu giữ im lặng "shhh!", thổi hơi êm (cổ họng KHÔNG rung). Đuôi -tion luôn đọc là /ʃən/!',
    examples: [
      { word: 'shipment', ipa: '/ˈʃɪpmənt/', meaning: 'lô hàng' },
      { word: 'information', ipa: '/ˌɪnfəˈmeɪʃən/', meaning: 'thông tin' },
    ],
  },
  {
    id: 'c-ch',
    symbol: '/tʃ/',
    name: 'Phụ âm tắc-xát vô thanh "ch"',
    group: 'consonants',
    isUnfamiliar: true,
    viApprox: 'Giống "ch" nhưng bật hơi tròn môi',
    mouthTip:
      'Đặt lưỡi sau răng trên, hơi chu môi và bật luồng hơi dứt khoát ra ngoài ("ch!"), cổ họng không rung.',
    examples: [
      { word: 'charge', ipa: '/tʃɑːdʒ/', meaning: 'khoản phí; tính phí' },
      { word: 'purchase', ipa: '/ˈpɜːtʃəs/', meaning: 'mua hàng' },
    ],
  },
  {
    id: 'c-dz',
    symbol: '/dʒ/',
    name: 'Phụ âm tắc-xát hữu thanh "j / g"',
    group: 'consonants',
    isUnfamiliar: true,
    viApprox: 'Đọc "dgi / tr" có RUNG cổ họng',
    mouthTip:
      'Khẩu hình y hệt âm /tʃ/ (hơi chu môi), nhưng bật âm có RUNG dây thanh quản ở cổ ("dgi!"). Rất hay gặp ở chữ j và đuôi -ge!',
    examples: [
      { word: 'manager', ipa: '/ˈmænɪdʒə/', meaning: 'người quản lý' },
      { word: 'luggage', ipa: '/ˈlʌɡɪdʒ/', meaning: 'hành lý' },
    ],
  },
  {
    id: 'c-th-voiceless',
    symbol: '/θ/',
    name: 'Phụ âm "th" thổi hơi (vô thanh)',
    group: 'consonants',
    isUnfamiliar: true,
    viApprox: 'Kẹp nhẹ đầu lưỡi thổi hơi "th"',
    mouthTip:
      'Đưa nhẹ chóp lưỡi chạm giữa 2 hàm răng cửa, thổi luồng hơi mát lọt qua kẽ răng (cổ họng KHÔNG rung).',
    examples: [
      { word: 'think', ipa: '/θɪŋk/', meaning: 'suy nghĩ' },
      { word: 'throughout', ipa: '/θruːˈaʊt/', meaning: 'xuyên suốt' },
    ],
  },
  {
    id: 'c-th-voiced',
    symbol: '/ð/',
    name: 'Phụ âm "th" rung cổ (hữu thanh)',
    group: 'consonants',
    isUnfamiliar: true,
    viApprox: 'Kẹp nhẹ đầu lưỡi đọc "đ/d" rung cổ',
    mouthTip:
      'Đặt đầu lưỡi giữa 2 hàm răng giống hệt /θ/, nhưng phát tiếng RUNG cổ họng (nghe mềm giống giữa "đ" và "d"). Hay gặp ở the, this, that, their!',
    examples: [
      { word: 'their', ipa: '/ðeə/', meaning: 'của họ' },
      { word: 'other', ipa: '/ˈʌðə/', meaning: 'khác' },
    ],
  },
  {
    id: 'c-ng',
    symbol: '/ŋ/',
    name: 'Phụ âm mũi "ng"',
    group: 'consonants',
    isUnfamiliar: true,
    viApprox: 'Âm "ng" ngân ở cuống lưỡi',
    mouthTip:
      'Cuống lưỡi nâng chạm vòm họng sau giống âm "ng" cuối từ tiếng Việt (như chữ "xong"), hơi thoát qua mũi, miệng vẫn hé mở.',
    examples: [
      { word: 'meeting', ipa: '/ˈmiːtɪŋ/', meaning: 'cuộc họp' },
      { word: 'training', ipa: '/ˈtreɪnɪŋ/', meaning: 'đào tạo' },
    ],
  },
];

export const CONFUSING_IPA_PAIRS: ConfusingIpaPair[] = [
  {
    id: 'pair-i',
    title: '1. Cặp /ɪ/ (ngắn thả lỏng) vs /iː/ (dài căng môi)',
    tip: '/ɪ/ mở hờ miệng đọc cực ngắn; /iː/ căng khóe miệng như mỉm cười và ngân dài hơi.',
    left: { symbol: '/ɪ/', word: 'ship', ipa: '/ʃɪp/', meaning: 'tàu thủy / giao hàng', cue: 'Ngắn & thả lỏng' },
    right: { symbol: '/iː/', word: 'sheep', ipa: '/ʃiːp/', meaning: 'con cừu', cue: 'Căng môi & ngân dài' },
  },
  {
    id: 'pair-ae-e',
    title: '2. Cặp /æ/ (e bẹt mở rộng) vs /e/ (e thường)',
    tip: '/æ/ phải hạ sâu hàm dưới như sắp nói "a" rồi phát ra "e"; còn /e/ chỉ mở miệng hẹp vừa phải.',
    left: { symbol: '/æ/', word: 'bad', ipa: '/bæd/', meaning: 'tệ, xấu', cue: 'Há rộng hàm (a+e)' },
    right: { symbol: '/e/', word: 'bed', ipa: '/bed/', meaning: 'cái giường', cue: 'Mở vừa giống chữ e' },
  },
  {
    id: 'pair-th',
    title: '3. Cặp /θ/ (thổi hơi) vs /ð/ (rung cổ)',
    tip: 'Cả hai đều đặt nhẹ đầu lưỡi giữa 2 hàm răng: /θ/ chỉ có gió mát; chạm tay lên cổ thấy rung mới là /ð/.',
    left: { symbol: '/θ/', word: 'think', ipa: '/θɪŋk/', meaning: 'suy nghĩ', cue: 'Chỉ thổi gió, cổ không rung' },
    right: { symbol: '/ð/', word: 'this', ipa: '/ðɪs/', meaning: 'cái này', cue: 'Dây thanh cổ rung rõ' },
  },
  {
    id: 'pair-s-sh',
    title: '4. Cặp /s/ (xì dẹt môi) vs /ʃ/ (chu nhẹ môi)',
    tip: '/s/ để môi dẹt tự nhiên xì qua kẽ răng; /ʃ/ hơi chu tròn môi ra trước như ra hiệu "shhh!".',
    left: { symbol: '/s/', word: 'seat', ipa: '/siːt/', meaning: 'chỗ ngồi', cue: 'Môi dẹt tự nhiên' },
    right: { symbol: '/ʃ/', word: 'sheet', ipa: '/ʃiːt/', meaning: 'tờ giấy / bảng tính', cue: 'Chu nhẹ môi (shhh)' },
  },
];

export const SYLLABLE_WORD_GUIDES: SyllableWordGuide[] = [
  {
    id: 'syl-replacement',
    word: 'replacement',
    ipa: '/rɪˈpleɪsmənt/',
    meaning: 'hàng thay thế (3 âm tiết)',
    stressPattern: 're - PLACE - ment',
    ruleTip: 'Dấu /ˈ/ nằm trước "pleɪs" → lên giọng ở khúc 2, hạ nhẹ khúc 1 và 3.',
    parts: [
      { text: 're', ipa: '/rɪ/', onset: 'r', vowel: 'ɪ', coda: '—', viHint: 'ri (nhẹ)', speakChunk: 'ri' },
      { text: 'PLACE', ipa: '/ˈpleɪs/', onset: 'pl', vowel: 'eɪ', coda: 's', viHint: 'PLÂY-x (nhấn!)', speakChunk: 'place', stressed: true },
      { text: 'ment', ipa: '/mənt/', onset: 'm', vowel: 'ə', coda: 'nt', viHint: 'mần-t (nhẹ)', speakChunk: 'ment' },
    ],
  },
  {
    id: 'syl-information',
    word: 'information',
    ipa: '/ˌɪnfəˈmeɪʃən/',
    meaning: 'thông tin (4 âm tiết)',
    stressPattern: 'in - for - MA - tion',
    ruleTip: 'Mọi từ kết thúc bằng đuôi -tion (-ʃən) luôn nhấn trọng âm chính ngay âm tiết đứng TRƯỚC nó!',
    parts: [
      { text: 'in', ipa: '/ɪn/', onset: '—', vowel: 'ɪ', coda: 'n', viHint: 'in', speakChunk: 'in' },
      { text: 'for', ipa: '/fə/', onset: 'f', vowel: 'ə', coda: '—', viHint: 'phờ (lướt)', speakChunk: 'fuh' },
      { text: 'MA', ipa: '/ˈmeɪ/', onset: 'm', vowel: 'eɪ', coda: '—', viHint: 'MÂY (nhấn!)', speakChunk: 'may', stressed: true },
      { text: 'tion', ipa: '/ʃən/', onset: 'ʃ', vowel: 'ə', coda: 'n', viHint: 'sần (chu môi)', speakChunk: 'shun' },
    ],
  },
  {
    id: 'syl-reservation',
    word: 'reservation',
    ipa: '/ˌrezəˈveɪʃən/',
    meaning: 'việc đặt chỗ (4 âm tiết)',
    stressPattern: 'res - er - VA - tion',
    ruleTip: 'Chữ "s" ở đầu đọc rung thành /z/ (/rez/), và nhấn mạnh ngay trước đuôi -tion (/ˈveɪ/).',
    parts: [
      { text: 'res', ipa: '/rez/', onset: 'r', vowel: 'e', coda: 'z', viHint: 're-z', speakChunk: 'rez' },
      { text: 'er', ipa: '/ə/', onset: '—', vowel: 'ə', coda: '—', viHint: 'ờ (lướt)', speakChunk: 'uh' },
      { text: 'VA', ipa: '/ˈveɪ/', onset: 'v', vowel: 'eɪ', coda: '—', viHint: 'VÂY (nhấn!)', speakChunk: 'vay', stressed: true },
      { text: 'tion', ipa: '/ʃən/', onset: 'ʃ', vowel: 'ə', coda: 'n', viHint: 'sần', speakChunk: 'shun' },
    ],
  },
  {
    id: 'syl-conference',
    word: 'conference',
    ipa: '/ˈkɒnfərəns/',
    meaning: 'hội nghị (3 âm tiết)',
    stressPattern: 'CON - fe - rence',
    ruleTip: 'Nhấn mạnh ngay âm đầu CON; âm giữa /fə/ lướt cực nhanh đến mức người bản xứ thường đọc gọn như "CON-frần-s".',
    parts: [
      { text: 'CON', ipa: '/ˈkɒn/', onset: 'k', vowel: 'ɒ', coda: 'n', viHint: 'CON (nhấn!)', speakChunk: 'con', stressed: true },
      { text: 'fe', ipa: '/fə/', onset: 'f', vowel: 'ə', coda: '—', viHint: 'phờ (cực nhẹ)', speakChunk: 'fuh' },
      { text: 'rence', ipa: '/rəns/', onset: 'r', vowel: 'ə', coda: 'ns', viHint: 'rần-x', speakChunk: 'runs' },
    ],
  },
  {
    id: 'syl-schedule',
    word: 'schedule',
    ipa: '/ˈʃedjuːl/ • US /ˈskedʒuːl/',
    meaning: 'lịch trình (2 âm tiết)',
    stressPattern: 'SCHE - dule',
    ruleTip: 'Từ kinh điển trong TOEIC Listening: Anh–Anh đọc đầu là /ʃed-/ ("SÉT-điu"), còn Anh–Mỹ đọc là /skedʒ-/ ("SKÉT-dgiu")!',
    parts: [
      { text: 'SCHE', ipa: '/ˈskedʒ/ (US) • /ˈʃed/ (UK)', onset: 'sk / ʃ', vowel: 'e', coda: 'dʒ / d', viHint: 'SKÉT / SÉT (nhấn!)', speakChunk: 'sked', stressed: true },
      { text: 'dule', ipa: '/uːl/', onset: 'j', vowel: 'uː', coda: 'l', viHint: 'dgiu-ồ', speakChunk: 'jool' },
    ],
  },
];

export const COMPOUND_NOUN_EXAMPLES: ConnectedSpeechExample[] = [
  {
    id: 'cn-1',
    displayParts: ['BOARDing', 'pass'],
    connectorLabel: 'Nhấn từ 1',
    speakText: 'boarding pass',
    ipaHint: '/ˈbɔːdɪŋ pɑːs/',
    viSound: 'BÓ-đinh pɑːs',
    meaning: 'thẻ lên máy bay',
  },
  {
    id: 'cn-2',
    displayParts: ['OFFice', 'supplies'],
    connectorLabel: 'Nhấn từ 1',
    speakText: 'office supplies',
    ipaHint: '/ˈɒfɪs səˌplaɪz/',
    viSound: 'ÓP-phịts sờ-plaiz',
    meaning: 'văn phòng phẩm',
  },
  {
    id: 'cn-3',
    displayParts: ['MEETing', 'room'],
    connectorLabel: 'Nhấn từ 1',
    speakText: 'meeting room',
    ipaHint: '/ˈmiːtɪŋ ruːm/',
    viSound: 'MÍT-tinh rum',
    meaning: 'phòng họp',
  },
];

export const LINKING_EXAMPLES: ConnectedSpeechExample[] = [
  {
    id: 'lk-1',
    displayParts: ['check', 'in'],
    connectorLabel: 'k ‿ i',
    speakText: 'check in',
    ipaHint: '/tʃek ‿ ɪn/',
    viSound: 'CHÉC-kin',
    meaning: 'làm thủ tục nhận phòng/vé',
  },
  {
    id: 'lk-2',
    displayParts: ['an', 'invoice'],
    connectorLabel: 'n ‿ i',
    speakText: 'an invoice',
    ipaHint: '/ən ‿ ˈɪnvɔɪs/',
    viSound: 'ơ-NIN-vois',
    meaning: 'một tờ hóa đơn',
  },
  {
    id: 'lk-3',
    displayParts: ['an', 'hour'],
    connectorLabel: 'n ‿ au (h câm)',
    speakText: 'an hour',
    ipaHint: '/ən ‿ ˈaʊə/',
    viSound: 'ơ-NAU-ờ',
    meaning: 'một tiếng đồng hồ',
  },
];

export const ELISION_EXAMPLES: ConnectedSpeechExample[] = [
  {
    id: 'el-1',
    displayParts: ['firs', 'day'],
    hiddenChar: 't',
    connectorLabel: 'Ngậm (t)',
    speakText: 'first day',
    ipaHint: '/fɜːs(t) deɪ/',
    viSound: 'phơs-ĐÂY',
    meaning: 'ngày làm việc đầu tiên',
  },
  {
    id: 'el-2',
    displayParts: ['nex', 'to'],
    hiddenChar: 't',
    connectorLabel: 'Gộp 2 chữ t',
    speakText: 'next to',
    ipaHint: '/neks(t) tuː/',
    viSound: 'nécs-tu',
    meaning: 'ngay bên cạnh',
  },
  {
    id: 'el-3',
    displayParts: ['credi', 'card'],
    hiddenChar: 't',
    connectorLabel: 'Ngậm (t)',
    speakText: 'credit card',
    ipaHint: '/ˈkredɪ(t) kɑːd/',
    viSound: 'CRÉT-đị(t) cɑːd',
    meaning: 'thẻ tín dụng',
  },
];

export const MINI_IPA_QUIZ: MiniIpaQuizItem[] = [
  {
    id: 'iq-1',
    kind: 'listen',
    prompt: 'Bấm nghe âm thanh mẫu và chọn đúng từ bạn nghe được:',
    audioWord: 'sheet',
    options: ['seat (/siːt/ – môi dẹt)', 'sheet (/ʃiːt/ – chu môi sh)', 'sit (/sɪt/ – i ngắn)'],
    answerIndex: 1,
    explanation: '"sheet" bắt đầu bằng phụ âm chu môi /ʃ/ và ngân dài âm /iː/ (/ʃiːt/).',
  },
  {
    id: 'iq-2',
    kind: 'read-ipa',
    prompt: 'Phiên âm /ˈmænɪdʒə/ là của từ vựng văn phòng nào?',
    ipaPrompt: '/ˈmænɪdʒə/',
    options: ['message', 'manager', 'magazine'],
    answerIndex: 1,
    explanation: '/ˈmæ/ (MA - e bẹt) + /nɪ/ (ni) + /dʒə/ (dgiờ) → manager (người quản lý).',
  },
  {
    id: 'iq-3',
    kind: 'read-ipa',
    prompt: 'Nhìn phiên âm /rɪˈsiːt/, từ này viết là gì và có âm nào bị câm?',
    ipaPrompt: '/rɪˈsiːt/',
    options: ['receive (không có âm câm)', 'receipt (chữ "p" bị câm)', 'repeat (chữ "a" bị câm)'],
    answerIndex: 1,
    explanation: '"receipt" (biên lai) có chữ "p" hoàn toàn bị câm, đọc là /rɪˈsiːt/!',
  },
  {
    id: 'iq-4',
    kind: 'stress',
    prompt: 'Từ "reservation" (/ˌrezəˈveɪʃən/) nhấn trọng âm chính ở âm tiết nào?',
    audioWord: 'reservation',
    options: ['RES-er-va-tion (âm 1)', 'res-ER-va-tion (âm 2)', 'res-er-VA-tion (âm 3 – ngay trước -tion)'],
    answerIndex: 2,
    explanation: 'Quy tắc vàng: từ có đuôi -tion luôn nhấn trọng âm chính ngay âm tiết đứng trước nó → VA!',
  },
  {
    id: 'iq-5',
    kind: 'listen',
    prompt: 'Khi đọc nối cụm "an invoice", âm nối giữa hai từ nghe như thế nào?',
    audioWord: 'an invoice',
    options: ['ơ-NIN-vois (nối phụ âm /n/ sang nguyên âm /ɪ/)', 'ần ... in-vois (ngắt nghỉ giữa hai từ)', 'ơ-IN-vois (bỏ hẳn chữ n)'],
    answerIndex: 0,
    explanation: 'Phụ âm cuối /n/ của "an" nối thẳng sang nguyên âm đầu /ɪ/ của "invoice" → /ən ‿ ˈɪnvɔɪs/.',
  },
];
