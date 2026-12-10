fonts='<link href="https://fonts.googleapis.com/css2?family=Anton&family=Special+Elite&family=Playfair+Display:wght@700;900&family=Fredoka:wght@500;700&family=Inter:wght@500;800&display=swap" rel="stylesheet">'
css='''*{margin:0;padding:0;box-sizing:border-box}body{width:1600px;height:1000px;background:#8a8a8a;padding:24px;font-family:Inter,sans-serif}
h1{font:800 30px Inter;color:#111;margin-bottom:18px}.row{display:flex;gap:20px}
.card{width:373px;height:880px;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;background:var(--bg);color:var(--ink)}
.name{background:#111;color:#fff;font:800 24px Inter;padding:14px;text-align:center}
.bar{background:var(--a);color:var(--on);padding:12px 18px;display:flex;justify-content:space-between;font-size:22px;font-family:var(--h);font-weight:var(--w)}
.in{padding:18px;display:flex;flex-direction:column;gap:14px;flex:1;font-family:var(--b)}
.title{font-family:var(--h);font-weight:var(--w);font-size:var(--ts);line-height:1.08;text-transform:var(--tt)}
.file{background:var(--panel);color:var(--pink);border-radius:8px;padding:18px;position:relative}
.stamp{display:inline-block;border:4px solid var(--a);color:var(--a);transform:rotate(-6deg);padding:3px 10px;font-family:var(--h);font-weight:var(--w);font-size:20px;margin-bottom:14px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.opt{background:var(--panel);color:var(--pink);border-radius:10px;border-bottom:5px solid var(--c);height:125px;padding:12px;font-size:17px;display:flex;flex-direction:column;justify-content:space-between}
.chips{display:flex;gap:6px}.chips i{width:22px;height:22px;border-radius:50%;background:var(--c)}
.btn{background:var(--a);color:var(--on);border-radius:10px;padding:16px;text-align:center;font-family:var(--h);font-weight:var(--w);font-size:26px;text-transform:uppercase}
.sw{display:flex;gap:8px;margin-top:auto}.sw b{flex:1;height:42px;border-radius:6px;border:2px solid #8886}
.zoc{background:var(--c);color:#111;padding:10px 18px;font-family:var(--h);font-weight:var(--w);font-size:18px;text-transform:uppercase}'''
def card(name,v):
    st=';'.join(f'--{k}:{x}' for k,x in v.items())
    opts=''.join(f'<div class="opt">{t}<div class="chips">{"<i></i>"*n}</div></div>' for t,n in [("Asfalto y maquinaria",2),("Señalización vial",0),("Consultoría en Miami",1),("Catering de inauguración",0)])
    sw=''.join(f'<b style="background:{v[k]}"></b>' for k in ['bg','panel','a','c','ink'])
    return f'<div class="card" style="{st}"><div class="name">{name}</div><div class="bar"><span>RONDA 1/3</span><span>00:12</span></div><div class="in"><div class="file"><div class="stamp">CONFIDENCIAL</div><div class="title">Repavimentación de la Ruta 9</div></div><div>Repartí tus $30M del presupuesto</div><div class="grid">{opts}</div><div class="btn">Firmar presupuesto</div><div class="sw">{sw}</div></div><div class="zoc">Último momento: allanan un despacho</div></div>'
def page(file,head,cards):
    open(file,'w',encoding='utf-8').write(f'<!DOCTYPE html><meta charset="utf-8">{fonts}<style>{css}</style><h1>{head}</h1><div class="row">{"".join(cards)}</div>')
base=dict(h="'Anton'",b="Inter",w="400",ts="38px",tt="uppercase")
pal={"A · Papel + rojo sello":dict(bg="#efe6d2",panel="#fffaf0",ink="#1c1a17",pink="#1c1a17",a="#c1121f",on="#fff",c="#e9b949"),
"B · Rojo TV + azul noche":dict(bg="#0b1536",panel="#17265c",ink="#fff",pink="#fff",a="#e10f21",on="#fff",c="#ffd60a"),
"C · Verde dinero + dorado":dict(bg="#0e2a20",panel="#f1e9d0",ink="#f1e9d0",pink="#14261e",a="#c9a227",on="#14140f",c="#4fae72"),
"D · Neón sobre negro":dict(bg="#08080c",panel="#17171f",ink="#fff",pink="#fff",a="#ff2bd6",on="#08080c",c="#2bf0ff")}
page('colores.html','Pregunta 3 · Paletas (misma letra en las cuatro)',[card(n,{**base,**v}) for n,v in pal.items()])
p=pal["A · Papel + rojo sello"]
typ={"1 · Condensada gigante":base,
"2 · Máquina de escribir":dict(h="'Special Elite'",b="'Special Elite'",w="400",ts="32px",tt="uppercase"),
"3 · Serif de boletín":dict(h="'Playfair Display'",b="'Playfair Display'",w="900",ts="34px",tt="none"),
"4 · Redonda de juego":dict(h="'Fredoka'",b="'Fredoka'",w="700",ts="36px",tt="none")}
page('letras.html','Pregunta 4 · Tipografías (mismos colores en las cuatro)',[card(n,{**p,**v}) for n,v in typ.items()])
