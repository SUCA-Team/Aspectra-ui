"""Sinh phần dữ liệu danh mục 30 máy cho src/mocks/data/catalog.ts (N-03).

Nguồn:
  - Aspectra-core/docs/research/nhom_b: products_groupA.csv, products_groupB.csv,
    review_assignment.csv (bình luận nào gán cho máy nào, như CatalogLoader của backend);
  - UIT-ViSFD Train/Dev/Test.csv (https://github.com/LuongPhan/UIT-ViSFD): số sao và nhãn gốc.

Số đánh giá, số sao trung bình và số lượt khen / trung tính / chê từng khía cạnh tính từ nhãn gốc
của các bình luận được gán, nên đúng với dữ liệu backend nạp vào. Khi backend công bố lượt phân tích
của mô hình, số sẽ lệch theo sai số của mô hình.

Chạy: python scripts/gen-mock-catalog.py <thư mục nhom_b> <thư mục ViSFD> > khối.ts
rồi thay khối giữa hai dòng đánh dấu trong catalog.ts.
"""

import csv
import json
import re
import sys
from collections import defaultdict

ASPECTS = ['GENERAL', 'PERFORMANCE', 'BATTERY', 'CAMERA', 'SCREEN', 'PRICE', 'DESIGN', 'FEATURES',
           'SER&ACC', 'STORAGE']
POLARITY = {'Positive': 0, 'Neutral': 1, 'Negative': 2}
# Nhãn và đơn vị như SPEC_LABELS ở src/api/adapters.ts, để màn quản lý sản phẩm đọc được.
SPECS = [('man_hinh', 'Màn hình', ''), ('chip', 'Chip', ''), ('ram_gb', 'RAM', ' GB'),
         ('rom_gb', 'Bộ nhớ trong', ' GB'), ('pin_mah', 'Pin', ' mAh'),
         ('camera_sau', 'Camera sau', ''), ('camera_truoc', 'Camera trước', ''),
         ('he_dieu_hanh', 'Hệ điều hành', '')]


def main(nhom_b: str, visfd: str) -> None:
    rows = {}
    for split in ('Train', 'Dev', 'Test'):
        with open(f'{visfd}/{split}.csv', encoding='utf8') as f:
            for r in csv.DictReader(f):
                rows[f'{split.lower()}:{r["index"]}'] = r
    products = []
    for name in ('products_groupA.csv', 'products_groupB.csv'):
        with open(f'{nhom_b}/{name}', encoding='utf8') as f:
            products += list(csv.DictReader(f))
    counts = {p['product_key']: {a: [0, 0, 0] for a in ASPECTS} for p in products}
    stars = defaultdict(list)
    with open(f'{nhom_b}/review_assignment.csv', encoding='utf8') as f:
        for a in csv.DictReader(f):
            r = rows[a['source_ref']]
            key = a['product_key']
            stars[key].append(int(r['n_star']))
            for aspect, pol in re.findall(r'\{([A-Z&]+)#(\w+)\}', r['label']):
                if aspect in ASPECTS and pol in POLARITY:
                    counts[key][aspect][POLARITY[pol]] += 1

    out = ['// [mã, hãng, tên, giá, tồn kho, số đánh giá, sao trung bình, thông số]',
           'const RAW_PRODUCTS: RawProduct[] = [']
    for p in products:
        key = p['product_key']
        s = stars[key]
        specs = json.loads(p['specs'])
        spec_ts = ', '.join(f"{json.dumps(label, ensure_ascii=False)}: "
                            f"{json.dumps(str(specs[k]) + unit, ensure_ascii=False)}"
                            for k, label, unit in SPECS if k in specs)
        avg = round(sum(s) / len(s), 2) if s else 0
        out.append(f"  ['{key}', '{p['brand']}', '{p['name']}', {int(p['price']):_}, {p['stock']}, "
                   f"{len(s)}, {avg}, {{ {spec_ts} }}],")
    out += [']', '',
            '// Số lượt [khen, trung tính, chê] theo thứ tự ASPECT_CODES.',
            'const ASPECT_COUNTS: Record<string, Triple[]> = {']
    for p in products:
        key = p['product_key']
        cells = ', '.join(f'[{a}, {b}, {c}]' for a, b, c in (counts[key][x] for x in ASPECTS))
        out.append(f'  {key}: [{cells}],')
    out.append('}')
    print('\n'.join(out))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
