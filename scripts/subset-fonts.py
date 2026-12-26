#!/usr/bin/env python3
"""
Subset Smiley Sans (得意黑, OFL-1.1) to the exact characters used across
portfolio_v7 (src/content.ts, index.html, src/**/*.ts) plus essential UI/ASCII
characters, outputting public/fonts/smiley-sans-subset.woff2 (<= 150 KB).

Usage:
    python3 scripts/subset-fonts.py [--source /path/to/SmileySans-Oblique.ttf]
"""

from __future__ import annotations

import argparse
import io
import os
import pathlib
import sys
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "public" / "fonts" / "smiley-sans-subset.woff2"
CACHE_DIR = ROOT / ".cache" / "fonts"
SMILEY_VERSION = "v2.0.1"
SMILEY_ZIP_URL = (
    f"https://github.com/atelier-anchor/smiley-sans/releases/download/"
    f"{SMILEY_VERSION}/smiley-sans-{SMILEY_VERSION}.zip"
)
MAX_BYTES = 150 * 1024

# Common DWG / portfolio UI headings & labels so display headers never miss a glyph
EXTRA_UI_CHARS = (
    "0123456789"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    " .,:;!?()[]{}<>/-_+*=~≈±%°·—–…「」《》“”‘’、，。：；？！（）【】/"
    "唐铭池合肥工业大学机械工程届作品档案图集图册图纸标题栏"
    "图号比例版次设计者日期审核页共第张"
    "首屏总览项目详情概述设计仿真视频我的角色"
    "获奖明细表序号名称级别时间证书查看放大关闭上下一张"
    "成绩能力专业排名核心课程公差带奖学金英语六级技能形位公差框"
    "实习经历工艺卡数据统计教育背景主修课程联系邮箱复制已复制"
    "示意模型齿轮传动关节模块拆解重组隐藏显示盖板跳过开场动画"
    "亮色制图纸暗色蓝图夜班主题切换减少动态效果"
    "智态步导御风护翼省级大创威拉里国家一等奖二等奖三等奖"
    "构型压缩阶段云图对比优化前后拖动旋转滚轮缩放"
)


def collect_chars() -> set[str]:
    chars: set[str] = set(EXTRA_UI_CHARS)
    scan_paths: list[pathlib.Path] = []
    index_html = ROOT / "index.html"
    if index_html.exists():
        scan_paths.append(index_html)
    src_dir = ROOT / "src"
    if src_dir.exists():
        for ext in ("*.ts", "*.tsx", "*.js", "*.html", "*.css"):
            scan_paths.extend(sorted(src_dir.rglob(ext)))

    for path in scan_paths:
        text = path.read_text(encoding="utf-8", errors="ignore")
        for ch in text:
            code = ord(ch)
            # Keep printable ASCII, CJK Unified Ideographs, CJK symbols/punctuation,
            # fullwidth forms, Greek/math symbols used in engineering copy
            if (
                0x0020 <= code <= 0x007E
                or 0x00A0 <= code <= 0x024F
                or 0x2000 <= code <= 0x22FF
                or 0x3000 <= code <= 0x303F
                or 0x4E00 <= code <= 0x9FFF
                or 0xFF00 <= code <= 0xFFEF
            ):
                chars.add(ch)
    return chars


def resolve_source_font(cli_source: str | None) -> pathlib.Path:
    if cli_source:
        p = pathlib.Path(cli_source).expanduser().resolve()
        if not p.is_file():
            raise FileNotFoundError(f"Source font not found: {p}")
        return p

    env_src = os.environ.get("SMILEY_SANS_SRC")
    if env_src:
        p = pathlib.Path(env_src).expanduser().resolve()
        if p.is_file():
            return p

    cached = CACHE_DIR / "SmileySans-Oblique.ttf"
    if cached.is_file():
        return cached

    print(f"Downloading Smiley Sans {SMILEY_VERSION} from {SMILEY_ZIP_URL} ...")
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(SMILEY_ZIP_URL, timeout=60) as resp:
        data = resp.read()
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        for name in zf.namelist():
            if name.endswith("SmileySans-Oblique.ttf"):
                cached.write_bytes(zf.read(name))
                return cached
    raise RuntimeError("SmileySans-Oblique.ttf not found inside release zip")


def subset_font(src: pathlib.Path, out: pathlib.Path, chars: set[str]) -> int:
    try:
        from fontTools import subset as ft_subset
    except ImportError as exc:
        raise SystemExit(
            "fonttools (+ brotli) is required. Install with: pip install fonttools brotli"
        ) from exc

    out.parent.mkdir(parents=True, exist_ok=True)
    text = "".join(sorted(chars))
    unicodes = ",".join(f"U+{ord(c):04X}" for c in sorted(chars))
    args = [
        str(src),
        f"--unicodes={unicodes}",
        "--flavor=woff2",
        f"--output-file={out}",
        "--layout-features=*",
        "--desubroutinize",
        "--no-hinting",
    ]
    ft_subset.main(args)
    size = out.stat().st_size
    cjk_count = sum(1 for c in chars if 0x4E00 <= ord(c) <= 0x9FFF)
    print(
        f"Wrote {out.relative_to(ROOT)}: {size:,} bytes ({size / 1024:.1f} KB) | "
        f"{len(chars)} chars ({cjk_count} CJK)"
    )
    if size > MAX_BYTES:
        raise SystemExit(
            f"ERROR: Subset font {size} bytes exceeds {MAX_BYTES} byte (150 KB) limit!"
        )
    return size


def main() -> None:
    parser = argparse.ArgumentParser(description="Subset Smiley Sans to used glyphs.")
    parser.add_argument("--source", help="Path to SmileySans-Oblique.ttf or .otf")
    parser.add_argument(
        "--output", default=str(DEFAULT_OUT), help="Output woff2 path"
    )
    args = parser.parse_args()

    src = resolve_source_font(args.source)
    chars = collect_chars()
    subset_font(src, pathlib.Path(args.output).resolve(), chars)


if __name__ == "__main__":
    main()
