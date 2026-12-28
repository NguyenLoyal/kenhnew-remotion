# Quy tắc kỹ thuật & định hướng sáng tạo — KenhNew (Edutainment Storytelling 3D)

> Áp dụng cho toàn bộ AI Agents và lập trình viên làm việc trong dự án `D:\TestTaoVideo\KenhNew`.
> Trước khi dựng cảnh mới, đọc kèm [src/rules/dynamics.md](src/rules/dynamics.md) và dùng token chuyển động tại [src/rules/motionTokens.ts](src/rules/motionTokens.ts).

---

## 1. Định hướng thẩm mỹ (BẮT BUỘC)

- **Thể loại**: Kênh **Edutainment Storytelling 3D quốc tế** — giải thích kiến thức, hiện tượng, câu chuyện thật/giả định bằng đồ họa 3D trực quan, dễ hiểu, nhịp dựng kịch tính và có cao trào **plot twist**.
- **Tông màu & ánh sáng mặc định**: Sáng sạch, hiện đại, tương phản sắc nét, màu sắc trong trẻo, tách lớp chủ thể rõ ràng.
  - Luôn ưu tiên dùng preset `CLEAN_STUDIO` và `cleanStudioEnv(cam)` từ `src/core/CoreKit.tsx`.
  - Bọc khung hình bằng `<StudioFrame>` (hoặc `<Film vig={0} grain={0} dust={0} />`).
- **HUD & thông tin trực quan**: Tối giản, hiện đại, dễ đọc trong 1–2 giây:
  - Dùng `StudioHud`, `StudioClock` (đồng hồ/timer), `MetricBar` (thanh đo thông số/tiến độ/áp suất/xác suất), và `CleanCap` / `ViCap` / `EnCap` (phụ đề gọn sạch).
- **CẤM TUYỆT ĐỐI về thẩm mỹ**:
  - KHÔNG dùng phong cách băng VHS cũ, sọc quét, nhiễu hạt nặng, bụi xước phim nhựa, lệch kênh màu RGB.
  - KHÔNG dùng vignette tối đen nặng nề hay tông kinh dị, u ám, bết tối.
  - KHÔNG dùng chữ tiếng Việt không dấu (100% văn bản hiển thị tiếng Việt phải đủ dấu chuẩn UTF-8).

---

## 2. Chuẩn kỹ thuật Remotion & Lõi 3D (KHÔNG ĐƯỢC VI PHẠM)

1. **Độ phân giải & tốc độ khung hình**:
   - Video ngang (chuẩn chính): **1920×1080 @ 30fps** (SVG viewBox nội bộ `960×540` scale sắc nét 2×).
   - Video dọc (Shorts/Reels): **1080×1920 @ 30fps** (truyền `viewSize={[540, 960]}` cho `StudioFrame`/`Film` và chỉnh `cx`/`cy` camera tương ứng).
2. **Dùng đúng bộ lõi 3D tại `src/core/`** (không tự viết lại engine từ đầu, không import chéo ra ngoài `KenhNew`):
   - `src/core/CoreRay.tsx`: Lõi dò tia 3D (SDF · BVH/AABB · **Crisp Preview BMP 489×273**, tự sắc nét lên 100% SVG sau `SHARPEN_MS = 150ms` khi dừng trong Studio; bản xuất `isRendering === true` luôn 100% SVG thuần).
   - `src/core/CoreEng.tsx`: Nền toán 3D, hệ trục `Fr`, camera phối cảnh `HCam`/`camLook`/`handheld`, IK 2 khớp `ik2`, hàm màu & phép chiếu `pj`.
   - `src/core/CoreKit.tsx`: Preset `CLEAN_STUDIO`, `cleanStudioEnv`, `StudioFrame`/`Film`, HUD hiện đại (`StudioHud`, `StudioClock`, `MetricBar`), phụ đề gọn sạch (`CleanCap`, `ViCap`, `EnCap`), `Glow`, `Motes`, `Fade`.
   - `src/core/CoreBody.tsx`: Rig nhân vật `person()`, bước đi chống trượt chân `gait()`/`walkAt()`, bàn tay **5 ngón 3 khớp** `povHand()` + các thế tay `gripDiag()`, `restOn()`, `restHand()`, `pinchAt()`, `mixHand()`, `sleeve()`, `pov()`.
3. **0 `<filter>` và CẤM CSS `blur`**:
   - Tuyệt đối **0 thẻ SVG `<filter>`** (`feGaussianBlur`, `feDropShadow`, v.v.).
   - Tuyệt đối **cấm CSS `filter: blur(...)` và `backdrop-filter: blur(...)`** vì làm chậm render và sai nhất quán giữa các khung.
   - Muốn tạo ánh sáng dịu/quầng sáng: dùng `<radialGradient>` thuần SVG (ví dụ `Glow` trong `CoreKit.tsx`).
