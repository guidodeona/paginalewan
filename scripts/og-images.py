"""
Genera las imagenes para compartir (Open Graph, 1200x630) de cada articulo
de data/articles.json en assets/images/og/<id>.jpg.

WhatsApp, Facebook, X y LinkedIn muestran la vista previa grande solo si la
imagen tiene al menos ~1200x630. La foto del articulo se coloca entera y
nitida en el centro, sobre un fondo desenfocado de la misma foto, asi no se
recorta ni se estira aunque sea vertical o chica.

Uso (desde la raiz del proyecto; necesita Pillow: pip install pillow):
    python scripts/og-images.py           -> genera solo las que faltan
    python scripts/og-images.py --todas   -> regenera todas
"""
import json
import os
import sys

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

W, H = 1200, 630
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'images', 'og')


def build(src_path, out_path):
    src = ImageOps.exif_transpose(Image.open(src_path)).convert('RGB')
    bg = ImageOps.fit(src, (W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(28))
    bg = ImageEnhance.Brightness(bg).enhance(0.55)
    scale = min(H / src.height, W / src.width)
    fg = src.resize((round(src.width * scale), round(src.height * scale)), Image.LANCZOS)
    bg.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2))
    bg.save(out_path, 'JPEG', quality=85, optimize=True, progressive=True)


def main():
    regenerate = '--todas' in sys.argv
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(ROOT, 'data', 'articles.json'), encoding='utf-8') as f:
        articles = json.load(f)['articles']
    for article in articles:
        out = os.path.join(OUT_DIR, f"{article['id']}.jpg")
        if os.path.exists(out) and not regenerate:
            continue
        build(os.path.join(ROOT, article['image']), out)
        print('generada', os.path.relpath(out, ROOT))
    print('Listo. En el HTML del articulo, og:image y twitter:image tienen que apuntar a')
    print('https://activemosjoven.vercel.app/assets/images/og/<id>.jpg')


if __name__ == '__main__':
    main()
