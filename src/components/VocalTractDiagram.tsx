import React, { useEffect, useState } from 'react';

export type LipShapeKind =
  | 'neutral'
  | 'spread'
  | 'rounded'
  | 'protruded'
  | 'open-wide'
  | 'interdental';

export type AirflowKind =
  | 'oral-vowel'
  | 'fricative-hiss'
  | 'affricate-burst'
  | 'interdental-hiss'
  | 'nasal';

export interface ArticulatoryPose {
  /** 0 (closed teeth) -> 1 (wide open jaw) */
  jawOpen: number;
  /** Tongue tip (x, y) in 260x220 midsagittal viewBox (mouth faces LEFT, x smaller = further forward) */
  tip: [number, number];
  /** Front/blade control point */
  blade: [number, number];
  /** Dorsum / back of tongue control point */
  dorsum: [number, number];
  /** Tongue root near pharynx */
  root: [number, number];
  lipShape: LipShapeKind;
  /** Optional lip protrusion forward offset (0..12 px to the left) */
  lipProtrude?: number;
}

export interface ArticulatoryPreset {
  pose: ArticulatoryPose;
  /** For diphthongs: starting pose before gliding to `pose` */
  glideFrom?: ArticulatoryPose;
  voiced: boolean;
  velumOpen?: boolean;
  airflow: AirflowKind;
  contactPoint?: { x: number; y: number; label: string };
  lipLabel: string;
  tongueZoneLabel: string;
  checklist: [string, string, string];
}

// ============================================================================
// Base Anatomical Poses in a 260x220 Midsagittal Coordinate System
// (Profile faces LEFT: Upper teeth at ~(68, 96), Alveolar ridge ~(82, 78),
//  Hard palate arch ~(122, 58), Soft palate/Velum ~(168, 72), Pharynx x~196)
// ============================================================================

const POSE_SCHWA: ArticulatoryPose = {
  jawOpen: 0.42,
  tip: [84, 128],
  blade: [112, 98],
  dorsum: [152, 96],
  root: [184, 142],
  lipShape: 'neutral',
};

const POSE_ER_LONG: ArticulatoryPose = {
  jawOpen: 0.44,
  tip: [86, 122],
  blade: [116, 90],
  dorsum: [154, 92],
  root: [184, 142],
  lipShape: 'neutral',
};

const POSE_I_LONG: ArticulatoryPose = {
  jawOpen: 0.2,
  tip: [78, 118],
  blade: [104, 72],
  dorsum: [146, 84],
  root: [180, 140],
  lipShape: 'spread',
};

const POSE_I_SHORT: ArticulatoryPose = {
  jawOpen: 0.3,
  tip: [82, 122],
  blade: [110, 82],
  dorsum: [148, 90],
  root: [182, 140],
  lipShape: 'neutral',
};

const POSE_E_MID: ArticulatoryPose = {
  jawOpen: 0.48,
  tip: [80, 130],
  blade: [108, 92],
  dorsum: [150, 98],
  root: [183, 143],
  lipShape: 'spread',
};

const POSE_ASH: ArticulatoryPose = {
  jawOpen: 0.88,
  tip: [76, 146],
  blade: [106, 114],
  dorsum: [152, 116],
  root: [186, 150],
  lipShape: 'open-wide',
};

const POSE_WEDGE: ArticulatoryPose = {
  jawOpen: 0.62,
  tip: [88, 136],
  blade: [122, 106],
  dorsum: [158, 102],
  root: [185, 146],
  lipShape: 'neutral',
};

const POSE_A_LONG: ArticulatoryPose = {
  jawOpen: 0.86,
  tip: [92, 146],
  blade: [128, 122],
  dorsum: [166, 114],
  root: [190, 150],
  lipShape: 'open-wide',
};

const POSE_LOT: ArticulatoryPose = {
  jawOpen: 0.78,
  tip: [92, 142],
  blade: [128, 116],
  dorsum: [166, 108],
  root: [189, 148],
  lipShape: 'rounded',
  lipProtrude: 4,
};

const POSE_O_LONG: ArticulatoryPose = {
  jawOpen: 0.54,
  tip: [96, 134],
  blade: [130, 102],
  dorsum: [168, 88],
  root: [188, 144],
  lipShape: 'protruded',
  lipProtrude: 8,
};

const POSE_U_SHORT: ArticulatoryPose = {
  jawOpen: 0.32,
  tip: [94, 126],
  blade: [126, 92],
  dorsum: [162, 80],
  root: [186, 140],
  lipShape: 'rounded',
  lipProtrude: 4,
};

const POSE_U_LONG: ArticulatoryPose = {
  jawOpen: 0.22,
  tip: [98, 124],
  blade: [130, 88],
  dorsum: [166, 70],
  root: [186, 138],
  lipShape: 'protruded',
  lipProtrude: 10,
};