4. **0 `NaN` trong toàn bộ khung hình**:
   - Mọi toạ độ, kích thước, góc quay, tỷ lệ nội suy phải được bảo vệ khỏi `NaN` / `Infinity` / chia cho `0`.
   - Dùng `f1`, `f2`, `f4`, `clamp` từ `CoreEng.tsx` khi xuất thuộc tính SVG.
5. **Chuẩn màu `#RRGGBB` 6 ký tự**:
   - Mọi mã màu truyền vào `hx()`, `mix()`, vật liệu (`plainMat`, `woodMat`, `cloth`, `skinMat`, `emitMat`, `CLEAN_STUDIO`, `fog`, `bg`, `Glow`, HUD) bắt buộc dùng đúng định dạng hex 6 ký tự `#RRGGBB` (ví dụ `#2563eb`, `#0f172a`). Không dùng hex rút gọn `#fff` hay chuỗi `rgb()`/`rgba()` trong hàm xử lý màu `hx()`.
6. **Chuẩn giải phẫu, bàn tay 5 ngón 3 khớp & IK**:
   - Cận cảnh bàn tay bắt buộc dùng `povHand` (5 ngón, 3 khớp thuôn rõ ràng, khe ngón tách, có móng, cổ tay nối mượt vào cẳng tay).
   - Khi nắm vật trụ/cầm dụng cụ: dùng `gripDiag` kèm `bar` clearance để ngón ôm sát mặt ngoài, không xuyên vật. Khi đặt tay lên mặt phẳng: dùng `restOn` / `restHand`. Khi kẹp vật nhỏ: dùng `pinchAt`.
   - Khi giơ tay, vịn vật hoặc tương tác mục tiêu: bắt buộc giải **IK 2 khớp** (`ik2`) với `pole` hợp lý; khuỷu tay và đầu gối luôn gập đúng chiều sinh học, không bẻ ngược, không "càng bọ ngựa".
   - Bước đi phải dùng `gait()` / `walkAt()` để bàn chân trụ bám đất, không trượt sàn; không nhảy cóc giữa hai tư thế (chuyển mượt qua `mixHand`, `mix3`, `sm`/`ez`/motionTokens).
   - Mọi phân cảnh đều có chuyển động đa nhịp (Setup → Anticipation → Action/Impact → Follow-through/Settle theo `src/rules/dynamics.md`), không dựng cảnh đứng đơ tĩnh.

---

## 3. Các luật chất lượng hình & tiếng (BẮT BUỘC cho MỌI tập, vi phạm = phải làm lại cảnh)

1. **CẤM TUYỆT ĐỐI mô hình "miếng đế vuông lơ lửng" (Floating Diorama Cubes)**:
   - Mọi cảnh ngoài trời (biển, sa mạc, khu dân cư, thành phố, sân thượng) phải có mặt đất/mặt biển trải rộng tới đường chân trời vô cực.
   - Phải có lớp sương khí quyển (atmospheric haze) hòa mượt mặt đất vào bầu trời và bóng đổ tiếp xúc thật dưới chân vật thể.
   - Cắt lớp kỹ thuật (cutaway) ngoài trời: mở hào/khoét lỗ ngay trên mặt đất liền mạch, không cắt cả cảnh thành khối hộp.
2. **CẤM tay cầm vào không khí**:
   - Khi nhân vật thao tác (lắp ráp, gõ phím, cầm dụng cụ), bàn tay IK phải chạm đúng bề mặt vật thể hoặc cầm đúng đạo cụ 3D (cờ lê, bu-lông, chuột, thiết bị đo).
   - Phải có ít nhất một góc cận rõ ràng cho thấy điểm tiếp xúc; tính đích cổ tay ngược từ điểm nắm trên đạo cụ, không ước lượng bằng mắt.
3. **CẤM dữ liệu giả ngô nghê trên màn hình**:
   - Màn hình máy tính/phòng lab phải hiển thị nhật ký giao thức thực tế: packet hex, frame telemetry, phổ/waterfall RF, dòng log ẩn danh, đúng cấu trúc giao thức.
   - Tuyệt đối không dùng mẫu `Example Domain`, lorem ipsum hay chữ giữ chỗ. Số liệu minh họa không được trình bày như số liệu của nguồn được trích dẫn.
