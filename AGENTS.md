# Quy tắc kỹ thuật & định hướng sáng tạo — KenhNew (Cinematic Documentary 3D)

> Áp dụng cho toàn bộ AI Agents (Claude Desktop, Claude Duet, Claude Code) và lập trình viên làm việc trong dự án `D:\TestTaoVideo\KenhNew`.
> Trước khi dựng cảnh mới, đọc kèm [src/rules/dynamics.md](src/rules/dynamics.md) và dùng token chuyển động tại [src/rules/motionTokens.ts](src/rules/motionTokens.ts).
> **Mẫu vàng (Golden Reference) từ tập 5 trở đi: `src/ep04_lostpilots/`**, xem mục 6. `src/ep02_trafigura/` vẫn là mẫu cho phòng xử, cảng đêm, văn phòng. Tập 1 giữ kiểu dựng cũ đã duyệt, không lấy làm mẫu cho tập mới.

---

## 1. Định hướng thẩm mỹ (BẮT BUỘC, từ tập 2 trở đi)

- **Thể loại**: phim tài liệu điều tra công nghệ và tài chính bằng tiếng Anh, độ hoàn thiện kiểu HBO / Netflix / LEMMiNO / fern.
- **Không khí**: thực tế, trầm sắc, tương phản sáng tối rõ, có chiều sâu. Mặt và tay nhân vật luôn phải đọc được.
- **CẤM**: tối đen kinh dị, băng VHS, sọc quét, rung lắc rùng rợn, vignette nặng; ánh sáng ban ngày phẳng lì kiểu hoạt hình; bề mặt bóng như đồ nhựa.
- **Dữ liệu**: số, ngày, tên tổ chức, mã hồ sơ phải đúng nguồn. Không bịa tên tệp. Biểu đồ minh hoạ ghi `SCHEMATIC` hoặc `ILLUSTRATIVE`.
- **Chữ**: bản 16:9 không có phụ đề cứng, chỉ nhãn HUD 1 đến 4 từ. Văn bản tiếng Việt phải đủ dấu.

### 1.1 Ánh sáng 3 lớp + AO
- Mọi cảnh 3D đủ: **key** có hướng và đổ bóng · **rim** tách vai và tóc khỏi nền · fill thấp · bóng mềm · AO. Dùng `three()` (CineKit), `courtLights()`, `officeLights()`, `heroLights()` làm mẫu; đèn 0 là key, đèn 1 là rim.
- `cineEnv(cam, {...})` là môi trường mặc định: `spec` (hạ bóng gương toàn cảnh), `aoK` (độ đậm AO), `sh2` (tầm đổ bóng của đèn thứ hai), `dof` (độ sâu trường ảnh thật `{z, k, max}`), `bloom`, `gr: G_CINE`. Sân khấu có sẵn `fp` (điểm lấy nét) và `fk` (độ xoá phông).
- Máy ở xa thì dùng đèn toả tròn (không `d`/`cut`), nếu không vũng sáng hình nón sẽ lộ mép trên nền.

### 1.2 Chất liệu lì
- Da: `matteSkin`; tóc: `matteHair` + lọn xếp lớp; vải: `fabric`. Đồ vật dùng vật liệu của `src/core/CineKit.tsx`: `wainscot` (pano gỗ có gờ chỉ), `joinery` (gỗ có thớ), `tufted`/`hide` (da), `brass`, `satin`, `plaster`, `pages` (giấy có chữ).
- `gl` (độ bóng) từ 0.03 đến 0.15 cho hầu hết mọi thứ, chỉ kim loại và kính cao hơn; `gk` là hạt sần bám mặt vật, luôn có. Không dùng `rimMat` để giả viền sáng: viền sáng phải do đèn rim tạo ra.

