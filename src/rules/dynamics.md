# THE HARNESS — HOUSE RULES (DYNAMIC ANIMATION SYSTEM)
> Quy chuẩn hoạt hình và giải phẫu bắt buộc cho toàn bộ đội ngũ lập trình viên và AI Agents khi triển khai animation trong Remotion (`D:\TestTaoVideo\Newproj`).

---

## TỔNG QUAN HỆ THỐNG
"THE HARNESS" là khung tiêu chuẩn kiểm soát chất lượng nghệ thuật, động lực học và độ chính xác ngôn ngữ cho video hoạt hình Remotion. Mọi phân cảnh tạo mới hoặc sửa đổi bắt buộc phải tuân thủ nghiêm ngặt 6 quy tắc cốt lõi dưới đây. Mọi vi phạm sẽ bị phát hiện tự động bởi script `probe_animation.py` và chặn merge vào nhánh chính.

---

## 6 QUY TẮC CỐT LÕI (MANDATORY HOUSE RULES)

### RULE 1: MULTI-BEAT SCENES (Cấm cảnh đơ 1 tư thế tĩnh)
- **Cấm tuyệt đối**: Tạo scene nhân vật chỉ đứng đơ một tư thế bất động từ đầu đến cuối khung hình (nhìn như ảnh chụp ghép tiếng).
- **Quy chuẩn**: Mỗi scene bắt buộc phải chia thành ít nhất **3 đến 4 nhịp (Beats)** liên hoàn dựa theo frame biến thiên `f`:
  1. **Beat 1 (Setup / Idle)**: Tư thế nhập cảnh có nhịp thở sinh học (`Math.sin(f * 0.08)` hoặc `breathe(f)`), micro-sway của trọng tâm cơ thể và chuyển động nhẹ của mắt/đầu.
  2. **Beat 2 (Anticipation - Lấy đà 8-15 frames)**: Nhân vật co người, chùng gối hoặc lùi nhẹ/vung tay ngược chiều chuyển động chính để nạp thế năng (`easeInAnticipate(t)`).
  3. **Beat 3 (Action & Impact - Hành động chính & Va chạm)**: Bộc phát hành động dứt khoát với đường cong gia tốc (`easeOutWhip(t)`). Khi điểm va chạm xảy ra (`hitFrame`), bắt buộc kích hoạt:
     - **Hit-stop (4 frames)**: Giữ khựng thời gian `f` tại `hitFrame` bằng hàm `hitStop(f, hitFrame, 4)` để truyền tải trọn vẹn lực va đập vào thị giác khán giả.
     - **Squash & Stretch**: Biến dạng co nén/dãn nở đàn hồi `squashStretch(f, hitFrame, 0.18)`.
  4. **Beat 4 (Follow-through & Settle - Dư chấn & Ổn định)**: Lực quán tính tiếp tục kéo các bộ phận phụ như vạt áo, đuôi tóc, cổ tay, vũ khí di chuyển thêm rồi giảm xóc dần (`secondaryLag(f, freq, lagFrames)`).
- **Mã nguồn chuẩn mẫu**:
```tsx
import { beat, easeInAnticipate, easeOutWhip, hitStop, squashStretch, secondaryLag } from '../rules/motionTokens';

export const DynamicActionScene: React.FC<{ f: number; e: number }> = ({ f, e }) => {
  // 1. Phân tách nhịp chuyển động
  const tSetup = beat(f, 0, 18);
  const tAnticipate = beat(f, 18, 12);
  const fHit = hitStop(f, 36, 4); // Khựng 4 frames tại frame 36
  const tStrike = beat(fHit, 30, 8);
  const tSettle = beat(f, 42, 20);

  // 2. Tính toán biến dạng va chạm và độ trễ thứ cấp
  const [sx, sy] = squashStretch(f, 36, 0.16);
  const hairSway = secondaryLag(f, 0.1, 5) * 6;

  // 3. Tư thế động học chuyển giao mượt mà
  const armAngle = tStrike > 0 
    ? -20 + easeOutWhip(tStrike) * 60 
    : -20 - easeInAnticipate(tAnticipate) * 15;

  return (
    <g transform={`scale(${sx}, ${sy})`}>
      {/* Render nhân vật theo tư thế tính toán */}
    </g>
  );
};
```

---

### RULE 2: ANATOMY & IK GUARD (Khuỷu tay & Khống chế góc bắp tay)
- **Giới hạn khuỷu tay**: Khuỷu tay (`elbL`, `elbR`) luôn phải nằm thấp hơn vai (`y_elbow >= y_shoulder + 20`).
- **Cấm lỗi "Càng bọ ngựa"**: Tuyệt đối cấm truyền góc bắp tay vọt lên trên đầu (`|upperArm| > 65°` hoặc `> 75°` trong mảng `aL: [angle, ...]` hay `aR: [angle, ...]`). Góc bắp tay giương ngược lên trời mà không có vai nâng đỡ sẽ bẻ gãy cấu trúc giải phẫu người, tạo dị tật "càng bọ ngựa".
- **Bắt buộc dùng Inverse Kinematics (IK)**: Khi nhân vật cần giơ tay cao, vịn bồn tắm, cầm hung khí hoặc tương tác điểm chạm, **bắt buộc dùng IK** (`handL: [x, y]`, `handR: [x, y]`) để hệ thống solver tự động gập khuỷu tay hướng xuống dưới một cách tự nhiên.
- **Giải phẫu bàn tay**: Bàn tay phải có cổ tay và ngón tay chi tiết với màu da ấm sáng (`#d8c8b4`..`#e8d8c6`), tuyệt đối cấm vẽ cục tròn màu trắng rời rạc không ăn nhập vào cổ tay.

