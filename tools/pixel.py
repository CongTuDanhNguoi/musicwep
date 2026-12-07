"""Bộ vẽ pixel tối thiểu, chỉ dùng thư viện chuẩn: đa giác, đường, elip, viền, ghi PNG RGBA.
d.t là phép biến đổi toạ độ (dời thân, phóng to đầu) áp cho mọi hình trừ d.dot."""
import math
import struct
import zlib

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

    def outline(self, color):
        """Thêm viền 1 chấm quanh toàn bộ hình (gọi sau cùng, khi d.t đã trả về đồng nhất)."""
        edge = {q for x, y in self.p for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
                if q not in self.p and 0 <= q[0] < self.w and 0 <= q[1] < self.h}
        for q in edge:
            self.p[q] = color if len(color) == 4 else color + (255,)

    def crop(self, x0, y0, w, h):
        c = Canvas(w, h)
        c.p = {(x - x0, y - y0): v for (x, y), v in self.p.items() if x0 <= x < x0 + w and y0 <= y < y0 + h}
        return c
