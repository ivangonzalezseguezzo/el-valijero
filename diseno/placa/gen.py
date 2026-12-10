import segno, re, io, subprocess, zxingcpp, sys
from PIL import Image
URL="https://el-valijero.vercel.app/"
qr=segno.make(URL,error='q').svg_inline(scale=10,border=2,dark="#06140e",light="#ffffff",omitsize=True)
home=open('../../src/Home.tsx',encoding='utf-8').read()
svg=home[home.index('<svg viewBox'):home.index('</svg>')+6]
body=svg[svg.index('>')+1:-6]
bills=''.join(f'<g transform="rotate({d} {x+28} 80)"><rect x="{x}" y="24" width="56" height="80" rx="5" fill="#7fdc9f"/><circle cx="{x+28}" cy="50" r="13" fill="#4fae72"/><text x="{x+28}" y="57" text-anchor="middle" font-size="20" font-weight="900" fill="#06140e" stroke="none">$</text></g>' for d,x in [(-16,48),(-2,90),(15,134)])
case='<svg viewBox="0 0 240 180" width="400" height="300"><g stroke="#06140e" stroke-width="5" stroke-linejoin="round">'+bills+'<path d="M90 74V60q0-10 10-10h40q10 0 10 10v14" fill="none" stroke="#c9a227" stroke-width="11"/><rect x="22" y="72" width="196" height="100" rx="16" fill="#8a5a2b"/><path d="M22 108h196" fill="none"/><rect x="52" y="72" width="16" height="100" fill="#6b431d"/><rect x="172" y="72" width="16" height="100" fill="#6b431d"/><rect x="102" y="94" width="36" height="30" rx="6" fill="#c9a227"/><circle cx="120" cy="109" r="4" fill="#06140e" stroke="none"/></g></svg>'
open('placa.html','w',encoding='utf-8').write(f'''<!DOCTYPE html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@700;900&display=swap" rel="stylesheet">
<style>*{{margin:0;padding:0;box-sizing:border-box}}body{{width:1080px;height:1920px;overflow:hidden;background:radial-gradient(ellipse 90% 55% at 50% 0,#1f5a42,#0e2a20 55%,#07170f);color:#f1e9d0;font-family:Inter,sans-serif;display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:60px}}
.a{{font-family:Anton;font-weight:400}}.tag{{background:#a3140c;color:#fff;font-size:48px;padding:10px 36px;border-radius:8px}}
h1{{font-size:200px;line-height:1.05;color:#f0c93a;text-shadow:0 6px 0 #8a6d14,0 14px 0 #06140e}}
h2{{font-size:76px;line-height:1.15;margin-top:30px}}
.qr{{margin-top:46px;width:600px;background:#f1e9d0;border-radius:32px;padding:36px;box-shadow:0 16px 0 #b9ad87;color:#14261e}}.qr svg{{width:528px;height:528px;display:block;border-radius:12px}}
.qr p{{font-size:50px;margin-top:20px}}.url{{font-size:44px;font-weight:900;margin-top:55px;color:#f0c93a}}.s{{font-size:36px;font-weight:700;margin-top:16px}}svg{{flex:none}}</style>
<div class="a tag">ÚLTIMO MOMENTO</div><div style="margin-top:30px">{case}</div><div class="a" style="font-size:64px;letter-spacing:.6em;text-indent:.6em;margin-top:16px;line-height:1">EL</div><h1 class="a">VALIJERO</h1><h2 class="a">¿QUIÉN SE LLEVÓ LA PLATA?</h2>
<div class="qr">{qr}<p class="a">ESCANEÁ Y ENTRÁ</p></div><div class="url">el-valijero.vercel.app</div><div class="s">Allaná al culpable en 30 segundos</div>''')
