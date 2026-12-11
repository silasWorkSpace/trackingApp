declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  method?: string;
  body?: {
    imageBase64?: unknown;
    mimeType?: unknown;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

interface AnalyzedFoodResult {
  food_name: string;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

const PROMPT = `Bạn là chuyên gia dinh dưỡng AI. Hãy phân tích hình ảnh được gửi lên và trả về đúng 1 JSON object duy nhất với các trường:
{
  "food_name": string,
  "grams": number,
  "calories": number,
  "protein_g": number,
  "carbs_g": number,
  "fat_g": number
}

Xử lý theo 2 trường hợp:
(a) Ảnh đĩa thức ăn / món ăn: Ước lượng tổng khối lượng (grams) và gộp toàn bộ thành 1 món ăn đại diện (food_name bằng tiếng Việt tự nhiên, ví dụ "Cơm gà xối mỡ", "Phở bò tái"), cùng tổng calories, protein_g, carbs_g, fat_g.
(b) Ảnh bảng thành phần dinh dưỡng (Nutrition Facts / nhãn bao bì thực phẩm): Đọc chính xác giá trị dinh dưỡng theo 1 khẩu phần (serving) hoặc theo 100g ghi trên nhãn (nếu nhãn ghi theo 100g thì grams = 100, nếu ghi theo serving có khối lượng thì dùng khối lượng serving đó). Đặt food_name là tên sản phẩm/thực phẩm trên nhãn (hoặc mô tả ngắn gọn bằng tiếng Việt nếu không thấy tên).

Quy tắc:
- Tất cả các số (grams, calories, protein_g, carbs_g, fat_g) phải là số >= 0, làm tròn hợp lý.
- Chỉ trả về JSON hợp lệ, không kèm markdown hay giải thích.`;

function toNonNegativeNumber(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 10) / 10;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY chưa được cấu hình trên Vercel.' });
    return;
  }

  const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';

  if (!imageBase64 || !mimeType) {
    res.status(400).json({ error: 'Thiếu imageBase64 hoặc mimeType.' });
    return;
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              {
                inlineData: {
                  mimeType,
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    const data = (await geminiRes.json()) as GeminiResponse;

    if (!geminiRes.ok) {
      res.status(502).json({
        error: data?.error?.message || `Gemini API lỗi (${geminiRes.status}).`,
      });
      return;
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      res.status(502).json({ error: 'Gemini không trả về dữ liệu phân tích.' });
      return;
    }

    const parsed = JSON.parse(rawText) as Partial<AnalyzedFoodResult>;
    const result: AnalyzedFoodResult = {
      food_name:
        typeof parsed.food_name === 'string' && parsed.food_name.trim()
          ? parsed.food_name.trim()
          : 'Món ăn chưa xác định',
      grams: Math.round(toNonNegativeNumber(parsed.grams)),
      calories: Math.round(toNonNegativeNumber(parsed.calories)),
      protein_g: toNonNegativeNumber(parsed.protein_g),
      carbs_g: toNonNegativeNumber(parsed.carbs_g),
      fat_g: toNonNegativeNumber(parsed.fat_g),
    };

    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi phân tích ảnh.';
    res.status(500).json({ error: message });
  }
}