### 1.3 Nhân vật
- Dùng `mannequin()` trong `src/core/MannequinBody.tsx`, mặt nặn bằng `FaceSculpt.tsx`. Mỗi tập có một tệp dàn nhân vật (mẫu `Ep02Cast.tsx`): mỗi người một bộ `face`, `hair`, `H`, `build`, `fit`, `seed` riêng, **không ai trùng mặt ai**. Người phụ dùng `extra()`. Nhân vật là hình minh hoạ, không cố vẽ giống chân dung người thật.
- **Hướng nhìn**: truyền `...lookChain(f, [{at, p}, …])`, chuỗi trễ mắt → đầu → vai → thân có sẵn. Không đổi `gaze` đột ngột bằng toán tử điều kiện, không bắt cổ vặn quá 100°.
- **Bàn tay 5 ngón 3 khớp** luôn chạm vật thật, truyền qua `poseL`/`poseR` hoặc `holdL`/`holdR`: `restOn` (úp lên mặt phẳng), `gripWrap` (nắm cán), `holdEdge` (giữ mép hồ sơ), `typeOn` (gõ phím), `pinchAt` (kẹp vật nhỏ). Tay không làm gì thì để trống, nhân vật tự buông tay (đứng) hoặc đặt lên đùi (ngồi).
- **Ngồi**: `sit: {y: <cao mặt ghế>}`, mông và đùi trên mặt ghế, bàn chân trên sàn. Người đứng thì ghế của họ phải được `hide`.
- **Cửa, nắp, tay gạt không tự mở**: phải có người kéo. Mẫu `pullDoor()` (hai tay ôm tay gạt, lùi theo cung mở) và `sealPiece()` (mảnh vỡ rơi, nảy, nằm yên).

### 1.4 Bối cảnh
- Phòng nào cũng có phào, pano giật cấp, độ dày bàn và vách, ghế đủ chân + tay vịn + đệm, đạo cụ nhỏ (micro cổ ngỗng, hồ sơ gáy còng, giấy, ly nước, bút, đèn bàn). Có hàm sẵn trong CineKit.
- **Trang phục toà án Anh**: từ tháng 10/2008, thẩm phán High Court xử án dân sự mặc áo choàng dân sự hai vạch đỏ và KHÔNG đội tóc giả; luật sư ở Commercial Court mặc vest. Tóc giả chỉ dùng cho án hình sự.
- Không dùng nguyên quốc huy, logo hay thương hiệu thật; huy hiệu là hình cách điệu.

---

## 2. Chuẩn kỹ thuật Remotion & Lõi 3D (KHÔNG ĐƯỢC VI PHẠM)

1. **Độ phân giải & tốc độ khung hình**:
   - Video ngang (chuẩn chính): **1920×1080 @ 30fps** (SVG viewBox nội bộ `960×540` scale sắc nét 2×).
   - Video dọc (Shorts/Reels): **1080×1920 @ 30fps** (truyền `viewSize={[540, 960]}` cho `StudioFrame`/`Film` và chỉnh `cx`/`cy` camera tương ứng).
2. **Dùng đúng bộ lõi 3D tại `src/core/`** (không tự viết lại engine từ đầu, không import chéo ra ngoài `KenhNew`):
   - `src/core/CoreRay.tsx`: Lõi dò tia 3D (SDF · BVH/AABB). Ba đường dựng ảnh:
     - *Studio đang phát*: Crisp Preview BMP 489×273.
     - *Xuất MP4 (mặc định) và Studio khi dừng 150 ms*: **BMP thích ứng 720×405** (`RENDER_BMP_PX`) có khử răng cưa mép, bóng, AO, hạt sần, độ sâu trường ảnh, quầng sáng. Chữ, HUD, biểu đồ, chuyển cảnh Forensic OS nằm ngoài ảnh nên vẫn là vector 1080p.
     - *SVG nét đầy đủ*: chỉ cho **Thumbnail** và **tập 1** (`<RenderPathContext.Provider value="svg">`, hoặc `hq` trên `Ray`). Không đổi đường dựng của tập 1.
     - Nội dung dán lên mặt phẳng 3D (màn hình, tờ giấy) khai báo qua `over` theo `id` của mặt phẳng; dùng kiểu `Warp` trong `Ep02Screens.tsx` để chữ bám đúng phối cảnh. Mép lớp dán được làm mượt bằng mặt nạ độ phủ, vật phía trước tự che.
   - `src/core/CoreEng.tsx`: Nền toán 3D, hệ trục `Fr`, camera phối cảnh `HCam`/`camLook`/`handheld`, IK 2 khớp `ik2`, hàm màu & phép chiếu `pj`.
   - `src/core/CoreKit.tsx`: Preset `CLEAN_STUDIO`, `cleanStudioEnv`, `StudioFrame`/`Film`, HUD hiện đại (`StudioHud`, `StudioClock`, `MetricBar`), phụ đề gọn sạch (`CleanCap`, `ViCap`, `EnCap`), `Glow`, `Motes`, `Fade`.
   - `src/core/MannequinBody.tsx` + `FaceSculpt.tsx`: nhân vật chuẩn điện ảnh (mục 1.3). `src/core/CineKit.tsx`: vật liệu lì, đạo cụ, ghế, màn hình, bộ đèn (mục 1.1, 1.2).
   - `src/core/CoreBody.tsx`: Rig nhân vật cũ `person()`, bước đi chống trượt chân `gait()`/`walkAt()`, bàn tay **5 ngón 3 khớp** `povHand()` + các thế tay `gripWrap()`, `holdEdge()`, `typeOn()`, `restOn()`, `restHand()`, `pinchAt()`, `mixHand()`, `sleeve()`, `pov()` (`gripDiag()` là bản cũ của tập 1).
