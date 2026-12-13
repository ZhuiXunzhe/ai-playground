// 右手局部车轴用 x 向右、y 向上、z 向前。相机和车身使用同一套基向量。
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    let v = sqrt(dot(a, a)) || 1;
    return a.map((x) => x / v);
  };
function vector(p) {
  return [p.x, p.y, p.z];
}
function axes(yaw, pitch = 0, roll = 0) {
  let a = sin(yaw),
    b = cos(yaw),
    d = sin(pitch),
    e = cos(pitch),
    g = sin(roll),
    l = cos(roll);
  return [
    b * l - a * d * g,
    e * g,
    -a * l - b * d * g,
    -b * g - a * d * l,
    e * l,
    a * g - b * d * l,
    a * e,
    d,
    b * e,
  ];
}
const identity = axes(0);
function shaderProgram(vs, fs) {
  let p = gl.createProgram();
  for (let [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    let sh = gl.createShader(type);
    gl.shaderSource(sh, 'precision highp float;\n' + src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
    gl.deleteShader(sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  let u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    let name = gl.getActiveUniform(p, i).name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}
let flatVertex = `attribute vec2 pt; varying vec2 uv;
void main(){uv=pt;gl_Position=vec4(pt,0.,1.);}`;
const shaderSky = shaderProgram(
  flatVertex,
  `varying vec2 uv;uniform vec3 hi,lo;uniform float dusk;uniform vec2 fov,shift;uniform mat3 cam;uniform float theme;
uniform sampler2D noiseMap;
float noise(vec2 p){return texture2D(noiseMap,p).r;}
void main(){
 vec3 ray=normalize(cam*vec3((uv-shift)*fov,1.));
 float y=max(0.,ray.y);
 vec3 col=mix(lo,hi,smoothstep(-.045,.47,y));
 vec3 sun=normalize(vec3(.39,mix(.23,.132,dusk),1.));
 float d=length(ray-sun);float moon=theme==3.?1.:0.;
 vec3 suncol=mix(vec3(1.,.8,.43),vec3(.52,.99,1.),moon);
 col+=suncol*(.26*exp(-d*5.)+.56*exp(-d*25.));
 if(d<(theme==0.?.128:.061)&&(theme!=0.||ray.y>.23||fract(y*71.)>.22))col=mix(suncol,vec3(1.),.42);
 vec2 p=ray.xz/max(.015,y+.05)*vec2(.016,.042);
 float n=noise(p)*.5+noise(p*2.21)*.27+noise(p*5.2)*.14+noise(p*10.9)*.09;
 if(theme==3.||theme==0.){
 float q=.31+.09*sin(ray.x*7.)+.04*sin(ray.z*16.);
 if(theme==3.)col+=vec3(.06,.61,.41)*smoothstep(q-.02,q+.02,y)*exp(-abs(y-q)*9.)*(.54+noise(vec2(ray.x*.86,.1)));
 col+=smoothstep(.976,.996,noise(ray.xy*.76))*smoothstep(.13,.42,y);
 }else col=mix(col,mix(vec3(1.,.978,.975),vec3(1.,.69,.49),dusk),smoothstep(.51,.72,n)*.79*smoothstep(.04,.24,y));
 // 视线方位驱动多层山脊，雾色随主题变化。
 float az=atan(ray.x,ray.z);
 float elev=ray.y;
 if(theme==0.){
 for(int j=0;j<2;j++){
 float layer=float(j),a=az*(47.+layer*17.),x=floor(a);
 float win=noise(vec2(x*.043,layer*.15+.17));
 float top=.035+win*win*.221-layer*.045;
 if(elev<top){
 vec3 block=mix(vec3(.35,.218,.436),vec3(.115,.105,.28),layer*.8+win*.2);
 vec2 grid=vec2(a*5.,elev*146.);
 float lit=step(.64,noise(floor(grid)*.027))*step(.29,fract(grid.x))*step(.46,fract(grid.y));
 col=block+lit*vec3(.56,.53,.49);
 }
 }
 }else{
 for(int i=0;i<3;i++){
 float q=float(i),x=az*(3.+q);
 float h=(.11+.055*sin(x*2.+q)+.03*sin(x*5.3+q)+.011*sin(x*11.2)+.006*sin(x*19.))*(theme==3.?1.71:1.)-.04*q;
 if(theme==1.)h=h*.69-.034;
 if(elev<h){
 vec3 mt=theme==1.?vec3(.13,.52,.62):theme==2.?vec3(.68,.284,.242):theme==3.?vec3(.253,.344,.62):vec3(.4,.25,.51);
 mt+=.064*sin(x*14.)+.024*sin(x*42.);
 if(theme==3.&&elev>.158-q*.012+.023*sin(x*13.))mt=vec3(.83,.88,.99);
 col=mix(mt,lo,.545-.131*q);
 }
 }
 }
 gl_FragColor=vec4(col,1.);
}`,
);
const shaderWorld = shaderProgram(
  `attribute vec3 pos,norm,color;attribute float mat;
uniform vec3 eye,offset; uniform mat3 cam,model; uniform vec2 fov,shift;
varying vec3 P,N,C; varying float kind;
void main(){
 P=model*pos+offset;N=model*norm;C=color;kind=mat;
 vec3 v=(P-eye)*cam;
 vec2 xy=v.xy/fov+shift*v.z;
 gl_Position=vec4(xy,v.z*1.00045-.36008,v.z);
}`,
  `varying vec3 P,N,C;varying float kind;uniform vec3 eye,fog,hi,lo;uniform float dusk,theme,now,opacity,stageLight;uniform sampler2D noiseMap;
void main(){
 vec3 v=normalize(eye-P);vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
 vec3 L=normalize(vec3(.45,.81,.38));
 float sun=max(0.,dot(n,L));float dist=length(eye-P);
 float night=theme==0.?1.:0.;
 float light=.615+.17*n.y+.318*sun;
 vec3 col=C*light;
 float k=floor(kind+.5);
 if(k==1.)col=C;
 if(k==2.||k==3.||k==8.){
 vec3 r=reflect(-v,n);float fr=pow(1.-abs(dot(n,v)),3.);
 float strip=smoothstep(.86,.98,sin(11.*r.y+.9*sin(r.z*4.)));
 vec3 env=mix(vec3(.06,.066,.115),mix(lo,hi,smoothstep(.04,.84,r.y)),smoothstep(-.12,.06,r.y));
 float hl=pow(max(dot(r,L),0.),88.);
 if(k==3.)col=vec3(.017,.034,.076)+env*(.30+fr*.4)+strip*.059;
 else col=C*(.45+sun*.57+max(0.,n.y)*.2)+env*(.09+fr*.5)+strip*.064;
 if(k==8.)col=vec3(.12,.14,.19)+env*.69+strip*.23;
 col+=hl*.95+vec3(.27,.36,.48)*pow(max(0.,dot(r,normalize(vec3(-.75,.4,.11)))),38.);
 }
 if(k==4.){
 float a=texture2D(noiseMap,P.xz*.042).r;
 float b=texture2D(noiseMap,P.xz*.004).r;
 col=C+(.089*a+.032*b-.060)*max(0.,1.-dist/115.);
 col+=vec3(.06,.058,.075)*pow(1.-max(0.,n.y*v.y),7.);
 col+=night*vec3(.049,.043,.1)*b;
 col+=night*vec3(.07,.012,.095)*pow(1.-v.y,4.)*b;
 col+=.012*sin(P.x*.61+P.z*.116);
 }
 if(k==5.){
 vec2 grid=vec2(P.x+P.z,P.y)*vec2(.4,.31);
 vec2 f=fract(grid);float b=texture2D(noiseMap,(floor(grid)+.5)/256.).r;
 float w=step(.16,f.x)*step(.25,f.y);
 col=C*(.68+.36*sun+.17*b);
 col+=w*(night>.5?step(.59,b)*mix(vec3(.24,.6,.95),vec3(1.,.51,.26),step(.85,b)):vec3(.13,.14,.18));
 }
 if(k==9.){
 vec2 q=vec2(P.x+P.z,P.y);
 col*=.94+.09*texture2D(noiseMap,q*.004).r+.026*sin(5.*P.y+sin(q.x*.4));
 }
 if(k==6.){
 vec2 q=P.xz;float a=texture2D(noiseMap,q*vec2(.003,.013)+now*.002).r;
 float b=texture2D(noiseMap,q*vec2(.008,.062)-now*.006).r;
 vec3 wave=normalize(vec3(.035*sin(q.x*.53+now)+.052*(a-.5),1.,.097*cos(q.y*.65-now)+.06*(b-.5)));
 vec3 r=reflect(-v,wave);
 float glint=pow(max(0.,dot(r,normalize(vec3(.39,mix(.23,.132,dusk),1.)))),86.);
 col=mix(C*.795+vec3(.0,.08,.13)*a,lo,.45*smoothstep(.02,.15,r.y)+.018*b);
 col+=vec3(1.,.89,.61)*glint*(.35+1.14*b)+step(.918,b)*.23;
 
 }
 if(k==7.)col=C*(.86+.14*sin(now*11.+P.z));
 if(stageLight>.5&&k==4.)col*=.52;
 if(k!=1.&&k!=7.)col*=mix(vec3(1.),vec3(1.16,.883,.818),dusk);
 float mist=smoothstep(42.,430.,dist);col=mix(col,fog,mist);
 gl_FragColor=vec4(col,opacity);
}`,
);
const shaderHUD = shaderProgram(
  flatVertex,
  `varying vec2 uv;uniform sampler2D layer;
 void main(){gl_FragColor=texture2D(layer,vec2(.5+.5*uv.x,.5-.5*uv.y));}`,
);
const flat = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, flat);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
function tex(wrap) {
  let tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (let p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  for (let p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, wrap);
  return tex;
}
const layer = tex(gl.CLAMP_TO_EDGE),
  noiseMap = tex(gl.REPEAT);
let noisePixels = new Uint8Array(65536);
for (let i = 0; i < 65536; i++) noisePixels[i] = floor(rand() * 256);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noisePixels);
function attr(s, key, n, stride = 0, offset = 0) {
  let a = gl.getAttribLocation(s.p, key);
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, n, gl.FLOAT, false, stride, offset);
}
function flatDraw(s) {
  gl.bindBuffer(gl.ARRAY_BUFFER, flat);
  attr(s, 'pt', 2);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function hudDraw() {
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(shaderHUD.p);
  gl.bindTexture(gl.TEXTURE_2D, layer);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hudCanvas);
  flatDraw(shaderHUD);
  gl.disable(gl.BLEND);
}
const colors = new Map();
function rgb(col) {
  if (Array.isArray(col)) return col;
  if (colors.has(col)) return colors.get(col);
  let n = typeof col === 'string' ? parseInt(col.slice(1), 16) : col;
  let v = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  colors.set(col, v);
  return v;
}
let eye, basis, fx, fy, shiftX, shiftY;
function beginView(pos, rot, angleY, dx = 0, dy = 0.23, showroom = false) {
  eye = pos;
  basis = rot;
  fx = ((fy = Math.tan(angleY * 0.5)) * W) / H;
  shiftX = dx;
  shiftY = dy;
  gl.clearColor(0.12, 0.12, 0.24, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.bindTexture(gl.TEXTURE_2D, noiseMap);
  for (let s of [shaderSky, shaderWorld]) {
    gl.useProgram(s.p);
    let u = s.u;
    gl.uniformMatrix3fv(u.cam, false, rot);
    gl.uniform2f(u.fov, fx, fy);
    gl.uniform2f(u.shift, dx, dy);
    gl.uniform1f(u.theme, track);
    gl.uniform1f(u.dusk, sunset ? 1 : 0);
    gl.uniform3fv(u.hi, rgb(sunset ? 0x452e85 : route.sky[0]));
    gl.uniform3fv(u.lo, rgb(sunset ? 0xff995b : route.sky[1]));
    if (s === shaderSky) {
      gl.disable(gl.DEPTH_TEST);
      flatDraw(s);
    } else {
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.uniform3fv(u.eye, eye);
      gl.uniform1f(u.now, t % 1000);
      gl.uniform1f(u.stageLight, showroom ? 1 : 0);
      gl.uniform3fv(u.fog, rgb(sunset ? 0xf99680 : route.sky[2]));
    }
  }
}
function proj(p) {
  let a = sub(p, eye),
    z = a[0] * basis[6] + a[1] * basis[7] + a[2] * basis[8];
  if (z < 0.25) return null;
  return [
    W * 0.5 * (1 + shiftX + (a[0] * basis[0] + a[1] * basis[1] + a[2] * basis[2]) / (fx * z)),
    H * 0.5 * (1 - shiftY - (a[0] * basis[3] + a[1] * basis[4] + a[2] * basis[5]) / (fy * z)),
    z,
  ];
}
let verts = [];
function tri(a, b, d, col, k = 0, n) {
  let v = n || unit(cross(sub(b, a), sub(d, a))),
    u = rgb(col);
  for (let p of [a, b, d]) verts.push(p[0], p[1], p[2], v[0], v[1], v[2], u[0], u[1], u[2], k);
}
function face(a, b, d, e, col, k = 0) {
  tri(a, b, d, col, k);
  tri(a, d, e, col, k);
}
function box(x, y, z, w, h, d, col, k = 0, theta = 0) {
  let p = (i, j, l) => [
    x + 0.5 * (w * i * cos(theta) + d * l * sin(theta)),
    y + 0.5 * j * h,
    z + 0.5 * (d * l * cos(theta) - w * i * sin(theta)),
  ];
  for (let s of [-1, 1]) {
    face(p(s, -1, -1), p(s, 1, -1), p(s, 1, 1), p(s, -1, 1), col, k);
    face(p(-1, s, -1), p(1, s, -1), p(1, s, 1), p(-1, s, 1), col, k);
    face(p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s), col, k);
  }
}
function tube(a, b, r, R, col, k = 0, count = 7, cap = true) {
  let normal = unit(sub(b, a)),
    u = unit(cross(normal, abs(normal[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    v = cross(normal, u);
  let point = (p, l, q) => [0, 1, 2].map((i) => p[i] + l * (u[i] * cos(q) + v[i] * sin(q)));
  let lastA = point(a, r, 0),
    lastB = point(b, R, 0);
  for (let i = 1; i <= count; i++) {
    let angle = (TAU * i) / count,
      x = point(a, r, angle),
      y = point(b, R, angle);
    face(lastA, lastB, y, x, col, k);
    if (cap) {
      tri(a, lastA, x, col, k);
      if (R) tri(b, lastB, y, col, k);
    }
    lastA = x;
    lastB = y;
  }
}
function beam(a, b, r, col, k = 0) {
  tube(a, b, r, r, col, k, 4, false);
}
function upload(dynamic = null) {
  let b = dynamic || { buf: gl.createBuffer() };
  b.count = verts.length / 10;
  gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  verts.length = 0;
  return b;
}
function release(m) {
  if (m) gl.deleteBuffer(m.buf);
}
function show(m, p = [0, 0, 0], orientation = identity, alpha = 1) {
  if (!m || !m.count) return;
  const s = shaderWorld,
    u = s.u;
  if (alpha < 1) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
  attr(s, 'pos', 3, 40);
  attr(s, 'norm', 3, 40, 12);
  attr(s, 'color', 3, 40, 24);
  attr(s, 'mat', 1, 40, 36);
  gl.uniform3fv(u.offset, p);
  gl.uniformMatrix3fv(u.model, false, orientation);
  gl.uniform1f(u.opacity, alpha);
  gl.drawArrays(gl.TRIANGLES, 0, m.count);
  if (alpha < 1) {
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }
}
