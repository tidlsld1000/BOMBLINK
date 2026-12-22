"""Pack Blender's 7-character strips into the browser sprite atlas. Requires Pillow."""
from pathlib import Path
from PIL import Image
src=Path('/tmp/bomblink-people')
out=Image.new('RGBA',(224*12,256*7))
for frame in range(12):
    strip=Image.open(src/f'strip-{frame:02d}.png').convert('RGBA')
    assert strip.size==(224*7,256),strip.size
    for person in range(7):
        cell=strip.crop((person*224,0,(person+1)*224,256))
        out.paste(cell,(frame*224,person*256))
out.save(Path(__file__).resolve().parents[1]/'dist/village-people.webp',quality=94,method=6)
