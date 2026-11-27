from struct import pack
import zlib

w = h = 256
bg = (18, 18, 24, 255)
fg = (235, 70, 70, 255)
pixels = [[bg for _ in range(w)] for _ in range(h)]
cx = cy = 128
R = 86
r = 52
gap = 34
for y in range(h):
    for x in range(w):
        dx = x - cx + 0.5
        dy = y - cy + 0.5
        d2 = dx * dx + dy * dy
        if r * r <= d2 <= R * R:
            if not (dx > 0 and abs(dy) < gap):
                pixels[y][x] = fg

raw = b''.join(b'\x00' + b''.join(bytes(p) for p in row) for row in pixels)

def chunk(t, d):
    c = pack('>I', len(d)) + t + d
    return c + pack('>I', zlib.crc32(c[4:]) & 0xffffffff)

png = b'\x89PNG\r\n\x1a\n'
png += chunk(b'IHDR', pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
png += chunk(b'IDAT', zlib.compress(raw, 9))
png += chunk(b'IEND', b'')

with open('icon.png', 'wb') as f:
    f.write(png)
print('ok')
