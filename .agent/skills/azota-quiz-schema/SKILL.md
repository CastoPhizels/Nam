---
name: azota-quiz-schema
description: Chuẩn hóa cứng JSON Schema cho đề thi trực tuyến Azonam 1.0 (hỗ trợ Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý chống học vẹt đảo từ khóa, Trả lời ngắn, công thức LaTeX KaTeX) và quy trình tự động chuyển đổi ảnh/PDF đề cương người dùng gửi trong chat thành file JSON trong public/data/ kèm cập nhật public/data/index.json. Kích hoạt skill này bất cứ khi nào tạo mới, chỉnh sửa, kiểm tra JSON đề thi hoặc khi người dùng thả ảnh/PDF đề thi, đề cương vào khung chat.
---

# Azonam 1.0 Quiz JSON Schema & Quy trình Chuyển đổi Đề thi

Skill này khóa cứng cấu trúc dữ liệu đề thi của dự án **Azonam 1.0**, đảm bảo sự tách biệt tuyệt đối giữa **Khung Web (Quiz Engine)** và **Dữ liệu Đề thi (JSON)**. Mọi đề thi tạo thủ công qua Agent, nhập qua JSON, trích xuất bằng Gemini API hay lưu trên Supabase đều BẮT BUỘC tuân thủ đặc tả này.

---

## 1. Cấu trúc Tổng thể Đề thi (`AzonamExam`)

Một đề thi hợp lệ là một đối tượng JSON UTF-8 có cấu trúc gốc như sau:

```json
{
  "schemaVersion": "1.0",
  "id": "vat-ly-12-dao-dong-de-01",
  "title": "Đề ôn tập Chương 1: Dao động cơ - Đề số 01",
  "subject": "Vật lý",
  "timeLimitMinutes": 50,
  "author": "Thầy Nam",
  "description": "Đề chuẩn cấu trúc THPT 2025 gồm 3 phần: Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý và Trả lời ngắn.",
  "scoring": {
    "mcqPointsEach": 0.25,
    "shortAnswerPointsEach": 0.5,
    "trueFalseStepPoints": {
      "1": 0.1,
      "2": 0.25,
      "3": 0.5,
      "4": 1.0
    },
    "normalizeToTen": true
  },
  "questions": []
}
```

### Đặc tả Metadata Đề thi

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `schemaVersion` | `"1.0"` | Tùy chọn (mặc định `"1.0"`) | Phiên bản schema đề thi Azonam. |
| `id` | `string` | **Bắt buộc** | Định danh duy nhất dạng `kebab-case` không dấu (khớp với tên file `[id].json`). |
| `title` | `string` | **Bắt buộc** | Tên hiển thị đầy đủ của đề thi. |
| `subject` | `string` | **Bắt buộc** | Tên môn học chuẩn (ví dụ: `"Toán học"`, `"Vật lý"`, `"Hóa học"`, `"Sinh học"`, `"Tiếng Anh"`, `"Lịch sử"`, `"Địa lý"`, `"Tin học"`, `"Tổng hợp"`). |
| `timeLimitMinutes` | `number` | **Bắt buộc** | Thời gian làm bài tính bằng phút (số nguyên dương, từ `1` đến `300`). |
| `author` | `string` | Tùy chọn | Tên giáo viên / người biên soạn đề. |
| `description` | `string` | Tùy chọn | Mô tả ngắn gọn phạm vi kiến thức hoặc ghi chú đề thi. |
| `scoring` | `object` | Tùy chọn | Cấu hình điểm tùy chỉnh. Nếu bỏ qua, Engine tự động áp dụng chuẩn THPT 2025 (`mcq = 0.25`, `true_false` bậc thang `0.1 / 0.25 / 0.5 / 1.0`, `short_answer = 0.5`) và quy đổi về thang 10. |
| `questions` | `Question[]` | **Bắt buộc** | Mảng chứa ít nhất 1 câu hỏi thuộc 1 trong 3 dạng chuẩn bên dưới. |

---

## 2. Ba Dạng Câu hỏi Chuẩn (`questions[]`)

### 2.1. Dạng 1: Trắc nghiệm 4 lựa chọn (`type: "mcq"`)

