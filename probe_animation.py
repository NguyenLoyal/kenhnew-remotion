#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
THE HARNESS — AUTOMATED ANIMATION PROBE (probe_animation.py)
Quét tĩnh siêu tốc (< 0.5s) toàn bộ file .tsx trong thư mục chỉ định để phát hiện
các vi phạm HOUSE RULES (src/rules/dynamics.md):
  1. dir={0} hoặc dir: 0 (Rule 3)
  2. Góc bắp tay > 75° không dùng IK hoặc khuỷu tay khuỳnh gorilla (Rule 2)
  3. Chuỗi in hoa không dấu tiếng Việt hoặc ký tự tiếng Việt tổ hợp NFD (Rule 6)
  4. Import module không tồn tại (Rule 4 - GwnE, GwnSets2...)
  5. Cảnh sơ sài < 12 dòng hoặc không dùng frame f (Rule 1 - Multi-beat)
"""

import sys
import os
import re
import time
import unicodedata
from typing import List, Dict, Tuple

# Đảm bảo UTF-8 cho console stdout/stderr trên Windows
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

# Danh sách từ khóa/cụm từ tiếng Việt IN HOA không dấu thường gặp cần bắt lỗi
UNACCENTED_VIETNAMESE_PATTERNS = [
    r'\bHO SO\b',
    r'\bCO THAT\b',
    r'\bPHAN\s+(?:[0-9]+|[IVXLCDM]+)\b',
    r'\bGIAI MA\b',
    r'\bBIEU TUONG\b',
    r'\bCAY KIM\b',
    r'\bMAT NA\b',
    r'\bQUAI VAT\b',
    r'\bTHUC SU\b',
    r'\bTIEM KEO\b',
    r'\bNGOT NGAO\b',
    r'\bCHIEC NOI\b',
    r'\bLO THUOC ME\b',
    r'\bCON HEM TOI\b',
    r'\bNAP CONG NGAM\b',
    r'\bDONG TRO TAN\b',
    r'\bLO SUOI\b',
    r'\bPHIEN TOA\b',
    r'\bLOI BUOC TOI\b',
    r'\bXA HOI\b',
    r'\bDAO DUC GIA\b',
    r'\bDANH GIA\b',
    r'\bKET BAI\b',
]

UNACCENTED_REGEX = re.compile('|'.join(UNACCENTED_VIETNAMESE_PATTERNS), re.IGNORECASE)

class Issue:
    def __init__(self, file_path: str, line_no: int, code: str, category: str, message: str, snippet: str = ""):
        self.file_path = file_path
        self.line_no = line_no
        self.code = code
        self.category = category
        self.message = message
        self.snippet = snippet

def find_tsx_files(target_path: str) -> List[str]:
    files = []
    if os.path.isfile(target_path):
        if target_path.endswith('.tsx') or target_path.endswith('.ts'):
            files.append(os.path.abspath(target_path))
        return files

    if not os.path.isdir(target_path):
        return []

    for root, dirs, filenames in os.walk(target_path):
        # Bỏ qua các thư mục phụ trợ
        dirs[:] = [d for d in dirs if d not in ('node_modules', '.git', 'out', 'dist', 'build', '.agent', 'archive_unused_backup')]
        for fn in filenames:
            if fn.endswith('.tsx') or fn.endswith('.ts'):
                files.append(os.path.abspath(os.path.join(root, fn)))
    return sorted(files)

def check_file(file_path: str) -> Tuple[List[Issue], int]:
    issues: List[Issue] = []
    scene_count = 0

    try:
        with open(file_path, 'r', encoding='utf-8', errors='replace') as f:
            content = f.read()
    except Exception as e:
        issues.append(Issue(file_path, 1, "E000", "IO_ERROR", f"Không đọc được file: {e}"))
        return issues, 0

    lines = content.splitlines()
    file_dir = os.path.dirname(file_path)

    # ----------------------------------------------------
    # 0. Check Ký tự tiếng Việt tổ hợp NFD (Rule 6 - NFD vs NFC)
    # ----------------------------------------------------
    if unicodedata.normalize('NFC', content) != content:
        for idx, line in enumerate(lines, 1):
            if unicodedata.normalize('NFC', line) != line:
                issues.append(Issue(
                    file_path, idx, "E006", "NFD_DIACRITICS",
                    "Phát hiện ký tự tiếng Việt tổ hợp (NFD) gây lỗi nhảy dấu chữ trên SVG/Canvas. Bắt buộc chuẩn hóa về NFC.",
                    line.strip()
                ))
                break

    # ----------------------------------------------------
    # 1. Check Module Imports Không Tồn Tại (Rule 4 / Missing Module)
    # ----------------------------------------------------
    import_matches = re.finditer(
        r'(?:import\s+(?:[\w*\s{},]+from\s+)?[\'"](\.[^\'"]+)[\'"]|require\([\'"](\.[^\'"]+)[\'"]\))',
        content
    )
    for m in import_matches:
        imp_rel = m.group(1) or m.group(2)
        base = os.path.normpath(os.path.join(file_dir, imp_rel))
        candidates = [
            base,
            base + '.tsx',
            base + '.ts',
            base + '.jsx',
            base + '.js',
            base + '.json',
            os.path.join(base, 'index.tsx'),
            os.path.join(base, 'index.ts'),
            os.path.join(base, 'index.jsx'),
            os.path.join(base, 'index.js'),
        ]
        if not any(os.path.exists(c) for c in candidates):
            line_no = content[:m.start()].count('\n') + 1
            issues.append(Issue(
                file_path, line_no, "E001", "MISSING_MODULE",
                f"Import module không tồn tại: '{imp_rel}' (đường dẫn giải quyết: {base})",
                lines[line_no - 1].strip() if line_no <= len(lines) else ""
            ))

    # ----------------------------------------------------
    # 2. Check từng dòng: dir=0, Góc bọ ngựa, Tiếng Việt không dấu
    # ----------------------------------------------------
    for idx, line in enumerate(lines, 1):
        stripped = line.strip()
        if not stripped or stripped.startswith('//') or stripped.startswith('/*') or stripped.startswith('*'):
            continue

        # A. Lỗi dir={0} hoặc dir: 0 (Rule 3)
        if re.search(r'\bdir\s*[:=]\s*\{?0\}?', line):
            issues.append(Issue(
                file_path, idx, "E002", "DIR_ZERO",
                "Lỗi dir={0} hoặc dir: 0 làm nhân vật tàng hình (scaleX=0). Bắt buộc dir={1} hoặc {-1}, dùng side: 0 để nhìn chính diện.",
                stripped
            ))

        # B. Lỗi góc bắp tay bọ ngựa > 75° mà không dùng IK (Rule 2)
        arm_matches = re.finditer(r'(?:aL|aR)\s*:\s*\[\s*(-?\d+(?:\.\d+)?)', line)
        for am in arm_matches:
            angle = abs(float(am.group(1)))
            if angle > 75:
                # Kiểm tra xem có IK handL/handR trong phạm vi 3 dòng lân cận không
                context_start = max(0, idx - 3)
                context_end = min(len(lines), idx + 3)
                context_block = "\n".join(lines[context_start:context_end])
                if 'handL' not in context_block and 'handR' not in context_block:
                    issues.append(Issue(
                        file_path, idx, "E003", "MANTIS_ARM",
                        f"Góc bắp tay |upperArm| = {angle}° > 75° mà không dùng IK handL/handR (lỗi tay càng bọ ngựa). Giới hạn góc <= 65° hoặc dùng IK solver.",
                        stripped
                    ))

        # C. Chuỗi in hoa không dấu tiếng Việt (Rule 6)
        str_literals = re.findall(r'["\'>]([^"\'<>]+)[<"\']', line)
        for s in str_literals:
            s_clean = s.strip()
            if not s_clean or len(s_clean) < 4:
                continue
            m_vn = UNACCENTED_REGEX.search(s_clean)
            if m_vn:
                matched_word = m_vn.group(0)
                issues.append(Issue(
                    file_path, idx, "E004", "VIETNAMESE_DIACRITICS",
                    f"Chuỗi in hoa không dấu tiếng Việt: '{matched_word}' trong \"{s_clean}\". 100% tiếng Việt trên màn hình phải có đầy đủ dấu thanh.",
                    stripped
                ))

    # ----------------------------------------------------
    # 3. Check Cảnh sơ sài (< 12 dòng hoặc không dùng f) (Rule 1)
    # ----------------------------------------------------
    if file_path.endswith('.tsx'):
        scene_defs = list(re.finditer(
            r'(?:const|function)\s+(S\d+_\w+|Scene\w+|[A-Z]\w*Scene\w*)\s*(?::\s*React\.FC<[^>]*>)?\s*=\s*(?:\([^)]*\)|[a-zA-Z0-9_]+)\s*=>',
            content
        ))

        if not scene_defs:
            scene_defs = list(re.finditer(
                r'const\s+([A-Za-z0-9_]+)\s*:\s*React\.FC<[A-Za-z0-9_]*SP>\s*=\s*(?:\([^)]*\)|[a-zA-Z0-9_]+)\s*=>',
                content
            ))

        scene_count = len(scene_defs)

        for i, s_match in enumerate(scene_defs):
            scene_name = s_match.group(1)
            start_pos = s_match.start()
            start_line = content[:start_pos].count('\n') + 1

            if i + 1 < len(scene_defs):
                end_pos = scene_defs[i + 1].start()
            else:
                export_pos = content.find('export const Scenes', start_pos)
                end_pos = export_pos if export_pos != -1 else len(content)

            scene_block = content[start_pos:end_pos].strip()
            scene_lines = [l for l in scene_block.splitlines() if l.strip()]
            line_count = len(scene_lines)

            body_idx = scene_block.find('=>')
            scene_body = scene_block[body_idx + 2:] if body_idx != -1 else scene_block

            has_f = bool(re.search(r'\bf\b', scene_body))

            if not has_f:
                issues.append(Issue(
                    file_path, start_line, "E005", "STATIC_SCENE",
                    f"Cảnh '{scene_name}' không sử dụng biến frame 'f' (cảnh đứng đơ, vi phạm Rule 1). Bắt buộc phải có nhịp thở, anticipation hoặc action.",
                    lines[start_line - 1].strip() if start_line <= len(lines) else ""
                ))
            elif line_count < 12:
                issues.append(Issue(
                    file_path, start_line, "W001", "SHALLOW_SCENE",
                    f"Cảnh '{scene_name}' chỉ có {line_count} dòng code (< 12 dòng). Cần tối thiểu 3 beats (Setup/Idle -> Anticipation -> Action -> Settle) theo Rule 1.",
                    lines[start_line - 1].strip() if start_line <= len(lines) else ""
                ))

    return issues, scene_count

def main():
    start_time = time.time()

    target = sys.argv[1] if len(sys.argv) > 1 else "src/girlwithneedle"

    script_dir = os.path.dirname(os.path.abspath(__file__))
    resolved_target = os.path.abspath(target)
    if not os.path.exists(resolved_target):
        alt_path = os.path.join(script_dir, target)
        if os.path.exists(alt_path):
            resolved_target = alt_path

    print("=" * 76)
    print("  THE HARNESS — AUTOMATED ANIMATION PROBE")
    print(f"  Target: {resolved_target}")
    print("=" * 76)

    tsx_files = find_tsx_files(resolved_target)
    if not tsx_files:
        print(f"[!] Không tìm thấy file .tsx/.ts nào trong: {resolved_target}")
        sys.exit(0)

    total_issues = []
    total_scenes = 0

    for fp in tsx_files:
        issues, scenes = check_file(fp)
        total_issues.extend(issues)
        total_scenes += scenes

    elapsed = time.time() - start_time

    errors = [i for i in total_issues if i.code.startswith('E')]
    warnings = [i for i in total_issues if i.code.startswith('W')]

    if not total_issues:
        print(f"\n[PASS] HOÀN HẢO! Đã quét {len(tsx_files)} file ({total_scenes} scenes) trong {elapsed:.3f}s.")
        print("  - 0 lỗi ký tự tổ hợp NFD (100% chuẩn NFC)")
        print("  - 0 lỗi dir=0")
        print("  - 0 lỗi càng bọ ngựa (arm > 75°)")
        print("  - 0 lỗi in hoa không dấu tiếng Việt")
        print("  - 0 lỗi thiếu module import")
        print("  - 100% scenes đạt chuẩn thời lượng multi-beat")
        print("=" * 76)
        sys.exit(0)

    print(f"\n[*] Đã quét {len(tsx_files)} files ({total_scenes} scenes) trong {elapsed:.3f}s:")
    print(f"    - Lỗi nghiêm trọng (FAIL): {len(errors)}")
    print(f"    - Cảnh báo (WARN):         {len(warnings)}\n")

    if errors:
        print("--- [CÁC LỖI BẮT BUỘC SỬA (ERRORS)] ---")
        for err in errors:
            rel_file = os.path.relpath(err.file_path, script_dir)
            print(f"  [FAIL] {rel_file}:{err.line_no} [{err.category}] {err.message}")
            if err.snippet:
                print(f"         > {err.snippet[:100]}")
        print()

    if warnings:
        print("--- [CÁC CẢNH BÁO CẦN LƯU Ý (WARNINGS)] ---")
        for w in warnings[:15]:
            rel_file = os.path.relpath(w.file_path, script_dir)
            print(f"  [WARN] {rel_file}:{w.line_no} [{w.category}] {w.message}")
            if w.snippet:
                print(f"         > {w.snippet[:100]}")
        if len(warnings) > 15:
            print(f"  ... và còn {len(warnings) - 15} cảnh báo khác.")
        print()

    print("=" * 76)
    if errors:
        print(f"KẾT QUẢ: THẤT BẠI — Phát hiện {len(errors)} lỗi nghiêm trọng cần khắc phục ngay!")
        sys.exit(1)
    else:
        print(f"KẾT QUẢ: ĐẠT (CÓ CẢNH BÁO) — 0 lỗi nghiêm trọng, {len(warnings)} cảnh báo.")
        sys.exit(0)

if __name__ == '__main__':
    main()
