import type { Exercise } from '../types/database';

export const SEED_EXERCISES: Exercise[] = [
  // CHEST
  {
    id: 'barbell-bench-press',
    name: 'Barbell Bench Press',
    muscle_group: 'Chest',
    primary_muscles: ['chest'],
    secondary_muscles: ['front_delts', 'triceps'],
    equipment: 'Barbell',
    instructions:
      '• Khép bả vai xuống ghế, ưỡn ngực nhẹ.\n• Hạ tạ có kiểm soát chạm nhẹ ngang giữa ngực.\n• Đẩy mạnh lên theo đường hơi chéo về phía mặt.',
    default_rest_seconds: 150,
    is_custom: false,
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Incline Dumbbell Press',
    muscle_group: 'Chest',
    primary_muscles: ['chest'],
    secondary_muscles: ['front_delts', 'triceps'],
    equipment: 'Dumbbell',
    instructions:
      '• Chỉnh ghế dốc lên 30–45 độ.\n• Cùi chỏ hơi khép vào thân (góc ~45°) để bảo vệ vai.\n• Hạ sâu căng ngực trên rồi đẩy lên.',
    default_rest_seconds: 120,
    is_custom: false,
  },
  {
    id: 'cable-chest-fly',
    name: 'Cable Chest Fly',
    muscle_group: 'Chest',
    primary_muscles: ['chest'],
    secondary_muscles: ['front_delts'],
    equipment: 'Cable',
    instructions:
      '• Bước 1 chân lên trước giữ thăng bằng, hơi gập cùi chỏ cố định.\n• Ép hai tay vào nhau trước ngực và siết cơ ngực 1 giây.\n• Trả tay về chậm rãi.',
    default_rest_seconds: 90,
    is_custom: false,
  },
  {
    id: 'pec-deck-machine',
    name: 'Pec Deck Fly (Machine)',
    muscle_group: 'Chest',
    primary_muscles: ['chest'],
    secondary_muscles: ['front_delts'],
    equipment: 'Machine',
    instructions:
      '• Chỉnh ghế sao cho tay cầm ngang giữa ngực.\n• Ép hai cánh tay vào giữa, giữ lưng áp sát đệm.',
    default_rest_seconds: 90,
    is_custom: false,
  },
  {
    id: 'chest-dips',
    name: 'Chest Dips',
    muscle_group: 'Chest',
    primary_muscles: ['chest'],
    secondary_muscles: ['triceps', 'front_delts'],
    equipment: 'Bodyweight',
    instructions:
      '• Hơi đổ người về phía trước và mở nhẹ cùi chỏ.\n• Hạ xuống đến khi vai ngang cùi chỏ rồi đẩy lên.',
    default_rest_seconds: 120,
    is_custom: false,
  },

  // BACK
  {
    id: 'pull-ups',
    name: 'Pull Ups',
    muscle_group: 'Back',
    primary_muscles: ['lats'],
    secondary_muscles: ['upper_back', 'biceps', 'forearms'],
    equipment: 'Bodyweight',
    instructions:
      '• Nắm xà rộng hơn vai một chút.\n• Kéo cùi chỏ xuống hướng về hông để kích hoạt xô.\n• Hạ xuống duỗi hết tay có kiểm soát.',
    default_rest_seconds: 120,
    is_custom: false,
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    muscle_group: 'Back',
    primary_muscles: ['lats'],
    secondary_muscles: ['upper_back', 'biceps'],
    equipment: 'Cable',
    instructions:
      '• Khóa đùi chắc dưới đệm, hơi ngả lưng ~15°.\n• Kéo thanh đòn xuống phần ngực trên, siết xô.\n• Không dùng đà lắc lưng.',
    default_rest_seconds: 90,
    is_custom: false,
  },
  {
    id: 'barbell-bent-over-row',
    name: 'Barbell Bent-Over Row',
    muscle_group: 'Back',
    primary_muscles: ['upper_back', 'lats'],
    secondary_muscles: ['lower_back', 'biceps', 'rear_delts'],
    equipment: 'Barbell',
    instructions:
      '• Gập hông giữ lưng thẳng tự nhiên (~45°).\n• Kéo thanh tạ về phía bụng dưới, ép chặt bả vai.',
    default_rest_seconds: 120,
    is_custom: false,
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Cable Row',
    muscle_group: 'Back',
    primary_muscles: ['upper_back', 'lats'],
    secondary_muscles: ['biceps', 'rear_delts'],
    equipment: 'Cable',
    instructions:
      '• Ngồi thẳng lưng, kéo tay cầm về phía bụng.\n• Duỗi hết bả vai về trước ở cuối pha hạ.',
    default_rest_seconds: 90,
    is_custom: false,
  },
  {
    id: 'single-arm-dumbbell-row',
    name: 'Single-Arm Dumbbell Row',
    muscle_group: 'Back',
    primary_muscles: ['lats'],
    secondary_muscles: ['upper_back', 'biceps'],
    equipment: 'Dumbbell',
    instructions:
      '• Chống 1 tay và 1 gối lên ghế, giữ lưng song song mặt sàn.\n• Kéo tạ theo đường vòng cung về phía hông.',
    default_rest_seconds: 90,
    is_custom: false,
  },
  {
    id: 'conventional-deadlift',
    name: 'Conventional Deadlift',
    muscle_group: 'Back',
    primary_muscles: ['lower_back', 'hamstrings', 'glutes'],
    secondary_muscles: ['upper_back', 'quads', 'forearms'],
    equipment: 'Barbell',
    instructions:
      '• Thanh tạ sát ống đồng, hít sâu gồng core (brace).\n• Đạp mạnh gót chân xuống sàn, kéo tạ sát người đứng thẳng dậy.',
    default_rest_seconds: 180,
    is_custom: false,
  },

  // LEGS
  {
    id: 'barbell-squat',
    name: 'Barbell Back Squat',
    muscle_group: 'Legs',
    primary_muscles: ['quads', 'glutes'],
    secondary_muscles: ['hamstrings', 'lower_back', 'abs'],
    equipment: 'Barbell',
    instructions:
      '• Đặt thanh tạ chắc trên cầu vai, chân rộng ngang vai.\n• Gồng bụng, đẩy hông ra sau và hạ xuống đến khi đùi song song sàn hoặc sâu hơn.',
    default_rest_seconds: 180,
    is_custom: false,
  },
  {
    id: 'leg-press',
    name: 'Leg Press',
    muscle_group: 'Legs',
    primary_muscles: ['quads', 'glutes'],
    secondary_muscles: ['hamstrings'],
    equipment: 'Machine',
    instructions:
      '• Lưng dưới luôn áp sát đệm ghế, không nhấc mông.\n• Hạ sâu hết biên độ an toàn rồi đạp lên không khóa khớp gối.',
    default_rest_seconds: 120,
    is_custom: false,
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift (RDL)',
    muscle_group: 'Legs',
    primary_muscles: ['hamstrings', 'glutes'],
    secondary_muscles: ['lower_back'],
    equipment: 'Barbell',
    instructions:
      '• Gối hơi chùng cố định, đẩy hông ra sau hết mức.\n• Hạ tạ sát đùi đến ngang ống đồng khi thấy căng đùi sau thì kéo hông về.',
    default_rest_seconds: 120,
    is_custom: false,
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    muscle_group: 'Legs',
    primary_muscles: ['quads', 'glutes'],
    secondary_muscles: ['hamstrings'],
    equipment: 'Dumbbell',
    instructions:
      '• Gác mu bàn chân sau lên ghế, hơi đổ thân người về trước để ăn mông hoặc giữ thẳng để ăn đùi trước.\n• Hạ gối sau gần chạm sàn rồi đạp lên.',
    default_rest_seconds: 90,
    is_custom: false,
  },
  {
    id: 'leg-extension',
    name: 'Leg Extension',
    muscle_group: 'Legs',
    primary_muscles: ['quads'],
    secondary_muscles: [],
    equipment: 'Machine',
    instructions:
      '• Đá chân lên hết cỡ và giữ siết đùi trước 1 giây ở đỉnh.\n• Hạ xuống chậm rãi có kiểm soát.',
    default_rest_seconds: 75,
    is_custom: false,
  },
  {
    id: 'seated-leg-curl',
    name: 'Seated / Lying Leg Curl',
    muscle_group: 'Legs',
    primary_muscles: ['hamstrings'],
    secondary_muscles: ['calves'],
    equipment: 'Machine',
    instructions:
      '• Khóa đùi chắc vào đệm, cuộn gót chân về phía mông.\n• Kiểm soát pha trả tạ về.',
    default_rest_seconds: 75,
    is_custom: false,
  },
  {
    id: 'standing-calf-raise',
    name: 'Standing Calf Raise',
    muscle_group: 'Legs',
    primary_muscles: ['calves'],
    secondary_muscles: [],
    equipment: 'Machine',
    instructions:
      '• Hạ gót chân sâu hết mức để giãn bắp chuối 1 giây.\n• Nhón lên tối đa và giữ 1 giây ở đỉnh.',
    default_rest_seconds: 60,
    is_custom: false,
  },

  // SHOULDERS
  {
    id: 'overhead-barbell-press',
    name: 'Overhead Press (OHP)',
    muscle_group: 'Shoulders',
    primary_muscles: ['front_delts'],
    secondary_muscles: ['side_delts', 'triceps', 'abs'],
    equipment: 'Barbell',
    instructions:
      '• Gồng bụng và mông, không ưỡn quá mức lưng dưới.\n• Đẩy thanh tạ thẳng lên qua đầu, đầu hơi đưa về trước khi tạ qua trán.',
    default_rest_seconds: 150,
    is_custom: false,
  },
  {
    id: 'seated-dumbbell-shoulder-press',
    name: 'Seated Dumbbell Shoulder Press',
    muscle_group: 'Shoulders',
    primary_muscles: ['front_delts', 'side_delts'],
    secondary_muscles: ['triceps'],
    equipment: 'Dumbbell',
    instructions:
      '• Ngồi tựa lưng thẳng, cùi chỏ hơi đưa về trước thân (~30°).\n• Đẩy lên gần chạm nhau trên đỉnh đầu.',
    default_rest_seconds: 120,
    is_custom: false,
  },
  {
    id: 'dumbbell-lateral-raise',
    name: 'Dumbbell Lateral Raise',
    muscle_group: 'Shoulders',
    primary_muscles: ['side_delts'],
    secondary_muscles: ['upper_back'],
    equipment: 'Dumbbell',
    instructions:
      '• Hơi đổ người về trước nhẹ, nâng tạ sang ngang theo hướng cùi chỏ dẫn đường.\n• Không nhún cầu vai quá cao.',
    default_rest_seconds: 60,
    is_custom: false,
  },
  {
    id: 'cable-lateral-raise',
    name: 'Cable Lateral Raise',
    muscle_group: 'Shoulders',
    primary_muscles: ['side_delts'],
    secondary_muscles: [],
    equipment: 'Cable',
    instructions:
      '• Đặt ròng rọc ngang cổ tay, kéo dây sang ngang giúp giữ lực căng liên tục ở vai giữa.',
    default_rest_seconds: 60,
    is_custom: false,
  },
  {
    id: 'face-pull',
    name: 'Face Pull',
    muscle_group: 'Shoulders',
    primary_muscles: ['rear_delts', 'upper_back'],
    secondary_muscles: ['biceps'],
    equipment: 'Cable',
    instructions:
      '• Kéo dây thừng về phía trán/mắt, đồng thời xoay ngoài vai (tay tạo dáng double biceps).',
    default_rest_seconds: 60,
    is_custom: false,
  },

  // BICEPS
  {
    id: 'barbell-bicep-curl',
    name: 'Barbell / EZ-Bar Curl',
    muscle_group: 'Biceps',
    primary_muscles: ['biceps'],
    secondary_muscles: ['forearms'],
    equipment: 'Barbell',
    instructions:
      '• Cùi chỏ cố định sát bên hông, cuộn tạ lên siết nhị đầu.\n• Không vung lưng lấy đà.',
    default_rest_seconds: 75,
    is_custom: false,
  },
  {
    id: 'incline-dumbbell-curl',
    name: 'Incline Dumbbell Curl',
    muscle_group: 'Biceps',
    primary_muscles: ['biceps'],
    secondary_muscles: ['forearms'],
    equipment: 'Dumbbell',
    instructions:
      '• Ngồi ghế dốc 45°, thả tay thẳng xuống sau thân để kéo giãn đầu dài bắp tay trước.\n• Cuộn lên không đưa cùi chỏ ra trước.',
    default_rest_seconds: 75,
    is_custom: false,
  },
  {
    id: 'hammer-curl',
    name: 'Dumbbell Hammer Curl',
    muscle_group: 'Biceps',
    primary_muscles: ['biceps', 'forearms'],
    secondary_muscles: [],
    equipment: 'Dumbbell',
    instructions:
      '• Cầm tạ kiểu trung tính (lòng bàn tay hướng vào nhau), cuộn lên nhắm vào brachialis và cẳng tay.',
    default_rest_seconds: 60,
    is_custom: false,
  },

  // TRICEPS
  {
    id: 'tricep-rope-pushdown',
    name: 'Tricep Rope Pushdown',
    muscle_group: 'Triceps',
    primary_muscles: ['triceps'],
    secondary_muscles: [],
    equipment: 'Cable',
    instructions:
      '• Ép cùi chỏ sát thân người, đẩy dây xuống và tách nhẹ 2 đầu dây ở đáy để siết tay sau.',
    default_rest_seconds: 60,
    is_custom: false,
  },
  {
    id: 'overhead-cable-tricep-ext',
    name: 'Overhead Cable Tricep Extension',
    muscle_group: 'Triceps',
    primary_muscles: ['triceps'],
    secondary_muscles: [],
    equipment: 'Cable',
    instructions:
      '• Quay lưng lại máy cáp, đưa tay qua đầu duỗi thẳng để kéo giãn tối đa đầu dài tay sau.',
    default_rest_seconds: 75,
    is_custom: false,
  },
  {
    id: 'ez-bar-skullcrusher',
    name: 'Skullcrusher (Lying Tricep Ext)',
    muscle_group: 'Triceps',
    primary_muscles: ['triceps'],
    secondary_muscles: [],
    equipment: 'Barbell',
    instructions:
      '• Nằm ngửa trên ghế phẳng, hạ thanh tạ về phía sau đỉnh đầu rồi duỗi tay sau đẩy lên.',
    default_rest_seconds: 90,
    is_custom: false,
  },

  // CORE
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg Raise',
    muscle_group: 'Core',
    primary_muscles: ['abs'],
    secondary_muscles: ['forearms'],
    equipment: 'Bodyweight',
    instructions:
      '• Treo người trên xà, cuộn xương chậu lên trên (không chỉ đá chân thẳng) để ăn vào cơ bụng.',
    default_rest_seconds: 60,
    is_custom: false,
  },
  {
    id: 'cable-crunch',
    name: 'Kneeling Cable Crunch',
    muscle_group: 'Core',
    primary_muscles: ['abs'],
    secondary_muscles: [],
    equipment: 'Cable',
    instructions:
      '• Quỳ gối giữ hông cố định, gập cột sống kéo cùi chỏ về phía đùi.',
    default_rest_seconds: 60,
    is_custom: false,
  },
];
