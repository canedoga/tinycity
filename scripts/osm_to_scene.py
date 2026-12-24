#!/usr/bin/env python3
"""
Converte footprints reais do OSM (data/copacabana_block.json) numa cena 3D
autossuficiente (prototypes/tiny-street-real.html) — prédios reais extrudados,
estilizados "tiny-realista", com praia/mar/palmeiras de contexto.

Uso: python3 scripts/osm_to_scene.py
Executar com -I quando o input for não-confiável. Aqui o input é dado público OSM.
"""
import json, math, hashlib, os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC  = os.path.join(HERE, "data", "copacabana_block.json")
OUT  = os.path.join(HERE, "prototypes", "tiny-street-real.html")

d = json.load(open(SRC, encoding="utf-8"))
ways = [e for e in d["elements"] if e.get("type") == "way" and e.get("geometry")]

# referência de projeção = centro do bbox dos pontos
lats = [p["lat"] for w in ways for p in w["geometry"]]
lons = [p["lon"] for w in ways for p in w["geometry"]]
lat0 = sum(lats) / len(lats)
lon0 = sum(lons) / len(lons)
mLat = 111320.0
mLon = 111320.0 * math.cos(math.radians(lat0))

def proj(p):
    x = (p["lon"] - lon0) * mLon
    z = -(p["lat"] - lat0) * mLat   # norte = -z
    return [round(x, 2), round(z, 2)]

def height_for(w):
    t = w.get("tags", {})
    lv = t.get("building:levels")
    if lv:
        try: return round(float(str(lv).split(";")[0]) * 3.2, 1)
        except: pass
    # placeholder determinístico (até ligar o DATA.RIO): Copacabana é densa, mid/high-rise
    h = int(hashlib.md5(str(w["id"]).encode()).hexdigest(), 16)
    return round(10 + (h % 1000) / 1000 * 34, 1)   # 10..44 m

buildings = []
for w in ways:
    poly = [proj(p) for p in w["geometry"]]
    # remover ponto de fechamento duplicado
    if len(poly) > 1 and poly[0] == poly[-1]:
        poly = poly[:-1]
    if len(poly) < 3:
        continue
    buildings.append({
        "poly": poly,
        "h": height_for(w),
        "name": w.get("tags", {}).get("name", ""),
    })

# centralizar no origin
allx = [pt[0] for b in buildings for pt in b["poly"]]
allz = [pt[1] for b in buildings for pt in b["poly"]]
cx = (min(allx) + max(allx)) / 2
cz = (min(allz) + max(allz)) / 2
for b in buildings:
    b["poly"] = [[round(x - cx, 2), round(z - cz, 2)] for x, z in b["poly"]]

print(f"prédios: {len(buildings)} | ref lat/lon {lat0:.5f},{lon0:.5f} | "
      f"extensão ~{max(allx)-min(allx):.0f}x{max(allz)-min(allz):.0f} m")

DATA = json.dumps(buildings, separators=(",", ":"))

