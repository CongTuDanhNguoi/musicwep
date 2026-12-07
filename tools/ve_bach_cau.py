# Bạch Câu ngồi hiên: áo trắng, tóc dài, nâng chén, ôm chú poodle nâu. Lưới 120 x 108.
# Chạy: python tools/ve_bach_cau.py [thư-mục-xem-thử]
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
CUP, CUP2, GOLD, RED = (150, 206, 188), (216, 244, 232), (222, 176, 82), (180, 70, 76)

d = Canvas(W, H)

def poly(pts, fill, line=None):
    d.polygon(pts, fill=fill, outline=line or fill)

def seg(pts, color, w=1):
    d.line(pts, fill=color, width=w)

def px(x, y, color):
    d.dot((x, y), color)

# ---- tóc sau, bay nhẹ sang trái ----
poly([(50, 10), (70, 9), (78, 22), (77, 44), (82, 62), (76, 74), (70, 60), (52, 62), (40, 78), (22, 86), (30, 74), (28, 64), (38, 56), (44, 40), (44, 22)], HAIR)
seg([(46, 30), (42, 52), (32, 70), (24, 84)], HAIR2)
seg([(50, 40), (46, 60), (36, 76)], HAIR2)
seg([(74, 30), (73, 50), (79, 64)], HAIR2)
# ---- vạt áo trải trên sàn ----
poly([(42, 70), (80, 70), (94, 80), (110, 92), (114, 100), (100, 104), (60, 106), (22, 104), (8, 99), (14, 90), (30, 80)], R2, R0)
poly([(34, 82), (16, 96), (14, 100), (30, 102), (46, 94), (52, 82)], R1)
poly([(66, 84), (80, 96), (98, 102), (110, 98), (94, 86), (80, 78)], R1)
poly([(48, 86), (74, 86), (86, 100), (62, 103), (36, 100)], R3)
for a, b, c in [((52, 82), (40, 94), (24, 101)), ((70, 82), (82, 94), (100, 101)), ((60, 88), (58, 96), (50, 104)), ((66, 90), (70, 98), (76, 104))]:
    seg([a, b, c], R0)
# ---- thân áo ----
poly([(50, 40), (40, 46), (38, 62), (42, 78), (80, 78), (84, 60), (80, 46), (70, 40)], R3, R0)
poly([(40, 54), (44, 48), (48, 70), (43, 74)], R1)
poly([(78, 50), (82, 58), (79, 74), (72, 68)], R2)
poly([(53, 40), (60, 55), (68, 40)], SKIN)
seg([(51, 40), (62, 62), (66, 68)], SASH, 2)
seg([(70, 40), (62, 56)], SASH, 2)
seg([(53, 40), (62, 58)], R2, 1)
seg([(68, 40), (61, 54)], R2, 1)
poly([(43, 70), (79, 70), (80, 77), (42, 77)], SASH, LINE)
seg([(44, 72), (78, 72)], SASH2)
poly([(64, 77), (68, 77), (72, 94), (68, 96)], SASH, LINE)
seg([(66, 80), (69, 92)], SASH2)
# ---- cổ ----
poly([(55, 34), (66, 34), (66, 42), (60, 47), (55, 42)], SKIN)
seg([(55, 38), (60, 41), (66, 37)], SKIN2, 2)
# ---- đầu ----
d.ellipse([48, 8, 73, 30], fill=HAIR)
poly([(50, 17), (71, 17), (72, 27), (69, 33), (64, 38), (60, 40), (56, 38), (51, 32), (50, 26)], SKIN, SKIN3)
# tai
px(49, 26, SKIN); px(49, 27, SKIN2); px(72, 26, SKIN); px(72, 27, SKIN2)
# mày kiếm, mắt khép hờ ngắm trăng
for pts in ([(52, 22), (55, 22), (58, 23)], [(63, 23), (66, 22), (69, 22)]):  # mày kiếm đậm
    seg(pts, HAIR2)
seg([(52, 26), (54, 25), (58, 26)], LINE); px(52, 27, LINE)
seg([(63, 26), (67, 25), (69, 26)], LINE); px(69, 27, LINE)
for x in (55, 65):
    px(x, 26, (60, 42, 66)); px(x + 1, 26, (60, 42, 66)); px(x, 27, (128, 96, 130)); px(x + 1, 27, SKIN2)
