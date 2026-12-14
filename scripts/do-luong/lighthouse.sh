#!/usr/bin/env bash
# Đo Lighthouse cho mục 7.1 của báo cáo: 5 trang × (di động, máy tính) × 3 lần trên bản build triển khai.
# Cách chạy và kết quả lần đo 14/12/2026: docs/DO-LUONG.md
#
#   BASE=http://localhost:8080 PORT=9335 bash scripts/do-luong/lighthouse.sh [thư-mục-kết-quả]
#
# Cần sẵn một trình duyệt Chromium mở cổng DevTools PORT, đã đăng nhập tài khoản người mua và có
# một máy trong giỏ (MH-06 phải đăng nhập mới xem được).
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="${1:-lighthouse-ket-qua}"
BASE="${BASE:-http://localhost:8080}"
PORT="${PORT:-9335}"
LH="${LH:-npx --yes lighthouse@13.8.0}"
mkdir -p "$OUT"
COMMON="--port=$PORT --output=json --quiet --only-categories=performance,accessibility,best-practices --max-wait-for-load=60000"

run() { # tên, đường dẫn, cấu hình, lần, cờ thêm
  local name=$1 path=$2 cfg=$3 i=$4; shift 4
  local preset=""
  [ "$cfg" = desktop ] && preset="--preset=desktop"
  $LH "$BASE$path" $COMMON $preset "$@" --output-path="$OUT/$name-$cfg-$i.json" 2>>"$OUT/errors.log"
  echo "$name $cfg $i -> $?"
}

# MH-06: giữ phiên đăng nhập (--disable-storage-reset) nhưng xóa bộ đệm HTTP trước mỗi lần,
# để vẫn đo như lần tải đầu.
for cfg in mobile desktop; do
  for i in 1 2 3; do
    PORT=$PORT node "$DIR/clear-cache.mjs"
    run MH-06 /cart $cfg $i --disable-storage-reset
  done
done
for spec in "MH-01|/" "MH-02|/products/8" "MH-03|/recommend?aspects=BATTERY,CAMERA" "MH-04|/analyze"; do
  name=${spec%%|*}; path=${spec#*|}
  for cfg in mobile desktop; do
    for i in 1 2 3; do run "$name" "$path" $cfg $i; done
  done
done
node "$DIR/lighthouse-median.mjs" "$OUT"