```json
{
  "id": "q1",
  "type": "mcq",
  "prompt": "Một chất điểm dao động điều hòa có phương trình $x = 5\\cos(4\\pi t + \\frac{\\pi}{3})\\text{ (cm)}$. Chu kỳ dao động của chất điểm là:",
  "image": null,
  "points": 0.25,
  "options": [
    { "id": "A", "text": "$T = 0{,}5\\text{ s}$", "image": null },
    { "id": "B", "text": "$T = 2\\text{ s}$", "image": null },
    { "id": "C", "text": "$T = 0{,}25\\text{ s}$", "image": null },
    { "id": "D", "text": "$T = 4\\text{ s}$", "image": null }
  ],
  "correctOptionId": "A",
  "explanation": "Từ phương trình ta có $\\omega = 4\\pi\\text{ rad/s} \\Rightarrow T = \\dfrac{2\\pi}{\\omega} = \\dfrac{2\\pi}{4\\pi} = 0{,}5\\text{ s}$."
}
```

- `options`: Bắt buộc gồm đúng **4 phương án** với `id` lần lượt là `"A"`, `"B"`, `"C"`, `"D"`.
- `correctOptionId`: Một trong 4 giá trị `"A" | "B" | "C" | "D"`.
- `image`: Đường dẫn ảnh minh họa (ví dụ `"/images/vat-ly-de-1-q1.png"` hoặc URL HTTPS) hoặc `null` / bỏ trống.

---

### 2.2. Dạng 2: Trắc nghiệm Đúng/Sai 4 ý & Chống học vẹt (`type: "true_false"`)

```json
{
  "id": "q2",
  "type": "true_false",
  "prompt": "Cho hàm số $y = f(x) = x^3 - 3x + 2$ có đồ thị $(C)$. Xét tính đúng/sai của các mệnh đề sau:",
  "image": null,
  "points": 1.0,
  "statements": [
    {
      "id": "a",
      "original": {
        "text": "Hàm số đồng biến trên khoảng $(1; +\\infty)$.",
        "isTrue": true
      },
      "flipped": {
        "text": "Hàm số nghịch biến trên khoảng $(1; +\\infty)$.",
        "isTrue": false,
        "highlight": "nghịch biến",
        "correction": "đồng biến"
      },
      "explanation": "Ta có $f'(x) = 3x^2 - 3 = 3(x - 1)(x + 1)$. Với mọi $x \\in (1; +\\infty)$ thì $f'(x) > 0$ nên hàm số đồng biến trên $(1; +\\infty)$."
    },
    {
      "id": "b",
      "original": {
        "text": "Hàm số đạt cực tiểu tại $x = -1$.",
        "isTrue": false
      },
      "flipped": {
        "text": "Hàm số đạt cực đại tại $x = -1$.",
        "isTrue": true,
        "highlight": "cực đại",
        "correction": "cực đại (bản gốc đề cương là 'cực tiểu' -> Sai)"
      },
      "explanation": "Qua điểm $x = -1$, đạo hàm $f'(x)$ đổi dấu từ dương sang âm nên hàm số đạt cực đại tại $x = -1$ và đạt cực tiểu tại $x = 1$."
    },
    {
      "id": "c",
      "original": {
        "text": "Giá trị lớn nhất của hàm số trên đoạn $[0; 2]$ bằng $4$.",
        "isTrue": true
      },
      "flipped": null,
      "explanation": "Trên $[0; 2]$, ta tính $f(0) = 2$, $f(1) = 0$, $f(2) = 4$. Vậy $\\max_{[0;2]} f(x) = f(2) = 4$."
    },
    {
      "id": "d",
      "original": {
        "text": "Đồ thị $(C)$ cắt trục hoành tại ba điểm phân biệt.",
        "isTrue": false
      },
      "flipped": {
        "text": "Đồ thị $(C)$ cắt trục hoành tại hai điểm phân biệt.",
        "isTrue": true,
        "highlight": "hai điểm phân biệt",
        "correction": "hai điểm phân biệt (vì tiếp xúc tại x = 1 và cắt tại x = -2)"
      },
      "explanation": "Phương trình hoành độ giao điểm $x^3 - 3x + 2 = 0 \\Leftrightarrow (x - 1)^2(x + 2) = 0$ có đúng 2 nghiệm phân biệt là $x = 1$ và $x = -2$."
    }
  ]
}
```