HTML = """<!doctype html><html lang="pt-br"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Copacabana real — tiny-realista</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#cfe4ee;font-family:system-ui,sans-serif}
#hud{position:fixed;left:12px;top:12px;z-index:10;background:rgba(255,255,255,.75);padding:9px 12px;border-radius:12px;font-size:12px;line-height:1.5;max-width:270px}
#hud b{font-size:13px}kbd{background:#1a2430;color:#fff;border-radius:4px;padding:1px 5px;font-size:11px}
#toggle{margin-top:5px;cursor:pointer;color:#0b6;text-decoration:underline}</style></head>
<body><div id="hud"><b>Quadra real de Copacabana</b><br>
__N__ prédios reais (OpenStreetMap), extrudados e estilizados.<br>
Arraste/scroll pra câmera · <kbd>WASD</kbd> anda · <kbd>espaço</kbd> auto-gira
<div id="toggle">alternar vista miniatura</div></div>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const BUILDINGS = __DATA__;
const scene=new THREE.Scene();scene.background=new THREE.Color('#cfe4ee');
scene.fog=new THREE.Fog('#cfe4ee',120,320);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,0.1,2000);camera.position.set(120,110,120);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,6,0);
controls.maxPolarAngle=Math.PI/2.15;controls.enableDamping=true;
scene.add(new THREE.HemisphereLight('#eaf4ff','#d9c3a3',0.85));
const sun=new THREE.DirectionalLight('#fff2d6',1.6);sun.position.set(90,160,60);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);const s=220;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:1,far:500});
sun.shadow.bias=-0.0003;scene.add(sun);
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const walls=['#f3ead6','#e9dcc2','#dfe9ea','#efd9c6','#e6e0d2','#f0e2d0','#d9e3df','#efe3c9','#e8ddc8'];
// chão
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshStandardMaterial({color:'#8a8577',roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.1;ground.receiveShadow=true;scene.add(ground);
// prédios reais
let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;
for(const b of BUILDINGS){
  const shape=new THREE.Shape();
  b.poly.forEach((p,i)=>{i?shape.lineTo(p[0],p[1]):shape.moveTo(p[0],p[1]);
    minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);minz=Math.min(minz,p[1]);maxz=Math.max(maxz,p[1]);});
  const geo=new THREE.ExtrudeGeometry(shape,{depth:b.h,bevelEnabled:false});
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:pick(walls),roughness:0.92}));
  m.rotation.x=-Math.PI/2;m.castShadow=true;m.receiveShadow=true;scene.add(m);
  // telhado terracota
  const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:0.8,bevelEnabled:false}),
    new THREE.MeshStandardMaterial({color:pick(['#9e4b36','#7d4a3a','#a9573f']),roughness:1}));
  roof.rotation.x=-Math.PI/2;roof.position.y=b.h;roof.castShadow=true;scene.add(roof);
}
// mar + praia ao sul (lado +z projetado como sul = -z aqui; praia no lado do mar)
const sea=new THREE.Mesh(new THREE.PlaneGeometry(1600,500),new THREE.MeshStandardMaterial({color:'#2f9fbf',roughness:0.35}));
sea.rotation.x=-Math.PI/2;sea.position.set(0,-0.05,maxz+320);sea.receiveShadow=true;scene.add(sea);
const sand=new THREE.Mesh(new THREE.PlaneGeometry(1600,90),new THREE.MeshStandardMaterial({color:'#e9d6a8',roughness:1}));
sand.rotation.x=-Math.PI/2;sand.position.set(0,0,maxz+30);sand.receiveShadow=true;scene.add(sand);
// palmeiras na orla
function palm(x,z){const g=new THREE.Group();
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.45,7,6),new THREE.MeshStandardMaterial({color:'#8a6b45'}));
  tr.position.y=3.5;tr.castShadow=true;g.add(tr);
  for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.ConeGeometry(0.7,4,4),new THREE.MeshStandardMaterial({color:'#3f8c4f'}));
    l.position.y=7;l.rotation.z=1.2;l.rotation.y=i*Math.PI/3;l.castShadow=true;g.add(l);}
  g.position.set(x,0,z);scene.add(g);}
for(let x=minx;x<=maxx;x+=18)palm(x,maxz+18);
// pessoas
for(let i=0;i<30;i++){const p=new THREE.Mesh(new THREE.CapsuleGeometry(0.4,0.9,4,8),
  new THREE.MeshStandardMaterial({color:pick(['#e8544e','#3f72c4','#f2b134','#4fa3a0','#d98cb3','#2b3a44'])}));
  p.position.set(rand(minx,maxx),0.9,rand(maxz,maxz+40));p.castShadow=true;scene.add(p);}
// "você"
const me=new THREE.Mesh(new THREE.CapsuleGeometry(0.5,1.1,4,8),new THREE.MeshStandardMaterial({color:'#fff',roughness:0.5}));
me.position.set(0,1.1,maxz+10);me.castShadow=true;scene.add(me);
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')auto=!auto;});
addEventListener('keyup',e=>keys[e.code]=false);let auto=false,tilt=false;
document.getElementById('toggle').onclick=()=>{tilt=!tilt;scene.fog=tilt?new THREE.Fog('#cfe4ee',70,160):new THREE.Fog('#cfe4ee',120,320);};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let t=0;(function loop(){requestAnimationFrame(loop);t+=0.016;
  sea.material.color.setHSL(0.53,0.5,0.42+0.03*Math.sin(t*0.8));
  const sp=0.4;if(keys['KeyW'])me.position.z-=sp;if(keys['KeyS'])me.position.z+=sp;if(keys['KeyA'])me.position.x-=sp;if(keys['KeyD'])me.position.x+=sp;
  controls.autoRotate=auto;controls.autoRotateSpeed=0.5;controls.update();renderer.render(scene,camera);})();
</script></body></html>"""

html = HTML.replace("__DATA__", DATA).replace("__N__", str(len(buildings)))
open(OUT, "w", encoding="utf-8").write(html)
print("gerado:", OUT, f"({len(html)//1024} KB)")
