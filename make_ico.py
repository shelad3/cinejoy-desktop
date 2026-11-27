from pathlib import Path
import struct, zlib

png = Path('icon.png').read_bytes()
assert png[:8] == b'\x89PNG\r\n\x1a\n'
i = 8
idat = b''
w = h = 0
while i < len(png):
    ln = struct.unpack('>I', png[i:i+4])[0]
    t = png[i+4:i+8]
    d = png[i+8:i+8+ln]
    i += 12 + ln
    if t == b'IHDR':
        w, h = struct.unpack('>II', d[:8])
    if t == b'IDAT':
        idat += d

# ICO embedding PNG payload is supported by Windows Vista+
entry = bytes([0 if w == 256 else w, 0 if h == 256 else h, 0, 0, 1, 0, 32, 0])
entry += struct.pack('<I', len(png))
entry += struct.pack('<I', 6 + 16)
ico = b'\x00\x00\x01\x00' + struct.pack('<H', 1) + entry + png
Path('icon.ico').write_bytes(ico)
print('ok')
