# Thư sinh áo trắng: nhỏ nhắn, tóc búi gọn, mắt lạnh, miệng thẳng, cuộn sách trên tay, ôm chú poodle nâu.
# Thay cho tools/ve_bach_cau.py (bản cũ nhân vật ngồi hiên, cười khép hờ). Lưới 120 x 108.
# Chạy: python tools/ve_thu_sinh.py [thư-mục-xem-thử]
import math
import os
import sys
from pixel import Canvas
W, H = 120, 108
LINE = (34, 22, 32)
HAIR, HAIR2, HAIR3 = (24, 20, 32), (52, 44, 66), (96, 88, 122)
SKIN, SKIN2, SKIN3 = (250, 226, 208), (232, 192, 176), (204, 150, 140)
R0, R1, R2, R3 = (150, 146, 162), (194, 190, 200), (226, 223, 228), (250, 248, 246)
SASH, SASH2 = (44, 46, 66), (86, 88, 116)
DOG0, DOG1, DOG2, DOG3 = (96, 50, 28), (150, 82, 40), (190, 114, 58), (224, 154, 90)
GOLD, RED = (222, 176, 82), (180, 70, 76)
PAPER, PAPER2 = (240, 232, 210), (206, 196, 168)
d = Canvas(W, H)
def poly(pts, fill, line=None):
    d.polygon(pts, fill=fill, outline=line or fill)
def seg(pts, color, w=1):
    d.line(pts, fill=color, width=w)
def px(x, y, color):
    d.dot((x, y), color)
# ---- tóc sau: búi gọn, không còn lọn dài ----
poly([(52, 12), (68, 11), (73, 22), (72, 36), (66, 42), (56, 42), (50, 34), (50, 22)], HAIR)
seg([(56, 16), (56, 36)], HAIR2)
# ---- vạt áo trải trên sàn: hẹp hơn, gọn dáng ----
poly([(46, 70), (76, 70), (86, 80), (96, 92), (100, 100), (88, 104), (60, 106), (32, 104), (22, 99), (28, 90), (36, 80)], R2, R0)
poly([(38, 84), (24, 96), (26, 100), (40, 102), (50, 94), (52, 84)], R1)
poly([(66, 84), (78, 96), (92, 102), (98, 98), (88, 88), (78, 80)], R1)
poly([(50, 86), (72, 86), (82, 100), (62, 103), (40, 100)], R3)
for a, b, c in [((52, 82), (40, 94), (26, 101)), ((70, 82), (82, 94), (96, 101)), ((60, 88), (58, 96), (50, 104))]:
    seg([a, b, c], R0)