3. **0 `<filter>` và CẤM CSS `blur`**:
   - Tuyệt đối **0 thẻ SVG `<filter>`** (`feGaussianBlur`, `feDropShadow`, v.v.).
   - Tuyệt đối **cấm CSS `filter: blur(...)` và `backdrop-filter: blur(...)`** vì làm chậm render và sai nhất quán giữa các khung.
   - Muốn tạo ánh sáng dịu/quầng sáng: dùng `<radialGradient>` thuần SVG (`Glow`) hoặc `bloom` của `Env`. Muốn xoá phông: dùng `dof` của `Env` (tính trong JS), không dùng CSS.
4. **0 `NaN` trong toàn bộ khung hình**:
   - Mọi toạ độ, kích thước, góc quay, tỷ lệ nội suy phải được bảo vệ khỏi `NaN` / `Infinity` / chia cho `0`.
   - Dùng `f1`, `f2`, `f4`, `clamp` từ `CoreEng.tsx` khi xuất thuộc tính SVG.
5. **Chuẩn màu `#RRGGBB` 6 ký tự**:
   - Cấm đặt tên component/biến trùng từ khoá toàn cục (`Promise`, `Map`, `Set`, `Image`, `Error`, `Audio`): lỗi HMR trong Studio.
   - Mọi mã màu truyền vào `hx()`, `mix()`, vật liệu (`plainMat`, `woodMat`, `cloth`, `skinMat`, `emitMat`, `CLEAN_STUDIO`, `fog`, `bg`, `Glow`, HUD) bắt buộc dùng đúng định dạng hex 6 ký tự `#RRGGBB` (ví dụ `#2563eb`, `#0f172a`). Không dùng hex rút gọn `#fff` hay chuỗi `rgb()`/`rgba()` trong hàm xử lý màu `hx()`.