#### Quy tắc BẮT BUỘC cho biến thể Đảo từ khóa (`flipped`):
1. `statements` bắt buộc gồm đúng **4 ý** theo thứ tự `id`: `"a"`, `"b"`, `"c"`, `"d"`.
2. `original`: Giữ **nguyên văn** mệnh đề trong đề cương gốc cùng giá trị đúng/sai chuẩn xác `isTrue` (`true` hoặc `false`).
3. `flipped`:
   - Chỉ thay đổi **đúng 1 từ hoặc 1 cụm từ khóa then chốt** (ví dụ: `tăng dần <-> giảm dần`, `đồng biến <-> nghịch biến`, `cùng pha <-> ngược pha`, `oxi hóa <-> khử`, `lớn nhất <-> nhỏ nhất`, `hướng về <-> hướng ra xa`) sao cho mệnh đề mới **đảo ngược hoàn toàn tính Đúng/Sai** (`flipped.isTrue === !original.isTrue`), đọc tự nhiên và chuẩn xác 100% về mặt khoa học.
   - `highlight`: Cụm từ vừa bị thay đổi trong `flipped.text`. **Bắt buộc `flipped.text` phải chứa chính xác chuỗi `highlight`** để giao diện tô màu/gạch chân sau khi nộp bài. Không đặt `highlight` cắt ngang nửa dấu `$` của công thức LaTeX (nếu đổi cả biểu thức toán học, `highlight` phải bao trọn `$...$` hoặc chỉ đổi từ tiếng Việt bên ngoài `$...$`).
   - `correction`: Cụm từ đúng tương ứng (hoặc chú thích ngắn gọn đối chiếu với bản gốc) để học sinh hiểu ngay vì sao mệnh đề đúng/sai.
   - **Khi nào bắt buộc đặt `flipped: null`?** Với các mệnh đề thuần tính toán số liệu phức tạp, biến đổi đại số nhiều bước, hoặc những ý mà việc đổi 1 từ khóa khiến câu văn gượng gạo / không chắc chắn đảo ngược tuyệt đối Đúng <-> Sai, **BẮT BUỘC đặt `"flipped": null`**. Tuyệt đối không cố ép sinh `flipped` kém chất lượng.
4. `explanation`: Lời giải giải thích **bản chất kiến thức gốc** (khách quan, dùng chung được cho cả khi học sinh gặp bản `original` lẫn bản `flipped`).

---

### 2.3. Dạng 3: Trả lời ngắn (`type: "short_answer"`)

```json
{
  "id": "q3",
  "type": "short_answer",
  "prompt": "Cho phản ứng đốt cháy hoàn toàn $0{,}1\\text{ mol}$ este đơn chức mạch hở cần vừa đủ $0{,}35\\text{ mol } \\text{O}_2$, thu được $0{,}3\\text{ mol } \\text{CO}_2$ và $0{,}3\\text{ mol } \\text{H}_2\\text{O}$. Phân tử khối của este là bao nhiêu?",
  "image": null,
  "points": 0.5,
  "acceptedAnswers": ["74"],
  "unit": "g/mol",
  "explanation": "Số nguyên tử C là $\\dfrac{0{,}3}{0{,}1} = 3$; số nguyên tử H là $\\dfrac{2 \\times 0{,}3}{0{,}1} = 6$. Bảo toàn O: $n_{\\text{O(este)}} + 2n_{\\text{O}_2} = 2n_{\\text{CO}_2} + n_{\\text{H}_2\\text{O}} \\Rightarrow n_{\\text{O(este)}} = 0{,}2\\text{ mol} \\Rightarrow$ este là $\\text{C}_3\\text{H}_6\\text{O}_2$ ($M = 74$)."
}
```

- `acceptedAnswers`: Mảng chuỗi không rỗng khai báo các cách viết đáp án tương đương được chấp nhận (ví dụ `["2.5", "2,5", "5/2"]` hoặc `["-1.25", "-1,25"]`).
- `unit`: Đơn vị gợi ý hiển thị cạnh ô nhập đáp án (tùy chọn, ví dụ `"cm"`, `"s"`, `"%"`, `"g/mol"`). Học sinh chỉ cần nhập con số vào ô trả lời.

---

## 3. Chuẩn Công thức LaTeX (KaTeX) trong JSON

1. **Cú pháp bao công thức:**
   - Công thức trên cùng dòng (inline): bọc trong cặp dấu `$...$`, ví dụ `"$v = \\omega\\sqrt{A^2 - x^2}$"`.
   - Công thức riêng dòng (display): bọc trong cặp dấu `$$...$$`, ví dụ `"$$I = \\int_0^{\\pi/2} \\sin x\\,dx$$"`.
2. **Escape dấu gạch chéo ngược trong JSON:**
   - Mọi lệnh LaTeX trong file `.json` **PHẢI dùng hai dấu gạch chéo ngược `\\`** (ví dụ: `\\frac{a}{b}`, `\\sqrt{x}`, `\\vec{F}`, `\\Delta`, `\\Rightarrow`, `\\text{ cm}`), vì `\f`, `\t`, `\b`, `\r`, `\n` đơn lẻ trong JSON sẽ bị hiểu nhầm thành ký tự điều khiển và làm hỏng công thức!
