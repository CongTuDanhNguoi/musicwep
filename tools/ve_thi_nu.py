# Vẽ cô gái canh cổng bằng pixel (áo choàng xanh, váy trắng ngả xanh) ra web/src/art/*.png.
# Chạy: python tools/ve_thi_nu.py [thư-mục-xem-thử]
import math
import os, struct, sys, zlib

# Bộ vẽ tối thiểu (không cần Pillow): tô đa giác, đường, elip và ghi PNG RGBA.
class Canvas:
    def __init__(self, w, h):
        self.w, self.h, self.p = w, h, {}
        self.t = lambda x, y: (x, y)

    def at(self, pts):
        return [tuple(int(round(v)) for v in self.t(x, y)) for x, y in pts]

    def point(self, xy, fill):
        self.dot(self.at([xy])[0], fill)

    def dot(self, xy, fill):
        x, y = int(round(xy[0])), int(round(xy[1]))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.p[x, y] = fill if len(fill) == 4 else fill + (255,)

    def line(self, pts, fill, width=1):
        self.stroke(self.at(pts), fill, width)

    def stroke(self, pts, fill, width=1):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for i in range(n + 1):
                x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
                for k in range(width):
                    o = k - (width - 1) // 2
                    self.dot((x + o, y) if abs(y1 - y0) > abs(x1 - x0) else (x, y + o), fill)

    def inside(self, pts):
        ys = [y for _, y in pts]
        for y in range(min(ys), max(ys) + 1):
            xs = sorted(x0 + (y - y0) * (x1 - x0) / (y1 - y0)
                        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1])
                        if min(y0, y1) <= y < max(y0, y1))
            for a, b in zip(xs[::2], xs[1::2]):
                for x in range(int(-(-a // 1)), int(b // 1) + 1):
                    yield x, y

    def polygon(self, pts, fill, outline=None):
        pts = self.at(pts)
        for xy in self.inside(pts):
            self.dot(xy, fill)
        self.stroke(pts + pts[:1], outline or fill)

    def ellipse(self, box, fill, outline=None):
        (x0, y0), (x1, y1) = self.at([box[:2], box[2:]])
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + 0.4, (y1 - y0) / 2 + 0.4
        inn = lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if inn(x, y):
                    edge = not (inn(x - 1, y) and inn(x + 1, y) and inn(x, y - 1) and inn(x, y + 1))
                    self.dot((x, y), outline if edge and outline else fill)

    def arc(self, box, start, end, fill):
        x0, y0, x1, y1 = box
        a = start
        while a <= (end if end > start else end + 360):
            r = math.radians(a)
            self.point(((x0 + x1) / 2 + (x1 - x0) / 2 * math.cos(r), (y0 + y1) / 2 + (y1 - y0) / 2 * math.sin(r)), fill)
            a += 3

    def rectangle(self, box, fill, outline=None):
        x0, y0, x1, y1 = box
        self.polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill, outline)
        for y in range(y0 + 1, y1):
            for x in range(x0 + 1, x1):
                self.point((x, y), fill)

    def save(self, path, scale=1, bg=(0, 0, 0, 0)):
        raw = b''.join(
            (bytes(1) + b''.join(bytes(self.p.get((x, y), bg)) * scale for x in range(self.w))) * scale
            for y in range(self.h))
        def chunk(t, d):
            return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
        with open(path, 'wb') as f:
            f.write(bytes([137, 80, 78, 71, 13, 10, 26, 10]) + chunk(b'IHDR', struct.pack('>IIBBBBB', self.w * scale, self.h * scale, 8, 6, 0, 0, 0))
                    + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))

W, H, C = 128, 200, 64
LINE = (24, 20, 40, 255)
HAIR, HAIR2, HAIR3 = (22, 20, 34), (46, 44, 72), (92, 96, 140)
SKIN, SKIN2, SKIN3 = (252, 231, 220), (236, 196, 188), (214, 160, 162)
B0, B1, B2, B3, B4 = (20, 34, 84), (32, 56, 122), (46, 84, 160), (76, 122, 196), (136, 180, 232)
WH, WH2, WH3 = (250, 251, 255), (214, 222, 240), (170, 184, 218)
SIL, GEM, GEM2 = (196, 208, 232), (40, 96, 220), (150, 214, 255)
RED, RED2 = (196, 44, 62), (240, 112, 120)

d = Canvas(W, H)
BODY = lambda x, y: (x, y + 16)
HEAD = lambda x, y: (63.5 + (x - 63.5) * 1.35, 57 + (y - 41) * 1.35)
d.t = BODY

def m(pts):  # đối xứng qua trục giữa
    return [(2 * C - 1 - x, y) for x, y in pts]

def poly(pts, fill, line=None):
    d.polygon(pts, fill=fill, outline=line or fill)

def both(pts, fill, line=None):
    poly(pts, fill, line); poly(m(pts), fill, line)

def seg(pts, color, w=1, sym=False):
    d.line(pts, fill=color, width=w)
    if sym: d.line(m(pts), fill=color, width=w)

def px(x, y, color, sym=False):
    d.point((x, y), fill=color)
    if sym: d.point((2 * C - 1 - x, y), fill=color)

# ---- tà áo kéo dài phía sau ----
both([(48, 92), (36, 130), (26, 156), (10, 168), (2, 175), (14, 179), (36, 178), (52, 172), (58, 120)], B1, B0)
both([(44, 108), (32, 148), (20, 166), (8, 174), (24, 175), (40, 166), (48, 130)], B2)
both([(40, 132), (30, 158), (16, 172), (30, 170), (40, 158)], B3)
seg([(46, 118), (36, 156), (22, 172)], B0, 1, True)
# ---- tóc sau ----
poly([(48, 8), (79, 8), (86, 30), (82, 70), (86, 96), (74, 104), (64, 90), (54, 104), (42, 96), (46, 70), (42, 30)], HAIR, HAIR)
seg([(45, 36), (49, 70), (45, 94)], HAIR2, 1, True)
# ---- váy: chuyển trắng sang xanh nhạt ----
skirt = [(54, 80), (73, 80), (79, 120), (85, 176), (72, 179), (55, 179), (42, 176), (48, 120)]
bands = [(250, 251, 255), (238, 242, 253), (222, 232, 251), (204, 222, 249), (184, 210, 246), (162, 196, 240), (140, 180, 232)]
bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
for x, y in list(d.inside(skirt)):  # toạ độ thân
    t = min(max((y - 96) / 78 * (len(bands) - 1), 0), len(bands) - 1.001)
    i = int(t) + (1 if (t - int(t)) * 16 > bayer[y % 4][x % 4] else 0)
    d.point((x, y), bands[min(i, len(bands) - 1)])
d.line(skirt + skirt[:1], B3)
for a, b in [((57, 84), (49, 175)), ((61, 86), (58, 177)), ((68, 86), (71, 177)), ((71, 84), (79, 174))]:
    seg([a, b], (160, 186, 232))
    seg([(a[0] + 1, a[1]), (b[0] + 1, b[1])], (252, 253, 255))
seg([(42, 176), (55, 179), (72, 179), (85, 176)], B3, 2)
# ---- hài ----
for x in (53, 66):
    poly([(x, 179), (x + 8, 179), (x + 6, 183), (x + 2, 183)], B2, B0); px(x + 3, 180, GEM2)
# ---- cổ, vai trần ----
poly([(59, 38), (68, 38), (68, 47), (59, 47)], SKIN)
seg([(59, 40), (63, 43), (68, 40)], SKIN2, 2)
both([(60, 46), (50, 49), (44, 55), (42, 66), (48, 68), (64, 62), (64, 46)], SKIN)
seg([(44, 56), (43, 66)], SKIN2, 1, True)
seg([(52, 53), (58, 55)], SKIN2, 1, True)
# ---- yếm quây xanh ----
poly([(51, 60), (76, 60), (74, 74), (73, 80), (54, 80), (53, 74)], B2, B0)
poly([(53, 62), (60, 62), (58, 78), (55, 78)], B3)
seg([(52, 61), (75, 61)], B4)
seg([(63, 63), (63, 76)], B1, 2)
# ---- đai trắng, nơ và tua ----
poly([(53, 76), (74, 76), (73, 84), (54, 84)], WH, WH3)
seg([(54, 80), (73, 80)], B4)
poly([(60, 77), (67, 77), (68, 82), (59, 82)], SIL, B1); poly([(62, 78), (65, 78), (65, 81), (62, 81)], GEM); px(62, 78, GEM2)
both([(61, 82), (54, 94), (52, 108), (55, 108), (58, 94), (63, 84)], B2, B0)
seg([(63, 84), (63, 128)], SIL)
for y in (98, 110, 128):
    poly([(63, y - 2), (65, y), (63, y + 2), (61, y)], GEM2, B2)
for x, y0, y1 in [(55, 108, 124), (63, 130, 146), (72, 100, 118)]:
    seg([(x, y0 - 6), (x, y0)], SIL); px(x, y0, WH); seg([(x, y0 + 1), (x, y1)], B2, 3); seg([(x - 1, y0 + 4), (x - 1, y1)], B4)
# ---- áo choàng tay rộng: ống tay buông từ vai xuống khuỷu rồi gập vào hai bàn tay ----
sleeve = [(48, 54), (41, 59), (34, 70), (30, 84), (29, 98), (32, 108), (39, 115), (49, 117), (58, 113), (62, 105), (57, 93), (54, 79), (48, 72), (50, 66)]
both(sleeve, B2, B0)
both([(41, 62), (34, 76), (32, 92), (33, 104), (37, 90), (40, 76), (47, 64)], B3)
both([(35, 92), (46, 86), (55, 93), (46, 96), (36, 104)], B1)
seg([(55, 93), (45, 97), (35, 94)], B0, 1, True)
# nẹp trắng dọc mép áo và viền tay áo buông
both([(48, 53), (52, 54), (50, 66), (54, 78), (51, 80), (46, 70), (45, 62)], WH, WH3)
seg([(32, 108), (39, 115), (49, 117), (58, 113), (62, 105), (57, 93)], WH, 3, True)
seg([(34, 105), (40, 111), (49, 113), (56, 110), (59, 104)], B4, 1, True)
for y in range(58, 76, 4):
    px(49, y, B3, True)
# thêu chim hạc trên hai tay áo
crane = ['....W.....', '...WW...W.', '..WWW..WW.', '.sWWWWWW..', '..sWWWW...', 'W..sWWWs..', '.WWWWWssW.', '...sWs..WW', '....s....W', '...W.W....']
for j, row in enumerate(crane):
    for i, ch in enumerate(row):
        if ch != '.':
            c = WH if ch == 'W' else B4
            d.point((37 + i, 98 + j), fill=c); d.point((2 * C - 1 - 37 - i, 98 + j), fill=c)
for x, y in [(36, 84), (52, 106), (33, 100)]:
    px(x, y, WH2, True); px(x + 1, y + 1, B4, True)
# ---- dây chuyền ngọc ----
seg([(56, 47), (59, 51), (63, 53), (68, 51), (71, 47)], SIL)
for x, y in [(58, 50), (61, 53), (66, 53), (69, 50)]:
    px(x, y, WH); px(x, y + 1, WH3)
poly([(63, 54), (65, 56), (63, 60), (61, 56)], GEM, B0); px(63, 55, GEM2)
# ---- búi tóc ----
d.t = HEAD
d.ellipse([49, 2, 78, 22], fill=HAIR)
d.ellipse([46, 8, 81, 32], fill=HAIR)
d.arc([53, 3, 74, 18], 190, 300, fill=HAIR3)
d.arc([56, 6, 71, 16], 200, 330, fill=HAIR2)
# ---- khuôn mặt anime: toạ độ thật trên khung, trục giữa x = 63.5 ----
d.t = lambda x, y: (x, y)
def at(x, y, color):
    d.dot((x, y), color)
d.polygon([(48, 22), (79, 22), (79, 40), (77, 46), (72, 51), (66, 56), (61, 56), (55, 51), (50, 46), (48, 40)], fill=SKIN, outline=SKIN3)
# mắt to: mi đậm, tròng xanh đậm dần sang sáng, hai điểm sáng cùng một phía
K, D, M, L, S = (28, 18, 40), (26, 34, 92), (56, 100, 196), (140, 200, 255), (238, 200, 196)
pal = {'k': K, 'w': WH, 'D': D, 'M': M, 'L': L, 'H': WH, 'K': (12, 10, 40), 's': S, 'l': SKIN3}
iris = ['wDDDDDDw', 'wHHDKKDw', 'wHHKKKDw', 'wDDKKDDw', 'wMDDDMHw', '.MLLLLM.', '..MLLM..']
lid_left = ['..kkkkkkk.', 'kkkkkkkkkk', 'k.........']
for x0, flip in ((50, False), (68, True)):
    for j, row in enumerate(lid_left):
        for i, ch in enumerate(row[::-1] if flip else row):
            if ch != '.':
                at(x0 + i, 34 + j, pal[ch])
    for j, row in enumerate(iris):
        for i, ch in enumerate(row):
            if ch != '.':
                at(x0 + 1 + i, 36 + j, pal[ch])
    for i in range(3, 7):
        at(x0 + i, 43, S)
# mày mảnh, mũi một chấm, môi nhỏ, má hồng gạch chéo
for x, y in [(52, 31), (53, 30), (54, 30), (55, 30), (56, 30), (57, 31)]:
    at(x, y, (122, 92, 112)); at(127 - x, y, (122, 92, 112))
at(64, 46, SKIN3)
for x, y in [(61, 49), (62, 50), (63, 50), (64, 50), (65, 50), (66, 49)]:
    at(x, y, RED)
at(63, 51, RED2); at(64, 51, RED2)
for x in (51, 54):
    for k in range(2):
        for bx in (x + k, 127 - x - k):
            at(bx, 46 - k, (244, 150, 160))
# tóc mái: các lọn nhọn rủ xuống chân mày, rẽ giữa
poly([(47, 14), (80, 14), (81, 40), (78, 33), (77, 27), (74, 33), (73, 26), (69, 31), (68, 22), (64, 27), (63, 20),
      (60, 28), (58, 23), (55, 32), (54, 25), (51, 34), (50, 28), (47, 40), (46, 28)], HAIR)
seg([(52, 17), (57, 15), (62, 17)], HAIR3, 1, True)
seg([(54, 20), (52, 26)], HAIR2, 1, True)
at(63, 24, RED); at(64, 24, RED); at(63, 25, RED2); at(64, 25, RED2); at(63, 23, RED2)  # hoa điền
# ---- hai lọn tóc dài trước ngực ----
d.t = BODY
both([(48, 8), (44, 22), (45, 44), (47, 66), (49, 80), (53, 92), (54, 74), (51, 54), (49, 36), (48, 24)], HAIR)
seg([(46, 24), (47, 46), (49, 66), (52, 84)], HAIR2, 1, True)
seg([(47, 34), (48, 46)], HAIR3, 1, True)
# ---- hai tay cầm cán đèn: miệng tay áo, cổ tay, cán, rồi hai nắm tay ôm lấy cán ----
STICK, STICK2, STICK3 = (146, 108, 70), (190, 150, 102), (78, 52, 34)
both([(42, 77), (50, 78), (55, 93), (46, 95), (38, 90)], B2)  # cẳng tay áo, nằm trước lọn tóc
seg([(41, 76), (50, 78)], B0, 1, True)
both([(49, 78), (53, 79), (56, 92), (52, 93)], WH, WH3)  # miệng tay áo
poly([(50, 81), (55, 82), (55, 88), (50, 86)], SKIN, SKIN3)
poly([(76, 84), (71, 85), (71, 91), (76, 89)], SKIN, SKIN3)
seg([(3, 73), (77, 89)], STICK, 2)
seg([(3, 72), (52, 83)], STICK2)
seg([(3, 75), (53, 86)], STICK3)
def fist(x, y):  # nắm tay nhìn từ phía mu: ngón cái ở trên, ba ngón gập ôm qua cán
    poly([(x + 2, y), (x + 7, y + 1), (x + 9, y + 3), (x + 9, y + 7), (x + 7, y + 9), (x + 2, y + 8), (x, y + 5), (x, y + 2)], SKIN, SKIN3)
    for k in (3, 5, 7):
        seg([(x + 4, y + k), (x + 8, y + k)], SKIN3 if k == 5 else SKIN2)
    seg([(x + 2, y + 1), (x + 6, y + 2)], (255, 244, 236))
    seg([(x + 1, y + 5), (x + 3, y + 7)], SKIN2)
fist(53, 80)
fist(65, 83)
# ---- khuyên tai ----
for y in (29, 31, 33):
    px(45, y, SIL, True)
both([(45, 35), (47, 38), (45, 43), (43, 38)], GEM, B0); px(45, 37, GEM2, True)
# ---- hoa cài, tua trâm ----
d.t = HEAD
for cx, cy, r in [(46, 14, 5), (43, 8, 3), (48, 6, 3)]:
    for sx in (cx, 2 * C - 1 - cx):
        poly([(sx, cy - r - 2), (sx + 2, cy - 2), (sx + r + 2, cy), (sx + 2, cy + 2), (sx, cy + r + 2), (sx - 2, cy + 2), (sx - r - 2, cy), (sx - 2, cy - 2)], B3, B0)
        poly([(sx, cy - r), (sx + r, cy), (sx, cy + r), (sx - r, cy)], B4)
        d.rectangle([sx - 1, cy - 1, sx + 1, cy + 1], fill=GEM2); d.point((sx, cy), fill=WH)
seg([(40, 14), (36, 6)], B3, 2, True); seg([(40, 19), (34, 18)], B3, 2, True)
for x, y1 in [(42, 36), (46, 30)]:
    for y in range(20, y1, 3):
        px(x, y, SIL, True); px(x, y + 1, WH3, True)
    seg([(x, y1), (x, y1 + 6)], B3, 2, True)
seg([(54, 6), (46, 1)], SIL, 1, True); px(45, 1, GEM2, True)
seg([(58, 4), (63, 1), (68, 4)], SIL); px(63, 1, GEM2); px(63, 3, GEM)

d.t = lambda x, y: (x, y)
for x, y in list(d.p):
    for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if q not in d.p or d.p[q] == (0, 0, 0, 1):
            if 0 <= q[0] < W and 0 <= q[1] < H:
                d.p[q] = (0, 0, 0, 1)
for q, c in d.p.items():
    if c == (0, 0, 0, 1):
        d.p[q] = LINE

# ---- đèn lồng (file riêng để đung đưa) ----
l = Canvas(22, 40)
l.line([(11, 0), (11, 7)], fill=SIL)
l.rectangle([6, 7, 15, 10], fill=(122, 74, 40), outline=LINE)
l.ellipse([2, 10, 19, 29], fill=(206, 62, 48), outline=LINE)
l.ellipse([6, 12, 15, 27], fill=(246, 142, 66))
l.ellipse([8, 15, 13, 24], fill=(255, 224, 140))
l.arc([5, 10, 16, 29], 90, 270, fill=(140, 36, 34)); l.arc([5, 10, 16, 29], 270, 90, fill=(140, 36, 34))
l.rectangle([6, 29, 15, 32], fill=(122, 74, 40), outline=LINE)
for x in (8, 11, 13):
    l.line([(x, 33), (x, 39 if x == 11 else 37)], fill=(232, 165, 72))

here = os.path.dirname(os.path.abspath(__file__))
art = os.path.join(here, '..', 'web', 'src', 'art')
os.makedirs(art, exist_ok=True)
d.save(os.path.join(art, 'thi-nu.png'))
l.save(os.path.join(art, 'den-long.png'))
if len(sys.argv) > 1:
    d.save(os.path.join(sys.argv[1], 'thi-nu-6x.png'), scale=6, bg=(30, 44, 70, 255))
    face = Canvas(52, 48)
    face.p = {(x - 38, y - 14): c for (x, y), c in d.p.items() if 38 <= x < 90 and 14 <= y < 62}
    face.save(os.path.join(sys.argv[1], 'mat-18x.png'), scale=18, bg=(30, 44, 70, 255))
