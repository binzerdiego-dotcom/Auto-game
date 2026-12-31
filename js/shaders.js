'use strict';
/* Blubb – alle Shader. Gerechnet wird linear, Gamma kommt erst im letzten Schritt. */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp samplerCube; precision highp sampler2DShadow;
uniform float uTime, uNight, uRain;
uniform vec3 uCam, uSun, uSunCol, uAmbS, uAmbG, uHor, uMid, uZen, uAccent, uBall;
uniform mat4 uVP;
const float PI = 3.14159265;
`;
const NOISE = `
float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float wor(vec3 p){ vec3 i=floor(p), f=fract(p); float d=1.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 r=g+h33(i+g)-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
`;
const AURORA = `
vec3 aurora(vec3 d, float t){
  if(d.y < 0.) return vec3(0.);
  float az = atan(d.x,-d.z); vec3 c = vec3(0.);
  for(int i=0;i<4;i++){ float f=float(i);
    float y0 = .085+.105*f + .10*sin(az*2.+f*1.9+t*.09) + .05*sin(az*5.-t*.13+f*3.) + .02*sin(az*11.+t*.2);
    float e = d.y-y0; float edge = smoothstep(-.012,.012,e);
    float rays = .62+.38*sin(az*(34.+f*9.)+sin(az*9.+t*.3)*2.+f) ;
    float a = edge*exp(-e*(5.2-f*.5))*mix(1.,rays,smoothstep(0.,.18,e));
    a *= .55+.45*sin(az*3.+f*2.3-t*.11);
    vec3 k = mix(vec3(.05,1.,.55), vec3(.05,.55,1.), clamp(e*3.4+f*.12,0.,1.)); k = mix(k, vec3(.62,.16,1.), clamp(e*3.-.55,0.,1.));
    c += k*max(a,0.)*(.62-.08*f);
  }
  return c;
}`;
const SKYFN = `
uniform samplerCube uSky;
vec3 spinSky(vec3 d){ float a=uTime*.0022, c=cos(a), s=sin(a); return vec3(c*d.x+s*d.z, d.y, -s*d.x+c*d.z); }
vec3 skyAt(vec3 d, float lod){ return textureLod(uSky, spinSky(d), lod).rgb; }
`;
const SHADOW = `
uniform sampler2DShadow uShadow; uniform mat4 uSVP; uniform float uShOn;
float shadowAt(vec3 p, vec3 n){
  if(uShOn < .5) return 1.;
  vec4 q = uSVP*vec4(p+n*.05,1.); vec3 c = q.xyz*.5+.5;
  if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.) return 1.;
  float s=0., e=1./2048.; c.z -= .0012;
  s = texture(uShadow,vec3(c.xy+vec2(-1.,-.4)*e,c.z))+texture(uShadow,vec3(c.xy+vec2(.4,-1.)*e,c.z))+texture(uShadow,vec3(c.xy+vec2(1.,.4)*e,c.z))+texture(uShadow,vec3(c.xy+vec2(-.4,1.)*e,c.z)); s *= .25; vec2 f = smoothstep(.42,.5,abs(c.xy-.5)); return mix(s,1.,max(f.x,f.y));
}`;
const LIGHT = SKYFN + SHADOW + `
uniform float uFogK, uBallOn;
/* Glaskugel wirft weichen Schatten – mit heller Lichtbündelung in der Mitte */
vec3 ballLight(vec3 P, inout float sh){
  if(uBallOn < .5) return vec3(0.);
  vec3 w = uBall-P; float t = dot(w,uSun); vec3 c = vec3(0.);
  if(t > -.2){ float d = length(w-uSun*t), k = exp(-max(t,0.)*.10); float s = smoothstep(.56,.40,d)*k; sh *= 1.-.62*s; c += uSunCol*vec3(.75,1.05,1.1)*smoothstep(.26,.0,d)*k*.9; }
  if(w.y > -.1){ float d = length(w.xz); sh *= 1.-.45*smoothstep(.62,.05,d)*exp(-max(w.y-.5,0.)*.5); }
  return c;
}
float landing(vec3 P){ float y=uBall.y-P.y, d=length(uBall.xz-P.xz); return uBallOn*smoothstep(.9,1.6,y)*smoothstep(9.,5.,y)*smoothstep(.09,.03,abs(d-.52)); }
vec3 fogged(vec3 c, vec3 P){ vec3 v=P-uCam; float d=length(v); float f=1.-exp(-pow(d*uFogK,1.6)); vec3 dir=v/d; dir.y=max(dir.y,.015); return mix(c, skyAt(normalize(dir),4.), f); }
/* der typische Aero-Glanz: scharfe weiche Lichtkante wie von einem Studiofenster */
float softbox(vec3 R){ return smoothstep(.30,.36,R.y)*mix(.35,1.,smoothstep(.95,.35,R.y)); }
vec3 shade(vec3 base, float gloss, vec3 N, vec3 V, vec3 P, float sh, vec3 extra){
  float nl = max(dot(N,uSun),0.); vec3 amb = mix(uAmbG,uAmbS,N.y*.5+.5);
  vec3 c = base*(amb+(uSunCol*sh+0.)*nl+extra);
  vec3 R = reflect(-V,N); float f = .045+.955*pow(1.-max(dot(N,V),0.),5.);
  c += skyAt(vec3(R.x,abs(R.y)*.9+.05,R.z),(1.-gloss)*6.)*f*gloss*.95;
  c += (uAmbS*.42+uSunCol*.05)*softbox(R)*gloss*gloss*.42*(1.-.7*uNight);
  vec3 H = normalize(uSun+V); c += uSunCol*pow(max(dot(N,H),0.),mix(12.,520.,gloss*gloss))*gloss*gloss*2.2*sh;
  return c;
}`;

const S = {};
/* ---------- Himmel ---------- */
S.quadV = `#version 300 es
layout(location=0) in vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,.99999,1.); }`;
S.skyGenF = HEAD + NOISE + AURORA + `
in vec2 vP; out vec4 o; uniform vec3 uFx,uFy,uFz; uniform float uCloud; uniform vec3 uWatD,uWatS;
float dens(vec3 q, float h){ float b=fbm(q*1.0); float w=wor(q*2.1)*.6+wor(q*4.4)*.28+wor(q*9.)*.14; return b*.62+w*.62 - h; }
void main(){
  vec3 d = normalize(uFz+vP.x*uFx+vP.y*uFy); float h=max(d.y,0.);
  vec3 c = mix(uHor,uMid,smoothstep(0.,.30,h)); c = mix(c,uZen,smoothstep(.18,.95,h));
  float s = max(dot(d,uSun),0.);
  c += uSunCol*(pow(s,6.)*.10+pow(s,40.)*.22+pow(s,300.)*.6)*(1.-uNight*.55);
  if(uCloud>.01 && d.y>-.02){
    /* Quellwolken am Horizont */
    float az = 1.; vec3 q = vec3(normalize(d.xz)*2.7, d.y*5.2);
    float cov = .585+smoothstep(.02,.52,d.y)*.60-.08*sin(atan(d.x,d.z)*3.+1.);
    float a0 = dens(q,cov), a1 = dens(q+vec3(uSun.xz*.10,.20),cov);
    float al = smoothstep(.0,.10,a0)*smoothstep(-.02,.03,d.y); float li = clamp(.62+(a0-a1)*2.3,0.,1.);
    vec3 cc = mix(mix(uMid,vec3(.78,.9,1.),.72),vec3(1.12,1.12,1.10),li); cc += uSunCol*pow(s,14.)*.22;
    c = mix(c,cc,al*.96*uCloud);
    /* Schleier hoch oben */
    vec2 p = d.xz/(d.y+.16); float ci = fbm(vec3(p.x*.9+p.y*.35,p.y*2.3,3.)); ci = smoothstep(.50,.86,ci)*smoothstep(.12,.4,d.y);
    c = mix(c,vec3(1.05),ci*.42*uCloud);
  }
  if(uNight>.5){
    vec3 g=d*150., i=floor(g); vec3 r=h33(i); float st=smoothstep(.16,.0,length(fract(g)-.2-.6*r))*step(.965,r.x); c += vec3(.8,.95,1.)*st*(r.y*2.)*smoothstep(.0,.3,d.y);
    c += aurora(d,0.)*.8;
  }
  if(d.y<0.){ vec3 w=mix(uWatS,uWatD,smoothstep(0.,-.5,d.y)); c=mix(mix(uHor,uWatS,.35),w,smoothstep(0.,-.12,d.y)); }
  o = vec4(c,1.);
}`;
S.skyF = HEAD + SKYFN + AURORA + NOISE + `
in vec2 vP; out vec4 o; uniform mat4 uIVP;
void main(){
  vec4 a=uIVP*vec4(vP,1.,1.), b=uIVP*vec4(vP,-1.,1.); vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);
  vec3 c; float s=max(dot(d,uSun),0.);
  if(uNight>.5){
    float h=max(d.y,0.); c=mix(uHor,uMid,smoothstep(0.,.30,h)); c=mix(c,uZen,smoothstep(.18,.95,h));
    vec3 g=d*170., i=floor(g); vec3 r=h33(i); float st=smoothstep(.17,.0,length(fract(g)-.2-.6*r))*step(.955,r.x);
    c += vec3(.8,.95,1.)*st*r.y*3.*(.6+.4*sin(uTime*2.+r.z*40.))*smoothstep(.0,.25,d.y);
    c += aurora(d,uTime)*.95;
    float m=smoothstep(.99935,.99955,s); c=mix(c,vec3(1.6,2.,2.3)*(.75+.25*vn(d*90.)),m); c+=vec3(.3,.5,.7)*pow(s,260.)*.6;
  } else {
    c=skyAt(d,0.); c+=uSunCol*(smoothstep(.9994,.9997,s)*9.+pow(s,900.)*1.4);
    if(uRain>.5){ vec3 L=normalize(vec3(-uSun.x,-.12,-uSun.z)); float an=degrees(acos(clamp(dot(d,L),-1.,1.))); float x=(an-39.)/5.;
      vec3 rb=clamp(vec3(smoothstep(.55,1.,x)*1.2+smoothstep(.22,.0,abs(x-.05))*.4, 1.-abs(x-.52)*2.6, 1.-abs(x-.2)*2.8),0.,1.); c+=rb*smoothstep(0.,.18,x)*smoothstep(1.1,.9,x)*.30*smoothstep(-.02,.12,d.y); }
    /* zarte Aero-Schwünge */
    float az=atan(d.x,-d.z); for(int i=0;i<3;i++){ float f=float(i); float y=.34+.09*f+.13*sin(az*(1.+f)+f*1.7+uTime*.02); float e=d.y-y; c+=vec3(.9,1.,1.)*smoothstep(-.004,.004,e)*exp(-e*7.)*.055; }
  }
  o=vec4(c,1.);
}`;
/* ---------- Meer ---------- */
S.seaV = HEAD + `
layout(location=0) in vec2 aP; out vec3 vPos; uniform float uSeaY;
void main(){ vec2 k=aP*abs(aP)*2600.; vPos=vec3(uCam.x+k.x,uSeaY,uCam.z+k.y); gl_Position=uVP*vec4(vPos,1.); }`;
S.seaF = HEAD + SKYFN + AURORA + `
in vec3 vPos; out vec4 o; uniform sampler2D uNoise; uniform vec3 uWatD,uWatS; uniform vec4 uIsl[8]; uniform vec4 uRip;
void main(){
  vec2 p=vPos.xz; float t=uTime, D=length(vPos-uCam); vec3 V=(uCam-vPos)/D;
  vec2 a=texture(uNoise,p*.013+t*vec2(.006,.004)).xy-.5, b=texture(uNoise,p*.041-t*vec2(.010,.013)).xy-.5, c=texture(uNoise,p*.13+t*vec2(.022,-.016)).xy-.5;
  vec2 g=(a*.55+b*.5+c*.42)*1.05;
  float rd=length(p-uRip.xy), ra=t-uRip.z; if(ra<3.&&rd<ra*9.) g+=normalize(p-uRip.xy+1e-4)*sin(rd*3.-ra*20.)*.35*exp(-ra*1.4)*exp(-rd*.12);
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); float nv=max(dot(N,V),0.);
  float F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R);
  vec3 refl=skyAt(R,1.+D*.004); if(uNight>.5) refl+=aurora(R,t)*.5;
  float sh=0., fo=0.; for(int i=0;i<8;i++){ if(uIsl[i].z<=0.) continue; float q=length(p-uIsl[i].xy)-uIsl[i].z; q+=a.x*14.; sh=max(sh,smoothstep(46.,-6.,q)); fo=max(fo,smoothstep(1.6,.0,abs(q-2.2-sin(t*.7+a.y*9.)*1.6))*.75); }
  float cell=texture(uNoise,p*.021+a*.15+t*.003).z, cell2=texture(uNoise,p*.058-b*.2-t*.004).z;
  vec3 body=mix(uWatD,uWatS,clamp(sh*.9+.20+.30*(cell-.5)+pow(nv,2.)*.22,0.,1.));
  float net=pow(clamp(1.-abs(cell-cell2)*3.4,0.,1.),7.); body+=uWatS*net*(.22+.35*sh)*smoothstep(240.,20.,D)*(1.-uNight*.5);
  vec3 col=mix(body*(.55+.5*uSunCol.g*.5),refl,F);
  float sp=pow(max(dot(R,uSun),0.),mix(900.,160.,smoothstep(0.,300.,D))); col+=uSunCol*sp*mix(5.,1.6,uNight);
  col+=vec3(1.)*fo*.55*(1.-.6*uNight);
  float f=1.-exp(-pow(D/780.,1.7)); vec3 hd=normalize(vec3(-V.x,.012,-V.z)); col=mix(col,skyAt(hd,3.),f);
  o=vec4(col,1.);
}`;
/* ---------- Festkörper ---------- */
S.meshV = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol;
uniform mat4 uM; uniform float uFish,uPh; out vec3 vPos,vN,vLoc,vLN; out vec2 vUv; out vec4 vCol;
void main(){
  vec3 p=aPos, n=aNor;
  if(uFish>.5){ float k=clamp(p.z+.34,0.,2.); float w=k*k*.42; p.x+=sin(uPh-p.z*5.)*w; if(aCol.a<.5){ p.x+=sin(uPh*.7+p.y*7.+p.z*6.)*.035*aCol.a*2.; } }
  vLoc=p; vLN=n; vUv=aUv; vCol=aCol; vec4 w=uM*vec4(p,1.); vPos=w.xyz; vN=normalize(transpose(inverse(mat3(uM)))*n); gl_Position=uVP*w;
}`;
S.meshF = HEAD + LIGHT + `
in vec3 vPos,vN,vLoc,vLN; in vec2 vUv; in vec4 vCol; out vec4 o;
uniform int uMat,uSkin; uniform vec4 uCol,uColB; uniform vec3 uHalf; uniform vec3 uG1,uG2; uniform sampler2D uNoise,uScene; uniform vec2 uRes; uniform mat4 uV;
float edgeD(){ return uHalf.y>0. ? min(uHalf.x-abs(vLoc.x),uHalf.z-abs(vLoc.z)) : uHalf.x-length(vLoc.xz); }
vec3 skinCol(){
  float t=vUv.x, y=vLoc.y*3.6, fin=1.-smoothstep(.4,.6,vCol.a); vec3 c;
  float sc=.5+.5*sin(t*95.)*sin(vUv.y*44.);
  if(uSkin==0){ c=mix(vec3(1.,.17,.01),vec3(1.,.62,.30),smoothstep(.0,-.75,y)); c=mix(c,mix(vec3(1.,.20,.01),vec3(1.,.50,.07),vUv.x*vUv.x),fin); }
  else if(uSkin==1){ c=vec3(1.,.20,.0); float b=min(min(abs(t-.27),abs(t-.55)),abs(t-.84)); c=mix(c,vec3(.02),smoothstep(.075,.066,b)); c=mix(c,vec3(1.),smoothstep(.052,.044,b)); c=mix(c,mix(vec3(1.,.24,.0),vec3(.03),smoothstep(.74,.86,vUv.x)),fin); }
  else if(uSkin==2){ c=mix(vec3(.02,.07,.72),vec3(.0,.55,1.),smoothstep(-.6,.6,y)); c=mix(c,mix(vec3(.10,.10,.95),vec3(.95,.03,.42),smoothstep(.15,.85,vUv.x)),fin); }
  else if(uSkin==3){ c=mix(vec3(.55,.62,.66),vec3(.10,.16,.22),smoothstep(-.3,.6,y)); c=mix(c,vec3(.0,1.3,1.7),smoothstep(.22,.12,abs(y-.12))); c=mix(c,vec3(1.5,.03,.05),smoothstep(.45,.55,t)*smoothstep(.05,-.1,y)); c=mix(c,mix(vec3(.9,.1,.1),vec3(.8,.95,1.),vUv.x),fin); }
  else if(uSkin==4){ c=vec3(1.,.96,.90); float n=texture(uNoise,vec2(t*.9,vLoc.y*1.1+.3)).z; c=mix(c,vec3(1.,.10,.02),smoothstep(.50,.56,n)); c=mix(c,vec3(1.,.93,.86),fin*.9); }
  else { float q=t*1.4+vUv.y*.4+uTime*.12; vec3 r=.5+.5*cos(TAU2*(q+vec3(0.,.33,.67))); c=mix(vec3(.05,.95,.75),r,.65)*1.15; }
  if(fin<.5) c*=.86+.22*sc; else c*=.74+.40*(.5+.5*sin(vUv.y*46.));
  return c;
}
void main(){
  vec3 N=normalize(vN), V=normalize(uCam-vPos); if(uMat==4&&dot(N,V)<0.) N=-N;
  float sh=shadowAt(vPos,N); vec3 ex=ballLight(vPos,sh);
  vec3 base=uCol.rgb*vCol.rgb; float glo=clamp(uCol.a*min(vCol.a,1.),0.,1.); vec3 c;
  if(uMat==1){ /* Rasen mit Glanzrahmen */
    float e=edgeD(), top=smoothstep(.5,.8,vLN.y);
    float ck=mod(floor(vLoc.x*.5+100.)+floor(vLoc.z*.5+100.),2.); float n=texture(uNoise,vPos.xz*.06).z;
    vec3 g=mix(uG1,uG2,.28+.44*ck+.5*(n-.5)); float fr=smoothstep(.20,.17,e);
    vec3 rim=mix(vec3(.96),vec3(.03,.06,.09),uNight); base=mix(rim,mix(rim,g,1.-fr),top);
    c=shade(base,mix(.9,.30,top*(1.-fr)),N,V,vPos,sh,ex);
    c+=uAccent*uNight*(smoothstep(.085,.05,abs(e-.10))*top*1.7);
    c+=vec3(1.,1.,.9)*landing(vPos)*top;
  } else if(uMat==2){ /* Gel-Körper: von unten durchleuchtet */
    float y=clamp(vLoc.y/uHalf.y*.5+.5,0.,1.); vec3 g=mix(uColB.rgb,uCol.rgb,smoothstep(.0,1.,y)); c=shade(g,.95,N,V,vPos,sh,vec3(0.));
    c+=uColB.rgb*pow(1.-y,2.)*mix(.55,.9,uNight);
  } else if(uMat==3){ /* Glasplatte */
    vec2 uv=gl_FragCoord.xy/uRes; vec3 vn=mat3(uV)*N; float e=edgeD();
    vec3 bg=texture(uScene,uv-vn.xy*.035*vec2(uRes.y/uRes.x,1.)).rgb; float nv=max(dot(N,V),0.), f=.05+.95*pow(1.-nv,4.);
    float ln=smoothstep(.035,.012,abs(fract(vLoc.z*.5)-.5)*2.*1.)*step(.6,vLN.y); float fr=smoothstep(.17,.13,e)*step(.5,vLN.y);
    c=bg*uCol.rgb+uColB.rgb*.15+vec3(.05,.07,.08)*(1.-.7*uNight); vec3 R=reflect(-V,N); c=mix(c,skyAt(vec3(R.x,abs(R.y),R.z),1.),f*.85);
    c+=(uAmbS*.30)*softbox(R)*.35; c+=uSunCol*pow(max(dot(N,normalize(uSun+V)),0.),420.)*2.5*sh;
    float side=1.-smoothstep(.3,.7,abs(vLN.y)); c=mix(c,uColB.rgb*(uAmbS+.5),side*.45); c=mix(c,mix(vec3(.95),uAccent*1.3,uNight),max(fr*.92,ln*.35)); c*=mix(.72,1.,sh); c+=ex*.35*step(.5,vLN.y); c+=vec3(1.)*landing(vPos)*.8;
  } else if(uMat==4){ /* Fisch */
    base=skinCol(); float fin=1.-smoothstep(.4,.6,vCol.a); c=shade(base,mix(.62,.06,fin),N,V,vPos,1.,vec3(0.)); c+=base*(uSunCol*max(dot(-N,uSun),0.)*.30*fin+.10+.42*max(dot(N,V),0.)); if(uSkin==5) c+=base*.45;
  } else if(uMat==5){ /* weiße Hochglanzfliesen */
    float e=edgeD(), top=smoothstep(.5,.8,vLN.y); vec2 q=abs(fract(vLoc.xz*.5)-.5)*2.; float ln=smoothstep(.955,.985,max(q.x,q.y)); float ck=mod(floor(vLoc.x*.5+100.)+floor(vLoc.z*.5+100.),2.);
    base=mix(vec3(.60,.70,.74),vec3(.42,.60,.68),ck*.8); base=mix(base,uAccent*.55,ln*.75); base=mix(base,vec3(.90),1.-top); float fr=smoothstep(.20,.17,e)*top; base=mix(base,uColB.rgb,fr);
    c=shade(base*.92,.97,N,V,vPos,sh,ex); vec3 R=reflect(-V,N); c=mix(c,skyAt(vec3(R.x,abs(R.y),R.z),.5),top*(.12+.45*pow(1.-max(dot(N,V),0.),3.))); c+=uColB.rgb*landing(vPos)*.9;
  } else if(uMat==6){ /* leuchtend */ c=base*uCol.a*(.75+.25*max(dot(N,V),0.))+softbox(reflect(-V,N))*.2;
  } else if(uMat==7){ /* Boost-Feld */
    float x=vLoc.x/uHalf.x, z=-vLoc.z/uHalf.z; float a=fract((z-abs(x)*.55)*1.6-uTime*1.7); float ar=smoothstep(.0,.06,a)*smoothstep(.55,.45,a); float ed=smoothstep(1.,.93,max(abs(x),abs(z)));
    base=mix(uCol.rgb,uColB.rgb,.5+.5*z); c=shade(base,.95,N,V,vPos,sh,ex); c+=vec3(1.)*ar*ed*.95*(1.-.45*abs(x)); c+=uCol.rgb*.35;
  } else if(uMat==8){ /* Teich */
    vec2 p=vLoc.xz; float r=length(p); vec2 g=(texture(uNoise,p*.16+uTime*.02).xy+texture(uNoise,p*.31-uTime*.03).xy-1.)*.55; g+=normalize(p+1e-4)*cos(r*9.-uTime*4.)*.07; N=normalize(vec3(-g.x,1.,-g.y));
    vec3 R=reflect(-V,N); R.y=abs(R.y); float f=.04+.96*pow(1.-max(dot(N,V),0.),5.); float n=texture(uNoise,p*.12+g*.2).z, n2=texture(uNoise,p*.2-uTime*.012).z; float net=pow(clamp(1.-abs(n-n2)*3.5,0.,1.),6.);
    c=mix(uCol.rgb,uColB.rgb,smoothstep(0.,1.,r/uHalf.x))*(uAmbS+uSunCol*.45*sh); c+=uCol.rgb*net*.9; c=mix(c,skyAt(R,1.),f); c+=uSunCol*pow(max(dot(R,uSun),0.),300.)*3.; c+=uCol.rgb*.35*(.5+.5*sin(uTime*2.5-r*4.));
  } else if(uMat==9){ /* Wassertropfen */
    vec2 uv=gl_FragCoord.xy/uRes; vec3 vn=mat3(uV)*N; float nv=max(dot(N,V),0.); vec3 bg=texture(uScene,uv+vn.xy*.05*vec2(uRes.y/uRes.x,1.)).rgb;
    c=mix(bg,uCol.rgb*(uAmbS+uSunCol*.35),.52); c*=mix(.62,1.25,smoothstep(.5,-.8,vn.y)); vec3 R=reflect(-V,N); c=mix(c,skyAt(vec3(R.x,abs(R.y),R.z),1.),.04+.8*pow(1.-nv,4.));
    c+=vec3(1.)*smoothstep(1.,.8,length((vn.xy-vec2(-.22,.42))/vec2(.40,.27)))*.8; c+=uCol.rgb*pow(1.-nv,2.)*.5; c+=uCol.rgb*uNight*.35;
  } else { /* Kunststoff, Landschaft */
    if(vCol.a>1.5){ glo=1.; c=shade(base,1.,N,V,vPos,sh,ex); vec2 q=vec2(vUv.x*22.,vUv.y); float id=fract(sin(dot(vec3(floor(q),floor(vCol.a*50.)),vec3(12.9,78.2,37.7)))*43758.5); float w=step(.42,id)*smoothstep(.12,.2,fract(q.x))*smoothstep(.88,.8,fract(q.x)); c+=uNight*w*mix(vec3(.10,.62,.80),vec3(.95,.62,.26),step(.86,id))*(.45+.5*id); }
    else c=shade(base,glo,N,V,vPos,sh,ex);
  }
  o=vec4(fogged(c,vPos),1.);
}`.replace('TAU2', '6.2831853');
S.depthV = `#version 300 es
layout(location=0) in vec3 aPos; uniform mat4 uSVP,uM; void main(){ gl_Position=uSVP*uM*vec4(aPos,1.); }`;
S.depthF = `#version 300 es
precision mediump float; void main(){}`;
/* ---------- Gras & Blumen ---------- */
S.grassV = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aI;
uniform mat4 uM; uniform float uTop,uKind; out vec3 vPos,vN; out vec4 vC; out float vH;
void main(){
  float r=aI.z, a=aI.w; float c=cos(a), s=sin(a); vec3 p=aPos; float sc=uKind>.5?mix(.75,1.15,r):mix(.6,1.25,r); p*=sc; vec3 n=aNor;
  p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  vec3 root=(uM*vec4(aI.x,uTop,aI.y,1.)).xyz; float h=aPos.y; vH=uKind>.5?1.:h/.24;
  vec2 w=vec2(sin(uTime*1.9+root.x*.55+root.z*.3),cos(uTime*1.5+root.z*.6-root.x*.2))*.045; w+=vec2(.05,.02)*sin(uTime*.8+root.x*.12+root.z*.1);
  vec3 q=root-uBall; float d=length(q.xz), k=smoothstep(.95,.30,d)*smoothstep(1.1,.6,abs(q.y)); float hh=h*h*14.; w+=q.xz/(d+.01)*k*.30; p.y*=1.-.62*k;
  p.xz+=w*min(hh,1.2);
  vPos=root+mat3(uM)*p; vN=normalize(mix(mat3(uM)*n,vec3(0.,1.,0.),uKind>.5?.25:.62)); vC=vec4(aCol.rgb,r); gl_Position=uVP*vec4(vPos,1.);
}`;
S.grassF = HEAD + LIGHT + `
in vec3 vPos,vN; in vec4 vC; in float vH; out vec4 o; uniform vec3 uG1,uG2; uniform float uKind;
void main(){ vec4 sq=uSVP*vec4(vPos,1.); vec3 sc=sq.xyz*.5+.5; float sh=uShOn>.5&&all(lessThan(abs(sc.xy-.5),vec2(.46)))?texture(uShadow,vec3(sc.xy,sc.z-.0015)):1.; vec3 ex=ballLight(vPos,sh); vec3 N=normalize(vN), V=normalize(uCam-vPos);
  vec3 b; if(uKind>.5){ vec3 pet=vC.w<.45?vec3(1.):vC.w<.72?vec3(1.,.42,.66):vec3(.45,.75,1.); b=vC.r>.98&&vC.b<.2?vec3(1.,.72,.02):pet*vC.g; }
  else { b=mix(uG2*.62,mix(uG1,mix(vec3(.62,.95,.10),uAccent,uNight),.10+.35*vC.w),clamp(vH,0.,1.)); b*=.86+.28*vC.w; }
  vec3 c=b*(mix(uAmbG,uAmbS,.6)*.9+uSunCol*sh*(.10+.62*max(dot(N,uSun),0.))+ex*.8); vec3 H=normalize(uSun+V); c+=uSunCol*pow(max(dot(N,H),0.),40.)*.12*vH*sh;
  if(uNight>.5) c+=uAccent*(uKind>.5?.55*vC.g:.35*pow(vH,3.)*step(.86,vC.w)); o=vec4(fogged(c,vPos),1.); }`;
/* ---------- Glaskugel mit Wasser, Strahl für Strahl gerechnet ---------- */
S.ballF = HEAD + LIGHT + `
in vec3 vPos,vN,vLoc,vLN; in vec2 vUv; in vec4 vCol; out vec4 o; uniform sampler2D uScene; uniform vec2 uRes; uniform mat4 uV; uniform mat3 uRoll; uniform vec4 uWat; uniform float uRad,uFade;
float marks(vec3 l){ float a=smoothstep(.030,.018,abs(abs(l.y)-.10)); float b=smoothstep(.07,.055,abs(l.x))*smoothstep(.12,.16,abs(l.y)); float d=smoothstep(.16,.145,length(l.xz-vec2(0.)))*step(.5,abs(l.y)); float e=smoothstep(.035,.022,abs(length(l.yz)-.30)); return max(max(a,b*.0),max(d*.8,e*.8)); }
void main(){
  vec3 N=normalize(vN), rd=normalize(vPos-uCam), V=-rd, ro=(vPos-uBall)/uRad; float b=dot(ro,rd), t1=max(-2.*b,0.); vec3 X=ro+rd*t1;
  vec3 wn=uWat.xyz; float wh=uWat.w; float h0=dot(ro,wn)-wh, hd=dot(rd,wn), tp=abs(hd)<1e-4?-1.:-h0/hd; bool in0=h0<0., hitS=tp>0.&&tp<t1;
  float wl=in0?(hitS?tp:t1):(hitS?t1-tp:0.); float nv=max(dot(N,V),0.); vec3 vn=mat3(uV)*N;
  vec2 uv=gl_FragCoord.xy/uRes; float bend=pow(1.-nv,2.8)*.13+(in0?.012:0.); vec3 c=texture(uScene,uv-vn.xy*bend*vec2(uRes.y/uRes.x,1.)).rgb;
  vec3 lit=uAmbS*.55+uSunCol*.30; vec3 aq=vec3(.10,.78,.98);
  c=c*exp(-wl*vec3(.24,.16,.02))+aq*lit*(1.-exp(-wl*.42))*mix(.66,1.1,uNight);
  if(hitS){ vec3 Q=ro+rd*tp; float rr=length(Q-wn*wh), re=sqrt(max(1.-wh*wh,.02)); vec3 sn=normalize(wn+vec3(sin(Q.x*13.+uTime*5.),0.,cos(Q.z*12.-uTime*4.))*.06); vec3 R=reflect(rd,sn*(hd<0.?1.:-1.)); float f=.10+.9*pow(1.-abs(dot(rd,sn)),4.); c=mix(c,skyAt(R,2.)*1.05,f*.75); c+=vec3(.9,1.,1.)*smoothstep(re*.90,re*.995,rr)*.42; }
  c+=vec3(.85,1.,1.)*smoothstep(.030,.006,abs(h0))*.45*pow(nv,.3);
  float lu=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(lu),c,1.18),0.);
  /* Licht sammelt sich auf der Rückseite */
  c+=uSunCol*vec3(.55,1.,1.1)*pow(max(dot(X,-uSun),0.),7.)*.55*smoothstep(0.,.6,wl+.15);
  float m=marks(uRoll*N)*uFade, m2=marks(uRoll*X)*uFade; c=mix(c,vec3(1.)*(lit+.15),m2*.16); c=mix(c,vec3(1.)*(lit+.30),m*.30);
  vec3 R=reflect(rd,N); float F=.035+.965*pow(1.-nv,4.6); c=mix(c,skyAt(vec3(R.x,abs(R.y)*.85+.02,R.z),.5),F*.92);
  c+=vec3(.75,.95,1.)*pow(1.-nv,3.)*.13;
  /* großer Glanz oben, kleiner Reflex unten */
  float e=length((vn.xy-vec2(-.05,.50))/vec2(.66,.36)); c+=vec3(1.)*smoothstep(1.,.94,e)*mix(.04,.62,smoothstep(.22,.92,vn.y))*(1.-.45*uNight);
  float e2=length((vn.xy-vec2(.28,-.74))/vec2(.30,.12)); c+=vec3(.8,1.,1.)*smoothstep(1.,.2,e2)*.22;
  c+=uSunCol*pow(max(dot(N,normalize(uSun+V)),0.),900.)*7.;
  o=vec4(c,1.)*1.; }`;
/* ---------- dünnes Glas: Rutschen, Blasen, Bögen ---------- */
S.glassF = HEAD + LIGHT + `
in vec3 vPos,vN,vLoc,vLN; in vec2 vUv; in vec4 vCol; out vec4 o; uniform int uMat; uniform vec4 uCol; uniform sampler2D uNoise; uniform float uSide;
void main(){
  vec3 N=normalize(vN), V=normalize(uCam-vPos); float side=dot(N,V); if(uSide>.5&&side<0.) discard; if(uSide<-.5&&side>=0.) discard; if(side<0.) N=-N; float nv=abs(side); vec3 R=reflect(-V,N); vec3 Ru=vec3(R.x,abs(R.y),R.z);
  float F=.05+.95*pow(1.-nv,4.); vec3 c; float a;
  if(uMat==1){ /* Seifenblase */
    vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+(1.-nv)*1.6+vLoc.y*.35+uTime*.05)); float rim=pow(1.-nv,2.4);
    c=mix(ir,vec3(1.),.45)*rim*.9*(uAmbS+.3)+skyAt(Ru,1.)*F*.7; vec2 q=vLN.xy; float e=length((q-vec2(-.35,.50))/vec2(.26,.18)); c+=smoothstep(1.,.6,e)*.75+uSunCol*pow(max(dot(N,normalize(uSun+V)),0.),300.)*2.; a=rim*.45+F*.3; 
  } else { /* Rutsche */
    float ang=(vUv.y-.5)*2.; c=skyAt(Ru,1.5)*F*.9+uCol.rgb*(uAmbS+uSunCol*.25)*.20; a=.10+F*.42; c+=uSunCol*pow(max(dot(N,normalize(uSun+V)),0.),260.)*1.8+uAmbS*softbox(R)*.10;
    float rib=smoothstep(.10,.05,abs(fract(vUv.x*.25)-.5)*2.); c+=rib*vec3(.9)*.30*(1.-.5*uNight)+rib*uNight*uAccent*.5; a+=rib*.25;
    float w=smoothstep(.62,.50,abs(ang)*uCol.a); if(w>0.&&(uSide<.5)){ float n=texture(uNoise,vec2(ang*uCol.a*.55,vUv.x*.045-uTime*.62)).z, n2=texture(uNoise,vec2(ang*uCol.a*.9+.3,vUv.x*.09-uTime*.95)).x; float st=smoothstep(.55,.78,n*.6+n2*.5);
      vec3 wa=vec3(.05,.62,.92)*(uAmbS*.8+uSunCol*.35)+st*mix(.60,.26,uNight)+skyAt(Ru,2.)*F; wa+=vec3(1.)*smoothstep(.50,.60,abs(ang)*uCol.a)*(.35+.3*n2)*mix(.85,.45,uNight); c=mix(c,wa,w*.86); a=mix(a,.80,w); }
  }
  c=mix(c,skyAt(-V,4.)*a,1.-exp(-pow(length(vPos-uCam)*uFogK,1.6))); o=vec4(c,a);
}`;
/* ---------- Partikel ---------- */
S.partV = HEAD + `
layout(location=0) in vec2 aP; layout(location=4) in vec4 aA; layout(location=5) in vec4 aB; layout(location=6) in vec4 aC; uniform mat4 uV; out vec2 vP; out vec4 vC; flat out float vT;
void main(){ vec3 X=vec3(uV[0][0],uV[1][0],uV[2][0]), Y=vec3(uV[0][1],uV[1][1],uV[2][1]); float c=cos(aC.y), s=sin(aC.y); vec2 q=mat2(c,s,-s,c)*aP; vP=aP; vC=aB; vT=aC.x; gl_Position=uVP*vec4(aA.xyz+(X*q.x+Y*q.y*aC.z)*aA.w,1.); }`;
S.partF = HEAD + `
in vec2 vP; in vec4 vC; flat in float vT; out vec4 o;
void main(){ float r=length(vP); vec3 c=vC.rgb; float a=0., add=0.;
  if(vT<.5){ a=pow(max(1.-r,0.),2.2); add=1.; }
  else if(vT<1.5){ if(r>1.) discard; float rim=smoothstep(.62,.97,r)*smoothstep(1.,.96,r); a=rim*.65+.07; float h=smoothstep(1.,.55,length((vP-vec2(-.34,.40))/vec2(.26,.19))); c=mix(c,vec3(1.35),h); a=max(a,h*.95); a+=smoothstep(.30,.0,length(vP-vec2(.38,-.42)))*.35; }
  else if(vT<2.5){ float s=max(0.,1.-abs(vP.x)*9.*(.3+r))*max(0.,1.-r)+max(0.,1.-abs(vP.y)*9.*(.3+r))*max(0.,1.-r)+pow(max(1.-r*2.2,0.),2.); a=min(s,1.5); add=1.; }
  else if(vT<3.5){ if(r>1.) discard; a=.85*smoothstep(1.,.86,r); c=mix(c*.75,c*1.25,smoothstep(.8,-.8,vP.y+r*.3)); c+=smoothstep(1.,.4,length((vP-vec2(-.25,.4))/vec2(.4,.28)))*.9; }
  else if(vT<4.5){ a=smoothstep(.10,.0,abs(r-.88)); add=.6; }
  else { a=smoothstep(1.,.93,r)*(.35+.65*smoothstep(.4,.98,r)); add=1.; }
  a*=vC.a; o=vec4(c*a,a*(1.-add)); }`;
/* Aufwindsäule */
S.windF = HEAD + `
in vec3 vPos,vN,vLoc,vLN; in vec2 vUv; in vec4 vCol; out vec4 o; uniform sampler2D uNoise; uniform vec4 uCol;
void main(){ vec3 V=normalize(uCam-vPos); float nv=abs(dot(normalize(vN),V)); float y=vUv.y; float n=texture(uNoise,vec2(vUv.x*2.+y*.7-uTime*.10,y*.55-uTime*.55)).z, m=texture(uNoise,vec2(vUv.x*3.-uTime*.05,y*1.3-uTime*.9)).x; float s=smoothstep(.56,.80,n*.7+m*.4); float sw=pow(.5+.5*sin((vUv.x*2.-y*2.4+uTime*1.3)*6.2832),10.); float a=(s*.5+sw*.55)*smoothstep(0.,.06,y)*smoothstep(1.,.55,y)*smoothstep(.05,.5,nv); o=vec4(uCol.rgb*a*.75,a*.12); }`;
/* ---------- Nachbearbeitung ---------- */
S.brightF = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec2 u=vP*.5+.5; vec3 c=vec3(0.); for(int x=0;x<2;x++)for(int y=0;y<2;y++){ vec3 s=min(texture(uTex,u+(vec2(x,y)*2.-1.)*uPx).rgb,vec3(6.)); c+=s; } c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.92,1.6,l),1.); }`;
S.downF = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec2 u=vP*.5+.5; vec3 c=texture(uTex,u).rgb*4.; c+=texture(uTex,u+uPx*vec2(1,1)).rgb+texture(uTex,u+uPx*vec2(-1,1)).rgb+texture(uTex,u+uPx*vec2(1,-1)).rgb+texture(uTex,u-uPx).rgb; o=vec4(c/8.,1.); }`;
S.upF = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec2 u=vP*.5+.5; vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(2.-abs(float(x)))*(2.-abs(float(y))); c+=texture(uTex,u+vec2(x,y)*uPx).rgb*w; } o=vec4(c/16.,1.); }`;
S.postV = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; out vec2 vP; flat out float vVis; uniform sampler2D uTex; uniform vec3 uSunS;
void main(){ vP=aP; gl_Position=vec4(aP,0.,1.); float v=0.; if(uSunS.z>0.){ for(int i=0;i<8;i++){ float a=float(i)*.785; vec2 q=uSunS.xy*.5+.5+vec2(cos(a),sin(a))*.006; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec3 c=textureLod(uTex,q,0.).rgb; v+=smoothstep(2.,4.,c.r); } } v/=8.; } vVis=v; }`;
S.postF = `#version 300 es
precision highp float; in vec2 vP; flat in float vVis; out vec4 o; uniform sampler2D uTex,uBloom; uniform vec3 uSunS; uniform float uAsp,uNight,uFade; uniform vec3 uFadeC;
vec3 ghost(vec2 p, vec2 c, float r, vec3 k){ float d=length(p-c)/r; return k*(smoothstep(1.,.92,d)*(.35+.65*smoothstep(.3,1.,d))); }
void main(){
  vec2 u=vP*.5+.5; vec3 c=texture(uTex,u).rgb; vec3 b=texture(uBloom,u).rgb; c+=b*mix(.30,.55,uNight);
  if(vVis>.01&&uNight<.5){ vec2 p=vP*vec2(uAsp,1.), s=uSunS.xy*vec2(uAsp,1.); float d=length(p-s); vec3 f=vec3(1.,.95,.85)*(.10*exp(-d*1.6)+.35*exp(-d*7.));
    vec2 e=p-s; float an=atan(e.y,e.x); f+=vec3(1.)*pow(abs(cos(an*3.+.4)),60.)*exp(-d*3.2)*.35; f+=vec3(.7,.9,1.)*exp(-abs(e.y)*70.)*exp(-abs(e.x)*1.7)*.16;
    f+=ghost(p,-s*.28,.075,vec3(.25,.9,.55)*.20)+ghost(p,-s*.55,.15,vec3(.2,.65,1.)*.13)+ghost(p,-s*.85,.05,vec3(1.,.8,.3)*.22)+ghost(p,-s*1.25,.24,vec3(.35,.9,.9)*.09)+ghost(p,s*.45,.035,vec3(1.,1.,.8)*.22);
    float hr=abs(d-.62); f+=vec3(.6,.9,1.)*smoothstep(.02,.0,hr)*.05; c+=f*vVis; }
  c=max(c,0.)*1.02; vec3 x=max(c-.76,0.); c=min(c,vec3(.76))+(1.-exp(-x*1.55))*.24;
  float l=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(l),c,1.10),0.); c=pow(c,vec3(1./2.2)); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5); c+=(n-.5)/255.;
  o=vec4(mix(c,uFadeC,uFade),1.); }`;
