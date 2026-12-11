import sys
def svg(size=1024, escala=1.0, traco=22, fundo=True, brilho=True):
    # rosto desenhado num quadro de 1024; 'escala' encolhe em torno do centro (área segura do Android)
    tr = f"translate(512 512) scale({escala}) translate(-512 -522)"
    rosto = f'''
      <path d="M 262 600 C 236 520, 232 440, 252 372 L 300 196 L 418 318 C 478 296, 546 296, 606 318 L 724 196 L 772 372 C 792 440, 788 520, 762 600 C 720 728, 610 790, 512 790 C 414 790, 304 728, 262 600 Z"/>
      <path d="M 314 262 Q 330 300 372 322"/>
      <path d="M 710 262 Q 694 300 652 322"/>
      <circle cx="398" cy="522" r="60"/>
      <circle cx="626" cy="522" r="60"/>
      <path d="M 462 650 Q 487 680 512 650 Q 537 680 562 650"/>
      <path d="M 512 624 L 512 650"/>
      <path d="M 330 612 L 188 586"/>
      <path d="M 330 646 L 192 670"/>
      <path d="M 694 612 L 836 586"/>
      <path d="M 694 646 L 832 670"/>'''
    cheios = '''
      <circle cx="412" cy="506" r="27"/>
      <circle cx="640" cy="506" r="27"/>
      <path d="M 486 596 L 538 596 L 512 624 Z" stroke-width="14" stroke-linejoin="round" stroke="url(#g)"/>'''
    luz = '''
      <circle cx="424" cy="494" r="9" fill="#fff"/>
      <circle cx="652" cy="494" r="9" fill="#fff"/>'''
    bg = ''
    if fundo:
        bg = '''<rect width="1024" height="1024" fill="#0A090E"/>
      <rect width="1024" height="1024" fill="url(#halo)"/>'''
    glow = ''
    if brilho:
        glow = f'''<g transform="{tr}" fill="none" stroke="url(#g)" stroke-width="{traco*1.6}" stroke-linecap="round" stroke-linejoin="round" opacity="0.32" filter="url(#blur)">{rosto}</g>'''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="g" gradientUnits="userSpaceOnUse" x1="230" y1="210" x2="800" y2="800">
      <stop offset="0" stop-color="#B57BFF"/>
      <stop offset="0.55" stop-color="#E062B8"/>
      <stop offset="1" stop-color="#FF9A4D"/>
    </linearGradient>
    <radialGradient id="halo" cx="512" cy="520" r="480" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#2A1838" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#0A090E" stop-opacity="0"/>
    </radialGradient>
    <filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>
  {bg}
  {glow}
  <g transform="{tr}" fill="none" stroke="url(#g)" stroke-width="{traco}" stroke-linecap="round" stroke-linejoin="round">{rosto}</g>
  <g transform="{tr}" fill="url(#g)" stroke="none">{cheios}</g>
  <g transform="{tr}">{luz}</g>
</svg>'''
alvos = {
  # nome: (tamanho, escala, traço, fundo, brilho)
  "icon.png": (1024, 1.12, 21, True, True),
  "icon-512.png": (512, 1.12, 23, True, True),
  "icon-192.png": (192, 1.12, 28, True, True),
  "apple-touch-icon.png": (180, 1.12, 28, True, True),
  "icon-maskable-512.png": (512, 0.92, 25, True, True),
  "adaptive-icon.png": (1024, 0.84, 24, False, True),
  "favicon.png": (64, 1.12, 44, True, False),
  "splash-icon.png": (1024, 0.9, 20, False, True),
}
import json
for n,(s,e,t,f,b) in alvos.items():
    open(n.replace(".png",".svg"),"w").write(svg(s,e,t,f,b))
open("vexonommy-icone.svg","w").write(svg(1024,1.12,21,True,True))
json.dump({k:v[0] for k,v in alvos.items()},open("alvos.json","w"))