# ---- thân áo: vai hẹp, eo thon ----
poly([(52, 40), (44, 46), (42, 62), (45, 78), (78, 78), (81, 62), (77, 46), (68, 40)], R3, R0)
poly([(43, 50), (47, 46), (50, 70), (45, 74)], R1)
poly([(77, 50), (80, 58), (78, 74), (72, 68)], R2)
poly([(53, 40), (60, 54), (67, 40)], SKIN)
seg([(52, 40), (61, 60), (65, 67)], SASH, 2)
seg([(68, 40), (61, 54)], SASH, 2)
seg([(53, 40), (61, 57)], R2, 1)
seg([(67, 40), (61, 53)], R2, 1)
poly([(45, 70), (78, 70), (79, 76), (44, 76)], SASH, LINE)
seg([(46, 72), (77, 72)], SASH2)
poly([(63, 76), (67, 76), (70, 92), (66, 94)], SASH, LINE)
seg([(65, 80), (68, 91)], SASH2)
# ---- cổ ----
poly([(56, 34), (66, 34), (66, 42), (61, 46), (56, 42)], SKIN)
seg([(56, 38), (61, 40), (66, 37)], SKIN2, 2)
# ---- đầu: nhỏ, khuôn mặt thon ----
d.ellipse([50, 9, 71, 30], fill=HAIR)
poly([(51, 17), (70, 17), (71, 27), (68, 33), (63, 37), (59, 39), (55, 37), (52, 32), (51, 26)], SKIN, SKIN3)
px(50, 26, SKIN); px(50, 27, SKIN2); px(71, 26, SKIN); px(71, 27, SKIN2)
# mày sắc, chếch xuống phía sống mũi: vẻ lạnh
seg([(53, 20), (58, 23)], HAIR2)
seg([(63, 23), (68, 20)], HAIR2)
# mắt hẹp, mí nặng xéo xuống phía trong, tròng trắng và đồng tử lộ ra dưới mí
seg([(53, 25), (58, 26)], LINE)
seg([(62, 26), (67, 25)], LINE)
for x in range(54, 58): px(x, 26, (240, 236, 240))
for x in range(63, 67): px(x, 26, (240, 236, 240))
for x in range(55, 58): px(x, 27, LINE)
for x in range(63, 66): px(x, 27, LINE)
px(55, 26, (60, 42, 66)); px(64, 26, (60, 42, 66))
px(61, 29, SKIN2); px(61, 30, SKIN2); px(60, 31, SKIN3)
# miệng thẳng, không cười
seg([(59, 34), (63, 34)], (172, 100, 100))
# ---- tóc mái sắc, đuôi tóc mai ngắn ----
poly([(50, 22), (50, 12), (60, 8), (71, 10), (72, 18), (68, 15), (60, 14), (54, 18), (51, 24)], HAIR)
seg([(60, 10), (54, 16), (51, 24)], HAIR, 2)
seg([(55, 11), (62, 9), (68, 12)], HAIR3)
poly([(49, 20), (48, 30), (50, 36), (52, 30), (51, 22)], HAIR)
# búi tóc cao, trâm vàng, dải buộc đen
d.ellipse([56, 1, 68, 11], fill=HAIR)
seg([(58, 3), (63, 2)], HAIR3)
seg([(53, 7), (70, 5)], GOLD, 1)
seg([(58, 10), (66, 10)], SASH2)
# ---- tay áo trái đỡ chú chó ----
poly([(44, 46), (35, 54), (28, 70), (26, 86), (35, 90), (44, 82), (57, 82), (59, 74), (44, 70), (46, 58)], R3, R0)
poly([(35, 58), (30, 74), (30, 84), (37, 80), (40, 70)], R1)
seg([(27, 86), (35, 89), (43, 82), (56, 81)], SASH, 2)
# ---- chú poodle nâu: giữ nguyên như bản trước ----
def fluff(cx, cy, rx, ry, base, lit, dark, wave=0.07):
    """Một khối lông: elip có mép gợn sóng, sáng phía trên trái, tối phía dưới, rải nét xoăn."""
    def inside(x, y):
        a = math.atan2(y - cy, x - cx)
        k = 1 + wave * math.cos(a * 11)
        return ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1
    pts = {(x, y) for x in range(cx - rx - 2, cx + rx + 3) for y in range(cy - ry - 2, cy + ry + 3) if inside(x, y)}
    for x, y in pts:
        edge = any(q not in pts for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        u, v = (x - cx) / rx, (y - cy) / ry
        shade = u * 0.45 + v * 0.9
        c = lit if shade < -0.35 else dark if shade > 0.55 else base
        if (x * 3 + y * 5) % 11 == 0:
            c = dark if c != dark else base
        elif (x * 3 + y * 5) % 11 == 1 and c != dark:
            c = lit
        px(x, y, DOG0 if edge else c)
fluff(59, 73, 4, 4, DOG1, DOG2, DOG0)
fluff(47, 74, 11, 9, DOG2, DOG3, DOG1)
fluff(41, 81, 4, 3, DOG2, DOG3, DOG1)
fluff(53, 81, 4, 3, DOG2, DOG3, DOG1)
for x in (39, 41, 43, 51, 53, 55):
    px(x, 83, DOG0)
fluff(34, 66, 5, 8, DOG1, DOG2, DOG0)
fluff(60, 66, 5, 8, DOG1, DOG2, DOG0)
fluff(47, 59, 13, 13, DOG2, DOG3, DOG1, wave=0.025)
d.ellipse([42, 61, 52, 70], fill=(240, 190, 130))
eye = ['.kkk.', 'kwwkk', 'kwwkk', 'kkkkk', '.kkv.']
for x in (39, 51):
    for j, row in enumerate(eye):
        for i, ch in enumerate(row):
            if ch != '.':
                px(x + i, 56 + j, {'k': LINE, 'w': (255, 255, 255), 'v': (140, 100, 120)}[ch])
poly([(45, 63), (49, 63), (48, 65), (46, 65)], LINE)
px(46, 63, (150, 130, 150))
px(47, 66, DOG0)
seg([(44, 66), (45, 67), (46, 67)], DOG0); seg([(48, 67), (49, 67), (50, 66)], DOG0)
poly([(46, 68), (48, 68), (47, 70)], (236, 112, 128))
for x in (37, 55):
    d.rectangle([x, 63, x + 2, 64], fill=(232, 128, 110))
poly([(54, 76), (62, 75), (63, 79), (55, 81), (50, 79)], SKIN, SKIN3)
seg([(52, 78), (56, 78)], SKIN2)
# ---- tay áo phải cầm cuộn sách ----
poly([(76, 44), (86, 52), (92, 66), (98, 64), (92, 52), (98, 66), (96, 80), (84, 86), (76, 76), (80, 62), (74, 54)], R3, R0)
poly([(82, 62), (92, 68), (95, 78), (86, 83), (80, 74)], R2)
poly([(86, 70), (97, 56), (101, 62), (96, 80), (86, 84)], R3, R0)
poly([(90, 72), (96, 64), (95, 78), (89, 81)], R1)
seg([(97, 56), (101, 62)], SASH, 2)
poly([(94, 52), (98, 50), (101, 57), (97, 59)], SKIN, SKIN3)
poly([(90, 46), (95, 47), (98, 51), (95, 53), (90, 50)], SKIN, SKIN3)
# cuộn sách: tờ giấy giữa hai đầu cuộn, dải đỏ buộc
d.ellipse([81, 34, 86, 46], fill=PAPER2, outline=LINE)
d.ellipse([94, 34, 99, 46], fill=PAPER2, outline=LINE)
poly([(85, 36), (95, 36), (95, 44), (85, 44)], PAPER, LINE)
seg([(87, 39), (93, 39)], SASH2)
seg([(87, 42), (93, 42)], SASH2)
seg([(88, 44), (91, 48)], RED)
d.outline(LINE)
here = os.path.dirname(os.path.abspath(__file__))
d.save(os.path.join(here, '..', 'web', 'src', 'art', 'bach-cau.png'))
if len(sys.argv) > 1:
    d.save(os.path.join(sys.argv[1], 'thu-sinh-7x.png'), scale=7, bg=(30, 44, 70, 255))
