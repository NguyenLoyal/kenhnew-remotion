/**
 * THE HARNESS — DESIGN & MOTION TOKENS
 * Pure mathematical functions for cinematic Remotion animations.
 * Compliant with dynamics.md HOUSE RULES.
 */

export type Point2D = [number, number];

/**
 * Giới hạn giá trị trong khoảng [min, max].
 */
export const clamp = (val: number, min = 0, max = 1): number => {
  return Math.max(min, Math.min(max, val));
};

/**
 * Nội suy tuyến tính cơ bản (dùng cho camera, ánh sáng hoặc tham số nền).
 */
export const lerp = (a: number, b: number, t: number): number => {
  return a + (b - a) * t;
};

/**
 * 1. BEAT: Chuẩn hóa tiến độ nhịp 0..1 từ frame f.
 * @param f Frame hiện tại
 * @param start Frame bắt đầu nhịp
 * @param dur Số frame kéo dài nhịp
 */
export const beat = (f: number, start: number, dur: number): number => {
  if (dur <= 0) return f >= start ? 1 : 0;
  return clamp((f - start) / dur, 0, 1);
};

/**
 * 2. EASE IN ANTICIPATE: Lùi nhẹ lấy đà rồi vọt tới.
 * Formula: t * t * (2.7 * t - 1.7)
 * @param t Tiến độ 0..1
 */
export const easeInAnticipate = (t: number): number => {
  const ct = clamp(t, 0, 1);
  return ct * ct * (2.7 * ct - 1.7);
};

/**
 * 3. EASE OUT WHIP: Vung nhanh dứt khoát rồi giảm tốc mượt.
 * Formula: 1 - Math.pow(1 - t, 4)
 * @param t Tiến độ 0..1
 */
export const easeOutWhip = (t: number): number => {
  const ct = clamp(t, 0, 1);
  return 1 - Math.pow(1 - ct, 4);
};

/**
 * 4. HIT STOP: Giữ khựng thời gian frame f tại hitFrame trong stopFrames khung hình
 * để tạo xung lực va chạm mạnh mẽ trước khi tiếp diễn.
 * @param f Frame hiện tại
 * @param hitFrame Frame xảy ra va chạm
 * @param stopFrames Số khung hình khựng lại (mặc định 4 frames)
 */
export const hitStop = (f: number, hitFrame: number, stopFrames = 4): number => {
  if (f < hitFrame) return f;
  if (f < hitFrame + stopFrames) return hitFrame;
  return f - stopFrames;
};

/**
 * 5. SQUASH & STRETCH: Trả về [scaleX, scaleY] biến dạng đàn hồi khi va chạm.
 * Tại frame va chạm nén dẹp Y và bung rộng X, sau đó nảy ngược lại và triệt tiêu dao động.
 * @param f Frame hiện tại
 * @param hitFrame Frame va chạm
 * @param amp Biên độ biến dạng (mặc định 0.18 = co giãn 18%)
 */
export const squashStretch = (f: number, hitFrame: number, amp = 0.18): Point2D => {
  const dt = f - hitFrame;
  if (dt < 0 || dt > 20) return [1, 1];
  // Dao động tắt dần
  const decay = Math.exp(-0.25 * dt);
  const osc = Math.cos(dt * 0.55) * decay;
  return [1 + amp * osc, 1 - amp * osc];
};

/**
 * 6. SECONDARY LAG: Tạo độ trễ pha chuyển động cho đầu, tóc, vạt áo, dây thừng so với thân chính.
 * @param f Frame hiện tại
 * @param freq Tần số dao động (mặc định 0.08)
 * @param lagFrames Độ trễ khung hình so với nguồn động lực (mặc định 5 frames)
 */
export const secondaryLag = (f: number, freq = 0.08, lagFrames = 5): number => {
  return Math.sin((f - lagFrames) * freq);
};

/**
 * 7. GRAVITY ARC: Nội suy quỹ đạo cong parabol chịu trọng lực giữa 2 điểm p0 và p1.
 * Trục Y hướng xuống trong hệ tọa độ SVG / Screen (parabol vồng lên trên đỉnh tại t = 0.5).
 * @param p0 Điểm xuất phát [x0, y0]
 * @param p1 Điểm đích [x1, y1]
 * @param t Tiến độ 0..1
 * @param arcHeight Chiều cao đỉnh vòm cong parabol (mặc định 60px)
 */
export const gravityArc = (
  p0: Point2D,
  p1: Point2D,
  t: number,
  arcHeight = 60,
): Point2D => {
  const ct = clamp(t, 0, 1);
  const x = p0[0] + (p1[0] - p0[0]) * ct;
  const baseY = p0[1] + (p1[1] - p0[1]) * ct;
  // 4 * ct * (1 - ct) đạt giá trị cực đại 1.0 tại ct = 0.5
  const arcY = baseY - arcHeight * 4 * ct * (1 - ct);
  return [x, arcY];
};

/**
 * EASE IN BACK: Lùi đà chuẩn easing
 */
export const easeInBack = (t: number, s = 1.70158): number => {
  const ct = clamp(t, 0, 1);
  return ct * ct * ((s + 1) * ct - s);
};

/**
 * EASE OUT EXPO: Tăng tốc cực nhanh rồi phanh êm
 */
export const easeOutExpo = (t: number): number => {
  const ct = clamp(t, 0, 1);
  return ct === 1 ? 1 : 1 - Math.pow(2, -10 * ct);
};

/**
 * SPRING OUT: Nảy nhẹ quá đà rồi ổn định
 */
export const springOut = (t: number): number => {
  const ct = clamp(t, 0, 1);
  return 1 - Math.exp(-6 * ct) * Math.cos(10 * ct);
};