---

### RULE 3: NO `dir=0` INVISIBLE BUG (Cấm lỗi nhân vật tàng hình)
- **Bản chất lỗi**: Hầu hết các rig nhân vật 2D sử dụng ma trận SVG `transform="scale(s * dir, s)"` để lật hướng trái/phải. Nếu truyền `dir = 0`, phép nhân ma trận biến `scaleX = 0`, làm toàn bộ thân thể nhân vật bị ép dẹp thành đường thẳng vô hình (nhân vật biến mất khỏi cảnh quay).
- **Quy chuẩn**:
  - `dir` **CHỈ ĐƯỢC NHẬN HAI GIÁ TRỊ**: `1` (quay sang phải) hoặc `-1` (quay sang trái).
  - Tuyệt đối cấm truyền `dir={0}` hoặc `dir: 0`.
  - Khi muốn nhân vật nhìn thẳng chính diện (frontal view), phải truyền:
    ```tsx
    <Person dir={1} side={0} /> // Hoặc frontal={true}
    ```

---

### RULE 4: CONTRAST & SILHOUETTE (Sắc độ điện ảnh & Tách lớp nhân vật)
- **Cấm filter 1-bit / 4-level**: Cấm dùng filter posterize 1-bit hoặc nén màu 4 mức thô bạo làm biến mất thân thể nhân vật vào bóng tối.
- **Quy chuẩn phối màu Noir / Dark Drama**:
  - **Nền tối / Không gian sâu**: `#14161a` đến `#242830`.
  - **Trang phục nhân vật**: Phải có sắc độ sáng hơn nền tối thiểu 20-30% (`#383e48` đến `#68707c`) để giữ vững silhouette (hình bóng) sắc nét.
  - **Viền sáng Rim-Light**: Bắt buộc gắn stroke viền sáng viền kim loại/ánh bạc (`stroke="#8a929e"` hoặc `#b4bcc8`, độ dày `1.5px`) đón hướng nguồn sáng chính (đèn đường, ánh trăng, cửa sổ).
  - **Bóng đổ tiếp đất (Drop Shadow)**: Luôn vẽ bóng đổ ellipse dưới chân nhân vật (`fill="#0a0c0e"`, `opacity={0.35..0.6}`, `rx={32..48}`, `ry={6..9}`) để gắn chặt nhân vật vào mặt sàn, chống cảm giác "lơ lửng không trọng lực".

---

### RULE 5: EASING & ARCS (Đường cong gia tốc & Quỹ đạo parabol trọng lực)
- **Cấm nội suy tuyến tính (`lerp`)**: Cấm dùng `lerp(a, b, f / dur)` đơn thuần cho mọi hành động sinh học hay vật lý. Chuyển động tuyến tính tạo cảm giác robot vô hồn, phá hỏng tính điện ảnh.
- **Sử dụng bộ đường cong gia tốc chuẩn**:
  - **Lấy đà (Anticipation)**: `easeInBack` hoặc `easeInAnticipate(t)`.
  - **Vung đòn / Đột phá (Action Strike)**: `easeOutExpo` hoặc `easeOutWhip(t)`.
  - **Hồi phục / Nảy đàn hồi (Rebound)**: `springOut(t)` hoặc `squashStretch(f, hitFrame)`.
  - **Quỹ đạo đường cong có trọng lực**: Mọi chuyển động ném, nhảy, vung dao, rơi ngã không được đi theo đường thẳng chéo mà phải tính toán theo quỹ đạo cong parabol với trọng trường:
    ```tsx
    const [curX, curY] = gravityArc([startX, startY], [targetX, targetY], tProgress, 65);
    ```

---

### RULE 6: VIETNAMESE DIACRITICS (100% tiếng Việt có đầy đủ dấu thanh)
- **Chuẩn hóa chữ viết**: 100% văn bản hiển thị trên khung hình video (bao gồm thẻ chương `Chapter`, nhãn `label`, chữ lớn `BigText`, phụ đề, áp phích, bảng hiệu) bắt buộc phải có đầy đủ dấu thanh tiếng Việt chuẩn Unicode UTF-8.
- **Cấm chữ IN HOA không dấu**: Tuyệt đối cấm viết chữ in hoa không dấu kiểu cẩu thả:
  - ❌ `HO SO` ➔ Bắt buộc: ✅ `HỒ SƠ`
  - ❌ `CO THAT` ➔ Bắt buộc: ✅ `CO THẮT`
  - ❌ `PHAN II · TIEM KEO` ➔ Bắt buộc: ✅ `PHẦN II · TIỆM KẸO`
- **Kiểm soát hiển thị**: Sử dụng font chữ tiêu chuẩn hỗ trợ đầy đủ bộ ký tự tiếng Việt mở rộng, không làm xô lệch hoặc rách chữ khi render.

---

## CƠ CHẾ KIỂM TRA TỰ ĐỘNG
Hệ thống tích hợp công cụ quét tĩnh tự động:
```bash
python probe_animation.py src/girlwithneedle
```
Tất cả các file vi phạm 1 trong 6 quy tắc trên sẽ bị báo cáo chi tiết kèm số dòng và hướng dẫn khắc phục.