4. **BẮT BUỘC có lớp SFX đồng bộ**:
   - Chỉ dùng 8 tệp thật trong `public/audio_lib/`: `sfx_whoosh`, `sfx_hit`, `sfx_ui_click`, `sfx_lock`, `sfx_radar`, `sfx_radar2`, `sfx_metal`, `sfx_ambient_wind` (`.wav`). KHÔNG tự sinh nhạc hay SFX bằng script. Không giao tập chỉ có giọng + BGM.
   - Giọng `-16 LUFS`, đỉnh tổng <= `-1 dBTP`. Mọi SFX, nhất là `sfx_hit`, phải thấp hơn giọng ít nhất 5 dB ở MỌI cửa sổ 0.1 s đang có giọng. Đo bằng `scripts/check_ep01_mix.py`, phải ra `ĐẠT`; chạy thêm `--fit` mỗi khi đổi mốc tiếng hoặc khi tệp trong `audio_lib` bị thay.
   - Mốc tiếng lấy từ hình thật, không gõ tay: tập 1 dùng `scripts/gen_ep01_cues.mjs` ghi `guide_cues.json`, chạy lại mỗi khi đổi mốc đồ họa.
5. **BẮT BUỘC có lớp motion graphics 2D dẫn mắt** (mẫu: `src/ep01_dontlookup/Ep01Guide.tsx`):
   - Mỗi ý giọng đọc nhắc tới một bộ phận thì có mũi tên cong (`Point`/`Arrow`) hoặc đường dẫn (`Leader`) chỉ ĐÚNG bộ phận đó, neo theo tọa độ 3D bằng `pj`, xuất hiện đúng từ bằng `wf()`.
   - Câu hỏi: dấu `?` bật nảy (`QMark`). Con số có nguồn: bộ đếm nhảy (`Counter`). So sánh: thanh hai hàng (`Versus`).
   - Nhãn 1 đến 3 từ, không bị cắt mép khung, không đè mặt hay tay nhân vật, không thành phụ đề.
   - Khóa/khiên là biểu tượng HUD 2D phẳng (`HudLock`). CẤM ổ khóa nhựa 3D và ống xám quấn quanh Trái Đất.
6. **CẤM mô hình đồ chơi (khối hộp, khối cầu thô)**:
   - Vệ tinh, tàu, xe, nhà, cây phải có cấu trúc thật: vỏ có vân gấp, khung giằng, thân vát, hốc bánh và 4 lốp rời, thượng tầng nhiều tầng, tán cây nhiều cụm. Bám ảnh tham chiếu; không đưa ảnh tham chiếu hay logo thương hiệu vào hình.
   - Quỹ đạo GEO luôn vẽ đủ vòng quanh địa cầu, phần khuất sau Trái Đất mờ đi.
7. **Khóa hướng nhìn & chống xuyên người**:
   - Đầu và tròng mắt phải hướng vào bàn tay hoặc vật đang thao tác; tay không được đâm qua thân.
   - Đo bằng `node scripts/check_body.mjs 16 <từ> <đến>` và phải ra `ĐẠT`, không kết luận bằng mắt.
8. **Nhạc nền tỉnh táo**: 112 đến 118 BPM, bass staccato, bộ gõ điện tử sạch, tăng căng trước đoạn hé lộ; không dùng pad ru ngủ, không kinh dị. Cắt im hẳn 0.5 đến 0.7 s ngay trước câu cú lật.
9. **CẤM bề mặt "mịn nhựa / hoạt hình"**:
   - Cỏ, đường nhựa, gỗ, mái, cát, thép sơn, nước đều phải có độ nhám vi mô: dùng tham số `grit`/`bump` của `plainMat` và các vật liệu mặt đất trong `Ep01Land.tsx`. Cây, xe, ống dẫn để độ bóng thấp.
   - Đá phải góc cạnh, phân tầng, có sỏi vụn; ống thép có mối hàn, mặt bích bu-lông, vết phong hóa. Cấm đá và bụi cây tròn vo.
   - Biển có gợn sóng nhỏ tần số cao; vỏ tàu chia mảng thép rõ. Vệt tia dữ liệu phải thưa, không che chủ thể.
   - Công trình đúng quy mô thật của nơi nó đứng (mẫu: `mountainBank` là ngân hàng thị trấn vùng núi Mỹ). Cấm đền Hy Lạp mini và cây thông hình nón trơn.
10. **Hướng tia vệ tinh**:
   - Chảo phát phải quay mặt vào tâm vùng phủ (truyền `aim` cho `geoSat`), nón sóng xuất phát đúng tâm chảo (`satDish(o, 'tx')`), không bao giờ từ sau tấm pin.
   - Uplink mảnh, màu hổ phách, mũi tên đi lên. Downlink màu xanh dương, đi xuống. Dùng `linkPair`.