const ARTICULATORY_PRESETS: Record<string, ArticulatoryPreset> = {
  // Monophthongs
  '/ə/': {
    pose: POSE_SCHWA,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Môi mở hờ, thả lỏng 100%',
    tongueZoneLabel: 'Lưỡi nằm nghỉ ngay chính giữa miệng',
    checklist: [
      'Hàm mở hờ tự nhiên, không gồng cơ mặt',
      'Lưỡi nằm phẳng ở trung tâm (không nâng, không thụt)',
      'Dây thanh cổ RUNG nhẹ, bật ngắn chữ "ờ"',
    ],
  },
  '/ɜː/': {
    pose: POSE_ER_LONG,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Môi mở vừa tự nhiên',
    tongueZoneLabel: 'Thân lưỡi nâng nhẹ ở chính giữa, ngân dài',
    checklist: [
      'Miệng mở vừa, môi không chu cũng không cười',
      'Giữa lưỡi hơi gồ nhẹ lên ở trung tâm khoang miệng',
      'Ngân dài hơi "ơ..." có rung cổ họng',
    ],
  },
  '/æ/': {
    pose: POSE_ASH,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Hàm hạ sâu + Khóe môi căng ngang',
    tongueZoneLabel: 'Lưỡi đè thấp sát sàn miệng, đầu lưỡi tì răng dưới',
    checklist: [
      'Hạ sâu cằm xuống như khi há miệng nói chữ A',
      'Đầu lưỡi chạm nhẹ mặt sau răng cửa dưới, mặt lưỡi đè thấp',
      'Giữ nguyên hàm mở rộng đó mà phát ra âm E',
    ],
  },
  '/ʌ/': {
    pose: POSE_WEDGE,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Môi thả tự nhiên, mở hơi rộng',
    tongueZoneLabel: 'Giữa-sau lưỡi hạ hơi thấp, bật âm dứt khoát',
    checklist: [
      'Hàm mở rộng vừa (hẹp hơn /ɑː/ và /æ/)',
      'Lưỡi hạ thấp ở vùng giữa hơi lùi sau',
      'Bật hơi cực ngắn, gọn như âm "ă"',
    ],
  },
  '/ɒ/': {
    pose: POSE_LOT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Miệng mở rộng + Môi hơi tròn nhẹ',
    tongueZoneLabel: 'Khối lưỡi lùi về sau và hạ thấp',
    checklist: [
      'Hạ hàm dưới rộng xuống gần giống âm /ɑː/',
      'Hai môi hơi thu tròn nhẹ (không chu nhọn)',
      'Lưỡi lùi về sau và hạ thấp, bật ngắn chữ "o"',
    ],
  },
  '/iː/': {
    pose: POSE_I_LONG,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Khóe môi kéo căng ngang (mỉm cười)',
    tongueZoneLabel: 'Mặt lưỡi trước nâng rất cao sát vòm cứng',
    checklist: [
      'Kéo hai khóe môi sang ngang như đang mỉm cười',
      'Nâng cao phần trước lưỡi gần sát nóc miệng, hai rìa lưỡi chạm răng hàm trên',
      'Ngân dài hơi "iii..."',
    ],
  },
  '/ɪ/': {
    pose: POSE_I_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Môi thả lỏng (KHÔNG cười căng)',
    tongueZoneLabel: 'Lưỡi nâng cao vừa, thấp & lùi hơn /iː/',
    checklist: [
      'Thu khóe môi về trạng thái nghỉ (tuyệt đối không căng môi)',
      'Hàm mở rộng hơn /iː/ một chút, cơ lưỡi mềm',
      'Bật thật ngắn âm pha giữa "i" và "ê"',
    ],
  },
  '/e/': {
    pose: POSE_E_MID,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Miệng mở vừa phải, môi hơi dẹt',
    tongueZoneLabel: 'Mặt lưỡi trước nâng ở độ cao trung bình',
    checklist: [
      'Hàm mở vừa (nhỏ hơn hẳn âm e bẹt /æ/)',
      'Đầu lưỡi đặt nhẹ sau răng cửa dưới, mặt lưỡi nâng vừa',
      'Phát âm gọn rõ như chữ "e" tiếng Việt',
    ],
  },
  '/ɑː/': {
    pose: POSE_A_LONG,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Há rộng miệng tự nhiên, không tròn môi',
    tongueZoneLabel: 'Toàn bộ lưỡi lùi sau & ép sát đáy miệng',
    checklist: [
      'Hạ sâu hàm dưới (như khi bác sĩ bảo nói "aaa" khám họng)',
      'Lưỡi rút nhẹ về sau và nằm phẳng sát sàn miệng',
      'Ngân dài âm "aaa..." ấm và sâu',
    ],
  },
  '/ɔː/': {
    pose: POSE_O_LONG,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Chu tròn môi rõ về phía trước',
    tongueZoneLabel: 'Cuống lưỡi sau nâng lên độ cao vừa',
    checklist: [
      'Thu tròn rõ hai môi đẩy nhẹ về phía trước',
      'Đầu lưỡi rời xa răng cửa, cuống lưỡi nâng lên ở phía sau',
      'Ngân dài hơi "ooo..."',
    ],
  },
  '/ʊ/': {
    pose: POSE_U_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Môi hơi tròn hờ, thả lỏng',
    tongueZoneLabel: 'Cuống lưỡi nâng khá cao nhưng cơ lưỡi mềm',
    checklist: [
      'Môi chỉ hơi khum tròn nhẹ, không chu căng',
      'Lưỡi nâng ở phía sau-giữa với độ căng thấp',
      'Bật ngắn âm pha giữa "u" và "ư"',
    ],
  },
  '/uː/': {
    pose: POSE_U_LONG,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Môi chu tròn nhỏ ra trước (như thổi nến)',
    tongueZoneLabel: 'Cuống lưỡi sau nâng rất cao sát vòm mềm',
    checklist: [
      'Chu tròn nhỏ hai môi đẩy ra trước như sắp huýt sáo/thổi nến',
      'Cuống lưỡi phía sau nâng cao gần vòm mềm',
      'Ngân dài hơi "uuu..."',
    ],
  },

  // Diphthongs (Animated Glide from Pose 1 -> Pose 2!)
  '/eɪ/': {
    glideFrom: POSE_E_MID,
    pose: POSE_I_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Trượt từ mở vừa (/e/) sang hơi dẹt (/ɪ/)',
    tongueZoneLabel: 'Lưỡi trượt nâng dần lên cao về phía trước',
    checklist: [
      'Bắt đầu bằng khẩu hình mở vừa của âm /e/',
      'Nâng dần hàm dưới và mặt lưỡi trượt mượt lên vị trí âm /ɪ/',
      'Ngân dài ở nửa đầu, khép nhẹ ở nửa cuối ("ê-i / ây")',
    ],
  },
  '/aɪ/': {
    glideFrom: POSE_A_LONG,
    pose: POSE_I_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Từ há rộng (/a/) khép dần lên (/ɪ/)',
    tongueZoneLabel: 'Lưỡi bật từ sát đáy miệng trượt cao lên phía trước',
    checklist: [
      'Mở rộng hàm và hạ thấp lưỡi ở âm "a"',
      'Trượt thân lưỡi vọt lên cao về phía trước tới vị trí /ɪ/',
      'Đọc liền một hơi mượt mà ("aa-i")',
    ],
  },
  '/ɔɪ/': {
    glideFrom: POSE_O_LONG,
    pose: POSE_I_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Từ tròn môi (/ɔ/) kéo dẹt sang ngang (/ɪ/)',
    tongueZoneLabel: 'Lưỡi trượt từ phía sau ra phía trước & nâng lên',
    checklist: [
      'Chu tròn môi và rút lưỡi về sau ở âm /ɔ/',
      'Kéo khóe môi sang ngang đồng thời đẩy lưỡi ra trước lên âm /ɪ/',
      'Liền hơi thành "oo-i"',
    ],
  },
  '/əʊ/': {
    glideFrom: POSE_SCHWA,
    pose: POSE_U_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Từ mở hờ (/ə/) thu tròn môi lại (/ʊ/)',
    tongueZoneLabel: 'Lưỡi từ chính giữa trượt nâng cuống lưỡi lên sau',
    checklist: [
      'Mở miệng thả lỏng ở trung tâm phát âm /ə/ ("ơ")',
      'Khum tròn hai môi lại đồng thời nâng cuống lưỡi về vị trí /ʊ/',
      'Kết thúc tròn môi rõ ("ơ-u / âu")',
    ],
  },
  '/aʊ/': {
    glideFrom: POSE_A_LONG,
    pose: POSE_U_SHORT,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Từ há rộng (/a/) thu tròn nhỏ lại (/ʊ/)',
    tongueZoneLabel: 'Lưỡi từ đáy miệng nâng cuống lưỡi cao về phía sau',
    checklist: [
      'Há rộng miệng hạ thấp lưỡi ở âm "a"',
      'Thu tròn môi lại và nâng phần sau lưỡi lên vị trí /ʊ/',
      'Liền hơi thành "aa-u"',
    ],
  },
  '/ɪə/': {
    glideFrom: POSE_I_SHORT,
    pose: POSE_SCHWA,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Từ hé hẹp (/ɪ/) thả lỏng hoàn toàn (/ə/)',
    tongueZoneLabel: 'Lưỡi từ cao-trước lùi nhẹ về trung tâm nghỉ',
    checklist: [
      'Bắt đầu ở vị trí nâng trước của âm /ɪ/',
      'Hạ và lùi nhẹ thân lưỡi về chính giữa khoang miệng (/ə/)',
      'Đọc mượt "i-ờ"',
    ],
  },
  '/eə/': {
    glideFrom: POSE_E_MID,
    pose: POSE_SCHWA,
    voiced: true,
    airflow: 'oral-vowel',
    lipLabel: 'Mở vừa (/e/) rồi thả lỏng về giữa (/ə/)',
    tongueZoneLabel: 'Lưỡi từ trước trượt nhẹ lùi vào trung tâm',
    checklist: [
      'Mở hàm vừa phát âm /e/ ở phía trước',
      'Lướt nhẹ lưỡi lùi về vị trí trung tâm /ə/',
      'Đọc liền "e-ờ"',
    ],
  },

  // Consonants (The 6 Unfamiliar Ones + /s/ for pair comparison)
  '/ʃ/': {
    pose: {
      jawOpen: 0.2,
      tip: [84, 83],
      blade: [106, 72],
      dorsum: [146, 90],
      root: [182, 140],
      lipShape: 'protruded',
      lipProtrude: 8,
    },
    voiced: false,
    airflow: 'fricative-hiss',
    contactPoint: { x: 92, y: 74, label: 'Khe hẹp sau gờ lợi (không chạm kín)' },
    lipLabel: 'Hai môi hơi chu loe ra trước (như "shhh!")',
    tongueZoneLabel: 'Mặt lưỡi nâng sát vùng SAU gờ lợi tạo khe gió êm',
    checklist: [
      'Hơi chu tròn hai môi đẩy nhẹ ra trước',
      'Nâng mặt lưỡi lên sát vùng ngay sau cục gờ lợi (KHÔNG chạm kín nóc miệng)',
      'Thổi luồng gió êm qua khe hẹp (cổ họng KHÔNG rung)',
    ],
  },
  '/s/': {
    pose: {
      jawOpen: 0.16,
      tip: [74, 83],
      blade: [104, 86],
      dorsum: [148, 98],
      root: [182, 142],
      lipShape: 'spread',
    },
    voiced: false,
    airflow: 'fricative-hiss',
    contactPoint: { x: 76, y: 80, label: 'Khe hẹp ngay sát chân răng trên' },
    lipLabel: 'Môi dẹt tự nhiên (KHÔNG chu môi)',
    tongueZoneLabel: 'Đầu lưỡi tiến sát ngay gờ lợi chân răng cửa trên',
    checklist: [
      'Giữ môi dẹt tự nhiên, hai hàm răng khép gần sát nhau',
      'Đầu lưỡi đặt sát ngay sau chân răng cửa trên (tiến ra trước hơn /ʃ/)',
      'Xì luồng hơi mảnh, sắc qua kẽ răng cửa',
    ],
  },
  '/tʃ/': {
    pose: {
      jawOpen: 0.22,
      tip: [84, 77],
      blade: [104, 67],
      dorsum: [146, 88],
      root: [182, 140],
      lipShape: 'protruded',
      lipProtrude: 6,
    },
    voiced: false,
    airflow: 'affricate-burst',
    contactPoint: { x: 92, y: 70, label: 'Chạm kín sau gờ lợi rồi bật hơi' },
    lipLabel: 'Môi hơi chu tròn nhẹ ra trước',
    tongueZoneLabel: 'Lưỡi chạm kín vùng sau gờ lợi để nén hơi rồi bật xát ra',
    checklist: [
      'Ấn mặt trước lưỡi chạm KÍN vào vùng sau gờ lợi để chặn luồng hơi',
      'Hơi chu nhẹ môi ra trước',
      'Hạ nhẹ lưỡi bật mạnh luồng hơi nén ra ngoài ("ch!"), cổ KHÔNG rung',
    ],
  },
  '/dʒ/': {
    pose: {
      jawOpen: 0.22,
      tip: [84, 77],
      blade: [104, 67],
      dorsum: [146, 88],
      root: [182, 140],
      lipShape: 'protruded',
      lipProtrude: 6,
    },
    voiced: true,
    airflow: 'affricate-burst',
    contactPoint: { x: 92, y: 70, label: 'Chạm kín sau gờ lợi + RUNG cổ' },
    lipLabel: 'Môi hơi chu nhẹ giống hệt /tʃ/',
    tongueZoneLabel: 'Chạm vùng sau gờ lợi rồi bật ra kèm RUNG dây thanh',
    checklist: [
      'Đặt lưỡi chạm kín vùng sau gờ lợi y hệt âm /tʃ/',
      'Bật âm ra đồng thời làm RUNG dây thanh quản ở cổ họng',
      'Đặt ngón tay lên cổ họng phải cảm nhận độ rung rõ ("dgi!")',
    ],
  },
  '/θ/': {
    pose: {
      jawOpen: 0.26,
      tip: [59, 102],
      blade: [96, 98],
      dorsum: [146, 102],
      root: [182, 142],
      lipShape: 'interdental',
    },
    voiced: false,
    airflow: 'interdental-hiss',
    contactPoint: { x: 65, y: 97, label: 'Chóp lưỡi chạm nhẹ mép răng cửa trên' },
    lipLabel: 'Môi mở tự nhiên để lộ chóp lưỡi giữa 2 hàm răng',
    tongueZoneLabel: 'Chóp lưỡi nhô nhẹ ra khoảng 2–3mm giữa hai hàm răng cửa',
    checklist: [
      'Đưa nhẹ chóp lưỡi đặt giữa răng cửa trên và răng cửa dưới (ĐỪNG cắn chặt!)',
      'Chừa khe hở siêu mỏng giữa mặt lưỡi và mép răng cửa trên',
      'Thổi luồng gió mát lọt qua kẽ răng (cổ họng KHÔNG rung)',
    ],
  },
  '/ð/': {
    pose: {
      jawOpen: 0.26,
      tip: [59, 102],
      blade: [96, 98],
      dorsum: [146, 102],
      root: [182, 142],
      lipShape: 'interdental',
    },
    voiced: true,
    airflow: 'interdental-hiss',
    contactPoint: { x: 65, y: 97, label: 'Chóp lưỡi giữa 2 hàm răng + RUNG cổ' },
    lipLabel: 'Lộ nhẹ chóp lưỡi giữa 2 hàm răng giống /θ/',
    tongueZoneLabel: 'Chóp lưỡi chạm nhẹ mép răng cửa trên kèm RUNG thanh quản',
    checklist: [
      'Đặt nhẹ chóp lưỡi giữa 2 hàm răng y hệt âm /θ/',
      'Thổi hơi đồng thời phát tiếng RUNG dây thanh ở cổ họng',
      'Nghe mềm gần giống chữ "đ/d" nhưng đầu lưỡi nằm ở kẽ răng!',
    ],
  },
  '/ŋ/': {
    pose: {
      jawOpen: 0.36,
      tip: [84, 134],
      blade: [118, 108],
      dorsum: [164, 72],
      root: [188, 136],
      lipShape: 'neutral',
    },
    voiced: true,
    velumOpen: true,
    airflow: 'nasal',
    contactPoint: { x: 162, y: 72, label: 'Cuống lưỡi chạm kín Vòm mềm (mở đường mũi)' },
    lipLabel: 'Miệng hé tự nhiên (KHÔNG ngậm môi lại!)',
    tongueZoneLabel: 'Đầu lưỡi nằm thấp phía trước; CUỐNG lưỡi nâng chạm kín vòm mềm',
    checklist: [
      'Giữ đầu lưỡi nằm thấp sau răng dưới, hai môi vẫn hé mở',
      'Nâng cao CUỐNG lưỡi phía trong chạm kín vòm họng mềm để chặn đường miệng',
      'Cho âm thanh rung ngân thoát lên qua khoang mũi ("...ng")',
    ],
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolatePose(from: ArticulatoryPose, to: ArticulatoryPose, t: number): ArticulatoryPose {
  return {
    jawOpen: lerp(from.jawOpen, to.jawOpen, t),
    tip: [lerp(from.tip[0], to.tip[0], t), lerp(from.tip[1], to.tip[1], t)],
    blade: [lerp(from.blade[0], to.blade[0], t), lerp(from.blade[1], to.blade[1], t)],
    dorsum: [lerp(from.dorsum[0], to.dorsum[0], t), lerp(from.dorsum[1], to.dorsum[1], t)],
    root: [lerp(from.root[0], to.root[0], t), lerp(from.root[1], to.root[1], t)],
    lipShape: t < 0.5 ? from.lipShape : to.lipShape,
    lipProtrude: lerp(from.lipProtrude ?? 0, to.lipProtrude ?? 0, t),
  };
}

function buildTonguePath(p: ArticulatoryPose, jawDropPx: number): string {
  const [tx, ty] = p.tip;
  const [bx, by] = p.blade;
  const [dx, dy] = p.dorsum;
  const [rx, ry] = p.root;
  const floorX = 82;
  const floorY = 148 + jawDropPx * 0.62;

  return [
    `M ${floorX} ${floorY}`,
    `Q ${tx - 4} ${ty + 14} ${tx} ${ty}`,
    `Q ${bx} ${by - 10} ${(bx + dx) * 0.5} ${(by + dy) * 0.5}`,
    `Q ${dx} ${dy - 6} ${rx} ${ry}`,
    `L 184 182`,
    `L ${floorX + 12} 176`,
    'Z',
  ].join(' ');
}

interface VocalTractDiagramProps {
  symbol: string;
  compact?: boolean;
}

export const VocalTractDiagram: React.FC<VocalTractDiagramProps> = ({
  symbol,
  compact = false,
}) => {
  const [showLabels, setShowLabels] = useState(!compact);
  const [glideT, setGlideT] = useState(1); // 0 = start of diphthong, 1 = target

  const preset = ARTICULATORY_PRESETS[symbol];

  // Smooth looping ping-pong glide animation for diphthongs
  useEffect(() => {
    if (!preset?.glideFrom) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const cycle = ((now - start) % 2400) / 2400; // 2.4s loop
      // Hold briefly at start (0..0.2), glide smoothly to end (0.2..0.75), hold at end (0.75..1)
      const t =
        cycle < 0.18
          ? 0
          : cycle < 0.72
          ? (cycle - 0.18) / 0.54
          : 1;
      setGlideT(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [symbol, preset?.glideFrom]);

  // Special Visual Schematic for Rhythm Marks (ˈ and ː)
  if (symbol === 'ˈ' || symbol === 'ː') {
    return (
      <div className="vt-rhythm-visual">
        {symbol === 'ˈ' ? (
          <svg viewBox="0 0 360 110" className="vt-rhythm-svg" role="img" aria-label="Biểu đồ nhịp nhấn trọng âm">
            <rect x="8" y="8" width="344" height="94" rx="16" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
            <circle cx="82" cy="64" r="14" fill="#CBD5E1" />
            <text x="82" y="92" textAnchor="middle" fontSize="13" fontWeight="800" fill="#64748B">ho (thấp)</text>
            <circle cx="184" cy="42" r="25" fill="#F59E0B" />
            <text x="184" y="47" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFFFFF">ˈTEL</text>
            <text x="184" y="92" textAnchor="middle" fontSize="13" fontWeight="900" fill="#B45309">Nhấn TO &amp; CAO!</text>
            <path d="M 102 60 Q 134 24 156 36" fill="none" stroke="#F59E0B" strokeWidth="3" strokeDasharray="4 3" />
            <text x="282" y="48" textAnchor="middle" fontSize="12" fontWeight="800" fill="#475569">Giống thêm</text>
            <text x="282" y="66" textAnchor="middle" fontSize="14" fontWeight="900" fill="#B45309">dấu SẮC + mở to</text>
          </svg>
        ) : (
          <svg viewBox="0 0 360 110" className="vt-rhythm-svg" role="img" aria-label="Biểu đồ ngân dài âm hai chấm">
            <rect x="8" y="8" width="344" height="94" rx="16" fill="#F0FDF4" stroke="#86EFAC" strokeWidth="2" />
            <rect x="28" y="34" width="64" height="26" rx="13" fill="#CBD5E1" />
            <text x="60" y="51" textAnchor="middle" fontSize="12" fontWeight="800" fill="#334155">/ɪ/ ngắn</text>
            <text x="60" y="82" textAnchor="middle" fontSize="12" fontWeight="700" fill="#64748B">ship (1 nhịp)</text>

            <rect x="136" y="34" width="192" height="26" rx="13" fill="#10B981" />
            <text x="232" y="51" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">/iː/ ━━ ngân dài gấp đôi ━━</text>
            <text x="232" y="82" textAnchor="middle" fontSize="12" fontWeight="800" fill="#065F46">sheep (giữ nguyên môi &amp; lưỡi ngân hơi)</text>
          </svg>
        )}
      </div>
    );
  }

  if (!preset) return null;

  const activePose = preset.glideFrom
    ? interpolatePose(preset.glideFrom, preset.pose, glideT)
    : preset.pose;

  const jawDropPx = activePose.jawOpen * 22;
  const protrude = activePose.lipProtrude ?? 0;
  const tonguePath = buildTonguePath(activePose, jawDropPx);
  const ghostStartPath = preset.glideFrom
    ? buildTonguePath(preset.glideFrom, preset.glideFrom.jawOpen * 22)
    : null;

  const renderFrontLipsSvg = (lipShape: LipShapeKind) => (
    <svg
      viewBox="0 0 120 96"
      className="vt-front-lips-svg"
      role="img"
      aria-label={`Khẩu hình môi nhìn thẳng của âm ${symbol}`}
    >
      {/* Soft cheek background */}
      <rect x="4" y="4" width="112" height="88" rx="18" fill="#FFF7FA" stroke="#FBCFE8" strokeWidth="1.5" />

      {lipShape === 'spread' && (
        <g>
          {/* Wide smiling spread lips (/iː/, /s/) */}
          <path d="M 18 48 Q 60 32 102 48 Q 60 66 18 48 Z" fill="#FB7185" />
          <path d="M 24 48 Q 60 43 96 48 Q 60 54 24 48 Z" fill="#FFFFFF" />
          {/* Outward arrows showing corner spread */}
          <path d="M 15 48 L 8 48 M 11 44 L 7 48 L 11 52" stroke="#BE185D" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 105 48 L 112 48 M 109 44 L 113 48 L 109 52" stroke="#BE185D" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {(lipShape === 'protruded' || lipShape === 'rounded') && (
        <g>
          {/* Rounded / Protruded lips (/uː, ɔː, ʃ, tʃ, dʒ/) */}
          <ellipse
            cx="60"
            cy="48"
            rx={lipShape === 'protruded' ? 22 : 28}
            ry={lipShape === 'protruded' ? 20 : 18}
            fill="#FB7185"
          />
          <ellipse
            cx="60"
            cy="48"
            rx={lipShape === 'protruded' ? 10 : 15}
            ry={lipShape === 'protruded' ? 9 : 8}
            fill="#3B1D2A"
          />
          <circle cx="60" cy="48" r={lipShape === 'protruded' ? 26 : 31} fill="none" stroke="#F43F5E" strokeWidth="1.5" strokeDasharray="3 3" />
        </g>
      )}

      {lipShape === 'open-wide' && (
        <g>
          {/* Wide vertical jaw drop (/æ, ɑː/) */}
          <ellipse cx="60" cy="50" rx="34" ry="26" fill="#FB7185" />
          <ellipse cx="60" cy="50" rx="25" ry="18" fill="#4A1D2F" />
          <rect x="44" y="33" width="32" height="5" rx="2" fill="#FFFFFF" />
          <ellipse cx="60" cy="61" rx="16" ry="6" fill="#FDA4AF" />
        </g>
      )}

      {lipShape === 'interdental' && (
        <g>
          {/* Tongue tip visible between upper & lower teeth (/θ, ð/) */}
          <path d="M 22 48 Q 60 30 98 48 Q 60 68 22 48 Z" fill="#FB7185" />
          <path d="M 30 48 Q 60 39 90 48 Q 60 58 30 48 Z" fill="#4A1D2F" />
          <rect x="40" y="40" width="40" height="6" rx="2" fill="#FFFFFF" />
          {/* Cute pink tongue tip peeking under upper teeth */}
          <ellipse cx="60" cy="49" rx="15" ry="5.5" fill="#FF8FAB" stroke="#E11D48" strokeWidth="1.2" />
        </g>
      )}

      {lipShape === 'neutral' && (
        <g>
          {/* Relaxed slightly parted neutral lips (/ə, ɪ, ʌ, ŋ/) */}
          <path d="M 24 48 Q 60 35 96 48 Q 60 62 24 48 Z" fill="#FB7185" />
          <path d="M 32 48 Q 60 44 88 48 Q 60 53 32 48 Z" fill="#4A1D2F" />
        </g>
      )}
    </svg>
  );

  return (
    <div className={`vt-container ${compact ? 'vt-container--compact' : ''}`}>
      <div className="vt-stage-grid">
        {/* 1. MIDSAGITTAL SIDE CROSS-SECTION (Lưỡi • Vòm miệng • Luồng hơi • Thanh quản) */}
        <div className="vt-side-panel">
          <div className="vt-panel-head">
            <span className="vt-panel-title">
              🔬 Mặt cắt dọc: Vị trí Lưỡi &amp; Luồng hơi ({symbol})
            </span>
            {!compact && (
              <button
                type="button"
                className="vt-toggle-labels-btn"
                onClick={() => setShowLabels((s) => !s)}
              >
                {showLabels ? 'Ẩn chú thích' : 'Hiện chú thích'}
              </button>
            )}
          </div>

          <svg
            viewBox="0 0 260 210"
            className="vt-midsagittal-svg"
            role="img"
            aria-label={`Sơ đồ mặt cắt dọc vị trí đặt lưỡi cho âm ${symbol}`}
          >
            {/* Background Card */}
            <rect x="2" y="2" width="256" height="206" rx="18" fill="#F8FAFC" />

            {/* Nasal Cavity Passage (Khoang mũi phía trên vòm miệng) */}
            <path
              d="M 52 52 Q 112 22 178 38 Q 204 48 206 94 L 188 94 Q 186 64 166 56 Q 116 42 58 62 Z"
              fill={preset.velumOpen ? '#E0F2FE' : '#F1F5F9'}
              stroke="#CBD5E1"
              strokeWidth="1.3"
            />

            {/* Oral & Pharyngeal Cavity Background (Khoang miệng & họng) */}
            <path
              d={`M ${54 - protrude} 88 Q 84 74 122 58 Q 168 58 188 94 L 198 192 L 154 192 L 82 ${
                156 + jawDropPx * 0.65
              } L ${54 - protrude} ${116 + jawDropPx} Z`}
              fill="#FFF1F2"
            />

            {/* Upper Nose, Upper Lip, Alveolar Ridge, Hard Palate & Soft Palate (Velum) */}
            <path
              d={
                preset.velumOpen
                  ? // Velum lowered to open nasal airflow (/ŋ/)
                    `M 44 26 L 34 56 Q 34 64 48 66 L ${48 - protrude} 84 Q ${58 - protrude} 92 66 86 L 74 84 Q 84 79 94 70 Q 124 54 156 62 Q 168 68 164 84`
                  : // Velum raised sealing nasal passage (all oral sounds)
                    `M 44 26 L 34 56 Q 34 64 48 66 L ${48 - protrude} 84 Q ${58 - protrude} 92 66 86 L 74 84 Q 84 79 94 70 Q 126 54 162 62 Q 182 66 188 80`
              }
              fill="none"
              stroke="#94A3B8"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Upper Lip Cushion */}
            <ellipse
              cx={52 - protrude}
              cy={84}
              rx={7 + protrude * 0.25}
              ry={6}
              fill="#FB7185"
            />

            {/* Upper Incisor Tooth (Răng cửa trên) */}
            <path
              d="M 65 82 L 72 82 L 70 97 Q 67 100 65 97 Z"
              fill="#FFFFFF"
              stroke="#64748B"
              strokeWidth="1.5"
            />

            {/* Lower Jaw, Chin & Lower Lip (moves down with jawDropPx) */}
            <path
              d={`M ${48 - protrude} ${112 + jawDropPx} Q ${42 - protrude} ${
                132 + jawDropPx
              } 66 ${156 + jawDropPx * 0.72} L 128 188`}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <ellipse
              cx={53 - protrude}
              cy={113 + jawDropPx}
              rx={7 + protrude * 0.25}
              ry={6}
              fill="#FB7185"
            />

            {/* Lower Incisor Tooth (Răng cửa dưới) */}
            <path
              d={`M 66 ${114 + jawDropPx} L 73 ${114 + jawDropPx} L 71 ${
                101 + jawDropPx
              } Q 68 ${99 + jawDropPx} 66 ${101 + jawDropPx} Z`}
              fill="#FFFFFF"
              stroke="#64748B"
              strokeWidth="1.5"
            />

            {/* Ghost Starting Tongue Contour for Diphthongs */}
            {ghostStartPath && (
              <path
                d={ghostStartPath}
                fill="none"
                stroke="#F472B6"
                strokeWidth="2"
                strokeDasharray="4 3"
                opacity="0.65"
              />
            )}

            {/* MAIN SCULPTED TONGUE BODY */}
            <path
              d={tonguePath}
              fill="url(#tongueGrad)"
              stroke="#E11D48"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />

            {/* Diphthong Glide Direction Arrow */}
            {preset.glideFrom && (
              <g>
                <line
                  x1={preset.glideFrom.blade[0]}
                  y1={preset.glideFrom.blade[1]}
                  x2={preset.pose.blade[0]}
                  y2={preset.pose.blade[1]}
                  stroke="#7C3AED"
                  strokeWidth="2.5"
                  strokeDasharray="3 2"
                />
                <circle
                  cx={preset.pose.blade[0]}
                  cy={preset.pose.blade[1]}
                  r="4"
                  fill="#7C3AED"
                />
              </g>
            )}

            {/* Airflow Stream Visualization */}
            {preset.airflow === 'nasal' ? (
              <path
                d="M 178 102 Q 178 52 132 45 Q 84 42 26 56"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="2.6"
                strokeDasharray="5 3"
                markerEnd="url(#airArrow)"
              />
            ) : preset.airflow === 'interdental-hiss' ? (
              <path
                d="M 134 90 Q 94 86 64 95 L 22 95"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="2.6"
                strokeDasharray="4 3"
                markerEnd="url(#airArrow)"
              />
            ) : (
              <path
                d={`M 146 88 Q 104 78 ${48 - protrude} ${96 + jawDropPx * 0.35} L 18 ${
                  96 + jawDropPx * 0.35
                }`}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="2.4"
                strokeDasharray="5 3"
                markerEnd="url(#airArrow)"
              />
            )}

            {/* Highlighted Contact / Constriction Point */}
            {preset.contactPoint && (
              <g>
                <circle
                  cx={preset.contactPoint.x}
                  cy={preset.contactPoint.y}
                  r="8"
                  fill="rgba(245, 158, 11, 0.28)"
                />
                <circle
                  cx={preset.contactPoint.x}
                  cy={preset.contactPoint.y}
                  r="4.2"
                  fill="#F59E0B"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* Vocal Folds (Thanh quản ở cổ họng): Vibrating Waves vs Silent */}
            {preset.voiced ? (
              <g transform="translate(188, 178)">
                <rect x="-16" y="-11" width="58" height="20" rx="10" fill="#FFE4E6" stroke="#FB7185" strokeWidth="1.5" />
                <path
                  d="M -9 -1 L -5 -6 L -1 4 L 3 -6 L 7 4 L 11 -1"
                  fill="none"
                  stroke="#E11D48"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <text x="25" y="3" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#BE123C">
                  RUNG
                </text>
              </g>
            ) : (
              <g transform="translate(188, 178)">
                <rect x="-16" y="-11" width="64" height="20" rx="10" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
                <text x="16" y="3" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">
                  KHÔNG RUNG
                </text>
              </g>
            )}

            {/* Optional Anatomical Landmark Labels */}
            {showLabels && (
              <g fontSize="9.2" fontWeight="800" fill="#475569">
                <text x="64" y="75" textAnchor="middle">Răng</text>
                <text x="94" y="61" textAnchor="middle">Gờ lợi</text>
                <text x="134" y="50" textAnchor="middle">Vòm cứng</text>
                <text x="182" y="58" textAnchor="start">Vòm mềm</text>
                <text
                  x={activePose.blade[0] + 10}
                  y={Math.min(168, activePose.blade[1] + 28)}
                  textAnchor="middle"
                  fill="#9F1239"
                  fontWeight="900"
                >
                  Lưỡi
                </text>
              </g>
            )}

            <defs>
              <linearGradient id="tongueGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF8FAB" />
                <stop offset="100%" stopColor="#FB7185" />
              </linearGradient>
              <marker
                id="airArrow"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0EA5E9" />
              </marker>
            </defs>
          </svg>
        </div>

        {/* 2. FRONT LIP VIEW + STEP-BY-STEP ARTICULATION CHECKLIST */}
        {!compact && (
          <div className="vt-right-guide">
            <div className="vt-lips-card">
              <div className="vt-lips-svg-wrap">{renderFrontLipsSvg(activePose.lipShape)}</div>
              <div className="vt-lips-meta">
                <span className="vt-zone-badge">👄 Khẩu hình môi nhìn thẳng</span>
                <strong>{preset.lipLabel}</strong>
                <span className="vt-voicing-pill">
                  {preset.voiced
                    ? '〰️ Hữu thanh: Chạm tay lên cổ thấy RUNG'
                    : '💨 Vô thanh: Chỉ có hơi gió, cổ KHÔNG rung'}
                </span>
              </div>
            </div>

            <div className="vt-checklist-box">
              <div className="vt-checklist-head">
                🎯 <strong>3 bước đặt lưỡi chuẩn ({preset.tongueZoneLabel}):</strong>
              </div>
              <ol className="vt-checklist">
                {preset.checklist.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>

      {compact && (
        <div className="vt-compact-caption">
          <span>👅 {preset.tongueZoneLabel}</span>
          <span>{preset.voiced ? '〰️ Cổ RUNG' : '💨 Cổ KHÔNG rung'}</span>
        </div>
      )}
    </div>
  );
};