6. **Chuẩn giải phẫu, bàn tay 5 ngón 3 khớp & IK**:
   - Cận cảnh bàn tay bắt buộc dùng `povHand` (5 ngón, 3 khớp thuôn rõ ràng, khe ngón tách, có móng, cổ tay nối mượt vào cẳng tay).
   - Khi nắm vật trụ/cầm dụng cụ: dùng `gripWrap` (truyền đúng bán kính vật) để ngón ôm sát mặt ngoài, không xuyên vật. Khi đặt tay lên mặt phẳng: dùng `restOn` / `restHand`. Khi kẹp vật nhỏ: dùng `pinchAt`.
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
   - Giọng `-16 LUFS`, đỉnh tổng <= `-1 dBTP`. Mọi SFX, nhất là `sfx_hit`, phải thấp hơn giọng ít nhất 5.5 dB (tập 1: 5 dB) ở MỌI cửa sổ 0.1 s đang có giọng. Đo bằng `scripts/check_ep01_mix.py` / `scripts/check_ep02_mix.py`, phải ra `ĐẠT`; chạy thêm `--fit` mỗi khi đổi mốc tiếng hoặc khi tệp trong `audio_lib` bị thay.
   - Mốc tiếng lấy từ hình thật, không gõ tay: tập 1 dùng `scripts/gen_ep01_cues.mjs`, tập 2 dùng `scripts/gen_ep02_cues.mjs`, chạy lại mỗi khi đổi mốc đồ họa.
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
   - Đo bằng `node scripts/check_body.mjs 16 <từ> <đến>` (tập 2 thêm `--ep02`): 0 tay lún thân, 0 tay với hụt. Mắt chỉ được lệch thoáng qua (dưới 12 khung) lúc đang quay đầu.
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
12. **Trần tốc độ render**: mục tiêu dưới 1.5 giây CPU mỗi khung, trần 2.0 giây. Đo bằng `node scripts/prof_ray.mjs [--ep02 | --ep04] <khung…>` (script này cũng báo `NaN` và `<filter>`). Cảnh nặng thì gom khối vào `S.grp`, dùng `seen()` để bỏ vật ngoài khung, giảm chi tiết lớp nền xa, xoá phông bằng `dof` (vùng nhoè tự lấy mẫu thưa). KHÔNG dùng `--gl=angle`.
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
- `scripts/check_body.mjs`: đo lệch hướng nhìn, tầm với và tay xuyên thân; `--short` đo bản dọc, `--ep02` / `--ep04` đo tập 2 / tập 4.
- `scripts/gen_ep02_cues.mjs`, `scripts/check_ep02_mix.py`: bản tương ứng cho tập 2 (chạy gen trước, rồi check với `--fit`).
- `scripts/gen_ep04_cues.mjs`, `scripts/check_ep04_mix.py`: bản cho tập 4, chép hai tệp này cho tập mới.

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
   - Ảnh chụp phải ở chế độ render thật (`isRendering`), KHÔNG dùng `--gl=angle`, gồm mọi cảnh chủ chốt + cận mặt + cận bàn tay, để ở `out/check_<ep>/`. Mở từng ảnh ra soi rồi mới báo cáo.
   - Tự kiểm tra hình ảnh đã chụp về: ánh sáng 3 lớp + AO, chất liệu lì, 0 xuyên vật, khớp tay/IK tự nhiên, HUD/phụ đề sắc nét không che chủ thể, không lỗi `NaN`/rác hình.
   - Đối chiếu từng ảnh với các luật ở mục 3: không đế vuông lơ lửng, tay chạm đúng vật, màn hình có dữ liệu giao thức thật, tập đã gắn SFX.
   - Không tự render MP4 dài nếu người dùng chưa yêu cầu.

---

## 6. Mẫu vàng: `src/ep04_lostpilots/` (Claude Duet chép theo cho tập 5, 6 và về sau)

Tập mới sao chép CẤU TRÚC và cách làm của tập 4, không sao chép cảnh. Muốn làm gì thì mở đúng tệp:

| Cần làm | Chép theo |
|---|---|
| Mốc câu, mốc từng từ (`at`, `to`, `wf`), 6 khoảng lặng nhạc `DIP` | `Ep04Data.ts`. Không gõ số khung bằng tay trong cảnh |
| Bảng màu, phông chữ đóng gói, sân khấu 3 đèn + AO + xoá phông | `Ep04Assets.tsx`: `C4`, `useFonts`, `Stage`, `cutCam` |
| Chữ dán lên mặt vật trong cảnh 3D (màn hình, giấy, biển) | `OnFace` / `Warp`. Chữ là vector 1080p, mặt vật phát sáng bằng `faceQuad` + `glowMat` |
| Tờ giấy cong cầm tay | `Ep04Props.tsx`: `sheet` → `sheetGeo` (giấy ăn sáng thật) → `sheetOver` (chỉ in mực; mảng trong mờ bọc bằng `Tint`; mỗi hàng chữ nằm gọn trong một dải giấy) |
| Khe ghép, vạch, nan cửa mảnh không đứt nét ở xa | `seam()` / `cover()` trong `Ep04Assets.tsx`, nhân `skew(h)` khi nét chạy ngang hướng nhìn |
| Nhãn, số liệu, đồng hồ | `Ep04Hud.tsx`: `Lab`, `Stat`, `Clock`. Ví dụ giả định luôn có `Illus` (`ILLUSTRATION`) |
| Lời trích, lời khai, văn bản, tiền phạt, bảng kê | Giấy hồ sơ 2D: `Ep04Paper.tsx` (`Desk`, `Page`, `Marker` bút dạ quang, `Stamp` con dấu, `Quote` phiếu lời khai, `cam2` máy quay 2D) và cảnh mẫu trong `Ep04Docs.tsx`. Gần như không tốn thời gian render |
| Sóng âm, đèn mức rung theo giọng | `WaveRoll`, `WaveClip`, `Meter`, `level(f)`: đọc `voice_env_ep04.json`, đo từ wav thật bằng `scripts/gen_ep04_voice_env.py`. Không vẽ sóng sin giả |
| Máy bay, nhà ga, ống lồng, xe sân đỗ, cột đèn, bão tuyết 3 lớp | `Ep04Jet.tsx` (tỉ lệ 737-800 đo theo ảnh chụp) và `Ep04Field.tsx`. Ống lồng luôn ở bên TRÁI máy bay; mũi về +z thì trái là −x |
| Xung sáng chạy dọc đường bay, sóng lan ở sân bay | `Pulse`, `Ripple`, `comet` trong `Ep04Map.tsx` |
| Hai tay cầm giấy, măng-sét sơ mi | `gripPaper`, `pilotArm`, `shirtCuff` trong `Ep04Props.tsx`. Ngón cái bè dùng trường `tb` của `povHand` |
| Bản đồ Mỹ thật có bề dày, hai tầng bản đồ | `Ep04Map.tsx` + `usgeo.json` |
| Dàn nhân vật, đồng phục, cầu vai | `Ep04Cast.tsx`: `CAST`, `act`, `extra` |
| Dòng thời gian, khựng hai vạch (Pause), co cảnh về một chấm | `Ep04Timeline.tsx`: `Shot {at, hold, shrink, fade}` |
| Tiếng bám hình | `mark()` trong cảnh → `gen_ep04_cues.mjs` → `Ep04Sfx.tsx` → `check_ep04_mix.py --fit` |
| Ảnh bìa nét cao | `Ep04Thumb.tsx`: `RayPx` bật dò tia mịn, đăng ký bằng `<Still>` |

Luật rút ra từ tập 4:
- **Cận cảnh phải nhẹ**: truyền `trim` (mét) cho `act()` để bỏ phần cơ thể ngoài khung, `pov` khi máy đặt ngang mắt nhân vật, `cast: false` cho phím và núm nhỏ. Nhờ vậy buồng lái và cận tờ giấy xuống dưới 1.5 giây mỗi khung.
- **Không dùng khối hộp 3D trơn để kể số tiền, trích dẫn hay án phạt.** Chuyển sang trang giấy sáng màu ấm: vừa dễ đọc, vừa ngắt tông xanh tối. Tài liệu dựng lại phải ghi `EDITORIAL RECREATION`, không dùng con dấu hay quốc huy thật.
- **Mỗi 3 đến 5 giây phải có một thay đổi nhìn thấy được**: cắt góc máy, thẻ trượt vào, quẹt dạ quang, số chạy. Neo vào từ trong câu (`wf`), không rải đều máy móc.
- **Người ở cỡ trung hoặc qua vai**, tối đa 3 đến 4 người trong khung. Không dựng sảnh rộng đông người.
- **Không vẽ đốm sáng giả chữ** trên bảng, đồng hồ, biển: hoặc là chữ thật (vector), hoặc để trống.
- **Hình phải đúng với câu đang đọc**: bảng báo đã cất cánh thì máy bay không còn đậu ở cổng, người lái chuyến đó không còn đứng ở sảnh.
- **Mỗi con số hay lời trích trên màn hình phải đọc được nguồn**; nguồn chưa chắc thì ghi rõ (`SUSPECTED`, `PER …`) hoặc bỏ.
- **Trước khi báo xong, theo đúng thứ tự**: `tsc` → `probe_animation.py` → `gen_ep04_cues.mjs` → `check_ep04_mix.py --fit` → `check_body.mjs 6 --ep04` → `prof_ray.mjs --ep04 <khung…>` → bundle → chụp vào `out/check_<ep>/` → tự mở từng ảnh.