3. **Hóa học & Đơn vị đo:**
   - Công thức hóa học viết bằng `\text{...}` kèm chỉ số dưới/trên: `"$\\text{H}_2\\text{SO}_4$"`, `"$\\text{Fe}^{3+}$"`, `"$\\xrightarrow{t^\\circ}$"`.

---

## 4. Cấu trúc Danh mục Đề thi Cục bộ (`public/data/index.json`)

File `public/data/index.json` lưu mảng metadata các đề có sẵn trong `public/data/` để Trang chủ nạp nhanh mà không cần tải toàn bộ nội dung câu hỏi trước:

```json
[
  {
    "id": "sample-exam",
    "file": "/data/sample-exam.json",
    "shortCode": "DEMO01",
    "title": "Đề mẫu Tổng hợp Toán - Lý - Hóa (Chuẩn THPT 2025)",
    "subject": "Tổng hợp",
    "author": "Azonam Team",
    "timeLimitMinutes": 30,
    "questionCount": 6,
    "createdAt": "2026-12-13T00:00:00.000Z"
  }
]
```

---

## 5. Quy trình Chuyển đổi Thủ công khi Người dùng Thả Ảnh / PDF vào Chat

Mỗi khi người dùng đính kèm hoặc thả **ảnh chụp / file PDF đề cương, đề thi** vào khung chat của Antigravity, bạn BẮT BUỘC thực hiện đầy đủ 6 bước sau:

1. **Đọc toàn diện tài liệu:**
   - Đọc hết tất cả các trang PDF hoặc tất cả các ảnh được cung cấp. Không tự ý lược bỏ câu hỏi trừ khi người dùng yêu cầu giới hạn phạm vi.
   - Nếu đề có hình vẽ đồ thị/hình học quan trọng mà chưa có file ảnh tách rời, ghi chú rõ trong lời dẫn hoặc trích xuất ảnh cắt lưu vào `public/images/[ten-de]/q[so].png` và gán vào trường `image`.
2. **Chuẩn hóa văn bản & LaTeX:**
   - Sửa lỗi chính tả OCR (nếu bản chụp mờ), chuyển 100% ký hiệu Toán – Lý – Hóa sang LaTeX chuẩn KaTeX (`$...$`), kiểm tra kỹ escape `\\` trong chuỗi JSON.
3. **Kiểm tra chéo Đáp án & Viết lời giải (`explanation`):**
   - Tự giải và kiểm chứng lại đáp án từng câu (`correctOptionId`, `isTrue` của 4 ý `a, b, c, d`, và `acceptedAnswers`). Nếu đáp án khoanh tay trong ảnh đề cương gốc bị sai kiến thức, hãy dùng đáp án đúng chuẩn khoa học, giải thích rõ trong `explanation` và báo lại cho người dùng biết câu nào đã được hiệu đính.
4. **Sinh biến thể Chống học vẹt (`flipped`):**
   - Với mọi câu `true_false`, xét từng ý `a, b, c, d`:
     - Nếu là mệnh đề lý thuyết / nhận xét tính chất có thể đảo tự nhiên bằng 1 từ/cụm từ khóa: tạo đối tượng `flipped` với `isTrue = !original.isTrue`, đảm bảo `highlight` nằm nguyên văn trong `flipped.text` và `correction` chính xác.
     - Nếu là mệnh đề tính toán ra con số cụ thể hoặc khó đảo tự nhiên: đặt `"flipped": null`.
5. **Lưu File Đề thi & Cập nhật `index.json`:**
   - Đặt `id` theo dạng slug tiếng Việt không dấu (ví dụ: `hoa-12-este-lipit-de-01`) và lưu vào `public/data/[id].json`.
   - Đọc `public/data/index.json` (tạo mới nếu chưa có), thêm hoặc cập nhật bản ghi tương ứng (gán `file: "/data/[id].json"`, sinh `shortCode` 6 ký tự viết hoa không trùng, đếm đúng `questionCount`).
6. **Xác thực Schema trước khi báo cáo:**
   - Chạy kiểm tra parse JSON & đối chiếu với Zod Schema (`src/schemas/examSchema.ts`) để chắc chắn 0 lỗi cú pháp hay lỗi escape LaTeX trước khi thông báo hoàn tất cho người dùng.