px(55, 26, (250, 250, 255)); px(65, 26, (250, 250, 255))
px(61, 29, SKIN2); px(61, 30, SKIN2); px(60, 31, SKIN3)
seg([(58, 34), (60, 35), (62, 35), (63, 34)], (172, 100, 100))
# tóc mái rẽ lệch, hai lọn dài
poly([(48, 22), (50, 11), (60, 8), (72, 11), (74, 24), (70, 18), (68, 22), (66, 15), (62, 17), (60, 13), (56, 19), (52, 21), (50, 28)], HAIR)
seg([(60, 12), (54, 18), (51, 27)], HAIR, 2)
seg([(55, 12), (61, 10), (67, 13)], HAIR3)
poly([(48, 18), (46, 30), (48, 44), (45, 58), (48, 66), (50, 50), (50, 36), (50, 24)], HAIR)
poly([(72, 16), (74, 30), (73, 42), (77, 52), (74, 56), (71, 44), (72, 30)], HAIR)
seg([(47, 30), (48, 44), (46, 56)], HAIR2)
# búi tóc, trâm vàng, dải buộc
d.ellipse([55, 1, 67, 11], fill=HAIR)
seg([(57, 3), (62, 2)], HAIR3)
seg([(51, 7), (72, 4)], GOLD, 1); px(72, 3, GOLD); px(73, 4, GOLD)
seg([(57, 10), (65, 10)], SASH2)
# ---- tay áo trái đỡ chú chó ----
poly([(44, 46), (34, 54), (26, 70), (24, 86), (34, 90), (44, 82), (58, 82), (60, 74), (44, 70), (46, 58)], R3, R0)
poly([(34, 58), (28, 74), (28, 84), (36, 80), (40, 70)], R1)
seg([(26, 86), (34, 89), (43, 82), (57, 81)], SASH, 2)
# ---- chú poodle nâu kiểu đầu gấu: mảng lông liền, mép gợn xoăn, tai cụp dày ----
def fluff(cx, cy, rx, ry, base, lit, dark):
    """Một khối lông: elip có mép gợn sóng, sáng phía trên trái, tối phía dưới, rải nét xoăn."""
    def inside(x, y):
        a = math.atan2(y - cy, x - cx)
        k = 1 + 0.07 * math.cos(a * 11)
        return ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1
    pts = {(x, y) for x in range(cx - rx - 2, cx + rx + 3) for y in range(cy - ry - 2, cy + ry + 3) if inside(x, y)}
    for x, y in pts:
        edge = any(q not in pts for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        u, v = (x - cx) / rx, (y - cy) / ry
        shade = u * 0.45 + v * 0.9
        c = lit if shade < -0.35 else dark if shade > 0.55 else base
        if (x * 3 + y * 5) % 11 == 0:
            c = dark if c != dark else base      # nét xoăn tối
        elif (x * 3 + y * 5) % 11 == 1 and c != dark:
            c = lit                              # nét xoăn sáng
        px(x, y, DOG0 if edge else c)

# đuôi, thân, hai chân trước
fluff(59, 73, 4, 4, DOG1, DOG2, DOG0)
fluff(47, 74, 11, 9, DOG2, DOG3, DOG1)
fluff(41, 81, 4, 3, DOG2, DOG3, DOG1)
fluff(53, 81, 4, 3, DOG2, DOG3, DOG1)
for x in (39, 41, 43, 51, 53, 55):
    px(x, 83, DOG0)
# đầu tròn, chỏm lông, hai tai cụp
fluff(47, 60, 11, 10, DOG2, DOG3, DOG1)
fluff(47, 50, 7, 5, DOG2, DOG3, DOG1)
fluff(35, 64, 5, 9, DOG1, DOG2, DOG0)
fluff(59, 64, 5, 9, DOG1, DOG2, DOG0)
# mõm sáng
d.ellipse([42, 61, 52, 69], fill=(240, 190, 130))
seg([(43, 68), (46, 70), (48, 70), (51, 68)], DOG2)
# mắt tròn long lanh
for x in (41, 51):
    d.rectangle([x, 58, x + 2, 61], fill=LINE)
    px(x, 57, DOG0); px(x + 1, 57, DOG0)
    px(x, 58, (255, 255, 255)); px(x + 1, 58, (255, 255, 255)); px(x + 2, 61, (140, 100, 120))
# mũi, miệng, lưỡi
poly([(45, 63), (49, 63), (48, 65), (46, 65)], LINE)
px(46, 63, (150, 130, 150))
px(47, 66, DOG0)
seg([(44, 66), (45, 67), (46, 67)], DOG0); seg([(48, 67), (49, 67), (50, 66)], DOG0)
poly([(46, 68), (48, 68), (47, 70)], (236, 112, 128))
# má
px(39, 64, (232, 128, 110)); px(40, 64, (232, 128, 110)); px(54, 64, (232, 128, 110)); px(55, 64, (232, 128, 110))
# bàn tay đỡ dưới bụng chó
poly([(54, 76), (62, 75), (63, 79), (55, 81), (50, 79)], SKIN, SKIN3)
seg([(52, 78), (56, 78)], SKIN2)
# ---- tay áo phải và bàn tay nâng chén ----
poly([(76, 44), (86, 52), (94, 68), (100, 64), (92, 52), (98, 66), (96, 80), (84, 86), (76, 76), (80, 62), (74, 54)], R3, R0)
poly([(82, 62), (92, 68), (95, 78), (86, 83), (80, 74)], R2)
poly([(86, 70), (97, 56), (101, 62), (96, 80), (86, 84)], R3, R0)
poly([(90, 72), (96, 64), (95, 78), (89, 81)], R1)
seg([(97, 56), (101, 62)], SASH, 2)
poly([(94, 52), (98, 50), (101, 57), (97, 59)], SKIN, SKIN3)
poly([(90, 46), (95, 47), (98, 51), (95, 53), (90, 50)], SKIN, SKIN3)
poly([(86, 38), (96, 38), (94, 46), (88, 46)], CUP, LINE)
seg([(87, 39), (95, 39)], CUP2); px(89, 42, CUP2); px(89, 43, CUP2)
seg([(89, 47), (93, 47)], CUP)
seg([(88, 47), (92, 49)], SKIN2)

d.outline(LINE)

here = os.path.dirname(os.path.abspath(__file__))
d.save(os.path.join(here, '..', 'web', 'src', 'art', 'bach-cau.png'))
if len(sys.argv) > 1:
    d.save(os.path.join(sys.argv[1], 'bach-cau-7x.png'), scale=7, bg=(30, 44, 70, 255))
