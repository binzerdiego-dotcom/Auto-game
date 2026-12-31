'use strict';
/* Glanzinsel – Shader der offenen Welt. Baut auf den Bausteinen aus shaders.js auf. */
const SHADOW2 = `
uniform sampler2DShadow uShadow,uShadow2; uniform mat4 uSVP,uSVP2; uniform float uShOn;
float shadowAt(vec3 p, vec3 n){
  if(uShOn<.5) return 1.;
  /* nah scharf, fern grob; die ferne Karte nur lesen, wenn sie gebraucht wird */
  vec3 c=(uSVP*vec4(p+n*.07,1.)).xyz*.5+.5; vec2 f=abs(c.xy-.5); float m=max(f.x,f.y), s=1.; bool nr=m<.49&&c.z<=1.;
  if(nr){ float e=1.1/2048.; c.z-=.0011; s=(texture(uShadow,vec3(c.xy+vec2(-1.,-.4)*e,c.z))+texture(uShadow,vec3(c.xy+vec2(.4,-1.)*e,c.z))+texture(uShadow,vec3(c.xy+vec2(1.,.4)*e,c.z))+texture(uShadow,vec3(c.xy+vec2(-.4,1.)*e,c.z)))*.25; if(m<.41) return s; }
  float far=1.; vec3 d=(uSVP2*vec4(p+n*.45,1.)).xyz*.5+.5; vec2 g=abs(d.xy-.5);
  if(max(g.x,g.y)<.495&&d.z<1.){ d.z-=.0016; float e=.7/2048.; far=(texture(uShadow2,vec3(d.xy+vec2(-e,-e),d.z))+texture(uShadow2,vec3(d.xy+vec2(e,-e),d.z))+texture(uShadow2,vec3(d.xy+vec2(-e,e),d.z))+texture(uShadow2,vec3(d.xy+vec2(e,e),d.z)))*.25; far=mix(far,1.,smoothstep(.42,.49,max(g.x,g.y))); }
  return nr?mix(s,far,smoothstep(.41,.49,m)):far;
}`;
const FOG2 = `
uniform vec4 uZone[6]; uniform float uUnder; uniform vec3 uUwC;
/* matte Zonen: hier fehlt der Glanz, bis die Aufgabe gelöst ist */
vec3 zoned(vec3 c, vec3 P){ float g=0., w=0.; for(int i=0;i<6;i++){ vec4 z=uZone[i]; if(z.z<=0.) continue; float d=length(P.xz-z.xy)+(P.y>100.?999.:0.); g=max(g,smoothstep(z.z,z.z*.74,d)*smoothstep(z.w-5.,z.w,d)); if(z.w>.5) w+=exp(-pow((d-z.w)/2.6,2.))*step(d,z.z*1.15); }
  /* rund um die Blase bleibt es bunt */ g*=mix(.12,1.,smoothstep(1.4,6.5,distance(P,uBall)));
  if(g>0.){ float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l)*vec3(.80,.84,.88)*.76+.055,g*.68); } return c+vec3(.35,1.,.75)*w*.9; }
vec3 fogged(vec3 c, vec3 P){ c=zoned(c,P); vec3 v=P-uCam; float d=length(v); if(uUnder>.5) return mix(uUwC,c,exp(-d*.030)); float f=1.-exp(-pow(d*uFogK,1.6)); vec3 dir=v/d; dir.y=max(dir.y,.015); return mix(c, skyAt(normalize(dir),4.), f); }
`;
const LIGHT2 = LIGHT.replace(SHADOW, () => SHADOW2).replace(/vec3 fogged\([^\n]*\n/, () => FOG2);
const toW = s => s.replace(LIGHT, () => LIGHT2);
const CAUS = `
float caustic(vec2 p){ vec2 a=texture(uNoise,p*.045+uTime*.012).xy-.5; float n=texture(uNoise,p*.075+a*.12+uTime*.011).z, m=texture(uNoise,p*.088-a*.10-uTime*.013).z; return pow(clamp(1.-abs(n-m)*3.6,0.,1.),6.); }`;
const MAPS = `
uniform sampler2D uHt,uMap; const float HS=640., HR=513.;
vec2 muv(vec2 p){ return ((p+HS*.5)/1.25+.5)/HR; }`;
const DITH = `
uniform vec4 uFade3;
void nearFade(vec3 P){ float d=length(P-uCam); if(d<uFade3.x){ float b=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(b>smoothstep(uFade3.x*.35,uFade3.x,d)) discard; } }`;

/* ---- Himmel ---- */
S.wGenF = S.skyGenF.replace('uniform vec3 uWatD,uWatS;', 'uniform vec3 uWatD,uWatS,uCldA,uCldB;')
  .replace(/  c \+= uSunCol\*\(pow\(s,6\.\)[^\n]*\n/, '')
  .replace(/vec3 cc = [^\n]*\n/, 'vec3 cc=mix(uCldB,uCldA,li); cc+=uCldA*pow(s,10.)*.18;\n')
  .replace('mix(c,vec3(1.05),ci*.42*uCloud)', 'mix(c,uCldA,ci*.40*uCloud)');
S.wMixF = `#version 300 es
precision highp float; precision highp samplerCube; in vec2 vP; out vec4 o; uniform vec3 uFx,uFy,uFz,uW; uniform samplerCube uKA,uKB,uKC;
void main(){ vec3 d=uFz+vP.x*uFx+vP.y*uFy; vec3 c=vec3(0.); if(uW.x>0.) c+=texture(uKA,d).rgb*uW.x; if(uW.y>0.) c+=texture(uKB,d).rgb*uW.y; if(uW.z>0.) c+=texture(uKC,d).rgb*uW.z; o=vec4(c,1.); }`;
S.wSkyF = HEAD + SKYFN + AURORA + NOISE + `
in vec2 vP; out vec4 o; uniform mat4 uIVP; uniform float uMoon,uGlow,uUnder,uBow; uniform vec3 uUwC;
void main(){
  vec4 a=uIVP*vec4(vP,1.,1.), b=uIVP*vec4(vP,-1.,1.); vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);
  if(uUnder>.5){ o=vec4(mix(uUwC,uUwC*2.6+.06,pow(max(d.y,0.),1.5)),1.); return; }
  float s=max(dot(d,uSun),0.); vec3 c=skyAt(d,0.); if(d.y<.035) c=mix(skyAt(normalize(vec3(d.x,max(d.y,.015),d.z)),4.),c,smoothstep(.0,.035,d.y)); float cl=1.;
  if(uNight>.02){ vec3 g=d*170., i=floor(g); vec3 r=h33(i); float st=smoothstep(.17,.0,length(fract(g)-.2-.6*r))*step(.955,r.x); c+=vec3(.8,.95,1.)*st*r.y*3.*(.6+.4*sin(uTime*2.+r.z*40.))*smoothstep(.02,.3,d.y)*uNight*uNight; c+=aurora(d,uTime)*.85*uNight*uNight; }
  c+=uSunCol*(pow(s,6.)*.10+pow(s,40.)*.22+pow(s,300.)*.6)*uGlow;
  if(uMoon<.5) c+=uSunCol*(smoothstep(.9992,.9996,s)*9.+pow(s,900.)*1.4)*smoothstep(-.02,.03,d.y); else { float m=smoothstep(.99905,.99930,s); c=mix(c,vec3(1.6,2.,2.3)*(.72+.28*vn(d*70.)),m); c+=vec3(.3,.5,.7)*pow(s,260.)*.6; }
  float az=atan(d.x,-d.z); for(int i=0;i<3;i++){ float f=float(i); float y=.34+.09*f+.13*sin(az*(1.+f)+f*1.7+uTime*.02); float e=d.y-y; c+=vec3(.9,1.,1.)*smoothstep(-.004,.004,e)*exp(-e*7.)*.05*(1.-uNight*.6); }
  if(uBow>.01){ vec3 L=normalize(vec3(-uSun.x,-.16,-uSun.z)); float an=degrees(acos(clamp(dot(d,L),-1.,1.))); float x=(an-38.)/6.; vec3 rb=clamp(vec3(smoothstep(.55,1.,x)*1.2+smoothstep(.22,.0,abs(x-.05))*.4,1.-abs(x-.52)*2.6,1.-abs(x-.2)*2.8),0.,1.); c+=rb*smoothstep(0.,.18,x)*smoothstep(1.1,.9,x)*.42*uBow*smoothstep(-.02,.10,d.y); }
  o=vec4(c,1.);
}`;

/* ---- Gelände ---- */
S.terrV = HEAD + `
layout(location=0) in vec3 aP; uniform sampler2D uHtF; uniform vec4 uOrg; out vec3 vPos;
float hh(vec2 g){ return texelFetch(uHtF,ivec2(clamp(g,vec2(0.),vec2(512.))),0).r; }
void main(){ vec2 g=uOrg.xy+aP.xy*uOrg.z; float h=hh(g)-aP.z*uOrg.z*2.5; vPos=vec3(g.x*1.25-320.,h,g.y*1.25-320.); gl_Position=uVP*vec4(vPos,1.); }`;
S.terrDV = S.terrV.replace('out vec3 vPos;', 'uniform mat4 uSVP; vec3 vPos;').replace('gl_Position=uVP', 'gl_Position=uSVP');
S.terrF = HEAD + LIGHT2 + MAPS + `uniform sampler2D uNoise;` + CAUS + `
in vec3 vPos; out vec4 o; uniform vec3 uG1,uG2; uniform vec4 uCity,uLamp[8],uAren;
void main(){
  vec2 p=vPos.xz; vec4 m=texture(uMap,muv(p)); vec3 N=vec3(m.x,0.,m.y); N.y=sqrt(max(1.-dot(N.xz,N.xz),.02)); N=normalize(N); vec3 V=normalize(uCam-vPos); float y=vPos.y, D=length(uCam-vPos);
  float n1=texture(uNoise,p*.0065).z, n2=texture(uNoise,p*.031).z, n3=texture(uNoise,p*.13).z, n4=texture(uNoise,p*.52).z; float det=smoothstep(60.,8.,D);
  vec3 b=mix(uG2,uG1,clamp(n1*1.1+(n2-.5)*.6-.05,0.,1.)); b*=.86+.30*n3; b=mix(b,uG1*vec3(1.45,1.12,.7),smoothstep(.62,.85,n2)*.4); b*=1.-.22*det*(1.-n4); float glo=.30;
  float sandK=smoothstep(2.9,1.9,y+(n2-.5)*1.3+(n3-.5)*.5); if(abs(p.x+30.)<60.&&abs(p.y+112.)<60.) sandK=max(sandK,smoothstep(12.9,12.2,y+(n2-.5)*.5)*smoothstep(44.,34.,length(p-vec2(-30.,-112.))));
  vec3 sand=mix(vec3(.545,.45,.265),vec3(.655,.555,.36),n3); sand*=.92+.12*n4*det; float wl=y; if(length(p-vec2(-30.,-112.))<36.) wl=y-12.; float wet=smoothstep(.45,-.05,wl); sand*=mix(1.,.72,wet); b=mix(b,sand,sandK); glo=mix(glo,.10+.45*wet,sandK);
  float st=smoothstep(.80,.66,N.y+(n3-.5)*.10); vec3 rk=mix(vec3(.40,.49,.55),vec3(.58,.65,.67),smoothstep(.15,.85,abs(fract(y*.085+n1*.8+n2*.35)-.5)*2.)); rk*=.80+.38*n3; b=mix(b,rk,st); glo=mix(glo,.42,st);
  float sn=smoothstep(56.,70.,y+(n2-.5)*22.)*smoothstep(.45,.62,N.y); b=mix(b,vec3(.64,.70,.76),sn); glo=mix(glo,.55,sn);
  float pd=m.z+(n3-.5)*.18; float pk=smoothstep(.10,-.06,pd)*step(-.5,wl); if(pk>0.){ vec3 pc=mix(vec3(.50,.50,.44),vec3(.60,.60,.545),n4); vec2 q=p*1.1+vec2(n3*.6); vec2 f=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-.5; pc*=.90+.12*smoothstep(.5,.40,max(abs(f.x),abs(f.y))); pc=mix(pc,vec3(.62,.86,.18),smoothstep(-.42,-.30,pd)*smoothstep(-.10,-.22,pd)*.0); b=mix(b,pc,pk*.96); glo=mix(glo,.55,pk); }
  /* Stadtplatz: weiße Hochglanzplatten im Kreis */
  vec2 cq=p-uCity.xy; float cr=length(cq); float ck=smoothstep(uCity.z+.4,uCity.z,cr);
  if(ck>0.&&y<20.){ float a=atan(cq.y,cq.x)/6.2831853; float rg=cr/3.4, fr=abs(fract(rg)-.5)*2.; float seg=floor(rg)*6.+6.; float fa=abs(fract(a*seg)-.5)*2.; float wA=seg>0.?cr*6.2831853/seg:1.; float ln=max(smoothstep(1.-.10/1.7,1.-.03/1.7,fr),smoothstep(1.-.16/wA,1.-.05/wA,fa)); float chk=mod(floor(rg)+floor(a*seg),2.);
    vec3 tl=mix(vec3(.43,.51,.545),vec3(.32,.45,.52),chk*.8)*(.93+.10*n3); tl=mix(tl,vec3(.16,.62,.80),ln*.75); float lawn=smoothstep(.3,-.3,abs(cr-28.5)-3.6)*step(.17,abs(fract(a*4.+.0)-.5)*1.); lawn*=smoothstep(.12,.16,abs(fract(a*4.)-.5)); float bandd=smoothstep(.3,.0,abs(abs(cr-28.5)-3.8)); tl=mix(tl,vec3(.36,.66,.10),bandd*step(.5,lawn+.5)*.0); vec3 lw=b; tl=mix(tl,lw,lawn); float rim=smoothstep(.55,.35,abs(cr-uCity.z+.7)); tl=mix(tl,vec3(.36,.72,.08),rim); b=mix(b,tl,ck); glo=mix(glo,mix(.95,.3,lawn),ck); }
  b*=mix(.55,1.,m.w); float sh=shadowAt(vPos,N); vec3 ex=ballLight(vPos,sh); vec3 c=shade(b,glo,N,V,vPos,sh,ex);
  if(ck>.5&&glo>.9){ vec3 R=reflect(-V,N); c=mix(c,skyAt(vec3(R.x,abs(R.y),R.z),.8),(.10+.42*pow(1.-max(dot(N,V),0.),3.))); }
  if(uNight>.05) for(int i=0;i<8;i++){ vec3 q=uLamp[i].xyz-vPos; float d2=dot(q,q); c+=b*vec3(1.,.82,.50)*uLamp[i].w*max(dot(N,normalize(q)),0.)*9./(4.+d2)*uNight; }
  if(wl<0.){ float cs=caustic(p); c+=(uSunCol*vec3(.7,1.,1.)*cs*.55*sh+vec3(0.))*smoothstep(0.,-.5,wl)*exp(wl*.10); if(uUnder<.5) c*=1.; }
  c+=vec3(1.,1.,.9)*landing(vPos)*.7; o=vec4(fogged(c,vPos),1.);
}`;
/* ---- Gras rund um die Kamera, wächst nur auf Wiesen ---- */
S.fieldV = HEAD + MAPS + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aI;
uniform vec4 uFld; uniform vec4 uCity; uniform float uKind; uniform sampler2D uNoise; out vec3 vPos,vN; out vec4 vC; out float vH;
void main(){
  float S=uFld.x; vec2 c0=uFld.yz; vec2 q=c0+mod(aI.xy*S-c0+S*.5,S)-S*.5; float dc=length(q-c0)/(S*.5); vec4 m=textureLod(uMap,muv(q),0.); float h=textureLod(uHt,muv(q),0.).r; float ny=sqrt(max(1.-dot(m.xy,m.xy),0.));
  float k=smoothstep(2.7,3.5,h)*smoothstep(.76,.86,ny)*smoothstep(.02,.45,m.z)*smoothstep(1.,.72,dc)*smoothstep(62.,48.,h); vec2 cq=q-uCity.xy; float cr=length(cq); if(cr<uCity.z+.6){ float a=atan(cq.y,cq.x)/6.2831853; k*=step(abs(cr-28.5),3.3)*step(.165,abs(fract(a*4.)-.5)); }
  float lk=length(q-vec2(-30.,-112.)); if(lk<34.) k*=smoothstep(12.8,13.3,h); float nz=textureLod(uNoise,q*.031,0.).z; if(uKind>.5) k*=smoothstep(.50,.60,textureLod(uNoise,q*.024+.3,0.).z); else k*=.72+.55*nz;
  if(k<.06){ gl_Position=vec4(2.,2.,2.,1.); vPos=vN=vec3(0.); vC=vec4(0.); vH=0.; return; }
  float r=aI.z, a=aI.w, c=cos(a), s=sin(a); vec3 p=aPos*(uKind>.5?mix(1.1,1.7,r):mix(.8,1.45,r))*k*uFld.w; vec3 n=aNor; p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  vec3 root=vec3(q.x,h-.03,q.y); vH=uKind>.5?1.:clamp(aPos.y/.30,0.,1.); float hh=p.y*p.y*5.;
  vec2 w=vec2(sin(uTime*1.9+root.x*.45+root.z*.3),cos(uTime*1.5+root.z*.5-root.x*.2))*.05+vec2(.09,.04)*sin(uTime*.9+root.x*.10+root.z*.07); vec3 e=root-uBall; float d=length(e.xz), kk=uBallOn*smoothstep(1.05,.30,d)*smoothstep(1.3,.6,abs(e.y)); w+=e.xz/(d+.01)*kk*.5; p.y*=1.-.6*kk; p.xz+=w*min(hh,1.);
  vPos=root+p; vN=normalize(mix(n,vec3(m.x,ny,m.y),uKind>.5?.3:.68)); vC=vec4(aCol.rgb,r); vC.w=r; gl_Position=uVP*vec4(vPos,1.);
}`.replace('uniform vec4 uFld;', 'uniform float uBallOn; uniform vec4 uFld;');
S.fieldF = toW(S.grassF).replace(/float sh=uShOn>\.5[^;]*;/, 'float sh=uShOn>.5?(all(lessThan(abs(sc.xy-.5),vec2(.47)))?texture(uShadow,vec3(sc.xy,sc.z-.0015)):shadowAt(vPos,vec3(0.,1.,0.))):1.;')
  .replace('mix(uG2*.62,', 'mix(uG2*.86,');

/* ---- Wasser: Meer, Lagune, See ---- */
S.watV = HEAD + `
layout(location=0) in vec2 aP; out vec3 vPos; uniform float uSeaY; uniform vec4 uDisc;
void main(){ if(uDisc.w>0.) vPos=vec3(uDisc.x+aP.x*uDisc.z,uSeaY,uDisc.y+aP.y*uDisc.z); else { vec2 k=aP*abs(aP)*2600.; vPos=vec3(uCam.x+k.x,uSeaY,uCam.z+k.y); } gl_Position=uVP*vec4(vPos,1.); }`;
S.watF = HEAD + SKYFN + AURORA + MAPS + `
in vec3 vPos; out vec4 o; uniform sampler2D uNoise,uScene; uniform vec3 uWatD,uWatS; uniform vec4 uRip,uDisc,uFoamP; uniform float uSeaY,uUnder,uFogK; uniform vec2 uRes; uniform mat4 uV; uniform vec3 uUwC;` + FOG2.replace(/vec3 fogged[^\n]*\n/, '').replace('uniform float uUnder; uniform vec3 uUwC;', '') + `
void main(){
  vec2 p=vPos.xz; float t=uTime, D=length(vPos-uCam); vec3 V=(uCam-vPos)/D; vec2 mp=muv(p); float hT=all(lessThan(abs(p),vec2(318.)))?texture(uHt,mp).r:-15.; float dep=max(uSeaY-hT,0.); if(uDisc.w<=0.&&dep<=0.) discard;
  float calm=uDisc.w>0.?.45:1.; vec2 a=texture(uNoise,p*.013+t*vec2(.006,.004)).xy-.5, b=texture(uNoise,p*.041-t*vec2(.010,.013)).xy-.5, c=texture(uNoise,p*.13+t*vec2(.022,-.016)).xy-.5; vec2 g=(a*.55+b*.5+c*.42)*1.05*calm*mix(.45,1.,smoothstep(0.,2.5,dep))*mix(1.,.42,smoothstep(40.,320.,D));
  float rd=length(p-uRip.xy), ra=t-uRip.z; if(ra<3.&&rd<ra*7.) g+=normalize(p-uRip.xy+1e-4)*sin(rd*3.6-ra*20.)*.35*exp(-ra*1.6)*exp(-rd*.22)*uRip.w;
  float fr=length(p-uFoamP.xy); if(uFoamP.z>.5&&fr<9.) g+=normalize(p-uFoamP.xy+1e-4)*sin(fr*5.-t*14.)*.32*exp(-fr*.45);
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 nv3=mat3(uV)*N; vec2 suv=gl_FragCoord.xy/uRes;
  if(uUnder>.5){ N=-N; float ca=max(dot(N,V),0.); vec3 I=-V; vec3 T=refract(I,N,1.33); vec3 col=dot(T,T)>.01?skyAt(normalize(T),1.)*1.1+uSunCol*pow(max(dot(normalize(T),uSun),0.),60.)*2.5:uUwC*1.25+.03; col=mix(uUwC,col,exp(-D*.032)); o=vec4(col,1.); return; }
  float nv=max(dot(N,V),0.); float F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R); vec3 refl=skyAt(R,.8+D*.004); if(uNight>.3) refl+=aurora(R,t)*.4*uNight;
  float path=dep/max(V.y,.16); vec2 off=vec2(g.x,g.y)*.05*min(dep*.6,1.)/(1.+D*.05); vec3 bg=texture(uScene,suv+off).rgb; vec3 ab=exp(-path*vec3(.40,.085,.060));
  vec3 lit=(uSunCol*.62+uAmbS*.55); vec3 body=mix(uWatS,uWatD,smoothstep(.8,11.,dep))*lit; float cell=texture(uNoise,p*.021+a*.15+t*.003).z, cell2=texture(uNoise,p*.058-b*.2-t*.004).z; body*=.86+.34*cell; float net=pow(clamp(1.-abs(cell-cell2)*3.4,0.,1.),7.); body+=uWatS*lit*net*.16*smoothstep(260.,20.,D);
  vec3 col=bg*ab+body*(1.-exp(-path*.20)); col=mix(col,refl,F); float sp=pow(max(dot(R,uSun),0.),mix(900.,160.,smoothstep(0.,300.,D))); col+=uSunCol*sp*mix(5.,1.6,uNight);
  float sw=sin(dep*3.2-t*1.1+a.x*9.)*.5+.5; float fo=smoothstep(.55,.02,dep-.10*sw+b.x*.35)*.85+smoothstep(.72,1.,sw)*smoothstep(1.9,.4,dep)*smoothstep(.42,.70,cell+c.x*.6)*.55; fo+=uFoamP.z*smoothstep(4.6,1.6,fr+c.x*3.)*.8; fo+=smoothstep(.10,.02,abs(rd-ra*2.2))*smoothstep(1.4,.2,ra)*.5*uRip.w; col=mix(col,vec3(1.)*(uAmbS*.8+uSunCol*.55),clamp(fo,0.,1.)*.88);
  col=zoned(col,vPos); float f=1.-exp(-pow(D/780.,1.7)); vec3 hd=normalize(vec3(-V.x,.012,-V.z)); col=mix(col,skyAt(hd,3.),f); o=vec4(col,1.);
}`;

/* ---- Festkörper der Welt ---- */
const wMeshFix = toW(S.meshF).replace('uniform mat4 uV;', 'uniform mat4 uV; uniform sampler2D uAtlas; uniform float uPulse;' + CAUS + DITH)
  .replace('vec3 N=normalize(vN), V=normalize(uCam-vPos);', 'nearFade(vPos); vec3 N=normalize(vN), V=normalize(uCam-vPos); if(uTwo>.5&&dot(N,V)<0.) N=-N;')
  .replace('} else { /* Kunststoff, Landschaft */', `} else if(uMat==10){ /* Schilder */ vec4 t=texture(uAtlas,vUv); base=pow(t.rgb,vec3(2.2)); c=shade(base,.55,N,V,vPos,sh,ex)*.55+base*(.62+.75*uNight); c+=softbox(reflect(-V,N))*.06;
  } else if(uMat==11){ /* Strömungswand: Wasserfall */ vec2 q=vUv; float n=texture(uNoise,vec2(q.x*1.5,q.y*.16-uTime*.30)).z, m2=texture(uNoise,vec2(q.x*3.1+.4,q.y*.24-uTime*.46)).z; float st=smoothstep(.40,.74,n*.6+m2*.45); c=mix(vec3(.10,.55,.78),vec3(.90,.98,1.),st*.8+.12)*(uAmbS+uSunCol*.55*sh); c+=vec3(.5,.7,.8)*smoothstep(.08,.0,min(q.x,1.-q.x))*.4;
  } else if(vCol.a<-.5){ /* Lampen */ c=base*(.62+.25*max(dot(N,V),0.)+2.3*uNight)+softbox(reflect(-V,N))*.25*(1.-uNight);
  } else { /* Kunststoff, Landschaft */`)
  .replace('o=vec4(fogged(c,vPos),1.);', `if(vPos.y<-.3||vPos.y<11.6&&uUnder>.5&&uCam.y>3.){ c+=uSunCol*vec3(.7,1.,1.)*caustic(vPos.xz)*.32*max(N.y,0.); }
  c+=uGlowC; o=vec4(fogged(c,vPos),1.);`).replace('uniform float uPulse;', 'uniform float uPulse,uTwo; uniform vec3 uGlowC;');
S.wMeshF = wMeshFix;
S.instV = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aI; layout(location=5) in vec4 aJ;
uniform float uSway; out vec3 vPos,vN,vLoc,vLN; out vec2 vUv; out vec4 vCol;
void main(){ float c=cos(aJ.x), s=sin(aJ.x); vec3 p=aPos*aI.w, n=aNor; float h=p.y; p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); vLoc=aPos; vLN=aNor; vUv=aUv; vec3 t=aJ.yzw; vCol=vec4(aCol.rgb*mix(vec3(1.),t,step(.7,aCol.a)),aCol.a);
  float k=h*h*.0024*uSway; p.x+=sin(uTime*1.3+aI.x*.21+aI.z*.13+h*.3)*k; p.z+=cos(uTime*1.1+aI.z*.19-aI.x*.11+h*.3)*k*.7; vPos=aI.xyz+p; vN=n; gl_Position=uVP*vec4(vPos,1.); }`;
S.instDV = S.instV.replace('uniform float uSway;', 'uniform float uSway; uniform mat4 uSVP;').replace('gl_Position=uVP', 'gl_Position=uSVP');

/* ---- Blasenfiguren: Gel-Körper mit Lichtbrechung ---- */
S.bubF = HEAD + LIGHT2 + `
in vec3 vPos,vN,vLoc,vLN; in vec2 vUv; in vec4 vCol; out vec4 o; uniform sampler2D uScene; uniform vec2 uRes; uniform mat4 uV; uniform vec4 uCol,uColB; uniform float uThin;
void main(){
  vec3 N=normalize(vN), V=normalize(uCam-vPos), rd=-V; float nv=max(dot(N,V),0.); vec3 vn=mat3(uV)*N; vec2 uv=gl_FragCoord.xy/uRes; float sh=shadowAt(vPos,N); vec3 lit=uAmbS*.95+uSunCol*(.34+.30*sh);
  vec3 bg=texture(uScene,uv-vn.xy*(.018+.10*pow(1.-nv,2.4))*vec2(uRes.y/uRes.x,1.)).rgb; float yy=vLN.y*.5+.5;
  vec3 gel=mix(uColB.rgb,uCol.rgb,smoothstep(.05,.95,yy)); vec3 c=mix(bg*mix(vec3(1.),uCol.rgb*1.3,.55),gel*lit,mix(.66,.22,uThin)+.20*pow(1.-nv,1.4));
  /* Licht bricht sich im Bauch und leuchtet unten auf der Gegenseite */
  float ed=smoothstep(.62,.12,nv)*(1.-.6*uThin); c=mix(c,uColB.rgb*uColB.rgb*lit*.9+uColB.rgb*.10,ed*.62); float inn=pow(max(dot(N,-uSun),0.),2.4); c+=uCol.rgb*(uSunCol*.36+.12)*inn*(1.-.4*uThin); c+=uCol.rgb*smoothstep(.42,.05,yy)*.26*(uAmbS+.3);
  /* aufsteigende Perlen im Inneren */
  for(int i=0;i<5;i++){ float f=float(i); vec3 q=vec3(sin(f*2.4)*.5,fract(f*.37+uTime*(.10+.03*f))*1.5-.75,cos(f*2.4)*.35); vec3 oc=(vLoc-q); vec3 ld=normalize(transpose(mat3(uM))*rd); float b=dot(oc,ld); vec3 e=oc-ld*b; float r=.055+.02*f*.5; float l=length(e)/r; c+=vec3(.8,1.,1.)*(smoothstep(1.,.86,l)*smoothstep(.55,.95,l)*.5+smoothstep(.45,.1,length(e/r-vec3(-.3,.4,0.))) *.35)*nv; }
  float rim=pow(1.-nv,2.6); vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+(1.-nv)*1.5+vLN.y*.4+uTime*.06)); c+=mix(vec3(.75,.95,1.),ir,.45)*rim*.55*(uAmbS+.25);
  vec3 R=reflect(rd,N); float F=.035+.965*pow(1.-nv,4.6); c=mix(c,skyAt(vec3(R.x,abs(R.y)*.85+.02,R.z),.6),F*.85);
  float e=length((vn.xy-vec2(-.10,.56))/vec2(.60,.31)); c+=vec3(1.)*smoothstep(1.,.93,e)*mix(.06,.66,smoothstep(.30,.92,vn.y))*(1.-.45*uNight); float e2=length((vn.xy-vec2(.34,-.70))/vec2(.26,.11)); c+=vec3(.9,1.,1.)*smoothstep(1.,.2,e2)*.26; c+=uSunCol*pow(max(dot(N,normalize(uSun+V)),0.),700.)*6.*sh;
  c+=uCol.rgb*uNight*.20+uColB.a*vec3(1.); o=vec4(fogged(c,vPos),1.);
}`.replace('uniform float uThin;', 'uniform float uThin; uniform mat4 uM;');
S.wGlassF = toW(S.glassF).replace('if(uMat==1){', `if(uMat==2){ /* Bauglas */ vec3 tn=vCol.rgb; c=skyAt(Ru,.8)*F*1.05+tn*(uAmbS+uSunCol*.2)*.11; a=.10+F*.55; c+=uSunCol*pow(max(dot(N,normalize(uSun+V)),0.),260.)*2.2+uAmbS*softbox(R)*.16; c+=tn*uNight*.07; } else if(uMat==1){`);
/* Lichtstrahl, Ringe, Schleierwolke */
S.beamF = HEAD + `in vec3 vPos,vN,vLoc,vLN; in vec2 vUv; in vec4 vCol; out vec4 o; uniform vec4 uCol; void main(){ vec3 V=normalize(uCam-vPos); float nv=abs(dot(normalize(vN),V)); float a=pow(nv,1.6)*uCol.a; a*=uFl>0.5?smoothstep(0.,.12,vUv.y)*smoothstep(1.,.35,vUv.y):1.; o=vec4(uCol.rgb*a,0.); }`.replace('uniform vec4 uCol;', 'uniform vec4 uCol; uniform float uFl;');
S.wPostF = S.postF.replace('uniform vec3 uFadeC;', 'uniform vec3 uFadeC; uniform float uUnder,uTime,uFlash;')
  .replace('vec2 u=vP*.5+.5;', 'vec2 u=vP*.5+.5; if(uUnder>.5) u+=vec2(sin(u.y*17.+uTime*1.7),cos(u.x*15.+uTime*1.4))*.0022;')
  .replace('uNight<.5', 'uNight<.5&&uUnder<.5');
/* neue Partikelarten: 6 Sammelblase, 7 Nebel, 8 Glühpunkt mit Kern */
S.wPartF = S.partF.replace('else if(vT<4.5)', `else if(vT>8.5){ float fl=.25+.75*fract(vT)*2.; vec2 q=vec2(abs(vP.x)/fl,vP.y); float w1=smoothstep(1.,.9,length((q-vec2(.46,.30))/vec2(.46,.42))), w2=smoothstep(1.,.88,length((q-vec2(.34,-.38))/vec2(.32,.36))); float bd=smoothstep(1.,.7,length(vP/vec2(.07,.55))); a=max(max(w1,w2),bd); if(a<.03) discard; c=mix(c,vec3(1.),smoothstep(.5,.2,length(q-vec2(.5,.34)))*.6); c=mix(c,vec3(.03),bd); }
  else if(vT>7.5){ float k=pow(max(1.-r,0.),3.); a=k; c=mix(c,vec3(2.),smoothstep(.22,.05,r)); add=1.; }
  else if(vT>6.5){ a=pow(max(1.-r*r,0.),2.)*.55; add=0.; }
  else if(vT>5.5){ if(r>1.) discard; float y=vP.y*.5+.5; c=mix(vec3(.02,.36,.85),vec3(.10,.78,1.),y); c+=vec3(.35,1.,.85)*smoothstep(.75,.0,length(vP-vec2(.12,-.55)))*.75; c=mix(c,vec3(.75,.97,1.),smoothstep(.76,.97,r)*.75); c+=smoothstep(1.,.88,length((vP-vec2(-.12,.46))/vec2(.58,.36)))*(.35+.6*y); a=.90*smoothstep(1.,.95,r); c*=vC.rgb; }
  else if(vT<4.5)`);
