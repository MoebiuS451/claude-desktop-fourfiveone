# Builds docs/preview.png (2x2 composite, 1280x720) and docs/social-preview.png
# (1280x640) from renders in tools/shots (fire-shoot.ps1), with a mock thread
# drawn over the scene in the default palettes' real colors (glass, messages).
# python -I tools/compose.py
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'tools' / 'shots'
DOCS = ROOT / 'docs'
F = Path('C:/Windows/Fonts')


def font(name, size):
    return ImageFont.truetype(str(F / name), size)


NIGHT = dict(glass=(5, 7, 12), user=(24, 18, 15), border=(122, 62, 28), assistant=(7, 10, 17), text=(236, 231, 223),
             sub=(179, 176, 170), accent=(240, 135, 74), tool=(12, 17, 26))
PAPER = dict(glass=(248, 242, 232), user=(241, 226, 204), border=(201, 141, 93), assistant=(252, 249, 243),
             text=(43, 32, 22), sub=(90, 74, 59), accent=(168, 70, 27), tool=(243, 234, 220))


def glass(img, box, tint, opacity, radius=14):
    region = img.crop(box).filter(ImageFilter.GaussianBlur(10))
    over = Image.new('RGB', region.size, tint)
    region = Image.blend(region, over, opacity)
    mask = Image.new('L', region.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, region.size[0] - 1, region.size[1] - 1), radius, fill=255)
    img.paste(region, box[:2], mask)


def thread(img, p):
    """A mock conversation: column, user message, reply with heading, tool row, prompt box."""
    d = ImageDraw.Draw(img)
    W, H = img.size
    x0, x1 = int(W * 0.24), int(W * 0.76)
    glass(img, (x0, 40, x1, H - 150), p['glass'], 0.45)
    d = ImageDraw.Draw(img)
    # user message
    d.rounded_rectangle((x0 + 150, 70, x1 - 24, 132), 10, fill=p['user'], outline=p['border'], width=2)
    d.text((x0 + 172, 86), 'At what temperature does paper burn?', font=font('segoeui.ttf', 22), fill=p['text'])
    # reply
    d.rounded_rectangle((x0 + 24, 152, x1 - 24, 380), 10, fill=p['assistant'])
    d.text((x0 + 48, 168), 'Four hundred and fifty-one', font=font('georgiab.ttf', 30), fill=p['text'])
    body = ['Degrees Fahrenheit: about 233 °C, the autoignition', 'point Bradbury chose for his title. The fire below',
            'reads your context the same way: 451 °F is the', 'thread\'s relaunch threshold.']
    for i, line in enumerate(body):
        d.text((x0 + 48, 218 + i * 32), line, font=font('segoeui.ttf', 22), fill=p['sub'])
    # tool row
    d.rounded_rectangle((x0 + 24, 396, x0 + 330, 434), 8, fill=p['tool'])
    d.ellipse((x0 + 40, 409, x0 + 52, 421), fill=p['accent'])
    d.text((x0 + 64, 402), 'Read  notes/fahrenheit.md', font=font('consola.ttf', 20), fill=p['sub'])
    # prompt box, over the fire
    glass(img, (x0, H - 130, x1, H - 60), p['glass'], 0.62, 16)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((x0, H - 130, x1, H - 60), 16, outline=p['border'], width=2)
    d.text((x0 + 24, H - 108), 'Reply to Claude…', font=font('segoeui.ttf', 22), fill=p['sub'])
    d.ellipse((x1 - 58, H - 116, x1 - 18, H - 76), fill=p['accent'])


def label(img, text, dark=True):
    d = ImageDraw.Draw(img)
    f = font('segoeuib.ttf', 30)
    col = (236, 231, 223) if dark else (43, 32, 22)
    d.text((28, 22), text, font=f, fill=col)


def tile(name, mock=None, caption=None, dark=True):
    img = Image.open(SHOTS / f'{name}.png').convert('RGB').resize((1280, 720), Image.LANCZOS)
    if mock:
        thread(img, mock)
    if caption:
        label(img, caption, dark)
    return img.resize((640, 360), Image.LANCZOS)


def composite():
    out = Image.new('RGB', (1280, 720))
    out.paste(tile('t-dark', NIGHT, 'Dark · midnight'), (0, 0))
    out.paste(tile('t-light', PAPER, 'Light · vellum', dark=False), (640, 0))
    out.paste(tile('e-ab', None, 'Engine: tongues+particles'), (0, 360))
    out.paste(tile('e-d', None, 'Engine: volume'), (640, 360))
    d = ImageDraw.Draw(out)
    d.line((640, 0, 640, 720), fill=(0, 0, 0), width=2)
    d.line((0, 360, 1280, 360), fill=(0, 0, 0), width=2)
    DOCS.mkdir(exist_ok=True)
    out.save(DOCS / 'preview.png', optimize=True)


def engines():
    out = Image.new('RGB', (1280, 720))
    for (name, cap), xy in zip([('e-a', 'tongues (default)'), ('e-b', 'particles'), ('e-ab', 'tongues+particles'), ('e-d', 'volume')],
                               [(0, 0), (640, 0), (0, 360), (640, 360)]):
        out.paste(tile(name, None, 'Engine: ' + cap), xy)
    d = ImageDraw.Draw(out)
    d.line((640, 0, 640, 720), fill=(0, 0, 0), width=2)
    d.line((0, 360, 1280, 360), fill=(0, 0, 0), width=2)
    out.save(DOCS / 'engines.png', optimize=True)


def banner():
    img = Image.open(SHOTS / 't-banner.png').convert('RGB').resize((1280, 640), Image.LANCZOS)
    d = ImageDraw.Draw(img)
    title = font('georgiab.ttf', 80)
    w = d.textlength('desktop-fourfiveone', font=title)
    d.text(((1280 - w) / 2, 180), 'desktop-fourfiveone', font=title, fill=(240, 232, 220))
    sub = font('georgia.ttf', 34)
    line = 'A fire along the bottom of the Claude desktop app'
    w = d.textlength(line, font=sub)
    d.text(((1280 - w) / 2, 292), line, font=sub, fill=(200, 192, 182))
    small = font('segoeui.ttf', 24)
    tag = 'a Claude Code mod  ·  after Fahrenheit 451'
    w = d.textlength(tag, font=small)
    d.text(((1280 - w) / 2, 350), tag, font=small, fill=(240, 135, 74))
    img.save(DOCS / 'social-preview.png', optimize=True)


if __name__ == '__main__':
    composite()
    engines()
    banner()
    for f in ('preview.png', 'engines.png', 'social-preview.png'):
        print(f, (DOCS / f).stat().st_size)