11. **4 kiểu chuyển cảnh Forensic OS** (mẫu: `src/ep01_dontlookup/Ep01Forensic.tsx`; nền xám đêm, viền mảnh, xanh cobalt và cam cảnh báo):
   - *Node-Graph Zoom-Out*: chuyển chương hoặc nối các điểm hạ tầng.
   - *Pause `||`*: khựng 0.5 đến 0.6 s khớp khoảng lặng nhạc, ngay trước cú lật kèo.
   - *Evidence Drop*: khung hồ sơ có số liệu thật rơi xuống rồi mở thành mô hình cắt lớp có mũi tên.
   - *Tile-Wall Matrix*: nhân bản thành lưới khi mở rộng quy mô (nhiều vệ tinh, nhiều châu lục).
   - Bản dọc không dùng `Trans` (khung cố định 960×540); dùng cắt thẳng và `PauseV` trong `Ep01Short.tsx`.
12. **Trần tốc độ render**: mọi cảnh dưới 1.5 đến 2.0 giây mỗi khung khi xuất thật ở `--concurrency=6`. Đo CPU từng khung bằng `node scripts/prof_ray.mjs <khung…>`; cảnh nặng thì gom khối vào `S.grp` để BVH cắt tỉa và giảm chi tiết lớp nền xa. KHÔNG dùng `--gl=angle`.
13. **Bản dọc và ảnh bìa**: bản dọc dựng máy quay riêng (`cx: 270`), phủ kín 1080×1920, không cắt từ bản ngang, có phụ đề động chữ to tối đa 3 từ. Bản 16:9 không có phụ đề cứng. Chữ trên ảnh bìa không lặp lại tiêu đề.

---

## 4. Công cụ tiền kỳ & âm thanh (`scripts/`)

Dự án có sẵn các script tái sử dụng trong `scripts/`:
- `scripts/run_whisper.py`: Chạy Whisper lấy mốc thời gian lời thoại.
- `scripts/build_sentences.py`: Tách câu & canh nhịp phụ đề từ transcript.
- `scripts/build_plan.py`: Dựng kế hoạch phân cảnh theo mốc lời thoại.
- `scripts/gen_bgm.py`: Tạo nhạc nền (BGM) có cấu trúc và crossfade.
- `scripts/gen_ep01_bgm.py`, `scripts/gen_ep01_sfx.py`: bản cũ, KHÔNG dùng nữa (nhạc và SFX giờ là tệp giao sẵn).
- `scripts/prof_ray.mjs`: đo thời gian dò tia từng khung.
- `render_ep01.bat` (thư mục gốc): xuất bản ngang, bản dọc và hai ảnh bìa.
- `scripts/gen_ep01_cues.mjs`: quét khung hình, ghi mốc từng mũi tên, dấu `?`, ổ khóa cho lớp SFX.
- `scripts/check_ep01_mix.py`: trộn thử giọng + nhạc + SFX ngoài Remotion rồi đo LUFS và đỉnh; `--fit` tự hạ tiếng lấn giọng, `--short` đo bản dọc.
- `scripts/check_body.mjs`: đo lệch hướng nhìn, tầm với và tay xuyên thân; thêm `--short` ở cuối để đo bản dọc.

---

## 5. Quy trình kiểm định bắt buộc trước khi bàn giao

Trước khi báo hoàn thành bất kỳ cảnh hoặc tập phim nào, bắt buộc thực hiện đủ 3 bước:

1. **Kiểm tra kiểu TypeScript (0 lỗi)**:
   ```powershell
   npx tsc --noEmit
   ```
2. **Quét tĩnh quy tắc hoạt hình & giải phẫu**:
   ```powershell
   python probe_animation.py <thư_mục_tập_phim>
   ```
3. **Chụp still QA đúng chuẩn (không làm đầy ổ C)**:
   - Đóng gói **MỘT lần** sau khi sửa code:
     ```powershell
     npx remotion bundle
     ```
   - Chụp các khung kiểm tra lần lượt (KHÔNG chạy song song, KHÔNG chạy `npx remotion still src/index.ts ...`):
     ```powershell
     npx remotion still build <CompositionId> out/check/<ten_khung>.png --frame=N --scale=0.5
     ```
   - Tự kiểm tra hình ảnh đã chụp về: ánh sáng sạch `CLEAN_STUDIO`, 0 xuyên vật, khớp tay/IK tự nhiên, HUD/phụ đề sắc nét không che chủ thể, không lỗi `NaN`/rác hình.
   - Đối chiếu từng ảnh với các luật ở mục 3: không đế vuông lơ lửng, tay chạm đúng vật, màn hình có dữ liệu giao thức thật, tập đã gắn SFX.
   - Không tự render MP4 dài nếu người dùng chưa yêu cầu.
